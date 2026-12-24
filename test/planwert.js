// «Langes Spiel»: is a planned attack worth it against a whole front (24.12.2026)? The same army against the
// same neighbour, early and late (G.LANG.rampFrom, rampSpan): tiles taken, own and foreign losses, gold.
//   node test/planwert.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '03d_level.js', '03e_neu.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, S = G.levelShape;
const TICKS = 1200;
function run(late, kind) {
  const def = { n: 999, title: 'x', lang: true, zellen: true, show: true, map: { w: 320, h: 200, seed: 5, shapes: [S.rect(4, 4, 316, 196)] }, me: { x: 80, y: 100, box: [0, 0, 160, 200], troops: 400000, gold: 5e7, build: [[UT.CITY, 80, 100, 6]] },
    foes: [{ name: 'V', x: 240, y: 100, box: [160, 0, 320, 200], troops: 400000, build: [[UT.CITY, 240, 100, 6]] }], allow: [], quest: { text: '', check: () => ({ ok: false, prog: 0, line: '' }) } };
  G.NEUES.unshift(def);   // (found by its number)
  const m = G.levelMap(def), g = new G.Game(m, { seed: 5, lang: true, level: 999, bots: 0, nations: false, zellen: true, kampf: 'grenzland', bahn: true, hafen: true });
  g.setup([{ name: 'M', color: 0 }]);
  G.NEUES.shift();
  for (let i = 0; i < 300 && g.phase !== 'play'; i++) g.tick();
  const ramp = late ? 1 : 0; g.langRamp = () => ramp;   // (a level has no ramp of its own)
  const me = g.human, f = g.players.find((p) => p && p.name === 'V');
  for (let i = 0; i < 1300; i++) g.tick();   // both dug in and evened out
  me.troops = f.troops = 2e6; me.gold = 5e7;
  const W = g.W, goals = kind === 'front' ? [] : kind === 1 ? [100 * W + 200] : [60 * W + 200, 100 * W + 200, 140 * W + 200], t0 = me.tiles, g0 = me.warSum || 0;
  g.troopGrowth = () => 0;   // (only the war changes the numbers)
  if (kind === 'front') g.attack(me, f.id, 1.2e6, -1, -1, 0);
  else { me.prep = goals.map((t) => ({ t: t, at: g.ticks - G.LANG.prepTicks })); g.exec(me.id, { k: 'off', r: 0.6, list: goals.map((t) => ({ t: t, w: 2, s: -1 })) }); }
  for (let i = 0; i < TICKS; i++) g.tick();
  let out = 0; for (const a of me.out) if (a.active) out += a.troops;
  return { won: me.tiles - t0, lost: Math.round((2e6 - me.troops - out) / 1e4), foe: Math.round((2e6 - f.troops) / 1e4), gold: ((me.warSum || 0) - g0) / 1e6 };
}
const R = {};
for (const late of [0, 1]) for (const k of ['front', 1, 3]) {
  const r = R[late + ':' + k] = run(late, k);
  console.log((late ? 'spät ' : 'früh ') + (k === 'front' ? 'ganze Front       ' : k + (k === 1 ? ' Pfeil,  bereit  ' : ' Pfeile, bereit  ')), 'Land +' + r.won, '| verloren ' + r.lost + 'K', '| er verliert ' + r.foe + 'K | pro 1000 Felder ' + (r.lost * 1000 / Math.max(1, r.won)).toFixed(1) + 'K', '| Krieg ' + r.gold.toFixed(1) + 'M Gold');
}
const per = (r) => r.lost / Math.max(1, r.won), ok = per(R['1:3']) < 0.6 * per(R['1:front']) && R['1:3'].won > R['1:front'].won;
console.log((ok ? 'ok   ' : 'FAIL ') + 'spät: drei vorbereitete Pfeile sind viel besser als die ganze Front');
process.exit(ok ? 0 : 1);
