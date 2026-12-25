// Pixel version with raw materials («Rohstoffe – Pixel», G.ROH): the plants on the deposits on the map. Since
// 26.12.2026 they are places of the «Rework» like a factory or a harbour: painted by 06w_werke.js in the workers of
// 06p_rework.js, set into their land (the clearing, the soil, the water there), in at the same zoom as the buildings,
// with the owner's flag and what moves. Here: which picture stands where, how large, and the movement. Only looks: the
// rules stand in 03c_res.js and 03f_markt.js.
(function (G) {
  'use strict';
  const O = G.Oben, TAU = Math.PI * 2, A = G.Anlagen = {};
  A.KINDS = O.PLANTS;
  // which kind of plant a good of the mode «Markt» has
  const MK = { oel: 'bohr', gold: 'mine', eisen: 'mine', korn: 'farm' };
  // d.nn: how far the next one is, in tiles (once per map; only for the picture)
  function nearest(L) {
    for (const d of L) d.nn = 1e9;
    const S = L.slice().sort(function (a, b) { return a.x - b.x; });
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length && S[j].x - S[i].x < 60; j++) { const q = Math.max(1, Math.hypot(S[i].x - S[j].x, S[i].y - S[j].y)); if (q < S[i].nn) S[i].nn = q; if (q < S[j].nn) S[j].nn = q; }
  }
  // The picture of plant d at a level: its stage s and its scale k (1: that of the landscape). With a neighbour close by
  // it stays at a smaller picture, and where even the smallest is too wide it is drawn a little smaller
  const FIT = { s: 0, k: 1, h: 0 };
  function fit(g, d, kind, lv) {
    if (d.nn === undefined) nearest(g.map.deposits && g.res ? g.map.deposits : g.map.plants);
    const room = d.nn * 0.56 * G.PixWorld.K(g) * O.SP, S = O.SIZE[kind]; let s = Math.max(0, Math.min(4, lv - 1));
    while (s > 0 && S[s][0] > room) s--; FIT.s = s; FIT.k = Math.min(1, room / S[s][0]); FIT.h = Math.max(S[s][1], S[s][2]) * FIT.k; return FIT;
  }
  // how much of the pictures shows at this zoom, as with the buildings (G.PixWorld.modelBlend); further out the signs alone
  function seen(g, z, dpr) { return G.Rework && G.Rework.on && g.lang ? G.PixWorld.modelBlend(g, z, dpr || (typeof devicePixelRatio === 'number' ? Math.min(2, devicePixelRatio) : 1)) : 0; }
  // the half height of a picture on the screen, for the sign above it and a tap on it (src/06_view.js, resSpot)
  A.size = function (g, lv, z, d, kind) { const k = seen(g, z, A.dpr); return k > 0 ? k * fit(g, d, kind || G.DIG_OF[d.raw], lv).h * z / (G.PixWorld.K(g) * O.SP) : 0; };
  // the same for plant p of the mode «Markt»: 0 for a factory, or where no picture stands
  A.markt = function (g, p, z) { const k = MK[G.MK_GOODS[p.g].id]; return k && z >= G.RES.ZOOM ? A.size(g, 2 * p.size - 1, z, p, k) : 0; };
  // how far the picture stands off its tile, on the screen (0 while there is none)
  A.off = function (g, d, z, kind) { const o = offOf(g, d, kind || G.DIG_OF[d.raw] || MK[G.MK_GOODS[d.g].id]), k = z / G.PixWorld.K(g); return [o[0] * k, o[1] * k]; };
  // Off a river, a lake or the sea: the nearest place where the picture has the least of it under it, in art pixels.
  // Once per deposit (the picture of level 3), so that it does not wander as it grows
  function offOf(g, d, kind) {
    if (d.off) return d.off; const K = G.PixWorld.K(g), W = g.W, H = g.H, land = g.map.land, feat = g.map.feat, q = O.SIZE[kind][2], hx = q[0] / O.SP / K, hy = q[1] / O.SP / K;
    const wet = function (dx, dy) { const x0 = d.x + 0.5 + dx / K, y0 = d.y + 0.5 + dy / K; let n = 0; for (let y = Math.floor(y0 - hy); y <= y0 + hy; y++) for (let x = Math.floor(x0 - hx); x <= x0 + hx; x++) { const t = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || !land[t] || (feat && feat[t] & 3)) n++; } return n; };
    let best = wet(0, 0) * 3, at = [0, 0];
    for (let r = 6; r <= 48 && best > 0; r += 6) for (let a = 0; a < 8; a++) { const dx = Math.round(Math.cos(a * TAU / 8) * r), dy = Math.round(Math.sin(a * TAU / 8) * r), n = wet(dx, dy) * 3 + r / 8; if (n < best) { best = n; at = [dx, dy]; } }
    return (d.off = at);
  }
  // the deposit as 06p_rework.js wants a building: kept with it, so that its last picture stays until the next is there
  function unitOf(g, d, i) { if (!d.unit || d.unitOf !== g) { d.unitOf = g; d.unit = { id: i + 7000, x: d.x, y: d.y, level: 1, built: true, buildStart: 0, buildEnd: 1, owner: null }; } return d.unit; }
  if (typeof document === 'undefined') { A.fit = fit; return; }

  // o: the owner's id or 0; at: the tick it is done, T: how long it takes to build; lv: its level (in the works: the one before)
  function one(ctx, g, i, d, kind, raw, lv, o, z, ox, oy, dpr, now, at, T) {
    const u = unitOf(g, d, i), off = offOf(g, d, kind), unit = z / G.PixWorld.K(g), busy = at > g.ticks;
    u.owner = o ? g.players[o] || null : null; u.level = busy && lv > 1 ? lv - 1 : lv; u.built = !(busy && lv <= 1); u.buildStart = at - T; u.buildEnd = at;
    const f = fit(g, d, kind, u.level), x = (d.x + 0.5) * z + ox + off[0] * unit, y = (d.y + 0.5) * z + oy + off[1] * unit;
    const land = G.PixWorld.landAt(u, off[0], off[1]); if (land) G.Rework.plant(ctx, g, u, kind, raw, f.s, x, y, unit * f.k, dpr, now, land);
  }
  A.draw = function (ctx, g, z, ox, oy, cw, ch, dpr, now) {
    A.dpr = dpr; const k = seen(g, z, dpr); if (k <= 0) return; const R = 150 * z / (G.PixWorld.K(g) * O.SP), g0 = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled; ctx.globalAlpha = g0 * k;
    const out = function (d) { const x = d.x * z + ox, y = d.y * z + oy; return x < -R || y < -R || x > cw + R || y > ch + R; };
    if (g.res && g.dg) { const L = g.map.deposits; for (let i = 0; i < L.length; i++) { const d = L[i], lv = g.dg.lv[i]; if (lv && !out(d)) one(ctx, g, i, d, G.DIG_OF[d.raw], d.raw, lv, g.owner[d.t], z, ox, oy, dpr, now, g.dg.at[i], G.digOf(d.raw)[2]); } }
    else if (g.markt && g.map.plants && g.mk) { const L = g.map.plants; for (let i = 0; i < L.length; i++) { const d = L[i], id = G.MK_GOODS[d.g].id; if (MK[id] && !out(d)) one(ctx, g, i, d, MK[id], id, 2 * d.size - 1, g.mk.hold[i], z, ox, oy, dpr, now, 0, 1); } }
    ctx.globalAlpha = g0; ctx.imageSmoothingEnabled = sm;
  };

  // What moves on a plant. h: the hands of 06p_rework.js, in the picture's own frame: T(name, x, y, angle, steps) a small
  // picture, dot, smoke, puff(x, y, r, alpha, kind); t: seconds
  G.Rework.extra = function (M, h) {
    const t = h.now / 1000 + h.id * 1.7;
    if (M.wheel2) h.T('wheel2', M.wheel2[0], M.wheel2[1], t * 1.4, 32);
    for (let i = 0; i < (M.pump || []).length; i++) { const p = M.pump[i], k = Math.sin(t * 1.9 + i * 1.3); h.T('pump', p[0] + k * 0.7, p[1], 0, 32, undefined, false, 1 + 0.05 * k); }
    if (M.flame) for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; h.puff(M.flame[0] + 1 + q * 7, M.flame[1] - 1 - q * 5, 4.4 - q * 2.2, 0.95 * (1 - q * q), 3); }
    for (const q of M.smoke || []) h.smoke(q[0], q[1], 4.6, 1, 4300, 0.6);
    if (M.dust && h.near) h.smoke(M.dust[0], M.dust[1], 3.6, 1, 5200, 0.22);
    if (M.saw) { const k = (t * 0.16) % 1; if (h.near) h.puff(M.saw[0] - 2, M.saw[1] + 3, 2 + k * 2, 0.5 * (1 - k), 0); }
    if (M.belt && h.near) { const b = M.belt; for (let i = 0; i < 6; i++) { const k = (t * 0.16 + i / 6) % 1; h.dot(b[0] + (b[2] - b[0]) * k, b[1] + (b[3] - b[1]) * k, '#c9b38a', 1.6); } }
    if (M.fall) for (let j = 0; j < M.fall.length; j++) { const f = M.fall[j]; for (let i = 0; i < 2; i++) { const k = (t * 0.7 + i / 2 + j * 0.3) % 1; h.puff(f[0] + Math.sin(i * 5 + j) * 3, f[1] + k * 9, 2.4 + k * 2.4, 0.7 * (1 - k), 0); } }
    for (let i = 0; i < (M.tractor || []).length; i++) { const q = M.tractor[i], l = Math.abs(q[3] - q[1]), k = (t * 5 + i * 31) % (2 * l), v = Math.sign(q[3] - q[1]), fw = k < l; h.T('trac', q[0] + (fw ? 0 : 7), q[1] + v * (fw ? k : 2 * l - k), (fw ? v : -v) * Math.PI / 2, 32); }
    for (const c of M.cows || []) { const w = Math.sin(t * 0.13 + c[3] * 2), r = 2.4; h.T('cow' + c[3] % 3, c[0] + Math.cos(c[2]) * w * r, c[1] + Math.sin(c[2]) * w * r, c[2] + 0.5 * Math.sin(t * 0.09 + c[3]), 32); }
    if (M.fish && h.near) for (let i = 0; i < M.fish.length; i++) { const f = M.fish[i], a = t * 0.8 + i * 2; for (let j = 0; j < 3; j++) h.dot(f[0] + Math.cos(a + j * 0.35) * f[2] * 0.6, f[1] + Math.sin(a + j * 0.35) * f[2] * 0.6, '#cfe8ee', 1.2); }
    if (M.road && h.near) { const q = M.road, l = q[2] - q[0], k = (t * 9) % (l * 1.7); if (k < l) h.T('truck', q[0] + k, q[1] + 1.6, 0, 32); }
  };
})(globalThis.G);
