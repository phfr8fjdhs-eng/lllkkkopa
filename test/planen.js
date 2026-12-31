// «Langes Spiel», plan an attack (24.12.2026): the plan view (space held) shows contour lines, arrows and strikes
// are planned and ripen, «Los» starts everything (the strikes first, the arrows when they land), gold and weapons
// for an ally.   node test/planen.js [folder for pictures]   (first `python3 tools/build.py`)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), OUT = process.argv[2];
let bad = 0;
const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x === undefined ? '' : ' | ' + x)); if (!c) bad++; };
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox'] });
  const p = await (await br.newContext({ viewport: { width: 1280, height: 760 } })).newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { let q = 7; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });   // the same country every time
  await p.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?karte=welt&worker=0');
  await p.waitForTimeout(800);
  await p.evaluate(() => { for (const id of ['fGold', 'fInstant', 'fTech']) { const el = document.getElementById(id); if (el) { el.checked = true; el.dispatchEvent(new Event('change')); } } });
  await p.click('#fStart');
  await p.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5 && (document.getElementById('lade') || { hidden: true }).hidden, null, { timeout: 60000 });
  // a neighbour, a silo and an ally, set by hand
  const s = await p.evaluate(async () => {
    const g = G.debug.game, h = g.human, W = g.W;
    if (g.phase === 'spawn') { const n = g.players.find((q) => q && q.type === G.PT.NATION && q.spawnTile >= 0); let t = -1; for (let d = 22; d < 80 && t < 0; d++) for (const k of [d, -d, d * W, -d * W]) if (g.map.land[n.spawnTile + k] && !g.owner[n.spawnTile + k]) { t = n.spawnTile + k; break; } g.exec(h.id, { k: 'spawn', t: t }); }
    for (let i = 0; i < 400 && g.phase !== 'play'; i++) g.tick();
    const n = g.players.filter((q) => q && q.alive && q.type === G.PT.NATION).sort((a, b) => Math.hypot(a.spawnTile % W - h.spawnTile % W, (a.spawnTile - h.spawnTile) / W) - Math.hypot(b.spawnTile % W - h.spawnTile % W, (b.spawnTile - h.spawnTile) / W));
    const f = n[0], hx = h.spawnTile % W, hy = h.spawnTile / W | 0, fx = f.spawnTile % W, fy = f.spawnTile / W | 0;
    for (let y = Math.min(hy, fy) - 40; y < Math.max(hy, fy) + 40; y++) for (let x = Math.min(hx, fx) - 40; x < Math.max(hx, fx) + 40; x++) { const t = y * W + x; if (x >= 0 && y >= 0 && x < W && g.map.land[t]) g.conquer(Math.hypot(x - hx, y - hy) < Math.hypot(x - fx, y - fy) ? h : f, t); }
    h.troops = 3e6; f.troops = 5e5; h.warOk = 1; f.warOk = 1; h.gold = 5e8; h.tech = {}; for (const t of G.TECH) h.tech[t.id] = 1;
    for (const q of g.players) if (q) q.immune = 0;
    G.debug.view.flyTo((hx + fx) / 2, (hy + fy) / 2, 3);
    return { goal: f.spawnTile, foe: f.id, home: h.spawnTile, ally: n[1].id, ticks: g.ticks, phase: g.phase };
  });
  ok(s.phase === 'play', 'Spiel läuft');
  await p.waitForTimeout(3000);   // the camera has flown there, the tiles are made
  const before = await p.evaluate(() => G.PlanView.made);
  await p.waitForTimeout(700);
  if (OUT) await p.screenshot({ path: OUT + '/plan_aus.png' });
  await p.keyboard.down('Space');
  await p.waitForFunction((b) => G.PlanView.made > b, before, { timeout: 20000 });
  await p.waitForTimeout(1500);
  ok(await p.evaluate(() => G.PlanView.show), 'Planansicht mit gedrückter Leertaste', await p.evaluate(() => G.PlanView.made) + ' Stücke');
  await p.keyboard.up('Space'); await p.waitForTimeout(200); ok(!(await p.evaluate(() => G.PlanView.show)), 'loslassen: wieder die Karte');
  // two arrows with the right button
  const at = (t, dx, dy) => p.evaluate(([t, dx, dy]) => { const g = G.debug.game, v = G.debug.view, c = v.cam, r = v.cv.getBoundingClientRect(); return [r.left + v.cw / 2 + (t % g.W + dx - c.x) * c.z, r.top + v.ch / 2 + ((t / g.W | 0) + dy - c.y) * c.z]; }, [t, dx, dy]);
  const drag = async (dx, dy) => { const a = await at(s.home, 0, 0), b = await at(s.goal, dx, dy); await p.mouse.move(a[0], a[1]); await p.mouse.down({ button: 'right' }); await p.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 4 }); await p.mouse.move(b[0], b[1], { steps: 4 }); await p.waitForFunction(() => G.debug.view.plan, null, { timeout: 8000 }).catch(() => 0); await p.mouse.up({ button: 'right' }); await p.waitForTimeout(400); };
  await drag(-30, -25); await drag(-12, 28);
  const n = await p.evaluate(() => [G.debug.view.plans.length, (G.debug.game.human.prep || []).length, document.getElementById('bGo').textContent, document.getElementById('bGo').hidden]);
  ok(n[0] === 2 && n[1] === 2 && !n[3], 'zwei Pfeile geplant, das Spiel kennt sie', n.join(' / '));
  const k = await p.evaluate(() => { const g = G.debug.game, h = g.human; h.troops = 3e6; const a = g.prepOf(h, h.prep[0].t); for (const e of h.prep) e.at -= G.LANG.prepTicks / 2; return [a, g.prepOf(h, h.prep[0].t)]; });
  ok(k[1] > k[0] && k[1] >= 0.5, 'die Pfeile reifen', k.map((x) => Math.round(x * 100) + ' %').join(' -> '));
  await p.waitForTimeout(400);
  if (OUT) await p.screenshot({ path: OUT + '/plan_an.png' });
  // a strike added through the order itself, as «Los» sends it
  const r = await p.evaluate((s) => {
    const g = G.debug.game, h = g.human, W = g.W;
    let sl = null;
    for (let d = 0; d < 30 && !sl; d++) for (const o of [d, -d, d * W, -d * W]) { const c = g.buildCheck(h, G.UT.SILO, s.home + o); if (c.ok) { g.exec(h.id, { k: 'build', u: G.UT.SILO, t: s.home + o }); sl = h.units.find((u) => u.type === G.UT.SILO); break; } }
    for (let i = 0; i < 400 && sl && !sl.built; i++) g.tick();
    h.troops = 3e6; h.gold = 5e8;
    const u = G.UT.CRUISE, c = g.buildCheck(h, u, s.goal), list = h.prep.map((e) => ({ t: e.t, w: 2, s: -1 }));
    const why = g.exec(h.id, { k: 'off', r: 0.6, list: list, salvo: c.silo ? [{ u: u, t: s.goal, s: c.silo.id }] : undefined });
    const wait = (g.offQ || []).length, o0 = h.out.filter((a) => a.active && a.goal >= 0).length;
    let n = 0; while (g.offQ && g.offQ.length && n < 3000) { g.tick(); n++; }
    const out = h.out.filter((a) => a.active && a.goal >= 0);
    return { silo: !!sl, can: c.why || 'ok', why: why, wait: wait, o0: o0, n: n, out: out.length, prep: out.map((a) => a.prep) };
  }, s);
  ok(r.why === '' && r.wait === 1 && r.o0 === 0, '«Los»: die Pfeile warten auf den Einschlag', JSON.stringify(r));
  ok(r.n > 0 && r.out >= 1 && r.prep[0] >= 0.5, 'dann greifen sie an, mit Vorbereitung');
  // help for an ally
  const a = await p.evaluate((s) => {
    const g = G.debug.game, h = g.human, q = g.players.find((x) => x && x.alive && x !== h && x.id !== s.foe && x.type === G.PT.NATION), free = g.opts.infiniteGold;
    g.opts.infiniteGold = false; h.allies.set(q.id, g.ticks + 6000); q.allies.set(h.id, g.ticks + 6000); if (h.allyAt) h.allyAt[q.id] = g.ticks;
    h.gold = 1e8; const g0 = q.gold, w1 = g.exec(h.id, { k: 'don', p: q.id, g: 'gold', r: 0.25 }), got = q.gold - g0;
    const c = g.cost(h, G.UT.CRUISE), h0 = h.gold, w2 = g.exec(h.id, { k: 'arms', p: q.id, u: G.UT.CRUISE });
    const x = { w1: w1, got: got, w2: w2, paid: h0 - h.gold, c: c, gift: q.gifts && q.gifts[G.UT.CRUISE] };
    g.opts.infiniteGold = free; return x;
  }, s);
  ok(a.w1 === '' && a.got === 2.5e7, 'Gold an einen Verbündeten', a.w1 + ' ' + a.got);
  ok(a.w2 === '' && a.paid === a.c && a.gift === 1, 'Marschflugkörper an einen Verbündeten', a.w2 + ' ' + a.paid);
  ok(!errs.length, 'keine Fehler', errs.slice(0, 3).join(' | '));
  await br.close();
  console.log(bad ? bad + ' FAILED' : 'alles gut');
  process.exit(bad ? 1 : 0);
})();
