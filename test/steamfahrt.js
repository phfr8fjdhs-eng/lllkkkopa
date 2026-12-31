// What drives and flies in the Steam version (src/06z_steam_fahrt.js, doku/steam/fahrt.md): ships under way, planes, every
// weapon launched, on a clock of its own, so that the pictures are the same every time. After python3 tools/build.py steam:
//   tools/steam/schwer.sh node test/steamfahrt.js <ordner> [szene,...] [zoom,...] [ms,...]
// scenes: see SCENES below (arsenal shows every weapon model); zoom: CSS pixels per field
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
    S.run = async (ms) => { globalThis.requestAnimationFrame = () => 0; const n = Math.max(1, Math.round(ms / (ms > 1500 ? 80 : 33))); for (let i = 0; i < n; i++) { const d = ms / n; F.clock += d; if (!S.still) { acc += d; while (acc >= 100) { acc -= 100; tick.call(g); if (S.tick) S.tick(); } } S.t += d; if (S.step) S.step(d); if (S.eye) { const u = S.arms[S.eye[0]] || g.units.filter((q) => q.type === UT.WARSHIP)[S.eye[0]], q = u && u.prog !== undefined ? [u.sx + (u.dx - u.sx) * u.prog, u.sy + (u.dy - u.sy) * u.prog] : u && [u.vx, u.vy]; if (q) { v.cam.x = q[0] + 0.5 + S.eye[1]; v.cam.y = q[1] + 0.5 + S.eye[2]; v.clampCam(); } } v.draw(acc / 100, F.clock); if (S.after) S.after(); await new Promise((r) => setTimeout(r, i < n - 4 ? 0 : 25)); } };
    const ship = (o, x, y, c, mk) => { const u = g.lv.Q.ship(o, x, y, c); if (u) { u.hp = g.shipFull(u); if (mk) u.mk = mk; } return u; }, go = (u, x, y) => { if (u) g.sail(u, y * g.W + x, false, 'order'); return u; };
    // a weapon as the game flies it: from (x, y) to (X, Y)
    const shoot = (ty, x, y, X, Y, o) => { const d = Math.hypot(X - x, Y - y), u = Object.assign({ type: ty, id: 7000 + g.nukes.length * 13, active: true, owner: h, x: x, y: y, sx: x, sy: y, dx: X, dy: Y, tx: X, ty: Y, dist: d, speed: (ty === UT.CRUISE ? 0.5 : 0.9) * (g.S || 1), prog: 0, delay: 0 }, o); g.nukes.push(u); g.units.push(u); S.arms.push(u); return u; }; const drop = (u) => { for (const l of [g.nukes, g.units]) { const i = l.indexOf(u); if (i >= 0) l.splice(i, 1); } }; S.drop = drop; S.arms = []; S.run0 = S.run;
    const fly = (d) => { for (const u of S.arms) if (u.active) { u.prog += d / 100 * u.speed / u.dist; if (u.prog >= 1) { u.active = false; drop(u); g.fx.push({ k: 'boom', x: u.dx, y: u.dy, r: 4, t: u.type }); } } };
    globalThis.SCENES = {   // [x, y, what happens, each step, each tick]
      schiffe: [126, 80, () => { [0, 1, 2, 3, 4, 5].forEach((c, i) => go(ship(h, 116 + (i & 1) * 9, 73 + i * 2.8 | 0, c), 230, 73 + i * 2.8 | 0)); }],
      halt: [126, 80, () => { [0, 1, 2, 3, 4, 5].forEach((c, i) => ship(h, 120 + (i % 3) * 5, 76 + (i > 2 ? 6 : 0), c)); }],
      feuer: [126, 80, () => { const a = [ship(h, 118, 76, 1, 3), ship(h, 118, 82, 0, 3), ship(h, 122, 86, 2)], b = [ship(foe, 134, 77, 1), ship(foe, 133, 84, 4)]; a.forEach((u) => go(u, 140, 80)); b.forEach((u) => go(u, 112, 80)); h.st.war = 1; if (g.setWar) g.setWar(h, foe); }],
      kurve: [126, 80, () => { S.u = go(ship(h, 114, 84, 0), 150, 84); S.w = go(ship(h, 112, 76, 1), 150, 76); let n = 0; S.tick = () => { if (++n === 26) { go(S.u, 126, 60); go(S.w, 128, 110); } }; }],
      silo: [112, 38, () => { S.still = true; shoot(UT.ATOM, 100, 40, 200, 60); shoot(UT.HYDRO, 108, 42, 220, 150); shoot(UT.CRUISE, 116, 40, 190, 60); shoot(UT.SRBM, 122, 42, 190, 90); }, fly],
      raketen: [128, 84, () => { S.still = true; [UT.CRUISE, UT.CLUSTER, UT.BUNKER, UT.THERMO, UT.WARHEAD].forEach((t, i) => shoot(t, 112, 78 + i * 2.8, 172, 80 + i * 2.8, { prog: 0.14 + (i % 2) * 0.08, speed: 0.25 })); }, fly],
      steil: [128, 82, () => { S.still = true; [UT.SRBM, UT.ATOM, UT.HYDRO, UT.MIRV].forEach((t, i) => shoot(t, 118 + i * 5, 88, 178 + i * 5, 92, { speed: 0.3 })); }, fly],
      start: [106, 40, () => { S.still = true; shoot(UT.ATOM, 98, 42, 160, 60, { speed: 0.25 }); shoot(UT.CRUISE, 110, 38, 170, 46, { speed: 0.25 }); shoot(UT.SRBM, 104, 42, 170, 60, { speed: 0.25 }); }, fly],
      tauch: [128, 82, () => { S.still = true; shoot(UT.CRUISE, 122, 82, 190, 80, { speed: 0.25 }); shoot(UT.HYDRO, 130, 84, 190, 84, { speed: 0.25 }); }, fly],
      jaeger: [128, 84, () => { S.still = true; [1, 2, 3, 4, 5].forEach((mk, i) => shoot(UT.FIGHTER, 116, 78.5 + i * 2.6, 230, 79 + i * 2.6, { leg: 0, job: 'cap', speed: 0.45, mk: mk })); }, fly],
      arsenal: [128, 84, () => { S.still = true; S.after = () => {   // every model as the game picks it, large, flying up to the right
        const R = G.Real, c = v.cv.getContext('2d'), L = [UT.CRUISE, UT.SRBM, UT.CLUSTER, UT.BUNKER, UT.THERMO, UT.ATOM, UT.HYDRO, UT.MIRV, UT.WARHEAD].map((t) => [{ [UT.CRUISE]: 'cruise', [UT.ATOM]: 'icbm', [UT.HYDRO]: 'icbh', [UT.MIRV]: 'icbm3', [UT.WARHEAD]: 'warhead' }[t] || 'tact', t]).concat([['samm', 'luft'], ['samm', 'ram'], ['samm', 'sm2'], ['samm', 'sm6'], ['ashm'], ['jdam'], ['jassm'], ['cruise', 'see'], ['waffe-bombe'], ['waffe-torpedo']]);
        c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); L.forEach(([k, a], i) => { R.arm = a; const x = 130 + i % 5 * 235, y = 110 + (i / 5 | 0) * 195; c.globalAlpha = 1; R.skin(c, k, h, x, y, 170, -0.5, v.dpr, 0); R.arm = null; }); }; }],
      fall: [128, 84, () => { S.still = true; [UT.SRBM, UT.ATOM, UT.HYDRO].forEach((t, i) => shoot(t, 78, 86, 122 + i * 6, 92, { prog: 0.8, speed: 0.12 })); }, fly],
      streu: [128, 84, () => { S.still = true; [0, 1, 2].forEach((i) => shoot(UT.CLUSTER, 78, 80 + i * 4, 126 + i * 5, 80 + i * 4, { prog: 0.8 - i * 0.03, speed: 0.12 })); }, fly],
      schwer: [128, 84, () => { S.still = true; shoot(UT.HYDRO, 118, 88, 178, 80, { speed: 0.25, sub: 1 }); shoot(UT.MIRV, 126, 88, 190, 86, { speed: 0.25 }); shoot(UT.SRBM, 134, 88, 180, 84, { speed: 0.25 }); }, fly],
      bomber: [128, 82, () => { S.still = true; [UT.BOMBER, UT.STEALTH, UT.BOMBER].forEach((t, i) => shoot(t, 116, 78 + i * 4, 136, 78 + i * 4, { leg: 0, speed: 0.45, mk: 1 + i, load: [null, UT.ATOM, UT.HYDRO][i], home: 0 })); }, fly],
      kueste: [104, 49, () => { [0, 1, 3].forEach((c, i) => go(ship(h, 94 - i * 3, 50 + i * 2, c), 130, 50 + i * 2)); }],
      abwehr: [112, 38, () => {   // interceptors as the game fires them, three batteries against everything that flies
        const T = [UT.SAM, UT.SAM2 || UT.SAM], put = (t, x, y, l) => { try { g.levelPlace(h, t, x, y, l); } catch (e) { /* no room */ } }; put(T[0], 104, 36, 5); put(T[1], 112, 40, 8); put(T[1], 118, 34, 3); S.still = true;
        [UT.CRUISE, UT.SRBM, UT.ATOM, UT.HYDRO, UT.WARHEAD, UT.BOMBER, UT.FIGHTER, UT.CLUSTER, UT.STEALTH].forEach((t, i) => shoot(t, 70 + i * 3, 10 + i * 5, 112, 38, { owner: foe, prog: 0.45, leg: 0, job: t === UT.FIGHTER ? 'cap' : undefined, mk: 1 }));
        S.B = [...g.structAt.values()].filter((u) => u.owner === h && u.type === T[0] || u.type === T[1]); S.m = []; S.w = 0;
      }, (d) => { fly(d); S.w += d; if (S.w > 260) { S.w = 0; const n = S.arms[S.n = ((S.n || 0) + 1) % S.arms.length], u = S.B[S.n % Math.max(1, S.B.length)]; if (n && n.active && u && g.samSolve(u, n, 60)) { const m = g.samRocket(u, n); g.units.push(m); S.m.push(m); } else if (n && n.active && u) { g.nukeAt(n, 9, {}); const m = g.samRocket(u, n); const q = g.nukeAt(n, 12, {}); m.ax = q.x; m.ay = q.y; m.ap = q.prog; m.sp = 1.4; g.units.push(m); S.m.push(m); } }
        for (const m of S.m) if (m.active) { m.px = m.x; m.py = m.y; const X = m.ax - m.x, Y = m.ay - m.y, l = Math.hypot(X, Y), v2 = 0.9 * d / 100; if (l <= v2) { m.active = false; const i = g.units.indexOf(m); if (i >= 0) g.units.splice(i, 1); g.fx.push({ k: 'pop', x: m.ax, y: m.ay, t: m.target.type, air: 0 }); } else { m.x += X / l * v2; m.y += Y / l * v2; } } }],
      jets: [128, 84, () => { S.still = true; [UT.FIGHTER, UT.BOMBER, UT.STEALTH, UT.RECON, UT.CARGO].forEach((t, i) => shoot(t, 116, 78 + i * 3, 230, 78.5 + i * 3, { leg: 0, job: t === UT.FIGHTER ? 'cap' : undefined, speed: t === UT.FIGHTER ? 1.1 : 0.7, mk: 1 + i % 3 })); }, fly]
    };
  });
  await p.evaluate(() => {   // an angle or a place that is no number: say where it comes from
    G.View.prototype.drawImpact = G.View.prototype.drawGreen = G.View.prototype.drawIncoming = function () {};   // (circles of danger and defence cover the weapons)
    const V = G.View.prototype, fin = Number.isFinite, I = V.drawInterceptor, D = V.drawSamRocket; let n = 0;
    V.drawInterceptor = function (c, g, u, x, y, z, ox, oy, al) { const t = u.target, s = u.src, m = G.Rework.samMouth ? G.Rework.samMouth(g, s, u) : s, h = G.View.liftAt(t, u.ap); if (![m.x, m.y, h, u.px, u.py, u.ax, u.ay].every(fin) && n++ < 6) console.error('NAN ' + [s.type, t.type, m.x, m.y, h, u.px, u.py, u.ax, u.ay, u.ap, t.dist, t.speed].map(String).join(' ')); return I.apply(this, arguments); };
    V.drawSamRocket = function (c, t) { if (!fin(t.ha) && n++ < 6) console.error('NAN ha'); return D.apply(this, arguments); };
  });
  if (E.AUGE) await p.evaluate((a) => { SZ.eye = a; }, E.AUGE.split(',').map(Number));   // the camera goes with one of them: number, fields to the right, down
  let k = 0;
  for (const n of names) for (const zoom of ZOOMS) {
    const ok = await p.evaluate(([n, zoom]) => { const d = SCENES[n], v = G.debug.view, g = G.debug.game; if (!d) return false; for (const u of g.units.slice()) if (u.type === G.UT.WARSHIP) g.removeUnit(u); for (const u of SZ.arms) SZ.drop(u); for (const m of SZ.m || []) if (m.active) { m.active = false; const i = g.units.indexOf(m); if (i >= 0) g.units.splice(i, 1); } SZ.m = []; SZ.arms.length = 0; SZ.still = false; SZ.after = null; SZ.tick = null; v.fxList.length = 0; G.Steam.FX.clear(); v.fly = null; v.cam.x = d[0] + 0.5; v.cam.y = d[1] + 0.5; v.cam.z = zoom; v.clampCam(); SZ.step = null; SZ.run(33); return true; }, [n, zoom]);
    if (!ok) { console.log('keine Szene', n); continue; } if (!k++) await p.waitForTimeout(1500);
    await p.evaluate((n) => { SCENES[n][2](); SZ.step = SCENES[n][3] || null; }, n); let was = 0;
    for (const ms of MS) { const st = await p.evaluate(async (d) => { await SZ.run(d); const g = G.debug.game, f = G.Steam.Fahrt; return { z: +G.debug.view.cam.z.toFixed(1), live: G.Steam.FX.live, js: +f.stats.js.toFixed(2), all: +f.stats.all.toFixed(1), pts: f.stats.points, ok: f.ok, sh: g.units.filter((u) => u.type === G.UT.WARSHIP).map((u) => [u.cls, Math.round(u.vx), Math.round(u.vy), +G.Fahrt.speed(u).toFixed(2)].join('/')).join(' ') }; }, ms - was); was = ms; if (dir) { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, n + '_' + zoom + '_' + String(ms).padStart(5, '0') + '.png'); await p.screenshot({ path: f }); console.log(f, JSON.stringify(st)); } }
  }
  if (bad.length) { console.log('FEHLER', bad.slice(0, 6)); process.exitCode = 1; } else console.log('Fahrt in Ordnung'); await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
