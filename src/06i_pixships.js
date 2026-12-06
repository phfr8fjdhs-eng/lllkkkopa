// Pixel style, ships seen from above (29.11.2026, doku/stil.md «Schiffe von oben»).
//
// With the steeper view (G.PIX_VIEW) a ship has to point where it sails: seen from above, a hull
// lying at one fixed slant looks as if it went sideways. So every ship is built here from a few
// shapes for each of 8 directions (0 east, then clockwise, as the planes): a hull with a pointed
// bow (its side walls where they face the viewer, the deck on top), superstructures as boxes
// turned with the hull, turrets, masts, domes, the player colour as accents (warships) or as flag
// and rail stripe (merchants), and on the water a ring of foam, a short wake and a soft shadow.
// Same palette, same light from the upper left, same outline as everything else. The reference
// picture (docs/assets/vorbild2.jpg) gives the colours and the details; its 8 cut out ships stay on
// the test page as the comparison. Nothing here touches the game.
(function () {
  'use strict';
  const G = globalThis.G, X = G.Pixel, A = G.PixArt, C = X.C, hash = X.hash, K = A.K;
  const PC1 = X.PC1, PC2 = X.PC2, PC3 = X.PC3, PC4 = X.PC4;
  const PV = G.PIX_VIEW;
  const OUTC = C('#16273b'), OUTW = C('#2e2118');
  const FOAM = [C('#7692ac'), C('#88a7c3'), C('#a1bdd7'), C('#cbd0d3')];
  const SHADOW = X.pack(0, 0, 0, Math.round(G.PIX_STYLE.shade * 255));   // one shadow strength for everything (G.PIX_STYLE)
  // the water line (plan «Songs of Conquest»): the lowest row of the hull lies under see-through
  // water, the outline below it too, so the ship sits in the water instead of on it
  const WL = [X.pack(0x88, 0xa7, 0xc3, 170), X.pack(0x76, 0x92, 0xac, 120)];

  // materials (palette only)
  const RED = { side: C('#7d363c'), shade: C('#663d3e'), low: C('#4c1d23'), deck: C('#59342f'), deck2: C('#49292d'), rim: C('#8a4544') };
  const GREY = { side: C('#6c707e'), shade: C('#5b5f6c'), low: C('#3d4552'), deck: C('#747c89'), deck2: C('#6c707e'), rim: C('#898d95') };
  const DARK = { side: C('#3d4552'), shade: C('#2c303d'), low: C('#20283a'), deck: C('#4f515e'), deck2: C('#3d4552'), rim: C('#5b5f6c') };
  const WOOD = [C('#aa9976'), C('#8f7b73')];
  const WHITE = { l: C('#cbd0d3'), r: C('#a4acb1'), t: C('#edeef4'), hi: C('#f2f4fe'), lo: C('#7f8a95') };
  const STEEL = { l: C('#898d95'), r: C('#6c707e'), t: C('#a4acb1'), hi: C('#b1bdd0'), lo: C('#5b5f6c') };

  // the frame of one direction: unit vectors along (u, bow forward) and across (v, to starboard)
  // in world x, y; with gy = 2 the ground is a similarity, so a ship keeps its length in every direction
  function frame(dir) {
    const a = dir * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    let ux = PV.grid ? c : (c + s * 2 / PV.gy) / 4, uy = PV.grid ? s : (s * 2 / PV.gy - c) / 4;   // round 4: the screen's directions are the world's
    const n = Math.hypot(ux, uy); ux /= n; uy /= n;
    return { u: [ux, uy], v: [-uy, ux] };
  }
  // A ship's picture for one direction. d: its design (below). Returns a Pix, anchored on its middle.
  function build(d, dir) {
    const F = frame(dir), u = F.u, v = F.v, L = d.L, W = d.W, h = d.h;
    const S = Math.ceil(L * 3.2 + 30), p = new X.Pix(S, S), iso = new X.Iso(p, S / 2, S / 2);
    const P = (s, t) => [s * u[0] + t * v[0], s * u[1] + t * v[1]];
    const U = (k) => [u[0] * k, u[1] * k], V = (k) => [v[0] * k, v[1] * k];
    // the outline of the hull, local (s along, t across), bow at +L/2
    const poly = hullPoly(d);
    const M = d.mat;
    // side walls: every edge that faces the viewer, lit or shaded by which way it faces
    p.obj(d.k || 1);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const A0 = P(a[0], a[1]), B0 = P(b[0], b[1]);
      const ex = B0[0] - A0[0], ey = B0[1] - A0[1], len = Math.hypot(ex, ey);
      if (len < 1e-6) continue;
      let nx = ey / len, ny = -ex / len;                   // outward: away from the middle of the hull
      if (nx * (A0[0] + B0[0]) + ny * (A0[1] + B0[1]) < 0) { nx = -nx; ny = -ny; }
      if (!X.Iso.facing(nx, ny)) continue;
      const lit = X.Iso.lit(nx, ny);
      iso.face([A0[0], A0[1], 0], [ex, ey, 0], [0, 0, h], false, (s2, t2) => (t2 * h < 1.6 ? M.low : d.stripe && t2 * h >= h - 1.2 && t2 * h < h - 0.4 ? PC2 : lit ? M.side : M.shade));
    }
    // the deck: every pixel whose point on the deck plane lies inside the hull
    deck(iso, poly, u, v, h, (s, t, px, py, e) => d.deck(s, t, px, py, e, M));
    // what stands on deck
    if (d.top) d.top({ iso, P, U, V, u, v, h, L, W, dir });
    p.finish();
    water(p, iso, poly, u, v, d, F);
    const q = p.trim();
    return q;
  }
  // hull outline: stern square with cut corners, sides straight, the bow pointed over bowLen
  function hullPoly(d) {
    const L = d.L, W = d.W, b = d.bow || L * 0.22, r = d.stern === undefined ? 0.5 : d.stern, hw = W / 2;
    if (d.round) {                                          // a submarine: rounded at both ends, the bow fuller
      const pts = [];
      for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i * Math.PI / 12; pts.push([L / 2 - hw * 1.6 + Math.cos(a) * hw * 1.6, Math.sin(a) * hw]); }
      for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i * Math.PI / 12; pts.push([-L / 2 + hw + Math.cos(a) * hw, Math.sin(a) * hw]); }
      return pts;
    }
    return [[-L / 2, -hw + r], [-L / 2 + r, -hw], [L / 2 - b, -hw], [L / 2 - b * 0.35, -hw * 0.55], [L / 2, 0], [L / 2 - b * 0.35, hw * 0.55], [L / 2 - b, hw], [-L / 2 + r, hw], [-L / 2, hw - r]];
  }
  function inPoly(s, t, P) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [si, ti] = P[i], [sj, tj] = P[j];
      if ((ti > t) !== (tj > t) && s < (sj - si) * (t - ti) / (tj - ti) + si) c = !c;
    }
    return c;
  }
  // distance from (s, t) to the polygon's edge (for the rail)
  function edgeDist(s, t, P) {
    let m = 1e9;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, ay] = P[j], [bx, by] = P[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const k = Math.max(0, Math.min(1, ((s - ax) * dx + (t - ay) * dy) / l2)), ex = ax + dx * k - s, ey = ay + dy * k - t;
      m = Math.min(m, ex * ex + ey * ey);
    }
    return Math.sqrt(m);
  }
  // fill the deck plane at height h: screen pixel → world point → local (s, t)
  function deck(iso, poly, u, v, h, tex) {
    const p = iso.p;
    let r = 0;
    for (const q of poly) r = Math.max(r, Math.hypot(q[0], q[1]));
    const R = Math.ceil(r * (PV.grid ? PV.s : 2 * Math.SQRT2) + 2), cy = iso.oy - PV.gz * h;
    for (let py = Math.floor(cy - R); py <= cy + R; py++) for (let px = Math.floor(iso.ox - R); px <= iso.ox + R; px++) {
      const w = iso.world(px + 0.5, py + 0.5, h), x = w[0], y = w[1], s = x * u[0] + y * u[1], t = x * v[0] + y * v[1];
      if (!inPoly(s, t, poly)) continue;
      const c = tex(s, t, px, py, edgeDist(s, t, poly));
      if (c) p.put(px, py, c);
    }
  }
  // on the water (after the outline, only on empty pixels): a soft shadow to the lower right, a ring
  // of foam where the hull meets the water, a short wake behind the stern
  function water(p, iso, poly, u, v, d, F) {
    const w = p.w, hh = p.h, add = [];
    const at = (s, t) => { const x = s * u[0] + t * v[0], y = s * u[1] + t * v[1]; return [Math.round(iso.sx(x, y)), Math.round(iso.sy(x, y, 0))]; };
    p.obj(0, false);
    // shadow: the hull's own pixels moved 2 to the right and 2 down, where nothing is
    const src = [];
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (p.d[y * w + x] && p.k[y * w + x]) src.push(x, y);
    for (let i = 0; i < src.length; i += 2) { const x = src[i] + 2, y = src[i + 1] + 2; if (x < w && y < hh && !p.d[y * w + x]) add.push(x, y, SHADOW); }
    // foam: the outline at the water line, a little out, with gaps
    for (let i = 0; i < 160; i++) {
      const k = i / 160, a = k * Math.PI * 2, q = poly[Math.floor(k * poly.length)], q2 = poly[(Math.floor(k * poly.length) + 1) % poly.length];
      const f = k * poly.length - Math.floor(k * poly.length), s = q[0] + (q2[0] - q[0]) * f, t = q[1] + (q2[1] - q[1]) * f;
      const [x, y] = at(s * 1.04 + Math.sign(s) * 0.25, t * 1.15 + Math.sign(t) * 0.25);
      if (hash(x, y, 301) < 0.08) continue;   // round 2: a fuller, lighter rim of foam
      add.push(x, y, FOAM[hash(x, y, 302) < 0.5 ? 2 : 3]);
      void a;
    }
    // bow spray, wake behind the stern
    const [bx, by] = at(d.L / 2 + 0.6, 0);
    add.push(bx, by, FOAM[3]);
    for (let k = 1; k <= 14; k++) {   // round 2: twice as long
      const s = -d.L / 2 - k * 0.55, spread = d.W * 0.18 + k * 0.12;   // the wake opens behind the stern
      for (const t of [-spread, spread]) { const [x, y] = at(s, t); if (hash(x, y, 303) < (k < 8 ? 0.8 : 0.5)) add.push(x, y, FOAM[k < 4 ? 3 : k < 7 ? 2 : k < 10 ? 1 : 0]); }
      if (k < 6) { const [x, y] = at(s, 0); if (hash(x, y, 304) < 0.6) add.push(x, y, FOAM[1]); }   // the churned water right behind
    }
    for (let i = 0; i < add.length; i += 3) {
      const x = add[i], y = add[i + 1];
      if (x < 0 || y < 0 || x >= w || y >= hh || p.d[y * w + x]) continue;
      p.put(x, y, add[i + 2]);
    }
    // the water line: the hull's lowest row (M.low) and the outline right under it go see-through
    const M = d.mat, lowSet = [];
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (p.d[y * w + x] === M.low) lowSet.push(y * w + x);
    for (const i of lowSet) {
      p.d[i] = WL[0];
      for (let k = 1; k <= 2; k++) { const j = i + k * w; if (j < w * hh && (p.d[j] === OUTC || p.d[j] === OUTW)) p.d[j] = WL[1]; }
    }
  }

  // ---------------------------------------------------------------- deck patterns
  const deckPlain = (rail) => (s, t, px, py, e, M) => (e < 0.38 ? (rail ? PC2 : M.rim) : ((Math.floor(s * 1.4) + (px & 1)) % 7 === 0 ? M.deck2 : M.deck));
  const deckWood = (s, t, px, py, e, M) => (e < 0.38 ? M.rim : (Math.floor(t * 2.6) % 2 ? WOOD[0] : WOOD[1]));
  const deckFlight = (s, t, px, py, e, M) => {
    if (e < 0.3) return PC2;                                  // the deck edge in player colour (as in the reference)
    if (Math.abs(t - 0.6) < 0.12 && Math.floor(s * 1.2) % 3 !== 0) return C('#cbd0d3');   // centre line
    if (Math.abs(t - 0.6) > 2.2 && Math.abs(t - 0.6) < 2.4) return C('#a4acb1');       // edge lines
    return (px + py) % 9 === 0 ? C('#4f515e') : C('#5b5f6c');
  };

  // ---------------------------------------------------------------- what stands on deck
  function box(o, s, t, l, w, z, h, m) {
    const O = o.P(s - l / 2, t - w / 2);
    o.iso.obox(O, o.U(l), o.V(w), z, h, { l: m.l, r: m.r, t: m.t, hi: m.hi, lo: m.lo, k: 1 });
  }
  function turret(o, s, t, r, z, barrels, cap) {
    const c = o.P(s, t), e = o.P(s + r + 2.2, t);
    o.iso.p.obj(1);
    for (let b = 0; b < barrels; b++) {
      const dt = (b - (barrels - 1) / 2) * 0.45, a = o.P(s, t + dt), f = o.P(s + r + 2.2, t + dt);
      o.iso.line([a[0], a[1], z + 1.2], [f[0], f[1], z + 1.2], C('#3d4552'), 1);
    }
    o.iso.cyl(c[0], c[1], z, r, 2.2, { ramp: [C('#898d95'), C('#747c89'), C('#5b626e'), C('#3d4552')], top: cap ? (n, w2) => (w2 < 0.5 ? PC1 : PC2) : C('#898d95'), rim: cap ? PC1 : C('#a4acb1'), k: 1 });
    void e;
  }
  function mast(o, s, t, z, hgt) { const a = o.P(s, t); o.iso.line([a[0], a[1], z], [a[0], a[1], z + hgt], C('#3d4552'), 1); return [a[0], a[1], z + hgt]; }
  function containers(o, s0, s1, t0, t1, z) {
    for (let s = s0; s < s1 - 0.2; s += 1.45) for (let t = t0; t < t1 - 0.2; t += 1.05) {
      const c = K.cnt[Math.floor(hash(Math.round(s * 7), Math.round(t * 7), 311) * 5)], d = X.darker(c);
      const n = 1 + Math.floor(hash(Math.round(s * 5), Math.round(t * 5), 312) * 2);
      box(o, s + 0.65, t + 0.48, 1.35, 0.95, z, n * 1.3, { l: c, r: d, t: X.lighter(c), hi: X.lighter(X.lighter(c)), lo: X.darker(d) });
    }
  }

  // ---------------------------------------------------------------- the ships
  // L, W: length and beam in world units (one unit is 2.8 pixels from above), h: side wall height
  const DESIGNS = {
    boat: {
      // round 10, block 4 (point 17): hull and deck in the owner's colour, a light rim round the
      // deck, so the boat is seen on any water (before olive green, the colour only a stripe)
      L: 8, W: 3.4, h: 2.4, bow: 0.6, stern: 0.4, mat: { side: PC2, shade: PC3, low: PC4, deck: PC1, deck2: PC2, rim: C('#cbd0d3') },
      deck: (s, t, px, py, e, M) => (e < 0.45 ? (s > 3.2 ? C('#edeef4') : M.rim) : Math.floor(s * 1.2) % 3 === 0 ? M.deck2 : M.deck),
      top: (o) => {
        box(o, -2.6, 0, 2, 2, o.h, 2.6, WHITE);                       // wheelhouse aft
        o.iso.p.obj(1);
        const SOL = [C('#5a8662'), C('#448549')];
        for (const [s, t] of [[-0.6, -0.7], [-0.6, 0.7], [1, -0.7], [1, 0.7], [2.5, -0.7], [2.5, 0.7]]) {   // helmets, 2 × 2
          const c = o.P(s, t), [x, y] = o.iso.at(c[0], c[1], o.h - 0.5);
          o.iso.p.put(x, y, SOL[0]); o.iso.p.put(x + 1, y, SOL[1]); o.iso.p.put(x, y + 1, SOL[1]); o.iso.p.put(x + 1, y + 1, C('#344c1b'));
        }
        const f = o.P(-2.6, 0); A.flag(o.iso, f[0], f[1], o.h + 2.6);
      }
    },
    trade0: {
      L: 13, W: 3.6, h: 2.4, mat: RED, deck: deckPlain(true),
      top: (o) => {
        box(o, -4.6, 0, 2.2, 2.6, o.h, 3, WHITE);
        for (const s of [-1.5, 0.8, 3]) box(o, s, 0, 1.6, 2, o.h, 1.2, { l: C('#a27544'), r: C('#774f31'), t: C('#c4a76a'), hi: C('#dbc67a'), lo: C('#59342f') });
        const f = o.P(-4.6, 0); A.flag(o.iso, f[0], f[1], o.h + 3);
      }
    },
    trade1: {
      L: 16, W: 4.2, h: 2.6, mat: RED, deck: deckPlain(true),
      top: (o) => {
        box(o, -6, 0, 2.6, 3, o.h, 3.6, WHITE);
        for (const s of [-2.6, 0, 2.6]) box(o, s, 0, 2, 2.8, o.h, 0.8, { l: C('#747c89'), r: C('#5b626e'), t: C('#898d95'), hi: C('#a4acb1'), lo: C('#3d4552') });   // hatch covers
        for (const s of [-1.3, 1.3]) mast(o, s, 1.6, o.h, 4);
        const f = o.P(-6, 0); A.flag(o.iso, f[0], f[1], o.h + 3.6);
      }
    },
    trade2: {
      L: 20, W: 5, h: 2.8, mat: RED, deck: deckPlain(true),
      top: (o) => {
        containers(o, -6.2, 6.5, -2.1, 2.1, o.h);
        box(o, -8.2, 0, 2.4, 4.2, o.h, 5, WHITE);
        mast(o, 8.2, 0, o.h, 3);
        const f = o.P(-8.2, 0); A.flag(o.iso, f[0], f[1], o.h + 5);
      }
    },
    war0: {                                                   // destroyer
      L: 17, W: 3.6, h: 2.6, mat: GREY, deck: deckPlain(false),
      top: (o) => {
        turret(o, 5, 0, 0.9, o.h, 1, true);
        box(o, 1.6, 0, 3, 2.4, o.h, 3.4, STEEL);                     // bridge
        box(o, -1.4, 0, 2.6, 2, o.h, 2.6, STEEL);
        mast(o, 1, 0, o.h + 3.4, 4);
        const r = o.P(1, 0); o.iso.ball(r[0], r[1], o.h + 7.6, 1, [PC1, PC2, PC3, PC4], null, 1);
        box(o, -3.6, 0, 1.2, 1.2, o.h, 3.4, { l: C('#5b626e'), r: C('#3d4552'), t: C('#20283a'), hi: C('#747c89'), lo: C('#2c303d') });   // funnel
        box(o, -6.4, 0, 2.6, 2.6, o.h, 0.4, { l: GREY.deck, r: GREY.shade, t: (s, t) => (Math.abs(s - 1.3) < 0.3 || (Math.abs(t - 1.3) < 0.3 && Math.abs(s - 1.3) < 0.9) ? C('#cbd0d3') : C('#6c707e')), k: 1 });   // helipad
      }
    },
    war1: {                                                   // battleship
      L: 25, W: 5.4, h: 3, bow: 6, mat: GREY, deck: deckWood,
      top: (o) => {
        turret(o, 8, 0, 1.4, o.h, 3, true);
        turret(o, 5, 0, 1.4, o.h + 0.6, 3, true);
        box(o, 0.6, 0, 5, 3.4, o.h, 3, STEEL);
        box(o, 1.2, 0, 3, 2.6, o.h + 3, 3, STEEL);
        box(o, 1.6, 0, 1.6, 1.6, o.h + 6, 2.6, STEEL);
        box(o, -2.6, 0, 1.6, 1.6, o.h + 3, 3, { l: C('#5b626e'), r: C('#3d4552'), t: C('#20283a'), hi: C('#747c89'), lo: C('#2c303d') });
        mast(o, 1.6, 0, o.h + 8.6, 4);
        const z = o.h; o.iso.p.obj(1);
        for (const [s, t] of [[-0.5, -2.1], [-0.5, 2.1], [3, -2.1], [3, 2.1]]) { const c = o.P(s, t); o.iso.ball(c[0], c[1], z + 1, 1, [PC1, PC2, PC3, PC4], null, 1); }   // secondary guns
        turret(o, -7, 0, 1.4, o.h, 3, true);
      }
    },
    war2: {                                                   // submarine
      L: 15, W: 2.2, h: 1.4, round: true, mat: DARK,
      deck: (s, t, px, py, e, M) => (Math.abs(t) < 0.18 ? PC2 : e < 0.3 ? M.rim : M.deck),
      top: (o) => {
        box(o, 2, 0, 2.4, 1, o.h, 2.6, { l: PC2, r: PC3, t: C('#3d4552'), hi: PC1, lo: C('#20283a') });   // the sail in player colour, as in the reference
        mast(o, 2.4, 0, o.h + 2.6, 1.8);
      }
    },
    war3: {                                                   // carrier: a wide flight deck over the hull
      L: 34, W: 8, h: 3.2, bow: 5, stern: 1, mat: GREY, deck: deckFlight,
      top: (o) => {
        box(o, 2, 3, 6, 1.8, o.h, 4, STEEL);                          // the island on the starboard side
        box(o, 2.6, 3, 3, 1.4, o.h + 4, 2.4, { l: PC2, r: PC3, t: STEEL.t, hi: PC1, lo: PC4 });
        mast(o, 2.6, 3, o.h + 6.4, 3);
        o.iso.p.obj(1);
        const JET = [C('#a4acb1'), C('#7f8a95'), C('#5b626e')];
        for (const [s, t] of [[-9, -2], [-6, -2], [-3, -2.4], [7, -1.6], [10, -1.6], [-12, 1.4]]) {   // parked jets: a small arrow, nose forward
          const c = o.P(s, t);
          for (const [ds, dt, k] of [[0, 0, 1], [0.4, 0, 0], [0.8, 0, 0], [-0.4, 0, 1], [-0.2, -0.5, 1], [-0.2, 0.5, 1], [-0.8, -0.3, 2], [-0.8, 0.3, 2]]) {
            const q = o.P(s + ds, t + dt), [x, y] = o.iso.at(q[0], q[1], o.h + 0.2);
            o.iso.p.put(x, y, JET[k]);
          }
          void c;
        }
      }
    },
    war4: {                                                   // defence ship: a destroyer with launch boxes and a dome
      L: 17, W: 3.6, h: 2.6, mat: GREY, deck: deckPlain(false),
      top: (o) => {
        for (const s of [5, -5.4]) box(o, s, 0, 2.2, 2.2, o.h, 1.2, { l: C('#747c89'), r: C('#5b626e'), lo: C('#3d4552'), hi: C('#a4acb1'), t: (a, b) => (a % 0.73 < 0.2 || b % 0.73 < 0.2 ? C('#2c303d') : ((Math.floor(a / 0.73) + Math.floor(b / 0.73)) % 2 ? PC2 : PC1)) });
        box(o, 1.4, 0, 3, 2.4, o.h, 3.4, STEEL);
        box(o, -1.8, 0, 2.2, 2, o.h, 2.4, STEEL);
        const d = o.P(1.4, 0); o.iso.ball(d[0], d[1], o.h + 4.6, 1.5, [C('#edeef4'), C('#cbd0d3'), C('#a4acb1'), C('#7f8a95')], C('#f2f4fe'), 1);
        mast(o, -1.8, 0, o.h + 2.4, 3);
      }
    },
    war5: {                                                   // radar ship: a big dome and dishes, all in player colour
      L: 15, W: 4.4, h: 2.6, mat: GREY, deck: deckPlain(false),
      top: (o) => {
        box(o, -1, 0, 6, 3, o.h, 2.2, STEEL);
        const c = o.P(1, 0); o.iso.ball(c[0], c[1], o.h + 5, 2.6, [PC1, PC2, PC3, PC4], PC1, 1);
        for (const [s, t] of [[-3, -1.2], [-3, 1.2], [4.5, 0]]) { const q = o.P(s, t); o.iso.ball(q[0], q[1], o.h + 3, 1.1, [PC1, PC2, PC3, PC4], null, 1); }
      }
    }
  };
  // the picture of a kind ('boat', 'trade0' … 'war5') in direction dir (0–7)
  function ship(kind, dir) { return build(DESIGNS[kind] || DESIGNS.war0, dir || 0); }

  G.PixShips = { ship, DESIGNS, frame };
})();
