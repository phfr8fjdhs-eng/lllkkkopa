// «Rework», plan 8 step 4: what realms do to each other without marching (src/04h_handel.js, doku/welt.md): sending,
// blockade, pressure and demands, what a war costs at home, repair by a click, cut tracks, the end of a match.
//   node test/handel.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04i_invest.js', '04j_abwehr.js', '04k_vorrat.js', '04l_angriff.js', '05_ai.js', '05c_weltai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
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
  a.tank = 3; ok(!g.exec(a.id, { k: 'send', p: b.id, g: 'tank', r: 2 }) && Math.floor(b.tank) === 2 && a.tank === 1, 'Panzer schicken');
  ok(g.relation(b, a) > 20, 'wer etwas bekommt, mag dich lieber'); g.declareWar(a, b); ok(g.exec(a.id, { k: 'send', p: b.id, g: 'gold', r: 0.1 }) !== '', 'nicht an einen Feind');
}
{ // ---------- ports trade twice as far with «Rework» (29.12.2026, G.HANDEL.portMul), at every level
  const o = start(), g = o.g, on = [1, 3, 7].map((l) => g.portRange(l)); g.eco = false; const off = [1, 3, 7].map((l) => g.portRange(l)); g.eco = true;
  ok(on.every((r, i) => Math.abs(r - 2 * off[i]) < 1e-9) && on[1] > on[0], 'Häfen handeln doppelt so weit: Stufe 1, 3, 7 ' + on.map(Math.round).join(', ') + ' statt ' + off.map(Math.round).join(', '));
}
{ // ---------- blockade
  const o = start(), g = o.g, a = o.me, b = o.foe, port = b.units.find((u) => u.type === UT.PORT);
  for (const p of [a, b]) p.fl = { oel: 1e6, stahl: 1e6, elek: 1e6, uoel: 5e6, ustahl: 0, uelek: 0 };
  g.addDeal(b, a, 'oel'); run(g, 100); const d = g.deals[0], r0 = d.sum; ok(r0 > 0, 'der Vertrag liefert');
  const s = ship(o, a, 150, 60, 1); run(g, 40); ok(!g.isShut(port), 'ohne Krieg und Handelsstopp blockiert ein Schiff nichts');
  ok(!g.exec(a.id, { k: 'block', p: b.id }), 'Befehl Blockade'); let n = 0; while (!g.isShut(port) && n++ < 1500) g.tick(); ok(g.isShut(port) && b.shutK === 1, 'das Schiff fährt hin und schliesst den Hafen (' + n / 10 + ' s)');
  ok(g.buyAt(b) > 1.9 && g.buyAt(a) < 1.3, 'der Weltmarkt wird für ihn teurer'); ok(!g.dealWay(a, b), 'Verträge kommen nicht mehr durch');
  run(g, 60); const x = port.acc || 0; run(g, 60); ok((port.acc || 0) === x, 'der Hafen verdient nichts');
  g.removeUnit(s); run(g, 60); ok(!g.isShut(port) && b.shutK === 0, 'Schiff weg, Hafen offen');
  g.declareWar(a, b); ship(o, a, 150, 140, 0); ship(o, b, 146, 146, 1); g.blockTick(); ok(!g.isShut(port), 'eine stärkere Flotte des Besitzers hält ihn offen');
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
  g.structHitBy(c, b, 5); ok(c.active && c.built && c.level === 1 && c.repLv === 9, 'auch ein schwerer Treffer lässt sie stehen, Stufe 1');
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
{ const o = start(), g = o.g; for (const c of [{ k: 'send' }, { k: 'send', p: 2, g: 'x', r: 1 }, { k: 'send', p: 2, g: 'gold', r: NaN }, { k: 'send', p: 2, g: 'oel', r: -3 }, { k: 'want', p: 2, g: 'food' }, { k: 'want', p: 99 }, { k: 'block' }, { k: 'kw' }, { k: 'fix' }, { k: 'fix', t: 'x' }]) g.exec(o.me.id, c); run(g, 30); ok(o.me.gold > 0 && o.foe.gold > 0, 'unsinnige Befehle machen nichts kaputt'); }
{ const f = () => { const o = start(9); o.g.declareWar(o.me, o.foe); ship(o, o.me, 150, 140, 0); run(o.g, 400); return o.g.checksum(); }; ok(f() === f(), 'zweimal gleich'); }
console.log(bad ? bad + ' nicht gut' : 'alles gut'); process.exitCode = bad ? 1 : 0;
