// The pictures of the pixel style (plan «Pixel-Stil», doku/stil.md), built with the shapes of
// src/06c_pixel.js. Each builder returns a finished Pix with its anchor (ax, ay): bottom middle
// for buildings, the water line for ships.
(function () {
  'use strict';
  const G = globalThis.G, X = G.Pixel, C = X.C, hash = X.hash;
  const PC1 = X.PC1, PC2 = X.PC2, PC3 = X.PC3, PC4 = X.PC4;

  // ---------------------------------------------------------------- materials (palette only)
  // Muted like the reference (round 1 feedback): little pure white, no bright blue.
  const K = {
    // outline
    ink: C('#16273b'), inkW: C('#2e2118'),
    // red tiles
    tile0: C('#a04143'), tile1: C('#964340'), tile2: C('#7d363c'), tile3: C('#663d3e'), tile4: C('#562f32'), tile5: C('#4c1d23'),
    // dark brick: lit, mid, shaded, dark joints
    brk0: C('#8a4544'), brk1: C('#7c423d'), brk2: C('#663d3e'), brk3: C('#562f32'), brk4: C('#49292d'),
    // plaster: beige, light and shaded
    bg0: C('#c4a76a'), bg1: C('#aa9976'), bg2: C('#8f7b73'), bg3: C('#7d6e64'), bg4: C('#6f5036'),
    // «white»: light grey, as on the ships' superstructures
    wh0: C('#b1bdd0'), wh1: C('#a4acb1'), wh2: C('#898d95'), wh3: C('#7f8a95'), wh4: C('#6c707e'), wh5: C('#5b5f6c'),
    // steel
    st0: C('#a4acb1'), st1: C('#898d95'), st2: C('#747c89'), st3: C('#5b626e'), st4: C('#3d4552'), st5: C('#2c303d'),
    // glass: dark blue grey
    gl0: C('#7692ac'), gl1: C('#607e93'), gl2: C('#516980'), gl3: C('#45576a'), gl4: C('#33465b'),
    // green
    gr0: C('#85885d'), gr1: C('#5a8662'), gr2: C('#456957'), gr3: C('#2b5d46'), gr4: C('#305234'),
    // wood
    wd0: C('#a27544'), wd1: C('#774f31'), wd2: C('#2e2118'),
    // earth under the grass
    dt0: C('#826e5e'), dt1: C('#6f5036'), dt2: C('#59342f'),
    // paving, asphalt
    pv0: C('#a4acb1'), pv1: C('#898d95'), pv2: C('#797c86'), pv3: C('#636a79'), as0: C('#4f515e'), as1: C('#3d4552'),
    // lights (dim)
    lamp: C('#a49e50'), lamp2: C('#9d9e5e'), cnt: [C('#3c7cc3'), C('#448549'), C('#9d303c'), C('#cc8738'), C('#c6b63f')],
    // flag pole
    pole: C('#a4acb1'), knob: C('#cbd0d3')
  };
  G.PIX_K = K;

  // ---------------------------------------------------------------- textures
  // Wear: here and there a pixel one step darker or lighter, like the decks of the ships.
  function wear(f, amt, seed) {
    const g = typeof f === 'function' ? f : () => f;
    return (s, t, px, py) => {
      const c = g(s, t, px, py);
      if (!c || (c >>> 24) !== 255) return c;
      const r = hash(px, py, seed || 9);
      return r < amt ? X.darker(c) : r > 1 - amt * 0.5 ? X.lighter(c) : c;
    };
  }
  // Window rows on a wall: columns every `step` world units from `s0`, w wide; rows from t0 every
  // `rs` high, `wh` tall; `glass` [lit pixel, glass]; frame shading by the caller.
  function windows(base, o) {
    return (s, t, px, py) => {
      const ss = s - o.s0, tt = t - o.t0;
      if (ss >= 0 && tt >= 0 && (o.n === undefined || ss < o.n * o.step)) {
        const fs = ss % o.step, ft = tt % (o.rs || 99);
        if (fs < o.w && ft < o.wh && (o.rows === undefined || tt < o.rows * o.rs)) {
          if (o.lit && hash(Math.floor(ss / o.step), Math.floor(tt / (o.rs || 99)), o.seed || 1) < o.lit) return K.lamp;
          return ft >= o.wh - 1 && fs < 0.5 ? o.glass[0] : o.glass[1];
        }
        // a streak of dirt under some windows
        if (fs < o.w && ft >= o.wh && ft < o.wh + 1 && (o.rows === undefined || tt < o.rows * o.rs) && hash(Math.floor(ss / o.step), Math.floor(tt / (o.rs || 99)), (o.seed || 1) + 5) < 0.35) {
          const c = typeof base === 'function' ? base(s, t, px, py) : base;
          return X.darker(c);
        }
      }
      return typeof base === 'function' ? base(s, t, px, py) : base;
    };
  }
  // Bricks: courses of 2 pixel rows, upright joints staggered every 4 pixels, both in the darker
  // joint colour; a few bricks one step off.
  function bricks(c0, c1) {
    return (s, t, px, py) => {
      const row = Math.floor(t / 2);
      if ((px + (row % 2) * 2) % 4 === 0) return c1;
      const r = hash(px >> 2, row, 21);
      return r < 0.12 ? X.darker(c0) : r > 0.93 ? X.lighter(c0) : c0;
    };
  }
  // Tiles on a roof slope (v is 0 at the eaves, 1 at the ridge): courses of 2 pixel rows, the
  // lower row of each one darker, the course at the eaves darkest.
  function tiles(rows, c0, c1, c2) {
    return (s, v, px, py) => {
      const r = Math.floor(v * rows), f = v * rows - r;
      if (r === 0 && f < 0.5) return c2;
      return f < 0.5 ? c1 : c0;
    };
  }

  // ---------------------------------------------------------------- base plates
  function grass(s, t, px, py) {
    const h = hash(px, py, 7);
    if (hash(px >> 1, py, 17) < 0.008) return K.dt0;            // bare earth, rare (before 2.5 %: read as noise)
    return h < 0.12 ? K.gr2 : h > 0.97 ? K.gr0 : K.gr1;
  }
  function plate(iso, n, m, edgeOnly) {
    const mat = m === 'grass' ? { t: grass, l: wear(K.dt0, 0.08), r: wear(K.dt1, 0.08), lo: K.dt2, hi: K.gr0, k: 2 }
      : m === 'pave' ? { t: wear((s, t, px, py) => ((Math.floor(s) % 3 === 0 && (px & 1)) || (Math.floor(t) % 3 === 0 && !(px & 1) && (py & 1)) ? K.pv2 : K.pv1), 0.04, 3), l: wear(K.pv2, 0.05), r: wear(K.pv3, 0.05), lo: K.st4, hi: K.pv0, k: 1 }
        : { t: wear((s, t, px, py) => (hash(px >> 1, py, 5) < 0.04 ? K.st3 : (Math.floor(s) % 4 === 0 && (px + py) % 2 ? K.st3 : K.st2)), 0.05, 5), l: wear(K.st3, 0.05), r: wear(K.st4, 0.05), lo: K.st5, hi: K.st1, k: 1 };
    iso.box(0, 0, 0, n, n, 2, mat);
    return iso.p.cur;
  }

  // ---------------------------------------------------------------- pieces
  // A house: walls a × b × h, pitched roof along `along`, chimney.
  function house(iso, x, y, z, a, b, h, o) {
    o = o || {};
    const wl = o.wall || [K.bg1, K.bg2, K.bg3];             // lit, shaded, bottom
    const eave = (base, sh) => (s, t, px, py) => (t >= h - 1 ? sh : (typeof base === 'function' ? base(s, t, px, py) : base));
    const winL = windows(wl[0], { s0: 0.6, step: a > 4 ? (a - 1.2) / 2 : 9, w: 1, t0: h - 4, wh: 2, glass: [K.gl1, K.gl3], n: a > 4 ? 3 : 1 });
    const winR = windows(wl[1], { s0: b / 2 - 0.5, step: 9, w: 1, t0: h - 4, wh: 2, glass: [K.gl3, K.gl4], n: 1 });
    const door = o.door === false ? winL : (s, t, px, py) => {
      const d0 = a / 2 - 0.5;
      if (s >= d0 && s < d0 + 1 && t < 4) return t >= 3 ? K.wd1 : (s - d0 < 0.5 ? K.wd0 : K.wd1);
      return winL(s, t, px, py);
    };
    iso.box(x, y, z, a, b, h, { l: wear(eave(door, wl[1]), 0.05, 31), r: wear(eave(winR, wl[2]), 0.05, 32), t: null, lo: wl[2], lo2: K.bg4, k: 2 });
    const ov = 0.5, rh = o.rh || Math.min(a, b) * 0.75;
    const top = z + h;
    const along = o.along || (a >= b ? 'x' : 'y');
    iso.gable(x - ov, y - ov, top, a + 2 * ov, b + 2 * ov, rh, along, {
      f: wear(tiles(Math.max(2, Math.round((rh + (along === 'x' ? b : a) / 2) / 2)), K.tile1, K.tile2, K.tile3), 0.08, 33),
      // from above both slopes show (29.11.2026): the far one tiled too, a shade lighter (towards the light)
      g: wear(tiles(Math.max(2, Math.round((rh + (along === 'x' ? b : a) / 2) / 2)), K.tile0, K.tile1, K.tile2), 0.08, 34),
      e: along === 'x' ? wl[1] : wl[0], es: along === 'x' ? wl[2] : wl[1], ridge: K.tile0, verge: K.tile3, ov, k: 2
    });
    if (o.chimney !== false) {                               // astride the ridge
      const cx = along === 'x' ? x + a * 0.68 : x + a / 2 - 0.5, cy = along === 'x' ? y + b / 2 - 0.5 : y + b * 0.3;
      iso.box(cx, cy, top + rh - 1.5, 1, 1, 4, { l: bricks(K.brk1, K.brk2), r: bricks(K.brk2, K.brk3), t: (s, t) => (s > 0.3 && s < 0.7 && t > 0.3 && t < 0.7 ? K.wd2 : K.brk2), hi: K.brk0, k: 2 });
    }
    if (o.flag) flag(iso, x + a * 0.25, y + b / 2, top + rh);
  }
  // A flag in player colour (X.FLAG): light grey pole, the 4 × 3 cloth hanging from its top.
  function flag(iso, x, y, z) {
    const [px, py] = iso.at(x, y, z);
    iso.stamp(px + 2.5, py, X.FLAG, { k: K.knob, p: K.pole, a: PC1, b: PC2, c: PC3 }, 1, false);
  }
  // A tree seen from above (29.11.2026; before from the side, a crown on a trunk): a round crown,
  // lit at the upper left, a few lighter leaves; its shadow falls on the plate (finish).
  function tree(iso, x, y, z, r) {
    const R = r || 3.4;
    iso.ball(x, y, z + 3, R, [K.gr0, K.gr1, K.gr2, K.gr3], null, 2);
    const [px, py] = iso.at(x, y, z + 3);
    if (R > 3) for (const [dx, dy] of [[-1, -2], [1, -1], [-2, 0], [0, 1]]) iso.p.put(px + dx, py + dy, hash(px + dx, py + dy, 171) < 0.5 ? K.gr0 : K.gr1);
  }

  // ---------------------------------------------------------------- city, pictures A to E
  // Stage of a building level: A 1, B 2–4, C 5–9, D 10–29, E 30 and more.
  function stage(level) { return level >= 30 ? 4 : level >= 10 ? 3 : level >= 5 ? 2 : level >= 2 ? 1 : 0; }
  // round 10, block 2: the modern town in six pictures by its level: a new one every two levels up to
  // level 10 (1–2, 3–4, 5–6, 7–8, 9–29), the largest from level 30; the game's levels stay as they are
  // the levels at which a modern town's picture changes (plan «Stadt alle 10 Level», 14.12.2026: from
  // level 20 on a new picture every 10 levels, up to G.MAX_LEVEL 100; 14 stages, 0 to 13)
  const CLEV = [1, 3, 5, 7, 9, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  function cstage(level) { let k = 0; while (k + 1 < CLEV.length && level >= CLEV[k + 1]) k++; return k; }
  const modernCity = () => !(G.PIX_STYLE && G.PIX_STYLE.era === 'mittelalter');
  // the picture stage of a building of this kind ('city' modern: cstage, else A to E)
  function stageOf(kind, level) { return kind === 'city' && modernCity() ? cstage(level) : stage(level); }
  const SIZE = [8, 11, 14, 18, 24];                         // plate edge in world units, per picture
  const MSIZE = [8, 10, 12, 15, 19];                        // military buildings: smaller plates, fuller
  function canvas(n, extra) {
    const PV = G.PIX_VIEW;
    if (PV.grid) {   // round 4: the square of the ground straight on the grid, s pixels per step; the tile in its middle
      const S = PV.s, pad = 14, w = Math.ceil(S * n) + 2 * pad, h = Math.ceil(S * n) + extra + 2 * pad;
      const p = new X.Pix(w, h), iso = new X.Iso(p, pad, extra + pad);
      p.ax = w / 2; p.ay = extra + pad + S * n + 2;
      p.cx = pad + S * n / 2; p.cy = extra + pad + S * n / 2;
      return iso;
    }
    const gy = PV.gy, w = 4 * n + 8, h = gy * 2 * n + extra + 8;   // the plate: 4n across, gy · 2n down
    const p = new X.Pix(w, h), iso = new X.Iso(p, w / 2, extra + 4);
    p.ax = w / 2; p.ay = extra + 4 + gy * 2 * n + 2;
    p.cx = w / 2; p.cy = extra + 4 + gy * n;   // the middle of the plate's diamond: the building's tile (also without the plate)
    return iso;
  }
  // A flat roofed block: white walls with rows of windows, a rim around the roof.
  function block(iso, x, y, z, a, b, h, o) {
    o = o || {};
    const fl = o.floor || 4;
    // round 3: the walls in one of three tones (white, warm stone, grey concrete), by the place, so a town is not all white
    const TONE = [[K.wh1, K.wh3, K.wh2, K.wh4, K.wh1, K.wh3], [K.bg1, K.bg2, K.bg2, K.bg3, K.bg1, K.bg2], [K.st1, K.st2, K.st2, K.st3, K.st1, K.st2]];
    const tn = o.tone !== undefined ? o.tone : (G.PIX_STYLE && G.PIX_STYLE.era !== 'mittelalter' && o.toned ? Math.floor(hash(Math.round(x * 3), Math.round(y * 5), 191) * 3) : 0), TC = TONE[tn];
    const wL = windows(TC[0], { s0: 0.5, step: 1.5, w: 1, t0: 2, rs: fl, wh: 2, glass: [K.gl1, K.gl3], rows: Math.floor((h - 3) / fl) + 1, lit: o.lit, seed: 3 + LIT });
    const wR = windows(TC[1], { s0: 0.5, step: 1.5, w: 1, t0: 2, rs: fl, wh: 2, glass: [K.gl3, K.gl4], rows: Math.floor((h - 3) / fl) + 1, lit: o.lit, seed: 4 + LIT });
    const band = (base, c) => (s, t, px, py) => (t >= h - 1 ? c : base(s, t, px, py));
    iso.box(x, y, z, a, b, h, {
      l: wear(band(wL, TC[2]), 0.05, 41), r: wear(band(wR, TC[3]), 0.05, 42), lo: K.wh4, lo2: K.wh5, hi: K.wh0, k: 1,
      t: o.roof ? wear((s, t) => (s < 0.5 || t < 0.5 || s > a - 0.5 || t > b - 0.5 ? o.roof[0] : o.roof[1]), 0.1, 43) : wear((s, t) => (s < 0.5 || t < 0.5 || s > a - 0.5 || t > b - 0.5 ? TC[4] : TC[5]), 0.1, 43)
    });
    // a roof garden (round 13, point 6: one calm lawn inside the rim, a lighter row along its lit
    // edges, as in round 3; before: a speckle in three greens)
    if (o.green) { iso.p.obj(1, false); const ga = a - 0.7, gb = b - 0.7; iso.face([x + 0.35, y + 0.35, z + h], [ga, 0, 0], [0, gb, 0], false, (u, v) => (u * ga < 0.35 || v * gb < 0.35 ? K.gr0 : K.gr1)); }   // (round 13, point 6: the garden as large as the roof leaves room for, a rim of one pixel)
    if (o.hut) iso.box(x + 0.8, y + 0.8, z + h, 1.5, 1.5, 3, { l: K.wh2, r: K.wh4, t: K.wh1, hi: K.wh0, k: 1 });
    if (o.ac) iso.box(x + a - 1.6, y + b - 1.8, z + h, 1, 1, 1, { l: K.st1, r: K.st3, t: K.st0, k: 1 });
    if (o.stripe) {                                          // player colour along the roof's edge
      iso.p.obj(1, false);
      for (let i = 0; i < a * 2; i++) { const [px, py] = iso.at(x + i / 2 + 0.25, y + b, z + h); iso.p.put(px, py, PC2); }
    }
  }
  // A glass tower: curtain wall, a floor line every 3 pixels, a reflection across the lit side.
  function tower(iso, x, y, z, a, b, h, o) {
    o = o || {};
    const lit = o.lit || 0;
    // round 13, point 5 (o.dark, the town's towers): dark glass, two steps under the blocks round it,
    // a light cap (roofTop): the towers are counted at a glance by their dark columns and light tops
    if (o.dark) {
      // (review of point 5: «the dark fronts and the equally dark joints melt into one column»): the glass
      // a middle blue, clearly lighter than the outlines and joints, its floor lines a step darker, a
      // light edge down its lit corner, so every tower is a front of its own
      const DL = (s, t, px, py) => (s < 0.34 ? K.gl0 : Math.floor(t) % 3 === 2 ? K.gl4 : (px * 0.5 + py) % 16 < 1.5 ? K.gl0 : (px & 1) ? K.gl2 : K.gl1);
      const DR = (s, t, px) => (Math.floor(t) % 3 === 2 ? K.st5 : (px & 1) ? K.gl4 : K.gl3);
      iso.box(x, y, z, a, b, h, { l: DL, r: DR, t: K.wh1, hi: K.wh0, lo: K.st4, lo2: K.st5, k: 1 });
      return;
    }
    const L = (s, t, px, py) => {
      const fl = Math.floor(t) % 3;
      if (fl === 2) return K.st3;
      if (lit && hash(Math.floor(s * 2), Math.floor(t / 3), 11 + LIT) < lit * 0.6) return K.lamp2;
      const r = (px * 0.5 + py) % 16;
      if (r >= 0 && r < 1.5) return K.gl0;
      return (px & 1) ? K.gl2 : K.gl1;
    };
    const Rt = (s, t, px, py) => {
      const fl = Math.floor(t) % 3;
      if (fl === 2) return K.st5;
      if (lit && hash(Math.floor(s * 2), Math.floor(t / 3), 13 + LIT) < lit * 0.6) return K.lamp2;
      return (px & 1) ? K.gl4 : C('#2a3a4b');
    };
    iso.box(x, y, z, a, b, h, { l: wear(L, 0.03, 51), r: Rt, t: wear((s, t) => (s < 0.5 || t < 0.5 ? K.st1 : K.st3), 0.1, 52), hi: K.st0, lo: K.st3, lo2: K.st4, k: 1 });
    if (o.top) iso.box(x + 0.7, y + 0.7, z + h, a - 1.4, b - 1.4, 2, { l: K.st1, r: K.st3, t: K.st2, hi: K.st0, k: 1 });
    if (o.antenna) {
      const [px, py] = iso.at(x + a / 2, y + b / 2, z + h + (o.top ? 2 : 0));
      iso.stamp(px, py, ['r', 'p', 'p', 'p', 'p', 'p', 'p', 'q'], { r: K.tile1, p: K.st4, q: K.st3 }, 1, false);
    }
    if (o.flag) flag(iso, x + a / 2, y + b / 2, z + h + (o.top ? 2 : 0));
  }
  const LAMP = ['ab', 'p.', 'p.', 'q.'];            // seen from above: a short post (29.11.2026)
  function lamp(iso, x, y, z) { const [px, py] = iso.at(x, y, z); iso.stamp(px + 1, py, LAMP, { a: K.lamp, b: K.lamp2, p: K.st4, q: K.st3 }, 1); }
  // A road along x across the plate: asphalt, white dashes.
  function road(iso, y, z, n, w) {
    iso.p.obj(1, false);
    iso.face([0, y, z], [n, 0, 0], [0, w, 0], false, (u, v, px, py) => {
      const s = u * n, t = v * w;
      if (t < 0.5 || t > w - 0.5) return K.pv2;
      if (Math.abs(t - w / 2) < 0.25 && Math.floor(s) % 2 === 0) return K.wh2;
      return hash(px, py, 61) < 0.08 ? K.as1 : K.as0;
    });
    return iso.p.cur;
  }

  // ---------------------------------------------------------------- town (plan «Songs of Conquest», round 2)
  // One style for every town, 1.12.2026: tiled roofs, light plaster and stone walls, wood; the
  // player's colour only on the roof of the town hall and the flags. A town grows denser and
  // larger: A a hamlet (3–4 houses), B a village round a square with a well, C a small town with a
  // church, D a town with lanes, rows of houses and a market, E a large town in a ring wall with
  // corner towers, dense blocks, a few tall stone houses and a minster. The houses stand along
  // lanes; the lanes are the ground of the landscape (src/06h_pixmap.js) showing between them.
  // (Before: red cottages beside glass towers and white blocks, as if from two games.)
  // roof tiles: lit, mid, shaded, eaves (red clay, dark old clay, slate)
  const ROOF = { red: [K.tile0, K.tile1, K.tile2, K.tile3], dark: [K.bg0, K.wd0, K.wd1, K.dt1], slate: [K.wh2, K.wh3, K.wh4, K.wh5] };
  const WALL = { white: [K.wh0, K.wh2, K.wh4], plaster: [K.bg1, K.bg2, K.bg3], light: [K.bg0, K.bg1, K.bg3], stone: [K.wh1, K.wh3, K.wh4] };
  // a pitched roof in the player's colour (town hall): PC1 lit, PC2, PC3 shaded
  function tilesPC(rows) { return (s, v) => { const r = Math.floor(v * rows), f = v * rows - r; if (r === 0 && f < 0.5) return PC3; return f < 0.5 ? PC2 : PC1; }; }
  // a house of the town: walls a × b × h (h in height units, 0.5 pixel each), roof along `along`
  function th(iso, x, y, z, a, b, h, o) {
    o = o || {};
    const wl = WALL[o.wall || 'plaster'];
    const rows = Math.max(1, Math.floor((h - 2) / 5));
    const winL = windows(wl[0], { s0: 0.6, step: 1.5, w: 1, t0: 1.5, rs: 5, wh: 2, glass: [K.gl2, K.gl4], rows: rows });
    const winR = windows(wl[1], { s0: 0.6, step: 1.5, w: 1, t0: 1.5, rs: 5, wh: 2, glass: [K.gl3, K.gl4], rows: rows });
    const door = (s, t, px, py) => { const d0 = a / 2 - 0.5; if (o.door !== false && s >= d0 && s < d0 + 1 && t < 3) return K.wd1; return winL(s, t, px, py); };
    iso.box(x, y, z, a, b, h, { l: wear(door, 0.04, 31), r: wear(winR, 0.04, 32), t: null, lo: wl[2], lo2: K.bg4, k: 2 });
    const rf = ROOF[o.roof || 'red'];
    const along = o.along || (a >= b ? 'x' : 'y'), rh = o.rh || Math.min(a, b) * 0.6, n = Math.max(2, Math.round((rh + (along === 'x' ? b : a) / 2) / 2));
    iso.gable(x - 0.4, y - 0.4, z + h, a + 0.8, b + 0.8, rh, along, {
      // o.clear (round 4, seen from above): one clear tone per slope, the courses as a line every 2 pixels
      // (second review: one solid tone per slope, a course line every 3 pixels, so light and shade read)
      f: o.pc ? tilesPC(n) : o.clear ? (s2, v2, px, py) => ((along === 'y' ? py : px) % 3 === 0 ? X.darker(rf[3]) : rf[3]) : wear(tiles(n, rf[1], rf[2], rf[3]), 0.07, 33 + (o.seed || 0)),
      g: o.pc ? tilesPC(n) : o.clear ? (s2, v2, px, py) => ((along === 'y' ? py : px) % 3 === 0 ? rf[1] : rf[0]) : wear(tiles(n, rf[0], rf[1], rf[2]), 0.07, 34 + (o.seed || 0)),
      e: along === 'x' ? wl[1] : wl[0], es: along === 'x' ? wl[2] : wl[1], ridge: o.pc ? PC1 : rf[0], verge: o.pc ? PC3 : rf[3], ov: 0.25, k: 2
    });
    if (o.chimney) { const cx = along === 'x' ? x + a * 0.7 : x + a / 2 - 0.5, cy = along === 'x' ? y + b / 2 - 0.5 : y + b * 0.3; iso.box(cx, cy, z + h + rh - 1.5, 1, 1, 3, { l: bricks(K.brk1, K.brk2), r: bricks(K.brk2, K.brk3), t: K.brk3, hi: K.brk0, k: 2 }); }
    if (o.flag) flag(iso, x + a * 0.5, y + b * 0.5, z + h + rh);
  }
  // a row of houses joined wall to wall, each a little different (height, roof tone)
  function row(iso, x, y, z, a, b, along, o) {
    const n = Math.max(1, Math.round((along === 'x' ? a : b) / (o && o.w || 3))), w = (along === 'x' ? a : b) / n;
    for (let i = 0; i < n; i++) {
      const hh = (o && o.h || 6) + Math.floor(hash(i, Math.round(x * 7 + y * 13), 141) * 3) * 2, rr = hash(i, Math.round(x * 5 + y * 3), 146), roof = rr < 0.55 ? 'red' : rr < 0.85 ? 'dark' : 'slate';
      if (along === 'x') th(iso, x + i * w, y, z, w, b, hh, { along: 'y', rh: b * 0.55, roof: roof, wall: hash(i, Math.round(x + y), 142) < 0.3 ? 'light' : o && o.wall, seed: i, chimney: hash(i, Math.round(y), 143) < 0.4 });
      else th(iso, x, y + i * w, z, a, w, hh, { along: 'x', rh: a * 0.55, roof: roof, wall: hash(i, Math.round(x + y), 144) < 0.3 ? 'light' : o && o.wall, seed: i, chimney: hash(i, Math.round(x), 145) < 0.4 });
    }
  }
  // a pyramid roof (spire, tower top) over a × a, apex h above z
  function spire(iso, x, y, z, a, h, c) {
    iso.p.obj(2);
    const P = [x + a / 2, y + a / 2, z + h];
    const tri = (O, U, col) => iso.face(O, U, [P[0] - O[0], P[1] - O[1], P[2] - O[2]], true, col);
    tri([x, y, z], [a, 0, 0], c[0]);            // back (away from the viewer)
    tri([x, y + a, z], [0, -a, 0], c[0]);
    tri([x + a, y, z], [0, a, 0], c[2]);        // front right, shaded
    tri([x, y + a, z], [a, 0, 0], c[1]);        // front left, lit
  }
  // a tower of stone with a spire (church, wall corner); h high
  function steeple(iso, x, y, z, a, h, o) {
    o = o || {};
    const wl = WALL.stone;
    const slit = (c) => (s, t) => (t > h - 5 && t < h - 2 && Math.abs(s - a / 2) < 0.5 ? K.gl4 : c);
    iso.box(x, y, z, a, a, h, { l: wear(slit(wl[0]), 0.05, 151), r: wear(slit(wl[1]), 0.05, 152), t: wl[0], lo: wl[2], hi: K.wh0, k: 1 });
    spire(iso, x - 0.2, y - 0.2, z + h, a + 0.4, o.rh || a * 2.2, [K.tile1, K.tile2, K.tile3]);
    if (o.flag) flag(iso, x + a / 2, y + a / 2, z + h + (o.rh || a * 2.2));
  }
  // a church: nave with a tiled roof, the tower at its west end
  function church(iso, x, y, z, a, b, o) {
    th(iso, x + 1.6, y, z, a - 1.6, b, 9, { along: 'x', rh: b * 0.7, wall: 'stone', door: false });
    steeple(iso, x, y + b / 2 - 0.9, z, 1.8, 18, o);
  }
  // a well or a fountain: a stone ring with water, a little roof on two posts
  function well(iso, x, y, z) {
    iso.cyl(x, y, z, 0.8, 2, { ramp: [K.wh1, K.wh2, K.wh3, K.wh4], top: K.gl1, rim: K.wh0, lo: K.wh4, k: 1 });
  }
  // a market stall: a coloured awning on posts (seen from above: the awning)
  function stall(iso, x, y, z, c) {
    iso.box(x, y, z + 2, 1.6, 1.2, 0.5, { l: c[1], r: c[1], t: (s) => (Math.floor(s * 2) % 2 ? c[0] : K.wh1), hi: c[0], k: 2 });
  }
  // a stretch of the ring wall: stone, a walk on top
  function wall(iso, x, y, z, a, b) { iso.box(x, y, z, a, b, 5, { l: wear(WALL.stone[0], 0.06, 161), r: wear(WALL.stone[1], 0.06, 162), t: (s, t, px) => (px % 3 === 0 ? K.wh3 : K.wh1), lo: K.wh4, hi: K.wh0, k: 1 }); }
  function cornerTower(iso, x, y, z) {
    iso.cyl(x, y, z, 1.1, 9, { ramp: [K.wh1, K.wh2, K.wh3, K.wh4], top: K.wh2, rim: K.wh0, lo: K.wh4, k: 1 });
    spire(iso, x - 1.1, y - 1.1, z + 9, 2.2, 4, [K.tile1, K.tile2, K.tile3]);
  }
  // draw back to front: what stands further up the screen first
  function town(iso, list) {
    list.sort((p, q) => (p.k - q.k));
    for (const it of list) it.f();
  }
  const T = (x, y, f) => ({ k: x + y, f });

  // a cottage of the country round a town (round 2; placed by G.PixMap.townHouses, drawn by the page):
  // the same house as in the towns, small; v 0..3 picks roof and turn
  function cottageMedieval(v) {
    const iso = canvas(3, 20), g = new Set([plate(iso, 3, 'grass')]);
    th(iso, 0.3, 0.5, 2, v & 1 ? 1.8 : 2.4, v & 1 ? 2.4 : 1.8, 4, { roof: ['red', 'dark', 'red', 'red'][v & 3], along: v & 1 ? 'y' : 'x', rh: 1.7, chimney: v === 2, wall: v === 1 ? 'light' : 'plaster', door: true });
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }
  // alt: the other set of lit windows (picture E switches between the two, src/06f_pixdraw.js)
  let LIT = 0;
  function cityMedieval(st, alt) {
    LIT = alt ? 7 : 0;
    const n = SIZE[st], iso = canvas(n, 64), g = new Set([plate(iso, n, st >= 3 ? 'pave' : 'grass')]);
    const z = 2, L = [];
    const H = (x, y, a, b, h, o) => L.push(T(x + a, y + b, () => th(iso, x, y, z, a, b, h, o)));
    const R = (x, y, a, b, along, o) => L.push(T(x + a, y + b, () => row(iso, x, y, z, a, b, along, o)));
    const Tr = (x, y) => L.push(T(x, y, () => tree(iso, x, y, z)));
    if (st === 0) {                       // a hamlet: three houses and a barn round a yard
      H(1.2, 1.2, 3.4, 2.6, 6, { flag: true, chimney: true });
      H(5.0, 1.8, 2.4, 3.2, 5, { along: 'y', wall: 'light', roof: 'dark' });
      H(1.6, 4.8, 2.8, 2.2, 5, { wall: 'light', door: false });
      Tr(6.2, 6.2);
    } else if (st === 1) {                // a village round a square with a well
      H(1, 1, 3.4, 2.6, 6, { chimney: true });
      H(4.8, 0.8, 3.4, 2.8, 7, { pc: true, flag: true });
      H(8.6, 1.4, 2.2, 3.2, 5, { along: 'y', wall: 'light' });
      H(0.8, 4.4, 2.4, 3.2, 6, { along: 'y', wall: 'light', roof: 'dark' });
      L.push(T(5.4, 5.4, () => well(iso, 5.4, 5.4, z)));
      H(8.2, 5.2, 2.4, 3, 6, { along: 'y', chimney: true });
      H(1.6, 8.2, 3.4, 2.2, 5, { roof: 'dark' });
      H(5.6, 8.4, 3, 2.2, 6, { wall: 'light' });
      Tr(9.6, 9.4);
    } else if (st === 2) {                // a small town: two rows along a lane, a church, a square
      R(1, 1.2, 6.6, 3, 'x', { w: 3.2 });
      H(8.4, 1, 3.6, 3.2, 7, { pc: true, flag: true, chimney: true });
      R(11.6, 4.6, 2.4, 3.2, 'y', { w: 3.2 });
      R(1, 8.4, 3.4, 4.4, 'y', { w: 2.2 });
      L.push(T(7, 6.8, () => well(iso, 7, 6.8, z)));
      L.push(T(6, 9.4, () => church(iso, 5.2, 8.6, z, 6.4, 2.8, {})));
      Tr(12.6, 11.8);
    } else if (st === 3) {                // a town: blocks along two lanes, a market, the church
      R(1, 1, 7, 3, 'x', { w: 2.4 });
      R(9.6, 1, 7.2, 3, 'x', { w: 2.4, h: 8 });
      R(1, 5.8, 3, 5, 'y', { w: 2.5 });
      H(13.4, 5.2, 3.6, 3.4, 9, { pc: true, flag: true, chimney: true });
      for (const [sx, sy, c] of [[6.2, 6.6, [K.tile0, K.tile2]], [8.6, 6.6, [C('#448549'), C('#305234')]], [6.2, 9, [C('#c6b63f'), C('#856d1c')]], [8.6, 9, [K.cnt[0], C('#2f5e82')]]]) L.push(T(sx, sy, () => stall(iso, sx, sy, z, c)));
      L.push(T(11.4, 8.4, () => well(iso, 11.4, 8.4, z)));
      R(1, 12.8, 7, 3, 'x', { w: 2.4 });
      L.push(T(10, 14.2, () => church(iso, 9.6, 12.6, z, 7.2, 3, {})));
    } else {                               // a large town in a ring wall: dense blocks, tall stone houses, a minster
      const a0 = 2, a1 = n - 2;
      L.push(T(a0, a0, () => wall(iso, a0, a0, z, a1 - a0, 0.8)));
      L.push(T(a0, a0 + 1, () => wall(iso, a0, a0, z, 0.8, a1 - a0)));
      L.push(T(a0, a0, () => cornerTower(iso, a0 + 0.4, a0 + 0.4, z)));
      L.push(T(a1, a0, () => cornerTower(iso, a1 - 0.4, a0 + 0.4, z)));
      L.push(T(a0, a1, () => cornerTower(iso, a0 + 0.4, a1 - 0.4, z)));
      // blocks: three by three, lanes 1.2 between them
      const B = [3.2, 9, 14.8], S = 4.2;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const x = B[i], y = B[j];
        if (i === 1 && j === 1) { L.push(T(x + S, y + S - 1, () => church(iso, x - 0.2, y + 0.8, z, S + 0.4, 3.2, { flag: true }))); continue; }
        if (i === 2 && j === 0) { H(x, y, S, 3, 14, { wall: 'stone', pc: true, flag: true, chimney: true }); R(x, y + 3.4, S, 1.6, 'x', { w: 2.3, h: 10 }); continue; }
        if ((i + j) % 2 === 0) { R(x, y, S, 2.2, 'x', { w: 2.3, h: 8 + (i === 0 ? 4 : 0) }); R(x, y + 2.6, S, 2.2, 'x', { w: 2.3, h: 8 }); }
        else { R(x, y, 2.2, S, 'y', { w: 2.3, h: 8 }); R(x + 2.6, y, 2.2, S, 'y', { w: 2.3, h: 10 }); }
      }
      // the front walls and the gate tower come last (they stand in front of everything)
      L.push(T(2 * a1 + 10, 0, () => { wall(iso, a1 - 0.8, a0, z, 0.8, a1 - a0); }));
      L.push(T(2 * a1 + 11, 0, () => { wall(iso, a0, a1 - 0.8, z, 5.6, 0.8); wall(iso, a0 + 7.8, a1 - 0.8, z, a1 - a0 - 7.8, 0.8); }));
      L.push(T(2 * a1 + 12, 0, () => cornerTower(iso, a1 - 0.4, a1 - 0.4, z)));
    }
    town(iso, L);
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }

  // ---------------------------------------------------------------- the modern town (round 3)
  // Grenzland has rockets and aircraft: its towns are of today (G.PIX_STYLE.era 'modern', the
  // default; 'mittelalter' brings back the towns of round 2, cityMedieval). One style: streets of
  // asphalt with a light centre line, pavements, white and light grey houses with grey or red
  // roofs, flat roofed blocks with vents and roof gardens, offices of concrete and muted glass
  // (grey blue), parks, a car park, a station, at E a stadium. The player's colour only on the
  // town hall and the flags. Seen from above the town is a clear shape of blocks and streets.
  const ASPH = [C('#4f515e'), C('#3d4552')];
  // a street on the ground: along x (dir 'x') or y, width w, with a dashed light centre line
  function street(iso, dir, at, from, to, z, w) {
    iso.p.obj(0, false);
    const len = to - from;
    if (dir === 'x') iso.face([from, at, z], [len, 0, 0], [0, w, 0], false, (u, v) => (Math.abs(v * w - w / 2) < 0.22 && Math.floor(u * len * 1.5) % 2 === 0 ? K.wh2 : v * w < 0.3 || v * w > w - 0.3 ? K.pv2 : ASPH[0]));
    else iso.face([at, from, z], [w, 0, 0], [0, len, 0], false, (u, v) => (Math.abs(u * w - w / 2) < 0.22 && Math.floor(v * len * 1.5) % 2 === 0 ? K.wh2 : u * w < 0.3 || u * w > w - 0.3 ? K.pv2 : ASPH[0]));
  }
  // a flat area on the ground: a square, a park lawn, a car park, a sports field
  function area(iso, x, y, z, a, b, kind) {
    iso.p.obj(0, false);
    iso.face([x, y, z], [a, 0, 0], [0, b, 0], false, (u, v, px, py) => {
      const s2 = u * a, t2 = v * b;
      if (kind === 'park') return hash(px >> 1, py >> 1, 181) < 0.15 ? K.gr0 : K.gr1;
      if (kind === 'square') return (Math.floor(s2 * 2) + Math.floor(t2 * 2)) % 2 ? K.pv1 : K.pv0;
      if (kind === 'parking') return (Math.floor(s2 * 1.6) % 2 === 0 && t2 > 0.3 && t2 < b - 0.3 && (s2 * 1.6) % 1 < 0.2) ? K.wh2 : ASPH[0];
      if (kind === 'field') return s2 < 0.3 || t2 < 0.3 || s2 > a - 0.3 || t2 > b - 0.3 || Math.abs(s2 - a / 2) < 0.12 ? K.wh1 : (Math.floor(s2) % 2 ? K.gr1 : K.gr2);
      if (kind === 'yard') return C('#9d303c');
      return K.pv1;
    });
  }
  function car(iso, x, y, z, c, along) { iso.box(x, y, z, along ? 1.1 : 0.6, along ? 0.6 : 1.1, 1, { l: c, r: X.darker(c), t: X.lighter(c), k: 1 }); }
  // a single family house: white walls, a hip of grey or red tiles
  function home(iso, x, y, z, a, b, o) { th(iso, x, y, z, a, b, o && o.h || 4, { along: a >= b ? 'x' : 'y', rh: Math.min(a, b) * 0.9, roof: o && o.roof || 'slate', wall: 'white', chimney: o && o.chimney, flag: o && o.flag, pc: o && o.pc }); }
  // a school or a station: a long low building with a flat roof
  function low(iso, x, y, z, a, b, h, o) { block(iso, x, y, z, a, b, h, Object.assign({ floor: 4 }, o || {})); }
  function modernTower(iso, x, y, z, a, b, h, o) {
    if (o && o.glass) tower(iso, x, y, z, a, b, h, o);
    else block(iso, x, y, z, a, b, h, Object.assign({ floor: 3, hut: true }, o || {}));
  }
  function stadium(iso, x, y, z, r) {
    iso.cyl(x, y, z, r, 4, { ramp: [K.wh1, K.wh2, K.wh3, K.wh4], top: K.gr1, rim: K.wh0, lo: K.wh4, k: 1 });
  }
  // ---------------------------------------------------------------- the modern town on its plan (round 4)
  // The town stands on the grid of the map: G.PixMap.plan (src/06h_pixmap.js) gives its streets,
  // squares, lawns and lots, which the landscape lays as ground, and the things standing on them,
  // which this picture draws, each in its place (art pixels of the plan = pixels of the picture).
  // Kinds of things: glass (a glass tower; variant 0 flat roof with plant, 1 crown and antenna, 2
  // stepped top), office (a wide office block), slab (flats), low (shops, a school), step (a stepped
  // tower with a helipad), hall (the town hall, roof edge and flag in the player's colour), hall2
  // (the station), canopy (the platform roof), fount, pond, stadium, home and homeL (a house, an L).
  // Shadows by height (Pix.castShadows): the towers' fall on the streets and the lower houses.
  const HK = 0.22;                                         // shadow: world steps per step of height (after the review: longer, so they show on the asphalt)
  function onPlan(pl, extra) {
    const S = G.PIX_VIEW.s, n = Math.ceil((2 * pl.R + 4) / S);
    const iso = canvas(n, extra);
    iso.p.z = new Float32Array(iso.p.w * iso.p.h);
    // plan pixels → world (the tile in the middle of the square n × n)
    const W = (v) => n / 2 + v / S;
    return { iso: iso, W: W, S: S };
  }
  // a house of the country and the suburbs (round 4): a clear plan (a rectangle, at some an L), white
  // or light walls with windows and a door on the side to the viewer, a pitched roof (the slope to
  // the light lighter, a ridge), a chimney at some; v 0..7 picks walls, roof, turn
  const HROOF = ['red', 'red', 'dark', 'red', 'red', 'dark', 'red', 'slate'];   // after the first strict review: grey roofs read as lumps, so mostly red
  const HWALL = ['white', 'plaster', 'white', 'light', 'white', 'white', 'plaster', 'light'];
  function home2(iso, x, y, z, a, b, v, L) {
    // the ridge runs down the screen: the slope to the light (left) lighter, the other in shade, the
    // gable with the door to the viewer; an L gets a wing across at the front; a garage at some
    const S = G.PIX_VIEW.s, gz = G.PIX_VIEW.gz, roof = HROOF[v & 7], wall = HWALL[(v * 3) & 7];
    const rise = (w) => w * S / 2 / gz * 0.5;              // a roof seen from above: the back gable shows a little
    if (L) {
      const wb = b * 0.5, ma = a * 0.5;
      th(iso, x, y, z, ma, b, 6, { along: 'y', rh: rise(ma), roof: roof, wall: wall, chimney: !(v & 2), door: false, seed: v, clear: true });
      th(iso, x + ma - 0.1, y + b - wb, z, a - ma + 0.1, wb, 6, { along: 'x', rh: rise(wb) * 0.8, roof: roof, wall: wall, door: true, seed: v + 1, clear: true });
      return;
    }
    const ga = v === 5 || v === 1 ? 3.2 / S : 0;            // a garage beside (to the right), flat roofed
    th(iso, x, y, z, a, b, 6, { along: 'y', rh: rise(a), roof: roof, wall: wall, chimney: (v & 3) === 0, door: true, seed: v, clear: true });
    if (ga) iso.box(x + a + 0.05, y + b * 0.3, z, ga, b * 0.7, 4, { l: (s2, t) => (s2 > 0.2 && s2 < ga - 0.2 && t < 3 ? (Math.floor(t * 2) & 1 ? K.wh3 : K.wh2) : K.wh1), r: K.wh3, t: K.wh2, hi: K.wh0, lo: K.wh4, k: 1 });
  }
  // Round 12, block 4 (point 13; doku/recherche-runde12.md: a flat roof reads from above by what stands
  // on it, lit from the upper left): a tower's roof of its own, laid pixel by pixel on its top: a light
  // parapet round a mid grey roof, and on it by the variant v
  //  0 machinery: a stair hut (light top, dark front) and two cooling units
  //  1 a roof garden: lawn inside the parapet, a light edge, a tree
  //  2 a water tank (a round light top) and a mast
  //  3 a helipad: a dark disc with a light ring and an H (the highest towers)
  function roofTop(iso, x, y, zt, a, b, v) {
    const p0 = iso.at(x, y, zt), p1 = iso.at(x + a, y + b, zt), x0 = p0[0], y0 = p0[1], w = p1[0] - x0, h = p1[1] - y0;
    if (w < 4 || h < 4) return;
    iso.p.obj(1, false);
    const P = (dx, dy, c) => { if (dx >= 0 && dy >= 0 && dx < w && dy < h) iso.p.put(x0 + dx, y0 + dy, c); };
    // (round 13, points 5 and 6: a light cap over the dark glass, little on it: a stair hut, a lawn, a tank)
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) P(xx, yy, xx === 0 || yy === 0 ? K.wh0 : xx === w - 1 || yy === h - 1 ? K.wh2 : K.wh1);
    if (v === 1) {
      for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) P(xx, yy, yy === 1 || xx === 1 ? K.gr0 : K.gr1);
      const tx = w - 3, ty = h - 3;
      P(tx, ty, K.gr2); P(tx + 1, ty, K.gr3); P(tx, ty + 1, K.gr3); P(tx + 1, ty + 1, K.gr4);
    } else if (v === 2) {
      // the tank: a disc of 3 (its corners left), lit at the upper left, a dark pixel of its foot
      P(1, 2, K.wh3); P(2, 1, K.wh3); P(2, 2, K.wh2); P(3, 2, K.wh4); P(2, 3, K.wh4); P(3, 3, K.st4);   // (round 13: no mast, no red light)
    } else if (v === 4) {
      // (round 13: the base under a crown: the light cap alone)
    } else if (v === 3) {
      const cx = (w - 1) / 2, cy = (h - 1) / 2, r = Math.min(w, h) / 2 - 0.5;
      for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) { const d = Math.hypot(xx - cx, yy - cy); if (d <= r + 0.2) P(xx, yy, d > r - 0.6 ? K.wh0 : K.as1); }
      const hx = Math.round(cx), hy = Math.round(cy);
      // the H only where it has room (halved for the game zoom, src/06f_pixdraw.js, it read as a «C»);
      // smaller a light cross in the dark disc, which keeps a light pixel when halved
      const mk = r >= 3.5 ? [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1], [0, 0]] : [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]];
      for (const q of mk) P(hx + q[0], hy + q[1], K.wh0);
    } else {
      // the stair hut, 3 × 2 on a dark foot (round 13, point 6: the cooling units gone)
      P(1, 1, K.wh0); P(2, 1, K.wh0); P(3, 1, K.wh1); P(1, 2, K.st3); P(2, 2, K.st4); P(3, 2, K.st3);
    }
  }
  // round 12, block 4: v 0 to 2 a tower with a roof of its own (roofTop); 3 the highest of a town: a
  // crown set back, two floors, its roof the helipad, so the highest tower is the one seen first
  const DARK = { dark: true };
  function gtower(iso, x, y, z, a, b, h, v) {
    if (v === 3) {
      const hc = Math.min(6, Math.round(h * 0.25)), hb = h - hc;
      tower(iso, x, y, z, a, b, hb, DARK);
      roofTop(iso, x, y, z + hb, a, b, 4);
      const ia = a * 0.1, ib = b * 0.1;
      tower(iso, x + ia, y + ib, z + hb, a - 2 * ia, b - 2 * ib, hc, DARK);
      roofTop(iso, x + ia, y + ib, z + h, a - 2 * ia, b - 2 * ib, 3);
      return;
    }
    tower(iso, x, y, z, a, b, h, DARK);   // (round 10: no lit windows)
    roofTop(iso, x, y, z + h, a, b, v);
  }
  // round 12, block 4 (point 14): an office block in one of four shapes by its place (s): a plain box,
  // an L (a lower wing at the front), two tiers (a smaller storey set on a wide base) or a ring round a
  // courtyard; its roof in one of the roof colours (ROOF11), so the blocks differ in outline and colour
  // (review 1 of block 4: «76 of 85 offices boxes»: the shapes needed wide lots; now an L and two tiers
  // from 1.6 × 1.6 world steps, the courtyard from 2, else the next shape that fits; the slabs and low
  // blocks of the heap take the shapes too, base their own look)
  // which of the four shapes a block of a × b, h high can take (box, L, two tiers, courtyard)
  const shapeOk = (s, a, b, h) => s === 0 || (s === 1 ? a > 1.6 && b > 1.6 : s === 2 ? a > 1.6 && b > 1.6 && h >= 3 : a > 1.95 && b > 1.95);
  function office(iso, x, y, z, a, b, h, v, s, roof, green, base) {
    const o = Object.assign({}, base || { floor: 3, tone: v % 3, ac: true }, { roof: roof });
    if (s === 1) {
      block(iso, x, y, z, a, b * 0.55, h, Object.assign({}, o, { green: green }));
      block(iso, x, y + b * 0.55, z, a * 0.5, b * 0.45, Math.max(2, h - 2), o);
    } else if (s === 2) {
      const h0 = Math.max(2, Math.round(h * 0.55));
      block(iso, x, y, z, a, b, h0, Object.assign({}, o, { ac: false }));
      block(iso, x + a * 0.2, y + b * 0.15, z + h0, a * 0.6, b * 0.6, h - h0 + 2, o);
    } else if (s === 3) {
      const t = 0.34;   // the ring: back, two sides, a lower front; the courtyard shows the paving
      block(iso, x, y, z, a, b * t, h, o);
      block(iso, x, y + b * t, z, a * t, b * (1 - t), h, Object.assign({}, o, { ac: false }));
      block(iso, x + a * (1 - t), y + b * t, z, a * t, b * (1 - t), h, Object.assign({}, o, { ac: false }));
      block(iso, x + a * t, y + b * (1 - t * 0.8), z, a * (1 - 2 * t), b * t * 0.8, Math.max(2, h - 2), Object.assign({}, o, { ac: false }));
    } else block(iso, x, y, z, a, b, h, Object.assign({}, o, { green: green }));   // (round 13: no hut, no stripe; the garden on the roof's own colour)
  }
  function stepTower(iso, x, y, z, a, b, h) {
    block(iso, x, y, z, a, b, Math.round(h * 0.35), { floor: 3, tone: 2, ac: true });
    tower(iso, x + a * 0.15, y + b * 0.15, z + Math.round(h * 0.35), a * 0.7, b * 0.7, Math.round(h * 0.4));
    const z2 = z + Math.round(h * 0.75), a2 = a * 0.42, x2 = x + a * 0.29, y2 = y + b * 0.29;
    tower(iso, x2, y2, z2, a2, a2, Math.round(h * 0.25));
    // the helipad: a dark disc with a light ring and an H
    const zt = z2 + Math.round(h * 0.25), [px, py] = iso.at(x2 + a2 / 2, y2 + a2 / 2, zt);
    iso.p.obj(1, false);
    for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) { const r2 = xx * xx + yy * yy; if (r2 <= 10) iso.p.put(px + xx, py + yy, r2 >= 7 ? K.wh0 : K.as0); }
    for (const [xx, yy] of [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1], [0, 0]]) iso.p.put(px + xx, py + yy, K.wh0);
  }
  function stadium2(iso, x, y, z, a, b) {
    // stands round a pitch: a low ring of stands (grey, seats in rows), the pitch flat inside
    iso.box(x, y, z, a, b, 5, { l: K.wh2, r: K.wh4, t: (s, t) => (s < 1 || t < 1 || s > a - 1 || t > b - 1 ? ((Math.floor((s < 1 || s > a - 1 ? s : t) * 3) & 1) ? K.wh1 : K.wh3) : null), hi: K.wh0, k: 1 });
    iso.p.obj(0, false);
    iso.face([x + 1, y + 1, z + 5], [a - 2, 0, 0], [0, b - 2, 0], false, (u, v2) => (Math.abs(u - 0.5) < 0.02 || u < 0.03 || u > 0.97 || v2 < 0.04 || v2 > 0.96 ? K.knob : (Math.floor(u * 8) & 1 ? K.gr1 : C('#609761'))));
    for (const [cx, cy] of [[x, y], [x + a, y], [x, y + b], [x + a, y + b]]) { const [px, py] = iso.at(cx, cy, z + 5); iso.stamp(px, py, ['a', 'p', 'p', 'p', 'p', 'p'], { a: K.knob, p: K.st3 }, 1, false); }
  }
  // ---------------------------------------------------------------- town types (round «Stadt-Typen»)
  // A modern town is no longer painted into the landscape's tiles (src/06j_pixworld.js, townsOwn): its
  // picture brings its own ground, a plate under the plan that covers the land and the wood under it and
  // reads as a clearing: an irregular, soft rim (a slow noise, two bands of tone, no dither), a few tree
  // stumps at its edge. Three types by the place (G.pixCityType): 0 normal (trodden earth and worn grass,
  // the plan's paving), 1 sand town (loam houses with flat roofs, palms, sand with darker patches), 2 snow
  // town (wooden houses with steep snowy roofs and smoking chimneys, firs, trodden snow). Not over water
  // (wet: the water round it as the landscape paints it, G.PixMap.townSite).
  // the plate is ground: the colours of the landscape's palette too (G.PIX_PAL_ALL, as src/06h_pixmap.js paints the land)
  const CM = (h) => { if (G.PIX_PAL_ALL && G.PIX_PAL_ALL.indexOf(h) < 0) throw new Error('pixel: colour not in palette: ' + h); return X.pack(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)); };
  ROOF.snow = [CM('#f2f4fe'), CM('#dde5ee'), CM('#b1bdd0'), CM('#b1bdd0')];
  WALL.wood = [K.wd0, K.wd1, K.dt1];
  const TYC = {
    // plate: [inside, a darker patch, the rim band], paving of the plan [stone, joint]
    plate: [[CM('#7a9a4c'), CM('#96805c'), CM('#6d8c46')], [CM('#dbc67a'), CM('#c4a76a'), CM('#d1be6d')], [CM('#f2f4fe'), CM('#dde5ee'), CM('#dde5ee')]],
    pave: [null, [CM('#c4a76a'), CM('#b29c72')], [CM('#dde5ee'), CM('#b1bdd0')]],
    stump: [CM('#b29c72'), CM('#6f5036'), CM('#59342f')],
    clay: [[CM('#c4a76a'), CM('#aa9976'), CM('#e2cf94'), CM('#dbc67a')], [CM('#b29c72'), CM('#96805c'), CM('#dbc67a'), CM('#d1be6d')], [CM('#b4ada6'), CM('#a49d99'), CM('#dde5ee'), CM('#f2f4fe')]],
    snow: CM('#f2f4fe'), snow2: CM('#dde5ee')
  };
  // pixels with a height (for the shadows by height, Pix.castShadows): a stamp whose row r stands zr(r) high
  function stampZ(iso, px, py, rows, map, zr, k) {
    const P = iso.p;
    P.obj(k === undefined ? 2 : k, true);
    const h = rows.length, w = rows[0].length, x0 = Math.round(px - w / 2), y0 = Math.round(py - h + 1);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const ch = rows[j][i];
      if (ch === '.') continue;
      const xx = x0 + i, yy = y0 + j;
      if (xx < 0 || yy < 0 || xx >= P.w || yy >= P.h) continue;
      P.put(xx, yy, map[ch]);
      if (P.z) P.z[yy * P.w + xx] = zr(j);
    }
  }
  // a palm: a thin bent trunk and a crown of fronds
  const PALM = ['..a...b..', '.abb.bba.', 'ab.cbc.ba', '.b.c.c.b.', 'a..ddd..a', '....t....', '....t....', '...t.....', '...t.....', '...u.....'];
  function palm(iso, x, y, z, v) {
    const [px, py] = iso.at(x, y, z), g = (v & 1) ? K.gr1 : K.gr2;
    stampZ(iso, px, py, PALM, { a: K.gr0, b: g, c: K.gr3, d: K.wd1, t: (v & 2) ? K.wd0 : K.bg1, u: K.wd1 }, (j) => Math.max(0.5, (PALM.length - 1 - j) / G.PIX_VIEW.gz), 2);
  }
  // a fir with snow on its tiers
  const FIR = ['...w...', '..wgw..', '..ggh..', '.wgggw.', '.gggghh', 'wggggghw', '...t....'];
  function fir(iso, x, y, z, v) {
    const [px, py] = iso.at(x, y, z), rows = (v & 1) ? FIR.slice(0, 1).concat(FIR.slice(3)) : FIR;
    stampZ(iso, px, py, rows.map((r) => (r + '........').slice(0, 8)), { w: TYC.snow, g: K.gr3, h: K.gr4, t: K.wd1 }, (j) => Math.max(0.5, (rows.length - 1 - j) / G.PIX_VIEW.gz), 2);
  }
  // a loam house: a block with a flat roof, a parapet, small dark windows; at some a second, smaller
  // storey set back; tw: a tower (high, narrow, windows in rows)
  function clayHouse(iso, x, y, z, a, b, h, v, tw) {
    const T = TYC.clay[v % 3];
    const win = (s2, t2) => {
      const step = 1.4, ss = s2 - 0.5;
      if (ss > 0 && ss < a - 0.8 && (ss % step) < 0.45) { const r = tw ? (t2 % 6) : t2; if (tw ? (r > 2.5 && r < 4.2 && t2 < h - 1.5) : (t2 > h - 3.6 && t2 < h - 1.6)) return K.wd2; }
      if (!tw && Math.abs(s2 - a * 0.5) < 0.45 && t2 < 2.6) return K.wd1;   // the door
      return T[0];
    };
    const roof = (s2, t2) => (s2 < 0.35 || t2 < 0.35 || s2 > a - 0.35 || t2 > b - 0.35 ? T[3] : T[2]);
    iso.box(x, y, z, a, b, h, { l: wear(win, 0.03, 221 + v), r: T[1], t: roof, lo: T[1], k: 2 });
    if (!tw && (v & 4) && a > 2 && b > 1.6) iso.box(x + a * 0.45, y + 0.1, z + h, a * 0.5, b * 0.55, 3.5, { l: wear(win, 0.03, 225), r: T[1], t: roof, lo: T[1], k: 2 });
  }
  // a wooden house with a steep snowy roof (its ridge along the longer side) and a chimney that smokes
  function woodHouse(iso, x, y, z, a, b, h, v) {
    const along = a >= b ? 'x' : 'y', rh = Math.min(a, b) * 0.95;
    th(iso, x, y, z, a, b, h, { along: along, rh: rh, roof: 'snow', wall: 'wood', clear: true, chimney: true, door: true, seed: v });
    const cx = along === 'x' ? x + a * 0.7 : x + a / 2 - 0.5, cy = along === 'x' ? y + b / 2 - 0.5 : y + b * 0.3;
    (iso.p.smoke || (iso.p.smoke = [])).push(iso.at(cx + 0.5, cy + 0.5, z + h + rh + 1.5));
  }
  // one lot of the plan for a sand or snow town (t, plan box x0..y1, world x, y, a, b, height h, variant v)
  function typedLot(iso, TY, put, q, W, S, z) {
    const t = q[0], x0 = q[1], y0 = q[2], x1 = q[3], y1 = q[4], h = q[5], v = q[6] | 0, x = W(x0), y = W(y0), a = (x1 - x0) / S, b = (y1 - y0) / S;
    const hv = Math.floor(hash(x0 + 211, y0 + 73, 230) * 8);
    if (TY === 1) {
      if (t === 'glass') {   // a tower of loam: narrower, high
        const ta = Math.max(1.6, a * 0.55), tb = Math.max(1.6, b * 0.55), tx = x + (a - ta) / 2, ty = y + (b - tb) / 2;
        put(y + b, () => { clayHouse(iso, x, y, z, a, b, 4, hv, false); clayHouse(iso, tx, ty, z + 4, ta, tb, Math.round(Math.min(22, h * 0.7)), hv + 1, true); });
      } else if (t === 'home') put(y + b, () => { clayHouse(iso, x + 0.2, y + 0.2, z, a * 0.7, b * 0.8, 5, hv, false); palm(iso, x + a * 0.85, y + b * 0.9, z, hv); });
      else if (a > 3.4) {   // a wide lot: two houses of different height
        const a1 = a * (0.45 + 0.1 * (hv & 1));
        put(y + b, () => { clayHouse(iso, x, y, z, a1 - 0.15, b, 5 + (hv & 3), hv, false); clayHouse(iso, x + a1 + 0.15, y + 0.3, z, a - a1 - 0.15, b - 0.3, 4 + ((hv >> 1) & 3), hv + 3, false); });
      } else put(y + b, () => clayHouse(iso, x, y, z, a, b, 5 + (hv & 3), hv, false));
      return;
    }
    // snow town
    if (t === 'glass' && v === 3) put(y + b, () => { woodHouse(iso, x, y + b * 0.25, z, a * 0.7, b * 0.75, 9, hv); steeple(iso, x + a * 0.72, y + b * 0.3, z, Math.min(1.8, a * 0.28), Math.round(16 + h * 0.3)); });   // the church
    else if (t === 'glass') put(y + b, () => woodHouse(iso, x, y, z, a, b, 9, hv));   // a large hall
    else if (t === 'home') put(y + b, () => { woodHouse(iso, x + 0.2, y + 0.3, z, a * 0.65, b * 0.7, 5, hv); fir(iso, x + a * 0.9, y + b, z, hv); });
    else if (a > 3.4) {
      const a1 = a * 0.5;
      put(y + b, () => { woodHouse(iso, x, y, z, a1 - 0.2, b, 6 + (hv & 1) * 2, hv); woodHouse(iso, x + a1 + 0.2, y + 0.4, z, a - a1 - 0.2, b - 0.4, 5 + ((hv >> 1) & 1) * 2, hv + 1); });
    } else put(y + b, () => woodHouse(iso, x, y, z, a, b, 6 + (hv & 1) * 2, hv));
  }
  // The plate under a town's picture (all three types), laid after the buildings, their outline and
  // their shadows, so it fills only what is still free: emp marks what was free before the shadows (a
  // shadow there falls on the plate: the plate's colour × 0.65, opaque, so the land under it does not
  // show). MG: the plan's ground (G.PM_MAT per plan pixel, RR each way); st the picture stage.
  function cityPlate(P, TY, st, MG, RR, pcx, pcy, emp, wet) {
    const SW = 2 * RR + 1, w = P.w, h = P.h, d = P.d, noise = G.PixMap.noise, PL = TYC.plate[TY], PV = TYC.pave[TY];
    // distance to the plan's ground (chamfer, picture pixels)
    const D = new Float32Array(w * h).fill(1e9);
    for (let yy = -RR; yy <= RR; yy++) for (let xx = -RR; xx <= RR; xx++) {
      const m0 = MG[(yy + RR) * SW + xx + RR];
      if (!m0 || m0 === 4 || m0 === 13 || m0 === 11) continue;   // (the lawns and gardens of the houses at the rim do not widen it)
      const px = Math.ceil(pcx + xx), py = Math.ceil(pcy + yy);   // (the pixel whose floor(x − pcx) is xx, as groundShade reads the plan)
      if (px >= 0 && py >= 0 && px < w && py < h) D[py * w + px] = 0;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; let v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + 1);
      if (y > 0) { v = Math.min(v, D[i - w] + 1); if (x > 0) v = Math.min(v, D[i - w - 1] + 1.414); if (x < w - 1) v = Math.min(v, D[i - w + 1] + 1.414); }
      D[i] = v;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x; let v = D[i];
      if (x < w - 1) v = Math.min(v, D[i + 1] + 1);
      if (y < h - 1) { v = Math.min(v, D[i + w] + 1); if (x < w - 1) v = Math.min(v, D[i + w + 1] + 1.414); if (x > 0) v = Math.min(v, D[i + w - 1] + 1.414); }
      D[i] = v;
    }
    const wetAt = (xx, yy) => { if (!wet) return false; const R = wet.R; if (xx < -R || yy < -R || xx > R || yy > R) return true; return !!wet.m[(yy + R) * (2 * R + 1) + xx + R]; };
    const shade = (c) => X.pack(Math.round((c & 255) * 0.65), Math.round(((c >>> 8) & 255) * 0.65), Math.round(((c >>> 16) & 255) * 0.65));
    const base = 4 + st * 0.7;   // the plate reaches 4 to 8 art pixels beyond the plan, more with the stage
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, xx = Math.floor(x - pcx), yy = Math.floor(y - pcy);
      const reach = base + 3 * noise(xx * 0.09 + 17, yy * 0.09 + 5, 241) + 1.2 * noise(xx * 0.3, yy * 0.3, 242);
      if (D[i] > reach || Math.abs(xx) > RR + 13 || Math.abs(yy) > RR + 13) continue;   // (within the picture's square: onPlan leaves 16 round the plan)
      const free = !d[i], sh = emp[i] && d[i];   // free: nothing on it; sh: a shadow there
      if (!free && !sh) continue;
      if (wetAt(xx, yy)) { if (sh && (d[i] >>> 24) === 255) d[i] = 0; continue; }
      let c;
      const m = xx >= -RR && yy >= -RR && xx <= RR && yy <= RR ? MG[(yy + RR) * SW + xx + RR] : 0;
      if (m && TY === 0) { if (sh && (d[i] >>> 24) === 255) continue; c = null; }   // a normal town: its plan's own ground (below)
      else if (m) {   // sand or snow: the plan's paving in the type's stone, staggered courses
        const cy2 = Math.floor(yy / 3), cx2 = Math.floor((xx + (cy2 & 1) * 2) / 4), lx = xx + (cy2 & 1) * 2 - cx2 * 4, ly = yy - cy2 * 3;
        c = (ly === 0 && lx < 2 && hash(cx2, cy2, 243) < 0.3) ? PV[1] : PV[0];
        if (m === 4 || m === 13 || m === 11) c = PL[0];
      } else if (D[i] > reach - 1.6) c = PL[2];   // the rim band, toward the land
      else c = noise(xx * 0.14 + 3, yy * 0.14 + 9, 245) > 0.38 ? PL[1] : PL[0];   // patches of earth, of trodden snow
      if (c === null) c = planCol(m, xx, yy);
      d[i] = sh ? shade(c) : c; P.k[i] = 0; P.id[i] = 0;
    }
    // a few tree stumps (a stone in the sand) just inside the rim
    for (let y = 1; y < h - 2; y++) for (let x = 1; x < w - 2; x++) {
      const i = y * w + x, xx = Math.floor(x - pcx), yy = Math.floor(y - pcy);
      if (D[i] < base - 2 || D[i] > base + 0.5 || hash(xx >> 2, yy >> 2, 246) > 0.22 || (xx & 3) || (yy & 3)) continue;   // (review: no stump to be seen at 0.07)
      if (d[i] === 0 || d[i + 1] === 0 || d[i + w] === 0 || d[i + w + 1] === 0 || wetAt(xx, yy) || wetAt(xx + 1, yy + 1)) continue;
      if (P.k[i] || P.k[i + 1] || P.k[i + w] || P.k[i + w + 1]) continue;
      if (TY === 1) { d[i] = TYC.clay[0][1]; d[i + 1] = TYC.clay[0][0]; continue; }
      d[i] = TY === 2 ? TYC.snow : TYC.stump[0]; d[i + 1] = TY === 2 ? TYC.snow2 : TYC.stump[1]; d[i + w] = TYC.stump[1]; d[i + w + 1] = TYC.stump[2];
    }
  }
  // the colours of a normal town's plan ground (as the landscape painted them, src/06h_pixmap.js)
  function planCol(m, xx, yy) {
    const P = G.PIXMAP, pv = P.paveC, cc = P.concC;
    if (m === 1 || m === 17) return CM('#4f515e');
    if (m === 4 || m === 13) return (m === 13 && (Math.floor(yy / 3) & 1)) ? CM('#6d8c46') : CM('#7a9a4c');
    if (m === 11) return CM(P.hedgeC[(xx + yy) % 3 === 0 ? 0 : 1]);
    if (m === 6) return CM((xx & 7) === 0 || (yy & 7) === 0 ? cc[0] : cc[1]);
    const cy2 = Math.floor(yy / 3), cx2 = Math.floor((xx + (cy2 & 1) * 2) / 4), lx = xx + (cy2 & 1) * 2 - cx2 * 4, ly = yy - cy2 * 3, hs = hash(cx2, cy2, 88);
    return CM(pv[ly === 0 && lx < 2 && hs < 0.22 ? (hs < 0.08 ? 0 : 2) : 1]);
  }
  // near: with the cars, buses, taxis and bikes (only at the game's zoom, round 10, block 1)
  function cityModern(st, alt, skip, near, typ, wet) {
    LIT = alt ? 7 : 0;
    const TY = typ > 0 ? typ : 0;   // round «Stadt-Typen»: 0 normal, 1 sand, 2 snow (the plate for all)
    const pl = G.PixMap.plan(1, st), one = (G.PixMap.cityVars || 1) <= 1, rk = one ? st & 15 : Math.min(5, st & 7), s7 = rk <= 4 ? rk : rk === 5 ? 4.5 : 5 + (rk - 6) * 0.25, o = onPlan(pl, pl.simple ? (rk <= 4 ? 16 + rk * 10 : 66 + Math.max(0, rk - 6) * 8) : s7 >= 4 ? 64 : s7 >= 3 ? 48 : 30), iso = o.iso, W = o.W, S = o.S, z = 0;   // st: picture + 8 · directions of the rails (round 5)
    const L = [];                                          // things, drawn from the back (top of the screen) to the front
    const put = (yb, f) => L.push({ k: yb, f: f });
    // round 11 (review of block 3: «the roofs nearly all grey»): the flat blocks of the town of round 11
    // in four roof colours by place: the wall's own tone, terracotta, sand, dark slate (rim, face)
    // (round 13, point 5: the blocks light, so the dark towers stand out: light concrete instead of the
    // dark slate, terracotta rarer)
    const RF11 = [null, [C('#7c342e'), C('#934d39')], [C('#9a8e88'), C('#aa9976')], [K.wh0, K.wh1]];
    const ROOF11 = (x0, y0) => { if (!pl.organic) return null; const r = hash(x0 + 101, y0 + 57, 211); return RF11[r < 0.35 ? 0 : r < 0.47 ? 1 : r < 0.72 ? 2 : 3]; };   // (feedback on the new block 3: grey rules, the coloured roofs fewer; round 12, point 14: three clear roof colours beside the grey, each about a fifth)
    let SK = skip ? new Set(skip) : null;   // round 5: things that would stand on a river are left out
    // (round 12, point 14) each block the shape it can take that the town has least so far (ties by its
    // place in a turn of L, two tiers, courtyard, box), so every town shows as many shapes as its lots allow
    const USED = [0, 0, 0, 0], S0 = one ? 0 : st >> 3 & 3;   // (one picture per stage: the stage takes bits 0 to 3, plan «Stadt alle 10 Level»)
    let nB = 0;
    const pick = function (a, b, h) {
      let best = 0, bu = 1e9;
      for (let k = 0; k < 4; k++) { const sh = [1, 2, 3, 0][(k + S0 + nB) & 3]; if (shapeOk(sh, a, b, h) && USED[sh] < bu) { best = sh; bu = USED[sh]; } }
      USED[best]++; nB++;
      return best;
    };
    // the plan's ground, a material per plan pixel (round 8: the glass hall shows it through its roof; the shadows below)
    const MG = new Uint8Array((2 * pl.R + 1) * (2 * pl.R + 1)), RR = pl.R, SW = 2 * RR + 1;
    for (const q of pl.ground) for (let yy = Math.max(-RR, q[1]); yy < Math.min(RR + 1, q[3]); yy++) for (let xx = Math.max(-RR, q[0]); xx < Math.min(RR + 1, q[2]); xx++) MG[(yy + RR) * SW + xx + RR] = q[4];
    const mgAt = (xx, yy) => (xx < -RR || yy < -RR || xx > RR || yy > RR ? 0 : MG[(yy + RR) * SW + xx + RR]);
    // round «Stadt-Typen» (review: houses and trees on the sea, a tower on the river): a lot or a tree on
    // the water of the landscape (wet, the plate's mask) is left out like a lot on a river, and the plan's
    // ground under a lot left out is no paving: the plate's own ground lies there (cityPlate)
    const wetAt = (xx, yy) => { const R = wet.R; return xx < -R || yy < -R || xx > R || yy > R || !!wet.m[(yy + R) * (2 * R + 1) + xx + R]; };
    if (wet && pl.organic) {
      pl.b.forEach((q, qi) => {
        for (let yy = q[2] - 1; yy <= q[4]; yy++) for (let xx = q[1] - 1; xx <= q[3]; xx++) if (wetAt(xx, yy)) { (SK || (SK = new Set())).add(qi); return; }
      });
    }
    // (plan «Städte besser erkennbar»: with one picture per stage more towns lose lots to the water: the joint of paving
    // round a lot left out goes with it, else its grey frame stays on the plate)
    if (SK && pl.organic) for (const qi of SK) { const q = pl.b[qi]; if (!q) continue; for (let yy = Math.max(-RR, q[2] - 1); yy < Math.min(RR + 1, q[4] + 1); yy++) for (let xx = Math.max(-RR, q[1] - 1); xx < Math.min(RR + 1, q[3] + 1); xx++) MG[(yy + RR) * SW + xx + RR] = 0; }
    // round 13, point 8: every town keeps its highest tower; when its lot lies on a river (left out, SK),
    // the tower stands on the nearest lot on free land instead of that lot's block
    let MV = -1, MT = null;
    if (SK && pl.organic) {
      const ti = pl.b.findIndex((q) => q[0] === 'glass' && q[6] === 3);
      if (ti >= 0 && SK.has(ti)) {
        let bd = 1e9;
        // (a house's lot only when no block is left dry: a town of stage 0 at a river keeps its tower there)
        pl.b.forEach((q, qi) => { if (SK.has(qi) || (q[0] !== 'office' && q[0] !== 'slab' && q[0] !== 'low' && q[0] !== 'glass' && q[0] !== 'home')) return; const d = Math.hypot((q[1] + q[3]) / 2, (q[2] + q[4]) / 2) + (q[0] === 'home' ? 1e3 : 0); if (d < bd) { bd = d; MV = qi; } });
        if (MV >= 0) { const T = pl.b[ti], Q = pl.b[MV], e = Math.min(T[3] - T[1], Math.max(Q[3] - Q[1], Q[4] - Q[2])), gx = Math.round((Q[1] + Q[3] - e) / 2), gy = Math.round((Q[2] + Q[4] - e) / 2); MT = ['glass', gx, gy, gx + e, gy + e, T[5], 3]; }
      }
    }
    for (let qi = 0; qi < pl.b.length; qi++) {
      if (SK && SK.has(qi)) continue;
      const q = qi === MV && MT ? MT : pl.b[qi], [t, x0, y0, x1, y1, h, v] = q, x = W(x0), y = W(y0), a = (x1 - x0) / S, b = (y1 - y0) / S;
      if (TY && pl.organic) { typedLot(iso, TY, put, q, W, S, z); continue; }
      if (t === 'glass' && q[7]) put(y + b, () => {
        // (round 13, point 4) a tower on a low base over its whole lot: the base light, flat, its roof calm
        block(iso, x, y, z, a, b, q[7], { floor: 4, tone: 0, roof: [K.wh0, K.wh1] });
        gtower(iso, W(q[8]), W(q[9]), z + q[7], q[10] / S, q[10] / S, h, v);
      });
      else if (t === 'glass') put(y + b, () => gtower(iso, x, y, z, a, b, h, v));
      // (round 13, point 6: calm roofs: no units on them, a big roof garden on about two in five)
      else if (t === 'office' && pl.organic) { const sh = pick(a, b, h); put(y + b, () => office(iso, x, y, z, a, b, h, v, sh, ROOF11(x0, y0), hash(x0 + 13, y0 + 7, 212) < 0.5, { floor: 3, tone: v % 3 })); }   // (round 12, block 4: four shapes, taken in turn so every town shows them, and the roof colours)
      else if ((t === 'slab' || t === 'low') && pl.organic) { const sh = pick(a, b, h); put(y + b, () => office(iso, x, y, z, a, b, h, v, sh, ROOF11(x0, y0), hash(x0 + 17, y0 + 5, 213) < 0.55, t === 'slab' ? { floor: 4, toned: true } : { floor: 4, tone: v % 3 })); }
      else if (t === 'office') put(y + b, () => block(iso, x, y, z, a, b, h, { floor: 3, tone: v % 3, ac: true, hut: v === 1, stripe: v === 2, green: pl.organic && v !== 1 && hash(x0 + 13, y0 + 7, 212) < 0.45 }));   // (round 11: roof gardens on the heap's offices, as in round 3)
      else if (t === 'slab') put(y + b, () => block(iso, x, y, z, a, b, h, { floor: 4, toned: true, green: v === 1, hut: v === 0, ac: v === 2, roof: ROOF11(x0, y0) }));
      else if (t === 'low') put(y + b, () => block(iso, x, y, z, a, b, h, { floor: 4, tone: v % 3, ac: true, roof: ROOF11(x0, y0) }));
      else if (t === 'step') put(y + b, () => stepTower(iso, x, y, z, a, b, h));
      else if (t === 'hall') put(y + b, () => { block(iso, x, y, z, a, b, h, { floor: 4, tone: 1, stripe: true, hut: true }); flag(iso, x + a / 2, y + b / 2, z + h + 3); });
      else if (t === 'hall2' && v === 2) put(y + b, () => {
        // round 8 (review of the hall: «the tower stands in the track field»): the building of a big
        // station in front of its glass hall, low and flat, so the hall behind it stays seen:
        // light walls with tall windows and a door in the middle, a flat grey roof with a light rim
        iso.box(x, y, z, a, b, h, { l: (s2, t2) => (t2 < h - 0.5 && Math.abs(s2 - a / 2) < 0.7 ? K.wd1 : t2 > 0.4 && t2 < h - 0.5 && Math.floor(s2 * S) % 3 === 1 ? K.gl3 : K.wh1), r: K.wh3, t: (s2, t2) => (s2 < 0.35 || t2 < 0.35 || s2 > a - 0.35 || t2 > b - 0.35 ? K.wh0 : K.st1), lo: K.wh3, k: 2 });
      });
      else if (t === 'hall2') put(y + b, () => {
        // round 5: the station: a brick hall with a long glass roof and, at one end, a clock tower
        iso.box(x, y, z, a, b, h, { l: (s2, t2, px, py) => (t2 < 3 && Math.abs(s2 - a / 2) < 0.6 ? K.wd1 : Math.floor(s2 * 1.5) % 2 === 0 && t2 > 2 && t2 < h - 1 ? K.gl3 : bricks(K.brk1, K.brk2)(s2, t2, px, py)), r: K.brk3, t: null, lo: K.brk4, k: 2 });
        iso.gable(x - 0.2, y - 0.2, z + h, a + 0.4, b + 0.4, 5, 'x', { f: wear(tiles(3, K.tile1, K.tile2, K.tile3), 0.05, 63), g: wear(tiles(3, K.tile0, K.tile1, K.tile2), 0.05, 64), e: K.brk2, es: K.brk3, ridge: K.gl0, verge: K.tile3, ov: 0.2, k: 2 });   // (review 5.3) a station's long red roof with a glass ridge
        if (v) { iso.box(x + 0.2, y + b - 1.3, z, 1.1, 1.1, h + 9, { l: (s2, t2, px, py) => (t2 > h + 4 && t2 < h + 7 && s2 > 0.3 && s2 < 0.8 ? K.knob : bricks(K.brk1, K.brk2)(s2, t2, px, py)), r: K.brk3, t: K.st2, hi: K.brk0, k: 2 }); }
      });
      else if (t === 'canopy') put(y + b, () => { for (let k = 0; k <= 3; k++) iso.box(x + k * (a - 0.3) / 3, y + b / 2 - 0.15, z, 0.3, 0.3, h, { l: K.st2, r: K.st3, t: K.st1, k: 1 }); iso.box(x, y, z + h, a, b, 0.6, { l: K.st2, r: K.st3, t: (s, t2) => (t2 < 0.34 ? K.wh0 : K.wh1), hi: K.wh0, k: 1 }); });   // (round 8, Phase 3: a flat roof, a light edge along its north side, no stripes: «a bonnet like a grille»)
      // round 6: the glass hall over the tracks of a big station (steel ribs across, columns at its
      // south edge), a bus shelter, the hut of a halt, a buffer stop (red and white across the track)
      else if (t === 'glasshall') put(y + b, () => {
        // round 7 (review 6.5: the hall read as a grey plate, the tracks under it as broken dots): one
        // roof of glass over all the tracks, on which the ground under it shows through, a tone lighter:
        // ballast gl1, rails gl3, sleepers gl2, platforms gl0; steel ribs across every 4 pixels, a frame
        // and an outline (k 1: a clear edge; the page's shadow falls from its height). The pattern follows
        // stationPlan: tracks at plan y −18, −10, −2 (rails one above and below), platforms −15..−12 and
        // −7..−4; the north track runs down to the middle one at 1:2 over the hall's last L pixels.
        // round 7 (review 7.2: the switches under the roof as strokes, one platform, the hall not read as
        // a hall): the hall over two straight tracks (plan y −10 and −2) and two platforms (−15..−12 and
        // −7..−4), from plan y −16; the switch lies in the open east of it (stationPlan)
        // round 8 (review 7.4 mittel 7, Phase 0: «a box with three windows», two tracks, both ends shut;
        // the reviewer of the three samples chose A, ribs every 5 or 6): the hall over three tracks and two
        // platforms of stationPlan (src/06h_pixmap.js). Its roof is glass: the plan's own ground under it,
        // each tone one palette step lighter (ballast, rails, sleepers, platforms with a dark edge), a train
        // on the middle track; dark steel ribs across at equal spaces, a glint at the top of each field;
        // an outline only along the sides, the ends open (no frame, no outline across the tracks). The box
        // is set back by its height, so its roof lies on the screen exactly over the tracks it covers (the
        // tracks run on through the glass without a step), and it throws its shadow to the lower right.
        const wpx = x1 - x0, y0p = y0 - 1, hpx = y1 - y0 + 2;   // one row of frame beyond each side
        const sb = h * G.PIX_VIEW.gz / S, n = Math.max(2, Math.round(wpx / 5)), RB = new Set();
        for (let k = 1; k < n; k++) RB.add(Math.round(k * wpx / n));
        const tr = C('#9d303c'), trD = C('#66282e'), Lt = (c) => X.lighter(C(c));
        // (round 8, Phase 2, try 2: the train on the north track (plan y −20), only where it runs straight,
        // not over its switch; review: «the platforms a light line»: three rows of paving, no dark edge)
        const YT = y0 + 2, str = (xx) => mgAt(xx, YT) === 21 && mgAt(xx, YT - 1) === 20 && mgAt(xx, YT + 1) === 20;
        const glass = (rx, ry) => {
          const px = x0 + rx, py = y0p + ry;
          if (py >= YT - 2 && py <= YT + 2 && rx >= 2 && rx < wpx - 2 && str(px - 2) && str(px + 2)) return py === YT - 2 || py === YT + 2 ? trD : tr;
          const m = mgAt(px, py);
          if (m === 20) return Lt('#a4acb1');
          if (m === 21) return (px & 1) ? Lt('#5b626e') : Lt('#59342f');
          if (m === 19) return Lt('#5b626e');
          if (m === 18) return C('#cddddb');
          return Lt('#a4acb1');
        };
        const X0 = W(x0), YB0 = W(y0p) + sb, BB = hpx / S;
        iso.box(X0, YB0, z, a, BB, h, {
          l: (s2) => (RB.has(Math.floor(s2 * S)) ? K.st5 : K.st4),
          r: K.st4,
          t: (s2, t2) => {
            const rx = Math.floor(s2 * S), ry = Math.floor(t2 * S);
            if (ry <= 0 || ry >= hpx - 1) return K.st5;   // the sides along the tracks
            if (RB.has(rx)) return K.st4;
            if (ry === 1 && RB.has(rx - 1)) return C('#cddddb');   // a glint at the top of each field
            return glass(rx, ry);
          },
          k: 1
        });
        // the ends open: no outline across the tracks (the first and last column of every row casts no line)
        const id = iso.p.cur, P = iso.p, lo = new Map(), hi = new Map();
        for (let yy = 0; yy < P.h; yy++) for (let xx = 0; xx < P.w; xx++) if (P.id[yy * P.w + xx] === id) { if (!lo.has(yy)) lo.set(yy, xx); hi.set(yy, xx); }
        for (const [yy, xx] of lo) { P.k[yy * P.w + xx] = 0; P.k[yy * P.w + hi.get(yy)] = 0; }
      });
      else if (t === 'shelter') put(y + b, () => { iso.box(x, y, z, a, 0.25, h, { l: K.gl1, r: K.st3, t: K.st2, k: 1 }); iso.box(x, y, z + h, a, b, 0.6, { l: K.st2, r: K.st3, t: K.st1, hi: K.st0, k: 1 }); });
      else if (t === 'hut') put(y + b, () => { iso.box(x, y, z, a, b, h, { l: (s2, t2, px, py) => (t2 < 2.5 && Math.abs(s2 - a / 2) < 0.4 ? K.wd1 : bricks(K.brk1, K.brk2)(s2, t2, px, py)), r: K.brk3, t: null, lo: K.brk4, k: 2 }); iso.gable(x - 0.1, y - 0.1, z + h, a + 0.2, b + 0.2, 3, 'x', { f: K.tile1, g: K.tile2, e: K.brk2, es: K.brk3, ridge: K.tile0, verge: K.tile3, k: 2 }); });
      else if (t === 'buffer') put(y + b, () => iso.box(x, y, z, a, b, h, { l: (s2, t2) => (t2 > 1 ? K.wh0 : C('#9d303c')), r: C('#66282e'), t: C('#9d303c'), k: 0 }));
      else if (t === 'fount') put(y + b, () => { iso.cyl(x + a / 2, y + b / 2, z, a / 2, 1.5, { ramp: [K.wh1, K.wh2, K.wh3, K.wh4], top: C('#88a7c3'), rim: K.wh0, k: 1 }); });
      else if (t === 'pond') put(y, () => { iso.p.obj(1, false); iso.face([x, y, z], [a, 0, 0], [0, b, 0], false, (u, v2) => (u < 0.12 || v2 < 0.15 ? C('#7692ac') : C('#88a7c3'))); });
      else if (t === 'stadium') put(y + b, () => stadium2(iso, x, y, z, a, b));
      else if (t === 'home' || t === 'homeL') put(y + b, () => home2(iso, x, y, z, a, b, v, t === 'homeL'));
    }
    for (const [tx, ty, tr] of pl.trees) { if ((!tr && hash(tx, ty, 177) < 0.5) || (wet && pl.organic && (wetAt(tx, ty) || wetAt(tx, ty - 1)))) continue; const hv = Math.floor(hash(tx, ty, 178) * 8); put(W(ty) + 0.01, TY === 1 ? () => palm(iso, W(tx), W(ty), z, hv) : TY === 2 ? () => fir(iso, W(tx), W(ty), z, hv) : () => tree(iso, W(tx), W(ty), z, tr)); }   // (review 5.2) not the same trees in every block
    if (near && !TY) for (const [cx, cy, ax, kd] of pl.cars) {
      // round 6: a bus (long, white with a dark band of windows), a taxi (yellow), a bike (a dark stroke)
      // (round 8, review: «bus or shelter, not readable, the building's colours»): a blue roof with a light
      // band along it, dark windscreens at both ends; windows along its side
      if (kd === 1) put(W(cy) + 1.4, () => iso.box(W(cx), W(cy), z, ax ? 2.8 : 0.9, ax ? 0.9 : 2.8, 2, { l: (s2, t2) => (t2 > 1 ? K.gl3 : K.cnt[0]), r: K.gl2, t: (s2, t2) => { const u = ax ? s2 : t2, v2 = ax ? t2 : s2; return u < 0.3 || u > 2.5 ? K.gl4 : Math.abs(v2 - 0.45) < 0.17 ? K.wh0 : K.cnt[0]; }, k: 1 }));
      // round 8, Phase 3 (review 7: «the bikes do not read as bikes», twice): a bike from above in single
      // pixels, upright in a rack: a light bar (the rack) across, under it the front wheel, two pixels of
      // coloured frame, the back wheel (dark); the next bike two pixels on
      else if (kd === 3) put(W(cy) + 1, () => {
        const [px, py] = iso.at(W(cx), W(cy), z), col = K.cnt[Math.abs(Math.round(cx * 7 + cy)) % 5];
        iso.p.obj(0, false);
        // (round 8, Phase 3, try 3: «a bike as long as a car, one pixel wide, two stuck together»): two
        // pixels wide and three long, half a car: the handlebar (dark), the frame and saddle (colour), the
        // back wheel (dark); the rack's bar above it, a pixel of gap to the next
        for (let i = -1; i <= 1; i++) iso.p.put(px + i, py, K.knob);
        iso.p.put(px, py + 1, K.st5); iso.p.put(px + 1, py + 1, K.st5);
        iso.p.put(px, py + 2, col); iso.p.put(px + 1, py + 2, col);
        iso.p.put(px, py + 3, K.st5); iso.p.put(px + 1, py + 3, K.st4);
      });
      else put(W(cy) + 0.6, () => car(iso, W(cx), W(cy), z, kd === 2 ? K.cnt[4] : K.cnt[(Math.abs(cx * 3 + cy * 7)) % 5], !!ax));
    }
    L.sort((p, q) => p.k - q.k);
    for (const it of L) it.f();
    iso.p.finish({});
    // round 5: the towers' shadows on the plan's ground in tones of the palette: asphalt darker, pavement and squares grey, lawn dark green (MG: above)
    // round 7 (review: green patches over the rails): the lawn of the rail strips (y −5..1 across, x −5..1
    // down) carries the page's track; a shadow there is the ballast's dark tone, not the lawn's green
    if (!pl.simple) for (let yy = -RR; yy <= RR; yy++) for (let xx = -RR; xx <= RR; xx++) { const i = (yy + RR) * SW + xx + RR; if ((yy >= -5 && yy <= 1) || (xx >= -5 && xx <= 1)) MG[i] = 255; }   // (review 7.2: dark blocks over the rails: no shadow on the strip at all, SHC −1)
    // (review 5.3: on asphalt not black, a darker asphalt; round 6: the darkest blue grey, so the towers' shadows read;
    // round 7, review «dark blocks on the road»: one step lighter, the asphalt's own dark tone)
    const SHC = { 1: -1, 17: -1, 255: -1, 5: C('#3d4552'),   // (review 7.2: dark blocks on the roadway: no shadow on asphalt, its marks and the rail strip, −1)
      19: C('#3d4552'), 20: C('#5b626e'), 21: C('#3d4552'), 22: C('#5b626e'), 24: C('#2c303d'), 2: K.st3, 3: K.st3, 18: K.st3, 6: K.st3, 4: K.gr3, 13: K.gr3, 11: K.gr3, 12: K.wh4 };
    // round 11 (review of block 3: «no drop shadow on the asphalt beside the towers»): the town of round 11
    // has no rail strip in its streets, so its asphalt takes the towers' shadow, one tone darker
    if (pl.organic) SHC[1] = C('#3d4552');
    // (review of the new block 3: «the shadow on the paving has the facades' colour») on the heap's light
    // paving and square the shadow is the dark blue grey, one tone apart from every wall
    if (pl.organic) { SHC[2] = C('#3d4552'); SHC[3] = C('#3d4552'); }
    const pcx = iso.p.cx, pcy = iso.p.cy;
    const out = pl.simple && !pl.organic ? -1 : 0;   // (round 10: the simple town's shadows only on its own ground: no speckled shade on the grass round it; round 12, point 13: the heap's towers throw their long shadow out over the grass too)
    const groundShade = function (x, y) { const gx = Math.floor(x - pcx), gy = Math.floor(y - pcy); if (gx < -RR || gy < -RR || gx > RR || gy > RR) return out; const m = MG[(gy + RR) * SW + gx + RR]; return m ? SHC[m] || 0 : out; };
    // round «Stadt-Typen»: what is free before the shadows; on a sand or snow town every shadow falls on its plate (cityPlate)
    const PP = iso.p, emp = new Uint8Array(PP.w * PP.h);
    for (let i = 0; i < emp.length; i++) emp[i] = PP.d[i] ? 0 : 1;
    iso.p.castShadows(HK, pl.organic && TY ? () => 0 : groundShade, !!pl.organic);
    if (pl.organic) cityPlate(PP, TY, s7, MG, RR, pcx, pcy, emp, wet || null);
    return iso.p.trim();
  }
  // a house of the country (round 3, modern): small, white with a grey or red roof; v 4, 5: a farm
  // (a house, a red barn, a round silo)
  // round 4: a house of the country as in the suburbs (home2), 7 × 6; v 4, 5: a farm, a house, a
  // big barn (wooden walls, a dark roof, the gate to the viewer) and a silo round a yard (the yard
  // and the tractor tracks into the field are the landscape's, src/06h_pixmap.js)
  function cottageModern(v) {
    const S = G.PIX_VIEW.s;
    if (v >= 4) {
      const iso = canvas(8, 30), z = 0;
      iso.p.z = new Float32Array(iso.p.w * iso.p.h);
      const L = [];
      L.push([1.6, () => home2(iso, 0.4, 0.3, z, 7 / S, 6 / S, v === 4 ? 2 : 4, false)]);
      L.push([4.4, () => {
        const bx = 3.4, by = 0.6, ba = 4.3, bb = 3.6;
        iso.box(bx, by, z, ba, bb, 7, { l: (s2, t) => (Math.abs(s2 - ba / 2) < 0.7 && t < 5 ? (Math.floor(s2 * 6) & 1 ? K.wd1 : K.wd2) : (Math.floor(s2 * 3) & 1 ? K.brk1 : K.brk2)), r: K.brk3, t: null, lo: K.brk4, k: 2 });
        iso.gable(bx - 0.2, by - 0.2, z + 7, ba + 0.4, bb + 0.4, 7, 'x', { f: wear(tiles(4, K.st2, K.st3, K.st4), 0.05, 61), g: wear(tiles(3, K.st1, K.st2, K.st3), 0.05, 62), e: K.brk2, es: K.brk3, ridge: K.st1, verge: K.st4, ov: 0.2, k: 2 });
      }]);
      L.push([5.4, () => iso.cyl(1.4, 4.4, z, 0.75, 14, { ramp: [K.wh1, K.wh2, K.wh3, K.wh4], top: K.wh2, rim: K.wh0, lo: K.wh4, bands: [4, 8], k: 1 })]);
      L.push([6.5, () => tree(iso, 7.3, 6.2, z)]);
      L.sort((p, q) => p[0] - q[0]);
      for (const it of L) it[1]();
      iso.p.finish({});
      iso.p.castShadows(HK);
      return iso.p.trim();
    }
    const iso = canvas(4, 22);
    iso.p.z = new Float32Array(iso.p.w * iso.p.h);
    home2(iso, 2 - 3.5 / S, 2 - 3 / S, 0, 7 / S, 6 / S, v * 2 + 1, v === 3);
    iso.p.finish({});
    iso.p.castShadows(HK);
    return iso.p.trim();
  }
  function city(st, alt, skip, near, typ, wet) { return G.PIX_STYLE && G.PIX_STYLE.era === 'mittelalter' ? cityMedieval(st & 7, alt) : cityModern(st, alt, skip, near, typ, wet); }
  function cottage(v) { return (G.PIX_STYLE && G.PIX_STYLE.era === 'mittelalter' ? cottageMedieval : cottageModern)(v); }

  // ---------------------------------------------------------------- factory, pictures A to E
  // A hall with a sawtooth roof: brick walls, rust red slopes, glass strips facing the light.
  function hall(iso, x, y, z, a, b, h, o) {
    o = o || {};
    const tw = o.tooth || 2, th = 3, n = Math.max(1, Math.round(b / tw)), w = b / n;
    const wL = windows(bricks(K.brk1, K.brk3), { s0: 0.6, step: 1.5, w: 1, t0: h - 3.5, wh: 2, glass: [K.gl2, K.gl4] });
    const wR = windows(bricks(K.brk3, K.brk4), { s0: 0.6, step: 1.5, w: 1, t0: h - 3.5, wh: 2, glass: [K.gl3, K.gl4] });
    const gate = (s, t, px, py) => {
      if (o.gate && s >= a / 2 - 1 && s < a / 2 + 1 && t < Math.min(5, h - 2)) return t % 2 < 1 ? K.st3 : K.st2;
      return wL(s, t, px, py);
    };
    iso.box(x, y, z, a, b, h, { l: gate, r: wR, t: null, lo: K.brk4, lo2: K.brk4, k: 2 });
    const top = z + h;
    for (let i = 0; i < n; i++) {
      const y0 = y + i * w;
      iso.p.obj(2);
      iso.face([x, y0, top], [a, 0, 0], [0, w, th], false, wear((u, v, px, py) => (v > 0.86 ? K.brk0 : (Math.floor(v * 4) % 2 ? K.brk2 : K.tile4)), 0.08, 71 + i));
      iso.face([x, y0 + w, top], [a, 0, 0], [0, 0, th], false, (u, v, px, py) => (v > 0.7 ? K.st5 : hash(px >> 1, py, 72) < 0.12 ? K.gl2 : ((px >> 1) % 2 ? K.gl4 : K.gl3)));
      iso.face([x + a, y0 + w, top], [0, -w, 0], [0, 0, th], true, (u, v) => K.brk3);
    }
    if (o.flag) flag(iso, x + a * 0.3, y + w * 0.5, top + th);
    if (o.stripe) {
      iso.p.obj(2, false);
      for (let i = 0; i < a * 2; i++) { const [px, py] = iso.at(x + i / 2 + 0.25, y + b, top); iso.p.put(px, py - 1, PC2); }
    }
  }
  // A brick chimney: dark red brown brick with darker joints, soot near the top, a dark mouth.
  function chimney(iso, x, y, z, h) {
    const soot = (c0, c1, cs) => (s, t, px, py) => (t > h - 2 ? cs : t > h - 4 && hash(px, py, 81) < 0.5 ? cs : bricks(c0, c1)(s, t, px, py));
    (iso.p.smoke || (iso.p.smoke = [])).push(iso.at(x + 0.75, y + 0.75, z + h));   // where the smoke comes out
    iso.box(x, y, z, 1.5, 1.5, h, { l: soot(K.brk1, K.brk3, K.brk3), r: soot(K.brk3, K.brk4, K.brk4), t: (s, t) => (s > 0.4 && t > 0.4 && s < 1.1 && t < 1.1 ? C('#271e1f') : K.brk3), hi: K.brk2, k: 2 });
  }
  function tank(iso, x, y, z, r, h) {
    iso.cyl(x, y, z, r, h, { ramp: [K.st1, K.st2, K.st3, K.st4], top: K.st2, rim: K.st0, bands: [Math.round(h / 3), Math.round(2 * h / 3)], lo: K.st4, k: 1 });
  }
  function crate(iso, x, y, z, c) {
    iso.box(x, y, z, 1.5, 1.5, 3, { l: wear(c ? c[0] : K.wd0, 0.12), r: c ? c[1] : K.wd1, t: c ? c[0] : K.wd0, hi: c ? K.wh1 : K.bg1, k: 2 });
  }
  function belt(iso, x0, y, z0, len, rise) {
    iso.p.obj(1);
    iso.face([x0, y, z0], [len, 0, rise], [0, 1, 0], false, (u, v, px, py) => (v < 0.4 ? K.st2 : (px % 3 === 0 ? K.st4 : K.st3)));
    iso.face([x0, y + 1, z0], [len, 0, rise], [0, 0, -1], false, () => K.st4);
    for (let i = 1; i < 3; i++) { const f = i / 3; iso.box(x0 + len * f, y + 0.3, 2, 0.5, 0.5, z0 + rise * f - 2, { l: K.st3, r: K.st4, t: K.st2, k: 1 }); }
  }
  // a lorry of the factory: a grey cab and a box in a container colour
  function lorry(iso, x, y, z, c) {
    iso.box(x, y, z + 0.4, 3.2, 1.4, 2.6, { l: c[0], r: c[1], t: X.lighter(c[0]), lo: K.st4, k: 1 });
    iso.box(x + 3.3, y + 0.1, z + 0.4, 1.2, 1.2, 2.2, { l: (s, t) => (t > 1.4 ? K.gl3 : K.wh2), r: (s, t) => (t > 1.4 ? K.gl4 : K.wh4), t: K.wh1, k: 1 });
  }
  // a siding: sleepers and two rails along x on the ground
  function siding(iso, y, z, x0, x1) {
    iso.p.obj(0, false);
    iso.face([x0, y, z], [x1 - x0, 0, 0], [0, 1.2, 0], false, (u, v, px) => (v * 1.2 > 0.25 && v * 1.2 < 0.45 || v * 1.2 > 0.75 && v * 1.2 < 0.95 ? K.st2 : (px % 3 === 0 ? K.wd1 : K.st5)));
    // (review 6.3) no buffer stops here: the route runs through the siding and ends at a buffer stop on the
    // yard's rim beyond it (src/06_view.js endFix), so it joins the siding
  }
  function factory(st) {
    const n = SIZE[st], iso = canvas(n, 64), g = new Set([plate(iso, n, 'concrete')]);
    const z = 2;
    if (st >= 2) siding(iso, n - 1.6, z, 0.4, n - 0.4);              // round 3: a track along the front
    if (st === 0) {
      chimney(iso, 5.5, 1, z, 16);
      hall(iso, 1, 2.5, z, 6, 4.5, 6, { flag: true, stripe: true });
    } else if (st === 1) {
      chimney(iso, 7.5, 1, z, 18);
      hall(iso, 1, 1, z, 5, 4, 6, {});
      hall(iso, 5, 4.5, z, 5.5, 4.5, 7, { gate: true, flag: true, stripe: true });
      crate(iso, 1.5, 7, z); crate(iso, 1.5, 8.7, z, [K.cnt[0], C('#2f5e82')]);
    } else if (st === 2) {
      chimney(iso, 8, 1, z, 20);
      hall(iso, 1, 1, z, 6, 4, 7, {});
      tank(iso, 11, 4.5, z, 1.8, 8);
      hall(iso, 2, 7, z, 7, 5, 7, { gate: true, flag: true, stripe: true });
      crate(iso, 10.5, 9.5, z); crate(iso, 12.2, 9.5, z, [K.cnt[0], C('#2f5e82')]);
    } else if (st === 3) {
      chimney(iso, 5, 1, z, 22); chimney(iso, 8, 1, z, 18);
      hall(iso, 1, 3, z, 7, 5, 8, {});
      tank(iso, 13.5, 3.5, z, 2, 9);
      hall(iso, 1.5, 10, z, 7, 6, 7, { gate: true, flag: true, stripe: true });
      belt(iso, 9, 12, z + 1, 4.5, 5);
      crate(iso, 14, 11, z); crate(iso, 15.7, 11, z, [K.cnt[3], C('#934e1a')]); crate(iso, 14, 12.7, z, [K.cnt[1], C('#2b5d46')]);
      tank(iso, 14.5, 15.5, z, 1.4, 5);
    } else {
      chimney(iso, 4, 1, z, 24); chimney(iso, 7.5, 1, z, 28); chimney(iso, 11, 1, z, 22);
      hall(iso, 1, 3, z, 13, 5, 9, {});
      tank(iso, 17.5, 3, z, 2.2, 11); tank(iso, 21, 7, z, 1.8, 8);
      hall(iso, 1, 10, z, 8, 6, 8, { gate: true, stripe: true });
      hall(iso, 12, 11, z, 7, 5, 8, { gate: true, flag: true, stripe: true });
      belt(iso, 9, 18, z + 1, 5, 5);
      tank(iso, 21.5, 15, z, 1.5, 6);
      crate(iso, 2, 18.5, z); crate(iso, 3.7, 18.5, z, [K.cnt[0], C('#2f5e82')]); crate(iso, 2, 20.2, z, [K.cnt[4], C('#856d1c')]);
      crate(iso, 16, 19, z, [K.cnt[2], K.tile3]); crate(iso, 17.7, 19, z, [K.cnt[1], C('#2b5d46')]);
    }
    if (st >= 1) lorry(iso, 0.6, n - (st >= 2 ? 4.2 : 2.6), z, [K.cnt[0], C('#2f5e82')]);   // round 3: a lorry at the gate
    if (st >= 3) lorry(iso, 5.6, n - 4.2, z, [K.cnt[3], C('#934e1a')]);
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }

  // ---------------------------------------------------------------- shared military pieces
  const CON = { l: wear(C('#898d95'), 0.06, 101), r: wear(C('#6c707e'), 0.06, 102), t: wear(C('#a4acb1'), 0.08, 103), hi: C('#b1bdd0'), lo: C('#5b5f6c'), lo2: C('#4f515e'), k: 1 };
  const OLIVE = [C('#787146'), C('#4f4f34'), C('#344c1b')];   // vehicles: lit, shaded, dark
  const MISSILE = [C('#cbd0d3'), C('#a4acb1'), C('#7f8a95')];
  // Concrete box with a 1 pixel player colour stripe under the roof edge.
  function concrete(iso, x, y, z, a, b, h, o) {
    o = o || {};
    const band = (f) => (s, t, px, py) => (t >= h - 1.5 && t < h - 0.5 && o.stripe !== false ? PC2 : f(s, t, px, py));
    const slit = (f) => (s, t, px, py) => (o.slit && t > h - 4 && t < h - 2.5 && s > a * 0.25 && s < a * 0.75 ? C('#20283a') : f(s, t, px, py));
    iso.box(x, y, z, a, b, h, { l: slit(band(CON.l)), r: band(CON.r), t: o.top || CON.t, hi: CON.hi, lo: CON.lo, lo2: CON.lo2, k: 1 });
  }
  // Sandbags: a low wall of bags, 2 pixel courses, staggered, dark seams.
  const BAG = [C('#c4a76a'), C('#aa9976'), C('#8f7b73'), C('#6f5036')];
  function bags(iso, x, y, z, a, b, h) {
    const tex = (c0, c1) => (s, t, px, py) => {
      const row = Math.floor(t);
      if ((px + (row % 2) * 2) % 4 === 0) return c1;
      return hash(px >> 2, row, 111) < 0.2 ? X.darker(c0) : c0;
    };
    iso.box(x, y, z, a, b, h, { l: tex(BAG[1], BAG[2]), r: tex(BAG[2], BAG[3]), t: wear(BAG[0], 0.15, 112), hi: C('#dbc67a'), k: 2 });
  }
  // A machine gun on its tripod (stamp), barrel to the upper right.
  function mg(iso, x, y, z) {
    const [px, py] = iso.at(x, y, z);
    iso.stamp(px, py, ['....bb', '..abb.', '.aaa..', '.c.c..', 'c...c.'], { a: C('#3d4552'), b: C('#2c303d'), c: C('#5b626e') }, 1);
  }
  // A missile lying at a slant (launcher rails): body light grey, tip in player colour.
  // dx, dy: screen direction per step, n steps long.
  function missile(iso, px, py, n, dx, dy) {
    iso.p.obj(1);
    for (let i = 0; i < n; i++) {
      const x = Math.round(px + dx * i), y = Math.round(py + dy * i);
      iso.p.put(x, y, i >= n - 2 ? (i === n - 1 ? PC1 : PC2) : MISSILE[i % 3 === 0 ? 1 : 0]);
      iso.p.put(x, y + 1, i >= n - 2 ? PC3 : MISSILE[2]);
    }
  }
  // A radar dish on its post, tilted up; frame 0–3 turns it about the post (0 open towards the
  // viewer, 1 and 3 half turned, 2 seen from behind). r: radius in pixels. (x, y, z): foot of the post.
  // A real bowl, as on the radar ship of the sheet: in the player colour, a thick rim lit along
  // its upper edge, the hollow inside dark at the top and lit at the bottom (light from the upper
  // left falls into a hollow from the other side), the lip's thickness below, a feed horn held by
  // two struts in front of it, a yoke under it. Seen from behind: the round back, lit on the upper
  // left, with ribs and a hub. (28.11.2026; before a flat grey disc on a stick, which read as a
  // lollipop or a street lamp.)
  function dish(iso, x, y, z, r, frame) {
    const [cx, cy] = iso.at(x, y, z), f = frame || 0;
    const w = [1, 0.5, 0.85, 0.5][f], back = f === 2, sx = [0, 1, 0, -1][f];
    const p = iso.p;
    p.obj(1);
    const oy = cy - 1 - Math.round(r * 0.4);                                       // centre of the bowl (short post: seen from above)
    // the post, 2 pixels, and the yoke the bowl hangs in
    for (let i = 0; i < cy - oy; i++) { p.put(cx, cy - i, K.st3); p.put(cx + 1, cy - i, K.st4); }
    for (let i = -1; i <= 2; i++) p.put(cx + i, oy + Math.round(r * 0.45), i < 1 ? K.st2 : K.st4);
    p.obj(1);
    const rx = Math.max(1.6, r * w * 1.1), ry = back ? r * 0.85 : r * 0.8, ox = cx + sx + 0.5;   // open side tilted up to the sky: a flat oval
    const lip = [];
    for (let py = -Math.ceil(ry); py <= Math.ceil(ry); py++) for (let px = -Math.ceil(rx); px <= Math.ceil(rx); px++) {
      const e = (px * px) / (rx * rx) + (py * py) / (ry * ry);
      if (e > 1.0) continue;
      let c;
      if (back) {
        const l = (-px / rx - py / ry);                                          // convex: lit on the upper left
        c = e > 0.72 ? (py < 0 ? PC2 : PC3) : l > 0.5 ? PC1 : l > -0.3 ? PC2 : PC3;
        if ((px === 0 || py === 0) && e < 0.72 && e > 0.08) c = PC4;             // ribs
        if (e <= 0.08) c = K.st3;                                                 // hub
      } else if (e > 0.55) {
        c = py < 0 ? PC1 : (py > ry * 0.5 ? PC3 : PC2);                          // the rim
        if (sx && px * sx < 0) c = PC3;                                           // the far edge when turned
      } else {
        const l = (px * 0.3 + py) / ry;                                           // hollow: lit low, dark high
        c = l > 0.35 ? PC2 : l > -0.15 ? PC3 : PC4;
      }
      p.put(Math.floor(ox + px), Math.floor(oy + py), c);
      if (py > 0 && e > 0.55) lip.push(Math.floor(ox + px), Math.floor(oy + py) + 1, Math.floor(ox + px), Math.floor(oy + py) + 2);
    }
    // the lip: the underside of the bowl below its front edge, 2 pixels, darkest at the bottom
    for (let i = 0; i < lip.length; i += 2) if (!p.get(lip[i], lip[i + 1]) || p.idAt(lip[i], lip[i + 1]) !== p.cur) p.put(lip[i], lip[i + 1], i % 4 ? PC4 : PC3);
    if (!back) {
      // feed horn in front of the hollow, two struts from the lower rim
      p.obj(1, false);
      const hx = Math.floor(ox + sx * 1.5), hy = oy;
      for (const side of [-1, 1]) {
        const fx = Math.floor(ox + side * rx * 0.7), fy = Math.floor(oy + ry * 0.6);
        const n = Math.max(Math.abs(fx - hx), Math.abs(fy - hy), 1);
        for (let i = 1; i < n; i++) p.put(Math.round(fx + (hx - fx) * i / n), Math.round(fy + (hy - fy) * i / n), K.st1);
      }
      p.put(hx, hy, K.st5); p.put(hx, hy - 1, K.st2);
    }
  }
  // A lattice mast: two legs, cross braces, h high in world units (so h · gz pixels, it matches
  // what stands on it at z + h), from the world point (x, y, z).
  function lattice(iso, x, y, z, h, w) {
    const [cx, cy] = iso.at(x, y, z);
    iso.p.obj(1);
    w = w || 2;
    h = Math.max(3, Math.round(h * G.PIX_VIEW.gz));
    for (let i = 0; i <= h; i++) {
      const half = Math.round(w * (1 - i / h * 0.6));
      iso.p.put(cx - half, cy - i, K.st3); iso.p.put(cx + half, cy - i, K.st4);
      if (i % 4 === 0) for (let k = -half; k <= half; k++) iso.p.put(cx + k, cy - i, K.st2);
      else if (half > 0) iso.p.put(cx + ((i % 4 < 2) ? -1 : 1) * Math.min(half - 1, 1), cy - i, K.st2);
    }
    return [cx, cy - h];
  }
  // A truck (launcher, radar): cab and bed along x, olive.
  function truck(iso, x, y, z, len) {
    iso.box(x, y, z + 0.6, len, 2.4, 2.2, { l: OLIVE[0], r: OLIVE[1], t: OLIVE[0], hi: C('#85885d'), lo: OLIVE[2], k: 1 });
    iso.box(x + len - 1.7, y + 0.2, z + 2.8, 1.7, 2, 2.4, { l: (s, t) => (t > 0.8 ? K.gl3 : OLIVE[0]), r: (s, t) => (t > 0.8 ? K.gl4 : OLIVE[1]), t: OLIVE[0], hi: C('#85885d'), k: 1 });
    for (const wx of [0.6, len / 2, len - 1]) { const [px, py] = iso.at(x + wx, y + 2.4, z + 0.6); iso.stamp(px, py + 1, ['dd', 'dd'], { d: C('#20283a') }, 1); }
  }

  // ---------------------------------------------------------------- port
  function container(iso, x, y, z, ci, along) {
    const c = K.cnt[ci % 5], d = X.darker(c), dd = X.darker(d);
    const rib = (c0, c1) => (s, t, px, py) => ((px & 1) ? c0 : c1);
    if (along === 'y') iso.box(x, y, z, 1.2, 2.6, 1.6, { l: c, r: rib(d, dd), t: X.lighter(c), hi: X.lighter(X.lighter(c)), k: 1 });
    else iso.box(x, y, z, 2.6, 1.2, 1.6, { l: rib(c, d), r: d, t: X.lighter(c), hi: X.lighter(X.lighter(c)), k: 1 });
  }
  // A harbour crane: four legs, the machine house on top, the boom out over the water (+x).
  function crane(iso, x, y, z, h, boom) {
    const leg = { l: C('#cc8738'), r: C('#934e1a'), t: C('#cc8738'), k: 2 };
    for (const [dx, dy] of [[0, 0], [1.6, 0], [0, 1.6], [1.6, 1.6]]) iso.box(x + dx, y + dy, z, 0.4, 0.4, h, leg);
    iso.box(x - 0.2, y - 0.2, z + h, 2.4, 2.4, 2.5, { l: (s, t) => (t > 0.8 && t < 1.8 && s > 0.6 && s < 1.6 ? K.gl3 : C('#cc8738')), r: C('#934e1a'), t: C('#c38a4e'), hi: C('#dbc67a'), k: 2 });
    iso.box(x + 2.2, y + 0.7, z + h + 1.2, boom, 0.8, 0.8, { l: (s) => (Math.floor(s * 2) % 2 ? C('#cc8738') : C('#934e1a')), r: C('#934e1a'), t: C('#cc8738'), k: 2 });
    iso.line([x + 1, y + 1, z + h + 2.5], [x + 1, y + 1, z + h + 5], K.st4, 1, false);
    iso.line([x + 1, y + 1, z + h + 5], [x + 2.2 + boom, y + 1, z + h + 2], K.st3, 1, false);
    iso.line([x + 1.6 + boom, y + 1.1, z + h + 1.2], [x + 1.6 + boom, y + 1.1, z + 1], K.st4, 1, false);   // hook rope
  }
  function warehouse(iso, x, y, z, a, b, h) {
    const door = (s, t) => (s > a / 2 - 1 && s < a / 2 + 1 && t < h - 1.5 ? (Math.floor(t) % 2 ? C('#5b626e') : C('#747c89')) : null);
    iso.box(x, y, z, a, b, h, { l: wear((s, t, px, py) => door(s, t) || (px % 3 === 0 ? C('#7d6e64') : C('#8f7b73')), 0.05, 121), r: (s, t, px) => (px % 3 === 0 ? C('#6d6b7b') : C('#6f6a6b')), t: null, lo: C('#59342f'), k: 2 });
    iso.gable(x - 0.3, y - 0.3, z + h, a + 0.6, b + 0.6, 2.5, 'x', { f: wear((s, v, px) => (px % 2 ? C('#747c89') : C('#898d95')), 0.06, 122), g: C('#5b626e'), e: C('#6f6a6b'), ridge: C('#a4acb1'), ov: 0.3, k: 1 });
  }
  // The pier: planks across, posts at the corners, out over the water along +x.
  function pier(iso, x, y, z, len, w) {
    iso.p.obj(2);
    iso.face([x, y, z], [len, 0, 0], [0, w, 0], false, (u, v, px, py) => (Math.floor(u * len * 2) % 2 ? K.wd0 : (hash(px, py, 131) < 0.15 ? K.wd1 : C('#875f47'))));
    iso.face([x, y + w, z], [len, 0, 0], [0, 0, -0.8], false, () => K.wd1);
    iso.face([x + len, y, z], [0, w, 0], [0, 0, -0.8], false, () => C('#59342f'));
    for (let i = 1; i <= len; i += 2) { const [px, py] = iso.at(x + i, y + w, z - 0.8); iso.stamp(px, py + 2, ['d', 'd'], { d: C('#2e2118') }, 2); }
  }
  // Port pictures: the land part is the plate; quay, piers, cranes reach out to +x (the water).
  function port(st) {
    const n = SIZE[st], iso = canvas(n + 4, 56), g = new Set([plate(iso, n, st >= 2 ? 'pave' : 'grass')]);
    const z = 2;
    const quay = (s, t) => iso.box(n - 1, 0, 0, 1, n, 2, { l: K.st3, r: (ss, tt, px) => ((px + Math.floor(tt)) % 4 === 0 ? K.st4 : K.st3), t: K.st1, hi: K.st0, lo: K.st5, k: 1 });
    if (st === 0) {
      pier(iso, n - 1, 3, 1.4, 5, 2);
      crate(iso, 2, 3, z); crate(iso, 3.7, 3.5, z, [C('#875f47'), K.wd1]);
      flag(iso, 5, 2, z);
    } else if (st === 1) {
      quay();
      warehouse(iso, 1, 1, z, 5, 4, 6);
      pier(iso, n, 6, 1.4, 5, 2);
      crate(iso, 2, 7, z); crate(iso, 3.7, 7.5, z); crate(iso, 6, 8, z, [K.cnt[3], C('#934e1a')]);
      flag(iso, 3.5, 3, z + 8.5);
    } else if (st === 2) {
      quay();
      warehouse(iso, 1, 1, z, 6, 4, 6);
      crane(iso, 9, 3, z, 9, 5);
      container(iso, 2, 7.5, z, 0); container(iso, 2, 9, z, 2); container(iso, 5, 8, z, 4, 'y');
      pier(iso, n, 9, 1.4, 4, 2);
      flag(iso, 4, 3, z + 8.5);
    } else if (st === 3) {
      quay();
      warehouse(iso, 1, 1, z, 7, 4, 7);
      crane(iso, 13, 2, z, 10, 5); crane(iso, 13, 9, z, 10, 5);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) container(iso, 2 + i * 3, 8 + j * 1.4, z, i + j * 2);
      for (let i = 0; i < 2; i++) container(iso, 2 + i * 3, 8, z + 1.6, i + 3);
      container(iso, 3, 13, z, 1); container(iso, 6, 13, z, 3);
      flag(iso, 5, 3, z + 10);
    } else {
      quay();
      warehouse(iso, 1, 1, z, 8, 5, 7); warehouse(iso, 1, 7.5, z, 6, 4, 6);
      crane(iso, 19, 2, z, 12, 6); crane(iso, 19, 9, z, 12, 6); crane(iso, 19, 16, z, 12, 6);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) container(iso, 9 + i * 3, 3 + j * 1.4, z, i + j);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) container(iso, 9 + i * 3, 3 + j * 1.4, z + 1.6, i + j + 2);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) container(iso, 3 + i * 3, 14 + j * 1.4, z, i * 2 + j);
      for (let i = 0; i < 3; i++) container(iso, 3 + i * 3, 14, z + 1.6, i + 1);
      flag(iso, 5, 3, z + 10);
    }
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }

  // ---------------------------------------------------------------- defence post
  function wire(iso, n, z, from) {
    iso.p.obj(1, false);
    for (let i = 0; i <= n - from * 2; i += 0.5) {
      for (const [x, y] of [[from + i, n - from], [n - from, from + i]]) {
        const [px, py] = iso.at(x, y, z + 1.5);
        iso.p.put(px, py + ((Math.round(i * 2) % 2) ? -1 : 0), (Math.round(i * 2) % 3 === 0) ? K.st0 : K.st3);
      }
    }
    for (let i = 0; i <= n - from * 2; i += 3) for (const [x, y] of [[from + i, n - from], [n - from, from + i]]) iso.line([x, y, z], [x, y, z + 2], K.wd1, 2, false);
  }
  function defense(st) {
    const n = MSIZE[st], iso = canvas(n, 56), g = new Set([plate(iso, n, 'grass')]);
    const z = 2, c = n / 2;
    if (st === 0) {
      const r = 3;
      bags(iso, c - r, c - r, z, 2 * r, 1, 2); bags(iso, c - r, c - r + 1, z, 1, 2 * r - 1, 2);
      mg(iso, c, c, z + 1);
      bags(iso, c + r - 1, c - r + 1, z, 1, 2 * r - 1, 2); bags(iso, c - r + 1, c + r - 1, z, 2 * r - 2, 1, 2);
      iso.p.obj(1, false); const [px, py] = iso.at(c - r + 0.5, c - r + 0.5, z + 2); iso.p.put(px, py, PC2); iso.p.put(px + 1, py, PC2);
    } else {
      const big = st >= 4;
      if (st >= 2) wire(iso, n, z, 0.6);
      const fort = big && G.PIX_STYLE && G.PIX_STYLE.era === 'mittelalter';   // round 3: the fortress walls only in the towns of round 2
      if (fort) {                                          // fortress: wall, two towers, the bunker inside
        concrete(iso, 2, 2, z, n - 4, 1.2, 5, { stripe: false }); concrete(iso, 2, 3.2, z, 1.2, n - 5.2, 5, { stripe: false });
      } else if (big) {                                    // today: sandbag lines in front, two pillboxes at the corners
        bags(iso, 2, 2.4, z, 5, 1, 2); bags(iso, 2.4, 3.4, z, 1, 4, 2);
      }
      const a = big ? 7 : st === 1 ? 5.5 : 6.5, b = big ? 6 : st === 1 ? 4.5 : 5.5, h = big ? 8 : 7, x = c - a / 2, y = c - b / 2;
      concrete(iso, x, y, z, a, b, h, { slit: true });
      if (st >= 3) {                                        // gun turret on the roof
        iso.cyl(x + a / 2, y + b / 2, z + h, 1.6, 2.5, { ramp: [C('#898d95'), C('#747c89'), C('#5b626e'), C('#3d4552')], top: PC2, rim: PC1, k: 1 });
        iso.line([x + a / 2 + 1, y + b / 2 - 0.5, z + h + 2], [x + a / 2 + 4.5, y + b / 2 - 0.5, z + h + 2.6], C('#2c303d'), 1);
      }
      if (st === 1) bags(iso, x - 1.6, y + b + 0.4, z, 3, 1, 2);
      if (big && !fort) {
        for (const [tx, ty] of [[n - 4.6, 2.2], [2.2, n - 4.6]]) concrete(iso, tx, ty, z, 2.6, 2.6, 5, { slit: true });
        bags(iso, n - 6, n - 3.2, z, 4, 1, 2); bags(iso, n - 3.2, n - 6, z, 1, 3, 2);
      }
      if (fort) {
        for (const [tx, ty] of [[1.2, 1.2], [n - 4.4, 1.2], [1.2, n - 4.4]]) {
          concrete(iso, tx, ty, z, 3.2, 3.2, 11);
          for (let i = 0; i < 3; i++) iso.box(tx + i * 1.1, ty + 2.4, z + 11, 0.8, 0.8, 1.2, { l: CON.l, r: CON.r, t: PC2, k: 1 });
        }
        concrete(iso, n - 2.2 - 1.2, 3.2, z, 1.2, n - 7.6, 5, { stripe: false }); concrete(iso, 3.2, n - 3.4, z, n - 7.6, 1.2, 5, { stripe: false });
        concrete(iso, n - 4.4, n - 4.4, z, 3.2, 3.2, 11);
      }
    }
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }

  // ---------------------------------------------------------------- air defence (SAM class 0)
  // A launcher truck with its ramp raised to the upper right, 2 missiles (4 from picture B).
  function launcher(iso, x, y, z, two) {
    truck(iso, x, y, z, 6);
    iso.box(x + 0.6, y + 0.5, z + 2.8, 3.2, 1.4, 1, { l: K.st3, r: K.st4, t: K.st2, k: 1 });
    const [px, py] = iso.at(x + 0.9, y + 1, z + 3.8);
    for (let i = 0; i < (two ? 4 : 2); i++) missile(iso, px + (i % 2) * 3 - (i > 1 ? 1 : 0), py - (i > 1 ? 2 : 0) + (i % 2), 10, 1, -0.8);
  }
  function sam0(st, frame) {
    const n = MSIZE[st], iso = canvas(n, 56), g = new Set([plate(iso, n, 'grass')]);
    const z = 2;
    const pad = (x, y, a, b) => { iso.p.obj(1, false); iso.face([x, y, z], [a, 0, 0], [0, b, 0], false, wear(C('#797c86'), 0.1, 141)); g.add(iso.p.cur); };
    pad(1, 1, n - 2, n - 2);
    if (st === 0) launcher(iso, 1, 2.5, z, false);
    else if (st === 1) launcher(iso, 1.5, 3.5, z, true);
    else if (st === 2) { dish(iso, 2.5, 2.5, z, 4, frame); launcher(iso, 3, 6, z, true); }
    else if (st === 3) { truck(iso, 1.5, 1.5, z, 5); dish(iso, 3.5, 2.5, z + 4.6, 5, frame); launcher(iso, 8, 2.5, z, true); launcher(iso, 2.5, 9, z, true); }
    else { truck(iso, 1.5, 1.5, z, 5); dish(iso, 3.5, 2.5, z + 4.6, 5, frame); launcher(iso, 10.5, 2, z, true); launcher(iso, 2, 10.5, z, true); launcher(iso, 10.5, 11, z, true); }
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }

  // ---------------------------------------------------------------- missile defence (SAM class 1)
  // A launcher: a block of upright canisters (round tubes, 3 pixels wide, a gap between) on a
  // concrete base, the caps in the player colour, a dark steel frame round the block.
  // (28.11.2026; before thin white sticks in a row between two lines, which read as a garden fence.)
  function rack(iso, x, y, z, k) {
    concrete(iso, x - 0.5, y - 0.5, z, 2 + k * 1.6, 3.2, 1.5, { stripe: false });
    const TUBE = ['aabc', 'abbc', 'abbc', 'abbc', 'abcc', 'dddd'];   // seen from above: short (29.11.2026)
    const cap = ['.ef.', 'efgg'];
    for (let i = k - 1; i >= 0; i--) {                     // back to front along x: later ones in front
      const [px, py] = iso.at(x + 0.5 + i * 1.6, y + 1.4, z + 1.5);
      iso.stamp(px - 1, py, cap.concat(TUBE), { a: MISSILE[0], b: MISSILE[1], c: MISSILE[2], d: K.st4, e: PC1, f: PC2, g: PC3 }, 1);
    }
    // the frame: two posts and a beam over the caps
    const top = z + 1.5 + (TUBE.length + 2) / G.PIX_VIEW.gz;
    iso.line([x - 0.2, y + 1.4, z + 1.5], [x - 0.2, y + 1.4, top], K.st4, 1, false);
    iso.line([x + 0.8 + k * 1.6, y + 1.4, z + 1.5], [x + 0.8 + k * 1.6, y + 1.4, top], K.st5, 1, false);
    iso.line([x - 0.2, y + 1.4, top], [x + 0.8 + k * 1.6, y + 1.4, top], K.st3, 1, false);
  }
  // The fire-control radar: a flat panel leaning back on a trailer, held by two struts from
  // behind, its frame in the player colour. (Before the panel hung in the air over a thin sill.)
  function panel(iso, x, y, z, w, h) {
    truck(iso, x - 0.3, y + 0.2, z, w + 0.6);
    const base = z + 2.8;
    iso.line([x + 0.6, y + 0.3, base], [x + 0.6, y + 0.3, base + h * 0.7], K.st4, 1);
    iso.line([x + w - 0.6, y + 0.3, base], [x + w - 0.6, y + 0.3, base + h * 0.7], K.st5, 1);
    iso.p.obj(1);
    iso.face([x, y + 2, base], [w, 0, 0], [0, -1.4, h], false, (u, v, px, py) => (u < 0.08 || u > 0.92 || v < 0.08 || v > 0.92 ? (v > 0.5 ? PC1 : PC2) : (v > 0.66 ? ((px + py) % 2 ? C('#516980') : C('#607e93')) : (px + py) % 2 ? C('#45576a') : C('#516980'))));
  }
  function sam1(st) {
    const n = MSIZE[st], iso = canvas(n, 64), g = new Set([plate(iso, n, 'concrete')]);
    const z = 2;
    if (st === 0) rack(iso, 2.5, 3, z, 2);
    else if (st === 1) rack(iso, 2, 3.5, z, 4);
    else if (st === 2) { concrete(iso, 7, 1.5, z, 4, 3, 5); rack(iso, 2, 5.5, z, 4); }
    else if (st === 3) { panel(iso, 9, 1.5, z, 5, 9); concrete(iso, 2, 1.5, z, 4, 3, 5); rack(iso, 3, 8.5, z, 4); }
    else { panel(iso, 11, 1.5, z, 7, 13); concrete(iso, 2, 1.5, z, 5, 4, 6); rack(iso, 2.5, 9, z, 4); rack(iso, 10, 12.5, z, 4); }
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }

  // ---------------------------------------------------------------- missile silo (28.11.2026)
  // Round hatches sunk in a concrete plate, their lids in the player colour (one more per stage),
  // from C on a missile standing ready beside a small bunker, from E a second one.
  const LID = { k: 1, ramp: [C('#6c707e'), C('#5b5f6c'), C('#4f515e'), C('#3d4552')], top: (n, v) => (Math.abs(n) < 0.25 ? PC3 : v < 0.45 ? PC1 : PC2), rim: C('#a4acb1'), lo: C('#3d4552') };
  function hatch(iso, x, y, z, r) { iso.cyl(x, y, z, r, 1, LID, true); }
  function standing(iso, x, y, z, h) {
    // a missile upright on its pad: 3 pixels wide, lit on the left, nose and band in the player colour, two fins
    const [px, py] = iso.at(x, y, z);
    iso.p.obj(1);
    h = Math.max(6, Math.round(h * G.PIX_VIEW.gz) + 2);      // from above it stands short
    for (let k = 0; k < h; k++) {
      const nose = k >= h - 3, band = k === Math.round(h * 0.55);
      if (k === h - 1) { iso.p.put(px, py - k, PC1); continue; }
      iso.p.put(px - 1, py - k, nose || band ? PC1 : MISSILE[0]);
      iso.p.put(px, py - k, nose || band ? PC2 : MISSILE[1]);
      iso.p.put(px + 1, py - k, nose || band ? PC3 : MISSILE[2]);
    }
    for (let k = 0; k < 3; k++) { iso.p.put(px - 2, py - k, MISSILE[1]); iso.p.put(px + 2, py - k, MISSILE[2]); }
  }
  function silo(st) {
    const n = MSIZE[st], iso = canvas(n, 64), g = new Set([plate(iso, n, 'concrete')]);
    const z = 2, f = (n - 8) / 2;
    // hatches in a grid in front, the bunker front right, missiles standing at the back
    const spots = [[4, 6], [6.5, 3.5], [8, 7.5], [10.5, 5], [6, 10.5], [12, 9]];
    const hatches = [1, 2, 3, 4, 6][st];
    if (st >= 2) standing(iso, 2 + f * 0.3, 2 + f * 0.3, z, 14 + st * 2);
    if (st >= 4) standing(iso, 2.5 + f * 0.3, 6 + f * 0.6, z, 18);
    for (let i = 0; i < hatches; i++) hatch(iso, spots[i][0] + f, spots[i][1] + f * 0.8, z, 1.25);
    if (st >= 1) concrete(iso, n - 4.5, n - 4.5, z, 3, 3, 3);
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }

  // ---------------------------------------------------------------- radar (SAM class 2)
  // (round 10, point 8: no glass domes, none in their place; before: domes at C, D and E)
  function radar(st, frame) {
    const n = MSIZE[st], iso = canvas(n, 64), g = new Set([plate(iso, n, 'grass')]);
    const z = 2, f = frame || 0;
    const mast = (x, y, h, r) => { const [tx, ty] = lattice(iso, x, y, z, h, 2); dish(iso, x, y, z + h, r, f); return [tx, ty]; };
    if (st === 0) { concrete(iso, 1.5, 4.5, z, 3, 2.5, 4, {}); mast(5.5, 3, 14, 4); }
    else if (st === 1) { concrete(iso, 1.5, 5.5, z, 3.5, 3, 4, {}); mast(6.5, 3, 16, 6); }
    else if (st === 2) { mast(8.5, 3, 17, 6); concrete(iso, 3, 8.5, z, 4, 2.5, 4, {}); }
    // D and E: masts on the left and right corners, never in front of the hall
    // (before, a mast stood on the front edge and ran straight through the building)
    else if (st === 3) { mast(11.5, 2.5, 18, 6); concrete(iso, 2.5, 10.5, z, 5, 3, 4, {}); }
    else {
      mast(16, 2.5, 20, 6);
      concrete(iso, 5.5, 5.5, z, 8, 8, 5, {});
      mast(2.5, 16, 15, 5);
    }
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }

  // ---------------------------------------------------------------- airfield (SILO class 1)
  // A parked jet seen from above at the slant, nose to the upper right along the apron: drawn
  // from a few flat parts (fuselage, swept wings, tailplanes), light grey with a darker lower right
  // edge, dark canopy, the fin standing up in the player colour. About 13 × 9 pixels.
  // (28.11.2026; before a 6 × 7 stamp that read as a grey smudge.)
  const JETP = [
    { c: C('#a4acb1'), poly: [[7, 0], [5, -0.9], [-6, -0.9], [-6, 0.9], [5, 0.9]] },
    { c: C('#a4acb1'), poly: [[2, -0.8], [-3, -5], [-4.2, -5], [-3, -0.8]] },
    { c: C('#a4acb1'), poly: [[2, 0.8], [-3, 5], [-4.2, 5], [-3, 0.8]] },
    { c: C('#a4acb1'), poly: [[-4.5, -0.8], [-6.2, -2.6], [-7, -2.6], [-6.5, -0.8]] },
    { c: C('#a4acb1'), poly: [[-4.5, 0.8], [-6.2, 2.6], [-7, 2.6], [-6.5, 0.8]] },
    { c: K.gl3, poly: [[5, 0], [4, -0.6], [2.4, -0.6], [2.4, 0.6], [4, 0.6]] }
  ];
  function inPoly(x, y, P) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, yi] = P[i], [xj, yj] = P[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function jet(iso, x, y, z) {
    const [cx, cy] = iso.at(x, y, z), p = iso.p;
    const ang = Math.atan2(-1, 2), ca = Math.cos(ang), sa = Math.sin(ang);
    p.obj(1);
    const hit = (px, py) => {
      const X0 = px + 0.5 - cx, Y0 = (py + 0.5 - cy) / 0.8;
      const lx = X0 * ca + Y0 * sa, ly = -X0 * sa + Y0 * ca;
      for (let i = JETP.length - 1; i >= 0; i--) if (inPoly(lx, ly, JETP[i].poly)) return i;
      return -1;
    };
    for (let py = cy - 7; py <= cy + 7; py++) for (let px = cx - 9; px <= cx + 9; px++) {
      const i = hit(px, py);
      if (i < 0) continue;
      let c = JETP[i].c;
      if (i !== 5 && hit(px + 1, py + 1) < 0) c = C('#7f8a95');                   // the edge away from the light
      p.put(px, py, c);
    }
    // the fin on the tail, 3 pixels up, in the player colour
    p.obj(1);
    const tx = Math.round(cx - 5.5 * ca), ty = Math.round(cy - 5.5 * sa * 0.8);
    p.put(tx, ty - 1, PC2); p.put(tx, ty - 2, PC1); p.put(tx + 1, ty - 1, PC3); p.put(tx + 1, ty - 2, PC2);
  }
  // 16.12.2026 (Blackout: «the airfield does not look like an airfield»): before a few sheds and small
  // slanted jets, the runway only a bare dark strip of the landscape, half under the jets. Now drawn flat
  // from above with its own ground, what one knows an airport by: a wide runway across the whole front
  // (white edges, threshold bars, its number, the dashed middle line), taxiways with yellow lines, an apron
  // with parked aeroplanes seen from above, hangars, the tower and a windsock; from stage B on one plane
  // stands on the runway. The grass between is see-through: there the landscape shows (meadow, sand, snow).
  const AIRW = [38, 48, 58, 70, 86], AIRH = [34, 37, 45, 51, 56];
  // an aeroplane from above, nose up: w hull, s shaded hull, g cockpit, 1 to 3 player colour
  const PLANE = { big: ['......w......', '.....wgs.....', '.....wws.....', '.....wws.....', '....wwwss....', '..wwwwwwsss..', 'wwwwwwwwsssss', '11..wwwss..22', '.....wws.....', '.....wws.....', '....1wws2....', '...11wws22...', '......1......'],
    small: ['....w....', '...wgs...', '...wws...', '..wwwss..', 'wwwwwssss', '1..wws..2', '...wws...', '..11w22..', '....1....'] };
  const DIGIT = { 0: ['111', '101', '101', '101', '111'], 9: ['111', '101', '111', '001', '111'], 2: ['111', '001', '111', '100', '111'], 7: ['111', '001', '010', '010', '010'] };
  function airfield(st) {
    const w = AIRW[st], h = AIRH[st], p = new X.Pix(w + 2, h + 2), RW = st < 2 ? 11 : st < 4 ? 13 : 15;   // RW: the runway's width
    const WH = C('#edeef4'), EDGE = C('#cbd0d3'), AS = K.as1, AS2 = C('#464a5a'), YE = C('#c6b63f'), CO = C('#898d95'), CO2 = C('#7f8a95'), OUTL = C('#16273b');
    const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < w + 2 && y < h + 2) p.d[y * (w + 2) + x] = c; };
    const rect = (x, y, a, b, f) => { for (let yy = y; yy < y + b; yy++) for (let xx = x; xx < x + a; xx++) put(xx, yy, typeof f === 'function' ? f(xx - x, yy - y, xx, yy) : f); };
    const dark = (x, y) => { const i = y * (w + 2) + x; if (x >= 0 && y >= 0 && x < w + 2 && y < h + 2 && p.d[i]) p.d[i] = X.darker(p.d[i]); };
    const ry = h + 1 - RW, hangW = st < 1 ? 11 : st < 3 ? 12 : 14, hangH = st < 3 ? 11 : 13, n = [1, 1, 2, 2, 3][st];
    const apY = 5, apB = ry - 4;   // the apron: from under the hangars to just before the runway
    // the apron, its edge, joints and the yellow line the planes roll along
    rect(2, apY, w - 2, apB - apY, (x, y, xx, yy) => (x === 0 || y === 0 || x === w - 3 || yy === apB - 1 ? C('#6c707e') : yy === apB - 3 ? YE : x % 9 === 4 || y % 9 === 8 ? CO2 : CO));
    // the taxiways down to the runway, at both ends (and in the middle of the large ones)
    for (const tx of st > 2 ? [5, (w >> 1) - 3, w - 10] : [5, w - 10]) rect(tx, apB - 1, 7, ry - apB + 2, (x) => (x === 0 || x === 6 ? C('#6c707e') : x === 3 ? YE : CO));
    // the runway
    rect(1, ry, w, RW, (x, y, xx, yy) => {
      if (y === 0 || y === RW - 1) return OUTL;
      if (y === 1 || y === RW - 2) return EDGE;
      const e = Math.min(x, w - 1 - x);
      if (e === 0) return OUTL;
      if (e >= 2 && e <= 6 && y >= 3 && y <= RW - 4 && (y - 3) % 2 === 0) return WH;                       // threshold bars
      if (y === RW >> 1 && e > 18 && (x - 19) % 6 < 3) return WH;                                         // middle line
      return hash(xx, yy, 151) < 0.07 ? AS2 : AS;
    });
    // its numbers, as on a real one: 09 at the left end, 27 at the right
    const num = (x, a, b) => { [a, b].forEach((q, i) => DIGIT[q].forEach((r, yy) => { for (let xx = 0; xx < 3; xx++) if (r[xx] === '1') put(x + i * 4 + xx, ry + (RW >> 1) - 2 + yy, WH); })); };
    num(10, 0, 9); num(w - 15, 2, 7);
    // a plane, its shadow two pixels to the lower right, a dark rim round it so it stands out on concrete and asphalt
    const plane = (kind, cx, cy, turn) => {
      const M = PLANE[kind], m = M.length, at = (x, y) => (x < 0 || y < 0 || x >= m || y >= m ? '.' : turn ? M[m - 1 - x][y] : M[y][x]);   // turn: nose to the right
      const x0 = cx - (m >> 1), y0 = cy - (m >> 1), pal = { w: WH, s: C('#a7acb6'), g: K.gl3, 1: PC1, 2: PC2, 3: PC3 };
      for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) if (at(x, y) !== '.' && at(x + 2, y + 2) === '.') dark(x0 + x + 2, y0 + y + 2);
      for (let y = -1; y <= m; y++) for (let x = -1; x <= m; x++) if (at(x, y) === '.' && (at(x + 1, y) !== '.' || at(x - 1, y) !== '.' || at(x, y + 1) !== '.' || at(x, y - 1) !== '.')) put(x0 + x, y0 + y, OUTL);
      for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const c = at(x, y); if (c !== '.') put(x0 + x, y0 + y, pal[c]); }
    };
    // a hangar: a round roof (light on its left), in front the wide open door and a band in the player colour
    const hangar2 = (x, y) => {
      rect(x + 2, y + 2, hangW, hangH, (a, b, xx, yy) => { const v = p.d[yy * (w + 2) + xx]; return v ? X.darker(v) : 0; });
      const ROOF = [C('#898d95'), C('#a4acb1'), C('#b1bdd0'), C('#a4acb1'), C('#898d95'), C('#747c89'), C('#5b626e')];
      rect(x, y, hangW, hangH, (a, b) => {
        if (a === 0 || b === 0 || a === hangW - 1 || b === hangH - 1) return OUTL;
        if (b >= hangH - 5) return b === hangH - 5 ? PC1 : a === 1 || a === hangW - 2 ? C('#747c89') : b === hangH - 4 ? PC2 : C('#20283a');
        return b % 3 === 0 ? X.darker(ROOF[Math.min(6, Math.floor((a - 1) * 7 / (hangW - 2)))]) : ROOF[Math.min(6, Math.floor((a - 1) * 7 / (hangW - 2)))];
      });
      put(x, y, 0); put(x + hangW - 1, y, 0);
    };
    for (let i = 0; i < n; i++) hangar2(3 + i * (hangW + 2), 1);
    // the tower: a shaft, the wide glass cab, the roof in the player colour, a mast with a red light
    const tw = 9, txx = w - tw - 1, ty = 1;
    rect(txx + 4, ty + 9, 5, 9, (a, b, xx, yy) => { const v = p.d[yy * (w + 2) + xx]; return v ? X.darker(v) : 0; });
    rect(txx + 2, ty + 9, 5, 7, (a, b) => (a === 0 || a === 4 || b === 6 ? OUTL : a === 1 ? C('#cbd0d3') : a === 2 ? C('#a4acb1') : C('#898d95')));
    rect(txx, ty + 2, tw, 8, (a, b) => {
      if (a === 0 || a === tw - 1 || b === 0 || b === 7) return (a === 0 || a === tw - 1) && (b === 0 || b === 7) ? 0 : OUTL;
      if (b < 3) return b === 1 ? PC1 : PC2;
      return b === 6 ? C('#a4acb1') : (a & 1) ? C('#9ccced') : C('#709fc9');
    });
    put(txx + 4, ty + 1, OUTL); put(txx + 4, ty, C('#b04945'));
    // parked planes on the apron, noses to the runway's taxi line; one on the runway, ready to start
    const free = apB - 4 - (hangH + 1), big = free >= 13 ? 'big' : 'small', step = big === 'big' ? 15 : 11, py = apB - (big === 'big' ? 11 : 8);
    const cnt = [1, 2, 3, 4, 5][st], x1 = st < 2 ? 22 : big === 'big' ? 10 : 8;   // the small ones: beside the hangar, not over it
    for (let i = 0; i < cnt; i++) { const cx = x1 + i * step; if (cx + 7 < w - (py - 6 < 18 ? tw + 1 : 0)) plane(big, cx, py, false); }
    if (st > 0) plane(st > 2 ? 'big' : 'small', st > 2 ? 27 : 25, ry + (RW >> 1), true);
    // the windsock beside the runway, on the grass
    { const sx = (w >> 1) + (st > 2 ? 9 : -3), sy = ry - 4; put(sx, sy + 1, OUTL); put(sx, sy + 2, OUTL); ['#b04945', '#f2f4fe', '#b04945', '#f2f4fe'].forEach((c, i) => { put(sx + 1 + i, sy, C(c)); if (i < 3) put(sx + 1 + i, sy + 1, C(c)); }); }
    p.cx = (w + 2) / 2; p.cy = (h + 2) / 2; p.ax = p.cx; p.ay = h + 2;
    for (let i = 0; i < p.d.length; i++) if (p.d[i]) { p.id[i] = 1; p.k[i] = 1; }
    return p;
  }

  // ---------------------------------------------------------------- cloaking tower (A, B only)
  function cloak(st) {
    st = Math.min(st, 1);
    const n = MSIZE[st], iso = canvas(n, 64), g = new Set([plate(iso, n, 'grass')]);
    const z = 2, c = n / 2, h = st ? 24 : 16;
    concrete(iso, c - 1.5, c - 1.5, z, 3, 3, 2, { stripe: false });
    const [tx, ty] = lattice(iso, c, c, z + 2, h, 3), hp = Math.round(h * G.PIX_VIEW.gz);
    iso.ball(c, c, z + 2 + h + 1, 2, [PC1, PC2, PC3, PC4], PC1, 1);
    // the net: green speckled cloth hanging from the top in a tent shape
    iso.p.obj(2);
    const NET = [K.gr1, K.gr2, K.gr3, K.gr0, C('#4f4f34')];
    for (let j = 0; j < hp; j++) {
      const w = 2 + Math.round(j * 1.1), yy = ty + 3 + j;   // from above the tent is wide and low
      for (let i = -w; i <= w; i++) {
        if (hash(i, j, 161) < 0.18 && Math.abs(i) > 1) continue;                    // holes in the net
        const edge = Math.abs(i) >= w - 0;
        const r = hash(i >> 1, j >> 1, 162);
        iso.p.put(tx + i, yy, edge ? K.gr3 : (i > w * 0.3 ? (r < 0.5 ? K.gr3 : NET[4]) : NET[Math.floor(r * 4)]));
      }
    }
    iso.p.finish({ ground: g });
    return iso.p.trim();
  }

  // ---------------------------------------------------------------- states
  // Under construction: picture A cut to half its height, wooden scaffold and a small crane.
  function building(kind, st, o) {
    o = o || {};
    const F = { city, factory, port, defense, sam0, sam1, radar, airfield, cloak, silo }[kind];
    const p = F(o.build ? 0 : st, o.frame || 0);
    if (o.build) return underConstruction(p);
    if (o.damage) return damaged(p, o.damage);
    return p;
  }
  // The rows of the plate are the bottom 2 n + 4 rows of A's picture; above them the building.
  function underConstruction(p) {
    const w = p.w, h = p.h, d = p.d;
    let top = h;
    for (let y = 0; y < h && top === h; y++) for (let x = 0; x < w; x++) if (d[y * w + x]) { top = y; break; }
    const cut = Math.round(top + (h - (G.PIX_VIEW.grid ? w * 0.7 : w * G.PIX_VIEW.gy / 2 * 0.62) - top) * 0.55);   // above the plate (its diamond is about w · gy / 2 high; round 4: a square)
    const q = new X.Pix(w, h); q.ax = p.ax; q.ay = p.ay;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (y < cut) continue;
      q.d[i] = d[i]; q.id[i] = p.id[i]; q.k[i] = p.k[i];
    }
    // cut edge: one dark row (the unfinished top), then the scaffold
    q.obj(2, false);
    for (let x = 0; x < w; x++) if (q.d[cut * w + x] && q.k[cut * w + x] && y0ok(q, x, cut)) q.put(x, cut, X.darker(q.d[cut * w + x]));
    let x0 = w, x1 = 0;
    for (let x = 0; x < w; x++) if (q.d[(cut + 1) * w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    const P = K.wd1, PL = K.wd0;
    for (let x = x0 + 2; x <= x1 - 2; x += 5) for (let y = cut - 4; y < cut + 9; y++) q.put(x, y, P);
    for (const y of [cut - 4, cut + 2]) for (let x = x0 + 2; x <= x1 - 2; x++) q.put(x, y, PL);
    // small crane: mast and jib
    const cx = x1 - 3;
    for (let y = cut - 14; y < cut + 2; y++) q.put(cx, y, C('#cc8738'));
    for (let x = cx - 9; x <= cx + 3; x++) q.put(x, cut - 14, C('#cc8738'));
    for (let y = cut - 13; y < cut - 9; y++) q.put(cx - 7, y, K.st4);
    // outline for what was added
    const add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!q.d[y * w + x] && ((x > 0 && q.d[y * w + x - 1] && q.k[y * w + x - 1]) || (x + 1 < w && q.d[y * w + x + 1] && q.k[y * w + x + 1]) || (y > 0 && q.d[(y - 1) * w + x] && q.k[(y - 1) * w + x]) || (y + 1 < h && q.d[(y + 1) * w + x] && q.k[(y + 1) * w + x]))) add.push(x, y);
    q.obj(0, false);
    for (let i = 0; i < add.length; i += 2) q.put(add[i], add[i + 1], K.inkW);
    return q.trim();
  }
  function y0ok() { return true; }
  // Damaged: burnt patches on the building (not the plate), 1–2 smoke columns (see-through grey).
  function damaged(p, n) {
    const w = p.w, h = p.h, q = new X.Pix(w, h + 14);
    q.ax = p.ax; q.ay = p.ay + 14;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y + 14) * w + x; q.d[j] = p.d[i]; q.id[j] = p.id[i]; q.k[j] = p.k[i]; }
    const plateBottom = h - 1, char = C('#271e1f');
    let top = h;
    for (let y = 0; y < h && top === h; y++) for (let x = 0; x < w; x++) if (p.d[y * w + x]) { top = y; break; }
    const bodyBottom = h - Math.round(G.PIX_VIEW.grid ? w * 0.3 : w * G.PIX_VIEW.gy / 4) + 2;
    for (let y = top; y < bodyBottom; y++) for (let x = 0; x < w; x++) {
      const j = (y + 14) * w + x, v = q.d[j];
      if (!v || !q.k[j] || (v >>> 24) !== 255) continue;
      const r = hash(x >> 1, y >> 1, 171);
      if (r < 0.14) q.d[j] = X.darker(X.darker(v));
      else if (r < 0.19) q.d[j] = char;
    }
    // smoke: a column of puffs rising out of the roof, joined (each overlaps the one below),
    // dark and dense at the bottom, lighter and thinner going up, drifting a little to the right;
    // a few pixels of fire where it leaves the roof. (28.11.2026; before the puffs started above
    // the roof with gaps between them and looked like grey ghosts floating over the building.)
    const SM = [X.pack(61, 69, 82, 225), X.pack(91, 98, 110, 200), X.pack(116, 124, 137, 170), X.pack(137, 141, 149, 130)];
    const FIRE = [C('#d1be6d'), C('#cc8738'), C('#9d303c')];
    const seeds = n > 1 ? [0.35, 0.68] : [0.5];
    for (const f of seeds) {
      const sx = Math.round(w * f);
      let sy = h; for (let y = 0; y < h; y++) if (p.d[y * w + sx] && p.k[y * w + sx]) { sy = y; break; }
      sy += 14 + 1;                                         // into the roof by a pixel
      q.obj(0, false);
      for (let k = 6; k >= 0; k--) {                        // top first, so the denser lower puffs lie over it
        const r = 1.3 + k * 0.42, cx = sx + 0.5 + k * 0.55 + Math.sin(k * 1.7) * 0.6, cy = sy - k * 2.1;
        const tone = Math.min(3, Math.floor(k / 2));
        for (let yy = Math.floor(cy - r); yy <= cy + r; yy++) for (let xx = Math.floor(cx - r); xx <= cx + r; xx++) {
          const dx = xx + 0.5 - cx, dy = yy + 0.5 - cy;
          if (dx * dx + dy * dy > r * r || yy < 0) continue;
          const cur = q.get(xx, yy);
          if (cur && (cur >>> 24) === 255) continue;          // never over the building
          q.put(xx, yy, SM[Math.max(0, Math.min(3, tone + (dx + dy < -0.8 ? 1 : 0)))]);
        }
      }
      q.obj(0, false);
      q.put(sx, sy, FIRE[1]); q.put(sx + 1, sy, FIRE[2]); q.put(sx, sy - 1, FIRE[0]);
      if (n > 1) { q.put(sx - 1, sy, FIRE[1]); q.put(sx + 1, sy - 1, FIRE[1]); }
    }
    void plateBottom;
    return q.trim();
  }

  // ---------------------------------------------------------------- ships drawn here
  // Foam as on the ships of the sheet: muted light blue pixels hugging the hull where it meets the
  // water (the lower part of the outline, round both ends), a little spray at the bow, a short
  // wake behind the stern. bow: 'r' (upper right) or 'l'.
  function foam(p, bow) {
    const w = p.w, h = p.h, d = p.d, F = [C('#7692ac'), C('#88a7c3'), C('#a1bdd7')], SP = C('#cbd0d3');
    const low = new Int16Array(w).fill(-1);
    for (let x = 0; x < w; x++) for (let y = h - 1; y >= 0; y--) if (d[y * w + x]) { low[x] = y; break; }
    let x0 = -1, x1 = -1;
    for (let x = 0; x < w; x++) if (low[x] >= 0) { if (x0 < 0) x0 = x; x1 = x; }
    const put = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (d[y * w + x]) continue;
      const n = (x > 0 && d[y * w + x - 1]) || (x + 1 < w && d[y * w + x + 1]) || (y > 0 && d[(y - 1) * w + x]);
      if (!n) continue;
      const lx = low[x] >= 0 ? low[x] : (x < x0 ? low[x0] : low[x1]);
      if (y < lx - 2) continue;                                 // only near the water line
      const r = hash(x, y, 91);
      if (r < 0.15) continue;                                   // gaps
      put.push(x, y, r < 0.6 ? F[0] : r < 0.9 ? F[1] : F[2]);
    }
    p.obj(0, false);
    for (let i = 0; i < put.length; i += 3) p.put(put[i], put[i + 1], put[i + 2]);
    const sgn = bow === 'l' ? -1 : 1, bx = bow === 'l' ? x0 : x1, by = low[bx];
    for (const [dx, dy, c] of [[1, 0, SP], [2, 1, F[2]], [1, -1, F[1]], [3, 0, F[1]]]) if (!p.get(bx + sgn * dx, by + dy)) p.put(bx + sgn * dx, by + dy, c);
    const sx = bow === 'l' ? x1 : x0, sy = low[sx];
    for (const [dx, dy, c] of [[2, 0, F[1]], [3, 1, F[0]], [5, 0, F[0]], [4, -1, F[1]], [7, 1, F[0]]]) if (!p.get(sx - sgn * dx, sy + dy)) p.put(sx - sgn * dx, sy + dy, c);
  }
  // Landing craft (UT.TRANSPORT): lies at a slant like the destroyer, bow to the upper right. A
  // boxy grey green hull with a visible side wall, the bow ramp standing up at the front, 6
  // soldiers with green helmets (2 × 2) in the well deck, the wheelhouse aft with the flag, a
  // stripe in player colour along the rail.
  function boat() {
    const p = new X.Pix(80, 70), iso = new X.Iso(p, 34, 46);
    const L = 15, W = 5.6, hh = 5, fz = hh - 2.5;              // length, beam, side wall, floor of the well
    const u = [-0.164, -0.986], v = [0.986, -0.164];         // along the hull (bow up right), across
    const P = (a, b) => [a * u[0] + b * v[0], a * u[1] + b * v[1]];
    const U = (k) => [u[0] * k, u[1] * k], V = (k) => [v[0] * k, v[1] * k];
    const H0 = C('#82978d'), H1 = C('#6a797d'), H2 = C('#536753'), H3 = C('#456957'), H4 = C('#305234'), H5 = C('#344c1b');
    const FL = C('#3d4552'), FL2 = C('#33465b');
    const bowAt = L - 1.3, rim = 0.6;
    // the well: floor, the far inner wall
    iso.p.obj(1);
    iso.face([...P(rim, rim), fz], [...U(bowAt - rim), 0], [...V(W - 2 * rim), 0], false, (a, b, px, py) => (Math.floor(a * (bowAt - rim)) % 2 === 0 ? FL2 : FL));
    iso.face([...P(rim, rim), fz], [...U(bowAt - rim), 0], [0, 0, hh - fz], false, wear(H4, 0.08, 93));
    // bow ramp: a tall plate across the front; its inner face (towards the stern) is lit, with ribs
    iso.obox(P(bowAt, 0), U(1.3), V(W), 0, hh + 3.5, {
      l: wear((s, t, side) => (side === 'u-' ? (t > hh + 2.5 ? K.st0 : Math.floor(t) % 2 === 0 ? K.st3 : K.st2) : K.st2), 0.05, 94), r: (s, t) => (t < 2 ? K.st4 : K.st3),
      t: K.st1, hi: K.st0, lo: K.st4, k: 1
    });
    // wheelhouse aft, on the floor of the well
    const wt = hh - fz + 7;
    iso.obox(P(1.2, 1.3), U(2.6), V(W - 2.6), fz, wt, {
      l: (s, t) => (t > wt - 4 && t < wt - 2 && s > 0.5 ? (Math.floor(s * 2) % 2 ? K.gl3 : K.gl4) : t >= wt - 1 ? K.wh1 : K.wh0),
      r: (s, t) => (t > wt - 4 && t < wt - 2 && s > 0.5 && s < 2.2 ? K.gl4 : K.wh3),
      t: K.wh1, hi: K.knob, lo: K.wh4, k: 1
    });
    // the hull: side walls and the rim around the well
    iso.obox([0, 0], U(L), V(W), 0, hh, {
      l: wear((s, t) => (t >= hh - 1 ? H1 : H2), 0.06, 95),
      r: wear((s, t, side) => (t >= hh - 1.5 && t < hh - 0.5 ? PC2 : t >= hh - 0.5 ? H2 : t < 2 ? H4 : H3), 0.06, 96),
      lo: H5, hi: H0, k: 1,
      t: (a, b) => (a < rim || b < rim || b > W - rim || a > bowAt ? H1 : 0)
    });
    // soldiers: a green helmet (2 × 2 with its light side), the face below, shoulders
    const SOL = ['hg', 'hg', 'fk', 'oo'], map = { h: C('#5a8662'), g: C('#448549'), f: C('#bc845c'), k: C('#875f47'), o: C('#4f4f34') };
    for (const [a, b] of [[5.6, 1.8], [6, 3.9], [8.1, 1.8], [8.5, 3.9], [10.6, 1.8], [11, 3.9]]) {
      const [x, y] = P(a, b), [px, py] = iso.at(x, y, fz + 0.5);
      iso.stamp(px, py, SOL, map, 1);
    }
    // mast on the wheelhouse, flag on top
    const [mx, my] = P(2.5, 2.3);
    const [qx, qy] = iso.at(mx, my, hh + 7);
    iso.stamp(qx, qy, ['p', 'p'], { p: K.pole }, 1, false);
    flag(iso, mx, my, hh + 9);
    p.finish();
    foam(p, 'r');
    const q = p.trim();
    q.ax = Math.round(q.w / 2); q.ay = q.h - 2;
    return q;
  }

  G.PixArt = { city, cottage, factory, port, defense, sam0, sam1, radar, airfield, cloak, silo, building, boat, foam, wear, concrete, missile, dish, lattice, jet, JETP, MISSILE, stage, cstage, CLEV, stageOf, block, tower, hall, chimney, tank, crate, lamp, road, K, flag, house, tree, windows, bricks, tiles };
})();
