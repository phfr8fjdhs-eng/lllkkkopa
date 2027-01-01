// Effects of the Steam version (src/06z_steam_fx.js, doku/steam/effekte.md): the same pictures every time, at a clock of its
// own, and what they cost. After the build (python3 tools/build.py steam):
//   tools/steam/schwer.sh node test/steamfx.js [ordner] [szene,szene ...] [zoom] [ms,ms ...]
// scenes: boom, wasser, streu, teppich, atom, hydro, mirv, schiff, flak, start, front, stadt, fabrik, abfang, absturz, bunker, thermo, marsch, torpedo, laser, krater; none: only the checks
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), E = process.env, dir = process.argv[2], names = (process.argv[3] || '').split(',').filter(Boolean), ZOOM = +(process.argv[4] || 4), MS = (process.argv[5] || '60,350,1200,3500').split(',').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: +(E.W || 900), height: +(E.H || 680) } }), bad = [];
  p.on('pageerror', (e) => bad.push(e.stack || e.message)); p.on('console', (m) => { if (!/Bild fehlt|Failed to load/.test(m.text()) && (m.type() === 'error' || /Effekte|Steam/.test(m.text()))) bad.push(m.text()); });
  await p.goto('file://' + path.resolve(path.join(__dirname, '../app/spiel/steam.html')) + '?worker=0' + (E.Q || '')); await p.waitForFunction(() => globalThis.G && G.Neuheiten && G.debug, null, { timeout: 60000 });
  await p.evaluate(() => G.Neuheiten.start(163)); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const g = G.debug.game, v = G.debug.view, UT = G.UT, h = g.human; if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
    const s = document.createElement('style'); s.textContent = 'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}#nwBar,#hotbar,.modal{display:none!important}'; document.head.appendChild(s); for (const id of ['nwBar', 'lvBar', 'hud', 'hotbar', 'panel', 'top', 'weBar', 'bar']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
    const put = (t, x, y, lv) => { try { g.levelPlace(h, t, x, y, lv); } catch (e) { /* no room */ } }; put(UT.SILO, 8, 11, 12); put(UT.AIRFIELD, 22, 11, 15); put(UT.DEFENSE, 42, 18, 12); put(UT.SAM2, 36, 5, 10);
    const F = G.Steam.FX, fx = (o) => g.fx.push(o), S = globalThis.SZ = { off: [] };
    const hurt = (u) => { const l = u.level; v.draw(0, F.clock); u.level = Math.max(1, l - 3); G.Treffer.see(g, F.clock + 600, () => false); u.level = l; G.Treffer.list.length = 0; G.Treffer.see(g, F.clock + 1200, () => false); u.level = Math.max(1, l - 3); fx({ k: 'boom', x: u.x, y: u.y, r: 3, t: UT.CRUISE }); S.off.push(() => { u.level = l; }); };
    const D = globalThis.SCENES = {   // [x, y, what happens, each step]
      boom: [24, 14.5, () => fx({ k: 'boom', x: 24, y: 14, r: 3, t: UT.SRBM })], wasser: [32, 32, () => fx({ k: 'boom', x: 32, y: 32, r: 3, t: UT.SRBM })], streu: [24, 15, () => fx({ k: 'boom', x: 24, y: 15, r: 4, t: UT.CLUSTER, streu: 1 })],
      teppich: [24, 15, () => F.carpet(24, 15, 5, { h: 0.5, n: 7, lag: 0 }, 1)], atom: [24, 15, () => fx({ k: 'boom', x: 24, y: 15, r: 9, t: UT.ATOM })], hydro: [24, 17, () => fx({ k: 'boom', x: 24, y: 17, r: 16, big: true, t: UT.HYDRO })],
      mirv: [24, 15, () => { for (const [x, y] of [[18, 12], [25, 17], [30, 13]]) fx({ k: 'boom', x: x, y: y, r: 4, t: UT.WARHEAD, head: true }); }], schiff: [32, 32, () => { const u = g.units.find((w) => w.active && w.type === UT.WARSHIP); const q = u ? [u.vx === undefined ? u.x : u.vx, u.vy === undefined ? u.y : u.vy, u.va || 0] : [32, 32, 0]; v.cam.x = q[0] + 0.5; v.cam.y = q[1] + 0.5; F.shipDown(q[0], q[1], q[2], 1.6, 1); }],
      flak: [28, 14, () => F.flak(26, 16, 31, 12, true)], abfang: [24, 15, () => F.air(24, 15, 0.8, true)], stadt: [32, 19, () => hurt([...g.structAt.values()].find((u) => u.type === UT.CITY && u.x === 32))], fabrik: [41, 11, () => hurt([...g.structAt.values()].find((u) => u.type === UT.FACTORY && u.x > 36))],
      bunker: [24, 15, () => fx({ k: 'boom', x: 24, y: 15, r: 3, t: UT.BUNKER })], thermo: [24, 15, () => fx({ k: 'boom', x: 24, y: 15, r: 4, t: UT.THERMO })], marsch: [24, 15, () => fx({ k: 'boom', x: 24, y: 15, r: 3, t: UT.CRUISE })], torpedo: [32, 32, () => F.torpedo(32, 32, 0.8, 1)], laser: [28, 14, () => F.laser(26, 16, 31, 12, 1)],
      krater: [24, 15, () => { [[18, 12, 1.6], [22, 12, 2], [27, 12, 2.6], [18, 17, 3, 2], [24, 17, 0.8], [26, 17, 1.2], [31, 16, 5, 1]].forEach((q) => F.scar(q[0], q[1], q[2], 260, 1, q[3])); }], absturz: [26, 15, () => fx({ k: 'crash', id: 77, x: 22, y: 14, dx: 3, dy: 1, t: UT.BOMBER, p: 1, by: 2 })],
      start: [8, 9, () => { const n = g.launch ? null : null; void n; const u = { type: UT.ATOM, id: 5, active: true, owner: h, x: 8, y: 11, sx: 8, sy: 11, dx: 40, dy: 8, dist: 34, speed: 0.6, prog: 0, delay: 0 }; g.nukes.push(u); g.units.push(u); S.off.push(() => { g.nukes.splice(g.nukes.indexOf(u), 1); g.units.splice(g.units.indexOf(u), 1); }); S.u = u; }, (d) => { S.u.prog = Math.min(0.99, S.u.prog + d / 1000 * 10 * S.u.speed / S.u.dist); }],
      front: [45, 14, () => {   // an attack along the border, as the game shows it
        const own = g.owner, W = g.W, foe = g.players.find((q) => q && q !== h && q.tiles > 40 && q.alive), F0 = new Set(), F1 = new Set(); for (let y = 1; y < g.H - 1; y++) for (let x = 1; x < W - 1; x++) { const t = y * W + x; if (own[t] === foe.id && [t - 1, t + 1, t - W, t + W].some((n) => own[n] === h.id)) F0.add(t); if (own[t] === h.id && [t - 1, t + 1, t - W, t + W].some((n) => own[n] === foe.id)) F1.add(t); }
        if (!F0.size) { for (let y = 6; y < 26; y++) for (let x = 44; x < 58; x++) { const t = y * W + x; if (g.map.land[t] && own[t] !== h.id) own[t] = foe.id; if (g.map.land[t] && x < 47) own[t] = h.id; } for (let y = 6; y < 26; y++) if (own[y * W + 47] === foe.id && own[y * W + 46] === h.id) F0.add(y * W + 47); }
        const a = { active: true, a: h, tid: foe.id, troops: 90000, front: F0, id: 9001 }; g.attacks.push(a); h.out.push(a); let sx = 0, sy = 0; for (const t of F0) { sx += t % W; sy += (t / W) | 0; } v.cam.x = sx / F0.size; v.cam.y = sy / F0.size; S.front = F0.size; S.off.push(() => { g.attacks.splice(g.attacks.indexOf(a), 1); h.out.splice(h.out.indexOf(a), 1); }); }]
    };
    S.stop = G.debug.game.tick; G.debug.game.tick = function () {};   // the game stands still, only the picture moves
    F.clock = performance.now(); const draw = v.draw; v.draw = function () {};   // (the page itself draws nothing in between: without a graphics card that takes most of the time)
    S.draw = () => draw.call(v, 0, F.clock); S.run = (ms) => { const n = Math.max(1, Math.round(ms / (ms > 1500 ? 90 : 45))); for (let i = 0; i < n; i++) { F.clock += ms / n; if (S.step) S.step(ms / n); F.skip = i < n - 1; S.draw(); } F.skip = false; };
  });
  for (const n of names) {
    const ok = await p.evaluate(([n, zoom]) => { const d = SCENES[n], v = G.debug.view, F = G.Steam.FX; if (!d) return false; for (const f of SZ.off) f(); SZ.off = []; v.fxList.length = 0; F.clear(); v.fly = null; v.cam.x = d[0] + 0.5; v.cam.y = d[1] + 0.5; v.cam.z = zoom * G.PixWorld.K(G.debug.game) / v.dpr; v.clampCam(); SZ.step = null; SZ.run(33); return true; }, [n, ZOOM]);
    if (!ok) { console.log('keine Szene', n); continue; } for (let i = 0; i < 6; i++) { await p.waitForTimeout(250); await p.evaluate(() => SZ.run(33)); }
    await p.evaluate((n) => { SCENES[n][2](); SZ.step = SCENES[n][3]; }, n); let was = 0;
    for (const ms of MS) { if (E.ZOOM2 && ms === MS[MS.length - 1]) await p.evaluate((q) => { const v = G.debug.view; v.cam.z *= q; v.cam.x += 2; v.clampCam(); }, +E.ZOOM2);   // (the camera moves in between: everything has to stay in its place)
      const st = await p.evaluate((d) => { SZ.run(d); return { live: G.Steam.FX.live, js: +G.Steam.FX.stats.js.toFixed(2) }; }, ms - was); was = ms; if (dir) { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, n + '_' + ZOOM + '_' + String(ms).padStart(5, '0') + '.png'); await p.screenshot({ path: f }); console.log(f, JSON.stringify(st)); } }
  }
  // what it costs: 5000 particles alive, the page's side only; and nothing at all when nothing happens
  const c = await p.evaluate(() => {
    const F = G.Steam.FX, v = G.debug.view, r = {}; for (const f of SZ.off) f(); SZ.off = []; SZ.step = null; v.fxList.length = 0; v.cam.x = 24; v.cam.y = 15; v.cam.z = 90; v.clampCam(); const gU = G.debug.game, all = gU.units; gU.units = all.filter((u) => G.isStruct(u.type)); F.clear(); SZ.run(33); F.clear(); SZ.run(33); const i0 = F.stats.idle, d0 = F.stats.draws; SZ.run(330); r.ruheBilder = F.stats.idle - i0; r.ruheVersteckt = document.getElementById('cvFx').hidden; gU.units = all;   // (without ships: one under way near by smokes)
    void d0;
    const t = []; for (let k = 0; k < 90; k++) { if (F.live < 5000) for (let i = 0; i < 2; i++) F.boom(10 + (k * 7 + i * 13) % 40, 8 + (k * 5 + i * 3) % 20, 1.2); F.clock += 16; SZ.draw(); t.push(F.stats.js1); } r.teilchen = F.live; const s = t.slice(-50).sort((a, b) => a - b); r.js_ms = +s[25].toFixed(2); r.js_max = +s[49].toFixed(2);
    F.clear(); SZ.run(33); G.Steam.fxStaerke = 0; SZ.run(33); r.aus = !F.on; G.Steam.fxStaerke = 1; SZ.run(33); r.an = F.on; return r;
  });
  console.log(JSON.stringify(c)); if (!c.ruheVersteckt || c.ruheBilder < 6 || !c.aus || !c.an || c.teilchen < 3500) bad.push('Prüfung: ' + JSON.stringify(c)); if (c.js_ms > 2) bad.push('zu langsam: ' + c.js_ms + ' ms');
  if (bad.length) { console.log('FEHLER', bad.slice(0, 6)); process.exitCode = 1; } else console.log('Effekte in Ordnung'); await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
