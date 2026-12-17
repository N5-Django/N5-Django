/**
 * Kim Long – ĐẠO DIỄN rồng vàng ở banner trang chủ (Three.js 0.170 + look.js, hợp đồng LOOK_API 3).
 * Ngoại hình, bộ xương, nhịp thở là module rồng của giảng viên (look.js, rig.js, idle.js); file này dàn dựng màn diễn.
 *
 * Vòng 8c – "Long vờn quanh banner". Mở trang là rồng tự diễn theo ĐỒNG HỒ (không cần cuộn), ~11 giây:
 *   1. Nghỉ ở dáng "Long thăng" ở cột phải banner (màn rộng): chữ S lớn – đầu ở góc trên nhìn về tiêu đề, ngực ưỡn, móng
 *      trước giữ ngọc, thân vòng xuống sát mép phải rồi đuôi quét sang trái dọc đáy, tiến ra phía người xem. Màn hẹp
 *      (≤ 900 px, có ô đậu phía trên tiêu đề): dáng "Bàn long" – thân cuộn gần trọn vòng, cổ vươn lên, đầu nhìn sang trái.
 *      Lấy đà: đầu ngẩng thêm, thân gợn sóng.
 *   2. Bay trọn một vòng quanh khối chữ: vút sang trái lướt sát trên tiêu đề (lùi xa) → tới mép trái thì vòng xuống,
 *      quay mặt về phía người xem → lướt sang phải dọc đáy banner (gần, to) → vòng lên mép phải về đúng dáng nghỉ.
 *      Màn hẹp: xuống theo mép trái, lướt dưới tiêu đề, lên theo mép phải, đuôi vào từ bên phải.
 *      Thân đi ĐÚNG trên vệt của đầu (chế độ "trail" của look.js) – như đoàn múa rồng chạy theo ngọc; sóng thân chạy
 *      từ cổ về đuôi. Lúc nghỉ thân nằm trên chính đoạn cuối đường bay nên về dáng không hề "nhảy".
 *   3. Tụ khí (sóng sáng từ đuôi lên gáy, quả cầu lăn dọc sống lưng lên miệng), đầu ngoảnh về tiêu đề → há miệng →
 *      sự kiện 'kl:dragon' {phase:'breath'}: kimlong-bless.js phun kim tuyến, dát vàng tiêu đề + navbar.
 *   4. Giữ ngọc: thở, thân gợn rất nhẹ, đầu khẽ nhìn theo con trỏ. Bấm vào rồng → tụ khí + nhả ngọc lại.
 * Đầu rồng KHÔNG BAO GIỜ chúi xuống: hướng đầu bị chặn ≤ ~8° dưới phương ngang (look.js, cổ cong lên bù); đoạn đường bay
 * đi xuống đặt trong chiều sâu (rồng lao về phía người xem chứ không lao xuống đất).
 *
 * Toán quỹ đạo:
 *   – Đường bay: spline Catmull–Rom hướng tâm (α = 0,5 – không tạo nút thắt hay vòng xoắn giả) qua các mốc tính theo khung
 *     banner và từng dòng chữ đo thật, lấy mẫu lại đều theo chiều dài cung (2 px) → các đốt thân cách đều, không co giãn.
 *   – Hướng lưng: khung truyền song song (rotation-minimizing frame) dọc đường bay, kéo nhẹ về "lưng hướng lên, hơi quay ra
 *     người xem"; trong vòng bay cộng thêm độ nghiêng vào tâm khúc lượn theo độ cong (như đường ray tàu lượn).
 *   – Dáng nghỉ: "Long thăng" là đường cong qua 11 mốc (POSE.tall, px thiết kế, chuẩn hoá theo chiều dài thân); "Bàn long"
 *     là xoắn ốc ~0,8 vòng quanh trục đứng, nghiêng ra người xem (POSE.wide). Thân dài hơn mô hình gốc 20% (STRETCH).
 *     Cỡ rồng và chỗ đậu: lớn nhất có thể mà bóng rồng không đè lên dòng chữ nào (đo từng dòng), không chạm cụm nút hỗ trợ
 *     ([data-dragon-avoid]), sát mép phải; sau đó kiểm lại bằng hộp bao của lưới thật (look.bounds) – lệch thì dịch, vẫn
 *     chạm thì thu nhỏ 5% và đặt lại.
 *   – Tốc độ: tăng dần (tích phân smoothstep) → đều → chậm dần về 0 đúng lúc đầu tới chỗ nghỉ; vận tốc liên tục.
 *   – Sóng thân: lưng–bụng + hai sườn với tần số một nửa – hai sóng của rắn bay Chrysopelea (Yeaton và cs., Nature Physics
 *     2020); thân theo vệt đầu như rắn trườn / múa rồng.
 *
 * Canvas chỉ phủ hero; hero khuất thì ngừng vẽ nhưng đồng hồ vẫn chạy (navbar vẫn được mạ vàng đúng lúc).
 * Giảm chuyển động: không diễn, vẽ một khung dáng nghỉ ('static'). Không có WebGL / lỗi: stage.is-off, báo 'off'.
 * API: window.kimLongDragon = { phase, state(), mouth() → {x, y, visible, dirX, dirY} (toạ độ viewport), replay() }.
 * Gỡ lỗi: thêm ?kl-debug vào URL → window.__klDbg (seek(giây), play(), pause(), info()…).
 */
import * as THREE from 'three';
import { createDragonLook, LOOK_API } from 'kimlong/dragon-look';

const hero = document.querySelector('[data-dragon-hero]');
const stage = document.querySelector('[data-dragon-stage]');
const canvas = document.querySelector('[data-dragon-canvas]');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEBUG = /[?&]kl-debug\b/.test(location.search);

// API cho kimlong-bless.js (lớp kim tuyến 2D) – có ngay từ đầu, kể cả khi rồng không dựng được
const api = (window.kimLongDragon = window.kimLongDragon || {});
api.phase = api.phase || '';
api.state = () => api.phase;
api.mouth = () => null;
api.replay = () => false;
function say(phase, extra) {
  api.phase = phase;
  document.dispatchEvent(new CustomEvent('kl:dragon', { detail: Object.assign({ phase }, extra || {}) }));
}
function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}
function off(err) {
  if (err) console.warn('[Kim Long] Không dựng được rồng 3D:', err);
  if (stage) stage.classList.add('is-off');
  if (api.phase !== 'off') say('off');
}

if (stage && canvas && hero && webglOK()) {
  try { start(); } catch (err) { off(err); }
} else off();

function start() {
  if (LOOK_API !== 3) console.warn('[Kim Long] look.js khác hợp đồng (LOOK_API =', LOOK_API, '), engine cần 3.');
  const V3 = THREE.Vector3, TAU = Math.PI * 2;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const clamp01 = (x) => clamp(x, 0, 1);
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const Ism = (x) => x * x * x - x * x * x * x / 2;                     // ∫₀ˣ smoothstep
  const smoothInt = (a, b, t) => (t <= a ? 0 : t >= b ? (b - a) / 2 + (t - b) : (b - a) * Ism((t - a) / (b - a)));
  const isSmall = () => window.innerWidth < 768;

  /* ---------------------------------------------------------------- BIÊN ĐẠO – chỉnh ở đây */
  const SHOW = {
    pre: 0.75,        // giây đứng ở dáng nghỉ trước khi bay (windup giây cuối là lấy đà)
    windup: 0.45,
    speed: 0.6,       // tốc độ bay đều = speed × bề rộng banner mỗi giây, kẹp trong [vMin, vMax] px/s
    vMin: 420, vMax: 920,
    accel: 0.95,      // giây tăng tốc lúc cất cánh
    settle: 1.9,      // giây chậm dần khi cuộn mình vào dáng nghỉ
  };
  // Dáng nghỉ – toạ độ thiết kế (px ở cỡ chuẩn; x phải, y lên, z ra người xem), đuôi → đầu; chuẩn hoá theo chiều dài thân.
  const POSE = {
    // "Long thăng" (màn rộng, cột phải): chữ S lớn – đầu ở góc trên cột phải nhìn về tiêu đề, ngực ưỡn ra trước, thân vòng
    // xuống mép phải rồi lùi vào sâu, đuôi quét sang trái dọc đáy banner, tiến ra phía người xem.
    tall: [[-320, -590, 120], [-210, -612, 70], [-80, -585, -20], [90, -552, -60], [230, -490, -60], [272, -372, -20],
      [192, -270, 30], [92, -150, 60], [95, -70, 55], [60, -15, 45], [0, 0, 40]],
    // "Bàn long" (ô đậu thấp, rộng trên màn hẹp): thân cuộn gần trọn vòng trong chiều sâu, cổ vươn lên, đầu nhìn sang trái
    // (xoắn ngược chiều – đuôi vào từ bên phải, để vòng bay trên màn hẹp không phải vòng thêm qua ô đậu)
    wide: { radius: 0.165, turns: 0.8, rise: 0.13, tilt: 0.52, mirror: true,
      neck: [[-0.01, 0.075, 0.055], [-0.03, 0.16, 0.075], [-0.095, 0.225, 0.07], [-0.19, 0.25, 0.06]] },
  };
  let poseKind = 'tall';
  const REST = { air: 0.22, wave: 0.05, lambda: 0.85, hz: 0.24, lift: 0.07 };
  const STRETCH = 1.2;   // thân dài hơn mô hình gốc 20% (đốt giãn đều): dáng rồng Việt thon, uốn lượn mềm
  const FLY = { air: 1, wave: 0.4, lambda: 0.6, hz: 1.0 };
  const BANK = 240;   // px: độ nghiêng vào tâm khúc lượn = BANK × độ cong
  const RITE = { charge: 1.5, open: 0.32, breath: 1.25, close: 0.6 };   // tụ khí → há → phun → khép (giây)
  const K_MIN = 28, K_MAX = 170;                                        // px trên một đơn vị mô hình (màn hẹp: tối thiểu 18)

  // ---------------------------------------------------------------- renderer + camera (1 đơn vị = 1 px CSS ở z = 0)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 10000);
  let dead = false, ready = false, shown = false;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; off('mất ngữ cảnh WebGL'); });
  const look = createDragonLook({
    scene, renderer, isSmall,
    onReady: () => { if (!dead) onModel(); },
    onError: (err) => { dead = true; off(err); },
  });

  // ---------------------------------------------------------------- khung hình giao cho look.pose() (chế độ "trail")
  const trail = {
    P: new Float64Array(3 * 151), D: new Float64Array(3 * 151),
    air: REST.air, wave: REST.wave, lambda: REST.lambda, phase: 0, lift: REST.lift, gaze: new V3(-1, 0, 0), gazeW: 0,
    stretch: STRETCH,
  };
  const frame = {
    n: 150, R: 40, L: 1400, time: 0, dt: 0, speed: 0, reduceMotion, seek: false, scale: 90,
    head: { pos: new V3(), fwd: new V3(), up: new V3(), side: new V3() },
    trail,
    mouth: { open: 0, glow: 0, orb: 0 },
    charge: { level: 0, pos: 0, aura: 0, stream: 0, ball: 0 },
  };

  // ---------------------------------------------------------------- toạ độ
  let W = 1, H = 1, camDist = 1000, k = 90, small = false, lastW = 0, lastH = 0, n = 150, Lb = 1000;
  const B3 = new THREE.Box3(), H3 = new V3();
  const mOf = (z) => camDist / Math.max(1, camDist - z);
  // thế giới → toạ độ trong canvas (px, y xuống). Camera nhìn thẳng trục −z nên phép chiếu có dạng đóng.
  const toScreen = (v) => { const m = mOf(v.z); return v.set(W / 2 + v.x * m, H / 2 - v.y * m, 0); };
  const screenOf = (v, o = {}) => { const m = mOf(v.z); o.x = W / 2 + v.x * m; o.y = H / 2 - v.y * m; o.m = m; return o; };
  // điểm trên màn hình (px trong canvas) ở độ sâu có hệ số phóng m (m > 1: gần người xem, to ra) → toạ độ thế giới
  const worldAt = (xs, ys, m) => new V3((xs - W / 2) / m, (H / 2 - ys) / m, camDist * (1 - 1 / m));

  // ---------------------------------------------------------------- đo trang thật (px trong canvas, y xuống)
  function stageRect() { return stage.getBoundingClientRect(); }
  function boxOf(rc, sr) { return { l: rc.left - sr.left, r: rc.right - sr.left, t: rc.top - sr.top, b: rc.bottom - sr.top }; }
  // từng dòng chữ / nút trong hero là một vật cản. Tiêu đề đã tách chữ: đo khung bọc (không bị hoạt ảnh trồi lên làm lệch).
  function textRects() {
    const sr = stageRect(), out = [];
    const add = (rc) => { if (rc.width > 2 && rc.height > 2) out.push(boxOf(rc, sr)); };
    const words = hero.querySelectorAll('.kl-hero__title .kl-split-word');
    if (words.length) words.forEach((w) => add(w.getBoundingClientRect()));
    // khối chữ (đoạn dẫn, câu hỏi): đo từng dòng chữ thật, không đo cả khối (khối rộng hết cột)
    for (const sel of [words.length ? null : '.kl-hero__title', '.kl-hero__lead', '.kl-chooser__q']) {
      const el = sel && hero.querySelector(sel);
      if (!el) continue;
      const rg = document.createRange(); rg.selectNodeContents(el);
      for (const rc of rg.getClientRects()) add(rc);
    }
    hero.querySelectorAll('.kl-hero__actions > *, .kl-chooser li').forEach((el) => add(el.getBoundingClientRect()));
    return out;
  }
  function unionOf(list) {
    const u = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
    for (const q of list) { u.l = Math.min(u.l, q.l); u.r = Math.max(u.r, q.r); u.t = Math.min(u.t, q.t); u.b = Math.max(u.b, q.b); }
    return isFinite(u.l) ? u : { l: W * 0.06, r: W * 0.6, t: H * 0.2, b: H * 0.7 };
  }
  function titleBox() {
    const el = hero.querySelector('.kl-hero__title');
    return el ? boxOf(el.getBoundingClientRect(), stageRect()) : { l: W * 0.06, r: W * 0.6, t: H * 0.2, b: H * 0.45 };
  }
  // vật cố định (cụm nút hỗ trợ nhanh): đo theo trang đang ở đầu – vật position:fixed không trôi theo cuộn, sân khấu thì có
  function avoidRects() {
    const sr = stageRect(), top0 = sr.top + window.scrollY, out = [];
    for (const el of document.querySelectorAll('[data-dragon-avoid]')) {
      const r = el.getBoundingClientRect();
      if (r.width > 2 && r.height > 2) out.push({ l: r.left - sr.left, r: r.right - sr.left, t: r.top - top0, b: r.bottom - top0 });
    }
    return out;
  }
  // Ô đậu riêng trên màn hẹp: trang chừa [data-dragon-perch] phía trên tiêu đề (CSS chỉ hiện ô ở ≤900px, khi khối chữ chiếm
  // hết bề ngang). Ô đang ẩn → null → rồng đậu bên phải khối chữ.
  function perchBox() {
    const el = hero.querySelector('[data-dragon-perch]');
    if (!el || el.offsetHeight < 40) return null;
    return boxOf(el.getBoundingClientRect(), stageRect());
  }

  // ---------------------------------------------------------------- đường cong
  // Catmull–Rom hướng tâm (Barry–Goldman) qua pts (đã có điểm ảo ở hai đầu) → dãy điểm dày [x, y, z, …], mỗi đoạn
  // chia theo bước res (cùng đơn vị với pts)
  function catmull(pts, res, out = []) {
    for (let i = 1; i < pts.length - 2; i++) {
      const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2];
      const t1 = Math.sqrt(Math.max(1e-9, p0.distanceTo(p1)));
      const t2 = t1 + Math.sqrt(Math.max(1e-9, p1.distanceTo(p2)));
      const t3 = t2 + Math.sqrt(Math.max(1e-9, p2.distanceTo(p3)));
      const steps = Math.max(6, Math.ceil(p1.distanceTo(p2) / res));
      for (let j = 0; j < steps; j++) {
        const t = t1 + (t2 - t1) * j / steps;
        for (const c of ['x', 'y', 'z']) {
          const a1 = ((t1 - t) * p0[c] + t * p1[c]) / t1;
          const a2 = ((t2 - t) * p1[c] + (t - t1) * p2[c]) / (t2 - t1);
          const a3 = ((t3 - t) * p2[c] + (t - t2) * p3[c]) / (t3 - t2);
          const b1 = ((t2 - t) * a1 + t * a2) / t2;
          const b2 = ((t3 - t) * a2 + (t - t1) * a3) / (t3 - t1);
          out.push(((t2 - t) * b1 + (t - t1) * b2) / (t2 - t1));
        }
      }
    }
    const e = pts[pts.length - 2];
    out.push(e.x, e.y, e.z);
    return out;
  }
  // điểm ảo ở hai đầu: theo hướng cho trước (tiếp tuyến khớp với đoạn kề) hoặc phản xạ điểm kề
  function withEnds(pts, dirStart = null, dirEnd = null) {
    const a = pts[0], b = pts[1], y = pts[pts.length - 2], z = pts[pts.length - 1];
    const pre = dirStart ? a.clone().addScaledVector(dirStart, -a.distanceTo(b)) : a.clone().multiplyScalar(2).sub(b);
    const post = dirEnd ? z.clone().addScaledVector(dirEnd, y.distanceTo(z)) : z.clone().multiplyScalar(2).sub(y);
    return [pre, ...pts, post];
  }
  function polyLength(d) {
    let L = 0;
    for (let i = 3; i < d.length; i += 3) L += Math.hypot(d[i] - d[i - 3], d[i + 1] - d[i - 2], d[i + 2] - d[i - 1]);
    return L;
  }
  // lấy mẫu lại đều theo chiều dài cung
  function resample(d, ds) {
    const m = d.length / 3, cum = new Float64Array(m);
    for (let i = 1; i < m; i++) cum[i] = cum[i - 1] + Math.hypot(d[3 * i] - d[3 * i - 3], d[3 * i + 1] - d[3 * i - 2], d[3 * i + 2] - d[3 * i - 1]);
    const len = cum[m - 1], count = Math.max(2, Math.round(len / ds) + 1), step = len / (count - 1);
    const P = new Float32Array(count * 3);
    for (let j = 0, q = 0; j < count; j++) {
      const s = j * step;
      while (q < m - 2 && cum[q + 1] < s) q++;
      const f = clamp01((s - cum[q]) / Math.max(1e-9, cum[q + 1] - cum[q]));
      for (let c = 0; c < 3; c++) P[3 * j + c] = d[3 * q + c] + (d[3 * q + 3 + c] - d[3 * q + c]) * f;
    }
    return { P, count, ds: step, len };
  }

  // ---------------------------------------------------------------- dáng nghỉ "Bàn long thăng thiên"
  // Toạ độ chuẩn (x phải, y lên, z ra người xem), từ chóp đuôi tới đầu; chuẩn hoá để dài đúng 1 chiều dài thân.
  let REST_UNIT = null;   // { kind, pts: V3[] (đơn vị chiều dài thân), sil: [{p: V3, rho}] }
  function coilPts(o) {   // xoắn ốc quanh trục đứng (đuôi ở dưới), kết thúc ở φ = 270° (sườn trái / phải nếu mirror), đang hướng ra người xem
    const { radius: r, turns, rise, tilt } = o, pts = [];
    const a0 = TAU * (0.75 - turns), N = Math.max(8, Math.round(turns * 12)), c = Math.cos(tilt), s = Math.sin(tilt);
    for (let i = 0; i <= N; i++) {
      const f = i / N, phi = a0 + f * turns * TAU;
      const x = (o.mirror ? -r : r) * Math.sin(phi), y = rise * f, z = r * Math.cos(phi);
      pts.push(new V3(x, y * c - z * s, y * s + z * c));
    }
    const e = pts[N].clone();
    for (const d of o.neck) pts.push(new V3(e.x + d[0], e.y + d[1], e.z + d[2]));
    return pts;
  }
  function restUnit() {
    if (REST_UNIT && REST_UNIT.kind === poseKind) return REST_UNIT;
    const src = POSE[poseKind];
    const pts = Array.isArray(src) ? src.map((a) => new V3(a[0], a[1], a[2])) : coilPts(src);
    const L = polyLength(catmull(withEnds(pts), 0.002));
    for (const p of pts) p.multiplyScalar(1 / L);
    // bóng rồng để đặt chỗ (không cần dựng lưới): điểm trên thân + bán kính thân tương đối (theo mô hình)
    const prof = look.info.meta && look.info.meta.profR, M = prof ? prof.length : 0;
    const dense = resample(catmull(withEnds(pts), 0.002), 0.02), sil = [];
    for (let j = 0; j < dense.count; j++) {
      const u = j / (dense.count - 1);           // 0 = chóp đuôi → 1 = đầu
      const rho = (prof ? prof[Math.round(u * (M - 1))] : 0.6) * (u > 0.9 ? 1.6 : 1.3) + (u > 0.9 ? 0.35 : 0);   // đầu: gạc, râu
      sil.push({ p: new V3(dense.P[3 * j], dense.P[3 * j + 1], dense.P[3 * j + 2]), rho });
    }
    REST_UNIT = { kind: poseKind, pts, sil };
    return REST_UNIT;
  }

  // ---------------------------------------------------------------- bảng đường bay (đủ 3 khúc: dáng nghỉ → vòng bay → dáng nghỉ)
  let TP = new Float32Array(6), TD = new Float32Array(6), TN = 2, DS = 2;
  let s0 = 0, s1 = 0, loopLen = 0, T = 6, vCruise = 600;
  const anchor = new V3();
  const restWorld = () => restUnit().pts.map((p) => p.clone().multiplyScalar(Lb).add(anchor));

  function buildRoute(pb) {
    const rp = restWorld();
    const restDense = catmull(withEnds(rp), 3);
    const Lrest = polyLength(restDense);
    // hướng đầu / đuôi của dáng nghỉ
    const nn = restDense.length;
    const headW = new V3(restDense[nn - 3], restDense[nn - 2], restDense[nn - 1]);
    const headT = headW.clone().sub(new V3(restDense[nn - 15], restDense[nn - 14], restDense[nn - 13])).normalize();
    const tailW = new V3(restDense[0], restDense[1], restDense[2]);
    const tailT = new V3(restDense[12], restDense[13], restDense[14]).sub(tailW).normalize();
    const wp = waypoints(headW, headT, tailW, tailT, pb);
    const loopDense = catmull(withEnds([headW, ...wp, tailW], headT, tailT), 3);
    loopLen = polyLength(loopDense);
    const all = restDense.concat(loopDense.slice(3), restDense.slice(3));
    const tb = resample(all, 2);
    TP = tb.P; TN = tb.count; DS = tb.ds;
    s0 = Lrest; s1 = Lrest + loopLen + Lrest;
    TD = dorsalField(TP, TN, DS, Math.round(Lrest / DS), Math.round((Lrest + loopLen) / DS));
    // tốc độ + thời gian bay
    vCruise = clamp(SHOW.speed * W, small ? 480 : SHOW.vMin, SHOW.vMax);
    T = (s1 - s0) / vCruise + (SHOW.accel + SHOW.settle) / 2;
  }

  // Mốc của vòng bay (toạ độ thế giới), từ đầu (lúc nghỉ) tới đuôi (lúc nghỉ). Tính theo màn hình: x, y trong canvas +
  // hệ số phóng m (m < 1: lùi xa sau chữ; m > 1: lại gần người xem).
  function waypoints(headW, headT, tailW, tailT, pb) {
    const hs = screenOf(headW), tb = unionOf(textRects()), ti = titleBox();
    const R0 = look.info.R_REF * k, out = [];
    const yIn = (y, m) => clamp(y, R0 * m * 1.35 + 6, H - R0 * m * 1.45 - 6);   // thân không chạm mép trên/dưới canvas
    const add = (xs, ys, m) => out.push(worldAt(xs, yIn(ys, m), m));
    if (!pb) {
      const top = ti.t - 0.03 * H;                               // lướt sát mép trên tiêu đề (lùi xa, nhỏ lại)
      add(hs.x - 0.1 * W, hs.y - 0.04 * H, 0.86);                // cất cánh: tiếp hướng đầu, vút lên
      add(lerp(tb.l, tb.r, 0.62), top, 0.68);                    // bay sang trái sát trên tiêu đề, kim tuyến rơi lên chữ
      add(lerp(tb.l, tb.r, 0.22), top + 0.01 * H, 0.66);
      add(Math.max(0.075 * W, tb.l * 0.65 + 0.03 * W), 0.45 * H, 0.95);   // mép trái: vòng xuống trong chiều sâu, lao ra người xem
      add(0.16 * W, 0.74 * H, 1.3);                              // sát người xem nhất: mặt rồng to, nhìn thẳng ra
      add(0.42 * W, 0.86 * H, 1.2);                              // lướt sang phải dưới hàng nút, gần và to
    } else {                                                     // màn hẹp: vòng quanh tiêu đề rồi về ô đậu phía trên
      add(Math.max(0.07 * W, 26), lerp(pb.b, ti.t, 0.6), 0.8);   // từ ô đậu vòng xuống mép trái, lùi xa sau chữ
      add(0.09 * W, lerp(ti.t, ti.b, 0.8), 0.8);
      add(0.42 * W, ti.b + 0.025 * H, 1.08);                     // lướt sang phải dưới tiêu đề, lại gần
      add(0.88 * W, lerp(ti.t, ti.b, 0.45), 0.95);               // vút lên mép phải, đuôi vào ô đậu từ bên phải
    }
    out.push(tailW.clone().addScaledVector(tailT, -Math.max(0.12 * W, 2.2 * R0)));   // tiếp cận đuôi đúng hướng dáng nghỉ
    // bỏ mốc quá sát mốc kế tiếp trên màn hình (spline sẽ thắt nút, đầu rồng khựng lại)
    const gap = Math.max(60, 0.1 * Math.min(W, 1.6 * H));
    for (let i = out.length - 2; i >= 0; i--) {
      const a = screenOf(out[i]), b = screenOf(out[i + 1]);
      if (Math.hypot(a.x - b.x, a.y - b.y) < gap) out.splice(i, 1);
    }
    return out;
  }

  // Hướng lưng dọc đường bay: khung truyền song song + kéo nhẹ về đích (lưng lên, hơi quay ra người xem; trong vòng bay
  // nghiêng vào tâm khúc lượn). Hai khúc dáng nghỉ dùng chung một trường → dáng lúc đầu và lúc về giống hệt nhau.
  function dorsalField(P, N, ds, j1, j2) {
    const Tg = new Float32Array(N * 3), D = new Float32Array(N * 3);
    for (let j = 0; j < N; j++) {
      const a = Math.max(0, j - 1), b = Math.min(N - 1, j + 1);
      let x = P[3 * b] - P[3 * a], y = P[3 * b + 1] - P[3 * a + 1], z = P[3 * b + 2] - P[3 * a + 2];
      const l = Math.hypot(x, y, z) || 1;
      Tg[3 * j] = x / l; Tg[3 * j + 1] = y / l; Tg[3 * j + 2] = z / l;
    }
    const w = 12, t = new V3(), tgt = new V3(), d = new V3(), kv = new V3();
    const target = (j, bank) => {
      t.fromArray(Tg, 3 * j);
      tgt.set(0, 1, 0.35);
      if (bank > 0) {
        const a = Math.max(0, j - w), b = Math.min(N - 1, j + w);
        kv.set(Tg[3 * b] - Tg[3 * a], Tg[3 * b + 1] - Tg[3 * a + 1], Tg[3 * b + 2] - Tg[3 * a + 2]).multiplyScalar(1 / ((b - a) * ds));
        tgt.addScaledVector(kv, BANK * bank);
      }
      tgt.addScaledVector(t, -tgt.dot(t));
      const s = tgt.length();
      if (s > 1e-6) tgt.multiplyScalar(1 / s);
      return s;
    };
    const step = (j, prev, bank, beta) => {
      t.fromArray(Tg, 3 * j);
      d.copy(prev).addScaledVector(t, -prev.dot(t));
      const l = d.length();
      if (l > 1e-6) d.multiplyScalar(1 / l); else d.copy(prev);
      const s = target(j, bank);
      d.lerp(tgt, beta * Math.min(1, s * s)).addScaledVector(t, -d.dot(t)).normalize();
      return d;
    };
    const cur = new V3();
    // khúc dáng nghỉ (lần 1)
    target(0, 0); cur.copy(tgt);
    cur.toArray(D, 0);
    for (let j = 1; j <= j1; j++) { cur.copy(step(j, cur, 0, 0.07)); cur.toArray(D, 3 * j); }
    // khúc dáng nghỉ (lần 2) = chép lần 1
    for (let j = j2; j < N; j++) { const q = Math.min(j1, j - j2); D[3 * j] = D[3 * q]; D[3 * j + 1] = D[3 * q + 1]; D[3 * j + 2] = D[3 * q + 2]; }
    // vòng bay: truyền xuôi từ đầu lúc nghỉ, truyền ngược từ đuôi lúc nghỉ, trộn dần
    const fw = new Float32Array(N * 3), bw = new Float32Array(N * 3);
    const span = Math.max(1, j2 - j1), ramp = (j) => smooth(0, 0.12, (j - j1) / span) * (1 - smooth(0.88, 1, (j - j1) / span));
    cur.fromArray(D, 3 * j1);
    for (let j = j1 + 1; j < j2; j++) { cur.copy(step(j, cur, ramp(j), 0.06)); cur.toArray(fw, 3 * j); }
    cur.fromArray(D, 3 * Math.min(N - 1, j2));
    for (let j = j2 - 1; j > j1; j--) { cur.copy(step(j, cur, ramp(j), 0.06)); cur.toArray(bw, 3 * j); }
    const a = new V3(), b = new V3();
    for (let j = j1 + 1; j < j2; j++) {
      const f = smooth(0.4, 0.95, (j - j1) / span);
      a.fromArray(fw, 3 * j); b.fromArray(bw, 3 * j);
      a.lerp(b, f);
      t.fromArray(Tg, 3 * j);
      a.addScaledVector(t, -a.dot(t));
      if (a.lengthSq() < 1e-8) a.copy(b);
      a.normalize().toArray(D, 3 * j);
    }
    return D;
  }

  // thân: n + 1 đốt, đầu ở chiều dài cung sHead, các đốt cách nhau Lb / n về phía đuôi
  function bodyAt(sHead) {
    const step = Lb / n, P = trail.P, D = trail.D;
    for (let i = 0; i <= n; i++) {
      const f = clamp((sHead - (n - i) * step) / DS, 0, TN - 1.0001), j = Math.floor(f), u = f - j;
      for (let c = 0; c < 3; c++) {
        const q = 3 * j + c;
        P[3 * i + c] = TP[q] + (TP[q + 3] - TP[q]) * u;
        D[3 * i + c] = TD[q] + (TD[q + 3] - TD[q]) * u;
      }
    }
  }

  // tốc độ: tăng dần (accel) → đều → chậm dần (settle) về 0 đúng lúc tới chỗ nghỉ
  function headS(t) {
    if (t <= 0) return s0;
    if (t >= T) return s1;
    const v = vCruise, a = SHOW.accel, b = SHOW.settle, dist = s1 - s0;
    let d;
    if (t < a) d = v * a * Ism(t / a);
    else if (t < T - b) d = v * (a / 2 + (t - a));
    else d = dist - v * b * Ism((T - t) / b);
    return s0 + d;
  }
  // mức "đang bay" 0…1 và tích phân của nó (để pha sóng thân liên tục khi đổi nhịp)
  const flyAmt = (t) => (t <= 0 || t >= T ? 0 : smooth(0, 0.5, t) * (1 - smooth(T - 1.4, T - 0.1, t)));
  const flyInt = (t) => smoothInt(0, 0.5, Math.min(t, T)) - smoothInt(T - 1.4, T - 0.1, Math.min(t, T));

  // ---------------------------------------------------------------- bố cục: cỡ rồng, chỗ đậu, đường bay
  function layout() {
    W = Math.max(1, stage.clientWidth); H = Math.max(1, stage.clientHeight); lastW = W; lastH = H;
    small = isSmall();
    const seg = small ? 90 : 150;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camDist = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, camDist); camera.near = camDist * 0.1; camera.far = camDist * 4;
    camera.updateProjectionMatrix();
    look.build({ R: 40, L: 1400, SEG: seg, width: W, height: H });
    frame.n = n = seg;
    if (trail.P.length !== 3 * (n + 1)) { trail.P = new Float64Array(3 * (n + 1)); trail.D = new Float64Array(3 * (n + 1)); }
    if (!ready) return;
    const pb = perchBox();
    fit(pb);
    buildRoute(pb);
    aimTitle();
  }

  let fitTrace = [];
  // Cỡ + chỗ đậu: lớn nhất có thể mà bóng rồng (thân + bán kính) không đè lên dòng chữ nào của hero, không chạm cụm nút
  // hỗ trợ, nằm trong khung; sát mép phải. Màn hẹp: giữa ô đậu phía trên tiêu đề. Sau đó kiểm lại bằng lưới thật (gạc,
  // râu, móng vuốt): lố ra ngoài thì dời trong phần đất còn trống, không đủ thì thu nhỏ rồi xếp lại.
  function fit(pb) {
    poseKind = pb ? 'wide' : 'tall';
    const unit = restUnit(), S_RUN = look.info.S_RUN;
    const padR = Math.max(24, W * 0.03), gap = Math.max(14, W * 0.012), padV = Math.max(10, H * 0.03);
    const zone = pb ? { l: pb.l, r: pb.r, t: pb.t, b: pb.b }
      : { l: W * 0.25, r: W - padR, t: padV, b: H - padV };
    const obs = [];
    if (!pb) {
      for (const q of textRects()) obs.push({ l: q.l - gap, r: q.r + gap, t: q.t - gap * 0.5, b: q.b + gap * 0.5, side: -1 });
      for (const q of avoidRects()) obs.push({ l: q.l - 12, r: q.r + 12, t: q.t - 12, b: q.b + 12, side: 1 });
    }
    const zh = zone.b - zone.t, pts = unit.sil.map(() => ({ x: 0, y: 0, r: 0 }));
    const kMin = small ? 18 : K_MIN;
    if (DEBUG) fitTrace = [];
    // xếp theo bóng rồng, bắt đầu từ cỡ kStart, trả về khoảng xê dịch còn trống quanh chỗ đã chọn
    function place(kStart) {
      let kk = kStart;
      for (let it = 0; it < 60; it++) {
        Lb = S_RUN * kk * STRETCH;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, msum = 0;
        unit.sil.forEach((q, j) => {
          H3.copy(q.p).multiplyScalar(Lb);
          const o = screenOf(H3), r = q.rho * kk * o.m;
          pts[j].x = o.x; pts[j].y = o.y; pts[j].r = r; msum += o.m;
          minX = Math.min(minX, o.x - r); maxX = Math.max(maxX, o.x + r); minY = Math.min(minY, o.y - r); maxY = Math.max(maxY, o.y + r);
        });
        const h = maxY - minY;
        if (h > zh && kk > kMin) { kk = Math.max(kMin, kk * Math.min(0.97, zh / h)); continue; }
        const up = Math.max(0, zh - h) * (pb ? 0.5 : 0.3);
        const dy = zone.t + up - minY;
        let lo = zone.l - minX, hi = zone.r - maxX, loBy = 'zone', hiBy = 'zone';
        for (const p of pts) {
          const y0 = p.y + dy - p.r, y1 = p.y + dy + p.r;
          for (const q of obs) {
            if (y1 < q.t || y0 > q.b) continue;
            if (q.side < 0) { const v = q.r - (p.x - p.r); if (v > lo) { lo = v; loBy = q; } }
            else { const v = q.l - (p.x + p.r); if (v < hi) { hi = v; hiBy = q; } }
          }
        }
        if (DEBUG) fitTrace.push({ kk: +kk.toFixed(1), lo: Math.round(lo), hi: Math.round(hi), h: Math.round(h), zh: Math.round(zh), loBy, hiBy });
        if (lo <= hi || kk <= kMin) {
          const dx = lo <= hi ? (pb ? (lo + hi) / 2 : hi) : (lo + hi) / 2, mAvg = msum / pts.length;
          anchor.set(dx / mAvg, -dy / mAvg, 0);
          k = kk; Lb = S_RUN * k * STRETCH;
          const room = Math.max(0, hi - lo);
          return { m: mAvg, left: pb ? room / 2 : room, right: pb ? room / 2 : 0, up, down: Math.max(0, zh - h) - up };
        }
        kk = Math.max(kMin, kk * 0.96);
      }
      k = kk; Lb = S_RUN * k * STRETCH;
      return { m: 1, left: 0, right: 0, up: 0, down: 0 };
    }
    let kStart = K_MAX;
    for (let pass = 0; pass < 4; pass++) {
      const room = place(kStart);
      const b = measureRest();
      let sx = 0, sy = 0;   // px cần dời (âm: sang trái / lên trên)
      if (b.max.x > zone.r) sx = zone.r - b.max.x; else if (b.min.x < zone.l && pb) sx = zone.l - b.min.x;
      const top = pb ? zone.t : 2, bottom = pb ? zone.b : H - 2;
      if (b.max.y > bottom) sy = bottom - b.max.y; else if (b.min.y < top) sy = top - b.min.y;
      const fits = (sx >= 0 ? sx <= room.right + 0.5 : -sx <= room.left + 0.5) && (sy >= 0 ? sy <= room.down + 0.5 : -sy <= room.up + 0.5);
      if (fits || k <= kMin + 0.01 || pass === 3) { anchor.x += sx / room.m; anchor.y -= sy / room.m; break; }
      kStart = k * 0.95;   // lưới thật to hơn bóng ước lượng và không còn chỗ dời: thu nhỏ rồi xếp lại
    }
  }
  function measureRest() {
    buildRoute(null);   // tạm: bảng chỉ cần khúc dáng nghỉ
    restPose();
    Object.assign(frame, { scale: k, dt: 0, seek: true, time: clock });
    clearRite();
    look.pose(frame);
    return look.bounds(B3, 7, toScreen);
  }

  // hướng nhìn về tiêu đề (lúc tụ khí + phun): tâm dòng đầu của tiêu đề, cùng độ sâu với đầu rồng
  const titleAim = { x: 0, y: 0 };
  function aimTitle() {
    const ti = titleBox();
    titleAim.x = lerp(ti.l, ti.r, 0.55); titleAim.y = lerp(ti.t, ti.b, 0.3);
  }

  // ---------------------------------------------------------------- tụ khí → há → phun → khép (a = giây kể từ lúc bắt đầu)
  const RT = {};
  const R0 = { level: 0, pos: 0, aura: 0, stream: 0, ball: 0, open: 0, glow: 0, orb: 0, raise: 0, turn: 0, load: 0 };
  const riteLen = () => RITE.charge + RITE.open + RITE.breath + RITE.close;
  function riteAt(a, o) {
    const C = RITE.charge, O = C + RITE.open, B = O + RITE.breath, X = B + RITE.close;
    if (a < 0 || a > X + 0.6) { Object.assign(o, R0); o.done = true; return o; }
    o.done = false;
    o.level = smooth(0, 0.3 * C, a) * (1 - smooth(B - 0.2, X, a));
    o.pos = lerp(-0.04, 1.02, smooth(0.06 * C, 0.9 * C, a));                     // đỉnh sóng: chót đuôi → gáy
    o.stream = smooth(0, 0.2 * C, a) * (1 - smooth(0.88 * C, O, a));
    o.aura = 0.75 * smooth(0.4 * C, C, a) * (1 - smooth(O, X, a));
    o.ball = smooth(0.04 * C, 0.25 * C, a) * (0.4 + 0.6 * smooth(0.2 * C, 0.9 * C, a)) * (1 - smooth(0.86 * C, 0.97 * C, a));
    o.orb = (0.8 * smooth(0.84 * C, C, a) + 0.45 * smooth(C, O, a)) * (1 - 0.75 * smooth(O, B, a)) * (1 - smooth(B, X, a));
    o.open = 0.8 * smooth(C, O, a) * (1 - smooth(B, X, a));
    o.glow = (0.55 * smooth(0.55 * C, C, a) + 0.45 * smooth(C, O, a)) * (1 - smooth(B - 0.3, X, a));
    o.raise = (0.1 * smooth(0.15 * C, C, a) + 0.08 * smooth(C, O, a)) * (1 - smooth(B, X + 0.4, a));
    o.turn = 0.75 * smooth(0.25 * C, C, a) * (1 - smooth(B, X + 0.5, a));        // ngoảnh hẳn về tiêu đề + navbar
    o.load = smooth(0.1 * C, 0.75 * C, a) * (1 - smooth(0.92 * C, O, a));        // thân gợn mạnh lấy đà rồi buông
    return o;
  }
  function clearRite() {
    Object.assign(frame.mouth, { open: 0, glow: 0, orb: 0 });
    Object.assign(frame.charge, { level: 0, pos: 0, aura: 0, stream: 0, ball: 0 });
  }

  // ---------------------------------------------------------------- dòng thời gian
  let clock = 0, lastNow = performance.now(), running = !document.hidden, paused = false;
  let showAt = -1;          // đồng hồ lúc bắt đầu màn diễn; -1 = chưa
  let riteStart = -1;       // đồng hồ lúc bắt đầu tụ khí (lần đầu: ngay khi về dáng; sau đó: khi bấm vào rồng)
  let coolUntil = 0;
  const sent = { breath: false, idle: false };
  const landAt = () => SHOW.pre + T;               // giây (kể từ lúc bắt đầu màn diễn) đầu rồng dừng đúng chỗ nghỉ

  function timeline() {
    if (showAt < 0) return;
    const s = clock - showAt;
    if (riteStart < 0 && s >= landAt() + 0.12) { riteStart = clock; sent.breath = sent.idle = false; say('charge'); }
    if (riteStart < 0) return;
    const a = clock - riteStart;
    if (!sent.breath && a >= RITE.charge + RITE.open * 0.4) {
      sent.breath = true;
      say('breath', { duration: Math.round((RITE.open * 0.6 + RITE.breath) * 1000) });
    }
    if (sent.breath && !sent.idle && a >= riteLen() + 0.5) { sent.idle = true; say('idle'); }
  }

  // nhìn theo con trỏ lúc nghỉ (chỉ ngoảnh + ngẩng; look.js chặn không cho cúi)
  const lookDir = new V3(-1, 0, 0), want = new V3(), pw = new V3();
  let lookW = 0, pointer = null;
  function towards(xs, ys, out) {
    const hp = frame.head.pos, m = mOf(hp.z);
    pw.set((xs - W / 2) / m, (H / 2 - ys) / m, hp.z);
    return out.subVectors(pw, hp).normalize();
  }
  function updateLook(dt, idle) {
    let wT = 0;
    if (idle && pointer && !reduceMotion && frame.head.pos.lengthSq() > 0) {
      towards(pointer.x, pointer.y, want);
      wT = 0.42;
      lookDir.lerp(want, 1 - Math.exp(-dt * 3)).normalize();
    }
    lookW += (wT - lookW) * (1 - Math.exp(-dt * 2.5));
  }

  function restPose() {
    bodyAt(s0);
    Object.assign(trail, { air: REST.air, wave: reduceMotion ? 0 : REST.wave, lambda: REST.lambda, lift: REST.lift, gazeW: 0 });
    trail.phase = TAU * REST.hz * clock;
  }

  function update(dt, live) {
    const s = showAt >= 0 && !reduceMotion ? clock - showAt : -1;
    const t = s - SHOW.pre;                        // giây kể từ lúc cất cánh
    const flying = t > 0 && t < T;
    bodyAt(t <= 0 ? s0 : headS(t));
    const fly = flyAmt(t);
    trail.air = lerp(REST.air, FLY.air, fly);
    trail.wave = reduceMotion ? 0 : lerp(REST.wave, FLY.wave, fly);
    trail.lambda = lerp(REST.lambda, FLY.lambda, fly);
    trail.phase = TAU * (REST.hz * clock + (FLY.hz - REST.hz) * (t > 0 ? flyInt(t) : 0));
    // lấy đà: đầu ngẩng thêm, thân gợn
    const wind = s > 0 && t < 0.3 ? smooth(SHOW.pre - SHOW.windup, SHOW.pre, s) * (1 - smooth(0, 0.3, t)) : 0;
    const r = riteAt(riteStart >= 0 ? clock - riteStart : -1, RT);
    updateLook(dt, !flying && r.done);
    trail.lift = REST.lift * (1 - fly) + 0.16 * wind + r.raise;
    trail.wave += 0.1 * wind + 0.1 * r.load;
    if (r.turn > 0.001) {                          // tụ khí + phun: ngoảnh về phía tiêu đề
      towards(titleAim.x, titleAim.y, want);
      trail.gaze.copy(want); trail.gazeW = r.turn;
    } else { trail.gaze.copy(lookDir); trail.gazeW = flying ? 0 : lookW; }
    Object.assign(frame.mouth, { open: r.open, glow: r.glow, orb: r.orb });
    Object.assign(frame.charge, { level: r.level, pos: r.pos, aura: r.aura, stream: r.stream, ball: r.ball });
    Object.assign(frame, { time: clock, dt, seek: !live, speed: trail.air, scale: k });
    look.pose(frame);
  }

  // ---------------------------------------------------------------- vòng vẽ
  let inView = true, idleAcc = 0;
  function loop(now) {
    if (dead) return;
    requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(0.05, (now - lastNow) / 1000)); lastNow = now;
    if (!running || paused) return;
    clock += dt;
    timeline();
    if (!shown || !inView) return;
    // lúc nghỉ trên điện thoại: 30 khung/giây là đủ cho nhịp thở, đỡ pin
    const calm = small && (showAt < 0 || api.phase === 'idle' || api.phase === 'waiting');
    idleAcc += dt;
    if (calm && idleAcc < 1 / 32) return;
    update(idleAcc, true);
    idleAcc = 0;
    renderer.render(scene, camera);
  }

  // ---------------------------------------------------------------- khởi động
  let pageReady = false, heroSeen = false;
  function onModel() {
    ready = true;
    layout();
    update(0, false);
    look.warm(camera).then(() => {
      if (dead) return;
      update(0, false);
      renderer.render(scene, camera);                 // shader + texture đã nạp → lúc bay không giật
      stage.classList.add('is-on');
      shown = true;
      if (reduceMotion) { say('static'); return; }
      lastNow = performance.now();
      requestAnimationFrame(loop);
      tryBegin();
    });
  }
  function tryBegin() {
    if (showAt >= 0 || reduceMotion || dead || !shown || !pageReady || document.hidden) return;
    if (!heroSeen) { if (api.phase !== 'waiting') say('waiting'); return; }  // mở trang giữa chừng: navbar mạ vàng ngay
    showAt = clock;
    say('flight', { duration: Math.round(landAt() * 1000) });
  }
  layout();
  const loaded = new Promise((res) => {
    if (document.readyState === 'complete') res();
    else { window.addEventListener('load', res, { once: true }); setTimeout(res, 3000); }
  });
  const fontsReady = document.fonts && document.fonts.ready
    ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  Promise.all([loaded, fontsReady]).then(() => {
    pageReady = true;
    if (ready) { layout(); if (reduceMotion && shown) { update(0, false); renderer.render(scene, camera); } }
    tryBegin();
  });
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      inView = e.isIntersecting;
      if (e.intersectionRatio >= 0.35) { heroSeen = true; tryBegin(); }
    }
  }, { threshold: [0, 0.35] });
  io.observe(stage);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; lastNow = performance.now(); tryBegin(); });

  // ---------------------------------------------------------------- miệng (cho lớp kim tuyến), bấm vào rồng
  const MV = new V3();
  api.mouth = () => {
    if (dead || !shown || !look.mouth(MV)) return null;
    const m = mOf(MV.z), sr = canvas.getBoundingClientRect();
    const x = sr.left + W / 2 + MV.x * m, y = sr.top + H / 2 - MV.y * m, f = frame.head.fwd;
    return { x, y, visible: inView && y > -40 && y < window.innerHeight + 40, dirX: f.x, dirY: -f.y };
  };
  api.replay = () => {
    if (reduceMotion || dead || !shown || showAt < 0 || clock < coolUntil) return false;
    if (clock - showAt < landAt()) return false;                                // còn đang bay
    if (riteStart >= 0 && clock - riteStart < riteLen() + 0.5) return false;    // đang tụ khí / phun
    riteStart = clock; sent.breath = sent.idle = false; coolUntil = clock + 6;
    say('charge', { replay: true });
    return true;
  };
  const isUI = (el) => !!(el && el.closest && el.closest('a, button, input, select, textarea, label, [role="button"]'));
  function nearDragon(x, y) {
    const sp = look.spine;
    if (!sp || !shown) return false;
    const r2 = Math.pow(look.info.R_REF * k * 1.1, 2);
    for (let i = 0; i <= frame.n; i += 4) {
      toScreen(H3.copy(sp.sP[i]));
      if ((H3.x - x) ** 2 + (H3.y - y) ** 2 < r2) return true;
    }
    return false;
  }
  window.addEventListener('pointermove', (e) => {
    const sr = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - sr.left, y: e.clientY - sr.top };
    if (shown && !reduceMotion && e.target && hero.contains(e.target)) {
      hero.style.cursor = !isUI(e.target) && nearDragon(pointer.x, pointer.y) ? 'pointer' : '';
    }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer = null; });
  hero.addEventListener('click', (e) => {
    if (isUI(e.target)) return;
    const sr = canvas.getBoundingClientRect();
    if (nearDragon(e.clientX - sr.left, e.clientY - sr.top)) api.replay();
  });

  // ---------------------------------------------------------------- đổi kích thước: dựng lại theo khung hero mới
  let rt = 0;
  new ResizeObserver(() => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 60) return;   // thanh địa chỉ điện thoại ẩn/hiện: bỏ qua
      layout();
      if (ready && shown && (reduceMotion || paused || !running)) { update(0, false); renderer.render(scene, camera); }
    }, 140);
  }).observe(stage);

  if (DEBUG) {
    window.__klDbg = {
      frame, trail, look, scene, camera, renderer, SHOW, REST, FLY, RITE,
      get clock() { return clock; }, get showAt() { return showAt; }, get fitTrace() { return fitTrace; },
      info: () => ({ W, H, k, Lb, camDist, small, perch: perchBox(), T, s0, s1, loopLen, vCruise,
        land: landAt(), total: landAt() + 0.12 + riteLen(), anchor: anchor.toArray().map((v) => Math.round(v)) }),
      // sec: giây kể từ lúc bắt đầu màn diễn (đã gồm SHOW.pre); dừng đồng hồ, vẽ đúng khung đó
      seek(sec) {
        paused = true;
        if (showAt < 0) showAt = clock;
        clock = showAt + sec;
        const sl = landAt() + 0.12;
        riteStart = sec >= sl ? showAt + sl : -1;
        update(0, false);
        renderer.render(scene, camera);
        return { t: sec - SHOW.pre, s: headS(sec - SHOW.pre) };
      },
      play() { paused = false; lastNow = performance.now(); },
      pause() { paused = true; },
      relayout() { REST_UNIT = null; layout(); update(0, false); renderer.render(scene, camera); return this.info(); },
      // chỉnh dáng nghỉ trực tiếp: setRest('tall', [[x, y, z], …]) hoặc setRest('wide', {turns: 1, …}); giữ khung đang xem
      setRest(kind, v) { POSE[kind] = Array.isArray(v) ? v : Object.assign({}, POSE[kind], v); REST_UNIT = null; layout(); this.seek(clock - showAt); return this.info(); },
      POSE,
      restPts: () => restUnit().pts.map((p) => p.toArray().map((v) => +v.toFixed(3))),
      render: () => renderer.render(scene, camera),
      begin() { heroSeen = true; pageReady = true; tryBegin(); },
      // diễn lại từ đầu (thời gian thật)
      restart() { showAt = clock; riteStart = -1; sent.breath = sent.idle = false; paused = false; lastNow = performance.now(); say('flight', { duration: Math.round(landAt() * 1000) }); },
      replay: () => api.replay(),
      // đường đi của đầu trên màn hình (để xem quỹ đạo): mỗi dt giây một điểm
      track(dt = 0.25) {
        const out = [];
        for (let t = 0; t <= T + 1e-6; t += dt) {
          const sH = headS(t), f = clamp(sH / DS, 0, TN - 1.0001), j = Math.floor(f), u = f - j;
          H3.set(lerp(TP[3 * j], TP[3 * j + 3], u), lerp(TP[3 * j + 1], TP[3 * j + 4], u), lerp(TP[3 * j + 2], TP[3 * j + 5], u));
          const o = screenOf(H3);
          out.push([+t.toFixed(3), +o.x.toFixed(1), +o.y.toFixed(1), +o.m.toFixed(3), +sH.toFixed(1)]);
        }
        return out;
      },
    };
  }
}
