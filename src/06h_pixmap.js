// The map in the pixel style (plan «Karte mit Höhenkurven», doku/stil.md, section «Karte»), only
// for the pixel version: the classic game, «Langes Spiel», «Rohstoffe» and the campaign keep the
// map of View.color and src/06b_gl.js (CLAUDE.md, «Feste Regeln»). Here: the ground rises in
// terraces with a light upper and a dark lower edge (contour lines every 250 m, stronger every
// 1000 m), the colour follows the height (hills olive, rock grey brown), snow lies on top with a
// ragged rim, forests are canopies of round crowns, the water gets darker away from the coast.
//
// Display only: nothing here touches the game. Everything comes from the position (a hash of the
// art pixel or of the tile), never from chance or time, so the same place looks the same in every
// frame. Each art pixel is worked out on its own from a few samples around it, as the graphics card
// will do it (src/06b_gl.js); the JavaScript here is the reference and the fallback without a card.
//
// Coordinates: one art pixel is 1/K of a tile; art pixel (ax, ay) covers the tiles
// [ax / K, (ax + 1) / K) and so on. K depends on the zoom (5 in the sample picture).
(function (G) {
  'use strict';
  const hex = function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };

  // All fixed numbers of the map picture in one place.
  const P = G.PIXMAP = {
    // relief: light from the upper left (north-west), a bit from above
    light: [-1, -1, 1.3],
    tilt: 0.03,                 // metres per tile of slope → tilt of the surface (0.09 per art pixel at K = 5)
    steps: 7, lo: 0.6, hi: 1.28, // brightness rounded to sevenths, kept within lo..hi
    flat: 0.3, reliefFrom: 150, reliefTo: 1000,   // relief strength: 0.12 in the lowlands, full from 1350 m
    // contour lines: every 250 m (from 300 m up) fine, every 1000 m strong with a shadow below right
    minor: { step: 250, from: 300, light: 1.08, dark: 0.82 },
    major: { step: 1000, from: 0, light: 1, dark: 0.88, drop: 1 },   // 1.12.2026: fine, no light edge (before 1.22 / 0.6 / 0.9)
    // colour by height: toward hill olive from 400 m, rock from 1300 m, lighter rock from 2000 m
    hyp: [{ from: 400, over: 900, k: 0.8, c: '#8e9071' }, { from: 1300, over: 900, k: 1, c: '#857868' }, { from: 2000, over: 600, k: 0.6, c: '#9b9290' }],
    stones: 0,                   // share of rock pixels with a small stone (only close up; round 10: none, calmer rock)
    // snow: where the mean temperature (as map.tempOf, with the smooth height) is at most snowT,
    // which puts the line in the Alps at about 2350 m (as in the sample), lower in the north,
    // higher in the tropics. That alone covered all of Tibet and Lapland, so the line also stays
    // at least snowRelief above the mean height of the land around (blocks of massTiles², sea
    // counts 0): on a high plateau or a cold lowland only the mountains standing out get snow.
    // The rim moves up and down with a fixed noise and lies 180 m lower in hollows.
    // valley: 0.03 m (round 6: the object had the key twice, the later 0.03 always won; kept, so the snow stays as it is drawn)
    snowT: -5.5, snowRelief: 500, massTiles: 16, snowCoarse: 170, snowFine: 25, valley: 0.03, hollow: 20,
    snow: ['#b1bdd0', '#dde5ee', '#f2f4fe'],   // shadow side, face, sunny side
    snowLines: ['#b1bdd0', '#9ccced'],          // contour lines on snow: fine, strong
    // round 11, block 4: the snow line lower by up to snowLeeMax on the shadow side and by up to
    // snowRidgeMax on ridges (metres per unit of the raw light and of the bend); 0 = round 10's noise
    snowLee: 420, snowLeeMax: 260, snowRidge: 1.2, snowRidgeMax: 220,
    fringe: 70, fringeShare: 0,                // single snow patches (2 × 2) on the rock up to 70 m below the line (round 10: none, before 0.18)
    // ground by cover (G.COVER): base tone; the forest is drawn over it; ice as snow
    // round 4: farmland in the green of the grass (its yellow green read as a yellow light over the seen land)
    // round 5: grass and farmland a calmer green (#6d8c46; the lighter one read as lime in the plains)
    ground: [null, '#6d8c46', '#6d8c46', '#7a9a4c', '#d1be6d', '#aa9976', '#dde5ee', '#5a8662'],
    window: 3,                   // cover smoothed by the majority in (2·3 + 1)² tiles
    // patterns, only close up and faint: grass tufts, fields on the grid of the buildings
    // (lots of fieldSize art pixels), dunes (light and dark arcs), moss on the tundra, cracks in
    // the ice, water holes in the swamp
    tuft: 0.006, tuftC: ['#86a85a', '#607436'],
    fieldSize: 14, fieldShare: 0.75, fieldC: ['#94a052', '#889c46', '#9d9e5e'],
    duneC: ['#dbc67a', '#c4a76a'], dunePeriod: 7,
    moss: 0.06, mossC: ['#8e9071', '#787146'],
    crack: '#b1bdd0', swampHole: 0.04, swampC: '#3a69a2',
    // forest: the forest tiles joined into areas (blur forestBlur tiles, cut at one half, open once,
    // drop areas under forestMin tiles), at the art pixels again blurred (B-spline) with a ragged
    // rim. On it round crowns, one per cell of clumpCell art pixels at a fixed place, the lower
    // right one in front; lit at the upper left (5 greens), each crown a shade lighter or darker
    // (crownTone), dark gaps where none reaches. The tree line lies at treeShare of the snow line
    // (Alps about 1850 m, as in the sample; the plan's «colder than 0 C» left no taiga at all),
    // the forest thinner over the treeFade below it.
    // round 5: calmer crowns, larger (cells of 6), the tones of neighbours closer, a clear lit and shaded half
    forestBlur: 1.4, forestMin: 15, forestRim: 0.12, clumpCell: 6, edgeShade: 0.72, crownTone: [0.96, 1, 1.04],
    treeShare: 0.79, treeFade: 150,
    // per kind: radii of the crowns, share of the cells with one, colours from the gap to the lit side
    woods: [
      { r: [3, 5], n: 0.95, c: ['#1f3f2c', '#2b5d46', '#3f7550', '#5a8662', '#86a85a'] },           // broadleaf
      { r: [3, 4], n: 1, c: ['#093f49', '#2b5d46', '#456957', '#38836f', '#82978d'], tall: 1 },   // taiga: darker, bluer, pointed
      { r: [4, 6], n: 0.9, c: ['#1f3f2c', '#305234', '#448549', '#609761', '#889c46'] }          // rain forest: rich, big, almost no gaps
    ],
    forest: '#2b5d46', forestFar: '#3f7550', forestLo: 0.75, forestHi: 1.15,
    // water: lighter near the coast; bounds in art pixels from the coast
    deep: [2, 6, 14, 28, 60], water: ['#6f9cc4', '#5a86ad', '#4a7298', '#3c6287', '#2f5476', '#20456f'],
    foam: '#d6e4ea', shore: 0.55,
    // rivers: the great ones (map.feat GREAT) 2 art pixels wide, long ones (riverMin tiles and
    // more in one piece) 1; close up 4 and 3, as in the sample; a shadow to the lower right. Small
    // ones only close up, a fine dark line.
    river: '#4f7fb0', riverShade: 0.8, riverMin: 60, brook: '#3c6287', riverBlur: 0.8, riverMin0: 0.1, riverPeak: 0.6, riverTop: 0.82,
    // detail by art pixels per tile: far (only the strong lines, calm forest, great rivers),
    // middle (relief, all lines, crowns, long rivers), close (stones, snow rim, patterns, brooks)
    far: 1.6, close: 4,
    // plan «Songs of Conquest» (1.12.2026, doku/pixel-auftrag.md): buildings stand on ground of
    // their own, the forest clears around them, the ground under them is flat. Radius of the ground
    // in art pixels of the full size, per kind (1 town, 2 factory, 3 port, 4 defence, 5 air
    // defence and radar, 6 airfield, 7 silo) and picture A to E; the rim frays by groundRim.
    groundR: [null, [13, 19, 24, 30, 38, 46], [14, 19, 23, 30, 39], [13, 19, 24, 30, 40], [12, 13, 20, 26, 34], [11, 12, 15, 22, 28], [10, 15, 20, 25, 33], [6, 10, 11, 14, 18]],
    groundRim: 3, clearing: 7, flatten: 5,
    // materials: trodden earth (towns A and B), paving (towns from C, ports), gravel (factory),
    // concrete with a rim (military), each in three tones; the quay where a port meets the water
    dirtC: ['#7a6448', '#96805c', '#b29c72'], paveC: ['#8f7b73', '#a49d99', '#b4ada6'], gravelC: ['#747c89', '#8e9071', '#a49d99'],
    // round 5: the town's lawns in the green of the land (review: lime plates)
    concC: ['#797c86', '#a4acb1', '#b1bdd0'], lawnC: ['#607436', '#6d8c46', '#7a9a4c'], rimC: '#5b626e', quayC: ['#5b626e', '#3d4552'],
    // beach: land up to beachW art pixels from the water (low and not frozen), wet sand at the water
    beachW: 3, beachMax: 60, sandC: ['#c4a76a', '#dbc67a', '#e2cf94'],
    // water near the coast in art pixels: foam, then shallow and its rim; small glints on the water
    foamW: 1, shallowW: [3, 6], shallowC: ['#5fa8b8', '#4b93a8'], glint: 0.006, glintC: '#a1bdd7',
    // the light and the shadow of the style rules (G.PIX_STYLE): every shadow darkens to 1 - shade
    shade: 0.3, snap: true, minorLines: false, shadowM: 70, ramp: [0.6, 0.7, 0.8, 0.9, 1.1, 1.2, 1.28],
    // fields (round 2): lots lotW × lotH art pixels (axis aligned, rows staggered), wheat, grassland,
    // ploughed, young green; hedges between, a tree in some corners; on farmland only near rivers (valley)
    fieldR: 16, lotW: 16, lotH: 11, lotC: ['#c4a76a', '#94a052', '#96805c', '#889c46'], hedgeC: ['#5a8662', '#456957', '#3f7550'],
    // round 10, block 4 (point 16): calmer mountains. The crags only in the broad ridges (crag2 0:
    // the fine one made the rock grainy), from calmFrom metres the light in three tones only
    // (shadow side calmLo, face 1, sunny side calmHi), no stones, no single snow patches
    crag: 110, crag2: 0, cragFrom: 500, cragOver: 1500, calmFrom: 1000, calmCut: 0.1, calmLo: 0.74, calmHi: 1.16,
    meadow: [0.42, -0.5], meadowC: ['#7a9a4c', '#607436']
  };
  if (G.PIX_STYLE) { P.light = G.PIX_STYLE.light; P.shade = G.PIX_STYLE.shade; P.edgeShade = 1 - G.PIX_STYLE.shade; }
  // Every colour of the picture is a colour of the one palette (G.PIX_PAL and G.PIX_PAL_MAP, src/assets/palette.js):
  // the shaded colour goes to the nearest one (a table of 32 × 32 × 32), so there are only steps, no blends.
  let SNAP = null;
  const snapTable = function () {
    if (SNAP) return SNAP;
    // the palette, and every colour of the map in its steps of light (P.ramp): the ramps of the
    // landscape, as a sprite has its darker and lighter neighbours
    const pal = (G.PIX_PAL || []).concat(G.PIX_PAL_MAP || []).map(function (h) { return hex(h); });
    for (const h of (G.PIX_PAL_MAP || [])) for (const f of P.ramp) { const c = hex(h); pal.push([Math.min(255, Math.round(c[0] * f)), Math.min(255, Math.round(c[1] * f)), Math.min(255, Math.round(c[2] * f))]); }
    SNAP = new Uint32Array(32768);
    for (let i = 0; i < 32768; i++) {
      const r = ((i >> 10) & 31) * 8 + 4, g = ((i >> 5) & 31) * 8 + 4, b = (i & 31) * 8 + 4;
      let best = 0, bd = 1e9;
      for (let k = 0; k < pal.length; k++) { const q = pal[k], d = (q[0] - r) * (q[0] - r) * 3 + (q[1] - g) * (q[1] - g) * 4 + (q[2] - b) * (q[2] - b) * 2; if (d < bd) { bd = d; best = k; } }
      const q = pal[best];
      SNAP[i] = (0xff000000 | (q[2] << 16) | (q[1] << 8) | q[0]) >>> 0;
    }
    return SNAP;
  };
  // ---------------------------------------------------------------- the plans of the buildings (round 4)
  // A building's plan, the same for the landscape (its ground: streets, pavements, squares, lawns,
  // car parks, yards, runway, src/06h_pixmap.js render) and the page (its picture: the houses and
  // towers standing on that ground, src/06d_pixart.js). In art pixels of the full size from the
  // middle of the building's tile, x to the right, y down, on the grid of the map: the streets run
  // across and down, as the fields, the roads and the rails outside (they leave a tile through its
  // middle, the roads beside them on the lower or right side, src/06_view.js roadShape).
  //   ground  [x0, y0, x1, y1, material], later over earlier (G.PM_MAT)
  //   b       [type, x0, y0, x1, y1, height, variant] (the picture's things: houses, blocks, towers ...)
  //   trees   [x, y]; cars [x, y, along x?]; R: how far it reaches
  // Only for the modern era; the medieval towns (laid aside) keep their round ground.
  const MAT = G.PM_MAT = { ASPH: 1, WALK: 2, PLAZA: 3, LAWN: 4, PARKING: 5, CONC: 6, GRAVEL: 7, DIRT: 8, PITCH: 9, RUNWAY: 10, HEDGE: 11, DRIVE: 12, GARDEN: 13, TRACK: 14, APRON: 15, BED: 16, MARK: 17, PLATFORM: 18, TBED: 19, TRAIL: 20, TSLEEP: 21, TRIM: 22, PORTAL: 23, STAIRS: 24 };   // round 6: 19..22 a station's track (ballast, rail, sleepers, gravel rim), 24 the stairs to an underpass
  const PLANS = new Map();
  // the cells of a town: index ±1, ±2 from the crossing of its two avenues (the avenue across lies
  // at y −3..9, the one down at x −3..9: the rail on 0 in the median, the road lanes on the lower or
  // right side); a cell 16 × 16, side streets 4 wide
  // (round 7: any index, a cell every 20 pixels outwards: 1 → 9..25, 2 → 29..45, −1 → −20..−4, …)
  const CELL = function (i) { return i > 0 ? [9 + (i - 1) * 20, 25 + (i - 1) * 20] : [-20 + (i + 1) * 20, -6 + (i + 1) * 20]; };   // round 5: the rail strip y −4..1, a green pixel between bed and avenue; round 8 (review 7.4 17: houses on the track's rim): the cells by the strip end 2 art pixels earlier, a verge between
  // Round 6: the station of every town, by stage, on the rail strip and north of it (doku/stil.md,
  // «Runde 6»). Its main track lies on the strip (centre y −2, as the page's track: ballast y −4..0,
  // rails at −3 and −1, gravel at −5), from x0 to x1; the page's track of a route ends where it
  // reaches it, the train rides on to the platform (src/06_view.js, endFix). An end where no rail
  // comes in gets a buffer stop; with no rail at all the piece of track has one at both ends.
  // A: a halt (a platform with a small roof, a hut, bikes, a path to the street). B, C: a station
  // building, two platforms (an island between two tracks and one at the house), stairs to an
  // underpass, a forecourt to the avenue with a bus stop. D, E: a big station, a glass hall over
  // three tracks, the building at its head, a forecourt to the avenue with taxis and buses.
  // Returns the track's ends and where a train stops (x).
  // Round 9, Phase 1 (doku/stil.md «Belegungsraster, Bogenradius»): a track as its middle line, points in
  // art pixels of the plan (a pixel's middle at +0.5). Curves are circular arcs of radius 12 at least: an
  // S between two parallel rows (two arcs, radius (L² + H²) / 4H, L at least H) and a turn of 90°.
  const arcS = function (xa, ya, xb, yb) {   // from (xa, ya) along x to (xb, yb)
    const L = Math.abs(xb - xa), H = Math.abs(yb - ya), sx = Math.sign(xb - xa), sg = Math.sign(yb - ya), pts = [];
    if (H < 1e-6) return [[xa, ya], [xb, yb]];
    const rr = (L * L + H * H) / (4 * H), ph = Math.asin(Math.min(1, L / 2 / rr)), n = Math.max(8, Math.ceil(rr * ph * 4));
    for (let k = 0; k <= n; k++) { const t = ph * k / n; pts.push([xa + sx * rr * Math.sin(t), ya + sg * rr * (1 - Math.cos(t))]); }
    for (let k = n - 1; k >= 0; k--) { const t = ph * k / n; pts.push([xb - sx * rr * Math.sin(t), yb - sg * rr * (1 - Math.cos(t))]); }
    return pts;
  };
  const arcTurn = function (qx, qy, dx, dy, ex, ey, r) {   // into the corner (qx, qy) heading (dx, dy), out heading (ex, ey)
    const cx = qx - dx * r + ex * r, cy = qy - dy * r + ey * r, pts = [], n = Math.ceil(r * Math.PI * 2);
    for (let k = 0; k <= n; k++) { const t = Math.PI / 2 * k / n; pts.push([cx - ex * r * Math.cos(t) + dx * r * Math.sin(t), cy - ey * r * Math.cos(t) + dy * r * Math.sin(t)]); }
    return pts;
  };
  // the pixels of track lines: each pixel goes to its nearest line, within 0.5 a sleeper, within 1.5 a rail,
  // within 2.5 ballast (a straight track on row c: sleepers on c, rails on c ± 1, ballast to c ± 2, as
  // before); the ends square (no ballast past them). Returns the lines' pixels in order, for the tests.
  function layTracks(R, lines) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const l of lines) for (const p of l) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    if (x0 > x1) return [];
    x0 = Math.floor(x0) - 3; y0 = Math.floor(y0) - 3; x1 = Math.ceil(x1) + 3; y1 = Math.ceil(y1) + 3;
    const W = x1 - x0, H = y1 - y0, d = new Float32Array(W * H).fill(99), LN = [];
    for (const l of lines) {
      for (let i = 0; i + 1 < l.length; i++) {
        const ax = l[i][0], ay = l[i][1], bx = l[i + 1][0], by = l[i + 1][1], vx = bx - ax, vy = by - ay, len2 = vx * vx + vy * vy;
        if (len2 < 1e-9) continue;
        const first = i === 0, last = i + 2 === l.length;
        for (let y = Math.max(y0, Math.floor(Math.min(ay, by) - 3)); y < Math.min(y1, Math.ceil(Math.max(ay, by) + 3)); y++) for (let x = Math.max(x0, Math.floor(Math.min(ax, bx) - 3)); x < Math.min(x1, Math.ceil(Math.max(ax, bx) + 3)); x++) {
          const px = x + 0.5, py = y + 0.5;
          let t = ((px - ax) * vx + (py - ay) * vy) / len2;
          if ((t < -1e-6 && first) || (t > 1 + 1e-6 && last)) continue;   // (square ends)
          t = Math.max(0, Math.min(1, t));
          const qx = ax + vx * t - px, qy = ay + vy * t - py, dd = Math.sqrt(qx * qx + qy * qy), k = (y - y0) * W + x - x0;
          if (dd < d[k]) d[k] = dd;
        }
      }
      // the line's pixels in order (sampled every quarter pixel)
      const px = [];
      for (let i = 0; i + 1 < l.length; i++) {
        const ax = l[i][0], ay = l[i][1], bx = l[i + 1][0], by = l[i + 1][1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4));
        for (let k = 0; k < n; k++) { const X = Math.floor(ax + (bx - ax) * k / n), Y = Math.floor(ay + (by - ay) * k / n); if (!px.length || px[px.length - 2] !== X || px[px.length - 1] !== Y) px.push(X, Y); }
      }
      LN.push(px);
    }
    for (let y = y0; y < y1; y++) {
      let run = -1, rm = 0;
      for (let x = x0; x <= x1; x++) {
        const v = x < x1 ? d[(y - y0) * W + x - x0] : 99, m = v <= 0.5 ? MAT.TSLEEP : v <= 1.5 ? MAT.TRAIL : v <= 2.5 ? MAT.TBED : 0;
        if (m !== rm) { if (rm) R(run, y, x, y + 1, rm); run = x; rm = m; }
      }
    }
    return LN;
  }
  function stationPlan(R, B, T, Car, st, dirs, x0, x1, sm, o) {   // sm: the cells it spans (D, E of round 7: three); o (round 8, D, E): near, far: a route at that end, bp: the building at the far end
    const LN = [];   // round 8: the tracks' middle lines, pixel by pixel ([x, y, ...] per track; test/pixfehler.js)
    const track = (a, e, c) => { const l = []; for (let x = a; x < e; x++) l.push(x, c); LN.push(l); R(a, c - 2, e, c + 3, MAT.TBED); R(a, c - 1, e, c, MAT.TRAIL); R(a, c + 1, e, c + 2, MAT.TRAIL); R(a, c, e, c + 1, MAT.TSLEEP); };
    const west = !dirs || !(dirs & 14), east = !dirs || !(dirs & 1);   // the ends no route comes in at (west: from W, N or S)
    const buf = (a, e, c, w, ea) => { if (w) B('buffer', a, c - 1, a + 1, c + 2, 2, 0); if (ea) B('buffer', e - 1, c - 1, e, c + 2, 2, 0); };
    if (st < 3) R(x0, -5, x1, -4, MAT.TRIM);
    // (round 9, Phase 1: an end at a buffer stop 2 pixels off the street down: a rim between, test/pixfehler.js)
    const xw = west ? x0 + 2 : x0;
    if (st === 0) track(xw, x1, -2);   // (round 8: D, E have their tracks behind the building; round 9: B, C lay theirs with the switch's curve, below)
    if (st <= 1) R(x0, 1, x1, 2, MAT.TRIM);
    if (st === 0) {
      // the halt: a platform with a roof, a hut, a bike stand (round 7: a rail and three bikes, seen), a path to the village street
      // round 8, Phase 3, try 2 (review: «the roof reads as a car or a shelter, the hut as a red car»): a long low
      // roof over the platform on posts, its shadow on the track; the hut four pixels wide
      R(x0, -8, x1, -5, MAT.PLATFORM); B('canopy', x0 + 1, -8, x0 + 12, -6, 1.6, 0);   // (round 9: its foot 2 rows off the track's bed)
      R(x0, -16, x1, -8, MAT.GRAVEL); R(x0 - 1, -11, x0 + 4, -8, MAT.WALK);   // round 7: the roof to the west, the bikes in the open beside it
      B('hut', x1 - 4, -13, x1, -9, 4, 0);
      // round 8, Phase 3: four bikes upright in their rack (src/06d_pixart.js: the rack's bar, under it each bike 4 long)
      R(x0 + 3, -17, x0 + 12, -13, MAT.WALK);   // (review of the sample: «the rack's posts read as gravel»): the bikes on paving
      for (let k = 0; k < 3; k++) Car(x0 + 4 + k * 3, -16.4, false, 3);   // (three, between the roof and the hut, a pixel clear of both; round 8, Phase 3, try 3: two wide, a pixel apart)
      Car(x0 + 6, -11.8, true, 0);   // (round 8, Phase 3, try 3, doku/stil.md: a car on the gravel)
      buf(xw, x1, -2, west, east);
      return { x0: x0, x1: x1, sx: Math.round((x0 + x1) / 2), lines: LN };
    }
    if (st <= 2) {
      // a second track, an island platform between, the house platform, the building, stairs down
      // (review 7.1: the second track had a buffer stop at each end, no switch) it joins the main track at
      // the east end by a switch at 1:2, like D and E (round 7: over the second cell, 16 pixels for 8 rows;
      // on one cell it was 8 for 8, a 45° stair)
      // (round 9, Phase 1: the switch's curve a circular S, 8 rows over 20 pixels, radius 14.5; on one cell
      // there is no room for it: the second track ends at a buffer stop at both ends)
      const sl = 20, sw = x1 - x0 >= 2 * sl;
      for (const q of layTracks(R, [[[xw, -1.5], [x1, -1.5]], [[x0 + 2, -9.5], [sw ? x1 - sl : x1 - 1, -9.5]].concat(sw ? arcS(x1 - sl, -9.5, x1, -1.5).slice(1) : [])])) LN.push(q);
      R(x0, -7, x1 - sl - 1, -4, MAT.PLATFORM); R(x0, -15, x1 - sl, -12, MAT.PLATFORM); R(x0, -13, x1 - sl, -12, MAT.TRIM);   // (review 7.3: not past the track's end into the grass)
      buf(x0 + 2, x1, -10, true, !sw);
      // (review 6.3: a roof over the island platform hid the north track and the house platform behind it: the two platforms stay open)
      // round 7: the stairs to the underpass on both platforms, 4 wide (a dark opening and steps)
      // (round 8, Phase 3, try 3: «the stair fills the platform, no room to walk beside it, no stair at a long
      // edge»): one row deep along the platform's long side, the rest of the platform free to walk on
      R(x0 + 1, -6, x0 + 9, -5, MAT.TRIM); R(x0 + 2, -6, x0 + 8, -5, MAT.STAIRS);   // round 7: a dark opening with a light rim on both platforms
      R(x0 + 1, -14, x0 + 9, -13, MAT.TRIM); R(x0 + 2, -14, x0 + 8, -13, MAT.STAIRS);   // west of the building, so its wall does not hide them (round 8, Phase 4, try 3: a row off the bus, whose outline lay on it)
      // round 7: the forecourt at the west end, on the street down (x 1..9), a bus stop with its bus
      R(x0, -20, x0 + 10, -15, MAT.PLAZA); B('hall2', x0 + 10, -20, x0 + 17, -15, 6, 1);   // (round 8, Phase 3, review: «bus and shelter stick to the building»: a pixel apart)
      if (sm >= 2) { T(x0 + 20, -18, 2.4); T(x0 + 27, -17, 2.2); }   // (the second cell: lawn and two trees behind the platform)
      B('shelter', x0 + 1, -20, x0 + 7, -18, 3, 0); Car(x0 + 0.5, -18.8, true, 1);   // (review 7.1: a shelter one could see, the bus in front of it; round 8, Phase 3: a row further north, its outline off the stairs)
      buf(xw, x1, -2, west, east);
      return { x0: x0, x1: x1, sx: Math.round((x0 + x1) / 2), lines: LN };
    }
    // D, E (round 9, Phase 1; review of round 8: switches under the roof, the route read as running under the
    // forecourt, the forecourt a strip, the ladder a ramp): the station is a zone of its own, four cells along
    // the main street and the cells behind them. From the main street north: the forecourt (14 rows: the
    // building, the bus, the taxis), two rows of lawn, the glass hall over three tracks (rows YA, YB, YC, 8
    // apart: ballast 5, a platform of 3 between). The switches lie in the open: the north track joins the
    // middle one before the hall's near end, the middle one the south one after its far end. The south
    // track (YA) is the route's: at the near end it runs down to the town's rail strip in an S, or turns into
    // the rail column (a route north or south, o.col), both of radius 12 at least; at the far end it runs on
    // at its row out of the town (cityPlan lays it to the town's edge, the page eases it down to the route's
    // row outside, src/06_view.js endFix). x0 is the near end (at the street down), x1 the far end.
    // Rows of the middle line (a pixel's middle at +0.5): YA −19, YB −27, YC −35.
    const near = o && o.near, far = o && o.far, ns = (o && o.ns) || 0, ew = near & ~12, col = o && o.col !== undefined ? o.col : -1.5;
    const YA = -19, YB = -27, YC = -35, ca = YA + 0.5, cb = YB + 0.5, cc = YC + 0.5, LSB = 24, LSA = 28;
    // (the switches' S over 24 pixels for 8 rows: radius 20; the near S over 28 for 17: radius 16)
    const hx = x0 + 30, hE = x1 - LSB - 2, sx = Math.round((hx + hE) / 2);
    R(x0, -40, x1, -13, MAT.LAWN);
    R(hx, -39, hE, -15, MAT.CONC);
    // the tracks: the south one (with the near S or turn), the middle one (its west end a buffer, its curve
    // into the south one after the hall), the north one (its curve into the middle one before the hall)
    const lines = [], out = {};
    const lA = [[ew ? x0 + LSA : ns ? col + 13 : hx - 2, ca],   // (round 9: from the turn into the rail column)
      [far ? x1 : x1 - 1, ca]];
    if (ew) { const s2 = arcS(x0 + LSA, ca, x0, -1.5); lines.push(s2.slice().reverse().concat([[x0 + LSA, ca]])); out.near = [[sx + 0.5, ca], [x0 + LSA, ca]].concat(s2.slice(1)); }
    lines.push(lA);
    for (const dy of [-1, 1]) {
      if (!(ns & (dy < 0 ? 8 : 4))) continue;
      const t = arcTurn(col, ca, -1, 0, 0, dy, 13);
      lines.push([[col + 13 + 2, ca]].concat(t));
      out[dy < 0 ? 'n' : 's'] = [[sx + 0.5, ca], [col + 13, ca]].concat(t.slice(1));
    }
    lines.push([[hx - LSB - 4, cb], [hE, cb]].concat(arcS(hE, cb, hE + LSB, ca).slice(1)));
    lines.push(arcS(hx - LSB, cb, hx, cc).concat([[hE + 2, cc]]));
    for (const q of layTracks(R, lines)) LN.push(q);
    B('buffer', hx - LSB - 4, YB - 1, hx - LSB - 3, YB + 2, 2, 0); B('buffer', hE + 1, YC - 1, hE + 2, YC + 2, 2, 0);
    if (!ew && !ns) B('buffer', hx - 2, YA - 1, hx - 1, YA + 2, 2, 0);
    if (!far) B('buffer', x1 - 2, YA - 1, x1 - 1, YA + 2, 2, 0);
    // the platforms (three rows each, paved), under the hall
    R(hx, -24, hE, -21, MAT.PLATFORM); R(hx, -32, hE, -29, MAT.PLATFORM);
    // the forecourt along the main street before the hall and the ladder, 14 rows down to the avenue's
    // asphalt (the rail side of the avenue has no pavement, cityPlan); the building in its middle, low
    // enough that the hall shows behind it, the bus at one side, the taxis at the other, all on the paving
    const fa = hx, fb = x1;
    R(fa, -13, fb, 3, MAT.PLAZA);
    // (round 9, Phase 1: the building within the hall's width, at its west end, so the bus and the taxis
    // have the forecourt east of it, beside the hall and the switches)
    const BW = 12, ma = hx + 1;
    B('hall2', ma, -11, ma + BW, -6, 3, 2);
    const busX = ma + BW + 2, tx = [];
    for (let k = 0; k < 3; k++) { const x = busX + 11 + k * 5; if (x + 4 < fb - 1) tx.push(x); }
    B('glasshall', hx, -39, hE, -15, 2, sm >= 4 ? 1 : 0);
    Car(busX, -4, true, 1);
    for (const x of tx) Car(x, -3.6, true, 2);
    return { x0: x0, x1: x1, sx: sx, hx: hx, hE: hE, tx0: x0, tx1: x1, ya: YA, yb: YB, zone: [x0, -41, x1, 3], cov: [hx, -39, hE, -15], lines: LN, out: out };
  }
  // round 7: the places of the blocks of a town by its form, nearest first (cell indices i, j; the
  // station's cells (1 .. 3, −1) are left out by the caller). AX, SD: see cityPlan.
  function formCells(F, AX, SD) {
    const P = [], K8 = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
    if (F === 'main') { for (const k of K8.slice(0, 6)) for (const s of [1, -1]) P.push(AX ? [s, k] : [k, s]); }
    else if (F === 'grid') P.push([1, 1], [-1, 1], [-1, -1], [2, 1], [-2, 1], [1, 2], [-1, 2], [-2, -1], [2, 2], [-2, 2], [-1, -2], [1, -2], [-2, -2], [2, -2], [2, -1], [3, 1], [-3, 1], [3, 2], [-3, 2]);
    else if (F === 'ring') P.push([-1, -1], [-2, 1], [2, 1], [-2, 2], [2, 2], [-1, 3], [1, 3], [-2, -1], [-2, 3], [2, 3], [-3, 1], [3, 1], [-3, 2], [3, 2]);
    else if (F === 't') P.push([-1, 1], [1, 1], [-1, 2], [1, 2], [-1, -1], [-2, 1], [2, 1], [-1, 3], [1, 3], [-3, 1], [3, 1], [-2, -1], [-1, 4], [1, 4], [-3, -1]);
    else if (F === 'long') { const r = SD ? -1 : 1; for (const q of [r, 2 * r]) for (const k of K8.slice(0, 6)) P.push(AX ? [q, k] : [k, q]); }
    return P;
  }
  function cityPlan(st, dirs, VAR, FM, AX, SD) {
    VAR = VAR || 0; FM = FM || 0;
    if (FM === 1) AX = 0;   // round 8, Phase 5: a main street always runs across (src/06_view.js townForm)
    const g = [], b = [], trees = [], cars = [];
    const R = (x0, y0, x1, y1, m) => g.push([x0, y0, x1, y1, m]);
    const B = (t, x0, y0, x1, y1, h, v) => b.push([t, x0, y0, x1, y1, h, v || 0]);
    const T = (x, y, r) => trees.push(r ? [x, y, r] : [x, y]);
    const Car = (x, y, ax, kd) => cars.push([x, y, ax ? 1 : 0, kd || 0]);   // round 6: kd 1 bus, 2 taxi, 3 bike
    let trk = null;   // round 6: the station's track (stationPlan)
    // which cells, and what stands in each: by stage (A village .. E metropolis)
    const KB = [['square', 'homes', 'school'], ['homes', 'school', 'square'], ['school', 'square', 'homes'], ['homes2', 'square', 'school']][VAR & 3];
    const L0 = st === 0 ? [] : st === 1 ? [[1, 1, KB[0]], [-1, 1, KB[1]], [1, -1, 'station'], [-1, -1, KB[2]], [2, -1, 'station2']]
      : st === 2 ? [[1, 1, 'square'], [-1, 1, 'flats'], [1, -1, 'station'], [-1, -1, 'mixed'], [2, 1, 'homes'], [2, -1, 'station2'], [1, 2, 'park'], [-2, -1, 'homes2']]
        : st === 3 ? [[1, 1, 'office'], [-1, 1, 'flats'], [1, -1, 'station'], [-1, -1, 'square'], [2, 1, 'perim'], [2, -1, 'station2'], [1, 2, 'park'], [-1, 2, 'homes'], [-2, 1, 'parking'], [-2, -1, 'flats'], [1, -2, 'homes2'], [-1, -2, 'school'], [2, 2, 'homes']]
          : [[1, 1, 'square'], [-1, 1, 'flats'], [1, -1, 'station'], [-1, -1, 'office'], [2, 1, 'office2'], [2, -1, 'station2'], [1, 2, 'park'], [-1, 2, 'mixed'], [-2, 1, 'perim'], [-2, -1, 'flats'], [1, -2, 'towers'], [-1, -2, 'tower2'], [2, 2, 'stadium'], [2, -2, 'homes']];
    // round 7: the form of the town (from C on), chosen by the page from its place (src/06_view.js
    // railDirs): 1 a main street with lanes off it (across, or down: AX), 2 a grid, 3 a ring round a
    // square, 4 a T, 5 a town along the water (AX: the water north or south (0) or east or west (1),
    // SD: south or east). 0: the plan of round 6 (a cross, by VAR), for the measures without a place.
    const FORM = st >= 2 ? (['', 'main', 'grid', 'ring', 't', 'long'][FM] || '') : '';
    // round 8 (review 7.4 grob 1, 2, mittel 18: the track between the forecourt and the main street, the
    // station the same in every town): D, E stand east (SIDE 1) or west (−1) of the street down, by the
    // routes and the form; the tracks run behind the building through the hall, the forecourt lies on
    // the main street (three cells, a throat at each end with a route)
    const eR = dirs & 1, wR = dirs & 2;
    // (round 8, «spaet»: a route north or south runs down the rail column west of the street down; a
    // station east of the street turned into it on the crossing: then the station stands west, and the
    // curve into the column lies in its throat)
    // (round 9, Phase 1: with a route north or south too, a route east or west at the far end, so its line
    // does not cross the rail column: east when only east)
    const SIDE = st < 3 ? 1 : (dirs & 12) ? (eR && !wR ? 1 : -1) : !FORM ? 1 : eR && !wR ? 1 : wR && !eR ? -1 : ({ main: 1, grid: -1, ring: -1, t: 1, long: 1 })[FORM] || 1;
    const NEAR = SIDE > 0 ? dirs & 14 : dirs & 13, FAR = SIDE > 0 ? dirs & 1 : dirs & 2;
    const SM = st < 3 ? 2 : 4;   // the station's cells: B, C two, D, E four (round 7: room for switches; review 7.2: D, E without a form too; round 9, Phase 1: four, the switches in the open)
    // round 9, Phase 1: the station's zone (D, E): its cells and the row behind them; no block there
    const ZONE = (q) => st >= 3 && !!dirs && (q[1] === -1 || q[1] === -2) && q[0] * SIDE >= 1 && q[0] * SIDE <= SM;
    if (!FORM && st >= 3) for (let k = 3; k <= SM; k++) L0.push([k, -1, 'station2']);
    const RC = [5, 27], RI = 12, RO = 17;                  // the ring: its middle, inner and outer radius
    let FORM0 = null;
    const drop = new Set();
    if (!FORM) {
      // (round 5) the town grows unevenly, along the roads out of it: an arm with no rail leaving that
      // way loses its outer cell (for D and E one more); with no rail at all the plan stays as drawn
      const D = dirs || (st >= 2 ? [14, 13, 11, 7][VAR & 3] : 0);   // no rail: one arm shorter by the place (review 5.3: a symmetric plus)
      if (D && st >= 2) {
        const ARM = { 1: [[2, -1], [2, 1]], 2: [[-2, 1], [-2, -1]], 4: [[-1, 2], [1, 2]], 8: [[2, -2], [-2, -2]] };   // north: the corners go, the towers of E stay
        for (const d of [1, 2, 4, 8]) if (!(D & d)) { drop.add(ARM[d][0].join(',')); if (st >= 3) drop.add(ARM[d][1].join(',')); }
        if (st >= 1) drop.delete('2,-1');   // round 6: the glass hall of the station (D, E) keeps its room; round 8, Phase 3 (review: «the switch of B/C a stair at 1:1»): B, C too, the switch's curve over the second cell
      }
      // round 6: a cross of avenues, a main street across or down, a T, a compact grid (by VAR)
      FORM0 = [null, 'x', 'y', 't', 'g', 'y', 'g', 'x'][VAR & 7];
      if (!FORM0 && SIDE < 0) FORM0 = 'x';   // (round 8: the station west: the blocks flow round it)
      const FP = {
        x: [[1, 1], [-1, 1], [-1, -1], [2, 1], [-2, 1], [-2, -1], [2, -1], [1, 2], [-1, -2], [-1, 2], [2, 2], [-2, 2], [1, -2], [-2, -2], [2, -2]],
        y: [[1, 1], [-1, 1], [-1, -1], [1, 2], [-1, 2], [-1, -2], [1, -2], [2, 1], [-2, -1], [2, 2], [-2, 2], [-2, 1], [-2, -2], [2, -2], [2, -1]],
        t: [[-1, -1], [-2, -1], [2, -1], [1, 1], [-1, 1], [1, 2], [-1, 2], [2, 1], [-2, 1], [2, 2], [-2, 2], [1, -2], [-1, -2], [-2, -2], [2, -2]],
        g: [[1, 1], [-1, 1], [-1, -1], [2, 1], [2, -1], [1, 2], [-1, 2], [2, 2], [-2, 1], [-2, -1], [1, -2], [-1, -2], [-2, 2], [2, -2], [-2, -2]]
      };
      if (FORM0 && st >= 2) {
        const fixed = L0.filter((c) => c[2] === 'station' || c[2] === 'station2').map((c) => [SIDE * c[0], c[1], c[2]]), taken = new Set(fixed.map((c) => c[0] + ',' + c[1]));
        const pos = FP[FORM0].filter((q) => !taken.has(q[0] + ',' + q[1]) && !ZONE(q)), rest = L0.filter((c) => c[2] !== 'station' && c[2] !== 'station2');
        L0.length = 0;
        for (const c of fixed) L0.push(c);
        for (let k = 0; k < rest.length && k < pos.length; k++) L0.push([pos[k][0], pos[k][1], rest[k][2]]);
        drop.clear();   // the form is the town's shape (no arms to cut)
      }
    } else {
      // round 7: the station's cells first (1 .. SM, north of the rail), then the blocks in the order
      // of their weight on the places of the form; nothing big (stadium, towers, offices) beside the station
      const rest = L0.filter((c) => c[2] !== 'station' && c[2] !== 'station2' && !(FORM === 'ring' && c[2] === 'square'));
      L0.length = 0;
      L0.push([SIDE, -1, 'station']); for (let k = 2; k <= SM; k++) L0.push([SIDE * k, -1, 'station2']);
      const pos = formCells(FORM, AX, SD).filter((q) => !(q[1] === -1 && q[0] * SIDE >= 1 && q[0] * SIDE <= SM) && !ZONE(q)), used = [];
      const nearSt = (q) => q[0] * SIDE >= -1 && q[0] * SIDE <= SM + 1 && q[1] >= -2 && q[1] <= 1;   // (also across the rail and the avenue; review 7.1: and across the street down)
      const BIG = { stadium: 1, towers: 1, tower2: 1, office2: 1, office: 1 };
      for (const c of rest) {
        let k = -1;
        for (let q = 0; q < pos.length && k < 0; q++) if (!used[q] && !(BIG[c[2]] && (nearSt(pos[q]) || pos[q][1] === 1))) k = q;   // (round 8, Phase 4, try 3: nothing big in the row south of the avenue: its picture rose over the lane line)
        if (k < 0) continue;
        used[k] = true; L0.push([pos[k][0], pos[k][1], c[2]]);
      }
    }
    const L = L0.filter((c) => !drop.has(c[0] + ',' + c[1]) && (c[2] === 'station' || c[2] === 'station2' || !ZONE(c)));
    // round 9, Phase 1 (test/pixfehler.js «Gleisfeld ohne Anschluss»): a town no rail reaches has no
    // station: its cells a park and houses (a station's tracks with a buffer at each end joined nothing)
    if (!dirs) for (const c of L) if (c[2] === 'station') c[2] = 'park'; else if (c[2] === 'station2') c[2] = 'homes';
    const has = new Set(L.map((c) => c[0] + ',' + c[1]));
    // reach of the avenues: the town's cells plus a stub, at least the village street
    let ex0 = -14, ex1 = 22, ey0 = -14, ey1 = 22;
    for (const [i, j] of L) { const cx = CELL(i), cy = CELL(j); ex0 = Math.min(ex0, cx[0] - 4); ex1 = Math.max(ex1, cx[1] + 4); ey0 = Math.min(ey0, cy[0] - 4); ey1 = Math.max(ey1, cy[1] + 4); }
    if (FORM === 'ring') { ex0 = Math.min(ex0, RC[0] - RO - 4); ex1 = Math.max(ex1, RC[0] + RO + 4); ey1 = Math.max(ey1, RC[1] + RO + 4); }
    // the avenues (wider from C on: a median with the rail, pavements); the village has one street each way
    // (round 5) the rail has a strip of its own (y −3..1 across, x −3..1 down: a green verge, the page
    // lays the bed and the track on it, src/06_view.js trackPix); the avenue beside it (y 1..9, x 1..9),
    // where the road from outside runs on
    // (review 6: every town was a cross of two avenues) the avenue down only where the form has it or a
    // rail leaves north or south: a town along a main street across ('x') has a narrow lane down through
    // a green strip, a T ('t') its avenue down only to the south
    // round 7: every form has the street down north of the rail as far as the station's forecourt (x 1..9,
    // y −20..1, the village −14..1), the forecourt of every station lies on it; the rest by the form
    const VA = !FORM ? (st < 2 || !FORM0 || FORM0 === 'y' || FORM0 === 'g' || (dirs & 12) ? 'full' : FORM0 === 't' ? 'south' : 'lane')
      : (dirs & 12) || FORM === 'grid' || ((FORM === 'main' || FORM === 'long') && AX) ? 'full' : FORM === 't' ? 'south' : FORM === 'ring' ? 'ring' : 'stub';
    const VE = st === 0 ? -14 : st >= 3 && FORM ? 3 : -20;   // round 7 (review 7.1: a stub past the square into the grass): the street ends at the station's square; round 8: D, E have their forecourt on the main street, no street down to it
    const VR = VA === 'full' ? [[ey0, ey1]] : VA === 'lane' ? [[ey0 + 4, ey1 - 4]] : VA === 'south' ? [[FORM ? VE : 1, ey1]] : VA === 'stub' ? [[VE, 9]] : [[VE, 9], [RC[1] + RO - 1, ey1]];
    R(ex0, -4, ex1, 1, MAT.LAWN);
    const gStrip = g.length;   // (round 9: the town's track out to its edge goes in here, under the streets)
    if (!FORM) R(-4, ey0, VA === 'full' ? 1 : 9, ey1, MAT.LAWN);
    else if (dirs & 12) R(-4, ey0, 1, ey1, MAT.LAWN);
    else for (const [ya, yb] of VR) R(-4, ya, 1, yb, MAT.LAWN);
    if (FORM && VR[0][0] >= 1) R(-6, -20, 9, -4, MAT.LAWN);   // round 8: no street down north of the rail: lawn between the blocks
    // round 8 (review 7.4, 17: the track without a verge beside the street): the asphalt from 3 on the
    // rail's side (y 3..7, x 3..7), two art pixels of verge or pavement between the track's bed and the road
    const aw = st >= 2 ? 0 : 1;
    R(ex0, 3, ex1, 9 - aw, MAT.ASPH);
    for (const [ya, yb] of VR) { if (VA === 'lane') R(3, ya, 7, yb, MAT.ASPH); else R(3, ya, 9 - aw, yb, MAT.ASPH); }
    if (st >= 2) {
      R(ex0, 8, ex1, 9, MAT.WALK);   // (round 9, Phase 1: no pavement on the rail side: the track's ballast 3 pixels from the asphalt, test/pixfehler.js «Stadtgleis ohne Rand»)
      for (const [ya, yb] of VR) if (VA !== 'lane') { R(1, ya, 3, yb, MAT.WALK); R(8, ya, 9, yb, MAT.WALK); }
      R(1, 3, 9, 8, MAT.ASPH); R(3, VR[0][0] >= 1 ? 3 : 1, 8, 9, MAT.ASPH);   /* (round 8: no mouth north where no street goes on) */ R(ex0, 5, 1, 6, MAT.MARK); R(9, 5, ex1, 6, MAT.MARK);
      if (VA !== 'lane') for (const [ya, yb] of VR) { if (ya < 1) R(5, ya, 6, Math.min(1, yb), MAT.MARK); if (yb > 9) R(5, Math.max(9, ya), 6, yb, MAT.MARK); }
      if (st >= 3 && VE < 0 && VR[0][0] === VE) R(1, VE, 9, VE + 6, MAT.PLAZA);   // (review 7.4: the street ended blunt beside the square) it runs into the station's forecourt
    }
    // round 7 (review 7.2: the avenue ended blunt in the grass): an end of the avenue (or the street down)
    // that no road goes on from ends in a turning circle, its pavement round it
    const bulb = (bx, by) => {
      const r = st >= 2 ? 6 : 5;
      for (const [rr, m] of [[r + 1, MAT.WALK], [r, MAT.ASPH]]) for (let y = by - rr; y < by + rr; y++) {
        const w = Math.sqrt(Math.max(0, rr * rr - (y + 0.5 - by) * (y + 0.5 - by)));
        const xa = Math.round(bx - w), xb = Math.round(bx + w);
        if (xb > xa) R(xa, y, xb, y + 1, m);
      }
    };
    const gB = g.length;   // (review 7.3: the circles are not counted in R, as the lanes into the land: the road from outside is cut at R)
    // round 8 (phase 4: lanes into the grass): a town without a route (dirs 0) has no road out at all, its ends too
    // (round 8, Phase 4, try 2: the circle's pavement ring ran across its own street's mouth, a light band
    // that cut the circle off: the street's asphalt laid again up to the circle's middle)
    const ya1 = 9 - aw, xs1 = VA === 'lane' ? 7 : 9 - aw;
    // round 8, Phase 5 (form 1: no turning circle on the axis): the main street ends in a square, a
    // paved place with a tree in its middle, its pavement round it
    const endSq = (xa) => { R(xa, -1, xa + 15, 13, MAT.WALK); R(xa + 1, 0, xa + 14, 12, MAT.PLAZA); T(xa + 7.5, 6, 2.6); };
    if (!(dirs & 2)) { if (FORM === 'main') endSq(ex0 - 15); else { bulb(ex0 - 3, 5); R(ex0 - 3, 3, ex0 + 6, ya1, MAT.ASPH); } }   // (just past the last block)
    if (!(dirs & 1)) { if (FORM === 'main') endSq(ex1); else { bulb(ex1 + 3, 5); R(ex1 - 6, 3, ex1 + 3, ya1, MAT.ASPH); } }
    if (!(dirs & 4) && VR[VR.length - 1][1] === ey1) { bulb(5, ey1 + 3); R(3, ey1 - 6, xs1, ey1 + 3, MAT.ASPH); }
    if (!(dirs & 8) && VR[0][0] === ey0) { bulb(5, ey0 - 3); R(3, ey0 - 3, xs1, ey0 + 6, MAT.ASPH); }
    const gE = g.length;
    if (FORM === 'ring') {
      // round 7: a round street (5 wide, a pavement on both sides) round a round square; it touches the
      // avenue across at its top, streets go off it west, east and south
      for (let y = RC[1] - RO - 1; y <= RC[1] + RO; y++) {
        let run = -1, rm = 0;
        for (let x = RC[0] - RO - 1; x <= RC[0] + RO + 1; x++) {
          const d = Math.hypot(x + 0.5 - RC[0], y + 0.5 - RC[1]), m = x > RC[0] + RO ? 0 : d < RI - 1 ? MAT.PLAZA : d < RI ? MAT.WALK : d < RO ? MAT.ASPH : d < RO + 1 ? MAT.WALK : 0;
          if (m !== rm) { if (rm) R(run, y, x, y + 1, rm); run = x; rm = m; }
        }
      }
      R(1, 8, 9, RC[1] - RO + 2, MAT.ASPH);                              // into the avenue
      if (VR[1]) R(3, RC[1] + RO - 2, xs1, RC[1] + RO + 2, MAT.ASPH);   // (round 8, Phase 4, try 2: the ring's outer pavement ran across the mouth of the street south)
      R(CELL(-2)[1], 25, RC[0] - RO + 2, 29, MAT.ASPH); R(RC[0] + RO - 2, 25, CELL(2)[0], 29, MAT.ASPH);   // west and east
    }
    if (FORM === 'long') {
      // round 7: on the side of the water a promenade: a lawn with a row of trees and a quay of pavement
      if (!AX) {
        const pr = SD ? [9, 13, 13, 15, 11] : [-29, -25, -31, -29, -27];   // lawn y0..y1, quay y0..y1, trees at
        R(ex0, pr[0], ex1, pr[1], MAT.LAWN); R(ex0, pr[2], ex1, pr[3], MAT.WALK);
        for (let v = ex0 + 3; v < ex1 - 2; v += 6) if (v < -6 || v > 14) T(v, pr[4], 2.2);
      } else {
        const pr = SD ? [9, 14, 14, 16, 11] : [-11, -6, -13, -11, -9];
        for (const [ya, yb] of [[ey0, -24], [9, ey1]]) { R(pr[0], ya, pr[1], yb, MAT.LAWN); R(pr[2], ya, pr[3], yb, MAT.WALK); for (let v = ya + 3; v < yb - 2; v += 6) T(pr[4], v, 2.2); }
      }
    }
    // side streets: between two cells that are there, and round the outer side of a cell that is not
    // houses or a park (those border the land: the town frays there); 4 wide, joined at the corners
    const NB = (i, d) => { const k = i + d; return k === 0 ? (d > 0 ? 1 : -1) : k; };
    const STN = new Set(L.filter((c) => c[2] === 'station' || c[2] === 'station2').map((c) => c[0] + ',' + c[1]));   // round 7 (review 7.2: a street down the station's side ended at the track)
    for (const [i, j, kind] of L) {
      const cx = CELL(i), cy = CELL(j);
      for (const d of [-1, 1]) {
        const ni = NB(i, d), nj = NB(j, d);
        // across x: the side at cx[0] (d −1) or cx[1] (d +1), unless the avenue is there
        // (after the first strict review: only between two cells; the outer sides border the land, green, see below)
        // round 7: a town along its main street has lanes between its blocks (4 wide, review 7.1: 2 read as
        // posts at half size), running on into the land narrower; a grid has a street round every block,
        // but the cells 1 and 2 out in the second row south are one long block each
        const lane = FORM === 'main' && kind !== 'station' && kind !== 'station2';
        if (!((i === 1 && d < 0) || (i === -1 && d > 0)) && (has.has(ni + ',' + j) || FORM === 'grid') && !STN.has(i + ',' + j) && !STN.has(ni + ',' + j)) {
          const sx = d > 0 ? cx[1] : cx[0] - 4;
          if (lane && !AX) { if (d > 0) R(sx, j > 0 ? cy[0] : cy[0] - 3, sx + 4, j > 0 ? cy[1] + 3 : 3, MAT.ASPH); }   // (round 8, phase 4: from the back lane to the avenue, north across the rail strip)
          else if (FORM === 'grid' && j === 2 && Math.min(Math.abs(i), Math.abs(ni)) === 1 && has.has(ni + ',' + j)) R(sx, cy[0], sx + 4, cy[1], MAT.WALK);   // (review 7.1: blocks of one size) two cells, one block: a path between
          else {
            // (review 7.2: a lane ended blunt at the rail strip) north of the rail with no track on the
            // strip there (no route that way): on across the strip into the avenue
            // round 8 (review 7.4 9: a street ended at the track): across a route's track too, on a level crossing
            const thru = j === -1;
            const sb = st >= 3 && (STN.has(i + ',' + NB(j, 1)) || STN.has(ni + ',' + NB(j, 1)));   // (round 8: D, E: the hall behind, no street between)
            R(sx, cy[0] - (has.has(ni + ',' + NB(j, -1)) || FORM === 'grid' ? 4 : 0), sx + 4, thru ? 3 : cy[1] + (!sb && (has.has(ni + ',' + NB(j, 1)) || FORM === 'grid') ? 4 : 0), MAT.ASPH);
          }
        }
        if (!((j === 1 && d < 0) || (j === -1 && d > 0)) && !(st >= 3 && (STN.has(i + ',' + j) || STN.has(i + ',' + nj))) && (has.has(i + ',' + nj) || (FORM === 'grid' && !STN.has(i + ',' + j)))) {   // (review 7.2: a street behind the station ended in the grass; round 8: D, E: the hall up to the street of the blocks behind)
          const sy = d > 0 ? cy[1] : cy[0] - 4;
          if (lane && AX) { if (d > 0) R(i < 0 ? cx[0] - 3 : cx[0], sy, i > 0 ? cx[1] + 3 : 3, sy + 4, MAT.ASPH); }
          else {
            // (round 8, Phase 4, try 2: a lane west of the street down stopped at the rail column's verge,
            // x −6..1, a strip of lawn between it and the street: on across the verge into the street)
            const toSD = i === -1 && VR.some((v) => sy >= v[0] && sy + 4 <= v[1]);
            R(cx[0] - (has.has(NB(i, -1) + ',' + nj) || FORM === 'grid' ? 4 : 0), sy, toSD ? 3 : cx[1] + (has.has(NB(i, 1) + ',' + nj) || FORM === 'grid' ? 4 : 0), sy + 4, MAT.ASPH);
          }
        }
      }
      // (review 7.1: the lanes ended in the meadow and read as posts) a back lane along the blocks' far
      // side joins them, 3 wide, as long as the row of blocks
      if (FORM === 'main' && kind !== 'station' && kind !== 'station2') {
        // round 8 (phase 4: the back lane ended in the meadow at the row's end, or a gap at the street down):
        // a lane at the outer side of the row's last block too, the back lane on to it and across the middle
        const STX = (q) => STN.has(q) || L.some((c) => c[0] + ',' + c[1] === q && (c[2] === 'station' || c[2] === 'station2'));
        if (!AX) for (const d of [-1, 1]) {
          const ni = NB(i, d);
          if ((i === 1 && d < 0) || (i === -1 && d > 0) || has.has(ni + ',' + j)) continue;
          const sx = d > 0 ? cx[1] : cx[0] - 4;
          R(sx, j > 0 ? cy[0] : cy[0] - 3, sx + 4, j > 0 ? cy[1] + 3 : 3, MAT.ASPH);
        } else for (const d of [-1, 1]) {
          const nj = NB(j, d);
          if ((j === 1 && d < 0) || (j === -1 && d > 0) || has.has(i + ',' + nj)) continue;
          const sy = d > 0 ? cy[1] : cy[0] - 4;
          R(i < 0 ? cx[0] - 3 : cx[0], sy, i > 0 ? cx[1] + 3 : 3, sy + 4, MAT.ASPH);
        }
        if (!AX) {
          const by0 = j > 0 ? cy[1] : cy[0] - 3, sd = VR.some((v) => by0 + 1 >= v[0] && by0 + 1 < v[1]);   // (not over the street down: a light patch on its carriageway)
          R(i === 1 && has.has('-1,' + j) && !STX('-1,' + j) && !sd ? CELL(-1)[1] : i === 1 && sd ? 8 : cx[0] - 4, by0, i === -1 && sd ? 3 : cx[1] + 4, by0 + 3, MAT.DRIVE);
        }
        else R(i > 0 ? cx[1] : cx[0] - 3, j === 1 ? Math.max(cy[0] - 4, 8) : cy[0] - 4, i > 0 ? cx[1] + 3 : cx[0], j === -1 ? Math.min(cy[1] + 4, 3) : cy[1] + 4, MAT.DRIVE);   // (round 8, phase 4: up to the avenue, not over it: a light patch on its carriageway)
      }
    }
    // the cells
    const cellsAt = [];
    for (const [i, j, kind] of L) {
      if (kind === 'station2') continue;                      // round 6: under the station's glass hall (D, E)
      const [x0, x1] = CELL(i), [y0, y1] = CELL(j);
      cellsAt.push([y0, y1, b.length, g.length + 1, trees.length, cars.length, kind, i, j]);
      R(x0, y0, x1, y1, MAT.WALK);
      // a side of the cell with no street (no cell beyond, no avenue): a rim of lawn with a few trees, so
      // the town ends in green, not in a straight edge of pavement
      const out = [!has.has(NB(i, -1) + ',' + j) && i !== 1, !has.has(NB(i, 1) + ',' + j) && i !== -1, !has.has(i + ',' + NB(j, -1)) && j !== 1, !has.has(i + ',' + NB(j, 1)) && j !== -1];
      if (FORM === 'grid') out.fill(false);                  // (round 7: a street round every block)
      if (st >= 3 && STN.has(i + ',' + NB(j, 1))) out[3] = true;   // (round 8: D, E: the hall behind the block, a green rim between)
      if (FORM === 'main' && kind !== 'station' && kind !== 'station2') out.fill(false);   // (round 8, phase 4: the green rim lay on the back lane, the lanes ended in the meadow)
      if (out[0]) R(x0 - 3, y0, x0 + 2, y1, MAT.LAWN); if (out[1]) R(x1 - 2, y0, x1 + 3, y1, MAT.LAWN);
      if (out[2]) R(x0, y0 - 3, x1, y0 + 2, MAT.LAWN); if (out[3]) R(x0, y1 - 2, x1, y1 + 3, MAT.LAWN);
      // (round 5: no ring of trees round every block) one tree on the green rim of some cells, at a place of its own
      { const q = Math.floor(hash(i, j, 134) * 4); if (out[q] && hash(i, j, 131) < 0.25) { const v = 3 + Math.floor(hash(i, j, 135) * 10); trees.push(q < 2 ? [q ? x1 : x0, y0 + v, 2.6] : [x0 + v, q === 3 ? y1 : y0, 2.6]); } }
      const a = x0 + 2, c = y0 + 2, e = x1 - 2, f = y1 - 2;   // the lot inside the pavement, 12 × 12
      const sd = (i * 7 + j * 3 + st) & 3;                    // a little variety between the cells
      if (kind === 'towers') {                                // a tall glass tower and an office slab on a plaza
        R(a, c, e, f, MAT.PLAZA);
        B('glass', a, c, a + 6, c + 6, 32, 1); B('office', a + 7, c + 1, e, f - 4, 15, 2); B('low', a, f - 3, a + 9, f, 5, 0);
      } else if (kind === 'tower2') {                         // a stepped tower with a helipad, a small plaza
        R(a, c, e, f, MAT.PLAZA);
        B('step', a + 1, c + 1, a + 11, c + 11, 28, 0);
      } else if (kind === 'office' || kind === 'office2') {   // a wide office building and a narrow tower
        R(a, c, e, f, MAT.CONC);
        if (kind === 'office') { B('office', a, c + 4, e, f, 12, 1); B('glass', a + 1, c, a + 5, c + 4, 22, 0); B('slab', a + 6, c, e, c + 3, 8, 0); }
        else { B('glass', a, c, a + 5, c + 6, 25, 2); B('office', a + 6, c, e, c + 7, 13, 0); B('low', a, c + 8, e, f, 6, 1); }
      } else if (kind === 'flats') {                          // two slabs of flats round a green court
        R(a, c, e, f, MAT.LAWN);
        B('slab', a, c, e, c + 5, 8 + sd, 0); B('slab', a, f - 5, e, f, 10 - sd, 1);
        R(a + 5, c + 5, a + 7, f - 5, MAT.WALK); T(sd & 1 ? a + 2 : e - 2, c + 6 + (sd >> 1));   // round 6: one tree in the court
      } else if (kind === 'perim') {                          // a block round a court (three sides)
        R(a, c, e, f, MAT.LAWN);
        B('slab', a, c, e, c + 4, 10, 2); B('slab', a, c + 4, a + 4, f, 8, 0); B('slab', e - 4, c + 4, e, f, 11, 1); T(a + 7, f - 3);
      } else if (kind === 'mixed') {                          // low shops and a car park
        R(a, c, e, f, MAT.PARKING);
        B('low', a, c, a + 5, c + 6, 6, 2); B('low', a + 6, c, e, c + 6, 5, 1);
        for (let k = 0; k < Math.min(4, Math.floor((e - a) / 3)); k++) Car(a + 1 + k * 3, c + 6.5, false);   // (round 8: as many as the lot holds, test/pixfehler.js)
      } else if (kind === 'parking') {                        // a car park with trees round it
        R(a, c, e, f, MAT.PARKING);
        for (let k = 0; k < Math.min(4, Math.floor((e - a) / 3)); k++) { Car(a + 1 + k * 3, c + 2, false); if (k !== 2) Car(a + 1 + k * 3, c + 6.2, false); }
      } else if (kind === 'square') {                         // the town hall on its square, a fountain, trees
        R(a, c, e, f, MAT.PLAZA);
        B('hall', a + 1, c, e - 1, c + 5, 9, 0);
        B('fount', a + 5, c + 8, a + 7, c + 10, 1, 0);
        T(a + 2, c + 8); T(a + 2, c + 10.5);   // round 6: a pair at one side of the square, not one at each corner (round 8, Phase 4, try 3: beside the fountain; at the square's edge, the square turned to the avenue, their crowns hung over its lane line)
      } else if (kind === 'park') {                           // a park: lawn, two paths, trees, a pond
        // (review 7.1: a park read as a few trees on the meadow) mown lawn in a hedge, the paths across
        R(x0, y0, x1, y1, MAT.HEDGE); R(x0 + 1, y0 + 1, x1 - 1, y1 - 1, MAT.GARDEN);
        R(x0, y0 + 7, x1, y0 + 9, MAT.WALK); R(x0 + 7, y0, x0 + 9, y1, MAT.WALK);
        for (const [tx, ty] of [[3, 3], [5, 4], [3, 5], [12, 12], [14, 11], [12, 14]]) T(x0 + tx, y0 + ty);   // round 6: two groups of trees
        B('pond', x0 + 10, y0 + 10, x0 + 14, y0 + 13, 0, 0);
      } else if (kind === 'school') {                         // a long low school and its pitch
        R(a, c, e, f, MAT.LAWN);
        B('low', a, c, e, c + 5, 6, 1); R(a + 1, c + 7, e - 1, f, MAT.PITCH);
      } else if (kind === 'station') {                        // round 6: the station by stage (stationPlan); D, E over the next cell too
        let sm = 1;
        while (has.has(SIDE * (sm + 1) + ',-1') && L.some((c) => c[0] === SIDE * (sm + 1) && c[1] === -1 && c[2] === 'station2')) sm++;
        if (SIDE > 0) {
          const sx1 = CELL(sm)[1];
          R(x0, y0, sx1, y1, MAT.LAWN);
          trk = stationPlan(R, B, T, Car, st, dirs, x0, sx1, sm, { near: NEAR, far: FAR, ns: dirs & 12, bp: (FM + VAR) & 1, col: -1.5 });
        } else {
          // round 8: west of the street down, the station's plan mirrored (its near end at the street down)
          const sx0 = CELL(-sm)[0], Mx = x1 + 9, wd = (kd, ax) => (kd === 1 ? (ax ? 8.4 : 2.7) : kd === 3 ? (ax ? 4 : 1) : (ax ? 3.3 : 1.8));
          R(sx0, y0, x1, y1, MAT.LAWN);
          const t = stationPlan((a, b2, c, e, m) => R(Mx - c, b2, Mx - a, e, m), (tp, a, b2, c, e, h, v) => B(tp, Mx - c, b2, Mx - a, e, h, v), (x, y, r) => T(Mx - x, y, r),
            (x, y, ax, kd) => Car(Mx - x - wd(kd || 0, ax), y, ax, kd), st, dirs, 9, Mx - sx0, sm, { near: NEAR, far: FAR, ns: dirs & 12, bp: (FM + VAR) & 1, col: Mx + 1.5 });
          const fx = (v) => Mx - v;
          const fo = {}; for (const k in t.out || {}) fo[k] = t.out[k].map((q) => [Mx - q[0], q[1]]);   // (round 9: the route's lines, middle coordinates)
          trk = Object.assign({}, t, { x0: fx(t.x1), x1: fx(t.x0), sx: fx(t.sx), hx: fx(t.hE), hE: fx(t.hx), tx0: fx(t.tx1), tx1: fx(t.tx0), zone: t.zone && [fx(t.zone[2]), t.zone[1], fx(t.zone[0]), t.zone[3]], cov: t.cov && [fx(t.cov[2]), t.cov[1], fx(t.cov[0]), t.cov[3]], lines: t.lines.map((l) => l.map((v, k) => (k & 1 ? v : Mx - 1 - v))), out: t.out && fo });
        }
      } else if (kind === 'stadium') {                        // the stadium
        R(x0, y0, x1, y1, MAT.CONC);
        B('stadium', x0 + 1, y0 + 1, x1 - 1, y1 - 1, 5, 0);
      } else if (kind === 'homes' || kind === 'homes2') {     // four houses with gardens, drives to the street
        R(x0, y0, x1, y1, MAT.GARDEN);
        homeLots(R, B, T, x0, y0, x1, y1, kind === 'homes2' && !(st >= 3 && STN.has(i + ',' + NB(j, 1))) ? 1 : 0, sd);   // (round 8: above the hall of D, E the drives go to the street north)
      }
    }
    // (final review: tall houses on the north side of a cell hid the street behind them, they seemed to
    // stand on it.) Every cell but the houses is turned upside down, so the tall ones stand at its south
    // side; and no wall rises higher than the room to the street north of it (and 3 pixels of its pavement)
    const GZ = (G.PIX_VIEW && G.PIX_VIEW.gz) || 0.75;
    for (let n = 0; n < cellsAt.length; n++) {
      const [y0, y1, b0, g0, t0, c0, kind] = cellsAt[n], b1 = n + 1 < cellsAt.length ? cellsAt[n + 1][2] : b.length, g1 = n + 1 < cellsAt.length ? cellsAt[n + 1][3] - 1 : g.length, t1 = n + 1 < cellsAt.length ? cellsAt[n + 1][4] : trees.length, c1 = n + 1 < cellsAt.length ? cellsAt[n + 1][5] : cars.length;
      const flip = kind.indexOf('homes') !== 0 && kind !== 'park' && kind !== 'stadium' && kind !== 'station';
      if (flip) {
        for (let q = b0; q < b1; q++) { const o = b[q], a = o[2], e = o[4]; o[2] = y0 + y1 - e; o[4] = y0 + y1 - a; }
        for (let q = g0; q < g1; q++) { const o = g[q]; if (o[1] >= y0 && o[3] <= y1) { const a = o[1], e = o[3]; o[1] = y0 + y1 - e; o[3] = y0 + y1 - a; } }
        for (let q = t0; q < t1; q++) if (trees[q][1] >= y0 && trees[q][1] <= y1) trees[q][1] = y0 + y1 - trees[q][1];
        for (let q = c0; q < c1; q++) { const o = cars[q], h = o[3] === 1 ? (o[2] ? 2.7 : 8.4) : o[3] === 3 ? (o[2] ? 1.65 : 6) : (o[2] ? 1.8 : 3.3); o[1] = y0 + y1 - o[1] - h; }   // (round 8: by its far edge, test/pixfehler.js: cars on the pavement)
      }
      // (review 5.2: the top of a building counts, not its foot) a street north of the cell: 3 pixels of its pavement; green: 12
      const [ci, cj] = cellsAt[n].slice(7, 9), green = !(cj === 1 || has.has(ci + ',' + NB(cj, -1)));
      for (let q = b0; q < b1; q++) { const o = b[q], room = (o[2] - y0 + (green ? 12 : FORM === 'main' && AX ? 0 : 3)) / GZ; if (o[5] > room) o[5] = Math.max(4, Math.floor(room)); }   // (review 7.3: a lane of the main street has no pavement: no wall over it)
    }
    // the village (A): a crossing, the town hall, four houses, a few trees; B..: more houses at the stub of the avenues
    if (st === 0) {
      // the hall in one of three corners, houses in the other two (by the place: villages differ)
      const vq = VAR % 3, Q = [[-15, -15, -4, -4], [-15, 9, -4, 22], [9, 9, 22, 22]];
      for (let q = 0; q < 3; q++) {
        const [qx0, qy0, qx1, qy1] = Q[q];
        if (q === vq) { R(qx0, qy0, qx1, qy1, MAT.PLAZA); B('hall', qx0 + 2, qy0 + (q ? 5 : 3), qx1 - 1, qy0 + (q ? 11 : 9), 7, 1); T(qx0 + 2, qy1 - 2); T(qx1 - 2, qy1 - 2); }
        else homeLots(R, B, T, qx0, qy0, qx1, qy1, q === 0 ? 0 : (q + VAR) & 1, q + VAR, true);
      }
      // round 6: the halt of the village (stationPlan)
      if (dirs) { R(9, -14, 25, -4, MAT.LAWN); trk = stationPlan(R, B, T, Car, 0, dirs, 9, 25, 1); }   // round 7: as wide as a town's (one cell)
    }
    // street trees along the avenues from C on (small crowns on the pavement), not at the crossings
    if (st >= 2) {
      const cross = (v) => Math.abs(v - 3) < 9 || (v > 23 && v < 31) || (v > -25 && v < -17);
      // (round 5: on the far side of the avenue from the rail only)
      // round 6: a row of trees, one every 7 pixels, along the main avenue of the town only (down for a
      // town along a main street down, else across), none along the other
      // round 7: by the form: down along a main street down, none in a grid and round a ring (its own trees)
      const TD = FORM ? ({ main: AX ? 'y' : 'x', t: 'x' })[FORM] || '' : FORM0 === 'y' ? 'y' : 'x';
      if (TD === 'y') { for (let v = ey0 + 4; v < ey1 - 3; v += 7) if (!cross(v)) trees.push([11, v, 2]); }
      else if (TD === 'x') for (let v = ex0 + 4; v < ex1 - 3; v += 7) if (!cross(v)) trees.push([v, 11, 2]);   // (review 6: on the pavement of the blocks, not on the lane)
    }
    if (FORM === 'ring') {
      // round 7: on the round square the town hall, a fountain before it, trees round its edge; outside
      // the ring a circle of trees on the lawn, a few cars on the ring
      B('hall', RC[0] - 6, RC[1] - 5, RC[0] + 6, RC[1] + 1, 9, 0);
      B('fount', RC[0] - 1, RC[1] + 3, RC[0] + 1, RC[1] + 5, 1, 0);
      for (let k = 0; k < 10; k++) { const an = (k + 0.5) / 10 * 2 * Math.PI, c = Math.cos(an), sn = Math.sin(an); if (sn < -0.55) continue; T(Math.round(RC[0] + c * 9), Math.round(RC[1] + sn * 9), 2.2); }
      for (let k = 0; k < 16; k++) { const an = (k + 0.5) / 16 * 2 * Math.PI, c = Math.cos(an), sn = Math.sin(an); if (Math.abs(c) > 0.93 || sn < -0.5 || sn > 0.93) continue; T(Math.round(RC[0] + c * (RO + 3)), Math.round(RC[1] + sn * (RO + 3)), 2.4); }
      for (const an of [0.25, 1.35, 2.9]) { const ax = Math.abs(Math.sin(an)) > 0.7; Car(Math.round(RC[0] + Math.cos(an) * 14.5) - (ax ? 1.65 : 0.9), Math.round(RC[1] + Math.sin(an) * 14.5) - (ax ? 0.9 : 1.65), ax, 0); }   // (round 8: on the ring where it runs along an axis, the car's middle on the road)
    }
    let r = 0;
    for (let k = 0; k < g.length; k++) { if (k >= gB && k < gE) continue; const q = g[k]; r = Math.max(r, Math.abs(q[0]), Math.abs(q[1]), Math.abs(q[2]), Math.abs(q[3])); }
    // (review 7.3: a gap in the avenue before the road from outside, which begins at the town's reach R)
    // where a route leaves, the avenue (or the street down) runs on to R
    const toR = (x0, y0, x1, y1, across) => {
      R(x0, y0, x1, y1, MAT.ASPH);
      if (st < 2) return;
      if (across) { R(x0, 8, x1, 9, MAT.WALK); R(x0, 5, x1, 6, MAT.MARK); } else { R(1, y0, 3, y1, MAT.WALK); R(8, y0, 9, y1, MAT.WALK); R(5, y0, 6, y1, MAT.MARK); }
    };
    if (dirs & 2) R(ex0 - 10, 4, ex0, 6, MAT.DRIVE); if (dirs & 1) R(ex1, 4, ex1 + 10, 6, MAT.DRIVE); if ((dirs & 8) && VA === 'full') R(4, ey0 - 10, 6, ey0, MAT.DRIVE); if ((dirs & 4) && VA !== 'lane' && VA !== 'stub') R(4, ey1, 6, ey1 + 10, MAT.DRIVE);   // (review 5.2) only where a road goes on   // (round 8: before the avenue runs on to R, not a light stripe on it)
    if (dirs & 2 && ex0 > -r) toR(-r, 3, ex0, 9 - aw, true);   // (round 8: from 3, as the avenue)
    if (dirs & 1 && ex1 < r) toR(ex1, 3, r, 9 - aw, true);
    if (dirs & 4 && VR[VR.length - 1][1] === ey1 && ey1 < r) toR(3, ey1, 9 - aw, r, false);
    if (dirs & 8 && VR[0][0] === ey0 && ey0 > -r) toR(3, -r, 9 - aw, ey0, false);
    // round 9, Phase 1 (review 8: at the middle stage station and route apart): the town's track runs out to
    // the edge of its square wherever a route leaves (the page draws the route from there; near it draws the
    // same line over it, outside a big station's zone). Laid under the streets: a street across shows its
    // asphalt. D, E: the far route on the hall's south row (the page eases it down outside the town), the near
    // one from the end of its S on the rail strip, a route north or south down the rail column from its turn.
    if (trk && dirs) {
      const TL = [], col = -1.5, row = -1.5, Z = trk.zone;
      if (Z) {
        const ya = trk.ya + 0.5, fe = SIDE > 0 ? 1 : 2, fx = SIDE > 0 ? trk.x1 : trk.x0;
        if (dirs & fe) { TL.push([[fx, ya], [SIDE * r, ya]]); trk.out.far = [[trk.sx + 0.5, ya], [SIDE * r, ya]]; trk.zones = [Z, SIDE > 0 ? [trk.x1, trk.ya - 3, r, trk.ya + 4] : [-r + 1, trk.ya - 3, trk.x0, trk.ya + 4]]; }   // (round 9: the zone a pixel short of the west edge, the page's track meets the plan's there)
        const ne = SIDE > 0 ? 2 : 1, nx = SIDE > 0 ? trk.x0 : trk.x1;
        if (dirs & ne) TL.push([[nx, row], [-SIDE * r, row]]);
        for (const [bit, k, dy] of [[8, 'n', -1], [4, 's', 1]]) if ((dirs & bit) && trk.out[k]) { const e = trk.out[k][trk.out[k].length - 1]; TL.push([[e[0], e[1]], [col, dy * r]]); }
      } else {
        if (dirs & 1) TL.push([[trk.x1, row], [r, row]]);
        if (dirs & 2) TL.push([[-r, row], [trk.x0, row]]);
        for (const [bit, dy] of [[8, -1], [4, 1]]) if (dirs & bit) TL.push(arcTurn(col, row, -1, 0, 0, dy, 13).concat([[col, dy * r]]));
      }
      const gl = [], RL = (a, b, c, e, m) => gl.push([a, b, c, e, m]);
      for (const q of layTracks(RL, TL)) trk.lines.push(q);
      g.splice(gStrip, 0, ...gl);
    }
    // where an avenue ends, a narrow lane runs on a little into the land (no blunt end; not counted in R),
    // from C on with a house or two beside it (the town frays along its roads)
    if (st >= 2) {
      // (round 8, Phase 4, try 2: a house's picture reaches about 9 art pixels above its foot: south of the
      // avenue (y 3..9) its foot from 20 on, its roof off the carriageway; beside a circle (to y 11) from 21)
      const fr = dirs ? [[ex1 + 1, 18, 0], [ex0 - 11, 18, 1], [10, ey1 + 1, 2], [10, ey0 - 14, 3]] : [[ex1 - 1, 19, 0], [ex0 - 10, 19, 1], [13, ey1 + 1, 2], [13, ey0 - 14, 3]];   // (round 8: beside the turning circle, not on it)   // beside the road (below or right of it; review 6: north a little further off, not over the station)
      for (const [fx, fy, d] of fr) {
        if (dirs ? !(dirs & (1 << d)) : hash(st, d, 133) > 0.75) continue;   // (round 5) the houses where a road leaves
        if ((d === 3 && VA !== 'full') || (d === 2 && (VA === 'lane' || VA === 'stub'))) continue;   // (round 6) no avenue out that way
        R(fx, fy, fx + 11, fy + 10, MAT.GARDEN); R(fx, fy + 9, fx + 11, fy + 10, MAT.HEDGE);
        B('home', fx + 2, fy + 2, fx + 9, fy + 8, 5, (st * 3 + d) & 7); T(fx + 10, fy + 8, 2.3);
      }
    }
    // round 8, Phase 4, try 3 (review grob 3: «a tower in the south half of the main street, its lane line
    // gone», «town hall, tree and flag on the roadway»): a picture rises 0.75 of a thing's height above
    // its foot (src/06c_pixel.js PIX_VIEW gz), its outline one more. The front row south of the avenue
    // across (y 3..9, its lane line 5..6) stays below the lane line: its roofs over the pavement and the
    // near lane at most, as low as that needs; the town hall's flag counted (z + h + 3, its pole 6 high)
    for (const q of b) {
      if (q[2] < 9 || q[2] >= 25 || q[3] <= ex0 || q[1] >= ex1 || q[0] === 'buffer') continue;
      const top = 7.5 + (q[0] === 'hall' ? 0.75 * 3 + 6 : 1.5), hm = Math.max(1, Math.floor((q[2] - top) / 0.75));
      if (q[5] > hm) q[5] = hm;
    }
    // (a tree's crown shows about 7 above its foot: in the front row from 15 on, or none)
    for (let k = trees.length - 1; k >= 0; k--) {
      const t = trees[k];
      if (t[1] < 9 || t[1] >= 15 || t[0] <= ex0 || t[0] >= ex1) continue;
      if (b.some((q) => q[0] !== 'buffer' && t[0] + 3 > q[1] && t[0] - 3 < q[3] && 18 > q[2] && 12 < q[4])) trees.splice(k, 1); else t[1] = 15;
    }
    closeEnds(g, b, trees, r, st);
    settle(g, b, trees, cars, r);
    return { ground: g, b: b, trees: trees, cars: cars, R: r, trk: trk };
  }
  // Round 9, Phase 1 (doku/stil.md «Belegungsraster»): every pixel of a town has one use, the ground's last
  // rect there (roadway, pavement, track, platform, square, lawn ...). The things on it are set only where
  // they are free: a building with its picture (it rises 0.75 of its height above its foot, the town hall's
  // flag, a house's roof and outline: the boxes measured on the pictures, test/pixfehler.js) on no roadway,
  // pavement, track or platform; else it is lowered until its picture ends before them, and left out if it
  // does not fit at 3. A tree's crown over no roadway, track, platform or building. A vehicle only on
  // asphalt, a square, a car park, a drive or gravel, a pixel clear of pavements, platforms and buildings
  // (moved along its way a little where it touches one, else left out); bikes stand in their rack.
  const PIC = (q, h) => {
    const t = q[0], e = t === 'hall' ? [0, 1, 0.75 * h + 5] : t === 'hall2' ? [1, 1, 0.75 * h + 1] : t === 'home' ? [1, 1, 8] : t === 'homeL' ? [1, 1, 7] : t === 'stadium' ? [0, 1, 9] : t === 'fount' ? [0, 0, 2] : [0, 0, 0.75 * h + 2];   // (round 9: a block's roof (parapet, plant) up to 2 pixels over its walls, test/pixfehler.js)
    return [Math.floor(q[1]) - e[0], Math.floor(q[2] - e[2]), Math.ceil(q[3]) + e[1], Math.ceil(q[4]) + (t === 'fount' ? 1 : 0)];
  };
  const CARBOX = (c) => { const x = c[0], y = c[1], ax = c[2], kd = c[3]; return kd === 1 ? (ax ? [x, y - 2, x + 8, y + 3] : [x, y - 2, x + 3, y + 8]) : kd === 3 ? [x - 1, y, x + 2, y + 4] : (ax ? [x, y - 1, x + 3, y + 2] : [x, y - 1, x + 2, y + 3]); };
  function settle(g, b, trees, cars, r) {
    const M0 = Math.ceil(r) + 40, W = 2 * M0, m = new Uint8Array(W * W), occ = new Uint8Array(W * W);
    const at = (x, y) => (x < -M0 || y < -M0 || x >= M0 || y >= M0) ? -1 : (y + M0) * W + x + M0;
    for (const q of g) for (let y = Math.max(q[1], -M0); y < Math.min(q[3], M0); y++) for (let x = Math.max(q[0], -M0); x < Math.min(q[2], M0); x++) m[at(x, y)] = q[4];
    const TRK = (v) => v === MAT.TBED || v === MAT.TRAIL || v === MAT.TSLEEP || v === MAT.PLATFORM || v === MAT.STAIRS;
    const noB = (v) => v === MAT.ASPH || v === MAT.MARK || v === MAT.WALK || TRK(v);
    const every = (bx, f) => { for (let y = Math.floor(bx[1]); y < Math.ceil(bx[3]); y++) for (let x = Math.floor(bx[0]); x < Math.ceil(bx[2]); x++) { const i = at(x, y); if (i < 0 || !f(m[i], i)) return false; } return true; };
    const PASS = new Set(['buffer', 'glasshall', 'canopy', 'shelter', 'pond']);
    const kept = [];
    for (const q of b) {
      if (PASS.has(q[0])) { kept.push(q); continue; }
      const fixed = q[0] === 'home' || q[0] === 'homeL' || q[0] === 'stadium' || q[0] === 'fount';
      let h = q[5], ok = every(PIC(q, h), (v) => !noB(v));
      while (!ok && !fixed && h > 3) { h--; ok = every(PIC(q, h), (v) => !noB(v)); }
      if (!ok) continue;
      q[5] = h; kept.push(q);
      every(PIC(q, h), (v, i) => { occ[i] = 1; return true; });
    }
    b.length = 0; for (const q of kept) b.push(q);
    for (let k = trees.length - 1; k >= 0; k--) {
      const t = trees[k], rr = t[2] || 2.2;
      if (!every([t[0] - rr - 0.5, t[1] - rr - 2.5, t[0] + rr + 0.5, t[1] + 0.5], (v, i) => !occ[i] && v !== MAT.ASPH && v !== MAT.MARK && !TRK(v))) trees.splice(k, 1);
    }
    const ON = (v) => v === MAT.ASPH || v === MAT.MARK || v === MAT.PLAZA || v === MAT.PARKING || v === MAT.DRIVE || v === MAT.GRAVEL;
    const fits = (c) => { const bx = CARBOX(c); if (c[3] === 3) return true; if (!every(bx, (v, i) => ON(v) && !occ[i])) return false; return every([bx[0] - 1, bx[1] - 1, bx[2] + 1, bx[3] + 1], (v, i) => v !== MAT.WALK && v !== MAT.PLATFORM && v !== MAT.STAIRS && !occ[i]); };
    for (let k = cars.length - 1; k >= 0; k--) {
      const c = cars[k];
      if (fits(c)) continue;
      let done = false;
      for (const d of [1, -1, 2, -2, 3, -3, 4, -4]) for (const [dx, dy] of c[2] ? [[d, 0], [0, d]] : [[0, d], [d, 0]]) { if (done) break; const q = [c[0] + dx, c[1] + dy, c[2], c[3]]; if (fits(q)) { c[0] = q[0]; c[1] = q[1]; done = true; } }
      if (!done) cars.splice(k, 1);
    }
  }
  // round 8 (phase 4: blind ends, stubs, side streets with a light square at the end): every street of a
  // plan ends at a street, a square, a yard or a turning circle. A street that stops in the green (3
  // pixels of it before, nothing to drive on within 16 beyond, inside the town's reach R: beyond R the
  // road from outside goes on) gets a turning circle if there is room (no building, no track under it),
  // a drive runs on to its house, else the stub is taken back to the street it leaves (lawn)
  function closeEnds(g, b, trees, r, st) {
    const M0 = r + 16, W = 2 * M0, n = W * W;
    const at = (x, y) => (x < -M0 || y < -M0 || x >= M0 || y >= M0) ? -1 : (y + M0) * W + x + M0;
    const m = new Uint8Array(n), bl = new Uint8Array(n);
    const paint = (q) => { for (let y = Math.max(q[1], -M0); y < Math.min(q[3], M0); y++) for (let x = Math.max(q[0], -M0); x < Math.min(q[2], M0); x++) m[at(x, y)] = q[4]; };
    for (const q of g) paint(q);
    for (const q of b) if (q[0] !== 'buffer') for (let y = Math.max(Math.floor(q[2]), -M0); y < Math.min(Math.ceil(q[4]), M0); y++) for (let x = Math.max(Math.floor(q[1]), -M0); x < Math.min(Math.ceil(q[3]), M0); x++) bl[at(x, y)] = 1;
    const ST = (v) => v === MAT.ASPH || v === MAT.MARK || v === MAT.DRIVE;
    const road = (i) => i >= 0 && !bl[i] && (ST(m[i]) || m[i] === MAT.PLAZA || m[i] === MAT.PARKING);
    const hard = (i) => i >= 0 && (bl[i] || (m[i] >= MAT.PLATFORM && m[i] <= MAT.STAIRS) || m[i] === MAT.HEDGE);
    const inR = (x, y) => x >= -r && y >= -r && x < r && y < r;
    const R = (x0, y0, x1, y1, v) => { const q = [x0, y0, x1, y1, v]; g.push(q); paint(q); };
    // (round 8, Phase 4, try 2: circles and lanes with no way in, their way under a block of houses): the
    // street that cannot be reached from the crossing of the avenues (5, 5) over the street, the squares
    // and the car parks (the tracks of the station crossed; not under a building) goes back to lawn,
    // before any end is closed; a piece at the plan's edge stays (the road from outside goes on there)
    const unlinked = () => {
      const seen = new Uint8Array(n), stk = [], s0 = at(5, 5), pass = (i) => i >= 0 && !bl[i] && (road(i) || (m[i] >= MAT.TBED && m[i] <= MAT.TRIM));
      if (!pass(s0)) return;
      seen[s0] = 1; stk.push(s0);
      while (stk.length) { const i = stk.pop(), x = i % W, y = (i - x) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= W) continue; const j = yy * W + xx; if (!seen[j] && pass(j)) { seen[j] = 1; stk.push(j); } } }
      for (let i0 = 0; i0 < n; i0++) {
        if (seen[i0] || !road(i0) || !(m[i0] === MAT.ASPH || m[i0] === MAT.MARK)) continue;
        const comp = [], q2 = [i0]; let keep = false; seen[i0] = 1;
        while (q2.length) {
          const i = q2.pop(), x = i % W, y = (i - x) / W; comp.push(i);
          if (!inR(x - M0, y - M0) || !(m[i] === MAT.ASPH || m[i] === MAT.MARK)) keep = true;   // (at the edge; a square or a drive in it: its own yard)
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= W) continue; const j = yy * W + xx; if (!seen[j] && road(j)) { seen[j] = 1; q2.push(j); } }
        }
        if (keep || comp.length < 12) continue;
        comp.sort((p, q) => p - q);
        for (let k = 0; k < comp.length;) { let e = k + 1; while (e < comp.length && comp[e] === comp[e - 1] + 1 && comp[e] % W) e++; const x = comp[k] % W, y = (comp[k] - x) / W; R(x - M0, y - M0, x - M0 + e - k, y - M0 + 1, MAT.LAWN); k = e; }
      }
    };
    unlinked();
    // first every end that can be joined on is joined (pass 0), then circles (1), then stubs taken back (2 on:
    // a stub taken back can leave another, an L in the green, which may join on now)
    const BUL = [];
    for (let pass = 0, more = true; pass < 7 && (more || pass < 3); pass++) {
      more = false;
      const done = new Set();
      for (let y = -M0; y < M0; y++) for (let x = -M0; x < M0; x++) {
        const i = at(x, y); if (!road(i) || !ST(m[i])) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = at(x + dx, y + dy);
          const atTrack = j >= 0 && m[j] >= MAT.TBED && m[j] <= MAT.TRIM;   // (a street there crosses; a drive there is taken back)
          if (j < 0 || road(j) || (atTrack && m[i] !== MAT.DRIVE) || !inR(x + dx, y + dy)) continue;
          if (!road(at(x - dx, y - dy)) || !road(at(x - 2 * dx, y - 2 * dy)) || !road(at(x - 3 * dx, y - 3 * dy))) continue;
          let across = false;
          for (let k = 2; k <= 16 && !across; k++) { const q = at(x + k * dx, y + k * dy); across = q < 0 || road(q); }
          if (across) continue;
          // the tip: the run of street along the stop, all stopping here
          const side = (s2) => { let k = 0; while (k < 20 && road(at(x + s2 * (k + 1) * dy, y + s2 * (k + 1) * dx)) && !road(at(x + s2 * (k + 1) * dy + dx, y + s2 * (k + 1) * dx + dy))) k++; return k; };
          const ka = side(-1), kb = side(1), w = ka + kb + 1;
          if (w > 12) continue;
          const wd = (x0, y0) => { let c = 1; for (const s2 of [1, -1]) for (let k = 1; k < 20; k++) { if (road(at(x0 + s2 * k * dy, y0 + s2 * k * dx))) c++; else break; } return c; };
          if (wd(x - 4 * dx, y - 4 * dy) >= 10) continue;   // (a turning circle's rim)
          let capped = true;   // (the side of a curving street has street ahead, a step further along)
          for (let k = 1; k <= 2 && capped; k++) for (let jj = -w - 2; jj <= w + 2 && capped; jj++) if (road(at(x + k * dx + jj * dy, y + k * dy + jj * dx))) capped = false;
          if (!capped) continue;
          // the tip's corners along the stop (a = −, b = +), its middle
          const ax = x - ka * dy, ay = y - ka * dx, bx = x + kb * dy, by = y + kb * dx;
          const key = Math.min(ax, bx) + ',' + Math.min(ay, by) + ',' + dx + ',' + dy;
          if (done.has(key) || BUL.some((u) => (x + 0.5 - u[0]) ** 2 + (y + 0.5 - u[1]) ** 2 < (u[2] + 2) ** 2)) continue;   // (not on a circle laid here)
          done.add(key);
          const mx = (ax + bx + 1) / 2 + dx * 0.5, my = (ay + by + 1) / 2 + dy * 0.5;   // the middle of the tip's edge
          // a drive: at its house (a building within 4 round its end: the yard in front of it), or on to it (within 6 ahead)
          if (atTrack) { if (pass < 2) continue; } else if (m[i] === MAT.DRIVE) {
            let near = false;
            for (let yy = -4; yy <= 4 && !near; yy++) for (let xx = -4; xx <= 4 && !near; xx++) { const q = at(x + xx, y + yy); near = q >= 0 && !!bl[q]; }
            if (near) continue;
            let hit = 0;
            for (let k = 1; k <= 6 && !hit; k++) for (let s2 = -ka; s2 <= kb && !hit; s2++) if (bl[at(x + k * dx + s2 * dy, y + k * dy + s2 * dx)]) hit = k;
            if (hit) { const k = hit - 1; if (k > 0) { R(Math.min(ax, bx, ax + k * dx), Math.min(ay, by, ay + k * dy), Math.max(ax, bx, bx + k * dx) + 1, Math.max(ay, by, by + k * dy) + 1, MAT.DRIVE); more = true; } continue; }
          }
          // on straight ahead to a street within 32, over lawn or pavement only (no lot, no building, no track)
          if (!atTrack) {
            let hit = 0;
            for (let k = 1; k <= (m[i] === MAT.DRIVE ? 6 : 32) && !hit; k++) {   // (a drive only a little: no long light line through the meadow)
              let all = true, bad = false;
              for (let s2 = -ka; s2 <= kb; s2++) { const q = at(x + k * dx + s2 * dy, y + k * dy + s2 * dx), v = q < 0 ? -1 : m[q]; if (!road(q)) all = false; if (q < 0 || bl[q] || !(v === 0 || v === MAT.LAWN || v === MAT.WALK || ST(v) || v === MAT.PLAZA || v === MAT.PARKING)) bad = true; }
              if (all) hit = k; else if (bad) break;
            }
            if (hit > 1) { const k = hit - 1; R(Math.min(ax, bx, ax + k * dx), Math.min(ay, by, ay + k * dy), Math.max(ax, bx, bx + k * dx) + 1, Math.max(ay, by, by + k * dy) + 1, m[i] === MAT.MARK ? MAT.ASPH : m[i]); more = true; continue; }
          }
          if (pass < 1) continue;
          // a turning circle (narrow streets a small one), its middle a little beyond the tip
          let rad = 0, cx = 0, cy = 0;
          if (m[i] !== MAT.DRIVE) for (const rr of st >= 2 ? [6, 5] : [5]) {   // (a drive with no house ahead is taken back, no circle)
            const qx = mx + dx * (rr - 2), qy = my + dy * (rr - 2);
            let ok = true;
            for (let yy = Math.floor(qy - rr - 2); yy <= qy + rr + 2 && ok; yy++) for (let xx = Math.floor(qx - rr - 2); xx <= qx + rr + 2 && ok; xx++) {
              if ((xx + 0.5 - qx) ** 2 + (yy + 0.5 - qy) ** 2 > (rr + 1) ** 2) continue;
              if (hard(at(xx, yy))) ok = false;
            }
            if (ok) { rad = rr; cx = qx; cy = qy; break; }
          }
          const free = rad > 0;
          if (free) {
            for (const [rr, mm] of [[rad + 1.5, MAT.WALK], [rad + 0.5, MAT.ASPH]]) for (let yy = Math.floor(cy - rr); yy < cy + rr; yy++) {
              const hw = Math.sqrt(Math.max(0, rr * rr - (yy + 0.5 - cy) * (yy + 0.5 - cy)));
              const xa = Math.round(cx - hw), xb = Math.round(cx + hw);
              if (mm !== MAT.WALK) { if (xb > xa) R(xa, yy, xb, yy + 1, mm); continue; }
              // (the pavement ring not over a square, a car park or a street beside it: a bus there stays on its square)
              for (let x0 = xa; x0 < xb;) {
                const keep = (x) => { const v = m[at(x, yy)]; return road(at(x, yy)) || v === MAT.WALK; };
                if (keep(x0)) { x0++; continue; }
                let x1 = x0; while (x1 < xb && !keep(x1)) x1++;
                R(x0, yy, x1, yy + 1, mm); x0 = x1;
              }
            }
            for (let k = trees.length - 1; k >= 0; k--) if ((trees[k][0] - cx) ** 2 + (trees[k][1] - cy) ** 2 < (rad + 2) ** 2) trees.splice(k, 1);
            BUL.push([cx, cy, rad]);
            more = true;
            continue;
          }
          if (pass < 2) continue;
          // else back to the street it leaves: the stub's cross-section, step by step, while its sides are free
          let k = 0;
          const clear = (t) => { for (let s2 = -ka; s2 <= kb; s2++) if (!road(at(x - t * dx + s2 * dy, y - t * dy + s2 * dx))) return false; return !road(at(ax - ka * 0 - dy - t * dx, ay - dx - t * dy)) && !road(at(bx + dy - t * dx, by + dx - t * dy)); };
          while (k < 40 && clear(k)) k++;
          if (k > 0 && k < 40) {
            const sm = m[at(ax - dy, ay - dx)], fill = sm === MAT.GARDEN || sm === MAT.WALK ? sm : MAT.LAWN;   // (in a garden garden, on a pavement pavement)
            R(Math.min(ax, bx, ax - (k - 1) * dx), Math.min(ay, by, ay - (k - 1) * dy), Math.max(ax, bx, bx - (k - 1) * dx) + 1, Math.max(ay, by, by - (k - 1) * dy) + 1, fill);
            more = true;
          }
        }
      }
    }
  }
  // houses on their lots in a cell (x0..x1 × y0..y1): two or four lots, a house set back from the
  // street (its front to the street), a lawn behind, a hedge between the lots, a drive to the street
  function homeLots(R, B, T, x0, y0, x1, y1, turn, sd, two) {
    // round 4 (second review): the houses of a cell side by side on one street (the upper one, or the
    // lower one at homes2), each 7 × 6 on its lot with the garden behind, a hedge between the lots and
    // a drive to the street; no house behind another (they read as a heap)
    const top = (turn & 1) === 0, hw = Math.floor((x1 - x0) / 2), lots = two ? [[x0, x1]] : [[x0, x0 + hw], [x0 + hw, x1]];
    let k = 0;
    for (const [a, e] of lots) {
      k++;
      R(a, y0, e, y1, MAT.GARDEN);
      if (e < x1) R(e - 1, y0 + (top ? 7 : 0), e, y1 - (top ? 0 : 7), MAT.HEDGE);
      const v = (sd + k * 5 + turn) & 7, L = two && (v === 3 || v === 6), w = L ? 9 : 7;
      // (review 6.5: the roof of a house facing the street above reached over that street: its front and
      // roof rise about 8 art pixels above its foot) a house on the upper street stands 7 below its edge
      const hx = a + 1 + (k === 1 ? 0 : 1), hy = top ? Math.min(y0 + 7, y1 - 7) : y1 - 7;
      B(L ? 'homeL' : 'home', hx, hy, hx + w, hy + 6, 5, v);
      const dx = Math.min(e - 3, hx + w);
      if (top) R(dx, y0, dx + 2, hy + 6, MAT.DRIVE); else R(dx, hy, dx + 2, y1, MAT.DRIVE);
      // (review 6.5: two trees on every block read as a pair at its corners) one tree in a garden behind a
      // house on the lower street, in one of the lots
      if (!top && (lots.length === 1 || k === 1 + (sd & 1))) T(a + 4, y0 + 3, 2.3);
    }
  }
  // the plan of the other buildings: a yard on the grid, by kind (2 factory, 3 port, 4 defence,
  // 5 air defence and radar, 6 airfield, 7 silo) and stage; the picture puts its things on it
  function yardPlan(kind, st) {
    const g = [], b = [];
    // 25.12.2026, «Rework» (src/06p_rework.js): the picture brings its ground and its own clearing along; under it the
    // land stays as it is, forest and fields up to its fences
    const rw = G.PIX_STYLE && G.PIX_STYLE.rework && G.PIX_STYLE.reworkR && G.PIX_STYLE.reworkR[kind];
    if (rw) {
      const q = rw[st];
      return { ground: g, b: b, trees: [], cars: [], R: Math.round(Math.max(q[0], Math.min(q[1], q[2]))), organic: true };
    }
    const R = (x0, y0, x1, y1, m) => g.push([x0, y0, x1, y1, m]);
    // as large as the picture's square (src/06d_pixart.js: SIZE for factory, port, airfield, MSIZE for the military) and a rim
    const PS = (G.PIX_VIEW && G.PIX_VIEW.s) || 3, n = (kind === 2 || kind === 3 || kind === 6 ? [8, 11, 14, 18, 24] : [8, 10, 12, 15, 19])[st];
    const r = Math.round(PS * n / 2 + (kind === 2 ? 4 : kind === 6 ? 6 : kind === 3 ? 10 : 3));   // (round 11: the port a wider yard)
    // Round 12, block 4 (point 16): a factory and the military stand on the town's light paving in a
    // patch of its own shape, no grey square of gravel or concrete with joints (no fence): row by row,
    // its edge in two slow waves by the kind and the stage, so no two read alike; the soft rim of worn
    // grass round it as round a town (planGround, organic)
    const blob = function (rx, ry, seed) {
      const p1 = hash(kind, st, 530 + seed) * 6.283, p2 = hash(st, kind, 531 + seed) * 6.283;
      for (let y = -ry; y <= ry; y++) {
        // (round 13, block 3, point 10: stronger and slower waves, left and right apart, so no edge
        // reads as a straight side or a rounded square)
        const f = Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) * (y / (ry + 0.5)))), w = 1 + 0.14 * Math.sin(y * 0.21 + p1) + 0.07 * Math.sin(y * 0.63 + p2);
        const a = Math.round(rx * f * w * (1 + 0.12 * Math.sin(y * 0.29 + p2))), c = Math.round(rx * f * w * (1 + 0.12 * Math.sin(y * 0.37 + p1 + 2)));
        if (a + c > 1) R(-a, y, c + 1, y + 1, MAT.PLAZA);
      }
    };
    if (kind === 2) {          // factory (round 12: on a patch of paving, before a gravel yard and a concrete apron)
      blob(r - 1, r - 2, 0);   // (round 13, block 3: no straight drive across it any more)
    } else if (kind === 3) {   // port: a paved quay; the landscape lays it along the coast (render, kind 3)
      // round 11 (review of block 3: «the port a square slab on the meadow»): the quay's concrete only
      // under the picture, round it on the land side a road, a car park and strips of lawn
      // round 13, block 3 (point 10): no square yard with a road, a car park and strips of lawn round
      // it any more: a patch of paving of its own shape, as under a factory, a little wider than the
      // picture; toward the water the quay edge comes from the coast (render)
      blob(r - 4, r - 4, 2);
    } else if (kind === 6) {   // airfield: a straight runway across, an apron and a taxiway
      // 16.12.2026: the picture brings runway, taxiways and apron itself (src/06d_pixart.js, airfield);
      // under it only a mown meadow with round corners, a little wider (it shows between the taxiways)
      const aw = [21, 25, 30, 36, 44][st] + 2, ah = [18, 20, 24, 27, 29][st] + 2;
      for (let y = -ah; y <= ah; y++) { const c = Math.max(0, Math.abs(y) - ah + 5); R(-aw + c, y, aw - c, y + 1, MAT.LAWN); }
    } else {                   // military (round 12: a patch of paving, before concrete in a fenced square)
      blob(r - 1, r - 1, 1);
    }
    return { ground: g, b: b, trees: [], cars: [], R: r, organic: kind !== 6 };
  }
  // the plan of a building kind (1 town .. 7 silo) at a stage (0 A .. 4 E); null: none (the
  // medieval towns, laid aside, keep their round ground)
  // (round 5) st may carry, from bit 3 on, the directions in which a rail leaves a town (1 east, 2
  // west, 4 south, 8 north): the town grows along those (cityPlan)
  // Round 10, block 2: the modern town, simple. One plan per picture stage (0 to 5, G.PixArt.cstage),
  // no forms, no station, no side streets: main avenues only (one across, from stage 1 one down, at
  // stage 5 two more), the blocks between them full of buildings, high in the middle and lower
  // outward (a tower, an office block, a low block or a house by the distance from the middle). Its
  // half size R stays below half the least distance between two buildings (90 art pixels): a town
  // never reaches a neighbour, and the page takes a smaller stage where its border is nearer
  // (G.pixCityLevel). Ground: concrete under the lots, asphalt on the avenues; round it a clean
  // clearing (planGround, pl.simple).
  const CITY10R = [11, 19, 24, 30, 35, 42];
  function cityPlan10(st) {
    const RT = CITY10R[st], g = [], b = [], C = 8;
    const fp = (x, y) => Math.max(Math.abs(x), Math.abs(y)) * 0.55 + Math.hypot(x, y) * 0.45;   // the town's outline: between square and round
    // the blocks along one axis, from the middle outward: [from, to) each; the avenues between them
    // (4 wide: the face of the row in front rises over less). Across: an avenue through the middle
    // always; down: from stage 1; at stage 5 a second ring of avenues after two blocks.
    const axis = (mid, AV) => {
      const bl = [], av = mid ? [[-AV / 2, AV / 2]] : [];
      let p = mid ? AV / 2 : 0;
      for (let i = 0; p < RT + 2; i++) {
        if (st >= 5 && i === 2) { av.push([p, p + AV], [-p - AV, -p]); p += AV; }
        bl.push([p, p + C], [-p - C, -p]); p += C;
      }
      return { bl: bl, av: av };
    };
    const AX = axis(st >= 1, 4), AY = axis(true, 6);   // (the avenues across 6 wide: the faces of the row below them rise over 4)
    let R = 0;
    for (const by of AY.bl) for (const bx of AX.bl) {
      const x0 = bx[0], x1 = bx[1], y0 = by[0], y1 = by[1], cxm = (x0 + x1) / 2, cym = (y0 + y1) / 2;
      if (fp(cxm, cym) > RT - 3) continue;   // the block's middle inside the outline (its corner may stand out a little)
      R = Math.max(R, Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1));
      g.push([x0, y0, x1, y1, MAT.CONC]);   // (the block's ground whole: two pixels of square between the buildings, no lanes)
      const d = fp(cxm, cym) / RT, v = Math.floor(hash(x0 + 40, y0 + 40, 140 + st) * 3), hv = hash(x0 + 40, y0 + 40, 150);
      // heights: a few towers in the middle, offices round them, low blocks and houses outward (high
      // towers everywhere read as a bar chart: the face of a row covers the row behind it)
      const X0 = x0 + 1, Y0 = y0 + 1, X1 = x1 - 1, Y1 = y1 - 1;
      if (st >= 2 && d < 0.34) b.push(['glass', X0, Y0, X1, Y1, Math.round(12 + st * 2.5 + hv * 4 - d * 8), v]);
      else if (st >= 1 && d < 0.7) b.push(['office', X0, Y0, X1, Y1, Math.round(4 + hv * 1.5), v]);
      else if (d < 0.9 || st >= 3) b.push(['low', X0, Y0, X1, Y1, 2, v]);
      else b.push(['home', X0, Y0, X1, Y1, 6, (x0 * 3 + y0) & 7]);
    }
    // the avenues, as far as the blocks reach
    for (const a of AY.av) g.unshift([-R, a[0], R, a[1], MAT.ASPH]);
    for (const a of AX.av) g.unshift([a[0], -R, a[1], R, MAT.ASPH]);
    return { R: R, ground: g, b: b, trees: [], cars: [], trk: null, simple: true };
  }
  // Round 11, block 3: the modern town in the landscape. Four variants per stage (G.pixCityVar picks
  // the one with the fewest lots on water for a place, so the town follows the coast and the lakes):
  //  - an irregular outline (two slow waves round the middle), never beyond the round 10 town's reach
  //    (its R: the neighbours and the border stay as they were, G.pixStage);
  //  - the main avenues slightly slanted (a step every 5 or 6 pixels, each half its own), straight
  //    at the middle and at the rim, where the roads out of the town go on;
  //  - blocks of different sizes, cut back where an avenue runs, a lane of asphalt between them;
  //  - high in the core (glass towers with a technical top), offices with plant on the roof round it,
  //    low blocks further out, houses with gardens at the rim and a few beyond it (the town frays out);
  //    a square with a fountain in the middle, a park here and there.
  // Only the few building kinds of cityModern (an atlas of pieces), no new ones.
  const CITY11V = 1;   // plan «Städte besser erkennbar» (14.12.2026): one picture per stage, so a town's level reads at a glance (round 11 to 15: 8 variants, so a town found one that kept off a river or the coast)
  // Round 11, new block 3 (doku/pixel-auftrag.md, «Änderung Block 3»): the town as a dense heap, no
  // streets in it (the town of round 3 as the start, seen straight from above). A core round the middle
  // and two to four annexes at the rim whose directions change with the stage and the variant (the
  // place picks the variant with the fewest buildings on water, G.pixCityVar, so they grow away from
  // it). The buildings stand in staggered rows of different widths with a joint of light paving; towers in the core (more and higher with every stage), blocks round them, outside
  // houses with gardens; trees in gaps, more outward; the paving's rim ragged into the grass.
  // plan «Stadt alle 10 Level» (14.12.2026): 14 stages (G.PixArt.CLEV). rk is the stage in order of
  // size; the six stages from before keep their picture exactly (their seed SEED[rk] and the old stage
  // OLD[rk] for every threshold): rk 5 (level 20) is new between the old 4 and 5, rk 6 is the old 5
  // (level 30), rk 7 to 13 (levels 40 to 100) are new. The new ones grow a little wider (R up to 45,
  // half the least distance between two towns) and mostly higher and denser: more and taller towers,
  // taller offices, fewer gaps.
  const SEED = [0, 1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 11, 12, 13], OLD = [0, 1, 2, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5];
  const RNEW = { 5: 38, 7: 42, 8: 43, 9: 43, 10: 44, 11: 44, 12: 45, 13: 45 };
  function cityPlan12(rk, vr) {
    const st = SEED[rk], so = OLD[rk], up = Math.max(0, rk - 6);
    const RM = RNEW[rk] || Math.max(cityPlan10(st).R, st === 0 ? 15 : 0), N = RM, g = [], b = [], trees = [];   // (round 12, point 15: the first stage room for a tower, blocks and houses)
    const R = (x0, y0, x1, y1, m) => { x0 = Math.max(-N, x0); y0 = Math.max(-N, y0); x1 = Math.min(N + 1, x1); y1 = Math.min(N + 1, y1); if (x1 > x0 && y1 > y0) g.push([x0, y0, x1, y1, m]); };
    const hs = (a, c, k) => hash(a + 97 * vr, c + 31 * st, k);
    // the shape: a wobbling core and the annexes (discs at the rim)
    // (round 13: the core a little wider, room for the larger lots)
    const rc = N * (so === 0 ? 0.66 : so <= 2 ? 0.62 : 0.6), p1 = hs(1, 2, 501) * 6.283, p2 = hs(3, 4, 502) * 6.283;
    const nL = 2 + (so >= 3 ? 1 : 0) + (so >= 5 ? 1 : 0), LB = [];
    const a0 = hs(5, 6, 503) * 6.283;
    for (let k = 0; k < nL; k++) {
      const th = a0 + k * 6.283 / nL + (hs(k, 7, 504) - 0.5) * 1.2, dd = rc * (0.75 + hs(k, 8, 505) * 0.25), rr = N * (0.24 + hs(k, 9, 506) * 0.14);
      const cx = Math.cos(th) * dd, cy = Math.sin(th) * dd, lim = N - 2 - rr;
      const f = Math.hypot(cx, cy) > lim ? lim / Math.hypot(cx, cy) : 1;
      LB.push([cx * f, cy * f, rr]);
    }
    const core = (x, y) => { const th = Math.atan2(y, x); return Math.hypot(x, y) / (rc * (1 + 0.1 * Math.sin(2 * th + p1) + 0.07 * Math.sin(3 * th + p2))); };
    const inShape = (x, y) => { if (core(x, y) < 1) return 1; for (const l of LB) if (Math.hypot(x - l[0], y - l[1]) < l[2]) return 2; return 0; };
    // rows of buildings: heights 5 to 8, widths by the zone, each row shifted, a joint of 2 art pixels (the fronts cover one)
    // (feedback on the new block 3: «more town as in round 3»: big grey blocks and towers rule, the houses
    // with red roofs only a narrow rim right outside, fewer at the small stages)
    const OUT = so <= 1 ? 0.88 : 0.8, LOTS = [];
    let y = -N + 1, row = 0;
    // (round 13, point 4: fewer, larger buildings, the rows 7 to 10 high, the lots 9 to 14 wide; a
    // town reads by a few big masses, as in round 3, not by many small parts)
    while (y < N - 3) {
      const rh = 7 + Math.floor(hs(row, 11, 510) * 4);
      let x = -N + 1 + Math.floor(hs(row, 12, 511) * 4);
      let col = 0;
      while (x < N - 3) {
        const cx = x + 3, cy = y + rh / 2, d = Math.hypot(cx, cy) / N, out = d > OUT;
        const w = out ? 9 + Math.floor(hs(row, col, 512) * 3) : 9 + Math.floor(hs(row, col, 513) * 6);
        const x1 = Math.min(N, x + w), y1 = Math.min(N, y + rh);
        const z = inShape((x + x1) / 2, (y + y1) / 2);
        if (z && x1 - x >= 4) LOTS.push([d, x, y, x1, y1, z, hs(x, y, 514)]);
        x = x1 + 2; col++;
      }
      y += rh + 2; row++;
    }
    // the light paving under the whole heap (laid first), the houses' lots too; its rim ragged
    for (const q of LOTS) {
      const [, x0, y0, x1, y1] = q;
      const rim = core((x0 + x1) / 2, (y0 + y1) / 2) > 0.8;
      R(x0 - 1, y0 - 1, x1 + (rim && hs(x0, y0, 515) < 0.5 ? 0 : 1), y1 + (rim && hs(y0, x0, 516) < 0.5 ? 0 : 1), MAT.PLAZA);   // (review 2: the pavement's joints read as rows of dots: the calm staggered stones of a square)
    }
    // high in the core, low outside: the lots nearest the middle the towers, more and clearly higher with
    // each stage (the stage is read at the middle, as in Polytopia; their long shadows fall on the paving)
    LOTS.sort((u, w) => u[0] - w[0]);
    // (round 12, point 15: from the first stage a small town: one tower in the middle, two at the second,
    // red houses at the rim; the highest of each town a crown with a helipad, G.PixArt gtower v 3)
    // (round 13, point 4: fewer houses with red roofs at the rim)
    const nG = [1, 1, 2, 3, 4, 4, 5, 6, 6, 7, 7, 8, 8, 9][rk], hG = [8, 10, 12, 16, 20, 22, 24, 27, 30, 33, 36, 39, 42, 46][rk], nH = [1, 1, 2, 2, 3, 3, 4, 4, 4, 4, 3, 3, 3, 3][rk];   // (plan «Stadt alle 10 Level»: rk, 14 stages)   // (round 13, point 5: fewer towers, each counted at a glance)
    let k = 0, sq = so >= 2, homes = 0, RES = null, tw = 0;
    // (round 13, review of point 5: «the towers stand one over the other, their dark fronts melt into one
    // column»): a tower only where no other tower stands in the same column near it (its front falls
    // down the screen), so each one is a dark front of its own on light ground
    const TW = [], stacked = (a0, a1, cy) => TW.some((t) => a0 < t[1] + 2 && a1 > t[0] - 2 && Math.abs(cy - t[2]) <= 28);
    for (const q of LOTS) {
      const [d, x0, y0, x1, y1, , hv] = q;
      const w = x1 - x0, h = y1 - y0;
      // the square from stage 2: the lot nearest the middle, paved, a tree on it (no fountain: its light
      // blue disc read as a glass dome; review of the new block 3: a square of its own size cut away
      // every lot it touched and left half a town of empty paving)
      if (sq && d <= 0.6) { sq = false; R(x0, y0, x1, y1, MAT.LAWN); trees.push([x0 + Math.floor(w / 2) - 1, y0 + Math.floor(h / 2) - 1, 2.6]); if (w >= 9) trees.push([x0 + 1, y0 + 1, 2.2]); continue; }   // (round 13: a small park, green, not a dark patch of paving in the towers' shadow)
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, ml = Math.hypot(mx, my) || 1, rimLot = d > OUT || !inShape(mx + mx / ml * 7, my + my / ml * 7);   // (a lot at the shape's edge: outward of it lies no town)
      if (rimLot && homes < nH && w >= 7 && d > 0.45 && k > 0) {   // (round 13, point 8: the tower first)   // (round 12, point 15: from the first stage)   // the rim: a house with a strip of garden and a tree beside it
        homes++;
        b.push(['home', x0, y0, x0 + 6, y0 + 5, 5, Math.floor(hv * 8)]);
        if (w >= 8) R(x0 + 6, y0, x1, y1, MAT.GARDEN);
        if (hv > 0.4) trees.push([x0 + Math.min(w - 2, 7), y0 + Math.min(h - 2, 4), 2.2]);
        continue;
      }
      // (round 13, point 4: fewer gaps, none in the small towns: one mass)
      if (k >= nG && so >= 3 && hv < (d < 0.35 ? 0.07 : rimLot ? 0.25 : 0.12) * (up ? 0.5 : 1)) { R(x0, y0, x1, y1, MAT.LAWN); trees.push([x0 + Math.floor(w / 2) - 1, y0 + Math.floor(h / 2) - 1, 2.4]); continue; }   // a gap: grass and a tree (more of them outward)
      // (review of the new block 3: «the core a grid of grey boxes»): a tower a square of 5 to 7 set
      // somewhere in its lot, the paving round it takes its shadow; the other blocks give up a pixel on
      // one side or two by the place, so the joints run unevenly
      const h2 = hash(x0 + 7 * vr, y0 + 3 * st, 517), ix0 = x0 + (h2 < 0.25 ? 1 : 0), iy0 = y0 + (h2 >= 0.5 && h2 < 0.75 ? 1 : 0), ix1 = x1 - (h2 >= 0.25 && h2 < 0.5 ? 1 : 0), iy1 = y1 - (h2 >= 0.75 ? 1 : 0);
      if (RES && x0 < RES[2] + 1 && x1 > RES[0] - 1 && y0 < RES[3] + 1 && y1 > RES[1] - 1) continue;   // under the highest tower's foot: the paving
      if (k === 0) {
        // (round 12, point 13: the highest tower of a town, wider than its lot (8 or 9 at the large
        // stages), centred on it; the lots it reaches into stay paving round its foot; its roof the helipad)
        const e = so >= 3 ? (up >= 3 ? 10 : 9) : 8, gx = Math.round((x0 + x1 - e) / 2), gy = Math.round((y0 + y1 - e) / 2);
        RES = [gx, gy, gx + e, gy + e]; TW.push([gx, gx + e, gy + e / 2]); tw = 1;
        R(gx - 1, gy - 1, gx + e + 1, gy + e + 1, MAT.PLAZA);
        b.push(['glass', gx, gy, gx + e, gy + e, hG + 3, 3]);
      } else if (tw < nG && d < 0.85 && !stacked(ix0 + 1, ix1 - 1, (y0 + y1) / 2)) {
        // (round 13, point 4: a tower stands on a low base that fills its lot, one big building, not a
        // tower alone on a square of paving; the lot in 1 to 4, the base's height in 7, the tower in 8 to 10)
        const e = Math.min(w - 2, h - 2, 5 + Math.floor(hv * 3)), gx = ix0 + 1 + Math.floor(h2 * (ix1 - ix0 - e - 1)), gy = iy0 + 1 + Math.floor(hv * (iy1 - iy0 - e - 1));
        TW.push([gx, gx + e, gy + e / 2]); tw++;
        b.push(['glass', ix0, iy0, ix1, iy1, Math.max(6, hG - Math.round(d * 10) - (k & 1) * 2), Math.floor(hv * 3), 2, gx, gy, e]);
      }
      else if (d < 0.6) b.push(['office', ix0, iy0, ix1, iy1, Math.round(4 + (1 - d) * 3 + hv) + Math.floor(up * (1.4 - d)), Math.floor(hv * 3)]);
      else b.push([hv < 0.5 ? 'slab' : 'low', ix0, iy0, ix1, iy1, (hv < 0.5 ? 3 : 2) + (up >= 4 ? 1 : 0), Math.floor(hv * 3)]);
      k++;
    }
    return { R: RM, ground: g, b: b, trees: trees, cars: [], trk: null, simple: true, organic: true };
  }

  function plan(kind, st) {
    if (G.PIX_STYLE && G.PIX_STYLE.era === 'mittelalter' && kind === 1) return null;
    if (kind < 1 || kind > 7) return null;
    const key = kind * 65536 + (st & (kind === 1 ? 63 : 7));   // (round 10: a town by its stage alone; round 11: and its variant)
    let p = PLANS.get(key);
    // (round 7) from bit 7: the variant (3 bits), the form (3 bits), its axis and side (src/06_view.js railDirs)
    if (!p && kind === 1) { p = CITY11V <= 1 ? cityPlan12(Math.min(13, st & 15), 0) : cityPlan12(Math.min(5, st & 7), ((st >> 3) & 7) % CITY11V);   // (plan «Stadt alle 10 Level»: one picture per stage, the stage in bits 0 to 3)
    p.code = st & 63; PLANS.set(key, p); }   // (plan «Städte besser erkennbar»: one variant, CITY11V 1)   // round 11: the town in the landscape, its variant from bit 3   // round 10: the simple town (its rails' directions play no part)
    if (!p) { p = kind === 1 ? cityPlan(st & 7, (st >> 3) & 15, (st >> 7) & 7, (st >> 10) & 7, (st >> 13) & 1, (st >> 14) & 1) : yardPlan(kind, st & 7); p.code = kind === 1 ? st : st & 7; PLANS.set(key, p); }
    return p;
  }
  // round 7: the largest reach of a town's plan at a stage over all its forms (in art pixels), for
  // what must hold the whole town whatever its form (buckets of the tiles, the rail's way out)
  const CITYR = [];
  function cityR(st) {
    st &= CITY11V <= 1 ? 15 : 7;
    if (CITYR[st] !== undefined) return CITYR[st];
    let r = plan(1, st) ? plan(1, st).R : 0;
    if (plan(1, st) && plan(1, st).simple) return (CITYR[st] = r);   // (round 10: one form)
    for (let f = 1; f <= 5; f++) for (let ax = 0; ax < 2; ax++) for (let sd = 0; sd < 2; sd++) { const p = plan(1, st + ((f << 10) | (ax << 13) | (sd << 14))); if (p) r = Math.max(r, p.R); }
    return (CITYR[st] = r);
  }
  // The small houses round a town (round 2), the same for the worker (their gardens) and the page
  // (their pictures): along the four roads out of the town (the game's roads run straight across
  // and down), on both sides, denser near the town, only on land. Returns per house: art pixel x, y
  // (of the full size, on the whole map: the middle of its foot), a number 0..1 for extras, the side.
  // round 3: `others` (x, y, radius in art pixels of the full size, on the whole map) are the other
  // buildings near: no house on their ground. The modern era (G.PIX_STYLE.era): fewer, smaller
  // houses in a suburb close to the town, thinning out fast, and one farm a little further out
  // (extra >= 0.9 marks it: the page draws a farm, house, barn and silo).
  function townHouses(src, tx, ty, stg, fdx, fdy, R, K, others, rails) {
    const modern = !G.PIX_STYLE || G.PIX_STYLE.era !== 'mittelalter';
    if (modern) return [];   // round 10: the modern town keeps to its own picture (before: suburb, houses growing outward)
    const out = [], W = src.W, H = src.H, land = src.pk, reach = modern ? 5 + stg * 4 : 10 + stg * 7, step = modern ? 7 : 9;
    const cx = (tx + 0.5) * K + fdx + src.ox * K, cy = (ty + 0.5) * K + fdy + src.oy * K;
    const landAt = function (ax, ay) { const x = Math.floor(ax / K) - src.ox, y = Math.floor(ay / K) - src.oy; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false; const t = y * W + x; return (land[t] & 1) && (land[t - 1] & 1) && (land[t + 1] & 1) && (land[t - W] & 1) && (land[t + W] & 1) && !(src.hasFeat && ((land[t] >> 4) & 3)); };   // not on a river
    const free = function (ax, ay) {
      if (!others) return true;
      for (let q = 0; q < others.length; q += 3) { const dx = ax - others[q], dy = ay - others[q + 1], r = others[q + 2] + 7; if (dx * dx + dy * dy < r * r) return false; }
      return true;
    };
    for (let dir = 0; dir < 4; dir++) {
      const ux = dir === 0 ? 1 : dir === 1 ? -1 : 0, uy = dir === 2 ? 1 : dir === 3 ? -1 : 0;
      for (let t = R + 6; t < R + reach + (modern ? 14 : 0); t += step) for (const side of [-1, 1]) {
        const h0 = tx * 7 + dir * 31 + Math.round(t), h1 = ty * 7 + side * 13, far = modern && t >= R + reach;
        const p = modern ? (far ? (side > 0 && hash(tx, ty, 98 + dir) < 0.35 ? 1 : 0) : 0.75 - (t - R) / (reach + 4)) : 0.95 - (t - R) / (reach + 6);
        if (hash(h0, h1, 96) > p) continue;
        const off = (modern ? 11 : 12) + Math.floor(hash(h0, h1, 97) * 3), ax = Math.round(cx + ux * t - uy * side * off), ay = Math.round(cy + uy * t + ux * side * off);
        if (!landAt(ax, ay) || !free(ax, ay)) continue;
        if (rails && rails.size) {   // not on a track, nor on the road beside it (one tile round)
          const hx = Math.floor(ax / K) - src.ox, hy = Math.floor(ay / K) - src.oy;
          let near = false;
          for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (rails.has((hy + dy) * 65536 + hx + dx)) { near = true; break; }
          if (near) continue;
        }
        out.push(ax, ay, far ? 0.9 + hash(h0, h1, 100) * 0.09 : hash(h0, h1, 100) * 0.89, side);
        if (far) break;
      }
    }
    return out;
  }
  // Round 4, modern: the suburb. Houses only along a road out of the town, on its side away from the
  // rail (the roads run on the lower side of a rail across, on the right of one down: src/06_view.js
  // roadShape), each facing the road with its drive; thinning out; at the end of one road a farm.
  // Returns per house: x, y (its middle, art pixels of the full size on the whole map), extra (from
  // 0.9: a farm), o (0 along a road across: the house below it; 1 along a road down: right of it).
  // A road is where a rail leaves the town (rails: tiles y · 65536 + x); none: no suburb.
  const SUB = { gap: 13, off: 13, offA: 22, offD: 17, farm: 20 };
  function suburb(src, tx, ty, stg, R, K, others, rails) {
    const out = [], W = src.W, H = src.H, land = src.pk, reach = 10 + stg * 7;
    const cx = (tx + 0.5) * K + src.ox * K, cy = (ty + 0.5) * K + src.oy * K;
    const landAt = function (ax, ay) { const x = Math.floor(ax / K) - src.ox, y = Math.floor(ay / K) - src.oy; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false; const t = y * W + x; return (land[t] & 1) && (land[t - 1] & 1) && (land[t + 1] & 1) && (land[t - W] & 1) && (land[t + W] & 1) && !(src.hasFeat && ((land[t] >> 4) & 3)); };
    const free = function (ax, ay, r) {
      if (!others) return true;
      for (let q = 0; q < others.length; q += 3) { const dx = Math.abs(ax - others[q]), dy = Math.abs(ay - others[q + 1]), rr = others[q + 2] + r; if (dx < rr && dy < rr) return false; }
      return true;
    };
    // a rail within 8 art pixels of the house (the middle of a rail's tile; on maps with many art pixels per tile the tile is wide)
    // (round 7: the farm is bigger than a house, its own reach rr: no farm on a branch line)
    const railAt = function (ax, ay, rr) {
      if (!rails || !rails.size) return false;
      const D = rr || 8, hx = Math.floor(ax / K) - src.ox, hy = Math.floor(ay / K) - src.oy, r = Math.ceil(D / K);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (!rails.has((hy + dy) * 65536 + hx + dx)) continue;
        if (Math.abs((hx + dx + src.ox + 0.5) * K - ax) < D + K / 2 - 0.5 && Math.abs((hy + dy + src.oy + 0.5) * K - ay) < D + K / 2 - 0.5 && (Math.abs((hx + dx + src.ox + 0.5) * K - ax) < D || Math.abs((hy + dy + src.oy + 0.5) * K - ay) < D)) return true;
      }
      return false;
    };
    // a rail tile's middle (where its track runs) inside the box x0..x1, y0..y1 round (ax, ay)
    const railBox = function (ax, ay, x0, x1, y0, y1) {
      if (!rails || !rails.size) return false;
      const h = K / 2, X0 = Math.floor((ax + x0 - h) / K) - src.ox, X1 = Math.floor((ax + x1 + h) / K) - src.ox, Y0 = Math.floor((ay + y0 - h) / K) - src.oy, Y1 = Math.floor((ay + y1 + h) / K) - src.oy;
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        if (!rails.has(y * 65536 + x)) continue;
        const mx = (x + src.ox + 0.5) * K, my = (y + src.oy + 0.5) * K;
        if (mx > ax + x0 && mx < ax + x1 && my > ay + y0 && my < ay + y1) return true;
      }
      return false;
    };
    let farmDone = false;
    for (let dir = 0; dir < 4; dir++) {
      const ux = dir === 0 ? 1 : dir === 1 ? -1 : 0, uy = dir === 2 ? 1 : dir === 3 ? -1 : 0, across = uy === 0;
      // is there a rail (and so a road) leaving the town this way?
      let road = false;
      if (rails && rails.size) for (let k = 1; k <= Math.ceil(R / K) + 2 && !road; k++) if (rails.has((ty + uy * k) * 65536 + tx + ux * k)) road = true;
      if (!road) continue;
      for (let t = R + 16; t < R + reach + 7; t += SUB.gap) {   // (review 7.3: houses on the turning circle at the end of the street: 7 further out)
        const h0 = tx * 7 + dir * 31 + Math.round(t), h1 = ty * 7 + 13;
        if (hash(h0, h1, 96) > 0.85 - (t - R) / (reach + 10)) continue;
        // (round 8, Phase 4, try 2: roofs on the road out: the road lies 3 to 10 art pixels beside the track,
        // a cottage's picture reaches about 12 up from its foot; south of a road across 22 from the town's
        // row, east of one down 17, and no rail tile (a curve out of the town) under the whole picture)
        const ax = Math.round(across ? cx + ux * t : cx + SUB.offD + 0.5), ay = Math.round(across ? cy + SUB.offA : cy + uy * t);
        if (!landAt(ax, ay) || !free(ax, ay, 8) || railBox(ax, ay, across ? -22 : -16, across ? 22 : 8, across ? -21 : -22, 8)) continue;
        out.push(ax, ay, hash(h0, h1, 100) * 0.89, across ? 0 : 1);
      }
      // the farm: at the end of the first road, a little further out
      if (!farmDone) {
        const t = R + reach + 8, ax = Math.round(across ? cx + ux * t : cx + SUB.farm), ay = Math.round(across ? cy + SUB.farm : cy + uy * t);
        if (landAt(ax, ay) && landAt(ax + 8, ay + 6) && free(ax, ay, 14) && !railAt(ax + 4, ay + 3, 18)) { out.push(ax, ay, 0.9 + hash(tx, ty, 101) * 0.09, across ? 0 : 1); farmDone = true; }
      }
    }
    return out;
  }
  // a lot of the fields at art pixel (hx, hy): 0 hedge, 5 a tree in the hedge, else its kind 1..4
  // (+16 on a furrow: every third line, across or along by the lot, only close up)
  // Round 5: natural fields. In art pixels of the full size (the same fields at every stage), warped by
  // a slow noise (edges bend and slant); big parcels of about 46 × 34 in staggered rows, a quarter of
  // them meadow (the ground shows: fields go over into meadow), some one broad field, most split into
  // two to five strips of uneven width, across or along. Edges are only a change of colour; a hedge
  // (a continuous line, only close up) on about a quarter of the big edges, a field track on a few,
  // a single tree in some parcels, furrows along the strips close up.
  // Returns 0 hedge, 5 a tree's crown, 6 meadow (no field), 7 a field track, else the kind 1..4 (+16 on a furrow).
  const FW = 46, FH = 34, FA = [0, 0];
  const fieldAt = function (hx, hy, sc, detail) {
    let X0 = hx / sc, Y0 = hy / sc;
    // round 6: in about half of the land the parcels run the other way (regions of about 330 art pixels,
    // bent by the noise): no blanket of parcels all lying the same way
    const swp = noise(X0 / 330, Y0 / 330, 147) > 0;
    if (swp) { const t = X0; X0 = Y0 + 5000; Y0 = t; }
    const X = X0 + noise(X0 / 71, Y0 / 71, 140) * 6, Y = Y0 + noise(X0 / 71, Y0 / 71, 141) * 5;   // (review 5.2: gentler, no sharp slivers)
    const ry = Math.floor(Y / FH), sx = X + Math.floor(hash(ry, 3, 107) * FW), rx = Math.floor(sx / FW);
    const lx = sx - rx * FW, ly = Y - ry * FH, hp = hash(rx, ry, 108);
    FA[0] = (rx + 0.5) * FW - Math.floor(hash(ry, 3, 107) * FW); FA[1] = (ry + 0.5) * FH;   // the parcel's middle (full size, unwarped about)
    if (swp) { const t = FA[0]; FA[0] = FA[1]; FA[1] = t - 5000; }
    // the big edges: hedge, field track or nothing (a hedge only close up, never as dots); none on a
    // meadow's own edge (review 5.2: strokes of hedge in the grass)
    if (hp > 0.76) return 6;
    const eR = FW - lx, eB = FH - ly, pw = 1 / sc;
    if (detail === 2 && (eR < pw * 1.01 || eB < pw * 1.01)) {
      const right = eR < eB, he = hash(right ? rx : rx + 1000, right ? ry : ry + 1000, 110);
      if (he < 0.25) return 0;
      if (he > 0.78) return 7;
    }
    if (detail > 0 && (eR < 2 * pw || eB < 2 * pw)) { const right = eR < eB, he = hash(right ? rx : rx + 1000, right ? ry : ry + 1000, 110); if (he > 0.78) return 7; }
    // a single tree (a crown of 3 × 3 art pixels) in some parcels
    if (detail === 2 && hp < 0.1) {
      const tx = hash(rx, ry, 112) < 0.5 ? 4 + hash(rx, ry, 116) * 6 : FW - 4 - hash(rx, ry, 116) * 6, ty = 5 + hash(rx, ry, 113) * (FH - 10);   // near the parcel's side, not in its middle
      const ddx = lx - tx, ddy = ly - ty;
      if (ddx * ddx + ddy * ddy < 7.5) return ddx + ddy < -0.5 ? 8 : 5;   // a round crown of five, its upper left lit
    }
    if (hp > 0.76) return 6;                                  // meadow
    // strips: two to five along or across, of uneven widths (or one broad field)
    const along = hash(rx, ry, 114) < 0.5, n = hp < 0.12 ? 1 : 2 + Math.floor(hash(rx, ry, 115) * 4), len = along ? FH : FW, at = along ? ly : lx;
    let k = 0, acc = 0, tot = 0;
    for (let q = 0; q < n; q++) tot += 0.5 + hash(rx * 7 + q, ry, 116);
    for (k = 0; k < n - 1; k++) { acc += (0.5 + hash(rx * 7 + k, ry, 116)) / tot * len; if (at < acc) break; }
    const kind = 1 + Math.floor(hash(rx * 13 + k, ry * 7 + k, 109) * 4);
    const fur = detail === 2 && kind !== 2 && Math.floor(along ? lx : ly) % 3 === 0;
    return kind + (fur ? 16 : 0);
  };
  const RGB = {};
  const packH = function (h) { const c = hex(h); return (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; };
  const DECOR = {
    roof: [packH('#a04143'), packH('#7d363c'), packH('#562f32')], roofB: [packH('#a27544'), packH('#774f31'), packH('#59342f')], wall: packH('#aa9976'), door: packH('#774f31'),
    crate: [packH('#a27544'), packH('#774f31')], barrel: [packH('#5b626e'), packH('#3d4552')],
    deck: packH('#a27544'), hull: packH('#774f31'), sail: packH('#dde5ee'), foam: packH('#d6e4ea'),
    fence: packH('#a27544'), hedge: packH('#305234'), bed: packH('#607436'), bed2: packH('#86a85a'), leaf: [packH('#5a8662'), packH('#86a85a'), packH('#2b5d46')], hay: [packH('#dbc67a'), packH('#c4a76a')]
  };
  const rgb = function (h) { return RGB[h] || (RGB[h] = hex(h)); };

  // ---------- hash and noise from the position only ----------
  // 32-bit integer hash of two whole numbers, as uint arithmetic in GLSL; 0 <= result < 1
  const hash = function (x, y, s) {
    let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  // value noise in -1..1, smooth between lattice points one unit apart
  const noise = function (x, y, s) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
    return ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy) * 2 - 1;
  };

  // ---------- the source: what a map gives the picture ----------
  // Height: the Earth has map.hgt (a byte per 2 × 2 tiles, sqrt(height / 8850 m)); other maps
  // 150 m per step of map.mag on land. Both read through a cubic B-spline, smooth with round
  // contours: the data are coarse (14 km per value on the Earth), cut into steps directly they
  // would make stairs the size of a tile.
  // Round 12 (memory): what the picture reads of a tile, packed in one Uint16 (PK_*): bit 0 land,
  // bits 1-3 the cover, 4-7 the features (river 1, great river 2, taiga 4, rain forest 8), bit 8 the
  // snow cap, bits 9-13 mag (0..31). The tile workers get only this (2 instead of 5 bytes per tile,
  // on the Earth 31 instead of 78 MB each); a map with separate arrays is packed here.
  function packMap(map) {
    const N = map.W * map.H, pk = new Uint16Array(N), land = map.land, mag = map.mag, cover = map.cover, feat = map.feat, snow = map.snow;
    for (let i = 0; i < N; i++) {
      const m = mag[i];
      pk[i] = (land[i] ? 1 : 0) | (cover ? (cover[i] & 7) << 1 : 0) | (feat ? (feat[i] & 15) << 4 : 0) | (snow && snow[i] ? 256 : 0) | ((m > 31 ? 31 : m) << 9);
    }
    return pk;
  }
  // what a tile worker needs of a map (src/06j_pixworld.js): the packed tiles and the small rest
  function packMsg(map) {
    const o = { W: map.W, H: map.H, ox: map.ox || 0, oy: map.oy || 0, pk: packMap(map), hasCover: !!map.cover, hasFeat: !!map.feat, hasSnow: !!map.snow, rowT: map.rowT };
    for (const k of ['hgt', 'hw', 'hh', 'longRiver']) if (map[k] !== undefined) o[k] = map[k];
    return o;
  }
  function Source(map) {
    this.map = map;
    this.W = map.W; this.H = map.H;
    this.ox = map.ox || 0; this.oy = map.oy || 0;   // a cut of a map (test page): where it lies on the whole map
    this.pk = map.pk || packMap(map);
    this.hasCover = map.pk ? !!map.hasCover : !!map.cover; this.hasFeat = map.pk ? !!map.hasFeat : !!map.feat; this.hasSnow = map.pk ? !!map.hasSnow : !!map.snow;
    const pk = this.pk;
    if (map.hgt) {
      this.eg = map.hgt; this.ew = map.hw; this.eh = map.hh; this.es = 2;
      const lut = this.lut = new Float32Array(256);
      for (let v = 0; v < 256; v++) lut[v] = v * v * 8850 / 65025;
    } else {
      const N = map.W * map.H, e = new Uint8Array(N);
      for (let i = 0; i < N; i++) e[i] = pk[i] & 1 ? pk[i] >> 9 : 0;
      this.eg = e; this.ew = map.W; this.eh = map.H; this.es = 1;
      const lut = this.lut = new Float32Array(256);
      for (let v = 0; v < 256; v++) lut[v] = v * G.CLIMATE.step;
    }
    this.blocks = new Map();   // derived layers per block of 64 × 64 tiles, made when first seen
    // the mean height in blocks of P.massTiles² tiles (sea counts 0), for the snow line
    const B = Math.max(1, Math.round(P.massTiles / this.es)), mw = Math.ceil(this.ew / B), mh = Math.ceil(this.eh / B);
    const mass = new Float32Array(mw * mh), lut = this.lut, W = map.W, es = this.es;
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
      let sum = 0, cnt = 0;
      for (let j = y * B; j < Math.min(this.eh, (y + 1) * B); j++) for (let i = x * B; i < Math.min(this.ew, (x + 1) * B); i++) {
        cnt++;
        if (pk[j * es * W + i * es] & 1) sum += lut[this.eg[j * this.ew + i]];
      }
      mass[y * mw + x] = cnt ? sum / cnt : 0;
    }
    this.mass = mass; this.mw = mw; this.mh = mh; this.ms = B * es;
    // The long rivers: river tiles (map.feat RIVER, 8 neighbours) that are not great ones, in
    // pieces of P.riverMin and more (a short stream running into a great river is not long); a
    // bit per tile. A cut of a map brings them from the whole map.
    if (map.longRiver) this.long = map.longRiver;
    else {
      const N = W * map.H, long = this.long = new Uint8Array((N + 7) >> 3);
      if (this.hasFeat) {
        const seen = new Uint8Array((N + 7) >> 3), q = [];
        for (let s0 = 0; s0 < N; s0++) {
          if (((pk[s0] >> 4) & 3) !== 1 || (seen[s0 >> 3] & (1 << (s0 & 7)))) continue;
          q.length = 0; q.push(s0); seen[s0 >> 3] |= 1 << (s0 & 7);
          for (let k = 0; k < q.length; k++) {
            const t = q[k], x = t % W, y = (t - x) / W;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              const xx = x + dx, yy = y + dy;
              if (xx < 0 || yy < 0 || xx >= W || yy >= map.H) continue;
              const u = yy * W + xx;
              if (((pk[u] >> 4) & 3) === 1 && !(seen[u >> 3] & (1 << (u & 7)))) { seen[u >> 3] |= 1 << (u & 7); q.push(u); }
            }
          }
          if (q.length >= P.riverMin) for (const t of q) long[t >> 3] |= 1 << (t & 7);
        }
      }
    }
  }
  // cubic B-spline weights for the fraction t
  const bwt = new Float64Array(4);
  const bspl = function (t) {
    const s = 1 - t, t2 = t * t, t3 = t2 * t;
    bwt[0] = s * s * s / 6; bwt[1] = (3 * t3 - 6 * t2 + 4) / 6; bwt[2] = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6; bwt[3] = t3 / 6;
  };
  // height in metres at tile position (fx, fy) (continuous: tile x covers fx in [x, x + 1))
  Source.prototype.elev = function (fx, fy) {
    const es = this.es, gx = fx / es - 0.5, gy = fy / es - 0.5, ix = Math.floor(gx), iy = Math.floor(gy);
    const g = this.eg, lut = this.lut, w = this.ew, h = this.eh;
    bspl(gx - ix); const wx0 = bwt[0], wx1 = bwt[1], wx2 = bwt[2], wx3 = bwt[3];
    bspl(gy - iy);
    let v = 0;
    for (let j = 0; j < 4; j++) {
      let yy = iy - 1 + j; yy = yy < 0 ? 0 : yy >= h ? h - 1 : yy;
      const r = yy * w;
      let x0 = ix - 1, x1 = ix, x2 = ix + 1, x3 = ix + 2;
      x0 = x0 < 0 ? 0 : x0 >= w ? w - 1 : x0; x1 = x1 < 0 ? 0 : x1 >= w ? w - 1 : x1;
      x2 = x2 < 0 ? 0 : x2 >= w ? w - 1 : x2; x3 = x3 < 0 ? 0 : x3 >= w ? w - 1 : x3;
      v += bwt[j] * (wx0 * lut[g[r + x0]] + wx1 * lut[g[r + x1]] + wx2 * lut[g[r + x2]] + wx3 * lut[g[r + x3]]);
    }
    return v;
  };
  // mean height of the land around (fx, fy), smooth (B-spline over the blocks of P.massTiles)
  Source.prototype.massOf = function (fx, fy) {
    const ms = this.ms, gx = fx / ms - 0.5, gy = fy / ms - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), w = this.mw, h = this.mh, g = this.mass;
    bspl(gx - ix); const wx = [bwt[0], bwt[1], bwt[2], bwt[3]];
    bspl(gy - iy);
    let v = 0;
    for (let j = 0; j < 4; j++) {
      let yy = iy - 1 + j; yy = yy < 0 ? 0 : yy >= h ? h - 1 : yy;
      for (let k = 0; k < 4; k++) { let xx = ix - 1 + k; xx = xx < 0 ? 0 : xx >= w ? w - 1 : xx; v += bwt[j] * wx[k] * g[yy * w + xx]; }
    }
    return v;
  };
  // the same B-spline over a bit per tile (land 1, snow cap 256 of the packed tiles), 0..1
  Source.prototype.soft = function (arr, fx, fy, bit) {
    const gx = fx - 0.5, gy = fy - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), W = this.W, H = this.H;
    bspl(gx - ix); const wx0 = bwt[0], wx1 = bwt[1], wx2 = bwt[2], wx3 = bwt[3];
    bspl(gy - iy);
    let v = 0;
    for (let j = 0; j < 4; j++) {
      let yy = iy - 1 + j; yy = yy < 0 ? 0 : yy >= H ? H - 1 : yy;
      const r = yy * W;
      let x0 = ix - 1, x1 = ix, x2 = ix + 1, x3 = ix + 2;
      x0 = x0 < 0 ? 0 : x0 >= W ? W - 1 : x0; x1 = x1 < 0 ? 0 : x1 >= W ? W - 1 : x1;
      x2 = x2 < 0 ? 0 : x2 >= W ? W - 1 : x2; x3 = x3 < 0 ? 0 : x3 >= W ? W - 1 : x3;
      v += bwt[j] * (wx0 * (arr[r + x0] & bit ? 1 : 0) + wx1 * (arr[r + x1] & bit ? 1 : 0) + wx2 * (arr[r + x2] & bit ? 1 : 0) + wx3 * (arr[r + x3] & bit ? 1 : 0));
    }
    return v;
  };
  // water: distance to the land in tiles, bilinear over map.mag (on water the distance, capped at 30)
  Source.prototype.depth = function (fx, fy) {
    const gx = fx - 0.5, gy = fy - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), W = this.W, H = this.H;
    const pk = this.pk, ax = gx - ix, ay = gy - iy;
    const at = function (x, y) { x = x < 0 ? 0 : x >= W ? W - 1 : x; y = y < 0 ? 0 : y >= H ? H - 1 : y; const v = pk[y * W + x]; return v & 1 ? 0 : v >> 9; };
    return (at(ix, iy) * (1 - ax) + at(ix + 1, iy) * ax) * (1 - ay) + (at(ix, iy + 1) * (1 - ax) + at(ix + 1, iy + 1) * ax) * ay;
  };

  // the same as a B-spline: round lines of equal depth instead of steps the size of a tile (1.12.2026)
  Source.prototype.depthS = function (fx, fy) {
    const gx = fx - 0.5, gy = fy - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), W = this.W, H = this.H, pk = this.pk;
    bspl(gx - ix); const w0 = bwt[0], w1 = bwt[1], w2 = bwt[2], w3 = bwt[3];
    bspl(gy - iy);
    let v = 0;
    for (let j = 0; j < 4; j++) {
      let yy = iy - 1 + j; yy = yy < 0 ? 0 : yy >= H ? H - 1 : yy;
      const r = yy * W;
      let s = 0;
      for (let k = 0; k < 4; k++) { let xx = ix - 1 + k; xx = xx < 0 ? 0 : xx >= W ? W - 1 : xx; const v = pk[r + xx]; s += (k === 0 ? w0 : k === 1 ? w1 : k === 2 ? w2 : w3) * (v & 1 ? 0 : v >> 9); }
      v += bwt[j] * s;
    }
    return v;
  };

  // ---------- derived layers per tile, once per block ----------
  // One byte per tile: bits 0-2 the cover smoothed (the most common cover of the land in 7 × 7
  // tiles, ties keep the tile's own, so no small patches remain), bit 3 forest joined into areas,
  // bits 4-5 its kind (0 broadleaf, 1 taiga, 2 rain forest), bit 6 a long river, bit 7 a great one.
  // Worked out per block of 64 × 64 tiles from a window 21 tiles wider on each side: what a tile
  // gets does not depend on where the block lies (blur 4, opening 1, pieces of 15).
  const BS = 64, FM = 21, FR = 4, BMAX = 640;
  const L_FOREST = 8, L_LONG = 64, L_GREAT = 128;
  const gk = (function () {     // Gaussian of P.forestBlur tiles, radius FR
    const k = [];
    let s = 0;
    for (let i = -FR; i <= FR; i++) { const v = Math.exp(-i * i / (2 * P.forestBlur * P.forestBlur)); k.push(v); s += v; }
    return k.map(function (v) { return v / s; });
  })();
  Source.prototype.block = function (bx, by) {
    const key = by * 65536 + bx;
    let b = this.blocks.get(key);
    if (b) return b;
    const W = this.W, H = this.H, R = P.window, pk = this.pk, cover = this.hasCover, feat = this.hasFeat, long = this.long;
    const x0 = bx * BS, y0 = by * BS;
    b = new Uint8Array(4 * BS * BS);
    // the forest areas in the window
    const wx0 = Math.max(0, x0 - FM), wy0 = Math.max(0, y0 - FM), wx1 = Math.min(W, x0 + BS + FM), wy1 = Math.min(H, y0 + BS + FM);
    const ww = wx1 - wx0, wh = wy1 - wy0, wn = ww * wh;
    let fa = null;
    if (cover) {
      const raw = new Float32Array(wn), tmp = new Float32Array(wn);
      let any = 0;
      for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) { const t = (wy0 + y) * W + wx0 + x; if ((pk[t] & 15) === 7) { raw[y * ww + x] = 1; any++; } }
      fa = new Uint8Array(wn);
      if (any) {   // (23.12.2026: no wood in the window, nothing to work out)
      for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) {
        let v = 0;
        for (let k = -FR; k <= FR; k++) { let xx = x + k; xx = xx < 0 ? 0 : xx >= ww ? ww - 1 : xx; v += gk[k + FR] * raw[y * ww + xx]; }
        tmp[y * ww + x] = v;
      }
      const m = new Uint8Array(wn), e = new Uint8Array(wn), o = new Uint8Array(wn);
      for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) {
        let v = 0;
        for (let k = -FR; k <= FR; k++) { let yy = y + k; yy = yy < 0 ? 0 : yy >= wh ? wh - 1 : yy; v += gk[k + FR] * tmp[yy * ww + x]; }
        m[y * ww + x] = v > 0.5 ? 1 : 0;
      }
      // opening: erode, then grow again (4 neighbours; outside counts as empty)
      for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) {
        const i = y * ww + x;
        e[i] = m[i] && x > 0 && m[i - 1] && x < ww - 1 && m[i + 1] && y > 0 && m[i - ww] && y < wh - 1 && m[i + ww] ? 1 : 0;
      }
      for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) {
        const i = y * ww + x;
        o[i] = e[i] || (x > 0 && e[i - 1]) || (x < ww - 1 && e[i + 1]) || (y > 0 && e[i - ww]) || (y < wh - 1 && e[i + ww]) ? 1 : 0;
      }
      // pieces (4 neighbours) of P.forestMin tiles and more stay
      const q = new Int32Array(wn);
      for (let s0 = 0; s0 < wn; s0++) {
        if (!o[s0] || fa[s0]) continue;
        let qt = 0;
        q[qt++] = s0; fa[s0] = 2;
        for (let k = 0; k < qt; k++) {
          const i = q[k], x = i % ww;
          if (x > 0 && o[i - 1] && !fa[i - 1]) { fa[i - 1] = 2; q[qt++] = i - 1; }
          if (x < ww - 1 && o[i + 1] && !fa[i + 1]) { fa[i + 1] = 2; q[qt++] = i + 1; }
          if (i >= ww && o[i - ww] && !fa[i - ww]) { fa[i - ww] = 2; q[qt++] = i - ww; }
          if (i + ww < wn && o[i + ww] && !fa[i + ww]) { fa[i + ww] = 2; q[qt++] = i + ww; }
        }
        const keep = qt >= P.forestMin ? 1 : 3;
        for (let k = 0; k < qt; k++) fa[q[k]] = keep;
      }
      }
    }
    const cnt = new Int32Array(8);
    let taiga = 0, jungle = 0, wood = 0, cx = -9, cy = -9;
    const col = function (xx, ty, d) {
      if (xx < 0 || xx >= W) return;
      for (let yy = Math.max(0, ty - R), y1 = Math.min(H - 1, ty + R), u = yy * W + xx; yy <= y1; yy++, u += W) {
        const pu = pk[u];
        if (!(pu & 1)) continue;
        const c = (pu >> 1) & 7;
        cnt[c] += d;
        if (c === 3) { wood += d; if (pu & 64) taiga += d; if (pu & 128) jungle += d; }
      }
    };
    for (let y = 0; y < BS; y++) for (let x = 0; x < BS; x++) {
      const tx = x0 + x, ty = y0 + y;
      if (tx >= W || ty >= H) continue;
      const t = ty * W + tx;
      let v = 0;
      if (feat && (long[t >> 3] & (1 << (t & 7)))) v |= L_LONG;
      if (feat && (pk[t] & 32)) v |= L_GREAT;
      if (!(pk[t] & 1)) { b[y * BS + x] = v; continue; }
      if (!cover) { b[y * BS + x] = v | 1; continue; }
      // (23.12.2026: the window of the tile before in the row, one column out and one in: the same counts)
      if (cx !== tx - 1 || cy !== ty) { cnt.fill(0); taiga = jungle = wood = 0; for (let dx = -R; dx <= R; dx++) col(tx + dx, ty, 1); }
      else { col(tx - R - 1, ty, -1); col(tx + R, ty, 1); }
      cx = tx; cy = ty;
      let best = (pk[t] >> 1) & 7, bn = cnt[best];
      for (let c = 1; c < 8; c++) if (cnt[c] > bn) { best = c; bn = cnt[c]; }
      v |= best;
      if (fa[(ty - wy0) * ww + tx - wx0] === 1) v |= L_FOREST | ((jungle * 2 > wood ? 2 : taiga * 2 > wood ? 1 : 0) << 4);
      b[y * BS + x] = v;
    }
    // the rivers blurred over the tiles (Gaussian of P.riverBlur), 0..255, in planes 1 to 3: great,
    // long, small; the picture draws a river along the ridge of this
    if (feat) {
      const rk = [], RR = 3;
      let sum = 0;
      for (let i = -RR; i <= RR; i++) { const v = Math.exp(-i * i / (2 * P.riverBlur * P.riverBlur)); rk.push(v); sum += v; }
      for (let i = 0; i < rk.length; i++) rk[i] /= sum;
      const raw = new Float32Array(wn), tmp = new Float32Array(wn);
      const rawOf = function (t, pl) { const f = (pk[t] >> 4) & 15, lg = (long[t >> 3] >> (t & 7)) & 1; return pl === 1 ? (f & 2 ? 1 : 0) : pl === 2 ? lg : ((f & 3) === 1 && !lg ? 1 : 0); };
      // (23.12.2026: which planes have a river in the window or next to it at all; the others stay 0)
      let has = 0;
      for (let y = Math.max(0, wy0 - 1); y < Math.min(H, wy1 + 1); y++) for (let x = Math.max(0, wx0 - 1), t = y * W + x; x < Math.min(W, wx1 + 1); x++, t++) if ((pk[t] & 48) || (long[t >> 3] & (1 << (t & 7)))) for (let pl = 1; pl <= 3; pl++) if (rawOf(t, pl)) has |= 1 << pl;
      for (let pl = 1; pl <= 3; pl++) {
        if (!(has & (1 << pl))) continue;
        for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) {
          const t = (wy0 + y) * W + wx0 + x;
          let v = rawOf(t, pl);
          // round 6: a river's mouth: a sea tile beside a river's tile counts as river too, so the line runs
          // on to the coast (it is not drawn on the sea) instead of fading a tile before it
          if (!v && !(pk[t] & 1)) {
            const tx = wx0 + x, ty = wy0 + y;
            for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nx = tx + ex, ny = ty + ey;
              if (nx >= 0 && ny >= 0 && nx < W && ny < H && (pk[ny * W + nx] & 1) && rawOf(ny * W + nx, pl)) { v = 1; break; }
            }
          }
          raw[y * ww + x] = v;
        }
        for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) {
          let v = 0;
          for (let k = -RR; k <= RR; k++) { let xx = x + k; xx = xx < 0 ? 0 : xx >= ww ? ww - 1 : xx; v += rk[k + RR] * raw[y * ww + xx]; }
          tmp[y * ww + x] = v;
        }
        for (let y = 0; y < BS; y++) for (let x = 0; x < BS; x++) {
          const tx = x0 + x - wx0, ty = y0 + y - wy0;
          if (x0 + x >= W || y0 + y >= H) continue;
          let v = 0;
          for (let k = -RR; k <= RR; k++) { let yy = ty + k; yy = yy < 0 ? 0 : yy >= wh ? wh - 1 : yy; v += rk[k + RR] * tmp[yy * ww + tx]; }
          b[pl * BS * BS + y * BS + x] = Math.round(v * 255);
        }
      }
    }
    // round 12 (memory): at most BMAX blocks (16 kB each); the oldest quarter goes, made again when
    // needed (the same bytes: a block depends only on the map)
    if (this.blocks.size >= BMAX) { let n = BMAX >> 2; for (const k of this.blocks.keys()) { this.blocks.delete(k); if (--n <= 0) break; } }
    this.blocks.set(key, b);
    return b;
  };
  // plane 0: the layer byte; 1 to 3: the blurred rivers (great, long, small)
  Source.prototype.layer = function (tx, ty, plane) {
    const W = this.W, H = this.H;
    tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx; ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
    const b = this.block((tx / BS) | 0, (ty / BS) | 0);
    return b[(plane || 0) * BS * BS + (ty % BS) * BS + (tx % BS)];
  };
  Source.prototype.coverAt = function (tx, ty) { return this.layer(tx, ty) & 7; };
  // mean temperature of the row at tile row fy, in degrees
  Source.prototype.rowT = function (fy) {
    const H = this.H, y = fy < 0 ? 0 : fy >= H ? H - 1 : fy | 0;
    return this.map.rowT[y] / 10;
  };

  // ---------- one picture ----------
  // The art pixels ax0 .. ax0 + aw - 1, ay0 .. ay0 + ah - 1 at K art pixels per tile, into a
  // Uint32Array (RGBA bytes in memory order, as ImageData). `detail`: 0 far, 1 middle, 2 close
  // (by default from K, see P.far and P.close).
  // In steps over a buffer with a margin: height and land; then per art pixel the light, the
  // snow, the forest and the cover; then the crowns; then the colour. Each step reads only
  // neighbours at a fixed distance, so the graphics card can do the same per pixel.
  const LV = [-0.55, -0.1, 0.3, 0.8];   // round 5: a little more of each crown in its two middle tones (fewer single light pixels)
  function render(src, ax0, ay0, aw, ah, K, detail, out, o) {
    o = o || {};
    const mask = o.mask || null, cls = o.cls || null, kinds = o.kinds || null;   // kinds (round «Stadt-Typen», G.pixCityType): 0 water or river, 1 snow or ice, 2 desert, 3 other land   // round 8: cls, what each pixel shows (test/pixfehler.js, PW.testRender)
    if (detail === undefined || detail === null) detail = K < P.far ? 0 : K < P.close ? 1 : 2;
    out = out || new Uint32Array(aw * ah);
    const n = Math.max(1, Math.round(K)), M = n + 12, bw = aw + 2 * M, bh = ah + 2 * M, NB = bw * bh;
    const bx0 = ax0 - M, by0 = ay0 - M;                       // art pixel of buffer index 0
    const ox = Math.round(src.ox * K), oy = Math.round(src.oy * K);
    // the tiles under the buffer, with room for the B-splines and the jitter of the cover
    const tx0 = Math.floor(bx0 / K) - 4, ty0 = Math.floor(by0 / K) - 4, tw = Math.floor((bx0 + bw) / K) + 5 - tx0, th = Math.floor((by0 + bh) / K) + 5 - ty0;
    const tn = tw * th, LW = new Uint8Array(tn), RW = new Uint8Array(3 * tn), feat = src.hasFeat, PKM = src.pk;
    if (K < 1) {
      // round 3, speed: the overview (less than one art pixel per tile) reads the map itself, not the
      // smoothed layers per block (those cost more than the picture there and are not seen)
      const cov = src.hasCover, MW2 = src.W, MH2 = src.H;
      for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
        let gx = tx0 + x, gy = ty0 + y;
        gx = gx < 0 ? 0 : gx >= MW2 ? MW2 - 1 : gx; gy = gy < 0 ? 0 : gy >= MH2 ? MH2 - 1 : gy;
        const pv = PKM[gy * MW2 + gx], c = pv & 1 ? (cov ? (pv >> 1) & 7 : 1) : 0, f = feat ? (pv >> 4) & 15 : 0;
        LW[y * tw + x] = c | (c === 3 ? L_FOREST | ((f & 8 ? 2 : f & 4 ? 1 : 0) << 4) : 0) | (f & 2 ? L_GREAT : 0);
        if (f & 2) RW[y * tw + x] = 255;
      }
    } else for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      LW[y * tw + x] = src.layer(tx0 + x, ty0 + y);
      if (feat) for (let pl = 1; pl <= 3; pl++) RW[(pl - 1) * tn + y * tw + x] = src.layer(tx0 + x, ty0 + y, pl);
    }
    const softW = function (arr, bit, fx, fy) {
      const gx = fx - 0.5 - tx0, gy = fy - 0.5 - ty0, ix = Math.floor(gx), iy = Math.floor(gy);
      bspl(gx - ix); const w0 = bwt[0], w1 = bwt[1], w2 = bwt[2], w3 = bwt[3];
      bspl(gy - iy);
      let v = 0;
      for (let j = 0; j < 4; j++) {
        const r = (iy - 1 + j) * tw + ix - 1;
        v += bwt[j] * (w0 * (arr[r] & bit ? 1 : 0) + w1 * (arr[r + 1] & bit ? 1 : 0) + w2 * (arr[r + 2] & bit ? 1 : 0) + w3 * (arr[r + 3] & bit ? 1 : 0));
      }
      return v;
    };
    // the same over the blurred rivers (plane 0 great, 1 long, 2 small), 0..1
    const softR = function (pl, fx, fy) {
      const gx = fx - 0.5 - tx0, gy = fy - 0.5 - ty0, ix = Math.floor(gx), iy = Math.floor(gy);
      bspl(gx - ix); const w0 = bwt[0], w1 = bwt[1], w2 = bwt[2], w3 = bwt[3];
      bspl(gy - iy);
      let v = 0;
      for (let j = 0; j < 4; j++) {
        const r = pl * tn + (iy - 1 + j) * tw + ix - 1;
        v += bwt[j] * (w0 * RW[r] + w1 * RW[r + 1] + w2 * RW[r + 2] + w3 * RW[r + 3]);
      }
      return v / 255;
    };
    // round 2, speed: per tile of the window, whether the 4 × 4 tiles a B-spline reads there are all
    // land (1) or all water (2), all forest (4) or none (8), without any river (16): such pixels
    // skip the B-spline (the same answer, a third of the time on most of a tile)
    const UF = new Uint8Array(tn), MW = src.W, MH = src.H;
    if (K >= 1) for (let y = 1; y < th - 2; y++) for (let x = 1; x < tw - 2; x++) {   // (the overview has fewer pixels than tiles: no use)
      let la = 1, wa = 1, fa = 1, fn = 1, rn = 1, cu = 1;
      const c0 = LW[y * tw + x] & 7;
      for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) {
        let gx = tx0 + x + dx, gy = ty0 + y + dy;
        gx = gx < 0 ? 0 : gx >= MW ? MW - 1 : gx; gy = gy < 0 ? 0 : gy >= MH ? MH - 1 : gy;
        const l = PKM[gy * MW + gx] & 1, wi = (y + dy) * tw + x + dx, lw = LW[wi];
        if (l) wa = 0; else la = 0;
        if (lw & L_FOREST) fn = 0; else fa = 0;
        if ((lw & 7) !== c0) cu = 0;
        if (feat && (RW[wi] || RW[tn + wi] || RW[2 * tn + wi])) rn = 0;
      }
      UF[y * tw + x] = la | (wa << 1) | (fa << 2) | (fn << 3) | (rn << 4) | (cu << 5);   // 32: one cover all round
    }
    // the mean height of the land around (snow line), once per tile of the window, bilinear between
    // the tile centres (it changes over 16 tiles; before a B-spline of 16 values per pixel)
    const MASS = new Float32Array(tn);
    if (K >= 1) for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) MASS[y * tw + x] = src.massOf(tx0 + x + 0.5, ty0 + y + 0.5);
    const massAt = K < 1 ? function (fx, fy) { return src.massOf(fx, fy); } : function (fx, fy) {
      const gx = fx - 0.5 - tx0, gy = fy - 0.5 - ty0, ix = Math.floor(gx), iy = Math.floor(gy), ax = gx - ix, ay = gy - iy, j = iy * tw + ix;
      return (MASS[j] * (1 - ax) + MASS[j + 1] * ax) * (1 - ay) + (MASS[j + tw] * (1 - ax) + MASS[j + tw + 1] * ax) * ay;
    };
    const ufAt = function (fx, fy) { return UF[(Math.floor(fy - 0.5) - ty0) * tw + Math.floor(fx - 0.5) - tx0]; };
    // round 13, block 4 (point 13: «coasts in the far view in stairs»): far (an art pixel a field or
    // more) the coast ran field by field, its steps uneven (3-1-4), the sand line on it made them read.
    // There the land is taken from the soft land a little wider (four points half a field off): single
    // teeth and notches go, the steps even out (as a pixel artist evens a curve's runs). A field of land
    // stays land down to 0.3 (a small island keeps showing), a field of water turns land only above 0.7
    // (a strait one field wide stays open)
    // (review of block 4: the four points changed no pixel on the whole Earth, soft is a B-spline already):
    // a binomial 3 × 3 over soft, a field or an art pixel apart (the wider), so the coast follows a curve
    // smoothed over about 4 fields, cut at 0.5 (teeth per 100 coast pixels of the cuts 11.8 → 5.8 at 0.75,
    // 16.9 → 5.8 at 0.375); a small island stays where no land is near it (all eight around under 0.5).
    // Inland and out at sea (soft 0 or 1 at the middle) nothing to smooth
    const SPF = Math.max(1, 1 / K);
    // (review 2 of block 4: lakes of up to 200 fields and the Dardanelles closed far away) water stays
    // water where it is clearly water (soft under 0.2), a lake of one pixel (all eight around land) or a
    // strait (water on two opposite sides): lakes from 50 fields and the straits stay open, teeth per
    // 100 coast pixels on the whole Earth 8.6 → 4.9 at 0.75, 14.0 → 8.3 at 0.375 (round 12 → 13)
    // It holds up to 1.5 art pixels per field (the far stage at zoom 1, review 2: its coast was still the
    // one of round 12)
    const QN = new Float32Array(9);
    const coastFar = function (fx, fy) {
      const c = src.soft(PKM, fx, fy, 1);
      if (c < 0.02 || c > 0.98) return c > 0.5 ? 1 : 0;
      let v = 4 * c, mx = 0, mn = 1;
      for (let k = 0; k < 9; k++) {
        if (k === 4) continue;
        const dx = k % 3 - 1, dy = (k / 3 | 0) - 1, q = src.soft(PKM, fx + dx * SPF, fy + dy * SPF, 1);
        QN[k] = q; if (q > mx) mx = q; if (q < mn) mn = q; v += (dx && dy ? 1 : 2) * q;
      }
      if (c < 0.5) {
        if (c < 0.2 || mn > 0.5 || (QN[3] < 0.5 && QN[5] < 0.5) || (QN[1] < 0.5 && QN[7] < 0.5) || (QN[0] < 0.5 && QN[8] < 0.5) || (QN[2] < 0.5 && QN[6] < 0.5)) return 0;
      } else if (mx < 0.5) return 1;
      return v / 16 > 0.5 ? 1 : 0;
    };
    // 1. height and land
    const E = new Float32Array(NB), Lnd = new Uint8Array(NB);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const fx = (bx0 + x + 0.5) / K, fy = (by0 + y + 0.5) / K, i = y * bw + x, uf = ufAt(fx, fy);
      Lnd[i] = uf & 1 ? 1 : uf & 2 ? 0 : K <= 1.51 ? coastFar(fx, fy) : src.soft(PKM, fx, fy, 1) > 0.5 ? 1 : 0;
      E[i] = Lnd[i] ? Math.max(0, src.elev(fx, fy)) : 0;
      // crags (1.12.2026): mountains get a ridged fixed noise, so the light finds rock to show
      if (E[i] > P.cragFrom) {
        const nx = fx + src.ox, ny = fy + src.oy, a = Math.min(1, (E[i] - P.cragFrom) / P.cragOver) * P.crag;
        E[i] += a * ((1 - Math.abs(noise(nx * 1.1, ny * 1.1, 31))) * 0.65 + (P.crag2 ? (1 - Math.abs(noise(nx * 2.7, ny * 2.7, 32))) * 0.35 * P.crag2 : 0) - 0.6);
      }
    }
    // 1b. distance to the other side of the coast in art pixels, up to 8 (land: to the water, water:
    // to the land), two passes of a chamfer
    const DW = new Uint8Array(NB);
    for (let i = 0; i < NB; i++) DW[i] = 30;   // (round 7: up to 30, the shallow steps are in tiles of the map)
    for (let y = 1; y < bh; y++) for (let x = 1; x < bw - 1; x++) {
      const i = y * bw + x, l = Lnd[i];
      if (Lnd[i - 1] !== l || Lnd[i - bw] !== l) { DW[i] = 1; continue; }
      const v = Math.min(DW[i - 1], DW[i - bw], DW[i - bw - 1], DW[i - bw + 1]) + 1;
      if (v < DW[i]) DW[i] = v;
    }
    for (let y = bh - 2; y >= 0; y--) for (let x = bw - 2; x >= 1; x--) {
      const i = y * bw + x, l = Lnd[i];
      if (Lnd[i + 1] !== l || Lnd[i + bw] !== l) { DW[i] = 1; continue; }
      const v = Math.min(DW[i + 1], DW[i + bw], DW[i + bw + 1], DW[i + bw - 1]) + 1;
      if (v < DW[i]) DW[i] = v;
    }
    // 1c. buildings (o.structs: x, y, kind, picture per building, in tiles): their ground (GR: kind,
    // GS: picture, GE: 1 at the rim), the clearing around them (CL) and the flat ground under them
    const sc = o.scale || 1, GR = new Uint8Array(NB), GS = new Uint8Array(NB), GE = new Uint8Array(NB), CL = new Uint8Array(NB), GZ = new Uint8Array(NB);   // round 11: GZ the area of a town, a factory or a port (no fields in it)
    const st = o.structs;
    // per building 7 numbers: tile x, y, kind, picture, and where its foot stands (dx, dy from the
    // middle of the tile and radius, art pixels of the full size; src/06j_pixworld.js, foot)
    const SN = 7;
    // kind 99: a tile of a rail (only for the houses of the country, src/06j_pixworld.js)
    const RAILS = new Set();
    if (st) for (let q = 0; q < st.length; q += SN) if (st[q + 2] === 99) RAILS.add(st[q + 1] * 65536 + st[q]);
    // round 4: the ground of a building from its plan (G.PixMap.plan): GM the material per art pixel
    const GM = new Uint8Array(NB);
    // round 8, Phase 5 (two towns close by, a long one beside: the plan of the one over the other's
    // streets): a town's ground only where it is nearer to its middle than to another town's (as the
    // page leaves out its buildings there, src/06j_pixworld.js placeOf)
    const TC = [];
    if (st && st.length) for (let q = 0; q < st.length; q += SN) if (st[q + 2] === 1) TC.push((st[q] + 0.5) * K + (st[q + 4] || 0) * sc - bx0, (st[q + 1] + 0.5) * K + (st[q + 5] || 0) * sc - by0);
    if (st && st.length) for (let q = 0; q < st.length; q += SN) {
      if (st[q + 2] >= 98) continue;
      const pl = plan(st[q + 2], st[q + 3]);
      if (pl) { planGround(pl, st[q + 2], st[q + 3] & 7, st[q], st[q + 1], (st[q] + 0.5) * K + (st[q + 4] || 0) * sc - bx0, (st[q + 1] + 0.5) * K + (st[q + 5] || 0) * sc - by0); continue; }
      const kind = st[q + 2], stg = st[q + 3] & 7, R = Math.max(st[q + 6] || 0, P.groundR[kind][stg] * 0.7) * sc, Rc = R + P.clearing * sc, Rf = R + P.flatten * sc;
      const cx = (st[q] + 0.5) * K + (st[q + 4] || 0) * sc - bx0, cy = (st[q + 1] + 0.5) * K + (st[q + 5] || 0) * sc - by0, ce = Math.max(0, src.elev(st[q] + 0.5, st[q + 1] + 0.5));
      const y0 = Math.max(0, Math.floor(cy - Rc - 2)), y1 = Math.min(bh - 1, Math.ceil(cy + Rc + 2)), x0 = Math.max(0, Math.floor(cx - Rc - 2)), x1 = Math.min(bw - 1, Math.ceil(cx + Rc + 2));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * bw + x, dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy);
        const d = (dx + dy) * 0.7 + Math.sqrt(dx * dx + dy * dy) * 0.3, hx = bx0 + x + ox, hy = by0 + y + oy;
        if (d < Rc + noise(hx * 0.2, hy * 0.2, 83) * 2 * sc) CL[i] = 1;
        if (!Lnd[i]) continue;
        if (d < Rf) { const w = d <= R ? 1 : (Rf - d) / (Rf - R); E[i] += (ce - E[i]) * w; }
        // the rim frays: fixed noise, and single pixels dithered in or out (no blend)
        // the rim frays with a fixed noise; one band outside it is a mix, every other pixel ground (round 2: no random dither)
        const rim = R + noise(hx * 0.3, hy * 0.3, 81) * P.groundRim * sc;
        if (d < rim) { GR[i] = kind; GS[i] = stg; if (d > rim - 1.2) GE[i] = 1; }
        else if (d < rim + 1.3 * Math.max(1, sc * 1.5) && ((hx + hy) & 1)) { GR[i] = kind; GS[i] = stg; GE[i] = 2; }
      }
    }
    function planGround(pl, kind, stg, utx, uty, cx, cy) {
      const ce = Math.max(0, src.elev((cx + bx0) / K, (cy + by0) / K)), R = pl.R * sc, Rc = R + P.clearing * sc, Rf = R + 18 * sc;
      // the clearing and the flat ground round the plan's square
      // (review 6: a town on a slope stood on a square terrace, its contour lines bunched along the
      // square) the ground evens out round, not square, from 0.7 of the square's half size out over
      // 18 art pixels and slow lobes; the plan's ground covers the relief inside anyway
      // round 7 (review 6: a wood round the town as a ring or a hook, Ostland): a town keeps forest beside it
      // on one side only (about 70° to 120°, toward most of the wood); on the rest the clearing reaches 70 art pixels
      // further, ragged, the forest beyond thinning as before (no further than every tile knows the town: the gap
      // and 60, G.PixWorld buckets)
      // (the kept side: towards most of the wood round it, within 6 tiles; with no wood, by its place)
      // (only where the wood stands round it on five of eight sides or more: a ring or a hook to come)
      // round 10, block 2 (point 10): the simple town's clearing is clean and calm: its outline (as the
      // plan's) and 4 art pixels round it, no lobes, no thinning clumps, no single trees left in it
      if (pl.simple) {
        const Rk = R + 4 * sc, RF2 = Rk + 18 * sc, y0 = Math.max(0, Math.floor(cy - RF2)), y1 = Math.min(bh - 1, Math.ceil(cy + RF2)), x0 = Math.max(0, Math.floor(cx - RF2)), x1 = Math.min(bw - 1, Math.ceil(cx + RF2));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const i = y * bw + x, ax2 = Math.abs(x + 0.5 - cx), ay2 = Math.abs(y + 0.5 - cy), d = Math.max(ax2, ay2) * 0.55 + Math.hypot(ax2, ay2) * 0.45;
          if (d < Rk && !pl.organic) CL[i] = 1;   // (round 11, block 3: the town in the landscape: no clearing of its own, below)
          if (Lnd[i] && d < RF2) { const w = d <= Rk ? 1 : (RF2 - d) / (RF2 - Rk); E[i] += (ce - E[i]) * w * w * (3 - 2 * w) * 0.5; }
        }
      }
      let OPEN = 0, th0 = 0;
      if (kind === 1 && src.hasCover && !pl.simple) {
        let vx = 0, vy = 0, sec = 0;
        const MW = src.W, MH = src.H, lx = utx - src.ox, ly = uty - src.oy;
        for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
          const x = lx + dx, y = ly + dy;
          if ((dx || dy) && x >= 0 && y >= 0 && x < MW && y < MH && ((PKM[y * MW + x] >> 1) & 7) === 3) { const d = Math.hypot(dx, dy); vx += dx / d; vy += dy / d; sec |= 1 << (Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4)) & 7); }
        }
        let ns = 0;
        for (let b = 0; b < 8; b++) if (sec & (1 << b)) ns++;
        if (ns >= 5) { OPEN = 70 * sc; th0 = Math.atan2(vy, vx); }
      }
      const RF = Math.max(Rc + 12 * sc, Rf) + OPEN, y0 = Math.max(0, Math.floor(cy - RF - 2)), y1 = Math.min(bh - 1, Math.ceil(cy + RF + 2)), x0 = Math.max(0, Math.floor(cx - RF - 2)), x1 = Math.min(bw - 1, Math.ceil(cx + RF + 2));
      if (!pl.simple) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        // (round 5, review: round discs round every building) the plan's square with a ragged edge: the
        // forest stands back a few pixels, the ground evens out towards the plan, no circle
        // (review 5.3: square clearings) between square and round, with a slow wide fraying
        const i = y * bw + x, hx = bx0 + x + ox, hy = by0 + y + oy, ax2 = Math.abs(x + 0.5 - cx), ay2 = Math.abs(y + 0.5 - cy);
        // (review 6: the forest beside a town ended in a straight edge along its square) rounder, the
        // plan's own ground is cleared below anyway
        const d = 0.25 * Math.max(ax2, ay2) + 0.75 * Math.hypot(ax2, ay2) * 0.85 + noise(hx * 0.05, hy * 0.05, 83) * 7 * sc + noise(hx * 0.15, hy * 0.15, 85) * 2.5 * sc;
        // round 6 (no forest round a town like a punched hole): the clearing reaches out in slow lobes
        // (up to 26 art pixels, round 6.3: wider and slower, the ring read as punched out), and beyond it the forest begins in clumps of 4 art pixels that thicken
        // over 28 art pixels: an open edge, not a ring
        let opn = 0;
        if (OPEN && Math.hypot(ax2, ay2) < (((G.PIX_STYLE && G.PIX_STYLE.gap) || 90) + 54 - noise(hx * 0.06, hy * 0.06, 90) * 6) * sc) { let da = Math.abs(Math.atan2(y + 0.5 - cy, x + 0.5 - cx) - th0) % (Math.PI * 2); if (da > Math.PI) da = Math.PI * 2 - da; const u = Math.max(0, Math.min(1, (da - 0.6) / 0.4)), w = u * u * (3 - 2 * u); opn = OPEN * w - 22 * sc * (1 - w); }   // (the kept side: the wood comes close, one mass, not a thin arc)
        const lobe = Math.max(0, noise(hx * 0.025, hy * 0.025, 86) * 18 + noise(hx * 0.07, hy * 0.07, 85) * 6 + 2) * sc + noise(hx * 0.3, hy * 0.3, 84) * 2 * sc, de = d - R - 3 * sc - opn;
        if (!pl.organic && (de < lobe || (de < lobe + 28 * sc && hash(hx >> 2, hy >> 2, 87) < 0.75 * (1 - (de - lobe) / (28 * sc))))) CL[i] = 1;   // (round 11: a factory or a port on its own ground: no clearing, the rim below)   // (review 6.3: thinning over 28 art pixels, the forest opens toward the town)
        const df = Math.hypot(ax2, ay2) + noise(hx * 0.05, hy * 0.05, 88) * 6 * sc, f0 = R * 0.7;
        if (Lnd[i] && df < Rf) { const w = df <= f0 ? 1 : Math.max(0, (Rf - df) / (Rf - f0)); E[i] += (ce - E[i]) * w * w * (3 - 2 * w) * 0.5; }   // (review 5.4: half, the relief stays round a town)
      }
      // the ground, rectangle by rectangle (a port's only near the water: a quay along the coast)
      const g = pl.ground;
      for (let r = 0; r < g.length; r++) {
        // (round 7: at the middle stage a line of one plan pixel could round to no width and vanish: a
        // slanting rail fell into dots) every rectangle keeps at least one art pixel each way
        const q = g[r], x0r = Math.round(cx + q[0] * sc), y0r = Math.round(cy + q[1] * sc);
        const X0 = Math.max(0, x0r), X1 = Math.min(bw, Math.max(x0r + 1, Math.round(cx + q[2] * sc))), Y0 = Math.max(0, y0r), Y1 = Math.min(bh, Math.max(y0r + 1, Math.round(cy + q[3] * sc)));
        for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
          const i = y * bw + x;
          // (round 8, phase 4: a town's street running a few pixels into the sea at the coast is not cut
          // off by the water: there the land is filled up under it, as a quay)
          if (!Lnd[i] && kind === 1 && DW[i] <= 6 && (q[4] === G.PM_MAT.ASPH || q[4] === G.PM_MAT.MARK || q[4] === G.PM_MAT.WALK || q[4] === G.PM_MAT.DRIVE)) { Lnd[i] = 1; if (E[i] < 0) E[i] = 0; }
          if (q[4] < 0) { CL[i] = 1; continue; }   // («Rework»: only no forest)
          if (!Lnd[i]) continue;   // (round 11: the port's road, car park and lawn also away from the water; new block 3: its yard too, the containers stand on it)
          if (kind === 1 && TC.length > 2) {
            const dm = Math.max(Math.abs(x + 0.5 - cx), Math.abs(y + 0.5 - cy));
            let near = false;
            for (let k = 0; k < TC.length && !near; k += 2) if ((TC[k] !== cx || TC[k + 1] !== cy) && Math.max(Math.abs(x + 0.5 - TC[k]), Math.abs(y + 0.5 - TC[k + 1])) < dm) near = true;
            if (near) continue;
          }
          GM[i] = q[4]; GR[i] = kind; GS[i] = stg; CL[i] = 1;
          if (r === 0 && kind >= 4 && kind !== 6 && !pl.organic && (x === X0 || y === Y0 || x === X1 - 1 || y === Y1 - 1)) GE[i] = 1;   // a fence round military ground
        }
      }
      // round 11, block 3 (point 12): the town lies on its own ground in the landscape, no clearing
      // round it: the wood and the meadows stand back only 1 to 3 art pixels from its ground, by the place
      if (pl.organic) {
        // round 11, new block 3 (points 14, 15): light ground under the heap and round a yard's paving,
        // ragged by a slow noise, then a band of worn, lighter grass (GZ 2) into the meadow: no hard
        // edge, no ring, no dither (no dotted edges); the distance from the plan's hard ground (not its
        // lawns and gardens: the green stays green outward)
        // (review of block 3: «fields between the houses»): no fields on the plan's ground and a few art
        // pixels round it (GZ 1); review of the new block 3: «green circles round the towns»: by the
        // distance from the plan's ground, ragged, not a disc of the plan's radius
        {
          const H = Math.max(2, Math.round((kind === 1 ? 6 : 5) * sc)), Rh = R + H + 8 * sc, hx0 = Math.max(0, Math.floor(cx - Rh)), hx1 = Math.min(bw - 1, Math.ceil(cx + Rh)), hy0 = Math.max(0, Math.floor(cy - Rh)), hy1 = Math.min(bh - 1, Math.ceil(cy + Rh));
          const hw = hx1 - hx0 + 1, hh = hy1 - hy0 + 1;
          const dist = function (seed) {
            const D = new Float32Array(hw * hh);
            for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) D[y * hw + x] = seed((y + hy0) * bw + x + hx0) ? 0 : 1e9;
            for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) {
              const j = y * hw + x; let v = D[j];
              if (x > 0) v = Math.min(v, D[j - 1] + 1);
              if (y > 0) { v = Math.min(v, D[j - hw] + 1); if (x > 0) v = Math.min(v, D[j - hw - 1] + 1.414); if (x < hw - 1) v = Math.min(v, D[j - hw + 1] + 1.414); }
              D[j] = v;
            }
            for (let y = hh - 1; y >= 0; y--) for (let x = hw - 1; x >= 0; x--) {
              const j = y * hw + x; let v = D[j];
              if (x < hw - 1) v = Math.min(v, D[j + 1] + 1);
              if (y < hh - 1) { v = Math.min(v, D[j + hw] + 1); if (x < hw - 1) v = Math.min(v, D[j + hw + 1] + 1.414); if (x > 0) v = Math.min(v, D[j + hw - 1] + 1.414); }
              D[j] = v;
            }
            return D;
          };
          if (hw > 0 && hh > 0) {
            const DA = dist(function (i) { return GR[i] === kind && GM[i]; });
            for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) {
              const X = x + hx0, Y = y + hy0, hx = bx0 + X + ox, hy = by0 + Y + oy;
              if (DA[y * hw + x] < (4 + 3 * noise(hx * 0.07, hy * 0.07, 94)) * sc + 2) GZ[Y * bw + X] = 1;
            }
            const D = dist(function (i) { const m = GM[i]; return GR[i] === kind && m && m !== 4 && m !== 13 && m !== 11; });
            for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) {
              const d0 = D[y * hw + x];
              if (!(d0 > 0) || d0 > H + 2) continue;
              const X = x + hx0, Y = y + hy0, i = Y * bw + X;
              if (GR[i] || GM[i] || !Lnd[i]) continue;
              const hx = bx0 + X + ox, hy = by0 + Y + oy, a = H * (0.45 + 0.4 * noise(hx * 0.09, hy * 0.09, 93));
              if (d0 < a) { GR[i] = kind; GS[i] = kind === 1 ? Math.max(2, stg) : stg; CL[i] = 1; }
              else if (d0 < a + 2 * sc) { GZ[i] = 2; CL[i] = 1; }
            }
          }
        }
        const Rr = R + 4 * sc, y0 = Math.max(0, Math.floor(cy - Rr)), y1 = Math.min(bh - 1, Math.ceil(cy + Rr)), x0 = Math.max(0, Math.floor(cx - Rr)), x1 = Math.min(bw - 1, Math.ceil(cx + Rr));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const i = y * bw + x;
          if (CL[i] || !Lnd[i]) continue;
          const rr = Math.round((1 + Math.floor(hash(bx0 + x + ox >> 1, by0 + y + oy >> 1, 89) * 3)) * sc);
          search: for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < bw && yy < bh && GR[yy * bw + xx] === kind && GM[yy * bw + xx]) { CL[i] = 1; break search; } }
        }
      }
    }
    // 1d. small things around the buildings, only close up (plan «Songs of Conquest»): fields with
    // fences around a town and, from picture C, houses growing outward; crates and barrels at a
    // factory; small boats at a port. Everything from the place (hash), never from chance or time.
    // DEC: a colour (0 none), DSH: a shadow of one of them, FLD: a field (kind + 1)
    const DEC = new Uint32Array(NB), DSH = new Uint8Array(NB), FLD = new Uint8Array(NB), NOF = new Uint8Array(NB);   // round 6: NOF no field (meadow round a farm)
    const modernT = !G.PIX_STYLE || G.PIX_STYLE.era !== 'mittelalter';
    const GAPF = (G.PIX_STYLE && G.PIX_STYLE.gap) || 90;   // round 5: fields reach no further than every tile knows the buildings (its rim)
    const PMM = G.PM_MAT;   // the plan's materials (MAT is taken below by the colours of the ground)
    if (st && st.length && detail === 2 && sc === 1 && !(G.PIX_STYLE && G.PIX_STYLE.rework)) {   // («Rework»: the places bring their own)
      const dot = function (x, y, c) { if (x >= 0 && y >= 0 && x < bw && y < bh) DEC[y * bw + x] = c; };
      const shd = function (x, y) { if (x >= 0 && y >= 0 && x < bw && y < bh && !DEC[y * bw + x]) DSH[y * bw + x] = 1; };
      const C = DECOR;
      for (let q = 0; q < st.length; q += SN) {
        if (st[q + 2] >= 98) continue;
        const kind = st[q + 2], stg = st[q + 3] & 7, R = Math.max(st[q + 6] || 0, P.groundR[kind][stg] * 0.7);
        const cx = (st[q] + 0.5) * K + (st[q + 4] || 0) - bx0, cy = (st[q + 1] + 0.5) * K + (st[q + 5] || 0) - by0;
        if (kind === 1) {
          // round 2: fields only in a ring round the town (FLD 1: there may be a field; which and
          // its hedges come from fieldAt, the same lots as in the valleys)
          const Rf = R + P.fieldR + stg * 4, Rl = modernT ? Math.min(Rf * 1.8, GAPF) : Rf, y0 = Math.max(1, Math.floor(cy - Rl)), y1 = Math.min(bh - 2, Math.ceil(cy + Rl)), x0 = Math.max(1, Math.floor(cx - Rl)), x1 = Math.min(bw - 2, Math.ceil(cx + Rl));   // round 5: the loop as far as the ragged edge can reach
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const i = y * bw + x;
            if (!Lnd[i] || GR[i] || DW[i] <= 2) continue;
            const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy), d = modernT ? Math.max(dx, dy) * 0.85 + Math.min(dx, dy) * 0.25 : (dx + dy) * 0.7 + Math.sqrt(dx * dx + dy * dy) * 0.3;
            // round 5: a ragged edge between 60 and 100 % of a reach that stays inside what every tile knows (GAPF): no straight cut
            const Rb = Math.min(Rf * 1.3, (GAPF - 6) * 0.85), nf = (noise((bx0 + x + ox) * 0.035, (by0 + y + oy) * 0.035, 93) * 0.7 + noise((bx0 + x + ox) * 0.09, (by0 + y + oy) * 0.09, 94) * 0.3) * 0.5 + 0.5;
            if (modernT ? d > Rb * (0.6 + 0.4 * nf) : d > Rf + noise((bx0 + x + ox) * 0.15, (by0 + y + oy) * 0.15, 93) * 5) continue;
            if (!modernT) FLD[i] = 1;   // round 5: the modern towns have no field patch of their own (review: a block round every town); farmland makes the fields
          }
          // houses in groups along the four roads out of the town: the houses themselves are pictures
          // in the style of the towns, drawn by the page (G.PixMap.townHouses); here only their
          // gardens (vegetable rows in a fence) and, at some, a tree or a haystack
          const oth = [];
          for (let q2 = 0; q2 < st.length; q2 += SN) if (q2 !== q && st[q2 + 2] < 98) oth.push((st[q2] + 0.5) * K + (st[q2 + 4] || 0) + src.ox * K, (st[q2 + 1] + 0.5) * K + (st[q2 + 5] || 0) + src.oy * K, Math.max(st[q2 + 6] || 0, P.groundR[st[q2 + 2]][st[q2 + 3] & 7] * 0.7));
          const hs = townHouses(src, st[q], st[q + 1], stg, st[q + 4] || 0, st[q + 5] || 0, R, K, oth, RAILS);
          if (modernT) {
            // round 4: each house on its lot: a garden, a hedge round three sides, a drive to the road;
            // a farm: a yard of trodden earth and two tracks of the tractor into the field
            const rc = (x0, y0, x1, y1, mat) => { for (let yy = Math.max(0, y0); yy < Math.min(bh, y1); yy++) for (let xx = Math.max(0, x0); xx < Math.min(bw, x1); xx++) { const k2 = yy * bw + xx; if (!Lnd[k2] || GR[k2] || DW[k2] <= 1) continue; GM[k2] = mat; FLD[k2] = 0; CL[k2] = 1; } };
            const ccx = Math.round(cx), ccy = Math.round(cy);
            for (let m = 0; m < hs.length; m += 4) {
              const hx0 = Math.round(hs[m]) - bx0 - ox, hy0 = Math.round(hs[m + 1]) - by0 - oy, o2 = hs[m + 3];
              if (hs[m + 2] >= 0.9) {
                rc(hx0 - 13, hy0 - 10, hx0 + 14, hy0 + 11, PMM.DIRT);
                // round 6: meadow round the farm (8 art pixels), so it never stands on a field
                for (let yy = Math.max(0, hy0 - 18); yy < Math.min(bh, hy0 + 19); yy++) for (let xx = Math.max(0, hx0 - 21); xx < Math.min(bw, hx0 + 22); xx++) NOF[yy * bw + xx] = 1;
                if (o2 === 0) { rc(hx0 - 4, hy0 + 11, hx0 - 3, hy0 + 30, PMM.TRACK); rc(hx0, hy0 + 11, hx0 + 1, hy0 + 30, PMM.TRACK); rc(hx0 - 5, ccy + 7, hx0 - 2, hy0 - 10, PMM.DRIVE); }
                else { rc(hx0 + 14, hy0 - 2, hx0 + 32, hy0 - 1, PMM.TRACK); rc(hx0 + 14, hy0 + 2, hx0 + 32, hy0 + 3, PMM.TRACK); rc(ccx + 7, hy0 - 1, hx0 - 13, hy0 + 2, PMM.DRIVE); }
                continue;
              }
              if (o2 === 0) {      // below a road across: the lot 13 × 11, the drive up on its right
                rc(hx0 - 6, hy0 - 5, hx0 + 7, hy0 + 6, PMM.GARDEN);
                rc(hx0 - 6, hy0 - 5, hx0 - 5, hy0 + 6, PMM.HEDGE); rc(hx0 + 6, hy0 - 5, hx0 + 7, hy0 + 6, PMM.HEDGE); rc(hx0 - 6, hy0 + 5, hx0 + 7, hy0 + 6, PMM.HEDGE);
                rc(hx0 + 4, ccy + 7, hx0 + 6, hy0 + 1, PMM.DRIVE);
              } else {             // right of a road down: the lot 12 × 13, the drive on its lower side
                rc(hx0 - 5, hy0 - 6, hx0 + 7, hy0 + 7, PMM.GARDEN);
                rc(hx0 - 5, hy0 - 6, hx0 + 7, hy0 - 5, PMM.HEDGE); rc(hx0 - 5, hy0 + 6, hx0 + 7, hy0 + 7, PMM.HEDGE); rc(hx0 + 6, hy0 - 6, hx0 + 7, hy0 + 7, PMM.HEDGE);
                rc(ccx + 7, hy0 + 3, hx0 - 2, hy0 + 5, PMM.DRIVE);
              }
            }
          } else for (let m = 0; m < hs.length; m += 4) {
            const hx0 = Math.round(hs[m]) - bx0 - ox, hy0 = Math.round(hs[m + 1]) - by0 - oy, side = hs[m + 3];
            for (let yy = -4; yy <= 4; yy++) for (let xx = -5; xx <= 5; xx++) { const k2 = (hy0 + yy) * bw + hx0 + xx; if (k2 >= 0 && k2 < NB) { FLD[k2] = 0; CL[k2] = 1; } }   // its yard: no field, no forest
            const gx = hx0 + (side > 0 ? 6 : -11), gy = hy0 - 2;
            for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 5; xx++) {
              const x2 = gx + xx, y2 = gy + yy, k2 = y2 * bw + x2;
              if (x2 < 0 || y2 < 0 || x2 >= bw || y2 >= bh || !Lnd[k2] || GR[k2] || DW[k2] <= 2) continue;
              FLD[k2] = 0; CL[k2] = 1;
              DEC[k2] = yy === 0 || yy === 4 || xx === 0 || xx === 4 ? ((xx + yy) & 1 ? C.fence : 0) || C.bed : (yy & 1 ? C.bed : C.bed2);
            }
            const ex = hs[m + 2];
            if (ex < 0.2) { const tx = hx0 + (side > 0 ? -7 : 6), ty = hy0 + 3; for (const [a, b2, c] of [[0, 0, C.leaf[1]], [1, 0, C.leaf[0]], [0, 1, C.leaf[0]], [1, 1, C.leaf[2]]]) dot(tx + a, ty + b2, c); shd(tx + 2, ty + 1); shd(tx + 1, ty + 2); shd(tx + 2, ty + 2); }
            else if (ex < 0.32) { const tx = hx0 + (side > 0 ? -6 : 5), ty = hy0 + 4; dot(tx, ty, C.hay[0]); dot(tx + 1, ty, C.hay[0]); dot(tx, ty + 1, C.hay[1]); dot(tx + 1, ty + 1, C.hay[1]); shd(tx + 2, ty + 1); shd(tx + 1, ty + 2); }
          }
        } else if (kind === 2) {
          // crates and barrels at the rim of a factory's ground
          const g2 = 4, y0b = Math.floor((cy - R) / g2), y1b = Math.ceil((cy + R) / g2), x0b = Math.floor((cx - R) / g2), x1b = Math.ceil((cx + R) / g2);
          for (let gy2 = y0b; gy2 <= y1b; gy2++) for (let gx2 = x0b; gx2 <= x1b; gx2++) {
            const hx = gx2 + Math.floor((bx0 + ox) / g2), hy = gy2 + Math.floor((by0 + oy) / g2), px = gx2 * g2, py = gy2 * g2;
            const dx = Math.abs(px + 1 - cx), dy = Math.abs(py + 1 - cy), d = (dx + dy) * 0.7 + Math.sqrt(dx * dx + dy * dy) * 0.3;
            if (d < R - 9 || d > R - 3 || hash(hx, hy, 100) > 0.4) continue;
            const j = py * bw + px;
            if (px < 1 || py < 1 || px + 3 >= bw || py + 3 >= bh || GR[j] !== 2) continue;
            const c = hash(hx, hy, 101) < 0.6 ? C.crate : C.barrel;
            dot(px, py, c[0]); dot(px + 1, py, c[0]); dot(px, py + 1, c[1]); dot(px + 1, py + 1, c[1]);
            shd(px + 2, py + 1); shd(px + 2, py + 2); shd(px + 1, py + 2);
          }
        } else if (kind === 3) {
          // small boats on the water by a port
          let nb = 0;
          const g2 = 9, Rb = R + 10, y0b = Math.floor((cy - Rb) / g2), y1b = Math.ceil((cy + Rb) / g2), x0b = Math.floor((cx - Rb) / g2), x1b = Math.ceil((cx + Rb) / g2);
          for (let gy2 = y0b; gy2 <= y1b; gy2++) for (let gx2 = x0b; gx2 <= x1b; gx2++) {
            const hx = gx2 + Math.floor((bx0 + ox) / g2), hy = gy2 + Math.floor((by0 + oy) / g2);
            if (nb >= 3 || hash(hx, hy, 102) > 0.3) continue;
            const px = gx2 * g2 + Math.floor(hash(hx, hy, 103) * 4), py = gy2 * g2 + Math.floor(hash(hx, hy, 104) * 4);
            let ok = px >= 1 && py >= 1 && px + 6 < bw && py + 3 < bh;
            for (let yy = py - 1; yy <= py + 2 && ok; yy++) for (let xx = px - 1; xx <= px + 6; xx++) { const j = yy * bw + xx; if (Lnd[j] || DW[j] < 3 || DEC[j]) { ok = false; break; } }
            if (!ok) continue;
            for (let xx = 1; xx < 5; xx++) dot(px + xx, py, C.deck);
            dot(px, py + 1, C.hull); for (let xx = 1; xx < 5; xx++) dot(px + xx, py + 1, C.hull); dot(px + 5, py + 1, C.hull);
            dot(px + 2, py - 1, C.sail);
            for (let xx = 1; xx <= 5; xx++) shd(px + xx, py + 2);
            dot(px - 1, py + 1, C.foam);
            nb++;
          }
        }
      }
    }
    // 2. per art pixel: light (SH), snow (S), cover (CV), forest (F, its kind KD, how full TH)
    const L = P.light, ll = Math.hypot(L[0], L[1], L[2]), Lx = L[0] / ll, Ly = L[1] / ll, Lz = L[2] / ll;
    const SH = new Float32Array(NB), S = new Uint8Array(NB), CV = new Uint8Array(NB), F = new Uint8Array(NB), KD = new Uint8Array(NB), TH = new Float32Array(NB);
    const snowBits = src.hasSnow ? PKM : null;
    for (let y = n; y < bh - n; y++) for (let x = n; x < bw - n; x++) {
      const i = y * bw + x;
      if (!Lnd[i]) continue;
      const fx = (bx0 + x + 0.5) / K, fy = (by0 + y + 0.5) / K, nx0 = fx + src.ox, ny0 = fy + src.oy, hx = bx0 + x + ox, hy = by0 + y + oy, h = E[i];
      // relief: slope in metres per tile from the neighbours one art pixel away
      const gx = (E[i + 1] - E[i - 1]) * 0.5 * K, gy = (E[i + bw] - E[i - bw]) * 0.5 * K;
      const nx = -gx * P.tilt, ny = -gy * P.tilt;
      let sh = (nx * Lx + ny * Ly + Lz) / Math.sqrt(nx * nx + ny * ny + 1) / Lz;
      let st = (h - P.reliefFrom) / (P.reliefTo - P.reliefFrom);
      st = st < P.flat ? P.flat : st > 1 ? 1 : st;
      sh = 1 + (sh - 1) * st;
      sh = Math.round((sh - 1) * P.steps) / P.steps + 1;
      sh = sh < P.lo ? P.lo : sh > P.hi ? P.hi : sh;
      if (h < 600 && sh > 1.05) sh = 1.05;   // round 4/5: sunny slopes of the low land not lime green
      if (h > P.calmFrom) sh = sh < 1 - P.calmCut ? P.calmLo : sh > 1 + P.calmCut ? P.calmHi : 1;   // round 10: three tones in the mountains
      SH[i] = detail === 0 ? 1 : sh;     // far: no relief, only colour and the strong lines
      // cover: the smoothed cover, read a little off the tile (fixed noise) so its edges are ragged, not square
      let cv;
      if (ufAt(fx, fy) & 32) cv = LW[(Math.floor(fy) - ty0) * tw + Math.floor(fx) - tx0] & 7 || 1;   // the same cover all round: no jitter needed
      else {
        const jx = noise(nx0 * 1.3, ny0 * 1.3, 11) * 0.6, jy = noise(nx0 * 1.3, ny0 * 1.3, 12) * 0.6;
        cv = LW[(Math.floor(fy + jy) - ty0) * tw + Math.floor(fx + jx) - tx0] & 7 || 1;
      }
      CV[i] = cv;
      // snow: cold enough at this height, the rim shifted by fixed noise, lower in hollows
      const mass = massAt(fx, fy), line = Math.max((src.rowT(fy) - P.snowT) * 1000 / G.CLIMATE.lapse, mass + P.snowRelief);
      // far below the line (more than the noise, the hollows and the patches could lift it): no noise needed
      const low = h + P.snowCoarse + P.snowFine + P.valley + P.fringe + 40 + (P.snowLee ? P.snowLeeMax + P.snowRidgeMax : 0) < line;
      let hs, lap;
      if (P.snowLee) {
        // round 11, block 4 (point 19): no round patches from a coarse noise any more; the snow lies
        // lower on the side away from the light (the relief's raw light, before the three tones) and
        // on the ridges (where the ground bends down to all sides), the rim only a little ragged
        lap = low ? 0 : (E[i - n] + E[i + n] + E[i - n * bw] + E[i + n * bw] - 4 * h) * K * K / (n * n);
        const raw = (nx * Lx + ny * Ly + Lz) / Math.sqrt(nx * nx + ny * ny + 1) / Lz;
        let lee = (1 - raw) * P.snowLee, rid = -lap * P.snowRidge;
        lee = lee < -P.snowLeeMax ? -P.snowLeeMax : lee > P.snowLeeMax ? P.snowLeeMax : lee;
        rid = rid < 0 ? 0 : rid > P.snowRidgeMax ? P.snowRidgeMax : rid;
        hs = low ? -1e9 : h + lee + rid + noise(nx0 * 1.4, ny0 * 1.4, 22) * P.snowFine;
      } else {
        hs = low ? -1e9 : h + noise(nx0 * 0.6, ny0 * 0.6, 21) * P.snowCoarse + noise(nx0 * 1.4, ny0 * 1.4, 22) * P.snowFine;
        lap = low ? 0 : (E[i - n] + E[i + n] + E[i - n * bw] + E[i + n * bw] - 4 * h) * K * K / (n * n);
      }
      let snow = hs > line || (!P.snowLee && hs > line - P.valley && lap > P.hollow) || cv === 6;
      // the snow cap of the data (map.snow) only where the ground stands out: it marks much of Tibet
      if (!snow && snowBits && h > mass + P.snowRelief / 2 && src.soft(snowBits, fx, fy, 256) > 0.5) snow = true;
      if (!snow && detail === 2 && hs > line - P.fringe && hash(hx >> 1, hy >> 1, 5) < P.fringeShare) snow = true;
      S[i] = snow ? 1 : 0;
      // forest: the joined areas with a ragged rim, below the tree line, thinner just under it
      if (snow || CL[i] || FLD[i] || DEC[i]) continue;
      const tree = line * P.treeShare;
      if (h >= tree) continue;
      const ufw = ufAt(fx, fy);
      if (ufw & 8) continue;   // no forest anywhere near
      if (!(ufw & 4) && softW(LW, L_FOREST, fx, fy) + noise(nx0 * 1.7, ny0 * 1.7, 51) * P.forestRim <= 0.5) continue;
      F[i] = 1;
      TH[i] = Math.min(1, (tree - h) / P.treeFade);
      KD[i] = (LW[(Math.floor(fy) - ty0) * tw + Math.floor(fx) - tx0] >> 4) & 3;
    }
    // 2b. cast shadows (plan «Songs of Conquest»): a pixel lies in the shadow of the land toward the
    // light when that rises more than shadowM metres per art pixel of distance (the same shade as
    // trees and buildings, G.PIX_STYLE.shade). Only within the buffer's margin, so tiles meet.
    const SHD = new Uint8Array(NB);
    if (detail > 0) {
      const sm = P.shadowM / sc, T = Math.min(12, M - 1);
      for (let y = M - 2; y < M + ah + 2; y++) for (let x = M - 2; x < M + aw + 2; x++) {
        const i = y * bw + x;
        if (!Lnd[i]) continue;
        const hp = E[i];
        for (let t = 1; t <= T; t++) if (E[i - t * (bw + 1)] - hp > t * sm) { SHD[i] = 1; break; }
      }
    }
    // 3. crowns: per art pixel the front crown over it (-1 none) and its kind, with 2 art pixels
    // more to the upper left for the shadow at the rim
    const CAN = new Int8Array(NB).fill(-1), CK = new Uint8Array(NB), CT = new Uint8Array(NB), g = Math.max(2, Math.round(P.clumpCell * sc));
    // round 2, speed: every cell's crown worked out once (place, whether one grows, kind, radius,
    // tone, its order), the pixels then only compare (before: five hashes per cell and pixel)
    if (detail > 0) {
      const gx0 = Math.floor((bx0 + ox) / g) - 3, gy0 = Math.floor((by0 + oy) / g) - 3, gw = Math.ceil(bw / g) + 7, gh = Math.ceil(bh / g) + 7, gn = gw * gh;
      const CCX = new Int32Array(gn), CCY = new Int32Array(gn), CR = new Float32Array(gn), CKD = new Int8Array(gn).fill(-1), CTN = new Uint8Array(gn), CKK = new Float32Array(gn), CTL = new Uint8Array(gn);
      for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) {
        const X = gx0 + cx, Y = gy0 + cy, ccx = X * g + Math.floor(hash(X, Y, 40) * g), ccy = Y * g + Math.floor(hash(X, Y, 41) * g), q = cy * gw + cx;
        const bxx = ccx - ox - bx0, byy = ccy - oy - by0;
        if (bxx < 0 || byy < 0 || bxx >= bw || byy >= bh) continue;
        const ci = byy * bw + bxx;
        if (!F[ci] || hash(X, Y, 43) >= TH[ci]) continue;
        const kd = KD[ci], wd = P.woods[kd];
        if (wd.n < 1 && hash(X, Y, 46) >= wd.n) continue;
        CCX[q] = ccx; CCY[q] = ccy; CKD[q] = kd; CTL[q] = wd.tall ? 1 : 0;
        CR[q] = Math.max(1, (wd.r[0] + Math.floor(hash(X, Y, 42) * (wd.r[1] - wd.r[0] + 1))) * sc);
        CKK[q] = ccx + ccy + hash(X, Y, 44) * 0.5; CTN[q] = Math.floor(hash(X, Y, 47) * 3);
      }
      for (let y = M - 2; y < M + ah; y++) for (let x = M - 2; x < M + aw; x++) {
        const i = y * bw + x;
        // a crown only on the forest or right next to it (the rim frays out by one art pixel)
        if (!(F[i] || F[i - 1] || F[i + 1] || F[i - bw] || F[i + bw] || F[i - bw - 1] || F[i - bw + 1] || F[i + bw - 1] || F[i + bw + 1])) continue;
        const hx = bx0 + x + ox, hy = by0 + y + oy, gx = Math.floor(hx / g) - gx0, gy = Math.floor(hy / g) - gy0;
        let best = -1, bk = 0, bt = 1, key = -1e9;
        for (let cy = gy - 2; cy <= gy + 2; cy++) for (let cx = gx - 2; cx <= gx + 2; cx++) {
          const q = cy * gw + cx;
          if (CKD[q] < 0) continue;   // (cells of 6 and radii to 6: two cells round are enough)
          const r = CR[q], dx = hx - CCX[q], dy = hy - CCY[q];
          if ((CTL[q] ? 1.2 * dx * dx : dx * dx) + dy * dy > r * r + 1) continue;   // seen from above (29.11.2026): conifers almost round
          const kk = CKK[q];
          if (kk <= key) continue;
          key = kk; bk = CKD[q]; bt = CTN[q];
          const lit = -(dy + dx) / (2 * r);
          best = lit < LV[0] ? 0 : lit < LV[1] ? 1 : lit < LV[2] ? 2 : lit < LV[3] ? 3 : 4;
        }
        CAN[i] = best; CK[i] = bk; CT[i] = bt;
      }
    }
    // rivers: the B-spline of each kind over the tiles, 1 art pixel around the picture; a river
    // runs where it is highest across (a ridge), so the line stays 1 art pixel wide at every zoom
    const RG = new Float32Array(NB), RL = new Float32Array(NB), RS = new Float32Array(NB), rr = Math.max(2, Math.round(K * P.riverPeak));
    if (feat) for (let y = M - 3 - rr; y < M + ah + 2 + rr; y++) for (let x = M - 3 - rr; x < M + aw + 2 + rr; x++) {
      const i = y * bw + x, fx = (bx0 + x + 0.5) / K, fy = (by0 + y + 0.5) / K;
      if (ufAt(fx, fy) & 16) continue;   // no river near: all three stay 0
      RG[i] = softR(0, fx, fy);
      if (detail > 0) RL[i] = softR(1, fx, fy);
      if (detail === 2) RS[i] = softR(2, fx, fy);
    }
    // a ridge: highest across the line. «Across» is the one of four directions (across, down, two
    // diagonals) in which the value bends down most; along it the pixel must be the highest.
    const DIRS = [1, bw, bw + 1, bw - 1];
    const ridge = function (R, i) {
      const v = R[i];
      if (v <= P.riverMin0) return false;
      let d = 1, best = 1e9;
      for (let k = 0; k < 4; k++) {
        const o = DIRS[k], c2 = (R[i + o] + R[i - o] - 2 * v) / (k < 2 ? 1 : 2);
        if (c2 < best) { best = c2; d = o; }
      }
      if (!(v > R[i - d] && v >= R[i + d])) return false;
      // and nearly as high as the highest around: no side ridges on the bumps of the river data
      for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) if (R[i + dy * bw + dx] * P.riverTop > v) return false;
      return true;
    };
    // 0 none, 1 brook, 2 river; wide: the ridge or its neighbours (2: left and up, 3: all four, 4: two to the left and up)
    const wideAt = function (R, i, w) {
      if (ridge(R, i)) return true;
      if (w < 2) return false;
      if (ridge(R, i - 1) || ridge(R, i - bw)) return true;
      if (w > 2 && (ridge(R, i + 1) || ridge(R, i + bw))) return true;
      return w > 3 && (ridge(R, i - 2) || ridge(R, i - 2 * bw) || ridge(R, i - bw - 1));
    };
    const wG = detail === 2 ? 4 : detail === 1 ? 2 : 1, wL = detail === 2 ? 3 : 1;
    const riverAt = function (i) {
      if (!Lnd[i] || S[i]) return 0;
      if (wideAt(RG, i, wG) || (detail > 0 && wideAt(RL, i, wL))) return 2;
      return detail === 2 && ridge(RS, i) ? 1 : 0;
    };
    // 4. the colours
    const band = function (i, step, own) { return Lnd[i] ? Math.floor(E[i] / step) : own; };
    const sea = P.water.map(rgb), foam = rgb(P.foam), sn = P.snow.map(rgb), snl = P.snowLines.map(rgb), hyp = P.hyp.map(function (h) { return rgb(h.c); });
    const ground = P.ground.map(function (h) { return h ? rgb(h) : null; });
    const woods = P.woods.map(function (w) { return w.c.map(rgb); }), forest = rgb(P.forest), forestFar = rgb(P.forestFar);
    const river = rgb(P.river), brook = rgb(P.brook), crack = rgb(P.crack), swamp = rgb(P.swampC);
    const quayC = P.quayC.map(rgb), shallowC = P.shallowC.map(rgb), glintC = rgb(P.glintC), sandC = P.sandC.map(rgb);
    const MAT = [null, null, null, null, null, null, null, null].map(function () { return null; });
    MAT[1] = P.dirtC.map(rgb); MAT[2] = P.gravelC.map(rgb); MAT[4] = P.concC.map(rgb); MAT[8] = P.paveC.map(rgb);
    MAT[9] = P.lawnC.map(rgb);
    const asph = [rgb('#4f515e'), rgb('#3d4552')], lineC = rgb('#cbd0d3'), railC = rgb('#a4acb1'), platC = rgb('#b1bdd0');
    const tkC = [rgb('#5b626e'), rgb('#a4acb1'), rgb('#59342f'), rgb('#8e9071'), rgb('#2c303d')];   // round 6: a station's track, as the page draws a route's (src/06_view.js, trackPix)
    const mapCover = src.hasCover, K0f = (o && o.K) || K;   // art pixels of the full size per tile
    const modern = !G.PIX_STYLE || G.PIX_STYLE.era !== 'mittelalter';
    const lotC = P.lotC.map(rgb), hedgeC = P.hedgeC.map(rgb), meadowC = P.meadowC.map(rgb), rimC = rgb(P.rimC), fenceP = rgb("#2c303d"), townL = rgb("#232b30"), LUT = P.snap ? snapTable() : null;
    const tuftC = P.tuftC.map(rgb), fieldC = P.fieldC.map(rgb), duneC = P.duneC.map(rgb), mossC = P.mossC.map(rgb);
    const c = [0, 0, 0];
    const put = function (a) { c[0] = a[0]; c[1] = a[1]; c[2] = a[2]; };
    const mul = function (f) { c[0] *= f; c[1] *= f; c[2] *= f; };
    // round 6: close up the rivers once per pixel of the tile and a pixel round it (their banks ask the neighbours)
    const RVA = detail >= 1 && feat ? new Uint8Array(NB) : null;   // (round 7: at the middle stage too, for its bank)
    if (RVA) for (let y = M - 2; y < ah + M + 2; y++) for (let x = M - 2; x < aw + M + 2; x++) { const j = y * bw + x; if (j >= 0 && j < NB) RVA[j] = riverAt(j) + 1; }
    const rvOf = function (j) { return RVA && RVA[j] ? RVA[j] - 1 : riverAt(j); };
    // round 8, Phase 4 (bridges at 45°, the rail's and the road's offset): under a straight leg of a
    // track (o.structs kind 98: across 0/1, from, to, line; tiles × 1024, src/06j_pixworld.js) a river
    // runs square across, 14 art pixels either side of the line (the road beside it; a parallel leg
    // close by in the same stretch: the zone takes in both), and bends back to its own course over T
    // pixels either side (eased; each row joined to the last, no gap between the steps)
    const LEGS = [];
    if (RVA && st) for (let q = 0; q < st.length; q += SN) if (st[q + 2] === 98) {
      const hor = st[q + 3] === 0, o0 = hor ? bx0 : by0, p0 = hor ? by0 : bx0;
      LEGS.push([hor, Math.ceil((st[q + 4] / 1024 + 0.5) * K - o0), Math.floor((st[q + 5] / 1024 + 0.5) * K - o0), (st[q + 6] / 1024 + 0.5) * K - p0]);
    }
    // (RVO: the river before, where a leg changed it: the mask tells it apart, 4 and 5, for G.PixWorld.riverPx0)
    const RVO = LEGS.length ? new Uint8Array(NB) : null;
    for (const L of LEGS) {
      const hor = L[0], ua = L[1], ub = L[2], c = L[3], Z = 14 * sc, T = Math.max(3, Math.round(12 * sc));
      let vz0 = Math.floor(c - Z), vz1 = Math.ceil(c + Z);
      // (a parallel leg close by on one side (its road between the two): the river stays square on to
      // that leg's line and bends back on the other side only)
      let nb = 0;
      // (only a leg the river crosses too: where it crosses this one's line, that leg runs as well)
      const cr = [], vc = Math.round(c - 0.5);
      if (vc >= 0 && vc < (hor ? bh : bw)) for (let u = Math.max(0, ua); u <= Math.min((hor ? bw : bh) - 1, ub); u++) if (riverAt(hor ? vc * bw + u : u * bw + vc)) cr.push(u);
      const crosses = function (O) { if (!cr.length) return O[1] - K <= ub && O[2] + K >= ua; for (const u of cr) if (u >= O[1] - 2 && u <= O[2] + 2) return true; return false; };
      for (const O of LEGS) if (O !== L && O[0] === hor && crosses(O) && Math.abs(O[3] - c) <= 2 * Z + 2 * T + 2) {
        nb |= O[3] > c ? 2 : 1;
        if (O[3] > c) vz1 = Math.max(vz1, Math.ceil(O[3])); else vz0 = Math.min(vz0, Math.floor(O[3]));
      }
      const vt = vz0 - T - 1, vb = vz1 + T + 1, UL = hor ? bw : bh, VL = hor ? bh : bw;
      if (vt < 0 || vb >= VL || ub - ua < 4) continue;
      const ix = function (u, v) { return hor ? v * bw + u : u * bw + v; };
      // (the river looked for a zone's height beyond the leg's ends: a slanting one crossing near an end)
      const u0 = Math.max(0, ua - (vb - vt)), u1 = Math.min(UL - 1, ub + (vb - vt));
      const runs = function (v) {
        const r = [];
        for (let u = u0; u <= u1; u++) {
          const k = riverAt(ix(u, v)); if (!k) continue;
          let e = u, kk = k; while (e + 1 <= u1 && riverAt(ix(e + 1, v))) { e++; kk = Math.max(kk, riverAt(ix(e, v))); }
          if (u > u0 && e < u1) r.push([(u + e + 1) / 2, e - u + 1, kk]);
          u = e;
        }
        return r;
      };
      const top = runs(vt), bot = runs(vb), H = vb - vt;
      const ease = function (t) { return t * t * (3 - 2 * t); };
      for (const a of top) {
        let b = null;
        for (const x of bot) if (Math.abs(x[0] - a[0]) <= 1.5 * H && (!b || Math.abs(x[0] - a[0]) < Math.abs(b[0] - a[0]))) b = x;
        if (!b || Math.abs(b[0] - a[0]) < 1 || (a[0] + b[0]) / 2 < ua + 2 || (a[0] + b[0]) / 2 > ub - 2) continue;   // (none, already square, or crossing past the leg's ends)
        const w = Math.max(a[1], b[1]), kind = Math.max(a[2], b[2]), mid = (a[0] + b[0]) / 2;
        // (the middle: where the river crosses the leg's line now (the bridge stays), else halfway)
        let cc = 0, cn = 0;
        for (const u of cr) if (Math.abs(u + 0.5 - mid) <= Math.abs(b[0] - a[0]) / 2 + w) { cc += u + 0.5; cn++; }
        const m0 = nb === 2 ? b[0] : nb === 1 ? a[0] : Math.round((cn ? cc / cn : mid) * 2) / 2;
        // (not onto a plan's paving or buildings (its lawn and gardens may go): the river keeps 4 pixels clear of it (the road's
        // end into the plan), moved along the leg by up to 8 pixels, else it is left as it runs)
        // (a row where the river already runs there, as wide: it stays as it is, whatever lies beside it)
        const asIs = function (mm, v) { let n = 0, sx = 0; for (let u = Math.max(0, Math.round(mm - w)); u <= Math.min(UL - 1, Math.round(mm + w)); u++) if (riverAt(ix(u, v))) { n++; sx += u + 0.5; } return n >= w - 1 && Math.abs(sx / n - mm) <= 1.5; };
        const gap = Math.max(2, Math.round(4 * sc)), clear = function (mm) { for (let v = vz0; v <= vz1; v++) if (!asIs(mm, v)) for (let u = Math.round(mm - w / 2) - gap; u < Math.round(mm - w / 2) + w + gap; u++) { if (u < 0 || u >= UL) return false; const gm = GM[ix(u, v)]; if (gm && gm !== 4 && gm !== 13) return false; } return true; };
        let m = null;
        for (let d = 0; d <= 8 && m === null; d++) { if (clear(m0 - d)) m = m0 - d; else if (d && clear(m0 + d)) m = m0 + d; }
        if (m === null) continue;
        const reach = w + Math.abs(b[0] - a[0]) / 2 + 3;
        let ps = Math.round(a[0] - a[1] / 2), pe = ps + a[1];
        for (let v = vt + 1; v < vb; v++) {
          const f = (v - vt) / H, line = a[0] + (b[0] - a[0]) * f;
          const tu = v < vz0 ? ease((v - vt) / (vz0 - vt)) : v > vz1 ? ease((vb - v) / (vb - vz1)) : 1, end = v > vz1 ? b : a;
          const ct = end[0] + (m - end[0]) * tu, wt = end[1] + (w - end[1]) * tu;
          for (let u = Math.max(0, Math.floor(line - reach)); u <= Math.min(UL - 1, Math.ceil(line + reach)); u++) { const j = ix(u, v); if (RVA[j] > 1) { if (!RVO[j]) RVO[j] = RVA[j]; RVA[j] = 1; } }
          const s0 = Math.round(ct - wt / 2), e0 = s0 + Math.max(1, Math.round(wt));
          // (joined to the row before: a step wider than the river overlaps it by a pixel)
          const s1 = Math.min(s0, pe - 1), e1 = Math.max(e0, ps + 1);
          for (let u = Math.max(0, s1); u < Math.min(UL, e1); u++) { const j = ix(u, v); if (RVA[j] && Lnd[j] && !S[j]) { if (!RVO[j]) RVO[j] = RVA[j]; RVA[j] = kind + 1; } }
          ps = s0; pe = e0;
        }
      }
    }
    // round 7: the shallow steps as wide in tiles at every stage as at the far one (a coarser stage
    // standing in for a tile no longer shows a wider light rim along the coast)
    const KDp = o && o.K ? o.K / 4 : K, SWK = K / KDp, SW0 = Math.max(1, Math.round(P.shallowW[0] * SWK)), SW1 = Math.max(SW0 + 1, Math.round(P.shallowW[1] * SWK));
    const bankC = rgb('#8e9071'), reedC = [rgb('#305234'), rgb('#448549')], stoneC = rgb('#898d95');
    for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) {
      const i = (y + M) * bw + x + M, fx = (ax0 + x + 0.5) / K, fy = (ay0 + y + 0.5) / K;
      const nx0 = fx + src.ox, ny0 = fy + src.oy, hx = ax0 + x + ox, hy = ay0 + y + oy;
      if (!Lnd[i]) {
        // ---- water: steps of depth by the distance to the coast, foam where land touches
        const dl = DW[i];
        let col;
        // a quay where a port's ground meets the water
        if (dl <= 1 && (GR[i - 1] === 3 || GR[i + 1] === 3 || GR[i - bw] === 3 || GR[i + bw] === 3)) col = quayC[hash(hx, hy, 84) < 0.5 ? 0 : 1];
        // (review 6: the foam line ran on across a river's mouth) the river's water goes on through the
        // foam and the first shallow pixels (its line reaches one tile into the sea, block planes above)
        else if (feat && dl <= 2 && (rvOf(i) === 2 || (dl <= 1 && (rvOf(i - 1) === 2 || rvOf(i + 1) === 2 || rvOf(i - bw) === 2 || rvOf(i + bw) === 2)))) col = river;
        else if (dl <= P.foamW && K > 2.9) col = foam;   // (round 13, block 4: far, an art pixel a field or more, no foam: its gaps made a dotted light line that showed every step of the coast; review 2: the same at 1.5 art pixels per field, so foam only from the middle stage on, and without gaps)
        else if (dl <= SW0) col = shallowC[0];
        else if (dl <= SW1) col = shallowC[1];
        else {
          // round 7: the steps of depth in tiles of the map, the same at every stage (as at the far
          // stage); in art pixels of the stage, a coarser stage standing in for a tile showed a lighter
          // square in the sea until the tile came
          const d = (src.depthS(fx, fy) - 0.5) * KDp;
          let k = 0;
          while (k < P.deep.length && d >= P.deep[k]) k++;
          col = sea[Math.max(2, k)];
          if (detail === 2 && hash(hx >> 2, hy, 86) < P.glint && (hx & 3) !== 0) col = glintC;   // small glints, 3 pixels long
        }
        if (cls) cls[y * aw + x] = col === foam ? 11 : col === river ? 3 : 10;
        if (DEC[i]) { out[y * aw + x] = DEC[i]; if (mask) mask[y * aw + x] = 0; continue; }
        if (DSH[i]) { out[y * aw + x] = 0xff000000 | (Math.round(col[2] * (1 - P.shade)) << 16) | (Math.round(col[1] * (1 - P.shade)) << 8) | Math.round(col[0] * (1 - P.shade)); if (mask) mask[y * aw + x] = 0; continue; }
        out[y * aw + x] = 0xff000000 | (col[2] << 16) | (col[1] << 8) | col[0];
        if (mask) mask[y * aw + x] = 0;
        continue;
      }
      const h = E[i], sh = SH[i], cv = CV[i], snow = S[i];
      let cl = snow ? 7 : 2;   // round 8 (cls): 2 land, 3 river, 4 bank (41 reeds, 42 a stone), 5 forest, 6 brook, 7 snow, 12 dark coast, 13 sand, 20 hedge, 21 field track, 22 field, 90 a building's ground, 100 + the plan's material
      // ---- ground with its faint pattern (close up only)
      put(ground[cv]);
      // a meadow in patches of lighter and darker grass (plan «Songs of Conquest»)
      if (detail > 0 && (cv === 1 || cv === 2 || cv === 5)) {
        // round 14 (doku/recherche-runde14.md: a finer second octave cut at a level gave long ragged
        // «worms»): light only from one slow octave, large and round; dark as small round tufts, one in
        // about every other cell of a grid (a jittered grid, near Poisson disc), its middle kept 3.3 from
        // the cell's edge so a pixel looks at its own cell only. Position only: runs in the tiles' worker
        if (noise(hx / sc / 16, hy / sc / 16, 70) > P.meadow[0]) put(meadowC[0]);
        else {
          const C = 14 * sc, gx = Math.floor(hx / C), gy = Math.floor(hy / C);
          if (hash(gx, gy, 73) < 0.45) {
            const mg = 3.3 * sc, mx = gx * C + mg + hash(gx, gy, 74) * (C - 2 * mg), my = gy * C + mg + hash(gx, gy, 75) * (C - 2 * mg);
            const r = (1.6 + 1.6 * hash(gx, gy, 76)) * sc, dx = (hx + 0.5 - mx) / r, dy = (hy + 0.5 - my) / (r * 0.8);
            if (dx * dx + dy * dy <= 1) put(meadowC[1]);
          }
        }
      }
      if (detail === 2) {
        if (cv === 1 || cv === 3) { if (hash(hx, hy, 60) < P.tuft) put(tuftC[hash(hx, hy, 61) < 0.5 ? 0 : 1]); }
        // cover 2 (farmland): fields only in the valleys and round the towns (below), else a meadow (round 2)
        else if (cv === 4) {
          if (noise(nx0 * 0.5, ny0 * 0.5, 63) > -0.1) {
            const ph = (hy + noise(hx / 9, hy / 40, 69) * 2.5 + noise(nx0 * 0.7, ny0 * 0.7, 64) * 5) / P.dunePeriod, f = ph - Math.floor(ph);
            if (f < 1 / P.dunePeriod) put(duneC[0]); else if (f < 2 / P.dunePeriod) put(duneC[1]);
          }
        } else if (cv === 5) { if (hash(hx >> 1, hy >> 1, 65) < P.moss) put(mossC[hash(hx >> 1, hy >> 1, 66) < 0.5 ? 0 : 1]); }
      }
      // colour by height
      for (let k = 0; k < 3; k++) {
        const hp = P.hyp[k];
        let t = (h - hp.from) / hp.over;
        if (t <= 0) continue;
        t = (t > 1 ? 1 : t) * hp.k;
        c[0] += (hyp[k][0] - c[0]) * t; c[1] += (hyp[k][1] - c[1]) * t; c[2] += (hyp[k][2] - c[2]) * t;
      }
      mul(sh);
      if (detail === 2 && h > P.hyp[1].from + P.hyp[1].over * 0.5 && hash(hx, hy, 3) < P.stones) mul(hash(hx, hy, 4) < 0.5 ? 0.8 : 1.12);
      if (detail === 2 && cv === 7 && hash(hx, hy, 67) < P.swampHole) put(swamp);
      // ---- snow, light by the relief; ice gets fine cracks
      if (snow) {
        put(sh > 1.05 ? sn[2] : sh < 0.85 ? sn[0] : sn[1]);
        if (cv === 6 && detail === 2 && Math.abs(noise(nx0 * 0.8, ny0 * 0.8, 68)) < 0.025) put(crack);
      }
      // ---- terraces: contour lines, light where the ground falls toward the upper left, dark toward the lower right
      for (let pass = P.minorLines ? (detail === 0 ? 1 : 0) : 1; pass < 2; pass++) {   // only fine lines (1.12.2026): the light shows the relief
        const cl = pass ? P.major : P.minor;
        if (h <= cl.from) continue;
        const b = Math.floor(h / cl.step);
        if (b <= 0) continue;
        const dr = band(i + bw, cl.step, b) < b || band(i + 1, cl.step, b) < b;
        const ul = !dr && (band(i - bw, cl.step, b) < b || band(i - 1, cl.step, b) < b);
        if (dr) {
          if (snow && detail === 0) { /* far: no lines on the snow, they would only flicker */ } else if (snow) put(snl[pass]); else mul(cl.dark);
        } else if (ul) {
          if (!snow) { c[0] = c[0] * cl.light + 6; c[1] = c[1] * cl.light + 6; c[2] = c[2] * cl.light + 6; }
        } else if (pass && !snow) {
          // the strong line casts one art pixel of shadow to the lower right
          const j = i - bw - 1, bj = band(j, cl.step, 0);
          if (bj > 0 && E[j] > cl.from && (band(j + bw, cl.step, bj) < bj || band(j + 1, cl.step, bj) < bj)) mul(cl.drop);
        }
      }
      // ---- forest: far a calm area, else the crowns; gaps dark, where it thins out the ground shows
      const fr = sh < P.forestLo ? P.forestLo : sh > P.forestHi ? P.forestHi : sh;
      if (detail === 0) {
        if (F[i]) { put(hash(hx >> 1, hy >> 1, 45) < 0.12 ? forestFar : forest); mul(fr); cl = 5; }
      } else if (CAN[i] >= 0) { put(woods[CK[i]][CAN[i]]); mul(fr * P.crownTone[CT[i]]); cl = 5; }
      else if (F[i]) { if (TH[i] >= 1) { put(woods[KD[i]][0]); mul(fr); cl = 5; } }
      else if (!snow && CAN[i - 2 * bw - 2] >= 0) mul(P.edgeShade);      // crowns cast a shadow onto the open land
      // ---- rivers over everything on the land, with a shadow to the lower right
      let rv = feat ? rvOf(i) : 0;
      // round 6: at the coast the river widens by up to two art pixels, so its mouth reaches the sea
      // (round 7: over the last 4 art pixels of land, a funnel; no green patch beside its end)
      if (feat && !rv && DW[i] <= Math.max(2, Math.round(4 * sc)) && (rvOf(i - 1) === 2 || rvOf(i + 1) === 2 || rvOf(i - bw) === 2 || rvOf(i + bw) === 2 || rvOf(i - 2) === 2 || rvOf(i + 2) === 2 || rvOf(i - 2 * bw) === 2 || rvOf(i + 2 * bw) === 2)) rv = 2;
      if (o.rv) o.rv[y * aw + x] = Lnd[i] ? rv + 1 : 0;   // (round 8: the river as drawn, for the land without plans, PW.testRender)
      let bk = false, lawn = false;   // round 6: bk a pixel of the bank (no field over it); lawn a town lawn in the land's own grass, tinted like the land
      if (rv === 2) { put(river); cl = 3; }
      else if (rv === 1) { put(brook); cl = 6; }
      // (round 7: two art pixels wide close up, one at the middle stage, the diagonal neighbours too: a band
      // along the water, no stair line of single pixels)
      else if (RVA && !GR[i] && CAN[i] < 0 && !F[i] && !snow && (rvOf(i - 1) === 2 || rvOf(i + 1) === 2 || rvOf(i - bw) === 2 || rvOf(i + bw) === 2 || rvOf(i - bw - 1) === 2 || rvOf(i - bw + 1) === 2 || rvOf(i + bw - 1) === 2 || rvOf(i + bw + 1) === 2 ||
        (detail === 2 && (rvOf(i - 2) === 2 || rvOf(i + 2) === 2 || rvOf(i - 2 * bw) === 2 || rvOf(i + 2 * bw) === 2)))) {
        // round 6: the bank close up: a line of earth along the water, reeds in clumps, a stone here and there
        const hr = hash(hx >> 2, hy >> 2, 301);
        bk = true;
        put(hr < 0.2 ? reedC[hr < 0.08 ? 1 : 0] : hash(hx >> 1, hy >> 1, 303) < 0.04 ? stoneC : bankC);   // reeds in clumps of a few pixels, one tone each
        cl = hr < 0.2 ? 41 : hash(hx >> 1, hy >> 1, 303) < 0.04 ? 42 : 4;
        mul(sh < 0.9 ? 0.9 : sh > 1.1 ? 1.1 : sh);
      }
      // (round 7: no darker pixel below a river's stair any more, it left dark single pixels along the bank)
      if (SHD[i]) mul(1 - P.shade);
      // ---- beach: low land at the water, not frozen, not under trees or a building
      const dw = DW[i];
      if (dw <= Math.max(1, Math.round(P.beachW * sc)) && h < P.beachMax && !snow && cv !== 6 && CAN[i] < 0 && !F[i] && !GR[i] && !rv) {
        put(sandC[dw <= 1 ? 0 : hash(hx, hy, 87) < 0.2 ? 2 : 1]); cl = 13;
      } else if (dw <= 1 && !GR[i] && !rv) { mul(P.shore); cl = 12; }   // (review 6.3: not over a river's mouth, the dark line closed it)       // a steep or wooded coast: one art pixel darker
      // ---- the ground of a building, flat and lit as the land around
      // round 3: a river runs on through a town as a canal between stone banks; the town's streets
      // drawn over it are its bridges
      // round 4: a street of the plan over the canal is a bridge: its deck, a railing where it meets the
      // water, a shadow on the water below it
      const STR = function (j) { const m = GM[j]; return m === 1 || m === 17 || m === 2; };
      if (GR[i] && rv === 2 && STR(i)) {
        const edge = !STR(i - 1) || !STR(i + 1) || !STR(i - bw) || !STR(i + bw);
        if (edge) put((hx + hy) % 3 === 0 ? rimC : railC); else put(GM[i] === 2 ? MAT[8][2] : asph[0]);
      }
      else if (GR[i] && rv === 2) { if (STR(i - bw) && GR[i - bw]) mul(1 - P.shade); }   // the canal stays; in the bridge's shadow below it
      else if (GR[i] && feat && (rvOf(i - 1) === 2 || rvOf(i + 1) === 2 || rvOf(i - bw) === 2 || rvOf(i + bw) === 2)) put(quayC[0]);
      else if (GM[i]) {
        // round 4: the material of the plan (G.PM_MAT), calm: one tone and a pattern of joints or lines, flat
        const gm = GM[i];
        cl = 100 + gm;
        if (gm === 1) put(asph[0]);                                   // asphalt (round 7: no dark patches, «grey spots on the road»)
        else if (gm === 17) put(((hx + hy) >> 1) & 1 ? asph[0] : lineC);                                             // a dashed lane line
        else if (gm === 2) put((hx & 3) === 0 && (hy & 1) ? MAT[8][1] : MAT[8][2]);                                // pavement: slabs, a joint every 4
        else if (gm === 3) { const cy2 = Math.floor(hy / 3), cx2 = Math.floor((hx + (cy2 & 1) * 2) / 4), hs = hash(cx2, cy2, 88), lx = hx + (cy2 & 1) * 2 - cx2 * 4, ly = hy - cy2 * 3; put(MAT[8][ly === 0 && lx < 2 && hs < 0.3 ? 0 : 1]); }   // a square: staggered stones
        else if (gm === 4) { lawn = true; if (hash(hx >> 1, hy >> 1, 121) < 0.06) mul(0.92); }                                   // lawn (round 6: the land's own grass, so the town has no green rectangle under it; a few darker tufts)
        else if (gm === 13) { lawn = true; if (Math.floor(hy / 3) & 1) mul(0.93); }                                             // a garden, mown in stripes in the land's own green
        else if (gm === 11) put(hedgeC[(hx + hy) % 3 === 0 ? 0 : 1]);                                                // a hedge
        else if (gm === 12) put(MAT[8][1]);                                                                          // a drive
        else if (gm === 5) put(hx % 3 === 0 && (hy % 10 < 4 || hy % 10 > 6) ? lineC : asph[0]);                      // a car park: bays
        else if (gm === 6) put(hx % 8 === 0 || hy % 8 === 0 ? MAT[4][0] : MAT[4][1]);                              // concrete slabs (final review: joints as lines, no checker)
        else if (gm === 7) put(MAT[2][hash(hx, hy, 91) < 0.03 ? 0 : hash(hx, hy, 92) < 0.012 ? 2 : 1]);            // gravel
        else if (gm === 8) put(MAT[1][noise(hx * 0.12, hy * 0.12, 89) > 0.35 ? 2 : 1]);                            // trodden earth
        else if (gm === 9) put((hx % 12 === 0 || hy % 9 === 0) ? lineC : (hx >> 2) & 1 ? MAT[9][1] : MAT[9][2]);     // a pitch: stripes, lines
        else if (gm === 10) { const ly = hy % 7; put(ly === 3 && ((hx >> 2) & 1) ? lineC : asph[1]); }              // runway: dark, a dashed middle line
        else if (gm === 15) put(MAT[4][0]);                                                                          // apron
        else if (gm === 14) put(MAT[1][0]);                                                                          // track
        else if (gm === 18) put(((hy + 1) % 3 === 0) ? lineC : platC);                                              // a platform: light, a white edge line (round 8, Phase 3, review: «the platforms of B/C the colour of the ballast's rim»: a light blue grey)
        else if (gm === 19) put(tkC[0]);                                                                             // round 6: a station's track: ballast
        else if (gm === 20) put(tkC[1]);                                                                             // a rail
        else if (gm === 21) put((hx & 1) ? tkC[0] : tkC[2]);                                                         // a sleeper every other pixel
        else if (gm === 22) put(tkC[3]);                                                                             // the gravel rim
        else if (gm === 24) put((hx & 1) ? tkC[4] : tkC[0]);                                                     // stairs down to the underpass (review 7.2: steps seen, a dark and a grey stripe)
        else if (gm === 23) put(tkC[4]);                                                                             // round 7: the portal of a big station's way in
        else put(MAT[4][1]);
        if (gm !== 4 && gm !== 13 && gm !== 1 && gm !== 17 && gm !== 5) mul(sh < 0.95 ? 0.95 : sh > 1.05 ? 1.05 : sh);   // green of a town takes the land's light like the land (round 8, phase 4: the carriageway not, one colour as the roads outside)
        if (GE[i] === 1) put(fenceP);   // (review 6.3: posts every third pixel read as a dotted edge) the fence one dark line
      }
      else if (GR[i]) {
        const kd = GR[i], gs = GS[i];
        cl = 90;
        const m = kd === 1 ? (gs >= 2 ? MAT[8] : modern ? MAT[9] : MAT[1]) : kd === 3 ? MAT[8] : kd === 2 ? MAT[2] : MAT[4];   // round 3: a modern village stands on lawn
        let tone = 1;
        // round 2: calm, no chessboard, no noise on every pixel
        if (m === MAT[8]) {                 // paving: one tone, a few stones as a lighter or darker pair of pixels in staggered courses
          const cy2 = Math.floor(hy / 3), cx2 = Math.floor((hx + (cy2 & 1) * 2) / 4), hs = hash(cx2, cy2, 88), lx = hx + (cy2 & 1) * 2 - cx2 * 4, ly = hy - cy2 * 3;
          tone = ly === 0 && lx < 2 && hs < 0.22 ? (hs < 0.08 ? 0 : 2) : 1;
        } else if (m === MAT[1]) tone = noise(hx * 0.12, hy * 0.12, 89) > 0.35 ? 2 : hash(hx >> 1, hy >> 1, 90) < 0.03 ? 0 : 1;   // trodden earth: lighter patches
        else if (m === MAT[2]) tone = hash(hx, hy, 91) < 0.05 ? 0 : hash(hx, hy, 92) < 0.04 ? 2 : 1;               // gravel: a few pebbles
        else tone = (hx + 2 * hy) % 7 === 0 || (hx - 2 * hy) % 7 === 0 ? 0 : 1;                                 // concrete slabs
        if (m !== MAT[9]) { put(m[tone]); mul(sh < 0.9 ? 0.9 : sh > 1.1 ? 1.1 : sh); } else lawn = true;   // round 6: a village's lawn is the land's own grass (no light rectangle)
        if (GE[i] === 1 && kd >= 4) put((hx + hy) % 3 === 0 ? fenceP : rimC);   // round 3: a fence round military ground (posts and wire)
      }
      // round 13, point 7 (doku/recherche-runde13.md: a dark outline makes a shape stand out from a ground
      // of a similar tone): one dark line round the whole town, where its ground meets the land, the wood
      // or the water; near and middle (far a town is a few pixels)
      if (GR[i] === 1 && modernT && sc >= 0.5 && rv !== 2 && (GR[i - 1] !== 1 || GR[i + 1] !== 1 || GR[i - bw] !== 1 || GR[i + bw] !== 1)) { put(townL); cl = 91; }
      // fields and fences around a town, the small things, their shadows
      // fields (round 2): round the towns, and on farmland in the valleys of the rivers; calm lots
      // in four colours, hedges between them with a tree here and there, furrows only close up
      if ((FLD[i] || (cv === 2 && detail > 0)) && !GR[i] && !GM[i] && !NOF[i] && !GZ[i] && !F[i] && CAN[i] < 0 && !snow && !rv && !bk && DW[i] > 2) {
        let f = fieldAt(hx, hy, sc, detail);
        // round 5: on farmland the parcel decides as a whole (by the cover at its middle), so the edge of
        // the fields follows the parcels' bent edges, not the squares of the map's cover
        if (!FLD[i] && f !== 6 && mapCover) { const mx = Math.floor(FA[0] / K0f) - src.ox, my = Math.floor(FA[1] / K0f) - src.oy; if (mx >= 0 && my >= 0 && mx < src.W && my < src.H && ((PKM[my * src.W + mx] >> 1) & 7) !== 2) f = 6; }
        // (review 5.2: bands of fields along every river) on farmland fields lie in patches of a slow noise, wherever the rivers are
        // (round 7: larger patches, about 24 tiles, and fewer: no even blanket over the whole view)
        if (!FLD[i] && f !== 6 && noise(FA[0] / (K0f * 24), FA[1] / (K0f * 24), 150) + 0.35 * noise(FA[0] / (K0f * 9), FA[1] / (K0f * 9), 151) < 0.08) f = 6;
        // round 7: never a field right at a river (two art pixels of meadow along its banks)
        if (f !== 6 && f !== 0 && (rvOf(i - 2) || rvOf(i + 2) || rvOf(i - 2 * bw) || rvOf(i + 2 * bw) || rvOf(i - 1) || rvOf(i + 1) || rvOf(i - bw) || rvOf(i + bw))) f = 6;
        if (f === 0 || f === 5 || f === 8) cl = 20; else if (f === 7) cl = 21; else if (f !== 6) cl = 22;
        if (f === 0) put(hedgeC[1]);                          // round 5: a hedge in one tone, continuous
        else if (f === 5) put(hedgeC[2]);
        else if (f === 8) put(hedgeC[0]);                     // the lit side of a field tree's crown
        else if (f === 7) put(MAT[1][1]);                     // a field track
        else if (f !== 6) { put(lotC[(f & 15) - 1]); if (f & 16) mul(0.92); }   // (round 7: a parcel in one tone, opaque: the relief no longer shows through it in blobs)
      }
      if (GZ[i] === 2 && !GR[i] && !GM[i] && !rv) mul(1.1);   // round 11, new block 3: worn grass round a town's or a yard's ground
      if (DEC[i]) { const v = DEC[i]; c[0] = v & 255; c[1] = (v >>> 8) & 255; c[2] = (v >>> 16) & 255; }
      else if (DSH[i]) mul(1 - P.shade);
      let r = c[0] > 255 ? 255 : c[0] | 0, gg = c[1] > 255 ? 255 : c[1] | 0, bl = c[2] > 255 ? 255 : c[2] | 0;
      if (cls) cls[y * aw + x] = cl;
      if (kinds) kinds[y * aw + x] = rv === 2 ? 0 : snow ? 1 : cv === 4 ? 2 : 3;   // round «Stadt-Typen»: water, snow, desert, other land as painted
      if (LUT) { out[y * aw + x] = LUT[((r >> 3) << 10) | ((gg >> 3) << 5) | (bl >> 3)]; if (mask) { const wet = rv === 2 && !(GR[i] && GM[i]), was = RVO && RVO[i] ? RVO[i] === 3 : wet; mask[y * aw + x] = wet ? (was ? 3 : 5) : GR[i] && !lawn && !(GM[i] === PMM.ASPH || GM[i] === PMM.MARK) ? 2 : was ? 4 : 1; } continue; }   // (round 8, Phase 4, try 2: a town's carriageway tinted like the road from outside, which the page tints: one colour on a road's whole length)   // 1 land, 2 a building's ground (no tint there, only fog), 3 a river (round 5: the bridges ask); round 8: 5 a river moved here by a track's leg, 4 land where it was
      out[y * aw + x] = 0xff000000 | (bl << 16) | (gg << 8) | r;
      if (mask) mask[y * aw + x] = 1;
    }
    return out;
  }

  // A cut of a map for the test page (tools/karte_ausschnitte.js): `cut` the description, `b` its
  // bytes, inflated. Gives what the picture reads of a map, the same numbers as the whole map.
  function fromCut(cut, b) {
    const W = cut.W, H = cut.H, n = W * H, hn = cut.earth ? (W >> 1) * (H >> 1) : 0;
    const m = { W: W, H: H, ox: cut.ox, oy: cut.oy, land: new Uint8Array(n), mag: b.slice(n, 2 * n), rowT: new Int16Array(H) };
    if (cut.cover) { m.cover = new Uint8Array(n); m.feat = new Uint8Array(n); m.snow = new Uint8Array(n); }
    for (let i = 0; i < n; i++) {
      const c = b[i];
      m.land[i] = c & 7 ? 1 : 0;
      if (!m.cover) continue;
      m.cover[i] = c & 7; m.snow[i] = c >> 7;
      m.feat[i] = ((c >> 3) & 1) | (((c >> 4) & 1) << 1) | (((c >> 5) & 1) << 2) | (((c >> 6) & 1) << 3);
    }
    if (hn) { m.hgt = b.slice(2 * n, 2 * n + hn); m.hw = W >> 1; m.hh = H >> 1; }
    for (let y = 0; y < H; y++) m.rowT[y] = (b[2 * n + hn + 2 * y] | (b[2 * n + hn + 2 * y + 1] << 8)) << 16 >> 16;
    const lr = 2 * n + hn + 2 * H;
    m.longRiver = new Uint8Array((n + 7) >> 3);
    for (let i = 0; i < n; i++) if (b[lr + i]) m.longRiver[i >> 3] |= 1 << (i & 7);
    return m;
  }

  // the fog's strength where a share v (0 to 1) of the cells round about is seen: soft, none where all is
  // seen (24.12.2026; the same in FS_OVER, src/06j_pixworld.js)
  function fogVeil(v) { const t = Math.max(0, Math.min(1, (v - 0.08) / 0.84)); return 1 - t * t * (3 - 2 * t); }
  // The overlay of a landscape tile (round 2, src/06j_pixworld.js): realms, borders and fog at its
  // art pixels, worked out in a worker of its own. m: aw, ah, ax0, ay0 (art pixels), k (art pixels
  // per tile), lv; own: the owners of the tiles rx0..rx0+rw × ry0..ry0+rh; W, H the map; pal: the
  // colour of each owner (0xBBGGRR); h: the player; mask: per art pixel 1 land, 2 a building's
  // ground, 0 water; fog: grid (1 seen) of cells cs tiles, cx0, cy0, cw, ch, or null; tint, border,
  // band, bandA as in G.PIX_STYLE; wet (the water round the tile, wetB pixels wide, in strips), small (own pieces under
  // smallN fields, per field of own), coast, coastA, smallA, smallMidA (plan 2, step 1); foeBand, foeA (step 2); ownBand, ownBandMid, ownSat (16.12.2026, the own band); fogA the veil's strength (step 3). Returns the pixels (ABGR).
  const RIVA = 0.6;   // the share of a border's band over a river (also FS_OVER in 06j_pixworld.js)
  function overlay(m) {
    const aw = m.aw, ah = m.ah, k = m.k, ax0 = m.ax0, ay0 = m.ay0, own = m.own, rx0 = m.rx0, ry0 = m.ry0, rw = m.rw, rh = m.rh, W = m.W, H = m.H, pal = m.pal, h = m.h, mask = m.mask;
    const out = new Uint32Array(aw * ah), B = m.lv ? 7 : 14, bw2 = aw + 2 * B, bh2 = ah + 2 * B, O = new Int32Array(bw2 * bh2);   // (round 11: near, the band inside the line reaches 5 art pixels in)
    let at = function (x, y) {
      x = x < 0 ? 0 : x >= W ? W - 1 : x; y = y < 0 ? 0 : y >= H ? H - 1 : y;
      x -= rx0; y -= ry0; x = x < 0 ? 0 : x >= rw ? rw - 1 : x; y = y < 0 ? 0 : y >= rh ? rh - 1 : y;
      return LND && !LND[y * rw + x] ? -1 : own[y * rw + x];   // round 7: water −1, it has no say (no border along a coast)
    };
    const LND = m.lnd || null; let heavy = null;
    // plan 5, step 1.5: with cells (m.cell tiles a side, the game's switch «Stücke») the land changes hands a
    // cell at a time; the same rounding then runs over the cells, so a stair of cells becomes a calmer line. A
    // cell's realm: that of its first land tile in the window, water −1
    if (m.cell) {
      const C = m.cell, gx0 = Math.floor(rx0 / C), gy0 = Math.floor(ry0 / C), gw = Math.ceil((rx0 + rw) / C) - gx0, gh = Math.ceil((ry0 + rh) / C) - gy0, CG = new Int32Array(gw * gh).fill(-1);
      for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
        const i = y * rw + x;
        if (LND && !LND[i]) continue;
        const c = (((ry0 + y) / C | 0) - gy0) * gw + ((rx0 + x) / C | 0) - gx0;
        if (CG[c] === -1) CG[c] = own[i];
      }
      at = function (x, y) { x -= gx0; y -= gy0; x = x < 0 ? 0 : x >= gw ? gw - 1 : x; y = y < 0 ? 0 : y >= gh ? gh - 1 : y; return CG[y * gw + x]; };
      // 28.12.2026, «Rework» (Lenno: «when somebody lands by ship a big pixel comes through»): the first two or three
      // cells of a landing were outvoted, so the beach vanished for seconds and came back as a square. A cell by the
      // water with few of its realm round it (5 × 5) has more say, less with every one that joins it
      if (m.neu) {
        const HV = new Float32Array(gw * gh);
        heavy = function (x, y) {
          x -= gx0; y -= gy0; x = x < 0 ? 0 : x >= gw ? gw - 1 : x; y = y < 0 ? 0 : y >= gh ? gh - 1 : y;
          const i = y * gw + x; if (HV[i]) return HV[i];
          let c = 0, wet = false;
          for (let ny = Math.max(0, y - 2); ny <= Math.min(gh - 1, y + 2); ny++) for (let nx = Math.max(0, x - 2); nx <= Math.min(gw - 1, x + 2); nx++) { const o = CG[ny * gw + nx]; if (o === CG[i]) c++; else if (o < 0) wet = true; }
          return (HV[i] = wet && c < 9 && CG[i] > 0 ? 1 + 6 / (c + 1) : 1);
        };
      }
    }
    // 1. the realm of every art pixel. Round 6: weighed over the 4 × 4 tiles round it with a cubic
    // B-spline (a soft round kernel), the tile it lies on a little more (+0.12, so a single tile or a
    // line one tile wide stays), the heaviest wins: realms end in round curves at the art pixels, no
    // stairs of tiles, no star at the start (only the picture; the game's tiles stay)
    // 24.12.2026 (Lenno: «not so round, 1 × 1»): asked once per TILE, at its middle, and the whole tile
    // shows that realm: the same calm course, in steps of one tile, edges straight. Also far fewer
    // questions (near 81 art pixels a tile): the same rule as the shaders (FS_FIELD in 06j_pixworld.js)
    const BS = function (t, q) { const u = 1 - t; return q === 0 ? u * u * u / 6 : q === 1 ? (3 * t * t * t - 6 * t * t + 4) / 6 : q === 2 ? (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6 : t * t * t / 6; };
    const WX = new Float64Array(4), WY = new Float64Array(4), CO = new Int32Array(16), CW = new Float64Array(16), CO2 = new Int32Array(64), CW2 = new Float64Array(64);
    const BW = function (u) { u = u < 0 ? -u : u; return u < 1 ? (4 - 6 * u * u + 3 * u * u * u) / 6 : u < 2 ? (2 - u) * (2 - u) * (2 - u) / 6 : 0; };   // the cubic B-spline by distance
    const C1 = m.cell || 1, tx0 = Math.floor((ax0 - B + 0.5) / k), ty0 = Math.floor((ay0 - B + 0.5) / k), tw = Math.floor((ax0 + aw + B - 0.5) / k) - tx0 + 1, th = Math.floor((ay0 + ah + B - 0.5) / k) - ty0 + 1, TL = new Int32Array(tw * th);
    const BX = [0, 1, 0, -1, 1, 1, -1, -1], BY = [-1, 0, 1, 0, -1, 1, 1, -1];
    const dryAt = function (X, Y) { X -= rx0; Y -= ry0; return X >= 0 && Y >= 0 && X < rw && Y < rh && LND[Y * rw + X] > 0; };
    // does cell (cx, cy) touch the one left of it (d 0) or above it (d 1) by land?
    const linked = function (cx, cy, d) {
      for (let q = 0; q < C1; q++) {
        const X = cx * C1 + (d ? q : 0) - rx0, Y = cy * C1 + (d ? 0 : q) - ry0;
        if (X < (d ? 0 : 1) || Y < (d ? 1 : 0) || X >= rw || Y >= rh) continue;
        if (LND[Y * rw + X] && LND[d ? (Y - 1) * rw + X : Y * rw + X - 1]) return true;
      }
      return false;
    };
    for (let y = 0; y < th; y++) {
      const fy = (ty0 + y + 0.5) / C1 - 0.5, iy = Math.floor(fy), wy = fy - iy;
      for (let q = 0; q < 4; q++) WY[q] = BS(wy, q);
      const ny = wy < 0.5 ? iy : iy + 1;
      let pix = -1e9, pnx = 0, psame = false;   // (plan 5, 1.5: the tiles of one cell ask once)
      for (let x = 0; x < tw; x++) {
        const fx = (tx0 + x + 0.5) / C1 - 0.5, ix = Math.floor(fx), wx = fx - ix, nx = wx < 0.5 ? ix : ix + 1, near = at(nx, ny);
        let same = true;
        if (ix === pix && nx === pnx) same = psame;
        else {
          for (let dy = -1; dy <= 2 && same; dy++) for (let dx = -1; dx <= 2; dx++) if (at(ix + dx, iy + dy) !== near) { same = false; break; }
          pix = ix; pnx = nx; psame = same;
        }
        if (same) { TL[y * tw + x] = near; continue; }
        for (let q = 0; q < 4; q++) WX[q] = BS(wx, q);
        let n = 0;
        for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) {
          const o = at(ix + dx - 1, iy + dy - 1), w = WX[dx] * WY[dy] * (heavy ? heavy(ix + dx - 1, iy + dy - 1) : 1);
          if (o < 0) continue;
          let j = 0;
          while (j < n && CO[j] !== o) j++;
          if (j === n) { CO[n] = o; CW[n] = 0; n++; }
          CW[j] += w;
        }
        let best = near, bwt = -1, wn = 0;
        for (let j = 0; j < n; j++) { if (CO[j] === near) wn = CW[j]; const w = CW[j] + (CO[j] === near && !m.cell ? 0.12 : 0); if (w > bwt + 1e-9 || (Math.abs(w - bwt) <= 1e-9 && CO[j] > best)) { bwt = w; best = CO[j]; } }
        // where the near tile's realm is not clearly there (a corner, a stair), the same over 8 × 8 tiles
        // with the kernel twice as wide: corners of two or three tiles round off too (the start's realm
        // a round patch, no star); a line or a single tile (wn high) stays as it is
        if (wn < 0.75 || m.cell) {   // (23.12.2026: with cells always the wide kernel and no lead for the near cell, or the border had a bump and a kink at every cell)
          n = 0;
          for (let dy = -3; dy <= 4; dy++) {
            const wyy = BW((dy - wy) / 2);
            if (!wyy) continue;
            for (let dx = -3; dx <= 4; dx++) {
              let w = BW((dx - wx) / 2) * wyy;
              if (!w) continue;
              const o = at(ix + dx, iy + dy);
              if (o < 0) continue;
              if (heavy) w *= heavy(ix + dx, iy + dy);
              let j = 0;
              while (j < n && CO2[j] !== o) j++;
              if (j === n) { CO2[n] = o; CW2[n] = 0; n++; }
              CW2[j] += w;
            }
          }
          bwt = -1;
          for (let j = 0; j < n; j++) { const w = CW2[j] + (CO2[j] === near && !m.cell ? 0.05 : 0); if (w > bwt + 1e-9 || (Math.abs(w - bwt) <= 1e-9 && CO2[j] > best)) { bwt = w; best = CO2[j]; } }   // (round 6, measured: a small lead only, the edge rounder)
        }
        // round 6 (measured): the middle of every tile (0.7 of a tile) keeps its realm, so a single tile
        // or a line one tile wide stays seen (a smaller round patch, a narrower line) and never vanishes
        // (only a tile alone or in a line: a lone tip of a realm, one neighbour, rounds off like the rest)
        if (best !== near && near > 0 && Math.abs(fx - nx) < 0.35 && Math.abs(fy - ny) < 0.35) {
          const e = at(nx + 1, ny) === near, w = at(nx - 1, ny) === near, s2 = at(nx, ny + 1) === near, n2 = at(nx, ny - 1) === near;
          if (!(e || w || s2 || n2) || (e && w && !s2 && !n2) || (s2 && n2 && !e && !w)) best = near;
        }
        // «Rework» (28.12.2026, as links in src/06a_front.js): a tile shows the realm of its own cell or of a neighbour that
        // hangs together with it by land, not that of the other bank of a strait
        if (m.neu && m.cell && LND) {
          const X = tx0 + x, Y = ty0 + y, cx = Math.floor(X / C1), cy = Math.floor(Y / C1), o = at(cx, cy);
          if (!dryAt(X, Y)) {   // a tile of water (the drawn coast can reach into it): a realm of the land beside it
            let first = -1, has = false;
            for (let q = 0; q < 8 && !has; q++) {
              const u = X + BX[q], v = Y + BY[q];
              if (!dryAt(u, v)) continue;
              const e = at(Math.floor(u / C1), Math.floor(v / C1));
              has = e === best; if (first < 0) first = e;
            }
            if (!has && first >= 0) best = first;
          } else if (o >= 0 && best !== o && !(at(cx - 1, cy) === best && linked(cx, cy, 0)) && !(at(cx + 1, cy) === best && linked(cx + 1, cy, 0)) && !(at(cx, cy - 1) === best && linked(cx, cy, 1)) && !(at(cx, cy + 1) === best && linked(cx, cy + 1, 1))) best = o;
        }
        TL[y * tw + x] = best;
      }
    }
    const TX = new Int32Array(bw2);   // the tile column of each art pixel
    for (let x = 0; x < bw2; x++) TX[x] = Math.floor((ax0 + x - B + 0.5) / k) - tx0;
    for (let y = 0; y < bh2; y++) {
      const r = (Math.floor((ay0 + y - B + 0.5) / k) - ty0) * tw, q = y * bw2;
      for (let x = 0; x < bw2; x++) O[q + x] = TL[r + TX[x]];
    }
    // 2. tint, band, border on the land (round 11, block 2: by the stage)
    //  - far (stage 2 and up): every realm in a strong colour (fillFar) that covers the landscape
    //    nearly, its border a line in a darker shade of it, the same for all: a map of the countries
    //  - middle (stage 1): a light tint (tintMid) and a clear line; the own realm a band inside
    //  - near (stage 0, also the game zoom): no colour on the land, only the line and a narrow band
    //    inside it (the own realm stronger): the landscape and the towns in their own colours
    const lv = m.lv, far = lv >= 1, al = Math.round(m.tint * 255), alN = al, fillN = Math.round((m.fillNear || 0) * 255), fillM = Math.round((m.fillMid || 0) * 255), alM = Math.round(m.tintMid * 255), alF = Math.round(m.fillFar * 255);
    const bwA = Math.max(1, Math.round(m.border / (1 << lv))), bandA = Math.max(1, Math.round(m.band / (1 << lv))), ba = Math.round(m.bandA * 255);
    // plan 2, step 1 (15.12.2026): the water round the tile (src/06j_pixworld.js wetOf, B pixels of rim,
    // like O) and the small own pieces per field (smallOf); both only where the player owns land here
    let WET = null;
    const SM = lv < 2 ? m.small : null;
    if (lv < 2 && m.wet && m.wetB === B) {
      // the rim's strips (above, below, left, right) round the tile's own mask (0: water)
      const R = m.wet;
      WET = new Uint8Array(bw2 * bh2);
      WET.set(R.subarray(0, bw2 * B), 0); WET.set(R.subarray(bw2 * B, 2 * bw2 * B), (ah + B) * bw2);
      for (let y = 0; y < ah; y++) {
        const r = (y + B) * bw2, l0 = 2 * bw2 * B + y * B, r0 = 2 * bw2 * B + B * ah + y * B;
        for (let x = 0; x < B; x++) { WET[r + x] = R[l0 + x]; WET[r + B + aw + x] = R[r0 + x]; }
        for (let x = 0, q = y * aw; x < aw; x++) if (mask[q + x] === 0) WET[r + B + x] = 1;
      }
    }
    const fW = Math.min(lv ? B - 1 : B - 2, Math.max(1, Math.round((m.foeBand || 0) / (1 << lv)))), cW = Math.min(B, Math.max(1, Math.round((m.coast || 0) / (1 << lv)))), smN = Math.round((m.smallA || 0) * 255), smM = Math.round((m.smallMidA || 0) * 255);
    // «Rework» (28.12.2026, as dry in FS_OVER, src/06j_pixworld.js): no border against the realm of a field of water
    const seaAt = m.neu && LND ? function (j) {
      const X = tx0 + TX[j % bw2] - rx0, Y = Math.floor((ay0 + ((j / bw2) | 0) - B + 0.5) / k) - ry0;
      return X >= 0 && Y >= 0 && X < rw && Y < rh && !LND[Y * rw + X];
    } : null;
    for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) {
      const i = y * aw + x;
      // (25.12.2026, Blackout: «the rivers go over the border, that should not matter»): on a river (3, 5) the
      // border runs on as on land, its lines whole, its band at RIVA so the water shows; no colour beyond it
      const riv = mask[i] === 3 || mask[i] === 5;
      if (mask[i] !== 1 && mask[i] !== 4 && !riv) continue;
      const j = (y + B) * bw2 + x + B, o = O[j];
      if (o <= 0) continue;
      let dist = 99, other = 0;
      for (let r = 1; r <= B; r++) {
        const q1 = O[j - r], q2 = O[j + r], q3 = O[j - r * bw2], q4 = O[j + r * bw2];   // (round 7: water, −1, is no neighbour)
        if (q1 !== o && q1 >= 0 && !(seaAt && seaAt(j - r))) { dist = r; other = q1; break; } if (q2 !== o && q2 >= 0 && !(seaAt && seaAt(j + r))) { dist = r; other = q2; break; }
        if (q3 !== o && q3 >= 0 && !(seaAt && seaAt(j - r * bw2))) { dist = r; other = q3; break; } if (q4 !== o && q4 >= 0 && !(seaAt && seaAt(j + r * bw2))) { dist = r; other = q4; break; }
      }
      if (riv && dist > (o === h ? bwA + 1 + (lv ? (m.ownBandMid || 2) : (m.ownBand || 2 * bandA - 1)) : Math.max(2 + bandA, other !== h ? (lv ? 1 : 2) + fW : 0))) continue;
      // round 7: where a foreign realm meets the player's, only the player's side draws the line (before,
      // both did: a second line in the neighbour's colour beside the own, «a double border»)
      const rgb = pal[o] & 0xffffff, mine = o === h;
      // (the line far and middle: the colour at 55 %, so two neighbours of like, pale colours still part)
      const dk = (((rgb & 0xff) * 0.55) | 0) | ((((rgb >> 8) & 0xff) * 0.55) | 0) << 8 | ((((rgb >> 16) & 0xff) * 0.55) | 0) << 16;
      // (round 11, review of block 2: the players' colours are pale; far and in the middle a stronger
      // shade, further from its grey: far ×1.8, «strong», in the middle ×1.6, less, or it muddies the green)
      const r0 = rgb & 0xff, g0 = (rgb >> 8) & 0xff, b0 = (rgb >> 16) & 0xff, gy = (r0 + g0 + b0) / 3, sf = m.satF || (lv >= 2 ? 1.25 : 1.3);   // (round 13, block 4: the colours calm already (calm), only a little stronger)
      const sat = (Math.min(255, Math.max(0, gy + (b0 - gy) * sf)) | 0) << 16 | (Math.min(255, Math.max(0, gy + (g0 - gy) * sf)) | 0) << 8 | (Math.min(255, Math.max(0, gy + (r0 - gy) * sf)) | 0);
      const os = m.ownSat || sf, osat = !mine || os === sf ? sat : (Math.min(255, Math.max(0, gy + (b0 - gy) * os)) | 0) << 16 | (Math.min(255, Math.max(0, gy + (g0 - gy) * os)) | 0) << 8 | (Math.min(255, Math.max(0, gy + (r0 - gy) * os)) | 0);
      if (lv >= 2) {
        const ln = mine ? dist <= bwA : other !== h && dist <= 1;
        if (ln || !riv) out[i] = (ln ? (255 << 24 | dk) : (alF << 24 | sat)) >>> 0;
        continue;
      }
      // 13.12.2026 («man sieht viel zu wenig, wo dein Land ist»): every border a two-tone line that
      // reads on forest, snow and towns alike: the own realm a light rim outside, then the dark line,
      // then a strong band of its colour; a foreign realm a dark line with a light line inside it
      // (also between two foreign realms, before a faint single pixel). Option «Länder einfärben»
      // (m.fill): the whole realm tinted at every stage, the landscape still shows through
      // (25.12.2026, «the borders glow like neon»: matt lines: lt, the light line of a foreign border, and lo, the
      // own realm's rim, are the realm's own colour a little lighter, no longer nearly white)
      const li = function (q) { return ((r0 + (255 - r0) * q) | 0) | ((g0 + (255 - g0) * q) | 0) << 8 | ((b0 + (255 - b0) * q) | 0) << 16; }, lt = m.neu ? li(0.25) : (Math.min(255, (sat & 0xff) + ((255 - (sat & 0xff)) * 0.55)) | 0) | (Math.min(255, ((sat >> 8) & 0xff) + ((255 - ((sat >> 8) & 0xff)) * 0.55)) | 0) << 8 | (Math.min(255, ((sat >> 16) & 0xff) + ((255 - ((sat >> 16) & 0xff)) * 0.55)) | 0) << 16, lo = m.neu ? li(0.42) : 0xf4f8fa;   // (m.neu: the switch «Rework»)
      const fa = lv === 1 ? (m.fill ? Math.max(alM, fillM) : alM) : (m.fill ? fillN : alN), fc = m.fill ? sat : rgb;
      if (mine) {
        // (14.12.2026, Blackout: «every country coloured except your own»: the own realm is never
        // filled, only its border and band, as without the option)
        // (15.12.2026, plan 2, step 1: a small own piece, under S.smallN fields, lightly tinted; a big
        // one stays clear, as decided on 14.12.)
        // (24.12.2026, Lenno: «it must always be coloured, you must see which country is where»: with the fill
        // the own one too, as the others)
        let fa = lv === 1 ? (m.fill ? Math.max(alM, fillM) : alM) : (m.fill ? Math.max(alN, fillN) : alN);
        const fc = m.fill ? sat : rgb;
        if (SM) {
          const sx = Math.floor((ax0 + x + 0.5) / k) - rx0, sy = Math.floor((ay0 + y + 0.5) / k) - ry0;
          let sm = false;
          for (let dy = -1; dy <= 1 && !sm; dy++) for (let dx = -1; dx <= 1; dx++) { const u = sx + dx, v = sy + dy; if (u >= 0 && v >= 0 && u < rw && v < rh && SM[v * rw + u]) { sm = true; break; } }
          if (sm) fa = Math.max(fa, lv ? smM : smN);
        }
        // (plan 2, step 1: along the coast the own band too, a little narrower than at a land border,
        // no line: the coast's own light line stays the edge)
        let ca = 0;
        if (WET) {
          let dc = 99;
          for (let r = 1; r <= cW; r++) if (WET[j - r] || WET[j + r] || WET[j - r * bw2] || WET[j + r * bw2]) { dc = r; break; }
          if (dc <= cW) ca = Math.round(255 * (m.coastA - (m.coastA - (lv ? 0.7 : 0.5)) * (dc - 1) / Math.max(1, cW - 1)));   // (the middle stage's 3 pixels strong all through)
        }
        // (middle: two art pixels only, the dark line outside and the light one inside)
        if (dist === 1) { out[i] = (255 << 24 | (lv ? dk : lo)) >>> 0; continue; }   // near: the light rim, the own realm at a glance
        if (lv && dist === 2) { out[i] = (255 << 24 | lo) >>> 0; continue; }
        if (!lv && dist <= bwA + 1) { out[i] = (255 << 24 | dk) >>> 0; continue; }
        // (14.12.2026, Blackout: «at the border you should see your colour better»: the own band twice as
        // wide (near 7 art pixels, middle 2), strong at the line and fading inwards)
        // (16.12.2026: «at your own border you should see the colour a bit better»: the band wider (near
        // G.PIX_STYLE.ownBand art pixels, middle ownBandMid), a stronger colour (osat) that fades slower)
        const bo = lv ? (m.ownBandMid || 2) : (m.ownBand || 2 * bandA - 1), k0 = dist - bwA - 1;
        if (k0 <= bo) { out[i] = (Math.round((riv ? RIVA : 1) * Math.max(fa, ca, Math.round(255 * ((m.neu ? 0.72 : 0.95) - (m.neu ? 0.34 : 0.45) * (k0 - 1) / Math.max(1, bo - 1))))) << 24 | osat) >>> 0; continue; }
        out[i] = (ca > fa ? (ca << 24 | sat) : (fa << 24 | fc)) >>> 0; continue;
      }
      if (other !== h && dist === 1) { out[i] = (255 << 24 | dk) >>> 0; continue; }
      if (other !== h && dist === 2 && !lv) { out[i] = ((m.neu ? 190 : 225) << 24 | lt) >>> 0; continue; }
      // (15.12.2026, plan 2, step 2: «between two foreign countries close up only a thin grey line»): a
      // narrow strip in each country's colour on its side, near 3 art pixels after the light line, in the
      // middle 2 after the dark one; narrower and paler than the own band (7 and 0.9), which stays the strongest
      if (other > 0 && other !== h) {
        const s0 = lv ? 2 : 3, k1 = dist - s0;
        if (k1 >= 0 && k1 < fW) { out[i] = (Math.round((riv ? RIVA : 1) * Math.max(fa, Math.round(255 * (m.foeA - 0.2 * k1 / Math.max(1, fW - 1))))) << 24 | sat) >>> 0; continue; }
      }
      out[i] = (Math.round((riv ? RIVA : 1) * (dist <= 2 + bandA ? Math.max(ba * 0.7 | 0, fa) : fa)) << 24 | (dist <= 2 + bandA ? sat : fc)) >>> 0;
    }
    // 3. the fog: a dark veil with a soft edge (24.12.2026; before frayed by a noise)
    const fg = m.fog;
    if (fg) {
      // round 4: a calm veil over the unseen land only, paler and a little darker; the seen land in its
      // own colours, no edge lighter than the land
      // (after the first strict review: a mid grey blue, #636a79 at 34 %, pales the land more than it darkens
      // it; the realms' tint and lines under the veil at a third, so no milky patch shows in the fog)
      const CS = fg.cs, grid = fg.grid, cw = fg.cw, ch = fg.ch, fa = Math.round(255 * (m.fogA || 0.125)), FC = m.fogC || [79, 81, 94], fr = FC[0], fgc = FC[1], fb = FC[2];   // (15.12.2026, plan 2, step 3: the strength G.PIX_STYLE.fogA, «the fog is not noticed» at 12 %)   // (after review 5.2: 12 %; the fog shows by its frayed edge and a paler land, no step in brightness)   // (round 5: #4f515e at 25 %: pales the land more than it darkens it; the edge shows by the veil, no jump in brightness)
      for (let y = 0; y < ah; y++) {
        const fy = (ay0 + y + 0.5) / k / CS - 0.5 - fg.cy0, iy = Math.floor(fy), wy = fy - iy;
        let last = -1e9, same = false, one = 0;
        for (let x = 0; x < aw; x++) {
          const fx = (ax0 + x + 0.5) / k / CS - 0.5 - fg.cx0, ix = Math.floor(fx), wx = fx - ix;
          // the seen share over 4 × 4 cells with the cubic B-spline (round, no stairs of cells); where all
          // sixteen are alike that is it, without the sum
          if (ix !== last) {
            last = ix; same = true; one = grid[Math.max(0, Math.min(ch - 1, iy - 1)) * cw + Math.max(0, Math.min(cw - 1, ix - 1))];
            for (let dy = 0; dy < 4 && same; dy++) { const yy = Math.max(0, Math.min(ch - 1, iy + dy - 1)) * cw; for (let dx = 0; dx < 4; dx++) if (grid[yy + Math.max(0, Math.min(cw - 1, ix + dx - 1))] !== one) { same = false; break; } }
          }
          let v = one;
          if (!same) {
            v = 0;
            for (let dy = 0; dy < 4; dy++) {
              const yy = Math.max(0, Math.min(ch - 1, iy + dy - 1)), by = BS(wy, dy);
              for (let dx = 0; dx < 4; dx++) v += grid[yy * cw + Math.max(0, Math.min(cw - 1, ix + dx - 1))] * BS(wx, dx) * by;
            }
          }
          const s = fogVeil(v);
          if (s <= 0) continue;
          // under the veil a realm's tint at a third, no border lines (round 6: they showed the straight
          // tiles; a line pixel takes the realm's faint tint like its neighbours); over the soft edge from
          // the seen picture to this one
          const i = y * aw + x, c0 = out[i], a0 = c0 >>> 24, line = !far && a0 >= (m.fill ? 200 : 80), fc = m.fill, ca = line ? (fc ? fillN : (al >> 2) * 0.33) : far || fc ? a0 : a0 * 0.33, A1 = fa + ca * (255 - fa) / 255, f = fa / A1;
          const A = a0 + (A1 - a0) * s, p0 = a0 * (1 - s) / A, p1 = A1 * s / A, q0 = p0 + p1 * (1 - f), q1 = p1 * f;
          out[i] = ((Math.round(A) << 24) | (Math.round(fb * q1 + ((c0 >>> 16) & 255) * q0) << 16) | (Math.round(fgc * q1 + ((c0 >>> 8) & 255) * q0) << 8) | Math.round(fr * q1 + (c0 & 255) * q0)) >>> 0;
        }
      }
    }
    return out;
  }
  // Round 13, block 4 (point 12: «country colours very loud, much pink and violet»): the colour of a
  // realm on the pixel map, calmer than the player's own: as the political maps of EU and CK, mid light
  // and of moderate saturation, so the land and the towns stay the stars; pink and violet the least
  // saturated, so neighbours still part by hue (and the line at 55 % between them). In: 0xBBGGRR, out the same.
  function calm(c) {
    const r = (c & 255) / 255, g = ((c >> 8) & 255) / 255, b = ((c >> 16) & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let l = (mx + mn) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = 0;
    if (d) h = mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
    if (h < 0) h += 360;
    // (review of block 4: squeezing violet and pink onto two narrow hues made neighbours alike, Poland and
    // Lithuania ΔE 19 → 6): every hue keeps its place; pink and violet at most 0.45 saturated, the rest
    // 0.62, the lightness within 0.36 to 0.70 (all 171 colours of the Earth: no loud pink or violet,
    // nearly alike pairs (ΔE < 10) 508, without calm 457, squeezed 752)
    s = Math.min(s, h >= 265 && h < 345 ? 0.45 : 0.62); l = Math.max(0.36, Math.min(0.70, l));
    const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs((h / 60) % 2 - 1)), m = l - C / 2, k = Math.floor(h / 60);
    const rr = [C, X, 0, 0, X, C][k], gg = [X, C, C, X, 0, 0][k], bb = [0, 0, X, C, C, X][k];
    return (Math.round((bb + m) * 255) << 16) | (Math.round((gg + m) * 255) << 8) | Math.round((rr + m) * 255);
  }
  // (round 8, Phase 6: every colour the landscape may show, the palette and its steps of light, for test/pixfehler.js «stil»)
  const palSet = function () { const o = new Set(snapTable()); for (const h of (G.PIX_PAL || []).concat(G.PIX_PAL_MAP || [])) { const c = hex(h); o.add((0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0); } return Array.from(o); };
  // Round «Stadt-Typen» (doku/stil.md): what a modern town's picture needs of its place, as this file
  // paints the land there (render, o.kinds; no buildings in it, the towns are no longer in the tiles):
  //  - type: within a circle of 6 fields round its field, of the land, half or more snow or ice
  //    (as painted: from height, the row's temperature, relief and ice, not only the snow bit): 2, a
  //    snow town; half or more desert: 1, a sand town; else 0 (tundra and swamp too). A single peak
  //    covers far less than half of the 113 fields. Less than a fifth land in the circle: 0.
  //  - wet: the water (sea, lakes, rivers) round the middle of its picture (field and shift ox, oy in
  //    art pixels), R art pixels each way: { R, m } (m 1 on water) or null when there is none
  // Runs in a landscape worker (src/06j_pixworld.js, siteAsk). shares: the shares too (tests).
  const TOWN_WIDE = 0.5;   // a snow town: also half the land of the wide circle snow
  function townSite(src, x, y, K, ox, oy, shares) {
    const k = Math.max(1, K / 4), r = 6, n = Math.round((2 * r + 1) * k), ax0 = Math.round((x - r) * k), ay0 = Math.round((y - r) * k);
    const kinds = new Uint8Array(n * n);
    render(src, ax0, ay0, n, n, k, 1, null, { kinds: kinds, scale: k / K, K: K });
    const cx = (x + 0.5) * k - ax0, cy = (y + 0.5) * k - ay0, rr = (r + 0.5) * k;
    let all = 0, land = 0, sn = 0, ds = 0;
    for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
      const dx = px + 0.5 - cx, dy = py + 0.5 - cy;
      if (dx * dx + dy * dy > rr * rr) continue;
      all++;
      const q = kinds[py * n + px];
      if (!q) continue;
      land++;
      if (q === 1) sn++; else if (q === 2) ds++;
    }
    // the snow of a wide circle (18 fields, one art pixel per field): a mountain range in a green land (the
    // Alps round Zermatt: 63 % snow in the near circle) is no snow land; Greenland, Tibet, the Arctic are
    let wide = 0;
    if (sn * 2 >= land) {
      const r2 = 18, n2 = 2 * r2 + 1, k2 = new Uint8Array(n2 * n2);
      render(src, x - r2, y - r2, n2, n2, 1, 1, null, { kinds: k2, scale: 1 / K, K: K });
      let l2 = 0, s2 = 0;
      for (let py = 0; py < n2; py++) for (let px = 0; px < n2; px++) { const dx = px - r2, dy = py - r2; if (dx * dx + dy * dy > r2 * r2) continue; const q = k2[py * n2 + px]; if (!q) continue; l2++; if (q === 1) s2++; }
      wide = l2 ? s2 / l2 : 0;
    }
    const type = land < all * 0.2 ? 0 : sn * 2 >= land && wide >= TOWN_WIDE ? 2 : ds * 2 >= land ? 1 : 0;
    if (shares) return { type: type, snow: land ? sn / land : 0, desert: land ? ds / land : 0, land: all ? land / all : 0, wide: wide };
    const R = Math.ceil(cityR(5)) + 16, w = 2 * R + 1, mx = Math.round((x + 0.5) * K + ox), my = Math.round((y + 0.5) * K + oy);
    const kw = new Uint8Array(w * w), cls = new Uint8Array(w * w);
    const img = render(src, mx - R, my - R, w, w, K, 1, null, { kinds: kw, scale: 1, K: K, cls: cls });
    let any = false;
    const m = new Uint8Array(w * w);
    for (let i = 0; i < w * w; i++) if (!kw[i]) { m[i] = cls[i] === 3 ? 2 : 1; any = true; }   // (2: a river)
    // («Rework», src/06o_orte.js) how the land lies there (heights every 4 art pixels) and the colour it has
    const hn = Math.ceil(R / 4), hw = 2 * hn + 1, h = new Float32Array(hw * hw); let c0 = 0, c1 = 0, c2 = 0, cn = 0;
    // the forest there, before anything is built (class 5), and its colour: the places plant it on up to their fences
    const wd = new Uint8Array(w * w); let f0 = 0, f1 = 0, f2 = 0, fn = 0;
    for (let i = 0; i < w * w; i++) if (cls[i] === 5) { const c = img[i]; wd[i] = 1; f0 += c & 255; f1 += c >> 8 & 255; f2 += c >> 16 & 255; fn++; }
    const wood = fn > 40 ? { R: R, m: wd, col: (Math.round(f0 / fn) << 16) | (Math.round(f1 / fn) << 8) | Math.round(f2 / fn) } : null, bare = fn < w * w * 0.8;
    for (let j = 0; j < hw; j++) for (let i = 0; i < hw; i++) h[j * hw + i] = Math.max(0, src.elev((mx + (i - hn) * 4) / K, (my + (j - hn) * 4) / K));
    for (let j = 0; j < w; j += 3) for (let i = 0; i < w; i += 3) { if (!kw[j * w + i] || (bare && wd[j * w + i])) continue; const c = img[j * w + i]; c0 += c & 255; c1 += c >> 8 & 255; c2 += c >> 16 & 255; cn++; }
    return { type: type, wet: any ? { R: R, m: m } : null, wood: wood, H: { n: hn, d: 4, h: h }, col: cn ? (Math.round(c0 / cn) << 16) | (Math.round(c1 / cn) << 8) | Math.round(c2 / cn) : -1 };
  }
  G.PixMap = { forget: function () { PLANS.clear(); }, fogVeil: fogVeil, townSite: townSite, calm: calm, Source: Source, packMsg: packMsg, render: render, fromCut: fromCut, hash: hash, noise: noise, townHouses: townHouses, RIVA: RIVA, overlay: overlay, plan: plan, cityR: cityR, cityVars: CITY11V, palSet: palSet };
})(globalThis.G = globalThis.G || {});
