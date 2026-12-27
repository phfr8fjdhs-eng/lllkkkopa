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
  function way(g, u) { const path = u.path; let p = WAYS.get(path); if (!p) { const S = g.S || 1, war = u.type === UT.WARSHIP; p = F.even(path, g.W, g.H, g.map && g.map.land, Math.max(3, Math.round((war && !G.Rework ? 4 : F.CALM) * S)), war && !G.Rework ? 0 : F.TAUT * S); WAYS.set(path, p); } return p; }
  F.wayOf = way;
  // sets u.vx, u.vy (fields) and u.va (its heading)
  // 26.12.2026, all new (Lenno: «they sail into each other, wobble and turn oddly»; measured by test/seegang.js): the shown
  // ship is a vessel of its own that sails after the simulation's. It only ever moves where its bow points and turns only
  // while it runs, in its circle; it is never set back onto its place, lies still where it came to rest, keeps to the
  // right-hand side of its way (LANE), and gives way in time (F.spread) instead of being pushed aside.
  const LANE = [0.9, 1.6, 2.5];   // merchants, by size: fields beside the middle of the way, so that they meet and overtake side by side
  F.pose = function (g, u, alpha, now) {
    let s = ST.get(u); const fresh = !s; if (!s) { s = { h: new Float32Array(2 * HN), hn: 0, hi: 0, x: 0, y: 0, tx: 0, ty: 0, a: u.va || 0, w: 0, v: 0, tv: 0, t: now, path: null, p: null, go: 0, av: 0, sl: 1, wav: 0, wsl: 1, run: false }; ST.set(u, s); }
    const dt = Math.max(0, now - s.t) / 1000, gone = dt > 0.5; s.t = now;
    // where the simulation has it (x, y), the point of its way a little ahead (GO)
    const path = u.path, S = g.S || 1, war = u.type === UT.WARSHIP, R = (war ? CIRCLE[u.cls || 0] || 4 : u.type === UT.TRADE ? 3.4 : 1.8) * S; let x, y, want, run = false;
    if (path && path.length > 1 && path[u.pi] === u.tile) {
      const n = path.length - 1, dir = u.retreat ? -1 : 1, f0 = u.pi + dir * ((u.mv || 0) + (u.st === g.ticks ? alpha * (u.sr || g.pace) : 0)), f = f0 < 0 ? 0 : f0 > n ? n : f0;
      if (s.path !== path) { s.path = path; s.p = way(g, u); s.f = undefined; }
      s.to = f; s.dir = dir;
      F.at(s.p, f, A); x = A.x; y = A.y; run = dir > 0 ? f < n - 0.01 : f > 0.01;
      F.at(s.p, f - 1.5, A); F.at(s.p, f + 1.5, B); if (Math.abs(B.x - A.x) + Math.abs(B.y - A.y) > 0.05) want = Math.atan2((B.y - A.y) * dir, (B.x - A.x) * dir);
      const k = R * 3 + 4 * S, e = f + dir * k, over = dir > 0 ? Math.max(0, e - n) : Math.max(0, -e), h = want === undefined ? s.a : want; F.at(s.p, e, GO); if (over > 0) { GO.x += Math.cos(h) * over; GO.y += Math.sin(h) * over; }
      if (u.type === UT.TRADE) {   // its lane, none at the quays
        const q = LANE[u.kind || 0] * S * Math.min(1, f / (14 * S), (n - f) / (14 * S)), X = -Math.sin(h) * q, Y = Math.cos(h) * q, L = g.map && g.map.land;
        if (!L || (!(L[Math.round(y + Y * 1.6) * g.W + Math.round(x + X * 1.6)] > 0) && !(L[Math.round(GO.y + Y * 1.6) * g.W + Math.round(GO.x + X * 1.6)] > 0))) { x += X; y += Y; GO.x += X; GO.y += Y; }
      }
    } else { x = u.px + (u.x - u.px) * alpha; y = u.py + (u.y - u.py) * alpha; if (u.x !== u.px || u.y !== u.py) { want = Math.atan2(u.y - u.py, u.x - u.px); run = true; } s.path = null; const h = want === undefined ? s.a : want; GO.x = x + Math.cos(h) * R; GO.y = y + Math.sin(h) * R; }
    if (want === undefined) want = s.a;
    if (fresh || gone || Math.hypot(s.x - x, s.y - y) > 60 * S) { s.x = x; s.y = y; s.a = want; s.w = 0; s.v = s.tv = 0; s.go = run ? 1 : 0; s.hn = 0; s.av = s.wav = 0; s.sl = s.wsl = 1; s.first = true; }
    else if (dt > 0) {
      if (shore(g, s, R, S)) { along(s, x, y, S, dt, run); s.run = run; s.tx = x; s.ty = y; trail(u, s, S); return; }
      s.f = undefined;
      const v0 = Math.min(Math.hypot(x - s.tx, y - s.ty) / dt, 30 * S); if (s.first && run) { s.v = s.tv = v0; s.first = false; } else s.tv += (v0 - s.tv) * (1 - Math.exp(-dt * 1.6));
      s.av += (s.wav - s.av) * (1 - Math.exp(-dt * (Math.abs(s.wav) > Math.abs(s.av) ? 1.5 : 0.5))); s.sl += (s.wsl - s.sl) * (1 - Math.exp(-dt * 2));
      const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n, k3 = 1 - Math.exp(-h * 2.6);
      for (let i = 0; i < n; i++) {
        const ex = x - s.x, ey = y - s.y, c = Math.cos(s.a), q = Math.sin(s.a), along = ex * c + ey * q, off = Math.hypot(ex, ey), rest = !run && off < 4.5 * S + R * 0.5;   // near enough: it lies still there
        let ask, d;
        if (run) { ask = Math.max(s.tv * 0.5, Math.min(s.tv * 1.7 + 0.3 * S + Math.max(0, off - 9 * S) * 0.6, s.tv + along * 0.6)); d = Math.atan2(GO.y - s.y, GO.x - s.x) - s.a; }
        else if (rest) { ask = along > 0.3 * S ? Math.min(s.v, along * 0.8) : 0; d = 0; }
        else { ask = Math.max(1.2 * S, Math.min(3 * S, off * 0.5)); d = Math.atan2(ey, ex) - s.a; }
        d = norm(d); if (!rest) d += s.av; ask *= s.sl;
        s.v += (ask - s.v) * (1 - Math.exp(-h * (ask > s.v ? 1.3 : 1.6)));
        d = d > 0.05 ? d - 0.05 : d < -0.05 ? d + 0.05 : 0;
        const mx = s.v / R; s.w += (Math.max(-mx, Math.min(mx, d * 0.8)) - s.w) * k3; if (s.w > mx) s.w = mx; else if (s.w < -mx) s.w = -mx;
        s.a += s.w * h; s.x += Math.cos(s.a) * s.v * h; s.y += Math.sin(s.a) * s.v * h;
      }
      s.a = norm(s.a); s.go += ((s.v > 0.4 * S ? 1 : 0) - s.go) * (1 - Math.exp(-dt * (run ? 1.6 : 0.8)));
      ashore(g, s, x, y, dt, S);
    }
    s.run = run; s.tx = x; s.ty = y;
    trail(u, s, S);
  };
  // where it is shown, and the points it has passed
  function trail(u, s, S) {
    if (!s.hn || Math.hypot(s.x - s.h[2 * s.hi], s.y - s.h[2 * s.hi + 1]) > 0.5 * S) { s.hi = (s.hi + 1) % HN; s.h[2 * s.hi] = s.x; s.h[2 * s.hi + 1] = s.y; if (s.hn < HN) s.hn++; } u.va = s.a; u.vx = s.x; u.vy = s.y;
  }
  // 27.12.2026 (Lenno: «newly bought ships teleport about, above all near the coast»; test/kueste.js): with land so near that
  // its turning circle does not fit, a ship steered freely ran ashore and was pulled back by up to 46 fields a second. There
  // it now keeps to its way like a train to its rails, at its own pace: a new course is turned to first, almost lying still
  // (as with tugs in a harbour), then it makes up for what it lost. In open water it is steered freely as before
  const shore = function (g, s, R, S) {
    const m = g.map && g.map.mag, L = g.map && g.map.land; if (!m || !s.p) return s.rail = false;
    const t = Math.round(s.y) * g.W + Math.round(s.x), d = L[t] > 0 ? 0 : m[t];
    return s.rail = d < (s.rail ? 1 : 0.6) * R + 2 * S;
  };
  function along(s, x, y, S, dt, run) {
    const p = s.p, n = p.length / 2 - 1, to = s.to;
    // where on its way it is: the nearest point to where it is shown, looked for once per way
    if (s.f === undefined) {
      let b = 1e18; const i0 = Math.max(0, Math.floor(to - 160 * S)), i1 = Math.min(n, Math.ceil(to + 160 * S));
      for (let i = i0; i <= i1; i++) { const d = (p[2 * i] - s.x) * (p[2 * i] - s.x) + (p[2 * i + 1] - s.y) * (p[2 * i + 1] - s.y); if (d < b) { b = d; s.f = i; } }
    }
    const v0 = Math.min(Math.hypot(x - s.tx, y - s.ty) / dt, 30 * S); s.tv += (v0 - s.tv) * (1 - Math.exp(-dt * 1.6)); s.first = false;
    F.at(p, s.f, A); let ox = s.x - A.x, oy = s.y - A.y;   // beside its way: it closes in slowly
    const q = 3 * S, i0 = Math.max(0, s.f - q), i1 = Math.min(n, s.f + q); F.at(p, i0, A); F.at(p, i1, B); const gx = B.x - A.x, gy = B.y - A.y, one = Math.max(0.5, Math.hypot(gx, gy) / Math.max(0.1, i1 - i0));
    const left = to - s.f, sg = Math.abs(left) > 0.5 ? Math.sign(left) : s.dir, lag = Math.abs(left) * one;
    let d = lag > 0.6 * S || run ? norm(Math.atan2(gy * sg, gx * sg) - s.a) : 0; d = d > 0.05 ? d - 0.05 : d < -0.05 ? d + 0.05 : 0; const face = Math.max(0, Math.cos(d));
    const w = Math.max(-0.6, Math.min(0.6, d * 1.3)); s.w += (w - s.w) * (1 - Math.exp(-dt * 2.6));
    const ask = Math.min(lag * 0.8, Math.min(s.tv * 1.7 + 0.8 * S + Math.max(0, lag - 12 * S) * 0.15, s.tv + lag * 0.25)) * face * face * s.sl;
    s.v += (ask - s.v) * (1 - Math.exp(-dt * (ask > s.v ? 1.3 : 2.4))); s.sl += (s.wsl - s.sl) * (1 - Math.exp(-dt * 2));
    s.a = norm(s.a + s.w * dt); s.f += sg * Math.min(Math.abs(left), s.v * dt / one);
    const o = Math.hypot(ox, oy), k = o > 0 ? Math.max(0, 1 - Math.min(o * 0.8, 0.6 * S + 0.5 * s.v) * dt / o) : 0; F.at(p, s.f, A); s.x = A.x + ox * k; s.y = A.y + oy * k;
    s.go += ((s.v > 0.4 * S ? 1 : 0) - s.go) * (1 - Math.exp(-dt * 1.6));
  }
  // never over land: back towards the simulation's place, which is at sea
  function ashore(g, s, x, y, dt, S) {
    const L = g.map && g.map.land, W = g.W; if (!L) return; const dry = function (x, y) { return L[Math.round(y) * W + Math.round(x)] > 0; };
    if (dry(x, y) || (!dry(s.x, s.y) && !dry(s.x + Math.cos(s.a) * 1.3 * S, s.y + Math.sin(s.a) * 1.3 * S))) return;
    const l = Math.hypot(x - s.x, y - s.y) || 1, e = Math.min(1 - Math.exp(-dt * 3), (4 * S + s.v) * dt / l); s.x += (x - s.x) * e; s.y += (y - s.y) * e;
  }
  // how much it is under way (0 lying, 1 at speed: eased, for the wake)
  F.speed = function (u) { const s = ST.get(u); return s ? s.go : 0; };
  // Room for each other (26.12.2026): ships look ahead, as at sea. Coming towards each other both go to starboard; where
  // two ways cross, the one that has the other on its starboard side slows down and goes round behind it; one behind another
  // on the same course takes off speed. Only where hulls still touch are they moved apart, slower than the eye calls it sliding.
  // L: the ships in sight, len(u): drawn length in pixels, z: pixels a field. Call after all are posed.
  let offAt = 0; const half = function (l, a, x, y) { const c = Math.cos(a) * x + Math.sin(a) * y; return 0.5 * l * Math.sqrt(c * c + 0.07 * (1 - c * c)); };
  F.spread = function (g, L, len, z, now) {
    const dt = Math.min(0.1, Math.max(0, (now - offAt) / 1000)), S = g.S || 1; offAt = now; let m = 0;
    for (const u of L) { const s = ST.get(u); if (!s) continue; s.l = len(u) / z; if (s.l > m) m = s.l; s.nav = 0; s.nsl = 1; s.px = s.py = 0; }
    const far = 2.2 * m + 3 * S; L.sort(function (a, b) { return a.vy - b.vy || a.id - b.id; });
    for (let i = 0; i < L.length; i++) {
      const u = L[i], a = ST.get(u); if (!a) continue;
      for (let j = i + 1; j < L.length; j++) {
        const v = L[j]; if (v.vy - u.vy > far) break; const b = ST.get(v); if (!b || Math.abs(v.vx - u.vx) > far) continue;
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > far) continue; if (d < 0.05) { const w = u.id * 2.4; dx = Math.cos(w); dy = Math.sin(w); d = 1; }
        dx /= d; dy /= d; const need = half(a.l, a.a, dx, dy) + half(b.l, b.a, dx, dy) + 0.06 * (a.l + b.l);
        if (d < need) { const k = need - d, q = b.l / (a.l + b.l); a.px -= dx * k * q; a.py -= dy * k * q; b.px += dx * k * (1 - q); b.py += dy * k * (1 - q); }
        look(a, b, dx, dy, d, need, S); look(b, a, -dx, -dy, d, need, S);
      }
    }
    const land = g.map && g.map.land;
    for (const u of L) {
      const s = ST.get(u); if (!s) continue; let q = Math.max(-0.9, Math.min(0.9, s.nav));
      if (Math.abs(q) > 0.15) { const w = q > 0 ? 1 : -1; if (s.sd && w !== s.sd && now - s.sdAt < 5000) q = 0; else { s.sd = w; s.sdAt = now; } }   // (one side at a time, not to and fro)
      s.wav = q; s.wsl = s.nsl; const l = Math.hypot(s.px, s.py); if (l < 1e-3) continue;
      const k = Math.min(l * (1 - Math.exp(-dt * 4)), dt * (0.42 * S + 0.4 * s.v)) / l, x = s.x + s.px * k, y = s.y + s.py * k;
      if (land && land[Math.round(y) * g.W + Math.round(x)] > 0) continue; s.x = u.vx = x; s.y = u.vy = y;
    }
  };
  // what a makes of b, which lies d away in direction (dx, dy)
  function look(a, b, dx, dy, d, need, S) {
    if (a.v < 0.3 * S) return; const c = Math.cos(a.a), q = Math.sin(a.a), on = dx * c + dy * q, side = dy * c - dx * q;   // (side > 0: to starboard)
    if (on < -0.2) return; const room = d - need, near = 1 - room / (0.9 * a.l + 1.5 * S + a.v * 1.2); if (near <= 0) return;
    const bc = Math.cos(b.a) * c + Math.sin(b.a) * q, still = b.v < 0.3 * S, n = Math.min(1, near), lat = Math.abs(side) * d, wide = 0.12 * (a.l + b.l) + 0.6 * S;
    if (still) { if (lat < wide * 2.2 && on > 0.2) a.nav += (side > 0 ? -1 : 1) * 0.8 * n; return; }
    if (bc < -0.5) { if (lat < wide * 2) a.nav += (side < -0.35 ? 0.2 : 0.7) * n; return; }   // towards each other: to starboard
    if (bc > 0.6) { if (on > 0.35 && lat < wide * 1.6) { a.nsl = Math.min(a.nsl, 1 - 0.65 * n); } else if (room < 0.15 * a.l) a.nav += (side > 0 ? -0.25 : 0.25); return; }
    if (side > 0) { a.nsl = Math.min(a.nsl, 1 - 0.75 * n); a.nav += 0.5 * n; }   // crossing: behind it
  }
  // The water it has passed: the point k fields behind it (out: { x, y }), from where it was really shown; false where
  // nothing is known any more. reach: how far back that goes
  F.behind = function (u, k, out) {
    const s = ST.get(u); if (!s) return false; const X0 = u.vx - s.x, Y0 = u.vy - s.y; let x = s.x, y = s.y;
    for (let i = 0; i < s.hn; i++) { const j = (s.hi - i + HN) % HN, X = s.h[2 * j], Y = s.h[2 * j + 1], l = Math.hypot(X - x, Y - y); if (k <= l) { const q = l > 0 ? k / l : 0; out.x = x + (X - x) * q + X0; out.y = y + (Y - y) * q + Y0; return true; } k -= l; x = X; y = Y; }
    return false;
  };
  F.reach = function (u) { const s = ST.get(u); if (!s) return 0; let x = s.x, y = s.y, r = 0; for (let i = 0; i < s.hn; i++) { const j = (s.hi - i + HN) % HN, X = s.h[2 * j], Y = s.h[2 * j + 1]; r += Math.hypot(X - x, Y - y); x = X; y = Y; } return r; };
})();
