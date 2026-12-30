// Writes down what a building of the pixel version is made of (doku/plan-12-3d-steam.md, stage 1): every call of the
// painter O.P (src/06n_oben.js) while O.build (src/06o_orte.js) paints it: part, place, turn, size, height, colour. The
// Blender scripts build the same thing in 3D out of it. A colour given as a function is asked at a few points.
//   node tools/steam/aufnahme.js factory 5 [seed] [type] [weitere Angaben als JSON] > factory-5.json
//   (JSON e.g. '{"dir":1,"reach":160,"made":"stahl"}'; type 0 temperate, 1 desert, 2 snow)
// Trees of a row (p.trees) are written down one by one, because the painter leaves out those without room.
'use strict';
const path = require('path'), src = path.join(__dirname, '..', '..', 'src');
globalThis.G = {};
for (const f of ['00_util.js', '06n_oben.js', '06o_orte.js']) require(path.join(src, f));
const O = globalThis.G.Oben, pr = O.P.prototype, SKIP = /^(constructor|at|finish|flip|lit|X|Y|tint|free|take|paved|trees)$/;
const [kind, s, seed, type, more] = process.argv.slice(2), list = []; let deep = 0;
const plain = (a) => (typeof a === 'function' ? { fn: [[0, 0], [3, 3], [-3, 3], [6, -2]].map((q) => { try { return a(q[0], q[1], Math.hypot(q[0], q[1])); } catch (e) { return null; } }) } : a);
for (const k of Object.getOwnPropertyNames(pr)) {
  if (typeof pr[k] !== 'function' || SKIP.test(k)) continue;
  const f = pr[k];
  pr[k] = function () {
    // x and y in the list are those of the call; tx, ty, a, b (turn) and mx, my (mirror) put them on the sheet
    if (!deep) list.push({ part: k, args: Array.from(arguments).map(plain), tx: this.tx, ty: this.ty, a: this.a, b: this.b, mx: this.mx, my: this.my });
    deep++; try { return f.apply(this, arguments); } finally { deep--; }
  };
}
const q = O.build(kind, +s, Object.assign(seed === undefined ? { type: 0 } : { seed: +seed, type: +(type || 0) }, more ? JSON.parse(more) : null), false);
console.log(JSON.stringify({ kind: kind, s: +s, seed: seed === undefined ? null : +seed, type: +(type || 0), w: q.p.w, h: q.p.h, meta: q.meta, parts: list }));
