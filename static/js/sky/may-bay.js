/**
 * Kim Long – máy bay "Bảo Long" của tầng 10.000 m (vòng 10). Mô hình dựng hoàn toàn bằng mã (không tải tệp 3D): thân, cánh cong lên khi bay,
 * hai động cơ, đuôi navy in biểu tượng rồng vàng; sơn thân vẽ bằng canvas 2D. Đơn vị: mét, mũi hướng +x, trên +y, cánh phải +z.
 * Dùng: const plane = await buildPlane(anhLogo); scene.add(plane.obj); plane.tick(giây)
 */
import * as THREE from 'three';

const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const NAVY = '#12305f', GOLD = '#d3a13f', WHITE = '#fbfaf6';

/* ---------- lưới từ các mặt cắt ---------- */
function mesh(rows, uvs, { close = false, cap = false } = {}) {
  const n = rows.length, m = rows[0].length, pos = [], uv = [], idx = [];
  rows.forEach((r, i) => r.forEach((p, j) => { pos.push(p[0], p[1], p[2]); uv.push(...uvs(p, i, j)); }));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d); }
  if (cap) { const o = (n - 1) * m; for (let j = 1; j < m - 2; j++) idx.push(o, o + j, o + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (close) {                                         // nối pháp tuyến ở mép khép kín để không lộ đường ráp
    const N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * m, b = a + m - 1, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  }
  return g;
}
const flipZ = (g) => { const h = g.clone(), p = h.attributes.position, n = h.attributes.normal, ix = h.index.array; for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); } for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } return h; };
const move = (g, x, y, z) => g.translate(x, y, z);

/* ---------- thân ---------- */
const L = 63, NOSE = 31.5, R = 2.95;
function fuselage() {
  const T = []; for (let j = 0; j <= 20; j++) T.push(9.8 * Math.pow(j / 20, 1.9)); for (let j = 1; j <= 8; j++) T.push(lerp(9.8, 41, j / 8)); for (let j = 1; j <= 24; j++) T.push(lerp(41, L, j / 24));
  const rows = T.map((t) => {
    const x = NOSE - t; let w = R, top = R, bot = -R;
    if (t < 9.8) { const k = t / 9.8; w = R * Math.pow(1 - Math.pow(1 - k, 2.3), .60); top = -.62 + (R + .62) * Math.pow(1 - Math.pow(1 - k, 1.75), .92); bot = -.62 - (R - .62) * Math.pow(1 - Math.pow(1 - k, 2.7), .52); }
    if (t > 41) { const k = (t - 41) / (L - 41); w = R * (1 - .93 * Math.pow(k, 1.75)); top = R - .55 * k * k; bot = -R + 5.0 * Math.pow(k, 1.42); }
    const yc = (top + bot) / 2, ry = (top - bot) / 2, r = [];
    for (let j = 0; j <= 44; j++) { const a = j / 44 * TAU; r.push([x, yc + ry * Math.cos(a), w * Math.sin(a)]); }
    return r;
  });
  const g = mesh(rows, (p, i, j) => [T[i] / L, 1 - j / 44], { close: true });
  return g;
}

/* ---------- cánh, đuôi: mặt cắt cánh NACA nối dọc sải ---------- */
const FOIL = (() => { const up = [], lo = [], n = 14; for (let i = 0; i <= n; i++) { const x = .5 * (1 - Math.cos(Math.PI * i / n)), t = 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4), c = .055 * x * (1 - x) * 1.6; up.push([x, t, c]); lo.push([x, -t, c]); } return [...up.reverse(), ...lo.slice(1)]; })();
function foil(sec, plane) {                              // sec: { le:[x,y,z], ch, th, tw } ; plane 'h' cánh ngang, 'v' đuôi đứng
  const { le, ch, th, tw = 0 } = sec, c = Math.cos(tw), s = Math.sin(tw);
  return FOIL.map(([x, t, cm]) => { const dx = -(x) * ch, dy = (t * th + cm * (plane === 'v' ? 0 : 1)) * ch; return plane === 'v' ? [le[0] + dx, le[1], le[2] + t * th * ch] : [le[0] + dx * c - dy * s * 0, le[1] + dy + dx * s, le[2]]; });
}
const wingY = (z) => -1.75 + .098 * (z - 2.4) + .0050 * Math.pow(Math.max(0, z - 2.4), 2);   // cánh cong lên khi bay
function wing() {
  const K = [[0, 10.6, 15.2], [2.4, 8.7, 13.0], [6, 6.1, 10.2], [10, 3.3, 7.7], [15, -.05, 6.0], [20, -3.4, 4.5], [24, -6.1, 3.4], [26.4, -8.0, 2.65], [28, -9.6, 1.95], [29.2, -11.1, 1.25], [30, -12.4, .55]];
  const rows = []; for (let i = 0; i < K.length - 1; i++) { const a = K[i], b = K[i + 1], q = i < 7 ? 3 : 2; for (let j = 0; j < q; j++) { const t = j / q; rows.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]); } } rows.push(K[K.length - 1]);
  const s = rows.map(([z, x, ch]) => foil({ le: [x, wingY(z), z], ch, th: lerp(.135, .09, z / 30), tw: lerp(.035, -.05, z / 30) }, 'h'));
  return mesh(s, (p, i, j) => [(p[0] + 14) / 28, (j <= 14 ? .5 : 0) + p[2] / 31 * .5], { cap: true });
}
function stab() {
  const s = [0, .25, .5, .75, .93, 1].map((t) => { const z = lerp(.4, 9.9, t), e = t > .9 ? (t - .9) * 5 : 0; return foil({ le: [lerp(-22.9, -30.0, t) - e * .9, lerp(1.35, 2.35, t), z], ch: lerp(6.6, 2.2, t) - e * 1.0, th: .095 }, 'h'); });
  return mesh(s, (p, i, j) => [.02, .02], { cap: true });
}
function fin() {
  const P = [[2.0, -15.0, 15.4], [2.75, -17.7, 12.1], [3.5, -19.9, 9.4], [6, -22.0, 7.75], [9, -24.55, 5.95], [11.4, -26.6, 4.5], [12.4, -27.65, 3.6], [12.85, -28.6, 2.5]];
  const rows = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < 2; j++) { const t = j / 2; rows.push(P[i].map((v, k) => lerp(v, P[i + 1][k], t))); } rows.push(P[P.length - 1]);
  return mesh(rows.map(([y, x, ch]) => foil({ le: [x, y, 0], ch, th: .085 }, 'v')), (p) => [(p[0] + 33) / 18, (p[1] - 1) / 18], { cap: true });
}
function lathe(prof, seg = 36) {                         // prof: [[x, r]…] quay quanh trục x
  return mesh(prof.map(([x, r]) => { const o = []; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; o.push([x, r * Math.cos(a), r * Math.sin(a)]); } return o; }), (p, i, j) => [i / (prof.length - 1), j / seg], { close: true });
}
function pylon() {
  const s = [[0, 7.6, 7.6], [.9, 6.6, 7.4], [1.75, 4.7, 6.8]].map(([y, x, ch]) => foil({ le: [x, y, 0], ch, th: .055 }, 'v')); return mesh(s, () => [.5, .5]);
}

/* ---------- nước sơn ---------- */
function canvasTex(w, h, paint, aniso) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d', { willReadFrequently: true }), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }
function gold(g, x0, y0, x1, y1) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, '#f0d28a'); q.addColorStop(.5, '#d3a13f'); q.addColorStop(1, '#b07f28'); return q; }
function tint(img, sx, sy, sw, sh, w, h, color) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); if (color) { g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, w, h); } return c; }
function bodyPaint(img) {
  return (g, W, H) => {                                  // ngang: mũi → đuôi; dọc: 0 đỉnh lưng, ¼ sườn phải, ½ bụng, ¾ sườn trái
    const px = W / L, U = (t) => t * px, V = (v) => v * H;
    g.fillStyle = WHITE; g.fillRect(0, 0, W, H);
    // bụng navy, hất dần lên ôm trọn đuôi; hai viền vàng chạy theo
    const half = (t) => .155 * sm(.6, 9, t) + .012 * Math.sin(t * .1) + .345 * Math.pow(clamp((t - 33) / 20), 1.7), edge = (d) => { g.beginPath(); for (let t = 0; t <= L; t += .5) g.lineTo(U(t), V(.5 - half(t) - d)); return g; };
    const area = (d, f) => { g.beginPath(); for (let t = 0; t <= L; t += .5) g.lineTo(U(t), V(.5 - half(t) - d)); for (let t = L; t >= 0; t -= .5) g.lineTo(U(t), V(.5 + half(t) + d)); g.closePath(); g.fillStyle = f; g.fill(); };
    area(.034, '#e9d3a0'); area(.026, WHITE); area(.018, gold(g, 0, 0, W, 0)); area(0, NAVY);
    const s = g.createLinearGradient(0, V(.3), 0, V(.7)); s.addColorStop(0, 'rgba(60,110,190,.25)'); s.addColorStop(.5, 'rgba(4,12,34,.35)'); s.addColorStop(1, 'rgba(60,110,190,.25)'); g.globalCompositeOperation = 'source-atop'; g.save(); g.beginPath(); for (let t = 0; t <= L; t += 1) g.lineTo(U(t), V(.5 - half(t))); for (let t = L; t >= 0; t -= 1) g.lineTo(U(t), V(.5 + half(t))); g.clip(); g.fillStyle = s; g.fillRect(0, 0, W, H); g.restore(); g.globalCompositeOperation = 'source-over';
    // cửa sổ, cửa ra vào (hàng cửa sổ thấp hơn đường giữa thân một chút, chừa cả khoảng trắng phía trên cho chữ BAO LONG)
    const CUA = [10.2, 26.2, 36, 46.4];
    for (const v of [.262, .738]) {
      for (let t = 9.2; t < 47.5; t += .62) { if (CUA.some((d) => Math.abs(t - d) < .75)) continue; const x = U(t), y = V(v), w = px * .30, h = H / (TAU * R) * .50; const q = g.createLinearGradient(0, y - h, 0, y + h); q.addColorStop(0, '#0c1830'); q.addColorStop(1, '#3f5f8c'); g.fillStyle = q; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, w * .48); g.fill(); }
      g.strokeStyle = 'rgba(40,56,84,.55)'; g.lineWidth = 1.6; for (const d of CUA) { g.beginPath(); g.roundRect(U(d) - px * .55, V(v) - H * .052, px * 1.1, H * .108, 5); g.stroke(); }
    }
    // chữ BAO LONG hai bên sườn
    const word = tint(img, 0, 110, 568, 112, 568, 112, '#12305f'), wl = 14.2, wh = wl * 112 / 568 * H / (TAU * R), t0 = 11.3;
    g.save(); g.translate(U(t0), V(.834)); g.scale(1, -1); g.drawImage(word, 0, -wh / 2, U(wl), wh); g.restore();                     // sườn trái: mũi ở bên trái
    g.save(); g.translate(U(t0), V(.166)); g.transform(-1, 0, 0, 1, U(wl), 0); g.drawImage(word, 0, -wh / 2, U(wl), wh); g.restore();   // sườn phải: mũi ở bên phải nên chữ vẽ ngược chiều
    // buồng lái
    for (const m of [1, -1]) {
      const A = (deg) => V(m > 0 ? deg / 360 : 1 - deg / 360), pane = (pts) => { g.beginPath(); pts.forEach(([t, d]) => g.lineTo(U(t), A(d))); g.closePath(); const q = g.createLinearGradient(U(2), 0, U(6), 0); q.addColorStop(0, '#0a1426'); q.addColorStop(1, '#27405f'); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(210,218,230,.8)'; g.lineWidth = 1.6; g.stroke(); };
      pane([[1.75, 3], [3.35, 3], [3.75, 33], [2.35, 47]]); pane([[2.42, 50], [3.85, 36], [5.05, 52], [4.3, 70], [3.0, 68]]);
    }
  };
}
function finPaint(img) {
  return (g, W, H) => {
    const q = g.createLinearGradient(0, H, W, 0); q.addColorStop(0, '#17407f'); q.addColorStop(1, '#0c2149'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    const s = W / 18, X = (x) => (x + 33) * s, Y = (y) => H - (y - 1) * s;                       // vẽ theo mét thật: không méo theo độ xuôi của đuôi
    g.fillStyle = gold(g, X(-33), 0, X(-15), 0); for (const [o, w] of [[0, .42], [.85, .16]]) { g.beginPath(); g.moveTo(X(-31.6 + o), Y(13.4)); g.lineTo(X(-31.6 + o + w), Y(13.4)); g.lineTo(X(-28.4 + o + w), Y(1)); g.lineTo(X(-28.4 + o), Y(1)); g.fill(); }
    const d = tint(img, 522, 0, 198, 304, 198, 304, null); d.getContext('2d').clearRect(0, 104, 47, 136); const h = 6.6 * s, w = h * 198 / 304; g.save(); g.translate(X(-25.35), Y(6.75)); g.scale(-1, 1); g.shadowColor = 'rgba(255,220,140,.35)'; g.shadowBlur = 10; g.drawImage(d, -w / 2, -h / 2, w, h); g.restore();
  };
}
const wingPaint = (g, W, H) => {
  for (const [y0, up] of [[0, 1], [H / 2, 0]]) {          // nửa trên ảnh: mặt trên cánh (v .5–1), nửa dưới: mặt dưới
    g.save(); g.translate(0, y0); g.beginPath(); g.rect(0, 0, W, H / 2); g.clip();
    const h = H / 2, X = (x) => (x + 14) / 28 * W, Z = (z) => h - z / 31 * h;
    g.fillStyle = up ? '#e6e9ee' : '#dfe3ea'; g.fillRect(0, 0, W, h);
    g.fillStyle = up ? '#cfd5de' : '#c7cedb'; g.beginPath(); g.moveTo(X(-1), Z(2)); g.lineTo(X(-.4), Z(10)); g.lineTo(X(-7.8), Z(26)); g.lineTo(X(-14), Z(30)); g.lineTo(X(-14), Z(2)); g.fill();   // cánh tà, cánh liệng
    g.strokeStyle = 'rgba(70,84,110,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(-1), Z(2.6)); g.lineTo(X(-.6), Z(10)); g.lineTo(X(-7.9), Z(26)); g.stroke(); for (const z of [6.2, 10, 15.5, 20.5, 25.5]) { const x = z < 10 ? lerp(-1, -.6, (z - 2.6) / 7.4) : lerp(-.6, -7.9, (z - 10) / 16); g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x - 3.4), Z(z - .3)); g.stroke(); }
    g.fillStyle = '#f7f8fa'; g.beginPath(); [[8.9, 2.4], [6.1, 6], [3.3, 10], [-.05, 15], [-3.4, 20], [-6.1, 24], [-8, 26.4]].forEach(([x, z]) => g.lineTo(X(x + .4), Z(z))); [[-8, 26.4], [-3.4, 20], [3.3, 10], [8.7, 2.4]].forEach(([x, z]) => g.lineTo(X(x - .75), Z(z))); g.fill();                                    // mép trước ánh kim
    const q = g.createLinearGradient(0, Z(25.6), 0, Z(30)); q.addColorStop(0, 'rgba(18,48,95,0)'); q.addColorStop(.12, NAVY); q.addColorStop(.55, NAVY); q.addColorStop(.62, GOLD); q.addColorStop(1, '#f0d28a'); g.fillStyle = q; g.fillRect(0, Z(30.6), W, Z(25.6) - Z(30.6));
    g.restore();
  }
};
const fanPaint = (g, W) => { const c = W / 2; g.fillStyle = '#0b0f18'; g.fillRect(0, 0, W, W); for (let i = 0; i < 20; i++) { g.save(); g.translate(c, c); g.rotate(i / 20 * TAU); const q = g.createLinearGradient(0, 0, 0, -c); q.addColorStop(.2, '#7c879a'); q.addColorStop(1, '#2a3243'); g.fillStyle = q; g.beginPath(); g.moveTo(-3, -c * .28); g.quadraticCurveTo(c * .16, -c * .7, c * .05, -c); g.lineTo(-c * .06, -c); g.quadraticCurveTo(c * .02, -c * .6, -9, -c * .28); g.fill(); g.restore(); } g.fillStyle = '#2c3548'; g.beginPath(); g.arc(c, c, c * .3, 0, TAU); g.fill(); g.strokeStyle = '#f3f3f0'; g.lineWidth = 7; g.beginPath(); for (let a = 0; a < 5; a += .1) g.lineTo(c + Math.cos(a) * a * c * .05, c + Math.sin(a) * a * c * .05); g.stroke(); };

// nghi: hàm chờ giữa các bước nặng, để trang vẫn mượt trong lúc dựng
export async function buildPlane(logo, { aniso = 8, nghi = () => 0 } = {}) {
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = logo; });
  const obj = new THREE.Group(), std = (o) => new THREE.MeshStandardMaterial(o), add = (g, m) => { const x = new THREE.Mesh(g, m); obj.add(x); return x; };
  await nghi(); const t1 = canvasTex(2048, 512, bodyPaint(img), aniso); await nghi(); const t2 = canvasTex(1024, 1024, wingPaint, aniso); await nghi(); const t3 = canvasTex(512, 512, finPaint(img), aniso); await nghi();
  const paint = std({ map: t1, roughness: .30, metalness: .08, envMapIntensity: 1 }), wmat = std({ map: t2, roughness: .38, metalness: .22, side: THREE.DoubleSide }), fmat = std({ map: t3, roughness: .28, metalness: .12 });
  const navy = std({ color: NAVY, roughness: .26, metalness: .2 }), metal = std({ color: '#dfe3e8', roughness: .16, metalness: .95 }), dark = std({ color: '#3a3f4a', roughness: .5, metalness: .7 }), goldM = std({ color: GOLD, roughness: .24, metalness: .85 }), fan = std({ map: canvasTex(256, 256, fanPaint, 2), roughness: .5, metalness: .3 });
  const body = fuselage(); add(body, paint); await nghi();
  add(new THREE.SphereGeometry(1, 28, 16).scale(10.8, 1.75, 3.15).translate(.6, -1.95, 0), navy);           // bầu bụng nối cánh
  const w = wing(); await nghi(); const st = stab(), py = pylon(), stm = std({ color: '#eef0f3', roughness: .36, metalness: .15, side: THREE.DoubleSide }), spin = [];
  for (const k of [1, -1]) {
    const F = (g) => (k > 0 ? g.clone() : flipZ(g)); add(F(w), wmat); add(F(st), stm);
    const EZ = 9.75 * k, EY = -3.05, at = (g, m) => add(move(g, 0, EY, EZ), m);
    at(lathe([[8.0, 1.80], [6.6, 1.86], [5.2, 1.78], [4.0, 1.60], [3.1, 1.42]]), navy); at(lathe([[8.42, 1.735], [8.0, 1.80]]), goldM);
    at(lathe([[8.15, 1.40], [8.9, 1.42], [9.22, 1.50], [9.30, 1.58], [9.22, 1.655], [8.9, 1.70], [8.42, 1.735]]), metal);
    at(lathe([[3.1, 1.42], [3.35, 1.30], [4.2, 1.36]]), dark); at(lathe([[4.2, 1.02], [3.1, 1.0], [2.0, .74]]), metal); at(lathe([[2.3, .52], [1.6, .34], [.7, .02]]), dark);
    const f = new THREE.Mesh(new THREE.CircleGeometry(1.41, 28).rotateY(Math.PI / 2), fan); f.position.set(8.15, EY, EZ); obj.add(f); spin.push(f);
    add(move(F(py), 0, EY + 1.35, 9.75 * k), navy); await nghi();
  }
  add(fin(), fmat);
  // đèn hàng hành: đỏ trái, xanh phải, chớp trắng
  const glow = canvasTex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, 1);
  const lamp = (c, x, y, z, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(x, y, z); sp.scale.setScalar(s); obj.add(sp); return sp; };
  const red = lamp('#ff3b30', -11.2, wingY(29.4), -29.4, 2.2), green = lamp('#37ff8b', -11.2, wingY(29.4), 29.4, 2.2), st1 = lamp('#ffffff', -12.6, wingY(30), -30, 3.4), st2 = lamp('#ffffff', -12.6, wingY(30), 30, 3.4), belly = lamp('#ff5a4a', 2, -3.9, 0, 3.4);
  return {
    obj, length: L, maps: [t1, t2, t3, fan.map, glow], engines: [new THREE.Vector3(2, -3.05, 9.75), new THREE.Vector3(2, -3.05, -9.75)], tips: [new THREE.Vector3(-12.9, wingY(30), 30), new THREE.Vector3(-12.9, wingY(30), -30)],
    // cham (0–1): đang lướt chậm trước mặt khách thì đèn chớp đầu cánh dịu đi, không loé đè lên chữ BAO LONG
    tick(t, cham = 0) { spin.forEach((f) => { f.rotation.x = -t * 9; }); const p = t % 1.35, s = p < .06 || (p > .16 && p < .22) ? 1 : 0; st1.material.opacity = st2.material.opacity = s * (1 - .9 * cham); belly.material.opacity = (t + .6) % 1.2 < .1 ? 1 : 0; red.material.opacity = green.material.opacity = .85; },
    dispose() { obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); },
  };
}
/* ánh trời quanh máy bay: xanh thẳm ở trên, biển mây trắng hắt sáng từ dưới, một mặt trời để sơn bóng có điểm chói. Phần phản chiếu đã tính sẵn thành ảnh
   (img/sky/anh-troi.webp): tính lúc chạy làm trang đứng gần nửa giây ở lần mở đầu tiên */
export async function skyLight(scene, url) {
  const b = await (await fetch(url)).blob(); let im; try { im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { im = await createImageBitmap(b); }
  const env = new THREE.Texture(im); env.mapping = THREE.CubeUVReflectionMapping; env.colorSpace = THREE.SRGBColorSpace; env.magFilter = env.minFilter = THREE.LinearFilter; env.generateMipmaps = false; env.flipY = false; env.needsUpdate = true;
  scene.environment = env; scene.environmentIntensity = .95;
  const sun = new THREE.DirectionalLight('#fff3d9', 2.6); sun.position.set(.55, .9, .55); scene.add(sun); scene.add(new THREE.HemisphereLight('#bcdcff', '#ffffff', .35));
  return { sun, env };
}
