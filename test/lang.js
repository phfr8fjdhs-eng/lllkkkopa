// Mode «Langes Spiel» (doku/langes-spiel.md): checks the rules of the mode against the classic game.
//   node test/lang.js
const path = require('path');
const src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(src, f));
const G = globalThis.G;
const seed = 4242, map = G.buildMap(480, 300, G.randomClassMap(480, 300, seed), seed, { id: 'zufall', name: 'Test', nations: [] });
const make = (lang) => { const g = new G.Game(map, { seed: 99, bots: 0, difficulty: 1, me: 0, lang: lang }); g.setup([{ name: 'A' }]); return g; };
const a = make(false), b = make(true);
let bad = 0;
const near = (x, y) => Math.abs(x - y) < 1e-9;
const check = (name, ok, line) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (line ? ': ' + line : '')); if (!ok) bad++; };
const W = G.LANG.world, A = G.LANG.air;
check('Schiffe', near(b.pace, a.pace * W), a.pace.toFixed(3) + ' -> ' + b.pace.toFixed(3) + ' Felder pro Tick');
check('Züge und Granaten wie bisher', near(b.pace0, a.pace), b.pace0.toFixed(3));
check('Bomben', near(b.R.nukeSpeed, a.R.nukeSpeed * A), a.R.nukeSpeed.toFixed(2) + ' -> ' + b.R.nukeSpeed.toFixed(2));
check('Abwehrrakete', near(b.sammSpeed(), a.sammSpeed() * A), a.sammSpeed().toFixed(2) + ' -> ' + b.sammSpeed().toFixed(2));
for (const L of [1, 10]) {
  const ra = a.samRange({ level: L }), rb = b.samRange({ level: L });
  const big = (150 - 360 / (L + 5)) / (150 - 480 / (L + 5));   // 29.11.2026: the mode reaches further at the start
  check('Flugabwehr Stufe ' + L, Math.abs(rb - ra * W * big) <= 1.5, ra + ' -> ' + rb + ' Felder');
}
check('Bündnis dauert 8 Minuten (klassisch 5)', b.allyTicks() === 4800 && a.allyTicks() === 3000 && G.LANG.allyRadar < G.LANG.allyTicks && G.LANG.allySight < G.LANG.allyRadar);
check('Kriegsschiff Patrouille', Math.abs(b.R.warPatrol - a.R.warPatrol * W) <= 1, a.R.warPatrol + ' -> ' + b.R.warPatrol);
check('Bodenkampf im Tempo gleich', a.attackPace === b.attackPace);
// Plan 3, step 1 (15.12.2026): against a realm slower, free land as fast; a large realm loses at most
// capShare per second to one attack
const big = { tiles: 20000 }, small = { tiles: 2000 };
check('Angriff auf ein Reich langsamer', near(b.paceOf(big), a.paceOf(big) * G.LANG.attackPace) && near(a.paceOf(big), a.attackPace), a.paceOf(big).toFixed(3) + ' -> ' + b.paceOf(big).toFixed(3));
check('neutrales Land gleich schnell', b.paceOf(null) === a.paceOf(null));
check('Obergrenze pro Sekunde ab ' + G.LANG.capFrom + ' Feldern', near(b.capOf(big) * 10, 20000 * G.LANG.capShare) && b.capOf(small) === Infinity && a.capOf(big) === Infinity, b.capOf(big) * 10 + ' Felder pro Sekunde');
// Plan 4, step 1 (16.12.2026): war costs gold, half on a bot, free land nothing; without the gold the
// attack shrinks; the counter of the current war starts over after a pause, the total stays
{
  const PT = G.PT, L = G.LANG, nat = { type: PT.NATION }, bot = { type: PT.BOT };
  check('Krieg kostet Gold pro Truppe', near(G.warCost(1e6, nat), L.warGold * 1000) && near(G.warCost(1e6, bot), L.warGold * 1000 * L.warBot) && G.warCost(1e6, null) === 0, G.fmt(G.warCost(1e6, nat)) + ' Gold/s für 1M Truppen (angezeigt 100K)');
  const p = { type: PT.NATION, gold: 1e6, tiles: 0 }, at = { troops: 1e6 }, T0 = b.ticks;
  { const T1 = b.ticks, was = G.warCost(1e6, nat); b.ticks = T1 + 60000; check('Krieg kostet spät gleich viel wie früh', G.warCost(1e6, nat, b, p) === was && L.warGold === 30, G.fmt(was)); b.ticks = T1; }
  for (let i = 0; i < 10; i++) b.warPay(at, p, nat);
  check('eine Sekunde Krieg', near(p.gold, 1e6 - L.warGold * 1000) && near(p.warNow, L.warGold * 1000) && near(p.warSum, p.warNow) && at.troops === 1e6, G.fmt(1e6 - p.gold) + ' Gold');
  p.warLast = T0 - L.warReset - 1; b.warPay(at, p, nat);
  check('nach einer Pause beginnt der Zähler neu, gesamt bleibt', near(p.warNow, L.warGold * 100) && near(p.warSum, L.warGold * 1100));
  p.gold = 0; b.warPay(at, p, nat);
  check('ohne Gold schrumpft der Angriff', near(at.troops, 1e6 * (1 - L.warStarve / 10)) && p.gold === 0 && p.warDry === b.ticks, Math.round(at.troops) + ' Truppen');
  { const q = (n) => ({ type: PT.NATION, tiles: n, cityLv: 0, cnt: new Array(64).fill(0) });
    check('Land bringt kein Gold (seit 16.12.2026 wieder)', b.goldRate(q(100)) === b.goldRate(q(100000)) && b.goldRate(q(100)) === 100 * G.LANG.gold && a.goldRate(q(100)) === 100); }
}
check('Verteidigungsposten grösser', b.R.defense === Math.round(a.R.defense * G.LANG.postR), a.R.defense + ' -> ' + b.R.defense);
check('Posten schwächer als klassisch (29.11.2026)', b.postMag(1) < a.postMag(1) && b.postSpd(1) < a.postSpd(1) && b.postMag(10) <= G.LANG.defCap[0] * 2, 'Verluste x' + a.postMag(1) + ' -> x' + b.postMag(1) + ', Zeit x' + a.postSpd(1) + ' -> x' + b.postSpd(1));
// digging in: a cell 2 minutes quiet is fully dug in, a lost tile takes a little of it
const c = { dig0: b.ticks - G.LANG.digTicks };
check('Eingraben nach 2 Minuten voll', b.digOf(c) === 1);
b.digLose(c);
check('ein verlorenes Feld nimmt etwas', Math.abs(b.digOf(c) - (1 - G.LANG.digDrop)) < 1e-9, b.digOf(c).toFixed(3));
check('klassisch kein Eingraben', !a.lang && a.postMag(1) === 5);
// two air defences: shots per salvo and reload of the missile defence by level
const shots = [1, 4, 8, 10].map((L) => b.samShotsOf({ cls: 1, level: L }));
check('Raketenabwehr: Schüsse 1, 2, 3, 3', shots.join(',') === '1,2,3,3', shots.join(', '));
check('kleine Flugabwehr: 2 Schüsse pro Stufe', b.samShotsOf({ cls: 0, level: 3 }) === 6);
const wise = { tech: { abm3: 1, abm4: 1, abm5: 1 } };
check('Raketenabwehr nur gegen Atomwaffen (mit Forschung)', b.samCan({ cls: 1, owner: wise }, G.UT.ATOM) && b.samCan({ cls: 1, owner: wise }, G.UT.WARHEAD) && !b.samCan({ cls: 1, owner: wise }, G.UT.CRUISE) && !b.samCan({ cls: 1, owner: {} }, G.UT.ATOM));
check('Flugzeuge: Bomber vorerst nie, Aufklärer ab Raketenabwehr Stufe 3', !b.samCan({ cls: 0, level: 10 }, G.UT.BOMBER) && !b.samCan({ cls: 1, level: 10 }, G.UT.BOMBER) && !b.samCan({ cls: 1, level: 2 }, G.UT.RECON) && b.samCan({ cls: 1, level: 3 }, G.UT.RECON) && b.samCan({ cls: 0 }, G.UT.SRBM));
check('Gestrichen: Streubombe, Bunkerbrecher, Thermobar, Tarnbomber, Minen, Abwehr- und Radarschiff', [G.UT.CLUSTER, G.UT.BUNKER, G.UT.THERMO, G.UT.STEALTH, G.UT.MINE].every((t) => G.langCut(t)) && G.langCut(G.UT.WARSHIP, 4) && G.langCut(G.UT.WARSHIP, 5) && !G.langCut(G.UT.WARSHIP, 2) && !G.TECH.some((t) => G.LANG_CUT_TECH.has(t.id) || t.needs.some((n) => !G.TECH_BY[n])));
check('Tarnbomber: Raketenabwehr ab Stufe 5 mit Forschung', !b.samCan({ cls: 0, level: 9, owner: { tech: { abw5: 1 } } }, G.UT.STEALTH) && !b.samCan({ cls: 1, level: 4, owner: { tech: { abw5: 1 } } }, G.UT.STEALTH) && b.samCan({ cls: 1, level: 5, owner: { tech: { abw5: 1 } } }, G.UT.STEALTH) && !b.samCan({ cls: 1, level: 5, owner: { tech: {} } }, G.UT.STEALTH));
check('kleine nur gegen Marschflugkörper', b.samCan({ cls: 0 }, G.UT.CRUISE) && !b.samCan({ cls: 0 }, G.UT.ATOM));
// Paket 2: nuclear weapons late and dear, reach from the silo
const pb = b.players[1];
check('ohne Forschung kein Marschflugkörper', b.weaponWhy(pb, G.UT.CRUISE) !== '', b.weaponWhy(pb, G.UT.CRUISE));
pb.tech = {}; for (const t of G.TECH) pb.tech[t.id] = 1;
check('Atombombe erst ab Minute 30', b.weaponWhy(pb, G.UT.ATOM) !== '' && b.weaponWhy(pb, G.UT.CRUISE) === '', b.weaponWhy(pb, G.UT.ATOM));
check('Atombombe teurer', b.cost(pb, G.UT.ATOM) === a.cost(a.players[1], G.UT.ATOM) * G.LANG.nukeCost[G.UT.ATOM], G.fmt(a.cost(a.players[1], G.UT.ATOM)) + ' -> ' + G.fmt(b.cost(pb, G.UT.ATOM)));
const rs = [G.UT.SRBM, G.UT.CRUISE, G.UT.ATOM, G.UT.HYDRO, G.UT.MIRV].map((t) => b.weaponReach(t));
check('Reichweiten steigen', rs[0] < rs[1] && rs[1] < rs[2] && rs[2] < rs[3] && rs[4] === Infinity, rs.slice(0, 4).map((r) => Math.round(r)).join(' / ') + ' Felder, MIRV ganze Welt');
check('kleine Flugabwehr gegen die neuen Waffen', b.samCan({ cls: 0 }, G.UT.SRBM) && b.samCan({ cls: 0 }, G.UT.CLUSTER) && !b.samCan({ cls: 1 }, G.UT.SRBM));
// Paket 6: the navy
{
  const UT = G.UT, foe = { id: 77, tech: {} }, me = { id: 78, tech: { sonar: 1 }, units: [] };
  const sub = { cls: 2, owner: foe, x: 100, y: 100, shown: 0 };
  b.friendly = (() => { const f = b.friendly; return function (p, q) { return p.allies ? f.call(this, p, q) : false; }; })();
  check('U-Boot unsichtbar ohne Sonar', !b.subSeen(sub, { id: 79, tech: {}, units: [] }));
  me.units.push({ type: UT.WARSHIP, cls: 0, x: 105, y: 100 });
  check('Zerstörer mit Sonar findet es', b.subSeen(sub, me));
  sub.shown = b.ticks + 10;
  check('wer feuert, zeigt sich', b.subSeen(sub, { id: 79, tech: {}, units: [] }));
  check('Flugzeugträger doppelt so stark', b.shipFull({ cls: 3, owner: me }) === G.SHIP_CLASS[3].hp * G.LANG.shipHp * 2);
  { const rich = b.players[1], g0 = rich.gold, w0 = rich.tech.werft; rich.gold = 1e12; delete rich.tech.werft;   // without Werften
    const pr = (cls) => b.buildCheck(rich, G.UT.WARSHIP, 0, cls).cost, base = a.buildCheck(a.players[1], G.UT.WARSHIP, 0, 0).cost;
    check('Schiffe teurer: U-Boot und Träger doppelt, Zerstörer 1.3', pr(2) === Math.round(Math.round(base * 2) * 2) && pr(3) === Math.round(Math.round(base * 5) * 2) && pr(0) === Math.round(base * 1.3), G.fmt(pr(0)) + ' / ' + G.fmt(pr(2)) + ' / ' + G.fmt(pr(3)));
    rich.gold = g0; rich.tech.werft = w0; }
  check('Kriegsschiffe schwerer', b.shipFull({ cls: 1, owner: me }) === G.SHIP_CLASS[1].hp * G.LANG.shipHp);
  check('U-Boot: Sonar der U-Boote nur mit U-Boot-Sonar', !b.sonarNear({ tech: { ub1: 1 }, units: [{ type: UT.WARSHIP, cls: 2, x: 100, y: 100 }] }, 101, 100, 10) && b.sonarNear({ tech: { ubsonar: 1 }, units: [{ type: UT.WARSHIP, cls: 2, x: 100, y: 100 }] }, 101, 100, 10));
  check('U-Boot feuert erst mit Forschung', !b.subCan({ tech: {} }, UT.CRUISE) && b.subCan({ tech: { ub3: 1 } }, UT.CRUISE) && !b.subCan({ tech: { ub3: 1 } }, UT.ATOM) && b.subCan({ tech: { ub3: 1, hydro: 1 } }, UT.HYDRO));
  check('Seemine nur mit Hafen in der Nähe', b.mineWhy(pb, 0, {}) !== '', b.mineWhy(pb, 0, {}));
}
// Paket 7: arms industry
{
  const UT = G.UT, silo = { x: 0, y: 0 };
  check('ohne Fabrik doppelt so lange', b.armFactory({ units: [] }, silo).k === G.LANG.armNoFab);
  const two = b.armFactory({ units: [{ type: UT.FACTORY, built: true, level: 3, x: 5, y: 0 }, { type: UT.FACTORY, built: true, level: 2, x: 50, y: 0 }] }, silo);
  check('mehr Fabrikstufen schneller', two.f.x === 5 && Math.abs(two.k - 1 / (1 + G.LANG.armFab * 4)) < 1e-9, 'Zeit x' + two.k.toFixed(2));
}
// on the Earth (a side scale S of 1): a ship over the Atlantic (about 80 tiles a minute today)
console.log('Erde: Schiff ' + (1 * W) + ' Felder pro Tick, Atombombe ' + (6 * A).toFixed(1) + ' (heute 1 und 6)');
// war (27.11.2026): who attacks is at war, both ways; only then do ships and mines go for each other
{
  const g = new G.Game(map, { seed: 99, bots: 0, difficulty: 1, me: 0, lang: true }); g.setup([{ name: 'A' }, { name: 'B' }]);
  let n = 0; for (let t = 0; t < map.N && n < 2; t += 53) if (g.canSpawnAt(t) && !map.shore[t]) { g.exec(++n, { k: 'spawn', t: t }); t += 20000; }
  while (g.phase !== 'play' || g.ticks < g.immuneUntil) g.tick();
  const A = g.players[1], B = g.players[2], bot = { type: G.PT.BOT, id: 99, allies: new Map() };
  check('Krieg: anfangs keiner', !g.atWar(A, B) && !g.hostile(A, B) && g.hostile(A, bot));
  check('Krieg: klassisch greift jeder an', a.hostile(a.players[1], { type: G.PT.HUMAN, id: 5, allies: new Map() }));
  g.declareWar(A, B);
  check('Krieg: beide Seiten', g.atWar(A, B) && g.atWar(B, A) && g.hostile(B, A));
  g.exec(B.id, { k: 'peace', p: A.id });
  check('Krieg: Angebot steht', g.atWar(A, B) && B.peace[A.id] > g.ticks && g.events.some((e) => e.k === 'peaceReq' && e.from === B.id) === (g.human === A));
  g.exec(A.id, { k: 'peace', p: B.id });
  check('Frieden: angenommen', !g.atWar(A, B) && !g.hostile(A, B));
  g.declareWar(B, A); g.makeAlliance(A, B);
  check('Verbündete nie im Krieg', !g.atWar(A, B) && !g.hostile(A, B));
  A.allies.delete(B.id); B.allies.delete(A.id);
  B.type = G.PT.NATION; g.declareWar(A, B);
  g.exec(A.id, { k: 'peace', p: B.id });
  check('Nation: erst nach einer Weile', g.atWar(A, B));
  g.ticks += G.LANG.peaceWait;
  g.exec(A.id, { k: 'peace', p: B.id });
  check('Nation: dann Frieden und Ruhe', !g.atWar(A, B) && g.truce(B, A));
  B.type = G.PT.HUMAN; g.ticks -= G.LANG.peaceWait;
  g.exec(A.id, { k: 'spy', p: B.id });
  check('Spion ist kein Krieg', !g.atWar(A, B));
}
// Paket 9 (28.11.2026): occupied land, war weariness, limit, research money
{
  const g = new G.Game(map, { seed: 99, bots: 0, difficulty: 1, me: 0, lang: true }); g.setup([{ name: 'A' }, { name: 'B' }]);
  let n = 0; for (let t = 0; t < map.N && n < 2; t += 53) if (g.canSpawnAt(t) && !map.shore[t]) { g.exec(++n, { k: 'spawn', t: t }); t += 20000; }
  while (g.phase !== 'play') g.tick();
  const A = g.players[1], B = g.players[2], L = G.LANG;
  const bt = []; for (let t = 0; t < map.N && bt.length < 200; t++) if (g.owner[t] === B.id) bt.push(t);
  const max0 = g.maxTroops(A);
  for (const t of bt) g.conquer(A, t);
  check('Besetzt: 200 Felder gezählt', A.occ === bt.length && !B.occ, 'occ ' + A.occ);
  g.langOcc();
  const occN = A.occ, maxO = g.maxTroops(A); A.occ = 0; const maxF = g.maxTroops(A); A.occ = occN;
  check('Besetzt: zählt nur zur Hälfte ins Limit', maxO - max0 < (G.LANG.occShare + 0.1) * (maxF - max0), G.fmt(max0) + ' -> besetzt ' + G.fmt(maxO) + ', eingegliedert ' + G.fmt(maxF));
  check('Kriegsmüdigkeit', A.weary > 0 && A.weary <= L.wearyMax, A.weary.toFixed(3));
  const a0 = A.tiles;
  g.conquer(B, bt[0]);   // with cells (plan 5, opts.zellen) the whole cell of bt[0] goes back
  check('Zurückerobert: nicht mehr besetzt', A.occ === bt.length - (a0 - A.tiles) && !B.occ, 'A ' + A.occ + ', B ' + B.occ);
  g.ticks += L.occTicks; g.langOcc();
  check('Nach 5 Minuten eingegliedert', A.occ === 0 && A.weary === 0);
  const m1 = g.maxTroops(A); A.tech = { blitz: 1, auf1: 1 }; g.langOcc();
  check('Forschung erhöht das Limit', Math.abs(g.maxTroops(A) / m1 - 1.02) < 1e-9);
  A.gold = 1e6; g.ticks = g.playStart + 27000;
  check('Totaler Krieg: ohne Uni nicht', g.research(A, 'total', -1) === 'Keine Uni');
  A.tech.total = 1;   // research points, no gold (28.11.2026)
  check('Totaler Krieg: kostet Punkte, kein Gold', !G.TECH.find(function (t) { return t.id === 'total'; }).gold && g.techCost('total') === Math.round(G.LANG.tierCost[4] * 1.5) && A.gold === 1e6);
  const bt2 = []; for (let t = 0; t < map.N && bt2.length < 20; t++) if (g.owner[t] === B.id) bt2.push(t);
  for (const t of bt2) g.conquer(A, t);
  check('Totaler Krieg: nichts besetzt', !A.occ, bt2.length + ' Felder erobert');
  check('Spätes Spiel: keine Bremse mehr', g.langLate() === 1 && g.digOf({ dig0: 0 }) === 1 - G.LANG.lateDig);
  check('Forschungsgeld', g.exec(A.id, { k: 'fund', v: 9 }) === undefined || A.fund === 4, 'Stufe ' + A.fund);
}
check('Überzahl zählt: Tempo und Verluste fallen bis zur 2.5-fachen Übermacht', b.tileTime(16.5, 0.4, 1, 1, 10) < b.tileTime(16.5, 0.82, 1, 1, 10) && a.tileTime(16.5, 0.4, 1, 1, 10) === a.tileTime(16.5, 0.82, 1, 1, 10) && b.tileLoss(80, 0.45, 20, 1, 1, false, 1) < b.tileLoss(80, 0.6, 20, 1, 1, false, 1));
// 29.11.2026: radar levels have their own price; fewer, richer merchants; factories pay
{
  const UT = G.UT, g = new G.Game(map, { seed: 99, bots: 0, difficulty: 1, me: 0, lang: true }); g.setup([{ name: 'A' }]);
  const A = g.players[1];
  A.cnt[UT.SAM] = 12;
  const radar = { type: UT.SAM, cls: 2, level: 1, owner: A }, flak = { type: UT.SAM, cls: 0, level: 1, owner: A };
  check('Radar-Ausbau: fester Preis, nicht die Leiter der Flugabwehr', g.upCost(A, radar) === G.LANG.radarUp && g.upCost(A, flak) === g.cost(A, UT.SAM));
  const r1 = g.radarRange(radar), r5 = g.radarRange({ type: UT.SAM, cls: 2, level: 5, owner: A });
  check('Radar: jede Stufe gleich viel weiter', r5 - r1 === Math.round(4 * G.LANG.radarUpR * g.S), r1 + ' -> ' + r5 + ' Felder (Stufe 5)');
  check('Handel: weniger Schiffe', g.tradeMax() === G.LANG.tradeMax && b.tradeMax() === G.LANG.tradeMax && a.tradeMax() === G.TRADE_MAX);
  A.cnt[UT.FACTORY] = 3; const g3 = g.goldRate(A); A.cnt[UT.FACTORY] = 0;
  check('Fabriken bringen Gold', g3 - g.goldRate(A) === 3 * G.LANG.fabGold);
  check('Sieg ab 30 % der Welt', G.LANG.winShare === 0.3);
}
// 29.11.2026: up to four steps at once, the points shared, every step its own length, a tree
{
  const UT = G.UT, g = new G.Game(map, { seed: 77, bots: 0, difficulty: 1, me: 0, lang: true }); g.setup([{ name: 'A' }]);
  let n = 0; for (let t = 0; t < map.N && n < 1; t += 53) if (g.canSpawnAt(t) && !map.shore[t]) { g.exec(++n, { k: 'spawn', t: t }); }
  while (g.phase !== 'play') g.tick();
  const A = g.players[1];
  const c = g.newUnit(UT.CITY, A, A.units.length ? A.units[0].tile : g.owner.indexOf(A.id)); c.level = 8; c.built = true; g.addUnit(c); c.uni = 1;
  A.gold = 1e9; A.tech = {};
  const ids = ['blitz', 'auf1', 'abw1', 'rak1'];
  // 16.12.2026: one university, one step
  const r1 = g.research(A, ids[0], -1), r2 = g.research(A, ids[1], -1);
  check('Forschung: eine Uni forscht an einer Sache', r1 === '' && r2 !== '' && A.lab.length === 1, r2);
  check('Forschung: gleiche Sache nicht doppelt', g.research(A, ids[0], -1) === 'Wird schon erforscht');
  // two more universities: three at once, each with the points of its own university
  const more = [5, 3].map(function (lv, i) { const t = A.units[0].tile + (i + 1) * 9; const u = g.newUnit(UT.CITY, A, t); u.level = lv; u.built = true; g.addUnit(u); u.uni = 1; return u; });
  const r3 = [ids[1], ids[2], ids[3]].map(function (id) { return g.research(A, id, -1); });
  check('Forschung: drei Unis, drei gleichzeitig', r3[0] === '' && r3[1] === '' && r3[2] !== '' && A.lab.length === 3 && g.labCap(A) === 3, r3.join(' | '));
  const want = [c, more[0], more[1]].map(function (u) { return g.uniRate(u) * 10; });
  g.langResearch();
  check('Forschung: jede bekommt die Punkte einer Uni, gleich viel, egal wie gross die Stadt', A.lab.every(function (x, k) { return Math.abs(x.pts - want[k]) < 1e-9; }), A.lab.map(function (x) { return x.pts.toFixed(2); }).join(' ') + ' / ' + want.map(function (x) { return x.toFixed(2); }).join(' '));
  const kept = A.lab[1].pts;
  check('Forschung: stoppen geht', g.researchStop(A, ids[1]) === '' && A.lab.length === 2);
  check('Forschung: Punkte bleiben nach dem Stoppen', g.research(A, ids[1], -1) === '' && A.lab[2].pts === kept);
  // a university lost: its step goes back to the queue
  more[1].uni = 0; g.langResearch();
  check('Forschung: Uni weg, ihre Sache wartet wieder', A.lab.length === 2 && A.queue && A.queue[0] === ids[1], A.lab.map(function (x) { return x.id; }).join() + ' / ' + (A.queue || []).join());
  more[1].uni = 1;   // back: the queue fills it again
  check('Forschung: nicht jede Stufe gleich lang', g.techCost('cruR') < g.techCost('rakA1') && g.techCost('atom') > g.techCost('rakA2'), g.techCost('cruR') + ' / ' + g.techCost('rakA1') + ' / ' + g.techCost('atom'));
  let parentsOk = true; for (const t of G.TECH) { const pa = G.techParent(t); if (pa && !(G.TECH_BY[pa] && G.TECH_BY[pa].br === t.br && t.needs.indexOf(pa) >= 0)) parentsOk = false; }
  check('Baum: jede Stufe steht unter einer Stufe ihres Zweigs', parentsOk && G.techParent(G.TECH_BY.ubsonar) === 'ub1' && G.techParent(G.TECH_BY.ub4) === 'ubsonar');
  for (let k = 0; k < 400; k++) g.langResearch();
  check('Forschung: alle drei fertig, auch die aus der Warteschlange', g.has(A, 'blitz') && g.has(A, 'auf1') && g.has(A, 'abw1') && !A.lab.length && !A.queue.length);
  // improvements for one kind each
  const f0 = g.weaponReach(UT.CRUISE, A), s0 = g.weaponReach(UT.SRBM, A); A.tech.cruR = 1;
  check('Marschflugkörper: Reichweite nur für ihn', Math.abs(g.weaponReach(UT.CRUISE, A) / f0 - 1.25) < 1e-9 && g.weaponReach(UT.SRBM, A) === s0);
  const d = { cls: 0, owner: A }, b = { cls: 1, owner: A }, d0 = g.shipSpeed(d), b0 = g.shipSpeed(b); A.tech.mar2 = 1;
  check('Zerstörer schneller, Schlachtschiff nicht', g.shipSpeed(d) > d0 && g.shipSpeed(b) === b0);
  const sp0 = g.sammSpeed(A); A.tech.samS = 1;
  check('Schnelle Abfangraketen', Math.abs(g.sammSpeed(A) / sp0 - 1.3) < 1e-9);
}
// Trade by air (30.11.2026): two airfields far apart send cargo planes; both sides are paid on landing,
// never more than G.LANG.cargoMax in the air.
{
  const g = new G.Game(map, { seed: 7, bots: 0, nations: false, difficulty: 1, me: 0, lang: true, infiniteGold: true }); g.setup([{ name: 'A' }, { name: 'B' }]);
  const A = g.addPlayer({ name: 'A', type: G.PT.NATION, strength: 1 }), B = g.addPlayer({ name: 'B', type: G.PT.NATION, strength: 1 });
  g.phase = 'play'; g.ticks = Math.max(g.ticks, g.immuneUntil + 1);
  const land = []; for (let t = 0; t < g.N; t++) if (g.map.land[t] && !g.owner[t]) land.push(t);
  land.sort(function (x, y) { return (x % g.W) - (y % g.W); });
  const fa = land[(land.length * 0.3) | 0], R = G.LANG.cargoR * g.S * (g.reach || 1);
  const fb = land.find(function (t) { const d = Math.hypot(t % g.W - fa % g.W, ((t / g.W) | 0) - ((fa / g.W) | 0)); return d > R * 0.5 && d < R * 0.9; });
  g.spawn(A, fa); g.spawn(B, fb);
  const mk = function (p, t) { const u = g.newUnit(G.UT.SILO, p, t); u.cls = 1; u.built = true; u.ready = [0]; g.addUnit(u); return u; };
  mk(A, fa); mk(B, fb);
  const ga = A.gold, gb = B.gold;
  let most = 0, seen = 0;
  for (let i = 0; i < 6000; i++) { g.tick(); most = Math.max(most, g.cargoCount | 0); if (g.cargoCount) seen++; }
  check('Frachtflugzeuge fliegen', seen > 0 && most <= G.LANG.cargoMax, 'höchstens ' + most + ' gleichzeitig');
  check('Frachtflug bringt beiden Gold', g.tradePaid > 0, 'bezahlt ' + Math.round(g.tradePaid || 0));
  check('Frachtflugzeug ist keine Waffe', !g.nukes.some(function (n) { return n.type === G.UT.CARGO; }));
}
// 01.12.2026: the cap on posts and digging in (defCap) holds in a real fight, and the preview of a
// thrust works in the mode (from 29.11. it broke off with «mag0 is not defined», so right-drag
// planning showed no arrow)
{
  const UT = G.UT, g = new G.Game(map, { seed: 31, bots: 12, difficulty: 1, me: 0, lang: true }); g.setup([{ name: 'A' }]);
  for (let t = 0; t < map.N; t += 53) if (g.canSpawnAt(t) && !map.shore[t]) { g.exec(1, { k: 'spawn', t: t }); break; }
  while (g.phase !== 'play') g.tick();
  const A = g.players[1], W = g.W;
  let foe = null, edge = -1, dir = 1;
  for (let i = 0; i < 3000 && !foe; i++) {
    g.tick(); A.troops = Math.max(A.troops, 50000);
    if (i % 20 === 0) for (const b of A.border) { for (const n of [b - 1, b + 1, b - W, b + W]) { const o = g.owner[n]; if (o && o !== A.id) { foe = g.players[o]; edge = n; dir = n - b; break; } } if (foe) break; }
    if (!foe && i % 50 === 0) for (const b of A.border) { const n = b + 1; if (map.land[n] && !g.owner[n]) { g.attack(A, 0, A.troops * 0.3, -1, n); break; } }
  }
  check('Testaufbau: Nachbar gefunden', !!foe, foe ? foe.name : '');
  if (foe) {
    const post = g.newUnit(UT.DEFENSE, foe, edge); post.built = true; post.level = 5; g.addUnit(post); g.finishBuild(post);
    let goal = edge; for (let s = 2; s < 10; s++) { const t = edge + dir * s; if (g.owner[t] === foe.id) goal = t; else break; }
    let est = null, err = '';
    try { const r = g.thrustRoute(A, foe.id, goal, g.thrustWidth(1)); est = r ? g.thrustEstimate(A, r, A.troops * 0.5) : { reach: 0, left: 0 }; } catch (e) { err = e.message; }
    check('Vorschau eines Stosses rechnet im Langen Spiel', !err && est && est.reach >= 0, err || 'reicht ' + Math.round(est.reach * 100) + ' %');
    // posts far stronger than allowed: what reaches tileLoss must stay within defCap of the ground
    const pm = g.postMag; g.postMag = function () { return 1000; };
    const tl = g.tileLoss; let most = 0;
    g.tileLoss = function (mag) { if (mag > most) most = mag; return tl.apply(this, arguments); };
    A.troops = 400000; g.attack(A, foe.id, A.troops * 0.5, -1, edge);
    for (let i = 0; i < 40; i++) g.tick();
    g.postMag = pm; g.tileLoss = tl;
    check('Obergrenze für Posten und Eingraben wirkt im Kampf', most > 0 && most <= 80 * 1.5 * 3 * G.LANG.defCap[0], 'höchstens ' + Math.round(most) + ' pro Feld (ohne Obergrenze über 80 000)');
  }
}
// Plan 3, step 4 (16.12.2026): players and nations only once free; striking back always; the first
// university from city level 3 for less
{
  const UT = G.UT, PT = G.PT, L = G.LANG, g = new G.Game(map, { seed: 99, bots: 0, difficulty: 1, me: 0, lang: true }); g.setup([{ name: 'A' }, { name: 'B' }]);
  let n = 0; for (let t = 0; t < map.N && n < 2; t += 53) if (g.canSpawnAt(t) && !map.shore[t]) { g.exec(++n, { k: 'spawn', t: t }); t += 20000; }
  while (g.phase !== 'play' || g.ticks < g.immuneUntil) g.tick();
  const A = g.players[1], B = g.players[2], bot = { type: PT.BOT, id: 99, allies: new Map() };
  const tileOf = (p) => { for (const t of p.border) return t; return -1; };
  check('Keine Sperre für Menschen (Szene 233)', g.mayWar(A, B) && !g.actionsAt(A, tileOf(B)).locked);
  const NA = { type: PT.NATION, id: 98, allies: new Map() };
  {
    const t0 = g.ticks, np = g.players.length, C = { type: PT.NATION, id: 97, allies: new Map(), warOk: 1 };
    const early = g.mayWar(C, A), pl = g.mayWar(A, C); g.players[97] = C;
    A.war = { 97: 1 }; const own = g.mayWar(C, A); delete A.war;
    g.ticks = g.playStart + L.buildUp; const later = g.mayWar(C, A); g.ticks = t0; g.players.length = np;
    check('Aufbauphase: 12 Minuten greift keine Nation an, ausser man führt selbst Krieg mit einer', !early && pl && own && later);
  }
  check('Sperre: Nation wartet zuerst', !g.mayWar(NA, A), g.attackWhy);
  check('Sperre: Bots und freies Land gehen', g.mayWar(A, bot) && g.mayWar(A, null));
  check('Sperre: klassisch und mit «Alle Forschung» nicht', a.mayWar(a.players[1], { type: PT.HUMAN, id: 5, allies: new Map() }) && (() => { const h = new G.Game(map, { seed: 99, bots: 0, me: 0, lang: true, allTech: true }); h.setup([{ name: 'A' }]); return h.mayWar(h.players[1], B); })());
  g.techDone(B, 'blitz'); g.langResearch();
  check('Mensch nach der Forschung weiter frei', g.mayWar(B, A));
  g.declareWar(B, A);
  check('Sperre: wer angegriffen wird, schlägt zurück', !A.warOk && g.mayWar(A, B) && g.atWar(A, B));
  const N = { type: PT.NATION, cityLv: L.warCity - 1 };
  g.langWarOpen(N); const before = !N.warOk;
  N.cityLv = L.warCity; g.langWarOpen(N);
  const late = { type: PT.NATION, cityLv: 0 }, t0 = g.ticks; g.ticks = g.playStart + L.warAt; g.langWarOpen(late); g.ticks = t0;
  check('Sperre: Nation frei ab ' + L.warCity + ' Stadtstufen oder Minute ' + L.warAt / 600, before && N.warOk > 0 && late.warOk > 0);
  // the first university
  const c = g.newUnit(UT.CITY, A, A.units.length ? A.units[0].tile : tileOf(A)); c.level = L.firstUniLevel; c.built = true; g.addUnit(c);
  A.gold = L.firstUniCost;
  check('Erste Uni ab Stufe ' + L.firstUniLevel + ' für ' + L.firstUniCost, g.uniNeed(A).first && g.buildUni(A, c.tile) === '' && c.uni === 1 && A.gold === 0);
  check('Zweite Uni wie bisher', !g.uniNeed(A).first && g.uniNeed(A).lv === L.uniLevel && g.uniNeed(A).cost === L.uniCost);
  // the research queue
  A.gold = 1e9; A.tech = { blitz: 1 }; A.lab = []; A.queue = [];
  const q1 = g.exec(A.id, { k: 'queue', id: 'auf1' });
  check('Warteschlange: ohne laufende Forschung beginnt sie gleich', q1 === '' && A.lab.length === 1 && A.lab[0].id === 'auf1' && !A.queue.length, q1);
  const q2 = g.exec(A.id, { k: 'queue', id: 'auf2' }), q3 = g.exec(A.id, { k: 'queue', id: 'abw1' });
  check('Warteschlange: wartet hinter der laufenden, auch auf was sie braucht', q2 === '' && q3 === '' && A.lab.length === 1 && A.queue.join() === 'auf2,abw1', [q2, q3].join(' | '));
  check('Warteschlange: was fehlt und nicht ansteht, geht nicht', g.exec(A.id, { k: 'queue', id: 'ub2' }) !== '' && g.exec(A.id, { k: 'queue', id: 'auf2' }) === 'Schon in der Warteschlange');
  let k = 0; while (!g.has(A, 'auf1') && k++ < 2000) g.langResearch();
  check('Warteschlange: die nächste, die gehen kann, beginnt', A.lab.length === 1 && A.lab[0].id === 'auf2' && A.queue.join() === 'abw1', A.lab.map((r) => r.id).join() + ' / ' + A.queue.join());
  check('Warteschlange: herausnehmen', g.exec(A.id, { k: 'unqueue', id: 'abw1' }) === '' && !A.queue.length);
}
{
  // 25.12.2026: a bombed city repairs itself for gold; half the growth of its troops until then
  const g = make(true), A = g.human, L = G.LANG; g.phase = 'play';
  A.units.length = 0; A.cnt[G.UT.CITY] = 0; A.cityLv = 0;
  const c = g.newUnit(G.UT.CITY, A, 100 * g.W + 100); c.level = 10; c.built = true; c.active = true; A.units.push(c); A.cnt[G.UT.CITY] = 10; A.cityLv = 10;
  A.gold = 1e6; A.troops = 100000;
  g.cityHit(c, G.UT.ATOM, true);
  const cost = c.repC, lv = c.level, w = A.repW, at = c.repT;
  check('Bombardierte Stadt: beschädigt, halbes Wachstum', lv === 5 && c.repLv === 5 && w > 0.1 && w <= 0.5 && cost > 0 && cost <= L.repCap * g.goldRate(A) * 1.5, 'Stufe 10 -> ' + lv + ', ' + Math.round(at / 10) + ' s, ' + Math.round(cost) + ' Gold, Wachstum -' + Math.round(w * 100) + ' %');
  const gold = A.gold; A.gold = 0; g.langRepair(A);
  check('Ohne Gold wartet die Reparatur', c.repT === at && c.level === 5);
  A.gold = gold; let k = 0; while (c.repLv && k++ < 200) g.langRepair(A);
  check('Danach wieder ganz, der Preis ist bezahlt', c.level === 10 && A.cityLv === 10 && A.cnt[G.UT.CITY] === 10 && !A.rep && A.repW === 0 && Math.abs(gold - A.gold - cost) < 1 && k * 50 >= at, (k * 5) + ' s');
  g.cityHit(c, G.UT.HYDRO, true);
  check('Wasserstoffbombe: Stadt ganz weg', !c.active);
}
{
  // 26.12.2026: nothing conventional wipes a building out; prices of airfields and air defence on ladders of their own
  const g = make(true), A = g.human, UT = G.UT, L = G.LANG; g.phase = 'play'; A.gold = 1e9;
  const put = (t, x, lv, cls) => { const u = g.newUnit(t, A, 100 * g.W + x); u.level = lv; u.cls = cls || 0; u.built = false; g.addUnit(u); g.finishBuild(u); return u; };
  for (const [t, cls] of [[UT.FACTORY, 0], [UT.PORT, 0], [UT.SAM, 0], [UT.SILO, 0], [UT.SILO, 1], [UT.CITY, 0], [UT.DEFENSE, 0]]) {
    const u = put(t, 60 + t * 12 + cls * 6, 1, cls), n = A.cnt[t], c = A.cityLv;
    g.structHitBy(u, null);
    const out = u.active && !u.built && A.cnt[t] === n;
    for (let i = 0; i < L.repOut + 2; i++) { g.ticks++; g.tickUnit ? g.tickUnit(u) : (!u.built && g.ticks >= u.buildEnd && g.finishBuild(u)); }
    check(G.UNAME[t].replace('\u00AD', '') + (cls ? ' (Flugplatz)' : '') + ' Stufe 1 getroffen: ausser Betrieb, danach wieder da', out && u.active && u.built && A.cityLv === c && A.cnt[t] === n);
    g.removeUnit(u);
  }
  const f = put(UT.FACTORY, 300, 8); g.structHitBy(f, null); const low = f.level, lost = f.repLv; let k = 0; while (f.repLv && k++ < 200) g.langRepair(A);
  check('Fabrik Stufe 8 getroffen: Stufen kommen zurück', low === 8 - lost && lost > 0 && f.level === 8 && A.cnt[UT.FACTORY] === 8, '8 -> ' + low + ' -> ' + f.level);
  g.removeUnit(f);
  put(UT.SILO, 200, 5); const a = put(UT.SILO, 230, 1, 1); let sum = 0;
  for (let i = 0; i < 4; i++) sum += g.upCost(A, a, i);
  const silo = g.cost(A, UT.SILO), s0 = Math.round(3e6 * Math.pow(L.siloUp, 5));
  check('Flugplatz bis Stufe 5 unter 12 Mio., macht das Silo nicht teurer', sum + L.fieldCost < 12e6 && silo === s0, G.fmt(sum + L.fieldCost) + ', Silo ' + G.fmt(silo));
}
{
  // 26.12.2026: straight prices for cities, the n-th level n x 100K (new city n x 125K), 50 000 gold a minute each
  const g = make(true), A = g.human, UT = G.UT, u = g.newUnit(UT.CITY, A, 100 * g.W + 100);
  u.level = 1; g.addUnit(u); const r0 = g.goldRate(A); A.cityLv++; const more = (g.goldRate(A) - r0) * 600; A.cityLv--;
  let ok = true; const txt = [];
  for (let n = 2; n <= 40; n++) { if (Math.abs(g.upCost(A, u) - n * 100000) > 0.5 || Math.abs(g.cost(A, UT.CITY) - n * 125000) > 0.5) ok = false; if (n % 10 === 0) txt.push(n + ': ' + G.fmt(g.upCost(A, u)) + ' / ' + G.fmt(g.cost(A, UT.CITY))); u.level++; A.cnt[UT.CITY]++; }
  if (Math.round(g.goldGuess(A, UT.CITY, 0, u.tile, 3) * 60) !== 150000) ok = false;
  check('Stadt: die n-te Stufe kostet n x 100K, als neue Stadt n x 125K, und bringt 50K pro Minute', ok && Math.round(more) === 50000, txt.join(', '));
}
{
  // 26.12.2026: the nations get their research in stages (langNationTech)
  const g = make(true), L = G.LANG, B = g.players.find((p) => p && p.type === G.PT.NATION);
  g.phase = 'play'; B.tech = {};
  const id0 = B.id, at = (min) => { for (let i = 0; i < 10; i++) { g.ticks = g.playStart + min * 600 + i * 10; g.langNationTech(B); } return G.TECH.filter((t) => g.has(B, t.id)).length; };
  const n = [0, 9, 10, 17, 19, 27, 37, 47, 57].map(at);
  check('Nationen forschen in Etappen: nichts vor Minute 10, dann immer mehr', n[0] === 0 && n[1] === 0 && n[2] > 0 && n[2] < n[3] && n[3] === n[4] && n[4] < n[5] && n[5] < n[6] && n[6] < n[7] && n[7] < n[8], n.join(' '));
  let ok = true, two = true; const txt = [];
  for (const k of [0, 1, 2]) for (const port of [0, 1]) {
    B.id = 300 + k; B.tech = {}; B.cnt[G.UT.PORT] = port;
    for (let m = 10; m < 60; m += 0.5) at(m);
    const have = G.TECH.filter((t) => g.has(B, t.id));
    const miss = G.TECH.filter((t) => !g.has(B, t.id) && !g.techWhy(B, t.id) && (port || t.br !== 'Marine'));
    if (miss.length || (!port && have.some((t) => t.br === 'Marine'))) ok = false;
    for (const t of have) if (t.or && have.some((o) => o !== t && o.or === t.or)) two = false;
    txt.push(have.length);
  }
  B.id = id0;
  check('Jede Art Nation bekommt bis Minute 60 alles, was geht, Schiffe nur mit Hafen, nie zwei Wege', ok && two, txt.join(' '));
}
if (bad) { console.log(bad + ' Fehler'); process.exit(1); }
console.log('alles gut');
