/**
 * Kim Long – ĐẠO DIỄN rồng vàng ở banner trang chủ (Three.js 0.170 + look.js, hợp đồng LOOK_API 4).
 * Ngoại hình, bộ xương, nhịp thở là module rồng của giảng viên (look.js, rig.js, idle.js); file này dàn dựng màn diễn.
 *
 * Mở trang là rồng tự diễn theo ĐỒNG HỒ (không cần cuộn), khoảng 6 giây, khách bấm gì lúc đó cũng được:
 *   1. Đứng dáng "Long thăng" ở cột phải banner (màn rộng): chữ S nghiêng – đầu ở góc trên nhìn ngang về khung tranh, ngực ưỡn,
 *      một tay nâng ngọc dưới cằm, một tay xoè móng, chân sau đạp trong lòng khúc cuộn dưới, chót đuôi hất lên như ngọn lửa.
 *      Màn dọc (điện thoại, máy tính bảng dọc) – "hiện ra từ sương": vẫn chữ S đó, phóng to, đứng SAU khung tranh, sương vờn quanh khung.
 *      Mở trang là sương tan dần, rồng hiện ra; vòng bay lướt dọc thanh menu từ trái sang phải, vòng xuống mép phải rồi về dáng chữ S.
 *      Lấy đà: chót đuôi duỗi ra, đầu ngẩng thêm, thân gợn sóng.
 *   2. Bay trọn một vòng quanh khung tranh: vút sang trái lướt NGANG QUA THANH MENU (gió rồng làm vỡ lớp men trắng của menu, xem kimlong-men.js)
 *      → tới mép trái thì vòng xuống, quay mặt về phía người xem → lướt sang phải dọc đáy banner (gần, to) → vòng lên mép phải về đúng dáng nghỉ.
 *      Thân đi ĐÚNG trên vệt của đầu (chế độ "trail" của look.js) – như đoàn múa rồng chạy theo ngọc; sóng thân chạy
 *      từ cổ về đuôi. Đoạn cuối đường bay chính là nét chữ S; sắp dừng thì thân lăn vảy ra ngoài, chót đuôi cuộn lên (settleTail).
 *   3. Giữ ngọc: thở, thân gợn rất nhẹ, đầu khẽ nhìn theo con trỏ. Bấm vào rồng → bay thêm một vòng.
 * Đầu rồng KHÔNG BAO GIỜ chúi xuống: hướng đầu bị chặn ≤ ~8° dưới phương ngang (look.js, cổ cong lên bù); đoạn đường bay
 * đi xuống đặt trong chiều sâu (rồng lao về phía người xem chứ không lao xuống đất).
 *
 * Trước – sau khung tranh: canvas nằm TRÊN khung tranh (và phủ cả thanh menu). Một tấm vô hình đúng cỡ khung được vẽ vào bộ nhớ độ sâu (tamChe):
 * đoạn nào của rồng ở xa hơn tấm đó thì bị khoét đi, nên thấy như khung che mất; ở gần hơn thì rồng đè lên khung.
 *
 * Toán quỹ đạo:
 *   – Đường bay: spline Catmull–Rom hướng tâm (α = 0,5 – không tạo nút thắt hay vòng xoắn giả) qua các mốc tính theo khung
 *     banner, thanh menu và khung tranh đo thật, lấy mẫu lại đều theo chiều dài cung (2 px) → các đốt thân cách đều, không co giãn.
 *   – Hướng lưng: khung truyền song song (rotation-minimizing frame) dọc đường bay, kéo nhẹ về "lưng hướng lên, hơi quay ra
 *     người xem"; trong vòng bay cộng thêm độ nghiêng vào tâm khúc lượn theo độ cong (như đường ray tàu lượn).
 *   – Dáng nghỉ: bảng 29 mốc dọc sống lưng kèm góc lăn của thân (POSE, chuẩn hoá theo chiều dài thân), tư thế
 *     bốn chân ở STANCE. Thân dài hơn mô hình gốc ~1,8 lần, giãn không đều (LONG), to theo cho cân (BULK trong look.js).
 *     Cỡ rồng và chỗ đậu: lớn nhất có thể mà bóng rồng không đè lên khung tranh, dòng chữ, nút bấm nào, mép phải thẳng mép phải của
 *     banner; sau đó kiểm lại bằng hộp bao của lưới thật (look.bounds) – lệch thì dịch, vẫn chạm thì thu nhỏ 5% và đặt lại.
 *   – Tốc độ: tăng dần (tích phân smoothstep) → đều → chậm dần về 0 đúng lúc đầu tới chỗ nghỉ; vận tốc liên tục.
 *   – Sóng thân: lưng–bụng + hai sườn với tần số một nửa – hai sóng của rắn bay Chrysopelea (Yeaton và cs., Nature Physics
 *     2020); thân theo vệt đầu như rắn trườn / múa rồng.
 *
 * Banner khuất thì ngừng vẽ nhưng đồng hồ vẫn chạy (thanh menu vẫn đổi màu đúng lúc).
 * Giảm chuyển động: không diễn, vẽ một khung dáng nghỉ ('static'). Không có WebGL / lỗi: stage.is-off, báo 'off'.
 * API: window.kimLongDragon = { phase, state(), mouth() → {x, y, visible, dirX, dirY} (toạ độ khung nhìn), replay() }.
 * Gỡ lỗi: thêm ?kl-debug vào URL → window.__klDbg (seek(giây), play(), pause(), info()…).
 */
import * as THREE from 'three';
import { createDragonLook, LOOK_API } from 'kimlong/dragon-look';
import { createFx } from './fx.js';
import { createMen } from './manh-vo.js';

const hero = document.querySelector('[data-dragon-hero]');
const stage = document.querySelector('[data-dragon-stage]');
const canvas = document.querySelector('[data-dragon-canvas]');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEBUG = /[?&]kl-debug\b/.test(location.search);

// API cho kimlong-men.js (lớp men của thanh menu) và van.js, hoa-rong.js – có ngay từ đầu, kể cả khi rồng không dựng được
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
  say('loading');
  if (LOOK_API !== 4) console.warn('[Kim Long] look.js khác hợp đồng (LOOK_API =', LOOK_API, '), engine cần 4.');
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
    pre: 0.65,        // giây đứng ở dáng nghỉ trước khi bay (windup giây cuối là lấy đà). Sân khấu hiện trong 0,3 giây; từ giây pre − 0,32 mảnh men đã phủ kín menu nên lúc đó sân khấu phải hiện hẳn
    windup: 0.42,
    speed: 0.84,      // tốc độ bay đều = speed × bề rộng banner mỗi giây, kẹp trong [vMin, vMax] px/s
    vMin: 520, vMax: 1500,
    accel: 0.8,       // giây tăng tốc lúc cất cánh
    settle: 1.6,      // giây chậm dần khi cuộn mình vào dáng nghỉ
  };
  // Màn dọc: top, bottom = khoảng hở (px) giữa rồng với mép trên banner và với đoạn dẫn; z = lớp sương ở trước mặt phẳng tiêu đề bao nhiêu (× cỡ chữ);
  // pre = giây sương tan cho rồng hiện ra rồi mới bay; speed = tốc độ bay (× phần banner nhìn thấy mỗi giây)
  const MIST = { top: 14, bottom: 8, z: 1.6, pre: 1.2, speed: 0.95 }, PRE = SHOW.pre;
  let misty = false, shownAt = 0;
  // Dáng nghỉ – các điểm dọc sống lưng từ ĐẦU xuống ĐUÔI [x, y, z, xoay]: x phải, y lên, z ra người xem (tỉ lệ tuỳ ý, engine chuẩn hoá
  // theo chiều dài thân); xoay = độ thân lăn quanh trục: 0 lưng ở mé ngoài (bên phải), 90 lưng quay về người xem, 180 lưng sang mé trái.
  // "Long thăng": chữ S nghiêng. Cổ vươn cong, đầu nằm ngang nhìn về tiêu đề, ngực ưỡn, tay sau nâng ngọc dưới
  // cằm, tay trước xoè móng. Thân XOẮN dần từ vai xuống hông: lưng – vảy quay ra người xem ở khúc giữa rồi sang mé ngoài khúc cuộn
  // dưới, nên không chỗ nào ngửa bụng. Chân sau đạp trong lòng khúc cuộn, chót đuôi hất lên như ngọn lửa.
  let POSE = [[0, 0, 0, 0], [68, -7, -18, 0], [139, 4, -19, 0], [209, -2, -11, 0], [257, -52, -2, 0], [254, -122, 5, 0], [218, -183, 5, 1],
    [201, -251, -4, 10], [245, -302, -20, 23], [304, -339, -39, 39], [339, -397, -55, 60], [332, -467, -64, 81], [291, -525, -65, 98], [234, -567, -59, 114],
    [170, -598, -49, 129], [104, -624, -38, 143], [39, -650, -25, 157], [-26, -679, -13, 166], [-86, -715, -1, 171], [-136, -766, 8, 174], [-163, -831, 13, 177],
    [-157, -902, 12, 180], [-121, -963, 5, 182], [-65, -1005, -7, 183], [1, -1028, -23, 185], [70, -1034, -41, 186], [138, -1020, -56, 188], [199, -983, -64, 189],
    [230, -928, -64, 190]];
  // lift: đầu ngẩng thêm (rad); neck: phần thân được bẻ theo hướng nhìn (dáng nghỉ đã vẽ sẵn nét cổ nên chỉ bẻ phần gáy);
  // gaze / gazeW: hướng mặt lúc nghỉ (x phải, y lên, z ra người xem) và mức quay về hướng đó
  const REST = { air: 0.22, wave: 0.05, lambda: 0.85, hz: 0.24, lift: 0, gaze: null, gazeW: 0, neck: 0.06 };
  // Tư thế bốn chân lúc nghỉ: góc (độ) của [vai / hông, khuỷu / gối, bàn chân] so với lúc dựng mô hình, quanh ba trục
  // [thân (dạng ra), lưng (xoay), ngang (+ vung về phía đầu)]. Lúc bay chân đạp theo nhịp (GAIT ở dưới, HIND / ARM trong rig.js).
  const quatLeg = (leg) => leg.map((e) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...e.map((v) => v * Math.PI / 180), 'YXZ')).toArray());
  const STANCE = [
    [[0, 10, -8], [0, 0, -40], [0, 0, 0]],        // tay trước, mé người xem: xoè móng canh giữ
    [[0, 0, -6], [0, 0, -62], [0, 0, 30]],        // tay trước, mé trong: nâng ngọc dưới cằm
    [[0, 0, 55], [0, 0, -40], [0, 0, 20]],        // chân sau, mé trong: nép sau thân
    [[0, 0, 20], [0, 0, -30], [0, 0, 10]],        // chân sau, mé người xem: đạp trong lòng khúc cuộn
  ].map(quatLeg);
  // Thân dài hơn mô hình gốc 1,8 lần: cổ và khúc giữa giãn nhiều (cổ vươn, thân đủ dài để uốn trọn chữ S), ngực – vai giãn ít (giữ dáng
  // ngực). Thân cũng nở to theo (BULK trong look.js) nên vảy không bị kéo dài. d = 0 (đầu) → 1 (chóp đuôi) theo mô hình.
  const LONG = { d: [0, 0.20, 0.30, 0.36, 0.48, 0.60, 0.68, 0.80, 0.93, 1], s: [1.6, 1.55, 1.35, 1.6, 2.2, 2.2, 2, 2.3, 1.7, 1.4] };
  let STRETCH = 1.2, WARP = null;
  function setLong(o) {
    const N = 128, tab = new Float32Array(N + 1);
    for (let i = 1, j = 0; i <= N; i++) {
      const x = (i - 0.5) / N; while (j < o.d.length - 2 && x > o.d[j + 1]) j++;
      tab[i] = tab[i - 1] + lerp(o.s[j], o.s[j + 1], smooth(o.d[j], o.d[j + 1], x)) / N;
    }
    STRETCH = tab[N];
    WARP = (d) => { const f = clamp(d, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)); return (tab[i] + (tab[i + 1] - tab[i]) * (f - i)) / STRETCH; };
  }
  setLong(LONG);
  const NECK = 0.17;   // phần thân (tính từ đầu) quay theo hướng nhìn lúc bay, lúc ngắm tiêu đề
  const FLY = { air: 1, wave: 0.4, lambda: 0.6, hz: 1.0 };
  // nhịp tay chân lúc bay (dáng từng mốc: HIND, ARM trong rig.js): số nhịp mỗi giây; mốc bắt đầu (0…1; 0,12 = vừa đạp xuống để bật lên);
  // độ lệch pha của chân sau thứ hai, của tay trước; mức đạp lúc thả trôi … lúc gắng sức bốc lên; chỗ hông trên thân (0 đầu … 1 chót đuôi)
  const GAIT = { hz: 0.85, from: 0.12, split: 0.46, arm: 0.6, glide: 0.42, push: 1, hip: 0.6 };
  const BANK = 240;   // px: độ nghiêng vào tâm khúc lượn = BANK × độ cong
  // khoảng hở quanh rồng (phần của W / H, hoặc px): trên (chừa chỗ cho sừng lúc ngẩng đầu), dưới, với chữ, với khung tranh (âm = râu và mõm
  // được chờm lên viền khung), với nút nổi; side = vị trí trong khoảng còn trống (0 sát khung → 1 sát mép phải banner)
  const GAP = { top: 0.05, bottom: 0.014, text: 0.02, khung: -0.012, dock: 16, side: 0.92 };
  const TAM = -0.075;   // tấm che (khung tranh) nằm sau mặt phẳng dáng nghỉ chừng này (× chiều cao phần nhìn thấy)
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
    scene, renderer, isSmall, bulk: (DEBUG && window.__klBulk) || undefined,
    onReady: () => { if (!dead) onModel(); },
    onError: (err) => { dead = true; off(err); },
  });

  const fx = createFx({ scene }), men = createMen({ scene });       // men: lớp men trắng của thanh menu, vỡ theo gió rồng
  // tấm che: khung tranh trong bộ nhớ độ sâu, không tô màu. Vẽ trước tiên
  const tamChe = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }));
  tamChe.renderOrder = -100; tamChe.frustumCulled = false; tamChe.visible = false; scene.add(tamChe);

  // ---------------------------------------------------------------- khung hình giao cho look.pose() (chế độ "trail")
  const trail = {
    P: new Float64Array(3 * 151), D: new Float64Array(3 * 151),
    air: REST.air, wave: REST.wave, lambda: REST.lambda, phase: 0, lift: REST.lift, gaze: new V3(-1, 0, 0), gazeW: 0,
    stretch: STRETCH, warp: WARP, stance: STANCE, gait: { on: 0, ph: 0, split: GAIT.split, arm: GAIT.arm },
  };
  const frame = {
    n: 150, R: 40, L: 1400, time: 0, dt: 0, speed: 0, reduceMotion, seek: false, scale: 90,
    head: { pos: new V3(), fwd: new V3(), up: new V3(), side: new V3() },
    trail,
    mouth: { open: 0 },
    fx: {},
  };

  // ---------------------------------------------------------------- toạ độ
  let W = 1, H = 1, V = 1, TOP = 0, camDist = 1000;     // TOP: phần canvas nằm trên thanh menu (px); V: đáy phần nhìn thấy khi trang ở đầu
  let k = 90, small = false, lastW = 0, lastH = 0, n = 150, Lb = 1000;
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
  const KHUNG = '[data-dragon-khung]';
  // khung tranh (px trong canvas). Trang không có banner nào thì là tiêu đề
  function khungBox() {
    const el = hero.querySelector(KHUNG) || hero.querySelector('.kl-hero__title');
    return el ? boxOf(el.getBoundingClientRect(), stageRect()) : { l: W * 0.07, r: W * 0.7, t: TOP + 0.06 * H, b: TOP + 0.55 * H };
  }
  // từng dòng chữ / nút trong hero là một vật cản
  function textRects() {
    const sr = stageRect(), out = [];
    const add = (rc) => { if (rc.width > 2 && rc.height > 2) out.push(boxOf(rc, sr)); };
    for (const sel of ['.kl-hero__title', '.kl-hero__lead', '.kl-chooser__q']) {      // đo từng dòng chữ thật, không đo cả khối (khối rộng hết cột)
      const el = hero.querySelector(sel);
      if (!el) continue;
      const rg = document.createRange(); rg.selectNodeContents(el);
      for (const rc of rg.getClientRects()) add(rc);
    }
    hero.querySelectorAll('.kl-hero__actions > *, .kl-chooser li').forEach((el) => add(el.getBoundingClientRect()));
    return out;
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
  // Màn dọc (điện thoại, máy tính bảng dọc) – "HIỆN RA TỪ SƯƠNG": home-tranh.css chừa chỗ trên, dưới khung tranh và hiện ô [data-dragon-perch].
  // Rồng vẫn dáng chữ S đó, cao từ mép trên banner tới hàng nút, đứng SAU khung tranh; làn sương (fx.js) vờn quanh khung.
  // Admin chưa có banner nào thì khung tranh là tiêu đề chữ: rồng chỉ cao tới đoạn dẫn, chữ nằm trên sương (home-tranh.css).
  // Trả về khoảng dành cho rồng, null = màn ngang (rồng đứng bên phải khung). Đo bằng offsetTop vì hàng nút có hoạt ảnh trồi lên lúc mở trang.
  function mistZone() {
    const el = hero.querySelector('[data-dragon-perch]'), nut = hero.querySelector(hero.querySelector(KHUNG) ? '.kl-hero__actions' : '.kl-hero__lead');
    if (!el || !nut || el.offsetHeight < 40) return null;
    let y = 0; for (let p = nut; p && p !== hero; p = p.offsetParent) y += p.offsetTop;
    return { l: 0.02 * W, r: 0.98 * W, t: TOP + MIST.top, b: TOP + y - MIST.bottom };
  }

  // Phần banner nhìn thấy khi trang đang ở đầu (px). Laptop phổ thông: khối chữ cao hơn cửa sổ, banner dài quá đáy màn hình → rồng bay
  // và đậu gọn trong phần nhìn thấy, không để khúc đuôi chữ S nằm dưới mép màn hình. Cửa sổ quá lùn: vẫn giữ tối thiểu 2/3 banner.
  function viewH() {
    const z = mistZone();                                      // màn dọc: ít nhất là trọn dáng đứng
    return clamp(window.innerHeight - stageRect().top - window.scrollY, Math.min(H, z ? z.b + 24 : Math.max(420, 0.66 * H)), H);
  }

  // ---------------------------------------------------------------- đường cong
  // Catmull–Rom hướng tâm (Barry–Goldman) qua pts (đã có điểm ảo ở hai đầu) → dãy điểm dày [x, y, z, …], mỗi đoạn
  // chia theo bước res (cùng đơn vị với pts)
  function catmull(pts, res, marks = null) {
    const out = [];
    for (let i = 1; i < pts.length - 2; i++) {
      if (marks) marks.push(out.length / 3);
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
    if (marks) marks.push(out.length / 3);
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

  // ---------------------------------------------------------------- dáng nghỉ
  // Toạ độ chuẩn (x phải, y lên, z ra người xem), từ chóp đuôi tới đầu; chuẩn hoá để dài đúng 1 chiều dài thân.
  let REST_UNIT = null;   // { pts: V3[] (đơn vị chiều dài thân, đuôi → đầu), rollAt(f) (góc xoay thân, f = 0 đuôi … 1 đầu) }
  function restUnit() {
    if (REST_UNIT) return REST_UNIT;
    const rev = POSE.slice().reverse();              // bảng viết từ đầu xuống đuôi; đường đi thì từ đuôi lên đầu
    const pts = rev.map((a) => new V3(a[0], a[1], a[2])), roll = rev.map((a) => a[3] * Math.PI / 180);
    let rough = 0;
    for (let i = 1; i < pts.length; i++) rough += pts[i].distanceTo(pts[i - 1]);
    const L = polyLength(catmull(withEnds(pts), rough / 600));
    for (const p of pts) p.multiplyScalar(1 / L);
    const marks = [], d = catmull(withEnds(pts), 0.002, marks);
    // góc xoay thân theo chiều dài cung: nội suy trơn qua các mốc
    const arc = [0];
    for (let i = 1; i < marks.length; i++) arc.push(arc[i - 1] + polyLength(d.slice(3 * marks[i - 1], 3 * marks[i] + 3)));
    const tot = arc[arc.length - 1];
    for (let i = 0; i < arc.length; i++) arc[i] /= tot;
    const n2 = arc.length, sl = roll.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n2 - 1, i + 1); return (roll[b] - roll[a]) / Math.max(1e-6, arc[b] - arc[a]); });
    const rollAt = (f) => {
      let i = 0; while (i < n2 - 2 && f > arc[i + 1]) i++;
      const h = arc[i + 1] - arc[i], u = clamp01((f - arc[i]) / h), u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * roll[i] + (u3 - 2 * u2 + u) * h * sl[i] + (3 * u2 - 2 * u3) * roll[i + 1] + (u3 - u2) * h * sl[i + 1];
    };
    REST_UNIT = { pts, rollAt };
    return REST_UNIT;
  }

  // ---------------------------------------------------------------- bảng đường bay (đủ 3 khúc: dáng nghỉ → vòng bay → dáng nghỉ)
  let TP = new Float32Array(6), TD = new Float32Array(6), TN = 2, DS = 2;
  let s0 = 0, s1 = 0, loopLen = 0, T = 6, vCruise = 600;
  const anchor = new V3();
  const restWorld = () => restUnit().pts.map((p) => p.clone().multiplyScalar(Lb).add(anchor));

  // bảng dáng nghỉ (chỉ khúc đuôi → đầu): lấy mẫu đều + hướng lưng. fit() dùng để đo bóng, buildRoute() dùng để nối vào vòng bay
  let RP = new Float32Array(6), RD = new Float32Array(6), RN = 2, RDS = 2, REST_DENSE = null;
  function restTable() {
    REST_DENSE = catmull(withEnds(restWorld()), 3);
    const tb = resample(REST_DENSE, 2);
    RP = tb.P; RN = tb.count; RDS = tb.ds; s0 = tb.len;
    RD = dorsalField(RP, RN, RDS, RN - 1, RN, restUnit().rollAt);
  }
  // Đường bay dùng một nét đơn giản hơn dáng nghỉ: chót đuôi duỗi thẳng (rồng lướt vào chữ S từ bên phải, dọc đáy banner – không phải chui
  // qua cái đuôi đang cuộn) và lưng luôn hướng lên hoặc quay ra người xem. Phần khác nhau do settleTail() bù lúc sắp dừng.
  const TAIL = { cut: 0.112, ease: 0.62 };          // cut: chót đuôi (phần thân) cuộn lên; ease: đoạn đường (× thân) để cuộn / duỗi
  const flyRoll = (f) => (f > 0.375 ? restUnit().rollAt(f) : lerp(0, restUnit().rollAt(0.375), smooth(TAIL.cut, 0.375, f)));
  function straightTail(d) {
    const L = polyLength(d) * TAIL.cut, out = []; let i = 3, s = 0;
    for (; i < d.length && s < L; i += 3) s += Math.hypot(d[i] - d[i - 3], d[i + 1] - d[i - 2], d[i + 2] - d[i - 1]);
    const p = new V3(d[i], d[i + 1], d[i + 2]), t = new V3(d[i + 6], d[i + 7], d[i + 8]).sub(p).normalize();
    for (let q = s; q > 1.5; q -= 3) out.push(p.x - t.x * q, p.y - t.y * q, p.z - t.z * q);
    return out.concat(d.slice(i));
  }
  function buildRoute(z) {
    restTable(); keepRest();
    const restDense = straightTail(REST_DENSE), Lrest = polyLength(restDense), nn = restDense.length;
    // hướng đầu / đuôi của dáng nghỉ
    const headW = new V3(restDense[nn - 3], restDense[nn - 2], restDense[nn - 1]);
    const headT = headW.clone().sub(new V3(restDense[nn - 15], restDense[nn - 14], restDense[nn - 13])).normalize();
    const tailW = new V3(restDense[0], restDense[1], restDense[2]);
    const tailT = new V3(restDense[12], restDense[13], restDense[14]).sub(tailW).normalize();
    const wp = waypoints(headW, tailW, tailT, z);
    const loopDense = catmull(withEnds([headW, ...wp, tailW], headT, tailT), 3);
    loopLen = polyLength(loopDense);
    const all = restDense.concat(loopDense.slice(3), restDense.slice(3));
    const tb = resample(all, 2);
    TP = tb.P; TN = tb.count; DS = tb.ds;
    s0 = Lrest; s1 = Lrest + loopLen + Lrest;
    TD = dorsalField(TP, TN, DS, Math.round(Lrest / DS), Math.round((Lrest + loopLen) / DS), flyRoll, !!z);
    // tốc độ + thời gian bay
    vCruise = z ? clamp(MIST.speed * V, 540, 1100) : clamp(SHOW.speed * W, small ? 480 : SHOW.vMin, SHOW.vMax);
    T = (s1 - s0) / vCruise + (SHOW.accel + SHOW.settle) / 2;
  }

  // Mốc của vòng bay (toạ độ thế giới), từ đầu (lúc nghỉ) tới đuôi (lúc nghỉ). Tính theo màn hình: x, y trong canvas +
  // hệ số phóng m (m < 1: lùi xa sau chữ; m > 1: lại gần người xem).
  function waypoints(headW, tailW, tailT, z) {
    const hs = screenOf(headW), kh = khungBox(), VV = V - TOP, Y = (f) => TOP + f * VV;   // Y: theo phần banner nhìn thấy (dưới thanh menu)
    const R0 = look.info.R_REF * k, out = [];
    const yIn = (y, m) => clamp(y, R0 * m * 1.35 + 6, V - R0 * m * 1.45 - 6);   // thân không chạm mép trên/dưới màn hình
    const add = (xs, ys, m) => out.push(worldAt(xs, yIn(ys, m), m));
    if (z) {                                                     // màn dọc: một vòng gọn quanh khung tranh, lúc nào mình rồng cũng còn trong màn hình
      const top = TOP * 0.6;
      add(0.02 * W, lerp(hs.y, top, 0.5), 0.94);                 // rời chỗ đứng: hất đầu lên, ngoặt vào trong…
      add(0.17 * W, top, 0.9);
      add(0.54 * W, top, 0.89);                                  // …lướt ngang qua thanh menu từ trái sang phải
      add(0.91 * W, top + 0.02 * VV, 0.93);
      add(0.97 * W, Y(0.15), 1.02);                              // mép phải: vòng xuống, lao về phía người xem…
      add(0.8 * W, Y(0.37), 1.15);                                // …lướt trước khung tranh, sát người xem nhất, rồi viết nét chữ S từ chót đuôi
    } else {
      const top = TOP + 0.2 * (kh.t - TOP);                      // lướt ngang qua thanh menu: lưng và sừng chờm lên menu, bụng khuất sau mép trên khung tranh
      add(Math.max(kh.r + 0.012 * W, hs.x - 0.062 * W), hs.y - 0.075 * VV, 0.92);   // cất cánh: vút lên, lùi ra sau khung tranh trước khi qua mép phải của nó
      add(lerp(kh.l, kh.r, 0.68), top, 0.86);
      add(lerp(kh.l, kh.r, 0.24), top, 0.85);
      add(kh.l - 1.25 * R0, lerp(kh.t, kh.b, 0.62), 0.97);       // mép trái: vòng xuống bên ngoài khung, lao ra người xem
      add(0.17 * W, Y(0.75), 1.3);                               // sát người xem nhất: mặt rồng to, nhìn thẳng ra
      add(0.42 * W, Y(0.86), 1.2);                               // lướt sang phải dọc đáy banner, gần và to
      add(0.68 * W, Y(0.85), 1.2);
      add(0.92 * W, Y(0.84), 1.12);                              // góc dưới phải: vòng chữ U trong chiều sâu, quay đầu về bên trái…
    }
    out.push(tailW.clone().addScaledVector(tailT, -Math.max(0.09 * W, 1.6 * R0)));   // …rồi viết nét chữ S từ chót đuôi lên
    // bỏ mốc quá sát mốc kế tiếp trên màn hình (spline sẽ thắt nút, đầu rồng khựng lại)
    const gap = Math.max(60, 0.1 * Math.min(W, 1.6 * VV));
    for (let i = out.length - 2; i >= 0; i--) {
      const a = screenOf(out[i]), b = screenOf(out[i + 1]);
      if (Math.hypot(a.x - b.x, a.y - b.y) < gap) out.splice(i, 1);
    }
    return out;
  }

  // Hướng lưng dọc đường bay: khung truyền song song + kéo nhẹ về đích (lưng lên, hơi quay ra người xem; trong vòng bay
  // nghiêng vào tâm khúc lượn). Hai khúc dáng nghỉ dùng chung một trường → dáng lúc đầu và lúc về giống hệt nhau.
  function dorsalField(P, N, ds, j1, j2, rollAt, doc) {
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
      tgt.set(0, 1, 0.35 + (doc ? 1.5 * Math.max(0, -t.y) : 0));                // màn dọc: đang lao xuống thì lưng quay ra người xem, không phơi bụng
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
    if (rollAt) {
      // dáng nghỉ có bảng xoay thân: lưng = pháp tuyến trong mặt phẳng màn hình, xoay thêm roll về phía người xem (roll < 0: lộ bụng)
      const n0 = new V3(), b0 = new V3();
      for (let j = 0; j <= j1; j++) {
        t.fromArray(Tg, 3 * j);
        n0.set(t.y, -t.x, 0); if (n0.lengthSq() < 1e-6) n0.copy(cur); n0.normalize();
        b0.crossVectors(t, n0);
        const r = rollAt(j / Math.max(1, j1));
        cur.copy(n0).multiplyScalar(Math.cos(r)).addScaledVector(b0, -Math.sin(r)).normalize();
        cur.toArray(D, 3 * j);
      }
    } else {
    target(0, 0); cur.copy(tgt);
    cur.toArray(D, 0);
    for (let j = 1; j <= j1; j++) { cur.copy(step(j, cur, 0, 0.07)); cur.toArray(D, 3 * j); }
    }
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
  function bodyFrom(P0, D0, N0, ds, sHead) {
    const step = Lb / n, P = trail.P, D = trail.D;
    for (let i = 0; i <= n; i++) {
      const f = clamp((sHead - (n - i) * step) / ds, 0, N0 - 1.0001), j = Math.floor(f), u = f - j;
      for (let c = 0; c < 3; c++) {
        const q = 3 * j + c;
        P[3 * i + c] = P0[q] + (P0[q + 3] - P0[q]) * u;
        D[3 * i + c] = D0[q] + (D0[q + 3] - D0[q]) * u;
      }
    }
  }
  const bodyAt = (sHead) => { bodyFrom(TP, TD, TN, DS, sHead); settleTail(sHead); raiseNeck(sHead); };

  // Sắp dừng (và lúc vừa cất cánh): thân sau lăn quanh trục cho lưng – vây quay ra mé ngoài khúc cuộn, chót đuôi hất lên như ngọn lửa.
  const qa = new THREE.Quaternion(), tA = new V3(), tB = new V3(), tD = new V3(), tP = new V3();
  function settleTail(sHead) {
    const w = 1 - smooth(0, TAIL.ease, Math.min(Math.abs(sHead - s0), Math.abs(s1 - sHead)) / Lb);
    if (w <= 0) return;
    const P = trail.P, D = trail.D, step = Lb / n, c = Math.ceil(n * TAIL.cut) + 1, m = Math.ceil(n * 0.375), rest = restUnit().rollAt;
    let ax = P[3 * c], ay = P[3 * c + 1], az = P[3 * c + 2];
    tP.set(ax, ay, az);
    for (let i = m; i >= 0; i--) {
      tD.fromArray(D, 3 * i);
      if (i < c) {                                            // chót đuôi: đổi hướng từng đốt từ nét thẳng sang nét cuộn, lưng xoay theo
        tA.set(ax - P[3 * i], ay - P[3 * i + 1], az - P[3 * i + 2]).normalize();
        ax = P[3 * i]; ay = P[3 * i + 1]; az = P[3 * i + 2];
        tB.set(NP[3 * i + 3] - NP[3 * i], NP[3 * i + 4] - NP[3 * i + 1], NP[3 * i + 5] - NP[3 * i + 2]).normalize().lerp(tA, 1 - w).normalize();
        tP.addScaledVector(tB, -step).toArray(P, 3 * i);
        tD.applyQuaternion(qa.setFromUnitVectors(tA, tB));
      } else tB.set(P[3 * i + 3] - P[3 * i - 3], P[3 * i + 4] - P[3 * i - 2], P[3 * i + 5] - P[3 * i - 1]).normalize();
      tD.applyQuaternion(qa.setFromAxisAngle(tB, (flyRoll(i / n) - rest(i / n)) * w));
      tA.fromArray(ND, 3 * i); tD.lerp(tA, Math.pow(w, 6));   // tới nơi thì đúng y dáng nghỉ
      tD.addScaledVector(tB, -tD.dot(tB)).normalize().toArray(D, 3 * i);
    }
  }

  // Đoạn đáp: ngực và thân viết ĐÚNG nét chữ S; cổ + đầu rời nét, vươn lên theo dáng nghỉ như hổ mang ngẩng cổ. Không có bước này
  // thì ở nét chéo (đi lên và sang phải) đầu rồng bị lật ngửa, chỉ thấy cằm và gáy.
  // neck: phần thân tính từ đầu; from…to: vị trí ngực trên nét S (0 chót đuôi … 1 đầu) khi bắt đầu / xong việc ngẩng;
  // up: lúc đang trườn cổ vươn thẳng đứng thêm bao nhiêu, nhả dần khi ngực lên tới khúc lượn trên.
  const RISE = { neck: 0.3, from: -0.16, to: 0.12, up: 0.7 };
  let NP = new Float64Array(3), ND = new Float64Array(3);          // các đốt ở dáng nghỉ (để lấy hướng cổ)
  const rA = new V3(), rB = new V3(), rD = new V3(), rP = new V3();
  function keepRest() {
    bodyFrom(RP, RD, RN, RDS, s0);
    NP = Float64Array.from(trail.P); ND = Float64Array.from(trail.D);
  }
  function raiseNeck(sHead) {
    if (NP.length !== trail.P.length) return;
    const fc = (sHead - s0 - loopLen) / Lb - RISE.neck, end = 1 - RISE.neck;
    const w = smooth(RISE.from, RISE.to, fc);
    if (w <= 0 || fc >= end - 1e-5) return;
    const up = RISE.up * (1 - smooth(0.32, end, fc));
    const P = trail.P, D = trail.D, step = Lb / n, c = Math.round(n * (1 - RISE.neck));
    rP.fromArray(P, 3 * c);
    let ax = P[3 * c], ay = P[3 * c + 1], az = P[3 * c + 2];
    for (let i = c + 1; i <= n; i++) {
      const g = w * smooth(0, 0.62, (i - c) / (n - c));
      rA.set(P[3 * i] - ax, P[3 * i + 1] - ay, P[3 * i + 2] - az).normalize();
      ax = P[3 * i]; ay = P[3 * i + 1]; az = P[3 * i + 2];
      rB.set(NP[3 * i] - NP[3 * i - 3], NP[3 * i + 1] - NP[3 * i - 2], NP[3 * i + 2] - NP[3 * i - 1]).normalize();
      rB.y += up; rB.normalize();
      rA.lerp(rB, g).normalize();
      rP.addScaledVector(rA, step).toArray(P, 3 * i);
      rD.set(lerp(D[3 * i], ND[3 * i], g), lerp(D[3 * i + 1], ND[3 * i + 1], g), lerp(D[3 * i + 2], ND[3 * i + 2], g));
      rD.addScaledVector(rA, -rD.dot(rA)).normalize().toArray(D, 3 * i);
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
    small = isSmall(); TOP = clamp(boxOf(hero.getBoundingClientRect(), stageRect()).t, 0, 200); V = viewH();
    const seg = small ? 90 : 150;
    sharpness();
    fx.size(W, H);
    camera.aspect = W / H;
    camDist = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, camDist); camera.near = camDist * 0.1; camera.far = camDist * 4;
    camera.updateProjectionMatrix();
    look.build({ R: 40, L: 1400, SEG: seg, width: W, height: H });
    frame.n = n = seg;
    if (trail.P.length !== 3 * (n + 1)) { trail.P = new Float64Array(3 * (n + 1)); trail.D = new Float64Array(3 * (n + 1)); }
    if (!ready) return;
    const z = mistZone();
    misty = !!z; SHOW.pre = z ? MIST.pre : PRE;
    fit(z);
    buildRoute(z);
    datTamChe(z);
    const kh = z && khungBox();
    fx.setMist(z && kh, z && 0.115 * W, z && camDist - MIST.z * 0.115 * W);
  }

  // tấm che đúng cỡ và góc bo của khung tranh, đặt ở độ sâu mà lúc nghỉ rồng (màn ngang) nằm trọn phía trước, (màn dọc) nằm trọn phía sau
  function datTamChe(z) {
    const el = hero.querySelector(KHUNG); tamChe.visible = !!el; if (!el) return;
    const kh = khungBox(), zt = z ? MIST.z * 0.115 * W + 4 : TAM * (V - TOP), m = mOf(zt), r = Math.max(0, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0), sh = new THREE.Shape();
    const X = (x) => (x - W / 2) / m, Yw = (y) => (H / 2 - y) / m, q = Math.PI / 2, a = (x, y, t) => sh.absarc(X(x), Yw(y), r / m, t, t + q, false);
    a(kh.r - r, kh.t + r, 0); a(kh.l + r, kh.t + r, q); a(kh.l + r, kh.b - r, 2 * q); a(kh.r - r, kh.b - r, 3 * q); sh.closePath();
    tamChe.geometry.dispose(); tamChe.geometry = new THREE.ShapeGeometry(sh, 8); tamChe.position.set(0, 0, zt);
  }

  // độ nét khung vẽ: theo màn hình, tối đa 1,75 điểm ảnh/px (điện thoại 1,5). Máy vẽ không kịp (quality < 1, xem loop) thì GIỮ NGUYÊN cỡ
  // canvas, chỉ vẽ vào góc dưới bên trái rồi phóng canvas lên bằng CSS. Đổi cỡ canvas giữa màn diễn bắt trình duyệt cấp lại vùng nhớ
  // (khựng đúng lúc máy đang đuối), và có bản WebKit không hiện lại canvas đã đổi cỡ: rồng biến mất. Chỉ đổi cỡ khi banner đổi cỡ.
  let ratio = 0, sizeW = 0, sizeH = 0, drawn = 1;      // drawn: phần canvas đang được vẽ (1 = cả canvas)
  function sharpness() {
    const most = Math.max(0.75, Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
    if (most !== ratio || W !== sizeW || H !== sizeH) { ratio = most; sizeW = W; sizeH = H; renderer.setPixelRatio(most); renderer.setSize(W, H, false); }
    drawn = Math.max(0.75 / most, quality);
    const edge = drawn < 1 ? 1 : 0;                    // vẽ dư 1 px để mép phải, mép trên không lẫn phần canvas trống khi phóng
    renderer.setViewport(0, 0, W * drawn + edge, H * drawn + edge);
    canvas.style.transform = drawn < 1 ? `scale(${(1 / drawn).toFixed(5)})` : '';
    frame.dots = most * drawn;
  }

  let fitTrace = [];
  let force = null;      // gỡ lỗi: { k, x, y } – ép cỡ và chỗ đặt đầu (px trong canvas)
  // Cỡ + chỗ đứng: lớn nhất có thể mà BÓNG RỒNG THẬT (đo từ lưới 3D: sừng, râu, móng, chân, vây đuôi) không đè lên dòng chữ nào,
  // không chạm cụm nút hỗ trợ, nằm trọn trong banner. Màn dọc: lớn nhất vừa khoảng từ mép trên banner tới đoạn dẫn.
  // Mỗi vòng: dựng dáng nghỉ → đo bóng theo từng dải ngang 8 px → tìm hệ số phóng lớn nhất còn đặt vừa → dời; lặp tới khi ổn định
  // (phối cảnh làm bóng đổi nhẹ theo chỗ đứng nên cần 2–3 vòng).
  function fit(z) {
    if (force) { k = force.k; Lb = look.info.S_RUN * k * STRETCH; anchor.set(force.x - W / 2, H / 2 - force.y, 0); return; }
    const kMin = small ? 18 : Math.min(K_MIN, (V - TOP) * 0.045), G = GAP;       // điện thoại nằm ngang: cho nhỏ thêm để lọt giữa chữ và nút nổi
    const VV = V - TOP, hb = boxOf(hero.getBoundingClientRect(), stageRect()), zone = z || { l: W * 0.3, r: Math.min(hb.r, W - 20), t: TOP + Math.max(14, VV * G.top), b: V - Math.max(8, VV * G.bottom) };
    const obs = [];
    if (!z) {
      const gx = Math.max(18, W * G.text);
      for (const q of textRects()) obs.push({ l: q.l - gx, r: q.r + gx, t: q.t - 6, b: q.b + 6, side: -1 });
      const kh = khungBox(), chom = hero.querySelector(KHUNG) ? W * G.khung : gx;
      obs.push({ l: kh.l, r: kh.r + chom, t: kh.t - 4, b: kh.b + 4, side: -1 });
      for (const q of avoidRects()) obs.push({ l: q.l - G.dock, r: q.r + G.dock, t: q.t - G.dock, b: q.b + G.dock, side: 1 });
    }
    k = clamp(z ? (z.b - TOP) * 0.074 : VV * 0.085, kMin, K_MAX); Lb = look.info.S_RUN * k * STRETCH;
    anchor.set(z ? -k : W * 0.22, H / 2 - TOP - (z ? 0.13 : 0.2) * VV, 0);
    if (DEBUG) fitTrace = [];
    for (let pass = 0; pass < 5; pass++) {
      const S = silhouette(), ax = S.ax, ay = S.ay;
      // đặt bóng đã phóng s lần vào vùng cho phép; trả về độ dời (px) hoặc null nếu không vừa
      const place = (s) => {
        const top = (S.t - ay) * s, h = (S.b - S.t) * s, zh = zone.b - zone.t;
        if (h > zh + 0.5) return null;
        // chỗ đứng theo chiều dọc: gần giữa vùng trống; đuôi vướng nút nổi hay hàng nút ở đáy thì nhích dần lên, còn hơn phải thu nhỏ
        for (const v of z ? [0.5] : [0.45, 0.3, 0.15, 0]) {
          const y0 = zone.t + (zh - h) * v - top;                            // y của tâm đầu
          let lo = zone.l - (S.l - ax) * s, hi = zone.r - (S.r - ax) * s;    // khoảng x cho phép của tâm đầu
          for (const row of S.rows) {
            const a = y0 + (row.y - ay) * s, b = a + S.band * s;
            for (const q of obs) {
              if (b < q.t || a > q.b) continue;
              if (q.side < 0) lo = Math.max(lo, q.r - (row.l - ax) * s); else hi = Math.min(hi, q.l - (row.r - ax) * s);
            }
          }
          if (lo <= hi) return { x: lerp(lo, hi, z ? 0.5 : G.side), y: y0, lo, hi };
        }
        return null;
      };
      let a = kMin / k, b = K_MAX / k, best = place(a);
      if (!best) best = { x: W - (S.r - ax) * a - 8, y: zone.t - (S.t - ay) * a, lo: 0, hi: 0 };   // quá chật: nhỏ nhất, sát mép phải
      else for (let i = 0; i < 18; i++) { const c = (a + b) / 2, q = place(c); if (q) { a = c; best = q; } else b = c; }
      k *= a; Lb = look.info.S_RUN * k * STRETCH;
      const dx = best.x - ax, dy = best.y - ay;
      anchor.x += dx; anchor.y -= dy;
      if (DEBUG) fitTrace.push({ k: +k.toFixed(1), s: +a.toFixed(3), dx: Math.round(dx), dy: Math.round(dy), room: Math.round(best.hi - best.lo) });
      if (Math.abs(a - 1) < 0.008 && Math.abs(dx) < 2 && Math.abs(dy) < 2) break;
    }
  }
  // bóng rồng ở dáng nghỉ (px trong canvas): hộp bao + mép trái/phải theo từng dải ngang; ax, ay = tâm đầu trên màn hình
  function silhouette() {
    const band = 8, L = new Map(), S = { band, l: Infinity, r: -Infinity, t: Infinity, b: -Infinity, rows: [] };
    restTable();
    bodyFrom(RP, RD, RN, RDS, s0);
    Object.assign(trail, { air: REST.air, wave: 0, lambda: REST.lambda, phase: 0, lift: REST.lift });
    faceTo(1, 0);
    Object.assign(frame, { scale: k, dt: 0, seek: true, time: 0 });
    look.pose(frame);
    look.bounds(B3, small ? 11 : 7, (v) => {
      toScreen(v);
      if (v.x < S.l) S.l = v.x; if (v.x > S.r) S.r = v.x; if (v.y < S.t) S.t = v.y; if (v.y > S.b) S.b = v.y;
      const i = Math.floor(v.y / band), q = L.get(i);
      if (!q) L.set(i, { y: i * band, l: v.x, r: v.x }); else { if (v.x < q.l) q.l = v.x; if (v.x > q.r) q.r = v.x; }
      return v;
    });
    S.rows = [...L.values()];
    const o = screenOf(H3.copy(anchor)); S.ax = o.x; S.ay = o.y;
    return S;
  }

  // ---------------------------------------------------------------- dòng thời gian
  let clock = 0, lastNow = performance.now(), running = !document.hidden, paused = false;
  let gio = null;           // gió quét dọc thanh menu của lần bay này (gioMenu)
  let showAt = -1;          // đồng hồ lúc bắt đầu màn diễn; -1 = chưa
  let coolUntil = 0;
  const landAt = () => SHOW.pre + T;               // giây (kể từ lúc bắt đầu màn diễn) đầu rồng dừng đúng chỗ nghỉ

  function timeline() {
    if (showAt >= 0 && api.phase === 'flight' && clock - showAt >= landAt() + 0.1) say('idle');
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

  // hướng mặt = hai lớp chồng lên hướng đường bay: mặt lúc nghỉ (rest 0 đang bay … 1 đứng yên) → nhìn theo con trỏ (look).
  // Trộn theo lớp nên chuyển từ lớp này sang lớp kia không giật.
  const faceDir = new V3();
  function faceTo(rest, look) {
    const g = trail.gaze.set(0, 0, 0); let w = 0;
    const over = (dir, a) => { if (a > 1e-4) { g.multiplyScalar(1 - a).addScaledVector(dir, a); w += (1 - w) * a; } };
    if (REST.gaze) over(faceDir.fromArray(REST.gaze).normalize(), REST.gazeW * rest);
    over(lookDir, look);
    if (w > 0) g.multiplyScalar(1 / w);
    trail.gazeW = w;
    trail.neck = lerp(NECK, REST.neck, rest * (1 - look));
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
    // đạp mạnh lúc cất cánh và khi hông đang bốc lên, nhẹ dần khi lao xuống
    const hip = Math.round(n * (1 - GAIT.hip)), climb = (trail.P[3 * hip + 10] - trail.P[3 * hip - 8]) / (6 * Lb / n);
    trail.gait.ph = GAIT.from + GAIT.hz * (t > 0 ? flyInt(t) : 0);
    trail.gait.on = lerp(GAIT.glide, GAIT.push, Math.max(smooth(-0.4, 0.4, climb), 1 - smooth(0.6, 1.5, t)));
    // lấy đà: đầu ngẩng thêm, thân gợn
    const wind = s > 0 && t < 0.3 ? smooth(SHOW.pre - SHOW.windup, SHOW.pre, s) * (1 - smooth(0, 0.3, t)) : 0;
    updateLook(dt, !flying);
    trail.lift = REST.lift * (1 - fly) + 0.16 * wind;
    trail.wave += 0.1 * wind;
    faceTo(1 - fly, flying ? 0 : lookW);
    // lướt sát thanh menu: miệng gầm nhẹ đẩy luồng gió đi trước, bờm và râu bạt mạnh về sau
    frame.mouth.open = flying && gio ? 0.6 * smooth(gio.tu - 0.05, gio.tu + 0.4, t) * (1 - smooth(gio.den - 0.4, gio.den + 0.02, t)) : 0;      // ngậm lại trước khi quay mặt ra phía người xem
    frame.fx.wind = flying && gio ? 0.8 * smooth(gio.tu + 0.1, gio.tu + 0.7, t) * (1 - smooth(gio.den, gio.den + 0.8, t)) : 0;
    if (gio && !gio.bao && t >= gio.khung) { gio.bao = true; document.dispatchEvent(new CustomEvent('kl:gio', { detail: { huong: gio.huong } })); }
    Object.assign(frame, { time: clock, dt, seek: !live, speed: trail.air, scale: k });
    look.pose(frame);
    men.step(t);
    if (misty) fx.stepMist(clock, reduceMotion ? 0 : 1 - smooth(0, MIST.pre - 0.36, clock - shownAt));      // sương mở màn phải tan hết trước khi mảnh men phủ lên thanh menu
  }

  const draw = () => { renderer.render(scene, camera); men.daVe(); };
  let slowMs = 16, quality = 1;
  // Màn diễn đi theo giờ thật: máy vẽ chậm thì thấy ít khung hình hơn, rồng vẫn đáp đúng lúc, khách không phải đợi lâu thêm. Riêng một khung kẹt
  // lẻ loi (dịch shader, dọn bộ nhớ) chỉ tính 50 ms để rồng đi tiếp từ chỗ cũ, không nhảy cóc. nhip: độ dài khung hình gần đây (giây)
  let nhip = 1 / 60;
  const STIR = 8;                                    // khớp đi nhanh hơn chừng này (px/giây) thì lúc nghỉ vẽ 30 lần/giây thay vì 15

  // ---------------------------------------------------------------- vòng vẽ
  let inView = true, idleAcc = 0, movedAt = -9, stir = 0;     // movedAt: lần cuối con trỏ di chuyển (giây, theo clock)
  const jointAt = [];
  function jointSpeed(dt) {                         // khớp xương đang đi nhanh nhất (px/giây) so với lần vẽ trước
    let far = 0;
    look.mesh.skeleton.bones.forEach((b, i) => {
      const e = b.matrixWorld.elements, q = jointAt[i] || (jointAt[i] = [e[12], e[13]]);
      far = Math.max(far, Math.hypot(e[12] - q[0], e[13] - q[1])); q[0] = e[12]; q[1] = e[13];
    });
    return dt > 0 ? far / dt : 0;
  }
  function loop(now) {
    if (dead) return;
    requestAnimationFrame(loop);
    const qua = Math.max(0, (now - lastNow) / 1000), dt = Math.min(qua, Math.max(0.05, 1.5 * nhip)); lastNow = now;
    nhip += (Math.min(0.25, qua) - nhip) * 0.2;
    if (!running || paused) return;
    clock += dt;
    timeline();
    if (!shown || !inView) return;
    if (dt > 0) slowMs += (Math.min(100, dt * 1000) - slowMs) * 0.02;                          // nhịp khung hình trung bình
    if (slowMs > (quality > 0.9 ? 28 : 38) && quality > 0.65 && api.phase === 'flight') {   // vẽ không kịp: rồng bớt nét một nấc, hai nấc
      quality = quality > 0.9 ? 0.78 : 0.62; slowMs = 20; sharpness();
    }
    // Mỗi khung rồng tốn ~16 ms trên card Intel tích hợp, mà lúc nghỉ thân chỉ nhích 5–8 px/giây. Vẽ 15 lần/giây là mỗi bước nửa px; lúc đổi
    // chân, dồn trọng tâm (tới 15 px/giây) và trên điện thoại thì 30. Máy mát, cuộn trang mượt. Chung nhịp với hoạt ảnh trang trí (kimLongBeat
    // trong kimlong.js). Con trỏ đang rê thì vẽ đủ khung để đầu rồng nhìn theo êm
    const calm = (showAt < 0 || api.phase === 'idle' || api.phase === 'waiting') && (small || clock - movedAt > 1.5);
    idleAcc += dt;
    if (calm && (!(window.kimLongBeat ? window.kimLongBeat(now) : idleAcc >= 1 / 32) || (!small && stir < STIR && idleAcc < 1 / 20))) return;
    update(idleAcc, true);
    if (calm) stir = jointSpeed(idleAcc);
    idleAcc = 0;
    draw();
  }

  // ---------------------------------------------------------------- khởi động
  let pageReady = false, heroSeen = false;
  function onModel() {
    ready = true;
    layout();
    update(0, false);
    look.warm(camera).catch(() => null).then(() => {
      if (dead) return;
      update(0, false);
      men.mesh.visible = true; draw(); men.mesh.visible = false;      // vẽ lót một khung (cả mảnh men, chưa có hình) → lúc bay không giật
      stage.classList.add('is-on');
      shown = true; shownAt = clock;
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
    say('flight', { duration: Math.round(landAt() * 1000), men: dungMen(true) });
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
    if (ready) { layout(); if (reduceMotion && shown) { update(0, false); draw(); } }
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

  // ---------------------------------------------------------------- miệng rồng, gió cho lớp men của thanh menu, bấm vào rồng
  const MV = new V3();
  api.mouth = () => {
    if (dead || !shown || !look.mouth(MV)) return null;
    const m = mOf(MV.z), sr = stageRect();
    const x = sr.left + W / 2 + MV.x * m, y = sr.top + H / 2 - MV.y * m, f = frame.head.fwd;
    return { x, y, visible: inView && y > -40 && y < window.innerHeight + 40, dirX: f.x, dirY: -f.y };
  };
  // vệt đầu rồng trong canvas [[giây kể từ lúc cất cánh, x, y, m], …], mỗi dt giây một điểm
  function vetDau(dt, den) {
    const out = [];
    for (let t = 0; t <= den; t += dt) {
      const f = clamp(headS(t) / DS, 0, TN - 1.0001), j = Math.floor(f), u = f - j;
      const o = screenOf(H3.set(lerp(TP[3 * j], TP[3 * j + 3], u), lerp(TP[3 * j + 1], TP[3 * j + 4], u), lerp(TP[3 * j + 2], TP[3 * j + 5], u)));
      out.push([t, o.x, o.y, o.m]);
    }
    return out;
  }
  // Gió rồng quét dọc thanh menu: đoạn bay sát thanh menu mà đi ngang xa nhất. Trả về { huong: −1 sang trái / 1 sang phải, tu, den: giây đầu và
  // cuối, khung: giây gió tới khung tranh, tai(x): giây gió tới hoành độ x }. Phía sau chỗ đoạn đó bắt đầu thì gió toả ngược lại (cất cánh quạt một luồng), phía trước chỗ kết thúc thì gió đi tiếp theo đà.
  function gioMenu() {
    const v = vetDau(0.02, T * 0.7), sat = TOP + 0.17 * (V - TOP); let a = 0, b = 1, xa = 0;
    for (let i = 0; i < v.length; i++) {
      if (v[i][2] > sat) continue; let j = i; while (j + 1 < v.length && v[j + 1][2] <= sat) j++;
      const h = v[j][1] < v[i][1] ? -1 : 1; let g = i; for (let q = i; q <= j; q++) if ((v[q][1] - v[g][1]) * h < 0) g = q;   // chỗ ngoặt: từ đó mới tính là lướt
      const d = Math.abs(v[j][1] - v[g][1]); if (d > xa) { xa = d; a = g; b = j; } i = j;
    }
    const huong = v[b][1] < v[a][1] ? -1 : 1, c = Math.max(a, b - 8), da = Math.max(500, Math.abs(v[b][1] - v[c][1]) / Math.max(0.02, v[b][0] - v[c][0]));
    const tai = (x) => {
      const q = (x - v[a][1]) * huong; if (q <= 0) return v[a][0] + 0.03 - q / 1700;
      for (let i = a + 1; i <= b; i++) { const p = (v[i][1] - x) * huong; if (p >= 0) { const w = (v[i][1] - v[i - 1][1]) * huong; return v[i][0] - 0.02 * (w > 0 ? p / w : 0); } }
      return v[b][0] + (x - v[b][1]) * huong / da;
    };
    const kh = khungBox(); return { huong, tai, tu: v[a][0], den: v[b][0], khung: tai(huong < 0 ? kh.r : kh.l) };
  }
  // Dựng lớp men sắp vỡ. vo = false (rồng bay thêm vòng, menu đã xanh): chỉ có vệt gió và bụi vàng. Trả về true nếu lần này có mảnh vỡ
  function dungMen(vo) {
    const M = window.kimLongMen, h = document.querySelector('[data-kl-header]'); gio = ready ? gioMenu() : null; if (!h || !gio || window.scrollY > 2) return false;
    const tam = vo && M ? M.san() : null; if (vo && !tam) return false;
    try {
      men.build(Object.assign({ tam, res: [W, H], cam: camDist, co: clamp(W / 1477, 0.62, 1.15), cao: h.offsetHeight, y: boxOf(h.getBoundingClientRect(), stageRect()).t, che: vo ? M.che : null, sang: vo ? M.sang : null, xong: vo ? M.xong : null, huong: gio.huong, tai: gio.tai }));
      return vo;
    } catch (e) { console.warn('[Kim Long] Không dựng được lớp men:', e); men.clear(); return false; }
  }
  api.replay = () => {
    if (reduceMotion || dead || !shown || showAt < 0 || clock < coolUntil || clock - showAt < landAt() + 0.2) return false;    // chưa diễn, hoặc còn đang bay
    showAt = clock; coolUntil = clock + landAt() + 0.6; dungMen(false);
    say('flight', { duration: Math.round(landAt() * 1000), replay: true });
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
    const sr = stageRect();
    pointer = { x: e.clientX - sr.left, y: e.clientY - sr.top }; movedAt = clock;
    if (shown && !reduceMotion && e.target && hero.contains(e.target)) {
      hero.style.cursor = !isUI(e.target) && nearDragon(pointer.x, pointer.y) ? 'pointer' : '';
    }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer = null; });
  hero.addEventListener('click', (e) => {
    if (isUI(e.target)) return;
    const sr = stageRect();
    if (nearDragon(e.clientX - sr.left, e.clientY - sr.top)) api.replay();
  });

  // ---------------------------------------------------------------- đổi kích thước: dựng lại theo khung hero mới (hoặc phần nhìn thấy mới)
  let rt = 0;
  const refit = () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 60 && (misty || Math.abs(viewH() - V) < 40)) return;   // thanh địa chỉ điện thoại ẩn/hiện: bỏ qua
      layout();
      if (ready && shown && (reduceMotion || paused || !running)) { update(0, false); draw(); }
    }, 140);
  };
  new ResizeObserver(refit).observe(stage);
  window.addEventListener('resize', refit, { passive: true });

  if (DEBUG) {
    window.__klDbg = {
      frame, trail, look, scene, camera, renderer, SHOW, REST, FLY, RISE, GAP, fx, men, gioMenu, tamChe, get slowMs() { return slowMs; }, set slowMs(v) { slowMs = v; }, get quality() { return quality; },
      get clock() { return clock; }, get showAt() { return showAt; }, get fitTrace() { return fitTrace; },
      info: () => ({ W, H, V, TOP, k, Lb, camDist, small, zone: mistZone(), khung: khungBox(), R0: look.info.R_REF * k, T, s0, s1, loopLen, vCruise, land: landAt(), anchor: anchor.toArray().map((v) => Math.round(v)) }),
      // sec: giây kể từ lúc bắt đầu màn diễn (đã gồm SHOW.pre); dừng đồng hồ, vẽ đúng khung đó
      seek(sec) {
        paused = true;
        if (showAt < 0) showAt = clock;
        clock = showAt + sec;
        update(0, false);
        draw();
        return { t: sec - SHOW.pre, s: headS(sec - SHOW.pre) };
      },
      play() { paused = false; lastNow = performance.now(); },
      pause() { paused = true; },
      relayout() { REST_UNIT = null; layout(); update(0, false); draw(); return this.info(); }, MIST,
      // chỉnh dáng nghỉ trực tiếp: setRest([[x, y, z, xoay], …]); giữ khung đang xem
      setRest(v) { POSE = v; REST_UNIT = null; layout(); this.seek(clock - showAt); return this.info(); },
      get POSE() { return POSE; }, STANCE, setLong(o) { setLong(Object.assign({}, LONG, o)); trail.stretch = STRETCH; trail.warp = WARP; return STRETCH; }, set force(v) { force = v; }, get force() { return force; },
      restPts: () => restUnit().pts.map((p) => p.toArray().map((v) => +v.toFixed(3))),
      render: () => renderer.render(scene, camera),
      begin() { heroSeen = true; pageReady = true; tryBegin(); },
      // diễn lại từ đầu (thời gian thật)
      restart() { showAt = clock; paused = false; lastNow = performance.now(); say('flight', { duration: Math.round(landAt() * 1000) }); },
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
