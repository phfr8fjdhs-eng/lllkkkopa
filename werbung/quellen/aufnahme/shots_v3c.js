const RUN = { run: 'runs/p1.json', ff: 1300, ui: 'none', fog: false };
const S = (o) => Object.assign({}, RUN, o), f = (s) => ({ toString: () => '()=>{' + s + '}' }), J = (s) => Object.assign(() => 0, { toString: () => s });
const cam = (L) => J('(t)=>__v.camAt(' + JSON.stringify(L.map((k) => ({ t: k[0], dx: k[1], dy: k[2], z: k[3], ease: k[4] }))) + '.map(k=>({t:k.t,x:C[0]+k.dx,y:C[1]+k.dy,z:k.z,ease:k.ease})),t)');
const genoa = `const h = ST.me(), c = ST.realm(h, 8.9, 44.45, 85), g = ST.g(), UT = G.UT; ST.clear(c[0], c[1], 90); ST.noWar(h); window.C = c; ST.clean();`;
const silo = genoa + `const u = ST.put(h, c, [['SILO', 0, -8, 10], ['CITY', -18, -16, 16], ['CITY', 16, -20, 12], ['CITY', -4, -34, 18], ['FACTORY', 14, -40, 10]]); window.SI = u[0];`;
const enemy = (o) => `const P = ST.nat('Frankreich'); const c = __v.ll(2.35, 48.6), h = ST.me(), g = ST.g(), UT = G.UT; ST.clear(c[0], c[1], 130); __v.own(P, c[0], c[1], 120); P.alive = true; ST.noWar(h); ST.noWar(P); ST.keep(P, 700000); window.C = c; window.P = P; ST.clean();`;
const launch = (type, lon, lat, sl) => f(`const g = ST.g(), p = __v.ll(${lon}, ${lat}); const n = g.launch(SI.owner, G.UT.${type}, SI, p[1] * g.W + p[0]); window.N = n; if (!n) console.error('no launch ' + g.launchWhy);`);
// the camera stays on the silo, then goes up with the rocket
const chase = (t0, z0, z1, k) => J(`(t)=>{const s={x:SI.x-5,y:SI.y-1};if(!window.N||!N.active||t<${t0}+1.2)return {x:s.x,y:s.y,z:${z0}};const e=Math.min(1,(t-${t0}-1.2)/2.2),q=e*e*(3-2*e);const x=N.px+(N.x-N.px),y=N.y;return {x:s.x+(x-s.x)*q*0.85,y:s.y+(y-s.y)*q*0.85,z:${z0}*Math.pow(${z1}/${z0},q)}}`);
const paris = enemy() + `ST.put(P, c, [['CITY', 0, 0, 30], ['CITY', -22, -16, 14], ['CITY', 24, -10, 16], ['CITY', -20, 20, 12], ['FACTORY', 12, 18, 12], ['CITY', 30, 26, 10], ['FACTORY', -34, 2, 10], ['CITY', 2, -36, 12]]); ST.war(h, P);
 const q = __v.ll(8.9, 46); __v.own(h, q[0], q[1], 40); window.SI = __v.put(h, UT.SILO, q[0], q[1], 10);`;
module.exports = {
  v3_7a: S({ dur: 7, pre: 5, setup: f(silo), do: [{ t: 1, run: launch('HYDRO', 9.5, 61) }], cam: chase(1, 40, 18) }),
  v3_7b: S({ dur: 9, pre: 5, setup: f(paris), do: [{ t: 0, run: launch('HYDRO', 2.35, 48.6) }], cam: cam([[0, 0, 0, 6.5], [9, 0, 0, 5, 'lin']]) }),
  v3_7c: S({ dur: 6, pre: 5, setup: f(paris + `const n = g.launch(h, UT.HYDRO, SI, c[1] * g.W + c[0]); window.N = n; for (let i = 0; i < 400 && n.active; i++) g.tick();`), cam: cam([[0, 0, 4, 10], [6, 0, 0, 17, 'lin']]) }),
};
