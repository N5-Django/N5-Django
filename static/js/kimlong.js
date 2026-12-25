/* Kim Long – hành vi dùng chung: header theo cuộn, bảng menu, hiện dần, đếm số. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header: đổi tông khi cuộn, ẩn khi cuộn xuống nhanh ---------- */
  var header = document.querySelector('[data-kl-header]');
  var lastY = window.scrollY;
  function onScroll() {
    if (!header) return;
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    var menuOpen = document.body.classList.contains('kl-menu-open');
    if (!menuOpen && !reduce) header.classList.toggle('is-hidden', y > 400 && y > lastY + 4);
    if (y < lastY - 4) header.classList.remove('is-hidden');
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Menu ưu tiên: mục không vừa chỗ tự gom vào "Thêm" ---------- */
  var nav = document.querySelector('[data-kl-nav]');
  if (nav) {
    var navItems = [].slice.call(nav.querySelectorAll('[data-kl-nav-item]'));
    var more = nav.querySelector('[data-kl-nav-more]');
    var moreList = nav.querySelector('[data-kl-nav-more-list]');
    var moreCount = nav.querySelector('[data-kl-nav-count]');
    var moreBtn = more && more.querySelector('button');
    // đánh dấu mục hiện tại theo tiền tố đường dẫn (vd /san-pham/ca-nhan/ → "Sản phẩm")
    var bare = function (u) { return u.replace(/^\/en(?=\/)/, '').replace(/\/$/, ''); };      // bỏ tiền tố ngôn ngữ và "/" cuối
    var path = bare(location.pathname);
    var best = null, bestLen = 0;
    navItems.forEach(function (li) {
      var a = li.querySelector('.kl-nav__link'), h = a && a.getAttribute('href');
      var base = h && h.charAt(0) === '/' ? bare(h) : '';
      if (!base) return;                                     // trang chủ, link ngoài
      if ((path === base || path.indexOf(base + '/') === 0 || path.indexOf(base + '-') === 0) && base.length > bestLen) { best = a; bestLen = base.length; }
    });
    if (best && !nav.querySelector('[aria-current="page"]')) best.setAttribute('aria-current', 'page');

    var layout = function () {
      if (!more) return;
      navItems.forEach(function (li) { li.classList.remove('is-overflow'); });
      more.hidden = true; moreList.innerHTML = '';
      var list = nav.querySelector('[data-kl-nav-list]');
      var fits = function () { return list.scrollWidth <= nav.clientWidth + 1; };
      if (fits()) return;
      more.hidden = false;
      var hidden = [];
      for (var i = navItems.length - 1; i > 0 && !fits(); i--) { navItems[i].classList.add('is-overflow'); hidden.unshift(navItems[i]); }
      hidden.forEach(function (li) {
        var a = li.querySelector('.kl-nav__link');
        var item = document.createElement('li');
        var t = document.createElement('a');
        t.href = a.getAttribute('href'); t.className = 'kl-nav__more-title'; t.textContent = a.textContent.trim();
        if (a.target) { t.target = a.target; t.rel = 'noopener'; }
        item.appendChild(t);
        var sub = li.querySelector('.kl-nav__panel ul');
        if (sub) item.appendChild(sub.cloneNode(true));
        moreList.appendChild(item);
      });
      moreCount.textContent = hidden.length;
    };
    var lt = 0;
    window.addEventListener('resize', function () { clearTimeout(lt); lt = setTimeout(layout, 80); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    layout();
    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        var open = !more.classList.contains('is-open');
        more.classList.toggle('is-open', open); moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('click', function (e) {
        if (!more.contains(e.target)) { more.classList.remove('is-open'); moreBtn.setAttribute('aria-expanded', 'false'); }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && more.classList.contains('is-open')) { more.classList.remove('is-open'); moreBtn.setAttribute('aria-expanded', 'false'); moreBtn.focus(); }
      });
    }
  }

  /* ---------- Bảng menu đầy đủ ---------- */
  var menu = document.querySelector('[data-kl-menu]');
  var openBtn = document.querySelector('[data-kl-menu-open]');
  var closeBtn = document.querySelector('[data-kl-menu-close]');
  function setMenu(open) {
    if (!menu || !openBtn) return;
    menu.hidden = !open;
    openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('kl-menu-open', open);
    if (open) {
      var first = menu.querySelector('input, a, button');
      if (first) first.focus();
    } else {
      openBtn.focus();
    }
  }
  if (openBtn) openBtn.addEventListener('click', function () { setMenu(openBtn.getAttribute('aria-expanded') !== 'true'); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu && !menu.hidden) setMenu(false);
    if (e.key === 'Tab' && menu && !menu.hidden) {            // giữ tiêu điểm trong bảng menu
      var f = menu.querySelectorAll('a[href], button, input');
      if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });

  /* ---------- Hiện dần từng phần của khối ---------- */
  var items = document.querySelectorAll('[data-kl-rise], [data-kl-card]');
  if (items.length && !reduce && 'IntersectionObserver' in window) {
    root.classList.add('kl-js');
    var show = function (el) { el.classList.add('is-in'); };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var el = en.target;
          var sibs = el.parentElement ? [].indexOf.call(el.parentElement.children, el) : 0;
          el.style.transitionDelay = Math.min(sibs, 5) * 80 + 'ms';
          show(el); io.unobserve(el);
        }
      });
    }, { rootMargin: '100000px 0px -10% 0px', threshold: 0.01 });
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95) requestAnimationFrame(function () { show(el); });
      else io.observe(el);
    });
  }

  /* ---------- Tiêu đề mở đầu: từng chữ trồi lên ---------- */
  var title = document.querySelector('[data-kl-split]');
  if (title && !reduce) {
    var words = title.textContent.trim().split(/\s+/);
    title.setAttribute('aria-label', title.textContent.trim());
    title.innerHTML = words.map(function (w) {
      return '<span class="kl-split-word" aria-hidden="true"><span>' + w.replace(/[&<>]/g, '') + '</span></span>';
    }).join(' ');
    var spans = title.querySelectorAll('.kl-split-word > span');
    var run = function () {
      if (window.gsap) {
        window.gsap.from(spans, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.07, delay: 0.15 });
      }
    };
    if (window.gsap) run(); else window.addEventListener('load', run);
  }

  /* ---------- Kiểu chữ Bảo Long: chữ cuối tiêu đề nghiêng dát vàng, dấu chấm thành "viên ngọc" ---------- */
  // Áp cho mọi tiêu đề lớn trong <main> (h1, h2) chỉ chứa chữ thuần; ngôn ngữ nào cũng chạy (không cần sửa bản dịch).
  // Tiếng Việt nhiều từ ghép ("xe máy", "danh mục") → dát 2 chữ cuối; tiêu đề 2 chữ dát cả hai.
  var esc = function (x) { return x.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var gildWord = function (word, last) {
    var m = word.match(/^(.*?)([.!?…]?)$/);
    var tail = last ? (m[2] === '.' ? '<span class="kl-pearl" aria-hidden="true">.</span>' : esc(m[2])) : '';
    return '<em class="kl-gilt">' + esc(last ? m[1] : word) + '</em>' + tail;
  };
  window.klGildWord = gildWord;
  var gild = function (h) {
    if (h.hasAttribute('data-kl-plain') || h.querySelector('.kl-gilt')) return;
    var parts = h.querySelectorAll('.kl-split-word > span');
    if (parts.length) {
      var k = parts.length >= 2 ? 2 : 1;
      for (var p = parts.length - k; p < parts.length; p++) parts[p].innerHTML = gildWord(parts[p].textContent, p === parts.length - 1);
      return;
    }
    if (h.children.length) return;                         // tiêu đề có thẻ con khác → giữ nguyên
    var words = h.textContent.trim().split(/\s+/);
    if (!words[0]) return;
    var n = words.length >= 2 ? 2 : 1;
    var head = words.slice(0, words.length - n).join(' ');
    var tailWords = words.slice(words.length - n).map(function (w, idx) { return gildWord(w, idx === n - 1); });
    h.innerHTML = (head ? esc(head) + ' ' : '') + tailWords.join(' ');
  };
  window.klGild = function (scope) { (scope || document).querySelectorAll('h1, h2').forEach(function (h) { gild(h); h.querySelectorAll('.kl-gilt').forEach(function (g) { g.classList.add('is-gilt'); }); }); };
  document.querySelectorAll('main h1, main h2').forEach(gild);
  if ('IntersectionObserver' in window) {
    var go = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-gilt'); go.unobserve(en.target); } });
    }, { threshold: 0.6 });
    document.querySelectorAll('.kl-gilt').forEach(function (g) { go.observe(g); });
  } else {
    document.querySelectorAll('.kl-gilt').forEach(function (g) { g.classList.add('is-gilt'); });
  }

  /* ---------- Đếm số khi khối số liệu hiện ra ---------- */
  var counters = document.querySelectorAll('[data-kl-count]');
  if (counters.length && !reduce && 'IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, end = parseInt(el.getAttribute('data-kl-count'), 10) || 0, t0 = performance.now();
        var tick = function (now) {
          var p = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - p, 4);
          el.textContent = Math.round(end * e);
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick); co.unobserve(el);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { co.observe(el); });
  }
  /* ---------- Chân trang: chữ "Bảo Long" trồi lên, nút nổi lui đi, nút lên đầu trang ---------- */
  var foot = document.querySelector('.kl-footer');
  if (foot) {
    var word = foot.querySelector('.kl-footer__word');
    var topBtn = foot.querySelector('[data-kl-top]');
    if (topBtn) topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
    if ('IntersectionObserver' in window) {
      if (word && !reduce) {
        word.classList.add('is-armed');
        var wo = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { if (en.isIntersecting) { word.classList.add('is-in'); wo.disconnect(); } });
        }, { threshold: 0.25 });
        wo.observe(word);
      }
      var fo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { document.body.classList.toggle('kl-footer-in', en.isIntersecting); });
      }, { rootMargin: '0px 0px -35% 0px' });
      fo.observe(foot);
    }
  }

  /* ---------- Nút gọi/Zalo nổi: không đè lên nút bấm của banner ---------- */
  // Vùng có [data-kl-quick-clear] (banner trang chủ): khi nút nổi nằm đè lên một nút/liên kết đang hiện trong vùng đó (iPad
  // dọc: chip "Tài sản doanh nghiệp"; điện thoại 360px: góc nút "Chọn bảo hiểm cho bạn") thì nút nổi mờ đi; cuộn qua là hiện
  // lại. Vị trí nút nổi tính từ right/bottom + offset* (không tính transform) để trạng thái ẩn không làm lệch phép đo.
  var quick = document.querySelector('.kl-quick');
  var clearZones = document.querySelectorAll('[data-kl-quick-clear]');
  if (quick && clearZones.length) {
    var guarded = [];
    [].forEach.call(clearZones, function (z) { guarded = guarded.concat([].slice.call(z.querySelectorAll('a[href], button'))); });
    var shownNow = function (el) {                         // khối "hiện dần" chưa hiện thì chưa tính
      var rise = el.closest('[data-kl-rise], [data-kl-card]');
      return !rise || !root.classList.contains('kl-js') || rise.classList.contains('is-in');
    };
    var quickRaf = 0;
    var checkQuick = function () {
      quickRaf = 0;
      var w = quick.offsetWidth, h = quick.offsetHeight;
      if (!w || !h) return;
      var cs = window.getComputedStyle(quick);
      var r = document.documentElement.clientWidth - (parseFloat(cs.right) || 0), b = window.innerHeight - (parseFloat(cs.bottom) || 0);
      var l = r - w, t = b - h, pad = 8, hit = false;
      for (var i = 0; i < guarded.length && !hit; i++) {
        var g = guarded[i].getBoundingClientRect();
        if (g.width && g.right > l - pad && g.left < r + pad && g.bottom > t - pad && g.top < b + pad && shownNow(guarded[i])) hit = true;
      }
      document.body.classList.toggle('kl-quick-clear', hit);
    };
    var queueQuick = function () { if (!quickRaf) quickRaf = requestAnimationFrame(checkQuick); };
    window.addEventListener('scroll', queueQuick, { passive: true });
    window.addEventListener('resize', queueQuick);
    window.addEventListener('load', queueQuick);
    [].forEach.call(clearZones, function (z) { z.addEventListener('transitionend', queueQuick); });   // khối vừa hiện xong
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueQuick);
    queueQuick();
  }

  /* ---------- Nhịp chung của chuyển động trang trí ----------
     Hoạt ảnh CSS chạy theo tần số màn hình: màn 165 Hz vẽ lại viên ngọc, bụi vàng, vệt sáng 165 lần mỗi giây dù chúng đi rất chậm. Trang
     đứng yên mà tốn hơn một nhân CPU và gần hết card đồ hoạ tích hợp. Ở đây dừng đồng hồ riêng của các hoạt ảnh lặp mãi (tên kl-…) rồi
     tự đẩy thời gian: chuyển động chậm 30 lần/giây, vệt sáng đang lướt khoảng 60 lần/giây, khuất khỏi khung nhìn thì đứng lại.
     Hình dáng, đường cong, chu kỳ vẫn khai báo trong CSS. Trình duyệt cũ không có getAnimations: hoạt ảnh chạy như thường. */
  // true ở khung hình thuộc nhịp 30 lần/giây (now: mốc giờ của requestAnimationFrame). Rồng (engine.js) và kim tuyến (kimlong-bless.js)
  // lúc nghỉ cũng hỏi hàm này, để mọi thứ cùng đổi trong một khung hình thay vì mỗi thứ bắt vẽ một khung riêng.
  var beatAt = 0, beatNow = -1, beatHit = false;
  window.kimLongBeat = function (now) {
    if (now !== beatNow) { beatNow = now; beatHit = now - beatAt >= 29; if (beatHit) beatAt = now; }
    return beatHit;
  };
  if (!reduce && document.getAnimations && 'IntersectionObserver' in window) {
    // phần đầu mỗi chu kỳ có vệt sáng lướt qua (khớp @keyframes trong CSS); phần còn lại đứng yên nên khỏi vẽ
    var SWEEP = { 'kl-title-sheen': 0.24, 'kl-lacquer-sheen': 0.26, 'kl-leaf-sheen': 0.09, 'kl-flare': 0.13, 'kl-logo-flare': 0.1 };
    var paced = [], paceRaf = 0, paceAt = 0, sweepAt = 0, tidyAt = 0;
    var startPace = function () { if (!paceRaf && paced.length) { paceAt = performance.now(); paceRaf = requestAnimationFrame(pace); } };
    var zone = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target._klAway = !e.isIntersecting; });
      startPace();
    }, { rootMargin: '-1px' });                              // −1px: thanh menu đã trượt lên khuất hẳn cũng tính là khuất
    var timing = function (p) { var tm = p.a.effect.getTiming(); p.delay = tm.delay; p.dur = tm.duration; };
    var adopt = function (a) {
      var el = a.effect && a.effect.target, t = a.currentTime;
      if (!el || t === null || !/^kl-/.test(a.animationName || '') || a.effect.getTiming().iterations !== Infinity) return;
      if (paced.some(function (p) { return p.a === a; })) return;
      var p = { a: a, el: el, t: t, sweep: SWEEP[a.animationName] || 0, moving: true };
      timing(p); a.pause(); a.currentTime = t;
      paced.push(p); zone.observe(el); startPace();
    };
    var pace = function (now) {
      paceRaf = 0;
      var dt = Math.max(0, Math.min(100, now - paceAt)), slow = window.kimLongBeat(now), quick = now - sweepAt >= 12, any = false;
      paceAt = now; if (quick) sweepAt = now;
      if (now - tidyAt > 1000) {                             // CSS đã gỡ hoạt ảnh nào thì bỏ khỏi danh sách; đổi độ trễ thì đọc lại
        tidyAt = now;
        paced = paced.filter(function (p) { return p.a.playState !== 'idle'; });
        paced.forEach(timing);
      }
      paced.forEach(function (p) {
        if (p.el._klAway) return;
        any = true; p.t += dt;
        if (!p.sweep) { if (slow) p.a.currentTime = p.t; return; }
        if (!quick) return;
        var u = p.t - p.delay, moving = u < 0 || u % p.dur < p.sweep * p.dur;
        if (moving || p.moving) p.a.currentTime = p.t;       // vừa lướt xong: thêm một lần để vệt sáng về hẳn cuối đường
        p.moving = moving;
      });
      if (any) paceRaf = requestAnimationFrame(pace);
    };
    document.addEventListener('animationstart', function (e) {
      if (/^kl-/.test(e.animationName) && e.target.getAnimations) e.target.getAnimations({ subtree: true }).forEach(adopt);
    });
    document.getAnimations().forEach(adopt);
  }
})();
