// «Rework», as a player has it: the pixel page with the game in the worker and the default options. The other browser tests
// run it on the page (?worker=0), where the mirror cannot miss anything; here it can (31.12.2026: no wedge could be drawn).
// Draws a wedge and a piece of the front, holds every weapon over the map, opens every window: no error may come up.
//   node test/echt.js [folder for pictures]   (first `python3 tools/build.py`)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), OUT = process.argv[2]; if (OUT) require('fs').mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x === undefined ? '' : ' | ' + x)); if (!c) bad++; };
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox'] }), p = await (await br.newContext({ viewport: { width: 1360, height: 800 } })).newPage(), errs = [];
  p.on('pageerror', (e) => { const s = e.stack.split('\n').slice(0, 3).join(' '); if (!errs.includes(s)) errs.push(s); });
  const shot = (n) => OUT ? p.screenshot({ path: path.join(OUT, n + '.png') }) : null;
  await p.addInitScript(() => { let q = 7; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });
  await p.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?karte=welt'); await p.waitForTimeout(500);
  await p.evaluate(() => { for (const id of ['fGold', 'fInstant', 'fTech']) { const e = document.getElementById(id); if (e) { e.checked = true; e.dispatchEvent(new Event('change')); } } });
  await p.click('#fStart'); await p.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5 && (document.getElementById('lade') || { hidden: true }).hidden, null, { timeout: 60000 });
  ok(await p.evaluate(() => !G.debug.host.local && !!G.debug.game.eco), 'Spiel im Worker, «Rework» an');
  await p.evaluate(() => { const g = G.debug.game, n = g.players.find((q) => q && q.type === G.PT.NATION && q.spawnTile >= 0); for (let d = 18; d < 90; d++) for (const k of [d, -d, d * g.W, -d * g.W]) { const t = n.spawnTile + k; if (g.map.land[t] && g.canSpawnAt(t)) { G.debug.act({ k: 'spawn', t: t }); return; } } });
  await p.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 40000 });
  for (let i = 0; i < 5; i++) { await p.evaluate(() => { const g = G.debug.game; for (const t of g.human.border) for (const n of [t + 1, t - 1, t + g.W, t - g.W]) if (g.map.land[n] && !g.owner[n]) { G.debug.act({ k: 'strike', t: n, r: 0.3 }); return; } }); await p.waitForTimeout(1500); }
  // a wedge into a neighbour, and a stroke along the border
  const at = (t) => p.evaluate((t) => { const s = G.debug.view.screenOf(t), r = document.getElementById('cv').getBoundingClientRect(); return [s.x + r.left, s.y + r.top]; }, t);
  const drag = async (a, b, n) => { const s = await at(a), e = await at(b); await p.mouse.move(s[0], s[1]); await p.mouse.down({ button: 'right' }); await p.mouse.move(e[0], e[1], { steps: 8 }); await p.waitForTimeout(300); await shot(n); await p.mouse.up({ button: 'right' }); await p.waitForTimeout(400); return p.evaluate(() => (G.debug.view.plans || []).length); };
  const w = await p.evaluate(() => { const g = G.debug.game, h = g.human, W = g.W; let c = null; for (const t of h.border) for (const n of [t + 1, t - 1, t + W, t - W]) { const o = g.owner[n]; if (!o || o === h.id) continue; const d = n - t; let e = n, k = 0; while (k < 12 && g.owner[e + d] === o) { e += d; k++; } if (!c || k > c.k) { let s = n; for (let i = 0; i < 9; i++) { const q = Math.abs(d) === 1 ? s + W : s + 1; if (g.owner[q] !== o) break; s = q; } c = { a: t - d * 2, e: e, k: k, s: s, n: n, o: o }; } } if (c) G.debug.view.flyTo(c.e % W, (c.e / W) | 0, 8); return c; });
  ok(!!w, 'ein Nachbar ist da'); await p.waitForTimeout(1200);
  ok(await drag(w.a, w.e, 'keil') === 1, 'Keil gezogen und geplant'); if (await p.isVisible('#bGo')) await p.click('#bGo'); await p.waitForTimeout(800);
  ok(await p.evaluate((o) => G.debug.game.human.out.some((x) => x.active && x.tid === o && x.goal >= 0), w.o), 'der Keil läuft');
  // every building, weapon, ship and plane held over own land, the foe and the sea
  const spots = [await at(w.a), await at(w.e)], n0 = errs.length;
  for (let g = 0; g < 4; g++) { const n = await p.evaluate(() => document.querySelectorAll('#hotbar .hk').length); for (let i = 0; i < n; i++) { await p.evaluate((i) => { const e = document.querySelectorAll('#hotbar .hk')[i]; if (e) e.click(); }, i); for (const s of spots) { await p.mouse.move(s[0], s[1]); await p.waitForTimeout(50); } await p.keyboard.press('Escape'); } await p.keyboard.press('r'); await p.waitForTimeout(100); }
  ok(errs.length === n0, 'jede Waffe über der Karte ohne Fehler');
  // the windows
  await p.click('#weBar'); ok(await p.isVisible('#weCard .wtabs'), 'die Leiste oben öffnet das Fenster');
  for (const k of await p.evaluate(() => [...document.querySelectorAll('#weCard .wtabs button')].map((b) => b.dataset.act))) { await p.click('#weCard .wtabs [data-act="' + k + '"]'); await p.waitForTimeout(250); ok(await p.evaluate((k) => document.querySelector('#weCard [data-act="' + k + '"]').getAttribute('aria-pressed') === 'true', k), 'Seite ' + k.slice(8)); await shot('fenster_' + k.slice(8)); }
  // the card of an own building: it stays open, the level in it goes on
  await p.keyboard.press('Escape');
  const c = await p.evaluate(() => { const h = G.debug.game.human, t = h.spawnTile; G.debug.act({ k: 'build', u: G.UT.CITY, t: t }); G.debug.view.flyTo(t % G.debug.game.W, (t / G.debug.game.W) | 0, 8); return t; }); await p.waitForTimeout(2500);
  const s = await at(c); await p.mouse.click(s[0], s[1]); await p.waitForTimeout(400); ok(await p.isVisible('#sheet'), 'Klick auf ein eigenes Gebäude öffnet seine Karte'); await shot('karte');
  const lv = () => p.evaluate((c) => G.debug.game.structNear(c, 4).level, c), l0 = await lv(); await p.click('#sheet [data-up="5"]'); await p.waitForTimeout(700); ok(await lv() === l0 + 5 && (await p.textContent('#sheet .sinfo b')).includes('Stufe ' + (l0 + 5)), '+5 Stufen: gebaut, die Karte zeigt es', await p.textContent('#sheet .sinfo b')); await shot('karte5');
  await p.keyboard.press('Escape');
  for (const e of errs) console.log('     ' + e.replace(/file:\S*:(\d+):\d+/g, '$1'));
  ok(!errs.length, 'kein Fehler auf der Seite'); await br.close(); console.log(bad ? bad + ' FEHLER' : 'alles gut'); process.exit(bad ? 1 : 0);
})();
