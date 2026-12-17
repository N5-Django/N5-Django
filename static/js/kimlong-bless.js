/**
 * Kim Long – "Nhả ngọc phun châu": ánh vàng từ miệng rồng phủ lên thanh điều hướng + tiêu đề hero, và ở lại.
 *
 * Nghe sự kiện 'kl:dragon' của static/js/dragon/engine.js (chỉ có ở trang chủ):
 *   breath                  → luồng sương vàng + kim tuyến bay theo đường cong từ miệng rồng (kimLongDragon.mouth()).
 *                             Navbar: từng mục lần lượt từ phải sang trái, hạt chạm tới đâu mạ vàng tới đó.
 *                             Tiêu đề (vòng 8c – "dát vàng"): hạt dồn về một MÉP SÁNG quét qua tiêu đề từ phía rồng
 *                             (phải → trái); mép sáng đi qua đâu, chữ navy hoá vàng ròng tới đó, lá vàng bong ra lả tả;
 *                             quét xong thì cả tiêu đề bừng sáng một nhịp.
 *   waiting / static / off  → không có màn phun (mở trang khi hero đã khuất, giảm chuyển động, không có WebGL):
 *                             mạ vàng ngay.
 * Trạng thái giữ lại (kiểu dáng ở kimlong.css + home-kimlong.css):
 *   html.kl-blessed          navbar – cả phiên, mọi trang ("lộc theo bạn"); base.html đặt sớm từ sessionStorage.
 *   .kl-hero__title.is-blessed  tiêu đề vàng ròng – mỗi lần mở trang chủ, sau khi rồng phun.
 * Chữ tiêu đề tô bằng background-clip: text trên chính chữ nên dấu tiếng Việt luôn đủ; navbar giữ chữ navy + lớp phủ
 * .kl-glint. Lớp hạt là một canvas 2D cố định phủ màn hình, chỉ tồn tại trong ~3 giây phun rồi bị gỡ.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('[data-kl-header]');
  var title = document.querySelector('.kl-hero__title');
  var KEY = 'kl-blessed';
  var slow = 1;                                       // gỡ lỗi (?kl-debug): __klBless.slow = 0.1 để xem chậm màn phun

  function remember() { try { window.sessionStorage.setItem(KEY, '1'); } catch (e) { /* chế độ riêng tư: bỏ qua */ } }
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ---------------------------------------------------------------- mục tiêu */
  // Tiêu đề: kimlong.js đã tách từng chữ (.kl-split-word > span) và dát vàng 2 chữ cuối (em.kl-gilt). Mỗi chữ có một
  // "lớp sơn" .kl-paint để dát vàng: chữ thường là span của chữ, chữ dát vàng sẵn là chính thẻ <em>.
  var words = [];
  if (title) {
    [].forEach.call(title.querySelectorAll('.kl-split-word > span'), function (s) {
      s.classList.add('kl-bless-word');
      s._klPaint = s.querySelector('.kl-gilt') || s;
      s._klPaint.classList.add('kl-paint');
      words.push(s);
    });
    if (!words.length) { title._klPaint = title; title.classList.add('kl-paint'); words.push(title); }   // không tách chữ (giảm chuyển động)
  }
  function isWord(el) { return words.indexOf(el) >= 0; }
  // chữ đã dát xong: vàng ròng, giữ nguyên
  function goldWord(w) {
    var p = w._klPaint || w;
    p.classList.remove('is-wiping');
    p.style.removeProperty('--kl-gild');
    p.classList.add('is-gold');
  }
  function navTargets() {
    if (!header) return [];
    var list = [];
    var add = function (el) { if (el) list.push(el); };
    add(header.querySelector('.kl-header__brand'));
    [].forEach.call(header.querySelectorAll('.kl-nav__item:not(.is-overflow):not([hidden]) .kl-nav__link > .kl-nav__text'), add);
    add(header.querySelector('.kl-header__hotline'));
    add(header.querySelector('.kl-header__menu-btn'));
    return list;
  }
  function visible(r) { return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight; }
  // vị trí ngang (0 trái → 1 phải) cho nhịp vệt sáng định kỳ: sáng từ phía rồng (phải) lan sang trái
  function setWX(el, r) {
    r = r || el.getBoundingClientRect();
    el.style.setProperty('--kl-wx', Math.max(0, Math.min(1, (r.left + r.width / 2) / Math.max(1, window.innerWidth))).toFixed(3));
  }

  /* ---------------------------------------------------------------- mạ vàng */
  function flash(el) {
    el.classList.remove('is-arriving');
    void el.offsetWidth;                                   // khởi động lại hoạt ảnh lóe sáng
    el.classList.add('is-arriving');
    clearTimeout(el._klArrive);
    el._klArrive = setTimeout(function () { el.classList.remove('is-arriving'); }, 1900);
  }
  function openWord(el) {
    // khung che của hiệu ứng chữ trồi lên (overflow: hidden) cắt mất quầng sáng + sao lấp lánh → chỉ mở khi chữ đã trồi xong
    // (trang tải xong và GSAP không còn tween nào đang chờ / đang chạy trên chữ này)
    var box = el.parentElement;
    if (!box || !box.classList.contains('kl-split-word') || box.classList.contains('is-open')) return;
    var tries = 0;
    (function check() {
      var g = window.gsap;
      var busy = document.readyState !== 'complete' || (g && g.getTweensOf && g.getTweensOf(el).length > 0);
      if (!busy || ++tries > 60) box.classList.add('is-open'); else setTimeout(check, 200);
    })();
  }
  function gild(el, withFlash) {
    if (!el) return;
    setWX(el);
    el.classList.add('is-gilded');
    if (isWord(el)) { openWord(el); goldWord(el); return; }
    if (withFlash && !reduce) flash(el);
  }
  var blessed = false;
  function blessAll(withFlash) {
    words.forEach(function (w) { gild(w, withFlash); });
    navTargets().forEach(function (el) { gild(el, withFlash); });
    root.classList.add('kl-blessed');
    if (title) { title.classList.remove('is-gilding'); title.classList.add('is-blessed'); }
    remember();
    if (!blessed) { blessed = true; twinkles(); motes(); }
    document.dispatchEvent(new CustomEvent('kl:blessed'));
  }

  /* ---------------------------------------------------------------- sao lấp lánh ở lại (thưa, chậm) */
  var twinkleEls = [];
  function twinkles() {
    if (reduce) return;
    twinkleEls.forEach(function (t) { t.remove(); });
    twinkleEls = [];
    var hosts = [];
    if (title && title.classList.contains('is-blessed')) hosts = hosts.concat(pick(words.filter(function (w) { return w.classList.contains('kl-bless-word'); }), 6));
    if (root.classList.contains('kl-blessed') && header) {
      hosts = hosts.concat(pick([].slice.call(header.querySelectorAll('.kl-nav__item:not(.is-overflow) .kl-nav__text')), 4));
    }
    hosts.forEach(function (host, i) {
      var t = document.createElement('i');
      t.className = 'kl-twinkle';
      t.setAttribute('aria-hidden', 'true');
      t.style.left = rand(12, 88).toFixed(1) + '%';
      t.style.top = rand(-8, 34).toFixed(1) + '%';
      t.style.setProperty('--kl-tw-s', rand(0.65, 1.25).toFixed(2));
      t.style.setProperty('--kl-tw-t', rand(4.2, 7.4).toFixed(2) + 's');
      t.style.setProperty('--kl-tw-d', (i * 0.83 + rand(0, 1.2)).toFixed(2) + 's');
      host.appendChild(t);
      twinkleEls.push(t);
    });
  }
  function pick(arr, n) {
    var a = arr.slice(), out = [];
    while (a.length && out.length < n) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
    return out;
  }
  // bụi vàng bay lên chậm từ tiêu đề đã dát (CSS lặp vô hạn, không tốn JS)
  function motes() {
    if (reduce || !title || title.querySelector('.kl-mote')) return;
    var n = window.innerWidth < 720 ? 6 : 11;
    for (var i = 0; i < n; i++) {
      var m = document.createElement('i');
      m.className = 'kl-mote';
      m.setAttribute('aria-hidden', 'true');
      m.style.left = rand(4, 96).toFixed(1) + '%';
      m.style.top = rand(30, 92).toFixed(1) + '%';
      m.style.setProperty('--kl-mt-s', rand(0.6, 1.4).toFixed(2));
      m.style.setProperty('--kl-mt-t', rand(5.5, 9.5).toFixed(2) + 's');
      m.style.setProperty('--kl-mt-d', rand(0, 6).toFixed(2) + 's');
      m.style.setProperty('--kl-mt-x', rand(-18, 18).toFixed(0) + 'px');
      m.style.setProperty('--kl-mt-y', rand(40, 90).toFixed(0) + 'px');
      title.appendChild(m);
    }
  }

  // Trang khác trong cùng phiên: navbar đã mạ vàng từ <head> → thêm nhịp vệt sáng theo vị trí + sao lấp lánh
  function primeHeader() {
    if (!header || !root.classList.contains('kl-blessed')) return;
    navTargets().forEach(function (el) { setWX(el); el.classList.add('is-gilded'); });
    if (!title) twinkles();
  }
  primeHeader();
  var rz = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      navTargets().forEach(function (el) { if (el.classList.contains('is-gilded')) setWX(el); });
      words.forEach(function (el) { if (el.classList.contains('is-gilded')) setWX(el); });
    }, 160);
  });

  /* ---------------------------------------------------------------- luồng kim tuyến (canvas 2D tạm thời) */
  function sprite(size, draw) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size / 2);
    return c;
  }
  var DOT, STAR, MIST;
  function sprites() {
    if (DOT) return;
    // Nền trang là ngà sáng: dùng vàng đậm ở rìa + lõi kem (hoà trộn thường) thì hạt mới nổi, không chìm như ánh sáng cộng.
    DOT = sprite(64, function (g, h) {
      var r = g.createRadialGradient(h, h, 0, h, h, h);
      r.addColorStop(0, 'rgba(255,251,238,1)'); r.addColorStop(0.22, 'rgba(250,228,160,1)');
      r.addColorStop(0.45, 'rgba(216,168,72,0.75)'); r.addColorStop(0.7, 'rgba(184,134,44,0.22)'); r.addColorStop(1, 'rgba(184,134,44,0)');
      g.fillStyle = r; g.fillRect(0, 0, h * 2, h * 2);
    });
    STAR = sprite(64, function (g, h) {
      var r = g.createRadialGradient(h, h, 0, h, h, h * 0.5);
      r.addColorStop(0, 'rgba(255,251,238,1)'); r.addColorStop(0.4, 'rgba(240,206,120,0.9)'); r.addColorStop(1, 'rgba(201,150,52,0)');
      g.fillStyle = r; g.fillRect(0, 0, h * 2, h * 2);
      g.fillStyle = 'rgba(214,162,62,0.95)';
      [[1, 0], [0, 1]].forEach(function (d) {
        g.beginPath();
        g.moveTo(h - d[0] * h, h - d[1] * h); g.lineTo(h + d[1] * 2.4, h + d[0] * 2.4);
        g.lineTo(h + d[0] * h, h + d[1] * h); g.lineTo(h - d[1] * 2.4, h - d[0] * 2.4);
        g.closePath(); g.fill();
      });
      g.fillStyle = 'rgba(255,248,228,1)';
      g.beginPath(); g.arc(h, h, 2.6, 0, Math.PI * 2); g.fill();
    });
    MIST = sprite(128, function (g, h) {
      var r = g.createRadialGradient(h, h, 0, h, h, h);
      r.addColorStop(0, 'rgba(236,196,104,0.55)'); r.addColorStop(0.45, 'rgba(226,182,86,0.24)'); r.addColorStop(1, 'rgba(214,168,72,0)');
      g.fillStyle = r; g.fillRect(0, 0, h * 2, h * 2);
    });
  }

  var running = null;
  function stream(durationMs) {
    var dragon = window.kimLongDragon;
    var m0 = dragon && dragon.mouth && dragon.mouth();
    if (reduce || !m0 || !m0.visible) { blessAll(true); return; }
    if (running) running.finish();
    sprites();

    var small = window.innerWidth < 720;
    var dur = Math.max(0.9, Math.min(2.2, (durationMs || 1400) / 1000));
    var spread = dur * 0.68;                          // navbar: khoảng thời gian các mục lần lượt bắt đầu nhận hạt
    var parts = [], sparks = [], plume = [], flakes = [], targets = [];
    var mouth = { x: m0.x, y: m0.y, dx: m0.dirX || -1, dy: m0.dirY || 0 };
    function jit() { return [rand(-1, 1), rand(-1, 1), rand(-1, 1), rand(-1, 1)]; }

    // navbar: lần lượt từ phải sang trái (phần đang khuất: mạ vàng luôn, không phun tới)
    var navEls = navTargets();
    var navList = navEls.map(function (el) { return { el: el, kind: 'nav', r: el.getBoundingClientRect(), hit: false }; })
      .filter(function (t) { return visible(t.r); })
      .sort(function (a, b) { return (b.r.left + b.r.width / 2) - (a.r.left + a.r.width / 2); });
    navEls.forEach(function (el) { if (!navList.some(function (t) { return t.el === el; })) gild(el, false); });
    navList.forEach(function (t, i) {
      targets.push(t);
      var start = 0.12 + (navList.length > 1 ? i / (navList.length - 1) : 0) * spread;
      var n = Math.round(15 * (small ? 0.6 : 1));
      for (var k = 0; k < n; k++) {
        parts.push({ t: t, delay: start + rand(0, 0.42), age: -1, T: rand(0.82, 1.18), type: Math.random() < 0.24 ? 2 : 1,
          size: rand(1.6, 3.6), spin: rand(-6, 6), tw: rand(0, 6.28), fx: rand(0.06, 0.94), fy: rand(0.2, 0.84), jit: jit() });
      }
      for (var q = 0; q < 3; q++) {
        parts.push({ t: t, delay: start + rand(-0.05, 0.36), age: -1, T: rand(1.0, 1.4), type: 0, size: rand(26, 58) * (small ? 0.7 : 1),
          fx: rand(0.2, 0.8), fy: rand(0.3, 0.7), jit: jit() });
      }
    });

    // tiêu đề: mép sáng quét từ phía rồng (phải → trái); hạt kim tuyến chạm đúng mép sáng lúc nó đi qua
    var wipe = null;
    if (title && words.length && title.getBoundingClientRect().height > 0 && visible(title.getBoundingClientRect())) {
      var wt = words.map(function (w) { return { el: w, kind: 'title', r: (w._klPaint || w).getBoundingClientRect(), hit: false, f: 0 }; });
      wt.forEach(function (t) { targets.push(t); openWord(t.el); setWX(t.el, t.r); });
      var span0 = Math.max.apply(null, wt.map(function (t) { return t.r.right; })) - Math.min.apply(null, wt.map(function (t) { return t.r.left; }));
      wipe = { t0: 0.8, D: Math.max(1.05, Math.min(1.9, span0 / 620)), words: wt, xL: 0, xR: 0, lines: [], done: false, flakeAcc: 0 };
      title.classList.add('is-gilding');
      title.classList.toggle('is-regild', blessed);    // diễn lại (bấm vào rồng): chữ đã vàng, mép sáng chỉ lướt qua
      var N = small ? 64 : 130;
      for (var i = 0; i < N; i++) {
        var ta = wipe.t0 + (i + Math.random()) / N * wipe.D, T = Math.min(ta, rand(0.62, 0.9));
        parts.push({ wipe: true, ta: ta, delay: ta - T, T: T, age: -1, type: Math.random() < 0.28 ? 2 : 1, size: rand(1.8, 4),
          spin: rand(-6, 6), tw: rand(0, 6.28), fx: 0.5, fy: rand(0.1, 0.9), jit: jit() });
      }
      var Mn = small ? 8 : 16;
      for (var j = 0; j < Mn; j++) {
        var tb = wipe.t0 + (j + Math.random()) / Mn * wipe.D, Tm = Math.min(tb, rand(0.8, 1.1));
        parts.push({ wipe: true, ta: tb, delay: tb - Tm, T: Tm, age: -1, type: 0, size: rand(30, 64) * (small ? 0.7 : 1),
          fx: 0.5, fy: rand(0.3, 0.7), jit: jit() });
      }
    } else if (title) words.forEach(function (w) { gild(w, false); });
    if (!targets.length) { blessAll(true); return; }

    // làn hơi vàng phả ra từ miệng rồng: những cụm sương nở to dần, trôi về phía chữ rồi tan
    var P = small ? 10 : 16;
    for (var q2 = 0; q2 < P; q2++) {
      plume.push({ delay: (q2 / P) * dur * 0.62 + rand(0, 0.08), T: rand(0.95, 1.45), age: -1,
        s0: rand(12, 22) * (small ? 0.7 : 1), s1: rand(80, 140) * (small ? 0.6 : 1), reach: rand(0.2, 0.4), side: rand(-1, 1) });
    }

    var cv = document.createElement('canvas');
    cv.className = 'kl-bless-layer';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var g = cv.getContext('2d');
    var dpr = 1, W = 0, H = 0;
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    size();
    window.addEventListener('resize', size);

    var clock = 0, last = performance.now(), done = false, raf = 0, bloomAt = -1;
    var P0 = { x: 0, y: 0 }, P1 = { x: 0, y: 0 }, P2 = { x: 0, y: 0 };
    function ease(x) { return 1 - Math.pow(1 - x, 3); }   // phun mạnh ở miệng, chậm dần khi đáp xuống chữ
    function readMouth() {
      var d = window.kimLongDragon, m = d && d.mouth && d.mouth();
      if (m && m.visible) { mouth.x = m.x; mouth.y = m.y; mouth.dx = m.dirX; mouth.dy = m.dirY; }
    }
    // vị trí mép sáng (toạ độ màn hình) ở thời điểm t: chậm – nhanh – chậm, từ mép phải chữ sang mép trái
    function frontX(t) {
      var u = Math.max(0, Math.min(1, (t - wipe.t0) / wipe.D)), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(2 - 2 * u, 2) / 2;
      return wipe.xR + (wipe.xL - wipe.xR) * e;
    }
    function aim(p) {   // hạt của tiêu đề: đích là chỗ mép sáng sẽ đi qua đúng lúc hạt chạm tới
      var X = frontX(p.ta), c = [];
      wipe.words.forEach(function (t) { if (X >= t.r.left - 8 && X <= t.r.right + 8) c.push(t); });
      if (!c.length) {
        var best = wipe.words[0], bd = Infinity;
        wipe.words.forEach(function (t) { var d = Math.min(Math.abs(X - t.r.left), Math.abs(X - t.r.right)); if (d < bd) { bd = d; best = t; } });
        c.push(best);
      }
      p.t = c[Math.floor(Math.random() * c.length)];
      p.fx = (X - p.t.r.left) / Math.max(1, p.t.r.width);
    }
    function emit(p) {
      readMouth();
      if (p.wipe) aim(p);
      var r = p.t.r, x3 = r.left + r.width * p.fx, y3 = r.top + r.height * p.fy;
      var dx = x3 - mouth.x, dy = y3 - mouth.y, L = Math.max(60, Math.hypot(dx, dy));
      // hướng phun: theo mõm rồng (chiếu lên màn hình); mõm quay thẳng về người xem thì hướng về đích
      var jx = mouth.dx, jy = mouth.dy, jl = Math.hypot(jx, jy);
      if (jl < 0.25) { jx = dx / L; jy = dy / L; } else { jx /= jl; jy /= jl; }
      jx = jx * 0.7 + (dx / L) * 0.3; jy = jy * 0.7 + (dy / L) * 0.3;
      p.x0 = mouth.x; p.y0 = mouth.y;
      p.x1 = mouth.x + jx * L * 0.34 + p.jit[0] * L * 0.07;
      p.y1 = mouth.y + jy * L * 0.34 - L * 0.1 + p.jit[1] * L * 0.07;
      // chữ tiêu đề: hạt rắc xuống từ phía trên; navbar: hạt bay vút lên từ phía dưới
      p.ox2 = L * (p.t.kind === 'title' ? 0.1 : 0.16) + p.jit[2] * L * 0.05;
      p.oy2 = (p.t.kind === 'title' ? -0.24 : 0.17) * L + p.jit[3] * L * 0.05;
      p.age = 0;
    }
    // điểm trên đường cong Bézier bậc 3 ứng với tham số đã làm mượt e; đích đọc lại mỗi khung (cuộn trang vẫn trúng chữ)
    function bez(p, e, out) {
      var r = p.t.r, x3 = r.left + r.width * p.fx, y3 = r.top + r.height * p.fy, x2 = x3 + p.ox2, y2 = y3 + p.oy2, v = 1 - e;
      out.x = v * v * v * p.x0 + 3 * v * v * e * p.x1 + 3 * v * e * e * x2 + e * e * e * x3;
      out.y = v * v * v * p.y0 + 3 * v * v * e * p.y1 + 3 * v * e * e * y2 + e * e * e * y3;
      return out;
    }
    function burst(x, y, n, big) {
      for (var i = 0; i < n; i++) {
        var a = rand(0, Math.PI * 2), s = rand(30, big ? 160 : 80);
        sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: rand(0.35, 0.75), age: 0, size: rand(0.9, 2.2) });
      }
    }
    // lá vàng bong ra ở mép sáng: lật, xoay, chao rồi rơi chậm
    var LEAF = ['#8a6420', '#a47b2a', '#c99a3e', '#dcb055', '#efcf82', '#fbe7b0'];
    function flake(x, y) {
      flakes.push({ x: x, y: y, vx: rand(20, 150), vy: rand(-170, -30), a: rand(0, 6.28), va: rand(-6, 6), fl: rand(0, 6.28), vf: rand(5, 13),
        s: rand(3.2, 7.5) * (small ? 0.8 : 1), life: rand(1.1, 2.1), age: 0, sway: rand(14, 34) });
    }
    function measure() {
      targets.forEach(function (t) { t.r = (t.kind === 'title' && t.el._klPaint ? t.el._klPaint : t.el).getBoundingClientRect(); });
      if (!wipe) return;
      var l = Infinity, r = -Infinity, rows = [];
      wipe.words.forEach(function (t) {
        l = Math.min(l, t.r.left); r = Math.max(r, t.r.right);
        var row = null;
        for (var i = 0; i < rows.length; i++) if (Math.abs(rows[i].c - (t.r.top + t.r.height / 2)) < t.r.height * 0.4) { row = rows[i]; break; }
        if (!row) rows.push(row = { c: t.r.top + t.r.height / 2, t: t.r.top, b: t.r.bottom, l: t.r.left, r: t.r.right });
        row.t = Math.min(row.t, t.r.top); row.b = Math.max(row.b, t.r.bottom); row.l = Math.min(row.l, t.r.left); row.r = Math.max(row.r, t.r.right);
      });
      wipe.xL = l - 12; wipe.xR = r + 12; wipe.lines = rows;
    }
    function finishWipe() {
      if (!wipe || wipe.done) return;
      wipe.done = true;
      words.forEach(function (w) { w.classList.add('is-gilded'); goldWord(w); });
      title.classList.remove('is-gilding', 'is-regild');
      title.classList.add('is-blessed', 'is-bloom');
      setTimeout(function () { title.classList.remove('is-bloom'); }, 2100);
      bloomAt = clock;
      var pearl = title.querySelector('.kl-pearl');
      if (pearl) { var pr = pearl.getBoundingClientRect(); burst(pr.left + pr.width / 2, pr.top + pr.height / 2, small ? 10 : 18, true); }
    }
    function drawWipe(dt) {
      if (!wipe) return 0;
      var X = frontX(clock), live = 0;
      if (!wipe.done) {
        live = 1;
        wipe.words.forEach(function (t) {
          // --kl-gild 0 → 1 đưa mép CSS từ 115% về −15% bề rộng chữ: đổi ngược để mép CSS trùng đúng vị trí mép sáng X
          var w = Math.max(1, t.r.width), f = Math.max(0, Math.min(1, (t.r.right + 0.15 * w - X) / (1.3 * w)));
          if (clock < wipe.t0) f = 0;
          if (f > 0 && !t.hit) {
            t.hit = true;
            t.el.classList.add('is-gilded');
            (t.el._klPaint || t.el).classList.add('is-wiping');
            burst(t.r.right, t.r.top + t.r.height / 2, small ? 6 : 10, true);
          }
          if (t.hit && f !== t.f) {
            t.f = f;
            if (f >= 1) goldWord(t.el); else (t.el._klPaint || t.el).style.setProperty('--kl-gild', f.toFixed(3));
          }
        });
        if (clock >= wipe.t0) {
          // quầng sáng theo mép đang dát + lá vàng bong ra
          wipe.lines.forEach(function (ln) {
            if (X < ln.l - 30 || X > ln.r + 30) return;
            var h = (ln.b - ln.t) * 1.5, w = Math.max(60, h * 0.5);
            g.globalAlpha = 0.42;
            g.drawImage(MIST, X - w / 2, ln.t - (h - (ln.b - ln.t)) / 2, w, h);
            g.globalAlpha = 0.9;
            g.drawImage(DOT, X - 9, ln.t + rand(0.15, 0.85) * (ln.b - ln.t) - 9, 18, 18);
          });
          wipe.flakeAcc += dt * (small ? 55 : 110);
          while (wipe.flakeAcc >= 1) {
            wipe.flakeAcc -= 1;
            var lns = wipe.lines.filter(function (ln) { return X >= ln.l - 10 && X <= ln.r + 10; });
            if (!lns.length) continue;
            var ln2 = lns[Math.floor(Math.random() * lns.length)];
            flake(X + rand(-6, 10), ln2.t + rand(0.1, 0.9) * (ln2.b - ln2.t));
          }
        }
        if (clock >= wipe.t0 + wipe.D) finishWipe();
      }
      // bừng sáng một nhịp khi dát xong
      if (bloomAt >= 0) {
        var u = (clock - bloomAt) / 0.9;
        if (u < 1) {
          live = 1;
          var tr = title.getBoundingClientRect(), cx = (wipe.xL + wipe.xR) / 2, cy = tr.top + tr.height / 2;
          var bw = (wipe.xR - wipe.xL) * (0.75 + 0.35 * u), bh = tr.height * (1.1 + 0.4 * u);
          g.globalAlpha = 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - u);
          g.drawImage(MIST, cx - bw / 2, cy - bh / 2, bw, bh);
        }
      }
      // lá vàng
      for (var i = flakes.length - 1; i >= 0; i--) {
        var f2 = flakes[i];
        f2.age += dt;
        if (f2.age >= f2.life) { flakes.splice(i, 1); continue; }
        live = 1;
        f2.vx *= Math.pow(0.18, dt); f2.vy = f2.vy * Math.pow(0.35, dt) + 170 * dt;
        f2.fl += f2.vf * dt; f2.a += f2.va * dt;
        f2.x += (f2.vx + Math.sin(f2.fl * 0.5) * f2.sway) * dt; f2.y += f2.vy * dt;
        var k = 1 - f2.age / f2.life, c = Math.abs(Math.cos(f2.fl)), sx = Math.max(0.12, c);
        g.globalAlpha = Math.min(1, f2.age * 8) * Math.min(1, k * 2.2);
        g.fillStyle = LEAF[Math.min(LEAF.length - 1, Math.floor(c * LEAF.length))];
        g.save(); g.translate(f2.x, f2.y); g.rotate(f2.a); g.scale(sx, 1);
        g.fillRect(-f2.s / 2, -f2.s * 0.38, f2.s, f2.s * 0.76);
        g.restore();
      }
      return live;
    }
    function drawPlume(dt) {
      var alive = 0, cx = 0, cy = 0;
      targets.forEach(function (t) { cx += t.r.left + t.r.width / 2; cy += t.r.top + t.r.height / 2; });
      cx /= targets.length; cy /= targets.length;
      for (var i = 0; i < plume.length; i++) {
        var f = plume[i];
        if (f.age < 0) {
          if (clock < f.delay) { alive++; continue; }
          readMouth();
          var dx = cx - mouth.x, dy = cy - mouth.y, L = Math.max(80, Math.hypot(dx, dy));
          var jx = mouth.dx, jy = mouth.dy, jl = Math.hypot(jx, jy);
          if (jl < 0.25) { jx = dx / L; jy = dy / L; } else { jx = jx / jl * 0.55 + dx / L * 0.45; jy = jy / jl * 0.55 + dy / L * 0.45; }
          f.x0 = mouth.x; f.y0 = mouth.y; f.dx = jx * L * f.reach; f.dy = jy * L * f.reach - 24; f.nx = -jy * L * 0.06 * f.side; f.ny = jx * L * 0.06 * f.side;
          f.age = 0;
        }
        if (f.age >= f.T) continue;
        alive++;
        f.age += dt;
        var u = Math.min(1, f.age / f.T), e = ease(u), sz = f.s0 + (f.s1 - f.s0) * e;
        g.globalAlpha = 0.46 * Math.min(1, u * 6) * Math.pow(1 - u, 1.5);
        g.drawImage(MIST, f.x0 + f.dx * e + f.nx * u - sz, f.y0 + f.dy * e + f.ny * u - sz, sz * 2, sz * 2);
      }
      return alive;
    }
    function frame(now) {
      if (done) return;
      var dt = Math.min(0.1, (now - last) / 1000) * slow; last = now; clock += dt;   // máy yếu (~10 khung/giây) vẫn đúng nhịp
      measure();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.lineCap = 'round';
      g.strokeStyle = '#c38f2e';
      var alive = drawPlume(dt);
      for (var pass = 0; pass < 2; pass++) {          // sương trước (dưới), kim tuyến sau (trên)
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i];
          if ((pass === 0) !== (p.type === 0)) continue;
          if (p.age < 0) { if (clock < p.delay) { alive++; continue; } emit(p); }
          if (p.age >= p.T) continue;
          alive++;
          p.age += dt;
          var u = Math.min(1, p.age / p.T), c = bez(p, ease(u), P0);
          if (p.type === 0) {
            g.globalAlpha = 0.55 * Math.min(1, u * 5) * (1 - u * u);
            g.drawImage(MIST, c.x - p.size, c.y - p.size, p.size * 2, p.size * 2);
          } else {
            var tw = 0.65 + 0.35 * Math.sin(clock * 18 + p.tw);
            var a = Math.min(1, u * 8) * (u > 0.92 ? (1 - u) / 0.08 : 1) * tw;
            // đuôi sao chổi thon dần: hai đoạn, đoạn xa mảnh và nhạt hơn
            var b1 = bez(p, ease(Math.max(0, u - 0.018)), P1), b2 = bez(p, ease(Math.max(0, u - 0.04)), P2);
            g.globalAlpha = a * 0.28; g.lineWidth = p.size * 0.45;
            g.beginPath(); g.moveTo(b2.x, b2.y); g.lineTo(b1.x, b1.y); g.stroke();
            g.globalAlpha = a * 0.6; g.lineWidth = p.size * 0.85;
            g.beginPath(); g.moveTo(b1.x, b1.y); g.lineTo(c.x, c.y); g.stroke();
            g.globalAlpha = a;
            if (p.type === 2) {
              var s = p.size * 8;
              g.save(); g.translate(c.x, c.y); g.rotate(p.spin * clock); g.drawImage(STAR, -s / 2, -s / 2, s, s); g.restore();
            } else {
              var d = p.size * 5.5;
              g.drawImage(DOT, c.x - d / 2, c.y - d / 2, d, d);
            }
          }
          if (p.age >= p.T && p.type !== 0) {
            if (p.wipe) { if (Math.random() < 0.35) burst(c.x, c.y, 2, false); }
            else if (!p.t.hit) { p.t.hit = true; gild(p.t.el, true); burst(c.x, c.y, small ? 7 : 12, true); }
            else if (Math.random() < 0.5) burst(c.x, c.y, 2, false);
          }
        }
      }
      alive += drawWipe(dt);
      for (var j = sparks.length - 1; j >= 0; j--) {
        var sp = sparks[j];
        sp.age += dt;
        if (sp.age >= sp.life) { sparks.splice(j, 1); continue; }
        alive++;
        sp.vx *= Math.pow(0.04, dt); sp.vy = sp.vy * Math.pow(0.04, dt) + 40 * dt;
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        var kk = 1 - sp.age / sp.life, dd = sp.size * 5 * (0.6 + 0.4 * kk);
        g.globalAlpha = kk;
        g.drawImage(DOT, sp.x - dd / 2, sp.y - dd / 2, dd, dd);
      }
      g.globalAlpha = 1;
      if (!alive && clock > 0.3) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    function finish() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      clearTimeout(guard);
      window.removeEventListener('resize', size);
      document.removeEventListener('visibilitychange', onHide);
      targets.forEach(function (t) { if (!t.hit && t.kind === 'nav') gild(t.el, true); });
      finishWipe();
      blessAll(false);
      cv.remove();
      running = null;
    }
    // tab bị ẩn giữa chừng (requestAnimationFrame ngừng): mạ vàng cho xong luôn; chốt chặn cuối nếu khung hình bị treo
    function onHide() { if (document.hidden) finish(); }
    document.addEventListener('visibilitychange', onHide);
    var guard = setTimeout(finish, (dur + 12) * 1000 / Math.max(0.02, slow));
    running = { finish: finish };
    measure();
    raf = requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- nối với rồng */
  var fallback = 0;
  function titleOnScreen() {
    if (!title) return false;
    var r = title.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }
  function onPhase(phase, detail) {
    clearTimeout(fallback);
    if (phase === 'breath') stream(detail && detail.duration);
    else if (phase === 'static' || phase === 'off') blessAll(false);
    else if (phase === 'idle' && !blessed && !running) blessAll(false);   // màn phun còn chạy thì để nó tự kết thúc
    else if (phase === 'waiting') {
      // 'waiting' = rồng chưa diễn vì banner chưa nằm trong khung nhìn. Mở trang giữa chừng (tiêu đề đã khuất): mạ vàng
      // ngay để navbar có lộc. Tiêu đề còn trên màn hình thì rồng sắp diễn: chờ, quá 4 giây vẫn chưa diễn mới mạ vàng.
      if (!titleOnScreen()) blessAll(false);
      else fallback = setTimeout(function () {
        var d = window.kimLongDragon;
        if (!d || d.phase === 'waiting') blessAll(false);
      }, 4000);
    }
  }
  document.addEventListener('kl:dragon', function (e) { onPhase(e.detail && e.detail.phase, e.detail); });
  if (window.kimLongDragon && window.kimLongDragon.phase) onPhase(window.kimLongDragon.phase, {});   // rồng đã lên tiếng trước
  // Trang chủ mà mô-đun rồng không chạy được (mất mạng tới CDN, trình duyệt cũ): không để tiêu đề + navbar thiếu lộc
  if (document.querySelector('[data-dragon-hero]')) {
    var arm = function () {
      fallback = setTimeout(function () { if (!window.kimLongDragon || !window.kimLongDragon.phase) blessAll(false); }, 15000);
    };
    if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm, { once: true });
  }
  // gỡ lỗi: ?kl-debug → window.__klBless (slow: hệ số thời gian màn phun; reset(): trả tiêu đề về navy để xem lại lần đầu)
  if (/[?&]kl-debug\b/.test(window.location.search)) {
    window.__klBless = {
      get slow() { return slow; }, set slow(v) { slow = v >= 0 ? +v : 1; },          // 0 = dừng hình
      stream: stream, blessAll: blessAll,
      reset: function () {
        if (running) running.finish();
        words.forEach(function (w) {
          var p = w._klPaint || w;
          w.classList.remove('is-gilded', 'is-arriving');
          p.classList.remove('is-gold', 'is-wiping');
          p.style.removeProperty('--kl-gild');
        });
        if (title) title.classList.remove('is-blessed', 'is-bloom', 'is-gilding', 'is-regild');
        blessed = false;
      }
    };
  }
})();
