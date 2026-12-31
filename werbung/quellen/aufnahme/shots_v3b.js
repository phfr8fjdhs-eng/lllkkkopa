const RUN = { run: 'runs/p1.json', ff: 1300, ui: 'none', fog: false };
const S = (o) => Object.assign({}, RUN, o), f = (s) => ({ toString: () => '()=>{' + s + '}' });
const cam = (L) => Object.assign(() => 0, { toString: () => '(t)=>__v.camAt(' + JSON.stringify(L.map((k) => ({ t: k[0], dx: k[1], dy: k[2], z: k[3], ease: k[4] }))) + '.map(k=>({t:k.t,x:C[0]+k.dx,y:C[1]+k.dy,z:k.z,ease:k.ease})),t)' });
// the plain between Berlin and Warsaw: the person's realm in the west, Poland in the east, the front along x = C
const front = `const h = ST.me({ troops: 1800000 }), g = ST.g(), c = __v.ll(17, 52.2), P = ST.nat('Polen'), CW = g.CW; window.C = c; window.P = P; ST.clear(c[0], c[1], 110);
 const line = (y) => c[0] + 3 * Math.sin(y / 9) + 2 * Math.sin(y / 4 + 1);
 __v.own(P, c[0] + 55, c[1], 100, (x, y) => x >= line(y)); __v.own(h, c[0] - 55, c[1], 100, (x, y) => x < line(y)); P.spawned = P.alive = true; __v.tech(P); ST.noWar(h); ST.noWar(P); ST.keep(P, 900000); ST.keep(h, 1500000);
 ST.put(h, c, [['CITY', -26, 2, 24], ['CITY', -40, -30, 14], ['CITY', -40, 34, 14], ['FACTORY', -52, 4, 12], [3.5, -44, -12, 10]]); ST.put(P, c, [['CITY', 24, -4, 24], ['CITY', 40, 28, 16], ['CITY', 42, -32, 14]]); ST.war(h, P);
 const w = g.CW, S0 = g.CELL || 4, l = [], m = []; for (let i = -16; i <= 16; i++) { const y = c[1] + i * 4, cy = y >> 2; l.push(cy * w + ((line(y) + 10) >> 2)); m.push(cy * w + ((line(y) - 8) >> 2)); } g.trench(P, l); g.trench(h, m); for (const q of [P, h]) if (q.gr) for (let i = 1; i < q.gr.length; i += 3) q.gr[i] -= 900; h.cas = 30; h.tank = 60; P.tank = 20;`;
const atk = `const g = ST.g(), h = ST.h(); for (const d of [-22, 2, 26]) { const w = g.exec(h.id, { k: 'strike', t: (C[1] + d) * g.W + C[0] + 34, r: 0.28, w: 2 }); if (w) console.error('strike ' + w); }`;
module.exports = {
  v3_4: S({ dur: 8, pre: 5, setup: f(front), do: [{ t: 0.6, run: f(atk) }], rate: 1, speed: 2, cam: cam([[0, 0, 0, 9], [8, 6, 0, 13, 'lin']]) }),
  v3_4t: S({ dur: 6, pre: 5, setup: f(front), do: [{ t: 0.4, run: f(atk) }], cam: cam([[0, 0, 0, 22], [6, 4, 0, 26, 'lin']]) }),
};
