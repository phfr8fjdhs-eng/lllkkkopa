// «Rework», plan 12 (doku/plan-12-gruende-bitten.md): why the income moves, straits, requests, betrayal, top chip works.
//   node test/warum.js
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src');
for (const f of eval(fs.readFileSync(path.join(__dirname, 'welt.js'), 'utf8').match(/for \(const f of (\[[^\]]*\])/)[1])) (0, eval)(fs.readFileSync(path.join(src, f), 'utf8'));
const G = globalThis.G, UT = G.UT, PT = G.PT;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const sea = { w: 300, h: 200, rough: 4, shapes: [[[0, 0], [300, 0], [300, 46], [0, 46]], [[0, 154], [300, 154], [300, 200], [0, 200]]] };
const L = { n: 9012, eco: true, lang: true, show: true, mat: true, top: true, bitt: true, map: G.NEUES.find((x) => x.n === 399).map || sea, straits: [[150, 100, 'Testenge']],
  me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5e9, build: [[UT.CITY, 60, 20, 6], [UT.FACTORY, 90, 24, 15], [UT.PORT, 150, 43, 6], [UT.SAM, 200, 20, 9]] },
  foes: [{ name: 'Polen', x: 70, y: 180, box: [0, 154, 149, 200], troops: 90000, gold: 5e9, build: [[UT.CITY, 60, 180, 6], [UT.PORT, 70, 157, 6]] }, { name: 'Italien', x: 220, y: 180, box: [150, 154, 300, 200], troops: 150000, gold: 5e9, build: [[UT.CITY, 230, 180, 6], [UT.PORT, 220, 157, 6], [UT.FACTORY, 250, 180, 15]] }],
  events: [], quest: () => null, allow: {} };
G.levelDef = () => L;
function start() {
  const g = new G.Game(G.levelMap(L), { seed: 7, level: 9012, bots: 0, nations: false, lang: true, rework: true, eco: true, kampf: 'grenzland', mat: true }); g.setup({ name: 'Ich', color: [208, 92, 84] });
  while (g.ticks < 30 || g.ticks < g.playStart + 50) g.tick();
  const me = g.human, [pol, ita] = g.lv.foes; for (const p of [me, pol, ita]) { p.war = {}; p.embargo.clear(); if (p.rel) p.rel.clear(); if (p !== me) p.type = PT.NATION; }
  return { g, me, pol, ita };
}
const run = (g, n, f) => { for (let i = 0; i < n; i++) { g.tick(); if (f) f(i); g.fx.length = 0; } };
const said = (g, re) => g.events.some((e) => re.test(e.text || ''));
const ship = (g, p, x, y, c) => g.spawnUnit ? g.lv.Q.ship(p, x, y, c) : g.lv.Q.ship(p, x, y, c);
{ // ---------- straits
  const { g, me, pol } = start(); run(g, 20); const e = () => g.eng[0];
  ok(g.map.straits.length === 1 && g.eng && !e().o, 'eine Meerenge, niemand hält sie');
  const u = ship(g, me, 150, 100, 0); run(g, 20); ok(e().o === me.id, 'mit einem Kriegsschiff dort hältst du sie');
  const n0 = pol.units.length; run(g, 300); const free = g.units.filter((v) => v.type === UT.TRADE && v.captured).length; ok(!free, 'im Frieden fährt jeder durch');
  ok(g.exec(me.id, { k: 'krieg', p: pol.id }) === '' && g.atWar(me, pol), 'Krieg erklären geht mit einem Befehl');
  const port = pol.units.find((v) => v.type === UT.PORT), to = me.units.find((v) => v.type === UT.PORT); let took = 0; const c0 = g.captureTrade; g.captureTrade = function (s, t) { took++; return c0.call(this, s, t); };
  const t = g.addUnit ? null : null; void t; void n0; void port; void to;
  const foe = ship(g, pol, 156, 104, 0); foe.hp = 1e9; run(g, 11); ok(!e().o && e().x, 'ein feindliches Kriegsschiff daneben: umkämpft, niemand hält sie');
  foe.hp = 1; g.removeUnit(foe); run(g, 15); ok(e().o === me.id, 'ist es weg, hältst du sie wieder'); void u;
}
{ // ---------- requests
  const { g, me, pol, ita } = start(); g.declareWar(me, pol); run(g, 5);
  ok(g.exec(me.id, { k: 'bitt', p: ita.id, g: 'sperr', z: pol.id }) === '', 'eine Bitte geht weg'); run(g, 80); let b = me.bit[0]; ok(b.ans === 2 && !!b.why, 'wer dich nicht kennt, sagt Nein mit Grund: ' + b.why);
  b.at = -1e6; me.bit.length = 0; g.relate(me, ita, 100); ita.rel.set(me.id, 100); g.exec(me.id, { k: 'bitt', p: ita.id, g: 'sperr', z: pol.id }); run(g, 60); ok(me.bit[0].ans === 1 && ita.embargo.has(pol.id), 'wer dich mag, verkauft Polen nichts mehr');
  ok(!ita.embargo.has(me.id), 'mit dir handelt er weiter'); run(g, 600); ok(ita.embargo.has(pol.id), 'auch eine Minute später noch');
  ita.fav = {}; me.bit.length = 0; g.makeAlliance(me, ita); ok(g.exec(me.id, { k: 'ruf', p: pol.id }) === '', 'der Hilferuf geht an alle Verbündeten'); run(g, 60); ok(g.atWar(ita, pol) && me.bit[0].ans === 1, 'der Verbündete zieht mit in den Krieg: ' + (me.bit[0].why || 'ja'));
  ok(g.exec(me.id, { k: 'bitt', p: pol.id, g: 'hilf', z: ita.id }) !== '', 'einen Feind kann man nicht bitten');
  g.exec(me.id, { k: 'break', p: ita.id }); ok(g.betrayer(me), 'wer ein Bündnis bricht, gilt als Verräter'); ok(/verraten/.test(g.bittMind(me, ita, 'sperr', pol)) && /verraten/.test(g.dealMind(me, ita, 'oel', true, false)), 'danach gibt es weder Hilfe noch Verträge');
}
{ // ---------- a person is asked
  const { g, me, pol, ita } = start(); pol.type = PT.NATION; g.declareWar(pol, ita); g.askBitt(pol, me, 'hilf', ita, true); ok(me.bitAsk.length === 1, 'du wirst um Hilfe gebeten');
  ok(g.exec(me.id, { k: 'bittans', id: me.bitAsk[0].id, y: 1 }) === '' && g.atWar(me, ita) && !me.bitAsk.length, 'Ja: du bist dabei'); ok(pol.bit[0].ans === 1 && g.relation(pol, me) > 20, 'und er mag dich dafür');
}
{ // ---------- top chip works
  const { g, me, pol, ita } = start(), T = G.TOP, f = me.units.find((u) => u.type === UT.FACTORY), sam = me.units.find((u) => u.type === UT.SAM), f2 = ita.units.find((u) => u.type === UT.FACTORY);
  ok(g.topOn(), 'Spitzen-Chips sind an'); f.prod = 'elek'; ok(/Forschung/.test(g.topWhy(me, f)), 'ohne Forschung: ' + g.topWhy(me, f));
  g.techDone(me, 'Lchip1'); g.techDone(me, 'Lchip2'); ok(!g.topWhy(me, f), 'mit Forschung, Stufe 15 und Gold geht es ' + g.topWhy(me, f)); const g0 = me.gold;
  ok(g.exec(me.id, { k: 'top', s: f.id }) === '' && f.top > 0 && Math.abs(g0 - me.gold - T.cost) < 1, 'das erste Werk der Welt kostet ' + G.fmt(T.cost));
  f2.prod = 'elek'; g.techDone(ita, 'Lchip1'); g.techDone(ita, 'Lchip2'); ok(/zweite/.test(g.topWhy(ita, f2)), 'das zweite: ' + g.topWhy(ita, f2));
  me.st = { oel: 1e9, stahl: 1e9, elek: 1e9 }; ok(!g.canUpgrade(me, sam) || /Spitzen/.test(g.upWhy(me, sam)), 'Stufe 10 der Flugabwehr braucht sie: ' + g.upWhy(me, sam)); run(g, 620); me.st.oel = 1e9; ok(me.tc > 1.5 && me.tc < 2.6, 'nach einer Minute sind es ' + me.tc.toFixed(1));
  me.tc = 3; ok(!/Spitzen/.test(g.upWhy(me, sam)), 'mit Chips geht es'); me.gold = 5e9; const lv = sam.level; g.upgrade(me, sam); ok(sam.level > lv - 1 && me.tc < 3, 'und kostet einen');
  me.tc = 6; ita.gold = 5e9; const m0 = me.gold, a = g.askBitt(ita, me, 'chip', null); ok(a === '' && me.bitAsk.some((e) => e.g === 'chip'), 'Italien fragt danach ' + a); g.exec(me.id, { k: 'bittans', id: me.bitAsk[0].id, y: 1 }); ok(ita.tc === T.pack && me.tc === 6 - T.pack && me.gold > m0 + T.price, 'Ja: zwei Chips weg, ' + G.fmt(me.gold - m0) + ' Gold mehr');
  g.captureUnit(f, pol); ok(f.owner === pol && f.top > 0 && g.topList()[0].p === pol, 'erobert arbeitet es für den Eroberer'); f.level = 3; run(g, 12); ok(!f.top && !g.topList().length, 'zerbombt ist es für alle weg');
  // the strongest plane
  for (const id of ['Ltarnb1', 'Ltarnb2', 'Ltarnb3']) if (G.TECH_BY[id]) g.techDone(me, id); me.tc = 0; ok(g.bestMk(me, UT.STEALTH) === 3 && g.buyMk(me, UT.STEALTH) === 2, 'ohne Chips kauft man die B-2, nicht die B-21'); me.tc = 2; ok(g.buyMk(me, UT.STEALTH) === 3, 'mit zwei die B-21');
}
{ // ---------- why
  const { g, me, pol, ita } = start(); g.declareWar(me, pol); const port = me.units.find((v) => v.type === UT.PORT); 
  const w = ship(g, pol, 150, 100, 0); run(g, 12); ok(g.eng[0].o === pol.id, 'Polen hält die Enge');
  const s = g.newUnit(UT.TRADE, me, 110 * g.W + 150), d = ita.units.find((v) => v.type === UT.PORT); s.path = Int32Array.from(Array.from({ length: 30 }, (_, k) => (110 - k) * g.W + 150)); s.pi = 0; s.home = port.tile; s.dstPort = d; s.gold = 3e6; s.kind = 0; s.hits = 1; s.captured = false; g.addUnit(s); run(g, 20);
  ok(s.owner === pol || s.captured || !s.active, 'dein Frachter kommt nicht durch'); run(g, 20); const c = me.wy && me.wy['cut:' + pol.id]; ok(c && c[0] > 0 && Math.abs(c[1] - 150) < 20, 'was Polen kapert, steht mit Ort da'); void w;
  const at = { a: me, b: pol, tid: pol.id, wy: [2.4, 0.5, 0, 0, 0], troops: 1, lost: 1 }; let v = ''; try { v = g.verdict(at); } catch (e) { v = 'X ' + e.message; } ok(v && v[0] !== 'X', 'ein gescheiterter Angriff sagt warum: ' + v);
  ok(!said(g, /undefined|NaN/), 'keine kaputten Texte');
}
process.exit(bad ? 1 : 0);
