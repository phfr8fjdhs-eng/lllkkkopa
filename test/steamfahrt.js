// What drives and flies in the Steam version (src/06z_steam_fahrt.js, doku/steam/fahrt.md): ships under way, planes, every
// weapon launched, on a clock of its own, so that the pictures are the same every time. After python3 tools/build.py steam:
//   tools/steam/schwer.sh node test/steamfahrt.js <ordner> [szene,...] [zoom,...] [ms,...]
// scenes: schiffe, kurve, halt, silo, raketen, bomben, jets, flieger, uboot, seeschlacht; zoom: CSS pixels per field
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), E = process.env, dir = process.argv[2], names = (process.argv[3] || 'schiffe').split(',').filter(Boolean), ZOOMS = (process.argv[4] || '12').split(',').map(Number), MS = (process.argv[5] || '4000').split(',').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: +(E.W || 1200), height: +(E.H || 800) } }), bad = [];
  p.on('pageerror', (e) => bad.push(e.stack || e.message)); p.on('console', (m) => { if (m.type() === 'error' || /Kielwasser|Effekte|Steam/.test(m.text())) bad.push(m.text()); });
  await p.goto('file://' + path.resolve(path.join(__dirname, '../app/spiel/steam.html')) + '?worker=0' + (E.Q || '')); await p.waitForFunction(() => globalThis.G && G.Neuheiten && G.debug, null, { timeout: 60000 });
  await p.evaluate(() => G.Neuheiten.start(261)); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 }); await p.waitForTimeout(500);
  await p.evaluate(() => {
    const g = G.debug.game, v = G.debug.view, UT = G.UT, h = g.human, foe = g.lv.foes[0], F = G.Steam.FX; if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
    const s = document.createElement('style'); s.textContent = 'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}#nwBar,#hotbar,.modal{display:none!important}'; document.head.appendChild(s); for (const id of ['nwBar', 'lvBar', 'hud', 'hotbar', 'panel', 'top', 'weBar', 'bar']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
    for (const q of [h, foe]) q.st = { oel: 1e9, stahl: 1e9, elek: 1e9 }; g.lv.def && (g.lv.def.events = []); g.langNationTech = function () {};
    const tick = g.tick; g.tick = function () {}; const S = globalThis.SZ = { t: 0, step: null }; let acc = 0; F.clock = performance.now();
    S.run = (ms) => { const n = Math.max(1, Math.round(ms / (ms > 1500 ? 80 : 33))); for (let i = 0; i < n; i++) { const d = ms / n; F.clock += d; if (!S.still) { acc += d; while (acc >= 100) { acc -= 100; tick.call(g); if (S.tick) S.tick(); } } S.t += d; if (S.step) S.step(d); v.draw(acc / 100, F.clock); } };
    const ship = (o, x, y, c, mk) => { const u = g.lv.Q.ship(o, x, y, c); if (u) { u.hp = g.shipFull(u); if (mk) u.mk = mk; } return u; }, go = (u, x, y) => { if (u) g.sail(u, y * g.W + x, false, 'order'); return u; };
    // a weapon as the game flies it: from (x, y) to (X, Y)
    const shoot = (ty, x, y, X, Y, o) => { const d = Math.hypot(X - x, Y - y), u = Object.assign({ type: ty, id: 7000 + g.nukes.length * 13, active: true, owner: h, x: x, y: y, sx: x, sy: y, dx: X, dy: Y, tx: X, ty: Y, dist: d, speed: (ty === UT.CRUISE ? 0.5 : 0.9) * (g.S || 1), prog: 0, delay: 0 }, o); g.nukes.push(u); S.arms.push(u); return u; }; S.arms = []; S.run0 = S.run;
    const fly = (d) => { for (const u of S.arms) if (u.active) { u.prog += d / 100 * u.speed / u.dist; if (u.prog >= 1) { u.active = false; const i = g.nukes.indexOf(u); if (i >= 0) g.nukes.splice(i, 1); g.fx.push({ k: 'boom', x: u.dx, y: u.dy, r: 4, t: u.type }); } } };
    globalThis.SCENES = {   // [x, y, what happens, each step, each tick]
      schiffe: [150, 78, () => { [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5]].forEach(([c, i]) => go(ship(h, 120, 60 + i * 8, c), 230, 60 + i * 8)); }],
      kurve: [150, 90, () => { S.u = go(ship(h, 128, 100, 0), 160, 96); S.w = go(ship(h, 120, 80, 1), 170, 84); let n = 0; S.tick = () => { if (++n === 45) { go(S.u, 150, 70); go(S.w, 176, 110); } }; }],
      silo: [110, 40, () => { S.still = true; shoot(UT.ATOM, 100, 40, 200, 60); shoot(UT.HYDRO, 108, 42, 220, 150); shoot(UT.CRUISE, 116, 40, 190, 60); shoot(UT.SRBM, 122, 42, 190, 90); }, fly],
      raketen: [150, 90, () => { S.still = true; [UT.CRUISE, UT.SRBM, UT.CLUSTER, UT.BUNKER, UT.THERMO, UT.ATOM, UT.HYDRO, UT.MIRV, UT.WARHEAD].forEach((t, i) => shoot(t, 110, 62 + i * 8, 230, 70 + i * 8)); }, fly],
      jets: [150, 90, () => { S.still = true; [UT.FIGHTER, UT.BOMBER, UT.STEALTH, UT.RECON, UT.CARGO].forEach((t, i) => shoot(t, 70, 66 + i * 11, 250, 70 + i * 11, { leg: 0, job: t === UT.FIGHTER ? 'cap' : undefined, speed: t === UT.FIGHTER ? 1.1 : 0.7, mk: 1 + i % 3 })); }, fly]
    };
  });
  let k = 0;
  for (const n of names) for (const zoom of ZOOMS) {
    const ok = await p.evaluate(([n, zoom]) => { const d = SCENES[n], v = G.debug.view, g = G.debug.game; if (!d) return false; for (const u of g.units.slice()) if (u.type === G.UT.WARSHIP) g.removeUnit(u); for (const u of SZ.arms) { const i = g.nukes.indexOf(u); if (i >= 0) g.nukes.splice(i, 1); } SZ.arms.length = 0; SZ.still = false; SZ.tick = null; v.fxList.length = 0; G.Steam.FX.clear(); v.fly = null; v.cam.x = d[0] + 0.5; v.cam.y = d[1] + 0.5; v.cam.z = zoom; v.clampCam(); SZ.step = null; SZ.run(33); return true; }, [n, zoom]);
    if (!ok) { console.log('keine Szene', n); continue; } if (!k++) await p.waitForTimeout(1500);
    await p.evaluate((n) => { SCENES[n][2](); SZ.step = SCENES[n][3] || null; }, n); let was = 0;
    for (const ms of MS) { const st = await p.evaluate((d) => { SZ.run(d); const g = G.debug.game, f = G.Steam.Fahrt; return { z: +G.debug.view.cam.z.toFixed(1), live: G.Steam.FX.live, js: +f.stats.js.toFixed(2), pts: f.stats.points, ok: f.ok, sh: g.units.filter((u) => u.type === G.UT.WARSHIP).map((u) => [u.cls, Math.round(u.vx), Math.round(u.vy), +G.Fahrt.speed(u).toFixed(2)].join('/')).join(' ') }; }, ms - was); was = ms; if (dir) { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, n + '_' + zoom + '_' + String(ms).padStart(5, '0') + '.png'); await p.screenshot({ path: f }); console.log(f, JSON.stringify(st)); } }
  }
  if (bad.length) { console.log('FEHLER', bad.slice(0, 6)); process.exitCode = 1; } else console.log('Fahrt in Ordnung'); await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
