// Version «Pixel», Schalter «Rework»: die gezeigten Flugwege (src/06q_flug.js).
//   node test/flug.js
// Geprüft: der kürzeste Weg mit Kurven (Dubins) endet am Ziel in der richtigen Richtung; jeder Flug (Bomber, Tarnbomber,
// Drohne, Frachtflugzeug) fliegt ohne Sprung und ohne Kehre auf der Stelle, steht am Start und bei der Landung fast
// still, ist am Boden auf Bahn oder Deck und über dem Ziel genau dort, wo die Bombe fällt; Raketen starten langsam.
'use strict';
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src');
const UT = { SILO: 1, WARSHIP: 2, FIGHTER: 23, BOMBER: 24, STEALTH: 25, RECON: 26, CARGO: 27 };
globalThis.G = { within: (v, a, b) => Math.max(a, Math.min(b, v)), UT: UT, OBEN_FNS: [], PixWorld: { K: () => 10, placeOf: () => null } };
for (const f of ['06n_oben.js', '06o_orte.js', '06q_flug.js']) (0, eval)(fs.readFileSync(path.join(src, f), 'utf8'));
const F = G.Flug, bad = [], norm = (a) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
let q = 7; const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647;
// the arcs reach their end
for (let i = 0; i < 4000; i++) {
  const a = { x: 0, y: 0, h: rnd() * 6.283 }, b = { x: (rnd() - 0.5) * 60, y: (rnd() - 0.5) * 60, h: rnd() * 6.283 }, r = 1 + rnd() * 9, d = F.dubins(a, b, r); let { x, y, h } = a;
  for (const [k, l] of [[d[0], d[1] * r], [0, d[2] * r], [d[3], d[4] * r]]) { if (!k) { x += Math.cos(h) * l; y += Math.sin(h) * l; } else { const h2 = h + k * l / r; x += k * r * (Math.sin(h2) - Math.sin(h)); y -= k * r * (Math.cos(h2) - Math.cos(h)); h = h2; } }
  if (Math.hypot(x - b.x, y - b.y) > 1e-3 || Math.abs(norm(h - b.h)) > 1e-3) { bad.push('Kurve ' + i + ' endet falsch'); break; }
}
let flights = 0, worstTurn = 0, worstHome = 0;
for (const type of [UT.BOMBER, UT.STEALTH, UT.RECON, UT.CARGO]) for (const ship of [false, true]) for (const [dx, dy] of [[60, 8], [-90, 40], [10, -140], [-25, -12], [200, 5]]) {
  if (type === UT.CARGO && ship) continue;
  const f = ship ? { id: 1, type: UT.WARSHIP, cls: 3, active: true, x: 300, y: 300, vx: 300, vy: 300, va: 0.7 } : { id: 1, type: UT.SILO, cls: 1, active: true, level: 20, x: 300, y: 300 };
  const g = { S: 1, W: 1000, structAt: new Map([[300 * 1000 + 300, f]]) }, p = { units: [f] }, u = { type: type, owner: p, home: type === UT.CARGO ? undefined : 1, sx: 300, sy: 300, dx: 300 + dx, dy: 300 + dy, prog: 0, speed: 1.4, leg: type === UT.CARGO ? undefined : 0 };
  if (type === UT.CARGO) g.structAt.set((300 + dy) * 1000 + 300 + dx, { type: UT.SILO, cls: 1, level: 10, x: 300 + dx, y: 300 + dy, active: true });
  u.dist = Math.hypot(dx, dy); const name = type + (ship ? ' Träger ' : ' Platz ') + dx + ',' + dy; let last = null, step = 0, v0 = 0, now = 0, T0 = 0, end = null; g.ticks = 0; u.active = true;
  for (let leg = 0; leg < (type === UT.CARGO ? 1 : 2); leg++) {
    if (leg) { u.leg = 1; u.sx = u.dx; u.sy = u.dy; u.dx = 300; u.dy = 300; u.prog = 0; }
    const N = Math.ceil(u.dist / u.speed), M = 6, free = !!leg || type === UT.CARGO; let done = false; u.active = true;
    // the way home and a cargo flight end later on the screen than in the simulation (F.after), but not much
    for (let i = 0; !done && i <= N * M + 90 * M; i++) {
      const t = Math.floor(i / M), al = i / M - t; if (!free && t >= N) break; g.ticks = T0 + t; if (t < N) u.prog = t * u.speed / u.dist; else u.active = false; now += 1000 / 60; if (ship) { f.vx += 0.002; f.va += 0.0004; }
      let o = null; if (u.active) o = F.plane(g, u, al, now); else { F.after(g, al, now, (v) => { if (v === u) o = F.plane(g, v, al, now); }); if (!o) { done = true; break; } }
      if (!isFinite(o.x + o.y + o.a + o.up + o.dn)) { bad.push(name + ': keine Zahl'); break; }
      if (last) { const d = Math.hypot(o.x - last.x, o.y - last.y), t2 = Math.abs(norm(o.a - last.a)); if (d > u.speed / M * (free ? 1.3 : 2.6)) { bad.push(name + ': Sprung ' + d.toFixed(2) + ' bei ' + (i / M / N).toFixed(2) + ' Weg ' + leg); break; } worstTurn = Math.max(worstTurn, t2); if (t2 > 0.22) { bad.push(name + ': dreht ' + t2.toFixed(2) + ' in einem Bild bei ' + (i / M / N).toFixed(2) + ' Weg ' + leg); break; } step = d; if (i === 2 && !leg) v0 = d; if (free) worstHome = Math.max(worstHome, t2); }
      last = o; end = o;
    }
    T0 += N; if (!free) { g.ticks = T0; u.prog = 1; end = F.plane(g, u, 0, now); T0 += 0; }
    if (!free && Math.hypot(end.x - u.dx, end.y - u.dy) > 0.01) bad.push(name + ': nicht über dem Ziel');
    if (free && (!done || end.dn > 0.01 || step > u.speed / 6 * 0.3)) bad.push(name + ': landet nicht ruhig (' + step.toFixed(3) + ', Höhe ' + end.dn.toFixed(2) + ')');
    if (!leg && v0 > u.speed / 6 * 0.35) bad.push(name + ': startet nicht aus dem Stand ' + v0.toFixed(3));
  }
  flights++;
}
// fighters: the simulation's hunt (src/04c_lang.js, tickFighter) of a bomber on its way out or home and of a cruise
// missile; shown it starts from rest on its runway, never jumps, turns in curves and is near its prey when it fires
let hunts = 0, worstHunt = 0, far = 0;
for (const cruise of [false, true]) for (const ship of [false, true]) for (const at of [[60, -80, 60, 90, 0], [-90, -40, 90, -30, 0], [30, -150, -20, 60, 0], [-20, 120, -25, 30, 0.7], [100, 60, -40, -60, 0.2], [15, -40, 10, 100, 0.1]]) {
  const f = ship ? { id: 1, type: UT.WARSHIP, cls: 3, active: true, x: 300, y: 300, vx: 300, vy: 300, va: 0.7 } : { id: 1, type: UT.SILO, cls: 1, active: true, level: 20, x: 300, y: 300 };
  const g = { S: 1, W: 1000, ticks: 100, structAt: new Map() }, foe = { units: [] };
  const n = { type: cruise ? 9 : UT.BOMBER, owner: foe, leg: 0, active: true, sx: 300 + at[0], sy: 300 + at[1], dx: 300 + at[2], dy: 300 + at[3], prog: at[4], speed: cruise ? 1.8 : 0.9 }; n.dist = Math.hypot(n.dx - n.sx, n.dy - n.sy);
  const put = () => { n.x = n.sx + (n.dx - n.sx) * n.prog; n.y = n.sy + (n.dy - n.sy) * n.prog; }; put();
  const u = { id: 11 + hunts, type: UT.FIGHTER, owner: { units: [f] }, home: 1, sx: 300, sy: 300, x: 300, y: 300, px: 300, py: 300, dx: Math.round(n.x), dy: Math.round(n.y), prog: 0, dist: 1, speed: 0.9, leg: 0, active: true, target: n }, name = (cruise ? 'Jäger/Marschflugkörper ' : 'Jäger/Bomber ') + (ship ? 'Träger ' : 'Platz ') + at; let now = 5000, last = null, hit = false, v0 = 0;
  F.aim = (t, al, G0) => t.type === UT.BOMBER ? F.plane(G0, t, al, now) : { x: t.x + (t.dx - t.sx) / t.dist * t.speed * al, y: t.y + (t.dy - t.sy) / t.dist * t.speed * al };
  for (let i = 0; i < 6 * 1200; i++) {
    const al = (i % 6) / 6; if (i && !(i % 6)) {   // a tick
      g.ticks++; n.prog += n.speed / n.dist; if (n.prog >= 1) { if (cruise || n.leg) break; n.leg = 1; [n.sx, n.sy, n.dx, n.dy] = [n.dx, n.dy, n.sx, n.sy]; n.prog = 0; } put();
      const dx = n.x - u.x, dy = n.y - u.y, d = Math.hypot(dx, dy); u.px = u.x; u.py = u.y; if (d <= (cruise ? 0.9 : 5)) { hit = true; break; } u.x += dx / d * 0.9; u.y += dy / d * 0.9;
    }
    now += 1000 / 60; const o = F.plane(g, u, al, now); if (!isFinite(o.x + o.y + o.a)) { bad.push(name + ': keine Zahl'); break; }
    if (last) { const d = Math.hypot(o.x - last.x, o.y - last.y), t2 = Math.abs(norm(o.a - last.a)); if (i === 2) v0 = d; if (d > 0.15 * 4) { bad.push(name + ': Sprung ' + d.toFixed(2) + ' bei Bild ' + i); break; } worstHunt = Math.max(worstHunt, t2); if (t2 > 0.25) { bad.push(name + ': dreht ' + t2.toFixed(2)); break; } }
    last = o;
  }
  if (hit) { hunts++; const a = F.aim(n, 0, g), d = Math.hypot(a.x - last.x, a.y - last.y); far = Math.max(far, d); if (d > 45) bad.push(name + ': beim Treffer ' + d.toFixed(1) + ' weg'); }
  if (v0 > 0.13) bad.push(name + ': startet nicht aus dem Stand ' + v0.toFixed(3));
}
if (hunts < 8) bad.push('nur ' + hunts + ' Treffer');
console.log(hunts + ' Jagden, grösste Drehung ' + (worstHunt * 57.3).toFixed(1) + '°, beim Treffer höchstens ' + far.toFixed(1) + ' Felder weg');
{ const u = { dist: 200, speed: 3 }; let l = 0; for (let p = 0; p <= 1.0001; p += 0.002) { const v = F.rise(u, p); if (v < l - 1e-9) { bad.push('Rakete fliegt rückwärts bei ' + p.toFixed(2)); break; } l = v; } if (Math.abs(l - 1) > 0.01 || F.rise(u, 0.02) > 0.01) bad.push('Rakete: Start ' + F.rise(u, 0.02) + ', Ende ' + l); }
console.log(flights + ' Flüge, grösste Drehung in einem Bild ' + (worstTurn * 57.3).toFixed(1) + '°, auf dem Heimweg ' + (worstHome * 57.3).toFixed(1) + '°');
{ // dogfights (2.1.2027): the winner ends up behind the loser and near, they stay about the place, a missile never turns on the spot and gets there
  const R = []; let bend = 0;
  for (let i = 0; i < 300; i++) {
    const mk = (id, x, y) => ({ id, x, y, sx: x, sy: y, dx: 75, dy: 75, speed: 1.1, type: UT.FIGHTER, owner: { id } }), a = mk(i * 3 + 1, 60, 70), b = mk(i * 3 + 2, 90, 80), A = 1000 + i * 13, E = A + 200 + (i * 7) % 100; Object.assign(a, { dogA: A, dogE: E, dogO: b.id, dogW: i % 2, dogX: 75, dogY: 75 }); Object.assign(b, { dogA: A, dogE: E, dogO: a.id, dogW: 1 - i % 2, dogX: 75, dogY: 75 });
    const d = F.dogOf({ S: 1, nukes: [a, b] }, a, 0), at = (w, t) => F.dogAt(d, w, t), l = at(0, d.T), w = at(1, d.T); let far = 0; for (let t = 0; t < d.T; t += 0.1) for (const k of [0, 1]) { const o = at(k, t); far = Math.max(far, Math.hypot(o.x - d.x, o.y - d.y)); }
    for (const k of d.shots) for (let j = 2, P = k.P; j < k.n; j++) bend = Math.max(bend, Math.abs(norm(Math.atan2(P[2 * j + 1] - P[2 * j - 1], P[2 * j] - P[2 * j - 2]) - Math.atan2(P[2 * j - 1] - P[2 * j - 3], P[2 * j - 2] - P[2 * j - 4]))));
    const h = d.shots.find((k) => k.hit); R.push({ gun: d.gun, want: d.seed % 5 < 2, D: Math.hypot(l.x - w.x, l.y - w.y), off: Math.abs(norm(Math.atan2(l.y - w.y, l.x - w.x) - w.h)), far, n: d.shots.filter((k) => !k.hit).length, k: h ? h.k : 1, miss: h ? h.miss : 0 });
  }
  const q = (f, p) => R.map(f).sort((a, b) => a - b)[Math.floor(p * 299)], show = (f) => [0, 0.5, 0.95, 1].map((p) => q(f, p).toFixed(2)).join(' / ');
  console.log('300 Luftkämpfe: Abstand am Ende ' + show((r) => r.D) + ', daneben (rad) ' + show((r) => r.off) + ', vom Ort weg ' + show((r) => r.far) + ', Rakete Tempo ' + show((r) => r.k) + ', Rest ' + show((r) => r.miss) + ', Fehlschüsse ' + [2, 3, 4, 5].map((n) => R.filter((r) => r.n === n).length) + ', Kanone ' + R.filter((r) => r.gun).length + ' von ' + R.filter((r) => r.want).length + ', grösster Knick ' + Math.round(bend * 57.3) + '°');
  if (R.some((r) => r.n < 1 || r.n > 4) || q((r) => r.D, 0.95) > 14 || q((r) => r.far, 0.95) > 26 || bend > 0.35 || q((r) => r.off, 0.9) > 0.8) bad.push('Luftkampf sieht nicht gut aus');
}
if (bad.length) { console.error('FEHLER (' + bad.length + '):\n' + bad.slice(0, 20).join('\n')); process.exit(1); }
console.log('OK');
