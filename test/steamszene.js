// A scene of «Änderungen» on the Steam page, tick by tick on a clock of its own, with pictures at chosen ticks. After the build:
//   tools/steam/schwer.sh node test/steamszene.js <ordner> <szene> <x:y> <zoom,...> <tick,...>
// zoom: CSS pixels per field. Between the pictures only the last 40 ticks are drawn (VOR=...), so it goes fast.
//   JS='...' before the first tick (g, v), AUGE='UT.BOMBER' the camera goes with the first of this kind (MIT=2: the third),
//   SCHRITT='...' after every tick, W, H; TEXT=1 with the bars of the game
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), E = process.env, [, , dir, n, at, zs, ts] = process.argv, [X, Y] = at.split(':').map(Number), Z = zs.split(',').map(Number), T = ts.split(',').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: +(E.W || 1000), height: +(E.H || 700) } }), bad = []; fs.mkdirSync(dir, { recursive: true });
  p.on('pageerror', (e) => bad.push(e.stack || e.message)); p.on('console', (m) => { if (!/Bild fehlt|Failed to load/.test(m.text()) && (m.type() === 'error' || /Steam|Effekte|NAN/.test(m.text()))) bad.push(m.text()); });
  await p.goto('file://' + path.resolve(path.join(__dirname, '../app/spiel/steam.html')) + '?worker=0'); await p.waitForFunction(() => globalThis.G && G.Neuheiten && G.debug, null, { timeout: 60000 });
  await p.evaluate((n) => G.Neuheiten.start(n), +n); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 }); await p.waitForTimeout(600);
  await p.evaluate(([X, Y, z, text, js, auge, mit, step]) => {
    const g = G.debug.game, v = G.debug.view, UT = G.UT, F = G.Steam.FX; if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; } void UT;
    if (!text) { const s = document.createElement('style'); s.textContent = 'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}#nwBar,#hotbar,.modal{display:none!important}'; document.head.appendChild(s); for (const id of ['nwBar', 'lvBar', 'hud', 'hotbar', 'panel', 'top', 'weBar', 'bar']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; } }
    const S = globalThis.SZ = { n: 0 }, tick = g.tick, draw = v.draw; g.tick = function () {}; v.draw = function () {}; F.clock = performance.now(); if (js) new Function('g', 'v', js)(g, v); const st = step ? new Function('g', 'v', 'n', step) : null, eye = auge ? new Function('UT', 'return ' + auge)(UT) : null;
    S.cam = (z) => { v.fly = null; const l = eye === null ? [] : g.units.filter((u) => u.active && u.type === eye && !(u.delay > 0)), q = l[Math.min(l.length - 1, mit)]; v.cam.x = q ? q.x + 0.5 : X + 0.5; v.cam.y = q ? q.y + 0.5 : Y + 0.5; v.cam.z = z || v.cam.z; v.clampCam(); };
    S.draw = () => draw.call(v, 0.5, F.clock); S.run = (to, vor) => { while (S.n < to) { const far = to - S.n > vor; tick.call(g); S.n++; if (st) st(g, v, S.n); if (far) { g.fx.length = 0; F.clock += 100; if (S.n % 25 === 0) S.draw(); continue; } S.cam(); for (let i = 0; i < 2; i++) { F.clock += 50; F.skip = i < 1 || S.n < to; S.draw(); } F.skip = false; } };
    S.cam(z); S.draw();
  }, [X, Y, Z[0], E.TEXT || '', E.JS || '', E.AUGE || '', +(E.MIT || 0), E.SCHRITT || '']);
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(300); await p.evaluate(() => { G.Steam.FX.clock += 50; SZ.draw(); }); }
  for (const t of T) {
    await p.evaluate(([t, vor]) => SZ.run(t, vor), [t, +(E.VOR || 40)]);
    for (const z of Z) { await p.evaluate((z) => { SZ.cam(z); SZ.draw(); }, z); for (let i = 0; i < 8; i++) { await p.waitForTimeout(250); if (await p.evaluate(() => { SZ.draw(); return G.Steam.stats.open === 0; }) && i > 2) break; } await p.evaluate(() => SZ.draw()); const f = path.join(dir, n + '_' + z + '_' + String(t).padStart(4, '0') + '.png'); await p.screenshot({ path: f }); console.log(f, JSON.stringify(await p.evaluate(() => ({ live: G.Steam.FX.live, k: G.Steam.FX.scars.length, mb: Math.round(G.Steam.stats.bytes / 1e6) })))); }
  }
  if (bad.length) { console.log('FEHLER', bad.slice(0, 5)); process.exitCode = 1; } else console.log('Szene in Ordnung'); await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
