// helpers for stages on the Earth, in the page: window.ST (uses __v of capture.js)
window.ST = {
  g() { return window.G.debug.game; }, h() { return window.G.debug.game.human; },
  nat(name) { return this.g().players.find((p) => p && p.name === name && p !== this.h()); },
  clear(x, y, r) { const g = this.g(); for (const u of g.units.slice()) if (u.active && Math.hypot(u.x - x, u.y - y) < r) g.removeUnit(u); if (g.fallout) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) g.fallout[(y + dy) * g.W + x + dx] = 0; },
  // the person's realm: gold, troops, research; the recorded orders end
  me(o) { const h = this.h(), g = this.g(); __v.stop(); o = o || {}; h.gold = 5e9; h.troops = o.troops || 600000; __v.tech(h, o.tech); g.opts.fog = false; this.keep(h); return h; },
  // keeps a realm rich and calm (staged shots only)
  keep(p, tr) { const g = this.g(); const L = this.L || (this.L = []); if (!L.length) { const t0 = g.tick, self = this; g.tick = function () { const r = t0.apply(this, arguments); for (const [q, n] of self.L) { q.gold = Math.max(q.gold, 5e9); q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; if (n) q.troops = Math.max(q.troops, n); } for (const e of self.every || []) if (g.ticks % e[0] === e[1]) e[2](g); return r; }; } L.push([p, tr || 0]); },
  loop(n, k, f) { (this.every || (this.every = [])).push([n, k, f]); },
  noWar(p) { const g = this.g(); for (const q of g.players) if (q && q !== p && q.type === window.G.PT.NATION) { g.makePeace(q, p); (q.truce || (q.truce = {}))[p.id] = 1e9; } for (const a of p.inc.slice()) if (a.active) g.endAttack(a, true); for (const a of p.out.slice()) if (a.active) g.endAttack(a, true); },
  war(a, b) { const g = this.g(); if (a.truce) delete a.truce[b.id]; if (b.truce) delete b.truce[a.id]; g.declareWar(a, b); g.declareWar(b, a); },
  realm(p, lon, lat, r, only) { const c = __v.ll(lon, lat); __v.own(p, c[0], c[1], r, only); return c; },
  put(p, c, list) { const UT = window.G.UT; return list.map((e) => __v.put(p, typeof e[0] === 'string' ? UT[e[0]] : e[0], c[0] + e[1], c[1] + e[2], e[3])); },
  ship(p, c, list) { return list.map((e) => __v.ship(p, c[0] + e[0], c[1] + e[1], e[2], e[3], e[4])); },
  sail(u, x, y) { const g = this.g(); const w = g.exec(u.owner.id, { k: 'ship', s: u.id, t: y * g.W + x }); if (w) console.error('sail ' + w); },
  // the name of a realm at a chosen place (map tiles), size in tiles
  label(p, x, y, size) { const v = window.G.debug.view, d = v.drawNames; v.drawNames = function () { p.nameX = p.nvX = x; p.nameY = p.nvY = y; p.nameSize = p.nvS = size; return d.apply(this, arguments); }; },
  // without the target circles, ranges and marks (clean pictures)
  clean() { const v = window.G.debug.view; for (const k of ['drawGreen', 'drawIncoming', 'drawReach', 'drawSalvo', 'drawMarks', 'drawShipOrders']) v[k] = () => {}; },
  // the political map: names larger, no signs of buildings, ships, rails, goods
  map(k, war) { const G = window.G, v = G.debug.view, d = v.__names || (v.__names = v.drawNames); for (const n of ['drawStructures', 'drawRails', 'drawUnits', 'drawReach', 'drawIncoming', 'drawFx', 'drawPay', 'drawNet', 'drawThrusts', 'drawGreen']) v[n] = () => {}; if (G.Welt) G.Welt.draw = () => {}; if (G.Kampf && !war) G.Kampf.draw = () => {};
    v.drawNames = function (ctx, g, ...r) { const ps = g.players; for (let i = 1; i < ps.length; i++) { const p = ps[i]; if (p.nameSize) { p.__n = p.nameSize; p.nameSize *= k; } } try { d.call(this, ctx, g, ...r); } finally { for (let i = 1; i < ps.length; i++) { const p = ps[i]; if (p.__n) { p.nameSize = p.__n; p.__n = 0; } } } }; },
  // the camera of a shot follows a unit: ST.follow = () => unit
  names(on) { window.G.debug.view.drawNames = on ? Object.getPrototypeOf(window.G.debug.view).drawNames : () => {}; },
};
