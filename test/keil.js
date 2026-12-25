// Thrusts («Keil», «Abschnitt») in «Langes Spiel», with and without «Stücke 4×4» (23.12.2026: with cells a wedge took
// two cells and then stood for good, its troops tied up; without them it could stop just before the goal).
// The map of scene 244: a strong thrust must reach its goal and until then never stand longer than STILL
// ticks. Also how long the way-finding takes (the preview asks for it while the arrow is drawn).
//   node test/keil.js [srcordner]      (another folder of sources: to compare with an older state)
const path = require('path'), src = path.resolve(process.argv[2] || path.join(__dirname, '..', 'src'));
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js', '03d_level.js']) require(path.join(src, f));
require(path.join(__dirname, '..', 'src', '03e_neu.js'));
const G = globalThis.G, STILL = 60, L0 = G.NEUES.find((x) => x.n === 244);
let bad = 0;
for (const zellen of [false, true]) for (const rough of [2, 14]) for (const mode of [2, 1]) {
  const L = Object.assign({}, L0, { map: Object.assign({}, L0.map, { rough: rough }), zellen: zellen, loop: null });
  G.levelDef = ((o) => (n) => (n === 244 ? L : o(n)))(G.levelDef);
  const g = new G.Game(G.levelMap(L), { seed: 2244, level: 244, bots: 0, nations: false, lang: true, zellen: zellen, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] });
  while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human, foe = g.lv.foes[0], goal = 80 * g.W + 158;
  const t0 = process.hrtime.bigint(); let r = null;
  for (let i = 0; i < 20; i++) r = g.thrustRoute(me, foe.id, goal, g.thrustWidth(mode), 80 * g.W + 106);
  const ms = Number(process.hrtime.bigint() - t0) / 2e7, est = g.thrustEstimate(me, r, me.troops * 0.5);
  let h = 0; for (const t of r.path) h = (Math.imul(h, 31) + t) | 0; for (const t of Array.from(r.lane).sort((a, b) => a - b)) h = (Math.imul(h, 31) + t + Math.round(r.dist.get(t) * 1000)) | 0;
  const at = g.attack(me, foe.id, me.troops * 0.5, -1, goal, mode, 80 * g.W + 106);
  if (!at) console.log('kein Angriff:', g.attackWhy, g.phase);
  let last = g.ticks, was = 0, still = 0, n = 0;
  while (at && at.active && !at.reached && ++n < 3000) { g.tick(); if ((at.taken || 0) !== was) { was = at.taken; last = g.ticks; } still = Math.max(still, g.ticks - last); }
  const ok = at && at.reached && still <= STILL;
  if (!ok) bad++;
  console.log((ok ? 'ok   ' : 'FEHLER ') + (mode === 2 ? 'Keil     ' : 'Abschnitt') + (zellen ? ' 4×4 ' : ' Feld') + ' rau ' + rough + ' | Ziel ' + (at && at.reached ? 'nach ' + (n / 10).toFixed(0) + ' s' : 'nicht erreicht') + ', genommen ' + was + ', längster Stillstand ' + still + ' Takte | Vorschau ' + Math.round(est.reach * 100) + ' % in ' + est.secs + ' s | Weg ' + r.path.length + ' Felder, ' + ms.toFixed(1) + ' ms, #' + (h >>> 0).toString(36));
}
// 25.12.2026 (Lenno: «the wedge just stays there though I have lost the land it hangs on»; «much too wide»): how wide a
// wedge really is, and that it ends within 3 s once the land behind it is lost, but not when only a part of it is
for (const zellen of [false, true]) for (const cut of ['ganz', 'Rand']) for (const share of [0.5, 0.05]) {
  G.LANG.guard = share < 0.2 ? 1e9 : 5; G.LANG.guardSolo = share < 0.2 ? 1e9 : 10;   // (25.12.2026: the home guard would melt the small one before the land is cut)
  const L = Object.assign({}, L0, { zellen: zellen, loop: null });
  G.levelDef = ((o) => (n) => (n === 244 ? L : o(n)))(G.levelDef);
  const g = new G.Game(G.levelMap(L), { seed: 2244, level: 244, bots: 0, nations: false, lang: true, zellen: zellen, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] });
  while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human, foe = g.lv.foes[0], W = g.W, old = g.owner.slice(), at = g.attack(me, foe.id, me.troops * share, -1, 80 * W + 158, 2, 80 * W + 106);
  for (let i = 0; i < 100 && at.active; i++) g.tick();
  let wide = 0; for (let x = 112; x < 118; x++) { let c = 0; for (let y = 0; y < g.H; y++) if (g.owner[y * W + x] === me.id && old[y * W + x] !== me.id) c++; wide = Math.max(wide, c); }
  const was = at.active;
  for (let y = 0; y < g.H; y++) for (let x = cut === 'ganz' ? 85 : 100; x < 116; x++) if (g.owner[y * W + x] === me.id && (cut === 'ganz' || y > 90)) g.conquer(foe, y * W + x);
  let n = 0; while (at.active && n < 60) { g.tick(); n++; }
  const ok = was && wide > 0 && wide <= (zellen ? 12 : 7) && (cut === 'ganz' ? !at.active && n <= 30 : at.active || at.reached);
  if (!ok) bad++;
  console.log((ok ? 'ok   ' : 'FEHLER ') + 'Keil' + (zellen ? ' 4×4 ' : ' Feld') + ' mit ' + share * 100 + ' % Truppen, ' + wide + ' Felder breit, Land verloren: ' + cut + ' | ' + (at.active ? 'läuft weiter' : 'zu Ende nach ' + (n / 10) + ' s'));
}
console.log(bad ? bad + ' nicht gut' : 'alles gut');
process.exitCode = bad ? 1 : 0;
