// Steam version only: railways, trains, bridges, stations, trenches, and the signs, names and attack arrows of the map.
// The pictures come from tools/steam/bahn.py (STEAM_PAKET.bahn); without them everything stays as in the pixel version.
//
// Strips (track, bridge, trench): a straight piece that repeats, rendered once for each of 16 directions of the light. They are laid along
// the lines of the game pixel by pixel, in square cells of the map kept as canvases: one picture per cell and size,
// made when it comes into view, so that a frame only copies cells. Display only.
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam, BN = (globalThis.STEAM_PAKET || {}).bahn || {}, TAU = Math.PI * 2, F = Z.Front = { ms: 0 };
  const FONT = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mix = function (a, b, t) { return Math.round(a + (b - a) * t); };
  const rgb = function (p, to, t) { return 'rgb(' + mix(p.r, to, t) + ',' + mix(p.g, to, t) + ',' + mix(p.b, to, t) + ')'; };
  const canvas = function (w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  Z.dpr = 1;

  // ---------------------------------------------------------------- strips: their pixels in every size
  const STRIP = new Map();
  // the pixels of a strip with r pixels per art pixel: { d, w, h (one row), n }, null: not there (yet)
  function strip(name, r) {
    const b = BN[name]; if (!b || !b.data) return null;
    let e = STRIP.get(name); if (!e) { STRIP.set(name, e = { im: new Image(), ok: false, m: {} }); e.im.onload = function () { e.ok = true; }; e.im.src = b.data; }
    if (!e.ok) return null; const o = e.m[r]; if (o) return o;
    const f = r / b.k, w = Math.round(b.w * f), h = Math.round(b.h * f), c = canvas(w, h * b.n), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true;
    if (f === 1) x.drawImage(e.im, 0, 0);
    else for (let i = 0; i < b.n; i++) {   // halved again and again: nothing is left out
      let q = e.im, sy = i * b.h, sw = b.w, sh = b.h;
      while (sw > 2 * w) { const n = canvas(sw / 2, sh / 2); n.getContext('2d').drawImage(q, 0, sy, sw, sh, 0, 0, n.width, n.height); q = n; sy = 0; sw = n.width; sh = n.height; }
      x.drawImage(q, 0, sy, sw, sh, 0, i * h, w, h);
    }
    return (e.m[r] = { d: x.getImageData(0, 0, w, h * b.n).data, w: w, h: h, n: b.n, r: r });
  }
  const S4 = new Float32Array(4);   // (premultiplied)
  function tap(S, row, u, v, k) {   // bilinear: u wraps, v is cut off
    const D = S.d, w = S.w, h = S.h; u -= 0.5; v -= 0.5; let u0 = Math.floor(u), v0 = Math.floor(v); const fu = u - u0, fv = v - v0; u0 = ((u0 % w) + w) % w; const u1 = u0 + 1 === w ? 0 : u0 + 1, base = row * h * w;
    for (let j = 0; j < 2; j++) {
      const y = v0 + j; if (y < 0 || y >= h) continue; const wy = (j ? fv : 1 - fv) * k; if (wy < 0.004) continue;
      for (let i = 0; i < 2; i++) { const q = wy * (i ? fu : 1 - fu); if (q < 0.004) continue; const o = (base + y * w + (i ? u1 : u0)) * 4, a = D[o + 3] * q, f = a / 255; S4[0] += D[o] * f; S4[1] += D[o + 1] * f; S4[2] += D[o + 2] * f; S4[3] += a; }
    }
  }
  const sheet = function (n) { return { near: new Float32Array(n).fill(1e9), px: new Uint8ClampedArray(n * 4), used: false }; };
  // Lays the strip S along the line L ({ x, y, at }: art pixels) into the layer A of a cell (its corner x0, y0; N pixels wide, r per
  // art pixel). o: from, to: only this part of the line; u0: where in the strip `from` lies; rev: along it backwards; sc: how
  // much larger than drawn; cap: round ends; rail: a second layer that takes the rails alone. The nearest line has the pixel.
  // the slope of the mitre between the pieces of a line at its vertex i: tan of half the turn
  function mitre(X, Y, i) { const ax = X[i] - X[i - 1], ay = Y[i] - Y[i - 1], bx = X[i + 1] - X[i], by = Y[i + 1] - Y[i]; if ((!ax && !ay) || (!bx && !by)) return 0; const a = Math.atan2(ax * by - ay * bx, ax * bx + ay * by); return Math.max(-1, Math.min(1, Math.tan(a / 2))); }
  function lay(A, S, L, x0, y0, N, r, o) {
    const X = L.x, Y = L.y, at = L.at, n = X.length, sc = o.sc || 1, hw = S.h / (2 * r) * sc, from = o.from === undefined ? -1e9 : o.from, to = o.to === undefined ? 1e9 : o.to, near = A.near, px = A.px, R = o.rail, hs = S.h / 2;
    for (let i = 1; i < n; i++) {
      const ax = X[i - 1] - x0, ay = Y[i - 1] - y0, bx = X[i] - x0, by = Y[i] - y0, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy); if (l < 1e-6 || at[i] < from || at[i - 1] > to) continue;
      const cx = dx / l, cy = dy / l, xa = Math.max(0, Math.floor((Math.min(ax, bx) - hw) * r)), xb = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + hw) * r)), ya = Math.max(0, Math.floor((Math.min(ay, by) - hw) * r)), yb = Math.min(N - 1, Math.ceil((Math.max(ay, by) + hw) * r)); if (xa > xb || ya > yb) continue;
      let w = (Math.atan2(o.rev ? -cy : cy, o.rev ? -cx : cx) / TAU + 1) % 1 * S.n; let r0 = Math.floor(w), k1 = w - r0; if (k1 < 0.03) k1 = 0; else if (k1 > 0.97) { k1 = 0; r0++; } r0 %= S.n; const r1 = (r0 + 1) % S.n, ds = at[i] - at[i - 1], m0 = i > 1 ? mitre(X, Y, i - 1) : 0, m1 = i < n - 1 ? -mitre(X, Y, i) : 0, first = i === 1 && !o.cap, last = i === n - 1 && !o.cap;
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const qx = (x + 0.5) / r - ax, qy = (y + 0.5) / r - ay; let t = qx * cx + qy * cy; if ((t < 0 && first) || (t > l && last)) continue;
        let d = qy * cx - qx * cy, m = d < 0 ? -d : d, far = 0; const wide = l + d * (m1 - m0), tm = wide > 1e-6 ? (t - d * m0) / wide : -1;
        if (tm >= -1e-3 && tm <= 1.001) t = tm * l; else { if (t >= 0 && t <= l) far = 0.5; if (t < 0 || t > l) { far = 0.5; const e = t < 0 ? t : t - l; m = Math.sqrt(d * d + e * e); d = d < 0 ? -m : m; t = t < 0 ? 0 : l; } }   // (between the mitres of both ends; outside of them only where nobody else is)
        if (m >= hw) continue; const s = at[i - 1] + t / l * ds + (far && o.cap && (i === 1 || i === n - 1) ? Math.atan2(qx * cx + qy * cy - t, m + 0.1) * m * 0.6 : 0); if (s < from || s > to) continue; const c = y * N + x, mf = m + far, win = mf < near[c] - 0.04; let g = 0;
        if (R && (qx * cx + qy * cy > -0.12) && (qx * cx + qy * cy < l + 0.12)) { g = 1 - Math.abs(m - 0.68) / 0.3; g = g > 0.5 ? 1 : g > 0 ? g * 2 : 0; }
        if (!win && !g) continue;
        const u = ((o.rev ? to - s : s - (o.from || 0)) / sc + (o.u0 || 0)) * r, v = (o.rev ? -d : d) / sc * r + hs; S4[0] = S4[1] = S4[2] = S4[3] = 0; tap(S, r0, u, v, 1 - k1); if (k1) tap(S, r1, u, v, k1);
        if (o.soft && m > 2.2 && Math.max(S4[0], S4[1], S4[2]) < S4[3] * 0.07) { const e = Math.min(1, (s - from) / 2.5, (to - s) / 2.5, (hw - m) / 2.5), k = 0.72 * e * e * (3 - 2 * e) * Math.min(1, 1.5 - m * 0.16); S4[0] *= k; S4[1] *= k; S4[2] *= k; S4[3] *= k; }   // (a bridge's shadow on the water: the water shows through)
        const al = S4[3], q = c * 4, f = al > 0.5 ? 255 / al : 0;
        if (win) { near[c] = mf; px[q] = S4[0] * f; px[q + 1] = S4[1] * f; px[q + 2] = S4[2] * f; px[q + 3] = al; A.used = true; }
        if (g && g * al > R.px[q + 3]) { R.px[q] = S4[0] * f; R.px[q + 1] = S4[1] * f; R.px[q + 2] = S4[2] * f; R.px[q + 3] = g * al; R.used = true; }
      }
    }
  }
  function over(D, A) {   // A over D
    if (!A.used) return; const p = A.px;
    for (let i = 0; i < D.length; i += 4) { const a = p[i + 3]; if (!a) continue; if (a > 253) { D[i] = p[i]; D[i + 1] = p[i + 1]; D[i + 2] = p[i + 2]; D[i + 3] = 255; continue; } const f = a / 255, g = D[i + 3] / 255 * (1 - f), h = f + g; D[i] = (p[i] * f + D[i] * g) / h; D[i + 1] = (p[i + 1] * f + D[i + 1] * g) / h; D[i + 2] = (p[i + 2] * f + D[i + 2] * g) / h; D[i + 3] = h * 255; }
  }

  // ---------------------------------------------------------------- cells: pieces of the map with all lines in them
  const SIZES = [1, 2, 4, 8, 16], LIMIT = 200e6, BUDGET = 9; let bytes = 0, clock = 0, all = [];
  // paint(list, x0, y0, N, r) -> layers from the bottom up, or null (a picture is not loaded yet)
  function Cells(size, wide, paint) { this.size = size; this.wide = wide; this.paint = paint; this.map = new Map(); this.at = new Map(); }
  Cells.prototype.clear = function () { for (const c of this.map.values()) for (const r in c.cv) bytes -= c.cv[r].bytes; this.map.clear(); this.at.clear(); };
  // the lines that are to be seen now: [{ x, y, at, key, ... }]; only when they changed
  Cells.prototype.index = function (lines) {
    const at = this.at, C = this.size, w = this.wide; at.clear();
    for (const L of lines) {
      const X = L.x, Y = L.y; let was = -1;
      for (let i = 1; i < X.length; i++) {
        const xa = Math.floor((Math.min(X[i], X[i - 1]) - w) / C), xb = Math.floor((Math.max(X[i], X[i - 1]) + w) / C), ya = Math.floor((Math.min(Y[i], Y[i - 1]) - w) / C), yb = Math.floor((Math.max(Y[i], Y[i - 1]) + w) / C);
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const k = (y + 64) * 65536 + x + 64; if (k === was) continue; let e = at.get(k); if (!e) at.set(k, e = { x: x, y: y, list: [], key: '' }); if (e.list[e.list.length - 1] !== L) { e.list.push(L); e.key += L.key + ';'; } if (xa === xb && ya === yb) was = k; }
      }
    }
    for (const [k, c] of this.map) { const e = at.get(k); if (!e || e.key !== c.key) c.old = true; }
  };
  function make(cells, e, r) {
    const N = cells.size * r, L = cells.paint(e.list, e.x * cells.size, e.y * cells.size, N, r); if (!L) return null;
    const cv = canvas(N, N), c = cv.getContext('2d'), im = c.createImageData(N, N); for (const A of L) over(im.data, A); c.putImageData(im, 0, 0); return { cv: cv, bytes: N * N * 4, used: clock };
  }
  // k0: device pixels per art pixel, X, Y: where art pixel 0 lies (device pixels). True: everything in view was drawn
  Cells.prototype.draw = function (ctx, k0, X, Y, W, H) {
    clock++; const C = this.size, r = SIZES.find(function (v) { return v >= k0 * 0.99; }) || 16; let full = true; const t0 = performance.now(); let first = true;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
    for (const [k, e] of this.at) {
      const xa = Math.round(X + e.x * C * k0), ya = Math.round(Y + e.y * C * k0), xb = Math.round(X + (e.x + 1) * C * k0), yb = Math.round(Y + (e.y + 1) * C * k0); if (xb < 0 || yb < 0 || xa > W || ya > H) continue;
      let c = this.map.get(k); if (!c) this.map.set(k, c = { key: e.key, cv: {}, old: false });
      let p = c.key === e.key ? c.cv[r] : null;
      if (!p && (first || performance.now() - t0 < BUDGET)) {
        first = false; p = make(this, e, r);
        if (p) { if (c.key !== e.key) { for (const q in c.cv) bytes -= c.cv[q].bytes; c.cv = {}; c.key = e.key; } c.old = false; c.cv[r] = p; bytes += p.bytes; } else full = false;
      }
      if (!p) { let b = 0; for (const q in c.cv) if (!b || Math.abs(Math.log2(q / k0)) < Math.abs(Math.log2(b / k0))) b = +q; p = b ? c.cv[b] : null; }   // (another size until its turn comes)
      if (!p) { full = false; continue; }
      p.used = clock; ctx.drawImage(p.cv, xa, ya, xb - xa, yb - ya);
    }
    ctx.restore(); F.ms = performance.now() - t0; if (bytes > LIMIT) thin(); return full;
  };
  function thin() {
    const l = []; for (const m of all) for (const [k, c] of m.map) for (const r in c.cv) l.push([c.cv[r].used, m, k, r]); l.sort(function (a, b) { return a[0] - b[0]; });
    for (const q of l) { if (bytes < LIMIT * 0.7) break; const c = q[1].map.get(q[2]); bytes -= c.cv[q[3]].bytes; delete c.cv[q[3]]; if (!Object.keys(c.cv).length) q[1].map.delete(q[2]); }
  }

  // ---------------------------------------------------------------- tracks and bridges
  const LINE = new WeakMap(); let lineN = 0;
  function lineOf(o, g, e) {   // the line of a route in art pixels, with its bridges
    const br = G.Schiene.bridges(o, g, e); let L = LINE.get(o); if (L && L.br === br) return L;
    const K = o.K, n = o.xs.length, x = new Float64Array(n), y = new Float64Array(n); for (let i = 0; i < n; i++) { x[i] = (o.xs[i] + 0.5) * K; y[i] = (o.ys[i] + 0.5) * K; }
    L = { x: x, y: y, at: o.at, br: br, key: 'g' + ++lineN }; LINE.set(o, L); return L;
  }
  const RAILS = new Cells(48, 7, function (list, x0, y0, N, r) {
    const g = strip('gleis', r), b = strip('bruecke', r), B = strip('brueckeG', r), h = strip('kopf', r); if (!g || !b || !B || !h) return null;
    const n = N * N, bed = sheet(n), rail = list.length > 1 ? sheet(n) : null; let ends = null, deck = null;
    for (const L of list) {
      let s = 0; const T = L.at[L.at.length - 1], piece = function (a, z) { if (z - a > 0.05) lay(bed, g, L, x0, y0, N, r, { from: a, to: z, u0: a, rail: rail }); };
      for (const q of L.br) {
        if (!deck) { deck = sheet(n); ends = sheet(n); }
        piece(s, q[0]); s = q[1]; const big = q[1] - q[0] > 13, mid = (q[0] + q[1]) / 2;
        lay(ends, h, L, x0, y0, N, r, { from: Math.max(0, q[0] - 3.4), to: q[0] + 2.4, u0: 3.5 - Math.min(q[0], 3.4) });
        lay(ends, h, L, x0, y0, N, r, { from: q[1] - 2.4, to: Math.min(T, q[1] + 3.4), u0: 3.5 - Math.min(T - q[1], 3.4), rev: true });
        lay(deck, big ? B : b, L, x0, y0, N, r, { from: q[0], to: q[1], u0: 12 - (mid - q[0]) + 24 * Math.ceil(mid / 24), soft: true });
      }
      piece(s, T);
    }
    const o = []; if (ends) o.push(ends); o.push(bed); if (rail) o.push(rail); if (deck) o.push(deck); return o;
  });
  // far out: one calm line with the curves of the near one, light on a dark edge, ties across it from middle zoom on
  Z.farRail = function (ctx, g, e, z, ox, oy, zz) {
    const p = e.a.owner, q = p.steamRail || (p.steamRail = rgb(p, 255, 0.68)); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; const w = clamp(zz * 0.16, 1.3, 2.6);
    G.Schiene.trace(ctx, g, e.path, z, ox, oy); ctx.lineWidth = w * 2.4; ctx.strokeStyle = 'rgba(16,20,26,.55)'; ctx.stroke();
    if (zz >= 4) { ctx.lineCap = 'butt'; ctx.setLineDash([Math.max(1, w * 0.55), w * 2.4]); ctx.lineWidth = w * 3.6; ctx.strokeStyle = 'rgba(24,26,30,.8)'; ctx.stroke(); ctx.setLineDash([]); }
    ctx.lineWidth = w; ctx.strokeStyle = q; ctx.stroke();
  };
  const SHOWN = []; let railGame = null, shownN = 0;
  // for S.tracks (src/06s_schiene.js), near only; false: not ready, the plain one
  // what a town's picture was made from (tools/steam/liste.py: SAAT): its blocks and streets lie as in the picture, not as in the browser's
  const SEEDS = [3, 8, 21, 34];
  Z.townOf = function (s, o) { const n = Z.nameOf('city', s, o); if (!n) return o; const q = n.split('#'); return { type: +q[0].split('/')[2], seed: SEEDS[+q[1]], R: o.R, fein: true }; };
  // the streets from the decks into the towns, and the level crossings where a country road goes over a track
  // values on a fine raster over a box of art pixels (four to one), read in between
  function field(x0, y0, x1, y1, f) { const w = Math.ceil((x1 - x0) * 4) + 2, h = Math.ceil((y1 - y0) * 4) + 2, d = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = f(x0 + x / 4, y0 + y / 4); return { x: x0, y: y0, w: w, h: h, d: d }; }
  function look(F, X, Y) { const x = (X - F.x) * 4, y = (Y - F.y) * 4, a = Math.floor(x), b = Math.floor(y); if (a < 0 || b < 0 || a >= F.w - 1 || b >= F.h - 1) return NaN; const u = x - a, v = y - b, i = b * F.w + a, d = F.d; return (d[i] * (1 - u) + d[i + 1] * u) * (1 - v) + (d[i + F.w] * (1 - u) + d[i + F.w + 1] * u) * v; }
  const isIn = function (q, X, Y) { let c = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if ((q[i + 1] > Y) !== (q[j + 1] > Y) && X < (q[j] - q[i]) * (Y - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) c = !c; return c; };
  const toLine = function (q, X, Y, ring) { let m = 1e9; for (let i = ring ? 0 : 2; i < q.length; i += 2) { const j = (i + q.length - 2) % q.length, dx = q[i] - q[j], dy = q[i + 1] - q[j + 1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((X - q[j]) * dx + (Y - q[j + 1]) * dy) / l)), ex = X - q[j] - dx * t, ey = Y - q[j + 1] - dy * t; m = Math.min(m, ex * ex + ey * ey); } return Math.sqrt(m); };
  const boxOf = function (q) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < q.length; i += 2) { a = Math.min(a, q[i]); c = Math.max(c, q[i]); b = Math.min(b, q[i + 1]); d = Math.max(d, q[i + 1]); } return [a, b, c, d]; };
  // the square before a station: a paved rim along the streets; what is left inside is lawn behind a kerb, with two paths across
  const RIM = 2.1, PATH = 0.5;
  function pave(A, L, x0, y0, N, r) {
    const px = A.px, F = L.far, xa = Math.max(0, Math.floor((F.x - x0) * r)), xb = Math.min(N - 1, Math.ceil((F.x + F.w / 4 - x0) * r)), yb = Math.min(N - 1, Math.ceil((F.y + F.h / 4 - y0) * r)), e = 0.7 / r;
    for (let y = Math.max(0, Math.floor((F.y - y0) * r)); y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const X = x0 + (x + 0.5) / r, Y = y0 + (y + 0.5) / r, far = look(F, X, Y), cov = far * r + 0.5; if (!(cov > 0)) continue;
      const u = X * L.cs + Y * L.sn, v = Y * L.cs - X * L.sn, iu = Math.floor(u * 1.6), iv = Math.floor(v * 1.6), fu = u * 1.6 - iu, fv = v * 1.6 - iv, h = (Math.imul(iu * 374761 + iv * 668265, 1274126177) >>> 24) / 255, g = (Math.imul((x + x0 * r) * 7919 + (y + y0 * r) * 104729, 2654435761) >>> 27) / 31, way = Math.min(Math.abs(u - L.uc), Math.abs(v - L.vc)) - PATH, in_ = Math.min(far - RIM, way), q = (y * N + x) * 4;
      let R, B, C; if (in_ > 0.13 + e) { const n = 0.5 + 0.25 * Math.sin(u * 1.3 + Math.sin(v * 0.9) * 2) + 0.25 * Math.sin(v * 1.9 + u * 0.6), k = (0.86 + 0.14 * n + 0.16 * g) * (in_ < 0.4 ? 0.82 + 0.45 * (in_ - 0.13) : 1); R = 88 * k; B = 116 * k; C = 46 * k; }
      else if (in_ > 0) { R = 196; B = 192; C = 180; } else { const k = (0.9 + h * 0.13 + g * 0.05) * (r >= 8 && (fu < 0.09 || fv < 0.09) ? 0.84 : 1), p = far > RIM - 0.1 ? 1.06 : 1; R = 168 * k * p; B = 162 * k * p; C = 150 * k * p; }
      px[q] = R; px[q + 1] = B; px[q + 2] = C; px[q + 3] = Math.min(255, cov * 255); A.used = true;
    }
  }
  // it lies over the grass round the town's picture, but not over its blocks and streets: those stay free, soft at the edge
  function cut(A, T, x0, y0, N, r) {
    if (!A.used) return; const px = A.px, F = T.free, xa = Math.max(0, Math.floor((F.x - x0) * r)), xb = Math.min(N - 1, Math.ceil((F.x + F.w / 4 - x0) * r)), yb = Math.min(N - 1, Math.ceil((F.y + F.h / 4 - y0) * r));
    for (let y = Math.max(0, Math.floor((F.y - y0) * r)); y <= yb; y++) for (let x = xa; x <= xb; x++) { const o = (y * N + x) * 4 + 3; if (px[o]) { const f = look(F, x0 + (x + 0.5) / r, y0 + (y + 0.5) / r); if (f < 1) px[o] *= f; } }
  }
  const LANES = new Cells(48, 14, function (list, x0, y0, N, r) { const g = strip('gasse', r); if (!g) return null; const B = sheet(N * N), A = sheet(N * N); for (const L of list) if (L.poly) pave(B, L, x0, y0, N, r); else lay(A, g, L, x0, y0, N, r, { cap: true }); for (const L of list) if (L.town) { cut(B, L.town, x0, y0, N, r); cut(A, L.town, x0, y0, N, r); } return [B, A]; }), WAYS = new WeakMap(), CROSS = [], LSEEN = []; let laneGame = null, crossKey = '';
  const PROPS = [];
  // what lies between the deck of a station and the town: a street from each end of the deck, the paved square between them, trees, parked cars
  function forecourt(w, E, u, K) {
    const kind = kindAt(E, 'city'), W = { bahnhof2: 4.05, bahnhof3: 4.15 }[kind] || 2.8, big = kind.indexOf('bahnhof') === 0, side = E.ux ? -1 : 1, T = G.Schiene.lanes(E, u, K, W + (big && side < 0 ? 2.38 : 0) - 0.3, W + (big && side > 0 ? 2.38 : 0) - 0.3); if (!T) return;
    const line = function (q) { const m = q.length / 2, x = new Float64Array(m), y = new Float64Array(m), at = [0]; for (let i = 0; i < m; i++) { x[i] = q[i * 2]; y[i] = q[i * 2 + 1]; if (i) at.push(at[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1])); } return { x: x, y: y, at: at, key: 's' + ++lineN }; };
    const props = [], h0 = (Math.imul(Math.round(E.x * 9), 73856093) ^ Math.imul(Math.round(E.y * 9), 19349663)) >>> 0; let hn = 0; const rnd = function () { return ((Math.imul(h0 + ++hn * 977, 2654435761) >>> 8) & 1023) / 1024; };
    if (T.l.length > 1) {
      const a = T.l[0], b = T.l[1], P = a.slice(), n = b.length; for (let i = n - 2; i >= 0; i -= 2) P.push(b[i], b[i + 1]);
      const S = line(P.concat(P.slice(0, 2))); S.poly = P; const dx = a[a.length - 2] - a[a.length - 4], dy = a[a.length - 1] - a[a.length - 3], l = Math.hypot(dx, dy) || 1; S.cs = dx / l; S.sn = dy / l; S.key = 'p' + ++lineN; w.push(S);
      const [ax, ay, bx, by] = boxOf(P); S.far = field(ax - 0.5, ay - 0.5, bx + 0.5, by + 0.5, function (X, Y) { const d = toLine(P, X, Y, true); return isIn(P, X, Y) ? d : -d; });
      // its middle: the spot farthest from every edge that is free; the paths cross there
      let best = -1, mx = E.x, my = E.y; for (let y = ay; y < by; y += 0.7) for (let x = ax; x < bx; x += 0.7) { const f = Math.min(look(S.far, x, y), 6); if (f > best && !T.block(x, y)) { best = f; mx = x; my = y; } }
      S.uc = mx * S.cs + my * S.sn; S.vc = my * S.cs - mx * S.sn; const turn0 = Math.round(Math.atan2(S.sn, S.cs) / TAU * 32) + 32, ok = function (X, Y, d) { return look(S.far, X, Y) > d && !T.block(X, Y) && T.ways.every(function (w) { return toLine(w, X, Y) > 1.6; }); };
      for (let b = -20; b < 20; b++) for (let a = -20; a < 20; a++) {   // trees in rows beside the paths, benches between them; on the rim only trees in their beds
        const u = S.uc + (a + 0.5) * 2.5, v = S.vc + (b + 0.5) * 2.5, X = u * S.cs - v * S.sn, Y = u * S.sn + v * S.cs; if (ok(X, Y, best > RIM + 0.8 ? RIM + 0.7 : 1.9)) props.push('strassenbaum', X + rnd() * 0.3, Y + rnd() * 0.3, Math.floor(rnd() * 32), 0.8 + 0.4 * rnd());
        const U = u + 1.25, V = S.vc + (b === 0 ? -0.72 : 0.72), x = U * S.cs - V * S.sn, y = U * S.sn + V * S.cs; if ((b === 0 || b === -1) && Math.abs(U - S.uc) > 1 && ok(x, y, RIM)) props.push('bank', x, y, (turn0 + (b === 0 ? 0 : 16)) % 32, 1);
        const q = u + 1.1, w = v + 1.3, X2 = q * S.cs - w * S.sn, Y2 = q * S.sn + w * S.cs; if (rnd() < 0.5 && Math.abs(q - S.uc) > 1 && Math.abs(w - S.vc) > 1 && ok(X2, Y2, RIM + 0.5)) props.push('strassenbaum', X2, Y2, Math.floor(rnd() * 32), 0.4 + 0.15 * rnd());
      }
      // along the streets inside: cars side by side on the paved rim, and the bus stop
      for (const q of T.l) { let last = 0, bus = false; for (let i = 4; i < q.length - 6; i += 2) { const dx = q[i + 2] - q[i], dy = q[i + 3] - q[i + 1], l = Math.hypot(dx, dy); if (l < 0.05) continue; const in_ = look(S.far, q[i] - dy / l * 0.5, q[i + 1] + dx / l * 0.5) > 0.2 ? 1 : -1, t = ((Math.round(Math.atan2(dy, dx) / TAU * 32) % 32) + 32) % 32;
        for (let f = last > 0 ? last : 0; f < l; f += 0.66) { last = f + 0.66 - l; const X = q[i] + dx * f / l - dy / l * 1.92 * in_, Y = q[i + 1] + dy * f / l + dx / l * 1.92 * in_; if (!bus && q === T.l[0] && ok(X, Y, 1)) { bus = true; f += 2.2; last = f + 0.66 - l; props.push('haltestelle', X + dx / l * 0.9, Y + dy / l * 0.9, (t + (in_ > 0 ? 0 : 16)) % 32, 1); continue; } if (rnd() < 0.68 && best > 2.4 && ok(X, Y, 1)) props.push(rnd() < 0.5 ? 'wagenr' : 'wagenw', X, Y, (t + 8 + (rnd() < 0.4 ? 16 : 0)) % 32, 1); } } }
    }
    const [fa, fb, fc, fd] = boxOf([].concat.apply([], T.l)); T.free = field(fa - 2.5, fb - 2.5, fc + 2.5, fd + 2.5, function (X, Y) { if (T.block(X, Y)) return 0; let m = 1e9; for (const w of T.ways) m = Math.min(m, toLine(w, X, Y)); return clamp((m - 0.85) / 0.35, 0, 1); });
    for (const q of T.l) for (let i = 6; i < q.length - 8; i += 4) { const dx = q[i + 2] - q[i], dy = q[i + 3] - q[i + 1], l = Math.hypot(dx, dy); if (rnd() < 0.45 || l < 0.05) continue; const s = rnd() < 0.5 ? 1 : -1, X = q[i] - dy / l * 0.62 * s, Y = q[i + 1] + dx / l * 0.62 * s; if (props.length > 4 && Math.hypot(props[props.length - 4] - X, props[props.length - 3] - Y) < 1.5) continue; props.push(rnd() < 0.5 ? 'wagenr' : 'wagenw', X, Y, ((Math.round(Math.atan2(dy, dx) / TAU * 32) + (s < 0 ? 16 : 0)) % 32 + 32) % 32, 1); }
    for (const q of T.l) w.push(line(q)); w[w.length - 1].props = props; w[w.length - 1].town = T;
  }
  function lanes(g, list, now) {
    let same = g === laneGame, n = 0; laneGame = g; if (!same) LANES.clear();
    for (const e of list) {
      const o = G.Schiene.geo(e, g, now); if (o.bare) continue; let w = WAYS.get(o);
      if (!w) { WAYS.set(o, w = []); for (const [E, u] of [[o.eI[0], e.a], [o.eI[1], e.b]]) { if (E.city && !E.bare) forecourt(w, E, u, o.K); } }
      for (const L of w) { if (LSEEN[n] !== L) { LSEEN[n] = L; same = false; } n++; }
    }
    if (LSEEN.length !== n) { LSEEN.length = n; same = false; } if (!same) { LANES.index(LSEEN); PROPS.length = 0; for (const L of LSEEN) if (L.props) for (const q of L.props) PROPS.push(q); }
    const R = Z.boden && Z.boden.roads, key = R ? R.n + '/' + shownN : ''; if (key === crossKey) return; crossKey = key; CROSS.length = 0; if (!R) return;
    for (const P of R.l) for (const L of SHOWN) {
      const X = L.x, Y = L.y, m = X.length, T = L.at[m - 1]; for (let j = 1; j < m; j++) {
        const ax = X[j - 1], ay = Y[j - 1], bx = X[j] - ax, by = Y[j] - ay;
        for (let i = 1; i < P.length; i++) {
          if (P[i][2] < 0.4) continue; const cx = P[i - 1][0], cy = P[i - 1][1], dx = P[i][0] - cx, dy = P[i][1] - cy, q = bx * dy - by * dx; if (Math.abs(q) < 1e-9) continue; const t = ((cx - ax) * dy - (cy - ay) * dx) / q, v = ((cx - ax) * by - (cy - ay) * bx) / q; if (t < 0 || t >= 1 || v < 0 || v >= 1) continue;
          const s = L.at[j - 1] + (L.at[j] - L.at[j - 1]) * t; if (s > 6 && s < T - 6) CROSS.push(ax + bx * t, ay + by * t, ((Math.round(Math.atan2(by, bx) / TAU * 32) % 32) + 32) % 32);
        }
      }
    }
  }
  Z.crossList = CROSS;   // (for tests)
  function crossings(ctx, t) {
    if (!CROSS.length || !BN.uebergang) return; const w = 8 * t.a; let f = 0; while (f < 3 && (128 >> (f + 1)) >= w * 0.98) f++; const a = tinted('uebergang.sch', null, f), b = tinted('uebergang', null, f), c = 128 >> f; if (!a || !b) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; for (let i = 0; i < CROSS.length; i += 3) { const x = CROSS[i] * t.a + t.e, y = CROSS[i + 1] * t.a + t.f, d = CROSS[i + 2]; if (x < -w || y < -w || x > ctx.canvas.width + w || y > ctx.canvas.height + w) continue; for (const q of [a, b]) ctx.drawImage(q, (d % 8) * c, (d >> 3) * c, c, c, x - w / 2, y - w / 2, w, w); } ctx.restore();
  }
  Z.tracks = function (ctx, g, list, now, over) {
    if (!BN.gleis) return false; let same = g === railGame, n = 0;
    for (const e of list) { const o = G.Schiene.geo(e, g, now); if (o.bare) continue; const L = lineOf(o, g, e); if (SHOWN[n] !== L) { same = false; SHOWN[n] = L; } n++; }
    if (SHOWN.length !== n) { SHOWN.length = n; same = false; }
    if (g !== railGame) { RAILS.clear(); railGame = g; } if (!same) RAILS.index(SHOWN);
    if (!same) shownN++; if (!over) lanes(g, list, now); if (BN.uebergang) { Z.image('bahn/uebergang.webp'); Z.image('bahn/uebergang.sch.webp'); }   // (asked for before the strips are ready: they come in together)
    const t = ctx.getTransform(); if (!n) return true; if (!strip('gleis', 16) || !strip('bruecke', 16) || !strip('brueckeG', 16) || !strip('kopf', 16)) return false;
    const full = RAILS.draw(ctx, t.a, t.e, t.f, ctx.canvas.width, ctx.canvas.height); if (full || over) crossings(ctx, t); return full;
  };

  // over the towns (their pictures have a soft edge of grass), under the trains: the streets and squares before the stations. a: device pixels per art pixel
  Z.squares = function (ctx, g, z, ox, oy, dpr) { if (!BN.gasse || g !== laneGame || !LSEEN.length) return; const a = z * dpr / G.PixWorld.K(g); if (a < 0.9) return; const X = ox * dpr, Y = oy * dpr, s0 = ctx.imageSmoothingEnabled; LANES.draw(ctx, a, X, Y, ctx.canvas.width, ctx.canvas.height); if (PROPS.length && a > 1.2) posts(ctx, a, X, Y, PROPS); ctx.imageSmoothingEnabled = s0; };

  // ---------------------------------------------------------------- trenches
  // the segments of src/07g_krieg.js as one zigzag each; sc: how much larger than the picture, so that it is as wide as before
  const DUG = new Cells(64, 10, function (list, x0, y0, N, r) {
    const a = strip('graben', r), k = strip('grabenK', r); if (!a) return null; const A = sheet(N * N);
    for (const L of list) lay(A, L.hurt && k ? k : a, L, x0, y0, N, r, { sc: L.sc, cap: true, from: undefined }); return [A];
  });
  // what stands at the trenches: nests, dugouts, holes of shells. Each trench has its own, always the same; upright pictures, no bend pulls at them
  const POST = [], near = function (L, h, side, n, q, off, sc) {
    const i = Math.max(1, Math.min(L.x.length - 1, Math.round(q * (L.x.length - 1)))), X0 = L.x[i - 1], Y0 = L.y[i - 1], dx = L.x[i] - X0, dy = L.y[i] - Y0, l = Math.hypot(dx, dy) || 1, c = dx / l * side, v = dy / l * side;   // (its y points away from the trench)
    POST.push(n, (X0 + L.x[i]) / 2 - v * off, (Y0 + L.y[i]) / 2 + c * off, ((Math.round(Math.atan2(v, c) / TAU * 32) + h) % 32 + 32) % 32, sc);
  };
  function place(list) {
    POST.length = 0;
    for (const L of list) {
      const h = (Math.imul(Math.round(L.x[0] * 7), 73856093) ^ Math.imul(Math.round(L.y[0] * 7), 19349663)) >>> 0, r = (k) => ((Math.imul(h + k * 977, 2654435761) >>> 8) & 1023) / 1024, u = L.sc, side = h & 32 ? 1 : -1, m = Math.floor(L.x.length / 2) / (L.x.length - 1);
      // holes of shells: many small ones, few large ones, alone or one in the other; old ones are shallow and grown over
      for (let k = 0, n = L.hurt ? 3 + (r(1) * 3 | 0) : r(1) < 0.4 ? 0 : r(1) < 0.8 ? 1 : 2; k < n; k++) {
        const big = r(k + 17), sc = (0.5 + 1.1 * big * big) * u, old = !L.hurt && r(k + 23) < 0.6, at0 = POST.length; near(L, Math.floor(r(k + 20) * 32), r(k + 5) > 0.5 ? 1 : -1, old ? 'trichterf' : 'trichter', 0.1 + 0.8 * r(k + 9), (4.6 + 6 * r(k + 13)) * u + sc * 2, sc);
        for (let m = r(k + 31) < 0.45 ? 1 + (r(k + 37) * 2 | 0) : 0, a = r(k + 41) * TAU; m > 0; m--, a += 1 + 2 * r(m + 43)) { const q = sc * (0.5 + 0.4 * r(m + k + 47)), d = (sc * 1.9 + q * 1.2) * (0.75 + 0.3 * r(m + 53)); POST.push(POST[at0], POST[at0 + 1] + Math.cos(a) * d, POST[at0 + 2] + Math.sin(a) * d, Math.floor(r(m + k + 59) * 32), q); }
      }
      if (L.hurt) continue;
      if (h % 3 === 0) near(L, 0, side, 'nest', m, 3.3 * u, u); else if (h % 3 === 1) near(L, 0, side, 'unterstand', m, 2.6 * u, u);
    }
  }
  function posts(ctx, k0, X, Y, POST) {
    const t = ctx.getTransform(); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; const W = ctx.canvas.width, H = ctx.canvas.height;
    for (let s = 0; s < 2; s++) for (let i = 0; i < POST.length; i += 5) {
      const n = POST[i], w = 8 * k0 * POST[i + 4], x = POST[i + 1] * k0 + X, y = POST[i + 2] * k0 + Y; if (!BN[n] || x < -w || y < -w || x > W + w || y > H + w) continue;
      let f = 0; while (f < 3 && (128 >> (f + 1)) >= w * 0.98) f++; const cv = tinted(s ? n : n + '.sch', null, f), d = POST[i + 3], c = 128 >> f; if (cv) ctx.drawImage(cv, (d % 8) * c, (d >> 3) * c, c, c, x - w / 2, y - w / 2, w, w);
    }
    ctx.restore(); ctx.setTransform(t);
  }
  const DUGL = new Map(), JOINT = new Map(); let dugGame = null, dugAt = 0, dugKey = '';
  // segs(p, hurt or full): called for every trench to be shown: fn(seg [x0, y0, x1, y1, ...], hurt)
  Z.dugLines = DUGL;   // (for tests)
  Z.trenches = function (ctx, g, z, ox, oy, dpr, now, each) {
    if (!BN.graben || !strip('graben', 16) || (BN.grabenK && !strip('grabenK', 16)) || !G.PixWorld) return false; const K = G.PixWorld.K(g), k0 = z * dpr / K;
    if (g !== dugGame) { dugGame = g; DUG.clear(); DUGL.clear(); JOINT.clear(); dugAt = -1e9; dugKey = ''; }
    if (now - dugAt > 300 || now < dugAt) {
      dugAt = now; const l = []; let key = '';
      each(function (s, hurt) {
        const id = s[0] + ',' + s[1] + ',' + s[2] + ',' + s[3] + (hurt ? 'h' : ''); let L = DUGL.get(id);
        if (!L) {
          const dx = s[2] - s[0], dy = s[3] - s[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * 0.75, ny = dx / d * 0.75, x = [], y = [], at = [], ka = s[0] + ',' + s[1], kb = s[2] + ',' + s[3], s0 = JOINT.has(ka) ? JOINT.get(ka) : JOINT.has(kb) ? JOINT.get(kb) - d * K : (Math.abs(dx) > 0.01 ? s[0] * Math.sign(dx) * d / Math.abs(dx) : s[1] * Math.sign(dy)) * K;
          JOINT.set(ka, s0); JOINT.set(kb, s0 + d * K);   // (the pattern runs on from piece to piece, round every bend)
          const Q = [[0, 0], [0.25, 0], [0.35, 1], [0.65, 1], [0.75, 0], [1, 0]], X = (q) => (s[0] + dx * q[0] + nx * q[1]) * K, Y = (q) => (s[1] + dy * q[0] + ny * q[1]) * K, put = function (a, b) { const n = x.length; at.push(n ? at[n - 1] + Math.hypot(a - x[n - 1], b - y[n - 1]) * d * K / long : s0); x.push(a); y.push(b); };
          let long = 0; for (let i = 1; i < 6; i++) long += Math.hypot(X(Q[i]) - X(Q[i - 1]), Y(Q[i]) - Y(Q[i - 1])); put(X(Q[0]), Y(Q[0]));
          for (let i = 1; i < 5; i++) {   // round corners: the light turns with them
            const bx = X(Q[i]), by = Y(Q[i]), ax = X(Q[i - 1]) - bx, ay = Y(Q[i - 1]) - by, cx = X(Q[i + 1]) - bx, cy = Y(Q[i + 1]) - by, r = Math.min(0.4 * K, Math.hypot(ax, ay) * 0.48, Math.hypot(cx, cy) * 0.48), u = r / Math.hypot(ax, ay), v = r / Math.hypot(cx, cy);
            for (let k = 0; k <= 14; k++) { const t = k / 14, m = (1 - t) * (1 - t) * u, n = t * t * v; put(bx + ax * m + cx * n, by + ay * m + cy * n); }
          }
          put(X(Q[5]), Y(Q[5])); const stretch = d * K / (at[at.length - 1] - s0); for (let i = 0; i < at.length; i++) at[i] = s0 + (at[i] - s0) * stretch;   // (round corners are shorter: ends where the next one begins)
          DUGL.set(id, L = { x: x, y: y, at: at, key: 't' + ++lineN, hurt: hurt, sc: K / 11.5 });
        }
        l.push(L); key += L.key;
      });
      if (key !== dugKey) { dugKey = key; DUG.index(l); place(l); }
    }
    DUG.draw(ctx, k0, Math.round(ox * dpr), Math.round(oy * dpr), ctx.canvas.width, ctx.canvas.height); posts(ctx, k0, Math.round(ox * dpr), Math.round(oy * dpr), POST); return true;
  };
  all = [RAILS, DUG, LANES];

  // ---------------------------------------------------------------- pictures in the owner's colour, in halves
  const OWN = new Map();
  // f: how many times halved; null while it loads
  function tinted(name, p, f) {
    const b = BN[name.split('.')[0]], key = name + '/' + f + '/' + (p ? p.r + ',' + p.g + ',' + p.b : ''); let c = OWN.get(key); if (c) return c;
    const im = Z.image('bahn/' + name + '.webp'), has = p && (b.own === true ? name.indexOf('.sch') < 0 : b.own && b.own[name.split('.')[1]]), own = has ? Z.image('bahn/' + name + '.own.webp') : null; if (!im || (has && !own)) return null;
    if (OWN.size > 700) OWN.clear(); c = Z.mix(im, own, p, b.w >> f, b.h >> f); OWN.set(key, c); return c;
  }

  // ---------------------------------------------------------------- trains
  if (BN.lok1) { G.Schiene.CARS = [5.6, 4.8, 4.8, 4.8, 4.8, 4.8]; G.Schiene.LEN = 32.6; }   // (longer than in the browser)
  const W3 = 'w3', LOAD = [['lok1', W3, 'wa', 'wb', W3, 'wa'], ['lok3', 'lok3b', 'erz', 'erz', 'erz', 'erz'], ['lok2', 'person', 'person', 'person', 'person', 'person'], ['lok1', 'tank', 'tank', 'gas', 'tank', 'silo'],
    ['lok3', 'lok3b', 'panzer2', 'rakete', 'panzer2', 'panzer2'], ['lok2', 'kuehl', 'autos', 'wb', 'autos', 'kuehl'], ['lok1', 'holz', 'holz', 'silo', 'wa', 'tank']], BOXES = ['w0', 'w1', 'w2', W3], CRATES = { w3: 1, wa: 1, wb: 1 };
  Z.trainId = 0;
  const kindOf = function (k, cargo) {   // what a car is, by the train's number; its load goes off at the platform
    const w = LOAD[Z.trainId % 7][k]; if (cargo > 2) return w; if (CRATES[w]) return BOXES[cargo]; if (w === 'erz') return cargo > 1 ? w : 'erz0'; if (w === 'panzer2') return cargo > 0 ? 'panzer1' : 'w0'; if (w === 'holz' || w === 'rakete' || w === 'autos') return cargo > 1 ? w : 'w0'; return w;
  };
  // the diesel's breath: puffs left behind where its engine was, drifting with the wind
  const SMOKE = new Map(), PUFFS = 22; let puff = null;
  function smoke(ctx, t, x, y, a, z, ox, oy, us, al) {
    const now = performance.now(); let q = SMOKE.get(Z.trainId); if (!q) { if (SMOKE.size > 200) SMOKE.clear(); SMOKE.set(Z.trainId, q = { at: 0, i: 0, p: new Float64Array(PUFFS * 3) }); }
    if (now - q.at > 130) { q.at = now; q.p[q.i * 3] = x; q.p[q.i * 3 + 1] = y; q.p[q.i * 3 + 2] = now; q.i = (q.i + 1) % PUFFS; }
    if (!puff) { puff = canvas(48, 48); const c = puff.getContext('2d'), g = c.createRadialGradient(24, 24, 1, 24, 24, 23); g.addColorStop(0, 'rgba(58,58,62,.75)'); g.addColorStop(0.5, 'rgba(104,104,108,.34)'); g.addColorStop(1, 'rgba(120,120,124,0)'); c.fillStyle = g; c.fillRect(0, 0, 48, 48); }
    for (let i = 0; i < PUFFS; i++) { const k = (now - q.p[i * 3 + 2]) / 2600; if (k < 0 || k >= 1) continue; const r = us * (0.45 + 2.3 * Math.sqrt(k)), X = (q.p[i * 3] + 0.5) * z + ox + us * 3.4 * k, Y = (q.p[i * 3 + 1] + 0.5) * z + oy - us * 1.6 * k; ctx.globalAlpha = al * 0.8 * (1 - k) * Math.min(1, k * 6); ctx.drawImage(puff, X - r, Y - r, 2 * r, 2 * r); }
    ctx.globalAlpha = al;
  }
  let beam = null;
  const light = function () { if (beam) return beam; beam = canvas(96, 64); const c = beam.getContext('2d'), q = c.createRadialGradient(4, 32, 1, 4, 32, 88); q.addColorStop(0, 'rgba(255,240,196,.85)'); q.addColorStop(0.3, 'rgba(255,234,178,.3)'); q.addColorStop(1, 'rgba(255,230,170,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(0, 27); c.lineTo(96, 2); c.lineTo(96, 62); c.lineTo(0, 37); c.fill(); return beam; };
  let asked = false;
  // P: the places of the cars (TPOS in src/06_view.js); us: CSS pixels per art pixel, z per tile. False: not loaded
  Z.train = function (ctx, P, p, cargo, z, ox, oy, us, dpr) {
    if (!BN.lok1) return false; const CARS = G.Schiene.CARS, N = CARS.length; cargo = cargo === undefined ? 3 : cargo; const s = Math.max(1, 4.2 / (CARS[0] * us)), size = 8 * us * s, px = size * dpr; let f = 0; while (f < 3 && (128 >> (f + 1)) >= px * 0.98) f++;
    if (!asked) { asked = true; for (const n in BN) if (BN[n].c === 128) { Z.image('bahn/' + n + '.webp'); Z.image('bahn/' + n + '.sch.webp'); if (BN[n].own) Z.image('bahn/' + n + '.own.webp'); } }
    for (let k = 0; k < N; k++) if (P[k].on) { const n = kindOf(k, cargo); if (!BN[n] || !tinted(n, p, f) || !tinted(n + '.sch', null, f)) return false; }
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = true; const cell = 128 >> f, t = ctx.getTransform(), al = ctx.globalAlpha;
    const at = function (k, cv) {
      const a = P[k].a, d = ((Math.round(a / TAU * 32) % 32) + 32) % 32, r = a - d / 32 * TAU, x = (P[k].px + 0.5) * z + ox, y = (P[k].py + 0.5) * z + oy, c = Math.cos(r), q = Math.sin(r);
      ctx.setTransform(t.a * c, t.a * q, -t.a * q, t.a * c, t.a * x + t.e, t.a * y + t.f); ctx.drawImage(cv, (d % 8) * cell, (d >> 3) * cell, cell, cell, -size / 2, -size / 2, size, size);
    };
    for (let k = N - 1; k >= 0; k--) if (P[k].on) at(k, tinted(kindOf(k, cargo) + '.sch', null, f));
    for (let k = N - 1; k >= 0; k--) if (P[k].on) at(k, tinted(kindOf(k, cargo), p, f));
    if (P[0].on && us > 1.5) {
      const a = P[0].a, c = Math.cos(a), q = Math.sin(a), l = 7 * us * s, x = (P[0].px + 0.5) * z + ox + c * 2.7 * us * s, y = (P[0].py + 0.5) * z + oy + q * 2.7 * us * s; ctx.setTransform(t.a * c, t.a * q, -t.a * q, t.a * c, t.a * x + t.e, t.a * y + t.f); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * 0.45; ctx.drawImage(light(), 0, -l / 3, l, l / 1.5);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al; ctx.setTransform(t); if (us > 2 && LOAD[Z.trainId % 7][0] !== 'lok2') smoke(ctx, t, P[0].px - c * 0.6 * us / z, P[0].py - q * 0.6 * us / z, a, z, ox, oy, us, al);
    }
    ctx.restore(); return true;
  };

  // ---------------------------------------------------------------- stations
  // ctx in art pixels; E: the end of a track (src/06s_schiene.js); part 'u': the platforms, 'o': roofs over the trains
  const NEED = { halt: 8.7, bahnhof1: 9.2, bahnhof2: 10.2, bahnhof3: 12.4, gueter: 9.5 };
  function kindAt(E, kind) { const n = kind !== 'city' ? 'gueter' : E.lvl >= 15 ? 'bahnhof3' : E.lvl >= 7 ? 'bahnhof2' : E.lvl >= 3 ? 'bahnhof1' : 'halt'; return Math.min(E.st, E.T / 2) < NEED[n] ? (kind !== 'city' ? 'guek' : 'kurz') : n; }
  Z.station = function (ctx, E, kind, p, part) {
    if (E.bare || (!E.ux && !E.uy)) return true; // where there is little room before the next bend or the other end, the short kinds; what is still too long ends in the middle
    const room = Math.min(E.st, E.T / 2), n = kindAt(E, kind);
    const b = BN[n]; if (!b) return false;
    const t = ctx.getTransform(), k0 = t.a; let f = 0; while (f < 4 && (b.k >> (f + 1)) >= k0 * 0.98) f++; const cv = tinted(n + '.' + part, p, f); if (!cv) return false;
    const i = E.ux > 0 ? 0 : E.uy > 0 ? 1 : E.ux < 0 ? 2 : 3, S = b.c / b.k, C = b.c >> f, len = Math.max(4, room), keep = len < b.L ? Math.min(1, (S / 2 - b.hin + len) / S) : 1, kx = E.ux ? keep : 1, ky = E.uy ? keep : 1, sx = E.ux < 0 ? 1 - keep : 0, sy = E.uy < 0 ? 1 - keep : 0;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, (i % 2 + sx) * C, ((i >> 1) + sy) * C, C * kx, C * ky, E.x + E.ux * b.hin - S / 2 + sx * S, E.y + E.uy * b.hin - S / 2 + sy * S, S * kx, S * ky); return true;
  };

  // ---------------------------------------------------------------- the signs of the buildings
  const SIGNS = new Map(), LAST = new Map(); let signT = 0, signN = 0;
  // An emblem: a frame in the owner's colour with an edge that catches the light, dark glass in their colour, the sign in white.
  // sh(ctx, type, x, y, r): the outline of the kind; gl(ctx, x, y): its sign
  Z.sign = function (ctx, type, x, y, side, r, rim, p, built, sign, grey, sh, gl) {
    const d = Z.dpr, px = Math.round(side * d), id = type + (built ? '' : 'b') + (sign ? '' : 'o') + (grey ? 'g' : '') + '/' + p.r + ',' + p.g + ',' + p.b + '/' + d, key = id + '/' + px; let cv = SIGNS.get(key);
    if (!cv) {
      const now = performance.now(); if (now - signT > 12) { signT = now; signN = 0; }
      if (signN < 10 || !LAST.has(id)) { signN++; if (SIGNS.size > 1500) SIGNS.clear(); SIGNS.set(key, cv = emblem(type, px / d, r * px / d / side, rim * px / d / side, p, built, sign, grey, sh, gl, d)); LAST.set(id, cv); } else cv = LAST.get(id);   // (the zoom moves: the last size will do)
    }
    const w = cv.width / d * side * d / cv.side; ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, x - w / 2, y - w / 2, w, w);
  };
  function emblem(type, side, r, rim, p, built, sign, grey, sh, gl, d) {
    const pad = Math.max(3, side * 0.2), W = side + 2 * pad, cv = canvas(W * d, W * d), c = cv.getContext('2d'); cv.side = side * d; c.setTransform(d, 0, 0, d, cv.width / 2, cv.height / 2); c.lineJoin = 'round';
    let o = p; if (grey || !built) { const l = built ? Math.round(0.21 * p.r + 0.72 * p.g + 0.07 * p.b) : 158; o = { r: l, g: l, b: l }; }
    const lum = (0.3 * o.r + 0.59 * o.g + 0.11 * o.b) / 255, up = lum < 0.35 ? 0.24 : 0, col = { r: mix(o.r, 255, up), g: mix(o.g, 255, up), b: mix(o.b, 255, up) }, e = Math.max(1, rim * 0.55), ring = Math.max(1.6, rim * 1.15), R = r - e;
    c.save(); c.shadowColor = 'rgba(4,8,14,.6)'; c.shadowBlur = side * 0.13 * d; c.shadowOffsetX = side * 0.035 * d; c.shadowOffsetY = side * 0.07 * d; sh(c, type, 0, 0, R); c.lineWidth = 2 * e; c.strokeStyle = '#0a0f16'; c.fillStyle = '#0a0f16'; c.stroke(); c.fill(); c.restore();
    const L = c.createLinearGradient(-R * 0.6, -R, R * 0.6, R); L.addColorStop(0, rgb(col, 255, 0.72)); L.addColorStop(0.3, rgb(col, 255, 0.28)); L.addColorStop(0.62, rgb(col, 255, 0.06)); L.addColorStop(1, rgb(col, 0, 0.34)); sh(c, type, 0, 0, R); c.fillStyle = L; c.fill();
    if (!sign) return cv;
    const I = (type === 1 ? R : R) - ring * (type === 3 ? 2 : type > 3 && type < 5 ? 1.35 : 1.1), y0 = type === 3 ? 0.15 * (R - I) * 0.4 : 0; c.save(); sh(c, type, 0, y0, I);
    const B = c.createLinearGradient(0, -I, 0, I); B.addColorStop(0, rgb(col, 10, 0.34)); B.addColorStop(1, rgb(col, 8, 0.7)); c.fillStyle = B; c.fill(); c.clip();
    c.lineWidth = Math.max(1, rim * 0.7); c.strokeStyle = 'rgba(0,0,0,.45)'; c.save(); c.translate(0, rim * 0.18); sh(c, type, 0, y0, I); c.stroke(); c.restore();   // the glass lies deeper than its frame
    const H = c.createLinearGradient(0, -I, 0, I * 0.15); H.addColorStop(0, 'rgba(255,255,255,.26)'); H.addColorStop(1, 'rgba(255,255,255,.03)'); c.fillStyle = H; c.beginPath(); c.ellipse(-I * 0.1, -I * 0.95, I * 1.5, I * 0.95, 0, 0, TAU); c.fill(); c.restore();
    c.save(); c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = side * 0.05 * d; c.shadowOffsetY = side * 0.022 * d; c.fillStyle = '#fff'; gl(c, 0, 0); c.restore(); return cv;
  }
  // the level above a sign: a small dark plate with the number
  const TAGS = new Map();
  Z.level = function (ctx, n, x, y, s, fsMin) {
    const d = Z.dpr, fs = Math.round(Math.max(fsMin || 10, s * 0.29)), key = n + '/' + fs + '/' + d; let cv = TAGS.get(key);
    if (!cv) {
      if (TAGS.size > 900) TAGS.clear(); cv = canvas(1, 1); let c = cv.getContext('2d'); const f = '700 ' + fs + 'px ' + FONT, t = String(n); c.font = f; const w = c.measureText(t).width, h = fs * 1.08, W = Math.max(h, w + fs * 0.62), P = 4; cv.width = Math.ceil((W + 2 * P) * d); cv.height = Math.ceil((h + 2 * P) * d); c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, cv.width / 2, cv.height / 2);
      c.save(); c.shadowColor = 'rgba(4,8,14,.55)'; c.shadowBlur = 3 * d; c.shadowOffsetY = d; c.beginPath(); c.roundRect(-W / 2, -h / 2, W, h, h * 0.32); const q = c.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, '#263241'); q.addColorStop(1, '#0d141d'); c.fillStyle = q; c.fill(); c.restore();
      c.beginPath(); c.roundRect(-W / 2 + 0.5, -h / 2 + 0.5, W - 1, h - 1, h * 0.3); c.lineWidth = 1; c.strokeStyle = 'rgba(214,226,240,.38)'; c.stroke(); c.font = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(t, 0, fs * 0.06); TAGS.set(key, cv);
    }
    const w = cv.width / d, h = cv.height / d; ctx.drawImage(cv, Math.round((x - w / 2) * d) / d, Math.round((y - s * 0.47 - fs * 0.42 - h / 2) * d) / d, w, h);
  };

  // ---------------------------------------------------------------- names of countries
  const spaced = function (c, v) { if ('letterSpacing' in c) c.letterSpacing = v; }, NAMES = new Map();
  Z.nameSize = function (fs) { return clamp(fs * 0.6, 12, 34); };
  Z.nameFont = function (fs) { return '700 ' + fs + 'px ' + FONT; };
  Z.nameText = function (s) { return s.toLocaleUpperCase('de-CH'); };
  Z.nameWidth = function (ctx, s, fs) { spaced(ctx, (fs * 0.09).toFixed(1) + 'px'); const w = ctx.measureText(Z.nameText(s)).width - fs * 0.09; spaced(ctx, '0px'); return w; };
  // text once on a canvas with its soft shadow; (x, y) the middle
  Z.name = function (ctx, label, x, y, fs, w, tone, p) {
    const d = Z.dpr, key = label + '/' + fs + '/' + tone + '/' + d + '/' + p.id; let cv = NAMES.get(key);
    if (!cv) {
      if (NAMES.size > 500) NAMES.clear(); const P = Math.ceil(fs * 0.5) + 2, W = w + 2 * P, H = fs * 1.2 + 2 * P; cv = canvas(W * d, H * d); const c = cv.getContext('2d'), T = Z.nameText(label); c.setTransform(d, 0, 0, d, 0, 0); c.font = Z.nameFont(fs); spaced(c, (fs * 0.09).toFixed(1) + 'px'); c.textBaseline = 'middle'; c.lineJoin = 'round'; const X = P, Y = H / 2 + fs * 0.05;
      c.save(); c.shadowColor = 'rgba(6,11,18,.85)'; c.shadowBlur = fs * 0.32 * d; c.shadowOffsetY = fs * 0.05 * d; c.lineWidth = Math.max(1.8, fs * 0.13); c.strokeStyle = 'rgba(9,15,23,.78)'; c.strokeText(T, X, Y); c.restore(); c.lineWidth = Math.max(1.8, fs * 0.13); c.strokeStyle = 'rgba(9,15,23,.7)'; c.strokeText(T, X, Y);
      const q = c.createLinearGradient(0, Y - fs * 0.38, 0, Y + fs * 0.38), a = { foe: ['#ffd8d0', '#ff8f7d'], ally: ['#e6ffe2', '#9ed98a'], me: ['#ffffff', '#ffe9b0'], bot: ['#dbe3ec', '#aab6c4'], nation: ['#ffffff', '#d5dfea'] }[tone]; q.addColorStop(0, a[0]); q.addColorStop(1, a[1]); c.fillStyle = q; c.fillText(T, X, Y); NAMES.set(key, cv);
    }
    ctx.imageSmoothingEnabled = true; const cw = cv.width / d, ch = cv.height / d; ctx.drawImage(cv, Math.round((x - cw / 2) * d) / d, Math.round((y - ch / 2) * d) / d, cw, ch);
  };
  // under it: a thin line in the colour of the country that fades out at both ends
  const RULE = new Map();
  Z.rule = function (ctx, p, x, y, w) { const k = p.r + ',' + p.g + ',' + p.b; let cv = RULE.get(k); if (!cv) { cv = canvas(128, 1); const c = cv.getContext('2d'), q = c.createLinearGradient(0, 0, 128, 0), l = [p.r, p.g, p.b].map(function (v) { return mix(v, 255, 0.3); }).join(','); q.addColorStop(0, 'rgba(' + l + ',0)'); q.addColorStop(0.25, 'rgb(' + l + ')'); q.addColorStop(0.75, 'rgb(' + l + ')'); q.addColorStop(1, 'rgba(' + l + ',0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 1); RULE.set(k, cv); } ctx.drawImage(cv, x - w / 2, y, w, 2); };

  // ---------------------------------------------------------------- attack arrows
  const ARR = new Map();
  // the body: from nothing at its tail to full colour at its head; the origin in the middle, it points to +x
  function arrow(col, r, d) {
    const key = col + '/' + r + '/' + d; let cv = ARR.get(key); if (cv) return cv; if (ARR.size > 80) ARR.clear(); const L = r * 6.6, H = r * 3.7, P = r * 1.4; cv = canvas((L + 2 * P) * d, (H + 2 * P) * d); const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, cv.width / 2, cv.height / 2);
    const path = function () { c.beginPath(); c.moveTo(-L / 2, -r * 0.12); c.quadraticCurveTo(-r * 0.4, -r * 0.3, r * 1.3, -r * 0.74); c.lineTo(r * 0.8, -r * 1.6); c.quadraticCurveTo(r * 2, -r * 0.7, L / 2, 0); c.quadraticCurveTo(r * 2, r * 0.7, r * 0.8, r * 1.6); c.lineTo(r * 1.3, r * 0.74); c.quadraticCurveTo(-r * 0.4, r * 0.3, -L / 2, r * 0.12); c.closePath(); };
    const fade = function (a, s) { const q = c.createLinearGradient(-L / 2, 0, L / 2, 0), m = /(\d+),(\d+),(\d+)/.exec(a), t = 'rgba(' + m[1] + ',' + m[2] + ',' + m[3] + ','; q.addColorStop(0, t + '0)'); q.addColorStop(0.55, t + 0.85 * s + ')'); q.addColorStop(1, t + s + ')'); return q; };
    const v = col.split(',').map(Number), hell = v.map(function (q) { return mix(q, 255, 0.45); }).join(','), dark = v.map(function (q) { return mix(q, 0, 0.35); }).join(','); c.lineJoin = 'round';
    c.save(); c.shadowColor = 'rgba(' + col + ',.9)'; c.shadowBlur = r * 1.5 * d; path(); c.fillStyle = fade(dark, 0.9); c.fill(); c.restore(); c.save(); path(); c.lineWidth = r * 0.42; c.strokeStyle = fade('8,12,18', 0.8); c.stroke(); c.restore();
    path(); const q = c.createLinearGradient(0, -r * 1.5, 0, r * 1.5); q.addColorStop(0, 'rgb(' + hell + ')'); q.addColorStop(0.5, 'rgb(' + col + ')'); q.addColorStop(1, 'rgb(' + dark + ')'); c.save(); c.clip(); const u = canvas(cv.width, cv.height), b = u.getContext('2d'); b.setTransform(d, 0, 0, d, cv.width / 2, cv.height / 2); b.fillStyle = q; b.fillRect(-L, -H, 2 * L, 2 * H); b.globalCompositeOperation = 'destination-in'; b.fillStyle = fade('0,0,0', 1); b.fillRect(-L, -H, 2 * L, 2 * H); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(u, 0, 0); c.restore();
    path(); c.lineWidth = Math.max(0.8, r * 0.1); c.strokeStyle = fade('255,255,255', 0.5); c.stroke(); ARR.set(key, cv); return cv;
  }
  // ctx stands at the place and looks along the attack; k 0 to 1: how far it has come in; go 0 to 1: its beat
  Z.arrow = function (ctx, col, r, k, go) {
    const d = Z.dpr, cv = arrow(col, Math.round(r), d), w = cv.width / d, h = cv.height / d, push = Math.sin(go * TAU) * r * 0.16; ctx.globalAlpha = k * 0.9; ctx.globalCompositeOperation = 'hard-light'; ctx.drawImage(cv, -w / 2 + push, -h / 2, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k * 0.42; ctx.drawImage(cv, -w / 2 + push, -h / 2, w, h);   // (the grass shows through: painted on the ground, not stuck on)
   
    ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const f = (go + i / 3) % 1, X = (-1.9 + f * 4.3) * r + push, s = r * (0.12 + 0.4 * f), al = k * Math.min(1, 1.6 * Math.sin(Math.PI * f)) * 0.9; if (al < 0.04) continue; ctx.globalAlpha = al; ctx.lineWidth = r * (0.12 + 0.12 * f); ctx.beginPath(); ctx.moveTo(X - s * 0.6, -s); ctx.lineTo(X + s * 0.4, 0); ctx.lineTo(X - s * 0.6, s); ctx.stroke(); }
  };
  // the plate of an attack: dark glass with a bar in the colour of the opponent
  const PLATE = new Map();
  Z.plate = function (ctx, x, y, w, h, inc, p) {
    const d = Z.dpr, k = Math.ceil(w) + '/' + inc + '/' + (p ? p.r + ',' + p.g + ',' + p.b : '') + '/' + d; let cv = PLATE.get(k);
    if (!cv) {
      if (PLATE.size > 200) PLATE.clear(); const W = Math.ceil(w); cv = canvas((W + 16) * d, (h + 16) * d); const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 8 * d, 8 * d); c.save(); c.shadowColor = 'rgba(3,7,12,.6)'; c.shadowBlur = 6 * d; c.shadowOffsetY = 2 * d; c.beginPath(); c.roundRect(0, 0, W, h, 5); const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, inc ? '#b3281c' : '#26323f'); q.addColorStop(0.5, inc ? '#8f1b12' : '#17202b'); q.addColorStop(1, inc ? '#6d120b' : '#0e151d'); c.fillStyle = q; c.fill(); c.restore();
      c.save(); c.beginPath(); c.roundRect(0, 0, W, h, 5); c.clip(); if (p) { c.fillStyle = rgb(p, 255, 0.12); c.fillRect(0, 0, 4, h); } c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(0, 0, W, h * 0.45); c.restore(); c.beginPath(); c.roundRect(0.5, 0.5, W - 1, h - 1, 4.5); c.lineWidth = 1; c.strokeStyle = inc ? 'rgba(255,186,176,.75)' : 'rgba(206,220,236,.42)'; c.stroke(); PLATE.set(k, cv);
    }
    ctx.drawImage(cv, x - 8, y - 8, cv.width / d, cv.height / d);
  };
})();
