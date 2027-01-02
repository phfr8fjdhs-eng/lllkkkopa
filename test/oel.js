// «Rework», Paket 6 (31.12.2026): Öl, Weltmarkt, Stellvertreterkriege (src/04q_oel.js), Preise und letzte Stufen
// (src/04p_wege.js). Aufruf: node test/oel.js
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
{ // ---------- one kind to the end, not all
  const { g, me } = start(); me.tech = {}; me.techPaid = {}; const c = (id) => g.techGold(me, id), a = c('Ljaeger5'), d = c('Lzerst5'); me.tech.Luboot4 = 1;
  ok(c('Ljaeger5') === 3 * a, 'die letzte Stufe der zweiten Art kostet dreimal so viel: ' + G.fmt(a) + ' → ' + G.fmt(c('Ljaeger5'))); me.tech.Lindu5 = 1; ok(c('Lzerst5') >= 4.9 * d, 'die dritte fünfmal'); ok(c('Ljaeger3') < a / 3 && c('Lcruise1') < 5e7, 'alles davor bleibt bezahlbar, auch Marschflugkörper: ' + G.fmt(c('Lcruise1')));
  ok(G.TECH_BY.Lzerst3.tier === 4, 'grosse Zerstörer kommen eine Stufe später');
  const u = g.lv.Q.ship(me, 5, 100, 0), h = (m) => { u.mk = m; return g.shipFull(u); }; ok(h(5) > 1.6 * h(4), 'das letzte Modell hält viel mehr aus: ' + Math.round(h(4)) + ' → ' + Math.round(h(5)));
  ok(g.duelOdds({ mk: 5, owner: me, type: UT.FIGHTER }, { mk: 4, owner: me, type: UT.FIGHTER }) > 0.68, 'der letzte Jet schlägt den davor');
}
{ // ---------- building up beats building new
  const { g, me } = start(), t = me.units.find((u) => u.type === UT.CITY); for (let i = 0; i < 7; i++) g.levelPlace(me, UT.CITY, 20 + 7 * i, 90 + (i % 2) * 20, 1); run(g, 12);
  ok(g.ecoCost(me, UT.CITY) > 1.3 * g.upCost(me, t, 0), 'eine neue Stadt kostet mehr als die nächste Stufe: ' + G.fmt(g.ecoCost(me, UT.CITY)) + ' gegen ' + G.fmt(g.upCost(me, t, 0)));
  ok(G.bigLv(20) - G.bigLv(19) > 1.3 * G.bigLv(1), 'hohe Stufen bringen mehr als tiefe');
}
{ // ---------- oil, the market, proxy wars
  const { g, me, f } = start(), r0 = g.ecoRate(me); me.oilDry = g.ticks; ok(g.ecoRate(me) < r0, 'ohne Öl weniger Einkommen'); me.oilDry = -1e9;
  const p0 = g.mkP.oel; g.mkE = { k: 'oel', f: 1.9, text: '', until: g.ticks + 2000 }; run(g, 1500); const hi = g.mkP.oel; g.mkE = null; ok(hi > 1.4 * p0, 'ein Krieg beim Öl treibt den Weltpreis: ' + pct(p0) + ' → ' + pct(hi));
  const era = g.era; g.era = () => 20; g.lv = null; g.declareWar(f[1], f[0]); for (let i = 0; i < 40 && !(g.pxw && g.pxw.length); i++) g.proxyTick(); const e = g.pxw[0];
  ok(e && [f[2].id, f[3].id].includes(e.x) && [f[2].id, f[3].id].includes(e.y) && e.x !== e.y, 'zwei grosse Länder helfen je einer Seite'); const s = f.map((p) => p.gold); g.ticks += 100; g.proxyTick(); ok(e.sum > 0 && e.sum < s[2] + s[3], 'mit Gold: ' + G.fmt(e.sum));
  g.dealWay = () => 'land'; const w = f[0]; ok(!g.exec(me.id, { k: 'send', p: w.id, g: 'gold', r: Math.min(1, 1.05 * g.helpNeed(w) / me.gold) }), 'du hilfst dem Land mit Öl'); const d = g.deals.find((x) => x.a === w.id && x.b === me.id); ok(d && d.px === 0.5, 'und bekommst sein Öl zum halben Preis'); g.era = era;
}
console.log(bad ? bad + ' FEHLER' : 'alles ok'); process.exit(bad ? 1 : 0);
