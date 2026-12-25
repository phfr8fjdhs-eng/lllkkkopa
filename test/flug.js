// Version «Pixel», Schalter «Rework»: die gezeigten Flugwege (src/06q_flug.js).
//   node test/flug.js
// Geprüft: der kürzeste Weg mit Kurven (Dubins) endet am Ziel in der richtigen Richtung; jeder Flug (Bomber, Tarnbomber,
// Drohne, Frachtflugzeug) fliegt ohne Sprung und ohne Kehre auf der Stelle, steht am Start und bei der Landung fast
// still, ist am Boden auf Bahn oder Deck und über dem Ziel genau dort, wo die Bombe fällt; Raketen starten langsam.
'use strict';
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src');
const UT = { SILO: 1, WARSHIP: 2, FIGHTER: 23, BOMBER: 24, STEALTH: 25, RECON: 26, CARGO: 27 };
globalThis.G = { UT: UT, OBEN_FNS: [], PixWorld: { K: () => 10, placeOf: () => null } };
for (const f of ['06n_oben.js', '06o_orte.js', '06q_flug.js']) (0, eval)(fs.readFileSync(path.join(src, f), 'utf8'));
const F = G.Flug, bad = [], norm = (a) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
let q = 7; const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647;
// the arcs reach their end
for (let i = 0; i < 4000; i++) {
  const a = { x: 0, y: 0, h: rnd() * 6.283 }, b = { x: (rnd() - 0.5) * 60, y: (rnd() - 0.5) * 60, h: rnd() * 6.283 }, r = 1 + rnd() * 9, d = F.dubins(a, b, r); let { x, y, h } = a;
  for (const [k, l] of [[d[0], d[1] * r], [0, d[2] * r], [d[3], d[4] * r]]) { if (!k) { x += Math.cos(h) * l; y += Math.sin(h) * l; } else { const h2 = h + k * l / r; x += k * r * (Math.sin(h2) - Math.sin(h)); y -= k * r * (Math.cos(h2) - Math.cos(h)); h = h2; } }
  if (Math.hypot(x - b.x, y - b.y) > 1e-3 || Math.abs(norm(h - b.h)) > 1e-3) { bad.push('Kurve ' + i + ' endet falsch'); break; }
}
let flights = 0, worstTurn = 0;
for (const type of [UT.BOMBER, UT.STEALTH, UT.RECON, UT.CARGO]) for (const ship of [false, true]) for (const [dx, dy] of [[60, 8], [-90, 40], [10, -140], [-25, -12], [200, 5]]) {
  if (type === UT.CARGO && ship) continue;
  const f = ship ? { id: 1, type: UT.WARSHIP, cls: 3, active: true, x: 300, y: 300, vx: 300, vy: 300, va: 0.7 } : { id: 1, type: UT.SILO, cls: 1, active: true, level: 20, x: 300, y: 300 };
  const g = { S: 1, W: 1000, structAt: new Map([[300 * 1000 + 300, f]]) }, p = { units: [f] }, u = { type: type, owner: p, home: type === UT.CARGO ? undefined : 1, sx: 300, sy: 300, dx: 300 + dx, dy: 300 + dy, prog: 0, speed: 1.4, leg: type === UT.CARGO ? undefined : 0 };
  if (type === UT.CARGO) g.structAt.set((300 + dy) * 1000 + 300 + dx, { type: UT.SILO, cls: 1, level: 10, x: 300 + dx, y: 300 + dy, active: true });
  u.dist = Math.hypot(dx, dy); const name = type + (ship ? ' Träger ' : ' Platz ') + dx + ',' + dy; let last = null, step = 0, v0 = 0, now = 0;
  for (let leg = 0; leg < (type === UT.CARGO ? 1 : 2); leg++) {
    if (leg) { u.leg = 1; u.sx = u.dx; u.sy = u.dy; u.dx = 300; u.dy = 300; u.prog = 0; }
    const N = u.dist / u.speed, M = 6;
    for (let i = 0; i <= N * M; i++) {
      const t = Math.floor(i / M), al = i / M - t; u.prog = t * u.speed / u.dist; now += 1000 / 60; if (ship) { f.vx += 0.002; f.va += 0.0004; }
      const o = F.plane(g, u, al, now); if (!isFinite(o.x + o.y + o.a + o.up + o.dn)) { bad.push(name + ': keine Zahl'); break; }
      if (last) { const d = Math.hypot(o.x - last.x, o.y - last.y), t2 = Math.abs(norm(o.a - last.a)); if (d > u.speed / M * 2.6) { bad.push(name + ': Sprung ' + d.toFixed(2) + ' bei ' + (i / M / N).toFixed(2) + ' Weg ' + leg); break; } worstTurn = Math.max(worstTurn, t2); if (t2 > 0.22) { bad.push(name + ': dreht ' + t2.toFixed(2) + ' in einem Bild bei ' + (i / M / N).toFixed(2) + ' Weg ' + leg); break; } step = d; if (i === 2 && !leg) v0 = d; }
      last = o;
    }
    u.prog = 1; const e = F.plane(g, u, 0, now);
    if (!leg && type !== UT.CARGO && Math.hypot(e.x - u.dx, e.y - u.dy) > 0.01) bad.push(name + ': nicht über dem Ziel');
    if ((leg || type === UT.CARGO) && (e.dn > 0.01 || step > u.speed / 6 * 0.3)) bad.push(name + ': landet nicht ruhig (' + step.toFixed(3) + ', Höhe ' + e.dn.toFixed(2) + ')');
    if (!leg && v0 > u.speed / 6 * 0.35) bad.push(name + ': startet nicht aus dem Stand ' + v0.toFixed(3));
  }
  flights++;
}
{ const u = { dist: 200, speed: 3 }; let l = 0; for (let p = 0; p <= 1.0001; p += 0.002) { const v = F.rise(u, p); if (v < l - 1e-9) { bad.push('Rakete fliegt rückwärts bei ' + p.toFixed(2)); break; } l = v; } if (Math.abs(l - 1) > 0.01 || F.rise(u, 0.02) > 0.01) bad.push('Rakete: Start ' + F.rise(u, 0.02) + ', Ende ' + l); }
console.log(flights + ' Flüge, grösste Drehung in einem Bild ' + (worstTurn * 57.3).toFixed(1) + '°');
if (bad.length) { console.error('FEHLER (' + bad.length + '):\n' + bad.slice(0, 20).join('\n')); process.exit(1); }
console.log('OK');
