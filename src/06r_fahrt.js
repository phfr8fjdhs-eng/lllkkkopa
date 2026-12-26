// Pixel version, «Rework» (25.12.2026, Lenno: «the ships sail a bit oddly, the swaying»): how a ship is shown on
// its way. The simulation's way runs from field to field in eight directions; read straight off, a ship on a
// shallow slant nods at every step of it. Here the way is evened out once, when it is new (never over land,
// its ends stay), the ship is steered along it like a real one, by time and not by frames, and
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
  // 25.12.2026: the game's way goes a stretch aslant, a stretch straight, and so on: long waves on the open sea. Here it
  // is drawn taut: from a point as far ahead as the straight line stays on water and no point of the way lies more
  // than `far` fields beside it (at most 400 points). Every point keeps its number, so the ship is where the game has it
  function taut(raw, n, W, H, land, far) {
    const out = raw.slice(), f2 = far * far;
    const ok = function (i, j) {
      const ax = raw[2 * i], ay = raw[2 * i + 1], dx = (raw[2 * j] - ax) / (j - i), dy = (raw[2 * j + 1] - ay) / (j - i);
      for (let k = i + 1; k < j; k++) {
        const x = ax + dx * (k - i), y = ay + dy * (k - i), ex = raw[2 * k] - x, ey = raw[2 * k + 1] - y;
        if (ex * ex + ey * ey > f2 || (land && land[Math.round(y) * W + Math.round(x)] > 0)) return false;
      }
      return true;
    };
    for (let i = 0; i < n - 1;) {
      let j = Math.min(n - 1, i + 1), step = 8;
      while (j < n - 1 && step >= 1) { const q = Math.min(n - 1, j + step); if (q - i <= 400 && ok(i, q)) j = q; else step >>= 1; }
      for (let k = i + 1; k < j; k++) { const q = (k - i) / (j - i); out[2 * k] = raw[2 * i] + (raw[2 * j] - raw[2 * i]) * q; out[2 * k + 1] = raw[2 * i + 1] + (raw[2 * j + 1] - raw[2 * i + 1]) * q; }
      i = j;
    }
    return out;
  }
  // the evened way of a list of fields: x, y per point (far: drawn taut first, up to so many fields beside it)
  F.even = function (path, W, H, land, r, far) {
    const n = path.length; let raw = new Float32Array(2 * n); for (let i = 0; i < n; i++) { raw[2 * i] = path[i] % W; raw[2 * i + 1] = (path[i] / W) | 0; }
    if (far && n > 9) raw = taut(raw, n, W, H, land, far);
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
  const HN = 24;   // points kept of where it was, half a tile apart
  // the turning circle of a ship (its radius, fields of OpenFront's map): a carrier and a battleship the widest
  const CIRCLE = [3.6, 5.4, 4.4, 6.4, 3.8, 3.8], GO = { x: 0, y: 0 };
  const WAYS = new WeakMap(), ST = new WeakMap(), A = { x: 0, y: 0 }, B = { x: 0, y: 0 };
  // 25.12.2026 (Blackout: «the transport ship waves a bit too much on a long way; a little is good, it feels alive»):
  // the way of a transport or merchant ship is drawn taut (up to TAUT fields beside the game's) and evened over a longer
  // stretch than a warship's, CALM fields each way.
  // Also without «Rework» (View.pose)
  F.CALM = 9; F.TAUT = 5;
  function way(g, u) { const path = u.path; let p = WAYS.get(path); if (!p) { const S = g.S || 1, war = u.type === UT.WARSHIP; p = F.even(path, g.W, g.H, g.map && g.map.land, Math.max(3, Math.round((war ? 4 : F.CALM) * S)), war ? 0 : F.TAUT * S); WAYS.set(path, p); } return p; }
  F.wayOf = way;
  // sets u.vx, u.vy (fields) and u.va (its heading)
  F.pose = function (g, u, alpha, now) {
    let s = ST.get(u); const fresh = !s; if (!s) { s = { h: new Float32Array(2 * HN), hn: 0, hi: 0, x: 0, y: 0, tx: 0, ty: 0, a: u.va || 0, w: 0, ox: 0, oy: 0, t: now, path: null, p: null, f: 0, dir: 1, go: 0 }; ST.set(u, s); }
    const dt = Math.max(0, now - s.t) / 1000, gone = dt > 0.5; s.t = now;
    // where the simulation has it (x, y), the point of its way a little ahead (GO) and how fast it goes there (v)
    const path = u.path, S = g.S || 1, R = (u.type === UT.WARSHIP ? CIRCLE[u.cls || 0] || 4 : u.type === UT.TRADE ? 3.4 : 1.8) * S; let x, y, want, run = false;
    if (path && path.length > 1 && path[u.pi] === u.tile) {
      const n = path.length - 1, dir = u.retreat ? -1 : 1, f0 = u.pi + dir * ((u.mv || 0) + (u.st === g.ticks ? alpha * (u.sr || g.pace) : 0)), f = f0 < 0 ? 0 : f0 > n ? n : f0;
      if (s.path !== path) { s.path = path; s.p = way(g, u); }
      s.f = f; s.dir = dir; F.at(s.p, f, A); x = A.x; y = A.y; run = dir > 0 ? f < n - 0.01 : f > 0.01;
      F.at(s.p, f - 1.5, A); F.at(s.p, f + 1.5, B); if (Math.abs(B.x - A.x) + Math.abs(B.y - A.y) > 0.05) want = Math.atan2((B.y - A.y) * dir, (B.x - A.x) * dir);
      const k = R * 1.1 + 1, e = f + dir * k, over = dir > 0 ? Math.max(0, e - n) : Math.max(0, -e); F.at(s.p, e, GO); if (over > 0) { const h = want === undefined ? s.a : want; GO.x += Math.cos(h) * over; GO.y += Math.sin(h) * over; }
    } else { x = u.px + (u.x - u.px) * alpha; y = u.py + (u.y - u.py) * alpha; if (u.x !== u.px || u.y !== u.py) { want = Math.atan2(u.y - u.py, u.x - u.px); run = true; } s.path = null; GO.x = x + Math.cos(want === undefined ? s.a : want) * R; GO.y = y + Math.sin(want === undefined ? s.a : want) * R; }
    if (want === undefined) want = s.a;
    if (fresh || gone || Math.hypot(s.x - x, s.y - y) > 14 * S) { s.ox = s.oy = 0; s.a = want; s.w = 0; s.v = 0; s.go = run ? 1 : 0; s.hn = 0; s.tx = x; s.ty = y; }
    else if (dt > 0) {
      // 27.12.2026 (Lenno: «they swim forwards and backwards and wobble until they turn by 180°»): the ship is steered, not
      // put on its way: it always runs where its bow points, comes round in its turning circle, and gives a little more or
      // less way so as to stay with the simulation's; lying still it does not turn on the spot
      const v0 = Math.min(Math.hypot(x - s.tx, y - s.ty) / dt, 30 * S); s.tv = s.tv === undefined ? v0 : s.tv + (v0 - s.tv) * (1 - Math.exp(-dt * 2.2));
      const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;
      for (let i = 0; i < n; i++) {
        const ex = x - s.x, ey = y - s.y, c = Math.cos(s.a), q = Math.sin(s.a), along = ex * c + ey * q, off = Math.hypot(ex, ey);
        const ask = run ? Math.max(s.tv * 0.35, Math.min(s.tv * 1.6 + 0.2 * S, s.tv + along * 0.7)) : along > 0.25 * S ? Math.min(s.v, along * 0.9) : 0;
        s.v += (ask - s.v) * (1 - Math.exp(-h * (ask > s.v ? 1.1 : 1.6)));
        const d = norm((run ? Math.atan2(GO.y - s.y, GO.x - s.x) : off > 0.6 * S && along > 0 && s.v > 0.1 * S ? Math.atan2(ey, ex) : s.a) - s.a), mx = Math.max(s.v, run ? 0.9 * S : 0) / R;
        s.w += (Math.max(-mx, Math.min(mx, d * 1.8)) - s.w) * (1 - Math.exp(-h * 3)); s.a += s.w * h; s.x += Math.cos(s.a) * s.v * h; s.y += Math.sin(s.a) * s.v * h;
      }
      s.a = norm(s.a); s.go += ((run ? 1 : 0) - s.go) * (1 - Math.exp(-dt * (run ? 1.6 : 0.8)));
      s.ox = s.x - x; s.oy = s.y - y; const l = Math.hypot(s.ox, s.oy), cap = R * 1.7 + 1, k = l > cap ? cap / l : run ? 1 : Math.exp(-dt * 0.12); s.ox *= k; s.oy *= k;
      if (g.map && g.map.land && l > 0.3) { const L = g.map.land, W = g.W, X = s.x + Math.cos(s.a) * 1.5 * S, Y = s.y + Math.sin(s.a) * 1.5 * S, dry = function (x, y) { return L[Math.round(y) * W + Math.round(x)] > 0; }; if ((dry(x + s.ox, y + s.oy) || dry(X, Y)) && !dry(x, y)) { const e = Math.exp(-dt * 4); s.ox *= e; s.oy *= e; if (dry(x + s.ox, y + s.oy)) { s.ox *= 0.85; s.oy *= 0.85; } } }
    }
    s.tx = x; s.ty = y; s.x = x + s.ox; s.y = y + s.oy;
    if (!s.hn || Math.hypot(s.x - s.h[2 * s.hi], s.y - s.h[2 * s.hi + 1]) > 0.5 * (g.S || 1)) { s.hi = (s.hi + 1) % HN; s.h[2 * s.hi] = s.x; s.h[2 * s.hi + 1] = s.y; if (s.hn < HN) s.hn++; } u.va = s.a; u.vx = s.x; u.vy = s.y;
  };
  // how much it is under way (0 lying, 1 at speed: eased, for the wake)
  F.speed = function (u) { const s = ST.get(u); return s ? s.go : 0; };
  // The water it has passed: the point k fields behind it (out: { x, y }), from where it was really shown; false where
  // nothing is known any more. reach: how far back that goes
  // Ships side by side on the screen (26.12.2026, Lenno: «they sail into each other»): far out a ship is drawn larger than
  // it is, and two ways may cross. The hulls push each other aside, softly, the smaller one more, and drift back when
  // there is room. L: the warships in sight, len(u): drawn length in pixels, z: pixels a field. Call after all are posed.
  const OFF = new WeakMap(); let offAt = 0;
  const half = function (l, a, x, y) { const c = Math.cos(a) * x + Math.sin(a) * y; return 0.5 * l * Math.sqrt(c * c + 0.12 * (1 - c * c)); };
  F.spread = function (g, L, len, z, now) {
    const dt = Math.min(0.1, Math.max(0, (now - offAt) / 1000)), back = Math.exp(-dt * 0.9), go = 1 - Math.exp(-dt * 5); offAt = now;
    let m = 0; for (const u of L) { let o = OFF.get(u); if (!o) { o = { x: 0, y: 0, l: 0, px: 0, py: 0 }; OFF.set(u, o); } o.l = len(u); if (o.l > m) m = o.l; o.x *= back; o.y *= back; o.px = o.py = 0; o.u = u; }
    L.sort(function (a, b) { return a.vy - b.vy || a.id - b.id; });
    for (let i = 0; i < L.length; i++) {
      const u = L[i], a = OFF.get(u);
      for (let j = i + 1; j < L.length; j++) {
        const v = L[j]; if ((v.vy - u.vy) * z > 2.5 * m) break;
        const b = OFF.get(v); let dx = (v.vx - u.vx) * z + b.x - a.x, dy = (v.vy - u.vy) * z + b.y - a.y; if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
        let d = Math.hypot(dx, dy); if (d < 0.5) { const w = u.id * 2.4; dx = Math.cos(w); dy = Math.sin(w); d = 1; }
        dx /= d; dy /= d; const need = half(a.l, u.va || 0, dx, dy) + half(b.l, v.va || 0, dx, dy) + 2 + 0.12 * m; if (d >= need) continue;
        // along the line between them, and a little to the side, so that two on one line pass each other
        const k = need - d, s = b.l / (a.l + b.l), h = (dx * Math.cos(u.va || 0) + dy * Math.sin(u.va || 0)) * 0.5, nx = dx - dy * h, ny = dy + dx * h;
        a.px -= nx * k * s; a.py -= ny * k * s; b.px += nx * k * (1 - s); b.py += ny * k * (1 - s);
      }
    }
    const land = g.map && g.map.land;
    for (const u of L) {
      const o = OFF.get(u); let x = o.x + o.px * go, y = o.y + o.py * go; const l = Math.hypot(x, y), cap = o.l * 0.9; if (l > cap) { x *= cap / l; y *= cap / l; }
      if (land && land[Math.round(u.vy + y / z) * g.W + Math.round(u.vx + x / z)] > 0) { x = o.x * 0.9; y = o.y * 0.9; }
      o.x = x; o.y = y; u.vx += x / z; u.vy += y / z;
    }
  };
  F.behind = function (u, k, out) {
    const s = ST.get(u); if (!s) return false; const X0 = u.vx - s.x, Y0 = u.vy - s.y; let x = s.x, y = s.y;
    for (let i = 0; i < s.hn; i++) { const j = (s.hi - i + HN) % HN, X = s.h[2 * j], Y = s.h[2 * j + 1], l = Math.hypot(X - x, Y - y); if (k <= l) { const q = l > 0 ? k / l : 0; out.x = x + (X - x) * q + X0; out.y = y + (Y - y) * q + Y0; return true; } k -= l; x = X; y = Y; }
    return false;
  };
  F.reach = function (u) { const s = ST.get(u); if (!s) return 0; let x = s.x, y = s.y, r = 0; for (let i = 0; i < s.hn; i++) { const j = (s.hi - i + HN) % HN, X = s.h[2 * j], Y = s.h[2 * j + 1]; r += Math.hypot(X - x, Y - y); x = X; y = Y; } return r; };
})();
