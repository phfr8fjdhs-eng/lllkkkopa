// Pixel version, «Rework»: what a hit does to a building (27.12.2026, Lenno: «animations when rockets come down, for
// every building»). A fuel store goes up in a ball of fire, interceptors cook off and whirl away, a silo throws a jet
// out of its shaft, a high-rise falls in a cloud of dust, a port loses its containers and burning oil drifts on the
// water. After that it burns and smokes for a while; what is destroyed crumbles and leaves rubble that fades.
// Only looks: the page compares the buildings before and after a blast of the game (its effect `boom`), nothing here
// asks for a change in the simulation. Drawn under the blast itself (View.drawFx in 06_view.js).
(function (G) {
  'use strict';
  const H = G.Treffer = {}, UT = G.UT, TAU = Math.PI * 2, LIST = [], MAX = 10;
  const within = G.within, rnd = function (a, b) { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  let SNAP = [], of = null, at = -1e9;
  H.list = LIST;   // (test/treffer.js)
  // the buildings as they stand, looked at twice a second; seen: may the player see it (hid of 06_view.js)
  H.see = function (g, now, hid) {
    if (of !== g) { of = g; LIST.length = 0; at = -1e9; }
    if (now - at < 500) return;
    at = now; let n = 0;
    for (const u of g.structAt.values()) { const s = SNAP[n] || (SNAP[n] = {}); s.u = u; s.lv = u.level; s.x = u.x; s.y = u.y; s.owner = u.owner; s.seen = !hid(g, u); s.built = u.built; n++; }
    SNAP.length = n;
  };
  // a blast of the game: which buildings in it lost levels, which are gone
  H.boom = function (g, f, now) {
    if (of !== g || !f.r) return;
    const late = f.t === UT.HYDRO ? 2600 : f.t === UT.ATOM ? 2000 : 0, r = f.r + 1.5; let i = 0;
    for (const s of SNAP) {
      if (!s.seen || !s.u || Math.abs(s.x - f.x) > r || Math.abs(s.y - f.y) > r) continue;
      const gone = g.structAt.get(s.u.tile) !== s.u, out = !gone && s.built && !s.u.built, lost = gone ? s.lv : out ? Math.max(1, s.lv - s.u.level) : s.lv - s.u.level;   // (out: of use, its ruin stands on)
      if (lost <= 0) continue;
      const kind = s.built ? G.PixDraw.kindOf(s.u) : 'site', off = G.PixWorld && G.PixWorld.placeOf ? G.PixWorld.placeOf(s.u) : null;
      LIST.push({ u: s.u, kind: kind || 'city', x: s.x, y: s.y, ox: off ? off[0] : 0, oy: off ? off[1] : 0, lv: s.lv, gone: gone, big: Math.min(1, 0.45 + lost / Math.max(4, s.lv)), at: now + late + i * 130, seed: (s.x * 73 + s.y * 151) % 9973, owner: s.owner, sea: kind === 'port' && G.Rework.seaDir ? G.Rework.seaDir(g, s.u) : 0 });
      s.lv = gone ? 0 : s.u.level; if (out) s.built = false; if (gone) s.u = null; i++;
    }
    if (LIST.length > MAX) LIST.splice(0, LIST.length - MAX);
  };

  // ---------------------------------------------------------------- the parts, all from above; c: one hit as it is drawn now
  const C = { ctx: null, x: 0, y: 0, R: 0, t: 0, seed: 0, dpr: 1 };
  const X = function (a) { return C.x + a * C.R; }, Y = function (b) { return C.y + b * C.R; };
  const soft = function (n, x, y, r, al) { G.Real.soft(C.ctx, n, x, y, r, al); };
  const bang = function (t0, d, a, b, r, i, sparks, sea) { const k = (C.t - t0) / d; if (k > 0 && k < 1) G.Real.blast(C.ctx, X(a), Y(b), Math.max(3.3, r * C.R), k, C.seed + i, sparks || 0, !!sea); };
  // a fire from t0 to t1: flames that flicker, black smoke drawn off to the upper right, its glow on the ground
  const burn = function (a, b, r, t0, t1, i) {
    const t = C.t, f = within((t - t0) / 0.5, 0, 1) * within((t1 - t) / 2.2, 0, 1); if (f <= 0) return;
    const x = X(a), y = Y(b), q = 1.6 * r * C.R;
    const J = LIST.length > 3 ? 2 : 4; for (let j = 0; j < J; j++) { const v = (t * 0.42 + j / J + rnd(i, j)) % 1; soft('dark' + (i + j) % 3, x + v * q * 2.6, y - v * q * 2.2, q * (0.5 + 1.3 * v), 0.72 * f * Math.min(1, v * 6) * (1 - v)); }
    const w = 0.75 + 0.25 * Math.sin(t * 17 + i * 5) * Math.sin(t * 11 + i); soft('glow', x, y, q * 1.8 * w, 0.4 * f); soft('fire' + i % 3, x, y, q * 0.75 * w, 0.95 * f); soft('fire' + (i + 1) % 3, x + q * 0.25 * Math.sin(t * 9 + i), y - q * 0.2, q * 0.45, 0.8 * f);
  };
  const scorch = function (a, b, r, i) { const f = within(C.t / 0.4, 0, 1) * within((C.T - C.t) / 3, 0, 1); soft('dark' + i % 3, X(a), Y(b), r * C.R, 0.4 * f); };
  // a cloud rolling out over the ground
  const dust = function (a, b, r, t0, d, n, name) { const k = (C.t - t0) / d; if (k <= 0 || k >= 1) return; n = Math.min(n, LIST.length > 3 ? 3 : 6); const e = 1 - (1 - k) * (1 - k); for (let i = 0; i < n; i++) { const w = (i + rnd(C.seed, i)) / n * TAU, q = r * C.R * e * (0.75 + 0.4 * rnd(i, C.seed)); soft((name || 'dust') + i % 3, X(a) + Math.cos(w) * q, Y(b) + Math.sin(w) * q, r * C.R * (0.3 + 0.35 * e), 0.6 * Math.min(1, k * 6) * (1 - k)); } };
  const wave = function (a, b, r, t0, d) { const k = (C.t - t0) / d; if (k <= 0 || k >= 1) return; const c = C.ctx, q = r * C.R * (1 - (1 - k) * (1 - k)); c.globalAlpha = 0.5 * (1 - k); c.strokeStyle = '#fff4dc'; c.lineWidth = Math.max(1, C.R * 0.05 * (1 - k)); c.beginPath(); c.arc(X(a), Y(b), q, 0, TAU); c.stroke(); };
  // pieces thrown up: they turn, their shadows run away from them as they rise, and they stay where they fall
  const throwOut = function (a, b, n, cols, t0, reach, sz, long) {
    n = Math.min(n, LIST.length > 3 ? 3 : 7);   // (1.1.2027: never much at once)
    const t = C.t - t0; if (t <= 0) return; const c = C.ctx, fade = within((C.T - C.t) / 2.5, 0, 1);
    for (let i = 0; i < n; i++) {
      const w = rnd(C.seed + 3, i) * TAU, D = (0.7 + rnd(C.seed, i + 9) * 0.6) * (0.8 + reach * 0.5), k = Math.min(1, t / D), d = reach * C.R * (0.3 + 0.7 * rnd(i, C.seed + 5)) * k, h = 4 * k * (1 - k) * C.R * reach * (0.25 + 0.3 * rnd(i, 7)), s = Math.max(1.2, sz * C.R * (0.6 + 0.7 * rnd(i, 4))) * (1 + h / C.R * 0.5), x = X(a) + Math.cos(w) * d, y = Y(b) + Math.sin(w) * d, o = w + (k < 1 ? t * (4 + 7 * rnd(i, 2)) : 3 * rnd(i, 1)), l = s * (long || 1.5);
      const co = Math.cos(o), si = Math.sin(o), dp = C.dpr; if (h > 0.6) { c.globalAlpha = 0.28; c.setTransform(co * dp, si * dp, -si * dp, co * dp, (x + h) * dp, (y + h) * dp); c.fillStyle = '#1c183e'; c.fillRect(-l / 2, -s / 2, l, s); }
      c.globalAlpha = k < 1 ? 1 : 0.9 * fade; c.setTransform(co * dp, si * dp, -si * dp, co * dp, x * dp, y * dp); c.fillStyle = cols[i % cols.length]; c.fillRect(-l / 2, -s / 2, l, s);
    }
    c.setTransform(C.dpr, 0, 0, C.dpr, 0, 0);
  };
  // interceptors going off on their own: they whirl away on a trail and burst
  const rockets = function (n, t0) {
    for (let i = 0; i < n; i++) {
      const t = C.t - t0 - i * 0.22, D = 1.1; if (t <= 0 || t > D + 0.6) continue; const w0 = rnd(C.seed, i + 60) * TAU, turn = (rnd(i, C.seed) - 0.5) * 7;
      const pos = function (q) { const r = C.R * (0.15 + 1.5 * q), w = w0 + turn * q * q; return [C.x + Math.cos(w) * r, C.y + Math.sin(w) * r]; };
      if (t < D) { for (let j = 0; j < 7; j++) { const q = t / D - j * 0.05; if (q > 0) { const p = pos(q); soft('white' + j % 3, p[0], p[1], C.R * (0.05 + 0.02 * j), 0.7 * (1 - j / 7)); } } const p = pos(t / D); soft('glow', p[0], p[1], C.R * 0.2, 0.9); soft('flash', p[0], p[1], C.R * 0.07, 1); }
      else { const p = pos(1); G.Real.blast(C.ctx, p[0], p[1], Math.max(3.3, C.R * 0.2), (t - D) / 0.6, C.seed + i, 4, false); }
    }
  };
  const sparks = function (a, b, t0, d) {   // a short circuit: blue arcs
    const t = C.t - t0; if (t <= 0 || t > d || rnd(Math.floor(t * 14), C.seed) < 0.45) return; const c = C.ctx; c.globalAlpha = 0.9 * (1 - t / d); c.strokeStyle = '#bff1ff'; c.lineWidth = Math.max(1, C.R * 0.025); c.beginPath();
    for (let i = 0; i < 4; i++) { const f = Math.floor(t * 14) + i * 7; let w = rnd(f, 1) * TAU, x = X(a), y = Y(b); c.moveTo(x, y); for (let j = 0; j < 4; j++) { w += (rnd(f, j + 2) - 0.5) * 1.9; x += Math.cos(w) * C.R * 0.14; y += Math.sin(w) * C.R * 0.14; c.lineTo(x, y); } }
    c.stroke(); soft('glow', X(a), Y(b), C.R * 0.3, 0.5);
  };

  // ---------------------------------------------------------------- every kind its own (distances: 1 is the half width of its picture)
  const P = function (i, r) { const w = rnd(C.seed, i) * TAU, d = r * Math.sqrt(rnd(i, C.seed)); return [Math.cos(w) * d, Math.sin(w) * d]; };
  const KIND = {
    city: function (o) {   // blocks go up one after another, a high-rise comes down in its dust, fires all over town
      const n = 2 + Math.round(4 * o.big); for (let i = 0; i < n; i++) { const p = P(i, 0.6); scorch(p[0], p[1], 0.2, i); dust(p[0], p[1], 0.34, 0.25 + i * 0.32, 2.6, 7); bang(0.1 + i * 0.3, 1.2, p[0], p[1], 0.24, i, i < 2 ? 8 : 0); }
      dust(0, 0, 0.75, 0.2, 3.4, 10); throwOut(0, 0, 12, ['#c9c3b6', '#8f8d92', '#d6532f', '#5b9cc4'], 0.12, 0.7, 0.022); for (let i = 0; i < n; i++) { const p = P(i, 0.6); burn(p[0], p[1], 0.075, 0.8 + i * 0.3, C.T - 1 - i * 0.5, i); }
    },
    port: function (o) {   // containers fly, columns of water, oil burning on the sea
      const D = [[0, 1], [-1, 0], [0, -1], [1, 0]][o.sea], a = D[0] * 0.55, b = D[1] * 0.55; scorch(0, 0, 0.3, 1);
      for (let i = 0; i < 3; i++) { const k = (C.t - 0.15 - i * 0.2) / 1.1, u = (i - 1) * 0.36; if (k > 0 && k < 1) G.Real.splash(C.ctx, X(a * 1.15 + D[1] * u), Y(b * 1.15 + D[0] * u), C.R * 0.2, k); }
      bang(0, 1.4, 0, 0, 0.36, 1, 10); bang(0.45, 1.3, a * 0.6, b * 0.6, 0.3, 2, 6, true); throwOut(0, 0, 14, ['#3e6fc4', '#4f9a45', '#c94b36', '#d99a35', '#8c93a3'], 0.05, 0.85, 0.045, 2.4); const f = within(C.t / 1.5, 0, 1) * within((C.T - C.t) / 3, 0, 1); for (let i = 0; i < 4; i++) soft('dark' + i % 3, X(a + D[1] * (i - 1.5) * 0.2), Y(b + D[0] * (i - 1.5) * 0.2), C.R * (0.12 + 0.02 * C.t), 0.4 * f); burn(a * 0.95, b * 0.95, 0.11, 0.7, C.T - 1, 3); burn(-0.2 * D[1], -0.2 * D[0], 0.09, 0.9, C.T - 2, 4);
    },
    airfield: function () {   // the fuel store: a ball of fire and black smoke; a row of craters along the runway
      for (let i = 0; i < 5; i++) { const u = -0.7 + i * 0.35; scorch(u, 0.12, 0.09, i); bang(0.05 + i * 0.12, 0.9, u, 0.12, 0.15, i, 5); } bang(0.5, 2.1, 0.45, -0.28, 0.42, 8, 14); wave(0.45, -0.28, 0.9, 0.5, 0.8); throwOut(0.2, -0.2, 9, ['#c2cad4', '#67748a', '#4c4c5a'], 0.5, 0.7, 0.03, 2.2); burn(0.45, -0.28, 0.17, 0.9, C.T - 0.5, 1); burn(-0.2, -0.25, 0.07, 0.7, C.T - 3, 2);
    },
    silo: function () {   // the rocket in its shaft: a jet of fire straight up, rust-red smoke of its fuel
      bang(0, 1, 0, 0, 0.32, 1, 8); const k = (C.t - 0.5) / 2.2; if (k > 0 && k < 1) { const q = 1 + 0.12 * Math.sin(C.t * 31); soft('glow', C.x, C.y, C.R * 1.2 * (1 - k * 0.5), 0.9 * (1 - k)); soft('fire1', C.x, C.y, C.R * 0.4 * q * (1 - k * 0.4), 1 - k); soft('flash', C.x, C.y, C.R * 0.26 * q * (1 - k), 1 - k); }
      wave(0, 0, 1.3, 0.5, 0.9); scorch(0, 0, 0.42, 0); dust(0, 0, 0.8, 0.6, 4.2, 9, 'ash'); throwOut(0, 0, 8, ['#c9c9c6', '#9fa4a6', '#ecbb3c'], 0.5, 1, 0.06, 1.3); burn(0, 0, 0.13, 1.4, C.T - 0.5, 1);
    },
    sam0: function () { scorch(0, 0, 0.34, 1); bang(0, 1.2, 0, 0, 0.36, 1, 10); throwOut(0, 0, 8, ['#7f8d4a', '#5b6838', '#94a0b2'], 0.05, 0.8, 0.05, 2); rockets(6, 0.4); burn(0.12, -0.1, 0.1, 0.8, C.T - 1, 1); burn(-0.3, 0.16, 0.07, 1.3, C.T - 3, 2); },
    gun: function () { scorch(0, 0, 0.3, 1); bang(0, 1, 0, 0, 0.32, 1, 8); throwOut(0, 0, 7, ['#7f8d4a', '#5b6838', '#39424d'], 0.05, 0.7, 0.05, 2); burn(0, 0, 0.1, 0.8, C.T - 1, 1); },
    sam1: function () { scorch(0, 0, 0.38, 2); bang(0, 1.3, 0, 0, 0.42, 1, 12); throwOut(0, 0, 8, ['#7f8d4a', '#c9c9c6', '#94a0b2'], 0.05, 0.8, 0.06, 2); rockets(8, 0.45); burn(0, 0, 0.12, 0.9, C.T - 1, 1); burn(0.3, 0.2, 0.08, 1.3, C.T - 2, 2); },
    radar: function () { scorch(0, 0, 0.3, 1); bang(0, 1.1, 0, 0, 0.32, 1, 14); throwOut(0, 0, 5, ['#f4f3ec', '#c2cad4'], 0.05, 0.75, 0.16, 1.2); throwOut(0, 0, 8, ['#94a0b2', '#3a4157'], 0.1, 0.9, 0.035, 3); sparks(0.1, -0.05, 0.4, 5); sparks(-0.3, 0.2, 1.1, 3.4); burn(0, 0, 0.09, 1, C.T - 2, 1); },
    defense: function () {   // earth flies, the ammunition goes off in short flashes
      scorch(0, 0, 0.36, 1); dust(0, 0, 0.7, 0.05, 2.4, 9); bang(0, 1.1, 0, 0, 0.36, 1, 10); throwOut(0, 0, 16, ['#8a6f4b', '#6b5338', '#a88c5f'], 0.03, 0.9, 0.04, 1); for (let i = 0; i < 11; i++) { const p = P(i + 30, 0.42); bang(0.7 + i * 0.17 + 0.2 * rnd(i, 3), 0.4, p[0], p[1], 0.1, i, 4); } burn(0.1, 0.05, 0.09, 0.9, C.T - 2, 2);
    },
    factory: function () {   // the tanks: two balls of fire, sheets of the roof, thick smoke for long
      scorch(-0.1, 0, 0.4, 1); bang(0, 1.3, -0.2, 0, 0.34, 1, 8); bang(0.4, 1.9, 0.32, 0.1, 0.46, 2, 14); wave(0.32, 0.1, 1.1, 0.4, 0.8); throwOut(0, 0, 14, ['#94a0b2', '#67748a', '#8a7a66', '#d6532f'], 0.08, 0.95, 0.07, 1.6); burn(0.32, 0.1, 0.18, 0.9, C.T - 0.5, 1); burn(-0.25, -0.05, 0.12, 0.7, C.T - 1.5, 2); burn(0, 0.3, 0.07, 1.5, C.T - 3, 3);
    },
    cloak: function () { scorch(0, 0, 0.3, 1); bang(0, 1.1, 0, 0, 0.36, 1, 10); sparks(0, 0, 0.3, 4.5); for (let i = 0; i < 3; i++) wave(0, 0, 1.2, 0.3 + i * 0.4, 1); throwOut(0, 0, 9, ['#3a4157', '#94a0b2', '#8fe3ff'], 0.05, 0.8, 0.05, 1.8); burn(0, 0, 0.1, 0.9, C.T - 1.5, 1); },
    site: function () { bang(0, 1, 0, 0, 0.36, 1, 8); dust(0, 0, 0.6, 0.05, 2.2, 8); throwOut(0, 0, 12, ['#9b6a42', '#ecbb3c', '#c9c9c6'], 0.04, 0.9, 0.05, 3); burn(0, 0, 0.08, 0.6, C.T - 4, 1); }
  };
  KIND.port.wide = true;
  H.KIND = KIND;
  // unit: CSS pixels per art pixel while the pictures are shown, 0 while there are signs
  H.draw = function (ctx, g, z, ox, oy, now, cw, ch, dpr, unit) {
    if (!LIST.length) return;
    const O = G.Oben, zz = z * (g.S || 1); G.Real.soften(); ctx.imageSmoothingEnabled = true; C.ctx = ctx; C.dpr = dpr;
    for (let i = LIST.length - 1; i >= 0; i--) {
      const o = LIST[i], t = (now - o.at) / 1000, T = 6;
      if (t >= T || of !== g) { LIST.splice(i, 1); continue; }
      C.x = (o.x + 0.5) * z + ox + o.ox * unit; C.y = (o.y + 0.5) * z + oy + o.oy * unit; C.t = t; C.T = T; C.seed = o.seed;
      if (o.R === undefined) { const st = o.kind === 'city' ? 0 : O.stage(o.lv), q = o.kind === 'city' ? G.PixMap.cityR(G.PixArt.cstage(o.lv)) * O.SP : [].concat((O.SIZE[o.kind] || O.SIZE.site)[Math.min(st, (O.SIZE[o.kind] || O.SIZE.site).length - 1)])[0]; o.R = q / O.SP; }
      C.R = unit ? o.R * unit : within(zz * 2.2, 5, 15);
      if (C.x < -2 * C.R || C.y < -2 * C.R || C.x > cw + 2 * C.R || C.y > ch + 2 * C.R) continue;
      if (t < 0) { if (o.gone && unit) G.Rework.ghost(ctx, o.u, C.x, C.y, unit, dpr, 1); continue; }
      if (!unit) { bang(0, 1.4, 0, 0, 0.8, 1); if (zz > 1) burn(0, 0, 0.32, 0.5, T - 3, 1); ctx.globalAlpha = 1; continue; }   // at the signs: one blast, a small fire
      if (o.gone) {   // it crumbles, then rubble
        if (t < 1.7) { G.Rework.ghost(ctx, o.u, C.x, C.y, unit, dpr, within((1.7 - t) / 1.3, 0, 1)); ctx.imageSmoothingEnabled = true; }
        dust(0, 0, 0.8, 0.3, 3.2, 11); scorch(0, 0, 0.55, 2); throwOut(0, 0, 22, ['#a9a6a0', '#85838a', '#6f6a66', '#c0b8a8'], 0.2, 0.5, 0.045, 1.4);
      }
      (KIND[o.kind] || KIND.site)(o); ctx.globalAlpha = 1;
    }
  };
})(globalThis.G = globalThis.G || {});
