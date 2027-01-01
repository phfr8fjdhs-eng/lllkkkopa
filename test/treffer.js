// «Rework»: does everything that is fired end where its target is SEEN, and when? Shells and missiles of ships, missiles at
// ships and buildings, the gun of a flak, what ships and jets send at missiles and planes, where a plane shot down begins to fall, and the gun of an A-10
// (only with an enemy below it). In the page with the clock in the hand of the test.   node test/treffer.js [html]   (after the build)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html'));
const MAX = { granate: 0.6, schiffsrakete: 0.6, jetrakete: 1, flak: 0.8, abwehrrakete: 0.8, absturz: 0.6 };   // fields of OpenFront's map, 95 of 100
(async () => {
  const br = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const one = async (sc, ticks, setup) => {
    const p = await (await br.newContext({ viewport: { width: 800, height: 600 } })).newPage(); p.on('pageerror', (e) => { bad++; console.log('FEHLER', e.stack.split('\n').slice(0, 3).join(' ')); });
    await p.addInitScript(() => {
      let t = 1000, q = [], id = 1, held = false; const real = window.requestAnimationFrame.bind(window), now0 = performance.now.bind(performance);
      window.requestAnimationFrame = (f) => { if (!held) return real(() => f(performance.now())); q.push(f); return id++; }; performance.now = () => held ? t : now0();
      window.__ready = () => held && q.length > 0; window.__hold = () => { t = now0(); held = true; }; window.__step = (ms) => { t += ms; const l = q; q = []; for (const f of l) f(t); };
    });
    await p.goto('file://' + HTML + '?worker=0'); await p.waitForTimeout(500); await p.evaluate((n) => G.Neuheiten.start(n), sc);
    await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 90000 }); await p.waitForTimeout(500);
    await p.evaluate((src) => {
      window.__hold(); const g = G.debug.game, v = G.debug.view, A = G.Abschuss, S = g.S || 1, UT = G.UT, me = g.human, foe = g.lv.foes[0], R = window.__R = { D: {}, runs: 0, ends: 0, late: 0, lost: [] }, LIVE = new Map(); if (v.nwTour) v.nwTour.off = v.nwTour.done = true;
      const put = (k, d) => (R.D[k] = R.D[k] || []).push(+(d / S).toFixed(2)), field = (x, y) => [(x - ox()) / v.cam.z - 0.5, (y - oy()) / v.cam.z - 0.5], ox = () => v.cw / 2 - v.cam.x * v.cam.z, oy = () => v.ch / 2 - v.cam.y * v.cam.z; let BL = [];
      const W = G.Rework, b0 = W.blast, s0 = W.strike, g0 = G.Real.guard, st0 = G.Real.soft;
      W.blast = function (c, x, y) { if (x !== x) R.nan = new Error().stack; BL.push(field(x, y)); return b0.apply(this, arguments); }; W.strike = function (c, w, x, y) { BL.push(field(x, y)); return s0.apply(this, arguments); };
      const G1 = new Set(); G.Real.guard = function (c, pl, kind, x, y, X, Y, t, d, hit, zz, dpr, now, n) { if (hit && t >= d * 0.9 && t < d && A.at(n)) { const a = A.at(n), q = field(X, Y); G1.add(n); put('abwehrrakete', Math.hypot(q[0] - a.x, q[1] - a.y)); } return g0.apply(this, arguments); };
      // how far short of (or beside) the nearest blast it was last seen, less the way it makes in one picture
      const WAY = new Map(), left = (a) => Math.max(0, Math.min(...BL.map((q) => Math.hypot(q[0] - a.x, q[1] - a.y))) - 1.3 * ((WAY.get(a.u ? a.u.id : 0) || [])[2] || 0)), sh0 = A.show;
      A.show = function (u, x, y) { const w = WAY.get(u.id); WAY.set(u.id, [x, y, w ? Math.hypot(x - w[0], y - w[1]) : 0]); return sh0.apply(this, arguments); };
      const WR = new Set(), w0 = W.wreck; W.wreck = function (c, type, pl, o, t, z, ox, oy, zz, dpr, id) { const a = A.at(id); if (!WR.has(id) && a && t < 0.06) put('absturz', Math.hypot((o.x + 0.5) * z + ox - v.cw / 2 - (a.x + 0.5 - v.cam.x) * z, (o.y + 0.5) * z + oy - v.ch / 2 - (a.y + 0.5 - v.cam.y) * z) / z); WR.add(id); return w0.apply(this, arguments); };
      const SH = new Map(), DONE = new Set(); window.__P = { g, v, UT, me, foe, R }; const user = new Function('g', 'v', 'UT', 'me', 'foe', 'i', 'G', src);
      const pr = G.Krieg.prey; G.Krieg.prey = function () { const q = pr.apply(this, arguments); if (q) R.runs++; return q; };
      window.__go = (i) => {
        user(g, v, UT, me, foe, i, G); BL = []; const list = v.fxList.length; window.__step(40);
        for (const f of v.fxList) {
          if (DONE.has(f)) continue;
          if (f.k === 'pop' && f.sh) { DONE.add(f); const a = A.at(f.sh); if (a && BL.length) put(a.u.missile ? 'schiffsrakete' : 'granate', left(a)); }
          else if ((f.k === 'shiphit' || (f.k === 'boom' && f.w > 1)) && BL.length) { DONE.add(f); if (Math.abs(f.x - v.cam.x) > v.cw / v.cam.z / 2 || Math.abs(f.y - v.cam.y) > v.ch / v.cam.z / 2) continue; let a = null, b = 9 * S; for (const [id, e] of SH) { const d = Math.hypot(e.x - f.x, e.y - f.y); if (!e.u.active && d < b) { b = d; a = e; } } if (a) put('jetrakete', left(a)); }
          else if (f.k === 'crash' && f.from && v.fxList.some((e) => e.k === 'burst' && e.n === f.id && !e.w && !e.beam && e.hit && e.cl && e.cl[5])) { DONE.add(f); const e = v.fxList.find((e) => e.k === 'burst' && e.n === f.id && e.cl && e.cl[5]); put('flak', Math.hypot(e.f0x + e.cl[5][0] - f.from.x, e.f0y + e.cl[5][1] - f.from.y)); }
          else if (f.k === 'burst' && f.f0x === undefined) { f.f0x = f.x; f.f0y = f.y; }
        }
        // nothing may vanish without a blast: each shell and missile last seen in the picture has one where it went within a few pictures
        for (const u of g.units) if (u.type === UT.SHELL && u.active || u.w && u.active) { const a = A.at(u.id); if (a) LIVE.set(u.id, { u, x: a.x, y: a.y, n: 0 }); }
        for (const [id, e] of LIVE) {
          if (e.u.active) continue; const tg = e.u.target || e.u.tgt;
          if (BL.some((q) => Math.hypot(q[0] - e.x, q[1] - e.y) < 6 * S)) { LIVE.delete(id); R.ends++; if (tg && !tg.active) R.late++; }
          else if (++e.n > 5) { LIVE.delete(id); if (Math.abs(e.x - v.cam.x) < v.cw / v.cam.z / 2 - 4 && Math.abs(e.y - v.cam.y) < v.ch / v.cam.z / 2 - 4) R.lost.push([e.u.type, e.u.w, Math.round(e.x), Math.round(e.y), !!(tg && tg.active)].join(',')); }
        }
        for (const u of g.nukes) if (u.w && u.active) { const a = A.at(u.id); if (a) SH.set(u.id, { u, x: a.x, y: a.y }); }
      };
    }, setup);
    await p.waitForFunction(() => window.__ready(), null, { timeout: 20000, polling: 30 });   // (the last real picture has passed the baton)
    // (the game makes only so many ticks before the page gets its turn again: short runs; until it has played `ticks` tenths of a second)
    for (let i = 0, t = 0; t < ticks && i < ticks * 6; i += 10) t = await p.evaluate(async ([a, b]) => { for (let i = a; i < b; i++) window.__go(i); await new Promise((r) => setTimeout(r, 0)); return window.__P.g.ticks; }, [i, i + 10]);
    const r = await p.evaluate(() => { const g = window.__P.g, n = {}; for (const f of window.__P.v.fxList) n[f.k] = (n[f.k] || 0) + 1; return Object.assign(window.__R, { t: g.ticks, cas: g.nukes.filter((u) => u.type === G.UT.CAS).map((u) => [u.loit, u.prog]), n }); }); if (process.env.LOG) console.log(sc, r.t, JSON.stringify(r.cas), JSON.stringify(r.n), r.runs); await p.close(); return r;
  };
  const full = "for (const q of [me, foe]) { q.gold = 5e9; q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; for (const u of q.units) if (u.type === UT.WARSHIP) u.hp = g.shipFull(u); } if (v.clampCam) { v.fly = null; v.cam.x = CX; v.cam.y = CY; v.cam.z = CZ; }";
  const cam = (x, y, z) => full.replace('CX', x).replace('CY', y).replace('CZ', z);
  const sea = cam(160, 96, 7) + "if (i === 5) { const Q = g.lv.Q; for (const [q, x, y, c] of [[me, 140, 90, 0], [me, 142, 104, 1], [foe, 166, 92, 0], [foe, 168, 104, 1]]) { const u = Q.ship(q, x, y, c); u.fit = ''; u.hp = g.shipFull(u); } }";
  const air = cam(150, 60, 6) + "if (i === 5) { for (const [x, y] of [[140, 70], [160, 72]]) { const u = g.lv.Q.ship(me, x, y, 0); u.fit = 'luft'; u.hp = g.shipFull(u); } } const E = foe.units.find(G.isField); if (E && i % 150 === 20) { g.hangar(E)[UT.BOMBER] = 2; g.launchPlane(foe, UT.BOMBER, E, 26 * g.W + 150, 0); }";
  const raid = cam(150, 120, 5) + "if (i === 5) { for (const [x, y] of [[140, 120], [175, 130]]) { const u = g.lv.Q.ship(foe, x, y, 0); u.fit = ''; u.calm = 1; } for (const u of foe.units.slice()) if (u.type === UT.SAM) g.removeUnit(u); } const F = me.units.find(G.isField); if (i > 200 && i % 220 === 20) { g.hangar(F)[UT.FIGHTER] = 4; const l = foe.units.filter((u) => i % 440 === 20 ? u.type === UT.WARSHIP : u.type === UT.FACTORY); if (l.length) for (let k = 0; k < 2; k++) g.raid(me, F, l[k % l.length], k); }";
  // two jets and two ships at one ship that goes down with the first hit: what comes second flies on to it as well
  const two = cam(150, 120, 5) + "if (i % 160 === 5) { for (const u of foe.units.slice()) if (u.type === UT.SAM || u.type === UT.WARSHIP) g.removeUnit(u); const u = g.lv.Q.ship(foe, 150, 124, 0); u.fit = ''; u.calm = 1; u.hp = 1; const F = me.units.find(G.isField); g.hangar(F)[UT.FIGHTER] = 4; for (let k = 0; k < 2; k++) g.raid(me, F, u, k); if (i > 300) for (let k = 0; k < 2; k++) { const s = g.newUnit(UT.SHELL, me, u.tile); s.x = s.px = s.sx = 138; s.y = s.py = s.sy = 112 + 3 * k; s.target = u; s.dmg = 999; s.missile = i % 320 > 160; s.ship = null; g.addUnit(s); } } for (const u of foe.units) if (u.type === UT.WARSHIP) u.hp = 1;";
  const gun = cam(150, 40, 7) + "if (i === 5) { g.techDone(me, 'Lwehr1'); g.techDone(me, 'Lkanone1'); } for (const u of me.units) if (u.type === UT.SAM) u.mag = undefined; if (i === 5) for (const [x, y] of [[146, 36], [154, 36], [150, 40]]) { const u = g.build(me, UT.SAM, y * g.W + x, 3); if (u) { u.built = true; u.level = 8; } } g.hitOdds = function () { return 1; }; g.catchOdds = function () { return 0; }; const E = foe.units.find(G.isField); if (E && i % 150 === 20) { g.hangar(E)[UT.CAS] = 2; g.launchPlane(foe, UT.CAS, E, 38 * g.W + 150, 0); }";
  const a10 = cam(150, 80, 9), peace = a10 + 'if (i < 2) g.atWar = function () { return false; };';
  const [A1, A2, B1, B2, A3, A4, Z] = await Promise.all([one(367, 600, sea), one(367, 700, air), one(362, 420, a10), one(362, 420, peace), one(367, 700, raid), one(367, 700, gun), one(367, 900, two)]);
  for (const r of [A1, A2, B1, B2, A3, A4, Z]) if (r.nan) { bad++; console.log('SCHLECHT Explosion ohne Ort', r.nan); }
  const D = {}; for (const r of [A1, A2, B1, A3, A4]) for (const k in r.D) D[k] = (D[k] || []).concat(r.D[k]);
  for (const k in MAX) { const l = (D[k] || []).sort((a, b) => a - b), q = l[Math.floor(l.length * 0.95)]; const ok = l.length > 1 && q <= MAX[k]; if (!ok) bad++; console.log(ok ? 'ok      ' : 'SCHLECHT', k, l.length + ' Treffer, Mitte ' + l[l.length >> 1] + ', 95 % unter ' + q + ' Felder'); }
  let ends = 0, lost = []; for (const r of [A1, A2, A3, A4, Z]) { ends += r.ends; lost = lost.concat(r.lost); } if (lost.length || !Z.late || ends < 30) bad++;
  console.log(!lost.length && Z.late && ends >= 30 ? 'ok      ' : 'SCHLECHT', ends + ' Geschosse enden mit einem Treffer, davon ' + Z.late + ' an einem schon versenkten Ziel; verschwunden: ' + (lost.join(' ; ') || 0));
  if (!B1.runs) bad++; if (B2.runs) bad++; console.log(B1.runs && !B2.runs ? 'ok      ' : 'SCHLECHT', 'A-10: Ziele im Krieg ' + B1.runs + ', ohne Krieg ' + B2.runs);
  await br.close(); if (bad) { console.log('FEHLER'); process.exit(1); } console.log('OK');
})().catch((e) => { console.error(e); process.exit(1); });
