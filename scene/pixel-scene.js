/* PixelScene — 게임 스크린샷 한 장을 요즘 영화 조명으로 다시 비추는 캔버스(WebGL2)
 *
 * const s = await PixelScene.create(canvas, { image: dataURI 또는 같은 자리 파일, people: {src, mask, x, y, w, h, cx:[...], order?:[...]} })
 * s.set({ cam:{x,y,w}, night:0..1, people:0..9, lights:[{x,y,r,p,c:[r,g,b]}], focus:{y,range}, blur:0..1, mist:0..1, dawn:0..1, flies:0..1, seat:0..1 })
 * s.render(초)      ← 시간은 밖에서 준다. 같은 값이면 늘 같은 그림이라 GIF로 구울 때도 그대로 쓴다
 *
 * edge: 그림 밖(위·아래)이 보여도 되는 화면에서 가장자리를 edgeColor 로 녹일 폭. 세로로 긴 휴대폰 화면에 쓴다
 * 좌표는 모두 「그림 화소」다. cam.w 는 화면 너비에 담을 그림 화소 수(작을수록 가까이).
 * 화소 경계는 어느 배율에서도 또렷하게(가장자리만 한 화소 너비로 부드럽게) 그린다. */
(() => {
  const VS = `#version 300 es
  in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2D;
  out vec4 O;
  uniform sampler2D uImg,uPpl,uMsk; uniform vec2 uRes,uSize; uniform vec3 uCam; uniform vec4 uP; uniform float uPc[12]; uniform float uOrd[12]; uniform int uPcN;
  uniform float uEdge,uHop; uniform vec3 uEdgeC; uniform float uT,uNight,uPeople,uBlur,uMist,uDawn,uFlies,uSeat,uGrain,uSat; uniform vec2 uFocus,uSeatPos; uniform vec3 uAmb;
  uniform vec4 uL[16]; uniform vec3 uLc[16]; uniform int uLn;
  float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*ns(p); p=p*2.03+17.1; a*=.5; } return s; }
  vec2 crisp(vec2 a){ vec2 s=floor(a+.5); vec2 w=max(fwidth(a),1e-4); return s+clamp((a-s)/w,-.5,.5); }
  // 어느 사람 자리인가 → 그 사람이 얼마나 나타났나
  float shown(float x,out float id){ id=-1.; float o=0.; float best=1e9; for(int i=0;i<uPcN;i++){ float d=abs(x-uPc[i]); if(d<best){best=d; id=float(i); o=uOrd[i];} } return clamp(uPeople-o,0.,1.); }
  // 몇 화소 떠 있나: 왼쪽부터 물결처럼 한 번씩 뛰고, 그 사이에는 한 화소씩 숨을 쉰다. 도트답게 한 화소 단위로만 움직인다
  float hop(float id){ float f=fract(uT*.42-id*.085); float j=f<.16?sin(f/.16*3.14159)*3.4:0.; return uHop<.01?0.:floor(max(j*uHop,step(.5,fract(uT*.95+id*.37)))+.5); }
  vec3 body(vec2 a){ // 또렷한 그림 + 사람 층(발끝부터 머리로 차오르며 나타난다)
    vec2 q=crisp(a); vec3 c=texture(uImg,q/uSize).rgb;
    if(uP.z>0.){ vec2 u=(q-uP.xy)/uP.zw; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float id; float r=shown(a.x,id);
      if(r>0.){ vec2 g=floor(a); float m=texelFetch(uMsk,ivec2(clamp(g-uP.xy,vec2(0.),uP.zw-1.)),0).r; float hp=hop(id);
      if(hp>0.){ vec2 g2=g+vec2(0.,hp); float m2=texelFetch(uMsk,ivec2(clamp(g2-uP.xy,vec2(0.),uP.zw-1.)),0).r; if(m2>=.8){ m=m2; g=g2; u=(q+vec2(0.,hp)-uP.xy)/uP.zw; } else if(m>=.8) m=.45; }
      if(m>.2){ vec3 mc=texture(uPpl,u).rgb;
        if(m<.8) c=mix(c,mc,smoothstep(.25,.8,r));
        else { float up=1.-clamp((a.y+hp-uP.y)/uP.w,0.,1.); float th=up*.72+h1(g*1.7+id*3.1)*.2; float k=smoothstep(th,th+.04,r*.97); float e=k*(1.-smoothstep(.0,.2,r*.97-th))*(1.-smoothstep(.9,1.,r)); c=mix(c,mix(mc,vec3(1.,.93,.76),e*.85),k); } } } } }
    return c; }
  vec3 soft(vec2 a,float r){ vec3 s=vec3(0.); float w=0.; float lod=log2(max(r*.55,1.)); for(int i=0;i<18;i++){ float f=float(i)+.5; float R=sqrt(f/18.)*r; float th=f*2.39996; vec2 o=vec2(cos(th),sin(th))*R; vec3 c=textureLod(uImg,(a+o)/uSize,lod).rgb; float g=1.+2.2*dot(c,vec3(.3,.5,.2)); s+=c*g; w+=g; } return s/w; }
  void main(){
    vec2 fc=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); float k=uCam.z/uRes.x; vec2 a=(fc-.5*uRes)*k+uCam.xy; vec2 uv=fc/uRes;
    vec2 raw=a; a=clamp(a,vec2(.5),uSize-.5);
    float df=max(abs(a.y-uFocus.x)-uFocus.y,0.)/max(uFocus.y,1.); float br=uBlur*smoothstep(0.,1.6,df);
    vec3 c=body(a); if(br>.01){ vec3 b=soft(a,mix(.6,7.5,br)); c=mix(c,b,smoothstep(.0,.28,br)); }
    c=pow(c,vec3(2.2));
    // 밤: 바탕 빛을 낮추고 푸른 기운을 준다
    float L=dot(c,vec3(.2126,.7152,.0722)); vec3 nightC=mix(vec3(L),c,.62)*uAmb; vec3 lit=vec3(0.);
    for(int i=0;i<uLn;i++){ vec4 l=uL[i]; vec2 d=(a-l.xy)*vec2(1.,1.28)/l.z; float q=dot(d,d); float f=1./(1.+q*7.); f*=smoothstep(1.,.35,sqrt(q)); lit+=uLc[i]*f*l.w; }
    vec3 n=c*(uAmb*1.0)+(nightC-c*uAmb)+c*lit*1.9; c=mix(c,n,uNight);
    // 새벽: 왼쪽 위에서 드는 빛줄기
    if(uDawn>.001){ vec2 r=vec2(a.x*.82+a.y*.57,-a.x*.57+a.y*.82); float s=smoothstep(.42,.86,fbm(vec2(r.y*.016+3.,uT*.05)))*smoothstep(1.15,.1,uv.y+uv.x*.35); c+=uDawn*(s*vec3(.55,.5,.36)*(.35+L)+vec3(.05,.045,.02)*(1.-uv.y)); }
    // 안개
    if(uMist>.001){ float m=fbm(a*vec2(.010,.022)+vec2(uT*.035,uT*.008)); m=smoothstep(.34,.86,m)*(.35+.65*smoothstep(uFocus.y*.4,uFocus.y*1.7,abs(a.y-uFocus.x))); vec3 mc=mix(vec3(.72,.80,.80),uAmb*.55+lit*.16,uNight); c=mix(c,mc,m*uMist*.62); }
    // 빛무리
    if(uNight>.01){ vec3 hb=vec3(0.); for(int i=0;i<uLn;i++){ vec4 l=uL[i]; vec2 d=(a-l.xy)/l.z; hb+=uLc[i]*l.w*exp(-dot(d,d)*5.5); } c+=hb*.045*uNight; }
    if(uSeat>.001){ vec2 d=(a-uSeatPos)*vec2(1.,3.1); float R=length(d); float w=k*1.1+.35; float ring=smoothstep(w+1.,w,abs(R-21.)); float in1=exp(-R*R/520.); float up=smoothstep(12.,0.,abs(a.x-uSeatPos.x))*smoothstep(-122.,-20.,a.y-uSeatPos.y)*step(a.y,uSeatPos.y); c+=uSeat*(ring*vec3(1.,.95,.82)*.9+in1*vec3(.55,.48,.32)+up*vec3(.16,.14,.10)); }
    if(uFlies>.001){ for(int i=0;i<18;i++){ float f=float(i); vec2 q=vec2(h1(vec2(f,1.3)),h1(vec2(f,7.7)))*vec2(uCam.z*1.05,uCam.z*uRes.y/uRes.x)+uCam.xy-.5*vec2(uCam.z,uCam.z*uRes.y/uRes.x); q+=vec2(sin(uT*(.21+.02*f)+f*2.1),cos(uT*(.17+.017*f)+f*1.3))*vec2(26.,15.); float b=pow(.5+.5*sin(uT*(.9+.11*f)+f*4.),3.); vec2 d=a-q; c+=uFlies*b*vec3(.95,1.,.55)*(exp(-dot(d,d)*.55)*1.5+exp(-dot(d,d)*.018)*.11); } }
    c=c*(1.+c*.12)/(1.+c*.34)*1.16; c=pow(max(c,0.),vec3(1./2.2));
    float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,uSat);
    if(uEdge>.5){ float eg=min(raw.y,uSize.y-raw.y); c=mix(uEdgeC,c,smoothstep(0.,uEdge,eg)); }
    c+=(h1(fc+fract(uT)*61.)-.5)*uGrain; O=vec4(c,1.);
  }`;
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('그림을 못 읽음')); i.src = src; });
  const D = { cam: { x: 393, y: 230, w: 720 }, night: 0, people: 0, lights: [], focus: { y: 235, range: 92 }, blur: 1, mist: 0, dawn: 0, flies: 0, seat: 0, seatPos: { x: 633, y: 300 }, ambient: [.12, .17, .235], grain: .022, sat: 1.04, hop: 0, edge: 0, edgeColor: [.055, .094, .102] };
  class PixelScene {
    static async create(canvas, o) {
      const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: !!o.keep }); if (!gl) return null;
      const s = new PixelScene(); s.c = canvas; s.gl = gl; s.o = o; s.state = structuredClone(D); s.maxDpr = o.maxDpr || 2; s.maxW = o.maxW || 2200;
      const im = await load(o.image), pp = o.people ? await load(o.people.src) : null, mk = o.people ? await load(o.people.mask) : null; s.size = [im.naturalWidth, im.naturalHeight]; s.imgs = [im, pp, mk];
      s.boot(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); s.dead = true; }); canvas.addEventListener('webglcontextrestored', () => { s.boot(); s.dead = false; s.render(s.last || 0); });
      return s;
    }
    boot() {
      const gl = this.gl, mk = (t, src) => { const h = gl.createShader(t); gl.shaderSource(h, src); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; };
      const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      const cache = {}; this.u = n => cache[n] === undefined ? (cache[n] = gl.getUniformLocation(pr, n)) : cache[n];
      const tex = (unit, im, flat) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, flat ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); if (!flat) gl.generateMipmap(gl.TEXTURE_2D); };
      tex(0, this.imgs[0], false); tex(1, this.imgs[1], true); tex(2, this.imgs[2], true); gl.uniform1i(this.u('uImg'), 0); gl.uniform1i(this.u('uPpl'), 1); gl.uniform1i(this.u('uMsk'), 2);
      const P = this.o.people; gl.uniform4f(this.u('uP'), P ? P.x : 0, P ? P.y : 0, P ? P.w : 0, P ? P.h : 0); if (P) { gl.uniform1fv(this.u('uPc[0]'), new Float32Array(P.cx)); gl.uniform1i(this.u('uPcN'), P.cx.length); this.order(P.order || P.cx.map((_, i) => i)); }
    }
    /** 나타나는 순서: order[i] = i번째 사람(왼쪽부터 0)이 몇 번째로 나타나나 */
    order(o) { this.ord = o; this.gl.uniform1fv(this.u('uOrd[0]'), new Float32Array(o)); return this; }
    set(v) { for (const k in v) { const x = v[k]; this.state[k] = x && typeof x === 'object' && !Array.isArray(x) ? { ...this.state[k], ...x } : x; } return this; }
    /** 나타난 사람 수만큼 켜지는 등불. 바깥에서 더할 등불은 set({lights}) 로 */
    peopleLights(t, power = 1, radius = 118, color = [1, .83, .58]) { const P = this.o.people, out = []; if (!P) return out; for (let i = 0; i < P.cx.length; i++) { const r = Math.min(1, Math.max(0, this.state.people - this.ord[i])); if (r <= 0) continue; const e = 1 - Math.pow(1 - r, 3), f = 1 + .045 * Math.sin(t * 3.1 + i * 1.9) + .03 * Math.sin(t * 7.3 + i * 4.2); out.push({ x: P.cx[i], y: 252, r: radius * (.55 + .45 * e), p: power * e * f, c: color }); } return out; }
    resize() { const w = this.c.clientWidth || this.c.width, h = this.c.clientHeight || this.c.height; let d = this.o.fixed ? 1 : Math.min(this.maxDpr, window.devicePixelRatio || 1); if (w * d > this.maxW) d = this.maxW / w; const W = Math.max(1, Math.round(w * d)), H = Math.max(1, Math.round(h * d)); if (!this.o.fixed && (this.c.width !== W || this.c.height !== H)) { this.c.width = W; this.c.height = H; } }
    render(t = 0) {
      this.last = t; if (this.dead) return; this.resize(); const gl = this.gl, u = this.u, s = this.state; gl.viewport(0, 0, this.c.width, this.c.height);
      gl.uniform2f(u('uRes'), this.c.width, this.c.height); gl.uniform2f(u('uSize'), this.size[0], this.size[1]);
      // 그림 밖이 보이지 않게 카메라를 가둔다
      const [W, H] = this.size, asp = this.c.height / this.c.width; const free = s.edge > 0; let cw = free ? Math.min(s.cam.w, W) : Math.min(s.cam.w, W, H / asp), ch = cw * asp; const cx = Math.min(W - cw / 2, Math.max(cw / 2, s.cam.x)), cy = free ? s.cam.y : Math.min(H - ch / 2, Math.max(ch / 2, s.cam.y)); this.view = { x: cx, y: cy, w: cw, h: ch };
      gl.uniform3f(u('uCam'), cx, cy, cw); const f1 = (n, v) => gl.uniform1f(u(n), v); f1('uT', t); f1('uNight', s.night); f1('uPeople', s.people); f1('uBlur', s.blur); f1('uMist', s.mist); f1('uDawn', s.dawn); f1('uFlies', s.flies); f1('uSeat', s.seat); f1('uGrain', s.grain); f1('uSat', s.sat); f1('uEdge', s.edge); f1('uHop', s.hop); gl.uniform3fv(u('uEdgeC'), s.edgeColor);
      gl.uniform2f(u('uFocus'), s.focus.y, s.focus.range); gl.uniform2f(u('uSeatPos'), s.seatPos.x, s.seatPos.y); gl.uniform3fv(u('uAmb'), s.ambient);
      const L = [...this.peopleLights(t, s.peoplePower ?? 1, s.peopleRadius ?? 118, s.peopleColor ?? [1, .83, .58]), ...s.lights].slice(0, 16); const A = new Float32Array(64), C = new Float32Array(48); L.forEach((l, i) => { A.set([l.x, l.y, l.r, l.p], i * 4); C.set(l.c || [1, .85, .62], i * 3); }); gl.uniform4fv(u('uL[0]'), A); gl.uniform3fv(u('uLc[0]'), C); gl.uniform1i(u('uLn'), L.length);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /** 그림 화소 좌표 → 캔버스 안 CSS 좌표(말풍선·표시를 사람 위에 얹을 때) */
    toScreen(x, y) { const v = this.view, w = this.c.clientWidth, k = w / v.w; return { x: (x - (v.x - v.w / 2)) * k, y: (y - (v.y - v.h / 2)) * k, k }; }
  }
  window.PixelScene = PixelScene;
})();
