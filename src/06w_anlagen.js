// Pixel version with raw materials («Rohstoffe – Pixel», G.ROH, 25.12.2026): the plants on the deposits as
// pictures seen from above, made of the parts of 06n_oben.js: drilling rig, mine, dam, sawmill, farm,
// plantation, cattle yard and fish ponds, in five levels, each raw material in its own colours. Small
// moving things on top (pump jacks nod, the flare burns, the tractor drives). Only looks: the rules
// stand in 03c_res.js and 03f_markt.js. Nothing is painted before it is on the screen.
(function (G) {
  'use strict';
  const O = G.Oben, K = O.K, tone = O.tone, rng = O.rng, hash = O.hash, noise = O.noise, OWNER = O.OWN + 128, TAU = Math.PI * 2;
  const A = G.Anlagen = {};
  // half size of the picture by level, in picture pixels
  const HALF = A.HALF = [40, 46, 54, 62, 70];
  // what comes out of the ground: rock, heap, light in the heap
  const ORE = {
    kohle: [0x5b5a60, 0x2b2b31, 0x55555f], eisen: [0xa0674a, 0x8a4630, 0xc47a55], kupfer: [0xb08457, 0x3f8f7c, 0xd58c55], gold: [0xb99a63, 0xd9a92c, 0xffe27a],
    edel: [0x8d8a94, 0x4fa9cf, 0xc9f3ff], uran: [0x9a9676, 0xb8b53a, 0xf0ec7a], lith: [0xcbbf9f, 0xe9e4d2, 0xffffff], selt: [0x8f7f88, 0x7a5b86, 0xc6a3cf]
  };
  const CROP = { kaffee: [0x2f6b3c, 0xc23a2e], kakao: [0x3a6a35, 0xa85a2a], baumw: [0x5f8f4a, 0xffffff], frucht: [0x3f8f46, 0xf08a2c], wein: [0x4b8242, 0x7b3fa0] };

  // the ground of a place: a blot with a frayed edge
  function ground(P, r, col, seed, k) {
    const c = P.tint(col, 0.12), d = tone(c, -0.1), l = tone(c, 0.1);
    P.disc(0, 0, r + 6, function (x, y, q) { if (q > r - 7 + 12 * noise(x * 0.07 + 40, y * 0.07 + 40, seed)) return -1; P.pa = 236; const h = hash(x, y, seed); return h < 0.07 ? d : h > 0.95 ? l : c; }, 0);
    if (k) for (let i = 0; i < k; i++) { const a = hash(i, seed, 3) * TAU, q = r * (0.8 + 0.18 * hash(i, seed, 4)); P.tree(Math.cos(a) * q, Math.sin(a) * q, 3 + 1.6 * hash(i, seed, 5), P.land); }
  }
  function heap(P, x, y, r, o, seed) {
    P.disc(x, y, r, function (dx, dy, d) { const q = -(dx + dy) / r * 0.7, h = hash(dx + 50, dy + 50, seed); return h > 0.93 ? o[2] : q > 0.35 ? tone(o[1], 0.22) : q > -0.3 ? o[1] : tone(o[1], -0.25); }, function (dx, dy, d) { return 1 + (r - d) * 0.9; });
  }
  // a pond with a bank
  function pond(P, x, y, w, h, col) { P.rect(x - w / 2 - 1.5, y - h / 2 - 1.5, w + 3, h + 3, 0xa58f66, 1.4); P.rect(x - w / 2, y - h / 2, w, h, function (u, v) { return hash(Math.floor(u / 3), Math.floor(v), 8) > 0.9 ? tone(col, 0.25) : v - y < -h / 2 + 2 ? tone(col, -0.2) : col; }, 0.2); }
  function truckRoad(P, r) { P.road([-r, r * 0.62, r, r * 0.62], 6, { col: 0x9a8560, rim: -1, dash: false }); }

  const DRAW = {
    // oil: pump jacks and a derrick; gas: a derrick, ball tanks and the flare
    bohr: function (P, s, raw, M, r) {
      ground(P, r, 0xb39b72, 5, 5); P.conc(-r * 0.62, -r * 0.62, r * 1.24, r * 1.06, 12, 0xb9b3a4); truckRoad(P, r);
      const gas = raw === 'gas';
      // the derrick: four legs, braces, the drill floor
      const dx = -r * 0.28, dy = -r * 0.26, h = 11 + s * 0.8;
      P.rect(dx - h, dy - h, 2 * h, 2 * h, K.steelD, 3); P.rect(dx - h + 1.5, dy - h + 1.5, 2 * h - 3, 2 * h - 3, 0x7a8494, 3);
      for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.line(dx + q[0] * (h - 2), dy + q[1] * (h - 2), dx, dy, 1.8, q[0] + q[1] < 0 ? K.red : K.white, function (u, v) { return 30 - 1.6 * Math.max(Math.abs(u - dx), Math.abs(v - dy)); });
      for (const t of [0.42, 0.74]) for (const q of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) P.line(dx + q[0] * h * t, dy + q[1] * h * t, dx + q[2] * h * t, dy + q[3] * h * t, 1.1, t < 0.5 ? K.red : K.white, 30 - 20 * t);
      P.rect(dx - 2.5, dy - 2.5, 5, 5, OWNER, 33);
      if (gas) {
        for (let i = 0; i <= s; i++) P.dome(r * 0.2 + (i % 2) * 15, -r * 0.44 + (i >> 1) * 15, 6.4, 5, i === 0 ? OWNER : K.white);
        P.chimney(r * 0.52, r * 0.24, 2.6, 26, K.red); M.flame = [r * 0.52, r * 0.24]; P.line(dx + h, dy + 4, r * 0.52, r * 0.24, 1.6, K.yel, 2);
      } else {
        const at = [[r * 0.3, -r * 0.4], [r * 0.3, -r * 0.08], [-r * 0.5, r * 0.24], [r * 0.02, r * 0.26], [r * 0.52, r * 0.24]];
        for (let i = 0; i <= s; i++) { const q = at[i]; P.rect(q[0] - 9, q[1] - 3, 18, 6, K.conc2, 1); P.rect(q[0] - 9, q[1] - 2.4, 6, 4.8, K.navy, 4); M.pump.push([q[0], q[1], i]); }
        for (let i = 0; i < Math.min(4, 1 + s); i++) P.tank(-r * 0.5 + i * 12, -r * 0.62 - 1, 5.2, 8, i ? K.steelL : OWNER);
        P.disc(-r * 0.1, r * 0.4, 5, 0x2a2730, 0);
      }
      P.truck(-r * 0.1, r * 0.62, 0, OWNER, 13); if (s > 2) P.hall(r * 0.0, -r * 0.62, 18, 11, 6, K.steel);
    },
    // an open pit with terraces, the winding tower, heaps of what is dug
    mine: function (P, s, raw, M, r) {
      const o = ORE[raw] || ORE.eisen, px = -r * 0.24, py = -r * 0.1, pr = r * (0.42 + 0.02 * s), n = 3 + (s >> 1);
      ground(P, r, tone(o[0], 0.18), 9, 6); truckRoad(P, r);
      P.disc(px, py, pr + 2, tone(o[0], 0.3), 2);
      P.disc(px, py, pr, function (x, y, d) { const q = d / pr * n + 0.35 * noise(x * 0.1 + 9, y * 0.1 + 9, 4), k = Math.floor(q), e = q - k, sun = (x + y) > 0 ? 0.1 : -0.14; if (e < 0.16) return tone(o[0], -0.42); const c = tone(o[0], -0.34 + 0.12 * k + sun); return hash(x, y, 12) > 0.95 - (k ? 0 : 0.12) ? o[2] : c; }, 0);
      P.line(px + pr * 0.95, py + pr * 0.3, px + pr * 0.1, py + pr * 0.25, 4, tone(o[0], 0.22), 0.4);   // the ramp
      if (raw === 'lith') for (let i = 0; i < 2 + s; i++) pond(P, r * 0.42, -r * 0.6 + i * r * 0.2, r * 0.34, r * 0.14, [0x5cc7c9, 0x83dccf, 0xb7ecd9, 0xdff5e6, 0x4fb3cf, 0x5cc7c9][i]);
      else {
        for (let i = 0; i <= Math.min(4, s + 1); i++) heap(P, r * (0.36 + 0.24 * (i % 2)), -r * 0.56 + (i >> 1) * r * 0.27, 6.5 + (i === 0 ? 2 : 0), o, i + 20);
      }
      // the winding tower with its wheel; the belt to the heaps
      const tx = r * 0.32, ty = r * 0.28; P.flat(tx, ty, 16 + s, 13, 7, K.steel); P.rect(tx - 5, ty - 5, 7, 7, OWNER, 17); M.wheel = [tx - 1.5, ty - 1.5, 5.5];
      P.line(tx, ty - 7, r * 0.4, -r * 0.3, 3, K.steelD, 5); M.belt = [tx, ty - 7, r * 0.4, -r * 0.3];
      if (s > 0) P.truck(-r * 0.3, r * 0.62, 0, K.yel, 13); if (s > 1) P.hall(-r * 0.45, r * 0.4, 20, 10, 6, K.roofB); if (s > 2) P.truck(px + pr * 0.4, py + pr * 0.27, Math.PI, K.yel, 11); if (s > 3) P.chimney(tx + 13, ty + 2, 3, 22, K.roofR);
    },
    // a lake behind a curved wall, the power house below it
    damm: function (P, s, raw, M, r) {
      ground(P, r, P.land === 2 ? 0xc6cfd8 : 0x7da25c, 7, 12);
      P.disc(0, -r * 0.26, r * 0.66, function (x, y, d) { if (y > r * 0.3 || d > r * 0.5 + r * 0.15 * noise(x * 0.06 + 7, y * 0.06 + 7, 2)) return -1; const h = hash(Math.floor(x / 4), Math.floor(y), 6); return y > r * 0.18 ? K.waterD : h > 0.93 ? K.waterL : K.water; }, 0.1);
      const w = r * 1.34, y0 = r * 0.06; P.poly([-w / 2, y0 - 6, -w * 0.2, y0 + 3, w * 0.2, y0 + 3, w / 2, y0 - 6, w / 2, y0 + 1, w * 0.2, y0 + 11 + s, -w * 0.2, y0 + 11 + s, -w / 2, y0 + 1], function (u, v) { return Math.floor(u + 400) % 9 === 0 ? K.concD : K.conc; }, 13 + s);
      P.line(-w * 0.2, y0 + 4.5, w * 0.2, y0 + 4.5, 2.4, K.asph, 14 + s);
      for (const q of [-0.2, 0.2]) P.flat(w * q, y0 + 5, 7, 8, 18 + s, OWNER);
      // the river goes on
      P.poly([-r * 0.13, y0 + 11, r * 0.13, y0 + 11, r * 0.16, r * 0.78, -r * 0.08, r * 0.86], function (u, v) { return hash(Math.floor(u), Math.floor(v / 4), 7) > 0.86 ? K.waterL : K.water; }, 0.1);
      const n = 1 + (s >> 1); M.fall = []; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 6.5; P.rect(x - 2, y0 + 5, 4, 9 + s, K.waterL, 8); M.fall.push([x, y0 + 12 + s]); }
      P.flat(r * 0.36, r * 0.36, 20 + 3 * s, 12, 8, K.steelL); P.rect(r * 0.36 - 6, r * 0.36 - 3, 12, 5, OWNER, 8.4);
      for (let i = 0; i <= s; i++) { const x = r * 0.2 + i * 7; P.rect(x, r * 0.56, 4, 5, K.steelD, 4); P.rect(x + 1, r * 0.55, 2, 1.5, K.yel, 6); }
      for (let i = 0; i < 2; i++) { const x = r * (0.64 + 0.02 * i), y = r * (0.3 + 0.32 * i); P.line(x - 4, y, x + 4, y, 1, K.steelD, 14); P.rect(x - 0.8, y - 3, 1.6, 6, K.steel, 15); }
    },
    // the sawmill in its clearing: stumps, stacks of logs, the hall
    wald: function (P, s, raw, M, r) {
      ground(P, r, 0x9c8a5c, 3, 0); truckRoad(P, r); const q = rng(77);
      for (let i = 0; i < 26 + s * 6; i++) { const a = q() * TAU, d = r * (0.74 + 0.22 * q()), x = Math.cos(a) * d, y = Math.sin(a) * d; if (Math.abs(y - r * 0.62) > 7) P.tree(x, y, 3.8 + q() * 2.2, P.land === 1 ? 0 : P.land); }
      for (let i = 0; i < 12; i++) { const x = (q() - 0.5) * r, y = (q() - 0.9) * r * 0.7; P.disc(x, y, 1.7, 0xd9b27c, 1.4); P.disc(x, y, 0.8, 0xa87a4a, 1.6); }
      for (let i = 0; i < 2 + s; i++) { const x = -r * 0.42 + (i % 3) * 19, y = -r * 0.28 + Math.floor(i / 3) * 14; for (let j = 0; j < 5; j++) { P.rect(x - 8, y - 5 + j * 2.1, 16, 1.9, j % 2 ? 0x9a6b3f : 0x7d5230, 3 + (j === 2 ? 2 : j % 4 ? 1 : 0)); P.rect(x + 7.4, y - 5 + j * 2.1, 1.2, 1.9, 0xe6c48c, 4); } }
      const hx = r * 0.26, hy = r * 0.26; P.hall(hx, hy, 28 + s * 2, 16, 8, K.roofB); P.rect(hx - 17 - s, hy - 3.5, 5, 7, OWNER, 9); M.saw = [hx - 24 - s, hy, 4]; P.rect(hx - 34 - s, hy - 2.5, 18, 5, 0x6d5a3c, 2);
      P.boxes(-r * 0.5, r * 0.34, Math.min(3, 1 + (s >> 1)), 2, 4, [0xe0b878, 0xcfa060]); P.truck(r * 0.1, r * 0.62, 0, OWNER, 13);
    },
    // fields in strips, the barn, silos
    farm: function (P, s, raw, M, r) {
      ground(P, r, 0xa98f58, 4, 7); const F = [0xe2be55, 0xb9a044, 0xeed27a, 0x8fae4e, 0xd6a944, 0x9f8a4a], n = 4 + Math.min(2, s >> 1), w = r * 1.44 / n;
      for (let i = 0; i < n; i++) { const c = F[(i * 5 + s) % 6]; P.rect(-r * 0.72 + i * w + 0.8, -r * 0.68, w - 1.6, r * 0.86, function (u, v) { const k = Math.floor(u + 300) % 4; return k === 0 ? tone(c, -0.14) : hash(u, v, i) > 0.93 ? tone(c, 0.25) : c; }, function () { return i % 3 === 1 ? 0 : 1.4; }); }
      M.tractor = [-r * 0.72 + w / 2, -r * 0.6, w, n, r * 0.72]; truckRoad(P, r);
      P.gable(-r * 0.26, r * 0.38, 26 + s, 15, 7, OWNER, 4); P.rect(-r * 0.26 - 3, r * 0.38 + 7.5, 6, 2, K.cream, 4); P.house(r * 0.1, r * 0.4, 12, 9, 0, K.roofR, 5);
      for (let i = 0; i <= Math.min(4, s); i++) P.dome(r * 0.34 + (i % 3) * 10, r * 0.34 + Math.floor(i / 3) * 10, 4.4, 10, K.steelL);
      P.disc(-r * 0.6, r * 0.36, 2.6, 0xe5c25a, 3); P.disc(-r * 0.6, r * 0.46, 2.6, 0xe5c25a, 3);
    },
    // rows of bushes or vines, the drying floor
    plantage: function (P, s, raw, M, r) {
      const c = CROP[raw] || CROP.frucht, big = raw === 'frucht' || raw === 'kakao'; ground(P, r, 0xa6794f, 6, 6);
      const step = big ? 10 : 7, y1 = r * 0.16;
      for (let y = -r * 0.66; y < y1; y += step) {
        const e = Math.sqrt(Math.max(0, r * r * 0.68 - y * y)); if (Math.abs(((y + r * 0.66) / step | 0) - (big ? 4 : 5)) < 0.5 && s > 1) { P.rect(-e, y - 1, 2 * e, 3, 0xc9a572, 0); continue; }
        if (big) { for (let x = -e + 4; x < e - 2; x += step) { P.disc(x, y, 4, function (dx, dy) { const q = -(dx + dy) / 5; return hash(x + dx, y + dy, 5) > 0.88 ? c[1] : tone(c[0], q > 0.4 ? 0.25 : q > -0.3 ? 0.05 : -0.2); }, function (dx, dy, d) { return 5 - d; }); } }
        else P.rect(-e, y - 1.8, 2 * e, 3.6, function (u, v) { const h = hash(u, v, 5); return h > (raw === 'baumw' ? 0.66 : 0.86) ? c[1] : Math.floor(u + 300) % 5 === 0 ? tone(c[0], -0.25) : v < y ? tone(c[0], 0.16) : c[0]; }, 3);
      }
      truckRoad(P, r); P.gable(-r * 0.32, r * 0.38, 24 + s, 14, 7, OWNER, 4); P.conc(-r * 0.02, r * 0.27, 14 + 3 * s, 13, 7, 0xd9cbb0);
      for (let i = 0; i <= s; i++) P.rect(r * 0.0 + i * 5, r * 0.31, 3.4, 9, tone(c[1], i % 2 ? 0 : -0.15), 0.8);
      P.truck(r * 0.2, r * 0.62, 0, K.white, 12);
    },
    // pastures with fences, the stable
    hof: function (P, s, raw, M, r) {
      ground(P, r, P.land === 2 ? 0xd6dee8 : 0x8fb75e, 8, 9); truckRoad(P, r); const n = 2 + (s >> 1); M.cows = [];
      for (let i = 0; i < n; i++) { const w = r * 1.4 / n, x = -r * 0.7 + i * w, y = -r * 0.62, h = r * 0.74; P.rect(x + 1, y, w - 2, h, function (u, v) { const c = i % 2 ? 0x9cc56a : 0x86b155; return hash(u, v, i) > 0.94 ? tone(c, 0.2) : c; }, 0); for (let u = x + 1; u < x + w - 1; u += 4) { P.rect(u, y, 1.2, 1.2, K.wood, 3); P.rect(u, y + h, 1.2, 1.2, K.wood, 3); } for (let v = y; v < y + h; v += 4) { P.rect(x + 1, v, 1.2, 1.2, K.wood, 3); P.rect(x + w - 1, v, 1.2, 1.2, K.wood, 3); } for (let k = 0; k < 3 + s; k++) M.cows.push([x + 6 + hash(i, k, 1) * (w - 12), y + 6 + hash(i, k, 2) * (h - 12), i * 9 + k]); }
      P.gable(-r * 0.3, r * 0.38, 32 + s * 2, 14, 7, OWNER, 4); P.dome(r * 0.1, r * 0.36, 5, 10, K.steelL); if (s > 1) P.gable(r * 0.42, r * 0.38, 22, 12, 6, K.roofB, 4); pond(P, r * 0.24, r * 0.46, 8, 5, K.water);
    },
    // fish ponds with nets, jetties, the cold store
    fang: function (P, s, raw, M, r) {
      ground(P, r, P.land === 2 ? 0xcdd6df : 0x9fae74, 2, 7); truckRoad(P, r); const nx = 2 + (s > 1 ? 1 : 0), ny = 1 + (s > 0 ? 1 : 0), w = r * 1.36 / nx, h = r * 0.8 / ny; M.fish = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -r * 0.68 + (i + 0.5) * w, y = -r * 0.6 + (j + 0.5) * h; pond(P, x, y, w - 7, h - 7, (i + j) % 2 ? K.waterD : K.water); M.fish.push([x, y, w - 14, h - 14]); if ((i + j) % 2 === 0) P.rect(x - w * 0.3, y - 1, w * 0.4, 2, 0xc9a572, 1.8); }
      P.hall(-r * 0.3, r * 0.4, 26 + s, 13, 7, OWNER); P.flat(r * 0.16, r * 0.4, 14, 11, 6, K.white); P.boxes(r * 0.36, r * 0.32, Math.min(4, 1 + s), 2, 6, [0x5aa9d8, 0xdfe7ee, 0xd99a35]);
      P.boat(r * 0.5, r * 0.5, 0.4, 10, K.white, true);
    }
  };
  // a picture: { p, M }. land 0 grass, 1 sand, 2 snow
  A.build = function (kind, s, raw, land) {
    const h = HALF[s] + 12, P = new O.P(2 * h, 2 * h), M = { pump: [] }; P.land = land | 0;
    DRAW[kind](P, s, raw, M, HALF[s]); return { p: P, M: M };
  };
  A.KINDS = Object.keys(DRAW);

  // ---------------------------------------------------------------- on the page
  if (typeof document === 'undefined') return;
  const PICS = new Map(); let left = 0;
  // at most two new pictures a frame (about 5 ms each); 160 kept, the oldest go first
  function pic(kind, s, raw, land, rgb, f) {
    const key = kind + s + raw + land + ':' + rgb.join() + ':' + f; let e = PICS.get(key);
    if (e) { PICS.delete(key); PICS.set(key, e); return e; }
    if (left <= 0) return null; left--;
    const b = A.build(kind, s, raw, land), q = O.shrink(b.p.finish(rgb), b.p.w, b.p.h, f), cv = document.createElement('canvas'); cv.width = q.w; cv.height = q.h;
    cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(q.px.buffer), q.w, q.h), 0, 0);
    e = { cv: cv, w: q.w * f, h: q.h * f, M: b.M }; PICS.set(key, e);
    if (PICS.size > 160) { const k = PICS.keys().next().value; PICS.get(k).cv.width = 0; PICS.delete(k); }
    return e;
  }
  function moving(ctx, M, x, y, U, now, id, rgb) {
    const X = function (a) { return x + a * U; }, Y = function (a) { return y + a * U; }, t = now / 1000 + id * 1.7, own = 'rgb(' + rgb.join() + ')';
    const line = function (a, b, c, d, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w * U; ctx.beginPath(); ctx.moveTo(X(a), Y(b)); ctx.lineTo(X(c), Y(d)); ctx.stroke(); };
    const spot = function (a, b, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(a), Y(b), r * U, 0, TAU); ctx.fill(); };
    for (const p of M.pump) { const k = Math.sin(t * 2.2 + p[2]) * 1.6; line(p[0] - 6, p[1] + 3, p[0] + 11, p[1] + 3, 2, 'rgba(28,24,62,0.35)'); line(p[0] - 7 + k * 0.4, p[1], p[0] + 9 + k, p[1], 2.4, own); line(p[0] + 8 + k, p[1] - 2.4, p[0] + 8 + k, p[1] + 2.4, 2.6, '#2b2c38'); spot(p[0] - 6, p[1], 2.6, '#67748a'); spot(p[0], p[1], 1.5, '#f4f3ec'); }
    if (M.flame) { const k = 1 + 0.25 * Math.sin(t * 9) + 0.15 * Math.sin(t * 23); spot(M.flame[0], M.flame[1], 9 * k, 'rgba(255,150,40,0.22)'); spot(M.flame[0] + 1, M.flame[1] - 1, 4.4 * k, '#ff9a2e'); spot(M.flame[0] + 0.6, M.flame[1] - 0.4, 2.3 * k, '#ffe79a'); }
    if (M.wheel) { const w = M.wheel; ctx.strokeStyle = '#2b2c38'; ctx.lineWidth = 1.2 * U; ctx.beginPath(); ctx.arc(X(w[0]), Y(w[1]), w[2] * U, 0, TAU); ctx.stroke(); for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * Math.PI / 3, c = Math.cos(a) * w[2], s = Math.sin(a) * w[2]; line(w[0] - c, w[1] - s, w[0] + c, w[1] + s, 0.8, '#2b2c38'); } }
    if (M.belt) { const b = M.belt; for (let i = 0; i < 4; i++) { const k = (t * 0.22 + i / 4) % 1; spot(b[0] + (b[2] - b[0]) * k, b[1] + (b[3] - b[1]) * k, 1.1, '#2b2c38'); } }
    if (M.fall) for (const f of M.fall) for (let i = 0; i < 4; i++) { const k = (t * 1.3 + i / 4) % 1; spot(f[0] + Math.sin(i * 7 + t) * 2, f[1] + k * 12, 2.2 * (1 - k * 0.5), 'rgba(255,255,255,' + (0.75 * (1 - k)).toFixed(2) + ')'); }
    if (M.saw) { const w = M.saw, k = (t * 0.18) % 1; line(w[0] - 9 + k * 14, w[1], w[0] + 1 + k * 14, w[1], 2.6, '#9a6b3f'); spot(w[0], w[1], w[2], '#c2cad4'); for (let i = 0; i < 4; i++) { const a = -t * 14 + i * Math.PI / 4, c = Math.cos(a) * 3.6, s = Math.sin(a) * 3.6; line(w[0] - c, w[1] - s, w[0] + c, w[1] + s, 0.6, '#67748a'); } }
    if (M.tractor) { const q = M.tractor, L = q[3] * 2, k = (t * 0.05) % 1 * L, i = Math.floor(k), e = k - i, col = i < q[3] ? i : L - 1 - i, up = col % 2 ? 1 - e : e, tx = q[0] + col * q[2], ty = q[1] + (i < q[3] ? up : 1 - up) * q[4]; ctx.fillStyle = '#d84a34'; ctx.fillRect(X(tx - 2.4), Y(ty - 3.4), 4.8 * U, 6.8 * U); ctx.fillStyle = '#2b2c38'; ctx.fillRect(X(tx - 3.4), Y(ty - 2.6), 1.6 * U, 5 * U); ctx.fillRect(X(tx + 1.8), Y(ty - 2.6), 1.6 * U, 5 * U); ctx.fillStyle = '#f4f3ec'; ctx.fillRect(X(tx - 1.4), Y(ty - 1), 2.8 * U, 2.4 * U); }
    if (M.cows) for (const c of M.cows) { const a = Math.sin(t * 0.11 + c[2] * 2) * 3, cx = c[0] + a, cy = c[1] + Math.cos(t * 0.09 + c[2]) * 2, d = Math.cos(t * 0.11 + c[2] * 2) > 0 ? 1 : -1; ctx.fillStyle = 'rgba(28,24,62,0.35)'; ctx.fillRect(X(cx - 1.6), Y(cy - 0.2), 5 * U, 2.4 * U); ctx.fillStyle = c[2] % 3 ? '#f4f3ec' : '#8a5a3a'; ctx.fillRect(X(cx - 2.4), Y(cy - 1.2), 4.8 * U, 2.4 * U); ctx.fillStyle = c[2] % 3 ? '#2b2c38' : '#6d4428'; ctx.fillRect(X(cx - 0.8), Y(cy - 1.2), 1.7 * U, 1.3 * U); ctx.fillRect(X(cx + d * 3 - 0.7), Y(cy - 0.7), 1.5 * U, 1.4 * U); }
    if (M.fish) for (let i = 0; i < M.fish.length; i++) { const f = M.fish[i], k = (t * 0.35 + i * 0.37) % 1, n = Math.floor(t * 0.35 + i * 0.37), a = f[0] + (hash(n, i, 1) - 0.5) * f[2], b = f[1] + (hash(n, i, 2) - 0.5) * f[3]; ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - k)).toFixed(2) + ')'; ctx.lineWidth = 0.9 * U; ctx.beginPath(); ctx.arc(X(a), Y(b), (1 + k * 4) * U, 0, TAU); ctx.stroke(); }
  }
  const GREY = [139, 148, 158];
  function one(ctx, g, i, d, kind, raw, s, o, share, z, ox, oy, U, dpr, now) {
    const x = (d.x + 0.5) * z + ox, y = (d.y + 0.5) * z + oy, p = o ? g.players[o] : null, rgb = p ? [p.r, p.g, p.b] : GREY, q = U * dpr;
    const f = q >= 0.7 ? 1 : q >= 0.35 ? 2 : 4, cv = g.map.cover ? g.map.cover[d.t] : 0, e = pic(kind, s, raw, cv === G.COVER.DESERT ? 1 : cv === G.COVER.TUNDRA || cv === G.COVER.ICE ? 2 : 0, rgb, f); if (!e) return;
    const w = e.w * U, h = e.h * U, g0 = ctx.globalAlpha; if (share < 1) ctx.globalAlpha = g0 * (0.35 + 0.45 * share);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(e.cv, x - w / 2, y - h / 2, w, h); if (share >= 1 && f <= 2) moving(ctx, e.M, x, y, U, now, i, rgb); ctx.globalAlpha = g0;
  }
  // which kind of plant a good of the mode «Markt» has
  const MK = { oel: 'bohr', gold: 'mine', eisen: 'mine', korn: 'farm' };
  // One picture pixel in CSS pixels. Close up exactly the scale of the landscape; further out larger than that,
  // or a plant would be smaller than its sign: 20 to 40 pixels round its spot, less from zoom 6.5 down.
  // d, h: the deposit (or plant) and the half size of its picture: with a neighbour close by it does not grow over it.
  A.unit = function (g, z, d, h) {
    if (d.nn === undefined) nearest(g.map.deposits && g.res ? g.map.deposits : g.map.plants);
    return Math.max(z / (G.PixWorld.K(g) * O.SP), Math.min(0.58, z * 0.09, d.nn * z * 0.5 / h));
  };
  // d.nn: how far the next one is, in tiles (once per map; only for the picture)
  function nearest(L) {
    for (const d of L) d.nn = 1e9;
    const S = L.slice().sort(function (a, b) { return a.x - b.x; });
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length && S[j].x - S[i].x < 60; j++) { const q = Math.max(1, Math.hypot(S[i].x - S[j].x, S[i].y - S[j].y)); if (q < S[i].nn) S[i].nn = q; if (q < S[j].nn) S[j].nn = q; }
  }
  // the half height of a picture on the screen, for the sign above it and a tap on it (src/06_view.js, resSpot)
  A.size = function (g, lv, z, d) { const h = HALF[Math.max(0, Math.min(4, lv - 1))]; return h * 0.92 * A.unit(g, z, d, h); };
  // the same for plant p of the mode «Markt»: 0 for a factory, or where no picture stands
  A.markt = function (g, p, z) { return MK[G.MK_GOODS[p.g].id] && g.lang && z >= G.RES.ZOOM ? A.size(g, 2 * p.size - 1, z, p) : 0; };
  A.draw = function (ctx, g, z, ox, oy, cw, ch, dpr, now) {
    const R = 90 * Math.max(0.58, z / (G.PixWorld.K(g) * O.SP)), un = function (d, s) { return A.unit(g, z, d, HALF[s]); }; left = 2;
    const off = function (d) { const x = d.x * z + ox, y = d.y * z + oy; return x < -R || y < -R || x > cw + R || y > ch + R; };
    if (g.res && g.dg) {
      const L = g.map.deposits;
      for (let i = 0; i < L.length; i++) { const d = L[i], lv = g.dg.lv[i]; if (!lv || off(d)) continue; const T = G.digOf(d.raw)[2], at = g.dg.at[i]; one(ctx, g, i, d, G.DIG_OF[d.raw], d.raw, Math.min(4, lv - 1), g.owner[d.t], g.ticks >= at ? 1 : Math.max(0, 1 - (at - g.ticks) / T), z, ox, oy, un(d, Math.min(4, lv - 1)), dpr, now); }
    } else if (g.markt && g.map.plants && g.mk) {
      const L = g.map.plants;
      for (let i = 0; i < L.length; i++) { const d = L[i], id = G.MK_GOODS[d.g].id; if (!MK[id] || off(d)) continue; one(ctx, g, i, d, MK[id], id, Math.min(4, 2 * d.size - 2), g.mk.hold[i], 1, z, ox, oy, un(d, Math.min(4, 2 * d.size - 2)), dpr, now); }
    }
  };
})(globalThis.G);
