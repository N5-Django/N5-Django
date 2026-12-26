/**
 * Kim Long – "cân đẩu vân" ở banner (vòng 10): những đụn mây vàng rồng để lại. Rồng bay ngang chỗ nào thì đụn mây ở đó hiện dần rồi đọng lại;
 * rồng không diễn (giảm chuyển động, không có WebGL, mở trang giữa chừng) thì mây có sẵn. Chỉ gắn class .is-in, hình và chuyển động ở home-sky.css.
 */
(function () {
  'use strict';
  const all = [].slice.call(document.querySelectorAll('.kl-van')); if (!all.length) return;
  const show = (el) => el.classList.add('is-in'), rest = () => all.forEach((el, i) => setTimeout(show, i * 140, el));
  let timer = 0;
  function watch() {
    const d = window.kimLongDragon, m = d && d.mouth && d.mouth(); if (!m) return;
    all.forEach((el) => { if (el.classList.contains('is-in')) return; const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (Math.hypot(m.x - x, m.y - y) < Math.max(150, r.width * .9)) setTimeout(show, 260, el); });
  }
  document.addEventListener('kl:dragon', (e) => {
    const ph = e.detail && e.detail.phase; clearInterval(timer);
    if (ph === 'flight') timer = setInterval(watch, 90); else if (ph === 'idle' || ph === 'static' || ph === 'off' || ph === 'waiting') rest();
  });
  const now = (window.kimLongDragon || {}).phase; if (now && now !== 'loading' && now !== 'flight') rest();
  setTimeout(rest, 15000);
})();
