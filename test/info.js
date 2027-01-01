// «Rework», the box «Info» of the research (src/07r_info.js): every step of every line has its text, in a real page each one is
// opened without an error, and what the economy steps promise is what the rules give. First `python3 tools/build.py`.
//   node test/info.js [folder for pictures]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), OUT = process.argv[2]; if (OUT) require('fs').mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x === undefined ? '' : ' | ' + x)); if (!c) bad++; };
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox'] }), p = await (await br.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?worker=0'); await p.waitForTimeout(500);
  await p.evaluate(() => G.Neuheiten.start(394)); await p.waitForFunction(() => G.debug.game && G.debug.game.ticks > 300, null, { timeout: 90000 });
  const shot = (n) => OUT ? p.screenshot({ path: path.join(OUT, n + '.png') }) : null;
  const r = await p.evaluate(() => {
    const g = G.debug.game, h = g.human, out = { n: 0, miss: [], odd: [], eco: [] };
    for (const l of G.LINES) for (const t of l.steps) {
      if (!G.TECH_BY[t.id]) continue; out.n++;
      G.Baum.show(t.id); const b = document.querySelector('.bmInfo'), s = b ? b.textContent : '';
      if (!b || b.querySelectorAll('.inB dt').length !== 5 || !b.querySelector('.inT').textContent) out.miss.push(t.id);
      if (/undefined|NaN|Infinity|ß/.test(s)) out.odd.push(t.id);
    }
    // the promise against the rules: the same player with one step more
    const more = (id) => Object.create(h, { tech: { value: Object.assign({}, h.tech, { [id]: 1 }) } });
    for (const [id, f] of [['Lindu', 'fabMul'], ['Lstadt', 'ecoMul'], ['Lbahn', 'railMul']]) {
      const k = id.slice(1), lv = g.lineLv(h, k) + 1, t = G.TECH_BY[id + lv], src = k === 'stadt' ? h.finM.city : h.units.reduce((n, u) => n + (u.type === G.UT.FACTORY ? u.make || 0 : 0), 0), v = G.Info.gain(g, h, t), w = src * (g[f](more(t.id)) / g[f](h) - 1);
      out.eco.push([t.id, Math.round(v), Math.round(w)]);
    }
    out.best = G.Info.best(g, h); out.sea = G.Info.gain(g, h, G.TECH_BY.Lraff1);
    return out;
  });
  ok(r.n > 90 && !r.miss.length, r.n + ' Stufen mit vollem Info', r.miss.join(' ')); ok(!r.odd.length, 'kein kaputter Text', r.odd.join(' '));
  ok(r.eco.every((e) => e[1] > 0 && Math.abs(e[1] - e[2]) < 0.02 * e[2] + 2), 'der versprochene Gewinn stimmt mit den Regeln', JSON.stringify(r.eco));
  ok(!!r.best, '«lohnt sich jetzt» zeigt etwas', r.best); ok(r.sea === 0, 'ohne Fabrik auf Öl bringt die Raffinerie nichts', r.sea);
  for (const id of ['Lindu1', 'Lraff1', 'Laegis1', 'Lschlacht2']) { await p.evaluate((i) => G.Baum.show(i), id); await p.waitForTimeout(250); await shot(id); }
  await p.evaluate(() => G.Baum.show('Lindu1')); await p.click('.inH'); ok(await p.evaluate(() => !document.querySelector('.inB dl')), 'das Info lässt sich zuklappen'); await p.click('.inH');
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300); ok(await p.evaluate(() => document.querySelector('.bmSide').scrollWidth <= document.querySelector('.bmSide').clientWidth + 1), 'auf dem Handy ragt nichts hinaus'); await shot('handy');
  ok(!errs.length, 'keine Fehler', errs.slice(0, 3).join(' / ')); await br.close(); console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
})();
