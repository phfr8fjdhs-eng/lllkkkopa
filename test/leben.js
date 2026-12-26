// «Rework», life on the map (src/06y_leben.js), in the browser: every place runs through its states without an error,
// it leaves the canvas as it was, zoomed out it draws nothing at all, it fades in without a jump, and what it costs.
// python3 tools/build.py && node test/leben.js
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] }), page = await browser.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?worker=0&rework=1');
  await page.waitForTimeout(500);
  await page.evaluate(() => G.Neuheiten.start(314));
  await page.waitForFunction(() => G.debug.game && G.debug.game.attacks.some((a) => a.active && a.tid), null, { timeout: 90000 });
  await page.waitForTimeout(3000);
  const R = await page.evaluate(() => {
    const g = G.debug.game, L = G.Leben, p = g.human, bad = [], cost = {}; g.tick = function () {};
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = 700; const ctx = cv.getContext('2d'); let calls = 0;
    const count = {}; for (const k of ['drawImage', 'fillRect', 'fill', 'stroke']) { const f = ctx[k].bind(ctx); count[k] = f; ctx[k] = function () { calls++; return f.apply(null, arguments); }; }
    // the fade: 0 while the pictures stand still, 1 at the first stop of the zoom with them (0.5), no jump between
    let last = 0; for (let d = 0.2; d <= 0.6; d += 0.005) { const a = L.at(d); if (a < last - 1e-9 || a - last > 0.08) bad.push('fade jumps at ' + d.toFixed(3)); last = a; }
    if (L.at(0.35) !== 0 || L.at(0.5) !== 1) bad.push('fade does not end where the zoom stops');
    const M = { cars: [], main: null, road: [-60, 40, 60, 40], smoke: [[50, -30, 4]], line: [-50, 20], cranes: [[20, 10, 46], [42, 10, 46]], freight: [20, 30, 80], apron: [-60, -40, 60, 0], run: { w: 14 }, tower: [50, -50], silos: [[-30, -20], [20, -20]], r: 13, gate: [0, 40], launch: [[-20, 0, 0], [20, 0, 0]], big: [0, 0], guns: [[10, 0]] };
    const way = { way: [-70, 0, 0, 5, 70, 0], w: 8 }; way.q = way.way; way.l = [0, 70, 140]; way.len = 140; M.cars = [way]; M.main = way;
    const states = { city: [{}, { repLv: 3 }], port: [{}, { shut: 99 }], silo: [{}, { arm: { from: g.ticks - 30, len: 100 } }], site: [0, 1, 2, 3].map((i) => ({ buildStart: g.ticks - 25 * i - 5, buildEnd: g.ticks + 100 - 25 * i - 5 })), factory: ['ware', 'oel', 'stahl', 'elek', 'food', 'gold', 'lux', 'auto', 'geraet', 'plast', 'panzer'].map((k) => ({ look: k })) };
    const base = p.units.find((u) => u.type === G.UT.CITY); 
    let n0 = 0; for (const kind in L.PLACE) for (const st of states[kind] || [{}]) {
      const u = Object.assign(Object.create(base), { site: -1, repLv: 0, repC: 0, shut: 0, arm: null }, st), S = {}, U = 0.5, m = st.look && st.look !== 'ware' ? G.Oben.build('factory', 1 + (n0 = (n0 + 3) % 9), { type: 0, seed: 5, made: st.look }).meta : M; let t0 = 0, n = 0;   // (every kind of works with its own picture)
      for (const k of [0, 1]) {
        L.k = k; calls = 0; const a = performance.now();
        for (let now = 50000; now < 90000; now += 330) {
          G.Rework.frame(); ctx.globalAlpha = 0.7; const X = (x) => 450 + x * U, Y = (x, y) => 350 + y * U; n++;
          L.place(ctx, g, u, kind, m, { X, Y, T: (name, x, y, w, m, arg, flat, z) => G.Rework.thing(ctx, name, X(x), Y(x, y), w, m || 32, p, U * (z || 1), 1, arg, flat), dot: (x, y, c, w) => { ctx.fillStyle = c; ctx.fillRect(X(x), Y(x, y), w, w); }, smoke: () => {}, U, dpr: 1, now, S, id: 7, p, land: 60000, shot: { at: 52000, a: 1, n: 1 }, put: (name, x, y, z) => G.Rework.thing(ctx, name, x, y, 0, 1, p, U * z, 1, undefined, true) });
          if (Math.abs(ctx.globalAlpha - 0.7) > 1e-6) { bad.push(kind + ' leaves another alpha'); break; }
        }
        if (k === 0 && calls) bad.push(kind + ' draws while it is far away'); if (k === 1 && !calls && !(kind === 'city' && !st.repLv)) bad.push(kind + ' ' + (st.look || '') + ' shows nothing'); if (k === 1 && calls && kind === 'city' && !st.repLv) bad.push('a whole town draws something extra'); t0 = performance.now() - a;
      }
      cost[kind] = Math.max(cost[kind] || 0, +(t0 / 121).toFixed(3));
    }
    // the front and the birds over a whole screen
    const at = g.attacks.find((a) => a.active && a.tid), z = 30, bx = at.cx === undefined ? 149 : at.cx, by = at.cy === undefined ? 80 : at.cy, ox = 450 - bx * z, oy = 350 - by * z; const seen = new Set();
    L.k = 0; calls = 0; for (let i = 0; i < 50; i++) { L.front(ctx, g, z, ox, oy, 900, 700, 1e6 + i * 16, 1, 0.5); L.wild(ctx, g, z, ox, oy, 900, 700, 1e6 + i * 16, 0.5); } if (calls) bad.push('front or birds draw while far away');
    L.k = 1; let a0 = performance.now(); for (let i = 0; i < 1500; i++) { G.Rework.frame(); L.front(ctx, g, z, ox, oy, 900, 700, 2e6 + i * 33, 1, 0.5); for (const s of L.spots) seen.add(s.k); if (L.spots.length > 30) bad.push('too many spots'); } cost.front = +((performance.now() - a0) / 1500).toFixed(3);
    a0 = performance.now(); for (let i = 0; i < 1500; i++) L.wild(ctx, g, z, ox, oy, 900, 700, 2e6 + i * 33, 0.5); cost.birds = +((performance.now() - a0) / 1500).toFixed(3);
    for (const k of ['shell', 'rifle', 'run', 'smoke', 'tank', 'how', 'mlrs', 'duel']) if (!seen.has(k)) bad.push('never at the front: ' + k);
    // the flag: down, up, then still
    const S = {}, f = g.lv.foes[0]; L.flag(S, f, 0); let low = 1, w = null; for (let t = 100; t < 4000; t += 50) { w = L.flag(S, p, t); low = Math.min(low, w[1]); } if (low > 0.05 || w[0] !== p || w[1] !== 1) bad.push('the flag does not change');
    return { bad: bad, cost: cost };
  });
  console.log('Millisekunden pro Bild und Ort:', JSON.stringify(R.cost));
  for (const b of R.bad.concat(errs)) console.log('FEHLER', b);
  console.log(R.bad.length + errs.length ? 'nicht gut' : 'alles gut');
  await browser.close(); process.exit(R.bad.length + errs.length ? 1 : 0);
})();
