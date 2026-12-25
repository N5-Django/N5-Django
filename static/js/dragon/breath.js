import * as THREE from 'three';
import { PREMUL } from './fx.js';

/*
 * Kim Long – LUỒNG PHUN: một canvas WebGL phủ cả màn hình (đè lên chữ và menu), chỉ hiện ~3 giây lúc rồng phun.
 * ─────────────────────────────────────────────────────────────────────────────
 * KHÔNG phải lửa (lửa cháy kỵ với công ty bảo hiểm): đây là "kim quang" – lõi sáng, dải lụa vàng xoắn quanh, sương vàng, kim tuyến, lá
 * vàng và những viên ngọc ("nhả ngọc phun châu"). Bảng màu chỉ có vàng kim → kem → trắng, không có đỏ cam.
 * Luồng tính như vòi nước thật: khối sáng rời miệng ở thời điểm nào thì bay theo hướng miệng lúc đó với tốc độ V, nên khi rồng quay đầu,
 * luồng phun uốn theo có độ trễ. Bắt đầu: đầu luồng lao ra; tắt: đuôi luồng rời miệng bay nốt.
 * Biên đạo (giây kể từ lúc bung miệng), xem PLAN và at():
 *   1. quét ngang tiêu đề từ phía rồng – chữ chìm trong lửa rồi hiện ra bằng vàng ròng;
 *   2. ngẩng đầu, vung luồng lửa lên menu, quét từ logo tới nút Menu – menu thành hoành phi sơn mài thếp vàng;
 *   3. bình minh lan ra từ miệng, trời sáng lại.
 * kimlong-bless.js đọc các mốc này qua kimLongDragon.wave() để đổi màu chữ / menu đúng chỗ lửa đang quét.
 */
export const PLAN = {
  V: 2700,                 // px/giây: tốc độ khối lửa
  title: [0.05, 0.98],     // mép lửa quét hết tiêu đề
  nav: [1.1, 1.92],        // mép lửa quét hết menu
  off: 1.78,               // rồng thôi phun
  dawn: [1.86, 2.85],      // bình minh
  end: 4.6,                // lá vàng rơi hết, gỡ lớp phủ
};

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);

export function createBreath({ noise, small }) {
  const LEN = 72, MAX = small ? 260 : 620, VS = 'uniform vec2 uRes; vec4 px(vec2 q){ return vec4(q.x / uRes.x * 2. - 1., 1. - q.y / uRes.y * 2., 0., 1.); }\n';
  let cv = null, renderer = null, scene = null, cam = null, W = 1, H = 1, plan = null, last = -1, quality = 1;
  const res = new THREE.Vector2(1, 1), uT = { value: 0 }, uRes = { value: res }, uN = { value: noise };
  let jet = null, halo = null, ring = null, parts = null, jp, jn, js, iA, iB, iC;

  function init() {
    cv = document.createElement('canvas'); cv.className = 'kl-bless-layer'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true;
    document.body.appendChild(cv);
    renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    renderer.setClearColor(0, 0); renderer.setPixelRatio(1); renderer.setSize(8, 8, false);
    scene = new THREE.Scene(); cam = new THREE.Camera();

    // ---- luồng lửa: dải LEN đoạn, tâm + pháp tuyến tính mỗi khung trên CPU
    const g = new THREE.BufferGeometry(), id = [];
    jp = new Float32Array(LEN * 2 * 3); jn = new Float32Array(LEN * 2 * 3); js = new Float32Array(LEN * 2 * 4);
    for (let i = 0; i < LEN - 1; i++) id.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    const dyn = (a, n) => new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', dyn(jp, 3)); g.setAttribute('aN', dyn(jn, 3)); g.setAttribute('aS', dyn(js, 4)); g.setIndex(id);
    const jv = VS + 'attribute vec3 aN; attribute vec4 aS; uniform float uWide; varying vec4 vS; void main(){ vS = aS; gl_Position = px(position.xy + aN.xy * aS.y * aN.z * uWide); }';
    halo = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uRes, uN, uT, uWide: { value: 2.5 } }, ...PREMUL, side: THREE.DoubleSide, vertexShader: jv,
      fragmentShader: `varying vec4 vS; uniform sampler2D uN; uniform float uT; void main(){ float e = 1. - abs(vS.y), n = texture2D(uN, vec2(vS.x / 700. - uT * 3., vS.y * .3)).r;
        float a = e * e * vS.z * (.30 + .34 * n) * (1. - .5 * smoothstep(.7, 1.25, vS.w)); gl_FragColor = vec4(vec3(1., .74, .28) * a, a * .42); }` }));
    jet = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uRes, uN, uT, uWide: { value: 1 } }, ...PREMUL, side: THREE.DoubleSide, vertexShader: jv,
      fragmentShader: /* glsl */`
        precision highp float; varying vec4 vS; uniform sampler2D uN; uniform float uT;   // vS: quãng đường (px), ngang −1…1, đậm nhạt, quãng đường / khoảng cách đích
        void main() {
          float x = vS.x, v = vS.y, u = vS.w, dens = vS.z, far = smoothstep(0., .9, u);
          float n1 = texture2D(uN, vec2(x / 980. - uT * 3.0, v * .20 + uT * .11)).r;
          float n2 = texture2D(uN, vec2(x / 420. - uT * 6.4 + n1 * .28, v * .46 + n1 * .36)).g;
          float n3 = texture2D(uN, vec2(x / 190. - uT * 12. + n2 * .2, v * .85 - n1 * .3)).g;
          // dải lụa vàng xoắn quanh lõi: nửa vòng ở phía trước sáng, nửa vòng phía sau chìm → thấy được khối tròn đang xoáy
          float silk = 0., lit = 0.;
          for (int i = 0; i < 6; i++) {
            float k = float(i), ph = x / (74. + 31. * k) - uT * (33. - 3.2 * k) + k * 1.93 + n1 * 2.2;
            float y = sin(ph) * (.20 + .115 * k) * (.72 + .28 * far) + (n2 - .5) * .30 * far, w = .022 + .013 * k + .035 * far, d = (v - y) / w, g = exp(-d * d);
            float front = .5 + .5 * cos(ph); silk += g * (.25 + .75 * front); lit += g * front * front;
          }
          float e = 1. - abs(v), core = exp(-v * v * mix(70., 13., far)) * mix(1.25, .62, far);
          float mist = e * 1.35 + ((n1 * .5 + n2 * .34 + n3 * .22) - .54) * mix(.55, 1.75, far) - .10 - .22 * smoothstep(.6, 1.3, u);
          float gl = texture2D(uN, vec2(x / 620. - uT * 5.2, v * .27)).a; gl = smoothstep(.80, .97, gl) * smoothstep(0., .5, e);
          float body = mist + core * .8 + silk * .16; body = body * mix(.55, 1., dens) - (1. - dens) * 1.3;
          float a = smoothstep(.02, .62, body); if (a < .004) discard;
          float heat = clamp(.16 + mist * .30 + core * .55 + silk * .20 + lit * .22 + (n3 - .5) * .22 - .14 * far, 0., 1.);
          vec3 c = mix(vec3(.50, .31, .05), vec3(.86, .58, .13), smoothstep(.0, .26, heat));
          c = mix(c, vec3(.98, .78, .30), smoothstep(.22, .48, heat));
          c = mix(c, vec3(1., .92, .66), smoothstep(.46, .74, heat));
          c = mix(c, vec3(1., .995, .95), smoothstep(.72, .98, heat));
          c = mix(c, vec3(1., .99, .90), gl * .9); a = max(a * mix(.62, 1., smoothstep(.05, .45, heat)), gl * a);
          gl_FragColor = vec4(c * a, a);
        }` }));
    halo.frustumCulled = jet.frustumCulled = false; halo.renderOrder = 0; jet.renderOrder = 1; scene.add(halo, jet);

    // ---- sóng xung kích lúc bung miệng
    ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uRes, uN, uT, uC: { value: new THREE.Vector2() }, uR: { value: 1 }, uP: { value: 0 } }, ...PREMUL,
      vertexShader: VS + 'uniform vec2 uC; uniform float uR; varying vec2 v; void main(){ v = position.xy; gl_Position = px(uC + position.xy * vec2(1., -1.) * uR); }',
      fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D uN; uniform float uP;
        void main(){ float r = length(v); if (r > 1.) discard; float th = atan(v.y, v.x) / 6.28318, n = texture2D(uN, vec2(th * 3., uP * .3)).b;
          float n0 = texture2D(uN, vec2(th * 2., .71)).r, line = exp(-pow((r - .90 + .03 * (n0 - .5)) / (.012 + .02 * n0), 2.)) * (.35 + .9 * n0) + .5 * exp(-pow((r - .76) / .09, 2.)) * n, spoke = pow(texture2D(uN, vec2(th * 9., .37)).b, 6.) * smoothstep(.10, .55, r) * smoothstep(.95, .6, r) * .7;
          float k = pow(1. - uP, 1.6), a = (line * .95 + spoke * .8) * k, f = exp(-r * r * 9.) * pow(1. - uP, 5.) * 1.2;
          gl_FragColor = vec4(vec3(1., .82, .45) * a + vec3(1., .93, .74) * f, clamp(a * .7 + f, 0., 1.)); }` }));
    ring.frustumCulled = false; ring.renderOrder = 2; scene.add(ring);

    // ---- hạt: 0 cụm sương vàng, 1 đốm sáng, 2 lá vàng, 3 tia, 4 sao lấp lánh, 5 viên ngọc (vẽ đúng thứ tự này)
    const pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); pg.setIndex([0, 1, 2, 1, 3, 2]);
    iA = new Float32Array(MAX * 4); iB = new Float32Array(MAX * 4); iC = new Float32Array(MAX * 4);
    const inst = (a) => new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage);
    pg.setAttribute('iA', inst(iA)); pg.setAttribute('iB', inst(iB)); pg.setAttribute('iC', inst(iC));
    parts = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: { uRes, uN, uT }, ...PREMUL, side: THREE.DoubleSide,
      vertexShader: VS + `attribute vec4 iA, iB, iC; varying vec2 v; varying vec4 vB, vC; void main(){ v = position.xy; vB = iB; vC = iC; float c = cos(iB.x), s = sin(iB.x);
        vec2 q = position.xy * iA.zw; gl_Position = px(iA.xy + vec2(q.x * c - q.y * s, q.x * s + q.y * c)); }`,
      fragmentShader: /* glsl */`
        precision highp float; varying vec2 v; varying vec4 vB, vC; uniform sampler2D uN;
        float ray(vec2 p) { p = abs(p); return exp(-p.y * 34. * (.35 + 2.6 * p.x)) * pow(max(0., 1. - p.x), 2.4); }
        void main() {
          float k = vB.y, r = length(v); vec4 o = vec4(0.);
          if (k < .5) {                                    // cụm sương vàng, tan dần theo tuổi
            float n = texture2D(uN, v * .16 + vB.w * 7. + vec2(0., vB.z * .16)).r, m = texture2D(uN, v * .36 - vB.w * 3. + n * .3).g;
            float b = pow(max(0., 1. - r), 1.25) * (.35 + 1.3 * (n * .55 + m * .45)), h = clamp(b * 1.1 - vB.z * .3, 0., 1.), a = b * (1. - vB.z) * .85;
            vec3 c = mix(vec3(.86, .60, .16), vec3(1., .90, .60), h); o = vec4(c * a, a * .8) * vC.a;
          } else if (k < 1.5) { float a = pow(max(0., 1. - r), 1.6); o = vec4(mix(vC.rgb, vec3(1., .97, .88), a * a) * a, a) * vC.a; }
          else if (k < 2.5) { vec2 q = abs(v) + (texture2D(uN, v * .11 + vB.w).r - .5) * .34; vec2 w = fwidth(v) * 1.2 + .02; float a = smoothstep(1., 1. - w.x * 1.4, q.x) * smoothstep(1., 1. - w.y * 1.4, q.y); o = vec4(vC.rgb * a, a) * vC.a; }
          else if (k < 3.5) { float a = pow(1. - abs(v.y), 1.5) * smoothstep(-1., .7, v.x) * smoothstep(1., .82, v.x); o = vec4(mix(vC.rgb, vec3(1., .97, .86), a * a * .9) * a, a * .9) * vC.a; }
          else if (k > 4.5) {                              // viên ngọc: khối cầu xà cừ ánh vàng
            float z = sqrt(max(0., 1. - r * r)), a = smoothstep(1., .90, r); vec3 nn = vec3(v.x, -v.y, z);
            float df = clamp(dot(nn, normalize(vec3(-.5, .65, .6))), 0., 1.), sp = pow(clamp(dot(nn, normalize(vec3(-.32, .42, .85))), 0., 1.), 26.), rm = pow(1. - z, 2.2);
            vec3 c = mix(vec3(.62, .42, .13), vec3(1., .93, .76), df) + vec3(1., .82, .45) * rm * .55 + sp; o = vec4(min(c, vec3(1.)) * a, a) * vC.a;
          }
          else { vec2 d = vec2(v.x + v.y, v.x - v.y) * .7071 * 2.1; float s = ray(v) + ray(v.yx) + .5 * (ray(d) + ray(d.yx)) * step(max(abs(d.x), abs(d.y)), 1.), c0 = exp(-r * r * 60.), h = exp(-r * 5.) * .35;
            float a = clamp(s + c0 + h, 0., 1.); o = vec4(mix(vC.rgb, vec3(1., .985, .93), clamp(s * .75 + c0, 0., 1.)) * a, a * .92) * vC.a; }
          if (o.a < .003) discard; gl_FragColor = o;
        }` }));
    parts.frustumCulled = false; parts.renderOrder = 3; scene.add(parts);
    return renderer.compileAsync ? renderer.compileAsync(scene, cam) : renderer.compile(scene, cam);
  }

  // ---------------------------------------------------------------- hạt
  const P = Array.from({ length: MAX }, () => ({ k: -1 })); let cursor = 0;
  function add(k, o) {
    for (let i = 0; i < MAX; i++) { cursor = (cursor + 1) % MAX; if (P[cursor].k < 0) break; if (i === MAX - 1) return; }
    Object.assign(P[cursor], { k, age: 0, life: 1, x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, s: 6, r: 0, vr: 0, fl: 0, vf: 0, sway: 0, seed: Math.random(), a: 1, delay: 0 }, o);
  }
  const LEAF = [[.45, .31, .10], [.62, .43, .14], [.80, .58, .20], [.90, .70, .30], [.98, .84, .48], [1, .95, .76]];
  const EMBER = [1, .78, .32];
  const RAY = [.97, .74, .24];
  const unit = () => (small ? 0.72 : 1);
  function leaf(x, y, vx, vy, life) { add(2, { x, y, vx, vy, life, g: 210, drag: 0.32, s: rand(3, 7.5) * unit(), r: rand(0, 6.28), vr: rand(-5, 5), fl: rand(0, 6.28), vf: rand(5, 13), sway: rand(16, 44) }); }
  function spark(x, y, vx, vy, life, w = 1) { add(3, { x, y, vx, vy, life, g: 420, drag: 0.16, s: rand(1, 2.1) * w }); }
  function star(x, y, s, life, delay = 0) { add(4, { x, y, s: s * unit(), life, r: rand(-0.25, 0.25), vr: rand(-0.5, 0.5), delay }); }
  function puff(x, y, vx, vy, s, life) { add(0, { x, y, vx, vy, s: s * unit(), life, r: rand(0, 6.28), vr: rand(-1.4, 1.4), drag: 0.12, g: -60 }); }
  function pearl(x, y, vx, vy, life) { add(5, { x, y, vx, vy, life, g: 620, drag: 0.42, s: rand(4.2, 8.4) * unit(), r: 0 }); }
  function ember(x, y, vx, vy, s, life) { add(1, { x, y, vx, vy, s: s * unit(), life, drag: 0.3, g: -26, sway: rand(6, 18), fl: rand(0, 6.28), vf: rand(3, 8) }); }
  function stepParts(dt) {
    let n = 0;
    for (let kind = 0; kind < 6; kind++) for (const p of P) {
      if (p.k !== kind) continue;
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.age += dt; const q = p.age / p.life;
      if (q >= 1) { p.k = -1; continue; }
      const f = Math.pow(p.drag, dt); p.vx *= f; p.vy = p.vy * f + p.g * dt; p.fl += p.vf * dt; p.r += p.vr * dt;
      p.x += (p.vx + (p.sway ? Math.sin(p.fl * 0.55) * p.sway : 0)) * dt; p.y += p.vy * dt;
      let sx = p.s, sy = p.s, rot = p.r, a = p.a, c = kind === 3 ? RAY : EMBER;
      if (kind === 0) { sx = sy = p.s * (0.45 + 0.75 * Math.sqrt(q)); a *= Math.min(1, q * 9); }
      else if (kind === 1) { sx = sy = p.s * (1 - 0.35 * q); a *= Math.min(1, q * 8) * (1 - q) * (0.7 + 0.3 * Math.sin(p.fl * 3)); }
      else if (kind === 2) { const t = Math.abs(Math.cos(p.fl)); sx = p.s * Math.max(0.1, t); sy = p.s * 0.72; a *= Math.min(1, q * 14) * Math.min(1, (1 - q) * 3); c = LEAF[Math.min(5, Math.floor(t * 6))]; }
      else if (kind === 3) { const v = Math.hypot(p.vx, p.vy); sx = Math.max(p.s * 2, Math.min(70, v * 0.028)); sy = p.s; rot = Math.atan2(p.vy, p.vx); a *= (1 - q) * Math.min(1, q * 20); }
      else if (kind === 5) { sx = sy = p.s; a *= Math.min(1, q * 16) * Math.min(1, (1 - q) * 5); }
      else { const b = q < 0.28 ? q / 0.28 : Math.pow(1 - (q - 0.28) / 0.72, 1.5); sx = sy = p.s * (0.35 + 0.65 * b); a *= Math.min(1, b * 1.25); c = [.93, .66, .22]; }
      iA.set([p.x, p.y, sx, sy], 4 * n); iB.set([rot, kind, q, p.seed], 4 * n); iC.set([c[0], c[1], c[2], a], 4 * n);
      if (++n >= MAX) break;
    }
    parts.geometry.instanceCount = n;
    for (const k of ['iA', 'iB', 'iC']) { const at = parts.geometry.attributes[k]; at.clearUpdateRanges(); at.addUpdateRange(0, 4 * n); at.needsUpdate = true; }
    return n;
  }

  // ---------------------------------------------------------------- biên đạo: mọi mốc theo giây tb kể từ lúc bung miệng
  const O = { aim: { x: 0, y: 0 }, titleX: null, navX: null, title: 0, nav: 0, dawn: 0, jet: 0 };
  function at(tb) {
    if (!plan) return null;
    const { title: T, nav: N, dir } = plan, a = clamp01((tb - PLAN.title[0]) / (PLAN.title[1] - PLAN.title[0])), b = clamp01((tb - PLAN.nav[0]) / (PLAN.nav[1] - PLAN.nav[0]));
    const eT = 1 - Math.pow(1 - a, 1.55), eN = b * b * (3 - 2 * b);
    O.title = eT; O.nav = eN; O.dawn = clamp01((tb - PLAN.dawn[0]) / (PLAN.dawn[1] - PLAN.dawn[0])); O.jet = tb >= 0 && tb < PLAN.off ? 1 : 0;
    O.titleX = T ? (dir < 0 ? lerp(T.r + 40, T.l - 60, eT) : lerp(T.l - 40, T.r + 60, eT)) : null;
    O.navX = N ? lerp(N.l - 60, N.r + 60, eN) : null;
    // đích của luồng lửa: theo mép quét ở tiêu đề (đảo lên xuống cho phủ hết các dòng) → vung lên menu → theo mép quét của menu
    let tx = 0, ty = 0, nx = 0, ny = 0;
    if (T) { const h = T.b - T.t; tx = O.titleX + dir * 40; if (plan.steep) tx = Math.min(tx, plan.mouth.x - 20); ty = lerp(T.t, T.b, 0.5) + Math.sin(tb * 13) * h * 0.20 * (1 - 0.5 * a); }
    if (N) { nx = Math.min(O.navX, plan.reach); ny = N.y; }
    const w = T && N ? sm(PLAN.title[1] - 0.14, PLAN.nav[0] + 0.10, tb) : N ? 1 : 0;
    O.aim.x = lerp(tx, nx, w); O.aim.y = lerp(ty, ny, w);
    return O;
  }

  // Vùng nhớ của lớp phủ chỉ cấp lại khi cửa sổ đổi cỡ hẳn (xoay máy). Thanh địa chỉ co giãn hay lần phun sau thì dùng tiếp canvas cũ, CSS
  // tự kéo vừa màn hình: đổi cỡ một canvas đã từng hiện thì có bản WebKit không vẽ nó ra nữa.
  let sizeW = 0, sizeH = 0;
  function fitLayer() {
    if (Math.abs(W - sizeW) < sizeW * 0.2 && Math.abs(H - sizeH) < sizeH * 0.2) return;
    sizeW = W; sizeH = H;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.4) * (quality < 1 ? 0.75 : 1)); renderer.setSize(W, H, false);
  }

  // o: { title {l,r,t,b} | null, lines [{l,r,t,b}], nav {l,r,y,h} | null, mouth {x,y}, k, quality, bend, steep } – toạ độ khung nhìn (px)
  function start(o) {
    if (!renderer) { try { init(); } catch (e) { renderer = null; return false; } }
    quality = o.quality || 1; W = window.innerWidth; H = window.innerHeight; res.set(W, H);
    fitLayer();
    // reach: trên menu, luồng chỉ đuổi tới đây rồi giữ nguyên, vàng tự chảy tiếp sang phải.
    // steep (màn hẹp: rồng đậu giữa menu và tiêu đề): luồng luôn đi bên trái thân rồng, táp vào đầu trái của tiêu đề / menu rồi vàng loang
    // sang phải. Không có nó thì luồng bắn đè lên chính thân rồng, và lúc quét menu rồng ngửa thẳng đứng, đầu khuất sau thanh menu
    const away = Math.max(30, o.nav ? (o.steep || 0) * (o.mouth.y - o.nav.y) : 0);
    plan = Object.assign({ dir: o.steep || (o.title && o.mouth.x < (o.title.l + o.title.r) / 2) ? 1 : -1, reach: o.steep ? o.mouth.x - away : Math.max(o.mouth.x - 30, 60), sy: window.scrollY, gone: 0 }, o);
    for (const p of P) p.k = -1;
    hist.length = 0; acc.fill(0); last = 0; opened = false; cv.hidden = false; cv.style.opacity = '';
    return true;
  }

  // ---------------------------------------------------------------- luồng lửa
  const hist = [], acc = new Float32Array(8), Q = { x: 0, y: 0 }; let opened = false;
  function past(t) {        // trạng thái miệng + đích ở thời điểm t (nội suy)
    let i = hist.length - 1; while (i > 0 && hist[i - 1].t > t) i--;
    const b = hist[i], a = hist[Math.max(0, i - 1)], f = b.t > a.t ? clamp01((t - a.t) / (b.t - a.t)) : 1, o = {};
    for (const k of ['mx', 'my', 'fx', 'fy', 'ax', 'ay']) o[k] = lerp(a[k], b[k], f);
    return o;
  }
  function curve(h, s, out) {   // vị trí của khối lửa đã bay quãng s: rời miệng theo hướng mõm, uốn dần về đích, qua đích thì đi thẳng
    const dx = h.ax - h.mx, dy = h.ay - h.my, D = Math.max(80, Math.hypot(dx, dy)), l = Math.hypot(h.fx, h.fy) || 1, c = plan.bend || 0.36, u = s / D;
    const cx = h.mx + h.fx / l * D * c, cy = h.my + h.fy / l * D * c, q = Math.min(1, u), p = 1 - q;
    out.x = p * p * h.mx + 2 * p * q * cx + q * q * h.ax; out.y = p * p * h.my + 2 * p * q * cy + q * q * h.ay;
    if (u > 1) { const ex = h.ax - cx, ey = h.ay - cy, e = Math.hypot(ex, ey) || 1; out.x += ex / e * (s - D); out.y += ey / e * (s - D); }
    out.u = u; return out;
  }
  const cx = new Float32Array(LEN), cy = new Float32Array(LEN);
  function buildJet(tb) {
    const k = plan.k, reach = Math.min(PLAN.V * Math.max(0, tb), Math.hypot(W, H) * 0.95) + 1;
    let any = 0;
    for (let i = 0; i < LEN; i++) {
      const s = Math.pow(i / (LEN - 1), 1.15) * reach, te = tb - s / PLAN.V;
      curve(past(Math.max(0, te)), s, Q); cx[i] = Q.x; cy[i] = Q.y;
      const d = sm(-0.004, 0.05, te) * (1 - sm(PLAN.off - 0.16, PLAN.off, te)) * (1 - sm(1.04, 1.42, Q.u));
      const w = k * 0.13 + 0.215 * s * (1 - 0.22 * Math.min(1, s / 1100)) * (1 + 0.55 * sm(0.8, 1.35, Q.u));
      for (let q = 0; q < 2; q++) { const j = 2 * i + q; jp[3 * j] = Q.x; jp[3 * j + 1] = Q.y; jn[3 * j + 2] = w; js.set([s, q ? 1 : -1, d, Q.u], 4 * j); }
      any = Math.max(any, d);
    }
    for (let i = 0; i < LEN; i++) {
      const a = Math.max(0, i - 1), b = Math.min(LEN - 1, i + 1), dx = cx[b] - cx[a], dy = cy[b] - cy[a], l = Math.hypot(dx, dy) || 1;
      for (let q = 0; q < 2; q++) { jn[3 * (2 * i + q)] = -dy / l; jn[3 * (2 * i + q) + 1] = dx / l; }
    }
    for (const n of ['position', 'aN', 'aS']) jet.geometry.attributes[n].needsUpdate = true;
    jet.visible = halo.visible = any > 0.01;
  }
  const every = (i, rate, dt, fn) => { acc[i] += rate * dt * (quality < 1 ? 0.55 : 1) * (small ? 0.5 : 1); while (acc[i] >= 1) { acc[i] -= 1; fn(); } };

  // khách cuộn trang giữa lúc phun: tiêu đề trôi theo trang nên đích của luồng trôi theo
  function scrolled() {
    const d = plan.sy - window.scrollY; if (!d) return;
    plan.sy = window.scrollY;
    for (const b of [plan.title].concat(plan.lines || [])) if (b) { b.t += d; b.b += d; }
    for (const h of hist) { h.my += d; if (h.t < PLAN.nav[0]) h.ay += d; }
  }
  // miệng rồng ra khỏi màn hình: lớp phun tan trong 0,25 giây rồi ẩn; các mốc vẫn chạy để tiêu đề + menu được thếp vàng đúng nhịp
  function leave(dt) {
    if (!plan || plan.gone >= 1) return;
    plan.gone = Math.min(1, plan.gone + dt / 0.25);
    if (plan.gone < 1) cv.style.opacity = (1 - plan.gone).toFixed(2); else cv.hidden = true;
  }

  // m: { x, y, fx, fy } miệng + hướng mõm (px khung nhìn). Trả về false khi đã xong
  function step(tb, m) {
    if (!plan || !renderer) return false;
    const dt = Math.max(0, Math.min(0.05, tb - last)); last = tb; uT.value = tb + 3;
    scrolled();
    if (plan.gone > 0 || m.y < -40 || m.y > H + 40) { leave(dt); if (plan.gone >= 1) return tb < PLAN.end; }
    else if (tb > PLAN.end - 0.4) cv.style.opacity = clamp01((PLAN.end - tb) / 0.4).toFixed(2);          // vài hạt cuối tan dần, không tắt phụt
    const o = at(tb), k = plan.k, T = plan.title, N = plan.nav;
    hist.push({ t: tb, mx: m.x, my: m.y, fx: m.fx, fy: m.fy, ax: o.aim.x, ay: o.aim.y }); if (hist.length > 240) hist.shift();
    buildJet(tb);
    const rp = clamp01(tb / 0.62); ring.visible = rp < 1;
    if (ring.visible) { const u = ring.material.uniforms; u.uC.value.set(m.x, m.y); u.uR.value = k * (0.8 + 9.5 * (1 - Math.pow(1 - rp, 2.6))); u.uP.value = rp; }
    if (dt > 0) {
      const ang = Math.atan2(o.aim.y - m.y, o.aim.x - m.x);
      if (!opened) { opened = true;                                       // bung miệng: chùm tia lửa + hơi nóng
        for (let i = 0; i < (small ? 26 : 64); i++) { const a = ang + rand(-0.9, 0.9), v = rand(500, 2100); spark(m.x, m.y, Math.cos(a) * v, Math.sin(a) * v, rand(0.25, 0.7), 1.2); }
        for (let i = 0; i < 7; i++) { const a = ang + rand(-0.7, 0.7), v = rand(120, 700); puff(m.x, m.y, Math.cos(a) * v, Math.sin(a) * v, k * rand(0.7, 1.4), rand(0.3, 0.6)); }
        for (let i = 0; i < 8; i++) star(m.x + rand(-1, 1) * k * 0.7, m.y + rand(-1, 1) * k * 0.7, rand(20, 54), rand(0.3, 0.6)); }
      if (o.jet) {
        every(0, 210, dt, () => {                                         // tia lửa văng dọc luồng
          const s = Math.pow(Math.random(), 0.8) * Math.hypot(o.aim.x - m.x, o.aim.y - m.y); curve(past(tb - s / PLAN.V), s, Q);
          const a = ang + rand(-0.32, 0.32), v = rand(700, 2100), off = rand(-1, 1) * (k * 0.1 + s * 0.15);
          spark(Q.x - Math.sin(ang) * off, Q.y + Math.cos(ang) * off, Math.cos(a) * v, Math.sin(a) * v - 60, rand(0.2, 0.55)); });
        every(1, 80, dt, () => { const s = rand(0.12, 0.98) * Math.hypot(o.aim.x - m.x, o.aim.y - m.y); curve(past(tb - s / PLAN.V), s, Q);
          const off = rand(-1, 1) * s * 0.19; star(Q.x - Math.sin(ang) * off, Q.y + Math.cos(ang) * off, rand(9, 34), rand(0.25, 0.6)); });
        every(7, 15, dt, () => { const a = ang + rand(-0.2, 0.2), v = rand(900, 1900); pearl(m.x, m.y, Math.cos(a) * v, Math.sin(a) * v - 90, rand(0.8, 1.5)); });   // nhả ngọc
      }
      if (T && tb > PLAN.title[0] && o.title < 1) {                       // mép lửa trên tiêu đề
        const X = o.titleX, hit = plan.lines.filter((l) => X > l.l - 20 && X < l.r + 20), L = hit.length ? hit : [T];
        const y = () => { const l = L[Math.floor(Math.random() * L.length)]; return rand(l.t, l.b); };
        every(2, 150, dt, () => { const yy = y(); leaf(X + rand(-20, 60), yy, -plan.dir * rand(-120, 420), rand(-420, -40), rand(1.3, 2.7)); });
        every(3, 120, dt, () => { const a = rand(-2.6, -0.5); spark(X, y(), Math.cos(a) * rand(200, 900), Math.sin(a) * rand(200, 900), rand(0.3, 0.8)); });
        every(4, 46, dt, () => star(X - plan.dir * rand(10, 170), y(), rand(16, 46), rand(0.45, 0.95), rand(0, 0.25)));
        every(5, 26, dt, () => puff(X, y(), rand(-160, 160), rand(-200, -20), rand(60, 130), rand(0.5, 1.0)));
      }
      if (N && o.nav > 0 && o.nav < 1) {                                  // mép lửa trên menu: lửa táp vào rồi toé xuống, chạy dọc thanh
        const X = o.navX, y = () => N.y + rand(-0.4, 0.5) * N.h;
        every(2, 150, dt, () => leaf(X + rand(-50, 20), N.y + N.h * 0.4, rand(-120, 340), rand(-90, 170), rand(1.2, 2.4)));
        every(3, 230, dt, () => { const a = rand(-0.35, 1.25); spark(X, y(), Math.cos(a) * rand(300, 1300), Math.sin(a) * rand(200, 900), rand(0.25, 0.7)); });
        every(4, 52, dt, () => star(X - rand(10, 220), y(), rand(12, 34), rand(0.4, 0.9), rand(0, 0.25)));
        every(5, 34, dt, () => puff(X, y(), rand(100, 600), rand(-40, 110), rand(44, 86), rand(0.35, 0.7)));
      }
      if (o.dawn > 0 && o.dawn < 0.9) every(6, 60, dt, () => ember(rand(0, W), rand(H * 0.1, H * 0.95), rand(-30, 30), rand(-70, -10), rand(3, 7), rand(1, 2)));
    }
    const alive = stepParts(dt);
    renderer.render(scene, cam);
    return tb < 0.5 || (alive > 0 && tb < PLAN.end);
  }
  function stop() { plan = null; if (cv) cv.hidden = true; }
  return { start, step, at, stop, leave, warm: () => { if (!renderer) { try { return init(); } catch (e) { renderer = null; } } }, get active() { return !!plan; }, get plan() { return plan; } };
}
