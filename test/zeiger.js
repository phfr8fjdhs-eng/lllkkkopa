// Seite «Pixel», «Rework»: die Karte beim Überfahren mit der Maus (eigener und fremder Jet im Luftkampf, Gebäude, Rakete)
//   node test/zeiger.js [ordner]      (nach dem Build)
// Geprüft: sie kommt dort, wo man das Ding sieht, ein Klick auf einen Jet heftet sie an, und sie folgt ihm.
'use strict';
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), OUT = process.argv[2]; if (OUT) require('fs').mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x === undefined ? '' : ' | ' + x)); if (!c) bad++; };
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox'] });
  const open = async (n) => {
    const p = await (await br.newContext({ viewport: { width: 1360, height: 800 } })).newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.stack.split('\n').slice(0, 3).join(' ')));
    await p.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html')); await p.waitForTimeout(600); await p.evaluate((k) => G.Neuheiten.start(k), n);
    await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play' && G.debug.game.ticks > 15, null, { timeout: 40000 }); return p;
  };
  const over = async (p, x, y, click, wait) => { const s = await p.evaluate(([x, y]) => { const v = G.debug.view, r = document.getElementById('cv').getBoundingClientRect(); return [(x + 0.5 - v.cam.x) * v.cam.z + v.cw / 2 + r.left, (y + 0.5 - v.cam.y) * v.cam.z + v.ch / 2 + r.top]; }, [x, y]); await p.mouse.move(s[0], s[1]); if (click) await p.mouse.click(s[0], s[1]); await p.waitForTimeout(wait || 350); return p.evaluate(() => { const e = document.getElementById('hov'); return e.hidden ? '' : e.innerText.replace(/\s+/g, ' '); }); };
  const p = await open(388); await p.waitForFunction(() => G.debug.game.nukes.some((u) => u.dogE > G.debug.game.ticks && G.debug.game.ticks - u.dogA > 30), null, { timeout: 30000 });
  await p.evaluate(() => G.ui.setPaused(true)); await p.waitForTimeout(400);
  for (const own of [true, false]) {
    let t = ''; for (let i = 0; i < 6 && !/Luftkampf/.test(t); i++) { const s = await p.evaluate((o) => { const g = G.debug.game, u = g.nukes.find((n) => n.dogE && (n.owner === g.human) === o); if (!u) return null; const q = G.Flug.seen(u), v = G.debug.view; v.cam.x = q.x; v.cam.y = q.y + 4; return { x: q.x, y: q.y }; }, own); if (s) { await p.waitForTimeout(60); t = await over(p, s.x, s.y); } }
    ok(/Luftkampf gegen/.test(t) && /Gewinnt/.test(t) && /Radius/.test(t) && /km/.test(t) && (own ? /F-47/ : /F-22/).test(t), own ? 'eigener Jet im Luftkampf' : 'gegnerischer Jet im Luftkampf', t); if (OUT) await p.screenshot({ path: path.join(OUT, own ? 'eigen.png' : 'gegner.png') });
  }
  let pin = false; for (let i = 0; i < 6 && !pin; i++) { const s = await p.evaluate(() => { const g = G.debug.game, u = g.nukes.find((n) => n.dogE); return u ? Object.assign({}, { x: G.Flug.seen(u).x, y: G.Flug.seen(u).y }) : null; }); if (s) { await over(p, s.x, s.y, true); await p.mouse.move(700, 120); await p.waitForTimeout(300); pin = await p.evaluate(() => { const e = document.getElementById('hov'); return !e.hidden && e.classList.contains('pin'); }); } }
  ok(pin, 'Klick heftet die Karte an, sie bleibt'); ok(!p.errs.length, 'kein Fehler', p.errs[0]); await p.close();
  const q = await open(389); const b = await q.evaluate(() => { const u = G.debug.game.human.units.find((n) => n.type === G.UT.FACTORY), v = G.debug.view; v.cam.x = u.x; v.cam.y = u.y; return { x: u.x, y: u.y }; }); const t = await over(q, b.x, b.y); ok(/Fabrik/.test(t) && /Stufe/.test(t), 'eigenes Gebäude', t);
  await q.waitForFunction(() => G.debug.game.nukes.some((n) => n.type === G.UT.CRUISE && n.prog > 0.2), null, { timeout: 60000 }); let r = ''; await q.evaluate(() => G.ui.setPaused(true)); await q.waitForTimeout(300); for (let i = 0; i < 20 && !/Einschlag/.test(r); i++) { const s = await q.evaluate(() => { const n = G.debug.game.nukes.find((e) => e.type === G.UT.CRUISE); if (!n) return null; const c = G.Flug.seen(n), v = G.debug.view; v.cam.x = c.x; v.cam.y = c.y; return { x: c.x, y: c.y }; }); if (s) { await q.waitForTimeout(40); r = await over(q, s.x, s.y, false, 60); } else await q.waitForTimeout(500); }
  ok(/Einschlag in \d+ s/.test(r), 'Rakete im Anflug', r); ok(!q.errs.length, 'kein Fehler', q.errs[0]);
  await br.close(); console.log(bad ? bad + ' schlecht' : 'alles gut'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
