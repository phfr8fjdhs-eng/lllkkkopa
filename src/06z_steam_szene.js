// Steam version, the live picture behind the title screen (src/06z_steam_titel.js): a landscape at war at dusk, seen
// from above like the game, over which the camera glides slowly. The ground is computed once on the graphics card
// (fields, forest, coast, roads, craters), the buildings are the rendered pictures of the pack (G.Steam), and smoke, fire,
// artillery, columns, jets and clouds move over them. Display only, its own canvas and its own small WebGL program:
//   const s = G.Steam.Szene(canvas); s.start(); s.stop() (frees everything); s.quiet: a computer without a graphics card
//   gets one still picture every few seconds.
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam; if (!Z) return;
  const WW = 3600, WH = 2100, VH = 1180;                      // the world and the height of the view, in units
  // [names of the pack, best first], place, size per picture pixel, turned (degrees)
  const PLACES = [
    [['city/12/0#0', 'city/11/0#0', 'city/10/0#0', 'city/8/0#0'], 2360, 850, 0.6, 0], [['city/8/0#1', 'city/7/0#0', 'city/8/0#0'], 3190, 330, 0.56, 0], [['city/8/0#2', 'city/6/0#0', 'city/5/0#0'], 520, 1560, 0.56, 0],
    [['factory/6/0#0', 'factory/5/0#0', 'factory/4/0#0'], 1390, 1240, 0.6, 0], [['factory/3/0#1', 'factory/2/0#1', 'factory/2/0#0'], 2890, 1120, 0.58, 0],
    [['airfield/6/0#0', 'airfield/5/0#0', 'airfield/4/0#0', 'airfield/3/0#0'], 1360, 560, 0.6, 0], [['sam0/4/0#0', 'sam0/3/0#0'], 2960, 640, 0.46, 0], [['radar/5/0#0', 'radar/4/0#0', 'radar/3/0#0'], 1720, 300, 0.5, 0],
    [['defense/6/0#0', 'defense/4/0#0', 'defense/2/0#0'], 1830, 1430, 0.5, 0], [['silo/5/0#0', 'silo/4/0#0', 'silo/2/0#0'], 640, 880, 0.55, 0], [['sam0/4/0#1', 'sam1/3/0#0'], 2230, 1360, 0.36, 0]];
  const ROADS = [[[2360, 850], [2040, 1130], [1700, 1300], [1390, 1420], [900, 1430], [520, 1560], [0, 1660]], [[2360, 850], [2560, 700], [2800, 480], [2990, 400], [3190, 330], [3600, 180]], [[2360, 850], [1800, 600], [1700, 380], [1780, 0]],
    [[1740, 510], [1360, 740], [1000, 760], [640, 1010], [0, 1080]], [[2360, 850], [2640, 1060], [2790, 1270], [2900, 1290]], [[2790, 1270], [2560, 1420], [2300, 1500]]];
  const FRONT = [[620, 1960], [1010, 1800], [1420, 1700], [1800, 1590], [2130, 1610], [2480, 1530]];
  const FIRES = [[1260, 1700, 1], [1640, 1600, 1.3], [2010, 1560, 0.9], [2400, 1490, 1.2], [2540, 1040, 0.9], [1530, 1190, 0.9], [2590, 1450, 0.8], [980, 1770, 0.9], [2190, 760, 0.7], [2960, 1040, 0.7]];

  const VS = '#version 300 es\nprecision highp float;in vec2 p;uniform vec4 uR;out vec2 v;void main(){v=uR.xy+(p*.5+.5)*uR.zw;gl_Position=vec4(p,0,1);}';
  const SEA = [[[2140, 2140], [2520, 2010], [2790, 1790], [3130, 1640], [3420, 1360], [3640, 1180]], [[2560, 2160], [2900, 2010], [3260, 1830], [3640, 1600]]];
  const NOISE = 'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.7));}' +
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}' +
    'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}';
  // the ground, once: rgb the lit colour, a 0 on the sea
  const FS_GROUND = '#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D uA,uB;uniform vec2 uW;' + NOISE +
    'vec2 g_f;float tree(vec2 p,float s,float den){vec2 q=p/s,i=floor(q);float b=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y),r=h2(c);if(h1(c+9.1)>den)continue;float R=.42+.3*r.x;float d=length(q-c-.2-.6*r)/R;b=max(b,sqrt(max(0.,1.-d*d))*R*s);}return b;}' +
    'float crater(vec2 p,float s,float w){vec2 q=p/s,i=floor(q);float b=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y),r=h2(c+3.3);if(h1(c+5.7)>w)continue;float R=.18+.24*r.y;float d=length(q-c-.2-.6*r)/R;b+=(d<1.?(d*d*1.35-1.):.35*exp(-(d-1.)*5.))*R*s*(.22+.2*r.x);}return b;}' +
    'vec4 A(vec2 p){return texture(uA,p/uW);}vec4 B(vec2 p){return texture(uB,p/uW);}' +
    'float wood(vec2 p){return smoothstep(.42,.6,A(p).g+.55*(fbm(p*.011)-.5));}' +
    'float ht(vec2 p){vec4 a=A(p),b=B(p);float war=a.b,w=wood(p)*(1.-smoothstep(.2,.45,war))*step(a.r,.12);float t=tree(p,17.,.92*w)+0.;t=max(t,tree(p+40.,27.,.55*w));t=max(t,tree(p+90.,15.,.05*(1.-w)*step(a.r,.05)*step(b.r,.36)*step(war,.3)));' +
    'float h=fbm(p*.006)*46.+fbm(p*.05)*3.*(1.+2.*war)+t;h+=crater(p,82.,war*.42)+crater(p+31.,37.,war*.75)*.8+crater(p+77.,19.,war*.8)*.7;h-=b.g*11.;h+=6.*smoothstep(.05,.3,A(p+vec2(0.)).a*0.);return h;}' +
    'void main(){vec2 p=v;vec4 a=A(p),b=B(p);float e=1.1,h=ht(p);vec3 n=normalize(vec3(h-ht(p+vec2(e,0)),h-ht(p+vec2(0,e)),e*1.25));vec3 L=normalize(vec3(-.62,-.6,.55));' +
    'float war=a.b,sh=1.;for(int i=1;i<9;i++){float d=float(i)*2.6;sh=min(sh,1.-smoothstep(0.,4.,ht(p+L.xy/length(L.xy)*d)-h-d*.62));}' +
    'float f=fbm(p*.004),g=fbm(p*.03),mi=fbm(p*.22);vec3 c=mix(vec3(.27,.32,.14),vec3(.45,.41,.23),smoothstep(.3,.7,f+.35*(g-.5)));c*=.82+.36*mi;' +
    'vec2 q=p/235.;q+=.10*vec2(vn(q*2.),vn(q*2.+7.));vec2 i=floor(q);float d1=9.,d2=9.;vec2 id=i;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 k=i+vec2(x,y);vec2 r=k+.5+.7*(h2(k)-.5)-q;float d=max(abs(r.x),abs(r.y))*.6+.4*length(r);if(d<d1){d2=d1;d1=d;id=k;}else d2=min(d2,d);}' +
    'float t=h1(id+2.2),an=h1(id+8.8)*3.14,fm=smoothstep(.36,.46,h1(id+4.4)+.25*(1.-war)-war*2.)*step(a.r,.12)*(1.-smoothstep(.1,.35,wood(p)));vec3 fc=t<.24?vec3(.62,.52,.25):t<.45?vec3(.33,.42,.15):t<.62?vec3(.37,.27,.17):t<.82?vec3(.24,.35,.13):vec3(.55,.5,.33);' +
    'float st=sin(dot(p,vec2(cos(an),sin(an)))*(t<.62&&t>.45?.9:.62))*.5+.5;fc*=.8+.28*st+.25*(mi-.5)+.3*(g-.5);c=mix(c,fc,fm*smoothstep(.02,.05,d2-d1));c*=mix(1.,.72,fm*(1.-smoothstep(.02,.055,d2-d1)));' +
    'float w=wood(p)*(1.-smoothstep(.2,.45,war));float tr=max(max(tree(p,17.,.92*w*step(a.r,.12)),tree(p+40.,27.,.55*w*step(a.r,.12))),tree(p+90.,15.,.05*(1.-w)*step(a.r,.05)*step(b.r,.36)*step(war,.3)));vec3 tc=mix(vec3(.10,.17,.07),vec3(.22,.29,.10),fbm(p*.02+7.))*(.75+.5*mi);c=mix(c,tc*.8,w*.7);c=mix(c,tc,smoothstep(.2,1.6,tr));' +
    'vec3 mud=mix(vec3(.25,.20,.15),vec3(.38,.31,.22),g)*(.72+.55*mi);float wm=smoothstep(.12,.55,war+.35*(g-.5));c=mix(c,mud,wm);c*=1.-.55*smoothstep(.55,.95,war+.5*(fbm(p*.018+3.)-.5));c=mix(c,vec3(.10,.085,.07),b.g*.85);' +
    'float br=1.-smoothstep(.42,.62,war+.5*(g-.5));float rd=smoothstep(.42,.58,a.r)*br,sd=smoothstep(.06,.3,a.r)*mix(.35,1.,br);c=mix(c,vec3(.47,.43,.35)*(.85+.3*mi),sd*(1.-rd)*.85);c=mix(c,vec3(.17,.175,.19)*(.85+.3*mi),rd);c=mix(c,vec3(.72,.70,.62),b.b*step(.5,sin(p.x*.16+p.y*.16)*.5+.72)*rd*.75);' +
    'n=normalize(mix(n,vec3(0,0,1),sd*.9));sh=mix(sh,1.,.0);float li=max(0.,dot(n,L));vec3 lit=c*(vec3(1.34,1.19,1.0)*li*sh*1.15+vec3(.28,.38,.52)*.66);' +
    'float s=b.r+.10*(fbm(p*.012)-.5)+.02*(mi-.5);float land=1.-smoothstep(.49,.505,s);vec3 beach=vec3(.80,.70,.49)*(.85+.3*mi);lit=mix(lit,beach,smoothstep(.435,.465,s));' +
    'vec3 sea=mix(vec3(.17,.47,.50),vec3(.035,.13,.22),smoothstep(.5,.8,s));sea=mix(sea,vec3(.62,.72,.68),smoothstep(.535,.505,s)*.7);o=vec4(mix(sea,lit,land),land*.75+.25*(1.-smoothstep(.5,.75,s)));}';
  const FS_VIEW = '#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D uG,uN;uniform vec2 uW;uniform float uT;' +
    'void main(){vec4 g=texture(uG,v/uW);vec3 c=g.rgb;if(g.a<.5){vec2 q=v/310.;float a=texture(uN,q+vec2(uT*.012,uT*.007)).r,b=texture(uN,q*1.7-vec2(uT*.010,-uT*.013)).r,k=a*b;c*=.8+.75*k;c+=vec3(1.,.78,.5)*smoothstep(.36,.46,k)*.30;}o=vec4(c,1);}';
  const VS_Q = '#version 300 es\nprecision highp float;in vec2 aP;in vec2 aU;in vec4 aC;in vec2 aK;uniform vec4 uC;uniform vec2 uS;out vec2 u;out vec4 c;flat out vec2 k;void main(){vec2 d=aP-uC.xy;d=mat2(cos(uC.w),sin(uC.w),-sin(uC.w),cos(uC.w))*d*uC.z;gl_Position=vec4(d.x/uS.x*2.,-d.y/uS.y*2.,0,1);u=aU;c=aC;k=aK;}';
  // kinds: 0 picture, 1 its shadow, 2 glow, 3 smoke, 4 ring, 5 streak; everything premultiplied, light adds
  const FS_Q = '#version 300 es\nprecision highp float;in vec2 u;in vec4 c;flat in vec2 k;out vec4 o;uniform sampler2D uI,uN;void main(){int t=int(k.x+.5);' +
    'if(t==0){vec4 q=texture(uI,u,-.4);vec3 g=q.rgb*c.rgb;if(k.y>.5){float e=textureLod(uI,u,5.5).a+.5*(texture(uN,u*3.).r-.5);float f=smoothstep(.45,.85,e);float l=dot(g,vec3(.3,.59,.11));g=mix(vec3(l),g,g.g>max(g.r,g.b)*1.04?.42:.7);g=g*(.42+.50*g)*(.72+.50*texture(uN,u*2.1).r);q.a*=f;g*=f;}o=vec4(g,q.a)*c.a;return;}if(t==1){o=vec4(0,0,0,textureLod(uI,u,2.).a*c.a);return;}vec2 p=u*2.-1.;float r=length(p);' +
    'if(t==2){float g=max(0.,1.-r);g=g*g*(.55+.45*g)+.9*exp(-r*r*40.)*step(r,1.);o=vec4(c.rgb*c.a*g,0);return;}' +
    'if(t==3){float n=texture(uN,u*.42+k.y*vec2(.37,.71)).r,m=texture(uN,u*.95-k.y*vec2(.13,.57)).r;float a=smoothstep(1.,.15,r+.75*(.62-n)+.35*(.5-m));a*=c.a;float l=clamp(.62+(n-.5)*1.5-(p.x+p.y)*.28,0.,1.6);o=vec4(c.rgb*l*a,a);return;}' +
    'if(t==4){float g=exp(-pow((r-.82)*14.,2.));o=vec4(c.rgb*c.a*g,0);return;}float g=(1.-abs(p.y))*(1.-abs(p.y))*smoothstep(-1.,.8,p.x)*step(p.x,.97);o=vec4(c.rgb*c.a*g,0);}';
  // shadows of the clouds, the clouds, then the picture like a film: depth of field, glow, colours, a sweep of light, grain
  const FS_CLOUD = '#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D uN;uniform vec4 uC;uniform vec2 uS;uniform float uT,uK;void main(){vec2 d=(v-.5)*uS*vec2(1,-1)/uC.z;d=mat2(cos(uC.w),-sin(uC.w),sin(uC.w),cos(uC.w))*d;' +
    'vec2 w=(uC.xy*(uK>.5?1.5:1.)+d*(uK>.5?.8:1.))/2300.+vec2(uT*.0046,uT*.0016);float n=.6*texture(uN,w).r+.27*texture(uN,w*2.3+.3).r+.13*texture(uN,w*5.1+.7).r;float a=smoothstep(.55,.78,n);' +
    'if(uK<.5){o=vec4(0,0,0,a*.46);return;}float l=.6*texture(uN,w+vec2(.006,.008)).r+.27*texture(uN,(w+vec2(.006,.008))*2.3+.3).r+.13*n;a=smoothstep(.6,.86,n)*.62;vec3 c=mix(vec3(.30,.34,.41),vec3(1.,.80,.58),clamp(.45+(n-l)*7.,0.,1.));o=vec4(c*a,a);}';
  const FS_POST = '#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D uI;uniform vec2 uS;uniform float uT,uM;' + NOISE +
    'void main(){vec2 d=v-.5;float as=uS.x/uS.y;float f=smoothstep(.30,.75,length(d*vec2(as*.62,1.)))*1.6;f=max(f,uM*3.2*smoothstep(.40,.06,v.x));vec3 c=textureLod(uI,v,f*.7).rgb;if(f>.2){c=.4*c;for(int i=0;i<4;i++){float a=float(i)*1.571+.7;c+=.15*textureLod(uI,v+vec2(cos(a),sin(a))*f*2.2/uS,f).rgb;}}' +
    'vec3 b=.34*textureLod(uI,v,3.5).rgb+.33*textureLod(uI,v,5.).rgb+.33*textureLod(uI,v,6.3).rgb;c+=max(vec3(0),b-.36)*vec3(1.25,.9,.6)*.9;c.g-=smoothstep(.4,.85,c.r)*smoothstep(.08,.35,c.g-c.b)*max(0.,c.g-.70*c.r);' +
    'float s=v.x*.8+v.y*.45-fract(uT*.021)*2.6+.6;c*=1.+.42*exp(-s*s*26.)*vec3(1.,.82,.6);' +
    'float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.84);c*=mix(vec3(.46,.70,.98),vec3(1.10,.98,.84),smoothstep(.04,.52,l));c*=.90;c=min(c*(1.+c*.35)/(1.+c*.62),1.);c=mix(c,c*c*(3.-2.*c),.42);' +
    'float vg=1.-.80*smoothstep(.28,.98,length(d*vec2(1.12,1.)));c*=vg;c*=mix(1.,mix(.26,1.,smoothstep(.02,.52,v.x)),uM);c*=mix(1.,.62,uM*smoothstep(.2,.0,v.y));c+=(h1(v*uS+fract(uT)*61.)-.5)*.022;o=vec4(c,1);}';

  function plans() {
    const S = 0.5, mk = function () { const c = document.createElement('canvas'); c.width = WW * S; c.height = WH * S; const x = c.getContext('2d'); x.scale(S, S); x.fillStyle = '#000'; x.fillRect(0, 0, WW, WH); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round'; return [c, x]; };
    const line = function (x, P, w, col, blur, wob) {
      x.save(); x.filter = blur ? 'blur(' + blur * S + 'px)' : 'none'; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(P[0][0], P[0][1]);
      if (wob) { let n = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, m = Math.round(L / 24); for (let k = 1; k <= m; k++) { const s = (n++ % 4 < 2 ? 1 : -1) * wob; x.lineTo(a[0] + (b[0] - a[0]) * k / m + nx * s, a[1] + (b[1] - a[1]) * k / m + ny * s); } } }
      else for (let i = 1; i < P.length; i++) { const b = P[i], c = P[i + 1]; if (c) x.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2); else x.lineTo(b[0], b[1]); }
      x.stroke(); x.restore();
    };
    const blob = function (x, bx, by, r, col) { const g = x.createRadialGradient(bx, by, 0, bx, by, r); g.addColorStop(0, col); g.addColorStop(0.5, col); g.addColorStop(1, '#000'); x.fillStyle = g; x.beginPath(); x.arc(bx, by, r, 0, 7); x.fill(); };
    const a = mk(), b = mk();
    for (const r of ROADS) { line(a[1], r, 30, 'rgb(70,0,0)', 5); line(a[1], r, 20, 'rgb(185,0,0)', 0); line(b[1], r, 2.6, 'rgb(0,0,255)', 0); }
    for (const w of [[1010, 330, 330], [420, 420, 420], [2480, 260, 300], [820, 1180, 230], [3060, 860, 260], [240, 1880, 300], [1740, 1010, 150], [2880, 40, 260], [1950, 60, 200], [1080, 960, 190]]) blob(a[1], w[0], w[1], w[2], 'rgb(0,205,0)');
    line(a[1], FRONT, 330, 'rgb(0,0,150)', 70); line(a[1], FRONT, 130, 'rgb(0,0,120)', 40);
    for (const f of FIRES) if (f[1] < 1300) blob(a[1], f[0], f[1], 90, 'rgb(0,0,90)');
    const off = function (d) { return FRONT.map(function (p) { return [p[0], p[1] + d]; }); };
    line(b[1], off(-62), 5, 'rgb(0,200,0)', 0, 9); line(b[1], off(66), 5, 'rgb(0,200,0)', 0, 9); line(b[1], off(-112), 4, 'rgb(0,150,0)', 0, 7);
    // the sea: a soft edge, the coast lies at the half
    const x = b[1]; x.save(); x.filter = 'blur(' + 95 * S + 'px)'; x.fillStyle = 'rgb(255,0,0)'; x.beginPath(); x.moveTo(1980, 2500); x.bezierCurveTo(2120, 1990, 2440, 1900, 2560, 1690); x.bezierCurveTo(2700, 1440, 3130, 1420, 3300, 1080); x.bezierCurveTo(3420, 850, 3700, 700, 4000, 700); x.lineTo(4000, 2500); x.fill(); x.restore();
    return [a[0], b[0]];
  }
  // a jet, a tank and a truck from above, nose to the right, painted with a few shapes
  function paint(kind) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), poly = function (P, f) { x.fillStyle = f; x.beginPath(); P.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); };
    c.width = 256; c.height = kind === 'jet' ? 256 : 128;
    const g = function (y0, y1, a, b) { const q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
    if (kind === 'jet') {
      const up = function (P) { return P.map(function (p) { return [p[0], 256 - p[1]]; }); }, half = function (P, a, b) { poly(P, a); poly(up(P), b); };
      half([[168, 122], [96, 22], [66, 22], [84, 122]], '#8b97a3', '#5f6973'); half([[72, 124], [40, 74], [20, 74], [30, 124]], '#848f9b', '#59636d');
      poly([[250, 128], [214, 118], [160, 110], [60, 112], [22, 118], [22, 138], [60, 144], [160, 146], [214, 138]], g(108, 148, '#c2ccd5', '#5b646d'));
      half([[90, 112], [52, 102], [34, 104], [36, 116]], '#6f7a85', '#4d565f'); poly([[212, 128], [196, 120], [168, 121], [158, 128], [168, 135], [196, 136]], g(119, 137, '#5a86a8', '#152330'));
      x.fillStyle = '#23282d'; x.fillRect(14, 117, 12, 9); x.fillRect(14, 130, 12, 9); x.strokeStyle = 'rgba(20,26,32,.5)'; x.lineWidth = 1.5; for (const l of [[120, 60, 130, 118], [100, 40, 104, 116], [120, 196, 130, 138], [100, 216, 104, 140]]) { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); }
    } else if (kind === 'tank') {
      x.fillStyle = '#23251d'; x.fillRect(40, 26, 150, 20); x.fillRect(40, 82, 150, 20); x.fillStyle = '#3c3f31'; for (let i = 42; i < 190; i += 8) { x.fillRect(i, 27, 3, 18); x.fillRect(i, 83, 3, 18); }
      poly([[186, 38], [198, 52], [198, 78], [186, 90], [38, 90], [38, 38]], g(36, 92, '#7d805c', '#4b4e37')); x.fillStyle = '#3a3d2c'; x.fillRect(42, 46, 26, 36); poly([[148, 46], [156, 56], [156, 74], [148, 84], [92, 84], [82, 74], [82, 54], [92, 46]], g(44, 86, '#959870', '#54573f')); x.fillStyle = '#5f6247'; x.fillRect(150, 61, 88, 7); x.fillRect(228, 59, 16, 11); x.fillStyle = '#34372a'; x.beginPath(); x.arc(112, 58, 8, 0, 7); x.fill();
    } else {
      x.fillStyle = '#1f211c'; x.fillRect(48, 34, 26, 60); x.fillRect(92, 34, 22, 60); x.fillRect(186, 34, 24, 60); poly([[44, 38], [160, 38], [160, 90], [44, 90]], g(38, 90, '#8a8560', '#5a573e')); x.fillStyle = 'rgba(30,30,20,.35)'; for (let i = 62; i < 160; i += 20) x.fillRect(i, 38, 3, 52); poly([[166, 40], [212, 42], [218, 52], [218, 76], [212, 86], [166, 88]], g(38, 90, '#777a58', '#45482f')); x.fillStyle = '#1b2a36'; x.fillRect(196, 47, 10, 34);
    }
    return c;
  }

  Z.Szene = function (cv) {
    const S = { quiet: false, menu: 1, ready: false, frames: 0 }; let gl = null, raf = 0, timer = 0, on = false, bake = null, t0 = 0, last = 0;
    let P = {}, T = {}, buf = null, quad = null, fbo = null, W = 0, H = 0, seed = 7, wantMenu = 1;
    const A = new Float32Array(6 * 10 * 1400); let n = 0;
    const rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    function prog(vs, fs) { const p = gl.createProgram(); for (const q of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } ['p', 'aP', 'aU', 'aC', 'aK'].forEach(function (a, i) { gl.bindAttribLocation(p, a === 'p' ? 0 : i - 1, a); }); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p: p, u: u }; }
    function tex(src, w, h, o) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); o = o || {}; if (src) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const wr = o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip === false ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); if (src && o.mip !== false) gl.generateMipmap(gl.TEXTURE_2D); return t;
    }
    // soft noise that repeats, for smoke, clouds and waves
    function noiseTex() {
      const N = 256, d = new Uint8Array(N * N * 4), f = new Float32Array(N * N); let lo = 9, hi = -9;
      for (let o = 0, a = 1, c = 4; o < 6; o++, a *= 0.55, c *= 2) { const g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = rnd(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * c, v = y / N * c, i = u | 0, j = v | 0, s = u - i, t = v - j, fx = s * s * (3 - 2 * s), fy = t * t * (3 - 2 * t), i2 = (i + 1) % c, j2 = (j + 1) % c; f[y * N + x] += a * ((g[j * c + i] * (1 - fx) + g[j * c + i2] * fx) * (1 - fy) + (g[j2 * c + i] * (1 - fx) + g[j2 * c + i2] * fx) * fy); } }
      for (const q of f) { lo = Math.min(lo, q); hi = Math.max(hi, q); } for (let i = 0; i < f.length; i++) { const q = (f[i] - lo) / (hi - lo) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q; d[i * 4 + 3] = 255; }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.generateMipmap(gl.TEXTURE_2D); return t;
    }
    const bind = function (i, t, u) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); };
    function full(p) { gl.bindBuffer(gl.ARRAY_BUFFER, quad); for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); void p; }
    function put(x, y, w, h, a, r, g, b, al, kind, sd) {
      if (n >= 1400) return; const c = Math.cos(a) , s = Math.sin(a), v = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; let o = n * 60;
      for (const q of v) { const dx = q[0] * w / 2, dy = q[1] * h / 2; A[o++] = x + dx * c - dy * s; A[o++] = y + dx * s + dy * c; A[o++] = q[0] * 0.5 + 0.5; A[o++] = q[1] * 0.5 + 0.5; A[o++] = r; A[o++] = g; A[o++] = b; A[o++] = al; A[o++] = kind; A[o++] = sd || 0; } n++;
    }
    function flush(t) {
      if (!n) return; const p = P.q; gl.useProgram(p.p); gl.uniform4f(p.u.uC, cam.x, cam.y, cam.z, cam.a); gl.uniform2f(p.u.uS, W, H); bind(0, t || T.noise, p.u.uI); bind(1, T.noise, p.u.uN); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, A.subarray(0, n * 60));
      [[2, 0], [2, 8], [4, 16], [2, 32]].forEach(function (q, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q[0], gl.FLOAT, false, 40, q[1]); }); gl.drawArrays(gl.TRIANGLES, 0, n * 6); n = 0;
    }
    const cam = { x: 0, y: 0, z: 1, a: 0 };
    function init() {
      gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return false;
      const x = gl.getExtension('WEBGL_debug_renderer_info'), name = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; S.card = name; if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name) && !S.force) S.quiet = true;
      P = { ground: prog(VS, FS_GROUND), view: prog(VS_V, FS_VIEW), q: prog(VS_Q, FS_Q), cloud: prog(VS, FS_CLOUD), post: prog(VS, FS_POST) };
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, A.byteLength, gl.DYNAMIC_DRAW);
      T.noise = noiseTex(); const pl = plans(); T.a = tex(pl[0], 0, 0, { mip: false }); T.b = tex(pl[1], 0, 0, { mip: false });
      const k = S.quiet || Z.guete === 'low' ? 0.5 : Z.guete === 'high' ? 1.5 : 1.1, max = gl.getParameter(gl.MAX_TEXTURE_SIZE), s = Math.min(k, max / WW); bake = { w: Math.round(WW * s), h: Math.round(WH * s), s: s, i: 0, step: S.quiet ? 700 : 600 }; T.ground = tex(null, bake.w, bake.h);
      T.jet = tex(paint('jet'), 0, 0, { pre: true }); T.tank = tex(paint('tank'), 0, 0, { pre: true }); T.truck = tex(paint('truck'), 0, 0, { pre: true }); bake.f = gl.createFramebuffer(); S.places = []; return true;
    }
    // the camera's view of the ground: the rectangle turned, so it gets its own corners
    const VS_V = '#version 300 es\nprecision highp float;in vec2 p;uniform vec4 uC;uniform vec2 uS;out vec2 v;void main(){vec2 d=p*.5*uS*vec2(1,-1)/uC.z;v=uC.xy+mat2(cos(uC.w),-sin(uC.w),sin(uC.w),cos(uC.w))*d;gl_Position=vec4(p,0,1);}';
    // a piece of the ground per picture, so nothing stands still while it is computed
    function bakeStep() {
      const b = bake, cx = Math.ceil(b.w / b.step), cy = Math.ceil(b.h / b.step), i = b.i++, x = (i % cx) * b.step, y = ((i / cx) | 0) * b.step, w = Math.min(b.step, b.w - x), h = Math.min(b.step, b.h - y), p = P.ground;
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.ground, 0); gl.disable(gl.BLEND); gl.viewport(x, y, w, h); gl.useProgram(p.p); gl.uniform4f(p.u.uR, x / b.s, y / b.s, w / b.s, h / b.s); gl.uniform2f(p.u.uW, WW, WH); bind(0, T.a, p.u.uA); bind(1, T.b, p.u.uB); full();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); S.part = Math.min(1, b.i / (cx * cy));
      if (b.i >= cx * cy) { gl.bindTexture(gl.TEXTURE_2D, T.ground); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(b.f); bake = null; }
    }
    // the pictures of the pack, as they come in
    let wanted = null;
    function pictures() {
      if (!wanted) { const B = Z.paket.bilder; wanted = []; for (const q of PLACES) { const nm = q[0].find(function (k) { return B[k]; }); if (nm) wanted.push({ b: B[nm], x: q[1], y: q[2], s: q[3], a: q[4] * Math.PI / 180, t: null }); } }
      const L = G.ui && G.ui.COLORS, c = L && L[G.ui.cfg.color] || [72, 118, 176]; let open = 0;
      for (const w of wanted) { if (w.t || w.bad) continue; const im = Z.image(w.b.f + '.webp'), own = w.b.own ? Z.image(w.b.f + '.own.webp') : null; if (!im || (w.b.own && !own)) { open++; continue; } try { const k = Math.min(1, (Z.guete === 'low' || S.quiet ? 900 : 2048) / im.width); w.w = im.width * w.s; w.h = im.height * w.s; w.t = tex(Z.mix(im, own, { r: c[0], g: c[1], b: c[2] }, Math.round(im.width * k), Math.round(im.height * k)), 0, 0, { pre: true }); w.at = performance.now(); } catch (e) { w.bad = true; } break; }
      S.places = wanted; S.open = open; return open;
    }
    function size() {
      const d = Math.min(2, globalThis.devicePixelRatio || 1) * (S.quiet ? 0.75 : Z.guete === 'low' ? 0.6 : Z.guete === 'medium' ? 0.8 : 1), w = Math.max(2, Math.round(cv.clientWidth * d)), h = Math.max(2, Math.round(cv.clientHeight * d)); if (w === W && h === H && fbo) return;
      W = cv.width = w; H = cv.height = h; if (T.scene) gl.deleteTexture(T.scene); T.scene = tex(null, w, h); gl.generateMipmap(gl.TEXTURE_2D); if (!fbo) fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.scene, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    // jet, tank, truck and ships from the 3D models of the pack, once they are there; until then the painted ones (and no ships)
    const MODELS = [['jet', ['fighter3', 'fighter2', 'fighter', 'fighter1', 'jet'], 256], ['tank', ['tank2', 'tank1', 'tank'], 128], ['truck', ['ctruck', 'truck'], 128], ['ship', ['war3', 'war4', 'war2', 'war1'], 512], ['ship2', ['war1', 'war2', 'trade1', 'war4'], 512]]; let models = null;
    function units() {
      if (!Z.draw || !Z.unitLen) return 0; if (!models) models = MODELS.map(function (m) { const nm = m[1].find(function (q) { return Z.unitLen(q) > 0; }); return nm ? { k: m[0], n: nm, w: m[2], q: 0 } : null; }).filter(Boolean);
      const L = G.ui && G.ui.COLORS, c = L && L[G.ui.cfg.color] || [72, 118, 176]; let open = 0;
      for (const m of models) {
        if (m.ok || m.q > 400) continue; m.q++; const e = document.createElement('canvas'); e.width = m.w; e.height = m.w / 2; const l = Z.unitLen(m.n), U = m.w * 0.9 / l, x = e.getContext('2d');
        try { if (!Z.draw(x, m.n, m.w / 2, m.w / 4, 0, U, { r: c[0], g: c[1], b: c[2] }, 1)) { open++; continue; } if (T[m.k]) gl.deleteTexture(T[m.k]); T[m.k] = tex(e, 0, 0, { pre: true }); m.ok = true; S.models = (S.models || 0) + 1; } catch (q) { m.ok = true; }
      }
      return open;
    }
    const real = function (k) { return !!models && models.some(function (m) { return m.k === k && m.ok; }); };
    // where something stands on a road or on the front after s units
    const along = function (P2, s) { for (let i = 1; i < P2.length; i++) { const a = P2[i - 1], b = P2[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L || i === P2.length - 1) { const k = Math.min(1, s / L); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; } s -= L; } };
    const len = function (P2) { let s = 0; for (let i = 1; i < P2.length; i++) s += Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]); return s; };
    const hash = function (i) { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
    function draw(t) {
      size(); S.menu += (wantMenu - S.menu) * 0.06; if (S.quiet) S.menu = wantMenu;
      const z = H / VH; cam.x = 1850 + Math.sin(t * 0.043) * 250; cam.y = 1090 + Math.sin(t * 0.031 + 1) * 105; cam.a = Math.sin(t * 0.024 + 0.5) * 0.05; cam.z = z * (1.045 + 0.045 * Math.sin(t * 0.037)); const half = W / 2 / cam.z + 90; if (half > WW / 2) cam.z = W / (WW - 180); cam.x = Math.min(Math.max(cam.x, Math.min(half, WW / 2)), Math.max(WW - half, WW / 2));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
      let p = P.view; gl.useProgram(p.p); gl.uniform4f(p.u.uC, cam.x, cam.y, cam.z, cam.a); gl.uniform2f(p.u.uS, W, H); gl.uniform2f(p.u.uW, WW, WH); gl.uniform1f(p.u.uT, t); bind(0, T.ground, p.u.uG); bind(1, T.noise, p.u.uN); full();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const now = performance.now();
      for (const w of S.places) if (w.t) { const al = S.quiet ? 1 : Math.min(1, (now - w.at) / 900); put(w.x, w.y, w.w, w.h, w.a, 1.04, 1, 0.95, al, 0, 1); flush(w.t); }
      // warships off the coast, each with its wake
      for (const c of [['ship', 0, 11, 330, 0.12], ['ship2', 0, 9, 220, 0.42], ['ship', 1, -8, 300, 0.5]]) {
        if (!real(c[0])) continue; const L = len(SEA[c[1]]), at = (((t * c[2] / L + c[4]) % 1) + 1) % 1 * L, q = along(SEA[c[1]], at), f = along(SEA[c[1]], Math.min(L, at + 160)), a = Math.atan2(f[1] - q[1], f[0] - q[0]) + (c[2] < 0 ? Math.PI : 0), l = c[3], dx = Math.cos(a), dy = Math.sin(a), al = Math.min(1, at / 200, (L - at) / 200);
        for (let j = 0; j < 12; j++) { const d = l * (0.30 + j * 0.13), w = l * (0.12 + j * 0.022); put(q[0] - dx * d, q[1] - dy * d, l * 0.26, w, a + hash(j) * 0.2, 0.72, 0.82, 0.84, 0.42 * al * (1 - j / 12), 3, j * 1.7 + c[1]); }
        for (const s of [-1, 1]) for (let j = 0; j < 7; j++) { const d = l * (-0.40 + j * 0.15), w = l * (0.05 + j * 0.035); put(q[0] - dx * d - dy * s * w, q[1] - dy * d + dx * s * w, l * 0.16, l * 0.07, a + s * 0.25 + Math.PI, 0.8, 0.88, 0.9, 0.38 * al * (1 - j / 7), 3, j * 2.3 + s); }
        flush(); put(q[0] + 9, q[1] + 10, l, l / 2, a, 0, 0, 0, 0.45 * al, 1); flush(T[c[0]]); put(q[0], q[1], l, l / 2, a, 1.02, 1, 0.96, al, 0); flush(T[c[0]]);
      }
      // columns on the roads
      for (const c of [[0, 'tank', 9, 62, 26], [1, 'truck', 7, 74, 34], [3, 'tank', 6, 60, 22], [4, 'truck', 6, 70, 30], [5, 'tank', 5, 58, 18]]) {
        const R = ROADS[c[0]], L = len(R), tx = T[c[1]]; for (const sh of [1, 0]) { for (let i = 0; i < c[2]; i++) { const q = along(R, (t * c[4] + i * c[3] + c[0] * 200) % L), hh = 21; if (sh) put(q[0] + 3, q[1] + 3.5, 42, hh, q[2], 0, 0, 0, 0.5, 1); else put(q[0], q[1], 42, hh, q[2], 0.95, 0.92, 0.85, 1, 0); } flush(tx); }
        for (let i = 0; i < c[2]; i++) { const q = along(R, (t * c[4] + i * c[3] + c[0] * 200) % L); put(q[0] + Math.cos(q[2]) * 40, q[1] + Math.sin(q[2]) * 40, 62, 40, q[2], 1, 0.82, 0.5, 0.30, 2); }
      }
      // street lights of the towns
      for (const w of S.places) if (w.t && w.w > 700) for (let i = 0; i < 46; i++) { const a = hash(i + w.x) * 6.28, r = Math.sqrt(hash(i * 3 + w.y)) * w.w * 0.36, f = 0.75 + 0.25 * Math.sin(t * (1 + hash(i) * 2) + i); put(w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, 46, 46, 0, 1, 0.68, 0.32, 0.42 * f, 2); }
      flush();
      p = P.cloud; const clouds = function (k) { gl.useProgram(p.p); gl.uniform4f(p.u.uR, 0, 0, 1, 1); gl.uniform4f(p.u.uC, cam.x, cam.y, cam.z, cam.a); gl.uniform2f(p.u.uS, W, H); gl.uniform1f(p.u.uT, t); gl.uniform1f(p.u.uK, k); bind(0, T.noise, p.u.uN); full(); };
      clouds(0);
      // the front: flashes on both sides, shells between them, hits with a ring and a puff
      const FL = len(FRONT), fx = Z.fxStaerke === undefined ? 1 : Z.fxStaerke;
      for (let i = 0; i < 15; i++) {
        const T0 = 2.6 + hash(i) * 3.4, u = t / T0 + hash(i + 50), k = Math.floor(u), f = (u - k) * T0, s = hash(i * 7 + k * 1.7) * FL, q = along(FRONT, s), side = hash(i + k * 3.1) > 0.5 ? 1 : -1, x0 = q[0] + (hash(k + i) - 0.5) * 160, y0 = q[1] + side * (110 + 130 * hash(k * 2 + i)), x1 = q[0] + (hash(k * 5 + i) - 0.5) * 200, y1 = q[1] - side * (40 + 80 * hash(k * 4 + i));
        if (f < 0.12) { const g = 1 - f / 0.12; put(x0, y0, 190, 190, 0, 1, 0.72, 0.36, 1.1 * g * fx, 2); }
        const fl = 0.55; if (f > 0.04 && f < fl) { const g = (f - 0.04) / (fl - 0.04), a = Math.atan2(y1 - y0, x1 - x0); put(x0 + (x1 - x0) * g, y0 + (y1 - y0) * g, 58, 6, a, 1, 0.75, 0.4, 1.2 * fx, 5); }
        if (f >= fl) { const g = f - fl; if (g < 0.5) { const e = 1 - g / 0.5; put(x1, y1, 260 * (0.6 + g), 260 * (0.6 + g), 0, 1, 0.6, 0.25, 1.5 * e * e * fx, 2); put(x1, y1, 60 + g * 420, 60 + g * 420, 0, 1, 0.85, 0.65, 0.35 * e * fx, 4); } const e = Math.min(1, g / 2.4); for (let j = 0; j < 3; j++) put(x1 + g * 13 + (hash(j + i) - 0.5) * 40, y1 + g * 7 + (hash(j + i + 9) - 0.5) * 34, 60 + 105 * Math.sqrt(e), 60 + 105 * Math.sqrt(e), j + i, 0.42 - 0.1 * j, 0.36 - 0.08 * j, 0.30 - 0.06 * j, 0.75 * (1 - e) * (1 - e), 3, i * 3.1 + j); }
      }
      // fires with their columns of smoke, drifting with the wind and growing as they come up to the camera
      for (let i = 0; i < FIRES.length; i++) {
        const F = FIRES[i], b = F[2], fk = 0.75 + 0.25 * Math.sin(t * 9 + i) * Math.sin(t * 5.3 + i * 2); put(F[0], F[1], 330 * b, 330 * b, 0, 1, 0.42, 0.13, 0.62 * fk * fx, 2);
        for (let j = 0; j < 6; j++) { const u = (t * (1.1 + hash(j)) + hash(i * 9 + j)) % 1, a = hash(i + j * 3) * 6.28; put(F[0] + Math.cos(a) * 16 * b + u * 14, F[1] + Math.sin(a) * 12 * b + u * 8, 34 * b * (1 - u * 0.5), 34 * b * (1 - u * 0.5), 0, 1, 0.62 - 0.3 * u, 0.2 - 0.1 * u, 1.1 * (1 - u), 2); }
        const N = 30, life = 17; for (let j = 0; j < N; j++) { const u = (t / life + j / N + hash(i) * 0.7) % 1, w = hash(i * 13 + j), d = 24 + u * 430 * b, g = Math.min(1, u * 9) * (1 - u) * (1 - u * 0.35), hot = Math.max(0, 1 - u * 6), c = 0.20 + 0.42 * u, sz = (50 + 260 * Math.pow(u, 0.8)) * b; put(F[0] + d * 0.92 + (w - 0.5) * 80 * u + u * u * 60, F[1] + d * 0.40 + (hash(i + j * 5) - 0.5) * 64 * u, sz, sz, w * 6.28 + t * 0.03, c * 1.04 + 0.85 * hot, c * 0.96 + 0.30 * hot, c * 0.93 + 0.05 * hot, 0.95 * g, 3, w * 9 + i); }
      }
      flush();
      // two pairs of jets cross the picture
      const rj = real('jet'), jl = rj ? 210 : 150, jh = rj ? jl / 2 : 150, jm = rj ? 0.92 : 0.64;
      for (let i = 0; i < 2; i++) {
        const per = 19 + i * 7, u = ((t + i * 9.5) % per) / 7.5, k = Math.floor((t + i * 9.5) / per); if (u > 1) continue; const a = i ? Math.PI * (0.92 + 0.12 * hash(k)) : -0.35 - 0.25 * hash(k), dx = Math.cos(a), dy = Math.sin(a), mx = cam.x + 150 + 300 * (hash(k + 3) - 0.5), my = cam.y + 260 * (hash(k + 5) - 0.5), d = (u - 0.5) * 3900;
        for (let w = 0; w < 2; w++) { const bx = mx + dx * d - dx * 150 * w - dy * 120 * w, by = my + dy * d - dy * 150 * w + dx * 120 * w; put(bx + 95, by + 105, jl, jh, a, 0, 0, 0, 0.42, 1); flush(T.jet); for (const s of [-1, 1]) for (let j = 0; j < 5; j++) put(bx - dx * (78 + j * 95) - dy * s * 5, by - dy * (78 + j * 95) + dx * s * 5, 120, 7 + j * 2, a + Math.PI, 0.75, 0.8, 0.9, 0.16 * (1 - j / 5), 5); put(bx - dx * 70, by - dy * 70, 90, 44, a, 1, 0.55, 0.25, 0.9, 2); put(bx, by, jl, jh, a, jm, jm * 1.03, jm * 1.07, 1, 0); flush(T.jet); }
      }
      clouds(1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, T.scene); gl.generateMipmap(gl.TEXTURE_2D);
      p = P.post; gl.useProgram(p.p); gl.uniform4f(p.u.uR, 0, 0, 1, 1); gl.uniform2f(p.u.uS, W, H); gl.uniform1f(p.u.uT, t); gl.uniform1f(p.u.uM, S.menu); bind(0, T.scene, p.u.uI); full();
      // embers over everything, close to the camera
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const vw = W / cam.z, vh = H / cam.z, c = Math.cos(cam.a), s = Math.sin(cam.a);
      for (let i = 0; i < 70; i++) { const sp = 0.02 + 0.05 * hash(i), fx2 = (hash(i + 1) + t * sp + 0.02 * Math.sin(t * 1.3 + i)) % 1, fy = (hash(i + 7) * 1.2 - t * sp * 0.55 + 0.02 * Math.sin(t + i * 2)) % 1, u = (fx2 - 0.5) * vw, v = ((fy + 1) % 1 - 0.5) * vh, sz = 3.5 + 8 * hash(i + 11) * hash(i + 12), g = (0.45 + 0.55 * Math.sin(t * (2 + hash(i) * 3) + i)) * Math.min(1, fx2 * 8) * Math.min(1, (1 - fx2) * 8); put(cam.x + u * c + v * s, cam.y - u * s + v * c, sz * 2.6, sz * 2.6, 0, 1, 0.5, 0.18, Math.max(0, g) * fx, 2); }
      flush(); gl.disable(gl.BLEND);
    }
    function frame(now) {
      if (!on) return;
      if (!S.quiet) raf = requestAnimationFrame(frame);
      if (document.hidden) { if (S.quiet) timer = setTimeout(function () { frame(performance.now()); }, 1000); return; }
      if (!S.quiet && Z.guete === 'low' && now - last < 30) return; last = now;
      try {
        if (bake) { bakeStep(); if (S.quiet) timer = setTimeout(function () { frame(performance.now()); }, 10); if (bake || !S.quiet) return; return; }
        const open = pictures() + units(); if (!t0) t0 = now; draw(S.quiet ? 14 + Math.floor((now - t0) / 1000) : 14 + (now - t0) / 1000); S.frames++;
        if (!S.ready && !(open && now - t0 < 5000)) { S.ready = true; cv.classList.add('da'); }
        if (S.quiet) { const rest = open > 0; if (rest) timer = setTimeout(function () { frame(performance.now()); }, 60); }   // (then the picture stands still)
      } catch (e) { console.warn('Steam: Titelbild', e.message); S.stop(); }
    }
    S.start = function () { if (on) return; try { if (!init()) return; } catch (e) { console.warn('Steam: Titelbild', e.message); return; } on = true; t0 = 0; wanted = models = null; S.ready = false; if (S.quiet) timer = setTimeout(function () { frame(performance.now()); }, 30); else raf = requestAnimationFrame(frame); };
    S.redraw = function () { if (on && S.quiet && !bake && wanted) { try { draw(20); } catch (e) { /* the picture stays */ } } };
    S.view = function (m) { wantMenu = m; S.redraw(); };
    // stand still (the loading screen: the processor belongs to the game), the last picture stays
    S.hold = function () { on = false; cancelAnimationFrame(raf); clearTimeout(timer); };
    S.stop = function () { S.hold(); if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } gl = null; T = {}; P = {}; fbo = null; bake = null; W = H = 0; cv.classList.remove('da'); };
    return S;
  };
})();
