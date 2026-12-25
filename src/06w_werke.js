// Pixel version with raw materials («Rohstoffe – Pixel»), 26.12.2026: the plants on the deposits as places of the
// «Rework», painted with the very parts of its factories and harbours (06n_oben.js, 06o_orte.js): a yard of old
// concrete with a frayed rim, asphalt and gates, halls in the owner's colour, and beside it what is dug, felled or
// grown, as the land lies there: no round discs. Five pictures (level 1 to 5) per kind; o.raw: the raw material.
// Runs in the workers of 06p_rework.js too (G.OBEN_FNS), so nothing of the page is used in here.
G.OBEN_FNS.push(function () {
  'use strict';
  const G = globalThis.G, O = G.Oben, K = O.K, tone = O.tone, mix = O.mix, rng = O.rng, hash = O.hash, noise = O.noise, OWNER = O.OWN + 128, TAU = Math.PI * 2, PL = O.PLACES, apron = O.parts.apron, lots = O.parts.lots;
  const five = (a, b, c) => [0, 1, 2, 3, 4].map((s) => [a[0] + a[1] * s, b[0] + b[1] * s, c[0] + c[1] * s]);
  Object.assign(O.SIZE, { bohr: five([62, 14], [46, 11], [44, 10]), mine: five([64, 14], [50, 11], [46, 10]), damm: five([62, 13], [54, 10], [50, 9]), wald: five([60, 13], [48, 10], [44, 9]), farm: five([64, 14], [52, 11], [44, 10]), plantage: five([62, 14], [52, 11], [44, 10]), hof: five([62, 13], [50, 10], [44, 9]), fang: five([60, 13], [48, 10], [44, 9]) });
  O.PLANTS = ['bohr', 'mine', 'damm', 'wald', 'farm', 'plantage', 'hof', 'fang'];
  Object.assign(O.parts.BITS, { bohr: ['fuel', 'crates', 'truck', 'mast'], mine: ['crates', 'truck', 'shed', 'fuel'], damm: ['mast', 'shed', 'truck'], wald: ['shed', 'crates', 'truck'], farm: ['shed', 'crates'], plantage: ['crates', 'shed'], hof: ['shed', 'crates'], fang: ['crates', 'shed', 'truck'] });
  O.parts.FENCED.bohr = 1;
  // what comes out of the ground: the rock, the heap, the light in it
  const ORE = {
    kohle: [0x6b665f, 0x2f2f36, 0x55555f], eisen: [0xb37a55, 0x9a4a30, 0xcf7f58], kupfer: [0xb9936a, 0x3f9480, 0xd98f58], gold: [0xc2a56e, 0xd9a92c, 0xffe27a],
    edel: [0x9d99a0, 0x4fa9cf, 0xc9f3ff], uran: [0xa9a481, 0xc4bd35, 0xf0ec7a], lith: [0xd6ccb0, 0xe9e4d2, 0xffffff], selt: [0xa3917f, 0x80608c, 0xc6a3cf]
  };
  const CROP = { kaffee: [0x3f8248, 0xd0452f, 0xb08a62], kakao: [0x3a6a35, 0xb8622c, 0x8a5f40], baumw: [0x6f9550, 0xffffff, 0xa88460], frucht: [0x3f8f46, 0xf08a2c, 0x9caf5c], wein: [0x5c9a48, 0x7b3fa0, 0xc0ab78] };

  // ---------------------------------------------------------------- parts
  // a hall with a saw roof, as the arms factory has it
  function saw(P, x, y, w, h, z, col) { const n = Math.max(2, Math.round(w / 8)), t = w / n; P.rect(x, y, w, h, (u) => { const k = (u - x) % t; return k < t * 0.62 ? (k < 1 ? tone(col, 0.35) : tone(col, 0.06)) : k < t * 0.9 ? K.glassD : tone(col, -0.3); }, (u) => z + (1 - ((u - x) % t) / t) * 2.5); P.rect(x + w * 0.4, y + h, w * 0.2, 2.6, K.navy, 4); }
  // the road at the lower edge with its two gates
  function street(P, M, hw, D) { P.road([-hw - 7, D - 9, hw + 7, D - 9], 8); M.gates = [[-hw - 7, D - 9], [hw + 7, D - 9]]; M.road = [-hw, D - 9, hw, D - 9]; }
  // open ground in the land's own way: bare soil that frays out into the green
  function soil(P, x, y, rx, ry, col, seed, k) {
    const c = P.tint(col, k === undefined ? 0.25 : k), d = tone(c, -0.08), l = tone(c, 0.08);
    P.rect(x - rx, y - ry, 2 * rx, 2 * ry, (u, v) => { const q = Math.pow(Math.pow(Math.abs(u - x) / rx, 3) + Math.pow(Math.abs(v - y) / ry, 3), 1 / 3) + (noise(u * 0.07 + 60, v * 0.07 + 60, seed) - 0.5) * 0.44; if (q > 0.92 || (q > 0.88 && hash(u, v, 8) < 0.5)) return -1; P.pa = 254; const h = hash(u, v, seed); return h < 0.05 ? d : h > 0.96 ? l : noise(u * 0.06, v * 0.06, 5) > 0.6 ? d : c; }, 0, { occ: 1 });
  }
  function track(P, pts, w) { const c = P.tint(0xb59c70, 0.2); P.road(pts, w || 5, { col: c, rim: tone(c, -0.12), dash: false }); }
  function heap(P, x, y, rx, ry, o, seed) {
    const r = Math.max(rx, ry); P.rect(x - rx, y - ry, 2 * rx, 2 * ry, (u, v) => { const a = (u - x) / rx, b = (v - y) / ry, d = Math.hypot(a, b) + (noise(u * 0.16 + 9, v * 0.16 + 9, seed) - 0.5) * 0.4; if (d > 0.94) return -1; const q = P.lit(a, b) + (hash(u, v, seed) - 0.5) * 0.3; return hash(u, v, seed + 1) > 0.95 ? o[2] : q > 0.3 ? tone(o[1], 0.2) : q > -0.25 ? o[1] : tone(o[1], -0.24); }, (u, v) => 1 + r * 0.8 * Math.max(0, 1 - Math.hypot((u - x) / rx, (v - y) / ry)));
  }
  // a belt on its frame
  function belt(P, x0, y0, x1, y1, col) { P.line(x0, y0, x1, y1, 4.4, K.steelD, 7); P.line(x0, y0, x1, y1, 2, col || 0x3b3b46, 7.6); const l = Math.hypot(x1 - x0, y1 - y0); for (let t = 5; t < l; t += 10) P.rect(x0 + (x1 - x0) * t / l - 1, y0 + (y1 - y0) * t / l - 1, 2, 2, K.yel, 8); }
  const digger = (P, x, y, a) => P.at(x, y, a, () => { P.rect(-5, -4, 10, 2, K.black, 2); P.rect(-5, 2, 10, 2, K.black, 2); P.rect(-5, -3, 8, 6, K.yel, 5); P.rect(-1, -2.4, 3, 2.4, K.navy, 5.4); P.line(2, 1, 10, 1, 1.8, tone(K.yel, -0.12), 7); P.line(10, 1, 14, 3, 1.5, tone(K.yel, 0.1), 5); P.rect(13, 1, 3, 4, K.steelD, 3); });
  const dumper = (P, x, y, a, load) => P.at(x, y, a, () => { P.rect(-6.5, -3.4, 13, 6.8, K.black, 1.4); P.rect(-6, -3, 9, 6, K.yel, 4); P.rect(-5, -2, 7, 4, load || 0x8a7a66, 4.6); P.rect(3.4, -2.6, 3, 5.2, tone(K.yel, 0.15), 5); P.rect(5, -2, 1, 4, K.navy, 5); });
  // water with a shore: rx, ry, ragged; f(u, v) true: not there
  function water(P, x, y, rx, ry, seed, f, bank) {
    const c = P.land === 2 ? 0xa9cfe0 : K.water, b = P.tint(bank || (P.land === 1 ? K.sandD : 0xb7a678), 0.2), g = P.tint(0x6f9a4a, 0.4);
    P.rect(x - rx * 1.35, y - ry * 1.35, 2.7 * rx, 2.7 * ry, (u, v) => {
      if (f && f(u, v)) return -1; const e = Math.max(Math.abs(u) - P.W2 - 2, -P.U - 2 - v, (Math.hypot((u - x) / rx, (v - y) / ry) + (noise(u * 0.045 + 80, v * 0.045 + 80, seed) - 0.5) * 0.62 + (noise(u * 0.14 + 80, v * 0.14 + 80, seed + 1) - 0.5) * 0.12 - 0.9) * Math.min(rx, ry)); if (e > 4) return -1;
      if (e > 2.4) { P.pa = 254; return hash(u, v, 4) < 0.5 ? g : -1; } if (e > 0) { P.pa = 254; return hash(u, v, 5) < 0.12 ? 0x9a968c : b; } if (e > -2) return K.waterL; const q = hash(Math.floor(u / 5), Math.floor(v), 6); return e < -9 && q > 0.35 && noise(u * 0.05, v * 0.05, 7) > 0.4 ? tone(c, -0.1) : q > 0.95 ? K.waterL : c;
    }, 0.1, { occ: 1 });
  }
  // Land under the plough: strips of unlike width, each cut across in its own places, the whole a little bent and bitten
  // into at its rim. paint(id, a, b, e, w): the colour at a (across the strip) and b (along it), e: to the field's edge;
  // Zp.z: its height there. skip(x, y): something else stands there
  const Zp = { z: 0 };   // (P.pa 255: a crop keeps its own colour; the ground between, 254, takes the realm's as the land does)
  function fields(P, x0, y0, x1, y1, seed, n, paint, skip) {
    const r = rng(seed * 11 + 5), xs = [x0]; for (let i = 0; i < n; i++) xs.push(xs[i] + 0.7 + r() * 0.6); const k = (x1 - x0) / (xs[n] - x0); for (let i = 1; i <= n; i++) xs[i] = x0 + (xs[i] - x0) * k;
    const cuts = xs.map(() => { const m = 1 + Math.floor(r() * 2.4), q = [y0 + (r() < 0.5 ? r() * 0.12 : 0) * (y1 - y0)]; for (let j = 1; j < m; j++) q.push(y0 + (y1 - y0) * (j + (r() - 0.5) * 0.5) / m); q.push(y1 - (r() < 0.5 ? r() * 0.12 : 0) * (y1 - y0)); return q; });
    P.rect(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12, (u, v) => {
      Zp.z = 0; if (skip && skip(u, v)) return -1; const a = u + (noise(u * 0.022 + 30, v * 0.022 + 30, seed) - 0.5) * 22, b = v + (noise(u * 0.022 + 70, v * 0.022 + 70, seed) - 0.5) * 20; let i = 0; while (i < n && a >= xs[i + 1]) i++; if (a < x0 || i >= n) return -1;
      const q = cuts[i]; let j = 0; while (j < q.length - 1 && b >= q[j + 1]) j++; if (b < q[0] || j >= q.length - 1) return -1; const e = Math.min(a - xs[i], xs[i + 1] - a, b - q[j], q[j + 1] - b); if (e < 1.1 + noise(u * 0.2, v * 0.2, 3)) return -1; P.pa = 254; return paint(i * 8 + j, a, b, e, i);
    }, () => Zp.z, { occ: 1 });
    return xs;
  }
  // bushes and trees along an edge
  function hedge(P, x0, y0, x1, y1, seed, thin) { const r = rng(seed * 3 + 1), l = Math.hypot(x1 - x0, y1 - y0); for (let t = 2; t < l; t += 5 + r() * 4) { if (r() < (thin || 0.3)) continue; const q = 2.4 + r() * 2.2, x = x0 + (x1 - x0) * t / l + (r() - 0.5) * 3, y = y0 + (y1 - y0) * t / l + (r() - 0.5) * 3; if (P.free(x, y, q, q, 0, 0)) P.tree(x, y, q); } }
  const bale = (P, x, y) => { P.disc(x, y, 2.6, 0xe5c25a, 3); P.disc(x, y, 1.2, 0xc99f3c, 3.4); };
  function silos(P, x, y, n, r, col) { for (let i = 0; i < n; i++) { const X = x + (i % 2) * (2 * r + 1.5), Y = y + (i >> 1) * (2 * r + 1.5); P.tank(X, Y, r, 15, i ? col || K.steelL : OWNER); P.dome(X, Y, r - 1.6, 14, i ? K.steelL : OWNER); } }

  // ---------------------------------------------------------------- oil and gas
  PL.bohr = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5, gas = o.raw === 'gas', sd = (o.seed | 0) + 3; M.pump = []; M.smoke = [];
    const mid = hw * 0.18;
    // the field: wells on their gravel, a track from one to the next, the pipe beside it
    const wells = [[hw * 0.4, -U * 0.7], [hw * 0.82, -U * 0.5], [hw * 0.44, -U * 0.24], [hw * 0.8, -U * 0.86], [hw * 0.86, -U * 0.18]].slice(0, gas ? Math.max(1, s) : s + 1);
    soil(P, hw * 0.6, -U * 0.42, hw * 0.5, U * 0.66, P.land === 2 ? 0xd4dce8 : 0xc0a878, sd, 0.35);
    { const q = [mid - 4, D * 0.1]; for (const w of wells) q.push(w[0] - 2, w[1] + 7); track(P, q, 5); for (const w of wells) P.line(w[0] + 2, w[1], mid, w[1] * 0.4 + 6, 1.4, K.steelL, 1.6); }
    apron(P, -hw, -U, mid, D, 16, sd); apron(P, mid - 9, D * 0.08, hw, D, 16, sd + 1); street(P, M, hw, D);
    if (gas) for (const w of wells) { P.rect(w[0] - 6, w[1] - 6, 12, 12, K.conc2, 0.6, { occ: 1 }); P.disc(w[0], w[1], 3, K.red, 6); P.rect(w[0] - 5, w[1] - 0.8, 10, 1.6, K.steelD, 5); P.rect(w[0] - 0.8, w[1] - 5, 1.6, 10, K.yel, 5.4); P.disc(w[0], w[1], 1.4, K.white, 8); }
    else for (const w of wells) { P.rect(w[0] - 12, w[1] - 5, 25, 10, K.conc2, 0.6, { occ: 1 }); P.rect(w[0] - 11, w[1] - 3, 7, 6, K.navy, 4); P.rect(w[0] - 10, w[1] - 2, 3, 4, K.steelL, 4.4); P.rect(w[0] + 8, w[1] - 1.4, 3, 2.8, K.red, 2); M.pump.push(w); }
    // the derrick on its drill floor: a lattice of four legs that lean to the crown block, pipes in the rack
    const dx = -hw + 21 + s * 2, dy = -U + 22 + s * 2, h = 13 + s;
    P.rect(dx - h - 2, dy - h - 2, 2 * h + 4, 2 * h + 4, K.concD, 1); P.rect(dx - h, dy - h, 2 * h, 2 * h, (u, v) => (Math.floor(u + 400) % 4 === 0 || Math.floor(v + 400) % 4 === 0) ? K.steelD : 0x7d899c, 5);
    P.rect(dx - h + 1, dy + h - 6, 9, 5, OWNER, 9);
    for (const t of [0.95, 0.66, 0.4]) for (const q of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) P.line(dx + q[0] * h * 0.72 * t, dy + q[1] * h * 0.72 * t, dx + q[2] * h * 0.72 * t, dy + q[3] * h * 0.72 * t, 1.2, t === 0.66 ? K.white : K.red, 38 - 26 * t);
    for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.line(dx + q[0] * h * 0.72, dy + q[1] * h * 0.72, dx, dy, 1.7, K.white, (u, v) => 36 - 1.9 * Math.max(Math.abs(u - dx), Math.abs(v - dy)));
    P.rect(dx - 3, dy - 3, 6, 6, K.yel, 38); P.rect(dx - 1.5, dy - 1.5, 3, 3, K.black, 38);
    for (let i = 0; i < 7; i++) P.rect(dx + h + 5, dy - h + i * 2.2, 18, 1.4, i % 2 ? K.steelL : K.steelD, 2);
    // halls: pumps and power, the control room
    const hx = dx + h + 5, w0 = mid - hx - 8; if (s > 0) saw(P, hx, dy - h + 21, Math.min(w0, 26 + s * 8), 18 + s * 2, 9, OWNER); else P.gable(hx + 9, dy + 9, 20, 12, 7, OWNER, 4);
    if (s > 1) P.flat(-hw + 18, D - 32, 24, 16, 8, K.conc2), P.rect(-hw + 9, D - 38, 6, 5, OWNER, 9), P.rect(-hw + 18, D - 37, 8, 9, K.glass, 8);
    // the tank farm behind its bund, joined by pipes
    const R = gas ? 8.5 : 9 + s * 0.6, nT = [2, 3, 4, 6, 8][s], cols = s < 2 ? nT : Math.ceil(nT / 2), g = 2 * R + 4, tx = hw - 6 - (cols - 0.5) * g, ty = D - 24 - (nT > cols ? g : 0) - R * 0.3;
    P.rect(tx - R - 3, ty - R - 3, cols * g + 2, (nT > cols ? 2 : 1) * g + 2, K.concD, 2.4); P.rect(tx - R - 1.4, ty - R - 1.4, cols * g - 1.2, (nT > cols ? 2 : 1) * g - 1.2, gas ? K.conc2 : 0xb5a98f, 0.6);
    P.line(tx - R - 14, ty + g / 2 - 2, hw - 8, ty + g / 2 - 2, 1.5, K.yel, 1.6);
    for (let i = 0; i < nT; i++) { const x = tx + (i % cols) * g, y = ty + Math.floor(i / cols) * g; if (gas) { for (let a = 0; a < 6; a++) P.disc(x + Math.cos(a * TAU / 6) * (R - 1), y + Math.sin(a * TAU / 6) * (R - 1), 1.3, K.steelD, 3); P.dome(x, y, R - 0.6, 6, i === 1 ? OWNER : 0xf1f2ef); P.rect(x - 0.7, y - R + 1, 1.4, R, K.steelD, 14); } else { P.tank(x, y, R, 11, i % 5 === 1 ? OWNER : i % 3 === 2 ? K.steelL : 0xf1efe6); P.ring(x, y, R * 0.42, R * 0.42 + 1, K.steelD, 11); } }
    // the pipe bridge to the refinery, its columns and the flare
    const cx = hx + 4; P.line(cx, dy + h + (s ? 20 : 8), tx - R - 4, ty + g / 2 - 2, 2, K.yel, 4);
    if (s > 1) { const n = 1 + s, y = D - 26; for (let i = 0; i < n; i++) { const x = -hw + 38 + i * 9; P.rect(x - 4, y - 5, 8, 10, K.steelD, 3); P.tank(x, y, 3.2, 18 + (i % 2) * 6, i % 2 ? K.steelL : K.white); } P.rect(-hw + 34, y + 6, n * 9, 2, K.yel, 5); }
    const fx = hw - 7, fy = D * 0.14 + 4; P.disc(fx, fy, 6, 0x8d8573, 0.4, { occ: 1 }); P.chimney(fx, fy, 2.6, 30, K.red); M.flame = [fx, fy];
    if (s > 2) { P.chimney(-hw + 8, D - 50, 4, 30, K.roofR); M.smoke.push([-hw + 8, D - 50, 4]); }
    for (let i = 0; i < 1 + s; i++) P.truck(mid - 6 - i * 16, D - 22 + (i % 2), 0, i % 2 ? K.white : OWNER, 13);
    if (!gas) P.disc(wells[0][0] - 14, wells[0][1] + 13, 4.4, 0x2a2730, 0);
    lots(P, -hw, -U, mid, D - 14, 24 + s * 10, sd + 8);
  };

  // ---------------------------------------------------------------- the open pit; lithium: brine drying in basins
  PL.mine = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5, c = ORE[o.raw] || ORE.eisen, sd = (o.seed | 0) + 4, lith = o.raw === 'lith', split = hw * 0.24; M.smoke = [];
    const rx = hw * 0.62, ry = U * 0.74 + D * 0.2, px = -hw + rx + 1, py = -U + ry + 2, rock = P.tint(c[0], 0.12);
    soil(P, px + 4, py + 2, rx + 8, ry + 9, tone(c[0], 0.2), sd, 0.3);
    if (lith) {
      const B = [0x3fb3c9, 0x5cc7c9, 0x83dccf, 0xb7ecd9, 0xe6f6ea, 0xf6f6ee]; fields(P, px - rx + 5, py - ry + 6, px + rx, py + ry - 3, sd, 3 + (s >> 1), (id, a, b, e) => { P.pa = 255; const k = B[(id * 5 + sd) % 6]; if (e < 2.6) { Zp.z = 1.4; return hash(a, b, 3) < 0.2 ? 0xffffff : 0xddd3b8; } return e < 4 ? tone(k, 0.3) : hash(Math.floor(a / 4), Math.floor(b), 6) > 0.93 ? tone(k, 0.25) : k; }); digger(P, px + rx * 0.3, py + ry - 5, 2.8);
    } else {
      // terraces cut into the rock, bent as the seam runs, the haul road down along them
      const n = 3 + (s > 1 ? 1 : 0) + (s > 3 ? 1 : 0), at = (u, v) => (Math.pow(Math.pow(Math.abs(u - px) / rx, 2.5) + Math.pow(Math.abs(v - py) / ry, 2.5), 0.4) + (noise(u * 0.035 + 20, v * 0.035 + 20, sd) - 0.5) * 0.52 + (noise(u * 0.12 + 20, v * 0.12 + 20, sd + 1) - 0.5) * 0.1);
      P.rect(px - rx, py - ry, 2 * rx, 2 * ry, (u, v) => {
        const d = at(u, v); if (d > 0.9) return -1; const q = (0.9 - d) / 0.9 * (n + 0.4), k = Math.min(n, Math.floor(q)), e = q - k, sun = P.lit(px - u, py - v) / Math.hypot(u - px || 1, v - py || 1), seam = o.raw === 'kohle' ? k % 2 === 1 : k === n;
        const base = seam ? mix(rock, c[1], o.raw === 'kohle' ? 0.85 : 0.55) : tone(rock, 0.1 - 0.085 * k); if (e < 0.2 && k < n + 1) return tone(base, sun > 0 ? 0.1 : -0.42); if (e < 0.27) return tone(base, 0.2); const h = hash(u, v, 12); return h > (seam ? 0.88 : 0.985) ? c[2] : h < 0.05 ? tone(base, -0.12) : base;
      }, 0, { occ: 1 });
      const road = []; for (let i = 0; i <= 26; i++) { const a = 0.5 + i / 26 * 4.6, k = 0.86 - i / 26 * 0.52; road.push(px + Math.cos(a) * rx * k * 0.96, py + Math.sin(a) * ry * k * 0.96); } const rc = tone(rock, 0.24); P.road(road, 4.6, { col: rc, rim: tone(rock, -0.24), dash: false });
      for (let i = 0; i < 1 + s; i++) { const k = 2 * (3 + i * 4); if (k + 3 < road.length) dumper(P, road[k], road[k + 1], Math.atan2(road[k + 3] - road[k + 1], road[k + 2] - road[k]) + (i % 2 ? Math.PI : 0), c[1]); }
      digger(P, px - rx * 0.06, py - ry * 0.02, 0.6 + (sd % 5)); if (s > 1) digger(P, px + rx * 0.2, py - ry * 0.34, 3.6);
      M.dust = [px - rx * 0.02, py];
    }
    // the works: the yard, the hall where the rock is broken and washed, belts, heaps, settling basins
    const x0 = split + 5; apron(P, x0, -U + 2, hw, D, 16, sd); apron(P, -hw, D - 25, x0 + 14, D, 16, sd + 2); street(P, M, hw, D); const w = hw - x0;
    saw(P, x0 + 7, D - 45 - s * 2, w - 13, 22 + s * 2, 11, OWNER); M.hall = [x0 + w / 2, D - 34];
    belt(P, px + rx * 0.42, py + ry * 0.3, x0 + 14, D - 40 - s * 2); M.belt = [px + rx * 0.42, py + ry * 0.3, x0 + 14, D - 40 - s * 2];
    const top = -U + 6, bot = D - 50 - s * 2, m = bot - top; if (!lith) { belt(P, x0 + w * 0.6, bot + 6, x0 + w * 0.5, top + m * 0.42, 0x3b3b46); heap(P, x0 + w * 0.42, top + m * 0.3, w * 0.36, m * 0.27, c, sd + 1); if (s > 0) heap(P, x0 + w * 0.76, top + m * 0.52, w * 0.18, m * 0.2, c, sd + 2); if (s > 1) heap(P, x0 + w * 0.76, top + m * 0.14, w * 0.17, m * 0.12, [c[0], c[0], tone(c[0], 0.3)], sd + 3); }
    else for (let i = 0; i < 2 + s; i++) heap(P, x0 + w * (0.28 + 0.42 * (i % 2)), top + 8 + (i >> 1) * 14, 9, 6, ORE.lith, sd + i);
    if (s > 0) { const y = D - 20; P.tank(-hw + 9, y, 5, 8, OWNER); if (s > 1) P.tank(-hw + 21, y, 5, 8, K.white); }
    if (s > 1) for (let i = 0; i < s - 1; i++) { const x = -hw * 0.42 + i * 17, y = D - 22; P.disc(x, y, 7.4, K.conc2, 3); P.disc(x, y, 6, i % 2 ? K.waterD : 0x7fb9b0, 2); P.line(x - 5.6, y, x + 5.6, y, 1, K.steelL, 3.4); P.disc(x, y, 1.2, K.steelD, 4); }
    if (s > 2) { P.chimney(hw - 7, bot - 2, 4, 30, K.roofR); M.smoke.push([hw - 7, bot - 2, 4]); }
    // the winding tower, for what lies deeper: legs, the wheel on top (it turns)
    { const x = x0 + 5, y = D - 22; P.rect(x - 7, y - 5, 14, 10, K.steelD, 6); P.line(x - 6, y - 4, x, y, 1.6, OWNER, 18); P.line(x + 6, y - 4, x, y, 1.6, OWNER, 18); P.line(x - 6, y + 4, x, y, 1.6, OWNER, 18); P.line(x + 6, y + 4, x, y, 1.6, OWNER, 18); M.wheel2 = [x, y, 4.6]; }
    for (let i = 0; i < 2 + s; i++) { const x = split + 26 + i * 10; if (x < hw - 6) P.truck(x, D - 20, Math.PI / 2, i % 2 ? K.yel : OWNER, 10); }
    lots(P, x0, -U, hw, D - 14, 16 + s * 6, sd + 9);
  };

  // ---------------------------------------------------------------- the dam in its valley
  PL.damm = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5, sd = (o.seed | 0) + 6, y0 = U * 0.02, w = hw * 0.74, sag = 13 + s * 2, T = 11 + s;
    const rock = P.tint(P.land === 2 ? 0xb9c3d2 : P.land === 1 ? 0xc79a63 : 0xa09a86, 0.25), arch = (x) => y0 + sag * (1 - (x / w) * (x / w)) - 4;
    // the lake, up to the wall
    water(P, 0, -U * 0.36, hw * 0.84, U * 0.66, sd, (u, v) => v > arch(u) + 1 || (Math.abs(u) > w && v > y0 - 6), rock);
    // cliffs on both sides
    for (const q of [-1, 1]) { const x = q * (w + 3), r = rng(sd + q); for (let i = 0; i < 16; i++) { const X = x + (r() - 0.35) * q * 17, Y = y0 - 10 + r() * 36, a = 3 + r() * 5; if (Math.abs(X) + a < P.W2 + 6) P.disc(X, Y, a, (dx, dy, d) => { const l = -(dx + dy) / a * 0.7 + (hash(dx, dy, i) - 0.5) * 0.5; return l > 0.4 ? tone(rock, 0.22) : l > -0.3 ? rock : tone(rock, -0.24); }, (dx, dy, d) => 3 + (a - d) * 1.4, { occ: 1 }); } }
    // the river below
    const rv = 9 + s * 1.4, bend = (sd % 2 ? 1 : -1) * 14, xr = (v) => bend * Math.pow((v - y0) / (D - y0), 2); P.rect(-60, y0 + sag, 120, D + 8 - y0 - sag, (u, v) => { const d = Math.abs(u - xr(v)) + (noise(u * 0.1 + 9, v * 0.1 + 9, sd) - 0.5) * 5; if (d > rv + 3) return -1; if (d > rv) { P.pa = 254; return hash(u, v, 3) < 0.25 ? 0x9a968c : rock; } return d > rv - 1.5 ? K.waterL : v < y0 + sag + T + 14 && hash(Math.floor(u / 2), Math.floor(v / 2), 5) < 0.4 ? 0xffffff : hash(Math.floor(u), Math.floor(v / 5), 6) > 0.9 ? K.waterL : K.water; }, 0.1, { occ: 1 });
    // the wall: an arch of concrete, its crown a road, the face going down in steps
    const steps = 26, up = [], dn = []; for (let i = 0; i <= steps; i++) { const x = -w - 5 + (2 * w + 10) * i / steps, t = 1 - Math.min(1, Math.abs(x) / w); up.push([x, arch(x)]); dn.push([x, arch(x) + 6 + T * Math.sqrt(t) * 1.3]); }
    const pts = []; for (const q of up) pts.push(q[0], q[1]); const face = pts.slice(); for (let i = steps; i >= 0; i--) face.push(dn[i][0], dn[i][1]);
    P.poly(face, (u, v) => { const k = (v - arch(u) - 6) / T; return Math.floor(u + 400) % 11 === 0 ? tone(K.conc, -0.14) : k > 0 && Math.floor(k * 4) % 2 ? tone(K.conc, -0.06) : k < 0 ? K.conc : tone(K.conc, 0.04); }, (u, v) => { const k = Math.max(0, (v - arch(u) - 6) / T); return 22 - 15 * k; }, { occ: 1 });
    for (let i = 0; i < steps; i++) { P.line(up[i][0], up[i][1] + 3, up[i + 1][0], up[i + 1][1] + 3, 4, K.asph, 22); P.line(up[i][0], up[i][1] + 0.6, up[i + 1][0], up[i + 1][1] + 0.6, 1, K.white, 23.4); }
    for (const q of [-1, 1]) { P.road([q * (w + 2), y0 - 1, q * (w + 12), y0 + 2, q * (hw + 5), y0 + 6], 6, { dash: false }); } M.gates = [[-hw - 5, y0 + 6], [hw + 5, y0 + 6]];
    // spillways and the gate towers in the owner's colour
    const n = [1, 2, 3, 3, 4][s]; M.fall = []; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 10, y = arch(x); P.rect(x - 2.6, y + 5, 5.2, T * 1.3 + 3, (u, v) => hash(Math.floor(u), Math.floor(v / 3), 4) < 0.4 ? K.waterL : 0xffffff, (u, v) => 21 - 14 * Math.max(0, (v - y - 6) / T)); P.rect(x - 4.4, y - 2, 1.8, 9, K.concD, 25); P.rect(x + 2.6, y - 2, 1.8, 9, K.concD, 25); P.rect(x - 2.6, y - 1.6, 5.2, 3, OWNER, 26); M.fall.push([x, y + 8 + T * 1.3]); }
    for (const q of [-1, 1]) { const x = q * w * 0.62; P.flat(x, arch(x) + 2, 10, 9, 27, K.conc2); P.rect(x - 3, arch(x) - 0.4, 6, 5, OWNER, 27); }
    // the power house on the bank, its transformers and pylons
    const ax = rv + 12 + Math.max(0, bend * 0.4), ay = y0 + sag + T + 7; apron(P, ax, ay, hw, D, 14, sd + 1); P.road([hw - 5, D + 2, hw - 5, y0 + 7], 6, { dash: false }); M.gates.push([hw - 5, D + 2]);
    const bw = hw - ax - 18, bh = Math.max(11, Math.min(20, (D - ay) * 0.44)); saw(P, ax + 4, ay + 4, bw, bh, 11, OWNER); for (let i = 0; i < 2 + (s >> 1); i++) P.rect(ax - 7 - (s > 2 ? 2 : 0), ay + 6 + i * 7, 12, 3.4, K.steelD, 4);
    for (let i = 0; i < 2 + s; i++) { const x = ax + 7 + i * 8; if (x > hw - 14) break; P.rect(x - 2.6, D - 12, 5.4, 6.4, K.steel, 5); for (let j = 0; j < 3; j++) P.rect(x - 2 + j * 2, D - 13, 1, 2, K.roofB, 7); }
    for (let i = 0; i < 2; i++) { const x = -rv - 16 - i * 24, y = D - 10 - i * 11; if (x > -hw + 6) { P.rect(x - 4, y - 4, 8, 8, K.conc2, 0.6, { occ: 1 }); P.line(x - 7, y, x + 7, y, 1.2, K.steelD, 20); P.line(x - 5, y - 3, x + 5, y - 3, 1, K.steelD, 17); P.rect(x - 1.2, y - 3.6, 2.4, 7.2, K.steelL, 21); } }
    if (s > 1) { P.boat(-hw * 0.3, -U * 0.55, 0.5, 11, K.white, true); P.boat(hw * 0.26, -U * 0.72, 2.4, 9, OWNER, false); }
    if (s > 2) P.flat(-rv - 26, y0 + sag + T + 12, 18, 11, 7, K.roofT);
    const r = rng(sd + 40); for (let i = 0; i < 24 + s * 7; i++) { const x = (r() - 0.5) * 2 * (P.W2 + 4), y = (r() - 0.5) * 2 * (P.D + 2), q = 2.8 + r() * 2; if (P.free(x, y, q * 1.6, q * 1.6, 0, 0)) P.tree(x, y, q); }
  };

  // ---------------------------------------------------------------- the sawmill: the wood felled in lanes, the yard with its logs
  const logs = (P, x, y, w, n, a) => P.at(x, y, a || 0, () => { for (let j = 0; j < n; j++) { P.rect(-w / 2, -n + j * 2, w, 1.8, j % 2 ? 0xa06f42 : 0x84562f, 3 + Math.min(j, n - 1 - j) * 0.9); P.rect(w / 2 - 0.4, -n + j * 2, 1.3, 1.8, 0xecca92, 3.4 + Math.min(j, n - 1 - j) * 0.9); P.rect(-w / 2 - 0.9, -n + j * 2, 1.3, 1.8, 0xd9b27c, 3.4 + Math.min(j, n - 1 - j) * 0.9); } });
  const planks = (P, x, y, w, h, i) => P.rect(x, y, w, h, (u, v) => Math.floor(v - y) % 3 === 2 ? 0xb98a56 : i % 2 ? 0xe6c48c : 0xd9b27c, 5);
  PL.wald = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5, sd = (o.seed | 0) + 8, r = rng(sd), y1 = s ? Math.min(-1, D - 60 - s * 2) : -3; M.smoke = [];
    soil(P, 0, -U * 0.46, hw * 1.02, U * 0.62, P.land === 2 ? 0xd4dce8 : P.land === 1 ? 0xcfa868 : 0xa59763, sd, 0.4);
    track(P, [hw * 0.1, y1 + 8, hw * 0.06, -U * 0.4, -hw * 0.3, -U * 0.62, -hw * 0.72, -U * 0.58], 5); track(P, [hw * 0.06, -U * 0.4, hw * 0.44, -U * 0.66, hw * 0.8, -U * 0.6], 5);
    apron(P, -hw, y1, hw, D, 16, sd); street(P, M, hw, D);
    // the mill in the owner's colour, the saw table with its log, the kiln
    const w = hw * 0.72, h = 20 + s * 2, x = hw - 7 - w, y = y1 + 7; saw(P, x, y, w, h, 10, OWNER); P.rect(x - 22, y + h / 2 - 4, 22, 8, K.steelD, 3); for (let i = 0; i < 6; i++) P.rect(x - 21 + i * 3.6, y + h / 2 - 3, 1.4, 6, K.steelL, 3.4); M.saw = [x - 3, y + h / 2, 5];
    if (s > 0) P.gable(x + 14, y + h + 12, 28, 13, 7, K.roofB, 4); if (s > 1) { P.chimney(x + 34, y + h + 11, 3.6, 28, K.roofR); M.smoke.push([x + 34, y + h + 11, 3.6]); }
    // stacks: logs on the left, planks before the hall, the cone of sawdust
    const n = 3 + s, c = s < 2 ? 2 : 3, lw = Math.min(24, (hw + x - 24) / c - 4); for (let i = 0; i < n + (s > 2 ? 2 : 0); i++) { const X = -hw + 8 + lw / 2 + (i % c) * (lw + 5), Y = y1 + 13 + Math.floor(i / c) * 16; if (Y < D - 29) logs(P, X, Y, lw, 6); }
    for (let i = 0; i < 2 + s * 2; i++) { const X = x + 34 + (s > 1 ? 8 : 0) + (i % 5) * 9, Y = y + h + 7 + Math.floor(i / 5) * 8; if (X < hw - 9 && Y < D - 19) planks(P, X, Y, 7, 6, i); }
    if (s > 0) heap(P, x - 11, y + h + 9, 8, 6, [0, 0xe0bd84, 0xf4dcae], sd + 2);
    // felled ground: stumps, trunks lying, a harvester; the standing wood round it, thinner towards the lanes
    for (let i = 0; i < 26 + s * 9; i++) { const X = (r() - 0.5) * 2 * hw * 0.86, Y = -U * 0.46 + (r() - 0.5) * U * 0.84; if (!P.free(X, Y, 3, 3, 0, 1) && P.Z[Math.round(P.Y(X, Y)) * P.w + Math.round(P.X(X, Y))] > 0.3) continue; P.disc(X, Y, 1.8, 0xdcb680, 1.6); P.disc(X, Y, 0.8, 0xa87a4a, 1.8); }
    logs(P, -hw * 0.42, -U * 0.36, 20, 4, 0.2); if (s > 0) logs(P, hw * 0.5, -U * 0.36, 20, 4, -0.25); if (s > 1) logs(P, -hw * 0.02, -U * 0.76, 18, 3, 0.1);
    digger(P, hw * 0.24, -U * 0.5, 5.7); if (s > 1) P.truck(-hw * 0.5, -U * 0.6, 3.05, 0x9a6b3f, 14);
    for (let i = 0; i < 90 + s * 40; i++) { const a = Math.PI + r() * Math.PI, d = 0.8 + r() * 0.3, X = Math.cos(a) * hw * d * 1.04, Y = Math.sin(a) * U * d * 1.08 - 3 + (r() < 0.25 ? r() * 14 : 0), q = 3.4 + r() * 2.4; if (Y < y1 - 7 && Math.abs(X) < P.W2 + 5 && Y > -P.U - 5) P.tree(X, Y, q, P.land === 1 ? 0 : P.land); }
    for (let i = 0; i < 1 + s; i++) P.truck(-hw + 14 + i * 17, D - 21, 0, i % 2 ? 0x9a6b3f : OWNER, 13);
    lots(P, -hw, y1, hw, D - 14, 10 + s * 6, sd + 9);
  };

  // ---------------------------------------------------------------- the farm: fields of all kinds, the yard with barn and silos
  PL.farm = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5, sd = (o.seed | 0) + 12, y1 = D - (s > 1 ? 54 + s : 34 + s * 3), x1 = hw * (0.1 + 0.06 * s);
    const F = [0xe6c45c, 0xc7a94a, 0xf0d680, 0x93b552, 0xd9ab46, 0xa98f55, 0x7ea548], pick = (id) => F[(id * 3 + sd) % 7], n = 4 + (s >> 1), yd = (u, v) => u < x1 + 5 && v > y1 - 5;
    fields(P, -hw, -U, hw, D - 17, sd, n, (id, a, b, e) => { const k = pick(id), c = P.tint(k, 0.1), t = (id * 5 + sd) % 3, q = t ? Math.floor(a + 900) : Math.floor(b + 900), h = hash(a, b, id); if (k === 0xa98f55) return q % 3 === 0 ? tone(c, -0.16) : c; Zp.z = id % 3 ? 1.6 : 0.8; P.pa = 255; return q % 12 === 0 ? tone(c, -0.2) : q % 4 === 0 ? tone(c, -0.08) : h > 0.94 ? tone(c, 0.24) : c; }, yd);
    P.road([-hw - 7, D - 9, hw + 7, D - 9], 7, { dash: s > 1 }); M.gates = [[-hw - 7, D - 9], [hw + 7, D - 9]];
    apron(P, -hw, y1, x1, D - 3, 14, sd + 1); P.road([-hw - 7, D - 9, x1, D - 9], 7, { dash: s > 1 });
    // barns, the house in its garden, the silos
    const bw = 34 + s * 4; P.gable(-hw + 7 + bw / 2, y1 + 13, bw, 18 + s, 9, OWNER, 4); P.rect(-hw + 3 + bw / 2, y1 + 22 + s / 2, 8, 2.4, K.navy, 5); if (s > 1) P.gable(-hw + 7 + bw / 2 - 3, y1 + 34, bw - 6, 10 + s, 7, K.roofR, 4);
    silos(P, -hw + bw + 16, y1 + 9, [2, 2, 4, 4, 6][s], 5.4, K.steelL); const gx = -hw + bw + 34; if (gx + 14 < x1) P.house(gx + 8, y1 + 12, 15, 11, 0, K.roofR, 6); if (s > 2) for (let i = 0; i < s - 1; i++) { const X = gx - 2, Y = y1 + 24 + i * 7; if (Y < D - 20) P.rect(X, Y, x1 - X - 5, 5.6, (u) => Math.floor(u + 400) % 4 === 0 ? K.white : K.glass, 5); }
    for (let i = 0; i < 5 + s; i++) { const q = rng(sd + i), X = x1 + 14 + q() * (hw - x1 - 24), Y = y1 - 4 + q() * 14; bale(P, X, Y); }
    P.truck(-hw + 14, D - 18, 0, OWNER, 12);
    M.tractor = [[-hw * 0.5, -U + 9, -hw * 0.5, y1 - 12], [hw * 0.56, -U + 9, hw * 0.56, D - 26]].slice(0, s > 1 ? 2 : 1);
    hedge(P, -hw, -U - 2, hw, -U - 1, sd, 0.45); hedge(P, hw + 1, -U, hw + 1, D - 18, sd + 1, 0.5); hedge(P, -hw - 1, -U, -hw - 1, y1 - 5, sd + 2, 0.55); hedge(P, x1 + 3, y1 - 4, x1 + 3, D - 16, sd + 3, 0.3);
  };

  // ---------------------------------------------------------------- the plantation: rows that follow the slope
  PL.plantage = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5, raw = o.raw || 'wein', c = CROP[raw] || CROP.wein, sd = (o.seed | 0) + 14, y1 = D - (s > 1 ? 54 + s : 33 + s * 3), x0 = hw * (0.02 - 0.05 * s), big = raw === 'frucht' || raw === 'kakao', yd = (u, v) => u > x0 - 5 && v > y1 - 5, g = P.tint(c[2], 0.3), step = big ? 9 : raw === 'baumw' ? 5 : 6;
    fields(P, -hw, -U, hw, D - 17, sd, 3 + (s >> 1), (id, a, b, e) => {
      const f = ((id * 7 + sd) % 5 - 2) * 0.16, v = b + a * f + 5 * Math.sin(a / 23 + id), k = Math.floor((v + 900) / step), t = (v + 900) - k * step, ga = hash(a, b, 4) < 0.08 ? tone(g, -0.08) : g; if (e < 3) return ga;
      if (big) { const X = (a + 900 + (k & 1) * step / 2) % step - step / 2, Y = t - step / 2, d = Math.hypot(X, Y); if (d > 3.9) return ga; Zp.z = 6 - d; P.pa = 255; const l = P.lit(X, Y) / 4 + (hash(a, b, 6) - 0.5) * 0.4; return hash(a, b, 5) > 0.88 ? c[1] : tone(c[0], l > 0.35 ? 0.26 : l > -0.3 ? 0.06 : -0.2); }
      const w = raw === 'baumw' ? 3.4 : 3.2; if (t > w) return ga; P.pa = 255; Zp.z = raw === 'wein' ? 4 : 3; const h = hash(a, b, 5); return h > (raw === 'baumw' ? 0.6 : 0.92) ? c[1] : raw === 'wein' && Math.floor(a + 900) % 7 === 0 ? K.woodD : t < 1.3 ? tone(c[0], 0.22) : tone(c[0], h < 0.3 ? -0.12 : 0);
    }, yd);
    P.road([-hw - 7, D - 9, hw + 7, D - 9], 7, { dash: s > 1 }); M.gates = [[-hw - 7, D - 9], [hw + 7, D - 9]]; apron(P, x0, y1, hw, D - 3, 14, sd + 1); P.road([x0, D - 9, hw + 7, D - 9], 7, { dash: s > 1 });
    // the press house, the drying floor or the barrels, crates of the harvest
    const bw = Math.min(hw - x0 - 30, 32 + s * 5); P.gable(hw - 7 - bw / 2, y1 + 13, bw, 17 + s, 9, OWNER, 4); for (let i = 0; i < 3; i++) P.rect(hw - 7 - bw + 6 + i * bw * 0.3, y1 + 17, 4, 2.4, K.glass, 11); if (s > 1) P.gable(hw - 6 - bw * 0.36, y1 + 33, bw * 0.7, 11 + s, 7, raw === 'wein' ? K.roofR : K.roofB, 4);
    const fx = x0 + 6, fw = hw - 7 - bw - fx - 5; if (raw === 'wein' || raw === 'frucht') { for (let i = 0; i < 4 + s * 2; i++) { const X = fx + 3 + (i % 3) * 7, Y = y1 + 8 + Math.floor(i / 3) * 6; if (raw === 'wein') { P.rect(X - 2.6, Y - 2, 5.4, 4, (u) => Math.floor(u - X + 9) % 3 === 0 ? K.steelD : 0xa06f42, 4); } else P.rect(X - 2.8, Y - 2.2, 5.6, 4.4, (u, v) => hash(u, v, 3) < 0.7 ? c[1] : 0xc99a5a, 2.4); } }
    else { P.rect(fx, y1 + 5, fw, 19 + s * 2, 0xe4d6b8, 0.5, { occ: 1 }); for (let i = 0; i * 6 < fw - 5; i++) P.rect(fx + 2 + i * 6, y1 + 7, 4.4, 15 + s * 2, (u, v) => hash(u, v, 5) < 0.2 ? tone(c[1], 0.2) : tone(c[1], i % 2 ? -0.05 : -0.2), 0.9); }
    if (s > 2) for (let i = 0; i < 3; i++) P.tank(fx + 5 + i * 11, D - 19.5, 4.6, 9, i ? K.steelL : OWNER);
    P.truck(hw - 18, D - 18, 0, K.white, 12); M.tractor = [[-hw * 0.7, D - 17, -hw * 0.7, -U + 12]];
    hedge(P, -hw, -U - 2, hw, -U - 1, sd, 0.5); hedge(P, -hw - 1, -U, -hw - 1, D - 20, sd + 1, 0.5); hedge(P, hw + 1, -U, hw + 1, y1 - 6, sd + 2, 0.55);
  };

  // ---------------------------------------------------------------- the cattle yard: paddocks behind their rails
  const COWS = [[0xf4f1ea, 0x3a3136], [0x9a6240, 0x9a6240], [0xf4f1ea, 0x8a5636]];
  const cow = (P, x, y, a, k) => P.at(x, y, a, () => { const c = COWS[k % 3]; P.rect(-2.8, -1.5, 5, 3, c[0], 2.6); P.rect(-1.6, -1.5, 1.8, 1.8, c[1], 2.8); P.rect(0.8, 0, 1.2, 1.5, c[1], 2.8); P.rect(2.2, -0.9, 1.6, 1.8, tone(c[1], -0.1), 3); });
  PL.hof = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5, sd = (o.seed | 0) + 16, r = rng(sd), y1 = D - (s > 1 ? 52 + 2 * s : 36 + s * 3), cols = P.land === 2 ? [0xdce4ee, 0xcfd9e8, 0xe6ecf5] : P.land === 1 ? [0xc8b56c, 0xb9ad62, 0xd6bd7a] : [0x9ccb68, 0x86b752, 0xacd277];
    fields(P, -hw, -U, hw, y1 - 1, sd, 2 + (s > 0) + (s > 2), (id, a, b, e) => { if (e < 3.2) { const post = Math.floor(a + b + 900) % 6 === 0; if (e < 2.2) return tone(P.tint(cols[0], 0.3), -0.06); Zp.z = post ? 3.6 : 2.6; return post ? K.woodD : 0xb98a56; } const c = P.tint(cols[id % 3], 0.3), h = hash(a, b, id); return noise(a * 0.08 + 40, b * 0.08 + 40, id) > 0.68 ? tone(c, -0.07) : h > 0.97 ? 0xf4e58a : h < 0.05 ? tone(c, -0.12) : c; });
    M.cows = []; for (let i = 0; i < 9 + s * 5; i++) for (let t = 0; t < 9; t++) { const x = (r() - 0.5) * 2 * (hw - 12), y = -U + 10 + r() * (y1 + U - 20), i0 = Math.round(P.Y(x, y)) * P.w + Math.round(P.X(x, y)); let ok = true; for (let v = -4; v <= 4 && ok; v += 2) for (let u = -5; u <= 5; u++) { const j = i0 + v * P.w + u; if (P.C[j] < 0 || P.Z[j] > 0.5) { ok = false; break; } } if (!ok || M.cows.some((q) => Math.hypot(q[0] - x, q[1] - y) < 9)) continue; M.cows.push([x, y, r() * TAU, i]); break; }
    for (let i = 0; i < 1 + (s > 1); i++) { const x = (i ? 0.5 : -0.4) * hw, y = -U * 0.55; P.rect(x - 7, y - 2, 14, 4.4, K.woodD, 3); P.rect(x - 6, y - 1, 12, 2.4, 0xe0c060, 3.4); }
    apron(P, -hw, y1, hw, D, 16, sd + 1); street(P, M, hw, D);
    // long stables, the milk tanks, hay under its roof
    const n = s < 2 ? 1 : 2, bw = hw * (s < 2 ? 1 : 0.86), bh = n < 2 ? 18 : 13 + s; for (let i = 0; i < n; i++) { const y = y1 + 8 + i * (bh + 4); P.gable(-hw + 7 + bw / 2, y + bh / 2 - 1, bw, bh, 8, i ? K.roofR : OWNER, 4); for (let k = 0; k < 6; k++) P.rect(-hw + 13 + k * bw / 6, y + bh * 0.62, 4, 2, K.glass, 10); }
    const x = -hw + bw + 18; silos(P, x, y1 + 10, 1 + Math.min(3, s), 5.6, K.steelL); P.rect(x + 20, y1 + 5, hw - x - 27, 16 + s, K.concD, 2); for (let i = 0; i < 6 + s * 2; i++) { const X = x + 24 + (i % 4) * 6.4, Y = y1 + 9 + Math.floor(i / 4) * 6.4; if (X < hw - 9 && Y < y1 + 19 + s) bale(P, X, Y); }
    if (s > 1) P.flat(hw - 18, D - 24, 22, 12, 7, K.white); P.truck(x + 4, D - 20, 0, OWNER, 13); if (s > 1) P.truck(x + 20, D - 20, 0, K.white, 13);
    hedge(P, -hw, -U - 2, hw, -U - 1, sd, 0.4); hedge(P, hw + 1, -U, hw + 1, y1 - 4, sd + 1, 0.4); hedge(P, -hw - 1, -U, -hw - 1, y1 - 4, sd + 2, 0.4); lots(P, -hw, y1, hw, D - 14, 8 + s * 4, sd + 9);
  };

  // ---------------------------------------------------------------- the fishery: net cages on the lake, jetties, the cold store
  PL.fang = function (P, s, M, o) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5, sd = (o.seed | 0) + 18, y1 = D - (s > 1 ? 56 + 2 * s : 38 + s * 3), r = rng(sd); M.fish = [];
    water(P, 0, -U * 0.36, hw * 0.94, (y1 + U) * 0.66, sd, (u, v) => v > y1 + 2);
    P.rect(-hw + 8, y1 - 5, 2 * hw - 16, 8, (u) => Math.floor(u + 400) % 3 ? 0xc9a572 : 0xa9835a, 1.8, { occ: 1 });   // the wooden quay
    apron(P, -hw, y1, hw, D, 16, sd + 1, false); P.rect(-hw + 8, y1 - 5, 2 * hw - 16, 6, (u) => Math.floor(u + 400) % 3 ? 0xc9a572 : 0xa9835a, 1.8, { occ: 1 }); street(P, M, hw, D);
    // jetties with boats
    const nj = 1 + (s > 0) + (s > 2); for (let i = 0; i < nj; i++) { const x = nj === 1 ? -hw * 0.3 : -hw * 0.62 + i * hw * 1.24 / (nj - 1), l = 24 + s * 4; P.rect(x - 2, y1 - 5 - l, 4, l, (u, v) => Math.floor(v + 400) % 3 ? 0xc9a572 : 0xa9835a, 1.8, { occ: 1 }); for (let j = 0; j < 2 + (s >> 1); j++) for (const q of [-1, 1]) if (r() < 0.8) P.boat(x + q * 9, y1 - 12 - j * 11, q > 0 ? 0 : Math.PI, 12 + s * 0.6, [K.white, OWNER, 0x3e6fc4, 0xd99a35, 0xc94b36][Math.floor(r() * 5)], r() < 0.4); }
    // round cages: a floating ring, the net over it, fish under it
    const nc = 3 + s * 2, R = 8 + s * 0.4; for (let i = 0, k = 0; k < nc && i < 300; i++) { const x = (r() - 0.5) * 1.5 * hw, y = -U + 14 + r() * (y1 + U - 38), wet = (a, b) => { const q = P.C[Math.round(P.Y(a, b)) * P.w + Math.round(P.X(a, b))]; return q >= 0 && P.Z[Math.round(P.Y(a, b)) * P.w + Math.round(P.X(a, b))] <= 0.2 && q !== K.waterL; }; let ok = !M.fish.some((q) => Math.hypot(q[0] - x, q[1] - y) < 2 * R + 4); for (let a = 0; a < TAU && ok; a += 0.5) if (!wet(x + Math.cos(a) * (R + 3), y + Math.sin(a) * (R + 3))) ok = false; if (!ok) continue; k++; P.disc(x, y, R, (dx, dy, d) => d > R - 1.8 ? (Math.floor(Math.atan2(dy, dx) * 5 + 40) % 2 ? K.yel : 0x3b3b46) : (Math.floor(dx + 40) % 4 === 0 || Math.floor(dy + 40) % 4 === 0) ? 0x3b85a8 : 0x2f7699, (dx, dy, d) => d > R - 1.8 ? 1.8 : 0.1, { occ: 1 }); M.fish.push([x, y, R - 3]); }
    // the halls, ice tower, round tanks for the young fish, crates and nets
    const bw = hw * 0.8, bh = 19 + s * 2; saw(P, -hw + 7, y1 + 7, bw, bh, 9, OWNER); P.flat(-hw + 7 + bw + 14, y1 + 15, 20, 15, 9, K.white); P.rect(-hw + bw + 13, y1 + 10, 6, 5, 0x5aa9d8, 10); if (s > 1) P.gable(-hw + 7 + bw / 2, y1 + bh + 15, bw - 10, 11, 7, K.roofT, 4);
    const x = -hw + bw + 40; for (let i = 0; i < 2 + s; i++) { const X = x + (i % 3) * 15, Y = y1 + 14 + Math.floor(i / 3) * 15; if (X > hw - 8 || Y > D - 22) continue; P.disc(X, Y, 6.6, K.conc2, 3.4); P.disc(X, Y, 5.2, i % 2 ? K.waterD : K.water, 2.4); P.disc(X, Y, 1, K.steelD, 3.6); }
    P.boxes(-hw + bw + 9, D - 24, Math.min(4, 2 + (s >> 1)), 2, sd, [0x5aa9d8, 0xdfe7ee, 0xd99a35, OWNER]); P.truck(hw - 14, D - 18.5, 0, K.white, 13);
    lots(P, -hw, y1 + 4, hw, D - 14, 10 + s * 5, sd + 9);
  };

  // ---------------------------------------------------------------- what moves there, painted alone (06w_anlagen.js); O.still paints it in for the small sizes
  Object.assign(O.SMALL, {
    pump: [30, (q) => { q.rect(-10, -1.2, 19, 2.4, OWNER, 9); q.rect(-10.5, -2.4, 4, 4.8, K.navy, 9); q.rect(7.4, -2.4, 3.2, 4.8, tone(OWNER, -0.2), 10); q.rect(-1.4, -2, 2.8, 4, K.steelL, 8); }],
    trac: [16, (q) => { q.rect(-4, -3, 3.4, 1.8, K.black, 2.4); q.rect(-4, 1.2, 3.4, 1.8, K.black, 2.4); q.rect(1.6, -2.2, 2, 1.2, K.black, 1.6); q.rect(1.6, 1, 2, 1.2, K.black, 1.6); q.rect(-3, -1.4, 7, 2.8, K.red, 4); q.rect(-2.4, -1.3, 2.6, 2.6, K.white, 6); q.rect(-7.4, -4, 2.4, 8, K.steelD, 2); }],
    cow0: [12, (q) => cow(q, 0, 0, 0, 0)], cow1: [12, (q) => cow(q, 0, 0, 0, 1)], cow2: [12, (q) => cow(q, 0, 0, 0, 2)],
    wheel2: [14, (q) => { q.rect(-5, -1.1, 10, 2.2, K.black, 21); q.rect(-4, -0.4, 8, 0.8, K.steelL, 21.4); }]
  });
  const still0 = O.still;
  O.still = function (P, M) {
    still0(P, M); const S = (k, x, y, a) => { const m = O.SMALL[k]; P.at(x, y, a || 0, () => m[1](P)); };
    P.at(0, 0, (M.dir || 0) * Math.PI / 2 + (M.rot || 0), () => {
      for (const q of M.pump || []) S('pump', q[0], q[1]); for (const q of M.cows || []) S('cow' + q[3] % 3, q[0], q[1], q[2]); for (const q of M.tractor || []) S('trac', q[0], (q[1] + q[3]) / 2, 1.57); if (M.wheel2) S('wheel2', M.wheel2[0], M.wheel2[1]); if (M.flame) P.disc(M.flame[0] + 1, M.flame[1] - 1, 3, 0xffa030, 34);
    });
  };
});
G.OBEN_FNS[2]();
