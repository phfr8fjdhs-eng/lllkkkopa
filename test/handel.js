// «Rework», plan 8 step 4: what realms do to each other without marching (src/04h_handel.js, doku/welt.md): sending,
// asking for contracts, pressure and demands, what a war costs at home, repair by a click, cut tracks, the end of a match.
//   node test/handel.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, H = G.HANDEL;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const L = { n: 9004, lang: true, show: true, map: G.NEUES.find((x) => x.n === 302).map, sites: G.NEUES.find((x) => x.n === 302).sites, events: [], quest: () => null, allow: [],
  me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 5e7, build: [[UT.CITY, 110, 24, 10], [UT.CITY, 190, 24, 6], [UT.FACTORY, 72, 26, 6], [UT.PORT, 150, 43, 6]] },
  foes: [{ name: 'Süd', x: 150, y: 180, box: [0, 154, 300, 200], troops: 300000, gold: 5e7, build: [[UT.CITY, 200, 178, 10], [UT.FACTORY, 228, 174, 10], [UT.PORT, 150, 157, 6], [UT.CITY, 110, 176, 6]] }] };
G.levelDef = () => L;
function start(seed) {
  const g = new G.Game(G.levelMap(L), { seed: seed || 3, level: 9004, bots: 0, nations: false, lang: true, rework: true, eco: true, bahn: true, kampf: 'grenzland' });
  g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human, foe = g.lv.foes[0]; g.langNationTech = () => {};
  for (const p of [me, foe]) { p.war = {}; p.embargo.clear(); if (p.rel) p.rel.clear(); p.st = { oel: 1e6, stahl: 1e6, elek: 1e6 }; p.tech = {}; }
  return { g, me, foe };
}
const run = (g, n) => { for (let i = 0; i < n; i++) { g.tick(); g.fx.length = 0; g.events.length = 0; } };
const ship = (o, p, x, y, cls) => { const u = o.g.lv.Q.ship(p, x, y, cls); u.hp = o.g.shipFull(u); u.calm = 1; return u; };
{ // ---------- sending
  const o = start(), g = o.g, a = o.me, b = o.foe, g0 = b.gold, s0 = b.st.oel;
  ok(!g.exec(a.id, { k: 'send', p: b.id, g: 'gold', r: 0.1 }) && b.gold > g0 + 4e6, 'Gold schicken, auch ohne Allianz');
  ok(!g.exec(a.id, { k: 'send', p: b.id, g: 'oel', r: 0.5 }) && b.st.oel >= s0 + 4e5, 'Öl schicken');
  G.WELT.tanks = true; a.tank = 3; ok(!g.exec(a.id, { k: 'send', p: b.id, g: 'tank', r: 2 }) && Math.floor(b.tank) === 2 && a.tank === 1, 'Panzer schicken (mit dem Schalter, 30.12.2026 ohne Panzer)'); G.WELT.tanks = false; a.tank = 0; b.tank = 0;
  ok(g.relation(b, a) > 20, 'wer etwas bekommt, mag dich lieber'); g.declareWar(a, b); ok(g.exec(a.id, { k: 'send', p: b.id, g: 'gold', r: 0.1 }) !== '', 'nicht an einen Feind');
}
{ // ---------- ports trade twice as far with «Rework» (29.12.2026, G.HANDEL.portMul), at every level
  const o = start(), g = o.g, on = [1, 3, 7].map((l) => g.portRange(l)); g.eco = false; const off = [1, 3, 7].map((l) => g.portRange(l)); g.eco = true;
  ok(on.every((r, i) => Math.abs(r - H.portMul * off[i]) < 1e-6) && on[1] > on[0], 'Häfen handeln viel weiter: Stufe 1, 3, 7 ' + on.map(Math.round).join(', ') + ' statt ' + off.map(Math.round).join(', '));
}
{ // ---------- asking for a contract: a person asks, the nation answers (30.12.2026)
  const o = start(), g = o.g, a = o.me, b = o.foe; b.type = G.PT.NATION; let k = g.canTrade(a, b);
  a.fl = { oel: 0, stahl: 6e6, elek: 0, uoel: 5e6, ustahl: 1e6, uelek: 0 }; b.fl = { oel: 9e6, stahl: 0, elek: 0, uoel: 1e6, ustahl: 5e6, uelek: 0 }; b.st.oel = 5e7; a.st.stahl = 5e7;
  ok(k && !g.exec(a.id, { k: 'deal', p: b.id, g: 'oel', sell: 0 }) && a.asks.length === 1 && !a.asks[0].ans && !g.deals.length, 'Anfrage «Öl kaufen» ist unterwegs');
  ok(/überlegt/.test(g.exec(a.id, { k: 'deal', p: b.id, g: 'oel', sell: 0 })), 'nicht zweimal dieselbe');
  ok(!g.exec(a.id, { k: 'deal', p: b.id, g: 'stahl', sell: 1 }), 'Anfrage «Stahl verkaufen»'); run(g, 60);
  ok(a.asks.every((e) => e.ans === 1) && g.deals.length === 2 && g.deals.some((d) => d.a === b.id && d.good === 'oel') && g.deals.some((d) => d.a === a.id && d.good === 'stahl'), 'er sagt zu beidem ja, zwei Verträge laufen');
  const o0 = a.st.oel, s0 = b.st.stahl, g0 = b.fin.deal || 0, gold = a.gold; let sail = 0, n = 0; while (n++ < 2500 && !(a.st.oel > o0 && b.st.stahl > s0)) { a.fl.uoel = 0; g.tick(); g.fx.length = 0; if (g.units.some((u) => u.type === UT.TRADE && u.load)) sail = 1; }
  ok(a.st.oel > 0 && b.st.stahl > s0 && sail === 1, 'beides kommt an, mit dem Schiff (' + n / 10 + ' s)');
  // refused, with the reason; more money helps
  g.deals.length = 0; a.asks = []; b.fl.oel = 3e6; b.fl.uoel = 4e6; b.st.oel = 1e6; g.exec(a.id, { k: 'deal', p: b.id, g: 'oel', sell: 0 }); const q = a.asks[0]; for (let i = 0; i < 5; i++) { b.fl.oel = 3e6; b.fl.uoel = 4e6; b.st.oel = 1e6; run(g, 10); }
  ok(q.ans === 2 && /braucht es selbst/.test(q.why), 'braucht er es selbst, sagt er nein und warum: ' + q.why);
  g.exec(a.id, { k: 'deal', p: b.id, g: 'oel', sell: 0, more: 1 }); for (let i = 0; i < 5; i++) { b.fl.oel = 3e6; b.fl.uoel = 4e6; run(g, 10); } ok(g.deals.length === 1 && g.deals[0].px === 1.25, 'mit einem Viertel mehr sagt er ja');
  // a person as the partner: it lies on their table
  g.deals.length = 0; a.asks = []; b.type = G.PT.HUMAN; ok(!g.exec(a.id, { k: 'deal', p: b.id, g: 'stahl', sell: 1 }) && b.dealAsk.length === 1, 'bei einem Menschen liegt die Anfrage auf dem Tisch'); run(g, 60); ok(!a.asks[0].ans, 'und wartet');
  ok(!g.exec(b.id, { k: 'dealans', id: b.dealAsk[0].id, y: 1 }) && g.deals.length === 1 && a.asks[0].ans === 1, 'er nimmt an, der Vertrag läuft');
  g.declareWar(a, b); ok(/Krieg/.test(g.exec(a.id, { k: 'deal', p: b.id, g: 'oel' })), 'im Krieg geht es nicht, mit Grund');
}
{ // ---------- a freighter of a contract is taken: the load is the captor's
  const o = start(), g = o.g, a = o.me, b = o.foe, port = b.units.find((u) => u.type === UT.PORT); run(g, 5);
  const s = g.newUnit(UT.TRADE, b, port.water); s.path = Int32Array.from([port.water, port.water - g.W]); s.pi = 0; s.home = port.tile; s.dstPort = port; s.gold = 0; s.kind = 0; s.hits = 1; s.good = 'oel'; s.load = 3e6; s.pr = 1; g.addUnit(s);
  g.declareWar(a, b); const d = ship(o, a, 150, 140, 0); g.captureTrade(d, s); let o0 = a.st.oel, n = 0; while (s.active && n++ < 3000) { o0 = a.st.oel; g.tick(); } ok(a.st.oel > o0 + 2e6, 'das Öl an Bord landet in deinem Lager (' + n / 10 + ' s)'); ok(b.lane && b.lane[a.id] > 0 && g.pressOf(a, b)[1].some((e) => /Frachter/.test(e[0]) && e[1] > 0), 'und das macht Druck');
  ok(g.exec(a.id, { k: 'block', p: b.id }) !== '' && !g.blockade, 'Häfen blockieren gibt es nicht mehr');
}
{ // ---------- oil really comes with the ship (28.12.2026)
  const o = start(), g = o.g, a = o.me, b = o.foe; a.st.oel = 0; g.addDeal(b, a, 'oel'); let sea = 0, early = 0;
  for (let i = 0; i < 1500 && a.st.oel < 1e5; i++) { b.st.oel = 5e7; g.tick(); if (g.units.some((u) => u.active && u.type === UT.TRADE && u.good === 'oel')) sea++; else if (!sea && a.st.oel > 1e5) early = 1; }
  ok(sea > 5 && !early && a.st.oel >= 1e5, 'Öl fährt mit dem Schiff und liegt erst nach der Ankunft im Lager (' + sea / 10 + ' s unterwegs)');
  a.st.oel = 0; for (let i = 0; i < 600 && !g.units.some((u) => u.active && u.good === 'oel'); i++) { b.st.oel = 5e7; g.tick(); } const u = g.units.find((v) => v.active && v.good === 'oel'); g.deals.length = 0; a.autoB = 0; for (const v of g.units.slice()) if (v.good === 'oel') g.removeUnit(v); a.st.oel = 0; for (let i = 0; i < 100; i++) g.tick(); ok(u && a.st.oel < 1e5, 'ist das Schiff weg, ist auch das Öl weg');
}
{ // ---------- the world market delivers by ship, and it can be taken (1.1.2027, src/04u_liefern.js)
  const o = start(), g = o.g, a = o.me, b = o.foe; a.st = { oel: 0, stahl: 0, elek: 0 }; a.gold = 1e9; const g0 = a.gold;
  ok(g.exec(a.id, { k: 'mkt', g: 'oel', r: 0.3 }) === '' && a.st.oel < 1 && a.gold < g0, 'bestellt und bezahlt, noch nichts da'); let u = null, n = 0;
  while (n++ < 400 && !u) { g.tick(); u = g.sent(a).find((v) => v.ord) || null; } ok(u && u.owner === b, 'ein Frachter von ' + (u ? u.owner.name : '-') + ' fährt los nach ' + n / 10 + ' s'); const load = u.load;
  n = 0; while (u.active && n++ < 3000) { a.st.oel = 0; g.tick(); } ok(a.st.oel > load * 0.9, 'angekommen nach ' + n / 10 + ' s: ' + G.fmt(a.st.oel));
  // the same for the enemy: with warships about his oil comes by sea too, taken it is gone and the market is shut for a while
  const c = start(), h = c.g, p = c.me, q = c.foe; q.type = G.PT.NATION; h.declareWar(p, q); const d = ship(c, p, 150, 100, 0); q.st = { oel: 9e6, stahl: 0, elek: 0 }; q.gold = 1e9;
  ok(h.watched(q), 'ein Gegner mit Schiffen lauert'); h.orderGood(q, 'oel', 8e6); ok(h.coming(q, 'oel') === 8e6, 'der Gegner hat bestellt');
  const t = h.newUnit(UT.TRADE, q, d.tile); t.path = Int32Array.from([d.tile, d.tile]); t.pi = 0; t.home = d.tile; t.dstPort = q.units.find((v) => v.type === UT.PORT); t.gold = 0; t.kind = 0; t.hits = 1; t.good = 'oel'; t.load = 5e6; t.ord = 1; t.tid = q.id; h.addUnit(t);
  h.captureTrade(d, t); ok(q.cutT > h.ticks && !h.autoBuys(q), 'gekapert: der Gegner bekommt eine Weile nichts vom Weltmarkt'); run(h, G.LIEFER.cut + 20); ok(h.autoBuys(q) || q.cutT > h.ticks, 'danach wieder');
}
{ // ---------- the sea lanes: destroyers lie in wait where his merchants pass
  const o = start(), g = o.g, a = o.me, b = o.foe, port = b.units.find((u) => u.type === UT.PORT);
  const boat = () => { const s = g.newUnit(UT.TRADE, b, port.water), W = g.W, x = port.water % W, y = (port.water / W) | 0, l = []; for (let i = 0; i <= 90; i++) { const t = (y - i) * W + Math.min(g.W - 4, x + Math.min(i, 12)); if (g.map.land[t]) break; l.push(t); } s.path = Int32Array.from(l); s.pi = 0; s.home = port.tile; s.dstPort = port; s.captured = false; s.gold = 4e6; s.kind = 0; s.hits = 1; g.addUnit(s); return s; };
  ok(/Krieg/.test(g.exec(a.id, { k: 'hunt', p: b.id })), 'Frachter kapern geht nur im Krieg'); g.declareWar(a, b);
  ok(g.exec(a.id, { k: 'hunt', p: b.id }) !== '', 'ohne Schiff geht es nicht'); const d = ship(o, a, 160, 60, 0); boat();
  ok(!g.exec(a.id, { k: 'hunt', p: b.id }), 'Befehl «Seewege sperren»'); let got = 0, n = 0; const e0 = a.fin.sea || 0;
  while (n++ < 2500 && !got) { if (n % 300 === 0) boat(); g.tick(); g.fx.length = 0; if ((a.fin.sea || 0) > e0 + 1e6) got = 1; }
  ok(got === 1 && d.active, 'der Zerstörer kapert einen Frachter und bringt die Ladung heim (' + n / 10 + ' s)');
}
{ // ---------- pressure
  const o = start(), g = o.g, a = o.me, b = o.foe; b.fl = { oel: 1e6, stahl: 0, elek: 0, uoel: 0, ustahl: 0, uelek: 0 };
  g.declareWar(a, b); ok(/lehnt ab/.test(g.exec(a.id, { k: 'want', p: b.id, g: 'oel' })), 'ohne Druck lehnt er ab');
  ok(g.exec(a.id, { k: 'want', p: b.id, g: 'oel' }) !== '', 'und überlegt eine Weile'); let hits = 0; const t = b.units.filter((u) => u.type <= UT.CITY || u.type === UT.FACTORY || u.type === UT.PORT);
  while (g.pressOf(a, b)[0] < H.press.trade && hits < 60) { g.structHitBy(t[hits++ % t.length], a, 0.25); } console.log('       Treffer bis er wieder verkauft:', hits, JSON.stringify(g.pressOf(a, b)));
  ok(hits >= 2 && hits < 25, 'einige Bombentreffer reichen'); a.asked = {}; ok(!g.exec(a.id, { k: 'want', p: b.id, g: 'oel' }) && g.deals.length === 1 && !g.deals[0].free && !g.atWar(a, b), 'dann liefert er wieder, und es ist Frieden');
  g.declareWar(a, b); g.deals.length = 0; a.asked = {}; b.will = 20; b.hurt = { [a.id]: 0.3 }; ok(!g.exec(a.id, { k: 'want', p: b.id, g: 'gold', free: 1 }), 'stark geschlagen zahlt er umsonst'); const g0 = a.fin.deal || 0; run(g, 50); ok(g.deals[0].free && g.deals[0].sum > 0 && !Number.isNaN(a.gold) && g0 >= 0, 'das Gold kommt an'); run(g, 6100); ok(!g.deals.length, 'nach zehn Minuten ist es vorbei');
}
{ // ---------- repair, planes, tracks
  const o = start(), g = o.g, a = o.me, b = o.foe, c = a.units.find((u) => u.type === UT.CITY && u.level === 10); a.gold = 5e8;
  const tr0 = a.troops, gd0 = a.gold; g.structHitBy(c, b, 0.4); ok(c.level < 10 && !c.repWait && a.troops < tr0, 'eine getroffene Stadt verliert Stufen und Menschen (' + G.fmtTroops(tr0 - a.troops) + ' Tote) und repariert sich von selbst');
  run(g, 3000); ok(c.level === 10 && !c.repLv, 'danach ist sie wieder ganz, für Gold');
  g.structHitBy(c, b, 0.9); ok(c.active && c.built && c.level === 1 && c.repLv === 9, 'was übrig bleibt, steht: Stufe 1');
  { const v = g.levelPlace(a, UT.CITY, 60, 30, 3), n0 = a.cityLv, t0 = a.troops; g.structHitBy(v, b, 1); ok(!v.active && a.cityLv === n0 - 3 && a.troops < t0, 'ohne Stufen ist eine Stadt weg, mit Toten'); }
  run(g, 4000); g.exec(a.id, { k: 'fix', t: -1, auto: 0 }); g.structHitBy(c, b, 0.4); const l = c.level; run(g, 900); ok(l < 10 && c.level === l && c.repWait, 'von selbst aus: eine getroffene Stadt wartet');
  const p0 = c.repC; ok(!g.exec(a.id, { k: 'fix', t: c.tile }), 'Klick: reparieren für ' + G.fmt(p0)); run(g, 3000); ok(c.level === 10 && !c.repLv, 'danach ist sie wieder ganz');
  g.exec(a.id, { k: 'fix', t: -1, auto: 1 });
  const f = g.levelPlace(a, UT.SILO, 170, 30, 4); f.cls = 1; g.hangar(f)[UT.FIGHTER] = 8; g.structHitBy(f, b, 0.5); ok(g.airCount(f) === g.airSlots(f), 'Flugzeuge gehen mit dem Flugplatz unter');
  run(g, 60); const e = g.rails.find((x) => x.a.owner === a); ok(!!e, 'es gibt Gleise'); if (e) { const m = e.path[e.path.length >> 1]; g.cutRails(m % g.W, (m / g.W) | 0, 3); ok(!g.railOpen(a, e), 'eine Bombe unterbricht sie'); run(g, H.cut + 5); ok(g.railOpen(a, e), 'nach einer Minute fahren sie wieder'); g.techDone(a, 'Lrepar1'); g.techDone(a, 'Lrepar2'); g.cutRails(m % g.W, (m / g.W) | 0, 3); ok(e.cutUntil - g.ticks < 250, 'mit Schnellgleisen schneller'); }
}
{ // ---------- at home
  const o = start(), g = o.g, a = o.me, b = o.foe, r0 = g.goldRate(a); g.tire(a, g.maxTroops(a) * 0.6); const r1 = g.goldRate(a); ok(r1 < r0 * 0.9, 'viele Tote: die Städte zahlen weniger (' + Math.round(100 * r1 / r0) + ' %)');
  run(g, 4000); ok(a.tireN < 1, 'das vergeht'); const k0 = g.ecoBase(a, UT.CRUISE), w0 = g.ecoWarCost(1e5, b, a); ok(!g.exec(a.id, { k: 'kw', on: 1 }), 'Kriegswirtschaft an');
  ok(g.ecoBase(a, UT.CRUISE) < k0 && g.ecoWarCost(1e5, b, a) < w0 && g.goldRate(a) < r0, 'Waffen und Angriffe billiger, weniger Einnahmen'); { const g0 = a.gold; a.income = 1000; a.gold = 5e4; ok(g.exec(a.id, { k: 'kw', on: 0 }) !== '', 'Umstellen kostet Gold statt Wartezeit'); a.gold = g0; ok(g.exec(a.id, { k: 'kw', on: 0 }) === '' && a.gold < g0, 'mit Gold geht es sofort'); }
  g.lv = null; const e0 = g.eraN; g.eraN = 0; const w = g.winAt(); g.playStart = g.ticks - 60000; ok(w === H.win[0] && g.winAt() === w, 'keine Uhr: ' + Math.round(100 * w) + ' % des Landes reichen zum Sieg, egal wie lange es dauert'); 
  const T0 = g.ticks; g.endAt = T0; ok(g.winAt() === H.win[0], 'die Schlussphase beginnt dort'); g.ticks = T0 + H.winLast / 2; const mid = g.winAt(); g.ticks = T0 + 2 * H.winLast; ok(mid < H.win[0] && mid > H.win[1] && Math.abs(g.winAt() - H.win[1]) < 1e-9, 'und sinkt langsam bis ' + Math.round(100 * H.win[1]) + ' %, nicht tiefer');
  g.ticks = T0; g.endAt = undefined; g.eraN = 100; for (let k = 0; k < 100; k++) g.tick(); ok(g.endAt > T0, 'sie beginnt von selbst, wenn die Wirtschaft der Welt gross ist'); g.ticks = T0; g.endAt = undefined; g.eraN = e0;
}
{ // ---------- sanctions
  const o = start(), g = o.g, a = o.me, b = o.foe; run(g, 100); const buy = g.buyAt(b), sell = g.sellAt(b);
  ok(!g.exec(a.id, { k: 'sank', p: b.id }) && !g.canTrade(a, b), 'Sanktionen ausrufen stoppt den Handel'); ok(b.sanK > 0.9, 'die ganze übrige Wirtschaft macht mit: ' + b.sanK);
  ok(g.buyAt(b) > buy * 1.4 && g.sellAt(b) < sell * 0.8, 'er kauft teurer und verkauft billiger'); ok(g.pressOf(a, b)[1].some((e) => /Sanktionen/.test(e[0]) && e[1] > 30), 'und das macht Druck');
  ok(g.exec(a.id, { k: 'sank', p: b.id }) !== '', 'nicht gleich nochmals'); a.sankAt = 0; g.exec(a.id, { k: 'emb', p: b.id, on: 0 }); g.sankTick(); ok(b.sanK === 0 && g.buyAt(b) === buy, 'danach ist alles wie vorher');
}
{ const o = start(), g = o.g; for (const c of [{ k: 'send' }, { k: 'send', p: 2, g: 'x', r: 1 }, { k: 'send', p: 2, g: 'gold', r: NaN }, { k: 'send', p: 2, g: 'oel', r: -3 }, { k: 'want', p: 2, g: 'food' }, { k: 'want', p: 99 }, { k: 'block' }, { k: 'deal' }, { k: 'deal', p: 2, g: 'x' }, { k: 'mkt', g: 'elek', r: 1e9 }, { k: 'kw' }, { k: 'fix' }, { k: 'fix', t: 'x' }]) g.exec(o.me.id, c); run(g, 30); ok(o.me.gold > 0 && o.foe.gold > 0, 'unsinnige Befehle machen nichts kaputt'); }
{ const f = () => { const o = start(9); o.g.declareWar(o.me, o.foe); ship(o, o.me, 150, 140, 0); run(o.g, 400); return o.g.checksum(); }; ok(f() === f(), 'zweimal gleich'); }
console.log(bad ? bad + ' nicht gut' : 'alles gut'); process.exitCode = bad ? 1 : 0;
