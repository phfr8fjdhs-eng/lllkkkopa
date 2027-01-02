// «Rework»: an interceptor stays in the picture until it meets its bomb, also zoomed in (2.1.2027, Lenno: «the missile defence does
// not hit exactly»: it is shown up at the height of the bomb, far from where it is reckoned, and was left out from near).
//   node test/nahtreffer.js [html]      (after the build, about half a minute)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })(), path = require('path');
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage({ viewport: { width: 960, height: 540 } }); let bad = 0;
  p.on('pageerror', (e) => { bad++; console.log('FEHLER', String(e.stack).split('\n').slice(0, 3).join(' ')); });
  await p.addInitScript(() => {
    let t = 1000, q = [], id = 1; const real = window.requestAnimationFrame.bind(window), now0 = performance.now.bind(performance); let held = false;
    window.requestAnimationFrame = (f) => { if (!held) return real(() => f(performance.now())); q.push([id, f]); return id++; }; performance.now = () => held ? t : now0();
    window.__hold = () => { t = now0(); held = true; }; window.__step = (ms) => { t += ms; const l = q; q = []; for (const e of l) e[1](t); };
  });
  await p.goto('file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')) + '?worker=0'); await p.waitForTimeout(700);
  await p.evaluate(() => G.Neuheiten.start(391)); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 90000 }); await p.waitForTimeout(600);
  await p.evaluate(() => window.__hold()); await p.waitForTimeout(200);
  const r = await p.evaluate(() => {
    const g = G.debug.game, v = G.debug.view, UT = G.UT, me = g.human, foe = g.lv.foes[0], A = G.Abschuss; if (v.nwTour) v.nwTour.off = v.nwTour.done = true; for (let i = 0; i < 40; i++) window.__step(50);
    g.lv.def.loop = null; g.hitOdds = () => 1; for (const u of g.units.slice()) if (u.type === UT.WARSHIP) g.removeUnit(u); for (const q of [me, foe]) { q.gold = 5e9; q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; } for (const k of ['abm3', 'abm4']) { g.techDone(me, k); g.techDone(foe, k); }
    const l = me.units.filter((u) => u.type === UT.SAM); g.removeUnit(l[1]); l[0].cls = 1; l[0].level = 10; const o = { hits: 0, off: 0, hidden: 0, sent: 0 }; let was = null;
    for (let i = 0; i < 3000 && !o.hits; i++) {
      if (!o.sent && i % 30 === 0) { const t = 20 * g.W + 150; foe.gold = 5e9; if (g.buildCheck(foe, UT.ATOM, t).ok) { g.build(foe, UT.ATOM, t); o.sent = 1; } }
      const fly = g.nukes.some((u) => u.type === UT.ATOM && u.active); v.cam.x = 148; v.cam.y = 27; v.cam.z = 24; window.__step(fly ? 33 : 100);
      const m = g.units.find((u) => u.type === UT.SAMM && u.active && u.target && u.target.type === UT.ATOM), s = m && A.at(m.id); if (m) { if (!s || A.now - s.now > 120) o.hidden++; else was = s; }
      for (const f of v.fxList) if (f.k === 'pop' && f.by2 && !f.seen1) { f.seen1 = 1; o.hits++; if (was) o.off = Math.max(o.off, Math.hypot(f.x - was.x, f.y - was.y)); }
    }
    return o;
  });
  console.log(JSON.stringify(r)); await br.close();
  if (bad || !r.hits || r.hidden || r.off > 2) { console.log('FEHLER: die Abfangrakete fehlt im Bild oder trifft daneben'); process.exit(1); } console.log('OK');
})().catch((e) => { console.error(e); process.exit(1); });
