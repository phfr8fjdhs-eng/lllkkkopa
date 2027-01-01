// Pixel version, «Rework» (26.12.2026, Lenno: «the rails do not go where the preview shows them, they just run
// straight across; bridges over water; stations and trains far too big»): the railway as it is shown. The line
// drawn is the route of the game itself (path of src/04b_rail.js), its corners rounded, from the rim of one
// place to the rim of the other; the preview of a new station draws the very same line. Where the landscape
// has water under it stands a bridge. Trains run into a small shed at the end and come out of it again.
// Display only.
(function () {
  'use strict';
  const G = globalThis.G, UT = G.UT, S = G.Schiene = {}, HALF = Math.PI / 2;
  const RAD = 2.2;   // the greatest radius of a bend, in tiles
  S.CARS = [5.6, 4.8, 4.8, 4.8]; S.LEN = 22; S.GAP = 0.5;   // engine and wagons, art pixels

  // ---------------------------------------------------------------- the line
  // the corner points of a route (tiles) with rounded bends: [x, y] lists in tiles
  S.round = function (P) {
    const n = P.length, out = [P[0]], FINE = G.Steam ? 32 : 8;
    // a jog (a short leg between two running the same way): one long S over it, not two hard bends
    const cut = new Float64Array(n);   // how much of leg i (from point i to i + 1) is used up at its start
    const len = (i) => Math.abs(P[i + 1][0] - P[i][0]) + Math.abs(P[i + 1][1] - P[i][1]);
    for (let i = 1; i < n - 1; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1], la = len(i - 1) - cut[i - 1], lb = len(i), ux = Math.sign(b[0] - a[0]), uy = Math.sign(b[1] - a[1]), vx = Math.sign(c[0] - b[0]), vy = Math.sign(c[1] - b[1]);
      if (i + 2 < n && lb <= 3) {
        const d = P[i + 2], wx = Math.sign(d[0] - c[0]), wy = Math.sign(d[1] - c[1]);
        if (wx === ux && wy === uy) {
          const lc = len(i + 1), h = Math.min(1.3 * lb + 0.7, la - 0.05, lc / (i + 3 < n ? 2 : 1));
          if (h > 0.3) {
            for (let k = 0; k <= FINE * 1.5; k++) { const t = k / (FINE * 1.5), s = t * t * t * (t * (6 * t - 15) + 10); out.push([b[0] - ux * h + ux * 2 * h * t + vx * lb * s, b[1] - uy * h + uy * 2 * h * t + vy * lb * s]); }
            cut[i + 1] = h; i++; continue;
          }
        }
      }
      const r = Math.max(0, Math.min(RAD, la - 0.02, i + 2 < n ? lb / 2 : lb));
      if (r < 0.05) { out.push(b); continue; }
      for (let k = 0; k <= FINE; k++) { const t = k / FINE * HALF, p = r * Math.sin(t), q = r * (1 - Math.cos(t)); out.push([b[0] - ux * r + ux * p + vx * q, b[1] - uy * r + uy * p + vy * q]); }
      cut[i] = r;
    }
    out.push(P[n - 1]);
    return out;
  };
  const corners = (path, W) => { const c = path.pts || path, o = []; for (let i = 0; i < c.length; i++) { const p = [c[i] % W, (c[i] / W) | 0], a = o[o.length - 1], b = o[o.length - 2]; if (a && a[0] === p[0] && a[1] === p[1]) continue; if (b && ((a[0] === b[0] && p[0] === a[0]) || (a[1] === b[1] && p[1] === a[1]))) o.pop(); o.push(p); } return o; };
  S.corners = corners;
  // how far a place reaches to the east, south, west and north, in tiles from the middle of its field
  function box(g, u, K) {
    const lv = G.Rework.ruinLv(g, u), kd = G.PixDraw.kindOf(u), off = (G.PixWorld.placeOf && G.PixWorld.placeOf(u)) || [0, 0], ox = off[0] / K, oy = off[1] / K; let r;
    if (kd === 'city') r = G.Rework.townRim(u).rim;
    else { const O = G.Oben, q = O.SIZE[kd] && O.SIZE[kd][O.stage(lv)], R = !q ? [6, 6, 6, 6] : typeof q === 'number' ? [q, q, q, q] : kd === 'port' ? null : [q[0], q[2], q[0], q[1]]; r = R ? R.map((v) => v / O.SP) : [0, 1, 2, 3].map(function (d) { const e = (d - 1 - G.Real.seaSide(g, u) + 8) % 4; return (e === 0 ? 6 : e === 2 ? q[1] : q[0]) / O.SP; }); }   // (a port: its quay is no way in, the yard behind it)
    return [ox + r[0] / K, oy + r[1] / K, -ox + r[2] / K, -oy + r[3] / K];
  }
  // where the line leaves that box: the length along it
  function leaves(L, D, u, b, rev) {
    const n = L.length, at = (i) => L[rev ? n - 1 - i : i]; let s = 0;
    const out = (p) => { const x = p[0] - u.x, y = p[1] - u.y; return x > b[0] || y > b[1] || -x > b[2] || -y > b[3]; };
    let last = 0;   // the last time it leaves (a route that comes round its own place)
    for (let i = 1; i < n; i++) {
      const v = at(i - 1), w = at(i), L0 = Math.hypot(w[0] - v[0], w[1] - v[1]), m0 = Math.max(1, Math.ceil(L0 * 2)), l = L0 / m0;
      for (let h = 0; h < m0; h++) {   // (step by step: a long straight may run in and out again)
      const p = [v[0] + (w[0] - v[0]) * h / m0, v[1] + (w[1] - v[1]) * h / m0], q = [v[0] + (w[0] - v[0]) * (h + 1) / m0, v[1] + (w[1] - v[1]) * (h + 1) / m0];
      if (!out(p) && out(q)) { let a = 0, c = 1; for (let k = 0; k < 14; k++) { const m = (a + c) / 2; if (out([p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m])) c = m; else a = m; } last = s + l * c; }
      s += l;
      }
    }
    return last || Math.min(D, 0.5);
  }
  // the Steam version: where it has left the last block of the town itself, a deck's width to both sides; null: no town
  const inside = function (q, x, y) { let c = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if ((q[i + 1] > y) !== (q[j + 1] > y) && x < (q[j] - q[i]) * (y - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) c = !c; return c; };
  function leaves2(L, D, u, K, rev) {
    if (kd(u) !== 'city') return null; const F = G.Rework.townRim(u).fein; if (!F) return null; const n = L.length, at = (i) => L[rev ? n - 1 - i : i], off = (G.PixWorld.placeOf && G.PixWorld.placeOf(u)) || [0, 0], SP = G.Oben.SP; let s = 0, last = 0, next = 0;
    for (let i = 1; i < n && s < last + 200 / K; i++) {
      const p = at(i - 1), q = at(i), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-9) continue; const cx = (q[0] - p[0]) / l, cy = (q[1] - p[1]) / l;
      for (; next <= s + l; next += 0.4 / K) { const t = next - s, x = ((p[0] + cx * t - u.x) * K - off[0]) * SP, y = ((p[1] + cy * t - u.y) * K - off[1]) * SP; let hit = false; for (const d of [0, 6, -6, 13, -13]) if (!hit) for (const w of F.q) if (inside(w, x - cy * d, y + cx * d)) { hit = true; break; } if (hit) last = next; }
      s += l;
    }
    return Math.min(D, last + 0.8 / K);
  }
  // the streets from both ends of the deck over the track (half as long as h0 and h1 to its two sides, art pixels) into the
  // town's nearest streets, as lines of art pixels; and how to tell a block of the town, its streets and blocks: { l: [line, line], block(x, y), ways, blocks }. E: an end (end())
  S.lanes = function (E, u, K, h0, h1) {
    const F = G.Rework.townRim(u).fein; if (!F || (!E.ux && !E.uy)) return null; const off = (G.PixWorld.placeOf && G.PixWorld.placeOf(u)) || [0, 0], X = (u.x + 0.5) * K + off[0], Y = (u.y + 0.5) * K + off[1], SP = G.Oben.SP, out = [];
    const block = function (x, y) { const a = (x - X) * SP, b = (y - Y) * SP; for (const q of F.q) if (inside(q, a, b)) return true; return false; }, sx = Math.abs(E.uy), sy = Math.abs(E.ux);
    for (const [sd, h] of [[-1, h0], [1, h1]]) {
      const nx = sx * sd, ny = sy * sd, px = E.x + E.ux * 0.96 + nx * h, py = E.y + E.uy * 0.96 + ny * h, C = [];
      for (const l of F.s) for (let i = 0; i + 3 < l.length; i += 2) for (let k = 0; k < 4; k++) {
        const x = X + (l[i] + (l[i + 2] - l[i]) * k / 4) / SP, y = Y + (l[i + 1] + (l[i + 3] - l[i + 1]) * k / 4) / SP, dx = x - px, dy = y - py, t = dx * E.ux + dy * E.uy, n = dx * nx + dy * ny, d = Math.hypot(dx, dy); if (d < 45) C.push([d + (t > -1 ? 3 * (t + 1) : 0) + (n < 0 ? -2.5 * n : 0), x, y]);
      }
      C.sort((a, b) => a[0] - b[0]); let best = null, bd = 1e9;
      for (let c = 0, seen = 0; c < C.length && seen < 14; c += Math.max(1, Math.floor(C.length / 90)), seen++) {
        const q = C[c], d = Math.hypot(q[1] - px, q[2] - py), h1 = Math.min(d * 0.6, 7), cx = px + nx * h1, cy = py + ny * h1, l = []; let w = q[0]; if (w >= bd) break;
        for (let i = 0; i <= 18; i++) { const t = i / 18, v = 1 - t, x = (px - nx * 0.6) * v * v + 2 * cx * v * t + q[1] * t * t, y = (py - ny * 0.6) * v * v + 2 * cy * v * t + q[2] * t * t; l.push(x, y); if (i < 16 && block(x, y)) w += 1.5; }
        if (w < bd) { bd = w; best = l; }
      }
      if (best) out.push(best);
    }
    const ways = F.s.map((l) => l.map((v, i) => (i & 1 ? Y : X) + v / SP)), blocks = F.q.map((l) => l.map((v, i) => (i & 1 ? Y : X) + v / SP));
    return out.length ? { l: out, block: block, ways: ways, blocks: blocks } : null;
  };
  // the part of a line from s0 to s1
  function part(L, s0, s1) {
    const o = []; let s = 0;
    for (let i = 1; i < L.length; i++) {
      const p = L[i - 1], q = L[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = s + l; if (l < 1e-9) continue;
      if (e > s0 && s < s1) { const a = Math.max(0, (s0 - s) / l), b = Math.min(1, (s1 - s) / l); if (!o.length) o.push([p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a]); o.push([p[0] + (q[0] - p[0]) * b, p[1] + (q[1] - p[1]) * b]); }
      s = e;
    }
    return o;
  }
  // the Steam version: a very short line is straight, or one soft S where its ends lie apart
  function short(Q, K) {
    const a = Q[0], b = Q[Q.length - 1], n = Q.length, dx = (b[0] - a[0]) * K, dy = (b[1] - a[1]) * K, h = Math.abs(dx) >= Math.abs(dy), l = h ? Math.abs(dx) : Math.abs(dy), d = h ? Math.abs(dy) : Math.abs(dx); if (l > 80 || d > l * 0.6 || n < 2) return Q;
    const i = h ? 0 : 1, along = (p, q) => Math.abs(q[i] - p[i]) > Math.abs(q[1 - i] - p[1 - i]) * 3; if (d > 3 && (!along(a, Q[1]) || !along(Q[n - 2], b))) return Q;
    const out = [], mid = (a[1 - i] + b[1 - i]) / 2, N = d > 3 ? 40 : 1, e = Math.min(0.3, 9 / l);
    if (N === 1) { for (const v of [a[i], b[i]]) out.push(h ? [v, mid] : [mid, v]); return out; }
    for (let k = 0; k <= N; k++) { const t = k / N, u = Math.max(0, Math.min(1, (t - e) / (1 - 2 * e))), s = u * u * u * (u * (6 * u - 15) + 10), v = a[i] + (b[i] - a[i]) * t, w = a[1 - i] + (b[1 - i] - a[1 - i]) * s; out.push(h ? [v, w] : [w, v]); }
    return out;
  }
  const length = (L) => { let s = 0; for (let i = 1; i < L.length; i++) s += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return s; };
  const kd = (u) => G.PixDraw.kindOf(u), rimKey = function (u, g) { const f = G.PixWorld.placeOf && G.PixWorld.placeOf(u); return (kd(u) === 'city' ? G.Rework.townRim(u).key : 0) + '.' + G.Rework.ruinLv(g, u) + (f ? '.' + f[0] + '.' + f[1] : ''); };
  const GEO = new WeakMap();
  // the route as it is drawn, in the shape pixRailGeo (src/06_view.js) gives: points in tiles, ps the route's steps
  S.geo = function (e, g, now) {
    let o = GEO.get(e); const n = e.path.length;
    if (o && now < o.until && o.path === e.path) return o;
    const K = G.PixWorld.K(g), key = n + ':' + K + ':' + rimKey(e.a, g) + ':' + rimKey(e.b, g), until = now + 200 + (n * 37) % 100;
    if (o && o.key === key && o.path === e.path) {   // (a track laid anew may be just as long)
      o.until = until; o.n0 = n; return o; }
    const C = corners(e.path, g.W); if (C.length < 2) C.push([C[0][0] + 0.01, C[0][1]]);
    const L = S.round(C), D = length(L); let s0 = G.Steam && leaves2(L, D, e.a, K, false), s1 = G.Steam && leaves2(L, D, e.b, K, true); if (typeof s0 !== 'number') s0 = leaves(L, D, e.a, box(g, e.a, K), false); s1 = D - (typeof s1 === 'number' ? s1 : leaves(L, D, e.b, box(g, e.b, K), true));
    const bare = s1 - s0 < 4 / K; if (bare) { const m = Math.max(0.02, Math.min(D - 0.02, (s0 + s1) / 2)); s0 = m - 0.02; s1 = m + 0.02; }   // (the two places touch: nothing between them)
    let Q = part(L, s0, s1); if (G.Steam && !bare) Q = short(Q, K); const xs = Q.map((p) => p[0]), ys = Q.map((p) => p[1]), A = [0]; for (let i = 1; i < Q.length; i++) A.push(A[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]) * K);
    const T = A[A.length - 1] || 1;
    o = { key: key, K: K, xs: xs, ys: ys, at: A, ps: A.map((v) => v / T * (n - 1)), scale: 1, simple: true, bare: bare, ends: [[true, 0, e.a.level, false], [true, xs.length - 1, e.b.level, false]], T: T, until: until, n0: n, legs: [], br: null, bk: -1 };
    o.path = e.path;
    o.eK = K; o.eI = [end(o, 0, e.a, K), end(o, 1, e.b, K)];
    GEO.set(e, o); return o;   // (legs: none, the rivers keep their course under a track)
  };
  function end(o, j, u, K) {
    const n = o.xs.length, a = j ? n - 1 : 0, d = j ? -1 : 1, dx = o.xs[a + d] - o.xs[a], dy = o.ys[a + d] - o.ys[a], h = Math.abs(dx) >= Math.abs(dy), ux = h ? Math.sign(dx) : 0, uy = h ? 0 : Math.sign(dy);
    let i = a + d; while (i + d >= 0 && i + d < n && Math.abs(h ? o.ys[i + d] - o.ys[a] : o.xs[i + d] - o.xs[a]) < 0.02) i += d;
    const st = (h ? Math.abs(o.xs[i] - o.xs[a]) : Math.abs(o.ys[i] - o.ys[a])) * K, l = u.level, city = kd(u) === 'city', L = !city ? 8 : l >= 15 ? 15 : l >= 7 ? 11 : l >= 3 ? 8 : 5;
    return { city: city, x: (o.xs[a] + 0.5) * K, y: (o.ys[a] + 0.5) * K, ux: ux, uy: uy, nx: Math.abs(uy), ny: Math.abs(ux), st: st, L: Math.max(3, Math.min(L, st, o.T / 2 - 0.5)), lvl: l, bare: o.bare, T: o.T };
  }
  S.at = function (o, s, out) {
    const A = o.at; let a = 0, b = A.length - 1; s = Math.max(0, Math.min(o.T, s)); while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= s) a = m; else b = m; }
    const d = A[b] - A[a], t = d > 0 ? (s - A[a]) / d : 0; out.x = o.xs[a] + (o.xs[b] - o.xs[a]) * t; out.y = o.ys[a] + (o.ys[b] - o.ys[a]) * t; out.a = Math.atan2(o.ys[b] - o.ys[a], o.xs[b] - o.xs[a]); return out;
  };
  // ---------------------------------------------------------------- bridges
  // where the landscape shows water under the line (its own picture asked, art pixel by art pixel): stretches [from, to]
  const PT = { x: 0, y: 0, a: 0 };
  S.bridges = function (o, g, e) {
    const k = G.PixWorld.riverKey(g, e); if (o.br && o.bk === k) return o.br;
    const K = o.K, W = g.W, land = g.map.land, out = []; let a = -1, b = 0;
    const wet = function (x, y) { const X = Math.floor(x / K), Y = Math.floor(y / K); return X < 0 || Y < 0 || X >= W || Y >= g.H || !land[Y * W + X] || G.PixWorld.riverPx(g, x, y); };
    for (let s = 0; s <= o.T; s += 0.5) {
      S.at(o, s, PT); const x = (PT.x + 0.5) * K, y = (PT.y + 0.5) * K, c = Math.cos(PT.a), q = Math.sin(PT.a);
      if (wet(x, y) || wet(x - q * 1.4, y + c * 1.4) || wet(x + q * 1.4, y - c * 1.4)) { if (a < 0) a = s; b = s; } else if (a >= 0 && s - b > 5) { out.push([a, b]); a = -1; }
    }
    if (a >= 0) out.push([a, b]);
    for (const r of out) { r[0] = Math.max(0, r[0] - 1.8); r[1] = Math.min(o.T, r[1] + 1.8); }
    o.br = out; o.bk = k; return out;
  };
  // ---------------------------------------------------------------- drawing (ctx in art pixels)
  function trace(ctx, o, s0, s1, d) {   // the line from s0 to s1, set off by d to its side
    ctx.beginPath(); const K = o.K, xs = o.xs, ys = o.ys, A = o.at, n = xs.length;
    const put = function (x, y, a, first) { x = (x + 0.5) * K - Math.sin(a) * d; y = (y + 0.5) * K + Math.cos(a) * d; if (first) ctx.moveTo(x, y); else ctx.lineTo(x, y); };
    S.at(o, s0, PT); put(PT.x, PT.y, PT.a, true);
    for (let i = 1; i < n - 1; i++) if (A[i] > s0 + 0.01 && A[i] < s1 - 0.01) { const a = Math.atan2(ys[i] - ys[i - 1], xs[i] - xs[i - 1]), b = Math.atan2(ys[i + 1] - ys[i], xs[i + 1] - xs[i]); let t = b - a; t = Math.atan2(Math.sin(t), Math.cos(t)); put(xs[i], ys[i], a + t / 2, false); }
    S.at(o, s1, PT); put(PT.x, PT.y, PT.a, false);
  }
  const line = function (ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  // the tracks in view, all beds first, so that lines that part or cross lie in one bed. px: one device pixel
  S.tracks = function (ctx, g, list, lv, px, now) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; const G2 = []; for (const e of list) { const o = S.geo(e, g, now); if (!o.bare) G2.push([o, e]); }
    if (lv) {
      for (const [o, e] of G2) { trace(ctx, o, 0, o.T, 0); line(ctx, 'rgba(22,24,26,.5)', Math.max(2.2 * px, 2.6)); const p = e.a.owner; line(ctx, 'rgb(' + [p.r, p.g, p.b].map((v) => Math.round(v + (235 - v) * 0.45)).join(',') + ')', Math.max(1.1 * px, 1.1)); }
      return;
    }
    const st = G.Steam && G.Steam.tracks(ctx, g, list, now); if (st) return;   // (the Steam version: src/06z_steam_front.js)
    for (const [o] of G2) { trace(ctx, o, 0, o.T, 0); line(ctx, 'rgba(38,32,24,.16)', 4.6); line(ctx, 'rgba(70,62,50,.4)', 3.6); }
    for (const [o] of G2) { trace(ctx, o, 0, o.T, 0); line(ctx, '#8b8478', 2.9); ctx.setLineDash([0.35, 0.8, 0.5, 1.1]); line(ctx, '#9b9488', 2.9); ctx.setLineDash([]); }
    for (const [o, e] of G2) for (const b of S.bridges(o, g, e)) bridge(ctx, o, b[0], b[1]);
    for (const [o] of G2) { const m = Math.max(1, Math.round(o.T / 1.5)), q = o.T / m; trace(ctx, o, 0, o.T, 0); ctx.lineDashOffset = 0.3; ctx.setLineDash([0.6, q - 0.6]); line(ctx, '#54463a', 2.15); ctx.setLineDash([]); ctx.lineDashOffset = 0; }
    for (const [o] of G2) for (const d of [-0.68, 0.68]) { trace(ctx, o, 0, o.T, d); line(ctx, 'rgba(30,26,24,.5)', 0.62); line(ctx, '#ccd2d5', Math.max(0.36, px * 0.7)); }
    if (st === false) G.Steam.tracks(ctx, g, list, now, true);   // (what is ready of it, over the plain one)
  };
  // a bridge: its shadow on the water, the deck, girders with their posts; a long one on piers, with a truss
  function bridge(ctx, o, s0, s1) {
    const l = s1 - s0, big = l > 13, w = big ? 5.2 : 4.4;
    ctx.save(); ctx.translate(big ? 1.3 : 0.8, big ? 1.7 : 1.1); trace(ctx, o, s0 + 0.5, s1 - 0.5, 0); line(ctx, 'rgba(8,16,30,.38)', w); ctx.restore();
    if (big) { const n = Math.max(1, Math.round(l / 9)); for (let i = 1; i < n; i++) across(ctx, o, s0 + l * i / n, w + 2, 1.7, '#9aa0a2'); }
    trace(ctx, o, s0, s1, 0); line(ctx, '#3f464e', w); line(ctx, '#777c80', w - 1); line(ctx, '#5d6368', 2.7);
    const m = Math.max(2, Math.round(l / (big ? 2.4 : 1.8))); for (let i = 0; i <= m; i++) across(ctx, o, s0 + l * i / m, w - 0.2, 0.34, big ? '#b9c0c4' : '#9aa1a5');
    for (const d of [-w / 2 + 0.35, w / 2 - 0.35]) { trace(ctx, o, s0, s1, d); line(ctx, d < 0 ? '#dfe4e6' : '#aeb5b9', 0.6); }
    for (const s of [s0, s1]) { across(ctx, o, s, w + 1.7, 1.9, '#6f6a62'); across(ctx, o, s, w + 1.3, 1.4, '#b7b1a5'); across(ctx, o, s, 3, 2, '#8b8478'); }   // the abutments on the banks
  }
  function across(ctx, o, s, w, t, col) { S.at(o, s, PT); const x = (PT.x + 0.5) * o.K, y = (PT.y + 0.5) * o.K, c = Math.cos(PT.a), q = Math.sin(PT.a); ctx.beginPath(); ctx.moveTo(x - q * w / 2, y + c * w / 2); ctx.lineTo(x + q * w / 2, y - c * w / 2); line(ctx, col, t); }

  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c) => 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')', W0 = [255, 255, 255], K0 = [16, 20, 26];
  const roofOf = (p) => { const c = [p.r, p.g, p.b], m = (c[0] + c[1] + c[2]) / 3; return mix(mix(c, [m, m, m], 0.18), K0, 0.12); };
  // rectangles along the track: from (t, d), w along, h across, d counted to the station's side
  const pen = (ctx, E) => { const sd = E.ux ? -1 : 1; return function (t, d, w, h, col) { const x0 = E.x + E.ux * t + E.nx * d * sd, y0 = E.y + E.uy * t + E.ny * d * sd, x1 = E.x + E.ux * (t + w) + E.nx * (d + h) * sd, y1 = E.y + E.uy * (t + w) + E.ny * (d + h) * sd; ctx.fillStyle = col; ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }; };
  // a town's station: a platform (from level 3 on two), its house; a port or a factory: a loading ramp
  S.station = function (ctx, E, kind, p) {
    if (G.Steam && G.Steam.station(ctx, E, kind, p, 'u')) return;
    if (E.bare) return; const q = pen(ctx, E), L = E.L;
    if (kind !== 'city') { q(0, 1.9, L, 1.7, '#8f8f8a'); q(0, 1.9, L, 0.35, '#d9b944'); for (let i = 0; i < 3 && 1 + i * 2.4 < L - 1.6; i++) { q(1.2 + i * 2.4, 2.4, 1.9, 0.95, 'rgba(12,16,20,.35)'); q(1 + i * 2.4, 2.25, 1.9, 0.95, ['#a8553a', '#3d6f9c', '#7a838c'][i]); } return; }
    const two = E.lvl >= 7;
    for (const s of two ? [1, -1] : [1]) { const d = s > 0 ? 1.75 : -3.45; q(-0.3, d + 0.35, L + 0.6, 1.7, 'rgba(12,16,20,.22)'); q(0, d, L, 1.7, '#b9bab4'); q(0, s > 0 ? d : d + 1.4, L, 0.3, '#f0e9c8'); for (let t = 2.6; t < L - 0.6; t += 2.6) q(t, d + 0.75, 0.3, 0.3, '#5d6468'); }
  };
  // what stands over the trains: the shed they run into, roofs over the platforms, the station's house beside
  S.stationTop = function (ctx, E, kind, p) {
    if (G.Steam && G.Steam.station(ctx, E, kind, p, 'o')) return;
    if (E.bare) return; const q = pen(ctx, E), L = E.L, r = roofOf(p), shade = 'rgba(8,12,18,.3)';
    const gable = function (t, d, w, h, c, along) { q(t + 0.5, d - (E.ux ? 0.6 : -0.5), w, h, shade); q(t, d, w, h, css(mix(c, K0, 0.45))); if (along) { q(t + 0.15, d + 0.15, w - 0.3, h / 2 - 0.15, css(mix(c, K0, 0.18))); q(t + 0.15, d + h / 2, w - 0.3, h / 2 - 0.15, css(mix(c, W0, 0.14))); } else { q(t + 0.15, d + 0.15, w / 2 - 0.15, h - 0.3, css(mix(c, W0, 0.14))); q(t + w / 2, d + 0.15, w / 2 - 0.15, h - 0.3, css(mix(c, K0, 0.18))); } };
    const steel = [128, 137, 143];
    if (kind !== 'city') { gable(-1, -2.1, 4, 4.2, steel, true); q(-0.6, -0.35, 3.2, 0.7, css(mix(steel, W0, 0.5))); return; }
    if (E.lvl >= 7) {   // a glazed hall, ribs of steel
      const h = E.lvl >= 15 ? 6.5 : 4.5; q(-0.4, -3.6, h, 8, shade); q(-1, -3.7, h, 7.4, '#4e5a63'); for (let t = -0.75; t < h - 1.4; t += 1.15) { q(t, -3.4, 0.8, 3.2, '#8fb0c0'); q(t, 0.2, 0.8, 3.2, '#b9d3dd'); } q(-1, -0.2, h, 0.4, '#dfe6e9');
      for (const d of [1.95, -3.25]) { const w = Math.max(0, L - h - 0.6); q(h - 0.4, d + 0.3, w, 1.3, shade); q(h - 0.7, d, w, 1.3, css(mix(r, W0, 0.12))); q(h - 0.7, d + 0.5, w, 0.25, css(mix(r, W0, 0.5))); }
      gable(0, 3.75, E.lvl >= 15 ? 7.5 : 5, 2.9, r, true); return;
    }
    gable(-1, -1.75, 3, 3.5, [122, 84, 62], true);   // a wooden shed over the end of the track
    if (E.lvl >= 3) { gable(1, 3.5, 3.6, 2.5, r, true); q(4.9, 2.05, Math.max(0, L - 5.6), 1.1, css(mix(r, W0, 0.1))); } else gable(0.8, 3.45, 2.2, 1.9, r, true);
  };

  // ---------------------------------------------------------------- the preview
  // The tracks a new station at `tile` would bring, as rebuildRails (src/04b_rail.js) lays them: every factory in
  // reach ties it to the nearest station of its network, a new factory ties in what lies round it; in the same
  // order and searched from the same end, so that the line shown is the line built.
  S.plan = function (g, p, type, tile) {
    const W = g.W, X = tile % W, Y = (tile / W) | 0, R2 = g.R.rail * g.R.rail, N = { id: Infinity, x: X, y: Y, type: type, owner: p, tile: tile }, all = [];
    for (const u of g.structAt.values()) if (u.built && G.railStop(g, u)) all.push(u);
    const by = new Map(), link = new Map(), grp = new Map(), of = (id) => { let l = grp.get(id); if (!l) grp.set(id, l = [id]); return l; };
    const tie = function (a, b) { for (const [m, n] of [[a, b], [b, a]]) { let l = link.get(m.id); if (!l) link.set(m.id, l = []); l.push(n.id); } const A = of(a.id), B = of(b.id); if (A !== B) for (const id of B) { A.push(id); grp.set(id, A); } };
    for (const u of all) by.set(u.id, u); by.set(N.id, N); for (const e of g.rails) tie(e.a, e.b);
    const out = [], d2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y), mates = (a, b) => a === b || g.friendly(a, b);
    const hops = function (id) { const h = new Map([[id, 0]]); let F = [id]; while (F.length) { const n = []; for (const c of F) for (const o of link.get(c) || []) if (!h.has(o)) { h.set(o, h.get(c) + 1); n.push(o); } F = n; } return h; };
    const join = function (f, s) {
      let far; const h = g.bahn ? null : hops(f.id); if (g.bahn ? of(s.id) === of(f.id) : h.has(s.id) && h.get(s.id) <= 4) return;
      far = !g.bahn && h.has(s.id); let from = f, bd = d2(f, s);
      if (!far) for (const id of g.bahn ? of(f.id) : h.keys()) { const c = by.get(id); if (!c || c === f) continue; const d = d2(c, s); if (d < bd || (d === bd && c.id < from.id)) { bd = d; from = c; } }
      for (let t = 0; t < 3; t++) {
        const vx = s.x - from.x, vy = s.y - from.y, vl = Math.hypot(vx, vy) || 1; let via = null, vd = vl * vl;
        for (const id of link.get(from.id) || []) { const c = by.get(id); if (!c || c === s) continue; const cx = c.x - from.x, cy = c.y - from.y, cl = Math.hypot(cx, cy) || 1; if ((vx * cx + vy * cy) / (vl * cl) < 0.88) continue; const d = d2(c, s); if (d < vd || (d === vd && via && c.id < via.id)) { vd = d; via = c; } }
        if (!via) break; from = via;
      }
      if (out.length >= 6) return; let path = g.railPath(from.tile, s.tile); if (!path && from !== f) { from = f; path = g.railPath(f.tile, s.tile); } if (!path) return;
      out.push(path); tie(from, s);
    };
    for (const f of all) if (f.type === UT.FACTORY && mates(f.owner, p) && d2(f, N) <= R2) join(f, N);
    if (type === UT.FACTORY) { const near = all.filter((s) => mates(s.owner, p) && d2(s, N) <= R2).sort((a, b) => d2(a, N) - d2(b, N) || a.id - b.id); for (const s of near) join(N, s); }
    const net = new Set(), seen = of(N.id); for (const e of g.rails) if (seen.indexOf(e.a.id) >= 0) net.add(e);
    return { paths: out, net: net };
  };
  // a route as a rounded line on the page (z, ox, oy: CSS pixels)
  const WAY = new WeakMap();
  S.trace = function (ctx, g, path, z, ox, oy) { let L = WAY.get(path); if (!L) { const C = corners(path, g.W); L = C.length > 1 ? S.round(C) : C; WAY.set(path, L); } ctx.beginPath(); for (let i = 0; i < L.length; i++) { const x = (L[i][0] + 0.5) * z + ox, y = (L[i][1] + 0.5) * z + oy; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); };
})();
