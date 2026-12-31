// stages on the Earth, run in the page (__v: helpers of capture.js)
const { code } = require('./lib.js');
// Genoa: a coast town with the Alps behind; lv: what stands there
exports.genua = code(function (o) {
  const G = window.G, g = G.debug.game, h = g.human, UT = G.UT, V = window.__v; V.stop();
  h.gold = 5e9; h.troops = Math.max(h.troops, 400000); V.tech(h, o.tech);
  const c = V.ll(8.9, 44.45); V.own(h, c[0], c[1] - 10, o.r || 60);
  for (const u of h.units.slice().concat(g.units.filter((u) => u.type <= UT.CLOAK && Math.hypot(u.x - c[0], u.y - c[1]) < (o.clear || 60)))) if (u.active && u.type <= UT.CLOAK && Math.hypot(u.x - c[0], u.y - c[1]) < (o.clear || 60)) g.removeUnit(u);
  window.__at = c; const U = window.__u = {};
  for (const e of o.build) U[e[4] || e[0]] = V.put(h, typeof e[0] === 'string' ? UT[e[0]] : e[0], c[0] + e[1], c[1] + e[2], e[3]);
  if (g.rebuildRails) try { g.rebuildRails(); } catch (e) { /* the game does it itself */ }
  for (const e of o.ships || []) (U.ships = U.ships || []).push(V.ship(h, c[0] + e[0], c[1] + e[1], e[2], e[3], e[4]));
}, 0);
exports.at = (f, o) => code(f, o);
exports.genoa = (o) => code(eval('(' + exports.genua.toString().replace(/^\(\)=>\(/, '').replace(/\)\(0\)$/, '') + ')'), o);
