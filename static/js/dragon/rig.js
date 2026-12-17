import * as THREE from 'three';

/*
 * Kim Long – BỘ XƯƠNG rồng vàng.
 * Dựa trên rig.js trong module rồng của giảng viên (kimlong-dragon, 13/12/2026): giữ nguyên cách dựng xương, khớp chân,
 * ngón tay chống và công thức tư thế. Thay đổi trong bản này:
 *   – Trọng số da đã TÍNH SẴN trong models/dragon.glb (scripts/dragon/bake-dragon.mjs) nên không còn vòng lặp 108 nghìn
 *     đỉnh lúc tải trang. Thứ tự xương phải giữ đúng như dưới đây vì chỉ số xương nằm trong file model.
 *   – Thêm xương hàm dưới "Jaw" (chỉ số 70, con của Head) để rồng há miệng: frame.mouth.open = 0…1.
 */

// The sternum is the root. The neck and the lumbar chain grow in opposite directions.
const segments = 51;
const { smoothstep } = THREE.MathUtils;
const axis = new THREE.Vector3(0, 0, 1);
const contact = new THREE.Vector3(.67, .01, 2.32);
export const JAW_MAX = THREE.MathUtils.degToRad(24);   // góc há tối đa

export function bindDragon(mesh, { CP, bT, bN, toRun, legs, jaw }) {
  const bones = [], links = [], basis = new THREE.Matrix4();
  const p = new THREE.Vector3(), t = p.clone(), up = p.clone(), side = p.clone();
  const q = new THREE.Quaternion(), inverse = q.clone();
  const last = CP.length - 1;
  function sample(points, f, result) {
    const i = Math.min(Math.floor(f), points.length - 2);
    return result.lerpVectors(points[i], points[i + 1], f - i);
  }
  function orientation(T, N, f) {
    sample(T, f, t).normalize();
    sample(N, f, up);
    side.crossVectors(t, up).normalize();
    up.crossVectors(side, t);
    return q.setFromRotationMatrix(basis.makeBasis(t, up, side));
  }
  function joint(name, position, rotation) {
    const bone = new THREE.Bone();
    bone.name = name;
    bones.push(bone);
    return { bone, pos: position.clone(), rot: rotation.clone(), index: bones.length - 1 };
  }
  function local(node, parent) {
    inverse.copy(parent.rot).invert();
    node.bone.position.subVectors(node.pos, parent.pos).applyQuaternion(inverse);
    node.bone.quaternion.multiplyQuaternions(inverse, node.rot);
  }
  function attach(node, parent) {
    parent.bone.add(node.bone);
    local(node, parent);
    links.push([node, parent]);
  }
  const chain = [];
  for (let i = 0; i <= segments; i++) {
    const f = i * last / segments;
    chain.push(joint(i === segments ? 'Head' : 'Spine_' + i, sample(CP, f, p), orientation(bT, bN, f)));
  }
  const limbs = legs.map(({ hip, knee, foot }, j) => {
    const name = ['Support', 'Pearl', 'Hind_L', 'Hind_R'][j];
    p.fromArray(hip);
    const parent = chain.reduce((a,b) => p.distanceToSquared(a.pos) < p.distanceToSquared(b.pos) ? a : b);
    const upper = joint(name, p, parent.rot);
    const lower = joint(name + (j < 2 ? '_Elbow' : '_Knee'), p.fromArray(knee), parent.rot);
    const paw = joint(name + '_Paw', p.fromArray(foot), parent.rot);
    attach(upper, parent);
    attach(lower, upper);
    attach(paw, lower);
    return { upper, lower, paw, parent };
  });
  // Support hand only. Coordinates follow the three forward toes of the
  // original mesh. Curl around the transverse axis in each toe's own plane.
  const support = limbs[0].paw;
  const fingers = [
    [.395, .39, 2.29, -.38, .021],
    [.690, .38, 2.31,  .01, 0],
    [.947, .335,2.26,  .39, .042],
  ].map(([x,y,z,slope,lag],i) => {
    const hinge = joint('Digit_'+i,p.set(x,y,z),support.rot);
    const claw = joint('Talon_'+i,p.set(x+.19*slope,y-.025,z+.19),support.rot);
    attach(hinge,support);
    attach(claw,hinge);
    const curlAxis = new THREE.Vector3(1,0,-slope).normalize()
      .applyQuaternion(inverse.copy(support.rot).invert());
    return { hinge, claw, curlAxis, lag };
  });
  // Hàm dưới: bản lề dưới mang tai, cùng hướng với xương đầu lúc dựng. Quay quanh trục ngang của đầu.
  const head = chain[segments];
  let jawNode = null, jawAxis = null;
  if (jaw) {
    jawNode = joint('Jaw', p.fromArray(jaw.hinge), head.rot);
    attach(jawNode, head);
    jawAxis = new THREE.Vector3().fromArray(jaw.axis).normalize().applyQuaternion(inverse.copy(head.rot).invert());
  }
  if (bones.length !== (jaw ? 71 : 70)) throw new Error('[kimlong] sai số xương: ' + bones.length);
  const root = limbs[0].parent;
  root.bone.name = 'Chest';
  root.bone.position.copy(root.pos);
  root.bone.quaternion.copy(root.rot);
  mesh.add(root.bone);
  for (const node of chain) if (node !== root) attach(node, chain[node.index + Math.sign(root.index - node.index)]);
  const tip = contact.clone().sub(limbs[0].paw.pos).applyQuaternion(inverse.copy(limbs[0].paw.rot).invert());

  // Trọng số da (2 đốt sống kề + 2 xương chân kề, hoặc hàm) đã nằm sẵn trong skinIndex / skinWeight của model.
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  const offset = new THREE.Vector3(), pin = offset.clone(), pivot = offset.clone();
  const xAxis = new THREE.Vector3(1,0,0);
  function fk(child, parent, angle) {
    child.pos.copy(child.bone.position).applyQuaternion(parent.rot).add(parent.pos);
    child.bone.quaternion.setFromAxisAngle(axis, angle);
    child.rot.multiplyQuaternions(parent.rot, child.bone.quaternion);
  }
  function pose({ sP, sT, sN }, span, scale, frame, motion, air) {
    const { perch: action, idle } = frame;
    for (const node of chain) {
      const f = frame.n * (1 - span * (1 - toRun(node.index / segments)));
      sample(sP, f, node.pos).multiplyScalar(1 / scale);
      node.rot.copy(orientation(sT, sN, f));
    }
    root.bone.position.copy(root.pos);
    root.bone.quaternion.copy(root.rot);
    for (const [node,parent] of links) if (node.index <= segments) local(node, parent);
    const load = action?.load || 0;
    for (let i = 0; i < limbs.length; i++) {
      const { upper, lower, paw, parent } = limbs[i];
      if (i === 0) {
        const fold = action?.fold ?? air;
        const brace = .075*idle.shift - .028*idle.shoulder;
        fk(upper, parent, .1 - .61*fold - .27*load - brace);
        fk(lower, upper, .76*fold + .55*load + 2*brace);
        fk(paw, lower, -.32*fold - .28*load - brace);
        for (const { hinge, claw, curlAxis, lag } of fingers) {
          const time = action?.clock ?? 1;
          const hold = 1-smoothstep(time,.06+lag,.19+lag);
          const close = smoothstep(time,1.70+lag,1.86+lag);
          const grip = (hold+close)*motion.grip;
          const open = smoothstep(time,1.31,1.56)*(1-close);
          hinge.bone.quaternion.setFromAxisAngle(curlAxis,.73*grip-.26*open+.19*fold);
          claw.bone.quaternion.setFromAxisAngle(curlAxis,.36*grip-.13*open+.12*fold);
        }
        pin.copy(tip).applyQuaternion(paw.rot).add(paw.pos);
      } else if (i === 1) {
        fk(upper, parent, -.12 + .12*air + .024*idle.cradle);
        upper.bone.quaternion.premultiply(q.setFromAxisAngle(xAxis, -.15 + .12*air));
        upper.rot.multiplyQuaternions(parent.rot, upper.bone.quaternion);
        fk(lower, upper, .06*air + .041*idle.cradle - .016*idle.shoulder);
        fk(paw, lower, 0);
      } else {
        const adjust = motion.legs * (i === 2 ? idle.left : idle.right);
        const tuck = motion.legs * (action ? action.hind[i-2] : air);
        const reach = motion.legs * (action?.reach || 0);
        fk(upper, parent, (i === 2 ? .26 : .12) - .40*tuck + .18*reach + .09*adjust);
        // Stabilise the thigh against the pelvis as the spine banks.
        if (action) {
          orientation(sT, sN, frame.n * (1 - span * .57));
          inverse.copy(parent.rot).invert();
          upper.bone.quaternion.premultiply(q.premultiply(inverse));
          upper.rot.multiplyQuaternions(parent.rot, upper.bone.quaternion);
        }
        fk(lower, upper, -.23 - .29*tuck + .35*reach - .42*adjust);
        fk(paw, lower, .35*tuck - .16*reach + .17*adjust);
      }
    }
    if (jawNode) jawNode.bone.quaternion.setFromAxisAngle(jawAxis, Math.max(0, Math.min(1, frame.mouth?.open || 0)) * JAW_MAX);
    offset.setScalar(0);
    if (action) {
      // The paw constrains the root only during contact. In flight the chest leads.
      pivot.copy(root.pos).add(p.set(0, -1.25, .55));
      pin.lerp(pivot, action.release);
      offset.set(action.x, action.y - .16*scale, .23*scale).addScaledVector(pin, -scale);
      offset.z += action.air * motion.depth * 1.6 * scale;
      if (action.z) offset.z += action.z;   // Kim Long: lượn vào / ra chiều sâu (px)
      for (const point of sP) point.add(offset);
    }
    mesh.scale.setScalar(scale);
    mesh.position.copy(offset);
    frame.head.pos.copy(sP[frame.n]);
    frame.head.fwd.copy(sT[frame.n]);
  }
  pose.head = head.bone;
  pose.jaw = jawNode && jawNode.bone;
  return pose;
}
