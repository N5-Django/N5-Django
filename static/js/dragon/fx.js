import * as THREE from 'three';

/*
 * Kim Long – LÀN SƯƠNG của màn dọc (điện thoại, máy tính bảng dọc). Màn ngang không dùng tới nên không biên dịch gì cả.
 * Mở trang: sương phủ kín rồi tan dần, rồng hiện ra. Sau đó sương vờn quanh mép khung tranh, đỡ cho mình rồng đang đứng phía sau khung.
 * Có độ sâu: rồng bay gần thì lướt trước sương, bay xa thì chìm sau sương. Khung tranh được chừa ra nhờ tấm che trong engine.js.
 * Shader ghi thẳng màu sRGB (không qua tone mapping), alpha nhân sẵn (premultiplied).
 */

// Nhiễu mịn lặp liền mép: R mây lớn, G mây nhỏ, B sợi (gân), A hạt. Dùng cho làn sương.
function noiseTexture(size = 256, seed = 7) {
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

const PREMUL = { transparent: true, depthTest: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

export function createFx({ scene }) {
  const U = { uN: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uLine: { value: new THREE.Vector4() }, uE: { value: 56 }, uBox: { value: new THREE.Vector4() }, uZ: { value: -1000 }, uVeil: { value: 0 } };
  const make = () => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, ...PREMUL, side: THREE.DoubleSide,
    vertexShader: 'uniform vec2 uRes; uniform vec4 uBox; uniform float uZ; varying vec2 vP; void main(){ vP = mix(uBox.xy, uBox.zw, position.xy * .5 + .5); vec4 c = projectionMatrix * vec4(0., 0., uZ, 1.); gl_Position = vec4(vP.x / uRes.x * 2. - 1., 1. - vP.y / uRes.y * 2., c.z / c.w, 1.); }',
    fragmentShader: /* glsl */`
      precision highp float;
      uniform sampler2D uN; uniform vec4 uLine; uniform float uT, uE, uVeil; varying vec2 vP;                          // uLine: khung tranh = tâm x, y, nửa rộng, nửa cao (px)
      void main() {
        vec2 q = vP / uE;
        float m1 = texture2D(uN, q * vec2(.030, .075) + vec2(uT * .0065, 0.)).r;
        float m2 = texture2D(uN, q * vec2(.082, .19) + vec2(-uT * .011, uT * .003) + m1 * .16).g;
        float n = m1 * .55 + m2 * .45;
        vec2 d = max(abs(vP - uLine.xy) - vec2(uLine.z - .4 * uE, uLine.w - .4 * uE), 0.) / uE;
        float a = (1. - smoothstep(.14, .98, length(d * vec2(.82, 1.)) - (n - .5) * .9)) * .97;                         // sương vờn quanh mép khung, đậm nhạt theo nhiễu trôi chậm
        a = max(a, smoothstep(0., .34, uVeil * 1.34 - n));                                                              // mở màn: sương phủ kín rồi tan dần, rồng hiện ra
        if (a < .004) discard;
        gl_FragColor = vec4(mix(vec3(.951, .936, .900), vec3(.984, .976, .952), smoothstep(.25, .75, m2 * .6 + m1 * .4)) * a, a);
      }`,
  }));
  let mist = null, box = [0, 0, 1, 1];
  const S = {};
  S.size = (w, h) => U.uRes.value.set(w, h);
  // kh: khung tranh { l, r, t, b } (px canvas), e: cỡ đụn sương, z: khoảng cách từ camera tới lớp sương. null = không dùng sương
  S.setMist = (kh, e, z) => {
    if (!kh) { if (mist) mist.visible = false; return; }
    if (!mist) { U.uN.value = noiseTexture(128); mist = make(); mist.frustumCulled = false; mist.renderOrder = 5; scene.add(mist); }
    mist.visible = true; U.uE.value = e; U.uZ.value = -z; U.uLine.value.set((kh.l + kh.r) / 2, (kh.t + kh.b) / 2, (kh.r - kh.l) / 2, (kh.b - kh.t) / 2);
    box = [Math.max(0, kh.l - 2.4 * e), kh.t - 1.9 * e, Math.min(U.uRes.value.x, kh.r + 2.4 * e), kh.b + 1.9 * e];
  };
  // veil: 1 → 0 sương phủ kín rồi tan lúc mở màn
  S.stepMist = (t, veil) => { U.uT.value = t; U.uVeil.value = veil; if (veil > 0) U.uBox.value.set(0, 0, U.uRes.value.x, U.uRes.value.y); else U.uBox.value.fromArray(box); };
  return S;
}
