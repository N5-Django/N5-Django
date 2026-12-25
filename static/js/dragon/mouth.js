import * as THREE from 'three';

/*
 * Kim Long – KHUÔN MIỆNG rồng vàng (vòng 9).
 *
 * Model gốc là tượng khép miệng: môi trên và môi dưới dính liền, bên trong không có gì. Bản cũ chỉ kéo giãn lớp da đó nên miệng
 * trông như một hộp tối, cùn. Lúc nạp model, module này:
 *   1. carveMouth()    – CẮT lưới đúng theo nét môi nghệ nhân đã tạc (SEAM: từ đầu mõm, vểnh lên tận má) → hai mép môi rời nhau
 *                        thật; gán lại trọng số xương hàm quanh bản lề đặt ở khoé miệng; tính dáng "gầm" (morph Roar): mõm trên hếch
 *                        lên, môi nhếch, cánh mũi nở, râu mép hất lên khỏi miệng.
 *   2. buildInterior() – dựng khoang miệng: vòm họng, họng sâu, sàn miệng, lưỡi uốn, màng má, viền môi vàng dày, bốn nanh ngà
 *                        (ít răng – không dữ). Dùng chung bộ xương với rồng; lúc khép miệng mọi thứ co lại, nằm gọn bên trong.
 *
 * Toạ độ "khung đầu" (đơn vị mô hình): f hướng mõm, u hướng lên, s hướng sang bên, gốc O giữa hai hốc mắt (meta.jaw.head).
 */

export const MOUTH = {
  // nét môi (f, u) nhìn ngang: khoé miệng → đầu mõm – đi ngay dưới viền vàng của môi trên
  seam: [[-0.2, -0.262], [-0.12, -0.27], [-0.05, -0.29], [0, -0.322], [0.05, -0.368], [0.1, -0.41], [0.2, -0.436], [0.3, -0.464],
    [0.36, -0.478], [0.42, -0.485], [0.7, -0.487]],
  philtrum: 0.04,     // giữa môi trên cong lên (nhân trung) – nét chữ M của môi rồng
  hinge: [-0.2, -0.262],
  jaw: 40,            // độ: hàm dưới hạ tối đa
  snout: 15,          // độ: mõm trên hếch lên tối đa
  whisker: { up: 40, back: 54 },   // độ: râu mép hất lên / ngả ra sau khi gầm
};
const CORNER = MOUTH.seam[0][0], HEAD_BONE = 51, JAW_BONE = 70;
const RAD = Math.PI / 180;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// đường môi trơn (Hermite qua các mốc); phía sau khoé kéo dài theo hướng viền má
const slope = MOUTH.seam.map((_, i, a) => { const p = a[Math.max(0, i - 1)], q = a[Math.min(a.length - 1, i + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); });
function seamU(f, s = 0.3) {
  if (f > 0.3) return seamSide(f) + MOUTH.philtrum * sm(0.3, 0.42, f) * Math.exp(-(s * s) / 0.0121);
  return seamSide(f);
}
function seamSide(f) {
  const P = MOUTH.seam;
  if (f <= P[0][0]) return P[0][1] - 0.3 * (f - P[0][0]);
  if (f >= P[P.length - 1][0]) return P[P.length - 1][1];
  let i = 0; while (f > P[i + 1][0]) i++;
  const h = P[i + 1][0] - P[i][0], t = (f - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * slope[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * slope[i + 1];
}
const sLimit = (f) => lerp(0.47, 0.36, sm(0, 0.12, f));      // bề ngang vùng được cắt (ngoài đó là râu mép)

// trọng số hàm dưới: 1 ở cằm và chòm râu cằm (beard), tắt dần phía sau bản lề và ở mang tai; phần cổ thấp hơn cằm không dính vào hàm
function jawWeight(f, u, s, beard = 0) {
  if (beard) return 1;
  let w = sm(-0.46, -0.1, f) * sm(-0.74, -0.6, u);
  if (f < CORNER) w *= sm(0.1, -0.1, u - seamU(f));
  if (f < 0.1) w *= 1 - sm(0.37, 0.5, Math.abs(s));
  return w;
}
// dáng gầm của phần trên (đầu): xoay mõm quanh gốc sống mũi, nhếch môi, nở cánh mũi. Trả về [df, du, ds]
function roarUpper(f, u, s, out) {
  const pf = 0, pu = -0.12, a = MOUTH.snout * RAD * sm(0.0, 0.36, f) * (1 - sm(-0.02, 0.12, u));
  const x = f - pf, y = u - pu, c = Math.cos(a), n = Math.sin(a);
  let df = x * c - y * n - x, du = x * n + y * c - y, ds = 0;
  const lip = sm(0.16, 0, u - seamU(f, s)) * sm(CORNER, 0.1, f), side = Math.sign(s) || 1;
  du += 0.022 * lip * sm(0.05, 0.3, f);                                   // môi trên nhếch
  ds += side * 0.022 * lip * sm(0.05, 0.2, Math.abs(s));                  // khoé môi bành ra
  const nose = Math.exp(-((f - 0.48) ** 2) / 0.012 - ((u + 0.28) ** 2) / 0.008 - ((Math.abs(s) - 0.15) ** 2) / 0.006);
  ds += side * 0.03 * nose; du += 0.016 * nose;                           // cánh mũi nở
  const cheek = Math.exp(-((f + 0.12) ** 2) / 0.02 - ((u + 0.16) ** 2) / 0.012);
  ds += side * 0.02 * cheek * sm(0.15, 0.3, Math.abs(s)); du += 0.012 * cheek;   // gò má đẩy lên
  out[0] = df; out[1] = du; out[2] = ds;
  return out;
}
// dáng gầm của hàm dưới (trước khi xương hàm xoay): môi dưới đưa ra, cằm – yết hầu phồng
function roarLower(f, u, s, out) {
  const side = Math.sign(s) || 1, lip = sm(-0.16, 0, u - seamU(f, s)) * sm(CORNER, 0.12, f);
  const belly = sm(-0.36, -0.12, f) * (1 - sm(0.06, 0.26, f)) * sm(-0.3, -0.42, u) * sm(-0.62, -0.5, u);
  out[0] = 0.02 * lip; out[1] = -0.035 * belly; out[2] = side * 0.018 * lip * sm(0.05, 0.2, Math.abs(s));
  return out;
}

const plain = (a) => {
  if (!a.isInterleavedBufferAttribute) return a.array;
  const A = a.data.array, st = a.data.stride, k = a.itemSize, out = new A.constructor(a.count * k);
  for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) out[i * k + c] = A[i * st + a.offset + c];
  return out;
};

/*
 * src: { pos, nrm, ribs (Float32Array), index, attrs: { uv, skinIndex, skinWeight, zone, w, u } (BufferAttribute gốc), head }
 * → { pos, nrm, ribs, roar, index, attrs (BufferAttribute mới, thêm đỉnh ở mép cắt), rim: [[f, u, s]…] (môi, từ khoé +S vòng qua mõm
 *     tới khoé −S), hinge: [x, y, z] }
 */
export function carveMouth(src) {
  const { head } = src, N0 = src.pos.length / 3, index = src.index;
  const O = head.O, F = head.F, U = head.U, S = head.S;
  const raw = {}; for (const k in src.attrs) raw[k] = plain(src.attrs[k]);
  const uMax = src.attrs.u.normalized ? (raw.u instanceof Uint16Array ? 65535 : raw.u instanceof Uint8Array ? 255 : 1) : 1;
  // 1. toạ độ đầu cho các đỉnh thuộc đầu
  const H = new Float32Array(N0 * 3), isHead = new Uint8Array(N0);
  for (let i = 0; i < N0; i++) {
    if (raw.u[i] < 0.9 * uMax) continue;
    const x = src.pos[3 * i] - O[0], y = src.pos[3 * i + 1] - O[1], z = src.pos[3 * i + 2] - O[2];
    const f = x * F[0] + y * F[1] + z * F[2];
    if (f < -1.7) continue;
    isHead[i] = 1; H[3 * i] = f; H[3 * i + 1] = x * U[0] + y * U[1] + z * U[2]; H[3 * i + 2] = x * S[0] + y * S[1] + z * S[2];
  }
  const heads = [];
  for (let t = 0; t < index.length; t += 3) if (isHead[index[t]] && isHead[index[t + 1]] && isHead[index[t + 2]]) heads.push(t);
  // khối liền nhau (theo vị trí, bỏ qua đường ghép UV) gồm các đỉnh thoả cand và chứa ít nhất một đỉnh hạt giống
  const blob = (cand, seed) => {
    const weld = new Map(), id = new Int32Array(N0).fill(-1), par = [], find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
    for (const t of heads) {
      const v = [index[t], index[t + 1], index[t + 2]];
      if (!cand(v[0]) || !cand(v[1]) || !cand(v[2])) continue;
      for (const i of v) if (id[i] < 0) {
        const key = Math.round(src.pos[3 * i] * 5e3) + ',' + Math.round(src.pos[3 * i + 1] * 5e3) + ',' + Math.round(src.pos[3 * i + 2] * 5e3);
        let q = weld.get(key); if (q === undefined) { q = par.length; par.push(q); weld.set(key, q); }
        id[i] = q;
      }
      par[find(id[v[0]])] = find(id[v[1]]); par[find(id[v[1]])] = find(id[v[2]]);
    }
    const ok = new Set(); for (let i = 0; i < N0; i++) if (id[i] >= 0 && seed(H[3 * i], H[3 * i + 1], H[3 * i + 2])) ok.add(find(id[i]));
    return (i) => id[i] >= 0 && ok.has(find(id[i]));
  };
  // 2. râu mép: bắt đầu ở đoạn râu chắc chắn nằm ngoài môi, không đi vào mặt môi (|s| < 0,33); gốc râu chỉ ở f > 0,12 nên không loang
  // qua má sang bờm. Chòm râu cằm: phần thấp hơn cằm, bắt đầu ngay dưới môi dưới (cổ và bờm không dính vào).
  const isWhisk = blob((i) => { const s = Math.abs(H[3 * i + 2]); return s > 0.33 && (s > 0.5 || (H[3 * i] > 0.12 && H[3 * i + 1] > -0.62)); },
    (f, u, s) => Math.abs(s) > 0.6 && Math.abs(s) < 0.85 && f > 0 && f < 0.3 && u > -0.7 && u < -0.42);
  const isBeard = blob((i) => H[3 * i + 1] < -0.6 && Math.abs(H[3 * i + 2]) < 0.6, (f, u, s) => f > 0.25 && f < 0.5 && u > -0.8 && u < -0.64 && Math.abs(s) < 0.16);
  const whisk = (i) => (isWhisk(i) ? sm(0.33, 0.47, Math.abs(H[3 * i + 2])) || 1e-3 : 0);
  // gốc râu: trọng tâm vành nối với môi
  const rootAt = { 1: [0, 0, 0, 0], '-1': [0, 0, 0, 0] };
  const W = new Float32Array(N0);
  for (let i = 0; i < N0; i++) {
    const w = whisk(i); if (!w) continue; W[i] = w;
    const s = H[3 * i + 2], r = rootAt[Math.sign(s)];
    if (Math.abs(s) < 0.4) { r[0] += H[3 * i]; r[1] += H[3 * i + 1]; r[2] += s; r[3]++; }
  }
  for (const k of [1, -1]) { const r = rootAt[k]; if (r[3]) { r[0] /= r[3]; r[1] /= r[3]; r[2] /= r[3]; } else { r[0] = 0.3; r[1] = -0.35; r[2] = 0.36 * k; } }

  // 3. cắt các tam giác vắt qua nét môi
  const C = (i) => H[3 * i + 1] - seamU(H[3 * i], H[3 * i + 2]);
  const inCut = (i) => H[3 * i] > CORNER && Math.abs(H[3 * i + 2]) < sLimit(H[3 * i]) && !W[i];
  const extra = [], made = new Map(), segs = [], out = [], drop = new Uint8Array(index.length / 3);
  const cutAt = (a, b, up) => {                                    // đỉnh mới trên cạnh ab, bản của mép trên (up = 1) hoặc mép dưới
    const lo = Math.min(a, b), hi = Math.max(a, b), key = (lo * N0 + hi) * 2 + up;
    let q = made.get(key);
    if (q === undefined) {
      const ca = C(lo), t = ca / (ca - C(hi));
      q = N0 + extra.length; extra.push({ a: lo, b: hi, t, up }); made.set(key, q);
    }
    return q;
  };
  for (const t of heads) {
    const v = [index[t], index[t + 1], index[t + 2]];
    if (!inCut(v[0]) || !inCut(v[1]) || !inCut(v[2])) continue;
    const g = v.map((i) => (C(i) >= 0 ? 1 : 0)), up = g[0] + g[1] + g[2];
    if (up === 0 || up === 3) continue;
    const lone = up === 1 ? g.indexOf(1) : g.indexOf(0);
    const p = v[lone], q = v[(lone + 1) % 3], r = v[(lone + 2) % 3], gp = g[lone], go = 1 - gp;
    const m1p = cutAt(p, q, gp), m2p = cutAt(p, r, gp), m1o = cutAt(p, q, go), m2o = cutAt(p, r, go);
    drop[t / 3] = 1;
    out.push(p, m1p, m2p, m1o, q, r, m1o, r, m2o);
    segs.push(gp ? [m1p, m2p] : [m1o, m2o]);
  }
  // 4. ghép mảng mới
  const N = N0 + extra.length, X = extra.length;
  const grow = (A, k, cb) => { const B = new A.constructor(N * k); B.set(A); const int = !(A instanceof Float32Array);
    for (let e = 0; e < X; e++) { const { a, b, t } = extra[e]; for (let c = 0; c < k; c++) { const x = lerp(A[a * k + c], A[b * k + c], t); B[(N0 + e) * k + c] = int ? Math.round(x) : x; } }
    if (cb) cb(B); return B; };
  const pos = grow(src.pos, 3), nrm = grow(src.nrm, 3), ribs = grow(src.ribs, 3);
  const HH = grow(H, 3), roar = new Float32Array(N * 3), roarN = new Float32Array(N * 3);
  const at = {};
  for (const k of ['uv', 'zone', 'w', 'u']) at[k] = grow(raw[k], src.attrs[k].itemSize);
  const SI = grow(raw.skinIndex, 4), SW = grow(raw.skinWeight, 4), full = SW instanceof Float32Array ? 1 : SW instanceof Uint16Array ? 65535 : 255;
  for (let e = 0; e < X; e++) {                                    // xương không nội suy được: chép từ đầu cạnh nằm cùng phía
    const { a, b, up } = extra[e], src0 = (C(a) >= 0 ? 1 : 0) === up ? a : b;
    for (let c = 0; c < 4; c++) { SI[(N0 + e) * 4 + c] = SI[src0 * 4 + c]; SW[(N0 + e) * 4 + c] = SW[src0 * 4 + c]; }
  }
  const idx = new Uint32Array(index.length - 3 * segs.length + out.length);
  let o = 0; for (let t = 0; t < index.length; t += 3) if (!drop[t / 3]) { idx[o++] = index[t]; idx[o++] = index[t + 1]; idx[o++] = index[t + 2]; }
  idx.set(out, o);

  // 5. trọng số hàm mới + dáng gầm
  const d = [0, 0, 0], wArr = at.w, wK = src.attrs.w.itemSize, wMax = wArr instanceof Float32Array ? 1 : wArr instanceof Uint16Array ? 65535 : 255;
  const put = (i, v) => { for (let c = 0; c < 3; c++) roar[3 * i + c] = v[0] * F[c] + v[1] * U[c] + v[2] * S[c]; };
  // pháp tuyến xoay theo: M = hàm xoay một vectơ (f, u, s)
  const turnN = (i, M) => {
    const x = nrm[3 * i], y = nrm[3 * i + 1], z = nrm[3 * i + 2];
    const n = [x * F[0] + y * F[1] + z * F[2], x * U[0] + y * U[1] + z * U[2], x * S[0] + y * S[1] + z * S[2]], r = M(n);
    for (let c = 0; c < 3; c++) roarN[3 * i + c] = (r[0] - n[0]) * F[c] + (r[1] - n[1]) * U[c] + (r[2] - n[2]) * S[c];
  };
  const cu = Math.cos(MOUTH.whisker.up * RAD), su = Math.sin(MOUTH.whisker.up * RAD), cb = Math.cos(MOUTH.whisker.back * RAD), sb = Math.sin(MOUTH.whisker.back * RAD);
  for (let i = 0; i < N; i++) {
    if (i < N0 && !isHead[i]) continue;
    const f = HH[3 * i], u = HH[3 * i + 1], s = HH[3 * i + 2];
    // gỡ trọng số hàm cũ (nướng sẵn trong file) trả về xương đầu
    let old = 0, slotH = -1, slotFree = -1;
    for (let c = 0; c < 4; c++) { const b = SI[4 * i + c], w = SW[4 * i + c]; if (b === JAW_BONE && w) { old += w; SW[4 * i + c] = 0; } else if (b === HEAD_BONE && w) slotH = c; }
    for (let c = 3; c >= 0; c--) if (!SW[4 * i + c]) slotFree = c;
    if (old) { if (slotH < 0) { slotH = slotFree; SI[4 * i + slotH] = HEAD_BONE; SW[4 * i + slotH] = 0; } SW[4 * i + slotH] += old; }
    wArr[wK * i + 2] = 0; wArr[wK * i + 1] = 0;                    // aW.z (hàm), aW.y (khe môi) của bản cũ không dùng nữa
    if (i < N0 && W[i]) {                                          // râu mép: xoay quanh gốc – hất lên rồi ngả ra sau
      const k = Math.sign(s), r = rootAt[k], w = W[i], x = f - r[0], y = u - r[1], z = (s - r[2]) * k;
      const z1 = z * cu - y * su, y1 = z * su + y * cu, x2 = x * cb - z1 * sb, z2 = x * sb + z1 * cb;
      roarUpper(r[0], r[1], r[2], d);
      put(i, [d[0] + (x2 - x) * w, d[1] + (y1 - y) * w, d[2] + (z2 - z) * k * w]);
      turnN(i, (n) => { const nz = n[2] * k, za = nz * cu - n[1] * su, ya = nz * su + n[1] * cu, xb = n[0] * cb - za * sb, zb = n[0] * sb + za * cb; return [lerp(n[0], xb, w), lerp(n[1], ya, w), lerp(n[2], zb * k, w)]; });
      continue;
    }
    const below = i >= N0 ? !extra[i - N0].up : f > CORNER ? C(i) < 0 : true;
    const beard = i < N0 && isBeard(i), near = beard || (f > -0.8 && u < 0.4 && u > -0.9 && Math.abs(s) < 0.75);
    const w = below && near ? jawWeight(f, u, s, beard) : 0;
    if (w > 0.004) {
      let sum = 0, fr = -1;
      for (let c = 0; c < 4; c++) { if (SW[4 * i + c]) { SW[4 * i + c] = full === 1 ? SW[4 * i + c] * (1 - w) : Math.round(SW[4 * i + c] * (1 - w)); sum += SW[4 * i + c]; } if (!SW[4 * i + c] && fr < 0) fr = c; }
      if (fr >= 0) { SI[4 * i + fr] = JAW_BONE; SW[4 * i + fr] = full - sum; }
    }
    if (near) {
      if (w > 0.004) { const a = roarLower(f, u, s, [0, 0, 0]), b = f < CORNER ? roarUpper(f, u, s, [0, 0, 0]) : a; put(i, [lerp(b[0], a[0], w), lerp(b[1], a[1], w), lerp(b[2], a[2], w)]); }
      else {
        put(i, roarUpper(f, u, s, d));
        const an = MOUTH.snout * RAD * sm(0.0, 0.36, f) * (1 - sm(-0.02, 0.12, u));
        if (an > 0.01) turnN(i, (n) => [n[0] * Math.cos(an) - n[1] * Math.sin(an), n[0] * Math.sin(an) + n[1] * Math.cos(an), n[2]]);
      }
      // aW.y: gần mép môi (hắt ánh lửa trong miệng ra); aW.z: phần thuộc hàm dưới (mang hàm được phủ vảy nhỏ)
      if (f > CORNER - 0.05) wArr[wK * i + 1] = wMax * sm(0.13, 0, Math.abs(u - seamU(f, s))) * sm(0.6, 0.4, Math.abs(s));
      wArr[wK * i + 2] = wMax * w;
    }
  }
  const attr = (k, A) => new THREE.BufferAttribute(A, src.attrs[k].itemSize, src.attrs[k].normalized);
  const P3 = (f, u, s) => [0, 1, 2].map((c) => O[c] + F[c] * f + U[c] * u + S[c] * s);
  return { pos, nrm, ribs, roar, roarN, index: idx, rim: traceRim(segs, HH), hinge: P3(MOUTH.hinge[0], MOUTH.hinge[1], 0), whiskers: rootAt,
    attrs: { uv: attr('uv', at.uv), zone: attr('zone', at.zone), w: attr('w', at.w), u: attr('u', at.u), skinIndex: attr('skinIndex', SI), skinWeight: attr('skinWeight', SW) },
    stats: { cut: segs.length, added: X, N } };
}

// Đường môi: quét tia từ tâm miệng (f = 0,05) ra xung quanh, lấy giao điểm NGOÀI CÙNG với vết cắt → bỏ qua nếp gấp nằm sâu trong khe môi.
// Trả về [[f, u, s]…] từ khoé miệng bên +S, vòng qua đầu mõm, tới khoé bên −S.
const RAYS = 96, FAN = 119 * RAD, FC = 0.05;
function traceRim(segs, H) {
  const hit = Array.from({ length: RAYS + 1 }, () => null);
  for (const [a, b] of segs) {
    const A = [H[3 * a] - FC, H[3 * a + 1], H[3 * a + 2]], B = [H[3 * b] - FC, H[3 * b + 1], H[3 * b + 2]];
    const ta = Math.atan2(A[2], A[0]), tb = Math.atan2(B[2], B[0]);
    if (Math.abs(ta - tb) > 2) continue;
    const lo = Math.min(ta, tb), hi = Math.max(ta, tb);
    for (let j = Math.max(0, Math.ceil((FAN - hi) / (2 * FAN) * RAYS)); j <= RAYS && FAN - 2 * FAN * j / RAYS >= lo; j++) {
      const th = FAN - 2 * FAN * j / RAYS, cx = Math.cos(th), sx = Math.sin(th);
      const da = A[0] * sx - A[2] * cx, db = B[0] * sx - B[2] * cx, t = Math.abs(da - db) < 1e-9 ? 0.5 : clamp(da / (da - db), 0, 1);
      const p = [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)], r = Math.hypot(p[0], p[2]);
      if (!hit[j] || r > hit[j].r) hit[j] = { r, u: p[1], th };
    }
  }
  const out = [];
  for (let j = 0; j <= RAYS; j++) if (hit[j]) out.push([FC + hit[j].r * Math.cos(hit[j].th), hit[j].u, hit[j].r * Math.sin(hit[j].th)]);
  return out;
}

// lấy mẫu lại đường gấp khúc thành n + 1 điểm cách đều, làm trơn nhẹ
export function smoothRim(rim, n) {
  let P = rim.map((p) => p.slice());
  for (let k = 0; k < 2; k++) P = P.map((p, i) => (i && i < P.length - 1 ? [0, 1, 2].map((c) => 0.25 * P[i - 1][c] + 0.5 * p[c] + 0.25 * P[i + 1][c]) : p));
  const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
  const out = [];
  for (let j = 0, q = 0; j <= n; j++) {
    const s = cum[cum.length - 1] * j / n; while (q < P.length - 2 && cum[q + 1] < s) q++;
    const t = clamp((s - cum[q]) / Math.max(1e-9, cum[q + 1] - cum[q]), 0, 1);
    out.push([0, 1, 2].map((c) => lerp(P[q][c], P[q + 1][c], t)));
  }
  return out;
}

// ------------------------------------------------------------------ KHOANG MIỆNG
const GOLD = [0.93, 0.62, 0.2], FLESH = [0.27, 0.022, 0.014], DEEP = [0.05, 0.005, 0.004], TONGUE = [0.62, 0.05, 0.03], IVORY = [0.98, 0.84, 0.6];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/*
 * carved: kết quả carveMouth(); mesh: SkinnedMesh rồng (đã bind); uniforms: { uMouthGlow } dùng chung.
 * → SkinnedMesh con của mesh, một lần vẽ; morph 0 = độ gầm (đặt bằng open).
 */
export function buildInterior({ carved, head, mesh, uniforms }) {
  const P = [], Rr = [], Cc = [], Mm = [], Wj = [], I = [], a3 = [0, 0, 0], b3 = [0, 0, 0];
  // thêm đỉnh: vị trí khép (f, u, s), trọng số hàm w, độ dời thêm khi gầm ex, màu, [kim loại, nhám, ánh lửa]
  const vert = (q, w, ex, col, mat, ao = 1) => {
    roarUpper(q[0], q[1], q[2], a3); roarLower(q[0], q[1], q[2], b3);
    P.push(q[0], q[1], q[2]); Rr.push(lerp(a3[0], b3[0], w) + ex[0], lerp(a3[1], b3[1], w) + ex[1], lerp(a3[2], b3[2], w) + ex[2]);
    Cc.push(...col); Mm.push(...mat, ao); Wj.push(w);
    return P.length / 3 - 1;
  };
  const grid = (rows, cols, base, flip = false) => {
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const a = base + r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      if (flip) I.push(a, d, b, b, d, e); else I.push(a, b, d, b, e, d);
    }
  };
  const N = 64, rim = smoothRim(carved.rim, N), Z = [0, 0, 0];
  // hướng ra ngoài tại mỗi điểm môi (trong mặt phẳng ngang)
  const outward = rim.map((p, i) => { const a = rim[Math.max(0, i - 1)], b = rim[Math.min(N, i + 1)]; let x = b[2] - a[2], z = -(b[0] - a[0]); const l = Math.hypot(x, z) || 1; x /= l; z /= l; if (x * (p[0] - 0.05) + z * p[2] < 0) { x = -x; z = -z; } return [x, z]; });
  const inset = (i, d, du = 0) => [rim[i][0] - outward[i][0] * d, rim[i][1] + du, rim[i][2] - outward[i][1] * d];
  const wLow = (q) => jawWeight(q[0], Math.min(q[1], seamU(q[0], q[2]) - 0.02), q[2]);
  const x01 = (i) => 1 - Math.abs(i / N - 0.5) * 2;                              // 0 = khoé miệng, 1 = chính giữa mõm

  // 1. viền môi vàng: ống tròn chạy dọc môi trên và môi dưới; khép miệng thì co về trong khe
  const RING = 9;
  for (const low of [0, 1]) {
    const base = P.length / 3;
    for (let i = 0; i <= N; i++) {
      const x = x01(i), r = (low ? 0.025 : 0.029) * (0.32 + 0.68 * sm(0, 0.35, x)), q = inset(i, 0.022), w = low ? wLow(q) : 0, c0 = inset(i, 0.006), dy = (low ? -0.45 : 0.45) * r;
      for (let k = 0; k < RING; k++) {
        const th = k / (RING - 1) * Math.PI * 2, ox = Math.cos(th) * r, oy = Math.sin(th) * r + dy;
        const ex = [c0[0] + outward[i][0] * ox - q[0], c0[1] + oy - q[1], c0[2] + outward[i][1] * ox - q[2]];
        const inner = clamp(-Math.cos(th) * 0.7 + (low ? 0.4 : -0.4) * Math.sin(th), 0, 1);
        vert(q, w, ex, mix3(GOLD, [0.6, 0.22, 0.07], inner * 0.7), [0.95, 0.3, 0.5 * inner], 1 - 0.45 * inner);
      }
    }
    grid(N + 1, RING, base);
  }

  // 2. vòm miệng (trên) và sàn miệng (dưới): lát cắt cong từ môi phải sang môi trái, nối liền xuống họng
  const HALF = N / 2, ARC = 13, THROAT = 9;
  const corner = [inset(0, 0.02), inset(N, 0.02)];
  for (const low of [0, 1]) {
    const base = P.length / 3; let rows = 0;
    const row = (R, L, h, glow, tone, wFix = null) => {
      for (let k = 0; k < ARC; k++) {
        const ph = k / (ARC - 1) * Math.PI, m = (1 - Math.cos(ph)) / 2, lift = Math.pow(Math.sin(ph), 0.8) * h;
        const q = [lerp(R[0], L[0], m), lerp(R[1], L[1], m) + (low ? -lift : lift), lerp(R[2], L[2], m)];
        const rib = 0.86 + 0.14 * Math.sin(q[0] * 62), deep = clamp(tone + 0.35 * Math.sin(ph), 0, 1);
        vert(q, low ? (wFix === null ? wLow(q) : wFix) : 0, Z, mix3(FLESH, DEEP, deep).map((v) => v * rib), [0, 0.5, glow], lerp(0.62, 0.16, deep));
      }
      rows++;
    };
    for (let i = 0; i < HALF; i++) {                                           // từ đầu mõm vào tới khoé
      const x = i / HALF, h = low ? lerp(0.012, 0.055, sm(0, 0.4, x)) : lerp(0.02, 0.115, sm(0, 0.5, x));
      row(inset(HALF - i, 0.02), inset(HALF + i, 0.02), h, lerp(0.16, 0.6, x), 0.15 + 0.5 * x);
    }
    const wc = wLow(corner[0]);
    for (let k = 0; k <= THROAT; k++) {                                        // họng: thắt dần, chìm vào cổ
      const t = k / THROAT, hw = lerp(1, 0.16, sm(0, 1, t)), f = lerp((corner[0][0] + corner[1][0]) / 2, -0.66, t), uc = lerp(corner[0][1], -0.2, t), mid = (corner[0][2] + corner[1][2]) / 2 * (1 - t);
      const hs = (corner[0][2] - corner[1][2]) / 2 * hw;
      row([f, uc, mid + hs], [f, uc, mid - hs], low ? lerp(0.055, 0.05, t) : lerp(0.115, 0.05, t), lerp(0.62, 1.25, sm(0, 0.8, t)), 0.65 + 0.3 * t, low ? wc * Math.pow(1 - t, 1.6) : null);
    }
    grid(rows, ARC, base, !!low);
  }

  // 3. màng má: hai dải nối môi trên – môi dưới gần khoé miệng, mép trước lõm vào
  const COLS = 13, STR = 5, REACH = 0.46;
  for (const sd of [0, 1]) for (const low of [0, 1]) {
    const base = P.length / 3;
    for (let r = 0; r < STR; r++) for (let c = 0; c < COLS; c++) {
      const x = c / (COLS - 1), fi = x * REACH * HALF, i0 = Math.floor(fi), t = fi - i0, A = inset(sd ? N - i0 : i0, 0.012), B = inset(sd ? N - i0 - 1 : i0 + 1, 0.012);
      const q = mix3(A, B, t), h = 0.52 * Math.pow(1 - x, 1.5) + 0.015, g = r / (STR - 1) * h, w = low ? 1 - g : g;
      vert(q, w * wLow(q), Z, mix3([0.5, 0.12, 0.04], FLESH, sm(0, 0.3, g)), [0.1, 0.45, 0.34 + 0.4 * (1 - x)], 0.5);
    }
    grid(STR, COLS, base, (sd + low) % 2 === 1);
  }

  // 4. lưỡi: dày, có rãnh giữa; gầm thì vươn ra và cuộn ngược lên như ngọn lửa (kiểu lưỡi rồng trong chạm khắc cổ)
  {
    const TL = 22, K = 15, base = P.length / 3, LEN = 0.78;
    // đường tâm khi gầm: tích phân góc uốn (khung hàm dưới, 0° = dọc hàm, + = hất lên)
    const bend = (t) => (-4 + 14 * sm(0.1, 0.5, t) - 8 * sm(0.4, 0.62, t) + 112 * sm(0.58, 1, t)) * RAD;
    let cf = -0.26, cu = seamU(-0.26) - 0.05;
    for (let r = 0; r < TL; r++) {
      const t = r / (TL - 1), f = lerp(-0.26, 0.33, t), u = seamU(f, 0.3) - 0.05, w = wLow([f, u, 0]);
      if (r) { const m = (r - 0.5) / (TL - 1), a = bend(m); cf += Math.cos(a) * LEN / (TL - 1); cu += Math.sin(a) * LEN / (TL - 1); }
      const a = bend(t), nf = -Math.sin(a), nu = Math.cos(a);                  // pháp tuyến của lưỡi
      const hw = 0.15 * (0.86 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 0.62) + 0.003;
      const th = lerp(0.058, 0.02, sm(0, 1, t)) * (t > 0.94 ? 1 - (t - 0.94) * 9 : 1);
      for (let k = 0; k < K; k++) {
        const g = k / (K - 1) * Math.PI * 2, cs = Math.cos(g), sn = Math.sin(g);
        const groove = sn > 0 ? -0.5 * th * Math.exp(-((cs / 0.24) ** 2)) * (1 - 0.7 * t) : 0, y = sn * th + groove + 0.03 * cs * cs * Math.sin(Math.PI * t);
        const q = [f, u + sn * th * 0.6, cs * hw * 0.8];
        vert(q, w, [cf + nf * y - q[0], cu + nu * y - q[1], cs * hw - q[2]], mix3([0.3, 0.02, 0.014], TONGUE, sm(0.05, 0.55, t) * (0.55 + 0.45 * sm(-0.2, 0.7, sn))), [0, 0.26, lerp(0.85, 0.08, sm(0, 0.85, t))], lerp(0.35, 0.95, sm(0.05, 0.7, t)));
      }
    }
    grid(TL, K, base, true);
  }

  // 5. nanh ngà: 4 nanh chính + 2 răng nhỏ ở hàm trên (ít răng – oai mà không dữ); khép miệng thì thu vào lợi
  const fang = (sd, fAt, low, len, r, lean) => {
    let bi = 0, bd = 9;
    for (let i = 0; i <= N; i++) { if ((sd > 0) !== (i < HALF)) continue; const d = Math.abs(rim[i][0] - fAt); if (d < bd && x01(i) < 0.93) { bd = d; bi = i; } }
    const b = inset(bi, 0.03, low ? -0.006 : 0.006), w = low ? wLow(b) : 0, dir = low ? 1 : -1, ow = outward[bi], RW = 7, K = 9, base = P.length / 3;
    for (let q = 0; q <= RW; q++) {
      const t = q / RW, rad = r * (1 - Math.pow(t, 1.7)) + 0.0005, back = -lean * len * t * t;
      for (let k = 0; k < K; k++) {
        const a = k / (K - 1) * Math.PI * 2, cx = Math.cos(a) * rad, cz = Math.sin(a) * rad;
        const ex = [back + cx * ow[0] - cz * ow[1] + ow[0] * 0.012 * t, dir * (len * t - 0.012), cx * ow[1] + cz * ow[0] + ow[1] * 0.02 * t];
        vert(b, w, ex, mix3([0.7, 0.36, 0.13], IVORY, sm(0, 0.34, t)), [0.02, 0.26, 0.2 * (1 - t)], 0.86);
      }
    }
    grid(RW + 1, K, base, !!low);
  };
  for (const sd of [1, -1]) {
    fang(sd, 0.4, 0, 0.19, 0.042, 0.4); fang(sd, 0.22, 0, 0.09, 0.03, 0.25);
    fang(sd, 0.31, 1, 0.15, 0.036, 0.3);
  }

  // ---- khung đầu → toạ độ mô hình
  const n = P.length / 3, { O, F, U, S } = head;
  const pos = new Float32Array(n * 3), roar = new Float32Array(n * 3), open = new Float32Array(n * 3), SI = new Uint8Array(n * 4), SW = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) {
      pos[3 * i + c] = O[c] + F[c] * P[3 * i] + U[c] * P[3 * i + 1] + S[c] * P[3 * i + 2];
      roar[3 * i + c] = F[c] * Rr[3 * i] + U[c] * Rr[3 * i + 1] + S[c] * Rr[3 * i + 2];
      open[3 * i + c] = pos[3 * i + c] + roar[3 * i + c];
    }
    SI[4 * i] = HEAD_BONE; SI[4 * i + 1] = JAW_BONE; SW[4 * i] = 1 - Wj[i]; SW[4 * i + 1] = Wj[i];
  }
  const g = new THREE.BufferGeometry();
  // pháp tuyến tính ở dáng há (lúc khép không ai thấy bên trong)
  g.setAttribute('position', new THREE.BufferAttribute(open, 3)); g.setIndex(I); g.computeVertexNormals();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Cc), 3));
  g.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(Mm), 4));   // kim loại, nhám, ánh lửa, độ che sáng
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  g.morphTargetsRelative = true;
  const mr = new THREE.BufferAttribute(roar, 3); mr.name = 'Roar';
  g.morphAttributes.position = [mr];
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 0, roughness: 0.4, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uMouthGlow = uniforms.uMouthGlow;
    sh.vertexShader = 'attribute vec4 aMat; varying vec4 vMat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat;');
    sh.fragmentShader = 'uniform float uMouthGlow; varying vec4 vMat;\n' + sh.fragmentShader
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMat.x; roughnessFactor = vMat.y;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float g = vMat.z; float t = g * uMouthGlow;                                              // hổ phách → vàng nóng (không đẩy lên trắng)
          vec3 fire = mix(mix(vec3(0.40, 0.05, 0.0), vec3(0.95, 0.34, 0.015), smoothstep(0.08, 0.45, t)), vec3(1.6, 0.98, 0.26), smoothstep(0.4, 1.1, t));
          totalEmissiveRadiance += fire * min(1.0, t * 1.9); }`)
      // trong miệng tối dần về phía họng: chỉ giảm ánh sáng bên ngoài, giữ nguyên ánh lửa
      .replace('#include <opaque_fragment>', 'outgoingLight = (outgoingLight - totalEmissiveRadiance) * vMat.w + totalEmissiveRadiance;\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'kimlong-mouth-4';
  const inner = new THREE.SkinnedMesh(g, mat);
  inner.name = 'KhoangMieng'; inner.frustumCulled = false;
  mesh.add(inner); inner.updateMatrixWorld(true);
  inner.bind(mesh.skeleton, mesh.bindMatrix);
  return inner;
}
