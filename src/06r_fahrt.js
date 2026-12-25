// Pixel version, «Rework» (25.12.2026, Lenno: «the ships sail a bit oddly, the swaying»): how a ship is shown on
// its way. The simulation's way runs from field to field in eight directions; read straight off, a ship on a
// shallow slant nods at every step of it. Here the way is evened out once, when it is new (never over land,
// its ends stay), the bow turns towards it with a rate and a run-up of its own, by time and not by frames, and
// a new order is taken up gently instead of with a jump. The wake lies on the way sailed. Display only.
(function () {
  'use strict';
  const G = globalThis.G, UT = G.UT, TAU = Math.PI * 2, F = G.Fahrt = {};
  const norm = function (a) { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
  // three running means over ±r points, narrower towards both ends
  function mean(src, n, r) {
    const out = new Float32Array(2 * n), sx = new Float64Array(n + 1), sy = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { sx[i + 1] = sx[i] + src[2 * i]; sy[i + 1] = sy[i] + src[2 * i + 1]; }
    for (let i = 0; i < n; i++) { const q = Math.min(r, i, n - 1 - i), a = i - q, b = i + q + 1, k = 1 / (b - a); out[2 * i] = (sx[b] - sx[a]) * k; out[2 * i + 1] = (sy[b] - sy[a]) * k; }
    return out;
  }
  // the evened way of a list of fields: x, y per point
  F.even = function (path, W, H, land, r) {
    const n = path.length, raw = new Float32Array(2 * n); for (let i = 0; i < n; i++) { raw[2 * i] = path[i] % W; raw[2 * i + 1] = (path[i] / W) | 0; }
    if (n < 5) return raw;
    const p = mean(mean(mean(raw, n, r), n, r), n, r);
    if (!land) return p;
    // where it would run over land, back towards the way itself: how far each point may go, the least of its
    // neighbours, and that evened too, so that the way back is no corner
    const dry = function (x, y) { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= W || y >= H || land[y * W + x] > 0; };
    let any = false; const c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const X = raw[2 * i], Y = raw[2 * i + 1], dx = p[2 * i] - X, dy = p[2 * i + 1] - Y; let k = 1;
      if (!dry(X, Y)) while (k > 0 && (dry(X + dx * k, Y + dy * k) || dry(X + dx * k * 0.5, Y + dy * k * 0.5))) k -= 0.25;
      if (k < 1) any = true; c[i] = k < 0 ? 0 : k;
    }
    if (!any) return p;
    const m = new Float32Array(n), R = 5; for (let i = 0; i < n; i++) { let v = 1; for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) if (c[j] < v) v = c[j]; m[i] = v; }
    for (let i = 0; i < n; i++) { let s = 0, q = 0; for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) { s += m[j]; q++; } s /= q; p[2 * i] = raw[2 * i] + (p[2 * i] - raw[2 * i]) * s; p[2 * i + 1] = raw[2 * i + 1] + (p[2 * i + 1] - raw[2 * i + 1]) * s; }
    return p;
  };
  F.at = function (p, f, out) { const n = p.length / 2 - 1; if (f <= 0) { out.x = p[0]; out.y = p[1]; return out; } if (f >= n) { out.x = p[2 * n]; out.y = p[2 * n + 1]; return out; } const i = f | 0, k = f - i; out.x = p[2 * i] + (p[2 * i + 2] - p[2 * i]) * k; out.y = p[2 * i + 1] + (p[2 * i + 3] - p[2 * i + 1]) * k; return out; };
  // the greatest turn of a ship (radians a second) and how fast it gets there: a battleship and a carrier slowest
  const HN = 24;   // points kept of where it was, half a tile apart
  const TURN = [1.5, 0.95, 1.3, 0.8, 1.35, 1.3];
  const WAYS = new WeakMap(), ST = new WeakMap(), A = { x: 0, y: 0 }, B = { x: 0, y: 0 };
  function way(g, path) { let p = WAYS.get(path); if (!p) { p = F.even(path, g.W, g.H, g.map && g.map.land, Math.max(3, Math.round(4 * (g.S || 1)))); WAYS.set(path, p); } return p; }
  F.wayOf = function (g, u) { return way(g, u.path); };
  // sets u.vx, u.vy (fields) and u.va (its heading)
  F.pose = function (g, u, alpha, now) {
    let s = ST.get(u); const fresh = !s; if (!s) { s = { h: new Float32Array(2 * HN), hn: 0, hi: 0, x: 0, y: 0, tx: 0, ty: 0, a: u.va || 0, w: 0, ox: 0, oy: 0, t: now, path: null, p: null, f: 0, dir: 1, go: 0 }; ST.set(u, s); }
    const dt = Math.max(0, now - s.t) / 1000, gone = dt > 0.5; s.t = now;
    const path = u.path; let x, y, want, run = false;
    if (path && path.length > 1 && path[u.pi] === u.tile) {
      const n = path.length - 1, dir = u.retreat ? -1 : 1, f0 = u.pi + dir * ((u.mv || 0) + (u.st === g.ticks ? alpha * (u.sr || g.pace) : 0)), f = f0 < 0 ? 0 : f0 > n ? n : f0;
      if (s.path !== path) { s.path = path; s.p = way(g, path); s.new = true; }
      s.f = f; s.dir = dir; F.at(s.p, f, A); x = A.x; y = A.y; run = dir > 0 ? f < n - 0.01 : f > 0.01;
      F.at(s.p, f - 1.5, A); F.at(s.p, f + 1.5, B); if (Math.abs(B.x - A.x) + Math.abs(B.y - A.y) > 0.05) want = Math.atan2((B.y - A.y) * dir, (B.x - A.x) * dir);
    } else { x = u.px + (u.x - u.px) * alpha; y = u.py + (u.y - u.py) * alpha; if (u.x !== u.px || u.y !== u.py) want = Math.atan2(u.y - u.py, u.x - u.px); if (s.path) { s.path = null; s.new = true; } }
    if (want === undefined) want = s.a;
    if (fresh || gone) { s.ox = s.oy = 0; s.a = want; s.w = 0; s.go = run ? 1 : 0; s.new = false; s.hn = 0; }
    else {
      // a new way: it stands where it stood and takes the difference back over about a second
      if (s.new) { s.new = false; const dx = s.x - x, dy = s.y - y; if (dx * dx + dy * dy < 64 * (g.S || 1)) { s.ox = dx; s.oy = dy; } else s.ox = s.oy = 0; }
      // it runs where its bow points, not sideways: while it still turns into its course it swings out, and comes
      // back onto it over about a second
      const S = g.S || 1, mx0 = x - s.tx, my0 = y - s.ty, go = Math.hypot(mx0, my0); if (go < 3 * S && go > 0) { s.ox += Math.cos(s.a) * go - mx0; s.oy += Math.sin(s.a) * go - my0; }
      const k = Math.exp(-dt * 1.3); s.ox *= k; s.oy *= k; const l = Math.hypot(s.ox, s.oy), cap = 3.5 * S; if (l > cap) { s.ox *= cap / l; s.oy *= cap / l; }
      if (g.map && g.map.land && l > 0.3) { const L = g.map.land, W = g.W, dry = function (q) { return L[Math.round(y + s.oy * q) * W + Math.round(x + s.ox * q)] > 0; }; if (dry(1) && !L[Math.round(y) * W + Math.round(x)]) { s.ox *= 0.85; s.oy *= 0.85; } }
      // the bow: a damped spring towards the course, never faster than the ship can turn; about: a little quicker
      const mx = (u.type === UT.WARSHIP ? TURN[u.cls || 0] || 1.2 : u.type === UT.TRADE ? 1.4 : 2.4) * (Math.abs(norm(want - s.a)) > 1.9 ? 1.6 : 1), n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;
      for (let i = 0; i < n; i++) { const d = norm(want - s.a); s.w += (d * 9 - s.w * 6) * h; if (s.w > mx) s.w = mx; else if (s.w < -mx) s.w = -mx; s.a += s.w * h; }
      s.a = norm(s.a); s.go += ((run ? 1 : 0) - s.go) * (1 - Math.exp(-dt * (run ? 1.6 : 0.8)));
    }
    s.tx = x; s.ty = y; s.x = x + s.ox; s.y = y + s.oy;
    if (!s.hn || Math.hypot(s.x - s.h[2 * s.hi], s.y - s.h[2 * s.hi + 1]) > 0.5 * (g.S || 1)) { s.hi = (s.hi + 1) % HN; s.h[2 * s.hi] = s.x; s.h[2 * s.hi + 1] = s.y; if (s.hn < HN) s.hn++; } u.va = s.a; u.vx = s.x; u.vy = s.y;
  };
  // how much it is under way (0 lying, 1 at speed: eased, for the wake)
  F.speed = function (u) { const s = ST.get(u); return s ? s.go : 0; };
  // The water it has passed: the point k fields behind it (out: { x, y }), from where it was really shown; false where
  // nothing is known any more. reach: how far back that goes
  F.behind = function (u, k, out) {
    const s = ST.get(u); if (!s) return false; let x = s.x, y = s.y;
    for (let i = 0; i < s.hn; i++) { const j = (s.hi - i + HN) % HN, X = s.h[2 * j], Y = s.h[2 * j + 1], l = Math.hypot(X - x, Y - y); if (k <= l) { const q = l > 0 ? k / l : 0; out.x = x + (X - x) * q; out.y = y + (Y - y) * q; return true; } k -= l; x = X; y = Y; }
    return false;
  };
  F.reach = function (u) { const s = ST.get(u); if (!s) return 0; let x = s.x, y = s.y, r = 0; for (let i = 0; i < s.hn; i++) { const j = (s.hi - i + HN) % HN, X = s.h[2 * j], Y = s.h[2 * j + 1]; r += Math.hypot(X - x, Y - y); x = X; y = Y; } return r; };
})();
