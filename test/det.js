// Two copies of the same game get the same orders. One of them is also asked the questions the
// interface asks all the time (what can I do here, may I build this). Both must stay identical:
// otherwise devices playing together would drift apart.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT;
// `node test/det.js lang`: the same in the mode «Langes Spiel»
// `node test/det.js zellen`: «Langes Spiel» with the cells of plan 5 (opts.zellen), and every 50 ticks
// every land tile must have the owner of its cell (checkCells)
const ZELL = process.argv[2] === 'zellen';
// `node test/det.js rework`: «Langes Spiel» with the switch «Rework» (calm ships, fighters against bombers)
const ECO = process.argv[2] === 'welt', RE = process.argv[2] === 'rework' || ECO;   // (welt: with the economy of «Rework», src/04d_welt.js)
const LANG = process.argv[2] === 'lang' || ZELL || RE;
// in the mode: nuclear weapons from the start, so their arming is part of the run too
if (LANG) { G.LANG.nukeFrom = { 13: 0, 14: 0, 15: 0 }; G.LANG.range = { 13: 1e5, 14: 1e5, 17: 1e5, 19: 1e5, 20: 1e5, 21: 1e5, 22: 1e5 }; }
// `node test/det.js grenzland` / `node test/det.js grenzen`: one of the two combat systems
const KAMPF = process.argv[2] === 'grenzland' || process.argv[2] === 'grenzen' ? process.argv[2] : undefined;
const seed = 4242, map = G.buildMap(480, 300, G.randomClassMap(480, 300, seed), seed, { id: 'zufall', name: 'Test', nations: [] });
const make = () => { const g = new G.Game(map, { seed: 99, bots: 40, difficulty: 1, me: 0, lang: LANG, zellen: ZELL, rework: RE, eco: ECO, pixel: RE, kampf: KAMPF, pfeile: !!KAMPF }); g.setup([{ name: 'A' }, { name: 'B' }]); return g; };
const a = make(), b = make();
// in the mode both players have everything researched, so every weapon and building is tried
if (LANG) for (const g of [a, b]) for (const p of g.players) if (p && p.type === G.PT.HUMAN) { p.tech = {}; for (const t of G.TECH) p.tech[t.id] = 1; if (g.eco) G.allLines(p.tech); }
let r = 12345; const rnd = (n) => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return r % n; };
const both = (id, c) => { const x = a.exec(id, c), y = b.exec(id, c); if (x !== y) throw new Error('order answered differently: ' + JSON.stringify(c) + ' ' + x + ' / ' + y); };
let n = 0;
for (let t = 0; t < map.N && n < 2; t += 53) if (a.canSpawnAt(t) && !map.shore[t]) { both(++n, { k: 'spawn', t: t }); t += 20000; }
let diff = 0, cruise = 0, orders = 0, thrusts = 0;
for (let i = 0; i < 4000; i++) {
  a.tick(); b.tick();
  a.dirtyN = b.dirtyN = 0; a.dirtyFlag.fill(0); b.dirtyFlag.fill(0); a.events.length = b.events.length = 0;
  // the interface of device B looks around; this must not change anything
  for (let k = 0; k < 3; k++) { const t = rnd(map.N), h = b.players[1 + rnd(2)]; b.actionsAt(h, t); b.buildCheck(h, rnd(6), t); b.readySilo(h, t); b.samsOnPath(h, 1, 1, t % map.W, (t / map.W) | 0); b.seenCount(h, b.players[3 - h.id], UT.SAM); }
  if (i % 7 === 0) {
    const id = 1 + rnd(2), h = a.players[id];
    if (!h.alive) continue;
    h.troops += 40000; b.players[id].troops += 40000;
    if (i > 600) { h.gold += 400000; b.players[id].gold += 400000; }
    const border = Array.from(h.border), t0 = border[rnd(border.length)], W = map.W;
    const t = [t0 - 1, t0 + 1, t0 - W, t0 + W][rnd(4)];
    const kind = i < 400 ? 0 : rnd(10);
    orders++;
    if (kind < 5) {
      // the whole front, a section or a wedge; a thrust aims at a tile further inside whatever lies
      // next door (the same owner as the tile beside the border, so it is reachable over land)
      const w = rnd(3), o = a.owner[t];
      let goal = t;
      if (w) for (let k = 0; k < 40; k++) { const g = t + (rnd(41) - 20) * W + rnd(41) - 20; if (g >= 0 && g < map.N && map.land[g] && a.owner[g] === o) { goal = g; break; } }
      both(id, { k: 'strike', t: goal, r: 0.6, w: w });
      if (w) thrusts++;
    }
    else if (kind < 8 && LANG && rnd(3) === 0) { let w = rnd(map.N); for (let k = 0; k < 50 && map.land[w]; k++) w = rnd(map.N); both(id, rnd(4) ? { k: 'build', u: UT.WARSHIP, t: w, cls: rnd(6) } : { k: 'build', u: UT.MINE, t: w }); }
    else if (kind < 8) both(id, { k: 'build', u: [UT.CITY, UT.SILO, UT.SAM, UT.FACTORY, UT.DEFENSE, UT.PORT][rnd(6)], t: t0, cls: LANG ? rnd(2) : 0 });
    else if (kind < 9) both(id, { k: 'up', t: t0 });
    else { const foe = a.players[3 - id]; if (foe.alive && a.immuneUntil <= a.ticks) { const ft = Array.from(foe.border)[0]; both(id, LANG ? { k: 'build', u: [UT.CRUISE, UT.ATOM, UT.CLUSTER, UT.BUNKER, UT.THERMO, UT.SRBM, UT.BOMBER, UT.STEALTH, UT.RECON][rnd(9)], t: ft } : { k: 'build', u: rnd(2) ? UT.CRUISE : UT.ATOM, t: ft }); cruise++; } }
  }
  if (i % 50 === 0 && a.checksum() !== b.checksum()) { diff++; console.log('different at tick', a.ticks); break; }
  if (ZELL && i % 50 === 0) { const bad = a.checkCells(); if (bad >= 0) { diff++; console.log('tile', bad, 'has not the owner of its cell at tick', a.ticks); break; } }
}
let same = true;
for (let t = 0; t < map.N; t++) if (a.owner[t] !== b.owner[t] || a.fallout[t] !== b.fallout[t]) { same = false; break; }
console.log(KAMPF || (ZELL ? 'zellen' : LANG ? 'lang' : 'klassisch'), 'orders', orders, 'armed', a.units.filter((u) => u.active && u.arm).length, 'weapons in the air', a.nukes.filter((u) => u.active).length, 'airfields', a.units.filter((u) => u.active && u.type === UT.SILO && u.cls === 1).length, 'ships', a.units.filter((u) => u.active && u.type === UT.WARSHIP).length, 'mines', a.units.filter((u) => u.active && u.type === UT.MINE).length, 'thrusts', thrusts, 'missiles ordered', cruise, 'tiles A/B', a.players[1].tiles, a.players[2].tiles, 'fallout', a.falloutCount, 'identical map:', same, 'checksum differences:', diff);
process.exit(same && !diff ? 0 : 1);
