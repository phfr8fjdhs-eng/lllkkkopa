// «Rework»: economy and war (src/04d_welt.js, src/05c_weltai.js, doku/welt.md): prices, areas, goods, contracts, the air
// defence, planes that are owned, home guard, tanks, giving up, research for gold; and that off nothing of it runs.
//   node test/welt.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, PT = G.PT, W = G.WELT;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.02) * Math.max(1, Math.abs(b));
const L = { n: 9002, lang: true, show: true, map: G.NEUES.find((x) => x.n === 261).map, me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 1e9, build: [[UT.CITY, 60, 20, 6], [UT.FACTORY, 80, 24, 2]] },
  foes: [{ name: 'Süd', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, gold: 1e9, build: [[UT.SILO, 150, 180, 20], [UT.CITY, 100, 175, 4], [UT.CITY, 285, 190, 3]] }], events: [], quest: () => null, allow: {} };
G.levelDef = () => L;
function start(o) {
  const g = new G.Game(G.levelMap(L), Object.assign({ seed: 7, level: 9002, bots: 0, nations: false, lang: true, rework: true, eco: true, kampf: 'grenzland' }, o));
  g.setup({ name: 'Ich', color: [208, 92, 84] });
  while (g.ticks < 30 || g.ticks < g.playStart + 50) g.tick();
  return { g: g, me: g.human, foe: g.lv.foes[0] };
}
const run = (g, n, f) => { for (let i = 0; i < n; i++) { g.tick(); if (f) f(i); g.fx.length = 0; g.events.length = 0; } };
{ // ---------- off
  const a = start({ rework: false, eco: true }).g, b = start({ eco: undefined }).g;
  ok(!a.eco && !a.map.sitesUsed && a.exec(a.human.id, { k: 'tank', n: 1 }) !== '', 'ohne Rework läuft nichts davon'); ok(!b.eco, 'eine Szene ohne eco: wie bisher');
}
{ // ---------- prices
  const { g, me } = start(), city = me.units.find((u) => u.type === UT.CITY), one = g.upCost(me, city, 0);
  me.gold = 1e9; const five = g.upgradePlan(me, city, 5), five2 = [0, 1, 2, 3, 4].reduce((s, i) => s + g.upCost(me, city, i), 0);
  ok(five.n === 5 && five.cost === five2 && five.cost < one * 8, '+5 kostet ' + G.fmt(five.cost) + ', eine Stufe ' + G.fmt(one));
  const g0 = me.gold; g.upgradeBy(me, city, 5); ok(near(g0 - me.gold, five.cost, 0.001), '+5 zieht genau das ab, was angezeigt war');
  const fac = me.units.find((u) => u.type === UT.FACTORY); ok(g.upCost(me, fac, 0) === g.upCost(me, city, 0), 'Stadt, Fabrik und Hafen kosten gleich viel pro Stufe');
  ok(g.cost(me, UT.ATOM) > g.cost(me, UT.CRUISE) * 10, 'eine Atombombe ist viel teurer als ein Marschflugkörper');
  me.gold = 1e9; me.st = { oel: 0, stahl: 0, elek: 0 }; const dear = g.ecoCost(me, UT.SAM, 0), ship0 = g.ecoCost(me, UT.WARSHIP, 1); me.st.elek = 1e9; me.st.stahl = 1e9; ok(g.ecoCost(me, UT.SAM, 0) < dear * 0.75, 'mit eigener Technik kostet eine Flugabwehr ' + G.fmt(g.ecoCost(me, UT.SAM, 0)) + ' statt ' + G.fmt(dear));
ok(g.matOf(UT.WARSHIP, 1) === 'stahl' && g.matNeed(me, 1e8, 'stahl') > 1e7, 'ein Schiff besteht zu einem Teil aus Stahl (1.1.2027): ' + G.fmt(g.matNeed(me, g.ecoBase(me, UT.WARSHIP, 1), 'stahl')));
  { me.st.elek = 0; const o0 = g.opts.mat; g.opts.mat = false; const free = g.ecoCost(me, UT.SAM, 0); me.st.elek = 1e9; ok(free === g.ecoCost(me, UT.SAM, 0) && free <= dear && !g.matWhy(me, 1e9, g.matOf(UT.SAM)), 'ohne die Option «Technik als Material» braucht eine Flugabwehr keine Technik: ' + G.fmt(free)); g.opts.mat = o0; }   // (29.12.2026)
}
{ // ---------- areas and goods
  const { g, me, foe } = start(), m = g.map;
  ok(m.sites.length > 3 && m.sites.every((s) => m.land[s.t] && ['oel', 'stahl', 'lux'].includes(s.good)), m.sites.length + ' Gebiete, alle an Land');
  const fac = me.units.find((u) => u.type === UT.FACTORY), mk = (good) => { m.sites.length = 0; m.sites.push({ id: 0, t: fac.tile, x: fac.x, y: fac.y, raw: 'oel', good: good, rich: 2, r: 30, land: '' }); fac.site = undefined; fac.acc = 0; };
  m.sites.length = 0; fac.site = undefined; run(g, 40); const plain = fac.make; mk('lux'); run(g, 40);
  ok(near(fac.make, plain * (W.siteMul + W.siteRich), 0.05), 'im Gebiet bringt die Fabrik ' + (fac.make / plain).toFixed(2) + '-mal so viel');
  mk('oel'); me.st = { oel: 0, stahl: 0, elek: 0 }; run(g, 900); ok(me.st.oel > 1e4, 'eine Ölfabrik füllt das Lager: ' + G.fmt(me.st.oel));
  // the market: great demand, the price rises
  for (let i = 0; i < 40; i++) { g.mkD.stahl += 3e7; run(g, 50); } ok(g.mkP.stahl > 1.4 * G.WELT.level.stahl, 'viel Nachfrage: Stahl kostet ' + g.mkP.stahl + '-mal so viel');
  // contract
  me.fl = { oel: 3e6, stahl: 0, elek: 3e6, uoel: 0, ustahl: 0, uelek: 0 }; me.st = { oel: 5e6, stahl: 0, elek: 5e6 }; foe.gold = 1e8; foe.st = { oel: 0, stahl: 0, elek: 0 }; foe.type = PT.NATION;
  if (foe.rel) foe.rel.clear(); foe.embargo.clear(); me.embargo.clear(); me.war = {}; foe.war = {}; ok(/Verbindung|Hafen/.test(g.makeDeal(me, foe, 'oel', true)), 'ohne Verbindung kein Vertrag: ' + g.dealWhy(me, foe, 'oel', true));
  for (const p of [me, foe]) { let t = -1; for (let i = 0; i < g.owner.length && t < 0; i++) if (g.owner[i] === p.id && !m.shore[i] && !g.structAt.has(i)) t = i; const u = g.levelPlace(p, UT.SILO, t % g.W, (t / g.W) | 0, 1); u.cls = 1; }
  ok(g.dealWay(me, foe) === 'luft', 'zwei Flugplätze verbinden'); const w = g.makeDeal(me, foe, 'oel', true); ok(w === '' && g.deals.length === 1, 'Vertrag über Öl' + (w ? ': ' + w : ''));
  const s0 = foe.st.oel; run(g, 1200); ok(g.deals[0].load >= 0, 'die Ware fliegt'); ok(foe.st.oel > s0 && g.deals[0] && g.deals[0].sum > 0, 'der Partner bekommt Öl'); g.declareWar(me, foe); run(g, 20); ok(!g.deals.length, 'Krieg beendet den Vertrag');
}
{ // ---------- air defence: one launcher of level 1 beside the target stops every cruise missile, several at once too
  let hit = 0, all = 0;
  for (const [x, y] of [[150, 20], [142, 22], [156, 14], [150, 26]]) for (const n of [1, 3]) {
    const { g, me, foe } = start(), sam = g.levelPlace(me, UT.SAM, 150, 18, 1), silo = foe.units.find((u) => u.type === UT.SILO); void sam; g.langNationTech = function () {}; foe.tech = {};
    const l = []; for (let k = 0; k < n; k++) { g.launch(foe, UT.CRUISE, silo, y * g.W + x); l.push(g.nukes[g.nukes.length - 1]); }
    run(g, 700); for (const u of l) { all++; if (!u.active && u.prog < 1) hit++; }
  }
  ok(hit >= all * 0.25 && hit < all, 'Flugabwehr Stufe 1 fängt viele Marschflugkörper ab, nicht alle: ' + hit + ' von ' + all);
  const { g, me, foe } = start(), sam = g.levelPlace(me, UT.SAM, 150, 18, 1); foe.units.find((u) => u.type === UT.SILO).cls = 0; void sam;
  const field = g.levelPlace(foe, UT.SILO, 160, 178, 3); field.cls = 1; g.declareWar(foe, me); foe.tech = { luft4: 1 };
  ok(g.buyPlane(foe, field.id, UT.BOMBER) === '' && field.air[UT.BOMBER] === 1, 'Bomber gekauft'); const b = g.launchPlane(foe, UT.BOMBER, field, 20 * g.W + 150, 0);
  ok(field.air[UT.BOMBER] === 0 && field.airOut === 1, 'er ist unterwegs, der Platz bleibt besetzt'); run(g, 900); ok(!b.active && field.airOut === 0 && field.air[UT.BOMBER] === 0, 'die Flugabwehr holt ihn herunter, er ist verloren');
}
{ // ---------- planes that are owned
  const { g, me, foe } = start(), f = g.levelPlace(me, UT.SILO, 150, 30, 2); f.cls = 1; f.ready = [0, 0]; me.gold = 1e9;
  for (let i = 0; i < 4; i++) ok(g.exec(me.id, { k: 'pbuy', s: f.id, u: UT.FIGHTER }) === '', 'Jäger ' + (i + 1) + ' gekauft'); ok(g.exec(me.id, { k: 'pbuy', s: f.id, u: UT.FIGHTER }) !== '', 'mehr Platz hat Stufe 2 nicht');
  const f2 = g.levelPlace(me, UT.SILO, 40, 30, 1); f2.cls = 1; f2.ready = [0]; ok(g.exec(me.id, { k: 'pmove', s: f.id, u: UT.FIGHTER, to: f2.id }) === '' && f.air[26] === 3, 'einer wird verlegt'); run(g, 500); ok(f2.air && f2.air[26] === 1 && !f2.airOut, 'er steht auf dem anderen Flugplatz');
  const g0 = me.gold; g.exec(me.id, { k: 'pmove', s: f.id, u: UT.FIGHTER }); ok(me.gold > g0 && f.air[26] === 2, 'einer wird verkauft');
  g.declareWar(foe, me); const silo = foe.units.find((u) => u.type === UT.SILO); let up = 0; const bf = g.levelPlace(foe, UT.SILO, 160, 178, 3); bf.cls = 1; foe.tech = { luft4: 1 }; foe.gold = 1e10; void silo; g.buyPlane(foe, bf.id, UT.BOMBER); const n = g.launchPlane(foe, UT.BOMBER, bf, 24 * g.W + 180, 0);
  run(g, 700, () => { for (const u of g.nukes) if (u.active && u.type === UT.FIGHTER) up = 1; }); ok(!!up === g.jagd, g.jagd ? 'die Jäger steigen gegen einen Bomber auf' : 'die Jäger bleiben am Boden (Abfangjäger aus)' + (n.active ? '' : ' und holen ihn')); run(g, 400); ok(f.air[26] === 2 && !f.airOut, 'beide sind wieder da');
  ok(W.speed[26] < G.LANG.planeSpeed[26] && W.airR < G.LANG.airR && W.aam > G.LANG.fighterShot, 'Jäger: langsamer, kürzere Reichweite, weitere Raketen');
}
{ // ---------- war, on one piece of land
  const sea = L.map;
  L.map = Object.assign({}, sea, { shapes: [{ c: 'r', x0: 4, y0: 4, x1: 296, y1: 196, v: 1 }] });
  const { g, me, foe } = start(), W0 = g.W; L.map = sea; for (let y = 46; y < 154; y++) for (let x = 0; x < W0; x++) { const t = y * W0 + x; if (g.map.land[t]) g.conquer(y < 100 ? me : foe, t); }
  me.troops = 1e6; foe.troops = 4e4; foe.type = PT.NATION; foe.ai = null;
  let raids = 0; const say = g.say; g.attack(foe, me.id, 5000, -1); ok(g.guardOf(me.inc[0], me) > 0, 'ein viel zu kleiner Angriff: die Heimatabwehr'); run(g, 600, () => { for (const e of g.events) if (e.k === 'raid') raids++; }); void say;
  ok(!me.inc.some((a) => a.active) && !raids, 'er ist aufgerieben, ohne Alarm');
  me.income = 10000; me.gold = 1e9; const c = G.warCost(5e5, foe, g, me); ok(near(c, W.warShare * 10000 * 5e5 / g.maxTroops(me), 0.01) || c === 5e5 * W.warMin / 1000, 'Krieg kostet einen Teil des Einkommens: ' + G.fmt(c) + ' pro Sekunde');
  // tanks
  ok(/nicht mehr/.test(g.buyTanks(me, 2)) && !me.tank && !g.tankRoom(me) && G.PRODS.indexOf('panzer') < 0, 'Panzer gibt es nicht mehr (30.12.2026): nicht zu kaufen, kein Panzerwerk');
  G.WELT.tanks = true; ok(g.buyTanks(me, 2) === '' && me.tank === 2, 'mit dem Schalter G.WELT.tanks gingen sie noch'); G.WELT.tanks = false; me.tank = 20; const at = g.attack(me, foe.id, 5e5, -1); run(g, 11); { const wt = at.wt / G.paceAt(at.od); ok(at.wl < 0.9 && wt < 0.9, 'mit Panzern: Verluste x' + at.wl.toFixed(2) + ', Zeit x' + wt.toFixed(2)); }   // (without the pace of the odds, src/04l_angriff.js)
  // giving up
  let how = -1, left = 0; run(g, 6000, (i) => { if (how < 0 && foe.white) { how = i; left = foe.tiles; } me.troops = 1e6; me.gold = 1e9; foe.troops = Math.min(foe.troops, 2e5); if (foe.alive && !me.out.some((a) => a.active)) g.attack(me, foe.id, 5e5, -1); });
  ok(how >= 0 && left > 100 && g.capits === 1, 'der Gegner hisst nach ' + (how / 10).toFixed(0) + ' s die weisse Flagge, mit noch ' + left + ' Feldern'); ok(!foe.alive, 'und ist dann rasch ganz erobert');
}
{ // ---------- a captured building
  const { g, me, foe } = start(), c = foe.units.find((u) => u.type === UT.CITY); g.captureUnit(c, me); ok(c.level === 2 && me.cityLv === 8 && foe.cityLv === 3, 'erobert: halbe Stufen'); run(g, 20); ok(me.cityIdle === 2, 'und fünf Minuten still'.replace('fünf', W.still / 600));
}
{ // ---------- research: lines of levels
  const { g, me } = start(); g.langEarly = 1e6; me.gold = 1e9; me.tech = {}; g.lv = null;
  ok(G.TECH_ECO.length > 90 && G.TECH_ECO.every((t) => t.needs.every((n) => G.TECH_BY[n] && (G.TECH_BY[n].line === t.line || G.LINE[t.line].n.includes(n)))), G.LINES.length + ' Linien mit ' + G.TECH_ECO.length + ' Stufen, jede braucht die davor, ein Ast sein Stück vom Baum');
  const all = G.allLines({}), pic = G.LINES.every((l) => !G.ICON || G.ICON[l.icon]); ok(pic && ['rak1', 'luft4', 'tarnb', 'ub1', 'traeger', 'atom', 'hydro', 'mirv', 'rak4', 'werft'].every((k) => all[k]), 'jede Waffe lässt sich freischalten');
  ok(g.techWhy(me, 'Ljaeger3') !== '' && g.techWhy(me, 'Ljaeger2') === '' && g.techWhy(me, 'rak1') === '' && g.techWhy(me, 'constructor') !== '', 'Stufe um Stufe');
  ok(g.lineLv(me, 'jaeger') === 1 && g.lineLv(me, 'bomber') === 0, 'der erste Jäger ist von Anfang an da, der Bomber nicht');
  { const c = me.units.find((u) => u.type === UT.CITY); c.uni = 1; me.lab = []; g.research(me, 'rak1', -1); g.enqueue(me, 'luft4'); ok(me.lab.length === 1 && me.lab[0].id === 'Lcruise1' && me.queue.indexOf('luft4') < 0, 'alte Namen führen zur Linie, nicht daran vorbei'); c.uni = 0; me.lab = []; me.queue = []; }
  const r = g.goldRate(me); g.techDone(me, 'Lstadt1'); ok(g.goldRate(me) > r && g.lineLv(me, 'stadt') === 1, 'Städte Stufe 1 bringt mehr Gold');
  ok(G.needName(g, 'luft4') === 'B-47 (Bomber Stufe 1)', 'was fehlt, steht mit Namen da: ' + G.needName(g, 'luft4'));
  // models: what is built after the research is new, what was there stays old until it is refitted
  const field = g.levelPlace(me, UT.SILO, 150, 24, 3); field.cls = 1; g.buyPlane(me, field.id, UT.FIGHTER); g.buyPlane(me, field.id, UT.FIGHTER);
  const reach = g.aamR(me, g.fieldMk(field, UT.FIGHTER)), old = g.ecoCost(me, UT.FIGHTER); g.techDone(me, 'Ljaeger2');
  ok(g.fieldMk(field, UT.FIGHTER) === 1 && g.ecoCost(me, UT.FIGHTER) > old, 'die alten Jäger bleiben F-4, neue kosten mehr (' + G.fmt(old) + ' → ' + G.fmt(g.ecoCost(me, UT.FIGHTER)) + ')');
  const g0 = me.gold, a = g.refitAsk(me, field, UT.FIGHTER); ok(a.n === 2 && g.exec(me.id, { k: 'refit', s: field.id, u: UT.FIGHTER }) === '' && near(g0 - me.gold, a.cost, 0.01) && g.fieldMk(field, UT.FIGHTER) === 2 && g.aamR(me, 2) > reach, 'umgerüstet auf ' + G.modelName('jaeger', 2) + ' für ' + G.fmt(a.cost));
  ok(g.exec(me.id, { k: 'refit', s: field.id, u: UT.FIGHTER }) !== '', 'zweimal geht nicht');
  {   // every plane keeps its model; one can be chosen, moved and sold
    const l = () => g.planesAt(field, UT.FIGHTER).join(), n0 = g.planesAt(field, UT.FIGHTER)[2];
    g.putPlane(field, UT.FIGHTER, 4); g.putPlane(field, UT.FIGHTER, 1);
    ok(l() === [0, 1, n0, 0, 1, 0].join() && g.fieldMk(field, UT.FIGHTER) === 4 && G.withModel(1, () => g.fieldMk(field, UT.FIGHTER)) === 1, 'gemischte Modelle bleiben, wie sie sind (' + l() + ')');
    const g1 = me.gold; ok(g.exec(me.id, { k: 'pmove', s: field.id, u: UT.FIGHTER, m: 4 }) === '' && l() === [0, 1, n0, 0, 0, 0].join() && Math.abs(me.gold - g1 - g.planeWorth(UT.FIGHTER, 4)) < 1, 'verkauft wird das gewählte Modell zu seinem halben Preis');
    g.exec(me.id, { k: 'pmove', s: field.id, u: UT.FIGHTER, m: 1 }); ok(l() === [0, 0, n0, 0, 0, 0].join() && field.air[UT.FIGHTER] === n0, 'die Zahl stimmt danach');
  }
  me.tank = 3; me.tmk = 1; ok(!G.TECH_BY.Lpanzer2 && !G.TECH_ECO.some((t) => t.line === 'panzer') && g.bestMk(me, 'tank') === 1, 'Panzer haben keine Forschung mehr (30.12.2026), alle sind das erste Modell');
}
{ // ---------- what a factory makes
  const { g, me } = start(); me.gold = 1e8; me.tech = {}; g.map.sites = []; const f = me.units.find((u) => u.type === UT.FACTORY) || g.levelPlace(me, UT.FACTORY, 150, 30, 4); f.site = undefined; run(g, 40);
  ok(g.prodOf(f) === 'ware', 'ausserhalb eines Gebiets: einfache Waren'); const w = g.prodNet(me, 'ware', 4, '');
  ok(g.exec(me.id, { k: 'prod', s: f.id, g: 'raw' }) !== '' && g.exec(me.id, { k: 'prod', s: f.id, g: 'elek' }) === '' && g.prodOf(f) === 'elek', 'Technik gewählt');
  me.st = { oel: 0, stahl: 1e7, elek: 0 }; const s0 = me.st.stahl; run(g, 600); ok(me.st.stahl < s0 && me.st.elek > 1e5, 'Technik entsteht aus Stahl: ' + G.fmt(me.st.elek) + ' im Lager');
  me.fl.stahl = 1e7; g.mkP.stahl = g.mkP.elek = 1;   // (at the usual prices: on this small map they drift)
  ok(g.prodNet(me, 'elek', 4, '', 3) > w * 1.15 && g.prodNet(me, 'elek', 4, '', 0) < w, 'verknüpft mit Stahlwerk und Goldmine lohnt sie sich: ' + G.fmt(g.prodNet(me, 'elek', 4, '', 3)) + ', sonst ' + G.fmt(g.prodNet(me, 'elek', 4, '', 0)) + ', Güter ' + G.fmt(w));
  { const at = [[f.x + 14, f.y, 'oel', 'stahl'], [f.x, f.y + 14, 'gold', 'lux']]; g.map.sites = at.map((e, i) => ({ id: i, t: e[1] * g.W + e[0], x: e[0], y: e[1], raw: e[2], good: e[3], rich: 1, r: 6, land: '' })); me.gold = 1e9;
    for (const e of at) g.levelPlace(me, UT.FACTORY, e[0], e[1], 1); g.levelPlace(me, UT.CITY, f.x + 10, f.y + 10, 1); g.railDirty = true; run(g, 200); ok(f.lk === 3, 'an der gleichen Bahnlinie: verknüpft (' + f.lk + ')'); }
  { const c = g.storeOfGood(me, 'oel'), g0 = me.gold; ok(g.exec(me.id, { k: 'mkt', g: 'oel', r: 0.5 }) === '' && g.coming(me, 'oel') > c * 0.4 && me.gold < g0, 'Öl bestellt: ' + G.fmt(g.coming(me, 'oel')) + ' für ' + G.fmt(g0 - me.gold)); me.st.oel = 0; me.ord[0].by = 'land'; for (let i = 0; i < 200 && me.ord.length; i++) g.tick(); ok(me.st.oel > c * 0.3, 'angekommen: ' + G.fmt(me.st.oel)); const g1 = me.gold; ok(g.exec(me.id, { k: 'mkt', g: 'oel', r: -1 }) === '' && me.st.oel < 1 && me.gold > g1 && me.gold < g0, 'und wieder verkauft, mit Verlust'); }
  f.level = 6; g.exec(me.id, { k: 'prod', s: f.id, o: 'spar' }); const p1 = g.prodPlan(me, 'elek', 6, f.opt, 1).need, p0 = g.prodPlan(me, 'elek', 6, '', 1).need; ok(p1 < p0 * 0.6, 'sparsam braucht weniger Material');
  me.tank = 0; ok(g.exec(me.id, { k: 'prod', s: f.id, g: 'panzer' }) !== '', 'ein Panzerwerk gibt es nicht mehr');
}
{ // ---------- growth comes with research: Industrie, Handel, Städte (30.12.2026, the great investments are gone)
  const { g, me } = start(); const set = (l, n) => { for (let i = 1; i <= n; i++) me.tech['L' + l + i] = 1; };
  const c0 = g.ecoMul(me), f0 = g.fabMul(me), s0 = g.seaMul(me); for (const l of ['stadt', 'indu', 'handel']) set(l, 5);
  ok([g.ecoMul(me) / c0, g.fabMul(me) / f0, g.seaMul(me) / s0].every((v) => v > 2.2 && v < 3), 'ganz erforscht bringen Städte, Fabriken und Häfen gut doppelt so viel (2.1.2027: vorher zehnmal): ' + (g.ecoMul(me) / c0).toFixed(1));
  ok(g.exec(me.id, { k: 'inv', g: 'geld' }) !== '' && !G.INVEST, 'Investieren gibt es nicht mehr');
}
{ // ---------- chips: few pieces, and with the switch off none at all (30.12.2026)
  const { g, me } = start(); me.tech = {}; const n = (t, c) => g.matNeed(me, g.ecoBase(me, t, c), 'elek') / G.WELT.chip;
  ok(n(UT.SAM, 3) >= 1 && n(UT.SAM, 3) <= 4 && n(UT.FIGHTER) < 6 && n(UT.ATOM) > 20 && n(UT.MIRV) < 300, 'Chips: Kanone ' + n(UT.SAM, 3) + ', Flugabwehr ' + n(UT.SAM, 0) + ', erster Jet ' + n(UT.FIGHTER) + ', Atombombe ' + n(UT.ATOM) + ', MIRV ' + n(UT.MIRV));
  const f = me.units.find((u) => u.type === UT.FACTORY); f.level = 5; const p0 = g.prodPlan(me, 'elek', 5, '', 1, 0).out / G.WELT.chip, p3 = g.prodPlan(me, 'elek', 5, '', 1, 3).out / G.WELT.chip;
  ok(p0 < 5 && p3 > p0 * 3 && p3 < 20, 'eine Fabrik auf Stufe 5 macht ' + p0.toFixed(1) + ' Chips pro Minute, am besten Ort ' + p3.toFixed(1));
  me.gold = 1e9; g.exec(me.id, { k: 'mkt', g: 'elek', r: 5 }); ok(Math.abs(g.coming(me, 'elek') - 5 * G.WELT.chip) < 1, 'fünf Chips vom Weltmarkt');
  g.opts.mat = false; ok(g.matOf(UT.FIGHTER) === '' && g.exec(me.id, { k: 'prod', s: f.id, g: 'elek' }) !== '' && g.exec(me.id, { k: 'mkt', g: 'elek', r: 5 }) !== '' && g.techWhy(me, 'Lchip1') !== '', 'Schalter aus: keine Chips, nirgends');
}
{ // ---------- oil keeps things running, steel and Technik are material (28.12.2026, src/04k_vorrat.js)
  const { g, me } = start(); me.autoB = 0; me.gold = 1e10; me.st = { oel: 0, stahl: 0, elek: 0 }; run(g, 20);
  const n0 = g.oilNeed(me).all; ok(n0 > 0 && n0 < (me.income || 0) * 60 * 0.08, 'ohne Militär nur ein kleiner Grundbedarf: ' + G.fmt(n0) + ' pro Minute');
  const w = me.units.filter((u) => u.type === UT.WARSHIP).length; me.tank = 10; ok(g.oilNeed(me).all > n0 + 1e5, 'mit 10 Panzern ' + G.fmt(g.oilNeed(me).all) + ' (' + w + ' Schiffe)');
  me.st.oel = 0; run(g, 20); ok(g.dry(me) && !g.oilOk(me, 1), 'leer: nichts fährt, nichts fliegt'); ok(g.exec(me.id, { k: 'mkt', g: 'oel', r: 0.5 }) === '', 'Öl bestellt'); me.ord[0].by = 'land'; run(g, 260); ok(!g.dry(me) && g.oilOk(me, 1.5e6), 'danach geht es weiter');
  G.WELT.tanks = true; me.st.stahl = 0; me.tank = 0; ok(/Es fehlen .*Stahl/.test(g.buyTanks(me, 1)), 'ohne Stahl kein Panzer: ' + g.buyTanks(me, 1)); me.st.stahl = 5e7; const s0 = me.st.stahl, t0 = me.tank; ok(g.buyTanks(me, 1) === '' && me.tank === t0 + 1 && me.st.stahl < s0, 'mit Stahl schon, er ist weg: ' + G.fmt(s0 - me.st.stahl));
  me.st.stahl = 0; g.exec(me.id, { k: 'mkt', g: 'auto', r: 1 }); ok(g.buyTanks(me, 1) === '', 'mit dem Haken kauft es den Stahl dazu'); G.WELT.tanks = false;
  ok(g.storeOfGood(me, 'stahl') > 4e7, 'Platz im Lager: ' + G.fmt(g.storeOfGood(me, 'stahl')));
}
{ // ---------- peace crosses over to the page: what went inside a field goes in the mirror too, the drawing's own notes stay
  require(path.join(src, '05b_sync.js')); const { g, me, foe } = start(), out = new G.SyncOut(g), inn = new G.SyncIn(G.mapUnpack(G.mapPack(g.map, true))), m = inn.m, pull = () => inn.apply(structuredClone(out.step().msg));
  g.declareWar(me, foe, true); for (let i = 0; i < 6; i++) { run(g, 1); pull(); }
  const a = m.players[me.id], b = m.players[foe.id]; ok(m.atWar(a, b), 'die Seite zeigt den Krieg'); a.war._seen = 1;
  g.makePeace(me, foe); for (let i = 0; i < 6; i++) { run(g, 1); pull(); }
  ok(!m.atWar(a, b) && !m.atWar(b, a), 'nach dem Frieden zeigt die Seite keinen Krieg mehr'); ok(a.war._seen === 1, 'Notizen der Zeichnung bleiben');
}
{ // ---------- prices of the late game (30.12.2026)
  const { g, me } = start(), W = G.WELT, b = (t, c, i) => g.ecoBase(me, t, c, i);
  for (const [t, c, name] of [[UT.SILO, 0, 'Silo'], [UT.SILO, 1, 'Flugplatz'], [UT.SAM, 0, 'Flugabwehr'], [UT.SAM, 1, 'Raketenabwehr']]) ok(b(t, c, 60) > b(t, c, 20) && b(t, c, 20) > b(t, c, 8), name + ': wird immer teurer, auch nach Stufe 8: ' + G.fmt(b(t, c, 60)));
  me.gold = 1e12; for (let i = 1; i <= 3; i++) g.techDone(me, 'Ltraeger' + i); const six = () => [b(UT.ATOM), b(UT.HYDRO), b(UT.MIRV), b(UT.WARSHIP, 3), b(UT.SILO, 0), b(UT.CITY), b(UT.SAM, 0)], p0 = six(), sell = g.planeWorth(UT.FIGHTER, 5); g.endAt = g.ticks; const p1 = six();
  ok(p0[0] === 2e9 && p0[1] === 6e9 && p1[0] === 1.5e9 && p1[1] === 4e9 && p1[2] < p0[2], 'Atombomben: bis zur Schlussphase wie bisher, dann billiger (' + p0.slice(0, 2).map(G.fmt) + ' → ' + p1.slice(0, 2).map(G.fmt) + ')');
  ok(p1[3] < p0[3] * 0.8, 'der neuste Träger auch: ' + G.fmt(p0[3]) + ' → ' + G.fmt(p1[3])); ok(p0.slice(4).every((v, k) => v === p1[4 + k]), 'Gebäude bleiben gleich teuer'); ok(g.planeWorth(UT.FIGHTER, 5) < sell && g.planeWorth(UT.FIGHTER, 5) * 2 <= W.plane[UT.FIGHTER] * G.mkCost(5, UT.FIGHTER, 0, true) + 1, 'Verkaufen bringt nie mehr als Kaufen kostet');
  g.endAt = undefined;
  const foe = g.players.find((p) => p && p.type === G.PT.NATION), q = Object.assign(Object.create(me), { tiles: 5000 }), ai = Object.create(G.AI.prototype); ai.g = g; ai.p = foe; foe.tech = {}; foe.gold = 1e12;
  ok(ai.bombFor(q) === -1, 'eine Nation ohne Forschung hat keine Bombe'); for (const k of ['atom', 'hydro']) foe.tech[k] = 1; g.opts.difficulty = 1; const l = [0, 1, 2].map((n) => { ai.bombN = n; return ai.bombFor(q); });
  ok(l[0] === UT.ATOM && l[1] === UT.ATOM && l[2] === UT.HYDRO, 'mit Forschung ist jede dritte eine Wasserstoffbombe'); foe.gold = W.arms[UT.HYDRO] * 0.9; ok(ai.bombFor(q) === UT.ATOM, 'reicht das Gold nicht, nimmt sie die Atombombe'); foe.gold = 1e8; ok(ai.bombFor(q) === -1, 'ohne Gold keine');
  ok(/Forschung/.test(g.weaponWhy(Object.assign(Object.create(foe), { tech: {} }), UT.ATOM)) && g.weaponWhy(foe, UT.ATOM) === '', 'auch Nationen brauchen für Atomwaffen die Forschung');
  g.eraN = 0; const was = g.players.map((p) => p && p.income); for (const p of g.players) if (p) p.income = 1e6 / 60; me.income = 1e12; g.eraTick(); const e = g.eraN; ok(e < 8, 'ein einzelnes reiches Land bringt das Ende nicht näher (' + e.toFixed(1) + ')'); g.eraN = 30; g.eraTick(); ok(g.eraN === 30, 'und die Welt fällt nicht zurück'); g.players.forEach((p, i) => { if (p) p.income = was[i]; });
}
{ // ---------- the same twice, and nonsense orders
  const sum = () => { const { g } = start(); run(g, 1500); return g.checksum(); }; ok(sum() === sum(), 'zweimal gleich');
  const { g, me } = start(); for (const c of [{ k: 'tank', n: NaN }, { k: 'tank' }, { k: 'pbuy' }, { k: 'pbuy', s: {}, u: 'x' }, { k: 'pmove', s: -1, u: 26, to: 'a' }, { k: 'deal', p: 2, g: {} }, { k: 'deal' }, { k: 'dealans', id: 1e9 }, { k: 'dealend' }, { k: 'refit', s: {}, u: 'x' }, { k: 'refit' }, { k: 'prod', s: 1, g: 'constructor' }, { k: 'prod' }, { k: 'research', id: 'constructor' }, { k: 'prod', s: -1, o: {} }]) g.exec(me.id, c);
  run(g, 50); ok(g.gold !== NaN && me.gold === me.gold && me.troops === me.troops, 'unsinnige Befehle machen nichts kaputt');
}
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
