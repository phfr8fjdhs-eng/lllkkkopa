// «Rework», Paket 7 (31.12.2026): Stützpunkte bei Verbündeten (src/04r_pacht.js): anfragen, Preis, bauen, Pacht,
// aufgeben. Aufruf: node test/pacht.js
const path = require('path');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(__dirname, '..', 'src', f));
const G = globalThis.G, UT = G.UT; let bad = 0; const ok = (c, t) => { console.log((c ? 'ok     ' : 'FEHLER ') + t); if (!c) bad++; }, pct = (v) => Math.round(v * 100) + ' %';
const run = (g, n, f) => { for (let i = 0; i < n; i++) { g.tick(); if (f) f(); } };
const F = (n, x, y, b) => ({ name: n, x, y, box: b, troops: 200000, gold: 1e9, build: [[UT.CITY, x, y, 6]] });
const L = { n: 9005, lang: true, show: true, sites: [[200, 45, 'oel', 3]],
  me: { x: 40, y: 80, box: [0, 0, 80, 160], troops: 400000, gold: 1e10, build: [[UT.CITY, 40, 60, 12]] }, foes: [F('A', 200, 30, [150, 0, 300, 80]), F('B', 200, 120, [150, 80, 300, 160]), F('C', 110, 30, [80, 0, 150, 80]), F('D', 110, 120, [80, 80, 150, 160])], events: [], quest: () => null, allow: {} };
L.map = G.NEUES.find((x) => x.n === 369).map; G.levelDef = () => L;
const start = () => {
  const m = G.levelMap(L); if (G.fakeSites) G.fakeSites(m, L.sites); const g = new G.Game(m, { seed: 3, level: 9005, bots: 0, nations: false, lang: true, rework: true, eco: true, kampf: 'grenzland' }); g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const f = g.lv.foes, all = [g.human].concat(f); for (const p of all) { p.tech = p.tech || {}; for (const q of all) if (p !== q && g.atWar(p, q)) g.makePeace(p, q); } for (const p of f) { p.type = G.PT.NATION; p.rel = p.rel || new Map(); } return { g, me: g.human, f };
};
{ // ---------- asking: too large, too cheap, a fair price
  const { g, me, f } = start(), q = f[2]; ok(/Verbündeten/.test(g.exec(me.id, { k: 'lease', p: q.id, x: 110, y: 40, r: 10, v: 1e7 })), 'nur bei Verbündeten'); g.makeAlliance(me, q);
  ok(/Zu gross/.test(g.leaseHard(me, q, 110, 44, 40)), 'nicht das halbe Land'); ok(/Zeichne/.test(g.leaseHard(me, q, 200, 120, 6)), 'nur auf seinem Land');
  const X = 105, Y = 62, R = 9, fair = g.leaseFair(q, g.leaseLand(q, X, Y, R)), T = Y * g.W + X; me.gold = 1e10;
  ok(!g.build(me, UT.SAM, T, 0), 'ohne Pacht baust du dort nichts'); g.exec(me.id, { k: 'lease', p: q.id, x: X, y: Y, r: R, v: fair * 0.2 }); run(g, 60); ok(me.pacAsk[0].ans === 2 && /mehr Pacht/.test(me.pacAsk[0].why), 'zu wenig: ' + me.pacAsk[0].why); ok(g.leaseMind(me, q, X, Y, R, fair * 1.6) === '', 'das Doppelte nimmt er');
  ok(!g.exec(me.id, { k: 'lease', p: q.id, x: X, y: Y, r: R, v: fair * 1.6 }), 'Anfrage mit ' + G.fmt(fair * 1.6) + ' pro Minute'); run(g, 60); ok(g.pacht.length === 1, 'er sagt ja');
  const own = g.owner[T], u = g.build(me, UT.SAM, T, 0); ok(u && u.owner === me && u.base === q.id && g.owner[T] === own, 'du baust dort, das Land bleibt seins'); ok(!g.build(me, UT.CITY, T + 5, 0) && !g.buildCheck(q, UT.SAM, T - 5, 0).ok, 'keine Stadt, und er baut dort nicht'); run(g, 1200); ok(g.pacht[0].sum > fair * 1.6 * 1.8 && me.finM.rentO < 0 && q.finM.rentI > 0, 'die Pacht läuft: ' + G.fmt(g.pacht[0].sum)); ok(u.built && u.owner === me, 'die Flugabwehr steht');
  ok(!g.exec(me.id, { k: 'leasend', id: g.pacht[0].id }) && !g.pacht.length, 'aufgeben'); run(g, G.LANG.baseLeave + 200); ok(u.owner === q || !u.active, 'dann geht sie an ihn');
}
{ // ---------- a person decides for themselves
  const { g, me, f } = start(), q = f[2]; q.type = G.PT.HUMAN; g.makeAlliance(me, q); me.gold = 1e10; ok(!g.exec(me.id, { k: 'lease', p: q.id, x: 105, y: 62, r: 9, v: 1e6 }) && q.dealAsk.length === 1, 'bei einem Menschen liegt es auf dem Tisch'); run(g, 50); ok(!g.pacht || !g.pacht.length, 'und wartet'); ok(!g.exec(q.id, { k: 'dealans', id: q.dealAsk[0].id, y: 1 }) && g.pacht.length === 1, 'er nimmt an');
}
console.log(bad ? bad + ' FEHLER' : 'alles ok'); process.exit(bad ? 1 : 0);
