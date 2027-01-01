// Steam version only: the landscape, worked out on the graphics card for every point of the screen (doku/steam/boden.md).
// Nothing is made in tiles and nothing is loaded while playing: when a map starts, a worker makes a few smooth textures of
// the whole map (distance to the coast, what grows, warmth, height, relief, shadows of the mountains) and the rivers as
// strips; the materials (paket/boden.js, made by tools/steam/boden.py) are the same for every map.
//   1. mask    rivers, yards and rails in the view, smaller than the screen
//   2. ground  materials, relief, light, bed of the sea; trees, bushes and stones over it, one by one when near. Kept in
//              a texture of the screen's size: made again only when the camera moves
//   3. realms  in a grid of fields of the view (G.Front: the same moving front as everywhere), the way to the next realm
//   4. picture ground + water (moving) + tint, borders, fog, shadows of clouds
// Display only: it reads the game and changes nothing. Without WebGL 2 or without the pack: the landscape of the pixel page.
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam, S = G.PIX_STYLE, PW = G.PixWorld, LOC = typeof location !== 'undefined' ? location.search : '';
  if (!Z || !PW) return;
  const B = Z.boden = { stats: { frames: 0, ground: 0, prep: 0 }, ready: false, bad: false, on: false };
  const now = function () { return performance.now(); };

  // ---------------------------------------------------------------- the levels of quality (G.Steam.guete)
  // tex: size of the materials; scale: the ground's picture against the screen; oct: octaves of a material; trees: from how
  // many device pixels per art pixel; anim: at most so many pictures of the water a second
  const LEVELS = { low: { tex: 512, scale: 0.7, oct: 1, trees: 2.2, anim: 30, ripple: 2 }, medium: { tex: 1024, scale: 1, oct: 2, trees: 1.5, anim: 60, ripple: 3 }, high: { tex: 1024, scale: 1, oct: 3, trees: 1.1, anim: 120, ripple: 4 } };
  let LV = 'high', AUTO = true, SOFT = false;
  const NAMES = { low: 'low', medium: 'medium', high: 'high', niedrig: 'low', mittel: 'medium', hoch: 'high' }; let WANT = null;
  function level() { const v = NAMES[Z.guete] || 'auto'; if (v === WANT) return; WANT = v; AUTO = v === 'auto'; if (!AUTO) LV = v; else if (SOFT) LV = 'medium'; else LV = 'high'; dirtyAll(); }
  Object.defineProperty(B, 'stufe', { get: function () { return LV; } });

  // ---------------------------------------------------------------- the map, prepared (runs in a worker; no names from outside)
  function prepare(m) {
    const W = m.W, H = m.H, N = W * H, pk = m.pk, K = m.K, t0 = Date.now();
    // 1. signed distance to the coast in fields (land > 0), chamfer in two passes
    const D = new Float32Array(N).fill(1e3), land = function (t) { return pk[t] & 1; }, R2 = Math.SQRT2;
    for (let y = 0, t = 0; y < H; y++) for (let x = 0; x < W; x++, t++) {
      const l = pk[t] & 1;
      if ((x && (pk[t - 1] & 1) !== l) || (x < W - 1 && (pk[t + 1] & 1) !== l) || (y && (pk[t - W] & 1) !== l) || (y < H - 1 && (pk[t + W] & 1) !== l)) D[t] = 0.5;
      else if ((x && y && (pk[t - W - 1] & 1) !== l) || (x < W - 1 && y && (pk[t - W + 1] & 1) !== l) || (x && y < H - 1 && (pk[t + W - 1] & 1) !== l) || (x < W - 1 && y < H - 1 && (pk[t + W + 1] & 1) !== l)) D[t] = 0.75;
    }
    for (let y = 0, t = 0; y < H; y++) for (let x = 0; x < W; x++, t++) {
      let v = D[t]; if (v < 0.6) continue;
      if (x && D[t - 1] + 1 < v) v = D[t - 1] + 1;
      if (y) { if (D[t - W] + 1 < v) v = D[t - W] + 1; if (x && D[t - W - 1] + R2 < v) v = D[t - W - 1] + R2; if (x < W - 1 && D[t - W + 1] + R2 < v) v = D[t - W + 1] + R2; }
      D[t] = v;
    }
    for (let y = H - 1, t = N - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, t--) {
      let v = D[t]; if (v < 0.6) continue;
      if (x < W - 1 && D[t + 1] + 1 < v) v = D[t + 1] + 1;
      if (y < H - 1) { if (D[t + W] + 1 < v) v = D[t + W] + 1; if (x < W - 1 && D[t + W + 1] + R2 < v) v = D[t + W + 1] + R2; if (x && D[t + W - 1] + R2 < v) v = D[t + W - 1] + R2; }
      D[t] = v;
    }
    // r: near the coast, ±2.5 fields; g: far out in the water up to 48 fields (root); a lone field of land or water keeps its place under the smoothing
    const c = new Uint8Array(N * 2), near = new Float32Array(N);
    for (let t = 0; t < N; t++) { const s = land(t) ? D[t] : -D[t]; near[t] = s > 2.5 ? 2.5 : s < -2.5 ? -2.5 : s; }
    for (let k = 0; k < 2; k++) for (let y = 1; y < H - 1; y++) for (let x = 1, t = y * W + 1; x < W - 1; x++, t++) {
      if (D[t] > 0.8) continue;
      const v = (16 * near[t] + 4 * (near[t - 1] + near[t + 1] + near[t - W] + near[t + W]) + near[t - W - 1] + near[t - W + 1] + near[t + W - 1] + near[t + W + 1]) / 36, sg = land(t) ? 1 : -1;
      if (v * sg < 0.14) near[t] = Math.max(-2.5, Math.min(2.5, near[t] + sg * (0.14 - v * sg) * 2.25));
    }
    for (let t = 0; t < N; t++) { c[2 * t] = Math.round(127.5 + near[t] * 51); c[2 * t + 1] = land(t) ? 0 : Math.round(255 * Math.sqrt(Math.min(1, D[t] / 48))); }
    // 2. what grows, warmth, height: on a grid of q × q fields
    const q = N > 1.5e6 ? 2 : 1, w = Math.ceil(W / q), h = Math.ceil(H / q), n = w * h, A = [0, 1, 2, 3, 4, 5, 6].map(function () { return new Float32Array(n); }), E = A[6];
    const hg = m.hgt, elev = function (x, y) { if (hg) { const v = hg[Math.min(m.hh - 1, y >> 1) * m.hw + Math.min(m.hw - 1, x >> 1)]; return v * v * 8850 / 65025; } const p = pk[y * W + x]; return p & 1 ? (p >> 9) * m.step : 0; };
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let s = 0;
      for (let b = 0; b < q; b++) for (let a = 0; a < q; a++) {
        const X = Math.min(W - 1, x * q + a), Y = Math.min(H - 1, y * q + b), p = pk[Y * W + X]; if (!(p & 1)) continue;
        const cv = (p >> 1) & 7; s++;
        if (cv === 3) A[0][i]++; else if (cv === 4) A[1][i]++; else if (cv === 2) A[2][i]++; else if (cv === 7) A[4][i]++;
        if (cv === 6 || p & 256) A[3][i]++;
        E[i] += elev(X, Y);
      }
      if (s) for (const a of A) a[i] /= s; else A[5][i] = -1;   // (water: filled from the shore below)
    }
    const water = new Uint8Array(n); for (let i = 0; i < n; i++) if (A[5][i] < 0) { water[i] = 1; A[5][i] = 0; }
    // the land's kinds run on a little under the water, so the shore has the look of its land
    for (let r = 0; r < 3; r++) { const add = []; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (water[i] === 1) for (const o of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1]) if (o >= 0 && water[o] !== 1) { add.push(i, o); break; } for (let k = 0; k < add.length; k += 2) { water[add[k]] = 2; for (let a = 0; a < 5; a++) A[a][add[k]] = A[a][add[k + 1]]; } }
    const tmp = new Float32Array(n), blur = function (a) {   // 1 4 6 4 1 each way
      for (let y = 0; y < h; y++) for (let x = 0, r = y * w; x < w; x++) { const l = x > 1 ? x - 2 : 0, l1 = x ? x - 1 : 0, u1 = x < w - 1 ? x + 1 : x, u = x < w - 2 ? x + 2 : w - 1; tmp[r + x] = (a[r + l] + a[r + u] + 4 * (a[r + l1] + a[r + u1]) + 6 * a[r + x]) / 16; }
      for (let y = 0; y < h; y++) { const l = (y > 1 ? y - 2 : 0) * w, l1 = (y ? y - 1 : 0) * w, u1 = (y < h - 1 ? y + 1 : y) * w, u = (y < h - 2 ? y + 2 : h - 1) * w, r = y * w; for (let x = 0; x < w; x++) a[r + x] = (tmp[l + x] + tmp[u + x] + 4 * (tmp[l1 + x] + tmp[u1 + x]) + 6 * tmp[r + x]) / 16; }
    };
    for (let a = 0; a < 5; a++) blur(A[a]);
    const Eb = Float32Array.from(E); blur(E); if (!hg) { blur(E); blur(E); }
    for (let i = 0; i < n; i++) if (E[i] < -40) E[i] = -40;   // (the Dead Sea: no black hole)
    // 3. relief: slope, hollows, how rough, and the shadows the mountains cast to the lower right
    for (let k = 0; k < 5; k++) blur(Eb);
    const nx = new Float32Array(n), ny = new Float32Array(n), ro = A[5]; let ss = [];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { nx[i] = (E[y * w + Math.max(0, x - 1)] - E[y * w + Math.min(w - 1, x + 1)]) / (2 * q); ny[i] = (E[Math.max(0, y - 1) * w + x] - E[Math.min(h - 1, y + 1) * w + x]) / (2 * q); const l = Math.sqrt(nx[i] * nx[i] + ny[i] * ny[i]); ro[i] = l; if (l > 25 && (i % 7) === 0) ss.push(l); }
    ss.sort(function (a, b) { return a - b; });
    const steep = ss.length > 20 ? ss[Math.floor(ss.length * 0.95)] : 400, ks = 1 / Math.max(160, steep * 0.95);
    for (let i = 0; i < n; i++) ro[i] = Math.min(1, ro[i] * ks * 2.2);
    for (let k = 0; k < 3; k++) blur(ro);
    const sh = new Float32Array(n), drop = q * 1.25 / ks * 0.42;   // (how much a shadow's edge falls per cell of the diagonal)
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) sh[i] = Math.max(E[i], x && y ? sh[i - w - 1] - drop : 0);
    const T1 = new Uint8Array(n * 4), T2 = new Uint8Array(n * 4), T3 = new Uint8Array(n * 4), by = function (v) { return v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255); };
    for (let i = 0; i < n; i++) sh[i] = water[i] ? 0 : Math.min(1, (sh[i] - E[i]) * ks * 1.1);
    blur(sh);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const j = i * 4, te = m.rowT[Math.min(H - 1, y * q)] / 10 - 6.5 * E[i] / 1000;
      T1[j] = by(A[0][i]); T1[j + 1] = by(A[1][i]); T1[j + 2] = by(A[2][i]); T1[j + 3] = by(A[3][i]);
      T2[j] = by(A[4][i]); T2[j + 1] = by((te + 40) / 80); T2[j + 2] = by(Math.sqrt(E[i] / 8850)); T2[j + 3] = by(ro[i]);
      let gx = nx[i] * ks, gy = ny[i] * ks; const l = Math.sqrt(gx * gx + gy * gy), f = 1 / Math.sqrt(1 + l * l); gx *= f; gy *= f;
      T3[j] = Math.round(127.5 + 127 * gx); T3[j + 1] = Math.round(127.5 + 127 * gy); T3[j + 2] = Math.round(127.5 + 127 * Math.max(-1, Math.min(1, (E[i] - Eb[i]) * ks * 0.55))); T3[j + 3] = by(sh[i]);
    }
    // 4. the rivers: chains of their fields, smoothed, as strips. pts: x, y (fields), half width (art pixels), great
    const lines = [], isR = function (t) { return pk[t] & 48 && pk[t] & 1; };
    if (m.hasFeat) {
      const NEAR = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x || y) NEAR.push([x, y]); NEAR.sort(function (a, b) { return a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]; });   // (how near water has to be for a river's end to run into it)
      // where a river is two fields wide its fields make small rings: worn down to one field first, its middle
      const raw = []; for (let t = 0; t < N; t++) if (isR(t)) raw.push(t);
      const thinR = new Set(raw), AR = [1, 1 - W, -W, -W - 1, -1, W - 1, W, W + 1];   // (round a field, from the right against the clock)
      for (let go = true, pass = 0; go && pass < 12; pass++) { go = false;
        for (const side of [6, 2, 0, 4]) { const cut = []; for (const t of thinR) { const x = t % W; if (x && x < W - 1 && t >= W && t < N - W && !thinR.has(t + AR[side])) cut.push(t); }
          for (const t of cut) { const b = AR.map(function (d) { return thinR.has(t + d); }); let c = 0, n = 0; for (let k = 0; k < 8; k++) if (b[k]) n++; for (let k = 0; k < 8; k += 2) if (!b[k] && (b[k + 1] || b[(k + 2) % 8])) c++; if (n > 1 && c === 1) { thinR.delete(t); go = true; } } } }
      const isT = function (t) { return thinR.has(t); };
      const seen = new Map(), nb = function (t) {   // neighbours in the chain: straight ones, a diagonal one only without a straight one between
        const x = t % W, y = (t - x) / W, o = [], L = x > 0 && isT(t - 1), Q = x < W - 1 && isT(t + 1), U = y > 0 && isT(t - W), V = y < H - 1 && isT(t + W);
        if (L) o.push(t - 1); if (Q) o.push(t + 1); if (U) o.push(t - W); if (V) o.push(t + W);
        if (x && y && !L && !U && isT(t - W - 1)) o.push(t - W - 1); if (x < W - 1 && y && !Q && !U && isT(t - W + 1)) o.push(t - W + 1);
        if (x && y < H - 1 && !L && !V && isT(t + W - 1)) o.push(t + W - 1); if (x < W - 1 && y < H - 1 && !Q && !V && isT(t + W + 1)) o.push(t + W + 1);
        return o;
      };
      const used = new Set(), ek = function (a, b) { return a < b ? a * 8 + (b - a === 1 ? 0 : b - a - W + 2) : b * 8 + (a - b === 1 ? 0 : a - b - W + 2); }, all = [];
      for (const t of raw) if (isT(t)) { all.push(t); seen.set(t, nb(t)); }
      const walk = function (a, b) {
        const l = [a]; let p = a, c1 = b; used.add(ek(a, b));
        for (;;) { l.push(c1); const o = seen.get(c1); if (o.length !== 2) break; const nx1 = o[0] === p ? o[1] : o[0]; if (used.has(ek(c1, nx1))) break; used.add(ek(c1, nx1)); p = c1; c1 = nx1; }
        lines.push(l);
      };
      for (const t of all) { const o = seen.get(t); if (o.length !== 2) for (const b of o) if (!used.has(ek(t, b))) walk(t, b); }
      for (const t of all) for (const b of seen.get(t)) if (!used.has(ek(t, b))) walk(t, b);
      // chains that meet run on into the one straight ahead: one bend instead of two ends
      const fwd = function (l, e) { const a = e ? l[l.length - 1] : l[0], b = e ? l[Math.max(0, l.length - 6)] : l[Math.min(l.length - 1, 5)], x = b % W - a % W, y = Math.floor(b / W) - Math.floor(a / W), g = Math.sqrt(x * x + y * y) || 1; return [x / g, y / g]; }, big = function (l) { return l.filter(function (t) { return pk[t] & 32; }).length * 2 > l.length; };
      for (const t of all) {
        if (seen.get(t).length < 3) continue;
        for (;;) {
          const E = []; for (const l of lines) if (l[0] !== l[l.length - 1]) { if (l[0] === t) E.push([l, 0]); else if (l[l.length - 1] === t) E.push([l, 1]); }
          let best = null, bd = -0.25; for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const a = fwd(E[i][0], E[i][1]), b = fwd(E[j][0], E[j][1]), d = a[0] * b[0] + a[1] * b[1] + (big(E[i][0]) !== big(E[j][0]) ? 0.6 : 0) - 0.02 * Math.min(20, E[i][0].length, E[j][0].length); if (d < bd) { bd = d; best = [E[i], E[j]]; } }
          if (!best) break; const a = best[0][0], b = best[1][0]; if (!best[0][1]) a.reverse(); if (best[1][1]) b.reverse(); for (let k = 1; k < b.length; k++) a.push(b[k]); lines.splice(lines.indexOf(b), 1);
        }
      }
      for (let i = lines.length - 1; i >= 0; i--) { const l = lines[i], a = seen.get(l[0]).length, b = seen.get(l[l.length - 1]).length; if (l.length < 4 && (a > 1) !== (b > 1)) lines.splice(i, 1); }   // (a spur of a field or two is only the river's width)
      const mouths = [];
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i], P = [], great = l.filter(function (t) { return pk[t] & 32; }).length * 2 > l.length;
        for (const t of l) P.push([t % W + 0.5, Math.floor(t / W) + 0.5]);
        // an end beside water runs out into it
        for (const e of [0, 1]) { const t = e ? l[l.length - 1] : l[0]; if (seen.get(t).length > 1) continue; const x = t % W, y = (t - x) / W; for (const [dx, dy] of NEAR) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H || land(Y * W + X)) continue; const u = 1 / Math.sqrt(dx * dx + dy * dy), a = [x + 0.5 + dx * (1 - 0.2 * u), y + 0.5 + dy * (1 - 0.2 * u)], b = [x + 0.5 + dx * (1 + 0.7 * u), y + 0.5 + dy * (1 + 0.7 * u)]; b[2] = 1; mouths.push(t); if (e) P.push(a, b); else P.unshift(b, a); break; } }
        for (let k = 0; k < 6; k++) for (let j = 1, p = P[0]; j < P.length - 1; j++) { const o = P[j], u = P[j + 1], v = [(p[0] + 2 * o[0] + u[0]) / 4, (p[1] + 2 * o[1] + u[1]) / 4]; p = o; P[j] = v; }
        const tip = [0, 1].map(function (e) { const t = e ? l[l.length - 1] : l[0], o = seen.get(t); return o.length > 1 ? (!great && o.some(function (b) { return pk[b] & 32; }) ? 1.7 : 1) : P[e ? P.length - 1 : 0][2] ? 1.5 : 0.12; });
        lines[i] = { p: P, g: great, tip: tip };
      }
      // a river two fields wide ends in a little ring instead of an end: where it touches water and nothing runs out yet, it does
      const thin = function (t) { let n = 0; for (const [dx, dy] of NEAR) if (dx * dx + dy * dy < 9 && isR(t + dy * W + dx)) n++; return n; }, wetAt = raw.filter(function (t) { return t > W && t < N - W && !(land(t - 1) && land(t + 1) && land(t - W) && land(t + W) && land(t - W - 1) && land(t - W + 1) && land(t + W - 1) && land(t + W + 1)); }).map(function (t) { return [t, thin(t)]; }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
      const near = new Map(); for (const l of lines) for (const q of l.p) { const k = Math.floor(q[1]) * W + Math.floor(q[0]), o = near.get(k); if (o) o.push(q); else near.set(k, [q]); }   // the drawn lines' points by field
      for (const [t] of wetAt) {   // (the tip first)
        const x = t % W, y = (t - x) / W; if (!x || !y || x === W - 1 || y === H - 1 || mouths.some(function (q) { return Math.abs(q % W - x) < 7 && Math.abs(Math.floor(q / W) - y) < 7; })) continue;
        for (const [dx, dy] of NEAR.slice(0, 8)) { if (land(t + dy * W + dx)) continue; mouths.push(t); const c = [x + 0.5, y + 0.5]; let p = null, pd = 9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const q of near.get(t + j * W + i) || []) { const d = (q[0] - c[0]) * (q[0] - c[0]) + (q[1] - c[1]) * (q[1] - c[1]); if (d < pd) { pd = d; p = q; } }
          if (!p) p = c; const e = [c[0] + dx * 1.8, c[1] + dy * 1.8]; lines.push({ p: [p, [p[0] * 0.67 + e[0] * 0.33, p[1] * 0.67 + e[1] * 0.33], [p[0] * 0.33 + e[0] * 0.67, p[1] * 0.33 + e[1] * 0.67], e], g: !!(pk[t] & 32), tip: [1, 1.6] }); break; }
      }
      lines.sort(function (a, b) { return (b.g ? 1 : 0) - (a.g ? 1 : 0); });
    }
    let nv = 0, ni = 0; const SUB = 4;
    for (const l of lines) { const k = (l.p.length - 1) * SUB + 1; nv += k * 2; ni += (k - 1) * 6; }
    const V = new Float32Array(nv * 7), I = new Uint32Array(ni); let v = 0, i = 0, greatI = 0;
    for (const l of lines) {
      const P = l.p, L = P.length, hw = l.g ? 1.9 : 1.05, at = function (k) { return P[k < 0 ? 0 : k >= L ? L - 1 : k]; };
      for (let k = 0; k < (L - 1) * SUB + 1; k++) {
        const s = Math.min(L - 2, Math.floor(k / SUB)), u = k / SUB - s, a = at(s - 1), b = at(s), d = at(s + 1), e = at(s + 2), u2 = u * u, u3 = u2 * u;
        const f = function (o) { return 0.5 * (2 * b[o] + (d[o] - a[o]) * u + (2 * a[o] - 5 * b[o] + 4 * d[o] - e[o]) * u2 + (3 * b[o] - a[o] - 3 * d[o] + e[o]) * u3); };
        let tx = (d[0] - a[0]) * (1 - u) + (e[0] - b[0]) * u, ty = (d[1] - a[1]) * (1 - u) + (e[1] - b[1]) * u; const g = Math.sqrt(tx * tx + ty * ty) || 1; tx /= g; ty /= g;
        const X = f(0), Y = f(1), wi = hw * (1 + 0.16 * Math.sin(X * 3.1 + Y * 2.3) + 0.12 * Math.sin(X * 7.7 - Y * 5.9)), mx = 0.1 * Math.sin(X * 2.1 - Y * 3.3), o = v / 7, t0 = Math.min(1, k / SUB / (l.tip[0] < 0.5 ? 5 : 2.5)), t1 = Math.min(1, (L - 1 - k / SUB) / (l.tip[1] < 0.5 ? 5 : 2.5)), wt = wi * (l.tip[0] + (1 - l.tip[0]) * t0 * (2 - t0)) * (l.tip[1] + (1 - l.tip[1]) * t1 * (2 - t1));
        for (const sd of [-1, 1]) { V[v] = X - ty * mx; V[v + 1] = Y + tx * mx; V[v + 2] = -ty * sd; V[v + 3] = tx * sd; V[v + 4] = wt; V[v + 5] = sd; V[v + 6] = l.g ? 1 : 0; v += 7; }
        if (k) { I[i] = o - 2; I[i + 1] = o - 1; I[i + 2] = o; I[i + 3] = o; I[i + 4] = o - 1; I[i + 5] = o + 1; i += 6; }
      }
      if (l.g) greatI = i;
    }
    return { q: q, w: w, h: h, W: W, H: H, c: c, t1: T1, t2: T2, t3: T3, V: V, I: I, greatI: greatI, ms: Date.now() - t0 };
  }

  // ---------------------------------------------------------------- shaders
  const VS = '#version 300 es\nvoid main() { gl_Position = vec4(vec2(float((gl_VertexID & 1) << 2), float((gl_VertexID & 2) << 1)) - 1.0, 0.0, 1.0); }';
  const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp usampler2D; precision highp sampler2DArray;\n';
  // what the ground, the trees and the picture share. uO: the field at the upper left corner, uZ: device pixels per field,
  // uK: art pixels per field, uN2: the size of the smaller maps
  const SHARE = `
uniform sampler2D uC, uT1, uT2, uT3, uNo; uniform vec2 uWH, uWh, uO; uniform float uZ, uK, uQ;
vec4 spl(sampler2D s, vec2 p, vec2 n) {   // cubic B-spline in four reads, p in texels
  p -= 0.5; vec2 i = floor(p), t = p - i, u = 1.0 - t, a = u * u * u / 6.0, b = (3.0 * t * t * t - 6.0 * t * t + 4.0) / 6.0, d = t * t * t / 6.0, c = 1.0 - a - b - d, g0 = a + b, g1 = c + d;
  vec2 h0 = (i - 0.5 + b / g0) / n, h1 = (i + 1.5 + d / g1) / n;
  return g0.y * (g0.x * textureLod(s, h0, 0.0) + g1.x * textureLod(s, vec2(h1.x, h0.y), 0.0)) + g1.y * (g0.x * textureLod(s, vec2(h0.x, h1.y), 0.0) + g1.x * textureLod(s, h1, 0.0));
}
vec4 at(sampler2D s, vec2 f) { return uZ > 1.6 * uQ ? spl(s, f / uQ, uWh) : textureLod(s, f / uQ / uWh, max(0.0, -log2(uZ * uQ))); }
// the coast: distance in fields (land > 0), bays and points a little uneven, never more than a quarter of a field
vec2 coast(vec2 f, vec4 n1, vec4 n2) {
  vec2 c = uZ > 1.6 ? spl(uC, f, uWH).rg : textureLod(uC, f / uWH, max(0.0, -log2(uZ))).rg;
  float d = (c.r - 0.5) * 5.0, a = 0.32 * min(1.0, uK / 10.0) + 0.1;
  return vec2(d + ((n1.r - 0.5) * a + (n2.r - 0.5) * 0.3) * smoothstep(1.6, 0.0, abs(d)), c.g * c.g * 48.0);
}
float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
// a field pattern: straight parcels in blocks, each with its own crop, ploughed along its long side. rgb: tint, a: the strip of
// grass between them; row: across the rows, ed: way to the edge, Ac: its middle (art pixels)
vec4 parcels(vec2 A, out float row, out vec2 id, out float ed, out vec2 Ac) {
  const mat2 M = mat2(0.921, 0.389, -0.389, 0.921); const float P = 50.0;
  vec2 B = M * A / P + (textureLod(uNo, A / 1100.0, 2.0).rg - 0.5) * 0.7; vec2 b = floor(B), q = fract(B); float a = h1(b + 3.7); bool sw = a > 0.5; if (sw) q = q.yx;
  float n = 2.0 + floor(h1(b + 9.1) * 3.0), k = (q.y - 0.5) * (h1(b + 5.1) - 0.5) * 0.45, s = q.x * n + k, i = clamp(floor(s), 0.0, n - 1.0); id = b * 7.0 + vec2(i, 0.0);
  float two = h1(id + 1.3), cut = 0.3 + two * 0.4, my = 0.5, ey = min(q.y, 1.0 - q.y); if (two > 0.55) { float up = step(cut, q.y); id.y += up; my = up > 0.5 ? (1.0 + cut) * 0.5 : cut * 0.5; ey = min(ey, abs(q.y - cut)); }
  ed = min(min(min(abs(s - i), abs(i + 1.0 - s)) / n, min(q.x, 1.0 - q.x)), ey) * P; row = s / n * P;
  vec2 qc = vec2((i + 0.5) / n, my); if (sw) { qc = qc.yx; q = q.yx; } Ac = A + (qc - q) * M * P;
  float h = h1(id + 2.0); vec3 c = h < 0.18 ? vec3(0.745, 0.655, 0.42) : h < 0.34 ? vec3(0.665, 0.605, 0.405) : h < 0.52 ? vec3(0.42, 0.51, 0.25) : h < 0.68 ? vec3(0.49, 0.53, 0.29) : h < 0.82 ? vec3(0.475, 0.385, 0.285) : h < 0.92 ? vec3(0.34, 0.44, 0.215) : vec3(0.715, 0.685, 0.49);
  return vec4(c, smoothstep(0.55, 0.2, ed));
}
// is this parcel ploughed? whole ones, never cut in the middle
float ploughed(vec2 Ac, vec2 id) { return smoothstep(0.0, 0.05, textureLod(uT1, Ac / uK / uQ / uWh, 0.0).b * 1.15 - h1(id + 0.5) * 0.85); }
vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
`;
  // ---- the ground
  const FS_GROUND = HEAD + SHARE + `
uniform highp sampler2DArray uMat, uNor; uniform sampler2D uMask; uniform vec4 uMk; uniform float uTree; uniform int uOct; uniform float uTx;
out vec4 o;
const vec3 L = normalize(vec3(-1.0, -1.0, 1.35));
mat2 R(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float zA;
// material l at art position A: octaves four times larger each, the two whose points are about as large as the screen's
vec4 mat(int l, vec2 A, float per, out vec2 nn) {
  bool weich = l < 2 || l == 3 || l == 4; float e = max(0.0, log2(uTx / per / zA) * 0.5 - (weich ? 0.85 : 0.35)), i = floor(e), t = smoothstep(0.25, 0.75, e - i), lod = log2(uTx / per / zA);
  vec2 u0 = R(i * 1.3) * A / (per * exp2(2.0 * i)) + i * 0.37, u1 = R(i * 1.3 + 1.3) * A / (per * exp2(2.0 * i + 2.0)) + i * 0.37 + 0.37;
  float soft = weich ? 3.2 : l == 2 ? 2.4 : 0.0, l0 = lod - 2.0 * i + soft * min(i, 1.3);   // (stones and tufts of a larger octave would be giants: blurred)
  vec4 a; vec2 n;
  if (l < 3 && uOct > 1) {   // meadow, steppe, sand: pieces from two places of the picture, so that nothing repeats
    float v = textureLod(uNo, A / (per * exp2(2.0 * i) * 5.3), 0.0).b * 9.0, k = floor(v), q = fract(v); vec2 oa = sin(vec2(3.0, 7.0) * k) * 7.3, ob = sin(vec2(3.0, 7.0) * (k + 1.0)) * 7.3; vec4 a1 = textureLod(uMat, vec3(u0 + oa, l), l0), a2 = textureLod(uMat, vec3(u0 + ob, l), l0); q = smoothstep(0.25, 0.75, q + 0.5 * (a2.a - a1.a));
    a = mix(a1, a2, q); n = (mix(textureLod(uNor, vec3(u0 + oa, l), l0).rg, textureLod(uNor, vec3(u0 + ob, l), l0).rg, q) - 0.5) * 2.0 * R(i * 1.3);
  } else { a = textureLod(uMat, vec3(u0, l), l0); n = (textureLod(uNor, vec3(u0, l), l0).rg - 0.5) * 2.0 * R(i * 1.3); }
  if (uOct > 1 || t > 0.5) { vec4 b = textureLod(uMat, vec3(u1, l), max(0.0, lod - 2.0 * i - 2.0 + soft)); vec2 m = (textureLod(uNor, vec3(u1, l), max(0.0, lod - 2.0 * i - 2.0 + (weich ? soft : 0.0))).rg - 0.5) * 2.0 * R(i * 1.3 + 1.3); float k = max(t, 0.28); a = mix(a, b, k); n = mix(n, m, k); }
  nn = n; return a;
}
void main() {
  vec2 px = gl_FragCoord.xy, f = uO + px / uZ, A = f * uK; zA = uZ / uK;
  vec4 mk = texture(uMask, px * uMk.xy + uMk.zw), n1 = texture(uNo, A / 61.0), n2 = texture(uNo, A / 337.0 + 0.31), n3 = texture(uNo, f / 173.0 + 0.7);
  vec2 cs = coast(f, n1, n2); float d = cs.x; if (mk.a > 0.4) { float e = (mk.a - 0.7) / 0.35 + (n1.r - 0.5) * 0.45, h = max(0.9 - abs(e - d), 0.0) / 0.9; d = max(d, e) + h * h * 0.225; mk.a = 0.05; } float dA = d * uK, aa = 0.75 / uZ, land = smoothstep(-aa, aa, d), basin = 0.0;
  if (mk.b > 0.99) { float e = (mk.r - 0.583) / 0.35 + (n1.r - 0.5) * 0.7 + (n2.r - 0.5) * 0.5, h = max(1.3 - abs(e + d), 0.0) / 1.3; e = max(e, -d) + h * h * 0.325; basin = smoothstep(-aa, aa, e); mk.r = 0.0; d = min(d, -e); dA = d * uK; land = min(land, 1.0 - basin); }   // (a harbour's basin runs into the coast in a bend)
  vec2 fw = f + ((n1.gb - 0.5) * 9.0 + (n2.gb - 0.5) * 22.0) / uK * smoothstep(0.12, 0.5, zA);   // (edges between kinds of land run unevenly)
  vec4 t1 = at(uT1, fw), t2 = at(uT2, fw), t3 = at(uT3, f);
  if (zA < 0.7) { float b = smoothstep(0.7, 0.25, zA) * 0.85, lo = max(0.0, -log2(uZ * uQ)) + 2.6; vec2 q = fw / uQ / uWh; t1.a = mix(t1.a, textureLod(uT1, q, lo).a, b); t2.g = mix(t2.g, textureLod(uT2, q, lo).g, b); }   // (far: a snow line, not dots)
  float te = t2.g * 80.0 - 40.0 + (n2.r - 0.5) * 3.0 * smoothstep(0.12, 0.5, zA), el = t2.b * t2.b * 8850.0, ro = t2.a, yg = max(0.0, mk.g - 0.36) / 0.64, yard = smoothstep(0.30, 0.72, yg + ((n1.r - 0.5) * 0.9 + (n2.g - 0.5) * 0.5) * yg * (1.0 - yg) * 3.0);
  vec2 rn = (t3.rg - 0.5) * 2.0; float nah = smoothstep(0.015, 0.12, zA), fine = ((n1.a - 0.5) * 0.5 + (n2.a - 0.5) * 0.9) * nah;   // (from far away the same patches would stand in rows)
  // the ranges: worn valleys in two sizes, where the land is rough
  vec3 berg = vec3(0.0); float bh = 0.5, high = smoothstep(900.0, 3200.0, el);
  float rb = max(ro, high * 0.8); if (rb > 0.03 && land > 0.0) {
    float p1 = 300.0, p2 = 82.0; vec4 g1 = textureLod(uNor, vec3(A / p1, 8), max(0.0, log2(uTx / p1 / zA))), g2 = textureLod(uNor, vec3(R(0.7) * A / p2, 8), max(0.0, log2(uTx / p2 / zA)));
    float p0 = 870.0; vec4 g0 = textureLod(uNor, vec3(R(2.1) * A / p0, 8), max(0.0, log2(uTx / p0 / zA)));
    berg.xy = (g0.rg - 0.5) * 2.0 * R(2.1) * 0.9 + (g1.rg - 0.5) * 2.0 * 0.85 + (g2.rg - 0.5) * 2.0 * R(0.7) * 0.5; bh = g0.b * 0.35 + g1.b * 0.42 + g2.b * 0.23; berg *= smoothstep(0.03, 0.55, rb) * (1.0 - yard) * (1.0 + 0.5 * high);
  }
  vec3 N0 = normalize(vec3(rn * mix(0.55, 1.25, smoothstep(7.0, -2.0, te + fine * 6.0)) + berg.xy * 1.15, 1.0)); float slope = 1.0 - N0.z;
  // the kinds of ground: 0 meadow, 1 steppe, 2 sand, 3 soil, 4 wood, 5 rock, 6 scree, 7 snow
  float w[8]; for (int i = 0; i < 8; i++) w[i] = 0.0;
  float dry = clamp(smoothstep(10.0, 24.0, te) * 0.66 + 0.02 + fine * 0.85 + (n3.r - 0.5) * 0.75 - t2.r, 0.0, 1.0), cold = smoothstep(3.0, -5.0, te + fine * 4.0);
  float sfa = smoothstep(0.12, 0.6, zA), wood = smoothstep(0.30, 0.52, t1.r + fine * 0.42) * (1.0 - yard), sandy = smoothstep(0.3, 0.7, t1.g + fine * 0.5), snow = max(smoothstep(0.35 - 0.2 * (1.0 - nah), 0.65 + 0.2 * (1.0 - nah), t1.a + fine * 0.5 * sfa), smoothstep(-3.0, -9.0, te + (fine * 6.0 + (bh - 0.5) * 5.0) * sfa)) * smoothstep(0.62, 0.36, slope + fine * 0.12) * (1.0 - 0.5 * yard);
  float rock = smoothstep(0.1, 0.26, slope + high * 0.1 + fine * 0.06) * smoothstep(0.05, 0.3, ro + high * 0.4) * (1.0 - yard), rocky = smoothstep(0.06, 0.3, ro + high * 0.45), scree = smoothstep(0.04, 0.13, slope + high * 0.06 + fine * 0.05) * smoothstep(0.1, 0.4, ro + high * 0.4) * (1.0 - rock) * (1.0 - yard) + yard * rocky * 0.7;
  // fields
  float row, ped = 0.0; vec2 pid, pac; vec4 pc = vec4(0.0); float farm = 0.0, pfade = smoothstep(0.45, 1.3, zA);
  if (t1.b > 0.04) { pc = parcels(A, row, pid, ped, pac); farm = mix(smoothstep(0.25, 0.7, t1.b), ploughed(pac, pid), pfade) * (1.0 - wood) * (1.0 - yard) * smoothstep(3.0, 7.0, dA) * smoothstep(0.12, 0.05, slope) * (1.0 - 0.95 * smoothstep(0.02, 0.2, mk.r)); }
  float shore = smoothstep(3.2 + n1.g * 5.0 + n2.g * 5.0, 0.8, dA) * (1.0 - cold * 0.7) * (1.0 - 0.8 * smoothstep(0.1, 0.3, ro)), bed = max(1.0 - land, basin);
  float left = 1.0;
  #define PUT(i, v) { float v_ = left * clamp(v, 0.0, 1.0); w[i] += v_; left -= v_; }
  PUT(2, max(shore, bed)); PUT(7, snow); PUT(5, rock); PUT(6, scree); PUT(4, wood * (1.0 - uTree)); PUT(3, farm * 0.45 + wood * uTree * 0.5); PUT(2, sandy); PUT(6, cold * 0.35 * n1.a); PUT(1, dry * (1.0 - farm * 0.6) * (1.0 - yard * 0.35) + yard * 0.12); PUT(0, 1.0);
  // read what is there, higher points of a ground stand out between the points of the other
  vec3 col[8]; vec2 nr[8]; float hh[8], mx = 0.0;
  for (int i = 0; i < 8; i++) { col[i] = vec3(0.0); nr[i] = vec2(0.0); hh[i] = 0.0; if (w[i] < 0.02) continue; float per = i == 4 ? 104.0 : i == 5 ? 88.0 : i == 6 ? 52.0 : i == 2 ? 70.0 : 58.0; vec4 m = mat(i, A, per, nr[i]); col[i] = m.rgb * m.rgb; hh[i] = w[i] + m.a * 0.45 * min(1.0, w[i] * 4.0); mx = max(mx, hh[i]); }
  vec3 c = vec3(0.0); vec2 nn = vec2(0.0); float ws = 0.0;
  for (int i = 0; i < 8; i++) { if (w[i] < 0.02) continue; float v = max(0.0, hh[i] - mx + mix(0.7, 0.22, nah)); vec3 q = col[i];
    if (i == 0) q *= mix(vec3(1.0), mix(vec3(0.70, 0.98, 0.62), vec3(1.18, 1.14, 0.80), n2.b), 0.85) * mix(vec3(1.0), vec3(0.86, 0.82, 0.8), cold) * mix(vec3(1.0), vec3(0.6, 0.78, 0.62), smoothstep(0.2, 0.6, t2.r));
    if (i == 1) q *= mix(vec3(0.98, 1.0, 0.92), vec3(1.12, 1.02, 0.9), n3.g) * mix(1.0, 0.8, cold);
    if (i == 2) q = mix(q * mix(vec3(0.95, 0.9, 0.86), vec3(1.1, 1.0, 0.92), n3.b) * mix(vec3(1.0), vec3(1.08, 0.93, 0.8), smoothstep(0.45, 0.62, n3.g) * sandy), q * vec3(0.98, 1.02, 1.06), shore);
    if (i == 4) q *= mix(vec3(1.0), vec3(0.72, 1.0, 1.12), smoothstep(9.0, 3.0, te)) * mix(vec3(1.0), vec3(0.75, 1.12, 0.72), smoothstep(20.0, 25.0, te)) * vec3(0.86, 1.32, 0.86);
    if (i == 5) q *= mix(vec3(1.04, 1.0, 0.95), vec3(1.25, 0.98, 0.75), sandy);
    if (i == 7) q *= mix(vec3(0.70, 0.76, 0.84), vec3(0.90, 0.91, 0.92), bh * 0.5 + n2.r * 0.5);
    if (i == 6) q *= mix(vec3(1.1, 1.04, 0.94), vec3(1.6, 1.25, 0.9), sandy);
    c += q * v; nn += nr[i] * v * (i < 2 ? mix(0.2, 1.0, smoothstep(0.35, 1.2, zA)) : i == 7 ? 0.5 : i == 2 ? 0.75 : i == 4 ? 1.5 : 1.0); ws += v; }
  c /= ws; nn /= ws;
  if (farm > 0.01) {
    vec3 pq = pc.rgb * pc.rgb; float rows = sin(row * 6.2832 / 0.62) * smoothstep(2.5, 7.0, zA) + sin(row * 6.2832 / 3.1) * 0.35 * smoothstep(0.7, 2.0, zA); float lum = dot(c, vec3(0.3, 0.55, 0.15)) / 0.13;
    vec3 fc = pq * (0.66 + 0.34 * lum) * (1.0 + rows * 0.13); fc = mix(fc, vec3(0.115, 0.14, 0.052), pc.a * 0.8 * pfade); c = mix(c, mix(vec3(0.27, 0.27, 0.105), fc, pfade), farm * 0.9); nn.x += rows * 0.12 * farm;
  }
  c *= 1.0 + ((n2.b - 0.5) * 0.34 + (n3.b - 0.5) * 0.3) * smoothstep(0.5, 2.5, uZ) + (n1.b - 0.5) * 0.14;
  c = mix(c, c * vec3(1.05, 1.0, 0.88), yard * 0.4);
  // banks of the rivers: green, then dark wet earth at the water
  float edge_ = mk.r + (n1.g - 0.5) * 0.16 * smoothstep(0.1, 0.4, mk.r), bank = smoothstep(0.03, 0.42, edge_) * (1.0 - bed), reed = smoothstep(0.44, 0.62, n2.r * 0.55 + n1.b * 0.45) * (1.0 - max(sandy, snow) * 0.8);
  c = mix(c, c * mix(vec3(0.66, 0.86, 0.5), vec3(1.05, 0.98, 0.85), max(sandy, snow) * 0.8), bank * 0.75);
  c = mix(c, vec3(0.30, 0.25, 0.155) * (0.72 + 0.6 * n1.a), smoothstep(0.40, 0.52, edge_) * (1.0 - reed) * 0.75 * (1.0 - bed) * (1.0 - snow * 0.8)); c = mix(c, vec3(0.045, 0.085, 0.022) * (0.6 + 0.9 * n1.r), smoothstep(0.34, 0.5, edge_) * reed * 0.8 * (1.0 - bed)); c = mix(c, c * 0.62, smoothstep(0.52, 0.585, mk.r) * (1.0 - bed));
  float wet = smoothstep(1.7, 0.1, dA + n1.g * 0.6) * (1.0 - bed); c *= 1.0 - wet * 0.36;   // the wet edge of a beach
  // light
  vec2 rs = rn * 2.3 / (1.0 + 1.1 * length(rn));   // (a whole side of a range never turns away from the sun for good: its ridges still catch light)
  vec3 N = normalize(vec3(rs + berg.xy * 2.5 + nn * mix(0.95, 0.55, smoothstep(2.0, 0.2, zA)), 1.0)); float li = max(0.0, dot(N, L) * 0.9 + 0.07) / L.z, schatten = 1.0 - 0.44 * smoothstep(0.12, 0.8, t3.a - (bh - 0.5) * 0.7 + (n1.a - 0.5) * 0.1) * land;
  float hol = clamp(1.0 + (t3.b - 0.5) * 1.1 + (bh - 0.5) * 1.3 * smoothstep(0.03, 0.4, max(ro, high * 0.8)), 0.6, 1.45);
  if (bed > 0.0) { li = mix(li, 1.0 + (li - 1.0) * 0.35, bed); hol = mix(hol, 1.0, bed); }
  // the sky's light, stronger where a slope looks up to it; in the shadow of a mountain the light that comes back from the ground before it
  float sky = 0.82 + 0.45 * dot(N, normalize(vec3(-0.5, -0.6, 0.9))) - 0.2, back = max(0.0, dot(N, normalize(vec3(0.75, 0.6, 0.55)))) * (1.0 - schatten);
  c *= vec3(0.30, 0.355, 0.43) * hol * sky + vec3(0.74, 0.68, 0.59) * li * schatten + vec3(0.42, 0.38, 0.33) * back * (0.55 + 0.9 * bh);
  float river = smoothstep(0.583 - mk.a, 0.583 + mk.a, mk.r) * land;
  o = vec4(sqrt(max(c, 0.0)), max(bed, river));
}`;
  // ---- rivers, yards, rails: x, y in fields, side, half width in art pixels
  const VS_STRIP = HEAD + 'layout(location = 0) in vec2 aP; layout(location = 1) in vec2 aS; layout(location = 2) in float aW; layout(location = 3) in float aE; layout(location = 4) in float aG;\n' +
    'uniform vec2 uO, uSz; uniform float uZ, uK, uMin; out vec3 v; flat out vec2 dir;\n' +
    'void main() { float w = max(aW / uK, (aG > 0.5 ? 0.62 : 0.4) * uMin / uZ); vec2 p = (aP + aS * w * 2.4 - uO) * uZ / uSz; v = vec3(aE, min(1.0, aW / uK / w + (aG > 0.5 ? 0.5 : 0.12)), w * 2.4 * uZ); dir = vec2(aS.y, -aS.x) * aE; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }';
  const FS_STRIP = HEAD + 'in vec3 v; flat in vec2 dir; out vec4 o;\nvoid main() { float r = 1.0 - abs(v.x); o = vec4(r * v.y, 0.0, fract(atan(dir.y, dir.x) / 6.2832) * 0.98, clamp(0.9 / v.z, 0.01, 0.3) * step(0.1, r)); }';
  const VS_YARD = HEAD + 'layout(location = 0) in vec4 aQ; layout(location = 1) in vec2 aX; uniform vec2 uO, uSz; uniform float uZ; uniform int uB; out vec2 v; out float r;\n' +   // aQ: a line from xy to zw (fields); aX: half width, soft rim (fields)
    'void main() { vec2 c = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)), d = aQ.zw - aQ.xy; float l = length(d), R = abs(aX.x) + (uB == 1 || aX.y < 0.0 ? 1.6 : aX.y); vec2 e = l > 0.0 ? d / l : vec2(1.0, 0.0), q = vec2(mix(-R, l + R, c.x), mix(-R, R, c.y)); v = vec2(q.x < 0.0 ? q.x : q.x > l ? q.x - l : 0.0, q.y); v = vec2(q.x - l * 0.5, q.y); r = l * 0.5; vec2 p = (aQ.xy + e * q.x + vec2(-e.y, e.x) * q.y - uO) * uZ / uSz; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); vX = aX; }';
  const FS_YARD = HEAD + 'in vec2 v; in float r; flat in vec2 vX; uniform int uB; out vec4 o;\nvoid main() { if (vX.y < 0.0) { vec2 q = abs(v) - vec2(r + vX.x, vX.x) + 0.25; float e = -(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.25); e = 0.7 + e * 0.35; if (e <= 0.4) discard; o = vec4(0.0, 0.0, 0.0, min(1.0, e)); return; } if (uB == 1) { float e = min(r + vX.x - abs(v.x), vX.x - abs(v.y)); e = 0.583 + e * 0.35; if (e <= 0.0) discard; o = vec4(min(1.0, e), 0.0, 1.0, 0.012); return; } float hw = abs(vX.x); vec2 q = vec2(max(abs(v.x) - r, 0.0), v.y); q = max(abs(q) - hw * 0.55, 0.0); float d = length(q) - hw * 0.45; o = vec4(0.0, (1.0 - smoothstep(0.0, 1.0, d / vX.y)) * (vX.x < 0.0 ? 0.34 : 1.0), 0.0, 0.0); }';
  // ---- country roads: a mesh along each, e: side, l: way along it (art pixels), a: how clear
  const VS_ROAD = HEAD + 'layout(location = 0) in vec2 aP; layout(location = 1) in vec4 aE; uniform vec2 uO, uSz; uniform float uZ, uK; out vec3 v; out vec2 vA;\n' +   // aE: normal, side, clear
    'void main() { float w = max(1.7 / uK, 1.1 / uZ); vec2 q = aP + aE.xy * aE.z * w; v = vec3(aE.z, aE.w, 1.0); vA = q * uK; gl_Position = vec4((q - uO) * uZ / uSz * 2.0 - 1.0, 0.0, 1.0); }';
  const FS_ROAD = HEAD + SHARE + `uniform float uFade; in vec3 v; in vec2 vA; out vec4 o;
void main() { vec4 n = texture(uNo, vA / 23.0), m = texture(uNo, vA / 97.0 + 0.2); float s = abs(v.x + (n.r - 0.5) * 0.5), near = smoothstep(2.0, 6.0, uZ / uK), rut = smoothstep(0.30, 0.0, abs(s - 0.33)), mid = smoothstep(0.2, 0.05, s) * near * smoothstep(0.35, 0.6, m.g);
  float a = smoothstep(0.86, 0.46, s) * smoothstep(0.0, 0.75, v.y + (m.r - 0.5) * 0.5 * (1.0 - v.y)) * uFade; vec3 c = mix(vec3(0.50, 0.425, 0.31), vec3(0.655, 0.57, 0.43), mix(0.55, rut, near * 0.8)) * (0.86 + 0.28 * n.b); vec4 t1 = at(uT1, vA / uK), t2 = at(uT2, vA / uK); float ice = max(smoothstep(0.35, 0.65, t1.a), smoothstep(-3.0, -8.0, t2.g * 80.0 - 40.0)), sand = smoothstep(0.3, 0.7, t1.g);
  c = mix(c, vec3(0.36, 0.41, 0.20), mid * 0.7 * (1.0 - max(ice, sand))); c = mix(c, vec3(0.70, 0.575, 0.42) * (0.84 + 0.3 * n.b), sand * 0.75);
  vec3 w = mix(vec3(0.50, 0.48, 0.47), vec3(0.60, 0.585, 0.58), n.g) * (0.9 + 0.2 * m.b); w = mix(w, vec3(0.86, 0.885, 0.92), max(smoothstep(0.34, 0.66, s + (n.b - 0.5) * 0.5), smoothstep(0.16, 0.04, s + (m.g - 0.5) * 0.12) * 0.75)); c = mix(c, w, ice); o = vec4(c, a * mix(0.82, 0.9, ice)); }`;
  // ---- a stone bridge where a country road goes over a river: aC its middle, aD half its length along it (art pixels)
  const VS_STEG = HEAD + 'layout(location = 0) in vec2 aP; layout(location = 1) in vec4 aC; uniform vec2 uO, uSz; uniform float uZ, uK; out vec2 vA; flat out vec4 vC;\nvoid main() { vA = aP; vC = aC; gl_Position = vec4((aP / uK - uO) * uZ / uSz * 2.0 - 1.0, 0.0, 1.0); }';
  const FS_STEG = HEAD + `uniform sampler2D uNo; uniform float uZ, uK, uFade; in vec2 vA; flat in vec4 vC; out vec4 o;
void main() { float L = length(vC.zw), px = 0.75 * uK / uZ; vec2 e = vC.zw / L, q = vA - vC.xy, s = q - vec2(1.3, 1.5); vec2 p = vec2(dot(q, e), dot(q, vec2(-e.y, e.x))), t = vec2(dot(s, e), dot(s, vec2(-e.y, e.x)));
  float end = smoothstep(L - 1.3 - px, L - 1.3 + px, abs(p.x)), hw = 2.35 + 0.35 * end, deck = smoothstep(px, -px, abs(p.y) - hw) * smoothstep(px, -px, abs(p.x) - L);
  float sh = smoothstep(0.9, -0.7, abs(t.y) - 2.1) * smoothstep(0.6, -1.4, abs(t.x) - L + 1.5) * 0.68;
  vec4 n = texture(uNo, vA / 19.0), m = texture(uNo, vA / 6.0 + 0.3); float wall = smoothstep(hw - 0.62 - px, hw - 0.62 + px, abs(p.y)), lit = dot(vec2(-e.y, e.x) * sign(p.y), vec2(-0.707));
  vec3 c = mix(vec3(0.53, 0.485, 0.41), vec3(0.62, 0.565, 0.465), smoothstep(0.55, 0.15, abs(abs(p.y) - 0.75))) * (0.86 + 0.28 * n.b); c *= 1.0 - 0.34 * smoothstep(1.0, 0.0, hw - 0.62 - abs(p.y)) * step(0.0, lit);   // (the wall towards the sun throws its shade on the road)
  float fuge = smoothstep(0.10 + px, 0.10, abs(fract(p.x / 1.15) - 0.5) * 1.15) * smoothstep(3.0, 6.0, uZ / uK); vec3 w = mix(vec3(0.70, 0.68, 0.62), vec3(0.78, 0.755, 0.69), end) * (0.86 + 0.26 * m.r) * (1.0 + 0.09 * lit) * (1.0 - 0.22 * fuge); w *= 1.0 - 0.3 * smoothstep(px * 2.0, 0.0, hw - abs(p.y));
  c = mix(c, w, wall); float a = deck + sh * (1.0 - deck); o = vec4(mix(vec3(0.05, 0.13, 0.14), c, deck / max(a, 0.001)), a * uFade); }`;
  // ---- what lies round a town: gardens, beds, paddocks and hedges along its streets, trodden ground; aC: middle, direction of the main street x size
  const VS_GART = VS_STEG, FS_GART = HEAD + SHARE + `uniform sampler2D uMask; uniform vec4 uMk; uniform float uFade; in vec2 vA; flat in vec4 vC; out vec4 o;
void main() { float R = length(vC.zw), px = 0.8 * uK / uZ; vec2 e = vC.zw / R, q = vA - vC.xy, p = vec2(dot(q, e), dot(q, vec2(-e.y, e.x))), f = vA / uK;
  vec4 n1 = texture(uNo, vA / 61.0), n2 = texture(uNo, vA / 17.0), t1 = at(uT1, f), t2 = at(uT2, f), mk = texture(uMask, (f - uO) * uZ * uMk.xy + uMk.zw); float d = length(q) / R + (n1.r - 0.5) * 0.34; if (d > 1.5) discard;
  float ice = max(smoothstep(0.35, 0.65, t1.a), smoothstep(-3.0, -8.0, t2.g * 80.0 - 40.0)), sand = smoothstep(0.3, 0.7, t1.g), land = smoothstep(0.1, 0.6, (texture(uC, f / uWH).r - 0.5) * 5.0) * (1.0 - smoothstep(0.25, 0.45, mk.r)) * (1.0 - smoothstep(0.4, 0.5, mk.b) * step(0.5, mk.r));
  float a = smoothstep(1.32, 0.85, d) * (0.30 + 0.35 * (n2.g - 0.5)); vec3 c = mix(mix(vec3(0.45, 0.42, 0.25), vec3(0.70, 0.60, 0.44), sand), vec3(0.78, 0.80, 0.83), ice); o = vec4(c, a * land * uFade); }`;
  // one garden: whole or not at all. aC: middle, turn, kind + 8 * wide + seed (below 1). Kinds: 0 orchard, 1 beds, 2 shed and lawn,
  // 3 paddock, 4 rows of berries. It stands beside the fields, never in them or across their edges
  const VS_BEET = HEAD + SHARE + `layout(location = 0) in vec2 aP; layout(location = 1) in vec4 aC; uniform vec2 uSz; out vec2 vL; out vec2 vA; flat out vec4 vC; flat out vec4 vD; flat out vec2 vI;
void main() { float co = floor(aC.w), seed = fract(aC.w), kd = mod(co, 8.0), wd = floor(co / 8.0); vec2 hs = vec2(wd > 0.5 ? 5.9 : 3.8, 2.9) * (0.92 + 0.16 * seed), e = vec2(cos(aC.z), sin(aC.z)), n = vec2(-e.y, e.x); vL = aP * (hs + 1.8); vA = aC.xy + e * vL.x + n * vL.y; vC = vec4(hs, kd, seed); vD = vec4(e, aC.xy);
  float on = 0.0;
  for (int i = 0; i < 9; i++) { vec2 q = (vec2(float(i % 3), float(i / 3)) - 1.0) * (hs + 0.9), P = aC.xy + e * q.x + n * q.y, id, Ac; float w_, ed; parcels(P, w_, id, ed, Ac); float pl = ploughed(Ac, id); if (pl > 0.02) on = 1.0; }
  vec4 t1 = textureLod(uT1, aC.xy / uK / uQ / uWh, 0.0), t2 = textureLod(uT2, aC.xy / uK / uQ / uWh, 0.0); vI = vec2(max(smoothstep(0.35, 0.65, t1.a), smoothstep(-3.0, -8.0, t2.g * 80.0 - 40.0)), smoothstep(0.3, 0.7, t1.g));
  bool ok = on < 0.5 && fract(seed * 7.3) > max(vI.x, vI.y) * 0.5; gl_Position = ok ? vec4((vA / uK - uO) * uZ / uSz * 2.0 - 1.0, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0); }`;
  const FS_BEET = HEAD + `uniform sampler2D uNo; uniform float uZ, uK, uFade; in vec2 vL; in vec2 vA; flat in vec4 vC; flat in vec4 vD; flat in vec2 vI; out vec4 o;
float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
// crowns in a row: .x how much crown, .y its light
vec2 kronen(vec2 l, vec2 st, float r, vec2 sun, float seed) { vec2 c = floor(l / st), f = (fract(l / st) - 0.5) * st + (vec2(h1(c + seed * 31.0), h1(c + seed * 57.0)) - 0.5) * 0.35; float R = r * (0.8 + 0.4 * h1(c + seed * 13.0)), d = length(f); return vec2(smoothstep(R + 0.12, R - 0.12, d), 0.5 - 0.5 * dot(f, sun) / R); }
void main() { vec2 hs = vC.xy, l = vL, e = vD.xy, sh = vec2(dot(vec2(0.62, 0.78), e), dot(vec2(0.62, 0.78), vec2(-e.y, e.x))); float px = 0.7 * uK / uZ, kd = vC.z, sd = vC.w, ice = vI.x, sand = vI.y;   // (sh: where shadows fall)
  vec4 n1 = texture(uNo, vA / 23.0), n2 = texture(uNo, vA / 7.3), n3 = texture(uNo, vA / 61.0 + 0.4); vec4 gn = texture(uNo, vA / 2.7); vec2 w = (n1.rg - 0.5) * 0.5, lw = l + w; vec2 q = abs(lw) - hs; float d = max(q.x, q.y) - 0.15 * (n2.r - 0.5);   // (its edges wander)
  vec3 gr = mix(mix(vec3(0.415, 0.45, 0.20), vec3(0.66, 0.58, 0.38), sand), vec3(0.83, 0.86, 0.90), ice), er = mix(mix(vec3(0.455, 0.365, 0.265), vec3(0.64, 0.53, 0.37), sand), vec3(0.74, 0.76, 0.80), ice), cr = mix(mix(vec3(0.215, 0.285, 0.105), vec3(0.40, 0.42, 0.21), sand), vec3(0.56, 0.62, 0.60), ice), c = gr;
  vec2 in2 = hs - 0.95; float inn = smoothstep(px, -px, max(abs(l.x) - in2.x, abs(l.y) - in2.y));
  if (kd < 0.5) { vec2 st = vec2(1.9, 1.75), a = kronen(l, st, 0.72, sh, sd), b = kronen(l - sh * 0.5, st, 0.72, sh, sd); c = mix(c, c * 0.56, b.x * inn); c = mix(c, cr * (0.72 + 0.85 * a.y), a.x * inn); }
  else if (kd < 1.5) { vec2 g = vec2(l.x / (in2.x * 0.667) + 1.5, l.y / 0.85); float be = smoothstep(0.03, 0.10, min(fract(g.x), 1.0 - fract(g.x))), rw = abs(fract(g.y) - 0.5) * 2.0, k = h1(vec2(floor(g.x), floor(g.y * 0.5)) + sd * 91.0); vec3 pf = k < 0.35 ? cr * 1.25 : k < 0.6 ? cr * vec3(1.5, 1.35, 1.1) : k < 0.8 ? mix(cr, vec3(0.50, 0.26, 0.32), 0.45 * (1.0 - ice)) : er * 0.9; c = mix(c, er, inn); c = mix(c, pf * (0.82 + 0.5 * n2.g), smoothstep(0.72, 0.42, rw + (n2.r - 0.5) * 0.7) * be * inn); }
  else if (kd < 2.5) { c *= 1.05; vec2 m = vec2((sd > 0.5 ? 1.0 : -1.0) * (in2.x - 1.35), -in2.y + 1.15), b = vec2(1.15, 0.85), u = l - m; vec2 s1 = abs(u - sh * 0.55) - b; c = mix(c, c * 0.5, smoothstep(0.2, -0.2, max(s1.x, s1.y))); vec2 kr = kronen(l, vec2(2.6), 0.85, sh, sd + 0.3); float kx = kr.x * step(0.55, h1(floor(l / 2.6) + sd * 31.3)) * step(1.9, length(u)) * inn; c = mix(c, cr * (0.75 + 0.8 * kr.y), kx);
    vec2 s2 = abs(u) - b; float rf = smoothstep(px, -px, max(s2.x, s2.y)); vec3 dc = mix(sd > 0.3 ? vec3(0.60, 0.33, 0.25) : vec3(0.47, 0.44, 0.42), vec3(0.88, 0.90, 0.94), ice); c = mix(c, dc * (u.y * sh.y < 0.0 ? 1.18 : 0.82) * (0.92 + 0.16 * n2.b), rf); }
  else if (kd < 3.5) { c = mix(c, er * 1.08, smoothstep(0.50, 0.72, n1.b * 0.6 + n3.g * 0.4 + 0.12) * 0.7); vec2 t = (l - vec2(in2.x * 0.45, -in2.y * 0.35)) ; float tr = max(abs(t.x) - 0.75, abs(t.y) - 0.28); c = mix(c, vec3(0.36, 0.33, 0.30), smoothstep(px, -px, tr)); for (int i = 0; i < 3; i++) { float k = float(i); vec2 m = (vec2(h1(vec2(k, sd * 77.0)), h1(vec2(k + 5.0, sd * 77.0))) - 0.5) * in2 * 1.5, z = l - m; float an = h1(vec2(k, sd * 9.0)) * 6.28; z = mat2(cos(an), sin(an), -sin(an), cos(an)) * z; c = mix(c, c * 0.6, smoothstep(0.1, -0.1, length((z - 0.16) / vec2(1.6, 1.0)) - 0.34)); c = mix(c, fract(sd * 5.0 + k * 0.37) > 0.5 ? vec3(0.86, 0.83, 0.78) : vec3(0.42, 0.28, 0.20), smoothstep(0.06, -0.06, length(z / vec2(1.7, 1.0)) - 0.3)); } }
  else { float rw = abs(fract(l.y / 1.3) - 0.5) * 2.0, b = abs(fract((l.y - sh.y * 0.35) / 1.3) - 0.5) * 2.0; c = mix(c, c * 0.62, smoothstep(0.7, 0.3, b) * inn); c = mix(c, cr * (0.9 + 0.7 * (n2.b - 0.3)), smoothstep(0.62, 0.4, rw + (n2.g - 0.5) * 0.5) * inn); }
  c *= (0.86 + 0.4 * n1.a) * (0.84 + 0.44 * mix(gn.r, n2.b, 0.35));
  // the hedge (round a paddock a fence): bushes of uneven size, soft, a gate in one side, its shadow
  float gate = smoothstep(0.55, 0.85, length(l - vec2((fract(sd * 3.7) - 0.5) * hs.x, sd > 0.5 ? hs.y : -hs.y)) ), wi = (kd > 2.5 && kd < 3.5 ? 0.13 : 0.34 + 0.34 * n2.r + 0.16 * (n1.b - 0.5)), he = smoothstep(wi + 0.16 + px, wi - 0.10, abs(d + 0.35)) * gate; vec2 q2 = abs(lw - sh * 0.42) - hs; float ds = max(q2.x, q2.y), hs_ = smoothstep(wi + 0.4, wi - 0.2, abs(ds + 0.35)) * gate;
  float side = step(q.y, q.x), s1 = (side > 0.5 ? l.y : l.x * 1.03) / 0.95 + sd * 7.0 + 40.0, ci = floor(s1), cs = h1(vec2(ci, side * 3.0 + (side > 0.5 ? sign(l.x) : sign(l.y)) + sd * 50.0)); vec2 cv = vec2((fract(s1) - 0.5) * 0.95, d + 0.35 + (cs - 0.5) * 0.35), ax = side > 0.5 ? vec2(cv.y * sign(l.x), cv.x) : vec2(cv.x, cv.y * sign(l.y)); float cR = 0.42 + 0.3 * cs, li = 0.5 - 0.5 * dot(ax, sh) / cR;
  if (!(kd > 2.5 && kd < 3.5)) he = max(he * 0.75, smoothstep(cR + 0.1 + px, cR - 0.14, length(cv) + (gn.g - 0.5) * 0.25) * step(0.1, cs) * gate);   // (bush beside bush)
  vec3 hc = kd > 2.5 && kd < 3.5 ? mix(vec3(0.50, 0.42, 0.32), vec3(0.70), ice) : cr * (0.55 + 0.95 * clamp(li, 0.0, 1.0)) * (0.7 + 0.6 * gn.b) * (0.85 + 0.35 * cs);
  float body = smoothstep(0.1 + px, -0.1 - px, d), al = body * 0.94; c = mix(c, c * 0.6, hs_ * 0.75 * body); al = max(al, hs_ * 0.35 * (1.0 - body)); if (body < 0.5) c = mix(vec3(0.16, 0.18, 0.08), c, body * 2.0); c = mix(c, hc, he); al = max(al, he * 0.95);
  o = vec4(c, al * uFade); }`;
  // ---- trees, bushes, stones: one cell of a grid each, everything else from its number
  const VS_TREE = HEAD + SHARE + `
uniform ivec4 uGr; uniform vec2 uSz; uniform float uSp, uTree; uniform int uKind, uShade; uniform sampler2D uMask; uniform vec4 uMk;
out vec2 vT; flat out vec4 vC;
void main() {
  ivec2 g = uGr.xy + ivec2(gl_InstanceID % uGr.z, gl_InstanceID / uGr.z); vec2 G = vec2(g & 8191) + float(uKind) * 17.0, r = h2(G + 0.5), r2 = h2(G + 71.3), r3 = h2(G + 133.7); gl_Position = vec4(2.0, 2.0, 0.0, 1.0); vT = vec2(0.0); vC = vec4(0.0);
  vec2 A = (vec2(g) + 0.5 + (r - 0.5) * 0.92) * uSp, f = A / uK; if (f.x < 0.0 || f.y < 0.0 || f.x > uWH.x || f.y > uWH.y) return;
  vec4 n1 = textureLod(uNo, A / 61.0, 0.0), n2 = textureLod(uNo, A / 337.0 + 0.31, 0.0), n3 = textureLod(uNo, f / 173.0 + 0.7, 0.0); vec2 cs = coast(f, n1, n2); if (cs.x * uK < 1.6) return;
  vec2 fw = f + ((n1.gb - 0.5) * 9.0 + (n2.gb - 0.5) * 22.0) / uK; vec4 t1 = at(uT1, fw), t2 = at(uT2, fw), t3 = at(uT3, f);
  float te = t2.g * 80.0 - 40.0 + (n2.r - 0.5) * 3.0, fine = (n1.a - 0.5) * 0.5 + (n2.a - 0.5) * 0.9, wood = smoothstep(0.30, 0.52, t1.r + fine * 0.42), ice = max(t1.a, smoothstep(-9.0, -14.0, te)), sandy = smoothstep(0.3, 0.7, t1.g + fine * 0.5), slope = length(t3.rg - 0.5) * 2.0, group = smoothstep(0.5, 0.75, n1.g) * smoothstep(0.42, 0.6, n2.g);
  vec4 mk = textureLod(uMask, (f - uO) * uZ * uMk.xy + uMk.zw, 0.0); if (mk.g > 0.3 || mk.r > 0.42) return;
  float p, size, kind, tall = 1.0; bool snow = te < -4.0 || t1.a > 0.45;
  if (uKind == 0) {
    p = max(wood * 0.97, (0.014 + 0.5 * group) * (1.0 - 0.75 * t1.b) * (1.0 - sandy) * smoothstep(-8.0, -1.0, te)); p = max(p, sandy * 0.012 * smoothstep(12.0, 18.0, te)); p = max(p, smoothstep(0.08, 0.25, mk.r) * 0.6 * (1.0 - ice) * (1.0 - 0.6 * sandy) * smoothstep(0.35, 0.6, n1.g + 0.12)); p *= smoothstep(0.75, 0.45, slope) * (1.0 - smoothstep(0.4, 0.8, ice));
    float fir = smoothstep(9.0, 4.0, te + (r3.x - 0.5) * 7.0), rain = smoothstep(20.0, 24.0, te + (r3.x - 0.5) * 3.0) * wood;
    kind = sandy > 0.5 ? 5.0 : fir > 0.5 ? (snow ? 3.0 : 2.0) : rain > 0.5 ? 4.0 : r3.y < (te > 18.0 ? 0.55 : 0.22) + (n3.r - 0.5) * 0.5 ? (te > 19.0 && r3.x > 0.5 ? 5.0 : 1.0) : 0.0;
    size = mix(3.1, 6.2, r2.y * r2.y) * (wood > 0.5 ? 1.08 : 0.92) * (kind == 4.0 ? 1.2 : fir > 0.5 ? 0.86 : 1.0); tall = kind == 2.0 || kind == 3.0 ? 1.5 : 0.95;
    if (kind == 5.0 && r2.x < 0.5 && te < 20.0) kind = 1.0;
  } else {
    float stone = step(0.62 - 0.4 * smoothstep(0.1, 0.4, t2.a), r3.x); p = (0.05 + 0.2 * smoothstep(0.45, 0.7, n1.b)) * (1.0 - wood) * (1.0 - 0.9 * t1.b) * (1.0 - 0.7 * sandy) * (1.0 - 0.9 * ice); if (stone > 0.5) p = 0.015 + 0.1 * smoothstep(0.15, 0.5, t2.a) + 0.012 * sandy;
    kind = stone > 0.5 ? 7.0 : 6.0; size = (stone > 0.5 ? mix(0.6, 2.0, r2.y * r2.y) : mix(0.9, 2.3, r2.y)); tall = 0.45;
  }
  if (t1.b > 0.04 && wood < 0.9) { float w_, ed; vec2 id, Ac; parcels(A, w_, id, ed, Ac); float on = ploughed(Ac, id) * (1.0 - smoothstep(0.3, 0.7, wood)) * (1.0 - smoothstep(0.05, 0.2, mk.r)); p = mix(p, ed < 1.3 ? (uKind == 0 ? 0.10 : 0.2) * smoothstep(0.35, 0.6, n1.b) : 0.0, on); }
  if (mk.g > 0.03 && uKind == 0) p = max(p, 0.3 * smoothstep(0.42, 0.6, n1.g) * (1.0 - sandy * 0.85) * (1.0 - ice));   // (hedges and trees draw up to towns and roads)
  if (r2.x * 0.999 >= p) return;
  float fade = uTree * clamp((p - r2.x) * 12.0 + 0.4, 0.0, 1.0); size *= mix(0.6, 1.0, fade);
  vec2 c = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)), q = c - 0.5; float v = floor(r3.y * 7.99); if (kind == 5.0) v = te > 20.0 && sandy < 0.5 ? 4.0 + floor(r3.x * 3.99) : floor(r3.x * 3.99); vec2 u = c;
  if (kind != 7.0 && kind != 3.0 && r.x > 0.5 && uShade == 1) u.x = 1.0 - u.x;
  vT = (vec2(v, kind) + mix(vec2(0.02), vec2(0.98), u)) / 8.0;
  if (uShade == 1) { vec2 e = vec2(0.7071); float al = dot(q, e), ac = dot(q, vec2(-e.y, e.x)), l = tall * 0.95; q = e * (al * (1.0 + l * 0.75) + l * 0.42) + vec2(-e.y, e.x) * ac * 0.94; vC = vec4(0.0, 0.0, 0.0, 0.5 * uTree); }
  else { float g = 0.86 + 0.42 * r3.x; vC = vec4(vec3(g) * (kind < 2.0 || kind == 6.0 ? vec3(0.90, 1.06, 0.78) : vec3(0.98, 1.08, 0.94)) * (kind == 5.0 ? vec3(0.66, 0.60, 0.62) : vec3(1.0)) * mix(vec3(0.84, 0.98, 1.0), vec3(1.14, 1.05, 0.80), r.y * 0.6 + n3.b * 0.4) * mix(vec3(1.0), vec3(1.08, 1.0, 0.86), n2.b) * (1.0 - 0.34 * smoothstep(0.12, 0.65, t3.a)), uTree); }
  vec2 s = ((A + q * size) / uK - uO) * uZ / uSz; gl_Position = vec4(s * 2.0 - 1.0, 0.0, 1.0);
}`;
  const FS_TREE = HEAD + 'uniform sampler2D uAt; uniform int uShade; in vec2 vT; flat in vec4 vC; out vec4 o;\nvoid main() { vec4 c = texture(uAt, vT, uShade == 1 ? 1.6 : -0.6); if (c.a < 0.01) discard; if (uShade == 1) o = vec4(0.035, 0.05, 0.085, smoothstep(0.0, 0.8, c.a) * vC.a); else o = vec4(c.rgb * vC.rgb, clamp(c.a * 1.15, 0.0, 1.0) * vC.a); }';
  // ---- the realms: 1. realm + 1 of every step of the grid (0: sea), 0x8000: a field of water
  const RM = 12;   // how far the way to the next realm is looked for, in steps
  const FS_REALM = function (zell) { return HEAD + (zell ? G.Front.GLSL : 'uniform usampler2D uOw;\n') + `
uniform sampler2D uC; uniform vec2 uG0; uniform float uS, uCell; uniform ivec2 uWHi; out uvec4 o;
void main() {
  ivec2 f = ivec2(floor((uG0 + gl_FragCoord.xy) * uS)); if (f.x < 0 || f.y < 0 || f.x >= uWHi.x || f.y >= uWHi.y) { o = uvec4(0u); return; }
  uint r = ${zell ? 'uint(frontAt((vec2(f) + 0.5) / uCell) + 1)' : 'texelFetch(uOw, f, 0).r + 1u'}; bool dry = texelFetch(uC, f, 0).r > 0.5;
  ${zell ? '' : 'if (!dry && r <= 1u) { r = 0u; for (int k = 0; k < 4; k++) { ivec2 q = clamp(f + ivec2(k == 0 ? 1 : k == 1 ? -1 : 0, k == 2 ? 1 : k == 3 ? -1 : 0), ivec2(0), uWHi - 1); if (texelFetch(uC, q, 0).r > 0.5) { r = texelFetch(uOw, q, 0).r + 1u; break; } } }'}
  o = uvec4(dry ? r : r | 32768u, 0u, 0u, 1u);
}`; };
  const FOE = 'bool foe(uint q, uint o) { return (q & 32768u) == 0u && q != 0u && q != (o & 32767u); }\n';
  const FS_WAYX = HEAD + FOE + `uniform usampler2D uR; uniform ivec2 uGN; out uvec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); uint a = texelFetch(uR, p, 0).r; uint d = 99u; if ((a & 32767u) > 0u) for (int r = 1; r <= ${RM}; r++) { if (foe(texelFetch(uR, ivec2(max(0, p.x - r), p.y), 0).r, a) || foe(texelFetch(uR, ivec2(min(uGN.x - 1, p.x + r), p.y), 0).r, a)) { d = uint(r); break; } } o = uvec4(a, d, 0u, 1u); }`;
  const FS_WAYY = HEAD + FOE + `uniform usampler2D uX; uniform ivec2 uGN; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); uint a = texelFetch(uX, p, 0).r; float b = 1e4; if ((a & 32767u) > 0u) for (int r = -${RM}; r <= ${RM}; r++) { float y = float(r * r); if (y >= b) continue; uvec4 q = texelFetch(uX, ivec2(p.x, clamp(p.y + r, 0, uGN.y - 1)), 0); float h = foe(q.r, a) ? 0.0 : (q.r & 32767u) == (a & 32767u) ? float(q.g) : 99.0; b = min(b, h * h + y); } o = vec4(min(1.0, sqrt(b) / ${RM + 3}.0), 0.0, 0.0, 1.0); }`;
  // ---- the picture
  const FS_OUT = HEAD + SHARE + FOE + `
uniform sampler2D uGr, uMask, uWay, uFog, uPal, uWv; uniform usampler2D uR; uniform vec4 uMk, uGm; uniform vec2 uG0, uRes, uFogN; uniform ivec2 uGN; uniform float uS, uT, uHas, uTint, uDpr, uFill, uHyp, uDeep; uniform int uMe, uRip;
out vec4 o;
const vec3 L = normalize(vec3(-1.0, -1.0, 1.35)), HV = normalize(vec3(-1.0, -1.0, 1.35) / 2.0 + vec3(0.0, 0.0, 1.1));
vec3 wave(vec2 A, float zA, out float sharp) {   // slopes of the water: waves of several lengths, each running its own way
  vec2 s = vec2(0.0); float tot = 0.0, e = log2(max(0.3, 4.0 / zA)), b = exp2(floor(e)), t = fract(e); sharp = 0.0;
  for (int i = 0; i < uRip; i++) {
    float k = float(i), p = 30.0 * b * exp2(k * 1.3), an = k * 1.9 + 0.35, c = cos(an), d = sin(an); mat2 M = mat2(c, d, -d, c);
    vec4 q = texture(uWv, (M * A + vec2(0.8, 0.6) * sqrt(p) * 0.42 * uT) / p + k * 0.37), q2 = texture(uWv, (A * M - vec2(0.3, 0.95) * sqrt(p) * 0.31 * uT) / (p * 1.37) + k * 0.61);
    float g = (i == 0 ? 1.0 - t : i == uRip - 1 ? max(t, 0.35) : 1.0) * (1.0 - 0.12 * k); s += ((q.rg - 0.5) * M + M * (q2.rg - 0.5)) * g * 1.35; sharp += (q.b + q2.b) * 0.5 * g; tot += g; }
  sharp /= tot; return vec3(s / tot, 1.0);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), f = uO + px / uZ, A = f * uK; float zA = uZ / uK;
  vec4 g = texture(uGr, px * uGm.xy + uGm.zw); vec3 c = g.rgb; float water = g.a, bas = 0.0;
  if (f.x < 0.0 || f.y < 0.0 || f.x > uWH.x || f.y > uWH.y) water = 1.0;
  if (water > 0.004) {
    vec4 n1 = texture(uNo, A / 61.0), n2 = texture(uNo, A / 337.0 + 0.31), n3 = texture(uNo, f / 173.0 + 0.7), mk = texture(uMask, px * uMk.xy + uMk.zw); vec2 cs = coast(f, n1, n2); float fill = 1e3, d0 = cs.y > 2.2 ? cs.y : max(0.0, -cs.x); if (mk.a > 0.4) { float e = (mk.a - 0.7) / 0.35 + (n1.r - 0.5) * 0.45, h = max(0.9 - abs(e - cs.x), 0.0) / 0.9; cs.x = max(cs.x, e) + h * h * 0.225; fill = max(0.0, -e) / max(0.002, smoothstep(0.41, 0.66, mk.a)); mk.a = 0.05; }
    float out_ = max(0.0, length(max(max(-f, f - uWH), 0.0)) - 0.0), dF = min(d0, fill) + out_, dA = dF * uK, sea = smoothstep(0.25, -0.1, cs.x), sh; if (out_ > 0.0) sea = 1.0; vec4 mf = texelFetch(uMask, ivec2((px * uMk.xy + uMk.zw) * vec2(textureSize(uMask, 0))), 0); float bR = 0.0; if (mf.b > 0.99 && mk.r > 0.02) { bR = smoothstep(0.30, 0.58, mk.r);  bas = 1.0; dA += max(0.0, mk.r - 0.583) / 0.35 * uK; sea = 1.0;   // (as deep as the sea before the coast, without a step where the coast was)
    }
    vec3 wv = wave(A, zA, sh); float calm = mix(0.42, 1.0, smoothstep(2.0, 60.0, dA)) * mix(0.55, 1.0, sea);
    // the swell: long crests that bend, lighter at their backs
    vec2 sw = A * mat2(0.86, -0.5, 0.5, 0.86) + (n2.rg - 0.5) * 60.0; float gust = smoothstep(0.3, 0.7, n3.g * 0.6 + n2.g * 0.4), fa = smoothstep(0.6, 3.0, uZ), sp1 = (sw.x * 0.062 - uT * 0.55 + n1.g * 1.6), sp2 = sw.x * 0.031 + sw.y * 0.017 - uT * 0.36, swf = smoothstep(0.5, 1.6, zA) * smoothstep(8.0, 60.0, dA) * sea * mix(0.4, 1.0, gust); gust = mix(0.5, gust, fa); wv.xy *= mix(0.2, 1.0, smoothstep(0.03, 0.3, zA)); sh = mix(0.5, sh, smoothstep(0.03, 0.3, zA));
    wv.xy += vec2(0.86, 0.5) * (cos(sp1) * 0.17 + cos(sp2) * 0.13) * swf; wv.xy *= mix(0.72, 1.1, gust);
    vec3 N = normalize(vec3(wv.xy * 0.58 * calm, 1.0));
    float dep = 1.0 - exp(-max(0.0, dA + (n2.r - 0.5) * 14.0 * smoothstep(3.0, 20.0, dA) * fa) / uDeep); dep = clamp(dep + mix((textureLod(uNo, f / 2900.0 + 0.13, 0.0).r - 0.5) * 0.3, (n3.r - 0.5) * 0.22, fa) * dep, 0.0, 1.0);
    vec3 bed = texture(uGr, (px + N.xy * min(14.0, 3.0 * zA)) * uGm.xy + uGm.zw).rgb; bed *= bed;
    vec3 shal = vec3(0.050, 0.33, 0.335), mid = vec3(0.014, 0.135, 0.205), deep = vec3(0.007, 0.048, 0.108);
    vec3 body = dep < 0.5 ? mix(shal, mid, dep * 2.0) : mix(mid, deep, dep * 2.0 - 1.0);
    vec3 wa = mix(bed * vec3(0.42, 0.84, 0.82), body, clamp(0.34 + dep * 2.1, 0.0, 1.0));
    float rf = 0.0;
    if (sea < 1.0) {   // (a mouth, a harbour's basin: the sea's water)
      float mouth = smoothstep(2.4, 0.3, cs.x) * (1.0 - sea);
      // rivers: they run along their bed, darker green in the middle, light at the banks
      float an = mf.b / 0.98 * 6.2832; vec2 fl = vec2(cos(an), sin(an)), P = A / 9.0; float t1 = fract(uT * 0.32), t2 = fract(uT * 0.32 + 0.5), mid_ = smoothstep(0.56, 0.95, mk.r), near = smoothstep(0.7, 3.0, zA);
      vec4 a = texture(uWv, P - fl * t1 * 0.55), b = texture(uWv, P - fl * t2 * 0.55 + 0.43), q = mix(a, b, abs(t1 * 2.0 - 1.0)); vec2 rn = (q.rg - 0.5) * 0.9 * near; if (sea < 0.5) N = normalize(vec3(rn + wv.xy * 0.12, 1.0));
      vec3 riv = mix(bed * vec3(0.42, 0.72, 0.60) + vec3(0.006, 0.05, 0.05), vec3(0.012, 0.088, 0.098), clamp(mid_ * 0.95 + 0.06, 0.0, 1.0)); wa = mix(riv, wa, max(sea, mouth * 0.85));
      rf = (1.0 - sea) * near * (smoothstep(0.45, 0.95, q.b) * smoothstep(0.45, 0.0, mid_) * 0.13 + smoothstep(0.55, 1.0, q.b) * 0.10);
    }
    float li = dot(N, L) / L.z; wa *= 1.0 + (li - 1.0) * 1.35; wa += vec3(0.07, 0.13, 0.17) * (1.0 - N.z) * 1.9 + vec3(0.02, 0.055, 0.06) * smoothstep(0.5, 0.9, sh) * calm * 0.7;
    float sp = pow(max(0.0, dot(N, HV)), 90.0), gt = texture(uWv, A / 11.0 + vec2(uT * 0.05, -uT * 0.037)).b * texture(uWv, A.yx / 17.0 - vec2(uT * 0.041, uT * 0.03)).b; wa += vec3(1.0, 0.94, 0.82) * (sp * 0.10 + smoothstep(0.25, 0.8, sp) * smoothstep(0.42, 0.62, gt) * 0.55 * smoothstep(1.0, 3.0, zA)) * calm * smoothstep(0.12, 0.8, zA);
    // foam: lines that roll in, and a seam at the shore
    float zf = smoothstep(0.25, 1.1, zA); vec2 wq = (n1.ba - 0.5) * 5.0;
    float wn = texture(uWv, (A + wq) / 31.0 + vec2(uT * 0.011, -uT * 0.008)).b, wn2 = texture(uWv, (A.yx - wq) / 11.0 - vec2(uT * 0.014, uT * 0.01)).b, lace = smoothstep(0.52, 0.74, wn * 0.45 + wn2 * 0.55);
    float run = 0.9 + 0.75 * sin(uT * 0.7 + n2.g * 22.0 + n1.g * 5.0), seam = smoothstep(run + 0.9, run * 0.35, dA + (wn2 - 0.5) * 1.6);   // the wash runs up and back
    float ph = (dA + (n1.g - 0.5) * 3.0 + (wn2 - 0.5) * 1.2) / 4.6 + uT * 0.13, fr = fract(ph), cr = smoothstep(0.80, 0.92, fr) * smoothstep(1.0, 0.94, fr) * smoothstep(10.5, 3.0, dA) * smoothstep(1.2, 2.6, dA) * smoothstep(0.44, 0.62, n1.a * 0.55 + wn * 0.45);   // (thin torn lines along the shore)
    float foam = sea * zf * clamp(seam * (0.30 + 0.62 * lace) + cr * (0.10 + 0.62 * lace), 0.0, 1.0) + sea * (1.0 - zf) * smoothstep(2.4, 0.0, dA) * 0.3;
    // out at sea: a few crests break, spread into lace and fade
    if (zA > 0.9 && sea > 0.5) { float far_ = smoothstep(35.0, 90.0, dA) * smoothstep(0.9, 2.2, zA), cy = texture(uNo, (A + vec2(0.86, 0.5) * uT * 2.4) / 190.0 + floor(uT / 7.0) * 0.0).a, cy2 = texture(uNo, (A - vec2(0.2, 0.9) * uT * 1.1) / 83.0).g, bk = smoothstep(0.80, 1.06, cy * 0.62 + cy2 * 0.38 + (sin(sp1) * 0.10 + 0.05) * gust); foam += far_ * bk * smoothstep(0.42, 0.72, wn * 0.4 + wn2 * 0.6) * 0.62; }
    foam = max(foam * (1.0 - 0.85 * bR), rf);
    wa = mix(wa, vec3(0.74, 0.84, 0.86), clamp(foam, 0.0, 0.86));
    if (out_ > 0.0) {   // the land of the far north runs on as pack ice that breaks up, not cut with a ruler
      vec4 i1 = textureLod(uNo, f / 530.0 + 0.2, 2.0), i3 = textureLod(uNo, f / 190.0 + 0.6, 2.0), i2 = mix(vec4(0.5), texture(uNo, f / 37.0), smoothstep(0.4, 2.0, uZ));
      vec2 fe = clamp(f + vec2((i3.g - 0.5) * 2.2 * min(out_, 30.0), 0.0), vec2(0.5), uWH - 0.5); float lv = clamp(log2(1.0 + out_), 1.0, 6.0), cold = smoothstep(-2.0, -6.0, textureLod(uT2, fe / uQ / uWh, 0.0).g * 80.0 - 40.0), la = clamp((textureLod(uC, fe / uWH, lv).r - 0.5) * 1.6 + 0.5, 0.0, 1.0);
      if (cold > 0.0) { float e = out_ + (1.0 - la) * 75.0 + ((i1.r - 0.5) * 60.0 + (i3.r - 0.5) * 50.0) * smoothstep(0.0, 25.0, out_) + (i2.g - 0.5) * 16.0, ice = smoothstep(46.0, 30.0, e) * cold * mix(1.0, smoothstep(0.34, 0.42, i2.r + 0.5 * smoothstep(20.0, 0.0, e)), 0.9); wa = mix(wa, vec3(0.53, 0.60, 0.70) * (0.62 + 0.42 * i3.b + 0.36 * i2.b), ice); }
    }
    c = mix(c, sqrt(max(wa, 0.0)), water);
  }
  // clouds: only their shadows, slowly
  float cl = texture(uNo, f / 210.0 + vec2(uT * 0.0011, uT * 0.0006)).b * 0.62 + texture(uNo, f / 71.0 + vec2(uT * 0.0019, uT * 0.0008)).r * 0.38; c *= 1.0 - 0.15 * smoothstep(0.56, 0.74, cl) * smoothstep(0.6, 2.5, uZ);
  // the realms
  vec2 st = f / uS - uG0; ivec2 q = ivec2(floor(st)); uint id = 0u; float line = 0.0; bool own = false;
  if (q.x >= 0 && q.y >= 0 && q.x < uGN.x && q.y < uGN.y) id = texelFetch(uR, q, 0).r;
  float dry = 1.0 - water * smoothstep(0.35, -0.15, (texture(uC, f / uWH).r - 0.5) * 5.0); id &= 32767u;
  // near a border: who weighs most round here. The line runs through the steps of the fields as a curve, never further than half a step off
  float w = texture(uWay, st / vec2(textureSize(uWay, 0))).r * ${RM + 3}.0 - 0.5, ds = 99.0;
  if (id > 0u && w < 3.2) {
    vec2 l = fract(st); uint I[4]; float S[4]; vec2 D[4]; float tot = 0.0; vec2 tD = vec2(0.0); for (int k = 0; k < 4; k++) { I[k] = 0u; S[k] = 0.0; D[k] = vec2(0.0); }
    for (int j = -3; j <= 3; j++) for (int i = -3; i <= 3; i++) {
      vec2 e = vec2(float(i), float(j)) + 0.5 - l; float u = 1.0 - dot(e, e) / 9.5; if (u <= 0.0) continue; uint v = texelFetch(uR, clamp(q + ivec2(i, j), ivec2(0), uGN - 1), 0).r; if (v == 0u || (v & 32768u) != 0u) continue;
      float g_ = u * u * u; vec2 dg = u * u * e; tot += g_; tD += dg; for (int k = 0; k < 4; k++) { if (I[k] == 0u) I[k] = v; if (I[k] == v) { S[k] += g_; D[k] += dg; break; } }
    }
    int b = 0; for (int k = 1; k < 4; k++) if (S[k] > S[b]) b = k; float o2 = 0.0; int b2 = -1; for (int k = 0; k < 4; k++) if (k != b && S[k] > o2) { o2 = S[k]; b2 = k; }
    if (b2 >= 0) { id = I[b]; vec2 dd = (D[b] - D[b2]) * 6.0 / 9.5; ds = (S[b] - o2) / max(length(dd), 0.12 * tot); }
  }
  if (id > 1u) {
    own = int(id) - 1 == uMe; int pi = int(id) - 1; vec3 p = texelFetch(uPal, ivec2(pi & 1023, pi >> 10), 0).rgb; float lu = dot(p, vec3(0.3, 0.55, 0.15)); vec3 pv = clamp(lu + (p - lu) * (own ? 1.75 : 1.5), 0.0, 1.0); pv = mix(pv, pv / max(0.2, max(pv.r, max(pv.g, pv.b))), own ? 0.25 : 0.5) * (own ? 0.96 : 1.0);
    float d = max(w, 1.0); d = mix(min(ds, 2.6), d, smoothstep(1.4, 3.0, w));
    float dp = d * uS * uZ / uDpr, big = smoothstep(1.0, 12.0, zA / uDpr), W = (own ? 2.1 : 1.7) + big * 0.9, edge = 0.9 + big * 0.4, glow = (own ? 9.0 : 8.0) + big * 7.0, y = dot(c, vec3(0.3, 0.55, 0.15));
    // the tint lets light and grain of the land through
    vec3 tn = mix(pv, p, 0.5) * (0.30 + 1.15 * y); float over = smoothstep(0.0, 0.5, dry) * (1.0 - bas * water); dry *= 1.0 - water * mix(0.8, 1.0, bas); float ti = max(uTint, uFill) * dry; c = mix(c, tn, ti);
    float in_ = max(0.0, dp - edge - W), has = step(d, ${RM - 1}.0), gl = (exp(-in_ / glow * 3.4) * 0.72 + exp(-in_ / glow * 1.15) * 0.26) * has; c = mix(c, pv * (0.40 + 0.95 * y), gl * (own ? 0.6 : 0.52) * dry);
    float ln = smoothstep(edge + W + 0.7, edge + W - 0.5, dp), dk = smoothstep(edge + 0.6, edge - 0.6, dp), core = smoothstep(W * 0.5 + 0.5, 0.0, abs(dp - edge - W * 0.5)); vec3 lc = mix(mix(pv, p, 0.35), vec3(1.0), (own ? 0.16 : 0.05) * core);
    line = ln * over; c = mix(c, lc, line * 0.96); c = mix(c, vec3(0.04, 0.045, 0.05), dk * 0.85 * over);
  }
  if (uHas > 0.5) {
    float s = 1.0 - smoothstep(0.08, 0.92, spl(uFog, f / 16.0, uFogN).r);
    if (s > 0.0) { float y = dot(c, vec3(0.3, 0.55, 0.15)), m = texture(uNo, f / 57.0 + vec2(uT * 0.0016, -uT * 0.0009)).b * 0.6 + texture(uNo, f / 23.0 - vec2(uT * 0.0013, 0.0)).a * 0.4; vec3 k = mix(vec3(y), c, 0.62) * vec3(0.60, 0.65, 0.73) + vec3(0.02, 0.026, 0.038) + (m - 0.5) * 0.05; c = mix(c, k, s * 0.92); }
  }
  c = c * c * (3.0 - 2.0 * c) * 0.32 + c * 0.68;   // a little more contrast
  o = vec4(c + (h1(px) - 0.5) / 255.0, 1.0);
}`;

  // ---------------------------------------------------------------- the graphics card
  let gl = null, cv = null, P = null, X = {}, IMGS = null, MAP = null, GAME = null, JOB = null, FR = null;
  const dirt = { ground: true, realm: true, out: true, own: true };
  function dirtyAll() { dirt.ground = dirt.realm = dirt.out = true; }
  function prog(vs, fs) { const p = G.Front.prog(gl, vs, fs); return p; }
  function tex(ifmt, w, h, fmt, type, data, o) {
    const t = gl.createTexture(), T = (o && o.arr) || gl.TEXTURE_2D; gl.bindTexture(T, t); G.Front.plain(gl); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const f = o && o.lin ? gl.LINEAR : gl.NEAREST, wr = o && o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    if (o && o.mip) gl.texStorage2D(T, 1 + Math.floor(Math.log2(Math.max(w, h))), ifmt, w, h); else gl.texImage2D(T, 0, ifmt, w, h, 0, fmt, type, data || null);
    if (o && o.mip) { gl.texSubImage2D(T, 0, 0, 0, w, h, fmt, type, data); gl.generateMipmap(T); }
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, o && o.mip ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(T, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(T, gl.TEXTURE_WRAP_T, wr);
    return t;
  }
  function target(name, ifmt, w, h, fmt, type, lin) {   // a texture to draw into, at least w × h
    const e = X[name]; if (e && e.w >= w && e.h >= h && !(e.w > w * 2 + 512)) return e;
    if (e) { gl.deleteTexture(e.t); gl.deleteFramebuffer(e.f); }
    const n = { w: w, h: h, t: tex(ifmt, w, h, fmt, type, null, { lin: lin }), f: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, n.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, n.t, 0);
    X[name] = n; return n;
  }
  function bind(p, list) { let i = 0; for (const [name, t, T] of list) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(T || gl.TEXTURE_2D, t); if (p.u[name]) gl.uniform1i(p.u[name], i); i++; } return i; }
  // the noise (four soft ones, seamless) and the waves (slope and crest), worked out here
  function noises() {
    const n = 256, d = new Uint8Array(n * n * 4), r = new G.RNG(4711), rnd = function () { return r.next(); };
    for (let c = 0; c < 4; c++) {
      const a = new Float32Array(n * n); let am = 1;
      for (let o = 4; o <= 128; o *= 2, am *= 0.56) {
        const g = new Float32Array(o * o); for (let i = 0; i < g.length; i++) g[i] = rnd();
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x * o / n, fy = y * o / n, ix = fx | 0, iy = fy | 0; let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const x1 = (ix + 1) % o, y1 = (iy + 1) % o; a[y * n + x] += am * ((g[iy * o + ix] * (1 - u) + g[iy * o + x1] * u) * (1 - v) + (g[y1 * o + ix] * (1 - u) + g[y1 * o + x1] * u) * v); }
      }
      let m = 0, s = 0; for (const v of a) m += v; m /= a.length; for (const v of a) s += (v - m) * (v - m); s = Math.sqrt(s / a.length);
      for (let i = 0; i < a.length; i++) d[i * 4 + c] = Math.max(0, Math.min(255, 127.5 + 62 * (a[i] - m) / s));   // (all four alike: middle 0.5, spread 0.24)
    }
    const w = new Uint8Array(n * n * 4), h = new Float32Array(n * n), W = []; for (let i = 0; i < 46; i++) { const k = 2 + 15 * rnd() * rnd(), an = -0.7 + (rnd() - 0.5) * 2.7; const kx = Math.round(k * Math.cos(an)), ky = Math.round(k * Math.sin(an)); if (kx || ky) W.push([kx, ky, rnd() * 6.283, 1 / Math.pow(Math.hypot(kx, ky), 1.15)]); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const q of W) v += q[3] * (1 - Math.abs(Math.sin((q[0] * x + q[1] * y) * Math.PI / n + q[2])) * 1.57); h[y * n + x] = v; }
    let lo = 1e9, hi = -1e9; for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; }
    let sl = 0; const sx = new Float32Array(n * n), sy = new Float32Array(n * n); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { sx[i] = h[y * n + (x + n - 1) % n] - h[y * n + (x + 1) % n]; sy[i] = h[((y + n - 1) % n) * n + x] - h[((y + 1) % n) * n + x]; sl += sx[i] * sx[i] + sy[i] * sy[i]; }
    sl = 1 / Math.sqrt(sl / n / n / 2);
    for (let i = 0; i < n * n; i++) { w[i * 4] = Math.max(0, Math.min(255, 127.5 + 48 * sx[i] * sl)); w[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + 48 * sy[i] * sl)); w[i * 4 + 2] = 255 * (h[i] - lo) / (hi - lo); w[i * 4 + 3] = 255; }
    X.no = tex(gl.RGBA8, n, n, gl.RGBA, gl.UNSIGNED_BYTE, d, { lin: 1, mip: 1, rep: 1 }); X.wv = tex(gl.RGBA8, n, n, gl.RGBA, gl.UNSIGNED_BYTE, w, { lin: 1, mip: 1, rep: 1 });
  }
  // the materials from the pack: two arrays of textures, colour with height, slope with height (layer 8: the ranges)
  function materials() {
    const n = LEVELS[LV].tex, D = IMGS, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), px = function (im) { x.drawImage(im, 0, 0, n, n); return x.getImageData(0, 0, n, n).data; };
    const mk = function () { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1 + Math.log2(n), gl.RGBA8, n, n, 9); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); return t; };
    if (X.mat) { gl.deleteTexture(X.mat); gl.deleteTexture(X.nor); }
    gl.activeTexture(gl.TEXTURE0); G.Front.plain(gl); X.mat = mk(); X.nor = mk(); X.tn = n;
    const nor = new Uint8Array(n * n * 4), put = function (t, l, d) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, l, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); };
    for (let l = 0; l < 8; l++) {
      const h = px(D.mat[l][1]), H = new Uint8Array(n * n); for (let i = 0; i < n * n; i++) H[i] = h[i * 4];
      const a = px(D.mat[l][0]), s = 3 * n / 1024; for (let i = 0; i < n * n; i++) a[i * 4 + 3] = H[i];
      for (let y = 0, i = 0; y < n; y++) { const u = ((y + n - 1) % n) * n, v = ((y + 1) % n) * n, r = y * n; for (let q = 0; q < n; q++, i++) { let gx = (H[r + (q + n - 1) % n] - H[r + (q + 1) % n]) / 255 * s, gy = (H[u + q] - H[v + q]) / 255 * s; const f = 1 / Math.sqrt(1 + gx * gx + gy * gy); gx *= f; gy *= f; nor[i * 4] = 127.5 + 127 * gx; nor[i * 4 + 1] = 127.5 + 127 * gy; nor[i * 4 + 2] = H[i]; nor[i * 4 + 3] = 255; } }
      put(X.mat, l, new Uint8Array(a.buffer)); put(X.nor, l, nor);
    }
    const a = px(D.berg[0]), q = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) q[i * 4] = a[i * 4]; const b = px(D.berg[1]); for (let i = 0; i < n * n; i++) q[i * 4 + 1] = b[i * 4]; const h = px(D.berg[2]); for (let i = 0; i < n * n; i++) q[i * 4 + 2] = h[i * 4]; put(X.nor, 8, q);
    for (const t of [X.mat, X.nor]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
    if (!X.at) {
      const w = D.baum.width; X.at = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, X.at); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      // (transparent points take the colour of their neighbours, or the smaller sizes get dark rims)
      const e = document.createElement('canvas'); e.width = e.height = w; const y = e.getContext('2d', { willReadFrequently: true }); y.drawImage(D.baum, 0, 0); const d = y.getImageData(0, 0, w, w), s = document.createElement('canvas'); s.width = s.height = w / 8; const z = s.getContext('2d', { willReadFrequently: true }); z.drawImage(e, 0, 0, w / 8, w / 8); const m = z.getImageData(0, 0, w / 8, w / 8).data;
      for (let i = 0; i < w * w; i++) if (d.data[i * 4 + 3] < 24) { const j = ((((i / w) | 0) >> 3) * (w >> 3) + ((i % w) >> 3)) * 4, ok = m[j + 3] > 8; d.data[i * 4] = ok ? m[j] : 52; d.data[i * 4 + 1] = ok ? m[j + 1] : 66; d.data[i * 4 + 2] = ok ? m[j + 2] : 34; }
      gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA8, w, w); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, w, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.data.buffer)); gl.generateMipmap(gl.TEXTURE_2D);   // (five sizes: the cells of the sheet stay apart)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
  }
  function init(under) {
    if (gl || B.bad) return !!gl;
    try {
      if (/[?&](boden|pixgl|gl)=0/.test(LOC)) throw new Error('ausgeschaltet');
      cv = document.createElement('canvas'); cv.id = 'cvBoden'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
      gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
      if (!gl) throw new Error('kein WebGL 2');
      const inf = gl.getExtension('WEBGL_debug_renderer_info'); SOFT = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(inf ? String(gl.getParameter(inf.UNMASKED_RENDERER_WEBGL)) : ''); B.soft = SOFT;
      const m = /[?&]guete=(\w+)/.exec(LOC); let v = m && m[1]; if (!v) try { v = localStorage.getItem('steam.guete'); } catch (e) { /* no storage */ }
      v = NAMES[v] || v; if (LEVELS[v]) { LV = v; AUTO = false; } else if (SOFT) LV = 'medium';
      P = { ground: prog(VS, FS_GROUND), strip: prog(VS_STRIP, FS_STRIP), yard: prog(VS_YARD.replace('out float r;', 'out float r; flat out vec2 vX;'), FS_YARD), tree: prog(VS_TREE, FS_TREE), road: prog(VS_ROAD, FS_ROAD), steg: prog(VS_STEG, FS_STEG), gart: prog(VS_GART, FS_GART), beet: prog(VS_BEET, FS_BEET), r0: prog(VS, FS_REALM(false)), r1: prog(VS, FS_REALM(true)), wx: prog(VS, FS_WAYX), wy: prog(VS, FS_WAYY), out: prog(VS, FS_OUT) };
      X.vao = gl.createVertexArray(); X.yb = gl.createBuffer(); X.yv = gl.createVertexArray(); gl.bindVertexArray(X.yv); gl.bindBuffer(gl.ARRAY_BUFFER, X.yb);
      for (const [i, n, o] of [[0, 4, 0], [1, 2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, o); gl.vertexAttribDivisor(i, 1); }
      gl.bindVertexArray(null); noises(); materials();
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); B.bad = true; B.on = false; cv.hidden = true; });   // (then the landscape of the pixel page, as without the pack)
      under.parentNode.insertBefore(cv, document.getElementById('cvPix') || under);
    } catch (e) { console.warn('Steam: Boden wie im Browser:', e.message); B.bad = true; gl = null; if (cv && cv.parentNode) cv.remove(); return false; }
    return true;
  }
  // the pictures of the pack, decoded as soon as the page is there
  const PACK = globalThis.STEAM_BODEN;
  if (!PACK) B.bad = true;
  else {
    const list = [], one = function (u) { const im = new Image(); im.src = u; list.push(im.decode()); return im; }, D = { mat: PACK.mat.map(function (m) { return [one(m[0]), one(m[1])]; }), berg: PACK.berg.map(one), baum: one(PACK.baum) };
    Promise.all(list).then(function () { IMGS = D; globalThis.STEAM_BODEN = null; }, function (e) { console.warn('Steam: Boden-Bilder', e.message); B.bad = true; });
  }

  // ---------------------------------------------------------------- a map
  function load(m) {
    const o = { lin: 1 }; if (MAP) { for (const k of ['c', 't1', 't2', 't3', 'ow']) if (MAP[k]) gl.deleteTexture(MAP[k]); gl.deleteBuffer(MAP.vb); gl.deleteBuffer(MAP.ib); gl.deleteVertexArray(MAP.va); }
    const M = MAP = { W: m.W, H: m.H, q: m.q, w: m.w, h: m.h, map: JOB.map, V: m.V, n: m.I.length, great: m.greatI, ow: null }, mip = { lin: 1, mip: 1 };
    M.c = tex(gl.RG8, m.W, m.H, gl.RG, gl.UNSIGNED_BYTE, m.c, mip); M.t1 = tex(gl.RGBA8, m.w, m.h, gl.RGBA, gl.UNSIGNED_BYTE, m.t1, mip); M.t2 = tex(gl.RGBA8, m.w, m.h, gl.RGBA, gl.UNSIGNED_BYTE, m.t2, mip); M.t3 = tex(gl.RGBA8, m.w, m.h, gl.RGBA, gl.UNSIGNED_BYTE, m.t3, mip); void o;
    M.va = gl.createVertexArray(); gl.bindVertexArray(M.va); M.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, M.vb); gl.bufferData(gl.ARRAY_BUFFER, m.V, gl.STATIC_DRAW); M.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.STATIC_DRAW);
    for (const [i, n, at] of [[0, 2, 0], [1, 2, 8], [2, 1, 16], [3, 1, 20], [4, 1, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, at); }
    gl.bindVertexArray(null); B.stats.prep = m.ms; RIV = null; dirtyAll(); FR = null; dirt.own = true;
  }
  function start(g) {
    if (JOB && JOB.map === g.map) return;
    const map = g.map, k = G.PixMap.packMsg(map), m = { W: k.W, H: k.H, pk: k.pk, hgt: k.hgt || null, hw: k.hw, hh: k.hh, rowT: k.rowT, hasFeat: k.hasFeat, K: PW.K(g), step: G.CLIMATE.step }, J = JOB = { map: map, done: null, t0: now() };
    const inline = function () { J.done = prepare(m); };
    if (m.W * m.H < 3e5 || typeof Worker === 'undefined') { inline(); return; }
    try {
      const url = URL.createObjectURL(new Blob(['const prepare = ' + prepare.toString() + ';\nonmessage = function (e) { const r = prepare(e.data); postMessage(r, [r.c.buffer, r.t1.buffer, r.t2.buffer, r.t3.buffer, r.V.buffer, r.I.buffer]); close(); };'], { type: 'text/javascript' })), w = new Worker(url);
      w.onmessage = function (e) { J.done = e.data; URL.revokeObjectURL(url); }; w.onerror = function (e) { console.warn('Steam: Boden', e.message); inline(); }; w.postMessage(m, m.hgt && m.hgt.buffer !== map.hgt.buffer ? [m.pk.buffer, m.hgt.buffer] : [m.pk.buffer]);
    } catch (e) { inline(); }
  }
  // the share of what is there for the loading screen; also starts the work
  B.warm = function (g) {
    if (B.bad || !g || !g.map) return 1;
    start(g); if (!IMGS) return 0.1; if (!JOB.done) return 0.5; const v = G.debug && G.debug.view;
    if (v && v.cv && !gl && !init(v.cv)) return 1;
    if (gl && (!MAP || MAP.map !== g.map)) { load(JOB.done); JOB.done = { used: true }; }
    return MAP && MAP.map === g.map ? 1 : 0.8;
  };

  // ---------------------------------------------------------------- the realms' grid
  const OWN = { blk: null, list: [], n: 0 };
  B.mark = function (g, d, n) {   // changed fields (PixWorld.mark, from View.flush)
    if (!MAP || g !== GAME) return;
    const t = now(); let any = false;
    if (FR) { for (let i = 0; i < n; i++) if (FR.mark(d[i], t)) any = true; } else if (MAP.ow) { any = n > 0; const W = g.W, bw = Math.ceil(W / 64), b = OWN.blk; for (let i = 0; i < n; i++) { const x = d[i] % W, y = (d[i] - x) / W, k = (y >> 6) * bw + (x >> 6); if (!b[k]) { b[k] = 1; OWN.list.push(k); } } }
    if (any) dirt.realm = true;
  };
  function owners(g) {
    const W = g.W, H = g.H;
    if (!MAP.ow) { MAP.ow = tex(gl.R16UI, W, H, gl.RED_INTEGER, gl.UNSIGNED_SHORT, g.owner instanceof Uint16Array ? g.owner : Uint16Array.from(g.owner)); OWN.blk = new Uint8Array(Math.ceil(W / 64) * Math.ceil(H / 64)); OWN.list.length = 0; return; }
    if (!OWN.list.length) return;
    gl.bindTexture(gl.TEXTURE_2D, MAP.ow); G.Front.plain(gl); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); const own = g.owner instanceof Uint16Array ? g.owner : Uint16Array.from(g.owner), bw = Math.ceil(W / 64); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W);
    for (const k of OWN.list) { const x = k % bw * 64, y = Math.floor(k / bw) * 64; OWN.blk[k] = 0; gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, Math.min(64, W - x), Math.min(64, H - y), gl.RED_INTEGER, gl.UNSIGNED_SHORT, own); }
    OWN.list.length = 0; G.Front.plain(gl);
  }
  const GRID = { x: 0, y: 0, w: 0, h: 0, s: 0 };
  function realms(g, C) {
    const s = Math.pow(2, Math.max(0, Math.ceil(Math.log2(1.5 / C.z)))), M = RM + 4, x0 = Math.floor(C.fx / s), y0 = Math.floor(C.fy / s), x1 = Math.ceil((C.fx + C.w / C.z) / s), y1 = Math.ceil((C.fy + C.h / C.z) / s), L = GRID;
    const stale = L.s !== s || x0 < L.x + M - 2 || y0 < L.y + M - 2 || x1 > L.x + L.w - M + 2 || y1 > L.y + L.h - M + 2;
    if (!stale && !dirt.realm) return false;
    dirt.realm = false;
    if (stale) { const ex = M + Math.min(24, Math.ceil((x1 - x0) * 0.12)), ey = M + Math.min(24, Math.ceil((y1 - y0) * 0.12)); L.s = s; L.x = x0 - ex; L.y = y0 - ey; L.w = x1 - x0 + 2 * ex; L.h = y1 - y0 + 2 * ey; }
    if (FR) FR.render(gl, now()); else owners(g);
    const w = L.w, h = L.h, a = target('ra', gl.R16UI, w, h, gl.RED_INTEGER, gl.UNSIGNED_SHORT), b = target('rb', gl.RG16UI, w, h, gl.RG_INTEGER, gl.UNSIGNED_SHORT), c = target('rc', gl.R8, w, h, gl.RED, gl.UNSIGNED_BYTE, true), p = FR ? P.r1 : P.r0;
    gl.disable(gl.BLEND); gl.bindVertexArray(X.vao); gl.viewport(0, 0, w, h);
    gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); const n = bind(p, FR ? [['uC', MAP.c]] : [['uC', MAP.c], ['uOw', MAP.ow]]); if (FR) { FR.bind(gl, p.u, n); gl.uniform1f(p.u.uCell, FR.C); } gl.uniform2f(p.u.uG0, L.x, L.y); gl.uniform1f(p.u.uS, s); gl.uniform2i(p.u.uWHi, MAP.W, MAP.H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(P.wx.p); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); bind(P.wx, [['uR', a.t]]); gl.uniform2i(P.wx.u.uGN, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(P.wy.p); gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); bind(P.wy, [['uX', b.t]]); gl.uniform2i(P.wy.u.uGN, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  // ---------------------------------------------------------------- yards and rails, for the mask: [x0, y0, x1, y1, half width, rim]
  const YARD = { key: '', d: new Float32Array(0), n: 0 };
  function yards(g, K) {
    let k = g.rails ? g.rails.length : 0; for (const u of g.structAt.values()) k = (Math.imul(k, 31) + u.id * 7 + (u.built ? 1 : 0) + (u.level | 0) * 131) | 0;
    if (YARD.key === k && YARD.g === g && !(ROAD.late && now() - ROAD.at > 4000)) return false;
    YARD.key = k; YARD.g = g; const o = [], bas = [], W = g.W;
    const O = G.Oben;
    for (const u of g.structAt.values()) {
      const kd = G.PixDraw.kindOf(u); if (!kd) continue; let r = 14, off = null; try { r = PW.foot(kd, u.built ? PW.lvlOf(u, kd) : 1)[2]; off = PW.placeOf(u); } catch (e) { /* a building without a yard */ }
      const x = u.x + 0.5 + (off ? off[0] / K : 0), y = u.y + 0.5 + (off ? off[1] / K : 0);
      if (kd === 'city') o.push(x, y, x, y, r * 0.74 / K, r * 0.34 / K);
      else {   // no larger than what stands there: the picture's own measures (half width, up, down), a rim of a few points
        const sz = O && O.SIZE[u.built ? kd : 'site'], q = sz && sz[u.built ? O.stage(u.level) : 0], k = 1 / (O.SP * K); let a = r, b = r, m = 0;
        if (q) { const T = typeof q === 'number' ? [q, q, q] : q; a = T[0]; b = (T[1] + T[2]) / 2; m = (T[2] - T[1]) / 2; if (kd === 'port') { b = T[1] / 2; m = -b; } if (kd === 'cloak') a = b = 30; else { a -= 8; b -= 8; } if (kd === 'port' && u.built && G.Real && G.Real.seaSide) { const d = G.Real.seaSide(g, u) || 0; if (d % 2) { const X = d === 1 ? -m : m; o.push(x + X * k, y - Math.max(0, a - b) * k, x + X * k, y + Math.max(0, a - b) * k, Math.min(a, b) * k, 3 / K); m = 1e9; } else if (d === 2) m = -m; } }
        else { a = b = r * 3; }
        if (m < 1e8) { const c = Math.min(a, b), h = Math.max(0, a - b) * k, v = Math.max(0, b - a) * k; o.push(x - h, y - v + m * k, x + h, y + v + m * k, c * k, 3.5 / K); }
      }
      if (kd === 'port' && u.built && G.Real && G.Real.seaSide && O.SIZE.port) { const T = O.SIZE.port[O.stage(u.level)], d = G.Real.seaSide(g, u) || 0, E = [[0, 1], [-1, 0], [0, -1], [1, 0]][d], q = 1 / (O.SP * K), h = (T[1] + 9) * q / 2, l = Math.max(0, (T[0] + 7) * q - h), m = -h - 1 * q; o.push(x + E[0] * m - Math.abs(E[1]) * l, y + E[1] * m - Math.abs(E[0]) * l, x + E[0] * m + Math.abs(E[1]) * l, y + E[1] * m + Math.abs(E[0]) * l, h, -1); }
      if (kd === 'port' && u.built && G.Real && G.Real.seaSide) {   // the basin before the quay is water, as deep as the harbour's picture is laid out (06o_orte.js)
        const sz = O.SIZE.port[O.stage ? O.stage(u.level) : 0]; if (!sz) continue; const D = [[0, 1], [-1, 0], [0, -1], [1, 0]][G.Real.seaSide(g, u) || 0], q = 1 / (O.SP * K), hw = (sz[0] - 4) * q, b0 = 2 * q, b1 = (function () { let t = 1; while (t < 8 && g.map.land[(u.y + D[1] * t) * W + u.x + D[0] * t]) t++; return Math.max(sz[2] - 4, Math.min(170, (t + 0.6) * K * O.SP)) * q; })(); if (b1 > b0 + 2 * hw) bas.push(x + D[0] * (b0 + hw), y + D[1] * (b0 + hw), x + D[0] * (b1 - hw), y + D[1] * (b1 - hw), hw, 0.02 * K); else { const m = (b1 - b0) / 2, E = [Math.abs(D[1]), Math.abs(D[0])], l = Math.max(0, hw - m); bas.push(x + D[0] * (b0 + m) - E[0] * l, y + D[1] * (b0 + m) - E[1] * l, x + D[0] * (b0 + m) + E[0] * l, y + D[1] * (b0 + m) + E[1] * l, m, 0.02 * K); }
      } }
    const r0 = o.length;
    for (const e of g.rails || []) {   // along the track as it is drawn (its curves, src/06s_schiene.js), not along the fields of its path
      let q = null; try { q = G.pixRailGeo && e.path ? G.pixRailGeo(e, g) : null; } catch (x) { /* not yet */ } if (!q || !q.xs || q.bare) continue;
      const X = q.xs, Y = q.ys, m = q.scale || 1; for (let i = 1; i < X.length; i++) o.push(X[i - 1] * m + 0.5, Y[i - 1] * m + 0.5, X[i] * m + 0.5, Y[i] * m + 0.5, 1.7 / K, 1.3 / K);
    }
    const r1 = o.length;
    let kt = MAP ? 1 : 0; for (const u of g.structAt.values()) { const kd = G.PixDraw.kindOf(u); if (kd) kt = (Math.imul(kt, 31) + u.id * 5 + (u.built ? kd === 'city' ? G.pixStage(u) : O && O.SIZE[kd] ? O.stage(u.level) : 0 : 77)) | 0; }   // (the roads only when towns change, and not more often than every four seconds)
    ROAD.late = false; if (ROAD.g !== g || ROAD.k !== kt) { if (ROAD.g === g && now() - ROAD.at < 4000) ROAD.late = true; else { const t0 = now(); if (MAP && MAP.map === g.map) bend(g, K); streets(g, K); ROAD.g = g; ROAD.k = kt; ROAD.at = now(); B.stats.roads = [ROAD.l.length, +(ROAD.at - t0).toFixed(1)]; } }
    for (const P of ROAD.l) for (let i = 1; i < P.length; i++) o.push(P[i - 1][0] / K, P[i - 1][1] / K, P[i][0] / K, P[i][1] / K, -1.2 / K, 4.0 / K);   // (no trees on them)
    if (MAP) { plots(g, K, o.slice(r0, r1)); for (const q of BEET.l) { const c = Math.cos(q[2]), d = Math.sin(q[2]), l = q[3] & 8 ? 3.4 : 1.2; o.push((q[0] - c * l) / K, (q[1] - d * l) / K, (q[0] + c * l) / K, (q[1] + d * l) / K, -3.0 / K, 1.6 / K); } }
    YARD.n = o.length / 6; YARD.b = bas.length / 6; for (const v of bas) o.push(v); YARD.d = new Float32Array(o); YARD.up = true; return true;
  }
  // The gardens round the towns: plots in rows along the main street, only where the whole plot is free: outside the picture (its
  // outline is read from the small preview), off roads, tracks, stations, water and other buildings. Fields: VS_BEET
  const BEET = { d: new Float32Array(0), l: [], n: 0, k: '' }, FORM = new Map();
  function outline(t) {   // the picture's cover, 64 x 64
    let f = FORM.get(t.n); if (f) return f; const e = Z.klein && Z.klein(t.n, t.b); if (!e || !e.cv) return null;
    try { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.drawImage(e.cv, 0, 0, 64, 64); const p = x.getImageData(0, 0, 64, 64).data; f = new Uint8Array(4096); for (let i = 0; i < 4096; i++) f[i] = p[i * 4 + 3] > 150 ? 1 : 0; } catch (x) { f = new Uint8Array(4096).fill(1); } FORM.set(t.n, f); return f;
  }
  function plots(g, K, rails) {
    const towns = ROAD.towns || []; let have = 0; for (const t of towns) if (outline(t)) have++; const key = ROAD.n + '/' + rails.length + '/' + have + '/' + K; if (BEET.k === key && BEET.g === g) return; BEET.k = key; BEET.g = g; if (have < towns.length) ROAD.late = true;
    const seg = new Map(), C = 40, l = [], d = [], stand = standing(g, K), W = g.W, land = g.map.land, q = 1 / G.Oben.SP; let th = 0;
    const put = function (a, b, c, e, r) { for (let y = Math.floor((Math.min(b, e) - r) / C); y <= Math.floor((Math.max(b, e) + r) / C); y++) for (let x = Math.floor((Math.min(a, c) - r) / C); x <= Math.floor((Math.max(a, c) + r) / C); x++) { const k = y * 65536 + x, v = seg.get(k); if (v) v.push([a, b, c, e, r]); else seg.set(k, [[a, b, c, e, r]]); } };
    for (let i = 0; i < rails.length; i += 6) put(rails[i] * K, rails[i + 1] * K, rails[i + 2] * K, rails[i + 3] * K, 4.5); for (const P of ROAD.l) for (let i = 1; i < P.length; i++) put(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], 2.6); for (const E of ROAD.bays || []) put(E.x, E.y, E.x, E.y, 15);
    const shut = function (x, y, t, f) {
      for (const s of seg.get(Math.floor(y / C) * 65536 + Math.floor(x / C)) || []) { const ax = s[2] - s[0], ay = s[3] - s[1], k = Math.max(0, Math.min(1, ((x - s[0]) * ax + (y - s[1]) * ay) / (ax * ax + ay * ay || 1))); if (Math.hypot(x - s[0] - ax * k, y - s[1] - ay * k) < s[4]) return true; }
      const i = Math.floor((x - t.x) / (t.b.w * q) * 64 + 32), j = Math.floor((y - t.y) / (t.b.h * q) * 64 + 32); if (i >= 0 && j >= 0 && i < 64 && j < 64 && f[j * 64 + i]) return true;
      const X = Math.floor(x / K), Y = Math.floor(y / K); return X < 0 || Y < 0 || X >= W || Y >= g.H || !land[Y * W + X] || B.river(g, x, y) === true;
    };
    for (const t of towns) {
      const f = outline(t); if (!f) continue; const R = t.b.w * q * 0.5, c = Math.cos(t.a), s = Math.sin(t.a), near = stand.filter(function (o) { return o.u !== t.u && Math.hypot(o.x - t.x, o.y - t.y) < o.r + R * 1.6; }); let sd = (t.u.id * 7919) % 100003; const rnd = function () { sd = (sd * 16807 + 11) % 2147483647; return sd / 2147483647; }; for (let i = 0; i < 4; i++) rnd();
      for (let v = -R * 1.35; v < R * 1.35; v += 7.4) for (let u = -R * 1.35 + rnd() * 5; u < R * 1.35;) {
        const wide = rnd() < 0.3 ? 1 : 0, w = wide ? 5.9 : 3.8, r1 = rnd(), r2 = rnd(), jy = (rnd() - 0.5) * 1.1, a = t.a + (rnd() - 0.5) * 0.07, U = u + w, x = t.x + c * U - s * (v + jy), y = t.y + s * U + c * (v + jy), D = Math.hypot(U, v); u += w * 2 + 1.1 + rnd() * 1.4;
        if (r1 > 0.9 || Math.sin(x * 0.083 + t.u.id) + Math.sin(y * 0.071 + t.u.id * 2.3) < -0.95 || near.some(function (o) { return Math.hypot(o.x - x, o.y - y) < o.r + w + 2; })) continue; let ok = true;
        for (let i = -2; i <= 2 && ok; i++) for (let j = -2; j <= 2; j++) { const m = i / 2 * (w + 1.5), n = j / 2 * 4.4; if (shut(x + c * m - s * n, y + s * m + c * n, t, f)) { ok = false; break; } }
        if (ok) { ok = false; for (let i = 0; i < 16 && !ok; i++) { const m = Math.cos(i * 0.3927) * (w + 11), n = Math.sin(i * 0.3927) * 14, X = Math.floor((x + c * m - s * n - t.x) / (t.b.w * q) * 64 + 32), Y = Math.floor((y + s * m + c * n - t.y) / (t.b.h * q) * 64 + 32); ok = X >= 0 && Y >= 0 && X < 64 && Y < 64 && f[Y * 64 + X] > 0; } }   // (by the town, not out in the land)
        if (!ok || l.some(function (o) { return Math.abs(o[0] - x) < 14 && Math.abs(o[1] - y) < 14 && o[4] !== t && Math.hypot(o[0] - x, o[1] - y) < 9 + w / 2; })) continue;
        const kd = wide ? (r2 < 0.5 ? 3 : r2 < 0.8 ? 0 : 4) : r2 < 0.24 ? 0 : r2 < 0.56 ? 1 : r2 < 0.82 ? 2 : 4, code = kd + 8 * wide + 0.02 + 0.96 * rnd(); l.push([x, y, a, kd + 8 * wide, t]); th++;
        for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) d.push(i, j, x, y, a, code);
      }
    }
    BEET.l = l; BEET.d = new Float32Array(d); BEET.n++; B.stats.beete = th;
  }
  // the main streets of a town (its picture's meta) go on as country roads: to another town's street, or they wind on and lose themselves
  const ROAD = { st: new Float32Array(0), d: new Float32Array(0), ix: new Uint32Array(0), l: [], g: null };
  // where the ground is white from cold alone the buildings are those of the snow too (the game's own test asks for ice on the map)
  if (G.pixCityType) { const ask = G.pixCityType, COLD = new WeakMap(); G.pixCityType = function (u) { const v = ask(u); if (v !== 0 || !B.on || !MAP || !MAP.map.tempOf) return v; let c = COLD.get(u); if (c === undefined) COLD.set(u, c = MAP.map.tempOf(u.y * MAP.W + u.x) < -6.5 ? 2 : 0); return c; }; }
  // every building: its middle (art pixels), its size to the side, up and down, r: how far out it reaches, sea: where a harbour's water lies
  function standing(g, K) {
    const O = G.Oben, l = [];
    for (const u of g.structAt.values()) {
      const kd = G.PixDraw.kindOf(u); if (!kd || !O) continue; const q = 1 / O.SP; let off = null, a = 0, up = 0, dn = 0, r = 0, sea = null; try { off = PW.placeOf(u); } catch (e) { /* on its field */ }
      if (kd === 'city') { const n = Z.nameOf('city', G.pixStage(u), { seed: (u.x * 7919 + u.y * 104729) % 9973, type: Math.max(0, G.pixCityType(u)) }), b = n && Z.paket.bilder[n]; r = a = up = dn = b ? b.w * q * 0.42 : 20; }
      else { const sz = O.SIZE[u.built ? kd : 'site'], T = sz && sz[u.built ? O.stage(u.level) : 0]; if (!T) continue; const t = typeof T === 'number' ? [T, T, T] : T; a = t[0] * q; up = t[1] * q; dn = t[2] * q; r = Math.max(a, (up + dn) / 2); if (kd === 'port' && G.Real && G.Real.seaSide) { const d = G.Real.seaSide(g, u) || 0; sea = [[0, 1], [-1, 0], [0, -1], [1, 0]][d]; if (d % 2) a = up; else dn = up; } }
      l.push({ u: u, b: u.built && (kd === 'factory' || kd === 'airfield'), city: kd === 'city', port: kd === 'port', x: (u.x + 0.5) * K + (off ? off[0] : 0), y: (u.y + 0.5) * K + (off ? off[1] : 0), a: a, up: up, dn: dn, r: r, sea: sea });
    }
    return l;
  }
  // a river that would run on under a building goes round it, along its edge: the strips of `prepare` are laid anew (from MAP.V0)
  function bend(g, K) {
    const V0 = MAP.V0 || (MAP.V0 = MAP.V), F = 7, n = V0.length / 14; if (!n) return; let V = null;
    if (!MAP.cells) { MAP.cells = new Map(); let c = 0; MAP.chain = new Int32Array(n); for (let i = 0; i < n; i++) { const o = i * 14; if (i && Math.hypot(V0[o] - V0[o - 14], V0[o + 1] - V0[o - 13]) > 0.75) c++; MAP.chain[i] = c; const k = Math.floor(V0[o + 1] / 8) * 4096 + Math.floor(V0[o] / 8), l = MAP.cells.get(k); if (l) l.push(i); else MAP.cells.set(k, [i]); } }
    const land = g.map.land, W = g.W, ch = MAP.chain;
    for (const c of standing(g, K)) {
      if (c.port) continue; const X = c.x / K, Y = c.y / K, R = (c.r * 1.08 + 3.2) / K, far = R * 1.75, seen = new Map();
      for (let j = Math.floor((Y - far) / 8); j <= Math.floor((Y + far) / 8); j++) for (let k = Math.floor((X - far) / 8); k <= Math.floor((X + far) / 8); k++) for (const i of MAP.cells.get(j * 4096 + k) || []) { const d = Math.hypot(V0[i * 14] - X, V0[i * 14 + 1] - Y); if (d > far) continue; const e = seen.get(ch[i]); if (!e) seen.set(ch[i], [i, i, d]); else { e[0] = Math.min(e[0], i); e[1] = Math.max(e[1], i); e[2] = Math.min(e[2], d); } }
      for (const [id, e] of seen) {
        if (e[2] > R * 0.97) continue; const a = e[0], b = e[1], m = b - a; if (m < 6) continue; if (!V) V = Float32Array.from(V0);
        const px = function (i) { return V[i * 14]; }, py = function (i) { return V[i * 14 + 1]; }, endA = a === 0 || ch[a - 1] !== id, endB = b === n - 1 || ch[b + 1] !== id;
        let mouth = false; for (const [q, t] of [[a, endA], [b, endB]]) if (t) { const fx = Math.floor(px(q)), fy = Math.floor(py(q)); if (!land[fy * W + fx]) mouth = true; } if (mouth) continue;
        const ta = Math.atan2(py(a) - Y, px(a) - X), tb = Math.atan2(py(b) - Y, px(b) - X), ra = Math.hypot(px(a) - X, py(a) - Y), rb = Math.hypot(px(b) - X, py(b) - Y); let D = tb - ta; while (D > Math.PI) D -= 2 * Math.PI; while (D < -Math.PI) D += 2 * Math.PI;
        const Q = []; for (let k = 0; k <= m; k++) { const t = k / m, s1 = endA ? 1 : Math.min(1, t / 0.3), s2 = endB ? 1 : Math.min(1, (1 - t) / 0.3), w1 = s1 * s1 * (3 - 2 * s1) * s2 * s2 * (3 - 2 * s2), th = ta + D * t, rr = Math.max(ra + (rb - ra) * t, 0) * (1 - w1) + R * (1 + 0.05 * Math.sin(th * 3 + X)) * w1; Q.push([X + Math.cos(th) * rr, Y + Math.sin(th) * rr]); }
        for (let k = 0; k <= m; k++) { const o = (a + k) * 14, p = Q[Math.max(0, k - 1)], q = Q[Math.min(m, k + 1)], tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty) || 1; for (const sd of [0, 1]) { const v = o + sd * F, s = sd ? 1 : -1; V[v] = Q[k][0]; V[v + 1] = Q[k][1]; V[v + 2] = -ty / l * s; V[v + 3] = tx / l * s; } }
      }
    }
    if (!V && MAP.V === V0) return; MAP.V = V || V0; RIV = null; PW.riverVer++; gl.bindBuffer(gl.ARRAY_BUFFER, MAP.vb); gl.bufferData(gl.ARRAY_BUFFER, MAP.V, gl.STATIC_DRAW);
  }
  function streets(g, K) {
    const W = g.W, H = g.H, land = g.map.land, out = [], B_ = Z.paket.bilder, ends = [], towns = [];
    const goals = [], ga = [], stand = standing(g, K); for (const c of stand) if (c.b && c.u.type !== G.UT.PORT) goals.push(c);
    for (const c of stand) if (c.u.type === G.UT.PORT && c.u.built) goals.push(c);
    for (const u of g.structAt.values()) {
      if (!u.built || G.PixDraw.kindOf(u) !== 'city') continue; const n = Z.nameOf('city', G.pixStage(u), { seed: (u.x * 7919 + u.y * 104729) % 9973, type: Math.max(0, G.pixCityType(u)) }), M = n && B_[n].meta; if (!M) continue;
      let off = null; try { off = PW.placeOf(u); } catch (e) { /* on its field */ } const X = (u.x + 0.5) * K + (off ? off[0] : 0), Y = (u.y + 0.5) * K + (off ? off[1] : 0), q = 1 / G.Oben.SP;
      { const w = M.main && M.main.way, R = B_[n].w * q * 0.5 * 0.84; let ex = w ? w[w.length - 2] - w[0] : 1, ey = w ? w[w.length - 1] - w[1] : 0.3; const l = Math.hypot(ex, ey) || 1; ex *= R / l; ey *= R / l; const Q = R * 1.75; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) ga.push(X + i * Q, Y + j * Q, X, Y, ex, ey); towns.push({ n: n, b: B_[n], x: X, y: Y, a: Math.atan2(ey, ex), u: u }); }
      if (!M.main) continue;
      for (const w of [M.main.way, M.cars && M.cars[1] && M.cars[1].way]) if (w && w.length > 7) for (const e of [0, 1]) { const i = e ? w.length - 2 : 0, j = e ? i - 4 : i + 4, dx = w[i] - w[j], dy = w[i + 1] - w[j + 1], l = Math.hypot(dx, dy) || 1; ends.push({ x: X + w[i] * q, y: Y + w[i + 1] * q, dx: dx / l, dy: dy / l, u: u, s: (u.id * 7 + ends.length * 13) % 97, to: null }); }
    }
    const wet = function (x, y) { for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) { const X = Math.floor((x + a) / K), Y = Math.floor((y + b) / K); if (X < 0 || Y < 0 || X >= W || Y >= H || !land[Y * W + X]) return true; } return false; }, stop = function (x, y) { return wet(x, y) || B.river(g, x, y) === true; };
    const curve = function (a, b, hk, bow) { const l = Math.hypot(b.x - a.x, b.y - a.y), h = l * hk, P = [], n = Math.max(6, Math.ceil(l / 5)); for (let i = 0; i <= n; i++) { const t = i / n, v = 1 - t, c0 = v * v * v, c1 = 3 * v * v * t, c2 = 3 * v * t * t, c3 = t * t * t, wob = Math.sin(t * Math.PI) * (Math.sin(t * l / 38 + a.s) * 4 + bow * l); P.push([a.x * c0 + (a.x + a.dx * h) * c1 + (b.x + b.dx * h) * c2 + b.x * c3 + a.dy * wob, a.y * c0 + (a.y + a.dy * h) * c1 + (b.y + b.dy * h) * c2 + b.y * c3 - a.dx * wob, 1]); } return P; };
    // where a way crosses rivers: [in, out] points; null: too wide for a small bridge, or the way runs along in the water
    const cross = function (P) { const l = []; let a = null; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.6); for (let k = 0; k < n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, y = p[1] + (q[1] - p[1]) * k / n, w = B.river(g, x, y) === true; if (w && !a) a = [x, y]; else if (!w && a) { if (Math.hypot(x - a[0], y - a[1]) > 19) return null; l.push([a, [x, y]]); a = null; } } } return a ? null : l; }, overs = function (P) { const l = cross(P); return !!l && l.length < 4; };
    const bays = []; PW.take(g); if (G.Schiene) for (const e of g.rails || []) { if (!e.path) continue; const o = G.Schiene.geo(e, g, performance.now()); if (!o.bare) for (const E of o.eI) bays.push(E); }
    const inBay = function (q) { return bays.some(function (E) { const x = q[0] - E.x, y = q[1] - E.y, t = x * E.ux + y * E.uy; return t > -6 && t < Math.min(14, E.T / 2) && Math.abs(x * E.uy + y * E.ux) < 8; }); };
    const inTown = function (q, u, w) { return stand.some(function (c) { return c.u !== u && c.u !== w && Math.hypot(q[0] - c.x, q[1] - c.y) < c.r * 0.92; }); };
    const way = function (a, b) {   // from one end to the other, in the first of a few curves with nothing in its way
      for (const [h, bow] of [[0.42, 0], [0.3, 0.14], [0.3, -0.14], [0.62, 0], [0.35, 0.3], [0.35, -0.3]]) { const P = curve(a, b, h, bow), m = P.length; if (P.some(function (q) { return wet(q[0], q[1]); }) || P.some(inBay) || P.some(function (q, i) { return i > 2 && i < m - 2 && inTown(q, a.u, b.u); }) || !overs(P)) continue; return P; }
      return null;
    };
    const grid = new Map(), C = 340, key = function (x, y) { return Math.floor(x / C) + Math.floor(y / C) * 4096; }; for (const e of ends) { const k = key(e.x, e.y), l = grid.get(k); if (l) l.push(e); else grid.set(k, [e]); }
    for (const a of ends) {
      if (a.to) continue; let best = null, bd = C;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const b of grid.get(key(a.x + i * C, a.y + j * C)) || []) { if (b.u === a.u || b.to) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < bd && (dx * a.dx + dy * a.dy) > 0.25 * d && (dx * b.dx + dy * b.dy) < -0.25 * d) { bd = d; best = b; } }
      const P = best && way(a, best); if (P) { a.to = best; best.to = a; out.push(P); }
    }
    // a street that met no other one leads to a works, an airfield, a harbour, or runs into a road near by
    const used = new Map();
    for (const a of ends) {
      if (a.to) continue; let best = null, bd = 320;
      for (const c of goals) { if (c.u === a.u || (used.get(c.u) | 0) > 1) continue; const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1; if (d - c.r < bd && dx * a.dx + dy * a.dy > 0.2 * d) { bd = d - c.r; best = c; } }
      if (best) {   // at the side of its yard that faces the road
        const c = best, sd = [[0, -1, c.up], [0, 1, c.dn], [-1, 0, c.a], [1, 0, c.a]].filter(function (q) { return !c.sea || q[0] * c.sea[0] + q[1] * c.sea[1] < -0.5; }).map(function (q) { const x = c.x + q[0] * q[2], y = c.y + q[1] * q[2]; return { x: x, y: y, dx: q[0], dy: q[1], u: c.u, s: a.s, w: Math.hypot(x - a.x, y - a.y) - 0.5 * ((a.x - x) * q[0] + (a.y - y) * q[1]) }; }).sort(function (p, q) { return p.w - q.w; });
        for (const b of sd.slice(0, 2)) { const P = way(a, b); if (P) { a.to = b; used.set(c.u, (used.get(c.u) | 0) + 1); out.push(P); break; } }
      }
      if (a.to) continue; let bp = null; bd = 210;
      for (const P of out) for (let i = 3; i < P.length - 3; i += 2) { const dx = P[i][0] - a.x, dy = P[i][1] - a.y, d = Math.hypot(dx, dy) || 1; if (d < bd && d > 25 && dx * a.dx + dy * a.dy > 0.4 * d) { bd = d; bp = { x: P[i][0], y: P[i][1], dx: -dx / d, dy: -dy / d, u: null, s: a.s }; } }
      if (bp) { const P = way(a, bp); if (P) { a.to = bp; out.push(P); } }
    }
    for (const a of ends) {   // alone: it winds on and grows over, over its last two thirds
      if (a.to) continue; const n = 20 + a.s % 17, P = []; let an = Math.atan2(a.dy, a.dx), x = a.x, y = a.y; for (let i = 0; i <= n; i++) { P.push([x, y, 1]); an += 0.13 * Math.sin(i * 0.55 + a.s) + 0.05 * Math.sin(i * 0.21 + a.s * 3); x += Math.cos(an) * 6; y += Math.sin(an) * 6; if (stop(x, y) || stop(x - Math.cos(an) * 2, y - Math.sin(an) * 2) || stop(x - Math.cos(an) * 4, y - Math.sin(an) * 4) || inBay([x, y]) || inTown([x, y], a.u)) break; }
      const m = P.length; if (m < 3) continue; for (let i = 0; i < m; i++) P[i][2] = Math.min(1, (m - 1 - i) / Math.max(2, (m - 1) * 0.7)); out.push(P);
    }
    const st = []; for (const P of out) for (const [a, b] of cross(P) || []) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.5) continue; const h = l / 2 + 2.6, ex = (b[0] - a[0]) / l, ey = (b[1] - a[1]) / l, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) { const u = i * (h + 4), v = j * 7; st.push(cx + ex * u - ey * v, cy + ey * u + ex * v, cx, cy, ex * h, ey * h); } }
    ROAD.st = new Float32Array(st); ROAD.ga = new Float32Array(ga); ROAD.towns = towns; ROAD.bays = bays; let nv = 0, ni = 0; for (const P of out) { P.unshift([P[0][0] - (P[1][0] - P[0][0]), P[0][1] - (P[1][1] - P[0][1]), 1]); nv += P.length * 2; ni += (P.length - 1) * 6; }
    const d = new Float32Array(nv * 6), ix = new Uint32Array(ni); let v = 0, i = 0; for (const P of out) for (let k = 0; k < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = v / 6; for (const sd of [-1, 1]) { d[v] = P[k][0] / K; d[v + 1] = P[k][1] / K; d[v + 2] = -(b[1] - a[1]) / l; d[v + 3] = (b[0] - a[0]) / l; d[v + 4] = sd; d[v + 5] = P[k][2]; v += 6; } if (k) { ix[i++] = o - 2; ix[i++] = o - 1; ix[i++] = o; ix[i++] = o; ix[i++] = o - 1; ix[i++] = o + 1; } }
    ROAD.d = d; ROAD.ix = ix; ROAD.l = out; ROAD.up = true; ROAD.n = (ROAD.n | 0) + 1; B.roads = ROAD;
  }
  function mask(C) {
    const w = Math.ceil(C.w * C.ms), h = Math.ceil(C.h * C.ms), m = target('mk', gl.RGBA8, w + 32, h + 32, gl.RGBA, gl.UNSIGNED_BYTE, true), z = C.z * C.ms, ox = C.fx - 16 / z, oy = C.fy - 16 / z;
    gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, w + 32, h + 32); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
    if (MAP.n) { const p = P.strip; gl.useProgram(p.p); gl.uniform2f(p.u.uO, ox, oy); gl.uniform2f(p.u.uSz, w + 32, h + 32); gl.uniform1f(p.u.uZ, z); gl.uniform1f(p.u.uK, C.K); gl.uniform1f(p.u.uMin, C.ms); gl.bindVertexArray(MAP.va); gl.drawElements(gl.TRIANGLES, C.z < 0.7 ? MAP.great : MAP.n, gl.UNSIGNED_INT, 0); }
    if (YARD.n && C.z / C.K > 0.2) { const p = P.yard; gl.useProgram(p.p); gl.uniform2f(p.u.uO, ox, oy); gl.uniform2f(p.u.uSz, w + 32, h + 32); gl.uniform1f(p.u.uZ, z); gl.bindVertexArray(X.yv); if (YARD.up) { gl.bindBuffer(gl.ARRAY_BUFFER, X.yb); gl.bufferData(gl.ARRAY_BUFFER, YARD.d, gl.DYNAMIC_DRAW); YARD.up = false; } gl.uniform1i(p.u.uB, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, YARD.n);
      if (YARD.b) { gl.uniform1i(p.u.uB, 1); gl.bindBuffer(gl.ARRAY_BUFFER, X.yb); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, YARD.n * 24); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, YARD.n * 24 + 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, YARD.b); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); } }
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    C.mk = [C.ms / m.w, C.ms / m.h, 16 / m.w, 16 / m.h];
  }
  function share(p, C, z) { const u = p.u; gl.uniform2f(u.uWH, MAP.W, MAP.H); gl.uniform2f(u.uWh, MAP.w, MAP.h); gl.uniform2f(u.uO, C.fx, C.fy); gl.uniform1f(u.uZ, z); gl.uniform1f(u.uK, C.K); gl.uniform1f(u.uQ, MAP.q); }
  function ground(C, scale) {
    const w = Math.ceil(C.w * scale), h = Math.ceil(C.h * scale), t = target('gr', gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, true), z = C.z * scale, zA = z / C.K, Q = LEVELS[LV], tr = Math.max(0, Math.min(1, (C.z / C.K - Q.trees) / (Q.trees * 0.7)));
    mask(C); const mk = [C.mk[0] / scale, C.mk[1] / scale, C.mk[2], C.mk[3]];
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, w, h); gl.bindVertexArray(X.vao);
    let p = P.ground; gl.useProgram(p.p); share(p, C, z); bind(p, [['uC', MAP.c], ['uT1', MAP.t1], ['uT2', MAP.t2], ['uT3', MAP.t3], ['uNo', X.no], ['uMask', X.mk.t], ['uMat', X.mat, gl.TEXTURE_2D_ARRAY], ['uNor', X.nor, gl.TEXTURE_2D_ARRAY]]);
    gl.uniform4f(p.u.uMk, mk[0], mk[1], mk[2], mk[3]); gl.uniform1f(p.u.uTree, tr); gl.uniform1i(p.u.uOct, Q.oct); gl.uniform1f(p.u.uTx, X.tn); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const rf = Math.max(0, Math.min(1, (C.z / C.K - 0.45) / 0.9));
    const quads = function (name, d, pr, q, al, ver) { const N = ver === undefined ? ROAD.n : ver; const k = name + 'V', b = name + 'B';
      if (!X[k]) { X[k] = gl.createVertexArray(); X[b] = gl.createBuffer(); gl.bindVertexArray(X[k]); gl.bindBuffer(gl.ARRAY_BUFFER, X[b]); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8); }
      gl.bindVertexArray(X[k]); if (X[name + 'N'] !== N) { X[name + 'N'] = N; gl.bindBuffer(gl.ARRAY_BUFFER, X[b]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); }
      p = pr; gl.useProgram(p.p); share(p, C, z); bind(p, q); gl.uniform2f(p.u.uSz, w, h); gl.uniform1f(p.u.uFade, rf); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, al); gl.drawArrays(gl.TRIANGLES, 0, d.length / 6); };
    if (ROAD.ga && ROAD.ga.length && rf > 0) { const u = P.gart; gl.useProgram(u.p); gl.uniform4f(u.u.uMk, mk[0], mk[1], mk[2], mk[3]); quads('gart', ROAD.ga, u, [['uNo', X.no], ['uC', MAP.c], ['uT1', MAP.t1], ['uT2', MAP.t2], ['uMask', X.mk.t]], gl.ONE); if (BEET.d.length) quads('beet', BEET.d, P.beet, [['uNo', X.no], ['uT1', MAP.t1], ['uT2', MAP.t2]], gl.ONE, BEET.n); gl.disable(gl.BLEND); }
    if (ROAD.ix.length && rf > 0) {
      if (!X.wegV) { X.wegV = gl.createVertexArray(); X.wegB = gl.createBuffer(); X.wegI = gl.createBuffer(); gl.bindVertexArray(X.wegV); gl.bindBuffer(gl.ARRAY_BUFFER, X.wegB); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, X.wegI); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8); }
      gl.bindVertexArray(X.wegV); if (ROAD.up) { gl.bindBuffer(gl.ARRAY_BUFFER, X.wegB); gl.bufferData(gl.ARRAY_BUFFER, ROAD.d, gl.STATIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ROAD.ix, gl.STATIC_DRAW); ROAD.up = false; }
      p = P.road; gl.useProgram(p.p); share(p, C, z); bind(p, [['uNo', X.no], ['uT1', MAP.t1], ['uT2', MAP.t2]]); gl.uniform2f(p.u.uSz, w, h); gl.uniform1f(p.u.uFade, rf); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.drawElements(gl.TRIANGLES, ROAD.ix.length, gl.UNSIGNED_INT, 0);
      if (ROAD.st.length) {   // (the water's part of the picture goes where the bridge stands)
        quads('steg', ROAD.st, P.steg, [['uNo', X.no]], gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.disable(gl.BLEND); gl.bindVertexArray(X.vao);
    }
    if (tr > 0) {
      p = P.tree; gl.useProgram(p.p); share(p, C, z); bind(p, [['uC', MAP.c], ['uT1', MAP.t1], ['uT2', MAP.t2], ['uT3', MAP.t3], ['uNo', X.no], ['uMask', X.mk.t], ['uAt', X.at]]); gl.uniform4f(p.u.uMk, mk[0], mk[1], mk[2], mk[3]); gl.uniform2f(p.u.uSz, w, h);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      for (const [kind, sp, f] of [[1, 3.4, Math.max(0, Math.min(1, (C.z / C.K - 2.2) / 2))], [0, 2.4, tr]]) {
        if (f <= 0) continue;
        const A0 = C.fx * C.K, B0 = C.fy * C.K, x0 = Math.floor((A0 - 9) / sp), y0 = Math.floor((B0 - 9) / sp), nx = Math.ceil((C.w / C.z * C.K + 14) / sp) + 1, ny = Math.ceil((C.h / C.z * C.K + 14) / sp) + 1;
        gl.uniform4i(p.u.uGr, x0, y0, nx, ny); gl.uniform1f(p.u.uSp, sp); gl.uniform1i(p.u.uKind, kind); gl.uniform1f(p.u.uTree, f);
        for (const sh of [1, 0]) { gl.uniform1i(p.u.uShade, sh); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nx * ny); }
        B.stats.trees = nx * ny;
      }
      gl.disable(gl.BLEND);
    }
    C.gm = [scale / t.w, scale / t.h, 0, 0]; B.stats.ground++; void zA;
  }

  // ---------------------------------------------------------------- a frame
  const L = { x: -1, y: -1, z: 0, w: 0, h: 0, at: 0, moved: 0, low: false, gm: null, mk: null, pal: null, fogN: -1, gap: 16, last: 0, n: 0 };
  // can it draw game g now (else the landscape of the pixel page stands in)?
  B.can = function (view, g) {
    if (B.bad || !g || !g.lang || !g.map) return false;
    if (B.warm(g) < 1 || !MAP) return false;
    return !B.bad;
  };
  B.off = function () { if (cv && !cv.hidden) cv.hidden = true; B.on = false; };
  B.draw = function (view, z, ox, oy, t) {
    const g = view.game; if (!B.can(view, g)) { B.off(); return false; }
    if (GAME !== g) { GAME = g; if (FR) FR.free(); FR = null; dirt.realm = dirt.out = dirt.ground = true; if (MAP.ow) { gl.deleteTexture(MAP.ow); MAP.ow = null; } L.fogN = -1; L.pal = null; }
    if (g.zell && !FR && G.Front) { FR = new G.Front(g); dirt.realm = true; }
    level(); if (X.tn !== LEVELS[LV].tex) { materials(); dirt.ground = true; }
    const dpr = view.dpr, w = view.cv.width, h = view.cv.height, K = PW.K(g), C = { w: w, h: h, z: z * dpr, K: K, fx: -ox / z, fy: -oy / z, ms: LV === 'low' ? 0.5 : z * dpr / K > 6 ? 0.5 : 1 };
    if (cv.hidden) { cv.hidden = false; dirt.out = true; } if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; dirtyAll(); }
    B.on = true; B.stats.frames++;
    const cam = C.fx !== L.x || C.fy !== L.y || C.z !== L.z, dt = t - L.last; L.last = t; if (cam) L.moved = t;
    pace(dt, cam);
    if (FR) { if (FR.anim.length || FR.late.length) { if (!SOFT || t - L.at > 60) { if (FR.step(t)) dirt.realm = true; } } }
    if (yards(g, K)) dirt.ground = true;
    // without a graphics card the ground is coarse while the camera moves and sharp when it rests
    const low = SOFT && !/[?&]guete=/.test(LOC) && t - L.moved < 160, scale = LEVELS[LV].scale * (low ? 0.4 : 1);
    if (cam || dirt.ground || (L.low && !low)) { ground(C, scale); L.gm = C.gm; L.mk = C.mk; L.low = low; L.x = C.fx; L.y = C.fy; L.z = C.z; dirt.ground = false; dirt.out = true; }
    if (realms(g, C)) dirt.out = true;
    const pal = PW.palOf(g); if (L.pal !== pal || !X.pal) { const r = Math.max(1, Math.ceil(pal.length / 1024)), d = new Uint32Array(r * 1024); d.set(pal); if (X.pal) gl.deleteTexture(X.pal); gl.activeTexture(gl.TEXTURE0); X.pal = tex(gl.RGBA8, 1024, r, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer)); L.pal = pal; dirt.out = true; }
    const FG = view.fogGrid && !(g.opts && g.opts.fog === false) ? view.fogGrid : null, CS = G.POST.cell;
    if (FG && (L.fogN !== view.fogScanN || !X.fog)) { if (X.fog) gl.deleteTexture(X.fog); gl.activeTexture(gl.TEXTURE0); X.fog = tex(gl.R8, view.fogCW, FG.length / view.fogCW, gl.RED, gl.UNSIGNED_BYTE, FG, { lin: 1 }); L.fogN = view.fogScanN; dirt.out = true; }
    if (L.fill !== !!S.fill || L.has !== !!FG) { L.fill = !!S.fill; L.has = !!FG; dirt.out = true; }
    if (!dirt.out && (SOFT ? !B.film : t - L.at < 1000 / LEVELS[LV].anim - 2)) return true;
    dirt.out = false; L.at = t;
    const p = P.out, zA = C.z / K / dpr, far = Math.max(0, Math.min(1, Math.log2(zA / 0.1) / Math.log2(1.3 / 0.1))), fs = far * far * (3 - 2 * far), a = X.ra, GR = GRID;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.bindVertexArray(X.vao); gl.disable(gl.BLEND); gl.useProgram(p.p); share(p, C, C.z);
    bind(p, [['uC', MAP.c], ['uT2', MAP.t2], ['uNo', X.no], ['uGr', X.gr.t], ['uMask', X.mk.t], ['uWay', X.rc.t], ['uFog', X.fog || X.no], ['uPal', X.pal], ['uWv', X.wv], ['uR', a.t]]);
    gl.uniform4f(p.u.uMk, L.mk[0], L.mk[1], L.mk[2], L.mk[3]); gl.uniform4f(p.u.uGm, L.gm[0], L.gm[1], 0, 0); gl.uniform2f(p.u.uG0, GR.x, GR.y); gl.uniform2f(p.u.uRes, w, h); gl.uniform2i(p.u.uGN, GR.w, GR.h); gl.uniform1f(p.u.uS, GR.s); gl.uniform1f(p.u.uT, B.zeit === undefined ? (t / 1000) % 3600 : B.zeit);
    gl.uniform1f(p.u.uHas, FG ? 1 : 0); if (FG) gl.uniform2f(p.u.uFogN, view.fogCW, FG.length / view.fogCW); gl.uniform1f(p.u.uTint, 0.56 + (0.05 - 0.56) * fs); gl.uniform1f(p.u.uFill, S.fill ? 0.1 : 0); gl.uniform1f(p.u.uDpr, dpr); gl.uniform1f(p.u.uDeep, 52 * Math.max(0.55, Math.min(1, K / 15))); gl.uniform1i(p.u.uMe, g.human ? g.human.id : -1); gl.uniform1i(p.u.uRip, LEVELS[LV].ripple); if (p.u.uHyp) gl.uniform1f(p.u.uHyp, CS);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
  // the level by itself: frames further apart than 1/45 s for two seconds while something moves: one level down
  function pace(dt, busy) {
    if (!AUTO || SOFT || dt <= 0 || dt > 400 || !busy) return;
    L.gap += (dt - L.gap) * 0.06; if (++L.n < 110) return;
    if (L.gap > 23) { LV = LV === 'high' ? 'medium' : 'low'; L.gap = 16; L.n = 0; dirtyAll(); }
  }
  // is the art pixel (ax, ay) river, as it is drawn here (bridges of roads and rails, PixWorld.riverPx)?
  let RIV = null;
  B.river = function (g, ax, ay) {
    if (!MAP || MAP.map !== g.map) return null;
    const K = PW.K(g), V = MAP.V, x = ax / K, y = ay / K;
    if (!RIV) { RIV = new Map(); for (let i = 0; i < V.length; i += 14) { const k = Math.floor(V[i + 1]) * MAP.W + Math.floor(V[i]), l = RIV.get(k); if (l) l.push(i); else RIV.set(k, [i]); } }
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const l = RIV.get((Math.floor(y) + j) * MAP.W + Math.floor(x) + k); if (l) for (const i of l) { const n = i + 14 < V.length ? i + 14 : i, dx = V[n] - V[i], dy = V[n + 1] - V[i + 1], q = dx * dx + dy * dy, u = q > 0 && q < 1 ? Math.max(0, Math.min(1, ((x - V[i]) * dx + (y - V[i + 1]) * dy) / q)) : 0; if (Math.hypot(x - V[i] - dx * u, y - V[i + 1] - dy * u) * K < V[i + 4]) return true; } }
    return false;
  };
  // what lies at the field (x, y): water?, river?, how deep 0..1 (for ships, wakes, splashes); cheap, no picture needed
  B.info = function (x, y) {
    const g = GAME; if (!g || !g.map) return null; const L = g.map.land, W = g.W, H = g.H, fx = Math.floor(x), fy = Math.floor(y), dry = function (a, b) { return a >= 0 && b >= 0 && a < W && b < H && !!L[b * W + a]; };
    if (dry(fx, fy)) { const K = PW.K(g), r = MAP && MAP.map === g.map ? B.river(g, x * K, y * K) : false; return { water: !!r, river: !!r, depth: r ? 0.25 : 0 }; }
    let d = 9; for (let r = 1; r < d; r++) for (let k = -r; k <= r; k++) if (dry(fx + k, fy - r) || dry(fx + k, fy + r) || dry(fx - r, fy + k) || dry(fx + r, fy + k)) { d = r; break; }
    return { water: true, river: false, depth: 1 - Math.exp(-(d - 0.5) * PW.K(g) / 52) };
  };
  B.redraw = dirtyAll;
})();
