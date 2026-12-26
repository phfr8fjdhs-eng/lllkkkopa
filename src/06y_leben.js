// Pixel version, «Rework»: life on the map (26.12.2026, Lenno: «more animations, not always the same ones, only when
// near, with a soft transition, and each must make sense»). What is shown says something about the place: a hurt town
// has its fire brigade out, a tired one its protest, a factory sends off what it makes, a blockaded port stands still,
// a flak battery is loaded again after it has fired, a town that grows has its fireworks, at the front there is fighting.
// Only looks: everything comes from the clock and the numbers of the place, nothing is written into the game.
// Called by src/06p_rework.js (`moving`) for a place and by src/06_view.js for the front and the birds. Nothing here
// runs while L.k is 0 (zoomed out): L.step follows the zoom, so all of it fades in and out with the wheel.
(function (G) {
  'use strict';
  const L = G.Leben = {}, UT = G.UT, PT = G.PT, TAU = Math.PI * 2, within = G.within;
  const rnd = function (a, b) { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ease = function (k) { k = within(k, 0, 1); return k * k * (3 - 2 * k); };
  L.k = 0;
  // d: device pixels per pixel of a building's picture. Its pictures move from 0.35 on (sizeFor in 06p_rework.js)
  L.at = function (d) { return ease((d - 0.35) / 0.13); };
  L.step = function (d) { L.k = L.at(d); };
  const soft = function (ctx, n, x, y, r, al) { const a0 = ctx.globalAlpha; G.Real.soft(ctx, n, x, y, r, al * L.k); ctx.globalAlpha = a0; };

  // ---------------------------------------------------------------- one place
  // a point on a street: [x, y, direction], v 1 or -1 the way it goes, on its right
  function on(w, t, v) {
    if (v < 0) t = w.len - t; let j = 1; while (j < w.l.length - 1 && w.l[j] < t) j++;
    const f = (t - w.l[j - 1]) / Math.max(0.01, w.l[j] - w.l[j - 1]), ax = w.q[2 * j - 2], ay = w.q[2 * j - 1], bx = w.q[2 * j], by = w.q[2 * j + 1], a = Math.atan2(by - ay, bx - ax) + (v < 0 ? Math.PI : 0), s = w.w / 4 + 0.2;
    return [ax + (bx - ax) * f - Math.sin(a) * s, ay + (by - ay) * f + Math.cos(a) * s, a];
  }
  const longest = function (C) { let b = null; for (const w of C || []) if (!b || w.len > b.len) b = w; return b; };
  // H: what `moving` hands over: X, Y, T, dot, smoke, AN, U, dpr, now, S (the state of the place), id, p
  L.place = function (ctx, g, u, kind, M, H) {
    const f = PLACE[kind]; if (!f || L.k <= 0) return;
    G.Real.soften(); const a0 = ctx.globalAlpha, s0 = ctx.imageSmoothingEnabled; f(ctx, g, u, M, H, H.now / 1000, H.id); ctx.globalAlpha = a0; ctx.imageSmoothingEnabled = s0;
  };
  // blue lights on a car, in turn
  function blue(ctx, H, x, y, t) { const on = Math.floor(t * 6) % 2; H.dot(x + (on ? 0.8 : -0.8), y + (on ? -0.8 : 0.8), on ? '#6fc3ff' : '#2f7dff', 1.7); soft(ctx, 'glow', H.X(x, y), H.Y(x, y), 5 * H.U, 0.25); }
  // the bright flicker of welding: bursts with pauses, now here, now there
  function weld(ctx, H, L0, t, id) {
    const n = Math.floor(t / 2.3 + id * 0.37), q = L0[Math.floor(rnd(n, id) * L0.length)], b = (t / 2.3 + id * 0.37) % 1; if (b > 0.62 || rnd(Math.floor(t * 21), id) < 0.35) return;
    H.dot(q[0], q[1], '#eefaff', 1.8); soft(ctx, 'flash', H.X(q[0], q[1]), H.Y(q[0], q[1]), 7 * H.U, 0.5);
    for (let i = 0; i < 3; i++) { const v = (t * 2.6 + i / 3) % 1, a = rnd(i, Math.floor(t * 2.6 + i / 3)) * TAU; H.dot(q[0] + Math.cos(a) * v * 6, q[1] + Math.sin(a) * v * 6, '#ffd27a', 0.8); }
  }
  // somebody: a shadow, the shoulders in the colour of what he is, the head
  function man(H, x, y, col) { H.dot(x + 0.7, y + 0.8, 'rgba(28,24,62,.45)', 1.9); H.dot(x, y, col, 1.9); H.dot(x, y, '#f0c9a0', 0.9); }
  // somebody on foot between two points of a list, stops, goes on
  function walk(H, P, t, id, col) { const n = t / 6 + id * 0.61, i = Math.floor(n), k = within((n - i) * 1.5, 0, 1), a = P[Math.floor(rnd(i, id) * P.length)], b = P[Math.floor(rnd(i + 1, id) * P.length)]; man(H, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, col); }

  // something burns: flames, the glow, black smoke that drifts off
  function fire(ctx, H, x, y, r, t, i) {
    const X = H.X(x, y), Y = H.Y(x, y), q = r * H.U, w = 0.8 + 0.2 * Math.sin(t * 17 + i) * Math.sin(t * 11); soft(ctx, 'glow', X, Y, q * 2 * w, 0.45);
    soft(ctx, 'fire' + i % 3, X, Y, q * 0.9 * w, 0.95); soft(ctx, 'fire' + (i + 1) % 3, X + q * 0.3 * Math.sin(t * 9 + i), Y - q * 0.3, q * 0.6, 1); soft(ctx, 'fire0', X - q * 0.25 * Math.sin(t * 7 + i), Y - q * 0.1, q * 0.5, 0.9);
    for (let j = 0; j < 5; j++) { const v = (t * 0.3 + j / 5 + i * 0.17) % 1; soft(ctx, 'dark' + (i + j) % 3, X + v * q * 5, Y - v * q * 4.4, q * (0.6 + 1.9 * v), 0.6 * Math.min(1, v * 6) * (1 - v)); }
  }

  // fireworks: a town that has just become a larger one, a war that is won
  function fireworks(ctx, H, R, t, id) {
    const C = ['#ffd34d', '#ff6a5a', '#7fd4ff', '#9df08a', '#e79bff'];
    for (let i = 0; i < 7; i++) {
      const v = t - i * 0.62; if (v < 0 || v > 2) continue; const a = rnd(i, id) * TAU, d = R * 0.55 * rnd(id, i), x = H.X(0, 0) + Math.cos(a) * d * H.U, y = H.Y(0, 0) + Math.sin(a) * d * H.U - 12 * H.U, c = C[Math.floor(rnd(i, id + 4) * 5)], r = R * 0.36 * H.U * (1 - Math.pow(1 - within((v - 0.35) / 1.1, 0, 1), 3));
      const q = Math.max(1, 1.3 * H.U);
      if (v < 0.35) { ctx.globalAlpha = 0.9 * L.k; ctx.fillStyle = '#fff3c4'; ctx.fillRect(x, y + (0.35 - v) * 60 * H.U, q, 4 * H.U); continue; }
      const f = v < 1.1 ? 1 : 1 - (v - 1.1) / 0.9; if (v < 0.6) soft(ctx, 'flash', x, y, R * 0.34 * H.U * (1 - (v - 0.35) * 2), 0.9); soft(ctx, 'glow', x, y, r * 1.3, 0.35 * f);
      ctx.globalAlpha = f * L.k; ctx.strokeStyle = c; ctx.fillStyle = '#fffbe6'; ctx.lineWidth = q * 1.1; ctx.beginPath(); const fall = (v - 0.35) * (v - 0.35) * 7 * H.U;
      for (let j = 0; j < 22; j++) { const w = j / 22 * TAU + i, k = j % 2 ? 1 : 0.58, a1 = Math.max(0, k - 0.3 * (2 - v)); ctx.moveTo(x + Math.cos(w) * r * a1, y + Math.sin(w) * r * a1 + fall * 0.6); ctx.lineTo(x + Math.cos(w) * r * k, y + Math.sin(w) * r * k + fall); } ctx.stroke();
      for (let j = 0; j < 22; j++) if (v < 1.1 || (Math.floor(t * 18) + j) % 3 === 0) { const w = j / 22 * TAU + i, k = j % 2 ? 1 : 0.58; ctx.fillRect(x + Math.cos(w) * r * k - q * 0.7, y + Math.sin(w) * r * k + fall - q * 0.7, q * 1.4, q * 1.4); }
    }
    ctx.globalAlpha = 1;
  }
  // a hot-air balloon, high up: its shadow lies far beside it
  function balloon(ctx, H, R, t, id) {
    const T = 70, k = (t / T + rnd(id, 7)) % 1, n = Math.floor(t / T + rnd(id, 7)); if (rnd(n, id) < 0.55) return;
    const a = rnd(id, n) * TAU, d = (k - 0.5) * 2.4 * R, e = (rnd(n, 3) - 0.5) * R * 0.7, x = H.X(0, 0) + (Math.cos(a) * d - Math.sin(a) * e) * H.U, y = H.Y(0, 0) + (Math.sin(a) * d + Math.cos(a) * e) * H.U, f = within(Math.min(k, 1 - k) * 9, 0, 1) * L.k;
    ctx.globalAlpha = 0.2 * f; ctx.fillStyle = '#1c183e'; ctx.beginPath(); ctx.ellipse(x + 26 * H.U, y + 30 * H.U, 8 * H.U, 8 * H.U, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = f; H.put('balloon', x, y, 1.7);
  }
  // the house that burns: the one with a chimney nearest to the main street (never a square or a park), and where on the
  // street the fire engine stands: [x, y, how far along]
  function burning(M, w) {
    let best = null, bd = 1e9;
    for (const c of M.smoke || []) for (let k = 2; k < 30; k++) { const t = w.len * k / 32, q = on(w, t, 1), d = Math.abs(Math.hypot(q[0] - c[0], q[1] - c[1]) - 16); if (d < bd) { bd = d; best = [c[0], c[1], t]; } }
    if (best && bd < 34) return best;
    const q = on(w, w.len * 0.28, 1); return [q[0] - Math.sin(q[2]) * 13, q[1] + Math.cos(q[2]) * 13, w.len * 0.28];
  }
  // what a town does: the state it is in decides
  function city(ctx, g, u, M, H, t, id) {
    const S = H.S, p = u.owner, hurt = (u.repLv | 0) > 0 || (u.repC || 0) > 0, st = G.pixStage(u), R = G.PixMap.cityR(st) * G.Oben.SP, w = longest(M.cars) || M.main, big = M.cars && M.cars.length > 0, ty = G.pixCityType(u);
    if (S.lst !== undefined && st > S.lst && S.lo === p && !hurt) S.fw = H.now; S.lst = st; S.lo = p;
    if (w && w.len > 40) {
      if (hurt) {   // houses burn beside the main street, the fire engine stands before them with its jet, an ambulance goes to and fro
        const B = M.burn || (M.burn = burning(M, w)), q = on(w, B[2], 1), d = Math.hypot(B[0] - q[0], B[1] - q[1]) || 1, nx = (B[0] - q[0]) / d, ny = (B[1] - q[1]) / d;
        fire(ctx, H, B[0], B[1], 7.5, t, id); fire(ctx, H, B[0] + ny * 9, B[1] - nx * 9, 5, t, id + 3);
        H.T('fire', q[0], q[1], q[2], 16); blue(ctx, H, q[0], q[1], t); for (let i = 0; i < 12; i++) { const v = (t * 1.7 + i / 12) % 1, u1 = 4 * v * (1 - v); H.dot(q[0] + nx * (3 + (d - 4) * v) + (rnd(i, 1) - 0.5) * 3 * v, q[1] + ny * (3 + (d - 4) * v) - u1 * 4 + (rnd(i, 2) - 0.5) * 3 * v, i % 3 ? '#bfe9ff' : '#ffffff', 1.3); }
        for (let i = 0; i < 2; i++) man(H, q[0] + nx * 5 + Math.cos(q[2]) * (i * 7 - 3.5), q[1] + ny * 5 + Math.sin(q[2]) * (i * 7 - 3.5), '#ffd23a');
        const a = (t / 15 + rnd(id, 8)) % 1, am = on(w, w.len * (a < 0.5 ? 0.98 - 0.58 * ease(a * 2.4) : 0.4 + 0.58 * ease((a - 0.5) * 2.4)), 1); H.T('ambul', am[0], am[1], am[2] + (a < 0.5 ? Math.PI : 0), 16); blue(ctx, H, am[0], am[1], t + 0.1);
      }
      else if (ty === 2) { const q = on(w, (t * 6 + id * 13) % w.len, 1); H.T('plough', q[0], q[1], q[2], 16); if (Math.floor(t * 2.4) % 2) H.dot(q[0], q[1], '#ffb02e', 1.4); }   // a snow town: the plough
      else if (big) { const T = 24, n = Math.floor(t / T + id * 0.31), k = (t / T + id * 0.31) % 1 * T * 24; if (k < w.len && rnd(n, id) > 0.4) { const v = rnd(id, n) > 0.5 ? 1 : -1, q = on(w, k, v); H.T('police', q[0], q[1], q[2], 16); blue(ctx, H, q[0], q[1], t); } }
      if ((p.tireN || 0) > 35) {   // tired of the war: people with their signs in the street
        const n = 12 + Math.round(p.tireN / 5), at = w.len * (0.62 + 0.12 * rnd(id, 2)), C = ['#d9524a', '#4c86c6', '#e9e4d6', '#7a5cd6', '#e0a13a'];
        for (let i = 0; i < n; i++) { const q = on(w, within(at + (Math.floor(i / 3) - n / 6) * 3.4 + Math.sin(t * 0.35 + id) * 9, 0, w.len), 1), s1 = (i % 3 - 1) * 2.6 - w.w / 4, x = q[0] - Math.sin(q[2]) * s1, y = q[1] + Math.cos(q[2]) * s1 + (Math.floor(t * 3 + i * 0.7) % 2) * 0.5; man(H, x, y, C[i % 5]); if (i % 4 === 1) { if (H.U * H.dpr > 0.7) { H.dot(x + 0.5, y - 3, '#ffffff', 3); H.dot(x + 0.5, y - 3, '#d9524a', 1.2); } else H.dot(x + 0.5, y - 3, '#ffffff', 1.6); } }
      }
    }
    if (!hurt && ty !== 2 && st >= 2) balloon(ctx, H, R, t, id);
    if (S.fw !== undefined) { const v = (H.now - S.fw) / 1000; if (v < 6.5) fireworks(ctx, H, R, v, id); else S.fw = undefined; }
  }
  function port(ctx, g, u, M, H, t, id) {
    const C = M.cranes && M.cranes[0], shut = u.shut > 0;
    if (C) {   // fork-lifts between the crane and the stacks; at a closed port they stand
      const q = C[1] + 4, x0 = M.cranes[M.cranes.length - 1][0] + 12, l = 34;
      for (let i = 0; i < Math.min(2, M.cranes.length); i++) { const k = shut ? 0.2 + i * 0.3 : (t / (9 + i * 2.3) + i * 0.4 + rnd(id, i)) % 1, go = k < 0.5, e = ease(go ? k * 2 : 2 - k * 2), y = q - 15 - i * 5; H.T('fork', x0 - 6 - l * e, y, go ? Math.PI : 0, 16, go ? 1 : 0); }
      if (shut) for (let i = 0; i < 3; i++) if (Math.floor(t * 1.4) % 2) H.dot(x0 - 20 + i * 14, q - 1, '#ff4a36', 2);
      // a tug goes round in the harbour
      const F = M.freight; if (F && !shut) { const a = t / 9 + id, r = 9, x = F[0] - F[2] / 2 - 16 + Math.cos(a) * r, y = F[1] + 20 + Math.sin(a) * r * 0.7; for (let i = 1; i < 5; i++) soft(ctx, 'foam', H.X(x + Math.sin(a) * i * 3.4, y - Math.cos(a) * i * 2.4), H.Y(x + Math.sin(a) * i * 3.4, y - Math.cos(a) * i * 2.4), (1.6 + i * 0.7) * H.U, 0.3 - i * 0.05); H.T('tug', x, y, a + Math.PI / 2, 32, undefined, false, 0.7); }
    }
    gulls(ctx, H.X(0, 30), H.Y(0, 30), 46 * H.U, H.U, t, id, 4);
  }
  // what a factory sells is what leaves its gate; its yard shows how it is made
  const LOAD = { auto: 'ctruck', panzer: 'tank', geraet: 'van', plast: 'tanker', oel: 'tanker', stahl: 'steel', elek: 'van', food: 'corn', lux: 'van' };
  L.load = function (g, u) { return LOAD[g.eco && g.goodOf ? g.goodOf(u) : ''] || 'truck'; };
  function factory(ctx, g, u, M, H, t, id) {
    const k = g.eco && g.goodOf ? g.goodOf(u) : 'panzer', c = M.smoke && M.smoke[M.smoke.length - 1], Q = M.gantry ? [[M.gantry[0] + 12, M.gantry[1] + 4], [M.gantry[0] + M.gantry[2] * 0.7, M.gantry[1] + 6]] : M.line ? [[M.line[0] + 6, M.line[1] - 12], [M.line[0] + 24, M.line[1] - 12]] : [[0, 0]];
    if (k === 'auto' || k === 'panzer' || k === 'stahl') weld(ctx, H, Q, t, id);
    if ((k === 'oel' || k === 'plast') && c) {   // the gas is burnt off over the chimney
      const x = H.X(c[0], c[1]), y = H.Y(c[0], c[1]), w = 1 + 0.18 * Math.sin(t * 19 + id) + 0.1 * Math.sin(t * 31); soft(ctx, 'glow', x, y, 13 * H.U * w, 0.55); soft(ctx, 'fire1', x + 2 * H.U, y - 2 * H.U, 5.5 * H.U * w, 0.95); soft(ctx, 'fire0', x + 4 * H.U * w, y - 4.5 * H.U * w, 3.4 * H.U, 0.8);
    }
    if (k === 'stahl') { const q = Q[Q.length - 1], w = 0.5 + 0.5 * Math.sin(t * 0.9 + id); soft(ctx, 'glow', H.X(q[0], q[1]), H.Y(q[0], q[1]), 12 * H.U, 0.25 + 0.45 * w); soft(ctx, 'fire2', H.X(q[0], q[1]), H.Y(q[0], q[1]), 3.6 * H.U, 0.4 + 0.5 * w); }   // the steel is tapped
    if (M.road) { const r = M.road, l = r[2] - r[0], y = r[1] - 21; H.T('fork', r[0] + 16 + l * 0.32 * ease(0.5 + 0.5 * Math.sin(t / 3.1 + id)), y, Math.cos(t / 3.1 + id) > 0 ? 0 : Math.PI, 16, Math.cos(t / 3.1 + id) > 0 ? 1 : 0); }
  }
  function airfield(ctx, g, u, M, H, t, id) {
    const A = M.apron, land = H.land, d = land === undefined ? 1e9 : (H.now - land) / 1000;
    if (M.tower) {   // the windsock: the wind turns slowly, the sock flutters
      const x = M.tower[0] - 12, y = M.tower[1] + 9, w = 0.6 + Math.sin(t / 17 + id) * 0.5; H.dot(x, y, '#f4f3ec', 1.2); for (let i = 0; i < 4; i++) { const a = w + Math.sin(t * 5 - i) * 0.09 * i; H.dot(x + Math.cos(a) * (1.5 + i * 1.9), y + Math.sin(a) * (1.5 + i * 1.9), i % 2 ? '#ffffff' : '#ff6a35', 2.1 - i * 0.25); }
    }
    if (A) for (let i = 0; i < 3; i++) walk(H, [[A[0] + 14, A[3] - 8], [(A[0] + A[2]) / 2, A[1] + 12], [A[2] - 16, A[3] - 9], [(A[0] + A[2]) / 2 + 9, A[3] - 5]], t, id + i * 17, ['#ffd23a', '#5fd06a', '#ff5b45'][i]);
    if (d < 14 && M.run && A) {   // someone has just landed: the fire engine waits beside the runway
      const k = ease(Math.min(d / 3, (14 - d) / 3)), x = A[2] - 14 - 26 * k; H.T('fire', x, A[3] - 2, d < 11 ? Math.PI : 0, 16); blue(ctx, H, x, A[3] - 2, t);
    }
  }
  function silo(ctx, g, u, M, H, t, id) {
    const hw = M.road ? M.road[0][2] : 30, y = M.gate ? M.gate[1] - 6 : 30;
    if (u.arm) {   // a warhead is being mounted: yellow lights turn at every hole, a tanker stands beside
      const a = t * 4; for (const q of M.silos || []) for (const v of [-1, 1]) { const x = q[0] + v * (M.r + 4), z = q[1] + M.r; H.dot(x, z, '#ffb02e', 1.8); soft(ctx, 'glow', H.X(x + Math.cos(a) * 4, z + Math.sin(a) * 4), H.Y(x + Math.cos(a) * 4, z + Math.sin(a) * 4), 4.5 * H.U, 0.5); }
      if (M.silos && M.silos[0]) { const q = M.silos[0], k = ease(Math.min(1, (g.ticks - u.arm.from) / 40)); H.T('tanker', q[0] + 26 * (1 - k), q[1] + M.r + 9, Math.PI, 16); }
    } else for (let i = 0; i < 2; i++) walk(H, [[-hw, y], [hw * 0.3, y], [hw, y], [hw, 0], [-hw, 4]], t * 0.7, id + i * 9, '#4b5a37');   // the guards on their round
  }
  // after it has fired: a lorry brings new missiles to the launcher that is empty
  function sam(ctx, g, u, M, H, t, id) {
    const f = H.shot, d = f ? (H.now - f.at) / 1000 : 1e9;
    if (f && M.launch && d > 5 && d < 17) { const q = M.launch[H.S.sam === undefined ? f.n % M.launch.length : H.S.sam], r = Math.hypot(q[0], q[1]) || 1, ax = q[0] / r, ay = q[1] / r, k = ease(Math.min((d - 5) / 3, (17 - d) / 3)), e = 44 - 26 * k, al = ctx.globalAlpha; ctx.globalAlpha = al * within(k * 4, 0, 1); H.T('reload', q[0] + ax * e, q[1] + ay * e, Math.atan2(-ay, -ax), 32); ctx.globalAlpha = al; if (k > 0.99 && Math.floor(t * 3) % 2) H.dot(q[0] + ax * 14, q[1] + ay * 14, '#ffb02e', 1.6); }
    for (let i = 0; i < 2; i++) if (d > 4) walk(H, [[-22, 20], [20, 24], [24, -8], [-18, -16]], t * 0.8, id + i * 31, '#4b5a37'); else { const w = i * 2.4 + id, r = 26 - 12 * within(d / 1.5, 0, 1); H.dot(Math.cos(w) * r, Math.sin(w) * r, '#4b5a37', 1.5); }   // (an alarm: they run to their places)
  }
  function radar(ctx, g, u, M, H, t, id) {
    const q = M.big || M.dish || [0, 0], T = 19, k = (t / T + rnd(id, 1)) % 1, a = k * TAU; H.T('van', q[0] + Math.cos(a) * 34, q[1] + Math.sin(a) * 27, a + Math.PI / 2, 32);   // (the technicians' round)
    if (Math.floor(t * 0.8 + id) % 2) H.dot(q[0], q[1], '#ff4a36', 1.7);
  }
  function defense(ctx, g, u, M, H, t, id) { for (let i = 0; i < 3; i++) { const a = Math.sin(t * 0.11 + i * 2.1 + id) * 1.4 + i * 2.1 + id, r = 25 + i * 3; H.dot(Math.cos(a) * r, Math.sin(a) * r, i ? '#4b5a37' : '#6b7a4c', 1.5); } }
  // a building site: every stage its work. Lorries tip gravel, then the mixer, the steel is welded, the crane lifts the roof
  function site(ctx, g, u, M, H, t, id) {
    const s = Math.min(3, Math.floor(4 * (g.ticks - u.buildStart) / Math.max(1, u.buildEnd - u.buildStart))), k = (t / 11 + rnd(id, 2)) % 1, x = k < 0.35 ? -34 + 40 * ease(k / 0.35) : k < 0.65 ? 6 : 6 + 40 * ease((k - 0.65) / 0.35), al = ctx.globalAlpha; ctx.globalAlpha = al * within(Math.min(k, 1 - k) * 12, 0, 1);
    H.T(s === 1 ? 'mixer' : s === 0 ? 'truck' : 'steel', x, 20, 0, 16); ctx.globalAlpha = al;
    if (s >= 2) weld(ctx, H, [[-12, -9], [12, -11], [11, 6], [-13, 5]], t, id);
    if (s === 1 && k > 0.38 && k < 0.62) for (let i = 0; i < 3; i++) { const v = (t * 1.6 + i / 3) % 1; H.dot(4 - v * 3, 17 - v * 9, '#c9c9c6', 1.6); }
    if (s === 0 && k > 0.38 && k < 0.6) H.smoke(-4, 12, 4, 1, 1500, 0.35);
    for (let i = 0; i < 3; i++) walk(H, [[-13, -12], [14, -8], [10, 9], [-12, 8], [-26, 12]], t, id + i * 7, i ? '#ffb02e' : '#f4f3ec');   // (helmets)
  }
  const PLACE = { city: city, port: port, factory: factory, airfield: airfield, silo: silo, sam0: sam, sam1: sam, radar: radar, defense: defense, site: site };
  L.PLACE = PLACE;

  // Is there fighting before this place? The direction to it, null when not; looked at twice a second
  const HOT = new Map();
  L.hot = function (g, u, now) {
    let e = HOT.get(u.id); if (e && now - e.at < 500) return e.a; if (HOT.size > 800) HOT.clear(); e = { at: now, a: null }; HOT.set(u.id, e);
    const p = u.owner, inc = p.inc; if (!inc || !inc.length) return null;
    for (let i = 0; i < 24 && e.a === null; i++) { const a = i / 8 * TAU, r = i < 8 ? 6 : i < 16 ? 11 : 16, x = Math.round(u.x + Math.cos(a) * r), y = Math.round(u.y + Math.sin(a) * r); if (x < 0 || y < 0 || x >= g.W || y >= g.H) continue; const o = g.owner[y * g.W + x]; if (o && o !== p.id && inc.some(function (t) { return t.active && t.a.id === o; })) e.a = a; }
    return e.a;
  };

  // The flag over a place that has been taken: the old one comes down, the new one goes up. [player, height 0 to 1]
  const FLAG = [null, 1];
  L.flag = function (S, p, now) {
    if (S.fOf === undefined) S.fOf = p; if (S.fOf !== p && S.fTo !== p) { S.fTo = p; S.fAt = now; }
    FLAG[0] = p; FLAG[1] = 1; if (S.fTo !== p) return FLAG;
    const k = (now - S.fAt) / 1000; if (k < 1.1) { FLAG[0] = S.fOf; FLAG[1] = 1 - ease(k / 1.1); } else if (k < 3) FLAG[1] = ease((k - 1.2) / 1.8); else { S.fOf = p; S.fTo = undefined; }
    return FLAG;
  };

  // ---------------------------------------------------------------- birds
  function bird(ctx, x, y, s, f) { ctx.moveTo(x - s, y - s * f); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.45 * f, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.45 * f, x + s, y - s * f); }
  function gulls(ctx, x, y, R, U, t, id, n) {
    const s = Math.max(2, 2.4 * U); ctx.lineWidth = Math.max(1, 0.8 * U); ctx.lineCap = 'round';
    for (const sh of [1, 0]) { ctx.globalAlpha = (sh ? 0.18 : 0.95) * L.k; ctx.strokeStyle = sh ? '#1c183e' : '#ffffff'; ctx.beginPath(); for (let i = 0; i < n; i++) { const w = t * (0.28 + 0.12 * rnd(i, id)) * (i % 2 ? 1 : -1) + i * 1.9 + id, r = R * (0.45 + 0.55 * rnd(id, i)), glide = Math.sin(t * 0.6 + i * 2) > 0.1; bird(ctx, x + Math.cos(w) * r + sh * 7 * U, y + Math.sin(w) * r * 0.7 + sh * 9 * U, s, glide ? 0.35 : 0.2 + 0.55 * Math.sin(t * 9 + i)); } ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  // Over the land now and then a flock on its way, in its wedge; near the sea dolphins. One or two in the picture, no more
  L.wild = function (ctx, g, z, ox, oy, cw, ch, now, U) {
    if (L.k <= 0) return; G.Real.soften(); const t = now / 1000, W = g.W, cell = 46;
    const x0 = Math.floor(-ox / z / cell) - 1, y0 = Math.floor(-oy / z / cell) - 1, x1 = Math.floor((cw - ox) / z / cell) + 1, y1 = Math.floor((ch - oy) / z / cell) + 1, a0 = ctx.globalAlpha;
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const id = cx * 71 + cy * 193, T = 26, q = t / T + rnd(id, 4), n = Math.floor(q), k = q - n; if (rnd(n, id) < 0.45) continue;
      const bx = (cx + 0.2 + 0.6 * rnd(id, n)) * cell, by = (cy + 0.2 + 0.6 * rnd(n, id + 1)) * cell, tx = Math.floor(bx), ty = Math.floor(by); if (tx < 0 || ty < 0 || tx >= W || ty >= g.H) continue;
      if (g.map.land[ty * W + tx]) {
        const a = rnd(id, n + 2) * TAU, d = (k - 0.5) * 34, X = (bx + Math.cos(a) * d) * z + ox, Y = (by + Math.sin(a) * d) * z + oy, f = within(Math.min(k, 1 - k) * 7, 0, 1), s = Math.max(1.8, 2.2 * U), c = Math.cos(a), si = Math.sin(a), m = 5 + Math.floor(rnd(n, 9) * 5) * 2; if (X < -60 || Y < -60 || X > cw + 60 || Y > ch + 60) continue;
        ctx.lineWidth = Math.max(1, 0.8 * U); for (const sh of [1, 0]) { ctx.globalAlpha = (sh ? 0.16 : 0.85) * f * L.k; ctx.strokeStyle = sh ? '#1c183e' : '#2b2c38'; ctx.beginPath(); for (let i = 0; i < m; i++) { const r = Math.ceil(i / 2), e = (i % 2 ? 1 : -1) * r; bird(ctx, X + (-c * r * 1.6 - si * e * 1.5) * s * 1.4 + sh * 10 * U, Y + (-si * r * 1.6 + c * e * 1.5) * s * 1.4 + sh * 13 * U, s, 0.15 + 0.6 * Math.sin(t * 7 + i)); } ctx.stroke(); }
      } else if (rnd(id, n + 5) > 0.5 && sea(g, tx, ty)) {   // dolphins: up, a bow over the water, down in a little foam
        const a = rnd(id, n) > 0.5 ? 0 : Math.PI, d = (k - 0.5) * 9, f = within(Math.min(k, 1 - k) * 6, 0, 1), r = 5 * U; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) { const v = (t * 0.7 + i * 0.3) % 1.6; if (v > 1) continue; const X = (bx + (a ? -1 : 1) * d) * z + ox + (i * 9 - 9) * U, Y = by * z + oy + (i % 2) * 8 * U, h = Math.sin(v * Math.PI), dir = a ? -1 : 1; if (v < 0.22 || v > 0.8) soft(ctx, 'foam', X + dir * (v - 0.5) * 3 * r, Y, r * 0.7, 0.5 * f); ctx.globalAlpha = f * h * L.k; ctx.lineWidth = Math.max(1.2, 2.3 * U); ctx.strokeStyle = '#55697f'; ctx.beginPath(); const m = X + dir * (v - 0.5) * 3 * r; ctx.moveTo(m - r * 0.8 * dir, Y - h * r * 0.5 + (v > 0.5 ? -1 : 1) * r * 0.35); ctx.quadraticCurveTo(m, Y - h * r - r * 0.4, m + r * 0.8 * dir, Y - h * r * 0.5 + (v > 0.5 ? 1 : -1) * r * 0.35); ctx.stroke(); }
        ctx.lineCap = 'butt';
      }
    }
    ctx.globalAlpha = a0;
  };
  function sea(g, x, y) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, X = Math.round(x + Math.cos(a) * 7), Y = Math.round(y + Math.sin(a) * 7); if (X < 0 || Y < 0 || X >= g.W || Y >= g.H || g.map.land[Y * g.W + X]) return false; } return true; }

  // ---------------------------------------------------------------- the front
  // Where two realms fight, spots along their border come alive, each for a few seconds: shells, rifle fire over the
  // line, soldiers running forward, tanks that fire (only if the attacker has some), a column of smoke. They are found
  // by looking at random fields in the picture, so the cost does not grow with the map or the border
  const SPOTS = [], ROOM = 30, KINDS = ['shell', 'shell', 'rifle', 'rifle', 'run', 'smoke', 'tank', 'tank'];
  let fOf = null, seq = 1;
  L.spots = SPOTS;
  L.front = function (ctx, g, z, ox, oy, cw, ch, now, dpr, U, seen) {   // U: as in the pictures of the buildings; men and tanks twice as large as theirs, so one sees them
    if (fOf !== g) { fOf = g; SPOTS.length = 0; }
    if (L.k <= 0) { SPOTS.length = 0; return; }
    const W = g.W, own = g.owner;
    if (g.phase === 'play' && SPOTS.length < ROOM && g.attacks.length) {
      const room = Math.min(ROOM, 8 + Math.round(cw * ch / 45000));
      for (let i = 0; i < 220 && SPOTS.length < room; i++) {
        const x = Math.floor((Math.random() * cw - ox) / z), y = Math.floor((Math.random() * ch - oy) / z); if (x < 2 || y < 2 || x >= W - 2 || y >= g.H - 2) continue;
        const t = y * W + x, o = own[t]; if (!o) continue; let e = 0, nx = 0, ny = 0; for (const d of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const q = own[t + d[1] * W + d[0]]; if (q && q !== o && (!e || q === e)) { e = q; nx += d[0]; ny += d[1]; } } if (!e || (!nx && !ny)) continue;
        const at = g.attacks.find(function (a) { return a.active && a.tid && ((a.a.id === o && a.tid === e) || (a.a.id === e && a.tid === o)) && (!(a.goal >= 0 || a.spot >= 0) || a.cx === undefined || Math.hypot(a.cx - x, a.cy - y) < 24); }); if (!at || (seen && !seen(t))) continue;
        const mine = at.a.id === o, a = Math.atan2(ny, nx) + (mine ? 0 : Math.PI); let k = KINDS[Math.floor(Math.random() * KINDS.length)]; if (k === 'tank' && !(at.a.tank >= 1)) k = 'rifle';
        if (SPOTS.some(function (s) { return Math.hypot(s.x - x, s.y - y) < (k === 'tank' && s.k === 'tank' ? 4 : 1.6); })) continue;
        const back = !mine && (k === 'tank' || k === 'run') ? 2 : 0;   // (his men and tanks stand on his own side)
        SPOTS.push({ x: x + 0.5 - Math.cos(a) * back, y: y + 0.5 - Math.sin(a) * back, a: a, k: k, at: now + Math.random() * 700, T: k === 'tank' ? 6500 : k === 'smoke' ? 7000 : k === 'shell' ? 3200 : 3000, p: at.a, id: seq++ });
      }
    }
    if (!SPOTS.length) return;
    const a0 = ctx.globalAlpha, s0 = ctx.imageSmoothingEnabled; G.Real.soften(); ctx.imageSmoothingEnabled = true;
    for (let i = SPOTS.length - 1; i >= 0; i--) {
      const s = SPOTS[i], t = (now - s.at) / 1000, k = (now - s.at) / s.T; if (k >= 1) { SPOTS.splice(i, 1); continue; } if (k < 0) continue;
      const x = s.x * z + ox, y = s.y * z + oy; if (x < -60 || y < -60 || x > cw + 60 || y > ch + 60) { SPOTS.splice(i, 1); continue; }
      SPOT[s.k](ctx, s, x, y, Math.max(9, 17 * U), t, k, within(Math.min(k * 6, (1 - k) * 5), 0, 1), dpr, now); ctx.globalAlpha = a0;
    }
    ctx.imageSmoothingEnabled = s0;
  };
  const SPOT = {
    shell: function (ctx, s, x, y, z0, t, k, f) { const z = z0 * 1.35;   // earth thrown up, dust that drifts off, a crater that fades
      soft(ctx, 'dark' + s.id % 3, x, y, z * 0.6, 0.55 * within(t * 4, 0, 1) * (1 - k)); if (t < 0.14) soft(ctx, 'flash', x, y, z * 1.1, 1 - t / 0.14); if (t < 0.4) soft(ctx, 'fire1', x, y, z * 0.55, 1 - t / 0.4);
      const e = 1 - Math.pow(1 - within(t / 1.4, 0, 1), 2); for (let i = 0; i < 4; i++) { const w = rnd(i, s.id) * TAU; soft(ctx, 'grey' + i % 3, x + Math.cos(w) * z * 0.7 * e + t * z * 0.12, y + Math.sin(w) * z * 0.5 * e - e * z * 0.5, z * (0.3 + 0.65 * e), 0.6 * within(t * 5, 0, 1) * Math.pow(1 - within(t / 2.4, 0, 1), 1.4)); }
      if (t < 0.9) { ctx.fillStyle = '#6b5338'; ctx.globalAlpha = L.k; const q = Math.max(1.2, z * 0.13), v = t / 0.9; for (let i = 0; i < 9; i++) { const w = rnd(s.id, i) * TAU, d = z * (0.5 + 1.1 * rnd(i, s.id)) * v; ctx.fillRect(x + Math.cos(w) * d, y + Math.sin(w) * d - 4 * v * (1 - v) * z * 1.1, q, q); } }
    },
    rifle: function (ctx, s, x, y, z, t, k, f) {   // both sides fire over the line, in short bursts
      const n = Math.floor(t * 11), c = Math.cos(s.a), si = Math.sin(s.a); ctx.lineWidth = Math.max(1, z * 0.055); ctx.strokeStyle = '#ffe28c';
      for (const v of [1, -1]) { if (rnd(Math.floor(t * 2.2) + v, s.id) < 0.4) continue; const o = (rnd(s.id, v + 3) - 0.5) * z * 1.5, X = x - c * v * z * 1.1 - si * o, Y = y - si * v * z * 1.1 + c * o, w = s.a + (v < 0 ? Math.PI : 0) + (rnd(n, s.id + v) - 0.5) * 0.4, r0 = z * (0.3 + 1.4 * rnd(n, s.id)), r1 = r0 + z * 0.7; if (n % 2) { soft(ctx, 'glow', X, Y, z * 0.3, 0.9 * f); continue; } ctx.globalAlpha = 0.85 * f * L.k; ctx.beginPath(); ctx.moveTo(X + Math.cos(w) * r0, Y + Math.sin(w) * r0); ctx.lineTo(X + Math.cos(w) * r1, Y + Math.sin(w) * r1); ctx.stroke(); }
    },
    run: function (ctx, s, x, y, z, t, k, f) {   // a squad runs forward, one after the other
      const c = Math.cos(s.a), si = Math.sin(s.a), r = Math.max(1, z * 0.1);
      for (let i = 0; i < 6; i++) { const v = ease(within((t - i * 0.16) / 2, 0, 1)), d = (-1.9 + 2.4 * v) * z, o = (i - 2.5) * z * 0.34 + Math.sin(t * 3 + i) * z * 0.05, X = x + c * d - si * o, Y = y + si * d + c * o; ctx.globalAlpha = 0.3 * f * L.k; ctx.fillStyle = '#1c183e'; ctx.beginPath(); ctx.arc(X + r * 0.7, Y + r * 0.8, r, 0, TAU); ctx.fill(); ctx.globalAlpha = f * L.k; ctx.fillStyle = '#4b5a37'; ctx.beginPath(); ctx.arc(X, Y, r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgb(' + s.p.r + ',' + s.p.g + ',' + s.p.b + ')'; ctx.beginPath(); ctx.arc(X, Y, r * 0.55, 0, TAU); ctx.fill(); }
    },
    smoke: function (ctx, s, x, y, z, t, k, f) {   // something burns
      const w = 0.8 + 0.2 * Math.sin(t * 17); soft(ctx, 'glow', x, y, z * 0.9 * w, 0.4 * f); soft(ctx, 'fire' + s.id % 3, x, y, z * 0.38 * w, 0.9 * f); for (let i = 0; i < 5; i++) { const v = (t * 0.28 + i / 5) % 1; soft(ctx, 'dark' + i % 3, x + v * z * 1.9, y - v * z * 2.1, z * (0.28 + 0.75 * v), 0.6 * f * Math.min(1, v * 6) * (1 - v)); }
    },
    tank: function (ctx, s, x, y, z, t, k, f, dpr, now) {   // it rolls up, halts, fires twice, goes on
      const RL = G.Rework, c = Math.cos(s.a), si = Math.sin(s.a), d = (-2.4 + 1.2 * ease(t / 2) + 0.8 * ease((t - 4.6) / 1.9)) * z, X = x + c * d, Y = y + si * d, U = z * 0.115, tw = s.a + Math.sin(t * 0.8 + s.id) * 0.25; let sh = 9; for (const q of [2.5, 3.9]) if (t >= q) sh = t - q;
      if (t < 2 || t > 4.6) for (let i = 0; i < 3; i++) { const v = (t * 1.3 + i / 3) % 1; soft(ctx, 'grey' + i, X - c * z * (0.8 + v), Y - si * z * (0.8 + v), z * (0.2 + 0.35 * v), 0.3 * f * (1 - v)); }
      ctx.globalAlpha = f * L.k; RL.thing(ctx, 'tankh', X, Y, s.a, 32, s.p, U, dpr); const r = sh < 0.3 ? (1 - sh / 0.3) * z * 0.16 : 0; RL.thing(ctx, 'tankt', X - Math.cos(tw) * r, Y - Math.sin(tw) * r, tw, 32, s.p, U, dpr); ctx.imageSmoothingEnabled = true;
      const mx = X + Math.cos(tw) * z * 1.45, my = Y + Math.sin(tw) * z * 1.45; if (sh < 0.16) { soft(ctx, 'flash', mx, my, z * 0.7, f); soft(ctx, 'fire0', mx, my, z * 0.4, f); } if (sh < 1.2) for (let i = 0; i < 3; i++) soft(ctx, 'white' + i, mx + Math.cos(tw + i - 1) * sh * z * 0.6, my + Math.sin(tw + i - 1) * sh * z * 0.6, z * (0.2 + 0.45 * sh), 0.55 * f * (1 - sh / 1.2));
      const hit = sh - 0.25; if (hit > 0 && hit < 0.9) { const hx = X + Math.cos(tw) * z * 4.4, hy = Y + Math.sin(tw) * z * 4.4; if (hit < 0.2) soft(ctx, 'fire1', hx, hy, z * 0.6, f); soft(ctx, 'grey1', hx, hy - hit * z * 0.5, z * (0.4 + 0.6 * hit), 0.65 * f * (1 - hit / 0.9)); }
    }
  };
  L.SPOT = SPOT;
  void PT; void UT;
})(globalThis.G = globalThis.G || {});
