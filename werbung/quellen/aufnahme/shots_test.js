const grid = (L) => '(t)=>{const L=' + JSON.stringify(L) + ';const e=L[Math.min(L.length-1,Math.floor(t+0.01))];const p=__v.ll(e[0],e[1]);return {x:p[0],y:p[1],z:e[2]}}';
const fn = (s) => ({ toString: () => s });
const stage = function () {
  __v.stop(); const g = G.debug.game, h = g.human, UT = G.UT; __v.tech(h);
  const C = (lon, lat, lv, r) => { const p = __v.ll(lon, lat); __v.own(h, p[0], p[1], r || 30); __v.put(h, UT.CITY, p[0], p[1], lv); };
  C(8.9, 44.45, 30, 40); C(7.3, 43.75, 12, 30); C(14.25, 40.85, 40, 40); C(28.95, 41.05, 40, 40); C(8.5, 47.3, 25, 40); C(10.75, 59.9, 20, 40); C(-0.1, 51.5, 40, 40); C(18.4, -33.9, 20, 40);
};
module.exports = {
  L1: { run: 'runs/a7.json', ff: 2400, dur: 12, setup: stage, pre: 2, ui: 'none', cam: null },
};
module.exports.L1.cam = Object.assign(() => 0, { toString: () => grid([[8.9, 44.45, 6], [8.9, 44.45, 16], [8.9, 44.45, 32], [14.25, 40.85, 16], [28.95, 41.05, 16], [28.95, 41.05, 40], [8.5, 47.3, 16], [10.75, 59.9, 16], [-0.1, 51.5, 16], [18.4, -33.9, 16], [8.5, 47, 1.2], [8.5, 47, 0.3]]) });
