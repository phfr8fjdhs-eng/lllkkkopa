// «Rework», Schienen (src/06s_schiene.js), im Browser auf der Erde (nach dem Build).
//   node test/schiene.js [ordner]
// Geprüft: die Vorschau zeigt genau die Strecken, die nachher gebaut werden; das gezeichnete Gleis bleibt auf dem Weg des
// Spiels (höchstens 1.6 Felder daneben), ohne Sprung und ohne Knick; wo Wasser darunter liegt, steht eine Brücke;
// die Züge fahren auf dem Gleis. Mit Ordner: ein Bild davon.
'use strict';
const { chromium } = require('playwright'), path = require('path');
const dir = process.argv[2], page = 'file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?worker=0&karte=erde&rework=1';
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage(), er = [];
  p.on('pageerror', (e) => er.push(String(e.stack || e)));
  await p.goto(page); await p.waitForTimeout(500); await p.click('#fStart');
  await p.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 300000 });
  await p.evaluate(() => document.getElementById('bPause').click());
  const bad = await p.evaluate(() => {
    const g = G.debug.game, W = g.W, U = G.UT, h = g.human, lats = g.map.rowLat, out = []; let y = 0; for (let k = 0; k < g.H; k++) if (Math.abs(lats[k] - 46.5) < Math.abs(lats[y] - 46.5)) y = k;
    const x = Math.round(((2 - G.EARTH_LON0 + 360) % 360) / 360 * W), sum = { made: 0, same: 0, off: 0, turn: 0, wet: 0, bridges: 0 };
    for (let a = -45; a <= 45; a++) for (let e = -65; e <= 65; e++) { const q = (y + a) * W + x + e; if (g.map.land[q] && g.owner[q] !== h.id) g.conquer(h, q); }
    const rails = () => { g.railDirty = true; for (let i = 0; i < 9; i++) g.rebuildRails(); };
    const put = (type, X, Y, l) => { X += x; Y += y; for (let r = 0; r < 9; r++) for (let a = -r; a <= r; a++) for (let e = -r; e <= r; e++) if (g.map.land[(Y + a) * W + X + e]) { g.levelPlace(h, type, X + e, Y + a, l); rails(); return; } };
    for (const [t, X, Y, l] of [[U.FACTORY, 0, 0, 6], [U.CITY, 22, 9, 8], [U.CITY, -24, 14, 3], [U.CITY, 6, -26, 20], [U.CITY, -30, -18, 1], [U.CITY, 34, -14, 5]]) put(t, X, Y, l);
    for (const [k, X, Y] of [[U.CITY, 14, 26], [U.CITY, -14, -30], [U.FACTORY, 42, 18], [U.CITY, -40, 30]]) {
      const t = (y + Y) * W + x + X; if (!g.map.land[t]) continue;
      const pl = G.Schiene.plan(g, h, k, t).paths.map((q) => [...q].join()).sort(), had = new Set(g.rails); if (!g.levelPlace(h, k, t % W, t / W | 0, 3)) { out.push('nicht gebaut ' + X + ',' + Y); continue; } rails();
      const now = g.rails.filter((e) => !had.has(e)).map((e) => [...e.path].join()).sort(); sum.made += now.length; const back = new Set(pl);
      for (const q of now) if (back.has(q) || back.has(q.split(',').reverse().join())) sum.same++; else out.push('Vorschau zeigt eine andere Strecke als gebaut bei ' + X + ',' + Y);
      if (pl.length !== now.length) out.push('Vorschau ' + pl.length + ' Strecken, gebaut ' + now.length + ' bei ' + X + ',' + Y);
    }
    const A = { x: 0, y: 0, a: 0 }, wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
    for (const e of g.rails) {
      const o = G.Schiene.geo(e, g, 1e6), K = o.K, br = G.Schiene.bridges(o, g, e); sum.bridges += br.length; let last = null;
      for (let s = 0; s <= o.T; s += 0.5) {
        G.Schiene.at(o, s, A); let d = 99; for (const q of e.path) d = Math.min(d, Math.hypot(q % W - A.x, (q / W | 0) - A.y)); sum.off = Math.max(sum.off, d);
        if (last) { if (Math.hypot(A.x - last.x, A.y - last.y) > 0.75 / K) out.push('Sprung im Gleis'); sum.turn = Math.max(sum.turn, Math.abs(wrap(A.a - last.a))); } last = { x: A.x, y: A.y, a: A.a };
        const X = Math.floor((A.x + 0.5) * K), Y = Math.floor((A.y + 0.5) * K); if (!g.map.land[Math.floor(Y / K) * W + Math.floor(X / K)] || G.PixWorld.riverPx(g, X, Y)) { sum.wet++; if (!br.some((r) => s >= r[0] && s <= r[1])) out.push('Gleis unter Wasser'); }
      }
    }
    if (sum.off > 1.6) out.push('Gleis ' + sum.off.toFixed(2) + ' Felder neben dem Weg'); if (sum.turn > 0.6) out.push('Knick ' + sum.turn.toFixed(2)); if (g.rails.length < 6) out.push('nur ' + g.rails.length + ' Strecken'); if (sum.wet < 1) out.push('kein Fluss auf dem Weg: die Prüfung der Brücken fehlt');
    let i = 0; for (const e of g.rails) { const t = g.newUnit(U.TRAIN, h, e.a.tile); t.edge = e; t.fwd = true; t.pi = Math.floor(e.path.length * (0.3 + 0.2 * (i++ % 3))); t.hops = 4; g.addUnit(t); }
    const v = G.debug.view; v.fly = null; v.cam.x = x; v.cam.y = y; v.cam.z = 24; v.clampCam(); console.log(JSON.stringify(sum)); window.SUM = sum; return [...new Set(out)];
  });
  await p.waitForTimeout(3000); console.log(JSON.stringify(await p.evaluate(() => window.SUM)));
  if (dir) { await p.waitForTimeout(6000); await p.screenshot({ path: path.join(dir, 'schiene.png') }); }
  await b.close(); bad.push(...er.slice(0, 3)); if (bad.length) { console.error('FEHLER (' + bad.length + '):\n' + bad.slice(0, 20).join('\n')); process.exit(1); } console.log('OK');
})();
