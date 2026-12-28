/**
 * Kim Long – khung tranh ở banner trang chủ (góp ý giảng viên 25/12/2026: chỗ tiêu đề thay bằng nhiều ảnh, lướt qua lại được).
 *
 * Ảnh lấy từ mục Banner trong Admin (home.html). Lướt bằng cách nào cũng được: vuốt trên điện thoại, kéo chuột, vuốt ngang bàn rê, nút ‹ ›, chấm ngọc,
 * phím mũi tên. Lướt vòng tròn: hết ảnh cuối là tới ảnh đầu. Tự chuyển mỗi 5,6 giây; dừng khi khách rê chuột vào, dùng bàn phím, bấm nút dừng,
 * khung khuất màn hình hoặc tab ẩn. Rồng đang bay thì chờ rồng đáp, để mắt khách không phải nhìn hai nơi.
 * Giảm chuyển động: không tự chuyển, bấm thì đổi ảnh ngay. Không có JavaScript: vẫn vuốt ngang được (CSS).
 */
(function () {
  'use strict';
  const root = document.querySelector('[data-kl-tranh]'), dai = root && root.querySelector('[data-kl-tranh-dai]'); if (!dai) return;
  const o = [].slice.call(dai.children), N = o.length, be = root.querySelector('[data-kl-tranh-be]'), cham = be.querySelector('[data-cham]'), nutDung = be.querySelector('[data-dung]');
  if (N < 2) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, mod = (a) => ((a % N) + N) % N, anh = o.map((e) => e.querySelector('img')), KHE = 10;
  let pos = 0, dich = 0, v = 0, W = 1, raf = 0, last = 0, keo = null, xong = false, tam = false, ngoi = false, re = false, khuat = false, bay = false, nay = -1;

  /* ------------------------------------------------------------ dựng */
  root.classList.add('is-chay'); be.hidden = false; dai.scrollLeft = 0; dai.addEventListener('scroll', () => { if (dai.scrollLeft) dai.scrollLeft = 0; });
  const nut = o.map((e, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.appendChild(document.createElement('i')); b.setAttribute('aria-label', `${root.dataset.tenAnh} ${i + 1}: ${e.dataset.ten}`);
    b.addEventListener('click', () => { let d = i - mod(dich); if (d > N / 2) d -= N; if (d < -N / 2) d += N; toi(dich + d); }); cham.appendChild(b);
    e.setAttribute('role', 'group'); e.setAttribute('aria-roledescription', 'slide'); e.setAttribute('aria-label', `${i + 1} / ${N}`); return b;
  });
  const tai = (i) => { const e = o[mod(i)]; if (e.classList.contains('is-tai')) return; e.classList.add('is-tai'); const m = anh[mod(i)]; m.loading = 'eager'; if (m.decode) m.decode().catch(() => {}); };   // giải nén ảnh trước khi lướt tới cho khỏi khựng
  const kecan = () => { tai(dich + 1); tai(dich - 1); };

  /* ------------------------------------------------------------ vẽ: ảnh trôi chậm hơn khung cửa của nó, như nhìn qua cửa sổ đang lướt */
  function ve() {
    for (let i = 0; i < N; i++) {
      let d = mod(i - pos); if (d > N / 2) d -= N; const gan = Math.abs(d) < .999, e = o[i];
      e.classList.toggle('is-gan', gan); if (!gan) continue;
      e.style.transform = `translate3d(${(d * (W + KHE)).toFixed(2)}px,0,0)`; anh[i].style.transform = d ? `translate3d(${(-d * W * .3).toFixed(2)}px,0,0)` : '';
    }
  }
  function danhDau() {
    const i = mod(dich); if (i === nay) return; nay = i;
    nut.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    o.forEach((e, k) => { e.inert = k !== i; if (k === i) e.removeAttribute('aria-hidden'); else e.setAttribute('aria-hidden', 'true'); });
  }
  // lò xo tắt vừa đủ: bấm dồn, kéo rồi buông giữa chừng đều nối tiếp đúng tốc độ đang có
  function nhip(now) {
    raf = 0; const dt = Math.min(.034, Math.max(.001, (now - last) / 1000)); last = now; if (keo && keo.dang) { ve(); return; }
    for (let k = 0; k < 2; k++) { const h = dt / 2; v += ((dich - pos) * 92 - v * 18.6) * h; pos += v * h; }
    if (Math.abs(dich - pos) < .0006 && Math.abs(v) < .004) { pos = dich = mod(dich); v = 0; ve(); kecan(); return; }
    ve(); raf = requestAnimationFrame(nhip);
  }
  const chay = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(nhip); } };
  function toi(k) {
    dich = k; tai(k); danhDau(); dongHo();
    if (reduce) { pos = dich = mod(k); v = 0; ve(); kecan(); } else chay();
  }

  /* ------------------------------------------------------------ tự chuyển: thanh vàng trong chấm ngọc chạy hết (hoạt ảnh CSS) thì sang ảnh kế */
  function dongHo() { root.classList.toggle('is-tu', xong && !reduce && !tam); root.classList.toggle('is-dung', re || ngoi || khuat || bay || document.hidden || !!keo); dai.setAttribute('aria-live', xong && !reduce && !tam ? 'off' : 'polite'); }
  cham.addEventListener('animationend', (e) => { if (e.animationName === 'tranh-gio') toi(dich + 1); });
  const batDau = () => { if (xong) return; xong = true; kecan(); dongHo(); };

  /* ------------------------------------------------------------ vuốt, kéo */
  dai.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary) return; keo = { id: e.pointerId, x: e.clientX, y: e.clientY, p: pos, t: e.timeStamp, lx: e.clientX, vx: 0, dang: false }; kecan(); });
  dai.addEventListener('pointermove', (e) => {
    if (!keo || e.pointerId !== keo.id) return; const dx = e.clientX - keo.x;
    if (!keo.dang) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - keo.y)) return; keo.dang = true; keo.x = e.clientX; keo.p = pos; dai.setPointerCapture(keo.id); dai.classList.add('is-keo'); dongHo(); return; }
    const dt = Math.max(1, e.timeStamp - keo.t); keo.vx += ((e.clientX - keo.lx) / dt - keo.vx) * Math.min(1, dt / 40); keo.lx = e.clientX; keo.t = e.timeStamp;
    pos = keo.p - (e.clientX - keo.x) / (W + KHE); tai(Math.floor(pos)); tai(Math.ceil(pos)); if (!raf) raf = requestAnimationFrame(nhip);
  });
  let vuaKeo = 0;
  function buong(e) {
    if (!keo || e.pointerId !== keo.id) return; const k = keo; keo = null; dai.classList.remove('is-keo'); dongHo(); if (!k.dang) return; vuaKeo = performance.now();
    const nghi = e.timeStamp - k.t > 90 ? 0 : k.vx; v = Math.max(-6, Math.min(6, -nghi * 1000 / (W + KHE)));                        // buông tay lúc đang vuốt nhanh thì trôi tiếp theo đà
    const goc = Math.round(k.p), d = pos - goc, nen = Math.abs(nghi) > .25 ? (nghi < 0 ? Math.max(Math.ceil(d - .02), 0) : Math.min(Math.floor(d + .02), 0)) : Math.round(d); toi(goc + nen);
  }
  dai.addEventListener('pointerup', buong); dai.addEventListener('pointercancel', buong);
  dai.addEventListener('click', (e) => { if (performance.now() - vuaKeo < 320) { e.preventDefault(); e.stopPropagation(); } }, true);              // vừa kéo xong thì không mở liên kết
  dai.addEventListener('dragstart', (e) => e.preventDefault());
  // bàn rê: vuốt ngang hai ngón; mỗi lần vuốt sang đúng một ảnh, quán tính phía sau bỏ qua
  let don = 0, khoa = 0, luc = 0;
  dai.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); const t = e.timeStamp; if (t - luc > 160) { don = 0; khoa = 0; } luc = t; if (khoa) return;
    don += e.deltaX; if (Math.abs(don) > 42) { khoa = 1; toi(dich + Math.sign(don)); }
  }, { passive: false });

  /* ------------------------------------------------------------ nút, phím, lúc nào thì dừng */
  be.querySelector('[data-lui]').addEventListener('click', () => toi(dich - 1)); be.querySelector('[data-toi]').addEventListener('click', () => toi(dich + 1));
  if (nutDung) nutDung.addEventListener('click', () => { tam = !tam; nutDung.setAttribute('aria-pressed', String(tam)); nutDung.setAttribute('aria-label', tam ? root.dataset.tenChay : root.dataset.tenDung); xong = true; dongHo(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); toi(dich + (e.key === 'ArrowRight' ? 1 : -1)); } });
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { re = true; dongHo(); } }); root.addEventListener('pointerleave', () => { re = false; dongHo(); });
  root.addEventListener('focusin', (e) => { let f = true; try { f = e.target.matches(':focus-visible'); } catch (x) { /* trình duyệt cũ */ } ngoi = f; dongHo(); }); root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { ngoi = false; dongHo(); } });
  document.addEventListener('visibilitychange', dongHo);
  if (window.IntersectionObserver) new IntersectionObserver((es) => { khuat = !es[es.length - 1].isIntersecting; dongHo(); }, { threshold: .35 }).observe(dai);
  const do_ = () => { W = dai.clientWidth || 1; ve(); }; if (window.ResizeObserver) new ResizeObserver(do_).observe(dai); else addEventListener('resize', do_);
  if (reduce && nutDung) nutDung.hidden = true;

  // gió rồng quét ngang thanh menu (engine.js): một vệt sáng lướt trên mặt kính của khung, cùng chiều gió
  document.addEventListener('kl:gio', (e) => { root.style.setProperty('--chieu', e.detail.huong > 0 ? -1 : 1); root.classList.remove('is-gio'); void root.offsetWidth; root.classList.add('is-gio'); });
  root.addEventListener('animationend', (e) => { if (e.animationName === 'tranh-loe') root.classList.remove('is-gio'); });

  tai(0); danhDau(); do_(); dongHo();
  const pha = (p) => { bay = p === 'flight'; if (/^(idle|static|off)$/.test(p || '')) batDau(); dongHo(); };      // bấm vào rồng cho bay lại: khung ảnh cũng chờ rồng đáp
  pha((window.kimLongDragon || {}).phase); document.addEventListener('kl:dragon', (e) => pha(e.detail && e.detail.phase));
  addEventListener('load', () => setTimeout(batDau, 9000)); addEventListener('load', () => setTimeout(kecan, 2500));
  if (/[?&]kl-debug\b/.test(location.search)) window.__klTranh = { toi, batDau, get pos() { return pos; }, get dich() { return dich; }, N };
})();
