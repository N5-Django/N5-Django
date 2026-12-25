import * as THREE from 'three';
import { MOUTH } from './mouth.js';

/*
 * Kim Long – BỘ XƯƠNG rồng vàng.
 * Dựa trên rig.js trong module rồng của giảng viên (kimlong-dragon, 13/12/2026): giữ nguyên cách dựng xương, khớp chân,
 * ngón tay chống và công thức tư thế. Thay đổi trong bản này:
 *   – Trọng số da đã TÍNH SẴN trong models/dragon.glb (scripts/dragon/bake-dragon.mjs) nên không còn vòng lặp 108 nghìn
 *     đỉnh lúc tải trang. Thứ tự xương phải giữ đúng như dưới đây vì chỉ số xương nằm trong file model.
 *   – Thêm xương hàm dưới "Jaw" (chỉ số 70, con của Head) để rồng há miệng: frame.mouth.open = 0…1.
 *   – Vòng 9: mỗi ngón chân sau một khớp (71…80) để vuốt xoè, cụp; lúc bay cả bốn chân đạp theo nhịp (HIND, ARM, swing).
 */

// The sternum is the root. The neck and the lumbar chain grow in opposite directions.
const segments = 51;
const { smoothstep } = THREE.MathUtils;
const axis = new THREE.Vector3(0, 0, 1);
const contact = new THREE.Vector3(.67, .01, 2.32);
export const JAW_MAX = THREE.MathUtils.degToRad(MOUTH.jaw);   // góc há tối đa (mouth.js)
const RAD = Math.PI / 180;

// NHỊP TAY CHÂN LÚC BAY (vòng 9): rồng đạp mây như bơi. Góc (độ) trong mặt phẳng dọc thân, 8 mốc đều của một chu kỳ:
//   0 vươn tới trước, xoè vuốt → 1–3 đạp ra sau → 4 duỗi hết → 5 hất cổ chân → 6–7 co gối, cụp vuốt, thu về trước.
// thigh = hướng đùi / cánh tay (180 duỗi thẳng về phía đuôi, 270 chĩa thẳng xuống bụng); knee = ống chân gập so với đùi; paw = bàn chân
// so với ống chân (nhỏ = duỗi xuôi); out = dạng ra khỏi thân; curl = vuốt (+ cụp, − xoè).
// glide = tư thế lúc thả trôi: tay chân duỗi xuôi theo thân, bàn chân thả lỏng.
const HIND = {
  thigh: [242, 234, 217, 194, 174, 172, 198, 228], knee: [54, 62, 56, 36, 16, 28, 74, 76], paw: [86, 96, 92, 76, 46, 26, 32, 60],
  out: [10, 12, 8, 2, -2, 0, 6, 10], curl: [-14, -2, 12, 14, 2, 24, 42, 16],
  glide: { thigh: 186, knee: 24, paw: 42, out: 2, curl: 16 },
};
const ARM = {
  thigh: [236, 230, 216, 200, 188, 184, 196, 220], knee: [62, 72, 84, 90, 96, 108, 112, 88], paw: [62, 66, 56, 40, 26, 18, 24, 44],
  out: [6, 6, 3, 0, 0, 2, 4, 6], curl: [-12, 0, 16, 24, 18, 28, 36, 10],
  glide: { thigh: 186, knee: 107, paw: 32, out: 0, curl: 11 },
};
const cyc = (a, p) => {                                    // đường cong tuần hoàn trơn qua các mốc (Catmull–Rom)
  const m = a.length, x = (p - Math.floor(p)) * m, i = Math.floor(x), u = x - i, q = (j) => a[(i + j + m) % m];
  return q(0) + .5 * u * (q(1) - q(-1) + u * (2 * q(-1) - 5 * q(0) + 4 * q(1) - q(2) + u * (3 * (q(0) - q(1)) + q(2) - q(-1))));
};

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
    // hướng đùi, ống chân, ngón lúc dựng mô hình, đo trong mặt phẳng dọc thân (độ) – mốc để đổi góc của HIND, ARM sang góc xoay của khớp
    const dir = (v) => (Math.atan2(v.y, v.x) / RAD + 360) % 360, inv = parent.rot.clone().invert();
    const kneeAt = lower.bone.position, pawAt = paw.bone.position, toeAt = new THREE.Vector3(0, 0, 1).applyQuaternion(inv);
    const base = { thigh: dir(kneeAt), knee: dir(pawAt) - dir(kneeAt), paw: dir(toeAt) - dir(pawAt), side: Math.sign(upper.bone.position.z) };
    return { upper, lower, paw, parent, base, bind: parent.rot.clone(), toe: j === 1 ? [0, .3, 1] : [0, 0, 1], palm: j === 1 ? [0, 1, -.3] : [0, -1, 0] };
  });
  // Support hand only. Coordinates follow the three forward toes of the
  // original mesh. Curl around the transverse axis in each toe's own plane.
  const support = limbs[0].paw;
  const fingers = [
    [.395, .39, 2.29, -.38, .021],
    [.690, .38, 2.31,  .01, 0],
    [.947, .335,2.26,  .39, .042],
  ].map(([x,y,z,slope,lag],i) => {
    const at = legs[0].at || ((v) => v);                 // vòng 9: chân được nắn to hơn thì khớp ngón dời theo
    const hinge = joint('Digit_'+i,p.fromArray(at([x,y,z])),support.rot);
    const claw = joint('Talon_'+i,p.fromArray(at([x+.19*slope,y-.025,z+.19])),support.rot);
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
  // Ngón chân sau: gốc ngón và trục cụp vuốt đo sẵn trong model (scripts/dragon/legs.mjs)
  const toes = [2, 3].map((i) => legs[i].toes.map(({ root: at, axis: bend }, j) => {
    const node = joint(`Toe_${i}_${j}`, p.fromArray(at), limbs[i].bind);
    attach(node, limbs[i].paw);
    return { node, axis: new THREE.Vector3().fromArray(bend).applyQuaternion(inverse.copy(limbs[i].bind).invert()).normalize(), lag: .018 * j };
  }));
  if (bones.length !== (jaw ? 81 : 80)) throw new Error('[kimlong] sai số xương: ' + bones.length);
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
  // Kim Long (vòng 9): trộn một khớp về tư thế nghỉ thiết kế sẵn (quaternion so với xương cha), sway = nhịp cựa mình nhẹ (rad)
  const qs = new THREE.Quaternion(), qw = new THREE.Quaternion();
  function settle(child, parent, set, w, sway) {
    qs.fromArray(set);
    if (sway) qs.multiply(qw.setFromAxisAngle(axis, sway));
    child.bone.quaternion.slerp(qs, w);
    child.pos.copy(child.bone.position).applyQuaternion(parent.rot).add(parent.pos);
    child.rot.multiplyQuaternions(parent.rot, child.bone.quaternion);
  }
  // Kim Long (vòng 9): một tay / chân theo nhịp bay – đổi góc trong bảng (HIND, ARM) thành góc xoay của ba khớp; trả về độ cụp vuốt (rad)
  function swing({ upper, lower, paw, parent, base }, table, ph, on) {
    const at = (key, lag = 0) => table.glide[key] + (cyc(table[key], ph - lag) - table.glide[key]) * on;
    fk(upper, parent, (at('thigh') - base.thigh) * RAD);
    upper.bone.quaternion.premultiply(q.setFromAxisAngle(xAxis, -base.side * at('out') * RAD));
    upper.rot.multiplyQuaternions(parent.rot, upper.bone.quaternion);
    fk(lower, upper, (at('knee') - base.knee) * RAD);
    fk(paw, lower, (at('paw') - base.paw) * RAD);
    return (lag) => at('curl', lag) * RAD;
  }
  function pose({ sP, sT, sN }, span, scale, frame, motion, air) {
    const { perch: action, idle } = frame;
    const warp = frame.trail && frame.trail.warp;     // Kim Long (vòng 9): thân giãn không đều – đầu/ngực ít, thân sau nhiều
    for (const node of chain) {
      const d = 1 - toRun(node.index / segments);     // 0 = đầu … 1 = chóp đuôi, theo mô hình
      const f = frame.n * (1 - span * (warp ? warp(d) : d));
      sample(sP, f, node.pos).multiplyScalar(1 / scale);
      node.rot.copy(orientation(sT, sN, f));
    }
    root.bone.position.copy(root.pos);
    root.bone.quaternion.copy(root.rot);
    for (const [node,parent] of links) if (node.index <= segments) local(node, parent);
    const load = action?.load || 0;
    const stance = !action && frame.trail && frame.trail.stance, plant = stance ? 1 - smoothstep(air, .25, .8) : 0;
    const gait = !action && frame.trail && frame.trail.gait, sway = gait ? (lag) => gait.on * Math.sin(2 * Math.PI * (gait.ph - lag)) : null;
    for (let i = 0; i < limbs.length; i++) {
      const { upper, lower, paw, parent } = limbs[i];
      if (i === 0) {
        const fold = action?.fold ?? air;
        const brace = .075*idle.shift - .028*idle.shoulder;
        let curl = null;
        if (gait) curl = swing(limbs[0], ARM, gait.ph + gait.arm, gait.on);          // tay không cầm ngọc: vươn ra vuốt mây
        else {
          fk(upper, parent, .1 - .61*fold - .27*load - brace);
          fk(lower, upper, .76*fold + .55*load + 2*brace);
          fk(paw, lower, -.32*fold - .28*load - brace);
        }
        for (const { hinge, claw, curlAxis, lag } of fingers) {
          if (curl) {
            const c = curl(lag) * (1 - plant) + .042 * plant;
            hinge.bone.quaternion.setFromAxisAngle(curlAxis, c);
            claw.bone.quaternion.setFromAxisAngle(curlAxis, .63 * c);
            continue;
          }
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
        fk(upper, parent, -.12 + .12*air + .024*idle.cradle + (gait ? .1*sway(.1) : 0));   // tay cầm ngọc chỉ đong đưa nhẹ theo nhịp
        upper.bone.quaternion.premultiply(q.setFromAxisAngle(xAxis, -.15 + .12*air));
        upper.rot.multiplyQuaternions(parent.rot, upper.bone.quaternion);
        fk(lower, upper, .06*air + .041*idle.cradle - .016*idle.shoulder - (gait ? .08*sway(.22) : 0));
        fk(paw, lower, gait ? .06*sway(.34) : 0);
      } else {
        const adjust = motion.legs * (i === 2 ? idle.left : idle.right);
        const tuck = motion.legs * (action ? action.hind[i-2] : air);
        const reach = motion.legs * (action?.reach || 0);
        if (gait) {
          const curl = swing(limbs[i], HIND, gait.ph + (i === 2 ? 0 : gait.split), gait.on);
          for (const { node, axis: bend, lag } of toes[i - 2]) node.bone.quaternion.setFromAxisAngle(bend, curl(lag) * (1 - plant));
        } else {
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
      // Dáng nghỉ: mỗi chân một tư thế riêng (engine.js, STANCE); lúc bay (air → 1) trở lại tư thế co chân của bản gốc
      const set = plant > 0 && stance[i];
      if (set) {
        const live = i === 0 ? .5*idle.shoulder - idle.shift : i === 1 ? idle.cradle : (i === 2 ? idle.left : idle.right) * motion.legs;
        settle(upper, parent, set[0], plant, .05*live);
        settle(lower, upper, set[1], plant, (i < 2 ? .05 : -.12)*live);
        settle(paw, lower, set[2], plant, .06*live);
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
  // Chỉ dùng khi thiết kế (engine.js, ?kl-debug): hướng đùi, ống chân, ngón, lòng bàn chân trên màn hình → quaternion cho STANCE
  // paw = [gập, xoay, nghiêng] (độ) so với ống chân thay cho toe / palm: ít vặn da hơn
  // share: phần xoay để khuỷu / gối gập đúng mặt phẳng tự nhiên được dồn lên khớp vai / hông (0 … 1)
  // eul: ba khớp theo góc (độ) quanh [trục thân (dạng), trục lưng (xoay), trục ngang (vung tới)] so với lúc dựng mô hình
  pose.solve = (i, { a, b, toe, palm, ta = 0, tb = 0, share = .7, paw: turn = null, eul = null }) => {
    if (eul) return eul.map((e) => new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0] * Math.PI / 180, e[1] * Math.PI / 180, e[2] * Math.PI / 180, 'YXZ')).toArray().map((v) => +v.toFixed(4)));
    const { upper, lower, paw, parent } = limbs[i], V = (w) => new THREE.Vector3().fromArray(w).normalize(), out = [];
    const aim = (node, child, par, d, twist) => {
      const to = V(d).applyQuaternion(par.clone().invert()), from = child.bone.position.clone().normalize();
      const r = new THREE.Quaternion().setFromUnitVectors(from, to).premultiply(new THREE.Quaternion().setFromAxisAngle(to, twist));
      out.push(r.toArray().map((v) => +v.toFixed(4))); return par.clone().multiply(r);
    };
    const A = V(a), r0 = aim(upper, lower, parent.rot, a, 0), flat = (w) => w.addScaledVector(A, -w.dot(A)).normalize(); out.length = 0;
    const p0 = flat(paw.bone.position.clone().applyQuaternion(r0)), p1 = flat(V(b)), swing = Math.atan2(new THREE.Vector3().crossVectors(p0, p1).dot(A), p0.dot(p1));
    const r1 = aim(upper, lower, parent.rot, a, ta + share * swing), r2 = aim(lower, paw, r1, b, tb); pose.swing = swing * 180 / Math.PI;
    if (turn) { const g = Math.PI / 180; out.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(turn[2] * g, turn[1] * g, turn[0] * g, 'YXZ')).toArray().map((v) => +v.toFixed(4))); return out; }
    // khung bàn chân lúc dựng mô hình: ngón hướng +z, lòng bàn chân hướng −y; đổi sang trục của xương
    const bind = limbs[i].bind.clone().invert(), fr = (t, p) => { const x = t.clone(), y = p.clone().addScaledVector(x, -p.dot(x)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))); };
    const F0 = fr(V(limbs[i].toe).applyQuaternion(bind), V(limbs[i].palm).applyQuaternion(bind)), F1 = fr(V(toe), V(palm)), r3 = F1.multiply(F0.invert());
    out.push(r2.clone().invert().multiply(r3).toArray().map((v) => +v.toFixed(4)));
    return out;
  };
  pose.limbs = limbs;
  pose.head = head.bone;
  pose.jaw = jawNode && jawNode.bone;
  return pose;
}
