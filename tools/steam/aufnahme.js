// Writes down what a building of the pixel version is made of (doku/plan-12-3d-steam.md, stage 1): every call of the
// painter O.P (src/06n_oben.js) while O.build (src/06o_orte.js) paints it: part, place, turn, size, height, colour. The
// Blender scripts build the same thing in 3D out of it. A colour given as a function is asked at a few points.
//   node tools/steam/aufnahme.js factory 5 [seed] [type] [weitere Angaben als JSON] > factory-5.json
//   (JSON e.g. '{"dir":1,"reach":160,"made":"stahl"}'; type 0 temperate, 1 desert, 2 snow)
// Trees of a row (p.trees) are written down one by one, because the painter leaves out those without room.
'use strict';
const path = require('path'), src = path.join(__dirname, '..', '..', 'src');
globalThis.G = {};
for (const f of ['00_util.js', '06n_oben.js']) require(path.join(src, f));
// a town tells more than its shapes: its streets, and what each block is (a park, a school ...). Its own source is read
// with two calls put in; if the places change, this says so
{
  let q = require('fs').readFileSync(path.join(src, '06o_orte.js'), 'utf8');
  for (const [a, b] of [
    ['const cv = LY.map((l) => l.p);', " G.NOTIZ(P, 'strassen', { haupt: [WU, my.w, WV, mx.w], neben: segs.map((q) => [q[1], q[0].w, q[2]]), farbe: [main, lane, rimC, pav], kreuz: [...cu.map((c) => [...F(c, my.p), 0]), ...cv.map((c) => [...F(mx.p, c), 1])], reach: R, dreh: [L0.a, kp] });"],
    ['    function fill(b, w, h, x, y) {', "G.NOTIZ(P, 'block', { k: b.k, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, t: b.t, d: b.d, grund: gr, waag: 1 });"],
    ['    // scattered farms, fields and trees round it', "\nG.NOTIZ(P, 'land', { reach: R, grund: gr });"],
  ]) { if (process.argv[2] !== 'city') break; if (!q.includes(a)) throw new Error('aufnahme.js: not found in 06o_orte.js: ' + a); q = q.replace(a, a + b); }
  (0, eval)(q);
}
const O = globalThis.G.Oben, pr = O.P.prototype, SKIP = /^(constructor|at|finish|flip|lit|X|Y|tint|free|take|paved|trees)$/;
const [kind, s, seed, type, more] = process.argv.slice(2), list = []; let deep = 0, blk = -1;
G.NOTIZ = function (P, what, o) { if (what !== 'strassen') blk = what === 'block' ? blk + 1 : -1; list.push({ part: what, args: [o], blk: blk, tx: P.tx, ty: P.ty, a: P.a, b: P.b, mx: P.mx, my: P.my }); };
const plain = (a) => (typeof a === 'function' ? { fn: [[0, 0], [3, 3], [-3, 3], [6, -2]].map((q) => { try { return a(q[0], q[1], Math.hypot(q[0], q[1])); } catch (e) { return null; } }) } : a);
for (const k of Object.getOwnPropertyNames(pr)) {
  if (typeof pr[k] !== 'function' || SKIP.test(k)) continue;
  const f = pr[k];
  pr[k] = function () {
    // x and y in the list are those of the call; tx, ty, a, b (turn) and mx, my (mirror) put them on the sheet
    if (!deep) list.push({ part: k, args: Array.from(arguments).map(plain), tx: this.tx, ty: this.ty, a: this.a, b: this.b, mx: this.mx, my: this.my, blk: blk < 0 ? undefined : blk });
    deep++; try { return f.apply(this, arguments); } finally { deep--; }
  };
}
const q = O.build(kind, +s, Object.assign(seed === undefined ? { type: 0 } : { seed: +seed, type: +(type || 0) }, more ? JSON.parse(more) : null), false);
console.log(JSON.stringify({ kind: kind, s: +s, seed: seed === undefined ? null : +seed, type: +(type || 0), w: q.p.w, h: q.p.h, meta: q.meta, parts: list }));
