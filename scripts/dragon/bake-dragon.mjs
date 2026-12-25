#!/usr/bin/env node
/*
 * Kim Long – TÍNH SẴN bộ xương rồng vàng (chạy một lần khi đổi model, không chạy trên web).
 *
 * Module rồng của thầy (kimlong-dragon, 13/12/2026) tính trục thân, vùng màu, trọng số da… ngay trên trình duyệt lúc mở
 * trang: ~0,4 s chặn luồng chính trên máy tính, điện thoại tầm trung ước 1,5–2 s. Script này chạy đúng các phép tính đó
 * (chép nguyên từ look.js / rig.js của thầy) bằng Node, thêm xương hàm (Jaw) để rồng há miệng, rồi ghi tất cả vào GLB:
 *   POSITION, NORMAL, TEXCOORD_0 · JOINTS_0 / WEIGHTS_0 (81 xương) · _ZONE (vùng màu) · _W (râu, môi, hàm, bụng) · _U
 *   · morph "Breath" (lồng ngực thở) · extras.kimlong (trục thân, khung trục, bán kính thân, bản lề hàm, điểm miệng…).
 * Sau đó nén meshopt + lượng tử hoá như bản gốc; texture có thể thu về 1024 px.
 *
 * Chạy (công cụ đặt ngoài dự án, không thêm gói vào repo):
 *   cd <thư mục công cụ>
 *   npm i three@0.170.0 @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp
 *   node <repo>/scripts/dragon/bake-dragon.mjs --tools <thư mục công cụ> --in <kimlong-dragon>/models/dragon.glb \
 *        --out <repo>/static/js/dragon/models/dragon.glb [--tex 1024] [--report <thư mục ảnh kiểm tra>]
 *
 * Model nguồn: "Chinese Dragon" – grab3d.com, giấy phép CC0 1.0; bản nén 2,8 MB do thầy tạo (README của module).
 */
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { bakeLegs, TOE_COUNT } from './legs.mjs';

// ------------------------------------------------------------------ tham số dòng lệnh + nạp công cụ
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));
if (!args.tools || !args.in || !args.out) {
  console.error('Thiếu tham số. Cần: --tools <thư mục có node_modules> --in <dragon.glb gốc> --out <dragon.glb ra>');
  process.exit(1);
}
const NM = path.join(path.resolve(args.tools), 'node_modules');
const esm = (rel) => import(pathToFileURL(path.join(NM, rel)).href);
const THREE = await esm('three/build/three.module.js');
const { NodeIO } = await esm('@gltf-transform/core/dist/index.js');
const { ALL_EXTENSIONS } = await esm('@gltf-transform/extensions/dist/index.js');
const { meshopt, textureCompress, prune } = await esm('@gltf-transform/functions/dist/index.js');
const { MeshoptDecoder, MeshoptEncoder } = await esm('meshoptimizer/index.js');
const sharp = (await esm('sharp/dist/index.mjs')).default;

const { smoothstep } = THREE.MathUtils;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ hằng số của module gốc (look.js / rig.js của thầy)
const STRETCH = 1.0;
const SPINE = [
  [-2.824, 4.14], [-2.92, 3.6], [-3.1, 3], [-3.28, 2.4], [-3.28, 1.8], [-2.98, 1.32], [-2.44, 1.176], [-1.96, 1.32],
  [-1.66, 1.74], [-1.42, 2.22], [-1, 2.58], [-0.4, 2.736], [0.2, 2.64], [0.74, 2.28], [1.16, 1.8], [1.58, 1.56],
  [2, 1.8], [2.18, 2.4], [2.144, 3], [2.024, 3.6], [2.084, 4.02], [2.24, 4.26], [2.456, 4.344],
];
const CHEST_Z = 1.58;
const LEGS = [
  { hip: [0.42, 1.7, 1.75], knee: [.60, .93, 1.42], foot: [0.68, 0.3, 1.95], r: 0.78 },
  { hip: [-0.42, 1.95, 2.0], knee: [-.62, 1.77, 2.61], foot: [-0.24, 2.34, 3.57], r: 0.62 },
  { hip: [0.48, 1.45, -1.75], knee: [0.68, 0.86, -2.13], foot: [0.75, 0.3, -1.95], r: 0.68 },
  { hip: [-0.48, 1.45, -1.55], knee: [-0.87, 0.8, -1.50], foot: [-1.0, 0.3, -1.2], r: 0.68 },
];
const BIND_M = 256;
const SEGMENTS = 51;                       // rig.js: 52 đốt (Spine_0 … Spine_50, Head)
const FINGERS = [[.395, .39, 2.29, -.38, .021], [.690, .38, 2.31, .01, 0], [.947, .335, 2.26, .39, .042]];
// Thứ tự xương – runtime (rig.js) dựng ĐÚNG thứ tự này: 0…51 thân + đầu, 52…63 bốn chân (vai/khuỷu/bàn),
// 64…69 ba ngón tay chống (gốc/móng), 70 hàm dưới, 71…80 mười ngón chân sau (vòng 9, legs.mjs).
const LIMB = (j) => ({ upper: 52 + 3 * j, lower: 53 + 3 * j, paw: 54 + 3 * j });
const FINGER = (i) => ({ hinge: 64 + 2 * i, claw: 65 + 2 * i });
const JAW_BONE = 70, FIRST_TOE = 71, BONE_COUNT = FIRST_TOE + TOE_COUNT;

// ------------------------------------------------------------------ đọc model gốc
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const inBytes = fs.readFileSync(args.in);
const doc = await io.readBinary(new Uint8Array(inBytes));
const root = doc.getRoot();
const gMesh = root.listMeshes()[0], prim = gMesh.listPrimitives()[0];
const gNode = root.listNodes().find((n) => n.getMesh() === gMesh);
if (root.listMeshes().length !== 1 || gMesh.listPrimitives().length !== 1) throw new Error('Model phải có đúng 1 mesh, 1 primitive');
if (prim.listTargets().length || prim.getAttribute('JOINTS_0')) throw new Error('Model đầu vào đã được tính sẵn – hãy dùng file gốc của thầy');

const aPos = prim.getAttribute('POSITION'), aNrm = prim.getAttribute('NORMAL'), aIdx = prim.getIndices();
const NV = aPos.getCount();
const readVec = (acc, size) => { const out = new Float32Array(acc.getCount() * size), el = new Array(size); for (let i = 0; i < acc.getCount(); i++) { acc.getElement(i, el); for (let k = 0; k < size; k++) out[i * size + k] = el[k]; } return out; };
const posIn = readVec(aPos, 3), nrmIn = readVec(aNrm, 3);
const index = aIdx.getArray();
const world = new THREE.Matrix4().fromArray(gNode.getWorldMatrix());

// ------------------------------------------------------------------ 1. prepareModel (chép từ look.js của thầy)
const t0 = Date.now();
const v3 = new THREE.Vector3(), n3 = new THREE.Vector3();
const nm = new THREE.Matrix3().getNormalMatrix(world);
const pos = new Float32Array(NV * 3), nrm = new Float32Array(NV * 3);
for (let i = 0; i < NV; i++) {
  v3.fromArray(posIn, i * 3).applyMatrix4(world);
  n3.fromArray(nrmIn, i * 3).applyMatrix3(nm).normalize();
  pos[i * 3] = v3.x; pos[i * 3 + 1] = v3.y; pos[i * 3 + 2] = v3.z;
  nrm[i * 3] = n3.x; nrm[i * 3 + 1] = n3.y; nrm[i * 3 + 2] = n3.z;
}
const curve = new THREE.CatmullRomCurve3(SPINE.map(([z, y]) => new THREE.Vector3(0, y, z)), false, 'centripetal');
const M = BIND_M, CP = curve.getSpacedPoints(M - 1);
const cz = CP.map((p) => p.z), cy = CP.map((p) => p.y);
const uB = new Float32Array(NV), dist = new Float32Array(NV);
let pt = 0, pd = 0;
const segProj = (k, z, y) => {
  const ax = cz[k], ay = cy[k], bx = cz[k + 1] - ax, by = cy[k + 1] - ay;
  pt = Math.min(1, Math.max(0, ((z - ax) * bx + (y - ay) * by) / (bx * bx + by * by)));
  const dx = z - ax - bx * pt, dy = y - ay - by * pt;
  pd = dx * dx + dy * dy;
};
for (let i = 0; i < NV; i++) {
  const z = pos[i * 3 + 2], y = pos[i * 3 + 1];
  let bk = 0, bd = Infinity;
  for (let k = 0; k < M - 1; k += 6) { segProj(k, z, y); if (pd < bd) { bd = pd; bk = k; } }
  let bt = 0, bk2 = bk; bd = Infinity;
  for (let k = Math.max(0, bk - 8); k <= Math.min(M - 2, bk + 8); k++) { segProj(k, z, y); if (pd < bd) { bd = pd; bk2 = k; bt = pt; } }
  uB[i] = (bk2 + bt) / (M - 1); dist[i] = Math.sqrt(bd);
}
const med = (a, q = 0.5) => { if (!a.length) return NaN; a.sort((p, r) => p - r); return a[Math.min(a.length - 1, Math.floor(a.length * q))]; };
const fillNaN = (a, d) => { for (let k = 0; k < a.length; k++) if (Number.isNaN(a[k])) a[k] = k ? a[k - 1] : d; return a; };
const smooth = (a, w) => a.map((_, k) => { let s = 0, c = 0; for (let j = k - w; j <= k + w; j++) if (j >= 0 && j < a.length) { s += a[j]; c++; } return s / c; });
const binX = Array.from({ length: M }, () => []), binR = Array.from({ length: M }, () => []);
for (let i = 0; i < NV; i++) if (dist[i] < 0.3) binX[Math.round(uB[i] * (M - 1))].push(pos[i * 3]);
const cx = smooth(fillNaN(binX.map((a) => (med(a, 0.15) + med(a, 0.85)) / 2), 0), 16);
for (let k = 0; k < M; k++) CP[k].x = cx[k];
for (let i = 0; i < NV; i++) {
  const k = Math.round(uB[i] * (M - 1));
  binR[k].push(Math.hypot(dist[i], pos[i * 3] - cx[k]));
}
const profR = smooth(fillNaN(binR.map((a) => med(a, 0.4)), 0.4), 8);
const R_REF = Math.max(...profR.slice(Math.round(M * 0.1), Math.round(M * 0.85)));

const bT = [], bN = [], bB = [], X = new THREE.Vector3(1, 0, 0);
const muzzle = new THREE.Vector3(0.58, -0.3, 0.78).normalize();
const headUp = new THREE.Vector3(0, 1, 0);
for (let k = 0; k < M; k++) {
  const t = CP[Math.min(M - 1, k + 1)].clone().sub(CP[Math.max(0, k - 1)]).normalize();
  const nd = new THREE.Vector3().crossVectors(t, X).normalize();
  const neck = smoothstep(k / (M - 1), 0.93, 1);
  t.lerp(muzzle, neck).normalize();
  nd.lerp(headUp, neck);
  nd.addScaledVector(t, -nd.dot(t)).normalize();
  bT.push(t); bN.push(nd); bB.push(new THREE.Vector3().crossVectors(t, nd));
}
let kChest = 0;
for (let k = 0; k < M; k++) if (Math.abs(cz[k] - CHEST_Z) + Math.abs(cy[k] - 1.56) < Math.abs(cz[kChest] - CHEST_Z) + Math.abs(cy[kChest] - 1.56)) kChest = k;
const uC = kChest / (M - 1), runLen = uC * STRETCH + (1 - uC);
const S_RUN = curve.getLength() * runLen;

const rbOf = new Float32Array(NV), dBody = new Float32Array(NV);
for (let i = 0; i < NV; i++) {
  const k = Math.round(uB[i] * (M - 1));
  rbOf[i] = profR[k]; dBody[i] = Math.hypot(dist[i], pos[i * 3] - cx[k]);
}
const canon = new Int32Array(NV), keyMap = new Map();
for (let i = 0; i < NV; i++) {
  const key = `${Math.round(pos[i * 3] * 2e4)},${Math.round(pos[i * 3 + 1] * 2e4)},${Math.round(pos[i * 3 + 2] * 2e4)}`;
  const c = keyMap.get(key); if (c === undefined) { keyMap.set(key, i); canon[i] = i; } else canon[i] = c;
}
const ix = index, deg = new Int32Array(NV + 1);
for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) { deg[canon[ix[t + e]] + 1] += 2; }
for (let i = 0; i < NV; i++) deg[i + 1] += deg[i];
const adj = new Int32Array(deg[NV]), fillPos = deg.slice(0, NV);
for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) {
  const p = canon[ix[t + e]], q = canon[ix[t + (e + 1) % 3]], r = canon[ix[t + (e + 2) % 3]];
  adj[fillPos[p]++] = q; adj[fillPos[p]++] = r;
}
const flood = (seed, pass, mark, label) => {
  const st = [];
  for (let i = 0; i < NV; i++) if (canon[i] === i && mark[i] === 0 && seed(i)) { mark[i] = label; st.push(i); }
  while (st.length) {
    const p = st.pop();
    for (let e = deg[p]; e < deg[p + 1]; e++) { const q = adj[e]; if (mark[q] === 0 && pass(q)) { mark[q] = label; st.push(q); } }
  }
};
const region = new Uint8Array(NV);
const A = new THREE.Vector3(), AB = new THREE.Vector3(), Pv = new THREE.Vector3(), Qv = new THREE.Vector3();
const capsule = (i, lg) => {
  Pv.fromArray(pos, i * 3); A.fromArray(lg.hip); AB.fromArray(lg.foot).sub(A);
  const t = Math.min(1, Math.max(0, Qv.subVectors(Pv, A).dot(AB) / AB.lengthSq()));
  return Pv.distanceTo(Qv.copy(A).addScaledVector(AB, t));
};
flood((i) => pos[i * 3 + 2] > 3.3 && pos[i * 3 + 1] < 3.1,
  (i) => {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    return y < 3.12 && (z > 3.02 || (x < -0.32 && y > 1.08 && y < 2.2 && z > 1.7));
  }, region, 2);
LEGS.forEach((lg, j) => {
  if (j === 1) return;
  flood((i) => capsule(i, lg) < lg.r * 0.8 && dBody[i] > rbOf[i] * 1.4,
    (q) => capsule(q, lg) < lg.r * 1.3 && dBody[q] > rbOf[q] * 0.95,
    region, j + 1);
});
flood((i) => uB[i] > 0.997, (q) => uB[q] > 0.985 || (uB[q] > 0.8 && dBody[q] > rbOf[q] * 1.12), region, 5);

const curvR = new Float32Array(M);
{
  const seg = curve.getLength() / (M - 1), raw = new Float32Array(M);
  for (let k = 0; k < M; k++) {
    const a = Math.max(0, k - 2), b = Math.min(M - 1, k + 2);
    const ang = Math.acos(Math.min(1, Math.max(-1, bT[a].dot(bT[b]))));
    raw[k] = ang > 1e-5 ? ((b - a) * seg) / ang : 1e9;
  }
  for (let k = 0; k < M; k++) {
    let r = 1e9; for (let j = Math.max(0, k - 6); j <= Math.min(M - 1, k + 6); j++) r = Math.min(r, raw[j]);
    curvR[k] = r;
  }
}
const uS = new Float32Array(NV), anchor = new Float32Array(NV);
for (let i = 0; i < NV; i++) {
  if (canon[i] !== i) continue;
  if (region[i] === 5) { uS[i] = 1; anchor[i] = 1; continue; }
  const k = Math.round(uB[i] * (M - 1));
  uS[i] = uB[i]; anchor[i] = dBody[i] < rbOf[i] * 0.95 && dist[i] < curvR[k] * 0.8 ? 0.5 : 0;
}
for (let it = 0; it < 80; it++) {
  for (let p = 0; p < NV; p++) {
    if (canon[p] !== p || anchor[p] === 1 || deg[p + 1] === deg[p]) continue;
    let sum = 0; for (let e = deg[p]; e < deg[p + 1]; e++) sum += uS[adj[e]];
    const avg = sum / (deg[p + 1] - deg[p]);
    uS[p] = anchor[p] * uB[p] + (1 - anchor[p]) * avg;
  }
}
const geo = new Float32Array(NV).fill(-1);
let headCore = [0, 0, 0];
{
  let c0 = 0, c1 = 0, c2 = 0, cnt = 0;
  for (let i = 0; i < NV; i++) if (canon[i] === i && region[i] === 5) { c0 += pos[i * 3]; c1 += pos[i * 3 + 1]; c2 += pos[i * 3 + 2]; cnt++; }
  c0 /= cnt; c1 /= cnt; c2 /= cnt;
  headCore = [c0, c1, c2];
  const qu = [];
  for (let i = 0; i < NV; i++) {
    if (canon[i] !== i || region[i] !== 5) continue;
    if (Math.hypot(pos[i * 3] - c0, pos[i * 3 + 1] - c1, pos[i * 3 + 2] - c2) < 0.35) { geo[i] = 0; qu.push(i); }
  }
  for (let h = 0; h < qu.length; h++) {
    const p = qu[h];
    for (let e = deg[p]; e < deg[p + 1]; e++) {
      const r = adj[e]; if (region[r] !== 5) continue;
      const d = geo[p] + Math.hypot(pos[p * 3] - pos[r * 3], pos[p * 3 + 1] - pos[r * 3 + 1], pos[p * 3 + 2] - pos[r * 3 + 2]);
      if (geo[r] < 0 || d < geo[r] - 1e-6) { geo[r] = d; qu.push(r); }
    }
  }
}
const joint = new Float32Array(NV);
for (let i = 0; i < NV; i++) {
  if (region[i] < 1 || region[i] > 4) continue;
  joint[i] = 1;
  for (let e = deg[i]; e < deg[i + 1]; e++) {
    if (region[adj[e]] !== region[i]) { joint[i] = 0; break; }
  }
}
for (let pass = 0; pass < 10; pass++) {
  for (let i = 0; i < NV; i++) {
    if (!joint[i]) continue;
    for (let e = deg[i]; e < deg[i + 1]; e++) {
      const j = adj[e];
      if (joint[j] >= joint[i]) continue;
      const d = Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]);
      joint[i] = Math.min(joint[i], joint[j] + d / 0.32);
    }
  }
}
const ribs = new Float32Array(NV * 3);
const zones = new Float32Array(NV * 4);
const aU = new Float32Array(NV), aW = new Float32Array(NV * 4);
for (let i = 0; i < NV; i++) {
  const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
  const u = uS[canon[i]], k = Math.round(uB[i] * (M - 1)), rb = rbOf[i], reg = region[canon[i]];
  const plate = (1 - ss(.28, .5, Math.abs(x))) * (1 - ss(1.14, 1.34, y)) * ss(.78, 1.13, z) * (1 - ss(1.95, 2.48, z));
  aU[i] = u + (uB[i] - u) * plate * .9;
  const head = reg === 5 ? 1 : 0;
  let wL = reg >= 1 && reg <= 4 ? ss(rb * 0.85, rb * 1.8, dBody[i]) : 0;
  if (reg === 1) wL = Math.max(wL, 1 - ss(0.65, 1.42, y));
  if (reg === 2) wL = ss(1.9, 2.85, z);
  if (reg === 3 || reg === 4) wL = Math.max(wL, 1 - ss(0.48, 1.16, y));
  wL *= ss(0, 1, joint[canon[i]]);
  v3.set(x - cx[k], y - cy[k], z - cz[k]);
  const down = -v3.dot(bN[k]) / rb, side = Math.abs(v3.dot(bB[k])) / rb, along = Math.abs(v3.dot(bT[k])) / rb;
  const belly = ss(0.2, 0.65, down) * (1 - ss(0.45, 0.8, side)) * (1 - ss(0.3, 0.6, along)) * (1 - head) * (1 - wL);
  const thorax = ss(.50, .66, u) * (1 - ss(.76, .88, u)) * (1 - wL) * (1 - head);
  v3.addScaledVector(bT[k], -v3.dot(bT[k]));
  v3.multiplyScalar(.035 * thorax * ss(-.85, .22, down)).toArray(ribs, 3 * i);
  const fore = reg === 1, pearl = reg === 2;
  const tip = pearl ? ss(-.16, .09, x) * ss(3.76, 3.91, z)
    : Math.max(1 - ss(.06, .26, y), fore ? ss(2.37, 2.74, z) : 0);
  zones[4 * i] = ss(.845, .968, u) * (1 - wL);
  zones[4 * i + 1] = wL * (pearl ? 1 - ss(3.33, 3.58, z) : 1);
  zones[4 * i + 2] = wL * tip * .88;
  zones[4 * i + 3] = ss(.91, 1.75, -down) * (1 - wL) * ss(.06, .14, u) * (1 - ss(.78, .94, u));
  aW[i * 4] = Math.max(0, geo[canon[i]]); aW[i * 4 + 1] = wL; aW[i * 4 + 2] = reg >= 1 && reg <= 4 ? reg - 1 : 0; aW[i * 4 + 3] = belly;
}
console.log(`[bake] prepareModel: ${NV} đỉnh, ${index.length / 3} tam giác, ${Date.now() - t0} ms`);

// ------------------------------------------------------------------ 2. trọng số da (chép từ bindDragon trong rig.js)
const skinIdx = new Uint8Array(NV * 4), skinW = new Float32Array(NV * 4);
const fingers = FINGERS.map(([, , z], i) => ({ ...FINGER(i), z }));
for (let i = 0; i < NV; i++) {
  const k = 4 * i, f = aU[i] * SEGMENTS, a = Math.min(SEGMENTS - 1, Math.floor(f));
  const w = aW[k + 1], j = aW[k + 2];
  const y = pos[i * 3 + 1], z = pos[i * 3 + 2];
  if (j === 0 && w > .999 && z > 2.12 && y < .62) {
    const x = pos[i * 3];
    const finger = fingers[x < .535 ? 0 : x < .845 ? 1 : 2];
    const d = z - finger.z;
    const digit = smoothstep(d, -.09, .10);
    const nail = smoothstep(d, .12, .27);
    const wrist = smoothstep(y, .29, .52) * (1 - digit);
    skinIdx[k] = LIMB(0).lower; skinIdx[k + 1] = LIMB(0).paw; skinIdx[k + 2] = finger.hinge; skinIdx[k + 3] = finger.claw;
    skinW[k] = wrist; skinW[k + 1] = (1 - digit) - wrist; skinW[k + 2] = digit - nail; skinW[k + 3] = nail;
    continue;
  }
  const L = LIMB(j), lowerY = LEGS[j].knee[1];
  const elbow = j === 1 ? smoothstep(z, 2.32, 2.95) : 1 - smoothstep(y, lowerY - .17, lowerY + .18);
  const wrist = j === 1 ? smoothstep(z, 3, 3.2) : 1 - smoothstep(y, .29, .52);
  const blend = wrist > 0 ? wrist : elbow;
  skinIdx[k] = a; skinIdx[k + 1] = a + 1;
  skinIdx[k + 2] = wrist > 0 ? L.lower : L.upper;
  skinIdx[k + 3] = wrist > 0 ? L.paw : L.lower;
  skinW[k] = (1 - w) * (1 - f + a); skinW[k + 1] = (1 - w) * (f - a);
  skinW[k + 2] = w * (1 - blend); skinW[k + 3] = w * blend;
}

// hai chân sau: chia lại da theo giải phẫu, thêm xương cho từng ngón (vòng 9) – xem legs.mjs
const toes = bakeLegs({ mesh: { NV, pos, nrm, canon, deg, adj }, body: { M, uB, dBody, rbOf, cx, cy, cz, bT }, aU, legs: LEGS,
  segments: SEGMENTS, firstToe: FIRST_TOE, skinIdx, skinW });

// ------------------------------------------------------------------ 3. hàm dưới (thêm mới) – xem jaw.mjs
const { bakeJaw } = await import(new URL('./jaw.mjs', import.meta.url).href);
let tex = null;                                          // màu texture tại từng đỉnh – chỉ để vẽ ảnh kiểm tra
if (args.report) {
  const t = prim.getMaterial() && prim.getMaterial().getBaseColorTexture();
  if (t) { const { data, info } = await sharp(Buffer.from(t.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); tex = { data, w: info.width, h: info.height }; }
}
const jaw = bakeJaw({ THREE, NV, pos, nrm, uv: readVec(prim.getAttribute('TEXCOORD_0'), 2), index, region, canon, deg, adj, geo, aU, headCore,
  report: args.report, writePNG, tex });
for (let i = 0; i < NV; i++) {
  const wj = jaw.weight[i];
  const k = 4 * i;
  aW[k + 1] = jaw.seam[i];               // _W.y: khe môi (tô tối khi há)
  aW[k + 2] = wj;                        // _W.z: thuộc hàm dưới
  if (wj <= 0) continue;
  if (region[canon[i]] !== 5) throw new Error('Đỉnh hàm phải thuộc vùng đầu');
  skinW[k] *= 1 - wj; skinW[k + 1] *= 1 - wj;
  skinIdx[k + 2] = JAW_BONE; skinW[k + 2] = wj; skinIdx[k + 3] = 0; skinW[k + 3] = 0;
}
// lưu trọng số dạng 0…255: phần lẻ do làm tròn dồn vào xương nặng nhất để tổng luôn đúng 255 (tổng lệch thì da rung nhẹ)
const skinU8 = new Uint8Array(NV * 4);
for (let i = 0; i < NV; i++) {
  const k = 4 * i, s = skinW[k] + skinW[k + 1] + skinW[k + 2] + skinW[k + 3];
  if (s <= 1e-6) { skinIdx[k] = SEGMENTS; skinU8[k] = 255; continue; }
  let sum = 0, main = 0;
  for (let c = 0; c < 4; c++) { skinU8[k + c] = Math.round(skinW[k + c] / s * 255); sum += skinU8[k + c]; if (skinU8[k + c] > skinU8[k + main]) main = c; }
  skinU8[k + main] += 255 - sum;
}

// ------------------------------------------------------------------ 4. ghi vào tài liệu glTF
const GEO_MAX = Math.ceil(Math.max(...aW.filter((_, i) => i % 4 === 0)) * 100) / 100;
const u16 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535);
const zoneU8 = new Uint8Array(NV * 4), wU16 = new Uint16Array(NV * 4);
for (let i = 0; i < NV * 4; i++) zoneU8[i] = Math.round(Math.min(1, Math.max(0, zones[i])) * 255);
for (let i = 0; i < NV; i++) {
  wU16[4 * i] = u16(aW[4 * i] / GEO_MAX); wU16[4 * i + 1] = u16(aW[4 * i + 1]);
  wU16[4 * i + 2] = u16(aW[4 * i + 2]); wU16[4 * i + 3] = u16(aW[4 * i + 3]);
}
const buffer = root.listBuffers()[0];
const acc = (array, type, normalized = false) => doc.createAccessor().setArray(array).setType(type).setNormalized(normalized).setBuffer(buffer);
prim.setAttribute('POSITION', acc(pos, 'VEC3'));
prim.setAttribute('NORMAL', acc(nrm, 'VEC3'));
prim.setAttribute('JOINTS_0', acc(skinIdx, 'VEC4'));
prim.setAttribute('WEIGHTS_0', acc(skinU8, 'VEC4', true));
prim.setAttribute('_ZONE', acc(zoneU8, 'VEC4', true));
prim.setAttribute('_W', acc(wU16, 'VEC4', true));
const uU16 = new Uint16Array(NV);
for (let i = 0; i < NV; i++) uU16[i] = u16(aU[i]);
prim.setAttribute('_U', acc(uU16, 'SCALAR', true));      // vị trí dọc thân 0 = chóp đuôi … 1 = gáy/đầu (sóng năng lượng)
prim.addTarget(doc.createPrimitiveTarget('Breath').setAttribute('POSITION', acc(ribs, 'VEC3')));
gMesh.setWeights([0]);
gNode.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
for (let p = gNode.getParentNode(); p; p = p.getParentNode()) p.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
const r4 = (v) => Math.round(v * 1e4) / 1e4;
gMesh.setExtras({
  targetNames: ['Breath'],
  kimlong: {
    version: 4,
    source: { file: path.basename(args.in), sha256: crypto.createHash('sha256').update(inBytes).digest('hex'), license: 'CC0-1.0 (grab3d.com "Chinese Dragon")' },
    boneCount: BONE_COUNT, segments: SEGMENTS, jawBone: JAW_BONE, stretch: STRETCH,
    legs: LEGS.map((l, j) => (toes[j] ? { ...l, toes: toes[j].map((t) => ({ root: t.root.map(r4), axis: t.axis.map(r4) })) } : l)),
    M, CP: CP.flatMap((p) => [r4(p.x), r4(p.y), r4(p.z)]), bT: bT.flatMap((v) => [r4(v.x), r4(v.y), r4(v.z)]),
    bN: bN.flatMap((v) => [r4(v.x), r4(v.y), r4(v.z)]), profR: profR.map(r4), R_REF: r4(R_REF), S_RUN: r4(S_RUN), uC: r4(uC),
    geoMax: GEO_MAX, headCore: headCore.map(r4),
    jaw: jaw.meta,
  },
});

// ------------------------------------------------------------------ 5. nén (như bản gốc) + texture
const texSize = args.tex ? Number(args.tex) : 0;
await doc.transform(
  prune(),
  ...(texSize ? [textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [texSize, texSize], quality: 88 })] : []),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);
const out = await io.writeBinary(doc);
fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
fs.writeFileSync(args.out, out);
console.log(`[bake] xong: ${args.out} (${(out.byteLength / 1048576).toFixed(2)} MB), xương ${BONE_COUNT}, hàm ${jaw.meta.count} đỉnh, ${Date.now() - t0} ms`);

// ------------------------------------------------------------------ tiện ích: ghi PNG (ảnh kiểm tra cho người duyệt)
function writePNG(file, w, h, rgba) {
  const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (type, data) => {
    const t = Buffer.from(type), len = Buffer.alloc(4), c = Buffer.alloc(4);
    len.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([t, data])));
    return Buffer.concat([len, t, data, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
