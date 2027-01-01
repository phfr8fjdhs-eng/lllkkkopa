// Pixel version, «Rework» (1.1.2027, Lenno: «laser and every hit must be exactly on time and on what is hit»): what flies is
// shown on curves and with a height, the simulation has it on a straight line and takes it away the moment the die is rolled.
// So the picture keeps for everything that flies where it was SHOWN last, and hits happen there:
//   show   a plane, missile or interceptor was drawn here          at    where it is, for a beam or a rocket after it
//   note   an effect of the simulation comes in: a gun or a laser needs a moment to get there; until then the target flies on
//          (`dead` draws it), and goes down then. An interceptor arrives by itself, there nothing waits
//   place  the effect begins: moved to where its thing is seen
// Times of flight run in ticks (they fit at every speed of the game), a hit by a gun in milliseconds. Display only.
(function () {
  'use strict';
  const G = globalThis.G, A = G.Abschuss = { tf: 0, now: 0, ms: 100 }, SEEN = new Map(), HOLD = new Map(), DEAD = [], MET = new Map();
  A.BEAM = 360; A.GUN = 400;   // how long a laser burns on its target, a burst of a gun flies, before it goes down
  A.STREAM = [420, 1050];   // the rapid gun of a ship: how long its stream stands, by the time its target has left (A.ms: milliseconds a tick)
  A.frame = function (g, alpha, now) {
    if (A.g !== g) { A.g = g; SEEN.clear(); HOLD.clear(); DEAD.length = 0; MET.clear(); }
    { const d = g.ticks + alpha - A.tf, m = now - A.now; if (d > 0 && m > 0 && m < 400) A.ms += (G.within(m / d, 10, 200) - A.ms) * 0.1; }
    A.tf = g.ticks + alpha; A.now = now; if (SEEN.size > 400) for (const [k, s] of SEEN) if (now - s.now > 1500) SEEN.delete(k); if (MET.size > 500) MET.clear(); if (HOLD.size > 200) HOLD.clear();
  };
  A.show = function (u, x, y, a, alpha) {
    let s = SEEN.get(u.id); if (!s || s.u !== u) { s = { u: u, x: x, y: y, a: a, now: 0, tf: 0, pe: 0 }; SEEN.set(u.id, s); }
    s.x = x; s.y = y; s.a = a; s.now = A.now; s.tf = A.tf; s.pe = (u.prog || 0) + (u.dist ? (alpha || 0) * u.speed / u.dist : 0);
  };
  A.at = function (id) { const s = SEEN.get(id); return s && A.now - s.now < 400 ? s : null; };
  A.lead = function (id, x, y) { const s = SEEN.get(id); if (s) { s.mx = x; s.my = y; } };   // where an interceptor will meet its target, as shown
  A.met = function (id) { return MET.has(id); };
  A.metAt = function (id) { return MET.get(id); };   // where (its smoke runs right up to there, also at few pictures a second)
  A.note = function (f, now) {
    if (f.k === 'burst') { f.tf0 = A.tf; let t = f.beam ? A.BEAM : A.GUN;
      if (!f.w && !f.beam && f.u && A.g.units.some(function (u) { return u.id === f.u && u.type === G.UT.WARSHIP; })) { const s = A.at(f.n), u = s && s.u; t = f.gun = G.within(u && u.dist ? (1 - s.pe) * u.dist / u.speed * A.ms * 0.8 : 600, A.STREAM[0], A.STREAM[1]); }
      if (f.hit && f.n && !f.w) HOLD.set(f.n, now + t); return; }
    if (f.by2) MET.set(f.by2, null);
    if ((f.k !== 'crash' && f.k !== 'pop') || !f.id) return;
    let s = A.at(f.miss ? f.by2 : f.id); const h = HOLD.get(f.id) || 0; if (!f.miss) HOLD.delete(f.id); if (!s) return;
    // (the last picture was up to a tick before they met: the blast sits where the rocket was led to, not short of it)
    const r = f.by2 ? A.at(f.by2) : null; if (r && r.mx !== undefined && Math.hypot(r.mx - s.x, r.my - s.y) < 8) s = { u: s.u, x: r.mx, y: r.my, a: s.a, now: s.now, tf: s.tf, pe: s.pe };
    f.rec = s; if (f.by2 && !f.miss) MET.set(f.by2, { x: s.x, y: s.y }); if (h > now && !f.miss) { f.t0 = h; DEAD.push({ s: s, until: h }); }
  };
  A.place = function (f) {
    const s = f.rec; f.rec = null; f.x = s.x; f.y = s.y; if (f.k === 'pop') { if (f.air) { f.air = 1e-6; f.pg = 0; } }   // (its height is in the place already)
    else f.from = { x: s.x, y: s.y, a: s.a, v: (s.u.speed || 1) * 10, mk: s.u.mk };
  };
  // those hit but not yet down: draw(u, alpha) as if they still flew
  A.dead = function (now, draw) {
    for (let i = DEAD.length - 1; i >= 0; i--) { const d = DEAD[i], u = d.s.u; if (now >= d.until) { DEAD.splice(i, 1); continue; } draw(u, u.dist ? (d.s.pe - u.prog) * u.dist / u.speed + A.tf - d.s.tf : 0); }
  };
  // where a building stands in the picture, off its tile (towns moved apart, buildings beside a river): { x, y } fields
  const OFF = new Map(), ZERO = [0, 0];
  A.off = function (g, x, y) {
    const t = Math.round(y) * g.W + Math.round(x), v = g.structAt && g.structAt.get(t); if (!v) return OFF.get(t) || ZERO;
    const o = G.PixWorld && G.PixWorld.placeOf(v); if (!o) { if (OFF.size) OFF.delete(t); return ZERO; } const K = G.PixWorld.K(g), e = [o[0] / K, o[1] / K]; if (OFF.size > 300) OFF.clear(); OFF.set(t, e); return e;
  };
})();
