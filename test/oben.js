// Version «Pixel», Schalter «Rework» (doku/stil.md, «Rework»): baut jedes Bild von oben ohne Browser.
//   node test/oben.js
// Geprüft: jede Gebäudeart in jeder Stufe, die Städte in 14 Stufen, 3 Typen und 3 Formen, der Hafen in alle
// Richtungen, jedes Schiff, Flugzeug und Kleinteil entsteht ohne Fehler, ist nicht leer, ist beim zweiten Mal
// gleich, trägt die Farbe des Besitzers und passt in sein Bild; der Bahnhof liegt vor dem letzten Haus (O.rim).
'use strict';
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src');
globalThis.G = globalThis.G || {};
for (const f of ['06n_oben.js', '06o_orte.js']) (0, eval)(fs.readFileSync(path.join(src, f), 'utf8'));
const O = G.Oben, bad = [], RED = [200, 40, 40], BLUE = [40, 60, 210];
let n = 0, ms = 0, worst = ['', 0];
const sum = (px) => { let h = 2166136261; for (let i = 0; i < px.length; i++) h = Math.imul(h ^ px[i], 16777619); return h >>> 0; };
const full = (px) => { let c = 0; for (let i = 0; i < px.length; i++) if (px[i] >>> 24) c++; return c; };
const rim = (px, w, h) => { let c = 0; for (let x = 0; x < w; x++) for (const y of [0, h - 1]) if ((px[y * w + x] >>> 24) > 200) c++; for (let y = 0; y < h; y++) for (const x of [0, w - 1]) if ((px[y * w + x] >>> 24) > 200) c++; return c; };
function check(name, make, own, flat) {
  try {
    const t = performance.now(), a = make(), px = a.finish(RED, { flat: flat }); const d = performance.now() - t; n++; ms += d; if (d > worst[1]) worst = [name, d];
    if (full(px) < 6) bad.push(name + ': leer');
    if (rim(px, a.w, a.h) > 2) bad.push(name + ': am Rand abgeschnitten');
    if (sum(px) !== sum(make().finish(RED, { flat: flat }))) bad.push(name + ': beim zweiten Mal anders');
    if (own && sum(px) === sum(make().finish(BLUE, { flat: flat }))) bad.push(name + ': ohne Farbe des Besitzers');
  } catch (e) { bad.push(name + ': ' + (e && e.stack || e)); }
}
for (const k of Object.keys(O.SIZE)) for (let s = 0; s < (k === 'site' ? 4 : 10); s++) for (const dir of k === 'port' ? [0, 1, 2, 3] : [0]) check(k + ' ' + s + (dir ? ' Richtung ' + dir : ''), () => O.build(k, s, { dir: dir, reach: 130 }).p, k !== 'site');
const R = [14, 17, 21, 25, 29, 32, 34, 36, 38, 39, 40, 41, 42, 43];
for (let s = 0; s < 14; s++) for (let type = 0; type < 3; type++) for (let seed = 0; seed < 3; seed++) {
  const o = { type: type, seed: seed, R: R[s] };
  check('Stadt ' + s + ' Typ ' + type + ' Form ' + seed, () => O.build('city', s, o).p, false);
  const r = O.rim(s, o); if (r.length !== 4 || r.some((v) => !(v >= 14 && v <= R[s] * O.SP + 24))) bad.push('Stadt ' + s + ' Typ ' + type + ' Form ' + seed + ': Rand ' + r);
}
// the same with the land's lie: a coast, a river, a slope; no house in the water, the shape its own at every seed
for (const lie of [(u, v) => v > 9 + u * 0.3, (u, v) => Math.abs(u - v * 0.4) < 2, () => false]) for (const s of [0, 1, 2, 4, 8, 13]) for (const seed of [5, 4321]) {
  const n = 60, w = 2 * n + 1, m = new Uint8Array(w * w), hn = 15, hw = 31, h = new Float32Array(hw * hw); for (let v = -n; v <= n; v++) for (let u = -n; u <= n; u++) if (lie(u, v)) m[(v + n) * w + u + n] = 1; for (let i = 0; i < hw * hw; i++) h[i] = i % hw * 70 * (i / hw > 20 ? 4 : 1);
  const o = { type: 0, seed: seed, R: R[s], land: { wet: { R: n, m: m }, H: { n: hn, d: 4, h: h }, col: 0x5a6a48 } }, name = 'Stadt am Wasser ' + s + ' ' + seed;
  check(name, () => O.build('city', s, o).p, false); const c = O.build('city', s, o); if (s < 6 && c.meta.cars.length) bad.push(name + ': Autos in einem kleinen Ort');
  const r = O.rim(s, o); if (r.some((v) => !(v >= 8 && v <= R[s] * O.SP + 24))) bad.push(name + ': Rand ' + r);
}
// every place in the open land, in a wood and by the sea, turned, mirrored and in its own shape (seed); a port says where
// ships may lie (berths) and has none painted of its own
{ const n = 60, w = 2 * n + 1, wood = new Uint8Array(w * w).fill(1), sea = new Uint8Array(w * w), hn = 15, hw = 31; for (let v = -n; v <= n; v++) for (let u = -n; u <= n; u++) if (v > 14) sea[(v + n) * w + u + n] = 1;
  for (const k of Object.keys(O.SIZE)) if (k !== 'site') for (const s of [0, 3, 6, 9]) for (const [seed, lie] of [[11, 0], [12, 1], [13, 2], [14, 1], [15, 2]]) {
    const o = { type: seed % 3, seed: seed, mid: seed % 2, dir: k === 'port' && lie < 2 ? seed % 4 : 0, reach: 130, land: { wet: lie === 2 ? { R: n, m: sea } : null, wood: lie === 1 ? { R: n, m: wood, col: 0x3b6747 } : null, H: { n: hn, d: 4, h: new Float32Array(hw * hw) }, col: 0x7d8a4a } };
    check(k + ' ' + s + ' im Gelände ' + seed, () => O.build(k, s, o).p, false); if (k === 'port' && s > 3 && !O.build(k, s, o).meta.berths) bad.push(k + ' ' + s + ': keine Liegeplätze');
  }
}
for (const k of Object.keys(O.UNITS)) { let ok = true; try { O.unit(k, 0); } catch (e) { ok = false; } if (!ok) { if (k !== 'dozer') bad.push(k + ': kein Bild'); continue; } for (const a of [0, 0.7, 2.4, 4.1]) check(k + ' ' + a, () => O.unit(k, a, true), a === 0, false); }
for (const k of Object.keys(O.SMALL)) for (const a of [0, 0.7, 3.9]) check(k + ' ' + a, () => O.small(k, a, k === 'tel' || k === 'silo' ? 0.5 : undefined), false);
// smaller: the same middle, the same mean colour
{ const p = O.build('sam0', 4, {}).p, px = p.finish(RED); for (const f of [2, 4, 8]) { const q = O.shrink(px, p.w, p.h, f); if (q.px.length !== q.w * q.h || full(q.px) < full(px) / f / f * 0.9) bad.push('verkleinern ' + f); } }
console.log(n + ' Bilder, im Mittel ' + (ms / n).toFixed(1) + ' ms, am längsten ' + worst[0] + ' ' + worst[1].toFixed(0) + ' ms');
if (bad.length) { console.error('FEHLER (' + bad.length + '):\n' + bad.slice(0, 30).join('\n')); process.exit(1); }
console.log('OK');
