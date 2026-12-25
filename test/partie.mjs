// a real round, drawn all the time: node partie.mjs <name> <seconds> <speed 1|2|4> <fast-forward to minute> <url>
import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)), [name, secs, speed, ff, url] = process.argv.slice(2), WIN = process.platform === 'win32';
const port = 9372, T0 = Date.now(), OUT = path.join(D, 'partie_' + name + '.txt'); fs.writeFileSync(OUT, '');
const exe = WIN ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/opt/pw-browsers/chromium';
const args = ['--remote-debugging-port=' + port, '--user-data-dir=' + path.join(D, 'profil_partie'), '--no-first-run', '--no-default-browser-check', '--mute-audio', '--enable-precise-memory-info', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'];
if (WIN) args.push('--start-fullscreen'); else args.push('--headless', '--no-sandbox', '--window-size=1000,640', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader');
const ch = spawn(exe, [...args, 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => { const s = '[' + ((Date.now() - T0) / 1000 | 0) + ' s] ' + a.join(' '); console.log(s); fs.appendFileSync(OUT, s + '\n'); };
const conn = async (u) => { const ws = new WebSocket(u); await new Promise((r) => { ws.onopen = r; }); let id = 0; const cbs = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const c = cbs.get(d.id); cbs.delete(d.id); d.error ? c[1](new Error(JSON.stringify(d.error))) : c[0](d.result); } else if (d.method === 'Runtime.exceptionThrown') log('SEITENFEHLER', JSON.stringify(d.params).slice(0, 300)); };
  return (m, p = {}) => new Promise((ok, no) => { const i = ++id; cbs.set(i, [ok, no]); ws.send(JSON.stringify({ id: i, method: m, params: p })); }); };
let cmd, bro;
const ev = async (e) => { const r = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };
const until = async (e, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(e)) return; await wait(150); } throw new Error('timeout ' + e.slice(0, 80)); };
const smi = () => WIN ? new Promise((r) => execFile('nvidia-smi', ['--query-gpu=utilization.gpu,memory.used,clocks.gr,temperature.gpu,power.draw', '--format=csv,noheader,nounits'], (e, o) => r(e ? '?' : o.trim()))) : Promise.resolve('-');
// a fixed piece of work: takes longer when the processor clocks down
const bench = () => { const t = performance.now(); let x = 1; for (let i = 0; i < 2e7; i++) x = (x * 1103515245 + 12345) & 0x7fffffff; return performance.now() - t + (x === 0.5 ? 1 : 0); };
try {
  const J = async (p) => (await fetch('http://127.0.0.1:' + port + p)).json();
  let t; for (let i = 0; i < 80 && !t; i++) { await wait(250); try { t = (await J('/json')).find((x) => x.type === 'page'); } catch {} }
  cmd = await conn(t.webSocketDebuggerUrl); bro = await conn((await J('/json/version')).webSocketDebuggerUrl);
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Page.bringToFront');
  await cmd('Page.navigate', { url: url + (url.includes('?') ? '&' : '?') + 'karte=erde' }); await wait(2500);
  log('Grafik:', await ev("(()=>{const g=document.createElement('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)+' | '+innerWidth+'x'+innerHeight+' DPR '+devicePixelRatio+' Kerne '+navigator.hardwareConcurrency})()"));
  await ev('(()=>{let q=20260;Math.random=()=>{q=(q*1103515245+12345)%2147483648;return q/2147483648}})()');
  await ev("(()=>{const c=document.querySelector('#fTroops');if(c)c.checked=true;G.debug.cfg.troops=true;document.querySelector('#fStart').click()})()");
  await until('!!(G.debug.game && G.debug.game.players.length > 5)', 90000);
  await until("(()=>{const g=G.debug.game,W=g.W;if(g.human&&g.human.tiles>0)return true;const x=Math.round((9.2-G.EARTH_LON0)/360*W);for(let y=Math.round(g.H*.2);y<g.H*.45;y++){const t=y*W+x;if(g.canSpawnAt(t)){G.debug.act({k:'spawn',t});break}}return false})()", 90000);
  await until("G.debug.game.phase==='play'", 90000);
  await ev(`(()=>{let n=0;const rnd=()=>((++n*0.6180339)%1);
    window.__strike=()=>{const g=G.debug.game,h=g.human,W=g.W;if(!h||!h.alive||h.tiles>60000)return;const c=[];for(const b of h.border)for(const q of [b-1,b+1,b-W,b+W])if(q>=0&&q<g.N&&g.map.land[q]&&g.owner[q]!==h.id)c.push(q);for(let i=0;i<2&&c.length;i++)G.debug.host.exec(h.id,{k:'strike',t:c[c.length*rnd()|0],r:.05},()=>{})};
    window.__build=()=>{const g=G.debug.game,h=g.human;if(!h||!h.alive)return;const U=[G.UT.CITY,G.UT.CITY,G.UT.FACTORY,G.UT.PORT,G.UT.DEFENSE];const u=U[U.length*rnd()|0],b=[...h.border];for(let i=0;i<30;i++){const a=b[b.length*rnd()|0],c=b[b.length*rnd()|0],W=g.W;const t=u===G.UT.PORT?a:(((a/W|0)+(c/W|0))>>1)*W+((a%W+c%W)>>1);if(u!==undefined&&g.owner[t]===h.id&&g.buildCheck(h,u,t).ok){G.debug.host.exec(h.id,{k:'build',u,t},()=>{});break}}};
    const R=window.__R={g:[],last:0};const f=(t)=>{if(R.last)R.g.push(t-R.last);R.last=t;requestAnimationFrame(f)};requestAnimationFrame(f);
    window.__pos=()=>{const g=G.debug.game,h=g.human,v=G.debug.view;let b=-1;if(h)for(const q of h.border)if(b<0||q%g.W>b%g.W)b=q;if(b<0)b=(g.H*.3|0)*g.W+(g.W>>1);v.fly=null;v.zoomStop();v.cam.x=b%g.W;v.cam.y=(b/g.W)|0;v.cam.z=1.2;v.clampCam()};0})()`);
  if (+ff > 0) { log('vorspulen'); await ev(`(async()=>{G.ui.setPaused(true);const h=G.debug.host;while(G.debug.game.ticks<${ff * 600}){while(h.busy)await new Promise(r=>setTimeout(r,1));if(G.debug.game.ticks%200<20)window.__strike();if(G.debug.game.ticks%100<20)window.__build();h.step(Array.from({length:20},()=>[]),false)}while(h.busy)await new Promise(r=>setTimeout(r,2));G.ui.setPaused(false)})()`); log('vorgespult'); }
  for (let i = 0, n = { 1: 0, 2: 1, 4: 2 }[speed]; i < n; i++) await ev("document.getElementById('bSpeed').click()");
  await cmd('Performance.enable'); const met = async () => Object.fromEntries((await cmd('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const cpu = async () => { const o = {}; for (const p of (await bro('SystemInfo.getProcessInfo')).processInfo) o[p.type.toLowerCase()] = (o[p.type.toLowerCase()] || 0) + p.cpuTime; return o; };
  const size = await ev('[innerWidth,innerHeight]'), cx = size[0] / 2 | 0, cy = size[1] / 2 | 0;
  const wheel = async (d, n) => { for (let i = 0; i < n; i++) { await cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x: cx, y: cy, deltaX: 0, deltaY: d * 100 }); await wait(80); } };
  const drag = async (dx, dy) => { const m = (type, x, y, b) => cmd('Input.dispatchMouseEvent', { type, x, y, button: b ? 'left' : 'none', buttons: b, clickCount: 1 }); await m('mouseMoved', cx, cy, 0); await m('mousePressed', cx, cy, 1); for (let i = 1; i <= 20; i++) { await m('mouseMoved', cx + dx * i / 20 | 0, cy + dy * i / 20 | 0, 1); await wait(20); } await m('mouseReleased', cx + dx, cy + dy, 0); };
  const act = async () => { await ev('__strike();__build();__build()'); };
  const sum = (g) => { g = g.slice().sort((x, y) => x - y); const p = (f) => +g[Math.min(g.length - 1, Math.floor(g.length * f))].toFixed(1); return g.length ? `Bilder/s ${Math.round(1000 * g.length / g.reduce((x, y) => x + y, 0))} median ${p(.5)} p95 ${p(.95)} p99 ${p(.99)} max ${p(1)} >20ms ${g.filter((x) => x > 20).length} >50ms ${g.filter((x) => x > 50).length}` : '-'; };
  const take = () => ev('(()=>{const a=__R.g;__R.g=[];return a})()');
  await cmd('Profiler.enable'); await cmd('Profiler.setSamplingInterval', { interval: 400 });
  const end = T0 + secs * 1000; let c0 = await cpu(), m0 = await met(), k0 = await ev('G.debug.game.ticks'), w0 = performance.now(), n = 0;
  while (Date.now() < end) {
    const lastRound = Date.now() + 62000 > end; n++;
    await ev('__pos()'); await act(); await take(); const G1 = [];
    if (lastRound) await cmd('Profiler.start');
    const parts = {}; const gp = [];
    const part = async (nm, f) => { await take(); await f(); const a = await take(); parts[nm] = a; G1.push(...a); };
    await part('mittelweit', async () => { await wait(5000); gp.push(await smi()); }); await act();
    await part('ziehen', async () => { await drag(-300, 60); await drag(300, -60); });
    await part('zoom', async () => { await wheel(-1, 9); await wait(300); });
    await act(); await part('nah', async () => { await wait(4000); gp.push(await smi()); });
    await part('zoomraus', async () => { await wheel(1, 12); await wait(300); });
    await act(); await part('weit', async () => { await wait(4000); gp.push(await smi()); });
    let prof; if (lastRound) prof = (await cmd('Profiler.stop')).profile;
    const c1 = await cpu(), m1 = await met(), w1 = performance.now(), dt = (w1 - w0) / 1000;
    const s = await ev(`(()=>{const g=G.debug.game,h=g.human,m=document.getElementById('modal'),P=G.PixWorld.stats,gs=G.PixWorld.glStats?G.PixWorld.glStats():{};return {t:g.ticks,s:'Land '+(h?h.tiles:0)+' lebt '+!!(h&&h.alive)+' Einheiten '+g.units.length+' Reiche '+g.players.filter(p=>p&&p.alive).length+' | Heap '+(performance.memory.usedJSHeapSize/1e6|0)+' MB, Kacheln '+(P.bytes/1e6|0)+' MB, Texturen '+((gs.bytes||0)/1e6|0)+' MB'+(m&&!m.hidden?' FENSTER '+m.innerText.slice(0,40).replace(/\\n/g,' '):'')}})()`);
    const pc = (k) => ((c1[k] || 0) - (c0[k] || 0)) / dt * 100 | 0;
    log(`Spielminute ${(s.t / 600).toFixed(1)} | ${sum(G1)}\n     ${s.s}\n     CPU (100 = ein Kern): Seite-Hauptfaden ${((m1.TaskDuration - m0.TaskDuration) / dt * 100) | 0}, Seite+Worker ${pc('renderer')}, Grafikprozess ${pc('gpu')} | Ticks/s ${((s.t - k0) / dt).toFixed(1)} | Takt-Probe ${bench().toFixed(0)} ms | DOM ${m1.Nodes}\n     GPU %/MB/MHz/Grad/W: ${gp.join(' ; ')}`);
    if (n % 3 === 1 || lastRound) for (const k in parts) log('       ' + k + ': ' + sum(parts[k]));
    if (prof) { const nm = new Map(), self = new Map(); for (const x of prof.nodes) nm.set(x.id, x.callFrame.functionName + ':' + (x.callFrame.lineNumber + 1)); prof.samples.forEach((q, i) => { const k = nm.get(q); self.set(k, (self.get(k) || 0) + prof.timeDeltas[i] / 1000); }); const tot = [...self.values()].reduce((x, y) => x + y, 0); log('Profil: ' + [...self].sort((x, y) => y[1] - x[1]).slice(0, 22).map(([k, v]) => k + ' ' + (v / tot * 100).toFixed(1) + '%').join(' | ')); }
    c0 = c1; m0 = m1; k0 = s.t; w0 = w1;
    if (!lastRound) await wait(1500);
    if (lastRound) break;
  }
  // where the time of the page goes, by the functions with all they call, ms per second, standing still at
  // three zooms (a fast tick rate goes on)
  for (const zz of [1.2, 3, 8]) {
    await ev(`__pos();(()=>{const v=G.debug.view;v.cam.z=${zz};v.clampCam()})()`); await wait(2500); await take();
    await cmd('Profiler.start'); await wait(4000); const pr = (await cmd('Profiler.stop')).profile, g = await take();
    const N = new Map(), par = new Map(); for (const x of pr.nodes) { N.set(x.id, x.callFrame.functionName + ':' + (x.callFrame.lineNumber + 1)); for (const c of x.children || []) par.set(c, x.id); }
    const memo = new Map(), up = (i) => { let q = memo.get(i); if (!q) { q = new Set(); let k = i; while (k !== undefined) { q.add(N.get(k)); k = par.get(k); } memo.set(i, q); } return q; };
    const inc = new Map(); let tot = 0; pr.samples.forEach((q, i) => { const d = pr.timeDeltas[i] / 1000; tot += d; for (const k of up(q)) inc.set(k, (inc.get(k) || 0) + d); });
    log('z ' + zz + ' ' + sum(g) + '\n     ' + [...inc].sort((x, y) => y[1] - x[1]).slice(0, 60).map(([k, v]) => k + ' ' + (v / tot * 1000).toFixed(0)).join(' | '));
  }
  const p = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(D, 'partie_' + name + '.jpg'), Buffer.from(p.data, 'base64'));
} catch (e) { log('FEHLER', e.message); process.exitCode = 1; }
try { await Promise.race([bro('Browser.close'), wait(2000)]); } catch {}
await wait(500); try { ch.kill(); } catch {} process.exit();
