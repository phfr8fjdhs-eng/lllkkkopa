// Pockets in «Langes Spiel» (plan 3, step 2, doku/plan-3-spielregeln.md): who gets a cut-off piece,
// and how fast it falls.
//
// A blob of land on the world map, from west to east: X, Y, and the main body of P. On the border
// between X and Y lies a piece of P, cut off: X around it on three sides, Y along one short side.
// Y attacks P's main body with a large direction attack (not the pocket). Measured per combat system: when the
// piece starts to fall and when it is gone, how much of it X, Y and P hold over time, and whether
// any tile went to one who did not border it when it fell.
//   node test/kessel.js [grenzland|grenzen]
// Fails when a tile goes to one not next to it, when Y (the big attack, short side) gets more than a
// third of it, or when the pocket (3020 tiles) falls within one second. The rule: fallPocket and
// tickFall in src/03_game.js (G.LANG.pocketShare, pocketAll).
const path = require('path');
const src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(src, f));
const G = globalThis.G;
const KAMPF = process.argv[2] ? [process.argv[2]] : ['grenzland', 'grenzen'];

function run(map, kampf) {
  const g = new G.Game(map, { seed: 11, bots: 0, difficulty: 1, spawnTicks: 10, lang: true, kampf: kampf });
  g.setup({ name: 'Zuschauer', color: [220, 60, 50] });
  const h = g.human, W = g.W, N = g.N, land = map.land;
  let seed = -1;
  for (let r = 0; r < 400 && seed < 0; r++) { const t = Math.round(g.H * 0.3) * W + Math.round(W * 0.72) + r; if (land[t] && g.canSpawnAt(t)) seed = t; }
  g.spawn(h, seed);
  while (g.phase !== 'play') g.tick();
  for (const p of g.players) if (p) p.ai = null;
  g.troopGrowth = function () { return 0; };
  g.immuneUntil = 0;
  const nat = g.players.filter((p) => p && p.alive && p.type === G.PT.NATION), X = nat[0], Y = nat[1], P = nat[2];
  // the blob, west to east: 45 % X, 25 % Y, 30 % P
  const n = 36000, seen = new Uint8Array(N), q = [seed];
  seen[seed] = 1;
  for (let i = 0; i < q.length && q.length < n; i++) {
    const t = q[i];
    for (const m of [t - 1, t + 1, t - W, t + W]) if (m >= 0 && m < N && land[m] && !seen[m] && q.length < n) { seen[m] = 1; q.push(m); }
  }
  q.sort((a, b) => (a % W) - (b % W) || a - b);
  for (let t = 0; t < N; t++) if (g.owner[t] && !seen[t]) g.relinquish(t);
  const xs = q[Math.round(n * 0.45)] % W;          // the first column of Y
  let y0 = 1e9, y1 = -1;
  for (const t of q) { const y = (t / W) | 0; if (t % W === xs) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const ym = Math.round((y0 + y1) / 2), pocket = new Set();
  for (let i = 0; i < q.length; i++) {
    const t = q[i], x = t % W, y = (t / W) | 0, who = x < xs ? X : i < n * 0.7 ? Y : P;
    // the pocket: 60 × 50 tiles of X next to the border with Y; Y's column next to it stays Y's
    if (who === X && x >= xs - 60 && x < xs && Math.abs(y - ym) <= 25) { g.conquer(P, t); pocket.add(t); } else g.conquer(who, t);
  }
  for (const p of g.players) if (p && p.alive && !p.tiles) g.kill(p);
  if (h.alive) for (const t of [...Array(N).keys()].filter((t) => g.owner[t] === h.id)) g.relinquish(t);
  X.troops = 300000; Y.troops = 3000000; P.troops = 300000;
  for (const p of [X, Y, P]) { let s = 0; for (const c of p.post.cells.values()) { c.u = c.n; s += c.u; } p.post.H = s; }
  // Y's big attack on P's main body: a direction attack at their common border, so that it does not
  // eat the pocket by the way (a whole-front attack would take the pocket's tiles next to Y as well:
  // a fight, not a pocket falling)
  let tile = -1, far = -1;
  for (const b of Y.border) for (const m of [b - 1, b + 1, b - W, b + W]) if (g.owner[m] === P.id && !pocket.has(m) && m % W - xs > far) { far = m % W - xs; tile = m; }
  g.attack(Y, P.id, 2000000, -1, tile, 3);
  let touchY = 0;
  for (const t of pocket) for (const m of [t - 1, t + 1, t - W, t + W]) if (g.owner[m] === Y.id) { touchY++; break; }
  const yAt = Y.out.find((a) => a.active);
  if (process.env.DIAG) console.log('   Kessel-Felder neben Y: ' + touchY + ', Angriff von Y: ' + (yAt ? Math.round(yAt.troops) : 'keiner') + ', xs ' + xs);
  // every tile that changes hands out of the pocket: did the taker border it then?
  const conq = g.conquer.bind(g);
  let stray = 0;
  // (plan 5, cells: takeCell calls this per tile with noFix; the cell borders the taker if any tile of it does)
  const borders = (p, t) => { const x = t % W, y = (t - x) / W; return (x > 0 && g.owner[t - 1] === p.id) || (x < W - 1 && g.owner[t + 1] === p.id) || (y > 0 && g.owner[t - W] === p.id) || (y < g.H - 1 && g.owner[t + W] === p.id); };
  g.conquer = function (p, t, noFix) {
    if (!noFix && pocket.has(t) && g.owner[t] === P.id && p !== P) {
      let nb = borders(p, t);
      if (!nb && g.zell) { const C = G.CELL, x0 = t % W - (t % W) % C, y0 = ((t / W) | 0) - ((t / W) | 0) % C; for (let y = y0; y < y0 + C && !nb; y++) for (let x = x0; x < x0 + C && !nb; x++) nb = borders(p, y * W + x); }
      if (!nb) stray++;
    }
    return conq(p, t, noFix);
  };
  const count = () => { const c = { X: 0, Y: 0, P: 0, sonst: 0 }; for (const t of pocket) { const o = g.owner[t]; if (o === X.id) c.X++; else if (o === Y.id) c.Y++; else if (o === P.id) c.P++; else c.sonst++; } return c; };
  let first = -1, gone = -1, maxSec = 0;
  const hist = [], line = [];
  for (let i = 1; i <= 900 && gone < 0; i++) {
    g.tick(); g.dirtyN = 0; g.dirtyFlag.fill(0); g.events.length = 0;
    const c = count();
    hist.push(c.P);
    if (hist.length > 11) hist.shift();
    maxSec = Math.max(maxSec, hist[0] - c.P);
    if (first < 0 && c.P < pocket.size) first = i;
    if (c.P === 0) gone = i;
    if (i % 50 === 0 || gone === i) line.push((i / 10).toFixed(0) + ' s: P ' + c.P + ', X ' + c.X + ', Y ' + c.Y);
  }
  const c = count();
  return { kampf, size: pocket.size, first, gone, maxSec, c, stray, line, pAlive: P.alive };
}

require('./load.js')(G, 'welt').then((map) => {
  let bad = 0;
  for (const kampf of KAMPF) {
    const r = run(map, kampf);
    console.log(r.kampf + ': Kessel ' + r.size + ' Felder; fällt ab ' + (r.first < 0 ? '-' : (r.first / 10).toFixed(1) + ' s') + ', ganz weg ' + (r.gone < 0 ? 'nicht nach 90 s' : 'nach ' + (r.gone / 10).toFixed(1) + ' s') +
      '; höchstens ' + r.maxSec + ' Felder in 1 s; am Ende X ' + r.c.X + ', Y ' + r.c.Y + ', P ' + r.c.P + ', andere ' + r.c.sonst + '; an Nicht-Nachbarn: ' + r.stray);
    console.log('   ' + r.line.join(' | '));
    const big = r.size > 200;
    if (r.stray) { bad++; console.log('   FAIL: Felder an einen, der nicht angrenzte'); }
    if (r.c.Y > r.size / 3) { bad++; console.log('   FAIL: Y (grosser Angriff, kurze Seite) bekommt mehr als ein Drittel'); }
    if (big && r.maxSec >= r.size) { bad++; console.log('   FAIL: das grosse Stück fällt in einer Sekunde'); }
    if (r.gone < 0) { bad++; console.log('   FAIL: der Kessel fällt nicht'); }
  }
  console.log(bad ? bad + ' Abweichungen' : 'alles wie erwartet');
  process.exitCode = bad ? 1 : 0;
});
