// Pixel-Version, Symbole von weitem als 3D-Figuren (src/06x_mini.js), ohne Browser.
//   node test/mini.js
// Geprüft: jedes Symbol entsteht in jeder Stufe und Richtung ohne Fehler, hat nur gültige Zahlen, passt in sein Bild,
// ist beim zweiten Mal gleich und trägt die Farbe des Besitzers.
'use strict';
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src'), bad = [];
let log = null;
function ctx(cv) {
  const st = []; let ox = 0, oy = 0, on = false;
  const pt = (x, y) => { if (!isFinite(x + y)) throw new Error('keine Zahl'); if (!log) return; if (on) log.p.push(Math.round((x + ox) * 100), Math.round((y + oy) * 100)); log.w = cv.width; log.h = cv.height; };
  const c = { save() { st.push([ox, oy, on]); }, restore() { [ox, oy, on] = st.pop(); }, translate(x, y) { ox += x; oy += y; on = true; }, rotate() { on = false; }, setTransform() {}, beginPath() {}, closePath() {}, moveTo: pt, lineTo: pt, arc() {}, ellipse() {},
    fill() { if (log) log.c.push(c.fillStyle); }, stroke() {}, fillRect() {}, drawImage() {}, createLinearGradient() { return { addColorStop() {} }; } };
  return c;
}
globalThis.document = { createElement: () => { const cv = { width: 1, height: 1 }; let c; cv.getContext = () => c || (c = ctx(cv)); return cv; } };
globalThis.G = { UT: { CITY: 0, DEFENSE: 1, PORT: 2, SILO: 3, SAM: 4, FACTORY: 5, CLOAK: 6 } };
(0, eval)(fs.readFileSync(path.join(src, '06x_mini.js'), 'utf8'));
const M = G.Mini, RED = { r: 200, g: 40, b: 40 }, BLUE = { r: 40, g: 60, b: 210 };
const make = (k, s, p, a, px) => { log = { p: [], c: [], w: 0, h: 0 }; M.paint(k, s, p, a, px, { dpr: 1, built: true }); const l = log; log = null; return l; };
let n = 0;
for (const k of M.BUILD.concat(M.UNITS)) for (let s = 0; s < (k === 'city' ? 5 : 1); s++) for (let d = 0; d < (M.LEN[k] ? M.DIRS : 1); d++) for (const px of [0.4, 1.2, 4]) {
  const name = k + ' ' + s + ' Richtung ' + d + ' Grösse ' + px, a = d / M.DIRS * Math.PI * 2; n++;
  try {
    const x = make(k, s, RED, a, px), y = make(k, s, RED, a, px), z = make(k, s, BLUE, a, px);
    if (x.c.length < 8) bad.push(name + ': leer');
    if (x.p.join() !== y.p.join() || x.c.join() !== y.c.join()) bad.push(name + ': beim zweiten Mal anders');
    if (x.c.join() === z.c.join()) bad.push(name + ': ohne Farbe des Besitzers');
    for (let i = 0; i < x.p.length; i += 2) if (x.p[i] < 0 || x.p[i + 1] < 0 || x.p[i] > x.w * 100 || x.p[i + 1] > x.h * 100) { bad.push(name + ': am Rand abgeschnitten'); break; }
  } catch (e) { bad.push(name + ': ' + e.message); }
}
console.log(n + ' Bilder geprüft');
if (bad.length) { console.error('FEHLER (' + bad.length + '):\n' + bad.slice(0, 20).join('\n')); process.exit(1); }
console.log('OK');
