// MOD-03 products – tương tác trang sản phẩm:
// cài đặt giao diện, lọc danh mục tức thì, tab nội dung, thanh điều hướng phụ, chuyển động (GSAP nếu có).
(function () {
  'use strict';

  var root = document.documentElement;
  var THEMES = ['light', 'dark', 'royal', 'contrast'];
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  window.pdReady = true;

  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  function store(key, value) {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    } catch (e) { /* chế độ riêng tư: vẫn đổi được trong phiên hiện tại */ }
  }

  function motionAllowed() {
    return root.getAttribute('data-bl-motion') !== 'reduce' &&
      root.getAttribute('data-bl-theme') !== 'contrast' && !reduceQuery.matches;
  }

  /* ---------- Hiện dần khi cuộn tới ---------- */
  var revealObserver = null;

  function showAll(scope) {
    (scope || document).querySelectorAll('[data-pd-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }

  function watchReveal(scope) {
    var items = (scope || document).querySelectorAll('[data-pd-reveal]:not(.is-in)');
    if (!motionAllowed() || !('IntersectionObserver' in window)) {
      showAll(scope);
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: '100000px 0px -8% 0px', threshold: 0 }); // vùng trên màn hình cũng tính: cuộn nhanh qua vẫn hiện
    }
    var limit = window.innerHeight * 0.92;
    items.forEach(function (el) {
      // Khối đã nằm trong màn hình thì hiện ngay, không chờ khung hình kế tiếp của observer.
      if (el.getBoundingClientRect().top < limit) el.classList.add('is-in');
      else revealObserver.observe(el);
    });
  }

  function syncMotion() {
    var allowed = motionAllowed();
    root.classList.toggle('pd-motion', allowed);
    if (!allowed) showAll();
    if (window.gsap && window.gsap.matchMediaRefresh) window.gsap.matchMediaRefresh();
  }

  /* ---------- Cài đặt giao diện ---------- */
  function resolveTheme(choice) {
    if (choice === 'system') return darkQuery.matches ? 'dark' : 'light';
    return THEMES.indexOf(choice) >= 0 ? choice : 'light';
  }

  function applyTheme(choice, animate) {
    if (animate) {
      root.classList.add('pd-theme-changing');
      window.setTimeout(function () { root.classList.remove('pd-theme-changing'); }, 450);
    }
    root.setAttribute('data-bl-theme', resolveTheme(choice));
    syncMotion();
  }

  function initSettings() {
    var box = document.querySelector('[data-pd-settings]');
    if (!box) return;
    var toggle = box.querySelector('[data-pd-settings-toggle]');
    var panel = document.getElementById(toggle.getAttribute('aria-controls'));
    var closeBtn = box.querySelector('[data-pd-settings-close]');
    var radios = box.querySelectorAll('input[name="pd-theme"]');
    var motionSwitch = box.querySelector('[data-pd-motion-toggle]');
    var choice = read('bl-theme') || 'light';

    radios.forEach(function (radio) {
      radio.checked = radio.value === choice;
      radio.addEventListener('change', function () {
        choice = radio.value;
        store('bl-theme', choice);
        applyTheme(choice, true);
      });
    });

    motionSwitch.checked = read('bl-motion') === 'reduce';
    motionSwitch.setAttribute('aria-checked', motionSwitch.checked ? 'true' : 'false');
    motionSwitch.addEventListener('change', function () {
      var reduce = motionSwitch.checked;
      motionSwitch.setAttribute('aria-checked', reduce ? 'true' : 'false');
      store('bl-motion', reduce ? 'reduce' : null);
      if (reduce) root.setAttribute('data-bl-motion', 'reduce');
      else root.removeAttribute('data-bl-motion');
      syncMotion();
    });

    darkQuery.addEventListener('change', function () {
      if (choice === 'system') applyTheme('system', true);
    });

    function open() {
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      var checked = box.querySelector('input[name="pd-theme"]:checked') || radios[0];
      checked.focus();
    }

    function close(returnFocus) {
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      if (returnFocus) toggle.focus();
    }

    toggle.addEventListener('click', function () {
      if (panel.hidden) open(); else close(false);
    });
    closeBtn.addEventListener('click', function () { close(true); });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !panel.hidden) close(true);
    });
    document.addEventListener('click', function (event) {
      if (!panel.hidden && !box.contains(event.target)) close(false);
    });
  }

  /* ---------- Tab nội dung (bàn phím ← → Home End) ---------- */
  function initTabs() {
    document.querySelectorAll('[data-pd-tabs]').forEach(function (tabRoot) {
      var tabs = Array.prototype.slice.call(tabRoot.querySelectorAll('[role="tab"]'));

      function activate(tab, focus) {
        tabs.forEach(function (item) {
          var selected = item === tab;
          item.setAttribute('aria-selected', selected ? 'true' : 'false');
          item.tabIndex = selected ? 0 : -1;
          var panel = document.getElementById(item.getAttribute('aria-controls'));
          if (panel) panel.hidden = !selected;
          if (selected && panel && window.gsap && motionAllowed()) {
            window.gsap.fromTo(panel, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' });
          }
        });
        if (focus) tab.focus();
      }

      tabs.forEach(function (tab, index) {
        tab.addEventListener('click', function () { activate(tab, false); });
        tab.addEventListener('keydown', function (event) {
          var next = null;
          if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
          if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
          if (event.key === 'Home') next = tabs[0];
          if (event.key === 'End') next = tabs[tabs.length - 1];
          if (next) {
            event.preventDefault();
            activate(next, true);
          }
        });
      });
    });
  }

  /* ---------- "Bạn muốn bảo vệ điều gì?" – lọc không tải lại trang ---------- */
  function initCatalog() {
    var catalog = document.querySelector('[data-pd-catalog]');
    if (!catalog || !window.fetch || !window.DOMParser || !window.history.pushState) return;

    function load(url, push, focusHref) {
      var results = catalog.querySelector('[data-pd-results]');
      if (results) results.classList.add('is-loading');
      return fetch(url, { headers: { 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' })
        .then(function (response) {
          if (!response.ok) throw new Error(response.status);
          return response.text();
        })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var fresh = doc.querySelector('[data-pd-catalog]');
          var freshChooser = doc.querySelector('[data-pd-chooser]');
          var chooser = document.querySelector('[data-pd-chooser]');
          if (!fresh) throw new Error('no catalog');
          catalog.innerHTML = fresh.innerHTML;
          if (chooser && freshChooser) chooser.innerHTML = freshChooser.innerHTML;
          document.title = doc.title;
          if (push) window.history.pushState({ pdCatalog: true }, '', url);
          watchReveal(catalog);
          if (focusHref && chooser) {
            var again = chooser.querySelector('[data-pd-filter][href="' + focusHref + '"]');
            if (again) again.focus({ preventScroll: true });
          }
        })
        .catch(function () { window.location.href = url; });
    }

    document.addEventListener('click', function (event) {
      var link = event.target.closest('[data-pd-filter]');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (link.classList.contains('is-active')) return;
      load(link.href, true, link.getAttribute('href'));
    });

    window.addEventListener('popstate', function () { load(window.location.href, false, null); });
  }

  /* ---------- Thanh điều hướng phụ (trang chi tiết) ---------- */
  function initSubnav() {
    var subnav = document.querySelector('[data-pd-subnav]');
    var anchor = document.querySelector('[data-pd-hero] .pd-actions');
    if (!subnav || !anchor || !('IntersectionObserver' in window)) return;
    var links = subnav.querySelectorAll('a');
    new IntersectionObserver(function (entries) {
      var entry = entries[0];
      var show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      subnav.classList.toggle('is-visible', show);
      subnav.setAttribute('aria-hidden', show ? 'false' : 'true');
      links.forEach(function (link) { link.tabIndex = show ? 0 : -1; });
    }).observe(anchor);
  }

  /* ---------- Chuyển động GSAP (skill gsap-core) ---------- */
  function splitWords(heading) {
    var text = heading.textContent.trim().replace(/\s+/g, ' ');
    heading.setAttribute('aria-label', text);
    heading.textContent = '';
    return text.split(' ').map(function (word, index, all) {
      var span = document.createElement('span');
      span.className = 'pd-word';
      span.setAttribute('aria-hidden', 'true');
      span.style.display = 'inline-block';
      span.textContent = word;
      heading.appendChild(span);
      if (index < all.length - 1) heading.appendChild(document.createTextNode(' '));
      return span;
    });
  }

  function initGsap() {
    var gsap = window.gsap;
    if (!gsap) return;
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
    var headings = document.querySelectorAll('[data-pd-split]');
    var words = [];
    headings.forEach(function (heading) { words = words.concat(splitWords(heading)); });

    var mm = gsap.matchMedia();
    mm.add({ ok: '(prefers-reduced-motion: no-preference)' }, function () {
      if (!motionAllowed()) return undefined;

      gsap.from(words, { autoAlpha: 0, y: 36, duration: 1, ease: 'power4.out', stagger: 0.07, delay: 0.1 });

      gsap.to('[data-pd-drift]', { scale: 1.08, duration: 14, ease: 'sine.inOut', yoyo: true, repeat: -1 });

      if (window.ScrollTrigger) {
        document.querySelectorAll('[data-pd-parallax]').forEach(function (img) {
          gsap.fromTo(img, { scale: 1.14 }, {
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom 30%', scrub: true },
          });
        });
      }

      var cleanups = [];
      if (finePointer.matches) {
        document.querySelectorAll('.pd-page .pd-btn, .pd-phero .pd-btn').forEach(function (btn) {
          var toX = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3.out' });
          var toY = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3.out' });
          function move(event) {
            var rect = btn.getBoundingClientRect();
            toX((event.clientX - rect.left - rect.width / 2) * 0.25);
            toY((event.clientY - rect.top - rect.height / 2) * 0.35);
          }
          function leave() { toX(0); toY(0); }
          btn.addEventListener('mousemove', move);
          btn.addEventListener('mouseleave', leave);
          cleanups.push(function () {
            btn.removeEventListener('mousemove', move);
            btn.removeEventListener('mouseleave', leave);
          });
        });
      }
      return function () { cleanups.forEach(function (fn) { fn(); }); };
    });
  }

  // Script defer chạy khi HTML đã đọc xong: hiện nội dung ngay, không chờ GSAP.
  initSettings();
  initTabs();
  initCatalog();
  initSubnav();
  syncMotion();
  watchReveal(document);

  // GSAP được nạp ngay sau file này; DOMContentLoaded chỉ bắn khi các script defer đã chạy xong.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initGsap);
  else initGsap();
})();
