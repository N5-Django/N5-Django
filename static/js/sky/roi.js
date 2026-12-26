/**
 * Kim Long – cảm giác "từ trời cao bay dần xuống mặt đất" khi cuộn trang chủ (vòng 10).
 *
 *   1. Quán tính: thả con lăn thì trang còn trôi thêm một chút rồi dừng êm (thư viện Lenis, chỉ với chuột; điện thoại giữ cách cuộn sẵn có).
 *   2. Sức cản: tiêu đề và các khối nội dung chùng lại một nhịp so với trang, khi dừng thì nhún về chỗ như vật đang lơ lửng (lò xo tắt dần, tối đa ~30px).
 *   3. Thước độ cao ở lề trái: chín viên ngọc là chín tầng, viên lớn chạy theo chỗ đang xem, số mét giảm dần từ 12.000 m tới 0 m; bấm vào là bay tới tầng đó.
 *   4. "Lên đầu trang": bay vút lên qua cả chín tầng về lại trời rồng vàng (cá chép bơi theo: js/sky/hoa-rong.js).
 *
 * Giảm chuyển động: không quán tính, không nhún; thước độ cao vẫn dùng được, bấm là tới ngay.
 */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover: hover) and (pointer: fine)').matches, root = document.documentElement;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), gsap = window.gsap, ST = window.ScrollTrigger, dbg = /[?&]kl-debug\b/.test(location.search);

  /* ---------------------------------------------------------------- 1. quán tính */
  let lenis = null;
  if (mouse && !reduce && window.Lenis && gsap) {
    lenis = new window.Lenis({ lerp: .08, wheelMultiplier: .95, stopInertiaOnNavigate: true, prevent: (n) => !!(n.closest && n.closest('.kl-menu, .kl-nav__panel, [data-lenis-prevent]')) });
    if (ST) lenis.on('scroll', ST.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    new MutationObserver(() => { document.body.classList.contains('kl-menu-open') ? lenis.stop() : lenis.start(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  const inOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  // bay tới vị trí y; trả về số giây. Khách lăn chuột, chạm hay bấm phím giữa chừng thì dừng ngay, trả quyền cuộn lại cho khách.
  let tw = 0, bay = false;
  const stop = () => { if (!bay) return; bay = false; cancelAnimationFrame(tw); document.dispatchEvent(new CustomEvent('kl:bay-dung')); };
  function fly(y) {
    const y0 = scrollY, s = clamp(Math.abs(y - y0) / 2900, 1.1, 4.4); if (reduce) { scrollTo({ top: y, behavior: 'instant' }); return 0; } bay = true;
    if (lenis) { lenis.scrollTo(y, { duration: s, easing: inOut, onComplete: () => { bay = false; } }); return s; }
    const t0 = performance.now(), go = (now) => { if (!bay) return; const u = clamp((now - t0) / 1000 / s, 0, 1); scrollTo({ top: y0 + (y - y0) * inOut(u), behavior: 'instant' }); if (u < 1) tw = requestAnimationFrame(go); else bay = false; }; cancelAnimationFrame(tw); tw = requestAnimationFrame(go); return s;
  }
  ['wheel', 'touchstart', 'keydown'].forEach((k) => addEventListener(k, () => { if (bay) stop(); }, { passive: true, capture: true }));
  // bàn phím (Tab, Page Down, tìm trong trang…) cuộn theo cách của trình duyệt: bỏ phần trôi quán tính còn lại để không giành nhau
  if (lenis) addEventListener('keydown', () => { if (lenis.isScrolling === 'smooth') { lenis.stop(); lenis.start(); } }, { passive: true, capture: true });

  /* ---------------------------------------------------------------- 2. sức cản: [vật, độ chùng, độ cứng lò xo] */
  const LAG = [['.kl-care__head', .55, 95], ['.kl-ve:nth-child(1)', 1, 62], ['.kl-ve:nth-child(2)', 1.3, 48], ['.kl-picks__head', .55, 95], ['.kl-prods', 1.05, 58], ['.kl-claim__intro', .55, 95], ['.kl-claim__call', 1, 60], ['.kl-numbers__title', .5, 95],
    ['.kl-numbers__list', 1.15, 46], ['.kl-ribbon__copy', .7, 80], ['.kl-news__head', .55, 95], ['.kl-news__grid', 1.05, 58], ['.kl-faq-wrap', .8, 70], ['.kl-cta-wrap', .8, 70]];
  const bodies = [];
  if (lenis && window.IntersectionObserver) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { const b = e.target.__klRoi; b.on = e.isIntersecting; e.target.style.willChange = b.on ? 'transform' : ''; if (!b.on) { b.y = b.v = 0; e.target.style.transform = ''; } }), { rootMargin: '30% 0px' });
    LAG.forEach(([s, k, st]) => document.querySelectorAll('.kl-home__main ' + s).forEach((el) => { const b = el.__klRoi = { el, k, st, c: 2 * .62 * Math.sqrt(st), y: 0, v: 0, on: false, still: true }; bodies.push(b); io.observe(el); }));
  }

  /* ---------------------------------------------------------------- 3. thước độ cao */
  const nav = document.querySelector('[data-kl-thuoc]'), stops = [];
  let ngoc = null, so = null, fill = null, railH = 0, rest = 0, shown = '';
  const num = (v) => { const r = v >= 1000 ? Math.round(v / 10) * 10 : v >= 100 ? Math.round(v / 5) * 5 : Math.round(v); return r.toLocaleString(root.lang || 'vi') + ' m'; };
  if (nav) {
    nav.querySelectorAll('a[data-den]').forEach((a) => {
      const el = document.querySelector(a.dataset.den), li = a.parentNode; if (!el) { li.remove(); return; }
      const alt = +a.dataset.cao, sp = a.querySelector('span'), b = document.createElement('b'); b.textContent = num(alt); sp.append(' ', b); stops.push({ a, el, alt, s: 0 });
      a.addEventListener('click', (e) => { e.preventDefault(); fly(landing(el)); });
    });
    ngoc = nav.querySelector('.kl-thuoc__ngoc'); so = ngoc.querySelector('b'); fill = nav.querySelector('.kl-thuoc__day i');
    const hero = document.querySelector('[data-dragon-hero]');
    if (hero && window.IntersectionObserver) new IntersectionObserver((es) => nav.classList.toggle('is-hien', !es[es.length - 1].isIntersecting), { rootMargin: '-34% 0px 0px 0px' }).observe(hero); else nav.classList.add('is-hien');
  }
  const pageY = (el) => el.getBoundingClientRect().top + scrollY, limit = () => root.scrollHeight - innerHeight;
  // chỗ hạ cánh: tiêu đề của tầng nằm ở khoảng một phần ba trên màn hình
  function landing(el) { if (el.matches('[data-dragon-hero]')) return 0; const h = el.querySelector('h2, .kl-footer__invite') || el; return clamp(pageY(h) - innerHeight * (el.matches('.kl-footer, .kl-help') ? .16 : .30), 0, limit()); }
  function measure() {
    if (!stops.length) return; railH = nav.clientHeight; const H = innerHeight, L = limit();
    stops.forEach((s) => { const r = s.el.getBoundingClientRect(), t = r.top + scrollY, shore = s.el.querySelector('.kl-canh__gan'); s.s = s.el.matches('[data-dragon-hero]') ? 0 : shore ? Math.min(L, pageY(shore) + shore.offsetHeight * .95 - H * .62) : clamp(t + r.height / 2 - H / 2, 0, L); });
    for (let i = 1; i < stops.length; i++) stops[i].s = Math.max(stops[i].s, stops[i - 1].s + 1);
    gauge();
  }
  function gauge() {
    if (stops.length < 2) return; const y = scrollY; let i = 0; while (i < stops.length - 2 && stops[i + 1].s < y) i++;
    const a = stops[i], b = stops[i + 1], f = clamp((y - a.s) / (b.s - a.s), 0, 1), u = (i + f) / (stops.length - 1);
    ngoc.style.transform = `translate3d(0,${(u * railH).toFixed(1)}px,0)`; fill.style.transform = `scaleY(${u.toFixed(4)})`;
    const t = num(a.alt + (b.alt - a.alt) * f); if (t !== shown) { shown = t; so.textContent = t; }
    const now = Math.round(i + f); if (nav.__now !== now) { nav.__now = now; stops.forEach((s, j) => { s.a.classList.toggle('is-qua', j <= now); if (j === now) s.a.setAttribute('aria-current', 'location'); else s.a.removeAttribute('aria-current'); }); }
  }

  /* ---------------------------------------------------------------- nhịp: chỉ chạy khi trang đang trôi hoặc còn vật chưa về chỗ */
  let raf = 0, lastY = scrollY, last = 0, vel = 0, idle = 0;
  function step(now) {
    const dt = clamp((now - last) / 1000, .001, .05), y = scrollY, moved = Math.abs(y - lastY) > .3; last = now;
    vel += ((y - lastY) / dt - vel) * (1 - Math.exp(-dt * 11)); lastY = y; let busy = moved || Math.abs(vel) > 6;
    for (const b of bodies) {
      if (!b.on) continue; const to = clamp(vel * .0115, -26, 26) * b.k;
      for (let i = 0, h = dt / 2; i < 2; i++) { b.v += ((to - b.y) * b.st - b.v * b.c) * h; b.y += b.v * h; }
      const still = Math.abs(b.y) < .06 && Math.abs(b.v) < 1.2 && !busy; if (still && b.still) continue; b.still = still; if (still) b.y = b.v = 0; else busy = true;
      b.el.style.transform = still ? '' : `translate3d(0,${b.y.toFixed(2)}px,0)`;
    }
    if (moved) { rest = now; gauge(); if (nav) nav.classList.add('is-cuon'); } else if (nav && now - rest > 1100) nav.classList.remove('is-cuon');
    idle = busy || (nav && nav.classList.contains('is-cuon')) ? 0 : idle + 1; raf = idle > 3 ? 0 : requestAnimationFrame(step);
  }
  const wake = () => { if (!raf) { last = performance.now() - 16; idle = 0; raf = requestAnimationFrame(step); } };
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', measure); addEventListener('load', measure); if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(document.body); measure();

  /* ---------------------------------------------------------------- 4. lên đầu trang (nút ở chân trang phát sự kiện kl:len) */
  document.addEventListener('kl:len', (e) => { e.preventDefault(); const giay = fly(0); if (giay) document.dispatchEvent(new CustomEvent('kl:bay-len', { detail: { giay } })); });
  if (dbg) window.__klRoi = { lenis, bodies, stops, fly, landing, measure };
})();
