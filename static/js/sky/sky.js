/**
 * Kim Long – "Chín tầng trời" (vòng 10): bầu trời phía sau các mục nằm dưới banner rồng ở trang chủ.
 *
 * Banner rồng giữ nguyên nền ngà: chừng nào màn hình còn nằm trọn trong banner thì canvas này ẩn và không vẽ gì. Lướt xuống thì qua một
 * biển mây trắng rồi vào trời xanh của tầng máy bay, xuống dần tới sương núi trước chân trang.
 *
 * Một canvas WebGL cố định nằm dưới chữ. Màu trời gắn theo vị trí của từng mục trên trang (nên nền sau chữ lúc nào cũng biết trước,
 * tương phản không đổi khi cuộn); mây là ảnh khối nướng sẵn (static/img/sky/*.webp) trôi ở nhiều độ xa khác nhau nên khi cuộn thấy rõ mình
 * đang hạ độ cao. Tầng nào có thời tiết riêng thì vẽ thêm: mưa + chớp + cầu vồng (bồi thường), vệt gió khi cuộn nhanh.
 *
 * Ảnh mây: nửa trên = căn bậc hai của (nắng, viền sáng, ánh trời), nửa dưới = (độ đặc, độ xa) → tô lại màu lúc chạy: cùng một đám mây có
 * thể trắng ban trưa, hồng lúc sớm, xám lúc giông.
 *
 * Nhẹ máy: vẽ ở ~0,6 độ phân giải; đứng yên thì 15–30 lần/giây (mây trôi chậm), chỉ vẽ mỗi khung hình khi đang cuộn; tab ẩn, còn ở banner
 * hoặc đã xuống chân trang thì dừng. Không có WebGL2 → cùng dải màu đó đặt làm nền CSS. Giảm chuyển động → mây đứng yên.
 *
 * window.kimLongSky: { gust(v), tiers(), velocity(), onframe(fn), touch() }   (?kl-debug → window.__klSky)
 */
(function () {
  'use strict';
  const main = document.querySelector('.kl-home__main'), cv = document.querySelector('[data-kl-sky]');
  if (!main || !cv) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, screen.width || innerWidth) < 760;
  const IMG = cv.dataset.src, SUF = small ? '-s' : '';

  /* ------------------------------------------------------------------ các tầng
     sky: [vị trí 0–1 trong mục, màu, cộng thêm mấy lần bề cao màn hình].
     fx : mây của tầng: [ảnh, x (0–1 bề ngang), y (0–1 bề cao mục), rộng (px, hoặc <4 = số lần bề ngang màn hình), độ xa p, bộ màu, độ đậm,
          lật, cộng thêm mấy lần bề cao màn hình, xoá dần mép dưới]. p < 1: ở xa, trôi chậm; p > 1: ở gần, lướt nhanh. */
  const NGA = '#f7f4ec';
  const TIERS = [
    { el: '.kl-hero', alt: 12000, sky: [[0, NGA], [1, NGA, -.04]], fx: [] },
    { el: '.kl-care', alt: 10000,
      sky: [[0, '#f3f3ee', .06], [0, '#d3e4f1', .20], [0, '#6aa7dc', .36], [0, '#2469b6', .54], [0, '#1f61ad', .90], [.80, '#3f8bd0'], [1, '#93c8ec']],
      fx: [
                ['bien', .5, 0, 1.24, .90, 'may', 1, 0, .27, .80],
        ['tich4', .03, 0, 760, 1.12, 'may', .97, 0, .30], ['tich1', .97, 0, 880, 1.16, 'may', .97, 1, .33],
        ['to2', .62, .66, 1.25, .55, 'white', .30], ['tich2', .03, .78, 620, .8, 'white', .85], ['tich4', .98, .70, 700, .78, 'white', .85, 1], ['to1', .40, .97, 1.2, .7, 'white', .7]] },
    { el: '.kl-picks', alt: 4000,
      sky: [[0, '#86c1e8', .10], [0, '#a9d5ee', .36], [.50, '#dbe8ea'], [.80, '#fbe4d0'], [1, '#e9d0c5', -.08]],
      fx: [['to1', .30, 0, 1.3, .55, 'pink', .55, 0, .16], ['tich2', .10, 0, 560, .72, 'pink', .9, 0, .40], ['tich4', .95, 0, 760, .80, 'pink', .92, 1, .30], ['tich3', .02, .66, 560, .9, 'pink', .9], ['tich1', .97, .80, 700, 1.1, 'pink', .95], ['bien', .5, 1, 1.3, .92, 'dusk', 1, 1, .13, .55]] },
    { el: '.kl-claim', alt: 2000,
      sky: [[0, '#d9c6c4'], [0, '#8f94a6', .10], [0, '#46536b', .34], [0, '#1d2b45', .72], [.62, '#17263f'], [.80, '#2a4163'], [.93, '#5d84a9'], [1, '#a9cfe8', .10]],
      fx: [] },
    { el: '.kl-numbers', alt: 800,
      sky: [[0, '#a5d2ef', .30], [.40, '#d3e9f4'], [.78, '#eef1e9'], [1, '#f9eed8']],
      fx: [['tich3', .02, .16, 520, .7, 'white', .9], ['tich2', .98, .34, 620, .8, 'white', .9, 1], ['to2', .6, .10, 1.1, .5, 'white', .7], ['tich4', .10, .86, 720, .9, 'cream', .9]] },
    { el: '.kl-ribbon', alt: 300,
      sky: [[0, '#f9eed8'], [.45, '#fbe2b3'], [1, '#f9d5a0']],
      fx: [['to1', .7, .12, 1.3, .5, 'gold', .9], ['tich2', .47, .34, 420, .62, 'gold', .8], ['tich4', .98, .80, 680, .8, 'gold', .9, 1], ['tich3', .03, .98, 560, .95, 'gold', .9]] },
    { el: '.kl-news', alt: 100, sky: [[0, '#f9d5a0'], [.5, '#f8dcae'], [1, '#f3e2c0']], fx: [['to1', .3, .16, 1.3, .5, 'gold', .9, 1], ['tich1', 1.0, .10, 620, .7, 'gold', .85, 1]] },
    { el: '.kl-help', alt: 50, sky: [[0, '#f3e2c0'], [.42, '#f8ecd2'], [.86, NGA], [1, NGA]], fx: [['to1', .5, .10, 1.2, .5, 'cream', .7]] },
  ];
  // bộ màu tô mây (ánh sáng tuyến tính): nắng, viền sáng, ánh trời
  const LIGHT = {
    white: { sun: [1.02, .97, .90], rim: [.30, .30, .27], amb: [.42, .56, .80], fill: [.20, .29, .43] },
    may: { sun: [1.10, .99, .82], rim: [.40, .36, .26], amb: [.60, .70, .86], fill: [.24, .31, .42] },            // biển mây dưới chân rồng: trắng ấm, bóng xanh nhạt
    pink: { sun: [1.10, .93, .80], rim: [.38, .31, .25], amb: [.62, .66, .84], fill: [.30, .27, .33] },
    dusk: { sun: [.50, .47, .50], rim: [.20, .19, .22], amb: [.30, .33, .44] },
    storm: { sun: [.9, 1.0, 1.25], rim: [.10, .13, .19], amb: [.035, .052, .088] },
    gold: { sun: [1.16, .92, .60], rim: [.42, .30, .16], amb: [.70, .62, .60], fill: [.42, .32, .26] },
    cream: { sun: [1.12, .98, .78], rim: [.36, .31, .22], amb: [.64, .70, .82], fill: [.34, .33, .34] },
  };

  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  /* ------------------------------------------------------------------ đo trang */
  let W = 1, H = 1, tiers = [], stops = [], pageEnd = 0, skyFrom = 0, ne = [];
  const NE = '.kl-claim__title, .kl-claim__lead, .kl-claim__step, .kl-claim__label, .kl-claim__phone';      // chữ sáng trên trời giông: mây đi ngang qua thì mỏng đi để chữ luôn rõ nét
  function measure() {
    W = document.documentElement.clientWidth; H = cv.clientHeight || innerHeight;
    const top0 = scrollY; tiers = [];
    for (const t of TIERS) {
      const el = document.querySelector(t.el); if (!el) continue;
      const r = el.getBoundingClientRect(); tiers.push({ t, el, top: r.top + top0, h: r.height });
    }
    ne = [...main.querySelectorAll(NE)].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + top0 + r.height / 2, r.width / 2, r.height / 2]; });
    const mr = main.getBoundingClientRect(), hero = tiers.find((t) => t.t.el === '.kl-hero');
    pageEnd = mr.bottom + top0; skyFrom = hero ? hero.top + hero.h * .96 : 0;
    stops = [];
    for (const { t, top, h } of tiers) for (const [f, c, k = 0] of t.sky) stops.push([top + f * h + k * H, hex(c)]);
    for (let i = 1; i < stops.length; i++) if (stops[i][0] <= stops[i - 1][0]) stops[i][0] = stops[i - 1][0] + 1;
  }
  function cssSky() {                                 // chưa có / không có WebGL2: cùng dải màu, đặt làm nền CSS của <main>
    const t0 = main.getBoundingClientRect().top + scrollY;
    main.style.background = 'linear-gradient(180deg,' + stops.map(([y, c]) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')}) ${Math.round(y - t0)}px`).join(',') + ')';
  }

  /* ------------------------------------------------------------------ WebGL
     Màn mở đầu là của rồng, mà dựng canvas + dịch shader mất cỡ một giây: nên lúc mở trang chưa đụng tới WebGL. Rồng vừa cất cánh thì mới
     nhờ trình duyệt dịch shader ở luồng phụ; ảnh mây đợi rồng diễn xong. Khách lướt xuống sớm hơn thì dựng ngay, và trong lúc chờ <main> có
     sẵn dải màu trời bằng CSS (cssSky) nên không bao giờ thấy khoảng trống. */
  let gl = null, par = null, P = null, vao = null, trailVao = null, trailBuf = null, began = false, built = false; const tex = {}, trails = [];

  const QV = 'const vec2 Q[4]=vec2[4](vec2(0.,0.),vec2(1.,0.),vec2(0.,1.),vec2(1.,1.));';
  const VS_FULL = `#version 300 es
  precision highp float; ${QV} uniform vec2 uView; out vec2 p; void main(){ vec2 q=Q[gl_VertexID]; p=q*uView; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }`;
  const VS_SPR = `#version 300 es
  precision highp float; ${QV} uniform vec2 uView; uniform vec4 uBox; uniform vec2 uFlip; out vec2 t; out vec2 s; void main(){ vec2 q=Q[gl_VertexID]; t=mix(q,1.-q,uFlip); s=uBox.xy+q*uBox.zw; gl_Position=vec4(s.x/uView.x*2.-1.,1.-s.y/uView.y*2.,0.,1.); }`;
  const NOISE = `float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
  float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }`;
  // trời: dải màu theo trang; phần còn trong banner thì đúng màu ngà, không rắc nhiễu
  const FS_SKY = `#version 300 es
  precision highp float; in vec2 p; out vec4 o; uniform float uTop, uFrom; uniform vec2 uView; uniform int uN; uniform float uY[12]; uniform vec3 uC[12]; uniform vec4 uFlash;
  ${NOISE}
  void main(){
    float y=uTop+p.y; vec3 c=uC[0]; for(int i=1;i<uN;i++){ float t=clamp((y-uY[i-1])/max(uY[i]-uY[i-1],1.),0.,1.); c=mix(c,uC[i],t*t*(3.-2.*t)); }
    c+=uFlash.rgb*uFlash.a*(.35+.65*exp(-abs(p.x/uView.x-.72)*2.2))*.22;
    c+=(h2(gl_FragCoord.xy)-.5)/200.*smoothstep(uFrom,uFrom+80.,y);
    o=vec4(c,1.); }`;
  // mây: uL ba màu ánh sáng; uP = (độ đậm, độ mờ theo độ xa, xoá dần mép dưới, thời gian), uE = (chớp, ngưỡng tan)
  const FS_SPR = `#version 300 es
  precision highp float; in vec2 t; in vec2 s; out vec4 o; uniform sampler2D uTex; uniform vec3 uSunC,uRimC,uAmbC,uFill,uHaze; uniform vec4 uP, uE; uniform vec4 uGlow; uniform vec3 uMap[3]; uniform vec4 uNe[8]; uniform int uNn;
  void main(){
    vec2 q=t+vec2(sin(t.y*11.+uP.w*.16)+sin(t.x*7.-uP.w*.11),sin(t.x*9.+uP.w*.13))*.0016;
    float y=clamp(q.y,.010,.990)*.5; vec3 l=texture(uTex,vec2(q.x,y)).rgb; l=l*l/.6; vec2 af=texture(uTex,vec2(q.x,y+.5)).rg; float a=af.r;
    if(a<.004) discard;
    vec3 c=l.r*uSunC+l.g*uRimC+l.b*uAmbC; c/=max(a,.02);
    float L=smoothstep(.30,1.22,(l.r*.55+l.g*.30+l.b*.38)/max(a,.02));
    if(uGlow.w>0.){ vec2 g=(s-uGlow.xy)/uGlow.z; c+=uSunC*uGlow.w*exp(-dot(g,g))*(.25+l.b*.9+l.g*.35); }
    c+=uFill*(1.-.5*clamp(l.b/max(a,.02),0.,1.)); c+=vec3(.75,.85,1.)*uE.x*l.b;
    c=pow(1.-exp(-c*1.25),vec3(.4545));
    if(uE.z>0.) c=L<.5?mix(uMap[0],uMap[1],L*2.):mix(uMap[1],uMap[2],L*2.-1.);
    c=mix(c,uHaze,1.-exp(-af.g*uP.y));
    float e=1.; if(uP.z>0.){ float m=clamp((1.-t.y)/uP.z,0.,1.); e=smoothstep(0.,.55,m*1.35-(1.-min(l.b*1.2,1.))*.45*(1.-m)); }
    for(int i=0;i<uNn;i++){ vec2 d=max(abs(s-uNe[i].xy)-uNe[i].zw,0.); a*=mix(.22,1.,smoothstep(0.,120.,length(d))); }
    a*=uP.x*e*smoothstep(0.,.022,t.y)*smoothstep(1.,.978,t.y)*smoothstep(0.,.006,t.x)*smoothstep(1.,.994,t.x); if(uE.y>0.) a*=smoothstep(uE.y-.25,uE.y+.05,l.b+a*.35);
    o=vec4(c*a,a); }`;
  // mưa (gắn theo trang nên khi cuộn xuống ta "rơi" cùng mưa) + cầu vồng khi trời tạnh
  const FS_RAIN = `#version 300 es
  precision highp float; in vec2 p; out vec4 o; uniform float uTop,uT,uRain,uBow; uniform vec2 uView; uniform vec4 uZone; uniform vec3 uArc;
  ${NOISE}
  float layer(vec2 q,float w,float len,float sp,float seed){ q.x+=q.y*.075; float cx=floor(q.x/w), r=h1(cx+seed); q.y-=uT*sp*(.8+.4*r)+r*997.; float cy=floor(q.y/len), k=h2(vec2(cx+seed,cy)); if(k<.52) return 0.;
    vec2 f=vec2(fract(q.x/w)-.2-.6*h1(cx*1.7+cy+seed),fract(q.y/len)); float a=smoothstep(.9/w,0.,abs(f.x))*smoothstep(0.,.55,f.y)*smoothstep(1.,.93,f.y); return a*(k-.45); }
  vec3 spec(float x){ return clamp(vec3(1.5-abs(x*4.-.6)*1.1+max(0.,x*4.-3.4)*.9,1.45-abs(x*4.-1.75)*.95,1.5-abs(x*4.-3.05)*.95),0.,1.); }
  void main(){ float y=uTop+p.y, z=smoothstep(uZone.x,uZone.x+240.,y)*(1.-smoothstep(uZone.y-260.,uZone.y,y)); vec2 q=vec2(p.x,y); vec3 c=vec3(0.); float al=0.;
    if(uRain>.001&&z>0.){ float a=layer(q,26.,330.,1150.,3.)*.95+layer(q*1.7,24.,380.,1500.,17.)*.60+layer(q*2.6,22.,420.,1900.,41.)*.38; a*=z*uRain; c+=vec3(.74,.84,.96)*a; al+=a*.6; }
    if(uBow>.001){ float r=length(vec2(p.x,y)-uArc.xy)/uArc.z, x=(r-.90)/.10; float m=smoothstep(0.,.18,x)*smoothstep(1.,.82,x), x2=(1.20-r)/.09, m2=smoothstep(0.,.2,x2)*smoothstep(1.,.8,x2);
      float up=smoothstep(uArc.y-uArc.z*.02,uArc.y-uArc.z*.55,y); vec3 sp=mix(spec(1.-x),vec3(.82,.88,.95),.20), b=sp*m*.31+spec(x2)*m2*.075+vec3(1.,.96,.86)*smoothstep(.92,.2,r)*.045; c+=b*uBow*up; }
    o=vec4(c,al); }`;
  // vệt gió: hơi nước lướt ngược lên khi hạ độ cao nhanh
  const VS_WIND = `#version 300 es
  precision highp float; ${QV} uniform vec2 uView; uniform float uTop,uV,uSpan; out vec2 q; out float k; ${NOISE}
  void main(){ float id=float(gl_InstanceID), a=h1(id+1.), b=h1(id*3.7+2.), d=.9+1.5*h1(id*7.3+5.); q=Q[gl_VertexID]; float len=clamp(abs(uV)*.055*d,0.,300.), y=mod(b*uSpan-uTop*d,uSpan)-(uSpan-uView.y)*.5; k=.35+.65*h1(id*5.1);
    vec2 s=vec2(a*uView.x+(q.x-.5)*(1.4+1.6*k), y+(q.y-.5)*len); gl_Position=vec4(s.x/uView.x*2.-1.,1.-s.y/uView.y*2.,0.,1.); }`;
  const FS_WIND = `#version 300 es
  precision highp float; in vec2 q; in float k; out vec4 o; uniform float uA; void main(){ float a=(1.-pow(abs(q.x*2.-1.),2.))*sin(q.y*3.1416)*k*uA; o=vec4(vec3(a),a*.5); }`;

  // vệt khói trắng sau máy bay: hai dải bám theo đường bay, nở dần rồi tan từng búi
  const VS_TRAIL = `#version 300 es
  precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec2 aQ; uniform vec2 uView; uniform float uTop; out vec3 q; out vec2 s; void main(){ q=vec3(aP.z,aQ); s=vec2(aP.x,aP.y-aQ.x*aQ.x*.5); gl_Position=vec4(aP.x/uView.x*2.-1.,1.-(aP.y-uTop)/uView.y*2.,0.,1.); }`;
  const FS_TRAIL = `#version 300 es
  precision highp float; in vec3 q; in vec2 s; out vec4 o; uniform float uSeed,uK; ${NOISE}
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  void main(){ float v=q.x, age=q.y, k=clamp(age/7.5,0.,1.); vec2 p=s*vec2(.72,1.2)*uK+uSeed; float n=vn(p)*.55+vn(p*2.3+7.)*.30+vn(p*4.7+3.)*.15;
    float body=1.-smoothstep(.15,1.,abs(v)+(n-.5)*(.5+k)); float a=body*smoothstep(.04,.30,age)*pow(1.-k,1.35)*mix(1.,smoothstep(.12+k*.55,.62+k*.4,n+.16),smoothstep(.05,.5,k)); a*=.80*q.z;
    vec3 c=mix(vec3(1.),vec3(.86,.92,1.),smoothstep(-.2,.9,v)); o=vec4(c*a,a); }`;
  const SRC = { sky: [VS_FULL, FS_SKY], spr: [VS_SPR, FS_SPR], rain: [VS_FULL, FS_RAIN], wind: [VS_WIND, FS_WIND], trail: [VS_TRAIL, FS_TRAIL] };
  const nghi = (ms) => new Promise((r) => setTimeout(r, ms));
  function giao([vs, fs]) {                            // giao việc dịch, chưa hỏi kết quả (hỏi là cả trang phải đứng chờ)
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; });
    gl.linkProgram(p); return { p, sh };
  }
  function nhan({ p, sh }) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(sh.map((o) => gl.getShaderInfoLog(o)).join(' ') + gl.getProgramInfoLog(p));
    sh.forEach((o) => gl.deleteShader(o));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  async function build() {
    const job = {}, out = {}; par = gl.getExtension('KHR_parallel_shader_compile');
    for (const n in SRC) { job[n] = giao(SRC[n]); if (!par) await nghi(30); }
    for (const n in SRC) {
      while (par && !gl.isContextLost() && !gl.getProgramParameter(job[n].p, par.COMPLETION_STATUS_KHR)) await nghi(30);
      if (gl.isContextLost()) return; out[n] = nhan(job[n]); if (!par) await nghi(30);
    }
    vao = gl.createVertexArray(); trailVao = gl.createVertexArray(); trailBuf = gl.createBuffer(); gl.bindVertexArray(trailVao); gl.bindBuffer(gl.ARRAY_BUFFER, trailBuf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.bindVertexArray(vao); gl.disable(gl.DEPTH_TEST);
    P = out; dirty = true; hien();
  }
  function hong(e) {                                   // máy không vẽ được: ở luôn với nền CSS
    if (e) console.warn('Bầu trời: máy không vẽ được, dùng nền CSS', e); P = null; cancelAnimationFrame(raf); cv.style.display = 'none'; window.kimLongSky = null; dai = true;
    const f = () => { measure(); cssSky(); }; f(); addEventListener('resize', f); addEventListener('load', f); if ('ResizeObserver' in window) new ResizeObserver(f).observe(main);
  }
  function start(ngay) {                               // ngay = false: rồng đang bay, chỉ dịch shader nếu trình duyệt dịch được ở luồng phụ
    if (!began) {
      began = true; wake0();
      try { gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', desynchronized: false }); } catch (e) { gl = null; }
      if (!gl) { hong(); return; } par = gl.getExtension('KHR_parallel_shader_compile');
    }
    if (gl && !built && (ngay || par)) { built = true; build().catch(hong); }
  }
  // lần hiện đầu tiên mà khách đang đứng ở tầng dưới: canvas mờ dần lên trên dải màu CSS rồi mới gỡ dải màu đó
  let dai = false;
  function hien() {
    cv.classList.toggle('is-on', on && !!P); if (!P || !dai) return; dai = false; const bo = () => { if (P) main.style.background = ''; };
    if (!on) { bo(); return; } const a = cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' }); a.onfinish = bo; a.oncancel = bo;
  }

  const born = {};                                      // lúc ảnh mây sẵn sàng → hiện dần
  const NAMES = ['bien', 'to1', 'tich4', 'tich1', 'tich2', 'tich3', 'to2', 'giong'];
  async function load(name) {
    if (tex[name] || load[name]) return; load[name] = 1;
    try {
      const b = await (await fetch(IMG + name + SUF + '.webp' + (cv.dataset.v ? '?v=' + cv.dataset.v : ''))).blob();
      let im; try { im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { im = await createImageBitmap(b); }
      if (gl.isContextLost()) { load[name] = 0; return; }
      const o = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      tex[name] = { o, ar: im.width / (im.height / 2) }; born[name] = performance.now(); im.close && im.close(); dirty = true;
    } catch (e) { load[name] = 0; }
  }
  // rồng cất cánh → dịch shader; rồng diễn xong (hoặc khách lướt xuống) → tải ảnh mây. Không giành đường truyền và máy với màn diễn
  let asked = false;
  const rest = () => { if (asked) return; asked = true; start(true); if (gl) NAMES.forEach((n, i) => setTimeout(load, 40 * i, n)); };
  const pha = (ph) => { if (ph === 'flight') setTimeout(start, 60, false); else if (/^(idle|static|off|waiting)$/.test(ph)) setTimeout(rest, 300); };
  document.addEventListener('kl:dragon', (e) => pha(e.detail && e.detail.phase));
  const cuon = () => { if (scrollY > 4) { removeEventListener('scroll', cuon); rest(); } };
  addEventListener('scroll', cuon, { passive: true });
  addEventListener('load', () => setTimeout(rest, 26000), { once: true });      // phòng khi rồng không báo gì (màn diễn dài cỡ 15 giây)

  /* ------------------------------------------------------------------ trạng thái */
  let dirty = true, on = false;
  let T = 0, vel = 0, lastY = scrollY, lastNow = 0, flash = 0, flashAt = 6, bow = 0, wake = 0, tick = 0;
  const S = {}; const hooks = []; let lamp = null;
  const scale = () => (small ? .7 : innerWidth > 2200 ? .5 : .6);

  function size() {
    measure(); if (dai) cssSky(); const k = scale(), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } dirty = true;
  }
  /* ------------------------------------------------------------------ vẽ */
  const setL = (u, a, b, k) => { const A = LIGHT[a], B = b ? LIGHT[b] : A; gl.uniform3fv(u.uSunC, mix3(A.sun, B.sun, k || 0)); gl.uniform3fv(u.uRimC, mix3(A.rim, B.rim, k || 0)); gl.uniform3fv(u.uAmbC, mix3(A.amb, B.amb, k || 0)); gl.uniform3fv(u.uFill, A.fill || [0, 0, 0]); };
  function sprite(name, cx, cy, w, o) {
    const t = tex[name]; if (!t) { load(name); return; }
    const h = w / t.ar, x = cx - w / 2, y = cy - h / 2; if (y > H || y + h < 0 || x > W || x + w < 0) return;
    const u = P.spr.u, fade = o.a * sm(0, 900, performance.now() - born[name]); if (fade < .004) return;
    gl.bindTexture(gl.TEXTURE_2D, t.o); gl.uniform4f(u.uBox, x, y, w, h); gl.uniform2f(u.uFlip, o.fx ? 1 : 0, o.fy ? 1 : 0);
    setL(u, o.l, o.l2, o.k); gl.uniform3fv(u.uHaze, o.haze || [1, 1, 1]); gl.uniform4f(u.uP, fade, o.hz || 0, o.fade || 0, T + (o.seed || 0)); gl.uniform4f(u.uE, o.flash || 0, o.cut || 0, o.map ? 1 : 0, 0); if (o.map) gl.uniform3fv(u.uMap, o.map);
    if (o.glow) gl.uniform4fv(u.uGlow, o.glow); else gl.uniform4f(u.uGlow, 0, 0, 1, 0); gl.uniform1i(u.uNn, o.dac ? 0 : S.nn);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // mốc y trên trang → y trên màn hình với độ xa p; s0 = mức cuộn mà vật nằm đúng chỗ
  const at = (py, p, s0) => py - scrollY + (1 - p) * (scrollY - s0);

  function draw() {
    const y0 = scrollY; gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND);
    // --- nền
    const u = P.sky.u; gl.useProgram(P.sky.p); gl.uniform2f(u.uView, W, H); gl.uniform1f(u.uTop, y0); gl.uniform1f(u.uFrom, skyFrom);
    let i0 = 0; while (i0 < stops.length - 2 && stops[i0 + 1][0] < y0) i0++;
    const ys = [], cs = []; for (let i = i0; i < stops.length && ys.length < 12; i++) { ys.push(stops[i][0]); cs.push(...stops[i][1]); if (stops[i][0] > y0 + H) break; }
    gl.uniform1i(u.uN, ys.length); gl.uniform1fv(u.uY, ys); gl.uniform3fv(u.uC, cs); gl.uniform4f(u.uFlash, .8, .88, 1, flash);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.spr.p); gl.uniform2f(P.spr.u.uView, W, H); gl.uniform1i(P.spr.u.uTex, 0); gl.activeTexture(gl.TEXTURE0);
    const gan = ne.filter((r) => Math.abs(r[1] - y0 - H / 2) < H / 2 + r[3] + 120).slice(0, 8), nn = gan.length; if (nn) gl.uniform4fv(P.spr.u.uNe, gan.flatMap((r) => [r[0], r[1] - y0, r[2], r[3]])); S.nn = nn;
    // --- mây của từng tầng
    for (const it of tiers) {
      if (it.top > y0 + H * 1.8 || it.top + it.h < y0 - H * .8) continue;
      const stormy = it.t.el === '.kl-claim';
      if (stormy) storm(it);
      it.t.fx.forEach(([n, x, y, w0, p, l, a, f, k = 0, fd = 0], i) => {
        const w = (w0 < 4 ? Math.max(w0 * W, 760) : w0 * clamp(W / 1477, .9, 1.35)) * (small ? .72 : 1), py = it.top + y * it.h + k * H, s0 = py - H / 2, d = Math.sin(T * .018 * (1 + i % 3 * .4) + i * 2.1) * 26 * p;
        sprite(n, x * W + d, at(py, p, s0), w, { a, l, fx: f, fade: fd, seed: i * 5.3 });
      });
    }
    // --- mưa, cầu vồng
    const cl = tiers.find((t) => t.t.el === '.kl-claim');
    if (cl && cl.top - 200 < y0 + H && cl.top + cl.h + 300 > y0) {
      const r = P.rain.u; gl.useProgram(P.rain.p); gl.uniform2f(r.uView, W, H); gl.uniform1f(r.uTop, y0); gl.uniform1f(r.uT, reduce ? 0 : T); gl.uniform1f(r.uRain, (1 - bow * .92) * (small ? .8 : 1));
      gl.uniform1f(r.uBow, bow); gl.uniform4f(r.uZone, cl.top + 40, cl.top + cl.h * .99, 0, 0); const call = cl.el.querySelector('.kl-claim__call'), cr = call ? call.getBoundingClientRect() : null, R = Math.max(Math.min(W * .47, 860), W < 760 ? W * .62 : 420); gl.uniform3f(r.uArc, W * .5, cr ? cr.top + y0 + cr.height * .78 : cl.top + cl.h * .9, R);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // --- vệt khói máy bay
    if (trails.length) {
      gl.useProgram(P.trail.p); gl.bindVertexArray(trailVao); gl.bindBuffer(gl.ARRAY_BUFFER, trailBuf); gl.uniform2f(P.trail.u.uView, W, H); gl.uniform1f(P.trail.u.uTop, y0); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);      // mảnh nào bị lật mặt ở khúc cua thì bỏ, khỏi chồng thành đốm
      for (let j = trails.length - 1; j >= 0; j--) {
        const pts = trails[j].p; while (pts.length && T - pts[0].t > 7.5) pts.shift();
        if (pts.length < 2) { if (T - trails[j].born > 9) trails.splice(j, 1); continue; }
        // hướng dải khói tính trên một đoạn dài cỡ bề rộng khói; ở khúc cua gắt, mép phía trong chỉ lấn tới gần tâm cua, nếu không dải gập lên chính nó thành nét gãy
        const m = pts.length, buf = new Float32Array(m * 10);
        pts.forEach((q, i) => {
          const age = T - q.t, w = q.w * (1 + age * 1.7), y = q.y + age * age * .5, xa = Math.max(24, w); let la = 0, lb = 0, ta = 0, tb = 0;
          for (let a = i; a > 0 && la < xa; a--) { const d = Math.min(pts[a].d, xa - la); ta += pts[a].g * d; la += d; } for (let b = i + 1; b < m && lb < xa; b++) { const d = Math.min(pts[b].d, xa - lb); tb += pts[b].g * d; lb += d; }
          const ga = la ? ta / la : tb / lb, gb = lb ? tb / lb : ga, goc = (ga + gb) / 2, nx = -Math.sin(goc), ny = Math.cos(goc), cua = la && lb ? 2 * (gb - ga) / (la + lb) : 0, lech = Math.max(.02, Math.cos((q.g + pts[Math.min(m - 1, i + 1)].g) / 2 - goc)), trong = w / Math.sqrt(1 + (w * cua * 1.2 / lech) ** 2), p = cua > 0 ? trong : w, n = cua < 0 ? trong : w;
          const o = q.o * Math.min(1, la / xa) * (1 - sm(2, 4.6, age) * (1 - lech)); buf.set([q.x + nx * p, y + ny * p, 1, age, o, q.x - nx * n, y - ny * n, -1, age, o], i * 10);      // đuôi dải tan dần, không đứt ngang; khói cũ ở đầu khúc cua tan trước
        });
        gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW); gl.uniform1f(P.trail.u.uSeed, trails[j].seed); gl.uniform1f(P.trail.u.uK, .15 * pts[0].s / pts[0].w); gl.drawArrays(gl.TRIANGLE_STRIP, 0, pts.length * 2);
      }
      gl.disable(gl.CULL_FACE); gl.bindVertexArray(vao);
    }
    // --- vệt gió
    const wa = sm(260, 2200, Math.abs(vel)) * .42 + wake * .25;
    if (!reduce && wa > .01) { const w = P.wind.u; gl.useProgram(P.wind.p); gl.uniform2f(w.uView, W, H); gl.uniform1f(w.uTop, y0); gl.uniform1f(w.uV, vel + wake * 900); gl.uniform1f(w.uSpan, H * 1.5); gl.uniform1f(w.uA, wa); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, small ? 22 : 46); }
  }
  /* giông: trần mây úp xuống, chớp mềm trong lòng mây */
  function storm(it) {
    const w = Math.max(W * 1.24, small ? 1200 : 1500), h = w / 2.5, y1 = it.top + h * .42, clear = 1 - bow;
    // xa: trần mây tối phủ hết phần trên; gần: mây rách trôi nhanh hơn; dưới cùng: mây hứng nắng khi trời tạnh
    sprite('giong', W * .5 + Math.sin(T * .015) * 30, at(y1, .88, y1 - H / 2), w, { a: 1, dac: 1, l: 'storm', fy: 1, fade: .62, haze: [.42, .50, .62], hz: .9, flash: flash * 1.6, seed: 7 });
    const y2 = it.top + it.h * .52, y3 = it.top + it.h * .66, y4 = it.top + it.h * .985;
    sprite('tich4', W * .46 + Math.sin(T * .03) * 40, at(y2, .72, y2 - H / 2), w * .98, { a: .20 + .16 * clear, l: 'storm', fade: .85, haze: [.40, .49, .62], hz: .5, flash: flash * 2.2, seed: 3, glow: lamp });
    sprite('tich1', W * 1.03, at(y3 + 150, .84, y3 + 150 - H / 2), 820 * clamp(W / 1477, .6, 1.35), { a: .92, l: 'storm', haze: [.36, .45, .58], hz: .7, flash: flash * 1.8, fx: 1, seed: 11, glow: lamp });
    sprite('tich4', W * -.02, at(y3 - 120, .94, y3 - 120 - H / 2), 700 * clamp(W / 1477, .6, 1.35), { a: .92, l: 'storm', haze: [.36, .45, .58], hz: .5, flash: flash * 1.4, seed: 5, glow: lamp });
    sprite('tich4', W * .06, at(y4, .92, y4 - H / 2), 880 * clamp(W / 1477, .6, 1.35), { a: .3 + .7 * bow, l: 'storm', l2: 'cream', k: bow, seed: 15 });
    // màn hẹp: đám mây trắng nhỏ lại và nằm thấp hơn, để số hotline luôn nằm trên nền trời sẫm
    const hep = W < 760, y5 = y4 + (hep ? 96 : -30); sprite('tich1', W * (hep ? 1.02 : .95), at(y5, 1.02, y5 - H / 2), hep ? 450 : 940 * clamp(W / 1477, .6, 1.35), { a: .3 + .7 * bow, l: 'storm', l2: 'cream', k: bow, fx: 1, seed: 19 });
  }

  /* ------------------------------------------------------------------ nhịp */
  let raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const y = scrollY, moved = Math.abs(y - lastY) > .05, see = asked && y + H > skyFrom && y < pageEnd + 4;     // asked: rồng còn diễn thì chưa vẽ gì
    if (see !== on) { on = see; dirty = true; if (on && !P && !dai) { dai = true; cssSky(); } hien(); }
    if (!on) { lastY = y; lastNow = now; vel = 0; return; }
    const beat = window.kimLongBeat ? window.kimLongBeat(now) : now - lastNow > 30;
    const busy = moved || Math.abs(vel) > 30 || flash > .01 || wake > .01;
    if (!moved && !dirty) { if (!beat) return; tick++; if (!busy && !inStorm() && tick % 2) return; }
    const dt = clamp((now - lastNow) / 1000, .001, .1); lastNow = now;
    const v = (y - lastY) / dt; vel += (v - vel) * (1 - Math.exp(-dt * 9)); if (Math.abs(vel) < 1) vel = 0; lastY = y;
    if (!reduce) T += dt;
    wake *= Math.exp(-dt * 1.6); if (wake < .005) wake = 0;
    weather(dt);
    hooks.forEach((f) => f(now, dt, S)); dirty = false; if (P) draw();
  }
  function inStorm() { const c = tiers.find((t) => t.t.el === '.kl-claim'); return !!c && c.top < scrollY + H && c.top + c.h > scrollY; }
  function weather(dt) {
    const c = tiers.find((t) => t.t.el === '.kl-claim'); if (!c) return;
    // trời tạnh dần khi tới bước cuối của phần bồi thường
    const goal = sm(c.top + c.h * .52 - H * .30, c.top + c.h * .86 - H * .30, scrollY + H * .2); bow += (goal - bow) * (1 - Math.exp(-dt * 3));
    if (!reduce && inStorm() && bow < .5) {              // chớp mềm hai nhịp, cách nhau 6–11 giây (không quá 3 lần/giây)
      flashAt -= dt; if (flashAt <= 0) { flashAt = 6 + Math.random() * 5; flash = 1; flashAt2 = .22; }
    }
    if (flashAt2 > 0) { flashAt2 -= dt; if (flashAt2 <= 0) flash = Math.max(flash, .75); }
    flash *= Math.exp(-dt * 6.5); if (flash < .01) flash = 0;
  }
  let flashAt2 = 0;
  // Bắt đầu đo trang và chạy nhịp: khi trang tải xong hoặc khách lướt (đo sớm hơn là bắt trình duyệt dàn trang giữa lúc đang tải)
  let rz = 0, thuc = false; const again = () => { if (!thuc) return; clearTimeout(rz); rz = setTimeout(size, 120); };
  function wake0() {
    if (thuc) return; thuc = true; size(); lastY = scrollY; raf = requestAnimationFrame(frame);
    if ('ResizeObserver' in window) new ResizeObserver(again).observe(main);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
  }
  addEventListener('resize', again);
  if (document.readyState === 'complete') wake0(); else addEventListener('load', wake0);
  // mất ngữ cảnh WebGL (máy ngủ dậy, trình điều khiển khởi động lại): lùi về dải màu CSS, có lại thì dựng lại
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); P = null; dai = true; cssSky(); hien(); });
  cv.addEventListener('webglcontextrestored', () => { for (const k in tex) { delete tex[k]; load[k] = 0; } build().catch(hong); NAMES.forEach((n, i) => setTimeout(load, 40 * i, n)); });

  window.kimLongSky = {
    gust(k) { wake = Math.min(1.5, wake + k); },
    lamp(v) { lamp = v; },                          // [x, y trên màn hình, bán kính, độ sáng]: ngọc đang sáng soi vào mây quanh nó
    trail() { const t = { p: [], seed: Math.random() * 90, born: T }; trails.push(t); return { add(x, y, w, s, o = 1) { const q = t.p[t.p.length - 1], d = q ? Math.hypot(x - q.x, y - q.y) : 99; if (d < 8 && (d < 1.5 || T - q.t < .045)) return;
      let g = q ? Math.atan2(y - q.y, x - q.x) : 0; if (t.p.length > 1) g = q.g + Math.atan2(Math.sin(g - q.g), Math.cos(g - q.g));      // hướng bay cộng dồn: quay đầu thì góc tăng dần chứ không lật
      t.p.push({ x, y, w, s, o, d, g, t: T }); dirty = true; } }; },
    tiers: () => tiers.map(({ t, el, top, h }) => ({ sel: t.el, alt: t.alt, el, top, h })), velocity: () => vel, onframe: (f) => hooks.push(f), touch: () => { dirty = true; },
  };
  if (window.kimLongDragon) pha(window.kimLongDragon.phase);
  cuon();                                             // trang mở ra đã ở giữa chừng
  if (/[?&]kl-debug\b/.test(location.search)) window.__klSky = { TIERS, LIGHT, tex, size, set bow(v) { bow = v; }, flash() { flash = 1; }, set T(v) { T = v; dirty = true; } };
})();
