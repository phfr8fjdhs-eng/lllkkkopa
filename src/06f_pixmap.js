// The map in the pixel style of «Langes Spiel» (plan «Karte mit Höhenkurven», doku/stil.md,
// section «Karte»): the ground rises in terraces with a light upper and a dark lower edge (contour
// lines every 250 m, stronger every 1000 m), the colour follows the height (hills olive, rock grey
// brown), snow lies on top with a ragged rim, the water gets darker away from the coast.
//
// Display only: nothing here touches the game. Everything comes from the position (a hash of the
// art pixel or of the tile), never from chance or time, so the same place looks the same in every
// frame. Each art pixel is worked out on its own from a few samples around it, as the graphics card
// will do it (src/06b_gl.js); the JavaScript here is the reference and the fallback without a card.
//
// Coordinates: one art pixel is 1/K of a tile; art pixel (ax, ay) covers the tiles
// [ax / K, (ax + 1) / K) and so on. K depends on the zoom (5 in the sample picture).
(function (G) {
  'use strict';
  const hex = function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };

  // All fixed numbers of the map picture in one place.
  const P = G.PIXMAP = {
    // relief: light from the upper left (north-west), a bit from above
    light: [-1, -1, 1.3],
    tilt: 0.018,                 // metres per tile of slope → tilt of the surface (0.09 per art pixel at K = 5)
    steps: 7, lo: 0.6, hi: 1.28, // brightness rounded to sevenths, kept within lo..hi
    flat: 0.12, reliefFrom: 250, reliefTo: 1350,   // relief strength: 0.12 in the lowlands, full from 1350 m
    // contour lines: every 250 m (from 300 m up) fine, every 1000 m strong with a shadow below right
    minor: { step: 250, from: 300, light: 1.08, dark: 0.82 },
    major: { step: 1000, from: 0, light: 1.22, dark: 0.6, drop: 0.9 },
    // colour by height: toward hill olive from 400 m, rock from 1300 m, lighter rock from 2000 m
    hyp: [{ from: 400, over: 900, k: 0.8, c: '#8e9071' }, { from: 1300, over: 900, k: 1, c: '#857868' }, { from: 2000, over: 600, k: 0.6, c: '#9b9290' }],
    stones: 0.05,                // share of rock pixels with a small stone (only close up)
    // snow: where the mean temperature (as map.tempOf, with the smooth height) is at most snowT,
    // which puts the line in the Alps at about 2350 m (as in the sample), lower in the north,
    // higher in the tropics. That alone covered all of Tibet and Lapland, so the line also stays
    // at least snowRelief above the mean height of the land around (blocks of massTiles², sea
    // counts 0): on a high plateau or a cold lowland only the mountains standing out get snow.
    // The rim moves up and down with a fixed noise and lies 180 m lower in hollows.
    snowT: -5.5, snowRelief: 500, massTiles: 16, snowCoarse: 170, snowFine: 25, valley: 180, hollow: 20,
    snow: ['#b1bdd0', '#dde5ee', '#f2f4fe'],   // shadow side, face, sunny side
    snowLines: ['#b1bdd0', '#9ccced'],          // contour lines on snow: fine, strong
    fringe: 70, fringeShare: 0.18,             // single snow patches (2 × 2) on the rock up to 70 m below the line
    // ground by cover (G.COVER): base tone; the forest is drawn over it
    ground: [null, '#7a9a4c', '#94a052', '#7a9a4c', '#d1be6d', '#aa9976', '#dde5ee', '#5a8662'],
    window: 3,                   // cover smoothed by the majority in (2·3 + 1)² tiles
    forest: '#2b5d46', forestLo: 0.75, forestHi: 1.15,
    // water: lighter near the coast; bounds in art pixels from the coast
    deep: [2, 6, 14, 28, 60], water: ['#6f9cc4', '#5a86ad', '#4a7298', '#3c6287', '#2f5476', '#20456f'],
    foam: '#d6e4ea', shore: 0.55,
    // detail by art pixels per tile: far (only the strong lines), middle, close (stones, snow rim)
    far: 1.6, close: 4
  };
  const RGB = {};
  const rgb = function (h) { return RGB[h] || (RGB[h] = hex(h)); };

  // ---------- hash and noise from the position only ----------
  // 32-bit integer hash of two whole numbers, as uint arithmetic in GLSL; 0 <= result < 1
  const hash = function (x, y, s) {
    let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  // value noise in -1..1, smooth between lattice points one unit apart
  const noise = function (x, y, s) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
    return ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy) * 2 - 1;
  };

  // ---------- the source: what a map gives the picture ----------
  // Height: the Earth has map.hgt (a byte per 2 × 2 tiles, sqrt(height / 8850 m)); other maps
  // 150 m per step of map.mag on land. Both read through a cubic B-spline, smooth with round
  // contours: the data are coarse (14 km per value on the Earth), cut into steps directly they
  // would make stairs the size of a tile.
  function Source(map) {
    this.map = map;
    this.W = map.W; this.H = map.H;
    this.ox = map.ox || 0; this.oy = map.oy || 0;   // a cut of a map (test page): where it lies on the whole map
    if (map.hgt) {
      this.eg = map.hgt; this.ew = map.hw; this.eh = map.hh; this.es = 2;
      const lut = this.lut = new Float32Array(256);
      for (let v = 0; v < 256; v++) lut[v] = v * v * 8850 / 65025;
    } else {
      const N = map.W * map.H, e = new Uint8Array(N);
      for (let i = 0; i < N; i++) e[i] = map.land[i] ? map.mag[i] : 0;
      this.eg = e; this.ew = map.W; this.eh = map.H; this.es = 1;
      const lut = this.lut = new Float32Array(256);
      for (let v = 0; v < 256; v++) lut[v] = v * G.CLIMATE.step;
    }
    this.blocks = new Map();   // derived layers per block of 64 × 64 tiles, made when first seen
    // the mean height in blocks of P.massTiles² tiles (sea counts 0), for the snow line
    const B = Math.max(1, Math.round(P.massTiles / this.es)), mw = Math.ceil(this.ew / B), mh = Math.ceil(this.eh / B);
    const mass = new Float32Array(mw * mh), lut = this.lut, land = map.land, W = map.W, es = this.es;
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
      let sum = 0, cnt = 0;
      for (let j = y * B; j < Math.min(this.eh, (y + 1) * B); j++) for (let i = x * B; i < Math.min(this.ew, (x + 1) * B); i++) {
        cnt++;
        if (land[j * es * W + i * es]) sum += lut[this.eg[j * this.ew + i]];
      }
      mass[y * mw + x] = cnt ? sum / cnt : 0;
    }
    this.mass = mass; this.mw = mw; this.mh = mh; this.ms = B * es;
  }
  // cubic B-spline weights for the fraction t
  const bw = new Float64Array(4);
  const bspl = function (t) {
    const s = 1 - t, t2 = t * t, t3 = t2 * t;
    bw[0] = s * s * s / 6; bw[1] = (3 * t3 - 6 * t2 + 4) / 6; bw[2] = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6; bw[3] = t3 / 6;
  };
  // height in metres at tile position (fx, fy) (continuous: tile x covers fx in [x, x + 1))
  Source.prototype.elev = function (fx, fy) {
    const es = this.es, gx = fx / es - 0.5, gy = fy / es - 0.5, ix = Math.floor(gx), iy = Math.floor(gy);
    const g = this.eg, lut = this.lut, w = this.ew, h = this.eh;
    bspl(gx - ix); const wx0 = bw[0], wx1 = bw[1], wx2 = bw[2], wx3 = bw[3];
    bspl(gy - iy);
    let v = 0;
    for (let j = 0; j < 4; j++) {
      let yy = iy - 1 + j; yy = yy < 0 ? 0 : yy >= h ? h - 1 : yy;
      const r = yy * w;
      let x0 = ix - 1, x1 = ix, x2 = ix + 1, x3 = ix + 2;
      x0 = x0 < 0 ? 0 : x0 >= w ? w - 1 : x0; x1 = x1 < 0 ? 0 : x1 >= w ? w - 1 : x1;
      x2 = x2 < 0 ? 0 : x2 >= w ? w - 1 : x2; x3 = x3 < 0 ? 0 : x3 >= w ? w - 1 : x3;
      v += bw[j] * (wx0 * lut[g[r + x0]] + wx1 * lut[g[r + x1]] + wx2 * lut[g[r + x2]] + wx3 * lut[g[r + x3]]);
    }
    return v;
  };
  // mean height of the land around (fx, fy), smooth (B-spline over the blocks of P.massTiles)
  Source.prototype.massOf = function (fx, fy) {
    const ms = this.ms, gx = fx / ms - 0.5, gy = fy / ms - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), w = this.mw, h = this.mh, g = this.mass;
    bspl(gx - ix); const wx = [bw[0], bw[1], bw[2], bw[3]];
    bspl(gy - iy);
    let v = 0;
    for (let j = 0; j < 4; j++) {
      let yy = iy - 1 + j; yy = yy < 0 ? 0 : yy >= h ? h - 1 : yy;
      for (let k = 0; k < 4; k++) { let xx = ix - 1 + k; xx = xx < 0 ? 0 : xx >= w ? w - 1 : xx; v += bw[j] * wx[k] * g[yy * w + xx]; }
    }
    return v;
  };
  // the same B-spline over a byte per tile that is 0 or 1 (land, snow cap), 0..1
  Source.prototype.soft = function (arr, fx, fy, bit) {
    const gx = fx - 0.5, gy = fy - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), W = this.W, H = this.H;
    bspl(gx - ix); const wx0 = bw[0], wx1 = bw[1], wx2 = bw[2], wx3 = bw[3];
    bspl(gy - iy);
    let v = 0;
    for (let j = 0; j < 4; j++) {
      let yy = iy - 1 + j; yy = yy < 0 ? 0 : yy >= H ? H - 1 : yy;
      const r = yy * W;
      let x0 = ix - 1, x1 = ix, x2 = ix + 1, x3 = ix + 2;
      x0 = x0 < 0 ? 0 : x0 >= W ? W - 1 : x0; x1 = x1 < 0 ? 0 : x1 >= W ? W - 1 : x1;
      x2 = x2 < 0 ? 0 : x2 >= W ? W - 1 : x2; x3 = x3 < 0 ? 0 : x3 >= W ? W - 1 : x3;
      v += bw[j] * (wx0 * (arr[r + x0] & bit ? 1 : 0) + wx1 * (arr[r + x1] & bit ? 1 : 0) + wx2 * (arr[r + x2] & bit ? 1 : 0) + wx3 * (arr[r + x3] & bit ? 1 : 0));
    }
    return v;
  };
  // water: distance to the land in tiles, bilinear over map.mag (on water the distance, capped at 30)
  Source.prototype.depth = function (fx, fy) {
    const gx = fx - 0.5, gy = fy - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), W = this.W, H = this.H;
    const land = this.map.land, mag = this.map.mag, ax = gx - ix, ay = gy - iy;
    const at = function (x, y) { x = x < 0 ? 0 : x >= W ? W - 1 : x; y = y < 0 ? 0 : y >= H ? H - 1 : y; const t = y * W + x; return land[t] ? 0 : mag[t]; };
    return (at(ix, iy) * (1 - ax) + at(ix + 1, iy) * ax) * (1 - ay) + (at(ix, iy + 1) * (1 - ax) + at(ix + 1, iy + 1) * ax) * ay;
  };

  // ---------- derived layers per tile, once per block ----------
  // The cover smoothed: the most common cover of the land in a window of 7 × 7 tiles (ties keep
  // the tile's own), so no small patches remain.
  const BS = 64;
  Source.prototype.block = function (bx, by) {
    const key = by * 65536 + bx;
    let b = this.blocks.get(key);
    if (b) return b;
    const W = this.W, H = this.H, map = this.map, R = P.window, cover = map.cover, land = map.land;
    b = new Uint8Array(BS * BS);
    const cnt = new Int32Array(8);
    for (let y = 0; y < BS; y++) for (let x = 0; x < BS; x++) {
      const tx = bx * BS + x, ty = by * BS + y;
      if (tx >= W || ty >= H) continue;
      const t = ty * W + tx;
      if (!land[t]) continue;
      if (!cover) { b[y * BS + x] = 1; continue; }
      cnt.fill(0);
      for (let dy = -R; dy <= R; dy++) {
        const yy = ty + dy;
        if (yy < 0 || yy >= H) continue;
        for (let dx = -R; dx <= R; dx++) {
          const xx = tx + dx;
          if (xx < 0 || xx >= W) continue;
          const u = yy * W + xx;
          if (land[u]) cnt[cover[u]]++;
        }
      }
      let best = cover[t], bn = cnt[best];
      for (let c = 1; c < 8; c++) if (cnt[c] > bn) { best = c; bn = cnt[c]; }
      b[y * BS + x] = best;
    }
    this.blocks.set(key, b);
    return b;
  };
  Source.prototype.coverAt = function (tx, ty) {
    const W = this.W, H = this.H;
    tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx; ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
    const b = this.block((tx / BS) | 0, (ty / BS) | 0);
    return b[(ty % BS) * BS + (tx % BS)];
  };
  // mean temperature of the row at tile row fy, in degrees
  Source.prototype.rowT = function (fy) {
    const H = this.H, y = fy < 0 ? 0 : fy >= H ? H - 1 : fy | 0;
    return this.map.rowT[y] / 10;
  };

  // ---------- one picture ----------
  // The art pixels ax0 .. ax0 + aw - 1, ay0 .. ay0 + ah - 1 at K art pixels per tile, into a
  // Uint32Array (RGBA bytes in memory order, as ImageData). `detail`: 0 far, 1 middle, 2 close
  // (by default from K, see P.far and P.close).
  function render(src, ax0, ay0, aw, ah, K, detail, out) {
    if (detail === undefined || detail === null) detail = K < P.far ? 0 : K < P.close ? 1 : 2;
    out = out || new Uint32Array(aw * ah);
    // margin: 1 art pixel for the contour edges, n for the curvature (a tile apart)
    const n = Math.max(1, Math.round(K)), m = n + 1, bw_ = aw + 2 * m, bh = ah + 2 * m;
    const E = new Float32Array(bw_ * bh), Lnd = new Uint8Array(bw_ * bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw_; x++) {
      const fx = (ax0 - m + x + 0.5) / K, fy = (ay0 - m + y + 0.5) / K, i = y * bw_ + x;
      Lnd[i] = src.soft(src.map.land, fx, fy, 1) > 0.5 ? 1 : 0;
      E[i] = Lnd[i] ? Math.max(0, src.elev(fx, fy)) : 0;
    }
    const L = P.light, ll = Math.hypot(L[0], L[1], L[2]), Lx = L[0] / ll, Ly = L[1] / ll, Lz = L[2] / ll;
    // a contour step; across water there is none (a lake high up would get a ring per step)
    const band = function (i, step, own) { return Lnd[i] ? Math.floor(E[i] / step) : own; };
    const snowBits = src.map.snow;
    const sea = P.water.map(rgb), foam = rgb(P.foam), sn = P.snow.map(rgb), snl = P.snowLines.map(rgb), hyp = P.hyp.map(function (h) { return rgb(h.c); });
    const ground = P.ground.map(function (h) { return h ? rgb(h) : null; }), forest = rgb(P.forest);
    const c = [0, 0, 0], ox = Math.round(src.ox * K), oy = Math.round(src.oy * K);
    for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) {
      const ax = ax0 + x, ay = ay0 + y, i = (y + m) * bw_ + x + m, fx = (ax + 0.5) / K, fy = (ay + 0.5) / K;
      // noise and hashes from the place on the whole map (a cut of it has its origin in ox, oy)
      const nx0 = fx + src.ox, ny0 = fy + src.oy, hx = ax + ox, hy = ay + oy;
      if (!Lnd[i]) {
        // ---- water: steps of depth by the distance to the coast, foam where land touches
        let coast = false;
        for (let dy = -1; dy <= 1 && !coast; dy++) for (let dx = -1; dx <= 1; dx++) if (Lnd[i + dy * bw_ + dx]) { coast = true; break; }
        let col;
        if (coast) col = foam;
        else {
          const d = (src.depth(fx, fy) - 0.5) * K;
          let k = 0;
          while (k < P.deep.length && d >= P.deep[k]) k++;
          col = sea[k];
        }
        out[y * aw + x] = 0xff000000 | (col[2] << 16) | (col[1] << 8) | col[0];
        continue;
      }
      const h = E[i];
      // ---- relief: slope in metres per tile from the neighbours one art pixel away
      const gx = (E[i + 1] - E[i - 1]) * 0.5 * K, gy = (E[i + bw_] - E[i - bw_]) * 0.5 * K;
      const nx = -gx * P.tilt, ny = -gy * P.tilt;
      let sh = (nx * Lx + ny * Ly + Lz) / Math.sqrt(nx * nx + ny * ny + 1) / Lz;
      let st = (h - P.reliefFrom) / (P.reliefTo - P.reliefFrom);
      st = st < P.flat ? P.flat : st > 1 ? 1 : st;
      sh = 1 + (sh - 1) * st;
      sh = Math.round((sh - 1) * P.steps) / P.steps + 1;
      sh = sh < P.lo ? P.lo : sh > P.hi ? P.hi : sh;
      if (detail === 0) sh = 1;           // far: no relief, only colour and the strong lines
      // ---- ground: the smoothed cover, read a little off the tile (fixed noise) so its edges are ragged, not square
      const jx = noise(nx0 * 1.3, ny0 * 1.3, 11) * 0.6, jy = noise(nx0 * 1.3, ny0 * 1.3, 12) * 0.6;
      let cv = src.coverAt(Math.floor(fx + jx), Math.floor(fy + jy));
      if (!cv) cv = 1;
      const gr = ground[cv];
      c[0] = gr[0]; c[1] = gr[1]; c[2] = gr[2];
      // colour by height
      for (let k = 0; k < 3; k++) {
        const hp = P.hyp[k];
        let t = (h - hp.from) / hp.over;
        if (t <= 0) continue;
        t = (t > 1 ? 1 : t) * hp.k;
        c[0] += (hyp[k][0] - c[0]) * t; c[1] += (hyp[k][1] - c[1]) * t; c[2] += (hyp[k][2] - c[2]) * t;
      }
      const rocky = h > P.hyp[1].from + P.hyp[1].over * 0.5;
      c[0] *= sh; c[1] *= sh; c[2] *= sh;
      if (detail === 2 && rocky && hash(hx, hy, 3) < P.stones) { const f = hash(hx, hy, 4) < 0.5 ? 0.8 : 1.12; c[0] *= f; c[1] *= f; c[2] *= f; }
      // ---- snow: cold enough at this height, the rim shifted by fixed noise, lower in hollows
      const mass = src.massOf(fx, fy), line = Math.max((src.rowT(fy) - P.snowT) * 1000 / G.CLIMATE.lapse, mass + P.snowRelief);
      const hs = h + noise(nx0 * 0.6, ny0 * 0.6, 21) * P.snowCoarse + noise(nx0 * 1.4, ny0 * 1.4, 22) * P.snowFine;
      const lap = (E[i - n] + E[i + n] + E[i - n * bw_] + E[i + n * bw_] - 4 * h) * K * K / (n * n);
      let snow = hs > line || (hs > line - P.valley && lap > P.hollow);
      // the snow cap of the data (map.snow) only where the ground stands out: it marks much of Tibet
      if (!snow && snowBits && h > mass + P.snowRelief / 2 && src.soft(snowBits, fx, fy, 1) > 0.5) snow = true;
      if (!snow && cv === 6) snow = true;
      if (!snow && detail === 2 && hs > line - P.fringe && hash(hx >> 1, hy >> 1, 5) < P.fringeShare) snow = true;
      if (snow) { const s = sh > 1.05 ? sn[2] : sh < 0.85 ? sn[0] : sn[1]; c[0] = s[0]; c[1] = s[1]; c[2] = s[2]; }
      // ---- terraces: contour lines, light where the ground falls toward the upper left, dark toward the lower right
      for (let pass = detail === 0 ? 1 : 0; pass < 2; pass++) {
        const cl = pass ? P.major : P.minor;
        if (h <= cl.from) continue;
        const b = Math.floor(h / cl.step);
        if (b <= 0) continue;
        const dr = band(i + bw_, cl.step, b) < b || band(i + 1, cl.step, b) < b;
        const ul = !dr && (band(i - bw_, cl.step, b) < b || band(i - 1, cl.step, b) < b);
        if (dr) {
          if (snow && detail === 0) { /* far: no lines on the snow, they would only flicker */ } else if (snow) { const s = snl[pass]; c[0] = s[0]; c[1] = s[1]; c[2] = s[2]; } else { c[0] *= cl.dark; c[1] *= cl.dark; c[2] *= cl.dark; }
        } else if (ul) {
          if (!snow) { c[0] = c[0] * cl.light + 6; c[1] = c[1] * cl.light + 6; c[2] = c[2] * cl.light + 6; }
        } else if (pass && !snow) {
          // the strong line casts one art pixel of shadow to the lower right
          const j = i - bw_ - 1, bj = band(j, cl.step, 0);
          if (bj > 0 && E[j] > cl.from && (band(j + bw_, cl.step, bj) < bj || band(j + 1, cl.step, bj) < bj)) { c[0] *= cl.drop; c[1] *= cl.drop; c[2] *= cl.drop; }
        }
      }
      // ---- forest (round 1: a calm area that follows the relief; the canopy comes in round 2)
      if (!snow && cv === 3 && h < 1850) {
        let f = sh < P.forestLo ? P.forestLo : sh > P.forestHi ? P.forestHi : sh;
        c[0] = forest[0] * f; c[1] = forest[1] * f; c[2] = forest[2] * f;
      }
      // ---- coast: one art pixel darker on the land
      if (!Lnd[i - 1] || !Lnd[i + 1] || !Lnd[i - bw_] || !Lnd[i + bw_]) { c[0] *= P.shore; c[1] *= P.shore; c[2] *= P.shore; }
      const r = c[0] > 255 ? 255 : c[0] | 0, g = c[1] > 255 ? 255 : c[1] | 0, bl = c[2] > 255 ? 255 : c[2] | 0;
      out[y * aw + x] = 0xff000000 | (bl << 16) | (g << 8) | r;
    }
    return out;
  }

  // A cut of a map for the test page (tools/karte_ausschnitte.js): `cut` the description, `b` its
  // bytes, inflated. Gives what the picture reads of a map, the same numbers as the whole map.
  function fromCut(cut, b) {
    const W = cut.W, H = cut.H, n = W * H, hn = cut.earth ? (W >> 1) * (H >> 1) : 0;
    const m = { W: W, H: H, ox: cut.ox, oy: cut.oy, land: new Uint8Array(n), mag: b.slice(n, 2 * n), rowT: new Int16Array(H) };
    if (cut.cover) { m.cover = new Uint8Array(n); m.feat = new Uint8Array(n); m.snow = new Uint8Array(n); }
    for (let i = 0; i < n; i++) {
      const c = b[i];
      m.land[i] = c & 7 ? 1 : 0;
      if (!m.cover) continue;
      m.cover[i] = c & 7; m.snow[i] = c >> 7;
      m.feat[i] = ((c >> 3) & 1) | (((c >> 4) & 1) << 1) | (((c >> 5) & 1) << 2) | (((c >> 6) & 1) << 3);
    }
    if (hn) { m.hgt = b.slice(2 * n, 2 * n + hn); m.hw = W >> 1; m.hh = H >> 1; }
    for (let y = 0; y < H; y++) m.rowT[y] = (b[2 * n + hn + 2 * y] | (b[2 * n + hn + 2 * y + 1] << 8)) << 16 >> 16;
    return m;
  }

  G.PixMap = { Source: Source, render: render, fromCut: fromCut, hash: hash, noise: noise };
})(globalThis.G = globalThis.G || {});
