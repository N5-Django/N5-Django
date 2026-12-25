import { sampleIdle } from './idle.js';
import { bindDragon } from './rig.js';
import { carveMouth, buildInterior } from './mouth.js';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/*
 * Kim Long – NGOẠI HÌNH rồng vàng (module "look", hợp đồng LOOK_API 4).
 * ─────────────────────────────────────────────────────────────────────────────
 * Dựa trên look.js trong module rồng của giảng viên (kimlong-dragon, 13/12/2026): giữ nguyên mô hình, màu vàng – kem,
 * shader vảy/mắt/râu, hai kiểu dáng (bay tự do + đậu) và nhịp thở. Thay đổi trong bản này:
 *   1. Không tính trục thân, vùng màu, trọng số da… lúc mở trang nữa: tất cả đã nằm sẵn trong models/dragon.glb
 *      (scripts/dragon/bake-dragon.mjs). Hết cảnh trang đứng hình ~0,4 s (máy yếu 1,5–2 s) khi nạp rồng.
 *   2. Miệng thật (vòng 9, mouth.js): lưới được cắt theo nét môi, há 40°, có vòm họng, lưỡi, nanh, viền môi vàng; lúc há thì
 *      mõm hếch, môi nhếch, râu mép hất lên. frame.mouth = { open 0…1, glow 0…1 (ánh lửa trong họng) }.
 *   3. Tụ lực (vòng 9): frame.charge = { level 0…1, pos 0…1 (đuôi → đầu), drain, aura, stream } – sức nóng chạy trong khe vảy
 *      từ đuôi lên họng rồi rút hết ra miệng; frame.fx = { night, eyes, inhale, wind }: trời tối, mắt sáng, căng lồng ngực, bạt bờm.
 *   4. frame.scale (px / đơn vị mô hình) đặt thẳng cỡ rồng; frame.perch.raise > 0 ngẩng đầu (không bao giờ cúi);
 *      frame.perch.z / pathZ / zTurn: bay vào – ra chiều sâu. bounds(): hộp bao của dáng hiện tại để engine căn khung.
 *   5. Kim tuyến hoà trộn thường (không cộng sáng) để nổi trên nền ngà của trang. Trời đêm, gió hút, quả cầu năng lượng: fx.js.
 * Model: "Chinese Dragon" – grab3d.com, CC0 1.0.
 */
export const LOOK_API = 4;

const MODEL_VERSION = '20261224a';
const MODEL_URL = new URL('./models/dragon.glb?v=' + MODEL_VERSION, import.meta.url);

// ------------------------------------------------------------------ tỉ lệ dáng rồng (chỉnh ở đây)
const MAX_SPAN = 0.5;    // chừa khoảng trống cho đầu và chóp đuôi khi thân dựng đứng
const R_FACTOR = 1.4;    // chỗ thân to nhất dày tối đa R × R_FACTOR (R do engine tính theo màn hình)

// Sao chép thông số từ Studio vào đây. Biên độ và nhịp là hệ số.
const MOTION = {
  duration: 1.25, // thời gian chuyển giữa hai điểm đậu
  rise: 1,     // độ cao khi nhấc người khỏi mép thẻ
  grip: 1,     // độ gập ngón khi bám mép bảng
  trail: 1,    // độ trễ dọc thân khi đổi hướng
  belly: 1,    // độ cuộn bụng khi bay
  bend: 0.55,    // biên độ uốn thân
  tempo: 0.85,   // tốc độ truyền sóng từ cổ ra đuôi
  balance: 1, // mức chuyển trọng lượng khi đậu
  legs: 1,    // biên độ co duỗi độc lập của chân sau
  tail: 0.75,    // độ vẫy của một phần ba cuối thân
  lift: 0.7,    // biên độ thở
  depth: 0.65,   // độ lượn về phía camera
};
// Vóc rồng (vòng 9): độ nở của thân so với mô hình gốc tại từng chỗ dọc thân (u: 0 chóp đuôi … 1 đầu) – ngực nở, eo thon, hông chắc,
// đuôi vuốt nhọn; legs = độ to của [chân trước chống, chân cầm ngọc, chân sau, chân sau]. Đầu (u > 0,95) giữ nguyên.
export const BULK = {
  u: [0, 0.10, 0.20, 0.30, 0.38, 0.46, 0.54, 0.62, 0.70, 0.77, 0.84, 0.90, 0.95, 1],
  g: [1.6, 1.42, 1.38, 1.36, 1.34, 1.34, 1.38, 1.42, 1.32, 1.22, 1.15, 1.08, 1, 1],
  legs: [1.38, 1.25, 1.5, 1.5],
  // chiều cao vây lưng: hai chỗ gập của mô hình gốc (gốc cổ, hông) khi duỗi ra bị kéo thành mảng phẳng như cánh buồm → hạ thấp
  finU: [0, 0.22, 0.25, 0.33, 0.36, 0.67, 0.71, 0.80, 0.83, 1],
  fin: [1, 1, 0.4, 0.4, 1, 1, 0.4, 0.4, 1, 1],
};
const BEND_MIN_R = 1.6;  // bán kính cong nhỏ nhất, tính theo bán kính thân
const SWAY = 1;           // biên độ râu, tóc lượn (0 = đứng yên)


const { clamp, smoothstep } = THREE.MathUtils;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Tạo xương theo chiều dài thật của model, độc lập với số điểm trên đường bay.
// Hướng mỗi đốt gồm góc trên màn hình và góc hướng ra camera, tính bằng radian.
function createSpine(n) {
  const vectors = () => Array.from({ length: n + 1 }, () => new THREE.Vector3());
  const sP = vectors(), sT = vectors(), sN = vectors();
  const heading = new Float64Array(n + 1);
  const yaw = new Float64Array(n + 1), pitch = new Float64Array(n + 1);
  const forward = new THREE.Vector3(), normal = new THREE.Vector3();
  let phase = 0, breath = 0, flight = 0, facing = 0, roll = 0, gaze = 0;
  let offsetX = 0, offsetY = 0;
  const lastMotion = { ...MOTION };

  function update(frame, span, radius, motion, small) {
    const { P, head, dt, reduceMotion, R, L } = frame;
    const first = !facing || reduceMotion;
    // Trong Studio, đổi dáng khi đang dừng vẫn phải cập nhật khung hình hiện tại.
    const snap = first || (dt === 0 && (lastMotion.bend !== motion.bend || lastMotion.tail !== motion.tail ||
      lastMotion.lift !== motion.lift || lastMotion.depth !== motion.depth));
    Object.assign(lastMotion, motion);
    const step = L / n, count = n * span;
    const maxBend = step / (BEND_MIN_R * radius);
    const half = Math.max(1, Math.round(count * 0.16));
    const live = reduceMotion ? 0 : 1;
    flight += (live * clamp(frame.speed, 0, 1) - flight) * (first ? 1 : 1 - Math.exp(-dt * 4));
    if (reduceMotion) phase = breath = 0;
    phase += live * dt * motion.tempo * (1.55 + flight * 1.1);
    breath += live * dt * motion.tempo * 1.28;

    // Đọc hướng từ một đoạn đủ dài của vệt bay. Khi hãm, các điểm sát gáy có thể
    // trùng nhau hoặc chỉ còn thay đổi độ sâu. Giữ hướng cũ khi hình chiếu quá ngắn.
    for (let i = n; i >= 0; i--) {
      const a = P[Math.max(0, i - half)], b = P[Math.min(n, i + half)];
      const dx = b.x - a.x, dy = b.y - a.y;
      let angle = heading[i];
      if (dx * dx + dy * dy > R * R * 0.16) angle = Math.atan2(dy, dx);
      else if (i < n) angle = heading[i + 1];
      else if (first) angle = Math.atan2(head.fwd.y, head.fwd.x);
      const response = 1 - Math.exp(-dt * (5 + 6 * Math.max(0, 1 - (n - i) / count)));
      heading[i] = first ? angle : heading[i] + clamp(wrap(angle - heading[i]) * response, -6 * dt, 6 * dt);
    }

    // Lúc nghỉ, nhìn vào trong trang. Khi bay, đầu đón hướng lái trước vai.
    const course = heading[n - Math.round(count * 0.24)];
    const steer = Math.atan2(head.fwd.y, head.fwd.x);
    const edge = clamp(P[n].x / (R * 6), -1, 1);
    const idle = (1 - flight) * smoothstep(Math.abs(Math.sin(course)), 0.2, 0.85);
    const side = Math.cos(course) - edge * idle * 1.4;
    if (first || Math.abs(side) > 0.25) facing = side < 0 ? -1 : 1;
    const profile = facing === 1 ? 0 : Math.PI;
    const rest = course + clamp(wrap(profile - course), -1.48, 1.48);
    const target = rest + wrap(steer - rest) * flight * 0.85;
    gaze = first ? target : gaze + clamp(wrap(target - gaze) * (1 - Math.exp(-dt * 6)), -4 * dt, 4 * dt);
    const bank = 0.16 + (Math.PI - 0.32) * smoothstep(-Math.cos(gaze), -0.62, 0.62);
    // Giới hạn cả tốc độ lật lưng khi đầu đổi bên.
    roll = first ? bank : roll + clamp((bank - roll) * (1 - Math.exp(-dt * 4)), -4.5 * dt, 4.5 * dt);

    const bob = Math.sin(breath);
    sP[n].copy(P[n]);
    if (reduceMotion) sP[n].z = 0;
    // Trên màn hình hẹp, chừa khoảng trống phía trên cho nội dung.
    const settle = first ? 1 : 1 - Math.exp(-dt * 6);
    const inset = small ? P[n].x * 0.83 : edge * R * 1.95;
    const drop = Math.sign(-Math.sin(course)) * (small ? L * 0.105 : R * 0.8);
    offsetX += (idle * inset - offsetX) * settle;
    offsetY += (idle * drop - offsetY) * settle;
    sP[n].x -= offsetX;
    sP[n].y -= offsetY;
    sP[n].y += live * R * 0.04 * motion.lift * bob;
    const upright = Math.sign(Math.sin(course)) * (Math.PI / 2 - edge * 0.33);
    const turn = snap ? Math.PI : dt * 5;
    const nod = Math.cos(roll) * motion.lift * (0.13 + 0.009 * Math.sin(breath + 0.8));
    for (let i = n; i >= 0; i--) {
      const u = (n - i) / count;   // 0 = gáy, 1 = gốc chóp đuôi
      const neck = 1 - smoothstep(u, 0, 0.23);
      const tail = smoothstep(u, 0.61, 1);
      const wave = phase - u * Math.PI * 2.35;
      const amplitude = motion.bend * (0.94 - flight * 0.11) * (1 + tail * (motion.tail * 1.35 - 1));
      const swing = Math.sin(wave) + 0.12 * Math.sin(wave * 2 + 0.7) + 0.13 * Math.sin(breath - u * 5);
      const body = heading[i] + clamp(wrap(upright - heading[i]), -1, 1) * idle;
      const aim = body + wrap(gaze + nod - body) * neck + amplitude * swing * (1 - neck);
      const depth = motion.depth * (0.4 * Math.cos(wave * 0.85) * (1 - neck) + neck * 0.32);

      // Chặn cú giật khi góc đích đi qua ±π. Giới hạn theo thời gian trước,
      // rồi theo đốt kề để chiều dài và bán kính cong không đổi khi đảo chiều.
      const follow = snap ? 1 : 1 - Math.exp(-dt * (14 - 6 * tail));
      yaw[i] += clamp(wrap(aim - yaw[i]) * follow, -turn, turn);
      pitch[i] += (depth - pitch[i]) * follow;
      if (i < n) {
        const da = wrap(yaw[i] - yaw[i + 1]), db = pitch[i] - pitch[i + 1];
        const distance = Math.hypot(da, db);
        if (distance > maxBend) {
          yaw[i] = yaw[i + 1] + da * maxBend / distance;
          pitch[i] = pitch[i + 1] + db * maxBend / distance;
        }
      }
      const x = Math.cos(yaw[i]), y = Math.sin(yaw[i]), z = Math.sin(pitch[i]);
      forward.set(x * Math.cos(pitch[i]), y * Math.cos(pitch[i]), z);
      sT[i].copy(forward);
      if (i < n) {
        forward.add(sT[i + 1]).normalize();
        sP[i].copy(sP[i + 1]).addScaledVector(forward, -step);
      }
      // Lưng theo mặt phẳng uốn. Đầu giữ thăng bằng, thân nghiêng theo nhịp bơi.
      normal.set(-y, x, 0);
      sN[i].copy(normal).applyAxisAngle(sT[i], roll + (0.006 + 0.22 * (1 - neck)) * Math.sin(wave + 0.6));
    }
    return flight;
  }
  let tracking = false;
  // Normalised distance from skull to tail. A turn reaches the pelvis after
  // the sternum, then travels to the tip. No oscillation drives the skull.
  function onCard(frame, span, motion) {
    const { yaw: direction, air, lean, load, clock, bearing, waveTime, path, pathScale } = frame.perch;
    const raise = Math.max(0, frame.perch.raise || 0);   // Kim Long: chỉ ngẩng lên, không cúi
    // Kim Long: vệt ngực có chiều sâu (perch.pathZ, cùng mốc thời gian với path) → thân xoay theo hướng bay vào/ra
    // màn hình. zTurn = mức ảnh hưởng; giới hạn để thân không quay lưng hẳn về phía người xem.
    const pathZ = frame.perch.pathZ, zTurn = frame.perch.zTurn || 0;
    const count = n * span, step = frame.L / n;
    const { shoulder, shift, pelvis, phase: cycle } = frame.idle;
    const phase = (waveTime-.48)*5.75;
    const live = frame.perch.live && !frame.reduceMotion;
    const damp = tracking && live;
    tracking = live;
    const trailScale = motion.trail;
    sP[n].setScalar(0);
    for (let i=n; i>=0; i--) {
      const u = Math.min(1,(n-i)/count);
      const neck = smoothstep(u,0,.23);
      const back = smoothstep(u,.26,.65);
      const tip = smoothstep(u,.65,1);
      const lumbar = smoothstep(u,.31,.56)*(1-smoothstep(u,.62,.83));
      const restYaw = Math.PI/2 + (direction-Math.PI/2)*(1-neck)
        + shift*.045*neck*(1-back) - lumbar*shift*.062;
      const rest = -.225 + 1.16*neck - .99*smoothstep(u,.37,.62);
      const belly = smoothstep(u,.21,.43)*(1-smoothstep(u,.57,.81));
      const lag = Math.max(0,(u-.21)/.79)*.62*trailScale;
      const localTime = clock-lag;
      const free = smoothstep(localTime,.19,.60)*(1-smoothstep(localTime,1.18,1.72));
      const follow = smoothstep(u,.04,.36);
      // Follow a chord through the earlier chest path. Depth keeps the
      // tangent continuous even at the apex of a U-turn.
      const f = Math.min(18,lag/.04), k = 2*Math.floor(f), frac = f-Math.floor(f);
      const dx = (path[k]-path[k+10])*(1-frac)+(path[k+2]-path[k+12])*frac;
      const dy = (path[k+1]-path[k+11])*(1-frac)+(path[k+3]-path[k+13])*frac;
      let dzr = 0;
      if (pathZ && zTurn) {
        const j = k >> 1;
        dzr = Math.max(zTurn*((pathZ[j]-pathZ[j+5])*(1-frac)+(pathZ[j+1]-pathZ[j+6])*frac), -.75*Math.abs(dx));
      }
      const dz = pathScale*.058 + .025*Math.abs(dy) + dzr;
      // Nhánh góc quanh π/2 (hướng về người xem). Bản gốc dz > 0 nên không đổi gì; khi bay ra xa (dz < 0) góc liên tục,
      // và vì dz bị chặn ≥ −0,75|dx| nên thân không bao giờ quay thẳng lưng về phía người xem (điểm cắt −π/2).
      const course = Math.PI/2 + wrap(Math.atan2(dz,dx) - Math.PI/2);
      const climb = Math.atan2(dy,Math.hypot(dx,dz));
      const ripple = phase-8.2*(u-.31);
      const bank = Math.sin(ripple+.65)*motion.depth;
      const turn = follow*free;
      const azimuth = restYaw + (course-restYaw)*turn + .34*bank*turn
        + motion.depth*.17*tip*motion.tail*(1-free)*Math.sin(cycle-u*4);
      const amplitude = motion.belly*belly*.56 + motion.bend*back*(.38+.96*tip*motion.tail);
      const spinePitch = .94*Math.tanh((.64*climb + .10*Math.cos(5*u)
        + amplitude*Math.cos(ripple))/.94);
      const chin = lean*.66-.12;
      const takeoff = smoothstep(clock,.16,.40)*(1-smoothstep(clock,.40,.76));
      const lead = chin + (.36*neck+.12*takeoff)*neck;
      const tilt = rest + (lead-rest)*air*(1-follow) + (spinePitch-rest)*turn
        + .16*belly*load - load*(.04+.10*neck*(1-back))
        + .21*motion.bend*tip*motion.tail*1.65*(1-free)*Math.sin(2*cycle-5*u)
        + pelvis*lumbar + neck*(1-back)*(.039*shoulder-.023*shift)
        + raise*(1-smoothstep(u,.02,.30));
      // Filter route changes in the live page only. The jaw and planted
      // shoulder stay exact, and seeking in Studio remains deterministic.
      const inertia = smoothstep(u,.26,.85);
      const response = damp && inertia > 0 ? 1-Math.exp(-frame.dt/(.075*inertia)) : 1;
      yaw[i] += (azimuth-yaw[i])*response;
      pitch[i] += (tilt-pitch[i])*response;
      const x = Math.cos(yaw[i]), z = Math.sin(yaw[i]);
      const c = Math.cos(pitch[i]), h = Math.sin(pitch[i]);
      sT[i].set(c*x,h,c*z);
      sN[i].set(-h*x,c,-h*z).applyAxisAngle(sT[i],(.21*bearing+.15*bank)*free*neck*(1-tip));
      if (i<n) {
        forward.addVectors(sT[i],sT[i+1]).normalize();
        sP[i].copy(sP[i+1]).addScaledVector(forward,-step);
      }
    }
    return air;
  }

  // Kim Long (vòng 8c) – chế độ "trail": thân nằm ĐÚNG trên vệt bay 3D của đầu, như đoàn múa rồng chạy theo ngọc.
  // Engine lấy mẫu sẵn vị trí + hướng lưng trên đường bay (các đốt cách đều theo chiều dài cung); ở đây cộng sóng thân,
  // giữ đầu không chúi, dựng khung từng đốt (tiếp tuyến, lưng) cho rig.
  //   tr = frame.trail: P, D (Float64Array 3·(n+1), đuôi → đầu; D = hướng lưng), air 0…1 (co chân), wave (biên độ sóng,
  //   × bán kính thân), lambda (bước sóng, × chiều dài thân), phase (rad), lift (rad, ngẩng thêm),
  //   gaze (Vector3, hướng muốn nhìn) + gazeW 0…1, stretch (≥ 1: thân dài hơn mô hình gốc, đốt giãn đều).
  const HEAD_DIP = 0.14;   // sin góc chúc tối đa của đầu (~8° dưới phương ngang): rồng vàng không bao giờ chúi đầu
  const NECK = 0.17;       // phần thân (tính từ đầu) uốn dần theo hướng nhìn
  const raw = vectors(), dor = vectors();
  const g3 = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3(), lastGaze = new THREE.Vector3(-1, 0, 0);
  function tangentsOf(points) {
    for (let i = 0; i <= n; i++) {
      sT[i].subVectors(points[Math.min(n, i + 1)], points[Math.max(0, i - 1)]);
      const l = sT[i].length();
      if (l > 1e-6) sT[i].multiplyScalar(1 / l);
      else if (i) sT[i].copy(sT[i - 1]);
      else sT[i].set(1, 0, 0);
    }
  }
  function onTrail(frame, radius) {
    const tr = frame.trail, P = tr.P, D = tr.D, step = frame.L / n;
    for (let i = 0; i <= n; i++) {
      raw[i].set(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
      dor[i].set(D[3 * i], D[3 * i + 1], D[3 * i + 2]);
    }
    tangentsOf(raw);
    // Sóng thân chạy từ cổ về đuôi: lưng–bụng (chính) + hai sườn (phụ, tần số một nửa – hai sóng của rắn bay).
    // Cổ và đầu đứng yên (envelope = 0) để đầu đi đúng đường bay.
    // kick / kickAt: sóng giật (phản lực lúc phun) chạy từ vai về đuôi – biên độ (× bán kính thân) và vị trí đỉnh (0 đầu … 1 đuôi)
    const kick = (tr.kick || 0) * radius, kAt = tr.kickAt || 0;
    const A = Math.max(0, tr.wave || 0) * radius, lam = Math.max(0.05, tr.lambda || 0.6), ph0 = tr.phase || 0;
    for (let i = 0; i <= n; i++) {
      const d = (n - i) / n;                                   // 0 = đầu, 1 = chóp đuôi
      const env = smoothstep(d, 0.1, 0.42) * (0.7 + 0.6 * d);
      const ph = ph0 - 2 * Math.PI * d / lam;
      b3.crossVectors(sT[i], dor[i]);
      const kd = (d - kAt) / 0.085, kw = kick ? kick * Math.exp(-kd * kd) * smoothstep(d, 0.08, 0.3) : 0;
      sP[i].copy(raw[i]).addScaledVector(dor[i], A * env * Math.sin(ph) + kw).addScaledVector(b3, 0.45 * A * env * Math.sin(0.5 * ph + 0.8));
    }
    tangentsOf(sP);
    // Hướng đầu: theo đường bay, trộn với hướng muốn nhìn, rồi chặn không chúc quá HEAD_DIP, ngẩng thêm lift.
    g3.subVectors(sP[n], sP[n - 5]).normalize();
    if (tr.gaze && tr.gazeW > 0) g3.lerp(tr.gaze, clamp(tr.gazeW, 0, 1)).normalize();
    let h = Math.hypot(g3.x, g3.z);
    if (h < 1e-3) { g3.x = lastGaze.x; g3.z = lastGaze.z; h = Math.hypot(g3.x, g3.z) || 1; g3.y = 0; }
    let elev = Math.atan2(g3.y, h);
    elev = Math.min(1.2, Math.max(-Math.asin(HEAD_DIP), elev) + Math.max(0, tr.lift || 0));
    const hx = g3.x / h, hz = g3.z / h;
    g3.set(hx * Math.cos(elev), Math.sin(elev), hz * Math.cos(elev));
    lastGaze.set(hx, 0, hz);
    // Cổ uốn dần về hướng đầu; dựng lại vị trí các đốt cổ, giữ đúng chiều dài đốt.
    // coil > 0: cổ rụt lại thành khúc cong chữ S như rắn sắp mổ (lấy đà); coil < 0: cổ duỗi theo đường thẳng vai → đầu, đầu phóng tới mà
    // không tụt thấp xuống, vai và hai tay đứng yên (chỉ duỗi đoạn cổ trước vai).
    // neck: phần cổ được bẻ theo hướng nhìn – dáng nghỉ dùng số nhỏ để giữ đúng nét cổ đã vẽ, lúc bay và lúc ngắm tiêu đề thì cả cổ quay theo.
    const coil = clamp(tr.coil || 0, -1, 1.3), lunge = Math.max(0, -coil), nk = (tr.neck || NECK) + 0.13 * clamp(coil, 0, 1) + 0.035 * lunge;
    const i0 = Math.round(n * (1 - nk)), cp = 1 + 0.5 * Math.max(0, coil);
    if (lunge) c3.subVectors(sP[n], sP[i0]).normalize();
    for (let i = i0 + 1; i <= n; i++) {
      const q = (i - i0) / (n - i0), w = smoothstep(Math.pow(q, cp), 0, 1);
      if (lunge) sT[i].lerp(c3, 0.9 * lunge * smoothstep(q, 0, 0.3)).normalize();
      if (coil > 0) { sT[i].y += 1.05 * coil * Math.sin(2 * Math.PI * Math.min(1, q * 1.05)); sT[i].normalize(); }
      sT[i].lerp(g3, w).normalize();
      a3.addVectors(sT[i - 1], sT[i]).normalize();
      sP[i].copy(sP[i - 1]).addScaledVector(a3, step);
    }
    // Lưng vuông góc với tiếp tuyến (hướng lưng đã tính sẵn trên đường bay: không xoắn, nghiêng vào khúc lượn).
    for (let i = 0; i <= n; i++) {
      sN[i].copy(dor[i]).addScaledVector(sT[i], -dor[i].dot(sT[i]));
      const l = sN[i].length();
      if (l > 1e-6) sN[i].multiplyScalar(1 / l);
      else sN[i].copy(i ? sN[i - 1] : a3.set(0, 1, 0));
    }
    return clamp(tr.air || 0, 0, 1);
  }
  return { sP, sT, sN, update, onCard, onTrail };
}

export function createDragonLook({ scene, renderer, isSmall = () => window.innerWidth < 768, bulk = BULK, onReady, onError }) {
  const motion = { ...MOTION };
  let R = 40, L = 1400, SEG = 0, small = false, cardLength = 0;

  // ------------------------------------------------------------------ ánh sáng + môi trường phản chiếu
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const amb = new THREE.AmbientLight(0xfff4e0, 0.25); scene.add(amb);
  const key = new THREE.DirectionalLight(0xfff0d6, 1.8); key.position.set(-0.6, 0.9, 1); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffedcd, 1.0); rim.position.set(1, -0.3, -0.6); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(0.3, -1, 0.8); scene.add(fill);

  // Trời tối dần (0 ngày … 1 đêm) khi tụ lực: bớt ánh sáng chung, viền xanh ánh trăng – sức nóng và lửa trong người rồng mới nổi lên
  const DAY = new THREE.Color(0xffedcd), MOON = new THREE.Color(0x9dbdff); let nightNow = -1;
  function setNight(x) {
    if (Math.abs(x - nightNow) < 1e-3) return;
    nightNow = x;
    scene.environmentIntensity = 1 - 0.52 * x; amb.intensity = 0.25 - 0.14 * x; key.intensity = 1.8 - 0.75 * x; fill.intensity = 0.5 - 0.3 * x;
    rim.intensity = 1 + 1.5 * x; rim.color.lerpColors(DAY, MOON, x);
  }

  // ------------------------------------------------------------------ dữ liệu cho shader
  const uniforms = {
    uK: { value: 1 }, uHead: { value: new THREE.Matrix3() }, uGeoMax: { value: 1 },
    uTime: { value: 0 }, uSway: { value: 0 }, uDrag: { value: 0 }, uLag: { value: new THREE.Vector3() },
    // màu
    uScaleDeep: { value: new THREE.Color('#3d2205') }, uScaleRich: { value: new THREE.Color('#b9801f') },
    uScaleHi: { value: new THREE.Color('#f0c867') }, uTrim: { value: new THREE.Color('#e9b54a') },
    uBelly: { value: new THREE.Color('#eedcb2') },
    // Kim Long: miệng + năng lượng
    uJaw: { value: 0 }, uMouthGlow: { value: 0 }, uCharge: { value: 0 }, uChargePos: { value: 0 }, uDrain: { value: -1 }, uAura: { value: 0 }, uEyes: { value: 0 }, uFlick: { value: 0 },
  };

  const VERT_HEAD = /* glsl */`
    uniform float uTime, uSway, uDrag, uGeoMax;
    uniform vec3 uLag;
    uniform mat3 uHead;
    attribute vec4 aW;
    attribute vec4 aZone;
    attribute float aU;
    varying float vBelly;
    varying vec4 vZone;
    varying vec3 vRest;
    varying float vU;
    varying vec2 vMouth;
  `;
  const VERT_BODY = /* glsl */`
    float geo = aW.x * uGeoMax;
    vBelly = aW.w;
    vZone = aZone;
    vRest = position;
    vU = aU;
    vMouth = vec2(aW.z, aW.y);
    if (geo > 0.9) {
      float w = smoothstep(0.9, 3.0, geo);
      vec3 off = vec3(-uDrag*w*w, sin(uTime*2.5-geo*2.2)*0.14*w*uSway,
                      cos(uTime*2.0-geo*1.7)*0.12*w*uSway) + uLag*w*w;
      transformed += uHead * off;
    }
  `;
  const FRAG_HEAD = /* glsl */`
    uniform vec3 uScaleDeep, uScaleRich, uScaleHi, uTrim, uBelly;
    uniform float uJaw, uMouthGlow, uCharge, uChargePos, uDrain, uAura, uEyes, uFlick;
    vec3 kEye = vec3(0.0); float kSeam = 0.0, kPlate = 0.0;
    // vảy nhỏ xếp so le (mang hàm): x = độ sáng theo mặt vảy, 0 ở khe
    float tinyScale(vec2 p) {
      p.y *= 1.35; float row = floor(p.y); p.x += 0.5 * mod(row, 2.0);
      vec2 q = vec2(fract(p.x) - 0.5, fract(p.y));
      return 1.0 - smoothstep(0.34, 0.62, length(vec2(q.x, (q.y - 0.35) * 0.8)));
    }
    varying float vBelly;
    varying vec4 vZone;
    varying vec3 vRest;
    varying float vU;
    varying vec2 vMouth;
  `;
  // Texture gốc: vảy xanh lục, viền/bờm/khoanh bụng vàng. Đổi vảy sang vàng cổ (giữ độ sáng tối của từng vảy),
  // viền giữ vàng sáng, khoanh bụng sang kem. Kim loại + độ nhám khác nhau theo vùng để không bóng đều như nhựa.
  const FRAG_COLOR = /* glsl */`
    float kGreen, kBelly, kGill, enamel;
    {
      vec3 c = diffuseColor.rgb;
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      kGreen = smoothstep(0.004, 0.035, c.g - max(c.r, c.b));
      // The source texture includes jade under the pearl arm. Continue the
      // ventral plates through that patch, leaving the fingers and scales alone.
      float sternum = smoothstep(.58,.94,vBelly)*smoothstep(2.15,2.58,vRest.z)
                    * (1.-smoothstep(2.5,3.15,vRest.y));
      float repair = sternum*kGreen;
      kGreen *= 1.-sternum;
      float l = clamp(lum * 4.0, 0.0, 1.0);
      vec3 scale = mix(uScaleDeep, uScaleRich, smoothstep(0.0, 0.55, l));
      scale = mix(scale, uScaleHi, smoothstep(0.55, 1.0, l));
      float tl = mix(dot(c,vec3(.3333)),.49+lum,repair);
      vec3 trim = uTrim * (0.3 + 0.75 * tl);
      kBelly = vBelly * (1.0 - kGreen);
      vec3 belly = uBelly * (0.45 + 0.45 * tl);
      // Head, limbs, claw tips and crest are painted in bind space.
      float face = vZone.x;
      float limb = vZone.y;
      float ivory = vZone.z * (1.0-kGreen);
      float crest = vZone.w * (1.0-kGreen);
      vec3 bronze = mix(vec3(.042,.012,.003),vec3(.79,.34,.047),smoothstep(.008,.166,lum));
      scale = mix(scale,bronze,.58*limb);
      vec3 honey = mix(vec3(.26,.076,.009),vec3(1.,.62,.19),smoothstep(.12,.78,tl));
      trim = mix(trim,honey,limb*.68);
      vec3 base = mix(mix(trim, belly, kBelly), scale, kGreen);
      base = mix(base, vec3(1.,.69,.245)*(.37+tl),crest*.8);
      base = mix(base, vec3(1.,.78,.4)*(.36+tl),ivory);
      // Keep the painted pupil and highlights. Tint jade pigment by its original brightness.
      vec3 d = vRest - vec3(.393,4.314,2.876);
      float side = abs(dot(d.xz,vec2(.874,-.486)));
      float front = dot(d.xz,vec2(.486,.874));
      float socket = length(vec3(side-.25,d.y+.006,front)/vec3(.137,.096,.114));
      float jade = smoothstep(.0,.007,c.g-max(c.r,c.b));
      vec3 amber = vec3(2.05,.68,.085)*lum;
      vec3 gold = mix(vec3(.048,.016,.003),vec3(.64,.275,.028),smoothstep(.008,.16,lum));
      gold = mix(gold,vec3(.96,.59,.12),smoothstep(.16,.42,lum));
      vec3 pigment = mix(amber,gold,smoothstep(.86,1.15,socket));
      // mang hàm (vùng da trơn dưới viền môi): phủ vảy vàng nhỏ, bóng kim loại như má (FRAG_MR), cho liền với cổ
      float gill = clamp(vMouth.x * 1.6, 0.0, 1.0) * smoothstep(-0.42, -0.3, dot(d.xz, vec2(.486,.874)));
      float cell = tinyScale(vec2(dot(d.xz, vec2(.486,.874)), d.y) * 11.0);
      pigment = mix(pigment, mix(vec3(.30,.135,.010), vec3(.80,.50,.058), cell), gill);
      kGill = gill * jade * face;

      // Neutralise residual green at filtered edges without flattening the pupil.
      vec3 painted = mix(c,pigment,jade);
      painted.r = max(painted.r,painted.g);
      painted.b = min(painted.b,painted.g);
      // mắt sáng: nhân với màu vẽ của mắt nên con ngươi vẫn tối, tròng mắt rực lên
      kEye = (1.0 - smoothstep(.62, 1.02, socket)) * (painted * vec3(2.6, 1.7, .7) + vec3(.1, .026, .0));
      diffuseColor.rgb = mix(base,painted,face);
      // khe giữa các vảy / khoanh bụng (chỗ tối của texture): sức nóng trong người rồng lộ ra ở đây
      kSeam = mix(mix(1.0 - smoothstep(.30, .62, tl), 1.0 - smoothstep(.10, .55, l), kGreen), .5 * (1.0 - smoothstep(.02, .14, lum)), face) * (1.0 - ivory);
      kPlate = kBelly * (1.0 - face);
      enamel = ivory;
    }
  `;
  const FRAG_MR = /* glsl */`
    float sourceMetal = metalnessFactor, sourceRough = roughnessFactor;
    metalnessFactor = mix(mix(0.95, 0.35, kBelly), 0.9, kGreen);
    roughnessFactor = mix(mix(roughnessFactor * 0.6 + 0.12, 0.42, kBelly), clamp(roughnessFactor * 0.5 + 0.28, 0.3, 0.55), kGreen);
    metalnessFactor = mix(metalnessFactor,.08,enamel);
    roughnessFactor = mix(roughnessFactor,.34,enamel);
    metalnessFactor = mix(metalnessFactor,sourceMetal,vZone.x);
    roughnessFactor = mix(roughnessFactor,sourceRough,vZone.x);
    metalnessFactor = mix(metalnessFactor,.62,kGill);
    roughnessFactor = mix(roughnessFactor,.62,kGill);
  `;
  // Kim Long: dải da căng giữa hai môi khi há (đỉnh trên khe nằm ở hàm trên, đỉnh dưới ở hàm dưới) → khoang miệng tối,
  // ánh lửa vàng khi tụ năng lượng. Sóng sáng chạy dọc thân (vU: 0 = chóp đuôi, 1 = gáy/đầu).
  const FRAG_ENERGY = /* glsl */`
    {
      // ánh lửa trong miệng hắt lên mép môi; mắt sáng khi tụ khí
      totalEmissiveRadiance += vMouth.y * uMouthGlow * smoothstep(0.05, 0.5, uJaw) * vec3(0.5, 0.17, 0.02);
      totalEmissiveRadiance += kEye * uEyes;
      // Sức nóng chạy từ đuôi lên họng: khe vảy ánh hổ phách, đỉnh sóng vàng gắt, phía sau còn âm ỉ (uDrain: rút hết lên miệng
      // lúc phun). Mặt vảy chỉ ửng nhẹ – phát sáng đều cả bề mặt thì vàng kim bạc thành trắng kem (đã thử, xem known-issues).
      float fres = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      float rim = fres * fres * fres;
      // ba nhịp sóng nối đuôi nhau như tim bơm năng lượng lên; sóng tới đâu, cổ + ngực (lò lửa) giữ nhiệt tới đó, phập phồng
      float d1 = (vU - uChargePos) / 0.05, d2 = (vU - uChargePos + 0.22) / 0.045, d3 = (vU - uChargePos + 0.44) / 0.04;
      float crest = exp(-d1 * d1), pulses = crest + 0.55 * exp(-d2 * d2) + 0.3 * exp(-d3 * d3);
      float kept = smoothstep(uDrain - 0.10, uDrain + 0.06, vU);
      float behind = smoothstep(uChargePos + 0.02, uChargePos - 0.06, vU) * kept;
      float furnace = smoothstep(0.58, 0.76, vU) * (1.0 - smoothstep(0.87, 0.93, vU)) * smoothstep(0.5, 0.92, uChargePos) * kept * (0.72 + 0.28 * sin(uFlick * 9.0 - vU * 20.0));
      float heat = uCharge * (pulses * 1.45 + behind * (0.15 + 0.05 * sin(uFlick * 5.0 - vU * 34.0)) + furnace * 1.25);
      // mặt vảy sẫm lại chỗ đang nóng (cả ánh phản chiếu của kim loại) → ánh lửa như hắt từ trong thân ra, không bạc thành trắng
      diffuseColor.rgb *= 1.0 - 0.42 * clamp(heat, 0.0, 1.0) * (1.0 - 0.55 * kSeam);
      vec3 fire = mix(vec3(1.0, 0.22, 0.012), vec3(1.0, 0.60, 0.15), clamp(heat * 0.5, 0.0, 1.0));
      totalEmissiveRadiance += fire * heat * (kSeam * 1.7 + kPlate * (0.05 + 0.38 * crest) + 0.03 * pulses + 0.3 * rim * pulses);
      totalEmissiveRadiance += uAura * rim * (0.6 + 0.4 * vZone.w) * vec3(1.0, 0.55, 0.14) * 0.42;
    }
  `;

  function patchMaterial(mat) {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = VERT_HEAD + sh.vertexShader
        .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + VERT_BODY);
      sh.fragmentShader = FRAG_HEAD + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + FRAG_COLOR)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + FRAG_MR)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FRAG_ENERGY);
    };
    mat.customProgramCacheKey = () => 'kimlong-dragon-8';
  }

  // ------------------------------------------------------------------ mô hình (đã tính sẵn)
  let ready = false, mesh = null, profR = null, S_RUN = 1, R_REF = 0.5, M = 256, meta = null;
  let rig = null, inner = null, toRun = (u) => u;
  const mouthHead = new THREE.Vector3(), mouthJaw = new THREE.Vector3(), throatHead = new THREE.Vector3();
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(MODEL_URL.href, (gltf) => {
    let src = null;
    gltf.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    gltf.scene.updateMatrixWorld(true);
    try { setup(src); } catch (err) { console.error('[kimlong] dữ liệu rồng không hợp lệ', err); onError?.(err); return; }
    onReady?.();
  }, undefined, (err) => { console.error('[kimlong] không nạp được mô hình rồng', err); onError?.(err); });

  // Nắn vóc rồng một lần lúc nạp: đẩy từng đỉnh ra xa / lại gần trục thân theo bảng BULK; chân dời theo mặt thân rồi phóng quanh khớp hông.
  // Trả về toạ độ khớp chân mới cho bộ xương (at: đổi một điểm bất kỳ của chân sang vị trí mới – khớp ngón tay chống).
  function shapeBody(cut, md, { u: U, g: G, legs: LG, finU, fin }) {
    const table = (X, Y) => (x) => { let i = 0; while (i < X.length - 2 && x > X[i + 1]) i++; const t = smoothstep(x, X[i], X[i + 1]); return Y[i] + (Y[i + 1] - Y[i]) * t; };
    const amount = table(U, G), finAt = table(finU, fin), BASE = 0.3;
    const CPm = md.CP, last = CPm.length / 3 - 1;
    const along = (A) => (x, out) => { const f = clamp(x, 0, 1) * last, i = Math.min(last - 1, Math.floor(f)), t = f - i; for (let c = 0; c < 3; c++) out[c] = A[3 * i + c] + (A[3 * i + 3 + c] - A[3 * i + c]) * t; return out; };
    const axisAt = along(CPm), backAt = along(md.bN), C = [0, 0, 0], N = [0, 0, 0];
    const legs = md.legs.map((l, j) => {
      let best = 0, bd = Infinity;
      for (let i = 0; i <= last; i++) { const d = (CPm[3 * i] - l.hip[0]) ** 2 + (CPm[3 * i + 1] - l.hip[1]) ** 2 + (CPm[3 * i + 2] - l.hip[2]) ** 2; if (d < bd) { bd = d; best = i; } }
      const g = amount(best / last), s = LG[j], from = l.hip; axisAt(best / last, C);
      const to = from.map((v, c) => C[c] + g * (v - C[c])), at = (p) => p.map((v, c) => to[c] + s * (v - from[c]));
      return { hip: to, knee: at(l.knee), foot: at(l.foot), toes: (l.toes || []).map((t) => ({ root: at(t.root), axis: t.axis })), at, from, to, s };
    });
    const { pos: P, attrs: { skinIndex: si, skinWeight: sw, u: au, w: aw, zone: az } } = cut, w = [0, 0, 0, 0];
    for (let i = 0; i < au.count; i++) {
      const x = au.getX(i), g = amount(x); let body = 1; w.fill(0);
      for (let c = 0; c < 4; c++) { const b = si.getComponent(i, c), v = sw.getComponent(i, c); if (v && b >= 52 && b !== 70) { const j = b > 70 ? (b < 76 ? 2 : 3) : b >= 64 ? 0 : Math.floor((b - 52) / 3); w[j] += v; body -= v; } }
      if (body < 0.98) aw.setW(i, aw.getW(i) * Math.max(0, body));             // mặt trong cánh tay vốn áp vào ngực: không tô màu khoanh bụng
      if (P[3 * i] < -0.2 && P[3 * i + 1] > 1.2 && P[3 * i + 1] < 2.15 && P[3 * i + 2] > 2.5 && w[1] < 0.96 && (w[1] > 0.004 || P[3 * i] < -0.24)) {
        aw.setW(i, 0); az.setY(i, 1);                                          // mảng da nối ngực với tay cầm ngọc: cùng màu cánh tay
      }
      const h = finAt(x);
      if (body > 0.999 && Math.abs(g - 1) < 1e-4 && h === 1) continue;
      axisAt(x, C);
      let cut = 0;
      if (h !== 1 && body > 0.5) { backAt(x, N); const d = (P[3 * i] - C[0]) * N[0] + (P[3 * i + 1] - C[1]) * N[1] + (P[3 * i + 2] - C[2]) * N[2]; if (d > BASE) cut = (d - BASE) * (1 - h); }
      for (let c = 0; c < 3; c++) {
        const p = P[3 * i + c] - cut * N[c]; let q = Math.max(0, body) * (C[c] + g * (p - C[c]));
        for (let j = 0; j < 4; j++) if (w[j]) q += w[j] * (legs[j].to[c] + legs[j].s * (p - legs[j].from[c]));
        P[3 * i + c] = q;
      }
    }
    return legs;
  }

  function setup(src) {
    meta = src && src.userData && src.userData.kimlong;
    if (!meta || meta.version !== 4) throw new Error('models/dragon.glb chưa được tính sẵn (chạy scripts/dragon/bake-dragon.mjs)');
    const sg = src.geometry, NV = sg.attributes.position.count;
    // File nén lượng tử hoá: toạ độ thật = ma trận node × toạ độ nén. Đưa về toạ độ mô hình dạng float (vài ms).
    const world = src.matrixWorld, linear = new THREE.Matrix3().setFromMatrix4(world);
    const normalM = new THREE.Matrix3().getNormalMatrix(world);
    const v = new THREE.Vector3();
    const pos = new Float32Array(NV * 3), nrm = new Float32Array(NV * 3), ribs = new Float32Array(NV * 3);
    const pa = sg.attributes.position, na = sg.attributes.normal, ma = sg.morphAttributes.position && sg.morphAttributes.position[0];
    for (let i = 0; i < NV; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(world).toArray(pos, i * 3);
      v.fromBufferAttribute(na, i).applyMatrix3(normalM).normalize().toArray(nrm, i * 3);
      if (ma) v.fromBufferAttribute(ma, i).applyMatrix3(linear).toArray(ribs, i * 3);
    }
    // Vòng 9: cắt khe miệng thật theo nét môi, trọng số hàm mới, dáng gầm (mouth.js)
    const a = sg.attributes;
    const cut = carveMouth({ pos, nrm, ribs, index: sg.index.array, head: meta.jaw.head,
      attrs: { uv: a.uv, skinIndex: a.skinIndex, skinWeight: a.skinWeight, zone: a._zone, w: a._w, u: a._u } });
    const legs = shapeBody(cut, meta, bulk);
    const g3 = new THREE.BufferGeometry();
    g3.setAttribute('position', new THREE.BufferAttribute(cut.pos, 3));
    g3.setAttribute('normal', new THREE.BufferAttribute(cut.nrm, 3));
    g3.setAttribute('uv', cut.attrs.uv);
    g3.setAttribute('skinIndex', cut.attrs.skinIndex);
    g3.setAttribute('skinWeight', cut.attrs.skinWeight);
    g3.setAttribute('aZone', cut.attrs.zone);
    g3.setAttribute('aW', cut.attrs.w);
    g3.setAttribute('aU', cut.attrs.u);
    const breath = new THREE.BufferAttribute(cut.ribs, 3), roar = new THREE.BufferAttribute(cut.roar, 3);
    breath.name = 'Breath'; roar.name = 'Roar';
    g3.morphTargetsRelative = true;
    g3.morphAttributes.position = [breath, roar];
    g3.morphAttributes.normal = [new THREE.BufferAttribute(new Float32Array(cut.pos.length), 3), new THREE.BufferAttribute(cut.roarN, 3)];
    g3.setIndex(new THREE.BufferAttribute(cut.index, 1));
    for (const name of ['skinIndex', 'skinWeight', 'aZone', 'aW', 'aU']) {
      if (!g3.getAttribute(name)) throw new Error('thiếu thuộc tính ' + name);
    }
    uniforms.uGeoMax.value = meta.geoMax;
    const vecs = (a) => Array.from({ length: a.length / 3 }, (_, k) => new THREE.Vector3(a[3 * k], a[3 * k + 1], a[3 * k + 2]));
    const CP = vecs(meta.CP), bT = vecs(meta.bT), bN = vecs(meta.bN);
    M = meta.M; profR = meta.profR; R_REF = meta.R_REF; S_RUN = meta.S_RUN;
    const uC = meta.uC, stretch = meta.stretch || 1, runLen = uC * stretch + (1 - uC);
    toRun = (u) => (u < uC ? u * stretch : uC * stretch + (u - uC)) / runLen;
    const mat = src.material;
    patchMaterial(mat);
    mesh = new THREE.SkinnedMesh(g3, mat);
    rig = bindDragon(mesh, { CP, bT, bN, toRun, legs, jaw: { ...meta.jaw, hinge: cut.hinge } });
    inner = buildInterior({ carved: cut, head: meta.jaw.head, mesh, uniforms });
    // điểm giữa hai môi, gắn theo xương đầu (môi trên) và xương hàm (môi dưới)
    if (meta.jaw && rig.jaw) {
      v.fromArray(meta.jaw.mouth);
      mouthHead.copy(v); rig.head.worldToLocal(mouthHead);
      mouthJaw.copy(v); rig.jaw.worldToLocal(mouthJaw);
      const H = meta.jaw.head;                                  // giữa khoang miệng, ngay sau hàng nanh
      throatHead.fromArray(cut.hinge).addScaledVector(v.fromArray(H.F), 0.2).addScaledVector(v.fromArray(H.U), -0.07);
      rig.head.worldToLocal(throatHead);
    }
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    sg.dispose();
    ready = true;
  }

  const idle = {};
  let spine;
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), headT = new THREE.Vector3(), lagTo = new THREE.Vector3();
  const mouthW = new THREE.Vector3(), mouthJ = new THREE.Vector3();
  // bán kính thân (px) tại u (0 = đuôi, 1 = gáy) – dùng cho kim tuyến
  function radiusAt(u) {
    if (!profR) return R;
    return profR[Math.round(Math.max(0, Math.min(1, u)) * (M - 1))] * uniforms.uK.value;
  }

  // ------------------------------------------------------------------ kim tuyến lấp lánh + hạt năng lượng
  const SPARK_N = isSmall() ? 90 : 190;
  const spark = {
    pos: new Float32Array(SPARK_N * 3), size: new Float32Array(SPARK_N), alpha: new Float32Array(SPARK_N),
    life: new Float32Array(SPARK_N), vel: new Float32Array(SPARK_N * 3),
    a: new Float32Array(SPARK_N), speed: new Float32Array(SPARK_N), th: new Float32Array(SPARK_N), rr: new Float32Array(SPARK_N),
    mode: new Uint8Array(SPARK_N),
  };
  // Trang nền ngà: ánh sáng kiểu CỘNG (additive) trên nền sáng chỉ ra vệt trắng nhợt. Kim tuyến và quả cầu dùng hoà trộn
  // thường, màu vàng nằm sẵn trong texture (tâm trắng ngà → vàng kim → trong suốt) nên nổi rõ cả trên nền ngà lẫn thân rồng.
  function canvasTex(s, draw) {
    const c = document.createElement('canvas'); c.width = c.height = s;
    draw(c.getContext('2d'), s);
    return new THREE.CanvasTexture(c);
  }
  const starTex = canvasTex(64, (g, s) => {        // kim tuyến: sao bốn cánh, tâm sáng
    const h = s / 2;
    const disc = g.createRadialGradient(h, h, 0, h, h, h * 0.62);
    disc.addColorStop(0, 'rgba(255,252,240,1)'); disc.addColorStop(0.3, 'rgba(255,226,150,0.95)');
    disc.addColorStop(0.65, 'rgba(222,166,58,0.5)'); disc.addColorStop(1, 'rgba(206,146,44,0)');
    g.fillStyle = disc; g.fillRect(0, 0, s, s);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const arm = g.createLinearGradient(h - dx * h, h - dy * h, h + dx * h, h + dy * h);
      arm.addColorStop(0, 'rgba(214,156,50,0)'); arm.addColorStop(0.5, 'rgba(255,240,196,0.95)'); arm.addColorStop(1, 'rgba(214,156,50,0)');
      g.fillStyle = arm;
      g.beginPath();
      g.moveTo(h - dx * h, h - dy * h); g.lineTo(h + dy * 2.2, h + dx * 2.2); g.lineTo(h + dx * h, h + dy * h); g.lineTo(h - dy * 2.2, h - dx * 2.2);
      g.closePath(); g.fill();
    }
  });
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(spark.pos, 3).setUsage(THREE.DynamicDrawUsage));
  sparkGeo.setAttribute('aSize', new THREE.BufferAttribute(spark.size, 1).setUsage(THREE.DynamicDrawUsage));
  sparkGeo.setAttribute('aAlpha', new THREE.BufferAttribute(spark.alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const sparkMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: starTex }, uPR: { value: 1 }, uAdd: { value: 0 } },
    vertexShader: `uniform float uPR; attribute float aSize; attribute float aAlpha; varying float vA;
      void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * uPR; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uAdd; varying float vA;
      void main(){ vec4 t = texture2D(uTex, gl_PointCoord); float a = t.a * vA; if (a < 0.01) discard; gl_FragColor = vec4(t.rgb * a, a * mix(1.0, 0.3, uAdd)); }`,
    transparent: true, depthWrite: false,   // nhân sẵn alpha: trên nền ngà phủ như sơn, trời tối thì cộng sáng
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  sparks.renderOrder = 2;
  scene.add(sparks);

  // ------------------------------------------------------------------ đổi kích thước màn hình
  function build(opts) {
    const segChanged = opts.SEG !== SEG;
    R = opts.R; L = opts.L; SEG = opts.SEG; small = isSmall();
    cardLength = Math.min((opts.width || L) * (small ? 0.86 : 0.49), (opts.height || L) * 0.72);
    sparkMat.uniforms.uPR.value = renderer.getPixelRatio();
    if (segChanged || !spine) spine = createSpine(SEG);
    headT.setScalar(0);
    uniforms.uLag.value.setScalar(0);
  }

  // vị trí miệng (thế giới) sau lần pose gần nhất: giữa môi trên (xương đầu) và môi dưới (xương hàm)
  function mouth(out = new THREE.Vector3()) {
    if (!ready || !rig.jaw) return null;
    mouthW.copy(mouthHead); rig.head.localToWorld(mouthW);
    mouthJ.copy(mouthJaw); rig.jaw.localToWorld(mouthJ);
    return out.lerpVectors(mouthW, mouthJ, 0.5);
  }

  function throat(out = new THREE.Vector3()) {
    if (!ready || !rig.jaw) return null;
    return rig.head.localToWorld(out.copy(throatHead));
  }

  /*
   * pose(f) – gọi mỗi khung hình. f (tham số frame) gồm (toạ độ thế giới, 1 đơn vị = 1 px CSS):
   *   f.P[0..n], f.head.fwd   đường bay tự do (chế độ bay theo vệt – xem look.js gốc của thầy)
   *   f.perch                 chế độ đậu / bay ngắn: kết quả sampleFlight() (flight.js), thêm (tuỳ chọn)
   *                           raise ≥ 0 (ngẩng đầu), z (px, lượn vào/ra chiều sâu), pathZ[26] + zTurn (thân xoay theo chiều sâu)
   *   f.trail                 (vòng 8c) thân bám vệt bay 3D: P, D đã lấy mẫu sẵn + sóng thân, hướng nhìn – xem onTrail()
   *   f.n, f.R, f.L, f.time, f.dt, f.speed, f.reduceMotion, f.seek
   *   f.scale                 (tuỳ chọn) px trên một đơn vị mô hình
   *   f.trail.coil / kick / kickAt   cổ rụt – phóng, sóng giật dọc thân (xem onTrail)
   *   f.mouth { open, glow }   f.charge { level, pos, drain, aura, stream }   f.fx { night, eyes, inhale, wind }
   * Trả về true khi đã vẽ được rồng.
   */
  function pose(frame) {
    const { n, time, dt, reduceMotion } = frame;
    if (!ready || !spine || n !== SEG) return false;
    const { sP, sT, sN } = spine;
    // Giới hạn kích thước theo cả chiều cao và chiều rộng màn hình.
    const k = frame.scale || Math.min((frame.perch ? cardLength : MAX_SPAN * L) / S_RUN, (R * R_FACTOR) / R_REF);
    sparkMat.uniforms.uPR.value = frame.dots || renderer.getPixelRatio();      // điểm ảnh thật trên 1 px (engine.js giảm khi máy vẽ chậm)
    uniforms.uK.value = k;
    // Đậu / bay ngắn: thân dùng trọn n đoạn. Bay tự do: thân chỉ chiếm đoạn S_RUN × k của đường bay (tính từ đầu).
    let span;
    // Kim Long (vòng 8c): chế độ trail có thể kéo dài thân (stretch > 1 – dáng rồng thời Lý, thon dài như rắn)
    if (frame.perch || frame.trail) { frame.L = S_RUN * k * (frame.trail ? frame.trail.stretch || 1 : 1); span = 1; }
    else span = Math.min(1, (S_RUN * k) / L);

    frame.idle = sampleIdle(idle, frame, motion);
    const fx = frame.fx || {};
    setNight(clamp(fx.night || 0, 0, 1));
    mesh.morphTargetInfluences[0] = idle.chest + (fx.inhale || 0);          // hít căng lồng ngực rồi tống ra
    const flight = frame.trail ? spine.onTrail(frame, R_REF * k)
      : frame.perch ? spine.onCard(frame, span, motion) : spine.update(frame, span, R_REF * k, motion, small);
    const live = reduceMotion ? 0 : 1;
    rig(spine, span, k, frame, motion, flight);
    mesh.updateMatrixWorld(true);
    const T = sT[n], N = sN[n], B = tmpA.crossVectors(T,N);
    uniforms.uHead.value.set(T.x,N.x,B.x,T.y,N.y,B.y,T.z,N.z,B.z);
    uniforms.uTime.value = frame.perch ? idle.phase * 2 + time * 0.35 * live : time;
    const wind = fx.wind || 0;                                              // gió phản lực thổi bạt bờm, râu về sau
    uniforms.uSway.value = live * SWAY * (0.23 + 0.77 * Math.max(flight, 0.8 * wind));
    uniforms.uDrag.value = 0.35 * flight + 0.42 * wind;
    // râu trễ theo hướng ngược với chiều quay của đầu (toạ độ khung đầu: T, lưng, sườn)
    if (reduceMotion || frame.seek) uniforms.uLag.value.setScalar(0);
    else if (headT.lengthSq() > 0 && dt > 0) {
      tmpA.subVectors(sT[n], headT).multiplyScalar(1 / dt);
      tmpB.crossVectors(sT[n], sN[n]);
      lagTo.set(0, -0.12 * tmpA.dot(sN[n]), -0.12 * tmpB.dot(tmpA)).clampLength(0, 0.5).multiplyScalar(live);
      uniforms.uLag.value.lerp(lagTo, Math.min(1, dt * 5));
    }
    headT.copy(sT[n]);
    mesh.visible = true;

    // miệng + năng lượng
    const m = frame.mouth || {}, ch = frame.charge || {};
    const gape = clamp(m.open || 0, 0, 1);
    uniforms.uJaw.value = gape;
    mesh.morphTargetInfluences[1] = gape;            // dáng gầm: mõm hếch, môi nhếch, râu hất
    if (inner) { inner.morphTargetInfluences[0] = gape; inner.visible = gape > 0.004; }
    uniforms.uMouthGlow.value = clamp(m.glow || 0, 0, 1.6);
    uniforms.uCharge.value = clamp(ch.level || 0, 0, 1.5);
    uniforms.uChargePos.value = ch.pos ?? 0;
    uniforms.uDrain.value = ch.drain ?? -1;
    uniforms.uFlick.value = time * live;
    uniforms.uAura.value = clamp(ch.aura || 0, 0, 1);
    uniforms.uEyes.value = clamp(fx.eyes || 0, 0, 1.5);

    updateSparks(frame, span, k, ch);
    return true;
  }

  function updateSparks(frame, span, k, ch) {
    const { n, time, dt, reduceMotion } = frame;
    const { sP, sT, sN } = spine;
    const stream = clamp(ch.stream ?? ch.level ?? 0, 0, 1);
    const charging = stream > 0.01;
    const lane = frame.trail || frame.perch;   // bay ngắn / bay theo vệt: kim tuyến theo mức "đang bay"
    const trail = lane ? clamp((lane.air - 0.05) * 1.4, 0, 1) : 1;
    sparks.visible = !reduceMotion && (charging || trail > 0.01);
    if (!sparks.visible) { spark.life.fill(0); return; }
    if (charging) mouth(mouthW);
    sparkMat.uniforms.uAdd.value = clamp(frame.fx ? frame.fx.night || 0 : 0, 0, 1);
    for (let s = 0; s < SPARK_N; s++) {
      spark.life[s] -= dt * (spark.mode[s] ? 0.45 : 0.5 + Math.random() * 0.4);
      if (spark.life[s] <= 0) {
        // khi tụ năng lượng, phần lớn số hạt chảy dọc thân lên miệng; còn lại rắc quanh thân như kim tuyến
        spark.mode[s] = charging && Math.random() < 0.9 * stream ? 1 : 0;
        if (!spark.mode[s] && trail <= 0.01) { spark.alpha[s] = 0; continue; }
        if (spark.mode[s]) {
          spark.a[s] = Math.random() * 0.55;
          spark.speed[s] = 0.42 + Math.random() * 0.4;
          spark.th[s] = Math.random() * Math.PI * 2;
          spark.rr[s] = 1.05 + Math.random() * 0.5;
          spark.life[s] = 2.4;
          spark.size[s] = (7 + Math.random() * 11) * (Math.random() < 0.12 ? 1.8 : 1);
        } else {
          const f = Math.random();
          const i = Math.min(n, Math.floor(n * (1 - f * span))), r = radiusAt(1 - f) * (0.95 + Math.random() * 0.35);
          const th = Math.random() * Math.PI * 2;
          // quanh thân đã dựng (chuỗi đốt), không quanh đường bay thô của engine
          const p = sP[i], nd = sN[i], bd = tmpB.crossVectors(sT[i], nd);
          spark.pos[s * 3] = p.x + (nd.x * Math.cos(th) + bd.x * Math.sin(th)) * r;
          spark.pos[s * 3 + 1] = p.y + (nd.y * Math.cos(th) + bd.y * Math.sin(th)) * r;
          spark.pos[s * 3 + 2] = p.z + (nd.z * Math.cos(th) + bd.z * Math.sin(th)) * r + 30;
          spark.vel[s * 3] = (Math.random() - 0.5) * 8; spark.vel[s * 3 + 1] = 4 + Math.random() * 10; spark.vel[s * 3 + 2] = 0;
          spark.life[s] = 0.35 + Math.random() * 0.8;
          spark.size[s] = 5 + Math.random() * 11;
        }
      }
      if (spark.mode[s]) {
        // xoắn quanh thân, tiến dần từ đuôi lên đầu rồi tụ vào miệng
        spark.a[s] += spark.speed[s] * dt * (0.6 + 0.8 * spark.a[s]);
        const a = spark.a[s];
        if (a >= 1.06 || !charging) { spark.life[s] = 0; spark.alpha[s] = 0; continue; }
        const i = Math.min(n, Math.max(0, Math.round(n * (1 - (1 - Math.min(1, a)) * span))));
        const th = spark.th[s] + time * 2.6 + a * 9;
        const r = radiusAt(Math.min(1, a)) * spark.rr[s] * (1 - 0.65 * smoothstep(a, 0.8, 1));
        const p = sP[i], nd = sN[i], bd = tmpB.crossVectors(sT[i], nd);
        tmpA.set(p.x + (nd.x * Math.cos(th) + bd.x * Math.sin(th)) * r,
          p.y + (nd.y * Math.cos(th) + bd.y * Math.sin(th)) * r,
          p.z + (nd.z * Math.cos(th) + bd.z * Math.sin(th)) * r + 20);
        tmpA.lerp(mouthW, smoothstep(a, 0.86, 1.04));
        spark.pos[s * 3] = tmpA.x; spark.pos[s * 3 + 1] = tmpA.y; spark.pos[s * 3 + 2] = tmpA.z;
        spark.alpha[s] = smoothstep(a, 0, 0.12) * (0.75 + 0.25 * Math.sin(time * 14 + s)) * stream;
        continue;
      }
      spark.pos[s * 3] += spark.vel[s * 3] * dt; spark.pos[s * 3 + 1] += spark.vel[s * 3 + 1] * dt;
      const l = spark.life[s];
      spark.alpha[s] = (lane ? trail * 0.6 : 1) * Math.max(0, Math.min(1, l * 1.6)) * (0.55 + 0.45 * Math.sin(time * 12 + s));
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.aSize.needsUpdate = true;
    sparkGeo.attributes.aAlpha.needsUpdate = true;
  }

  // Biên dịch shader trước khi rồng xuất hiện (tránh giật ở khung hình đầu)
  function warm(camera) {
    if (!ready) return Promise.resolve();
    const was = mesh.visible; mesh.visible = true;
    const done = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera));
    return done.finally(() => { mesh.visible = was; });
  }

  // Hộp bao (toạ độ thế giới, px) của rồng ở dáng của lần pose() gần nhất – engine dùng để đặt rồng vừa khung hero.
  // Lấy mẫu 1/stride số đỉnh, tính da theo xương trên CPU (~3–5 ms), không cần vẽ.
  // map(v) (tuỳ chọn) đổi từng điểm trước khi gom (vd. chiếu ra toạ độ màn hình → hộp bao đúng bóng rồng có phối cảnh).
  const boneMats = [], bv = new THREE.Vector3(), bw = new THREE.Vector3(), bt = new THREE.Vector3();
  function bounds(box = new THREE.Box3(), stride = 6, map = null) {
    box.makeEmpty();
    if (!ready || !mesh.visible) return box;
    const { bones, boneInverses } = mesh.skeleton;
    for (let b = 0; b < bones.length; b++) (boneMats[b] ||= new THREE.Matrix4()).multiplyMatrices(bones[b].matrixWorld, boneInverses[b]);
    const g = mesh.geometry, pa = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const ma = g.morphAttributes.position[0], mi = mesh.morphTargetInfluences[0] || 0;
    for (let i = 0; i < pa.count; i += stride) {
      bv.fromBufferAttribute(pa, i);
      if (mi) bv.set(bv.x + ma.getX(i) * mi, bv.y + ma.getY(i) * mi, bv.z + ma.getZ(i) * mi);
      bw.set(0, 0, 0);
      const ws = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)], is = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)];
      for (let c = 0; c < 4; c++) if (ws[c]) bw.addScaledVector(bt.copy(bv).applyMatrix4(boneMats[is[c]]), ws[c]);
      box.expandByPoint(map ? map(bw) : bw);
    }
    return box;
  }

  return {
    build, pose, motion, mouth, throat, warm, bounds,
    get mesh() { return mesh; }, get inner() { return inner; }, get ready() { return ready; },
    get rig() { return rig; },
    get spine() { return spine; },                  // { sP, sT, sN } – toạ độ thế giới của lần pose gần nhất
    get info() { return { S_RUN, R_REF, meta }; },
    get fx() { return uniforms; },
  };
}
