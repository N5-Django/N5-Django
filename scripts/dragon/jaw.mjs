/*
 * Kim Long – HÀM DƯỚI cho model rồng (dùng trong bake-dragon.mjs).
 *
 * Model gốc là tượng miệng khép, không có xương. Ở đây chọn các đỉnh của hàm dưới (môi dưới, cằm, chòm râu cằm),
 * gán vào xương Jaw (con của Head) với bản lề nằm dưới mang tai; khe môi chuyển trọng số gắt (môi tách gọn), về phía
 * bản lề chuyển mềm (má giãn như da). Râu mép (mọc ở môi trên, vươn sang hai bên) không bị kéo theo.
 *
 * Toạ độ "khung đầu" (đơn vị mô hình): gốc O giữa hai hốc mắt, F hướng mõm (nằm ngang), U hướng lên, S hướng sang bên.
 * f = (v−O)·F, u = (v−O)·U, s = (v−O)·S. Thông số JAW chỉnh theo ảnh kiểm tra (--report).
 */
export const HEAD = {
  O: [0.393, 4.314, 2.876],          // giữa hai hốc mắt (cùng điểm look.js của thầy dùng để giữ màu mắt)
  F: [0.486, 0, 0.874],              // hướng mõm trong mặt phẳng ngang (look.js: front = d.xz · (.486, .874))
  U: [0, 1, 0],
  S: [0.874, 0, -0.486],
};
// Khe miệng: đường gấp khúc (f, u) từ khoé miệng tới đầu môi; bản lề; độ rộng chuyển tiếp ở môi / ở má.
export const JAW = {
  enabled: true,
  // khe miệng (f, u): mặt dưới hàm trên nằm ngang quanh u ≈ −0,45 (thống kê mặt ngang trong báo cáo)
  seam: [[-0.5, -0.40], [-0.25, -0.43], [0.05, -0.445], [0.35, -0.45], [0.7, -0.455]],
  // bản lề ngay sau khoé miệng (khoé ở f ≈ −0,15): khe há thành hình nêm – hẹp ở khoé, rộng ở đầu môi.
  // Đặt xa hơn (f −0,42) thì hàm tụt gần như song song, trông thành khối hộp (đã thử, xem known-issues).
  hinge: [-0.26, -0.39],             // (f, u) – trục bản lề song song S
  halfWidth: 0.62,                   // |s| tối đa của hàm dưới ở phía má
  frontWidth: 0.36, narrow: [-0.08, 0.2],   // phía trước khoé miệng chỉ còn môi dưới + chòm râu cằm
  lip: 0.014, cheek: 0.08,           // nửa bề rộng vùng chuyển trọng số: ở môi (gắt) → ở bản lề (mềm)
  back: 0.14,                        // phía sau bản lề bao xa thì hết ảnh hưởng
  round: 0.6,                        // mép ngoài môi dưới chỉ hạ 40 % so với giữa
  // hạt giống chắc chắn thuộc hàm dưới: cằm + chòm râu cằm, môi dưới (f, u, |s| tối đa)
  seeds: [[[0.15, 0.62], [-1.3, -0.56], 0.22], [[0.32, 0.64], [-0.53, -0.47], 0.2]],
};

export function bakeJaw({ THREE, NV, pos, nrm, uv, index, region, canon, adj, deg, report, writePNG, tex }) {
  const O = new THREE.Vector3(...HEAD.O), F = new THREE.Vector3(...HEAD.F).normalize(), U = new THREE.Vector3(...HEAD.U), S = new THREE.Vector3(...HEAD.S).normalize();
  const hf = new Float32Array(NV), hu = new Float32Array(NV), hs = new Float32Array(NV);
  const v = new THREE.Vector3();
  for (let i = 0; i < NV; i++) {
    v.fromArray(pos, i * 3).sub(O);
    hf[i] = v.dot(F); hu[i] = v.dot(U); hs[i] = v.dot(S);
  }
  const weight = new Float32Array(NV), seam = new Float32Array(NV);
  const meta = { count: 0 };
  if (report) {
    renderReport({ NV, pos, nrm, uv, hf, hu, hs, region, canon, report, writePNG, tex, weight: null, index });
    // thống kê mặt nằm ngang quanh miệng: pháp tuyến hướng lên (mặt trên hàm dưới) / xuống (mặt dưới hàm trên)
    const rows = [];
    for (let f0 = -0.7; f0 <= 0.75; f0 += 0.1) {
      const up = [], dn = [];
      for (let t = 0; t < index.length; t += 3) {
        const a = index[t], b = index[t + 1], c = index[t + 2];
        if (region[canon[a]] !== 5) continue;
        const f = (hf[a] + hf[b] + hf[c]) / 3, u = (hu[a] + hu[b] + hu[c]) / 3, sAbs = Math.abs((hs[a] + hs[b] + hs[c]) / 3);
        if (f < f0 || f >= f0 + 0.1 || sAbs > 0.3 || u < -0.9 || u > 0.1) continue;
        const ab = [pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]];
        const ac = [pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]];
        const ny = ab[2] * ac[0] - ab[0] * ac[2];
        const n2 = Math.hypot(ab[1] * ac[2] - ab[2] * ac[1], ny, ab[0] * ac[1] - ab[1] * ac[0]);
        if (n2 < 1e-12) continue;
        const cy = ny / n2;
        // pháp tuyến hình học có thể ngược với pháp tuyến đỉnh: lấy theo pháp tuyến đỉnh
        const vn = nrm[a * 3 + 1] + nrm[b * 3 + 1] + nrm[c * 3 + 1];
        const dir = Math.sign(vn) || Math.sign(cy);
        if (Math.abs(cy) < 0.75) continue;
        (dir > 0 ? up : dn).push(u);
      }
      const h = (arr) => { const bins = {}; for (const u of arr) { const k = (Math.round(u * 20) / 20).toFixed(2); bins[k] = (bins[k] || 0) + 1; } return Object.entries(bins).sort((x, y) => y[0] - x[0]).filter(([, n]) => n >= 3).map(([k, n]) => `${k}:${n}`).join(' '); };
      rows.push(`f ${f0.toFixed(1).padStart(4)}..${(f0 + 0.1).toFixed(1).padStart(4)} | lên  ${h(up)}\n                | xuống ${h(dn)}`);
    }
    console.log('[jaw] mặt ngang (u:số tam giác), |s|<0,3:\n' + rows.join('\n'));
  }

  if (JAW.enabled) {
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const seamU = (f) => {
      const p = JAW.seam;
      if (f <= p[0][0]) return p[0][1];
      for (let k = 1; k < p.length; k++) if (f <= p[k][0]) { const t = (f - p[k - 1][0]) / (p[k][0] - p[k - 1][0]); return p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t; }
      return p[p.length - 1][1];
    };
    const [fh, uh] = JAW.hinge, fFront = JAW.seam[JAW.seam.length - 1][0];
    const bandAt = (f) => JAW.cheek + (JAW.lip - JAW.cheek) * Math.sqrt(Math.min(1, Math.max(0, (f - fh) / (fFront - fh))));
    // bề ngang hàm: rộng ở má (sau khoé miệng), hẹp dần ra trước – chặn gốc râu mép rủ xuống dưới khe
    const sMaxAt = (f) => JAW.halfWidth + (JAW.frontWidth - JAW.halfWidth) * sm(JAW.narrow[0], JAW.narrow[1], f);
    // 1. ứng viên: thuộc đầu, dưới (khe miệng + nửa vùng chuyển), trước bản lề, trong bề ngang hàm
    const cand = new Uint8Array(NV);
    for (let i = 0; i < NV; i++) {
      if (canon[i] !== i || region[i] !== 5) continue;
      const f = hf[i], u = hu[i], s = Math.abs(hs[i]);
      if (f < fh - JAW.back || s > sMaxAt(f)) continue;
      if (u < seamU(f) + bandAt(f)) cand[i] = 1;
    }
    // 2. loang theo cạnh lưới từ hạt giống, chỉ đi qua ứng viên → râu mép (mọc trên khe) không bị dính
    const member = new Uint8Array(NV), queue = [];
    for (let i = 0; i < NV; i++) {
      if (!cand[i]) continue;
      for (const [[f0, f1], [u0, u1], sMax] of JAW.seeds) {
        if (hf[i] >= f0 && hf[i] <= f1 && hu[i] >= u0 && hu[i] <= u1 && Math.abs(hs[i]) <= sMax) { member[i] = 1; queue.push(i); break; }
      }
    }
    for (let h = 0; h < queue.length; h++) {
      const p = queue[h];
      for (let e = deg[p]; e < deg[p + 1]; e++) { const q = adj[e]; if (cand[q] && !member[q]) { member[q] = 1; queue.push(q); } }
    }
    // 3. trọng số: gắt ở môi, mềm dần về bản lề, tắt dần phía sau bản lề và ở mép ngoài
    let lipCount = 0;
    for (let i = 0; i < NV; i++) {
      const c = canon[i];
      if (region[c] !== 5) continue;
      const f = hf[i], u = hu[i], s = Math.abs(hs[i]);
      const band = bandAt(f), below = seamU(f) - u;
      const toFront = Math.min(1, Math.max(0, (f - fh) / (fFront - fh)));
      // khe môi (cả hai phía khe, phía trước): tô tối khi há
      const lip = (1 - sm(0.02, 0.09, Math.abs(below))) * sm(0.12, 0.45, toFront) * (1 - sm(JAW.halfWidth * 0.75, JAW.halfWidth, s));
      if (lip > 0.01) { seam[i] = lip; lipCount++; }
      if (!member[c]) continue;
      let w = sm(-band, band, below);
      w *= sm(fh - JAW.back, fh, f);
      w *= 1 - sm(sMaxAt(f) * 0.82, sMaxAt(f), s);
      // phía trước: hai bên môi dưới hạ ít hơn giữa → khe há cong hình chữ U như miệng thật, không vuông như tấm che
      w *= 1 - JAW.round * sm(0.05, 0.36, s) * sm(-0.2, 0.15, f);
      if (w > 0.002) { weight[i] = w; meta.count++; }
    }
    console.log(`[jaw] ứng viên ${cand.reduce((a, b) => a + b, 0)}, loang được ${queue.length}, có trọng số ${meta.count}, khe môi ${lipCount}`);
    const P = (f, u, s) => O.clone().addScaledVector(F, f).addScaledVector(U, u).addScaledVector(S, s).toArray().map((x) => Math.round(x * 1e4) / 1e4);
    meta.hinge = P(fh, uh, 0);
    meta.axis = S.toArray().map((x) => Math.round(x * 1e4) / 1e4);       // +góc quanh trục này = hạ hàm (mõm F quay về −U)
    meta.mouth = P(fFront - 0.12, seamU(fFront - 0.12) - 0.02, 0);      // điểm giữa hai môi, hơi lùi vào trong
    meta.throat = P(fh + 0.25, seamU(fh + 0.25), 0);
    meta.head = { O: HEAD.O, F: F.toArray(), U: U.toArray(), S: S.toArray() };
    if (report) renderReport({ NV, pos, nrm, uv, hf, hu, hs, region, canon, report, writePNG, tex, weight, suffix: '-jaw', index });
  }
  return { weight, seam, meta };
}

// ------------------------------------------------------------------ ảnh kiểm tra: dựng hình đầu rồng bằng phần mềm
function renderReport({ NV, pos, nrm, uv, hf, hu, hs, region, canon, report, writePNG, tex, weight, suffix = '', index }) {
  const views = [
    { name: 'side', x: (i) => hf[i], y: (i) => hu[i], z: (i) => hs[i], box: [-1.3, 1.7, -1.9, 0.9], flip: true },          // nhìn từ +S
    { name: 'side-other', x: (i) => hf[i], y: (i) => hu[i], z: (i) => -hs[i], box: [-1.3, 1.7, -1.9, 0.9] },                 // nhìn từ −S
    { name: 'front', x: (i) => -hs[i], y: (i) => hu[i], z: (i) => hf[i], box: [-1.5, 1.5, -1.9, 0.9], flip: true },
    // mặt cắt dọc giữa đầu (bỏ nửa +S, nhìn vào vết cắt): mặt trong tô đỏ → thấy có khoang miệng hay không
    { name: 'mid', x: (i) => hf[i], y: (i) => hu[i], z: (i) => hs[i], box: [-0.7, 1.1, -1.3, 0.3], flip: true, cut: (i) => hs[i] > 0, scale: 520 },
    { name: 'mouth-front', x: (i) => -hs[i], y: (i) => hu[i], z: (i) => hf[i], box: [-0.75, 0.75, -1.1, 0.1], flip: true, scale: 520, skip: (i) => hf[i] < 0.15 },
    // nhìn ngang, bỏ phần râu mép vươn ra ngoài (|s| > 0,6) để thấy rõ môi
    { name: 'lips', x: (i) => hf[i], y: (i) => hu[i], z: (i) => hs[i], box: [-0.9, 0.9, -1.05, 0.05], flip: true, scale: 560, skip: (i) => Math.abs(hs[i]) > 0.6 },
    { name: 'lips-plain', x: (i) => hf[i], y: (i) => hu[i], z: (i) => hs[i], box: [-0.9, 0.9, -1.05, 0.05], flip: true, scale: 560, skip: (i) => Math.abs(hs[i]) > 0.6, plain: true },
    // nhìn từ dưới cằm lên
    { name: 'below', x: (i) => hf[i], y: (i) => hs[i], z: (i) => -hu[i], box: [-0.9, 0.9, -0.85, 0.85], scale: 420, flip: true, skip: (i) => Math.abs(hs[i]) > 0.7 },
    // mặt cắt ngang (f = hằng) trên mặt phẳng (s, u)
    { name: 'xsec', x: (i) => hs[i], y: (i) => hu[i], z: () => 0, box: [-0.85, 0.85, -1.25, 0.35], scale: 420, xsec: [[-0.25, [0, 0, 0]], [0.0, [0, 110, 255]], [0.15, [0, 170, 90]], [0.3, [200, 0, 160]], [0.42, [230, 110, 0]], [0.52, [200, 0, 0]]] },
  ];
  const tris = index;
  for (const view of views) {
    const scale = view.scale || 300;
    const [x0, x1, y0, y1] = view.box;
    const W = Math.round((x1 - x0) * scale), H = Math.round((y1 - y0) * scale);
    const img = new Uint8ClampedArray(W * H * 4), zb = new Float32Array(W * H).fill(-Infinity);
    for (let p = 0; p < W * H; p++) { img[p * 4] = 247; img[p * 4 + 1] = 244; img[p * 4 + 2] = 236; img[p * 4 + 3] = 255; }
    const col = (i) => {
      let r = 200, g = 180, b = 120;
      if (tex && !view.plain) {
        const px = Math.min(tex.w - 1, Math.max(0, Math.floor(uv[i * 2] * tex.w))), py = Math.min(tex.h - 1, Math.max(0, Math.floor(uv[i * 2 + 1] * tex.h)));
        const o = (py * tex.w + px) * 4; r = tex.data[o]; g = tex.data[o + 1]; b = tex.data[o + 2];
      }
      if (weight && weight[i] > 0) { const w = weight[i]; r = r * (1 - w) + 230 * w; g = g * (1 - w) + 40 * w; b = b * (1 - w) + 60 * w; }
      return [r, g, b];
    };
    for (let t = 0; t < (view.xsec ? 0 : tris.length); t += 3) {
      const a = tris[t], b = tris[t + 1], c = tris[t + 2];
      if (region[canon[a]] !== 5 && region[canon[b]] !== 5 && region[canon[c]] !== 5) continue;
      if (view.cut && (view.cut(a) || view.cut(b) || view.cut(c))) continue;
      if (view.skip && view.skip(a) && view.skip(b) && view.skip(c)) continue;
      const X = [a, b, c].map((i) => (view.x(i) - x0) * scale), Y = [a, b, c].map((i) => (y1 - view.y(i)) * scale), Z = [a, b, c].map((i) => view.z(i));
      const area = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);
      if (Math.abs(area) < 1e-9) continue;
      const back = view.flip ? area < 0 : area > 0;              // mặt quay lưng phía người nhìn → tô đỏ (thấy bên trong)
      const C = [a, b, c].map(col);
      // chiếu sáng đơn giản theo pháp tuyến mặt
      const L = [a, b, c].map((i) => {
        const nx = nrm[i * 3], ny = nrm[i * 3 + 1], nz = nrm[i * 3 + 2];
        return 0.45 + 0.55 * Math.max(0, nx * 0.3 + ny * 0.75 + nz * 0.45);
      });
      const minX = Math.max(0, Math.floor(Math.min(...X))), maxX = Math.min(W - 1, Math.ceil(Math.max(...X)));
      const minY = Math.max(0, Math.floor(Math.min(...Y))), maxY = Math.min(H - 1, Math.ceil(Math.max(...Y)));
      for (let py = minY; py <= maxY; py++) for (let px = minX; px <= maxX; px++) {
        const sx = px + 0.5, sy = py + 0.5;
        const w0 = ((X[1] - sx) * (Y[2] - sy) - (X[2] - sx) * (Y[1] - sy)) / area;
        const w1 = ((X[2] - sx) * (Y[0] - sy) - (X[0] - sx) * (Y[2] - sy)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * Z[0] + w1 * Z[1] + w2 * Z[2];
        const o = py * W + px;
        if (z <= zb[o]) continue;
        zb[o] = z;
        const l = w0 * L[0] + w1 * L[1] + w2 * L[2];
        let r = (w0 * C[0][0] + w1 * C[1][0] + w2 * C[2][0]) * l, g = (w0 * C[0][1] + w1 * C[1][1] + w2 * C[2][1]) * l, bb = (w0 * C[0][2] + w1 * C[1][2] + w2 * C[2][2]) * l;
        if (back) { r = r * 0.35 + 140; g *= 0.3; bb *= 0.3; }
        img[o * 4] = r; img[o * 4 + 1] = g; img[o * 4 + 2] = bb;
      }
    }
    // lưới toạ độ: mỗi 0,1 đơn vị một chấm, mỗi 0,5 một vạch đậm (để đọc toạ độ khe miệng)
    for (let gx = Math.ceil(x0 * 10); gx <= x1 * 10; gx++) for (let gy = Math.ceil(y0 * 10); gy <= y1 * 10; gy++) {
      const px = Math.round((gx / 10 - x0) * scale), py = Math.round((y1 - gy / 10) * scale);
      const major = gx % 5 === 0 && gy % 5 === 0;
      for (let d = -(major ? 4 : 1); d <= (major ? 4 : 1); d++) for (const [qx, qy] of [[px + d, py], [px, py + d]]) {
        if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
        const o = (qy * W + qx) * 4; img[o] = major ? 20 : 90; img[o + 1] = major ? 60 : 110; img[o + 2] = major ? 160 : 170;
      }
    }
    if (view.xsec) {
      for (const [f0, c] of view.xsec) {
        for (let t = 0; t < tris.length; t += 3) {
          const id = [tris[t], tris[t + 1], tris[t + 2]];
          if (region[canon[id[0]]] !== 5) continue;
          const pts = [];
          for (let e = 0; e < 3; e++) {
            const a = id[e], b = id[(e + 1) % 3], da = hf[a] - f0, db = hf[b] - f0;
            if ((da < 0) === (db < 0)) continue;
            const k = da / (da - db);
            pts.push([hs[a] + (hs[b] - hs[a]) * k, hu[a] + (hu[b] - hu[a]) * k]);
          }
          if (pts.length !== 2) continue;
          for (let q = 0; q <= 10; q++) {
            const fx = pts[0][0] + (pts[1][0] - pts[0][0]) * q / 10, fy = pts[0][1] + (pts[1][1] - pts[0][1]) * q / 10;
            const px = Math.round((fx - x0) * scale), py = Math.round((y1 - fy) * scale);
            for (let dy = 0; dy <= 1; dy++) for (let dx = 0; dx <= 1; dx++) {
              const qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
              const o = (qy * W + qx) * 4; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2];
            }
          }
        }
      }
    }
    if (view.name === 'mid') {
      // đường cắt của lưới với các mặt phẳng s = 0 (đen), ±0,12 (xanh), ±0,24 (tím): viền môi – cằm theo từng lớp
      const planes = [[0, [0, 0, 0]], [0.12, [0, 110, 255]], [-0.12, [0, 170, 90]], [0.24, [160, 0, 200]], [-0.24, [230, 120, 0]]];
      for (const [s0, c] of planes) {
        for (let t = 0; t < tris.length; t += 3) {
          const id = [tris[t], tris[t + 1], tris[t + 2]];
          if (region[canon[id[0]]] !== 5) continue;
          const pts = [];
          for (let e = 0; e < 3; e++) {
            const a = id[e], b = id[(e + 1) % 3], da = hs[a] - s0, db = hs[b] - s0;
            if ((da < 0) === (db < 0)) continue;
            const k = da / (da - db);
            pts.push([hf[a] + (hf[b] - hf[a]) * k, hu[a] + (hu[b] - hu[a]) * k]);
          }
          if (pts.length !== 2) continue;
          const n = 12;
          for (let q = 0; q <= n; q++) {
            const fx = pts[0][0] + (pts[1][0] - pts[0][0]) * q / n, fy = pts[0][1] + (pts[1][1] - pts[0][1]) * q / n;
            const px = Math.round((fx - x0) * scale), py = Math.round((y1 - fy) * scale);
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              const qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
              const o = (qy * W + qx) * 4; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2];
            }
          }
        }
      }
    }
    writePNG(`${report}/head-${view.name}${suffix}.png`, W, H, img);
  }
}
