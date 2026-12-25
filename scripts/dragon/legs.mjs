/*
 * Kim Long – chia lại DA HAI CHÂN SAU (vòng 9), dùng bởi bake-dragon.mjs.
 *
 * Công thức gốc chia da chân theo độ cao và khoảng cách tới trục thân: da đùi trái còn dính vào cột sống, mu các ngón lại dính theo
 * ống chân, và cả bàn chân chỉ có một xương. Lúc bay chân không nhấc lên được, cố vung mạnh thì da bị kéo dãn.
 * Ở đây da được chia theo đúng giải phẫu: thân → đùi → ống chân (cùng gai gối) → bàn chân → từng ngón (mỗi ngón một xương).
 *
 * Toạ độ mô hình gốc: x ngang thân, y lên, z về phía đầu; bàn chân đặt bằng trên mặt đất (y ≈ 0).
 */
// Hướng năm ngón quanh cổ chân (độ, 0 = thẳng tới trước, + = quay về phía −x), đo trên mô hình
const FEET = { 2: [-105, -62, -27, 15, 155], 3: [-160, -42, -3, 40, 78] };
const TOE = { root: 0.27, from: 0.22, to: 0.4 };            // gốc ngón; đoạn da chuyển dần từ bàn chân sang ngón (cách cổ chân)
const KNEE = [-0.32, -0.02];                                // đoạn da chuyển đùi → ống chân (dọc thân, so với gối; + = về phía đuôi)
const SOFT = 18;                                            // độ mềm của dải da nối thân với đùi (số lượt làm mượt trên lưới)
export const TOE_COUNT = 10;

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ghi đè skinIdx / skinW (4 số mỗi đỉnh, tổng = 1) của hai chân sau.
 *  mesh: { NV, pos, nrm, canon, deg, adj } · body: { M, uB, dBody, rbOf, cx, cy, cz, bT } · firstToe: chỉ số xương ngón đầu tiên.
 *  Trả về khớp ngón từng chân: { 2: [{ root, axis }], 3: […] } (toạ độ mô hình, axis = trục cụp vuốt). */
export function bakeLegs({ mesh: { NV, pos, nrm, canon, deg, adj }, body: { M, uB, dBody, rbOf, cx, cy, cz, bT }, aU, legs, segments, firstToe, skinIdx, skinW }) {
  const spine = (i) => { const f = aU[i] * segments, s = Math.min(segments - 1, Math.floor(f)); return [s, f - s]; };
  const put = (i, list) => { for (let c = 0; c < 4; c++) { const [bone, w] = list[c] || [0, 0]; skinIdx[4 * i + c] = w > 0 ? bone : 0; skinW[4 * i + c] = w; } };
  // da nào công thức gốc gắn vào hai chân sau: trả hết về cột sống, bên dưới gắn lại từ đầu
  for (let i = 0; i < NV; i++) {
    if (![0, 1, 2, 3].some((c) => skinW[4 * i + c] > 0 && skinIdx[4 * i + c] >= 58 && skinIdx[4 * i + c] < 64)) continue;
    const [s, f] = spine(i); put(i, [[s, 1 - f], [s + 1, f]]);
  }
  const feet = {};
  for (const j of [2, 3]) {
    const { hip: H, knee: K, foot: F } = legs[j], side = Math.sign(H[0]);
    let hip = 0, near = Infinity;
    for (let k = 0; k < M; k++) { const d = Math.hypot(cx[k] - H[0], cy[k] - H[1], cz[k] - H[2]); if (d < near) { near = d; hip = k; } }
    const T = bT[hip], behind = (i) => (K[0] - pos[3 * i]) * T.x + (K[1] - pos[3 * i + 1]) * T.y + (K[2] - pos[3 * i + 2]) * T.z;   // dọc thân, so với gối
    const bone = (i, a, b) => {                              // khoảng cách từ đỉnh tới đoạn xương a–b
      const p = [0, 1, 2].map((c) => pos[3 * i + c] - a[c]), d = [0, 1, 2].map((c) => b[c] - a[c]);
      const t = Math.min(1, Math.max(0, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
      return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t);
    };
    // 1. loang từ ống chân ra khắp chân, gặp mặt da của thân (sát bán kính thân, mặt hướng ra ngoài) thì dừng
    const onLeg = (i) => {
      const x = pos[3 * i] * side, y = pos[3 * i + 1];
      if (x < 0.15 || y > 2 || Math.min(bone(i, H, K), bone(i, K, F)) > 0.95 || (behind(i) < -0.1 && y > 0.5 && x < 0.42)) return false;
      const k = Math.round(uB[i] * (M - 1)), far = dBody[i] / rbOf[i];
      const out = (pos[3 * i] - cx[k]) * nrm[3 * i] + (y - cy[k]) * nrm[3 * i + 1] + (pos[3 * i + 2] - cz[k]) * nrm[3 * i + 2];
      return far > 1.04 || (far > 0.8 && out < 0.1 * dBody[i]);
    };
    const leg = new Float32Array(NV), seen = new Uint8Array(NV), stack = [];
    for (let i = 0; i < NV; i++) if (canon[i] === i && pos[3 * i] * side > 0.15 && pos[3 * i + 1] < 0.6 && bone(i, K, F) < 0.22) { leg[i] = seen[i] = 1; stack.push(i); }
    while (stack.length) {
      const p = stack.pop();
      for (let e = deg[p]; e < deg[p + 1]; e++) { const q = adj[e]; if (!seen[q]) { seen[q] = 1; if (onLeg(q)) { leg[q] = 1; stack.push(q); } } }
    }
    // 2. làm mềm dải da nối thân với đùi: chỉ các đỉnh quanh ranh giới
    const ring = new Uint8Array(NV), band = [];
    for (let i = 0; i < NV; i++) for (let e = deg[i]; canon[i] === i && e < deg[i + 1]; e++) if (leg[adj[e]] !== leg[i]) { ring[i] = 1; band.push(i); break; }
    for (let w = 0; w < band.length; w++) { const p = band[w]; if (ring[p] <= SOFT) for (let e = deg[p]; e < deg[p + 1]; e++) if (!ring[adj[e]]) { ring[adj[e]] = ring[p] + 1; band.push(adj[e]); } }
    for (let pass = 0; pass < SOFT; pass++) {
      const next = band.map((p) => { let s = 0; for (let e = deg[p]; e < deg[p + 1]; e++) s += leg[adj[e]]; return s / (deg[p + 1] - deg[p]); });
      band.forEach((p, w) => { leg[p] = next[w]; });
    }
    // 3. chia theo xương
    const d = [0, 1, 2].map((c) => F[c] - K[c]), L = Math.hypot(...d), upper = 52 + 3 * j, lower = upper + 1, foot = upper + 2;
    const way = FEET[j].map((g) => [-Math.sin(g * Math.PI / 180), Math.cos(g * Math.PI / 180)]);      // hướng từng ngón (x, z)
    let count = 0;
    for (let i = 0; i < NV; i++) {
      const on = leg[canon[i]];
      if (on < 0.004) continue;
      count++;
      const y = pos[3 * i + 1], p = [0, 1, 2].map((c) => pos[3 * i + c] - K[c]), t = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / L;
      const wide = ss(0.2, 0.32, Math.sqrt(Math.max(0, p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - t * t)));  // cách trục ống chân: 0 ở cổ chân → 1 ở ngón
      const paw = 1 - ss(0.25 + 0.2 * wide, 0.47 + 0.02 * wide, y);                                   // ngón cao tới 0,47; trên nữa là gai gối
      if (paw > 0.004) {
        const x = pos[3 * i] - F[0], z = pos[3 * i + 2] - F[2], toe = ss(TOE.from, TOE.to, Math.hypot(x, z)) * paw, dot = way.map((w) => x * w[0] + z * w[1]);
        put(i, [[lower, 1 - paw], [foot, paw - toe], [firstToe + (j - 2) * 5 + dot.indexOf(Math.max(...dot)), toe]]);
      } else {
        const [s, f] = spine(i), shin = ss(KNEE[0], KNEE[1], behind(i));
        put(i, [[s, (1 - on) * (1 - f)], [s + 1, (1 - on) * f], [upper, on * (1 - shin)], [lower, on * shin]]);
      }
    }
    feet[j] = way.map(([x, z]) => ({ root: [F[0] + x * TOE.root, F[1], F[2] + z * TOE.root], axis: [z, 0, -x] }));
    console.log(`[bake] da chân sau ${j === 2 ? 'trái' : 'phải'}: ${count} đỉnh`);
  }
  return feet;
}
