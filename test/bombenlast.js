// «Rework»: was viele Einschläge zugleich kosten (1.1.2027, Lenno: «es darf nicht laggen wegen so was»).
//   node test/bombenlast.js [html] [Einschläge pro Sekunde]      (nach dem Build, etwa 30 s)
// Szene 375 von nah, acht Sekunden lang fallen Bomben, Marschflugkörper und zwei Atombomben auf dieselbe Gegend. Gemessen:
// Bilder pro Sekunde und das längste Bild, ohne und mit Einschlägen (ohne Grafikkarte: nur zum Vergleichen zweier Stände).
'use strict';
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })(), path = require('path');
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await br.newContext({ viewport: { width: 1000, height: 640 } })).newPage(); let bad = 0;
  p.on('pageerror', (e) => { bad++; console.log('FEHLER', e.message); });
  await p.goto('file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')) + '?worker=0'); await p.waitForTimeout(700);
  await p.evaluate(() => G.Neuheiten.start(375)); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
  await p.evaluate(() => { const v = G.debug.view; v.cam.x = 226; v.cam.y = 84; v.cam.z = 16; }); await p.waitForTimeout(5000);
  const go = (rate, sec) => p.evaluate(([rate, sec]) => new Promise((done) => {
    const g = G.debug.game, UT = G.UT, t0 = performance.now(); let n = 0, last = t0, worst = 0, k = 0; const r = (i) => { const v = Math.sin(i * 12.9) * 43758.5; return v - Math.floor(v); };
    (function f() { const t = performance.now(); worst = Math.max(worst, t - last); last = t; n++; while (rate && k < (t - t0) / 1000 * rate) { k++; const x = Math.round(212 + 28 * r(k)), y = Math.round(74 + 20 * r(k + 500)); g.fx.push(k % 60 === 30 ? { k: 'boom', x, y, r: 30, t: UT.ATOM } : k % 2 ? { k: 'boom', x, y, r: 5, t: UT.CRUISE } : { k: 'boom', x, y, r: 6, bombs: true }); } if (t - t0 < sec * 1000) requestAnimationFrame(f); else done([n / sec, worst]); })();
  }), [rate, sec]);
  const a = await go(0, 4), b = await go(+(process.argv[3] || 15), 8); console.log('ohne Einschläge ' + a[0].toFixed(1) + ' Bilder/s, längstes ' + Math.round(a[1]) + ' ms; mit Einschlägen ' + b[0].toFixed(1) + ' Bilder/s, längstes ' + Math.round(b[1]) + ' ms');
  await br.close(); process.exit(bad ? 1 : 0);
})();
