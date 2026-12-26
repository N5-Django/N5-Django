/**
 * Kim Long – chân trang "Đất trời" (vòng 10): nước chảy cho cảnh thung lũng thác.
 *
 * Núi, vách đá và thác là ảnh nướng sẵn (static/img/sky/nui-*.webp, thac.webp). Canvas này chỉ vẽ phần động đè lên:
 *   - nước đổ: bản đồ dòng (thac-dong.webp) cho biết chỗ nào là nước và giọt nước ở đó đã rơi bao lâu, nên vệt nước tăng tốc như rơi thật;
 *   - bụi nước bốc lên ở chân mỗi bậc thác;
 *   - mặt hồ: soi bóng núi và trời, gợn sóng theo phối cảnh, xuống sâu thì chuyển sang màu navy làm nền cho các cột liên kết;
 *   - nắng trên hồ và vòng gợn khi khách chạm (lớp vẽ thứ hai, đúng độ nét màn hình).
 * Lâu lâu có một con cá chép vàng phóng khỏi mặt hồ trước chân thác (tích cá chép vượt vũ môn hoá rồng). Khách nhấn vào mặt hồ thì nước gợn sóng
 * và cá phóng lên ngay chỗ nhấn.
 *
 * Dùng chung cho mọi trang có chân trang này, không cần Three.js. Chỉ tải ảnh khi khách sắp cuộn tới, chỉ vẽ 30 lần/giây khi đang nhìn thấy.
 * Không có WebGL: vẫn còn ảnh thác tĩnh và hồ tô bằng CSS. Giảm chuyển động: vẽ đúng một khung hình.
 */
(function () {
  'use strict';
  const canh = document.querySelector('[data-kl-thac]'); if (!canh || !window.IntersectionObserver) return;
  const cv = canh.querySelector('.kl-canh__nuoc'), gan = canh.querySelector('.kl-canh__gan'), xa = canh.querySelector('.kl-canh__xa'), giua = canh.querySelector('.kl-canh__giua');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, SRC = canh.dataset.src, VER = canh.dataset.v ? '?v=' + canh.dataset.v : '';
  const TOP = .24, BO = .947;                            // phần ảnh có nước bắt đầu ở 24% bề cao; mép hồ ở 94,7%
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  const VS = 'attribute vec2 a; uniform vec2 uView; varying vec2 p; void main(){ p=vec2(a.x,1.-a.y)*uView; gl_Position=vec4(a*2.-1.,0.,1.); }';
  const FS = `precision highp float; varying vec2 p; uniform vec2 uView; uniform vec4 uImg; uniform float uT,uK,uDe; uniform sampler2D uDong,uBong; uniform vec3 uDay;
  float h(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
  float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); i=mod(i,997.); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
  float D(vec2 q,float k){ return texture2D(uDong,vec2(clamp(q.x,.001,.999),(clamp(q.y,.002,.998)+k)*.25)).r; }
  void main(){
    vec2 uv=(p-uImg.xy)/uImg.zw; bool in1=uv.y<1.; vec4 o=vec4(0.); float X=(p.x-uImg.x)/uK, Y=p.y/uK, land=in1?D(uv,3.):0.;
    // ---- nước đổ
    float m=in1?D(uv,0.):0.;
    if(m>.02){ float tau=D(uv,1.)*6., s=n(vec2(X*.31,tau*1.5-uT*2.1))*.40+n(vec2(X*.78+9.,tau*3.1-uT*4.2))*.30+n(vec2(X*.10+3.,tau*.9-uT*1.3))*.36; float hi=smoothstep(.54,.84,s)*.82, lo=smoothstep(.50,.24,s)*.34; o=vec4(vec3(1.,.992,.965)*hi+vec3(.42,.53,.66)*lo,hi+lo)*m; }
    // ---- mặt hồ
    float hor=uImg.y+uImg.w-.078*uImg.z, dd=(p.y-hor)/uK, bo=uImg.y+uImg.w*${BO}, q=(p.y-bo)/(uDe-bo);
    if(q>.93){ gl_FragColor=vec4(uDay,1.); return; }
    if(dd>40.&&uv.y>.90&&land<.995){
      float wz=900./dd, wx=(p.x-uView.x*.5)/uK/dd*9., k=900./(dd*dd);
      float a1=1.-smoothstep(.10,.34,k*2.4), a2=1.-smoothstep(.10,.34,k*6.), a3=1.-smoothstep(.10,.34,k*15.);
      float s1=n(vec2(wx*.55+uT*.10,wz*2.4+uT*.42))-.5, s2=(n(vec2(wx*1.5-uT*.14,wz*6.-uT*.62))-.5)*a2, s3=(n(vec2(wx*3.6+uT*.2,wz*15.+uT*1.05))-.5)*a3, sl=s1*(.45+.55*a1)+s2*.75+s3*.45;
      float am=mix(.010,.060,smoothstep(70.,330.,dd)); vec2 r=vec2(uv.x+(s2*.7+s1*.4)*am*.45,${BO}-(uv.y-${BO})*1.06+sl*am); vec3 rf=texture2D(uBong,vec2(clamp(r.x,.002,.998),clamp(r.y,.02,${BO}))).rgb;
      float F=mix(.30,.84,smoothstep(300.,66.,dd)); vec3 body=mix(vec3(.07,.24,.31),uDay,smoothstep(80.,300.,dd)); vec3 c=mix(body,rf*vec3(.93,.95,.96),F); c+=(sl*.16)*vec3(1.,.9,.7)*F;
      float src=D(vec2(uv.x,.930),2.), wm=D(vec2(uv.x,.938),0.), e=max((p.y-bo)/uK,0.);
      float rg=sin(e*.42-uT*2.6+n(vec2(X*.02,uT*.2))*6.+s1*5.); c+=vec3(1.,.97,.9)*max(rg,0.)*src*exp(-e/58.)*.20;
      float fo=(wm*.75+src*.5)*exp(-e/15.)*(.45+.85*n(vec2(X*.13,e*.22-uT*1.1)))+src*exp(-e/42.)*.22; c=mix(c,vec3(1.,.985,.95),clamp(fo,0.,.95));
      c=mix(c,vec3(.98,.95,.87),exp(-e/13.)*(.34+.42*n(vec2(X*.022-uT*.10,uT*.13+e*.03))));
      c=mix(c,uDay,smoothstep(.26,.92,q));
      float la=1.-land; o=o*(1.-la)+vec4(c*la,la); }
    // ---- bụi nước
    float ms=uv.y<1.06?D(vec2(uv.x,min(uv.y,.955)),2.)*smoothstep(1.06,.965,uv.y):0.;
    if(ms>.012){ vec2 q=vec2(X*.0105+uT*.012,Y*.0165+uT*.10); float f=n(q)*.46+n(q*2.4+vec2(uT*.05,uT*.12))*.32+n(q*5.6+vec2(-uT*.04,uT*.24))*.22; float a=min(ms*1.2,1.)*(.20+.76*smoothstep(.26,.70,f+ms*.10)); o=o*(1.-a)+vec4(vec3(1.,.974,.915)*a,a); }
    gl_FragColor=o; }`;

  /* Lớp thứ hai, vẽ đúng độ nét màn hình: lấy cảnh ở trên làm nền rồi thêm nắng và gợn sóng cho mặt hồ.
     Mặt nước là tổng của SO con sóng nhỏ. Nắng chỉ loé ở chỗ mặt sóng nghiêng đúng góc hắt mặt trời vào mắt người xem, nên đốm sáng tự có hình
     vệt cong ôm theo đầu sóng, chớp tắt khi sóng chạy qua. Con sóng nào nhỏ hơn một điểm ảnh (ở xa) thì không vẽ nữa mà tính vào độ nhám: xa thành dải
     ánh vàng mịn, gần thành từng vệt rõ. Gợn sóng khi khách chạm: sóng lan từ một điểm theo đúng luật của nước sâu (sóng dài chạy trước). */
  const SO = 26, SO_LON = 11, GON = 10, XA = 900;        // số con sóng, trong đó số sóng lớn, số vòng gợn cùng lúc, tiêu cự (px) của phối cảnh mặt hồ
  const FS2 = `precision highp float; varying vec2 p; uniform vec2 uView; uniform vec4 uImg; uniform float uT,uK,uPx,uDe; uniform sampler2D uCanh,uDong; uniform vec4 uS[${SO}],uR[${GON}];
  float h(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
  float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); i=mod(i,997.); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
  void main(){
    vec2 q0=vec2(p.x/uView.x,1.-p.y/uView.y); float hor=uImg.y+uImg.w-.078*uImg.z, dd=(p.y-hor)/uK, bo=uImg.y+uImg.w*${BO}, e=(p.y-bo)/uK, day=(p.y-bo)/(uDe-bo);      // day: 0 ở mép hồ xa, 1 ở chỗ nước đã sẫm hẳn thành nền của các cột liên kết
    if(e<-6.){ gl_FragColor=texture2D(uCanh,q0); return; }
    vec2 uv=(p-uImg.xy)/uImg.zw; float la=uv.y<1.?1.-texture2D(uDong,vec2(clamp(uv.x,.001,.999),(clamp(uv.y,.002,.998)+3.)*.25)).r:1.;
    float cx=(p.x-uView.x*.5)/uK, ux=uPx/(uK*dd), uz=ux*${XA}./dd; vec2 w=vec2(cx/dd,${XA}./dd);
    float lk=la*smoothstep(4.,30.,e), vung=exp(-pow(cx/(120.+dd*1.24),4.))*smoothstep(8.,96.,e)*smoothstep(.82,.55,day)*lk, mn=min(vung*14.,1.);      // vung: lối nắng trên mặt hồ
    // sóng nhỏ: s = độ dốc mặt nước, va = phần dốc quá nhỏ không vẽ được, sa = độ dốc đổi bao nhiêu trong một điểm ảnh. Ngoài lối nắng chỉ cần các con sóng lớn
    vec2 s=vec2(0.); float va=0., sa=0.;
    if(day<.95){ for(int i=0;i<${SO};i++){ if(i>=${SO_LON}&&mn<.01) break; vec4 S=uS[i]; vec2 ks=S.xy*vec2(ux,uz); float k2=dot(ks,ks), m=max(1.-.072*k2,0.), a2=S.z*S.z*dot(S.xy,S.xy)*.5; m*=m; if(i>=${SO_LON}) m*=mn; va+=a2*(1.-m*m); if(m<.004) continue; s+=S.xy*(S.z*m*cos(dot(S.xy,w)+S.w)); sa+=a2*m*m*k2; }
      float gio=.62+.76*n(vec2(w.x*.9+uT*.10,w.y*.55+uT*.16)); s*=gio; va*=gio*gio; sa*=gio*gio; }
    // gợn sóng từ chỗ khách chạm, chỗ cá nhảy: R = tâm (x, z), tuổi, độ mạnh. sg: vòng ở gần thu nhỏ lại, vòng ở xa nới ra, để nhìn ở đâu cũng vừa mắt; mo: nhạt dần sau chữ và tắt hẳn trước mép dưới
    float mo=(1.-.42*smoothstep(.55,.9,day))*(1.-smoothstep(.40,1.,(p.y-uDe)/max(uView.y-uDe,1.)))*mix(1.,.66,smoothstep(280.,640.,dd)); vec2 g=vec2(0.);
    for(int i=0;i<${GON};i++){ vec4 R=uR[i]; if(R.w<=0.) break; float sg=clamp(sqrt(R.y/4.5),.62,1.25); vec2 v=(w-R.xy)/sg; float r=length(v); if(r>4.6*R.z+.02||r<.34*R.z) continue; r=max(r,.004); float k=10.*R.z*R.z/(r*r), x=k*.036, kz=k*uz/sg; g+=v/r*(sin(k*r)*x*exp(-.62*x*x-.10*kz*kz)*min(1.,sqrt(.16/r))*R.w); }
    g*=mo;
    vec4 o=texture2D(uCanh,q0+vec2(g.x*.016+s.x*.004,g.y*.040+s.y*.010)*la*smoothstep(0.,26.,e)); vec3 c=o.rgb;
    float hl=-(g.y*1.05+g.x*.30)*lk; c=hl>0.?mix(c,vec3(1.,.95,.84),.85*(1.-exp(-hl*1.45))):c*(.30+.70*exp(hl*2.1));
    c*=1.-s.y*.55*lk*smoothstep(.95,.5,day);
    // nắng: nd = độ dốc cần có để hắt mặt trời (thấp, ở giữa, phía sau thác) vào mắt; càng lệch khỏi lối nắng hoặc càng gần logo càng hiếm con sóng đủ dốc
    const float E=.188; float r=sqrt(w.x*w.x+1.+w.y*w.y); vec2 nd=vec2(w.x/r*.42,w.y/r-sqrt(1.-E*E))/(1./r+E); nd.y-=.08*smoothstep(.28,.82,day); vec2 d=s+g*1.1-nd; float s2=.0003+va+sa*.075, P=exp(-dot(d,d)/(2.*s2))*.0003/s2, Q=exp(-dot(d,d)*58.);
    c+=1.-exp(-(P*13.5+Q*.05)*vung*vec3(1.,.73,.30));
    gl_FragColor=vec4(min(c,vec3(o.a)),o.a); }`;
  // [kx, kz, biên độ, tần số góc, pha]: bước sóng từ 0,9 xuống 0,05 (đơn vị = chiều cao mắt người xem), đa số chạy về phía người xem
  const song = []; { let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < SO; i++) { const k = 6.2832 / (.9 * Math.pow(.056, i / (SO - 1))), a = (r() + r() + r() - 1.5) * 1.35 + (i % 2 ? .42 : -.36); song.push([Math.sin(a) * k, -Math.cos(a) * k, .038 * (.6 + .8 * r()) / k, Math.sqrt(2.1 * k), r() * 6.2832]); } }
  const uS = new Float32Array(SO * 4), uR = new Float32Array(GON * 4), vong = [], DOI = 5;   // vong: { x, z, t, m } các vòng gợn đang lan; DOI: mỗi vòng sống mấy giây

  let gl = null, P = null, P2 = null, U = {}, U2 = {}, nen = null, tex = [], ready = false, on = false, raf = 0, T = 3, last = 0, W = 1, H = 1, Y0 = 0, De = 1, net = 1, dem = 0, moc = 0, cham = 0, img = [0, 0, 1, 1], day = [.039, .102, .2];
  function size() {
    const w = canh.clientWidth, ih = gan.offsetHeight, y = gan.offsetTop + ih * TOP, ch = Math.floor(canh.clientHeight - y) - 2; if (!ih || !w) return; W = w; H = ch; Y0 = y; De = canh.clientHeight - (parseFloat(getComputedStyle(canh).paddingBottom) || 0) - y;      // De: đáy cũ của cảnh, từ đây trở xuống là phần nước sẫm nằm sau các cột liên kết
    cv.style.top = y + 'px'; cv.style.height = ch + 'px';
    // mặt hồ vẽ theo điểm ảnh thật của màn hình; cảnh thác vẽ nhỏ hơn rồi phóng lên cho nhẹ máy
    const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * ch))) * net, cw = Math.round(w * d), c = Math.round(ch * d); if (cv.width !== cw || cv.height !== c) { cv.width = cw; cv.height = c; }
    const k = w < 760 ? .8 : w > 2100 ? .5 : .62, nw = Math.round(w * k), nh = Math.round(ch * k);
    if (nen && (nen.w !== nw || nen.h !== nh)) { nen.w = nw; nen.h = nh; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, nen.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, nw, nh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
    img = [gan.offsetLeft, -ih * TOP, gan.offsetWidth, ih]; const m = getComputedStyle(canh).getPropertyValue('--kl-day').trim().match(/^#(..)(..)(..)$/); if (m) day = m.slice(1).map((v) => parseInt(v, 16) / 255);
  }
  function paint() {
    if (!ready) return; const K = img[2] / 1477;
    gl.bindFramebuffer(gl.FRAMEBUFFER, nen.fb); gl.viewport(0, 0, nen.w, nen.h); gl.useProgram(P); gl.uniform2f(U.uView, W, H); gl.uniform4f(U.uImg, img[0], img[1], img[2], img[3]); gl.uniform1f(U.uT, T); gl.uniform1f(U.uK, K); gl.uniform1f(U.uDe, De); gl.uniform3f(U.uDay, day[0], day[1], day[2]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    for (let i = 0; i < SO; i++) { const q = song[i]; uS[4 * i] = q[0]; uS[4 * i + 1] = q[1]; uS[4 * i + 2] = q[2]; uS[4 * i + 3] = (q[4] - q[3] * T) % 6.283185; }
    uR.fill(0); vong.forEach((v, i) => { const h = clamp((DOI - v.t) / 1.6, 0, 1); uR[4 * i] = v.x; uR[4 * i + 1] = v.z; uR[4 * i + 2] = v.t / Math.sqrt(clamp(Math.sqrt(v.z / 4.5), .62, 1.25)); uR[4 * i + 3] = 3.4 * v.m * Math.exp(-v.t * .42) * h * h * (3 - 2 * h) * clamp(v.t / .1, .01, 1); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(P2); gl.uniform2f(U2.uView, W, H); gl.uniform4f(U2.uImg, img[0], img[1], img[2], img[3]); gl.uniform1f(U2.uT, T); gl.uniform1f(U2.uK, K); gl.uniform1f(U2.uDe, De); gl.uniform1f(U2.uPx, W / cv.width); gl.uniform4fv(U2.uS, uS); gl.uniform4fv(U2.uR, uR); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /* thêm một vòng gợn tại điểm (x, y) của cảnh, m = mạnh nhẹ */
  function gon(x, y, m) {
    const K = img[2] / 1477, dd = (y - Y0 - img[1] - img[3] + .078 * img[2]) / K; if (dd < 50) return; if (vong.length >= GON) vong.splice(vong.reduce((a, v, i) => (v.m * Math.exp(-v.t) < vong[a].m * Math.exp(-vong[a].t) ? i : a), 0), 1);
    vong.push({ x: (x - W / 2) / K / dd, z: XA / dd, t: 0, m });
  }
  // núi xa trôi chậm hơn vách gần: cảnh có chiều sâu khi cuộn
  function depth() { if (reduce) return; const s = clamp(canh.getBoundingClientRect().top + gan.offsetTop + gan.offsetHeight * BO - innerHeight * .92, -260, 760); xa.style.transform = `translate3d(0,${(-s * .13).toFixed(1)}px,0)`; giua.style.transform = `translate3d(0,${(-s * .07).toFixed(1)}px,0)`; }
  // máy yếu (dưới 40 hình mỗi giây suốt 2 giây): vẽ mặt hồ bớt nét một nấc. Bớt rồi mà không nhanh hơn thì trả lại nét cũ và thôi hẳn:
  // khi đó là trình duyệt tự khoá 30 hình mỗi giây để tiết kiệm pin, hoặc máy bận việc khác, làm mờ hồ cũng vô ích
  let cu = 0, thoi = false;                            // cu: số hình mỗi giây ngay trước khi bớt nét
  function dieu(now) {
    if (thoi) return; dem++; if (now - moc < 1000) return; const f = dem * 1000 / (now - moc), lien = moc && now - moc < 1600; moc = now; dem = 0; if (!lien) { cham = 0; return; }
    if (cu) { if (++cham < 2) return; if (f < cu * 1.15) { net /= .74; thoi = true; size(); } cu = cham = 0; return; }
    cham = f < 40 ? cham + 1 : 0; if (cham >= 2 && net > .6) { cu = f; net *= .74; cham = 0; size(); }
  }
  function loop(now) {
    raf = 0; if (!on || document.hidden) return; if (!reduce) raf = requestAnimationFrame(loop); if (ready) dieu(now); depth(); if (ca) ca.nhip(now);
    if (now - last < 30 && !reduce) return; const dt = clamp((now - last) / 1000, 0, .1); T += dt; last = now; for (let i = vong.length - 1; i >= 0; i--) if ((vong[i].t += dt) > DOI) vong.splice(i, 1); paint();
  }
  const go = () => { if (on && !raf) { last = performance.now(); moc = 0; raf = requestAnimationFrame(loop); } };
  const loc = () => { for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v); };
  async function texture(name, unit) {
    const b = await (await fetch(SRC + name + VER)).blob(); let im; try { im = await createImageBitmap(b, { colorSpaceConversion: 'none' }); } catch (e) { im = await createImageBitmap(b); }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    loc(); im.close && im.close(); return t;
  }
  /* ---------------------------------------------------------------- cá chép vàng: 24 dáng của một cú nhảy (img/sky/ca-nhay.webp)
     Lâu lâu tự nhảy trước chân thác; khách chạm mặt hồ thì phóng lên đúng chỗ chạm. Nhiều nhất ba con cùng lúc. */
  let ca = null;
  function carp() {
    const CHO = [[.425, .030, 1], [.585, .034, -1], [.500, .050, 1], [.375, .044, 1], [.640, .046, -1]], dan = [], im = new Image(), D = Math.min(devicePixelRatio || 1, 1.5); let anh = false, next = 0, luot = 0; im.src = SRC + 'ca-nhay.webp' + VER; im.decode().then(() => { anh = true; }).catch(() => {});
    const mo = document.createElement('canvas'); mo.width = mo.height = 32; { const q = mo.getContext('2d'), r = q.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,253,247,1)'); r.addColorStop(.4, 'rgba(255,253,247,.62)'); r.addColorStop(1, 'rgba(255,253,247,0)'); q.fillStyle = r; q.fillRect(0, 0, 32, 32); }      // một hạt bọt mờ, dùng cho bọt nước và bụi nước
    function lay() {
      let c = dan.find((q) => !q.ban); if (c || dan.length >= 3) return c; const box = document.createElement('i'); box.className = 'kl-ca'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<i><i></i></i><canvas></canvas>'; canh.append(box);
      const khung = box.firstChild, sc = box.lastChild; khung.firstChild.style.backgroundImage = `url("${im.src}")`; dan.push(c = { box, khung, minh: khung.firstChild, sc, g: sc.getContext('2d'), ban: false }); return c;
    }
    // x0, y0: chỗ cá phóng lên khỏi mặt nước (px trong cảnh); dir: 1 nhảy sang phải, -1 sang trái; u0 ≥ 0: đứng yên ở một dáng (gỡ lỗi)
    function nhay(x0, y0, dir, u0 = -1) {
      const con = anh && lay(); if (!con) return; const { box, khung, minh, sc, g } = con, K = img[2] / 1477, xa = Math.max(60, (y0 - Y0 - img[1] - img[3] + .078 * img[2]) / K), c = clamp(116 * K * Math.pow(xa / 104, .45), 84, Math.min(200, W * .36));
      const T1 = 1.22, G = 7.9 * c, dai = 1.18 * c, cao = 1.10 * c, sau = .42 * c, wx = clamp(x0 + dir * dai / 2, c * 1.15, W - c * 1.15), wy = y0, P = [], B = []; let t0 = 0, last = 0, t = 0, b = 0;
      con.ban = true; khung.style.cssText = `left:${(wx - 1.5 * c).toFixed(1)}px;top:${(wy - 2.4 * c).toFixed(1)}px;width:${(3 * c).toFixed(1)}px;height:${(2.4 * c).toFixed(1)}px`; minh.style.width = minh.style.height = c.toFixed(1) + 'px';
      const cw = 3.6 * c, ch = 3 * c, oy = 2.25 * c; sc.style.cssText = `left:${(wx - cw / 2).toFixed(1)}px;top:${(wy - oy).toFixed(1)}px;width:${cw.toFixed(1)}px;height:${ch.toFixed(1)}px`; sc.width = Math.round(cw * D); sc.height = Math.round(ch * D);
      const at = (u) => [dir * (u - .5) * dai, 4 * (cao + sau) * u * (1 - u) - sau], N = Math.random, NG = clamp(xa / XA, .13, .34), gi = Math.pow(c / 100, .55);      // NG: mặt nước nhìn nghiêng bao nhiêu; gi: cỡ giọt nước (cá to gấp đôi thì giọt chỉ to hơn chút ít)
      // nước toé: vành nước bắn lên thành từng tua quanh chỗ cá xuyên qua, giọt to nhỏ lẫn lộn; dưới chân là bọt trắng loang ra rồi tan
      const toe = (x, n, k) => {
        const tua = 7 + Math.floor(N() * 5), f0 = N() * 6.28;
        for (let i = 0; i < n; i++) { const a = N() * 6.283, tu = .5 + .5 * Math.cos(a * tua + f0), ra = .30 + N() * .62, to = Math.pow(N(), 3.2); P.push({ x: x + Math.cos(a) * .085 * c, z: Math.sin(a) * .085 * c, y: 0, vx: (Math.cos(a) * ra + dir * .16) * k * c, vz: Math.sin(a) * ra * k * c, vy: (.55 + .75 * tu + N() * 1.25 * (.45 + .55 * tu)) * k * c, r: (.22 + to * .92) * gi, a: .5 + N() * .45 }); }
        for (let i = 0; i < 26; i++) { const a = N() * 6.283, m = Math.sqrt(N()), s = .10 + N() * .34; B.push({ x: x + Math.cos(a) * m * .10 * c, z: Math.sin(a) * m * .10 * c, vx: Math.cos(a) * s * k * c, vz: Math.sin(a) * s * k * c, r: (.018 + N() * .034) * c, t: 0, l: .38 + N() * .75, a: (.35 + N() * .5) * Math.min(1, k) }); }
        for (let i = 0; i < 3; i++) B.push({ x: x + (N() - .5) * .16 * c, z: 0, y: .05 * c, vy: (.25 + N() * .35) * c, vx: (N() - .5) * .3 * c, vz: 0, r: (.13 + N() * .09) * c, t: 0, l: .42, a: .20 * k, tron: 1 });                               // bụi nước mờ
      };
      // sau khi cá chìm, hõm nước khép lại và đẩy một tia nước mảnh bật thẳng lên
      const tia = (x) => { for (let i = 0; i < 22; i++) { const m = i / 21; P.push({ x: x + (N() - .5) * .018 * c, z: 0, y: 0, vx: ((N() - .5) * .07 + dir * .03) * c, vz: 0, vy: (.35 + m * 1.75) * c, r: (.92 - m * .35 + (i > 18 ? .35 : 0)) * gi, a: .72 }); } };
      const MOC = [[.03, 0, 42, .80, .5], [.10, 0, 58, 1.0, 0], [.925, 1, 38, .78, 0], [.985, 1, 92, 1.18, .85], [1.16, 2, 0, 0, .3]], HET = MOC[MOC.length - 1][0];
      box.classList.add('is-nhay');
      const buoc = (now) => {
        if (!t0) { t0 = last = now; } const dt = clamp((now - last) / 1000, 0, .05); last = now; t = u0 >= 0 ? u0 * T1 : (now - t0) / 1000; const u = t / T1, [x, y] = at(Math.min(u, 1.02));
        while (b < MOC.length && u >= MOC[b][0]) { const m = MOC[b++], mx = dir * (m[1] ? .5 : -.5) * dai; if (m[1] > 1) tia(mx); else toe(mx, m[2], m[3]); if (m[4]) gon(wx + mx, wy, m[4]); }
        if (u <= 1.02) { const f = clamp(Math.round(u * 23), 0, 23); minh.style.visibility = ''; minh.style.backgroundPosition = `${(f % 6) * 20}% ${Math.floor(f / 6) * 33.3333}%`; minh.style.transform = `translate3d(${(1.5 * c + x - c / 2).toFixed(1)}px,${(2.4 * c - y - c / 2).toFixed(1)}px,0) scaleX(${dir})`; if (u > .12 && u < .55 && Math.random() < .34) P.push({ x: x - dir * (.12 + N() * .16) * c, z: 0, y: y - (.1 + N() * .16) * c, vx: (N() - .6) * dir * .5 * c, vz: 0, vy: N() * .4 * c, r: (.18 + N() * N() * .55) * gi, a: .5 + N() * .35 }); } else minh.style.visibility = 'hidden';
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, sc.width, sc.height); g.setTransform(D, 0, 0, D, cw / 2 * D, oy * D); g.lineCap = 'round';
        if (u > .04 && u < 1) { const k = 1 - clamp(y / cao, 0, 1) * .55, q = g.createRadialGradient(0, 0, 0, 0, 0, .34 * c); q.addColorStop(0, `rgba(255,206,96,${(.62 * k).toFixed(3)})`); q.addColorStop(1, 'rgba(255,190,70,0)'); g.save(); g.translate(x, .12 * c + y * .10); g.scale(1, .24); g.fillStyle = q; g.fillRect(-c, -c, 2 * c, 2 * c); g.restore(); }
        for (let i = B.length - 1; i >= 0; i--) {
          const q = B[i]; q.t += dt; if (q.t > q.l) { B.splice(i, 1); continue; } const h = Math.exp(-dt * 3.2), m = q.t / q.l; q.vx *= h; q.vz *= h; q.x += q.vx * dt; q.z += q.vz * dt; if (q.vy) { q.y += q.vy * dt; q.vy *= h; }
          const r = q.r * (1 + m * (q.tron ? 1.3 : .7)); g.globalAlpha = q.a * (1 - m) * Math.min(1, q.t * 40 + .2); g.drawImage(mo, q.x - r, q.z * NG - (q.y || 0) - (q.tron ? r : r * NG * 1.5), 2 * r, q.tron ? 2 * r : 3 * r * NG);
        }
        g.strokeStyle = 'rgb(255,254,250)';
        for (let i = P.length - 1; i >= 0; i--) {
          const q = P[i]; q.vy -= G * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0 && q.vy < 0) { if (q.r > .62 * gi && B.length < 90) B.push({ x: q.x, z: q.z, vx: 0, vz: 0, r: q.r * 3.4, t: 0, l: .26, a: .5 }); P.splice(i, 1); continue; }
          const v = Math.hypot(q.vx, q.vy), l = Math.min(.016, 4.2 * q.r / (v + 1)); g.globalAlpha = q.a * (v * .016 > q.r * 3 ? .8 : 1); g.lineWidth = q.r * 2; g.beginPath(); g.moveTo(q.x, q.z * NG - q.y); g.lineTo(q.x - q.vx * l, q.z * NG - q.y + q.vy * l); g.stroke();
        }
        g.globalAlpha = 1;
        if (u0 >= 0) return; if (u > HET && !P.length && !B.length) { box.classList.remove('is-nhay'); con.ban = false; next = now + 6000 + Math.random() * 5000; return; } requestAnimationFrame(buoc);
      };
      if (u0 >= 0) buoc(performance.now()); else requestAnimationFrame(buoc);
    }
    const thay = () => { const y = canh.getBoundingClientRect().top + gan.offsetTop + img[3] * (BO + .04); return y > innerHeight * .28 && y < innerHeight - 24; };
    return {
      nhip(now) {
        if (!anh || dan.some((c) => c.ban) || document.body.classList.contains('kl-bay-len')) return; if (!thay()) { next = Math.max(next, now + 900); return; }
        if (!next) next = now + 900; if (now >= next) { const [fx, fy, dir] = CHO[luot++ % CHO.length]; nhay(img[0] + fx * img[2], gan.offsetTop + img[3] * (BO + fy), dir); }
      },
      nhay, get san() { return anh; },
    };
  }

  /* ---------------------------------------------------------------- khách chạm mặt hồ
     Nhấn (chạm) vào nước: gợn sóng lan từ đúng chỗ nhấn, rồi cá chép phóng lên ở đó. Rê chuột trên nước: gợn rất nhẹ, như tay lướt qua mặt nước.
     Nhấn vào liên kết, nút hay đang bôi đen chữ thì thôi. */
  const chan = canh.closest('.kl-footer') || canh, BAM = 'a,button,input,select,textarea,label,summary';
  function cho(e) { const r = canh.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, bo = gan.offsetTop + img[3] * BO; return ready && !reduce && y > bo + 5 && y < Y0 + H - (H - De) * .45 && x >= 0 && x <= W ? [x, Math.max(y, bo + .014 * img[3])] : null; }
  if (!reduce) {
    let mx = 0, my = 0, mt = 0;
    chan.addEventListener('click', (e) => {
      if (e.target.closest(BAM) || !getSelection().isCollapsed) return; const q = cho(e); if (!q) return; gon(q[0], q[1], .62);
      if (ca) setTimeout(() => ca.nhay(q[0], q[1], q[0] < W * .36 ? 1 : q[0] > W * .64 ? -1 : Math.random() < .5 ? 1 : -1), 340);
    });
    chan.addEventListener('mousedown', (e) => { if (e.detail > 1 && cho(e) && !e.target.closest(BAM + ',p,h2,li,address')) e.preventDefault(); });      // nhấn liên tiếp không bôi đen chữ bên cạnh
    chan.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) return; const n = performance.now(); if (n - mt < 120 || Math.hypot(e.clientX - mx, e.clientY - my) < 44) return; const q = cho(e); if (!q) return; mx = e.clientX; my = e.clientY; mt = n; gon(q[0], q[1], .13); }, { passive: true });
    document.addEventListener('kl:bay-len', () => { if (ready) gon(W / 2, gan.offsetTop + img[3] * .985, .9); });                                       // cá rời hồ để bơi lên hoá rồng (hoa-rong.js)
  }
  async function start() {
    gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return;
    // giao việc dịch trước, hỏi kết quả sau: hỏi ngay thì cả trang phải đứng chờ card đồ hoạ (khoảng 1/4 giây ở lần mở đầu tiên)
    const par = gl.getExtension('KHR_parallel_shader_compile'), dich = (fs) => { const sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].map(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; }), p = gl.createProgram(); sh.forEach((o) => gl.attachShader(p, o)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return { p, sh }; };
    const viec = [FS, FS2].map(dich);
    for (const { p, sh } of viec) {
      while (par && !gl.isContextLost() && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30));
      if (gl.isContextLost()) return;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(sh.map((o) => gl.getShaderInfoLog(o)).join(' ') + gl.getProgramInfoLog(p));
    }
    [P, P2] = viec.map((v) => v.p); const lay = (p, ds) => Object.fromEntries(ds.map((u) => [u, gl.getUniformLocation(p, u)])); U = lay(P, ['uView', 'uImg', 'uT', 'uK', 'uDe', 'uDong', 'uBong', 'uDay']); U2 = lay(P2, ['uView', 'uImg', 'uT', 'uK', 'uDe', 'uPx', 'uCanh', 'uDong', 'uS', 'uR']);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disable(gl.BLEND);
    nen = { tex: gl.createTexture(), fb: gl.createFramebuffer(), w: 0, h: 0 }; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, nen.tex); loc(); size(); gl.bindFramebuffer(gl.FRAMEBUFFER, nen.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, nen.tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    await Promise.all([texture('thac-dong.webp', 0), texture('thac-bong.webp', 1)]); gl.useProgram(P); gl.uniform1i(U.uDong, 0); gl.uniform1i(U.uBong, 1); gl.useProgram(P2); gl.uniform1i(U2.uDong, 0); gl.uniform1i(U2.uCanh, 2); ready = true; size(); paint(); canh.classList.add('is-chay'); if (!reduce && !ca) ca = carp(); go();
  }
  new IntersectionObserver((es, o) => { if (!es.some((e) => e.isIntersecting)) return; o.disconnect(); [xa, giua, gan].forEach((i) => { i.loading = 'eager'; }); start().catch((e) => console.warn('Chân trang: dùng ảnh thác tĩnh', e)); }, { rootMargin: '120% 0px' }).observe(canh);
  new IntersectionObserver((es) => { on = es[es.length - 1].isIntersecting; go(); }, { rootMargin: '60px 0px' }).observe(canh);
  addEventListener('resize', () => { size(); if (reduce) paint(); }); addEventListener('load', size); if ('ResizeObserver' in window) new ResizeObserver(size).observe(canh);
  document.addEventListener('visibilitychange', go);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; canh.classList.remove('is-chay'); });
  cv.addEventListener('webglcontextrestored', () => { start().catch(() => {}); });
  if (/[?&]kl-debug\b/.test(location.search)) window.__klThac = { set T(v) { T = v; paint(); }, get T() { return T; }, size, paint, gon, vong, get ca() { return ca; }, get img() { return img; }, get Y0() { return Y0; }, get net() { return net; } };
})();
