// Pixel style (src/06c_pixel.js, src/06d_pixart.js, doku/stil.md): every picture built here in
// Node uses only the measured palette (src/assets/palette.js), the player colour placeholders and
// the drop shadow; it comes out the same twice; the sizes stay within the plan
// (round 4: town picture A at most 48 × 52, picture E at most 104 × 110, its plan included).
const fs = require('fs'), vm = require('vm'), path = require('path');
globalThis.G = {};
for (const f of ['assets/palette.js', '00_util.js', '01_map.js', '06c_pixel.js', '06d_pixart.js', '06e_pixfx.js', '06i_pixships.js', '06h_pixmap.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'), { filename: f });
const X = G.Pixel, A = G.PixArt;
const ok = new Set(X.PAL.values()); ok.add(X.PC1); ok.add(X.PC2); ok.add(X.PC3); ok.add(X.PC4);
const okRgb = new Set([...X.PAL.values()].map((v) => v & 0xffffff));
// round «Stadt-Typen»: a town's picture carries its own ground plate, in the landscape's colours too (G.PIX_PAL_ALL)
const okAll = new Set(ok), shadeAll = new Set();
for (const h of G.PIX_PAL_ALL) { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); okAll.add(X.pack(r, g, b)); shadeAll.add(X.pack(Math.round(r * 0.65), Math.round(g * 0.65), Math.round(b * 0.65))); }
// shadow: a palette colour × 0.65
const shade = new Set();
for (const v of X.PAL.values()) shade.add(X.pack(Math.round((v & 255) * 0.65), Math.round(((v >>> 8) & 255) * 0.65), Math.round(((v >>> 16) & 255) * 0.65)));
let fail = 0;
const check = (name, p, maxW, maxH, ground) => {
  let bad = 0, n = 0;
  for (const v of p.d) {
    if (!v) continue;
    n++;
    if (ok.has(v) || shade.has(v)) continue;
    if (ground && (okAll.has(v) || shadeAll.has(v))) continue;
    // see-through: shadows (black), smoke (palette colours): any alpha below 255
    if ((v >>> 24) < 254 && (okRgb.has(v & 0xffffff) || (v & 0xffffff) === 0)) continue;
    bad++;
  }
  const size = p.w + ' × ' + p.h;
  const tooBig = (maxW && p.w > maxW) || (maxH && p.h > maxH);
  if (bad || tooBig) fail++;
  console.log((bad || tooBig ? 'FEHLER ' : 'ok     ') + name.padEnd(12) + size.padEnd(10) + n + ' Pixel' + (bad ? ', ' + bad + ' nicht aus der Palette' : '') + (tooBig ? ', zu gross' : ''));
};
const same = (a, b) => a.w === b.w && a.h === b.h && a.d.every((v, i) => v === b.d[i]);
for (const k of ['city', 'factory']) for (let s = 0; s < 5; s++) {
  const p = A[k](s);
  // round 4 (G.PIX_VIEW.grid): straight on the grid; a town on its plan (G.PixMap.plan) at most 98 art pixels across, a house at the end of each avenue beyond, the towers above it
  check(k + ' ' + 'ABCDE'[s], p, s === 0 ? 48 : (k === 'city' ? 164 : 104), s === 0 ? 52 : (k === 'city' ? 130 : 110), k === 'city');   // (round 7: D, E with three station cells, as the towns with a form; round 9: four)
  if (!same(p, A[k](s))) { fail++; console.log('FEHLER ' + k + ' ' + s + ' nicht gleich beim zweiten Mal'); }
}
for (const k of ['port', 'defense', 'sam0', 'sam1', 'radar', 'airfield', 'cloak']) for (let s = 0; s < (k === 'cloak' ? 2 : 5); s++) {
  const p = A[k](s, 0);
  check(k + ' ' + 'ABCDE'[s], p, s === 0 ? 40 : 110, s === 0 ? 46 : 104);
}
for (const k of ['city', 'factory', 'defense', 'radar']) { check(k + ' im Bau', A.building(k, 0, { build: true }), 0, 0, k === 'city'); check(k + ' kaputt', A.building(k, 2, { damage: 2 }), 0, 0, k === 'city'); }
// round «Stadt-Typen»: the three types at every stage (0 normal, 1 sand, 2 snow), same twice, within the plan's size
for (const ty of [1, 2]) for (let s = 0; s < 6; s++) {
  const p = A.city(s, 0, null, false, ty, null);
  check('city ' + ['', 'Sand', 'Schnee'][ty] + ' ' + s, p, s === 0 ? 56 : 170, s === 0 ? 64 : 140, true);
  if (!same(p, A.city(s, 0, null, false, ty, null))) { fail++; console.log('FEHLER Stadt Typ ' + ty + ' Stufe ' + s + ' nicht gleich beim zweiten Mal'); }
  if (ty === 2 && s >= 1 && !(p.smoke && p.smoke.length)) { fail++; console.log('FEHLER Schneestadt ' + s + ' ohne Rauch'); }
}
for (const f of [0, 1, 2, 3]) { check('sam0 E/' + f, A.sam0(4, f)); check('radar E/' + f, A.radar(4, f)); }
const F = G.PixFx;
check('mine', F.mine(), 14, 14);
// trains: roof and near wall, across (h), down (d) and up (u) the screen; outline and shadow included
for (const k of ['loco', 0, 1, 2]) for (const d of ['h', 'l', 'd', 'u']) {
  const q = F.car(k, d), L = F.CAR[k].L;
  check('car ' + k + ' ' + d, q, d === 'h' || d === 'l' ? L + 6 : 11, d === 'h' || d === 'l' ? 18 : L + 10);
  if (q.ax < 0 || q.ay < 0 || q.ax >= q.w || q.ay >= q.h) { fail++; console.log('FEHLER car ' + k + ' ' + d + ': Anker ausserhalb'); }
}
for (const k of ['h', 'v', 'x', 'c0', 'c1', 'c2', 'c3']) check('rail ' + k, F.rail(k), 12, 12);
for (const k of ['bomber', 'stealth', 'fighter', 'recon']) for (let d = 0; d < 8; d++) { const q = F.plane(k, d); check(k + ' ' + d, q.pix, 46, 46); check(k + ' Schatten ' + d, q.shadow); }
check('shell', F.shell()); F.explosion(16).forEach((p, i) => check('boom16 ' + i, p, 22, 22)); F.explosion(40).forEach((p, i) => check('boom40 ' + i, p, 50, 50));
F.splash().forEach((p, i) => check('splash ' + i, p)); F.sink(A.boat()).forEach((p, i) => check('sink ' + i, p)); check('gold', F.gold('+25k')); check('ziel', F.target(), 15, 15);
for (const k of Object.keys(G.PixShips.DESIGNS)) for (let d = 0; d < 8; d++) check(k + ' von oben ' + d, G.PixShips.ship(k, d), 130, 130);   // round 2: the wake is twice as long (120 before)
check('boat', A.boat(), 54, 54);                       // hull plus foam and wake (redrawn in step 3)
for (const [lv, st] of [[1, 0], [2, 1], [4, 1], [5, 2], [9, 2], [10, 3], [29, 3], [30, 4], [100, 4]]) if (A.stage(lv) !== st) { fail++; console.log('FEHLER Stufe ' + lv + ' → Bild ' + A.stage(lv)); }
console.log(fail ? fail + ' Fehler' : 'alles in Ordnung');
process.exit(fail ? 1 : 0);
