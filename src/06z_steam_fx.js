// Steam version only: the effects of the war on the graphics card (doku/steam/effekte.md). One WebGL 2 canvas over the
// game's canvas and under the HUD. Every particle is worked out in the vertex shader from its birth, its way and its age,
// so a frame costs the page hardly anything: it only writes what was newly born. Positions are in fields, so everything
// stays where it is while the camera moves and zooms.
//
// Layers, from below: 0 the ground (shadows, dust, rings, foam), 1 billows of fire and smoke, 2 the great clouds (atom
// bombs), 3 light (flashes, sparks, tracers). Drawn in half floats, then a soft glow is taken out of the bright parts.
// The craters are stamped on the game's own canvas, under the buildings (drawNet comes first of all).
//
// For other files (G.Steam.FX, short F; only while F.on, during or after View.draw). These names stay as they are:
//   F.at(x, y, r, min)  what the next particles belong to: middle in tiles (0.5 is added), reach r in fields, and the least
//                       r is shown at in CSS pixels (far away the whole effect is drawn larger, not each part)
//   F.P(layer, kind, delay, life, x, y, vx, vy, drag, size0, size1, turn, spin, heat, alpha, red, green, blue, extra)
//                       one particle: seconds; x, y from the middle, speeds and sizes (half widths) in fields; layer 0 to 3
//   F.K                 the kinds: PUFF (heat > 0 burns, 0 smoke, -1 soft dust or steam; extra: how far the wind takes it, in
//                       r), GLOW (extra 1: with a hot core), STREAK (turns to its speed, extra: seconds of its way it is long), SHOCK,
//                       CHUNK and CHSHADOW (drag: seconds in the air, extra: height), STAIN, FOAM, CROWN, MUZZLE, EMBER, CLOUD, MASS, ASH, WALL
//   F.rate(n)           how many of n per second to make in this frame; F.dt seconds of the frame; F.rnd(), F.rr(a, b) chance
//   F.tileX(px), F.tileY(py)  tiles of a point of the screen (CSS pixels); F.z CSS pixels per field
//   F.boom, small, bunker, thermo, nuke, cluster, carpet, torpedo, air, shipDown, strike, flak, laser, gun, tracers, fire, scar,
//   shake, flash, later: whole effects, see there
//
// Display only: reads the game, never writes to it (marks on the effects of the page, f.gx, are the page's own). Without
// WebGL 2 or with G.Steam.fxStaerke = 0 the drawing of src/06m_real.js stays as it was.
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam; if (!Z || typeof document === 'undefined' || !G.View || !G.Real) return;
  const UT = G.UT, TAU = Math.PI * 2, V = G.View.prototype, W = G.Rework, R = G.Real, within = G.within;
  const q0 = function (k, d) { try { const v = new URLSearchParams(location.search).get(k); return v === null ? d : +v; } catch (e) { return d; } };
  if (Z.fxStaerke === undefined) Z.fxStaerke = within(q0('fx', 1), 0, 1);                  // how much of it, 0 (as before) to 1
  const CALM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (Z.wackeln === undefined) Z.wackeln = !CALM && q0('wackeln', 1) > 0;                  // the camera shakes under great blasts
  const F = Z.FX = { ok: false, on: false, live: 0, stats: { born: 0, js: 0, draws: 0, idle: 0 } };

  // ---------------------------------------------------------------- chance of its own (looks only)
  let sd = 1234567;
  const rnd = function () { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 0) / 4294967296; };
  const rr = function (a, b) { return a + (b - a) * rnd(); };

  // ---------------------------------------------------------------- the particles
  const N = 24, CAP = [1500, 3700, 90, 2600], LAY = CAP.map(function (n) { return { n: n, d: new Float32Array(n * N), head: 0, tail: 0, a: -1, b: -1, wrap: false, end: 0, buf: null, vao: null }; });
  const PUFF = 0, GLOW = 1, STREAK = 2, SHOCK = 3, CHUNK = 4, CHSHADOW = 5, STAIN = 6, FOAM = 7, CLOUD = 8, EMBER = 9, CROWN = 10, MUZZLE = 11, ASH = 12, MASS = 13, WALL = 14, JET = 15;
  let T0 = 0, now = 0, tNow = 0, view = null, game = null, z = 1, ox = 0, oy = 0, qn = 1;
  // what the next particles belong to: its middle (fields), how far it reaches (fields) and the least it is shown at (CSS pixels)
  let ex = 0, ey = 0, eR = 1, eMin = 0;
  const at = function (x, y, r, min) { ex = x + 0.5; ey = y + 0.5; eR = r; eMin = min; };
  function P(l, kind, delay, life, x, y, vx, vy, drag, s0, s1, rot, rotv, heat, alpha, r, g, b, e) {
    const L = LAY[l], d = L.d, i = L.head, o = i * N, t = tNow + delay;
    d[o] = x; d[o + 1] = y; d[o + 2] = t; d[o + 3] = life; d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = drag; d[o + 7] = 0;
    d[o + 8] = s0; d[o + 9] = s1; d[o + 10] = rot; d[o + 11] = rotv; d[o + 12] = kind; d[o + 13] = rnd() * 97; d[o + 14] = heat; d[o + 15] = alpha;
    d[o + 16] = r; d[o + 17] = g; d[o + 18] = b; d[o + 19] = e; d[o + 20] = ex; d[o + 21] = ey; d[o + 22] = eR; d[o + 23] = eMin;
    if (L.a < 0) L.a = i; L.b = i; L.head = i + 1 === L.n ? 0 : i + 1; if (L.head === 0) L.wrap = true;
    if (L.head === L.tail) L.tail = L.tail + 1 === L.n ? 0 : L.tail + 1;
    if (t + life > L.end) L.end = t + life; F.stats.born++;
  }

  // ---------------------------------------------------------------- shaders
  const NOISE = `#version 300 es
precision highp float; in vec2 vU; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
vec2 h2(vec2 p){ return vec2(h1(p+3.7),h1(p*1.3+19.1)); }
float vn(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); 
 #define H(a) h1(mod(i+a,n))
 return mix(mix(H(vec2(0,0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y); }
float dome(vec2 p,float n){ vec2 i=floor(p),f=fract(p); float m=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),c=g+h2(mod(i+g,n))*.9+.05-f; m=max(m,1.-dot(c,c)*1.15);} return sqrt(max(m,0.)); }
void main(){ vec2 p=vU; float a=0.,b=0.,w=.5; 
 vec2 q=p+.035*vec2(vn(p*8.,8.)-.5,vn(p*8.+3.,8.)-.5);
 a=dome(q*5.,5.)*.5+dome(q*11.,11.)*.28+dome(q*23.,23.)*.15+dome(q*47.,47.)*.07;
 for(float n=4.;n<200.;n*=2.){ b+=w*vn(p*n,n); w*=.55; }
 float c=dome(q*24.,24.)*.6+dome(q*50.,50.)*.4, r=0.; w=.55; for(float n=5.;n<100.;n*=2.){ r+=w*(1.-abs(2.*vn(p*n+7.,n)-1.)); w*=.5; }
 o=vec4(a,b/1.08,c,r); }`;
  const QUAD = `#version 300 es
out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; vU=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; layout(location=3) in vec4 a3; layout(location=4) in vec4 a4; layout(location=5) in vec4 a5;
uniform float uT; uniform vec4 uCam; uniform vec2 uWind;   // uCam: middle (fields), CSS pixels per field, -; uScr: half the view
uniform vec2 uHalf; uniform float uDpr;
out vec2 vU; flat out vec4 vA,vB,vC; flat out vec2 vL;
void main(){
 float t=uT-a0.z,life=a0.w; vU=vec2(0.); vA=vB=vC=vec4(0.); vL=vec2(0.);
 if(t<0.||t>=life){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float k=t/life,z=uCam.z; int kd=int(a3.x+.5);
 float S=a5.w>0.?max(1.,a5.w/(a5.z*z)):1.;
 vec2 v=a1.xy,off=a0.xy; float h=0.,size; vec2 vel=v;
 if(kd==4||kd==5){ float fl=min(t/a1.z,1.); off+=v*fl*a1.z; h=4.*fl*(1.-fl)*a4.w; size=a2.x*(1.+h/max(a5.z,.001)*.55); if(kd==5) off+=vec2(h*.55+a2.x*.25); }
 else { float d=a1.z; if(d>.01){ off+=v*(1.-exp(-d*t))/d; vel=v*exp(-d*t); } else off+=v*t;
  size=mix(a2.x,a2.y,1.-pow(1.-k,(kd==0||kd==13)?2.6:2.));
  if(kd==0||kd==6||kd==8||kd==13){ float w=a4.w; off+=uWind*w*a5.z*pow(t,1.25); } }
 vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec2 p; float hs=size*S*z;
 float rot=a2.z+a2.w*t;
 vec2 ctr=((a5.xy-uCam.xy)+off*S)*z;
 if(kd==2){ float sp=length(vel); vec2 dir=sp>1e-6?vel/sp:vec2(1.,0.); hs=max(hs,.55); float len=max(hs,sp*a4.w*S*z*.5); p=ctr+dir*(c.x*len-len)+vec2(-dir.y,dir.x)*c.y*hs; }
 else if(kd==4||kd==5||kd==11||kd==15){ float cs=cos(rot),sn=sin(rot); vec2 q=c*hs*(kd==11||kd==15?vec2(1.,.5):vec2(1.,a2.y)); if(kd==11||kd==15) q.x+=hs; p=ctr+vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y); }
 else p=ctr+c*hs;
 vU=c; vA=vec4(a3.xyz,a3.w); vB=vec4(a4.xyz,a4.w); vC=vec4(k,t,rot,hs*uDpr); vL=vec2(h,life);
 gl_Position=vec4(p/uHalf*vec2(1.,-1.),0.,1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp int;
in vec2 vU; flat in vec4 vA,vB,vC; flat in vec2 vL; uniform sampler2D uN; out vec4 o;
const vec3 LI=vec3(-.56,-.56,.61);
vec3 fire(float t){ t=clamp(t,0.,1.6); vec3 c=mix(vec3(0.),vec3(.62,.07,.012),smoothstep(0.,.28,t)); c=mix(c,vec3(1.65,.5,.06),smoothstep(.2,.52,t)); c=mix(c,vec3(2.6,1.3,.3),smoothstep(.46,.86,t)); return mix(c,vec3(4.6,3.6,2.1),smoothstep(.9,1.5,t)); }
float lodOf(float per,float px){ return max(0.,log2(per*512./max(px,1.))); }
void main(){
 int kd=int(vA.x+.5); float seed=vA.y,heat=vA.z,al=vA.w,k=vC.x,t=vC.y,rot=vC.z,px=vC.w,life=vL.y; vec3 col=vB.xyz; float r=length(vU);
  if(kd==0||kd==13){                                                       // a billow of fire and smoke
  if(r>=1.) discard; float s=sin(rot),c=cos(rot); mat2 m=mat2(c,s,-s,c); float NS=(.2+.09*fract(seed*3.17))*(kd==13?2.1:1.),e=max(.05,1.5/px),L=lodOf(NS,px)+(kd==13?.75:-.3);
  vec2 q=m*vU*NS*(1.-.12*k)+vec2(seed*.371,seed*.713); vec4 n=textureLod(uN,q,L); if(kd==13) n.g=textureLod(uN,q*.45+.3,L).g;
  float hx=textureLod(uN,q+m*vec2(e,0.)*NS,L).r,hy=textureLod(uN,q+m*vec2(0.,e)*NS,L).r;
  bool dust=heat<0.; if(kd==13){ float wb=textureLod(uN,vU*.16+seed*.27+k*.05,2.).g*.6+textureLod(uN,vU*.42+seed*.61,2.).g*.4; r=min(.999,r*(.62+.85*wb)+smoothstep(.8,1.,r)*.4); } float dm=sqrt(max(0.,1.-r*r)); vec2 gr=vec2(hx-n.r,hy-n.r)/e*(dust?.2:.5)+(-vU/max(dm,.45))*(dust?.35:.62); vec3 no=normalize(vec3(-gr,1.15)); float li=dot(no,LI)*.5+.5; li*=li;
  float den=(1.-r)*1.7+(n.r-.55)*(dust?.75:1.1)+(n.g-.5)*(dust?1.3:1.35), er=mix(dust?.3:.2,1.25,pow(k,1.5)), a=smoothstep(er,er+(dust?.85:.42),den)*smoothstep(1.,mix(.05,.64,smoothstep(7.,34.,px)),r)*(1.-smoothstep(.66,1.,k))*smoothstep(0.,min(.07,.25*life),t)*al;
  if(a<.004) discard;
  float T=heat*(1.-smoothstep(0.,.68,k)); vec3 sm=col*mix(dust?.72:.42,dust?1.28:1.75,li)*mix(dust?.9:.66,1.12,n.r);
  vec3 em=vec3(0.); if(T>.01){ float lo=T*1.3+((.52-n.g)*1.5+(.6-n.r)*.6)*min(1.,T*1.5)-(1.-T)*.1-r*r*.3+(kd==13?(.5-r)*.5:0.); em=fire(lo)*smoothstep(.03,.5,T); sm*=1.-.55*min(1.,T); }
  o=vec4((sm+em)*a,a); return; }
 if(kd==1){ float g=max(0.,1.-r); g=g*g*(.35+.65*g)+vB.w*exp(-r*r*18.); float f=(1.-k); f*=f; if(heat>0.) f*=.75+.25*sin(t*47.+seed*9.); o=vec4(col*g*f*al,0.); return; }
 if(kd==2){ float x=vU.x*.5+.5,g=exp(-vU.y*vU.y*4.5)*x*x*smoothstep(1.,.93,x),f=1.-k*k; vec3 c=mix(col,vec3(1.5,1.35,1.1),smoothstep(.75,1.,x)*(1.-k)); if(heat<0.){ o=vec4(col,1.)*g*f*al; return; } o=vec4(c*g*f*al*2.2,0.); return; }
 if(kd==3){ if(r>=1.) discard; float a=atan(vU.y,vU.x)/6.28318+.5, rad=.06+.9*(1.-pow(1.-k,2.1)), d=r-rad-(textureLod(uN,vec2(a*2.,seed*.31),2.5).g-.5)*.1-(textureLod(uN,vec2(a*9.,seed*.77+k*.2),2.).g-.5)*.05; float w=.016+.035*k;
  float th=exp(-d*d/(w*w))*(heat>0.?.2:1.)*(.25+1.1*textureLod(uN,vec2(a*3.,seed*.53+k*.3),2.).g), n=textureLod(uN,vec2(a*7.,r*1.1-t*.25+seed),lodOf(1.1,px)).r, n2=textureLod(uN,vU*.8+seed,lodOf(.8,px)).g, du=smoothstep(-.34,-.01,d)*smoothstep(.03,-.01,d)*smoothstep(.12,.7,n*.7+n2*.5)*heat*(1.-k);
  float f=(1.-k)*(1.-k); o=vec4(col*(.75+.5*n)*du*al,du*al)+vec4(vec3(1.,.93,.82)*th*f*al*.75,th*f*al*.25); return; }
 if(kd==14){ if(r>=1.) discard;                                    // a wall of dust and smoke that runs outwards behind a pressure wave: one ring of rolling billows, lit from within at first
  float a=atan(vU.y,vU.x)/6.28318+.5, rad=.06+.8*(1.-pow(1.-k,2.3))+(textureLod(uN,vec2(a*2.,seed*.31),3.).g-.5)*.16+(textureLod(uN,vec2(a*7.,seed*.67+k*.3),2.).g-.5)*.07, W=.1+.3*k, L=lodOf(2.1,px), H[3], e=2./px+.004, n1=0.;
  vec2 rd=vU/max(r,.001),td=vec2(-rd.y,rd.x); for(int i=0;i<3;i++){ float rr=r+(i==1?e:0.), aa=a+(i==2?e/max(r,.05)/6.28318:0.); float y=(rad-rr)/W; vec4 na=textureLod(uN,vec2(aa*8.,rr*2.1-t*.16+seed),L),nb=textureLod(uN,vec2(aa*19.,rr*5.-t*.3+seed*2.),L); float f=na.r*.62+nb.r*.38; if(i==0) n1=f*.75+na.g*.45; H[i]=f*.2+.3*sqrt(max(0.,1.-pow(clamp(y*1.7-.85,-1.,1.),2.))); }
  float y=(rad-r)/W, g=smoothstep(0.,.16,y)*smoothstep(1.25,.15,y); g=smoothstep(.06+.8*k,.62+.8*k,n1*.85+g*.6-.18)*smoothstep(0.,.35,g); vec3 no=normalize(vec3(-(rd*(H[1]-H[0])+td*(H[2]-H[0]))/e*mix(.6,.22,k),1.));
  float li=.42+.75*clamp(dot(no,LI),0.,1.); vec3 c=col*li*mix(mix(.42,.72,min(1.,k*3.)),1.08,smoothstep(.35,.75,n1)); float gl=max(0.,1.-t/2.6)*heat; c+=vec3(1.7,.62,.16)*gl*smoothstep(.2,.75,n1)*(.2+1.0*clamp(-dot(no.xy,rd),0.,1.));
  o=vec4(c,1.)*g*al*(1.-smoothstep(.4,1.,k))*smoothstep(.0,.07,k); return; }
 if(kd==4){ float ca=floor((atan(vU.y,vU.x)/6.28318+.5)*7.+seed); if(r*(1.05+.9*fract(sin(ca*12.9+seed)*437.5))>1.) discard; float s=sin(rot+vU.x*.4); float f=1.-smoothstep(.8,1.,k); vec3 c=col*(.75+.35*s)*(vU.y<-.1?1.25:.8); if(heat>0.) c+=fire(heat*(1.-min(1.,t*1.1)))*.8; o=vec4(c,1.)*f*al; return; }
 if(kd==5){ float f=1.-smoothstep(.8,1.,k); float g=(1.-smoothstep(.5,1.,abs(vU.x)))*(1.-smoothstep(.5,1.,abs(vU.y))); o=vec4(.03,.03,.08,1.)*g*f*al/(1.+vL.x*.6); return; }
 if(kd==6){ if(r>=1.) discard; vec4 n=textureLod(uN,vU*.23+vec2(seed*.37,seed*.71),lodOf(.23,px)); float g=smoothstep(.04,.75,(1.-r)*1.25+(n.g-.5)*heat); g*=smoothstep(0.,.12,k)*(1.-smoothstep(.6,1.,k)); o=vec4(col,1.)*g*al; return; }
 if(kd==7){ if(r>=1.) discard; vec4 n=textureLod(uN,vU*.5+vec2(seed*.37,seed*.71),lodOf(.5,px)),n2=textureLod(uN,vU*.21+vec2(seed*.17,seed*.51)+t*.006,lodOf(.21,px)); float ro=r+(n2.g-.5)*.42+(n2.r-.5)*.16, rad=(heat>0.?exp(-pow((ro-.6)/.2,2.)):smoothstep(0.,.75,1.-ro))*smoothstep(1.,.74,r); float g=smoothstep(.15+.75*k,.42+.75*k,n.b*.62+n2.g*.55*rad+rad*.22-.18)*rad; o=vec4(col,1.)*g*al*(1.-smoothstep(.65,1.,k))*smoothstep(0.,.05,k); return; }
 if(kd==8){                                                       // the cloud of an atom bomb, from right above: a ring of billows turning over
  float T=heat*(1.-smoothstep(.06,.8,k)), CX=1.22, a=atan(vU.y,vU.x), ta=a/6.28318+.5, wob=(textureLod(uN,vec2(ta*2.,seed*.3+k*.35),3.).r-.55)*.22+(textureLod(uN,vec2(ta*5.,seed*.7+k*.5),2.).r-.55)*.1; wob*=smoothstep(.12,.7,r);
  float roll=t*.085*(1.-.55*k), so=smoothstep(.12,.5,k), L=lodOf(.62,px)+1.1*so; vec2 E=vec2(1.7/px+.004,0.); float H[3]; vec4 n0=vec4(0.); float ps=0.;
  for(int i=0;i<3;i++){ vec2 u=vU+(i==1?E.xy:i==2?E.yx:vec2(0.)); float q=length(u)*CX-wob, aa=atan(u.y,u.x)/6.28318+.5; float x=(q-.6)/.4, tube=sqrt(max(0.,1.-x*x)); float ph=acos(clamp(x,-1.,1.))/3.14159;   // 0 outside, 1 at the inner side
   float in0=smoothstep(.6,.24,q); vec4 na=textureLod(uN,vec2(aa*4.,ph*1.05+roll+seed*.13),L+.6),nb=textureLod(uN,u*1.15-normalize(u+1e-4)*roll*.7+seed*.29,lodOf(1.15,px)+.3+1.3*so),nc=textureLod(uN,u*.42+seed*.11+roll*.15,L);
   float f=mix(na.r*.42+nb.r*.58,nc.r,in0); H[i]=mix(tube,.58,in0)*.42+f*.27; if(i==0){ n0=vec4(f,na.g,nc.r,na.a); ps=ph; } }
  float q=r*CX-wob, edge=1.-smoothstep(.84,1.03,q+(textureLod(uN,vU*.9+seed*.4-t*.012,lodOf(.9,px)+1.).g-.5)*.2), er=smoothstep(.55,1.,k); float a1=edge*smoothstep(er*1.1-.35,er*1.1,n0.x*.45+textureLod(uN,vU*.31+seed*.4+k*.12,1.).g*.62+(1.-q)*.12)*(1.-smoothstep(.86,1.,k))*al;
  if(a1<.004&&T<.01) discard;
  vec2 gr=vec2(H[1]-H[0],H[2]-H[0])/E.x; vec3 no=normalize(vec3(-gr*mix(.6,.5,so),1.)); float li=clamp(dot(no,LI),0.,1.); li=.16+.98*li+.12*no.z;
  float ao=mix(mix(.38,.62,so),1.08,smoothstep(.25,.85,n0.x))*mix(1.,.55+.8*textureLod(uN,vU*.3+seed*.9+k*.1,2.).g,so)*mix(.5,1.,smoothstep(.98,.72,q))*(1.-.42*exp(-pow((q-.3)/.13,2.)));
  vec3 top=mix(mix(col,vec3(dot(col,vec3(.33)))*.78,so),col*vec3(1.12,.86,.66),smoothstep(.35,.85,n0.y)*(1.-so)); vec3 c=top*li*ao;
  float lo=T*1.5+(.62-n0.x)*2.1*min(1.,T*2.)+smoothstep(.62,.1,q)*.42*T-smoothstep(.55,1.,q)*.25*(1.-T)-.6; vec3 em=fire(lo)*min(1.,T*3.);
  float b0=1.-smoothstep(.0,1.25,t); float ball=1.-smoothstep(.82,1.,r*1.16); float hs=smoothstep(.3,.72,textureLod(uN,vU*.55+seed*.3-t*.05,lodOf(.55,px)).r*.55+n0.x*.5); vec3 hot=mix(mix(vec3(1.05,.26,.03),vec3(1.9,1.05,.34),hs),vec3(3.4,2.9,2.2),max(exp(-t*7.),smoothstep(.55,.0,r)*.45*b0))*(1.-.35*smoothstep(.4,.85,r));   // the ball of fire of the first second
  c=mix(c+em,hot,b0*b0); a1=mix(a1,max(a1,ball),b0); o=vec4(c*a1,a1); return; }
 if(kd==9){ if(r>=1.) discard; vec4 n=textureLod(uN,vU*.55+vec2(seed*.37,seed*.71),lodOf(.55,px)),n2=textureLod(uN,vU*.2+seed*.21,lodOf(.2,px)); float g=pow(n.a,5.)*smoothstep(0.,.7,(1.-r)*1.2+(n2.g-.5)*.8); o=vec4(fire((1.-k)*(.35+g*1.1))*g*al*(1.-k)*smoothstep(0.,.08,k),0.); return; }
 if(kd==10){ if(r>=1.) discard; float a=atan(vU.y,vU.x)/6.28318+.5, g1=textureLod(uN,vec2(a*3.,seed*.37),2.).r,g2=textureLod(uN,vec2(a*11.,seed*.71+r*.12),2.).r; float reach=(.08+.95*(smoothstep(.3,.8,g1)*.72+smoothstep(.3,.8,g2)*.42))*(1.-pow(1.-min(1.,k*1.5),2.6)); reach=reach/(1.+.35*reach*reach); float n=textureLod(uN,vec2(a*9.,r*.7-k*.35+seed),lodOf(.7,px)).r; float wa=step(.7,col.r); if(wa>0.){ n=n*.3+textureLod(uN,vU*.85+seed-vU*k*.3,lodOf(.85,px)).r*.7; reach*=.72+.7*textureLod(uN,vU*.24+seed*.5,2.5).g; }   // earth or water thrown out all round
  float in0=smoothstep(.05,.6,k)*mix(.7,.45,wa)*reach; float g=smoothstep(reach+.02,reach-.3,r)*smoothstep(in0-.3,in0+.1,r)*smoothstep(.1+.8*k,.65+.8*k,n+.2-(1.-g1)*.2+textureLod(uN,vU*.6+seed,2.).g*.3-.05); float li=.7+.55*dot(normalize(vU+1e-4),LI.xy)*-1.*.6+.35*n; o=vec4(col*li,1.)*g*al*(1.-smoothstep(.5,1.,k))*smoothstep(1.,.8,r); return; }
 if(kd==12){                                                      // ash that comes down and drifts off, some of it still glowing
  // torn flakes, each of its own size and turned its own way, soft, most of the air empty; the glowing ones are streaks (nuke)
  if(r>=1.) discard; vec4 c=vec4(0.); vec4 cl=textureLod(uN,vU*.35+seed-t*.01,lodOf(.35,px)); for(int i=0;i<3;i++){ float g=30.+21.*float(i); vec2 u=vU*g+vec2(-t*(.32+.14*float(i)),-t*(.22+.1*float(i)))*g*.05+seed*float(i+3),id=floor(u),f=fract(u)-.5; vec2 h=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453),h2=fract(h*vec2(17.3,31.7)+h.yx*7.1); f+=(h-.5)*.6+.1*sin(t*(.6+h.yx)+h*40.);
   float a=h2.x*6.283+t*(h2.y-.5)*1.6,ca=cos(a),sa=sin(a); f=vec2(ca*f.x-sa*f.y,sa*f.x+ca*f.y); float w=.016+.075*h2.y*h2.y*h2.y,e=max(.012,.9*g/px),q=atan(f.y,f.x); float d=smoothstep(w+e,w*.25,length(f*vec2(1.,1.3+1.5*h2.x))*(1.+.35*sin(q*3.+h.x*30.)+.2*sin(q*5.+h.y*30.)))*step(.62,h.y+cl.g*.35-.17)*min(1.,w/e*1.4); c+=vec4(vec3(.42,.4,.38)*(.45+.75*h.x),1.)*d*.55*(1.-c.a); }
  o=c*al*smoothstep(1.,.45,r)*smoothstep(0.,.15,k)*(1.-smoothstep(.6,1.,k)); return; }
 if(kd==15){                                                      // an engine's exhaust (src/06z_steam_fahrt.js): x along it, y across in its lengths; heat: the clock, vB.w: half as wide as the engine, col.r: how blue
  float x=vU.x*.5+.5,y=abs(vU.y)*.25,w=vB.w,T=heat,n=textureLod(uN,vec2(x*.55-T*2.6,vU.y*.35+seed*0.+T*.21),lodOf(.55,px)).r,n2=textureLod(uN,vec2(x*1.5-T*4.3,vU.y*.8),lodOf(1.5,px)).g;
  float bell=w*(1.+1.25*smoothstep(0.,.3,x)-.35*x)*(1.-.55*x*x), rim=y/bell; float len=1.-smoothstep(.52+.42*n,1.,x); float body=exp(-rim*rim*2.2)*len*(.62+.6*n2)*smoothstep(0.,.015,x);
  float sp=w*3.1+.02,ph=x/sp,f=fract(ph),dia=1.-abs(2.*f-1.); float dw=bell*(.18+.62*dia); float D=smoothstep(dw,dw*.25,y)*pow(dia,1.6)*exp(-ph*.3)*step(ph,7.);
  float core=exp(-pow(y/(bell*(.5-.3*x)),2.)*2.)*(1.-smoothstep(.1,.62+.2*n,x)); vec3 c0=mix(vec3(1.9,.62,.12),vec3(.45,.75,2.1),col.r); vec3 c=c0*body*.9+mix(vec3(1.5,.72,.2),vec3(.6,.85,1.7),col.r)*core*.8+mix(vec3(3.4,2.7,1.7),vec3(2.4,2.5,3.4),col.r)*D*1.25+vec3(2.6,2.2,1.6)*exp(-pow(y/(bell*.5),2.)*2.)*(1.-smoothstep(0.,.1,x));
  o=vec4(c*al*smoothstep(1.,.82,x)*smoothstep(.25,.2,y),0.); return; }
 if(kd==11){ float x=vU.x*.5+.5,w=.1+.75*x*(1.-x)*2.2,y=abs(vU.y)/w,n=textureLod(uN,vec2(x*.3-t*1.5,vU.y*.2+seed),2.).r; float g=max(0.,1.-y)*(1.-smoothstep(.45+.5*n,1.,x)); o=vec4(fire(g*1.7*(1.-k))*g*al,0.); return; }
 discard; }`;
  // the bright parts, four times smaller; then smeared both ways; then all together on the canvas
  const FDOWN = `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uA; uniform vec2 uPx; uniform float uTh; out vec4 o;
vec3 g(vec2 d){ vec3 c=texture(uA,vU+d*uPx).rgb; return uTh>0.?max(c-uTh,0.)/(1.+.12*max(c.r,max(c.g,c.b))):c; }
void main(){ o=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.); }`;
  const FBLUR = `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uA; uniform vec2 uPx; out vec4 o;
void main(){ vec3 c=texture(uA,vU).rgb*.2042; c+=(texture(uA,vU+uPx*1.407).rgb+texture(uA,vU-uPx*1.407).rgb)*.304; c+=(texture(uA,vU+uPx*3.294).rgb+texture(uA,vU-uPx*3.294).rgb)*.0939; o=vec4(c,1.); }`;
  const FOUT = `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uA,uB,uC; uniform vec4 uFl; uniform vec4 uKeep[14]; uniform int uK; uniform vec2 uScr; out vec4 o;
void main(){ vec4 a=texture(uA,vU); vec3 c=a.rgb+texture(uB,vU).rgb*.55+texture(uC,vU).rgb*.5; vec3 d=max(c-.62,0.); c=min(c,.62)+.42*(1.-exp(-d/.68)); float al=clamp(a.a,0.,1.);
 vec2 p=vec2(vU.x,1.-vU.y)*uScr; float k=1.; for(int i=0;i<uK;i++){ vec2 q=max(max(uKeep[i].xy-p,p-uKeep[i].zw),0.); k=min(k,mix(.3,1.,smoothstep(0.,34.,length(q)))); }
 k=mix(1.,k,smoothstep(.12,.5,al)); c*=k; al*=k; float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; c+=n*.008*min(1.,al+c.r*4.);
 c=c*(1.-uFl.a)+uFl.rgb*uFl.a; al=al*(1.-uFl.a)+uFl.a; o=vec4(max(c,0.),al); }`;

  // ---------------------------------------------------------------- the canvas
  let cv = null, gl = null, prog = null, pDown = null, pBlur = null, pOut = null, noise = null, tw = 0, th = 0, half = false, empty = true; const FB = {};
  function program(vs, fs) {
    const p = gl.createProgram(), sh = function (t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); };
    sh(gl.VERTEX_SHADER, vs); sh(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), u = {}; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
    return { p: p, u: u };
  }
  function target(name, w, h, float) {
    let f = FB[name]; if (f && f.w === w && f.h === h) return f; if (f) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); }
    f = FB[name] = { w: w, h: h, t: gl.createTexture(), f: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, f.t);
    if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.t, 0); return f;
  }
  function build() {
    half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    for (const k in FB) delete FB[k];
    prog = program(VS, FS); pDown = program(QUAD, FDOWN); pBlur = program(QUAD, FBLUR); pOut = program(QUAD, FOUT);
    const pn = program(QUAD, NOISE), f = target('noise', 512, 512, false); gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, 512, 512); gl.disable(gl.BLEND); gl.useProgram(pn.p); F.vao = gl.createVertexArray(); gl.bindVertexArray(F.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    noise = f.t; gl.deleteFramebuffer(f.f); delete FB.noise; gl.deleteProgram(pn.p); gl.bindTexture(gl.TEXTURE_2D, noise); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    for (const L of LAY) {
      L.buf = gl.createBuffer(); L.vao = gl.createVertexArray(); gl.bindVertexArray(L.vao); gl.bindBuffer(gl.ARRAY_BUFFER, L.buf); gl.bufferData(gl.ARRAY_BUFFER, L.d.byteLength, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } L.off = -1; L.head = L.tail = 0; L.a = -1; L.end = 0; L.wrap = false;
    }
    gl.bindVertexArray(null); tw = th = 0;
  }
  function start(v) {
    if (cv) return; cv = document.createElement('canvas'); cv.id = 'cvFx'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none'; cv.hidden = true;
    try {
      gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('kein WebGL 2');
      build(); decals(); v.cv.parentNode.insertBefore(cv, v.cv.nextSibling); F.ok = true;
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); F.ok = F.on = false; cv.hidden = true; });
      cv.addEventListener('webglcontextrestored', function () { try { build(); F.ok = true; } catch (e) { F.ok = false; } });
    } catch (e) { F.ok = false; console.warn('Effekte ohne WebGL 2:', e.message); }
  }

  // ---------------------------------------------------------------- one frame
  const KEEP = new Float32Array(14 * 4); let keepN = 0;
  // a plate or name that must stay readable, CSS pixels
  Z.keep = function (x, y, w, h) { if (keepN >= 14) return; const o = 4 * keepN++; KEEP[o] = x - 4; KEEP[o + 1] = y - 4; KEEP[o + 2] = x + w + 4; KEEP[o + 3] = y + h + 4; };
  function point(L, first) { if (L.off === first) return; L.off = first; for (let i = 0; i < 6; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, N * 4, first * N * 4 + i * 16); }
  let flashA = 0, flashT = -9;
  function render() {
    let any = flashA > 0.004; F.live = 0;
    for (const L of LAY) if (L.end > tNow) { while (L.tail !== L.head && L.d[L.tail * N + 2] + L.d[L.tail * N + 3] <= tNow) L.tail = L.tail + 1 === L.n ? 0 : L.tail + 1; F.live += (L.head - L.tail + L.n) % L.n; any = true; } else { L.tail = L.head; L.a = -1; L.wrap = false; }
    if (!any) { if (!empty) { empty = true; cv.hidden = true; } F.stats.idle++; T0 = now; tNow = 0; for (const L of LAY) L.end = 0; return; }
    if (F.skip) return;   // (test/steamfx.js: only the last picture of a stretch of time is drawn)
    const v = view, full = v.cv.width * v.cv.height, sc = Math.min(1, Math.sqrt(2.4e6 / full)), w = Math.max(1, Math.round(v.cv.width * sc)), h = Math.max(1, Math.round(v.cv.height * sc));
    if (empty) { empty = false; cv.hidden = false; }
    if (tw !== w || th !== h) { tw = cv.width = w; th = cv.height = h; }
    const A = target('a', w, h, half), w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2), w6 = Math.max(1, w >> 4), h6 = Math.max(1, h >> 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog.p); const u = prog.u; gl.uniform1f(u.uT, tNow); gl.uniform4f(u.uCam, (v.cw / 2 - ox) / z, (v.ch / 2 - oy) / z, z, 0); gl.uniform2f(u.uHalf, v.cw / 2, v.ch / 2); gl.uniform1f(u.uDpr, w / v.cw); gl.uniform2f(u.uWind, 0.095, 0.072); gl.uniform1i(u.uN, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, noise);
    F.stats.draws = 0;
    for (const L of LAY) {
      if (L.end <= tNow) continue; gl.bindVertexArray(L.vao); gl.bindBuffer(gl.ARRAY_BUFFER, L.buf);
      if (L.a >= 0) {
        if (!L.wrap) gl.bufferSubData(gl.ARRAY_BUFFER, L.a * N * 4, L.d, L.a * N, (L.b - L.a + 1) * N);
        else if (L.b < L.a) { gl.bufferSubData(gl.ARRAY_BUFFER, L.a * N * 4, L.d, L.a * N, (L.n - L.a) * N); if (L.head > 0) gl.bufferSubData(gl.ARRAY_BUFFER, 0, L.d, 0, L.head * N); } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, L.d);
        L.a = -1; L.wrap = false;
      }
      if (L.head > L.tail) { point(L, L.tail); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.head - L.tail); F.stats.draws++; }
      else if (L.head < L.tail) { point(L, L.tail); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.n - L.tail); F.stats.draws++; if (L.head) { point(L, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.head); F.stats.draws++; } }
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(F.vao);
    const B = target('b', w4, h4, half), B2 = target('b2', w4, h4, half), C = target('c', w6, h6, half), C2 = target('c2', w6, h6, half);
    const pass = function (p, to, from, x, y, th0) { gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform1i(p.u.uA, 0); gl.uniform2f(p.u.uPx, x, y); if (p.u.uTh) gl.uniform1f(p.u.uTh, th0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass(pDown, B, A, 1 / w, 1 / h, half ? 0.95 : 0.7); pass(pDown, C, B, 1 / w4, 1 / h4, 0);
    pass(pBlur, B2, B, 1 / w4, 0, 0); pass(pBlur, B, B2, 0, 1 / h4, 0); for (let i = 1; i <= 2; i++) { pass(pBlur, C2, C, i / w6, 0, 0); pass(pBlur, C, C2, 0, i / h6, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(pOut.p); const o = pOut.u;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, C.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t);
    gl.uniform1i(o.uA, 0); gl.uniform1i(o.uB, 1); gl.uniform1i(o.uC, 2); gl.uniform4f(o.uFl, 1, 0.965, 0.88, flashA); gl.uniform1i(o.uK, keepN); if (keepN) gl.uniform4fv(o.uKeep, KEEP); gl.uniform2f(o.uScr, v.cw, v.ch); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ---------------------------------------------------------------- craters: stamped on the game's canvas, under the buildings
  const DEC = [], SCORCH = [], FCRATER = `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uN; uniform vec4 uP; out vec4 o;   // uP: chance, kind (0 a bowl, 1 an atom bomb's, 2 only burnt), -, one pixel
float n1(vec2 p){ return textureLod(uN,p,0.).g; } float dm(vec2 p){ return textureLod(uN,p,0.).r; }
float ang(vec2 p,float m,float s){ float a=atan(p.y,p.x)/6.28318+.5; return textureLod(uN,vec2(a*m+(n1(p*.35+uP.x)-.5)*.35,s+uP.x+length(p)*.13),3.4-log2(m)*.35).g; }
float R0(vec2 p){ float m=uP.y>.5?.2:.35; return m*mix(1.,(.62+.76*ang(p,1.,.3))*(1.+.34*(ang(p,3.,.6)-.5))*(1.+.12*(n1(p*1.3+uP.x)-.5)),smoothstep(.15,.9,length(p)/m)); }
float H(vec2 p){ float r=length(p),q=R0(p),x=r/q,h; float ray=ang(p,3.,.13)*.6+ang(p,9.,.47)*.5;
 float bowl=x<1.?-(1.-x*x)*(1.-.25*x):0.; h=bowl*(uP.y>.5?.55:1.)*1.05;
 h+=(n1(p*2.7+uP.x*4.)-.5)*.2*smoothstep(1.3,.6,x)+.42*exp(-pow((x-1.08)/.2,2.))*(.55+.9*ang(p,6.,.8)); h+=.13*exp(-max(0.,x-1.1)*1.6)*(ray-.4)*step(1.,x+.05);
 h+=(dm(p*.55+uP.x)-.5)*.2*exp(-max(0.,x-1.)*1.4)+(n1(p*1.9+uP.x*2.)-.5)*.16*exp(-max(0.,x-1.2)*1.2);
 if(uP.y>.5){ for(int i=0;i<3;i++){ float w=.33+.17*float(i)+(ang(p,2.,float(i)*.21)-.5)*.2; h+=.12*exp(-pow((r-w)/.022,2.))*smoothstep(.42,.72,ang(p,5.,float(i)*.37)); } }
 for(int i=0;i<7;i++){ float f=float(i)+uP.x*7.; float a=fract(sin(f*12.98)*437.5)*6.283,d=q*(1.5+1.2*fract(sin(f*7.3)*91.7)); vec2 c=vec2(cos(a),sin(a))*d; float w=q*(.09+.1*fract(sin(f*3.1)*57.3)),y=length(p-c)/w; if(uP.y<.5) h+=(y<1.?-(1.-y*y)*.24:0.)+.1*exp(-pow((y-1.1)/.25,2.)); }
 return h*q; }
void main(){ vec2 p=vU*2.-1.; p.y=-p.y; float r=length(p); if(r>=1.){ o=vec4(0.); return; } float e=uP.w*1.5,h=H(p),q=R0(p),x=r/q; vec3 no=normalize(vec3(-(H(p+vec2(e,0.))-h)/e,-(H(p+vec2(0.,e))-h)/e,1.05));
 float li=clamp(dot(no,normalize(vec3(-.6,-.6,.55))),0.,1.); float ray=smoothstep(.42,.78,ang(p,4.,.13)*.55+ang(p,13.,.47)*.55), fn=n1(p*2.3+uP.x),ln=n1(p*.5+uP.x*3.);
 vec4 rg=textureLod(uN,p*.7+uP.x*1.7,0.); float crack=smoothstep(.86,.97,rg.a)*smoothstep(3.1,1.2,x)*smoothstep(.9,1.2,x);
 float burnt=uP.y>.5?smoothstep(.98,.1,r+(ln-.5)*.55):smoothstep(2.9,1.1,x+(ln-.5)*1.5); vec3 soil=mix(vec3(.36,.27,.18),vec3(.52,.42,.3),fn*.8), ash=mix(vec3(.07,.06,.05),vec3(.24,.21,.185),fn);
 vec3 c=mix(soil,ash,clamp(burnt*(.75+.4*(1.-ray)),0.,1.)); if(x<1.) c=mix(c,mix(vec3(.13,.095,.065),vec3(.36,.27,.185),n1(p*4.1+uP.x)*.5+fn*.6),smoothstep(1.12,.8,x)*.92); c=mix(c,vec3(.045,.04,.037),smoothstep(.85,.1,x+(ln-.5)*.7)*.7); c=mix(c,mix(vec3(.4,.31,.21),vec3(.66,.53,.38),fn),exp(-pow((x-1.1)/.2,2.))*(uP.y>.5?.55:.7));
 if(uP.y>.5){ float gl=smoothstep(.34,.1,r); c=mix(c,vec3(.13,.17,.13)*(.6+.8*fn),gl*.75); }
 c*=(.5+1.2*li)*mix(.72,1.,smoothstep(.0,.9,x)); if(uP.y>.5) c+=vec3(.55,.62,.5)*pow(clamp(dot(no,normalize(vec3(-.35,-.35,.85))),0.,1.),36.)*smoothstep(.34,.1,r)*.5; c*=1.-.75*crack;
 float al=uP.y>.5?smoothstep(1.,.35,r+(ray-.5)*.42+(fn-.5)*.3)*.9:max(smoothstep(1.45,1.15,x),max(smoothstep(2.9,1.,x+(ln-.5)*1.3)*.86,ray*smoothstep(.99,.45,r)*.72*(.6+.7*fn))); al=max(al,crack*.8); al*=smoothstep(1.,.86,r);
 if(uP.y>1.5){ al=smoothstep(.95,.2,r+(ln-.5)*.9+(fn-.5)*.35)*.86; c=ash*(.7+.6*li); }
 o=vec4(c*al,al); }`;
  function decals() {   // the craters, made once on the graphics card: 0 to 4 bowls, 5 and 6 of atom bombs, 7 and 8 only burnt; each also small
    const pr = program(QUAD, FCRATER), make = function (n, kind, v) {
      cv.width = cv.height = n; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, n, n); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pr.p); gl.bindVertexArray(F.vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(pr.u.uN, 0); gl.uniform4f(pr.u.uP, 0.137 + v * 0.271, kind, 0, 2 / n); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const l = []; let from = cv; for (let m = n; m >= 32; m >>= 1) { const c = document.createElement('canvas'); c.width = c.height = m; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, m, m); l.push(c); from = c; } SCORCH.push(l);
    };
    SCORCH.length = 0; for (let v = 0; v < 5; v++) make(384, 0, v); make(1024, 1, 5); make(1024, 1, 6); make(384, 2, 7); make(384, 2, 8); gl.deleteProgram(pr.p); tw = th = 0;
  }
  const dry = function (x, y) { const g = game, X = Math.round(x), Y = Math.round(y); return !(g && g.map && g.map.land) || X < 0 || Y < 0 || X >= g.W || Y >= g.H || !!g.map.land[Y * g.W + X]; };
  // a crater of the radius r (with all that was thrown out: the hole itself is a third of it); kind: 0 a hole, 1 an atom bomb's, 2 only burnt.
  // How long it stays: the rules of src/06t_krater.js, in ticks (a pause holds): small ones most of a minute, a nuclear one a
  // quarter of an hour. `life` no longer counts. The light must come from the upper left, so none is turned: there are enough of them, and half are mirrored
  function scar(x, y, r, life, al, kind, wait) { if (!dry(x, y)) return; if (DEC.length > 240) { let j = 0; for (let i = 1; i < 60; i++) if (DEC[i].r < DEC[j].r) j = i; DEC.splice(j, 1); } DEC.push({ x: x + 0.5, y: y + 0.5, r: r, t: now + 1000 * (wait || 0), T: game ? game.ticks : 0, nu: kind === 1, ck: false, al: al || 1, a: rnd() < 0.5 ? 1 : 0, i: kind === 1 ? 5 + ((rnd() * 2) | 0) : kind === 2 ? 7 + ((rnd() * 2) | 0) : (rnd() * 5) | 0 }); }
  // never a pit with a building in it that is still there: the ground round it is only burnt
  function pit(s) { s.ck = true; if (s.i > 6 || !game.structAt) return; const S = game.R.structDist / 6, h = s.r * (s.nu ? 0.2 : 0.36) + 1.3 * S; for (const u of game.structAt.values()) { const dx = u.x + 0.5 - s.x, dy = u.y + 0.5 - s.y; if (dx * dx + dy * dy < h * h) { s.i = 7 + (s.i & 1); return; } } }
  // a track the game has cut (src/04h_handel.js, cutRails) lies under the crater until it is mended
  F.cut = function (ctx, v) {
    const g = game, T = g.ticks, K = now; let n = 0; for (const e of g.rails) if (e.cutUntil > T && e.hit >= 0) {
      const x = e.hit % g.W + 0.5, y = (e.hit / g.W | 0) + 0.5; let b = null; for (const s of DEC) if (s.i < 7 && Math.hypot(s.x - x, s.y - y) < s.r * (s.nu ? 0.55 : 0.4) && (!b || s.r > b.r)) b = s; n++;
      if (b) { if (b.cu !== K) { b.cu = K; draws(ctx, v, [b], false); } } else draws(ctx, v, [{ x: x, y: y, r: 1.5 * (g.S || 1), t: 0, T: T, al: 1, i: e.hit % 5, a: e.hit & 1, ck: true }], false);
    }
    return n;
  };
  function drawScars(ctx, v) { if (F.under) F.under(ctx, v, game, z, ox, oy, now); draws(ctx, v, DEC, true); }
  function draws(ctx, v, DEC, own) {
    if (!DEC.length) return; const g0 = ctx.globalAlpha, s0 = ctx.imageSmoothingEnabled, dpr = v.dpr; ctx.imageSmoothingEnabled = true;
    // from afar a hole as large as its blast looked like a mountain: there it is small, in a burnt patch; near it has its full size
    const zA = z * dpr / (G.PixWorld ? G.PixWorld.K(game) : 6), u = within((zA - 0.8) / 3.2, 0, 1), nah = u * u * (3 - 2 * u);
    for (let i = DEC.length - 1; i >= 0; i--) {
      const s = DEC[i], left = (s.nu ? 9000 : 450) - (game.ticks - s.T); if (left <= 0) { if (own) DEC.splice(i, 1); continue; } if (!s.ck && now - s.t > 250) pit(s); const r = s.r * z, x = s.x * z + ox, y = s.y * z + oy; if (r < 1.5 || x < -r || y < -r || x > v.cw + r || y > v.ch + r) continue;
      const d = s.a ? 0 : dpr, m = s.a ? dpr : 0, al = g0 * s.al * within((now - s.t) / 250, 0, 1) * within(left / (s.nu ? 600 : 150), 0, 1); ctx.setTransform(d, m, m, d, x * dpr, y * dpr);
      const put = function (n, r, a) { const l = SCORCH[n]; let q = 0; while (q < l.length - 1 && l[q + 1].width >= 2 * r * dpr) q++; ctx.globalAlpha = a; ctx.drawImage(l[q], -r, -r, 2 * r, 2 * r); };
      if (nah < 1 && s.i < 7) put(7 + (s.i & 1), r * 0.8, al * (1 - nah) * 0.7); put(s.i < 5 && r * dpr < 15 ? 7 + (s.i & 1) : s.i, s.i < 7 ? r * (0.42 + 0.58 * nah) : r, al);   // (mirrored over the diagonal the light comes from)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = g0; ctx.imageSmoothingEnabled = s0;
  }

  // ---------------------------------------------------------------- fires that last, and what happens a little later
  const FIRES = [], LATER = [];
  function fire(x, y, r, secs, delay, smoke, min) { if (FIRES.length > 70) FIRES.shift(); FIRES.push({ x: x, y: y, r: r, t0: now + (delay || 0) * 1000, t1: now + ((delay || 0) + secs) * 1000, a: rnd(), b: rnd(), c: rnd(), s: smoke === undefined ? 1 : smoke, min: min || 0 }); }
  function later(ms, f, a, b, c, d) { if (LATER.length > 400) return; LATER.push({ t: now + ms, f: f, a: a, b: b, c: c, d: d }); }
  function burnAll(dt) {
    for (let i = LATER.length - 1; i >= 0; i--) if (now >= LATER[i].t) { const l = LATER[i]; LATER[i] = LATER[LATER.length - 1]; LATER.pop(); if (now - l.t < 1500) l.f(l.a, l.b, l.c, l.d); }
    const v = view, S = FIRES.length > 24 ? 24 / FIRES.length : 1;
    for (let i = FIRES.length - 1; i >= 0; i--) {
      const f = FIRES[i]; if (now >= f.t1) { FIRES[i] = FIRES[FIRES.length - 1]; FIRES.pop(); continue; } if (now < f.t0) continue;
      const m = f.r * 7 * z + 40, X = (f.x + 0.5) * z + ox, Y = (f.y + 0.5) * z + oy; if (X < -m || Y < -m || X > v.cw + 0.4 * m || Y > v.ch + 0.4 * m) continue;
      const p = f.r * z, q = Math.min(1, (now - f.t0) / 900) * Math.min(1, (f.t1 - now) / 6000), far = p < 3 ? 0.6 : 1, r = f.r * (0.55 + 0.45 * q); at(f.x, f.y, f.r, f.min || 2.2);
      f.a += dt * 30 * Math.min(1, 14 / FIRES.length) * far * S * (0.3 + q); while (f.a > 1) { f.a--; const n = rnd() * 4 | 0, h = Math.sin(f.x * 12.9 + f.y * 78.2 + n * 37.7) * 43758.5, a = (h - Math.floor(h)) * TAU, d = r * (0.25 + 0.2 * n) * rr(0.6, 1.25), w = 1 - 0.17 * n, u = rr(0, 1);   // (four seats of its own, uneven: tongues that lean with the wind, never one ball)
        P(1, MASS, 0, rr(0.22, 0.5), Math.cos(a) * d + r * u * 0.5, Math.sin(a) * d + r * u * 0.4, r * rr(0.5, 1.7), r * rr(0.2, 1.3), 0, r * rr(0.3, 0.62) * w * (1 - 0.5 * u), r * rr(0.2, 0.42) * w, rnd() * TAU, rr(-3, 3), rr(0.8, 1.3) * (0.5 + 0.5 * q), 0.95, 0.09, 0.07, 0.06, 0.6); }
      f.b += dt * 3.4 * far * S * f.s * (0.35 + 0.65 * q); while (f.b > 1) { f.b--; const a = rnd() * TAU, d = r * 0.3 * rnd(), g = rr(0.055, 0.13); P(1, PUFF, 0, rr(3.6, 6.2), Math.cos(a) * d * (p < 14 ? 2.5 : 1) + r * 0.25, Math.sin(a) * d * (p < 14 ? 2.5 : 1) + r * 0.2, r * rr(0.35, 0.75), r * rr(0.22, 0.55), 0.15, r * rr(0.3, 0.5), r * rr(1.5, 2.6), rnd() * TAU, rr(-0.35, 0.35), p < 14 ? -1 : 0.34 * q, p < 14 ? 0.42 : 0.62, g, g * 0.95, g * 0.95, 1.6); }
      f.c += dt * 4 * far * S; while (f.c > 1) { f.c--; P(1, GLOW, 0, 0.42, 0, 0, 0, 0, 0, r * rr(1.5, 2.3), r * 1.9, 0, 0, 1, 0.2 * q, 1.6, 0.68, 0.2, 0); if (p > 6 && rnd() < 0.55) P(1, STREAK, 0, rr(0.7, 1.6), 0, 0, r * rr(0.2, 2.6), r * rr(-0.6, 1.9), 0.5, r * 0.035, 0, 0, 0, 0, 0.8, 1.5, 0.55, 0.12, 0.05); }
    }
  }

  // ---------------------------------------------------------------- the camera and the light on the eyes
  let shk = 0;
  const seenBy = function (x, y, r) { const v = view, X = (x + 0.5) * z + ox, Y = (y + 0.5) * z + oy, m = r * z + 60; return !!v && X > -m && Y > -m && X < v.cw + m && Y < v.ch + m; };
  function shake(x, y, r, a) { if (Z.wackeln && seenBy(x, y, r)) shk = Math.min(1, Math.max(shk, a * within(r * z / 60, 0.15, 1))); }
  function flash(x, y, r, a) { if (now - flashT < 1200 || !seenBy(x, y, r)) return; flashT = now; F.fl = a * (CALM ? 0.35 : 1) * Z.fxStaerke; }

  // ---------------------------------------------------------------- blasts. r: how far the fire reaches, in fields
  // how many of the parts: fewer where it is small on the screen, and by the setting
  const lod = function (r, min) { const p = Math.max(r * z, min || 0); qn = (p < 7 ? 0.35 : p < 16 ? 0.55 : p < 40 ? 0.8 : 1) * (0.35 + 0.65 * Z.fxStaerke); return p; };
  const cnt = function (n) { const v = n * qn, f = Math.floor(v); return f + (rnd() < v - f ? 1 : 0); };
  // a small one: a shell, one bomb of many. w: seconds until it happens
  function small(x, y, r, w, o) {
    o = o || 0; const min = o.min === undefined ? 4 : o.min, p = lod(r, min), sea = o.sea === undefined ? !dry(x, y) : o.sea, al = o.al || 1; at(x, y, r, min); w = w || 0;
    P(3, GLOW, w, 0.13, 0, 0, 0, 0, 0, r * 2.6, r * 3, 0, 0, 0, 1.5 * al, 1.6, 1.25, 0.8, 1); P(3, GLOW, w, 0.5, 0, 0, 0, 0, 0, r * 2.3, r * 1.6, 0, 0, 0, 0.42 * al, 1.6, 0.55, 0.14, 0);
    const far = p < 70, ax = rnd() * TAU, cx = Math.cos(ax), cy = Math.sin(ax);   // (seen small: a few torn flames thrown to one side, never one ball)
    if (!far) P(1, MASS, w, 1.15, 0, 0, 0, 0, 0, r * 0.35, r * 1.15, rnd() * TAU, 0.3, 1.4, al, 0.13, 0.11, 0.1, 0.4);
    else for (let i = 0; i < 5; i++) { const q = rr(-0.9, 1.1), o = rr(-0.45, 0.45); P(1, MASS, w + rr(0, 0.12), rr(0.3, 0.75), (cx * q - cy * o) * r, (cy * q + cx * o) * r, cx * q * r, cy * q * r, 3, r * rr(0.2, 0.55), r * rr(0.25, 0.6), rnd() * TAU, rr(-1, 1), rr(1, 1.6), al, 0.12, 0.1, 0.09, 0.4); }
    if (!far) for (let i = cnt(3) + 1; i > 0; i--) { const a = rnd() * TAU, v = r * rr(0.6, 2.6); P(1, PUFF, w, rr(0.35, 0.75), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 5, r * 0.22, r * rr(0.42, 0.7), rnd() * TAU, rr(-1.5, 1.5), rr(1.05, 1.45), al, 0.12, 0.1, 0.09, 0.4); }
    if (sea) { P(0, FOAM, w, 1.8, 0, 0, 0, 0, 0, r * 0.4, r * 1.9, 0, 0, 1, 0.75 * al, 0.86, 0.94, 0.97, 0); P(1, CROWN, w, 0.95, 0, 0, 0, 0, 0, r * 1.7, r * 1.9, 0, 0, 0, 0.9 * al, 0.86, 0.93, 0.97, 0); }
    else {
      if (p > 20) P(0, CROWN, w, 0.6, 0, 0, 0, 0, 0, r * 1.5, r * 1.8, 0, 0, 0, 0.6 * al, 0.27, 0.2, 0.13, 0);
      for (let i = cnt(5); i > 0; i--) { const a = rnd() * TAU, v = r * rr(1.2, 3); P(0, PUFF, w, rr(1.2, 2.4), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 3.4, r * 0.25, r * rr(0.7, 1.25), rnd() * TAU, rr(-0.6, 0.6), -1, 0.5 * al, 0.5, 0.41, 0.3, 0.8); }
      if (!o.noscar) { P(0, STAIN, w, 2, 0, 0, 0, 0, 0, r * 0.8, r * 1.05, 0, 0, 1.1, 0.4 * al, 0.05, 0.04, 0.03, 0); scar(x, y, r * (o.hole || 1.5), 75, 0.9 * al); }
    }
    for (let i = Math.floor(rr(0, 4.99)), L = rr(1.4, 5), c = rr(0.17, 0.4); i > 0; i--) { const e = rr(0.45, 0.8) + 0.17 * i, d = 0.34 * i * rr(0.6, 1.4); P(1, i % 2 ? MASS : PUFF, w + rr(0.1, 0.3) + 0.12 * i, L * rr(0.6, 1), d * r + rr(-0.25, 0.25) * r, d * 0.62 * r + rr(-0.25, 0.25) * r, r * 0.12 * i, r * 0.08 * i, 0.5, r * 0.3 * e, r * e, rnd() * TAU, rr(-0.3, 0.3), 0.05, rr(0.35, 0.62) * al * (1 - 0.1 * i), c * (1 + 0.14 * i), c * (1 + 0.13 * i) * 0.97, c * (1 + 0.13 * i) * 0.94, rr(0.8, 2)); }   // (never twice the same: some bombs leave next to no smoke)
    for (let i = cnt(2) + 1; i > 0; i--) { const a = rnd() * TAU, g = rr(0.1, 0.24); P(1, PUFF, w + rr(0.05, 0.25), rr(1.6, 3.6), 0, 0, Math.cos(a) * r * rr(0.2, 1.1), Math.sin(a) * r * rr(0.2, 0.9), 1.4, r * 0.35, r * rr(0.8, 1.35), rnd() * TAU, rr(-0.5, 0.5), 0, 0.5 * al, g, g * 0.95, g * 0.92, 1.3); }
    if (p > 5) for (let i = cnt(far ? 5 : 7); i > 0; i--) { const a = far ? ax + rr(-0.9, 0.9) : rnd() * TAU, v = r * rr(4, 11); P(3, STREAK, w, rr(0.25, 0.7), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 3.5, r * rr(0.02, 0.04), 0, 0, 0, 0, al, 1.6, 0.7, 0.18, 0.09); }
  }
  // pieces thrown up and lying about after it, of what `at` says
  function pieces(r, w, al, n, far) {
    for (let i = cnt(n); i > 0; i--) {
      const a = rnd() * TAU, fl = rr(0.6, 1.3), v = r * rr(0.7, 2.3) * far / fl, s = r * rr(0.02, 0.055), as = rr(0.35, 0.9), ro = rnd() * TAU, rv = rr(-9, 9), h = r * rr(0.5, 1.3), life = fl + rr(3, 8), c = rr(0.12, 0.34), hot = rnd() < 0.35 ? rr(0.5, 0.85) : 0;
      P(1, CHSHADOW, w, life, 0, 0, Math.cos(a) * v, Math.sin(a) * v, fl, s, as, ro, rv, 0, 0.5, 0, 0, 0, h); P(1, CHUNK, w, life, 0, 0, Math.cos(a) * v, Math.sin(a) * v, fl, s, as, ro, rv, hot, 1, c, c * 0.92, c * 0.85, h);
      if (hot && rnd() < 0.6) for (let j = 0; j < 5; j++) { const q = (j + 1) / 6; P(1, PUFF, w + fl * q, rr(0.9, 1.8), Math.cos(a) * v * fl * q, Math.sin(a) * v * fl * q, 0, 0, 0, s * 1.2, s * 4.5, rnd() * TAU, 0, 0.7 * (1 - q), 0.5, 0.16, 0.15, 0.15, 0.6); }   // a burning piece draws smoke behind it
    }
  }
  // a rocket or heavy bomb: flash, ball of fire, sparks, ring, a crown of earth, dust along the ground, black smoke, pieces
  function boom(x, y, r, o) {
    o = o || 0; const min = o.min || 7, p = lod(r, min), sea = !dry(x, y), al = o.al || 1, w = o.w || 0; at(x, y, r, min);
    P(3, GLOW, w, 0.2, 0, 0, 0, 0, 0, r * 2.5, r * 3.1, 0, 0, 0, 1.7 * al, 1.6, 1.4, 1.05, 1); P(3, GLOW, w, 1.5, 0, 0, 0, 0, 0, r * 3.6, r * 2.6, 0, 0, 0, 0.62 * al, 1.6, 0.56, 0.13, 0);
    P(3, SHOCK, w, 0.55, 0, 0, 0, 0, 0, r * 3.1, r * 3.1, 0, 0, 0, 0.7 * al, 1, 1, 1, 0);
    P(0, STAIN, w + 0.1, 4.6, r * 0.55, r * 0.5, r * 0.1, r * 0.08, 0, r * 0.8, r * 1.7, 0, 0, 0.7, 0.42 * al, 0.03, 0.03, 0.07, 1.5);   // the shadow of its smoke
    if (sea) {
      P(0, FOAM, w, 3.4, 0, 0, 0, 0, 0, r * 0.5, r * 2.3, 0, 0, 1, 0.85 * al, 0.86, 0.94, 0.97, 0); P(0, FOAM, w, 2.8, 0, 0, 0, 0, 0, r * 0.4, r * 1.3, 0, 0, 0, 0.9 * al, 0.9, 0.96, 0.98, 0); if (!o.dry) P(1, CROWN, w, 1.3, 0, 0, 0, 0, 0, r * 2.1, r * 2.5, 0, 0, 0, 0.95 * al, 0.84, 0.92, 0.97, 0);
      for (let i = o.dry ? 0 : cnt(12); i > 0; i--) { const a = rnd() * TAU, v = r * rr(1.5, 4); P(1, PUFF, w, rr(0.8, 1.7), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 3.2, r * 0.2, r * rr(0.5, 0.95), rnd() * TAU, rr(-0.6, 0.6), -1, 0.6 * al, 0.82, 0.9, 0.95, 0.4); }
    } else {
      P(0, SHOCK, w, 1.5, 0, 0, 0, 0, 0, r * 3, r * 3, 0, 0, 1.2, 0.62 * al, 0.56, 0.45, 0.32, 0); P(0, STAIN, w, 2.6, 0, 0, 0, 0, 0, r * 0.95, r * 1.15, 0, 0, 1.3, 0.5 * al, 0.045, 0.038, 0.032, 0);
      P(0, CROWN, w, 1.05, 0, 0, 0, 0, 0, r * 2.1, r * 2.4, 0, 0, 0, 0.95 * al, 0.24, 0.175, 0.115, 0); P(1, CROWN, w + 0.04, 0.8, 0, 0, 0, 0, 0, r * 1.5, r * 1.8, 0, 0, 0, 0.8 * al, 0.33, 0.25, 0.17, 0);
      for (let i = cnt(20); i > 0; i--) { const a = rnd() * TAU, v = r * rr(3, 6.5); P(0, PUFF, w + rr(0, 0.12), rr(1.6, 3.4), Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, Math.cos(a) * v, Math.sin(a) * v, 3.1, r * 0.2, r * rr(0.75, 1.35), rnd() * TAU, rr(-0.6, 0.6), -1, 0.46 * al, rr(0.46, 0.56), 0.42, 0.31, 0.7); }
      if (!o.noscar) { scar(x, y, r * (o.hole || 1.9), 260, al); P(0, EMBER, w + 0.6, 16, 0, 0, 0, 0, 0, r * 0.75, r * 0.85, 0, 0, 0, 0.85 * al, 1, 1, 1, 0); };
    }
    // the ball of fire: one mass that turns into smoke, billows pushed out at its rim
    P(1, MASS, w, 2.6, 0, 0, 0, 0, 0, r * 0.35, r * 1.5, rnd() * TAU, 0.1, 1.55, al, 0.14, 0.12, 0.11, 0.3);
    for (let i = cnt(20) + 2; i > 0; i--) { const a = rnd() * TAU, v = r * rr(0.6, 4.6), c = rr(0.09, 0.17); P(1, PUFF, w + rr(0, 0.07), rr(0.8, 1.7), Math.cos(a) * r * 0.1, Math.sin(a) * r * 0.1, Math.cos(a) * v, Math.sin(a) * v, 5, r * 0.22, r * rr(0.36, 0.78), rnd() * TAU, rr(-1, 1), rr(0.95, 1.5), al, c, c * 0.88, c * 0.8, 0.35); }
    for (let i = cnt(4); i > 0; i--) P(1, PUFF, w + rr(0.02, 0.1), rr(0.6, 0.95), rr(-0.2, 0.2) * r, rr(-0.2, 0.2) * r, 0, 0, 0, r * 0.35, r * rr(0.7, 0.95), rnd() * TAU, rr(-1, 1), 1.7, al, 0.15, 0.12, 0.1, 0.2);
    // smoke that rises out of it and drifts off with the wind
    P(1, MASS, w + 0.7, 5.6, 0, 0, r * 0.12, r * 0.1, 0.5, r * 0.8, r * 1.9, rnd() * TAU, 0.06, 0.35, 0.72 * al, 0.15, 0.14, 0.135, 1.2);
    for (let i = cnt(12) + 2; i > 0; i--) { const a = rnd() * TAU, d = r * 0.6 * rnd(), c = rr(0.08, 0.27); P(1, PUFF, w + rr(0.3, 1.5), rr(2.6, 5), Math.cos(a) * d, Math.sin(a) * d, r * (Math.cos(a) * 0.75 + 0.12), r * (Math.sin(a) * 0.75 + 0.1), 0.8, r * 0.38, r * rr(0.7, 1.6), rnd() * TAU, rr(-0.4, 0.4), rr(0.2, 0.55), 0.66 * al, c, c * 0.95, c * 0.92, 1.5); }
    // sparks and pieces
    for (let i = cnt(30); i > 0; i--) { const a = rnd() * TAU, v = r * rr(4, 15); P(3, STREAK, w, rr(0.35, 1.15), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 3.2, r * rr(0.012, 0.03), 0, 0, 0, 0, al, 1.7, 0.75, 0.2, 0.085); }
    if (p > 14 && !sea) pieces(r, w, al, 15, 1);
    if (!sea && o.burn !== 0) fire(x, y, r * 0.3, o.burn || 7, w + 0.8, 1);
    shake(x, y, r * 2, o.shake || 0.42);
  }
  // a bunker buster: a hole punched in, nothing for a moment, then the ground heaves up from below: earth, hardly any fire
  function bunker(x, y, r, al) {
    small(x, y, r * 0.35, 0, { al: al, noscar: true }); at(x, y, r, 7); lod(r, 7); const w = 0.42;
    P(0, EMBER, 0.12, 0.8, 0, 0, 0, 0, 0, r * 0.4, r * 0.75, 0, 0, 0, 0.9 * al, 1, 1, 1, 0); P(3, GLOW, w, 0.3, 0, 0, 0, 0, 0, r * 1.6, r * 1.9, 0, 0, 0, 1.3 * al, 1.6, 1, 0.5, 1); P(3, SHOCK, w, 0.6, 0, 0, 0, 0, 0, r * 3, r * 3, 0, 0, 0, 0.6 * al, 1, 1, 1, 0); P(0, SHOCK, w, 2.2, 0, 0, 0, 0, 0, r * 3.3, r * 3.3, 0, 0, 1.6, 0.75 * al, 0.52, 0.42, 0.3, 0);
    for (let j = 0; j < 3; j++) P(1, CROWN, w + j * 0.13, 1.7, 0, 0, 0, 0, 0, r * (2.3 - 0.5 * j), r * (2.7 - 0.5 * j), 0, 0, 0, al, 0.25 + 0.05 * j, 0.18 + 0.04 * j, 0.115 + 0.03 * j, 0);
    P(1, MASS, w, 4.2, 0, 0, 0, 0, 0, r * 0.4, r * 1.75, rnd() * TAU, 0.08, -1, 0.95 * al, 0.42, 0.33, 0.235, 0.5); for (let i = cnt(8); i > 0; i--) { const a = rnd() * TAU, v = r * rr(0.2, 1.4); P(1, PUFF, w + 0.05, rr(0.7, 1.3), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 4, r * 0.15, r * rr(0.25, 0.45), rnd() * TAU, 0, 1.3, al, 0.15, 0.12, 0.1, 0.2); }
    for (let i = cnt(26); i > 0; i--) { const a = rnd() * TAU, v = r * rr(2, 6); P(0, PUFF, w + rr(0, 0.3), rr(2.6, 5), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 2.4, r * 0.2, r * rr(0.7, 1.3), rnd() * TAU, rr(-0.5, 0.5), -1, 0.55 * al, 0.5, 0.41, 0.3, 0.6); }
    pieces(r, w, al, 22, 1.7); scar(x, y, r * 2.4, 300, al, 0, w + 0.15); fire(x, y, r * 0.2, 10, w + 1.4, 1.5); shake(x, y, r * 2, 0.6);
  }
  // a thermobaric bomb: a pale cloud of fuel spreads, then all of it burns at once; the air rushes back in
  function thermo(x, y, r, al) {
    at(x, y, r, 8); lod(r, 8); const w = 0.45; P(3, GLOW, 0, 0.15, 0, 0, 0, 0, 0, r * 0.8, r * 0.8, 0, 0, 0, 1, 1.6, 1.2, 0.7, 1);
    for (let i = cnt(18) + 3; i > 0; i--) { const a = rnd() * TAU, v = r * rr(1.5, 6.5); P(1, PUFF, 0, 0.6, 0, 0, Math.cos(a) * v, Math.sin(a) * v, 5, r * 0.2, r * rr(0.45, 0.7), rnd() * TAU, 0, -1, 0.5 * al, 0.86, 0.84, 0.78, 0.1); }
    P(3, GLOW, w, 0.35, 0, 0, 0, 0, 0, r * 3.4, r * 4, 0, 0, 0, 1.7 * al, 1.6, 1.15, 0.6, 1); P(3, GLOW, w, 2.6, 0, 0, 0, 0, 0, r * 3.8, r * 2.8, 0, 0, 1, 0.8 * al, 1.6, 0.58, 0.14, 0); P(3, SHOCK, w, 0.8, 0, 0, 0, 0, 0, r * 3.7, r * 3.7, 0, 0, 0, al, 1, 1, 1, 0); P(0, SHOCK, w + 0.05, 2, 0, 0, 0, 0, 0, r * 3.4, r * 3.4, 0, 0, 1.5, 0.75 * al, 0.55, 0.44, 0.31, 0);
    P(1, MASS, w, 2.1, 0, 0, 0, 0, 0, r * 1.2, r * 1.8, rnd() * TAU, 0.15, 1.75, al, 0.12, 0.1, 0.09, 0.15); for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd() * 0.7, d = r * rr(0.45, 1); P(1, MASS, w + rr(0.02, 0.25), rr(2, 3.6), Math.cos(a) * d, Math.sin(a) * d, Math.cos(a) * r * 0.4 + r * 0.1, Math.sin(a) * r * 0.4 + r * 0.08, 1.2, r * 0.5, r * rr(0.8, 1.35), rnd() * TAU, rr(-0.2, 0.2), rr(1.2, 1.7), al, 0.12, 0.1, 0.09, 0.2); }   // (lobes that go dark one after the other, not one ball)
    for (let i = cnt(24) + 3; i > 0; i--) { const a = rnd() * TAU, d = r * 1.15 * Math.sqrt(rnd()); P(1, PUFF, w + rr(0, 0.25), rr(1.1, 2.4), Math.cos(a) * d, Math.sin(a) * d, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 2, r * 0.3, r * rr(0.45, 0.8), rnd() * TAU, rr(-0.8, 0.8), rr(1.1, 1.6), al, 0.12, 0.1, 0.09, 0.2); }
    for (let i = cnt(26); i > 0; i--) { const a = rnd() * TAU, d = r * rr(1.6, 2.9); P(0, PUFF, w + rr(0.7, 1.2), rr(1.2, 2.2), Math.cos(a) * d, Math.sin(a) * d, -Math.cos(a) * r * 1.5, -Math.sin(a) * r * 1.5, 0.6, r * 0.25, r * 0.7, rnd() * TAU, 0, -1, 0.42 * al, 0.52, 0.42, 0.31, 0); }
    P(1, MASS, w + 1.5, 7, 0, 0, 0, 0, 0, r * 0.9, r * 2.2, rnd() * TAU, 0.05, 0.4, 0.8 * al, 0.1, 0.095, 0.09, 1.3); P(0, EMBER, w + 0.6, 20, 0, 0, 0, 0, 0, r * 1.5, r * 1.6, 0, 0, 0, al, 1, 1, 1, 0);
    scar(x, y, r * 2.4, 240, al, 2, w + 0.2); for (let i = 0; i < 7; i++) { const a = rnd() * TAU, d = r * rr(0.2, 1.4); fire(x + Math.cos(a) * d, y + Math.sin(a) * d, r * rr(0.12, 0.22), rr(9, 18), w + rr(0.8, 1.6), 1); } shake(x, y, r * 2, 0.6);
  }
  // a torpedo: it goes off under the keel. A white column of water stands up and falls back, hardly any fire
  function torpedo(x, y, r, al) {
    at(x, y, r, 6); lod(r, 6); P(3, GLOW, 0, 0.35, 0, 0, 0, 0, 0, r * 1.8, r * 2.4, 0, 0, 0, 1.1 * al, 0.7, 1.25, 1.4, 1); P(0, FOAM, 0, 5, 0, 0, 0, 0, 0, r * 0.4, r * 2.6, 0, 0, 1, 0.55 * al, 0.88, 0.95, 0.98, 0); P(0, FOAM, 0.4, 6.5, 0, 0, 0, 0, 0, r * 0.9, r * 2.3, 0, 0, 0, 0.75 * al, 0.9, 0.96, 0.98, 0);
    P(1, CROWN, 0, 1.7, 0, 0, 0, 0, 0, r * 1.9, r * 2.3, 0, 0, 0, al, 0.84, 0.92, 0.97, 0); P(1, MASS, 0.03, 1.9, 0, 0, 0, 0, 0, r * 0.3, r * 1.25, rnd() * TAU, 0.2, -1, al, 0.95, 0.98, 1, 0.2); for (let i = cnt(18); i > 0; i--) { const a = rnd() * TAU, v = r * rr(0.6, 3.6); P(1, PUFF, rr(0, 0.35), rr(1, 2.2), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 2.6, r * 0.2, r * rr(0.4, 0.8), rnd() * TAU, rr(-0.5, 0.5), -1, 0.8 * al, 0.9, 0.95, 0.98, 0.4); }
    for (let i = 0; i < 5; i++) { const a = rnd() * TAU, v = r * rr(0.5, 1.6); P(1, PUFF, 0.08, rr(0.6, 1), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 4, r * 0.12, r * 0.35, rnd() * TAU, 0, 1.1, al, 0.14, 0.13, 0.13, 0.2); } fire(x, y, r * 0.2, 7, 2, 1.2, 2); shake(x, y, r * 2, 0.35);
  }
  // a laser: a thin steady ray, and where it lands the metal sprays
  function laser(x, y, X, Y, al) {
    const dx = X - x, dy = Y - y, s = game.S || 1; at(X, Y, s, 0); P(3, STREAK, 0, 1, 0, 0, dx * 0.004, dy * 0.004, 0, s * 0.09, s * 0.05, 0, 0, 0, 1.5 * al, 1.7, 0.42, 0.28, 250); at(x, y, s, 0); P(3, STREAK, 0, 1, 0, 0, -dx * 0.004, -dy * 0.004, 0, s * 0.07, s * 0.04, 0, 0, 0, 1.2 * al, 1.7, 0.42, 0.28, 250); P(3, GLOW, 0, 0.9, 0, 0, 0, 0, 0, s * 0.7, s * 0.5, 0, 0, 1, 0.9 * al, 1.6, 0.4, 0.25, 1);
    at(X, Y, s, 4); P(3, GLOW, 0, 1, 0, 0, 0, 0, 0, s * 0.9, s * 1.6, 0, 0, 1, 1.1 * al, 1.6, 0.8, 0.5, 1); for (let i = 0; i < 34; i++) { const a = rnd() * TAU, v = s * rr(2, 9); P(3, STREAK, rnd() * 0.85, rr(0.2, 0.5), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 2, s * 0.03, 0, 0, 0, 0, al, 1.7, 0.95, 0.5, 0.06); }
  }
  // an atom bomb (R: how far it destroys, fields)
  function nuke(x, y, R0, big, mini) {
    const min = mini ? 12 : big ? 34 : 24, p = lod(R0, min), T = mini ? 6 : big ? 17 : 12.5, cap = R0 * (mini ? 0.55 : 0.68), sea = !dry(x, y), dr = sea ? 0.78 : 0.56, dg = sea ? 0.86 : 0.46, db = sea ? 0.92 : 0.35, n = mini ? 0.35 : 1; at(x, y, R0, min);
    P(3, GLOW, 0, mini ? 0.3 : 0.4, 0, 0, 0, 0, 0, R0 * 1.7, R0 * 2.3, 0, 0, 0, 1.2, 1.6, 1.3, 0.95, 1); P(3, GLOW, 0, mini ? 1.6 : 4.2, 0, 0, 0, 0, 0, R0 * 2.9, R0 * 1.9, 0, 0, 0, big ? 0.42 : 0.5, 1.6, 0.58, 0.17, 0); if (!mini) P(3, GLOW, 1, T * 0.62, 0, 0, 0, 0, 0, cap * 1.9, cap * 1.5, 0, 0, 1, 0.34, 1.6, 0.42, 0.08, 0);   // (then the cloud glows from inside)
    // the pressure wave: a thin bright rim, the dust it lifts running behind it
    P(3, SHOCK, 0.08, mini ? 1 : big ? 2.6 : 2, 0, 0, 0, 0, 0, R0 * 1.8, R0 * 1.8, 0, 0, 0, 1, 1, 1, 1, 0); P(0, SHOCK, 0.1, mini ? 1.8 : big ? 5 : 4, 0, 0, 0, 0, 0, R0 * 1.75, R0 * 1.75, 0, 0, 0.5, 0.75, dr, dg, db, 0);
    P(0, WALL, 0.12, mini ? 2.6 : big ? 9 : 7, 0, 0, 0, 0, 0, R0 * 1.7, R0 * 1.75, 0, 0, sea ? 0.4 : 1, 0.96, dr, dg, db, 0);
    if (sea) P(0, FOAM, 0.2, T * 0.7, 0, 0, 0, 0, 0, R0 * 0.3, R0 * 1.3, 0, 0, 1, 0.8, 0.88, 0.95, 0.98, 0);
    else { P(0, STAIN, 0.3, T + 12, 0, 0, 0, 0, 0, R0 * 0.95, R0 * 1.05, 0, 0, 1.1, 0.7, 0.05, 0.04, 0.032, 0); P(0, EMBER, 0.4, T + 7, 0, 0, 0, 0, 0, R0 * 0.72, R0 * 0.78, 0, 0, 0, 1, 1, 1, 1, 0); if (!fcur || !G.Krater) scar(x, y, R0 * 1.12, 0, 1, 1); }
    for (let i = cnt(30 * n); i > 0; i--) { const a = rnd() * TAU, v = R0 * rr(0.3, 1.2); P(0, PUFF, 0.4 + rnd() * 0.8, rr(0.6, 1) * T * 0.8, Math.cos(a) * R0 * 0.12, Math.sin(a) * R0 * 0.12, Math.cos(a) * v, Math.sin(a) * v, 1.25, R0 * 0.16, R0 * rr(0.36, 0.6), rnd() * TAU, rr(-0.2, 0.2), -1, 0.34, dr * rr(0.85, 1.1), dg, db, 0.15); }
    // the great shadow of the cloud: the higher it rises, the farther it falls to the lower right
    P(0, STAIN, 0.5, T - 0.5, R0 * 0.1, R0 * 0.09, R0 * 0.075, R0 * 0.062, 0.12, cap * 0.5, cap * 1.28, 0, 0, 0.35, 0.62, 0.02, 0.02, 0.055, 0);
    P(2, CLOUD, 0, T, 0, 0, 0, 0, 0, cap * 0.34, cap * 1.22, 0, 0, 1.2, 1, sea ? 0.74 : 0.56, sea ? 0.74 : 0.49, sea ? 0.76 : 0.43, big ? 0.24 : 0.3);
    for (let i = cnt(34 * n); i > 0; i--) { const a = rnd() * TAU, v = R0 * rr(0.6, 2.6); P(3, STREAK, rr(0, 0.15), rr(0.8, 2.2), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 1.5, R0 * rr(0.004, 0.009), 0, 0, 0, 0, 1, 1.7, 0.7, 0.18, 0.12); }
    if (!mini) {   // a second front of pressure, a thin ring of mist over the cloud, the second storey of a hydrogen bomb, ash coming down
      P(3, SHOCK, 0.85, big ? 3.2 : 2.5, 0, 0, 0, 0, 0, R0 * 1.45, R0 * 1.45, 0, 0, 0, 0.6, 1, 1, 1, 0); P(0, WALL, 0.95, big ? 11 : 8.5, 0, 0, 0, 0, 0, R0 * 1.05, R0 * 1.15, 0, 0, sea ? 0.3 : 0.9, 0.92, dr * 0.8, dg * 0.8, db * 0.8, 0);
      if (big) P(2, CLOUD, 2.6, T - 3.2, 0, 0, 0, 0, 0, cap * 0.2, cap * 0.62, 0, 0, 0.7, 0.97, 0.78, 0.71, 0.64, 0.24);
      P(3, ASH, T * 0.4, 16, 0, 0, 0, 0, 0, R0 * 1.1, R0 * 1.3, 0, 0, 0, 0.85, 1, 1, 1, 0);
      for (let j = 0; j < 7; j++) later(1500 + j * 700, function () { at(x, y, R0, min); for (let i = cnt(7); i > 0; i--) { const a = rnd() * TAU, d = R0 * rr(0.3, 0.85), v = R0 * rr(0.08, 0.34), b = a + rr(-0.5, 0.5); P(3, STREAK, rnd() * 0.7, rr(0.7, 1.8), Math.cos(a) * d, Math.sin(a) * d, Math.cos(b) * v, Math.sin(b) * v, 0.8, R0 * rr(0.0015, 0.0035), 0, 0, 0, 0, rr(0.5, 1), 1.7, 0.62, 0.16, 0.09); } });   // sparks torn off the fires, outwards
    }
    for (let i = 0; i < (mini ? 1 : 4); i++) { const c = rr(0.24, 0.36), a = rnd() * TAU; later(T * (0.5 + 0.12 * i) * 1000, function () { at(x, y, R0, min); P(2, MASS, 0, T * rr(1, 1.5), Math.cos(a) * cap * 0.35 + cap * 0.35, Math.sin(a) * cap * 0.35 + cap * 0.32, 0, 0, 0, cap * 0.5, cap * rr(0.72, 1.15), rnd() * TAU, 0.03, 0.16, 0.9, c, c * 0.96, c * 0.92, 0.16); }); }   // (made when they are due: the fires would have pushed them out by then)
    // what stays: a wide veil of smoke, and the ground burning in many places
    later(T * 480, function () { at(x, y, R0, min); for (let i = cnt(26 * n); i > 0; i--) { const a = rnd() * TAU, d = R0 * 0.62 * Math.sqrt(rnd()), c = rr(0.16, 0.34); P(1, PUFF, T * rr(0, 0.35), rr(7, 13), Math.cos(a) * d, Math.sin(a) * d, 0, 0, 0, R0 * 0.14, R0 * rr(0.3, 0.55), rnd() * TAU, rr(-0.12, 0.12), 0.12, 0.42, c, c * 0.95, c * 0.9, 0.16); } });
    if (!sea) for (let i = Math.round((big ? 30 : 22) * n); i > 0; i--) { const a = rnd() * TAU, d = R0 * rr(0.2, 0.92); fire(x + Math.cos(a) * d, y + Math.sin(a) * d, R0 * rr(0.014, 0.034), rr(14, 40), T * rr(0.15, 0.5), 0.8, 1.6); }
    shake(x, y, R0 * 2, mini ? 0.45 : 1); if (!mini) { later(900, function () { shake(x, y, R0 * 2, 0.5); }); flash(x, y, R0 * 2, big ? 0.42 : 0.4); }
  }
  // cluster bombs: many small ones over the whole field; a carpet: a row along the flight
  function cluster(x, y, r, al) { const n = Math.round(26 * (0.5 + 0.5 * Z.fxStaerke)); for (let i = 0; i < n; i++) { const a = i * 2.39996 + rnd() * 0.5, d = r * 0.92 * Math.sqrt((i + 0.5) / n), k = (i * 7) % n; small(x + Math.cos(a) * d + rr(-0.07, 0.07) * r, y + Math.sin(a) * d + rr(-0.07, 0.07) * r, r * (rnd() < 0.2 ? rr(0.25, 0.32) : rr(0.1, 0.2)), 0.02 + k * 0.045 + rnd() * 0.05, { al: al, min: 2.5, hole: rr(0.8, 1.25) }); } at(x, y, r, 7); P(3, GLOW, 0, 1.4, 0, 0, 0, 0, 0, r * 1.7, r * 1.7, 0, 0, 1, 0.5, 1.6, 0.6, 0.16, 0);  shake(x, y, r * 2, 0.32); }
  function carpet(x, y, r, o, al) { const c = Math.cos(o.h), s = Math.sin(o.h), n = o.n || 7; for (let i = 0; i < n; i++) { const l = (i - (n - 1) / 2) * r * 0.27, sdw = (i % 2 ? 1 : -1) * r * 0.05, X = x + c * l - s * sdw, Y = y + s * l + c * sdw; const q = r * 0.34; later((i * 0.13 + (o.lag || 0)) * 1000, one, X, Y, q, al); } }
  const one = function (x, y, r, al) { boom(x, y, r, { al: al, burn: 5, min: 5, shake: 0.3 }); };
  // in the sky: no earth, no ring on the ground. big: a warhead of an atom bomb
  function air(x, y, r, big, al) {
    const p = lod(r, 5); al = al || 1; at(x, y, r, 5);
    P(3, GLOW, 0, 0.2, 0, 0, 0, 0, 0, r * 3, r * 3.6, 0, 0, 0, 1.9 * al, 1.6, 1.4, 1.1, 1); P(3, GLOW, 0, 0.8, 0, 0, 0, 0, 0, r * 2.6, r * 1.6, 0, 0, 0, 0.5 * al, 1.6, 0.6, 0.16, 0); P(3, SHOCK, 0, 0.45, 0, 0, 0, 0, 0, r * 2.6, r * 2.6, 0, 0, 0, 0.55 * al, 1, 1, 1, 0);
    for (let i = cnt(big ? 12 : 8) + 1; i > 0; i--) { const a = rnd() * TAU, v = r * rr(1, 4); P(1, PUFF, 0, rr(0.6, 1.4), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 5, r * 0.2, r * rr(0.4, 0.75), rnd() * TAU, rr(-1, 1), rr(1, 1.5), al, 0.13, 0.12, 0.12, 0.5); }
    for (let i = cnt(big ? 9 : 5) + 1; i > 0; i--) { const a = rnd() * TAU, c = rr(0.12, 0.3); P(1, PUFF, rr(0.1, 0.3), rr(1.6, 3.4), 0, 0, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, 1.4, r * 0.35, r * rr(0.8, 1.4), rnd() * TAU, rr(-0.5, 0.5), 0.25, 0.55 * al, c, c, c, 1.6); }
    if (p > 5) for (let i = cnt(big ? 9 : 6); i > 0; i--) {   // burning pieces that fall off with a tail of smoke
      const a = rnd() * TAU, v = r * rr(2, 5), l = rr(0.8, 1.6); P(3, STREAK, 0, l, 0, 0, Math.cos(a) * v, Math.sin(a) * v, 1.6, r * 0.05, 0, 0, 0, 0, al, 1.7, 0.7, 0.2, 0.1);
      for (let j = 1; j < 6; j++) { const q = l * j / 7, f = (1 - Math.exp(-1.6 * q)) / 1.6; P(1, PUFF, q, rr(0.8, 1.5), Math.cos(a) * v * f, Math.sin(a) * v * f, 0, 0, 0, r * 0.05, r * 0.24, rnd() * TAU, 0, 0.5 * (1 - j / 7), 0.45 * al, 0.2, 0.2, 0.2, 0.8); }
    }
    for (let i = cnt(big ? 26 : 16); i > 0; i--) { const a = rnd() * TAU, v = r * rr(5, 15); P(3, STREAK, 0, rr(0.25, 0.8), 0, 0, Math.cos(a) * v, Math.sin(a) * v, 3.4, r * rr(0.015, 0.035), 0, 0, 0, 0, al, 1.7, 0.85, 0.3, 0.08); }
  }
  // a ship goes down: the hit, the magazine, burning oil and foam where it lay. a: its heading, L: its length in fields
  function shipDown(x, y, a, L, al) {
    const c = Math.cos(a), s = Math.sin(a), r = L * 0.5; small(x + c * L * 0.2, y + s * L * 0.2, r * 0.26, 0, { sea: true, al: al, min: 5 });
    boom(x + c * r * 0.1, y + s * r * 0.1, r * 0.4, { w: 0.42, al: al, min: 6, shake: 0.5, dry: true }); for (const e of [[0.85, 0.1, 0.42], [-0.8, -0.3, 0.34], [0.7, 0.6, 0.28], [-0.7, 0.45, 0.22]]) { at(x - s * r * e[0] * 0.62 + c * r * e[1], y + c * r * e[0] * 0.62 + s * r * e[1], r * e[2], 4); P(0, FOAM, 0.42, 3.2, 0, 0, 0, 0, 0, r * 0.3, r * 1.5 * e[2], 0, 0, 0, 0.8 * al, 0.9, 0.96, 0.98, 0); P(1, CROWN, 0.42 + rr(0, 0.2), rr(0.9, 1.4), 0, 0, 0, 0, 0, r * 1.3 * e[2], r * 1.6 * e[2], 0, 0, 0, 0.85 * al, 0.84, 0.92, 0.97, 0); for (let i = cnt(7); i > 0; i--) { const q = a + Math.PI / 2 * (e[0] > 0 ? 1 : -1) + rr(-0.9, 0.9), v = r * rr(0.6, 3); P(1, PUFF, 0.42, rr(0.6, 1.5), 0, 0, Math.cos(q) * v, Math.sin(q) * v, 3, r * 0.1, r * rr(0.2, 0.5), rnd() * TAU, rr(-0.6, 0.6), -1, 0.5 * al, 0.84, 0.92, 0.96, 0.5); } }   // the water goes up beside the hull, not on it
    small(x - c * L * 0.28, y - s * L * 0.28, r * 0.26, 1.0, { sea: true, al: al, min: 4 }); small(x + c * L * 0.34, y + s * L * 0.34, r * 0.24, 1.5, { sea: true, al: al, min: 4 });
    at(x, y, r, 6); P(0, STAIN, 0.6, 16, 0, 0, r * 0.03, r * 0.02, 0, r * 0.4, r * 1.9, 0, 0, 0.9, 0.62 * al, 0.03, 0.03, 0.045, 0.2);
    for (let i = 0; i < 5; i++) { const q = rr(-0.45, 0.45) * L; P(0, FOAM, 0.4 + i * 0.5, rr(3, 5.5), c * q, s * q, 0, 0, 0, r * 0.25, r * rr(0.7, 1.2), 0, 0, 0, 0.75 * al, 0.88, 0.95, 0.98, 0); }
    for (let i = 0; i < 4; i++) { const q = (i / 3 - 0.5) * L * 0.8; fire(x + c * q, y + s * q, r * rr(0.14, 0.24), rr(7, 13), 0.7 + i * 0.2, 1, 2); }
  }
  // missiles at one target (src/04f_waffen.js): 1 a ship, 2 a bomb from above, 3 through the wall, 4 a big one
  function strike(w, x, y, r, a, al) {
    if (w === 1) { boom(x, y, r * 0.8, { al: al, min: 6 }); at(x, y, r, 6); const c = Math.cos(a), s = Math.sin(a); for (let i = cnt(14); i > 0; i--) { const v = r * rr(2, 6), q = rr(-0.35, 0.35); P(1, PUFF, 0.03, rr(0.4, 0.9), 0, 0, (c - s * q) * v, (s + c * q) * v, 4.5, r * 0.15, r * rr(0.3, 0.5), rnd() * TAU, 0, 1.4, al, 0.13, 0.11, 0.1, 0.3); } fire(x, y, r * 0.24, 6, 0.4, 1, 2); }
    else if (w === 3) { small(x, y, r * 0.55, 0, { al: al }); boom(x, y, r, { al: al, w: 0.3, burn: 12 }); } else boom(x, y, r * (w === 4 ? 1.1 : 0.9), { al: al, burn: w === 4 ? 14 : 7 });
  }

  // ---------------------------------------------------------------- smoke behind rockets, starts, guns
  const TX = function (px) { return (px - ox) / z - 0.5; }, TY = function (py) { return (py - oy) / z - 0.5; };
  let cur = null, fcur = null, dt = 0; const TR = new WeakMap();
  // cur at (px, py) on the screen: smoke along the way it has come since the last frame. w: its width in fields, hot: the engine burns
  function trail(px, py, w, hot, al) {
    if (!cur) return; const x = TX(px), y = TY(py); let m = TR.get(cur); if (!m) { TR.set(cur, m = { x: x, y: y, t: now, k: 0 }); return; }
    const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy), min = 1.3, W0 = Math.max(w, min / z), step = Math.max(W0 * 0.8, 1.5 / z); if (now - m.t > 900 || d > 260 * step) { m.x = x; m.y = y; m.t = now; return; } m.t = now;
    if (hot > 0 && m.g !== now) { m.g = now; at(x, y, w, min); P(3, GLOW, 0, 0.05, 0, 0, 0, 0, 0, w * 6 * hot, w * 6 * hot, 0, 0, 0, 0.5, 1.6, 0.7, 0.22, 1); P(3, GLOW, 0, 0.05, 0, 0, 0, 0, 0, w * 22 * hot, w * 22 * hot, 0, 0, 0, 0.26, 1.5, 0.6, 0.2, 0); }
    if (d < step || !(hot > 0)) { if (!(hot > 0)) { m.x = x; m.y = y; } return; }
    const n = Math.min(32, Math.floor(d / step)); 
    for (let i = 1; i <= n; i++) {
      const q = i / n, c = rr(0.62, 0.92); at(m.x + dx * q, m.y + dy * q, w, min); m.k++;
      P(1, PUFF, 0, rr(2.4, 4.6), rr(-0.3, 0.3) * w, rr(-0.3, 0.3) * w, rr(-0.35, 0.35) * w, rr(-0.35, 0.35) * w, 0.4, w * rr(1, 1.5), w * rr(4.2, 7.5), rnd() * TAU, rr(-0.5, 0.5), -1, 0.6 * (al || 1), c, c, c * 1.02, 0.9);
      if (m.k & 1) P(1, PUFF, 0, rr(0.16, 0.34), 0, 0, 0, 0, 0, w * 1.1, w * 1.7, rnd() * TAU, 0, 1.5 * hot, 0.9, 0.3, 0.25, 0.2, 0);
    }
    m.x = x; m.y = y;
  }
  const wide = function (ty) { return (ty === UT.HYDRO || ty === UT.MIRV ? 1.7 : ty === UT.ATOM ? 1.4 : ty === UT.SRBM ? 1.1 : ty === UT.CRUISE ? 0.6 : ty === UT.WARHEAD ? 0.5 : 0.65) * 0.12 * (game.S || 1); };
  // n parts a second for this frame
  const now2 = function (rate) { const v = rate * dt * (0.4 + 0.6 * Z.fxStaerke), f = Math.floor(v); return Math.min(8, f + (rnd() < v - f ? 1 : 0)); };
  function plume(px, py, zz, t, big, sea, ty, a) {
    if (px < -200 || py < -200 || px > view.cw + 200 || py > view.ch + 200) return;
    const r = within(zz * 1.1, 3.5, 60) * big / z, cold = ty === UT.ATOM || ty === UT.HYDRO || ty === UT.MIRV ? R.COLD : 0, h = t - cold, x = TX(px), y = TY(py), wt = sea ? 0.9 : 0.8; at(x, y, r, 3.2);
    if (cold && t < 1.1) for (let i = now2(26); i > 0; i--) { const q = rnd() * TAU, v = r * rr(0.5, 1.6); P(0, PUFF, 0, rr(1, 2), 0, 0, Math.cos(q) * v, Math.sin(q) * v, 1.6, r * 0.2, r * rr(0.5, 0.9), rnd() * TAU, rr(-0.5, 0.5), -1, 0.6, 0.92, 0.94, 0.96, 0.3); }   // steam that pushes it out
    if (h < 0) return; const burn = ty === UT.CRUISE ? 0.5 : cold ? 2.4 : 1.3;
    if (h < burn) {
      const f = 1 - 0.5 * h / burn; P(3, GLOW, 0, 0.06, 0, 0, 0, 0, 0, r * 1.5, r * 1.5, 0, 0, 0, 1.7 * f * rr(0.8, 1.15), 1.6, 1.05, 0.5, 1); P(3, GLOW, 0, 0.06, 0, 0, 0, 0, 0, r * 5.5, r * 5.5, 0, 0, 0, 0.42 * f * rr(0.85, 1.1), 1.6, 0.68, 0.22, 0);
      for (let i = now2(34); i > 0; i--) { const q = rnd() * TAU; P(1, PUFF, 0, rr(0.3, 0.6), 0, 0, Math.cos(q) * r * rr(0.5, 2.5), Math.sin(q) * r * rr(0.5, 2.5), 4, r * 0.22, r * rr(0.35, 0.6), rnd() * TAU, 0, 1.5 * f, 0.95, 0.78, 0.74, 0.69, 0.2); }
      for (let i = now2(46); i > 0; i--) {   // smoke rolling out over the ground, out of both vents of a shaft stronger: one mass, a few torn wisps round it
        let q = Math.floor(rnd() * 3) * 2.1 + x * 7.3 + y * 3.1 + rr(-0.55, 0.55) + rr(-0.5, 0.5); if (cold && rnd() < 0.62) q = (rnd() < 0.5 ? 0 : Math.PI) + rr(-0.3, 0.3); else if (ty === UT.CRUISE && a !== undefined) q = a + Math.PI + rr(-0.45, 0.45);
        const v = r * (0.4 + 3.1 * rnd() * rnd()) * (cold ? 1.25 : 1), c = rr(0.5, 0.92) * wt, lit = rnd() < 0.5 * f ? 1 : 0; const wd = rnd() < 0.72, m = ty === UT.CRUISE ? 0.62 : 1; P(0, wd ? MASS : PUFF, 0, rr(1.3, 4.8), 0, 0, Math.cos(q) * v * (wd ? 0.72 : 1), Math.sin(q) * v * (wd ? 0.72 : 1), 1.5, r * (wd ? 0.3 : 0.16), r * (wd ? rr(0.5, 1.35) : rr(0.4, 0.9)) * m, rnd() * TAU, rr(-0.4, 0.4), -1, wd ? 0.62 : 0.36, c * (1 + 0.25 * lit), c * (0.98 - 0.22 * lit), c * (0.95 - 0.45 * lit), rr(0.3, 1.1));
        if (rnd() < 0.3) P(1, PUFF, 0, rr(0.35, 0.8), 0, 0, Math.cos(q) * v * 0.8, Math.sin(q) * v * 0.8, 3, r * 0.2, r * rr(0.4, 0.8), rnd() * TAU, 0, 1.3 * f, 0.7, 0.8, 0.74, 0.66, 0.2);   // lit by the flame, near it
      }
      for (let i = now2(9); i > 0; i--) { const q = rnd() * TAU, v = r * rr(3, 8); P(3, STREAK, 0, rr(0.3, 0.7), 0, 0, Math.cos(q) * v, Math.sin(q) * v, 2.5, r * 0.02, 0, 0, 0, 0, 0.8, 1.6, 0.8, 0.3, 0.07); }
      if (h < 0.12) shake(x, y, r * 4, cold ? 0.3 : 0.16);
    } else if (h < burn + 1.4) for (let i = now2(10); i > 0; i--) { const c = rr(0.55, 0.85); P(1, PUFF, 0, rr(2.4, 4.5), rr(-0.4, 0.4) * r, rr(-0.4, 0.4) * r, 0, 0, 0, r * 0.4, r * rr(1, 1.7), rnd() * TAU, rr(-0.3, 0.3), -1, 0.45, c, c, c, 1); }
    if (sea && t < 0.2) { P(0, FOAM, 0, 2.6, 0, 0, 0, 0, 0, r * 0.5, r * 2.6, 0, 0, 1, 0.5, 0.9, 0.96, 0.98, 0); }
  }
  // a gun fires from (x, y) towards a; r: the length of its flame
  function gun(x, y, a, r, w, al) {
    const c = Math.cos(a), s = Math.sin(a); at(x, y, r, 3.5); al = al || 1; w = w || 0;
    P(3, MUZZLE, w, 0.13, 0, 0, 0, 0, 0, r * 0.7, r * 0.8, a, 0, 0, al, 1, 1, 1, 0); P(3, GLOW, w, 0.12, c * r * 0.3, s * r * 0.3, 0, 0, 0, r * 1.5, r * 1.7, 0, 0, 0, 0.95 * al, 1.6, 0.95, 0.4, 1);
    for (let i = r * z > 5 ? 3 : 1; i > 0; i--) { const v = r * rr(1.2, 3.4), q = rr(-0.18, 0.18), g = rr(0.5, 0.75); P(1, PUFF, w + 0.03, rr(0.7, 1.6), c * r * 0.4, s * r * 0.4, (c - s * q) * v, (s + c * q) * v, 3.2, r * 0.2, r * rr(0.55, 0.95), rnd() * TAU, 0, 0.3, 0.4 * al, g, g * 0.97, g * 0.93, 0.8); }
  }
  // n rounds from (x, y) to (X, Y), v fields a second
  function tracers(x, y, X, Y, n, gap, v, al, blue, w, min) {
    const dx = X - x, dy = Y - y, d = Math.hypot(dx, dy) || 1, s = game.S || 1, len = Math.min(d * 0.3, Math.max(1.1 * s, 9 / z)); at(x, y, s, min || 3); const S0 = Math.max(1, (min || 3) / (s * z));
    for (let i = 0; i < n; i++) { const o = rr(-0.035, 0.035), vx = (dx - dy * o) / d * v / S0, vy = (dy + dx * o) / d * v / S0; P(3, STREAK, (w || 0) + i * gap, d / v, 0, 0, vx, vy, 0, s * 0.045, s * 0.045, 0, 0, 0, al, blue ? 0.75 : 1.7, blue ? 1.5 : 0.62, blue ? 0.6 : 0.16, len / v); }
  }
  function flak(x, y, X, Y, hit) {
    const s = game.S || 1, r = Math.max(0.55 * s, 5 / z), d = Math.hypot(X - x, Y - y), v = Math.max(d / 0.34, 1); gun(x, y, Math.atan2(Y - y, X - x), Math.max(0.5 * s, 3.5 / z)); tracers(x, y, X, Y, 12, 0.055, v, 0.95);
    for (let i = 0; i < 6; i++) { const w = 0.32 + i * 0.1, a = rnd() * TAU, q = r * rr(0.2, 1.7), c = rr(0.07, 0.16); at(X + Math.cos(a) * q, Y + Math.sin(a) * q, r, 4); P(3, GLOW, w, 0.12, 0, 0, 0, 0, 0, r * 1.5, r * 1.8, 0, 0, 0, 1.1, 1.6, 1, 0.45, 1); P(1, PUFF, w, 0.3, 0, 0, 0, 0, 0, r * 0.2, r * 0.5, a, 0, 1.3, 0.9, c, c, c, 0.5); for (let j = 0; j < 3; j++) P(1, PUFF, w + 0.03, rr(1.5, 3), 0, 0, rr(-1, 1) * r, rr(-1, 1) * r, 2.2, r * 0.25, r * rr(0.6, 0.95), rnd() * TAU, rr(-0.5, 0.5), 0, 0.68, c, c, c * 1.05, 1.5); for (let j = 0; j < 4; j++) { const e = rnd() * TAU, u = r * rr(4, 9); P(3, STREAK, w, rr(0.15, 0.35), 0, 0, Math.cos(e) * u, Math.sin(e) * u, 4, r * 0.03, 0, 0, 0, 0, 0.8, 1.6, 0.9, 0.35, 0.07); } }
    if (hit) later(520, function () { air(X, Y, r * 1.2, false); });
  }

  // ---------------------------------------------------------------- the front: what the game is about
  // Per attack a handful of stretches of its front that are in view, chosen anew three times a second; between them
  // guns flash behind the lines, shells burst before them, tracers cross, dust and smoke drift off
  const FR = new WeakMap(), NS = 48;
  function scan(g, at0, m) {
    const own = g.owner, Wd = g.W, to = at0.tid, from = at0.a.id, x0 = -ox / z - 4, y0 = -oy / z - 4, x1 = (view.cw - ox) / z + 4, y1 = (view.ch - oy) / z + 4; m.n = 0; m.seen = 0; m.all = 0;
    const put = function (t) {
      const x = t % Wd, y = (t / Wd) | 0; if (x < x0 || y < y0 || x > x1 || y > y1 || own[t] !== to) return; let dx = 0, dy = 0; if (own[t - 1] === from) dx++; if (own[t + 1] === from) dx--; if (own[t - Wd] === from) dy++; if (own[t + Wd] === from) dy--; if (!dx && !dy) return;
      m.seen++; const i = m.n < NS ? m.n++ : (rnd() * m.seen) | 0; if (i < NS) { m.p[4 * i] = x; m.p[4 * i + 1] = y; m.p[4 * i + 2] = dx; m.p[4 * i + 3] = dy; }
    };
    if (at0.front && at0.front.size) { const skip = Math.max(1, Math.ceil(at0.front.size / 6000)); let i = 0; for (const t of at0.front) if (i++ % skip === 0) put(t); m.seen *= skip; return; }
    if (at0.cx === undefined || at0.cx < x0 || at0.cx > x1 || at0.cy < y0 || at0.cy > y1 || !G.fogSeen(g, at0.cy * Wd + at0.cx)) return;   // the wars of the others: only where one of their heads is seen
    for (let y = Math.max(1, at0.cy - 7); y <= Math.min(g.H - 2, at0.cy + 7); y++) for (let x = Math.max(1, at0.cx - 7); x <= Math.min(Wd - 2, at0.cx + 7); x++) put(y * Wd + x);
  }
  const dig = function (x, y, r, w, al) { small(x, y, r, w, { al: al, min: 3.2, hole: 1.2 }); };
  function fronts(g) {
    if (!g.attacks || g.phase !== 'play') return; const s = g.S || 1, U = Math.max(s, 6 / z), h = g.human; let snd = 0;
    for (const a of g.attacks) {
      if (!a.active || !a.tid || !a.a || !(a.troops >= 1)) continue; const mine = h && (a.a === h || a.tid === h.id); let m = FR.get(a); if (!m) FR.set(a, m = { p: new Float32Array(NS * 4), n: 0, seen: 0, at: -1e9, e: rnd(), b: rnd(), c: rnd(), f: rnd() });
      if (now - m.at > 330) { m.at = now; scan(g, a, m); } if (!m.n) continue;
      const hard = within(0.35 + 0.2 * Math.log10(1 + a.troops / 1500), 0.35, 1.25) * (mine ? 1 : 0.75), L = m.seen * z, q = Z.fxStaerke * hard, S = dt * Math.min(16, 1.4 + L / 48) * q; snd = Math.max(snd, q);
      const pick = function () { const i = ((rnd() * m.n) | 0) * 4, l = Math.hypot(m.p[i + 2], m.p[i + 3]) || 1; PT.x = m.p[i]; PT.y = m.p[i + 1]; PT.dx = m.p[i + 2] / l; PT.dy = m.p[i + 3] / l; const t = Math.atan2(PT.dy, PT.dx) + rr(-0.5, 0.5); PT.dx = Math.cos(t); PT.dy = Math.sin(t); };
      m.e += S * 1.25; let k = 0;
      while (m.e > 1 && k++ < 6) {   // a gun behind one line, its shell on the other side a moment later
        m.e--; pick(); const back = rnd() < 0.36 ? -1 : 1, d0 = U * rr(2.2, 5.5), d1 = U * rr(0.6, 3), o = U * rr(-2, 2), X = PT.x + back * PT.dx * d1 - PT.dy * o, Y = PT.y + back * PT.dy * d1 + PT.dx * o, x = PT.x - back * PT.dx * d0, y = PT.y - back * PT.dy * d0;
        if (rnd() < 0.7) gun(x, y, Math.atan2(Y - y, X - x), U * 0.62, 0, 0.9); if (rnd() < 0.9) dig(X, Y, U * rr(0.4, 0.8) * (rnd() < 0.1 ? 1.8 : 1), rr(0.35, 0.6), 0.9);
        if (rnd() < 0.22) for (let i = 0, n = 3 + ((rnd() * 3) | 0); i < n; i++) dig(X - PT.dy * U * rr(-2.4, 2.4) + PT.dx * U * rr(-0.8, 0.8), Y + PT.dx * U * rr(-2.4, 2.4) + PT.dy * U * rr(-0.8, 0.8), U * rr(0.32, 0.6), 0.6 + i * rr(0.12, 0.22), 0.9);   // a salvo on one place
      }
      m.b += S * 3.6; k = 0;
      while (m.b > 1 && k++ < 12) { m.b--; pick(); const back = rnd() < 0.42 ? -1 : 1, d0 = U * rr(0.8, 2), d1 = U * rr(1, 3.4), o = U * rr(-1.4, 1.4), x = PT.x - back * PT.dx * d0, y = PT.y - back * PT.dy * d0, X = PT.x + back * PT.dx * d1 - PT.dy * o, Y = PT.y + back * PT.dy * d1 + PT.dx * o; tracers(x, y, X, Y, 3 + ((rnd() * 4) | 0), 0.07, U * 13, 0.75, back < 0, 0, 2.4); if (rnd() < 0.5) { at(x, y, U, 2.4); P(3, GLOW, 0, 0.16, 0, 0, 0, 0, 0, U * 0.5, U * 0.5, 0, 0, 1, 0.9, 1.6, 0.9, 0.35, 1); } }
      m.g = (m.g || 0) + S * 7; k = 0;   // rifles all along both lines
      while (m.g > 1 && k++ < 16) { m.g--; pick(); const b = rnd() < 0.42 ? -1 : 1, d = U * rr(0.3, 1.6), o = U * rr(-1, 1); at(PT.x - b * PT.dx * d - PT.dy * o, PT.y - b * PT.dy * d + PT.dx * o, U, 2.4); for (let i = 0; i < 3; i++) P(3, GLOW, i * rr(0.08, 0.13), 0.06, rr(-0.06, 0.06) * U, rr(-0.06, 0.06) * U, 0, 0, 0, U * 0.26, U * 0.2, 0, 0, 0, 0.8, 1.6, 1.05, 0.5, 1); }
      m.c += S * 1.5; k = 0;
      while (m.c > 1 && k++ < 5) { m.c--; pick(); at(PT.x, PT.y, U, 2.4); const c = rr(0.2, 0.5), du = rnd() < 0.45; P(1, MASS, 0, rr(4.5, 8), rr(-1.2, 1.2) * U, rr(-1.2, 1.2) * U, rr(-0.15, 0.15) * U, rr(-0.15, 0.15) * U, 0, U * rr(1, 1.6), U * rr(2.6, 4), rnd() * TAU, rr(-0.08, 0.08), -1, du ? 0.34 : 0.36, du ? 0.5 : c, du ? 0.41 : c * 0.96, du ? 0.3 : c * 0.92, 2.2); }
      m.f += S * 0.22; if (m.f > 1) { m.f--; pick(); fire(PT.x - PT.dx * U, PT.y - PT.dy * U, U * rr(0.22, 0.4), rr(4, 8), 0, 0.8, 2); }
    }
    if (snd > 0.2 && rnd() < dt * 3.2 * snd && G.Audio && G.Audio.play) G.Audio.play(rnd() < 0.35 ? 'shellFar' : 'shell', 0.18);
  }
  const PT = { x: 0, y: 0, dx: 0, dy: 0 };

  // ---------------------------------------------------------------- what a hit did to a building (src/06t_treffer.js)
  function hitOf(o, K) {
    const r = o.R / K, x = o.x + o.ox / K, y = o.y + o.oy / K, sp = function (d) { const a = rnd() * TAU, q = r * d * Math.sqrt(rnd()); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }, T = (o.gone ? 34 : 18) * (0.6 + 0.8 * o.big), k = o.kind;
    const fires = function (n, d, s) { for (let i = 0; i < n; i++) { const p = sp(d); fire(p[0], p[1], r * s * rr(0.7, 1.25), T * rr(0.55, 1), 0.4 + i * 0.35, 1, 1.8); } };
    const cook = function (n) { for (let i = 0; i < n; i++) later(500 + i * 230, function () { const a = rnd() * TAU, d = r * rr(1, 2.4), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; tracers(x, y, X, Y, 1, 0, d / 0.45, 1); later(450, function () { air(X, Y, r * 0.24, false); }); }); };
    if (k === 'city') { const n = 2 + Math.round(5 * o.big); for (let i = 0; i < n; i++) { const p = sp(0.62); small(p[0], p[1], r * rr(0.2, 0.32), 0.15 + i * 0.33); } fires(3 + Math.round(6 * o.big), 0.62, 0.085); }
    else if (k === 'port') { const D = [[0, 1], [-1, 0], [0, -1], [1, 0]][o.sea] || [0, 1], X = x + D[0] * r * 0.6, Y = y + D[1] * r * 0.6; boom(x, y, r * 0.45, { w: 0.1 }); for (let i = 0; i < 3; i++) small(X + rr(-0.4, 0.4) * r * Math.abs(D[1]), Y + rr(-0.4, 0.4) * r * Math.abs(D[0]), r * 0.24, 0.25 + i * 0.25, { sea: true }); at(X, Y, r, 6); P(0, STAIN, 0.6, T, 0, 0, 0, 0, 0, r * 0.2, r * 0.75, 0, 0, 0.9, 0.55, 0.03, 0.03, 0.045, 0.05); fire(X, Y, r * 0.14, T, 0.8, 1, 2); fires(2, 0.5, 0.12); }
    else if (k === 'airfield') { for (let i = 0; i < 5; i++) small(x + (-0.7 + i * 0.35) * r, y + 0.12 * r, r * 0.2, 0.05 + i * 0.12); boom(x + 0.45 * r, y - 0.28 * r, r * 0.5, { w: 0.55, burn: 0 }); fire(x + 0.45 * r, y - 0.28 * r, r * 0.2, T, 1, 1.5, 2); fires(2, 0.6, 0.09); }
    else if (k === 'silo') { boom(x, y, r * 0.6, { w: 0.05, burn: 0 }); at(x, y, r, 6); for (let i = 0; i < 40; i++) P(1, PUFF, 0.5 + i * 0.045, rr(0.5, 0.9), 0, 0, rr(-0.6, 0.6) * r, rr(-0.6, 0.6) * r, 2, r * 0.18, r * rr(0.4, 0.7), rnd() * TAU, rr(-1, 1), 1.7, 1, 0.3, 0.14, 0.09, 0.3); P(3, GLOW, 0.5, 2.6, 0, 0, 0, 0, 0, r * 2.4, r * 2.4, 0, 0, 1, 0.9, 1.6, 0.7, 0.25, 0); fire(x, y, r * 0.2, T, 1.6, 1.6, 2); }
    else if (k === 'sam0' || k === 'sam1' || k === 'gun') { boom(x, y, r * 0.55, { w: 0.05, burn: 0 }); if (k !== 'gun') cook(k === 'sam1' ? 8 : 6); fires(3, 0.45, 0.13); }
    else if (k === 'defense') { boom(x, y, r * 0.55, { w: 0.05, burn: 0 }); for (let i = 0; i < 12; i++) { const p = sp(0.5); small(p[0], p[1], r * 0.14, 0.7 + i * 0.17 + 0.2 * rnd(), { min: 2.5 }); } fires(3, 0.4, 0.11); }
    else if (k === 'factory') { boom(x - 0.2 * r, y, r * 0.42, { w: 0.05, burn: 0 }); boom(x + 0.32 * r, y + 0.1 * r, r * 0.62, { w: 0.45, burn: 0 }); fire(x + 0.32 * r, y + 0.1 * r, r * 0.22, T * 1.2, 0.9, 1.7, 2); fires(3, 0.5, 0.13); }
    else { boom(x, y, r * 0.55, { w: 0.05, burn: 0 }); fires(3, 0.45, 0.12); }
    if (o.gone) { at(x, y, r, 6); for (let i = 0; i < 26; i++) { const a = rnd() * TAU, v = r * rr(0.6, 2); P(0, PUFF, 0.3 + rnd() * 1.1, rr(3, 6), Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, Math.cos(a) * v, Math.sin(a) * v, 1.7, r * 0.2, r * rr(0.5, 0.95), rnd() * TAU, rr(-0.3, 0.3), -1, 0.6, 0.6, 0.55, 0.48, 0.5); } scar(x, y, r * 1.5, 300, 1); }
  }

  // ---------------------------------------------------------------- in place of the old drawing
  // `swap`: a function of an object, replaced while the effects are on; f gets the old one first
  const swap = function (o, name, f) { const old = o[name]; if (typeof old !== 'function') return; const n = function () { if (!F.on) return old.apply(this, arguments); return f.call(this, old, arguments); }; for (const k in old) n[k] = old[k]; o[name] = n; };
  const TINY = document.createElement('canvas').getContext('2d'); TINY.canvas.width = TINY.canvas.height = 1;
  // the old drawing, without its soft clouds and fires (R.mute in src/06m_real.js): what is left are the solid things
  const mute = function (self, old, a) { R.mute = true; try { return old.apply(self, a); } finally { R.mute = false; } };
  const once = function () { if (!fcur || fcur.gx) return false; fcur.gx = 1; return true; };
  const dimOf = function () { return fcur && fcur.fog === 1 ? 0.6 : 1; };
  let airy = false; const TORP = [];   // (where torpedoes are on their way to: the hit itself does not say what it was)

  swap(V, 'drawFx', function (old, a) { z = a[2]; ox = a[3]; oy = a[4]; return old.apply(this, a); });
  swap(V, 'drawFxReal', function (old, a) {   // (ctx, g, f, x, y, z, k, ms, now)
    const f = a[2], g = a[1]; fcur = f; airy = false;
    try {
      if (f.beam) { if (f.k !== 'burst') return old.apply(this, a); if (once()) { laser(f.x, f.y, f.tx, f.ty, 1); if (f.hit) later(850, function () { air(f.tx, f.ty, 0.5 * (g.S || 1), false); }); } return old.apply(this, a); }
      if (f.k === 'muzzle' && f.ship && f.ship.cls === 2 && !f.g3) { f.g3 = 1; if (TORP.length > 20) TORP.shift(); TORP.push({ x: f.tx, y: f.ty, t: a[8] }); }
      if (f.k === 'pop' && f.hit && f.gx === undefined && TORP.length) { const s = g.S || 1, i = TORP.findIndex(function (t) { return a[8] - t.t < 40000 && Math.hypot(t.x - f.x, t.y - f.y) < 10 * s; }); if (i >= 0) { TORP.splice(i, 1); f.gx = 1; torpedo(f.x, f.y, 0.95 * s, dimOf()); return true; } }
      if (f.k === 'boom') {
        const al = dimOf(), r = f.r * 0.42;
        if (f.w > 1) { if (once()) strike(f.w, f.x, f.y, r, 0, al); return true; }
        if (f.t === UT.ATOM || f.t === UT.HYDRO || f.t === UT.WARHEAD) { if (once()) nuke(f.x, f.y, f.r * (f.t === UT.WARHEAD ? 1 : 1.05), f.t === UT.HYDRO, f.t === UT.WARHEAD); return true; }
        if (f.bombs && !(g.eco && (f.t === UT.CRUISE || f.t === UT.SRBM))) { mute(this, old, a); if (f.row && once()) carpet(f.x, f.y, f.r, f.row, al); return true; }
        if (f.t === UT.CLUSTER) { if (!f.bombs && R.stick(f.x, f.y, a[8])) return true; if (once()) cluster(f.x, f.y, f.r, al); return true; }
        if (once()) { if (f.t === UT.BUNKER) bunker(f.x, f.y, Math.max(r * 1.2, 1.1 * (g.S || 1)), al); else if (f.t === UT.THERMO) thermo(f.x, f.y, r * 1.1, al); else if (f.bombs) boom(f.x, f.y, r * 0.8, { al: al }); else if (f.t === UT.CRUISE) { small(f.x, f.y, r * 0.5, 0, { al: al }); boom(f.x, f.y, r, { al: al, w: 0.2 }); } else { if (f.t === UT.SRBM) { at(f.x, f.y, r, 7); lod(r, 7); for (let i = 0; i < 2; i++) P(1, CROWN, 0.08 + 0.12 * i, 1.5, 0, 0, 0, 0, 0, r * 2.6, r * 3, 0, 0, 0, 0.95 * al, 0.27, 0.2, 0.13, 0); } boom(f.x, f.y, r * (f.t === UT.SRBM ? 1.15 : 1), { al: al, burn: 9, hole: f.t === UT.SRBM ? 2.4 : 1.9, shake: 0.5 }); } } return true;
      }
      if (f.k === 'tracer' && !f.sam) { if (!f.slow && !f.aam && once()) { const d = Math.hypot(f.tx - f.x, f.ty - f.y); gun(f.x, f.y, Math.atan2(f.ty - f.y, f.tx - f.x), 0.5 * (g.S || 1)); tracers(f.x, f.y, f.tx, f.ty, 6, 0.06, Math.max(1, d / 0.4), 0.95); } return true; }
      return old.apply(this, a);
    } finally { fcur = null; }
  });
  swap(V, 'drawSamPop', function (old, a) { fcur = a[1]; airy = true; try { old.apply(this, a); } finally { fcur = null; airy = false; } });
  swap(V, 'drawSamLaunch', function (old, a) { const f = a[1]; old.apply(this, a); if (f.gx) return; f.gx = 1; const s = game.S || 1, r = 0.55 * s, an = Math.atan2(f.ty - f.y, f.tx - f.x); at(f.x, f.y, r, 3.5); P(3, GLOW, 0, 0.5, 0, 0, 0, 0, 0, r * 4, r * 3, 0, 0, 1, 1.1, 1.6, 0.9, 0.4, 0); for (let i = 0; i < 22; i++) { const q = an + Math.PI + rr(-0.6, 0.6), v = r * rr(2, 8), c = rr(0.7, 0.92); P(0, PUFF, rnd() * 0.4, rr(1.8, 4), 0, 0, Math.cos(q) * v, Math.sin(q) * v, 2.2, r * 0.25, r * rr(0.8, 1.5), rnd() * TAU, rr(-0.4, 0.4), 0.4, 0.5, c, c, c, 0.8); } });
  swap(W, 'blast', function (old, a) {   // (ctx, x, y, r, k, seed, sparks)
    if (!fcur) return old.apply(this, a); if (!once() || a[4] > 0.5) return; const x = TX(a[1]), y = TY(a[2]), r = a[3] / z, al = dimOf();
    if (airy) air(x, y, r * 0.9, G.View.ballistic(fcur.t), al); else if (fcur.hit) small(x, y, r * 1.1, 0, { sea: false, noscar: true, al: al }); else air(x, y, r, false, al);
  });
  swap(W, 'splash', function (old, a) { if (!fcur) return old.apply(this, a); if (!once()) return; const r = a[3] / z * 1.3; at(TX(a[1]), TY(a[2]), r, 3); P(0, FOAM, 0, 1.7, 0, 0, 0, 0, 0, r * 0.4, r * 1.7, 0, 0, 1, 0.8, 0.88, 0.95, 0.98, 0); P(1, CROWN, 0, 0.85, 0, 0, 0, 0, 0, r * 1.4, r * 1.6, 0, 0, 0, 0.9, 0.86, 0.94, 0.98, 0); });
  const SEEN = new Map();
  swap(W, 'strike', function (old, a) {   // (ctx, w, x, y, r, t, seed, a)
    if (fcur) { if (once()) strike(a[1], TX(a[2]), TY(a[3]), a[4] / z * 0.8, a[7], dimOf()); return; }
    const k = a[6] + '|' + a[1]; if (a[5] < 0.3 && !(now - SEEN.get(k) < 4000)) { if (SEEN.size > 200) SEEN.clear(); SEEN.set(k, now); strike(a[1], TX(a[2]), TY(a[3]), a[4] / z * 0.8, a[7], 1); }
  });
  swap(W, 'shipBoom', function (old, a) { const s = a[8]; if (once()) shipDown(TX(a[1]), TY(a[2]), a[3], (s ? R.len(R.kind(s), a[4]) : Math.max(11, 3.2 * a[4])) / z, dimOf()); mute(this, old, a); });
  swap(W, 'muzzle', function (old, a) { if (!fcur) return old.apply(this, a); if (once()) { const x = TX(a[1]), y = TY(a[2]); gun(x, y, a[3], a[4] / z * 1.6); if (Z.Fahrt) Z.Fahrt.pressed(x, y, a[3], a[4] / z * 1.6); if (fcur.tx !== undefined) tracers(x, y, fcur.tx, fcur.ty, 2, 0.05, Math.max(4, Math.hypot(fcur.tx - x, fcur.ty - y) / 0.3), 0.8); } });
  swap(W, 'wreck', function (old, a) {   // (ctx, type, p, o, t, z, ox, oy, zz, dpr, seed)
    mute(this, old, a); const f = fcur, o = a[3], fall = R.FALL - R.HIT - 1.3, t = a[4] - R.HIT; if (!f || t < 0) return; const v0 = Math.sin(a[10] * 12.9898 + 3 * 78.233) * 43758.5453, side = v0 - Math.floor(v0) < 0.5 ? -1 : 1, v = o.v * 0.85, u = Math.min(t, fall), q = u / fall, e = u - u * u / (2 * fall) * 0.75, b = o.a + side * 0.45 * q * q, X = o.x + Math.cos(o.a) * o.v * R.HIT + Math.cos(b) * v * e, Y = o.y + Math.sin(o.a) * o.v * R.HIT + Math.sin(b) * v * e, L = R.planeLen(a[1], a[8]) / z;
    if (!f.g1) { f.g1 = 1; air(X, Y, L * 0.5, false); }
    if (t < fall) { const n = now2(30); for (let i = 0; i < n; i++) { const c = rr(0.05, 0.14); at(X, Y, L * 0.3, 2); P(1, PUFF, 0, rr(0.3, 0.55), rr(-0.1, 0.1) * L, rr(-0.1, 0.1) * L, 0, 0, 0, L * 0.12, L * 0.2, rnd() * TAU, 0, 1.4, 1, c, c, c, 0); P(1, PUFF, 0.05, rr(1.8, 3.8), rr(-0.1, 0.1) * L, rr(-0.1, 0.1) * L, 0, 0, 0, L * 0.12, L * rr(0.4, 0.75), rnd() * TAU, rr(-0.5, 0.5), 0.25, 0.62, c, c, c, 1.3); } }
    else if (!f.g2) { f.g2 = 1; boom(X, Y, L * 0.75, { min: 5 }); }
  });
  swap(W, 'burst', function (old, a) {   // (ctx, g, f, x, y, z, k, now, zz, dpr)
    const f = a[2]; if (f.beam || f.w) return old.apply(this, a); a[0] = TINY; old.apply(this, a); const w = f.ship; if (once()) flak(w && w.vx !== undefined ? w.vx : f.x, w && w.vy !== undefined ? w.vy : f.y, f.tx, f.ty, f.hit);
  });
  swap(R, 'guard', function (old, a) {   // (ctx, p, kind, x, y, X, Y, t, d, hit, ...)
    mute(this, old, a); const f = fcur; if (!f) return; const s = game.S || 1; if (!f.g1) { f.g1 = 1; const x = TX(a[3]), y = TY(a[4]), r = 0.45 * s; at(x, y, r, 3); P(3, GLOW, 0, 0.4, 0, 0, 0, 0, 0, r * 3.4, r * 2.6, 0, 0, 1, 1, 1.6, 0.9, 0.4, 0); for (let i = 0; i < 10; i++) { const q = rnd() * TAU, v = r * rr(1, 4), c = rr(0.75, 0.95); P(1, PUFF, rnd() * 0.25, rr(1.2, 2.6), 0, 0, Math.cos(q) * v, Math.sin(q) * v, 2.4, r * 0.25, r * rr(0.7, 1.2), rnd() * TAU, rr(-0.4, 0.4), 0.3, 0.5, c, c, c, 1); } }
    if (a[7] >= a[8] && !f.g2) { f.g2 = 1; air(TX(a[5]), TY(a[6]), 0.7 * s * (a[9] ? 1.2 : 0.7), false); }
  });
  swap(W, 'plume', function (old, a) { if (a[7] === UT.CRUISE && a[8] !== undefined && !a[6]) mute(this, old, a); plume(a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8]); });
  swap(W, 'ribbon', function () { /* the smoke is on the graphics card */ });
  swap(W, 'weapon', function (old, a) {   // (ctx, type, p, x, y, a, zz, up, dpr, now, burn, sq)
    const L = old.apply(this, a), h = L * (0.5 + (Z.Fahrt ? 0.62 * a[10] : 0)) * (a[11] === undefined ? 1 : a[11]); if (cur && a[10] > 0) trail(a[3] - Math.cos(a[5]) * h, a[4] - Math.sin(a[5]) * h, wide(a[1]) * (cur.type === undefined && cur.big ? 1.6 : 1), a[10]); return L;
  });
  swap(W, 'shot', function (old, a) { old.apply(this, a); if (cur && a[10] > 0) trail(a[3], a[4], (a[1] === 4 ? 0.1 : 0.06) * (game.S || 1), a[10], a[1] === 1 ? 0.6 : 0.9); });
  swap(G, 'UnitSign', function (old, a) { old.apply(this, a); if (cur && cur.type !== undefined && !G.isPlane(cur.type)) trail(a[3], a[4], wide(cur.type) * 1.3, 0.8); });
  swap(V, 'drawMissile', function (old, a) { cur = a[2]; try { return old.apply(this, a); } finally { cur = null; } });
  swap(V, 'drawSamRocket', function (old, a) { cur = a[1]; try { return old.apply(this, a); } finally { cur = null; } });
  swap(V, 'drawRails', function (old, a) { old.apply(this, a); if (game.rails) F.cut(a[0], this); });
  swap(V, 'drawNet', function (old, a) { drawScars(a[0], this); return old.apply(this, a); });
  if (G.Treffer) swap(G.Treffer, 'draw', function (old, a) {
    mute(this, old, a); const K = a[10] > 0 ? a[2] / a[10] : G.PixWorld ? G.PixWorld.K(a[1]) : 16; for (const o of G.Treffer.list) if (!o.gx && o.R && now >= o.at) { o.gx = 1; if (now - o.at < 3000) hitOf(o, K); }
  });

  // ---------------------------------------------------------------- the frame
  let last = 0;
  function clear() { for (const L of LAY) { L.head = L.tail = 0; L.a = -1; L.end = 0; L.wrap = false; } DEC.length = FIRES.length = LATER.length = 0; shk = 0; flashA = 0; F.fl = 0; }
  // names and the plates of the front lie above the effects: while there are any, on their own canvas
  let cvN = null, nx = null, nUsed = false;
  const above = function (v, fn, args) {
    if (!cvN) { cvN = document.createElement('canvas'); cvN.setAttribute('aria-hidden', 'true'); cvN.style.cssText = cv.style.cssText; cv.parentNode.insertBefore(cvN, cv.nextSibling); nx = cvN.getContext('2d'); }
    const c = args[0], w = v.cv.width, h = v.cv.height; if (cvN.width !== w || cvN.height !== h) { cvN.width = w; cvN.height = h; nUsed = true; } else if (!nUsed) { nx.setTransform(1, 0, 0, 1, 0, 0); nx.clearRect(0, 0, w, h); }
    nUsed = true; cvN.hidden = false; nx.setTransform(c.getTransform()); nx.globalAlpha = c.globalAlpha; args[0] = nx; fn();
  };
  const busy = function () { return F.on && cv && (LAY[1].end > tNow || LAY[2].end > tNow || LAY[3].end > tNow); };
  const names0 = V.drawNames; V.drawNames = function (ctx, g, z, ox, oy) { const me = this; if (!busy()) return names0.call(me, ctx, g, z, ox, oy); const a = [ctx]; above(me, function () { names0.call(me, a[0], g, z, ox, oy); }, a); };
  if (G.Kampf) { const k0 = G.Kampf.draw; G.Kampf.draw = function (ctx) { const a = Array.prototype.slice.call(arguments), me = this; if (!busy()) return k0.apply(me, a); above(view, function () { k0.apply(me, a); }, a); }; }
  const draw0 = V.draw;
  V.draw = function (alpha, nw) {
    if (F.clock !== undefined) nw = F.clock;   // (test/steamfx.js: the same picture every time)
    const g = this.game; if (!g || !this.map || !g.lang || !(G.Rework && G.Rework.on) || !(Z.fxStaerke > 0) || G.PIX_STYLE && !G.PIX_STYLE.rework) { if (F.on) { F.on = false; if (cv) cv.hidden = true; if (cvN) cvN.hidden = true; empty = true; clear(); } return draw0.call(this, alpha, nw); }
    if (!cv) start(this); if (!F.ok) { F.on = false; return draw0.call(this, alpha, nw); }
    if (game !== g || !F.on) { game = g; clear(); T0 = nw; last = nw; } F.on = true; view = this; now = nw; tNow = (nw - T0) / 1000; dt = within((nw - last) / 1000, 0, 0.1); last = nw; keepN = 0; nUsed = false; F.dt = dt; F.z = this.cam.z;
    const c = this.cam; let sx = 0, sy = 0;
    if (shk > 0.01) { const s = 11 * shk * shk, t = nw / 1000; sx = s * (Math.sin(t * 71) * 0.6 + Math.sin(t * 113 + 1) * 0.4) / c.z; sy = s * (Math.sin(t * 83 + 2) * 0.6 + Math.sin(t * 127) * 0.4) / c.z; shk = Math.max(0, shk - dt * 1.5); c.x += sx; c.y += sy; }
    z = c.z; ox = this.cw / 2 - c.x * z; oy = this.ch / 2 - c.y * z; F.t = 0; F.z = z; F.dt = dt;
    try { draw0.call(this, alpha, nw); } finally {
      R.mute = false; const t0 = performance.now(); z = c.z; ox = this.cw / 2 - c.x * z; oy = this.ch / 2 - c.y * z; c.x -= sx; c.y -= sy;
      fronts(g); if (FIRES.length || LATER.length) burnAll(dt); if (F.fl) { flashA = F.fl; F.fl = 0; } else flashA = flashA > 0.004 ? flashA * Math.exp(-dt * 3.2) : 0;
      if (cvN && !nUsed && !cvN.hidden) { cvN.hidden = true; nx.setTransform(1, 0, 0, 1, 0, 0); nx.clearRect(0, 0, cvN.width, cvN.height); }
      render(); const q = F.stats.js1 = performance.now() - t0; F.stats.js += (q - F.stats.js) * 0.1;
    }
  };
  Object.assign(F, { boom: boom, small: small, nuke: nuke, cluster: cluster, carpet: carpet, air: air, shipDown: shipDown, strike: strike, fire: fire, flak: flak, gun: gun, tracers: tracers, scar: scar, clear: clear, bunker: bunker, thermo: thermo, torpedo: torpedo, laser: laser, plume: plume, trail: trail, shake: shake, flash: flash, later: later, at: at, P: P, rnd: rnd, rr: rr, rate: now2, tileX: TX, tileY: TY,
    K: { PUFF: PUFF, GLOW: GLOW, STREAK: STREAK, SHOCK: SHOCK, CHUNK: CHUNK, CHSHADOW: CHSHADOW, STAIN: STAIN, FOAM: FOAM, CLOUD: CLOUD, EMBER: EMBER, CROWN: CROWN, MUZZLE: MUZZLE, ASH: ASH, MASS: MASS, WALL: WALL, JET: JET }, LAY: LAY, fires: FIRES, scars: DEC });

  // ---------------------------------------------------------------- deeper sounds, out of the same parts as the others (A.kit in src/06a_audio.js)
  const K = G.Audio && G.Audio.kit; if (K) {
    const S = K.SFX, no = K.noise, to = K.tone, B = K.bus;
    const crackle = function (t, d, n, v) { for (let i = 0; i < n; i++) no(B(), t + d * Math.pow(Math.random(), 1.6), 0.05, v * (0.4 + 0.6 * Math.random()), 'bandpass', 900 + 1800 * Math.random(), 0, 1.4); };
    S.boom = function (t) { no(B(), t, 0.07, 0.42, 'highpass', 1500); no(B(), t + 0.01, 0.55, 0.55, 'lowpass', 2600, 160); no(B(), t + 0.06, 1.9, 0.34, 'lowpass', 520, 60); to(B(), 'sine', 88, t, 1.1, 0.62, 26); to(B(), 'triangle', 52, t + 0.03, 0.8, 0.3, 24); crackle(t + 0.25, 1.1, 7, 0.05); };
    S.head = function (t) { no(B(), t, 0.05, 0.22, 'highpass', 1500); no(B(), t, 0.5, 0.3, 'lowpass', 1500, 110); to(B(), 'sine', 96, t, 0.5, 0.32, 32); };
    S.pop = function (t) { no(B(), t, 0.05, 0.14, 'highpass', 2200); no(B(), t, 0.28, 0.22, 'lowpass', 1300, 160); to(B(), 'sine', 130, t, 0.22, 0.22, 42); };
    S.shell = function (t) { const p = 0.7 + 0.6 * Math.random(); no(B(), t, 0.32, 0.075, 'lowpass', 900 * p, 110); to(B(), 'sine', 92 * p, t, 0.26, 0.09, 34); };
    S.shellFar = function (t) { no(B(), t, 0.9, 0.05, 'lowpass', 260, 60); to(B(), 'sine', 58, t, 0.6, 0.07, 28); };
    S.hydro = function (t) { no(B(), t, 0.1, 0.55, 'highpass', 1700); no(B(), t + 0.03, 1.2, 0.6, 'lowpass', 3200, 120); no(B(), t + 0.5, 5.5, 0.55, 'lowpass', 420, 40); to(B(), 'sine', 64, t, 3.6, 0.75, 18); to(B(), 'triangle', 41, t + 0.2, 4.4, 0.34, 21, 0.4); no(B(), t + 1.3, 3.6, 0.13, 'bandpass', 210, 80, 2); crackle(t + 1, 3.5, 14, 0.04); };
    S.atom = function (t) { no(B(), t, 0.09, 0.5, 'highpass', 1700); no(B(), t + 0.02, 1, 0.55, 'lowpass', 3000, 130); no(B(), t + 0.4, 3.8, 0.46, 'lowpass', 460, 48); to(B(), 'sine', 72, t, 2.6, 0.68, 21); to(B(), 'triangle', 46, t + 0.15, 3, 0.3, 24, 0.3); crackle(t + 0.8, 2.4, 10, 0.04); };
    const fx0 = G.onFx; if (fx0) G.onFx = function (f, seen) { if (F.on && f.k === 'boom' && (f.t === UT.ATOM || f.t === UT.HYDRO)) { G.Audio.play(f.t === UT.HYDRO ? 'hydro' : 'atom', 0.4); return; } if (F.on && f.k === 'burst' && seen) { G.Audio.play('shell', 0.12); return; } fx0(f, seen); };
  }
})();
