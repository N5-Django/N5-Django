import * as THREE from 'three';

/*
 * Kim Long – LỚP MEN VỠ của thanh menu.
 * ─────────────────────────────────────
 * Thanh menu trắng (kimlong-men.js chụp thành ảnh) được cắt sẵn thành những mảnh sứ có bề dày, đặt khít vào đúng chỗ cũ, che kín thanh menu xanh nằm
 * bên dưới. Gió của rồng tới đâu thì:
 *   1. men rạn: chỉ vàng chạy dọc các đường nứt, đi trước đầu rồng một đoạn;
 *   2. mảnh bật lên, bị gió lùa theo hướng bay, xoay tròn rồi rơi xuống theo trọng lực (mặt trước men trắng còn nguyên chữ, mặt sau dát vàng lá);
 *   3. mảnh cháy vàng từ rìa vào trong, tan thành bụi vàng.
 * Vẽ chung cảnh với rồng nên có trước có sau: mảnh thì lướt trước mặt rồng, mảnh thì luồn sau lưng, sau khung tranh.
 * Mọi chuyển động là công thức kín theo thời gian, tính trong shader: mỗi khung hình chỉ gửi đi một con số, một lần vẽ.
 * Toạ độ: px trong canvas, y hướng xuống; độ sâu z cùng đơn vị với cảnh của rồng (0 = mặt phẳng dáng nghỉ, dương = gần người xem).
 */
const CHUNG = 'uniform float uT, uHuong, uCo, uCam; uniform vec2 uRes; uniform vec4 uTam;';
const VERT = /* glsl */`
  ${CHUNG}
  attribute vec2 aC; attribute vec3 aN; attribute vec4 aR, aT, aE;      // aT: lúc rời tấm, loại (0 mảnh, 1 bụi, 2 vệt gió), thời gian sống, riêng
  varying vec2 vUv; varying vec3 vN; varying vec4 vE; varying vec4 vT;  // vT: loại, mặt / độ đậm, mức tan / độ sáng, giây kể từ lúc rời tấm
  // đường bay của mảnh t giây sau khi rời tấm: sức cản tỉ lệ vận tốc, trọng lực kéo xuống, gió rồng lùa theo hướng bay
  vec2 bay(float t, vec4 r) {
    float k = 1.9 + .9 * r.x, e = (1. - exp(-k * t)) / k;
    vec2 v0 = vec2(uHuong * (240. + 640. * r.y), -(20. + 340. * r.z * r.z)), vi = vec2(uHuong * (60. + 170. * r.w), 1560. / k);
    return (vi * t + (v0 - vi) * e) * uCo;
  }
  void main() {
    float t = uT - aT.x, z = 0.; vec2 q = vec2(0.); bool tat = false;
    vUv = position.xy; vN = aN; vE = aE; vT = vec4(aT.y, 0., 0., t);
    if (aT.y < .5) {
      float tt = max(t, 0.), nhac = smoothstep(-.09, .02, t), go = 1. - exp(-6. * tt), ra = smoothstep(.12, .5, fract(aR.x * 7.13 + aR.y * 3.71));
      vec3 ax = normalize(vec3(aR.y - .5, (aR.z - .5) * .8 + .01, (aR.x - .5) * .5));
      float an = (aR.w > .5 ? 1. : -1.) * (.15 * nhac + (4.5 + 8.5 * aR.w) * (tt - (1. - exp(-3.2 * tt)) / 3.2)), c = cos(an), s = sin(an);
      vec3 p = position * c + cross(ax, position) * s + ax * dot(ax, position) * (1. - c);
      vN = aN * c + cross(ax, aN) * s + ax * dot(ax, aN) * (1. - c);
      float tan_ = clamp((t - aT.z + .38) / .38, 0., 1.);
      z = mix(-640., mix(-440., 200., ra), go) + p.z;                                       // ba phần tư số mảnh bay ra trước rồng, còn lại luồn sau lưng
      q = aC + bay(tt, aR) + p.xy * (1. + .34 * go * ra) * 900. / (900. - p.z); q.y -= 2.2 * nhac * (1. - go);
      vUv = (aC + position.xy - uTam.xy) / uTam.zw; vT.y = aN.z; vT.z = tan_; tat = tan_ >= 1.;
    } else if (aT.y < 1.5) {                                                                 // bụi: đi cùng mảnh mẹ tới lúc aT.w rồi bay riêng
      float g = max(t - aT.w, 0.), u = g / aT.z, e = (1. - exp(-2.6 * g)) / 2.6;
      vec2 v = vec2(uHuong * (20. + 300. * aE.x), (aE.y - .6) * 340.);
      q = aC + bay(clamp(t, 0., aT.w), aR) + aN.xy + (v * e + vec2(uHuong * 30., 105.) * (g - e)) * uCo;
      float nhay = .5 + .5 * sin(uT * (9. + 14. * aE.w) + aE.x * 40.);
      q += position.xy * aE.z * (.7 + .5 * nhay);
      z = mix(-420., 220., aE.w); vT.y = smoothstep(0., .07, u) * (1. - smoothstep(.35, 1., u)); vT.z = nhay * nhay; tat = t < aT.w || u >= 1.;
    } else {                                                                                 // vệt gió: dải mảnh kéo theo sau đầu rồng
      float u = t / aT.z, x = aC.x + uHuong * ((950. + 750. * aE.x) * uCo * t - aT.w * smoothstep(0., .4, u) * (1. - position.x));
      q = vec2(x, aC.y + aE.y * sin(x * .0052 + aE.x * 6.28) + position.y * aE.w * sin(3.1416 * pow(position.x, 1.6)));
      z = aE.z; vT.y = sin(3.1416 * clamp(u, 0., 1.)) * position.x; tat = u <= 0. || u >= 1.;
    }
    vec4 c4 = projectionMatrix * vec4(0., 0., z - uCam, 1.);
    gl_Position = tat ? vec4(2., 2., 2., 1.) : vec4(q.x / uRes.x * 2. - 1., 1. - q.y / uRes.y * 2., c4.z / c4.w, 1.);
  }`;
const FRAG = /* glsl */`
  precision highp float; uniform sampler2D uTex; uniform float uNut; uniform vec4 uTam;
  varying vec2 vUv; varying vec3 vN; varying vec4 vE, vT;
  const vec3 L = vec3(-.36, -.55, .754);                                                     // đèn: trên cao, chếch trái
  float bam(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float nhieu(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3. - 2. * f); return mix(mix(bam(i), bam(i + vec2(1., 0.)), f.x), mix(bam(i + vec2(0., 1.)), bam(i + 1.), f.x), f.y); }
  void main() {
    if (vT.x > 1.5) { float a = (1. - vUv.y * vUv.y) * vT.y * .55; gl_FragColor = vec4(vec3(.80, .62, .28) * a, a); return; }
    if (vT.x > .5) { float r = dot(vUv, vUv); if (r > 1.) discard; float a = min(1., (1. - r) * 1.7) * vT.y; gl_FragColor = vec4(mix(vec3(.80, .54, .15), vec3(1., .94, .70), vT.z) * a, a); return; }
    vec2 w = vUv * uTam.zw;                                                                  // px trên tấm men
    float con = 1.; if (vT.z > 0.) { con = vE.x / vE.w * .62 + nhieu(w * .24) * .30 + nhieu(w * .8) * .08 - vT.z * 1.02; if (con < 0.) discard; }   // tan: lở dần từ rìa vào tâm mảnh
    vec3 n = normalize(vN), c; float d = dot(n, L), a = 1.;
    if (vT.y > .5) {                                                                         // mặt trước: đúng y ảnh thanh menu khi nằm im, nghiêng đi thì bắt sáng
      vec4 tx = texture2D(uTex, vUv); a = tx.a; if (a < .02) discard;
      vec3 h = normalize(L + vec3(0., 0., 1.));
      c = tx.rgb * mix(vec3(.70, .62, .50), vec3(1.), smoothstep(-.45, .75, d));              // men sứ: chỗ khuất ngả màu ngà ấm, không xám
      c += a * (max(0., pow(max(dot(n, h), 0.), 48.) - pow(h.z, 48.)) + .5 * smoothstep(.93, .995, dot(n, normalize(vec3(.52, -.2, .83))))) * vec3(1., .98, .92);
      float tn = vT.w + uNut - vE.z;                                                         // giây kể từ lúc đường nứt này bắt đầu chạy
      if (vE.y >= 0. && tn > 0.) {
        float toi = smoothstep(vE.y, vE.y + .22, tn / .13), nong = exp(-tn * 4.2);
        float vach = smoothstep(1.25 + .55 * nong, .35, vE.x), quang = exp(-vE.x * vE.x / 22.) * nong * .5;
        c = mix(c, mix(vec3(.70, .47, .13), vec3(1., .84, .42), .35 + .65 * nong) * a, toi * max(vach, quang));
      }
    } else if (vT.y < -.5) {                                                                 // mặt sau: vàng lá
      if (texture2D(uTex, vUv).a < .5) discard;
      float van = nhieu(w * .085 + n.xy * 3.) + .45 * nhieu(w * .27 - n.yx * 2.) - .72, g = .46 + .40 * d + .62 * van;                        // lá vàng nhăn nhẹ, chỗ bắt sáng trượt theo góc nghiêng
      c = mix(vec3(.42, .26, .05), vec3(.84, .60, .20), smoothstep(.02, .5, g)); c = mix(c, vec3(1., .90, .60), smoothstep(.5, .92, g));
    } else c = mix(vec3(.70, .58, .38), vec3(1., .97, .89), .5 + .5 * d);                    // cạnh: cốt sứ
    float chay = smoothstep(.17, .0, con); c = mix(c, mix(vec3(.80, .48, .10), vec3(1., .90, .58), chay) * a, chay);     // mép đang lở: vàng nung
    gl_FragColor = vec4(c, a);
  }`;

const NUT = 0.30;            // đường nứt chạy trước lúc mảnh rời tấm chừng này giây
const HIEN = -0.32;          // giây (so với lúc cất cánh) các mảnh được đặt lên che thanh menu; phải sớm hơn lúc đường nứt đầu tiên xuất hiện
const N = { position: 3, aC: 2, aN: 3, aR: 4, aT: 4, aE: 4 };

export function createMen({ scene }) {
  const U = { uT: { value: -9 }, uHuong: { value: -1 }, uCo: { value: 1 }, uCam: { value: 1000 }, uRes: { value: new THREE.Vector2(1, 1) }, uTam: { value: new THREE.Vector4(0, 0, 1, 1) }, uTex: { value: null }, uNut: { value: NUT } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthTest: true, depthWrite: true, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const trong = () => { const g = new THREE.BufferGeometry(); for (const k in N) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * N[k]), N[k])); return g; };
  const mesh = new THREE.Mesh(trong(), mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false; scene.add(mesh);
  const rnd = Math.random, tr = (a, b) => a + (b - a) * rnd();
  let het = -1, coTam = false, che = null, sang = null, hen = [], q = 0;

  // cắt đa giác lồi P = [[x, y, id cạnh kế tiếp]…] theo nửa mặt phẳng nx·x + ny·y ≤ d; cạnh mới mang id
  function cat(P, nx, ny, d, id) {
    const R = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], da = nx * a[0] + ny * a[1] - d, db = nx * b[0] + ny * b[1] - d;
      if (da <= 0) R.push(a);
      if (da * db < 0) { const u = da / (da - db); R.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, da < 0 ? id : a[2]]); }
    }
    return R;
  }
  // các mảnh của tấm w × h: ô Voronoi quanh các hạt rải lệch, bỏ bớt vài hạt cho mảnh to mảnh nhỏ
  function manh(w, h, o) {
    const hang = Math.max(2, Math.round(h / o)), cot = Math.max(5, Math.round(w / o)), hx = w / cot, hy = h / hang, hat = [], out = [];
    for (let i = 0; i < hang; i++) for (let j = 0; j < cot; j++) hat.push(rnd() < 0.12 ? null : [(j + tr(0.06, 0.94)) * hx, (i + tr(0.1, 0.9)) * hy]);
    hat.forEach((s, k) => {
      if (!s) return;
      const i0 = Math.floor(k / cot), j0 = k % cot; let P = [[0, 0, -1], [w, 0, -1], [w, h, -1], [0, h, -1]];
      for (let i = 0; i < hang && P.length > 2; i++) for (let j = Math.max(0, j0 - 4); j <= Math.min(cot - 1, j0 + 4); j++) {
        const m = i * cot + j, b = hat[m]; if (!b || m === k) continue;
        const nx = b[0] - s[0], ny = b[1] - s[1]; P = cat(P, nx, ny, (b[0] * b[0] + b[1] * b[1] - s[0] * s[0] - s[1] * s[1]) / 2, Math.min(k, m) * 4096 + Math.max(k, m));
      }
      if (P.length < 3) return;
      let A = 0, x = 0, y = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], c = a[0] * b[1] - b[0] * a[1]; A += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; });
      if (Math.abs(A) > 8) out.push({ P, x: x / (3 * A), y: y / (3 * A) });
    });
    return out;
  }
  const bam = (id) => { const x = Math.sin(id * 12.9898) * 43758.5453; return x - Math.floor(x); };

  const S = { mesh, get dang() { return het > 0; } };
  // o: { anh, w, h, y } tấm men (null: chỉ có gió và bụi vàng, dùng khi rồng bay thêm vòng), res [W, H], cam, co (tỉ lệ vận tốc theo cỡ màn), huong (−1: rồng bay sang trái),
  //    tai(x): giây (từ lúc cất cánh) gió tới hoành độ x, muc [{ el, l, r }], che(): gọi ngay sau khung hình các mảnh vừa che kín, sang(el): chữ vừa lộ ra, xong()
  S.build = (o) => {
    S.clear();
    const { tam } = o, w = tam ? tam.w : o.res[0], h = tam ? tam.h : o.cao, y0 = o.y || 0, hep = w < 700, day = hep ? 3 : 4, buf = [];
    const them = (p, c, n, r, t, e) => buf.push(p[0], p[1], p[2], c[0], c[1], n[0], n[1], n[2], r[0], r[1], r[2], r[3], t[0], t[1], t[2], t[3], e[0], e[1], e[2], e[3]);
    const goc = [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, -1, 0], [1, 1, 0], [-1, 1, 0]]; het = 0;
    const bui = (c, r, t, tu, song, lech) => { const e = [rnd(), rnd(), tr(0.8, hep ? 2 : 2.6), rnd()]; for (const g of goc) them(g, c, [lech[0], lech[1], 0], r, [t, 1, song, tu], e); het = Math.max(het, t + tu + song); };
    if (tam) for (const m of manh(w, h, hep ? 24 : 33)) {
      const c = [m.x, m.y + y0], r = [rnd(), rnd(), rnd(), rnd()], t = o.tai(m.x) + tr(-0.05, 0.07) - 0.05 * m.y / h, song = tr(0.82, 1.3), T4 = [t, 0, song, 0], V = m.P.map((a) => [a[0] - m.x, a[1] - m.y]);
      const kc = V.map((a, i) => { const b = V[(i + 1) % V.length]; return Math.abs(a[0] * b[1] - b[0] * a[1]) / Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1])); }), R = Math.max(...kc);
      het = Math.max(het, t + song);
      const X = V.map((a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] * (1 + 0.35 / l), a[1] * (1 + 0.35 / l)]; });                    // nở ra chút xíu: hai mảnh kề nhau không hở khe
      V.forEach((a, i) => {
        const j = (i + 1) % V.length, id = m.P[i][2], tre = id < 0 ? 0 : bam(id) * 0.12, xuoi = (V[i][0] - V[j][0]) * o.huong < 0, l0 = id < 0 ? -9 : xuoi ? 0 : 1, l1 = id < 0 ? -9 : xuoi ? 1 : 0, lg = id < 0 ? -9 : 0.5;
        const e0 = [0, l0, tre, R], e1 = [0, l1, tre, R], eg = [kc[i], lg, tre, R], A = X[i], B = X[j];
        them([0, 0, 0], c, [0, 0, 1], r, T4, eg); them([A[0], A[1], 0], c, [0, 0, 1], r, T4, e0); them([B[0], B[1], 0], c, [0, 0, 1], r, T4, e1);
        them([0, 0, -day], c, [0, 0, -1], r, T4, eg); them([A[0], A[1], -day], c, [0, 0, -1], r, T4, e0); them([B[0], B[1], -day], c, [0, 0, -1], r, T4, e1);
        if (id < 0) return;
        const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n = [(B[1] - A[1]) / L, -(B[0] - A[0]) / L, 0], es = [R * 0.12, -9, 0, R];
        for (const [p, z] of [[A, 0], [B, 0], [B, -day], [A, 0], [B, -day], [A, -day]]) them([p[0], p[1], z], c, n, r, T4, es);
      });
      for (let i = 0; i < 2; i++) {                                                           // vụn: bật ra từ góc mảnh
        const g = V[Math.floor(rnd() * V.length)], cv = [c[0] + g[0] * 0.7, c[1] + g[1] * 0.7], rv = [rnd(), rnd(), rnd(), rnd()], cl = tr(2.2, 5.5), a0 = rnd() * 6.283, Tv = [t + tr(-0.02, 0.05), 0, tr(0.45, 0.85), 0];
        const tg = [0, 1, 2].map((k) => { const a = a0 + k * 2.094 + tr(-0.5, 0.5); return [Math.cos(a) * cl, Math.sin(a) * cl]; });
        for (const [z, nz] of [[0.6, 1], [0.2, -1]]) for (const p of tg) them([p[0], p[1], z], cv, [0, 0, nz], rv, Tv, [2, -9, 0, 2]);
      }
      for (let i = 0; i < 2; i++) bui(c, r, t, 0, tr(0.45, 0.95), [tr(-14, 14), tr(-12, 12)]);
      for (let i = 0; i < (hep ? 3 : 4); i++) bui(c, r, t, song - tr(0.08, 0.34), tr(0.4, 0.9), [tr(-9, 9), tr(-9, 9)]);
    } else for (let i = 0; i < (hep ? 90 : 260); i++) { const x = rnd() * w; bui([x, y0 + rnd() * h], [rnd(), rnd(), rnd(), rnd()], o.tai(x) + tr(-0.05, 0.12), tr(0, 0.5), tr(0.5, 1.1), [0, 0]); }
    for (let i = 0; i < (hep ? 12 : 30); i++) {                                               // vệt gió dọc theo thanh menu, đi sát đầu rồng
      const x = rnd() * w, t = o.tai(x) - tr(0, 0.16), song = tr(0.32, 0.6), dai = tr(120, 330) * (hep ? 0.6 : 1), c = [x, y0 + h * tr(0.05, 1.9)], e = [rnd(), tr(2, 9), rnd() < 0.5 ? -440 : 120, tr(0.6, 1.5)], SEG = 10;
      for (let k = 0; k < SEG; k++) for (const [a, b] of [[k, -1], [k + 1, -1], [k + 1, 1], [k, -1], [k + 1, 1], [k, 1]]) them([a / SEG, b, 0], c, [0, 0, 1], [0, 0, 0, 0], [t, 2, song, dai], e);
    }
    const P = Object.values(N).reduce((a, b) => a + b, 0), dem = buf.length / P, geo = new THREE.BufferGeometry(); let lech = 0;
    for (const k in N) { const n = N[k], a = new Float32Array(dem * n); for (let i = 0; i < dem; i++) for (let j = 0; j < n; j++) a[i * n + j] = buf[i * P + lech + j]; geo.setAttribute(k, new THREE.BufferAttribute(a, n)); lech += n; }
    mesh.geometry.dispose(); mesh.geometry = geo;
    U.uHuong.value = o.huong; U.uCo.value = o.co; U.uCam.value = o.cam; U.uRes.value.set(o.res[0], o.res[1]); U.uTam.value.set(0, y0, w, h);
    if (tam) { const tx = new THREE.CanvasTexture(tam.anh); tx.generateMipmaps = false; tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.premultiplyAlpha = true; tx.flipY = false; U.uTex.value = tx; }
    coTam = !!tam; che = o.che; sang = o.sang; S.onXong = o.xong; q = 0;
    hen = coTam ? tam.muc.map((m) => ({ t: o.tai((m.l + m.r) / 2) + 0.1, el: m.el })).sort((a, b) => a.t - b.t) : [];
  };
  // t: giây kể từ lúc cất cánh
  S.step = (t) => {
    if (het <= 0) return;
    U.uT.value = t; mesh.visible = t >= HIEN && t < het;
    while (q < hen.length && t >= hen[q].t) { if (sang) sang(hen[q].el); q++; }
    if (t >= het) S.clear();
  };
  // gọi sau khi vẽ xong khung hình: các mảnh vừa che kín thanh menu thì đổi màu thanh menu thật
  S.daVe = () => { if (che && mesh.visible) { const f = che; che = null; f(); } };
  S.clear = () => {
    if (het <= 0) return; het = -1; mesh.visible = false; if (U.uTex.value) { U.uTex.value.dispose(); U.uTex.value = null; }
    if (che) { const f = che; che = null; f(); } hen = []; if (S.onXong) { const f = S.onXong; S.onXong = null; f(); }
  };
  return S;
}
