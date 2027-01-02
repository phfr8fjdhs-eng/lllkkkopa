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
  function taut(raw, n, W, H, land, far, mag) {
    const out = raw.slice(), f2 = far * far;
    // (27.12.2026: and it keeps the room to the coast the way had there, so that it does not graze every cape)
    const off = mag ? function (i) { return mag[Math.round(raw[2 * i + 1]) * W + Math.round(raw[2 * i])]; } : null;
    const ok = function (i, j) {
      const ax = raw[2 * i], ay = raw[2 * i + 1], dx = (raw[2 * j] - ax) / (j - i), dy = (raw[2 * j + 1] - ay) / (j - i);
      for (let k = i + 1; k < j; k++) {
        const x = ax + dx * (k - i), y = ay + dy * (k - i), ex = raw[2 * k] - x, ey = raw[2 * k + 1] - y;
        const t = Math.round(y) * W + Math.round(x); if (ex * ex + ey * ey > f2 || (land && land[t] > 0) || (off && mag[t] < 3 && mag[t] < off(k))) return false;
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
  F.even = function (path, W, H, land, r, far, mag) {
    const n = path.length; let raw = new Float32Array(2 * n); for (let i = 0; i < n; i++) { raw[2 * i] = path[i] % W; raw[2 * i + 1] = (path[i] / W) | 0; }
    if (far && n > 9) raw = taut(raw, n, W, H, land, far, mag);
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
  const CIRCLE = [2.4, 3.6, 2.8, 4.2, 2.5, 2.5], WMAX = [1.15, 0.85, 1, 0.75, 1.1, 1.1];   // and how fast it turns at most (rad/s)
  const WAYS = new WeakMap(), ST = new WeakMap(), A = { x: 0, y: 0 }, B = { x: 0, y: 0 };
  // 25.12.2026 (Blackout: «the transport ship waves a bit too much on a long way; a little is good, it feels alive»):
  // the way of a transport or merchant ship is drawn taut (up to TAUT fields beside the game's) and evened over a longer
  // stretch than a warship's, CALM fields each way.
  // Also without «Rework» (View.pose)
  F.CALM = 9; F.TAUT = 5;
  function way(g, u) { const path = u.path; let p = WAYS.get(path); if (!p) { const S = g.S || 1, war = u.type === UT.WARSHIP; p = F.even(path, g.W, g.H, g.map && g.map.land, Math.max(3, Math.round((war && !G.Rework ? 4 : F.CALM) * S)), war && !G.Rework ? 0 : F.TAUT * S, g.eco && g.map ? g.map.mag : null); WAYS.set(path, p); } return p; }
  F.wayOf = way;
  F.wayOn = function (g, path) { return way(g, { path: path, type: UT.TRADE }); };   // the same for a way alone (the trade routes view)
  const LANE = [0.9, 1.6, 2.5];   // merchants, by size: fields beside the middle of the way, so that they meet and overtake side by side
  // 27.12.2026, all new once more (Lenno: «leaving and entering the port they get stuck, teleport, turn far too slowly»). Until
  // then the shown ship was steered freely after the simulation's, near land on rails, and changed between the two. Now it
  // always sails on a drawn course: from where it is shown, with a true turning circle onto its new way (join; the
  // tighter, the narrower the water, at a quay almost on the spot), then along that way to its end. How far it is follows from
  // how much of the way the simulation still has to go, so it always arrives, never jumps, and never lies across.
  const RT = [1, 0.6, 0.38, 0.22], HOP = 0.5;
  function lengths(p) { const n = p.length / 2, c = new Float32Array(n); for (let i = 1; i < n; i++) c[i] = c[i - 1] + Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]); return c; }
  const CUM = new WeakMap(), cumOf = function (p) { let c = CUM.get(p); if (!c) CUM.set(p, c = lengths(p)); return c; };
  const cumAt = function (c, f) { const n = c.length - 1; if (f <= 0) return 0; if (f >= n) return c[n]; const i = f | 0; return c[i] + (c[i + 1] - c[i]) * (f - i); };
  // the point q fields along the way p
  function onWay(p, c, q, out) {
    const n = c.length - 1; if (q <= 0 || n < 1) { out.x = p[0]; out.y = p[1]; return out; } if (q >= c[n]) { out.x = p[2 * n]; out.y = p[2 * n + 1]; return out; }
    let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (c[m] <= q) a = m; else b = m; }
    const k = (q - c[a]) / (c[b] - c[a] || 1); out.x = p[2 * a] + (p[2 * b] - p[2 * a]) * k; out.y = p[2 * a + 1] + (p[2 * b + 1] - p[2 * a + 1]) * k; return out;
  }
  // the course of a ship (s.c): j: points every HOP fields of the curve onto the way (jl: its length), then the way p from q0 on,
  // in direction dir, w fields long
  function onCourse(c, d, out) {
    if (d < 0) { out.x = c.x + Math.cos(c.h) * d; out.y = c.y + Math.sin(c.h) * d; return out; }
    if (d < c.jl) { const f = d / c.st, i = Math.min(f | 0, c.j.length / 2 - 2), k = f - i, j = c.j; out.x = j[2 * i] + (j[2 * i + 2] - j[2 * i]) * k; out.y = j[2 * i + 1] + (j[2 * i + 3] - j[2 * i + 1]) * k; return out; }
    return onWay(c.p, c.cum, c.q0 + c.dir * (d - c.jl), out);
  }
  const bow = function (c, d, e) { const T = c.jl + c.w; let b = Math.min(T, d + e); onCourse(c, d - e, A); onCourse(c, b, B); if (Math.abs(B.x - A.x) + Math.abs(B.y - A.y) < 0.02) { onCourse(c, T - 2 * e, A); onCourse(c, T, B); } return Math.atan2(B.y - A.y, B.x - A.x); };
  const P0 = { x: 0, y: 0, h: 0 }, P1 = { x: 0, y: 0, h: 0 };
  // samples a turn (G.Flug.dubins) into J; false where it would run over land
  let J = new Float32Array(512);
  function trace(g, a, d, r, n, st, check) {
    if (J.length < 2 * n + 2) J = new Float32Array(4 * n + 4);
    const L = g.map && g.map.land, W = g.W, H = g.H, l1 = d[1] * r, l2 = l1 + d[2] * r, C1 = a.x - d[0] * r * Math.sin(a.h), D1 = a.y + d[0] * r * Math.cos(a.h), h1 = a.h + d[0] * d[1], x1 = C1 + d[0] * r * Math.sin(h1), y1 = D1 - d[0] * r * Math.cos(h1), x2 = x1 + Math.cos(h1) * d[2] * r, y2 = y1 + Math.sin(h1) * d[2] * r;
    for (let i = 0; i <= n; i++) {
      const q = i * st; let x, y;
      if (q <= l1) { const h = a.h + d[0] * q / r; x = C1 + d[0] * r * Math.sin(h); y = D1 - d[0] * r * Math.cos(h); }
      else if (q <= l2) { x = x1 + Math.cos(h1) * (q - l1); y = y1 + Math.sin(h1) * (q - l1); }
      else { const h = h1 + d[3] * (q - l2) / r; x = x2 + d[3] * r * (Math.sin(h) - Math.sin(h1)); y = y2 - d[3] * r * (Math.cos(h) - Math.cos(h1)); }
      J[2 * i] = x; J[2 * i + 1] = y;
      if (check && L && q > 1.5) { const X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= W || Y >= H || L[Y * W + X] > 0) return false; }
    }
    return true;
  }
  // a course from the pose (x, y, h) onto the way p, which it is to follow in direction dir; q: where on it the game has the ship
  function join(g, s, p, dir, q, R, S) {
    const cum = cumOf(p), T = cum[cum.length - 1], c = { x: s.x, y: s.y, h: s.a, j: null, jl: 0, st: HOP, p: p, cum: cum, q0: 0, dir: dir, w: 0, R: R };
    // the nearest point of the way, not far from where the game has it
    let b = 1e18, qn = q; for (let k = Math.max(0, q - 60 * S); k <= Math.min(T, q + 40 * S) + 0.01; k += 1) { onWay(p, cum, k, A); const d = (A.x - s.x) * (A.x - s.x) + (A.y - s.y) * (A.y - s.y) + 0.02 * Math.abs(k - q); if (d < b) { b = d; qn = k; } }
    P0.x = s.x; P0.y = s.y; P0.h = s.a; const left = dir > 0 ? T - qn : qn; let best = null, bc = 1e18;
    if (left > 0.2) for (const rf of RT) {
      const r = R * rf;
      for (const m of [0.6, 1.2, 2, 3, 4.5, 7, 11]) {
        const k = Math.min(left, m * R), e = qn + dir * k; onWay(p, cum, e - dir * 1.2 * S, A); onWay(p, cum, e + dir * 1.2 * S, B); if (k >= left) onWay(p, cum, e, B);
        P1.h = Math.atan2(B.y - A.y, B.x - A.x); onWay(p, cum, e, A); P1.x = A.x; P1.y = A.y;
        const d = G.Flug.dubins(P0, P1, r); if (!d) continue; const cost = d[5] - k + (1 - rf) * 3.6 * R + 0.5 * R * (d[1] + d[4]); if (cost >= bc) { if (k >= left) break; continue; }
        const n = Math.max(1, Math.ceil(d[5] / HOP)), st = d[5] / n;
        if (trace(g, P0, d, r, n, st, true)) { bc = cost; best = { j: J.slice(0, 2 * n + 2), jl: d[5], st: st, q: e }; }
        if (k >= left) break;
      }
    }
    if (best) { c.j = best.j; c.jl = best.jl; c.st = best.st || HOP; c.q0 = best.q; }
    else {   // no room for any turn: straight onto it
      const e = qn + dir * Math.min(left, 2 * S); onWay(p, cum, e, A); c.j = new Float32Array([s.x, s.y, A.x, A.y]); c.jl = c.st = Math.max(0.01, Math.hypot(A.x - s.x, A.y - s.y)); c.q0 = e;
    }
    c.w = dir > 0 ? T - c.q0 : c.q0; return c;
  }
  // which way is out to sea at a tile (a new ship at the quay)
  const seaward = function (g, x, y) { const m = g.map && g.map.mag, L = g.map && g.map.land; if (!m) return 0; let X = 0, Y = 0; for (let k = 0; k < 16; k++) { const a = k * TAU / 16, q = Math.round(y + Math.sin(a) * 4) * g.W + Math.round(x + Math.cos(a) * 4), d = L[q] > 0 ? -2 : Math.min(8, m[q] || 0); X += Math.cos(a) * d; Y += Math.sin(a) * d; } return Math.atan2(Y, X); };
  // ships launched since the last picture (their number is higher than any seen so far): they come out of the port softly
  let top = Infinity, topN = Infinity; F.frame = function (g) { const u = g.units[g.units.length - 1]; if (F.g !== g) { F.g = g; top = topN = u ? u.id : -1; LIVE.clear(); return; } top = topN; if (u && u.id > topN) topN = u.id; };
  let last = 0;
  // The way a merchant still has to go, as it will be shown: from its quay back to the ship, every `step` fields, with its turn
  // onto the way and its lane beside it. So the line of a delivery lies under the ship, and its dashes stay on the water
  F.ahead = function (g, u, step, put) {
    const s = ST.get(u), S = g.S || 1;
    if (!s || !s.c || s.path !== u.path || last - s.t > 200) {   // not in sight just now: the middle of its way
      const p = way(g, u), c = cumOf(p), T = c[c.length - 1], q = cumAt(c, u.pi || 0), d = Math.max(step, (T - q) / 300);
      for (let k = T; k > q; k -= d) { onWay(p, c, k, A); put(A.x, A.y); } onWay(p, c, q, A); put(A.x, A.y); return;
    }
    const c = s.c, L = c.jl + c.w, d = Math.max(step, (L - s.d) / 300), lane = (LANE[u.kind || 0] || 0) * S, land = g.map && g.map.land;
    for (let k = L; k > s.d + d * 0.3; k -= d) {
      const h = bow(c, k, 0.6 * S), f = k - s.d; onCourse(c, k, A); let o = (s.lat + (lane - s.lat) * Math.min(1, f / (20 * S))) * Math.min(1, (L - k) / (14 * S)); const nx = -Math.sin(h), ny = Math.cos(h), b = Math.exp(-f / (4 * S));
      if (land && land[Math.round(A.y + ny * o * 1.7) * g.W + Math.round(A.x + nx * o * 1.7)] > 0) o = 0; put(A.x + nx * o + s.ox * b, A.y + ny * o + s.oy * b);
    }
    put(s.x, s.y);
  };
  F.seen = function (u) { const s = ST.get(u); return s && last - s.t < 200 ? s : null; };   // where it is shown, or null
  const LIVE = new Map();   // the ships shown at present, so that one that has arrived is still seen to the quay
  const blank = function () { return { h: new Float32Array(2 * HN), hn: 0, hi: 0, x: 0, y: 0, a: 0, v: 0, tv: 0, rem: 0, t: 0, path: undefined, dir: 1, c: null, d: 0, go: 0, lat: 0, lv: 0, ox: 0, oy: 0, nav: 0, wnav: 0, sl: 1, wsl: 1, bornAt: 0, w: 0 }; };
  // sets u.vx, u.vy (fields) and u.va (its heading)
  F.pose = function (g, u, alpha, now) {
    last = now; let s = ST.get(u); const fresh = !s; if (!s) { s = blank(); s.t = now; ST.set(u, s); if (u.id > top) s.bornAt = now; }
    const gap = Math.max(0, now - s.t) / 1000, dt = Math.min(gap, 0.4); s.t = now;
    const path = u.path, S = g.S || 1, war = u.type === UT.WARSHIP, cls = u.cls || 0, R = (war ? CIRCLE[cls] || 3.5 : u.type === UT.TRADE ? 3 : 1.6) * S; let x, y, rem = 0, run = false, p = null, q = 0, dir = 1;
    if (path && path.length > 1 && path[u.pi] === u.tile) {
      const n = path.length - 1; dir = u.retreat ? -1 : 1; const f0 = u.pi + dir * ((u.mv || 0) + (u.st === g.ticks ? alpha * (u.sr || g.pace) : 0)), f = f0 < 0 ? 0 : f0 > n ? n : f0;
      p = way(g, u); const c = cumOf(p); q = cumAt(c, f); rem = dir > 0 ? c[n] - q : q; onWay(p, c, q, A); x = A.x; y = A.y; run = rem > 0.01;
    } else { x = u.px + (u.x - u.px) * alpha; y = u.py + (u.y - u.py) * alpha; }
    const born = s.bornAt && now - s.bornAt < 2500 && s.v < 0.1 && s.d < 0.1;   // still at the quay where it was launched
    if (fresh || gap > 2 || Math.hypot(s.x - x, s.y - y) > 80 * S) {
      s.x = x; s.y = y; s.v = s.tv = 0; s.hn = 0; s.lat = s.lv = s.ox = s.oy = 0; s.c = null; s.d = 0; s.rem = rem; s.path = path; s.dir = dir; s.first = run && !born;
      if (p) {
        const c = cumOf(p), T = c[c.length - 1]; s.c = { x: x, y: y, h: 0, j: null, jl: 0, st: HOP, p: p, cum: c, q0: q, dir: dir, w: rem, R: R };
        if (T > 0.1) { onWay(p, c, q - dir * 1.5, A); onWay(p, c, q + dir * 1.5, B); s.a = Math.atan2(B.y - A.y, B.x - A.x); } s.c.h = s.a;
      } else s.a = u.va !== undefined ? u.va : seaward(g, x, y);
      s.go = run && !born ? 1 : 0; trail(u, s, S); s.run = run; LIVE.set(u.id, u); return;
    }
    if (born && p && !s.c) { const c = cumOf(p); onWay(p, c, q - dir * 1.5, A); onWay(p, c, q + dir * 1.5, B); if (c[c.length - 1] > 0.1) s.a = Math.atan2(B.y - A.y, B.x - A.x); }   // (its first way: it comes out with its bow already that way)
    if (p && (s.path !== path || s.dir !== dir || !s.c)) { s.path = path; s.dir = dir; s.c = join(g, s, p, dir, q, R, S); s.d = 0; s.rem = rem; s.lat = s.lv = s.ox = s.oy = 0; }
    else if (!p) {   // no way (yet): on to the end of its course; put elsewhere without one: over there
      const c = s.c; let ex = s.x, ey = s.y; if (c) { onCourse(c, c.jl + c.w, A); ex = A.x; ey = A.y; }
      if (Math.hypot(ex - x, ey - y) > 2.5 * S) { s.c = join(g, s, new Float32Array([ex = s.x, ey = s.y, (s.x + x) / 2, (s.y + y) / 2, x, y]), 1, 0, R, S); s.d = 0; s.rem = 0; s.lat = s.lv = s.ox = s.oy = 0; }
      s.path = undefined;
    }
    s.soon = !!g.eco && u.type === UT.TRANSPORT; sail(g, s, rem, run, dt, R, S, war ? WMAX[cls] || 1 : 1, u.type === UT.TRADE ? LANE[u.kind || 0] * S : 0);
    s.run = run; trail(u, s, S); LIVE.set(u.id, u);
  };
  function sail(g, s, rem, run, dt, R, S, wm, lane) {
    if (!(dt > 0) || !s.c) { s.rem = rem; if (dt > 0) { s.v = 0; s.go *= Math.exp(-dt); } return; }
    const c = s.c, L = c.jl + c.w, v0 = Math.max(0, Math.min((s.rem - rem) / dt, 40 * S)); s.rem = rem; if (s.first) { s.v = s.tv = v0; s.first = false; } else s.tv += (v0 - s.tv) * (1 - Math.exp(-dt * 3));
    const lag = L - s.d - rem, tv = s.tv;   // how far it is behind the game's ship (less than 0: ahead of it)
    let ask = run ? Math.max(0.35 * tv, Math.min(tv + lag * 0.5, tv * 1.6 + 0.6 * S + Math.max(0, lag - 14 * S) * 0.25)) : Math.min(lag * 0.9, Math.max(s.v, 2.5 * S)); ask *= s.sl;
    // a troop boat has to be at the beach when the land there changes hands (28.12.2026): when ticks come in bunches (a hitch, a
    // game over the net) it was shown up to 20 fields out at sea. It makes up for that quickly, most of all while it lies there
    if (s.soon && lag > 2 * S) ask = Math.max(ask, run ? Math.min(tv + lag * 1.2, tv * 2.2 + 4 * S) : lag * 3);
    // no faster than it can turn: here and a little ahead
    const wmax = Math.max(wm, 1.5 * tv / R), e = 0.6 * S, h0 = bow(c, s.d, e); let turn = Math.abs(norm(bow(c, Math.min(L, s.d + 0.8 * S), e) - h0)) / 0.8;
    turn = Math.max(turn, 0.7 * Math.abs(norm(bow(c, Math.min(L, s.d + 0.8 * S + s.v * 0.5), e) - h0)) / (0.8 + s.v * 0.5 / S)) / S; if (turn > 0.02) ask = Math.min(ask, Math.max(0.35 * S, wmax / turn));
    s.v += (ask - s.v) * (1 - Math.exp(-dt * (s.soon && lag > 2 * S ? 8 : ask > s.v ? 2 : 3.5))); if (s.v < 0) s.v = 0;
    s.d = Math.min(L, s.d + s.v * dt); s.sl += (s.wsl - s.sl) * (1 - Math.exp(-dt * 2));
    onCourse(c, s.d, A); const X = A.x, Y = A.y, h = bow(c, s.d, e);
    // beside its course, to starboard: a merchant's lane, and what it makes for others (spread)
    const nx = -Math.sin(h), ny = Math.cos(h), land = g.map && g.map.land, dry = function (o) { return land && land[Math.round(Y + ny * o * 1.7 + s.oy) * g.W + Math.round(X + nx * o * 1.7 + s.ox)] > 0; };
    s.nav += (s.wnav - s.nav) * (1 - Math.exp(-dt * (Math.abs(s.wnav) > Math.abs(s.nav) ? 1.5 : 0.35)));
    let want = lane ? lane * Math.min(1, Math.max(0, s.d + (c.q0 - c.jl) * (c.dir > 0 ? 1 : 0)) / (14 * S), rem / (14 * S)) : 0; if (rem > 6 * S) want += s.nav * 2.2 * S; if (want && dry(want)) want = 0;
    const lim = 0.28 * s.v, lv = s.lv += (Math.max(-lim, Math.min(lim, (want - s.lat) * 0.6)) - s.lv) * (1 - Math.exp(-dt * 1.8)); s.lat += lv * dt; if (s.lat && dry(s.lat * 0.6)) s.lat *= Math.exp(-dt * 5);
    const o = Math.hypot(s.ox, s.oy); if (o > 0 && s.v > 0.3 * S) { const k = Math.max(0, 1 - Math.min(o * 0.5, 0.25 * s.v) * dt / o); s.ox *= k; s.oy *= k; }
    s.x = X + nx * s.lat + s.ox; s.y = Y + ny * s.lat + s.oy;
    const to = norm(h + (s.v > 0.3 * S ? Math.atan2(lv, s.v) : 0) - s.a), m = 1.6 * wmax * dt; s.w = Math.max(-m, Math.min(m, to * (1 - Math.exp(-dt * 14)))) / dt; s.a = norm(s.a + s.w * dt);
    s.go += ((s.v > 0.4 * S ? 1 : 0) - s.go) * (1 - Math.exp(-dt * (run ? 1.6 : 0.9)));
  }
  // how clearly it is seen: a new ship comes out of its port, one that is laid up goes in there
  F.fade = function (u, now) { const s = ST.get(u); if (!s) return 1; return s.bornAt ? Math.min(1, (now - s.bornAt) / 900) : 1; };
  // The ships that have just arrived (the game takes them off its list at once): each is seen to its quay and fades there.
  // draw(u, how clearly)
  F.after = function (g, now, draw) {
    for (const [id, u] of LIVE) {
      if (u.active) { const s = ST.get(u); if (now - s.t > 2000) LIVE.delete(id); continue; } const s = ST.get(u);
      if (s.endAt === undefined) { s.endAt = now; s.end = !!s.c && now - s.t < 500 && s.rem < 8 + 3 * (g.S || 1) && (u.type === UT.TRADE || (!!g.eco && u.type === UT.TRANSPORT) || !!u.storing); }
      const c = s.c, left = c ? c.jl + c.w - s.d : 0, S = g.S || 1; if (!s.end || now - s.endAt > 9000) { LIVE.delete(id); continue; }
      const dt = Math.min(0.1, Math.max(0, now - s.t) / 1000); s.t = now; sail(g, s, 0, false, dt, c.R, S, 1, 0); trail(u, s, S);
      if (left < 2.2 * S && s.goAt === undefined) s.goAt = now; const k = s.goAt === undefined ? 1 : 1 - (now - s.goAt) / 900; if (k <= 0) { LIVE.delete(id); continue; } draw(u, k);
    }
  };
  // where it is shown, and the points it has passed
  function trail(u, s, S) {
    if (!s.hn || Math.hypot(s.x - s.h[2 * s.hi], s.y - s.h[2 * s.hi + 1]) > 0.5 * S) { s.hi = (s.hi + 1) % HN; s.h[2 * s.hi] = s.x; s.h[2 * s.hi + 1] = s.y; if (s.hn < HN) s.hn++; } u.va = s.a; u.vx = s.x; u.vy = s.y;
  }
  // the way a ship has come, on screen: from field `from` of its way to where it is shown (27.12.2026, Lenno: the line of a
  // troop boat ran ahead of it, back and beside it); put(x, y): the points, fields
  F.wake = function (g, u, from, put) {
    const s = ST.get(u); if (!s || !s.c || !s.c.p) return false; const c = s.c, on = s.d - c.jl;
    // how far along its way it is shown: on the curve that joins the way, the part of it that lies behind
    const q = c.q0 + c.dir * on, p = c.p, cum = c.cum, n = cum.length; let any = false; const lim = q - 0.8 * (g.S || 1);
    for (let k = from; k < n && cum[k] < lim; k += 2) { put(p[2 * k], p[2 * k + 1]); any = true; }
    if (on < 0) for (let k = Math.min(HN, s.hn) - 1; k > 0; k--) { const i = (s.hi - k + 2 * HN) % HN; put(s.h[2 * i], s.h[2 * i + 1]); }   // (still turning onto it: where it really went)
    put(s.x, s.y); return any;
  };
  // how much it is under way (0 lying, 1 at speed: eased, for the wake)
  F.speed = function (u) { const s = ST.get(u); return s ? s.go : 0; };
  // Room for each other (26.12.2026): ships look ahead, as at sea. Coming towards each other both go to starboard; where
  // two ways cross, the one that has the other on its starboard side slows down and goes round behind it; one behind another
  // on the same course takes off speed. Only where hulls still touch are they moved apart, slower than the eye calls it sliding.
  // L: the ships in sight, len(u): drawn length in pixels, z: pixels a field. Call after all are posed.
  let offAt = 0; const half = function (l, a, x, y) { const c = Math.cos(a) * x + Math.sin(a) * y; return 0.5 * l * Math.sqrt(c * c + 0.07 * (1 - c * c)); };
  F.spread = function (g, L, len, z, now) {
    const dt = Math.min(0.1, Math.max(0, (now - offAt) / 1000)), S = g.S || 1; offAt = now; let m = 0;
    for (const u of L) { const s = ST.get(u); if (!s) continue; s.l = len(u) / z; if (s.l > m) m = s.l; s.nvs = 0; s.nsl = 1; s.px = s.py = 0; }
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
      const s = ST.get(u); if (!s) continue; let q = Math.max(-1, Math.min(1, s.nvs));
      if (Math.abs(q) > 0.15) { const w = q > 0 ? 1 : -1; if (s.sd && w !== s.sd && now - s.sdAt < 5000) q = 0; else { s.sd = w; s.sdAt = now; } }   // (one side at a time, not to and fro)
      s.wnav = q; s.wsl = s.nsl; const l = Math.hypot(s.px, s.py); if (l < 1e-3) continue;
      const k = Math.min(l * (1 - Math.exp(-dt * 4)), dt * (0.42 * S + 0.4 * s.v)) / l, x = s.x + s.px * k, y = s.y + s.py * k;
      if (land && land[Math.round(y) * g.W + Math.round(x)] > 0) continue; s.ox += s.px * k; s.oy += s.py * k; s.x = u.vx = x; s.y = u.vy = y;
    }
  };
  // what a makes of b, which lies d away in direction (dx, dy)
  function look(a, b, dx, dy, d, need, S) {
    if (a.v < 0.3 * S) return; const c = Math.cos(a.a), q = Math.sin(a.a), on = dx * c + dy * q, side = dy * c - dx * q;   // (side > 0: to starboard)
    if (on < -0.2) return; const room = d - need, near = 1 - room / (0.9 * a.l + 1.5 * S + a.v * 1.2); if (near <= 0) return;
    const bc = Math.cos(b.a) * c + Math.sin(b.a) * q, still = b.v < 0.3 * S, n = Math.min(1, near), lat = Math.abs(side) * d, wide = 0.12 * (a.l + b.l) + 0.6 * S;
    if (still) { if (lat < wide * 2.2 && on > 0.2) a.nvs += (side > 0 ? -1 : 1) * 0.8 * n; return; }
    if (bc < -0.5) { if (lat < wide * 2) a.nvs += (side < -0.35 ? 0.2 : 0.7) * n; return; }   // towards each other: to starboard
    if (bc > 0.6) { if (on > 0.35 && lat < wide * 1.6) { a.nsl = Math.min(a.nsl, 1 - 0.65 * n); } else if (room < 0.15 * a.l) a.nvs += (side > 0 ? -0.25 : 0.25); return; }
    if (side > 0) { a.nsl = Math.min(a.nsl, 1 - 0.75 * n); a.nvs += 0.5 * n; }   // crossing: behind it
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
