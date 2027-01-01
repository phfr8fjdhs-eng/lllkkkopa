// Steam version only: what drives things and what they leave behind (doku/steam/fahrt.md): the water behind the ships
// (propeller wash, bow wave, wake), the exhaust of rockets and jets, their vapour, spray and funnel smoke.
//
// The water and the vapour are ribbons along the way a thing was really shown on: every so often a point of that way is
// kept, with its time and how far the land is there. The points stand still in the world and the foam's texture lies in
// the world too, so the foam stays where it was churned up while the ship goes on, bends with its course, breaks up and
// is gone. A WebGL 2 canvas of its own draws them; it is copied onto the game's canvas under the ships (water) and under
// the planes (air), so that nothing lies over a hull. What sprays, burns and smokes above that are particles of
// src/06z_steam_fx.js.
//
// Display only. Without WebGL 2 everything is drawn as before.
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam; if (!Z || typeof document === 'undefined' || !G.View || !G.Real || !G.Fahrt) return;
  const UT = G.UT, TAU = Math.PI * 2, R = G.Real, within = G.within, FX = Z.FX;
  const F = Z.Fahrt = { ok: null, stats: { ribbons: 0, points: 0, js: 0, all: 0 } };

  // ---------------------------------------------------------------- shaders
  // the foam's texture, periodic: r the web of bubbles, g soft patches, b fine grain, a long billows
  const NOISE = `#version 300 es
precision highp float; in vec2 vU; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
vec2 h2(vec2 p){ return vec2(h1(p+3.7),h1(p*1.3+19.1)); }
float vn(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1,0),n)),f.x),mix(h1(mod(i+vec2(0,1),n)),h1(mod(i+vec2(1,1),n)),f.x),f.y); }
float web(vec2 p,float n){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),c=g+h2(mod(i+g,n))*.94+.03-f; float d=length(c); if(d<a){ b=a; a=d; } else b=min(b,d); } return 1.-smoothstep(0.,.34,b-a); }
void main(){ vec2 p=vU,w=vec2(vn(p*7.,7.),vn(p*7.+31.,7.))-.5; vec2 q=p+w*.075+(vec2(vn(p*26.,26.),vn(p*26.+9.,26.))-.5)*.02;
 float g=0.,k=.5; for(float n=4.;n<140.;n*=2.){ g+=k*vn(q*n,n); k*=.55; } float b=vn(q*96.,96.)*.5+vn(q*200.,200.)*.5;
 float a=0.; k=.5; for(float n=6.;n<60.;n*=2.){ a+=k*(1.-abs(2.*vn(q*n+5.,n)-1.)); k*=.5; }
 o=vec4(web(q*13.,13.)*.55+web(q*29.,29.)*.32+web(q*61.,61.)*.22,g/1.1,b,a); }`;
  const QUAD = `#version 300 es
out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; vU=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  // a: place (CSS pixels), across (-1 to 1), along (lengths of the ship from its bow); b: half width (lengths), time it has
  // stood (0 fresh, 1 gone), strength, free water on this side (lengths); c: place in the world for the texture, kind, seed;
  // d: half beam (lengths), length (device pixels), speed 0..1, turn (-1..1)
  const VS = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; layout(location=3) in vec4 d;
uniform vec2 uHalf; out vec4 vA,vB,vC; flat out vec4 vD; void main(){ vA=a; vB=b; vC=c; vD=d; gl_Position=vec4((a.xy/uHalf-1.)*vec2(1.,-1.),0.,1.); }`;
  const FS = `#version 300 es
precision highp float; in vec4 vA,vB,vC; flat in vec4 vD; uniform sampler2D uN; uniform float uT; out vec4 o;
float ss(float a,float b,float x){ return smoothstep(a,b,x); }
void main(){
 float s=vA.w,y=vA.z*vB.x,ay=abs(y),age=clamp(vB.y,0.,1.),str=vB.z,B=vD.x,px=vD.y,go=vD.z,seed=vC.w; int kd=int(vC.z+.5); vec2 w=vC.xy;
 if(kd==1){                                                        // vapour behind a plane: s 0 fresh to 1 gone, y across
  // it wavers and frays the older it gets, and tears into tufts
  float m=((texture(uN,w*.11+seed).g-.5)*2.6+(texture(uN,w*.37+seed*3.).r-.5)*1.1)*ss(.02,.7,s)*.75, yy=vA.z*(1.12+.5*ss(0.,.5,s))+m; float q=max(0.,1.-yy*yy); float n=texture(uN,w*.5).g,n2=texture(uN,w*1.7+seed).a,tu=texture(uN,w*.23+seed*2.).g; float th=.16+.7*s*s+.5*ss(.05,.6,s)*(.62-tu); float al=ss(th,th+.55,q*(.2+1.1*n+.42*n2))*(1.-ss(.35,1.,s))*ss(0.,.05,s)*str*(.6+.55*n)*ss(1.,.8,abs(vA.z)); float li=.86+.14*ss(.5,-.5,yy); o=vec4(vec3(.95,.97,1.)*li,1.)*al; return; }
 float LOD=max(0.,log2(512./max(px,1.)/1.)-.4);
 vec4 n1=textureLod(uN,w*.55+seed,LOD-.9),n2=textureLod(uN,w*1.55+seed*2.,LOD+.6),n3=textureLod(uN,w*.21+uT*.004,max(0.,LOD-2.2));
 float web=n1.r*.62+n2.r*.45,soft=n1.g*.55+n3.g*.45;
 // the hull seen from above: how wide it is s behind the bow
 float hb=B*(s<.34?pow(clamp(s/.34,0.,1.),.62):s>.86?1.-.28*ss(.86,1.,s):1.); float out0=ay-hb; float in01=step(0.,s)*step(s,1.);
 vec3 col=vec3(0.); float al=0.;
 #define PUT(C,A) { float q=clamp(A,0.,1.); col=mix(col,C,q); al=al+(1.-al)*q; }
 float lim=vB.w<9.?ss(vB.w,vB.w*.7,ay):1.;
 float speed=go*go,fa=ss(130.,30.,px);                              // fa: seen from afar everything is a little bolder, else it would be lost
 // 1 the water over which it went is lighter and full of air: turquoise, widest where it is oldest
 float d=max(0.,s-.93),pw=(B*(.82+.62*sqrt(d))+.03*d)*(1.+.6*fa); float core=exp(-pow(ay/pw,2.)*1.5)*step(.9,s);
 float air=core*(1.-ss(.25,1.,age))*ss(.9,1.02,s)*str; PUT(vec3(.36,.72,.73),air*(.78+.12*fa)*(.75+.5*soft));
 // 2 the arms of the bow wave: a crest with its trough, feathered into short waves
 float yb=B*.9+.185*pow(max(s,0.),.93); float wd=(.018+.034*s)*(1.+.6*fa); float e=(ay-yb)/wd; float fe=sin((s*1.2-ay*2.1)*26.+seed*20.)*.5+.5; float armA=str*(1.-age)*(1.-ss(.55,1.,age))*ss(.02,.16,s)*(.25+.75*speed);
 float crest=exp(-e*e*.9),trough=exp(-pow(e+1.7,2.)*.7);
 PUT(vec3(.02,.10,.16),trough*armA*.34*(.5+.7*fe));
 float brk=ss(.25+.5*s*.35+.35*age,.62+.5*s*.35+.35*age,web*.75+soft*.45+.18*fe); PUT(vec3(.86,.94,.96),crest*armA*(.24*(.4+.8*fe)+.86*brk*(1.-ss(.7,2.6,s))));
 // 3 between the arms: low waves across, light on their far side
 float in2=ss(yb,yb*.45,ay)*ss(1.05,1.5,s); float tr=sin(s*17.+ay*ay*7.); PUT(tr>0.?vec3(.72,.88,.92):vec3(.02,.10,.16),in2*abs(tr)*armA*.15*(1.-core));
 // 4 the foam pushed aside at the bow and running along the hull
 float bw=.012+.05*ss(0.,.3,s)*ss(1.,.35,s)*speed; float side=in01*ss(bw*1.5,0.,out0)*ss(-.03,-.005,out0); float bowf=ss(.62,.03,s);
 PUT(vec3(.95,.985,.99),side*str*speed*ss(.42-.55*bowf,.9-.55*bowf,web*.8+soft*.55)*(.42+.58*bowf));
 float nose=exp(-pow(max(0.,ay-hb)/(.014+.05*max(s,0.)),2.))*ss(-.045,0.,s)*ss(.24,.02,s); PUT(vec3(1.),nose*str*speed*ss(.12,.55,web*.55+soft*.7)*.95);
 // 5 lying still: a thin broken line of foam where the water laps at the hull
 float lap=in01*ss(.022,.004,abs(out0-.008-.006*sin(uT*1.1+w.x*3.)))*ss(.52,.95,web*.6+n3.g*.75); PUT(vec3(.85,.94,.95),lap*.72*(1.-go));
 // 6 the propellers: jets of white water, streaming aft against the ship, then torn into lace that stands in the sea
 if(s>.9){
  float fl=uT*(1.1+.5*go); vec2 fw=vec2(d*1.35-fl,y*6.5+seed*7.); vec4 j=textureLod(uN,fw*vec2(.62,.42),LOD-.2),j2=textureLod(uN,vec2(d*2.6-fl*1.7,y*15.+seed),LOD+.6);
  float two=B*.42*(1.-ss(.0,.55,d)); float yy=abs(ay-two)/((B*(.42+.72*ss(0.,.9,d))+.04*d)*(1.+.7*fa)); float jet=exp(-yy*yy*1.6);
  float hot=(1.-ss(.25,2.6,d))*str; float a6=jet*hot*ss(.12+.36*ss(.3,2.4,d),.66+.24*ss(.3,2.4,d),j.a*.5+j.g*.42+j2.b*.3+jet*.42);
  PUT(mix(vec3(.62,.87,.88),vec3(.985,1.,1.),ss(.35,.8,j.a*.6+j2.g*.55)),a6);
  float g=ss(.1,.6,d)*str; float th=.24-.12*fa+.60*age+.35*pow(ay/pw,2.)*.6; float lace=ss(th,th+.3,web*.78+soft*.42+core*.12); PUT(vec3(.93,.98,.985),lace*g*core*1.25*(1.-ss(.55,1.,age))*.9);
  float ed=exp(-pow((ay-pw*1.02)/(.012+.012*d),2.))*ss(.25,.9,d); PUT(vec3(.93,.98,.985),ed*g*ss(.45+.4*age,.85+.35*age,web*.7+soft*.5)*(1.-age)*.8);
 }
 al*=lim*ss(1.,.86,abs(vA.z)); o=vec4(col*al/max(1e-4,1.),al); o.rgb=col*al; }`;

  // ---------------------------------------------------------------- the canvas of its own
  let cv = null, gl = null, pr = null, noise = null, buf = null, vao = null; const NF = 16, CAPV = 9000, D = new Float32Array(CAPV * NF); let nv = 0, bx0 = 0, by0 = 0, bx1 = 0, by1 = 0;
  function program(vs, fs) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
  function build() {
    const pn = program(QUAD, NOISE), t = gl.createTexture(), f = gl.createFramebuffer(), v0 = gl.createVertexArray(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, 512, 512); gl.useProgram(pn); gl.bindVertexArray(v0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteProgram(pn);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); noise = t;
    const p = program(VS, FS); pr = { p: p, half: gl.getUniformLocation(p, 'uHalf'), t: gl.getUniformLocation(p, 'uT'), n: gl.getUniformLocation(p, 'uN') };
    buf = gl.createBuffer(); vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, NF * 4, i * 16); }
  }
  function ready() {
    if (F.ok !== null) return F.ok; cv = document.createElement('canvas');
    try {
      gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false, preserveDrawingBuffer: false }); if (!gl) throw new Error('kein WebGL 2'); build(); F.ok = true;
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); F.ok = false; }); cv.addEventListener('webglcontextrestored', function () { try { build(); F.ok = true; } catch (e) { F.ok = false; } });
    } catch (e) { F.ok = false; console.warn('Steam: Kielwasser ohne WebGL 2:', e.message); } return F.ok;
  }
  F.on = function () { return !!(Z.fxStaerke !== 0) && ready(); };
  function begin() { nv = 0; bx0 = by0 = 1e9; bx1 = by1 = -1e9; F.stats.ribbons = 0; }
  // one corner; the strips of all ribbons hang together, joined by empty triangles
  let join = false;
  function V(x, y, c, s, hw, age, str, lim, wx, wy, kind, seed, beam, px, go, turn) {
    if (nv > CAPV - 4) return; let o = nv * NF; if (join && nv) { D.copyWithin(o, o - NF, o); o += NF; nv++; } for (let k = join ? 2 : 1; k > 0; k--) { D[o] = x; D[o + 1] = y; D[o + 2] = c; D[o + 3] = s; D[o + 4] = hw; D[o + 5] = age; D[o + 6] = str; D[o + 7] = lim; D[o + 8] = wx; D[o + 9] = wy; D[o + 10] = kind; D[o + 11] = seed; D[o + 12] = beam; D[o + 13] = px; D[o + 14] = go; D[o + 15] = turn; o += NF; nv++; } join = false;
    if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
  }
  function flush(ctx, v, now) {
    F.stats.points = nv; if (nv < 4) return; const dpr = v.dpr, W = v.cv.width, H = v.cv.height, x0 = Math.max(0, Math.floor(bx0 * dpr)), y0 = Math.max(0, Math.floor(by0 * dpr)), x1 = Math.min(W, Math.ceil(bx1 * dpr)), y1 = Math.min(H, Math.ceil(by1 * dpr)); if (x1 <= x0 || y1 <= y0) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, H - y1, x1 - x0, y1 - y0); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pr.p); gl.uniform2f(pr.half, v.cw / 2, v.ch / 2); gl.uniform1f(pr.t, (now / 1000) % 4000); gl.uniform1i(pr.n, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, noise); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, nv * NF); gl.drawArrays(gl.TRIANGLE_STRIP, 0, nv);
    const sm = ctx.imageSmoothingEnabled, al = ctx.globalAlpha; ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cv, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = sm; ctx.globalAlpha = al;
  }

  // ---------------------------------------------------------------- the way of a ship
  // STEP: how far apart its points are, in lengths of the ship; NP of them; each: x, y, time, free water to port and to
  // starboard (fields), how fast it was there
  const STEP = 0.14, NP = 72, PF = 6, WAY = new WeakMap(), Q = { x: 0, y: 0 };
  // half the beam in lengths, how much water it churns; the funnels in lengths from the middle, when the pack does not tell
  const SHAPE = { boat: [0.17, 0.95, []], trade0: [0.1, 0.8, [-0.3]], trade1: [0.095, 0.85, [-0.33]], trade2: [0.09, 0.9, [-0.36]], war0: [0.075, 1, [0, -0.12]], war1: [0.075, 1.05, [0.03, -0.11]], war2: [0.062, 0.8, []], war3: [0.118, 1.1, [-0.06]], war4: [0.078, 1, [-0.05]], war5: [0.095, 0.9, [-0.05]] };
  F.SHAPE = SHAPE;
  function free(g, x, y, nx, ny, far) { const L = g.map && g.map.land; if (!L) return 99; const n = Math.ceil(far); for (let i = 1; i <= n; i++) { const X = Math.round(x + nx * i), Y = Math.round(y + ny * i); if (X < 0 || Y < 0 || X >= g.W || Y >= g.H) return 99; if (L[Y * g.W + X]) return i - 0.7; } return 99; }
  function add(g, w, x, y, t, nx, ny, sp, far) { w.h = (w.h + 1) % NP; if (w.n < NP) w.n++; const o = w.h * PF, p = w.p; p[o] = x; p[o + 1] = y; p[o + 2] = t; p[o + 3] = free(g, x, y, nx, ny, far); p[o + 4] = free(g, x, y, -nx, -ny, far); p[o + 5] = sp; }
  // L0: its true length in fields
  function step(g, u, L0, now) {
    let w = WAY.get(u); const x = u.vx, y = u.vy, a = u.va || 0, go = G.Fahrt.speed(u);
    if (!w || now - w.t > 1500 || now < w.t || Math.hypot(x - w.x, y - w.y) > 4 * L0) {   // just come into view: its way as far as the game's display knows it
      if (!w) WAY.set(u, w = { p: new Float64Array(NP * PF), n: 0, h: 0, t: now, x: x, y: y, v: 0, a: a, tu: 0, s: (u.id * 0.37) % 1, sm: 0, sp: 0 }); w.n = 0; w.v = 0; w.a = a;
      if (go > 0.3) { const st = STEP * L0; for (let i = NP - 1; i > 0; i--) { if (!G.Fahrt.behind(u, i * st, Q)) continue; const X = Q.x, Y = Q.y; if (!G.Fahrt.behind(u, (i - 1) * st, Q)) continue; const d = Math.hypot(Q.x - X, Q.y - Y) || 1; add(g, w, X, Y, now - i * STEP * 900, -(Q.y - Y) / d, (Q.x - X) / d, go, 2 * L0); } }
    }
    const dt = Math.max(1, now - w.t) / 1000, d = Math.hypot(x - w.x, y - w.y); if (now > w.t) { w.v += (d / dt - w.v) * Math.min(1, dt * 5); w.tu += (Math.atan2(Math.sin(a - w.a), Math.cos(a - w.a)) / dt - w.tu) * Math.min(1, dt * 4); } w.t = now; w.x = x; w.y = y; w.a = a;
    const o = w.h * PF; if (!w.n || Math.hypot(x - w.p[o], y - w.p[o + 1]) >= STEP * L0) { const ddx = w.n ? x - w.p[o] : Math.cos(a), ddy = w.n ? y - w.p[o + 1] : Math.sin(a), l = Math.hypot(ddx, ddy) || 1; add(g, w, x, y, now, -ddy / l, ddx / l, go, 2 * L0); }
    return w;
  }

  // ---------------------------------------------------------------- one ship's water. L pixels, S0: how strong (fading in, dived)
  const LONG = 9.4, LIFE = 17000;
  function wash(g, u, w, L, L0, S0, z, ox, oy, now, dpr) {
    const kind = R.kind(u), sh = SHAPE[kind] || SHAPE.war0, B = sh[0], go = within(G.Fahrt.speed(u), 0, 1), x = (u.vx + 0.5) * z + ox, y = (u.vy + 0.5) * z + oy, a = u.va || 0, c = Math.cos(a), s = Math.sin(a), Lf = L / z, dl = L * dpr, seed = w.s, far = L < 26;
    const str = S0 * sh[1], wk = 1 / (L0 * 1.15), cx = Math.floor(u.vx / 512) * 512, cy = Math.floor(u.vy / 512) * 512;   // (the texture lies in the world; close numbers keep it sharp)
    const half = function (d) { return d < 1 ? B + 0.07 + 0.2 * Math.max(0, d) : B + 0.07 + 0.2 * Math.pow(d, 0.93) + 0.04 * (d - 1); };
    const lp = w.n ? w.p[w.h * PF + 3] / Lf : 99, ls = w.n ? w.p[w.h * PF + 4] / Lf : 99;
    BEND.length = 0;   // (where the way turns sharply: [length, how much of the water is left there])
    const sect = function (X, Y, nx, ny, d, age, st, fr, fl) { SEC.push([X, Y, nx, ny, d, age, st, fr, fl]); };
    const emit = function (X, Y, nx, ny, d, age, st, fr, fl) {   // n: to starboard
      const hw = half(d), wx = (X - ox) / z - cx, wy = (Y - oy) / z - cy;
      for (const q of SIDES) { const o = q * hw; V(X + nx * o * L, Y + ny * o * L, q, d, hw, age, st, q > 0 ? fr : fl, (wx + nx * o * Lf) * wk, (wy + ny * o * Lf) * wk, 0, seed, B, dl, go, w.tu); }
    };
    SEC.length = 0; for (let i = 0; i < 8; i++) { const d = -0.06 + 1.0 * i / 7, k = 0.5 - d; sect(x + c * k * L, y + s * k * L, -s, c, d, 0.02 * i / 7, str * go, lp, ls); }
    // behind the stern: first where the stern points, then onto the points of its way, which stand still
    let px = x - c * 0.44 * L, py = y - s * 0.44 * L, d = 0.94, ux = x, uy = y, dc = 0, all = 0; const p = w.p; { let X = u.vx, Y = u.vy; for (let i = 0; i < w.n; i++) { const o = ((w.h - i + NP) % NP) * PF; all += Math.hypot(p[o] - X, p[o + 1] - Y); X = p[o]; Y = p[o + 1]; } all /= Lf; }   // (how long the way is that is known: the foam thins out towards its end instead of stopping there)
    let pnx = -s, pny = c;   // (on a sharp bend the ribbon would fold over itself with a hard edge: there its sections turn softly and it fades)
    for (let i = 0; i < w.n; i++) {
      const o = ((w.h - i + NP) % NP) * PF, X0 = (p[o] + 0.5) * z + ox, Y0 = (p[o + 1] + 0.5) * z + oy; dc += Math.hypot(X0 - ux, Y0 - uy) / L; ux = X0; uy = Y0; if (dc < 0.52) continue;
      if (far && (i & 1)) continue; const d1 = dc + 0.5; if (d1 > LONG) break; let X = X0, Y = Y0; const m = within((1.15 - dc) / 0.6, 0, 1); if (m > 0) { const f = m * m * (3 - 2 * m); X += (x - c * dc * L - X) * f; Y += (y - s * dc * L - Y) * f; }
      let nx = -(py - Y), ny = px - X; const l = Math.hypot(nx, ny); if (l < 0.03 * L) continue; nx /= l; ny /= l; const fold = 1 - within((Math.acos(within(nx * pnx + ny * pny, -1, 1)) - 0.3) / 0.5, 0, 1); if (fold < 1) BEND.push(dc + 0.5, fold); { const mx = nx + pnx, my = ny + pny, ml = Math.hypot(mx, my); if (ml > 0.2) { nx = mx / ml; ny = my / ml; } pnx = nx; pny = ny; } const old = i < w.n - 1 ? 0 : 1, age = Math.max((now - p[o + 2]) / LIFE, Math.pow(d1 / LONG, 1.15), old); d = d1;
      sect(X, Y, nx, ny, d, Math.min(1, age), within((all - dc) / 1.1, 0, 1) * str * (dc < 1 ? Math.min(go, p[o + 5]) * (1 - dc) + p[o + 5] * dc : p[o + 5]), p[o + 3] / Lf, p[o + 4] / Lf); px = X; py = Y; if (age >= 1) break;
    }
    join = true; for (const q of SEC) { let k = 1; for (let i = 0; i < BEND.length; i += 2) k = Math.min(k, Math.max(BEND[i + 1], within(Math.abs(q[4] - BEND[i]) / 0.75, 0, 1))); emit(q[0], q[1], q[2], q[3], q[4], q[5], q[6] * k * k * (3 - 2 * k), q[7], q[8]); }
    void d; F.stats.ribbons++;
  }
  const SIDES = [-1, 1], SEC = [], BEND = [];

  // ---------------------------------------------------------------- spray at the bow, smoke of the funnels
  function above(g, u, w, L, L0, S0, z) {
    if (!FX || !FX.on || !FX.P || L < 34) return; const P = FX.P, K = FX.K, rr = FX.rr, kind = R.kind(u), sh = SHAPE[kind] || SHAPE.war0, a = u.va || 0, c = Math.cos(a), s = Math.sin(a), go = G.Fahrt.speed(u), Lf = L / z, B = sh[0] * Lf, v = w.v;
    if (go > 0.55 && kind !== 'war2') for (let n = FX.rate(26 * within(L / 120, 0.3, 1) * S0); n > 0; n--) {
      const q = FX.rnd() < 0.5 ? 1 : -1, k = 0.5 - 0.16 * FX.rnd(), o = q * B * (0.25 + 1.5 * (0.5 - k)), out = v * rr(0.12, 0.34) * q; FX.at(u.vx + c * k * Lf - s * o, u.vy + s * k * Lf + c * o, 0.03 * Lf, 0.5);
      P(1, K.PUFF, 0, rr(0.35, 0.8), 0, 0, c * v * 0.45 - s * out, s * v * 0.45 + c * out, 1.6, 0.01 * Lf, Lf * rr(0.022, 0.045), FX.rnd() * TAU, rr(-1, 1), -1, 0.55 * S0, 0.93, 0.97, 0.98, 0.3);
    }
    const E = Z.paket.einheiten, e = E && E[kind], f = e && e.anker && e.anker.schlot, l = G.Oben.UNITS[kind] || 80, n0 = f ? f.length : sh[2].length; if (kind === 'war2') return;
    for (let i = 0; i < n0; i++) for (let n = FX.rate((go > 0.3 ? 5.5 : 1.3) * S0); n > 0; n--) {
      const X = (f ? f[i][0] / l : sh[2][i]) * Lf, Y = (f ? f[i][1] / l : 0) * Lf, g0 = kind[0] === 't' ? rr(0.2, 0.34) : rr(0.36, 0.55), r = 0.045 * Lf; FX.at(u.vx + c * X - s * Y, u.vy + s * X + c * Y, r, 0.6);
      P(1, K.PUFF, 0, rr(2, 3.8), 0, 0, c * v * 0.5, s * v * 0.5, 1.1, r * 0.32, r * rr(1.5, 2.6), FX.rnd() * TAU, rr(-0.4, 0.4), 0, 0.2 * S0 * (0.5 + 0.5 * go), g0, g0, g0 * 1.02, 2.6);
    }
    void L0;
  }

  // ---------------------------------------------------------------- the ships of this frame, before their hulls are drawn
  // White water along the hull while a submarine comes up or goes down.
  function froth(u, L0, d) {
    const a = u.va || 0, c = Math.cos(a), s = Math.sin(a), P = FX.P, K = FX.K, q0 = Math.sin(Math.PI * d); FX.at(u.vx, u.vy, L0, 0);
    for (let n = FX.rate(34 * q0); n > 0; n--) { const q = FX.rr(-0.48, 0.46), o = (FX.rnd() < 0.5 ? -1 : 1) * FX.rr(0.02, 0.07) * L0, x = c * q * L0 - s * o, y = s * q * L0 + c * o, v = FX.rr(0.04, 0.12) * L0 * Math.sign(o); P(0, K.FOAM, 0, FX.rr(1.2, 2.6), x, y, -s * v, c * v, 1, L0 * 0.03, L0 * FX.rr(0.07, 0.13), 0, 0, 0, 0.55 * q0, 0.88, 0.95, 0.97, 0); }
  }
  const DIVE = new WeakMap(); F.draws = false;
  F.water = function (ctx, view, g, list, z, ox, oy, zz, now) {
    F.draws = false; if (!list.length || !F.on()) return; const t0 = performance.now(); F.draws = true; begin();
    for (let i = 0; i < list.length; i++) {
      const u = list[i], kind = R.kind(u), L = R.len(kind, zz), L0 = R.len(kind, 100) / 100 * (g.S || 1), w = step(g, u, L0, now); let k = G.Fahrt.fade(u, now); if (L < 9) continue;
      if (kind === 'war2') { const run = !!(u.path && u.pi < u.path.length - 1), up = u.shown > g.ticks || u.repair || !run ? 1 : 0; let d = DIVE.get(u); if (d === undefined) d = up; d += (up - d) * 0.03; DIVE.set(u, d); k *= 0.1 + 0.8 * d;
        if (FX && FX.on && FX.P && d > 0.04 && d < 0.96) {   // coming up or going down: water washes off the hull along its sides
          froth(u, L0, d); } }
      if (k > 0.02) { wash(g, u, w, L, L0, k, z, ox, oy, now, view.dpr); above(g, u, w, L, L0, k, z); }
    }
    F.stats.js += (performance.now() - t0 - F.stats.js) * 0.1; flush(ctx, view, now); F.stats.all += (performance.now() - t0 - F.stats.all) * 0.1;   // (js: working out; all: with the handing over to the graphics card)
  };

  // ---------------------------------------------------------------- the exhaust of an engine: one long flame with its shock diamonds
  // in place of `flame` in src/06m_real.js; (x, y) the nozzle on the screen, a where it flies, l its length, w half its width
  F.blue = 0;
  F.jet = function (x, y, a, l, w, now) {
    if (!FX || !FX.on || !FX.P) return false; const K = FX.K, z = FX.z || 1; if (l < 0.5) return true; const f = 0.93 + 0.07 * Math.sin(now * 0.083), L = l * 1.35 * f / z; FX.at(FX.tileX(x), FX.tileY(y), L, 0);
    FX.P(3, K.JET, 0, 0.004, 0, 0, 0, 0, 0, L * 0.5, L * 0.5, a + Math.PI, 0, (now / 1000) % 60, 1, F.blue, 0, 0, within(w / (l * 1.35) * 0.62, 0.02, 0.16)); return true;
  };

  // ---------------------------------------------------------------- vapour behind planes: from the engines high up, from the wing tips in curves
  // [engines: where from the middle line, wing tips, length of the vapour in seconds, how dense], in lengths of the plane
  const AIR = { fighter: [[0.035], 0.33, 2.4, 0.5], bomber: [[0.16, 0.3], 0.52, 5.5, 0.8], stealth: [[], 0.55, 2, 0], recon: [[0.05], 0.6, 5, 0.6], cargo: [[0.17, 0.33], 0.52, 5, 0.7] };
  const ENG = { fighter: [-0.47, 0.03], bomber: [-0.3, 0.1] };
  const PW = new WeakMap(), PLANES = [], AN = 64, AF = 6;
  F.vapour = function (g, u, fl, L, h, kind, z, now, al) {
    if (!FX || !FX.on || !F.on()) return false; const S = g.S || 1, Lf = L / z; let w = PW.get(u);
    if (!w || now - w.t > 1200 || now < w.t) { if (!w) PW.set(u, w = { p: new Float64Array(AN * AF), n: 0, h: 0, t: now, x: fl.x, y: fl.y, a: fl.a, tu: 0, v: 0, L: Lf, kind: kind, s: (u.id * 0.61) % 1, al: 1 }); w.n = 0; w.a = fl.a; w.x = fl.x; w.y = fl.y; }
    if (PLANES.indexOf(w) < 0) { if (PLANES.length > 90) PLANES.shift(); PLANES.push(w); }
    const dt = Math.max(1, now - w.t) / 1000; if (now > w.t) { const d = Math.hypot(fl.x - w.x, fl.y - w.y) / dt; w.v += (d - w.v) * Math.min(1, dt * 6); w.tu += (Math.atan2(Math.sin(fl.a - w.a), Math.cos(fl.a - w.a)) / dt - w.tu) * Math.min(1, dt * 7); } w.t = now; w.x = fl.x; w.y = fl.y; w.a = fl.a; w.L = Lf; w.al = al;
    const o = w.h * AF, st = Math.max(0.24 * Lf, 0.4 * S * 0.5); if (!w.n || Math.hypot(fl.x - w.p[o], fl.y - w.p[o + 1]) >= st) { w.h = (w.h + 1) % AN; if (w.n < AN) w.n++; const q = w.h * AF; w.p[q] = fl.x; w.p[q + 1] = fl.y; w.p[q + 2] = now; w.p[q + 3] = fl.a; w.p[q + 4] = within((h - 0.72) / 0.25, 0, 1); w.p[q + 5] = within((Math.abs(w.tu) * w.v / S - 3.2) / 9, 0, 1) * within(h * 1.6, 0, 1); }
    // afterburners: a jet at the start, on the attack, in a fight; else the glow of its engines
    const e = ENG[kind]; if (e && L > 20) {
      const full = fl.up < 1 && u.leg !== 1 || fl.dog || kind === 'fighter' && u.leg === 0, c = Math.cos(fl.a), s = Math.sin(fl.a), x = (fl.x + 0.5) * z, y = (fl.y + 0.5) * z, ox = FX.z ? -(FX.tileX(0) + 0.5) * z : 0, oy = FX.z ? -(FX.tileY(0) + 0.5) * z : 0;
      if (full || kind === 'fighter') { F.blue = full ? 0.1 : 0.8; for (let i = -1; i < 2; i += 2) F.jet(x + ox + (c * e[0] - s * e[1] * i) * L, y + oy + (s * e[0] + c * e[1] * i) * L, fl.a, L * (full ? 0.6 : 0.1), L * (full ? 0.055 : 0.022), now + i * 777); F.blue = 0; }
    }
    return true;
  };
  function ribbon(w, off, z, ox, oy, now, life, dens, tip, S) {
    const p = w.p, L = w.L * z, c0 = Math.cos(w.a), s0 = Math.sin(w.a); let first = true, on = false; join = true;
    for (let i = -1; i < w.n; i++) {
      let X, Y, a, age, st; if (i < 0) { X = w.x; Y = w.y; a = w.a; age = 0; st = tip ? p[w.h * AF + 5] : p[w.h * AF + 4]; if (now - w.t > 60) continue; } else { const o = ((w.h - i + AN) % AN) * AF; X = p[o]; Y = p[o + 1]; a = p[o + 3]; age = (now - p[o + 2]) / 1000 / life; st = tip ? p[o + 5] : p[o + 4]; }
      if (first) { first = false; if (i < 0) { X -= c0 * w.L * (tip ? 0.12 : 0.34); Y -= s0 * w.L * (tip ? 0.12 : 0.34); } } else if (i >= 0 && Math.hypot(X - w.x, Y - w.y) < w.L * (tip ? 0.16 : 0.4)) continue;
      if (!on && i >= 0) st = 0; on = true;   // (the plane itself is out of sight: the vapour begins softly)
      const last = i === w.n - 1 || age >= 1, q = Math.min(1, age), c = Math.cos(a), s = Math.sin(a), hw = (tip ? 0.006 + 0.03 * q : 0.016 + 0.24 * Math.pow(q, 0.8)) * L + 0.6, sw = tip ? 0 : q * (0.13 * Math.sin(w.s * 9 + (X + Y * 1.3) / w.L * 0.83 + off * 5) + 0.07 * Math.sin((X * 1.7 - Y) / w.L * 1.9 + off * 23)) * L, dr = age * life * S, x = (X + 0.5) * z + ox - s * (off * L * (1 - 0.25 * q) + sw) + dr * 0.1 * z, y = (Y + 0.5) * z + oy + c * (off * L * (1 - 0.25 * q) + sw) + dr * 0.07 * z, k = 1 / (w.L * 0.9), wx = (X % 256) * k, wy = (Y % 256) * k;
      for (const v of SIDES) V(x - s * hw * v, y + c * hw * v, v, last ? 1 : q, hw / L, 0, st * dens * w.al, 99, wx - s * hw * v / z * k, wy + c * hw * v / z * k, 1, w.s + off, 0, L, 0, 0);
      if (last) break;
    }
    F.stats.ribbons++;
  }
  F.air = function (ctx, view, g, z, ox, oy, now) {
    F.dpr = view.dpr;
    if (!PLANES.length || !F.ok) return; begin(); const S = g.S || 1, m = 200;
    for (let i = PLANES.length - 1; i >= 0; i--) {
      const w = PLANES[i], A = AIR[w.kind] || AIR.cargo; if (now - w.t > A[2] * 1000 || now < w.t) { PLANES.splice(i, 1); continue; } const L = w.L * z, x = (w.x + 0.5) * z + ox, y = (w.y + 0.5) * z + oy, r = L * 14 + m; if (L < 9 || x < -r || y < -r || x > view.cw + r || y > view.ch + r) continue;
      if (A[3] > 0) for (const e of A[0]) for (const v of SIDES) ribbon(w, e * v, z, ox, oy, now, A[2], A[3], false, S);
      if (L > 22) for (const v of SIDES) ribbon(w, A[1] * v, z, ox, oy, now, 0.9, 0.75, true, S);
    }
    flush(ctx, view, now);
  };
  // ---------------------------------------------------------------- a torpedo: a dark body under the water, its track of bubbles coming up behind
  F.torpedo = function (ctx, u, x, y, c, s, zz, z, now) {
    if (!FX || !FX.on || !FX.P || zz < 2) return false; const S = zz / z, l = Math.max(5, zz * 0.5), P = FX.P, K = FX.K, rr = FX.rr; let m = TP.get(u); if (!m) TP.set(u, m = { x: FX.tileX(x), y: FX.tileY(y) }); const X = FX.tileX(x), Y = FX.tileY(y), d = Math.hypot(X - m.x, Y - m.y), st = 0.11 * S, n = Math.min(24, Math.floor(d / st));
    for (let i = 1; i <= n; i++) { const q = i / n, w = 0.1 * S; FX.at(m.x + (X - m.x) * q - c * 0.3 * S, m.y + (Y - m.y) * q - s * 0.3 * S, w, 1); P(0, K.FOAM, 0.05, rr(1.8, 2.8), rr(-0.3, 0.3) * w, rr(-0.3, 0.3) * w, 0, 0, 0, w * 0.8, w * rr(2, 3.2), 0, 0, 0, 0.6, 0.86, 0.96, 0.97, 0); } if (n) { m.x = X; m.y = Y; }
    if (R.skin && Z.unitLen && Z.unitLen('waffe-torpedo')) { ctx.globalAlpha = 0.6; const ok = R.skin(ctx, 'waffe-torpedo', u.owner, x, y, l * 2.4, Math.atan2(s, c), F.dpr, 0); ctx.globalAlpha = 1; if (ok) return true; }   // (its true shape, dim under the water)
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(s, c)); ctx.globalAlpha = 0.55; ctx.fillStyle = '#12222c'; ctx.beginPath(); ctx.ellipse(-l * 0.5, 0, l, l * 0.13, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#a8c8cc'; ctx.beginPath(); ctx.ellipse(-l * 0.4, -l * 0.04, l * 0.7, l * 0.03, 0, 0, TAU); ctx.fill(); ctx.restore(); void now; return true;
  };
  const TP = new WeakMap();

  // ---------------------------------------------------------------- the weapons themselves, from the pack (tools/steam/waffen.py)
  // the painter's name for a missile and what R.arm says it is → the model; the old name when the pack has none
  const ARM = { cruise: 'marsch', tact: 'srbm', icbm: 'atom', icbh: 'wasserstoff', icbm3: 'mirv', warhead: 'kopf', samm: 'sam0', ashm: 'schiffs', jdam: 'praezis', jassm: 'gleit' }, BY = { see: 'slbm', luft: 'luft', ram: 'sam0', sm2: 'sam1', sm6: 'sam2' };
  BY[UT.CLUSTER] = 'streu'; BY[UT.BUNKER] = 'bunker'; BY[UT.THERMO] = 'thermo';
  for (const m of [ARM, BY]) for (const k in m) m[k] = 'waffe-' + m[k];
  Z.arm = function (kind) { const b = ARM[kind]; if (!b) return kind; const n = R.arm !== null && R.arm !== undefined && BY[R.arm] || b; return Z.unitLen && Z.unitLen(n) ? n : kind; };
  const NAMES = {}; NAMES[UT.CRUISE] = 'cruise'; NAMES[UT.ATOM] = 'icbm'; NAMES[UT.HYDRO] = 'icbh'; NAMES[UT.MIRV] = 'icbm3'; NAMES[UT.WARHEAD] = 'warhead'; NAMES[UT.SAMM] = 'samm';
  // its shadow on the ground below, in its own shape: smaller, fainter and farther off to the lower right the higher it is
  F.shade = function (ctx, ty, p, x, y, dx, dy, L, h, al, dpr, prog, wx, wy) {
    if (!R.skin || al <= 0) return false; const k = NAMES[ty] || 'tact'; R.arm = ty; const n = Z.arm(k), g0 = ctx.globalAlpha; let ok = false;
    if (n !== k) { ctx.globalAlpha = g0 * al * (0.42 - 0.24 * h); ok = R.skin(ctx, k, p, x + L * (0.1 + 0.55 * h), y + L * (0.12 + 0.65 * h), L * (1 - 0.2 * h), Math.atan2(dy, dx), dpr, 2); ctx.globalAlpha = g0; }
    // a cluster bomb opens before it is down: its bomblets fan out round it, tumbling
    if (ty === UT.CLUSTER && prog > 0.84 && L > 12 && Z.unitLen && Z.unitLen('waffe-bomblet')) {
      const q = Math.min(1, (prog - 0.84) / 0.16), al2 = Math.min(1, q * 5), m = Math.hypot(dx, dy) || 1, c = dx / m, s = dy / m; ctx.globalAlpha = g0 * al2;
      for (let i = 0; i < 22; i++) { const a = i * 2.4, e = Math.sqrt((i + 0.6) / 22) * L * 1.5 * q * (2 - q), fw = Math.cos(a) * e * 1.3 + L * 0.55 * q, sd = Math.sin(a) * e, bx = wx + c * fw - s * sd, by = wy + s * fw + c * sd, l = L * 0.13 * (1.15 - 0.4 * q); R.skin(ctx, 'waffe-bomblet', null, bx + l * (1.6 - q), by + l * (1.9 - q), l, a + q * 5, dpr, 2); R.skin(ctx, 'waffe-bomblet', null, bx, by, l, a + q * 5, dpr, 0); }
      ctx.globalAlpha = g0; ok = true;
    }
    R.arm = null; if (ok) ctx.beginPath(); return ok;
  };
  // a bomb falling out of a bay: (ctx, x, y, cos, sin, length, its shadow)
  F.dpr = 1;
  F.bomb = function (ctx, a) { return !!(R.skin && Z.unitLen && Z.unitLen('waffe-bombe') && R.skin(ctx, 'waffe-bombe', null, a[1], a[2], a[5] * 1.5, Math.atan2(a[4], a[3]), F.dpr, a[6] ? 2 : 0)); };

  // ---------------------------------------------------------------- a launch, once each, beside the flame and the smoke of FX.plume:
  // the blast runs out over the ground as a ring of dust, or the sea bulges up into a dome and breaks (a submarine)
  const cross = function (t, at0) { return t >= at0 && t - FX.dt < at0; };
  F.launch = function (px, py, z, t, big, sea, ty) {
    if (!FX || !FX.on || !FX.P || z < 2) return; const P = FX.P, K = FX.K, rr = FX.rr, r = within(z * 1.1, 3.5, 60) * big / z, cold = ty === UT.ATOM || ty === UT.HYDRO || ty === UT.MIRV ? R.COLD : 0; FX.at(FX.tileX(px), FX.tileY(py), r, 2.5);
    if (big < 0.6) sea = false; const own = big < 0.6;   // (off a ship's deck: its own small blast only)
    if (sea && cross(t, 0.02)) {
      P(0, K.FOAM, 0, 4.2, 0, 0, 0, 0, 0, r * 0.4, r * 2.1, 0, 0, 0, 0.95, 0.9, 0.96, 0.98, 0); P(1, K.CROWN, 0, 1.1, 0, 0, 0, 0, 0, r * 1.5, r * 1.9, 0, 0, 0, 0.95, 0.86, 0.94, 0.97, 0); P(1, K.CROWN, 0.1, 0.8, 0, 0, 0, 0, 0, r * 0.9, r * 1.2, 0, 0, 0, 0.9, 0.95, 0.98, 1, 0);
      for (let i = 0; i < 14; i++) { const q = FX.rnd() * TAU, v = r * rr(0.6, 2.2); P(1, K.PUFF, rr(0, 0.15), rr(0.8, 1.7), 0, 0, Math.cos(q) * v, Math.sin(q) * v, 2.2, r * 0.16, r * rr(0.4, 0.8), q, rr(-0.5, 0.5), -1, 0.5, 0.9, 0.95, 0.97, 0.6); }
    }
    if (cross(t, cold + 0.01) && !own) {
      P(3, K.SHOCK, 0, 0.5, 0, 0, 0, 0, 0, r * 4.4, r * 4.4, 0, 0, 0, 0.45, 1, 1, 1, 0); P(3, K.GLOW, 0, 0.22, 0, 0, 0, 0, 0, r * 2, r * 3, 0, 0, 0, 1.2, 1.7, 1.1, 0.5, 1);
      if (sea) P(0, K.FOAM, 0, 2.6, 0, 0, 0, 0, 0, r * 0.6, r * 3.2, 0, 0, 1, 0.7, 0.9, 0.96, 0.98, 0); else P(0, K.SHOCK, 0, 1.5, 0, 0, 0, 0, 0, r * 4, r * 4, 0, 0, 1.2, 0.6, 0.6, 0.52, 0.4, 0);
    }
  };
  // a warhead coming down: its nose glows, plasma streams off it
  F.glow = function (px, py, a, L, k) {
    if (!FX || !FX.on || !FX.P || k <= 0 || L < 5) return; const P = FX.P, K = FX.K, z = FX.z || 1, l = L / z, c = Math.cos(a), s = Math.sin(a); FX.at(FX.tileX(px), FX.tileY(py), l, 0);
    P(3, K.JET, 0, 0.004, c * l * 0.06, s * l * 0.06, 0, 0, 0, l * 0.5, l * 0.5, a + Math.PI, 0, (FX.clock || performance.now()) / 1000 % 60, 0.4 * k, 0, 0, 0, 0.045); P(3, K.GLOW, 0, 0.03, 0, 0, 0, 0, 0, l * 0.26, l * 0.26, 0, 0, 0, 1.1 * k, 1.8, 0.9, 0.35, 1); P(3, K.GLOW, 0, 0.03, 0, 0, 0, 0, 0, l * 1.7, l * 1.7, 0, 0, 0, 0.4 * k, 1.6, 0.55, 0.18, 0);
    for (let n = FX.rate(30 * k); n > 0; n--) { const q = FX.rr(-0.3, 0.3); P(3, K.STREAK, 0, FX.rr(0.25, 0.6), 0, 0, -c * l * 2 - s * q * l, -s * l * 2 + c * q * l, 1, l * 0.02, 0, 0, 0, 0, 0.8, 1.7, 0.7, 0.2, 0.08); }
  };
  // a big gun has fired over water: the blast presses the sea flat and tears spray off it
  F.pressed = function (x, y, a, r) {
    if (!FX.P || r * FX.z < 5) return; const g = G.debug && G.debug.game, c = Math.cos(a), s = Math.sin(a), P = FX.P, K = FX.K, X = x + c * r * 1.1, Y = y + s * r * 1.1; if (g && g.map.land && g.map.land[Math.round(Y) * g.W + Math.round(X)]) return; FX.at(X, Y, r, 0);
    P(0, K.FOAM, 0.02, 1.5, 0, 0, c * r * 0.5, s * r * 0.5, 2, r * 0.3, r * 1.1, 0, 0, 0, 0.42, 0.9, 0.96, 0.98, 0);
    for (let i = 0; i < 6; i++) { const q = a + FX.rr(-0.9, 0.9), v = r * FX.rr(0.8, 2.4); P(0, K.PUFF, 0.02, FX.rr(0.5, 1), 0, 0, Math.cos(q) * v, Math.sin(q) * v, 3, r * 0.12, r * FX.rr(0.3, 0.55), q, 0, -1, 0.4, 0.9, 0.95, 0.97, 0.6); }
  };
})();
