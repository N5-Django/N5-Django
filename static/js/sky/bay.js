/**
 * Kim Long – tầng 10.000 m: máy bay Bảo Long bay ngang qua biển mây, lượn một vòng quanh tiêu đề "Che chở điều bạn quý." rồi bay đi (vòng 10).
 *
 * Đường bay là một đường cong 3D thật quanh tiêu đề: nửa vòng xa khuất SAU chữ, nửa vòng gần lướt TRƯỚC chữ (canvas đổi z-index lúc máy bay đã
 * ra khỏi hai đầu tiêu đề); thân nghiêng theo lực ly tâm. Lúc lướt trước chữ thì giảm tốc và giữ thân gần thăng bằng để khách kịp đọc chữ BAO LONG
 * trên thân, qua khỏi tiêu đề mới tăng tốc bay đi. Canvas chỉ to bằng chiếc máy bay và chạy theo nó nên rất nhẹ; vệt khói trắng vẽ ở canvas
 * bầu trời (sky.js). Máy bay lướt trước mặt thì chữ và hai tấm vé chao nhẹ theo luồng gió.
 * Bay một lần mỗi khi khách tới tầng này (cách nhau ít nhất 14 giây). Giảm chuyển động: đứng yên một chiếc ở xa. Không có WebGL: bỏ qua.
 */
import * as THREE from 'three';
import { buildPlane, skyLight } from 'kimlong/may-bay';

const sec = document.querySelector('.kl-care'), title = sec && sec.querySelector('.kl-care__title');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, DBG = /[?&]kl-debug\b/.test(location.search);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
if (sec && title) start().catch((e) => console.warn('Máy bay: bỏ qua', e));

async function start() {
  await new Promise((ok) => { idle(ok); addEventListener('scroll', ok, { once: true, passive: true }); if (scrollY > 40) ok(); });      // khách lướt xuống sớm thì dựng ngay
  const cv = document.createElement('canvas'); cv.className = 'kl-maybay'; cv.setAttribute('aria-hidden', 'true');
  const S = Math.min(innerWidth, screen.width) < 760 ? 512 : 704; let rd;
  // chia việc dựng thành nhiều bước ngắn; mỗi bước chờ lúc trang rảnh và khách không lướt nhanh (lướt mãi không dừng thì chờ tối đa 4 giây)
  let y0 = scrollY, t0 = performance.now(), nhanh = y0 > 4 ? t0 : -1e9; const han = t0 + 4000, doc = () => { const n = performance.now(); if (Math.abs(scrollY - y0) > .3 * Math.max(8, n - t0)) nhanh = n; y0 = scrollY; t0 = n; }; addEventListener('scroll', doc, { passive: true });
  const nghi = async () => { while (performance.now() - nhanh < 170 && performance.now() < han) await new Promise((r) => setTimeout(r, 60)); await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 140 }) : setTimeout(r, 24))); };
  await nghi();
  const gl = cv.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, powerPreference: 'default' }); if (!gl) return; await nghi();
  for (const x of ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'EXT_texture_filter_anisotropic', 'KHR_parallel_shader_compile']) { gl.getExtension(x); await nghi(); }
  try { rd = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: true, alpha: true }); } catch (e) { return; }
  rd.setPixelRatio(1); rd.setSize(S, S, false); rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = 1.06; cv.style.width = cv.style.height = S + 'px';
  const scene = new THREE.Scene(), tilt = new THREE.Group(), holder = new THREE.Group(), cam = new THREE.PerspectiveCamera(40, 1, 10, 9000); scene.add(tilt); tilt.add(holder);
  const kho = document.querySelector('[data-kl-sky]').dataset; await nghi(); await skyLight(scene, kho.src + 'anh-troi.webp' + (kho.v ? '?v=' + kho.v : '')); await nghi();
  const plane = await buildPlane(sec.dataset.logo, { nghi }); holder.add(plane.obj); sec.append(cv);
  // tách từng chữ của tiêu đề để gió lướt tới đâu chữ chao tới đó (chữ vẫn là chữ thường, đọc và bôi đen được)
  [].slice.call(title.childNodes).forEach((n) => { if (n.nodeType !== 3 || !n.data.trim()) return; const f = document.createDocumentFragment(); n.data.split(/(\s+)/).forEach((w) => { if (!w.trim()) { f.append(w); return; } const s = document.createElement('span'); s.className = 'kl-tu'; s.textContent = w; f.append(s); }); n.replaceWith(f); });

  /* ---------------------------------------------------------------- đường bay
     Gốc = giữa tiêu đề, 1 đơn vị = 1 px ở mặt phẳng tiêu đề; x phải, y lên, z về phía người xem. */
  const CHAM = .031;                                               // tốc độ lúc lướt trước mặt tiêu đề (bằng khoảng một phần ba lúc bay thường)
  const easeU = (t) => { const g = G.gio; if (t <= 0) return 0; if (t >= g[480]) return 1; let a = 0, b = 480; while (b - a > 1) { const m = (a + b) >> 1; if (g[m] <= t) a = m; else b = m; } return (a + (t - g[a]) / (g[b] - g[a])) / 480; };      // giờ bay → đã đi được bao nhiêu phần đường
  const thoi = (u) => { const x = clamp(u, 0, 1) * 480, i = Math.min(479, Math.floor(x)); return lerp(G.gio[i], G.gio[i + 1], x - i); };      // ngược lại
  let G = null, SEC = 12;                                          // SEC: thời gian trọn đường bay (giây), layout() tính lại theo nhịp bay
  function layout() {
    const W = document.documentElement.clientWidth, H = innerHeight, r = title.getBoundingClientRect(), s = sec.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(title); const t = rg.getBoundingClientRect();
    const len = clamp(W * .20, 165, 450), rx = t.width / 2 + len * .34, rz = rx * (W < 760 ? .95 : .82), D = Math.max(rx * 2.35, 760), up = Math.min(H * .30, 300);
    const P = [[-2.25, .92, .30], [-1.25, .94, .74], [-.25, .86, .80], [.62, .64, .60], [1.10, .34, -.02], [.62, .14, -.80], [-.10, .06, -1.0], [-.78, .02, -.72], [-1.08, .03, 0], [-.70, .115, .74], [0, .18, .98], [.72, .235, .74], [1.08, .36, -.02], [.92, .66, -1.0], [.35, 1.25, -2.4], [-.45, 2.1, -4.6], [-1.3, 3.1, -7.6]];
    const c = new THREE.CatmullRomCurve3(P.map(([x, y, z]) => new THREE.Vector3(x * rx, y * up, z * rz)), false, 'centripetal'); c.arcLengthDivisions = 400;
    const d = sec.querySelector('.kl-care__lead').getBoundingClientRect();
    G = { W, H, D, len, c, L: c.getLength(), ox: t.left + t.width / 2 - s.left, oy: t.top + t.height / 2 - s.top, k: len / plane.length, rx, rz, tw: t.width, doan: [d.left - s.left, d.top - s.top, d.right - s.left, d.bottom - s.top] };
    // nhịp bay: tốc độ (phần đường mỗi giây) tại từng chỗ, rồi cộng dồn thành bảng giờ. Mốc = thứ tự điểm trong P: 8 là đầu trái tiêu đề, 10 chính giữa mặt trước, 12 đầu phải
    const dai = c.getLengths(400), moc = (i) => dai[Math.round(25 * i)] / dai[400], [m3, m5, m7, m9, m11, m13, m14] = [3, 5, 7.6, 9.1, 11, 12.5, 14].map(moc);
    G.cham = (u) => sm(m7, m9, u) * (1 - sm(m11, m13, u)); const toc = (u) => lerp(.064 + .042 * sm(m3, m5, u) + .016 * sm(m13, m14, u), CHAM, G.cham(u)), gio = [0]; for (let i = 0; i < 480; i++) gio.push(gio[i] + 1 / 480 / toc((i + .5) / 480)); G.gio = gio; SEC = gio[480];
    // máy bay qua từng chỗ của tiêu đề vào lúc nào: để gió tới chữ nào đúng lúc máy bay lướt qua chữ đó
    G.qua = []; for (let u = moc(8); u <= moc(12); u += .004) { const q = c.getPointAt(u), z = q.z * Math.cos(.17) + q.y * Math.sin(.17); G.qua.push([q.x * D / (D - z), thoi(u)]); }
    cam.fov = 2 * Math.atan(H / 2 / D) * 180 / Math.PI; cam.aspect = W / H; cam.position.set(0, 0, D); cam.near = D * .05; cam.far = D * 14; tilt.rotation.x = .17; plane.obj.scale.setScalar(G.k);
  }
  const f = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3(), M = new THREE.Matrix4(), v = new THREE.Vector3(), bank = new THREE.Vector3();
  function pose(u, dt) {
    const c = G.c, e = .012; c.getPointAt(u, holder.position); c.getTangentAt(u, f);
    c.getTangentAt(clamp(u + e, 0, 1), a); c.getTangentAt(clamp(u - e, 0, 1), b); a.sub(b).multiplyScalar(1 / (2 * e * G.L)); a.y = 0;        // độ cong → lực ly tâm
    const want = v.copy(a).multiplyScalar(G.rx * .62 * (1 - .70 * G.cham(u))); if (dt) bank.lerp(want, 1 - Math.exp(-dt * 4.5)); else bank.copy(want);
    up.set(0, 1, 0).add(bank).normalize(); right.crossVectors(f, up).normalize(); up.crossVectors(right, f).normalize(); M.makeBasis(f, up, right); holder.quaternion.setFromRotationMatrix(M);
    tilt.updateMatrixWorld(true);
  }
  const toPx = (p) => { v.copy(p).applyMatrix4(holder.matrixWorld); const s = G.D / (G.D - v.z); return { x: v.x * s, y: -v.y * s, s, z: v.z }; };
  const O = new THREE.Vector3();
  // khói đi qua đoạn dẫn thì mỏng hẳn đi để chữ vẫn dễ đọc
  const mong = (x, y) => { const [l, t, r, b] = G.doan; return 1 - .84 * sm(-90, 20, Math.min(x - l, r - x)) * sm(-30, 6, Math.min(y - t, b - y)); };
  function paint(time) {
    const c = toPx(O), box = Math.max(24, G.len * c.s * 1.16), W = G.W, H = G.H, x = c.x - box / 2, y = c.y - box / 2;
    cam.setViewOffset(W, H, W / 2 + x, H / 2 + y, box, box); plane.tick(time, G.cham(easeU(time))); rd.render(scene, cam);
    cv.style.transform = `translate3d(${(G.ox + x).toFixed(2)}px,${(G.oy + y).toFixed(2)}px,0) scale(${(box / S).toFixed(4)})`;
    return c;
  }

  if (reduce) {                                                    // đứng yên: một chiếc ở xa phía trên tiêu đề
    const still = () => { layout(); pose(.10, 0); paint(.1); cv.classList.add('is-on'); }; still(); addEventListener('resize', still); return;
  }

  /* ---------------------------------------------------------------- bay */
  let T = -1, last = 0, ended = -1e9, seen = false, front = null, blown = false, trail = null, raf = 0;
  function go() {
    if (T >= 0) return; layout(); T = 0; last = performance.now(); blown = false; front = null; pose(0, 0);
    trail = window.kimLongSky && window.kimLongSky.trail ? [window.kimLongSky.trail(), window.kimLongSky.trail()] : null;
    cv.classList.add('is-on'); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, .05); last = now; T += dt; step(dt);
    if (T < SEC) raf = requestAnimationFrame(frame); else { T = -1; ended = now; cv.classList.remove('is-on'); trail = null; if (seen) setTimeout(again, 15000); }
  }
  function step(dt) {
    const u = easeU(T); pose(u, dt); const c = paint(T);
    cv.style.opacity = (sm(0, .03, u) * (1 - sm(.93, .995, u))).toFixed(3);
    // đổi lớp trước / sau chữ: chỉ đổi khi máy bay đang ở ngoài hai đầu tiêu đề hoặc ở cao hơn chữ
    const f0 = c.z > 0; if (f0 !== front) { front = f0; cv.style.zIndex = f0 ? 3 : 0; }
    if (trail) { const r = sec.getBoundingClientRect(), px = r.left + G.ox, py = r.top + scrollY + G.oy; plane.engines.forEach((e, i) => { const q = toPx(e); trail[i].add(px + q.x, py + q.y, G.len * q.s * .012, q.s, mong(G.ox + q.x, G.oy + q.y)); }); }
    // luồng gió: máy bay vừa vòng tới đầu trái tiêu đề (nửa vòng gần thứ hai) thì hẹn giờ cho từng chữ
    if (!blown && T > G.qua[0][1] && c.z > 0) { blown = true; gust(); }
  }
  /* gió sau máy bay: chữ, đoạn dẫn, hai tấm vé chao rồi tắt dần như lò xo; cộng thêm vào transform sẵn có nên không đụng hiệu ứng khác */
  function gust() {
    const mid = title.getBoundingClientRect(), qua = (x) => { const q = G.qua; let i = 0; while (i < q.length - 1 && q[i][0] < x) i++; return Math.max(0, q[i][1] - T) * 1000; };      // còn mấy mili giây nữa máy bay tới chỗ x (tính từ giữa tiêu đề)
    setTimeout(() => { if (window.kimLongSky) window.kimLongSky.gust(.35); }, qua(-mid.width * .2));
    const wave = (el, k, rot, base) => {
      if (!el || !el.animate) return; const r = el.getBoundingClientRect(), delay = base + qua(clamp(r.left + r.width / 2 - mid.left - mid.width / 2, -mid.width / 2, mid.width / 2)), K = [];
      for (let i = 0; i <= 24; i++) { const t = i / 24 * 2.3, d = Math.exp(-t * 1.9) * Math.sin(t * 6.2) * sm(0, .12, t); K.push({ transform: `translate(${(d * k).toFixed(2)}px,${(-Math.abs(d) * k * .34).toFixed(2)}px) rotate(${(d * rot).toFixed(3)}deg)` }); }
      try { el.animate(K, { duration: 2300, delay, composite: 'add', easing: 'linear' }); } catch (e) { /* trình duyệt cũ: bỏ qua */ }
    };
    const cd = clamp(mid.width / 62, 4, 15);      // chữ nhỏ thì chao ít, hai từ không va nhau
    title.querySelectorAll('.kl-tu, .kl-gilt, .kl-pearl').forEach((el) => wave(el, cd, 2.6, 90)); wave(sec.querySelector('.kl-care__lead'), 9, .5, 120); sec.querySelectorAll('.kl-care__panel').forEach((el) => wave(el, 7, .32, 260));
  }
  const again = () => { if (seen && T < 0 && !document.hidden && performance.now() - ended > 14000) go(); };
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; again(); }, { rootMargin: '0px 0px -14% 0px', threshold: .4 }).observe(title);
  addEventListener('resize', () => { if (T >= 0) { const u = easeU(T); layout(); T = thoi(u); } });      // đổi cỡ màn hình giữa chừng: tính lại nhưng máy bay không nhảy cóc
  // vẽ thử một khung lúc còn ẩn: ảnh, bộ tô lên card trước nên khi máy bay thật sự xuất hiện trang không khựng
  try { for (const m of plane.maps) { rd.initTexture(m); await nghi(); } await rd.compileAsync(scene, cam); await nghi(); if (T < 0) { layout(); pose(easeU(.3), 0); paint(.3); bank.set(0, 0, 0); } } catch (e) { /* vẽ lần đầu tự dịch */ }
  removeEventListener('scroll', doc);
  if (DBG) window.__klBay = { go, seek(t) { cancelAnimationFrame(raf); layout(); cv.classList.add('is-on'); T = 0; bank.set(0, 0, 0); front = null; blown = true; trail = null; pose(easeU(t), 0); T = t; step(0); T = -1; }, get SEC() { return SEC; }, thoi, easeU, get T() { return T; }, layout, get G() { return G; } };
}
// chờ rồng diễn xong rồi mới dựng máy bay, để không chen vào màn diễn
function idle(ok) {
  const go = () => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 2500 }) : setTimeout(ok, 600));
  const ph = (window.kimLongDragon || {}).phase; if (ph === 'idle' || ph === 'static' || ph === 'off') go(); else document.addEventListener('kl:dragon', (e) => { if (/idle|static|off/.test((e.detail || {}).phase)) setTimeout(go, 900); });
}
