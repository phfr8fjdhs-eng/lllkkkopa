// Pixel version, «Rework» (25.12.2026, Lenno: six reference pictures, «this is the style»): everything seen
// strictly from above, clear flat colours, long soft violet shadows to the lower right, the owner's colour
// as the accent. This file is the painter and the parts; the places made of them (towns, ports, airfields …)
// stand in 06o_orte.js, their canvases, moving things and the switch in 06p_rework.js.
//
// A picture is a buffer of colours and a buffer of heights. A part is laid down with its height; at the end
// one pass throws the shadows from the heights and lights the edges, so every shadow of the map falls the
// same way, however a part (or the whole port) is turned. No canvas in here: runs in node as well
// (test/oben.js). Only looks: nothing here changes the game.
G.OBEN_FNS = [];   // these two files as functions, so the workers of 06p_rework.js get their text
G.OBEN_FNS.push(function () {
  'use strict';
  const G = globalThis.G, O = G.Oben = {};
  const SP = O.SP = 4;              // pixels of a picture per art pixel of the landscape
  const OWN = O.OWN = 0x1000000;    // a colour from here on: the owner's, OWN + 128 pure, more lighter, less darker
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  // a colour lighter (t > 0) or darker (t < 0), the owner's too
  function tone(c, t) {
    if (c >= OWN) return OWN + clamp(Math.round(c - OWN + t * 128), 1, 255);
    const r = c >> 16, g = c >> 8 & 255, b = c & 255, q = t > 0 ? 255 : 0, k = Math.abs(t);
    return (Math.round(r + (q - r) * k) << 16) | (Math.round(g + (q - g) * k) << 8) | Math.round(b + (q - b) * k);
  }
  function mix(a, b, t) {
    if (a >= OWN || b >= OWN) return t < 0.5 ? a : b;
    const f = (s) => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * t);
    return (f(16) << 16) | (f(8) << 8) | f(0);
  }
  // chance from a seed: the same picture every time
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function hash(x, y, k) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function noise(x, y, k) { const x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (i, j) => hash(x0 + i, y0 + j, k); return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b; }
  O.tone = tone; O.mix = mix; O.rng = rng; O.hash = hash; O.noise = noise;

  const K = O.K = {
    conc: 0xc9c9c6, conc2: 0xb4bab7, concD: 0x9fa4a6, asph: 0x4c4c5a, asph2: 0x6e6e7c, white: 0xf4f3ec, yel: 0xecbb3c, red: 0xd84a34, black: 0x2b2c38,
    steel: 0x94a0b2, steelD: 0x67748a, steelL: 0xc2cad4, olive: 0x7f8d4a, oliveD: 0x5b6838, oliveL: 0x9dab63, glass: 0xa4d8e6, glassD: 0x4f86a6, navy: 0x3a4157,
    roofR: 0xd6532f, roofO: 0xe06a38, roofB: 0x84483a, roofS: 0x56627e, roofT: 0x4aa58c, wood: 0x9b6a42, woodD: 0x74492f, cream: 0xf2ead6,
    grass: 0x83b95b, grassD: 0x72a850, grassL: 0x98c96d, sand: 0xdfbd80, sandD: 0xcfa868, sandL: 0xebcf98, snow: 0xe6ecf5, snowD: 0xcfd9e8, snowL: 0xf8fafd,
    water: 0x62b4cc, waterD: 0x4a95b9, waterL: 0x9ad8dc, tr0: 0x1f5a41, tr1: 0x31814a, tr2: 0x55ab55, tr3: 0x82cb68, hull: 0x8b97a8, hullD: 0x68758a, hullL: 0xb3bdc9, sub: 0x3b404f, subL: 0x565d6e
  };
  const OWNER = OWN + 128;

  // ---------------------------------------------------------------- the painter
  function P(w, h) {
    this.w = w; this.h = h; this.cx = w >> 1; this.cy = h >> 1;
    this.C = new Int32Array(w * h).fill(-1); this.Z = new Float32Array(w * h); this.occ = new Uint8Array(w * h);
    this.A = new Uint8Array(w * h).fill(255); this.pa = this.ink = 255;   // how much of it covers the land; pa: a colour function may set it for its pixel; under 255 it is land (lawn, soil, trees) and takes the realm's tint as the map does
    this.mx = this.my = 1; this.lc = -1;   // −1: the picture is turned over left to right (or top to bottom) at the end (p.flip); lc: the colour of the land there
    this.a = 1; this.b = 0; this.tx = this.cx; this.ty = this.cy;   // the turn (cos, sin) and the place
    this.st = []; this.k = 1;   // k: painted k times as fine (O.unit)
  }
  O.P = P;
  const p = P.prototype;
  // everything painted in fn stands at (x, y), turned by ang
  p.at = function (x, y, ang, fn) {
    const a = this.a, b = this.b, tx = this.tx, ty = this.ty, c = Math.cos(ang), s = Math.sin(ang);
    this.tx = tx + a * x - b * y; this.ty = ty + b * x + a * y; this.a = a * c - b * s; this.b = b * c + a * s;
    if (Math.abs(this.a) < 1e-9) this.a = 0; if (Math.abs(this.b) < 1e-9) this.b = 0;
    fn(); this.a = a; this.b = b; this.tx = tx; this.ty = ty;
    return this;
  };
  // how much a side whose normal in the part's frame is (nx, ny) faces the light, −1 to 1
  p.lit = function (nx, ny) { const x = this.a * nx - this.b * ny, y = this.b * nx + this.a * ny; return -(x * this.mx + y * this.my) * 0.7071 / this.k; };
  // turned over, for a place whose layout is mirrored: the light in it is already right (lit, disc)
  p.flip = function () {
    const w = this.w, h = this.h, H = this.mx < 0; if (!H && this.my > 0) return;
    for (const B of [this.C, this.Z, this.A, this.occ]) for (let y = 0; y < (H ? h : h >> 1); y++) for (let x = 0; x < (H ? w >> 1 : w); x++) { const i = y * w + x, j = H ? y * w + w - 1 - x : (h - 1 - y) * w + x, t = B[i]; B[i] = B[j]; B[j] = t; }
    this.mx = this.my = 1;
  };
  // a colour of the ground as the land there has it, k of the way
  p.tint = function (c, k) { return this.lc < 0 ? c : mix(c, this.lc, k); };
  p.X = function (x, y) { return this.tx + this.a * x - this.b * y; };
  p.Y = function (x, y) { return this.ty + this.b * x + this.a * y; };
  const XS = new Float64Array(64);
  // a shape (corners in the part's frame), colour or a function (x, y in the frame) → colour (−1: none), its height
  p.poly = function (pts, col, z, o) {
    const n = pts.length >> 1, w = this.w, h = this.h, C = this.C, Z = this.Z, f = typeof col === 'function', px = [], py = [];
    let y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) { const X = this.X(pts[2 * i], pts[2 * i + 1]), Y = this.Y(pts[2 * i], pts[2 * i + 1]); px.push(X); py.push(Y); if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    const zf = typeof z === 'function', K0 = this.k, k2 = K0 * K0, zz = zf ? 0 : (z || 0) * K0, keep = o && o.occ, over = !(o && o.under);
    for (let y = Math.max(0, Math.ceil(y0 - 0.5)); y <= Math.min(h - 1, Math.floor(y1 - 0.5 + 1e-6)); y++) {
      const yc = y + 0.5; let m = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) if ((py[i] <= yc) !== (py[j] <= yc)) { let x = px[i] + (yc - py[i]) / (py[j] - py[i]) * (px[j] - px[i]), k = m++; while (k > 0 && XS[k - 1] > x) { XS[k] = XS[k - 1]; k--; } XS[k] = x; }
      for (let k = 0; k + 1 < m; k += 2) for (let x = Math.max(0, Math.ceil(XS[k] - 0.5)); x < Math.min(w, XS[k + 1] - 0.5); x++) {
        const i = y * w + x; let c = col, u = 0, v = 0;
        if (f || zf) { const dx = x + 0.5 - this.tx, dy = yc - this.ty; u = (this.a * dx + this.b * dy) / k2; v = (this.a * dy - this.b * dx) / k2; }
        if (!over && C[i] >= 0) continue;
        this.pa = this.ink; if (f) { c = col(u, v); if (c < 0) continue; }
        C[i] = c; this.A[i] = this.pa; Z[i] = zf ? z(u, v) * K0 : zz; if (keep) this.occ[i] = keep;
      }
    }
    return this;
  };
  p.rect = function (x, y, w, h, col, z, o) { return this.poly([x, y, x + w, y, x + w, y + h, x, y + h], col, z, o); };
  p.disc = function (x, y, r, col, z, o) {
    const X = this.X(x, y), Y = this.Y(x, y), w = this.w, f = typeof col === 'function', zf = typeof z === 'function', K0 = this.k, mx = this.mx / K0, my = this.my / K0; r *= K0;
    for (let yy = Math.max(0, Math.floor(Y - r)); yy <= Math.min(this.h - 1, Y + r); yy++) for (let xx = Math.max(0, Math.floor(X - r)); xx <= Math.min(w - 1, X + r); xx++) {
      const dx = xx + 0.5 - X, dy = yy + 0.5 - Y, d = dx * dx + dy * dy; if (d > r * r) continue;
      this.pa = this.ink; const i = yy * w + xx, c = f ? col(dx * mx, dy * my, Math.sqrt(d) / K0) : col; if (c < 0) continue;   // (dx, dy on the screen, not turned)
      this.C[i] = c; this.A[i] = this.pa; this.Z[i] = zf ? z(dx * mx, dy * my, Math.sqrt(d) / K0) * K0 : (z || 0) * K0; if (o && o.occ) this.occ[i] = o.occ;
    }
    return this;
  };
  p.ring = function (x, y, r0, r1, col, z, o) { const f = typeof col === 'function'; return this.disc(x, y, r1, (dx, dy, d) => d < r0 ? -1 : f ? col(dx, dy, d) : col, z, o); };
  p.line = function (x0, y0, x1, y1, w, col, z, o) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
    return this.poly([x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny], col, z, o);
  };
  p.dash = function (x0, y0, x1, y1, w, col, on, off, z) { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l; for (let t = 0; t < l; t += on + off) { const e = Math.min(l, t + on); this.line(x0 + ux * t, y0 + uy * t, x0 + ux * e, y0 + uy * e, w, col, z); } return this; };
  // is the turned rectangle free (sampled every 2 pixels); mark: take it
  p.free = function (x, y, w, h, ang, pad) {
    const c = Math.cos(ang || 0), s = Math.sin(ang || 0), q = pad || 0;
    for (let v = -h / 2 - q; v <= h / 2 + q; v += Math.min(2, h / 2 + q)) for (let u = -w / 2 - q; u <= w / 2 + q; u += Math.min(2, w / 2 + q)) {
      const X = Math.floor(this.X(x + c * u - s * v, y + s * u + c * v)), Y = Math.floor(this.Y(x + c * u - s * v, y + s * u + c * v));
      if (X < 2 || Y < 2 || X >= this.w - 6 || Y >= this.h - 6 || this.occ[Y * this.w + X] || this.Z[Y * this.w + X] > 0.6) return false;
    }
    return true;
  };
  // is the turned rectangle all free paving
  p.paved = function (x, y, w, h) { for (let v = -h / 2; v <= h / 2; v += 2) for (let u = -w / 2; u <= w / 2; u += 2) { const X = Math.floor(this.X(x + u, y + v)), Y = Math.floor(this.Y(x + u, y + v)); if (X < 0 || Y < 0 || X >= this.w || Y >= this.h || this.occ[Y * this.w + X] !== 3 || this.Z[Y * this.w + X] > 0.4) return false; } return true; };
  p.take = function (x, y, w, h, ang) {
    const c = Math.cos(ang || 0), s = Math.sin(ang || 0);
    for (let v = -h / 2; v <= h / 2; v += 0.7) for (let u = -w / 2; u <= w / 2; u += 0.7) { const X = Math.floor(this.X(x + c * u - s * v, y + s * u + c * v)), Y = Math.floor(this.Y(x + c * u - s * v, y + s * u + c * v)); if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.occ[Y * this.w + X] = 1; }
  };
  // The end: edges lit, shadows thrown. rgb: the owner's colour. o.flat: no shadow on the ground (things
  // that move, their shadow is drawn apart). Returns the pixels (RGBA in a Uint32Array).
  p.finish = function (rgb, o) {
    const w = this.w, h = this.h, C = this.C, Z = this.Z, out = new Uint32Array(w * h), S = new Float32Array(w * h), flat = o && o.flat, fill = o && o.fill || 0;
    let r = 139, g = 148, b = 158; if (rgb) { const y = (rgb[0] + rgb[1] + rgb[2]) / 3; r = y + (rgb[0] - y) * 0.92; g = y + (rgb[1] - y) * 0.92; b = y + (rgb[2] - y) * 0.92; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, c = C[i], z = Z[i];
      let s = 0; if (x && y) { const j = i - w - 1; s = Math.max(S[j], Z[j]) - 1; if (s < 0) s = 0; }
      S[i] = s;
      const dark = s > z + 0.4;
      if (c < 0) { if (dark && !flat) out[i] = (0x6a << 24) | (0x3e << 16) | (0x18 << 8) | 0x1c; continue; }
      let R, Gr, B;
      if (c >= OWN) { const q = c - OWN, k = q >= 128 ? (q - 128) / 127 : (128 - q) / 128, t = q >= 128 ? 255 : 0, t2 = q >= 128 ? 255 : 24; R = r + (t - r) * k; Gr = g + (t - g) * k; B = b + (t2 - b) * k; }
      else { R = c >> 16; Gr = c >> 8 & 255; B = c & 255; }
      if (fill && this.A[i] < 255) { R += (rgb[0] - R) * fill; Gr += (rgb[1] - Gr) * fill; B += (rgb[2] - B) * fill; }
      let m = 1;
      if (z > 1) { const zs = y < h - 1 ? Z[i + w] : 0, ze = x < w - 1 ? Z[i + 1] : 0, zn = y ? Z[i - w] : 0, zw = x ? Z[i - 1] : 0; if (z - zs > 1.6 || z - ze > 1.6) m = 0.8; else if (z - zn > 1.6 || z - zw > 1.6) m = 1.13; }
      if (dark) { R *= 0.56; Gr *= 0.56; B *= 0.72; }
      R = Math.min(255, R * m); Gr = Math.min(255, Gr * m); B = Math.min(255, B * m);
      const al = this.A[i]; out[i] = ((dark && al < 0x6a ? 0x6a : al) << 24) | (B << 16) | (Gr << 8) | R;
    }
    return out;
  };

  // ---------------------------------------------------------------- parts: ground
  p.conc = function (x, y, w, h, grid, col) {
    const c = this.tint(col || K.conc, 0.1), l = col ? tone(col, -0.08) : K.conc2, g = grid || 16;
    this.rect(x, y, w, h, (u, v) => { const a = Math.floor(u - x), b = Math.floor(v - y); if (a % g === g - 1 || b % g === g - 1) return l; const q = hash(a, b, 7); return q < 0.012 ? tone(c, -0.07) : q > 0.988 ? tone(c, 0.12) : c; }, 0, { occ: 3 });   // (3: paved and free, see lots in 06o_orte.js)
  };
  // a road along points; w wide; dashed in the middle
  p.road = function (pts, w, o) {
    o = o || {}; const col = o.col || K.asph, rim = o.rim === undefined ? 0xb9b7b0 : o.rim, n = pts.length;
    const run = (ww, c, oc) => { for (let i = 0; i + 3 < n; i += 2) { this.line(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], ww, c, 0, oc); if (i + 5 < n) this.disc(pts[i + 2], pts[i + 3], ww / 2, c, 0, oc); } };
    if (rim >= 0) run(w + 2, rim, { occ: 1 }); run(w, col, { occ: 1 });
    if (o.dash !== false) { let d = 0; for (let i = 0; i + 3 < n; i += 2) { const dx = pts[i + 2] - pts[i], dy = pts[i + 3] - pts[i + 1], l = Math.hypot(dx, dy); for (let t = 0; t < l; t++) if ((d + t) % 6 < 3) this.rect(pts[i] + dx * t / l - 0.5, pts[i + 1] + dy * t / l - 0.5, 1, 1, K.white, 0); d += l; } }
  };
  p.arcRoad = function (r, w, o, a0, a1) { const q = []; a0 = a0 || 0; a1 = a1 === undefined ? TAU : a1; const n = Math.max(12, Math.round(r * (a1 - a0) / 5)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; q.push(Math.cos(a) * r, Math.sin(a) * r); } this.road(q, w, o); return q; };

  // ---------------------------------------------------------------- parts: green
  p.tree = function (x, y, r, kind) {
    const X = Math.round(x), Y = Math.round(y); kind = kind || this.land || 0;   // land: 1 desert (palms), 2 snow
    if (kind === 1) {   // a palm: a star of fronds
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + hash(X, Y, 3), c = Math.cos(a), s = Math.sin(a); this.line(X, Y, X + c * r * 1.3, Y + s * r * 1.3, 1.5, -(c + s) > 0 ? K.tr2 : K.tr1, r); this.rect(X + c * r - 0.5, Y + s * r - 0.5, 1, 1, -(c + s) > 0 ? K.tr3 : K.tr0, r); }
      this.rect(X - 0.5, Y - 0.5, 1, 1, K.wood, r + 1); return;
    }
    const ink = this.ink; this.ink = 254;
    const cs = kind === 2 ? [0x2b5f57, 0x4d8a7c, 0xa8c9c8, 0xf2f7fb] : this.trs ? this.trs : hash(X, Y, 5) < 0.4 ? [0x1b4f3c, 0x286f45, 0x42934f, 0x66b55a] : [K.tr0, K.tr1, K.tr2, K.tr3];
    this.disc(X, Y, r, (dx, dy, d) => { const q = -(dx + dy) / r * 0.7 + (hash(X + dx, Y + dy, 9) - 0.5) * 0.7; return q > 0.62 ? cs[3] : q > 0.12 ? cs[2] : q > -0.5 ? cs[1] : cs[0]; }, (dx, dy, d) => 1.5 + r * (1 - d / r * 0.5)); this.ink = ink;
  };
  p.trees = function (n, x0, y0, x1, y1, seed, kind, r) { if (this.wild) return; const q = rng(seed); for (let i = 0; i < n; i++) { const x = x0 + q() * (x1 - x0), y = y0 + q() * (y1 - y0), s = (r || 3.4) * (0.75 + q() * 0.5); if (this.free(x, y, s * 1.4, s * 1.4, 0, 0)) this.tree(x, y, s, kind); } };

  // ---------------------------------------------------------------- parts: roofs (x, y the middle, w along, h across)
  p.flat = function (x, y, w, h, z, col, o) {   // a flat roof with a parapet
    o = o || {}; const rim = o.rim || tone(col, 0.35);
    this.rect(x - w / 2, y - h / 2, w, h, rim, z); if (w > 4 && h > 4) this.rect(x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, col, z - 1.2);
  };
  // a saddle roof, the ridge along x; ribs: lines down the slope every so many pixels
  p.gable = function (x, y, w, h, z, col, ribs) {
    const up = this.lit(0, -1) * 0.2, dn = this.lit(0, 1) * 0.26, a = tone(col, up), b = tone(col, dn), r = ribs || 0;
    this.rect(x - w / 2, y - h / 2, w, h, (u, v) => { const t = v - y, c = t < 0 ? a : b, k = Math.floor(u - x + 400); if (Math.abs(t) < 0.6) return tone(col, 0.22); return r ? (k % r === 0 ? tone(c, -0.12) : c) : (Math.floor(Math.abs(t)) % 3 === 2 ? tone(c, -0.1) : c); }, (u, v) => z + (h / 2 - Math.abs(v - y)) * 0.35);
  };
  // a roof with four sides
  p.hip = function (x, y, w, h, z, col) {
    const T = [tone(col, this.lit(0, -1) * 0.22), tone(col, this.lit(1, 0) * 0.24), tone(col, this.lit(0, 1) * 0.28), tone(col, this.lit(-1, 0) * 0.24)];
    this.rect(x - w / 2, y - h / 2, w, h, (u, v) => { const l = u - x + w / 2, r = x + w / 2 - u, t = v - y + h / 2, b = y + h / 2 - v, m = Math.min(l, r, t, b); return m === t ? T[0] : m === b ? T[2] : m === l ? T[3] : T[1]; }, (u, v) => z + Math.min(u - x + w / 2, x + w / 2 - u, v - y + h / 2, y + h / 2 - v) * 0.35);
  };
  // a barrel roof (a hangar, a hall), the axis along y, its door at +y
  p.hangar = function (x, y, w, h, z, col, door) {
    const s = this.lit(-1, 0);
    this.rect(x - w / 2, y - h / 2, w, h, (u) => { const t = (u - x) / (w / 2) * (s >= 0 ? 1 : -1), k = Math.floor(u - x + w / 2); let c = t < -0.55 ? tone(col, 0.1) : t < 0.05 ? tone(col, 0.02) : t < 0.5 ? tone(col, -0.1) : tone(col, -0.24); if (k % 5 === 0) c = tone(c, t < 0 ? 0.16 : -0.16); return c; }, (u) => z + 3 * (1 - Math.pow((u - x) / (w / 2), 2)));
    if (door !== false) this.rect(x - w / 2 + 1.5, y + h / 2, w - 3, 3, K.navy, z * 0.4);
  };
  p.dome = function (x, y, r, z, col) {
    this.disc(x, y, r, (dx, dy) => { const q = -(dx + dy) / r * 0.7; return q > 0.45 ? tone(col, 0.55) : q > 0 ? tone(col, 0.2) : q > -0.45 ? tone(col, -0.08) : tone(col, -0.28); }, (dx, dy, d) => z + Math.sqrt(Math.max(0, r * r - d * d)) * 0.8);
  };
  p.tank = function (x, y, r, z, col) { this.disc(x, y, r, (dx, dy, d) => d > r - 1.3 ? tone(col, 0.4) : dx + dy > r * 0.5 ? tone(col, -0.1) : col, z); this.rect(x - 0.5, y - 0.5, 1.5, 1.5, tone(col, -0.35), z); };
  p.chimney = function (x, y, r, z, col) { this.disc(x, y, r, tone(col, 0.2), z); this.disc(x, y, Math.max(0.8, r - 1.6), K.black, z - 2); };
  p.cone = function (x, y, r, z, col) { this.disc(x, y, r, (dx, dy) => { const q = -(dx + dy) / r * 0.7; return q > 0.3 ? tone(col, 0.25) : q > -0.3 ? col : tone(col, -0.3); }, (dx, dy, d) => z + (r - d) * 1.3); };
  // a hall with a saddle roof, windows along its lower side
  p.hall = function (x, y, w, h, z, col) { this.gable(x, y, w, h, z, col, 4); for (let i = 1; i < 4; i++) this.rect(x - w / 2 + i * w / 4 - 1.5, y + h * 0.2, 3, 2, K.glass, z + 1); };
  // a house: saddle roof, a chimney
  p.house = function (x, y, w, h, ang, col, z) { this.at(x, y, ang, () => { this.gable(0, 0, w, h, z || 3.5, col); if (w > 6) this.rect(w * 0.18, -h * 0.28, 1.6, 1.6, K.cream, (z || 3.5) + 3); }); };
  // a house of clay: flat, a light rim, sometimes a small dome or a hatch
  p.clay = function (x, y, w, h, ang, col, k) {
    this.at(x, y, ang, () => {
      this.flat(0, 0, w, h, 4, col, { rim: 0xf5ead2 });
      if (k < 0.22) this.dome(-w * 0.12, -h * 0.1, 2, 4, 0x2f9c97); else if (k < 0.6) this.rect(w * 0.02, -h * 0.25, w * 0.3, h * 0.35, tone(col, -0.18), 5.5); else if (k < 0.72) this.rect(-w * 0.25, -h * 0.2, 2, 2, 0x8f96a4, 6);
    });
  };
  // the roof of a tall house: parapet, plant on it, by its kind (0 plain, 1 glass, 2 helipad, 3 pool, 4 stepped, 5 the owner's)
  p.tower = function (x, y, w, h, z, col, k) {
    if (k === 1) { this.rect(x - w / 2, y - h / 2, w, h, tone(col, 0.4), z); this.rect(x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, (u, v) => { const a = Math.floor(u - x + 50), b = Math.floor(v - y + 50); return a % 4 === 0 || b % 4 === 0 ? tone(col, -0.18) : (a + b) % 7 < 2 ? tone(col, 0.35) : col; }, z - 1); this.rect(x - 2, y - 2, 4, 4, K.steelL, z + 3); return; }
    if (k === 4) { const n = 3; for (let i = 0; i < n; i++) this.flat(x, y, w * (1 - i * 0.27), h * (1 - i * 0.27), z * (0.6 + 0.2 * i), tone(col, i * 0.1)); this.rect(x - 0.7, y - 0.7, 1.4, 1.4, K.white, z + 9); return; }
    this.flat(x, y, w, h, z, k === 5 ? OWNER : col);
    if (k === 2) { this.pad(x, y, Math.min(w, h) * 0.36, z - 1); return; }
    if (k === 3) { this.rect(x - w * 0.28, y - h * 0.1, w * 0.56, h * 0.3, 0x58c4d6, z - 1.5); this.rect(x - w * 0.28, y - h * 0.32, w * 0.2, h * 0.14, K.steelL, z + 1); return; }
    this.rect(x - w * 0.3, y - h * 0.3, w * 0.28, h * 0.24, K.steelL, z + 1.5); this.rect(x + w * 0.08, y + h * 0.02, w * 0.2, h * 0.26, K.steelD, z + 1); if (w > 9) this.rect(x + w * 0.1, y - h * 0.3, 2, 2, K.white, z + 2);
  };
  // a high-rise (27.12.2026): only its roof is seen from above, its height is the length of its shadow. Kinds: 0 a
  // glass slab, 1 round, 2 with setbacks up to a mast, 3 turned a little with a crown, 4 twins with a bridge, 5 a cross,
  // 6 with a roof garden, 7 with a helipad, 8 an H, 9 the owner's; snow: white on the roof
  p.sky = function (x, y, w, h, z, col, k, snow) {
    const lit = tone(col, 0.32), lit2 = tone(col, 0.14), dk = tone(col, -0.2), m = Math.min(w, h), top = snow ? 0xeef3f9 : 0;
    const glass = (u, v) => { const a = Math.floor(u - x + 100), b = Math.floor(v - y + 100); return a % 5 === 0 || b % 5 === 0 ? dk : a + b < 200 ? lit2 : col; };
    const cap = (X, Y, W, H, zz, c) => { this.rect(X - W / 2, Y - H / 2, W, H, tone(c, 0.45), zz); this.rect(X - W / 2 + 1, Y - H / 2 + 1, W - 2, H - 2, top || tone(c, -0.1), zz - 0.8); };
    const mach = (X, Y, zz) => { this.rect(X - m * 0.16, Y - m * 0.16, m * 0.3, m * 0.2, K.steelL, zz + 2.2); this.rect(X + m * 0.02, Y + m * 0.1, m * 0.16, m * 0.14, K.steelD, zz + 1.4); };
    if (k === 1) { const r = m / 2; this.disc(x, y, r, lit, z); this.disc(x, y, r - 1, glass, z - 0.5); this.disc(x, y, r * 0.62, top || tone(col, 0.18), z + 1.2); this.disc(x, y, r * 0.26, K.steelL, z + 3); return; }
    if (k === 2) { cap(x, y, w, h, z * 0.55, col); cap(x, y, w * 0.72, h * 0.72, z * 0.8, tone(col, 0.1)); cap(x, y, w * 0.44, h * 0.44, z, tone(col, 0.25)); this.disc(x, y, 1.4, K.white, z + 7); return; }
    if (k === 3) { cap(x, y, w, h, z * 0.32, tone(col, -0.05)); this.at(x, y, 0.42, () => { const a = m * 0.72; cap(0, 0, a, a, z, col); this.poly([0, -a * 0.36, a * 0.36, 0, 0, a * 0.36, -a * 0.36, 0], tone(col, 0.4), z + 2.5); }); return; }
    if (k === 4) { const along = w >= h, a = along ? w * 0.36 : w * 0.8, b = along ? h * 0.8 : h * 0.36, d = m * 0.02 + (along ? w : h) * 0.27; for (const q of [-1, 1]) { const X = x + (along ? q * d : 0), Y = y + (along ? 0 : q * d), zz = z * (q > 0 ? 1 : 0.88); cap(X, Y, a, b, zz, col); this.rect(X - a / 2 + 1.6, Y - b / 2 + 1.6, a - 3.2, b - 3.2, snow ? top : glass, zz - 0.4); } if (along) this.rect(x - d, y - 1, 2 * d, 2, K.steelL, z * 0.6); else this.rect(x - 1, y - d, 2, 2 * d, K.steelL, z * 0.6); return; }
    if (k === 5) { cap(x, y, w, h * 0.42, z, col); cap(x, y, w * 0.42, h, z, col); this.rect(x - w * 0.21 + 1, y - h * 0.21 + 1, w * 0.42 - 2, h * 0.42 - 2, top || tone(col, 0.05), z); mach(x, y, z); return; }
    if (k === 8) { cap(x - w * 0.31, y, w * 0.36, h, z, col); cap(x + w * 0.31, y, w * 0.36, h, z, col); cap(x, y, w * 0.4, h * 0.3, z * 0.96, tone(col, 0.1)); return; }
    cap(x, y, w, h, z, k === 9 ? OWNER : col);
    if (k === 6) { this.rect(x - w * 0.34, y - h * 0.34, w * 0.68, h * 0.68, snow ? 0xd9e4ea : 0x6fae55, z - 0.6); this.rect(x - w * 0.3, y + h * 0.04, w * 0.36, h * 0.2, 0x58c4d6, z - 0.4); this.disc(x + w * 0.18, y - h * 0.16, 1.7, K.tr1, z + 1); return; }
    if (k === 7 && m > 9) { this.pad(x, y, m * 0.36, z - 0.6); return; }
    if (k !== 9 && !snow) this.rect(x - w / 2 + 1.6, y - h / 2 + 1.6, w - 3.2, h - 3.2, glass, z - 0.6);
    mach(x, y, z);
  };
  // ---------------------------------------------------------------- parts: signs on the ground, small things
  p.pad = function (x, y, r, z) { this.disc(x, y, r, K.asph, z || 0, { occ: 1 }); this.ring(x, y, r - 1.7, r - 0.5, K.yel, z || 0); const q = Math.max(1.5, r * 0.32); this.rect(x - q, y - q, 1.2, 2 * q, K.white, z || 0); this.rect(x + q - 1.2, y - q, 1.2, 2 * q, K.white, z || 0); this.rect(x - q, y - 0.6, 2 * q, 1.2, K.white, z || 0); };
  p.fence = function (x0, y0, x1, y1, gate) {   // posts round a yard; gate: half width of a gap in the lower side
    const f = (x, y) => this.rect(x, y, 1, 1, K.navy, 2);
    for (let x = x0; x <= x1; x += 3) { f(x, y0); if (!(gate && Math.abs(x) < gate)) f(x, y1); }
    for (let y = y0; y <= y1; y += 3) { f(x0, y); f(x1, y); }
    for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) if (!(gate && y === y1 && Math.abs(x) < gate) && (x - x0) % 3) this.rect(x, y, 1, 1, 0xa9adb8, 1.2);
    for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) if ((y - y0) % 3) this.rect(x, y, 1, 1, 0xa9adb8, 1.2);
  };
  p.guard = function (x, y, s) { this.hip(x, y, s || 7, s || 7, 9, OWNER); };   // a watch tower with the owner's roof
  p.car = function (x, y, ang, col) { this.at(x, y, ang, () => { this.rect(-2.5, -1.3, 5, 2.6, col, 1.6); this.rect(-0.6, -1.3, 1.5, 2.6, K.navy, 2); }); };
  p.truck = function (x, y, ang, col, len) { const l = len || 10; this.at(x, y, ang, () => { this.rect(-l / 2, -1.9, l * 0.72, 3.8, col, 3); this.rect(-l / 2, -0.4, l * 0.72, 0.9, tone(col, -0.15), 3); this.rect(l * 0.26, -1.8, l * 0.24, 3.6, K.white, 2.6); this.rect(l * 0.36, -1.5, 1.1, 3, K.navy, 2.8); }); };
  p.boxes = function (x, y, nx, ny, seed, cols, z) { const q = rng(seed), c = cols || [0x3e6fc4, 0x4f9a45, 0xc94b36, 0xd99a35, 0x8c93a3, OWNER]; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = 1 + Math.floor(q() * 3); const a = c[Math.floor(q() * c.length)]; this.rect(x + i * 8, y + j * 4, 7.2, 3.3, (u) => Math.floor(u) % 2 ? a : tone(a, -0.13), z || k * 2.4); } };
  p.sock = function (x, y) { this.rect(x, y, 1, 1, K.white, 6); this.poly([x + 1, y - 1, x + 7, y, x + 7, y + 1.4, x + 1, y + 2], (u) => Math.floor((u - x) / 2) % 2 ? K.white : K.roofO, 5); };
  p.sandbags = function (x, y, r, col) { const n = Math.round(r * 1.7); for (let i = 0; i < n; i++) { const a = i / n * TAU; this.disc(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.9, i % 2 ? tone(col, 0.12) : col, 3); } };

  // ---------------------------------------------------------------- parts: planes, nose at +x, s: length
  p.jet = function (x, y, ang, s, col, z) {
    const k = s / 20, c = col || K.steel, h = z === undefined ? 2.5 : z;
    this.at(x, y, ang, () => {
      const W = (sd, cc) => this.poly([3 * k, sd * 1.2 * k, -4 * k, sd * 7 * k, -6.4 * k, sd * 7 * k, -5 * k, sd * 1.2 * k], cc, h);
      W(-1, tone(c, this.lit(0, -1) * 0.12)); W(1, tone(c, this.lit(0, 1) * 0.12));
      for (const sd of [-1, 1]) { this.poly([-7 * k, sd * 1 * k, -10 * k, sd * 4.4 * k, -11 * k, sd * 4.4 * k, -10 * k, sd * 1 * k], tone(c, -0.12), h); this.rect(-6 * k, sd > 0 ? 4.8 * k : -7 * k, 2.6 * k, 2.2 * k, OWNER, h + 0.1); }
      this.poly([10 * k, 0, 6 * k, -1.2 * k, 2 * k, -1.9 * k, -9.5 * k, -1.8 * k, -9.5 * k, 1.8 * k, 2 * k, 1.9 * k, 6 * k, 1.2 * k], (u, v) => Math.abs(v) < 0.7 ? tone(c, 0.18) : c, h + 1);
      this.rect(3 * k, -0.9 * k, 3.4 * k, 1.8 * k, K.navy, h + 1.4); this.rect(-10.6 * k, -1.3 * k, 1.6 * k, 2.6 * k, K.black, h + 0.6);
    });
  };
  // four engines, straight wings (a transport or a heavy bomber of the old kind)
  p.prop = function (x, y, ang, s, col, z) {
    const k = s / 40, h = z === undefined ? 3 : z;
    this.at(x, y, ang, () => {
      for (const sd of [-1, 1]) { this.poly([5 * k, 0, 4 * k, sd * 22 * k, -1 * k, sd * 22 * k, -3 * k, 0], tone(col, this.lit(0, sd) * 0.12), h); this.rect(-0.6 * k, sd > 0 ? 17 * k : -20.5 * k, 3.6 * k, 3.5 * k, OWNER, h + 0.1); for (const e of [7, 13.5]) { this.rect(-1 * k, sd * e * k - 1.4 * k, 9 * k, 2.8 * k, tone(col, -0.35), h + 1); } this.poly([-15 * k, 0, -16 * k, sd * 7.5 * k, -19.5 * k, sd * 7.5 * k, -20 * k, 0], tone(col, -0.08), h); }
      this.poly([20 * k, 0, 17 * k, -2.4 * k, -14 * k, -2.2 * k, -20 * k, -0.8 * k, -20 * k, 0.8 * k, -14 * k, 2.2 * k, 17 * k, 2.4 * k], (u, v) => Math.abs(v) < 0.8 ? tone(col, 0.18) : col, h + 1.5); this.rect(14.5 * k, -1.6 * k, 2.6 * k, 3.2 * k, K.navy, h + 2);
    });
  };
  // a flying wing (B-2)
  p.wing = function (x, y, ang, s, z) {
    const k = s / 30, h = z === undefined ? 3 : z, c = 0x3b3f4d;
    this.at(x, y, ang, () => { this.poly([10 * k, 0, -9 * k, 26 * k, -13 * k, 24 * k, -6 * k, 15 * k, -11 * k, 9 * k, -7 * k, 4.5 * k, -12 * k, 0, -7 * k, -4.5 * k, -11 * k, -9 * k, -6 * k, -15 * k, -13 * k, -24 * k, -9 * k, -26 * k], c, h); this.poly([8 * k, 0, 1 * k, -4 * k, -7 * k, -3 * k, -7 * k, 3 * k, 1 * k, 4 * k], tone(c, 0.14), h + 1); this.rect(3 * k, -1.5 * k, 2.4 * k, 3 * k, 0x6f8fb0, h + 1.3); this.rect(-9 * k, 20 * k, 2 * k, 2.4 * k, OWNER, h + 0.1); this.rect(-9 * k, -22.4 * k, 2 * k, 2.4 * k, OWNER, h + 0.1); });
  };
  p.heli = function (x, y, ang, s, col, rotor, z) {
    const k = s / 20, h = z === undefined ? 3 : z;
    this.at(x, y, ang, () => { this.rect(-11 * k, -0.8 * k, 10 * k, 1.6 * k, tone(col, -0.1), h); this.rect(-12 * k, -2.4 * k, 1.6 * k, 4.8 * k, tone(col, -0.2), h); this.poly([7 * k, 0, 5 * k, -2.2 * k, -2 * k, -2.6 * k, -4 * k, -1 * k, -4 * k, 1 * k, -2 * k, 2.6 * k, 5 * k, 2.2 * k], col, h + 1); this.rect(3.6 * k, -1.7 * k, 2.4 * k, 3.4 * k, K.glassD, h + 1.2); this.rect(-2.4 * k, -2.5 * k, 1.8 * k, 5 * k, OWNER, h + 1.1); if (rotor !== false) for (const a of [0.5, 2.07]) { const c = Math.cos(a) * 10 * k, q = Math.sin(a) * 10 * k; this.line(-c, -q, c, q, 1, K.black, h + 3); } });
  };

  // ---------------------------------------------------------------- parts: weapons on the ground (after real ones)
  // a launcher truck: 8 wheels, a missile lying on it (an Iskander, a Topol): up 0..1 how far it is raised
  p.tel = function (x, y, ang, s, up, col) {
    const k = s / 24, c = col || K.olive;
    this.at(x, y, ang, () => {
      for (const w of [-9, -4.5, 3, 7.5]) { this.rect(w * k - 1.5 * k, -3.6 * k, 3 * k, 7.2 * k, K.black, 1); }
      this.rect(-12 * k, -2.9 * k, 24 * k, 5.8 * k, tone(c, -0.12), 3); this.rect(7 * k, -2.9 * k, 5 * k, 5.8 * k, c, 5); this.rect(9.6 * k, -2.4 * k, 1.5 * k, 4.8 * k, K.navy, 5.4);
      if (up === undefined || up < 0.05) { this.rect(-11.4 * k, -1.7 * k, 15 * k, 3.4 * k, (u, v) => v < 0 ? K.white : 0xd2d6d6, 6); this.poly([3.6 * k, -1.7 * k, 7 * k, 0, 3.6 * k, 1.7 * k], K.red, 6); this.rect(-7 * k, -1.7 * k, 1.4 * k, 3.4 * k, OWNER, 6.2); }
      else if (up < 5) { const l = (1 - up) * 15; this.rect(-11.4 * k, -1.7 * k, Math.max(3.4, l) * k, 3.4 * k, K.white, 6 + 14 * up); this.disc(-11.4 * k + Math.max(1.7, l) * k, 0, 1.6 * k, K.red, 7 + 16 * up); }
    });
  };
  // a launcher of a flak battery: a turntable on a trailer with n × 2 canisters (Patriot 2 × 2, S-400 2 × 2, NASAMS 3 × 2)
  p.launcher = function (x, y, ang, s, n, col) {
    const k = s / 20, c = col || K.olive;
    this.at(x, y, ang, () => {
      for (const sd of [-1, 1]) for (const e of [-6, 5]) this.line(e * k, 0, (e + (e < 0 ? -2 : 2)) * k, sd * 6 * k, 1.2 * k, tone(c, -0.3), 1);
      this.rect(-9 * k, -2.4 * k, 18 * k, 4.8 * k, tone(c, -0.15), 2.5); this.disc(0, 0, 3 * k, tone(c, -0.3), 3);
      const w = 1.75 * k; for (let i = 0; i < n * 2; i++) { const v = (i - n + 0.5) * w * 1.1; this.rect(-6 * k, v - w / 2, 12 * k, w, (u, q) => q < v ? tone(c, 0.3) : tone(c, 0.12), 7); this.rect(4.4 * k, v - w / 2, 1.6 * k, w, i % 2 ? OWNER : tone(OWNER, -0.2), 7.2); }
    });
  };
  // a flat radar on a truck (AN/MPQ-65, AN/TPY-2): the face towards +x
  p.flatRadar = function (x, y, ang, s, col) { const k = s / 20, c = col || K.olive; this.at(x, y, ang, () => { this.rect(-10 * k, -2.8 * k, 18 * k, 5.6 * k, tone(c, -0.1), 3); this.rect(-9 * k, -2 * k, 7 * k, 4 * k, c, 5); this.poly([1 * k, -5 * k, 4 * k, -5 * k, 4 * k, 5 * k, 1 * k, 5 * k], tone(c, 0.15), 9); this.rect(3.2 * k, -4.4 * k, 1.4 * k, 8.8 * k, K.navy, 9); this.rect(1.4 * k, -4.4 * k, 1 * k, 8.8 * k, OWNER, 9.2); }); };
  p.tankV = function (x, y, ang, s, col, tur, gun) {   // a battle tank
    const k = s / 16, c = col || K.olive;
    this.at(x, y, ang, () => {
      this.rect(-7 * k, -4.2 * k, 14 * k, 8.4 * k, K.black, 1.5); this.rect(-7 * k, -2.8 * k, 14 * k, 5.6 * k, c, 2.6); this.rect(-6.6 * k, -2 * k, 2.6 * k, 4 * k, tone(c, -0.25), 2.8);
      if (tur !== undefined) this.at(-0.5 * k, 0, tur, () => { if (gun !== false) this.rect(2 * k, -0.55 * k, 9 * k, 1.1 * k, tone(c, -0.4), 4.5); this.poly([3 * k, -1.6 * k, 1 * k, -2.7 * k, -3.6 * k, -2.4 * k, -3.6 * k, 2.4 * k, 1 * k, 2.7 * k, 3 * k, 1.6 * k], tone(c, 0.12), 4.6); this.rect(-1.6 * k, -1.2 * k, 1.8 * k, 1.8 * k, OWNER, 5); });
    });
  };
  // a silo of an ICBM: a round pad with a yellow and black ring, the lid (open 0..1 slides away to the right on its rails)
  p.silo = function (x, y, r, open) {   // (open 2 to 3: the rocket has gone, a black hole with its burnt rim)
    const gone = open >= 2; if (gone) open -= 2;
    this.disc(x, y, r, (dx, dy, d) => d > r - 1.2 ? 0xa7adae : K.conc, 0.5, { occ: 1 }); this.ring(x, y, r * 0.66, r * 0.82, (dx, dy) => Math.floor((Math.atan2(dy, dx) + Math.PI) / TAU * 16) % 2 ? K.yel : K.navy, 0.5);
    this.rect(x + r * 0.3, y - r * 0.36, r * 1.05, 1.1, K.steelD, 0.8); this.rect(x + r * 0.3, y + r * 0.3, r * 1.05, 1.1, K.steelD, 0.8);
    this.disc(x, y, r * 0.56, 0x8d94a2, 0.8); this.disc(x, y, r * 0.46, open ? 0x20202c : K.steel, 0.8);
    if (open && !gone) { this.disc(x, y, r * 0.24, K.white, 0.8); this.disc(x, y, r * 0.15, K.red, 0.9); }
    if (gone) { this.ring(x, y, r * 0.44, r * 0.66, (dx, dy) => hash(dx, dy, 3) < 0.6 ? 0x4b4a52 : 0x6a6a72, 0.8); this.disc(x, y, r * 0.3, 0x0f0f17, 0.8); }
    const lx = x + (open || 0) * r * 0.95; this.disc(lx, y, r * 0.48, (dx, dy, d) => d > r * 0.48 - 1.2 ? 0xb9c1cc : dx + dy < 0 ? 0xa3adbc : 0x8b96a8, 2.4); this.rect(lx - r * 0.3, y - 0.6, r * 0.6, 1.2, K.steelD, 2.8); this.rect(lx - 1.1, y - 1.1, 2.2, 2.2, OWNER, 3.2);
    this.rect(x - r * 1.12, y - 1.5, 3, 3, K.white, 2.5);
  };
  p.missile = function (x, y, ang, s) { const k = s / 20; this.at(x, y, ang, () => { this.poly([10 * k, 0, 6 * k, -1.7 * k, -9 * k, -1.7 * k, -9 * k, 1.7 * k, 6 * k, 1.7 * k], (u, v) => u > 5.4 * k ? K.red : v < 0 ? K.white : 0xced3d6, 4); this.rect(-1 * k, -1.7 * k, 1.6 * k, 3.4 * k, OWNER, 4.1); this.rect(-10 * k, -3 * k, 2.6 * k, 6 * k, K.steelD, 3.6); }); };

  // ---------------------------------------------------------------- parts: ships, bow at +x, l: length
  function hullPts(l, b, bow, st) { const h = l / 2; return [h, 0, h - bow * 0.45, -b * 0.62, h - bow, -b, -h + 2, -b, -h, -b * st, -h, b * st, -h + 2, b, h - bow, b, h - bow * 0.45, b * 0.62]; }
  p.boat = function (x, y, ang, l, col, sail) { this.at(x, y, ang, () => { this.poly(hullPts(l, l * 0.2, l * 0.42, 0.8), K.cream, 1.5); this.poly(hullPts(l - 2, l * 0.2 - 1, l * 0.4, 0.8), col, 1.6); this.rect(-l * 0.28, -l * 0.12, l * 0.3, l * 0.24, K.white, 4); this.rect(-l * 0.02, -l * 0.1, 1, l * 0.2, K.navy, 4); if (sail) this.rect(0, -0.4, l * 0.34, 0.9, OWNER, 9); }); };
  // a destroyer: gun, launch cells, bridge with its four flat radars, funnels, a landing deck (Arleigh Burke)
  p.destroyer = function (x, y, ang, l) {
    const k = l / 60;
    this.at(x, y, ang, () => {
      this.poly(hullPts(l, 5.4 * k, 20 * k, 0.8), K.hullL, 2); this.poly(hullPts(l - 1.6, 4.6 * k, 19.4 * k, 0.8), K.hull, 2.1);
      const B = (u, v, w, h, c, z) => this.rect(u * k, v * k, w * k, h * k, c, z);
      B(-29, -3.8, 12, 7.6, K.hullD, 2.2); this.ring(-23 * k, 0, 1.9 * k, 2.8 * k, K.white, 2.2); B(-27.5, -0.6, 2, 1.2, OWNER, 2.3);
      B(-16.5, -3.4, 6, 6.8, K.hullL, 5); B(-9.5, -2.2, 5, 4.4, tone(K.hull, -0.1), 7); B(-8.6, -1.3, 3.2, 2.6, K.black, 7.2); B(-3.5, -3, 5, 6, K.hullL, 5); B(2, -2.2, 4.6, 4.4, tone(K.hull, -0.1), 7); B(2.8, -1.3, 3, 2.6, K.black, 7.2);
      this.poly([7 * k, -3.9 * k, 13 * k, -3.4 * k, 14.6 * k, 0, 13 * k, 3.4 * k, 7 * k, 3.9 * k], K.hullL, 9); B(12, -2.6, 1.3, 5.2, K.navy, 9.1); B(8, -1.2, 2.4, 2.4, OWNER, 13);
      B(16, -2.4, 4.4, 4.8, K.hullD, 2.6); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) B(16.4 + i * 1.4, -2 + j * 1.5, 0.8, 0.9, K.black, 2.7);
      this.disc(22.6 * k, 0, 1.9 * k, K.hullL, 4.4); B(23, -0.45, 5, 0.9, K.hullD, 4.6);
    });
  };
  p.submarine = function (x, y, ang, l) { const k = l / 50; this.at(x, y, ang, () => { this.poly([25 * k, 0, 24 * k, -2 * k, 20 * k, -3.2 * k, -14 * k, -3.2 * k, -25 * k, -0.8 * k, -25 * k, 0.8 * k, -14 * k, 3.2 * k, 20 * k, 3.2 * k, 24 * k, 2 * k], (u, v) => Math.abs(v) < 1.1 * k ? K.subL : K.sub, 1.6); this.rect(-23 * k, -4.6 * k, 3 * k, 9.2 * k, K.sub, 1.6); this.poly([10 * k, 0, 8 * k, -1.5 * k, 2 * k, -1.4 * k, 2 * k, 1.4 * k, 8 * k, 1.5 * k], tone(K.subL, 0.12), 5); this.rect(5.4 * k, -0.8 * k, 1.6 * k, 1.6 * k, OWNER, 5.4); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) this.rect((-10 + i * 2.8) * k, s * 1.2 * k - 0.5, 1.1, 1.1, K.black, 1.8); }); };
  // an aircraft carrier: the angled deck, four catapults, lifts, the island to starboard (Nimitz, Ford)
  p.carrier = function (x, y, ang, l, planes) {
    const k = l / 130, D = 0x565766;
    this.at(x, y, ang, () => {
      this.poly([64 * k, -4 * k, 65 * k, 0, 64 * k, 6 * k, 52 * k, 9 * k, 30 * k, 11 * k, -58 * k, 11 * k, -64 * k, 9 * k, -65 * k, -7 * k, -52 * k, -10 * k, -34 * k, -18 * k, 12 * k, -17 * k, 26 * k, -9 * k, 52 * k, -8 * k], K.hullD, 6);
      this.poly([63 * k, -3 * k, 64 * k, 0, 63 * k, 5 * k, 52 * k, 8 * k, 30 * k, 10 * k, -57 * k, 10 * k, -63 * k, 8 * k, -64 * k, -6 * k, -52 * k, -9 * k, -34 * k, -17 * k, 12 * k, -16 * k, 25 * k, -8 * k, 52 * k, -7 * k], D, 7);
      this.line(-62 * k, 2.4 * k, 17 * k, -13.4 * k, 1, K.white, 7); this.line(-60 * k, -5.6 * k, 9 * k, -16 * k, 1, K.white, 7); this.dash(-60 * k, -1.6 * k, 13 * k, -14.6 * k, 1, K.yel, 5 * k, 3.4 * k, 7);
      for (let i = 0; i < 4; i++) this.line((-46 + i * 4) * k, -1.8 * k - i * 0.8 * k, (-48.4 + i * 4) * k, -9.4 * k - i * 0.8 * k, 0.8, 0x9a9aa6, 7);   // the arresting wires
      this.line(24 * k, 4.6 * k, 62 * k, 2.6 * k, 0.9, 0xb9bac4, 7); this.line(24 * k, -4 * k, 62 * k, -1.4 * k, 0.9, 0xb9bac4, 7);   // the catapults at the bow
      for (const e of [20, 2, -34]) { this.rect(e * k, 6 * k, 10 * k, 5.2 * k, tone(D, 0.1), 7); this.rect(e * k, 6 * k, 10 * k, 0.8, 0x8a8b99, 7); }
      this.rect(-19 * k, 6.4 * k, 16 * k, 3.9 * k, K.hullL, 13); this.rect(-8 * k, 6.8 * k, 3.4 * k, 3 * k, K.navy, 13.4); this.rect(-14 * k, 7.2 * k, 3 * k, 2.4 * k, K.white, 17); this.rect(-18 * k, 7 * k, 2.4 * k, 2.6 * k, OWNER, 14);
      for (let i = 0; i < (planes === undefined ? 7 : planes); i++) { const q = i < 4 ? [(34 + i * 6.4) * k, 5 * k, -2.5] : i < 9 ? [(-56 + (i - 4) * 6.4) * k, 6.6 * k, -2.2] : [(-29 + (i - 9) * 7) * k, -12 * k, 0.7]; this.jet(q[0], q[1], q[2], 9.5 * k, K.steelL, 8); }
    });
  };
  // a freighter with containers
  p.freighter = function (x, y, ang, l, col, seed, rows) {
    const k = l / 80, b = 7.5 * k;
    this.at(x, y, ang, () => {
      this.poly(hullPts(l, b, 14 * k, 0.86), tone(col, 0.12), 3); this.poly(hullPts(l - 2, b - 1, 13.6 * k, 0.86), 0x8b5a4a, 3.1); this.rect(-37 * k, -b + 1.5, 9 * k, 2 * b - 3, K.white, 10); this.rect(-29.6 * k, -b + 2, 1.4, 2 * b - 4, K.navy, 10.2); this.rect(-35 * k, -2 * k, 3.6 * k, 4 * k, OWNER, 13);
      const q = rng(seed || 1), cs = [0x3e6fc4, 0x4f9a45, 0xc94b36, 0xd99a35, 0x8c93a3, OWNER]; const n = rows === undefined ? 5 : rows; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const c = cs[Math.floor(q() * 6)]; this.rect((-25 + i * 10.4) * k, -b + 1.5 + j * (2 * b - 3) / 4, 9.4 * k, (2 * b - 3) / 4 - 0.6, (u) => Math.floor(u) % 2 ? c : tone(c, -0.12), 6 + Math.floor(q() * 3) * 2); }
    });
  };
  // a quay crane: legs on rails, the arm over the water at +y (its trolley moves, 06p_rework.js)
  p.crane = function (x, y, len) { this.at(x, y, 0, () => { this.rect(-5, -5, 1.6, 10, K.yel, 9); this.rect(3.4, -5, 1.6, 10, K.yel, 9); this.rect(-5, -4, 10, 1.6, tone(K.yel, -0.1), 10); this.rect(-1.6, -len * 0.42, 3.2, len, (u, v) => Math.floor((v + 99) / 3) % 2 ? K.yel : 0x3b3b46, 16); this.rect(-2.6, -len * 0.42, 5.2, 4, K.white, 17); }); };
  // ---------------------------------------------------------------- the moving ones: ships and planes of the game, bow or nose at +x
  // their length in picture pixels (24 per tile of OpenFront's map: as long as they are drawn, 06m_real.js LEN)
  const U = O.UNITS = { boat: 46, trade0: 65, trade1: 84, trade2: 112, war0: 79, war1: 122, war2: 81, war3: 144, war4: 86, war5: 81, fighter: 45, bomber: 96, stealth: 55, recon: 46, cargo: 91, cas: 48, dozer: 12, tank0: 65, tank1: 84, tank2: 112 };
  // the models of «Rework» (src/04e_stufen.js): fighter1 … stealth3, each its own shape at the scale of its kind
  for (const e of [['fighter', 5], ['bomber', 4], ['stealth', 3]]) for (let i = 1; i <= e[1]; i++) U[e[0] + i] = U[e[0]];
  // 27.12.2026 (Lenno: «the ships, the different upgrades, should look a bit different»): the models of the warships, war0m1 …
  // war3m3; the fourth destroyer, battleship and submarine and the second carrier are the common pictures. All as long as
  // their class, so that guns, launchers and radar keep their places on the deck.
  for (const e of [['war0', [1, 2, 3, 5]], ['war1', [1, 2, 3, 5]], ['war2', [1, 2, 3]], ['war3', [1, 3]]]) for (const i of e[1]) U[e[0] + 'm' + i] = U[e[0]];
  O.model = function (kind, mk) { const k = kind + 'm' + (mk || 1); return U[k] ? k : kind; };
  const HL = 0x9aa6b6, DK = 0x66727f;
  // 27.12.2026 (Lenno: «rework these ships once more, closer to real life»): a hull as it is seen from above. The sides swell
  // out of a fine bow in one curve and draw in a little at the stern; p: how full the bow is (1.7 a warship, 3 a tanker)
  function lines(l, b, bow, st, p) {
    const h = l / 2, a = []; for (const t of [0.985, 0.94, 0.86, 0.74, 0.58, 0.4, 0.2, 0]) a.push([h - bow * (1 - t), b * (1 - Math.pow(t, p))]);
    a.push([-h + l * 0.22, b], [-h + 2.4, b * (0.35 + 0.65 * st)], [-h + 0.6, b * st * 0.94], [-h, b * st * 0.8]);
    const o = [h, 0]; for (const e of a) o.push(e[0], -e[1]); for (const e of a.reverse()) o.push(e[0], e[1]); return o;
  }
  // a warship: a line in the owner's colour at the water, the grey side, lighter towards the sun, the dark deck, and a band
  // of the owner's colour at the stern
  function hullOf(q, l, b, bow, st, deck) {
    q.poly(lines(l, b, bow, st, 1.8), OWNER, 2); q.poly(lines(l - 2, b - 1, bow - 0.6, st, 1.8), (u, v) => q.lit(0, v < 0 ? -1 : 1) > 0 ? 0xb4bfca : 0x8592a1, 2.1); q.poly(lines(l - 4, b - 1.9, bow - 1.2, st, 1.8), deck || DK, 2.2);
    q.rect(-l / 2 + 2.2, -b * st * 0.6, 1.8, b * st * 1.2, OWNER, 2.4);
  }
  // a gun turret, the barrels at +x
  function q0(q, u, v) { return q.lit(0, v < 0 ? -1 : 1) > 0 ? 0xb3bdc8 : 0x95a1ae; }
  p.turret = function (x, y, ang, k, n) { this.at(x, y, ang, () => { for (let i = 0; i < n; i++) this.rect(2 * k, (i - (n - 1) / 2) * 1.7 * k - 0.5, 8 * k, 1, 0x4a5262, 6); this.poly([3.6 * k, -1.6 * k, 1.6 * k, -3 * k, -3.4 * k, -2.7 * k, -3.4 * k, 2.7 * k, 1.6 * k, 3 * k, 3.6 * k, 1.6 * k], (u, v) => q0(this, u, v), 6); if (k > 0.9) this.rect(-2.4 * k, -1.6 * k, 1 * k, 3.2 * k, 0x7d8996, 6.3); }); };
  function cellsOf(q, x, w, h, z) { q.rect(x - w / 2, -h / 2, w, h, 0x5a6473, z); for (let i = 0; i + 2 < w; i += 2.6) for (let j = 0; j + 2 < h; j += 2.6) q.rect(x - w / 2 + 0.7 + i, -h / 2 + 0.7 + j, 1.5, 1.5, 0xaeb7c2, z + 0.1); }
  function padOf(q, x, r) { q.ring(x, 0, r - 1, r, K.white, 2.4); q.rect(x - 1.8, -1.8, 1, 3.6, K.white, 2.4); q.rect(x + 0.9, -1.8, 1, 3.6, K.white, 2.4); q.rect(x - 1.8, -0.5, 3.6, 1, K.white, 2.4); }
  function bridgeOf(q, x, w, h) { q.poly([x - w / 2, -h / 2, x + w / 2 - 3, -h / 2, x + w / 2, -h / 4, x + w / 2, h / 4, x + w / 2 - 3, h / 2, x - w / 2, h / 2], (u, v) => q.lit(0, v < 0 ? -1 : 1) > 0 ? 0xbac4ce : 0xa0acb8, 9); q.rect(x + w / 2 - 3.2, -h / 2 + 1.2, 1.4, h - 2.4, K.navy, 9.2); q.rect(x - w * 0.24, -h * 0.24, w * 0.34, h * 0.48, 0xcbd3db, 12); q.rect(x - w * 0.24, -h * 0.24, w * 0.34, 0.8, 0xe2e7eb, 12.1); }
  // the deck ahead: darker, a breakwater, the anchor chains; a boat in its cradle; a mast with its yards
  function fore(q, x, b, l) { q.poly([x, -b, x + l * 0.6, -b * 0.62, x + l, 0, x + l * 0.6, b * 0.62, x, b], 0x6d798a, 2.25); q.line(x - 1, -b, x + 1.4, 0, 0.8, 0xaab5c2, 3); q.line(x - 1, b, x + 1.4, 0, 0.8, 0xaab5c2, 3); for (const sd of [-1, 1]) q.line(x + l * 0.5, sd * 1.1, x + l * 0.86, sd * 0.6, 0.5, 0x3f4858, 2.4); }
  function rhib(q, x, y) { q.poly([x + 2.6, y, x + 1.4, y - 1.2, x - 2.2, y - 1.2, x - 2.2, y + 1.2, x + 1.4, y + 1.2], 0xe0793a, 6.6); q.rect(x - 1.4, y - 0.5, 2, 1, 0x3a4252, 6.8); }
  function mastOf(q, x, h) { q.rect(x - 0.9, -0.9, 1.8, 1.8, K.white, 9 + h); q.rect(x - 0.4, -3.2, 0.8, 6.4, 0xdfe5ea, 7 + h); }
  // merchants: the hull with the owner's line at the water, the painted side, the deck in the colour of rust protection
  function cargoHull(q, l, b, bow, side, deck) { q.poly(lines(l, b, bow, 0.8, 2.6), OWNER, 3); q.poly(lines(l - 1.8, b - 0.9, bow, 0.8, 2.6), (u, v) => q.lit(0, v < 0 ? -1 : 1) > 0 ? tone(side, 0.3) : side, 3.1); q.poly(lines(l - 3.8, b - 1.8, bow, 0.8, 2.6), deck, 3.2); }
  // the house: white, the bridge's row of windows with its wings out to the sides; the funnel in the owner's colour behind it
  function house(q, x, w, h, bare) {
    q.rect(x - w / 2, -h / 2 + 1, w, h - 2, 0xdfe3e4, 11); q.rect(x + w / 2 - 2.6, -h / 2 - 0.6, 2.6, h + 1.2, 0xf2f4f3, 14); q.rect(x + w / 2 - 0.9, -h / 2, 0.9, h, K.navy, 14.2); q.rect(x - w * 0.2, -1.2, 1.4, 2.4, 0xb6bec5, 16); q.rect(x - w * 0.2 + 0.2, -3, 0.8, 6, 0xf2f4f3, 17);
    if (!bare) { q.rect(x - w / 2 - 3.6, -2.2, 3.4, 4.4, OWNER, 13); q.rect(x - w / 2 - 2.8, -1.2, 1.8, 2.4, 0x2a2c33, 13.4); for (const sd of [-1, 1]) q.rect(x - w / 2 - 3, sd * (h / 2 - 1.4) - 0.7, 3, 1.4, 0xe0793a, 8); }
  }
  function winch(q, x) { q.rect(x - 1.4, -2.6, 1.8, 1.8, 0xb9c1c4, 4.4); q.rect(x - 1.4, 0.8, 1.8, 1.8, 0xb9c1c4, 4.4); q.line(x - 4, 0, x + 1.6, 0, 0.7, 0x3a3f47, 4); q.rect(x + 2.4, -0.5, 1, 1, K.white, 10); }
  // containers: every bay 9.4 long and as wide as the ship, forty-foot boxes side by side, stacked differently high, colours faded
  function stacks(q, bays, b, seed) {
    const R = rng(seed), cs = [0x8f4438, 0x9a5243, 0x47688c, 0x54759a, 0x8b9096, 0xa7abae, 0xb08a4e, 0x5d7a5c, 0xcbc9c1, 0x6b3f3c], n = Math.round((2 * b - 3) / 2.3), w = (2 * b - 3) / n;
    for (const x of bays) { q.rect(x - 5, -b + 1.4, 10, 2 * b - 2.8, 0x3b3f46, 3.6); for (let j = 0; j < n; j++) { const c = cs[Math.floor(R() * cs.length)], z = 7 + Math.floor(R() * 3) * 1.4; q.rect(x - 4.7, -b + 1.5 + j * w, 9.4, w - 0.35, (u, v) => Math.floor(u * 0.9 + 99) % 3 === 0 ? tone(c, -0.14) : c, z); } }
  }
  function tanker(q, l, b, bow, side, n) {
    cargoHull(q, l, b, bow, side, 0x8a4a3c); const h = l / 2, x0 = -h + l * 0.24, x1 = h - bow * 0.8;
    for (let i = 0; i <= n; i++) q.rect(x0 + (x1 - x0) * i / n, -b + 2.4, 0.7, 2 * b - 4.8, 0x743c31, 3.4);
    for (const v of [-1.5, 0, 1.5]) q.line(x0 - 1, v, x1, v, 0.7, v ? 0xc9b7a6 : 0xe4dccf, 4.6); q.rect(x0 + (x1 - x0) * 0.46, -b + 2, 1, 2 * b - 4, 0xd8cdbe, 5); q.rect(x0 + (x1 - x0) * 0.5, -b + 2, 1, 2 * b - 4, 0xd8cdbe, 5);
    for (const sd of [-1, 1]) { for (let i = 0; i < n; i++) q.disc(x0 + (x1 - x0) * (i + 0.5) / n, sd * b * 0.5, 0.9, 0xb9aea0, 4.4); q.line(x0 + (x1 - x0) * 0.48, sd * b * 0.34, x0 + (x1 - x0) * 0.48 + l * 0.1, sd * b * 0.42, 1, 0xe3bd58, 8); }
    house(q, -h + l * 0.155, l * 0.1, 2 * b - 3); winch(q, h - bow * 0.5);
  }
  // ---- the parts of the warships (28.12.2026)
  const F_BURKE = [[0, 0], [0.05, 0.16], [0.12, 0.38], [0.2, 0.6], [0.3, 0.82], [0.4, 0.95], [0.5, 1], [0.8, 1], [0.93, 0.93], [1, 0.86]], F_OLD = [[0, 0], [0.05, 0.17], [0.12, 0.37], [0.22, 0.62], [0.33, 0.85], [0.45, 1], [0.66, 1], [0.82, 0.88], [0.92, 0.68], [0.975, 0.45], [1, 0.2]],
    F_IOWA = [[0, 0], [0.03, 0.12], [0.08, 0.22], [0.15, 0.34], [0.22, 0.5], [0.29, 0.72], [0.36, 0.9], [0.44, 1], [0.66, 1], [0.78, 0.9], [0.88, 0.68], [0.95, 0.46], [0.985, 0.28], [1, 0.1]], F_DREAD = [[0, 0], [0.03, 0.13], [0.09, 0.38], [0.17, 0.64], [0.26, 0.85], [0.36, 0.98], [0.44, 1], [0.66, 1], [0.8, 0.86], [0.9, 0.62], [0.96, 0.38], [1, 0.08]],
    F_BIS = [[0, 0], [0.03, 0.14], [0.09, 0.36], [0.17, 0.62], [0.26, 0.85], [0.36, 0.98], [0.45, 1], [0.64, 1], [0.78, 0.92], [0.88, 0.74], [0.95, 0.52], [0.985, 0.32], [1, 0.12]], F_YAM = [[0, 0], [0.03, 0.12], [0.09, 0.28], [0.16, 0.44], [0.25, 0.68], [0.34, 0.88], [0.43, 1], [0.62, 1], [0.76, 0.88], [0.87, 0.64], [0.95, 0.4], [0.985, 0.24], [1, 0.08]];
  function form(l, b, F, less) { const o = [], n = F.length, h = l / 2 - less; for (let i = 0; i < n; i++) o.push(h - F[i][0] * 2 * h, -Math.max(0, F[i][1] * b - less)); for (let i = n - 1; i > 0; i--) o.push(h - F[i][0] * 2 * h, Math.max(0, F[i][1] * b - less)); return o; }
  // the owner's line at the water, the grey side, the deck; a band of the owner's colour on the stern
  function warHull(q, l, b, F, deck) { q.poly(form(l, b, F, 0), OWNER, 2); q.poly(form(l, b, F, 0.8), (u, v) => q.lit(0, v < 0 ? -1 : 1) > 0 ? 0xb1bac2 : 0x7d8892, 2.1); q.poly(form(l, b, F, 1.5), deck || 0x5d6771, 2.2); const e = F[F.length - 2][1] * b; q.rect(-l / 2 + 1.8, -e * 0.7, 1.3, e * 1.4, OWNER, 2.6); }
  function deckLines(q, l, b) { q.line(l * 0.36, 0, l * 0.46, 0, 0.4, 0x2f363d, 2.5); q.disc(l * 0.36, 0, 0.8, 0x8b959f, 3); for (const sd of [-1, 1]) q.line(-l * 0.3, sd * (b - 2.1), l * 0.12, sd * (b - 2.1), 0.3, 0x7a858f, 2.4); }
  function planks(a, b, from, to) { return (u, v) => u > from || u < to ? 0x56606a : Math.abs(v * 1.25 - Math.round(v * 1.25)) < 0.16 ? tone(b, -0.06) : (Math.floor(u / 5) + Math.floor(v * 1.25 + 99)) & 1 ? a : b; }
  const face = function (q, c) { return (u, v) => q.lit(0, v < 0 ? -1 : 1) > 0 ? tone(c, 0.08) : tone(c, -0.05); };
  // a block with its corners cut; one with pointed ends
  function blk(q, x0, x1, w, z, c, col) { q.poly([x0 + c * 0.6, -w, x1 - c, -w, x1, -w + c, x1, w - c, x1 - c, w, x0 + c * 0.6, w, x0, w - c * 0.6, x0, -w + c * 0.6], face(q, col), z); }
  function hex(q, x0, x1, w, z, col) { const e = Math.min(4, (x1 - x0) / 4); q.poly([x0, -w * 0.5, x0 + e, -w, x1 - e, -w, x1, -w * 0.45, x1, w * 0.45, x1 - e, w, x0 + e, w, x0, w * 0.5], face(q, col), z); }
  function glass(q, x, w, z) { q.poly([x, -w, x + 0.7, -w * 0.7, x + 0.7, w * 0.7, x, w, x - 0.7, w, x - 0.1, w * 0.7, x - 0.1, -w * 0.7, x - 0.7, -w], 0x26343f, z); }
  function mast(q, x, z, w) { q.line(x, 0, x - 2, -1.4, 0.4, 0xc3cbd2, z - 2); q.line(x, 0, x - 2, 1.4, 0.4, 0xc3cbd2, z - 2); q.rect(x - 0.3, -w, 0.6, 2 * w, 0xd3d9de, z - 1); q.rect(x - 1.1, -w * 0.6, 0.4, w * 1.2, 0xb1bac2, z - 1.4); q.disc(x, 0, 0.7, 0xeef1f3, z); }
  function stackAt(q, x, y) { q.poly([x + 2.9, y - 1.2, x + 2.2, y - 1.8, x - 2.6, y - 1.8, x - 2.9, y - 1.2, x - 2.9, y + 1.2, x - 2.6, y + 1.8, x + 2.2, y + 1.8, x + 2.9, y + 1.2], 0x7a858f, 11); for (let i = 0; i < 3; i++) q.rect(x - 2.2 + i * 1.6, y - 1.1, 1, 2.2, 0x23272c, 11.3); q.rect(x + 2.1, y - 1.4, 0.7, 2.8, OWNER, 11.3); }
  function stack(q, x, w, one) { q.poly([x + 3, 0, x + 2, -w, x - 2.8, -w * 0.9, x - 3.2, 0, x - 2.8, w * 0.9, x + 2, w], 0x7a858f, 11); if (one) q.poly([x + 1.6, 0, x + 1, -w * 0.65, x - 2, -w * 0.6, x - 2.4, 0, x - 2, w * 0.6, x + 1, w * 0.65], 0x23272c, 11.3); else for (const sd of [-1, 1]) for (const e of [-1.9, 0.2]) q.rect(x + e, sd * w * 0.42 - 0.65, 1.5, 1.3, 0x23272c, 11.3); q.poly([x + 3, 0, x + 2, -w, x + 1.3, -w, x + 2.2, 0, x + 1.3, w, x + 2, w], OWNER, 11.4); }
  function bigStack(q, x, w) { q.poly([x + 3.4, 0, x + 2, -w, x - 2, -w, x - 3.2, 0, x - 2, w, x + 2, w], 0x858f99, 15); q.poly([x + 2.4, 0, x + 1.5, -w * 0.72, x - 1.5, -w * 0.72, x - 2.4, 0, x - 1.5, w * 0.72, x + 1.5, w * 0.72], 0x23272c, 15.4); q.rect(x - 0.2, -w * 0.7, 0.4, w * 1.4, 0x59636e, 15.6); q.ring(x, 0, w + 0.1, w + 0.6, OWNER, 14); }
  function vls(q, x, w, h, z) { q.rect(x - w, -h, 2 * w, 2 * h, 0x4b545d, z); for (let i = 0; i < Math.floor(w / 0.75); i++) for (let j = 0; j < Math.floor(h / 0.75); j++) q.rect(x - w + 0.35 + i * 1.5, -h + 0.35 + j * 1.5, 1, 1, 0x9ca6af, z + 0.1); }
  // the landing pad: dark, its white ring and lines
  function pad(q, x, r, l) { q.rect(x - l / 2, -r, l, 2 * r, 0x4a525b, 2.4); q.rect(x - l / 2, -r, l, 0.35, 0xd9dde0, 2.5); q.rect(x - l / 2, r - 0.35, l, 0.35, 0xd9dde0, 2.5); const k = Math.min(r - 0.9, l * 0.32); q.ring(x, 0, k - 0.5, k, 0xe6e9eb, 2.5); q.line(x - l / 2, 0, x + l / 2, 0, 0.4, 0xe6e9eb, 2.5); q.rect(x - 0.9, -1.2, 0.5, 2.4, 0xe6e9eb, 2.6); q.rect(x + 0.4, -1.2, 0.5, 2.4, 0xe6e9eb, 2.6); }
  // a carrier: the hull shows at bow and stern under the flight deck; the deck with the runway at nine degrees, tyre marks, wires,
  // catapults with their blast shields, lifts at the edge, tubs for the guns, the island. m: 0 Midway, 1 Nimitz, 2 Ford
  function carrierDeck(q, m) {
    const c = [0x6a6258, 0x4d5156, 0x434850][m], w = 0xe3e5e6, dk = tone(c, -0.18), n = -0.158;
    q.poly([72, 0, 69, -3.4, 60, -6.6, 40, -8.6, -62, -8.6, -71, -7, -71, 7, -62, 8.6, 40, 8.6, 60, 6.6, 69, 3.4], OWNER, 3); q.poly([71, 0, 68, -2.8, 59, -5.8, 40, -7.8, -62, -7.8, -70, -6.2, -70, 6.2, -62, 7.8, 40, 7.8, 59, 5.8, 68, 2.8], (u, v) => q.lit(0, v < 0 ? -1 : 1) > 0 ? 0xa3adb6 : 0x737e89, 3.2);
    // tubs and lifts stand out over the edge
    for (const e of [[60, -8.4], [-66, -10.6], [-64, 11.4], [54, 9.6]]) { q.rect(e[0] - 2.4, e[1] - 1.8, 4.8, 3.6, 0x808a94, 6); q.disc(e[0], e[1] + (e[1] < 0 ? -0.6 : 0.6), 1, 0xe3e8eb, 8); }
    const lifts = [[[27, 1], [-34, 1], [-30, -1]], [[33, 1], [15, 1], [-39, 1], [-43, -1]], [[24, 1], [2, 1], [-46, -1]]][m]; for (const e of lifts) { const y = e[1] > 0 ? 9.6 : -20.2; q.rect(e[0] - 5.4, y, 10.8, 6.4, 0x808a94, 6.4); }
    // the deck
    const D = [68, -6.6, 69, -5.4, 69, 5.4, 68, 6.6, 50, 9.2, 40, 13.2, -40, 14, -60, 13, -69, 11, -70, 9.6, -70, -9, -68, -10.6, -52, -13.4, -42, -17.6, 14, -17.8, 22, -15.4, 30, -10.2, 44, -8.6];
    q.poly(D, OWNER, 7); const I = []; for (let i = 0; i < D.length; i += 2) I.push(D[i] - Math.sign(D[i]) * 0.7, D[i + 1] - Math.sign(D[i + 1]) * 0.7);
    q.poly(I, (u, v) => { if (m === 0) return Math.floor(u / 1.6) & 1 ? c : tone(c, -0.05); const s = hash(Math.floor(u / 7), Math.floor(v / 5), 3); return Math.floor(u) % 14 === 0 || Math.floor(v + 40) % 10 === 0 ? tone(c, -0.05) : s < 0.18 ? tone(c, 0.05) : s > 0.86 ? tone(c, -0.05) : c; }, 7.2);
    // the runway
    q.at(-27, -6.2, n, () => {
      q.rect(-41, -4.9, 76, 9.8, tone(c, -0.1), 7.3); q.rect(-24, -2.6, 40, 5.2, (u, v) => hash(Math.floor(u / 3), Math.floor(v * 2), 7) < 0.55 ? dk : tone(c, -0.13), 7.4); q.rect(-41, -4.9, 76, 0.6, w, 7.5); q.rect(-41, 4.3, 84, 0.6, w, 7.5); q.dash(-39, 0, 38, 0, 0.8, m === 0 ? w : 0xe2b33c, 4, 2.6, 7.5); q.dash(-41, 5.7, 42, 5.7, 0.5, 0xc94b36, 2, 1.4, 7.5);
      for (let i = 0; i < (m === 2 ? 3 : 4); i++) q.rect(-24 + i * 4.6, -4.6, 0.4, 9.2, 0x9aa0a5, 7.6); for (let i = -2; i <= 2; i++) q.rect(-40.4, i * 1.7 - 0.45, 3, 0.9, w, 7.6); if (m) for (const y of [-3, 2]) { q.line(12, y, 38, y - 0.8, 0.5, 0xb9bfc4, 7.6); q.rect(9.6, y - 1.6, 1, 3.2, 0x7c868f, 8); }
    });
    // the bow: two catapults, the shields, the number
    for (const sd of [-1, 1]) { q.line(26, sd * 4.6 + 0.4, 67, sd * 3.4, 0.5, 0xb9bfc4, 7.4); q.dash(27, sd * 4.6 + 1.3, 66, sd * 3.4 + 0.9, 0.3, w, 2, 1.4, 7.4); q.rect(23.4, sd * 4.6 - 1.5, 1, 3.4, 0x7c868f, 8); }
    q.at(62, 0, Math.PI / 2, () => { q.rect(-1.9, -1.4, 1.5, 0.5, w, 7.5); q.rect(-1.9, -1.4, 0.5, 2.8, w, 7.5); q.rect(-1.9, 0.9, 1.5, 0.5, w, 7.5); q.rect(-0.9, -1.4, 0.5, 2.8, w, 7.5); q.rect(0.5, -1.4, 0.5, 2.8, w, 7.5); });
    for (const e of lifts) { const y = e[1] > 0 ? 8.6 : -17; q.rect(e[0] - 5, y, 10, e[1] > 0 ? 6.6 : 3.6, tone(c, 0.12), 7.6); q.rect(e[0] - 5, y, 10, 0.4, 0xd9c26a, 7.7); q.rect(e[0] - 5, y, 0.35, e[1] > 0 ? 6.6 : 3.6, tone(c, -0.2), 7.7); q.rect(e[0] + 4.65, y, 0.35, e[1] > 0 ? 6.6 : 3.6, tone(c, -0.2), 7.7); }
    // the island
    const x = [-6, -13, -27][m], l = [17, 14, 9][m]; q.at(x, 10.7, 0, () => {
      blk(q, -l / 2, l / 2, 2.5, 13, 0.6, 0x9ca6af); blk(q, -l / 2 + 2, l / 2 - 0.8, 1.9, 18, 0.5, 0xb4bdc5); q.rect(l / 2 - 1.5, -1.9, 0.6, 3.8, 0x26343f, 18.2); q.rect(-l / 2 + 2.4, -1.7, 0.5, 3.4, 0x26343f, 18.2); q.rect(-l * 0.1, -2.5, 0.7, 5, OWNER, 18.3); q.rect(-0.9, -0.9, 1.8, 1.8, 0xd3d9de, 23); q.rect(-0.3, -2.7, 0.6, 5.4, 0xe3e8eb, 24); q.disc(l / 2 - 3.2, 0, 1, 0xeef1f3, 21); q.rect(-l / 2 - 0.6, -1.4, 0.8, 2.8, 0x23272c, 13.4);
      if (m === 0) { q.rect(-l / 2 + 3, -1.4, 4, 2.8, 0x23272c, 18.4); }
    });
    if (m) { q.rect(x - l / 2 - 7, 9.6, 4.4, 1.6, 0xe2b33c, 9); q.line(x - l / 2 - 5, 10.4, x - l / 2 - 1.4, 9, 0.6, 0xe2b33c, 11); } for (const e of [[8, 10.4], [6.4, 11.6], [-50, 8.8]]) q.rect(e[0], e[1], 1.6, 0.9, 0xe2b33c, 8);
  }
  const UNIT = {
    // a landing craft (LCU): the ramp ahead, the open well with tanks and lorries, the wheelhouse aft on one side
    boat: function (q) {
      q.poly([23, -6.4, 21.4, -8.2, -19, -8.6, -22.4, -7, -23, -4, -23, 4, -22.4, 7, -19, 8.6, 21.4, 8.2, 23, 6.4], OWNER, 3); q.poly([22, -5.8, 20.6, -7.2, -18.6, -7.6, -21.4, -6.2, -22, -3.6, -22, 3.6, -21.4, 6.2, -18.6, 7.6, 20.6, 7.2, 22, 5.8], (u, v) => q.lit(0, v < 0 ? -1 : 1) > 0 ? 0xa9b4bf : 0x808c99, 3.1);
      q.rect(-10.4, -5.6, 29, 11.2, 0x4b525c, 1.6); for (let i = 0; i < 5; i++) q.rect(-8 + i * 6, -5.6, 0.6, 11.2, 0x5a626d, 1.7); q.poly([18.6, -5.6, 21.8, -5, 21.8, 5, 18.6, 5.6], (u) => Math.floor(u) & 1 ? 0x8d98a4 : 0x77828e, 3.4);
      q.rect(-20.6, -6, 9, 12, 0x6b7683, 3.4); q.rect(-18.6, -5.6, 6.6, 6, 0xaab5c0, 8); q.rect(-13.6, -5.2, 1.2, 5.2, K.navy, 8.2); q.rect(-17.6, -3.8, 2.4, 2.4, 0xd2d9e0, 11); q.disc(-17, 3.6, 1.5, 0x3e444d, 5); q.rect(-21, 3, 1.8, 2.6, OWNER, 4);
      q.tankV(12.4, -2.8, 0, 9, K.olive, 0); q.tankV(12.4, 2.8, 0, 9, K.oliveL, 0); q.truck(0, -2.8, 0, K.olive, 9); q.truck(0, 2.8, 0, K.oliveD, 9);
    },
    // a coaster: a dark green hull, ribbed hatch covers, two cranes laid along the ship, the white house aft
    trade0: function (q) {
      cargoHull(q, 65, 6.6, 12, 0x35564c, 0x7a5648); q.rect(-16, -4.6, 41, 9.2, 0x5d676b, 4); for (const x of [-15, -1.4, 12.2]) for (let i = 0; i < 4; i++) q.rect(x + i * 3, -4, 2.5, 8, i & 1 ? 0xa4aca9 : 0x949d9b, 5.6);
      for (const e of [[-2.6, 1], [11, -1]]) { q.rect(e[0] - 1.2, -1.6, 2.4, 3.2, 0xd9b04a, 9); q.line(e[0], e[1] * 1.2, e[0] + 11, e[1] * 2.6, 1.1, 0xe3bd58, 11); }
      house(q, -23.6, 9, 10.6); winch(q, 27.6);
    },
    // a container ship (Panamax): bays right across the deck, the house aft
    trade1: function (q) { cargoHull(q, 84, 7.4, 16, 0x26405e, 0x5f4d49); stacks(q, [-19, -8.4, 2.2, 12.8, 23.4], 7.4, 5); house(q, -29.6, 8, 13); winch(q, 34.4); },
    // a large one of today: the bridge well ahead, the funnel far aft, stacks before, between and behind them
    trade2: function (q) {
      cargoHull(q, 112, 9, 20, 0x3a4048, 0x5f4d49); stacks(q, [-49, -29, -18.4, -7.8, 2.8, 26, 36.4], 9, 9); house(q, 16.6, 7, 16.6, true); q.rect(-38.6, -5, 7.4, 10, 0xd6dce0, 9); q.rect(-37, -2.8, 4.4, 5.6, OWNER, 14); q.rect(-36, -1.6, 2.4, 3.2, 0x2a2c33, 14.4); winch(q, 46.6);
    },
    // tankers (a merchant with oil aboard): the red deck with its pipes from end to end, the manifold and its cranes amidships
    tank0: function (q) { tanker(q, 65, 6.8, 12, 0x2b3442, 5); }, tank1: function (q) { tanker(q, 84, 8, 15, 0x23303f, 7); }, tank2: function (q) { tanker(q, 112, 10.4, 18, 0x2a2f38, 9); },
    // ---- 28.12.2026 (Lenno: «destroyers, above all battleships and carriers, I do not feel them; they should look more like
    // the ones of real life»): the true proportions (Iowa 8 : 1, Fletcher 9 : 1, Nimitz 4.3 : 1), the true outline and the parts
    // where they are on the plans; the forms: [part of the length from the bow, half the breadth]
    // Arleigh Burke: gun, launch cells, the slanting bridge block with its flat radars, two pairs of funnels, hangars, pad
    war0: function (q, bare) {
      warHull(q, 79, 5.9, F_BURKE); deckLines(q, 79, 5.9);
      q.poly([33, 0, 30, -1.6, 26, -2.4, 26, 2.4, 30, 1.6], 0x69727c, 2.4); vls(q, 19.6, 3, 2.7, 2.6);
      blk(q, 3.4, 16.4, 5, 7, 2.6, 0xa3adb6); blk(q, 5.6, 14.6, 4, 11, 2.2, 0xb1bac2); glass(q, 14.1, 3.2, 11.2); blk(q, 6, 11, 2.3, 14, 1, 0xc0c8cf); for (const sd of [-1, 1]) { q.poly([13.6, sd * 3.9, 15.4, sd * 2.6, 14.8, sd * 2, 13, sd * 3.2], 0x78838e, 11.3); q.poly([6.2, sd * 3.9, 7.8, sd * 3.9, 7.6, sd * 3.3, 6.4, sd * 3.3], 0x78838e, 11.3); }
      mast(q, 5, 17, 3.4); q.disc(9, 0, 0.9, 0xe8ecef, 16); blk(q, -14, 3.4, 3.4, 5, 0.6, 0x98a2ac); stack(q, 0, 2.6); stack(q, -9.6, 2.6); q.disc(-4.4, -1.4, 0.8, 0xdfe5ea, 8); q.disc(-4.4, 1.4, 0.8, 0xdfe5ea, 8); rhib(q, -4.4, 4.3);
      blk(q, -23.4, -14, 4.9, 7, 0.8, 0xa3adb6); vls(q, -17.4, 3, 2.7, 7.2); for (const sd of [-1, 1]) q.rect(-23.6, sd * 2.9 - 1.5, 0.7, 3, 0x4a525b, 7.2); pad(q, -30.4, 4.2, 12); if (!bare) q.turret(29, 0, 0, 0.8, 1);
    },
    // Fletcher: a needle; five single guns, two round funnels, ten torpedo tubes, depth charge racks at the stern
    war0m1: function (q, bare) {
      warHull(q, 79, 4.9, F_OLD, 0x55606b); deckLines(q, 79, 4.9); blk(q, -23, 17.6, 2.6, 4.4, 0.6, 0x8e98a2);
      blk(q, 10, 17.4, 3, 8, 1.2, 0xa3adb6); blk(q, 11.4, 15.6, 2.2, 12, 1, 0xb9c1c9); glass(q, 15.4, 1.7, 12.2); q.disc(12.6, 0, 1, 0xd3d9de, 15); mast(q, 9.6, 16, 3); for (const x of [5.4, -5.8]) { q.disc(x, 0, 1.9, 0x8b959f, 11); q.disc(x, 0, 1.2, K.black, 11.4); q.line(x - 2.6, 0, x - 3.4, 0, 0.8, 0xd3d9de, 12); }
      for (const x of [-0.2, -12.4]) { q.disc(x, 0, 1.9, 0x6f7a85, 6); q.at(x, 0, 1.2, () => { for (let i = -2; i <= 2; i++) q.rect(-3.8, i * 0.72 - 0.26, 7.6, 0.52, i & 1 ? 0x59636e : 0xb9c1c9, 7); }); }
      blk(q, -21, -16.6, 2, 7, 0.6, 0xa3adb6); for (const e of [[8, 3.4], [2.6, 3.4], [-9, 3], [-18.6, 3]]) for (const sd of [-1, 1]) { q.disc(e[0], sd * e[1], 0.85, 0x7a858f, 5); q.line(e[0], sd * e[1], e[0], sd * (e[1] + 1.7), 0.4, 0x39414a, 6); }
      for (const sd of [-1, 1]) q.rect(-37.4, sd * 1.5 - 0.4, 3.6, 0.8, 0x2f363d, 3); if (!bare) for (const t of O.TURRETS.war0m1) q.turret(t[0], 0, t[1], t[2], 1);
    },
    // Forrest Sherman: long bare foredeck, two raked funnels, the first big dish aft on the after mast
    war0m2: function (q, bare) {
      warHull(q, 79, 5.2, F_OLD, 0x59646f); deckLines(q, 79, 5.2); blk(q, -21.6, 16, 3.4, 5, 0.8, 0x939da7); blk(q, 7.6, 15.6, 3.8, 9, 1.8, 0xa6b0b9); blk(q, 9.4, 14, 2.7, 13, 1.2, 0xbac2ca); glass(q, 13.8, 2.1, 13.2); mast(q, 6.4, 18, 4);
      stack(q, 1.8, 2, true); stack(q, -9.4, 2, true); q.poly([-15.4, -3, -14.2, -3.2, -13.8, 0, -14.2, 3.2, -15.4, 3, -14.9, 0], 0xe3e8eb, 14); q.rect(-15.6, -0.4, 2.4, 0.8, 0x7a858f, 13);
      for (const sd of [-1, 1]) { rhib(q, -4, sd * 3.9); q.disc(-19, sd * 2.4, 0.9, 0xd3d9de, 7); q.rect(4.6, sd * 4 - 0.4, 3, 0.8, 0xc9d0d6, 6); } vls(q, -24.6, 2, 2.2, 3); if (!bare) for (const t of O.TURRETS.war0m2) q.turret(t[0], 0, t[1], t[2], 1);
    },
    // Spruance: the long slab of a house, funnels set off to port and starboard, the hangar and its pad
    war0m3: function (q, bare) {
      warHull(q, 79, 5.6, F_BURKE, 0x5d6873); deckLines(q, 79, 5.6); vls(q, 20.4, 3, 2.6, 2.7); blk(q, -23, 15.6, 4.7, 7, 1, 0xa3adb6); for (const x of [-20, -7.4, 6]) q.rect(x, -4.4, 0.4, 8.8, 0x87919b, 7.2); blk(q, 9, 14.6, 3.6, 11, 1.4, 0xb5bec6); glass(q, 14.1, 3, 11.2);
      stackAt(q, 1.6, -2.2); stackAt(q, -12.4, 2.2); mast(q, 7, 18, 3.8); mast(q, -7, 16, 2.8); q.disc(-3.4, 1.4, 1, 0xe3e8eb, 10); q.disc(-18, -1.6, 1, 0xe3e8eb, 10); q.rect(-23.2, -2.6, 0.7, 5.2, 0x4a525b, 7.3); rhib(q, 3, 4.1); pad(q, -30, 4.1, 11.6); if (!bare) q.turret(29, 0, 0, 0.8, 1);
    },
    // Zumwalt: a bow that cuts under, no railing, no clutter: one smooth house like a cut stone
    war0m5: function (q, bare) {
      const c = 0x87919b; q.poly([39.5, 0, 26, -1.9, 14, -3.8, 2, -5.4, -14, -6, -37.4, -5.6, -39.4, -4.2, -39.4, 4.2, -37.4, 5.6, -14, 6, 2, 5.4, 14, 3.8, 26, 1.9], OWNER, 2);
      q.poly([38, 0, 26, -1.4, 14, -3.1, 2, -4.7, -14, -5.3, -37, -4.9, -38.6, -3.8, -38.6, 3.8, -37, 4.9, -14, 5.3, 2, 4.7, 14, 3.1, 26, 1.4], (u, v) => q.lit(0, v < 0 ? -1 : 1) > 0 ? 0xa3adb6 : 0x737e89, 2.1); q.poly([35, 0, 26, -0.7, 14, -2, 2, -3.4, -14, -4, -37, -3.8, -37, 3.8, -14, 4, 2, 3.4, 14, 2, 26, 0.7], 0x56606a, 2.2);
      for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) q.rect(-20 + i * 4.4, sd * (i < 5 ? 3.5 : 3.1) - 0.45, 3.4, 0.9, 0x79848e, 2.4);
      q.poly([10, 0, 7.4, -2.3, -14.6, -3.2, -18.4, -2.5, -18.4, 2.5, -14.6, 3.2, 7.4, 2.3], (u, v) => q.lit(0, v < 0 ? -1 : 1) > 0 ? tone(c, 0.18) : tone(c, -0.08), 7); q.poly([7, 0, 5, -1.5, -11, -2, -11, 2, 5, 1.5], 0xb9c1c9, 13); q.poly([7, 0, 5, -1.5, 4.2, -1.4, 6, 0, 4.2, 1.4, 5, 1.5], K.navy, 13.2); q.rect(-9.4, -1, 3.8, 2, 0x4a525b, 13.3); q.rect(-18.6, -1.8, 0.6, 3.6, 0x3d454d, 7.2);
      pad(q, -28.4, 3.7, 13); q.rect(-38.2, -3, 1, 6, OWNER, 2.6); if (!bare) for (const t of O.TURRETS.war0m5) q.turret(t[0], 0, t[1], t[2], 1);
    },
    // Iowa: the bow like the neck of a bottle, teak amidships and aft, three triple turrets, tower and two capped funnels, light
    // guns in pairs along the sides, armoured boxes and canisters between the funnels, the pad on the stern
    war1: function (q, bare) {
      warHull(q, 122, 8.4, F_IOWA, planks(0x8d8066, 0x83775e, 47, -47)); q.line(44, 0, 58, 0, 0.5, 0x3a4149, 2.5); for (const sd of [-1, 1]) q.line(46, sd * 0.9, 55, sd * 0.5, 0.4, 0x2f363d, 2.5); pad(q, -52.4, 3.6, 9);
      q.disc(25.6, 0, 4.6, 0x79848e, 4); q.disc(36, 0, 4.4, 0x79848e, 3); q.disc(-36, 0, 4.6, 0x79848e, 3); hex(q, -27, 19.4, 6.9, 5, 0x8e98a2); hex(q, -21, 17.6, 5.2, 7.4, 0x9ca6af); for (const x of [-22, -15, -8, 0, 8, 14]) q.rect(x, -5, 0.35, 10, 0x808a94, 7.6);
      for (const sd of [-1, 1]) for (const x of [-16.4, -9.4, 3, 10.4]) q.turret(x, sd * 6.1, sd * 1.35, 0.42, 2);
      blk(q, 9, 18.4, 3.8, 11, 1.6, 0xaab4bc); blk(q, 11.4, 16.8, 2.9, 15, 1.2, 0xb9c1c9); glass(q, 16.4, 2.2, 15.2); q.disc(12.6, 0, 1.9, 0xc6cdd3, 20); q.disc(12.6, 0, 1.1, 0xe3e8eb, 23); q.rect(12.1, -2.6, 1, 5.2, 0xd3d9de, 23.4);
      bigStack(q, 4.4, 2.5); bigStack(q, -13.6, 2.5); mast(q, 7.6, 24, 4); blk(q, -21.6, -17.4, 2.6, 12, 1, 0xaab4bc); q.disc(-19.6, 0, 1.4, 0xd3d9de, 16); for (const e of O.BOX) q.at(e[0], e[1], 0, () => { q.rect(-2.7, -1.7, 5.4, 3.4, 0xc3cbd2, 10); q.rect(-2.7, -0.15, 5.4, 0.3, 0x6b7580, 10.2); q.rect(-0.15, -1.7, 0.3, 3.4, 0x6b7580, 10.2); });
      for (const sd of [-1, 1]) { q.at(-1.4, sd * 3.8, sd * 0.7, () => { for (let i = 0; i < 4; i++) q.rect(-1.6 + i * 0.9, -1.3, 0.6, 2.6, 0xd3d9de, 9.4); }); rhib(q, -24, sd * 4.6); q.disc(20.6, sd * 4, 1, 0xe3e8eb, 8); } if (!bare) for (const t of O.TURRETS.war1) q.turret(t[0], 0, t[1], t[2], 3);
    },
    // Dreadnought: a straight stem, a deck of planks from end to end, tripod masts, two funnels, twin turrets, one on each beam
    war1m1: function (q, bare) {
      warHull(q, 122, 9.2, F_DREAD, planks(0x9a8a6c, 0x8f8063, 56, -58)); q.line(46, 0, 58, 0, 0.5, 0x3a4149, 2.5); hex(q, -25, 21, 4.4, 5, 0x87919b); for (const sd of [-1, 1]) q.turret(8, sd * 6.6, sd * 0.35, 0.72, 2);
      blk(q, 13.4, 20, 3.4, 9, 1.2, 0xa3adb6); glass(q, 19.6, 2.6, 9.2); for (const x of [-9.6, 5]) { q.disc(x, 0, 3.1, 0x858f99, 14); q.disc(x, 0, 2.4, 0x23272c, 14.4); q.ring(x, 0, 3.1, 3.5, OWNER, 13); }
      for (const x of [11, -18.4]) { for (const sd of [-1, 0, 1]) q.line(x, 0, x - (sd ? 4.6 : -3.6), sd * 3, 0.6, 0xc3cbd2, 15); q.disc(x, 0, 1.6, 0xb1bac2, 19); q.disc(x, 0, 0.8, 0x59636e, 19.4); } for (const e of O.BOX) q.poly([e[0] + 3, e[1], e[0] + 1.6, e[1] - 1.1, e[0] - 2.8, e[1] - 1, e[0] - 2.8, e[1] + 1, e[0] + 1.6, e[1] + 1.1], 0xd9d2c0, 8);
      for (const sd of [-1, 1]) { for (const x of [-28, -22, -14, -3, 16, 22]) q.turret(x, sd * (x > 20 ? 3.4 : 6.6), sd * 1.5, 0.26, 1); for (let i = 0; i < 9; i++) q.line(-38 + i * 8, sd * 8.6, -33 + i * 8, sd * 9, 0.4, 0x59636e, 3); } if (!bare) for (const t of O.TURRETS.war1m1) q.turret(t[0], 0, t[1], t[2], t[3]);
    },
    // Bismarck: broad with a sharp curved bow, four twin turrets in two pairs, one funnel, the catapult across, big cranes
    war1m2: function (q, bare) {
      warHull(q, 122, 9.6, F_BIS, planks(0x8c7f67, 0x82765f, 45, -50)); hex(q, -25.6, 21.6, 7.6, 5, 0x8b959f); hex(q, -19, 19, 5.4, 7.6, 0x99a3ad);
      for (const sd of [-1, 1]) { for (const x of [13.6, 5, -14]) q.turret(x, sd * 7, sd * 0.6, 0.48, 2); for (const x of [9.4, 0.4, -9.4, -18]) q.turret(x, sd * 5.2, sd * 1.4, 0.32, 2); }
      blk(q, 10.6, 19.6, 3.9, 12, 1.8, 0xaab4bc); blk(q, 12.4, 17.6, 2.9, 16, 1.2, 0xbac2ca); q.disc(14.6, 0, 2, 0xc9d0d6, 21); q.rect(14, -4.2, 1.2, 8.4, 0xdfe5ea, 21.4); glass(q, 18.8, 2.8, 12.2);
      q.poly([6.8, 0, 5.4, -2.9, -0.8, -2.9, -2.2, 0, -0.8, 2.9, 5.4, 2.9], 0x858f99, 15); q.poly([5.8, 0, 4.8, -2.1, -0.4, -2.1, -1.4, 0, -0.4, 2.1, 4.8, 2.1], 0x23272c, 15.4); q.poly([6.8, 0, 5.4, -2.9, 4.6, -2.9, 5.8, 0, 4.6, 2.9, 5.4, 2.9], OWNER, 15.5);
      q.rect(-6.4, -8.8, 2.2, 17.6, 0xa3adb6, 8.4); q.rect(-5.6, -8.8, 0.6, 17.6, 0x4a525b, 8.6); for (const sd of [-1, 1]) q.line(-1.6, sd * 4.4, -9, sd * 6.8, 0.6, 0xd3d9de, 12); for (const e of O.BOX) q.rect(e[0] - 6, e[1] - 1.4, 4.4, 2.8, 0xc3cbd2, 9); blk(q, -20.6, -15.6, 3, 12, 1.2, 0xaab4bc); q.disc(-18, 0, 1.6, 0xd3d9de, 16); mast(q, -14, 18, 3);
      if (!bare) for (const t of O.TURRETS.war1m2) q.turret(t[0], 0, t[1], t[2], t[3]);
    },
    // Yamato: the broadest, the deck falls and rises, the tower like a pagoda, one funnel leaning aft, a hedge of light guns
    // amidships, two catapults and seaplanes on the stern
    war1m3: function (q, bare) {
      warHull(q, 122, 10.6, F_YAM, planks(0xa1906d, 0x968664, 52, -42)); hex(q, -25, 21.4, 8.4, 5, 0x848e98); hex(q, -20, 18, 6, 7.6, 0x949ea8); for (const sd of [-1, 1]) { for (const x of [14.4, 9.6, 4.8, 0, -4.8, -9.6, -14.4, -19]) q.turret(x, sd * 7.2, sd * 1.45, 0.34, 2); for (const x of [6.4, -2, -11]) q.turret(x, sd * 4.9, sd * 1.4, 0.3, 3); }
      blk(q, 7.6, 17, 3.6, 13, 1.6, 0xa3adb6); q.disc(12, 0, 3, 0xaab4bc, 18); q.disc(12, 0, 2.2, 0xbac2ca, 23); q.disc(12, 0, 1.3, 0xd3d9de, 27); q.rect(11.4, -5.2, 1.2, 10.4, 0xe3e8eb, 27.4); glass(q, 16.4, 2.4, 13.2);
      q.poly([2.6, -2.6, 3.4, 0, 2.6, 2.6, -5, 3, -6.4, 0, -5, -3], 0x858f99, 14); q.poly([0.6, -1.8, 1.2, 0, 0.6, 1.8, -4.8, 2.2, -5.8, 0, -4.8, -2.2], 0x23272c, 14.4); q.poly([2.6, -2.6, 3.4, 0, 2.6, 2.6, 1.6, 2.6, 2.4, 0, 1.6, -2.6], OWNER, 14.6); for (const sd of [-1, 0, 1]) q.line(-9.6, 0, -13.6, sd * 2.6, 0.6, 0xc3cbd2, 14); q.disc(-9.8, 0, 1, 0xd3d9de, 18); blk(q, -20, -15.6, 2.6, 12, 1, 0xa9b3bb);
      for (const e of O.BOX) q.rect(e[0] - 2, e[1] + (e[1] > 0 ? 0.4 : -2.4), 3.6, 2, 0xc3cbd2, 9.4);
      for (const sd of [-1, 1]) { q.at(-51, sd * 5.4, sd * 0.12, () => { q.rect(-5, -0.7, 10, 1.4, 0xb9c1c9, 4); q.rect(-5, -0.2, 10, 0.4, 0x4a525b, 4.2); q.rect(-0.8, -3.6, 1.7, 7.2, 0xd6d9d2, 6); q.poly([3.4, 0, 2.6, -0.6, -3.4, -0.4, -3.4, 0.4, 2.6, 0.6], 0xe9ebe6, 6.4); q.rect(-0.7, -3.4, 1.4, 1, OWNER, 6.6); q.rect(-0.7, 2.4, 1.4, 1, OWNER, 6.6); q.rect(-3.8, -1.3, 1, 2.6, 0xd6d9d2, 6); }); }
      if (!bare) for (const t of O.TURRETS.war1m3) q.turret(t[0], 0, t[1], t[2], 3);
    },
    // an arsenal ship: no guns, one field of launch cells beside the other, a low slanting house aft
    war1m5: function (q) {
      warHull(q, 122, 8.8, F_BURKE, 0x56606a); q.poly([44, 0, 34, -3.2, -20, -6.8, -20, 6.8, 34, 3.2], 0x66707b, 3); for (const x of [33, 23.6, 14.2, 4.8, -4.6, -14]) for (const sd of x > 30 ? [0] : [-1, 1]) q.at(0, sd * (x > 20 ? 1.9 : x > 0 ? 2.7 : 3.2), 0, () => vls(q, x, 3.6, x > 20 ? 1.4 : x > 0 ? 2 : 2.5, 3.4));
      hex(q, -44, -22, 6.6, 8, 0x929ca6); hex(q, -40, -26, 4.4, 13, 0xaab4bc); hex(q, -37, -28.6, 2.8, 17, 0xbac2ca); q.poly([-26, 0, -28, -3, -29, -2.8, -27.2, 0, -29, 2.8, -28, 3], K.navy, 17.2); q.rect(-38, -1.5, 3.6, 3, 0x33393f, 13.3); q.rect(-22, -5.4, 1, 10.8, OWNER, 8.2); pad(q, -51.6, 4.6, 12);
      for (const e of O.BOX) { q.rect(e[0] - 2.4, e[1] - 1.5, 4.8, 3, 0xc3cbd2, 3.9); q.rect(e[0] - 0.15, e[1] - 1.5, 0.3, 3, 0x6b7580, 4.1); }
    },
    // Nimitz: see carrierDeck; Midway: planks of old, no lift behind the island; Ford: the island small and far aft
    war3: function (q) { carrierDeck(q, 1); }, war3m1: function (q) { carrierDeck(q, 0); }, war3m3: function (q) { carrierDeck(q, 2); },
    // a missile submarine (Ohio): the hatches of its tubes aft of the sail
    war2: function (q) {
      q.poly([40, 0, 39, -3.2, 33, -5.6, -20, -5.6, -38, -1.4, -40.5, 0, -38, 1.4, -20, 5.6, 33, 5.6, 39, 3.2], (u, v) => Math.abs(v) < 1.4 ? 0x566073 : Math.abs(v) > 4.3 ? tone(OWNER, -0.25) : 0x3d4454, 2); q.rect(-37, -8, 4.4, 16, 0x3d4454, 2); q.rect(-36.4, -8, 3.2, 1.6, OWNER, 2.2); q.rect(-36.4, 6.4, 3.2, 1.6, OWNER, 2.2);
      q.poly([20, 0, 17, -2.5, 8, -2.2, 8, 2.2, 17, 2.5], 0x6b7588, 6); q.rect(13, -5.4, 2.6, 10.8, 0x4a5262, 5); q.rect(10.6, -1.3, 2.8, 2.6, OWNER, 6.4);
      for (const e of O.TUBES) q.disc(e[0], e[1], 1.35, 0x7a8598, 2.3);
    },
    // an air defence cruiser (Ticonderoga): long rows of launch cells, flat radars, close-in guns
    war4: function (q, bare) { hullOf(q, 86, 8.4, 28, 0.8); fore(q, 27, 3.4, 9); for (const sd of [-1, 1]) rhib(q, -10, sd * 6.2); padOf(q, -36, 4.4); cellsOf(q, -23, 11, 9, 3); q.rect(-14.6, -5, 9, 10, 0xaab5c2, 8); q.rect(-12.6, -2.4, 5, 4.8, K.black, 8.2); bridgeOf(q, 5, 15, 12); q.rect(-1.6, -5.4, 2, 10.8, OWNER, 12.2); cellsOf(q, 20, 11, 8.4, 3); for (const x of [-3.6, 14]) q.disc(x, 0, 1.8, K.white, 13); if (!bare) q.turret(32, 0, 0, 0.8, 1); },
    // a radar ship (Howard O. Lorenzen): the domes
    war5: function (q) { hullOf(q, 81, 8, 24, 0.86); padOf(q, -34, 4.4); q.rect(-25, -5, 26, 10, 0xaab5c2, 5); q.dome(-6, 0, 7.4, 6, 0xf4f5f4); q.dome(-20, 0, 4.6, 6, 0xf4f5f4); bridgeOf(q, 13, 14, 11); q.dome(23, 0, 2.6, 4, 0xf4f5f4); q.rect(9, -2, 2, 4, OWNER, 13); },
    // Type VII: narrow with a wooden deck, bulges at the sides, a gun before the open tower
    war2m1: function (q) {
      q.poly([40, 0, 34, -2, 20, -3.2, -18, -3.2, -34, -1.6, -40.5, 0, -34, 1.6, -18, 3.2, 20, 3.2, 34, 2], tone(OWNER, -0.25), 2); q.poly([18, 0, 13, -5.2, -13, -5.2, -18, 0, -13, 5.2, 13, 5.2], 0x4b5566, 1.8); q.poly([38, 0, 30, -1.6, -32, -1.6, -38, 0, -32, 1.6, 30, 1.6], (u) => Math.floor(u / 1.4) % 2 ? 0x6e6250 : 0x645947, 2.4);
      q.poly([6, 0, 3.6, -2.4, -3.6, -2.2, -7, -1.2, -7, 1.2, -3.6, 2.2, 3.6, 2.4], 0x7a8698, 6); q.rect(-2, -1.2, 4, 2.4, 0x3d4454, 6.4); q.rect(-6.4, -0.9, 2, 1.8, OWNER, 6.4); q.turret(12, 0, 0, 0.42, 1); q.rect(-36, -4, 2, 8, 0x4b5566, 2);
    },
    // Nautilus: a flat straight deck on a round hull, the sail well forward, planes at the bow
    war2m2: function (q) {
      q.poly([40, 0, 38, -3.4, 31, -4.8, -20, -4.8, -36, -1.6, -40.5, 0, -36, 1.6, -20, 4.8, 31, 4.8, 38, 3.4], (u, v) => Math.abs(v) > 3.6 ? tone(OWNER, -0.25) : 0x434c5c, 2); q.poly([36, 0, 32, -2.2, -26, -2.2, -30, 0, -26, 2.2, 32, 2.2], 0x5d6879, 2.4); for (let u = -24; u < 30; u += 6) q.rect(u, -2.2, 0.6, 4.4, 0x4a5464, 2.5);
      q.poly([19, 0, 16, -2, 8.6, -1.8, 7, 0, 8.6, 1.8, 16, 2], 0x7a8698, 6); q.rect(9.4, -1, 2.4, 2, OWNER, 6.4); for (const sd of [-1, 1]) q.rect(30, sd * 6.4 - 1.6, 2.6, 3.2, 0x4b5566, 2.2); q.rect(-36.4, -6.6, 3.4, 13.2, 0x434c5c, 2);
    },
    // Los Angeles: a smooth black cigar, the slim sail with its planes, twelve hatches at the bow
    war2m3: function (q) {
      q.poly([40, 0, 39, -2.8, 34, -4.6, -24, -4.6, -38, -1.2, -40.5, 0, -38, 1.2, -24, 4.6, 34, 4.6, 39, 2.8], (u, v) => Math.abs(v) < 0.7 ? 0x4c5566 : Math.abs(v) > 3.5 ? tone(OWNER, -0.25) : 0x333a48, 2);
      for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) q.disc(35 - i * 2.3, sd * 1.9, 0.8, 0x7a8598, 2.3); q.poly([17, 0, 14.6, -1.5, 7, -1.2, 6, 0, 7, 1.2, 14.6, 1.5], 0x5b6577, 6); q.rect(11.4, -4.6, 2, 9.2, 0x424b5a, 5); q.rect(8, -0.8, 2, 1.6, OWNER, 6.4); q.rect(-36.8, -7, 3.6, 14, 0x333a48, 2); q.rect(-36.2, -7, 2.4, 1.4, OWNER, 2.2); q.rect(-36.2, 5.6, 2.4, 1.4, OWNER, 2.2);
    },
    fighter: function (q) { jetOf(q, 45, K.steel); },
    // a supersonic bomber (B-1): slim, the wings swept, four engines in two boxes
    bomber: function (q) { const c = 0x7d8a72, h = 3; for (const sd of [-1, 1]) { q.poly([14, sd * 4, -14, sd * 40, -21, sd * 40, -12, sd * 4], tone(c, q.lit(0, sd) * 0.12), h); q.poly([-12.6, sd * 34, -14, sd * 40, -21, sd * 40, -19.6, sd * 34], OWNER, h + 0.1); q.poly([-36, sd * 1.5, -45, sd * 14, -49, sd * 14, -46, sd * 1.5], tone(c, -0.1), h); q.rect(-24, sd * 8 - 3, 20, 6, tone(c, -0.35), h + 0.6); q.rect(-26, sd * 8 - 2.4, 2, 2, K.black, h + 0.6); q.rect(-26, sd * 8 + 0.4, 2, 2, K.black, h + 0.6); } q.poly([48, 0, 42, -2, 30, -3.8, 12, -5.6, -20, -5, -46, -1.8, -46, 1.8, -20, 5, 12, 5.6, 30, 3.8, 42, 2], (u, v) => Math.abs(v) < 1.2 ? tone(c, 0.24) : v < 0 ? tone(c, 0.06) : tone(c, -0.1), h + 1.6); q.rect(34, -1.8, 5, 3.6, K.navy, h + 2); q.rect(-44, -0.8, 12, 1.6, OWNER, h + 4); q.rect(2, -2.4, 12, 0.8, tone(c, -0.3), h + 1.7); q.rect(2, 1.6, 12, 0.8, tone(c, -0.3), h + 1.7); },
    stealth: function (q) { q.wing(4, 0, 0, 60); },
    // a drone (MQ-9): long straight wings
    recon: function (q) { const c = 0xc3cbd3; for (const sd of [-1, 1]) { q.poly([4, sd * 2, -1, sd * 44, -5, sd * 44, -5, sd * 2], tone(c, q.lit(0, sd) * 0.1), 3); q.poly([-0.4, sd * 38, -1, sd * 44, -5, sd * 44, -5, sd * 38], OWNER, 3.1); q.poly([-17, sd * 1, -22, sd * 10, -25, sd * 9, -21, sd * 1], tone(c, -0.12), 3); } q.poly([23, 0, 21, -2.6, 15, -3.2, -8, -2.2, -22, -1.2, -22, 1.2, -8, 2.2, 15, 3.2, 21, 2.6], (u, v) => v < -0.6 ? tone(c, 0.4) : c, 4); q.rect(-24, -3.4, 1.2, 6.8, K.navy, 4); },
    // a transport (C-17)
    cargo: function (q) { const c = 0xe9ecef, h = 4; for (const sd of [-1, 1]) { for (const e of [[9, 15], [3, 27]]) { q.rect(e[0] - 2, sd * e[1] - 2.2, 11, 4.4, 0x8e99a6, h - 0.6); q.rect(e[0] + 7, sd * e[1] - 2.2, 2, 4.4, K.navy, h - 0.5); } q.poly([13, sd * 3, -9, sd * 45, -15, sd * 45, -7, sd * 3], tone(c, q.lit(0, sd) * 0.1 - 0.04), h); q.poly([-6.6, sd * 39, -9, sd * 45, -15, sd * 45, -13.6, sd * 39], OWNER, h + 0.1); q.poly([-36, sd * 1, -43, sd * 15, -47, sd * 15, -45, sd * 1], tone(c, -0.08), h + 4); } q.poly([45, 0, 43, -3.6, 37, -5.6, -20, -5.6, -44, -1.6, -44, 1.6, -20, 5.6, 37, 5.6, 43, 3.6], (u, v) => v < -2 ? 0xffffff : v > 3 ? tone(c, -0.16) : c, h + 2); q.rect(38.6, -3.4, 2.4, 6.8, K.navy, h + 2.4); q.rect(-46, -1, 12, 2, OWNER, h + 5); q.rect(-24, -5.6, 5, 11.2, OWNER, h + 2.2); }
  };
  // ---------- the models of fighters, bombers and stealth bombers (doku/stil.md, «Modelle der Flugzeuge») ----------
  // one side given, both painted: a wing or tail (lit side brighter), a body from its half outline, nose to tail
  const pair = function (q, pts, c, z, dark) { for (const sd of [-1, 1]) q.poly(pts.map((v, i) => i & 1 ? v * sd : v), c >= OWN ? c : tone(c, q.lit(0, sd) * 0.13 + (dark || 0)), z); };
  const trunk = function (q, half, c, z, edge) { const n = half.length, pts = half.slice(); for (let i = n - 2; i >= 0; i -= 2) pts.push(half[i], -half[i + 1]); const l = q.lit(0, -1) > 0 ? -1 : 1; q.poly(pts, (u, v) => Math.abs(v) < (edge || 0.9) ? tone(c, 0.22) : v * l > 0 ? tone(c, 0.07) : tone(c, -0.1), z); };
  const canopy = function (q, x0, x1, w, z, c) { const m = x0 + (x1 - x0) * 0.62; q.poly([x1, 0, m, -w, x0 + 1, -w * 0.8, x0, 0, x0 + 1, w * 0.8, m, w], (u, v) => v < -0.2 ? c || 0x8fc3d8 : K.navy, z); };
  const jetPipe = function (q, x, y, r, z) { q.rect(x - 1.4, y - r, 3, 2 * r, K.black, z); q.rect(x - 1.8, y - r * 0.5, 1, r, 0x7a4a3a, z + 0.1); };
  const engine = function (q, x, y, l, w, c, z) { for (const sd of [-1, 1]) { q.rect(x - l, sd * y - w / 2, l, w, tone(c, -0.2), z); q.rect(x - 1.6, sd * y - w / 2, 1.6, w, K.black, z + 0.1); q.rect(x - l, sd * y - w / 2, 1, w, K.navy, z + 0.1); } };
  Object.assign(UNIT, {
    // A-10 Warthog: long straight wings, two round engines high at the back, a twin tail, the gun in the nose
    cas: function (q) {
      const c = 0x7d8791, h = 3;
      pair(q, [4, 2.6, 3, 24, -3, 24.6, -5, 2.6], c, h); pair(q, [2.900, 20.6, 2.8, 24, -3, 24.6, -3, 20.6], OWNER, h + 0.1); for (const sd of [-1, 1]) q.rect(-3, sd * 9 - 1.2, 9, 2.4, tone(c, -0.22), h + 0.4);
      pair(q, [-17, 1, -17.6, 9.6, -21.4, 9.6, -21.4, 1], c, h, -0.08);
      trunk(q, [22, 0, 20, 1.7, 13, 2.6, -8, 2.6, -21, 1.2, -22, 0], c, h + 1.4); q.line(20, 0.5, 24.4, 0.5, 1.2, K.black, h + 1.6); canopy(q, 9.5, 16, 1.7, h + 2.4);
      for (const sd of [-1, 1]) { q.rect(-15, sd * 4.2 - 2.2, 9.6, 4.4, tone(c, 0.06), h + 3); q.rect(-6.4, sd * 4.2 - 1.8, 1.2, 3.6, K.black, h + 3.1); q.rect(-15.6, sd * 4.2 - 1.4, 1.2, 2.8, K.black, h + 3.1); q.line(-17, sd * 9.6, -21.6, sd * 9.6, 1.6, tone(c, -0.34), h + 5); }
    },
    // F-4 Phantom: heavy, olive in patches, clipped wings, the tailplane far back, a black nose, one fin
    fighter1: function (q) {
      const c = 0x76804f, h = 3;
      pair(q, [7, 4, -8, 16, -14, 16, -13, 4], c, h); pair(q, [-4.6, 13.2, -8, 16, -14, 16, -13.8, 13.2], OWNER, h + 0.1); pair(q, [-1, 6, -5, 10, -10, 9, -9, 5], 0x59613c, h + 0.05);
      pair(q, [-15, 2, -20.5, 9, -24, 9, -22, 2], c, h, -0.1);
      trunk(q, [22, 0, 18, 1.7, 12, 2.6, 9, 5.2, -13, 5, -16.5, 3.4, -23, 1], c, h + 1.4); q.poly([22, 0, 18, -1.7, 18, 1.7], K.black, h + 1.6); q.rect(-8, -4.6, 7, 4.2, 0x59613c, h + 1.5);
      for (const y of [-2.6, 2.6]) jetPipe(q, -16.4, y, 1.5, h + 1.6); canopy(q, 6, 15, 1.8, h + 2.2); q.line(-9, 0, -22, 0, 1.3, tone(c, -0.42), h + 5);
    },
    // F-16: small and slim, one engine, wings that run into the body, missiles on the tips
    fighter2: function (q) {
      const c = 0xa2adbb, h = 3;
      pair(q, [11, 1.5, 3, 3.4, -5.4, 13.6, -9.4, 13.6, -10.4, 2], c, h); pair(q, [-3.2, 11, -5.4, 13.6, -9.4, 13.6, -9.6, 11], OWNER, h + 0.1); for (const sd of [-1, 1]) q.line(-1.4, sd * 14.4, -11, sd * 14.4, 1.3, K.white, h + 0.4);
      pair(q, [-12.4, 1.8, -17, 8, -20, 8, -18.6, 1.8], c, h, -0.08);
      trunk(q, [19.6, 0, 14, 1.6, 6, 2.6, -10, 2.8, -17.6, 1.9, -19, 0], c, h + 1.4); q.poly([19.6, 0, 16.4, -1, 16.4, 1], tone(c, -0.4), h + 1.6);
      jetPipe(q, -18.6, 0, 1.8, h + 1.6); canopy(q, 4.6, 13, 1.8, h + 2.4); q.line(-7, 0, -18, 0, 1.2, tone(c, -0.4), h + 5);
    },
    // F-15 Eagle: big, square intakes, wide wings with raked tips, two engines, two fins
    fighter3: function (q) {
      const c = 0x7f90a8, h = 3;
      pair(q, [7, 5, -7.4, 19, -11.4, 19.6, -14, 17, -14, 5], c, h); pair(q, [-4.6, 16.2, -7.4, 19, -11.4, 19.6, -14, 17, -13.8, 16.2], OWNER, h + 0.1);
      pair(q, [-14, 4.6, -18.6, 12, -23.6, 12, -22.6, 4.6], c, h, -0.08);
      trunk(q, [23, 0, 18, 1.6, 12, 2.5, 10, 5.8, -15, 5.8, -18.4, 4.6, -18.4, 0], c, h + 1.4); pair(q, [10, 3, 10, 5.8, 7.6, 5.8, 7.6, 3], K.navy, h + 1.5); q.poly([23, 0, 19.6, -1.1, 19.6, 1.1], tone(c, -0.4), h + 1.6);
      q.rect(-14, -2.6, 13, 0.8, tone(c, -0.26), h + 1.6); q.rect(-14, 1.8, 13, 0.8, tone(c, -0.26), h + 1.6);
      for (const y of [-2.7, 2.7]) jetPipe(q, -19.4, y, 1.9, h + 1.6); canopy(q, 7, 16, 1.8, h + 2.4); for (const sd of [-1, 1]) q.line(-11, sd * 6, -20.4, sd * 6.6, 1.4, tone(c, -0.42), h + 5);
    },
    // F-22 Raptor: stealthy, every edge in line, a diamond wing, tailplanes close behind it, canted fins, a golden canopy
    fighter4: function (q) {
      const c = 0xaab4bf, h = 3;
      pair(q, [9, 5, -7, 17.6, -11, 17.6, -13.6, 5], c, h); pair(q, [-4, 15.2, -7, 17.6, -11, 17.6, -11.6, 15.2], OWNER, h + 0.1); pair(q, [-11, 6, -16.4, 13, -20.4, 13, -23.6, 8.6, -18.6, 5], c, h, -0.1);
      trunk(q, [22.4, 0, 15, 2.9, 10, 5.8, -13, 6.2, -18, 3.8, -18, 0], c, h + 1.4); pair(q, [15, 2.9, 10, 5.8, 8.4, 5.8, 12.6, 2.4], tone(c, -0.3), h + 1.5);
      q.rect(-19.6, -3.4, 2.6, 6.8, K.black, h + 1.6); q.rect(-19.6, -0.4, 2.6, 0.8, tone(c, -0.2), h + 1.7); canopy(q, 6.6, 16, 1.9, h + 2.4, 0xe2b95a);
      pair(q, [-6.6, 5.4, -10, 9, -15, 9, -15.4, 6], tone(c, -0.34), h + 4);
    },
    // F-47 (as far as it has been shown): flat and dark, no tail at all, a broad nose, small wings in front
    fighter5: function (q) {
      const c = 0x59647a, h = 3;
      pair(q, [6, 4, -13, 20, -17.4, 20, -13, 10, -17.4, 4], c, h); pair(q, [-10, 17.4, -13, 20, -17.4, 20, -16.4, 17.4], OWNER, h + 0.1); pair(q, [4.6, 6, -12, 19.8, -13.6, 19.8, 1, 5.4], tone(c, 0.2), h + 0.05);
      pair(q, [14, 3, 8, 10, 4.6, 10, 6.4, 3], tone(c, 0.12), h + 0.2);
      trunk(q, [22.4, 0, 18.6, 2.6, 10, 5.2, -6, 6.4, -18, 3.4, -13.6, 0], c, h + 1.4, 1.1); pair(q, [-2, 2.2, -6, 4.6, -14, 3.4, -14, 2.2], tone(c, -0.24), h + 1.6);
      q.rect(-17, 1.2, 2.4, 2, K.black, h + 1.7); q.rect(-17, -3.2, 2.4, 2, K.black, h + 1.7); canopy(q, 6, 17, 2.1, h + 2.4, 0xe2b95a);
    },
    // B-47 Stratojet: bare metal, thin swept wings, six engines hung in front of them
    bomber1: function (q) {
      const c = 0xb7c1cc, h = 3;
      engine(q, 13, 17, 13, 5.4, c, h - 0.6); engine(q, -3.4, 35, 9, 3, c, h - 0.6);
      pair(q, [17, 3, -14, 46, -19.6, 46, 2, 3], c, h); pair(q, [-10.4, 41, -14, 46, -19.6, 46, -17, 41], OWNER, h + 0.1); pair(q, [-33, 1.4, -42, 14, -46.6, 14, -42, 1.4], c, h, -0.08);
      trunk(q, [47, 0, 44, 2, 36, 3.2, -14, 3.2, -46, 1, -47, 0], c, h + 1.8); canopy(q, 32, 42, 1.7, h + 2.6); q.rect(-46, -0.8, 14, 1.6, OWNER, h + 5);
    },
    // B-52 Stratofortress: huge, dark green, eight engines in four pairs, a boxy body
    bomber2: function (q) {
      const c = 0x5f6a52, h = 3;
      engine(q, 14, 18, 12, 6.4, c, h - 0.6); engine(q, 1, 34, 12, 6.4, c, h - 0.6);
      pair(q, [21, 4, -12, 51, -18.6, 51, 0, 4], c, h); pair(q, [-8.6, 46, -12, 51, -18.6, 51, -16.6, 46], OWNER, h + 0.1); pair(q, [8, 12, -4, 30, -10, 28, -2, 12], 0x4b5441, h + 0.05); pair(q, [-31, 2, -41, 19, -47, 19, -43, 2], c, h, -0.08);
      trunk(q, [48, 0, 47, 2.6, 42, 4.4, -18, 4.4, -46, 1.8, -47, 0], c, h + 2, 1.3); q.rect(39, -3, 2.6, 6, K.navy, h + 2.6); q.rect(-12, -4.2, 14, 4, 0x4b5441, h + 2.1); q.rect(-47, -1, 15, 2, OWNER, h + 6);
    },
    // B-1B Lancer: slim and grey-blue, the wings grown out of the body, two engine boxes underneath
    bomber3: function (q) {
      const c = 0x65707f, h = 3;
      pair(q, [8, 6, -15, 40, -21.6, 40, -13, 6], c, h); pair(q, [-11.6, 35, -15, 40, -21.6, 40, -20.4, 35], OWNER, h + 0.1); pair(q, [26, 3, 8, 11, -16, 11, -20, 3], c, h + 0.4, -0.04); pair(q, [-35, 1.5, -43.6, 14, -48, 14, -46, 1.5], c, h + 0.6, -0.1);
      for (const sd of [-1, 1]) { q.rect(-26, sd * 7.6 - 3, 19, 6, tone(c, -0.3), h + 0.8); q.rect(-27.4, sd * 7.6 - 2.6, 2, 2.2, K.black, h + 0.9); q.rect(-27.4, sd * 7.6 + 0.4, 2, 2.2, K.black, h + 0.9); }
      trunk(q, [48, 0, 41, 2, 29, 3.8, 10, 5, -20, 4.4, -46, 1.4, -47, 0], c, h + 1.8, 1.2); pair(q, [41, 1.8, 38, 4.6, 36.4, 4.6, 37, 2], tone(c, 0.1), h + 1.4); q.rect(34, -1.8, 4.6, 3.6, K.navy, h + 2.4); q.rect(-45, -0.8, 13, 1.6, OWNER, h + 5);
    },
    // Tu-160: the white swan, the longest nose, a wide root and wings folded far back
    bomber4: function (q) {
      const c = 0xe4e8ea, h = 3;
      pair(q, [6, 8, -22, 45, -28.6, 45, -17, 8], c, h, -0.05); pair(q, [-18.4, 40, -22, 45, -28.6, 45, -27, 40], OWNER, h + 0.1); pair(q, [30, 2.6, 6, 13, -18, 13, -24, 3], c, h + 0.4, -0.1); pair(q, [-35, 1.4, -44.6, 16, -49, 16, -46, 1.4], c, h + 1, -0.1);
      for (const sd of [-1, 1]) { q.rect(-31, sd * 8 - 3.4, 26, 6.8, 0xb9c1c8, h + 0.8); q.rect(-32.6, sd * 8 - 2.9, 2.2, 2.5, K.black, h + 0.9); q.rect(-32.6, sd * 8 + 0.4, 2.2, 2.5, K.black, h + 0.9); q.rect(-5, sd * 8 - 3.4, 1.4, 6.8, K.navy, h + 0.9); }
      trunk(q, [52, 0, 44, 1.6, 32, 3.4, 10, 4.8, -20, 4.2, -47, 1.4, -49, 0], c, h + 1.8, 1.2); q.rect(36, -1.7, 4.4, 3.4, K.navy, h + 2.4); q.rect(-47, -0.9, 15, 1.8, OWNER, h + 5);
    },
    // F-117 Nighthawk: a black arrowhead of flat facets, the fins a V at its end
    stealth1: function (q) {
      const c = 0x343743, h = 3;
      pair(q, [27, 0, -23, 24, -29, 22, -13, 7, -20, 0], c, h); pair(q, [-19.6, 22.4, -23, 24, -29, 22, -25.4, 18.6], OWNER, h + 0.1); pair(q, [27, 0, 4, 9, -12, 8, -14, 0], tone(c, 0.1), h + 1); pair(q, [16, 0, 4, 5, -12, 3.4, -13, 0], tone(c, 0.26), h + 1.6);
      q.poly([15, 0, 9, -2.8, 6, 0, 9, 2.8], 0xd2a650, h + 2.2); q.rect(8.6, -0.4, 6, 0.8, c, h + 2.3); pair(q, [1, 6, -1, 8, -4, 7.6, -3, 5.6], K.black, h + 1.7); pair(q, [-13, 1.4, -26, 10, -31, 10, -21, 1.4], tone(c, 0.05), h + 3);
    },
    // B-2 Spirit: nothing but a wing, a double W behind
    stealth2: function (q) {
      const c = 0x444a59, h = 3;
      pair(q, [21, 0, -14, 52, -19.4, 48, -5, 27, -14, 14, -9, 7, -14, 0], c, h); pair(q, [-11.4, 48, -14, 52, -19.4, 48, -16.6, 44], OWNER, h + 0.1); pair(q, [21, 0, 17.6, 0, -15.6, 49.4, -14, 52], tone(c, 0.2), h + 0.05);
      pair(q, [9, 7, 5, 13, -6, 12, -7, 7], tone(c, 0.1), h + 0.8); pair(q, [9, 8, 7, 12, 5, 12, 6, 8], K.black, h + 1); trunk(q, [17, 0, 10, 5, -5, 5, -12, 0], tone(c, 0.08), h + 1.4, 1.4); q.poly([12, -3.4, 14.4, 0, 12, 3.4, 9.6, 3, 11.4, 0, 9.6, -3], 0x8fb0cc, h + 2);
    },
    // B-21 Raider: smaller and light grey, one plain W behind
    stealth3: function (q) {
      const c = 0xa3abb5, h = 3;
      pair(q, [20, 0, -11.6, 45, -17, 41, -1, 17, -15, 0], c, h); pair(q, [-8.8, 41, -11.6, 45, -17, 41, -14, 36.6], OWNER, h + 0.1); pair(q, [20, 0, 17, 0, -13, 42.8, -11.6, 45], tone(c, 0.35), h + 0.05);
      pair(q, [9, 6, 3, 10, -5, 7, -6, 4], tone(c, -0.08), h + 0.8); pair(q, [9, 6, 6, 8.2, 4, 7.6, 6, 5.4], K.navy, h + 1); trunk(q, [16.6, 0, 9, 5, -6, 4.4, -14, 0], c, h + 1.4, 1.4); pair(q, [13, 0.6, 11, 3, 9, 2.8, 10.4, 0.6], K.navy, h + 2);
    }
  });
  O.TURRETS = { war0m1: [[30.4, 0, 0.7, 1], [22, 0, 0.7, 1], [-32, Math.PI, 0.7, 1]], war0m2: [[29, 0, 0.8, 1], [-31, Math.PI, 0.8, 1]], war0m5: [[21, 0, 0.7, 1]], war1m5: [], war1m1: [[37, 0, 1, 2], [26.4, 0, 1, 2], [-37, Math.PI, 1, 2]], war1m2: [[37, 0, 1.05, 2], [26.4, 0, 1.05, 2], [-37, Math.PI, 1.05, 2]], war1m3: [[37, 0, 1.12, 3], [26, 0, 1.12, 3], [-36, Math.PI, 1.12, 3]], war0: [[29, 0, 0.8, 1]], war1: [[36, 0, 1.05, 3], [25.6, 0, 1.05, 3], [-36, Math.PI, 1.05, 3]], war4: [[32, 0, 0.8, 1]] };
  // (1.1.2027: each model its own: the old boats fire off their deck, the Los Angeles out of its bow)
  O.tubes = function (mk) { return O.TUBE[mk] || O.TUBES; }; O.TUBE = { 1: [[-12, 0], [-17, 0]], 2: [[-8, 0], [-16, 0]], 3: [] }; for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) O.TUBE[3].push([35 - i * 2.3, sd * 1.9]);
  O.TUBES = []; for (let i = 0; i < 7; i++) for (const sd of [-1, 1]) O.TUBES.push([3 - i * 3.4, sd * 2]);   // the submarine's
  O.BOX = [[-6.4, -3.2], [-6.4, 3.2]];   // the battleship's missile launchers
  // a jet of today, larger than the parked ones: twin fins, the wing's leading edge cranked (an F-35, an F-22)
  function jetOf(q, l, c) {
    const k = l / 45, h = 3;
    for (const sd of [-1, 1]) { const t = tone(c, q.lit(0, sd) * 0.12); q.poly([9 * k, sd * 3 * k, -8 * k, sd * 16 * k, -14 * k, sd * 16 * k, -13 * k, sd * 3 * k], t, h); q.poly([-5.4 * k, sd * 14 * k, -8 * k, sd * 16 * k, -14 * k, sd * 16 * k, -13.8 * k, sd * 13 * k, -9 * k, sd * 12 * k], OWNER, h + 0.1); q.poly([-14 * k, sd * 2 * k, -20 * k, sd * 9.6 * k, -23.4 * k, sd * 9.4 * k, -21.6 * k, sd * 2 * k], tone(c, -0.08), h); q.line(-11 * k, sd * 4 * k, -18 * k, sd * 6 * k, 1.5 * k, tone(c, -0.38), h + 3); }
    q.poly([22 * k, 0, 17 * k, -1.8 * k, 9 * k, -3.6 * k, 3 * k, -4.6 * k, -20 * k, -4 * k, -21 * k, 0, -20 * k, 4 * k, 3 * k, 4.6 * k, 9 * k, 3.6 * k, 17 * k, 1.8 * k], (u, v) => Math.abs(v) < 0.8 ? tone(c, 0.22) : v < 0 ? tone(c, 0.06) : tone(c, -0.08), h + 1.4);
    q.poly([15 * k, 0, 13 * k, -1.7 * k, 7 * k, -1.7 * k, 5 * k, 0, 7 * k, 1.7 * k, 13 * k, 1.7 * k], (u, v) => v < -0.3 ? 0x8fc3d8 : K.navy, h + 2); q.rect(-22.4 * k, -3.2 * k, 2.6 * k, 2.8 * k, K.black, h + 1); q.rect(-22.4 * k, 0.4 * k, 2.6 * k, 2.8 * k, K.black, h + 1);
  }
  // small things of the places, painted alone so they can move and turn (06p_rework.js)
  const SMALL = {
    jet: [22, (q) => q.jet(0, 0, 0, 17, K.steel)], heli: [26, (q) => q.heli(0, 0, 0, 17, K.olive, false)], rotor: [26, (q) => { for (const a of [0, 1.571]) q.line(-Math.cos(a) * 10, -Math.sin(a) * 10, Math.cos(a) * 10, Math.sin(a) * 10, 1.1, K.black, 6); q.disc(0, 0, 1.4, K.steelL, 6); }],
    car0: [9, (q) => q.car(0, 0, 0, K.white)], car1: [9, (q) => q.car(0, 0, 0, K.red)], car2: [9, (q) => q.car(0, 0, 0, OWNER)], car3: [9, (q) => q.car(0, 0, 0, K.yel)], bus: [13, (q) => q.truck(0, 0, 0, OWNER, 10)], truck: [16, (q) => q.truck(0, 0, 0, K.olive, 12)], fuel: [14, (q) => q.truck(0, 0, 0, K.yel, 10)],
    launch2: [26, (q) => q.launcher(0, 0, 0, 19, 2, K.olive)], launch3: [26, (q) => q.launcher(0, 0, 0, 20, 3, K.olive)], launch4: [32, (q) => q.launcher(0, 0, 0, 25, 4, 0x8a9268)], flatr: [26, (q) => q.flatRadar(0, 0, 0, 20, K.olive)],
    // a dish from above: the curved reflector, its lattice, the feed before it
    dish: [48, (q) => { for (let i = -20; i <= 20; i++) { const t = i / 20, x = -3 + t * t * 7, y = t * 19; q.rect(x - 1.6, y - 0.8, 3.4, 1.7, i % 4 === 0 ? K.steelD : 0xf0f2f3, 17); q.rect(x - 2.6, y - 0.8, 1, 1.7, OWNER, 16); } q.line(-2, 0, 9, 0, 1.2, K.steelD, 18); q.rect(8, -1.4, 2.8, 2.8, K.red, 19); q.disc(-4, 0, 3, K.steelD, 14); }],
    dishS: [22, (q) => { for (let i = -10; i <= 10; i++) { const t = i / 10, x = -2 + t * t * 3.6, y = t * 8; q.rect(x - 1, y - 0.5, 2, 1.1, 0xf0f2f3, 9); } q.line(-1, 0, 4.4, 0, 1, K.steelD, 10); q.rect(4, -0.8, 1.6, 1.6, K.red, 10); }],
    how: [30, (q) => { q.rect(-8, -3, 1.4, 2, K.navy, 1); q.line(-1, -1, -9, -4, 1.4, K.oliveD, 1.5); q.line(-1, 1, -9, 4, 1.4, K.oliveD, 1.5); q.rect(-2, -3.6, 4, 7.2, K.black, 1.6); q.rect(-3, -2, 6, 4, K.olive, 3); q.rect(1.6, -2.8, 1.2, 5.6, K.oliveL, 4); q.rect(1, -0.7, 12, 1.4, 0x4a5262, 4.4); q.rect(12, -1.1, 1.6, 2.2, K.navy, 4.4); }],
    // rockets from a truck: six wheels, the cab, twelve tubes; a harvester with its reel; a digger's truck with ore
    mlrs: [26, (q) => { for (const e of [-7, -2, 6]) q.line(e, -3.2, e, 3.2, 2.2, K.black, 1); q.rect(-9.5, -2.8, 19, 5.6, K.oliveD, 2.5); q.rect(5.5, -2.8, 4.4, 5.6, K.olive, 5); q.rect(8.2, -2.2, 1.2, 4.4, K.glass, 5.4); q.rect(-9, -3.4, 12, 6.8, K.oliveL, 7); for (let i = 0; i < 4; i++) q.rect(-9, -3 + i * 1.7, 12, 0.6, K.oliveD, 7.4); q.rect(2.2, -3.4, 1.4, 6.8, OWNER, 7.6); }],
    reaper: [18, (q) => { q.rect(-5, -2.6, 8, 5.2, 0x4f9a45, 5); q.rect(-1, -2, 3, 4, K.glass, 6.5); q.rect(3.4, -6, 2.2, 12, K.yel, 3); for (let i = -5; i <= 5; i += 2.5) q.rect(3.4, i, 2.2, 0.7, K.red, 3.4); }], ore: [14, (q) => { q.rect(-5.4, -2.8, 7.6, 5.6, K.yel, 4); q.rect(-4.6, -2, 6, 4, 0xb08a48, 5); q.rect(2.6, -2.4, 3, 4.8, K.yel, 5.4); q.rect(4.4, -1.8, 1, 3.6, K.navy, 5.6); }],
    tankh: [18, (q) => q.tankV(0, 0, 0, 13, K.olive)], tankt: [28, (q) => q.at(0.4, 0, 0, () => { const k = 13 / 16; q.rect(2 * k, -0.55 * k, 9.5 * k, 1.2 * k, 0x4a5262, 4.5); q.poly([3 * k, -1.6 * k, 1 * k, -2.8 * k, -3.6 * k, -2.5 * k, -3.6 * k, 2.5 * k, 1 * k, 2.8 * k, 3 * k, 1.6 * k], K.oliveL, 4.6); q.rect(-1.6 * k, -1.2 * k, 2 * k, 2 * k, OWNER, 5); })], tank: [18, (q) => q.tankV(0, 0, 0, 13, K.olive, 0)],
    // what a ship is fitted out with (G.FIT in src/04f_waffen.js): missiles against planes, a helicopter against
    // submarines, big launchers against the coast, a laser
    fitluft: [22, (q) => { q.disc(0, 0, 4.6, DK, 4); for (const sd of [-1, 1]) { q.rect(-3.4, sd * 3.3 - 1.7, 8.6, 3.4, K.white, 8); q.rect(4.2, sd * 3.3 - 1.7, 1.6, 3.4, 0xd8483a, 8.6); q.line(-3.2, sd * 3.3, 4.2, sd * 3.3, 0.6, HL, 8.6); } q.rect(-2, -1.4, 4, 2.8, 0x5b6675, 6.5); }],
    fitjagd: [26, (q) => { q.disc(0, 0, 8.6, 0x4a5563, 2.4); q.disc(0, 0, 7.4, K.white, 2.5); q.disc(0, 0, 6.6, 0x4a5563, 2.6); q.heli(0, 0, 0, 15, 0xe9edf1, false); }],
    fitland: [26, (q) => { for (const sd of [-1, 1]) { q.rect(-7, sd * 4.1 - 3, 14, 6, 0x6d7a5a, 8); for (const y of [-1.4, 1.4]) { q.rect(-6, sd * 4.1 + y - 1, 11.4, 2, 0x8b9a72, 8.8); q.disc(5.8, sd * 4.1 + y, 1, K.black, 9.2); } } }],
    fitlaser: [20, (q) => { q.disc(0, 0, 5.4, DK, 4); q.dome(0, 0, 4.4, 9, K.white); q.rect(1.5, -1.6, 4.4, 3.2, 0x39424f, 10); q.disc(6, 0, 1.5, 0xff5a4a, 11); }],
    ciws: [16, (q) => { q.rect(1, -1.8, 6, 1.1, K.navy, 5); q.rect(1, 0.7, 6, 1.1, K.navy, 5); q.disc(0, 0, 3.4, 0xc3ccd6, 5); q.dome(-0.6, 0, 1.8, 6, K.white); }],
    box: [12, (q) => q.rect(-4, -1.8, 8, 3.6, (u) => Math.floor(u) % 2 ? 0xc94b36 : 0xb23f2d, 9)], sub: [50, (q) => q.submarine(0, 0, 0, 40)], tug: [20, (q) => q.boat(0, 0, 0, 16, K.roofO)], cabin: [6, (q) => q.rect(-1.4, -1.4, 2.8, 2.8, OWNER, 4)], sky: [34, (q) => { q.rect(3.4, -0.9, 11.5, 1.8, 0x39424d, 8); q.rect(12.6, -1.4, 2.4, 2.8, 0x2a313a, 8); q.poly([5, -3.6, 5, 3.6, -4.4, 4, -6, 2.4, -6, -2.4, -4.4, -4], K.oliveD, 8); q.rect(-3.6, 2.2, 6, 2.6, 0xdfe3e6, 9); q.disc(-3, -1, 1.7, 0xeef1f3, 9.6); q.rect(1.6, -1.8, 1.8, 1.8, 0x6fc3ea, 9.4); }], turret1: [22, (q) => q.turret(0, 0, 0, 0.8, 1)], turret3: [30, (q) => q.turret(0, 0, 0, 1.15, 3)], bar: [14, (q) => { q.rect(-1, -5, 2, 10, 0xeef1f3, 6); q.rect(-1.8, -5, 0.8, 10, K.steelD, 6); }], gate: [16, (q) => q.rect(-5, -1, 10, 2, K.white, 4)]
  };
  // for src/06y_leben.js: what drives about in towns, works and yards
  const load = (n, l, fn) => { SMALL[n] = [l, fn]; };
  load('fire', 17, (q) => { q.truck(0, 0, 0, K.red, 13); q.rect(-6, -0.7, 10, 1.4, (u) => Math.floor(u + 40) % 2 ? K.steelL : K.white, 5); });
  load('ambul', 14, (q) => { q.truck(0, 0, 0, K.white, 10); q.rect(-3.4, -0.5, 4, 1, K.red, 4); q.rect(-1.9, -1.8, 1, 3.6, K.red, 4); });
  load('police', 10, (q) => { q.car(0, 0, 0, 0x2f4f8f); q.rect(-2.5, -1.3, 1.6, 2.6, K.white, 1.8); });
  load('plough', 18, (q) => { q.truck(0, 0, 0, K.roofO, 12); q.poly([6.4, -3.4, 7.8, -3, 7.2, 3.4, 5.8, 3], K.yel, 3); });
  load('van', 12, (q) => q.truck(0, 0, 0, K.white, 9));
  load('tanker', 18, (q) => { q.truck(0, 0, 0, K.steelD, 14); q.rect(-7, -2, 9.4, 4, (u, v) => Math.abs(v) < 0.6 ? K.white : Math.abs(v) < 1.5 ? K.steelL : K.steel, 4.5); });
  load('ctruck', 21, (q) => { q.truck(0, 0, 0, K.steelD, 17); for (let i = 0; i < 2; i++) q.car(-5.6 + i * 5.7, 0, 0, i ? K.yel : K.red); });
  load('steel', 20, (q) => { q.truck(0, 0, 0, K.navy, 16); for (const y of [-1.2, 0, 1.2]) q.line(-7.5, y, 2.6, y, 0.8, 0xc7d0da, 4); });
  load('corn', 17, (q) => { q.truck(0, 0, 0, K.woodD, 13); q.rect(-5.8, -1.4, 8, 2.8, (u, v) => (Math.floor(u * 2) + Math.floor(v * 2)) % 3 ? K.yel : 0xc99b3c, 4); });
  load('mixer', 17, (q) => { q.truck(0, 0, 0, K.concD, 13); q.disc(-1.8, 0, 2.7, K.roofO, 5); q.disc(-2.6, 0, 1.4, K.white, 6); });
  load('reload', 24, (q) => { q.truck(0, 0, 0, K.oliveD, 19); for (const y of [-1.3, 0.1, 1.5]) q.rect(-8.6, y - 0.5, 11, 1, K.white, 5); });
  load('balloon', 22, (q) => { q.disc(0, 0, 8.6, (dx, dy) => Math.floor((Math.atan2(dy, dx) + Math.PI) / TAU * 12) % 2 ? K.white : OWNER, (dx, dy, d) => 8 + (8.6 - d) * 0.8); q.disc(0, 0, 1.8, K.yel, 16); });
  SMALL.fork = [10, (q, full) => { q.rect(-3, -1.4, 4.2, 2.8, K.yel, 2); q.rect(-2, -1, 1.8, 2, K.navy, 3); q.rect(1.2, -1.2, 2.6, 0.5, K.navy, 1); q.rect(1.2, 0.7, 2.6, 0.5, K.navy, 1); if (full) q.rect(1.4, -2.2, 3, 4.4, 0xc94b36, 3); }];
  // a tower crane from above: the jib with its trolley, the ballast behind
  SMALL.jib = [76, (q) => { q.rect(-9, -1.6, 40, 3.2, (u) => Math.floor((u + 60) / 3) % 2 ? K.yel : 0x3b3b46, 15); q.rect(-12, -3, 6, 6, K.concD, 14); q.rect(-2.4, -2.4, 4.8, 4.8, K.yel, 18); q.rect(20, -2, 4, 4, K.white, 16); }];
  p.carousel = function (x, y, r, turn) { this.disc(x, y, r, (dx, dy, d) => d > r - 1.3 ? K.white : Math.floor((Math.atan2(dy, dx) + Math.PI + turn) / TAU * 12) % 2 ? K.white : OWNER, (dx, dy, d) => 5 + (r - d) * 0.5); this.disc(x, y, 1.6, K.yel, 5 + r * 0.6); };
  // a puff of smoke, r its size, k 0 white 1 grey 2 dark 3 fire
  p.puff = function (r, k) { const c = [[0xffffff, 0xe6ebf0, 0xc5ced8], [0xc9c8ca, 0xa6a5aa, 0x818088], [0x77747c, 0x57545e, 0x3c3a44], [0xfff1b8, 0xffb347, 0xe0622a]][k]; this.disc(0, 0, r, (dx, dy, d) => { const n = noise(dx * 0.35 + 9, dy * 0.35 + 9, 3 + k); if (d > r * (0.68 + n * 0.4)) return -1; const q = -(dx + dy) / r * 0.7 + (n - 0.5) * 0.9; return q > 0.25 ? c[0] : q > -0.35 ? c[1] : c[2]; }, 0); };
  // a picture (RGBA in a Uint32Array, w × h, its middle in the middle) f times smaller, every point the mean
  O.shrink = function (px, w, h, f) {
    if (f === 1) return { px: px, w: w, h: h };
    const hw = Math.ceil(w / 2 / f), hh = Math.ceil(h / 2 / f), W = 2 * hw, H = 2 * hh, ox = hw * f - (w >> 1), oy = hh * f - (h >> 1), out = new Uint32Array(W * H), n = f * f;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < f; j++) { const Y = y * f + j - oy; if (Y < 0 || Y >= h) continue; for (let i = 0; i < f; i++) { const X = x * f + i - ox; if (X < 0 || X >= w) continue; const v = px[Y * w + X], q = v >>> 24; if (q) { a += q; r += (v & 255) * q; g += (v >> 8 & 255) * q; b += (v >> 16 & 255) * q; } } }
      if (a) out[y * W + x] = (Math.round(a / n) << 24) | (Math.round(b / a) << 16) | (Math.round(g / a) << 8) | Math.round(r / a);
    }
    return { px: out, w: W, h: H };
  };
  O.SMALL = SMALL;
  // k: painted k times as fine, for ships and planes near by (27.12.2026)
  // one of them alone, turned by ang: the painter with it (finish it with { flat: true })
  O.unit = function (kind, ang, bare, k) { const l = U[kind], n = (k = k || 1) * (24 + 2 * Math.ceil((kind === 'recon' || kind === 'cargo' || kind.indexOf('bomber') === 0 || kind.indexOf('stealth') === 0 ? Math.max(l, 104) : l) * 0.53 + 3)), q = new P(n, n); q.k = k; q.a = k; q.at(0, 0, ang, () => UNIT[kind](q, bare)); return q; };
  O.small = function (kind, ang, arg) { if (kind === 'tel') { const q = new P(34, 34); q.at(0, 0, ang, () => q.tel(0, 0, 0, 25, arg)); return q; } if (kind === 'silo') { const q = new P(48, 34); q.silo(-7, 0, 13.5, arg); return q; } if (kind === 'wheel') { const q = new P(2 * arg + 26, 2 * arg + 26); q.carousel(0, 0, arg, ang); return q; } if (kind[0] === 'p' && kind[1] === 'f') { const q = new P(2 * arg + 4, 2 * arg + 4); q.puff(arg, +kind[2]); return q; } const m = SMALL[kind], e = kind === 'dish' || kind === 'jib' ? 18 : 6, q = new P(m[0] + 2 * e, m[0] + 2 * e); q.at(0, 0, ang, () => m[1](q)); return q; };
});
G.OBEN_FNS[0]();
