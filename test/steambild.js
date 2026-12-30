// Pictures of the Steam version (doku/plan-12-3d-steam.md): one small country with every kind of building, ships, mountains,
// forest and coast (scene 163), without waiting for a whole game. Under a minute.
//   python3 tools/build.py steam && node test/steambild.js <ordner> [ort,ort ...] [zoom,zoom ...]
// ort: stadt, fabrik, hafen, see, silo, flugplatz, abwehr, posten, front, all (default stadt,hafen), or x:y in fields
// zoom: device pixels per art pixel, 1 (middle) to 16 (as near as it goes), default 4,12; 0.5 and less: far
//   FX=boom|atom|hydro|pop|schiff: an effect at the place, pictures MS=100,600,2000 ms after it; TEXT=1: with the bars of the game
//   HTML=... another page (build/pixel.html: today), W=1600 H=900 DPR=1, WARTE=2500 ms before each picture, JS='...' run before
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), E = process.env;
const dir = process.argv[2], orte = (process.argv[3] || 'stadt,hafen').split(','), zooms = (process.argv[4] || '4,12').split(',').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: +(E.W || 1600), height: +(E.H || 900) }, deviceScaleFactor: +(E.DPR || 1) }), bad = [];
  p.on('pageerror', (e) => bad.push(e.stack || e.message)); p.on('console', (m) => { if (m.type() === 'error' || /Steam/.test(m.text())) bad.push(m.text()); });
  await p.goto('file://' + path.resolve(E.HTML || path.join(__dirname, '../app/spiel/steam.html')) + '?worker=0' + (E.Q || ''));
  await p.waitForFunction(() => globalThis.G && G.Neuheiten && G.debug, null, { timeout: 60000 });
  await p.evaluate(() => G.Neuheiten.start(163));
  await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 }); await p.waitForTimeout(1200);
  const at = await p.evaluate((text) => {
    const g = G.debug.game, v = G.debug.view, h = g.human, UT = G.UT, P = {}; if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
    if (!text) { const s = document.createElement('style'); s.textContent = 'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}#nwBar,#hotbar,.modal{display:none!important}'; document.head.appendChild(s); for (const id of ['nwBar', 'lvBar', 'hud', 'hotbar', 'panel', 'top', 'weBar', 'bar']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; } }
    const put = (name, t, x, y, lv) => { try { const u = g.levelPlace(h, t, x, y, lv); if (u === null) return; P[name] = [x, y]; } catch (e) { console.error('Steam put', name, e.message); } };
    put('silo', UT.SILO, 8, 11, 12); put('flugplatz', UT.AIRFIELD, 22, 11, 15); put('radar', UT.RADAR, 15, 5, 12); put('posten', UT.DEFENSE, 42, 18, 12); put('abwehr2', UT.SAM2, 36, 5, 10);
    Object.assign(P, { stadt: [25, 19], stadt5: [32, 19], stadt3: [18, 19], hafen: [34, 26], fabrik: [41, 11], abwehr: [30, 4], see: [34, 31], front: [45, 14], all: [24, 16] }); return P;
  }, E.TEXT);
  if (E.JS) await p.evaluate(E.JS);
  await p.waitForTimeout(1500); fs.mkdirSync(dir, { recursive: true });
  for (const o of orte) for (const z of zooms) {
    const q = /:/.test(o) ? o.split(':').map(Number) : at[o]; if (!q) { console.log('kein Ort', o, Object.keys(at)); continue; }
    await p.evaluate(([x, y, z]) => { const v = G.debug.view, K = G.PixWorld.K(G.debug.game); v.fly = null; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = z * K / v.dpr; v.clampCam(); }, [q[0], q[1], z]);
    await p.waitForTimeout(+(E.WARTE || 2500));
    const shot = async (n) => { const f = path.join(dir, o.replace(':', '-') + '_' + z + n + '.png'); await p.screenshot({ path: f }); console.log(f); };
    if (!E.FX) { await shot(''); continue; }
    let t0 = await p.evaluate(([fx, x, y]) => { const g = G.debug.game, UT = G.UT, F = { boom: { k: 'boom', r: 3, t: UT.CRUISE }, atom: { k: 'boom', r: 9, t: UT.ATOM }, hydro: { k: 'boom', r: 16, big: true, t: UT.HYDRO }, pop: { k: 'pop' }, schiff: { k: 'shipboom', a: 0.6 } }[fx]; g.fx.push(Object.assign({ x: x, y: y }, F)); return performance.now(); }, [E.FX, q[0], q[1]]);
    for (const ms of (E.MS || '100,600,2000').split(',').map(Number)) { await p.waitForFunction((t) => performance.now() >= t, t0 + ms, { polling: 'raf' }); await shot('_' + E.FX + ms); }
  }
  const s = await p.evaluate(() => new Promise((r) => { const v = G.debug.view, t = []; let n = 0; const f = () => { const a = performance.now(); v.draw(0, performance.now()); t.push(performance.now() - a); if (++n < 20) requestAnimationFrame(f); else { t.sort((x, y) => x - y); r({ bild_ms: +t[10].toFixed(1), steam: G.Steam && G.Steam.stats }); } }; f(); }));
  console.log(JSON.stringify(s)); if (bad.length) { console.log('FEHLER', bad.slice(0, 6)); process.exitCode = 1; } await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
