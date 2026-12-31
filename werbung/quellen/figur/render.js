#!/usr/bin/env node
// Virtual streamer renderer. See --help.
const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const {chromium}=require(process.env.PLAYWRIGHT||'/opt/node22/lib/node_modules/playwright');const {analyse}=require('./audio');
const A={};const av=process.argv.slice(2);for(let i=0;i<av.length;i++)if(av[i].startsWith('--')){const k=av[i].slice(2);A[k]=av[i+1]===undefined||av[i+1].startsWith('--')?true:av[++i]}
if(A.help||!(A.wav||A.dur||A.stills)){console.log(`node render.js --wav v.wav --timeline t.json [--words w.json] --out DIR/name
 --mode alpha|room|both   (default both)  alpha -> name.mov (ProRes 4444 + alpha), room -> name_room.mp4
 --alpha-codec prores|qtrle|webm|png   --size 1080x900  --fps 30  --ss 1.5  --msaa 4  --seed 7
 --desk on|off (alpha: narrow desk piece)  --chair on|off  --game-dir x,y  (where the game is seen from her: +x viewer right, +y up; default -0.7,-0.55)
 --start s --end s        render only a part (state is simulated from 0, so parts join seamlessly)
 --dur s                  no wav: silent idle   --stills "1.2,3.4" with --out PREFIX: PNG stills only`);process.exit(0)}
const root=path.resolve(__dirname,'..'),fps=+(A.fps||30),[w,h]=(A.size||'1080x900').split('x').map(Number);const mode=A.mode||'both',modes=mode==='both'?['alpha','room']:[mode];
const words=A.words?((j)=>Array.isArray(j)?j:j.words)(JSON.parse(fs.readFileSync(A.words))):null;
const au=A.wav?analyse(A.wav,fps,words):{dur:+(A.dur||10),frames:[]};let tl=A.timeline?JSON.parse(fs.readFileSync(A.timeline)):[];if(!Array.isArray(tl))tl=tl.timeline;tl.sort((a,b)=>a.t-b.t);
const dur=A.dur?+A.dur:au.dur,NF=Math.round(dur*fps),f0=Math.round((+A.start||0)*fps),f1=A.end?Math.min(NF,Math.round(+A.end*fps)):NF;
const stills=typeof A.stills==='string'?A.stills.split(',').map(s=>Math.round(+s*fps)):null;
function state(t){const s={emotion:'neutral',look:'camera',gesture:'none'};for(const e of tl){if(e.t>t+1e-6)break;for(const k of['emotion','look','gesture','pdir'])if(e[k]!==undefined)s[k]=e[k];if(e.dir)s.pdir=e.dir;s.gEnd=e.gesture!==undefined&&e.gdur?e.t+e.gdur:e.gesture!==undefined?undefined:s.gEnd}if(s.gEnd!==undefined&&t>=s.gEnd)s.gesture='none';return s}
const plateSrc=fs.readFileSync(path.join(__dirname,'web/room.js'));const plateKey=require('crypto').createHash('md5').update(plateSrc.toString().split('export function buildDesk')[0]).update(`${w}x${h}`+(A.opt||'')+(A.samples||'')).digest('hex').slice(0,10);const plateDir=path.join(root,'cache','plate_'+plateKey);
(async()=>{const T0=Date.now();const sinks={};const wait={};
 const srv=http.createServer((q,r)=>{if(q.method==='POST'){const m=q.url.split('/')[2];const b=[];const P=q.url.startsWith('/plate/');q.on('data',d=>b.push(d));q.on('end',()=>{const buf=Buffer.concat(b);const ok=()=>{r.end('ok')};if(P){fs.mkdirSync(plateDir+'.tmp',{recursive:true});fs.writeFileSync(plateDir+'.tmp/'+m+'.f32',buf);if(m==='3')try{fs.renameSync(plateDir+'.tmp',plateDir)}catch(e){}return ok()}const s=sinks[m];s.write(buf);if(s.writableLength<3e7)ok();else s.once('drain',ok)});return}
  const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'){r.setHeader('content-type','text/html');return r.end('<!doctype html><body><script src="/app/web/avatar.bundle.js"></script>')}if(u.includes('..')){r.statusCode=403;return r.end()}fs.createReadStream(root+u).on('error',()=>{r.statusCode=404;r.end()}).pipe(r)}).listen(0,'127.0.0.1');
 await new Promise(r=>srv.on('listening',r));
 let b,p;const boot=async()=>{
 b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});p=await b.newPage({viewport:{width:400,height:300}});p.setDefaultTimeout(0);p.on('pageerror',e=>console.error('PAGE',e.message));p.on('console',m=>/error|warn/i.test(m.type())&&!/GPU stall|swiftshader|deprecat/i.test(m.text())&&console.error('LOG',m.text().slice(0,1200)));
 await p.goto(`http://127.0.0.1:${srv.address().port}/`);
 const opt={w,h,fps,ss:+(A.ss||1.5),msaa:+(A.msaa||4),seed:+(A.seed||7),model:'/models/'+(A.model||'AvatarSample_B.vrm'),desk:A.desk||'auto',chair:A.chair||'on',room:modes.includes('room'),plateSamples:+(A.samples||96),plateCache:fs.existsSync(plateDir)?'/cache/plate_'+plateKey:null,gd:(A['game-dir']||'-0.7,-0.55').split(',').map(Number),...(A.opt?JSON.parse(A.opt):{})};
 opt.plateCache=fs.existsSync(plateDir)?'/cache/plate_'+plateKey:null;const info=await p.evaluate(o=>init(o),opt);if(A.info)console.log(JSON.stringify(info));console.error('init',((Date.now()-T0)/1000).toFixed(1)+'s');
 // settle hair and arms before frame 0
 const s0=state(0);await p.evaluate(({s,n})=>{for(let i=-n;i<0;i++)step(i,false,s)},{s:s0,n:60});
 };
 await boot();
 const ff=(m,args)=>{const c=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${w}x${h}`,'-r',''+fps,'-i','-',...args],{stdio:['pipe','inherit','inherit']});c.done=new Promise(r=>c.on('close',r));return c};
 const procs=[];const out=path.resolve(A.out||'out');fs.mkdirSync(path.dirname(out),{recursive:true});
 const step=(i,d)=>p.evaluate(({i,s,d})=>step(i,d,s),{i,d,s:{...state(i/fps),a:au.frames[i]}});
 if(stills){const last=Math.max(...stills);for(let i=0;i<=last;i++){const d=stills.includes(i);await step(i,d);if(d)for(const m of modes){const f=`${out}_${m}_${(i/fps).toFixed(2)}.png`;const c=ff(m,['-vf','vflip','-frames:v','1',f]);sinks[m]=c.stdin;await p.evaluate(m=>draw(m),m);c.stdin.end();await c.done;console.log(f)}if(d&&A.dbg)console.log(JSON.stringify(await p.evaluate(()=>C.dbg)))}}
 else{for(const m of modes){const a=[];const au2=A.wav&&!A.noaudio?['-ss',''+f0/fps,'-t',''+(f1-f0)/fps,'-i',A.wav,'-map','0:v','-map','1:a']:[];const cod=A['alpha-codec']||'prores';let c;
   if(m==='room')c=ff(m,[...au2,'-vf','vflip,format=yuv420p','-c:v','libx264','-preset','medium','-crf',A.crf||'15','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',...(au2.length?['-c:a','aac','-b:a','192k']:[]),out+'_room.mp4']);
   else if(cod==='png'){fs.mkdirSync(out+'_png',{recursive:true});c=ff(m,['-vf','vflip','-start_number',''+f0,out+'_png/%05d.png'])}
   else if(cod==='qtrle')c=ff(m,[...au2,'-vf','vflip,format=argb','-c:v','qtrle',...(au2.length?['-c:a','pcm_s16le']:[]),out+'.mov']);
   else if(cod==='webm')c=ff(m,[...au2,'-vf','vflip,format=yuva420p','-c:v','libvpx-vp9','-crf','20','-b:v','0','-row-mt','1','-cpu-used','4',...(au2.length?['-c:a','libopus']:[]),out+'.webm']);
   else c=ff(m,[...au2,'-vf','vflip,format=yuva444p10le','-c:v','prores_ks','-profile:v','4444','-alpha_bits','16','-vendor','apl0',...(au2.length?['-c:a','pcm_s16le']:[]),out+'.mov']);
   sinks[m]=c.stdin;procs.push(c)}
  let t1=Date.now();const got={};for(const m of modes)got[m]=f0;let tries=0,since=0;const every=+(A.restart||240);
  for(let i=0;i<f1;i++){const d=i>=f0;try{await step(i,d);if(d){for(const m of modes)if(got[m]<=i){await p.evaluate(m=>draw(m),m);got[m]=i+1}since++;tries=0}
    if(since>=every&&i<f1-1){since=0;await b.close();await boot();for(let k=0;k<=i;k++)await step(k,false)}}
   catch(e){if(++tries>6)throw e;console.error('browser lost at frame',i,'-> restart');try{await b.close()}catch(_){}await new Promise(r=>setTimeout(r,8000*tries));await boot();for(let k=0;k<i;k++)await step(k,false);i--;continue}
   if(d&&(i-f0)%30===29)console.error(`frame ${i+1}/${f1}  ${((Date.now()-t1)/(i-f0+1)/1000).toFixed(2)}s/frame`)}
  for(const c of procs){c.stdin.end();const e=await c.done;if(e)console.error('ffmpeg exit',e)}}
 await b.close();srv.close();console.error('done',((Date.now()-T0)/1000).toFixed(1)+'s')})().catch(e=>{console.error(e);process.exit(1)});
