// «Rework», the page «Handel» (src/07h_handel.js): the button «Was bringt Handel?», the gold of each contract and the sum are what is
// really paid; the line of a delivery runs under its ship. First `python3 tools/build.py`.
//   node test/handel_ui.js [folder for pictures]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), OUT = process.argv[2]; if (OUT) require('fs').mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x === undefined ? '' : ' | ' + x)); if (!c) bad++; };
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox'] }), p = await (await br.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); const shot = (n) => OUT ? p.screenshot({ path: path.join(OUT, n + '.png') }) : null;
  await p.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?worker=0'); await p.waitForTimeout(500);
  await p.evaluate(() => G.Neuheiten.start(396));
  await p.waitForFunction(() => { const g = G.debug.game; return g && g.ticks > 400 && g.units.some((u) => u.type === G.UT.TRADE && u.load > 0 && u.path && u.pi > u.path.length * 0.25 && u.pi < u.path.length * 0.6); }, null, { timeout: 120000 }); await shot('karte');
  const l = await p.evaluate(() => { let n = 0, far = 0, step = 0; for (const u of G.debug.game.units) { if (u.type !== G.UT.TRADE || !(u.load > 0) || !u.path || !G.Fahrt.seen(u)) continue; n++; let a = null, t = null; G.Fahrt.ahead(G.debug.game, u, 1, (x, y) => { if (a) { const h = Math.atan2(y - a[1], x - a[0]), d = Math.hypot(y - a[1], x - a[0]); if (t !== null && d > 0.5) step = Math.max(step, Math.abs(Math.atan2(Math.sin(h - t), Math.cos(h - t)))); if (d > 0.5) t = h; } a = [x, y]; }); far = Math.max(far, Math.hypot(a[0] - u.vx, a[1] - u.vy)); } return { n, far, step }; });
  ok(l.n > 0 && l.far < 0.5, 'die Linie endet am gezeigten Schiff', JSON.stringify(l)); ok(l.step < 0.6, 'und hat keine Ecken');
  await p.evaluate(() => G.Welt.open('handel')); await p.waitForTimeout(400); ok(await p.evaluate(() => !!document.querySelector('.hdInf button') && /Gold\/min/.test(document.querySelector('.hdInf').textContent)), 'der Knopf und die Summe sind da', await p.evaluate(() => document.querySelector('.hdInf').textContent));
  await p.click('.hdInf button'); await p.waitForTimeout(200); ok(await p.evaluate(() => document.querySelectorAll('.hdInf dt').length === 5 && !/undefined|NaN|ß/.test(document.querySelector('#weCard').textContent)), 'offen: fünf kurze Regeln'); await shot('handel');
  ok(await p.evaluate(() => [...document.querySelectorAll('.hdQ small')].filter((e) => /Gold\/min/.test(e.textContent)).length >= 2), 'jeder Vertrag zeigt sein Gold');
  // what is promised against what is paid over three minutes of the game
  const r = await p.evaluate(() => { const g = G.debug.game, h = g.human, sp = g.spend, ea = g.earn; let got = 0, paid = 0, say = 0, n = 0; g.earn = function (q, k, v) { if (q === h && k === 'deal') got += v; return ea.apply(this, arguments); }; g.spend = function (q, k, v) { if (q === h && k === 'buy') paid += v; return sp.apply(this, arguments); };
    for (let i = 0; i < 1500; i++) g.tick(); got = paid = 0;
    for (let i = 0; i < 3000; i++) { g.tick(); g.fx.length = 0; if (i % 50 === 0) { say += g.dealGold(g.deals.find((d) => d.a === h.id), h); n++; } } delete g.earn; delete g.spend; return { got: got / 5, say: say / n, paid: paid / 5 }; });
  ok(Math.abs(r.got - r.say) < 0.25 * r.got, 'gezeigt ist ungefähr, was kommt', JSON.stringify(r));
  await p.evaluate(() => G.Welt.open('land')); await p.waitForTimeout(300); ok(await p.evaluate(() => !!document.querySelector('.hdInf')), 'auch bei einem Land'); await shot('land');
  await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => G.Welt.open('handel')); await p.waitForTimeout(300); ok(await p.evaluate(() => { const w = document.querySelector('.hdInf').getBoundingClientRect().right; return [...document.querySelectorAll('.hdInf *, .hdQ *')].every((e) => e.getBoundingClientRect().right <= w + 1); }), 'auf dem Handy ragt nichts hinaus', await p.evaluate(() => { const w = document.querySelector('.hdInf').getBoundingClientRect().right; return [...document.querySelectorAll('#weCard *')].filter((e) => e.getBoundingClientRect().right > w + 1).slice(0, 4).map((e) => e.tagName + '.' + e.className + ':' + e.textContent.slice(0, 30)).join(' | '); })); await shot('handy');
  ok(!errs.length, 'keine Fehler', errs.slice(0, 3).join(' / ')); await br.close(); console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
})();
