const { code, geo } = require('./lib.js');
const RUN = { run: 'runs/p1.json', ff: 1300, ui: 'none', fog: false };
const S = (o) => Object.assign({}, RUN, o);
// Genoa and the Ligurian sea: town, harbour, two works, rails
const genoa = `const h = ST.me(), c = ST.realm(h, 8.9, 44.45, 85), g = ST.g(); ST.clear(c[0], c[1], 90); ST.noWar(h); window.C = c;`;
const town = genoa + `ST.put(h, c, [['CITY', 0, 0, 30], ['PORT', 13, 3, 14], ['FACTORY', -5, -16, 14], ['CITY', -21, -7, 12], ['FACTORY', 13, -14, 10], ['CITY', -34, 5, 14], ['CITY', 2, -34, 14]]);`;
const f = (s) => ({ toString: () => '()=>{' + s + '}' });
const cam = (L) => Object.assign(() => 0, { toString: () => '(t)=>__v.camAt(' + JSON.stringify(L.map((k) => ({ t: k[0], dx: k[1], dy: k[2], z: k[3], ease: k[4] }))) + '.map(k=>({t:k.t,x:C[0]+k.dx,y:C[1]+k.dy,z:k.z,ease:k.ease})),t)' });
module.exports = {
  v3_2: S({ dur: 7, pre: 25, setup: f(town), cam: cam([[0, 2, -8, 16], [7, 1, -5, 20, 'lin']]) }),
  v2_3x: S({ dur: 6, pre: 3, setup: f(genoa + 'h.troops = 9000; g.maxTroops = (o => function (p) { return p === h ? 12000 : o.call(this, p); })(g.maxTroops); ST.label(h, c[0] + 2, c[1] - 10, 2.6);'), cam: cam([[0, 2, -8, 16], [6, 1, -5, 20, 'lin']]) }),
  v2_3y: S({ dur: 6, pre: 25, setup: f(town), cam: cam([[0, 2, -8, 16], [6, 1, -5, 20, 'lin']]) }),
  v3_3: S({ dur: 7, pre: 4, setup: f(town + `const L = ST.ship(h, c, [[-2, 24, 3, 2], [-8, 20, 1, 3], [4, 20, 0, 3], [-8, 29, 0, 3, 'luft'], [5, 29, 1, 3], [-1, 34, 2, 3], [-12, 25, 2, 2]]); window.F = L; for (const u of L) ST.sail(u, Math.round(u.x) - 34, Math.round(u.y) + 4);`),
    cam: Object.assign(() => 0, { toString: () => '(t)=>{const a=F[0];return {x:a.x,y:a.y+1,z:17+t*0.7}}' }) }),
  v3_7a: S({ dur: 6, pre: 5, setup: f(genoa + `const u = ST.put(h, c, [['SILO', 0, -8, 10], ['CITY', -16, -14, 14], ['CITY', 14, -16, 10]]); window.SI = u[0];`),
    do: [{ t: 1, run: f(`const g = ST.g(), p = __v.ll(12, 41); const n = g.launch(ST.h(), G.UT.HYDRO, SI, p[1] * g.W + p[0]); if (!n) console.error('no launch ' + g.launchWhy);`) }], cam: cam([[0, 0, -9, 26], [1.4, 0, -9, 24], [6, 0, -14, 14, 'io']]) }),
};
