// Pixel version, «Rework»: the places seen from above, made of the parts of 06n_oben.js. Every kind grows
// over ten pictures (towns over the 14 of G.PixArt.cstage); what a level adds follows real sites: a grass
// strip becomes an air base with shelters and two runways, a jetty a naval base with a submarine pen, a
// single launcher a flak battery round its radar. Coordinates are picture pixels (4 per art pixel of the
// landscape) from the building's tile, x to the right, y down; a port is laid out with the sea at +y and
// turned to its coast. `meta` tells 06p_rework.js where the moving things go.
G.OBEN_FNS.push(function () {
  'use strict';
  const G = globalThis.G, O = G.Oben, K = O.K, tone = O.tone, mix = O.mix, rng = O.rng, hash = O.hash, noise = O.noise, OWNER = O.OWN + 128, TAU = Math.PI * 2;
  // the picture 0 to 9 of a level: often at first, then with the great steps
  const LV = O.LEVELS = [1, 2, 3, 5, 7, 10, 15, 22, 32, 50];
  O.stage = function (level) { let k = 0; while (k + 1 < LV.length && level >= LV[k + 1]) k++; return k; };
  // half sizes in picture pixels: [left and right, up, down] by the picture 0..9
  const SIZE = O.SIZE = {
    airfield: [[98, 62, 24], [106, 84, 24], [114, 92, 26], [124, 100, 26], [134, 104, 28], [142, 104, 30], [152, 106, 76], [160, 108, 78], [166, 108, 80], [172, 108, 82]],
    port: [[44, 34, 60], [58, 42, 72], [76, 54, 84], [92, 62, 92], [108, 72, 104], [122, 78, 112], [136, 84, 122], [148, 90, 130], [158, 94, 138], [168, 98, 146]],
    silo: [[40, 34, 34], [52, 42, 42], [66, 52, 50], [78, 60, 58], [92, 70, 66], [104, 78, 72], [116, 86, 80], [128, 94, 88], [138, 100, 96], [148, 108, 104]],
    sam0: [44, 50, 58, 66, 74, 82, 90, 98, 106, 114], sam1: [44, 50, 58, 66, 74, 82, 90, 98, 106, 114], gun: [40, 44, 48, 52, 56, 60, 64, 68, 72, 76], radar: [36, 42, 50, 58, 66, 74, 82, 90, 98, 106], defense: [40, 46, 54, 62, 70, 78, 86, 94, 102, 110],
    site: [[40, 34, 34], [40, 34, 34], [40, 34, 34], [40, 34, 34]],
    factory: [[54, 40, 42], [66, 48, 50], [80, 58, 58], [92, 66, 66], [104, 76, 74], [114, 84, 82], [124, 92, 90], [134, 100, 96], [144, 106, 102], [154, 112, 110]], cloak: [54, 54, 54, 54, 54, 54, 54, 54, 54, 54]
  };
  function sheet(kind, s, dir, wood) {   // wood: room for the clearing and its trees
    let q = SIZE[kind][s]; if (typeof q === 'number') q = [q, q, q];
    const MARG = wood ? 30 : 14; const m = dir ? [Math.max(q[0], q[1], q[2]), Math.max(q[0], q[1], q[2])] : [q[0], Math.max(q[1], q[2])];
    const P = new O.P(2 * (m[0] + MARG), 2 * (m[1] + MARG)); P.W2 = q[0]; P.U = q[1]; P.D = q[2]; return P;
  }
  // a picture: { p, meta }
  O.rim = function (s, o) { return city(s, { type: o.type, seed: o.seed, R: o.R, land: o.land, rim: o.fein ? 'fein' : true }); };
  // Every place its own (25.12.2026, Lenno: «that it is really worked into land and forest, not copy and paste»):
  // o.seed: turned over, a battery or a fort turned as the land lies, small things beside it; o.mid 0..2: a step
  // between two pictures, more of them stands there; o.land (G.PixMap.townSite): its ground frays into the land's
  // own colour, the forest round it goes on up to its fences, nothing of that on water.
  const TURN = { gun: 0.6, sam0: 1, defense: 1, cloak: 1, radar: 0.35 };
  O.build = function (kind, s, o, still) { const q = build(kind, s, o || {}, still || !!(o && o.ruin)); if (o && o.ruin) wreck(q.p, o.ruin, o.seed | 0); return q; };
  // after a bomb, k 1 to 3: roofs fallen in, walls that still stand, rubble and soot, craters in the paved ground
  const RUBBLE = [0x8d877d, 0x746e66, 0xa39c90, 0x5c5650, 0x7d6a58, 0x4a4542];
  function wreck(P, k, seed) {
    const w = P.w, lim = [0.6, 0.5, 0.4][k - 1];
    for (let i = 0; i < P.C.length; i++) {
      if (P.C[i] < 0 || (P.A[i] < 255 && P.Z[i] <= 0)) continue; const x = i % w - P.cx, y = Math.floor(i / w) - P.cy, n = 0.75 * noise(x * 0.05 + 50, y * 0.05 + 50, seed + 17) + 0.25 * noise(x * 0.23 + 90, y * 0.23 + 90, seed + 18), z = P.Z[i];
      if (n > lim) {
        const q = hash(x >> 1, y >> 1, seed + 31), wall = z > 3 && n < lim + 0.02;
        P.C[i] = wall ? 0x57504a : z > 1.2 ? RUBBLE[Math.floor(q * 6)] : q < 0.3 ? 0x5a544d : 0x3f3a37; P.Z[i] = wall ? z * 0.6 : z > 1.2 ? 0.3 + q * Math.min(3.4, z * 0.4) : z * 0.5;
      } else if (n > lim - 0.09 && P.C[i] < O.OWN) P.C[i] = mix(P.C[i], 0x2a2624, 0.5);
    }
  }
  const build = function (kind, s, o, still) {
    if (kind === 'city') { const q = city(s, o); if (still) O.still(q.p, q.meta); return q; }
    const P = sheet(kind, s, kind === 'port', !!(o.land && o.land.wood)), land = o.land, sd = o.seed | 0, r = rng(sd * 31 + 7), dir = o.dir || 0, own = o.seed !== undefined;
    P.stage = s; P.land = o.type | 0; P.lc = land && land.col >= 0 ? land.col : -1; P.wild = !!land;
    const meta = { kind: kind, s: s, dir: dir, mx: 1, my: 1, rot: 0 };
    if (own && r() < 0.5) { if (kind === 'port' && dir % 2) meta.my = P.my = -1; else meta.mx = P.mx = -1; }
    const t = r(), q4 = Math.floor(r() * 4) * Math.PI / 2; if (own && TURN[kind]) { let a = lieOf(land, 160, r, o.type | 0).a; if (meta.mx < 0) a = -a; if (TURN[kind] < 1) { a = a % (Math.PI / 2); if (a > Math.PI / 4) a -= Math.PI / 2; if (a < -Math.PI / 4) a += Math.PI / 2; meta.rot = Math.max(-TURN[kind], Math.min(TURN[kind], a)); } else meta.rot = a + q4 + (t - 0.5) * 0.3; }
    P.at(0, 0, dir * Math.PI / 2 + meta.rot, () => PL[kind](P, s, meta, o)); if (still) O.still(P, meta);
    if (meta.gates) { const c = Math.cos(dir * Math.PI / 2 + meta.rot), n = Math.sin(dir * Math.PI / 2 + meta.rot); P.gates = meta.gates.map((q) => [meta.mx * (c * q[0] - n * q[1]), meta.my * (n * q[0] + c * q[1])]); }
    if (meta.berths) { const c = Math.cos(dir * Math.PI / 2 + meta.rot), n = Math.sin(dir * Math.PI / 2 + meta.rot); P.berths = meta.berths.map((q) => { const b = q[1] + q[2] / 2; return [meta.mx * (c * q[0] - n * b), meta.my * (n * q[0] + c * b), q[2] / 2]; }); }
    P.flip(); if (land) settle(P, land, P.land, sd, kind === 'site' ? 0 : kind === 'cloak' ? 1 : 2 + s * 0.6 + (o.mid | 0) * 2, kind);
    meta.flag = roofOf(P, own ? kind : ''); return { p: P, meta: meta };
  };
  // where the flag of its owner flies (src/06p_rework.js, `banner`): the roof nearest the middle that holds a pole
  function roofOf(P, kind) {
    if (!kind || kind === 'cloak' || kind === 'site') return null; const w = P.w; let best = 1e9, at = null;
    for (let y = 14; y < P.h - 14; y += 3) for (let x = 14; x < w - 22; x += 3) {
      const z = P.Z[y * w + x]; if (z < 3 || z > 16) continue; const d = Math.hypot(x - P.cx, y - P.cy); if (d >= best) continue;
      let ok = true; for (let v = -3; v <= 3 && ok; v += 3) for (let u = -3; u <= 3; u += 3) if (Math.abs(P.Z[(y + v) * w + x + u] - z) > 2.4) { ok = false; break; } if (ok) { best = d; at = [x - P.cx, y - P.cy]; }
    }
    return at;
  }
  // The land a town stands in goes on inside it (Lenno, 25.12.2026: «that they really sit in the terrain, in the forest,
  // on a mountain, by the sea»). H: the heights: dry stone walls along the slope hold up terraces, with vines on the warm
  // side; wood: stacks of logs, a saw bench, a raised hide at the edge of the clearing; wet: jetties with boats, a strip
  // of beach with parasols, nets drying, a small light at the end of the longest one
  function terraces(P, H, D, seed, T, R, wet, stop) {
    const w = P.w, n = 2 * H.n + 1, at = (x, y) => { const u = Math.max(0, Math.min(n - 1.01, x / O.SP / H.d + H.n)), v = Math.max(0, Math.min(n - 1.01, y / O.SP / H.d + H.n)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * n + i; return (H.h[k] * (1 - a) + H.h[k + 1] * a) * (1 - b) + (H.h[k + n] * (1 - a) + H.h[k + n + 1] * a) * b; };
    let lo = 1e9, hi = -1e9; for (let y = -R; y <= R; y += 8) for (let x = -R; x <= R; x += 8) if (x * x + y * y < R * R) { const q = at(x, y); lo = Math.min(lo, q); hi = Math.max(hi, q); }
    if (hi - lo < stop) return 0; const st = Math.max((hi - lo) / 9, stop / 4), wall = P.tint(T === 1 ? 0xc79a63 : T === 2 ? 0x9aa6b8 : 0xb3a998, 0.25), dark = tone(wall, -0.26); let c = 0;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const i = (P.cy + y) * w + P.cx + x, d = D[i]; if (d < 1.5 || d > 20 || x * x + y * y > (R - 3) * (R - 3) || P.occ[i] || P.Z[i] > 0 || wet(x, y) || noise(x * 0.05 + 80, y * 0.05 + 80, seed + 21) < 0.36) continue;
      const h0 = at(x, y), q = h0 / st, k = Math.floor(q); let edge = 0; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (Math.floor(at(x + a, y + b) / st) < k) edge = 1; else if (!edge && Math.floor(at(x + a, y + b) / st) > k) edge = 2;
      if (edge === 1) { P.C[i] = hash(x, y, 31) < 0.3 ? tone(wall, 0.2) : wall; P.A[i] = 255; P.Z[i] = 1.6; c++; } else if (edge === 2) { P.C[i] = dark; P.A[i] = 255; c++; }
      else if (T !== 2 && noise(x * 0.03 + 20, y * 0.03 + 20, seed + 22) > 0.56) { const f = (q - k) * 5; if (f - Math.floor(f) < 0.36 && hash(x, y, 33) < 0.86) { P.C[i] = [0x6f8f3c, 0x9a8f4a][T]; P.A[i] = 235; P.Z[i] = 1; } }
    }
    return c;
  }
  function woodside(P, land, D, seed, R, wet) {
    const wood = woodIn(land), r = rng(seed * 19 + 3), w = P.w;
    for (let i = 0, n = 0; i < 220 && n < 3 + R / 40; i++) {
      const x = Math.round((r() - 0.5) * 2 * R), y = Math.round((r() - 0.5) * 2 * R), d = D[(P.cy + y) * w + P.cx + x]; if (Math.hypot(x, y) > R - 8 || d < 7 || d > 17 || !wood(x, y) || wet(x, y)) continue; const a = r() * 3.1; if (!P.free(x, y, 15, 9, a, 0.5)) continue; P.take(x, y, 15, 9, a);
      const k = n++ % 3; P.at(x, y, a, () => {
        if (k < 2) for (let j = 0; j < 4; j++) { P.rect(-5, -4 + j * 2, 10, 1.7, j % 2 ? 0x9a6b3f : 0x83572f, 1.8 + (j === 1 || j === 2 ? 1.2 : 0)); P.rect(4.4, -4 + j * 2, 1, 1.7, 0xe0bd84, 2.2 + (j === 1 || j === 2 ? 1.2 : 0)); }
        else { P.rect(-2.6, -2.6, 5.2, 5.2, 0x7a5330, 9); P.hip(0, 0, 4.6, 4.6, 10, 0x5b6b3a); P.rect(2.6, -0.6, 5, 1.2, 0x9a6b3f, 4); }
      });
    }
  }
  function waterfront(P, land, seed, R, T, s, wet) {
    const r = rng(seed * 23 + 9), w = P.w, ends = []; let n = 0; const most = s < 2 ? 2 : s < 5 ? 3 : 4;
    const built = (x, y) => { for (let a = 0; a < 6.2; a += 0.5) for (const d of [8, 16, 24, 32]) { const i = Math.round(P.cy + y + Math.sin(a) * d) * w + Math.round(P.cx + x + Math.cos(a) * d); if (P.Z[i] > 1.5) return true; } return false; };
    for (let i = 0; i < 900 && n < most; i++) {
      const a = r() * TAU, d = r() * (R - 20); let x = Math.round(Math.cos(a) * d), y = Math.round(Math.sin(a) * d); if (wet(x, y)) continue;
      const b = Math.floor(r() * 4) * Math.PI / 2, ux = Math.round(Math.cos(b)), uy = Math.round(Math.sin(b)); for (let k = 0; k < 15 && !wet(x + ux * 4, y + uy * 4); k++) { x += ux * 3; y += uy * 3; }   // on to the shore
      if (!wet(x + ux * 4, y + uy * 4) || ends.some((q) => Math.hypot(q[0] - x, q[1] - y) < 26) || !built(x, y)) continue;
      let l = 0; while (l < 60 && wet(x + ux * (l + 4), y + uy * (l + 4)) && wet(x + ux * (l + 4) - uy * 9, y + uy * (l + 4) + ux * 9) && wet(x + ux * (l + 4) + uy * 9, y + uy * (l + 4) - ux * 9)) l += 2; if (l < 34) continue;
      const len = Math.min(l - 14, 15 + Math.floor(r() * 3) * 5, R - 4 - Math.hypot(x, y)); if (len < 12) continue; ends.push([x, y]); const first = n++ === 0;
      P.at(x, y, b, () => {
        P.rect(-3, -1.6, len + 3, 3.2, (u) => Math.floor(u) % 3 ? 0xc9a572 : 0xa9835a, 1.6, { occ: 1 }); for (let u = 3; u < len; u += 5) for (const sd of [-1, 1]) P.rect(u, sd * 2 - 0.5, 1, 1, 0x6b4a30, 2.4, { occ: 1 });
        if (s >= 3 && len > 16) P.rect(len - 2.6, -7, 2.6, 14, 0xc9a572, 1.6, { occ: 1 });
        for (let u = 7; u < len - 3; u += 7) for (const sd of [-1, 1]) if (r() < 0.75) P.boat(u, sd * 5.4, sd * Math.PI / 2, 7 + r() * 2, [0xc94b36, 0x3e6fc4, K.white, 0xd99a35, OWNER][Math.floor(r() * 5)], r() < 0.3);
        if (first && s >= 1) { P.disc(len - 1, 0, 1.8, K.white, 8); P.disc(len - 1, 0, 1, 0xd8412f, 9); }
      });
    }
    // the beach: sand where no quay is, parasols on it
    const sea = (x, y) => { let k = 0; for (let j = -24; j <= 24; j += 8) for (let i = -24; i <= 24; i += 8) if (wet(x + i, y + j)) k++; return k > 13; };   // (no beach on a river: of 49 places round it)
    if (T === 2 || G.STEAM) return; const sand = P.tint(K.sand, 0.12), dk = P.tint(K.sandD, 0.12); let m = 0;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const i = (P.cy + y) * w + P.cx + x; if (x * x + y * y > (R - 4) * (R - 4) || wet(x, y) || P.occ[i] || P.Z[i] > 0) continue; const e = 5 * noise(x * 0.06 + 50, y * 0.06 + 50, seed + 41) + 1.5; let near = false; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (wet(x + Math.round(a * e), y + Math.round(b * e))) near = true; if (!near || !(wet(x + 26, y) || wet(x - 26, y) || wet(x, y + 26) || wet(x, y - 26)) || !sea(x, y)) continue;
      P.C[i] = hash(x, y, 44) < 0.12 ? dk : sand; P.A[i] = 255; if (m < 12 && hash(x, y, 45) < 0.008 && !wet(x + 3, y) && !wet(x, y + 3)) { m++; P.disc(x, y, 2.1, (dx, dy) => (Math.atan2(dy, dx) * 1.9 + 9 | 0) % 2 ? K.white : [0xd8412f, 0x3e8fc4, 0xe8b83a][m % 3], 3); }
    }
  }
  const wetIn = (land) => { const w = land && land.wet; if (!w) return () => false; const q = w.R, n = 2 * q + 1; return (x, y) => { const u = Math.floor(x / O.SP), v = Math.floor(y / O.SP); return u < -q || v < -q || u > q || v > q || !!w.m[(v + q) * n + u + q]; }; };
  const woodIn = (land) => { const f = land && land.wood; if (!f) return () => 0; const q = f.R, n = 2 * q + 1; return (x, y) => { const u = Math.floor(x / O.SP), v = Math.floor(y / O.SP); return u < -q || v < -q || u > q || v > q ? 0 : f.m[(v + q) * n + u + q]; }; };
  // the colours of the trees: the forest's there, else a little of the land's
  function treesOf(P, land) { if (!land) return; if (land.wood) { const c = land.wood.col; P.trs = [tone(c, -0.34), tone(c, -0.06), tone(c, 0.1), tone(c, 0.26)]; } else if (land.col >= 0) P.trs = [K.tr0, K.tr1, K.tr2, K.tr3].map((c) => mix(c, land.col, 0.3)); }
  // Single trees in the open land; along the clearing of a place in the forest (D: how far from what is built, CLR(x, y):
  // how far the clearing goes) larger ones in the forest's colour, over its cut edge. inside(x, y): may one stand there
  const CLR = (x, y, seed) => 7 + 13 * noise(x * 0.05 + 30, y * 0.05 + 30, seed + 6);
  function grow(P, land, T, seed, inside, thin, D) {
    if (G.STEAM) return;
    const wood = woodIn(land), wet = wetIn(land), st = 6; treesOf(P, land);
    for (let j = -Math.ceil(P.cy / st); j <= P.cy / st; j++) for (let i = -Math.ceil(P.cx / st); i <= P.cx / st; i++) {
      const h = hash(i, j, seed + 3), x = (i + (hash(i, j, seed + 1) - 0.5) * 0.9 + (j & 1) * 0.5) * st, y = (j + (hash(i, j, seed + 2) - 0.5) * 0.9) * st; if (!inside(x, y) || wet(x, y)) continue;
      const d = D[Math.round(P.cy + y) * P.w + Math.round(P.cx + x)], w = wood(x, y), e = w ? d - CLR(x, y, seed) : 0;
      if (w ? e > 5 || h > (e > -5 ? 0.85 : 0.12) : h > (T === 1 ? 0.03 : 0.05) * (noise(x * 0.03 + 9, y * 0.03 + 9, seed) > 0.5 ? 1.7 : 0.4) * thin) continue;
      const q = w && e > -5 ? Math.min(3.6 + hash(i, j, seed + 4) * 3, Math.max(2.6, d - 1)) : 2.6 + hash(i, j, seed + 4) * 1.5; if (Math.abs(x) + q + 4 < P.cx && Math.abs(y) + q + 4 < P.cy && P.free(x, y, q, q, 0, 0)) P.tree(x, y, q, T === 1 && w ? 0 : T);
    }
  }
  // how far every pixel is from what is built (not the soft ground)
  function farOf(P, wet) {
    const w = P.w, h = P.h, D = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) D[i] = P.C[i] >= 0 && (P.A[i] === 255 || P.Z[i] > 0) && !wet(i % w - P.cx, Math.floor(i / w) - P.cy) ? 0 : 99;
    for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; D[i] = Math.min(D[i], D[i - 1] + 1, D[i - w] + 1, D[i - w - 1] + 1.41, D[i - w + 1] + 1.41); }
    for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; D[i] = Math.min(D[i], D[i + 1] + 1, D[i + w] + 1, D[i + w + 1] + 1.41, D[i + w - 1] + 1.41); }
    return D;
  }
  // round the houses of a village: gardens, the land's own green a little fresher, soon gone
  function yards(P, D, seed, gr, wet) { const w = P.w; for (let i = 0; i < D.length; i++) { const d = D[i]; if (d <= 0 || d > 16 || P.C[i] >= 0) continue; const X = i % w - P.cx, Y = Math.floor(i / w) - P.cy, k = 1 - d / (5 + 11 * noise(X * 0.09 + 40, Y * 0.09 + 40, seed + 4)); if (k <= 0 || wet(X, Y)) continue; P.C[i] = gr[noise(X * 0.07 + 40, Y * 0.07 + 40, 12) > 0.6 ? 1 : 0]; P.A[i] = Math.round(180 * Math.min(1, k * 1.6)); } }
  // the clearing in the forest: the bare ground as far as CLR, in the open land's colour
  function clearing(P, land, D, seed, g0, g1, inside) {
    if (!land.wood || G.STEAM) return;   // (the Steam version: src/06z_steam_boden.js clears its own forest and grows its own trees)
    const wood = woodIn(land), wet = wetIn(land), w = P.w;
    for (let y = 1; y < P.h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (D[i] <= 0 || D[i] > 21) continue; const X = x - P.cx, Y = y - P.cy; if (!wood(X, Y) || wet(X, Y) || !inside(X, Y)) continue; const e = CLR(X, Y, seed) - D[i] + (hash(X >> 1, Y >> 1, 12) - 0.5) * 2; if (e <= 0) continue; if (P.C[i] < 0) P.C[i] = noise(X * 0.08 + 20, Y * 0.08 + 20, 14) > 0.55 ? g0 : g1; P.A[i] = Math.max(P.A[i] === 255 ? 0 : P.A[i], e < 2 ? 190 : 250); }
  }
  const G0 = [[K.grass, K.grassD, K.grassL], [K.sand, K.sandD, K.sandL], [K.snow, K.snowD, K.snowL]];
  // small things that gather round a place, each as the kind has them
  const BITS = { airfield: ['shed', 'crates', 'truck', 'fuel'], port: ['crates', 'shed', 'truck', 'crates'], silo: ['shed', 'truck', 'mast', 'tent'], sam0: ['tent', 'truck', 'crates', 'mast'], sam1: ['shed', 'truck', 'mast', 'crates'], gun: ['crates', 'truck'], radar: ['mast', 'shed', 'truck', 'fuel'], defense: ['tent', 'crates', 'truck', 'tent'], factory: ['crates', 'fuel', 'truck', 'shed'], cloak: ['tent', 'truck'], site: ['crates'] };
  function bit(P, k, r, lc) {
    void lc; if (k === 'shed') P.gable(0, 0, 11, 8, 4, [K.steelD, K.roofB, K.steel, K.roofS][Math.floor(r() * 4)]); else if (k === 'tent') { P.gable(-5, 0, 8, 7, 3, K.olive); P.gable(5, 0, 8, 7, 3, K.oliveD); }
    else if (k === 'truck') P.truck(0, 0, 0, [K.olive, K.white, K.yel][Math.floor(r() * 3)], 12); else if (k === 'fuel') { P.tank(-4, 0, 3.6, 5, K.white); P.tank(4.5, 0, 3.6, 5, K.steelL); }
    else if (k === 'mast') { P.rect(-3, -3, 6, 6, K.conc, 1); P.rect(-0.8, -0.8, 1.6, 1.6, K.white, 13); P.rect(-3.4, -0.4, 6.8, 0.8, K.steelD, 11); }
    else for (let i = 0; i < 4; i++) P.rect(-6 + (i % 3) * 4.4, i < 3 ? -3 : 1.4, 3.8, 3.8, [K.wood, 0xb98a56, K.oliveD, OWNER][Math.floor(r() * 4)], 2.5);
  }
  // the free paving of a yard put to use, each yard in its own way: lawns with trees (most at its edges, so that it
  // is no plain rectangle), halls, stores, rows of trucks. x0..y1: where; n: how often it tries
  function lots(P, x0, y0, x1, y1, n, seed) {
    const r = rng(seed * 17 + 3), T = P.land || 0, g = P.tint(T === 2 ? K.snow : T === 1 ? K.sand : K.grass, 0.6);
    for (let i = 0; i < n; i++) {
      const k = i < n * 0.34 ? 0 : 1 + Math.floor(r() * 4), edge = k === 0 && r() < 0.75; let w = 16 + Math.floor(r() * 5) * 6, h = 14 + Math.floor(r() * 3) * 6; if (k > 1) { w = 20 + Math.floor(r() * 3) * 6; h = 13; } if (r() < 0.4 && k < 2) { const t = w; w = h; h = t; }
      let x = x0 + w / 2 + r() * (x1 - x0 - w), y = y0 + h / 2 + r() * (y1 - y0 - h); if (edge) { if (r() < 0.5) x = r() < 0.5 ? x0 + w / 2 : x1 - w / 2; else y = r() < 0.5 ? y0 + h / 2 : y1 - h / 2; } x = Math.round(x); y = Math.round(y);
      if (!P.paved(x, y, w - 1, h - 1) || (!edge && !P.paved(x, y, w + 5, h + 5))) continue;
      P.rect(x - w / 2, y - h / 2, w, h, k === 0 ? (u, v) => (P.pa = 254, noise(u * 0.1 + 50, v * 0.1 + 50, 5) > 0.6) ? tone(g, -0.07) : g : P.tint(K.conc2, 0.1), 0, { occ: 1 });
      if (k === 0) for (let j = 0, m = Math.round(w * h / 70); j < m; j++) P.tree(x + (r() - 0.5) * (w - 7), y + (r() - 0.5) * (h - 7), 2.5 + r() * 1.3, T);
      else if (k === 1) P.gable(x, y, w - 3, h - 3, 7, [K.steelD, K.steel, 0x8a7a66, K.roofR, OWNER][Math.floor(r() * 5)], 4);
      else if (k === 2) P.boxes(x - w / 2 + 1, y - 5, Math.floor((w - 2) / 8), 2, seed % 97 + i);
      else if (k === 3) for (let X = -w / 2 + 3; X < w / 2 - 2; X += 5) { if (r() < 0.8) P.truck(x + X, y, Math.PI / 2, r() < 0.5 ? K.white : [K.olive, K.yel, OWNER][Math.floor(r() * 3)], 10); }
      else for (let X = -w / 2 + 6; X < w / 2 - 4; X += 11) P.tank(x + X, y, 4.4, 6, r() < 0.7 ? K.white : K.steelL);
    }
  }
  // a fence round all that is built, 8 pixels out, down to the water; open where a road goes out
  function fence(P, D, wet) {
    const w = P.w; for (let y = 6; y < P.h - 10; y++) for (let x = 6; x < w - 10; x++) {
      const i = y * w + x, d = D[i]; if (d < 8 || d >= 9.05) continue; const X = x - P.cx, Y = y - P.cy; if (wet(X, Y) || (P.gates && P.gates.some((q) => Math.hypot(q[0] - X, q[1] - Y) < 14))) continue;
      const post = (x + y * 2) % 7 === 0; if (!post && (x + y) % 2) continue; P.C[i] = post ? 0xd6d9dd : 0x8f959c; P.A[i] = 255; P.Z[i] = post ? 2.6 : 1.4;
    }
  }
  // the coast beside a harbour: sand down to the water, dune grass, stones and boats drawn up
  function shore(P, D, seed, wet, T) {
    const w = P.w, h = P.h, s0 = P.tint(K.sand, 0.12), s1 = P.tint(K.sandD, 0.12), g = P.tint(K.grass, 0.5), r = rng(seed * 7 + 1), S = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) S[i] = wet(i % w - P.cx, Math.floor(i / w) - P.cy) ? 0 : 99;
    for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; S[i] = Math.min(S[i], S[i - 1] + 1, S[i - w] + 1, S[i - w - 1] + 1.41, S[i - w + 1] + 1.41); }
    for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; S[i] = Math.min(S[i], S[i + 1] + 1, S[i + w] + 1, S[i + w + 1] + 1.41, S[i + w - 1] + 1.41); }
    for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) {
      const i = y * w + x, d = D[i], e = S[i]; if (d <= 0 || e <= 0) continue; const X = x - P.cx, Y = y - P.cy, n = noise(X * 0.07 + 90, Y * 0.07 + 90, seed + 2), k = Math.min(1 - e / (12 + 20 * n), 1 - d / (22 + 22 * n), Math.min(x, y, w - x, h - y) / 14); if (k <= 0) continue;
      const q = hash(X, Y, 4); P.C[i] = e < 2.5 ? s1 : e > 12 * n + 7 && noise(X * 0.2 + 40, Y * 0.2 + 40, 6) > 0.62 ? g : q < 0.02 ? 0xa39c8e : q > 0.9 ? s1 : s0; P.A[i] = Math.max(P.A[i] === 255 ? 0 : P.A[i], Math.round(254 * Math.min(1, k * 3)));
    }
    for (let j = 0, n = 0; j < 160 && n < 5; j++) { const x = Math.round((r() - 0.5) * (w - 40)), y = Math.round((r() - 0.5) * (h - 40)), i = (P.cy + y) * w + P.cx + x; if (D[i] < 9 || D[i] > 24 || S[i] < 4 || S[i] > 13) continue; const a = r() * 6.3; if (!P.free(x, y, 11, 6, a, 1)) continue; P.take(x, y, 11, 6, a); if (T === 1 || r() < 0.6) P.boat(x, y, a, 10, [OWNER, K.white, K.roofB][Math.floor(r() * 3)]); else for (let q = 0; q < 4; q++) P.disc(x + (r() - 0.5) * 9, y + (r() - 0.5) * 6, 1.3 + r() * 1.4, 0x9a968c, 1.6); n++; }
  }
  // the water before a harbour: a red and a green buoy, a tug, fishing boats at anchor, a diving raft
  function roads(P, seed, wet, s) {
    const r = rng(seed * 29 + 5), w = P.w, h = P.h, most = 3 + Math.min(6, s); let n = 0;
    for (let i = 0; i < 400 && n < most; i++) {
      const x = Math.round((r() - 0.5) * (w - 40)), y = Math.round((r() - 0.5) * (h - 40)); let ok = P.free(x, y, 30, 22, 0, 0) && !(P.berths && P.berths.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] + 22)); for (const [a, b] of [[-14, -10], [14, -10], [-14, 10], [14, 10], [0, 0]]) if (!wet(x + a, y + b) || P.C[(P.cy + y + b) * w + P.cx + x + a] >= 0) ok = false; if (!ok) continue;
      const k = n++; if (k < 2) { P.disc(x, y, 2.2, k ? 0x2f9c5a : 0xd8412f, 4); P.disc(x, y, 0.9, K.white, 6); }
      else if (k === 2 && s > 2) P.at(x, y, r() * TAU, () => { P.poly([9, 0, 5, -4, -8, -4, -9, 0, -8, 4, 5, 4], 0x2c3344, 2); P.poly([7, 0, 4, -3, -7, -3, -7, 3, 4, 3], 0xb8452f, 2.4); P.rect(-1, -2.4, 5, 4.8, K.white, 6); P.disc(-3.4, 0, 1.4, OWNER, 8); });
      else P.boat(x, y, r() * TAU, 8 + r() * 6, [0x3e6fc4, 0xc94b36, 0x4f9a45, OWNER, 0xd99a35][Math.floor(r() * 5)], r() < 0.45);
    }
  }
  // A river under a yard (31.12.2026): it runs in a pipe there. The land without that stretch, and what has to be
  // closed over it: 1 ground, 2 the wall of the pipe's mouth, by the picture's pixels. Null when no river comes near.
  function culvert(P, land) {
    let q = land.wet; if (!q || (q.m.indexOf(2) < 0 && q.m.indexOf(1) < 0)) return null;
    // (31.12.2026: near, the landscape draws a river an art pixel wider on each side than this mask has it; and a corner of a
    // lake inside the yard is filled up as well)
    { const n = 2 * q.R + 1, m = q.m.slice(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.m[y * n + x] === 2) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < n && Y < n && !m[Y * n + X]) m[Y * n + X] = 2; } q = { R: q.R, m: m }; }
    const w = P.w, h = P.h, n = 2 * q.R + 1, art = (x, y) => { const u = Math.floor(x / O.SP) + q.R, v = Math.floor(y / O.SP) + q.R; return u < 0 || v < 0 || u >= n || v >= n ? -1 : v * n + u; };
    const D = farOf(P, (x, y) => { const k = art(x, y); return k < 0; }), x0 = new Int32Array(h).fill(w), x1 = new Int32Array(h).fill(-1), y0 = new Int32Array(w).fill(h), y1 = new Int32Array(w).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (D[y * w + x] < 9) { x0[y] = Math.min(x0[y], x); x1[y] = Math.max(x1[y], x); y0[x] = Math.min(y0[x], y); y1[x] = Math.max(y1[x], y); }
    const m = q.m.slice(), over = new Uint8Array(w * h); let any = false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = art(x - P.cx, y - P.cy); if (k < 0 || !q.m[k]) continue; const i = y * w + x, inn = x >= x0[y] && x <= x1[y] && y >= y0[x] && y <= y1[x];
      if (inn) { over[i] = 1; m[k] = 0; any = true; } else if (D[i] < 12) over[i] = 2;
    }
    return { land: Object.assign({}, land, { wet: { R: q.R, m: m } }), over: over, any: any };
  }
  function settle(P, land, T, seed, bits, kind) {
    const pipe = kind === 'port' ? null : culvert(P, land); if (pipe) land = pipe.land;
    const w = P.w, h = P.h, wet = wetIn(land), r = rng(seed * 13 + 5), W = 13; let D = farOf(P, wet);
    const L = BITS[kind] || BITS.site; let n = 0; for (let i = 0; i < 260 && n < bits; i++) {   // beside the paved ground, not out in the land
      const x = Math.round((r() - 0.5) * (w - 44)), y = Math.round((r() - 0.5) * (h - 44)), d = D[(P.cy + y) * w + P.cx + x]; if (d < 7 || d > 15 || wet(x, y) || wet(x + 7, y) || wet(x - 7, y)) continue;
      const a = Math.floor(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.5; if (!P.free(x, y, 17, 10, a, 1)) continue; P.take(x, y, 17, 10, a); P.at(x, y, a, () => bit(P, L[Math.floor(r() * L.length)], r)); n++;
    }
    if (n) D = farOf(P, wet);
    // worn ground round all of it, thinner outwards, in uneven tongues (the Steam version's own ground is worn there)
    const soil = T === 2 ? 0xd4dce8 : T === 1 ? 0xd2b27a : 0xa3966a, c0 = P.tint(soil, 0.55), c1 = P.tint(soil, 0.78);
    for (let y = 1; y < h - 1 && !G.STEAM; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, d = D[i]; if (P.C[i] >= 0 || d >= W || d <= 0) continue; const X = x - P.cx, Y = y - P.cy; if (wet(X, Y)) continue; const k = 1 - d / (W * (0.35 + 0.85 * noise(X * 0.09 + 70, Y * 0.09 + 70, seed + 9))); if (k <= 0) continue; P.C[i] = hash(X, Y, 8) < 0.06 ? c0 : k > 0.55 ? c0 : c1; P.A[i] = Math.round(215 * Math.min(1, k * 1.5)); }
const at = (x, y) => { const X = Math.round(P.cx + x), Y = Math.round(P.cy + y); return X > 4 && Y > 4 && X < w - 9 && Y < h - 9; };
    if (kind === 'port' && land.wet) { if (T !== 2 && !G.STEAM) shore(P, D, seed, wet, T); roads(P, seed, wet, P.stage); }
    if (FENCED[kind]) fence(P, D, wet);
    clearing(P, land, D, seed, P.tint(G0[T][0], 0.8), c0, at); grow(P, land, T, seed, (x, y) => at(x, y) && D[Math.round(P.cy + y) * w + Math.round(P.cx + x)] > 2.6, 1, D);
    if (pipe && pipe.any) {   // the ground over the pipe, under what stands there; its mouths
      const part = (a, b, k, s) => Math.round((a >> s & 255) * k + (b >> s & 255) * (1 - k)) << s;
      for (let i = 0; i < pipe.over.length; i++) { const o = pipe.over[i]; if (!o || P.A[i] === 255 && P.C[i] >= 0) continue; if (o === 2) { P.C[i] = 0xb7b1a5; P.A[i] = 255; P.Z[i] = 1.6; continue; } const X = i % w, Y = (i - X) / w, g0 = noise(X * 0.09, Y * 0.09, seed + 21) > 0.42 ? c0 : c1, k = P.C[i] >= 0 ? P.A[i] / 255 : 0, c = P.C[i] >= 0 ? P.C[i] : g0; P.C[i] = part(c, g0, k, 16) | part(c, g0, k, 8) | part(c, g0, k, 0); P.A[i] = 255; }
    }
  }
  const PL = O.PLACES = {};
  // A yard of concrete that has lain there for years (26.12.2026, Lenno: «the edges are too hard, it must look
  // grown in»): its corners broken off, the rim bitten into by grass, cracks with weeds. keep: the lower edge stays (a quay)
  function apron(P, x0, y0, x1, y1, g, seed, keep) {
    const c = K.conc, l = K.conc2, w = P.tint(P.land === 2 ? K.snowD : P.land === 1 ? K.sandD : K.grassD, 0.6);
    P.rect(x0, y0, x1 - x0, y1 - y0, (u, v) => {
      const a = Math.min(u - x0, x1 - u), t = v - y0, b = keep ? 99 : y1 - v, e0 = Math.min(t, b), r = 13; let d = Math.min(a, e0); if (a < r && e0 < r) d = r - Math.hypot(r - a, r - e0);
      const n = noise(u * 0.11 + 31, v * 0.11 + 31, seed); if (d < 6.5 * n - 1.2) return -1; if (d < 6.5 * n + 0.6) return hash(u, v, 3) < 0.4 ? w : 0xa9a59a;
      const A = Math.floor(u - x0), B = Math.floor(v - y0), k = hash(Math.floor(A / g), Math.floor(B / g), seed), m = A % g === g - 1 || B % g === g - 1;
      if (m) return d < 22 && hash(u >> 1, v >> 1, 9) < 0.2 ? w : l; const q = hash(A, B, 7), base = k < 0.16 ? tone(c, -0.05) : k > 0.86 ? tone(c, 0.05) : c; return q < 0.012 ? tone(base, -0.07) : q > 0.988 ? tone(base, 0.12) : base;
    }, 0, { occ: 3 });
  }
  const FENCED = { port: 1, factory: 1, airfield: 1, radar: 1 };
  // the things that move, painted in standing still: for the small sizes, where nothing moves
  O.still = function (P, M) {
    const S = (kind, x, y, a) => { const m = O.SMALL[kind]; P.at(x, y, a || 0, () => m[1](P)); };
    P.at(0, 0, (M.dir || 0) * Math.PI / 2 + (M.rot || 0), () => {
      if (M.launch) for (const q of M.launch) S('launch' + M.tubes, q[0], q[1], q[2]);
      if (M.radar) S('flatr', M.radar[0], M.radar[1], -1.2);
      if (M.flat) S('flatr', M.flat[0], M.flat[1], -1.57);
      if (M.big) S('dish', M.big[0], M.big[1], -0.8);
      if (M.dish) S('dishS', M.dish[0], M.dish[1], -0.6);
      for (const q of M.dishes || []) S('dishS', q[0], q[1], -0.6);
      for (const q of M.guns || []) S(M.kind === 'defense' ? 'how' : 'ciws', q[0], q[1], Math.atan2(q[1], q[0] || 0.01) * 0.5 - 0.8);
      for (const q of M.tanks || []) S('tank', q[0], q[1], q[2]);
      if (M.tel) P.tel(M.tel[0], M.tel[1], 0, 25);
      if (M.wheel) P.carousel(M.wheel[0], M.wheel[1], M.wheel[2], 0);
      if (M.crane) O.SMALL.jib[1].call(null, { rect: (x, y, w, h, c, z) => P.rect(M.crane[0] + x, M.crane[1] + y, w, h, c, z) });
    });
  };

  // ---------------------------------------------------------------- air base
  PL.airfield = function (P, s, M, o) {
    const hw = P.W2 - 4, rw = s === 0 ? 16 : s < 5 ? 20 : 24, two = s >= 6;
    const strip = (y, w, dirt) => {
      if (dirt) { P.rect(-hw, y - w / 2, 2 * hw, w, (u, v) => { const q = noise(u * 0.12, v * 0.25, 3); return Math.abs(v - y) > w / 2 - 1.5 && q < 0.5 ? -1 : q > 0.62 ? 0xc3a779 : q < 0.3 ? 0xa98d60 : 0xb69a6c; }, 0, { occ: 1 }); for (let x = -hw + 6; x < hw - 4; x += 16) for (const e of [y - w / 2, y + w / 2 - 1.5]) P.rect(x, e, 3, 1.5, K.white, 0.5); return; }
      P.rect(-hw, y - w / 2, 2 * hw, w, (u, v) => hash(u, v, 11) < 0.02 ? 0x565665 : Math.abs(v - y) < 4 && Math.abs(Math.abs(u) - hw + 38) < 12 && hash(u >> 2, v, 5) < 0.45 ? 0x3d3d4a : K.asph, 0, { occ: 1 });
      P.rect(-hw, y - w / 2, 2 * hw, 1, K.white, 0); P.rect(-hw, y + w / 2 - 1, 2 * hw, 1, K.white, 0);
      for (const sd of [-1, 1]) { const X = sd < 0 ? -hw + 4 : hw - 15; for (let i = 0; i < Math.floor((w - 5) / 3); i++) P.rect(X, y - w / 2 + 3 + i * 3, 11, 1.6, K.white, 0); P.rect(sd * (hw - 46) - 5, y - w * 0.3, 10, 2, K.white, 0); P.rect(sd * (hw - 46) - 5, y + w * 0.3 - 2, 10, 2, K.white, 0); }
      P.dash(-hw + 22, y, hw - 22, y, 1.3, K.white, 7, 6, 0);
    };
    const taxi = (x0, y0, x1, y1) => { P.line(x0, y0, x1, y1, 9, K.asph2, 0, { occ: 1 }); };
    const tline = (x0, y0, x1, y1) => P.line(x0, y0, x1, y1, 1, K.yel, 0);
    const ty = -26, cx = s < 2 ? [hw * 0.4] : s < 4 ? [-hw + 10, hw - 10] : s < 6 ? [-hw + 10, 0, hw - 10] : [-hw + 10, -hw * 0.45, hw * 0.12, hw * 0.55, hw - 10], y2 = 58;
    if (s >= 2) taxi(-hw, ty, hw, ty);
    for (const x of cx) { taxi(x, ty, x, 0); if (two) taxi(x, 0, x, y2); }
    strip(0, rw, s === 0); if (two) strip(y2, 20);
    if (s >= 2) tline(-hw, ty, hw, ty); for (const x of cx) { tline(x, ty, x, -rw / 2); if (two) tline(x, rw / 2, x, y2 - 10); }
    // the apron, the hangars behind it
    const ax0 = -hw * (s < 2 ? 0.46 : 0.72), ax1 = hw * (s < 2 ? 0.72 : 0.86), ay0 = s < 1 ? -44 : s < 4 ? -66 : -72, ay1 = s < 2 ? -20 : -31;
    if (s > 0) apron(P, ax0, ay0, ax1, ay1, 14, 9 + s, true); else P.rect(ax0, ay0 + 6, ax1 - ax0, 24, (u, v) => noise(u * 0.2, v * 0.2, 5) < 0.35 ? -1 : 0xb69a6c, 0, { occ: 1 });
    const nH = [1, 1, 2, 3, 3, 4, 4, 5, 5, 5][s], cols = [K.steel, OWNER, K.steel, K.olive, K.steel], hs = s < 1 ? [20, 14] : s < 4 ? [24, 20] : [28, 24];
    for (let i = 0; i < nH; i++) P.hangar(ax0 + hs[0] / 2 + 2 + i * (hs[0] + 6), ay0 - hs[1] / 2 - 3, hs[0], hs[1], 9, s < 1 ? OWNER : cols[(i + (s < 2 ? 1 : 0)) % 5]);
    const hx = ax0 + 4 + nH * (hs[0] + 6);
    if (s === 0) { P.house(hx + 12, ay0 - 4, 11, 8, 0, K.roofR); P.sock(hx + 26, ay0 + 4); }
    // the tower, the terminal with its skylights
    if (s >= 1) { const x = s < 3 ? hx + 12 : ax1 - 8, y = ay0 - 16; if (s >= 3) { const w = Math.max(26, Math.min(48, x - 14 - hx)); P.flat(x - 14 - w / 2, y, w, 17, 6, K.conc, { rim: K.white }); for (let i = 0; i < Math.floor((w - 6) / 8); i++) P.rect(x - 14 - w + 4 + i * 8, y - 5, 5, 10, i % 4 === 3 ? K.glassD : K.glass, 6); } P.disc(x, y, 6.5, K.white, 22); P.ring(x, y, 4.4, 5.8, K.navy, 22); P.disc(x, y, 2.6, K.red, 25); M.tower = [x, y]; }
    // planes on the apron
    const nJ = [2, 3, 4, 5, 6, 7, 8, 10, 12, 12][s], nB = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3][s], CW = 32, bx = ax0 + 22 + CW, jx = ax0 + 12 + CW + nB * 38 + (nB ? 6 : 0), two2 = s >= 4;
    // (27.12.2026, Lenno: «only the planes one has»: here are only the stands, painted on the concrete; the planes that
    // stand there now are drawn over it by 06p_rework.js) M.stand: [x, y, 1 for a big plane]
    M.stand = []; const bay = (x, y, w, h) => { if (s < 1) return; P.rect(x - w / 2, y - h / 2, 1, h, K.yel, 0); P.rect(x + w / 2 - 1, y - h / 2, 1, h, K.yel, 0); P.rect(x - 0.5, y + h * 0.1, 1, h * 0.4, K.yel, 0); };
    M.freight = [ax0 + 17, (ay0 + ay1) / 2 + (s < 1 ? 2 : 0)]; bay(M.freight[0], M.freight[1], 32, 28);   // the freighter of the field (27.12.2026)
    for (let i = 0; i < nB; i++) { M.stand.push([bx + i * 38, ay0 + 21, 1]); bay(bx + i * 38, ay0 + 21, 36, 34); }
    const per = two2 ? Math.ceil(nJ / 2) : nJ, room = (s >= 7 ? ax1 - 44 : ax1 - 8) - jx, st = Math.min(19, room / per);
    for (let i = 0; i < nJ; i++) { const x = jx + (i % per) * st + 3, y = ay0 + (two2 ? 11 + Math.floor(i / per) * 19 : (ay1 - ay0) / 2 + 2); M.stand.push([x, y, 0]); bay(x, y, st - 1.4, 17); }
    // fuel, radar dome, helipads, shelters of earth
    const lx = -hw + 12;
    if (s >= 2) for (let i = 0; i < Math.min(3, s - 1); i++) P.tank(lx - 2, ay0 - 16 + i * 14, 5.4, 6, i ? K.white : OWNER);
    if (s >= 4) { P.flat(lx + 14, ay0 - 14, 15, 15, 5, K.conc); P.dome(lx + 14, ay0 - 14, 6, 6, 0xf2f3f2); }
    if (s >= 5) for (let i = 0; i < Math.min(3, s - 4); i++) P.at(hw - 9, ay0 - 14 + i * 21, Math.PI / 2, () => { P.hangar(0, 0, 15, 17, 6, 0x6ba04a, false); P.rect(-6, 8.5, 12, 3, K.conc2, 0); });
    if (s >= 8) for (const x of [-hw * 0.72, -hw * 0.17, hw * 0.33]) { P.rect(x - 15, 26, 30, 17, K.conc, 0, { occ: 1 }); P.hangar(x, 33, 22, 14, 7, 0x4b5164); }
    if (s >= 1) for (const [x, y] of [[jx + 20, ay1 - 4], [ax0 + 30, ay1 - 4]].slice(0, s >= 4 ? 2 : 1)) P.truck(x, y, 0, K.yel, 9);
    // the other side of the runway: every field its own (Lenno, 25.12.2026: «more RNG, more beautiful»): a loop with earth
    // shelters, a row of helicopters, a fire station, an old plane on show, a store of bombs, a windsock
    if (o && o.seed !== undefined && s >= 1) {
      const R = rng((o.seed | 0) * 41 + 13), L = ['loop', 'heli', 'fire', 'show', 'bombs', 'beacon'], y0 = two ? y2 / 2 + 1 : rw / 2 + 24, used = []; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), q = L[i]; L[i] = L[j]; L[j] = q; }
      const W = { loop: 74, heli: 62, fire: 34, show: 26, bombs: 44, beacon: 18 }, stop = Math.min(5, 1 + Math.ceil(s / 2)); let n = 0;
      if (!two) P.dash(-hw + 30, rw / 2 + 5, hw - 30, rw / 2 + 5, 1, K.yel, 1, 13, 0.4);
      for (const k of L) {
        const w = W[k]; if (n >= stop || (two && k === 'loop')) continue;
        for (let i = 0; i < 24; i++) {
          const x = Math.round((R() - 0.5) * 2 * (hw - w / 2 - 6)); if (used.some((q) => Math.abs(q[0] - x) < (q[1] + w) / 2 + 5) || (two && cx.some((c) => Math.abs(c - x) < w / 2 + 6)) || (s >= 8 && [-hw * 0.72, -hw * 0.17, hw * 0.33].some((c) => Math.abs(c - x) < w / 2 + 18))) continue;
          used.push([x, w]); n++;
          if (k === 'loop') { taxi(x - 32, rw / 2, x - 26, y0 + 8); taxi(x - 26, y0 + 8, x + 26, y0 + 8); taxi(x + 26, y0 + 8, x + 32, rw / 2); tline(x - 26, y0 + 8, x + 26, y0 + 8); for (const u of [-20, 0, 20]) { P.rect(x + u - 6, y0 + 10, 12, 7, K.conc2, 0, { occ: 1 }); P.hangar(x + u, y0 + 20, 16, 13, 6, 0x6ba04a, false); } }
          else if (k === 'heli') { P.rect(x - 30, y0 - 9, 60, 18, K.conc, 0, { occ: 1 }); for (const u of [-20, 0, 20]) { P.pad(x + u, y0, 8); if (R() < 0.7) P.heli(x + u, y0, R() * 6.2, 14, R() < 0.5 ? K.olive : K.steelL); } }
          else if (k === 'fire') { P.rect(x - 16, y0 - 9, 32, 18, K.conc, 0, { occ: 1 }); P.flat(x, y0 + 4, 28, 9, 6, 0xb8452f, { rim: K.white }); P.rect(x + 9, y0 + 1, 4, 4, K.white, 13); for (const u of [-9, 0, 9]) P.truck(x + u, y0 - 5, -Math.PI / 2, K.red, 9); }
          else if (k === 'show') { P.disc(x, y0, 11, K.conc2, 0, { occ: 1 }); P.disc(x, y0, 9, P.tint(K.grassL, 0.3), 0); P.jet(x, y0, -0.8, 15, OWNER, 3); for (const u of [-1, 1]) P.tree(x + u * 11, y0 + 8, 2.6, P.land); }
          else if (k === 'bombs') for (const u of [-13, 0, 13]) { P.disc(x + u, y0, 6.6, P.tint(K.grassD, 0.5), 3, { occ: 1 }); P.rect(x + u - 3, y0 - 1.6, 6, 3.4, 0x5a6473, 4); }
          else { P.disc(x, y0, 6, K.conc, 0, { occ: 1 }); P.rect(x - 1.4, y0 - 1.4, 2.8, 2.8, K.red, 12); P.sock(x + 6, y0 - 6); }
          break;
        }
      }
    }
    // the road and cars behind the terminal, trees round the rim
    if (s >= 3) { P.road([ax1 - 40, ay0 - 28, ax1 + 8, ay0 - 28], 6, { dash: false }); for (let i = 0; i < 7; i++) P.at(ax1 - 36 + i * 5.4, ay0 - 28, Math.PI / 2, () => P.rect(-2.2, -1.4, 4.4, 2.8, [K.white, 0x3e6fc4, K.red, K.navy, K.yel, K.white, 0x3e6fc4][i], 1.6)); }
    P.trees(26 + s * 5, -P.W2, -P.U, P.W2, ay0 - 6, 31 + s, 0, 4); P.trees(10 + s * 3, -P.W2, rw / 2 + 4, P.W2, P.D + 4, 57 + s, 0, 3.6);
    M.run = { y: 0, x0: -hw, x1: hw, w: rw }; M.run2 = two ? y2 : 0; M.hw = hw; M.apron = [ax0, ay0, ax1, ay1];
  };

  // ---------------------------------------------------------------- port and naval base (the sea at +y)
  PL.port = function (P, s, M, o) {
    const hw = P.W2 - 4, far = Math.min(P.D - 4, o.reach || 999), q = 10, top = -P.U + 6;   // q: the edge of the quay
    const shoal = (x0, y0, x1, y1) => { P.rect(x0 - 5, y0, x1 - x0 + 10, y1 - y0 + 5, (u, v) => { const d = Math.max(x0 - u, u - x1, v - y1); return o.wet || d > 0 || G.STEAM ? -1 : 0x5fa8b8; }, 0, { under: true }); };
    // the coast is seldom straight at the quay: the harbour's basin is dredged where land or beach lies before it
    // (o.wet: the water round it in art pixels, world's way up), with walls where it cuts into the land
    if (o.wet) {
      const w = o.wet, n = 2 * w.R + 1, c = [1, 0, -1, 0][o.dir || 0], sn = [0, 1, 0, -1][o.dir || 0], bx = s === 0 ? 24 : hw, by = Math.min(P.D - 4, s === 0 ? 56 : Math.max(far, 60)), e0 = s ? q : 2;
      const land = (a, b) => { const X = Math.floor(P.mx * (c * a - sn * b) / O.SP) + w.R, Y = Math.floor(P.my * (sn * a + c * b) / O.SP) + w.R; return X < 0 || Y < 0 || X >= n || Y >= n ? false : !w.m[Y * n + X]; };
      const near = (a, b) => { for (let j = -16; j <= 16; j += 8) for (let i = -16; i <= 16; i += 8) if (land(a + i, b + j)) return true; return false; };
      const edge = (a, b) => s ? Math.min(bx - Math.abs(a), by - b) : Math.min(bx - Math.abs(a), by - b) - 5 * noise(a * 0.12 + 7, b * 0.12, 5);
      P.rect(-bx, e0, 2 * bx, by - e0, (u, v) => { const d = edge(u, v); if (d < 0 || !near(u, v)) return -1; if (d < 3 && land(u, v)) return s ? 0xe2e1da : G.STEAM ? -1 : 0xe9f3f2; if (G.STEAM) return -1; return (Math.floor(u / 2) * 7 + Math.floor(v / 2) * 13) % 97 === 0 ? 0x86c5d0 : 0x5fa8b8; }, 0, { under: true });
    }
    const pier = (x, w, y1, wood) => { if (wood) { P.rect(x - w / 2, q - 4, w, y1 - q + 4, (u, v) => Math.floor(v) % 3 === 0 ? K.woodD : K.wood, 2.5); for (let y = q + 6; y < y1; y += 9) for (const sd of [-1, 1]) P.rect(x + sd * w / 2 - 1, y, 2, 2, K.woodD, 3.5); } else { P.rect(x - w / 2, q - 2, w, y1 - q + 2, (u, v) => Math.floor(v - q) % 14 === 13 ? K.conc2 : Math.abs(u - x) > w / 2 - 1.5 ? 0xe2e1da : K.conc, 3); for (let y = q + 6; y < y1; y += 11) for (const sd of [-1, 1]) P.rect(x + sd * (w / 2 - 1) - 0.8, y, 1.6, 1.6, K.yel, 4); } };
    M.ships = [];
    if (s === 0) {   // a fishing place: a jetty, a hut, two boats
      P.rect(-26, -20, 52, 30, (u, v) => { const n = noise(u * 0.13, v * 0.13, 8), d = Math.hypot(u / 28, (v + 6) / 18); return d + n * 0.4 > 1.1 ? -1 : hash(u, v, 2) < 0.05 ? K.sandD : K.sand; }, 0);
      pier(-4, 6, Math.min(far, 52), true); P.house(-14, -8, 15, 11, 0, K.roofR); P.house(13, -13, 11, 9, 0.2, OWNER); P.boat(8, 26, Math.PI / 2 + 0.1, 19, OWNER); P.boat(-15, 36, -Math.PI / 2, 16, K.roofO);
      for (let i = 0; i < 4; i++) P.rect(4 + i * 4, 0, 3, 3, i % 2 ? K.wood : 0xb98a56, 2); P.trees(9, -40, -32, 40, -6, 5, 0, 4); return;
    }
    // the yard of concrete, its edge with yellow bollards
    apron(P, -hw, top, hw, q, 16, (o.seed | 0) + 3, true); P.rect(-hw, q - 3, 2 * hw, 3, 0xe2e1da, 1); for (let x = -hw + 5; x < hw; x += 9) P.rect(x, q - 2.4, 1.8, 1.8, K.yel, 2);
    const road = s >= 2 ? hw * 0.06 : 0; if (s >= 2) { P.road([road, top - 9, road, q - 14], 8); M.gates = [[road, top - 9]]; }
    // halls along the back
    const nL = [0, 1, 1, 2, 2, 3, 3, 3, 4, 4][s], hy = top + 13, W = 27; for (let i = 0; i < nL; i++) P.hall(-hw + 18 + i * (W + 6), hy, W, 15, 8, i === 0 ? OWNER : i === 2 ? K.roofT : K.steelD);
    const nR = [0, 0, 2, 2, 3, 3, 4, 4, 4, 4][s]; for (let i = 0; i < nR; i++) P.at(road + 18 + i * 17, top + 17, Math.PI / 2, () => P.gable(0, 0, 24, 12, 8, K.roofR, 0));
    // tanks in the corner, helipads
    const tx = hw - 13; if (s >= 3) for (let i = 0; i < Math.min(4, s - 1); i++) P.tank(tx - (i % 2) * 15, top + 13 + (i >> 1) * 15, 6.3, 8, i === 1 ? OWNER : K.white);
    M.pads = []; if (s >= 6) M.pads.push([road + 26, top + 45]); if (s >= 8) M.pads.push([road + 48, top + 45]); for (const g of M.pads) P.pad(g[0], g[1], 9); if (M.pads[1]) P.heli(M.pads[1][0], M.pads[1][1], 0.6, 15, K.olive);
    // containers and the cranes on the quay
    const nC = [0, 0, 1, 1, 2, 3, 3, 3, 4, 4][s], cx = [hw * 0.62, hw * 0.34, -hw * 0.12, hw * 0.86], pen = s >= 5, pierX = [-hw * 0.32, hw * 0.12];
    if (s >= 2) { P.boxes(road + 12, q - 26, Math.min(9, Math.floor((hw - road - 18) / 8)), s >= 5 ? 3 : 2, 11 + s); if (s >= 4 && !pen) P.boxes(-hw + 10, q - 26, 6, 3, 23); }
    M.cranes = []; const cb = hw * 0.62; for (let i = 0; i < Math.min(3, nC); i++) { const x = cb - 22 + i * 22; P.crane(x, q - 4, 46); M.cranes.push([x, q - 4, 46]); }
    // piers, ships beside them
    if (s === 1) { pier(-hw * 0.4, 7, Math.min(far, 54), true); P.boat(-hw * 0.4 + 11, 27, Math.PI / 2, 21, OWNER); P.boat(-hw * 0.4 - 11, 34, -Math.PI / 2, 19, K.white); P.freighter(24, 24, 0, 44, K.roofB, 3, 3); return trees(); }
    const p1 = Math.min(far, s < 4 ? 72 : s < 7 ? 92 : 112), x1 = pierX[0];
    shoal(x1 - 7, q, x1 + 7, p1 + 6); pier(x1, 12, p1);
    // what lies here is what the owner has (berths, drawn by 06p_rework.js): [x, y of the bow's end, length, 2 for a submarine, side]
    M.berths = [[x1 - 14, q + 6, p1 - q - 2, 0, -1]]; if (s >= 4) M.berths.push([x1 + 14, q + 6, p1 - q - 2, 0, 1]); if (s >= 7) M.berths.push([x1 - 30, q + 4, p1 - q - 6, 0, -1]); if (far <= 50) M.berths.length = 0;
    if (far <= 50) P.boat(x1 - 12, q + 16, Math.PI / 2, 18, OWNER);
    // the freighter under the cranes
    if (s >= 2) { const l = Math.min(2 * (hw - 6 - (x1 + 22)) * 0.5 + 12, 58 + s * 7); P.freighter(cb - 4, q + 12, 0, l, s % 2 ? 0x2f5d8a : 0x9a3b34, s, s < 4 ? 4 : 5); M.freight = [cb - 4, q + 12, l]; }
    // the submarine pen: a bunker with bays, boats in and before it (after the pens of Saint-Nazaire and Sevmorput)
    if (pen) { const n = s >= 8 ? 4 : s >= 6 ? 3 : 2, w = n * 17 + 6, x0 = -hw + 5; P.rect(x0, q - 1, w, 12, 0x3f8ca6, 0); for (let i = 0; i <= n; i++) P.rect(x0 + i * 17, q - 2, 5, 13, K.concD, 3); P.flat(x0 + w / 2, q - 14, w, 28, 11, K.conc, { rim: 0xe4e3dd }); for (let i = 0; i < n; i++) { P.flat(x0 + 11.5 + i * 17, q - 14, 11, 18, 13, 0xb9bbb9); P.rect(x0 + 9.5 + i * 17, q - 16, 4, 4, i === 0 ? OWNER : K.white, 13); } M.pen = [x0 + 11.5, q + 8, n]; for (let i = 1; i < n; i++) M.berths.push([x0 + 11.5 + i * 17, q + 4, 42, 2, 0]); }
    // a dry dock with a ship in it
    if (s >= 6) { const dx = road + 14, dy = top + 60; void dy; P.rect(dx - 4, 0, 0, 0, 0, 0); }
    // breakwaters with their lights, guns on the coast
    if (s >= 4) { const bw = (x0, y0, x1b, y1b, col) => { const n = Math.ceil(Math.hypot(x1b - x0, y1b - y0) / 2.4); const r = rng(n + s); for (let i = 0; i <= n; i++) { const t = i / n, X = x0 + (x1b - x0) * t + Math.sin(t * 3.1) * 8, Y = y0 + (y1b - y0) * t; for (let j = 0; j < 3; j++) P.rect(Math.round(X + (r() - 0.5) * 7), Math.round(Y + (r() - 0.5) * 6), 3, 3, tone(0xa7a9b0, (r() - 0.5) * 0.4), 2 + r() * 2); } P.disc(x1b, y1b, 3.6, K.white, 9); P.disc(x1b, y1b, 2.2, col, 12); };
      if (far > 80) { bw(hw - 2, q + 4, hw - 12, Math.min(far, P.D - 14), K.red); M.light = [hw - 12, Math.min(far, P.D - 14)]; if (s >= 8) bw(-hw + 2, q + 40, -hw + 6, Math.min(far, P.D - 20), 0x3da35a); } }
    if (s >= 5) for (const x of s >= 8 ? [-hw - 1, hw + 1] : [hw + 1]) { P.disc(x * 0.955, top + 60 + (x < 0 ? -10 : 8), 7.5, K.conc, 3); P.ring(x * 0.955, top + 60 + (x < 0 ? -10 : 8), 5.5, 7.5, K.concD, 4.5); P.at(x * 0.955, top + 60 + (x < 0 ? -10 : 8), Math.PI / 2, () => { P.rect(2, -2.2, 9, 1.3, K.navy, 6); P.rect(2, 0.9, 9, 1.3, K.navy, 6); P.disc(0, 0, 3.8, K.olive, 6.5); }); }
    if (s >= 3) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) if (road - 50 + i * 7 > -hw + (pen ? 60 : 4)) P.car(road - 50 + i * 7, top + 37 + j * 8, Math.PI / 2, [K.olive, K.oliveD][j]);
    if (s >= 4) { P.flat(road - 22, top + 13, 22, 14, 10, 0x5bb08f, { rim: 0xd7efe2 }); P.rect(road - 26, top + 9, 6, 3, OWNER, 12); }
    lots(P, -hw, top, hw, q - 30, 24 + s * 8, (o.seed | 0) + 12); trees();
    function trees() { P.trees(20 + s * 4, -P.W2 - 6, -P.U - 6, P.W2 + 6, top - 1, 71 + s, 0, 4); }
  };

  // ---------------------------------------------------------------- missile base (after F. E. Warren, Kozelsk, Plessezk)
  PL.silo = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5, r = s < 2 ? 14 : 13.5, open = o.open ? 1 : 0;
    P.fence(-hw, -U, hw, D, 6);
    P.road([0, D + 5, 0, s < 2 ? 4 : -2], 7, { dash: s >= 2 }); if (s >= 2) P.road([-hw + 12, 2, hw - 12, 2], 6, { dash: false }); if (s >= 6) { P.road([-hw * 0.52, 2, -hw * 0.52, -U * 0.55], 5, { dash: false }); P.road([hw * 0.52, 2, hw * 0.52, -U * 0.55], 5, { dash: false }); }
    // the silos along the upper side, two rows later
    const n = [1, 2, 3, 3, 4, 5, 6, 6, 7, 8][s], per = s < 4 ? n : s < 6 ? n : Math.ceil(n / 2), rows = s < 6 ? 1 : 2, sil = [];
    for (let i = 0; i < n; i++) { const row = Math.floor(i / per), k = i % per, w = 2 * hw - 34, x = per === 1 ? (s === 0 ? 0 : 0) : -w / 2 + w * k / (per - 1), y = s === 0 ? -10 : rows === 1 ? -U + 21 : -U + 20 + row * 34; if (rows === 2 && row === 1 && s >= 7 && k === per - 1) continue; sil.push([x, y]); }
    sil.forEach((q, i) => P.silo(q[0], q[1], r, open && i === 0 ? 1 : 0)); M.silos = sil; M.r = r;
    // command bunker with the owner's roof hatch
    const bx = s < 2 ? -hw + 14 : hw - 24, by = s < 2 ? D - 14 : s < 6 ? 20 : 21; if (s >= 1) { P.flat(bx, by, s < 2 ? 18 : 30, s < 2 ? 14 : 22, 4, K.conc); P.flat(bx - (s < 2 ? 0 : 5), by, 9, 9, 8, OWNER); if (s >= 2) for (let i = 0; i < 3; i++) P.rect(bx + 4, by - 7 + i * 5, 8, 2.6, K.navy, 5); }
    // launcher trucks on their yard
    const nT = [0, 1, 2, 2, 3, 4, 4, 6, 6, 6][s], tx0 = s < 2 ? hw - 26 : -hw + 8, col = nT > 3 ? 2 : 1, ty0 = s < 2 ? D - 17 : 12; M.tels = [];
    if (nT) { const rw = Math.ceil(nT / col); P.rect(tx0, ty0, col * 29 + 3, rw * 10 + 4, K.conc, 0, { occ: 1 }); for (let i = 0; i < nT; i++) { const X = tx0 + 16 + (i % col) * 29, Y = ty0 + 7 + Math.floor(i / col) * 10; if (i === 0) M.tel = [X, Y]; else P.tel(X, Y, 0, 25); M.tels.push([X, Y]); } }
    // the launch pad with its tower, for the great rockets
    if (s >= 5) { const x = hw * 0.16 + 14, y = D - 22; P.disc(x, y, 18, K.asph, 0, { occ: 1 }); P.ring(x, y, 15.6, 16.8, K.yel, 0); P.rect(x - 7, y - 7, 14, 14, K.steelL, 2); P.rect(x - 5, y - 5, 10, 10, K.asph2, 1); P.rect(x + 6, y - 1, 7, 1.6, K.roofO, 14); P.rect(x + 11, y - 3.4, 6, 6, K.roofO, 26); P.rect(x + 12.5, y - 2, 3, 3, K.navy, 24); P.disc(x, y, 3.8, K.white, 24); P.disc(x, y, 2, K.red, 27); M.pad = [x, y]; }
    // stores, domes
    if (s >= 3) { const m = s < 6 ? 2 : 4; for (let i = 0; i < m; i++) P.at((s < 5 ? 14 : hw * 0.16 + 42) + i * 11, D - 19, Math.PI / 2, () => P.hangar(0, 0, 20, 8, 6, i % 2 ? K.steel : 0xe9ecf0, false)); }
    if (s >= 4) { const q = [[hw - 14, D - 14], [hw - 14, D - 32], [hw - 30, D - 13]].slice(0, s < 7 ? 1 : 2); for (const d of q) { P.flat(d[0], d[1], 15, 15, 4, K.conc); P.dome(d[0], d[1], 6, 5, 0xf2f3f2); } }
    if (s >= 2) { const g = [[-hw + 4, -U + 4], [hw - 4, -U + 4], [-hw + 4, D - 4], [hw - 4, D - 4], [-11, D - 4], [11, D - 4]].slice(0, s < 4 ? 2 : s < 7 ? 4 : 6); for (const q of g) P.guard(q[0], q[1], 7); }
    M.road = [[-hw + 14, 2, hw - 14, 2]]; M.gate = [0, D];
    P.trees(8 + s * 3, -hw + 4, -U + 4, hw - 4, D - 4, 13 + s, 0, 3.2); P.trees(16 + s * 4, -P.W2 - 8, -P.U - 8, P.W2 + 8, P.D + 8, 19 + s, 0, 3.8);
  };

  // earth ramparts in a horseshoe, the opening down
  function berm(P, x, y, r, ang, sand) { P.at(x, y, ang || 0, () => { for (let i = 0; i <= 22; i++) { const a = 0.6 + (TAU - 1.2) * i / 22 + Math.PI / 2, X = Math.cos(a) * r, Y = Math.sin(a) * r; P.disc(X, Y, 3.1, (dx, dy) => dx + dy < 0 ? P.tint(sand ? 0xd8c08c : 0x8fa957, 0.42) : P.tint(sand ? 0xb2945f : 0x5f7a3d, 0.42), 4); } }); P.disc(x, y, r - 2.5, (dx, dy, d) => noise((x + dx) * 0.2, (y + dy) * 0.2, 4) > 0.6 ? P.tint(0xa9956c, 0.35) : P.tint(0xb7a47a, 0.35), 0, { occ: 1 }); }
  function patch(P, rx, ry, col, seed) { col = P.tint(col, 0.45); P.rect(-rx, -ry, 2 * rx, 2 * ry, (u, v) => { const d = Math.hypot(u / rx, v / ry) + (noise(u * 0.06, v * 0.06, seed) - 0.5) * 0.35; if (d > 0.98) return -1; if (d > 0.8) P.pa = Math.round(255 * Math.min(1, (0.98 - d) / 0.15)); return hash(u, v, 9) < 0.03 ? tone(col, -0.12) : noise(u * 0.09, v * 0.09, 6) > 0.62 ? tone(col, 0.06) : col; }, 0, { occ: 1 }); }

  // ---------------------------------------------------------------- flak: a Patriot, later an S-400 battery round its radar
  PL.sam0 = function (P, s, M) {
    const R = P.W2 - 6; patch(P, R, R * 0.92, 0xb7a47a, 41);
    const n = [1, 2, 3, 4, 4, 5, 6, 6, 7, 8][s], rr = R - 17, L = M.launch = [];
    if (s >= 2) { P.ring(0, 4, rr * 0.45, rr * 0.45 + 3.4, 0x9d8a62, 0); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * Math.min(0.92, 5.2 / n); P.line(Math.cos(a) * rr * 0.45, 4 + Math.sin(a) * rr * 0.45, Math.cos(a) * rr, 4 + Math.sin(a) * rr, 3.4, 0x9d8a62, 0); } }
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (n === 1 ? 0 : Math.min(0.92, 5.2 / n)), x = n === 1 ? 6 : Math.cos(a) * rr, y = n === 1 ? -14 : 4 + Math.sin(a) * rr; berm(P, x, y, 13, 0); L.push([x, y, a]); }
    M.size = 19; M.tubes = s >= 6 ? 3 : 2;
    // command post, radar on its mound, generators, masts
    P.disc(0, s === 0 ? 14 : 6, 9, K.conc, 1.5, { occ: 1 }); M.radar = [0, s === 0 ? 14 : 6];
    if (s === 0) { P.rect(-17, 10, 9, 6, K.oliveD, 4); P.rect(-15, 11, 5, 4, OWNER, 5); }
    if (s >= 1) { P.truck(-16, 18, 0.1, K.olive, 13); P.rect(-22, 8, 12, 6, K.oliveD, 4); P.rect(-21, 9, 2, 2, OWNER, 5); }
    if (s >= 3) { P.flat(18, 20, 16, 11, 5, K.conc); P.flat(16, 20, 6, 6, 8, OWNER); }
    if (s >= 4) { P.disc(-R * 0.42, R * 0.5, 7, K.conc, 1); M.dish = [-R * 0.42, R * 0.5]; }
    if (s >= 5) { P.conc(8, R * 0.42, 34, 18, 9); for (let i = 0; i < 3; i++) P.truck(16 + i * 9.4, R * 0.42 + 9, Math.PI / 2, i === 1 ? OWNER : K.olive, 13); }
    if (s >= 7) for (const x of [-1, 1]) { P.disc(x * R * 0.66, R * 0.44, 6, K.conc, 2); (M.guns = M.guns || []).push([x * R * 0.66, R * 0.44]); }
    if (s >= 9) for (const x of [-26, 26]) { P.flat(x, 44, 14, 10, 6, 0x9aa780); P.dome(x, 44, 4, 7, K.white); }
    P.trees(10 + s * 3, -P.W2, -P.U, P.W2, P.D, 23 + s, 0, 3.6);
  };
  // the flak gun: wheeled gun carriages behind sandbags, one more every other level; their turrets turn (M.sky)
  PL.gun = function (P, s, M) {
    const R = P.W2 - 6, n = [1, 1, 2, 2, 3, 3, 4, 4, 5, 6][s]; patch(P, R, R * 0.86, 0xb7a47a, 47); M.sky = [];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * TAU / n, r = n === 1 ? 0 : R * 0.5, x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r * 0.86);
      for (let k = 0; k < 9; k++) { const b = Math.PI + k * Math.PI / 8, X = x + Math.cos(b) * 14, Y = y + Math.sin(b) * 11; P.disc(X, Y, 2.3, k % 2 ? 0xc9b487 : 0xbda678, 2.6); }
      P.rect(x - 9, y - 4.4, 18, 8.8, K.olive, 3); P.rect(x + 5.6, y - 3.4, 3.2, 6.8, K.navy, 4); P.rect(x - 8.4, y - 3.6, 3, 7.2, OWNER, 4.2);
      for (const u of [-6, 0, 5.4]) for (const v of [-5.6, 4.4]) P.rect(x + u - 1.6, y + v, 3.4, 1.4, K.navy, 1);
      M.sky.push([x - 1, y]);
    }
    if (s >= 1) P.rect(-R * 0.75, R * 0.45, 6, 4, K.oliveD, 3);
    if (s >= 4) { P.disc(0, 0, 5, K.conc, 1.5); M.dish = [0, 0]; }
    P.trees(4 + s * 2, -P.W2, -P.U, P.W2, P.D, 53 + s, 0, 3.4);
  };
  // against missiles: THAAD, later silos in the ground and the great flat radar
  PL.sam1 = function (P, s, M) {
    const R = P.W2 - 6; patch(P, R, R * 0.9, 0xc0bcae, 43); if (s >= 2) P.fence(-R + 2, -R * 0.86, R - 2, R * 0.86, 6);
    P.road([0, R * 0.86 + 4, 0, 6], 6, { dash: false });
    const n = [1, 1, 2, 2, 3, 3, 4, 4, 4, 5][s], y0 = -R * 0.5; M.launch = []; M.size = 24; M.tubes = 4;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * Math.min(32, (2 * R - 36) / Math.max(1, n - 1) || 32); P.conc(x - 13, y0 - 15, 26, 30, 13); M.launch.push([x, y0, -Math.PI / 2]); }
    P.conc(-14, -4, 28, 20, 9); M.flat = [0, 6];
    if (s === 0) { P.flat(-22, 8, 9, 8, 4, K.conc); P.rect(-24, 6, 4, 4, OWNER, 5); }
    if (s >= 1) { P.flat(-R * 0.62, R * 0.2, 16, 14, 5, K.conc); P.flat(-R * 0.62, R * 0.2, 7, 7, 9, OWNER); }
    if (s >= 3) { const m = Math.min(4, s - 2); for (let i = 0; i < m; i++) P.silo(R * 0.34 + (i % 2) * 24, R * 0.12 + Math.floor(i / 2) * 25, 10, 0); }
    if (s >= 5) { P.flat(-R * 0.52, R * 0.56, 24, 20, 14, 0xd8dbd6, { rim: K.white }); P.disc(-R * 0.52, R * 0.56, 7.4, K.navy, 15); P.ring(-R * 0.52, R * 0.56, 5.6, 6.6, OWNER, 15); M.phase = [-R * 0.52, R * 0.56, 6.4]; }
    if (s >= 6) for (const q of [[-R + 6, -R * 0.82], [R - 6, -R * 0.82], [-R + 6, R * 0.82], [R - 6, R * 0.82]]) P.guard(q[0], q[1], 7);
    if (s >= 7) { P.flat(R * 0.55, R * 0.66, 15, 15, 4, K.conc); P.dome(R * 0.55, R * 0.66, 6.4, 5, 0xf2f3f2); }
    P.trees(8 + s * 3, -P.W2, -P.U, P.W2, P.D, 29 + s, 0, 3.6);
  };
  // reconnaissance: a turning dish, domes, a phased array, at last a field of antennas (Thule, Fylingdales, Duga)
  PL.radar = function (P, s, M) {
    const R = P.W2 - 6; if (s >= 1) apron(P, -R * 0.72, -R * 0.4, R * 0.72, R * 0.55, 14, 4 + s); else patch(P, R * 0.8, R * 0.7, 0xb7a47a, 5);
    P.road([R * 0.1, R + 2, R * 0.1, R * 0.4], 6, { dash: false });
    const d = s < 3 ? 9 : 12; P.disc(0, -4, d + 2, K.concD, 4); P.disc(0, -4, d, K.conc, 10); M.big = [0, -4, d + (s < 3 ? 5 : 9)];
    P.flat(-R * 0.45, R * 0.28, s < 2 ? 14 : 20, 11, 5, K.steelL); P.rect(-R * 0.45 - 5, R * 0.28 - 3, 5, 5, OWNER, 7);
    if (s >= 1) { P.flat(R * 0.46, -R * 0.12, 15, 15, 5, K.conc); P.dome(R * 0.46, -R * 0.12, 6.4, 6, 0xf4f5f4); }
    if (s >= 2) { P.flat(-R * 0.48, -R * 0.16, 13, 13, 4, K.conc); P.dome(-R * 0.48, -R * 0.16, 5.4, 5, 0xf4f5f4); }
    if (s >= 4) { P.dome(R * 0.44, R * 0.3, 10, 3, 0xf4f5f4); P.ring(R * 0.44, R * 0.3, 10, 12, K.concD, 2); }
    if (s >= 5) { const y = -R * 0.68; P.poly([-20, y - 9, 20, y - 9, 26, y + 9, -26, y + 9], K.conc, 16); P.poly([-20, y + 2, 20, y + 2, 25, y + 8, -25, y + 8], K.steelD, 14); for (const x of [-10, 10]) { P.disc(x, y - 3, 5, K.navy, 17); P.disc(x, y - 3, 3.6, 0x4d5670, 17); } P.rect(-3, y - 8, 6, 3, OWNER, 18); M.phase = [0, y, 7]; }
    if (s >= 6) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = -R * 0.7 + i * 9, y = R * 0.62 + j * 9; P.rect(x, y, 1.4, 1.4, K.white, 9); P.rect(x - 2, y, 5, 0.8, K.steelD, 7); }
    if (s >= 7) { M.dishes = [[R * 0.7, R * 0.62], [R * 0.7, -R * 0.55]]; for (const q of M.dishes) P.disc(q[0], q[1], 6, K.conc, 2); }
    if (s >= 3) for (const q of [[-R + 6, -R * 0.4], [R - 6, R * 0.5]]) P.guard(q[0], q[1], 6);
    P.trees(12 + s * 3, -P.W2, -P.U, P.W2, P.D, 37 + s, 0, 3.6);
  };

  // ---------------------------------------------------------------- defence: a trench line, a battery of howitzers, a fort
  PL.defense = function (P, s, M) {
    const R = P.W2 - 6, star = s >= 4; M.guns = []; M.tanks = [];
    const wall = star ? starPts(R * 0.98, R * 0.7, s >= 7 ? 6 : 5) : null;
    if (star) { P.poly(wall, P.tint(0x5f7a3d, 0.42), 1, { occ: 0 }); P.poly(scale(wall, 0.95), P.tint(0x8fa957, 0.42), 5); P.poly(scale(wall, 0.86), 0xb9bcc0, 8); P.poly(scale(wall, 0.81), P.tint(0x6f8b49, 0.42), 5); P.poly(scale(wall, 0.74), (u, v) => noise(u * 0.1, v * 0.1, 4) > 0.55 ? P.tint(0xa9956c, 0.35) : P.tint(0xb7a47a, 0.35), 0); }
    else { patch(P, R * 0.9, R * 0.8, 0xb7a47a, 47); const n = 40; let q = []; for (let i = 0; i <= n; i++) { const t = -1 + 2 * i / n, z = i % 8 < 4 ? 0 : 5; q.push(t * R * 0.92, -R * 0.52 + t * t * R * 0.35 + z); } P.road(q, 4, { col: 0x5a4a34, rim: 0x8d7848, dash: false }); for (let i = 0; i < n; i += 3) P.disc(q[2 * i], q[2 * i + 1] - 4.6, 2, 0xc7b27e, 2.5); }
    // the bunker in the middle
    const b = 11 + s; P.flat(0, star ? 0 : 6, b, b * 0.85, 7, K.conc); P.rect(-b * 0.36, (star ? 0 : 6) - b * 0.42, b * 0.72, 1.6, K.black, 5); P.flat(0, star ? 0 : 6, b * 0.42, b * 0.36, 10, OWNER);
    // howitzers in rings of sandbags
    const nG = [1, 2, 2, 3, 5, 5, 5, 6, 6, 6][s], tips = star ? (s >= 7 ? 6 : 5) : 0;
    for (let i = 0; i < nG; i++) { let x, y; if (star) { const a = -Math.PI / 2 + (i + (tips === 6 ? 0.5 : 0)) / tips * TAU; x = Math.cos(a) * R * 0.62; y = Math.sin(a) * R * 0.62; } else { x = (i - (nG - 1) / 2) * 27; y = -R * 0.18 + (nG === 1 ? -6 : 0); } P.sandbags(x, y, 8.5, 0xb9a26c); P.disc(x, y, 6.6, 0x9d8a62, 0); M.guns.push([x, y]); }
    // tanks, tents, wire
    const nT = [0, 0, 1, 2, 2, 3, 4, 4, 5, 6][s]; for (let i = 0; i < nT; i++) { const a = star ? Math.PI / 2 + (i - (nT - 1) / 2) * 0.62 : 0, x = star ? Math.cos(a) * R * 0.4 : (i ? 22 : -22), y = star ? Math.sin(a) * R * 0.4 + 2 : 14; M.tanks.push([x, y, star ? -Math.PI / 2 : -Math.PI / 2 + (i ? 0.3 : -0.3)]); }
    if (!star) { for (let i = 0; i < 1 + (s > 1); i++) P.gable(-R * 0.4 + i * R * 0.8, R * 0.62, 12, 8, 4, K.olive); for (let x = -R; x < R; x += 4) { P.rect(x, -R * 0.84 + (x / R) * (x / R) * R * 0.3, 1.2, 3, K.navy, 1.5); P.rect(x - 1, -R * 0.84 + (x / R) * (x / R) * R * 0.3 + 1, 3.4, 0.9, 0x7a7d8c, 1.2); } }
    else P.road([0, R + 4, 0, R * 0.42], 6, { dash: false });
    if (s >= 6) { P.disc(-R * 0.3, R * 0.12, 5.5, K.conc, 2); (M.dish = [-R * 0.3, R * 0.12]); }
    if (s >= 8) { P.pad(R * 0.32, R * 0.14, 8); M.pads = [[R * 0.32, R * 0.14]]; }
    P.trees(12 + s * 2, -P.W2, -P.U, P.W2, P.D, 41 + s, 0, 3.6);
  };
  function starPts(r1, r0, n) { const q = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i + (n === 6 ? 0.5 : 0)) / n * TAU, w = 0.15, e = Math.PI / n; q.push(Math.cos(a - w) * r1, Math.sin(a - w) * r1, Math.cos(a + w) * r1, Math.sin(a + w) * r1, Math.cos(a + e - 0.18) * r0, Math.sin(a + e - 0.18) * r0, Math.cos(a + e + 0.18) * r0, Math.sin(a + e + 0.18) * r0); } return q; }
  function scale(q, k) { return q.map((v) => v * k); }

  // What a factory lives from shows in its shape (26.12.2026, Lenno: «oil then an oil factory, else steel, always fitted to
  // it»). o.made, set by L.look in 06y_leben.js: oel, stahl, elek, food, gold, lux where it works the ground it stands on;
  // auto, geraet, plast, panzer what it makes; else the common halls. Each paints the field x0..x1, y0..y1 of the yard
  // and says in M where 06y_leben.js moves things.
  const heapOf = (P, x, y, r, c, l) => P.disc(x, y, r, (u, v) => { const q = -(u + v) / r * 0.7, h = hash(u + 50, v + 50, 3); return h > 0.93 ? l : q > 0.35 ? tone(c, 0.22) : q > -0.3 ? c : tone(c, -0.25); }, (u, v, d) => 1 + (r - d) * 0.8);
  // things in rows from one corner on: f(x, y, i), at most n; true: that place does not count
  const rows = (x0, y0, x1, y1, dx, dy, n, f) => { let i = 0; for (let y = y0; y <= y1 && i < n; y += dy) for (let x = x0; x <= x1 && i < n; x += dx) f(x, y, i++); };
  const pipes = (P, x0, y0, x1, y1, n) => { const v = Math.abs(x1 - x0) < Math.abs(y1 - y0), C = [0xd9dee4, K.yel, 0x9aa6b4, 0x5fa37a]; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 2.4; P.line(x0 + (v ? o : 0), y0 + (v ? 0 : o), x1 + (v ? o : 0), y1 + (v ? 0 : o), 1.7, C[i % 4], 6); } };
  const column = (P, x, y, r, z, c) => { P.disc(x, y, r + 1.6, K.steelD, 3); P.disc(x, y, r, (u, v) => { const q = -(u + v) / r * 0.7; return q > 0.4 ? tone(c, 0.35) : q > -0.3 ? c : tone(c, -0.25); }, z); P.ring(x, y, r * 0.4, r * 0.4 + 1, K.navy, z); };
  const white = (P, x, y, w, h, z, c) => { P.flat(x, y, w, h, z, c || 0xe8ecef); P.rect(x - w / 2 + 1, y + h / 2 - 2.6, w - 2, 1.6, K.glass, z + 0.4); };
  const solar = (P, x, y, w, h, z) => P.rect(x - w / 2, y - h / 2, w, h, (u, v) => Math.floor(u + 300) % 6 === 0 || Math.floor(v + 300) % 5 === 0 ? 0xaebccb : hash(u >> 2, v >> 2, 4) > 0.8 ? 0x3f6db0 : 0x2b4c86, z);
  const WORKS = {
    // a refinery: columns, the furnace, the racks of pipes, its tank farm, the flare
    oel: function (P, s, M, x0, y0, x1, y1) {
      const w = x1 - x0, h = y1 - y0, r = Math.min(12, 6.5 + s * 0.7), xm = x0 + w * 0.5; M.smoke = []; M.steam = [];
      const nc = 2 + Math.min(6, s); for (let i = 0; i < nc; i++) column(P, x0 + 8 + (i % 4) * Math.min(17, w * 0.12), y0 + 10 + (i >> 2) * 18, [4.6, 3.4, 5.4, 3][i % 4], [30, 24, 34, 20][i % 4], [K.steelL, 0xdfe3e6, K.steel, OWNER][i % 4]);
      const ry = y0 + (nc > 4 ? 40 : 23); pipes(P, x0 + 4, ry, x1 - 4, ry, 3 + (s > 3)); pipes(P, xm, ry, xm, y1 - 4, 3); if (s > 4) pipes(P, x0 + w * 0.2, ry, x0 + w * 0.2, y1 - 6, 2);
      P.flat(x0 + w * 0.12 + 6, ry + 13, 20 + s, 13, 9, K.roofR); P.chimney(x0 + w * 0.12 + 1, ry + 11, 3.2, 27, 0xd8d6cf); M.smoke.push([x0 + w * 0.12 + 1, ry + 11, 3.2]);
      rows(xm + r + 5, ry + r + 6, x1 - r, y1 - r + 2, 2 * r + 5, 2 * r + 5, 2 + s * 2, (x, y, i) => { P.ring(x, y, r + 1.2, r + 2.4, 0xb9a98a, 1.6); P.tank(x, y, r, 9, i % 4 === 1 ? OWNER : i % 3 ? K.white : K.steelL); });
      if (s > 1) rows(xm + 9, y0 + 9, x1 - 22, y0 + 10, 16, 20, Math.min(4, s - 1), (x, y) => { P.disc(x, y, 7.4, K.steelD, 1); P.dome(x, y, 6.6, 4, K.white); });
      if (s > 3) rows(x0 + 8, ry + 30, xm - 12, y1 - 6, 15, 13, s, (x, y, i) => { P.rect(x - 5, y - 4, 11, 8, [0x8f9aa8, K.steelL, 0xc9cfd6][i % 3], 7); P.disc(x + 1, y, 2.6, K.navy, 7.5); });
      P.chimney(x1 - 6, y0 + 6, 2.2, 36, K.red); for (const q of [[-5, 4], [5, 4], [0, -6]]) P.line(x1 - 6, y0 + 6, x1 - 6 + q[0], y0 + 6 + q[1], 0.8, K.steelD, 6); M.flare = [x1 - 6, y0 + 6];
      M.valve = [[xm, ry], [x0 + w * 0.2, ry], [x1 - 12, ry]]; void h;
    },
    // a steel works: ore and coal, the blast furnace with its stoves, the long rolling hall, slabs that still glow
    stahl: function (P, s, M, x0, y0, x1, y1) {
      const w = x1 - x0, xm = x0 + w * 0.44, big = s > 3; M.smoke = []; M.steam = []; M.glow = [];
      P.rect(x0, y0, w * 0.42, 30 + (big ? 14 : 0), (u, v) => hash(u, v, 5) < 0.3 ? 0x5a4a44 : 0x6c5a50, 0.4); rows(x0 + 9, y0 + 9, x0 + w * 0.4 - 6, y0 + 25 + (big ? 14 : 0), 16, 15, 2 + s, (x, y, i) => heapOf(P, x, y, 7.4, i % 2 ? 0x2f2f35 : 0x8f4a32, i % 2 ? 0x5a5a64 : 0xc47a55));
      const fx = xm + 14, fy = y0 + 17, fr = 8.5 + s * 0.5; P.line(x0 + w * 0.36, y0 + 24, fx, fy, 3.4, 0x565a66, (u, v) => 5 + 22 * within01((u - x0 - w * 0.36) / (fx - x0 - w * 0.36)));
      P.disc(fx, fy, fr + 5, 0x6a5148, 6); P.disc(fx, fy, fr, (u, v) => { const q = -(u + v) / fr * 0.7; return q > 0.3 ? 0xa8674c : q > -0.3 ? 0x87492f : 0x5f3423; }, 30); P.disc(fx, fy, fr * 0.45, 0x2a2024, 34); M.furn = [fx, fy, fr];
      for (let i = 0; i < 2 + (s > 2); i++) { P.dome(fx + fr + 11 + i * 12, fy - 5, 4.8, 22, K.steelL); P.line(fx, fy - 5, fx + fr + 11 + i * 12, fy - 5, 2, 0x9aa6b4, 18); }
      for (let i = 0; i < 1 + Math.min(3, s >> 1); i++) { const x = x1 - 7 - i * 11; P.chimney(x, y0 + 7, 3.8, 34, i % 2 ? 0xd8d6cf : K.roofR); M.smoke.push([x, y0 + 7, 4]); }
      const hy = y0 + (big ? 50 : 38), hh = Math.min(26, 15 + s * 1.5); P.rect(x0 + 2, hy, w - 4, hh, (u, v) => { const q = Math.floor(v - hy), t = Math.floor(u - x0) % 22; return q < 2 ? tone(OWNER, 0.1) : t < 1 ? 0x4d5563 : q === Math.floor(hh / 2) ? 0x3a3f4a : q < hh / 2 ? 0x7b8696 : 0x667080; }, (u, v) => 9 + 3 * (1 - Math.abs((v - hy) / hh * 2 - 1)));
      for (let x = x0 + 12; x < x1 - 14; x += 22) { P.rect(x, hy + hh * 0.36, 9, 2.6, 0xff9a3c, 13); M.glow.push([x + 4.5, hy + hh * 0.36 + 1.3]); }
      if (hy + hh * 2 + 12 < y1) { P.rect(x0 + 2, hy + hh + 6, w * 0.6, hh - 2, (u, v) => { const t = Math.floor(u - x0) % 12; return t < 1 ? 0x5a4038 : Math.floor(v) % 2 ? 0x9a6a55 : 0x8a5c49; }, 9); }
      const ry = Math.min(y1 - 10, hy + hh + (hy + hh * 2 + 12 < y1 ? hh + 8 : 5)); P.rect(x0 + 4, ry, w * 0.62, 0.9, 0x4a4650, 0.6); P.rect(x0 + 4, ry + 3.2, w * 0.62, 0.9, 0x4a4650, 0.6); M.ladle = [x0 + 8, ry + 2, x0 + w * 0.6];
      rows(x0 + w * 0.68, ry - 2, x1 - 6, y1 - 2, 12, 8, 3 + s, (x, y, i) => P.rect(x - 4.6, y - 2.6, 9.4, 5.4, (u, v) => i < 2 ? 0xe8742c : Math.floor(v + 90) % 2 ? 0x98a3b0 : 0x77818f, 3)); M.slab = [x0 + w * 0.68, ry - 2];
      if (s > 4) for (let i = 0; i < 1 + (s > 6); i++) { const x = x1 - 15 - i * 28, y = hy + hh + 18; if (y + 12 < ry + 4) { P.disc(x, y, 11.5, 0xdcdad3, 10); P.disc(x, y, 9.6, 0xc7c5be, 18); P.disc(x, y, 7, 0x7d7f88, 14); M.steam.push([x, y, 8]); } }
    },
    // clean white halls under solar cells, glass, lawns; fans on the roofs; the radio hall has its aerial
    elek: function (P, s, M, x0, y0, x1, y1, made) {
      const w = x1 - x0, h = y1 - y0; M.fans = []; M.steam = []; P.rect(x0 - 1, y0 - 1, w + 2, h + 2, (u, v) => hash(u, v, 6) < 0.12 ? 0x86ad5c : P.tint(P.land === 2 ? K.snowD : 0x7ba254, 0.3), 0.2);
      const a = w * (s < 2 ? 0.62 : 0.56), b = Math.min(38, h * 0.4); white(P, x0 + a / 2, y0 + b / 2, a, b, 11); solar(P, x0 + a * 0.3, y0 + b * 0.42, a * 0.46, b * 0.52, 12); P.rect(x0 + 2, y0 + 1.4, a - 4, 2, OWNER, 12);
      for (let i = 0; i < 2 + (s >> 1); i++) { const x = x0 + a * 0.64 + (i % 3) * 9, y = y0 + 9 + Math.floor(i / 3) * 10; if (x > x0 + a - 5) continue; P.disc(x, y, 3.6, 0xb7c0ca, 13); P.disc(x, y, 2.8, K.navy, 13.4); M.fans.push([x, y]); }
      const cx = x0 + w * 0.8, cy = y0 + b * 0.5, cr = Math.min(15, w * 0.12 + 2); P.disc(cx, cy, cr, (u, v, d) => d > cr - 1.4 ? 0xf2f5f7 : Math.abs(u) < 0.8 || Math.abs(v) < 0.8 || Math.abs(d - cr * 0.55) < 0.7 ? 0xd6e4ee : u + v < 0 ? 0x9fd0e6 : 0x5fa3c8, (u, v, d) => 13 + Math.sqrt(Math.max(0, cr * cr - d * d)) * 0.35); M.scan = [cx, cy, cr];
      const y2 = y0 + b + 7, h2 = Math.min(30, y1 - y2 - 3); if (h2 > 9) { white(P, x0 + w * 0.22, y2 + h2 / 2, w * 0.42, h2, 9, s > 2 ? 0xdde5ea : undefined); if (h2 > 16) solar(P, x0 + w * 0.22, y2 + h2 / 2 - 1, w * 0.34, h2 * 0.46, 10); }
      if (s > 1 && h2 > 9) { white(P, x0 + w * 0.68, y2 + h2 / 2, w * 0.36, h2, 13, OWNER); if (h2 > 14) { P.disc(x0 + w * 0.68, y2 + h2 / 2, 5, 0xeef2f5, 15); P.disc(x0 + w * 0.68 - 1, y2 + h2 / 2 - 1, 2, K.steelD, 17); } }
      const y3 = y2 + h2 + 7; if (y1 - y3 > 14) { rows(x0 + 7, y3 + 6, x0 + w * 0.4, y1 - 5, 11, 12, s, (x, y) => P.tank(x, y, 4.4, 14, 0xf0f3f5)); solar(P, x0 + w * 0.72, (y3 + y1) / 2, w * 0.46, y1 - y3 - 3, 3); }
      if (made === 'geraet') { const n = Math.min(6, 2 + s); for (let i = 0; i < n; i++) P.rect(x0 + 6 + i * 6, y0 + b + 0.5, 4, 5, [0x3f7fd0, K.white, OWNER][i % 3], 4); P.line(x1 - 7, y1 - 7, x1 - 7, y1 - 7.5, 3, K.red, 34); P.ring(x1 - 7, y1 - 7, 3, 4, K.steelD, 6); M.aerial = [x1 - 7, y1 - 7]; }
    },
    // grain: fields, silos, the mill
    food: function (P, s, M, x0, y0, x1, y1) {
      const w = x1 - x0, h = y1 - y0, fw = w * 0.52; const C = [[0xd9b64a, 0xc39a34], [0x8fae4a, 0x769639], [0xe4c766, 0xcfae4c], [0xa07c50, 0x8b6842]], nf = s < 3 ? 2 : s < 6 ? 4 : 6, fh = h / (nf / 2);
      for (let i = 0; i < nf; i++) { const x = x0 + (i % 2) * fw / 2, y = y0 + (i >> 1) * fh, c = C[(i + s) % 4]; P.rect(x + 1, y + 1, fw / 2 - 2, fh - 2, (u, v) => { const k = Math.floor(v - y) % 4; return k === 0 ? c[1] : hash(u, v, 9) > 0.85 ? tone(c[0], 0.12) : c[0]; }, 0.8); }
      M.field = [x0 + 5, y0 + 4, x0 + fw - 5, y0 + fh - 5];
      const sx = x0 + fw + 11, r = 6 + Math.min(3, s * 0.4); rows(sx, y0 + r + 1, x1 - r - 2, y0 + h * 0.52, 2 * r + 3, 2 * r + 3, 2 + s, (x, y, i) => { P.disc(x, y, r + 0.8, 0x8d97a3, 16); P.cone(x, y, r, 16, i % 5 === 2 ? OWNER : 0xd4dae0); P.disc(x, y, 1.4, K.steelD, 26); });
      P.line(sx - 6, y0 + r, x1 - 4, y0 + r, 1.8, K.yel, 28); M.belt = [sx - 6, y0 + r, x1 - 6];
      const my = y0 + h * 0.66; P.flat(x1 - w * 0.12, my, w * 0.2, 16, 22, 0xe9ddc2); P.rect(x1 - w * 0.12 - 5, my - 5, 9, 6, OWNER, 24); P.hall(sx + w * 0.08, my + 1, w * 0.18, 15, 7, K.roofR); if (y1 - my > 22) { P.hall(sx + w * 0.14, y1 - 8, w * 0.3, 13, 7, 0xa84a3a); rows(x1 - 14, y1 - 12, x1 - 4, y1 - 3, 6, 6, 4, (x, y) => P.disc(x, y, 2.4, 0xe2c25a, 3)); }
      M.smoke = []; M.steam = [];
    },
    // an open pit in terraces, the crusher, basins, heaps; the vault with the owner's roof
    gold: function (P, s, M, x0, y0, x1, y1) {
      const w = x1 - x0, h = y1 - y0, r = Math.min(h * 0.47, w * 0.27), px = x0 + r + 3, py = y0 + h * 0.5, n = 3 + (s >> 1), c = 0xb99a63; M.smoke = []; M.steam = [];
      P.disc(px, py, r + 2.4, tone(c, 0.3), 2); P.disc(px, py, r, (u, v, d) => { const q = d / r * n + 0.35 * noise(u * 0.1 + 9, v * 0.1 + 9, 4), k = Math.floor(q), e = q - k; if (e < 0.16) return tone(c, -0.42); const t = tone(c, (u + v > 0 ? 0.1 : -0.14) - (n - k) * 0.05); return hash(u, v, 7) > 0.985 ? 0xffe27a : t; }, 0.3, { occ: 1 });
      P.line(px + r * 0.95, py + r * 0.3, px + r * 0.15, py + r * 0.25, 4, tone(c, 0.24), 0.5); M.pit = [px, py, r];
      const bx = px + r + 12; P.line(px + r * 0.6, py - r * 0.4, bx + 8, y0 + 12, 3, K.steelD, 6); M.belt = [px + r * 0.6, py - r * 0.4, 0, bx + 8, y0 + 12]; P.flat(bx + 10, y0 + 12, 20, 16, 15, K.steel); P.rect(bx + 5, y0 + 7, 8, 7, 0xd9a92c, 17);
      rows(bx + 32, y0 + 11, x1 - 8, y0 + h * 0.36, 17, 16, 1 + s, (x, y, i) => heapOf(P, x, y, 7, i % 2 ? 0xa98f5e : 0xd9a92c, 0xffe27a));
      rows(bx + 6, y0 + h * 0.5, x1 - 8, y1 - 17, 21, 14, 1 + s, (x, y, i) => { P.rect(x - 8, y - 5, 18, 11, 0xa58f66, 1.4); P.rect(x - 7, y - 4, 16, 9, [0x5cc7c9, 0x83dccf, 0x9fb39a][i % 3], 0.8); });
      P.flat(x1 - 14, y1 - 8, 22, 13, 9, OWNER); P.rect(x1 - 18, y1 - 11, 8, 6, 0xf0c94a, 11);
    },
    // glass houses in rows round a fine old manufactory with its court
    lux: function (P, s, M, x0, y0, x1, y1) {
      const w = x1 - x0, h = y1 - y0, gw = w * 0.56; M.smoke = []; M.steam = []; M.glass = [];
      P.rect(x0 - 1, y0 - 1, w + 2, h + 2, (u, v) => hash(u, v, 6) < 0.12 ? 0x86ad5c : P.tint(P.land === 2 ? K.snowD : 0x7ba254, 0.3), 0.2);
      rows(x0 + gw * 0.25, y0 + 7, x0 + gw, y1 - 6, gw * 0.5, 14, 4 + s * 2, (x, y, i) => { const a = gw * 0.46, c = [0xc0392e, 0x7b3fa0, 0xf08a2c, 0xe7d9a8][(i >> 1) % 4]; P.rect(x - a / 2, y - 5, a, 10, (u, v) => Math.floor(u - x + 200) % 6 === 0 || Math.abs(v - y) < 0.7 ? 0xf3f8fa : Math.floor(v + 200) % 3 === 0 && hash(u >> 1, v, 8) > 0.45 ? c : v < y ? 0xaad8c4 : 0x7db79c, (u, v) => 4 + 3 * (1 - Math.abs(v - y) / 5)); M.glass.push([x, y, a]); });
      const cx = x0 + w * 0.8, cy = y0 + h * 0.42, a = w * 0.34, b = Math.min(h * 0.72, a * 1.1); P.rect(cx - a / 2, cy - b / 2, a, b, 0xe2d7bd, 0.4); for (const q of [[0, -b / 2 + 5, a, 11], [0, b / 2 - 5, a, 11], [-a / 2 + 5, 0, 11, b - 18], [a / 2 - 5, 0, 11, b - 18]]) P.hip(cx + q[0], cy + q[1], q[2], q[3], 9, q[1] < 0 ? OWNER : 0xb5563f); P.disc(cx, cy, Math.min(4.5, a * 0.12), 0xd8d3c6, 2); P.disc(cx, cy, Math.min(3.3, a * 0.09), 0x62b4cc, 2.4); M.fount = [cx, cy];
    },
    // the car works: the long line under its saw roof, new cars in rows, the test track
    auto: function (P, s, M, x0, y0, x1, y1, made, saw) {
      const w = x1 - x0, h = y1 - y0, b = Math.min(34, h * 0.42); M.smoke = []; M.steam = []; saw(x0, y0, w * 0.6, b, 11, OWNER); saw(x0 + w * 0.63, y0, w * 0.35, b * 0.62, 9, 0xe3e6e8); P.rect(x0 + w * 0.6, y0 + b * 0.24, w * 0.04, 5, K.glass, 9);
      P.chimney(x1 - 5, y0 + b * 0.62 + 7, 3, 24, 0xd8d6cf); M.smoke.push([x1 - 5, y0 + b * 0.62 + 7, 3]);
      const ty = y0 + b + 6, tw = Math.min(w * 0.46, (y1 - ty - 2) * 2.4), th = Math.min(y1 - ty - 2, tw * 0.62), rr = Math.min(th, tw) / 2 - 2, tx = x1 - tw / 2 - 1, my = ty + th / 2, k = tw / 2 - rr - 2, d = (u, v) => Math.hypot(Math.max(0, Math.abs(u - tx) - k), v - my) - rr + 3.5;
      if (rr > 5) { P.rect(tx - tw / 2, ty, tw, th, (u, v) => { const q = d(u, v); return q > 3.2 ? -1 : q > -3.2 ? (Math.abs(q) < 0.5 && Math.floor((u + v) / 3) % 2 ? K.white : K.asph) : Math.abs(q) < 4.2 ? 0xd9524a : 0x86ad5c; }, 0.5); M.track = [tx, my, k, rr - 3.5]; }
      const C = [K.red, K.white, K.yel, 0x3f7fd0, K.navy, 0x4f9a45, 0xe08a2c]; rows(x0 + 4, ty + 4, x0 + w * 0.5 - 4, y1 - 3, 6.4, 8.5, 6 + s * 7, (x, y, i) => P.car(x, y, -Math.PI / 2, C[(i * 5 + (i >> 3)) % 7])); M.weld = [[x0 + w * 0.2, y0 + b + 1], [x0 + w * 0.45, y0 + b + 1]];
    },
    // chemistry: round tanks in all colours, reactors under pipes, a pill packing hall
    plast: function (P, s, M, x0, y0, x1, y1) {
      const w = x1 - x0, h = y1 - y0, C = [0x3a9a6a, 0xe0a13a, 0x4c86c6, 0xd9524a, K.white, 0x7a5cd6]; M.smoke = []; M.steam = []; M.vats = [];
      const b = Math.min(28, h * 0.36); white(P, x0 + w * 0.24, y0 + b / 2, w * 0.46, b, 11, 0xdfe9e2); P.rect(x0 + 4, y0 + 3, w * 0.3, 3, OWNER, 12);
      const r = 5.4 + Math.min(3, s * 0.4); rows(x0 + w * 0.54 + r, y0 + r + 1, x1 - r, y0 + h * 0.45, 2 * r + 3, 2 * r + 4, 3 + s, (x, y, i) => { if (i % 3 === 2) P.dome(x, y, r, 7, C[i % 6]); else P.tank(x, y, r, 12, C[i % 6]); M.vats.push([x, y, r]); });
      const py = y0 + h * 0.52; pipes(P, x0 + 2, py, x1 - 2, py, 4); pipes(P, x0 + w * 0.5, y0 + b * 0.5, x0 + w * 0.5, y1 - 5, 3);
      rows(x0 + 8, py + 12, x0 + w * 0.44, y1 - 5, 14, 15, 2 + s, (x, y, i) => { column(P, x, y, 4.2, 16 + 5 * (i % 3), i % 4 === 1 ? OWNER : K.steelL); if (i % 3 === 0) M.steam.push([x, y, 4]); });
      if (y1 - py > 18) rows(x0 + w * 0.58, py + 10, x1 - 8, y1 - 4, 9, 7, 4 + s * 2, (x, y, i) => P.rect(x - 3, y - 2, 7, 4.5, C[(i * 2) % 6], 4)); M.steam.length = Math.min(3, M.steam.length);
    },
    // the tank works: heavy halls, the finished ones in rows, a course with bumps where they are tried
    panzer: function (P, s, M, x0, y0, x1, y1, made, saw) {
      const w = x1 - x0, h = y1 - y0, b = Math.min(32, h * 0.42); M.smoke = []; M.steam = []; saw(x0, y0, w * 0.52, b, 12, OWNER); saw(x0 + w * 0.55, y0 + 2, w * 0.3, b * 0.75, 10, 0x6b7443); for (let i = 0; i < 1 + (s > 3); i++) { P.chimney(x1 - 6, y0 + 7 + i * 13, 4, 30, i ? 0xd8d6cf : K.roofR); M.smoke.push([x1 - 6, y0 + 7 + i * 13, 4]); }
      const ty = y0 + b + 5, th = y1 - ty; rows(x0 + 6, ty + 6, x0 + w * 0.5, y1 - 2, 12.5, 13, 3 + s * 2, (x, y) => P.tankV(x, y, -Math.PI / 2, 11, K.olive, 0));
      const cx = x0 + w * 0.56, cw = x1 - cx; P.rect(cx, ty, cw, th, (u, v) => { const e = Math.min(u - cx, x1 - u, v - ty, y1 - v); if (e < 5 * noise(u * 0.13 + 9, v * 0.13 + 9, 3)) return -1; return Math.abs(v - ty - th * 0.36) < 1 || Math.abs(v - ty - th * 0.68) < 1 ? 0x6d5535 : hash(u, v, 5) > 0.9 ? 0xa98a5c : 0x937449; }, 0.5); for (let i = 1; i < 4; i++) P.rect(cx + cw * i / 4 - 2, ty + th * 0.2, 4, th * 0.6, (u) => u < cx + cw * i / 4 ? 0xb99a68 : 0x7a5f3c, 2); M.course = [cx + 7, ty + th * 0.52, cw - 14];
      M.weld = [[x0 + w * 0.2, y0 + b + 1], [x0 + w * 0.62, y0 + b * 0.75 + 4]];
    }
  };
  WORKS.geraet = WORKS.elek;
  const within01 = (k) => Math.max(0, Math.min(1, k));
  // ---------------------------------------------------------------- arms factory: halls, cooling towers, rails, finished tanks
  PL.factory = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5; apron(P, -hw, -U, hw, D, 16, (o.seed | 0) + 5); P.road([-hw - 7, D - 9, hw + 7, D - 9], 8); M.gates = [[-hw - 7, D - 9], [hw + 7, D - 9]]; if (s >= 3 && !WORKS[o.made]) P.road([-hw * 0.02, D - 12, -hw * 0.02, -U], 7, { dash: false });
    // halls with a saw roof: every tooth a skylight
    const saw = (x, y, w, h, z, col) => { const n = Math.max(2, Math.round(w / 8)), t = w / n; P.rect(x, y, w, h, (u) => { const k = (u - x) % t; return k < t * 0.62 ? (k < 1 ? tone(col, 0.35) : tone(col, 0.06)) : k < t * 0.9 ? K.glassD : tone(col, -0.3); }, (u) => z + (1 - ((u - x) % t) / t) * 2.5); P.rect(x + w * 0.4, y + h, w * 0.2, 2.6, K.navy, 4); };
    const works = WORKS[o.made];
    if (works) {
      works(P, s, M, -hw + 7, -U + 7, hw - 7, D - 17, o.made, saw); M.look = o.made;
      if (s >= 6 && (o.made === 'auto' || o.made === 'panzer' || o.made === 'stahl')) { const y = D - 47, w = hw * (o.made === 'stahl' ? 0.8 : 0.42); saw(-hw + 8, y, w, 24, 10, [K.steel, K.roofB][s % 2]); if (o.made !== 'stahl') saw(-hw + 12 + w, y + 3, w * 0.7, 21, 9, OWNER); } M.line = [-hw + 14, D - 24];
      lots(P, -hw, -U, hw, D, 14 + s * 5, (o.seed | 0) + 11); P.trees(10 + s * 3, -P.W2 - 6, -P.U - 6, P.W2 + 6, P.D + 6, 53 + s, 0, 3.6); M.road = [-hw, D - 9, hw, D - 9]; return;
    }
    const n = [1, 1, 2, 2, 2, 3, 3, 4, 4, 4][s], hh = s < 3 ? 26 : 32, lw = s < 3 ? hw * 1.05 : hw * 0.86;
    saw(-hw + 6, -U + 8, lw, hh, 11, OWNER); if (n > 1) saw(-hw + 6, -U + 14 + hh, lw * (s < 3 ? 0.6 : 1), s < 3 ? 14 : 26, 9, K.steel); if (n > 2) saw(hw * 0.08, -U + 8, hw * 0.42, 30, 12, K.steelD); if (n > 3) saw(hw * 0.08, D - 52, hw * 0.5, 30, 10, K.roofT);
    if (n < 3 && s > 0) { P.boxes(hw * 0.1, -U + 10, Math.min(5, 1 + s), 4, 31 + s); for (let i = 0; i < 2 + s; i++) P.truck(hw * 0.1 + 5 + i * 9, -U + 52 - (s < 2 ? 10 : 0), Math.PI / 2, i % 3 ? K.white : OWNER, 13); if (s > 2) { P.flat(hw * 0.32, D - 46, 34, 22, 9, K.conc2); P.rect(hw * 0.32 - 12, D - 52, 6, 5, OWNER, 10); for (let i = 0; i < 3; i++) P.rect(hw * 0.32 - 2 + i * 6, D - 51, 4, 10, K.glass, 9); } }
    // chimneys, cooling towers, tanks
    const nS = [1, 1, 2, 2, 3, 3, 3, 4, 4, 4][s]; M.smoke = []; const sx = hw - 9; for (let i = 0; i < nS; i++) { const y = -U + 12 + i * 13; P.chimney(sx, y, 4.4, 30, i % 2 ? 0xd8d6cf : K.roofR); M.smoke.push([sx, y, 4.4]); }
    if (s >= 4) { const m = s < 7 ? 1 : 2; M.steam = []; for (let i = 0; i < m; i++) { const x = hw - 30, y = -U + 18 + i * 30; P.disc(x, y, 12.5, 0xdcdad3, 10); P.disc(x, y, 10.5, 0xc7c5be, 18); P.disc(x, y, 7.4, 0x7d7f88, 14); M.steam.push([x, y, 8]); } }
    if (s >= 1) for (let i = 0; i < Math.min(4, s); i++) P.tank(hw - 12 - (i % 2) * 13, D - 24 - (i >> 1) * 13, 5.6, 7, i ? K.white : OWNER);
    // what is made here, waiting in rows; crates
    const nT = Math.min(12, 2 + s); M.line = [-hw + 14, D - 24]; for (let i = 0; i < nT; i++) { const x = -hw + 14 + (i % 6) * 12.5, y = D - 22 - Math.floor(i / 6) * 13; if (x < hw * 0.02 - 8) { if (!o.made || o.made === 'tank') P.tankV(x, y, -Math.PI / 2, 11, K.olive, 0); else if (o.made === 'ctruck') { P.car(x - 2.5, y, -Math.PI / 2, [K.red, K.white, K.yel, 0x3f7fd0][i % 4]); P.car(x + 2.5, y, -Math.PI / 2, [K.white, 0x3f7fd0, K.red, K.navy][i % 4]); } else if (o.made === 'steel') { P.rect(x - 4, y - 4, 8, 8, (u, v) => Math.floor(v + 90) % 2 ? 0xc7d0da : K.steelD, 3); } else if (o.made === 'tanker') { P.disc(x, y, 3.8, i % 2 ? K.white : K.steelL, 5); } else P.boxes(x - 4, y - 3, 1, 2, 7 + i); } }
    if (s >= 2) P.boxes(hw * 0.12, D - 24, Math.min(4, 1 + (s >> 1)), 2, 5 + s);
    if (s >= 6) { P.rect(hw * 0.1, -2, hw * 0.5, 2.4, K.yel, 12); P.rect(hw * 0.1, -14, hw * 0.5, 10, (u, v) => Math.floor(u) % 5 < 2 ? K.steelD : 0x8a7a66, 2); M.gantry = [hw * 0.1, -14, hw * 0.5, 12]; }
    if (s >= 8) P.pad(-hw * 0.02 + 13, -U + 48, 8); if (s >= 7) saw(-hw + 6, -U + 86, lw, 28, 10, K.roofR);
    lots(P, -hw, -U, hw, D, 40 + s * 14, (o.seed | 0) + 11); P.trees(10 + s * 3, -P.W2 - 6, -P.U - 6, P.W2 + 6, P.D + 6, 53 + s, 0, 3.6); M.road = [-hw, D - 9, hw, D - 9];
  };

  // a building site: the pit, the foundation, the walls in their scaffold; its crane turns (06p_rework.js)
  PL.site = function (P, s, M) {
    patch(P, 36, 30, 0xb09468, 71); P.road([-34, 20, 34, 20], 6, { col: 0xa08a62, rim: -1, dash: false }); P.fence(-32, -27, 32, 27, 6);
    if (s === 0) { P.rect(-16, -14, 30, 24, 0x8b7149, 0); P.rect(-14, -12, 28, 22, 0x7a6240, 0); } else { P.flat(0, -2, 34, 26, 1.5, K.conc2); for (let x = -14; x <= 14; x += 7) for (let y = -11; y <= 7; y += 6) P.rect(x - 0.8, y - 0.8, 1.6, 1.6, K.navy, 3); }
    if (s >= 2) { P.rect(-15, -13, 30, 22, (u, v) => u < -12.5 || u > 12.5 || v < -10.5 || v > 6.5 || Math.abs(u) < 1.2 ? 0xd8d6cf : 0xaeb1b0, (u, v) => u < -12.5 || u > 12.5 || v < -10.5 || v > 6.5 || Math.abs(u) < 1.2 ? 5 : 1.5); }
    if (s >= 3) { P.flat(-7, -2, 15, 20, 8, K.steelL); P.rect(1, -12, 13, 20, (u, v) => Math.floor(v + 40) % 4 ? 0xb98a56 : 0x8d6640, 6); }
    P.boxes(-28, 11, 2, 1, 3); P.truck(22, 12, 0.2, K.yel, 11); P.disc(-25, -12, 4, 0xc7b27e, 3); P.disc(-21, -16, 3, 0xb09a68, 2.5); M.crane = [20, -14];
  };

  // ---------------------------------------------------------------- jamming tower (after Krasucha): masts under nets
  PL.cloak = function (P, s, M) {
    const R = P.W2 - 6; patch(P, R * 0.9, R * 0.8, 0x93945f, 61);
    const net = (x, y, w, h) => P.rect(x - w / 2, y - h / 2, w, h, (u, v) => { const n = noise(u * 0.22, v * 0.22, 8); return hash(u, v, 5) < 0.06 ? K.navy : n > 0.62 ? K.oliveL : n > 0.4 ? K.olive : K.oliveD; }, (u, v) => 6 + 2 * Math.sin(u * 0.4) * Math.sin(v * 0.4));
    net(-21, 10, 24, 18); net(20, 14, 22, 16); P.truck(-2, 30, 0, K.olive, 15); P.disc(0, -8, 11, K.conc, 2); P.rect(-4, -12, 8, 8, K.steelD, 26); P.rect(-1.5, -9.5, 3, 3, OWNER, 34); for (const a of [0.8, 2.36, 3.9, 5.5]) P.line(0, -8, Math.cos(a) * 22, -8 + Math.sin(a) * 22, 0.8, 0x7a7d8c, 1);
    for (const q of [[-26, -18], [26, -16]]) { P.disc(q[0], q[1], 4, K.conc, 2); P.rect(q[0] - 1, q[1] - 1, 2, 2, K.white, 14); P.rect(q[0] - 3.5, q[1] - 0.5, 7, 1, K.steelD, 12); }
    M.wave = [0, -8]; P.trees(24, -P.W2, -P.U, P.W2, P.D, 5, 0, 4);
  };

  // Towns (25.12.2026, Lenno: «the round old town is bad, the pictures are only the style»; then: «work it into
  // the land, not always the same»): streets on a grid that turns and bends with the land (along the shore, the
  // river, the contours, else as it happens), its rows shifted against each other, blocks of houses round courts,
  // quarters that differ, nothing on steep ground or in the water, the open ground in the land's own colour.
  // s 0..13 as G.PixArt.cstage. o.type: 0 green, 1 desert, 2 snow; o.R: its reach in art pixels; o.land: its site
  // (G.PixMap.townSite): { wet: { R, m }, H: { n, d, h }, col }.
  // The turn a (radians) and the bend k (radians per picture pixel) of a town of reach R there
  function lieOf(land, R, rs, T) {
    const q = land && land.wet, H = land && land.H, r0 = rs(), r1 = rs(), kMax = 0.3 / R, lim = (v) => Math.max(-kMax, Math.min(kMax, v));
    const fit = (P) => {   // the main direction of points [x, y, weight] and how it bends; null: none
      let w = 0, x = 0, y = 0; for (const p of P) { w += p[2]; x += p[0] * p[2]; y += p[1] * p[2]; } if (!w) return null; x /= w; y /= w;
      let a = 0, b = 0, c = 0; for (const p of P) { const u = p[0] - x, v = p[1] - y; a += u * u * p[2]; b += u * v * p[2]; c += v * v * p[2]; }
      const e = Math.hypot(a - c, 2 * b) / (a + c || 1); if (e < 0.35) return null;
      const t = 0.5 * Math.atan2(2 * b, a - c), C = Math.cos(t), S = Math.sin(t); let s4 = 0, s2 = 0, s0 = 0, n2 = 0, n0 = 0;
      for (const p of P) { const u = p[0] * C + p[1] * S, v = -p[0] * S + p[1] * C, g = p[2]; s0 += g; s2 += u * u * g; s4 += u * u * u * u * g; n0 += v * g; n2 += v * u * u * g; }
      const D = s4 * s0 - s2 * s2; return [t, D > 1 ? 2 * (n2 * s0 - n0 * s2) / D / O.SP : 0];
    };
    if (q) {
      const P = [], n = 2 * q.R + 1, m = Math.min(q.R - 1, Math.round(R / O.SP * 1.15)); let sea = 0, all = 0;
      for (let v = -m; v <= m; v++) for (let u = -m; u <= m; u++) { const d = u * u + v * v; if (d > m * m) continue; all++; const i = (v + q.R) * n + u + q.R; if (!q.m[i]) continue; sea++; if (!q.m[i - 1] || !q.m[i + 1] || !q.m[i - n] || !q.m[i + n]) P.push([u, v, 1.2 - Math.sqrt(d) / m]); }
      const f = P.length > 14 && fit(P); if (f) return { a: f[0], k: lim(f[1]) };
    }
    if (H) {   // the contours: across the way it falls
      let a = 0, b = 0, c = 0, n = 0; const w = 2 * H.n + 1;
      for (let j = 1; j < w - 1; j++) for (let i = 1; i < w - 1; i++) { const x = H.h[j * w + i + 1] - H.h[j * w + i - 1], y = H.h[(j + 1) * w + i] - H.h[(j - 1) * w + i]; a += x * x; b += x * y; c += y * y; n++; }
      if (Math.sqrt((a + c) / n) > O.STEEP * 0.3 && Math.hypot(a - c, 2 * b) > 0.3 * (a + c)) return { a: 0.5 * Math.atan2(2 * b, a - c) + Math.PI / 2, k: (r1 - 0.5) * kMax };
    }
    return { a: (r0 - 0.5) * (T === 1 ? 1 : 1.3), k: (r1 < 0.3 ? 0 : (r1 - 0.65) * 2.4) * kMax };
  }
  O.STEEP = 260;   // metres over 8 art pixels
  function city(s, o) {
    const T = o.type | 0, R = Math.round((o.R || 20) * O.SP), P = o.rim ? null : new O.P(2 * (R + 12), 2 * (R + 12)), M = { kind: 'city', s: s, cars: [], smoke: [] }, seed = o.seed | 0; let r = rng(97 + s * 7 + T * 131 + seed * 17); const rs = rng(11 + T * 31 + seed * 57), mid = o.mid === undefined ? 2 : o.mid, land = o.land, wet = land && land.wet, H = land && land.H;
    const wetAt = (x, y) => { if (!wet) return false; const u = Math.floor(x / O.SP), v = Math.floor(y / O.SP), q = wet.R; return u < -q || v < -q || u > q || v > q || !!wet.m[(v + q) * (2 * q + 1) + u + q]; };
    if (wet && P) for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (wetAt(x - P.cx, y - P.cy)) P.occ[y * P.w + x] = 2;
    // its lie: a point u along and v across the main street → the picture; the turn there
    const L0 = lieOf(land, R, rs, T), kp = Math.abs(L0.k) < 1e-6 ? 1e-6 : L0.k, ca = Math.cos(L0.a), sa = Math.sin(L0.a);
    const F = (u, v) => { const S = Math.sin(kp * u), C = Math.cos(kp * u), x = S / kp - v * S, y = (1 - C) / kp + v * C; return [x * ca - y * sa, x * sa + y * ca]; }, turn = (u) => L0.a + kp * u;
    // how steep the land is there, and what is too steep here
    const steep = (x, y) => { if (!H) return 0; const w = 2 * H.n + 1, i = Math.max(1, Math.min(w - 2, Math.round(x / O.SP / H.d) + H.n)), j = Math.max(1, Math.min(w - 2, Math.round(y / O.SP / H.d) + H.n)); return Math.hypot(H.h[j * w + i + 1] - H.h[j * w + i - 1], H.h[(j + 1) * w + i] - H.h[(j - 1) * w + i]); };
    let cliff = O.STEEP; if (H) { const l = []; for (let y = -R; y <= R; y += 12) for (let x = -R; x <= R; x += 12) l.push(steep(x, y)); l.sort((a, b) => a - b); cliff = Math.max(cliff, l[Math.floor(l.length * 0.6)]); }
    // the ground: grass, sand or snow, half of it the colour the land has there
    const lc = land && land.col >= 0 ? land.col : -1, near1 = (c, k) => lc < 0 ? c : mix(c, lc, k), gr = G0[T].map((c) => near1(c, 0.74)), out = G0[T].map((c) => near1(c, 0.86));
    if (P) { P.lc = lc; treesOf(P, land); }
    const pav = [0xcfcabb, 0xe2d2ac, 0xd5dbe5][T], pave2 = tone(pav, -0.07), lane = T === 1 ? 0xb99f74 : s < 5 ? 0x9a9488 : K.asph, main = s < 4 ? (T === 1 ? 0xa58d66 : 0x7d7a78) : K.asph, pt = (x, y) => [P.X(x, y) - P.cx, P.Y(x, y) - P.cy];
    const strip = (q, w, c, oc) => { for (let i = 0; i + 3 < q.length; i += 2) { P.line(q[i], q[i + 1], q[i + 2], q[i + 3], w, c, 0, oc); if (i + 5 < q.length) P.disc(q[i + 2], q[i + 3], w / 2, c, 0, oc); } };
    // a way out of the middle, f(t) its points: how far it goes before the open water; a river up to 44 wide it crosses
    const goes = (f, t1) => { const d = t1 < 0 ? -2 : 2; let dry = 0, run = 0; for (let t = 0; Math.abs(t) <= Math.abs(t1); t += d) { const q = f(t); if (Math.hypot(q[0], q[1]) > R - 1) break; if (wetAt(q[0], q[1])) { run += 2; if (run > 44) break; } else { dry = t; run = 0; } } return dry; };
    const bridge = (q, w) => { for (let i = 0; i + 3 < q.length; i += 2) { const x = (q[i] + q[i + 2]) / 2, y = (q[i + 1] + q[i + 3]) / 2; if (wetAt(x, y)) { P.line(q[i], q[i + 1], q[i + 2], q[i + 3], w + 4, 0xd8d3c6, 2.6, { occ: 1 }); } } };
    const tint4 = Math.floor(hash(seed, 3, 77) * 4), way4 = Math.floor(hash(seed, 5, 78) * 5);   // its roofs; what it lives from: 0 mixed, 1 works, 2 green, 3 dense, 4 markets and halls
    const roofs = T === 2 ? [0xeef3f9, 0xe1e8f2, 0xf6f9fc, 0xc25a42, 0xd9e2ee] : [[K.roofR, K.roofO, K.roofR, K.roofB, K.roofO, K.roofS], [0xb5533a, 0x9c4a38, 0xc46a48, K.roofB, 0xa85a40, 0x7c4a3c], [K.roofS, 0x6b7487, 0x4c566c, K.roofB, 0x7d8596, K.roofR], [0xcf7a4a, 0xd98f5c, K.roofO, 0xb9694a, 0x8d7a5e, K.roofR]][tint4], clay = [0xe3bf90, 0xd9ac7a, 0xeedbb8, 0xe8cfa6], pick = (l) => l[Math.floor(r() * l.length)];
    // how far the town reaches in a direction: uneven, longer along its roads; the same shape at every size
    const p1 = rs() * TAU, p2 = rs() * TAU, p3 = rs() * TAU, el = 0.03 + rs() * 0.17, reach = (x, y) => { const a = Math.atan2(y, x); return (R - 6) * ((s < 7 ? 0.8 : 0.88) * (0.9 + 0.05 * mid) + el * Math.cos(a * 2) + 0.05 * Math.sin(a * 2 + p1) + 0.1 * Math.sin(a * 3 + p2) + 0.06 * Math.sin(a * 5 + p3)); };
    if (o.rim && o.rim !== 'fein' && s < 2) return [[1, 0], [0, 1], [-1, 0], [0, -1]].map((q) => Math.min(R - 2, Math.round(reach(q[0] * ca + q[1] * sa, q[1] * ca - q[0] * sa))));
    let homes = 0; const home = (x, y, w, h, an, z) => { homes++; if (T === 1) P.clay(x, y, w, h, an, pick(clay), r()); else { P.house(x, y, w, h, an, homes % 17 === 9 ? OWNER : pick(roofs), z || 3.6); if (homes % 11 === 3) M.smoke.push(pt(x, y)); } };
    const field = (x, y, w, h, an, k) => P.at(x, y, an, () => P.rect(-w / 2, -h / 2, w, h, (u, v) => (P.pa = Math.min(w / 2 - Math.abs(u), h / 2 - Math.abs(v)) < 1.5 ? 120 : 215, Math.floor(v + 80) % 3) ? near1([0xd9c35a, 0x9cb84c, 0xc2a262][k % 3], 0.35) : near1([0xc7ac48, 0x84a640, 0xab8a4d][k % 3], 0.35), 0, { occ: 1 }));
    // the house of worship: a church, a mosque
    const holy = (x0, y0, k) => {
      if (T === 1) { const b = 11 * k; P.flat(x0, y0, 2 * b, 2 * b, 5, K.white); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (s > 1) { P.disc(x0 + i * b, y0 + j * b, 1.9, K.white, 16); P.disc(x0 + i * b, y0 + j * b, 1.3, 0x2f9c97, 18); } P.dome(x0, y0, 5.6 * k, 7, 0xf0b832); return; }
      const c = T === 2 ? 0x5aa0a8 : s >= 4 ? K.roofT : K.roofS; P.gable(x0, y0, 27 * k, 9 * k, 7, c); P.at(x0 + 3 * k, y0, Math.PI / 2, () => P.gable(0, 0, 19 * k, 8 * k, 7.5, c)); for (const sd of s >= 4 ? [-1, 1] : [0]) P.hip(x0 - 13.5 * k, y0 + sd * 3.6 * k, 5.6 * k, 5.6 * k, 15, s >= 4 ? K.roofS : c);
    };

    if (s < 2) {   // a hamlet, a village: a road that bends, a lane off it to one side, farms along them
      const sg = rs() < 0.5 ? -1 : 1, lt = (rs() - 0.5) * 26, hx = (rs() < 0.5 ? -1 : 1) * 14, bn = 3 + rs() * 5, bend = (t) => Math.sin(t * 0.045 + p1) * bn - Math.sin(p1) * bn, L = (R - 2) * (0.84 + 0.08 * mid), rd = { dash: false, col: near1(T === 1 ? 0xb99f74 : 0xb9a57f, 0.25), rim: -1 };
      if (o.rim === 'fein') {   // (the Steam version: the ground of its farms along both roads, and the roads)
        const w0 = (u, v) => [u * ca - v * sa, u * sa + v * ca], g1 = (t) => w0(t, bend(t)), g2 = (t) => w0(lt + bend(t) * 0.6, bend(lt) + sg * t), a = goes(g1, -L), b = goes(g1, L), c = s > 0 || rs() < 0.5 ? goes(g2, s ? L : L * 0.6) : 0, out2 = { q: [], s: [] };
        for (const [f, x0, x1] of c > 12 ? [[g1, a, b], [g2, 0, c]] : [[g1, a, b]]) { const l = []; for (let i = 0; i <= 18; i++) l.push(...f(x0 + (x1 - x0) * i / 18)); out2.s.push(l); for (let i = 0; i < 34; i += 6) { const X = l[i + 6] - l[i], Y = l[i + 7] - l[i + 1], d = Math.hypot(X, Y) || 1, h = 17, nx = -Y / d * h, ny = X / d * h; out2.q.push([l[i] + nx, l[i + 1] + ny, l[i + 6] + nx, l[i + 7] + ny, l[i + 6] - nx, l[i + 7] - ny, l[i] - nx, l[i + 1] - ny]); } }
        return out2;
      }
      P.disc(0, 0, R, (dx, dy, d) => { const e = d / (reach(dx * ca + dy * sa, dy * ca - dx * sa) * 1.05 + 1) + (noise(dx * 0.09 + 60, dy * 0.09 + 60, 7) - 0.5) * 0.5; if (e > 0.98) return -1; if (land) return -1; P.pa = e < 0.3 ? 225 : Math.round(225 * (0.98 - e) / 0.68); return (e > 0.55 ? out : gr)[noise(dx * 0.07 + 40, dy * 0.07 + 40, 12) > 0.6 ? 1 : hash(dx, dy, 8) < 0.03 ? 2 : 0]; }, 0);
      const W0 = (u, v) => [u * ca - v * sa, u * sa + v * ca], f1 = (t) => W0(t, bend(t)), f2 = (t) => W0(lt + bend(t) * 0.6, bend(lt) + sg * t);
      const way = (f, a, b, w) => { const q = []; for (let i = 0; i <= 18; i++) q.push(...f(a + (b - a) * i / 18)); bridge(q, w); P.road(q, w, rd); };
      const a0 = goes(f1, -L), a1 = goes(f1, L), b1 = s > 0 || rs() < 0.5 ? goes(f2, s ? L : L * 0.6) : 0; way(f1, a0, a1, 5); if (b1 > 12) way(f2, 0, b1, 4);
      P.at(0, 0, L0.a, () => {
        const k = 0.5 + s * 0.1, hy = bend(hx) - sg * 13; if (P.free(hx, hy, 24 * k, 20 * k, 0, 0)) { P.take(hx, hy, 24 * k + 3, 20 * k, 0); holy(hx, hy, k); }
        const row = (x, y, an, sd) => { const w = 11 + Math.floor(r() * 4), nx = -Math.sin(an) * sd, ny = Math.cos(an) * sd, back = 9 + (r() < 0.25 ? 3 + r() * 4 : 0), X = x + nx * back, Y = y + ny * back, a2 = an + (r() < 0.25 ? Math.PI / 2 : 0) + (r() - 0.5) * 0.24; if (Math.hypot(X, Y) > reach(X, Y) || steep(...W0(X, Y)) > cliff * 1.2 || !P.free(X, Y, w, 9, a2, 0.4)) return; P.take(X, Y, w, 9, a2); home(X, Y, w, 9, a2, 4.4); if (r() < 0.45 && P.free(X + nx * 9, Y + ny * 9, 7, 6, an, 0.4)) { P.take(X + nx * 9, Y + ny * 9, 7, 6, an); home(X + nx * 9, Y + ny * 9, 6, 5, an, 2.6); } };
        const st = s ? 14 : 16; for (let t = a0 + 8; t < a1 - 6; t += st) for (const sd of [-1, 1]) if (r() < (s ? 0.96 : 0.8)) row(t + r() * 4, bend(t), Math.atan(Math.cos(t * 0.045 + p1) * 0.045 * bn), sd);
        for (let t = 18; t < b1 - 4; t += 13) for (const sd of [-1, 1]) row(lt + bend(t) * 0.6, bend(lt) + sg * t, Math.PI / 2, sd);
        for (let i = 0, n = 0; i < 90 && n < 7 && T !== 2; i++) { const a = r() * TAU, d = R * (0.35 + r() * 0.5), x = Math.cos(a) * d, y = Math.sin(a) * d; if (P.free(x, y, 19, 13, 0.1, 0.5) && Math.hypot(x, y) + 11 < R && steep(...W0(x, y)) <= cliff) { P.take(x, y, 19, 13, 0.1); field(x, y, 19, 13, 0.1, i); n++; } }
      });
      if (land) wild(2.2); else P.trees(T === 1 ? 16 : 34 + s * 20, -R * 0.9, -R * 0.9, R * 0.9, R * 0.9, 5 + s + seed, T, T === 1 ? 4 : 3.5); return end();
    }

    // the lines of the grid: from the main street out, each block another width; every third street is a wide one
    const lines = (off) => { const l = [{ p: off, w: s < 4 ? 7 : 9 }]; for (const sd of [-1, 1]) { let x = off, i = 0, w0 = l[0].w; while (Math.abs(x) < R + 30 && i < 12) { i++; const w = i % 3 === 0 && s >= 5 ? 8 : T === 1 && i % 2 ? 4 : 5, b = (T === 1 ? 25 : 28) + Math.floor(rs() * 4) * (T === 1 ? 4 : 5); x += sd * (w0 / 2 + b + w / 2); w0 = w; l.push({ p: Math.round(x), w: w }); } } return l.sort((a, b) => a.p - b.p); };
    const LX = lines(Math.round((rs() - 0.5) * 12)), LY = lines(Math.round((rs() - 0.5) * 12)), B = [], mx = LX.reduce((a, b) => Math.abs(b.p) < Math.abs(a.p) ? b : a), my = LY.reduce((a, b) => Math.abs(b.p) < Math.abs(a.p) ? b : a);
    // every row shifts its cross streets a little; only the main street and now and then a second one run through
    const ROW = LY.map((q, j) => LX.map((l) => l === mx || (l.w > 6 && j % 2) ? l : { p: l.p + Math.round((hash(l.p, j, 40 + seed) - 0.5) * (T === 1 ? 14 : 18)), w: l.w }));
    const wetPart = (x0, y0, x1, y1) => { let n = 0, m = 0; if (wet) for (let v = y0; v <= y1; v += 4) for (let u = x0; u <= x1; u += 4) { const q = F(u, v); n++; if (wetAt(q[0], q[1])) m++; } return n ? m / n : 0; };
    for (let j = 0; j + 1 < LY.length; j++) for (let i = 0; i + 1 < LX.length; i++) {
      const X = ROW[j], x0 = Math.round(X[i].p + X[i].w / 2), x1 = Math.round(X[i + 1].p - X[i + 1].w / 2), y0 = Math.round(LY[j].p + LY[j].w / 2), y1 = Math.round(LY[j + 1].p - LY[j + 1].w / 2), x = (x0 + x1) / 2, y = (y0 + y1) / 2, m = F(x, y), d = Math.hypot(m[0], m[1]), t = d / reach(x, y);
      let far = 0; for (const u of [x0, x1]) for (const v of [y0, y1]) { const q = F(u, v); far = Math.max(far, Math.hypot(q[0], q[1])); }
      if (far > R - 5 || t > 1 || (t > 0.32 && steep(m[0], m[1]) > cliff * (1.5 - 0.5 * t))) continue;
      const wp = wetPart(x0, y0, x1, y1); if (wp > 0.3) continue;
      B.push({ x0: x0, y0: y0, x1: x1, y1: y1, x: x, y: y, d: d, t: t, i: i, j: j, k: wp > 0 ? 'shore' : '', wet: wp > 0 });
    }
    // now and then two blocks grown together: no street between them
    for (let i = 0; i < B.length; i++) { const b = B[i], q = B[i + 1]; if (!q || q.j !== b.j || q.i !== b.i + 1 || b.wet || q.wet || ROW[b.j][q.i].w > 5 || ROW[b.j][q.i].p === mx.p || rs() > 0.3 || s < 3) continue; b.x1 = q.x1; b.x = (b.x0 + b.x1) / 2; b.t = Math.min(b.t, q.t); b.d = Math.min(b.d, q.d); b.i2 = q.i; B.splice(i + 1, 1); }
    if (!B.length) B.push({ x0: -14, y0: -14, x1: 14, y1: 14, x: 0, y: 0, d: 0, t: 0, i: Math.max(0, LX.indexOf(mx) - 1), j: Math.max(0, LY.indexOf(my) - 1), k: '' });
    // no block of its own out in the land: what hangs together with the middle, or lies on a main street
    { const q = [B.reduce((a, b) => b.d < a.d ? b : a)], seen = new Set(q); for (const b of B) if (!b.wet && (Math.abs(b.y - my.p) < (b.y1 - b.y0) / 2 + 9 && Math.abs(b.x) < R * 0.6)) { if (!seen.has(b)) { seen.add(b); q.push(b); } }
      while (q.length) { const b = q.pop(); for (const c of B) if (!seen.has(c) && c.x0 < b.x1 + 12 && c.x1 > b.x0 - 12 && c.y0 < b.y1 + 12 && c.y1 > b.y0 - 12) { seen.add(c); q.push(c); } }
      for (let i = B.length - 1; i >= 0; i--) if (!seen.has(B[i])) B.splice(i, 1); }
    // where the last house stands to the east, south, west and north, near the middle's row and column: there the
    // tracks of the station begin (O.rim)
    const rim = [14, 14, 14, 14]; for (const b of B) { let X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9; for (const u of [b.x0, b.x, b.x1]) for (const v of [b.y0, b.y1]) { const q = F(u, v); X0 = Math.min(X0, q[0]); X1 = Math.max(X1, q[0]); Y0 = Math.min(Y0, q[1]); Y1 = Math.max(Y1, q[1]); } if (Y1 > -58 && Y0 < 34) { rim[0] = Math.max(rim[0], Math.ceil(X1) + 6); rim[2] = Math.max(rim[2], 6 - Math.floor(X0)); } if (X1 > -58 && X0 < 34) { rim[1] = Math.max(rim[1], Math.ceil(Y1) + 6); rim[3] = Math.max(rim[3], 6 - Math.floor(Y0)); } }
    if (o.rim && o.rim !== 'fein') return rim;
    const blockAt = (u, v) => B.some((b) => u > b.x0 - 5 && u < b.x1 + 5 && v > b.y0 - 5 && v < b.y1 + 5), along = (a, b, v) => { const q = [], n = Math.max(1, Math.ceil(Math.abs(b - a) / 9)); for (let i = 0; i <= n; i++) q.push(...F(a + (b - a) * i / n, v)); return q; };
    // the land frays round the blocks, from the town's green to its own colour
    if (!o.rim) for (const b of B) P.at(...F(b.x, b.y), turn(b.x), () => { const hw = (b.x1 - b.x0) / 2 * (1 - kp * b.y), hh = (b.y1 - b.y0) / 2; P.rect(-hw - 19, -hh - 19, 2 * hw + 38, 2 * hh + 38, (u, v) => { const X = Math.floor(P.X(u, v)), Y = Math.floor(P.Y(u, v)), e = Math.max(Math.abs(u) - hw, Math.abs(v) - hh), f = e - noise(X * 0.11, Y * 0.11, 6) * 13; if (e > 4) { if (f > 6) return -1; P.pa = Math.round(165 * Math.min(1, (6 - f) / 12)); if (P.pa < 8) return -1; } else P.pa = 165; return (e > 6 ? out : gr)[noise(X * 0.05 + 40, Y * 0.05 + 40, 12) > 0.64 ? 1 : hash(X, Y, 8) < 0.02 ? 2 : 0]; }, 0, { under: true }); });
    // the two main streets run on into the land, over a river on a bridge, never into the sea; the others as far as
    // the blocks beside them, at the edge often none at all
    let ua = 0, ub = 0, va = 0, vb = 0; for (const b of B) { if (b.y0 - 8 < my.p && b.y1 + 8 > my.p) { ua = Math.min(ua, b.x0); ub = Math.max(ub, b.x1); } if (b.x0 - 8 < mx.p && b.x1 + 8 > mx.p) { va = Math.min(va, b.y0); vb = Math.max(vb, b.y1); } }
    const on = 12 + rs() * 16, fu = (t) => F(t, my.p), fv = (t) => F(mx.p, t); ua = goes(fu, ua - on); ub = goes(fu, ub + on); va = goes(fv, va - on * 0.8); vb = goes(fv, vb + on * 0.6);
    const rimC = T === 1 ? 0xcdb488 : 0xb9b7b0, WU = along(ua, ub, my.p), WV = []; for (let i = 0; i <= 24; i++) WV.push(...fv(va + (vb - va) * i / 24));
    const segs = []; for (const b of B) {
      const X = ROW[b.j], xa = X[b.i], xb = X[(b.i2 || b.i) + 1], ya = LY[b.j], yb = LY[b.j + 1];
      for (const [q, v, u1, v1, k] of [[xa, 1, xa.p - 6, b.y, 0], [xb, 1, xb.p + 6, b.y, 1], [ya, 0, b.x, ya.p - 6, 2], [yb, 0, b.x, yb.p + 6, 3]]) {
        if (q === mx || q === my) continue; if (b.t > 0.45 && !blockAt(u1, v1) && hash(b.i * 9 + k, b.j, seed) < 0.72) continue;
        const e0 = v ? ya.p : xa.p, e1 = v ? yb.p : xb.p; let run = 0, most = 0; for (let t = e0; t < e1; t += 2) { const p = v ? F(q.p, t) : F(t, q.p); run = wetAt(p[0], p[1]) ? run + 2 : 0; most = Math.max(most, run); }
        if (most > 18) continue;   // (over a river, not out into a lake)
        segs.push([q, v ? [...F(q.p, ya.p), ...F(q.p, yb.p)] : along(xa.p, xb.p, q.p), v, e0, e1]);
      }
    }
    if (o.rim === 'fein') return { s: [WU, WV].concat(segs.map((q) => q[1])), q: B.map((b) => { const m = (b.x0 + b.x1) / 2, q = []; for (const [u, v] of [[b.x0, b.y0], [m, b.y0], [b.x1, b.y0], [b.x1, b.y1], [m, b.y1], [b.x0, b.y1]]) q.push(...F(u, v)); return q; }) };   // (the Steam version: its blocks and streets)
    bridge(WU, my.w); bridge(WV, mx.w);
    strip(WU, my.w + 2, rimC, { occ: 1 }); strip(WV, mx.w + 2, rimC, { occ: 1 }); for (const q of segs) strip(q[1], q[0].w + 2, rimC, { occ: 1 });
    strip(WU, my.w, main); strip(WV, mx.w, main); for (const q of segs) strip(q[1], q[0].w, q[0].w > 6 ? main : lane);
    // the marks of the wide streets, not on the crossings
    const cu = []; for (const j of [LY.indexOf(my) - 1, LY.indexOf(my)]) if (ROW[j]) for (const l of ROW[j]) cu.push(l.p); const cv = LY.map((l) => l.p);
    const marks = (f, a, b, no) => { for (let t = Math.ceil(a / 6) * 6; t + 3 < b; t += 6) { if (no.some((c) => Math.abs(t + 1.5 - c) < 6.5)) continue; const p = f(t), q = f(t + 3); P.line(p[0], p[1], q[0], q[1], 1.1, K.white, 0); } };
    if (s >= 4) { marks(fu, ua, ub, cu); marks(fv, va, vb, cv); }
    // cars only where a town is large enough for traffic (Lenno: «small towns need no cars»)
    M.main = { way: WU, w: my.w };   // (its fire brigade needs a street all the same: src/06y_leben.js)
    if (s >= 6) { M.cars.push({ way: WU, w: my.w }, { way: WV, w: mx.w }); if (s >= 9) for (const l of LY) if (l !== my && l.w > 6) { let a = 1e9, b = -1e9; for (const q of segs) if (q[0] === l) { a = Math.min(a, q[3]); b = Math.max(b, q[4]); } if (b - a > 60 && !wetPart(a, l.p, b, l.p)) M.cars.push({ way: along(a, b, l.p), w: l.w }); } }

    // what each block is: the square first, then the great things, the quarter of high houses, the works, the gardens
    B.sort((a, b) => a.d - b.d); const free = (f) => B.filter((b) => !b.k && !b.wet && (!f || f(b))), W = (b) => b.x1 - b.x0, Hh = (b) => b.y1 - b.y0;
    const dice = (q) => (b) => hash(Math.round(b.x / 9), Math.round(b.y / 9), seed + q);
    const give = (k, n, f, by) => { const l = free(f); if (by) l.sort((a, b) => by(a) - by(b)); for (let i = 0; i < n && i < l.length; i++) l[i].k = k; };
    B[0].k = 'square'; const HI = [0, 0, 0, 0, 1, 3, 5, 7, 9, 11, 14, 17, 20, 24, 28];   // (27.12.2026: high-rises from level 9 on, a real centre at 20; before, small towns had as many as large ones)
    const qa = rs() * TAU, qx = Math.cos(qa) * R * (s < 9 ? 0.26 : 0.16), qy = Math.sin(qa) * R * (s < 9 ? 0.26 : 0.16), wa = qa + 2.4, near = (x, y) => (b) => Math.hypot(b.x - x, b.y - y);
    give('high', Math.min(Math.round(B.length * (s < 9 ? 0.4 : 0.52)), Math.round(HI[s] + (HI[s + 1] - HI[s]) * mid / 3)), null, near(qx, qy));
    if (s >= 6) give('stadium', 1, (b) => b.t > 0.4 && W(b) >= 30 && Hh(b) >= 26, dice(1));
    if (s >= 5 && hash(seed, 7, 79) < 0.45) give('castle', 1, (b) => b.t > 0.15 && b.t < 0.7 && W(b) >= 26 && Hh(b) >= 26, dice(2));
    if (s >= 8 && hash(seed, 8, 80) < 0.7) give('fair', 1, (b) => b.t > 0.45, dice(3));
    if (s >= 3) give('park', 1 + (s >= 9) + (s >= 12) + (way4 === 2 ? 1 + (s >= 7) : 0), (b) => b.t > 0.2, dice(4));
    if (s >= 4) give('works', 1 + (s >= 9) + (way4 === 1 ? 1 + (s >= 6) + (s >= 9) : 0), (b) => b.t > 0.5, near(Math.cos(wa) * R, Math.sin(wa) * R));
    if (s >= 5) give('clinic', 1, (b) => b.t > 0.25, dice(5));
    if (s >= 4) give('market', 1, (b) => b.t < 0.75 && W(b) * Hh(b) < 1100, dice(6));
    if (s >= 3) give('school', 1 + (s >= 8), (b) => b.t > 0.25 && W(b) >= 24, dice(7));
    if (s >= 8) give('mall', 1 + (way4 === 4 && s >= 10), (b) => b.t > 0.4 && W(b) >= 26, dice(8));
    if (s >= 3 && s < 8 && T !== 1) give('graves', 1, (b) => b.t > 0.5, dice(9));
    if (s >= 3 && s < 7 && T !== 2) give('plots', 1 + (way4 === 2), (b) => b.t > 0.6, dice(10));
    if (T === 1 && s >= 6) give('sun', 1, (b) => b.t > 0.6, dice(11));
    for (const b of B) if (!b.k) b.k = b.t < (s < 3 ? 0.45 : s < 4 ? 0.6 : s < 8 ? 0.8 : 0.92) + (way4 === 3 ? 0.15 : way4 === 2 ? -0.12 : 0) ? 'court' : 'gardens';

    const hT = [0, 0, 0, 0, 17, 27, 31, 35, 39, 43, 47, 51, 56, 62][s]; let made = 0;
    const sk = T === 1 ? [0x5fa7b8, 0xe2c48e, 0xc99a55, 0x4d8f9c, 0xf0dfba, 0xb88a4a] : T === 2 ? [0x5c8fb4, 0x3f6788, 0x86aac4, 0xb9c8d6, 0x4c7f8f, 0x6d7f9a] : [0x5b9cc4, 0x35608a, 0x4aa0a2, 0xd3dbe0, 0xb58a5e, 0x47566f];
    // how high a tower at (x, y) of the picture may be: highest in the middle of the high quarter, its shadow inside the picture
    const zAt = (X, Y) => { const e = pt(X, Y), q = F(qx, qy), d = Math.hypot(e[0] - q[0], e[1] - q[1]) / R; return Math.max(9, Math.min(hT * Math.max(0.34, 1.08 - d * 1.25), P.w / 2 - e[0] - 8, P.h / 2 - e[1] - 8)); };
    const row = (x0, x1, y, dp, gap, an) => {   // houses side by side along a street, x from x0 to x1 in the row's frame
      let x = x0; while (x1 - x > 5) { let w = 8 + Math.floor(r() * 5); if (x1 - x - w < 6) w = x1 - x; if (gap && r() < 0.1) { x += w; continue; } P.at(x + w / 2, y, 0, () => home(0, 0, w - (gap ? 1.5 : 0.4), dp, 0, 4 + r() * 1.5)); x += w + (gap ? 1 + r() * 2 : 0); } void an;
    };
    for (const b of B) {
      r = rng(1 + Math.floor(hash(Math.round(b.x / 9), Math.round(b.y / 9), seed + 21) * 1e6));   // (its houses stay when the town grows)
      // its ground as wide as the streets leave it, its houses in the turn the town has there
      { const q = along(b.x0, b.x1, b.y0), e = along(b.x1, b.x0, b.y1), grn = b.wet || b.k === 'graves' || b.k === 'plots' || b.k === 'school' || b.k === 'park' || b.k === 'gardens' || b.k === 'fair'; P.poly(q.concat(e), (u, v) => grn ? (P.pa = b.k === 'graves' || b.k === 'park' ? 215 : 165, gr)[noise(u * 0.1 + 50, v * 0.1 + 50, 5) > 0.6 ? 1 : 0] : hash(u + 500, v + 500, 6) < 0.05 ? pave2 : pav, 0, { occ: b.wet ? 0 : 1 }); }
      { const hw = Math.floor((b.x1 - b.x0) / 2 * (1 - kp * b.y)); b.x0 = Math.round(b.x) - hw; b.x1 = Math.round(b.x) + hw; }
      const w = W(b), h = Hh(b), x = b.x, y = b.y;
      if (b.wet) { P.trees(0, 0, 0, 0, 0, 1); for (let i = 0; i < 26; i++) { const q = F(b.x0 + 5 + r() * (w - 10), b.y0 + 5 + r() * (h - 10)), a = turn(b.x); if (P.free(q[0], q[1], 10, 8, a, 1.5)) { if (r() < 0.3) { P.tree(q[0], q[1], 3.2, T); P.take(q[0], q[1], 5, 5, 0); continue; } P.take(q[0], q[1], 10, 8, a); home(q[0], q[1], 10, 8, a); } } continue; }
      P.at(...F(b.x, b.y), turn(b.x), () => P.at(-b.x, -b.y, 0, () => fill(b, w, h, x, y)));
    }
    function fill(b, w, h, x, y) {
      if (b.k === 'square') {
        P.rect(b.x0 + 1, b.y0 + 1, w - 2, h - 2, (u, v) => (Math.floor(u + 400) >> 2) + (Math.floor(v + 400) >> 2) & 1 ? pav : pave2, 0); const k = Math.min(1.35, (Math.min(w, h) - 8) / 24, 0.75 + s * 0.06); holy(x - 1, y - h * 0.08, k);
        if (s >= 4) { P.disc(b.x1 - 6, b.y1 - 6, 3.2, K.white, 1); P.disc(b.x1 - 6, b.y1 - 6, 2.2, K.waterL, 1); M.fountain = pt(b.x1 - 6, b.y1 - 6); } for (const q of [[b.x0 + 4, b.y1 - 4], [b.x0 + 4, b.y0 + 4], [b.x1 - 4, b.y0 + 4]]) P.tree(q[0], q[1], 3, T);
      } else if (b.k === 'park') {
        P.line(b.x0, b.y0 + h * 0.2, b.x1, b.y1 - h * 0.3, 2.4, pav, 0); P.line(b.x0 + w * 0.7, b.y0, b.x0 + w * 0.3, b.y1, 2.4, pav, 0); P.at(x + w * 0.12, y + h * 0.1, 0.3, () => { P.poly(oval(w * 0.24, h * 0.18, 18), T === 1 ? 0xd9c58f : tone(gr[1], -0.1), 0); P.poly(oval(w * 0.21, h * 0.15, 18), T === 2 ? 0xa8d8ea : K.water, 0); }); for (let i = 0; i < 16; i++) { const X = b.x0 + 4 + r() * (w - 8), Y = b.y0 + 4 + r() * (h - 8); if (Math.hypot((X - x - w * 0.12) / (w * 0.3), (Y - y - h * 0.1) / (h * 0.26)) > 1) P.tree(X, Y, 2.8 + r() * 1.4, T); }
      } else if (b.k === 'stadium') {
        const a = Math.min(w / 2 - 2, 20), c = Math.min(h / 2 - 2, 15); P.at(x, y, 0, () => { P.poly(oval(a, c, 28), K.white, 9); P.poly(oval(a - 2.4, c - 2.4, 28), (u, v) => Math.floor((Math.atan2(v, u) + 4) * 6) % 2 ? OWNER : tone(OWNER, 0.2), 6); P.poly(oval(a - 6, c - 5.4, 28), (u) => Math.floor((u + 40) / 3) % 2 ? 0x5fae4c : 0x6dbd57, 0); P.ring(0, 0, 2, 2.8, K.white, 0); P.rect(-0.5, -c + 5.4, 1, 2 * c - 10.8, K.white, 0); });
      } else if (b.k === 'fair') { P.disc(x, y, Math.min(w, h) * 0.4, pav, 0); M.wheel = [...pt(x, y), Math.round(Math.min(w, h) * 0.32)]; for (const q of [[b.x0 + 5, b.y0 + 5], [b.x1 - 5, b.y1 - 5]]) P.cone(q[0], q[1], 4, 3, pick([K.red, OWNER, 0xeab23c])); P.tree(b.x1 - 5, b.y0 + 5, 3, T); P.tree(b.x0 + 5, b.y1 - 5, 3, T);
      } else if (b.k === 'works') {
        const n = h > 34 ? 2 : 1, hh = (h - 5) / n; for (let i = 0; i < n; i++) P.gable(b.x0 + 2 + (w - 13) / 2, b.y0 + 2 + hh * (i + 0.5), w - 13, hh - 3, 7, pick([K.steelD, K.steel, 0x8a7a66, OWNER]), 4); P.chimney(b.x1 - 6, b.y0 + 7, 3, 20, K.roofR); M.smoke.push(pt(b.x1 - 6, b.y0 + 7)); P.truck(b.x1 - 5, b.y1 - 9, Math.PI / 2, K.white, 9); if (h > 26) P.tank(b.x1 - 6, b.y0 + 16, 3.6, 6, K.white);
      } else if (b.k === 'clinic') { P.flat(x, y, w - 8, 11, 9, 0xe9ecea, { rim: K.white }); P.flat(x, y, 11, h - 8, 10, 0xe9ecea, { rim: K.white }); P.pad(x, y, 5.2, 9); for (const q of [[b.x0 + 5, b.y0 + 5], [b.x1 - 5, b.y0 + 5], [b.x0 + 5, b.y1 - 5]]) P.tree(q[0], q[1], 3, T); P.rect(b.x1 - 7, b.y1 - 6, 3, 1, K.red, 0); P.rect(b.x1 - 6, b.y1 - 7, 1, 3, K.red, 0);
      } else if (b.k === 'market') { const cs = [K.red, OWNER, 0xeab23c, 0x2f9c97]; for (let Y = b.y0 + 4; Y < b.y1 - 6; Y += 7) for (let X = b.x0 + 3; X < b.x1 - 6; X += 7) if (r() < 0.86) { const c = pick(cs); P.rect(X, Y, 5, 4.4, (u) => Math.floor(u + 400) % 2 ? c : K.white, 3); }
      } else if (b.k === 'school') {   // two wings, a yard, a playing field
        const v = dice(12)(b) < 0.5 ? -1 : 1, c = T === 1 ? 0xe7cfa4 : pick([0xc98a5e, 0xd8d0bd, 0xb8c0c8]); P.flat(x, y - v * (h / 2 - 6), w - 6, 9, 7, c); P.flat(x - v * (w / 2 - 8), y, 9, h - 8, 6, c); P.rect(x - v * 2 - 8 + (v > 0 ? 4 : -4), y + v * (h * 0.16) - 5, 17, 10, (u, q) => Math.abs(q - y - v * h * 0.16) < 0.6 ? K.white : 0xb5603f, 0); P.tree(x + v * (w / 2 - 5), y + v * (h / 2 - 5), 3, T); P.tree(x + v * (w / 2 - 11), y + v * (h / 2 - 4), 2.6, T);
      } else if (b.k === 'mall') {   // one great roof with its skylights, cars before it
        const hh = h * 0.56; P.flat(x, b.y0 + hh / 2 + 2, w - 5, hh, 8, pick([0xd9d6cd, 0xc3ccd2, 0xcbbfae]), { rim: K.white }); for (let X = b.x0 + 8; X < b.x1 - 8; X += 9) P.rect(X, b.y0 + hh * 0.35, 5, hh * 0.3, K.glass, 8.5); P.rect(x - 4, b.y0 + hh - 1, 8, 3, OWNER, 9); P.rect(b.x0 + 2, b.y0 + hh + 4, w - 4, h - hh - 6, K.asph2, 0); for (let X = b.x0 + 5; X < b.x1 - 4; X += 4) { P.rect(X - 2.2, b.y1 - 8, 0.8, 5.5, K.white, 0); if (r() < 0.7) P.rect(X - 1, b.y1 - 7.6, 2.4, 4.6, pick([K.white, 0x3e6fc4, K.red, K.navy, K.yel]), 1.6); }
      } else if (b.k === 'graves') {   // a churchyard: paths, rows of stones, a chapel, old trees
        P.line(x, b.y0, x, b.y1, 2, pav, 0); P.line(b.x0, y, b.x1, y, 2, pav, 0); for (let Y = b.y0 + 4; Y < b.y1 - 3; Y += 4) for (let X = b.x0 + 4; X < b.x1 - 3; X += 3) if (Math.abs(X - x) > 3 && Math.abs(Y - y) > 3 && r() < 0.6) P.rect(X, Y, 1.4, 1, 0xd2d3ce, 1.2); P.gable(b.x0 + 8, b.y0 + 7, 10, 7, 5, K.roofS); for (const q of [[b.x1 - 5, b.y0 + 5], [b.x1 - 5, b.y1 - 5], [b.x0 + 5, b.y1 - 5]]) P.tree(q[0], q[1], 3.4, T);
      } else if (b.k === 'plots') {   // allotments: beds in strips, a hut on each
        const n = Math.max(2, Math.round(w / 11)), cw = w / n; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const X = b.x0 + cw * i + 1, Y = b.y0 + h / 2 * j + 1, c = near1([0x8fae4a, 0xb99a56, 0x6f9a48, 0xc7b258, 0xa86f4a][Math.floor(r() * 5)], 0.25); P.rect(X, Y, cw - 2, h / 2 - 2, (u) => Math.floor(u + 400) % 3 ? c : tone(c, -0.14), 0); if (r() < 0.6) P.gable(X + cw / 2 - 1, j ? Y + h / 2 - 5 : Y + 3, 5, 4, 2.6, pick(roofs)); else P.tree(X + cw / 2, Y + h / 4, 2.2, T); }
      } else if (b.k === 'castle') {   // the old citadel: walls, corner towers, a keep in the owner's colour
        const a = Math.min(w, h) / 2 - 4, c = T === 1 ? 0xdcc08e : 0xb9b4a8; P.rect(x - a, y - a, 2 * a, 2 * a, tone(c, 0.2), 7); P.rect(x - a + 2.6, y - a + 2.6, 2 * a - 5.2, 2 * a - 5.2, tone(pav, -0.06), 0); for (const i of [-1, 1]) for (const j of [-1, 1]) { P.disc(x + i * a, y + j * a, 3.8, tone(c, 0.3), 11); P.cone(x + i * a, y + j * a, 2.8, 11, T === 1 ? c : K.roofS); } P.hip(x - 2, y - 2, a * 0.95, a * 0.8, 13, OWNER); P.gable(x + a * 0.3, y + a * 0.55, a * 0.9, 5, 6, pick(roofs)); P.rect(x - 2, y + a - 3, 4, 4, K.navy, 4);
      } else if (b.k === 'sun') { P.rect(b.x0, b.y0, w, h, gr[0], 0); for (let Y = b.y0 + 3; Y < b.y1 - 4; Y += 6) for (let X = b.x0 + 2; X < b.x1 - 6; X += 7) P.rect(X, Y, 6, 4, (u, v) => v < Y + 1 ? 0x7fa6e0 : Math.floor(u - X) % 3 === 2 ? 0x24488c : 0x2f5fae, 2);
      } else if (b.k === 'high') {
        // one great tower on a plinth, or two to six close together (as Frankfurt, Manhattan, Dubai): little ground between
        // them, no two alike, the highest in the middle
        const snow = T === 2, one = w < 44 && (made === 0 || r() < 0.3), KS = [0, 0, 1, 2, 3, 4, 5, 6, 7, 8];
        P.rect(b.x0 + 0.5, b.y0 + 0.5, w - 1, h - 1, (u, v) => (Math.floor(u + 400) + Math.floor(v + 400)) % 6 ? pave2 : pav, 0);
        if (one) { const a = Math.min(w - 5, h - 5, 30), z = zAt(x, y) * (made === 0 ? 1.12 : 1); P.flat(x, y, w - 3, h - 3, 5, snow ? 0xdfe7ef : 0xbcc2c6); P.sky(x, y, a, a, z, sk[(made + seed) % sk.length], made === 0 ? (s >= 7 ? 2 : 7) : pick(KS), snow && r() < 0.4); if (made === 0) M.beacon = pt(x, y); made++; return; }
        const nx = Math.max(1, Math.round(w / 19)), ny = Math.max(1, Math.round(h / 21)), cw = (w - 1) / nx, ch = (h - 1) / ny;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const X = b.x0 + 0.5 + cw * (i + 0.5), Y = b.y0 + 0.5 + ch * (j + 0.5), q = r(); made++;
          if (q < 0.1) { P.rect(X - cw / 2 + 1, Y - ch / 2 + 1, cw - 2, ch - 2, gr[1], 0); P.tree(X - 2.5, Y - 1, 3, T); P.tree(X + 2.5, Y + 2, 2.6, T); continue; }
          if (q < 0.34) { P.flat(X, Y, cw - 1.6, ch - 1.6, 8 + r() * 5, snow ? 0xe4ebf2 : pick([0xcfc6b4, 0xb9b2a6, 0xd9d3c6, 0xa9b1b8])); P.rect(X - 2, Y - 2, 3, 2.4, K.steelL, 14); continue; }   // a lower, older house
          P.sky(X, Y, cw - 2 - r() * 1.5, ch - 2 - r() * 1.5, zAt(X, Y) * (0.62 + r() * 0.42), sk[Math.floor(r() * sk.length)], made % 9 === 4 ? 9 : pick(KS), snow && r() < 0.4);
        }
      } else if (b.k === 'court') {
        // houses close along all four streets, trees or a lower house in the court; now and then one modern block
        if (s >= 5 && r() < 0.16) { P.flat(x, y, w - 4, h - 4, 7 + r() * 4, pick(T === 1 ? [0xe7cfa4, 0xd9b98a] : [0xc8c2b4, 0xb9b2a6, 0xd6cfc0])); P.flat(x, y, w - 22, h - 20, 3, T === 1 ? 0xcfae7d : 0x8f9a8c); P.rect(b.x0 + 5, b.y0 + 4, 4, 3, K.steelL, 11); P.rect(b.x1 - 10, b.y1 - 7, 4, 3, K.steelL, 11); return; }
        const dp = 9; P.at(x, b.y0 + dp / 2 + 0.5, 0, () => row(-w / 2 + 0.5, w / 2 - 0.5, 0, dp, 0)); P.at(x, b.y1 - dp / 2 - 0.5, 0, () => row(-w / 2 + 0.5, w / 2 - 0.5, 0, dp, 0));
        if (h > 2 * dp + 7) for (const sd of [-1, 1]) P.at(sd < 0 ? b.x0 + dp / 2 + 0.5 : b.x1 - dp / 2 - 0.5, y, Math.PI / 2, () => row(-h / 2 + dp + 1, h / 2 - dp - 1, 0, dp, r() < 0.4 ? 1 : 0));
        if (w > 2 * dp + 6 && h > 2 * dp + 6) { P.rect(b.x0 + dp + 1.5, b.y0 + dp + 1.5, w - 2 * dp - 3, h - 2 * dp - 3, r() < 0.7 ? gr[1] : pave2, 0); if (r() < 0.75 || w < 34) P.tree(x + r() * 3, y, 3, T); else for (let X = b.x0 + dp + 6; X < b.x1 - dp - 5; X += 11) home(X, y, 9, 7, 0, 3); }
      } else {   // gardens: houses apart, each with its green, a pool here and there
        const n = Math.max(1, Math.round(w / 15)), cw = w / n, two = h > 27; for (let j = 0; j < (two ? 2 : 1); j++) for (let i = 0; i < n; i++) { const X = b.x0 + cw * (i + 0.5), Y = two ? (j ? b.y1 - 7 : b.y0 + 7) : y; if (r() < 0.1) { P.tree(X, Y, 3.4, T); continue; } home(X, Y, Math.min(cw - 4, 10), 7.5, r() < 0.8 ? 0 : Math.PI / 2, 3.4); if (r() < 0.55) P.tree(X + cw * 0.36, Y + (j ? -7 : 7), 2.6, T); else if (r() < 0.16 && T !== 2) P.rect(X - 3, Y + (j ? -9 : 6), 5, 3, 0x58c4d6, 0); }
      }
    }
    // scattered farms, fields and trees round it
    r = rng(5 + s * 7 + seed * 17);
    if (s < 6 && T !== 2) for (let i = 0, n = 0; i < 160 && n < 4; i++) { const a = r() * TAU, d = R * (0.6 + r() * 0.35), x = Math.cos(a) * d, y = Math.sin(a) * d; if (Math.hypot(Math.abs(x) + 11, Math.abs(y) + 7) < R - 1 && P.free(x, y, 21, 14, 0, 0.5)) { const a2 = L0.a; if (P.free(x, y, 21, 14, a2, 0.5) && steep(x, y) <= cliff) { P.take(x, y, 21, 14, a2); field(x, y, 21, 14, a2, n++); } } }
    for (let i = 0; i < 60 + s * 8; i++) { const a = r() * TAU, d = R * (0.5 + r() * 0.48), x = Math.cos(a) * d, y = Math.sin(a) * d; if (d < R - 6 && P.C[Math.floor(P.cy + y) * P.w + Math.floor(P.cx + x)] >= 0 && r() < 0.3 && P.free(x, y, 9, 7, 0, 1)) { const a2 = L0.a + (r() < 0.5 ? 0 : Math.PI / 2); P.take(x, y, 9, 7, a2); home(x, y, 9, 7, a2); } }
    if (land) wild(2.4); else P.trees(T === 1 ? 20 + s * 4 : 40 + s * 14, -R * 0.94, -R * 0.94, R * 0.94, R * 0.94, 5 + s + seed, T, T === 1 ? 4 : 3.5);
    return end();
    function wild(thin) { const D = farOf(P, wetAt); if (s < 2) yards(P, D, seed, gr, wetAt); const at = (x, y) => { const q = R * (0.86 + 0.26 * (noise(x * 0.04 + 60, y * 0.04 + 60, seed) - 0.5)); return x * x + y * y < q * q; }; clearing(P, land, D, seed, gr[0], gr[1], at); if (H) terraces(P, H, D, seed, T, R, wetAt, O.STEEP * 1.6); if (land.wood && T !== 1) woodside(P, land, D, seed, R, wetAt); if (wet) waterfront(P, land, seed, R, T, s, wetAt); grow(P, land, T, seed, at, thin, D); }
    function end() {
      for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const i = y * P.w + x; if (P.C[i] >= 0 && P.Z[i] === 0) { const dx = x - P.cx, dy = y - P.cy; if (wetAt(dx, dy) && P.occ[i] !== 1) P.C[i] = -1; else if (dx * dx + dy * dy > (R + 1) * (R + 1)) P.C[i] = -1; } }
      M.flag = land ? roofOf(P, 'city') : null; return { p: P, meta: M };
    }
  }
  function oval(a, b, n) { const q = []; for (let i = 0; i < n; i++) q.push(Math.cos(i / n * TAU) * a, Math.sin(i / n * TAU) * b); return q; }
});
G.OBEN_FNS[1]();
