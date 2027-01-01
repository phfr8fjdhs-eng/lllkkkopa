// «Rework», is a thing worth its money (doku/analyse-geld.md): for the same gold a newer ship is as good as the older ones or a
// little better, never far; its shots at the coast, carriers, bombers, the lines of the economy.
//   node test/preise.js
const path = require('path'), fs = require('fs');
const T = fs.readFileSync(path.join(__dirname, 'flotte.js'), 'utf8'), files = T.match(/for \(const f of (\[[^\]]*\])/)[1];
for (const f of eval(files)) require(path.join(__dirname, '..', 'src', f));
const G = globalThis.G, UT = G.UT; let bad = 0; const ok = (c, t) => { console.log((c ? 'ok     ' : 'FEHLER ') + t); if (!c) bad++; };
const L = { n: 9004, lang: true, show: true, map: G.NEUES.find((x) => x.n === 365).map, me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 1e10, build: [[UT.CITY, 60, 20, 6]] }, foes: [{ name: 'Süd', x: 150, y: 180, box: [0, 154, 300, 200], troops: 60000, gold: 1e10, build: [[UT.CITY, 60, 180, 6]] }], allow: ['city'], quest: () => ({ done: false, text: '' }) };
G.levelDef = () => L;
const start = (seed) => { const g = new G.Game(G.levelMap(L), { seed, level: 9004, bots: 0, nations: false, lang: true, rework: true, eco: true, kampf: 'grenzland' }); g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick(); for (const p of [g.human, g.lv.foes[0]]) { p.tech = {}; p.st = { oel: 1e9, stahl: 1e9, elek: 1e9 }; p.gold = 1e11; } g.langNationTech = () => {}; g.langEarly = 1e6; g.declareWar(g.human, g.lv.foes[0]); return g; };
// n ships of model a against m of model b: 1 won, 0 lost; also what is left of the winner
const fight = (cls, a, n, b, m, seed) => {
  const g = start(seed), me = g.human, foe = g.lv.foes[0], flip = seed % 2, r = G.SHIP_CLASS[cls].range * g.S * g.reach * 0.45, A = [], B = [];
  const put = (l, p, k, mk, s) => { for (let i = 0; i < k; i++) { const u = g.lv.Q.ship(p, 150 + ((i % 8) - (Math.min(k, 8) - 1) / 2) * 7, 100 + s * (r / 2 + Math.floor(i / 8) * 6), cls); u.fit = ''; u.mk = mk; u.hp = g.shipFull(u); l.push(u); } };
  put(A, flip ? foe : me, n, a, -1); put(B, flip ? me : foe, m, b, 1);
  for (let i = 0; i < 3000; i++) { g.tick(); const x = A.some((u) => u.active), y = B.some((u) => u.active); if (!x || !y) return x ? 1 : y ? 0 : 0.5; } return 0.5;
};
const rate = (...x) => { let s = 0; for (let i = 0; i < 6; i++) s += fight(...x, 3 + i * 13); return s / 6; };
for (const cls of [0, 1]) for (let k = 2; k <= 5; k++) {
  const P = G.STUFEN.mk.ship[cls], f = P[k - 1] / P[k - 2]; let n = 5, m = Math.round(5 * f); const even = rate(cls, k, n, k - 1, m), more = rate(cls, k, n, k - 1, Math.round(5 * f * 1.35));
  ok(even >= 0.5 && more <= 0.5, G.modelName(G.modelLine(UT.WARSHIP, cls), k) + ': ' + n + ' gegen ' + m + ' vom Modell davor für gleiches Geld ' + Math.round(100 * even) + ' %, gegen ein Drittel mehr Geld ' + Math.round(100 * more) + ' %');
}
{ const g = start(1), h = g.human, per = (cls, k) => g.bombLv(h, UT.CRUISE, k, cls); g.techDone(h, 'Lseel1');
  ok([0, 1].every((c) => [2, 3, 4, 5].every((k) => per(c, k) > per(c, k - 1)) && per(c, 5) <= 2 * per(c, 1)), 'an der Küste nimmt jedes neuere Schiff mehr: ' + [1, 2, 3, 4, 5].map((k) => per(0, k) + '/' + per(1, k)).join(', '));
  const u = g.lv.Q.ship(h, 150, 90, 3), C = G.STUFEN.mk.ship[3], sl = [1, 2, 3].map((k) => { u.mk = k; return g.airSlots(u); }); ok(sl.every((s, i) => !i || s / C[i] > 0.8 * sl[i - 1] / C[i - 1]), 'Plätze auf Trägern: ' + sl.join(', ') + ' für ' + C.join(', ') + ' Mio');
  const pr = (t) => G.STUFEN.mk[t].map((c, i) => (c / g.bombLv(h, t, i + 1)).toFixed(1)); console.log('       Mio pro Stufe Schaden: Bomber ' + pr(23).join(', ') + ' | Tarnbomber ' + pr(24).join(', '));
  ok(G.TECH_BY.Lseel1.tier === 2 && g.techGold(h, 'Lseel1') < 5e7, 'Landziel-Raketen früh: ' + g.techGold(h, 'Lseel1') / 1e6 + ' Mio'); ok(g.techGold(h, 'Latom2') < g.techGold(h, 'Latom3') / 3, '«Schneller scharf» ' + g.techGold(h, 'Latom2') / 1e6 + ' Mio'); }
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
