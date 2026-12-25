// Pixel version, «Rework»: the places seen from above, made of the parts of 06n_oben.js. Every kind grows
// over ten pictures (towns over the 14 of G.PixArt.cstage); what a level adds follows real sites: a grass
// strip becomes an air base with shelters and two runways, a jetty a naval base with a submarine pen, a
// single launcher a flak battery round its radar. Coordinates are picture pixels (4 per art pixel of the
// landscape) from the building's tile, x to the right, y down; a port is laid out with the sea at +y and
// turned to its coast. `meta` tells 06p_rework.js where the moving things go.
(function () {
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
    sam0: [44, 50, 58, 66, 74, 82, 90, 98, 106, 114], sam1: [44, 50, 58, 66, 74, 82, 90, 98, 106, 114], radar: [36, 42, 50, 58, 66, 74, 82, 90, 98, 106], defense: [40, 46, 54, 62, 70, 78, 86, 94, 102, 110],
    site: [[40, 34, 34], [40, 34, 34], [40, 34, 34], [40, 34, 34]],
    factory: [[54, 40, 42], [66, 48, 50], [80, 58, 58], [92, 66, 66], [104, 76, 74], [114, 84, 82], [124, 92, 90], [134, 100, 96], [144, 106, 102], [154, 112, 110]], cloak: [54, 54, 54, 54, 54, 54, 54, 54, 54, 54]
  };
  const MARG = 14;
  function sheet(kind, s, dir) {
    let q = SIZE[kind][s]; if (typeof q === 'number') q = [q, q, q];
    const m = dir ? [Math.max(q[0], q[1], q[2]), Math.max(q[0], q[1], q[2])] : [q[0], Math.max(q[1], q[2])];
    const P = new O.P(2 * (m[0] + MARG), 2 * (m[1] + MARG)); P.W2 = q[0]; P.U = q[1]; P.D = q[2]; return P;
  }
  // a picture: { p, meta }
  O.build = function (kind, s, o) {
    o = o || {}; if (kind === 'city') return city(s, o);
    const P = sheet(kind, s, kind === 'port'), meta = { kind: kind, s: s, dir: o.dir || 0 };
    if (kind === 'port') P.at(0, 0, [0, 1, 2, 3][o.dir || 0] * Math.PI / 2, () => PL.port(P, s, meta, o)); else PL[kind](P, s, meta, o);
    return { p: P, meta: meta };
  };
  const PL = O.PLACES = {};

  // ---------------------------------------------------------------- air base
  PL.airfield = function (P, s, M) {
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
    const ax0 = -hw * (s < 2 ? 0.1 : 0.72), ax1 = hw * (s < 2 ? 0.72 : 0.86), ay0 = s < 1 ? -44 : s < 4 ? -66 : -72, ay1 = s < 2 ? -20 : -31;
    if (s > 0) P.conc(ax0, ay0, ax1 - ax0, ay1 - ay0, 14); else P.rect(ax0, ay0 + 6, ax1 - ax0, 24, (u, v) => noise(u * 0.2, v * 0.2, 5) < 0.35 ? -1 : 0xb69a6c, 0, { occ: 1 });
    const nH = [1, 1, 2, 3, 3, 4, 4, 5, 5, 5][s], cols = [K.steel, OWNER, K.steel, K.olive, K.steel], hs = s < 1 ? [20, 14] : s < 4 ? [24, 20] : [28, 24];
    for (let i = 0; i < nH; i++) P.hangar(ax0 + hs[0] / 2 + 2 + i * (hs[0] + 6), ay0 - hs[1] / 2 - 3, hs[0], hs[1], 9, s < 1 ? OWNER : cols[(i + (s < 2 ? 1 : 0)) % 5]);
    const hx = ax0 + 4 + nH * (hs[0] + 6);
    if (s === 0) { P.house(hx + 12, ay0 - 4, 11, 8, 0, K.roofR); P.sock(hx + 26, ay0 + 4); }
    // the tower, the terminal with its skylights
    if (s >= 1) { const x = s < 3 ? hx + 12 : ax1 - 8, y = ay0 - 16; if (s >= 3) { const w = Math.max(26, Math.min(48, x - 14 - hx)); P.flat(x - 14 - w / 2, y, w, 17, 6, K.conc, { rim: K.white }); for (let i = 0; i < Math.floor((w - 6) / 8); i++) P.rect(x - 14 - w + 4 + i * 8, y - 5, 5, 10, i % 4 === 3 ? K.glassD : K.glass, 6); } P.disc(x, y, 6.5, K.white, 22); P.ring(x, y, 4.4, 5.8, K.navy, 22); P.disc(x, y, 2.6, K.red, 25); M.tower = [x, y]; }
    // planes on the apron
    const nJ = [2, 3, 4, 5, 6, 7, 8, 10, 12, 12][s], nB = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3][s], bx = ax0 + 22, jx = ax0 + 12 + nB * 38 + (nB ? 6 : 0), two2 = s >= 4;
    for (let i = 0; i < nB; i++) P.prop(bx + i * 38, ay0 + 21, Math.PI / 2, 36, s >= 8 && i === 0 ? 0x687284 : K.olive);
    const per = two2 ? Math.ceil(nJ / 2) : nJ, room = (s >= 7 ? ax1 - 44 : ax1 - 8) - jx, st = Math.min(19, room / per);
    for (let i = 0; i < nJ; i++) P.jet(jx + (i % per) * st + 3, ay0 + (two2 ? 11 + Math.floor(i / per) * 19 : (ay1 - ay0) / 2 + 2), Math.PI / 2, s < 1 ? 15 : 17, i % 5 === 4 ? K.steelD : K.steel);
    if (s >= 7) P.prop(ax1 - 24, (ay0 + ay1) / 2 + 1, Math.PI, 38, 0xeef0f2);
    if (s >= 9) P.wing(-hw * 0.45, 0, 0, 26);
    // fuel, radar dome, helipads, shelters of earth
    const lx = -hw + 12;
    if (s >= 2) for (let i = 0; i < Math.min(3, s - 1); i++) P.tank(lx - 2, ay0 - 16 + i * 14, 5.4, 6, i ? K.white : OWNER);
    if (s >= 4) { P.flat(lx + 14, ay0 - 14, 15, 15, 5, K.conc); P.dome(lx + 14, ay0 - 14, 6, 6, 0xf2f3f2); }
    M.pads = []; if (s >= 3) M.pads.push([lx + 14, ay0 + 9]); if (s >= 5) M.pads.push([lx + 14, ay0 + 29]);
    for (const q of M.pads) P.pad(q[0], q[1], 8.5); if (M.pads[1]) P.heli(M.pads[1][0], M.pads[1][1], -0.7, 15, K.olive);
    if (s >= 5) for (let i = 0; i < Math.min(3, s - 4); i++) P.at(hw - 9, ay0 - 14 + i * 21, Math.PI / 2, () => { P.hangar(0, 0, 15, 17, 6, 0x6ba04a, false); P.rect(-6, 8.5, 12, 3, K.conc2, 0); });
    if (s >= 8) for (const x of [-hw * 0.72, -hw * 0.17, hw * 0.33]) { P.rect(x - 15, 26, 30, 17, K.conc, 0, { occ: 1 }); P.hangar(x, 33, 22, 14, 7, 0x4b5164); }
    if (s >= 1) for (const [x, y] of [[jx + 20, ay1 - 4], [ax0 + 30, ay1 - 4]].slice(0, s >= 4 ? 2 : 1)) P.truck(x, y, 0, K.yel, 9);
    // the road and cars behind the terminal, trees round the rim
    if (s >= 3) { P.road([ax1 - 40, ay0 - 28, ax1 + 8, ay0 - 28], 6, { dash: false }); for (let i = 0; i < 7; i++) P.at(ax1 - 36 + i * 5.4, ay0 - 28, Math.PI / 2, () => P.rect(-2.2, -1.4, 4.4, 2.8, [K.white, 0x3e6fc4, K.red, K.navy, K.yel, K.white, 0x3e6fc4][i], 1.6)); }
    P.trees(26 + s * 5, -P.W2, -P.U, P.W2, ay0 - 6, 31 + s, 0, 4); P.trees(10 + s * 3, -P.W2, rw / 2 + 4, P.W2, P.D + 4, 57 + s, 0, 3.6);
    M.run = { y: 0, x0: -hw, x1: hw, w: rw }; M.run2 = two ? y2 : 0; M.taxi = s >= 2 ? { y: ty, xs: cx } : null; M.hw = hw; M.apron = [ax0, ay0, ax1, ay1];
  };

  // ---------------------------------------------------------------- port and naval base (the sea at +y)
  PL.port = function (P, s, M, o) {
    const hw = P.W2 - 4, far = Math.min(P.D - 4, o.reach || 999), q = 10, top = -P.U + 6;   // q: the edge of the quay
    const shoal = (x0, y0, x1, y1) => { P.rect(x0 - 5, y0, x1 - x0 + 10, y1 - y0 + 5, (u, v) => { const d = Math.max(x0 - u, u - x1, v - y1); return d <= 0 ? 0x6fc0d0 : d + noise(u * 0.2, v * 0.2, 3) * 3 < 5 ? 0x5db0c6 : -1; }, 0, { under: true }); };
    const pier = (x, w, y1, wood) => { if (wood) { P.rect(x - w / 2, q - 4, w, y1 - q + 4, (u, v) => Math.floor(v) % 3 === 0 ? K.woodD : K.wood, 2.5); for (let y = q + 6; y < y1; y += 9) for (const sd of [-1, 1]) P.rect(x + sd * w / 2 - 1, y, 2, 2, K.woodD, 3.5); } else { P.rect(x - w / 2, q - 2, w, y1 - q + 2, (u, v) => Math.floor(v - q) % 14 === 13 ? K.conc2 : Math.abs(u - x) > w / 2 - 1.5 ? 0xe2e1da : K.conc, 3); for (let y = q + 6; y < y1; y += 11) for (const sd of [-1, 1]) P.rect(x + sd * (w / 2 - 1) - 0.8, y, 1.6, 1.6, K.yel, 4); } };
    M.ships = [];
    if (s === 0) {   // a fishing place: a jetty, a hut, two boats
      P.rect(-26, -20, 52, 30, (u, v) => { const n = noise(u * 0.13, v * 0.13, 8), d = Math.hypot(u / 28, (v + 6) / 18); return d + n * 0.4 > 1.1 ? -1 : hash(u, v, 2) < 0.05 ? K.sandD : K.sand; }, 0);
      pier(-4, 6, Math.min(far, 52), true); P.house(-14, -8, 15, 11, 0, K.roofR); P.house(13, -13, 11, 9, 0.2, OWNER); P.boat(8, 26, Math.PI / 2 + 0.1, 19, OWNER); P.boat(-15, 36, -Math.PI / 2, 16, K.roofO);
      for (let i = 0; i < 4; i++) P.rect(4 + i * 4, 0, 3, 3, i % 2 ? K.wood : 0xb98a56, 2); P.trees(9, -40, -32, 40, -6, 5, 0, 4); return;
    }
    // the yard of concrete, its edge with yellow bollards
    P.conc(-hw, top, 2 * hw, q - top, 16); P.rect(-hw, q - 3, 2 * hw, 3, 0xe2e1da, 1); for (let x = -hw + 5; x < hw; x += 9) P.rect(x, q - 2.4, 1.8, 1.8, K.yel, 2);
    const road = s >= 2 ? hw * 0.06 : 0; if (s >= 2) P.road([road, top - 4, road, q - 14], 8);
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
    if (far > 50) { const fl = Math.min(p1 - q - 4, 30 + s * 5); P.destroyer(x1 - 14, q + 6 + fl / 2, Math.PI / 2, fl); if (s >= 6 && s < 9) P.destroyer(x1 + 14, q + 6 + fl / 2, Math.PI / 2, fl); if (s >= 7) P.destroyer(x1 - 28, q + 4 + fl / 2, Math.PI / 2, fl * 0.92); }
    else P.boat(x1 - 12, q + 16, Math.PI / 2, 18, OWNER);
    // the freighter under the cranes
    if (s >= 2) { const l = Math.min(2 * (hw - 6 - (x1 + 22)) * 0.5 + 12, 58 + s * 7); P.freighter(cb - 4, q + 12, 0, l, s % 2 ? 0x2f5d8a : 0x9a3b34, s, s < 4 ? 4 : 5); M.freight = [cb - 4, q + 12, l]; }
    // the submarine pen: a bunker with bays, boats in and before it (after the pens of Saint-Nazaire and Sevmorput)
    if (pen) { const n = s >= 8 ? 4 : s >= 6 ? 3 : 2, w = n * 17 + 6, x0 = -hw + 5; P.rect(x0, q - 1, w, 12, 0x3f8ca6, 0); for (let i = 0; i <= n; i++) P.rect(x0 + i * 17, q - 2, 5, 13, K.concD, 3); P.flat(x0 + w / 2, q - 14, w, 28, 11, K.conc, { rim: 0xe4e3dd }); for (let i = 0; i < n; i++) { P.flat(x0 + 11.5 + i * 17, q - 14, 11, 18, 13, 0xb9bbb9); P.rect(x0 + 9.5 + i * 17, q - 16, 4, 4, i === 0 ? OWNER : K.white, 13); } M.pen = [x0 + 11.5, q + 8, n]; for (let i = 1; i < n; i += 2) P.submarine(x0 + 11.5 + i * 17, q + 25, Math.PI / 2, 40); }
    // the second pier, with the carrier of the greatest base
    if (s >= 7 && far > 90 && s < 9) { const x2 = x1 + 44; void x2; }
    if (s >= 9 && far > 110) P.carrier(x1 + 20 + 2, q + 8 + 62, Math.PI / 2, 124, 9);
    // a dry dock with a ship in it
    if (s >= 6) { const dx = road + 14, dy = top + 60; void dy; P.rect(dx - 4, 0, 0, 0, 0, 0); }
    // breakwaters with their lights, guns on the coast
    if (s >= 4) { const bw = (x0, y0, x1b, y1b, col) => { const n = Math.ceil(Math.hypot(x1b - x0, y1b - y0) / 2.4); const r = rng(n + s); for (let i = 0; i <= n; i++) { const t = i / n, X = x0 + (x1b - x0) * t + Math.sin(t * 3.1) * 8, Y = y0 + (y1b - y0) * t; for (let j = 0; j < 3; j++) P.rect(Math.round(X + (r() - 0.5) * 7), Math.round(Y + (r() - 0.5) * 6), 3, 3, tone(0xa7a9b0, (r() - 0.5) * 0.4), 2 + r() * 2); } P.disc(x1b, y1b, 3.6, K.white, 9); P.disc(x1b, y1b, 2.2, col, 12); };
      if (far > 80) { bw(hw - 2, q + 4, hw - 12, Math.min(far, P.D - 14), K.red); M.light = [hw - 12, Math.min(far, P.D - 14)]; if (s >= 8) bw(-hw + 2, q + 40, -hw + 6, Math.min(far, P.D - 20), 0x3da35a); } }
    if (s >= 5) for (const x of s >= 8 ? [-hw - 1, hw + 1] : [hw + 1]) { P.disc(x * 0.955, top + 60 + (x < 0 ? -10 : 8), 7.5, K.conc, 3); P.ring(x * 0.955, top + 60 + (x < 0 ? -10 : 8), 5.5, 7.5, K.concD, 4.5); P.at(x * 0.955, top + 60 + (x < 0 ? -10 : 8), Math.PI / 2, () => { P.rect(2, -2.2, 9, 1.3, K.navy, 6); P.rect(2, 0.9, 9, 1.3, K.navy, 6); P.disc(0, 0, 3.8, K.olive, 6.5); }); }
    if (s >= 3) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) if (road - 50 + i * 7 > -hw + (pen ? 60 : 4)) P.car(road - 50 + i * 7, top + 37 + j * 8, Math.PI / 2, [K.olive, K.oliveD][j]);
    if (s >= 4) { P.flat(road - 22, top + 13, 22, 14, 10, 0x5bb08f, { rim: 0xd7efe2 }); P.rect(road - 26, top + 9, 6, 3, OWNER, 12); }
    trees();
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
  function berm(P, x, y, r, ang, sand) { P.at(x, y, ang || 0, () => { for (let i = 0; i <= 22; i++) { const a = 0.6 + (TAU - 1.2) * i / 22 + Math.PI / 2, X = Math.cos(a) * r, Y = Math.sin(a) * r; P.disc(X, Y, 3.1, (dx, dy) => dx + dy < 0 ? (sand ? 0xd8c08c : 0x8fa957) : (sand ? 0xb2945f : 0x5f7a3d), 4); } }); P.disc(x, y, r - 2.5, (dx, dy, d) => noise((x + dx) * 0.2, (y + dy) * 0.2, 4) > 0.6 ? 0xa9956c : 0xb7a47a, 0, { occ: 1 }); }
  function patch(P, rx, ry, col, seed) { P.rect(-rx, -ry, 2 * rx, 2 * ry, (u, v) => { const d = Math.hypot(u / rx, v / ry) + (noise(u * 0.06, v * 0.06, seed) - 0.5) * 0.35; return d > 0.96 ? -1 : d > 0.86 && hash(u, v, 3) < 0.5 ? -1 : hash(u, v, 9) < 0.03 ? tone(col, -0.12) : noise(u * 0.09, v * 0.09, 6) > 0.62 ? tone(col, 0.06) : col; }, 0, { occ: 1 }); }

  // ---------------------------------------------------------------- flak: a Patriot, later an S-400 battery round its radar
  PL.sam0 = function (P, s, M) {
    const R = P.W2 - 6; patch(P, R, R * 0.92, 0xb7a47a, 41);
    const n = [1, 2, 3, 4, 4, 5, 6, 6, 7, 8][s], rr = R - 17, L = M.launch = [];
    if (s >= 2) { P.ring(0, 4, rr * 0.45, rr * 0.45 + 3.4, 0x9d8a62, 0); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * Math.min(0.92, 5.2 / n); P.line(Math.cos(a) * rr * 0.45, 4 + Math.sin(a) * rr * 0.45, Math.cos(a) * rr, 4 + Math.sin(a) * rr, 3.4, 0x9d8a62, 0); } }
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (n === 1 ? 0 : Math.min(0.92, 5.2 / n)), x = n === 1 ? 6 : Math.cos(a) * rr, y = n === 1 ? -14 : 4 + Math.sin(a) * rr; berm(P, x, y, 13, 0); L.push([x, y, a]); }
    M.size = 19; M.tubes = s >= 6 ? 3 : 2;
    // command post, radar on its mound, generators, masts
    P.disc(0, s === 0 ? 14 : 6, 9, K.conc, 1.5, { occ: 1 }); M.radar = [0, s === 0 ? 14 : 6];
    if (s >= 1) { P.truck(-16, 18, 0.1, K.olive, 13); P.rect(-22, 8, 12, 6, K.oliveD, 4); P.rect(-21, 9, 2, 2, OWNER, 5); }
    if (s >= 3) { P.flat(18, 20, 16, 11, 5, K.conc); P.flat(16, 20, 6, 6, 8, OWNER); }
    if (s >= 4) { P.disc(-R * 0.42, R * 0.5, 7, K.conc, 1); M.dish = [-R * 0.42, R * 0.5]; }
    if (s >= 5) { P.conc(8, R * 0.42, 34, 18, 9); for (let i = 0; i < 3; i++) P.truck(16 + i * 9.4, R * 0.42 + 9, Math.PI / 2, i === 1 ? OWNER : K.olive, 13); }
    if (s >= 7) for (const x of [-1, 1]) { P.disc(x * R * 0.66, R * 0.44, 6, K.conc, 2); (M.guns = M.guns || []).push([x * R * 0.66, R * 0.44]); }
    if (s >= 9) for (const x of [-26, 26]) { P.flat(x, 44, 14, 10, 6, 0x9aa780); P.dome(x, 44, 4, 7, K.white); }
    P.trees(10 + s * 3, -P.W2, -P.U, P.W2, P.D, 23 + s, 0, 3.6);
  };
  // against missiles: THAAD, later silos in the ground and the great flat radar
  PL.sam1 = function (P, s, M) {
    const R = P.W2 - 6; patch(P, R, R * 0.9, 0xc0bcae, 43); if (s >= 2) P.fence(-R + 2, -R * 0.86, R - 2, R * 0.86, 6);
    P.road([0, R * 0.86 + 4, 0, 6], 6, { dash: false });
    const n = [1, 1, 2, 2, 3, 3, 4, 4, 4, 5][s], y0 = -R * 0.5; M.launch = []; M.size = 24; M.tubes = 4;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * Math.min(32, (2 * R - 36) / Math.max(1, n - 1) || 32); P.conc(x - 13, y0 - 15, 26, 30, 13); M.launch.push([x, y0, -Math.PI / 2]); }
    P.conc(-14, -4, 28, 20, 9); M.flat = [0, 6];
    if (s >= 1) { P.flat(-R * 0.62, R * 0.2, 16, 14, 5, K.conc); P.flat(-R * 0.62, R * 0.2, 7, 7, 9, OWNER); }
    if (s >= 3) { const m = Math.min(4, s - 2); for (let i = 0; i < m; i++) P.silo(R * 0.34 + (i % 2) * 24, R * 0.12 + Math.floor(i / 2) * 25, 10, 0); }
    if (s >= 5) { P.flat(-R * 0.52, R * 0.56, 24, 20, 14, 0xd8dbd6, { rim: K.white }); P.disc(-R * 0.52, R * 0.56, 7.4, K.navy, 15); P.ring(-R * 0.52, R * 0.56, 5.6, 6.6, OWNER, 15); M.phase = [-R * 0.52, R * 0.56, 6.4]; }
    if (s >= 6) for (const q of [[-R + 6, -R * 0.82], [R - 6, -R * 0.82], [-R + 6, R * 0.82], [R - 6, R * 0.82]]) P.guard(q[0], q[1], 7);
    if (s >= 7) { P.flat(R * 0.55, R * 0.66, 15, 15, 4, K.conc); P.dome(R * 0.55, R * 0.66, 6.4, 5, 0xf2f3f2); }
    P.trees(8 + s * 3, -P.W2, -P.U, P.W2, P.D, 29 + s, 0, 3.6);
  };
  // reconnaissance: a turning dish, domes, a phased array, at last a field of antennas (Thule, Fylingdales, Duga)
  PL.radar = function (P, s, M) {
    const R = P.W2 - 6; if (s >= 1) P.conc(-R * 0.72, -R * 0.4, R * 1.44, R * 0.95, 14); else patch(P, R * 0.8, R * 0.7, 0xb7a47a, 5);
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
    if (star) { P.poly(wall, 0x5f7a3d, 1, { occ: 0 }); P.poly(scale(wall, 0.95), 0x8fa957, 5); P.poly(scale(wall, 0.86), 0xb9bcc0, 8); P.poly(scale(wall, 0.81), 0x6f8b49, 5); P.poly(scale(wall, 0.74), (u, v) => noise(u * 0.1, v * 0.1, 4) > 0.55 ? 0xa9956c : 0xb7a47a, 0); }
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

  // ---------------------------------------------------------------- arms factory: halls, cooling towers, rails, finished tanks
  PL.factory = function (P, s, M) {
    const hw = P.W2 - 5, U = P.U - 5, D = P.D - 5; P.conc(-hw, -U, 2 * hw, U + D, 16); P.road([-hw - 4, D - 9, hw + 4, D - 9], 8); if (s >= 3) P.road([-hw * 0.02, D - 12, -hw * 0.02, -U], 7, { dash: false });
    // halls with a saw roof: every tooth a skylight
    const saw = (x, y, w, h, z, col) => { const n = Math.max(2, Math.round(w / 8)), t = w / n; P.rect(x, y, w, h, (u) => { const k = (u - x) % t; return k < t * 0.62 ? (k < 1 ? tone(col, 0.35) : tone(col, 0.06)) : k < t * 0.9 ? K.glassD : tone(col, -0.3); }, (u) => z + (1 - ((u - x) % t) / t) * 2.5); P.rect(x + w * 0.4, y + h, w * 0.2, 2.6, K.navy, 4); };
    const n = [1, 1, 2, 2, 2, 3, 3, 4, 4, 4][s], hh = s < 3 ? 26 : 32, lw = s < 3 ? hw * 1.05 : hw * 0.86;
    saw(-hw + 6, -U + 8, lw, hh, 11, OWNER); if (n > 1) saw(-hw + 6, -U + 14 + hh, lw * (s < 3 ? 0.6 : 1), s < 3 ? 14 : 26, 9, K.steel); if (n > 2) saw(hw * 0.08, -U + 8, hw * 0.42, 30, 12, K.steelD); if (n > 3) saw(hw * 0.08, D - 52, hw * 0.5, 30, 10, K.roofT);
    // chimneys, cooling towers, tanks
    const nS = [1, 1, 2, 2, 3, 3, 3, 4, 4, 4][s]; M.smoke = []; const sx = hw - 9; for (let i = 0; i < nS; i++) { const y = -U + 12 + i * 13; P.chimney(sx, y, 4.4, 30, i % 2 ? 0xd8d6cf : K.roofR); M.smoke.push([sx, y, 4.4]); }
    if (s >= 4) { const m = s < 7 ? 1 : 2; M.steam = []; for (let i = 0; i < m; i++) { const x = hw - 30, y = -U + 18 + i * 30; P.disc(x, y, 12.5, 0xdcdad3, 10); P.disc(x, y, 10.5, 0xc7c5be, 18); P.disc(x, y, 7.4, 0x7d7f88, 14); M.steam.push([x, y, 8]); } }
    if (s >= 1) for (let i = 0; i < Math.min(4, s); i++) P.tank(hw - 12 - (i % 2) * 13, D - 24 - (i >> 1) * 13, 5.6, 7, i ? K.white : OWNER);
    // what is made here, waiting in rows; crates
    const nT = Math.min(12, 2 + s); M.line = [-hw + 14, D - 24]; for (let i = 0; i < nT; i++) { const x = -hw + 14 + (i % 6) * 12.5, y = D - 22 - Math.floor(i / 6) * 13; if (x < hw * 0.02 - 8) P.tankV(x, y, -Math.PI / 2, 11, K.olive, 0); }
    if (s >= 2) P.boxes(hw * 0.12, D - 24, Math.min(4, 1 + (s >> 1)), 2, 5 + s);
    if (s >= 6) { P.rect(hw * 0.1, -2, hw * 0.5, 2.4, K.yel, 12); P.rect(hw * 0.1, -14, hw * 0.5, 10, (u, v) => Math.floor(u) % 5 < 2 ? K.steelD : 0x8a7a66, 2); M.gantry = [hw * 0.1, -14, hw * 0.5, 12]; }
    if (s >= 8) P.pad(-hw * 0.02 + 13, -U + 48, 8); if (s >= 7) saw(-hw + 6, -U + 86, lw, 28, 10, K.roofR);
    P.trees(10 + s * 3, -P.W2 - 6, -P.U - 6, P.W2 + 6, P.D + 6, 53 + s, 0, 3.6); M.road = [-hw, D - 9, hw, D - 9];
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

  // ---------------------------------------------------------------- towns
  // o.type: 0 green, 1 desert, 2 snow; o.R: its reach in art pixels; o.wet: the water round it (G.PixMap.townSite)
  function city(s, o) {
    const T = o.type | 0, R = Math.round((o.R || 20) * O.SP), P = new O.P(2 * (R + 12), 2 * (R + 12)), M = { kind: 'city', s: s, cars: [], smoke: [] }, r = rng(97 + s * 7 + T * 131 + (o.seed | 0) * 17), wet = o.wet;
    const wetAt = (x, y) => { if (!wet) return false; const u = Math.floor(x / O.SP), v = Math.floor(y / O.SP), q = wet.R; return u < -q || v < -q || u > q || v > q || !!wet.m[(v + q) * (2 * q + 1) + u + q]; };
    if (wet) for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (wetAt(x - P.cx, y - P.cy)) P.occ[y * P.w + x] = 2;
    const gr = [[K.grass, K.grassD, K.grassL], [K.sand, K.sandD, K.sandL], [K.snow, K.snowD, K.snowL]][T], pav = [0xcfcabb, 0xd9cdb0, 0xc3cad6][T], ph = r() * 9;
    const rim = (a) => R * (0.93 + 0.05 * Math.sin(a * 3 + ph) + 0.035 * Math.sin(a * 5 + ph * 2)), kind = T === 0 ? 0 : T;
    // the ground, frayed at its rim
    P.disc(0, 0, R + 2, (dx, dy, d) => { const n = noise(dx * 0.05 + 40, dy * 0.05 + 40, 12), e = d - rim(Math.atan2(dy, dx)); if (e > -7 && hash(dx, dy, 4) * 7 < e + 7) return -1; return n > 0.64 ? gr[1] : n < 0.3 ? gr[2] : hash(dx, dy, 8) < 0.02 ? gr[2] : gr[0]; }, 0);
    // rk: the size of the town in steps; streets first
    const big = s >= 3, w = s < 2 ? 5 : s < 6 ? 7 : 8, rd = { dash: s >= 2, col: s < 2 ? 0xb9a57f : K.asph, rim: s < 2 ? -1 : 0xb9b7b0 };
    const wob = (t, k) => Math.sin(t * 0.05 + k) * 2.2 * Math.min(1, Math.abs(t) / 30), Rm = R - 2, arms = s === 0 ? [0, 2] : [0, 1, 2, 3], cen = s < 2 ? 0 : 10 + Math.min(12, s * 1.6);
    const ways = []; for (const k of arms) { const a = k * Math.PI / 2, q = []; for (let t = cen * 0.8; t <= Rm + 0.01; t += (Rm - cen * 0.8) / 8) q.push(Math.cos(a) * t - Math.sin(a) * wob(t, k), Math.sin(a) * t + Math.cos(a) * wob(t, k)); ways.push(q); }
    const fort = T !== 1 && s >= 3, Rw = fort ? (s < 6 ? R * 0.8 : Math.min(R * 0.62, 74)) : 0, rings = [];
    if (T === 1) { if (s >= 2) rings.push([R * 0.62, w]); if (s >= 4) rings.push([R * 0.36, 4]); if (s >= 9) rings.push([R * 0.86, 7]); }
    else { if (fort) rings.push([Rw * 0.62, 4]); if (fort && s >= 5) rings.push([Rw * 0.4 + 2, 4]); if (s >= 6) rings.push([Rw + 15, 7]); if (s >= 9) rings.push([R * 0.88, 7]); else if (s === 2) rings.push([R * 0.55, 4]); }
    // the old wall, a star with its moat; in a great town a green ring where it stood
    if (fort) {
      const n = s < 5 ? 6 : 8, a0 = Math.PI / n;
      if (s < 6) { const o1 = bast(Rw + 11, n, a0), o2 = bast(Rw + 3, n, a0), o3 = bast(Rw, n, a0), o4 = bast(Rw - 5, n, a0); P.poly(bast(Rw + 13, n, a0), T === 2 ? 0xbcd0e2 : 0xd9c58f, 0); P.poly(o1, (u, v) => T === 2 ? (noise(u * 0.1, v * 0.1, 3) > 0.5 ? 0xb5dcea : 0x9ccbe0) : noise(u * 0.09, v * 0.09, 3) > 0.62 ? K.waterD : K.water, 0, { occ: 1 }); P.poly(o2, 0x8d95a5, 3, { occ: 1 }); P.poly(o3, K.white, 7, { occ: 1 }); P.poly(scale(o3, (Rw - 2) / Rw), tone(gr[1], -0.12), 5, { occ: 1 }); P.poly(o4, gr[0], 0); const oc = P.occ; void oc; P.poly(scale(o4, 0.985), (u, v) => noise(u * 0.06, v * 0.06, 9) > 0.6 ? gr[1] : gr[0], 0); clearOcc(P, Rw * 0.86, wetAt); }
      else { P.ring(0, 0, Rw + 1, Rw + 11, (dx, dy) => noise(dx * 0.07, dy * 0.07, 3) > 0.62 && T !== 2 ? K.water : gr[1], 0, { occ: 1 }); for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + r() * 0.05, q = Rw + 3.4 + r() * 5; if (Math.min(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) * q > 7) P.tree(Math.cos(a) * q, Math.sin(a) * q, 3 + r(), kind); } }
    }
    for (const q of rings) { const c = ringRoad(P, q[0], q[1], q[1] < 5 ? { col: pav, rim: -1, dash: false } : rd, ph, fort && q[0] > Rw && s < 9 || q[0] < Rw ? 0.02 : 0.045); if (q[1] >= 5) M.cars.push({ loop: c, w: q[1] }); }
    ways.forEach((q, i) => { P.road(q, w, rd); if (s >= 2) M.cars.push({ way: q, w: w }); void i; });
    if (wet) for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (P.occ[y * P.w + x] === 0 && wetAt(x - P.cx, y - P.cy)) P.occ[y * P.w + x] = 2;

    // the square in the middle and what stands on it
    const mid = () => {
      if (cen) P.disc(0, 0, cen, (dx, dy) => (Math.floor(dx + 60) >> 1) + (Math.floor(dy + 60) >> 1) & 1 ? pav : tone(pav, -0.07), 0, { occ: 1 }); else { P.take(8, -11, 14, 12, 0); }
      const x0 = cen ? 0 : 8, y0 = cen ? 0 : -11, k = cen ? Math.min(1.5, 0.62 + s * 0.09) : 0.55;
      if (T === 1) { const b = 11 * k; P.flat(x0, y0, 2 * b, 2 * b, 5, K.white); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (s > 1) { P.disc(x0 + i * b, y0 + j * b, 1.9, K.white, 16); P.disc(x0 + i * b, y0 + j * b, 1.3, 0x2f9c97, 18); } P.dome(x0, y0, 5.6 * k, 7, 0xf0b832); return; }
      // a church as a cross: nave, transept, two towers at the west end, green copper from the walled town on
      const c = T === 2 ? 0x5aa0a8 : s >= 3 ? K.roofT : K.roofS; P.gable(x0, y0, 27 * k, 9 * k, 7, c); P.at(x0 + 3 * k, y0, Math.PI / 2, () => P.gable(0, 0, 19 * k, 8 * k, 7.5, c)); for (const sd of s >= 3 ? [-1, 1] : [0]) P.hip(x0 - 13.5 * k, y0 + sd * 3.6 * k, 5.6 * k, 5.6 * k, 15, s >= 3 ? K.roofS : c); if (s >= 4) { P.disc(cen - 4, 0, 2.6, K.white, 1); P.disc(cen - 4, 0, 1.8, K.waterL, 1); M.fountain = [cen - 4, 0]; }
    };
    mid();
    // the greater things, each on a place of its own that is still free
    const put = (rw, rh, r0, r1, fn, tries) => { for (let i = 0; i < (tries || 60); i++) { const a = r() * TAU, d = r0 + r() * (r1 - r0), x = Math.round(Math.cos(a) * d), y = Math.round(Math.sin(a) * d); if (Math.hypot(Math.abs(x) + rw / 2, Math.abs(y) + rh / 2) > R - 5) continue; if (!P.free(x, y, rw, rh, 0, 1)) continue; P.take(x, y, rw + 2, rh + 2, 0); P.at(x, y, 0, () => fn(x, y)); return true; } return false; };
    if (s >= 6) put(34, 26, R * 0.5, R, (x, y) => { P.poly(oval(17, 13, 24), K.white, 9); P.poly(oval(14.5, 10.5, 24), (u, v) => Math.floor((Math.atan2(v, u) + 4) * 6) % 2 ? OWNER : tone(OWNER, 0.2), 6); P.poly(oval(11, 7.4, 24), (u) => Math.floor((u + 40) / 3) % 2 ? 0x5fae4c : 0x6dbd57, 0); P.ring(0, 0, 2, 2.8, K.white, 0); P.rect(-0.5, -7, 1, 14, K.white, 0); }, 200);
    if (s >= 7 && T !== 1) { put(26, 26, R * 0.45, R, (x, y) => { P.disc(0, 0, 13, gr[1], 0); M.wheel = [x, y, 11]; P.rect(-2, -2, 4, 4, K.steelD, 3); }, 200); }
    if (T === 1 && s >= 5) put(46, 30, R * 0.6, R, () => { for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) P.rect(-22 + i * 6.4, -14 + j * 5.8, 5.6, 4, (u, v) => v < -14 + j * 5.8 + 1 ? 0x7fa6e0 : 0x2f5fae, 2); }, 200);
    if (T === 1 && s >= 2) put(24, 18, R * 0.15, R * 0.6, () => { P.rect(-12, -9, 24, 18, pav, 0); const cs = [0x2f9c97, K.red, OWNER, 0xeab23c]; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const c = cs[(i * 3 + j) % 4]; P.rect(-11 + i * 6, -8 + j * 6, 4.6, 4.2, (u) => Math.floor(u + 40) % 2 ? c : K.white, 3); } }, 160);
    if (s >= 4) put(16, 16, R * 0.3, R * 0.8, () => { P.flat(0, 0, 16, 16, 9, K.conc); P.pad(0, 0, 6.6, 8); }, 120);
    if (T === 2 && s >= 3) put(26, 16, Rw * 0.2, R, () => { P.poly(oval(13, 8, 20), 0xdfe6ee, 1); P.poly(oval(11.5, 6.6, 20), 0xa8d8ea, 0.5); }, 160);
    if (s >= 5) put(30, 22, R * 0.4, R, () => { P.rect(-15, -11, 30, 22, T === 1 ? 0x8fbf5e : gr[1], 0); P.poly(oval(8, 5, 16), K.water, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P.tree(Math.cos(a) * 12, Math.sin(a) * 8.6, 3, T); } }, 160);
    // the high houses: a quarter of towers outside the old town (as La Défense, the Donau City, Burj Khalifa), more with every step
    const nT = [0, 0, 0, 0, 0, 2, 4, 7, 11, 16, 22, 29, 37, 46][s], hT = [0, 0, 0, 0, 0, 12, 14, 17, 19, 21, 23, 25, 27, 29][s], qa = r() * TAU, gl = [0x6fa9c8, 0x4f86a6, 0x8fb7c9, 0xb9c4ce, 0xd9cfbd, 0x7f8aa0];
    let made = 0; for (let i = 0; i < 900 && made < nT; i++) {
      const spread = 0.35 + made * 0.045, a = qa + (r() - 0.5) * spread * 2, d = T === 1 ? R * (0.42 + r() * 0.42) : Rw + 22 + r() * (R - Rw - 30), big2 = made < 1 + (s >> 2), a2 = big2 ? 14 + (s >= 10 ? 4 : 0) : 9 + Math.floor(r() * 5), b2 = big2 ? a2 : 9 + Math.floor(r() * 5), x = Math.round(Math.cos(a) * d), y = Math.round(Math.sin(a) * d);
      if (Math.hypot(Math.abs(x) + a2 / 2, Math.abs(y) + b2 / 2) > R - 5 || !P.free(x, y, a2, b2, 0, 1.4)) continue;
      const z = made === 0 ? hT + 10 : hT * (0.45 + r() * 0.5), k = made === 0 ? (s >= 9 ? 4 : 2) : made % 6 === 1 ? 5 : r() < 0.45 ? 1 : r() < 0.3 ? 3 : 0;
      P.rect(x - a2 / 2 - 1.5, y - b2 / 2 - 1.5, a2 + 3, b2 + 3, pav, 0); P.take(x, y, a2 + 3, b2 + 3, 0); P.tower(x, y, a2, b2, z, gl[Math.floor(r() * 6)], k); if (made === 0) M.beacon = [x, y, z]; made++;
    }
    // blocks round the ring of a larger town
    const nB = [0, 0, 0, 0, 3, 8, 14, 20, 28, 36, 44, 54, 64, 76][s]; made = 0; for (let i = 0; i < 1400 && made < nB; i++) { const a = r() * TAU, d = (fort ? Rw + 20 : R * 0.2) + r() * (R - (fort ? Rw + 28 : R * 0.3)), a2 = 10 + Math.floor(r() * 8), b2 = 8 + Math.floor(r() * 4), an = T === 1 ? (r() - 0.5) * 0.2 : 0, x = Math.cos(a) * d, y = Math.sin(a) * d; if (d + 8 > R - 4 || !P.free(x, y, a2, b2, an, 1)) continue; P.take(x, y, a2 + 1, b2 + 1, an); const c = T === 1 ? [0xe7cfa4, 0xd9b98a, 0xefe3cb][made % 3] : T === 2 ? [0xeef2f8, 0xd5dde9, 0xb7c2d4][made % 3] : [0xb9bfc8, 0xcfc8ba, 0xa9736a, 0x8f9bb0][made % 4]; P.at(x, y, an, () => { P.tower(0, 0, a2, b2, 7 + r() * 6, c, made % 9 === 4 ? 5 : 0); }); made++; }
    // houses in rows along rings round the middle, turned to it, as an old town grows
    const roofs = T === 2 ? [0xeef3f9, 0xe1e8f2, 0xf6f9fc, 0xc25a42, 0xd9e2ee] : [K.roofR, K.roofO, K.roofR, K.roofB, K.roofO, K.roofS], clay = [0xe3bf90, 0xd9ac7a, 0xeedbb8, 0xe8cfa6];
    const step = T === 1 ? 11 : 12.5, dens = s === 0 ? 0.32 : s === 1 ? 0.6 : 1, lim = R - 7; let nr = 0, homes = 0;
    for (let d = cen + (cen ? 8 : 12); d < lim; d += step, nr++) {
      const len = TAU * d; let t = r() * 8;
      while (t < len - 4) {
        const wd = (T === 1 ? 8 : 9) + Math.floor(r() * 5), dp = T === 1 ? 8 + Math.floor(r() * 3) : 8, a = (t + wd / 2) / d, x = Math.cos(a) * d, y = Math.sin(a) * d, an = a + Math.PI / 2 + (r() - 0.5) * 0.12; t += wd + (T === 1 ? 1.6 : 1.2) + (r() < 0.14 ? 7 : 0);
        if (fort && s < 6 && d > Rw - 14) { if (d < Rw + 18 || r() < 0.45) continue; }
        if (r() > dens * (d > lim * 0.8 ? 0.72 : 1) || !P.free(x, y, wd, dp, an, 0.3)) continue;
        P.take(x, y, wd, dp, an); homes++;
        if (T === 1) P.clay(x, y, wd, dp, an, clay[Math.floor(r() * 4)], r()); else { const c = homes % 17 === 9 ? OWNER : roofs[Math.floor(r() * roofs.length)]; P.house(x, y, wd, dp, an, c, 3.6 + (d < R * 0.4 ? 1.5 : 0)); if (homes % 11 === 3) M.smoke.push([x, y]); }
      }
    }
    // the gaps between the rows: smaller houses and sheds, till the town is full
    for (let i = 0, n = s < 1 ? 0 : 260 + s * 90; i < n; i++) {
      const a = r() * TAU, d = cen + 6 + Math.sqrt(r()) * (lim - cen - 6), wd = 7 + Math.floor(r() * 4), dp = 6 + Math.floor(r() * 2), x = Math.cos(a) * d, y = Math.sin(a) * d, an = a + (r() < 0.6 ? Math.PI / 2 : 0) + (r() - 0.5) * 0.16;
      if ((fort && s < 6 && d > Rw - 8) || r() > dens * (d > lim * 0.86 ? 0.4 : 1) || !P.free(x, y, wd, dp, an, 0.4)) continue;
      P.take(x, y, wd, dp, an); homes++; if (T === 1) P.clay(x, y, wd, dp, an, clay[Math.floor(r() * 4)], r()); else P.house(x, y, wd, dp, an, homes % 19 === 9 ? OWNER : roofs[Math.floor(r() * roofs.length)], 3.4);
    }
    // the owner's flag on the gates, trees, a field beside a hamlet
    if (fort && s < 6) for (const k of arms) { const a = k * Math.PI / 2; for (const sd of [-1, 1]) P.guard(Math.cos(a) * (Rw - 4) - Math.sin(a) * sd * 7.5, Math.sin(a) * (Rw - 4) + Math.cos(a) * sd * 7.5, 6.5); }
    if (s < 3 && T !== 2) for (let i = 0; i < 2 + s; i++) put(20, 14, R * 0.5, R, () => P.at(0, 0, r() * 0.6 - 0.3, () => P.rect(-9, -6, 18, 12, (u, v) => Math.floor(v + 40) % 3 ? (i % 2 ? 0xd9c35a : 0x9cb84c) : (i % 2 ? 0xc7ac48 : 0x84a640), 0)), 60);
    P.trees(T === 1 ? 20 + s * 6 : 60 + s * 26, -R * 0.92, -R * 0.92, R * 0.92, R * 0.92, 5 + s, T, T === 1 ? 4 : 3.5);
    if (wet || true) for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const i = y * P.w + x; if (P.C[i] >= 0 && P.Z[i] === 0) { const dx = x - P.cx, dy = y - P.cy; if (wetAt(dx, dy) && P.occ[i] !== 1) P.C[i] = -1; else if (dx * dx + dy * dy > (R + 1) * (R + 1)) P.C[i] = -1; } }
    return { p: P, meta: M };
  }
  // a ring road, a little out of round
  function ringRoad(P, r, w, o, ph, k) { const q = [], n = Math.max(16, Math.round(r * TAU / 5)); for (let i = 0; i <= n; i++) { const a = i / n * TAU, d = r * (1 + k * Math.sin(a * 2 + ph) + k * 0.6 * Math.sin(a * 3 + ph * 2)); q.push(Math.cos(a) * d, Math.sin(a) * d); } P.road(q, w, o); return q; }
  function oval(a, b, n) { const q = []; for (let i = 0; i < n; i++) q.push(Math.cos(i / n * TAU) * a, Math.sin(i / n * TAU) * b); return q; }
  // a wall with arrow bastions between the gates
  function bast(r, n, a0) { const q = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, e = Math.PI / n; for (const [t, k] of [[-0.62, 0.8], [-0.4, 1.03], [0.4, 1.03], [0.62, 0.8]]) q.push(Math.cos(a + t * e) * r * k, Math.sin(a + t * e) * r * k); } return q; }
  function clearOcc(P, r, wetAt) { for (let y = Math.max(0, Math.floor(P.cy - r)); y < Math.min(P.h, P.cy + r); y++) for (let x = Math.max(0, Math.floor(P.cx - r)); x < Math.min(P.w, P.cx + r); x++) { const dx = x - P.cx, dy = y - P.cy; if (dx * dx + dy * dy < r * r) P.occ[y * P.w + x] = wetAt(dx, dy) ? 2 : 0; } }
})();
