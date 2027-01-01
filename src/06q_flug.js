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
  const RAD = {}; if (UT) { RAD[UT.FIGHTER] = 10; RAD[UT.RECON] = 8; RAD[UT.BOMBER] = 13; RAD[UT.STEALTH] = 12; RAD[UT.CARGO] = 9; RAD[UT.CAS] = 7; }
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
  // A patrol: two long straights and two wide half circles, as such flights are really flown; k: to which side
  const CAP_R = 9, CAP_L = 22, CAS_R = 5.5, CAS_L = 13;
  function racetrack(o, d, r, l, k) {
    const half = l + Math.PI * r; d %= 2 * half; let p = o;
    for (let i = 0; i < 2; i++) { if (d <= l) return ahead(p, d); p = ahead(p, l); d -= l; if (d <= Math.PI * r) return arc(p, d, r, k); p = arc(p, Math.PI * r, r, k); d -= Math.PI * r; }
    return p;
  }
  const P = new WeakMap(), NO = [0, 0];
  function homeOf(g, u, s) { if (s.f && s.f.active) return s.f; s.f = null; for (const v of u.owner.units) if (v.id === u.home && v.active) { s.f = v; break; } return s.f; }
  const isDeck = function (v) { return !!v && v.type === UT.WARSHIP; };
  const isField = function (v) { return !!v && (v.type === UT.WARSHIP || v.type === UT.SILO && v.cls === 1); };
  // 27.12.2026 (Lenno: «at the end suddenly a very fast curve, cleaner»): on the way home a plane keeps its pace and its
  // full turning circle, comes in on a long straight and slows down evenly to its stop. That takes longer than the
  // simulation, which lets it land at once: the shown plane flies on after its unit is gone (F.after). Only the way
  // out is bound to the time: over the target at the moment the bombs fall.
  const FINAL = 15;   // the straight approach, fields of OpenFront's map
  function plan(g, u, s) {
    const S = g.S || 1, cargo = u.type === UT.CARGO, at = g.structAt, from = cargo ? at && at.get(u.sy * g.W + u.sx) : homeOf(g, u, s), to = cargo ? at && at.get(u.dy * g.W + u.dx) : from, dx = u.dx - u.sx, c = Math.atan2(u.dy - u.sy, dx), home = u.leg === 1 || cargo, r = (home ? Math.min(RAD[u.type] * S, 2.2 * S + u.dist * 0.2) : Math.min(RAD[u.type] * S, u.dist * 0.16)) + 1e-6;
    const w = { r: r, leg: u.leg, dist: u.dist, up: null, dn: null, run: 0, in: 0, t0: g.ticks - u.prog * u.dist / u.speed, v: u.speed, A: 0, B: 0, free: home, home: u.home };
    const again = u.leg !== 1 && s.w && s.w.leg === u.leg && s.x !== undefined && Math.hypot(s.x - u.sx, s.y - u.sy) < 40 * S;   // (its target has moved: on from where it is, not from the runway anew)
    if (again) w.a = { x: s.x, y: s.y, h: s.h };
    else if (u.leg !== 1 && isField(from)) { w.up = ground(g, from, false, dx); w.ug = from; w.a = w.up; w.run = w.up.run + Math.min(5 * S, u.dist * 0.08); } else { const near = u.leg === 1 && s.x !== undefined && (Math.hypot(s.x - u.sx, s.y - u.sy) < 80 * S || (s.w && s.w.off)); w.a = { x: near ? s.x : u.sx, y: near ? s.y : u.sy, h: u.leg === 1 ? (s.h === undefined ? c + Math.PI : s.h) : c }; }
    if (home && isField(to)) {   // a runway from the side it comes from, unless that costs a loop more than the other end
      const take = function (d) { w.dn = ground(g, to, true, d); w.in = w.dn.run + Math.min(FINAL * S, 3 * S + u.dist * 0.2); w.b = ahead(w.dn, -w.in); w.o = ahead(w.a, w.run); w.d = dubins(w.o, w.b, r); return w.d[5]; };
      w.dg = to; const l = take(dx); if (to.type !== UT.WARSHIP && take(-dx) > l * 0.75) take(dx);
    } else { const e = G.Abschuss && !u.job && !cargo ? G.Abschuss.off(g, u.dx, u.dy) : NO; w.b = { x: u.dx + e[0], y: u.dy + e[1], h: c }; }
    w.o = ahead(w.a, w.run); w.d = dubins(w.o, w.b, r); w.len = w.run + w.d[5] + w.in;
    if (home) { w.A = w.up ? w.run + 6 * S : 0; w.B = w.dn ? w.in : 0; const k = Math.min(1, w.len / (w.A + w.B + 1e-9)); w.A *= k; w.B *= k; w.T = (w.len + w.A + w.B) / w.v; }
    return w;
  }
  // a free flight: how far it has come after t ticks: from rest, an even pace, evenly to rest
  function flown(w, t) {
    const v = w.v, ta = 2 * w.A / v; if (t <= 0) return 0; if (t < ta) return v * t * t / (2 * ta);
    const tc = (w.len - w.A - w.B) / v; t -= ta; if (t < tc) return w.A + v * t; t -= tc;
    const tb = 2 * w.B / v; if (t >= tb) return w.len; return w.len - w.B + v * t - v * t * t / (2 * tb);
  }
  const placeOn = function (g, w, q) {
    const S = g.S || 1; let p = on(w, w.up ? Math.max(0, q) : q);
    if (w.up && w.ug.type === UT.WARSHIP) p = carry(p, w.up, ground(g, w.ug, false, 0), 1 - smooth((q - w.up.run) / (6 * S)));
    if (w.dn && w.dg.type === UT.WARSHIP) {   // the way was laid to the carrier as it lay then: it bends after it, little by little from the start, and turns with its deck at the end
      const n = ground(g, w.dg, true, 0), t = norm(n.h - w.dn.h) * smooth((q - w.len + w.in + 62 * S) / (58 * S)), k = smooth(q / Math.max(1e-6, w.len - w.in * 0.8)), c = Math.cos(t), s = Math.sin(t), dx = p.x - w.dn.x, dy = p.y - w.dn.y;
      p = { x: w.dn.x + dx * c - dy * s + (n.x - w.dn.x) * k, y: w.dn.y + dx * s + dy * c + (n.y - w.dn.y) * k, h: p.h + t };
    }
    return p;
  };
  function headOf(g, w, q, p) { const S = g.S || 1, a = placeOn(g, w, q - 0.15 * S), b = placeOn(g, w, q + 0.15 * S); return Math.hypot(b.x - a.x, b.y - a.y) > 0.1 * S ? Math.atan2(b.y - a.y, b.x - a.x) : p.h; }
  // Where a plane is shown: { x, y (fields), a (heading), up, dn (0 on the ground, 1 high; dn 1 where it does not
  // land), start (it has just left), rest (fields left to its stop), at(k) the point k fields behind it }
  // where a plane was shown last, in fields (else where the game has it)
  F.seen = function (u) { const s = P.get(u); return s && s.x !== undefined && s.seenAt !== undefined && F.now - s.seenAt < 300 ? s : u; };
  // No plane ever jumps (1.1.2027, Lenno: «jets do not teleport»): is the place worked out farther off than it could have
  // flown since the last picture, what is missing is kept and taken away little by little; its nose follows the way it really goes
  function steady(u, s, p, h, tt, S) {
    const dt = tt - s.tt, was = s.x !== undefined && dt > 0 && dt < 6; s.tt = tt; if (!was) { if (!(dt === 0)) s.fix = null; else if (s.fix) { const f = s.fix, k = 1 - smooth((tt - f.t) / f.T); return { x: p.x + f.x * k, y: p.y + f.y * k, h: s.h }; } return { x: p.x, y: p.y, h: h }; }
    let f = s.fix, k = f ? 1 - smooth((tt - f.t) / f.T) : 0, X = p.x + (f ? f.x * k : 0), Y = p.y + (f ? f.y * k : 0); const max = (u.speed * 3.2 + 0.05 * S) * dt + 0.25 * S, j = Math.hypot(X - s.x, Y - s.y);
    if (j > max) { const a = u.speed * dt, x0 = s.x + Math.cos(s.h) * a, y0 = s.y + Math.sin(s.h) * a, far = Math.hypot(x0 - p.x, y0 - p.y); f = s.fix = { x: x0 - p.x, y: y0 - p.y, t: tt, T: Math.max(8, far / (u.speed * 0.75)) }; k = 1; X = x0; Y = y0; }
    if (!f) return { x: p.x, y: p.y, h: h }; if (k <= 0) { s.fix = null; return { x: p.x, y: p.y, h: h }; }
    const d = Math.hypot(X - s.x, Y - s.y), want = d > 0.15 * u.speed * dt ? Math.atan2(Y - s.y, X - s.x) : h, t = norm(want - s.h), lim = 0.22 * dt; return { x: X, y: Y, h: s.h + (t > lim ? lim : t < -lim ? -lim : t) };
  }
  // planes of field id still coming in on the screen though the simulation has them landed
  F.coming = function (id) { let n = 0; for (const u of LAND) if (!u.active && u.home === id) n++; return n; };
  F.plane = function (g, u, alpha, now) {
    const S = g.S || 1; let s = P.get(u); if (!s) { s = { f: null, w: null, h: undefined, t: now }; P.set(u, s); } s.seenAt = now;
    if (u.dogE && g.ticks + alpha <= u.dogE + 3) { const d = dogOf(g, u, now); if (d) return dogFly(g, u, d, alpha, s); }
    if (u.type === UT.FIGHTER && u.leg === 0 && !u.job) return hunt(g, u, alpha, s, now);
    let w = s.w; if (!w || w.leg !== u.leg || (w.dist !== u.dist && !(w.free && u.leg === 1 && w.home === u.home))) w = s.w = plan(g, u, s);   // (1.1.2027: on the way home it keeps its plan while its carrier sails on, placeOn bends it; laid anew every second it went round and round)
    const all = w.len; let q;
    if (w.free) { q = flown(w, g.ticks + alpha - w.t0); if (w.dn && u.active) { s.seen = now; s.prog = u.prog; LAND.add(u); } }
    else { const D = Math.min(1, u.prog + alpha * u.speed / u.dist) * all; q = D < all / 2 && w.up ? late(D, Math.min(all * 0.3, all * u.speed / u.dist * 60), all) : D; }   // (26.12.2026: a longer run-up)
    let p = placeOn(g, w, q), h = headOf(g, w, q, p);
    let lap = -1, back = null;   // back: the point k behind it while it circles (its trail bends with it)
    if (u.job === 'cap' && u.leg !== 1 && u.prog >= 1) { const d = u.speed * ((u.loit || 0) + alpha), r = CAP_R * S * (0.9 + 0.3 * own(u.id, 5)), l = CAP_L * S * (0.8 + 0.5 * own(u.id, 6)), m = u.id & 2 ? 1 : -1; p = racetrack(w.b, d, r, l, m); h = p.h; back = function (k) { return k < d ? racetrack(w.b, d - k, r, l, m) : placeOn(g, w, q - k + d); }; }   // on patrol
    else if (u.job === 'cas' && u.leg !== 1 && u.prog >= 1) {   // an A-10: tighter; once a lap it comes straight in over its place, and fires if there is an enemy (lap: which one and how far, G.Krieg.strafe)
      const r = CAS_R * S * (0.9 + 0.25 * own(u.id, 5)), l = CAS_L * S, k = l * 0.62, o = ahead(w.b, -l * 0.62), d = u.speed * ((u.loit || 0) + alpha) + k;
      lap = d / (2 * l + 2 * Math.PI * r); const m = Math.floor(lap), c = s.cas || (s.cas = { m: -1, to: null, x: 0, y: 0, t: g.ticks + alpha, hot: false });   // (a lap begins k before its place, on the straight: there it can aim)
      // whom it goes for (G.Krieg.prey), looked at once a lap; its circle moves over there little by little. hot: it was there a whole lap ago already: now it fires
      if (c.m !== m) { c.m = m; const q = G.Krieg ? G.Krieg.prey(g, u, c.to) : null; c.hot = !!q && q === c.to; c.to = q; }
      const e = 1 - Math.exp(-Math.max(0, g.ticks + alpha - c.t) / 14); c.t = g.ticks + alpha; c.x += ((c.to ? c.to.x - u.dx : 0) - c.x) * e; c.y += ((c.to ? c.to.y - u.dy : 0) - c.y) * e;
      o.x += c.x; o.y += c.y; p = racetrack(o, d, r, l, 1); h = p.h; back = function (b) { return b < d - k ? racetrack(o, d - b, r, l, 1) : placeOn(g, w, q - b + d - k); };
     
    }
    if (s.dog && u.leg !== 1) {   // it has won its fight and goes on: back onto its way, gently
      if (!s.back) s.back = { x: s.x - p.x, y: s.y - p.y, t: now };
      const k = 1 - smooth((now - s.back.t) / 2600), X = p.x + s.back.x * k, Y = p.y + s.back.y * k; if (Math.hypot(X - s.x, Y - s.y) > 1e-3) h = Math.atan2(Y - s.y, X - s.x); p = { x: X, y: Y, h: h }; if (k <= 0) s.dog = s.back = null;
    }
    if (!s.dog) { p = steady(u, s, p, h, g.ticks + alpha, S); h = p.h; }
    s.h = h; s.x = p.x; s.y = p.y;
    return { x: p.x, y: p.y, a: h, lap: lap, prey: lap >= 0 && s.cas.hot ? s.cas.to : null, up: w.up ? smooth((q - w.up.run * 0.85) / (24 * S)) : 1, dn: w.dn ? smooth((all - q - w.dn.run) / (26 * S)) : u.type === UT.CARGO ? smooth((all - q) / (24 * S)) : 1, start: !!w.up && q < w.up.run * 1.1, rest: w.dn ? all - q : 1e9, touch: !!w.dn && all - q < w.dn.run, left: all - q, deck: isDeck(w.ug) || isDeck(w.dg), at: back || function (k) { return placeOn(g, w, q - k); } };
  };
  // ---------- dogfights (26.12.2026, Lenno: «dogfights, real jets»; the rules: merge in src/04f_waffen.js) ----------
  // Both fly the same closed figure, a wide oval over the place where they met or a long flat eight (Lenno, 26.12.: «calmer,
  // larger arcs»: DOG_V slower than on the way, a round takes about ten seconds): the loser ahead, the winner first on the
  // other side of it and then nearer and nearer behind him. That gives what a real one looks like: both
  // round one circle, one getting onto the other's tail. A function of time alone, so it is right whenever it comes into view.
  const DOGS = new Map(), DOG_V = 5.5, DOG_R = 8;   // seconds' worth of ticks it flies in one; the least half width, fields of the plan
  function dogOf(g, u, now) {
    const key = Math.min(u.id, u.dogO) + ':' + u.dogA; let d = DOGS.get(key); if (d) return d;
    const v = g.nukes.find(function (e) { return e.id === u.dogO; }); if (!v) return null; if (DOGS.size > 60) DOGS.clear();
    const S = g.S || 1, win = u.dogW ? u : v, los = u.dogW ? v : u, sp = Math.min(win.speed, los.speed) * DOG_V, sd = (Math.min(u.id, v.id) * 37 + u.dogA) | 0;
    d = { win: win, los: los, T: (u.dogE - u.dogA) / 10, A: Math.max(DOG_R * S, sp / 0.75), eight: sd % 3 === 0, m: 1, x: u.dogX, y: u.dogY, r: (sd * 0.73) % TAU, seed: sd, gun: sd % 5 < 2, from: {} }; d.w = sp / (d.A * (d.eight ? 1.05 : 0.82));
    for (const e of [win, los]) { const q = P.get(e), h = q && q.h !== undefined ? q.h : Math.atan2(e.dy - e.sy, e.dx - e.sx), ok = q && q.x !== undefined && now - (q.seenAt || 0) < 600 && Math.hypot(q.x - d.x, q.y - d.y) < 40 * S; d.from[e.id] = ok ? { x: q.x, y: q.y, h: h, v: e.speed * 10 } : null; }
    // which way round and how the figure lies: the one that both come into with the softest turns
    let best = 1e9, br = d.r, bm = 1; const from = d.from[win.id] || d.from[los.id];
    if (from) for (let i = 0; i < 16; i++) {
      d.r = (sd * 0.73) % 0.7 + (i >> 1) * TAU / 8; d.m = i & 1 ? 1 : -1; let worst = 0;
      for (let w = 0; w < 2; w++) { let a = null, h = 0; for (let t = 0; t < 4.6; t += 0.3) { const p = dogRaw(d, w, t); if (a) { const n = Math.atan2(p.y - a.y, p.x - a.x); if (t > 0.5) worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(n - h), Math.cos(n - h)))); h = n; } a = p; } }
      if (worst < best) { best = worst; br = d.r; bm = d.m; }
    }
    d.r = br; d.m = bm; DOGS.set(key, d); return d;
  }
  // where the winner (1) or the loser (0) is t seconds after they met
  function dogAt(d, w, t) {
    if (t > 3.9 || !d.from[(w ? d.win : d.los).id]) return dogRaw(d, w, t);
    let x = 0, y = 0; const r = 0.6 * Math.min(1, t / 0.7) * (1 - smooth((t - 2.9) / 1)); for (let i = -3; i <= 3; i++) { const p = dogRaw(d, w, t + r * i / 3); x += p.x; y += p.y; } return { x: x / 7, y: y / 7 };   // (coming in: no corner where the straight way becomes a turn)
  }
  function dogRaw(d, w, t) {
    const lag = w ? 0.5 + 2.7 * (1 - smooth(t / (d.T * 0.8))) : 0, f = d.w * t - lag + 0.4, k = 1 + 0.1 * Math.sin(f * 0.37 + d.seed), a = d.A * k * Math.sin(f), b = d.m * d.A * k * (d.eight ? 0.42 * Math.sin(2 * f + 0.5) : 0.62 * Math.cos(f)), c = Math.cos(d.r + t * 0.03), s = Math.sin(d.r + t * 0.03);
    let x = d.x + a * c - b * s, y = d.y + a * s + b * c; const o = d.from[(w ? d.win : d.los).id];
    if (o) { const all = 3.4, q = smooth(t / all); if (q < 1) { const tt = Math.max(0, Math.min(t, all)), X = o.x + Math.cos(o.h) * o.v * 0.6 * tt, Y = o.y + Math.sin(o.h) * o.v * 0.6 * tt; x = X + (x - X) * q; y = Y + (y - Y) * q; } }
    return { x: x, y: y };
  }
  function dogFly(g, u, d, alpha, s) {
    const t = Math.max(0, (g.ticks + alpha - u.dogA) / 10), w = u.dogW ? 1 : 0, p = dogAt(d, w, t), b = dogAt(d, w, Math.max(0, t - 0.05)), c = dogAt(d, w, t + 0.05), h = Math.atan2(c.y - b.y, c.x - b.x), v = d.w * d.A * (d.eight ? 1.05 : 0.82);
    s.x = p.x; s.y = p.y; s.h = h; s.dog = true; s.back = null; s.w = u.leg === 0 && u.job ? s.w : null; s.sp = v / 10;
    return { x: p.x, y: p.y, a: h, up: 1, dn: 1, shot: null, start: false, rest: 1e9, touch: false, left: 1e9, at: function (k) { const q = t - k / v; return q >= 0 ? dogAt(d, w, q) : { x: p.x - Math.cos(h) * k, y: p.y - Math.sin(h) * k }; }, dog: { t: t, d: d, w: w, at: dogAt } };
  }
  // Planes whose unit has landed in the simulation but that are still coming in on the screen: draw(u) for each.
  // Only those that were in sight at the end and were not shot down
  const LAND = new Set();
  F.after = function (g, alpha, now, draw) {
    for (const u of LAND) {
      const s = P.get(u), w = s && s.w;
      if (u.active) { if (now - s.seen > 3000) LAND.delete(u); continue; }
      if (s.gone === undefined) { s.gone = now; if (now - s.seen > 400 || s.prog + 2.5 * u.speed / u.dist < 1) { LAND.delete(u); continue; } }
      if (!w || !w.dn || !w.dg.active || g.ticks + alpha - w.t0 > w.T + 1 || g.ticks < w.t0) { LAND.delete(u); continue; }
      draw(u);
    }
  };
  // ---------- where they go (30.12.2026, Lenno: «one does not understand where the planes go») ----------
  // From every own plane the rest of its way as it will really be flown: out a clear line of running dashes to its target,
  // with a cross there, how many of what and the seconds left; home a faint line of dots to its runway. Of others only those
  // seen that come for the person, in red. Planes of one order share a line. hid(u): not seen in the fog
  const WAYS = new Map(), BLUE = '#8fe0ff', RED = '#ff7a68', DARK = 'rgba(9,15,22,.55)', MAXWAY = 40;
  F.ways = function (ctx, g, alpha, z, ox, oy, cw, ch, now, hid) {
    const h = g.human; if (!h || !g.nukes) return; const S = g.S || 1, cell = 7 * S; WAYS.clear();
    for (const u of g.nukes) {
      if (!u.active || !G.isPlane(u.type) || u.type === UT.CARGO || u.delay > 0 || u.dogE || (u.type === UT.FIGHTER && u.leg === 0 && !u.job) || (u.job === 'cap' && u.leg !== 1 && u.prog >= 1)) continue;
      const own = u.owner === h; if (!own && (u.leg === 1 || u.tid !== h.id || (hid && hid(u)))) continue;
      const t = u.leg !== 1 && u.tgt && u.tgt.active ? u.tgt : null, tx = t ? t.x : u.dx, ty = t ? t.y : u.dy;
      const key = u.owner.id + ':' + (u.leg === 1 ? 1 : 0) + ':' + u.home + ':' + (u.leg === 1 ? Math.round(u.sx / cell) * 9973 + Math.round(u.sy / cell) : Math.round(tx / cell) * 9973 + Math.round(ty / cell)) + ':' + u.type;
      const e = WAYS.get(key), left = (1 - u.prog) * u.dist / u.speed;
      if (!e) { if (WAYS.size < MAXWAY) WAYS.set(key, { u: u, n: 1, own: own, tx: tx, ty: ty, on: !!t, first: left, last: left }); }
      else { e.n++; e.first = Math.min(e.first, left); if (left > e.last) { e.last = left; e.u = u; } }   // the line starts at the last of them
    }
    if (!WAYS.size) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '600 13px "Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
    for (const e of WAYS.values()) {
      const u = e.u, back = u.leg === 1, X = (e.tx + 0.5) * z + ox, Y = (e.ty + 0.5) * z + oy, x0 = (u.x + 0.5) * z + ox, y0 = (u.y + 0.5) * z + oy, m = 60;
      if (Math.max(x0, X) < -m || Math.max(y0, Y) < -m || Math.min(x0, X) > cw + m || Math.min(y0, Y) > ch + m) continue;
      const f = F.plane(g, u, alpha, now), left = f.left, c = e.own ? BLUE : RED; if (!(left > 0) || left > 1e8) continue;
      const N = Math.max(8, Math.min(28, Math.ceil(left * z / 24))); let ex = NaN, ey = 0; ctx.beginPath();
      for (let i = 0; i <= N; i++) { const p = f.at(-left * i / N), x = (p.x + 0.5) * z + ox, y = (p.y + 0.5) * z + oy; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); if (x > 24 && y > 110 && x < cw - 24 && y < ch - 150) { ex = x; ey = y; } }   // the last point well in the picture
      if (back) { ctx.setLineDash([1, 7]); ctx.lineWidth = 2; ctx.strokeStyle = c; ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1; continue; }
      if (e.on) ctx.lineTo(X, Y);   // (its missiles fly the rest)
      if (e.own && u.goals) for (const t of u.goals) ctx.lineTo((t % g.W + 0.5) * z + ox, (((t / g.W) | 0) + 0.5) * z + oy);   // a bomber's further goals
      ctx.setLineDash([]); ctx.lineWidth = 4; ctx.strokeStyle = DARK; ctx.stroke();
      ctx.setLineDash([9, 8]); ctx.lineDashOffset = -(now / 40) % 17; ctx.lineWidth = 2; ctx.strokeStyle = c; ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      const off = X < 0 || Y < 0 || X > cw || Y > ch, out = off || Y < 110 || Y > ch - 150; if (off && ex !== ex) continue; const at = out && ex === ex, lx0 = at ? ex : X, ly = at ? ey : Y;   // a target outside the picture or under the bars: the words stand where the line leaves it
      const r = Math.max(8, Math.min(15, z * 1.4)); if (!off) { ctx.beginPath(); ctx.arc(X, Y, r, 0, TAU); for (let i = 0; i < 4; i++) { const a = Math.cos(i * TAU / 4), b = Math.sin(i * TAU / 4); ctx.moveTo(X + a * r * 0.55, Y + b * r * 0.55); ctx.lineTo(X + a * r * 1.45, Y + b * r * 1.45); }
      ctx.lineWidth = 4.5; ctx.strokeStyle = DARK; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = c; ctx.stroke(); }
      const sec = Math.max(1, Math.ceil(e.first / 10)), name = u.job === 'cap' ? 'Patrouille' : u.type === UT.CAS ? 'A-10' : G.modelName(G.modelLine(u.type), u.mk) || 'Drohne', txt = (e.n > 1 ? e.n + ' × ' : '') + name + ' · ' + sec + ' s';
      const w = ctx.measureText(txt).width + 12, lx = lx0 + r * 1.6 + 4 + w > cw ? lx0 - r * 1.6 - 4 - w : lx0 + r * 1.6 + 4; ctx.fillStyle = e.own ? 'rgba(13,20,27,.88)' : 'rgba(150,26,18,.92)'; ctx.beginPath(); ctx.roundRect(lx, ly - 10, w, 20, 5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(txt, lx + 6, ly + 0.5);
    }
    ctx.restore();
  };
  // A fighter after a bomber or a cruise missile (27.12.2026, Lenno: «they just spawn; let them start cleanly and fly a
  // real curve»): the simulation's hunt is reckoned ahead once, then its way is laid from the runway or the catapult in
  // arcs to where it fires, so that it is there in time: beside or behind the bomber as it is shown then, nose to it; or
  // on the tail of the missile. Laid anew from where it is when the hunted one turns for home.
  // F.aim (src/06_view.js): where the missile it hunts is shown
  F.aim = null;
  // ticks until the simulation's fighter has it; where the hunted one is then goes to HIT
  const HIT = { x: 0, y: 0, prog: 0, leg: 0 };
  function chase(g, u, n) {
    const sp = u.speed, bomb = n.type === UT.BOMBER, reach = g.eco ? Math.max(sp, g.aamR(u.owner, u.mk)) : bomb ? Math.max(sp, (G.LANG && G.LANG.fighterShot || 9) * (g.S || 1)) : sp, late = g.eco ? u.wait | 0 : 0; let x = u.x, y = u.y, s = n.prog * n.dist, leg = n.leg || 0, t = 0;
    for (; t < 1500; t++) {
      let d = s, l = leg; if (d > n.dist) { if (leg || !bomb) break; d -= n.dist; l = 1; }
      const q = d / n.dist, X = l !== leg ? n.dx + (n.sx - n.dx) * q : n.sx + (n.dx - n.sx) * q, Y = l !== leg ? n.dy + (n.sy - n.dy) * q : n.sy + (n.dy - n.sy) * q, dx = X - x, dy = Y - y, e = Math.hypot(dx, dy); HIT.x = X; HIT.y = Y; HIT.prog = q; HIT.leg = l;
      if (t >= late) { if (e <= reach) break; x += dx / e * sp; y += dy / e * sp; } s += n.speed;
    }
    return Math.max(1, t);
  }
  // where the hunted one will be shown in T ticks, and its heading
  function then(g, n, T, alpha, now) {
    if (n.type === UT.BOMBER) {
      F.plane(g, n, alpha, now); const s = P.get(n), w = s.w; if (HIT.leg === (n.leg || 0)) { const q = w.free ? flown(w, g.ticks + T - w.t0) : HIT.prog * w.len, p = placeOn(g, w, q); return { x: p.x, y: p.y, h: headOf(g, w, q, p) }; }
      return { x: HIT.x, y: HIT.y, h: Math.atan2(n.sy - n.dy, n.sx - n.dx) };
    }
    const q = HIT.prog, lift = F.lift ? F.lift(n, q) : 0; return { x: n.sx + (n.dx - n.sx) * q, y: n.sy + (n.dy - n.sy) * q - lift, h: Math.atan2(n.dy - n.sy, n.dx - n.sx) };
  }
  // 27.12.2026 (Lenno: «it need not fly up right behind it; it may shoot something homing from a distance»): FIRE: how far
  // off it lets its missile go (fields of OpenFront's map), FLY: the missile's flight, ticks. Then it breaks off in an
  // arc towards home (OFF: its radius) while the missile finds its own way
  // Later that day (Lenno: «far too fast, hectic, and all alike»): it never flies faster than PACE x its cruise nor turns in a
  // tighter arc than RT; what is left of the way, however far, is its missile's (FLY: up to so many ticks). Each has a way
  // of its own (by its number): from how far, to which side, how wide it turns
  const FIRE = 30, FLY = 22, OFF = 16, PACE = 1.08, RT = [10, 8, 6.5];
  const own = function (id, k) { const s = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  function planHunt(g, u, s, n, alpha, now) {
    const S = g.S || 1, f = homeOf(g, u, s), old = s.w && s.w.hunt ? s.w : null, gone = Math.hypot(u.x - u.sx, u.y - u.sy), T = chase(g, u, n), E = then(g, n, T, alpha, now), bomb = n.type === UT.BOMBER, fresh = !old && gone < 14 * S && isField(f);
    const w = { hunt: true, of: n, nleg: n.leg || 0, up: null, dn: null, run: 0, in: 0, v: u.speed, end: E, v0: old ? s.sp || u.speed : 0, flown: old ? s.q || 0 : 0, t0: fresh ? g.ticks - gone / u.speed : g.ticks + alpha }; w.T = Math.max(1, g.ticks + T - w.t0); const from = FIRE * (0.85 + 0.5 * own(u.id, 3)); w.fly = Math.min(FLY, w.T * 0.55, from * S / (1.9 * u.speed));   // (its missile is always clearly faster than it, and so leads from the start)
     w.T -= w.fly;   // (T: when it fires)
    if (fresh) { w.up = ground(g, f, false, E.x - u.sx); w.ug = f; w.a = w.up; w.run = w.up.run + 3 * S; } else w.a = { x: s.x === undefined ? u.x : s.x, y: s.y === undefined ? u.y : s.y, h: s.h === undefined ? Math.atan2(E.y - u.y, E.x - u.x) : s.h };
    w.o = ahead(w.a, w.run); let best = 1e9;
    const wide = 0.85 + 0.4 * own(u.id, 1), side = 0.55 * (own(u.id, 2) - 0.5), cap = PACE * u.speed * w.T;
    for (const r0 of RT) {
      const r = r0 * wide;
      // the places to fire from: behind it, astern to either side, abeam; the front only at a price
      for (const k of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2]) {
        const h = E.h + k + side, b = { x: E.x - Math.cos(h) * from * S, y: E.y - Math.sin(h) * from * S, h: h }, d = dubins(w.o, b, r * S), l = d[5] * (1 + 0.12 * Math.abs(k)) + (RT[0] - r0) * 5 * S; if (l < best) { best = l; w.r = r * S; w.d = d; w.b = b; }
      }
      if (w.run + w.d[5] < cap) break;
    }
    w.len = Math.min(w.run + w.d[5], cap); w.or = OFF * (0.8 + 0.5 * own(u.id, 4)); return w;   // (too short a time: it fires from farther off)
  }
  function hunt(g, u, alpha, s, now) {
    const S = g.S || 1, n = u.target; let w = s.w;
    if (n && n.active && (!w || !w.hunt || w.of !== n || (w.nleg !== (n.leg || 0) && s.q > w.run && !w.off))) w = s.w = planHunt(g, u, s, n, alpha, now);
    if (!w || !w.hunt) { const x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha, h = s.h || 0; return { x: x, y: y, a: h, up: 1, dn: 1, shot: null, start: false, rest: 1e9, touch: false, left: 1e9, at: function (k) { return { x: x - Math.cos(h) * k, y: y - Math.sin(h) * k }; } }; }
    const t = g.ticks + alpha - w.t0, k = Math.max(0, t / w.T), all = w.len; let q;
    if (k >= 1) {   // it has fired: round towards home, from the speed it has to its cruise
      if (!w.off) { const e = placeOn(g, w, all), h = headOf(g, w, all - 0.2 * S, e), f = homeOf(g, u, s), m = f ? norm(Math.atan2(f.y - e.y, f.x - e.x) - h) : Math.PI; w.off = { x: e.x, y: e.y, h: h, turn: m || 1e-3, v: Math.max(w.v * 0.6, Math.min(2 * w.v, s.sp || w.v)) }; }
      const tt = t - w.T; q = all + 0.75 * w.v * tt + (w.off.v - 0.75 * w.v) * 5 * (1 - Math.exp(-tt / 5));
    } else if (w.up) q = late(k * all, all * 0.25, all);
    else { const v0 = Math.min(w.v0, 1.8 * all / w.T); q = v0 * t + (all - v0 * w.T) * k * k; }
    // the point of the way at q; past its end on the arc away
    const spot = function (q) {
      if (!w.off || q <= all) return placeOn(g, w, q);
      const o = w.off, r = w.or * S, d = q - all, s1 = o.turn > 0 ? 1 : -1, a = Math.min(d / r, Math.abs(o.turn)), e = d - a * r, h = o.h + s1 * a;
      return { x: o.x + s1 * r * (Math.sin(h) - Math.sin(o.h)) + Math.cos(h) * e, y: o.y - s1 * r * (Math.cos(h) - Math.cos(o.h)) + Math.sin(h) * e, h: h };
    };
    const p = spot(q), h = w.off ? p.h : headOf(g, w, Math.min(q, all), p); if (s.at !== undefined && t > s.at) s.sp = Math.max(0, (q - (s.q || 0)) / (t - s.at)); s.at = t; s.q = q;
    if (s.sp > 3 * w.v) s.sp = 3 * w.v; s.x = p.x; s.y = p.y; s.h = h;
    let shot = null; const k1 = (t - w.T) / w.fly;
    if (n && n.active && w.off) { const B = n.type === UT.BOMBER ? P.get(n) : F.aim ? F.aim(n, alpha, g) : null; if (B && B.x !== undefined) shot = { x0: w.off.x, y0: w.off.y, h: w.off.h, x: B.x, y: B.y, k: Math.min(1, k1) }; }
    return { x: p.x, y: p.y, a: h, up: w.up ? smooth((q - w.up.run * 0.85) / (18 * S)) : 1, dn: 1, shot: shot, start: !!w.up && q < w.up.run * 1.1, rest: 1e9, touch: false, left: 1e9, deck: isDeck(w.ug), at: function (k) { return spot(q - k); } };
  }

  // ---------------------------------------------------------------- missiles at one target (26.12.2026, Lenno: «not only one rocket»)
  // u.w (src/04f_waffen.js, missile): 1 at a ship: drops off the wing, skims the waves, weaves in the end, jumps up and dives;
  // 2 a guided bomb: no engine, it falls all the way; 3 a missile from afar: round one side, up at the end and down steeply;
  // 4 out of a ship: straight up on its booster, over, and in a long S low over the land. All in fields: o = { x, y on the
  // ground, h height, p 0..1 of the way, burn }
  const SHOT = new WeakMap(), LEFT = [0, 0.9, 3.4, 1, 1.1];
  const HANG = [0, 1.42, 3.4, 1.3, 0];   // how high it hangs at the start (its height there below): the plane is drawn on the ground's place
  // where the plane or ship that fires u is shown: { x, y }, in fields
  F.mouth = function (g, u) {
    let v = null; for (const e of g.units) if (e.id === u.by) { v = e; break; } if (!v) return null;
    if (v.type === UT.WARSHIP) return G.Rework && G.Rework.boxAt ? G.Rework.boxAt(g, v) : v.vx === undefined ? null : { x: v.vx, y: v.vy };
    // (27.12.2026: a plane outside the picture is not posed: then its missile came out of where it was seen last)
    let s = P.get(v); if (G.isPlane(v.type) && F.now !== undefined && (!s || F.now - (s.seenAt || 0) > 120)) { F.plane(g, v, 0, F.now); s = P.get(v); }
    return s && s.x !== undefined ? s : null;
  };
  const bump = function (p, a, b, c) { return p <= a || p >= c ? 0 : p < b ? smooth((p - a) / (b - a)) : 1 - smooth((p - b) / (c - b)); };
  F.shotAt = function (g, u, p, o) {
    let m = SHOT.get(u);
    if (!m) {   // it leaves the plane or ship where that is shown, not where the simulation has it (27.12.2026, Lenno: «the bombs do not come out of them»)
      let x = u.sx, y = u.sy; const q = u.by ? F.mouth(g, u) : null; if (q) { x = q.x; y = q.y + (u.w === 4 ? 0 : HANG[u.w] * (g.S || 1)); }
      m = { x: x, y: y, d: Math.max(1, Math.hypot(u.dx - u.sx, u.dy - u.sy)), s: u.id % 2 ? 1 : -1 }; SHOT.set(u, m);
    }
    const S = g.S || 1, t = u.tgt, on = t && t.active && t.vx !== undefined && Math.abs(t.vx - t.x) + Math.abs(t.vy - t.y) < 60 * S, e = !on && G.Abschuss ? G.Abschuss.off(g, u.dx, u.dy) : NO, r = m.sx === undefined || on ? 0 : 1 - Math.min(1, u.prog), dx = (on ? t.vx : u.dx + e[0] + (r ? m.sx * r : 0)) - m.x, dy = (on ? t.vy : u.dy + e[1] + (r ? m.sy * r : 0)) - m.y, D = Math.hypot(dx, dy) || 1, A = m.s * Math.min(D * 0.16, 7 * S); p = p < 0 ? 0 : p > 1 ? 1 : p;
    if (on) { m.sx = t.vx - t.x; m.sy = t.vy - t.y; }   // (sunk by another one before this came: it flies on to where the ship was, without a jump)
    let off = 0, h = 0, b = 1;
    if (u.w === 1) { h = S * (1.3 * (1 - smooth(p / 0.14)) + 0.12 + 1.5 * bump(p, 0.86, 0.94, 1.001)); off = m.s * 0.75 * S * Math.sin(p * 40) * bump(p, 0.45, 0.7, 0.9); b = p < 0.07 ? 0 : 0.5; }
    else if (u.w === 2) { h = LEFT[2] * S * (1 - p * p); off = m.s * 0.25 * S * Math.sin(p * 9) * (1 - p); b = 0; }
    else if (u.w === 3) { h = S * (1 * (1 - p) + 0.3 + 2.8 * bump(p, 0.74, 0.88, 1.001)); off = A * Math.sin(Math.PI * Math.pow(p, 0.8)); b = p < 0.05 ? 0 : 0.7; }
    else { h = S * (5.5 * bump(p, -0.001, 0.12, 0.34) + 0.7 * (1 - smooth((p - 0.9) / 0.1)) * smooth(p / 0.1)); off = A * Math.sin(TAU * p) * smooth(p / 0.2); b = p < 0.13 ? 1.5 : 0.6; }
    o.x = m.x + dx * p - dy / D * off; o.y = m.y + dy * p + dx / D * off; o.h = h; o.p = p; o.burn = b; return o;
  };
  // how far it has come: one after a ship starts anew every tick (tickNuke), so from where it began
  F.shotK = function (g, u, alpha) {
    F.shotAt(g, u, 0, SO); const m = SHOT.get(u), step = alpha * u.speed + (u.w === 1 && !(u.tgt && u.tgt.active) ? u.prog * u.dist : 0);
    if (u.w !== 1) return Math.min(1, u.prog + step / u.dist);
    const left = Math.max(0, Math.hypot(u.dx - u.sx, u.dy - u.sy) - step), gone = Math.hypot(u.sx - m.x, u.sy - m.y) + step; return gone / Math.max(1e-6, gone + left);
  };
  const SO = {};
  F.shot = function (g, u, alpha, o) { return F.shotAt(g, u, F.shotK(g, u, alpha), o); };

  // ---------------------------------------------------------------- rockets
  const M = new WeakMap();
  // Where a rocket starts: the hole it comes out of, in fields from the middle of its silo's tile, and how much
  // later than the simulation's it is on its way (it rises slowly, by a third of the way it has caught up)
  F.rocket = function (g, u, away) {
    let m = M.get(u); if (m && !(m.hold && away < m.hold)) return m;
    if (m || !(g.structAt && g.structAt.get(Math.round(u.sy) * g.W + Math.round(u.sx)))) {   // out of a submarine: up first, a hatch opens, then it comes
      if (!m && u.owner && u.owner.units && G.Rework.tube) {
        // the very boat that fired (u.by), else the nearest (until 27.12.2026 the first ship round about: it came out of an escort)
        let v = null, b = 12 * (g.S || 1); for (const w of u.owner.units) if (w.type === UT.WARSHIP && w.active) { if (w.id === u.by) { v = w; break; } const d = Math.abs(w.x - u.sx) + Math.abs(w.y - u.sy) + (w.cls === 2 ? 0 : 6); if (d < b) { b = d; v = w; } }
        if (v) { m = { x: 0, y: 0, silo: true, hold: Math.min(1.3, 0.045 * u.dist / u.speed), ship: v }; M.set(u, m); }
      }
      if (m) { const q = m.ship.cls === 2 ? G.Rework.tube(g, m.ship, u, away) : G.Rework.boxAt(g, m.ship) || m.ship; m.x = q.x - u.sx; m.y = q.y - u.sy; return m; }
    }
    const v = g.structAt && g.structAt.get(Math.round(u.sy) * g.W + Math.round(u.sx)), q = v && v.type === UT.SILO && !v.cls && G.Rework.hole ? G.Rework.hole(g, v, u) : null;
    if (q || !v || !G.Rework.near) { m = { x: q ? q[0] : 0, y: q ? q[1] : 0, silo: !!q }; M.set(u, m); return m; }
    return NONE;
  };
  const NONE = { x: 0, y: 0, silo: false };
  F.rise = function (u, prog, hold) { if (hold) { const p0 = hold * 10 * u.speed / u.dist; prog = prog < p0 ? 0 : (prog - p0) / (1 - p0); } return rise(u, prog); };
  // 26.12.2026 (Lenno: «it comes out slantwise, that looks terrible»): the great rockets and the short range one stand up
  // straight out of the ground, slowly at first, and lean over into their arc bit by bit. o.g: the share of the way over
  // the ground, o.h: the share of the arc's height it has so far; both are those of the simulation from BEND of the way on
  F.climb = function (u, prog, hold, o) {
    const D = u.dist / u.speed / 10, t = prog * D - hold, e = Math.max(0, Math.min(1, t / Math.min(u.type === UT.SRBM ? 4 : 8, 0.5 * D))), s = G.PIX_STYLE.rework && u.type !== UT.SRBM ? e * e * e * (6 * e * e - 15 * e + 10) : e * e * (3 - 2 * e); o.g = prog * s * s; o.h = s; return o;
  };
  const rise = function (u, prog) { const all = u.dist, a = Math.min(all * 0.36, u.speed * 34), d = prog * all, w = Math.max(0, 1 - prog / 0.45); return (d - a / 2 * (1 - Math.exp(-2 * d / a)) * w * w) * (1 - Math.exp(-0.9 * d / a) * w * w) / all; };   // (27.12.2026: the last factor: it lifts off slowly, as a heavy rocket does)
})();
