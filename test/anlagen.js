// Version «Rohstoffe – Pixel»: die Bilder der Anlagen auf den Vorkommen (src/06w_werke.js), ohne Browser.
//   node test/anlagen.js
// Geprüft: jeder Rohstoff hat eine Anlage mit Bild, in jeder Stufe, auf jedem Boden, gespiegelt oder nicht; das Bild
// ist nicht leer, beim zweiten Mal gleich, trägt die Farbe des Besitzers, passt in seinen Rahmen und hat einen Platz
// für die Flagge; mehr Stufe, grösseres Bild. Die Funktionen laufen auch allein, wie in den Arbeitern der Seite.
'use strict';
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src');
globalThis.G = { OBEN_FNS: [] };
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '06n_oben.js', '06o_orte.js', '06w_werke.js']) (0, eval)(fs.readFileSync(path.join(src, f), 'utf8'));
const G = globalThis.G, O = G.Oben, bad = [];
const sum = (px) => { let h = 2166136261; for (let i = 0; i < px.length; i++) h = Math.imul(h ^ px[i], 16777619); return h >>> 0; };
let n = 0, ms = 0, most = 0;
for (const raw of Object.keys(G.RAW)) for (let s = 0; s < 5; s++) for (let land = 0; land < 3; land++) {
  const kind = G.DIG_OF[raw], name = raw + ' Stufe ' + (s + 1) + ' Boden ' + land, o = () => ({ seed: 11 + s * 7 + land, type: land, raw: raw, land: { col: -1, wood: null, wet: null } });
  if (O.PLANTS.indexOf(kind) < 0) { bad.push(name + ': kein Bild für ' + kind); continue; }
  const t = performance.now(), b = O.build(kind, s, o()), p = b.p, px = p.finish([200, 40, 40]), d = performance.now() - t; ms += d; most = Math.max(most, d); n++;
  let c = 0, rim = 0;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if ((px[y * p.w + x] >>> 24) > 200) { c++; if (!x || !y || x === p.w - 1 || y === p.h - 1) rim++; }
  if (c < p.w * p.h * 0.1) bad.push(name + ': fast leer');
  if (rim) bad.push(name + ': am Rand abgeschnitten');
  if (!b.meta.flag) bad.push(name + ': kein Platz für die Flagge');
  if (s && O.SIZE[kind][s][0] <= O.SIZE[kind][s - 1][0]) bad.push(name + ': nicht grösser als die Stufe davor');
  if (sum(px) !== sum(O.build(kind, s, o()).p.finish([200, 40, 40]))) bad.push(name + ': beim zweiten Mal anders');
  if (sum(px) === sum(p.finish([40, 60, 210]))) bad.push(name + ': ohne Farbe des Besitzers');
}
console.log(n + ' Bilder, im Mittel ' + (ms / n).toFixed(1) + ' ms, höchstens ' + most.toFixed(0) + ' ms');
if (bad.length) { console.error('FEHLER (' + bad.length + '):\n' + bad.slice(0, 30).join('\n')); process.exit(1); }
console.log('OK');
