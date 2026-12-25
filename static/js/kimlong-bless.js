/**
 * Kim Long – "Nhả ngọc phun châu": lửa vàng của rồng phủ lên tiêu đề hero + thanh menu, và ở lại.
 *
 * Vòng 9. Lửa, tia, lá vàng do static/js/dragon/breath.js vẽ (WebGL); file này chỉ đổi CHỮ và MENU đúng chỗ lửa đang quét,
 * theo mốc đọc từ kimLongDragon.wave() mỗi khung hình. Nghe sự kiện 'kl:dragon' của static/js/dragon/engine.js:
 *   charge                  → trời tối dần; tối quá nửa thì chữ trong banner đổi sang ngà (.kl-hero.is-night) để lúc nào cũng đọc rõ.
 *   breath                  → tiêu đề: lửa đi qua đâu, chữ hoá vàng nóng rồi nguội dần thành vàng ròng tới đó;
 *                             menu: từ thanh ngà thường → hoành phi sơn mài thếp vàng, lan theo mép lửa từ logo sang nút Menu;
 *                             bình minh lan tới chữ nào, chữ đó trở lại màu ban ngày; lan tới hai nút nổi (1900, Zalo) thì nút hoá vàng.
 *   (tab bị ẩn giữa lúc phun: cả rồng lẫn lớp này cùng dừng, hiện lại thì chạy tiếp)
 *   waiting / static / off  → không có màn phun (mở trang khi hero đã khuất, giảm chuyển động, không có WebGL): phủ vàng ngay.
 * Trạng thái giữ lại (kiểu dáng ở kimlong.css + home-kimlong.css):
 *   html.kl-blessed             menu – cả phiên, mọi trang ("lộc theo bạn"); base.html đặt sớm từ sessionStorage. Riêng trang chủ
 *                               khi rồng sắp diễn thì menu bắt đầu ở dạng thường (html.kl-show), phun xong mới hoá vàng.
 *   .kl-hero__title.is-blessed  tiêu đề vàng ròng.
 * Sau khi phun: glitter() rắc kim tuyến lấp lánh lên đúng nét chữ và viền vàng (canvas 2D nhỏ, 30 khung/giây, chỉ chạy khi nhìn
 * thấy), sáng rộ lên ở chỗ vệt sáng đang lướt qua.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('[data-kl-header]');
  var title = document.querySelector('.kl-hero__title');
  var hero = document.querySelector('[data-dragon-hero]');
  var KEY = 'kl-blessed';

  function remember() { try { window.sessionStorage.setItem(KEY, '1'); } catch (e) { /* chế độ riêng tư: bỏ qua */ } }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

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
  function goldWord(w, hot) {                       // chữ đã dát xong: vàng ròng, giữ nguyên (hot: còn nóng, nguội dần)
    var p = w._klPaint || w;
    p.classList.remove('is-wiping');
    p.style.removeProperty('--kl-gild');
    if (hot && !p.classList.contains('is-gold')) { p.classList.add('is-hot'); setTimeout(function () { p.classList.remove('is-hot'); }, 2300); }
    p.classList.add('is-gold');
  }
  function navTargets() {
    if (!header) return [];
    var list = [], add = function (el) { if (el) list.push(el); };
    add(header.querySelector('.kl-header__brand'));
    [].forEach.call(header.querySelectorAll('.kl-nav__item:not(.is-overflow):not([hidden]) .kl-nav__link'), add);
    add(header.querySelector('.kl-lang'));
    add(header.querySelector('.kl-header__hotline'));
    add(header.querySelector('.kl-header__menu-btn'));
    return list;
  }
  // vị trí ngang (0 trái → 1 phải) cho nhịp vệt sáng định kỳ: lan từ phía rồng (phải) sang trái
  function setWX(el, r) {
    r = r || el.getBoundingClientRect();
    el.style.setProperty('--kl-wx', clamp01((r.left + r.width / 2) / Math.max(1, window.innerWidth)).toFixed(3));
  }
  function openWord(el) {
    // khung che của hiệu ứng chữ trồi lên (overflow: hidden) cắt mất quầng sáng → chỉ mở khi chữ đã trồi xong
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

  /* ---------------------------------------------------------------- trời tối / trời sáng (màu chữ trong banner) */
  var nightEls = hero ? [].slice.call(hero.querySelectorAll('.kl-hero__title, .kl-hero__lead, .kl-hero__actions .kl-link, .kl-chooser__q, .kl-hero__cue')) : [];
  function night(on) {
    if (!hero) return;
    cancelAnimationFrame(dusk);
    hero.classList.toggle('is-night', !!on);
    nightEls.forEach(function (el) { el.classList.remove('is-day'); });
  }
  // Chữ navy và chữ ngà rõ ngang nhau khi trời tối cỡ 0,6. Đổi màu đúng lúc đó; đổi sớm hơn thì chữ ngà chìm vào nền ngà.
  var dusk = 0;
  function nightfall() {
    var d = window.kimLongDragon;
    cancelAnimationFrame(dusk);
    if (!d || !d.night || d.night() >= 0.6) night(true);
    else if (d.phase === 'charge') dusk = requestAnimationFrame(nightfall);
  }

  /* ---------------------------------------------------------------- phủ vàng xong */
  var blessed = false;
  function blessAll(hot) {
    words.forEach(function (w) { setWX(w._klPaint || w); w.classList.add('is-gilded'); openWord(w); goldWord(w, hot); });
    navTargets().forEach(function (el) { setWX(el); el.classList.add('is-gilded'); });
    if (header) { header.classList.remove('is-lacquering'); header.style.removeProperty('--kl-lac'); }
    root.classList.add('kl-blessed');
    root.classList.remove('kl-show');
    if (title) { title.classList.remove('is-gilding'); title.classList.add('is-blessed'); }
    remember();
    if (!blessed) { blessed = true; motes(); glitters(); }
    document.dispatchEvent(new CustomEvent('kl:blessed'));
  }

  // bụi vàng bay lên chậm từ tiêu đề đã dát (CSS lặp vô hạn, không tốn JS)
  function motes() {
    if (reduce || !title || title.querySelector('.kl-mote')) return;
    var n = window.innerWidth < 720 ? 6 : 12;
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

  // Trang khác trong cùng phiên: menu đã thếp vàng từ <head> → thêm nhịp vệt sáng theo vị trí + kim tuyến
  function primeHeader() {
    if (!header || !root.classList.contains('kl-blessed')) return;
    navTargets().forEach(function (el) { setWX(el); el.classList.add('is-gilded'); });
    if (!title) glitters();
  }
  var rz = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      navTargets().forEach(function (el) { if (root.classList.contains('kl-blessed')) { el.classList.add('is-gilded'); setWX(el); } });
      words.forEach(function (el) { if (el.classList.contains('is-gilded')) setWX(el._klPaint || el); });
    }, 160);
  });

  /* ---------------------------------------------------------------- kim tuyến lấp lánh trên nét chữ và viền vàng
     Mỗi vùng (tiêu đề, menu) một canvas nhỏ. Hạt li ti nhấp nháy + vài ngôi sao tia dài; điểm sáng chọn ngay trên nét chữ
     (tô lại chữ vào canvas ẩn rồi lấy mẫu điểm ảnh), nên trông như chính mặt vàng đang bắt sáng. */
  function sprite(size, draw) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size / 2); return c;
  }
  // sao tia mảnh: tia dài thon + tia chéo ngắn + lõi trắng + quầng. ray: màu tia (nền ngà cần vàng đậm mới thấy, nền sơn mài thì kem)
  function starSprite(ray, halo) {
    return sprite(192, function (g, h) {
      var r = g.createRadialGradient(h, h, 0, h, h, h * 0.42);
      r.addColorStop(0, halo[0]); r.addColorStop(0.35, halo[1]); r.addColorStop(1, halo[2]);
      g.fillStyle = r; g.fillRect(0, 0, h * 2, h * 2);
      var blade = function (len, w, col) {
        [0, 1, 2, 3].forEach(function (q) {
          g.save(); g.translate(h, h); g.rotate(q * Math.PI / 2);
          var l = g.createLinearGradient(0, 0, len, 0); l.addColorStop(0, col[0]); l.addColorStop(0.4, col[1]); l.addColorStop(1, col[2]);
          g.fillStyle = l; g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(len * 0.12, -w, len, 0); g.quadraticCurveTo(len * 0.12, w, -w, 0); g.fill(); g.restore();
        });
      };
      g.save(); g.translate(h, h); g.rotate(Math.PI / 4); g.translate(-h, -h); blade(h * 0.36, h * 0.030, ray); g.restore();
      blade(h * 0.98, h * 0.058, ray);
      blade(h * 0.52, h * 0.028, ['rgba(255,255,250,1)', 'rgba(255,252,238,.9)', 'rgba(255,248,224,0)']);
      var c = g.createRadialGradient(h, h, 0, h, h, h * 0.10); c.addColorStop(0, 'rgba(255,255,252,1)'); c.addColorStop(0.45, 'rgba(255,252,236,.95)'); c.addColorStop(1, 'rgba(255,240,196,0)');
      g.fillStyle = c; g.fillRect(0, 0, h * 2, h * 2);
    });
  }
  var DAYSTAR, LACSTAR;
  function clampRoom(room, M) { return Math.max(0, Math.min(M, Math.floor(room))); }
  function field(host, opt) {
    var cv = document.createElement('canvas'), g = cv.getContext('2d'), M = opt.margin, ML = 0, MR = 0, W = 0, H = 0, dpr = 1, pts = [], items = [], acc = 0, acc2 = 0, last = 0, seen = true, raf = 0, dead = false;
    cv.className = 'kl-glitter ' + opt.name; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    function layout() {
      // lề hai bên không được thò khỏi mép phải khung nhìn (nếu không trang rộng ra, nút gọi + Zalo trên điện thoại bị đẩy lệch)
      ML = opt.flush ? 0 : M; MR = opt.flush ? 0 : clampRoom(document.documentElement.clientWidth - host.getBoundingClientRect().right, M);
      W = host.clientWidth + ML + MR; H = host.clientHeight + 2 * M; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.cssText = 'left:' + -ML + 'px;top:' + -M + 'px;width:' + W + 'px;height:' + H + 'px';
      pts = opt.points(W, H, M, ML) || [];
    }
    function near(x) {                               // một điểm trên nét chữ gần cột x (vệt sáng đang đi qua)
      for (var i = 0; i < 14; i++) { var p = pts[Math.floor(Math.random() * pts.length)]; if (p && Math.abs(p[0] - x) < 26) return p; }
      return null;
    }
    function add(p, big, k) {
      if (!p || items.length > 120) return;
      items.push({ x: p[0], y: p[1], big: big, age: 0, life: big ? rand(0.8, 1.5) : rand(0.28, 0.75), s: (big ? rand(0.5, 1) * opt.star : rand(1.1, 2.5) * opt.dot) * (k || 1), r: rand(-0.3, 0.3), vr: rand(-0.35, 0.35) });
    }
    function frame(now) {
      raf = 0; if (dead) return;
      if (seen && !document.hidden) raf = requestAnimationFrame(frame);
      if (window.kimLongBeat ? !window.kimLongBeat(now) : now - last < 30) return;     // 30 lần/giây, chung nhịp với rồng (kimlong.js)
      var dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!pts.length) return;
      for (acc += opt.rate * dt; acc >= 1; acc--) add(pts[Math.floor(Math.random() * pts.length)], false);
      for (acc2 += opt.stars * dt; acc2 >= 1; acc2--) add(pts[Math.floor(Math.random() * pts.length)], true);
      var xs = opt.sheen ? opt.sheen(ML) : null;      // chỗ vệt sáng đang lướt: rộ thêm kim tuyến
      if (xs) for (var q = 0; q < xs.length; q++) { for (var c = 0; c < 2; c++) add(near(xs[q]), false, 1.25); if (Math.random() < 0.16) add(near(xs[q]), true, 0.85); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (var i = items.length - 1; i >= 0; i--) {
        var t = items[i]; t.age += dt; var u = t.age / t.life;
        if (u >= 1) { items.splice(i, 1); continue; }
        var b = u < 0.3 ? u / 0.3 : Math.pow(1 - (u - 0.3) / 0.7, 1.4);
        if (t.big) {
          var s = t.s * (0.4 + 0.6 * b);
          g.globalAlpha = Math.min(1, b * 1.15); g.save(); g.translate(t.x, t.y); g.rotate(t.r + t.vr * t.age); g.drawImage(opt.img(), -s, -s, 2 * s, 2 * s); g.restore();
        } else {
          g.globalAlpha = b; g.fillStyle = opt.speck;
          g.beginPath(); g.moveTo(t.x, t.y - t.s * 1.5); g.lineTo(t.x + t.s * 0.55, t.y); g.lineTo(t.x, t.y + t.s * 1.5); g.lineTo(t.x - t.s * 0.55, t.y); g.fill();
          g.beginPath(); g.moveTo(t.x - t.s * 1.5, t.y); g.lineTo(t.x, t.y + t.s * 0.55); g.lineTo(t.x + t.s * 1.5, t.y); g.lineTo(t.x, t.y - t.s * 0.55); g.fill();
        }
      }
      g.globalAlpha = 1;
    }
    function wake() { if (!raf && seen && !dead && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; wake(); }).observe(cv);
    document.addEventListener('visibilitychange', wake);
    var t = 0, again = function () { clearTimeout(t); t = setTimeout(layout, 220); };
    window.addEventListener('resize', again);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', again);     // font web về sau: chữ đổi bề rộng, rải lại cho trúng nét
    layout(); wake();
    return { layout: layout, burst: function (n) { for (var i = 0; i < n; i++) add(pts[Math.floor(Math.random() * pts.length)], i % 5 === 0); } };
  }
  // tô chữ vào canvas ẩn, trả về các điểm nằm trên nét chữ (toạ độ trong canvas kim tuyến)
  function inkPoints(els, W, H, box, M, want, ML) {
    var c = document.createElement('canvas'), k = 0.5; c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    var g = c.getContext('2d', { willReadFrequently: true }); g.scale(k, k); g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
    els.forEach(function (el) {
      var cs = getComputedStyle(el), r = el.getBoundingClientRect(), txt = (el.childNodes[0] && el.childNodes[0].nodeType === 3 ? el.childNodes[0].data : el.textContent).trim();
      if (!r.width || !txt) return;
      g.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      var m = g.measureText(txt), asc = m.fontBoundingBoxAscent || r.height * 0.8, dsc = m.fontBoundingBoxDescent || r.height * 0.2, pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
      g.fillText(txt, r.left - box.left + ML + (parseFloat(cs.paddingLeft) || 0), r.top - box.top + M + pt + (r.height - pt - pb - asc - dsc) / 2 + asc);
    });
    var d = g.getImageData(0, 0, c.width, c.height).data, out = [], tries = want * 60;
    while (out.length < want && tries-- > 0) {
      var x = Math.floor(Math.random() * c.width), y = Math.floor(Math.random() * c.height);
      if (d[4 * (y * c.width + x) + 3] > 140) out.push([x / k, y / k]);
    }
    return out;
  }
  // vệt sáng CSS (hoạt ảnh tên name) đang ở đâu trên từng phần tử → toạ độ x trong canvas kim tuyến
  function sheenAt(els, name, share, ease, box, M) {
    var out = [];
    els.forEach(function (el) {
      var an = el.getAnimations ? el.getAnimations().filter(function (a) { return a.animationName === name; })[0] : null;
      if (!an || an.currentTime === null) return;
      var tm = an.effect.getComputedTiming(), p = tm.progress;
      if (p === null || p <= 0 || p >= share) return;
      var r = el.getBoundingClientRect(), e = ease(p / share);
      out.push(r.left - box.left + M + r.width * (1.25 - 1.5 * e));       // vệt sáng đi từ phải sang trái
    });
    return out;
  }
  function inOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  var fields = {};
  function glitters() {
    if (reduce || !window.requestAnimationFrame) return;
    DAYSTAR = DAYSTAR || starSprite(['rgba(236,184,78,1)', 'rgba(224,168,60,.85)', 'rgba(214,156,50,0)'], ['rgba(255,240,196,.95)', 'rgba(240,196,96,.42)', 'rgba(226,176,72,0)']);
    LACSTAR = LACSTAR || starSprite(['rgba(255,240,200,1)', 'rgba(255,222,150,.8)', 'rgba(246,206,120,0)'], ['rgba(255,246,218,.95)', 'rgba(255,214,128,.40)', 'rgba(240,190,90,0)']);
    var phone = window.innerWidth < 720;
    if (title && !fields.title) {
      var paints = words.map(function (w) { return w._klPaint || w; });
      fields.title = field(title, { name: 'kl-glitter--title', margin: 56, rate: phone ? 14 : 38, stars: phone ? 1.6 : 3.4, star: phone ? 30 : 54, dot: phone ? 1 : 1.45, speck: '#fffbe9', img: function () { return DAYSTAR; },
        points: function (W, H, M, ML) { return inkPoints(paints, W, H, title.getBoundingClientRect(), M, 900, ML); },
        sheen: function (M) { return sheenAt(paints, 'kl-title-sheen', 0.24, inOut, title.getBoundingClientRect(), M); } });
    }
    if (header && !fields.header) {
      fields.header = field(header, { name: 'kl-glitter--header', margin: 18, flush: true, rate: phone ? 9 : 26, stars: phone ? 1.1 : 2.6, star: phone ? 18 : 27, dot: 0.95, speck: '#fff7dc', img: function () { return LACSTAR; },
        points: function (W, H, M, ML) {
          var box = header.getBoundingClientRect(), txt = [].slice.call(header.querySelectorAll('.kl-nav__item:not(.is-overflow):not([hidden]) .kl-nav__text')).filter(function (e) { return e.offsetWidth; }), out = inkPoints(txt, W, H, box, M, 220, ML);
          for (var i = 0; i < 170; i++) out.push([rand(0, W), H - M + rand(-3, 7)]);                       // viền vảy vàng dưới thanh menu
          ['.kl-header__brand', '.kl-header__hotline', '.kl-header__menu-btn'].forEach(function (s) {
            var el = header.querySelector(s), r = el && el.getBoundingClientRect(); if (!r || !r.width) return;
            for (var j = 0; j < 26; j++) out.push([r.left - box.left + ML + rand(0.04, 0.96) * r.width, r.top - box.top + M + rand(0.12, 0.88) * r.height]);
          });
          return out;
        } });
    }
  }

  /* ---------------------------------------------------------------- màn phun: đi theo mép lửa */
  var running = null;
  function follow(durationMs) {
    var d = window.kimLongDragon;
    if (reduce || !d || !d.wave || !d.wave()) { night(false); blessAll(true); return; }
    if (running) running.finish();
    var again = blessed, done = false, raf = 0, nav = navTargets(), dock = [].slice.call(document.querySelectorAll('.kl-quick__btn'));
    var paint = words.map(function (w) { setWX(w._klPaint || w); return { el: w, p: w._klPaint || w, f: -1 }; });
    if (title) { title.classList.add('is-gilding'); title.classList.toggle('is-regild', again); }     // diễn lại: chữ đã vàng, lửa chỉ lướt qua
    if (header && !again) header.classList.add('is-lacquering');
    var bloomed = false, litNav = false;
    function apply(o) {
      if (o.titleX !== null) paint.forEach(function (t) {
        var r = t.p.getBoundingClientRect(), w = Math.max(1, r.width);
        // --kl-gild 0 → 1 đưa mép CSS từ 115% về −15% bề rộng chữ: đổi ngược để mép CSS trùng đúng mép lửa
        var f = o.dir < 0 ? (r.right + 0.15 * w - o.titleX) / (1.3 * w) : (o.titleX - r.left + 0.15 * w) / (1.3 * w);
        f = clamp01(f);
        if (f <= 0 || f === t.f) return;
        t.f = f; t.el.classList.add('is-gilded'); openWord(t.el);
        if (f >= 1) goldWord(t.el, !again); else if (!t.p.classList.contains('is-gold') || again) { t.p.classList.add('is-wiping'); t.p.style.setProperty('--kl-gild', f.toFixed(3)); }
      });
      if (o.title >= 1 && title && !bloomed) {
        bloomed = true; title.classList.remove('is-gilding', 'is-regild'); title.classList.add('is-blessed', 'is-bloom');
        setTimeout(function () { title.classList.remove('is-bloom'); }, 2100);
      }
      if (header && o.navX !== null && o.nav > 0) {
        var hr = header.getBoundingClientRect();
        if (!again) header.style.setProperty('--kl-lac', (o.navX - hr.left).toFixed(0) + 'px');
        nav.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (el._klHit || o.navX < r.left + r.width * 0.5) return;
          el._klHit = true; el.classList.add('is-gilded'); setWX(el, r); flash(el);
        });
        if (o.nav >= 1 && !litNav) { litNav = true; root.classList.add('kl-blessed'); header.classList.remove('is-lacquering'); header.style.removeProperty('--kl-lac'); header.classList.add('is-fresh'); setTimeout(function () { header.classList.remove('is-fresh'); }, 2600); }
      }
      if (o.dawnR > 0) nightEls.forEach(function (el) {              // bình minh lan tới đâu, chữ về màu ban ngày tới đó
        if (el.classList.contains('is-day')) return;
        var r = el.getBoundingClientRect(), dx = Math.max(r.left - o.mx, 0, o.mx - r.right), dy = Math.max(r.top - o.my, 0, o.my - r.bottom);
        if (Math.hypot(dx, dy) + 0.35 * r.width < o.dawnR) el.classList.add('is-day');
      });
      if (o.dawnR > 0) dock.forEach(function (el) {                  // hai nút nổi: bình minh chạm tới thì hoá vàng (cùng chất liệu với thanh menu)
        var r = el.getBoundingClientRect();
        if (el._klHit || Math.hypot(r.left + r.width / 2 - o.mx, r.top + r.height / 2 - o.my) > o.dawnR) return;
        el._klHit = true; el.classList.add('is-gilded'); flash(el);
      });
      if (o.dawn >= 1) finish();
    }
    function frame() {
      if (done) return;
      var o = window.kimLongDragon.wave();
      if (o) apply(o); else if (!o && raf > 1) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    function finish() {
      if (done) return;
      done = true; cancelAnimationFrame(raf); clearInterval(guard);
      nav.concat(dock).forEach(function (el) { el._klHit = false; });
      if (title) { title.classList.remove('is-regild'); }
      night(false); running = null;
      blessAll(false);
    }
    // Tab bị ẩn: rồng dừng đồng hồ, lớp này dừng theo (không có khung hình) – hiện lại thì cả hai chạy tiếp từ chỗ cũ.
    // Chốt chặn khi khung hình bị treo: chỉ đếm thời gian tab đang hiện, quá (thời lượng + 6 giây) thì phủ vàng cho xong.
    var shownMs = 0, guard = setInterval(function () {
      if (!document.hidden) shownMs += 500;
      if (shownMs > (durationMs || 3000) + 6000) finish();
    }, 500);
    running = { finish: finish, apply: apply };
    raf = requestAnimationFrame(frame);
  }
  function flash(el) {
    el.classList.remove('is-arriving'); void el.offsetWidth; el.classList.add('is-arriving');
    clearTimeout(el._klArrive); el._klArrive = setTimeout(function () { el.classList.remove('is-arriving'); }, 1900);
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
    if (phase === 'charge') nightfall();
    // 'loading' = mô-đun rồng đã chạy, đang tải mô hình (3,7 MB): chờ, để mạng chậm thì menu cũng không hoá vàng trước khi rồng phun
    else if (phase === 'loading') fallback = setTimeout(function () { if (window.kimLongDragon.phase === 'loading') blessAll(false); }, 45000);
    else if (phase === 'breath') follow(detail && detail.duration);
    else if (phase === 'static' || phase === 'off') { night(false); blessAll(false); }
    else if (phase === 'idle') { if (!running) { night(false); if (!blessed) blessAll(false); } }   // màn phun còn chạy thì để nó tự kết thúc
    else if (phase === 'waiting') {
      // 'waiting' = rồng chưa diễn vì banner chưa nằm trong khung nhìn. Mở trang giữa chừng (tiêu đề đã khuất): phủ vàng ngay để menu
      // có lộc. Tiêu đề còn trên màn hình thì rồng sắp diễn: chờ, quá 4 giây vẫn chưa diễn mới phủ vàng.
      if (!titleOnScreen()) blessAll(false);
      else fallback = setTimeout(function () {
        var d = window.kimLongDragon;
        if (!d || d.phase === 'waiting') blessAll(false);
      }, 4000);
    }
  }
  primeHeader();
  if (reduce && hero) blessAll(false);          // giảm chuyển động: vàng hiện ngay, không đợi tải mô hình rồng
  document.addEventListener('kl:dragon', function (e) { onPhase(e.detail && e.detail.phase, e.detail); });
  if (window.kimLongDragon && window.kimLongDragon.phase) onPhase(window.kimLongDragon.phase, {});   // rồng đã lên tiếng trước
  // Trang chủ mà mô-đun rồng không chạy được (mất mạng tới CDN, trình duyệt cũ): không để tiêu đề + menu thiếu lộc
  if (hero) {
    var arm = function () {
      if (window.kimLongDragon && window.kimLongDragon.phase) return;
      fallback = setTimeout(function () { if (!window.kimLongDragon || !window.kimLongDragon.phase) blessAll(false); }, 15000);
    };
    if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm, { once: true });
  }
  // gỡ lỗi: ?kl-debug → window.__klBless (reset(): trả tiêu đề + menu về dạng thường để xem lại lần đầu)
  if (/[?&]kl-debug\b/.test(window.location.search)) {
    window.__klBless = {
      blessAll: blessAll, night: night, follow: follow, glitters: glitters, fields: fields, get running() { return running; },
      reset: function () {
        if (running) running.finish();
        words.forEach(function (w) {
          var p = w._klPaint || w;
          w.classList.remove('is-gilded'); p.classList.remove('is-gold', 'is-wiping', 'is-hot'); p.style.removeProperty('--kl-gild');
        });
        navTargets().concat([].slice.call(document.querySelectorAll('.kl-quick__btn'))).forEach(function (el) { el.classList.remove('is-gilded', 'is-arriving'); });
        if (title) title.classList.remove('is-blessed', 'is-bloom', 'is-gilding', 'is-regild');
        root.classList.remove('kl-blessed'); root.classList.add('kl-show'); night(false);
        blessed = false;
      }
    };
  }
})();
