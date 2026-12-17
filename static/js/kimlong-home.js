/* Kim Long – hiệu ứng cuộn phần dưới trang chủ (GSAP + ScrollTrigger).
   Chuyển động gắn với thanh cuộn (scrub) nên có cảm giác "vật lý"; mỗi chuyển động kể một điều: sợi chỉ vàng nối các
   bước bồi thường, dải lụa quấn ảnh, các con số xếp lớp. Bật "giảm chuyển động" thì bỏ hết, nội dung tĩnh đầy đủ. */
(function () {
  'use strict';
  function init() {
    const gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST) return;
    gsap.registerPlugin(ST);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const undo = [];
      // 1) Bồi thường: sợi chỉ vàng kéo dài theo nhịp cuộn, tới viên ngọc nào thì viên đó sáng lên
      document.querySelectorAll('[data-kl-steps]').forEach((list) => {
        const steps = [].slice.call(list.children);
        if (!steps.length) return;
        list.classList.add('is-armed');
        undo.push(() => { list.classList.remove('is-armed'); list.style.removeProperty('--kl-thread'); steps.forEach((li) => li.classList.remove('is-lit')); });
        const vertical = () => window.matchMedia('(max-width: 720px)').matches;
        ST.create({
          trigger: list, start: 'top 82%', end: 'bottom 62%', scrub: 0.6,
          onUpdate(self) {
            const p = self.progress;
            list.style.setProperty('--kl-thread', p.toFixed(3));
            steps.forEach((li, i) => {
              // viên thứ i nằm ở i/(n-1) chiều dài sợi chỉ (ngang) hoặc ở mép trên của bước (dọc)
              const at = vertical() ? li.offsetTop / Math.max(1, list.offsetHeight) : i / Math.max(1, steps.length - 1) * 0.92;
              li.classList.toggle('is-lit', p >= at - 0.001);
            });
          },
        });
      });

      // 2) Dải lụa: hai dải chữ chạy ngược chiều nhau theo nhịp cuộn, ảnh thu nhẹ về khung
      document.querySelectorAll('.kl-ribbon').forEach((sec) => {
        const st = { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: 0.8 };
        const a = sec.querySelector('[data-kl-ribbon-track="a"]'), b = sec.querySelector('[data-kl-ribbon-track="b"]');
        if (a) gsap.fromTo(a, { xPercent: 0 }, { xPercent: -30, ease: 'none', scrollTrigger: st });
        if (b) gsap.fromTo(b, { xPercent: -30 }, { xPercent: 0, ease: 'none', scrollTrigger: { ...st } });
        const img = sec.querySelector('[data-kl-ribbon-photo]');
        if (img) gsap.fromTo(img, { scale: 1.05 }, { scale: 1, ease: 'none', scrollTrigger: { ...st } });   // không phóng quá 1,05: chữ in trong banner không bị cắt
        sec.querySelectorAll('.kl-ribbon__band').forEach((band, k) => {
          gsap.fromTo(band, { rotate: k ? 8 : -9 }, { rotate: k ? 3 : -4, ease: 'none',
            scrollTrigger: { trigger: sec, start: 'top bottom', end: 'center center', scrub: 0.8 } });
        });
      });

      // 3) Che chở: ảnh hai cánh cửa thu nhẹ về khung khi cuộn tới (tween biến CSS --kl-zoom → thuộc tính "scale",
      //    để hiệu ứng rê chuột trên "transform" vẫn chạy)
      document.querySelectorAll('.kl-care__media img').forEach((img) => {
        gsap.fromTo(img, { '--kl-zoom': 1.06 }, { '--kl-zoom': 1, ease: 'none',
          scrollTrigger: { trigger: img.closest('.kl-care__panel'), start: 'top bottom', end: 'center center', scrub: true } });
      });

      // 4) Những con số: mỗi thẻ trôi ở độ sâu khác nhau (lớp lang như xếp chồng)
      document.querySelectorAll('.kl-number').forEach((el, k) => {
        gsap.fromTo(el, { y: 50 + k * 45 }, { y: 0, ease: 'none',
          scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'top 30%', scrub: 0.7 } });
      });

      // 5) Tiêu đề lớn các khối: chữ trượt ngang nhẹ theo cuộn. Tween biến CSS --kl-slide chứ KHÔNG tween transform:
      //    GSAP đọc transform/translate hiện có lúc khởi tạo (kể cả độ lệch 28px của hiệu ứng hiện dần) rồi giữ luôn.
      document.querySelectorAll('.kl-care__title, .kl-numbers__title, .kl-picks__title, .kl-news__title').forEach((el) => {
        gsap.fromTo(el, { '--kl-slide': -6 }, { '--kl-slide': 0, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 40%', scrub: 0.6 } });
      });
      return () => undo.forEach((f) => f());     // người xem bật "giảm chuyển động" giữa chừng: trả về dáng tĩnh đầy đủ
    });
    // ảnh tải xong làm thay đổi chiều cao → đo lại
    window.addEventListener('load', () => ST.refresh());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();


/* Sản phẩm nổi bật: hàng thẻ trượt ngang (theo bố cục trang chính chủ).
   Trượt = cuộn ngang có điểm dừng (scroll-snap), nên vuốt/kéo tự nhiên trên điện thoại & touchpad.
   Tự trượt nhẹ mỗi 5 giây (hết hàng thì quay về đầu). Không dừng khi chỉ rê chuột; tạm nghỉ 8 giây sau khi người xem
   tự vuốt/bấm, dừng khi khuất màn hình, tab ẩn, focus bằng bàn phím. Giảm chuyển động thì không tự trượt. */
(function () {
  'use strict';
  function init() {
    document.querySelectorAll('[data-kl-prods]').forEach(function (root) {
      var vp = root.querySelector('[data-kl-prods-viewport]');
      var slides = [].slice.call(root.querySelectorAll('.kl-prods__slide'));
      var prev = root.querySelector('[data-kl-prods-prev]'), next = root.querySelector('[data-kl-prods-next]');
      var dotsBox = root.querySelector('[data-kl-prods-dots]');
      if (!vp || !slides.length) return;
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var DELAY = 5000, timer = 0, holdUntil = 0, away = true, focus = false, dots = [];
      // cur = mục đích đang hướng tới; KHÔNG đọc lại từ scrollLeft khi đang trượt mượt (bấm nhanh liên tiếp sẽ nhảy quá)
      var cur = 0, auto = 0;

      function step() { return slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : vp.clientWidth; }
      function maxIdx() { return Math.max(0, Math.round((vp.scrollWidth - vp.clientWidth) / Math.max(1, step()))); }
      function idx() { return Math.min(maxIdx(), Math.round(vp.scrollLeft / Math.max(1, step()))); }
      function goTo(i) {
        var m = maxIdx();
        cur = i > m ? 0 : i < 0 ? 0 : i;                  // quá cuối → về đầu
        clearTimeout(auto); auto = setTimeout(function () { auto = 0; mark(); }, 1200);   // đang trượt do code
        vp.scrollTo({ left: Math.min(cur * step(), vp.scrollWidth - vp.clientWidth), behavior: reduce ? 'auto' : 'smooth' });
        mark();
      }

      function layout() {
        var m = maxIdx(), fits = m === 0;
        if (prev) prev.hidden = fits; if (next) next.hidden = fits;
        if (dotsBox) {
          dotsBox.hidden = fits;
          if (dots.length !== m + 1) {
            dotsBox.textContent = ''; dots = [];
            for (var k = 0; k <= m; k++) { var d = document.createElement('i'); dotsBox.appendChild(d); dots.push(d); }
          }
        }
        if (cur > m) cur = m;
        mark();
      }
      function mark() {
        var i = auto ? cur : idx();
        dots.forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
        // thẻ nằm ngoài khung nhìn: không cho Tab vào (tránh nhảy cuộn bất ngờ), trình đọc màn hình bỏ qua
        var l = vp.scrollLeft - 4, r = vp.scrollLeft + vp.clientWidth + 4;
        slides.forEach(function (s) {
          var out = s.offsetLeft + s.offsetWidth * 0.5 < l || s.offsetLeft + s.offsetWidth * 0.5 > r;
          s.inert = out; if (out) s.setAttribute('aria-hidden', 'true'); else s.removeAttribute('aria-hidden');
        });
      }
      function schedule() {
        clearTimeout(timer);
        if (reduce || away || focus || document.hidden || maxIdx() === 0) return;
        var wait = Math.max(DELAY, holdUntil - Date.now());
        timer = setTimeout(function () {
          if (Date.now() < holdUntil) { schedule(); return; }
          goTo(cur + 1);
          schedule();
        }, wait);
      }
      function userActed() { holdUntil = Date.now() + 8000; schedule(); }

      if (prev) prev.addEventListener('click', function () { goTo(cur <= 0 ? maxIdx() : cur - 1); userActed(); });
      if (next) next.addEventListener('click', function () { goTo(cur + 1); userActed(); });
      vp.addEventListener('pointerdown', userActed, { passive: true });
      vp.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) userActed(); }, { passive: true });
      var raf = 0;
      vp.addEventListener('scrollend', function () { if (auto) { clearTimeout(auto); auto = 0; } mark(); });
      // người xem tự vuốt/kéo: cập nhật cur theo vị trí thật
      vp.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; if (!auto) cur = idx(); mark(); }); }, { passive: true });
      root.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); goTo(Math.max(0, Math.min(maxIdx(), cur + (e.key === 'ArrowRight' ? 1 : -1)))); userActed(); }
      });
      root.addEventListener('focusin', function (e) { var fv = true; try { fv = e.target.matches(':focus-visible'); } catch (x) {} if (fv) { focus = true; schedule(); } });
      root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) { focus = false; schedule(); } });
      document.addEventListener('visibilitychange', schedule);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) { away = !en[0].isIntersecting; schedule(); }, { threshold: 0.3 }).observe(root);
      } else { away = false; }
      if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); }).observe(vp);
      window.addEventListener('load', layout);
      layout(); schedule();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
