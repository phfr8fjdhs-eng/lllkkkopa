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
// (a function also gets its first words, so that a part can be told by them, and in a shape its values on a grid: r.v, m rows of n,
// the first at (r.x, r.y), r.s apart, in the coordinates the function is asked in)
const plain = (a, box) => {
  if (typeof a !== 'function') return a;
  const ask = (x, y) => { try { const v = a(x, y, Math.hypot(x, y)); return v === undefined || v !== v ? null : v; } catch (e) { return null; } }, q = { fn: [[0, 0], [3, 3], [-3, 3], [6, -2]].map((e) => ask(e[0], e[1])), src: a.toString().slice(0, 240) };
  if (box) { const [x, y, w, h] = box, st = w * h > 160000 ? 2 : w * h < 60 ? 0.5 : 1, n = Math.max(1, Math.ceil(w / st)), m = Math.max(1, Math.ceil(h / st)), v = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const e = ask(x + (i + 0.5) * st, y + (j + 0.5) * st); v.push(e === null ? -1 : e < 64 ? Math.round(e * 100) / 100 : e); } q.r = { x: x + st / 2, y: y + st / 2, s: st, n: n, m: m, v: v }; }
  return q;
};
const boxOf = (k, a) => {
  if (k === 'rect') return [a[0], a[1], a[2], a[3]]; if (k === 'disc') return [-a[2], -a[2], 2 * a[2], 2 * a[2]]; if (k === 'ring') return [-a[3], -a[3], 2 * a[3], 2 * a[3]];
  if (k === 'poly') { const X = a[0].filter((v, i) => !(i % 2)), Y = a[0].filter((v, i) => i % 2), x = Math.min(...X), y = Math.min(...Y); return [x, y, Math.max(...X) - x, Math.max(...Y) - y]; }
  return null;
};
for (const k of Object.getOwnPropertyNames(pr)) {
  if (typeof pr[k] !== 'function' || SKIP.test(k)) continue;
  const f = pr[k];
  pr[k] = function () {
    // x and y in the list are those of the call; tx, ty, a, b (turn) and mx, my (mirror) put them on the sheet
    if (!deep) { const b = boxOf(k, arguments); list.push({ part: k, args: Array.from(arguments).map((e) => plain(e, b)), tx: this.tx, ty: this.ty, a: this.a, b: this.b, mx: this.mx, my: this.my }); }
    deep++; try { return f.apply(this, arguments); } finally { deep--; }
  };
}
const q = O.build(kind, +s, Object.assign(seed === undefined ? { type: 0 } : { seed: +seed, type: +(type || 0) }, more ? JSON.parse(more) : null), false);
console.log(JSON.stringify({ kind: kind, s: +s, seed: seed === undefined ? null : +seed, type: +(type || 0), w: q.p.w, h: q.p.h, meta: q.meta, parts: list }));
