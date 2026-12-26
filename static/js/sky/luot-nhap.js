/**
 * Kim Long – lướt nháp (vòng 10): vẽ thử trước các tầng để lần lướt đầu tiên không bị khựng.
 *
 * Lần đầu mở trang trên một máy, trình duyệt phải dịch từng hiệu ứng CSS (đổ bóng, dải màu, mặt nạ, góc bo…) đúng lúc nó hiện ra, mỗi cái 5–30 ms,
 * nên lướt tới tầng mới là khựng một nhịp. Ở đây, lúc rồng đã đứng yên và khách chưa lướt, bản sao của từng mục đi qua một ô cửa nhỏ, mỗi lần một
 * mảnh, để không mảnh nào làm rồng khựng lại. Ô cửa chỉ ló 1 px ở đáy màn hình, trong suốt 99%, nên không ai thấy. Trình duyệt dịch xong thì tự nhớ,
 * nên mỗi máy chỉ cần làm một lần cho mỗi phiên bản (ghi ở localStorage).
 * Khách lướt thì dừng ngay, nghỉ tay một giây thì làm tiếp. Không tải thêm ảnh nào. Bỏ hẳn file này trang vẫn chạy đúng, chỉ khựng nhẹ ở lần lướt đầu.
 *
 * Chỉ dành cho trình duyệt nhân Chromium (Chrome, Edge, Cốc Cốc…); Firefox và Safari vẽ theo cách khác, không gặp chuyện này.
 */
(function () {
  'use strict';
  const nhan = navigator.userAgentData; if (!nhan) return;
  // nhớ theo phiên bản file và phiên bản trình duyệt (trình duyệt lên bản mới thì phải dịch lại)
  const me = document.currentScript, VER = [(me && me.src.split('?v=')[1]) || '1', ...nhan.brands.map((b) => b.version)].join('-'), KEY = 'kl-luot-nhap', dbg = /[?&]kl-debug\b/.test(location.search);
  const TANG = ['.kl-care', '.kl-picks', '.kl-claim', '.kl-numbers', '.kl-ribbon', '.kl-news', '.kl-help', '.kl-footer'];
  const nho = (v) => { try { return v ? localStorage.setItem(KEY, v) : localStorage.getItem(KEY); } catch (e) { return null; } };
  if (nho() === VER || (navigator.connection && navigator.connection.saveData)) return;

  const CAO = 190, COT = 4;                              // ô cửa cao 190 px, rộng 1/4 trang
  let box = null, to = null, i = 0, x = 0, y = 0, w = 0, cao = 0, dem = 0, luot = -1e9, chay = false, raf = 0;
  const dep = () => { if (box) box.remove(); box = to = null; };
  function sao(sec) {
    const c = sec.cloneNode(true); c.removeAttribute('id');
    c.querySelectorAll('[id], [name]').forEach((e) => { e.removeAttribute('id'); e.removeAttribute('name'); });
    const goc = sec.querySelectorAll('img'); c.querySelectorAll('img').forEach((e, k) => { if (!goc[k].complete) { e.removeAttribute('srcset'); e.removeAttribute('src'); } });      // ảnh chưa tải thì thôi
    c.querySelectorAll('canvas, video, iframe, script').forEach((e) => e.remove());
    c.querySelectorAll('[data-kl-rise], [data-kl-card]').forEach((e) => e.classList.add('is-in')); c.querySelectorAll('.kl-claim__step').forEach((e) => e.classList.add('is-lit'));
    box = document.createElement('div'); box.setAttribute('aria-hidden', 'true'); box.inert = true;
    box.style.cssText = 'position:fixed;left:0;bottom:0;width:100%;max-width:none;height:1px;margin:0;overflow:hidden;opacity:.01;pointer-events:none;contain:strict;z-index:0';
    w = Math.ceil(sec.offsetWidth / COT); const cua = document.createElement('div'); cua.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${CAO}px;overflow:hidden;will-change:transform`;
    to = document.createElement('div'); to.style.cssText = `position:absolute;left:0;top:0;width:${sec.offsetWidth}px`; c.style.margin = '0'; to.append(c); cua.append(to); box.append(cua); sec.parentNode.append(box); cao = to.offsetHeight; x = y = 0;
  }
  function nhip(now) {
    raf = 0; if (!chay) return; raf = requestAnimationFrame(nhip); if (document.hidden || now - luot < 1000) { if (box) dep(); return; } if (dem++ % 2) return;
    if (!box) {
      if (i >= TANG.length) { chay = false; if (!dbg) nho(VER); return; }
      const sec = document.querySelector(TANG[i]); if (!sec || sec.getBoundingClientRect().top < innerHeight * .4) { i++; return; } sao(sec); return;      // tầng khách đã tới: khỏi vẽ nháp
    }
    x += w; if (x >= w * COT) { x = 0; y += CAO; } if (y > cao) { dep(); i++; return; } to.style.transform = `translate(${-x}px,${-y}px)`;
  }
  const bat = () => { if (chay) return; chay = true; raf = raf || requestAnimationFrame(nhip); };
  addEventListener('scroll', () => { luot = performance.now(); }, { passive: true });
  const pha = (p) => { if (/^(idle|static|off)$/.test(p || '')) setTimeout(bat, 1200); };
  pha((window.kimLongDragon || {}).phase); document.addEventListener('kl:dragon', (e) => pha(e.detail && e.detail.phase));
  if (dbg) window.__klNhap = { get i() { return i; }, get xong() { return i >= TANG.length; } };
})();
