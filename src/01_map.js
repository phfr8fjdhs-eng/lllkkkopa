(function (G) {
  'use strict';

  function boxBlur(src, W, H, r, tmp) {
    const win = 2 * r + 1;
    for (let y = 0; y < H; y++) {
      const row = y * W;
      let acc = 0;
      for (let x = -r; x <= r; x++) acc += src[row + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) {
        tmp[row + x] = acc / win;
        acc += src[row + Math.min(W - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < W; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) {
        src[y * W + x] = acc / win;
        acc += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x];
      }
    }
  }

  function makeNoise(seed) {
    const rng = new G.RNG(seed), lat = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) lat[i] = rng.next();
    function v(x, y) {
      const xi = Math.floor(x), yi = Math.floor(y);
      let fx = x - xi, fy = y - yi;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
      const a = lat[y0 | x0], b = lat[y0 | x1], c = lat[y1 | x0], d = lat[y1 | x1];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
    return function (x, y, oct) {
      let s = 0, amp = 1, tot = 0, f = 1;
      for (let o = 0; o < oct; o++) {
        s += v(x * f + o * 37.1, y * f + o * 91.7) * amp;
        tot += amp; amp *= 0.5; f *= 2;
      }
      return s / tot;
    };
  }

  // Turn tiny islands into water and tiny ponds into land, so every piece of the map is playable.
  function cleanup(cls, W, H) {
    const N = W * H, seen = new Uint8Array(N), q = new Int32Array(G.qLen(N)), QM = q.length - 1;
    for (let s = 0; s < N; s++) {
      if (seen[s]) continue;
      const isLand = cls[s] > 0;
      let qh = 0, qt = 0;
      q[qt++ & QM] = s; seen[s] = 1;
      while (qh < qt) {
        if (qt - qh > QM) throw new Error('BFS queue too short');
        const t = q[qh++ & QM], x = t % W, y = (t - x) / W;
        if (x > 0) { const n = t - 1; if (!seen[n] && (cls[n] > 0) === isLand) { seen[n] = 1; q[qt++ & QM] = n; } }
        if (x < W - 1) { const n = t + 1; if (!seen[n] && (cls[n] > 0) === isLand) { seen[n] = 1; q[qt++ & QM] = n; } }
        if (y > 0) { const n = t - W; if (!seen[n] && (cls[n] > 0) === isLand) { seen[n] = 1; q[qt++ & QM] = n; } }
        if (y < H - 1) { const n = t + W; if (!seen[n] && (cls[n] > 0) === isLand) { seen[n] = 1; q[qt++ & QM] = n; } }
      }
      if (isLand && qt < 12) for (let i = 0; i < qt; i++) cls[q[i & QM]] = 0;
      else if (!isLand && qt < 30) for (let i = 0; i < qt; i++) cls[q[i & QM]] = 1;
    }
  }

  G.makeNoise = makeNoise; G.cleanupMap = cleanup;   // also used by the campaign maps (src/03d_level.js)

  // Invented maps. `kind` picks the overall shape; the default is a scatter of continents.
  // `ref` is the width the features are sized for, so a small preview shows the same world.
  const SHAPES = {
    zufall: { share: 0.4, freq: 4.6 },
    inseln: { share: 0.24, freq: 17 },
    pangaea: { share: 0.5, freq: 4.2 },
    ring: { share: 0.36, freq: 5.5 },
    duell: { share: 0.37, freq: 5 },
    seen: { share: 0.74, freq: 9 }
  };
  // plain square root, so every device builds exactly the same map
  function hyp(x, y) { return Math.sqrt(x * x + y * y); }
  G.randomClassMap = function (W, H, seed, kind, ref) {
    const N = W * H, cls = new Uint8Array(N), e = new Float32Array(N);
    const sh = SHAPES[kind] || SHAPES.zufall, k = (ref || W) / W;
    const fbm = makeNoise(seed ^ 0x51ed27), sc = W / sh.freq;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H;
      const nx = Math.abs(u - 0.5) * 2, ny = Math.abs(v - 0.5) * 2;
      const edge = Math.max(nx, ny), n = fbm(x / sc, y / sc, 5);
      let h;
      if (kind === 'pangaea') h = n * 0.5 + 0.62 * (1 - hyp(nx, ny));
      else if (kind === 'ring') h = n * 0.45 + 0.7 * (1 - Math.abs(hyp(nx, ny * 0.92) - 0.6) * 3.4);
      else if (kind === 'duell') {
        const dl = hyp((u - 0.25) / 0.2, (v - 0.5) / 0.4), dr = hyp((u - 0.75) / 0.2, (v - 0.5) / 0.4);
        h = n * 0.5 + 0.55 * (1 - Math.min(dl, dr));
      } else if (kind === 'seen') h = n - Math.max(0, edge - 0.86) * 3;
      else h = n - Math.max(0, edge - 0.74) * 1.7;
      e[y * W + x] = h;
    }
    const sample = new Float32Array(Math.ceil(N / 7));
    for (let i = 0, j = 0; i < N && j < sample.length; i += 7, j++) sample[j] = e[i];
    sample.sort();
    const thr = sample[Math.floor(sample.length * (1 - sh.share))];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (e[i] <= thr) continue;
      const ridge = 1 - Math.abs(fbm(x * k / 60 + 900, y * k / 60 + 900, 4) * 2 - 1);
      const plat = fbm(x * k / 90 + 400, y * k / 90 + 400, 3);
      cls[i] = (ridge > 0.9 && e[i] > thr + 0.02) ? 3 : (plat > 0.6 ? 2 : 1);
    }
    cleanup(cls, W, H);
    return cls;
  };
  // Build the playable map from a class grid (0 water, 1 plain, 2 plateau, 3 mountain range).
  G.buildMap = function (W, H, cls, seed, meta) {
    const N = W * H;
    const land = new Uint8Array(N), mag = new Uint8Array(N), shore = new Uint8Array(N);
    let landTiles = 0;
    for (let i = 0; i < N; i++) if (cls[i]) { land[i] = 1; landTiles++; }
    if (meta && meta.oneBank) landTiles -= G.oneBank(land, W, H, function (t) { land[t] = 0; cls[t] = 0; });

    // Distance to the nearest tile of the other kind (land <-> water), capped.
    const dist = new Uint8Array(N), q = new Int32Array(G.qLen(N)), QM = q.length - 1;
    let qh = 0, qt = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, l = land[i];
      if ((x > 0 && land[i - 1] !== l) || (x < W - 1 && land[i + 1] !== l) ||
          (y > 0 && land[i - W] !== l) || (y < H - 1 && land[i + W] !== l)) {
        dist[i] = 1; shore[i] = l ? 1 : 2; q[qt++ & QM] = i;
      }
    }
    while (qh < qt) {
        if (qt - qh > QM) throw new Error('BFS queue too short');
      const i = q[qh++ & QM], d = dist[i];
      if (d >= 30) continue;
      const l = land[i], x = i % W, y = (i - x) / W;
      if (x > 0 && land[i - 1] === l && !dist[i - 1]) { dist[i - 1] = d + 1; q[qt++ & QM] = i - 1; }
      if (x < W - 1 && land[i + 1] === l && !dist[i + 1]) { dist[i + 1] = d + 1; q[qt++ & QM] = i + 1; }
      if (y > 0 && land[i - W] === l && !dist[i - W]) { dist[i - W] = d + 1; q[qt++ & QM] = i - W; }
      if (y < H - 1 && land[i + W] === l && !dist[i + W]) { dist[i + W] = d + 1; q[qt++ & QM] = i + W; }
    }

    // Elevation: rolling plains everywhere, raised inside plateau and mountain regions.
    const fbm = makeNoise(seed);
    const M = new Float32Array(N), P = new Float32Array(N), tmp = new Float32Array(N);
    for (let i = 0; i < N; i++) { if (cls[i] === 3) M[i] = 1; if (cls[i] >= 2) P[i] = 1; }
    boxBlur(M, W, H, 3, tmp); boxBlur(M, W, H, 2, tmp);
    boxBlur(P, W, H, 4, tmp); boxBlur(P, W, H, 3, tmp);
    // Maps cut from the real Earth know where they lie (meta.lat, meta.lon). There Antarctica and
    // Greenland carry their ice sheet: the ground rises from the coast to a dome some 3000 m high.
    const geo = meta.lat ? { proj: 'merc', lat: meta.lat, lon: meta.lon } : null;
    const lats = G.rowLats(H, geo);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!land[i]) { mag[i] = dist[i] || 30; continue; }
      const n = fbm(x / 48, y / 48, 4), n2 = fbm(x / 11 + 300, y / 11 + 300, 3);
      let e = Math.max(0, (n - 0.45) * 26) + n2 * 6;
      e += P[i] * (7 + 6 * n2) + M[i] * (9 + 14 * n2);
      e *= 0.4 + 0.6 * Math.min(1, (dist[i] || 30) / 5);
      if (geo && geo.lon) {
        const lat = lats[y], lon = geo.lon[0] + (x + 0.5) / W * (geo.lon[1] - geo.lon[0]), lw = lon > 180 ? lon - 360 : lon;
        if (lat < -64 || (lat > 68 && lw > -73 && lw < -12) || (lat > 59 && lat <= 68 && lw > -55 && lw < -40)) e += 10 * Math.min(1, (dist[i] || 30) / 14);
      }
      mag[i] = Math.min(30, Math.round(e));
    }

    // Connected bodies of water, so ships only sail where they can actually arrive.
    const wcomp = new Uint16Array(N), wsize = [0];
    let nc = 0;
    for (let s = 0; s < N; s++) {
      if (land[s] || wcomp[s]) continue;
      nc++; qh = 0; qt = 0; q[qt++ & QM] = s; wcomp[s] = nc;
      while (qh < qt) {
        if (qt - qh > QM) throw new Error('BFS queue too short');
        const t = q[qh++ & QM], x = t % W, y = (t - x) / W;
        if (x > 0 && !land[t - 1] && !wcomp[t - 1]) { wcomp[t - 1] = nc; q[qt++ & QM] = t - 1; }
        if (x < W - 1 && !land[t + 1] && !wcomp[t + 1]) { wcomp[t + 1] = nc; q[qt++ & QM] = t + 1; }
        if (y > 0 && !land[t - W] && !wcomp[t - W]) { wcomp[t - W] = nc; q[qt++ & QM] = t - W; }
        if (y < H - 1 && !land[t + W] && !wcomp[t + W]) { wcomp[t + W] = nc; q[qt++ & QM] = t + W; }
      }
      wsize.push(qt);
    }

    return G.addClimate({
      W: W, H: H, N: N, land: land, mag: mag, shore: shore, wcomp: wcomp, wsize: wsize,
      landTiles: landTiles,
      // Ranges are tuned for a two-million-tile world; smaller maps scale them down.
      S: G.within(Math.sqrt(N / 2e6), 0.4, 1),
      id: meta.id, name: meta.name, nations: G.earthNations(meta)
    }, lats);
  };

  // ---------- climate: height, temperature and what the cold does ----------
  // Latitude of every row of a map, in degrees. `geo.proj` is 'merc' (the small maps, Mercator) or
  // 'pat' (the Earth, Patterson), `geo.lat` the southern and northern edge. Invented maps pretend
  // to reach from 55 N down to 5 N. Only G.M and plain arithmetic, so every device gets the same rows.
  G.rowLats = function (H, geo) {
    const M = G.M, RAD = M.PI / 180, out = new Float64Array(H);
    // inverse of a rising function by halving the interval
    const solve = function (f, v, lo, hi) { for (let i = 0; i < 46; i++) { const m = (lo + hi) / 2; if (f(m) < v) lo = m; else hi = m; } return (lo + hi) / 2; };
    if (!geo || !geo.lat) { for (let y = 0; y < H; y++) out[y] = 55 - 50 * (y + 0.5) / H; return out; }
    let fwd;
    if (geo.proj === 'pat') fwd = function (phi) { const p2 = phi * phi; return phi * (1.0148 + p2 * p2 * (0.23185 + p2 * (-0.14499 + p2 * 0.02406))); };
    else {
      // Mercator: y = artanh(sin(phi)), found by halving as well (G.M has no logarithm)
      const tanh = function (v) { const e = M.exp(2 * v); return (e - 1) / (e + 1); };
      fwd = function (phi) { return solve(tanh, M.sin(phi), -4, 4); };
    }
    const lim = geo.proj === 'pat' ? 90 : 85;
    const cl = function (d) { return d < -lim ? -lim : d > lim ? lim : d; };
    const ys = fwd(cl(geo.lat[0]) * RAD), yn = fwd(cl(geo.lat[1]) * RAD);
    for (let y = 0; y < H; y++) out[y] = solve(fwd, yn - (y + 0.5) / H * (yn - ys), -M.PI / 2, M.PI / 2) / RAD;
    return out;
  };
  // Height in metres, mean temperature and the cold factor of every tile, worked out on demand
  // (no extra memory per tile: the Earth has sixteen million of them).
  //   height       the Earth: the real height; other maps: 150 m for every step of `mag`
  //   temperature  at sea level 27 C on the equator, 10 C at 45 degrees, -1 C at 60, -31 C at the poles, and 6.5 C colder
  //                for every 1000 m of height
  //   cold         1 down to freezing, then rising evenly to 2 at -45 C: how many times slower
  //                the frozen ground is to cross (see G.groundSpeed in 03_game.js)
  G.CLIMATE = { equator: 27, k: 0.0175, pow: 1.8, lapse: 6.5, coldest: 45, step: 150 };
  G.addClimate = function (map, lats) {
    const M = G.M, C = G.CLIMATE, W = map.W, H = map.H, rowT = new Int16Array(H);
    for (let y = 0; y < H; y++) {
      const al = lats[y] < 0 ? -lats[y] : lats[y];
      rowT[y] = M.round(10 * (C.equator - (al > 0.01 ? C.k * M.pow(al, C.pow) : 0)));
    }
    const mag = map.mag, hgt = map.hgt, hw = map.hw, hh = map.hh;
    map.rowLat = lats; map.rowT = rowT;
    map.elevOf = hgt ? function (t) {
      const x = t % W, y = (t - x) / W, hx = x >> 1, hy = y >> 1;
      const v = hgt[(hy < hh ? hy : hh - 1) * hw + (hx < hw ? hx : hw - 1)];
      return (v * v * 8850 / 65025) | 0;            // the builder stores sqrt(height / 8850 m) in a byte
    } : function (t) { return mag[t] * C.step; };
    // in tenths of a degree, a whole number
    map.temp10 = function (t) { return rowT[(t / W) | 0] - M.round(C.lapse * map.elevOf(t) / 100); };
    map.tempOf = function (t) { return M.round(map.temp10(t) / 10); };
    map.coldOf = function (t) {
      const d = -map.temp10(t);
      return d <= 0 ? 1 : d >= C.coldest * 10 ? 2 : 1 + d / (C.coldest * 10);
    };
    return map;
  };

  // ---------- the Earth: a map made from real data (tools/build_world.py) ----------
  // What the land is covered with. Together with the height it decides how hard a tile is to
  // take (see G.TERRAIN in 03_game.js) and how it is painted.
  G.COVER = { WATER: 0, GRASS: 1, FARM: 2, FOREST: 3, DESERT: 4, TUNDRA: 5, ICE: 6, SWAMP: 7 };
  G.COVER_NAME = ['Wasser', 'Grasland', 'Ackerland', 'Wald', 'Wüste', 'Tundra', 'Eis', 'Sumpf'];
  // bits of map.feat
  G.FEAT = { RIVER: 1, GREAT: 2, TAIGA: 4, JUNGLE: 8 };

  // «Rework» (28.12.2026, Lenno: «I have a border on the other side and suddenly lost land up there»): with «Stücke 4×4» a
  // piece of G.CELL x G.CELL tiles has one owner, but at a narrow strait a piece can lie on both banks: whoever took it got a
  // tile on the other side, and the one over there lost it. There only the larger bank keeps its land in the piece, the
  // other tiles (two on average, 535 pieces on the Earth) become sea. Two parts that meet within the pieces around are one
  // bank (a bay). Returns how many tiles went; drop(t) clears one.
  G.oneBank = function (land, W, H, drop) {
    let gone = 0;
    for (let i = 0, n = 1; n && i < 4; i++) gone += n = onePass(land, W, H, drop);   // (what goes can part a bay near by)
    return gone;
  };
  const onePass = function (land, W, H, drop) {
    const C = G.CELL, w = 3 * C, part = new Int8Array(C * C), near = new Uint8Array(w * w), q = new Int32Array(w * w);
    let gone = 0;
    for (let by = 0; by < H; by += C) for (let bx = 0; bx < W; bx += C) {
      const ex = Math.min(C, W - bx), ey = Math.min(C, H - by);
      let n = 0;
      for (let y = 0; y < ey; y++) for (let x = 0, t = (by + y) * W + bx; x < ex; x++, t++) n += land[t];
      if (n < 2 || n === ex * ey) continue;
      // the parts of the piece
      part.fill(-1);
      let parts = 0, big = 0, at = -1;
      for (let i = 0; i < C * C; i++) {
        const X = i % C, Y = (i - X) / C;
        if (X >= ex || Y >= ey || part[i] >= 0 || !land[(by + Y) * W + bx + X]) continue;
        let a = 0, b = 0;
        q[b++] = i; part[i] = parts;
        while (a < b) {
          const j = q[a++], x = j % C, y = (j - x) / C;
          for (let k = 0; k < 4; k++) {
            const u = x + (k === 0 ? 1 : k === 1 ? -1 : 0), v = y + (k === 2 ? 1 : k === 3 ? -1 : 0), m = v * C + u;
            if (u < 0 || v < 0 || u >= ex || v >= ey || part[m] >= 0 || !land[(by + v) * W + bx + u]) continue;
            part[m] = parts; q[b++] = m;
          }
        }
        parts++;
        if (b > big) { big = b; at = i; }
      }
      if (parts < 2) continue;
      // what hangs together with the largest within the pieces around
      near.fill(0);
      let a = 0, b = 0;
      { const x = at % C, m = ((at - x) / C + C) * w + x + C; near[m] = 1; q[b++] = m; }
      while (a < b) {
        const j = q[a++], x = j % w, y = (j - x) / w;
        for (let k = 0; k < 4; k++) {
          const u = x + (k === 0 ? 1 : k === 1 ? -1 : 0), v = y + (k === 2 ? 1 : k === 3 ? -1 : 0), m = v * w + u, X = bx - C + u, Y = by - C + v;
          if (u < 0 || v < 0 || u >= w || v >= w || X < 0 || Y < 0 || X >= W || Y >= H || near[m] || !land[Y * W + X]) continue;
          near[m] = 1; q[b++] = m;
        }
      }
      for (let y = 0; y < ey; y++) for (let x = 0, t = (by + y) * W + bx; x < ex; x++, t++) if (land[t] && !near[(y + C) * w + x + C]) { drop(t); gone++; }
    }
    return gone;
  };

  // `cls`: one byte per tile as written by the builder (cover in bits 0-2, river bit 3, great
  // river bit 4, taiga bit 5, rain forest bit 6, snow cap bit 7). `cost`: 0..30 per tile. `hgt`: height at half
  // the resolution, for the relief shading only.
  G.MIN_ISLAND = 100;   // smallest island (in tiles, about 5000 km2) the Earth keeps, see buildWorld
  // «Langes Spiel», Paket 8: islands that matter as bases are kept however small, with at least a
  // disc of G.ISLE_R tiles of ground (enough for a port and an airfield). Nations do not start on
  // them (map.isle, Game.freeLandNear). Name, longitude, latitude. Only the Earth, only in the mode.
  G.ISLES = [
    ['Malta', 14.4, 35.9], ['Zypern', 33.2, 35.05], ['Kreta', 24.9, 35.2], ['Korsika', 9.1, 42.15], ['Sardinien', 9.0, 40.05],
    ['Azoren', -25.5, 37.8], ['Kanaren', -15.6, 28.0], ['Kapverden', -23.6, 15.1], ['Bermuda', -64.75, 32.3], ['Ascension', -14.35, -7.95],
    ['St. Helena', -5.7, -15.95], ['Falklandinseln', -59.0, -51.75], ['Island', -18.6, 64.9], ['Färöer', -6.9, 62.0], ['Diego Garcia', 72.42, -7.32],
    ['Seychellen', 55.5, -4.65], ['Mauritius', 57.55, -20.25], ['Sri Lanka', 80.7, 7.8], ['Andamanen', 92.75, 11.7], ['Okinawa', 127.9, 26.5],
    ['Guam', 144.8, 13.45], ['Midway', -177.37, 28.2], ['Hawaii', -155.5, 19.6], ['Wake', 166.63, 19.29], ['Tahiti', -149.45, -17.65]
  ];
  G.ISLE_R = 4;
  // «Rework» (30.12.2026, Lenno: «very small islands have no room»; opt.isles 2): the same islands and a few more on the
  // sea lanes, each with a radius of its own and an uneven coast (G.isleDisc), room for an airfield, a port and air defence.
  // An island that is that big already stays as it is. Name, longitude, latitude, radius in tiles of the full Earth
  G.ISLES_BIG = { 'Malta': 9, 'Zypern': 12, 'Kreta': 12, 'Korsika': 11, 'Sardinien': 13, 'Azoren': 12, 'Kanaren': 13, 'Kapverden': 11, 'Bermuda': 10, 'Ascension': 11, 'St. Helena': 10, 'Falklandinseln': 14, 'Färöer': 10,
    'Diego Garcia': 11, 'Seychellen': 10, 'Mauritius': 11, 'Andamanen': 11, 'Okinawa': 11, 'Guam': 12, 'Midway': 11, 'Hawaii': 14, 'Wake': 10, 'Tahiti': 12 };
  G.ISLES_MORE = [
    ['Galápagos', -90.6, -0.6, 12], ['Osterinsel', -109.35, -27.1, 10], ['Fidschi', 178.0, -17.8, 12], ['Neukaledonien', 165.5, -21.3, 12], ['Guadalcanal', 160.1, -9.6, 12], ['Kwajalein', 167.7, 9.0, 10], ['Palau', 134.55, 7.5, 10],
    ['Iwo Jima', 141.3, 24.8, 10], ['Attu', 173.0, 52.9, 10], ['Sokotra', 53.9, 12.5, 11], ['Malediven', 73.4, 3.2, 10], ['Kerguelen', 69.5, -49.35, 12], ['Südgeorgien', -36.7, -54.4, 11], ['Tristan da Cunha', -12.3, -37.1, 10],
    ['Jan Mayen', -8.5, 71.0, 10], ['Samoa', -172.1, -13.7, 11], ['Trindade', -29.3, -20.5, 10], ['Clipperton', -109.2, 10.3, 10]
  ];
  // Is a tile (dx, dy) off the middle part of an island of radius R? Three waves round the coast, different for every seed
  G.isleDisc = function (R, seed) {
    const M = G.M, a = (seed * 37 % 63) / 10, b = (seed * 53 % 63) / 10, c = (seed * 71 % 63) / 10, k = 0.72 + (seed % 5) * 0.06;   // k: longer than wide
    return function (dx, dy) {
      const u = dx * M.cos(a) + dy * M.sin(a), v = (dy * M.cos(a) - dx * M.sin(a)) / k, l = M.sqrt(u * u + v * v); if (l < 1) return true;
      const p = u / l, q = v / l, s2 = 2 * p * q, c2 = p * p - q * q, s3 = s2 * p + c2 * q, c3 = c2 * p - s2 * q;   // sine and cosine of 2 and 3 times the angle (G.M has no atan2)
      const r = R * (1 + 0.16 * (s2 * M.cos(b) + c2 * M.sin(b)) + 0.14 * (s3 * M.cos(c) + c3 * M.sin(c)));
      return u * u + v * v <= r * r;
    };
  };
  G.EARTH_LON0 = -169.2;   // where the Earth map is cut (tools/build_world.py, LON0)
  // «Erde (leicht)» (28.11.2026): the same Earth with half the width and height, so a quarter of
  // the tiles and of the memory. Built when it loads from the same three pictures (`def.src`):
  // lightEarth makes the map entry, halveEarth shrinks the pictures. A 2 x 2 block becomes land when
  // at least two of its four pixels are land; it takes the most common ground, keeps every river
  // and lake mark (or of the bits, so rivers stay unbroken), snow by majority, the mean crossing
  // cost and the mean height. Islands are counted in the smaller tiles (G.MIN_ISLAND / 4).
  // 30.11.2026: Antarctica takes the field as a nation of its own on the Earth (the data has no
  // country there). On the ice of East Antarctica; the light Earth has half the tiles.
  G.earthNations = function (def) {
    const list = (def.nations || []).slice();
    const id = String(def.id || '');
    if ((id === 'erde' || id === 'erde-leicht') && !list.some(function (n) { return n[0] === 'Antarktis'; })) {
      const half = id === 'erde-leicht';
      list.push(['Antarktis', half ? 2000 : 4000, half ? 1400 : 2800, 2, 'AQ']);
    } else if (id === 'welt' && !list.some(function (n) { return n[0] === 'Antarktis'; })) list.push(['Antarktis', 600, 775, 2, 'AQ']);
    return list;
  };
  G.lightEarth = function (def) {
    return {
      id: def.id + '-leicht', name: def.name + ' (leicht)', v: 2, half: true, src: def,
      w: def.w >> 1, h: def.h >> 1, lat: def.lat, credit: def.credit, thumb: def.thumb,
      nations: (def.nations || []).map(function (n) { return [n[0], n[1] >> 1, n[2] >> 1].concat(n.slice(3)); })
    };
  };
  G.halveEarth = function (W, H, cls, cost, hgt) {
    const w = W >> 1, h = H >> 1, c2 = new Uint8Array(w * h), m2 = new Uint8Array(w * h);
    const n4 = [0, 0, 0, 0], cnt = new Uint8Array(8);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = 2 * y * W + 2 * x;
      n4[0] = a; n4[1] = a + 1; n4[2] = a + W; n4[3] = a + W + 1;
      let land = 0, featB = 0, snowN = 0, sum = 0;
      cnt.fill(0);
      for (let k = 0; k < 4; k++) {
        const c = cls[n4[k]], cv = c & 7;
        if (!cv) continue;
        land++; cnt[cv]++; featB |= c & 0x78; if (c >> 7) snowN++; sum += cost[n4[k]];
      }
      if (land < 2) continue;
      let best = 1;
      for (let v = 2; v < 8; v++) if (cnt[v] > cnt[best]) best = v;
      const i = y * w + x;
      c2[i] = best | featB | (2 * snowN >= land ? 0x80 : 0);
      m2[i] = ((sum + (land >> 1)) / land) | 0;
    }
    // halving leaves pools of 1 to 3 water tiles in coasts and fjords; the full Earth has no lake
    // under 6 tiles, so they become land like their neighbours
    {
      const N = w * h, seen = new Uint8Array(N), q = new Int32Array(4);
      for (let s = 0; s < N; s++) {
        if (c2[s] & 7 || seen[s]) continue;
        let qt = 0, open = [s], big = false;
        seen[s] = 1;
        while (open.length) {
          const t = open.pop(), x = t % w;
          if (qt < 4) q[qt] = t;
          qt++;
          if (qt > 3) { big = true; }
          const nb = [x > 0 ? t - 1 : -1, x < w - 1 ? t + 1 : -1, t >= w ? t - w : -1, t + w < N ? t + w : -1];
          for (const n of nb) if (n >= 0 && !(c2[n] & 7) && !seen[n]) { seen[n] = 1; open.push(n); }
        }
        if (big) continue;
        for (let i = 0; i < qt; i++) {
          const t = q[i], x = t % w;
          for (const n of [x > 0 ? t - 1 : -1, x < w - 1 ? t + 1 : -1, t >= w ? t - w : -1, t + w < N ? t + w : -1]) {
            if (n >= 0 && c2[n] & 7) { c2[t] = c2[n] & 0x87; m2[t] = m2[n]; break; }
          }
        }
      }
    }
    const HW = W >> 1, HH = H >> 1, hw = w >> 1, hh = h >> 1, h2 = new Uint8Array(hw * hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) {
      const a = 2 * y * HW + 2 * x, b = 2 * y + 1 < HH ? a + HW : a, r = 2 * x + 1 < HW ? 1 : 0;
      h2[y * hw + x] = ((hgt[a] + hgt[a + r] + hgt[b] + hgt[b + r] + 2) / 4) | 0;
    }
    return { cls: c2, cost: m2, hgt: h2 };
  };
  G.buildWorld = function (def, cls, cost, hgt, opt) {
    const minIsland = (opt && opt.minIsland) || G.MIN_ISLAND;
    const W = def.w, H = def.h, N = W * H;
    const land = new Uint8Array(N), mag = new Uint8Array(N), shore = new Uint8Array(N);
    const cover = new Uint8Array(N), feat = new Uint8Array(N), snow = new Uint8Array(N);
    let landTiles = 0;
    for (let i = 0; i < N; i++) {
      const c = cls[i], cv = c & 7;
      if (!cv) continue;
      snow[i] = c >> 7;
      land[i] = 1; landTiles++; cover[i] = cv; mag[i] = cost[i] > 30 ? 30 : cost[i];
      feat[i] = ((c >> 3) & 1) | (((c >> 4) & 1) << 1) | (((c >> 5) & 1) << 2) | (((c >> 6) & 1) << 3);
    }
    // «Langes Spiel»: the islands of G.ISLES get their ground first (a disc where there is sea)
    // (14.12.2026: the centres and the base islands' tiles as sets, a few thousand tiles, not two arrays of 16 MB)
    const keep = opt && opt.isles ? new Set() : null, isle = keep ? new Set() : null;
    if (keep) {
      const lats = G.rowLats(H, { proj: 'pat', lat: def.lat || [-57.5, 79.5] }), big = opt.isles === 2, half = W < 4000 ? 0.5 : 1;
      let no = 0;
      // how much land hangs together round here, counted up to `top`
      const mass = function (x, y, r, top) {
        const seen = new Set(), q = [];
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const t = (y + dy) * W + x + dx; if (land[t]) { seen.add(t); q.push(t); } }
        for (let i = 0; i < q.length && q.length < top; i++) { const c = q[i]; for (const u of [c - 1, c + 1, c - W, c + W]) if (u >= 0 && u < N && land[u] && !seen.has(u)) { seen.add(u); q.push(u); } }
        return q.length;
      };
      for (const it of big ? G.ISLES.concat(G.ISLES_MORE) : G.ISLES) {
        let R0 = big ? it[3] || G.ISLES_BIG[it[0]] || 0 : 0;
        let y = 0;
        while (y < H - 1 && lats[y] > it[2]) y++;
        const lon = it[1] < G.EARTH_LON0 ? it[1] + 360 : it[1], x = Math.floor((lon - G.EARTH_LON0) / 360 * W);
        if (R0 && (x < 6 || y < 6 || x >= W - 6 || y >= H - 6 || mass(x, y, 5, 330 * half * half) >= 330 * half * half)) R0 = 0;   // big enough as it is
        const R = R0 ? Math.max(G.ISLE_R + 2, Math.round(R0 * half)) : G.ISLE_R, on = R0 ? G.isleDisc(R, ++no * 7 + it[0].length) : null, B = on ? Math.ceil(R * 1.4) : R;
        if (x < B || y < B || x >= W - B || y >= H - B) continue;
        keep.add(y * W + x);
        for (let dy = -B; dy <= B; dy++) for (let dx = -B; dx <= B; dx++) {
          if (on ? !on(dx, dy) : dx * dx + dy * dy > R * R + R) continue;
          const t = (y + dy) * W + x + dx;
          if (land[t]) continue;
          land[t] = 1; landTiles++; cover[t] = 1; mag[t] = 2;
        }
      }
    }
    if (opt && opt.oneBank) landTiles -= G.oneBank(land, W, H, function (t) { land[t] = 0; cover[t] = 0; feat[t] = 0; snow[t] = 0; mag[t] = 0; });
    // Small islands become sea (17.11.2026: there were far too many tiny ones). Every island under
    // G.MIN_ISLAND tiles goes, also one a nation starts on (18.11.2026): such a nation starts on
    // land close by, or stays out (Game.setup, freeLandNear).
    {
      const q = new Int32Array(G.qLen(N)), QM = q.length - 1, seen = new Uint8Array(N);
      for (let s = 0; s < N; s++) {
        if (!land[s] || seen[s]) continue;
        let qh = 0, qt = 0;
        q[qt++ & QM] = s; seen[s] = 1;
        while (qh < qt) {
        if (qt - qh > QM) throw new Error('BFS queue too short');
          const t = q[qh++ & QM], x = t % W;
          if (x > 0 && land[t - 1] && !seen[t - 1]) { seen[t - 1] = 1; q[qt++ & QM] = t - 1; }
          if (x < W - 1 && land[t + 1] && !seen[t + 1]) { seen[t + 1] = 1; q[qt++ & QM] = t + 1; }
          if (t >= W && land[t - W] && !seen[t - W]) { seen[t - W] = 1; q[qt++ & QM] = t - W; }
          if (t + W < N && land[t + W] && !seen[t + W]) { seen[t + W] = 1; q[qt++ & QM] = t + W; }
        }
        if (keep && qt < 20000) {
          let k = false;
          for (let i = 0; i < qt && !k; i++) if (keep.has(q[i & QM])) k = true;
          if (k) { if (qt < 1000) for (let i = 0; i < qt; i++) isle.add(q[i & QM]); continue; }   // Iceland and Sri Lanka stay open to nations
        }
        if (qt >= minIsland) continue;
        for (let i = 0; i < qt; i++) { const t = q[i & QM]; land[t] = 0; cover[t] = 0; feat[t] = 0; snow[t] = 0; mag[t] = 0; }
        landTiles -= qt;
      }
    }
    // the coast, on both sides
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const l = land[i];
      if ((x > 0 && land[i - 1] !== l) || (x < W - 1 && land[i + 1] !== l) || (y > 0 && land[i - W] !== l) || (y < H - 1 && land[i + W] !== l)) shore[i] = l ? 1 : 2;
    }
    // Distance of every water tile to the nearest land, in thirds of a tile, by two sweeps over
    // the map (a chamfer transform: a straight step counts 3, a diagonal one 4). Whole numbers
    // only, so every device gets the same sea. It is what ships use to keep off the coast and
    // what the picture uses to shade the water.
    const INF = 60000, d = new Uint16Array(N);
    for (let i = 0; i < N; i++) d[i] = land[i] ? 0 : INF;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      let v = d[i];
      if (!v) continue;
      if (x > 0 && d[i - 1] + 3 < v) v = d[i - 1] + 3;
      if (y > 0) {
        if (d[i - W] + 3 < v) v = d[i - W] + 3;
        if (x > 0 && d[i - W - 1] + 4 < v) v = d[i - W - 1] + 4;
        if (x < W - 1 && d[i - W + 1] + 4 < v) v = d[i - W + 1] + 4;
      }
      d[i] = v;
    }
    for (let y = H - 1, i = N - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) {
      let v = d[i];
      if (!v) continue;
      if (x < W - 1 && d[i + 1] + 3 < v) v = d[i + 1] + 3;
      if (y < H - 1) {
        if (d[i + W] + 3 < v) v = d[i + W] + 3;
        if (x < W - 1 && d[i + W + 1] + 4 < v) v = d[i + W + 1] + 4;
        if (x > 0 && d[i + W - 1] + 4 < v) v = d[i + W - 1] + 4;
      }
      d[i] = v;
      const t = (v + 1) / 3 | 0;
      mag[i] = t > 30 ? 30 : t;
    }
    for (let i = 0; i < N; i++) if (!land[i] && d[i] < INF) { const t = (d[i] + 1) / 3 | 0; mag[i] = t > 30 ? 30 : t < 1 ? 1 : t; }

    // Connected bodies of water, so ships only sail where they can actually arrive.
    const wcomp = new Uint16Array(N), wsize = [0], q = new Int32Array(G.qLen(N)), QM = q.length - 1;
    let nc = 0;
    for (let s = 0; s < N; s++) {
      if (land[s] || wcomp[s]) continue;
      nc++;
      let qh = 0, qt = 0;
      q[qt++ & QM] = s; wcomp[s] = nc;
      while (qh < qt) {
        if (qt - qh > QM) throw new Error('BFS queue too short');
        const t = q[qh++ & QM], x = t % W, y = (t - x) / W;
        if (x > 0 && !land[t - 1] && !wcomp[t - 1]) { wcomp[t - 1] = nc; q[qt++ & QM] = t - 1; }
        if (x < W - 1 && !land[t + 1] && !wcomp[t + 1]) { wcomp[t + 1] = nc; q[qt++ & QM] = t + 1; }
        if (y > 0 && !land[t - W] && !wcomp[t - W]) { wcomp[t - W] = nc; q[qt++ & QM] = t - W; }
        if (y < H - 1 && !land[t + W] && !wcomp[t + W]) { wcomp[t + W] = nc; q[qt++ & QM] = t + W; }
      }
      wsize.push(qt);
    }
    return G.addClimate({
      W: W, H: H, N: N, land: land, mag: mag, shore: shore, wcomp: wcomp, wsize: wsize, landTiles: landTiles,
      cover: cover, feat: feat, snow: snow, hgt: hgt, hw: W >> 1, hh: H >> 1,
      S: G.within(Math.sqrt(N / 2e6), 0.4, 1),
      id: def.id, name: def.name, nations: G.earthNations(def), credit: def.credit || '', isle: isle, lat: def.lat || [-57.5, 79.5]
    }, G.rowLats(H, { proj: 'pat', lat: def.lat || [-57.5, 79.5] }));
  };
  // ---------- plan 5, step 1.1: the cell layer (doku/plan-5-leistung.md) ----------
  // With the switch opts.zellen the «Langes Spiel» reckons in cells of G.CELL x G.CELL tiles. Each
  // cell knows, made once per map (deterministic, no Math.random):
  //   cLand  (Uint8)       its land tiles (0 .. CELL²)
  //   cSpd   (Uint8 x 4)   how fast it is crossed northward, eastward, southward, westward (index
  //                        c * 4 + d, d = 0 N, 1 E, 2 S, 3 W): 128 is open lowland, 64 twice as slow,
  //                        0 no way by land. The cheapest way through the real tiles of the cell and
  //                        the next one in that direction, so a pass one tile wide makes a mountain
  //                        cell fast along it and leaves it slow across.
  //   cDef   (Uint8)       defence by the highest ground in it, x 64 (64 = open lowland), at most
  //                        G.LANG.cellDefMax
  //   cRiv   (Uint8, bits 1 << d)  a river on the edge toward the neighbour in direction d: there is
  //                        no way from this cell into that one without crossing river tiles in the
  //                        half of each cell next to their shared edge. A river
  //                        costs when it is crossed (G.LANG.cellRiver), not along it, so the river
  //                        tiles count as plain ground in cSpd.
  //   cCover (Uint8)       the cover most of its land has (for the picture and the bots)
  // The grid: map.cW x map.cH cells (not game.CW: that is the posture's grid of 16 x 16 tiles).
  // Ground per tile as tickAttack weighs it against a realm: height steps x G.groundSpeed (time) and
  // x G.groundLoss (defence), the river factor left out.
  // Only the land tiles per cell: all the page needs of it when the game runs in the worker (31.12.2026: without it the
  // preview of a wedge failed there, and no attack could be drawn)
  G.cellLand = function (map) {
    if (map.cLand) return;
    const C = G.CELL, W = map.W, H = map.H, cW = Math.ceil(W / C), cH = Math.ceil(H / C), l = new Uint8Array(cW * cH), land = map.land;
    for (let y = 0; y < H; y++) { const r = Math.floor(y / C) * cW; for (let x = 0; x < W; x++) if (land[y * W + x]) l[r + Math.floor(x / C)]++; }
    map.cW = cW; map.cH = cH; map.cLand = l;
  };
  G.cellLayer = function (map) {
    if (map.cSpd) return map;
    const C = G.CELL, W = map.W, H = map.H, cW = Math.ceil(W / C), cH = Math.ceil(H / C), n = cW * cH;
    const land = map.land, mg = map.mag, ft = map.feat, cov = map.cover;
    const cLand = new Uint8Array(n), cSpd = new Uint8Array(n * 4), cDef = new Uint8Array(n), cRiv = new Uint8Array(n), cCover = new Uint8Array(n);
    const L = (G.LANG && G.LANG.cellDefMax) || 4;
    // the time and defence factor of a tile from a table: height step (3) x cover (8), as G.groundSpeed
    // and G.groundLoss (called once per kind, not per tile)
    const HS = [1, 1.2121, 1.5152], HL = [1, 1.25, 1.5], TF = new Float64Array(24), TL = new Float64Array(24);
    const probe = { cover: cov ? new Uint8Array(1) : null };
    for (let k = 0; k < 24; k++) {
      if (probe.cover) probe.cover[0] = k & 7;
      TF[k] = HS[k >> 3] * G.groundSpeed(probe, 0); TL[k] = HL[k >> 3] * G.groundLoss(probe, 0);
    }
    const kindOf = function (t) { const m = mg[t]; return (m < 10 ? 0 : m < 20 ? 8 : 16) + (cov ? cov[t] & 7 : 0); };
    const tf = function (t) { return land[t] ? TF[kindOf(t)] : 0; };
    const tl = function (t) { return TL[kindOf(t)]; };
    const cnt = new Uint16Array(8), uni = new Float64Array(cW * cH);   // uni: the one time factor of a cell all of one ground, else 0
    // land, defence and cover per cell
    for (let cy = 0; cy < cH; cy++) for (let cx = 0; cx < cW; cx++) {
      const c = cy * cW + cx;
      let nl = 0, def = 0, f0 = -1;
      cnt.fill(0);
      for (let y = cy * C; y < Math.min(H, cy * C + C); y++) for (let x = cx * C; x < Math.min(W, cx * C + C); x++) {
        const t = y * W + x;
        if (!land[t]) continue;
        nl++;
        const d = tl(t); if (d > def) def = d;
        // one time factor for all its tiles and no river: the way through is straight (uni)
        const f = ft && (ft[t] & 3) ? 0 : tf(t);
        f0 = f0 < 0 ? f : f0 === f ? f0 : 0;
        if (cov) cnt[cov[t]]++;
      }
      cLand[c] = nl;
      cDef[c] = nl ? Math.min(255, Math.round(Math.min(def, L) * 64)) : 0;
      uni[c] = nl === C * C && f0 > 0 ? f0 : 0;
      let best = 0;
      for (let k = 1; k < 8; k++) if (cnt[k] > cnt[best]) best = k;
      cCover[c] = nl ? (cov ? best : 1) : 0;
    }
    // the speed per direction: over the 2C x C tiles of the cell and its neighbour (rotated so the
    // way always runs along u = 0 .. 2C-1, across v = 0 .. C-1), a sweep along u with moves across
    // inside each step (a way that turns back is not looked for: at 2C tiles it hardly ever pays).
    const K = 2 * C, cost = new Float64Array(K * C), riv = new Uint8Array(K * C), dist = new Float64Array(K * C), free = new Uint8Array(K * C);
    const INF = 1e9;
    const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
    for (let cy = 0; cy < cH; cy++) for (let cx = 0; cx < cW; cx++) {
      const c = cy * cW + cx;
      if (!cLand[c]) continue;
      for (let d = 0; d < 4; d++) {
        const nx = cx + DX[d], ny = cy + DY[d];
        if (nx < 0 || ny < 0 || nx >= cW || ny >= cH || !cLand[ny * cW + nx]) { cSpd[c * 4 + d] = 0; continue; }
        const nc = ny * cW + nx;
        if (uni[c] && uni[nc]) { cSpd[c * 4 + d] = Math.max(1, Math.min(255, Math.round(128 * K / (C * (uni[c] + uni[nc]))))); continue; }
        // tile (u, v) of the strip: u along the way, v across
        let anyRiv = 0;
        for (let u = 0; u < K; u++) for (let v = 0; v < C; v++) {
          let x, y;
          if (d === 1) { x = cx * C + u; y = cy * C + v; }
          else if (d === 3) { x = cx * C + C - 1 - u; y = cy * C + v; }
          else if (d === 2) { x = cx * C + v; y = cy * C + u; }
          else { x = cx * C + v; y = cy * C + C - 1 - u; }
          const i = u * C + v;
          if (x >= W || y >= H) { cost[i] = 0; riv[i] = 0; continue; }
          const t = y * W + x;
          cost[i] = tf(t); riv[i] = ft && (ft[t] & 3) ? 1 : 0; anyRiv |= riv[i];
        }
        // the river check looks only at the half of each cell next to the shared edge, so a river on
        // the far edge of the neighbour belongs to that edge, not to this one
        const h0 = C >> 1, h1 = C + (C >> 1);
        const sweep = function (noRiver) {
          for (let u = 0; u < K; u++) {
            for (let v = 0; v < C; v++) {
              const i = u * C + v, k = cost[i];
              free[i] = k > 0 && !(noRiver && riv[i] && u >= h0 && u < h1);
              dist[i] = !free[i] ? INF : u === 0 ? k : dist[i - C] < INF ? dist[i - C] + k : INF;
            }
            for (let v = 1; v < C; v++) { const i = u * C + v; if (free[i] && dist[i - 1] + cost[i] < dist[i]) dist[i] = dist[i - 1] + cost[i]; }
            for (let v = C - 2; v >= 0; v--) { const i = u * C + v; if (free[i] && dist[i + 1] + cost[i] < dist[i]) dist[i] = dist[i + 1] + cost[i]; }
          }
          let m = INF;
          for (let v = 0; v < C; v++) if (dist[(K - 1) * C + v] < m) m = dist[(K - 1) * C + v];
          return m;
        };
        const all = sweep(false);
        if (all >= INF) { cSpd[c * 4 + d] = 0; continue; }
        cSpd[c * 4 + d] = Math.max(1, Math.min(255, Math.round(128 * K / all)));
        if (anyRiv && sweep(true) >= INF) cRiv[c] |= 1 << d;
      }
    }
    map.cW = cW; map.cH = cH;
    map.cLand = cLand; map.cSpd = cSpd; map.cDef = cDef; map.cRiv = cRiv; map.cCover = cCover;
    return map;
  };
})(globalThis.G = globalThis.G || {});
