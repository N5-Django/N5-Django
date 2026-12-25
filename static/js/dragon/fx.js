import * as THREE from 'three';

/*
 * Kim Long – hiệu ứng TỤ LỰC trong cảnh 3D của rồng (canvas nằm dưới chữ của banner).
 * ─────────────────────────────────────────────────────────────────────────────
 *   sky      trời sập tối xanh navy, mây xoáy quanh miệng rồng; rồng phun xong thì bình minh lan ra từ miệng, trời tan đi.
 *            (Trang nền ngà gần như trắng: ánh sáng không có chỗ để rực. Trời tối lại vài giây thì lửa vàng mới "có lực".)
 *   streaks  gió + kim tuyến bị hút xoáy vào miệng, càng gần càng nhanh.
 *   orb      quả cầu năng lượng trước miệng: lõi trắng nóng, vỏ vàng cuộn, tia mảnh.
 *   light    đèn lửa đặt ở miệng: hắt sáng thật lên mặt, cổ, móng và viên ngọc.
 * Mọi thứ do engine.js điều khiển qua update(o); o.night = 0 và o.orb = 0 thì không tốn lần vẽ nào.
 * Shader ghi thẳng màu sRGB (không qua tone mapping), alpha nhân sẵn (premultiplied).
 */

// Nhiễu mịn lặp liền mép: R mây lớn, G mây nhỏ, B sợi (gân), A hạt. Dùng chung cho trời, quả cầu và luồng phun (breath.js).
export function noiseTexture(size = 256, seed = 7) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const layer = (out, freq, amp, ridge) => {
    const g = new Float32Array(freq * freq); for (let i = 0; i < g.length; i++) g[i] = rnd();
    const step = freq / size;
    for (let y = 0; y < size; y++) {
      const fy = y * step, y0 = fy | 0, ty = fy - y0, wy = ty * ty * (3 - 2 * ty), r0 = (y0 % freq) * freq, r1 = ((y0 + 1) % freq) * freq;
      for (let x = 0; x < size; x++) {
        const fx = x * step, x0 = fx | 0, tx = fx - x0, wx = tx * tx * (3 - 2 * tx), c0 = x0 % freq, c1 = (x0 + 1) % freq;
        const a = g[r0 + c0] + (g[r0 + c1] - g[r0 + c0]) * wx, b = g[r1 + c0] + (g[r1 + c1] - g[r1 + c0]) * wx;
        const v = a + (b - a) * wy;
        out[y * size + x] += amp * (ridge ? 1 - Math.abs(2 * v - 1) : v);
      }
    }
  };
  const ch = [[4, 5, false], [8, 5, false], [5, 5, true], [128, 1, false]].map(([f0, oct, ridge]) => {
    const o = new Float32Array(size * size);
    for (let k = 0, f = f0, a = 1; k < oct; k++, f = Math.min(size / 2, f * 2), a *= 0.52) layer(o, f, a, ridge);
    let lo = Infinity, hi = -Infinity; for (const v of o) { if (v < lo) lo = v; if (v > hi) hi = v; }
    return o.map((v) => (v - lo) / (hi - lo));
  });
  const px = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) for (let c = 0; c < 4; c++) px[4 * i + c] = Math.round(ch[c][i] * 255);
  const t = new THREE.DataTexture(px, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export const PREMUL = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

export function createFx({ scene, noise, small }) {
  const res = new THREE.Vector2(1, 1), mouth = new THREE.Vector2();
  const U = {
    uN: { value: noise }, uRes: { value: res }, uM: { value: mouth }, uT: { value: 0 }, uNight: { value: 0 }, uVortex: { value: 0 }, uFire: { value: 0 },
    uDawn: { value: -1 }, uPull: { value: 0 }, uUnit: { value: 80 },
  };

  // ---------------------------------------------------------------- trời đêm + mây xoáy (vẽ trước tiên, sau lưng rồng)
  const quad = new THREE.PlaneGeometry(2, 2);
  const sky = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    uniforms: U, ...PREMUL, depthTest: true,      // vật trong suốt luôn vẽ sau vật đặc: dùng độ sâu (mặt phẳng xa nhất) để nằm sau lưng rồng
    vertexShader: 'uniform vec2 uRes; varying vec2 vP; void main(){ vP = vec2(position.x * .5 + .5, .5 - position.y * .5) * uRes; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: /* glsl */`
      precision highp float;
      uniform sampler2D uN; uniform vec2 uRes, uM; uniform float uT, uNight, uVortex, uFire, uDawn;
      varying vec2 vP;
      void main() {
        vec2 d = vP - uM; float S = max(uRes.y, uRes.x * .5), r = length(d) / S;
        // mây quay quanh miệng, càng gần quay càng nhiều; đồng thời bị hút vào
        float a = uVortex * 2.6 * exp(-r * 2.1), c = cos(a), s = sin(a);
        vec2 q = mat2(c, -s, s, c) * d / S; q *= 1. + uVortex * .3 * exp(-r * 3.);
        float n1 = texture2D(uN, q * vec2(.42, .62) + vec2(uT * .010, 0.)).r;
        float n2 = texture2D(uN, q * vec2(.95, 1.35) + vec2(-uT * .016, uT * .006) + n1 * .24).g;
        float n3 = texture2D(uN, q * vec2(2.1, 3.) + n2 * .2).r;
        float cloud = smoothstep(.40, .92, n1 * .58 + n2 * .42 + n3 * .10);
        vec3 night = mix(vec3(.036, .094, .188), vec3(.098, .206, .392), exp(-r * 1.25));
        vec3 col = night + cloud * mix(vec3(.05, .092, .165), vec3(.13, .185, .29), exp(-r * 1.6)) * .85;
        // lửa ở miệng hắt lên mây
        float lit = uFire * exp(-r * r * 9.) , rim = uFire * exp(-r * 2.6) * cloud;
        col += vec3(1., .70, .27) * (lit * .34 + rim * .42);
        float al = uNight * (1. - .92 * smoothstep(.86, 1., vP.y / uRes.y));
        // bình minh: vòng sáng lan từ miệng, đi tới đâu trời tan tới đó
        // mép bình minh mảnh (khói xám ở mép rộng trông như cháy) + một dải nắng vàng phủ lên cả hai phía mép
        float edge = r + (n2 - .5) * .07 + (n3 - .5) * .035;
        float day = smoothstep(uDawn + .012, uDawn - .06, edge);
        float ring = exp(-pow((edge - uDawn + .01) / .045, 2.)) * step(0., uDawn) * (1. - smoothstep(1.2, 2.2, uDawn));
        al *= 1. - day;
        float ra = ring * .62; vec3 rc = mix(vec3(.93, .70, .30), vec3(1., .90, .62), ring);
        gl_FragColor = vec4(rc * ra + col * al * (1. - ra), ra + al * (1. - ra));
      }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; sky.visible = false; scene.add(sky);

  // ---------------------------------------------------------------- gió + kim tuyến hút vào miệng
  const COUNT = small ? 46 : 96, SEG = 14, strip = new THREE.InstancedBufferGeometry();
  { const p = [], id = [];
    for (let i = 0; i <= SEG; i++) p.push(i / SEG, -1, 0, i / SEG, 1, 0);
    for (let i = 0; i < SEG; i++) id.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    const A = new Float32Array(COUNT * 4), B = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i++) {
      const front = Math.random() < 0.8;                                     // phần lớn từ phía trước miệng (bên trái)
      A.set([0.35 + 1.05 * Math.pow(Math.random(), 0.7), front ? Math.PI + (Math.random() - 0.5) * 2.5 : Math.random() * 6.283, Math.random(), 0.62 + Math.random() * 0.62], 4 * i);
      B.set([(Math.random() < 0.72 ? 1 : -1) * (0.5 + Math.random() * 1.1), 0.7 + 1.9 * Math.pow(Math.random(), 2), 0.1 + 0.16 * Math.random(), Math.random()], 4 * i);
    }
    strip.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); strip.setIndex(id);
    strip.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); strip.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
    strip.instanceCount = COUNT; }
  const streaks = new THREE.Mesh(strip, new THREE.ShaderMaterial({
    uniforms: U, ...PREMUL, depthTest: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      uniform vec2 uRes, uM; uniform float uT, uPull;
      attribute vec4 aA, aB; varying vec3 vC;   // aA: bán kính, góc, pha, tốc độ; aB: độ xoáy, bề dày, chiều dài, sắc
      vec2 at(float p) { float e = clamp(p, 0., 1.), r = aA.x * (1. - pow(e, 2.1)), th = aA.y + aB.x * e * e; return vec2(cos(th), sin(th) * .82) * r * uRes.y * .62; }
      void main() {
        float life = fract(uT * aA.w + aA.z), p = life * (1. + aB.z) - (1. - position.x) * aB.z;
        vec2 c = at(p), t = at(p + .012) - at(p - .012); float l = length(t);
        vec2 n = l > 1e-4 ? vec2(-t.y, t.x) / l : vec2(0.);
        float w = aB.y * (.25 + .75 * position.x) * smoothstep(0., .25, life);
        vec2 q = uM + c + n * position.y * w;
        vC = vec3(position.y, position.x, uPull * smoothstep(0., .22, p) * smoothstep(1.02, .9, p) * (.45 + .55 * aB.w));
        gl_Position = vec4(q.x / uRes.x * 2. - 1., 1. - q.y / uRes.y * 2., .9998, 1.);
      }`,
    fragmentShader: 'varying vec3 vC; void main(){ float a = (1. - vC.x * vC.x) * vC.y * vC.y * vC.z; vec3 c = mix(vec3(.93, .62, .2), vec3(1., .95, .8), vC.y * vC.y); gl_FragColor = vec4(c * a, a * .7); }',
  }));
  streaks.frustumCulled = false; streaks.renderOrder = -6; streaks.visible = false; scene.add(streaks);

  // ---------------------------------------------------------------- quả cầu năng lượng trước miệng
  const OU = { uN: U.uN, uRes: U.uRes, uT: U.uT, uC: { value: new THREE.Vector2() }, uR: { value: 40 }, uA: { value: 0 }, uHot: { value: 0 } };
  const orb = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    uniforms: OU, ...PREMUL,
    vertexShader: 'uniform vec2 uRes, uC; uniform float uR; varying vec2 v; void main(){ v = position.xy; vec2 q = uC + position.xy * vec2(1., -1.) * uR; gl_Position = vec4(q.x / uRes.x * 2. - 1., 1. - q.y / uRes.y * 2., 0., 1.); }',
    fragmentShader: /* glsl */`
      precision highp float; uniform sampler2D uN; uniform float uT, uA, uHot; varying vec2 v;
      void main() {
        float r = length(v), th = atan(v.y, v.x) / 6.28318;
        if (r > 1.) discard;
        float n = texture2D(uN, vec2(th * 2. + r * .8 - uT * .55, r * .55 - uT * .8)).g;
        float f = texture2D(uN, vec2(th * 3. - r * 1.2 + uT * .7, r * .5 - uT * 1.3)).b;
        float ray = pow(texture2D(uN, vec2(th * 4. + uT * .05, uT * .22)).b, 7.) * smoothstep(1., .25, r);
        float core = smoothstep(.30 + .06 * uHot, .06, r + (n - .5) * .07);
        float shell = smoothstep(.56, .26, r + (n - .5) * .24 - f * .05);
        float halo = pow(1. - r, 2.6) * (.55 + .5 * n);
        vec3 col = vec3(1., .66, .18) * halo + mix(vec3(.90, .55, .10), vec3(1., .86, .44), smoothstep(.35, .85, f)) * shell + vec3(1., .97, .86) * core * 1.2 + vec3(1., .74, .3) * ray * (.7 + uHot);
        float al = clamp(shell * .95 + core + halo * .35 + ray * .4, 0., 1.);
        gl_FragColor = vec4(min(col, vec3(1.15)), al) * uA;
      }`,
  }));
  orb.frustumCulled = false; orb.renderOrder = 6; orb.visible = false; scene.add(orb);

  // ---------------------------------------------------------------- đèn lửa ở miệng (không suy giảm theo bình phương: 1 đơn vị = 1 px)
  const light = new THREE.PointLight(0xff9a30, 0, 600, 0);
  scene.add(light);

  const S = { sky, streaks, orb, light, uniforms: U };
  S.size = (w, h) => res.set(w, h);
  // o: { t, dt?, mouth {x, y} (px canvas), pos (Vector3 miệng), k, night, vortex, fire, dawn (−1: chưa), pull, orb, hot, light }
  S.update = (o) => {
    U.uT.value = o.t; mouth.set(o.mouth.x, o.mouth.y);
    U.uNight.value = o.night; U.uVortex.value = o.vortex; U.uFire.value = o.fire; U.uDawn.value = o.dawn; U.uPull.value = o.pull;
    sky.visible = o.night > 0.003; streaks.visible = o.pull > 0.01;
    orb.visible = o.orb > 0.01;
    if (orb.visible) { OU.uC.value.set(o.orbAt.x, o.orbAt.y); OU.uR.value = o.k * o.orbSize; OU.uA.value = Math.min(1, o.orb); OU.uHot.value = o.hot || 0; }
    light.intensity = o.light; light.distance = o.k * 7; if (o.pos) light.position.copy(o.pos);
  };
  S.warm = (on) => { for (const m of [sky, streaks, orb]) m.visible = on; };   // bật để biên dịch shader trước giờ diễn
  return S;
}
