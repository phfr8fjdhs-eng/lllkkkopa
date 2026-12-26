// Pixel version, «Rework»: life on the map (26.12.2026, Lenno: «more animations, not always the same ones, only when
// near, with a soft transition, and each must make sense»). What is shown says something about the place: a hurt town
// has its fire brigade out, every kind of factory works in its own way, a blockaded port stands still,
// a flak battery is loaded again after it has fired, at the front they fight with what the two sides have.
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

  // the house that burns: the one with a chimney nearest to the main street (never a square or a park), and where on the
  // street the fire engine stands: [x, y, how far along]
  function burning(M, w) {
    let best = null, bd = 1e9;
    for (const c of M.smoke || []) for (let k = 2; k < 30; k++) { const t = w.len * k / 32, q = on(w, t, 1), d = Math.abs(Math.hypot(q[0] - c[0], q[1] - c[1]) - 16); if (d < bd) { bd = d; best = [c[0], c[1], t]; } }
    if (best && bd < 34) return best;
    const q = on(w, w.len * 0.28, 1); return [q[0] - Math.sin(q[2]) * 13, q[1] + Math.cos(q[2]) * 13, w.len * 0.28];
  }
  // a town moves by itself (its cars); only a hurt one gets something here: houses burn beside the main street, the fire
  // engine stands before them with its jet (no parades and protests: Lenno, 26.12.2026)
  function city(ctx, g, u, M, H, t, id) {
    const w = longest(M.cars) || M.main; if (!((u.repLv | 0) > 0 || (u.repC || 0) > 0) || !w || w.len <= 40) return;
    const B = M.burn || (M.burn = burning(M, w)), q = on(w, B[2], 1), d = Math.hypot(B[0] - q[0], B[1] - q[1]) || 1, nx = (B[0] - q[0]) / d, ny = (B[1] - q[1]) / d;
    fire(ctx, H, B[0], B[1], 7.5, t, id); fire(ctx, H, B[0] + ny * 9, B[1] - nx * 9, 5, t, id + 3);
    H.T('fire', q[0], q[1], q[2], 16); blue(ctx, H, q[0], q[1], t); for (let i = 0; i < 12; i++) { const v = (t * 1.7 + i / 12) % 1, u1 = 4 * v * (1 - v); H.dot(q[0] + nx * (3 + (d - 4) * v) + (rnd(i, 1) - 0.5) * 3 * v, q[1] + ny * (3 + (d - 4) * v) - u1 * 4 + (rnd(i, 2) - 0.5) * 3 * v, i % 3 ? '#bfe9ff' : '#ffffff', 1.3); }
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
  // which works it is (WORKS in src/06o_orte.js): what it makes, else what the ground gives it; the luxuries are gold or grown
  L.look = function (g, u) {
    const k = g.goodOf(u); if (k !== 'lux') return k || 'ware'; const r = g.map.sites[u.site].raw; return r === 'gold' || r === 'edel' ? 'gold' : 'lux';
  };
  // each kind of works moves in its own way; M: where, from WORKS in src/06o_orte.js
  const WORK = {
    oel: function (ctx, H, M, t, id) {   // the gas is burnt off at the flare, high when there is much; valves blow off steam
      const F = M.flare, x = H.X(F[0], F[1]), y = H.Y(F[0], F[1]), U = H.U, w = 1 + 0.18 * Math.sin(t * 19 + id) + 0.1 * Math.sin(t * 31), h = w * (0.8 + 0.5 * ease(0.5 + Math.sin(t / 2.7 + id))); soft(ctx, 'glow', x, y, 19 * U * h, 0.6);
      for (let i = 0; i < 5; i++) { const v = (t * 1.5 + i / 5) % 1; soft(ctx, 'fire' + (i + 1) % 3, x + v * 11 * U * h, y - v * 13 * U * h, (6.5 - 4.6 * v) * U * h, 0.95 * (1 - v * 0.7)); } for (let i = 0; i < 4; i++) { const v = (t * 0.35 + i / 4) % 1; soft(ctx, 'dark' + i % 3, x + (11 + v * 26) * U, y - (13 + v * 24) * U, (3 + 7 * v) * U, 0.4 * (1 - v)); }
      const n = Math.floor(t / 3 + id * 0.3), v = (t / 3 + id * 0.3) % 1, q = M.valve[n % M.valve.length]; if (v < 0.6) for (let i = 0; i < 4; i++) { const e = v * (1 + i * 0.35); soft(ctx, 'white' + i % 3, H.X(q[0] + e * 7, q[1] - e * 12), H.Y(q[0] + e * 7, q[1] - e * 12), (1.6 + 6 * e) * U, 0.7 * (1 - v / 0.6)); }
    },
    stahl: function (ctx, H, M, t, id) {   // the furnace glows and is tapped, the ladle runs along its rails, the hall flickers from inside
      const U = H.U, T = 11, k = (t / T + id * 0.23) % 1, F = M.furn, tap = ease(k * 9) * ease((0.3 - k) * 9), L0 = M.ladle; soft(ctx, 'glow', H.X(F[0], F[1]), H.Y(F[0], F[1]), F[2] * 1.7 * U, 0.35 + 0.65 * tap); soft(ctx, 'fire2', H.X(F[0], F[1]), H.Y(F[0], F[1]), F[2] * 0.6 * U, 0.55 + 0.4 * tap);
      if (tap > 0.05) for (let i = 0; i < 16; i++) { const v = (t * 1.3 + i / 16) % 1, a = rnd(i, Math.floor(t * 1.3 + i / 16)) * TAU, d = v * F[2] * 1.9; H.dot(F[0] + Math.cos(a) * d, F[1] + Math.sin(a) * d - 14 * v * (1 - v), i % 3 ? '#ffd27a' : '#fff3c4', 1.4 * tap); }
      const e = k < 0.3 ? 0 : k < 0.68 ? ease((k - 0.3) / 0.38) : 1 - ease((k - 0.72) / 0.28), x = L0[0] + (L0[2] - L0[0]) * e; H.dot(x, L0[1], '#3a3036', 6.4); H.dot(x, L0[1], k < 0.7 ? '#ffb347' : '#6b4a40', 4); if (k < 0.7) { soft(ctx, 'glow', H.X(x, L0[1]), H.Y(x, L0[1]), 9 * U, 0.8); soft(ctx, 'fire1', H.X(x, L0[1]), H.Y(x, L0[1]), 2.6 * U, 0.8); }
      for (let i = 0; i < M.glow.length; i++) { const q = M.glow[i], w = within(Math.sin(t * 1.4 - i * 0.7) * 1.4, 0, 1); if (w > 0.03) soft(ctx, 'glow', H.X(q[0], q[1]), H.Y(q[0], q[1]), 9 * U, 0.75 * w); }   // a slab runs through the hall
      const S = M.slab; soft(ctx, 'glow', H.X(S[0] + 6, S[1]), H.Y(S[0] + 6, S[1]), 13 * U, 0.4 + 0.12 * Math.sin(t * 5));
    },
    elek: function (ctx, H, M, t, id) {   // the fans turn, light runs over the glass, small carts between the halls; the aerial blinks
      const U = H.U; if (U * H.dpr > 0.45) { ctx.strokeStyle = '#e6edf4'; ctx.lineWidth = Math.max(1, 0.9 * U); ctx.globalAlpha = 0.9 * L.k; ctx.beginPath(); for (const q of M.fans) for (let j = 0; j < 3; j++) { const a = t * 7 + j * TAU / 3 + q[0]; ctx.moveTo(H.X(q[0], q[1]), H.Y(q[0], q[1])); ctx.lineTo(H.X(q[0] + Math.cos(a) * 2.7, q[1] + Math.sin(a) * 2.7), H.Y(q[0] + Math.cos(a) * 2.7, q[1] + Math.sin(a) * 2.7)); } ctx.stroke(); }
      const D = M.scan, k = (t / 5 + id * 0.17) % 1; if (k < 0.4) { const a = (k / 0.4 - 0.5) * 2 * D[2], h = Math.sqrt(Math.max(0, D[2] * D[2] - a * a)) * 0.5; soft(ctx, 'glow', H.X(D[0] + a * 0.7, D[1] - h * 0.4), H.Y(D[0] + a * 0.7, D[1] - h * 0.4), 7 * U, 0.7); soft(ctx, 'flash', H.X(D[0] + a * 0.7, D[1] - h * 0.4), H.Y(D[0] + a * 0.7, D[1] - h * 0.4), 3.4 * U, 0.8 * Math.sin(k / 0.4 * Math.PI)); }
      const F = M.fans[0], y = D[1] + D[2] + 4; for (let i = 0; i < 2; i++) { const v = 0.5 + 0.5 * Math.sin(t / 2.6 + i * 2.1 + id), x = F[0] + (D[0] - F[0]) * v; H.dot(x + 0.8, y + 0.9 + i * 3, 'rgba(28,24,62,.4)', 3); H.dot(x, y + i * 3, i ? '#ffffff' : '#ffc93c', 2.8); H.dot(x, y + i * 3, '#3f7fd0', 1.3); }
      if (M.aerial) { const q = M.aerial, on1 = t % 1.4 < 0.25; H.dot(q[0], q[1], on1 ? '#ff4a36' : '#8a2a22', 2); if (on1) soft(ctx, 'glow', H.X(q[0], q[1]), H.Y(q[0], q[1]), 7 * U, 0.6); }
    },
    food: function (ctx, H, M, t, id) {   // the harvester goes up and down its field in its dust; grain runs along the belt into the silos
      const F = M.field, n = Math.max(2, Math.floor((F[2] - F[0]) / 9)), v = (t / 9 + id * 0.31) % n, i = Math.floor(v), k = v - i, up = i % 2, x = F[0] + (i + 0.5) * (F[2] - F[0]) / n, y = up ? F[3] - (F[3] - F[1]) * k : F[1] + (F[3] - F[1]) * k, s = up ? 1 : -1;
      for (let j = 1; j < 6; j++) soft(ctx, 'grey' + j % 3, H.X(x + Math.sin(t * 2 + j) * 1.5, y + s * j * 4), H.Y(x + Math.sin(t * 2 + j) * 1.5, y + s * j * 4), (2 + j) * H.U, 0.34 * (1 - j / 6)); H.T('reaper', x, y, up ? -Math.PI / 2 : Math.PI / 2, 16);
      const B = M.belt; for (let j = 0; j < 9; j++) { const q = (t * 0.22 + j / 9) % 1; H.dot(B[0] + (B[2] - B[0]) * q, B[1], '#ffe08a', 1.7); }
    },
    gold: function (ctx, H, M, t, id) {   // trucks wind out of the pit, ore runs up the belt, now and then a blast loosens the wall
      const P = M.pit, B = M.belt; for (let i = 0; i < 3; i++) { const k = (t / 26 + i / 3 + id * 0.1) % 1, up = k < 0.5, e = up ? k * 2 : 2 - k * 2, a = 0.35 - e * 4.6, r = P[2] * (0.3 + 0.56 * e) + (up ? 1.6 : -1.6); H.T('ore', P[0] + Math.cos(a) * r, P[1] + Math.sin(a) * r, a + (up ? -Math.PI / 2 : Math.PI / 2), 32); }
      for (let j = 0; j < 8; j++) { const q = (t * 0.25 + j / 8) % 1; H.dot(B[0] + (B[3] - B[0]) * q, B[1] + (B[4] - B[1]) * q, '#ffd34d', 1.8); }
      const n = Math.floor(t / 12 + id * 0.41), v = (t / 12 + id * 0.41) % 1 * 12; if (v < 3) { const a = rnd(n, id) * TAU, x = P[0] + Math.cos(a) * P[2] * 0.62, y = P[1] + Math.sin(a) * P[2] * 0.62; if (v < 0.18) soft(ctx, 'flash', H.X(x, y), H.Y(x, y), 9 * H.U, 1); for (let i = 0; i < 5; i++) { const w = i * 1.26, e = 1 - Math.pow(1 - within(v / 1.2, 0, 1), 2); soft(ctx, 'grey' + i % 3, H.X(x + Math.cos(w) * 7 * e, y + Math.sin(w) * 5 * e - 5 * e), H.Y(x + Math.cos(w) * 7 * e, y + Math.sin(w) * 5 * e - 5 * e), (3 + 8 * e) * H.U, 0.75 * (1 - v / 3)); } }
    },
    lux: function (ctx, H, M, t, id) {   // lamps go on in one glass house after another; the fountain in the court plays
      for (let i = 0; i < M.glass.length; i++) { const q = M.glass[i], w = within(Math.sin(t * 0.7 - i * 0.9 + id) * 1.5 - 0.3, 0, 1); if (w > 0.02) for (const e of [-0.28, 0, 0.28]) soft(ctx, 'glow', H.X(q[0] + q[2] * e, q[1]), H.Y(q[0] + q[2] * e, q[1]), 7 * H.U, 0.55 * w); }
      const F = M.fount; for (let i = 0; i < 12; i++) { const v = (t * 0.9 + i / 12) % 1, a = i * 2.4; H.dot(F[0] + Math.cos(a) * v * 5, F[1] + Math.sin(a) * v * 4 - 16 * v * (1 - v), i % 2 ? '#ffffff' : '#bfe9ff', 1.2); }
    },
    auto: function (ctx, H, M, t, id) {   // new cars are driven round the track; welding at the end of the line
      weld(ctx, H, M.weld, t, id); const T = M.track; if (!T) return; const k = T[2], r = T[3], C = 4 * k + TAU * r;
      for (let i = 0; i < 3; i++) { let d = (t * (17 + i * 2.6) + i * C / 3) % C, x, y, a; if (d < 2 * k) { x = -k + d; y = -r; a = 0; } else if ((d -= 2 * k) < Math.PI * r) { a = d / r; x = k + Math.sin(a) * r; y = -Math.cos(a) * r; } else if ((d -= Math.PI * r) < 2 * k) { x = k - d; y = r; a = Math.PI; } else { d -= 2 * k; a = Math.PI + d / r; x = -k + Math.sin(a) * r; y = -Math.cos(a) * r; } H.T('car' + i, T[0] + x, T[1] + y, a, 32); }
    },
    plast: function (ctx, H, M, t, id) {   // the vats are stirred and give off vapour in their colour
      const V = M.vats; for (let i = 0; i < V.length; i++) { const k = (t / 3.4 + i * 0.37 + id * 0.2) % 1, q = V[i]; if (i % 3 === 2) continue; if (k < 0.7) for (let j = 0; j < 2; j++) { const v = Math.min(1, k / 0.7 + j * 0.2); soft(ctx, 'white' + (i + j) % 3, H.X(q[0] + v * 6, q[1] - v * 9), H.Y(q[0] + v * 6, q[1] - v * 9), (2 + 4.5 * v) * H.U, 0.55 * (1 - v)); } const a = t * 1.7 + i; H.dot(q[0] + Math.cos(a) * q[2] * 0.6, q[1] + Math.sin(a) * q[2] * 0.6, '#ffffff', 1.3); }
    },
    panzer: function (ctx, H, M, t, id) {   // a new tank is tried: over the bumps, a halt, a shot into the bank, back again
      weld(ctx, H, M.weld, t, id); const C = M.course, k = (t / 16 + id * 0.27) % 1, go = k < 0.4 ? ease(k / 0.4) : k < 0.56 ? 1 : 1 - ease((k - 0.56) / 0.42), x = C[0] + C[2] * 0.72 * go, sh = (k - 0.47) * 16, b = Math.abs(Math.sin(go * 9.4)) * 0.6; if ((k < 0.38 && k > 0.02) || (k > 0.6 && k < 0.96)) for (let i = 1; i < 5; i++) soft(ctx, 'grey' + i % 3, H.X(x - (k < 0.4 ? 1 : -1) * (6 + i * 4), C[1]), H.Y(x - (k < 0.4 ? 1 : -1) * (6 + i * 4), C[1]), (2.4 + i * 1.4) * H.U, 0.45 * (1 - i / 5));
      H.T('tank', x, C[1] - b, 0, 16); if (sh > 0 && sh < 1.2) { const mx = x + 12, X = H.X(mx, C[1]), Y = H.Y(mx, C[1]); if (sh < 0.15) { soft(ctx, 'flash', X, Y, 8 * H.U, 1); soft(ctx, 'fire0', X, Y, 5 * H.U, 1); } for (let i = 0; i < 3; i++) soft(ctx, 'white' + i, X + sh * (2 + i * 4) * H.U, Y - sh * 3 * H.U, (2 + 5 * sh) * H.U, 0.6 * (1 - sh / 1.2)); }
    }
  };
  WORK.geraet = WORK.elek;
  function factory(ctx, g, u, M, H, t, id) {
    const f = M.look && WORK[M.look]; if (f) { f(ctx, H, M, t, id); return; }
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
  const SPOTS = [], ROOM = 30;
  // what is fought with there: only what the two really have. Guns stand on the side of the one who owns them
  const armed = function (g, a, b) { const K = ['shell', 'rifle', 'rifle', 'run', 'smoke']; if (a.tank >= 2) K.push('push', 'push', 'push'); if (a.tank >= 1) K.push('tank', b.tank >= 1 ? 'duel' : 'atgm', b.tank >= 1 ? 'duel' : 'atgm'); for (const q of [a, b]) { const n = g.lineLv ? g.lineLv(q, 'artil') : 0, i = q === a ? 0 : 1; if (n >= 1) K.push('how' + i, 'how' + i); if (n >= 3) K.push('mlrs' + i, 'mlrs' + i); } return K; };
  const LAST = { tank: 6500, smoke: 7000, shell: 3200, rifle: 3000, run: 3000, how: 9000, mlrs: 7500, duel: 7500, atgm: 5200, push: 10500 }, BIG = { tank: 1, how: 1, mlrs: 1, duel: 1, push: 1 };   // how long each lasts, in ms; the big ones keep apart
  let fOf = null, seq = 1;
  // what the fighting leaves on the ground for a while: craters and burnt out tanks. Never more than `most`, the oldest go first
  const MARKS = [], AT = { z: 1, ox: 0, oy: 0, now: 0 }, most = 80, stays = 45000;
  function mark(x, y, z, k, a) {   // at a place of the picture; the same hit asks for several frames
    const X = (x - AT.ox) / AT.z, Y = (y - AT.oy) / AT.z;
    for (const m of MARKS) if (m.k === k && AT.now - m.at < 700 && Math.abs(m.x - X) < 0.35 && Math.abs(m.y - Y) < 0.35) return;
    if (MARKS.length >= most) MARKS.shift();
    MARKS.push({ x: X, y: Y, r: z / AT.z, k: k, a: a || 0, at: AT.now, id: seq++ });
  }
  L.mark = mark;
  function scars(ctx, cw, ch, now) {
    for (let i = MARKS.length - 1; i >= 0; i--) {
      const m = MARKS[i], k = (now - m.at) / stays; if (k >= 1 || k < 0) { MARKS.splice(i, 1); continue; }
      const x = m.x * AT.z + AT.ox, y = m.y * AT.z + AT.oy, r = m.r * AT.z; if (x < -20 || y < -20 || x > cw + 20 || y > ch + 20) continue;
      const f = Math.min(1, (1 - k) * 3) * within(k * 60, 0, 1);
      if (m.k) {   // a wreck: burnt ground, a dark hull with its turret askew, a thread of smoke at first
        soft(ctx, 'dark' + m.id % 3, x, y, r * 1.1, 0.5 * f); ctx.save(); ctx.translate(x, y); ctx.rotate(m.a); ctx.globalAlpha = 0.9 * f * L.k; ctx.fillStyle = '#26232b'; ctx.fillRect(-r * 0.62, -r * 0.4, r * 1.24, r * 0.8); ctx.fillStyle = '#3a343a'; ctx.fillRect(-r * 0.5, -r * 0.24, r * 0.95, r * 0.48); ctx.rotate(0.7); ctx.fillStyle = '#1b1920'; ctx.fillRect(-r * 0.26, -r * 0.24, r * 0.5, r * 0.48); ctx.fillRect(0, -r * 0.05, r * 0.95, r * 0.1); ctx.restore();
        if (k < 0.4) for (let j = 0; j < 3; j++) { const v = (now / 3400 + j / 3 + m.id * 0.37) % 1; soft(ctx, 'dark' + j, x + v * r * 1.5, y - v * r * 1.9, r * (0.2 + 0.5 * v), 0.45 * f * (1 - k / 0.4) * Math.min(1, v * 5) * (1 - v)); }
      } else { soft(ctx, 'dark' + m.id % 3, x, y, r, 0.5 * f); soft(ctx, 'dark' + (m.id + 1) % 3, x, y, r * 0.5, 0.55 * f); }
    }
  }
  // a soldier from above: shadow, helmet in the colour of his country, his rifle
  function trooper(ctx, X, Y, a, r, p, f) {
    ctx.globalAlpha = 0.3 * f * L.k; ctx.fillStyle = '#1c183e'; ctx.beginPath(); ctx.arc(X + r * 0.7, Y + r * 0.8, r, 0, TAU); ctx.fill(); ctx.globalAlpha = f * L.k;
    ctx.strokeStyle = '#23211f'; ctx.lineWidth = Math.max(1, r * 0.5); ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(a + 0.12) * r * 2.3, Y + Math.sin(a + 0.12) * r * 2.3); ctx.stroke();
    ctx.fillStyle = '#4b5a37'; ctx.beginPath(); ctx.arc(X, Y, r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')'; ctx.beginPath(); ctx.arc(X, Y, r * 0.55, 0, TAU); ctx.fill();
  }
  L.spots = SPOTS;
  L.front = function (ctx, g, z, ox, oy, cw, ch, now, dpr, U, seen) {   // U: as in the pictures of the buildings; men and tanks twice as large as theirs, so one sees them
    if (fOf !== g) { fOf = g; SPOTS.length = MARKS.length = 0; }
    if (L.k <= 0) { SPOTS.length = 0; return; }
    AT.z = z; AT.ox = ox; AT.oy = oy; AT.now = now;
    const W = g.W, own = g.owner;
    if (g.phase === 'play' && SPOTS.length < ROOM && g.attacks.length) {
      const room = Math.min(ROOM, 10 + Math.round(cw * ch / 32000));
      for (let i = 0; i < 220 && SPOTS.length < room; i++) {
        const x = Math.floor((Math.random() * cw - ox) / z), y = Math.floor((Math.random() * ch - oy) / z); if (x < 2 || y < 2 || x >= W - 2 || y >= g.H - 2) continue;
        const t = y * W + x, o = own[t]; if (!o) continue; let e = 0, nx = 0, ny = 0; for (const d of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const q = own[t + d[1] * W + d[0]]; if (q && q !== o && (!e || q === e)) { e = q; nx += d[0]; ny += d[1]; } } if (!e || (!nx && !ny)) continue;
        const at = g.attacks.find(function (a) { return a.active && a.tid && ((a.a.id === o && a.tid === e) || (a.a.id === e && a.tid === o)) && (!(a.goal >= 0 || a.spot >= 0) || a.cx === undefined || Math.hypot(a.cx - x, a.cy - y) < 24); }); if (!at || (seen && !seen(t))) continue;
        const mine = at.a.id === o, a = Math.atan2(ny, nx) + (mine ? 0 : Math.PI); const foe = g.players[at.tid] || at.a, KD = armed(g, at.a, foe); let k = KD[Math.floor(Math.random() * KD.length)], p = at.a, turn = 0; if (k.slice(0, 3) === 'how' || k.slice(0, 4) === 'mlrs') { if (k.slice(-1) === '1') { p = foe; turn = Math.PI; } k = k.slice(0, -1); }
        const big = k === 'how' || k === 'mlrs' || k === 'duel' || k === 'push'; if (big && SPOTS.filter(function (s) { return s.k === k; }).length > 2) k = 'shell';
        const gun = k === 'how' || k === 'mlrs', A = a + turn, own0 = turn ? !mine : mine, back = gun ? (own0 ? 3.4 : 5) : !mine && (k === 'tank' || k === 'push' || k === 'run' || k === 'duel' || k === 'atgm') ? 2 : 0, X = x + 0.5 - Math.cos(A) * back, Y = y + 0.5 - Math.sin(A) * back;   // (men, tanks and guns stand on their own side)
        if (SPOTS.some(function (s) { return Math.hypot(s.x - X, s.y - Y) < (BIG[k] && BIG[s.k] ? 5 : 1.6); })) continue;
        if (gun && own[Math.floor(Y) * W + Math.floor(X)] !== p.id) continue;
        SPOTS.push({ x: X, y: Y, a: A, k: k, at: now + Math.random() * 700, T: LAST[k], p: p, q: foe, id: seq++ });
      }
    }
    if (!SPOTS.length && !MARKS.length) return;
    const a0 = ctx.globalAlpha, s0 = ctx.imageSmoothingEnabled; G.Real.soften(); ctx.imageSmoothingEnabled = true;
    scars(ctx, cw, ch, now);
    for (let i = SPOTS.length - 1; i >= 0; i--) {
      const s = SPOTS[i], t = (now - s.at) / 1000, k = (now - s.at) / s.T; if (k >= 1) { SPOTS.splice(i, 1); continue; } if (k < 0) continue;
      const x = s.x * z + ox, y = s.y * z + oy; if (x < -60 || y < -60 || x > cw + 60 || y > ch + 60) { SPOTS.splice(i, 1); continue; }
      s.px = z; s.g = g; if (BIG[s.k] && !s.lost && own[Math.floor(s.y) * W + Math.floor(s.x)] !== s.p.id) { s.lost = 1; s.T = Math.min(s.T, now - s.at + 700); }   // overrun: it is gone
      SPOT[s.k](ctx, s, x, y, Math.max(10, 21 * U), t, k, within(Math.min(k * 6, (1 - k) * 5), 0, 1), dpr, now); ctx.globalAlpha = a0;
    }
    ctx.imageSmoothingEnabled = s0;
  };
  const SPOT = {
    shell: function (ctx, s, x, y, z0, t, k, f) { const z = z0 * 1.35;   // earth thrown up, dust that drifts off, a crater that fades
      if (t > 0.1 && !s.md) { s.md = 1; mark(x, y, z * 0.5); } if (t < 0.14) soft(ctx, 'flash', x, y, z * 1.1, 1 - t / 0.14); if (t < 0.4) soft(ctx, 'fire1', x, y, z * 0.55, 1 - t / 0.4);
      const e = 1 - Math.pow(1 - within(t / 1.4, 0, 1), 2); for (let i = 0; i < 4; i++) { const w = rnd(i, s.id) * TAU; soft(ctx, 'grey' + i % 3, x + Math.cos(w) * z * 0.7 * e + t * z * 0.12, y + Math.sin(w) * z * 0.5 * e - e * z * 0.5, z * (0.3 + 0.65 * e), 0.6 * within(t * 5, 0, 1) * Math.pow(1 - within(t / 2.4, 0, 1), 1.4)); }
      if (t < 0.9) { ctx.fillStyle = '#6b5338'; ctx.globalAlpha = L.k; const q = Math.max(1.2, z * 0.13), v = t / 0.9; for (let i = 0; i < 9; i++) { const w = rnd(s.id, i) * TAU, d = z * (0.5 + 1.1 * rnd(i, s.id)) * v; ctx.fillRect(x + Math.cos(w) * d, y + Math.sin(w) * d - 4 * v * (1 - v) * z * 1.1, q, q); } }
    },
    rifle: function (ctx, s, x, y, z, t, k, f) {   // both sides fire over the line, in short bursts
      const n = Math.floor(t * 11), c = Math.cos(s.a), si = Math.sin(s.a); ctx.lineWidth = Math.max(1, z * 0.055); ctx.strokeStyle = '#ffe28c';
      for (const v of [1, -1]) { if (rnd(Math.floor(t * 2.2) + v, s.id) < 0.4) continue; const o = (rnd(s.id, v + 3) - 0.5) * z * 1.5, X = x - c * v * z * 1.1 - si * o, Y = y - si * v * z * 1.1 + c * o, w = s.a + (v < 0 ? Math.PI : 0) + (rnd(n, s.id + v) - 0.5) * 0.4, r0 = z * (0.3 + 1.4 * rnd(n, s.id)), r1 = r0 + z * 0.7; if (n % 2) { soft(ctx, 'glow', X, Y, z * 0.3, 0.9 * f); continue; } ctx.globalAlpha = 0.85 * f * L.k; ctx.beginPath(); ctx.moveTo(X + Math.cos(w) * r0, Y + Math.sin(w) * r0); ctx.lineTo(X + Math.cos(w) * r1, Y + Math.sin(w) * r1); ctx.stroke(); }
    },
    run: function (ctx, s, x, y, z, t, k, f) {   // a squad runs forward, one after the other
      const c = Math.cos(s.a), si = Math.sin(s.a), r = Math.max(1, z * 0.1);
      for (let i = 0; i < 6; i++) { const v = ease(within((t - i * 0.16) / 2, 0, 1)), d = (-1.9 + 2.4 * v) * z, o = (i - 2.5) * z * 0.34 + Math.sin(t * 3 + i) * z * 0.05, X = x + c * d - si * o, Y = y + si * d + c * o; trooper(ctx, X, Y, s.a, r, s.p, f); }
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
  // how far a gun shoots, in pixels: to where the other's land begins and a bit into it. Asked once per shot (i), the
  // front moves on
  function far(s, i, z, e) {
    const H = s.hit || (s.hit = []); if (H[i] === undefined) { let d = 1; for (; d < 14; d++) { const x = Math.floor(s.x + Math.cos(s.a) * d), y = Math.floor(s.y + Math.sin(s.a) * d); if (x < 0 || y < 0 || x >= s.g.W || y >= s.g.H || s.g.owner[y * s.g.W + x] !== s.p.id) break; } H[i] = d; }
    return H[i] * s.px + z * e;
  }
  // one shell or rocket goes in: flash, earth, dust (h: seconds since)
  function hit(ctx, x, y, z, h, i) {
    if (h < 0 || h > 1.6) return; if (h < 0.1) mark(x, y, z * 0.36); if (h < 0.12) soft(ctx, 'flash', x, y, z * 0.9, 1); if (h < 0.35) soft(ctx, 'fire1', x, y, z * 0.5, 1 - h / 0.35); const e = 1 - Math.pow(1 - within(h / 0.8, 0, 1), 2);
    soft(ctx, 'dark' + i % 3, x, y, z * 0.4, 0.5 * (1 - h / 1.6)); soft(ctx, 'grey' + i % 3, x + h * z * 0.15, y - e * z * 0.55, z * (0.25 + 0.6 * e), 0.7 * (1 - h / 1.6)); soft(ctx, 'grey' + (i + 1) % 3, x - e * z * 0.4, y - e * z * 0.15, z * (0.2 + 0.4 * e), 0.5 * (1 - h / 1.6));
  }
  // guns behind the line: two howitzers fire in turn, kick back, the shells climb over the front and come down
  SPOT.how = function (ctx, s, x, y, z, t, k, f, dpr) {
    const RL = G.Rework, c = Math.cos(s.a), si = Math.sin(s.a), U = z * 0.1;
    for (let i = 0; i < 2; i++) {
      const o = (i - 0.5) * z * 2.3, d0 = (i ? -0.4 : 0) * z, w = s.a + (i - 0.5) * 0.1; let sh = 99, n = 0; for (let j = 0; j < 4; j++) { const q = 0.7 + j * 1.9 + i * 0.95; if (t >= q) { sh = t - q; n = j; } }
      const kick = sh < 0.5 ? (1 - sh / 0.5) * z * 0.28 : 0, X = x + c * (d0 - kick) - si * o, Y = y + si * (d0 - kick) + c * o; ctx.globalAlpha = f * L.k; RL.thing(ctx, 'how', X, Y, w, 32, s.p, U, dpr); ctx.imageSmoothingEnabled = true;
      const mx = X + Math.cos(w) * z * 1.5, my = Y + Math.sin(w) * z * 1.5; if (sh < 0.16) { soft(ctx, 'flash', mx, my, z * 0.9, f); soft(ctx, 'fire0', mx, my, z * 0.5, f); } if (sh < 1.4) for (let j = 0; j < 4; j++) soft(ctx, 'white' + j % 3, mx + Math.cos(w + (j - 1.5) * 0.5) * sh * z * 0.9, my + Math.sin(w + (j - 1.5) * 0.5) * sh * z * 0.9, z * (0.25 + 0.5 * sh), 0.6 * f * (1 - sh / 1.4));
      const D = far(s, n * 2 + i, z, 1.5 + 4 * rnd(s.id + i, n)), side = (rnd(n, s.id + i) - 0.5) * z * 2.4, tx = x + c * D - si * (o * 0.5 + side), ty = y + si * D + c * (o * 0.5 + side), v = sh / 1.15;
      if (v < 1) { const h = 4 * v * (1 - v) * z * 2.2, px = mx + (tx - mx) * v, py = my + (ty - my) * v; ctx.globalAlpha = 0.3 * f * L.k; ctx.fillStyle = '#1c183e'; const r = Math.max(1, z * 0.09); ctx.fillRect(px - r, py - r, 2 * r, 2 * r); ctx.globalAlpha = f * L.k; ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(px, py - h, r * (1 + 0.5 * (h / z / 2.2)), 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,130,.55)'; ctx.lineWidth = r; const v2 = Math.max(0, v - 0.09), h2 = 4 * v2 * (1 - v2) * z * 2.2; ctx.beginPath(); ctx.moveTo(px, py - h); ctx.lineTo(mx + (tx - mx) * v2, my + (ty - my) * v2 - h2); ctx.stroke(); }
      else hit(ctx, tx, ty, z * 1.25, sh - 1.15, n);
    }
  };
  // a rocket launcher empties its tubes in one go: twelve trails over the front, a carpet of hits, then it drives off
  SPOT.mlrs = function (ctx, s, x, y, z, t, k, f, dpr) {
    const RL = G.Rework, c = Math.cos(s.a), si = Math.sin(s.a), off = t > 4.6 ? ease((t - 4.6) / 2.6) * z * 3 : 0, X = x - c * off, Y = y - si * off, N = 12; ctx.globalAlpha = f * L.k; RL.thing(ctx, 'mlrs', X, Y, s.a, 32, s.p, z * 0.12, dpr); ctx.imageSmoothingEnabled = true;
    const last = t - 0.8 - (N - 1) * 0.19; if (t > 0.8 && last < 2.4) for (let i = 0; i < 5; i++) soft(ctx, 'white' + i % 3, x - c * z * (1.2 + i * 0.35) - si * (rnd(i, s.id) - 0.5) * z, y - si * z * (1.2 + i * 0.35) + c * (rnd(i, s.id) - 0.5) * z, z * (0.5 + 0.14 * i + 0.2 * Math.max(0, last)), 0.6 * f * within((t - 0.8) * 3, 0, 1) * (1 - within(last / 2.4, 0, 1)));
    for (let i = 0; i < N; i++) {
      const h = t - 0.8 - i * 0.19; if (h < 0) break; const D = far(s, i, z, 0.8 + 5 * rnd(i, s.id)), o = (rnd(s.id, i) - 0.5) * z * 5, tx = x + c * D - si * o, ty = y + si * D + c * o, v = h / 1.25, at = function (q) { q = within(q, 0, 1); return [x + (tx - x) * q, y + (ty - y) * q - 4 * q * (1 - q) * z * 1.5]; };
      if (h < 0.14) soft(ctx, 'fire0', x + c * z * 0.9, y + si * z * 0.9, z * 0.6, f);
      if (v < 1.5) { const a = at(v), n = 13; for (let j = 0; j < n; j++) { const q = v * j / n, p = at(q), age = (v - q) * 1.25; soft(ctx, 'white' + (i + j) % 3, p[0], p[1], z * (0.13 + 0.24 * age), 0.6 * f * within(1.2 - age * 0.8, 0, 1) * within((1.5 - v) * 2, 0, 1)); } if (v < 1) { const b = at(v + 0.04); ctx.globalAlpha = f * L.k; ctx.lineWidth = Math.max(1.2, z * 0.13); ctx.strokeStyle = '#4b5162'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); soft(ctx, 'fire1', a[0], a[1], z * 0.24, f); } }
      if (v >= 1) hit(ctx, tx, ty, z, h - 1.25, i);
    }
  };
  // the point of an attack: a wedge of three tanks (five, if he has many) rolls over the line, men behind it, the tanks
  // fire in turn, their tracks stay in the ground
  const WEDGE = [[0, 0], [-1.9, -1.5], [-1.9, 1.5], [-3.8, -3], [-3.8, 3]];
  SPOT.push = function (ctx, s, x, y, z, t, k, f, dpr) {
    const RL = G.Rework, c = Math.cos(s.a), si = Math.sin(s.a), U = z * 0.115, n = s.p.tank >= 5 ? 5 : 3, go = function (q) { return (-4.2 + 7.4 * ease(within(q / 9.4, 0, 1))) * z; };
    ctx.lineWidth = Math.max(1, z * 0.13); ctx.strokeStyle = '#3b2c22'; ctx.globalAlpha = 0.28 * f * L.k; ctx.beginPath();
    for (let i = 0; i < n; i++) { const w = WEDGE[i], d0 = go(0) + w[0] * z, d1 = go(t - i * 0.12) + (w[0] - 0.6) * z; for (const e of [-0.3, 0.3]) { const o = (w[1] + e) * z; ctx.moveTo(x + c * d0 - si * o, y + si * d0 + c * o); ctx.lineTo(x + c * d1 - si * o, y + si * d1 + c * o); } }
    ctx.stroke();
    for (let i = 0; i < 8; i++) { const d = go(t - 0.5 - 0.1 * (i % 3)) - (3.2 + 0.9 * (i >> 2) + 0.35 * rnd(i, s.id)) * z, o = ((i % 4) - 1.5) * z * 0.8 + Math.sin(t * 2.4 + i * 1.7) * z * 0.06; trooper(ctx, x + c * d - si * o, y + si * d + c * o, s.a, Math.max(1, z * 0.1), s.p, f); }
    for (let i = n - 1; i >= 0; i--) {
      const w = WEDGE[i], d = go(t - i * 0.12) + w[0] * z, o = w[1] * z, X = x + c * d - si * o, Y = y + si * d + c * o, tw = s.a + Math.sin(t * 0.7 + i * 2.1 + s.id) * 0.18, v0 = t < 8.6; let sh = 9; for (let j = 0; j < 3; j++) { const q = 1.6 + i * 0.75 + j * 2.6; if (t >= q) sh = t - q; }
      if (v0) for (let j = 0; j < 2; j++) { const v = (t * 1.1 + j / 2 + i * 0.3) % 1; soft(ctx, 'grey' + j, X - c * z * (0.8 + v), Y - si * z * (0.8 + v), z * (0.2 + 0.4 * v), 0.32 * f * (1 - v)); }
      const r = sh < 0.3 ? (1 - sh / 0.3) * z * 0.16 : 0; ctx.globalAlpha = f * L.k; RL.thing(ctx, 'tankh', X, Y, s.a, 32, s.p, U, dpr); RL.thing(ctx, 'tankt', X - Math.cos(tw) * r, Y - Math.sin(tw) * r, tw, 32, s.p, U, dpr); ctx.imageSmoothingEnabled = true;
      const mx = X + Math.cos(tw) * z * 1.45, my = Y + Math.sin(tw) * z * 1.45; if (sh < 0.16) { soft(ctx, 'flash', mx, my, z * 0.7, f); soft(ctx, 'fire0', mx, my, z * 0.4, f); } if (sh < 1) soft(ctx, 'white' + i % 3, mx + Math.cos(tw) * sh * z * 0.5, my + Math.sin(tw) * sh * z * 0.5, z * (0.2 + 0.45 * sh), 0.5 * f * (1 - sh));
      if (sh > 0.25 && sh < 1.85) hit(ctx, mx + Math.cos(tw) * z * 3.6, my + Math.sin(tw) * z * 3.6, z * 0.8, sh - 0.25, i);
    }
  };
  // two tanks meet: they roll up, fire at each other, one is hit and burns
  SPOT.duel = function (ctx, s, x, y, z, t, k, f, dpr) {
    const RL = G.Rework, c = Math.cos(s.a), si = Math.sin(s.a), U = z * 0.115, lose = rnd(s.id, 3) < 0.5 ? 0 : 1, end = 4.7, mid = 2.4 * z, cx = x + c * mid, cy = y + si * mid;
    for (let i = 0; i < 2; i++) {
      const g1 = i ? -1 : 1, dead = i === lose && t > end, a = s.a + (i ? Math.PI : 0), e = -5.4 + 2.1 * ease(t / 1.8) + (dead || t < 5.2 || i === lose ? 0 : 1.4 * ease((t - 5.2) / 2)), o = (i ? 0.45 : -0.45) * z * ease(t / 2.4), X = cx + c * g1 * e * z - si * o, Y = cy + si * g1 * e * z + c * o, P = i ? s.q : s.p; let sh = 99; for (const q of i === lose ? [2.1, 3.7] : [2.9, end - 0.22]) if (t >= q) sh = t - q;
      if (t < 1.8) for (let j = 0; j < 3; j++) { const v = (t * 1.3 + j / 3) % 1; soft(ctx, 'grey' + j, X - Math.cos(a) * z * (0.8 + v), Y - Math.sin(a) * z * (0.8 + v), z * (0.2 + 0.35 * v), 0.35 * f * (1 - v)); }
      ctx.globalAlpha = f * L.k; const r = sh < 0.3 ? (1 - sh / 0.3) * z * 0.16 : 0, tw = a + (dead ? 0.7 : 0.05 * Math.sin(t * 2 + i)); if (dead && k > 0.93 && !s.md) { s.md = 1; mark(X, Y, z, 1, a); } RL.thing(ctx, 'tankh', X, Y, a, 32, P, U, dpr); RL.thing(ctx, 'tankt', X - Math.cos(tw) * r, Y - Math.sin(tw) * r, tw, 32, P, U, dpr); ctx.imageSmoothingEnabled = true;
      if (dead) { const h = t - end, w = 0.8 + 0.2 * Math.sin(t * 19); if (h < 0.18) soft(ctx, 'flash', X, Y, z * 1.8, 1); if (h < 0.5) soft(ctx, 'fire2', X, Y, z * (0.8 + h), 1 - h / 0.5); soft(ctx, 'dark0', X, Y, z * 0.9, 0.75 * f); soft(ctx, 'glow', X, Y, z * 1.2 * w, 0.5 * f); soft(ctx, 'fire1', X, Y, z * 0.5 * w, 0.95 * f); for (let j = 0; j < 5; j++) { const v = (t * 0.35 + j / 5) % 1; if (v < h * 0.35) soft(ctx, 'dark' + j % 3, X + v * z * 1.7, Y - v * z * 2, z * (0.3 + 0.7 * v), 0.7 * f * (1 - v)); } }
      else if (sh < 1.1) { const mx = X + Math.cos(tw) * z * 1.45, my = Y + Math.sin(tw) * z * 1.45; if (sh < 0.14) { soft(ctx, 'flash', mx, my, z * 0.7, f); soft(ctx, 'fire0', mx, my, z * 0.4, f); ctx.globalAlpha = 0.9 * L.k; ctx.strokeStyle = '#fff0b0'; ctx.lineWidth = Math.max(1.2, z * 0.09); const q = sh / 0.14 * 4.4 * z; ctx.beginPath(); ctx.moveTo(mx + Math.cos(tw) * Math.max(0, q - z), my + Math.sin(tw) * Math.max(0, q - z)); ctx.lineTo(mx + Math.cos(tw) * q, my + Math.sin(tw) * q); ctx.stroke(); } for (let j = 0; j < 3; j++) soft(ctx, 'white' + j, mx + Math.cos(tw + j - 1) * sh * z * 0.6, my + Math.sin(tw + j - 1) * sh * z * 0.6, z * (0.2 + 0.4 * sh), 0.5 * f * (1 - sh / 1.1)); if (!(i !== lose && t > end - 0.3)) hit(ctx, X + Math.cos(a) * 5.2 * z, Y + Math.sin(a) * 5.2 * z + (i ? 1 : -1) * z * 0.9, z * 0.7, sh - 0.14, i); }
    }
  };
  // he has no tanks: a man with a guided missile stops one; it weaves in, the tank burns
  SPOT.atgm = function (ctx, s, x, y, z, t, k, f, dpr) {
    const RL = G.Rework, c = Math.cos(s.a), si = Math.sin(s.a), U = z * 0.115, end = 2.5, d = -2.6 + 1.7 * ease(Math.min(t, end) / 2.6), X = x + c * d * z, Y = y + si * d * z, bx = x + c * 4.6 * z, by = y + si * 4.6 * z, dead = t > end, r = Math.max(1, z * 0.1);
    ctx.globalAlpha = f * L.k; ctx.fillStyle = '#4b5a37'; ctx.beginPath(); ctx.arc(bx, by, r * 1.1, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgb(' + s.q.r + ',' + s.q.g + ',' + s.q.b + ')'; ctx.beginPath(); ctx.arc(bx, by, r * 0.6, 0, TAU); ctx.fill();
    if (!dead) for (let j = 0; j < 3; j++) { const v = (t * 1.3 + j / 3) % 1; soft(ctx, 'grey' + j, X - c * z * (0.8 + v), Y - si * z * (0.8 + v), z * (0.2 + 0.35 * v), 0.35 * f * (1 - v)); }
    ctx.globalAlpha = f * L.k; RL.thing(ctx, 'tankh', X, Y, s.a, 32, s.p, U, dpr); RL.thing(ctx, 'tankt', X, Y, s.a + (dead ? 0.8 : 0.2 * Math.sin(t)), 32, s.p, U, dpr); ctx.imageSmoothingEnabled = true;
    const m = (t - 1.2) / (end - 1.2), at = function (q) { const w = Math.sin(q * 15) * z * 0.22 * (1 - q); return [bx + (X - bx) * q - si * w, by + (Y - by) * q + c * w]; }; if (m > 0 && m < 1.9) { for (let j = 0; j < 14; j++) { const q = j / 14; if (q > m) break; const p = at(q), age = m - q; soft(ctx, 'white' + j % 3, p[0], p[1], z * (0.12 + 0.2 * age), 0.6 * f * within(1.5 - age, 0, 1)); } if (m < 1) { const p = at(m); soft(ctx, 'glow', p[0], p[1], z * 0.5, 0.9); soft(ctx, 'fire0', p[0], p[1], z * 0.22, 1); } if (m < 0.12) soft(ctx, 'flash', bx, by, z * 0.6, 1); }
    if (dead && k > 0.93 && !s.md) { s.md = 1; mark(X, Y, z, 1, s.a); }
    if (dead) { const h = t - end, w = 0.8 + 0.2 * Math.sin(t * 19); if (h < 0.18) soft(ctx, 'flash', X, Y, z * 1.8, 1); if (h < 0.5) soft(ctx, 'fire2', X, Y, z * (0.8 + h), 1 - h / 0.5); soft(ctx, 'dark0', X, Y, z * 0.9, 0.75 * f); soft(ctx, 'glow', X, Y, z * 1.2 * w, 0.5 * f); soft(ctx, 'fire1', X, Y, z * 0.5 * w, 0.95 * f); for (let j = 0; j < 5; j++) { const v = (t * 0.35 + j / 5) % 1; if (v < h * 0.35) soft(ctx, 'dark' + j % 3, X + v * z * 1.7, Y - v * z * 2, z * (0.3 + 0.7 * v), 0.7 * f * (1 - v)); } }
  };
  L.SPOT = SPOT;
  void PT; void UT;
})(globalThis.G = globalThis.G || {});
