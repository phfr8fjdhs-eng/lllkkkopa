import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm';
import {buildRoom,buildDesk,buildChair} from './room.js';
import {EMO,GEST,DESK} from './poses.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const noise=(t,s)=>(Math.sin(t*1.0+s*7.1)+.6*Math.sin(t*1.73+s*3.3)+.35*Math.sin(t*3.11+s*1.7))/1.95;
class Spring{constructor(v,w=10,z=.85){this.v=[...v];this.d=v.map(()=>0);this.w=w;this.z=z}step(tg,dt,w=this.w){const n=4,h=dt/n;for(let k=0;k<n;k++)for(let i=0;i<this.v.length;i++){this.d[i]+=(w*w*(tg[i]-this.v[i])-2*this.z*w*this.d[i])*h;this.v[i]+=this.d[i]*h}return this.v}}
const C={};let G;

function patchTee(img){const c=document.createElement('canvas');c.width=c.height=2048;const g=c.getContext('2d');g.drawImage(img,0,0,2048,2048);const k=2048/900;g.save();g.scale(k,k);
  // cover choker with skin
  const sk=g.createLinearGradient(0,20,0,115);sk.addColorStop(0,'#b0765e');sk.addColorStop(.45,'#b67c64');sk.addColorStop(1,'#cba08c');
  g.fillStyle=sk;g.fillRect(395,20,110,100);g.fillRect(215,76,52,45);g.fillRect(635,76,50,45);
  // tee: crew neck, body colour with soft folds
  const nk=o=>{for(let i=0;i<=40;i++){const x=374+i*3.8;g.lineTo(x,86+o+15*(1-Math.cos(Math.PI*2*i/40)))}};const col='#23202e';g.fillStyle=col;
  g.beginPath();g.moveTo(215,112);g.lineTo(268,112);g.lineTo(300,60);g.lineTo(368,60);nk(0);g.lineTo(532,60);g.lineTo(600,60);g.lineTo(632,112);g.lineTo(685,112);g.lineTo(685,445);g.lineTo(215,445);g.fill();
  g.fillRect(0,455,214.6,392);g.fillRect(685.4,455,215,392);g.fillRect(0,0,214.6,455);g.fillRect(685.4,0,215,455);
  g.lineWidth=7;g.strokeStyle='#37324a';g.beginPath();nk(3);g.stroke();
  g.lineWidth=1;g.strokeStyle='#4b4466';g.beginPath();nk(8);g.stroke();
  g.filter='blur(5px)';for(const[x,y,x2,y2,a]of[[300,170,330,300,.10],[600,170,570,300,.10],[340,300,420,330,.09],[560,300,480,330,.09],[390,340,400,430,.08],[510,340,500,430,.08]]){g.strokeStyle=`rgba(170,150,230,${a})`;g.lineWidth=9;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+x2)/2+12,(y+y2)/2,x2,y2);g.stroke();g.strokeStyle=`rgba(0,0,0,${a*3})`;g.beginPath();g.moveTo(x+12,y);g.quadraticCurveTo((x+x2)/2+24,(y+y2)/2,x2+12,y2);g.stroke()}g.filter='none';
  // own emblem: little hex map with a flag
  const hx=(x,y,r,f)=>{g.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i+Math.PI/6;g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))}g.closePath();g.fillStyle=f;g.fill()};
  const X=450,Y=222,r=15,dx=r*1.8,dy=r*1.56;const cc={'-1,0':'#8b5cf6','0,0':'#a78bfa','1,0':'#22d3ee','-0.5,-1':'#7c3aed','0.5,-1':'#c084fc','-0.5,1':'#6d28d9','0.5,1':'#14b8a6','1.5,-1':'#ec4899','-1.5,1':'#ec4899'};
  for(const q in cc){const[a,b]=q.split(',').map(Number);hx(X+a*dx,Y+b*dy,r*.95,cc[q])}
  g.strokeStyle='#fff';g.lineWidth=2.6;g.lineCap='round';g.beginPath();g.moveTo(X-5,Y+13);g.lineTo(X-5,Y-22);g.stroke();g.fillStyle='#fff';g.beginPath();g.moveTo(X-5,Y-22);g.lineTo(X+17,Y-14);g.lineTo(X-5,Y-6);g.fill();
  g.restore();return c}

function rimPatch(m){if(!m.isMToonMaterial||m.isOutline||m.userData.rim)return;m.userData.rim=1;
  Object.assign(m.uniforms,{uRL:C.uRL,uRR:C.uRR,uRW:{value:C.rimW}});
  m.fragmentShader='uniform vec3 uRL;uniform vec3 uRR;uniform float uRW;\n'+m.fragmentShader.replace('void postCorrection() {',`void postCorrection() {
  #if !defined( FLAT_SHADED ) && !defined( OUTLINE )
  { vec3 rn=normalize(vNormal)*(gl_FrontFacing?1.0:-1.0); vec3 rv=normalize(vViewPosition);
    float f=1.0-clamp(dot(rn,rv),0.0,1.0); float e=smoothstep(uRW,uRW+0.28,f);
    gl_FragColor.rgb += e*(uRL*smoothstep(0.15,0.75,-rn.x+rn.y*0.25)+uRR*smoothstep(0.15,0.75,rn.x+rn.y*0.25))*gl_FragColor.a; }
  #endif`);m.needsUpdate=true}

function buildHeadset(o){const g=new THREE.Group();const dark=new THREE.MeshStandardMaterial({color:0x17151f,roughness:.38,metalness:.35}),pad=new THREE.MeshStandardMaterial({color:0x2a2636,roughness:.85}),wht=new THREE.MeshStandardMaterial({color:0xb9b4cc,roughness:.35,metalness:.05});
  const led=c=>new THREE.MeshBasicMaterial({color:c});C.leds=[led(new THREE.Color(1.1,.35,2.2)),led(new THREE.Color(.2,1.7,1.9))];
  const R=o.w,top=o.top;
  // band: ellipse arc through both cups, over the crown
  const arc=(rx,ry,w,d,mat,a0=.02,a1=.98)=>{const s=new THREE.Shape();const r=Math.min(w,d)*.48;s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);
    const P=[],n=64;for(let i=0;i<=n;i++){const a=Math.PI*lerp(a0,a1,i/n);const ex=.86;P.push(V(Math.sign(Math.cos(a))*rx*Math.pow(Math.abs(Math.cos(a)),ex),ry*Math.pow(Math.sin(a),ex),0))}
    const cr=new THREE.CatmullRomCurve3(P);return new THREE.Mesh(new THREE.ExtrudeGeometry(s,{steps:90,curveSegments:5,extrudePath:cr}),mat)};
  const band=arc(R+.012,top,.012,.036,wht),pads=arc(R+.002,top-.013,.014,.030,pad,.16,.84);g.add(band,pads);
  for(const s of[1,-1]){const c=new THREE.Group();const lathe=(pts,m)=>{const q=new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),48),m);q.rotation.z=-Math.PI/2;return q};
    // profile: radius, distance outward
    c.add(lathe([[0,-.020],[.036,-.020],[.043,-.014],[.043,-.004],[.038,0]],pad));
    c.add(lathe([[.030,-.001],[.0435,-.001],[.0465,.004],[.0465,.013],[.042,.019],[.032,.022],[0,.0225]],wht));
    c.add(lathe([[0,.0232],[.0225,.0232],[.024,.0215]],dark));
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.0285,.0028,12,56),C.leds[s>0?1:0]);ring.rotation.y=Math.PI/2;ring.position.x=.0222;c.add(ring);
    const hexa=new THREE.Mesh(new THREE.CylinderGeometry(.0085,.0085,.0015,6),C.leds[s>0?1:0]);hexa.rotation.z=Math.PI/2;hexa.position.x=.0237;c.add(hexa);
    // yoke
    const y=new THREE.Mesh(new RoundedBoxGeometry(.010,.052,.026,4,.004),dark);y.position.set(.012,.055,0);c.add(y);
    c.scale.set(s*o.cs,o.cs,o.cs);c.position.set(s*(R+.004),0,0);c.rotation.z=s*.07;c.rotation.y=-s*.10;c.traverse(q=>{if(q.isMesh&&s<0){q.material=q.material.clone();if(q.material.isMeshBasicMaterial)q.material=C.leds[0];q.material.side=THREE.DoubleSide}});g.add(c)}
  // mic boom on viewer right (her left)
  const b=new THREE.CatmullRomCurve3([V(R+.022,-.022,.012),V(R+.016,-.052,.045),V(R-.018,-.080,.090),V(R-.046,-.088,.116)]);g.add(new THREE.Mesh(new THREE.TubeGeometry(b,40,.0030,10),dark));
  const mic=new THREE.Mesh(new THREE.CapsuleGeometry(.0075,.014,8,20),pad);mic.position.set(R-.052,-.089,.121);mic.rotation.z=1.25;mic.rotation.y=.6;g.add(mic);const ml=new THREE.Mesh(new THREE.SphereGeometry(.0022,12,8),C.leds[1]);ml.position.set(R-.045,-.081,.127);g.add(ml);
  g.traverse(q=>{if(q.isMesh)q.castShadow=true});return g}

window.init=async(o)=>{G=o;const W=o.w,H=o.h,S=o.ss;const r=C.r=new THREE.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});r.setSize(W,H,false);r.outputColorSpace=THREE.LinearSRGBColorSpace;r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  C.rt=new THREE.WebGLRenderTarget(Math.round(W*S),Math.round(H*S),{type:THREE.HalfFloatType,samples:o.msaa,colorSpace:THREE.LinearSRGBColorSpace});C.rt.texture.minFilter=C.rt.texture.magFilter=THREE.LinearFilter;
  C.out=new THREE.WebGLRenderTarget(W,H,{type:THREE.UnsignedByteType,depthBuffer:false});C.buf=new Uint8Array(W*H*4);
  C.uRL={value:new THREE.Vector3(.42,.14,.74)};C.uRR={value:new THREE.Vector3(.05,.46,.52)};C.rimW=.58;
  const sc=C.scene=new THREE.Scene();const l=new GLTFLoader();l.register(p=>new VRMLoaderPlugin(p));const g=await l.loadAsync(o.model);const v=C.vrm=g.userData.vrm;VRMUtils.rotateVRM0(v);sc.add(v.scene);if(o.ms){v.scene.scale.setScalar(o.ms);v.scene.position.y=o.my||0;}C.sceneRot=v.scene.quaternion.clone();
  const isB=/AvatarSample_B/.test(o.model);const seen=new Map();
  v.scene.traverse(m=>{if(!m.isMesh)return;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;for(const q of[].concat(m.material)){
    if(isB&&/Body_00/.test(q.name)&&q.map&&!q.userData.t){q.userData.t=1;const im=q.map.image;if(!seen.has(1))seen.set(1,patchTee(im));for(const k of['map','shadeMultiplyTexture']){const old=q[k]||q.uniforms?.[k]?.value;if(!old||old.image.width<1000)continue;const t=new THREE.CanvasTexture(seen.get(1));t.flipY=false;t.colorSpace=old.colorSpace;t.wrapS=old.wrapS;t.wrapT=old.wrapT;t.channel=old.channel;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;q[k]=t}}
    for(const k of['map','shadeMultiplyTexture'])if(q[k]){if(isB&&/HAIR_06/.test(q.name)&&!q[k].userData.nomip){const old=q[k],c=document.createElement('canvas');c.width=old.image.width;c.height=old.image.height;const g=c.getContext('2d');g.drawImage(old.image,0,0);g.clearRect(0,0,c.width,14);g.clearRect(0,c.height-14,c.width,14);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=old.colorSpace;t.wrapS=old.wrapS;t.wrapT=old.wrapT;t.channel=old.channel;t.userData={nomip:1};q[k]=t}q[k].anisotropy=8;q[k].minFilter=q[k].userData.nomip?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;q[k].needsUpdate=true}
    if(/Eye|Face(Mouth|Eyel|Brow)/.test(q.name)){m.castShadow=false}else rimPatch(q);if(isB&&/Bottoms/.test(q.name)&&!q.userData.b){q.userData.b=1;q.color?.multiply?.(new THREE.Color(.16,.13,.30));q.shadeColorFactor?.multiply?.(new THREE.Color(.16,.13,.30))}}});
  if(isB){const done=new Set();v.scene.traverse(m=>{if(!m.isMesh||!/Tops/.test([].concat(m.material)[0].name))return;const ge=m.geometry=m.geometry.clone();const P=ge.attributes.position=ge.attributes.position.clone();const ix=ge.index;const u=new Set();for(let i=0;i<ix.count;i++)u.add(ix.getX(i));const e=.325,k=o.sleeve??.80;for(const i of u){const x=P.getX(i),ax=Math.abs(x);if(ax>e&&P.getY(i)>1.0){P.setX(i,Math.sign(x)*(e+(ax-e)*k));}}})}
  // hair must not cast hard shadows on the eyes
  C.B=n=>v.humanoid.getNormalizedBoneNode(n);C.wp=n=>C.B(n).getWorldPosition(V());
  v.humanoid.resetNormalizedPose();v.scene.updateMatrixWorld(true);
  C.hs=o.headScale??.91;
  // raw head scale (normalized rig copies rotation only)
  v.humanoid.getRawBoneNode('head').scale.setScalar(C.hs);
  C.morph={};const tn=g.parser.json.meshes.map(m=>m.primitives[0].extras?.targetNames||m.extras?.targetNames).find(x=>x&&x.length);v.scene.traverse(m=>{if(m.morphTargetDictionary)for(const k in m.morphTargetDictionary){const s=(tn[+k]||k).replace(/^.*Fcl_/,'').replace(/^.*M_F00_000_00_/,'');(C.morph[s.toUpperCase()]??=[]).push([m,m.morphTargetDictionary[k]])}});
  C.rest={};for(const s of['left','right']){const S0=C.wp(s+'UpperArm'),E0=C.wp(s+'LowerArm'),H0=C.wp(s+'Hand');C.rest[s]={L1:S0.distanceTo(E0),L2:E0.distanceTo(H0),s:s==='left'?1:-1}}
  C.info={};for(const b of['hips','spine','chest','upperChest','neck','head','leftEye','leftUpperArm','leftLowerArm','leftHand'])if(C.B(b))C.info[b]=C.wp(b).toArray().map(x=>+x.toFixed(3));C.info.morphs=Object.keys(C.morph);
  // headset is attached to the raw head bone
  C.hset=buildHeadset(o.headset||{w:.094,top:.128,cs:.98});const hb=v.humanoid.getRawBoneNode('head');const hsP=o.headsetPos||[0,.062,.002];C.hset.position.set(...hsP);{const rq=hb.getWorldQuaternion(Q()).invert();C.hset.quaternion.copy(rq);C.hset.position.applyQuaternion(rq)}hb.add(C.hset);
  const pm=new THREE.PMREMGenerator(r);C.env=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environment=C.env;sc.environmentIntensity=.55;
  // lights
  const key=C.key=new THREE.DirectionalLight(0xfff0e6,2.15);key.position.set(-.9,2.35,2.4);key.target.position.set(0,1.2,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-.95,right:.95,top:.75,bottom:-.75,near:.5,far:6});key.shadow.bias=-.0012;key.shadow.normalBias=.012;key.shadow.radius=5;sc.add(key,key.target);
  sc.add(C.amb=new THREE.AmbientLight(0xcfc4ff,.85));C.mon=new THREE.DirectionalLight(0x9fc4ff,.45);C.mon.position.set(.8,.7,2);sc.add(C.mon);
  C.cam=new THREE.PerspectiveCamera(o.fov||27.5,W/H,.05,30);C.camP=o.cam||[0,1.40,1.50];C.camT=o.target||[0,1.214,0];C.cam.position.set(...C.camP);C.cam.lookAt(...C.camT);
  C.desk=buildDesk(DESK);sc.add(C.desk);C.chair=buildChair();sc.add(C.chair);
  // post
  C.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));C.qs=new THREE.Scene();C.qs.add(C.quad);C.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  C.post=new THREE.ShaderMaterial({uniforms:{a:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},b3:{value:null},w:{value:new THREE.Vector4()},bg:{value:0},px:{value:new THREE.Vector2(1/(W*S),1/(H*S))},t:{value:0},sat:{value:1.06}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 u;uniform sampler2D a,b0,b1,b2,b3;uniform vec4 w;uniform float bg,t,sat;uniform vec2 px;
   vec3 enc(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
   vec3 tone(vec3 c){ // soft shoulder only above .8
     vec3 k=max(c-.8,0.);return min(c,.8)+.2*(1.-exp(-k/.2));}
   float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
   void main(){vec4 c=vec4(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)-.5,float(i/2)-.5)*px*${(S>1.2?S*.5:0).toFixed(2)};vec4 s=texture2D(a,u+o);s.rgb=min(s.rgb,vec3(3.)*max(s.a,.001));c+=s*.25;}
   float al=clamp(c.a,0.,1.);vec3 col=al>.002?c.rgb/al:vec3(0.);
   if(bg>.5){vec3 B=texture2D(b0,u).rgb*w.x+texture2D(b1,u).rgb*w.y+texture2D(b2,u).rgb*w.z+texture2D(b3,u).rgb*w.w;col=col*al+B*(1.-al);
     vec2 q=u-.5;col*=1.-.55*dot(q,q);al=1.;}
   float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,sat);
   col=enc(tone(col));if(bg>.5)col+=(h(gl_FragCoord.xy)-.5)*.010;gl_FragColor=vec4(col,al);}`,depthTest:false,depthWrite:false,blending:THREE.NoBlending});
  if(o.room)await buildPlates();
  setupState();return C.info};

async function buildPlates(){const o=G;if(o.plateCache){for(let k=0;k<4;k++){const f=new Float32Array(await(await fetch(o.plateCache+'/'+k+'.f32')).arrayBuffer());const t=new THREE.DataTexture(f,o.w,o.h,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;C.post.uniforms['b'+k].value=t}return}
 const r=C.r,W=o.w,H=o.h,sc=new THREE.Scene();const room=buildRoom(sc,C.env);const N=o.plateSamples||96;const mk=()=>new THREE.WebGLRenderTarget(W,H,{type:THREE.FloatType,samples:4});
  const acc=[0,1,2,3].map(()=>new THREE.WebGLRenderTarget(W,H,{type:THREE.FloatType,depthBuffer:false}));const tmp=mk();
  const add=new THREE.ShaderMaterial({uniforms:{a:{value:tmp.texture},k:{value:1/N}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D a;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(a,u).rgb,vec3(14.))*k,1.);}',blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,depthTest:false,depthWrite:false,transparent:true});
  const cam=C.cam.clone();const base=V(...C.camP),tgt=V(...C.camT),fd=base.distanceTo(tgt);const fw=tgt.clone().sub(base).normalize(),rt=V().crossVectors(fw,V(0,1,0)).normalize(),up=V().crossVectors(rt,fw);
  r.autoClear=false;acc.forEach(t=>{r.setRenderTarget(t);r.setClearColor(0,0);r.clear()});
  for(let i=0;i<N;i++){const a=i*2.399963,q=Math.sqrt((i+.5)/N)*(o.aperture??.026);const p=base.clone().addScaledVector(rt,Math.cos(a)*q).addScaledVector(up,Math.sin(a)*q);cam.position.copy(p);cam.lookAt(tgt);
    for(let k=0;k<4;k++){room.only(k);r.shadowMap.needsUpdate=i===0&&k===0;r.shadowMap.autoUpdate=false;r.setRenderTarget(tmp);r.setClearColor(0,1);r.clear();r.render(sc,cam);C.quad.material=add;r.setRenderTarget(acc[k]);r.render(C.qs,C.qc)}}
  r.autoClear=true;r.shadowMap.autoUpdate=true;for(let k=0;k<4;k++){const f=new Float32Array(W*H*4);r.readRenderTargetPixels(acc[k],0,0,W,H,f);await fetch('/plate/'+k,{method:'POST',body:f})}['b0','b1','b2','b3'].forEach((n,i)=>C.post.uniforms[n].value=acc[i].texture);tmp.dispose()}

/* ---------- animation state ---------- */
const FING=['Thumb','Index','Middle','Ring','Little'];
function setupState(){const S=C.S={R:rng(G.seed||7),t:0};
  S.arm={};for(const s of['left','right']){const p=poseOf('none',s,0,0);S.arm[s]=new Spring(pack(p),10.5,.80)}
  S.body=new Spring(new Array(8).fill(0),6,.85);S.head=new Spring([0,0,0],9,.75);S.gaze=new Spring([0,0],34,.9);S.nod=new Spring([0],15,.55);S.br=new Spring([0],14,.8);
  S.m={};S.blink={n:1.2,t:-1,dbl:false};S.sac={n:0,x:0,y:0};S.lookW=0;S.tilt=0;S.tiltN=0;S.gT0={};S.lastG='none';S.gStart=0;S.f=0;
  S.hv=0}
function pack(p){return[...p.pos,...p.pole,...p.F,...p.P,...p.c,p.rel,p.sp]}
function poseOf(g,side,gt,t,ctx){const def=GEST[g]||GEST.none;const f=(def[side]||GEST.none[side]);const p=f(gt,t,ctx||{amp:0,acc:0,noise});return{pos:p.pos,pole:p.pole||[0,-1,-.25],F:p.F,P:p.P,c:p.c||[.25,.3,.35,.4,.45],rel:p.rel||0,sp:p.sp||0}}
const basis=(a,b)=>{const x=a.clone().normalize(),z=V().crossVectors(x,b).normalize(),y=V().crossVectors(z,x);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))};
function setW(n,q){const b=C.B(n);const pq=b.parent.getWorldQuaternion(Q()).invert();b.quaternion.copy(pq.multiply(q).multiply(C.sceneRot));b.updateMatrixWorld(true)}
function toWorld(p){if(!p.rel)return;const hq=C.B('head').getWorldQuaternion(Q()).multiply(C.sceneRot.clone().invert()),hp=C.wp('head');p.pos=V(...p.pos).applyQuaternion(hq).add(hp).toArray();p.F=V(...p.F).applyQuaternion(hq).toArray();p.P=V(...p.P).applyQuaternion(hq).toArray()}
function arm(side,a){const R=C.rest[side],s=R.s;const chest=C.wp('upperChest'),cq=C.B('upperChest').getWorldQuaternion(Q()).multiply(C.sceneRot.clone().invert());
  const v=i=>V(a[i],a[i+1],a[i+2]);const T=v(0),qF=v(6),qP=v(9);
  // shoulder follows a raised arm
  const sh=C.B(side+'Shoulder');const raise=clamp((T.y-chest.y-.02)/.35,-.15,1);sh.rotation.set(0,-s*-0.10*clamp((T.z-chest.z-.15)/.3),-s*.30*raise-s*C.S.shrug);sh.updateMatrixWorld(true);
  const A=C.wp(side+'UpperArm');let d=T.clone().sub(A);let D=d.length();const mx=(R.L1+R.L2)*.985;if(D>mx){d.multiplyScalar(mx/D);D=mx;T.copy(A).add(d)}d.normalize();
  const ca=(R.L1*R.L1+D*D-R.L2*R.L2)/(2*R.L1*D),al=Math.acos(clamp(ca,-1,1));let pole=v(3);pole.addScaledVector(d,-pole.dot(d)).normalize();
  const E=A.clone().addScaledVector(d,Math.cos(al)*R.L1).addScaledVector(pole,Math.sin(al)*R.L1);const u=E.clone().sub(A).normalize(),l=T.clone().sub(E).normalize();const n=V().crossVectors(u,l).normalize();
  const d0=V(s,0,0),n0=V(0,-s,0),r0=basis(d0,n0).invert();const qu=basis(u,n).multiply(r0),ql=basis(l,n).multiply(r0);
  const qh=basis(qF,qP).multiply(basis(d0,V(0,-1,0)).invert());
  // forearm twist takes part of the wrist twist
  const relq=ql.clone().invert().multiply(qh);const pr=relq.x*s;let tw=2*Math.atan2(pr,relq.w);if(tw>Math.PI)tw-=2*Math.PI;if(tw<-Math.PI)tw+=2*Math.PI;
  const qlt=ql.clone().multiply(Q().setFromAxisAngle(d0,tw*.55));
  // upper arm takes a little as well (softer elbow)
  setW(side+'UpperArm',qu);setW(side+'LowerArm',qlt);setW(side+'Hand',qh);
  C.dbg??={};C.dbg[side]={tw,D,mx,E:E.toArray(),T:T.toArray()};
  // fingers
  for(let f=0;f<5;f++){const c=a[12+f];for(const[j,k]of(f?[['Proximal',1],['Intermediate',1.15],['Distal',.7]]:[['Metacarpal',.35],['Proximal',.6],['Distal',.9]])){const b=C.B(side+FING[f]+j);if(!b)continue;
    if(f){b.rotation.set(0,j==='Proximal'?s*(f-2.4)*-.07*(1+a[18]*2)*(1-clamp(c)):0,s*c*k*1.25)}else b.rotation.set(0,s*c*k*1.0,s*c*k*.15)}}}

function setM(n,v){const a=C.morph[n.toUpperCase()];if(a)for(const[m,i]of a)m.morphTargetInfluences[i]=v}
window.step=(i,draw,fr)=>{ // one deterministic step; fr = {audio, emotion mix, look, gesture...}
  const S=C.S,dt=1/G.fps,t=i/G.fps;S.fi=i;const A=fr.a||{amp:0,aa:0,ih:0,ou:0,ee:0,oh:0,acc:0,slow:0,close:0};
  if(fr.gesture!==S.lastG){S.lastG=fr.gesture;S.gStart=t}const gt=t-S.gStart;
  // emotion mix smoothing
  const em=EMO[fr.emotion]||EMO.neutral;const E={};for(const k in EMO){S.m['_'+k]??=k==='neutral'?1:0;const rate=k===fr.emotion?(EMO[k].fast||.16):.15;S.m['_'+k]+=((k===fr.emotion?1:0)-S.m['_'+k])*rate;E[k]=S.m['_'+k]}
  const mix=f=>{let s=0,w=0;for(const k in EMO){s+=E[k]*(f(EMO[k])||0);w+=E[k]}return s/w};
  // --- body
  const en=mix(e=>e.energy);const sp=clamp(A.slow*1.2);const lw=S.lookW+=((fr.look==='game'?1:0)-S.lookW)*.13;
  const breath=Math.sin(t*2*Math.PI/3.6+.5*Math.sin(t*.7));
  const bnc=mix(e=>e.bounce||0)*Math.sin(t*2*Math.PI*2.1);const lau=E.laugh*Math.sin(t*2*Math.PI*4.6)*(.6+.4*Math.sin(t*1.9));
  if(t>S.tiltN){S.tiltN=t+1.1+S.R()*2.2;S.tilt=(S.R()-.5)*2}
  if(A.acc)S.nodT=t;const np=S.nodT!==undefined&&t-S.nodT<.13?A.accH=1:0;S.nod.step([np*(.10+.05*en)],dt);S.br.step([np],dt);
  const gb=(GEST[fr.gesture]||GEST.none).body||[0,0,0,0,0,0];
  const B=S.body.step([mix(e=>e.lean)+gb[0]+.02*noise(t*.7,1),(S.tilt*.035+.03*noise(t*.55,2))*(1+sp*.6)+gb[1]+lw*G.gd[0]*.10,mix(e=>e.roll||0)*.5+gb[2]+.018*noise(t*.6,3),mix(e=>e.shrug||0)+(gb[3]||0),0,0,0,0],dt);
  C.S.shrug=B[3]+.012*breath+.035*Math.abs(lau)+.02*bnc;
  const sg=1;const setB=(n,x,y,z)=>{const b=C.B(n);if(b)b.rotation.set(-x,y,-z)}; // x: forward lean (VRM0 faces -Z locally)
  const hips=C.B('hips');C.hipY??=hips.position.y;C.hipZ??=hips.position.z;hips.position.y=C.hipY+.004*bnc+.0015*breath;hips.position.z=C.hipZ-.02*B[0];
  setB('spine',B[0]*.40+.006*breath+.02*lau*.5,B[1]*.4,B[2]*.4);setB('chest',B[0]*.35-.012*breath+.03*lau*.5,B[1]*.35,B[2]*.35);setB('upperChest',B[0]*.25-.010*breath,B[1]*.25,B[2]*.25);
  for(const s of['left','right']){C.B(s+'UpperLeg').rotation.set(1.45,0,0);C.B(s+'LowerLeg').rotation.set(-1.45,0,0)}
  // --- head
  const talk=sp*(.55+.45*en);const hx=mix(e=>e.pitch||0)+(gb[4]||0)+lw*(-G.gd[1])*.17+.030*noise(t*.9,4)+talk*.045*noise(t*3.1,5)+S.nod.v[0]*1.35-.10*E.laugh+.05*lau;
  const hy=lw*G.gd[0]*.30+.045*noise(t*.62,6)+talk*.075*noise(t*2.1,7)+S.tilt*.05;const hz=mix(e=>e.roll||0)+(gb[5]||0)+S.tilt*.055*(1+talk)+.02*noise(t*.8,8)+talk*.035*noise(t*2.6,9);
  const hd=S.head.step([hx,hy,hz],dt,8+4*en);setB('neck',hd[0]*.4-.0*B[0],hd[1]*.4,hd[2]*.4);setB('head',hd[0]*.6-B[0]*.75,hd[1]*.6-B[1]*.6,hd[2]*.6);
  C.vrm.scene.updateMatrixWorld(true);
  // --- arms
  const ctx={amp:A.amp,acc:S.br.v[0],noise,opt:fr};for(const s of['left','right']){const p=poseOf(fr.gesture,s,gt,t,ctx);toWorld(p);const v=S.arm[s].step(pack(p),dt,(GEST[fr.gesture]||{}).w||10.5);arm(s,v)}
  // --- gaze
  if(t>S.sac.n){const big=S.R()<.22;const g=fr.look==='game';S.sac.n=t+(g?.22+S.R()*.75:.6+S.R()*1.7);S.sac.x=(S.R()-.5)*(g?.30:big?.16:.05);S.sac.y=(S.R()-.5)*(g?.16:big?.09:.03);if(big&&S.R()<.35&&S.blink.t<0)S.blink.n=Math.min(S.blink.n,t+.02)}
  const gx=lerp(S.sac.x,G.gd[0]*.36+S.sac.x,lw),gy=lerp(S.sac.y,G.gd[1]*.26+S.sac.y,lw);const cx=lerp(1,.25,lw);
  // vestibulo-ocular: keep looking at the camera while the head moves
  const hyT=hd[1]*1.0+B[1]*.4,hxT=hd[0]+B[0]*.25;const g=S.gaze.step([gx-hyT*cx,gy+(hxT-.055)*cx],dt);
  const ex=clamp(g[0],-.42,.42),ey=clamp(g[1],-.26,.26);for(const s of['left','right']){const b=C.B(s+'Eye');if(b)b.rotation.set(ey*.75,ex*.62,0)}
  // --- blink
  const bl=S.blink;if(bl.t<0&&t>=bl.n){bl.t=t}let bk=0;if(bl.t>=0){const q=t-bl.t;bk=q<.075?ss(0,.075,q):q<.105?1:1-ss(.105,.24,q);if(q>.24){bl.t=-1;if(!bl.dbl&&S.R()<.16){bl.dbl=true;bl.n=t+.05}else{bl.dbl=false;bl.n=t+(1.5+S.R()*3.4)*mix(e=>e.blink||1)}}}
  // --- face
  const M={};const add=(n,v)=>{M[n]=(M[n]||0)+v};const sum=Object.values(E).reduce((a,b)=>a+b,0);const speak=ss(.05,.3,A.amp);C.S.spk=(C.S.spk||0)+(Math.max(speak,ss(.08,.3,A.slow))-(C.S.spk||0))*.35;const spk=C.S.spk;
  for(const k in EMO){const w=E[k]/sum;if(w<.003)continue;for(const n in EMO[k].m)add(n,EMO[k].m[n]*w*(/^MTH/.test(n)?1-spk*(EMO[k].keep??.72):1))}
  S.shut=(S.shut||0)+(((GEST[fr.gesture]||{}).shut&&gt>.25?1:0)-(S.shut||0))*.2;if(S.shut>.01)add('EYE_Close',S.shut*.95);
  add('BRW_Surprised',S.br.v[0]*.30);add('BRW_Fun',.12);
  const eyeClosed=clamp((M.EYE_JOY||0)+(M.EYE_Joy||0)+(M.EYE_Close||0));add('EYE_Close',bk*(1-eyeClosed));if(bk>.2)for(const n of['EYE_Surprised','EYE_Spread','EYE_Angry','EYE_Sorrow','EYE_Fun'])if(M[n])M[n]*=1-bk*.9;
  const op=A.amp*mix(e=>e.mouth||1);add('MTH_A',op*(A.aa*1.05+A.ee*.18+A.oh*.14));add('MTH_I',op*A.ih*.85);add('MTH_U',op*A.ou*.95);add('MTH_E',op*A.ee*.95);add('MTH_O',op*A.oh*1.05);
  let mt=0;for(const n in M)if(/^MTH_[AIUEO]$|MTH_(Surprised|Joy|Sorrow)$/.test(n))mt+=M[n];if(mt>1)for(const n in M)if(/^MTH/.test(n))M[n]/=mt;
  for(const n in C.morph)setM(n,0);const up={};for(const n in M){up[n.toUpperCase()]=(up[n.toUpperCase()]||0)+M[n]}for(const n in up)setM(n,clamp(up[n],0,1.0));
  C.vrm.humanoid.update();C.vrm.scene.updateMatrixWorld(true);C.vrm.springBoneManager?.update(dt);for(const m of C.vrm.materials||[])m.update?.(0);
  const pu=.5+.5*Math.sin(t*.9);if(C.leds){C.leds[0].color.setRGB(1.0+.5*pu,.32,2.1);C.leds[1].color.setRGB(.2,1.5+.4*pu,1.9)}
  C.chair.position.x=-B[1]*.05;C.chair.rotation.y=B[1]*.5;C.desk.userData.tick?.(t);{const h=C.dbg.right.T,m=C.desk.userData.mouse;const near=clamp(1-(h[1]-DESK.y-.055)/.03);if(near>.5&&h[0]<-.165){S.mp??=[0,0];S.mp=[h[0]+.026,h[2]+.075]}if(S.mp)m.position.set(S.mp[0],0,S.mp[1])}
  const fl=.92+.08*noise(t*5.3,11);C.post.uniforms.w.value.set(1,.95+.12*Math.sin(t*.55),.95+.12*Math.sin(t*.55+2),fl);C.mon.intensity=.45*fl+.05*noise(t*2.2,3);C.post.uniforms.t.value=(i%97)*.37;
  if(!draw)return null;};
window.draw=async(mode)=>{const r=C.r;C.desk.visible=G.desk!=='off';C.desk.children[0].scale.x=mode==='room'?1:.36;C.desk.children[0].position.x=mode==='room'?0:.02;C.chair.visible=G.chair!=='off';
  r.setRenderTarget(C.rt);r.setClearColor(0,0);r.clear();r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=C.shF!==C.S.fi;C.shF=C.S.fi;r.render(C.scene,C.cam);C.quad.material=C.post;C.post.uniforms.a.value=C.rt.texture;C.post.uniforms.bg.value=mode==='room'?1:0;r.setRenderTarget(C.out);r.setClearColor(0,0);r.clear();r.render(C.qs,C.qc);r.readRenderTargetPixels(C.out,0,0,G.w,G.h,C.buf);r.setRenderTarget(null);
  await fetch('/frame/'+mode,{method:'POST',body:C.buf})};
window.C=C;window.THREE=THREE;window.ready=1;
