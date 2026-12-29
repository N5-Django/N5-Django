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

  /* ---------- "Bạn muốn bảo vệ điều gì?" – lọc tức thì trên DOM, fallback fetch nếu phân trang ---------- */
  function initCatalog() {
    var catalog = document.querySelector('[data-pd-catalog]');
    if (!catalog || !window.history.pushState) return;
    var cache = {};

    function refreshEffects() {
      watchReveal(catalog);
      if (window.klGild) window.klGild(catalog);
      if (window.pdStack) window.pdStack(catalog);
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }

    function filterLocal(slug, catName, url, push, focusHref) {
      var cards = catalog.querySelectorAll('[data-pd-scard]');
      var visibleCount = 0;
      cards.forEach(function (card) {
        var match = !slug || card.getAttribute('data-pd-cat') === slug ||
          card.getAttribute('data-pd-parent-cat') === slug;
        card.hidden = !match;
        if (match) visibleCount += 1;
      });

      var summary = catalog.querySelector('#pd-results-title');
      if (summary) {
        var isEn = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
        var unit = isEn ? (visibleCount === 1 ? 'product' : 'products') : 'sản phẩm';
        summary.textContent = (catName ? catName + ': ' : '') + visibleCount + ' ' + unit;
      }
      var desc = catalog.querySelector('.pd-results__desc');
      if (desc) desc.hidden = Boolean(slug);

      var chooser = document.querySelector('[data-pd-chooser]');
      if (chooser) {
        chooser.querySelectorAll('[data-pd-filter]').forEach(function (el) {
          var elSlug = el.getAttribute('data-pd-cat-slug') || '';
          var active = elSlug === (slug || '');
          el.classList.toggle('is-active', active);
          if (active) el.setAttribute('aria-current', 'page');
          else el.removeAttribute('aria-current');
        });
        if (focusHref) {
          var again = chooser.querySelector('[data-pd-filter][href="' + focusHref + '"]');
          if (again) again.focus({ preventScroll: true });
        }
      }

      if (push) window.history.pushState({ pdCatalog: true }, '', url);
      refreshEffects();
    }

    function applyHtml(html, url, push, focusHref) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var fresh = doc.querySelector('[data-pd-catalog]');
      var freshChooser = doc.querySelector('[data-pd-chooser]');
      var chooser = document.querySelector('[data-pd-chooser]');
      if (!fresh) throw new Error('no catalog');
      catalog.innerHTML = fresh.innerHTML;
      catalog.setAttribute('data-pd-has-all', fresh.getAttribute('data-pd-has-all') || '0');
      if (chooser && freshChooser) chooser.innerHTML = freshChooser.innerHTML;
      document.title = doc.title;
      if (push) window.history.pushState({ pdCatalog: true }, '', url);
      refreshEffects();
      if (focusHref && chooser) {
        var again = chooser.querySelector('[data-pd-filter][href="' + focusHref + '"]');
        if (again) again.focus({ preventScroll: true });
      }
    }

    function load(url, push, focusHref) {
      var parsed = new URL(url, window.location.origin);
      var slug = parsed.searchParams.get('danh-muc') || '';
      var page = parsed.searchParams.get('page') || '';
      if (catalog.getAttribute('data-pd-has-all') === '1' && !page) {
        var chooser = document.querySelector('[data-pd-chooser]');
        var link = chooser && chooser.querySelector('[data-pd-filter][data-pd-cat-slug="' + slug + '"]');
        var catName = link ? (link.getAttribute('data-pd-cat-name') || '') : '';
        filterLocal(slug, catName, url, push, focusHref);
        return Promise.resolve();
      }
      if (cache[url]) {
        applyHtml(cache[url], url, push, focusHref);
        return Promise.resolve();
      }
      if (!window.fetch || !window.DOMParser) {
        window.location.href = url;
        return Promise.resolve();
      }
      var results = catalog.querySelector('[data-pd-results]');
      if (results) results.classList.add('is-loading');
      return fetch(url, { headers: { 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' })
        .then(function (response) {
          if (!response.ok) throw new Error(response.status);
          return response.text();
        })
        .then(function (html) {
          cache[url] = html;
          applyHtml(html, url, push, focusHref);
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
    var gilt = !!heading.querySelector('.kl-gilt');            // giữ kiểu chữ Bảo Long (kimlong.js) cho chữ cuối
    heading.setAttribute('aria-label', text);
    heading.textContent = '';
    return text.split(' ').map(function (word, index, all) {
      var span = document.createElement('span');
      span.className = 'pd-word';
      span.setAttribute('aria-hidden', 'true');
      span.style.display = 'inline-block';
      if (gilt && window.klGildWord && index >= all.length - Math.min(2, all.length)) {
        span.innerHTML = window.klGildWord(word, index === all.length - 1);
        var em = span.querySelector('.kl-gilt'); if (em) em.classList.add('is-gilt');
      } else span.textContent = word;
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

      if (window.ScrollTrigger) {
        document.querySelectorAll('[data-pd-parallax]').forEach(function (img) {
          gsap.fromTo(img, { scale: 1.05 }, {   // ≤ 1,05: chữ in trong banner không bị cắt
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom 30%', scrub: true },
          });
        });
      }

      // Bộ thẻ xếp chồng: thẻ dưới lùi sâu, ngả ra sau, nội dung mờ dần khi thẻ kế tiếp trượt lên phủ (không làm tối)
      var stackTweens = [];
      window.pdStack = function (scope) {
        if (!window.ScrollTrigger) return;
        stackTweens.forEach(function (t) { if (t.scrollTrigger) t.scrollTrigger.kill(); t.kill(); });
        stackTweens = [];
        var cards = Array.prototype.slice.call((scope || document).querySelectorAll('[data-pd-scard]:not([hidden])'));
        var small = window.innerWidth <= 720;
        cards.forEach(function (card, i) {
          card.style.setProperty('--pd-k', Math.min(i, 6));
          var img = card.querySelector('[data-pd-scard-img]');
          if (img) {
            // ảnh "thở" rất nhẹ (không trôi lệch) để banner luôn trọn chữ
            stackTweens.push(gsap.fromTo(img, { scale: 1.03 }, {
              scale: 1, ease: 'none',
              scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 30%', scrub: true },
            }));
          }
          var next = cards[i + 1];
          if (!next || small) return;
          // Thẻ bị phủ "lật trang": lùi sâu và ngả ra sau theo trục mép trên, nội dung mờ dần như trang giấy đã đọc.
          // Nền thẻ giữ nguyên màu (không dùng brightness) → không còn mảng đen khi cuộn. Chỉ bắt đầu khi thẻ sau đã lên nửa màn hình.
          var st = { trigger: next, start: 'top 55%', end: 'top ' + (150 + Math.min(i + 1, 6) * 14) + 'px', scrub: 0.4 };
          stackTweens.push(gsap.to(card.querySelector('.pd-scard__inner'), {
            scale: 0.92, rotateX: 7, transformPerspective: 1600, yPercent: -1.5, ease: 'none', transformOrigin: '50% 0%', scrollTrigger: st,
          }));
          stackTweens.push(gsap.to(card.querySelectorAll('.pd-scard__body, .pd-scard__media'), {
            opacity: 0.18, ease: 'none', scrollTrigger: Object.assign({}, st),
          }));
        });
      };
      window.pdStack(document);

      if (window.ScrollTrigger) {
        // Ảnh lớn trang chi tiết: từ tấm thẻ bo góc nở tràn màn hình
        document.querySelectorAll('[data-pd-expand]').forEach(function (fig) {
          gsap.fromTo(fig, { '--pd-x': '3vw', '--pd-r': '36px' }, {   // 3vw: không lẹm vào chữ in sát mép banner
            '--pd-x': '0vw', '--pd-r': '0px', ease: 'none',
            scrollTrigger: { trigger: fig, start: 'top 85%', end: 'top 15%', scrub: true },
          });
        });
        // Bộ thẻ 3D: bay vào một lần khi mở trang; cuộn xuống thì xoè rộng & dựng thẳng dần (không tự chạy)
        var deck = document.querySelector('[data-pd-deck]');
        if (deck) {
          var stage = deck.querySelector('[data-pd-deck-stage]');
          var cards = deck.querySelectorAll('[data-pd-deck-card]');
          gsap.from(deck, { y: 80, autoAlpha: 0, duration: 1.4, ease: 'expo.out', delay: 0.2 });
          // Đổi chỗ: mỗi 4,5 giây thẻ trước nhất lùi về sau cùng, các thẻ khác tiến lên một bậc (CSS trôi êm 1,8 giây).
          // Tạm dừng khi đang rê chuột/focus vào bộ thẻ, khi cuộn khuất hoặc khi tab ẩn.
          var deckHold = false, deckSeen = true, n = cards.length, wheelLock = 0, wheelAccum = 0;
          cards.forEach(function (c, k) {
            c.dataset.slot = k;
            c.style.zIndex = k + 1;
            c.classList.toggle('is-front', k === n - 1);
          });
          function stepDeck(delta) {
            if (n < 2) return;
            cards.forEach(function (c) {
              var s = (Number(c.dataset.slot) + delta + n) % n;
              c.dataset.slot = s;
              c.style.setProperty('--s', s);
              c.style.zIndex = s + 1;
              c.classList.toggle('is-front', s === n - 1);
            });
          }
          deck.addEventListener('pointerenter', function () { deckHold = true; });
          deck.addEventListener('pointerleave', function () { deckHold = false; wheelAccum = 0; });
          deck.addEventListener('focusin', function () { deckHold = true; });
          deck.addEventListener('focusout', function () { deckHold = false; });
          deck.addEventListener('wheel', function (e) {
            if (n < 2) return;
            var delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (!delta) return;
            e.preventDefault();
            var now = performance.now();
            if (now - wheelLock < 350) return;
            if (wheelAccum && (wheelAccum > 0) !== (delta > 0)) wheelAccum = 0;
            wheelAccum += delta;
            if (Math.abs(wheelAccum) < 30) return;
            var dir = wheelAccum > 0 ? 1 : -1;
            wheelAccum = 0;
            wheelLock = now;
            stepDeck(dir);
          }, { passive: false });
          if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { deckSeen = es[0].isIntersecting; }).observe(deck);
          if (n > 1) setInterval(function () {
            if (deckHold || !deckSeen || document.hidden || !motionAllowed()) return;
            stepDeck(1);
          }, 4500);
          gsap.fromTo(deck, { '--spread': '21%' }, {
            '--spread': '30%', ease: 'none',
            scrollTrigger: { trigger: deck.closest('.pd-hero'), start: 'top top', end: 'bottom top', scrub: 0.8 },
          });
          // nghiêng theo chuột (chỉ khi có chuột), về lại tư thế gốc khi rời
          if (finePointer.matches) {
            var rx = gsap.quickTo(stage, '--rx', { duration: 0.8, ease: 'power3.out' });
            var ry = gsap.quickTo(stage, '--ry', { duration: 0.8, ease: 'power3.out' });
            var heroEl = deck.closest('.pd-hero');
            gsap.set(stage, { '--rx': 18, '--ry': -22 });
            stage.style.transform = 'rotateX(calc(var(--rx) * 1deg)) rotateY(calc(var(--ry) * 1deg)) rotateZ(6deg)';
            heroEl.addEventListener('pointermove', function (e) {
              var r = heroEl.getBoundingClientRect();
              var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
              rx(18 - py * 12); ry(-22 + px * 16);
            });
            heroEl.addEventListener('pointerleave', function () { rx(18); ry(-22); });
          }
        }
        // Sản phẩm cùng danh mục: ghim lại, cuộn dọc → dải thẻ trượt ngang
        gsap.matchMedia().add('(min-width: 901px)', function () {
          var rail = document.querySelector('[data-pd-hscroll]');
          if (!rail || rail.children.length < 3) return undefined;
          var sec = rail.closest('.pd-related');
          sec.classList.add('is-pinned');
          var dist = function () { return Math.max(0, rail.scrollWidth - rail.clientWidth); };
          var tw = gsap.to(rail, {
            x: function () { return -dist(); }, ease: 'none',
            scrollTrigger: { trigger: sec, start: 'top 120px', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true },
          });
          return function () { sec.classList.remove('is-pinned'); tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill(); gsap.set(rail, { clearProps: 'x' }); };
        });
      }

      var cleanups = [];
      if (finePointer.matches) {
        document.querySelectorAll('.pd-page .pd-btn, .pd-phero .pd-btn, [data-pd-magnet]').forEach(function (btn) {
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
  // Lưu ý: khi script defer chạy, readyState đã là "interactive" nhưng GSAP (defer phía sau) chưa chạy.
  var gsapStarted = false;
  function startGsap() { if (gsapStarted || !window.gsap) return; gsapStarted = true; initGsap(); }
  if (window.gsap) startGsap();
  else { document.addEventListener('DOMContentLoaded', startGsap); window.addEventListener('load', startGsap); }
})();
