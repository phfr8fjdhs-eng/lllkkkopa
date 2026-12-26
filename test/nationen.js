// «Rework»: the nations spend with a plan (src/05_ai.js: plan, fleet, blows; 25.12.2026). The map of scene 292,
// once for every leaning, five minutes from minute 30 on with a good income: do they own many kinds of things
// instead of many of one, upgrade, spend what they get, and does the fleet sail together?
//   node test/nationen.js          (a whole round on the Earth: test/land.js)
const path = require('path');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '03d_level.js', '03e_neu.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(__dirname, '..', 'src', f));
const G = globalThis.G, UT = G.UT, L0 = G.levelDef(292), old = G.levelDef;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FEHLT ') + t); if (!c) bad++; };
const NAME = ['Land', 'Meer', 'Luft', 'Raketen', 'Handel'], SHIP = ['Zerstörer', 'Schlachtschiff', 'U-Boot', 'Träger'];
const kind = (u) => u.type === UT.WARSHIP ? SHIP[u.cls || 0] : u.type === UT.SILO ? (u.cls ? 'Flugplatz' : 'Silo') : u.type === UT.SAM ? ['Flugabwehr', 'Raketenabwehr', 'Radar'][u.cls || 0] : u.type <= UT.CLOAK ? G.UNAME[u.type] : '';
function run(lean, war, rework) {
  const L = Object.assign({}, L0, { loop: null, events: [] }); G.levelDef = (n) => (n === 292 ? L : old(n));
  const g = new G.Game(G.levelMap(L), { seed: 2292 + lean, level: 292, bots: 0, nations: false, lang: true, rework: rework, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] }); g.langEarly = G.LANG.nukeFrom[UT.ATOM];
  const p = g.lv.foes[0], a = p.ai; a.lean = lean; a.skip = {}; p.gold = 3e6;
  let most = 0, together = 0, shots = {}, sum = 0; const seen = new Set();
  for (let i = 0; i < 3000 && p.alive; i++) {
    p.gold += 3500;   // 2.1M a minute
    if (war) { a.foe = g.human.id; a.foeT = g.ticks; } else a.foe = 0;
    g.tick(); g.fx.length = 0; g.events.length = 0;
    if (i > 1500) most = Math.max(most, p.gold);
    if (i % 50 === 0) { sum = (Math.imul(sum, 31) + Math.floor(p.gold) + p.units.length * 7) | 0; if (p.units.filter((u) => u.fol).length) together++; }
    for (const u of g.nukes) if (u.owner === p && !seen.has(u.id)) { seen.add(u.id); shots[G.UNAME[u.type].replace('\u00AD', '')] = (shots[G.UNAME[u.type].replace('\u00AD', '')] || 0) + 1; }
  }
  const n = {}; let lv = 0, st = 0;
  for (const u of p.units) { const k = kind(u); if (k) { n[k] = (n[k] || 0) + 1; if (u.type <= UT.CLOAK) { st++; lv += u.level; } } }
  return { n: n, lv: lv, st: st, most: most, together: together, shots: shots, sum: sum, ships: g.players[p.id].cnt[UT.WARSHIP], g: g, p: p };
}
const show = (r) => Object.keys(r.n).sort((a, b) => r.n[b] - r.n[a]).map((k) => k + ' ' + r.n[k]).join(', ') + ' | Stufen ' + r.lv + ' auf ' + r.st + ' Gebäuden | höchstens ' + (r.most / 1e6).toFixed(1) + ' Mio | ' + JSON.stringify(r.shots);
const all = [];
for (const war of [true, false]) for (let l = 0; l < 5; l++) {
  const r = run(l, war, true), k = Object.keys(r.n), top = Math.max.apply(null, k.filter((x) => x !== G.UNAME[UT.DEFENSE]).map((x) => r.n[x]));
  all.push(r); console.log(NAME[l] + (war ? ' im Krieg: ' : ' im Frieden: ') + show(r));
  ok(k.length >= 7, k.length + ' Arten'); ok(top <= 8, 'von keiner mehr als 8 (' + top + ')'); ok(r.lv >= r.st * 1.25, 'baut aus'); ok(r.most < 16e6, 'hortet kein Gold');
}
ok(all[1].n['Träger'] >= 1 && all[2].n['Träger'] >= 1, 'Meer und Luft haben einen Träger');
ok(all.slice(0, 5).every((r) => Object.keys(r.shots).length), 'im Krieg greifen alle aus der Ferne an');
ok(all.slice(5).every((r) => !Object.keys(r.shots).some((k) => k !== 'Abfangjäger')), 'im Frieden nicht');
ok(all[1].together > 20, 'die Flotte fährt zusammen');
ok(run(1, true, true).sum === all[1].sum, 'zweimal gleich');
const aus = run(1, true, false); ok(!aus.n['Träger'] && !aus.n.Radar && aus.p.ai.lean === 1 && !aus.p.ai.purseT, 'ohne «Rework» plant sie nicht');
console.log(bad ? bad + ' nicht gut' : 'alles gut'); process.exitCode = bad ? 1 : 0;
