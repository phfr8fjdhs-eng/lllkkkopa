// Pixel version, «Rework» (25.12.2026, Lenno: «a drone should not just turn by 180°, but fly a small curve,
// bombers too; at the carrier they should fly a curve and land cleanly, the start finer, it may take a while»):
// the ways of the planes and the start of the rockets on the screen. The simulation flies a plane in a straight
// line and turns it round on the spot; here the same flight, in the same time, over the same target, runs along
// the runway or the catapult, through arcs of one radius (the shortest such way, L. E. Dubins 1957), and down a
// straight approach onto the runway or the wires. Worked out from how far the simulation's plane has come, nothing
// is stepped, so a plane that comes into view is where it belongs. Display only, never changes the game.
(function () {
  'use strict';
  const G = globalThis.G, UT = G.UT, TAU = Math.PI * 2, F = G.Flug = {};
  const mod = function (a) { a %= TAU; if (a < 0) a += TAU; return a > TAU - 1e-5 ? 0 : a; }, norm = function (a) { a = mod(a); return a > Math.PI ? a - TAU : a; };
  const smooth = function (t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  F.smooth = smooth;
  // the shortest way from a to b ({ x, y, h }) with turns of radius r: [turn, angle, straight, turn, angle, length]
  function dubins(a, b, r) {
    const dx = b.x - a.x, dy = b.y - a.y, D = Math.hypot(dx, dy) / r, th = D > 1e-9 ? Math.atan2(dy, dx) : 0, al = mod(a.h - th), be = mod(b.h - th), sa = Math.sin(al), sb = Math.sin(be), c0 = Math.cos(al), c1 = Math.cos(be), c = Math.cos(al - be);
    let best = null; const take = function (l, t, p, m, q) { const n = t + p + q; if (!best || n < best[5] - 1e-6) best = [l, t, p, m, q, n]; };
    let p = 2 + D * D - 2 * c + 2 * D * (sa - sb), t; if (p >= 0) { t = Math.atan2(c1 - c0, D + sa - sb); take(1, mod(t - al), Math.sqrt(p), 1, mod(be - t)); }
    p = 2 + D * D - 2 * c + 2 * D * (sb - sa); if (p >= 0) { t = Math.atan2(c0 - c1, D - sa + sb); take(-1, mod(al - t), Math.sqrt(p), -1, mod(t - be)); }
    p = -2 + D * D + 2 * c + 2 * D * (sa + sb); if (p >= 0) { p = Math.sqrt(p); t = Math.atan2(-c0 - c1, D + sa + sb) - Math.atan2(-2, p); take(1, mod(t - al), p, -1, mod(t - be)); }
    p = -2 + D * D + 2 * c - 2 * D * (sa + sb); if (p >= 0) { p = Math.sqrt(p); t = Math.atan2(c0 + c1, D - sa - sb) - Math.atan2(2, p); take(-1, mod(al - t), p, 1, mod(be - t)); }
    best[5] *= r; return best;
  }
  F.dubins = dubins;
  function arc(o, s, r, k) { const h = o.h + k * s / r; return { x: o.x + k * r * (Math.sin(h) - Math.sin(o.h)), y: o.y - k * r * (Math.cos(h) - Math.cos(o.h)), h: h }; }
  function ahead(o, s) { return { x: o.x + Math.cos(o.h) * s, y: o.y + Math.sin(o.h) * s, h: o.h }; }
  // the point s along a way w: { a, run, b, d, r, len, in }: from a straight run, the arcs, straight in
  function on(w, s) {
    if (s <= w.run) return ahead(w.a, s); s -= w.run;
    const d = w.d, r = w.r; if (s >= d[5]) return ahead(w.b, s - d[5]);
    const l1 = d[1] * r, l2 = d[2] * r; if (s < l1) return arc(w.o, s, r, d[0]);
    const p = arc(w.o, l1, r, d[0]); if (s < l1 + l2) return ahead(p, s - l1);
    return arc(ahead(p, l2), s - l1 - l2, r, d[3]);
  }
  // from a frame to another, as a thing standing on a ship moves with it
  function carry(p, a, b, w) {
    if (w <= 0) return p; const t = b.h - a.h, c = Math.cos(t), s = Math.sin(t), dx = p.x - a.x, dy = p.y - a.y;
    return { x: p.x + (b.x + dx * c - dy * s - p.x) * w, y: p.y + (b.y + dx * s + dy * c - p.y) * w, h: p.h + norm(t) * w };
  }
  // distance flown → distance shown: starts from rest (T fields of the way late, made up by the middle of it)
  function late(d, a, all) { const w = Math.max(0, 1 - d / (all * 0.5)); return d - a / 2 * (1 - Math.exp(-2 * d / a)) * w * w; }
  F.late = late;
  const RAD = {}; if (UT) { RAD[UT.FIGHTER] = 4.5; RAD[UT.RECON] = 5; RAD[UT.BOMBER] = 8; RAD[UT.STEALTH] = 6.5; RAD[UT.CARGO] = 8; }
  // where a plane starts (or lands) at f: { x, y, h, run }, in fields; run: the length on the ground there.
  // On a carrier the forward catapult and the angled deck with its wires; else the runway, along x
  function ground(g, f, land, dx) {
    const S = g.S || 1;
    if (f.type === UT.WARSHIP) {
      const e = 6 * S / 144, k = 144 / 130, a = f.va || 0, c = Math.cos(a), s = Math.sin(a), q = land ? [-14 * k, -9.8 * k, -0.176, 32 * k] : [15 * k, -4.6 * k, 0.068, 47 * k];
      return { x: f.vx + (c * q[0] - s * q[1]) * e, y: f.vy + (s * q[0] + c * q[1]) * e, h: a + q[2], run: q[3] * e };
    }
    const O = G.Oben, st = O.stage(f.level), e = G.PixWorld ? 1 / (O.SP * G.PixWorld.K(g)) : 0.02, hw = O.SIZE.airfield[st][0] - 4, off = G.PixWorld && G.PixWorld.placeOf(f), d = dx >= 0 ? 1 : -1, y = f.y + (off ? off[1] * O.SP * e : 0), x = f.x + (off ? off[0] * O.SP * e : 0);
    return { x: x + d * (land ? hw * 0.42 : 16 - hw) * e, y: y, h: d > 0 ? 0 : Math.PI, run: hw * (land ? 1.2 : 1.25) * e };
  }
  const P = new WeakMap();
  function homeOf(g, u, s) { if (s.f && s.f.active) return s.f; s.f = null; for (const v of u.owner.units) if (v.id === u.home && v.active) { s.f = v; break; } return s.f; }
  const isField = function (v) { return !!v && (v.type === UT.WARSHIP || v.type === UT.SILO && v.cls === 1); };
  function plan(g, u, s) {
    const S = g.S || 1, cargo = u.type === UT.CARGO, at = g.structAt, from = cargo ? at && at.get(u.sy * g.W + u.sx) : homeOf(g, u, s), to = cargo ? at && at.get(u.dy * g.W + u.dx) : from, dx = u.dx - u.sx, c = Math.atan2(u.dy - u.sy, dx), r = Math.min(RAD[u.type] * S, u.dist * 0.16) + 1e-6, w = { r: r, leg: u.leg, dist: u.dist, up: null, dn: null, run: 0, in: 0 };
    if (u.leg !== 1 && isField(from)) { w.up = ground(g, from, false, dx); w.ug = from; w.a = w.up; w.run = w.up.run + Math.min(5 * S, u.dist * 0.08); } else { const near = u.leg === 1 && s.x !== undefined && Math.hypot(s.x - u.sx, s.y - u.sy) < 24 * S; w.a = { x: near ? s.x : u.sx, y: near ? s.y : u.sy, h: u.leg === 1 ? (s.h === undefined ? c + Math.PI : s.h) : c }; }
    if ((u.leg === 1 || cargo) && isField(to)) { w.dn = ground(g, to, true, dx); w.dg = to; w.in = w.dn.run + Math.min(5 * S, u.dist * 0.15); w.b = ahead(w.dn, -w.in); } else w.b = { x: u.dx, y: u.dy, h: c };
    w.o = ahead(w.a, w.run); w.d = dubins(w.o, w.b, r); w.len = w.run + w.d[5] + w.in;
    return w;
  }
  // Where a plane is shown: { x, y (fields), a (heading), up, dn (0 on the ground, 1 high; dn 1 where it does not
  // land), start (it has just left), rest (fields left to its stop), at(k) the point k fields behind it }
  F.plane = function (g, u, alpha, now) {
    const S = g.S || 1; let s = P.get(u); if (!s) { s = { f: null, w: null, h: undefined, t: now }; P.set(u, s); }
    if (u.type === UT.FIGHTER && u.leg === 0) return hunt(g, u, alpha, s, now);
    let w = s.w; if (!w || w.leg !== u.leg || w.dist !== u.dist) w = s.w = plan(g, u, s);
    const all = w.len, v = all * u.speed / u.dist, D = Math.min(1, u.prog + alpha * u.speed / u.dist) * all, a = Math.min(all * 0.3, v * 60);   // (26.12.2026: a longer run-up: a cargo plane was off its runway in half a second and seemed to start sideways)
    const q = D < all / 2 ? (w.up ? late(D, a, all) : D) : all - (w.dn ? late(all - D, a, all) : all - D);
    const place = function (q) {
      let p = on(w, Math.max(0, q));
      if (w.up && w.ug.type === UT.WARSHIP) p = carry(p, w.up, ground(g, w.ug, false, 0), 1 - smooth((q - w.up.run) / (6 * S)));
      if (w.dn && w.dg.type === UT.WARSHIP) p = carry(p, w.dn, ground(g, w.dg, true, 0), smooth((q - all + w.in + 14 * S) / (12 * S)));
      return p;
    };
    const p = place(q), p2 = place(Math.min(all, q + 0.05 * S)); let h = p.h; if (Math.hypot(p2.x - p.x, p2.y - p.y) > 0.01 * S) h = Math.atan2(p2.y - p.y, p2.x - p.x);
    s.h = h; s.x = p.x; s.y = p.y;
    const U = 7 * S; return { x: p.x, y: p.y, a: h, up: w.up ? smooth((q - w.up.run * 0.85) / U) : 1, dn: w.dn ? smooth((all - q - w.dn.run) / U) : u.type === UT.CARGO ? smooth((all - q) / U) : 1, start: !!w.up && q < w.up.run * 1.1, rest: w.dn ? all - q : 1e9, touch: !!w.dn && all - q < w.dn.run, left: all - q, at: function (k) { return place(q - k); } };
  };
  // a fighter after a missile: off the runway or the catapult, then its own way, turning no faster than it can
  // F.aim (src/06_view.js): where the missile it hunts is shown. The last stretch it does not fly into it as the
  // simulation does but comes round behind it, stays there and fires
  F.aim = null;
  function hunt(g, u, alpha, s, now) {
    const S = g.S || 1, f = homeOf(g, u, s), t = u.target, x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha, want = t ? Math.atan2(t.y - u.y, t.x - u.x) : s.h || 0, gone = Math.hypot(x - u.sx, y - u.sy);
    let p = { x: x, y: y }, up = 1, start = false;
    if (f && isField(f)) { const G0 = ground(g, f, false, u.dx - u.sx), l = late(gone, 3 * S, 1e9), m = 1 - smooth((gone - G0.run) / (9 * S)), q = ahead(G0, l); p = { x: x + (q.x - x) * m, y: y + (q.y - y) * m }; up = smooth((l - G0.run * 0.85) / (6 * S)); start = l < G0.run * 1.1; if (s.h === undefined) s.h = G0.h; }
    let gun = null;
    if (t && t.active) { const T = F.aim ? F.aim(t, alpha, g) : t, m = 1 - smooth((Math.hypot(t.x - x, t.y - y) - (t.type === UT.BOMBER ? 9 : 1.5) * S) / ((t.type === UT.BOMBER ? 40 : 11) * S)), b = Math.atan2(t.dy - t.sy, t.dx - t.sx); if (m > 0 && t.type === UT.BOMBER) { const c = x - t.x, e = y - t.y, r = 5 * S / (Math.hypot(c, e) || 1); p = { x: p.x + (T.x + c * r - p.x) * m, y: p.y + (T.y + e * r - p.y) * m }; }   // from its own side, nose to the bomber
      else if (m > 0) { p = { x: p.x + (T.x - Math.cos(b) * 4.6 * S - p.x) * m, y: p.y + (T.y - Math.sin(b) * 4.6 * S - p.y) * m }; if (m > 0.45) gun = T; } }
    const dt = Math.min(100, Math.max(0, now - s.t)); s.t = now; const dx = s.x === undefined ? 0 : p.x - s.x, dy = s.x === undefined ? 0 : p.y - s.y, to = Math.hypot(dx, dy) > 0.002 ? Math.atan2(dy, dx) : up < 1 && s.h !== undefined ? s.h : want;
    if (s.h === undefined) s.h = to; const d = norm(to - s.h), mx = dt * 0.006; s.h += Math.max(-mx, Math.min(mx, d)); s.x = p.x; s.y = p.y;
    const h = s.h; return { x: p.x, y: p.y, a: h, up: up, dn: 1, gun: gun, start: start, rest: 1e9, touch: false, left: 1e9, at: function (k) { return { x: p.x - Math.cos(h) * k, y: p.y - Math.sin(h) * k }; } };
  }

  // ---------------------------------------------------------------- rockets
  const M = new WeakMap();
  // Where a rocket starts: the hole it comes out of, in fields from the middle of its silo's tile, and how much
  // later than the simulation's it is on its way (it rises slowly, by a third of the way it has caught up)
  F.rocket = function (g, u, away) {
    let m = M.get(u); if (m && !(m.hold && away < m.hold)) return m;
    if (m || !(g.structAt && g.structAt.get(Math.round(u.sy) * g.W + Math.round(u.sx)))) {   // out of a submarine: up first, a hatch opens, then it comes
      if (!m && u.owner && u.owner.units && G.Rework.tube) for (const w of u.owner.units) if (w.type === UT.WARSHIP && w.active && Math.abs(w.x - u.sx) + Math.abs(w.y - u.sy) < 12 * (g.S || 1)) { m = { x: 0, y: 0, silo: true, hold: Math.min(1.3, 0.045 * u.dist / u.speed), ship: w }; M.set(u, m); break; }
      if (m) { const q = G.Rework.tube(g, m.ship, u, away); m.x = q.x - u.sx; m.y = q.y - u.sy; return m; }
    }
    const v = g.structAt && g.structAt.get(Math.round(u.sy) * g.W + Math.round(u.sx)), q = v && v.type === UT.SILO && !v.cls && G.Rework.muzzle ? G.Rework.muzzle(g, v, u) : null;
    if (q || !v || !G.Rework.near) { m = { x: q ? q[0] : 0, y: q ? q[1] : 0, silo: !!q }; M.set(u, m); return m; }
    return NONE;
  };
  const NONE = { x: 0, y: 0, silo: false };
  F.rise = function (u, prog, hold) { if (hold) { const p0 = hold * 10 * u.speed / u.dist; prog = prog < p0 ? 0 : (prog - p0) / (1 - p0); } return rise(u, prog); };
  const rise = function (u, prog) { const all = u.dist, a = Math.min(all * 0.3, u.speed * 26), d = prog * all, w = Math.max(0, 1 - prog / 0.35); return (d - a / 2 * (1 - Math.exp(-2 * d / a)) * w * w) / all; };
})();
