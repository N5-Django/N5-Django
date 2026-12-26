/**
 * Kim Long – "cá chép hoá rồng" (vòng 10, chỉ trang chủ).
 *
 * Bấm "Lên đầu trang" ở chân trang: con cá chép vàng dưới hồ phóng lên, bơi ngược qua chín tầng trời cùng khách, để lại một dải sáng vàng;
 * tới banner thì hoá thành ánh vàng nhập vào rồng, rồng bay thêm một vòng. Trang mở đầu bằng rồng, khép lại bằng cá chép, rồi cá lại hoá rồng.
 *
 * roi.js lo phần cuộn và báo: 'kl:bay-len' { giay } lúc bắt đầu, 'kl:bay-dung' khi khách tự cuộn / chạm giữa chừng (cá lặn đi ngay).
 * Cá là ảnh nướng sẵn 16 dáng bơi (img/sky/ca-boi.webp). Giảm chuyển động: không chạy.
 */
(function () {
  'use strict';
  const cua = document.querySelector('[data-kl-hoarong]'); if (!cua || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const N = 16, COT = 8, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  let ca = null, cv = null, g = null, S = .6, W = 1, H = 1, cw = 160, chay = false, dung = 0, img = null;

  function build() {
    if (ca) return; cv = document.createElement('canvas'); ca = document.createElement('i'); ca.className = 'kl-hoarong__ca'; cua.append(cv, ca); g = cv.getContext('2d'); ca.style.backgroundImage = `url("${cua.dataset.anh}")`;
  }
  // tải trước khi khách tới gần chân trang, để lúc bấm là cá có mặt ngay
  const foot = document.querySelector('.kl-footer');
  if (foot && window.IntersectionObserver) new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); img = new Image(); img.src = cua.dataset.anh; } }, { rootMargin: '60% 0px' }).observe(foot);

  function star(x, y, r) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .30 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  function go(giay) {
    if (chay) return; chay = true; dung = 0; build(); W = innerWidth; H = innerHeight; S = W < 760 ? .8 : .6; cv.width = Math.round(W * S); cv.height = Math.round(H * S); cw = clamp(W * .115, 112, 190); const ch = cw * 1.4; ca.style.width = cw + 'px'; ca.style.height = ch + 'px'; cua.hidden = false; document.body.classList.add('kl-bay-len');
    const ho = document.querySelector('.kl-canh__gan'), r = ho && ho.getBoundingClientRect(), wy = r ? r.top + r.height * .985 : H + 1, x0 = W * .5, y0 = wy > H * .2 && wy < H + ch ? wy + ch * .2 : H + ch * .6;
    const t0 = performance.now(), pts = [], sp = []; let last = t0, px = x0, py = y0, oy = scrollY, vy = 0, rot = 0, beat = 0, den = 0, no = -1, fx = 0, fy = 0;
    const dich = () => { const m = window.kimLongDragon && window.kimLongDragon.mouth && window.kimLongDragon.mouth(); if (m && m.visible) return [m.x, m.y]; const h = document.querySelector('[data-dragon-hero]').getBoundingClientRect(); return W < 760 ? [W * .5, h.top + h.height * .24] : [W * .70, h.top + h.height * .40]; };
    function frame(now) {
      const dt = clamp((now - last) / 1000, .001, .05), t = (now - t0) / 1000; last = now; const y = scrollY; vy += ((oy - y) / dt - vy) * (1 - Math.exp(-dt * 9)); oy = y;
      if (!den && !dung && y < H * .55) den = now; const e = den ? sm(0, .85, (now - den) / 1000) : 0;
      // đường bơi: phóng khỏi nước → giữa màn hình, lượn chữ S → lao vào rồng
      const up = 1 - Math.pow(1 - clamp(t / 1.05, 0, 1), 3), cx = x0 + Math.sin(t * 2.1) * W * (W < 760 ? .17 : .12) * sm(.5, 1.5, t), cy = lerp(y0, H * .50, up) + Math.sin(t * 2.9) * H * .022 * up; let X = cx, Y = cy;
      if (e > 0) { const [dx, dy] = dich(); X = lerp(cx, dx, e); Y = lerp(cy, dy, e) - Math.sin(e * Math.PI) * H * .10; } if (dung) Y -= Math.pow((now - dung) / 1000, 2) * H * 2.6;
      const mx = (X - px) / dt, my = (Y - py) / dt - Math.max(vy * .42, 260 * (1 - e)); px = X; py = Y; const want = clamp(Math.atan2(mx, Math.max(-my, 60)) * 57.3, -72, 72); rot += (want - rot) * (1 - Math.exp(-dt * 7));
      beat += dt * (1.5 + .9 * (1 - sm(0, 1.2, t)) + .8 * e); const f = Math.floor((beat % 1) * N), sc = lerp(sm(0, .18, t) * .15 + .85, .30, e * e), al = (dung ? 1 - sm(.12, .5, (now - dung) / 1000) : 1) * (1 - sm(.80, 1, e));
      ca.style.backgroundPosition = `${(f % COT) / (COT - 1) * 100}% ${Math.floor(f / COT) * 100}%`; ca.style.transform = `translate3d(${(X - cw / 2).toFixed(1)}px,${(Y - ch / 2).toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`; ca.style.opacity = al.toFixed(3);
      // dải sáng: vị trí đuôi của các khung trước, rơi xuống theo tốc độ trang đang lùi
      const a = rot / 57.3, tx = X - Math.sin(a) * ch * .26 * sc, ty = Y + Math.cos(a) * ch * .26 * sc, fall = clamp(vy * .30, 150, 1500) * (1 - e * .85); for (const q of pts) { q.a += dt; q.y += fall * dt; q.x += Math.sin(q.a * 6 + q.s) * 14 * dt; } while (pts.length && pts[0].a > .9) pts.shift();
      if (no < 0 && t > .12) { pts.push({ x: tx, y: ty, a: 0, s: t * 9 }); for (let i = 0; i < 2; i++) sp.push({ x: tx + (Math.random() - .5) * cw * .30, y: ty + (Math.random() - .5) * 20, vx: (Math.random() - .5) * 60, vy: fall * (.35 + Math.random() * .5), a: 0, l: .5 + Math.random() * .7, r: 2 + Math.random() * 4.2 }); }
      if (e >= 1 && no < 0) { no = now; fx = X; fy = Y; const d = window.kimLongDragon; if (d && d.replay) d.replay(); for (let i = 0; i < 46; i++) { const b = Math.random() * 6.283, v = 90 + Math.random() * 420; sp.push({ x: fx, y: fy, vx: Math.cos(b) * v, vy: Math.sin(b) * v, a: 0, l: .5 + Math.random() * .8, r: 2.4 + Math.random() * 5, k: 1 }); } }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(S, 0, 0, S, 0, 0);
      if (pts.length > 3) {
        const n = pts.length, top = pts[n - 1].y, bot = pts[0].y + 1; for (const [w0, c, m] of [[cw * .30, '233,164,36', .34], [cw * .15, '246,190,66', .72], [cw * .052, '255,246,214', .95]]) {
          const G = g.createLinearGradient(0, top, 0, bot); G.addColorStop(0, `rgba(${c},${(m * al).toFixed(3)})`); G.addColorStop(.35, `rgba(${c},${(m * .62 * al).toFixed(3)})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.beginPath();
          const half = (q) => { const k = 1 - q.a / .9; return w0 * .5 * Math.pow(k, .85) * (.30 + .70 * Math.min(1, q.a * 7)); }; for (let i = n - 1; i >= 0; i--) g.lineTo(pts[i].x - half(pts[i]), pts[i].y); for (let i = 0; i < n; i++) g.lineTo(pts[i].x + half(pts[i]), pts[i].y); g.closePath(); g.fill();
        }
      }
      for (let i = sp.length - 1; i >= 0; i--) { const q = sp[i]; q.a += dt; if (q.a > q.l) { sp.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; if (q.k) { q.vx *= .95; q.vy = q.vy * .95 + 8; } const k = Math.sin(Math.PI * q.a / q.l); g.fillStyle = `rgba(${i % 3 ? '246,186,58' : '255,244,206'},${(k * .95).toFixed(3)})`; star(q.x, q.y, q.r * (.5 + k)); }
      if (no > 0) { const k = (now - no) / 720; if (k < 1) { const R = cw * (.35 + 1.5 * (1 - Math.pow(1 - k, 3))), G = g.createRadialGradient(fx, fy, 0, fx, fy, R); G.addColorStop(0, `rgba(255,250,228,${(.95 * (1 - k)).toFixed(3)})`); G.addColorStop(.35, `rgba(252,206,96,${(.55 * (1 - k)).toFixed(3)})`); G.addColorStop(1, 'rgba(240,176,50,0)'); g.fillStyle = G; g.fillRect(fx - R, fy - R, R * 2, R * 2); g.strokeStyle = `rgba(255,232,170,${(.8 * (1 - k)).toFixed(3)})`; g.lineWidth = 3 * (1 - k) + .5; g.beginPath(); g.arc(fx, fy, R * .92, 0, 7); g.stroke(); } }
      const xong = dung ? now - dung > 900 : no > 0 ? now - no > 1300 : t > giay + 6; if (xong) { chay = false; cua.hidden = true; document.body.classList.remove('kl-bay-len'); g.clearRect(0, 0, W, H); return; } requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener('kl:bay-len', (e) => go((e.detail || {}).giay || 3)); document.addEventListener('kl:bay-dung', () => { if (chay && !dung) { dung = performance.now(); document.body.classList.remove('kl-bay-len'); } });
})();
