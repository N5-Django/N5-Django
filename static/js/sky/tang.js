/**
 * Kim Long – vật của từng tầng trời ở trang chủ (vòng 10), vẽ chồng lên bầu trời của sky.js:
 *   4.000 m  đàn hạc bay chữ V và đàn chim nhỏ phía xa (sau mục Sản phẩm nổi bật)
 *   2.000 m  sợi chỉ vàng qua cơn giông, dẫn qua từng bước bồi thường
 *     800 m  bốn khinh khí cầu mang các con số
 *     300 m  diều sáo kéo hai dải lụa ghi tên các loại bảo hiểm (WebGL)
 *     100 m  chim én đưa tin
 *
 * Hạc và én là ảnh dựng sẵn nhiều nhịp vỗ cánh xếp trong một file (static/img/sky/hac.webp, en.webp), mỗi con một canvas nhỏ.
 * Tầng nào đang ở trên màn hình mới chạy, 30 lần/giây, theo cùng nhịp với các hiệu ứng khác (kimLongBeat).
 * Giảm chuyển động: mọi vật đứng yên.
 */
(function () {
  'use strict';
  const main = document.querySelector('.kl-home__main'); if (!main || !window.IntersectionObserver) return;
  const cvSky = document.querySelector('[data-kl-sky]'), IMG = cvSky ? cvSky.dataset.src : '', VER = cvSky && cvSky.dataset.v ? '?v=' + cvSky.dataset.v : '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, DPR = Math.min(2, window.devicePixelRatio || 1);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, R = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const small = () => innerWidth < 760;
  const canh = { y: innerHeight * .11, g: 0, w: 0 };          // cành tre ở mục Tin tức: dây diều buộc vào đây

  /* ---------------------------------------------------------------- khung chạy: mỗi tầng một màn, tới gần mới dựng, khuất thì nghỉ */
  const acts = []; let raf = 0, T = 0, last = 0;
  function act(sel, build) {
    const sec = main.querySelector(sel); if (!sec) return; const a = { sec, step: null, on: false }; acts.push(a);
    new IntersectionObserver((es, o) => { if (!es.some((e) => e.isIntersecting)) return; o.disconnect(); calm(() => Promise.resolve(build(sec)).then((f) => { a.step = f; if (reduce && f) f(0, 0); wake(); }).catch((e) => console.warn('Tầng trời: bỏ qua', sel, e))); }, { rootMargin: '90% 0px 90% 0px' }).observe(sec);
    new IntersectionObserver((es) => { a.on = es[es.length - 1].isIntersecting; if (a.on) wake(); else if (a.step && !reduce) a.step(T, .0001); }).observe(sec);      // nhảy thẳng qua tầng khác: đặt lại đúng chỗ rồi mới nghỉ
  }
  // rồng đang diễn thì chưa dựng gì
  function calm(f) { const ph = (window.kimLongDragon || {}).phase; if (!ph || /idle|static|off/.test(ph) || scrollY > innerHeight * .5) f(); else document.addEventListener('kl:dragon', function h(e) { if (/idle|static|off/.test((e.detail || {}).phase)) { document.removeEventListener('kl:dragon', h); setTimeout(f, 700); } }); }
  function wake() { if (!raf && !reduce) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0; const live = acts.filter((a) => a.on && a.step); if (!live.length || document.hidden) return;
    raf = requestAnimationFrame(loop); if (window.kimLongBeat ? !window.kimLongBeat(now) : now - last < 30) return;
    const dt = clamp((now - last) / 1000, 0, .1); last = now; T += dt; live.forEach((a) => a.step(T, dt));
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  async function sheet(name, cols, rows, frames) {       // ảnh nhiều khung hình
    const b = await (await fetch(IMG + name + '.webp' + VER)).blob(); let im = await createImageBitmap(b);
    if (small() && im.width > 1600) { const h = await createImageBitmap(b, { resizeWidth: Math.round(im.width / 1.7), resizeHeight: Math.round(im.height / 1.7), resizeQuality: 'high' }); im.close(); im = h; }
    return { im, cols, n: frames, fw: im.width / cols, fh: im.height / rows };
  }
  function layer(sec, cls, w, h) { const c = document.createElement('canvas'); c.className = 'kl-vat ' + cls; c.setAttribute('aria-hidden', 'true'); c.width = Math.round(w * DPR); c.height = Math.round(h * DPR); c.style.width = w + 'px'; c.style.height = h + 'px'; sec.append(c); return c; }

  /* ---------------------------------------------------------------- 4.000 m: đàn hạc */
  act('.kl-picks', async (sec) => {
    const S = await sheet('hac', 8, 4, 32), rnd = R(20261);
    // một đàn: con đầu đàn, cánh gần (dưới, to dần) và cánh xa (trên, nhỏ dần) → chữ V nhìn chéo từ trên xuống
    function flock({ size, near, far, haze, op }) {
      const list = [[0, 0, 1]]; for (let i = 1; i <= near; i++) list.push([-i * .74 - .05 * i * i, i * .24 + .015 * i * i, 1 + i * .09]); for (let i = 1; i <= far; i++) list.push([-i * .62, -i * .17 + .008 * i * i, 1 - i * .105]);
      return list.map(([dx, dy, k], i) => { const px = Math.min(S.fw, Math.round(size * k * DPR)), c = layer(sec, 'kl-hac', size * k, size * k); c.width = c.height = px; c.style.opacity = op; c.style.zIndex = 0; return { c, g: c.getContext('2d'), dx: dx * size, dy: dy * size, k, s: size * k, ph: -Math.abs(dy) * .42 - i * .02 + rnd() * .05, rate: 1, hold: rnd() * 5 + 3, seed: rnd() * 9, last: -1, haze: haze + (k < 1 ? (1 - k) * .5 : 0) }; });
    }
    function drawBird(b) {
      const f = ((Math.floor(b.ph * S.n) % S.n) + S.n) % S.n; if (f === b.last) return; b.last = f; const w = b.c.width, g = b.g;
      g.globalCompositeOperation = 'copy'; g.imageSmoothingQuality = 'high'; g.drawImage(S.im, (f % S.cols) * S.fw, Math.floor(f / S.cols) * S.fh, S.fw, S.fh, 0, 0, w, w);
      if (b.haze) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(178,208,232,${b.haze})`; g.fillRect(0, 0, w, w); }
    }
    let W = 0, H = 0, top = 0, A = [], B = [];
    function size() {
      const w = sec.clientWidth; if (w === W) return; W = w; [...A, ...B].forEach((b) => b.c.remove()); const s = small();
      const hd = sec.querySelector('.kl-picks__head'); H = hd.offsetTop; top = 0;
      A = flock({ size: clamp(W * .158, 128, 300), near: s ? 1 : 3, far: s ? 2 : 3, haze: 0, op: 1 }); B = flock({ size: clamp(W * .059, 46, 96), near: 3, far: 4, haze: .42, op: .9 });
    }
    size(); addEventListener('resize', size);
    let ta = .12, tb = .30;                               // 0–1 trên đường bay
    const beat = 1.18;                                    // giây cho một nhịp vỗ
    function put(list, u, dir, y, rise, t, dt) {
      const span = W + list[0].s * 5.6, x0 = dir > 0 ? -list[0].s * .9 + u * span : W + list[0].s * .1 - u * span;
      list.forEach((b) => {
        // thỉnh thoảng sải cánh lượn một nhịp rồi vỗ tiếp
        b.hold -= dt; const want = b.hold < 0 ? 0 : 1; if (b.hold < -1.5) b.hold = 5 + ((b.seed * 7919 + t) % 7); const f = ((b.ph % 1) + 1) % 1, level = Math.abs(f - .27) < .05; if (want || !level) b.rate += (1 - b.rate) * (1 - Math.exp(-dt * 3)); else b.rate += (0 - b.rate) * (1 - Math.exp(-dt * 9));
        b.ph += dt / beat * b.rate * (list === B ? 1.25 : 1); drawBird(b);
        const x = x0 + b.dx * dir, q = clamp((x + b.s) / (W + b.s * 2), -.4, 1.4), yy = y + b.dy - rise * Math.sin(q * 1.9) + Math.sin(t * .8 + b.seed) * b.s * .022 - Math.cos(b.ph * 6.283) * b.s * .012 * b.rate, rot = -dir * Math.cos(q * 1.9) * (rise / W) * 1.9 * 57.3 * .8;
        b.c.style.transform = `translate3d(${(x - b.s / 2).toFixed(1)}px,${(yy - b.s * .46).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg)${dir < 0 ? ' scaleX(-1)' : ''}`;
        b.c.style.visibility = x < -b.s || x > W + b.s ? 'hidden' : 'visible';
      });
    }
    // chim nhỏ phía xa: một đàn chụm lại, giãn ra như một dải lụa
    const bw = 460, bh = 200, bc = layer(sec, 'kl-chimxa', bw, bh), bg = bc.getContext('2d'), fl = Array.from({ length: 34 }, () => [rnd(), rnd(), rnd(), rnd()]);
    function little(t) {
      bg.setTransform(DPR, 0, 0, DPR, 0, 0); bg.clearRect(0, 0, bw, bh); bg.strokeStyle = 'rgba(52,72,98,.62)'; bg.lineCap = 'round';
      fl.forEach(([a, b, c, d], i) => { const an = a * 6.283 + t * .10, r = .25 + b * .75, sw = Math.sin(t * .23 + a * 4) * .35, x = bw * .5 + Math.cos(an) * r * bw * .40 + sw * 40, y = bh * .5 + Math.sin(an * 1.3 + c * 3) * r * bh * .30 + Math.sin(t * .5 + x * .012) * 16, s = 4.2 + d * 4.6, w = Math.sin(t * (9 + c * 3) + i) * .75 + .15;
        bg.lineWidth = .9 + d * .7; bg.beginPath(); bg.moveTo(x - s, y - s * w * .8); bg.quadraticCurveTo(x - s * .45, y - s * w * .9 - .4, x, y); bg.quadraticCurveTo(x + s * .45, y - s * w * .9 - .4, x + s, y - s * w * .8); bg.stroke(); });
      const u = (t * .012 + .55) % 1; bc.style.transform = `translate3d(${(W * 1.15 - u * (W * 1.3 + bw)).toFixed(1)}px,${(H * .10 + Math.sin(t * .11) * 26).toFixed(1)}px,0)`;
    }
    const step = (t, dt) => {
      const s = small(); ta += dt / (s ? 17 : 24); if (ta > 1.12) ta = -.10; tb += dt / 46; if (tb > 1.2) tb = -.25;
      put(A, ta, 1, H * (s ? .66 : .74), H * (s ? .30 : .36), t, dt); put(B, tb, -1, H * .22, H * .06, t, dt); little(t);
    };
    if (reduce) { ta = .52; tb = .4; }
    step(.01, .0001); if (/[?&]kl-debug\b/.test(location.search)) window.__klHac = { set(a, b) { ta = a; tb = b === undefined ? tb : b; step(T, .0001); } };
    return step;
  });

  /* ---------------------------------------------------------------- 800 m: khinh khí cầu
     Bốn quả bóng mang số bồng bềnh, nổi lên nhanh hơn trang khi khách hạ xuống; vài quả nhỏ ở xa trôi chậm. */
  act('.kl-numbers', (sec) => {
    const L = [].slice.call(sec.querySelectorAll('.kl-number')), far = [[.028, .105, 80, 2, .68], [.137, .045, 52, 3, .60], [.869, .03, 58, 1, .66], [.948, .12, 84, 0, .70]].map(([x, y, w, k, o]) => { const e = document.createElement('i'); e.className = 'kl-vat kl-bongxa'; e.setAttribute('aria-hidden', 'true'); e.style.cssText = `width:${w}px;height:${w * 1.536}px;background-position:${k * 33.333}% 0;opacity:${o}`; sec.append(e); return { e, x, y, w }; }), hep = [[.06, .03], null, null, [.86, .035]];   // ở hai bên tiêu đề; màn hẹp: chỉ giữ hai quả phía trên tiêu đề. Không quả nào đè lên chữ
    return (t) => {
      const r = sec.getBoundingClientRect(), H = innerHeight, u = reduce ? 0 : clamp((r.top + r.height / 2 - H / 2) / H, -1.4, 1.4), s = small();
      L.forEach((e, i) => { const k = [1, 1.45, .8, 1.25][i], y = u * (s ? 26 : 86) * k + (reduce ? 0 : Math.sin(t * .62 + i * 1.7) * 9), x = reduce ? 0 : Math.sin(t * .31 + i * 2.3) * 7; e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(reduce ? 0 : Math.sin(t * .44 + i * 1.3) * .75).toFixed(3)}deg)`; });
      far.forEach((f, i) => { const at = s ? hep[i] : [f.x, f.y]; f.e.style.visibility = at ? '' : 'hidden'; if (!at) return; f.e.style.transform = `translate3d(${(at[0] * (r.width - f.w) + Math.sin(t * .12 + i) * 26).toFixed(1)}px,${(at[1] * r.height - u * H * (s ? .08 : .30) + Math.sin(t * .4 + i * 2) * 6).toFixed(1)}px,0)`; });
    };
  });

  /* ---------------------------------------------------------------- 300 m: diều sáo, hai dải đuôi lụa mang chữ
     Dải lụa = ảnh dải chữ vẽ sẵn, dán lên một dải tam giác đi theo đường uốn (sóng chạy từ diều ra đuôi), chỗ nào nghiêng thì sáng tối theo.
     Màn rộng: đuôi cắt chữ V dừng trong cột nội dung, chữ dàn đều từ đuôi tới diều nên không chữ nào bị cắt. Màn hẹp: dải lụa quá ngắn để dừng lại, cho chạy ra ngoài mép trái.
     Vẽ bằng WebGL (hai lệnh vẽ, nhẹ cả với card tích hợp); máy không có WebGL thì ghép lát trên canvas 2D. */
  function lua(cv) {
    const gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false }); if (!gl) return null; let pr = null, u = {}, buf = null, vao = null, A = null, B = null, mat = false;
    const VS = `#version 300 es
layout(location=0) in vec2 aP; layout(location=1) in vec4 aQ; layout(location=2) in float aT; uniform vec2 uV; out vec4 q; out float d; void main(){ q=aQ; d=aT; gl_Position=vec4(aP.x/uV.x*2.-1.,1.-aP.y/uV.y*2.,0.,1.); }`, FS = `#version 300 es
precision highp float; in vec4 q; in float d; uniform sampler2D uT; uniform vec4 uC; uniform float uH; out vec4 o;
void main(){ float a=clamp((1.-abs(q.y))*q.w+.5,0.,1.), n=(d-uC.w*(1.-abs(q.y)))*q.w/length(vec2(q.w,uC.w)); a*=clamp(n+.5,0.,1.); vec3 c=texture(uT,vec2(q.x,q.y*.5+.5)).rgb; c=mix(c,uC.rgb,.55*clamp(1.2-abs(n-uH),0.,1.)*step(abs(q.y),.84)*step(.5,uC.w)); c=q.z>0.?mix(c,vec3(1.,.98,.91),min(.46,q.z*.55)):mix(c,vec3(.149,.047,0.),min(.42,-q.z*.58)); o=vec4(c*a,a); }`;
    function build() {
      const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); return x; }; pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      u = { v: gl.getUniformLocation(pr, 'uV'), c: gl.getUniformLocation(pr, 'uC'), h: gl.getUniformLocation(pr, 'uH') }; vao = gl.createVertexArray(); buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return true;
    }
    if (!build()) return null;
    const an = gl.getExtension('EXT_texture_filter_anisotropic'), dan = (S) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, S.c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return x; };
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); mat = true; }); cv.addEventListener('webglcontextrestored', () => { mat = !build(); if (!mat && A) { A.x = dan(A); B.x = dan(B); } });
    return {
      max: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      anh(a, b) { if (A) { gl.deleteTexture(A.x); gl.deleteTexture(B.x); } A = a; B = b; if (!mat) { A.x = dan(A); B.x = dan(B); } },
      xoa(w, h) { if (mat) return; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pr); gl.uniform2f(u.v, w, h); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); },
      ve(S, d, n, cat, vien) { if (mat) return; gl.bindTexture(gl.TEXTURE_2D, S.x); gl.uniform4f(u.c, S.muc[0], S.muc[1], S.muc[2], cat); gl.uniform1f(u.h, vien); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n); },
    };
  }
  act('.kl-ribbon', async (sec) => {
    const box = sec.querySelector('.kl-dieu'), img = box && box.querySelector('.kl-dieu__con'), cv = box && box.querySelector('.kl-dieu__lua'), path = box && box.querySelector('.kl-dieu__day path'); if (!img || !cv) return null;
    const PT = { hub: [.6672, .3506], a: [.2553, .8200], b: [.7260, .9427] }, D = Math.min(DPR, 1.5), words = box.dataset.words.split('|'), G = lua(cv), g = G ? null : cv.getContext('2d');
    try { await img.decode(); await document.fonts.load('400 40px "Playwrite VN"', words.join('')); } catch (e) { /* thiếu font: dùng chữ dự phòng */ }
    let W = 0, H = 0, K = null, A = null, B = null, RW = 50, top = 0, le = 0, trong = false;
    function strip(c0, c1, c2, ink, start, dai) {          // dải chữ vẽ sẵn (mép dưới/trên có đường viền, giữa bóng như lụa); dai = chiều dài dải khi đuôi dừng trong cột
      const c = document.createElement('canvas'), q = c.getContext('2d'), fs = RW * .43; q.font = `400 ${fs}px "Playwrite VN", cursive`; const list = [], rong = (i) => q.measureText(words[i % words.length]).width; let gap = fs * 1.1, L = 0;
      if (dai) {                                          // lấy vừa đủ chữ rồi chia đều khoảng cách; chừa chỗ cho chữ V ở đuôi và đoạn thắt lại ở đầu buộc vào diều
        let n = words.length, x = 0; const tong = () => { let s = 0; for (let i = 0; i < n; i++) s += rong(start + i); return s; }, cho = dai - RW * 2.75; while (n > 2 && tong() + (n - 1) * gap * 2 > cho) n--;
        gap = Math.max(gap * .6, Math.min(gap * 2.1, (cho - tong()) / (n - 1) / 2)); L = dai; x = dai - RW * 1.35 - tong() - (n - 1) * gap * 2; for (let i = 0; i < n; i++) { list.push([words[(start + i) % words.length], x, i < n - 1]); x += rong(start + i) + gap * 2; }
      } else { const want = Math.min(W * 1.55 + 400, G ? G.max / D - RW * 12 : 1e6); for (let i = start; L < want; i++) { list.push([words[i % words.length], L, true]); L += rong(i) + gap * 2; } }
      c.width = Math.ceil(L * D); c.height = Math.ceil(RW * D); q.scale(D, D); const l = q.createLinearGradient(0, 0, 0, RW); l.addColorStop(0, c2); l.addColorStop(.06, c0); l.addColorStop(.36, c1); l.addColorStop(.94, c0); l.addColorStop(1, c2); q.fillStyle = l; q.fillRect(0, 0, L, RW);
      q.fillStyle = ink; q.globalAlpha = .55; q.fillRect(0, RW * .085, L, 1.2); q.fillRect(0, RW * .89, L, 1.2); q.globalAlpha = 1; q.font = `400 ${fs}px "Playwrite VN", cursive`; q.textBaseline = 'alphabetic';
      list.forEach(([w, x, sao]) => { q.fillText(w, x, RW * .635); if (!sao) return; const sx = x + q.measureText(w).width + gap, r = RW * .10; q.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, R1 = k % 2 ? r * .36 : r; q.lineTo(sx + Math.cos(a) * R1, RW * .5 + Math.sin(a) * R1); } q.fill(); });
      return { c, L, dai, muc: [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16) / 255) };
    }
    const X = [], Y = [], LEN = [];
    function duong(N, ax, ay, ex, ey, t, ph, amp) {        // đường uốn từ diều tới đuôi; LEN[i] = quãng đường từ diều tới mốc i, trả về cả chiều dài
      const f = (ax - ex) / (ax + 90); let l = 0;          // dải ngắn thì ít nhịp sóng hơn, bước sóng giữ nguyên
      for (let i = 0; i <= N; i++) { const s = i / N, z = s * f, e = 1 - Math.pow(1 - s, 2.6), q = Math.min(1, s * 3) * (.45 + s * .75) * amp; X[i] = ax + (ex - ax) * s + Math.cos(6.283 * (z * 2.1 - t * .27) + ph) * q * .30; Y[i] = ay + (ey - ay) * e + Math.sin(6.283 * (z * 2.1 - t * .27) + ph) * q + Math.sin(6.283 * (z * 4.3 - t * .58) + ph * 1.7) * q * .26; if (i) l += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); LEN[i] = l; }
      return l;
    }
    const DAI = [{ ph: .3, k: .92, y: 2.5, x: () => le + W * .031 }, { ph: 1.9, k: 1, y: 0, x: () => le + W * .062 }];      // dải vàng, dải xanh: pha, biên độ, cao hơn đáy mấy lần bề rộng dải, điểm dừng của đuôi
    function size() {
      const w = document.documentElement.clientWidth, r = sec.getBoundingClientRect(); K = { x: img.offsetLeft, y: img.offsetTop, w: img.offsetWidth, h: img.offsetHeight, ox: r.left }; top = K.y + K.h * .50; const h = Math.max(120, Math.min(r.height - top + 40, 640)), pad = parseFloat(getComputedStyle(sec).paddingLeft) || 0;
      if (w === W && Math.abs(h - H) < 2) return; W = w; H = h; RW = clamp(W * .036, 34, 62); cv.width = Math.round(W * D); cv.height = Math.round(H * D); cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.top = top + 'px';
      le = r.left + pad; const cho = [PT.a, PT.b].map((p) => [K.x + p[0] * K.w + r.left, K.y + p[1] * K.h - top]); trong = pad > 0 && cho[0][0] - le > W * .3; const amp = clamp(W * .030, 16, 46), dai = DAI.map((v, i) => { if (!trong) return 0; let s = 0; for (let j = 0; j < 8; j++) s += duong(60, cho[i][0], cho[i][1], v.x(), H - RW * (.9 + v.y) - amp, j * .47, v.ph, amp * v.k); return s / 8; });
      A = strip('#e3ab3c', '#ffe29a', '#a87420', '#143a78', 0, dai[0]); B = strip('#163f80', '#2a63b2', '#0b2552', '#ffe3a0', trong ? 4 : 3, dai[1]); if (G) G.anh(A, B);
    }
    size(); addEventListener('resize', size); if ('ResizeObserver' in window) new ResizeObserver(size).observe(sec);
    let gust = 0;
    function ribbon(S, ax, ay, ex, ey, t, ph, amp) {
      const N = W < 760 ? 90 : 168, dai = duong(N, ax, ay, ex, ey, t, ph, amp), f = (ax - ex) / (ax + 90), m = (S.dai || dai) / dai, cat = S.dai ? RW * .62 : 0; let pa = null;      // m: kéo chữ vừa khít dải, vì diều đảo làm dải dài ngắn vài phần trăm
      // mép dải lụa: một đường liền làm khuôn cắt, nên viền trơn dù bên trong ghép từ nhiều lát
      const tw = (s) => (.80 + .20 * Math.sin(6.283 * (s * f * 3.2 - t * .42) + ph * 2.3)) * (.05 + .95 * sm(0, .075 / f, s)), nx = [], ny = [];
      for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 1), b = Math.min(N, i + 1), dx = X[a] - X[b], dy = Y[a] - Y[b], l = Math.hypot(dx, dy) || 1, w = tw(i / N) * RW / 2; nx.push(-dy / l * w); ny.push(dx / l * w); }
      if (G) {                                             // mỗi mốc hai đỉnh hai bên mép, nới thêm 1 px để mép tan mịn trong bộ tô
        const d = new Float32Array((N + 1) * 14); for (let i = 0, j = 0; i <= N; i++) {
          const s = i / N, w = Math.max(.01, Math.hypot(nx[i], ny[i])), k = (w + 1) / w, a = Math.max(0, i - 1), b = Math.min(N, i + 1), sn = (Y[a] - Y[b]) / (Math.hypot(X[a] - X[b], Y[a] - Y[b]) || 1), sh = sn * 1.05 + Math.sin(6.283 * (s * f * 3.2 - t * .42) + ph * 2.3) * .28;
          for (const e of [-k, k]) { d[j++] = X[i] + nx[i] * e; d[j++] = Y[i] + ny[i] * e; d[j++] = 1 - LEN[i] * m / S.L; d[j++] = e; d[j++] = sh; d[j++] = w * D; d[j++] = (dai - LEN[i]) * D; }
        }
        G.ve(S, d, (N + 1) * 2, cat * D, RW * .085 * D + .6); return;
      }
      g.save(); g.setTransform(D, 0, 0, D, 0, 0); g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(X[i] + nx[i], Y[i] + ny[i]); if (cat) { let i = N; while (i > 0 && dai - LEN[i] < cat) i--; g.lineTo(X[i], Y[i]); } for (let i = N; i >= 0; i--) g.lineTo(X[i] - nx[i], Y[i] - ny[i]); g.closePath(); g.clip();
      let len = 0; for (let i = 0; i < N; i++) {
        const dx = X[i] - X[i + 1], dy = Y[i] - Y[i + 1], l = Math.hypot(dx, dy) || .01, cs = dx / l, sn = dy / l, s = i / N, w = tw(s) * 1.03 + .02, sx = S.L - (len + l) * m, an = Math.atan2(dy, dx), ext = 1 + (pa === null ? 0 : Math.abs(an - pa) * RW * .55); pa = an; len += l; if (sx < 0 || (X[i] < -40 && X[i + 1] < -40) || X[i + 1] > W + 40) continue;
        g.setTransform(cs * D, sn * D, -sn * w * D, cs * w * D, X[i + 1] * D, Y[i + 1] * D); g.drawImage(S.c, sx * D, 0, (l + ext) * m * D, S.c.height, 0, -RW / 2, l + ext, RW);
        const k = sn * 1.05 + Math.sin(6.283 * (s * f * 3.2 - t * .42) + ph * 2.3) * .28; g.fillStyle = k > 0 ? `rgba(255,250,232,${Math.min(.46, k * .55).toFixed(3)})` : `rgba(38,12,0,${Math.min(.42, -k * .58).toFixed(3)})`; g.fillRect(0, -RW / 2, l + ext, RW);
      }
      g.restore();
    }
    return (t) => {
      if (!K || !K.w) { size(); if (!K.w) return; } const v = window.kimLongSky ? window.kimLongSky.velocity() : 0; gust += (clamp(Math.abs(v) / 1600, 0, 1) - gust) * .08;
      const mx = Math.sin(t * .46) * 15 + Math.sin(t * 1.1) * 4, my = Math.cos(t * .37) * 11 + Math.sin(t * .83) * 5 - gust * 16, rot = Math.sin(t * .46 + .7) * 2.3 + Math.sin(t * 1.3) * .5 - gust * 2; img.style.transform = `translate3d(${mx.toFixed(2)}px,${my.toFixed(2)}px,0) rotate(${rot.toFixed(3)}deg)`;
      const c = Math.cos(rot / 57.3), s = Math.sin(rot / 57.3), ox = K.w * .667, oy = K.h * .35, P = ([u, w]) => { const x = u * K.w - ox, y = w * K.h - oy; return [K.x + ox + mx + x * c - y * s, K.y + oy + my + x * s + y * c]; };
      const hub = P(PT.hub), a = P(PT.a), b = P(PT.b), dx = K.ox, bw = canh.w || clamp(innerWidth * .35, 300, 640);      // dây diều buộc vào cành tre, cách mép phải màn hình 16% bề rộng cành
      path.setAttribute('d', `M${hub[0].toFixed(1)} ${hub[1].toFixed(1)} Q${(hub[0] + K.w * .26).toFixed(1)} ${(hub[1] + sec.offsetHeight * .52).toFixed(1)} ${(W - dx - bw * .16).toFixed(1)} ${(sec.offsetHeight + bw * (.052 - Math.sin(canh.g / 57.3) * .16) + canh.y).toFixed(1)}`);
      if (G) G.xoa(W, H); else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); } const amp = clamp(W * .030, 16, 46) * (1 + gust * .5), y0 = H - RW * .9 - amp, tre = reduce ? 0 : Math.sin(t * .46 - 1.2) * 10, [va, xa] = DAI;      // tre: đuôi đi theo diều nhưng chậm hơn một nhịp
      ribbon(B, b[0] + dx, b[1] - top, trong ? xa.x() + tre : -90, y0, t + 2.2, xa.ph, amp); ribbon(A, a[0] + dx, a[1] - top, trong ? va.x() + tre : -90, y0 - RW * va.y, t, va.ph, amp * va.k);
    };
  });

  /* ---------------------------------------------------------------- 100 m: chim én đưa tin
     Én bay nhanh theo đường lượn, vỗ vài nhịp rồi khép cánh lướt; con đầu ngậm phong thư, lượn qua tiêu đề xuống tới tin lớn nhất. */
  act('.kl-news', async (sec) => {
    const S = await sheet('en', 6, 4, 12), rnd = R(415), L = []; let W = 0, H = 0;
    // đường lượn: điểm theo tỉ lệ (bề ngang, bề cao mục), khép kín ngoài màn hình
    const WAY = [[[-.14, .30], [.13, .115], [.36, .165], [.58, .085], [.80, .185], [1.16, .06]], [[1.14, .10], [.80, .055], [.55, .15], [.32, .06], [.10, .16], [-.16, .08]], [[-.12, .10], [.24, .045], [.52, .10], [.74, .035], [1.14, .13]], [[1.12, .40], [.90, .16], [.62, .05], [.36, .10], [-.14, .02]]];
    const at = (P, u) => { const n = P.length - 1, x = clamp(u, 0, .9999) * n, i = Math.floor(x), t = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)], f = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); return [f(0) * W, f(1) * H]; };
    function size() { const w = sec.clientWidth, h = sec.offsetHeight; if (w === W && h === H) return; W = w; H = h; L.splice(0).forEach((b) => b.c.remove()); const k = small() ? .62 : clamp(W / 1477, .8, 1.3);
      [[210, 0, 9.5, 0, 1], [118, 1, 7.6, 2.2, 0], [96, 2, 8.4, 4.6, 0], [82, 3, 7.0, 6.4, 0]].forEach(([s, w, dur, wait, mail]) => { const c = layer(sec, 'kl-en', s * k, s * k * S.fh / S.fw); c.width = Math.min(S.fw, c.width); c.height = Math.round(c.width * S.fh / S.fw); if (mail) c.style.zIndex = 2; L.push({ c, g: c.getContext('2d'), s: s * k, P: WAY[w], dur, u: -wait / dur, mail, ph: rnd(), rest: 0, last: -1, rot: 0 }); }); }
    size(); addEventListener('resize', size); if ('ResizeObserver' in window) new ResizeObserver(size).observe(sec);
    if (reduce) L.forEach((b, i) => { b.u = [.42, .6, .3, .5][i]; });
    return (t, dt) => L.forEach((b) => {
      b.u += dt / b.dur; if (b.u > 1) b.u = -(b.mail ? .55 : .3 + rnd() * .8); if (b.u < 0) { b.c.style.visibility = 'hidden'; return; } b.c.style.visibility = 'visible';
      b.rest -= dt; if (b.rest < -1.1 - b.s * .004) b.rest = .38 + rnd() * .3; const f0 = ((b.ph % 1) + 1) % 1; if (!(b.rest > 0 && Math.abs(f0 - .16) < .06)) b.ph += dt * (b.mail ? 4.2 : 5.6);
      const f = Math.floor((((b.ph % 1) + 1) % 1) * S.n) + (b.mail ? S.n : 0); if (f !== b.last) { b.last = f; b.g.globalCompositeOperation = 'copy'; b.g.imageSmoothingQuality = 'high'; b.g.drawImage(S.im, (f % S.cols) * S.fw, Math.floor(f / S.cols) * S.fh, S.fw, S.fh, 0, 0, b.c.width, b.c.height); }
      const p = at(b.P, b.u), q = at(b.P, b.u + .012), dir = q[0] >= p[0] ? 1 : -1, an = Math.atan2(q[1] - p[1], Math.abs(q[0] - p[0])) * 57.3; b.rot += (clamp(an, -38, 38) - b.rot) * (dt ? 1 - Math.exp(-dt * 8) : 1);
      b.c.style.transform = `translate3d(${(p[0] - b.s / 2).toFixed(1)}px,${(p[1] - b.s * .4).toFixed(1)}px,0) scaleX(${dir}) rotate(${b.rot.toFixed(2)}deg)`;
    });
  });

  /* cành tre ở ngọn cây: cành la đà bên phải (gần, lướt nhanh hơn trang), khóm tre ở góc phải dưới hai tin nhỏ; đu đưa theo gió */
  act('.kl-news', (sec) => {
    const mk = (c) => { const e = document.createElement('i'); e.className = 'kl-vat kl-tre ' + c; e.setAttribute('aria-hidden', 'true'); sec.append(e); return e; }, a = mk('kl-tre--canh'), b = mk('kl-tre--khom');
    return (t) => { const r = sec.getBoundingClientRect(), H = innerHeight, v = window.kimLongSky ? clamp(window.kimLongSky.velocity() / 2600, -1, 1) : 0, g = reduce ? 0 : Math.sin(t * .7) * .9 + Math.sin(t * 1.9 + 1) * .35 - v * 3, u = reduce ? 0 : clamp(r.top / H, -1, 1), w = clamp((r.bottom - H) / H, -1, 1.2);
      canh.y = u * H * .16 - H * .05; canh.g = g; canh.w = a.offsetWidth;
      a.style.transform = `translate3d(0,${canh.y.toFixed(1)}px,0) rotate(${g.toFixed(2)}deg)`; b.style.transform = `translate3d(0,${(reduce ? 0 : w * H * .10).toFixed(1)}px,0) rotate(${(-g * .8).toFixed(2)}deg)`; };
  });

  /* ---------------------------------------------------------------- 2.000 m: sợi chỉ vàng qua cơn giông
     Vẽ đường cong đi qua tâm các viên ngọc; ngọc sáng gần nhất soi vào mây quanh nó. Độ dài đã kéo do kimlong-home.js đặt (--kl-thread). */
  (function thread() {
    const list = main.querySelector('[data-kl-steps]'), svg = list && list.querySelector('[data-kl-day]'); if (!svg) return; const steps = [].slice.call(list.querySelectorAll('.kl-claim__step'));
    const draw = () => {
      const o = list.getBoundingClientRect(), v = innerWidth <= 1100, P = steps.map((li) => { const r = li.querySelector('.kl-claim__pearl').getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; }); if (!o.width) return;
      const L = P[P.length - 1], end = v ? [L[0], L[1] + 60] : [o.width, L[1] + 10], pts = P.concat([end]); let d = 'M' + pts[0].map((n) => n.toFixed(1)).join(' ');
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1]; d += v ? ` L${b[0].toFixed(1)} ${b[1].toFixed(1)}` : ` C${(a[0] + dx * .42).toFixed(1)} ${(a[1] + dy * .02 - 7).toFixed(1)} ${(a[0] + dx * .58).toFixed(1)} ${(b[1] - dy * .02 + 7).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }
      svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
    };
    draw(); addEventListener('resize', draw); addEventListener('load', draw); if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    if (window.kimLongSky && window.kimLongSky.lamp) window.kimLongSky.onframe(() => {
      const lit = steps.filter((li) => li.classList.contains('is-lit')), li = lit[lit.length - 1]; if (!li) { window.kimLongSky.lamp(null); return; }
      const r = li.querySelector('.kl-claim__pearl').getBoundingClientRect(); window.kimLongSky.lamp(r.top > innerHeight + 300 || r.top < -400 ? null : [r.left + r.width / 2, r.top + r.height / 2, 260, 1.5]);
    });
  })();
})();
