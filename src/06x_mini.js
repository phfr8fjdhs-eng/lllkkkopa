// Pixel version: the signs of the far and middle zoom as small three-dimensional miniatures (25.12.2026, Blackout:
// «the symbols look bad when zoomed out, far too unreal; not as real as close up, but smaller and a bit more 3D»).
// Every kind is a handful of solids (boxes, cylinders, roofs, hulls), lit from the top left and seen from the
// south at a slant; ships and planes are turned to their course as solids, not as flat pictures. The owner's colour is on the rim of the
// plate, the roofs, the hulls and the wings. Each picture is painted once per kind, size, colour and direction.
//   Mini.place(ctx, type, stage, p, x, y, w, dpr, o)   a building; o.built, o.grey; false when the frame's time is used up
//   Mini.unit(ctx, kind, p, x, y, a, k, dpr)           a ship or plane, k its size (1: LEN pixels long)
//   Mini.paint(kind, stage, p, a, px)                  the picture alone (tests, the sheet of all signs)
// Display only. ?mini=0: the flat signs as before.
(function () {
  'use strict';
  const G = globalThis.G, UT = G.UT, TAU = Math.PI * 2, M = G.Mini = {};
  M.on = typeof location === 'undefined' || !/[?&]mini=0/.test(location.search);
  const F = 0.62, H = Math.sqrt(1 - F * F), LX = -0.5, LY = 0.3, LZ = 0.81;   // the slant of the view, the light
  const rgb = function (c) { return typeof c === 'string' ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : c; };
  const mix = function (a, b, t) { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const css = function (c, k) { return 'rgb(' + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))); }).join(',') + ')'; };

  // ---------- solids: a list of faces, each a list of points x, y, z (outward side counter-clockwise from outside) ----------
  function Model(a, sy, sz) { this.sy = sy || 1; this.sz = sz || 1; this.s = []; this.c = Math.cos(a || 0); this.n = Math.sin(a || 0); }
  Model.prototype.add = function (faces, col, layer) {
    const c = this.c, n = this.n, sy = this.sy, sz = this.sz, fs = []; let d = 0, k = 0;
    for (const f of faces) { const q = f.map(function (p) { p = [p[0], p[1] * sy, p[2] * sz]; d += (p[0] * n + p[1] * c) * H + p[2] * F; k++; return [p[0] * c - p[1] * n, p[0] * n + p[1] * c, p[2]]; }); if (f.col) q.col = rgb(f.col); fs.push(q); }
    this.s.push({ f: fs, col: rgb(col), d: (layer || 0) * 1000 + d / k }); return this;
  };
  // an outline (x, y) from z0 to z1; tx, ty: how much the top is drawn in (1: none)
  function prism(pts, z0, z1, k, top) {
    let ar = 0, cx = 0, cy = 0; const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; cx += a[0] / n; cy += a[1] / n; }
    if (ar < 0) pts = pts.slice().reverse();
    k = k === undefined ? 1 : k; const up = pts.map(function (p) { return [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, z1]; }), dn = pts.map(function (p) { return [p[0], p[1], z0]; }), f = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([dn[i], dn[j], up[j], up[i]]); }
    if (top) up.col = top; if (k > 0.02) f.push(up); return f;
  }
  const ring = function (x, y, r, n, ry) { const o = []; n = n || 14; for (let i = 0; i < n; i++) o.push([x + Math.cos((i + 0.5) / n * TAU) * r, y + Math.sin((i + 0.5) / n * TAU) * (ry || r)]); return o; };
  Model.prototype.box = function (x, y, w, d, z0, z1, col, top, layer, k) { return this.add(prism([[x - w / 2, y - d / 2], [x + w / 2, y - d / 2], [x + w / 2, y + d / 2], [x - w / 2, y + d / 2]], z0, z1, k, top), col, layer); };
  Model.prototype.tube = function (x, y, r, z0, z1, col, top, layer, k, n) { return this.add(prism(ring(x, y, r, n), z0, z1, k, top), col, layer); };
  Model.prototype.poly = function (pts, z0, z1, col, top, layer, k) { const p = []; for (let i = 0; i < pts.length; i += 2) p.push([pts[i], pts[i + 1]]); return this.add(prism(p, z0, z1, k, top), col, layer); };
  // a house: walls and a gable roof, its ridge along x (or along y)
  Model.prototype.house = function (x, y, w, d, z, h, r, wall, roof, along) {
    this.box(x, y, w, d, z, z + h, wall);
    const a = w / 2 + 0.5, b = d / 2 + 0.5, t = z + h, q = function (u, v, s) { return along ? [x + v, y - u, s] : [x + u, y + v, s]; }, A = along ? b : a, B = along ? a : b;
    return this.add([[q(-A, B, t), q(A, B, t), q(A, 0, t + r), q(-A, 0, t + r)], [q(A, -B, t), q(-A, -B, t), q(-A, 0, t + r), q(A, 0, t + r)], [q(A, B, t), q(A, -B, t), q(A, 0, t + r)], [q(-A, -B, t), q(-A, B, t), q(-A, 0, t + r)]].map(function (f) { return f.reverse(); }), roof, 0.01);
  };
  // a body lying along x: sections [x, half width, z of its middle, half height]
  Model.prototype.body = function (sec, col, n) {
    const f = [], R = sec.map(function (s) { const o = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU; o.push([s[0], Math.cos(t) * s[1], s[2] + Math.sin(t) * s[3]]); } return o; });
    for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; f.push([R[i][k], R[i + 1][k], R[i + 1][j], R[i][j]]); }
    f.push(R[R.length - 1].slice()); f.push(R[0].slice().reverse()); return this.add(f, col);
  };
  Model.prototype.draw = function (c, u) {
    this.s.sort(function (a, b) { return a.d - b.d; }); c.lineJoin = 'round';
    for (const s of this.s) for (const f of s.f) {
      const a = f[0], b = f[1], e = f[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (ny * H + nz * F <= 0.001) continue;
      const k = 0.5 + 0.62 * Math.max(0, nx * LX + ny * LY + nz * LZ), t = css(f.col || s.col, k); c.fillStyle = c.strokeStyle = t; c.lineWidth = 0.35;
      c.beginPath(); for (const p of f) c.lineTo(p[0] * u, (p[1] * F - p[2] * H) * u); c.closePath(); c.fill(); c.stroke();
    }
  };

  // ---------- the buildings: about 32 units wide, on a round plate with the owner's rim ----------
  const WHITE = '#eef1f4', LIGHT = '#cfd6dc', GREY = '#98a2ac', DARK = '#4a545f', GLASS = '#7fb2d6', CONC = '#b9bfc2', GREEN = '#7fa05a', SAND = '#d9c9a4', RED = '#d8412f', WATER = '#4f93b8', WOOD = '#a9835a';
  const plate = function (m, p, ground) { m.tube(0, 0, 15.5, -2.6, 0, p, null, -3, 1, 26); m.tube(0, 0, 13, 0, 0.25, ground, null, -2, 1, 26); };
  const B = {
    city: function (m, p, st) {
      plate(m, p, st > 2 ? '#a7adb0' : GREEN);
      if (st === 0) { m.house(-4, -3, 10, 8, 0, 5, 5, WHITE, p); m.house(4.5, 6, 8, 7, 0, 4.4, 4.4, SAND, p, true); m.tube(7, -5, 2.8, 0, 9, '#4f7f3d', null, 0, 0.08, 8); return; }
      if (st === 1) { m.house(-6.5, 5, 7.5, 6.5, 0, 4.6, 3.8, WHITE, p); m.house(6.5, 6, 7, 6.5, 0, 4.6, 3.8, SAND, p, true); m.box(-4, -5, 8, 8, 0, 13, WHITE, p); m.box(5.5, -4.5, 7, 7, 0, 9.5, LIGHT, p); return; }
      const h = [0, 0, 20, 26, 31][st];
      m.box(0, -5, 8, 8, 0, h, GLASS, WHITE); m.box(0, -5, 4.5, 4.5, h, h + 2.6, p);
      m.box(-8, 0, 6.6, 7, 0, h * 0.6, WHITE, p); m.box(8, 0, 6.6, 7, 0, h * 0.72, LIGHT, p); m.box(0, 7, 8, 6, 0, h * 0.34, st > 3 ? GLASS : SAND, p);
      if (st > 3) { m.box(-6.5, 8, 4.4, 4.4, 0, 8, WHITE, p); m.box(6.5, 8, 4.4, 4.4, 0, 11, GLASS, WHITE); }
    },
    factory: function (m, p) {
      plate(m, p, '#a7adb0');
      for (let i = 0; i < 3; i++) { const y = -4 + i * 5.4; m.add([[[-9, y + 2.7, 0], [7, y + 2.7, 0], [7, y + 2.7, 5], [-9, y + 2.7, 5]], [[7, y + 2.7, 0], [7, y - 2.7, 0], [7, y - 2.7, 9.5], [7, y + 2.7, 5]], [[-9, y + 2.7, 5], [7, y + 2.7, 5], [7, y - 2.7, 9.5], [-9, y - 2.7, 9.5]], [[-9, y - 2.7, 0], [-9, y + 2.7, 0], [-9, y + 2.7, 5], [-9, y - 2.7, 9.5]]].map(function (f, k) { f.reverse(); if (k === 2) f.col = p; return f; }), LIGHT, y > 0 ? 0.004 * i : 0); }
      m.tube(-6, -9.5, 2.1, 0, 21, '#b5644c', DARK, -0.5, 0.8, 10); m.tube(1.5, -10, 2.1, 0, 17, '#b5644c', DARK, -0.5, 0.8, 10);
    },
    port: function (m, p) {
      m.tube(0, 0, 15.5, -2.6, 0, p, null, -3, 1, 26); m.tube(0, 0, 13, 0, 0.25, WATER, null, -2, 1, 26);
      m.box(-4.5, 0, 12, 21, 0.2, 2.2, CONC, null, -1); m.box(-7, 6, 5, 7, 2.2, 5.4, p); m.box(-7, 6, 5, 7, 5.4, 8.6, '#e0a030'); m.box(-7, -7.5, 6, 6, 2.2, 7.5, WHITE, p);
      // the crane: its legs, the mast and the long jib over the water
      m.box(-1.6, -1.5, 1.6, 1.6, 2, 19, RED, null, 0.1); m.box(-1.6, 4.5, 1.6, 1.6, 2, 19, RED, null, 0.1); m.box(3, 1.5, 21, 2.2, 18, 20.4, RED, null, 0.3); m.box(9, 1.5, 0.8, 0.8, 9, 18, DARK, null, 0.2);
      m.poly([4, 7.5, 6, 9.5, 11, 9.5, 13, 7, 11, 5, 6, 5], 0.2, 3, WHITE, p, 0.05);
    },
    silo: function (m, p) {
      plate(m, p, '#8f979c'); m.tube(0, 0, 9.5, 0, 3.2, CONC, '#59626b', -1, 0.92, 18); m.tube(0, 0, 6.6, 3.2, 3.3, DARK, null, -0.9, 1, 16);
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; m.box(Math.cos(a) * 3.6, Math.sin(a) * 3.6, 2.4, 2.4, 3, 8, RED); }
      m.tube(0, 0, 3.5, 3, 20, WHITE, null, 0.1, 1, 14); m.tube(0, 0, 3.6, 13, 15.4, p, null, 0.2, 1, 14); m.tube(0, 0, 3.5, 20, 28, RED, null, 0.3, 0.06, 14);
    },
    sam: function (m, p) {
      plate(m, p, GREEN); m.box(0, 0, 15, 10, 0, 3.4, '#6d7a5c', null, -1); m.tube(0, 0, 4.4, 3.4, 6, DARK, null, -0.5, 1, 12);
      for (const y of [-3.6, 0, 3.6]) { tilt(m, -8, 9.5, y, 6.5, 0.62, 1.5, WHITE, RED); }
      m.box(-9.5, 0, 3, 7, 0, 5.4, p);
    },
    abm: function (m, p) {
      plate(m, p, '#8f979c');
      for (const q of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { m.box(q[0], q[1], 7.4, 7.4, 0, 7, LIGHT, DARK, 0); m.tube(q[0], q[1], 2.3, 7, 14.5, WHITE, null, 0, 1, 12); m.tube(q[0], q[1], 2.3, 14.5, 20, p, null, 0, 0.06, 12); }
    },
    radar: function (m, p) {
      plate(m, p, GREEN); m.box(0, 0, 12, 12, 0, 4.4, LIGHT, p, -1); m.tube(0, 0, 3, 4.4, 11, GREY, null, -0.5, 0.8, 12); m.dish = [0, -1, 17.5, 9.6];
    },
    airfield: function (m, p) {
      plate(m, p, GREEN); m.box(1, 3, 25, 8.4, 0.2, 0.7, '#4c545c', null, -1.5); for (let i = -2; i <= 2; i++) m.box(1 + i * 4.6, 3, 2.6, 1, 0.7, 0.8, WHITE, null, -1.4);
      m.box(-6, -7.5, 8, 5.4, 0, 5, WHITE, p); m.box(4.6, -8.4, 3.4, 3.4, 0, 12, LIGHT); m.box(4.6, -8.4, 5.2, 5.2, 12, 15.2, GLASS, p, 0.1);
      jet(m, 2, 3, 2.6, 0.52, WHITE);
    },
    defense: function (m, p) {
      plate(m, p, GREEN); m.tube(0, 0, 10, 0, 5.4, CONC, null, -1, 0.86, 8); m.tube(0, 0, 6.6, 5.4, 9.4, p, null, -0.5, 0.75, 12);
      m.body([[3, 1.5, 7.6, 1.5], [16, 1.15, 9.2, 1.15]], DARK, 8); m.tube(-3, -3, 0.5, 9, 19, DARK, null, 0.2, 1, 6); m.box(-0.4, -3, 5, 0.6, 14.6, 18.6, p, null, 0.3);
    },
    cloak: function (m, p) { plate(m, p, '#8f979c'); m.tube(0, 0, 5, 0, 14, DARK, null, 0, 0.6, 6); m.tube(0, 0, 4.4, 14, 18, p, null, 0.1, 0.4, 6); }
  };
  // a missile on its slanting rail from (x0, y) to (x1, y), rising
  function tilt(m, x0, x1, y, z, k, r, col, tip) {
    const x2 = x1 + 5, zz = function (x) { return z + (x - x0) * k * 0.9; }, sec = function (x, s) { return [x, r * s, zz(x), r * s]; };
    m.body([sec(x0, 1), sec(x1, 1)], col, 8); shift(m, y); m.s[m.s.length - 1].d = 2000 + y; m.body([sec(x1, 1), sec(x2, 0.08)], tip, 8); shift(m, y); m.s[m.s.length - 1].d = 2000.5 + y;
  }
  function jet(m, x, y, z, k, p) {
    const t = function (a) { return a.map(function (v, i) { return i & 1 ? y + v * k : x + v * k; }); };
    m.poly(t([4, 1, -5, 13, -9, 13, -4, 0, -9, -13, -5, -13, 4, -1]), z, z + 0.8, p, null, 1); m.poly(t([-10, 0, -14, 5, -16, 5, -14, 0, -16, -5, -14, -5]), z, z + 0.8, p, null, 1);
    m.body([[x - 15 * k, 0.5, z + 1, 0.5], [x + 8 * k, 1.4, z + 1, 1.4], [x + 14 * k, 0.2, z + 0.8, 0.2]], WHITE, 8); shift(m, y); m.s[m.s.length - 1].d = 1500 + y;
  }

  // ---------- ships and planes: the bow along x; about as long as LEN ----------
  const hull = function (l, b, st) { return [l, 0, l * 0.62, -b * 0.72, l * 0.2, -b, -l * 0.8, -b, -l, -b * st, -l, b * st, -l * 0.8, b, l * 0.2, b, l * 0.62, b * 0.72]; };
  const inner = function (q, k) { return q.map(function (v) { return v * k; }); };
  const ship = function (m, p, l, b, h, deck, st) { const q = hull(l, b, st || 0.75); m.poly(inner(q, 0.93), 0, 0.9, '#8e2f27', null, -3); m.poly(inner(q, 0.93), 0.9, h, p, null, -2, 1.07); m.poly(inner(q, 0.8), h, h + 0.2, mix(p, deck, 0.2), null, -1); };
  const gun = function (m, x, h, s, n) { m.tube(x, 0, 2.1 * s, h, h + 2 * s, LIGHT, null, 0, 0.85, 10); const d = x < 0 ? -1 : 1; for (const y of n > 1 ? [-0.9 * s, 0.9 * s] : [0]) { m.box(x + d * 3.4 * s, y, 4.6 * s, 0.8 * s, h + 1 * s, h + 1.8 * s, DARK); } };
  const U = {
    boat: function (m, p) { m.poly([9, -4, 9, 4, -9, 4, -10, 3, -10, -3, -9, -4], 0, 3.4, p, null, -2); m.box(2.4, 0, 11, 5.2, 3.4, 3.5, '#6b6256', null, -1); m.box(-6.4, 0, 4.4, 6, 3.4, 8.4, WHITE, p); for (const q of [[5, -1.4], [5, 1.4], [1.2, -1.4], [1.2, 1.4]]) m.tube(q[0], q[1], 0.95, 3.5, 5.6, '#5f7048', null, 0, 0.8, 7); },
    trade0: function (m, p) { ship(m, p, 11, 3.9, 3.6, WOOD); m.box(-7.2, 0, 4, 5.6, 3.6, 9, WHITE, LIGHT); m.box(-0.8, 0, 5, 5, 3.6, 6.8, '#e0a030'); m.box(4.8, 0, 5, 4.6, 3.6, 6.8, '#4f93b8'); },
    trade1: function (m, p) { ship(m, p, 14, 4.4, 4, WOOD); m.box(-10, 0, 4, 6.6, 4, 11.4, WHITE, LIGHT); const c = ['#e0a030', '#4f93b8', '#c9543f']; for (let i = 0; i < 3; i++) m.box(-4.4 + i * 5.2, 0, 4.8, 6.2, 4, i === 1 ? 10 : 7.6, c[i]); },
    trade2: function (m, p) { ship(m, p, 18, 5.4, 4.6, WOOD); m.box(-13, 0, 4.4, 8.4, 4.6, 15, WHITE, LIGHT); const c = ['#e0a030', '#4f93b8', '#c9543f', '#6fa05a']; for (let i = 0; i < 4; i++) { m.box(-7 + i * 5.4, -2.1, 5, 4, 4.6, i % 2 ? 11.6 : 8.6, c[i]); m.box(-7 + i * 5.4, 2.1, 5, 4, 4.6, i % 2 ? 8.6 : 11.6, c[(i + 2) % 4]); } },
    war0: function (m, p) { ship(m, p, 15, 3.7, 3.6, GREY); gun(m, 8, 3.6, 0.95, 1); m.box(0.6, 0, 6, 5, 3.6, 8.6, WHITE, WHITE); m.box(1.4, 0, 2.6, 3, 8.6, 11.2, LIGHT, p); m.tube(-0.6, 0, 0.5, 11, 16, DARK, null, 0.1, 1, 6); m.box(-5.6, 0, 3, 3.2, 3.6, 7.6, GREY, DARK); m.box(-10.6, 0, 5, 4.6, 3.7, 3.9, DARK); },
    war1: function (m, p) { ship(m, p, 19, 5.2, 4.2, GREY); gun(m, 12, 4.2, 1.35, 2); gun(m, 6.6, 6, 1.35, 2); m.box(6.6, 0, 5, 5, 4.2, 6, LIGHT); m.box(-0.4, 0, 7, 6.4, 4.2, 11, WHITE, WHITE); m.box(0.4, 0, 3.6, 4, 11, 16, LIGHT, p); m.tube(-5.6, 0, 1.7, 4.2, 12.6, GREY, DARK, 0, 0.9, 10); gun(m, -11.5, 4.2, 1.35, 2); },
    war2: function (m, p) { m.body([[-14, 0.5, 1.4, 0.5], [-9, 2.4, 1.4, 2], [6, 2.8, 1.4, 2.3], [11, 2.2, 1.4, 1.8], [14, 0.5, 1.2, 0.5]], mix(p, '#26323e', 0.25), 10); m.s[m.s.length - 1].d -= 1000; m.poly([5, 0, 3.6, -1.5, -1.6, -1.2, -2.4, 0, -1.6, 1.2, 3.6, 1.5], 3, 8, p, null, 0); m.tube(1.4, 0, 0.45, 8, 11.4, DARK, null, 0.1, 1, 6); m.box(-12, 0, 2, 7, 1.4, 2, p); },
    war3: function (m, p) { m.poly([20, -3, 20, 3, 14, 4.4, -18, 4.4, -18, -4.4, 14, -4.4], 0, 4.4, p, null, -3); m.poly([21, -3.6, 21, 4, 8, 7.4, -20, 7.4, -20, -5.4, -9, -7.6, 6, -7.6, 12, -4.8], 4.4, 6.2, p, '#8b959e', -2); m.box(-4, 1.4, 28, 0.7, 6.2, 6.3, WHITE, null, -1); m.box(9, -1.4, 18, 0.7, 6.2, 6.3, '#f4d35e', null, -1); m.box(-1, 5.4, 7, 3, 6.2, 12, WHITE, p, 0.1); m.tube(-1, 5.4, 0.5, 12, 17, DARK, null, 0.2, 1, 6); for (const q of [[-14, -3], [-9.5, -4.6], [11, 4]]) jet(m, q[0], q[1], 6.4, 0.2, p); },
    war4: function (m, p) { ship(m, p, 15.5, 4.1, 3.8, GREY); for (const x of [-9.4, -5.2]) for (const y of [-1.7, 1.7]) { m.box(x, y, 3.4, 2.8, 3.8, 7.4, WHITE, RED); } m.box(1.4, 0, 6, 5.6, 3.8, 9.6, WHITE, LIGHT); m.box(1.4, 0, 3.4, 3.4, 9.6, 13.4, LIGHT, p); gun(m, 8.6, 3.8, 1, 1); },
    war5: function (m, p) { ship(m, p, 15, 4, 3.7, GREY); m.box(2, 0, 6.4, 5.4, 3.7, 8.6, WHITE, LIGHT); m.tube(-6, 0, 1.6, 3.7, 6.6, LIGHT); ball(m, -6, 0, 9.6, 3.7, WHITE); ball(m, 2, 0, 10.6, 2.2, p); },
    fighter: function (m, p) { m.poly([5, 0, -5, 8.6, -7.4, 8.6, -6, 0, -7.4, -8.6, -5, -8.6], 1, 2, p, null, -1); m.poly([-7, 0, -9.4, 4, -11, 4, -10, 0, -11, -4, -9.4, -4], 1, 2, p, null, -1); m.body([[-11, 1.3, 1.8, 1.2], [4, 1.7, 2, 1.6], [12, 0.15, 1.6, 0.15]], WHITE, 10); m.body([[-1, 0.4, 3.4, 0.3], [2.4, 1, 3.4, 0.9], [6, 0.2, 2.6, 0.2]], '#35627f', 8); m.s[m.s.length - 1].d += 1000; for (const y of [-1.5, 1.5]) m.box(-9, y, 3.4, 0.6, 2.6, 6, p, null, 0.5, 0.8); },
    bomber: function (m, p) { m.poly([6, 0, -2.4, 17, -5.4, 17, -2.6, 0, -5.4, -17, -2.4, -17], 1.2, 2.4, p, null, -1); m.poly([-12, 0, -14.4, 6, -16.4, 6, -15.4, 0, -16.4, -6, -14.4, -6], 1.8, 2.8, p, null, -1); for (const y of [-10.5, -6, 6, 10.5]) m.body([[-1.6 - Math.abs(y) * 0.32, 1, 0.8, 1], [4 - Math.abs(y) * 0.32, 1.1, 0.8, 1.1]], GREY, 8), shift(m, y); m.body([[-16.5, 0.6, 3, 0.6], [-8, 2, 2.6, 1.9], [10, 2.2, 2.6, 2.1], [15, 0.7, 2, 0.7]], WHITE, 10); m.s[m.s.length - 1].d += 500; m.box(-14.4, 0, 4, 0.7, 3.4, 9, p, null, 1, 0.75); m.body([[8.6, 1.2, 4, 0.8], [12.4, 0.9, 3.4, 0.6]], '#35627f', 8); m.s[m.s.length - 1].d += 1500; },
    stealth: function (m, p) { const k = mix(p, '#2a333d', 0.35); m.poly([9, 0, -7, 17, -10, 15.5, -5.6, 9, -9, 5, -5.6, 0, -9, -5, -5.6, -9, -10, -15.5, -7, -17], 1, 2.2, k, null, -1); m.poly([7.4, 0, 1, 4, -5, 3, -5, -3, 1, -4], 2.2, 4.2, k, p, 0, 0.55); m.box(2.6, 0, 2, 2.4, 3.6, 4.5, '#35627f', null, 1); },
    recon: function (m, p) { m.poly([2.4, 0, 0.4, 17, -1.8, 17, -2.4, 0, -1.8, -17, 0.4, -17], 1.6, 2.6, p, null, -1); m.poly([-10, 0, -12.6, 5, -14, 5, -13, 0, -14, -5, -12.6, -5], 1.6, 2.4, p, null, -1); m.body([[-13, 0.5, 2.2, 0.5], [4, 1.4, 2.2, 1.4], [8, 2.1, 2.7, 2], [11.4, 0.7, 2.3, 0.7]], WHITE, 10); m.s[m.s.length - 1].d += 500; m.box(-12, 0, 3, 0.6, 2.4, 6.4, p, null, 1, 0.7); },
    cargo: function (m, p) { m.poly([4, 0, -4, 16, -7, 16, -4.4, 0, -7, -16, -4, -16], 1.2, 2.3, WHITE, null, -1); m.poly([-3.2, 13, -4, 16, -7, 16, -6.4, 13], 2.3, 2.5, p, null, 0); m.poly([-3.2, -13, -4, -16, -7, -16, -6.4, -13], 2.3, 2.5, p, null, 0); m.poly([-12, 0, -14.4, 6, -16.6, 6, -15.4, 0, -16.6, -6, -14.4, -6], 2, 3, WHITE, null, -1); for (const y of [-6.6, 6.6]) m.body([[-1.4, 1.3, 0.7, 1.3], [4, 1.5, 0.7, 1.5]], p, 8), shift(m, y); m.body([[-16.5, 0.6, 3.4, 0.6], [-9, 2.5, 2.8, 2.4], [10, 2.7, 2.8, 2.6], [15, 0.8, 2, 0.8]], '#f7f8fa', 12); m.s[m.s.length - 1].d += 500; m.box(-14, 0, 4.6, 0.8, 4, 10.4, p, null, 1, 0.7); m.body([[11, 1.7, 3.8, 0.9], [13.4, 1.1, 3, 0.7]], '#35627f', 8); m.s[m.s.length - 1].d += 1500; }
  };
  // missiles and bombs: [half length, half width, the colour of the head]; a band of the owner's colour, four fins
  const rocket = function (l, r, tip, body) { return function (m, p) { m.poly([-l * 0.5, 0, -l * 0.95, r * 3, -l * 1.1, r * 3, -l, 0, -l * 1.1, -r * 3, -l * 0.95, -r * 3], 1.8, 2.8, p, null, -1); m.body([[-l, r * 0.7, 2.4, r * 0.7], [-l * 0.8, r, 2.4, r], [l * 0.45, r, 2.4, r]], body || WHITE, 12); top(m, 500); m.body([[-l * 0.2, r * 1.06, 2.4, r * 1.06], [l * 0.12, r * 1.06, 2.4, r * 1.06]], p, 12); top(m, 501); m.body([[l * 0.45, r, 2.4, r], [l * 0.8, r * 0.6, 2.4, r * 0.6], [l, r * 0.08, 2.4, r * 0.08]], tip, 12); top(m, 502); m.box(-l * 0.9, 0, l * 0.3, 0.8, 2.4, 2.4 + r * 2.6, p, null, 1, 0.7); }; };
  const top = function (m, d) { m.s[m.s.length - 1].d += d; };
  U.rocket = rocket(12, 2, RED); U.atom = rocket(12, 3, '#ffd23f'); U.hydro = rocket(14, 3.6, '#ffd23f', '#5a646e'); U.head = rocket(7, 1.8, RED);
  U.cruise = function (m, p) { m.poly([2, 0, -1.6, 9, -4, 9, -2.6, 0, -4, -9, -1.6, -9], 1.8, 2.7, p, null, -1); m.poly([-10, 0, -12, 4.4, -13.4, 4.4, -12.6, 0, -13.4, -4.4, -12, -4.4], 1.8, 2.6, p, null, -1); m.body([[-13, 1.2, 2.4, 1.2], [-11, 1.7, 2.4, 1.7], [8, 1.7, 2.4, 1.7]], WHITE, 12); top(m, 500); m.body([[8, 1.7, 2.4, 1.7], [11.6, 1.2, 2.4, 1.2], [13, 0.2, 2.4, 0.2]], RED, 12); top(m, 501); m.box(-11.6, 0, 2.8, 0.7, 3, 7, p, null, 1, 0.7); };
  // the last solid (a body along x) moved sideways, before it is turned: done on the turned points
  function shift(m, y) { for (const f of m.s[m.s.length - 1].f) for (const q of f) { q[0] -= y * m.n; q[1] += y * m.c; } m.s[m.s.length - 1].d += y * m.c * H - 900; }
  function ball(m, x, y, z, r, col) { const s = []; for (let i = 0; i <= 6; i++) { const t = -1 + i / 3, q = r * Math.sqrt(Math.max(0.0004, 1 - t * t)); s.push([x + r * t, q / m.sy, z, q / m.sz]); } m.body(s, col, 12); m.s[m.s.length - 1].d += 100; }
  const AIR = { cruise: 1, rocket: 1, atom: 1, hydro: 1, head: 1, fighter: 1, bomber: 1, stealth: 1, recon: 1, cargo: 1 };
  // the length on the screen (CSS pixels) at size 1, and in units
  const LEN = M.LEN = { boat: 17, trade0: 20, trade1: 24, trade2: 29, war0: 27, war1: 33, war2: 25, war3: 37, war4: 28, war5: 28, fighter: 18, bomber: 25, stealth: 23, recon: 22, cargo: 25, cruise: 20, rocket: 19, atom: 21, hydro: 25, head: 11 };
  const UL = { boat: 19, trade0: 22, trade1: 28, trade2: 36, war0: 30, war1: 38, war2: 28, war3: 41, war4: 31, war5: 30, fighter: 23, bomber: 33, stealth: 32, recon: 32, cargo: 32, cruise: 26, rocket: 24, atom: 24, hydro: 28, head: 14 };
  M.BUILD = Object.keys(B); M.UNITS = Object.keys(U); M.DIRS = 24;

  // px: device pixels per unit
  M.paint = function (kind, st, p, a, px, o) {
    const b = !!B[kind], R = Math.ceil((b ? 21 : 26) * px) + 3, UPW = b ? Math.ceil(33 * px) + 3 : R, cv = document.createElement('canvas'), w = 2 * R, h = b ? UPW + Math.ceil(16 * px) + 4 : 2 * R;
    let col = p ? [p.r, p.g, p.b] : [198, 198, 198];
    if (o && o.grey) { const l = col[0] * 0.21 + col[1] * 0.72 + col[2] * 0.07; col = [l, l, l]; }
    // a very dark or very pale colour a little towards the middle, so the faces stay apart
    const lum = (col[0] * 0.3 + col[1] * 0.59 + col[2] * 0.11) / 255; if (lum < 0.3) col = mix(col, [255, 255, 255], (0.3 - lum) * 0.9); else if (lum > 0.85) col = mix(col, [0, 0, 0], (lum - 0.85) * 0.8);
    // (ships broader and higher than real ones, as pieces on a board: from afar they are a few pixels wide)
    const ship = !b && !AIR[kind]; if (!b) col = mix(col, [255, 255, 255], 0.1);
    const m = new Model(b ? -0.62 : a, ship ? 1.35 : 1, ship ? 1.15 : 1), cy = b ? UPW : R; (B[kind] || U[kind] || U.war0)(m, col, st | 0);
    const s = document.createElement('canvas'); s.width = w; s.height = h; const c = s.getContext('2d'); c.translate(R, cy);
    m.draw(c, px);
    if (m.dish) { const q = m.dish, x = q[0], y = (q[1] * F - q[2] * H) * px, r = q[3] * px; c.save(); c.translate(x, y); c.rotate(-0.5); c.fillStyle = '#8c969f'; c.beginPath(); c.ellipse(-r * 0.08, r * 0.1, r, r * 0.74, 0, 0, TAU); c.fill(); const g = c.createLinearGradient(-r, -r * 0.6, r * 0.7, r * 0.7); g.addColorStop(0, '#c3ccd3'); g.addColorStop(1, '#ffffff'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * 0.93, r * 0.66, 0, 0, TAU); c.fill(); c.strokeStyle = css(col, 1); c.lineWidth = Math.max(1, 1.5 * px); c.stroke(); c.strokeStyle = '#4a545f'; c.lineWidth = Math.max(0.8, 0.9 * px); c.beginPath(); c.moveTo(-r * 0.55, 0); c.lineTo(r * 0.1, -r * 0.5); c.lineTo(r * 0.6, 0.1 * r); c.stroke(); c.fillStyle = '#d8412f'; c.beginPath(); c.arc(r * 0.1, -r * 0.5, Math.max(1, 1.5 * px), 0, TAU); c.fill(); c.restore(); }
    if (o && o.built === false) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(205,205,205,.6)'; c.setTransform(1, 0, 0, 1, 0, 0); c.fillRect(0, 0, w, h); }
    // its shape in black: the shadow and the dark edge
    const k = document.createElement('canvas'); k.width = w; k.height = h; const e = k.getContext('2d'); e.drawImage(s, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = '#0d1721'; e.fillRect(0, 0, w, h);
    cv.width = w; cv.height = h; const z = cv.getContext('2d'), air = AIR[kind];
    if (air) { z.globalAlpha = 0.28; z.drawImage(k, 4.5 * px, 7 * px); } else { z.globalAlpha = 0.12; for (let i = 1; i <= 3; i++) z.drawImage(k, i * 0.7 * px, i * 0.6 * px); }
    z.globalAlpha = b ? 0.85 : 0.55; const t = Math.max(0.6, Math.min(1.5, (b ? 0.8 : 0.65) * (o && o.dpr || 1))); for (let i = 0; i < 8; i++) z.drawImage(k, Math.cos(i / 8 * TAU) * t, Math.sin(i / 8 * TAU) * t);
    z.globalAlpha = 1; z.drawImage(s, 0, 0); cv.ox = R; cv.oy = cy; return cv;
  };
  // ---------- on the map ----------
  const PICS = new Map(), MAX = 2600, MS = 5; let spent = 0;
  // once a picture: the time for new pictures, the sharpness of the screen and the size of the ships at this zoom
  M.k = 1; M.dpr = 1;
  M.frame = function (dpr, zz) { spent = 0; M.dpr = dpr; M.k = M.size(zz); };
  // the size of a building's plate (CSS pixels) from that of the flat sign, and how high its top stands over its middle
  M.width = function (side) { return Math.max(17, side * 0.66); };
  const TOP = { city: [11, 15, 23, 28, 33], factory: 21, port: 23, silo: 30, sam: 23, abm: 22, radar: 27, airfield: 20, defense: 20, cloak: 18 };
  M.top = function (type, level, w) { const k = NAME[type], t = TOP[k]; return (t ? t.length ? t[M.stage(level)] : t : 14) * w / 31; };
  const own = function (p) { return (p.r << 16 | p.g << 8 | p.b); };
  const step = function (v) { return Math.round(v * 12) / 12; };   // sizes in steps, so zooming paints few new ones
  function get(kind, st, p, d, px, o, code) {
    const key = kind + st + ',' + d + ',' + px + ',' + code + ',' + (p ? own(p) : 0); let cv = PICS.get(key);
    if (cv) return cv;
    if (spent > MS) return null;
    const t = performance.now(); if (PICS.size > MAX) PICS.clear();
    cv = M.paint(kind, st, p, d / M.DIRS * TAU, px, o); PICS.set(key, cv); spent += performance.now() - t; return cv;
  }
  const NAME = {}; if (UT) { NAME[UT.CITY] = 'city'; NAME[UT.DEFENSE] = 'defense'; NAME[UT.PORT] = 'port'; NAME[UT.SILO] = 'silo'; NAME[UT.SAM] = 'sam'; NAME[UT.FACTORY] = 'factory'; NAME[UT.CLOAK] = 'cloak'; NAME[4.5] = 'abm'; NAME[4.7] = 'radar'; NAME[3.5] = 'airfield'; }
  M.stage = function (level) { return level >= 35 ? 4 : level >= 18 ? 3 : level >= 9 ? 2 : level >= 4 ? 1 : 0; };
  M.place = function (ctx, type, level, p, x, y, w, dpr, o) {
    const kind = NAME[type]; if (!kind) return false;
    const px = Math.max(1 / 12, step(w * dpr / 31)), cv = get(kind, kind === 'city' ? M.stage(level) : 0, p, 0, px, { built: o.built, grey: o.grey, dpr: dpr }, (o.built ? 1 : 0) + (o.grey ? 2 : 0));
    if (!cv) return false;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, Math.round(x * dpr - cv.ox) / dpr, Math.round(y * dpr - cv.oy) / dpr, cv.width / dpr, cv.height / dpr); return true;
  };
  M.unit = function (ctx, kind, p, x, y, a, k, dpr) {
    if (!U[kind]) return false;
    const n = M.DIRS, d = ((Math.round((a || 0) / TAU * n) % n) + n) % n, px = Math.max(1 / 12, step(LEN[kind] * k * dpr / UL[kind])), cv = get(kind, 0, p, d, px, { dpr: dpr }, 1);
    if (!cv) return false;
    const s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, Math.round(x * dpr - cv.ox) / dpr, Math.round(y * dpr - cv.oy) / dpr, cv.width / dpr, cv.height / dpr); ctx.imageSmoothingEnabled = s; return true;
  };
  M.size = function (zz) { return zz <= 1.2 ? 0.82 : zz >= 3 ? 1.2 : 0.82 + 0.38 * (zz - 1.2) / 1.8; };
})();
