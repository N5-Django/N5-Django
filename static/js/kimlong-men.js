/**
 * Kim Long – thanh menu "men rạn" (góp ý giảng viên và ý tưởng của Đô, 25/12/2026).
 *
 * Mở trang chủ, thanh menu khoác một lớp men sứ trắng. Rồng cất cánh lướt ngang qua, gió làm lớp men rạn chỉ vàng rồi vỡ dần đúng theo chỗ rồng
 * đang bay, lộ ra tấm sơn mài xanh navy chữ vàng bên dưới. Màu xanh giữ cả phiên, mọi trang ("lộc theo bạn").
 *   – Các mảnh vỡ vẽ chung cảnh 3D với rồng (static/js/dragon/manh-vo.js) nên mảnh nào bay sau lưng rồng thì khuất sau rồng. File này lo phần trang:
 *     san()  chụp thanh menu trắng thành ảnh để dán lên các mảnh;
 *     che()  đổi thanh menu thật sang xanh, đúng khung hình các mảnh vừa phủ kín lên trên nên mắt không thấy chỗ nối;
 *     sang() chữ nào vừa lộ ra thì loé vàng rồi dịu lại.
 *   – Không có màn bay (giảm chuyển động, không có WebGL, mạng quá chậm, đã cuộn trang, đang mở bảng menu): lớp men tự tan, không vỡ.
 * Trạng thái trên <html>: kl-show = đang khoác men trắng (home.html đặt sớm) · kl-blessed = sơn mài xanh (base.html đặt sớm từ sessionStorage) ·
 * kl-duoi = rồng đang bay, thanh menu nằm dưới rồng · kl-men-tan = lớp men đang tan. Kiểu dáng ở kimlong.css.
 * Sau đó glitter() rắc kim tuyến lấp lánh lên nét chữ và viền vàng của thanh menu (canvas 2D nhỏ, 30 khung/giây, chỉ chạy khi nhìn thấy).
 */
(function () {
  'use strict';
  var root = document.documentElement, header = document.querySelector('[data-kl-header]'), hero = document.querySelector('[data-dragon-hero]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, KEY = 'kl-blessed';
  if (!header) return;
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ---------------------------------------------------------------- các mục trên thanh menu */
  function muc() {
    return [].slice.call(header.querySelectorAll('.kl-header__brand, .kl-nav__item:not(.is-overflow):not([hidden]) > .kl-nav__link, .kl-lang, .kl-header__menu-btn')).filter(function (e) { return e.offsetWidth; });
  }
  // vị trí ngang (0 trái → 1 phải): vệt sáng định kỳ lan từ phía rồng (phải) sang trái
  function viTri() {
    muc().forEach(function (el) { var r = el.getBoundingClientRect(); el.style.setProperty('--kl-wx', Math.min(1, Math.max(0, (r.left + r.width / 2) / Math.max(1, window.innerWidth))).toFixed(3)); });
  }

  /* ---------------------------------------------------------------- đổi sang sơn mài */
  function lat() {
    viTri(); root.classList.add('kl-blessed'); root.classList.remove('kl-show');
    try { window.sessionStorage.setItem(KEY, '1'); } catch (e) { /* chế độ riêng tư: bỏ qua */ }
  }
  var daXong = false;
  function xong() {                                 // lớp men đã vỡ (hoặc tan) hết
    if (daXong) return; daXong = true; clearTimeout(cho); kimTuyen();
    document.dispatchEvent(new CustomEvent('kl:blessed'));
  }
  function tan() {                                  // không có màn bay: lớp men tan dần
    if (root.classList.contains('kl-show')) {
      lat();
      if (!reduce) { root.classList.add('kl-men-tan'); setTimeout(function () { root.classList.remove('kl-men-tan'); }, 900); }
    } else if (!root.classList.contains('kl-blessed')) lat();
    xong();
  }
  function sang(el) {
    el.classList.remove('is-arriving'); void el.offsetWidth; el.classList.add('is-arriving');
    clearTimeout(el._klArrive); el._klArrive = setTimeout(function () { el.classList.remove('is-arriving'); }, 1500);
  }

  /* ---------------------------------------------------------------- chụp thanh menu trắng: vẽ lại đúng những gì trình duyệt đang hiện */
  var vien = null, logo = null, logoHong = false;
  function nap() {                                  // nạp sẵn viền vảy sứ, logo (logo có thể nằm ở Cloudinary: phải xin phép CORS mới dán lên mảnh vỡ được)
    var m = /url\("?([^")]+)"?\)/.exec(getComputedStyle(header.querySelector('.kl-header__bar'), '::before').backgroundImage || '');
    if (m) { vien = new Image(); vien.src = m[1]; }
    var i = header.querySelector('.kl-header__brand img'); if (!i) return;
    logo = new Image(); if (new URL(i.currentSrc || i.src, location.href).origin !== location.origin) logo.crossOrigin = 'anonymous';
    logo.onerror = function () { logoHong = true; }; logo.src = i.currentSrc || i.src;
  }
  function chup() {
    var bar = header.querySelector('.kl-header__bar'), R = header.getBoundingClientRect(), cs = getComputedStyle(bar, '::before');
    var W = R.width, le = Math.max(0, -parseFloat(cs.bottom) || 0), H = R.height + le, d = Math.min(2, window.devicePixelRatio || 1, 4096 / W);
    var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(W * d); c.height = Math.round(H * d); g.scale(c.width / W, c.height / H);
    // men: dải màu --kl-men của tokens.css + viền vảy sứ
    var lg = g.createLinearGradient(0, 0, 0, R.height), re = /(#[0-9a-f]{3,8})\s+([\d.]+)%/gi, m, men = cs.getPropertyValue('--kl-men');
    while ((m = re.exec(men))) lg.addColorStop(+m[2] / 100, m[1]);
    g.fillStyle = lg; g.fillRect(0, 0, W, R.height);
    var co = /([\d.]+)px ([\d.]+)px/.exec(cs.backgroundSize) || [0, 26, 16], vw = +co[1], vh = +co[2];
    // vẽ chồng ba lượt cho mép vảy đục hẳn: viền vàng cùng dáng nằm ngay bên dưới không lộ ra
    if (vien && vien.complete && vien.naturalWidth) for (var x = W / 2 - vw / 2 - Math.ceil(W / 2 / vw) * vw; x < W; x += vw) for (var lan = 0; lan < 3; lan++) g.drawImage(vien, x, H - vh, vw, vh);
    (function ve(el) {
      var s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || el.classList.contains('kl-nav__panel')) return;
      var r = el.getBoundingClientRect(), x = r.left - R.left, y = r.top - R.top; if (!r.width || !r.height) return;
      if (el.tagName === 'IMG') { if (logo && !logoHong && logo.complete && logo.naturalWidth) g.drawImage(logo, x, y, r.width, r.height); return; }
      if (el.tagName.toLowerCase() === 'svg') {
        var v = el.viewBox.baseVal; g.save(); g.translate(x, y); g.scale(r.width / v.width, r.height / v.height);
        [].forEach.call(el.querySelectorAll('path'), function (p) { var q = getComputedStyle(p); g.strokeStyle = q.stroke; g.lineWidth = parseFloat(q.strokeWidth) || 1; g.stroke(new Path2D(p.getAttribute('d'))); }); g.restore(); return;
      }
      if (!/rgba\(.*, 0\)|transparent/.test(s.backgroundColor)) {
        var bo = Math.min(parseFloat(s.borderTopLeftRadius) || 0, r.height / 2, r.width / 2);
        g.fillStyle = s.backgroundColor; g.beginPath(); g.moveTo(x + bo, y); g.arcTo(x + r.width, y, x + r.width, y + r.height, bo); g.arcTo(x + r.width, y + r.height, x, y + r.height, bo); g.arcTo(x, y + r.height, x, y, bo); g.arcTo(x, y, x + r.width, y, bo); g.closePath(); g.fill();
      }
      var cat = s.overflowX === 'hidden'; if (cat) { g.save(); g.beginPath(); g.rect(x, y, r.width, r.height); g.clip(); }
      [].forEach.call(el.childNodes, function (n) {
        if (n.nodeType === 1) { ve(n); return; } var chu = n.nodeType === 3 ? n.data.trim() : ''; if (!chu) return;
        var rg = document.createRange(); rg.selectNodeContents(n); var b = rg.getClientRects()[0]; if (!b) return;
        g.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; g.fillStyle = s.color; g.textBaseline = 'alphabetic';
        if ('letterSpacing' in g) g.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
        var o = g.measureText(chu), a = o.fontBoundingBoxAscent || b.height * .8, z = o.fontBoundingBoxDescent || b.height * .2;
        g.fillText(chu, b.left - R.left, b.top - R.top + (b.height - a - z) / 2 + a);
      });
      if (cat) g.restore();
    })(bar);
    g.getImageData(0, 0, 1, 1);                     // ảnh logo bị chặn CORS thì ném lỗi ở đây
    return { anh: c, w: W, h: H, muc: muc().map(function (el) { var r = el.getBoundingClientRect(); return { el: el, l: r.left, r: r.right }; }) };
  }
  function san() {                                  // engine.js hỏi lúc rồng sắp bay; null = lần này không có màn vỡ
    if (reduce || daXong || !root.classList.contains('kl-show') || window.scrollY > 2 || header.querySelector('.kl-nav__item.has-sub:hover, .kl-nav__item.is-open, .kl-nav__item:focus-within')) return null;
    try { return chup(); } catch (e) { if (logoHong) return null; logoHong = true; try { return chup(); } catch (e2) { return null; } }
  }

  /* ---------------------------------------------------------------- thanh menu nằm dưới rồng trong lúc rồng bay ngang */
  function che() { duoi(true); lat(); }
  function duoi(on) { root.classList.toggle('kl-duoi', !!on && window.scrollY <= 2 && !document.body.classList.contains('kl-menu-open')); }
  window.addEventListener('scroll', function () { if (window.scrollY > 2) duoi(false); }, { passive: true });
  ['pointerover', 'focusin', 'click'].forEach(function (k) { header.addEventListener(k, function (e) { if (e.target.closest('.has-sub, .kl-header__menu-btn')) duoi(false); }); });     // khách mở bảng menu: bảng phải nằm trên cùng

  /* ---------------------------------------------------------------- kim tuyến lấp lánh trên nét chữ và viền vàng của thanh menu */
  // sao tia mảnh: tia dài thon + tia chéo ngắn + lõi trắng + quầng
  var SAO = null;
  function saoTia() {
    var c = document.createElement('canvas'), g = c.getContext('2d'), h = 96; c.width = c.height = 192;
    var r = g.createRadialGradient(h, h, 0, h, h, h * 0.42); r.addColorStop(0, 'rgba(255,246,218,.95)'); r.addColorStop(0.35, 'rgba(255,214,128,.40)'); r.addColorStop(1, 'rgba(240,190,90,0)');
    g.fillStyle = r; g.fillRect(0, 0, h * 2, h * 2);
    function tia(len, w, col) {
      [0, 1, 2, 3].forEach(function (q) {
        g.save(); g.translate(h, h); g.rotate(q * Math.PI / 2);
        var l = g.createLinearGradient(0, 0, len, 0); l.addColorStop(0, col[0]); l.addColorStop(0.4, col[1]); l.addColorStop(1, col[2]);
        g.fillStyle = l; g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(len * 0.12, -w, len, 0); g.quadraticCurveTo(len * 0.12, w, -w, 0); g.fill(); g.restore();
      });
    }
    var vang = ['rgba(255,240,200,1)', 'rgba(255,222,150,.8)', 'rgba(246,206,120,0)'];
    g.save(); g.translate(h, h); g.rotate(Math.PI / 4); g.translate(-h, -h); tia(h * 0.36, h * 0.030, vang); g.restore();
    tia(h * 0.98, h * 0.058, vang); tia(h * 0.52, h * 0.028, ['rgba(255,255,250,1)', 'rgba(255,252,238,.9)', 'rgba(255,248,224,0)']);
    var k = g.createRadialGradient(h, h, 0, h, h, h * 0.10); k.addColorStop(0, 'rgba(255,255,252,1)'); k.addColorStop(0.45, 'rgba(255,252,236,.95)'); k.addColorStop(1, 'rgba(255,240,196,0)');
    g.fillStyle = k; g.fillRect(0, 0, h * 2, h * 2); return c;
  }
  // các điểm nằm đúng trên nét chữ (tô chữ vào canvas ẩn rồi lấy mẫu điểm ảnh) và trên viền vảy, logo, nút Menu
  function diemSang(W, H, M) {
    var box = header.getBoundingClientRect(), k = 0.5, c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    var g = c.getContext('2d', { willReadFrequently: true }); g.scale(k, k); g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
    [].forEach.call(header.querySelectorAll('.kl-nav__item:not(.is-overflow):not([hidden]) > .kl-nav__link .kl-nav__text'), function (el) {
      var cs = getComputedStyle(el), r = el.getBoundingClientRect(), txt = el.textContent.trim(); if (!r.width || !txt) return;
      g.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var m = g.measureText(txt), a = m.fontBoundingBoxAscent || r.height * 0.8, d = m.fontBoundingBoxDescent || r.height * 0.2, pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
      g.fillText(txt, r.left - box.left, r.top - box.top + M + pt + (r.height - pt - pb - a - d) / 2 + a);
    });
    var px = g.getImageData(0, 0, c.width, c.height).data, out = [], thu = 220 * 60;
    while (out.length < 220 && thu-- > 0) { var x = Math.floor(Math.random() * c.width), y = Math.floor(Math.random() * c.height); if (px[4 * (y * c.width + x) + 3] > 140) out.push([x / k, y / k]); }
    for (var i = 0; i < 170; i++) out.push([rand(0, W), H - M + rand(-3, 7)]);
    ['.kl-header__brand', '.kl-header__menu-btn'].forEach(function (s) {
      var el = header.querySelector(s), r = el && el.getBoundingClientRect(); if (!r || !r.width) return;
      for (var j = 0; j < 26; j++) out.push([r.left - box.left + rand(0.04, 0.96) * r.width, r.top - box.top + M + rand(0.12, 0.88) * r.height]);
    });
    return out;
  }
  var daRac = false;
  function kimTuyen() {
    if (reduce || daRac) return; daRac = true; SAO = saoTia();
    var phone = window.innerWidth < 720, M = 18, cv = document.createElement('canvas'), g = cv.getContext('2d'), W = 0, H = 0, dpr = 1, pts = [], hat = [], n1 = 0, n2 = 0, last = 0, seen = true, raf = 0;
    cv.className = 'kl-glitter kl-glitter--header'; cv.setAttribute('aria-hidden', 'true'); header.appendChild(cv);
    function layout() {
      W = header.clientWidth; H = header.clientHeight + 2 * M; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.cssText = 'left:0;top:' + -M + 'px;width:' + W + 'px;height:' + H + 'px'; pts = diemSang(W, H, M);
    }
    function them(big) { var p = pts[Math.floor(Math.random() * pts.length)]; if (p && hat.length < 90) hat.push({ x: p[0], y: p[1], big: big, t: 0, life: big ? rand(0.8, 1.5) : rand(0.28, 0.75), s: big ? rand(0.5, 1) * (phone ? 18 : 27) : rand(1, 2.4), r: rand(-0.3, 0.3), v: rand(-0.35, 0.35) }); }
    function frame(now) {
      raf = 0; if (seen && !document.hidden) raf = requestAnimationFrame(frame);
      if (window.kimLongBeat ? !window.kimLongBeat(now) : now - last < 30) return;     // 30 lần/giây, chung nhịp với rồng (kimlong.js)
      var dt = Math.min(0.1, (now - last) / 1000); last = now;
      for (n1 += (phone ? 9 : 26) * dt; n1 >= 1; n1--) them(false);
      for (n2 += (phone ? 1.1 : 2.6) * dt; n2 >= 1; n2--) them(true);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = '#fff7dc';
      for (var i = hat.length - 1; i >= 0; i--) {
        var q = hat[i]; q.t += dt; var u = q.t / q.life; if (u >= 1) { hat.splice(i, 1); continue; }
        var b = u < 0.3 ? u / 0.3 : Math.pow(1 - (u - 0.3) / 0.7, 1.4);
        if (q.big) { var s = q.s * (0.4 + 0.6 * b); g.globalAlpha = Math.min(1, b * 1.15); g.save(); g.translate(q.x, q.y); g.rotate(q.r + q.v * q.t); g.drawImage(SAO, -s, -s, 2 * s, 2 * s); g.restore(); }
        else {
          g.globalAlpha = b;
          g.beginPath(); g.moveTo(q.x, q.y - q.s * 1.5); g.lineTo(q.x + q.s * 0.55, q.y); g.lineTo(q.x, q.y + q.s * 1.5); g.lineTo(q.x - q.s * 0.55, q.y); g.fill();
          g.beginPath(); g.moveTo(q.x - q.s * 1.5, q.y); g.lineTo(q.x, q.y + q.s * 0.55); g.lineTo(q.x + q.s * 1.5, q.y); g.lineTo(q.x, q.y - q.s * 0.55); g.fill();
        }
      }
      g.globalAlpha = 1;
    }
    function wake() { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; wake(); }).observe(cv);
    document.addEventListener('visibilitychange', wake);
    var t = 0, lai = function () { clearTimeout(t); t = setTimeout(layout, 220); }; window.addEventListener('resize', lai);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', lai);     // phông về sau: chữ đổi bề rộng, rải lại cho trúng nét
    layout(); wake();
  }
  var rz = 0; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(viTri, 160); });

  /* ---------------------------------------------------------------- nối với rồng */
  var cho = 0;
  function henTan(ms, dk) { clearTimeout(cho); cho = setTimeout(function () { if (!dk || dk()) tan(); }, ms); }
  function pha(p, d) {
    if (p === 'flight') {
      clearTimeout(cho); if (d && d.replay) duoi(true); if (daXong) return;     // lần đầu: đợi mảnh men phủ kín (che) mới đưa thanh menu xuống dưới, vì trên điện thoại sương mở màn phủ cả canvas
      if (d && d.men) henTan(((d && d.duration) || 6000) + 4000); else tan();              // chốt chặn: khung hình bị treo thì lớp men vẫn tự tan
    } else {
      if (p !== 'loading') duoi(false);
      if (daXong) return;
      if (p === 'loading') henTan(20000, function () { return window.kimLongDragon.phase === 'loading'; });   // mô hình rồng 3,7 MB: mạng chậm quá thì không bắt thanh menu chờ
      else if (p === 'waiting') {                   // banner chưa nằm trong khung nhìn: mở trang giữa chừng thì đổi luôn, sắp diễn thì chờ
        var r = hero && hero.getBoundingClientRect();
        if (!r || r.bottom < window.innerHeight * 0.35) tan(); else henTan(4000, function () { return window.kimLongDragon.phase === 'waiting'; });
      } else tan();                                 // static · off · idle
    }
  }
  window.kimLongMen = { san: san, che: che, sang: sang, xong: xong };
  if (!hero) { if (root.classList.contains('kl-blessed')) { viTri(); daXong = true; kimTuyen(); } return; }   // trang khác: mang theo màu xanh đã có
  if (reduce) { tan(); return; }
  if (root.classList.contains('kl-show')) nap();
  document.addEventListener('kl:dragon', function (e) { pha(e.detail && e.detail.phase, e.detail); });
  if (window.kimLongDragon && window.kimLongDragon.phase) pha(window.kimLongDragon.phase, {});                // rồng đã lên tiếng trước
  // mô-đun rồng không chạy được (mất mạng tới CDN, trình duyệt cũ): lớp men tự tan
  var coi = function () { if (!window.kimLongDragon || !window.kimLongDragon.phase) henTan(9000, function () { return !window.kimLongDragon || !window.kimLongDragon.phase; }); };
  if (document.readyState === 'complete') coi(); else window.addEventListener('load', coi, { once: true });
})();
