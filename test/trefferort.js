// «Rework»: does the interceptor meet its target where both are SHOWN, and does none vanish? (1.1.2027, Lenno: «they often did
// not meet at all»). Scene 365 on the page with the clock in the hand of the test: cruise missiles, atom bombs, planes.
//   node test/trefferort.js      (after the build, about a minute)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await br.newContext({ viewport: { width: 700, height: 500 } })).newPage(); let bad = 0;
  p.on('pageerror', (e) => { bad++; console.log('FEHLER', String(e.stack).split('\n').slice(0, 3).join(' ')); });
  await p.addInitScript(() => {
    let t = 1000, q = [], id = 1; const real = window.requestAnimationFrame.bind(window), now0 = performance.now.bind(performance); let held = false;
    window.requestAnimationFrame = (f) => { if (!held) return real(() => f(performance.now())); q.push([id, f]); return id++; }; performance.now = () => held ? t : now0();
    window.__hold = () => { t = now0(); held = true; }; window.__step = (ms) => { t += ms; const l = q; q = []; for (const e of l) e[1](t); };
  });
  await p.goto('file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')) + '?worker=0'); await p.waitForTimeout(700);
  await p.evaluate(() => G.Neuheiten.start(365)); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 90000 }); await p.waitForTimeout(600);
  await p.evaluate(() => {
    window.__hold(); const g = G.debug.game, v = G.debug.view, UT = G.UT, me = g.human, foe = g.lv.foes[0], A = G.Abschuss; if (v.nwTour) v.nwTour.off = v.nwTour.done = true;
    const POP = [], BADL = [], h0 = g.hitOdds; g.hitOdds = function () { return g.ticks % 400 < 300 ? 1 : h0.apply(this, arguments); }; const HIT = [], ROW = {}, LIVE = new Map(); let miss = 0, far = 0, gone = 0, self = 0; const S = g.S || 1, note = A.note;
    A.note = function (f, now) {
      if (f.by2) {
        const a0 = A.at(f.by2), b0 = A.at(f.id), a = a0 && a0.mx !== undefined ? { x: a0.mx, y: a0.my, u: a0.u, tf: a0.tf } : a0, k0 = b0 && b0.u.dist ? 1 - (b0.tf % 1) : 0, b = b0 && { x: b0.x + (b0.u.dx - b0.u.sx) * b0.u.speed / b0.u.dist * k0, y: b0.y + (b0.u.dy - b0.u.sy) * b0.u.speed / b0.u.dist * k0, u: b0.u, tf: b0.tf };   // (both led on to the end of the tick in which they meet)
        LIVE.delete(f.by2);
        if (a && b) { const d = Math.hypot(a.x - b.x, a.y - b.y) / S; if (f.miss) { miss++; if (d > 9) far++; } else { HIT.push(d); if (d > 1 && BADL.length < 12) { const u = a.u; BADL.push({ k: G.UNAME[b.u.type], d: +d.toFixed(1), a: [a.x.toFixed(1), a.y.toFixed(1)], b: [b.x.toFixed(1), b.y.toFixed(1)], ax: [u.ax.toFixed(1), u.ay.toFixed(1)], n: [b.u.x.toFixed(1), b.u.y.toFixed(1)], src: [u.src.x, u.src.y], alt: +(A.tf - a.tf).toFixed(1), altb: +(A.tf - b.tf).toFixed(1), prog: b.u.prog, ap: u.ap }); } const k = G.UNAME[b.u.type]; (ROW[k] = ROW[k] || []).push(d); } }
      }
      return note.apply(this, arguments);
    };
    const si = foe.units.find((u) => u.type === UT.SILO && !u.cls), fi = foe.units.filter((u) => u.type === UT.SILO && u.cls === 1)[0];
    const T = window.__T = { i: 0 }; window.__go = () => {
    for (let n = 0; n < 60; n++) { const i = T.i++;
      foe.gold = me.gold = 5e9; for (const q of [me, foe]) q.st = { oel: 5e7, stahl: 5e7, elek: 5e7 };
      if (i % 90 === 0) for (const u of me.units) if (u.type === UT.SAM || u.type === UT.CITY) { u.mag = undefined; u.level = Math.max(u.level, 8); u.hurt = 0; u.repLv = 0; }
      if (i % 120 === 0) for (const y of [70, 80, 92]) g.launch(foe, UT.CRUISE, si, 24 * g.W + y);
      if (i % 400 === 40) g.launch(foe, UT.ATOM, si, 40 * g.W + 80);
      if (i % 300 === 20 && fi) { g.hangar(fi)[UT.BOMBER] = 4; g.launch(foe, UT.BOMBER, fi, 30 * g.W + 84); }
      v.cam.x = 90; v.cam.y = 70; v.cam.z = 6; if (v.clampCam) v.clampCam(); window.__step(50);
      for (const u of g.units) if (u.type === UT.SAMM && u.active && A.at(u.id)) LIVE.set(u.id, { u: u, i: i, x: A.at(u.id).x, y: A.at(u.id).y });
      for (const f of v.fxList) if (f.miss && !f.by2 && !POP.includes(f)) POP.push(f);
      // one that is no longer there must have met something, or blow itself up in the picture within a second
      for (const [id, e] of LIVE) if (i - e.i > 24) { LIVE.delete(id); if (A.met(id)) self++; else if (POP.some((q) => Math.hypot(q.x - e.x, q.y - e.y) < 12 * S)) self++; else gone++; }
    }
    return T.i; };
    window.__end = () => {
    for (const k in ROW) ROW[k] = [ROW[k].length, Math.max.apply(null, ROW[k]).toFixed(2)];
    HIT.sort((a, b) => a - b); return { treffer: HIT.length, halb: HIT[HIT.length >> 1], p95: HIT[Math.floor(HIT.length * 0.95)], max: HIT[HIT.length - 1], ROW, miss, far, self, BADL, ohneZiel: gone }; };
  });
  while (await p.evaluate(() => window.__go()) < 2400) await p.waitForTimeout(20);
  const r = await p.evaluate(() => window.__end());
  console.log(JSON.stringify(r)); await br.close();
  if (bad || r.treffer < 5 || r.ohneZiel || r.p95 > 1) { console.log('FEHLER: Rakete und Ziel treffen sich nicht'); process.exit(1); } console.log('OK');
})().catch((e) => { console.error(e); process.exit(1); });
