// «Rework», gezeigte Wege der Schiffe (src/06r_fahrt.js), ohne Browser.
//   node test/fahrt.js
// Geprüft: der geglättete Weg behält seine Enden, führt nie über Land und bleibt nahe am Weg des Spiels; das Schiff
// springt nicht, dreht nie schneller, als es kann, und nickt auf einem schrägen Weg nicht hin und her.
'use strict';
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src');
globalThis.G = { UT: { WARSHIP: 2, TRADE: 3, BOAT: 4, TRANSPORT: 5 } }; (0, eval)(fs.readFileSync(path.join(src, '06q_flug.js'), 'utf8')); (0, eval)(fs.readFileSync(path.join(src, '06r_fahrt.js'), 'utf8'));
const F = G.Fahrt, bad = [], W = 200, H = 200, land = new Uint8Array(W * H), norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
for (let y = 60; y < 100; y++) for (let x = 40; x < 90; x++) land[y * W + x] = 1; for (let y = 120; y < 124; y++) for (let x = 100; x < 160; x++) land[y * W + x] = 1;
const walk = (pts) => { const o = [pts[0][1] * W + pts[0][0]]; for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [X, Y] = pts[i]; while (x !== X || y !== Y) { const l = Math.max(Math.abs(X - x), Math.abs(Y - y)), s = Math.min(Math.abs(X - x), Math.abs(Y - y)); const both = s * 3 >= l || (x + y) % 3 === 0; if (both || Math.abs(X - x) >= Math.abs(Y - y)) x += Math.sign(X - x); if (both || Math.abs(Y - y) > Math.abs(X - x)) y += Math.sign(Y - y); o.push(y * W + x); } } return o; };
const WAYS = { schräg: [[10, 10], [150, 55]], Insel: [[30, 50], [92, 50], [92, 105], [30, 110]], Kap: [[98, 100], [98, 126], [170, 126]], gerade: [[5, 5], [5, 190]], Kehre: [[10, 150], [80, 150], [12, 154]] };
let far = 0, sway = 0;
for (const name of Object.keys(WAYS)) {
  const p = walk(WAYS[name]), q = F.even(p, W, H, land, 4), n = p.length;
  if (q[0] !== p[0] % W || q[2 * n - 1] !== (p[n - 1] / W | 0)) bad.push(name + ': Enden verschoben');
  for (let i = 0; i < n; i++) { far = Math.max(far, Math.hypot(q[2 * i] - p[i] % W, q[2 * i + 1] - (p[i] / W | 0))); if (land[Math.round(q[2 * i + 1]) * W + Math.round(q[2 * i])]) { bad.push(name + ': über Land'); break; } }
  for (const cls of [0, 1, 3]) for (const fps of [60, 20]) {
    const g = { W: W, H: H, S: 1, ticks: 0, pace: 1, map: { land: land } }, u = { type: 2, cls: cls, path: p, pi: 0, tile: p[0], mv: 0, st: 0, sr: 0.5, x: 0, y: 0, px: 0, py: 0 }, max = 1.6 * 1.5 * 5 / [2.4, 3.6, 2.8, 4.2][cls]; let last = null, flips = 0, dir = 0, now = 1000;
    for (let i = 0; i < n * 2 / 0.5 * (fps / 20) && u.pi < n - 1; i++) {
      now += 1000 / fps; const f = i / fps * 5; u.pi = Math.min(n - 1, Math.floor(f)); u.tile = p[u.pi]; u.mv = f - u.pi; u.sr = 0; F.pose(g, u, 0, now); if (!isFinite(u.vx + u.vy + u.va)) { bad.push(name + ': keine Zahl'); break; }
      if (last) { const d = Math.hypot(u.vx - last[0], u.vy - last[1]), t = norm(u.va - last[2]); if (d > 5 / fps * 3.2 + 0.05) { bad.push(name + ' Klasse ' + cls + ': Sprung ' + d.toFixed(2)); break; } if (Math.abs(t) * fps > max * 1.05) { bad.push(name + ' Klasse ' + cls + ': dreht zu schnell'); break; } if (Math.abs(t) * fps > 0.12) { const s = Math.sign(t); if (dir && s !== dir) flips++; dir = s; } }
      last = [u.vx, u.vy, u.va];
    }
    if (name === 'schräg' || name === 'gerade') { sway = Math.max(sway, flips); if (flips > 1) bad.push(name + ' Klasse ' + cls + ': nickt ' + flips + '-mal'); }
  }
}
// Transportschiffe: straff gezogen, nie über Land, höchstens TAUT und der Radius neben dem Weg, langes Zickzack fast gerade
{
  const p = walk([[4, 20], [44, 20], [64, 40], [104, 40], [124, 20], [164, 20], [184, 40]]), n = p.length, turn = (q) => { let s = 0, a0; for (let i = 3; i < n; i++) { const a = Math.atan2(q[2 * i + 1] - q[2 * i - 5], q[2 * i] - q[2 * i - 6]); if (a0 !== undefined) s += Math.abs(norm(a - a0)); a0 = a; } return s; };
  const old = turn(F.even(p, W, H, land, 4)), q = F.even(p, W, H, land, F.CALM, 12), t = turn(q); if (t > old * 0.5) bad.push('Zickzack kaum ruhiger: ' + t.toFixed(2) + ' statt ' + old.toFixed(2));
  for (const name of Object.keys(WAYS)) { const w = walk(WAYS[name]), e = F.even(w, W, H, land, F.CALM, F.TAUT); for (let i = 0; i < w.length; i++) { if (land[Math.round(e[2 * i + 1]) * W + Math.round(e[2 * i])]) { bad.push(name + ': Transportschiff über Land'); break; } if (Math.hypot(e[2 * i] - w[i] % W, e[2 * i + 1] - (w[i] / W | 0)) > F.TAUT + F.CALM) { bad.push(name + ': Transportschiff zu weit weg'); break; } } }
}
// Truppenboot: kommen die Ticks in Schüben (Ruckler, Spiel übers Netz), liegt es trotzdem am Strand, wenn das Land wechselt
{
  const p = walk([[10, 10], [150, 55]]), n = p.length, WAIT = 15;
  for (const burst of [1, 5, 10]) {
    const g = { W: W, H: H, S: 1, ticks: 0, pace: 1, eco: true, map: { land: land } }, u = { type: G.UT.TRANSPORT, path: p, pi: 0, tile: p[0], mv: 0, st: 0, sr: 1, x: 0, y: 0, px: 0, py: 0 }; let now = 1000, left = WAIT;
    while (left > 0) {
      for (let i = 0; i < burst && left > 0; i++) { g.ticks++; if (u.pi < n - 1) { u.pi++; u.tile = p[u.pi]; u.st = g.ticks; } else left--; }
      for (let i = 0; i < 6 * burst; i++) { now += 100 / 6; F.pose(g, u, 0, now); }
    }
    const d = Math.hypot(u.vx - p[n - 1] % W, u.vy - (p[n - 1] / W | 0)); if (d > 1.5) bad.push('Truppenboot bei Schüben von ' + burst + ' Ticks noch ' + d.toFixed(1) + ' Felder vom Strand');
  }
}
if (far > 4) bad.push('Weg ' + far.toFixed(1) + ' Felder daneben');
console.log('höchstens ' + far.toFixed(2) + ' Felder neben dem Weg, Wechsel der Drehrichtung auf schrägem Weg ' + sway);
if (bad.length) { console.error('FEHLER (' + bad.length + '):\n' + [...new Set(bad)].slice(0, 20).join('\n')); process.exit(1); }
console.log('OK');
