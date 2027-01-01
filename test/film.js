// Pictures of something that moves, as a sheet: a scene of «Änderungen» with the clock in the hand of the test (every
// picture exactly STEP ms after the last, however slow this machine is). For looking at rockets, landings, hits from near.
//   node test/film.js <scene> <out.png>      (after the build)
//   SETUP='js' run once when the scene plays (g, me, foe, UT, G, v: the view), WARTE=seconds of play before
//   PICK='js' an expression giving { x, y } (fields) to look at, each picture; null: nothing yet (at most WAIT=40 s of play)
//   Z=60 zoom, STEP=100 ms, N=24 pictures, W=300 H=220 each, COLS=6, END='js' stop when true, LOG='js' printed per picture
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), E = process.env, sharp = require(E.SHARP || '/opt/npm-tools/node_modules/sharp');
const SC = +process.argv[2], OUT = process.argv[3], STEP = +(E.STEP || 100), N = +(E.N || 24), W = +(E.W || 300), H = +(E.H || 220), COLS = +(E.COLS || 6), Z = +(E.Z || 60);
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await br.newContext({ viewport: { width: 900, height: 640 } })).newPage();
  p.on('pageerror', (e) => console.log('FEHLER', e.stack.split('\n').slice(0, 3).join(' ').replace(/file:\S*:(\d+):\d+/g, '$1')));
  await p.addInitScript(() => {
    let t = 1000, q = [], id = 1; const real = window.requestAnimationFrame.bind(window), now0 = performance.now.bind(performance); let held = false;
    window.requestAnimationFrame = (f) => { if (!held) return real(() => f(performance.now())); q.push([id, f]); return id++; }; const ca = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = (i) => { q = q.filter((e) => e[0] !== i); ca(i); };
    performance.now = () => held ? t : now0();
    window.__hold = () => { t = now0(); held = true; }; window.__step = (ms) => { t += ms; const l = q; q = []; for (const e of l) e[1](t); };
  });
  await p.goto('file://' + path.resolve(E.HTML || path.join(__dirname, '..', 'build', 'pixel.html')) + '?worker=0' + (E.Q || '')); await p.waitForTimeout(700);
  await p.evaluate((n) => G.Neuheiten.start(n), SC); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 90000 }); await p.waitForTimeout(600);
  await p.evaluate((z) => { const v = G.debug.view; if (v.nwTour) v.nwTour.off = v.nwTour.done = true; const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden!important} #cv,#cv ~ canvas,canvas{visibility:visible!important}'; document.head.append(st); window.__z = z; window.__hold(); }, Z);
  const env = 'const g=G.debug.game,v=G.debug.view,UT=G.UT,me=g.human,foe=g.lv&&g.lv.foes[0];';
  // (in short runs: the game may only make so many ticks before the page gets its turn again)
  const run = async (ms, step) => { const k = step || 50; for (let t = 0; t < ms; t += k * 10) { await p.evaluate(([n, s]) => { for (let i = 0; i < n; i++) window.__step(s); }, [Math.min(10, Math.ceil((ms - t) / k)), k]); if (ms > 500) await p.waitForTimeout(4); } };
  if (E.WARTE) await run(E.WARTE * 1000); if (E.SETUP) await p.evaluate('(()=>{' + env + E.SETUP + '})()');
  const pick = () => p.evaluate(`(()=>{${env} const q=(${E.PICK || '({x:g.W/2,y:g.H/2})'}); if(!q) return false; v.fly=null; if(v.zoomStop) v.zoomStop(); v.cam.x=q.x+.5; v.cam.y=q.y+.5; v.cam.z=window.__z; if(v.clampCam) v.clampCam(); return true;})()`);
  let w = 0; while (!(await pick()) && w < +(E.WAIT || 40) * 1000) { await run(100); w += 100; }
  await run(50); await p.waitForTimeout(2500); const L = [], box = await p.evaluate(() => { const r = document.getElementById('cv').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  for (let i = 0; i < N; i++) {
    await pick(); await run(STEP, Math.min(STEP, 50)); await p.waitForTimeout(+(E.PAUSE || 60));
    if (E.LOG) console.log(i, await p.evaluate(`(()=>{${env} return JSON.stringify(${E.LOG});})()`));
    L.push({ input: await p.screenshot({ clip: { x: box[0] - W / 2, y: box[1] - H / 2, width: W, height: H } }), left: (i % COLS) * W, top: Math.floor(i / COLS) * H });
    if (E.END && await p.evaluate(`(()=>{${env} return !!(${E.END});})()`)) break;
  }
  await sharp({ create: { width: W * Math.min(COLS, L.length), height: H * Math.ceil(L.length / COLS), channels: 3, background: '#000' } }).composite(L).png().toFile(OUT); await br.close(); console.log('geschrieben', OUT);
})().catch((e) => { console.error(e); process.exit(1); });
