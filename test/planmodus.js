// «Rework», the plan mode (src/04v_plan.js, src/07n_schlag.js), as a player uses it, with the game in the worker: nothing starts
// while it is on, everything stands on one list in two steps, «Los» starts the second when the strikes of the first land.
//   node test/planmodus.js [folder for pictures]   (first `python3 tools/build.py`)
const { chromium, devices } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), OUT = process.argv[2]; if (OUT) require('fs').mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x === undefined ? '' : ' | ' + x)); if (!c) bad++; };
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox'] });
  const open = async (o) => {
    const p = await (await br.newContext(o)).newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.stack.split('\n').slice(0, 3).join(' ')));
    await p.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html')); await p.waitForTimeout(600);
    // the scene without its own show (loop), the person plays
    await p.evaluate(() => { const d = G.NEUES.find((e) => e.n === 382); G.Neuheiten.start(d.n); });
    await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play' && G.debug.game.ticks > 15 && G.ui.game && G.debug.game.human.units.some((u) => u.air && u.air[G.UT.CAS] > 0), null, { timeout: 40000 });
    return p;
  };
  const at = (p, x, y) => p.evaluate(([x, y]) => { const v = G.debug.view, s = v.screenOf(y * G.debug.game.W + x), r = document.getElementById('cv').getBoundingClientRect(); return [s.x + r.left, s.y + r.top]; }, [x, y]);
  const plan = (p) => p.evaluate(() => { const o = G.Schlag.order(), f = (s) => s.s.map((e) => e.u + (e.l ? 'x' + (e.l.length + 1) : '')).join(',') + '/' + s.o.map((e) => e.sea ? 'sea' : e.w || 'front').join(','); return f(o.a) + ' | ' + f(o.b); });
  const quiet = (p) => p.evaluate(() => { const g = G.debug.game, h = g.human; return !h.out.length && !h.units.some((u) => u.type === G.UT.TRANSPORT) && !g.nukes.some((n) => n.owner === h); });
  const p = await open({ viewport: { width: 1360, height: 800 } }), shot = (n) => OUT ? p.screenshot({ path: path.join(OUT, n + '.png') }) : null;
  await p.click('#bPlanen'); ok(await p.evaluate(() => G.Schlag.on), 'der Knopf schaltet ein'); await p.waitForTimeout(300);
  const click = async (x, y, b) => { const s = await at(p, x, y); await p.mouse.move(s[0] - 2, s[1]); await p.mouse.move(s[0], s[1]); await p.waitForTimeout(120); await p.mouse.click(s[0], s[1], { button: b || 'left' }); await p.waitForTimeout(250); };
  await click(172, 30); ok(/\| \/front$/.test(await plan(p)), 'Klick auf den Gegner: ganze Front im Plan', await plan(p));
  const a = await at(p, 146, 64), b = await at(p, 185, 66); await p.mouse.move(a[0], a[1]); await p.mouse.down({ button: 'right' }); await p.mouse.move(b[0], b[1], { steps: 8 }); await p.waitForTimeout(300); await p.mouse.up({ button: 'right' }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => G.ui.arrows.length) === 1, 'der Keil auch', await plan(p));
  const pos = await at(p, 220, 150); await p.mouse.move(pos[0], pos[1]); await p.keyboard.press('b'); await p.waitForTimeout(250); ok(/sea/.test(await plan(p)), 'das Boot auch', await plan(p));
  await p.evaluate(() => G.ui.pickTool(G.UT.BOMBER, 0)); await click(205, 84); await p.evaluate(() => { const g = G.ui.goals; if (g) G.ui.goalsGo(); }); await p.waitForTimeout(200); ok(/\b23/.test(await plan(p)), 'Bomber', await plan(p));
  await p.evaluate(() => G.ui.pickTool(G.UT.CAS, 0)); await click(156, 90); ok(await p.evaluate(() => G.Schlag.order().b.s.length) === 1, 'A-10, im zweiten Schritt', await plan(p));
  await p.evaluate(() => G.ui.pickTool(G.UT.CRUISE, 0)); await click(205, 84); await shot('karte');
  const add = await p.$('#rmenu [data-rm^="pl:add"], #rmenu button[data-l]'); ok(!!add, 'Marschflugkörper: Liste, wer schiesst'); if (add) await add.click(); await p.waitForTimeout(200); await p.evaluate(() => G.Menu.close()); await p.evaluate(() => G.ui.pickTool(0, 0)).catch(() => 0); await p.keyboard.press('b').catch(() => 0);
  ok(await quiet(p), 'noch ist nichts gestartet'); await p.waitForTimeout(700); await shot('plan');
  const n0 = await p.evaluate(() => G.Schlag.order().a.s.length); await p.click('#schlag [data-s^="pl:move:s:0"]'); await p.waitForTimeout(150); const n1 = await p.evaluate(() => G.Schlag.order().a.s.length); ok(n1 === n0 - 1, 'ein Klick schiebt in den anderen Schritt', n0 + ' -> ' + n1); await p.click('#schlag [data-s^="pl:move:s:0"]');
  const c0 = await p.evaluate(() => G.Schlag.count()); await p.click('#schlag [data-s="pl:drop:m:0"]'); ok(await p.evaluate(() => G.Schlag.count()) === c0 - 1, '× nimmt ihn weg');
  await p.click('#schlag [data-s="pl:go"]'); await p.waitForTimeout(600);
  const r = await p.evaluate(() => { const g = G.debug.game; return { left: G.Schlag.count(), wait: (g.offQ || []).filter((o) => o.op).length, out: g.human.out.length, sent: g.nukes.filter((n) => n.owner === g.human).length + (g.salvoQ || []).length }; });
  ok(r.left === 0 && r.wait === 1 && r.out === 0 && r.sent > 0, '«Los»: die Schläge zuerst, der Rest wartet', JSON.stringify(r)); await shot('los');
  await p.waitForFunction(() => G.debug.game.human.out.some((o) => o.goal >= 0), null, { timeout: 60000 }).catch(() => 0);
  ok(await p.evaluate(() => G.debug.game.human.out.some((o) => o.goal >= 0) && G.debug.game.human.units.some((u) => u.type === G.UT.TRANSPORT)), 'beim Einschlag: Keil und Boot');
  ok(!p.errs.length, 'kein Fehler auf der Seite', p.errs[0]);
  const m = await open(Object.assign({}, devices['Pixel 7'])); await m.evaluate(() => { G.Schlag.set(true); const g = G.debug.game, W = g.W; G.debug.act({ k: 'strike', t: 30 * W + 172, r: 0.3 }); G.debug.act({ k: 'build', u: G.UT.CRUISE, t: 84 * W + 205 }); }); await m.waitForTimeout(600);
  if (OUT) await m.screenshot({ path: path.join(OUT, 'handy.png') });
  const over = await m.evaluate(() => { const r = document.getElementById('schlag').getBoundingClientRect(); return [r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && r.height > 20, Math.round(r.top), Math.round(r.bottom)]; }); ok(over[0], 'Handy: die Leiste passt ins Bild', over.join(' ')); ok(!m.errs.length, 'Handy ohne Fehler', m.errs[0]);
  await br.close(); console.log(bad ? bad + ' schlecht' : 'alles gut'); process.exit(bad ? 1 : 0);
})();
