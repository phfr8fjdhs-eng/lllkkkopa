// What makes the pixel page jerk late in a round (24.12.2026, «ab Minute 40 laggt es»): the Earth run ahead
// in the worker to a minute, the player kept alive; then the page's busy stretches of more than 12 ms by the
// functions in them. Without a graphics card the pictures cost more than on a real device: compare the
// functions (and before with after), not the frame rate.
// The last two views look at the spot with the most units (models drawn).
//   node test/haenger.js [minute=40] [html=build/pixel.html] [port]   (after the build, some 20 minutes)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const MIN = +(process.argv[2] || 40), HTML = path.resolve(process.argv[3] || path.join(__dirname, '..', 'build', 'pixel.html'));
const T0 = Date.now(), log = (...a) => console.log('[' + ((Date.now() - T0) / 1000 | 0) + ' s]', ...a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const page = await (await b.newContext({ viewport: { width: 1000, height: 640 } })).newPage();
  page.on('pageerror', (e) => log('SEITENFEHLER', e.message));
  const cdp = await page.context().newCDPSession(page);
  const ev = (e) => page.evaluate(e);
  await page.goto('file://' + HTML + '?karte=erde'); await wait(1500);
  await ev('(()=>{let q=20260;Math.random=()=>{q=(q*1103515245+12345)%2147483648;return q/2147483648}})()');
  await ev("(()=>{const c=document.querySelector('#fTroops');if(c)c.checked=true;G.debug.cfg.troops=true;document.querySelector('#fStart').click()})()");
  const until = (e, ms) => page.waitForFunction(e, null, { timeout: ms, polling: 250 });
  await until('!!(G.debug.game && G.debug.game.players.length > 5)', 200000);
  await until("(()=>{const g=G.debug.game,W=g.W;if(g.human&&g.human.tiles>0)return true;const x=Math.round((9.2-G.EARTH_LON0)/360*W);for(let y=Math.round(g.H*.2);y<g.H*.45;y++){const t=y*W+x;if(g.canSpawnAt(t)){G.debug.act({k:'spawn',t});break}}return false})()", 200000);
  await until("G.debug.game.phase==='play'", 200000);
  await ev(`(()=>{window.__n=0;window.__strike=()=>{const g=G.debug.game,h=g.human,W=g.W;if(!h||!h.alive)return;const c=[];for(const b of h.border)for(const n of [b-1,b+1,b-W,b+W])if(n>=0&&n<g.N&&g.map.land[n]&&g.owner[n]!==h.id)c.push(n);for(let i=0;i<2&&c.length;i++)G.debug.host.exec(h.id,{k:'strike',t:c[(c.length*((window.__n++*0.37)%1))|0],r:.05},()=>{})};
    window.__raf=window.requestAnimationFrame;
    (async()=>{G.ui.setPaused(true);window.requestAnimationFrame=(f)=>setTimeout(()=>f(performance.now()),3000);const h=G.debug.host;while(G.debug.game.ticks<${MIN * 600}){while(h.busy)await new Promise(r=>setTimeout(r,1));if(G.debug.game.ticks%200<20&&G.debug.game.human.tiles<60000)window.__strike();h.step(Array.from({length:20},()=>[]),false)}while(h.busy)await new Promise(r=>setTimeout(r,2));window.requestAnimationFrame=window.__raf;window.__done=true})()})()`);
  log('Start');
  let last = -1;
  while (!(await ev('!!window.__done'))) { const k = await ev('G.debug.game.ticks/600|0'); if (k !== last && k % 5 === 0) { last = k; log('Minute', k); } await wait(1000); }
  await ev('G.ui.setPaused(false)'); await wait(6000);
  log(JSON.stringify(await ev("(()=>{const g=G.debug.game;return {min:g.ticks/600,land:g.human.tiles,lebt:g.human.alive,einheiten:g.units.length,reiche:g.players.filter(p=>p&&p.alive).length,heapMB:performance.memory.usedJSHeapSize/1e6|0}})()")));
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 300 });
  const top = (m, n) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => k + ' ' + v.toFixed(1)).join(' | ');
  for (const [z, sec, hot] of [[1.2, 8], [5, 8], [14, 8, 1], [45, 8, 1]]) {
    await ev(`(()=>{const g=G.debug.game,h=g.human,v=G.debug.view;let b=-1;for(const q of h.border)if(b<0||q%g.W>b%g.W)b=q;if(b<0)b=(g.H*.3|0)*g.W+(g.W>>1);if(${hot||0}){const m=new Map();for(const u of g.units){if(!u||u.active===false||u.tile===undefined)continue;const k=((u.tile/g.W/40)|0)*1000+((u.tile%g.W/60)|0),e=m.get(k)||{n:0,t:0};e.n+=G.isStruct(u.type)?.3:1;if(!G.isStruct(u.type))e.t=u.tile;m.set(k,e)}let c={n:-1};for(const e of m.values())if(e.n>c.n&&e.t)c=e;b=c.t;window.__hot=c.n}v.fly=null;v.zoomStop();v.cam.x=b%g.W;v.cam.y=(b/g.W)|0;v.cam.z=${z};v.clampCam()})()`);
    await wait(6000);
    const f0 = await ev('(()=>{window.__f=0;const c=()=>{window.__f++;requestAnimationFrame(c)};requestAnimationFrame(c);return G.debug.game.ticks})()');
    await cdp.send('Profiler.start'); await wait(sec * 1000);
    const pr = (await cdp.send('Profiler.stop')).profile, [fr, t1] = await ev('[window.__f,G.debug.game.ticks]');
    const N = new Map(), par = new Map(); for (const n of pr.nodes) { N.set(n.id, n.callFrame.functionName + ':' + (n.callFrame.lineNumber + 1)); for (const c of n.children || []) par.set(c, n.id); }
    const up = (i) => { const p = new Set(); while (i !== undefined) { p.add(N.get(i)); i = par.get(i); } p.delete('(root):0'); return p; };
    const incl = new Map(), self = new Map(), bl = []; let cur = null, busy = 0;
    pr.samples.forEach((s, i) => { const d = (pr.timeDeltas[i + 1] || 0) / 1000, nm = N.get(s); if (nm.startsWith('(idle)')) { if (cur && cur.ms > 12) bl.push(cur); cur = null; return; } busy += d; if (!cur) cur = { ms: 0, f: new Map() }; cur.ms += d; self.set(nm, (self.get(nm) || 0) + d); for (const k of up(s)) { incl.set(k, (incl.get(k) || 0) + d); cur.f.set(k, (cur.f.get(k) || 0) + d); } });
    log(`z ${z}: ${(fr / sec).toFixed(0)} Bilder/s, Ticks/s ${((t1 - f0) / sec).toFixed(1)}, Seite beschäftigt ${(busy / sec / 10).toFixed(0)} %, ms pro Sekunde:`);
    const per = (m) => { for (const [k, v] of m) m.set(k, v / sec); return m; };
    console.log('  mit allem darin: ' + top(per(incl), 40)); console.log('  selbst: ' + top(per(self), 25));
    bl.sort((x, y) => y.ms - x.ms); for (const x of bl.slice(0, 4)) console.log('  Block ' + x.ms.toFixed(0) + ' ms: ' + top(x.f, 10));
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
