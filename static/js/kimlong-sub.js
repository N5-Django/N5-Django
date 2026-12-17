/* Kim Long – hiệu ứng trang con.
   1) Dải lụa vàng: một nét SVG dày uốn qua các khối [data-silk="left|right"], tự "vẽ" theo nhịp cuộn
      (đầu nét luôn ở khoảng 3/4 màn hình), luồn sau các thẻ trắng.
   2) Dòng thời gian [data-kl-timeline]: màn lớn thì ghim lại, cuộn dọc đẩy các mốc chạy ngang.
   Giảm chuyển động: lụa vẽ sẵn toàn bộ, không ghim. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------------- Dải lụa ---------------- */
  function Silk(host) {
    this.host = host;
    this.svg = document.createElementNS(NS, 'svg');
    this.svg.setAttribute('class', 'kl-silk');
    this.svg.setAttribute('aria-hidden', 'true');
    this.svg.innerHTML =
      '<defs><linearGradient id="klSilkGold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#8a6a24"/><stop offset=".22" stop-color="#e9cf86"/><stop offset=".45" stop-color="#c9a04a"/>' +
      '<stop offset=".58" stop-color="#fff2cf"/><stop offset=".75" stop-color="#b8913e"/><stop offset="1" stop-color="#e3cf9a"/>' +
      '</linearGradient></defs><path class="kl-silk__band" stroke="url(#klSilkGold)"/><path class="kl-silk__shine" stroke="#fff8e6" stroke-opacity=".45"/>';
    host.insertBefore(this.svg, host.firstChild);
    this.band = this.svg.querySelector('.kl-silk__band');
    this.shine = this.svg.querySelector('.kl-silk__shine');
    this.grad = this.svg.querySelector('linearGradient');
    this.drawn = 0; this.target = 0; this.len = 0; this.lut = [];
    this.build();
  }
  Silk.prototype.build = function () {
    var host = this.host, w = host.clientWidth, h = host.scrollHeight;
    var hr = host.getBoundingClientRect(), top0 = hr.top + window.scrollY;
    var small = w < 720;
    var sw = Math.max(small ? 34 : 56, Math.min(120, w * 0.075));
    var xs = { left: w * (small ? 0.06 : 0.1), right: w * (small ? 0.94 : 0.9) };
    var pts = [];
    var anchors = host.querySelectorAll('[data-silk]');
    for (var i = 0; i < anchors.length; i++) {
      var el = anchors[i], r = el.getBoundingClientRect(), t = r.top + window.scrollY - top0;
      var side = el.getAttribute('data-silk'), x = xs[side] || w / 2;
      if (i === 0 && small) { pts.push([x, t + r.height * 0.97]); continue; }   // màn hẹp: không vắt qua chữ hero
      if (i === 0) { pts.push([w * 0.62, t + r.height * 0.18]); pts.push([x, t + r.height * 0.55]); }
      else { pts.push([x, t + Math.min(r.height, 900) * 0.35]); }
      pts.push([side === 'left' ? x + w * 0.12 : x - w * 0.12, t + r.height * 0.9]);
    }
    if (pts.length < 2) { this.svg.style.display = 'none'; return; }
    for (var k = 1; k < pts.length; k++) if (pts[k][1] < pts[k - 1][1] + 60) pts[k][1] = pts[k - 1][1] + 60;
    // Catmull-Rom → Bézier
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var j = 0; j < pts.length - 1; j++) {
      var p0 = pts[j - 1] || pts[j], p1 = pts[j], p2 = pts[j + 1], p3 = pts[j + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    this.svg.setAttribute('width', w); this.svg.setAttribute('height', h);
    this.svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    this.grad.setAttribute('x2', w);
    this.band.setAttribute('d', d); this.shine.setAttribute('d', d);
    this.band.setAttribute('stroke-width', sw); this.shine.setAttribute('stroke-width', sw * 0.12);
    this.len = this.band.getTotalLength();
    // bảng tra: độ dài nét ↔ toạ độ y (lấy max dồn để luôn tăng)
    this.lut = []; var maxY = -1e9, N = 600;
    for (var n = 0; n <= N; n++) {
      var L = this.len * n / N, y = this.band.getPointAtLength(L).y;
      maxY = Math.max(maxY, y); this.lut.push([L, maxY]);
    }
    [this.band, this.shine].forEach(function (p) { p.style.strokeDasharray = this.len + ' ' + this.len; }, this);
    this.top0 = top0;
    this.update(true);
  };
  Silk.prototype.lengthForY = function (y) {
    var lut = this.lut, lo = 0, hi = lut.length - 1;
    if (y <= lut[0][1]) return 0;
    if (y >= lut[hi][1]) return this.len;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (lut[mid][1] < y) lo = mid; else hi = mid; }
    return lut[hi][0];
  };
  Silk.prototype.update = function (snap) {
    if (!this.len) return;
    this.target = reduce ? this.len : this.lengthForY(window.scrollY - this.top0 + window.innerHeight * 0.75);
    if (snap) this.drawn = this.target;
    this.drawn += (this.target - this.drawn) * (reduce ? 1 : 0.14);
    var off = Math.max(0, this.len - this.drawn);
    this.band.style.strokeDashoffset = off; this.shine.style.strokeDashoffset = off;
    return Math.abs(this.target - this.drawn) > 0.5;
  };

  /* ---------------- Dòng thời gian ghim ngang ---------------- */
  function pinTimelines() {
    var gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST || reduce) return;
    gsap.registerPlugin(ST);
    var mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', function () {
      document.querySelectorAll('[data-kl-timeline]').forEach(function (sec) {
        var track = sec.querySelector('[data-kl-timeline-track]');
        if (!track || track.children.length < 3) return;
        sec.classList.add('is-pinned');
        var dist = function () { return Math.max(0, track.scrollWidth - sec.clientWidth); };
        gsap.to(track, {
          x: function () { return -dist(); }, ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top 150px', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true }
        });
        // các năm ánh kim trồi lên dần khi trượt vào
        track.querySelectorAll('.kl-milestone').forEach(function (m, i) {
          gsap.fromTo(m, { y: 40 + (i % 2) * 50 }, { y: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 70%', end: 'top 150px', scrub: 0.6 } });
        });
      });
      return function () { document.querySelectorAll('[data-kl-timeline]').forEach(function (s) { s.classList.remove('is-pinned'); }); };
    });
  }

  function init() {
    pinTimelines();
    var host = document.querySelector('[data-kl-silk]');
    if (!host) return;
    var silk = new Silk(host), raf = 0;
    var tick = function () { raf = 0; if (silk.update()) raf = requestAnimationFrame(tick); };
    var kick = function () { if (!raf) raf = requestAnimationFrame(tick); };
    window.addEventListener('scroll', kick, { passive: true });
    var t = 0, rebuild = function () { clearTimeout(t); t = setTimeout(function () { silk.build(); }, 120); };
    window.addEventListener('resize', rebuild);
    window.addEventListener('load', rebuild);
    if (window.ScrollTrigger) window.ScrollTrigger.addEventListener('refresh', rebuild);
    if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(host);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
