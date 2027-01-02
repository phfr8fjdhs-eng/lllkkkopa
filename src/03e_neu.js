(function (G) {
  'use strict';
  const Math = G.M;   // same results on every device, see 00_util.js
  const UT = G.UT;

  // ---------- «Änderungen»: every change as a little scene (doku/neuheiten.md) ----------
  // A scene is a level without a quest (show: true): a small map of its own, a script that makes
  // the change happen at once (a ship sails, a bomb falls, a front moves), a line at the bottom
  // that says what changed, and the player can join in at any time. It never ends. The list on
  // screen (src/07c_neu.js) shows the newest first. Numbers from 101, so they never meet a level.
  // Fields as in G.LEVELS (src/03d_level.js), and:
  //   date   when the change came (dd.mm.yyyy), title   what it is called in the list
  //   text   one or two sentences: what is new, said plainly (shown at the bottom while it runs)
  //   loop   [first second, every n seconds, function (Q, k)]: the part of the script that repeats
  //   pixel    a change of the version «Langes Spiel – Pixel» (doku/stil.md): listed only there
  //   markt    a change of the mode «Markt» of the version «Rohstoffe»: listed only there; the
  //            countries of the little map with their plants (G.marktFake in src/03f_markt.js)
  //   lang     the scene runs in the mode «Langes Spiel» (the player then has everything researched,
  //            unless research: true)
  // A new change gets a scene here (at the top of the list), see CLAUDE.md.
  const S = G.levelShape, circ = S.circ, rect = S.rect;
  const hot = function (t) { return '#hotbar [data-t="' + t + '"]'; };
  const ALL = [UT.CITY, UT.DEFENSE, UT.PORT, UT.SILO, UT.SAM, UT.FACTORY, UT.WARSHIP, UT.ATOM, UT.HYDRO, UT.MIRV, UT.CRUISE, UT.CLUSTER];
  const none = { text: '', check: function () { return { ok: false, prog: 0, line: '' }; } };
  // two coasts, open sea between them
  const PLAIN = { w: 240, h: 120, rough: 3, shapes: [rect(0, 0, 240, 120)] };
  const STRAIT = { w: 300, h: 200, rough: 4, shapes: [rect(0, 0, 300, 46), rect(0, 154, 300, 200)] };
  // the own cells (of the troop net) from column x0 on get weight v: the land there turns darker
  function thick(Q, x0, v) {
    const g = Q.g, me = Q.me, CS = G.POST.cell, ids = [], vals = [];
    if (!me.post) return;
    for (const c of me.post.cells.values()) if ((c.id % g.CW) * CS >= x0) { ids.push(c.id); vals.push(v); }
    g.postPaint(me, ids, vals);
  }

  // scene 195: the own cells west of column x1 stand empty, their troops go to the cells east of it;
  // the net keeps the west thin (weights 0.2 and 6)
  function emptyWest(Q, x1) {
    const g = Q.g, me = Q.me, CS = G.POST.cell, post = me.post;
    if (!post || !g.CW) return;
    const ids = [], vals = [], east = [];
    let moved = 0, n = 0;
    for (const c of post.cells.values()) {
      const w = (c.id % g.CW) * CS < x1;
      ids.push(c.id); vals.push(w ? 0.2 : 6);
      if (w) { moved += c.u; c.u = 0; } else { east.push(c); n += c.n; }
    }
    for (const c of east) c.u += moved * c.n / Math.max(1, n);
    for (let i = 0; i < ids.length; i += 500) g.postPaint(me, ids.slice(i, i + 500), vals.slice(i, i + 500));
  }

  // a realm's cells between columns x0 and x1 get weight v; a nation keeps it (its own evening out
  // waits), so a scene can show a neighbour gathering troops
  function gather(Q, p, x0, x1, v) {
    const g = Q.g, CS = G.POST.cell, ids = [], vals = [];
    if (!p.post) return;
    p.post.autoAt = 1e12;
    for (const c of p.post.cells.values()) { const x = (c.id % g.CW) * CS; if (x >= x0 && x < x1) { ids.push(c.id); vals.push(v); } else { ids.push(c.id); vals.push(1); } }
    g.postPaint(p, ids, vals);
  }

  // the pixel style (doku/stil.md): every building on the land goes through its pictures A to E,
  // one step every 5 s (levels 1, 3, 7, 15, 40)
  const PIX_KINDS = [[UT.CITY, 40, 62], [UT.FACTORY, 105, 62], [UT.DEFENSE, 170, 62], [UT.SAM, 235, 62], [4.5, 300, 62],
    [4.7, 40, 125], [3.5, 110, 125]];
  const PIX_LV = [1, 3, 7, 15, 40];
  function pixStep(Q, k) {
    const g = Q.g, me = Q.me;
    for (const [ty, x, y] of PIX_KINDS) {
      const real = ty === 4.5 || ty === 4.7 ? UT.SAM : ty === 3.5 ? UT.SILO : ty, cls = ty === 4.5 || ty === 3.5 ? 1 : ty === 4.7 ? 2 : 0;
      const old = me.units.find(function (u) { return u.type === real && (u.cls || 0) === cls && Math.abs(u.x - x) < 30 && Math.abs(u.y - y) < 30; });
      if (old) g.removeUnit(old);
      g.levelPlace(me, ty, x, y, PIX_LV[k % 5]);
    }
  }

  // the camera of scene 162 (page only, never the game): every 4 s in and out across the zoom levels
  // of the pixel version (G.PIXLOD), until the player zooms; then the camera is theirs. Near: the
  // row of buildings and the ships off the coast, as much as fits (zz 2.7 to 4.5); far: the whole map.
  function zoomTour(v, g) {
    const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, k: -1, z: 0, fly: false, off: false });
    if (a.off || !v.cam || !N || !N.flyTo) return;
    if (a.fly) { if (v.fly) return; a.fly = false; a.z = v.cam.z; }
    if (a.z && Math.abs(v.cam.z - a.z) > 1e-6) { a.off = true; return; }
    const k = Math.floor((g.ticks - 25) / 40);
    if (k < 0 || k === a.k) return;
    a.k = k; a.fly = true;
    const S = g.S || 1, zz = Math.max(2.7, Math.min(4.5, N.fitZoom(110, 50) * S));   // near, but always above modelIn
    if (k % 2) N.flyTo(0, 0, 0); else N.flyTo(222, 152, zz / S);
  }
  // Scene 175 (10.12.2026, smooth zoom): every 4 s the view glides in on the big city with the wheel's glide
  // (View.zoomGlide, 5 clicks at once) and out again, until you zoom yourself. Only the camera, never the game.
  function glideTour(v, g) {
    const a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, k: -1, z: 0, pend: false, off: false });
    if (a.off || !v.cam || !v.zoomGlide) return;
    if (v.zoomGliding()) return;
    if (a.pend) { a.pend = false; a.z = v.cam.z; }
    if (a.z && Math.abs(v.cam.z - a.z) > 1e-6) { a.off = true; return; }
    const k = Math.floor((g.ticks - 20) / 40);
    if (k < 0 || k === a.k) return;
    a.k = k; a.pend = true;
    const c = v.cam, sx = (300.5 - c.x) * c.z + v.cw / 2, sy = (200.5 - c.y) * c.z + v.ch / 2;
    v.zoomGlide(sx, sy, Math.pow(1.3, k % 2 ? -5 : 5));
  }
  // scene 242: as glideTour, but from far out to near and back (9 clicks each way, every 6 s): through all
  // stages of the pixel version's landscape, the far map included
  function glideFall(v, g) {
    const a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, k: -1, z: 0, pend: false, off: false });
    if (a.off || !v.cam || !v.zoomGlide) return;
    if (v.zoomGliding()) return;
    if (a.pend) { a.pend = false; a.z = v.cam.z; }
    if (a.z && Math.abs(v.cam.z - a.z) > 1e-6) { a.off = true; return; }
    const k = Math.floor((g.ticks - 20) / 60);
    if (k < 0 || k === a.k) return;
    a.k = k; a.pend = true;
    const c = v.cam, sx = (450.5 - c.x) * c.z + v.cw / 2, sy = (300.5 - c.y) * c.z + v.ch / 2;
    v.zoomGlide(sx, sy, Math.pow(1.3, k % 2 ? -9 : 9));
  }
  // scene 162: one of each building in a row near the coast (picture D, level 15)
  const PIX_ROW = [UT.CITY, UT.FACTORY, UT.DEFENSE, UT.SAM, 4.5, 4.7, 3.5];

  // Scene 163, the sample piece of the pixel version (plan «Songs of Conquest», doku/pixel-auftrag.md):
  // a coast with beach, meadow, fields, forest, a mountain with snow, a great river, the five
  // pictures of a town side by side, a factory, a port with ships, an air defence and a second
  // realm across a border. The map sets its own height (map.mag, 150 m per step), cover and river.
  const SAMPLE = { w: 60, h: 36 };
  function samplePaint(map) {
    const W = map.W, H = map.H, N = W * H, fbm = G.makeNoise(1163), C = G.COVER;
    const cover = map.cover = new Uint8Array(N), feat = map.feat = new Uint8Array(N);
    map.snow = new Uint8Array(N);
    // the river: from the mountain down to the bay, as a chain of points
    const RIV = [[17, 0], [18, 5], [22, 9], [27, 11], [31, 14], [33, 18], [37, 21], [39, 24]];
    const riverD = function (x, y) {
      let best = 1e9;
      for (let i = 0; i + 1 < RIV.length; i++) {
        const [x0, y0] = RIV[i], [x1, y1] = RIV[i + 1], vx = x1 - x0, vy = y1 - y0, l = vx * vx + vy * vy;
        const k = G.within(((x - x0) * vx + (y - y0) * vy) / l, 0, 1), d = Math.hypot(x - x0 - vx * k, y - y0 - vy * k);
        if (d < best) best = d;
      }
      return best;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = y * W + x;
      if (!map.land[t]) continue;
      const n = fbm(x / 9, y / 9, 3);
      // the mountain at the upper left, a hill at the upper right, low land toward the sea
      const dm = Math.hypot(x - 10, (y - 4) * 1.2), dh = Math.hypot(x - 52, y - 6);
      let e = 1 + n * 0.9 + Math.max(0, 17 - dm * 1.5 - dm * dm * 0.03) * (0.8 + 0.4 * n) + Math.max(0, 6 - dh * 1.1);
      const dr = riverD(x + 0.5, y + 0.5);
      if (dr < 4) e = e + (Math.min(e, 1 + dr * 0.6) - e) * (1 - dr / 4);   // the river runs in a soft valley
      map.mag[t] = Math.max(1, Math.min(30, Math.round(e)));
      let cv = C.GRASS;
      // forest: on the lower slopes and in two woods, never on the mountain top
      const wood = (dm > 8 && dm < 15 && n > 0.52) || (x > 20 && x < 31 && y > 1 && y < 9 && n > 0.46) || (x > 46 && y > 11 && y < 23 && n > 0.5) || (x < 7 && y > 12 && y < 17 && n > 0.4);
      if (wood && e < 20) cv = C.FOREST;
      // fields around the towns
      if (!wood && fbm(x / 5 + 40, y / 5, 2) > 0.58 && y > 14 && y < 27) cv = C.FARM;
      cover[t] = cv;
      if (dr < 0.75) feat[t] |= G.FEAT.RIVER | G.FEAT.GREAT;
    }
  }
  // scene 167: the same land, with farmland in a wide ragged patch round the growing town (not on the forest, the river or the mountain)
  function farmPaint(map) {
    samplePaint(map);
    const W = map.W, H = map.H, fbm = G.makeNoise(1167), C = G.COVER;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = y * W + x;
      if (!map.land[t] || map.cover[t] === C.FOREST || (map.feat[t] & 3) || map.mag[t] > 8) continue;
      const d = Math.hypot(x - 22, (y - 19) * 1.2) + fbm(x / 6, y / 6, 2) * 9;
      if (d < 17 && d > 3) map.cover[t] = C.FARM;
    }
  }
  // scene 169: five towns of picture E side by side, one of each form (round 7, doku/stil.md): grass with
  // patches of fields, a wood at the top, a bay at the lower right for the town along the water
  const FORMS169 = [[9, 11, 1, 0, 0], [23, 11, 2, 0, 0], [37, 11, 3, 0, 0], [51, 11, 4, 0, 0], [65, 12, 5, 0, 1]];
  function formPaint(map) {
    const W = map.W, H = map.H, N = W * H, fbm = G.makeNoise(1169), C = G.COVER;
    const cover = map.cover = new Uint8Array(N);
    map.feat = new Uint8Array(N); map.snow = new Uint8Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = y * W + x;
      if (!map.land[t]) continue;
      const n = fbm(x / 8, y / 8, 3);
      const edge = 3 + 3 * fbm(x / 6 + 50, 7, 2);   // (round 7: the wood's edge winds, no straight row)
      map.mag[t] = Math.max(1, Math.min(3, Math.round(1.5 + n * 0.8 + Math.max(0, edge - y) * 0.2)));   // (review 7.1: low hills, no long cast shadows)
      let cv = C.GRASS;
      if (y < edge && n > 0.3) cv = C.FOREST;
      else if (y > 18 && fbm(x / 5 + 30, y / 5, 2) > 0.5) cv = C.FARM;
      cover[t] = cv;
    }
  }
  // scene 180 (round «Stadt-Typen»): the same land, desert in the west, ice in the east, so
  // the three town types stand side by side (G.pixCityType reads the land as the pixel version paints it)
  function typesPaint(map) {
    samplePaint(map);
    const W = map.W, H = map.H, fbm = G.makeNoise(1180), C = G.COVER;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = y * W + x;
      if (!map.land[t] || (map.feat[t] & 3)) continue;
      const n = fbm(x / 5, y / 5, 2) * 4;
      if (x + n < 19) map.cover[t] = C.DESERT;
      else if (x - n > 39) map.cover[t] = C.ICE;
    }
  }
  const TYPES180 = [[8, 13], [29, 15], [51, 10]];   // a sand town, a normal one at the wood, a snow town
  // scene 203: what a foe took of the own box goes back to the player (the scene starts over)
  function giveBack(Q, x0) {
    const g = Q.g, me = Q.me, own = g.owner, W = g.W;
    for (let t = 0; t < g.N; t++) if (own[t] && own[t] !== me.id && t % W >= x0 && g.map.land[t]) g.conquer(me, t);
  }
  // scene 244: what the own thrusts took goes back to the foe (the scene starts over)
  function giveBack2(Q, x0) {
    const g = Q.g, me = Q.me, own = g.owner, W = g.W;
    for (let t = 0; t < g.N; t++) if (own[t] === me.id && t % W >= x0 && g.map.land[t]) g.conquer(Q.foe[0], t);
  }
  // scene 264: one building of every kind, hit one after the other
  const HITS = [[UT.CITY, 60, 24, 30], [3.5, 92, 22, 14], [UT.FACTORY, 122, 24, 10], [UT.SILO, 150, 22, 10], [UT.SAM, 176, 24, 8], [UT.PORT, 200, 43, 12], [4.5, 226, 24, 8], [4.7, 250, 24, 6], [UT.DEFENSE, 36, 26, 6], [UT.CITY, 276, 22, 1]];
  // scenes 266 and 267: the strait with sand in the west, grass, a wood, bare hills and snow in the east
  function beltPaint(map) {
    const W = map.W, H = map.H, N = W * H, fbm = G.makeNoise(1266), C = G.COVER;
    const cover = map.cover = new Uint8Array(N); map.feat = new Uint8Array(N); map.snow = new Uint8Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = y * W + x; if (!map.land[t]) continue;
      const n = fbm(x / 9, y / 9, 3), q = x + (n - 0.5) * 26;
      map.mag[t] = q > 178 && q < 226 ? Math.round(11 + n * 9) : Math.max(1, Math.round(1 + n * 3));
      cover[t] = q < 62 ? C.DESERT : q < 118 ? (n > 0.6 ? C.FARM : C.GRASS) : q < 178 ? C.FOREST : q < 226 ? C.GRASS : C.ICE;
    }
  }
  const BELTS = Object.assign({}, STRAIT, { paint: beltPaint });
  // scene 339: a strait two to three tiles wide that runs across the grid of the pieces
  const NARROW = [];
  for (let x = 0; x < 300; x += 10) { const b = 73 + [0, 1, 0, -1, -1, 0, 1, 1][(x / 10) % 8]; NARROW.push(Object.assign(rect(x - 1, -1, x + 10, b), { sharp: true }), Object.assign(rect(x - 1, b + 2 + (x / 10) % 2, x + 10, 160), { sharp: true })); }
  // scene 371: dry land with a river that winds through the middle
  function wadiPaint(map) {
    const W = map.W, H = map.H, N = W * H, fbm = G.makeNoise(1371), C = G.COVER; map.cover = new Uint8Array(N); map.feat = new Uint8Array(N); map.snow = new Uint8Array(N);
    const at = (x) => Math.round(H / 2 + 11 * Math.sin(x / 24));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = y * W + x; if (!map.land[t]) continue; map.mag[t] = Math.max(1, Math.round(1 + fbm(x / 9, y / 9, 3) * 2)); map.cover[t] = C.DESERT; const a = at(x), b = at(x + 1); if (y >= Math.min(a, b) && y <= Math.max(a, b)) map.feat[t] |= G.FEAT.RIVER; }
  }
  const ISLE = function (x, y, r) { return [circ(x, y, r), circ(x + r * 0.7, y - r * 0.4, r * 0.7), circ(x - r * 0.6, y + r * 0.6, r * 0.6)]; };   // a small island (scene 356)
  // a merchant of p with freight for q, straight across the strait (down: 0, up: 1; plan 12)
  const merchant = function (Q, p, q, x, up, at) {
    const g = Q.g, a = p.units.find(function (u) { return u.type === UT.PORT; }), b = q.units.find(function (u) { return u.type === UT.PORT; }); if (!a || !b) return; const l = [];
    for (let y = 48; y <= 152; y++) l.push((up ? 200 - y : y) * g.W + x); l.push(b.water);
    const s = g.newUnit(UT.TRADE, p, l[0]); s.path = Int32Array.from(l); s.pi = 0; s.home = a.tile; s.dstPort = b; s.gold = 400000; s.kind = 0; s.hits = 1; s.captured = false; g.addUnit(s);
    if (at) { s.pi = at; s.tile = l[at]; s.x = s.tile % g.W; s.y = (s.tile / g.W) | 0; }   // (already on its way)
  };
  // peace and a clean slate between all realms of a scene (plan 12)
  const calm = function (Q) { const l = [Q.me].concat(Q.foe); for (const p of l) { p.war = {}; if (p.embargo) p.embargo.clear(); if (p.rel) p.rel.clear(); if (p !== Q.me) p.type = G.PT.NATION; } };
  G.NEUES = [
    {
      n: 407, date: '2.1.2027', title: 'Rework: Neue Preise, kleinere Zahlen', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false, gold: true,
      text: 'Gold hat jetzt kleine Zahlen: Eine Stadt kostet ein paar Hundert statt viele Millionen. Und es wächst viel langsamer, damit jeder Kauf bis zum Schluss zählt: Forschung für die Wirtschaft bringt weniger, jede weitere Stadt, Fabrik und jeder Hafen wird schneller teurer. Dafür ist späte Forschung viel billiger. Oben rechts steht, was pro Minute dazukommt. Hier siehst du, wie viele Minuten du auf einen Zerstörer sparst.',
      map: STRAIT, sites: [[70, 22, 'eisen', 3], [110, 24, 'gold', 3]],
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 60000000, build: [[UT.CITY, 120, 22, 8], [UT.FACTORY, 90, 24, 6], [UT.PORT, 170, 43, 6], [UT.CITY, 200, 20, 6]] },
      foes: [{ name: 'Polen', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 60000000, build: [[UT.CITY, 110, 176, 8], [UT.PORT, 160, 157, 4]] }],
      allow: ALL, quest: none, cam: [130, 40, 5],
      tips: [{ text: 'Dein Gold, und was pro Minute dazukommt.', el: null }],
      events: [[1, function (Q) { calm(Q); Q.g.declareWar(Q.me, Q.foe[0]); }]],
      loop: [8, 12, function (Q) { const g = Q.g, p = Q.me, t = p.units.find(function (u) { return u.type === UT.PORT; }); if (t && p.gold > g.cost(p, UT.WARSHIP)) g.build(p, UT.WARSHIP, (t.y + 20) * g.W + t.x, 0); }]
    },
    {
      n: 406, date: '2.1.2027', title: 'Rework: Der Spion sieht die Städte, das Radar die Waffen', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: true, spion: true,
      text: 'Ein Spion verrät noch Städte, Fabriken, Häfen, Gold, Forschung und wie viele Truppen und Waffen ein Land hat. Wo Truppen, Flugabwehr, Silos und Flugplätze stehen, zeigt er nicht mehr. Das siehst du live im Kreis eines Radars, oder kurz mit einem Aufklärer oder Jet. Höchstens zwei Spione zugleich, und bei einem reichen Land kostet er mehr. Hier steckt dein Spion in Polen (oben): nur Städte und Fabrik. Ungarn (unten) liegt in deinem Radarkreis: Dort siehst du auch Flugabwehr und Silo.',
      map: PLAIN,
      me: { x: 30, y: 60, box: [0, 0, 80, 120], troops: 200000, gold: 5000000000, build: [[UT.CITY, 30, 50, 8], [4.7, 66, 98, 2]] },
      foes: [{ name: 'Polen', x: 180, y: 30, box: [81, 0, 240, 60], troops: 200000, gold: 5000000000, build: [[UT.CITY, 170, 16, 8], [UT.FACTORY, 205, 24, 5], [UT.SAM, 188, 30, 6], [UT.SILO, 222, 12, 3]] },
        { name: 'Ungarn', x: 130, y: 90, box: [81, 61, 240, 120], troops: 200000, gold: 5000000000, build: [[UT.CITY, 120, 108, 8], [UT.SAM, 112, 88, 6], [UT.SILO, 132, 96, 3]] }],
      allow: ALL, quest: none, cam: [140, 60, 5.4],
      tips: [{ text: 'Oben sieht der Spion, unten das Radar.', el: null }],
      events: [[1, function (Q) { calm(Q); for (const f of Q.foe) Q.g.declareWar(Q.me, f); }], [3, function (Q) { Q.g.exec(Q.me.id, { k: 'spy', p: Q.foe[0].id }); }]],
      loop: [20, 20, function (Q) { if (!Q.g.spying(Q.me, Q.foe[0])) Q.g.exec(Q.me.id, { k: 'spy', p: Q.foe[0].id }); }]
    },
    {
      n: 405, date: '2.1.2027', title: 'Rework: Wer weiter schiesst, schiesst zuerst', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false, abf: true,
      text: 'Jeder neuere Jet schiesst jetzt deutlich weiter: vom F-4 bis zum F-47 fast dreimal so weit. Wer weiter schiesst, schiesst zuerst, der andere kann noch nicht antworten. Erst wenn das verfehlt, kommt es zum Luftkampf. Die Karte sagt, wer zuerst schiesst und wie oft das trifft. Abfangjäger sind nur noch ein wenig schneller als ein gleicher Jet auf Mission: Ein F-4 holt einen F-47 nie mehr von hinten ein. Wer auf dem Heimweg erwischt wird, dreht um und kämpft. Hier schiessen deine F-22 zuerst auf die F-4 aus Polen.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.CITY, 100, 20, 8], [UT.PORT, 170, 43, 6], [3.5, 150, 30, 8], [4.7, 120, 34, 20]] },
      foes: [{ name: 'Polen', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[UT.CITY, 110, 178, 8], [3.5, 150, 186, 8]] }],
      allow: ALL, quest: none, cam: [150, 92, 4.2],
      tips: [{ text: 'Klick einen Jet aus Polen an, dann «Abfangen».', el: null }],
      events: [[1, function (Q) {
        calm(Q); const g = Q.g, me = Q.me, foe = Q.foe[0]; g.declareWar(foe, me); for (const p of [me, foe]) { p.st = { oel: 1e9, stahl: 1e9, elek: 1e9 }; g.techDone(p, 'Lasm1'); } for (const t of ['Ljaeger2', 'Ljaeger3', 'Ljaeger4']) g.techDone(me, t);
        for (const [p, mk] of [[me, 4], [foe, 1]]) { const f = p.units.find(G.isField); g.hangar(f)[UT.FIGHTER] = 12; f.amk = {}; f.amk[UT.FIGHTER] = mk; }
        const a = Q.ship(me, 150, 62, 0), b = Q.ship(me, 138, 74, 0); a.hp = b.hp = 1e9; }]],
      loop: [3, 1, function (Q, k) {   // every 34 s a strike; my jet goes up for it once it is under way
        const g = Q.g, me = Q.me, f = Q.foe[0].units.find(G.isField), l = me.units.filter(function (u) { return u.type === UT.WARSHIP; }); if (!f || l.length < 2) return;
        if (k % 34 === 1) { const s = l[(k / 34 | 0) % 2]; g.hangar(f)[UT.FIGHTER] = 12; for (const u of l) u.hp = 1e9; g.raid(Q.foe[0], f, s, 0); return; }
        const n = g.nukes.find(function (u) { return u.owner === Q.foe[0] && u.job === 'sea' && !u.leg && !u.dogE && !u.doomT && u.prog * u.dist > 14; });
        if (n && !g.nukes.some(function (u) { return u.duel && u.target === n; })) g.exec(me.id, { k: 'abf', q: n.owner.id, u: n.id });
      }]
    },
    {
      n: 404, date: '2.1.2027', title: 'Rework: Jets losschicken, um abzufangen', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false, abf: true,
      text: 'Siehst du einen fremden Jet oder Bomber, klick ihn an. Die Karte sagt, welcher Jäger ihn am besten erwischt, ob noch vor dem Angriff oder erst auf dem Rückweg, und wie gut die Chance ist. «Abfangen» schickt ihn los. Die Mission geht vor: Wer vorher noch schiessen kann, schiesst und dreht erst dann um. Auch auf dem Heimweg holst du ihn ein, wenn dein Jet schneller oder näher ist oder weiter schiesst. Patrouillen greifen jetzt auch Heimkehrer an. Hier kommen F-4 aus Polen, der erste wird vor dem Schuss gestellt, der zweite erst danach.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.CITY, 100, 20, 8], [UT.PORT, 170, 43, 6], [3.5, 150, 30, 8], [4.7, 120, 34, 20]] },
      foes: [{ name: 'Polen', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[UT.CITY, 110, 178, 8], [3.5, 150, 186, 8]] }],
      allow: ALL, quest: none, cam: [150, 92, 4.2],
      tips: [{ text: 'Klick einen Jet aus Polen an, dann «Abfangen».', el: null }],
      events: [[1, function (Q) {
        calm(Q); const g = Q.g, me = Q.me, foe = Q.foe[0]; g.declareWar(foe, me); for (const p of [me, foe]) { p.st = { oel: 1e9, stahl: 1e9, elek: 1e9 }; g.techDone(p, 'Lasm1'); } for (const t of ['Ljaeger2', 'Ljaeger3']) g.techDone(me, t);
        for (const [p, mk] of [[me, 3], [foe, 1]]) { const f = p.units.find(G.isField); g.hangar(f)[UT.FIGHTER] = 12; f.amk = {}; f.amk[UT.FIGHTER] = mk; }
        const a = Q.ship(me, 150, 62, 0), b = Q.ship(me, 138, 74, 0); a.hp = b.hp = 1e9; }]],
      loop: [3, 1, function (Q, k) {   // every 34 s a strike; my jet goes up for it once it is under way
        const g = Q.g, me = Q.me, f = Q.foe[0].units.find(G.isField), l = me.units.filter(function (u) { return u.type === UT.WARSHIP; }); if (!f || l.length < 2) return;
        if (k % 34 === 1) { const s = l[(k / 34 | 0) % 2]; g.hangar(f)[UT.FIGHTER] = 12; for (const u of l) u.hp = 1e9; g.raid(Q.foe[0], f, s, 0); return; }
        const n = g.nukes.find(function (u) { return u.owner === Q.foe[0] && u.job === 'sea' && !u.leg && !u.dogE && !u.doomT && u.prog * u.dist > 14; });
        if (n && !g.nukes.some(function (u) { return u.duel && u.target === n; })) g.exec(me.id, { k: 'abf', q: n.owner.id, u: n.id });
      }]
    },
    {
      n: 403, date: '2.1.2027', title: 'Rework: Das Spitzen-Chipwerk', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false, mat: true, top: true,
      text: 'Chips kauft weiterhin jeder auf dem Weltmarkt. Die allerbesten kommen nur aus einem Spitzen-Chipwerk, und davon gibt es höchstens zwei auf der Welt. Du baust dafür eine Chipfabrik auf Stufe 15 aus. Nur mit Spitzen-Chips gibt es den B-21 und die letzte Stufe der Flugabwehr. Andere fragen dich danach: Ja bringt viel Gold, macht sie aber stärker. Wer keines hat, bittet den Besitzer, erobert das Werk oder zerbombt es. Hier baust du das erste, das violette Zeichen zeigt es allen.',
      map: STRAIT, sites: [[70, 22, 'eisen', 3], [110, 24, 'gold', 3]],
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.CITY, 120, 22, 12], [UT.FACTORY, 90, 24, 15], [UT.PORT, 170, 43, 6], [UT.SAM, 145, 26, 9], [3.5, 190, 18, 6]] },
      foes: [{ name: 'Italien', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[UT.CITY, 110, 176, 12], [UT.PORT, 160, 157, 6]] }],
      allow: ALL, quest: none, cam: [84, 44, 6],
      tips: [{ text: '«Chips» oben: Wer hat ein Werk, und was kostet es?', el: '#weBar' }],
      events: [[1, function (Q) { calm(Q); const g = Q.g, p = Q.me, f = p.units.find(function (u) { return u.type === UT.FACTORY; }); p.st = { oel: 5e7, stahl: 5e7, elek: 5e7 }; for (const t of ['Lchip1', 'Lchip2', 'Ltarnb1', 'Ltarnb2', 'Ltarnb3']) g.techDone(p, t); f.prod = 'elek'; }],
        [4, function (Q) { const f = Q.me.units.find(function (u) { return u.type === UT.FACTORY; }); Q.g.exec(Q.me.id, { k: 'top', s: f.id }); Q.me.tc = 4; }],
        [9, function (Q) { Q.g.askBitt(Q.foe[0], Q.me, 'chip', null); }]]
    },
    {
      n: 402, date: '2.1.2027', title: 'Rework: Länder um etwas bitten', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false, bitt: true,
      text: 'Rechtsklick auf ein Land, «Um etwas bitten»: Hilf mir gegen Polen, greif mit mir an, oder verkauf Polen nichts mehr. Das Land sagt Ja oder Nein und warum, und schon vor der Frage steht, was es wohl sagt. Im Krieg ruft «Verbündete rufen» alle deine Verbündeten auf einmal. Auch andere bitten dich. Wer ein Bündnis bricht, dem hilft und verkauft lange niemand mehr etwas. Hier sagt Italien Ja und zieht mit gegen Polen, Ungarn sagt Nein.',
      map: PLAIN,
      me: { x: 40, y: 60, box: [0, 0, 79, 120], troops: 200000, gold: 900000000, build: [[UT.CITY, 40, 60, 8]] },
      foes: [{ name: 'Polen', x: 120, y: 30, box: [80, 0, 159, 60], troops: 200000, gold: 900000000, build: [[UT.CITY, 120, 30, 8]] },
        { name: 'Italien', x: 200, y: 30, box: [160, 0, 240, 60], troops: 200000, gold: 900000000, build: [[UT.CITY, 200, 30, 8]] },
        { name: 'Ungarn', x: 160, y: 90, box: [80, 61, 240, 120], troops: 200000, gold: 900000000, build: [[UT.CITY, 160, 90, 8]] }],
      allow: ALL, quest: none, cam: [92, 78, 4.5],
      tips: [{ text: 'Rechtsklick auf Ungarn, dann «Um etwas bitten».', el: null }],
      events: [[1, function (Q) { calm(Q); const g = Q.g; g.relate(Q.foe[1], Q.me, 100); g.declareWar(Q.me, Q.foe[0]); }],
        [4, function (Q) { Q.g.exec(Q.me.id, { k: 'bitt', p: Q.foe[1].id, g: 'hilf', z: Q.foe[0].id }); }], [7, function (Q) { Q.g.exec(Q.me.id, { k: 'bitt', p: Q.foe[2].id, g: 'hilf', z: Q.foe[0].id }); }]]
    },
    {
      n: 401, date: '2.1.2027', title: 'Rework: Meerengen und Krieg per Rechtsklick', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Auf der Erde gibt es sechs Meerengen, durch die viele Frachter müssen: Suez, Gibraltar, Panama, Hormus, Malakka und der Bosporus. Stell ein Kriegsschiff hin, und du hältst sie: Wer mit dir im Krieg ist, verliert dort jeden Frachter. Klick die Enge an, dann siehst du, wer durchfährt, und erklärst ihm gleich dort den Krieg. Das geht auch mit Rechtsklick auf ein Land oder einen Frachter. Aufmachen kann man sie nur mit eigenen Schiffen. Öl kommt jetzt aus wenigen grossen Feldern.',
      map: STRAIT, straits: [[150, 100, 'Strasse von Hormus']],
      me: { x: 50, y: 20, box: [0, 0, 110, 46], troops: 200000, gold: 900000000, build: [[UT.CITY, 60, 22, 8], [UT.PORT, 90, 43, 8]] },
      foes: [{ name: 'Polen', x: 200, y: 20, box: [111, 0, 300, 46], troops: 200000, gold: 900000000, build: [[UT.CITY, 200, 22, 8], [UT.PORT, 150, 43, 20]] },
        { name: 'Italien', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 900000000, build: [[UT.CITY, 150, 178, 8], [UT.PORT, 150, 157, 20]] }],
      allow: ALL, quest: none, cam: [122, 124, 4.6],
      events: [[1, function (Q) { calm(Q); Q.ship(Q.me, 140, 100, 0); for (let k = 0; k < 16; k++) merchant(Q, Q.foe[k % 2], Q.foe[1 - k % 2], 146 + k % 3 * 4, k % 2, 4 + k * 6); }], [20, function (Q) { Q.g.exec(Q.me.id, { k: 'krieg', p: Q.foe[0].id }); }]],
      loop: [2, 5, function (Q, k) { merchant(Q, Q.foe[k % 2], Q.foe[1 - k % 2], 146 + k % 3 * 4, k % 2); }]
    },
    {
      n: 400, date: '2.1.2027', title: 'Rework: Warum mehr oder weniger Geld kommt', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Neben dem Gold steht jetzt, was pro Minute übrig bleibt. Ändert es sich stark, stehen darunter die Gründe, der grösste zuerst: wer deine Schiffe kapert, wer nicht mehr kauft, was teurer wurde. Ein Klick darauf zeigt den Ort. Über einem gekaperten Schiff steht, wie viel Gold weg ist, und nach einem gescheiterten Angriff sagt ein Satz, woran es lag. Hier kapert Polen deine Frachter nach Italien: Nach einer Minute steht oben, wer schuld ist.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[UT.CITY, 120, 22, 4], [UT.PORT, 150, 43, 20]] },
      foes: [{ name: 'Polen', x: 70, y: 180, box: [0, 154, 100, 200], troops: 200000, gold: 900000000, build: [[UT.CITY, 60, 178, 8], [UT.PORT, 90, 157, 8]] },
        { name: 'Italien', x: 200, y: 180, box: [101, 154, 300, 200], troops: 200000, gold: 900000000, build: [[UT.CITY, 200, 178, 8], [UT.PORT, 150, 157, 20]] }],
      allow: ALL, quest: none, cam: [122, 110, 4.6],
      events: [[1, function (Q) { calm(Q); for (let k = 0; k < 24; k++) merchant(Q, Q.me, Q.foe[1], 146 + k % 3 * 4, 0, k * 4); }], [48, function (Q) { Q.g.declareWar(Q.foe[0], Q.me); Q.ship(Q.foe[0], 140, 96, 0); Q.ship(Q.foe[0], 158, 104, 0); }]],
      loop: [1, 2, function (Q, k) { merchant(Q, Q.me, Q.foe[1], 146 + k % 3 * 4, 0); }]
    },
    {
      n: 399, date: '2.1.2027', title: 'Rework: Ernster Look (Test)', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Länder und Meer sind ruhiger und dunkler, die Zeichen auf der Karte schlicht mit dünnem Rand, Menüs, Leisten, Rangliste und Forschung wie Geräte aus Stahl, mit einer Farbe für das Wichtige. Kreise, Fadenkreuze, Wege und Pfeile auf der Karte sind feine Linien mit kleinen Schildern. Die Bilder der Gebäude, Schiffe und Explosionen sind dieselben. Zum Vergleichen: Menü oben rechts, «Ernster Look (Test)» aus- und einschalten.',
      map: STRAIT, sites: [[70, 22, 'eisen', 3], [230, 178, 'oel', 3], [200, 24, 'gold', 2]],
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 900000000, build: [[UT.CITY, 120, 22, 20], [UT.FACTORY, 90, 28, 8], [UT.PORT, 170, 43, 8], [UT.SAM, 145, 26, 8], [3.5, 190, 18, 8]] },
      foes: [
        { name: 'Selvia', x: 70, y: 180, box: [0, 152, 130, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 80, 176, 8], [UT.PORT, 110, 157, 8]] },
        { name: 'Varnholm', x: 220, y: 180, box: [131, 152, 300, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 200, 178, 8], [UT.SILO, 170, 174, 6]] }],
      allow: ALL, quest: none, cam: [150, 90, 5],
      tips: [{ text: 'Menü, «Ernster Look (Test)»: alt und neu vergleichen.', el: '#bMenu' }],
      events: [[1, function (Q) { for (let i = 0; i < 3; i++) Q.ship(Q.me, 130 + i * 20, 80 + (i % 2) * 8, [0, 1, 3][i]); }]]
    },
    {
      n: 398, date: '2.1.2027', title: 'Rework: Was ein Schuss aufs Land zerstört', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Ein neueres Schiff kostet mehr, zerstört aber auch mehr. Das steht jetzt überall: Klick ein Schiff an, und du siehst, wie viele Stufen ein Schuss einem Gebäude nimmt und was er kostet. Beim Umrüsten steht, was das neue Modell mehr nimmt, beim Kauf und in der Forschung ebenso. Links schiesst ein Fletcher auf die Stadt, rechts ein Zumwalt: Er nimmt doppelt so viel.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.CITY, 60, 20, 12], [UT.PORT, 150, 43, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[UT.CITY, 110, 166, 40], [UT.CITY, 190, 166, 40]] }],
      allow: ALL, quest: none, cam: [150, 124, 4.6],
      events: [[1, function (Q) { const g = Q.g; g.techDone(Q.me, 'Lseel1'); g.declareWar(Q.me, Q.foe[0]); for (const e of [[110, 1], [190, 5]]) { const u = Q.ship(Q.me, e[0], 138, 0); u.mk = e[1]; u.hp = g.shipFull(u); } }]],
      loop: [2, 12, function (Q) {
        const g = Q.g; Q.me.gold = 5e9; for (const u of Q.foe[0].units) if (u.type === UT.CITY) { u.level = 40; u.repLv = 0; }
        for (const u of Q.me.units) if (u.type === UT.WARSHIP) { const c = Q.foe[0].units.find(function (v) { return v.type === UT.CITY && (v.x < 150) === (u.x < 150); }); if (c) g.fireAt(Q.me, [u.id], c.tile); }
      }]
    },
    {
      n: 397, date: '2.1.2027', title: 'Rework: Abwehrraketen steigen aus dem Schiff', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Zoome nah an das Schiff heran: Feuer und Dampf schiessen aus einer Klappe im Deck, die Rakete schiebt sich mit der Spitze voran heraus, kippt und rast dann auf ihr Ziel los. Vorher war sie einfach da. Der Träger hat keine Katapulte mehr, seine Jets starten frei vom Deck.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[UT.CITY, 150, 24, 30]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[3.5, 150, 172, 20], [UT.SILO, 142, 170, 10], [UT.SILO, 158, 170, 10]] }],
      allow: ALL, quest: none, cam: [151, 78, 30],
      events: [[1, function (Q) { const g = Q.g, f = Q.foe[0]; for (const k of ['Lbomber1', 'Lcruise1']) g.techDone(f, k); for (const k of ['Lwehr1', 'Lverb1']) if (G.TECH_BY[k]) g.techDone(Q.me, k); g.declareWar(f, Q.me); const u = Q.ship(Q.me, 153, 80, 0), c = Q.ship(Q.me, 146, 75, 3); u.fit = 'luft'; u.calm = c.calm = 1; }]],
      loop: [3, 5, function (Q, k) {
        const g = Q.g, f = Q.foe[0], F = f.units.find(G.isField); f.gold = 5e9; f.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; Q.me.gold = 5e9; Q.me.st = { oel: 5e8, stahl: 5e8, elek: 5e8 };
        for (const u of Q.me.units) if (u.type === UT.CITY) { u.level = 30; u.repLv = 0; } else if (u.type === UT.WARSHIP) u.hp = g.shipFull(u);
        if (k % 4 === 3 && F) { g.hangar(F)[UT.BOMBER] = 1; g.launchPlane(f, UT.BOMBER, F, 24 * g.W + 150, 0); } else Q.fire(f, UT.CRUISE, 150, 24);
      }]
    },
    {
      n: 396, date: '2.1.2027', title: 'Rework: Was bringt Handel?', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Im Fenster «Wirtschaft», Seite «Handel», steht oben immer der Knopf «Was bringt Handel?»: Daneben, wie viel Gold dir alle Verträge zusammen pro Minute bringen oder kosten, und wenn du drückst, die Regeln in wenigen Worten. Jeder Vertrag zeigt sein Gold pro Minute, und schon vor der Anfrage steht, was er etwa bringt. Auf der Karte liegt die Linie einer Lieferung jetzt schön unter dem Schiff.',
      map: STRAIT, sites: [[70, 22, 'eisen', 3], [230, 178, 'oel', 3]],
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 900000000, build: [[UT.CITY, 120, 22, 10], [UT.FACTORY, 72, 26, 8], [UT.PORT, 190, 43, 8]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 152, 300, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 200, 178, 8], [UT.FACTORY, 228, 174, 10], [UT.PORT, 110, 157, 8]] }],
      allow: ALL, quest: none, cam: [150, 96, 5],
      events: [[1, function (Q) { const f = Q.foe[0]; f.type = G.PT.NATION; Q.me.war = {}; f.war = {}; for (const p of [Q.me, f]) { p.st = { oel: 2e6, stahl: 2e6, elek: 0 }; if (p.embargo) p.embargo.clear(); if (p.rel) p.rel.clear(); } }]],
      loop: [4, 6, function (Q) { const g = Q.g, p = Q.me, f = Q.foe[0]; f.st.oel = 5e7; p.st.stahl = Math.max(p.st.stahl, 3e7); f.st.stahl = Math.min(f.st.stahl, 1e6); if (p.st.oel > 3e7) p.st.oel = 1e6; for (const e of [[f, p, 'oel'], [p, f, 'stahl']]) if (!g.deals.some(function (d) { return d.good === e[2]; })) g.addDeal(e[0], e[1], e[2]); }]
    },
    {
      n: 395, date: '2.1.2027', title: 'Rework: Neue Schiffe sind ihr Geld wert', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Bisher waren zwei alte Schiffe fast immer besser als ein neues. Jetzt kostet jede Stufe 1,6-mal so viel wie die davor und hat je rund 1,65-mal so viel Rumpf und Schaden. Hier fahren 3 Bismarck (7800 Gold) gegen 5 Dreadnoughts (8000 Gold): Gleich viel Geld, und die Bismarcks gewinnen. Neuere Schiffe treffen auch die Küste härter, der Nimitz trägt 7 Flugzeuge und der Ford 12, B-1B und B-2 sind billiger, und die Landziel-Raketen kommen viel früher.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.CITY, 40, 20, 6]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[UT.CITY, 40, 180, 6]] }],
      allow: ALL, quest: none, cam: [150, 100, 4.6],
      events: [[1, function (Q) { Q.g.declareWar(Q.foe[0], Q.me); }]],
      loop: [3, 50, function (Q) {
        const g = Q.g, put = function (p, n, mk, y) { for (let i = 0; i < n; i++) { const u = Q.ship(p, 150 + (i - (n - 1) / 2) * 7, y, 1); u.mk = mk; u.hp = g.shipFull(u); } };
        for (const p of [Q.me, Q.foe[0]]) { p.gold = 5e9; p.st = { oel: 5e7, stahl: 5e7, elek: 5e7 }; for (const u of p.units.slice()) if (u.type === UT.WARSHIP) g.removeUnit(u); }
        put(Q.me, 3, 2, 88); put(Q.foe[0], 5, 1, 112);
      }]
    },
    {
      n: 394, date: '2.1.2027', title: 'Rework: Jede Forschung einfach erklärt', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Drück in der Forschung auf ein Kästchen: Rechts steht unter «Info», was es ist, ob es von selbst wirkt oder ob du danach noch etwas kaufen musst, ob du immer wieder zahlst und wann es sich lohnt. Bei der Wirtschaft siehst du dazu, wie viel Gold es dir pro Minute bringt und nach wie vielen Minuten es bezahlt ist. Das grüne Schild «lohnt sich jetzt» zeigt die Forschung, die sich am schnellsten bezahlt macht.',
      map: PLAIN,
      me: { x: 60, y: 60, box: [0, 0, 110, 120], troops: 150000, gold: 900000000, build: [[UT.CITY, 60, 60, 20], [UT.CITY, 84, 40, 12], [UT.FACTORY, 40, 40, 10], [3.5, 60, 88, 6]] },
      foes: [{ name: 'Ostmark', x: 200, y: 60, box: [110, 0, 240, 120], troops: 150000, gold: 1000000000, build: [[UT.CITY, 200, 60, 12]] }],
      allow: ALL, quest: none, cam: [60, 62, 8], research: true,
      events: [[1, function (Q) { for (const u of Q.me.units) if (u.type === UT.CITY) u.uni = 1; }]]
    },
    {
      n: 393, date: '2.1.2027', title: 'Rework: Bomben zerstören auch Städte', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Jede Bombe nimmt auch einer Stadt eine feste Zahl Stufen weg, ein B-47 zum Beispiel 8. Sind keine mehr da, ist die Stadt weg, früher blieb immer eine Stufe. Links steht ein Dorf der Stufe 1: Ein Treffer, und es ist weg. Rechts steht eine Stadt der Stufe 20: Sie verliert 8 Stufen, steht noch und repariert sich. Atomwaffen löschen jede Stadt, egal wie gross.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[3.5, 150, 26, 20]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[UT.CITY, 120, 168, 1], [UT.CITY, 180, 168, 20]] }],
      allow: ALL, quest: none, cam: [150, 110, 4.4],
      events: [[1, function (Q) { const g = Q.g; g.techDone(Q.me, 'Lbomber1'); g.declareWar(Q.me, Q.foe[0]); }]],
      loop: [3, 20, function (Q) {
        const g = Q.g, p = Q.me, W = g.W, f = p.units.find(G.isField); if (!f) return; p.gold = 5e9; p.st = { oel: 5e8, stahl: 5e8, elek: 5e8 };
        g.hangar(f)[UT.BOMBER] = 2; f.amk = { [UT.BOMBER]: 1 }; f.still = 0;
        for (const x of [120, 180]) if (g.units.some(function (u) { return u.active && u.type === UT.CITY && u.x === x && u.y === 168; })) g.launchPlane(p, UT.BOMBER, f, 168 * W + x, 0);
      }]
    },
    {
      n: 392, date: '2.1.2027', title: 'Rework: Flugabwehr schützt nur noch, was du auswählst', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Die Kreise der Flugabwehr sind deutlich kleiner und sie kostet mehr. Stufe 1 hat 2 Raketen, jede Stufe bringt eine dazu, trifft besser, reicht weiter und sieht mehr von einem Tarnflugzeug. Ab Stufe 10 bringt eine Stufe nur noch Leben. Kommt mehr, als sie Raketen hat, geht der Rest durch. Links steht Stufe 10 mit Radar: Dort wird auch eine B-21 oft abgeschossen. Rechts steht Stufe 1: Dort kommt sie fast immer durch. Willst du eine starke Abwehr knacken, schiess sie zuerst mit Marschflugkörpern herunter, dann schick den teuren Bomber. Jets drehen vor dem Kreis um, und ihre Rakete ist schwer zu treffen.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.CITY, 80, 24, 30], [UT.SAM, 80, 31, 10], [4.7, 87, 22, 1], [UT.CITY, 220, 24, 30], [UT.SAM, 220, 31, 1]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[3.5, 80, 172, 20], [3.5, 220, 172, 20], [UT.SILO, 140, 170, 10], [UT.SILO, 160, 170, 10]] }],
      allow: ALL, quest: none, cam: [150, 76, 4.4],
      events: [[1, function (Q) { const g = Q.g, p = Q.me, f = Q.foe[0]; p.tech = {}; f.tech = {}; for (const k of ['Lradar1', 'Lradar2', 'Lradar3', 'Lradar4', 'Lflak1', 'Lflak2', 'Lflak3']) g.techDone(p, k); for (const k of ['Lcruise1', 'Ltarnb1', 'Ltarnb2', 'Ltarnb3', 'Lagm1', 'Lagm2']) g.techDone(f, k); g.declareWar(f, p); }]],
      loop: [3, 15, function (Q, k) {
        const g = Q.g, p = Q.foe[0], m = Q.me; for (const q of [p, m]) { q.gold = 5e9; q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; } for (const u of m.units) if (u.type === UT.CITY) { u.level = 30; u.repLv = 0; }
        for (const x of [80, 220]) {
          const f = p.units.find(function (u) { return G.isField(u) && u.x === x; }), s = p.units.find(function (u) { return u.type === UT.SILO && !u.cls && (u.x < 150) === (x < 150); }), t = 24 * g.W + x; if (!f || !s) continue;
          const e = [[UT.STEALTH, 1, 3], [UT.CRUISE, 5], [UT.FIGHTER, 2, 4]][k % 3];
          if (e[0] === UT.CRUISE) for (let i = 0; i < e[1]; i++) { const u = g.launch(p, UT.CRUISE, s, t); if (u) u.delay = i * 5; }
          else { g.hangar(f)[e[0]] = (f.air[e[0]] | 0) + e[1]; f.amk = { [e[0]]: e[2] }; G.withModel(e[2], function () { return g.launchPlane(p, e[0], f, t, 0); }); }
        }
      }]
    },
    {
      n: 391, date: '2.1.2027', title: 'Rework: Dünne Raketenspuren, kleinere Zeichen', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Der Rauch einer Rakete ist schmaler, endet genau an der Rakete oder am Einschlag und ist nach etwa einer halben Sekunde weg. Das gilt für Schiffe, ihre Abwehrraketen, die Flugabwehr am Boden und Marschflugkörper. Alle Schiffe sind etwas kleiner. Zoome heraus: Die Zeichen für Gebäude, Schiffe, Flugzeuge und Raketen sind nur noch wenig grösser als die Dinge selbst.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.CITY, 150, 20, 12], [UT.PORT, 130, 43, 8], [UT.SAM, 142, 32, 8], [UT.SAM, 158, 32, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[UT.SILO, 142, 170, 10], [UT.SILO, 158, 170, 10], [UT.CITY, 190, 176, 8]] }],
      allow: ALL, quest: none, cam: [150, 58, 12],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; g.techDone(f, 'Lcruise1'); for (const k of ['Lwehr1', 'Lwehr2']) g.techDone(p, k); g.declareWar(f, p);
        Q.ship(p, 132, 66, 1).calm = 1; const u = Q.ship(p, 168, 62, 0); u.fit = 'luft'; u.calm = 1; Q.ship(f, 136, 84, 1).calm = 1;
      }]],
      loop: [3, 6, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.gold = 5e9; q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; for (const u of q.units) if (u.type === UT.WARSHIP) u.hp = g.shipFull(u); else if (u.type === UT.CITY) { u.level = 12; u.repLv = 0; } }
        Q.fire(f, UT.CRUISE, 150, 20);
      }]
    },
    {
      n: 390, date: '2.1.2027', title: 'Rework: Forschung zeigt Werte statt Text', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Rechts in der Forschung siehst du, was eine Stufe bringt: Radius in Kilometern, Schaden, Trefferchance, Tarnung, Radar, Preis, jeweils vorher und nachher, dazu der Kreis auf der Karte. Bei Jets, Bombern und Schiffen stehen alle Modelle nebeneinander, bei Jets auch, wie oft sie gegen jeden anderen gewinnen. So siehst du, ob der F-22 reicht oder ob du den F-47 brauchst.',
      map: PLAIN,
      me: { x: 60, y: 60, box: [0, 0, 110, 120], troops: 150000, gold: 100000000000, build: [[UT.CITY, 60, 60, 20], [UT.SAM, 46, 60, 8], [3.5, 60, 80, 12]] },
      foes: [{ name: 'Ostmark', x: 200, y: 60, box: [110, 0, 240, 120], troops: 150000, gold: 1000000000, build: [[UT.CITY, 200, 60, 12]] }],
      allow: ALL, quest: none, cam: [60, 62, 8],
      events: [[1, function (Q) { const g = Q.g; for (const u of Q.me.units) if (u.type === UT.CITY) u.uni = 1; for (const k of ['Ljaeger2', 'Ljaeger3', 'Lbomber1']) g.techDone(Q.me, k); }]]
    },
    {
      n: 389, date: '2.1.2027', title: 'Rework: Schienen versorgen die Front', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Ein Angriff lebt eine Minute von dem, was er mitbringt. Danach zählen die Schienen in der Nähe: fünf Striche an der Front zeigen, wie viel ankommt. Zwei verbundene Städte reichen fast, viele Gleise nebeneinander bringen nichts mehr. Ohne Schienen verlierst du mehr und kommst langsamer voran. Zerbombte Gleise zählen nicht: So schwächst du einen Angriff. Neu kannst du eine Stadt direkt auf ein Gleis bauen, es läuft dann durch sie hindurch. Und du darfst viel mehr Gräben ziehen. Handelsschiffe und Boote sind kleiner, damit die Karte nicht so voll ist.',
      map: PLAIN,
      me: { x: 40, y: 60, box: [0, 0, 110, 120], troops: 900000, gold: 1000000000, build: [[UT.CITY, 55, 40, 12], [UT.FACTORY, 92, 40, 8], [UT.CITY, 92, 78, 12]] },
      foes: [{ name: 'Ostmark', x: 200, y: 60, box: [110, 0, 240, 120], troops: 900000, gold: 5000000000, build: [[UT.CITY, 200, 60, 12], [UT.SILO, 190, 40, 12]] }],
      allow: ALL, quest: none, cam: [96, 58, 9],
      events: [[1, function (Q) { Q.g.techDone(Q.foe[0], 'Lcruise1'); Q.g.declareWar(Q.me, Q.foe[0]); }], [5, function (Q) { Q.g.railDirty = true; const g = Q.g, e = g.rails.find(function (q) { return q.path.length > 20; }); if (e) { const t = e.path[e.path.length >> 1]; g.levelPlace(Q.me, UT.CITY, t % g.W, (t / g.W) | 0, 4); } }]],
      loop: [14, 20, function (Q) {
        const g = Q.g, h = Q.me; h.troops = Math.max(h.troops, 800000); Q.foe[0].troops = 900000; Q.foe[0].gold = 5e9; let at = h.out.find(function (a) { return a.active; }); if (!at) { g.attack(h, Q.foe[0].id, 420000, -1, -1, 0); at = h.out.find(function (a) { return a.active; }); } if (at) at.st = Math.min(at.st || 0, 60);
        const e = g.rails.find(function (q) { return !(q.cutUntil > g.ticks); }); if (e) { const t = e.path[e.path.length >> 1]; Q.fire(Q.foe[0], UT.CRUISE, t % g.W, (t / g.W) | 0); }
      }]
    },
    {
      n: 388, date: '2.1.2027', title: 'Rework: Luftkämpfe neu geflogen', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Zwei Jets kreisen jetzt wirklich umeinander: enge Kurven in Schräglage, Streifen an den Flügelspitzen, Leuchtfackeln gegen Raketen. Raketen fliegen einen Bogen und knicken nicht mehr ab. Am Schluss sitzt der Sieger hinter dem anderen und trifft mit Rakete oder Kanone. Ein Kampf dauert 20 bis 30 Sekunden. Fahre mit der Maus über einen Jet, eine Rakete oder ein Gebäude, auch beim Gegner: Eine Karte zeigt die Werte und im Kampf, wer wie oft gewinnt. Ein Klick auf einen Jet heftet sie an. Der bessere Jet gewinnt meistens: der F-47 gegen den F-22 in 7 von 10 Kämpfen, gegen die älteren noch öfter.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 9000000000, build: [[UT.CITY, 120, 24, 12], [3.5, 150, 30, 20]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[UT.CITY, 120, 172, 12], [3.5, 150, 172, 20]] }],
      allow: ALL, quest: none, cam: [150, 100, 20],
      events: [[1, function (Q) { const g = Q.g; for (const k of ['Ljaeger2', 'Ljaeger3', 'Ljaeger4', 'Ljaeger5']) { g.techDone(Q.me, k); if (k !== 'Ljaeger5') g.techDone(Q.foe[0], k); } g.declareWar(Q.foe[0], Q.me); }]],
      loop: [2, 32, function (Q) {
        const g = Q.g, put = function (p, y, mk) { const F = p.units.find(G.isField); if (!F) return null; const u = g.newPlane(p, UT.FIGHTER, F, 150, y); u.mk = mk; g.addUnit(u); return u; };
        const a = put(Q.me, 100, 5), b = put(Q.foe[0], 100, 4); if (a && b) { a.x = 144; a.y = 92; b.x = 156; b.y = 98; a.target = b; a.air = 1; g.merge(a, b); }
      }]
    },
    {
      n: 387, date: '2.1.2027', title: 'Rework: Schiffe schiessen mit der Maschinenkanone', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Kommt eine Rakete oder ein Flugzeug nahe, dreht sich die Maschinenkanone am Schiff dorthin und schiesst einen langen Strahl Leuchtspur. Der Strahl wandert auf das Ziel und bleibt darauf, bis es fällt. Geht er daneben, siehst du das auch. Schiffe mit Abwehrraketen schiessen zuletzt oft mit der Kanone mit.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[UT.CITY, 150, 24, 12]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[3.5, 150, 172, 20], [UT.SILO, 142, 170, 10], [UT.SILO, 158, 170, 10]] }],
      allow: ALL, quest: none, cam: [150, 74, 12],
      events: [[1, function (Q) { const g = Q.g, f = Q.foe[0]; for (const k of ['Lbomber1', 'Lcruise1']) g.techDone(f, k); g.techDone(Q.me, 'Lverb1'); g.declareWar(f, Q.me); [[147, 78, 0, ''], [153, 74, 0, ''], [149, 66, 1, ''], [162, 70, 0, 'luft']].forEach(function (e) { const u = Q.ship(Q.me, e[0], e[1], e[2]); u.fit = e[3]; u.calm = 1; }); }]],
      loop: [3, 8, function (Q, k) {
        const g = Q.g, f = Q.foe[0], F = f.units.find(G.isField); f.gold = 5e9; f.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; Q.me.gold = 5e9; Q.me.st = { oel: 5e8, stahl: 5e8, elek: 5e8 };
        for (const u of Q.me.units) if (u.type === UT.CITY) { u.level = 12; u.repLv = 0; } else if (u.type === UT.WARSHIP) u.hp = g.shipFull(u);
        if (F) { g.hangar(F)[UT.BOMBER] = 1; g.launchPlane(f, UT.BOMBER, F, 24 * g.W + 150, 0); } Q.fire(f, UT.CRUISE, 150, 24);
      }]
    },
    {
      n: 386, date: '2.1.2027', title: 'Rework: Flugzeuge direkt auf der Karte befehlen', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Klick auf einen Flugplatz oder Träger: Unten erscheinen seine Flugzeuge. Tippe eines an, dann auf die Karte. Ein Gegner wird angegriffen, auf einen eigenen Flugplatz oder Träger wird es verlegt, mit dem Pfeil am Bild geht es zurück. Unter «Herholen» stehen Flugzeuge von anderen Plätzen. Nimmst du eine Rakete oder Bombe, siehst du dort auch, wer sie bringen kann: Silo, U-Boot oder Flugzeug. «Planen» sammelt alles, «Los» startet es zusammen.',
      map: { w: 300, h: 180, seed: 1012, shapes: [rect(4, 4, 130, 170), rect(200, 4, 296, 170)] },
      me: { x: 60, y: 80, box: [0, 0, 130, 180], troops: 600000, gold: 5000000000, build: [[UT.CITY, 40, 80, 14], [3.5, 100, 50, 10], [3.5, 90, 130, 10], [UT.SILO, 70, 95, 8], [UT.PORT, 128, 90, 6]] },
      foes: [{ name: 'Varnholm', x: 250, y: 80, box: [200, 0, 300, 180], troops: 500000, gold: 60000000, build: [[UT.CITY, 260, 80, 20], [UT.FACTORY, 225, 60, 20], [UT.FACTORY, 225, 120, 20]] }],
      allow: ALL, quest: none, cam: [150, 86, 4],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, l = p.units.filter(G.isField); p.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; for (const k of ['Lbomber1', 'Lbomber2', 'Ltarnb1', 'Lagm1', 'Lcruise1', 'Latom1', 'Latom2', 'Latom3']) g.techDone(p, k); g.declareWar(p, Q.foe[0]);
        for (const e of [[0, UT.FIGHTER, 1, 4], [0, UT.BOMBER, 1, 1], [0, UT.BOMBER, 2, 2], [1, UT.FIGHTER, 1, 2], [1, UT.STEALTH, 1, 1]]) for (let i = 0; i < e[3]; i++) g.putPlane(l[e[0]], e[1], e[2]); const c = Q.ship(p, 150, 90, 3); c.calm = 1;
      }]],
      loop: [4, 10, function (Q, k) {
        const g = Q.g, p = Q.me, c = p.units.find(function (u) { return u.type === UT.WARSHIP && u.cls === 3; }), F = p.units.find(G.isField); p.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; if (!c || !F) return;
        const to = k % 2 === 0 ? [F, c] : [c, F]; g.exec(p.id, { k: 'pmove', s: to[0].id, u: UT.FIGHTER, m: 1, n: 2, to: to[1].id });
      }]
    },
    {
      n: 385, date: '2.1.2027', title: 'Rework: Zerbombt ist zerbombt', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Raketen und Bomben setzen Gebäude nicht mehr ausser Betrieb. Jeder Treffer nimmt Stufen weg, und die kommen nicht von selbst zurück. Sind keine mehr da, ist das Gebäude weg. Je höher die Stufe der Waffe, desto mehr: ein B-47 nimmt 8, eine Tu-160 26. Nur Städte und Gleise reparieren sich selbst, eine Stadt behält mindestens eine Stufe. Bei Jets zählt jetzt die Stufe von «Fernangriff», nicht das Flugzeug.',
      map: { w: 300, h: 160, seed: 981, shapes: [rect(4, 4, 296, 130)] },
      me: { x: 70, y: 70, box: [0, 0, 150, 160], troops: 900000, gold: 5000000000, build: [[UT.CITY, 60, 70, 12], [3.5, 110, 50, 8], [UT.SILO, 120, 80, 8]] },
      foes: [{ name: 'Varnholm', x: 220, y: 70, box: [150, 0, 300, 160], troops: 500000, gold: 60000000, build: [[UT.CITY, 195, 45, 20], [UT.FACTORY, 200, 75, 20], [UT.PORT, 205, 128, 12]] }],
      allow: ALL, quest: none, cam: [190, 82, 6],
      events: [[1, function (Q) { const g = Q.g, p = Q.me; p.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; for (const k of ['Lcruise1', 'Lbomber1']) g.techDone(p, k); g.declareWar(p, Q.foe[0]); }]],
      loop: [3, 30, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.find(G.isField); p.gold = 5e9; p.st = { oel: 5e8, stahl: 5e8, elek: 5e8 };
        for (const u of f.units.slice()) if (u.type === UT.CITY || u.type === UT.FACTORY) Q.fire(p, UT.CRUISE, u.x, u.y); else if (u.type === UT.PORT && F) { g.hangar(F)[UT.BOMBER] = 1; g.launchPlane(p, UT.BOMBER, F, u.tile, 0); }
      }]
    },
    {
      n: 384, date: '2.1.2027', title: 'Rework: Auch die zweite Rakete kommt an', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Jäger greifen ein angeschlagenes Schiff an. Die erste Rakete versenkt es, die zweite fliegt jetzt weiter und schlägt im Wrack ein, statt in der Luft zu verschwinden. Granaten ebenso. Dazu rechnet das Spiel spät in der Partie schneller, und die Hänger durch Angriffe der Nationen sind kürzer.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 5000000000, build: [[3.5, 150, 26, 8], [UT.CITY, 110, 24, 10], [UT.PORT, 120, 43, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 300000, gold: 5000000000, build: [[UT.CITY, 200, 176, 8], [UT.PORT, 170, 157, 8]] }],
      allow: ALL, quest: none, cam: [150, 72, 9],
      events: [[1, function (Q) { const g = Q.g; for (const q of [Q.me, Q.foe[0]]) q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; g.declareWar(Q.me, Q.foe[0]); }]],
      loop: [2, 20, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.find(G.isField); p.gold = 5e9; p.st = { oel: 5e8, stahl: 5e8, elek: 5e8 };
        for (const u of f.units.slice()) if (u.type === UT.WARSHIP) g.removeUnit(u);
        const s = Q.ship(f, 146, 82, 0); s.fit = ''; s.calm = 1; s.hp = 1; if (!F) return;
        g.hangar(F)[UT.FIGHTER] = 4; for (let k = 0; k < 2; k++) g.raid(p, F, s, k);
      }]
    },
    {
      n: 383, date: '2.1.2027', title: 'Rework: Jeder Schuss trifft genau', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Granaten und Raketen schlagen dort am Schiff ein, wo du sie ankommen siehst, und das Feuer bleibt am Rumpf. Maschinengewehre schiessen Schuss für Schuss aus dem Lauf bis zum Ziel. Flugabwehr folgt dem Flugzeug, und es stürzt genau dort ab, wo es getroffen wurde. Warthogs kreisen zuerst nur und schiessen erst, wenn unter ihnen ein Gegner ist, mit dem jemand im Krieg steht: links über eigenem Land kreisen sie nur.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 5000000000, build: [[3.5, 90, 26, 8], [UT.CITY, 110, 24, 10], [UT.PORT, 120, 43, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 300000, gold: 5000000000, build: [[3.5, 150, 174, 8], [UT.CITY, 200, 176, 8], [UT.PORT, 170, 157, 8]] }],
      allow: ALL, quest: none, cam: [150, 62, 7],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.tech = {}; q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; g.techDone(q, 'Lerdk1'); } g.techDone(p, 'Lwehr1'); g.techDone(p, 'Lkanone1'); g.declareWar(f, p);
        Q.ship(p, 142, 72, 0); Q.ship(p, 146, 84, 1); Q.ship(f, 160, 76, 0); Q.ship(f, 166, 86, 1); for (const q of [p, f]) for (const u of q.units) if (u.type === UT.WARSHIP) u.hp = 30 * g.shipFull(u);
        for (const x of [146, 156]) { const k = g.build(p, UT.SAM, 30 * g.W + x, 3); if (k) { k.built = true; k.level = 8; } }
      }]],
      loop: [3, 30, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.find(G.isField), E = f.units.find(G.isField);
        for (const q of [p, f]) { q.gold = 5e9; q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; for (const u of q.units) if (u.type === UT.WARSHIP) u.hp = 30 * g.shipFull(u); }
        if (F) { g.hangar(F)[UT.CAS] = 2; g.launchPlane(p, UT.CAS, F, 36 * g.W + 126, 0); } if (E) { g.hangar(E)[UT.CAS] = 2; g.launchPlane(f, UT.CAS, E, 38 * g.W + 168, 0); g.hangar(E)[UT.CAS] = 2; g.launchPlane(f, UT.CAS, E, 30 * g.W + 150, 0); }
      }]
    },
    {
      n: 382, date: '2.1.2027', title: 'Rework: Ein Plan für den ganzen Angriff', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Links auf «Angriff planen» klicken: Nichts startet mehr sofort. Keil ziehen, auf Varnholm klicken, Boot, Raketen, Bomber oder A-10 wählen: Alles kommt in die Liste unten. «Zuerst» fliegt los, und «Dann» startet, wenn es einschlägt. Ein Klick auf einen Eintrag schiebt ihn in den anderen Schritt, × nimmt ihn weg, «Los» startet alles.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 120), rect(40, 150, 80, 172), rect(200, 142, 260, 172)] },
      me: { x: 80, y: 70, box: [0, 0, 150, 180], troops: 900000, gold: 9000000000, build: [[UT.CITY, 60, 50, 14], [UT.FACTORY, 40, 90, 8], [UT.SILO, 110, 40, 8], [3.5, 96, 84, 10], [UT.PORT, 120, 118, 6]] },
      foes: [{ name: 'Varnholm', x: 220, y: 70, box: [150, 0, 300, 180], troops: 500000, gold: 60000000, build: [[UT.CITY, 230, 50, 14], [UT.FACTORY, 205, 84, 20], [UT.SAM, 190, 60, 3], [UT.PORT, 220, 118, 5]] }],
      allow: ALL, quest: none, cam: [165, 84, 4.4],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) q.st = { oel: 9e7, stahl: 9e7, elek: 9e7 }; for (const k of ['Lcruise1', 'Lbomber1', 'Lerdk1']) if (G.TECH_BY[k]) g.techDone(p, k); g.declareWar(p, f);
        const a = p.units.find(G.isField); if (a) { g.putPlane(a, UT.BOMBER, 2); g.putPlane(a, UT.BOMBER, 2); g.putPlane(a, UT.CAS, 1); g.putPlane(a, UT.CAS, 1); g.putPlane(a, UT.FIGHTER, 2); }
        const u = Q.ship(p, 165, 132, 0); u.mk = 4; u.hp = g.shipFull(u);
      }]],
      loop: [14, 60, function (Q) {
        const g = Q.g, p = Q.me, W = g.W, at = function (x, y) { return y * W + x; }; if (p.out.length || (g.offQ && g.offQ.length)) return;
        g.exec(p.id, { k: 'op', r: 0.5, a: { s: [{ u: UT.CRUISE, t: at(205, 84) }, { u: UT.CRUISE, t: at(190, 60) }, { u: UT.BOMBER, t: at(205, 84) }], o: [] }, b: { s: [{ u: UT.CAS, t: at(156, 70) }], o: [{ t: at(190, 64), w: 2, s: at(146, 64) }, { t: at(220, 150), sea: 1 }] } });
      }]
    },
    {
      n: 381, date: '1.1.2027', title: 'Rework: Fehlendes Öl wird von selbst gekauft', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Geht dein Öl aus, kauft dein Land von selbst nach, und ein Schiff bringt es. Das gilt auch für Stahl und Chips beim Bauen. Ausstellen: oben auf Öl klicken, Haken «Was fehlt, von selbst kaufen» weg.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 110, 172), rect(200, 8, 292, 172)] }, sites: [[250, 40, 'oel', 3]],
      me: { x: 60, y: 80, box: [0, 0, 150, 180], troops: 400000, gold: 900000000, build: [[UT.CITY, 50, 60, 10], [UT.FACTORY, 60, 126, 8], [UT.PORT, 108, 70, 6]] },
      foes: [{ name: 'Selvia', x: 250, y: 80, box: [150, 0, 300, 180], troops: 300000, gold: 300000000, build: [[UT.CITY, 270, 30, 8], [UT.FACTORY, 246, 44, 15], [UT.PORT, 202, 50, 8]] }],
      allow: ALL, quest: none, cam: [155, 90, 4.5],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, s = Q.foe[0]; for (const q of [p, s]) { q.war = {}; if (q.embargo) q.embargo.clear(); if (q.rel) q.rel.clear(); }
        p.autoB = 1; p.st = { oel: 1e6, stahl: 3e7, elek: 2e7 }; s.st = { oel: 9e7, stahl: 1e7, elek: 1e7 }; Q.ship(p, 150, 110, 0); Q.ship(p, 128, 96, 1);
      }]]
    },
    {
      n: 380, date: '1.1.2027', title: 'Rework: Bomber ohne Flugplatz in Reichweite', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Reicht kein Flugplatz bis zum Ziel, sah es so aus, als käme der Bomber aus dem Silo. Jetzt gibt es keine Flugbahn mehr, nur den Grund am Ziel. Wähl einen Bomber und zeig auf Varnholm: Hier steht nur ein Silo.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 120, 172), rect(220, 8, 292, 172)] },
      me: { x: 60, y: 80, box: [0, 0, 160, 180], troops: 400000, gold: 9000000000, build: [[UT.CITY, 50, 60, 14], [UT.SILO, 100, 80, 5], [UT.PORT, 118, 60, 8]] },
      foes: [{ name: 'Varnholm', x: 260, y: 80, box: [160, 0, 300, 180], troops: 400000, gold: 90000000, build: [[UT.CITY, 260, 80, 20]] }],
      allow: ALL, quest: none, cam: [160, 90, 5],
      events: [[1, function (Q) { const g = Q.g, p = Q.me; p.st = { oel: 9e7, stahl: 9e7, elek: 9e7 }; g.techDone(p, 'Lbomber1'); g.declareWar(p, Q.foe[0]); }]]
    },
    {
      n: 379, date: '1.1.2027', title: 'Rework: Öl, Stahl und Chips, Lieferungen mit dem Schiff', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Was du auf dem Weltmarkt kaufst, bringt ein Schiff: gestrichelte Linie, hell für dich, rot für den Gegner. Rote kannst du kapern, deine können sie dir nehmen. Unter «Güter» steht, was du hast, machst, brauchst und was fehlt, und woher andere es haben. Öl und Stahl gibt es an weniger Orten, dafür billig. Schiffe brauchen Stahl. Ohne Öl bringen Gebäude die Hälfte, und Angriffe dauern länger.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 110, 172), rect(200, 8, 292, 84), rect(200, 104, 292, 172)] }, sites: [[250, 40, 'oel', 3], [60, 130, 'eisen', 3]],
      me: { x: 60, y: 80, box: [0, 0, 150, 180], troops: 400000, gold: 900000000, build: [[UT.CITY, 50, 60, 10], [UT.FACTORY, 60, 126, 8], [UT.PORT, 108, 70, 6]] },
      foes: [{ name: 'Selvia', x: 250, y: 40, box: [150, 0, 300, 94], troops: 300000, gold: 300000000, build: [[UT.CITY, 270, 30, 8], [UT.FACTORY, 246, 44, 15], [UT.PORT, 202, 50, 8]] }, { name: 'Varnholm', x: 250, y: 140, box: [150, 94, 300, 180], troops: 300000, gold: 900000000, build: [[UT.CITY, 260, 140, 12], [UT.PORT, 202, 136, 6]] }],
      allow: ALL, quest: none, cam: [155, 90, 4.5],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, s = Q.foe[0], f = Q.foe[1]; for (const q of [p, s, f]) { q.war = {}; if (q.embargo) q.embargo.clear(); if (q.rel) q.rel.clear(); }
        p.autoB = 0; p.st = { oel: 2e6, stahl: 3e7, elek: 2e7 }; f.st = { oel: 1e6, stahl: 1e7, elek: 1e7 }; s.st = { oel: 9e7, stahl: 1e7, elek: 1e7 };
        g.declareWar(p, f); Q.ship(p, 150, 110, 0); Q.ship(p, 128, 96, 1);
      }]],
      loop: [3, 20, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[1]; p.gold = Math.max(p.gold, 5e8); f.gold = 9e8; Q.foe[0].st.oel = 9e7;
        if (!g.coming(p, 'oel')) g.exec(p.id, { k: 'mkt', g: 'oel', r: 0.3 }); if (!g.coming(f, 'oel')) g.orderGood(f, 'oel', 2e7);
      }]
    },
    {
      n: 378, date: '1.1.2027', title: 'Rework: Fenster ohne Romane', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Alle Fenster sind gleich gross und zeigen nur noch Zahlen und Knöpfe. Oben geht es zur Wirtschaft. Ein Klick auf deine Truppen unten links zeigt Volk und Krieg zusammen. Neu ist die Seite «Länder»: Frieden, Bündnis, Spion, Sanktionen, Handeln, Schicken und Druck an einem Ort. Was ein Knopf genau tut, steht beim Darüberfahren.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 500000, gold: 900000000, build: [[UT.CITY, 80, 60, 14], [UT.CITY, 60, 110, 10], [UT.FACTORY, 40, 80, 8], [UT.PORT, 120, 146, 6], [3.5, 104, 84, 8]] },
      foes: [{ name: 'Selvia', x: 210, y: 30, box: [149, 0, 300, 60], troops: 200000, gold: 60000000, build: [[UT.CITY, 220, 36, 10], [UT.PORT, 200, 12, 5]] }, { name: 'Norvik', x: 210, y: 84, box: [149, 60, 300, 108], troops: 200000, gold: 60000000, build: [[UT.CITY, 220, 84, 10], [UT.PORT, 288, 84, 5]] }, { name: 'Varnholm', x: 220, y: 130, box: [149, 108, 300, 180], troops: 300000, gold: 60000000, build: [[UT.CITY, 220, 128, 14], [UT.PORT, 200, 146, 5]] }],
      allow: ALL, quest: none, cam: [146, 78, 4.4],
      events: [[1, function (Q) { const g = Q.g, p = Q.me; for (const q of [p].concat(Q.foe)) q.st = { oel: 4e7, stahl: 3e7, elek: 5e6 }; g.makeAlliance(p, Q.foe[0]); g.declareWar(p, Q.foe[2]); g.addDeal(Q.foe[0], p, 'stahl'); }]]
    },
    {
      n: 377, date: '1.1.2027', title: 'Rework: Schiffe mit eigenem Menü, Ausbauen mit Karte', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Klick auf ein Schiff. Träger: alle Flugzeuge, die starten können. U-Boot: kapern, Torpedo, Raketen. Feindliche Schiffe in der Nähe stehen als Ziele darunter. Höhere Stufen sehen, hören und schiessen weiter, die goldenen Striche zeigen die Stufe. Beim Ausbauen siehst du Karte und Zahlen vorher und nachher.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 120, 172), rect(220, 8, 292, 172)] },
      me: { x: 60, y: 80, box: [0, 0, 160, 180], troops: 400000, gold: 9000000000, build: [[UT.CITY, 50, 60, 14], [UT.SAM, 90, 90, 4], [UT.PORT, 118, 60, 8]] },
      foes: [{ name: 'Varnholm', x: 260, y: 80, box: [160, 0, 300, 180], troops: 400000, gold: 9000000000, build: [[UT.CITY, 260, 60, 20], [UT.FACTORY, 236, 84, 30], [UT.PORT, 222, 60, 8]] }],
      allow: ALL, quest: none, cam: [160, 90, 5],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) q.st = { oel: 9e7, stahl: 9e7, elek: 9e7 }; for (const k of ['Lzerst1', 'Lzerst2', 'Lzerst3', 'Lzerst4', 'Luboot1', 'Luboot2', 'Luboot3', 'Ltraeger1', 'Ltraeger2', 'Ljaeger2', 'Lcruise1', 'Lubk1']) if (G.TECH_BY[k]) g.techDone(p, k);
        g.declareWar(p, f); [[130, 60, 0, 1], [136, 84, 0, 4], [150, 108, 2, 3], [134, 130, 3, 1]].forEach(function (e) { const u = Q.ship(p, e[0], e[1], e[2]); if (!u) return; u.mk = e[3]; if (e[2] === 2) { u.wp = 1; u.ready = [0, 0]; } u.hp = g.shipFull(u); if (e[2] === 3) { g.hangar(u)[UT.FIGHTER] = 3; u.amk = { [UT.FIGHTER]: 2 }; } });
        Q.ship(f, 206, 104, 0); Q.ship(f, 210, 70, 0);
      }]],
      loop: [6, 30, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.st = { oel: 9e7, stahl: 9e7, elek: 9e7 }; q.gold = 9e9; }
        let v = f.units.find(function (u) { return u.type === UT.WARSHIP; }); if (!v) v = Q.ship(f, 206, 104, 0); const u = p.units.find(function (e) { return e.type === UT.WARSHIP && e.cls === 2; }); if (u && v) g.exec(p.id, { k: 'jag', s: u.id, q: f.id, u: v.id });
      }]
    },
    {
      n: 376, date: '1.1.2027', title: 'Rework: Bomber mit mehreren Zielen, Radar zeigt Flugzeuge', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Ein Bomber fliegt über mehrere Ziele und wirft an jedem ab, ohne anzuhalten: Ziele anklicken, dann «Los». Der B-21 hat ein Ziel, zwei schwere Bomben, und es ist weg. Fremde Flugzeuge siehst du erst, wenn Radar, Flugabwehr, Schiff oder Jet sie findet. Flugabwehr deckt weniger ab und trifft am besten, was genau darüber fliegt. Statt Kratern bleibt ein flacher Fleck, der nach 20 Sekunden weg ist.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 172)] },
      me: { x: 60, y: 80, box: [0, 0, 150, 180], troops: 400000, gold: 9000000000, build: [[UT.CITY, 50, 60, 14], [3.5, 96, 84, 10], [4.7, 120, 60, 5]] },
      foes: [{ name: 'Varnholm', x: 250, y: 80, box: [150, 0, 300, 180], troops: 400000, gold: 9000000000, build: [[UT.CITY, 270, 60, 20], [UT.FACTORY, 196, 70, 30], [UT.PORT, 292, 110, 8], [UT.FACTORY, 212, 96, 30], [UT.FACTORY, 190, 116, 30], [UT.SAM, 260, 40, 4], [3.5, 264, 130, 10]] }],
      allow: ALL, quest: none, cam: [190, 90, 5],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const k of ['Lbomber1', 'Lbomber2', 'Ltarnb1', 'Ltarnb2', 'Ltarnb3']) { g.techDone(p, k); g.techDone(f, k); } g.declareWar(p, f);
      }]],
      loop: [3, 22, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], fp = p.units.find(function (u) { return G.isField(u); }), ff = f.units.find(function (u) { return G.isField(u); }), at = [[196, 70], [212, 96], [190, 116]];
        for (const q of [p, f]) { q.st = { oel: 9e7, stahl: 9e7, elek: 9e7 }; q.gold = 9e9; }
        for (const a of at) { const u = g.structAt.get(a[1] * g.W + a[0]); if (!u) g.levelPlace(f, UT.FACTORY, a[0], a[1], 30); else u.level = 30; }
        if (fp) { g.hangar(fp)[UT.BOMBER] = 2; g.hangar(fp)[UT.STEALTH] = 1; g.exec(p.id, k % 3 === 2 ? { k: 'build', u: UT.STEALTH, t: at[1][1] * g.W + at[1][0], s: fp.id } : { k: 'build', u: UT.BOMBER, t: at[0][1] * g.W + at[0][0], l: [at[1][1] * g.W + at[1][0], at[2][1] * g.W + at[2][0]], s: fp.id }); }
        if (ff && k % 2) { g.hangar(ff)[UT.BOMBER] = 1; g.exec(f.id, { k: 'build', u: UT.BOMBER, t: 60 * g.W + 50, s: ff.id }); }
      }]
    },
    {
      n: 375, date: '1.1.2027', title: 'Rework: Starts, Landungen und Treffer neu', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Zoom nah heran. Raketen steigen sauber aus Silo, U-Boot und Flugabwehr und treffen genau dort, wo du das Ziel siehst. Der Laser brennt kurz auf dem Ziel, dann erst stürzt es ab. Jets kehren auf den fahrenden Träger zurück, ohne zu springen. Kleine Bomben hinterlassen keinen Krater mehr, nur einen Russfleck. Ein Gebäude, das alle Stufen verliert, ist weg.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 120, 172), rect(200, 8, 292, 172)] },
      me: { x: 60, y: 80, box: [0, 0, 160, 180], troops: 400000, gold: 9000000000, build: [[UT.CITY, 50, 60, 14], [UT.SILO, 96, 70, 20], [4.3, 104, 96, 10], [UT.SAM, 84, 110, 8], [UT.PORT, 118, 50, 8]] },
      foes: [{ name: 'Varnholm', x: 250, y: 80, box: [160, 0, 300, 180], troops: 400000, gold: 9000000000, build: [[UT.CITY, 250, 60, 20], [UT.FACTORY, 226, 84, 30], [UT.SILO, 236, 120, 10], [UT.SAM, 244, 90, 4], [UT.PORT, 202, 60, 8]] }],
      allow: ALL, quest: none, cam: [140, 84, 5],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; p.tech = p.tech || {}; for (const k of ['Lkanone1', 'Lkanone2', 'Lkanone3', 'Lkanone4', 'Lstrahl1']) if (G.TECH_BY[k]) g.techDone(p, k); g.techDone(f, 'Lcruise1');
        g.declareWar(p, f); const c = Q.ship(p, 150, 110, 3), s = Q.ship(p, 150, 70, 2); if (c) { c.mk = 3; c.hp = g.shipFull(c); } if (s) { s.mk = 3; s.wp = 3; s.hp = g.shipFull(s); }
      }]],
      loop: [4, 14, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], ship = function (c) { return p.units.find(function (u) { return u.type === UT.WARSHIP && u.cls === c; }); }, of = function (q, t) { return q.units.find(function (u) { return u.type === t && u.built && !u.cls; }); };
        for (const q of [p, f]) { q.st = { oel: 9e7, stahl: 9e7, elek: 9e7 }; q.gold = 9e9; } for (const u of f.units) if (u.type === UT.CITY) { u.level = 20; u.repLv = 0; }
        if (!of(f, UT.FACTORY)) g.levelPlace(f, UT.FACTORY, 226, 84, 30);
        const fab = of(f, UT.FACTORY), sub = ship(2), cv = ship(3), si = of(p, UT.SILO), fs = of(f, UT.SILO), port = of(f, UT.PORT);
        if (fs) for (let i = 0; i < 2; i++) { const m = g.launch(f, UT.CRUISE, fs, 96 * g.W + 102); if (m) m.delay = 20 * i; }
        if (k % 3 === 0 && si) g.launch(p, UT.ATOM, si, 60 * g.W + 268); else if (k % 3 === 1 && sub && fab) g.launch(p, UT.CRUISE, sub, fab.tile);
        if (cv) { g.hangar(cv)[UT.FIGHTER] = 4; cv.amk = { [UT.FIGHTER]: 3 }; if (port) for (let i = 0; i < 2; i++) { const u = g.raid(p, cv, port, 0); if (u) u.delay = i * 9; } g.moveWarship(p, (k % 2 ? 110 : 126) * g.W + (k % 2 ? 150 : 166), cv.id); }
      }]
    },
    {
      n: 374, date: '31.12.2026', title: 'Rework: Schläge planen, du wählst, wer schiesst', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Rechtsklick auf ein Gebäude von Varnholm: Bei «Normal» schiesst das nächste. Bei «Planen» siehst du jedes Silo, Schiff, U-Boot und jeden Flugplatz, der hinreicht, wählst selbst, und mit «Los» schlägt alles zusammen ein. Flugzeuge fliegen jetzt nach Massstab: ein B-21 5000 km, ein F-4 950 km, und weiter, wenn unterwegs ein eigener Flugplatz steht. Zerstörer und Schlachtschiffe jagen nicht mehr von selbst, sie wehren sich zuerst gegen den, der sie angreift. Silos und Flugabwehr brauchen weniger Platz.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 150, 150), rect(200, 8, 292, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 175, 180], troops: 400000, gold: 9000000000, build: [[UT.CITY, 60, 60, 14], [UT.FACTORY, 40, 100, 8], [UT.SILO, 110, 60, 5], [UT.SILO, 122, 100, 3], [3.5, 96, 84, 8], [3.5, 136, 40, 3], [UT.PORT, 148, 76, 6]] },
      foes: [{ name: 'Varnholm', x: 250, y: 80, box: [175, 0, 300, 180], troops: 300000, gold: 60000000, build: [[UT.CITY, 260, 60, 14], [UT.FACTORY, 235, 90, 20], [UT.SAM, 246, 74, 3], [UT.PORT, 204, 60, 8]] }],
      allow: ALL, quest: none, cam: [168, 78, 4.4],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me; for (const q of [p, Q.foe[0]]) q.st = { oel: 9e7, stahl: 5e7, elek: 5e7 }; g.declareWar(p, Q.foe[0]);
        const a = p.units.filter(G.isField); if (a[0]) { g.putPlane(a[0], UT.BOMBER, 2); g.putPlane(a[0], UT.STEALTH, 3); } if (a[1]) for (let i = 0; i < 4; i++) g.putPlane(a[1], UT.FIGHTER, 3);
        for (const e of [[174, 60, 1], [176, 90, 0], [172, 120, 2]]) { const u = Q.ship(p, e[0], e[1], e[2]); u.mk = 4; u.hp = g.shipFull(u); }
      }]],
      loop: [6, 45, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], t = f.units.find(function (u) { return u.type === UT.FACTORY && u.built; }); if (!t) { g.levelPlace(f, UT.FACTORY, 235, 90, 20); return; }
        const by = new Set(), l = g.launchers(p, t.tile).filter(function (e) { if (by.has(e.s.id) || G.isNuclear(e.u) || e.u === UT.SRBM) return false; by.add(e.s.id); return true; });
        if (l.length) g.exec(p.id, { k: 'salvo', list: l.slice(0, 6).map(function (e) { return { u: e.u, t: t.tile, s: e.s.id }; }) });
      }]
    },
    {
      n: 373, date: '31.12.2026', title: 'Rework: Atombomben mit Ziel, Krater und verseuchtem Land', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Wo eine Atombombe einschlägt, sieht jetzt jeder ab dem Start, mit den Sekunden in der Mitte. Danach bleiben ein Krater und verseuchtes Land, bis es jemand einnimmt. Andere Raketen hinterlassen einen kleinen Krater, der wieder verschwindet. Ein grosses Silo macht so viele Atombomben auf einmal scharf, wie es Rohre hat.',
      map: { w: 300, h: 180, seed: 994, rough: 4, shapes: [rect(8, 8, 292, 172)] },
      me: { x: 60, y: 80, box: [0, 0, 120, 180], troops: 400000, gold: 90000000000, build: [[UT.CITY, 60, 50, 12], [UT.SILO, 90, 90, 100], [UT.FACTORY, 60, 120, 40]] },
      foes: [{ name: 'Ostland', x: 240, y: 80, box: [120, 0, 300, 180], troops: 400000, gold: 50000000, build: [[UT.CITY, 178, 60, 14], [UT.CITY, 200, 110, 8], [UT.CITY, 270, 130, 5]] }],
      allow: ALL, quest: none, cam: [180, 88, 5],
      events: [[1, function (Q) { const g = Q.g, p = Q.me; p.tech = {}; for (const k of ['Latom1', 'Lcruise1']) g.techDone(p, k); p.tech.atom = 1; g.declareWar(p, Q.foe[0]); }]],
      loop: [2, 7, function (Q, k) {
        const g = Q.g, p = Q.me, s = p.units.find(function (u) { return u.type === UT.SILO && !u.cls && u.built; }); if (!s) return; p.gold = Math.max(p.gold, 9e10); p.st = { oel: 5e7, stahl: 5e7, elek: 5e7 };
        if (k % 14 === 1) for (const e of [[178, 60], [200, 110], [232, 74]]) g.armSilo(p, UT.ATOM, s, e[1] * g.W + e[0]);
        else g.launch(p, UT.CRUISE, s, (60 + (k * 37) % 70) * g.W + 135 + (k * 23) % 40);
      }]
    },
    {
      n: 372, date: '31.12.2026', title: 'Rework: Zuerst die Ruine, dann die Baustelle', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Trifft eine Bombe eine Stadt oder ein anderes Gebäude, siehst du jetzt 10 Sekunden lang, was sie angerichtet hat: eingestürzte Dächer, Trümmer, Feuer und Rauch. Erst danach kommt die Baustelle oder die Reparatur. Vorher stand die Baustelle sofort da. Je mehr Stufen verloren gehen, desto mehr liegt in Trümmern.',
      map: { w: 300, h: 180, seed: 994, rough: 4, shapes: [rect(8, 8, 292, 172)] },
      me: { x: 60, y: 80, box: [0, 0, 130, 180], troops: 400000, gold: 5000000000, build: [[UT.CITY, 60, 60, 12], [3.5, 100, 90, 8]] },
      foes: [{ name: 'Ostland', x: 240, y: 80, box: [130, 0, 300, 180], troops: 400000, gold: 50000000, build: [[UT.CITY, 178, 78, 14], [UT.FACTORY, 192, 86, 1], [UT.CITY, 270, 130, 5]] }],
      allow: ALL, quest: none, cam: [185, 82, 36],
      events: [[1, function (Q) { const g = Q.g, p = Q.me; p.tech = {}; p.st = { oel: 5e7, stahl: 5e7, elek: 5e7 }; for (const k of ['Lbomber1', 'Lbomber2']) g.techDone(p, k); g.declareWar(p, Q.foe[0]); }]],
      loop: [2, 32, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.find(G.isField), v = f.units.find(function (u) { return k % 2 ? u.type === UT.FACTORY : u.type === UT.CITY && u.x < 200; }); if (!F || !v) return;
        p.gold = Math.max(p.gold, 5e9); p.st = { oel: 5e7, stahl: 5e7, elek: 5e7 }; if (v.type === UT.CITY) { v.level = 14; v.repLv = 0; }
        g.hangar(F)[UT.BOMBER] = 1; F.amk = { [UT.BOMBER]: 2 }; g.launchPlane(p, UT.BOMBER, F, v.tile, 0);
      }]
    },
    {
      n: 371, date: '31.12.2026', title: 'Rework: Gebäude bleiben, wo du sie baust', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Hatte ein Flugplatz oder eine Fabrik wegen eines Flusses keinen Platz, rückte das Bild einfach ein Stück weg, und das Gleis endete im Leeren. Jetzt bleibt jedes Gebäude, wo du es baust. Der Fluss fliesst in einem Rohr darunter durch und kommt auf der anderen Seite wieder heraus. Gleise führen immer bis ans Gebäude.',
      map: { w: 300, h: 180, seed: 371, rough: 2, shapes: [rect(4, 4, 296, 176)], paint: wadiPaint },
      me: { x: 150, y: 90, box: [0, 0, 300, 180], troops: 200000, gold: 50000000, build: [[UT.FACTORY, 150, 90, 5], [3.5, 168, 97, 7], [UT.CITY, 128, 106, 8]] },
      foes: [], allow: ALL, quest: none, cam: [159, 94, 36]
    },
    {
      n: 370, date: '31.12.2026', title: 'Rework: Stützpunkte bei Verbündeten', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Rechtsklick auf einen Verbündeten, «Stützpunkt anfragen»: Zeichne einen Kreis auf sein Land und biete eine Pacht pro Minute. Es steht dabei, ob er wohl ja sagt. In der Fläche kannst du dann Hafen, Flugplatz, Silo, Flugabwehr und Radar bauen. Das Land bleibt seins: Dort stehen nur seine Truppen, keine von dir. Endet das Bündnis oder kannst du nicht zahlen, gehen die Gebäude an ihn.',
      map: { w: 300, h: 180, seed: 994, rough: 4, shapes: [rect(8, 8, 120, 150), rect(170, 8, 292, 150)] },
      me: { x: 60, y: 80, box: [0, 0, 130, 170], troops: 300000, gold: 3000000000, build: [[UT.CITY, 60, 60, 10], [UT.PORT, 116, 80, 5]] },
      foes: [{ name: 'Brenna', x: 240, y: 80, box: [160, 0, 300, 170], troops: 200000, gold: 100000000, build: [[UT.CITY, 260, 50, 8], [UT.FACTORY, 260, 110, 8]] }],
      allow: ALL, quest: none, cam: [170, 80, 4.6],
      events: [[1, function (Q) { const g = Q.g, b = Q.foe[0]; b.type = G.PT.NATION; b.rel = b.rel || new Map(); g.makePeace(Q.me, b); g.makeAlliance(Q.me, b); }]],
      loop: [2, 3, function (Q) {
        const g = Q.g, p = Q.me, b = Q.foe[0], e = (g.pacht || [])[0]; if (!b.alive) return; p.gold = Math.max(p.gold, 2e9);
        if (!e) { g.exec(p.id, { k: 'lease', p: b.id, x: 196, y: 80, r: 26, v: 2 * g.leaseFair(b, g.leaseLand(b, 196, 80, 26)) }); return; }
        const n = p.units.filter(function (u) { return u.base; }).length, w = [[UT.PORT, 174, 80, 0], [UT.SILO, 196, 70, 1], [UT.SAM, 204, 92, 0]][n]; if (w) g.build(p, w[0], w[2] * g.W + w[1], w[3]);
      }]
    },
    {
      n: 369, date: '31.12.2026', title: 'Rework: Öl, Weltmarkt und Hilfe im Krieg', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Öl gibt es nur noch an wenigen Orten, und du brauchst mehr davon: Ist es leer, stehen Schiffe und Flugzeuge still, und deine Städte und Fabriken bringen 30 % weniger. Kämpfen zwei Länder und eines hat Öl, mischen sich grosse Länder ein. Du auch: Rechtsklick auf das Land mit dem Öl, «Hilf», und es liefert dir Öl zum halben Preis (hier Nordria). Im Fenster «Handel» steht, was die Weltpreise bewegt und wo gerade um Öl gekämpft wird. Ausbauen lohnt sich mehr als neu bauen, und die letzte Stufe jeder Waffe ist sehr stark und sehr teuer: Such dir eine Art aus.',
      map: { w: 300, h: 180, seed: 994, rough: 4, shapes: [rect(8, 8, 292, 150)] }, sites: [[200, 45, 'oel', 3]],
      me: { x: 60, y: 80, box: [0, 0, 120, 160], troops: 400000, gold: 900000000, build: [[UT.CITY, 60, 60, 12], [UT.FACTORY, 90, 50, 12]] },
      foes: [{ name: 'Nordria', x: 200, y: 40, box: [120, 0, 300, 80], troops: 300000, gold: 20000000, build: [[UT.CITY, 170, 40, 6], [UT.FACTORY, 200, 52, 10]] }, { name: 'Sudania', x: 200, y: 120, box: [120, 80, 300, 160], troops: 300000, build: [[UT.CITY, 200, 120, 6]] }],
      allow: ALL, quest: none, cam: [170, 78, 5],
      events: [[1, function (Q) { const g = Q.g; g.makePeace(Q.me, Q.foe[0]); g.makePeace(Q.me, Q.foe[1]); g.declareWar(Q.foe[1], Q.foe[0]); }]],
      loop: [4, 12, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], e = Q.foe[1]; if (!f.alive || !e.alive) return; f.troops = e.troops = 300000; p.gold = Math.max(p.gold, 9e8);
        if (!g.deals.some(function (d) { return d.good === 'oel' && d.b === p.id; })) g.exec(p.id, { k: 'send', p: f.id, g: 'gold', r: Math.min(1, 1.05 * g.helpNeed(f) / p.gold) });
        Q.push(e, f, 0.1, 200, 78);
      }]
    },
    {
      n: 368, date: '31.12.2026', title: 'Rework: Hafen, Hangar und Krieg neu', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Klick auf den Flugplatz: Oben siehst du, welches Flugzeug gerade wo ist und was es bombardiert, darunter, was bereitsteht. «Ziel wählen», und auf der Karte sind alle Ziele in Reichweite markiert. Kaufen kannst du dort oder im Hangar (oben in der Leiste). Im Fenster «Krieg» schickst du Flugzeuge an die Front. Im Hafen stehen die Schiffe, die da liegen, mit einem Knopf zum Umrüsten, und die neuen Schiffe zum Bauen.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[3.5, 150, 30, 6], [UT.CITY, 110, 24, 10], [UT.PORT, 130, 43, 8], [UT.FACTORY, 180, 30, 12]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[UT.CITY, 200, 168, 12], [UT.PORT, 170, 157, 8], [UT.FACTORY, 110, 164, 20], [UT.FACTORY, 150, 170, 20]] }],
      allow: ALL, quest: none, cam: [150, 92, 5.2],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me; p.tech = {}; for (const k of ['Ljaeger2', 'Ljaeger3', 'Lbomber1', 'Ltarnb1', 'Lcas1', 'Lzerst2']) if (G.TECH_BY[k]) g.techDone(p, k); g.declareWar(p, Q.foe[0]);
        for (const x of [126, 134]) { const u = Q.ship(p, x, 47, 0); u.mk = 1; } Q.ship(Q.foe[0], 160, 128, 0);
      }]],
      loop: [2, 20, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.find(function (u) { return G.isField(u); }), at = function (x, y) { return y * g.W + x; }; if (!F) return; const a = g.hangar(F);
        for (const q of [p, f]) { q.gold = 5e9; q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; for (const u of q.units) if (u.type === UT.FACTORY) { u.level = Math.max(u.level, 20); u.repLv = 0; } }
        if (!(F.airOut > 0)) { a[UT.FIGHTER] = 4; a[UT.BOMBER] = 2; a[UT.STEALTH] = 1; F.amk = { [UT.FIGHTER]: 3, [UT.BOMBER]: 1, [UT.STEALTH]: 1 }; g.setPost(p, F, at(175, 80)); g.launchPlane(p, UT.BOMBER, F, at(110, 164), 0); g.launchPlane(p, UT.STEALTH, F, at(150, 170), 0); }
      }]
    },
    {
      n: 367, date: '31.12.2026', title: 'Rework: Jets und Schiffe neu', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Ein Jet-Paar auf Patrouille ist eine Flugabwehr, die fliegt: Was in den Kreis seines Radars kommt, wird beschossen, gegen feindliche Jets gibt es einen Luftkampf. Schiffe und Küste greifen Jets von weit weg an und drehen um, und jedes Flugzeug kannst du umkehren lassen (anklicken). Mit «Langes Deck» passen auch B-2 und B-21 auf den Träger. Ein Zerstörer sieht jetzt viel weiter, als er schiesst, und wehrt sich zuerst gegen den, der ihn angreift. Klick mit rechts auf ein Schiff: Da wählst du, worauf es geht, und rüstest es um. Ein U-Boot hört man nur nah, liegt es still, noch näher.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[3.5, 150, 26, 8], [UT.CITY, 110, 24, 10], [UT.PORT, 120, 43, 8], [UT.FACTORY, 180, 30, 12]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[3.5, 150, 174, 8], [UT.CITY, 200, 176, 8], [UT.PORT, 170, 157, 8], [UT.FACTORY, 110, 164, 15]] }],
      allow: ALL, quest: none, cam: [150, 92, 5.2],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.tech = {}; q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; } for (const k of ['Ljaeger2', 'Ljaeger3', 'Ltarnb1', 'Ltarnb2', 'Ltraeger1', 'Ldeck1', 'Luboot1']) g.techDone(p, k); for (const k of ['Ljaeger2', 'Lbomber1']) g.techDone(f, k); g.declareWar(f, p);
        const cv = Q.ship(p, 118, 74, 3); g.hangar(cv)[UT.STEALTH] = 1; cv.amk = { [UT.STEALTH]: 2 }; Q.ship(p, 176, 82, 0); Q.ship(p, 200, 92, 2);
      }]],
      loop: [3, 15, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.find(function (u) { return G.isField(u) && u.type === UT.SILO; }), E = f.units.find(G.isField), cv = p.units.find(function (u) { return u.type === UT.WARSHIP && u.cls === 3; }), at = function (x, y) { return y * g.W + x; }; if (!F || !E) return;
        for (const q of [p, f]) { q.gold = 5e9; q.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; for (const u of q.units) if (u.type === UT.WARSHIP) u.hp = Math.max(u.hp, g.shipFull(u) * 0.8); else if (u.type === UT.FACTORY || u.type === UT.CITY) { u.level = Math.max(u.level, 15); u.repLv = 0; } }
        if (!(F.post >= 0)) { g.hangar(F)[UT.FIGHTER] = 4; F.amk = { [UT.FIGHTER]: 3 }; g.setPost(p, F, at(150, 72)); }
        if (!f.units.some(function (u) { return u.type === UT.WARSHIP; })) Q.ship(f, 184, 114, 0);
        const h = g.hangar(E), house = p.units.find(function (u) { return u.type === UT.FACTORY; });
        if (k % 2) { h[UT.FIGHTER] = 4; E.amk = { [UT.FIGHTER]: 2, [UT.BOMBER]: 1 }; if (house) for (let i = 0; i < 2; i++) g.raid(f, E, house, i); } else { h[UT.BOMBER] = 2; E.amk = { [UT.BOMBER]: 1 }; for (let i = 0; i < 2; i++) { const u = g.launchPlane(f, UT.BOMBER, E, at(150, 26), 0); if (u) u.delay = i * 14; } }
        if (cv && k % 3 === 1 && g.hangar(cv)[UT.STEALTH] > 0) g.exec(p.id, { k: 'build', u: UT.STEALTH, t: at(110, 164), s: cv.id });
      }]
    },
    {
      n: 366, date: '31.12.2026', title: 'Rework: Bomben zerstören, und du siehst es vorher', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Jede Waffe nimmt eine feste Zahl Stufen: ein Marschflugkörper 4 bis 13, ein Jet 5 bis 12, ein Bomber 8 bis 26, ein Tarnbomber 10 bis 31. Zielst du, steht da «Fabrik Stufe 20 → 5» und wie sicher es durchkommt. Atombombe, Wasserstoffbombe und MIRV löschen alles in ihrem Kreis aus, auch Städte. Gegen Truppen gibt es eine einzige Waffe: die Frontrakete aus dem Silo, in vier Stufen. Klick mit rechts auf ein feindliches Gebäude: Da stehen alle Waffen, die es erreichen.',
      map: { w: 300, h: 160, seed: 981, shapes: [rect(4, 4, 296, 156)] },
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 900000, gold: 5000000000, build: [[UT.CITY, 60, 80, 12], [3.5, 100, 60, 8], [UT.SILO, 110, 90, 8]] },
      foes: [{ name: 'Ostland', x: 230, y: 80, box: [150, 0, 300, 160], troops: 900000, gold: 900000000, flag: 'fr', build: [[UT.CITY, 270, 80, 14], [UT.FACTORY, 196, 60, 20], [UT.CITY, 205, 120, 9], [UT.FACTORY, 214, 126, 12]] }],
      allow: ALL, quest: none, cam: [170, 84, 5.6],
      events: [[1, function (Q) { const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.tech = {}; q.st = { oel: 5e7, stahl: 5e7, elek: 5e7 }; } for (const k of ['Lbomber1', 'Lbomber2', 'Lbomber3', 'Lcruise1', 'Lcruise2', 'Lsrbm1', 'Lsrbm2', 'Latom1', 'Latom2']) g.techDone(p, k); g.declareWar(f, p); }]],
      loop: [3, 14, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.find(G.isField), S = p.units.find(function (u) { return u.type === UT.SILO && !u.cls; }), at = function (x, y) { return y * g.W + x; }; if (!F || !S) return;
        p.gold = 5e10; f.troops = Math.max(f.troops, 700000); p.troops = Math.max(p.troops, 600000); for (const q of [p, f]) q.st = { oel: 5e7, stahl: 5e7, elek: 5e7 };
        if (k % 4 === 0) for (const e of [[UT.FACTORY, 196, 60, 20], [UT.CITY, 205, 120, 9], [UT.FACTORY, 214, 126, 12]]) { const t = at(e[1], e[2]), u = f.units.find(function (v) { return v.active && v.type === e[0] && v.x === e[1] && v.y === e[2]; }); if (g.owner[t] !== f.id) g.conquer(f, t); g.fallout[t] = 0; if (u) { u.level = e[3]; u.repLv = 0; } else g.levelPlace(f, e[0], e[1], e[2], e[3]); }
        if (!f.out.some(function (a) { return a.active && a.tid === p.id; })) g.attack(f, p.id, 300000, -1, -1, 0);
        for (let i = 0; i < S.ready.length; i++) S.ready[i] = 0;
        if (k % 4 === 0) { g.hangar(F)[UT.BOMBER] = 1; F.amk = { [UT.BOMBER]: 3 }; g.exec(p.id, { k: 'build', u: UT.BOMBER, t: at(196, 60) }); } else if (k % 4 === 2) g.exec(p.id, { k: 'build', u: UT.ATOM, t: at(208, 122), s: S.id }); else g.exec(p.id, { k: 'build', u: UT.SRBM, t: at(152, 90) });
      }]
    },
    {
      n: 365, date: '31.12.2026', title: 'Rework: Flugabwehr wie in echt', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Eine Regel für alles: Was in den Kreis einer Flugabwehr fliegt, bekommt genau einen Versuch, und die Zahl, die du siehst, ist die Chance. Drei nebeneinander schützen darum einen Ort gut, eine allein nicht, und die Kreise sind klein: Schütz, was wichtig ist. Tarnbomber kommen tief im Land meist durch, ein Radar daneben hilft dagegen. An der Front schiessen auch Soldaten, dort nützt Tarnung nichts. Tippe ein Gebäude an, da steht «Schutz hier». Links wachen drei, rechts eine. Kommen viele, ist das Magazin bald leer.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[UT.CITY, 80, 24, 20], [UT.SAM, 72, 32, 8], [UT.SAM, 80, 36, 8], [UT.SAM, 88, 32, 8], [4.7, 80, 16, 1], [UT.CITY, 220, 24, 20], [UT.SAM, 220, 34, 2]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 5000000000, build: [[3.5, 80, 172, 20], [3.5, 220, 172, 20], [UT.SILO, 140, 170, 10], [UT.SILO, 160, 170, 10]] }],
      allow: ALL, quest: none, cam: [150, 76, 4.4],
      events: [[1, function (Q) { const g = Q.g; Q.me.tech = {}; Q.foe[0].tech = {}; g.techDone(Q.me, 'Lradar1'); for (const k of ['Lbomber1', 'Lcruise1', 'Ltarnb1', 'Ltarnb2']) g.techDone(Q.foe[0], k); g.declareWar(Q.foe[0], Q.me); }]],
      loop: [3, 16, function (Q, k) {
        const g = Q.g, p = Q.foe[0]; p.gold = 5e9; p.st = { oel: 5e7, stahl: 5e7, elek: 5e7 }; Q.me.gold = Math.max(Q.me.gold, 5e8); for (const u of Q.me.units) if (u.type === UT.CITY) { u.level = 20; u.repLv = 0; }
        for (const x of [80, 220]) {
          const f = p.units.find(function (u) { return G.isField(u) && u.x === x; }), s = p.units.find(function (u) { return u.type === UT.SILO && !u.cls && (u.x < 150) === (x < 150); }), t = 24 * g.W + x; if (!f || !s) continue;
          const e = [[UT.CRUISE, 4], [UT.BOMBER, 2], [UT.STEALTH, 1], [UT.CRUISE, 12]][k % 4];
          for (let i = 0; i < e[1]; i++) { let u; if (e[0] === UT.CRUISE) u = g.launch(p, UT.CRUISE, s, t); else { const m = e[0] === UT.STEALTH ? 2 : 1; g.hangar(f)[e[0]] = (f.air[e[0]] | 0) + 1; f.amk = { [e[0]]: m }; u = G.withModel(m, function () { return g.launchPlane(p, e[0], f, t, 0); }); } if (u) u.delay = i * 5; }
        }
      }]
    },
    {
      n: 364, date: '31.12.2026', title: 'Rework: Rechtsklick zeigt nur, was dort geht', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Klick mit rechts auf Selvia, deinen Verbündeten: Geld, Truppen und Waffen schickst du mit einem Klick, sonst steht da nichts. Bei Gegnern stehen Angriff und Boot. Gebaut wird nur noch mit der Leiste unten. Zum Ausbauen klickst du auf ein Gebäude, ungefähr reicht, auch von weit weg und beim Stapeln. Halte die Leertaste: Du siehst Gelände, ein Raster von A1 an, alle Gebäude und wer Freund und wer Feind ist. Pause ist auf P.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 400000, gold: 900000000, build: [[UT.CITY, 80, 60, 14], [UT.CITY, 60, 110, 10], [UT.FACTORY, 40, 80, 8], [3.5, 104, 84, 8], [UT.SAM, 84, 76, 5]] },
      foes: [{ name: 'Selvia', x: 210, y: 40, box: [149, 0, 300, 74], troops: 200000, gold: 60000000, build: [[UT.CITY, 220, 40, 10], [UT.PORT, 200, 20, 4]] }, { name: 'Varnholm', x: 220, y: 110, box: [149, 74, 300, 180], troops: 300000, gold: 60000000, build: [[UT.CITY, 220, 110, 14], [UT.SILO, 250, 120, 4]] }],
      allow: ALL, quest: none, cam: [146, 78, 4.4],
      events: [[1, function (Q) { const g = Q.g, p = Q.me; for (const q of [p].concat(Q.foe)) q.st = { oel: 4e7, stahl: 5e6, elek: 5e6 }; g.makeAlliance(p, Q.foe[0]); g.declareWar(p, Q.foe[1]); const a = p.units.find(G.isField); if (a) { g.putPlane(a, UT.FIGHTER, 1); g.putPlane(a, UT.FIGHTER, 1); } }]]
    },
    {
      n: 363, date: '31.12.2026', title: 'Rework: Keile gehen wieder, weniger Knöpfe', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'In echten Partien liess sich kein Keil mehr zeichnen, das ist behoben: zieh mit rechts von deinem Land in das von Varnholm und drück «Angreifen». Knöpfe in den Fenstern gehen auch, während die Zahlen laufen, und Gold und Preise laufen in jedem offenen Fenster mit. «+5 Stufen» zeigt, auf welche Stufe du kommst. Weg sind: Aufklärungsflugzeug, Luftbrücke, die «Wege» in der Forschung und alle Listen «Was hilft gegen was».',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 900000, gold: 900000000, build: [[UT.CITY, 80, 60, 14], [UT.CITY, 60, 110, 10], [UT.CITY, 120, 76, 8]] },
      foes: [{ name: 'Varnholm', x: 220, y: 80, box: [149, 0, 300, 180], troops: 300000, gold: 60000000, build: [[UT.CITY, 220, 80, 14], [UT.CITY, 250, 50, 8]] }],
      allow: ALL, quest: none, cam: [146, 78, 5],
      events: [[1, function (Q) { const g = Q.g; for (const q of [Q.me, Q.foe[0]]) q.st = { oel: 4e7, stahl: 5e6, elek: 5e6 }; g.declareWar(Q.me, Q.foe[0]); }]],
      loop: [2, 40, function (Q) { const g = Q.g, p = Q.me, f = Q.foe[0]; p.troops = Math.max(p.troops, 700000); f.troops = Math.max(f.troops, 250000); if (!p.out.length) g.exec(p.id, { k: 'strike', t: 78 * g.W + 190, r: 0.25, w: 2, s: 78 * g.W + 140 }); }]
    },
    {
      n: 362, date: '31.12.2026', title: 'Rework: Warthogs selber an die Front schicken', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Die A-10 Warthog steht jetzt bei den Flugzeugen. Kauf sie am Flugplatz und klick auf eine Stelle an der Front: Zwei kreisen dort 45 Sekunden und treffen Truppen und Gräben im Kreis. Sie fliegen tief und langsam. Eine Flugabwehrkanone in der Nähe schiesst sie ab, das siehst du auch. Sie sind teuer, man erforscht sie einmal. Jets und Warthogs kosten pro Einsatz nur noch Öl, und im Hangar steht, wie viel Öl ein Flugzeug pro Minute braucht.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 700000, gold: 900000000, build: [[UT.CITY, 80, 60, 14], [UT.CITY, 60, 110, 10], [UT.FACTORY, 40, 80, 8], [3.5, 104, 84, 8]] },
      foes: [{ name: 'Varnholm', x: 220, y: 80, box: [149, 0, 300, 180], troops: 700000, gold: 60000000, build: [[UT.CITY, 220, 80, 14], [UT.CITY, 250, 50, 8], [UT.FACTORY, 240, 110, 6]] }],
      allow: ALL, quest: none, cam: [146, 78, 7],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], l = []; for (const q of [p, f]) { q.tech = {}; q.st = { oel: 4e7, stahl: 5e6, elek: 5e6 }; } g.techDone(p, 'Lerdk1'); g.techDone(f, 'Lwehr1'); g.techDone(f, 'Lkanone1');
        for (let i = 0; i < 15; i++) l.push((12 + i) * 75 + 39); g.trench(f, l); f.tank = 12; g.declareWar(p, f);
      }]],
      loop: [2, 58, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], a = p.units.find(G.isField); if (!a) return; p.st.oel = 4e7; f.tank = 12; f.troops = Math.max(f.troops, 700000); p.troops = Math.max(p.troops, 700000); g.hangar(a)[UT.CAS] = 4;
        if (!f.out.length) g.attack(f, p.id, f.troops * 0.3, -1, 80 * g.W + 118, 2, 80 * g.W + 151);
        g.build(p, UT.CAS, 80 * g.W + 150, 0);
        if (g.ticks > 500 && !f.units.some(function (u) { return u.type === UT.SAM; })) { const u = g.build(f, UT.SAM, 84 * g.W + 154, 3); if (u) u.built = true; }
      }]
    },
    {
      n: 361, date: '30.12.2026', title: 'Rework: Am Schluss wird es gross', lang: true, rework: true, pixel: true, eco: true, fog: false, mat: false,
      text: 'Sind die Länder reich, etwa ab Minute 40, beginnt die Schlussphase, und es kommt eine Meldung. Ab dann sind Atombomben, Träger und neue Modelle von Schiffen und Flugzeugen viel billiger, vorher kosten sie so viel wie bisher. Gebäude werden weiter mit jeder Stufe teurer. Zum Sieg braucht es immer weniger Land, in 30 Minuten sinkt es von 25 auf 8 %. Späte Forschung geht schneller, und andere Länder brauchen für Atombomben jetzt auch die Forschung. Hier: vier Träger mit Begleitung, und alle 20 Sekunden fällt eine Bombe.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 20000000000, build: [[UT.CITY, 100, 24, 14], [UT.PORT, 150, 45, 10], [UT.SILO, 190, 30, 8], [UT.FACTORY, 60, 26, 10]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 110, 170, 14], [UT.CITY, 200, 176, 12], [UT.PORT, 160, 157, 6]] }],
      allow: ALL, quest: none, cam: [150, 90, 5],
      events: [[0, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; g.eraN = 100; for (const q of [p, f]) q.st = { oel: 3e7, stahl: 0, elek: 0 };
        g.declareWar(p, f); g.declareWar(f, p);
        for (const e of [[90, 82, 3], [130, 76, 3], [170, 76, 3], [210, 82, 3], [110, 96, 0], [150, 94, 0], [190, 96, 1]]) Q.ship(p, e[0], e[1], e[2]);
      }]],
      loop: [3, 20, function (Q, k) {
        const p = Q.me, f = Q.foe[0]; p.st.oel = 3e7;
        for (const u of f.units.concat(p.units)) if (u.type <= UT.CLOAK && u.built && u.level < 8) u.level = 8;
        Q.fire(p, k % 2 ? UT.HYDRO : UT.ATOM, k % 2 ? 200 : 110, k % 2 ? 180 : 174);
      }]
    },
    {
      n: 360, date: '30.12.2026', title: 'Rework: Keine Panzer mehr, Flugzeuge fliegen weiter', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Panzer gibt es nicht mehr: Im Fenster «Armee» kann man keine kaufen, Fabriken bauen keine, und auch die Nationen haben keine. Alle Flugzeuge, Jäger, Bomber, Tarnflugzeuge und die vom Träger, fliegen 30 % weiter. Der Kreis um deinen Flugplatz zeigt es. Und U-Boote mit der Forschung «Atom-U-Boot» schiessen auch Wasserstoffbomben, sobald du sie erforscht hast.',
      map: { w: 300, h: 200, seed: 1009, rough: 5, shapes: [rect(10, 10, 290, 190)] },
      me: { x: 80, y: 100, box: [0, 0, 150, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 80, 100, 10], [UT.FACTORY, 100, 120, 6], [3.5, 70, 80, 4]] },
      foes: [{ name: 'Nordland', x: 220, y: 100, box: [150, 0, 300, 200], troops: 200000, build: [[UT.CITY, 220, 100, 6]] }],
      allow: ALL, quest: none, cam: [90, 100, 4]
    },
    {
      n: 359, date: '30.12.2026', title: 'Rework: Du siehst, wohin deine Flugzeuge fliegen', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Jedes Flugzeug zeigt jetzt seinen Weg. Hellblau gestrichelt: deine fliegen zum Ziel. Dort ist ein Fadenkreuz, daneben steht, wie viele kommen, welche es sind und in wie vielen Sekunden sie da sind. Punkte: sie fliegen nach Hause. Rot: ein Gegner kommt zu dir, sobald du ihn siehst. Fliegen mehrere zum gleichen Ziel, teilen sie sich eine Linie. Hier greifen Bomber und Jets die Südküste an, und die Südküste schickt Bomber zurück.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 900000, gold: 5000000000, build: [[3.5, 100, 24, 8], [3.5, 200, 24, 8], [UT.CITY, 160, 22, 12]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 900000, gold: 5000000000, build: [[UT.CITY, 140, 172, 20], [UT.PORT, 210, 157, 20], [3.5, 80, 176, 8]] }],
      allow: ALL, quest: none, cam: [150, 96, 5],
      events: [[1, function (Q) { const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.tech = {}; q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; for (const k of ['Lbomber1', 'Ljaeger2', 'Ljaeger3']) g.techDone(q, k); } g.declareWar(p, f); }]],
      loop: [3, 5, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.filter(G.isField), E = f.units.find(G.isField); for (const q of [p, f]) { q.gold = 5e9; q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; q.troops = 900000; }
        const go = function (q, s, type, x, y) { g.hangar(s)[type] = Math.max(g.hangar(s)[type] | 0, 2); g.exec(q.id, { k: 'build', u: type, t: g.levelTile(x, y), s: s.id }); };
        if (F.length < 2) return; if (k % 3 === 1) { go(p, F[0], UT.BOMBER, 140, 172); go(p, F[0], UT.BOMBER, 140, 172); } else if (k % 3 === 2) { const c = f.units.find(function (u) { return u.type === UT.PORT; }); if (c) go(p, F[1], UT.FIGHTER, c.x * 300 / g.W, c.y * 200 / g.H); } else if (E) for (let i = 0; i < 2; i++) { g.hangar(E)[UT.BOMBER] = 2; g.launchPlane(f, UT.BOMBER, E, g.levelTile(160, 22), 0); }
      }]
    },
    {
      n: 358, date: '30.12.2026', title: 'Rework: Keine Forschung mehr für Panzer', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Im Forschungsbaum unter «Land» gibt es die Linie «Panzer» (Patton bis Abrams X) nicht mehr. Panzer kaufst du weiter im Fenster «Armee» oder baust sie in einer Fabrik, sie sind alle das Modell vom Start, der Sherman. Umrüsten fällt damit weg. Gegen Panzer helfen weiter Erdkampf (A-10) und Geschütze.',
      map: { w: 300, h: 200, seed: 1008, rough: 5, shapes: [rect(10, 10, 290, 190)] },
      me: { x: 80, y: 100, box: [0, 0, 150, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 80, 100, 10], [UT.FACTORY, 100, 120, 6]] },
      foes: [{ name: 'Nordland', x: 220, y: 100, box: [150, 0, 300, 200], troops: 200000, build: [[UT.CITY, 220, 100, 6]] }],
      allow: ALL, quest: none, cam: [90, 105, 5]
    },
    {
      n: 357, date: '30.12.2026', title: 'Rework: Handeln, jetzt auch von dir aus', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false, mat: true,
      text: 'Oben in der Mitte steht, was du hast und was pro Minute dazukommt oder fehlt. Tippe auf ein Gut oder auf «Verträge»: Da siehst du, wer es verkauft und wer es braucht, und schickst selbst eine Anfrage, kaufen oder verkaufen. Nach ein paar Sekunden kommt die Antwort, bei Nein mit dem Grund. Der Frachter fährt wirklich: Wird er gekapert, ist die Ladung weg. Den Hafen blockieren gibt es nicht mehr, Seewege sperren schon. Chips haben ihre eigene Seite und sind so selten wie Öl: Hier liegen Stahl und Gold nebeneinander, ein guter Ort dafür.',
      map: STRAIT, sites: [[70, 22, 'eisen', 3], [96, 22, 'gold', 3], [230, 178, 'oel', 3]],
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 900000000, build: [[UT.CITY, 120, 22, 10], [UT.FACTORY, 72, 26, 8], [UT.PORT, 150, 43, 8]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 152, 300, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 200, 178, 8], [UT.FACTORY, 228, 174, 10], [UT.PORT, 150, 157, 8]] }],
      allow: ALL, quest: none, cam: [160, 92, 5],
      events: [[1, function (Q) { const f = Q.foe[0]; f.type = G.PT.NATION; Q.me.war = {}; f.war = {}; for (const p of [Q.me, f]) { p.st = { oel: 2e6, stahl: 2e6, elek: 0 }; if (p.embargo) p.embargo.clear(); if (p.rel) p.rel.clear(); } }]],
      loop: [4, 6, function (Q) { const g = Q.g, p = Q.me, f = Q.foe[0]; f.st.oel = 5e7; if (!g.deals.length) g.exec(p.id, { k: 'deal', p: f.id, g: 'oel', sell: 0 }); }]
    },
    {
      n: 356, date: '30.12.2026', title: 'Rework: Mehr Platz auf kleinen Inseln', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Kleine Inseln wie Malta, Guam, Wake, Ascension oder die Azoren sind auf der Erde grösser und haben eine natürliche Küste. Auf jeder ist Platz für Flugplatz, Hafen, Flugabwehr und mehr. Dazu kommen achtzehn neue an den Seewegen, zum Beispiel Galápagos, Palau, Sokotra, die Malediven und Jan Mayen. Hier sind drei davon nachgebaut.',
      map: { w: 300, h: 200, seed: 1007, rough: 5, shapes: [rect(0, 0, 300, 40)].concat(ISLE(90, 100, 12), ISLE(150, 130, 12), ISLE(214, 100, 14)) },
      me: { x: 150, y: 15, box: [0, 0, 300, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 150, 18, 10], [3.5, 90, 101, 3], [UT.PORT, 159, 119, 4], [UT.SAM, 144, 134, 4], [3.5, 216, 100, 3], [UT.SILO, 206, 104, 2]] },
      foes: [{ name: 'Nordland', x: 40, y: 15, box: [0, 0, 60, 40], troops: 200000, build: [[UT.CITY, 30, 18, 5]] }],
      allow: ALL, quest: none, cam: [150, 105, 7]
    },
    {
      n: 355, date: '30.12.2026', title: 'Rework: Jets auf Träger, und bessere Raketen gegen Schiffe', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Liegt ein Träger in Reichweite, kannst du Jets vom Flugplatz dorthin verlegen: Träger antippen und «Jet herholen», oder im Hangar «Verlegen». Fährt er weiter, fliegen sie ihm nach. In seinem Fenster steht, was auf dem Deck ist. Von dort greifen Jets Schiffe an: feindliches Schiff antippen, «Jäger schicken». Die neue Forschung «Seezielraketen» macht das in drei Stufen stärker, die Harpoon fliegt knapp über dem Wasser. Jeder Jet wirft auch ohne Forschung Gleitbomben auf Gebäude.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[3.5, 110, 30, 8], [UT.CITY, 160, 22, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 900000000, build: [[UT.CITY, 150, 172, 10], [UT.PORT, 230, 157, 6]] }],
      allow: ALL, quest: none, cam: [150, 84, 5.5],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.tech = {}; q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; } for (const k of ['Ljaeger2', 'Ljaeger3', 'Lasm1', 'Lasm2', 'Ltraeger1']) g.techDone(p, k); g.declareWar(p, f);
        const c = Q.ship(p, 120, 74, 3); c.hp = g.shipFull(c); Q.car = c.id; const F = p.units.find(function (u) { return u.type === UT.SILO; }); for (let i = 0; i < 4; i++) g.putPlane(F, UT.FIGHTER, 3);
      }]],
      loop: [3, 7, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], c = p.units.find(function (u) { return u.id === Q.car; }), F = p.units.find(function (u) { return u.type === UT.SILO; }); if (!c || !F) return; p.gold = 9e8; p.st = { oel: 5e6, stahl: 5e6, elek: 5e6 };
        if (k % 4 === 0) { while (g.planesAt(F, UT.FIGHTER)[3] < 4) g.putPlane(F, UT.FIGHTER, 3); g.hangar(c)[UT.FIGHTER] = 0; c.amk = {}; g.exec(p.id, { k: 'pmove', s: F.id, u: UT.FIGHTER, m: 3, n: 2, to: c.id }); g.exec(p.id, { k: 'ship', s: c.id, t: g.levelTile((k >> 2) % 2 ? 120 : 180, 78) }); }
        else if (k % 4 === 2) { let t = f.units.find(function (u) { return u.type === UT.WARSHIP; }); if (!t) { t = Q.ship(f, 200, 128, 1); t.hp = g.shipFull(t); } if (c.air && c.air[UT.FIGHTER] > 0) g.exec(p.id, { k: 'build', u: UT.FIGHTER, t: Math.round(t.y) * g.W + Math.round(t.x), s: c.id }); }
      }]
    },
    {
      n: 350, date: '30.12.2026', title: 'Rework: Zwei Zerstörer, schnellere Schiffe, Atom-U-Boote', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Es gibt genau zwei Zerstörer: den normalen mit Geschütz und Raketen und den Flugabwehr-Zerstörer, der den Himmel frei hält und zur Not mit Maschinengewehren schiesst. Einzeln umstellen musst du nichts mehr. Alle Schiffe sind billiger und schneller, Träger und U-Boote am meisten, und ein Hafen hat mehr Liegeplätze. Ist die Atomrakete für U-Boote erforscht, hat jedes neue U-Boot sie an Bord und kostet mehr. Ein altes muss dafür einmal in den Hafen.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.PORT, 150, 43, 12], [UT.CITY, 110, 24, 10]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, build: [[UT.CITY, 120, 170, 10]] }],
      allow: ALL, quest: none, cam: [150, 88, 7],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me; p.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; p.tech = {}; for (const k of ['Lzerst2', 'Laegis1', 'Lujagd1', 'Luboot1', 'Lubk1', 'Lubatom1', 'Ltraeger1']) g.techDone(p, k);
        const l = []; for (const e of [[120, 80, 0, ''], [140, 84, 0, 'luft'], [160, 80, 1, ''], [180, 84, 2, ''], [196, 80, 3, ''], [176, 100, 2, '']]) { const u = Q.ship(p, e[0], e[1], e[2]); u.fit = e[3]; if (e[2] === 2) u.wp = l.length === 5 ? 0 : 3; u.hp = g.shipFull(u); l.push(u.id); } Q.fl = l;
      }]],
      loop: [4, 14, function (Q, k) { const g = Q.g, p = Q.me; if (!Q.fl) return; for (let i = 0; i < 5; i++) g.exec(p.id, { k: 'ship', s: Q.fl[i], t: g.levelTile((k % 2 ? 110 : 90) + i * 20, k % 2 ? 80 : 126) }); if (k % 6 === 1) g.exec(p.id, { k: 'refit', s: Q.fl[5], u: 0 }); if (k % 6 === 0 && k) { const u = p.units.find(function (v) { return v.id === Q.fl[5]; }); if (u) { u.wp = 0; g.exec(p.id, { k: 'ship', s: u.id, t: g.levelTile(176, 100) }); } } }]
    },
    {
      n: 349, date: '29.12.2026', title: 'Rework: Gräben von nah, wie sie gegraben sind', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Wenn du nah heranzoomst, ist ein Graben kein Zeichen mehr, sondern ein richtiger Graben: die aufgeworfene Erde auf beiden Seiten, der Graben selbst mit der Wand in der Sonne und dem Boden, Schützennischen im Zickzack und ganz nah die Laufbretter. Ein Graben im Bau zeigt erst Erdhaufen. Von weit weg bleibt die Linie wie bisher. Zoom hinaus und wieder hinein.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 900000, gold: 90000000, build: [[UT.CITY, 80, 80, 14], [UT.CITY, 120, 50, 10]] },
      foes: [{ name: 'Varnholm', x: 220, y: 80, box: [149, 0, 300, 180], troops: 700000, gold: 60000000, build: [[UT.CITY, 200, 80, 14], [UT.CITY, 250, 50, 8]] }],
      allow: ALL, quest: none, cam: [146, 70, 28],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], w = 75, l = [], m = [], n = [];
        for (let i = 0; i < 15; i++) { l.push((12 + i) * w + 39 + (i > 4 && i < 10 ? 1 : 0)); m.push((13 + i) * w + 35 - (i > 8 ? 1 : 0)); }
        for (let i = 0; i < 6; i++) n.push((18 + i) * w + 33);
        g.trench(f, l); g.trench(p, m); for (const q of [p, f]) if (q.gr) for (let i = 1; i < q.gr.length; i += 3) q.gr[i] -= 400;   // (dug long ago)
        g.trench(p, n);   // and one being dug
      }]]
    },
    {
      n: 348, date: '29.12.2026', title: 'Rework: Eine bombardierte Stadt repariert sich', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Bomber, Jäger und Marschflugkörper nehmen einer Stadt Stufen weg. (Seit dem 2.1. ist sie weg, wenn keine mehr da sind.) Für jede verlorene Stufe sterben Menschen, das kostet dich Truppen. Danach repariert sich die Stadt von selbst, Stufe um Stufe, und das kostet Gold. Wer lieber selbst klickt, schaltet unter «Handel», «Zu Hause» das Reparieren von selbst aus.',
      map: { w: 300, h: 180, seed: 1004, rough: 3, shapes: [rect(8, 8, 292, 172)] },
      me: { x: 80, y: 90, box: [0, 0, 160, 180], troops: 600000, gold: 900000000, build: [[UT.CITY, 90, 90, 8], [UT.CITY, 60, 50, 4]] },
      foes: [{ name: 'Varnholm', x: 230, y: 90, box: [160, 0, 300, 180], troops: 500000, gold: 60000000, build: [[UT.CITY, 230, 90, 8]] }],
      allow: ALL, quest: none, cam: [90, 90, 10],
      events: [[3, function (Q) { const g = Q.g, c = Q.me.units.find((u) => u.type === UT.CITY && u.level === 8); g.declareWar(Q.foe[0], Q.me); if (c) g.structHitBy(c, Q.foe[0], 0.8); }]],
      loop: [40, 45, function (Q) { const g = Q.g, c = Q.me.units.find((u) => u.type === UT.CITY && u.x === 90); if (c && !c.repLv && c.level >= 8) g.structHitBy(c, Q.foe[0], 0.8); }]
    },
    {
      n: 347, date: '29.12.2026', title: 'Rework: Dreimal so viel Geld, Krieg zehnmal teurer, zwei neue Optionen', lang: true, rework: true, pixel: true, eco: true, fog: false, mat: false, supply: false,
      text: 'Städte, Fabriken, Häfen, Flugplätze und das Grundeinkommen bringen dreimal so viel Gold wie bisher, die Preise bleiben gleich. Dafür kosten Truppen im Krieg zehnmal so viel: Ein Angriff will gut überlegt sein. Ein gekaufter Jet kostet pro Einsatz nur noch 10 Gold für seine Raketen statt 30. Neu auf der Startseite unter «Optionen»: «Technik als Material» (aus: nichts braucht Technik, nur Gold) und «Versorgung der Front» (aus: ein Angriff wird ohne Gleise und Städte in der Nähe nicht schwächer). Beide sind zuerst aus, wie in dieser Szene.',
      map: { w: 300, h: 180, seed: 1005, rough: 3, shapes: [rect(8, 8, 292, 172)] },
      me: { x: 80, y: 90, box: [0, 0, 150, 180], troops: 700000, gold: 300000000, build: [[UT.CITY, 80, 90, 6], [UT.FACTORY, 60, 60, 4], [UT.CITY, 110, 130, 4]] },
      foes: [{ name: 'Varnholm', x: 220, y: 90, box: [150, 0, 300, 180], troops: 400000, gold: 60000000, build: [[UT.CITY, 220, 90, 6]] }],
      allow: ALL, quest: none, cam: [150, 90, 3.2],
      events: [[2, function (Q) { const g = Q.g, p = Q.me; p.st = { oel: 5e6, stahl: 0, elek: 0 }; g.attack(p, Q.foe[0].id, p.troops * 0.3, -1); }]]
    },
    {
      n: 346, date: '29.12.2026', title: 'Rework: Häfen handeln doppelt so weit', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Die Handelsschiffe eines Hafens fahren jetzt doppelt so weit wie bisher, auf jeder Stufe: Stufe 1 so weit wie früher Stufe 3, und mit jeder Stufe weiter bis zum Vierfachen ab Stufe 7. So erreichst du mehr Partner für Handel und Verträge übers Meer. Wähle den Hafen: Der Kreis zeigt, wie weit er reicht.',
      map: { w: 420, h: 170, seed: 992, shapes: [rect(8, 8, 412, 90)] },
      me: { x: 60, y: 45, box: [0, 0, 160, 170], troops: 300000, gold: 50000000, build: [[UT.CITY, 60, 40, 2], [UT.PORT, 120, 89, 2]] },
      foes: [{ name: 'Seeland', x: 330, y: 45, box: [160, 0, 420, 170], troops: 300000, build: [[UT.CITY, 330, 40, 3], [UT.PORT, 218, 89, 2]] }],
      allow: ALL, quest: none, cam: [180, 80, 3.4], lock: true
    },
    {
      n: 345, date: '29.12.2026', title: 'Rework: Zerstörer in zwei Versionen, U-Boote haben alles an Bord', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Den Zerstörer gibt es nur noch als «Normal» und als «Luftabwehr». Der normale hat Geschütze und, sobald erforscht, auch U-Jagd und Landziel-Raketen. Beim U-Boot wählst du nichts mehr: Es hat an Bord, was du erforscht hast, Torpedos, Marschflugkörper und Atomraketen. Forschen musst du weiterhin. Klick ein Schiff an: Rechts steht, was es an Bord hat.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.PORT, 150, 45, 8], [UT.CITY, 110, 24, 10]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, flag: 'jp', build: [[UT.CITY, 120, 170, 10], [UT.PORT, 170, 157, 6]] }],
      allow: ALL, quest: none, cam: [150, 85, 9],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me; p.st = { oel: 5e6, stahl: 0, elek: 5e6 }; p.tech = {}; for (const k of ['Lzerst2', 'Laegis1', 'Lseel1', 'Lujagd1', 'Luboot2', 'Lcruise1', 'Lubk1']) g.techDone(p, k);
        for (const e of [[130, 90, 0, ''], [150, 90, 0, 'luft'], [170, 96, 2, '']]) { const u = Q.ship(p, e[0], e[1], e[2]); if (u) { u.fit = e[3]; u.hp = g.shipFull(u); } }
      }]]
    },
    {
      n: 344, date: '28.12.2026', title: 'Rework: Flugzeuge bringen Öl und Güter aus Verträgen', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Ein Vertrag geht jetzt mit jedem Land, das ein Flugzeug von einem Flugplatz aus erreicht. Es muss dort nicht mehr selber ein Flugplatz stehen, eine Stadt genügt. Die Güter fliegen wirklich: Alle 30 Sekunden bringt ein Frachtflugzeug, was geladen wurde, erst dann liegt es bei dir im Lager und du bezahlst. Tippe das Flugzeug an, dann siehst du die Ladung. Kommt es zum Krieg, bleibt die Ware beim Verkäufer. Hier liefert dir Selvia Öl.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 900000000, build: [[UT.CITY, 120, 22, 12], [UT.FACTORY, 150, 14, 10], [3.5, 178, 26, 8], [UT.PORT, 140, 43, 10]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 152, 300, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 170, 168, 10], [UT.FACTORY, 120, 178, 8]] }],
      allow: ALL, quest: none, cam: [155, 98, 5],
      events: [[0, function (Q) { const f = Q.foe[0]; Q.me.war = {}; f.war = {}; for (const p of [Q.me, f]) { p.st = { oel: 0, stahl: 0, elek: 0 }; if (p.embargo) p.embargo.clear(); if (p.rel) p.rel.clear(); } }]],
      loop: [3, 5, function (Q) { const g = Q.g, f = Q.foe[0]; f.st.oel = f.st.elek = 5e7; for (const k of ['oel', 'elek']) { Q.me.st[k] = Math.min(Q.me.st[k], 1e7); if (!g.deals.some(function (d) { return d.good === k; })) g.addDeal(f, Q.me, k); } for (const d of g.deals) if (d.good === 'elek' && d.way) d.way = 'luft'; }]
    },
    {
      n: 343, date: '28.12.2026', title: 'Rework: Jets schiessen aus der Ferne, jedes Flugzeug hat Radar und Tarnung', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Abfangjäger gibt es im Moment keine mehr, nichts startet von selbst. Gegen Flugzeuge helfen Flugabwehr, Kanone und Schiffe mit Flugabwehr. Klick mit dem Jet auf ein Gebäude oder ein Schiff: Zwei Jets schiessen aus der Ferne und kehren um, dem Schiff folgt die Rakete. Klick auf eine freie Stelle: Ein Jet kreist dort eine Minute, der blaue Kreis ist sein Radar. Jedes Flugzeug hat einen Wert für Radar und Tarnung. Pro Punkt Tarnung sieht die Abwehr es 10 % später. Was dein Jet ortet, trifft deine Abwehr wieder.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[3.5, 150, 26, 8], [UT.CITY, 110, 26, 8], [UT.FACTORY, 172, 28, 8], [UT.SAM, 164, 34, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 900000000, build: [[3.5, 200, 182, 8], [UT.CITY, 110, 166, 10], [UT.FACTORY, 150, 166, 10]] }],
      allow: ALL, quest: none, cam: [140, 84, 5],
      events: [[1, function (Q) { const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.tech = {}; q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; } for (const k of ['Lagm1', 'Ljaeger2', 'Ljaeger3', 'Ljaeger4', 'Ljaeger5']) g.techDone(p, k); g.techDone(f, 'Ltarnb1'); g.declareWar(p, f); }]],
      loop: [3, 16, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], A = p.units.find(G.isField), B = f.units.find(G.isField); if (!A || !B) return; p.gold = f.gold = 9e8; p.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; f.st = { oel: 5e6, stahl: 5e6, elek: 5e6 };
        for (const u of f.units.concat(p.units)) if (u.type <= UT.CLOAK && u.built && u.level < 8) u.level = 8;
        g.hangar(A)[UT.FIGHTER] = 6; A.amk = { [UT.FIGHTER]: 5 }; g.hangar(B)[UT.STEALTH] = 2; B.amk = { [UT.STEALTH]: 1 }; A.still = B.still = 0;
        const n = k % 3, T = n === 0 ? f.units.find(function (u) { return u.type === UT.FACTORY; }) : null;
        if (T) { g.raid(p, A, T, 0); g.raid(p, A, T, 1); }
        else if (n === 1) { const s = Q.ship(f, 120, 120, 0); if (s) { g.sail(s, 124 * g.W + 180, false, 'order'); g.raid(p, A, s, 0); g.raid(p, A, s, 1); } }
        if (n !== 1 && !(A.post >= 0)) g.setPost(p, A, 78 * g.W + 170);
        if (n === 2) { const t = p.units.find(function (u) { return u.type === UT.FACTORY; }); if (t) g.launchPlane(f, UT.STEALTH, B, t.tile, 0); }
      }]
    },
    {
      n: 342, date: '28.12.2026', title: 'Rework: Der Forschungsbaum ist kürzer', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Weg sind Harpoon, LRASM, Tiefenradar, Enttarnung und Grenzspäher. Jäger treffen Schiffe jetzt von Anfang an so gut wie früher mit Harpoon. Der Satellit kostet mehr, dafür sieht dein Radar mit ihm auch Tarnflugzeuge, und die Abwehr trifft sie wieder. Ein Radar meldet von selbst, wenn ein Nachbar Truppen sammelt. Streubomben gehören zu den Bombern. Hier fliegen Tarnbomber auf deine Fabrik, und mit Satellit und Radar holt die Abwehr sie herunter.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[UT.FACTORY, 150, 26, 10], [UT.CITY, 110, 26, 8], [4.7, 176, 28, 4], [UT.SAM, 145, 32, 8], [UT.SAM, 155, 32, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 900000000, build: [[3.5, 150, 176, 8], [UT.CITY, 200, 180, 8]] }],
      allow: ALL, quest: none, cam: [150, 46, 7],
      events: [[1, function (Q) { const g = Q.g; Q.me.tech = {}; for (const k of ['Lradar1', 'Lradar2', 'Lradar3', 'Lradar4']) g.techDone(Q.me, k); g.techDone(Q.foe[0], 'Ltarnb1'); g.declareWar(Q.foe[0], Q.me); }]],
      loop: [3, 14, function (Q) {
        const g = Q.g, p = Q.foe[0], f = p.units.find(G.isField), t = Q.me.units.find(function (u) { return u.type === UT.FACTORY; }); if (!f || !t) return;
        p.gold = 9e8; p.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; t.level = 10; g.hangar(f)[UT.STEALTH] = 2; f.amk = { [UT.STEALTH]: 1 }; f.still = 0; g.launchPlane(p, UT.STEALTH, f, t.tile, 0);
      }]
    },
    {
      n: 341, date: '28.12.2026', title: 'Rework: Versorgung über Gleise und Städte', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Die Nachschub-Kiste ist weg. Ein Angriff lebt etwa eine Minute von dem, was er mitbringt. Danach zählt, wie nahe eigene Gleise und Städte sind, Fabriken und Häfen helfen etwas mit. Eine feine Linie zeigt, woher er versorgt wird: grün bei dir, rot beim Gegner. Hier triffst du die Stadt hinter dem Angriff: 40 Sekunden lang kommt er langsamer voran und verliert mehr. Er bleibt aber nicht stehen. Wer viermal so stark ist, braucht keine Versorgung.',
      map: { w: 300, h: 160, seed: 981, shapes: [rect(4, 4, 296, 156)] },
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 900000, gold: 5000000000, build: [[UT.CITY, 60, 80, 12], [UT.CITY, 90, 40, 10], [UT.SILO, 96, 104, 8]] },
      foes: [{ name: 'Ostland', x: 230, y: 80, box: [150, 0, 300, 160], troops: 1200000, gold: 900000000, flag: 'fr', build: [[UT.CITY, 240, 80, 14], [UT.CITY, 180, 84, 10], [UT.FACTORY, 214, 60, 8]] }],
      allow: ALL, quest: none, cam: [160, 80, 6],
      events: [[1, function (Q) { const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; p.tech = {}; f.tech = {}; g.techDone(p, 'Lcruise1'); g.declareWar(f, p); }]],
      loop: [6, 5, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; p.gold = 5e9; p.troops = Math.max(p.troops, 800000); f.troops = Math.max(f.troops, 700000); if (k % 12 === 0) giveBack2(Q, 150); for (const u of p.units) if (u.type === UT.SILO && u.level < 8) u.level = 8; for (const u of f.units) if (u.type === UT.CITY && u.level < 8) u.level = 8;
        let at = f.out.find(function (a) { return a.active && a.tid === p.id; }); if (!at) at = g.attack(f, p.id, 500000, -1, -1, 0); if (at && at.dep >= 0 && !(at.cutT > g.ticks - 100)) g.exec(p.id, { k: 'build', u: UT.CRUISE, t: at.dep });
      }]
    },
    {
      n: 340, date: '28.12.2026', title: 'Rework: Drei Angriffe, ganze Front, Stück Front und Keil', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Zieh mit der rechten Maustaste der Grenze entlang: Du greifst nur mit diesem Stück an, und nur das leuchtende Land davor. Zieh ins Land hinein: ein schmaler Keil auf eine Stadt oder zum Einkesseln. Eine Exklave geht immer als Ganzes. Danach auf «Angreifen» klicken, Esc verwirft es. Vorher siehst du bei allen drei, wie lange es dauert und wie viele Truppen es kostet. Mehr Truppen machen einen Keil schneller, ein Graben hält ihn auf. Gleich starke Länder halten jetzt minutenlang, viel schwächere überrennst du.',
      map: { w: 300, h: 200, seed: 340, rough: 6, shapes: [rect(4, 4, 296, 196)] },
      me: { x: 70, y: 100, box: [0, 0, 150, 200], troops: 1400000, gold: 900000000, build: [[UT.CITY, 126, 60, 10], [UT.CITY, 126, 140, 10], [UT.CITY, 60, 100, 12], [UT.FACTORY, 90, 100, 8]] },
      foes: [{ name: 'Ostland', x: 220, y: 100, box: [150, 0, 300, 200], troops: 900000, flag: 'fr', build: [[UT.CITY, 214, 130, 6], [UT.CITY, 250, 60, 10]] }],
      allow: ALL, quest: none, cam: [160, 100, 5],
      events: [[1, function (Q) { const g = Q.g, f = Q.foe[0], W = g.W; Q.me.tech = {}; f.tech = {}; for (let y = 88; y < 108; y++) for (let x = 116; x < 134; x++) g.conquer(f, y * W + x); }]],
      loop: [7, 45, function (Q) {
        const g = Q.g, me = Q.me, f = Q.foe[0], W = g.W; me.troops = Math.max(me.troops, 1400000); f.troops = Math.max(f.troops, 800000);
        g.exec(me.id, { k: 'strike', t: g.owner[50 * W + 160] === f.id ? 50 * W + 160 : -1, w: 4, s: 30 * W + 149, e: 72 * W + 149, r: 0.2 }); g.exec(me.id, { k: 'strike', t: g.owner[130 * W + 214] === f.id ? 130 * W + 214 : -1, w: 2, s: 130 * W + 147, r: 0.35 });
        g.exec(me.id, { k: 'strike', t: g.owner[98 * W + 124] === f.id ? 98 * W + 124 : -1, w: 4, s: 98 * W + 138, e: 98 * W + 137, r: 0.15 });
      }]
    },
    {
      n: 339, date: '28.12.2026', title: 'Rework: Meerengen und Truppenboote', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'An schmalen Meerengen gehört das Land auf jeder Seite wieder nur dieser Seite. Vorher konnte ein Angriff drüben einzelne Felder mitnehmen, und dort war plötzlich Land weg. Truppenboote laden zuerst kurz, fahren hinüber und legen an. Erst dann gehört dir das Land am Strand.',
      map: { w: 300, h: 160, seed: 339, shapes: NARROW },
      me: { x: 150, y: 110, box: [0, 74, 300, 160], troops: 900000, gold: 900000000, build: [[UT.CITY, 150, 120, 12]] },
      foes: [{ name: 'Nordufer', x: 60, y: 30, box: [0, 0, 149, 74], troops: 300000, flag: 'jp', build: [[UT.CITY, 60, 30, 6]] }, { name: 'Ostufer', x: 240, y: 30, box: [149, 0, 300, 74], troops: 300000, flag: 'br', build: [[UT.CITY, 240, 30, 6]] }],
      allow: ALL, quest: none, cam: [120, 71, 9],
      loop: [1, 14, function (Q, k) { Q.me.troops = Math.max(Q.me.troops, 900000); Q.boat(Q.me, 100 + (k % 3) * 25, 64, 60000); }]
    },
    {
      n: 338, date: '28.12.2026', title: 'Rework: Landungen laufen flüssig', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Wenn ein Truppenboot ankommt, breitet sich der Brückenkopf sofort gleichmässig vom Strand her aus. Vorher sprang ein grosses Viereck auf, und dann stand der Angriff einige Sekunden still. Eine Landung zählt jetzt als schmaler Angriff wie ein Keil: weniger Verluste, und sie wird nicht so schnell aufgerieben.',
      map: { w: 300, h: 200, rough: 5, seed: 12, shapes: [rect(0, 0, 300, 46), rect(0, 130, 300, 200)] },
      me: { x: 150, y: 20, box: [0, 0, 300, 60], troops: 900000, gold: 900000000, build: [[UT.PORT, 150, 45, 8], [UT.CITY, 150, 18, 12]] },
      foes: [{ name: 'Südküste', x: 150, y: 175, box: [0, 125, 300, 200], troops: 500000, flag: 'jp', build: [[UT.CITY, 150, 184, 4], [UT.CITY, 60, 180, 4]] }],
      allow: ALL, quest: none, cam: [150, 125, 7],
      loop: [1, 16, function (Q, k) { Q.me.troops = Math.max(Q.me.troops, 900000); Q.foe[0].troops = Math.max(Q.foe[0].troops, 400000); Q.boat(Q.me, 130 + (k % 3) * 24, 131, 150000); }]
    },
    {
      n: 337, date: '28.12.2026', title: 'Rework: Weisse Flagge statt Kapitulation', lang: true, rework: true, pixel: true, eco: true, zellen: true, fog: false,
      text: 'Wenn ein Land aufgibt, bekommt niemand mehr sein Gebiet geschenkt. Vor seinem Namen steht dann eine weisse Flagge, und es macht nichts mehr: kein Angriff, kein Bau, kein Handel, keine Abwehr. Sein Land gehört dem, der es sich nimmt. Hier gibt gleich Brenna auf.',
      map: { w: 300, h: 160, seed: 996, shapes: [rect(8, 8, 292, 152)] },
      me: { x: 80, y: 80, box: [0, 0, 170, 160], troops: 1500000, gold: 5000000, build: [[UT.CITY, 80, 80, 10]] },
      foes: [{ name: 'Brenna', x: 240, y: 80, box: [170, 0, 300, 160], troops: 200000, build: [[UT.CITY, 195, 80, 4], [UT.CITY, 265, 50, 2]] }],
      allow: ALL, quest: none, cam: [200, 80, 5],
      loop: [1, 9, function (Q, k) { const f = Q.foe[0]; if (!f.alive) return; if (k === 0) Q.push(Q.me, f, 0.4, 195, 80); else if (!f.white) { Q.g.giveUp(f); Q.g.say(f.name + ' gibt auf (weisse Flagge)', 'good'); } else if (k > 3) Q.push(Q.me, f, 0.2, 195, 80); }]
    },
    {
      n: 333, date: '27.12.2026', title: 'Rework: Truppenboote und Frachter fahren sauber', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Die Spur eines Truppenboots liegt jetzt genau hinter dem Boot, und es fährt bis an den Strand, statt vorher zu verschwinden. Frachter halten Abstand zur Küste und kurven nicht mehr um jede Landspitze.',
      map: { w: 300, h: 200, rough: 5, seed: 12, shapes: [rect(0, 0, 300, 40), rect(70, 36, 84, 66), rect(150, 36, 160, 74), rect(214, 36, 232, 60), rect(0, 160, 300, 200)] },
      me: { x: 40, y: 20, box: [0, 0, 180, 80], troops: 300000, gold: 900000000, build: [[UT.PORT, 40, 39, 8], [UT.CITY, 40, 18, 10]] },
      foes: [{ name: 'Osthafen', x: 260, y: 20, box: [180, 0, 300, 80], troops: 200000, build: [[UT.PORT, 262, 39, 8], [UT.CITY, 260, 18, 8]] }, { name: 'Südküste', x: 150, y: 182, box: [0, 150, 300, 200], troops: 60000, flag: 'jp', build: [[UT.CITY, 150, 184, 6]] }],
      allow: ALL, quest: none, cam: [140, 90, 5],
      loop: [2, 12, function (Q, k) { Q.me.troops = Math.max(Q.me.troops, 200000); Q.boat(Q.me, 90 + (k % 4) * 40, 161, 5000); }]
    },
    {
      n: 332, date: '27.12.2026', title: 'Rework: Schiffe anklicken, verstehen und umrüsten, auch auf See', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Fahr mit der Maus über ein Schiff: Da steht, wem es gehört, was es ist und was es tut. Klick ein eigenes an, dann siehst du rechts, was es an Bord hat und was es besser machen würde. Auf See fährt es zum Umrüsten selbst in den Hafen und bleibt dort.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.PORT, 150, 45, 8], [UT.CITY, 110, 24, 10]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, flag: 'jp', build: [[UT.CITY, 120, 170, 10], [UT.PORT, 170, 157, 6]] }],
      allow: ALL, quest: none, cam: [150, 85, 9],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; p.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; p.tech = {}; for (const k of ['Lzerst2', 'Lzerst3', 'Laegis1', 'Lseel1', 'Lujagd1']) g.techDone(p, k);
        const u = Q.ship(p, 150, 100, 0); if (u) { u.mk = 2; u.hp = g.shipFull(u); Q.one = u.id; } const v = Q.ship(p, 170, 80, 1); if (v) v.hp = g.shipFull(v); const w = Q.ship(f, 180, 112, 0); if (w) w.hp = g.shipFull(w);
      }]],
      loop: [5, 30, function (Q, k) { const u = Q.me.units.find(function (v) { return v.id === Q.one; }); if (!u) return; if (k % 2 === 0) { if (Q.g.nearYard(Q.me, u)) u.mk = 2; Q.g.exec(Q.me.id, { k: 'ship', s: u.id, t: Q.g.levelTile(150, 100) }); } else Q.g.exec(Q.me.id, { k: 'refit', s: u.id, u: 0 }); }]
    },
    {
      n: 331, date: '27.12.2026', title: 'Rework: Abfangjäger, die man sieht und versteht', lang: true, rework: true, pixel: true, eco: true, jagd: true, fog: false,
      text: 'Kommt ein fremder Bomber, steigt ein Jäger auf. Eine feine Linie in deiner Farbe zeigt, wen er jagt, am Ziel steht «abgeschossen» oder «verfehlt». Jäger greifen nur noch Flugzeuge an, keine Raketen, das macht die Flugabwehr. Sie brauchen Zeit zum Aufsteigen, starten nicht alle auf einmal und treffen nicht immer. Bessere Modelle treffen öfter. (Abfangjäger sind seit dem 28.12. testweise ausgeschaltet.)',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[3.5, 150, 34, 8], [UT.CITY, 100, 26, 12], [UT.CITY, 200, 26, 10]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 900000000, flag: 'jp', build: [[3.5, 160, 170, 8], [UT.CITY, 110, 166, 14]] }],
      allow: ALL, quest: none, cam: [150, 80, 5.5],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; q.tech = {}; for (const k of ['Ljaeger2', 'Ljaeger3', 'Lbomber1']) g.techDone(q, k); } g.declareWar(f, p);
      }]],
      loop: [3, 13, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], A = p.units.find(G.isField), B = f.units.find(G.isField); if (!A || !B) return; f.gold = p.gold = 9e8; B.calm = 1;
        for (const u of p.units) if (u.type === UT.CITY && u.level < 8) u.level = 8; while (g.planesAt(A, UT.FIGHTER)[3] < 4) g.putPlane(A, UT.FIGHTER, 3); g.putPlane(B, UT.BOMBER, 1); Q.fire(f, UT.BOMBER, k % 2 ? 100 : 200, 26);
      }]
    },
    {
      n: 336, date: '28.12.2026', title: 'Rework: Öl ist Unterhalt, Stahl und Technik sind Material', lang: true, rework: true, pixel: true, eco: true, fog: false, hand: true,
      text: 'Öl brauchst du laufend: ein wenig für dein Land, mehr mit jedem Schiff, Flugzeug und Panzer, und jeder Flug kostet extra. Ist es leer, bleiben Schiffe liegen und Flugzeuge am Boden. Hier geht das Öl aus, die Schiffe halten an, dann kommt neues. Stahl steckt in Schiffen und Panzern, Technik in Flugzeugen, Raketen und Flugabwehr. In der Bauleiste steht beides unter dem Goldpreis, rot heisst: im Lager liegt zu wenig. Unter «Wirtschaft», «Güter» kaufst du nach.',
      map: STRAIT,
      me: { x: 75, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 60000000, build: [[UT.CITY, 60, 22, 10], [UT.PORT, 100, 45, 20], [3.5, 130, 34, 6]] },
      foes: [{ name: 'Selvia', x: 220, y: 180, box: [0, 154, 300, 200], troops: 200000, build: [[UT.CITY, 230, 176, 10]] }],
      allow: ALL, quest: none, cam: [140, 74, 9],
      events: [[0, function (Q) { const f = Q.foe[0]; Q.me.war = {}; f.war = {}; for (const p of [Q.me, f]) { if (p.embargo) p.embargo.clear(); if (p.rel) p.rel.clear(); } }],
        [1, function (Q) {
          const g = Q.g, p = Q.me; p.st = { oel: 6e6, stahl: 0, elek: 5e6 }; for (let i = 0; i < 4; i++) { const u = Q.ship(p, 90 + i * 9, 66 + (i % 2) * 7, i % 2); if (u) { u.mk = 3; u.hp = g.shipFull(u); } }
        }]],
      loop: [2, 9, function (Q, k) {   // away and back; in every third round the tank is empty
        const g = Q.g, p = Q.me, dry = k % 3 === 1; p.st.oel = dry ? 2e5 : 9e6; p.st.stahl = k % 2 ? 4e7 : 0;
        if (!dry) for (const u of p.units) if (u.type === UT.WARSHIP) g.moveWarship(p, (66 + (u.id % 4) * 8) * g.W + (k % 2 ? 80 : 220) + (u.id % 4) * 6, u.id);
      }]
    },
    {
      n: 335, date: '27.12.2026', title: 'Rework: Alle Schiffe neu gemalt', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Alle Schiffe sehen mehr aus wie echte: runde Rümpfe, graue Decks, nur eine Linie in der Farbe des Landes. Containerschiffe tragen Reihen von Containern und haben die Brücke dort, wo echte sie haben. Hat ein Frachter Öl an Bord, ist er ein Tanker mit rotem Deck und Rohren. Von nah sind die Ränder weich statt stufig.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.PORT, 150, 45, 20], [UT.CITY, 110, 24, 10]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, build: [[UT.CITY, 120, 170, 10], [UT.PORT, 160, 157, 20]] }],
      allow: ALL, quest: none, cam: [146, 74, 40],
      events: [[0, function (Q) { const f = Q.foe[0]; Q.me.war = {}; f.war = {}; for (const p of [Q.me, f]) { if (p.embargo) p.embargo.clear(); if (p.rel) p.rel.clear(); } }],
        [1, function (Q) {
          const g = Q.g, p = Q.me; p.autoB = 1; p.st = { oel: 5e6, stahl: 5e6, elek: 5e6 };
          for (let i = 0; i < 5; i++) { const u = Q.ship(p, 140 + i * 5, 72, 0), v = Q.ship(p, 140 + i * 5, 76, 1); if (u) { u.mk = i + 1; u.hp = g.shipFull(u); } if (v) { v.mk = i + 1; v.hp = g.shipFull(v); } }
          for (let i = 0; i < 3; i++) { const c = Q.ship(p, 142 + i * 6, 67, 3); if (c) { c.mk = i + 1; c.hp = g.shipFull(c); } }
        }]],
      loop: [2, 4, function (Q, k) {
        const g = Q.g, P = Q.me.units.find(function (u) { return u.type === UT.PORT; }), F = Q.foe[0].units.find(function (u) { return u.type === UT.PORT; }); if (!P || !F || g.units.filter(function (u) { return u.type === UT.TRADE; }).length > 7) return;
        const n = g.units.length; g.spawnTrade(P, F); for (const u of g.units.slice(n - 1)) if (u.type === UT.TRADE && u.owner === Q.me) { u.kind = k % 3; u.good = (k >> 1) % 2 ? 'oel' : ''; }
      }]
    },
    {
      n: 334, date: '27.12.2026', title: 'Rework: Der Flugplatz verdient mit', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Auf jedem Flugplatz steht jetzt ein Frachtflugzeug. Es fliegt zu fremden Flugplätzen und Städten im blauen Kreis und bringt Gold heim. Ist der Flugplatz an die Bahn angeschlossen, bringt ihm die Fabrik mehr Fracht. Tippe ihn an: Dort steht, was er verdient, ob die Bahn ihn erreicht und mit wem er dich für Verträge verbindet. Beim Bauen siehst du Kreis und Anschluss schon vorher.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 900000000, build: [[UT.CITY, 120, 22, 12], [UT.FACTORY, 150, 14, 10], [3.5, 178, 26, 8]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 152, 300, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 200, 178, 8], [3.5, 130, 172, 8]] }],
      allow: ALL, quest: none, cam: [165, 24, 8],
      events: [[0, function (Q) { const f = Q.foe[0]; Q.me.war = {}; f.war = {}; for (const p of [Q.me, f]) { if (p.embargo) p.embargo.clear(); if (p.rel) p.rel.clear(); } }]],
      loop: [2, 8, function (Q) { const f = Q.me.units.find(G.isField); if (f) { f.acc = Math.max(f.acc || 0, 3e6); f.due = !Q.g.units.some(function (u) { return u.type === UT.CARGO; }); } }]
    },
    {
      n: 329, date: '27.12.2026', title: 'Rework: Stahl, Öl, Gold und Technik, und Handel nur mit Verbindung', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Es gibt nur noch drei Rohstoffe. Stahl baut Schiffe und Panzer, Öl treibt Schiffe, Jets und Panzer an, Gold ist sofort Geld. Verbindest du ein Stahlwerk und eine Goldmine mit einem Technikwerk, macht es Technik für Jets, Raketen und Flugabwehr. Eine Fabrik ohne Gebiet macht einfach Güter zum Verkaufen. Fehlt dir etwas, kauf es im Fenster «Wirtschaft» unter «Güter» direkt. Verträge gehen nur mit Ländern, zu denen ein Hafen, ein Flugplatz oder die Bahn reicht.',
      map: STRAIT, sites: [[84, 22, 'eisen', 3], [120, 30, 'gold', 3], [220, 26, 'oel', 3]],
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 900000000, build: [[UT.CITY, 150, 18, 12], [UT.FACTORY, 84, 22, 10], [UT.FACTORY, 120, 30, 10], [UT.FACTORY, 102, 14, 10], [UT.FACTORY, 220, 26, 10], [UT.PORT, 170, 43, 8], [3.5, 190, 24, 8]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 152, 300, 200], troops: 300000, gold: 900000000, build: [[UT.CITY, 200, 178, 8], [UT.FACTORY, 100, 174, 8], [UT.PORT, 150, 157, 8]] }],
      allow: ALL, quest: none, cam: [150, 40, 6],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; p.st = { oel: 40000, stahl: 90000, elek: 9000 }; f.st = { oel: 5e6, stahl: 5e6, elek: 5e6 };
        const F = p.units.filter(function (u) { return u.type === UT.FACTORY; }); if (F[2]) { F[2].site = -1; F[2].prod = 'elek'; }
      }]],
      loop: [6, 15, function (Q) { Q.g.exec(Q.me.id, { k: 'mkt', g: 'oel', r: 0.1 }); }]
    },
    {
      n: 328, date: '27.12.2026', title: 'Rework: Schiffe fahren sauber, und jedes Modell sieht anders aus', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Jedes Schiffsmodell hat jetzt sein eigenes Bild, vom Fletcher bis zum Zumwalt und vom Dreadnought bis zum Arsenalschiff. Schiffe kommen mit dem Bug voran aus dem Hafen, fahren echte Bögen, drehen zügig und laufen beim Heimruf bis an den Kai ein.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[UT.PORT, 150, 45, 8], [UT.CITY, 110, 24, 10], [UT.CITY, 190, 24, 10]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, build: [[UT.CITY, 120, 170, 10]] }],
      allow: ALL, quest: none, cam: [150, 57, 28],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me; p.st = { oel: 5e6, stahl: 5e6, elek: 5e6 };
        for (let i = 0; i < 5; i++) { const u = Q.ship(p, 133 + i * 5, 53, 0), v = Q.ship(p, 132 + i * 9, 60, 1); if (u) { u.mk = i + 1; u.hp = g.shipFull(u); } if (v) { v.mk = i + 1; v.hp = g.shipFull(v); } }
        for (let i = 0; i < 4; i++) { const u = Q.ship(p, 158 + i * 4, 53, 2); if (u) { u.mk = i + 1; u.hp = g.shipFull(u); } }
      }]],
      loop: [4, 14, function (Q, k) {   // one after the other comes in; the next time one of them goes out again
        const g = Q.g, p = Q.me, P = p.units.find(function (u) { return u.type === UT.PORT; }), W = p.units.filter(function (u) { return u.type === UT.WARSHIP && !u.storing; }); if (!P) return; p.gold = 5e9;
        if (k % 2 === 0 && W.length) g.exec(p.id, { k: 'dock', s: W[(k >> 1) % W.length].id, t: P.tile });
        else { const u = Q.ship(p, P.water % g.W, (P.water / g.W) | 0, k % 4 === 1 ? 0 : 1); if (u) { u.mk = 1 + (k >> 1) % 5; u.hp = g.shipFull(u); g.exec(p.id, { k: 'ship', s: u.id, t: g.levelTile(136 + (k * 7) % 30, 66) }); } }
      }]
    },
    {
      n: 327, date: '27.12.2026', title: 'Rework: Du siehst, wer dich angreift, und die Front ist sauber', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Wo gekämpft wird, laufen Pfeile an der Front: rot, wenn du angegriffen wirst, hell in deiner Farbe, wenn du angreifst. Ein Schild zeigt Flagge, Name und Truppen. Ist der Angriff nicht im Bild, zeigt ein rotes Schild am Rand die Richtung: Tippe darauf, und du bist dort. Die Grenze rückt Feld für Feld vor, ohne Klumpen und leere Vierecke, und jeder Bot hat einen eigenen Farbton.',
      map: { w: 300, h: 140, seed: 981, shapes: [rect(4, 4, 296, 136)] },
      me: { x: 150, y: 70, box: [100, 0, 200, 140], troops: 260000, gold: 5000000, build: [[UT.CITY, 150, 70, 6]] },
      foes: [{ name: 'Westland', x: 50, y: 70, box: [0, 0, 100, 140], troops: 420000, flag: 'fr', build: [[UT.CITY, 40, 70, 6]] }, { name: 'Ostland', x: 250, y: 70, box: [200, 0, 300, 140], troops: 120000, flag: 'jp', build: [[UT.CITY, 260, 70, 4]] }],
      allow: ALL, quest: none, cam: [150, 70, 6],
      loop: [3, 9, function (Q) {
        const g = Q.g, p = Q.me, A = Q.foe[0], B = Q.foe[1]; A.troops = Math.max(A.troops, 300000); p.troops = Math.max(p.troops, 160000); B.troops = Math.min(B.troops, 90000);
        if (!g.atWar(p, A)) g.declareWar(A, p); if (!g.atWar(p, B)) g.declareWar(p, B);
        g.attack(A, p.id, 90000, -1); g.attack(p, B.id, 60000, -1);
      }]
    },
    {
      n: 326, date: '27.12.2026', title: 'Schiffe fahren mit jeder Hafenstufe weiter', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Jede Hafenstufe lässt die Handelsschiffe 50 % weiter fahren: Stufe 2 plus 50 %, Stufe 3 plus 100 %, bis plus 300 % ab Stufe 7. Weite Fahrten bringen mehr Gold. Wähle den Hafen und fahr an die Küste: Dort steht, was er bringt und ab welcher Stufe er Partner erreicht.',
      map: { w: 420, h: 170, seed: 992, shapes: [rect(8, 8, 412, 90)] },
      me: { x: 60, y: 45, box: [0, 0, 160, 170], troops: 300000, gold: 50000000, build: [[UT.CITY, 60, 40, 2], [UT.PORT, 120, 89, 2]] },
      foes: [{ name: 'Seeland', x: 330, y: 45, box: [160, 0, 420, 170], troops: 300000, build: [[UT.CITY, 330, 40, 3], [UT.PORT, 218, 89, 2]] }],
      allow: ALL, quest: none, cam: [180, 80, 3.4], lock: true
    },
    {
      n: 325, date: '27.12.2026', title: 'Rework: Krieg kostet laufend, und du kaufst auch ältere Jets', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Im Hangar kaufst du jedes Modell, das du erforscht hast: Der F-4 ist billig, auch im Unterhalt, der F-15 trägt Bomben tief ins Land, der F-117 kommt an der Flugabwehr vorbei. Krieg kostet jede Sekunde Geld, und jede Abfangrakete kostet auch. Das Geschütz schiesst am billigsten und holt einfache Raketen herunter, aber nicht alle, und Hyperschall nie. Auf Hügeln und Bergen reichen Flugabwehr und Radar weiter.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[3.5, 70, 32, 6], [UT.CITY, 110, 22, 12], [UT.CITY, 190, 24, 10], [UT.SAM, 193, 30, 6], [UT.SAM, 184, 30, 4]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 900000000, build: [[UT.SILO, 190, 164, 8], [UT.FACTORY, 120, 164, 14], [UT.CITY, 230, 180, 10]] }],
      allow: ALL, quest: none, cam: [150, 90, 5],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; p.tech = {}; f.tech = {};
        for (const k of ['Ljaeger2', 'Ljaeger3', 'Lbomber1', 'Ltarnb1', 'Lagm1', 'Lkanone1']) g.techDone(p, k); g.techDone(f, 'Lcruise1');
        for (const u of p.units) if (u.type === UT.SAM && u.x < 190) u.cls = 3; g.declareWar(p, f);
      }]],
      loop: [4, 10, function (Q, k) {   // buys an old and a new one, sends the old one; then a missile comes in, which costs the defence its shots
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.find(G.isField), n = k % 3; if (!F) return; p.gold = 5e9; f.gold = 9e8;
        if (n === 0) { g.buyPlane(p, F.id, UT.FIGHTER, 1); g.buyPlane(p, F.id, UT.FIGHTER, 3); g.buyPlane(p, F.id, UT.STEALTH, 1); }
        else if (n === 1) Q.fire(f, UT.CRUISE, 190, 24);
        else g.exec(p.id, { k: 'build', u: UT.STEALTH, t: g.levelTile(120, 164), s: F.id, m: 1 });
      }]
    },
    {
      n: 324, date: '27.12.2026', title: 'Rework: Bomben fallen aus dem Flugzeug, Abfangjäger fliegen ruhig', lang: true, rework: true, pixel: true, eco: true, jagd: true, fog: false,
      text: 'Bomben und Raketen lösen sich jetzt sichtbar vom Jet, vom Bomber und vom Schiff und fliegen von dort zum Ziel. Abfangjäger fliegen langsamer und in weiten Bögen, jeder ein bisschen anders, und schiessen aus der Ferne. Auf Patrouille ziehen sie lange Bahnen. Schiffe springen an der Küste nicht mehr, und «Heimrufen» geht auch von weit weg. (Abfangjäger sind seit dem 28.12. testweise ausgeschaltet.)',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[3.5, 150, 38, 10], [UT.CITY, 90, 26, 12], [UT.CITY, 200, 26, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 900000000, build: [[3.5, 180, 168, 10], [UT.CITY, 120, 158, 14], [UT.FACTORY, 150, 164, 14], [UT.CITY, 220, 176, 10]] }],
      allow: ALL, quest: none, cam: [150, 110, 7],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; q.tech = {}; for (const k of ['Lzerst2', 'Lseel1', 'Lagm1', 'Ljaeger2', 'Ljaeger3', 'Lbomber1', 'Ltarnb1']) g.techDone(q, k); }
        const u = Q.ship(p, 118, 150, 0); if (u) { u.fit = 'land'; u.mk = 3; u.hp = g.shipFull(u); } g.declareWar(p, f);
      }]],
      loop: [3, 11, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], A = p.units.find(G.isField), B = f.units.find(G.isField), W = p.units.find(function (u) { return u.type === UT.WARSHIP; }), n = k % 4; if (!A || !B) return;
        for (const u of f.units.concat(p.units)) if (u.type <= UT.CLOAK && u.built && u.level < 8) u.level = 8;
        p.gold = f.gold = 9e8; const T = f.units.find(function (u) { return u.type === UT.FACTORY; }); B.calm = 1;
        if (n === 0) { g.putPlane(A, UT.BOMBER, 1); if (T) g.exec(p.id, { k: 'build', u: UT.BOMBER, t: T.tile, s: A.id, m: 1 }); }
        else if (n === 1) { g.putPlane(A, UT.FIGHTER, 3); if (T) g.exec(p.id, { k: 'build', u: UT.FIGHTER, t: T.tile, s: A.id, m: 3 }); }
        else if (n === 2) { while (g.planesAt(A, UT.FIGHTER)[3] < 2) g.putPlane(A, UT.FIGHTER, 3); g.putPlane(B, UT.BOMBER, 1); Q.fire(f, UT.BOMBER, 200, 26); }
        else { const t = f.units.find(function (u) { return u.type === UT.CITY; }); if (W && t) g.fireAt(p, [W.id], t.tile); }
      }]
    },
    {
      n: 323, date: '27.12.2026', title: 'Rework: Hangar, du siehst, welcher Jet wo steht', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Unten in der Gruppe «Flugzeuge» gibt es den «Hangar»: jeder Flugplatz mit seinen Jets und ihrer Reichweite. «Losschicken» nimmt genau diesen Jet, «Verlegen» bringt ihn auf einen anderen Flugplatz, von dort zählt dann die Reichweite. Jeder Jet behält sein Modell. In der Bauleiste steht der echte Name.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 5000000000, build: [[3.5, 70, 32, 6], [3.5, 235, 34, 6], [UT.CITY, 110, 22, 12], [UT.CITY, 190, 20, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 90000000, build: [[UT.CITY, 120, 162, 14], [UT.FACTORY, 210, 164, 14], [UT.CITY, 230, 180, 10]] }],
      allow: ALL, quest: none, cam: [152, 80, 5],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], F = p.units.filter(G.isField); for (const q of [p, f]) q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; p.tech = {};
        for (const k of ['Ljaeger2', 'Ljaeger3', 'Ljaeger4', 'Lbomber1', 'Lbomber2', 'Lbomber3', 'Ltarnb1', 'Lagm1']) g.techDone(p, k);
        for (const m of [2, 2, 2, 4]) g.putPlane(F[0], UT.FIGHTER, m);
        for (const m of [1, 1, 3]) g.putPlane(F[0], UT.BOMBER, m); g.putPlane(F[1], UT.FIGHTER, 3); g.putPlane(F[1], UT.STEALTH, 1); g.declareWar(p, f);
      }]],
      loop: [6, 14, function (Q, k) {   // one F-16 moves over, comes back the next time; then a bomber of a chosen model
        const g = Q.g, p = Q.me, F = p.units.filter(G.isField), n = k % 3; if (F.length < 2) return; p.gold = 5e9;
        if (n < 2) { const a = F[n], b = F[1 - n]; if (g.planesAt(a, UT.FIGHTER)[2]) g.movePlane(p, a.id, UT.FIGHTER, b.id, 2); }
        else g.exec(p.id, { k: 'build', u: UT.BOMBER, t: g.levelTile(120, 164), s: F[0].id, m: 1 });
      }]
    },
    {
      n: 321, date: '26.12.2026', title: 'Rework: Radar sieht weit übers Meer, neu mit Radarschiff', lang: true, rework: true, pixel: true, eco: true, fog: true,
      text: 'Eine Radarstation sieht über dem Meer fast doppelt so weit wie über Land, und die Flugabwehr in ihrem Kreis schiesst 25 % weiter. Neu gibt es das Radarschiff: Es schaut von der Küste aus tief ins fremde Land. Bewaffnet ist es nicht, also schick ein Kriegsschiff mit.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[UT.CITY, 110, 24, 8], [UT.PORT, 150, 43, 6], [UT.SAM, 200, 34, 4]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 90000000, build: [[UT.CITY, 130, 172, 10], [UT.CITY, 230, 176, 8], [UT.PORT, 182, 157, 6]] }],
      allow: ALL, quest: none, cam: [165, 100, 6],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; p.tech = p.tech || {}; for (const k of ['auf1', 'auf2']) g.techDone(p, k);
        const t = g.levelTile(170, 36), u = g.build(p, UT.SAM, t, 2); if (u) { u.built = true; u.left = 0; }
        for (const e of [[120, 132, 5], [128, 124, 1]]) { const s = Q.ship(p, e[0], e[1], e[2]); s.hp = g.shipFull(s); s.calm = 1; }
        for (const e of [[190, 122, 0], [205, 130, 1]]) { const s = Q.ship(f, e[0], e[1], e[2]); s.hp = g.shipFull(s); s.calm = 1; }
      }]]
    },
    {
      n: 320, date: '26.12.2026', title: 'Rework: Sanktionen und gesperrte Seewege', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Fenster «Handel», dann ein Land und «Druck machen»: Mit «Sanktionen ausrufen» rufst du die Welt auf, nicht mehr mit ihm zu handeln. Wer dich lieber mag als ihn, macht mit. Es kauft dann teurer ein und verkauft billiger. Im Krieg schickt «Seewege sperren» Zerstörer und U-Boote auf seine Handelswege, sie kapern die Frachter.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 500000, gold: 900000000, build: [[UT.CITY, 110, 24, 8], [UT.PORT, 150, 43, 6]] },
      foes: [{ name: 'Selvia', x: 60, y: 180, box: [0, 152, 150, 200], troops: 300000, gold: 9000000, build: [[UT.CITY, 60, 178, 8], [UT.PORT, 40, 157, 8], [UT.PORT, 100, 157, 8]] },
        { name: 'Ostmark', x: 240, y: 180, box: [150, 152, 300, 200], troops: 300000, gold: 9000000, build: [[UT.CITY, 240, 178, 8], [UT.PORT, 200, 157, 8], [UT.PORT, 265, 157, 8]] }],
      allow: ALL, quest: none, cam: [130, 140, 6],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], o = Q.foe[1]; for (const q of [p, f, o]) q.st = { oel: 3e6, stahl: 3e6, elek: 1e6 };
        for (const e of [[70, 110, 0], [120, 100, 0], [150, 110, 0], [180, 110, 0]]) { const u = Q.ship(p, e[0], e[1], e[2]); u.hp = g.shipFull(u); } g.declareWar(p, f); g.relate(o, p, 60);
      }]],
      loop: [15, 25, function (Q, k) { const g = Q.g, p = Q.me, f = Q.foe[0]; g.hunt(p, f); if (k % 4 === 3) { p.sankAt = 0; g.sanction(p, f); } }]
    },
    {
      n: 319, date: '26.12.2026', title: 'Rework: Echte Preise', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Alles kostet jetzt etwa so viel wie in echt: ein F-22 140 Millionen, ein neuer Zerstörer 2.2 Milliarden. Dafür verdienst du auch viel mehr. (Die Seite «Investieren» gibt es seit dem 30.12. nicht mehr: was sie brachte, steckt jetzt in der Forschung.) Unter «Finanzen» siehst du die Kurve deines Einkommens.',
      map: STRAIT, sites: [[70, 22, 'eisen', 3], [230, 22, 'oel', 3]],
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 25000000, build: [[UT.CITY, 110, 24, 12], [UT.CITY, 190, 24, 10], [UT.FACTORY, 72, 26, 8], [UT.PORT, 150, 43, 8]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 152, 300, 200], troops: 300000, gold: 90000000, build: [[UT.CITY, 200, 178, 8], [UT.FACTORY, 100, 174, 8], [UT.PORT, 150, 157, 6]] }],
      allow: ALL, quest: none, cam: [150, 60, 5.5],
      events: [[1, function (Q) { for (const q of [Q.me, Q.foe[0]]) q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; }]],
      loop: [2, 20, function (Q, k) { const l = ['Lstadt1', 'Lindu1', 'Lhandel1', 'Lstadt2', 'Lindu2', 'Lhandel2']; Q.me.tech[l[(k - 1) % 6]] = 1; }]
    },
    {
      n: 318, date: '26.12.2026', title: 'Rework: Raketen steigen gerade aus dem Silo, Luftkämpfe sind ruhiger', lang: true, rework: true, pixel: true, eco: true, jagd: true, fog: false,
      text: 'Atomraketen und Kurzstreckenraketen kommen gerade aus dem Silo, mit Feuer und Rauch, und legen sich erst weiter oben langsam in ihren Bogen. Jäger fliegen im Luftkampf grosse, ruhige Bögen. Die A-10 fliegt gerade an, feuert einmal, dreht ab und ist weg. Laser und Kanonen der Abwehr flackern nicht mehr. (Abfangjäger sind seit dem 28.12. testweise ausgeschaltet.)',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[UT.SILO, 150, 36, 10], [3.5, 190, 38, 10], [UT.CITY, 100, 26, 12]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 90000000, build: [[3.5, 190, 164, 10], [UT.CITY, 118, 166, 14], [UT.CITY, 220, 176, 10]] }],
      allow: ALL, quest: none, cam: [160, 60, 8],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; q.tech = q.tech || {}; for (const k of ['Lsrbm1', 'Latom1', 'Latom2', 'Ljaeger2', 'Ljaeger3']) g.techDone(q, k); }
        g.declareWar(p, f); g.declareWar(f, p);
      }]],
      loop: [3, 12, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], s = p.units.find(function (u) { return u.type === UT.SILO && !u.cls && u.built; }), n = k % 4; if (!s) return; p.gold = f.gold = 9e8;
        for (const u of f.units.concat(p.units)) if (u.type <= UT.CLOAK && u.built && u.level < 8) u.level = 8;
        if (n === 3) { for (const q of [p, f]) { const F = q.units.find(G.isField); if (F) { F.amk = { 26: 3 }; g.hangar(F)[UT.FIGHTER] = 8; F.calm = 0; F.capAt = 0; g.setPost(q, F, 100 * g.W + 190); } } }
        else g.launch(p, [UT.ATOM, UT.HYDRO, UT.SRBM][n], s, g.levelTile(n === 1 ? 118 : 220, n === 1 ? 166 : 176));
      }]
    },
    {
      n: 317, date: '26.12.2026', title: 'Rework: Du sagst Jets und Schiffen, was sie tun', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Teure Jets fliegen nicht mehr von selbst los, du befiehlst sie: Wähle unten den Jäger und klick auf ein Schiff oder Gebäude, dann greifen zwei an. Klick auf eine freie Stelle, dann kreisen sie dort und helfen deinen Truppen. Jäger treffen Küste und Grenze, tief im Land braucht es Bomber. Schiffe mit Landraketen: Schiff anklicken, dann die Stadt. Jede Rakete fliegt und trifft anders.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[3.5, 150, 40, 10], [UT.CITY, 100, 26, 12], [UT.CITY, 200, 26, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 90000000, build: [[UT.CITY, 120, 158, 14], [UT.FACTORY, 150, 164, 14], [UT.PORT, 182, 158, 12], [UT.CITY, 220, 176, 10]] }],
      allow: ALL, quest: none, cam: [150, 110, 7],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; p.tech = {};
        for (const k of ['Lzerst2', 'Lseel1', 'Lagm1', 'Ljaeger2', 'Ljaeger3', 'Lbomber1']) g.techDone(p, k);
        const u = Q.ship(p, 118, 150, 0); if (u) { u.fit = 'land'; u.mk = 3; u.hp = g.shipFull(u); } g.declareWar(p, f);
      }]],
      loop: [3, 10, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], A = p.units.find(G.isField), W = p.units.find(function (u) { return u.type === UT.WARSHIP; }), n = k % 5; if (!A) return;
        for (const u of f.units) if (u.type <= UT.CLOAK && u.built && u.level < 8) u.level = 8;
        A.amk = { 26: 3 }; g.hangar(A)[UT.FIGHTER] = 8; p.gold = 9e8; if (n === 1 || n === 2) p.tech.Lagm2 = 1; else delete p.tech.Lagm2;
        if (n === 0) { const t = Q.ship(f, 165, 112, 0); if (t) { t.hp = 200; g.raid(p, A, t, 0); g.raid(p, A, t, 1); } }
        else if (n === 1) { const t = f.units.find(function (u) { return u.type === UT.FACTORY; }); if (t) { g.raid(p, A, t, 0); g.raid(p, A, t, 1); } }
        else if (n === 2) { const t = f.units.find(function (u) { return u.type === UT.PORT; }); if (t) { g.raid(p, A, t, 0); g.raid(p, A, t, 1); } }
        else if (n === 3 && W) { const t = f.units.find(function (u) { return u.type === UT.CITY; }); if (t) g.fireAt(p, [W.id], t.tile); }
        else g.setPost(p, A, 100 * g.W + 150);
      }]
    },
    {
      n: 316, date: '26.12.2026', title: 'Rework: Jede Fabrik sieht nach dem aus, was sie macht', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Eine Fabrik auf Öl ist jetzt eine Raffinerie mit Gasfackel, auf Stahl ein Stahlwerk mit Hochofen, auf Gold eine Goldmine. Ohne Gebiet ist sie eine Halle für Güter, und stellst du sie um, wird sie ein Technikwerk oder ein Panzerwerk mit Testgelände. Jede bewegt sich auf ihre Art, aber nur, wenn du nah dran bist.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 170)] },
      me: { x: 80, y: 80, box: [0, 0, 220, 180], troops: 900000, gold: 90000000, build: [[UT.CITY, 60, 84, 12]].concat([0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return [UT.FACTORY, 106 + i % 3 * 17, 66 + Math.floor(i / 3) * 14, 12]; })) },
      foes: [{ name: 'Varnholm', x: 260, y: 80, box: [220, 0, 300, 180], troops: 900000, gold: 60000000, build: [[UT.CITY, 260, 80, 14]] }],
      allow: ALL, quest: none, cam: [123, 80, 17],
      sites: [[106, 66, 'oel', 1], [123, 66, 'eisen', 1], [140, 66, 'gold', 1], [106, 80, 'oel', 1], [123, 80, 'eisen', 1], [140, 80, 'gold', 1]],
      events: [[1, function (Q) {   // the first six live from the ground there, the others make something
        const F = Q.me.units.filter(function (u) { return u.type === UT.FACTORY; }); Q.me.st = { oel: 5e6, stahl: 5e6, elek: 5e6 };
        ['raw', 'raw', 'raw', 'raw', 'raw', 'raw', 'ware', 'elek', 'panzer'].forEach(function (k, i) { F[i].site = i < 6 ? i : -1; F[i].prod = k; });
      }]],
      loop: null
    },
    {
      n: 315, date: '26.12.2026', title: 'Rework: Luftkämpfe, und jede Waffe startet, wehrt sich und trifft anders', lang: true, rework: true, pixel: true, eco: true, jagd: true, fog: false,
      text: 'Jäger zweier Gegner liefern sich jetzt richtige Luftkämpfe: Sie kurven umeinander, werfen Täuschkörper und schiessen mit Kanone und Raketen. Jedes Modell hat seine Stärke: Der F-16 ist wendig, der F-15 fliegt weit, der F-47 am weitesten. Schiffe wehren sich mit Kanone oder Raketen, je nach Ausrüstung. Und Marschflugkörper, Kurzstreckenrakete und Atomrakete starten und treffen jede auf ihre Art. (Abfangjäger sind seit dem 28.12. testweise ausgeschaltet.)',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 900000000, build: [[3.5, 150, 38, 10], [UT.SILO, 122, 36, 8], [UT.CITY, 90, 26, 12], [UT.CITY, 200, 26, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 900000000, build: [[3.5, 150, 164, 10], [UT.CITY, 118, 166, 14], [UT.FACTORY, 180, 168, 14], [UT.CITY, 220, 176, 10]] }],
      allow: ALL, quest: none, cam: [150, 92, 7],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0]; for (const q of [p, f]) { q.st = { oel: 5e6, stahl: 5e6, elek: 5e6 }; q.tech = q.tech || {}; }
        for (const k of ['Lzerst2', 'Laegis1', 'Lverb1', 'Lagm1', 'Lagm2', 'Lcruise1', 'Lcruise2', 'Lsrbm1', 'Latom1', 'Ljaeger2', 'Ljaeger3', 'Lbomber1']) for (const q of [p, f]) g.techDone(q, k);
        for (const e of [[150, 70, 3, ''], [140, 78, 0, 'luft'], [160, 78, 0, ''], [150, 86, 0, 'luft']]) { const u = Q.ship(p, e[0], e[1], e[2]); if (!u) continue; u.fit = e[3]; u.mk = 3; u.hp = g.shipFull(u); }
        g.declareWar(p, f); g.declareWar(f, p);
      }]],
      loop: [3, 11, function (Q, k) {
        const g = Q.g, p = Q.me, f = Q.foe[0], A = p.units.find(function (u) { return u.type === UT.SILO && u.cls === 1; }), B = f.units.find(function (u) { return u.type === UT.SILO && u.cls === 1; }), W = p.units.filter(function (u) { return u.type === UT.WARSHIP; }); if (!A || !B) return;
        for (const u of W) u.hp = g.shipFull(u); for (const u of f.units.concat(p.units)) if (u.type <= UT.CLOAK && u.built && u.level < 8) u.level = 8;
        A.amk = { 26: 2 + k % 3 }; B.amk = { 26: 2 + (k + 1) % 3 }; g.hangar(A)[UT.FIGHTER] = g.hangar(B)[UT.FIGHTER] = 8; p.gold = f.gold = 9e8;
        const n = k % 5;
        if (n === 0 || n === 3) { A.capAt = B.capAt = 0; A.calm = B.calm = 0; g.setPost(p, A, 101 * g.W + 150); g.setPost(f, B, 99 * g.W + 150); }
        else if (n === 1) { Q.fire(p, UT.CRUISE, 180, 168); const s = p.units.find(function (u) { return u.type === UT.SILO && !u.cls && u.built; }); if (s) g.launch(p, UT.SRBM, s, g.levelTile(118, 166)); }
        else if (n === 2) { const t = W.find(function (u) { return u.cls === 3; }) || W[0]; if (t) for (let i = 0; i < 6; i++) g.raid(f, B, t, i); }
        if (n === 3) { Q.fire(f, UT.BOMBER, 200, 26); g.raid(p, A, f.units.find(function (u) { return u.type === UT.FACTORY; }) || B, 0); }
        if (n === 4) Q.fire(p, UT.ATOM, 220, 178);
      }]
    },
    {
      n: 313, date: '26.12.2026', title: 'Rework: Keine Zeitsperren mehr, nur noch der Preis zählt', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Nichts öffnet mehr erst nach 15, 30 oder 45 Minuten. Jede Forschung ist frei, sobald die Stufe davor fertig ist und du sie bezahlen kannst. Wer eine hohe Stufe als Erster forscht, zahlt am meisten. Jedes Land, das sie hat, macht sie für dich billiger. Atomwaffen brauchen nur Forschung, ein Silo und Gold. Verbündete teilen Sicht und Radar sofort, und das Ende hängt nicht mehr an der Uhr: Wer 25 % des Landes hat, gewinnt.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 300000000, build: [[UT.CITY, 110, 26, 8], [UT.FACTORY, 80, 26, 5], [UT.SILO, 150, 26, 5]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 30000000, build: [[UT.CITY, 150, 180, 8], [UT.FACTORY, 200, 176, 5]] }],
      allow: ALL, quest: none, cam: [150, 100, 4],
      events: [[1, function (Q) { const g = Q.g, p = Q.me, c = p.units.find(function (u) { return u.type === UT.CITY; }); p.tech = {}; c.uni = 1; g.techDone(p, 'Latom1'); g.declareWar(p, Q.foe[0]); }]],
      loop: [3, 60, function (Q) { const u = Q.foe[0].units.find(function (v) { return v.type === UT.CITY; }); if (u) Q.g.build(Q.me, UT.ATOM, u.tile); }]
    },
    {
      n: 312, date: '26.12.2026', title: 'Rework: Schiffe fahren sauber nebeneinander, ihre Ausrüstung ist zu sehen', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Kriegsschiffe liegen auf der Karte nicht mehr übereinander, sie weichen sich sichtbar aus. Die Ausrüstung steht auf dem Deck: weisse Werfer gegen Flugzeuge, ein Helikopter gegen U-Boote, grüne Startkisten gegen die Küste. Werfer drehen sich zum Ziel. Flugzeuge auf dem Träger sind jetzt klein, und A-10 schiessen nur noch auf den Gegner.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 90000000, build: [[UT.CITY, 110, 26, 8], [UT.PORT, 120, 43, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 90000000, build: [[3.5, 160, 176, 8], [UT.CITY, 200, 180, 8]] }],
      allow: ALL, quest: none, cam: [150, 88, 9],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me; G.allLines(p.tech = {});
        const l = [[128, 80, 0, 'luft'], [128, 87, 0, 'luft'], [128, 94, 0, 'jagd'], [172, 80, 0, 'land'], [172, 87, 1, 'land'], [172, 94, 0, 'luft'], [150, 72, 3, '']].map(function (e) { const u = Q.ship(p, e[0], e[1], e[2]); u.fit = e[3]; u.mk = 3; u.hp = g.shipFull(u); return u.id; }); Q.fleet = l;
      }]],
      loop: [2, 17, function (Q, k) {
        const g = Q.g, p = Q.foe[0], l = Q.fleet || []; for (let i = 0; i < 6; i++) g.moveWarship(Q.me, (80 + i % 3 * 7) * g.W + ((i < 3) === (k % 2 === 1) ? 168 : 132), l[i]);
        const f = p.units.find(G.isField), cv = Q.me.units.find(function (u) { return u.id === l[6]; }); if (!f || !cv) return; g.hangar(f)[UT.FIGHTER] = 4; cv.hp = g.shipFull(cv); g.hangar(cv)[UT.FIGHTER] = 4; for (let i = 0; i < 2; i++) g.raid(p, f, cv, i);
      }]
    },
    {
      n: 311, date: '26.12.2026', title: 'Rework: Krieg tut weh, und du reparierst per Klick', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Eine getroffene Stadt wartet jetzt mit einem gelben Hammer auf dich: Klick sie an und repariere sie gegen Gold, dann wachsen wieder mehr Truppen. Zerbombte Gleise flicken sich von selbst. Wird ein Flugplatz oder Hafen zerstört, ist weg, was dort steht. Viele Tote machen dein Land kriegsmüde: Fenster «Krieg», dort stellst du auch auf Kriegswirtschaft um.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 170, 180], troops: 500000, gold: 40000000, build: [[UT.CITY, 80, 60, 30], [UT.CITY, 140, 90, 26], [UT.FACTORY, 90, 100, 8], [3.5, 60, 90, 5], [UT.FACTORY, 130, 60, 6]] },
      foes: [{ name: 'Varnholm', x: 240, y: 80, box: [170, 0, 300, 180], troops: 400000, gold: 60000000, build: [[UT.CITY, 240, 80, 10], [UT.SILO, 220, 60, 10], [UT.SILO, 220, 100, 10]] }],
      allow: ALL, quest: none, cam: [110, 80, 6],
      loop: [4, 14, function (Q, k) {
        const g = Q.g, me = Q.me, p = Q.foe[0], l = me.units.filter(function (u) { return u.built && (u.type === UT.CITY || u.type === UT.FACTORY); }), e = g.rails.find(function (o) { return o.a.owner === me; });
        if (k === 1) { me.autoRep = 0; g.hangar(me.units.find(G.isField))[UT.FIGHTER] = 1; g.tire(me, g.maxTroops(me) * 0.4); }
        p.gold = 6e7; const at = k % 2 && e ? e.path[e.path.length >> 1] : l.length ? l[(k >> 1) % l.length].tile : -1; if (at >= 0) for (let i = 0; i < 2; i++) g.build(p, UT.CRUISE, at);
      }]
    },
    {
      n: 310, date: '26.12.2026', title: 'Rework: Handeln, schicken, Druck machen', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Öffne oben «Verträge». Zuerst wählst du ein Land, dann was: handeln, schicken (Gold, Öl, Stahl, Panzer) oder Druck machen. Bomben, versenkte Frachter und verlorenes Land machen Druck, bis ein Land wieder Öl liefert. (Häfen blockieren gibt es seit dem 30.12. nicht mehr.) Hier sperren deine Schiffe die Seewege von Selvia.',
      map: STRAIT, sites: [[70, 22, 'eisen', 3], [230, 178, 'oel', 3], [80, 176, 'kupfer', 2]],
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 500000, gold: 60000000, build: [[UT.CITY, 110, 24, 8], [UT.FACTORY, 72, 26, 6], [UT.PORT, 150, 43, 6]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 152, 300, 200], troops: 300000, gold: 9000000, build: [[UT.CITY, 200, 178, 5], [UT.FACTORY, 228, 174, 10], [UT.PORT, 150, 157, 6], [UT.PORT, 230, 157, 4]] }],
      allow: ALL, quest: none, cam: [190, 140, 6],
      events: [[1, function (Q) {
        const g = Q.g, f = Q.foe[0]; for (const e of [[140, 124, 0], [155, 122, 1], [218, 126, 0], [238, 124, 1]]) { const u = Q.ship(Q.me, e[0], e[1], e[2]); u.hp = g.shipFull(u); }
        Q.me.st = { oel: 5e5, stahl: 3e6, elek: 1e6 }; f.st = { oel: 5e6, stahl: 2e5, elek: 1e6 }; g.declareWar(Q.me, f); g.hunt(Q.me, f);
      }]]
    },
    {
      n: 309, date: '26.12.2026', title: 'Rework: Späher melden, wenn sich Truppen sammeln', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Ein Land greift nicht mehr aus dem Nichts an: Es sammelt vorher 25 bis 45 Sekunden lang Truppen. Mit einem Radar oder einem Spion siehst du ein rotes Zeichen an der Stelle und hast Zeit, dort Gräben zu ziehen. Hier sammelt Varnholm im Osten.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 500000, gold: 60000000, build: [[UT.CITY, 80, 80, 12], [UT.CITY, 120, 60, 8], [UT.FACTORY, 60, 110, 6], [4.7, 108, 96, 3]] },
      foes: [{ name: 'Varnholm', x: 220, y: 80, box: [149, 0, 300, 180], troops: 600000, gold: 60000000, build: [[UT.CITY, 210, 80, 12], [UT.CITY, 250, 50, 8], [UT.FACTORY, 240, 110, 6]] }],
      allow: ALL, quest: none, cam: [140, 80, 5],
      loop: [3, 1, function (Q, k) {
        const g = Q.g, p = Q.foe[0], e = p.gath;
        if (k === 1) g.techDone(Q.me, 'Lradar1');
        if (k % 75 === 1) g.gather(p, Q.me); else if (e && g.ticks >= e.at) { p.gath = null; g.attack(p, Q.me.id, p.troops * 0.4, -1, 80 * g.W + 118, 2); }
      }]
    },
    {
      n: 308, date: '26.12.2026', title: 'Rework: Gräben zeichnen, statt überall ein unsichtbarer Schild', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Der Krieg an Land ist neu. Offenes Land fällt zügig, langsam wird es nur dort, wo jemand verteidigt: in Gräben und in grossen Städten. Drück V oder «Graben ziehen» und zeichne eine Linie. Haubitzen, Bomben und A-10 brechen Gräben auf. Auf beiden Seiten sterben weniger Truppen. Ein Angriff auf der ganzen Front mit wenig Truppen kostet viel, ein Keil ist besser. Klick oben links auf die Kriegskosten: Dort steht, wie der Krieg läuft und was dir fehlt.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 900000, gold: 90000000, build: [[UT.CITY, 80, 80, 14], [UT.CITY, 120, 50, 10], [UT.FACTORY, 60, 110, 8], [3.5, 110, 100, 8]] },
      foes: [{ name: 'Varnholm', x: 220, y: 80, box: [149, 0, 300, 180], troops: 700000, gold: 60000000, build: [[UT.CITY, 200, 80, 14], [UT.CITY, 250, 50, 8], [UT.FACTORY, 240, 110, 6]] }],
      allow: ALL, quest: none, cam: [150, 80, 6],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = Q.foe[0], w = 75, l = [], m = []; p.tech = {}; f.tech = {};
        for (const k of ['Lwehr1', 'Lartil1', 'Lerdk1', 'Langriff1']) g.techDone(p, k); for (const k of ['Lwehr1', 'Lartil1']) g.techDone(f, k);
        for (let i = 0; i < 15; i++) { l.push((12 + i) * w + 39 + (i > 4 && i < 10 ? 1 : 0)); m.push((13 + i) * w + 35 - (i > 8 ? 1 : 0)); }
        g.trench(f, l); g.trench(p, m); p.tank = 10; p.st = { oel: 5e6, stahl: 5e6, elek: 5e6 };
      }]],
      loop: [25, 70, function (Q) { const g = Q.g, p = Q.me, f = Q.foe[0]; p.troops = Math.max(p.troops, 900000); p.tank = 10; g.attack(p, f.id, p.troops * 0.45, -1, 82 * g.W + 192, 2, 82 * g.W + 147); const a = p.units.find(G.isField); if (a) { g.hangar(a)[UT.CAS] = 4; g.build(p, UT.CAS, 82 * g.W + 154, 0); } }]
    },
    {
      n: 307, date: '26.12.2026', title: 'Rework: Gegen jede Waffe gibt es eine Antwort', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Schiffe bekommen im Hafen eine Ausrüstung: Geschütze, Flugabwehr, U-Jagd oder Landziel-Raketen. Jäger greifen Schiffe und Gebäude aus der Ferne an. Neu ist auch die Flugabwehrkanone: schnell aufgestellt und wieder einzusammeln. Hier greifen Jäger aus dem Süden deinen Träger an, und seine Begleiter wehren sich.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 90000000, build: [[3.5, 90, 26, 8], [UT.CITY, 110, 26, 8], [UT.PORT, 120, 43, 8], [UT.FACTORY, 150, 30, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 90000000, build: [[3.5, 160, 176, 8], [UT.CITY, 200, 180, 8], [UT.SAM, 130, 170, 3]] }],
      allow: ALL, quest: none, cam: [150, 70, 6],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me; p.tech = {}; for (const k of ['Lzerst2', 'Laegis1', 'Laegis2', 'Lujagd1', 'Lseel1', 'Lkanone1', 'Lkanone2', 'Lagm1', 'Lagm2', 'Lverb1', 'Lkanone4', 'Ljaeger2', 'Ljaeger3', 'Lerdk1']) g.techDone(p, k);
        const s = [[150, 72, 3, ''], [140, 80, 0, 'luft'], [162, 80, 0, 'luft'], [152, 92, 0, 'land']].map(function (e) { const u = Q.ship(p, e[0], e[1], e[2]); u.fit = e[3]; u.mk = 3; u.hp = g.shipFull(u); return u; });
        for (const u of s.slice(1)) u.fol = s[0].id;
        for (const x of [141, 160]) { const k = g.build(p, UT.SAM, 36 * g.W + x, 3); if (k) k.level = 3; }
        g.hangar(s[0])[UT.FIGHTER] = 4; const f = p.units.find(function (u) { return u.type === UT.SILO && u.cls === 1; }); g.hangar(f)[UT.FIGHTER] = 4;
      }]],
      loop: [4, 8, function (Q, k) {
        const g = Q.g, p = Q.foe[0], f = p.units.find(G.isField), cv = Q.me.units.find(function (u) { return u.type === UT.WARSHIP && u.cls === 3; }), house = Q.me.units.find(function (u) { return u.type === UT.FACTORY; }); if (!f) return;
        G.allLines(p.tech || (p.tech = {})); f.amk = { 26: 2 + k % 4 }; g.hangar(f)[UT.FIGHTER] = 8; if (cv) { cv.hp = g.shipFull(cv); g.hangar(cv)[UT.FIGHTER] = 4; }
        const tg = k % 2 ? house : cv; if (tg) for (let i = 0; i < 4; i++) g.raid(p, f, tg, i);
      }]
    },
    {
      n: 306, date: '26.12.2026', title: 'Rework: Die Forschung ist ein grosser Baum auf dem ganzen Bildschirm', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Drück den Knopf «Forschung». Oben wählst du den Bereich: Land, Luft, See, Raketen und Abwehr, Wirtschaft. Links ist früh, rechts ist spät. Klick auf ein Kästchen, dann steht rechts, was es tut, was es kostet, wogegen es hilft und wo du es danach kaufst. Unten wählst du pro Bereich einen von zwei Wegen. «Dein Gegner» zeigt, was er hat und was dagegen hilft.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 60000000, build: [[3.5, 150, 26, 4], [UT.CITY, 110, 26, 8], [UT.PORT, 120, 43, 5], [UT.FACTORY, 80, 26, 5]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 30000000, build: [[UT.CITY, 200, 180, 4], [3.5, 150, 176, 6], [UT.SAM, 170, 176, 4]] }],
      allow: ALL, quest: none, cam: [150, 60, 4],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, c = p.units.find(function (u) { return u.type === UT.CITY; }); p.tech = {}; c.uni = 1; g.langEarly = 9000; g.declareWar(p, Q.foe[0]); g.hangar(Q.foe[0].units.find(G.isField))[UT.BOMBER] = 6;
        for (const k of ['Langriff1', 'Lwehr1', 'Ljaeger2', 'Lzerst2', 'Lcruise1', 'Lindu1', 'Lstadt1', 'Lflak1', 'Lradar1']) g.techDone(p, k); g.research(p, 'Lagm1', -1);
      }]]
    },
    {
      n: 305, date: '26.12.2026', title: 'Rework: Jedes Flugzeug-Modell sieht anders aus', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Bisher sahen alle Jäger gleich aus, und der Tarnbomber war eine Mischung aus Nighthawk und B-2. Jetzt hat jedes Modell seine eigene Form: F-4, F-16, F-15, F-22 und F-47, dazu B-47, B-52, B-1B und Tu-160, und F-117, B-2 und B-21. Du siehst sie in der Luft, auf dem Flugplatz, beim Kaufen und in der Forschung. Die Flügelspitzen haben die Farbe des Besitzers. Hier fliegen alle nacheinander vorbei.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 90000000, build: [[3.5, 150, 26, 8], [UT.CITY, 110, 26, 8], [UT.CITY, 200, 24, 8]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 90000000, build: [[3.5, 160, 176, 8], [UT.CITY, 200, 180, 8]] }],
      allow: ALL, quest: none, cam: [150, 90, 6],
      loop: [3, 7, function (Q, k) {
        const g = Q.g, f = Q.foe[0], a = Q.me.units.find(G.isField), b = f.units.find(G.isField), n = k % 7; if (!a || !b) return; G.allLines(f.tech || (f.tech = {}));
        g.hangar(a)[UT.FIGHTER] = 6; a.amk = { 26: 1 + k % 5 }; const h = g.hangar(b); h[UT.BOMBER] = 3; h[UT.STEALTH] = 3; b.amk = { 23: 1 + n % 4, 24: 1 + (n + 2) % 3, 26: 5 }; h[UT.FIGHTER] = 2;
        Q.fire(f, n < 4 ? UT.BOMBER : UT.STEALTH, n % 2 ? 110 : 200, 25);
      }]
    },
    {
      n: 304, date: '26.12.2026', title: 'Rework: Forschung in klaren Linien, Modelle kaufen und umrüsten', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Kein Baum mehr: Jede Sache ist eine Linie mit bis zu 5 Stufen. Neue Modelle schaltest du in der Forschung frei, zum Beispiel vom F-4 bis zum F-47 oder von der Dreadnought bis zum Arsenalschiff. Kaufen musst du sie danach selber. Alte Flugzeuge rüstest du am Flugplatz um, alte Schiffe beim Hafen, Panzer in der Fabrik. Hier ist der F-16 schon erforscht: Klick auf deinen Flugplatz und rüste um.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 60000000, build: [[3.5, 150, 26, 4], [UT.CITY, 110, 26, 8], [UT.PORT, 120, 43, 5], [UT.FACTORY, 80, 26, 5]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 30000000, build: [[UT.CITY, 200, 180, 4]] }],
      allow: ALL, quest: none, cam: [150, 60, 4],
      events: [[1, function (Q) {
        const g = Q.g, p = Q.me, f = p.units.find(G.isField), c = p.units.find(function (u) { return u.type === UT.CITY; }); p.tech = {}; c.uni = 1; g.langEarly = 9000;
        g.hangar(f)[UT.FIGHTER] = 3; f.amk = { 26: 1 }; g.techDone(p, 'Ljaeger2'); g.techDone(p, 'Lzerst2'); g.build(p, UT.WARSHIP, 60 * g.W + 120, 0); g.research(p, 'Ljaeger3', -1);
      }]]
    },
    {
      n: 303, date: '26.12.2026', title: 'Rework: Du bestimmst, was eine Fabrik herstellt', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Klick auf eine Fabrik und wähle ihr Produkt: den Rohstoff ihres Gebiets, einfache Güter, Technik aus Stahl und Gold oder Panzer. Was sich lohnt, steht dabei. Hier macht links eine Fabrik Stahl und die andere daraus Technik.',
      map: { w: 300, h: 180, seed: 1003, rough: 4, shapes: [rect(8, 8, 292, 150)] }, sites: [[80, 60, 'eisen', 3], [220, 60, 'kupfer', 2]],
      me: { x: 150, y: 80, box: [0, 0, 300, 180], troops: 200000, gold: 20000000, build: [[UT.CITY, 150, 80, 8], [UT.FACTORY, 84, 62, 8], [UT.FACTORY, 130, 96, 7], [UT.CITY, 200, 100, 5]] },
      foes: [], allow: ALL, quest: none, cam: [140, 80, 5],
      events: [[1, function (Q) { const f = Q.me.units.filter(function (u) { return u.type === UT.FACTORY; }); Q.me.st = { oel: 0, stahl: 900000, elek: 0 }; Q.g.setProd(Q.me, f[1].id, 'elek'); }]]
    },
    {
      n: 301, date: '26.12.2026', title: 'Rework: Klare Farben, saubere Front, Ausrufezeichen am richtigen Ort', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Die Länder haben jetzt auf jeder Zoomstufe dieselbe Farbe: Zoom einmal von ganz weit bis ganz nah. Die Front rückt gleichmässig vor und springt nicht mehr zurück. Und das rote Ausrufezeichen steht genau dort, wo der Gegner bei dir einbricht. Hier greift Varnholm von rechts an.',
      map: { w: 300, h: 160, seed: 1001, shapes: [rect(8, 8, 292, 152)] },
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 200000, gold: 5000000, build: [[UT.CITY, 60, 80, 6]] },
      foes: [{ name: 'Varnholm', x: 220, y: 80, box: [150, 0, 300, 160], troops: 700000, build: [[UT.CITY, 230, 80, 6]] }],
      allow: ALL, quest: none, cam: [150, 80, 5],
      loop: [2, 20, function (Q) { const p = Q.foe[0]; if (p.troops < 500000) p.troops = 700000; Q.push(p, Q.me, 0.5, 100, 40); }]
    },
    {
      n: 302, date: '26.12.2026', title: 'Rework: Verträge und Weltmarkt', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Öl treibt Schiffe, Flugzeuge und Panzer an, Stahl und Technik stecken in jeder Waffe. Was dir fehlt, kaufst du von selbst auf dem Weltmarkt, aber teurer. Billiger geht es mit einem Vertrag: Drück oben auf die Leiste, dann «Handel». Selvia im Süden hat zu viel Öl und liefert dir hier schon. Bei Krieg platzt der Vertrag. Mit Shift + B siehst du, was auf Zügen und Schiffen unterwegs ist.',
      map: STRAIT, sites: [[70, 22, 'eisen', 3], [230, 178, 'oel', 3], [80, 176, 'kupfer', 2]],
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 20000000, build: [[UT.CITY, 110, 24, 6], [UT.FACTORY, 72, 26, 6], [UT.PORT, 150, 43, 6]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 152, 300, 200], troops: 300000, gold: 9000000, build: [[UT.CITY, 200, 178, 5], [UT.FACTORY, 228, 174, 10], [UT.PORT, 150, 157, 6]] }],
      allow: ALL, quest: none, cam: [150, 100, 3],
      events: [[0, function (Q) { const f = Q.foe[0]; Q.me.war = {}; f.war = {}; for (const p of [Q.me, f]) { if (p.embargo) p.embargo.clear(); if (p.rel) p.rel.clear(); } }]],
      loop: [10, 5, function (Q) { if (!Q.g.deals.length) Q.g.makeDeal(Q.me, Q.foe[0], 'oel', false); }]
    },
    {
      n: 299, date: '26.12.2026', title: 'Rework: Panzer für den Bodenkrieg', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Panzer kaufst du im Wirtschaftsfenster unter «Armee». Sie fahren bei deinen Angriffen von selbst mit: Du verlierst weniger Truppen und kommst schneller voran. Verteidigen sie, wird es für den Gegner teuer. Panzer brauchen Stahl zum Bauen und Öl zum Fahren, und im Krieg gehen sie langsam kaputt. Hier rollen 12 Panzer mit gegen Varnholm.',
      map: { w: 300, h: 160, seed: 999, shapes: [rect(8, 8, 292, 152)] }, sites: [[60, 50, 'eisen', 3]],
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 900000, gold: 20000000, build: [[UT.CITY, 60, 90, 8], [UT.FACTORY, 62, 54, 8]] },
      foes: [{ name: 'Varnholm', x: 220, y: 80, box: [150, 0, 300, 160], troops: 500000, build: [[UT.CITY, 230, 80, 6]] }],
      allow: ALL, quest: none, cam: [150, 80, 5],
      loop: [2, 25, function (Q) { if ((Q.me.tank || 0) < 12) Q.me.tank = 12; if (Q.me.troops < 500000) Q.me.troops = 900000; Q.push(Q.me, Q.foe[0], 0.5, 200, 80); }]
    },
    {
      n: 298, date: '26.12.2026', title: 'Rework: Flugzeuge gehören dir, Jäger starten langsamer und schiessen weiter', lang: true, rework: true, pixel: true, eco: true, jagd: true, fog: false,
      text: 'Flugzeuge kaufst du einmal, dann stehen sie auf deinem Flugplatz: Jäger, Bomber, Tarnbomber und Aufklärer. Du kannst sie verlegen, verkaufen oder einem Verbündeten schenken. Alle Flugzeuge fliegen langsamer und weniger weit. Ein Jäger braucht 3 Sekunden für den Start, dafür trifft seine Rakete von weiter weg. Hier kommt immer wieder ein Bomber aus dem Süden. (Abfangjäger sind seit dem 28.12. testweise ausgeschaltet.)',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 20000000, build: [[3.5, 150, 26, 4], [UT.CITY, 110, 26, 5]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 30000000, build: [[3.5, 160, 176, 6], [UT.CITY, 200, 180, 4]] }],
      allow: ALL, quest: none, cam: [150, 90, 4],
      loop: [6, 18, function (Q) {
        const g = Q.g; Q.foe[0].tech = { luft4: 1 }; for (const p of [Q.me, Q.foe[0]]) for (const u of p.units) if (G.isField(u)) { const a = g.hangar(u); if (p === Q.me) { if (a[UT.FIGHTER] < 4) a[UT.FIGHTER] = 4; } else if (a[UT.BOMBER] < 2) a[UT.BOMBER] = 2; }
        Q.fire(Q.foe[0], UT.BOMBER, 110, 26);
      }]
    },
    {
      n: 297, date: '26.12.2026', title: 'Rework: Flugabwehr fängt Marschflugkörper ab', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Eine Flugabwehr schiesst auf jeden Marschflugkörper, der durch ihren Kreis fliegt, solange sie Raketen hat. (Seit dem 31.12. trifft nicht jeder Schuss, siehe «Flugabwehr wie in echt».) Gegen Bomber hilft sie auch, gegen Atomraketen die Raketenabwehr. Wer trotzdem durchkommen will, muss viele auf einmal schicken. Hier fliegen Marschflugkörper auf deine Stadt.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 200000, gold: 20000000, build: [[UT.CITY, 150, 24, 40], [UT.CITY, 120, 22, 40], [UT.SAM, 122, 29, 12], [UT.SAM, 150, 31, 12]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 200000, gold: 30000000, build: [[UT.SILO, 150, 176, 8], [UT.CITY, 200, 180, 4]] }],
      allow: ALL, quest: none, cam: [150, 90, 4], events: [[1, function (Q) { Q.foe[0].tech = {}; Q.g.techDone(Q.foe[0], 'Lcruise1'); }]],
      loop: [2, 9, function (Q, k) { for (const u of Q.me.units) if (u.type === UT.CITY && u.level < 40) u.level = 40; Q.fire(Q.foe[0], UT.CRUISE, k % 2 ? 120 : 150, k % 2 ? 22 : 24); if (k % 3 === 2) Q.fire(Q.foe[0], UT.CRUISE, 150, 24); }]
    },
    {
      n: 296, date: '26.12.2026', title: 'Rework: Ein Land kann aufgeben', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Ein Krieg hat jetzt ein Ende, wie in echt. Jedes Land hat einen Kriegswillen. Er sinkt, wenn es Land, Städte und vor allem die Hauptstadt verliert. Bei null hisst es die weisse Flagge und wehrt sich nicht mehr. Fahr mit der Maus über einen Gegner, dann siehst du seinen Willen. Deshalb: Nimm zuerst die Hauptstadt. Hier fällt gleich Brenna.',
      map: { w: 300, h: 160, seed: 996, shapes: [rect(8, 8, 292, 152)] },
      me: { x: 80, y: 80, box: [0, 0, 190, 160], troops: 1500000, gold: 5000000, build: [[UT.CITY, 80, 80, 10]] },
      foes: [{ name: 'Brenna', x: 240, y: 80, box: [190, 0, 300, 160], troops: 60000, build: [[UT.CITY, 215, 80, 4], [UT.CITY, 265, 50, 2]] }],
      allow: ALL, quest: none, cam: [200, 80, 5],
      loop: [2, 10, function (Q) { if (Q.foe[0].alive) Q.push(Q.me, Q.foe[0], 0.4, 215, 80); }]
    },
    {
      n: 295, date: '26.12.2026', title: 'Rework: Kleine Angriffe bringen nichts mehr', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Schluss mit den ständigen kleinen Angriffen: Wer mit weniger als einem Fünftel deiner Truppen kommt, wird von der Heimatabwehr aufgerieben, ohne dass du etwas tun musst. Es gibt dafür auch keinen Alarm mehr, nur eine ruhige Zeile. Für dich gilt dasselbe: Greif richtig an oder gar nicht. Beim Zielen steht, wie viele Truppen du mindestens brauchst.',
      map: { w: 300, h: 160, seed: 995, shapes: [rect(8, 8, 292, 152)] },
      me: { x: 80, y: 80, box: [0, 0, 180, 160], troops: 900000, gold: 5000000, build: [[UT.CITY, 80, 80, 10]] },
      foes: [{ name: 'Varnholm', x: 240, y: 80, box: [180, 0, 300, 160], troops: 200000, build: [[UT.CITY, 240, 80, 4]] }],
      allow: ALL, quest: none, cam: [170, 80, 5],
      loop: [2, 15, function (Q) { const p = Q.foe[0]; p.troops = Math.max(p.troops, 200000); Q.push(p, Q.me, 0.2, 150, 80); }]
    },
    {
      n: 294, date: '26.12.2026', title: 'Rework: Gebiete, Güter und die neue Wirtschaft', lang: true, rework: true, pixel: true, eco: true, fog: false,
      text: 'Überall auf der Erde liegen Gebiete: Öl, Stahl und Gold, mit 1 bis 3 Sternen. Eine Fabrik dort bringt viel mehr als irgendwo sonst. Öl und Stahl brauchst du für Waffen, Gold ist einfach Geld. Reines Land bringt fast nichts mehr, Städte, Fabriken und Häfen zählen. Oben siehst du dein Einkommen und deine Vorräte, ein Klick darauf öffnet die Wirtschaft.',
      map: { w: 300, h: 180, seed: 994, rough: 4, shapes: [rect(8, 8, 292, 150)] }, sites: [[80, 60, 'oel', 3], [150, 45, 'eisen', 2], [215, 70, 'gold', 2], [120, 115, 'gold', 1]],
      me: { x: 150, y: 80, box: [0, 0, 300, 180], troops: 300000, gold: 12000000, build: [[UT.CITY, 115, 80, 5], [UT.CITY, 180, 80, 4], [UT.FACTORY, 84, 66, 5], [UT.FACTORY, 154, 50, 4], [UT.PORT, 160, 146, 3]] },
      foes: [], allow: ALL, quest: none, cam: [150, 80, 5]
    },
    {
      n: 292, date: '25.12.2026', title: 'Pixel-Version: Nationen geben ihr Gold klüger aus', lang: true, rework: true, pixel: true, fog: false,
      text: 'Mit «Rework» planen Nationen, was sie bauen: Sie wägen ab, was ihnen fehlt, sparen auf ein grosses Ziel und bauen öfter aus. Statt vieler gleicher Städte und Schiffe gibt es Flugplätze, Radar, Flugabwehr, U-Boote und ab Minute 30 Träger. Ihre Schiffe fahren zusammen, im Krieg vor deine Häfen. Jede Nation hat eine Vorliebe: Land, Meer, Luft, Raketen oder Handel. Hier liebt Selvia im Süden das Meer. Schau zu, was sie baut.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 300000, gold: 30000000, build: [[UT.CITY, 60, 24, 8], [UT.CITY, 230, 24, 6], [UT.PORT, 150, 43, 4], [UT.SAM, 90, 24, 2]] },
      foes: [{ name: 'Selvia', x: 150, y: 180, box: [0, 152, 300, 200], troops: 300000, gold: 12000000, ai: true, build: [[UT.CITY, 80, 178, 4], [UT.CITY, 210, 178, 3], [UT.PORT, 150, 157, 2]] }],
      allow: ALL, quest: none, cam: [150, 100, 2],
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; const a = Q.foe[0].ai; a.lean = 1; a.skip = {}; }]],
      loop: [3, 10, function (Q) { const p = Q.foe[0], a = p.ai; if (p.gold < 12e6) { p.gold += 4e6; a.purseG += 4e6; } a.foe = Q.me.id; a.foeT = Q.g.ticks; }]
    },
    {
      n: 291, date: '26.12.2026', title: 'Langes Spiel: Städte mit klaren Zahlen', lang: true, fog: false,
      text: 'Jede Stadtstufe bringt 50 000 Gold pro Minute (vorher 1800) und 6000 Truppen. Die Preise steigen gerade: Deine 10. Stufe kostet als Ausbau 1 Million, die 20. kostet 2 Millionen, eine neue Stadt ein Viertel mehr. Drück 1 und fahr über die Karte: Vor dem Bauen steht da, was das Gebäude bringt. Tippe auf eine Stadt für die Liste aller Stufen.',
      map: { w: 240, h: 160, seed: 991, shapes: [rect(8, 8, 232, 152)] },
      me: { x: 120, y: 80, box: [0, 0, 240, 160], troops: 300000, gold: 20000000, build: [[UT.CITY, 80, 80, 5], [UT.CITY, 150, 60, 2], [UT.FACTORY, 115, 85, 1]] },
      foes: [], allow: ALL, quest: none, cam: [110, 82, 6]
    },
    {
      n: 290, date: '26.12.2026', title: 'Langes Spiel: Das Zuggold steht bei der Fabrik', lang: true, fog: false,
      text: 'Das Gold der Züge erscheint jetzt über der Fabrik, die sie losgeschickt hat, nicht mehr über der Stadt. Bei Schiffen ist es der eigene Hafen, bei Flugzeugen der eigene Flugplatz. Tippe auf eine Fabrik, eine Stadt oder einen Hafen: Dort steht, wie viel Gold das Gebäude pro Sekunde bringt. Fabriken verdienen mit Zügen etwa ein Siebtel weniger als vorher.',
      map: { w: 240, h: 160, seed: 990, shapes: [rect(8, 8, 232, 152)] },
      me: { x: 120, y: 80, box: [0, 0, 240, 160], troops: 300000, gold: 2000000, build: [[UT.FACTORY, 95, 80, 3], [UT.CITY, 145, 70, 3], [UT.CITY, 105, 110, 2]] },
      foes: [], allow: ALL, quest: none, cam: [105, 85, 14]
    },
    {
      n: 289, date: '26.12.2026', title: 'Langes Spiel: Nationen forschen in Etappen', lang: true, fog: false, natStages: true,
      text: 'Nationen haben nicht mehr von Anfang an alles erforscht. Die erste Etappe beginnt in Minute 10, dann kommt alle 10 Minuten eine weitere, Schritt für Schritt. Manche setzen auf Angriff, manche auf Abwehr, manche mit Hafen auf Schiffe. Hier läuft gerade die erste Etappe von Varnholm.',
      map: { w: 300, h: 160, seed: 989, shapes: [rect(8, 8, 292, 152)] },
      me: { x: 60, y: 80, box: [0, 0, 120, 160], troops: 400000, gold: 2000000, build: [[UT.CITY, 60, 80, 3]] },
      foes: [{ name: 'Varnholm', x: 210, y: 80, box: [120, 0, 300, 160], troops: 400000, build: [[UT.CITY, 200, 60, 4], [UT.FACTORY, 235, 100, 2]] }],
      allow: ALL, quest: none, cam: [150, 80, 4],
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.natFrom[0]; }]]
    },
    {
      n: 288, date: '26.12.2026', title: 'Langes Spiel: Angriffe kosten dreimal so viel, gross angezeigt', lang: true, zellen: true, fog: false,
      text: 'Ein Angriff kostet jetzt 300 statt 100 Gold pro 1000 Truppen und Sekunde, dafür das ganze Spiel gleich viel. Vorher stieg der Preis mit der Zeit bis auf 400. Gegen Bots gilt die Hälfte, freies Land kostet nichts. Zwei grosse Zahlen bei deiner Armee zeigen, wie viele Truppen angreifen und was das pro Sekunde kostet.',
      map: { w: 300, h: 180, seed: 988, shapes: [rect(6, 8, 130, 172), rect(130, 60, 170, 120), rect(170, 8, 294, 172)] },
      me: { x: 60, y: 90, box: [0, 0, 150, 180], troops: 600000, gold: 5000000 },
      foes: [{ name: 'Varnholm', x: 230, y: 90, box: [150, 0, 300, 180], troops: 700000 }],
      allow: ALL, quest: none, cam: [150, 90, 4],
      loop: [4, 30, function (Q) { Q.g.immuneUntil = 0; Q.me.troops = Math.max(Q.me.troops, 500000); Q.me.gold = Math.max(Q.me.gold, 3000000); if (Q.foe[0]) Q.g.attack(Q.me, Q.foe[0].id, 230000, -1, -1, 0); }]
    },
    {
      n: 287, date: '26.12.2026', title: 'Langes Spiel: Flugplatz und Flugabwehr billiger', lang: true,
      text: 'Ein Flugplatz bis Stufe 5 kostet zusammen 11 statt 24 Millionen, eine Flugabwehr bis Stufe 5 noch 13 statt 17 Millionen. Flugplätze machen Raketensilos nicht mehr teurer und umgekehrt, Radare die Flugabwehr auch nicht. Öffne die Karte des Flugplatzes und schau die Preise an.',
      map: { w: 240, h: 160, seed: 987, shapes: [circ(120, 80, 70)] },
      me: { x: 120, y: 80, r: 64, troops: 120000, gold: 20000000, build: [[UT.CITY, 95, 60, 6], [3.5, 135, 85, 2], [UT.SAM, 100, 105, 2], [UT.SILO, 150, 55, 1]] },
      foes: [], allow: ALL, quest: none
    },
    {
      n: 286, date: '26.12.2026', title: 'Langes Spiel: Raketen und Bomber zerstören Gebäude nicht mehr ganz', lang: true, fog: false,
      text: 'Trifft eine Rakete oder ein Bomber ein Gebäude der Stufe 1, ist es eine Minute ausser Betrieb statt weg. Höhere Stufen kommen bei jedem Gebäude von selbst zurück, auch bei Fabrik, Hafen und Flugplatz. Das kostet ein wenig Gold, und solange bringt es weniger. Ganz zerstören können nur Atomwaffen, oder wer das Land erobert.',
      map: { w: 320, h: 200, seed: 986, shapes: [circ(80, 100, 60), circ(235, 100, 72)] },
      me: { x: 80, y: 100, r: 64, troops: 200000, gold: 3000000, build: [[UT.FACTORY, 70, 70, 1], [UT.FACTORY, 90, 130, 6], [UT.CITY, 60, 105, 4]] },
      foes: [{ name: 'Vellmar', x: 235, y: 100, r: 76, troops: 200000, build: [[UT.SILO, 176, 100, 4]] }],
      allow: ALL, quest: none, cam: [85, 100, 5],
      loop: [4, 80, function (Q) { Q.g.immuneUntil = 0; for (const u of Q.me.units.slice()) if (u.type === UT.FACTORY && u.built) Q.fire(Q.foe[0], UT.CRUISE, u.x, u.y); }]
    },
    {
      n: 285, date: '26.12.2026', title: 'Langes Spiel: Angriffe stehen nicht mehr still', lang: true, zellen: true, fog: false,
      text: 'Mit «Stücke 4×4» stand ein Angriff oft mehrere Sekunden still, obwohl er noch Truppen hatte: Jedes Stück wurde auf einmal bezahlt. Jetzt geht es beim Ausbreiten nach höchstens 0,4 Sekunden weiter, gegen ein Land nach höchstens 1,5. Die Verluste bleiben gleich, auf breiter Front auch das Tempo.',
      map: { w: 300, h: 180, seed: 985, shapes: [rect(6, 8, 130, 172), rect(130, 74, 170, 106), rect(170, 8, 294, 172)] },
      me: { x: 60, y: 90, box: [0, 0, 150, 180], troops: 230000, gold: 50000000 },
      foes: [{ name: 'Varnholm', x: 230, y: 90, box: [150, 0, 300, 180], troops: 600000 }],
      allow: ALL, quest: none, cam: [150, 90, 5],
      loop: [3, 30, function (Q) { Q.g.immuneUntil = 0; Q.me.troops = Math.max(Q.me.troops, 460000); if (Q.foe[0]) Q.g.attack(Q.me, Q.foe[0].id, 230000, -1, -1, 0); }]
    },
    {
      n: 284, date: '25.12.2026', title: 'Pixel-Version: Ausbreiten reagiert sofort (Rework)', lang: true, rework: true, pixel: true, zellen: true, fog: false,
      text: 'Klickst du mit «Rework» auf freies Land, färbt sich das neue Land gleich um. Vorher zog das Bild dem Klick mehr als eine halbe Sekunde hinterher. Am Tempo des Angriffs ändert sich nichts. Klicke selbst ins freie Land.',
      map: { w: 240, h: 160, seed: 984, shapes: [rect(6, 8, 234, 152)] },
      me: { x: 70, y: 80, r: 26, troops: 200000, gold: 1000000 },
      foes: [{ name: 'Varnholm', x: 215, y: 80, r: 12, troops: 60000 }],
      allow: ALL, quest: none, cam: [85, 80, 5],
      loop: [3, 6, function (Q) { Q.me.troops = Math.max(Q.me.troops, 150000); Q.g.attack(Q.me, 0, Q.me.troops * 0.15, -1, -1, 0); }]
    },
    {
      n: 283, date: '25.12.2026', title: 'Pixel-Version: Land behält seine Farbe auch ohne «Rework»', lang: true, pixel: true,
      text: 'Ab einem gewissen Zoom verlor fremdes Land im Nebel seine Farbe und sah aus wie leere Wiese. Das war nur mit «Rework» behoben. Jetzt bleibt die Farbe jedes Landes auf jeder Zoomstufe da, mit und ohne «Rework», und nah ist sie etwas kräftiger. Zoome auf Varnholm und Brenna im Nebel hinein und hinaus.',
      map: { w: 260, h: 160, seed: 1281, rough: 6, shapes: [circ(130, 80, 74)] },
      me: { x: 80, y: 80, box: [0, 0, 100, 160], troops: 150000, gold: 1000000, build: [[UT.CITY, 80, 80, 8]] },
      foes: [{ name: 'Varnholm', x: 160, y: 50, box: [100, 0, 260, 80], troops: 90000 }, { name: 'Brenna', x: 160, y: 110, box: [100, 80, 260, 160], troops: 90000 }],
      allow: ALL, quest: none, cam: [150, 80, 5]
    },
    {
      n: 282, date: '25.12.2026', title: 'Der Keil ist dünner und bleibt nicht mehr hängen', lang: true, pixel: true, zellen: true,
      text: 'Ein Keil ist jetzt zwei Stücke breit, auf der Erde war er vorher dreimal so breit. Er kommt etwa gleich schnell ans Ziel und nimmt unterwegs weniger Land. Verlierst du das Land, an dem er hängt, kommen seine Truppen nach Hause und der Pfeil verschwindet; vorher blieb er oft über eine Minute stehen. Auch ein geplanter Pfeil verschwindet, wenn sein Weg weg ist. Hier startet ein Keil gegen Varnholm, und nach 12 Sekunden schneidet Varnholm ihn ab.',
      map: { w: 260, h: 160, seed: 974, rough: 8, shapes: [circ(130, 80, 74)] },
      me: { x: 80, y: 80, box: [0, 0, 110, 160], troops: 300000, gold: 1000000, build: [[UT.CITY, 80, 80, 8]] },
      foes: [{ name: 'Varnholm', x: 160, y: 80, box: [110, 0, 260, 160], troops: 40000 }],
      allow: ALL, quest: none, cam: [125, 80, 5],
      loop: [5, 12, function (Q, k) {
        const g = Q.g, me = Q.me, W = g.W;
        if (k % 2) { giveBack2(Q, 110); for (let y = 60; y < 100; y++) for (let x = 90; x < 110; x++) if (g.map.land[y * W + x] && g.owner[y * W + x] !== me.id) g.conquer(me, y * W + x); if (me.troops < 200000) me.troops = 300000; g.attack(me, Q.foe[0].id, me.troops * 0.4, -1, 80 * W + 158, 2, 80 * W + 106); }
        else for (let y = 60; y < 100; y++) for (let x = 96; x < 116; x++) if (g.owner[y * W + x] === me.id) g.conquer(Q.foe[0], y * W + x);
      }]
    },
    {
      n: 281, date: '25.12.2026', title: 'Pixel-Version: Transportschiffe fahren ruhiger', lang: true, pixel: true, fog: false,
      text: 'Transport- und Handelsschiffe pendelten auf langen Strecken ständig hin und her. Jetzt ziehen sie auf offenem Wasser eine ruhige Linie und drehen deutlich weniger. Ein wenig Bewegung bleibt. Route und Ankunft sind gleich wie bisher. Hier fährt alle 25 Sekunden ein Boot von Tunesien weit übers Meer zu dir.',
      map: { w: 320, h: 150, seed: 1276, shapes: [rect(4, 20, 60, 146), rect(262, 4, 316, 120)] },
      me: { x: 30, y: 90, box: [0, 0, 70, 150], troops: 200000, gold: 300000 },
      foes: [{ name: 'Tunesien', x: 290, y: 50, box: [255, 0, 320, 150], troops: 300000 }],
      allow: ALL, quest: none, cam: [160, 75, 3],
      loop: [2, 25, function (Q) { Q.boat(Q.foe[0], 58, 110, 4000); }]
    },
    {
      n: 280, date: '25.12.2026', title: 'Langes Spiel: Flugplatz und Abfangjäger ohne Forschung', lang: true, research: true,
      text: 'Den Flugplatz (Taste 9) kannst du jetzt von Anfang an bauen, ohne Forschung. Ab Stufe 3 holen seine Jäger von selbst Marschflugkörper herunter, ab Stufe 5 auch Kurzstreckenraketen, wenn sie rechtzeitig hinkommen. Hier schiesst Varnholm auf deine Stadt.',
      map: { w: 240, h: 160, seed: 978, shapes: [circ(90, 80, 66), circ(205, 80, 28)] },
      me: { x: 90, y: 80, r: 60, troops: 120000, gold: 20000000, build: [[UT.CITY, 80, 60, 6], [3.5, 85, 80, 5]] },
      foes: [{ name: 'Varnholm', x: 205, y: 80, r: 24, troops: 60000, build: [[UT.SILO, 200, 80, 5]] }],
      loop: [4, 9, function (Q, k) { Q.g.immuneUntil = 0; const f = Q.foe[0]; if (f) Q.fire(f, k % 2 ? UT.SRBM : UT.CRUISE, 80, 60); }],
      allow: ALL, quest: none,
      tips: [{ text: 'Der Flugplatz ist gleich baubar.', el: hot(3.5) }]
    },
    {
      n: 279, date: '25.12.2026', title: 'Pixel-Version: Saubere Symbole für Flugzeuge, Raketen und Schiffe', lang: true, rework: true, pixel: true,
      text: 'Weit herausgezoomt zeigen Flugzeuge, Raketen und Schiffe jetzt einheitliche, glatte Symbole: ein klarer Umriss in der Farbe des Besitzers mit weissem Rand. Jede Art hat ihre eigene Form, Atomwaffen tragen gelbe Punkte. Zoome hinaus, um sie zu sehen.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[3.5, 176, 26, 15], [UT.SILO, 120, 26, 20], [UT.CITY, 90, 28, 9], [UT.CITY, 210, 26, 14]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, gold: 30000000, build: [[3.5, 150, 172, 20], [UT.CITY, 190, 184, 20], [UT.CITY, 100, 180, 20]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; Q.ship(Q.me, 140, 74, 3); }]],
      loop: [3, 7, function (Q, k) {
        const foe = Q.foe[0]; if (!foe) return; if (foe.gold < 1e7) foe.gold = 3e7; if (Q.me.gold < 1e7) Q.me.gold = 3e7;
        if (k % 2 === 0) Q.fire(foe, UT.BOMBER, k % 4 ? 210 : 90, 27); else Q.fire(Q.me, UT.BOMBER, k % 4 === 1 ? 190 : 100, 183);
        if (k % 3 === 1) Q.fire(Q.me, k % 2 ? UT.CRUISE : UT.ATOM, 150, 172);
      }]
    },
    {
      n: 278, date: '25.12.2026', title: 'Langes Spiel: Bombardierte Städte reparieren sich, das kostet Gold', lang: true, fog: false,
      text: 'Verliert eine Stadt durch einen Treffer Stufen, repariert sie sich danach von selbst: Rauch und ein gelber Balken zeigen es, die Stufen kommen eine nach der anderen zurück. Das kostet ein wenig Gold, und bis alles fertig ist, wachsen dort nur halb so viele Truppen. Ohne Gold wartet die Reparatur. Eine Stadt auf Stufe 1 oder unter einer Wasserstoffbombe ist weiterhin ganz weg.',
      map: { w: 320, h: 200, seed: 974, shapes: [circ(80, 100, 60), circ(235, 100, 72)] },
      me: { x: 80, y: 100, r: 64, troops: 200000, gold: 2000000, build: [[UT.CITY, 70, 70, 10], [UT.CITY, 90, 130, 8]] },
      foes: [{ name: 'Vellmar', x: 235, y: 100, r: 76, troops: 200000, build: [[UT.SILO, 176, 100, 3]] }],
      allow: ALL, quest: none, cam: [85, 100, 5],
      loop: [4, 100, function (Q) { const c = Q.me.units.find(function (u) { return u.type === UT.CITY && u.y < 100; }); Q.g.immuneUntil = 0; if (c) Q.fire(Q.foe[0], UT.CRUISE, c.x, c.y); }]
    },
    {
      n: 277, date: '25.12.2026', title: 'Pixel-Version: Gold vom Zug springt sauber hoch', lang: true, pixel: true,
      text: 'Bringt ein Zug, Handelsschiff oder Frachtflugzeug Gold, springt eine klare goldene Zahl hoch, mit ein paar Funken und ohne Münze. Kommt am gleichen Ort gleich nochmals Gold, zählt dieselbe Zahl weiter hoch, statt dass zwei Beträge aufeinander liegen. Der Goldzähler unten hüpft kurz mit.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(22, 13, N.fitZoom(12, 8));
      }
    },
    {
      n: 276, date: '25.12.2026', title: 'Zusammen spielen: gemeinsam 4× vorspulen',
      text: 'Im Raum mit Kollegen ist der Tempo-Knopf oben rechts jetzt ein Haken. Setzen ihn alle, läuft das Spiel bei allen mit 4×. Tippt einer den Haken weg, sind sofort alle wieder auf 1×, ohne dass jemand zustimmen muss. Allein spulst du mit dem Knopf vor wie bisher.',
      map: STRAIT,
      me: { x: 100, y: 20, box: [0, 0, 150, 46], troops: 60000, gold: 3000000, build: [[UT.CITY, 90, 28, 3]] },
      foes: [{ name: 'Varnholm', x: 200, y: 20, box: [150, 0, 300, 46], troops: 60000 }],
      allow: ALL, quest: none,
      tips: [{ text: 'Der Tempo-Knopf. Im Raum mit Kollegen steht hier der Haken.', el: '#bSpeed' }]
    },
    {
      n: 275, date: '25.12.2026', title: 'Langes Spiel: Handel bringt mehr, Krieg kostet mehr', lang: true, lock: true,
      text: 'Handelsschiffe, Frachtflugzeuge und Züge bringen etwa ein Viertel mehr Gold. Ein Angriff auf ein anderes Land kostet dafür 100 statt 80 Gold pro 1000 Truppen und Sekunde, gegen Bots die Hälfte, freies Land weiterhin nichts. Oben links siehst du, was dein Angriff gerade kostet.',
      map: { w: 300, h: 160, seed: 1234, shapes: [rect(10, 10, 140, 150), rect(190, 10, 290, 150), rect(130, 10, 200, 60)] },
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 1000000, gold: 3000000, build: [[UT.FACTORY, 60, 60, 1], [UT.CITY, 100, 60, 2], [UT.PORT, 140, 110, 1], [3.5, 60, 115, 1]] },
      foes: [{ name: 'Seeland', x: 240, y: 110, box: [150, 62, 300, 160], troops: 300000, build: [[UT.PORT, 190, 110, 1], [UT.CITY, 240, 100, 3]] }, { name: 'Varnholm', x: 200, y: 35, box: [150, 0, 300, 58], troops: 1500000 }],
      allow: ALL, quest: none, cam: [150, 80, 2],
      loop: [6, 30, function (Q) { const me = Q.me; me.troops = Math.max(me.troops, 1000000); Q.g.attack(me, Q.foe[1].id, me.troops * 0.2, -1, -1, 0); }],
      tips: [{ text: 'Oben links: was der Krieg gerade kostet.', el: '#warBox' }]
    },
    {
      n: 274, date: '25.12.2026', title: 'Rohstoffe direkt abbauen, Anlagen als Bilder', lang: true, fog: false, roh: [
        ['OL', 'Ölland', 0, 60, 'auto', [['oel', 40, 45], ['kohle', 40, 95]]],
        ['GK', 'Goldküste', 60, 98, 'auto', [['gold', 78, 45], ['korn', 78, 95]]],
        ['WL', 'Waldland', 98, 240, 'auto', [['holz', 116, 45], ['wasser', 116, 95], ['wein', 154, 45], ['vieh', 154, 95], ['gas', 192, 70]]]],
      text: 'Tippe auf ein Vorkommen in deinem Land: Die Karte mit dem Knopf zum Bauen und Ausbauen erscheint direkt dort. In der Pixel-Version steht dann ein Bohrturm, eine Mine, ein Staudamm, eine Farm oder eine andere Anlage auf der Karte und wächst mit der Stufe. Beim Erdgas ganz rechts fehlt sie noch: Probiere es aus.',
      map: { w: 240, h: 140, seed: 956, shapes: [rect(6, 10, 234, 130)] },
      me: { x: 110, y: 70, box: [6, 10, 210, 130], troops: 60000, gold: 3000000 },
      foes: [{ name: 'Varnholm', x: 224, y: 70, box: [212, 10, 234, 130], troops: 60000 }],
      allow: ALL, quest: none, cam: [116, 70, 6],
      events: [[1, function (Q) { for (let i = 0; i < 8; i++) for (let k = 0; k <= i % 4; k++) { Q.g.dig(Q.me, i); if (k < i % 4) Q.g.dg.at[i] = 0; } }]]
    },
    {
      n: 273, date: '25.12.2026', title: 'Pixel-Version: Die Grenze läuft über Flüsse durch', lang: true, pixel: true, zellen: true, fog: false,
      text: 'Bisher lag der Fluss über der Grenze, und sie hatte dort eine Lücke. Jetzt läuft die Grenze über jeden Fluss durch, im Farbstreifen daneben schimmert das Wasser noch leicht durch. Ein Fluss bremst Angriffe wie bisher. Zoome auf die Stelle, wo der Fluss die Grenze kreuzt.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: samplePaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 12, y: 18, box: [0, 0, 24, 36], troops: 20000, gold: 1000000 },
      foes: [{ name: 'Varnholm', x: 40, y: 6, box: [24, 0, 60, 16], troops: 20000 }, { name: 'Brenna', x: 30, y: 22, box: [24, 16, 60, 36], troops: 20000 }],
      allow: ALL, quest: none
    },
    {
      n: 272, date: '25.12.2026', title: 'Rohstoffe jetzt auch im «Langen Spiel»', lang: true, markt: [
        ['OL', 'Ölland', 0, 80, [['oel', 3, 52, 92], ['korn', 1, 22, 50]]],
        ['GK', 'Goldküste', 80, 160, [['gold', 2, 120, 70], ['eisen', 1, 115, 100]]],
        ['FR', 'Fabrikreich', 160, 240, [['elek', 2, 200, 70], ['med', 1, 210, 85]]]],
      text: 'Die Version «Rohstoffe» kann jetzt alles vom «Langen Spiel»: Forschung, Radar, Schiffsklassen, «Stücke 4×4» und eine eigene Pixel-Seite, dort auch mit dem Schalter «Rework». Die Taste Z blendet die Anlagen aus und ein.',
      map: { w: 240, h: 140, seed: 956, shapes: [rect(6, 10, 234, 130)] },
      me: { x: 36, y: 70, r: 32, troops: 60000, gold: 500000, build: [[UT.CITY, 30, 60, 3], [UT.FACTORY, 30, 98, 2]] },
      foes: [{ name: 'Varnholm', x: 200, y: 70, r: 30, troops: 60000 }],
      allow: ALL, quest: none, cam: [85, 80, 3.2],
      // the oil field is taken over again every 65 s
      loop: [65, 65, function (Q) { if (Q.g.mk) Q.g.mk.hold[0] = 0; }],
      tips: [{ text: 'Die Weltpreise. Tippe auf ein Gut für die Kurve.', el: '#mkBar' }]
    },
    {
      n: 271, date: '25.12.2026', title: 'Pixel-Version: Schalter «Rework» zum Testen', lang: true, rework: true, pixel: true, fog: false,
      text: 'Die neue Version läuft neben der alten. Auf dem Startbildschirm wählst du unter «Aussehen und Schiffe» zwischen «Wie bisher» und «Rework (Test)». Zuerst ist «Wie bisher» gewählt. Diese Szene und die Änderungen darunter bis «Ruhigere Namen» zeigen immer das Rework.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.CITY, 90, 28, 12], [UT.PORT, 150, 43, 12], [3.5, 200, 26, 12]] },
      foes: [{ name: 'Südküste', flag: 'NO', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.CITY, 170, 176, 14]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { const c = Q.ship(Q.me, 150, 80, 3), a = Q.ship(Q.me, 130, 74, 0), b = Q.ship(Q.me, 170, 74, 1); Q.g.followShip(Q.me, [a.id, b.id], c.id); }]]
    },
    {
      n: 270, date: '27.12.2026', title: 'Pixel-Version: Städte sitzen im Gelände, Häfen und Flugplätze mit mehr Leben', lang: true, rework: true, pixel: true, fog: false,
      text: 'Am Hang stützen Steinmauern Terrassen mit Reben, im Wald liegen Holzstapel und steht ein Hochsitz, am Meer gibt es Stege mit Booten und einen Strand. Jeder Flugplatz hat neben der Piste etwas anderes: Unterstände, Helikopter, Feuerwehr, ein altes Flugzeug. Vor dem Hafen liegen Bojen, Schlepper und Fischerboote. Auf jedem Ort und jedem Kriegsschiff weht die kleine Flagge des Besitzers. Zoome nah hinein.',
      map: BELTS,
      me: { x: 150, y: 20, box: [0, 0, 300, 48], troops: 60000, gold: 30000000, build: [[UT.CITY, 30, 45, 5], [3.5, 60, 20, 8], [UT.CITY, 92, 45, 12], [UT.PORT, 118, 43, 10], [UT.CITY, 146, 22, 6], [3.5, 172, 34, 14], [UT.CITY, 200, 14, 5], [UT.CITY, 210, 30, 14], [UT.PORT, 240, 43, 20], [3.5, 262, 16, 5], [UT.CITY, 280, 38, 8]] },
      foes: [{ name: 'Südküste', flag: 'NO', x: 150, y: 180, box: [0, 152, 300, 200], troops: 90000, build: [[UT.CITY, 170, 170, 14], [UT.CITY, 210, 172, 6]] }],
      allow: ALL, quest: none, events: [[0, function (Q) { Q.ship(Q.me, 130, 74, 0); Q.ship(Q.me, 150, 70, 1); Q.ship(Q.me, 176, 74, 4); }]]
    },
    {
      n: 269, date: '27.12.2026', title: 'Pixel-Version: Ruhige Flugzeuge, Abfangjäger mit Lenkrakete, schönere Raketenstarts', lang: true, rework: true, pixel: true,
      text: 'Abfangjäger steigen ruhig auf, schiessen aus der Entfernung eine Lenkrakete ab und drehen in einer kleinen Kurve nach Hause. Flugzeuge bremsen nicht mehr abrupt, sie rechnen ihre Landung voraus, auch auf dem Träger. Beim Steigen und Sinken ändert sich die Grösse nur wenig. Raketen heben langsam ab, werden schneller und ziehen eine schmale Rauchfahne. Schau zu, oder starte selbst eine.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[3.5, 176, 26, 15], [UT.SILO, 120, 26, 20], [UT.CITY, 90, 28, 9], [UT.CITY, 210, 26, 14]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, gold: 30000000, build: [[3.5, 150, 172, 20], [UT.CITY, 190, 184, 20], [UT.CITY, 100, 180, 20]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; Q.ship(Q.me, 140, 74, 3); }]],
      loop: [3, 7, function (Q, k) {
        const foe = Q.foe[0]; if (!foe) return; if (foe.gold < 1e7) foe.gold = 3e7; if (Q.me.gold < 1e7) Q.me.gold = 3e7;
        if (k % 2 === 0) Q.fire(foe, UT.BOMBER, k % 4 ? 210 : 90, 27); else Q.fire(Q.me, UT.BOMBER, k % 4 === 1 ? 190 : 100, 183);
        if (k % 3 === 1) Q.fire(Q.me, k % 2 ? UT.CRUISE : UT.ATOM, 150, 172);
      }]
    },
    {
      n: 268, date: '27.12.2026', title: 'Pixel-Version: Schiffe fahren ruhig, im Verband, und schiessen wie in echt', lang: true, rework: true, pixel: true, fog: false,
      text: 'Schiffe kurven nicht mehr herum. Flugzeugträger und U-Boote bleiben, wo du sie hinschickst, die anderen ziehen langsame Runden. Folgt ein Schiff einem anderen, hat es einen festen Platz und fährt im gleichen Tempo mit, niemand liegt mehr auf dem anderen. Ein Schlachtschiff schiesst jetzt eine starke Rakete statt vieler kleiner, und sie trifft den Rumpf. Kommt ein Gegner nahe, feuert die Bordkanone. Schicke den Träger irgendwohin und schau zu.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.PORT, 150, 43, 25], [UT.CITY, 120, 28, 9]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, gold: 30000000, build: [[UT.PORT, 150, 157, 20], [UT.CITY, 170, 184, 6]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        Q.ship(Q.me, 130, 72, 3); for (const q of [[124, 68, 0], [136, 68, 0], [130, 62, 2], [122, 76, 1], [138, 76, 4]]) Q.ship(Q.me, q[0], q[1], q[2]);
        const W = Q.me.units.filter(function (u) { return u.type === UT.WARSHIP; }), L = W.find(function (u) { return u.cls === 3; });
        if (L) Q.g.followShip(Q.me, W.map(function (u) { return u.id; }), L.id);
        Q.ship(Q.me, 214, 70, 1); Q.ship(Q.me, 206, 62, 0);
      }]],
      loop: [4, 16, function (Q, k) {
        const L = Q.me.units.find(function (u) { return u.type === UT.WARSHIP && u.cls === 3 && u.active; }), foe = Q.foe[0];
        if (L) Q.g.moveWarship(Q.me, 74 * Q.g.W + (k % 2 ? 100 : 170), L.id);
        if (foe && foe.units.filter(function (u) { return u.type === UT.WARSHIP; }).length < 2) { Q.ship(foe, 212, 78, 0); Q.ship(foe, 226, 84, 1); }
      }]
    },
    {
      n: 267, date: '27.12.2026', title: 'Pixel-Version: Flaggen sind zurück, auch deine eigene', lang: true, rework: true, pixel: true, fog: false,
      text: 'Vor jedem Namen auf der Karte steht jetzt eine Flagge, auch in der Rangliste und in der Länderkarte. Beim Namen eingeben wählst du eine von 178 Ländern oder machst eine eigene: Muster, drei Farben und ein Zeichen. Mit «Zufall» bekommst du irgendeine. Spielst du mit Freunden, sehen alle die Flaggen der anderen. Weit weg, wo kein Name mehr Platz hat, bleibt die kleine Flagge.',
      map: BELTS,
      me: { x: 150, y: 20, box: [100, 0, 200, 48], troops: 60000, gold: 30000000, build: [[UT.CITY, 150, 26, 12]] },
      foes: [{ name: 'Schweiz', flag: 'CH', x: 40, y: 20, box: [0, 0, 100, 48], troops: 60000, build: [[UT.CITY, 50, 26, 10]] }, { name: 'Norwegen', flag: 'NO', x: 250, y: 20, box: [200, 0, 300, 48], troops: 60000, build: [[UT.CITY, 250, 26, 10]] },
        { name: 'Brasilien', flag: 'BR', x: 40, y: 180, box: [0, 152, 100, 200], troops: 60000, build: [[UT.CITY, 50, 176, 10]] }, { name: 'Japan', flag: 'JP', x: 150, y: 180, box: [100, 152, 200, 200], troops: 60000, build: [[UT.CITY, 150, 176, 10]] }, { name: 'Kenia', flag: 'KE', x: 250, y: 180, box: [200, 152, 300, 200], troops: 60000, build: [[UT.CITY, 250, 176, 10]] }],
      allow: ALL, quest: none, events: []
    },
    {
      n: 266, date: '27.12.2026', title: 'Pixel-Version: Neue Zeichen in der Bauleiste, jeder Ort ein wenig anders', lang: true, rework: true, pixel: true, fog: false,
      text: 'In der Bauleiste und im Menü hat jede Art ihren eigenen Umriss, schwarz-weiss und auch klein gut zu erkennen. Auf der Karte bleiben die gewohnten Zeichen. Und zwei Städte sehen nie genau gleich aus. Hier steht jede Art zweimal, im Westen im Sand, im Osten im Schnee. Zoome hinaus und hinein.',
      map: BELTS,
      me: { x: 150, y: 20, box: [0, 0, 300, 48], troops: 60000, gold: 30000000, build: [[UT.CITY, 20, 14, 3], [UT.CITY, 44, 12, 12], [UT.FACTORY, 22, 34, 8], [UT.SILO, 48, 32, 8], [UT.CITY, 74, 14, 22], [3.5, 76, 34, 8], [UT.PORT, 100, 43, 8], [UT.SAM, 100, 16, 6], [UT.DEFENSE, 124, 32, 5], [4.5, 126, 12, 6], [UT.CITY, 150, 20, 40], [4.7, 152, 36, 5], [UT.CITY, 176, 14, 6], [UT.FACTORY, 178, 34, 14], [UT.SILO, 202, 16, 16], [UT.SAM, 204, 34, 9], [UT.PORT, 228, 43, 16], [3.5, 230, 16, 14], [4.5, 254, 32, 9], [UT.DEFENSE, 256, 12, 7], [UT.CITY, 280, 24, 18]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 152, 300, 200], troops: 90000, build: [[UT.CITY, 170, 178, 30]] }],
      allow: ALL, quest: none, events: [[0, function (Q) { for (let i = 0; i < 6; i++) Q.ship(Q.me, 75 + i * 28, 72 + (i % 2) * 14, i % 5); }]]
    },
    {
      n: 265, date: '27.12.2026', title: 'Pixel-Version: Am Flugplatz und im Hafen steht nur, was da ist', lang: true, rework: true, pixel: true,
      text: 'Auf dem Flugplatz stehen jetzt genau die Flieger, die bereit sind. Startet einer, ist sein Platz leer. Kommt er zurück, wird er im Hangar gewartet und rollt dann wieder hinaus. Bomber siehst du erst, wenn du sie erforscht hast. Dasselbe gilt für das Deck des Flugzeugträgers. Und im Hafen liegen nur die Schiffe, die du dort eingelagert hast, nicht mehr die, die draussen fahren. Schicke Bomber los und schau, wie sich der Platz leert.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[3.5, 124, 24, 12], [UT.PORT, 160, 43, 25], [UT.CITY, 200, 26, 14], [3.5, 90, 26, 4]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, gold: 30000000, build: [[UT.CITY, 170, 184, 30], [UT.CITY, 110, 180, 30]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        Q.ship(Q.me, 130, 76, 3); Q.ship(Q.me, 200, 74, 1);
        for (const u of Q.me.units) if (u.type === UT.PORT) u.store = [1, 1, 1, 0, 1];
      }]],
      loop: [4, 7, function (Q, k) { if (Q.me.gold < 1e7) Q.me.gold = 3e7; Q.fire(Q.me, UT.BOMBER, k % 2 ? 170 : 110, 182); }]
    },
    {
      n: 264, date: '27.12.2026', title: 'Pixel-Version: Einschläge, bei jedem Gebäude anders', lang: true, rework: true, pixel: true, fog: false,
      text: 'Trifft eine Rakete oder Bombe ein Gebäude, siehst du jetzt, was dort hochgeht. Am Flugplatz explodiert das Treibstofflager, bei der Flugabwehr zischen die eigenen Raketen davon, aus dem Silo schiesst ein Feuerstrahl, im Hafen fliegen Container und Öl brennt auf dem Wasser, in der Stadt stürzen Häuser in einer Staubwolke ein. Danach brennt und raucht es noch eine Weile. Was ganz zerstört ist, zerfällt zu Trümmern. Schau zu, oder schiesse selbst.',
      map: STRAIT,
      me: { x: 150, y: 180, box: [0, 154, 300, 200], troops: 60000, gold: 30000000, build: [[UT.SILO, 90, 182, 30], [UT.SILO, 210, 182, 30], [UT.CITY, 150, 180, 9]] },
      foes: [{ name: 'Nordküste', x: 150, y: 20, box: [0, 0, 300, 46], troops: 90000, gold: 30000000, build: HITS }],
      allow: ALL, quest: none, events: [],
      loop: [2, 4, function (Q, k) {
        const g = Q.g, foe = Q.foe[0]; if (!foe) return; if (Q.me.gold < 1e7) Q.me.gold = 3e7;
        for (const u of foe.units) if (u.type === UT.SAM && u.ready) u.ready.fill(g.ticks + 1000);   // (its air defence is out of rockets here)
        const b = HITS[k % HITS.length], t = g.levelTile(b[1], b[2]), u = t >= 0 ? g.structNear(t, 4) : null;
        if (!u) g.levelPlace(foe, b[0], b[1], b[2], b[3]); else if (u.level < b[3] / 2) { g.removeUnit(u); g.levelPlace(foe, b[0], b[1], b[2], b[3]); }
        Q.fire(Q.me, UT.CRUISE, b[1], b[2]);
      }]
    },
    {
      n: 263, date: '27.12.2026', title: 'Pixel-Version: Städte mit Hochhäusern, Land behält seine Farbe, Bilder erst nah', lang: true, rework: true, pixel: true,
      text: 'Von links nach rechts siehst du Orte der Stufe 1, 5, 10, 20, 40 und 80. Dörfer haben helle Wege und rote Dächer, ab Stufe 10 stehen die ersten Hochhäuser, ab Stufe 20 wächst ein Zentrum mit langen Schatten. Keine Stadt gleicht der anderen. Beim Zoomen bleibt die Farbe der Länder jetzt immer da, auch im Nebel. Und die gezeichneten Gebäude und Schiffe erscheinen erst, wenn du nah genug bist, vorher siehst du klare Zeichen. Zoome hinein und hinaus.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.CITY, 70, 24, 1], [UT.CITY, 98, 24, 5], [UT.CITY, 128, 24, 10], [UT.CITY, 160, 24, 20], [UT.CITY, 194, 24, 40], [UT.CITY, 230, 24, 80]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.PORT, 150, 156, 5], [UT.CITY, 170, 178, 30]] }],
      allow: ALL, quest: none, events: [[0, function (Q) { Q.ship(Q.me, 150, 70, 3); Q.ship(Q.me, 170, 66, 1); Q.ship(Q.me, 130, 64, 0); }]]
    },
    {
      n: 262, date: '27.12.2026', title: 'Pixel-Version: Flugabwehr zeigt genau, was sie wo abfängt', lang: true, rework: true, pixel: true,
      text: 'Die Kreise der Flugabwehr stimmen jetzt mit dem überein, was sie abschiesst. Die Flugabwehr hat zwei: aussen Marschflugkörper, innen die schnelle Kurzstreckenrakete. Die Raketenabwehr hat einen Kreis für Atombomben, Wasserstoffbomben und MIRV, je nach Forschung. Beim Zielen siehst du nur die Kreise, die deine Waffe wirklich treffen. Schau zu, oder setze selbst eine Flugabwehr.',
      map: Object.assign({}, STRAIT, { shapes: STRAIT.shapes.concat([rect(120, 80, 166, 98)]) }),   // (an island: the short-range rocket flies 64 tiles)
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.SAM, 128, 26, 8], [4.5, 176, 26, 6], [UT.CITY, 150, 24, 10], [UT.CITY, 100, 16, 5], [UT.SILO, 206, 16, 6]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, gold: 30000000, build: [[UT.SILO, 128, 180, 20], [UT.SILO, 176, 180, 20], [UT.SAM, 150, 166, 6], [4.5, 206, 170, 5], [UT.CITY, 110, 172, 6]] }, { name: 'Insel', x: 143, y: 88, box: [116, 76, 170, 102], troops: 20000, gold: 30000000, build: [[UT.SILO, 140, 85, 10]] }],
      allow: ALL, quest: none, events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; }]],
      loop: [2, 7, function (Q, k) {
        const g = Q.g, foe = Q.foe[0], s = Q.me.units.find(function (u) { return u.type === UT.SAM && !u.cls; }); if (!foe) return; if (foe.gold < 1e7) foe.gold = 3e7; if (Q.me.gold < 1e7) Q.me.gold = 3e7;
        const r = s ? g.samReach(s, UT.CRUISE, foe) : 10;
        Q.fire(foe, UT.CRUISE, 128 + Math.round(k % 2 ? r * 0.8 : -r * 0.8), 28); if (k % 3 === 1 && Q.foe[1]) { Q.foe[1].gold = 3e7; Q.fire(Q.foe[1], UT.SRBM, 130, 30); } if (k % 3 === 2) Q.fire(foe, UT.ATOM, 172, 32);
      }],
      look: function (v) { v.reachKind = UT.SAM; }
    },
    {
      n: 261, date: '26.12.2026', title: 'Langes Spiel: Abfangjäger holen Bomber, Schiffe folgen einem Schiff', lang: true, rework: true, pixel: true,
      text: 'Fliegt ein feindlicher Bomber nahe an deinem Flugplatz oder Träger vorbei, steigt ein Abfangjäger auf, holt ihn ein und schiesst ihn ab. Der gelbe Ring um einen ausgewählten Flugplatz zeigt, wie nah. Und Schiffe fahren im Verband: Wähle eines oder mehrere aus und klicke dann ein anderes eigenes Schiff an, sie folgen ihm und halten ihren Platz. Hier fahren Zerstörer, U-Boot und Schlachtschiff mit dem Träger. Schicke den Träger irgendwohin, die anderen kommen mit. Ein eigener Befehl löst ein Schiff wieder.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.PORT, 150, 43, 12], [3.5, 176, 26, 15], [UT.CITY, 120, 28, 9], [UT.CITY, 210, 26, 14]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, gold: 30000000, build: [[3.5, 150, 172, 20], [UT.CITY, 170, 184, 6]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        Q.ship(Q.me, 130, 76, 3); for (const q of [[124, 72, 0], [136, 72, 0], [130, 66, 2], [122, 80, 1]]) Q.ship(Q.me, q[0], q[1], q[2]);
        const W = Q.me.units.filter(function (u) { return u.type === UT.WARSHIP; }), L = W.find(function (u) { return u.cls === 3; });
        if (L) Q.g.followShip(Q.me, W.map(function (u) { return u.id; }), L.id);
      }]],
      loop: [3, 9, function (Q, k) {
        const foe = Q.foe[0], L = Q.me.units.find(function (u) { return u.type === UT.WARSHIP && u.cls === 3 && u.active; }); if (!foe) return; if (foe.gold < 1e7) foe.gold = 3e7;
        Q.fire(foe, UT.BOMBER, k % 2 ? 210 : 120, 27); if (L && k % 3 === 0) Q.g.moveWarship(Q.me, 92 * Q.g.W + (k % 2 ? 190 : 100), L.id);
      }]
    },
    {
      n: 260, date: '26.12.2026', title: 'Pixel-Version: Schienen wie in der Vorschau, Brücken, eigene Schiffe im Hafen', lang: true, rework: true, pixel: true,
      text: 'Schienen liegen jetzt genau dort, wo die Vorschau sie zeigt, mit weichen Kurven und Brücken über jeden Fluss. Bahnhöfe und Züge sind kleiner, und die Züge fahren unter das Dach. Im Hafen liegen nur noch die Schiffe, die du wirklich hast, und zwar im nächsten eigenen Hafen. Plätze haben bewachsene Ränder und einen Zaun, am Meer Strand. Dörfer nehmen die Farbe des Bodens an. Flugzeuge rollen über die Piste und ziehen dann eine kurze Kurve. Probier es: Halte eine Stadt über die Karte, schau die Vorschau an und baue sie.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.FACTORY, 146, 20, 12], [UT.CITY, 184, 24, 10], [UT.CITY, 112, 28, 4], [UT.CITY, 90, 14, 1], [UT.CITY, 214, 14, 20], [UT.PORT, 150, 43, 30], [UT.PORT, 206, 43, 7], [3.5, 122, 12, 15]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.PORT, 150, 156, 5], [UT.CITY, 170, 178, 6]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.ship(Q.me, 150, 70, 3); Q.ship(Q.me, 138, 64, 1); Q.ship(Q.me, 160, 62, 2); Q.ship(Q.me, 214, 66, 0); Q.ship(Q.me, 206, 72, 4); }]],
      loop: [4, 9, function (Q) { if (Q.me.gold < 1e7) Q.me.gold = 3e7; Q.fire(Q.me, UT.BOMBER, 160, 176); }]
    },
    {
      n: 259, date: '25.12.2026', title: 'Pixel-Version: Orte wachsen aus dem Gelände, ruhige Schiffe, grüner Kreis beim Abfangen', lang: true, rework: true, pixel: true,
      text: 'Kein Ort sieht mehr aus wie der andere: Städte, Flugplätze, Silos und Fabriken stehen im Wald, am Hang oder am Ufer, jeder auf seine Art. Schiffe schaukeln nicht mehr und haben echte Grössenverhältnisse. Fängt deine Abwehr oder die eines Verbündeten etwas ab, zeigt ein grüner Kreis, wo. Schau zu: Das Schlachtschiff feuert Raketen im Paar, das U-Boot taucht auf und schiesst, Jäger hängen sich hinter Marschflugkörper, Bomben fallen sauber in einer Reihe.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.PORT, 150, 43, 12], [3.5, 176, 24, 20], [4.7, 118, 30, 10], [UT.CITY, 92, 30, 9], [UT.CITY, 210, 30, 14], [UT.SAM, 200, 38, 12], [UT.FACTORY, 60, 26, 12]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, gold: 30000000, build: [[UT.PORT, 150, 156, 3], [UT.CITY, 170, 178, 6], [UT.CITY, 110, 172, 9], [UT.SILO, 200, 176, 20], [UT.SILO, 70, 176, 20]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.ship(Q.me, 150, 72, 3); Q.ship(Q.me, 132, 78, 1); Q.ship(Q.me, 176, 84, 2); Q.ship(Q.me, 166, 66, 4); Q.ship(Q.me, 120, 66, 0); }]],
      loop: [3, 8, function (Q, k) {
        const g = Q.g, me = Q.me, foe = Q.foe[0]; if (!foe) return; if (me.gold < 1e7) me.gold = 3e7; if (foe.gold < 1e7) foe.gold = 3e7;
        if (foe.cnt[UT.WARSHIP] < 2) Q.ship(foe, k % 2 ? 118 : 160, 118, k % 3 === 1 ? 1 : 0);
        Q.fire(foe, UT.CRUISE, k % 2 ? 210 : 92, 30); if (k % 3 === 2) Q.fire(foe, UT.ATOM, 150, 26); if (k % 2) Q.fire(me, UT.BOMBER, 170, 176);
        const sub = me.units.find(function (u) { return u.active && u.type === UT.WARSHIP && u.cls === 2; });
        if (sub && k % 2 === 0) g.launch(me, UT.CRUISE, sub, 172 * g.W + 110); else if (!sub) Q.ship(me, 176, 84, 2);
      }]
    },
    {
      n: 258, date: '25.12.2026', title: 'Pixel-Version: Städte im Gelände, Flugzeuge mit Kurven, Raketen aus dem Silo', lang: true, rework: true, pixel: true,
      text: 'Jede Stadt sieht jetzt anders aus: Ihre Strassen drehen und biegen sich mit Küste, Fluss und Hang, und kleine Orte haben keine Autos mehr. Flugzeuge und Drohnen fliegen Kurven, starten vom Deck und landen im Anflug auf dem Schrägdeck. Raketen steigen genau aus dem Rohr, dessen Deckel aufgeht, oder vom Fahrzeug. Weit weg sind Handelsschiffe nur noch Punkte und Kriegsschiffe einfache Zeichen: Zoome heraus und wieder nah heran.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.PORT, 150, 43, 12], [3.5, 176, 26, 20], [UT.SILO, 118, 28, 40], [UT.CITY, 92, 34, 3], [UT.CITY, 206, 36, 9], [UT.CITY, 60, 24, 30], [UT.CITY, 236, 20, 5]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.PORT, 150, 156, 3], [UT.CITY, 170, 178, 6], [UT.CITY, 110, 172, 9], [UT.SAM, 200, 178, 4]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.ship(Q.me, 150, 72, 3); Q.ship(Q.me, 134, 64, 0); Q.ship(Q.me, 166, 64, 1); Q.ship(Q.me, 120, 76, 4); Q.ship(Q.foe[0], 150, 112, 0); }]],
      loop: [3, 7, function (Q, k) { if (Q.me.gold < 1e7) Q.me.gold = 3e7; Q.fire(Q.me, UT.BOMBER, 170, 176); Q.fire(Q.me, k % 3 === 0 ? UT.ATOM : UT.CRUISE, 120, 176); if (k % 2) Q.fire(Q.me, UT.BOMBER, 110, 170); }]
    },
    {
      n: 257, date: '25.12.2026', title: 'Pixel-Version: «Rework», alles von oben und in Bewegung', lang: true, rework: true, pixel: true,
      text: 'Städte, Gebäude, Schiffe und Flugzeuge siehst du jetzt genau von oben, vier Mal so fein und mit eigenen Bildern für jede Stufe. Es lebt: Autos fahren, Hafenkräne laden, Jets rollen, Hubschrauber heben ab, Flugabwehr dreht sich zum Ziel, Silos öffnen den Deckel, auf dem Träger starten Jets. Du kannst doppelt so nah heran. Alte Grafik: im Menü unter «Einstellungen» den Haken bei «Rework» wegnehmen, auch mitten im Spiel. «Stücke 4×4» ist jetzt fest an, der Schalter ist weg.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.PORT, 150, 43, 30], [UT.FACTORY, 150, 26, 15], [UT.CITY, 174, 32, 30], [UT.CITY, 200, 22, 5], [3.5, 124, 32, 30], [UT.SILO, 98, 26, 30], [UT.SAM, 134, 18, 15], [UT.DEFENSE, 112, 38, 10]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.PORT, 150, 156, 3], [UT.CITY, 170, 178, 6], [UT.SILO, 120, 178, 5]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        Q.ship(Q.me, 150, 72, 3); Q.ship(Q.me, 134, 64, 0); Q.ship(Q.me, 166, 64, 1);
        Q.ship(Q.foe[0], 150, 108, 0);
      }]],
      loop: [3, 8, function (Q, k) {
        for (const p of [Q.me, Q.foe[0]]) if (p.gold < 1e7) p.gold = 3e7;
        Q.fire(Q.me, k % 2 ? UT.CRUISE : UT.BOMBER, 170, 176); Q.fire(Q.foe[0], UT.CRUISE, 134, 24);
      }]
    },
    {
      n: 256, date: '25.12.2026', title: 'Pixel-Version: Häfen, Fabriken und Bahnhöfe neu gezeichnet', lang: true, rework: true, pixel: true,
      text: 'Hafen, Fabrik, Flugplatz, Silo, Flugabwehr und Radar sind neu gezeichnet. Wo ein Gleis endet, steht jetzt immer ein Bahnhof: an Städten Bahnsteige mit Dach, an Häfen und Fabriken ein Güterplatz mit Containern und Kran. Auch die Züge sind neu und drehen sich weich in die Kurve. Zoome nah heran.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.PORT, 150, 43, 8], [UT.FACTORY, 150, 14, 6], [UT.CITY, 185, 25, 8], [UT.CITY, 112, 30, 5], [3.5, 120, 12, 3], [UT.SILO, 90, 14, 6], [UT.SAM, 170, 36, 6]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.PORT, 150, 156, 2]] }],
      allow: ALL, quest: none
    },
    {
      n: 255, date: '25.12.2026', title: 'Pixel-Version: Moderne Schiffe, Flugzeuge und Bomben', lang: true, rework: true, pixel: true,
      text: 'Alles, was fährt und fliegt, ist neu gezeichnet: Der Jäger ist ein moderner Kampfjet, der Bomber deutlich grösser und anders gebaut, das Frachtflugzeug fliegt gerade. Flugzeuge starten und landen auf dem Trägerdeck, U-Boote tauchen zum Schiessen auf, Raketen steigen mit Rauch aus Silo und Flugabwehr, Atombomben haben eine echte Pilzwolke. Schiffe sind kleiner und langsamer. Zoome nah heran.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 30000000, build: [[UT.PORT, 150, 44, 4], [3.5, 110, 25, 5], [UT.CITY, 185, 25, 6], [UT.SILO, 80, 25, 10], [UT.SAM, 140, 28, 5]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.PORT, 150, 156, 3], [UT.CITY, 170, 178, 6], [UT.SAM, 200, 178, 4]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        Q.ship(Q.me, 150, 72, 3); Q.ship(Q.me, 130, 64, 0); Q.ship(Q.me, 170, 64, 1); Q.ship(Q.me, 140, 82, 2);
        Q.ship(Q.foe[0], 150, 104, 0); Q.ship(Q.foe[0], 168, 104, 1);
      }]],
      loop: [3, 9, function (Q, k) { if (Q.me.gold < 1e7) Q.me.gold = 3e7; Q.fire(Q.me, UT.BOMBER, 170, 176); Q.fire(Q.me, k % 2 ? UT.CRUISE : UT.ATOM, 120, 176); }]
    },
    {
      n: 254, date: '25.12.2026', title: 'Pixel-Version: Ruhigere Namen, matte Grenzen, nichts blitzt im Nebel', lang: true, rework: true, pixel: true,
      text: 'Die Namen der Länder bleiben stehen, statt dauernd den Platz zu wechseln, und haben eine glatte Schrift. Deine Grenze leuchtet nicht mehr neon, sondern matt in deiner Farbe. Orange Blitze auf der Karte sind weg, und Explosionen weit im Nebel siehst du gar nicht mehr, knapp ausserhalb deiner Sicht nur klein. Du greifst Varnholm alle 20 s an: Achte auf die Namen.',
      map: { w: 400, h: 240, seed: 974, rough: 8, shapes: [rect(20, 20, 380, 220)] },
      me: { x: 90, y: 120, box: [0, 0, 150, 240], troops: 300000, gold: 1000000, build: [[UT.CITY, 90, 120, 8], [UT.CITY, 60, 70, 4]] },
      foes: [{ name: 'Varnholm', x: 210, y: 120, box: [150, 0, 280, 240], troops: 90000, build: [[UT.CITY, 210, 110, 6]] }, { name: 'Brenna', x: 330, y: 120, box: [280, 0, 400, 240], troops: 150000, build: [[UT.CITY, 330, 130, 6]] }],
      allow: ALL, quest: none,
      loop: [4, 20, function (Q) { if (Q.me.troops < 150000) Q.me.troops = 300000; Q.g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.3, -1, -1, 0); }]
    },
    {
      n: 253, date: '24.12.2026', title: 'Verbündeten Gold und Waffen schicken', lang: true,
      text: 'Verbündeten kannst du jetzt richtig helfen: In der Spieler-Info (Taste I) schickst du 10, 25 oder 50 Prozent deines Golds oder kaufst ihnen eine Rakete. Du bezahlst sie, der Verbündete feuert sie gratis ab. Hier bekommt Brenna alle 15 s Gold und einen Marschflugkörper von dir.',
      map: { w: 300, h: 160, seed: 1253, shapes: [rect(6, 6, 294, 154)] },
      me: { x: 60, y: 80, box: [0, 0, 110, 160], troops: 200000, gold: 30000000, build: [[UT.CITY, 60, 80, 5]] },
      foes: [{ name: 'Brenna', x: 150, y: 80, box: [110, 0, 190, 160], troops: 150000, build: [[UT.CITY, 150, 80, 4], [UT.SILO, 140, 60, 2]] },
        { name: 'Varnholm', x: 240, y: 80, box: [190, 0, 300, 160], troops: 200000, build: [[UT.CITY, 240, 80, 4]] }],
      allow: ALL, quest: none,
      loop: [4, 15, function (Q) {
        const g = Q.g, b = Q.foe[0], me = Q.me;
        for (const [p, q] of [[me, b], [b, me]]) p.allies.set(q.id, g.ticks + 6000);
        if (me.gold < 1e7) me.gold = 3e7;
        g.exec(me.id, { k: 'don', p: b.id, g: 'gold', r: 0.1 });
        g.exec(me.id, { k: 'arms', p: b.id, u: UT.CRUISE });
      }]
    },
    {
      n: 252, date: '24.12.2026', title: 'Städte bringen weniger, Ausbau wird immer teurer', lang: true,
      text: 'Es ging zu schnell zu hoch hinaus. Eine Stadtstufe bringt jetzt 6K statt 30K Truppen. Jede weitere Stadt kostet mehr als die letzte, ohne Obergrenze, und jeder Ausbau ist teurer als der vorige. Auch Silos, Flugabwehr und Atomwaffen werden mit jedem Stück teurer. Grosse Reiche verlieren im Angriff mehr Truppen und kommen langsamer voran, und der Sieg ist schon mit 30 Prozent der Welt erreicht. Hier baut dein Reich seine Stadt alle paar Sekunden aus: Achte auf den Preis.',
      map: { w: 220, h: 140, seed: 1252, shapes: [rect(6, 6, 214, 134)] },
      me: { x: 80, y: 70, box: [0, 0, 140, 140], troops: 100000, gold: 40000000, build: [[UT.CITY, 80, 70, 1], [UT.CITY, 50, 40, 2]] },
      foes: [{ name: 'Varnholm', x: 180, y: 70, box: [140, 0, 220, 140], troops: 100000 }],
      allow: ALL, quest: none,
      loop: [4, 8, function (Q) { const u = Q.me.units.find(function (v) { return v.type === UT.CITY; }); if (u && u.built && u.level < 10) Q.g.exec(Q.me.id, { k: 'up', t: u.tile, n: 1 }); }]
    },
    {
      n: 251, date: '24.12.2026', title: 'Pixel-Version: Details erst ganz nah, Länder immer in Farbe', lang: true, pixel: true, zellen: true,
      text: 'Berge, Felder und Wald im Detail kommen erst, wenn du wirklich nah bist. Weiter draussen bleibt die Karte ruhig. Dazu sind alle Länder auf jeder Stufe eingefärbt, auch dein eigenes, so siehst du immer, wem was gehört. Zoome hinein und heraus.',
      map: { w: 400, h: 240, seed: 974, rough: 8, shapes: [rect(20, 20, 380, 220)] },
      me: { x: 90, y: 120, box: [0, 0, 150, 240], troops: 200000, gold: 1000000, build: [[UT.CITY, 90, 120, 8], [UT.CITY, 60, 70, 4]] },
      foes: [{ name: 'Varnholm', x: 210, y: 120, box: [150, 0, 280, 240], troops: 150000, build: [[UT.CITY, 210, 110, 6]] }, { name: 'Brenna', x: 330, y: 120, box: [280, 0, 400, 240], troops: 150000, build: [[UT.CITY, 330, 130, 6]] }],
      allow: ALL, quest: none
    },
    {
      n: 250, date: '24.12.2026', title: 'Frontalangriffe lohnen sich spät nicht mehr', lang: true,
      text: 'Ein Angriff über die ganze Front ist nur noch am Anfang gut, zum Aufräumen. Ab Minute 8 wird er gegen Länder immer schlechter: am Ende doppelte Verluste und deutlich langsamer. Pfeile (Keil und Abschnitt) trifft das nicht. Ein Krieg kostet mit der Zeit auch bis zu viermal so viel Gold, und Truppen marschieren langsamer an die Front. Hier greifst du Varnholm alle 20 s mit der ganzen Front an.',
      map: { w: 300, h: 160, seed: 1250, shapes: [rect(6, 6, 294, 154)] },
      me: { x: 80, y: 80, box: [0, 0, 150, 160], troops: 300000, gold: 20000000, build: [[UT.CITY, 80, 80, 5]] },
      foes: [{ name: 'Varnholm', x: 220, y: 80, box: [150, 0, 300, 160], troops: 150000, build: [[UT.CITY, 220, 80, 4]] }],
      allow: ALL, quest: none,
      loop: [5, 20, function (Q) { if (Q.me.troops < 200000) Q.me.troops = 300000; Q.g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.4, -1, -1, 0); }]
    },
    {
      n: 249, date: '24.12.2026', title: 'Angriff planen und zusammen starten', lang: true, zellen: true,
      text: 'Plane einen Angriff in Ruhe: Ziehe bis zu 6 Pfeile mit der rechten Maustaste und setze Raketen mit Shift + Klick. Jeder Pfeil reift eine Minute lang (Ring und Prozent). Ein reifer Pfeil verliert bis zu 35 Prozent weniger Truppen, ist schneller und hat mehr Schwung. Mit «Los» oder Enter startet alles: zuerst die Raketen, und genau beim Einschlag greifen die Pfeile an. In der Pixel-Version zeigt Taste M dazu Höhenlinien und Flüsse. Hier gehen zwei Pfeile und eine Rakete zusammen los.',
      map: { w: 320, h: 180, seed: 1249, shapes: [rect(6, 6, 314, 174)] },
      me: { x: 80, y: 90, box: [0, 0, 150, 180], troops: 400000, gold: 50000000, build: [[UT.CITY, 80, 90, 6], [UT.SILO, 110, 90, 3]] },
      foes: [{ name: 'Varnholm', x: 230, y: 90, box: [150, 0, 320, 180], troops: 250000, build: [[UT.CITY, 200, 90, 4], [UT.DEFENSE, 165, 60, 1]] }],
      allow: ALL, quest: none,
      events: [
        [1, function (Q) { const W = Q.g.W; Q.g.exec(Q.me.id, { k: 'prep', t: [60 * W + 190, 120 * W + 190] }); }],
        [31, function (Q) {
          const g = Q.g, W = g.W, me = Q.me, t = 60 * W + 165, c = g.buildCheck(me, UT.CRUISE, t);
          g.exec(me.id, { k: 'off', r: 0.7, list: [{ t: 60 * W + 190, w: 2, s: -1 }, { t: 120 * W + 190, w: 2, s: -1 }], salvo: c.silo ? [{ u: UT.CRUISE, t: t, s: c.silo.id }] : undefined });
        }]
      ]
    },
    {
      n: 248, date: '24.12.2026', title: 'Pixel-Version: Weicher Nebel', lang: true, pixel: true, zellen: true,
      text: 'Der Nebel hat jetzt einen weichen Rand, auf jeder Zoomstufe gleich. Vorher war er nah ausgefranst und hatte Flecken. Er gleitet weiter, wenn du Land gewinnst, statt zu springen. Damit er keine Leistung kostet, sammelt er die Änderungen und zeichnet nur, was sich ändert; auf dem Handy rückt er in einem Schritt nach. Was du sehen kannst, bleibt gleich. Hier greifst du alle 20 s Varnholm an, dabei weicht der Nebel zurück.',
      map: { w: 400, h: 200, seed: 974, rough: 8, shapes: [rect(20, 20, 380, 180)] },
      me: { x: 80, y: 100, box: [0, 0, 130, 200], troops: 250000, gold: 1000000, build: [[UT.CITY, 80, 100, 8]] },
      foes: [{ name: 'Varnholm', x: 200, y: 100, box: [130, 0, 280, 200], troops: 60000 }, { name: 'Brenna', x: 330, y: 100, box: [280, 0, 400, 200], troops: 60000 }],
      allow: ALL, quest: none,
      loop: [6, 20, function (Q) { if (Q.me.troops < 200000) Q.me.troops = 250000; Q.g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.5, -1, -1, 0); }]
    },
    {
      n: 247, date: '24.12.2026', title: 'Stücke 4×4 ist Standard, die Front läuft', lang: true, pixel: true, zellen: true,
      text: 'Im Langen Spiel erobern Angriffe das Land jetzt immer in Stücken von 4×4 Feldern, auch im Mehrspieler. Dazu rückt die Front laufend vor: Bis zu 60-mal pro Sekunde kommen ein paar Felder dazu. Vorher waren es 10 Schübe pro Sekunde mit vielen Feldern auf einmal, das sah ruckig aus. Schwächere Geräte machen von selbst weniger Schritte. Hier greifst du alle 20 s Varnholm an.',
      map: { w: 240, h: 140, seed: 974, rough: 8, shapes: [circ(120, 70, 64)] },
      me: { x: 80, y: 70, box: [0, 0, 105, 140], troops: 150000, gold: 1000000, build: [[UT.CITY, 80, 70, 8]] },
      foes: [{ name: 'Varnholm', x: 150, y: 50, box: [105, 0, 240, 75], troops: 60000 }, { name: 'Brenna', x: 150, y: 100, box: [105, 75, 240, 140], troops: 60000 }],
      allow: ALL, quest: none,
      loop: [6, 20, function (Q) { if (Q.me.troops < 100000) Q.me.troops = 150000; Q.g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.5, -1, -1, 0); }]
    },
    {
      n: 246, date: '24.12.2026', title: 'Pixel-Version: Klare Grenze und weicher Zoom', lang: true, pixel: true, zellen: true,
      text: 'Die Grenze läuft jetzt sauber den Feldern entlang, in Stufen von einem Feld, nicht mehr rund oder schräg. Das gilt auf jeder Zoomstufe, mit und ohne «Stücke 4×4». Der Zoom mit dem Mausrad fährt weich an und bremst weich, mehrere Klicks fliessen in eine Bewegung. An den Regeln ändert sich nichts. Hier greifst du alle 20 s Varnholm an; zoome dabei hinein und hinaus.',
      map: { w: 240, h: 140, seed: 974, rough: 8, shapes: [circ(120, 70, 64)] },
      me: { x: 80, y: 70, box: [0, 0, 105, 140], troops: 150000, gold: 1000000, build: [[UT.CITY, 80, 70, 8]] },
      foes: [{ name: 'Varnholm', x: 150, y: 50, box: [105, 0, 240, 75], troops: 60000 }, { name: 'Brenna', x: 150, y: 100, box: [105, 75, 240, 140], troops: 60000 }],
      allow: ALL, quest: none,
      loop: [6, 20, function (Q) { if (Q.me.troops < 100000) Q.me.troops = 150000; Q.g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.5, -1, -1, 0); }]
    },
    {
      n: 245, date: '23.12.2026', title: 'Pixel-Version: Beim Start ist die ganze Karte schon geladen', lang: true, pixel: true,
      text: 'Beim ersten Hineinzoomen fehlte die Landschaft bis zu einer Sekunde lang, weil sie erst dann gerechnet wurde. Jetzt lädt das Ladebild auf starken Computern die Landschaft der ganzen Karte, auf der Erde etwa 10 Sekunden lang. Danach ist sie überall sofort da. Auch auf dem Handy wird jetzt vorausgeladen, und die weite Karte sieht dort gleich aus wie auf dem Computer. Die Zeit, um den Startpunkt zu wählen, beginnt erst nach dem Laden. Hier siehst du das Ladebild kurz, danach kannst du gleich hineinzoomen.',
      map: { w: 260, h: 160, seed: 975, rough: 8, shapes: [circ(130, 80, 74)] },
      me: { x: 80, y: 80, box: [0, 0, 110, 160], troops: 300000, gold: 1000000, build: [[UT.CITY, 80, 80, 8]] },
      foes: [{ name: 'Varnholm', x: 180, y: 80, box: [130, 0, 260, 160], troops: 60000, build: [[UT.CITY, 180, 80, 5]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || g.ticks < 10 || !G.ui || !G.ui.ladeDemo) return;
        a.done = true; G.ui.ladeDemo(3000);
      }
    },
    {
      n: 244, date: '23.12.2026', title: 'Der Keil bleibt nicht mehr stecken', lang: true, pixel: true, zellen: true,
      text: 'Mit «Stücke 4×4» nahm ein Keil zwei Stücke Land und blieb dann stehen, seine Truppen steckten fest. Jetzt läuft er durch bis zum Ziel. Der Pfeil ist gerade gezeichnet, und beim Ziehen leuchten genau die Stücke, die der Keil nimmt. Das Ziehen ruckelt weniger, weil der Weg schneller gefunden wird. Hier startet alle 40 s ein Keil gegen Varnholm; ziehe selbst mit der rechten Maustaste vom eigenen Land hinein.',
      map: { w: 260, h: 160, seed: 974, rough: 8, shapes: [circ(130, 80, 74)] },
      me: { x: 80, y: 80, box: [0, 0, 110, 160], troops: 300000, gold: 1000000, build: [[UT.CITY, 80, 80, 8]] },
      foes: [{ name: 'Varnholm', x: 160, y: 80, box: [110, 0, 260, 160], troops: 40000 }],
      allow: ALL, quest: none,
      loop: [5, 40, function (Q) { const g = Q.g; if (Q.me.troops < 200000) Q.me.troops = 300000; giveBack2(Q, 110); g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.4, -1, 80 * g.W + 158, 2, 80 * g.W + 106); }]
    },
    {
      n: 243, date: '23.12.2026', title: 'Stücke 4×4: Die Grenze rückt Feld für Feld vor', lang: true, pixel: true, zellen: true,
      text: 'Griffst du mit «Stücke 4×4» an, stand die Grenze eine Weile still und sprang dann ruckartig weiter, mit Knicken und Beulen an jedem Stück, und dazwischen sah man Vierecke. Jetzt rückt die Front im festen Takt vor, zehn kleine Schritte pro Sekunde, immer nur ein Feld weit, und läuft gerade oder schräg im 45-Grad-Winkel. Das gilt auf jeder Zoomstufe. An den Regeln ändert sich nichts. Hier greifst du alle 20 s Varnholm an; zoome dabei hinein und hinaus.',
      map: { w: 240, h: 140, seed: 974, rough: 8, shapes: [circ(120, 70, 64)] },
      me: { x: 80, y: 70, box: [0, 0, 105, 140], troops: 150000, gold: 1000000, build: [[UT.CITY, 80, 70, 8]] },
      foes: [{ name: 'Varnholm', x: 150, y: 50, box: [105, 0, 240, 75], troops: 60000 }, { name: 'Brenna', x: 150, y: 100, box: [105, 75, 240, 140], troops: 60000 }],
      allow: ALL, quest: none,
      loop: [6, 20, function (Q) { if (Q.me.troops < 100000) Q.me.troops = 150000; Q.g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.5, -1, -1, 0); }]
    },
    {
      n: 241, date: '17.12.2026', title: 'Pixel-Version: Karte von weit weg genauer, runde Grenzen mit Stücken 4×4', lang: true, pixel: true, zellen: true,
      text: 'Wo die Grafikkarte die Karte nicht zeichnet (Handy, Rechner ohne Grafikkarte), stand weit weg ein Bild mit einem Punkt für 4 × 4 Felder: Küsten und Wälder in Klötzen, die Länder der Gegner in Flecken ohne Grenze. Jetzt ist es ein Punkt für höchstens 2 × 2 Felder, auf «Erde (leicht)» jedes Feld, und Grenzen und kleine Länder bleiben sichtbar. Unter Menü, Einstellungen, «Kartenschärfe» wählst du «Sparsam», «Normal» oder «Fein». Mit «Stücke 4×4» rechnet das Spiel weiter in Stücken, die Karte zeigt die Grenzen aber rund statt als Treppen, auf jedem Gerät. Hier gleitet die Ansicht hinein und hinaus, alle 25 s greifst du Varnholm an.',
      map: { w: 900, h: 600, seed: 974, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 260, box: [0, 0, 450, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 360, 330, 10], [UT.CITY, 230, 400, 5], [UT.FACTORY, 250, 250, 2], [UT.SAM, 330, 160, 3]] },
      foes: [{ name: 'Varnholm', x: 600, y: 200, box: [450, 0, 900, 300], troops: 60000, build: [[UT.CITY, 610, 210, 12]] },
        { name: 'Brenna', x: 600, y: 420, box: [450, 300, 900, 600], troops: 60000, build: [[UT.CITY, 580, 410, 7]] }],
      allow: ALL, quest: none,
      look: glideTour,
      loop: [6, 25, function (Q) { if (Q.me.troops < 40000) Q.me.troops = 60000; Q.g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.5, -1, -1, 0); }],
      tips: [{ text: 'Menü, Einstellungen, «Kartenschärfe»: wie genau die Karte von weit weg ist.', el: '#bMenu' }]
    },
    {
      n: 300, date: '17.12.2026', title: 'Langes Spiel: Land fällt in Stücken (Test)', lang: true, zellen: true,
      text: 'Test für Plan 5, Schalter «Stücke 4×4 (Test, Langes Spiel)» auf dem Startbildschirm, auch in der Pixel-Version (oder ?zellen=1 in der Adresse): Ein Angriff nimmt ein Stück von 4 × 4 Feldern auf einmal, das Spiel rechnet so weniger. Im normalen Langen Spiel zeichnet die Grafikkarte die Grenze trotzdem weich, und ein Stück füllt sich von der Seite des Angreifers her. In der Pixel-Version sieht man die Stücke noch kantig, die weiche Anzeige kommt dort später. Ohne Schalter bleibt alles wie bisher.',
      map: { w: 200, h: 100, seed: 990, shapes: [rect(20, 20, 180, 80)] },
      me: { x: 50, y: 50, box: [0, 0, 100, 100], troops: 200000, gold: 2000000, build: [[UT.CITY, 45, 50, 6]] },
      foes: [{ name: 'Varnholm', x: 150, y: 50, box: [100, 0, 200, 100], troops: 60000 }],
      allow: ALL, quest: none,
      loop: [6, 25, function (Q) { const g = Q.g; if (Q.me.troops < 150000) Q.me.troops = 200000; g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.6, -1, -1, 0); }]
    },
    {
      n: 240, date: '17.12.2026', title: 'Langes Spiel: kein Reich fällt in einer Sekunde', lang: true,
      text: 'Ein Angriff durfte einem Reich ab 3000 Feldern nur 3 % pro Sekunde nehmen, darunter gar keine Grenze mehr. Ein Reich knapp über 3000 Feldern, von zwei riesigen Armeen zugleich angegriffen, verlor so fast die Hälfte in einer Sekunde. Jetzt verliert ein Reich an alle Angriffe zusammen höchstens 20 % seines Landes pro Sekunde, egal wie gross es ist. Hier greifen du und Brenna Varnholm gleichzeitig mit grosser Übermacht an: Es fällt Stück für Stück, nicht auf einen Schlag.',
      map: { w: 240, h: 120, seed: 1238, shapes: [rect(4, 4, 236, 116)] },
      me: { x: 40, y: 60, box: [0, 0, 90, 120], troops: 3000000, gold: 2000000 },
      foes: [{ name: 'Varnholm', x: 120, y: 60, box: [90, 0, 150, 120], troops: 200000 },
        { name: 'Brenna', x: 200, y: 60, box: [150, 0, 240, 120], troops: 3000000 }],
      allow: ALL, quest: none,
      loop: [5, 20, function (Q) {
        const g = Q.g, v = Q.foe[0], b = Q.foe[1];
        if (!v.alive) return;
        Q.me.troops = Math.max(Q.me.troops, 3000000); b.troops = Math.max(b.troops, 3000000);
        if (!Q.me.out.some(function (a) { return a.active && a.tid === v.id; })) g.attack(Q.me, v.id, 2500000, -1, -1, 0);
        if (!b.out.some(function (a) { return a.active && a.tid === v.id; })) g.attack(b, v.id, 2500000, -1, -1, 0);
      }]
    },
    {
      n: 242, date: '18.12.2026', title: 'Pixel-Version: Zoomen wie ein Fall auf die Erde', lang: true, pixel: true,
      text: 'Weit draussen zeigte die Pixel-Version eine andere Karte als nah: eckige Grenzen und kräftige Farben, dann runde Grenzen in anderer Form, dann kaum noch Farbe. Bei jedem Wechsel sprang das Bild, auch wenn eine Kachel etwas später kam. Jetzt folgen Reichsfarbe und Grenze überall derselben Regel: gleiche runde Form, die Farbe wird beim Hineinzoomen stetig schwächer. Eine Kachel erscheint erst mit ihren Grenzen, bis dahin liegt die grobe Landschaft in denselben Farben darunter. Hier fällt die Ansicht von selbst von weit draussen bis nah und steigt wieder auf, bis du selbst zoomst.',
      map: { w: 900, h: 600, seed: 974, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 260, box: [0, 0, 450, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 360, 330, 10], [UT.CITY, 230, 400, 5], [UT.FACTORY, 250, 250, 2], [UT.SAM, 330, 160, 3]] },
      foes: [{ name: 'Varnholm', x: 600, y: 200, box: [450, 0, 900, 300], troops: 60000, build: [[UT.CITY, 610, 210, 12]] },
        { name: 'Brenna', x: 600, y: 420, box: [450, 300, 900, 600], troops: 60000, build: [[UT.CITY, 580, 410, 7]] }],
      allow: ALL, quest: none, cam: [450, 300, 0.8],
      look: glideFall
    },
    {
      n: 239, date: '17.12.2026', title: 'Pixel-Version: keine Streifen mehr zwischen den Kacheln beim Zoomen', lang: true, pixel: true,
      text: 'Die Landschaft liegt in Kacheln von 64 × 64 Feldern auf dem Bildschirm. Beim Rein- und Rauszoomen und auf dem Handy, wenn die Vergrösserung zwischen zwei ganzen Stufen stand, blieb zwischen zwei Kacheln manchmal eine Lücke von einem Pixel: Quer über die Karte lief eine dünne blaue Linie, oft als Kreuz. Jetzt schliesst jede Kachel genau an die nächste an. Hier gleitet die Ansicht von selbst hinein und wieder hinaus, bis du selbst zoomst.',
      map: { w: 900, h: 600, seed: 974, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 260, box: [0, 0, 450, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 360, 330, 10], [UT.CITY, 230, 400, 5], [UT.FACTORY, 250, 250, 2], [UT.SAM, 330, 160, 3]] },
      foes: [{ name: 'Varnholm', x: 600, y: 200, box: [450, 0, 900, 300], troops: 60000, build: [[UT.CITY, 610, 210, 12]] },
        { name: 'Brenna', x: 600, y: 420, box: [450, 300, 900, 600], troops: 60000, build: [[UT.CITY, 580, 410, 7]] }],
      allow: ALL, quest: none,
      look: glideTour
    },
    {
      n: 238, date: '17.12.2026', title: 'Pixel-Version: Städte zittern beim Zoomen nicht mehr', lang: true, pixel: true,
      text: 'Beim Rein- und Rauszoomen gleitet die Landschaft stufenlos grösser oder kleiner. Städte, Fabriken und die anderen Gebäude wurden dabei aber nur in ganzen Pixelstufen grösser und rasteten bei jedem Bild auf einem anderen Raster ein: Sie zitterten, waren kurz zu gross oder zu klein und rutschten gegen ihren Boden. Jetzt wachsen und schrumpfen sie genau mit der Landschaft und bleiben auf ihrem Platz. Hier gleitet die Ansicht von selbst auf die grosse Stadt und wieder hinaus, bis du selbst zoomst.',
      map: { w: 900, h: 600, seed: 974, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 260, box: [0, 0, 450, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 360, 330, 10], [UT.CITY, 230, 400, 5], [UT.FACTORY, 250, 250, 2], [UT.SAM, 330, 160, 3]] },
      foes: [{ name: 'Varnholm', x: 600, y: 200, box: [450, 0, 900, 300], troops: 60000, build: [[UT.CITY, 610, 210, 12]] },
        { name: 'Brenna', x: 600, y: 420, box: [450, 300, 900, 600], troops: 60000, build: [[UT.CITY, 580, 410, 7]] }],
      allow: ALL, quest: none,
      look: glideTour
    },
    {
      n: 237, date: '17.12.2026', title: 'Pixel-Version: die Grenze überall gleich weit', lang: true, pixel: true,
      text: 'Die Länder und Grenzen werden für jedes Stück der Karte (64 × 64 Felder) einzeln gerechnet. Bisher holte jedes Stück den Stand dann, wenn es mit dem letzten fertig war, und so lag dein Land auf einem Stück weiter vorne als auf dem nächsten: an der Kante sah man eine Stufe oder einen Strich, bis zu mehreren Sekunden lang. Jetzt holen alle Stücke im Bild ihren Stand im selben Moment und kommen zusammen auf den Bildschirm. Ein Stück, das neu ins Bild kommt, bekommt sein Land zuerst, statt hinter den anderen zu warten, und ein Stück, das neu gezeichnet wird, behält sein Land, bis das neue da ist.',
      map: { w: 160, h: 90, seed: 1230, shapes: [rect(4, 4, 156, 86)] },
      me: { x: 40, y: 45, box: [28, 33, 52, 57], troops: 400000, gold: 5000000, build: [[UT.CITY, 40, 45, 6]] },
      foes: [{ name: 'Ostland', x: 142, y: 45, box: [132, 30, 154, 60], troops: 60000, build: [[UT.CITY, 143, 45, 4]] }],
      allow: ALL, quest: none, cam: [64, 45, 6],
      // into the free land again and again; the border crosses the edges of the pieces (64 fields)
      loop: [3, 4, function (Q) { if (Q.me.tiles < 7000) Q.g.attack(Q.me, 0, Q.me.troops * 0.25, -1, -1, 0); }]
    },
    {
      n: 236, date: '16.12.2026', title: 'Forschung schliessen, Mausrad umkehren', lang: true, research: true,
      text: 'Aus dem Forschungsfenster kommst du jetzt leichter heraus: Oben rechts steht ein Kreuz, das beim Scrollen sichtbar bleibt (vorher war «Schliessen» ganz unten unter dem Baum), und ein Klick neben das Fenster schliesst es auch, wie Escape. Zoomt das Mausrad auf einem Gerät verkehrt herum, weil Maus oder Treiber es umdrehen, kannst du es unter Menü, Einstellungen, «Mausrad umkehren» umschalten. Das gilt nur für dieses Gerät.',
      map: { w: 300, h: 200, seed: 961, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 5]] },
      foes: [], allow: ALL, quest: none,
      events: [[1, function (Q) { for (const c of Q.me.units) if (c.type === UT.CITY) c.uni = 1; Q.g.research(Q.me, 'blitz'); }]],
      tips: [{ text: 'Forschung öffnen: das Kreuz oben rechts oder ein Klick daneben schliesst sie.', el: '#techFab' }]
    },
    {
      n: 235, date: '17.12.2026', title: 'Langes Spiel: Fabriken, Häfen und Flugplätze bringen mehr Gold', lang: true, lock: true,
      text: 'Alles, was Fabriken, Häfen und Flugplätze bringen, ist um die Hälfte höher: eine Lieferung der Bahn, ein Handelsschiff, ein Frachtflug und das feste Gold jeder Fabrikstufe (6 statt 4 pro Tick). Fabrik und Stadt bringen etwa 3 800 statt 2 560 Gold pro Sekunde, ein Hafen auf Stufe 3 mit einem Partner weit weg 6 600 statt 4 430, ein Flugplatz 9 100 statt 6 070. Das Verhältnis untereinander bleibt gleich.',
      map: { w: 300, h: 160, seed: 1234, shapes: [rect(10, 10, 140, 150), rect(190, 10, 290, 150)] },
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 300000, gold: 0, build: [[UT.FACTORY, 60, 60, 1], [UT.CITY, 100, 60, 2], [UT.PORT, 140, 110, 1], [3.5, 60, 115, 1]] },
      foes: [{ name: 'Seeland', x: 240, y: 80, box: [150, 0, 300, 160], troops: 300000, build: [[UT.PORT, 190, 110, 1], [UT.CITY, 240, 60, 3]] }],
      allow: ALL, quest: none, cam: [150, 80, 2]
    },
    {
      n: 234, date: '17.12.2026', title: 'Langes Spiel: Krieg kostet mehr Gold', lang: true,
      text: 'Ein Angriff auf ein anderes Land kostet jetzt 80 statt 50 Gold pro 1000 Truppen und Sekunde, gegen Bots die Hälfte, freies Land weiterhin nichts. Ein Angriff mit 100K Truppen kostet also 8K Gold pro Sekunde. Oben links siehst du, was dein Angriff gerade kostet und was der Krieg insgesamt gekostet hat.',
      map: { w: 300, h: 160, seed: 1234, shapes: [rect(10, 10, 290, 150)] },
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 1000000, gold: 3000000 },
      foes: [{ name: 'Varnholm', x: 230, y: 80, box: [150, 0, 300, 160], troops: 1500000 }],
      allow: ALL, quest: none, cam: [150, 80, 2],
      loop: [6, 30, function (Q) { const me = Q.me; me.troops = Math.max(me.troops, 1000000); Q.g.attack(me, Q.foe[0].id, me.troops * 0.2, -1, -1, 0); }],
      tips: [{ text: 'Oben links: was der Krieg gerade kostet, mit Gold pro Sekunde.', el: '#warBox' }]
    },
    {
      n: 233, date: '16.12.2026', title: 'Langes Spiel: sofort angreifen, Nationen warten zuerst', lang: true, lock: true,
      text: 'Du musst nicht mehr zuerst eine Uni bauen und forschen, bevor du andere Länder angreifen darfst: Nach der kurzen Schonfrist am Anfang geht es sofort. Die Nationen dagegen lassen dich am Anfang in Ruhe: Sie greifen Spieler und andere Nationen erst an, wenn ihre Städte zusammen 3 Stufen haben, spätestens nach 8 Minuten, oder wenn du sie zuerst angreifst. Hier greifst du Brenna gleich an.',
      map: { w: 300, h: 160, seed: 1233, shapes: [rect(10, 10, 290, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 150, 160], troops: 600000, gold: 500000 },
      foes: [{ name: 'Brenna', x: 230, y: 80, box: [150, 0, 300, 160], troops: 200000, gold: 500000 }],
      allow: ALL, quest: none, cam: [150, 80, 2],
      events: [[6, function (Q) { Q.g.attack(Q.me, Q.foe[0].id, Q.me.troops * 0.4, -1, -1, 0); }]]
    },
    {
      n: 231, date: '16.12.2026', title: 'Langes Spiel: Nationen schlagen zuerst aus der Ferne', lang: true,
      text: 'Bevor eine Nation ein Land mit Truppen angreift, schwächt sie es aus der Ferne: Sie schickt einen Spion, Marschflugkörper auf die Flugabwehr und die Städte und ab Forschungsstufe 4 Bomber. Die Truppen kommen erst 20 Sekunden später. Wer sie angreift, bekommt die Antwort auch aus der Luft. Dafür bauen Nationen früh ein Raketensilo und später einen Flugplatz. Bots greifen nur noch an, wer sie angreift. Hier greifst du Varnholm an, und Varnholm schlägt mit Marschflugkörpern zurück.',
      map: { w: 300, h: 160, seed: 1231, shapes: [rect(10, 10, 290, 150)] },
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 400000, gold: 2000000, build: [[UT.CITY, 60, 50, 6], [UT.CITY, 70, 115, 4], [UT.SAM, 100, 80]] },
      foes: [{ name: 'Varnholm', x: 230, y: 80, box: [150, 0, 300, 160], troops: 400000, gold: 20000000, ai: true, build: [[UT.CITY, 230, 50, 5], [UT.CITY, 240, 115, 4], [UT.SILO, 260, 80, 3]] }],
      allow: ALL, quest: none, cam: [150, 80, 2],
      loop: [6, 40, function (Q) { const g = Q.g, me = Q.me; g.attack(me, Q.foe[0].id, me.troops * 0.15, -1, -1, 0); }],
      tips: [{ text: 'Schau auf Varnholm: Nach deinem Angriff fliegen Marschflugkörper auf deine Flugabwehr und deine Städte.', el: '#warBox' }]
    },
    {
      n: 232, date: '16.12.2026', title: 'Langes Spiel: Beute ist nur das Gold des Eroberten', lang: true, lock: true,
      text: 'Gold gibt es erst, wenn ein Reich ganz erobert ist, und dann nur das Gold, das es noch hat: von Nationen alles, von Spielern und Bots die Hälfte. Die Prämie nach seiner Landgrösse (60 Gold pro Feld) gibt es im Langen Spiel nicht mehr. Hier eroberst du einen Bot mit gut 300 000 Gold und bekommst die Hälfte davon.',
      map: { w: 300, h: 160, seed: 1231, shapes: [rect(10, 10, 290, 150)] },
      me: { x: 80, y: 80, box: [0, 0, 200, 160], troops: 2000000, gold: 0 },
      foes: [{ bot: 1, x: 250, y: 80, box: [200, 0, 300, 160], troops: 5000, gold: 300000 }],
      allow: ALL, quest: none, cam: [150, 80, 2],
      events: [[6, function (Q) { Q.g.attack(Q.me, Q.foe[0].id, 1500000, -1, -1, 0); }]]   // (from 6 s: the first 5 s nobody may be attacked)
    },
    {
      n: 230, date: '16.12.2026', title: 'Langes Spiel: Land bringt kein Gold', lang: true, lock: true,
      text: 'Seit Krieg Gold kostet (Szene 226), brachte auch jedes Feld Gold, ein grosses Reich bis einige Tausend pro Sekunde. Das ist wieder weg: Wer angreift, zahlt dafür, und das Land soll es nicht wieder ausgleichen. Gold kommt vom Grundeinkommen (1 500 pro Sekunde, egal wie gross dein Land ist), von Städten und Fabriken, von Zügen, Schiffen und Flügen und als Beute beim Erobern.',
      map: { w: 300, h: 160, seed: 1229, shapes: [rect(10, 10, 290, 150)] },
      me: { x: 150, y: 80, box: [0, 0, 300, 160], troops: 300000, gold: 0 },
      foes: [], allow: ALL, quest: none, cam: [150, 80, 2]
    },
    {
      n: 229, date: '16.12.2026', title: 'Nationen übers Meer lassen dir Ruhe', lang: true,
      text: 'Eine Nation auf einer anderen Insel schickte dir bisher etwa alle 20 Sekunden ein Boot, ohne Pause. Jetzt schickt sie dir höchstens alle 2 Minuten eines. Greifst du sie an, schlägt sie zurück, auch öfter, aber nur mit so vielen Truppen, wie dein grösster Angriff hatte: Sie drängt dich ein wenig zurück, ihr fresst euch nicht gegenseitig auf. Eine Minute nach deinem letzten Angriff hat sie sich beruhigt. Mit Nachbarn an Land ändert sich nichts. Hier landest du alle 2 Minuten auf Tunesien, und Tunesien antwortet mit einem kleinen Boot.',
      map: { w: 200, h: 120, seed: 1229, shapes: [rect(4, 4, 90, 116), rect(110, 4, 196, 116)] },
      me: { x: 45, y: 60, box: [0, 0, 100, 120], troops: 600000, gold: 300000 },
      foes: [{ name: 'Tunesien', x: 150, y: 60, box: [100, 0, 200, 120], troops: 300000, ai: 1 }],
      allow: ALL, quest: none, cam: [100, 60, 2],
      loop: [6, 30, function (Q, k) {   // (from 6 s: the first 5 s nobody may be attacked)
        const g = Q.g, me = Q.me, own = g.owner, W = g.W;
        // the own island stays whole (the scene starts over), what Tunesien took goes back
        for (let t = 0; t < g.N; t++) if (own[t] && own[t] !== me.id && t % W < 100 && g.map.land[t]) g.conquer(me, t);
        me.troops = Math.max(me.troops, 600000);
        if (k % 4 === 1) Q.boat(me, 150, 30 + (k * 13) % 60, 20000);
      }]
    },
    {
      n: 228, date: '16.12.2026', title: 'Langes Spiel: Fabriken bringen mehr, Häfen weniger', lang: true, lock: true,
      text: 'Gemessen auf einer flachen Karte, jedes Gebäude allein: Ein Hafen auf Stufe 3 mit einem Partner weit weg hatte sich nach gut einer Minute bezahlt gemacht, ein Flugplatz erst nach 8 Minuten. Jetzt bringt eine Lieferung der Bahn 50 % mehr Gold (Fabrik und Stadt 2 500 statt 1 700 Gold pro Sekunde), ein Handelsschiff ein Drittel (Hafen Stufe 3: 4 400 statt 13 300) und ein Frachtflug 40 % mehr (Flugplatz: 6 000 statt 4 300). Fabriken bringen damit pro Gold am meisten, weil sie sonst nichts können; Hafen und Flugplatz bringen dazu Schiffe, Flieger und Reichweite.',
      map: { w: 300, h: 160, seed: 1227, shapes: [rect(10, 10, 140, 150), rect(190, 10, 290, 150)] },
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 300000, gold: 0, build: [[UT.FACTORY, 60, 60, 1], [UT.CITY, 100, 60, 2], [UT.PORT, 140, 110, 1], [3.5, 60, 115, 1]] },
      foes: [{ name: 'Seeland', x: 240, y: 80, box: [150, 0, 300, 160], troops: 300000, build: [[UT.PORT, 190, 110, 1], [UT.CITY, 240, 60, 3]] }],
      allow: ALL, quest: none, cam: [150, 80, 2]
    },
    {
      n: 227, date: '16.12.2026', title: 'Pixel-Version: eigener Rand kräftiger, Boote zeigen ihre Richtung', lang: true, pixel: true,
      text: 'Am Rand deines Landes siehst du deine Farbe besser: Das Band innen an der Grenze ist breiter (nah 11 statt 7 Kunstpixel, mittel 5 statt 2), kräftiger gefärbt und läuft langsamer aus. Und ein Truppenboot weit weg zeigt jetzt in 8 Richtungen dorthin, wohin es fährt; bisher zeigte das Zeichen nur nach links oder rechts, und ein Boot nach Nordosten rutschte seitwärts übers Wasser. Hier schickt Tunesien alle 12 Sekunden ein Boot schräg über die Meerenge.',
      map: { w: 200, h: 140, seed: 1226, shapes: [rect(4, 50, 90, 136), rect(110, 4, 196, 90)] },
      me: { x: 45, y: 95, box: [0, 40, 100, 140], troops: 200000, gold: 300000 },
      foes: [{ name: 'Tunesien', x: 155, y: 45, box: [100, 0, 200, 100], troops: 300000 }],
      allow: ALL, quest: none, cam: [100, 70, 2],
      loop: [3, 12, function (Q) { Q.boat(Q.foe[0], 60, 52, 4000); }]
    },
    {
      n: 226, date: '16.12.2026', title: 'Langes Spiel: Krieg kostet Gold', lang: true,
      text: 'Truppen, die gegen ein anderes Land kämpfen, kosten jetzt Gold: 100 Gold pro 1000 Truppen und Sekunde (zuerst 50, dann 80), gegen Bots die Hälfte. Freies Land kostet nichts. Oben links über der Rangliste steht, was deine Angriffe gerade kosten. Greifst du innert 20 Sekunden wieder an, zählt die Zahl weiter, nach einer längeren Pause beginnt sie neu. Darunter steht, was der Krieg im ganzen Spiel gekostet hat. Ohne Gold schrumpft ein Angriff. (Am selben Tag brachte auch Land Gold, und die Beute war ein Drittel; jetzt bringt Land nichts und Beute ist nur das Gold des Eroberten, Szenen 230 und 232.)',
      map: { w: 300, h: 160, seed: 1226, shapes: [rect(10, 10, 290, 150)] },
      me: { x: 70, y: 80, box: [0, 0, 150, 160], troops: 1000000, gold: 2000000 },
      foes: [{ name: 'Varnholm', x: 230, y: 80, box: [150, 0, 300, 160], troops: 1500000 }],
      allow: ALL, quest: none, cam: [150, 80, 2],
      // every 50 s: two attacks close together (the counter adds up), called back after 20 s; then a
      // pause of more than 20 s, and the next one starts the counter anew
      loop: [6, 5, function (Q, k) {   // (from 6 s: the first 5 s nobody may be attacked)
        const g = Q.g, me = Q.me, f = Q.foe[0], step = (k - 1) % 10;
        if (step === 0) me.troops = Math.max(me.troops, 1000000);
        if (step <= 1) g.attack(me, f.id, me.troops * 0.2, -1, -1, 0);
        else if (step === 4) for (const a of me.out) if (a.active && a.tid === f.id) g.retreat(a);
      }],
      tips: [{ text: 'Oben links über der Rangliste: was der Krieg gerade kostet und was er insgesamt gekostet hat.', el: '#warBox' }]
    },
    {
      n: 225, date: '16.12.2026', title: 'Mehrere Schiffe auf einmal schicken, sie decken den Nebel auf', lang: true,
      text: 'Halte die rechte Maustaste auf dem Wasser gedrückt und ziehe einen Rahmen um deine Kriegsschiffe: Alle im Rahmen sind gewählt. Fährst du mit der Maus übers Wasser, zeigen Linien, wohin sie fahren würden. Ein Rechtsklick (oder Linksklick) aufs Wasser schickt sie hin, nebeneinander; auf einen eigenen Hafen holt sie zurück. Von jedem Schiff führt eine Linie zum Ziel, die mit der Zeit verschwindet. Im Langen Spiel decken deine Kriegsschiffe den Nebel auf, wo sie fahren; hinter ihnen bleibt die Spur 5 Minuten offen, dann zieht der Nebel wieder zu. Escape wählt ab. Hier fahren deine vier Schiffe alle 30 Sekunden an ein anderes Stück Küste von Quellmark.',
      map: Object.assign({ seed: 925 }, STRAIT),
      me: { x: 150, y: 180, box: [0, 150, 300, 200], troops: 60000, gold: 3000000, build: [[UT.PORT, 80, 156], [UT.PORT, 220, 156]] },
      foes: [{ name: 'Quellmark', x: 150, y: 20, box: [0, 0, 300, 50], troops: 80000 }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.ship(Q.me, 110, 120, 0); Q.ship(Q.me, 130, 125, 0); Q.ship(Q.me, 170, 120, 1); Q.ship(Q.me, 190, 125, 0); }]],
      loop: [2, 30, function (Q, k) {
        const g = Q.g, W = g.W, gx = [60, 240, 150][k % 3], gy = [62, 62, 66][k % 3];
        let i = 0;
        for (const u of Q.me.units) if (u.type === UT.WARSHIP && u.active) { g.moveWarship(Q.me, (gy + (i >> 1) * 3) * W + gx + (i & 1) * 3, u.id); i++; }
      }],
      tips: [{ text: 'Rechte Maustaste auf dem Wasser gedrückt halten und einen Rahmen ziehen.', pins: function (Q) { return Q.units(Q.me, UT.WARSHIP, 2); } }]
    },
    {
      n: 224, date: '16.12.2026', title: 'Langes Spiel: bereit von allen bei Bomben und Flugzeugen', lang: true,
      text: 'Die kleine Zahl auf den Knöpfen der Bomben, Raketen und Flugzeuge zeigt jetzt, wie viele gerade bereit sind und wie viele du insgesamt hast, zum Beispiel 2/6. Vorher stand beim Nachladen nur 0, und bei Bombern, Aufklärern und der Kurzstreckenrakete fehlte die Zahl ganz. Ein Silo, das gerade eine Bombe scharf macht, zählt nicht als bereit.',
      map: { w: 300, h: 200, seed: 961, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 20000000, build: [[UT.CITY, 150, 100, 6], [UT.SILO, 110, 80, 2], [UT.SILO, 190, 80, 2], [UT.SILO, 150, 140, 2]] },
      foes: [], allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.levelPlace(Q.me, 3.5, 100, 130, 3); }]],
      tips: [{ text: 'Unten in der Leiste «Raketen» und «Flugzeuge» öffnen und die kleine Zahl oben rechts anschauen.', el: '#hotbar' }]
    },
    {
      n: 223, date: '16.12.2026', title: 'Langes Spiel: Infos in der Forschung wegwischen', lang: true, research: true,
      text: 'Das Kästchen mit den Infos im Forschungsfenster kannst du jetzt zur Seite wegwischen, dann ist mehr Platz für den Baum. Es bleibt eine schmale Lasche «Infos»: darüber wischen oder antippen holt es zurück. Am Computer geht es auch mit dem Pfeil oben rechts im Kästchen. Das Spiel merkt sich, ob du es weggewischt hast.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 5]] },
      foes: [], allow: ALL, quest: none,
      events: [[1, function (Q) { for (const c of Q.me.units) if (c.type === UT.CITY) c.uni = 1; Q.g.research(Q.me, 'blitz'); }]],
      tips: [{ text: 'Forschung öffnen, ein Kästchen antippen und die Infos zur Seite wischen.', el: '#techFab' }]
    },
    {
      n: 222, date: '16.12.2026', title: 'Pixel-Version: der Flugplatz sieht aus wie ein Flugplatz', lang: true, pixel: true,
      text: 'Vorher standen da ein paar Schuppen und kleine Jets, die Piste war nur ein dunkler Strich. Jetzt erkennst du ihn sofort: eine breite Piste mit Markierungen und Nummern, Rollwege mit gelber Linie, Hallen, ein Tower in deiner Farbe und Flugzeuge von oben. Hier stehen die fünf Ausbaustufen nebeneinander.',
      map: { w: 200, h: 120, rough: 2, seed: 956, shapes: [rect(0, 0, 200, 120)] },
      me: { x: 100, y: 60, box: [0, 0, 200, 120], troops: 60000, gold: 5000000, build: [] },
      foes: [], allow: ALL, quest: none,
      events: [[0, function (Q) { [1, 3, 7, 15, 40].forEach(function (lv, i) { Q.g.levelPlace(Q.me, 3.5, 76 + i * 12, 60, lv); }); }]],
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(100, 60, N.fitZoom(62, 16));
      }
    },
    {
      n: 221, date: '16.12.2026', title: 'Pixel-Version: kein Flackern mehr beim Zoomen', lang: true, pixel: true,
      text: 'Beim Rein- und Rauszoomen wurden Dörfer, Fabriken und Schiffe kurz blass oder verschwanden für einen Moment. Jetzt bleibt das alte Bild stehen, bis das neue ganz darüber liegt. Die Ansicht zoomt hier von selbst hinein und hinaus; du kannst auch selbst zoomen.',
      map: { w: 340, h: 235, rough: 3, seed: 956, shapes: [rect(0, 0, 340, 150), rect(0, 218, 340, 235)] },
      me: { x: 170, y: 95, box: [0, 0, 340, 150], troops: 90000, gold: 5000000, build: [[UT.PORT, 60, 149, 3], [UT.PORT, 280, 149, 12], [UT.CITY, 170, 60, 8]] },
      foes: [{ name: 'Südküste', x: 170, y: 228, box: [0, 218, 340, 235], troops: 40000, build: [[UT.PORT, 90, 219, 2], [UT.CITY, 170, 230, 5]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        PIX_ROW.forEach(function (ty, i) { Q.g.levelPlace(Q.me, ty, 150 + i * 20, 136, 15); });
        Q.ship(Q.me, 185, 163, 0); Q.ship(Q.me, 212, 164, 1); Q.ship(Q.me, 240, 164, 3);
      }]],
      look: zoomTour
    },
    {
      n: 220, date: '16.12.2026', title: 'Langes Spiel: jede Uni forscht gleich schnell', lang: true, research: true,
      text: 'Jede Uni bringt gleich viele Punkte, 1,2 pro Sekunde, egal wie gross ihre Stadt ist. Bisher war eine Uni in einer grossen Stadt schneller (1,2 · (1 + Stadtstufe / 10)). Eine Forschung der ersten Stufe dauert jetzt mit jeder Uni 1:07, vorher mit einer Stadt auf Stufe 3 0:51, auf Stufe 10 0:33. Grössere Forschungen dauern entsprechend länger. Hier forscht deine Uni an «Blitzkrieg».',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 120, 100, 3]] },
      foes: [], allow: ALL, quest: none,
      events: [[1, function (Q) { const c = Q.me.units.find(function (u) { return u.type === UT.CITY; }); c.uni = 1; Q.me.tech = Q.me.tech || {}; Q.g.research(Q.me, 'blitz', -1); }]],
      tips: [{ text: 'Hier öffnest du die Forschung und siehst, wie lange es noch dauert.', el: '#techFab' }]
    },
    {
      n: 219, date: '16.12.2026', title: 'Langes Spiel: eine Uni forscht an einer Sache', lang: true, research: true,
      text: 'Bisher liefen bis zu vier Forschungen gleichzeitig, auch mit nur einer Uni; die Punkte teilten sich auf. Jetzt forscht jede Uni an genau einer Sache: Mit einer Uni läuft eine Forschung, mit drei Unis drei. Jede bekommt die Punkte ihrer eigenen Uni, die grösste Stadt nimmt die erste. Was keinen Platz hat, wartet in der Warteschlange und beginnt, sobald eine Uni frei wird. Hier hast du zwei Unis: Zwei Forschungen laufen, die dritte wartet.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 5]] },
      foes: [], allow: ALL, quest: none,
      events: [[1, function (Q) { for (const c of Q.me.units) if (c.type === UT.CITY) c.uni = 1; Q.me.tech = Q.me.tech || {}; for (const id of ['blitz', 'auf1', 'abw1']) Q.g.enqueue(Q.me, id); }]],
      tips: [{ text: 'Hier öffnest du die Forschung: «2 von 2 laufen».', el: '#techFab' }]
    },
    {
      n: 218, date: '16.12.2026', title: 'Langes Spiel: Warteschlange für die Forschung', lang: true, research: true,
      text: 'Läuft schon eine Forschung, stellst du die nächsten in eine Warteschlange: Rechtsklick auf ein Kästchen im Forschungsbaum, am Handy lange drücken, oder in der Beschreibung «In die Warteschlange». Ist eine Forschung fertig, beginnt die nächste aus der Liste. Eine Sache darf auf das warten, was sie braucht, wenn das schon läuft oder weiter vorne steht. Die Liste steht im Forschungsfenster unter dem, was läuft; das Kreuz nimmt etwas heraus. Hier hast du eine Uni: «Radarstation» läuft, danach kommen zwei weitere.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 6]] },
      foes: [], allow: ALL, quest: none,
      events: [[1, function (Q) { const c = Q.me.units.find(function (u) { return u.type === UT.CITY; }); c.uni = 1; Q.me.tech = Q.me.tech || {}; Q.g.techDone(Q.me, 'blitz'); for (const id of ['auf1', 'auf2', 'abw1']) Q.g.enqueue(Q.me, id); }]],
      tips: [{ text: 'Hier öffnest du die Forschung. Rechtsklick auf ein Kästchen: in die Warteschlange.', el: '#techFab' }]
    },
    {
      n: 217, date: '16.12.2026', title: 'Langes Spiel: andere Länder erst nach der ersten Forschung angreifen', lang: true, research: true, lock: true,
      text: 'Am Anfang breitest du dich aus: Freies Land und Bots kannst du immer angreifen, andere Spieler und Nationen erst, wenn deine erste Forschung fertig ist. Tippst du vorher auf ein Land, steht dort «Gesperrt: zuerst eine Uni bauen und etwas erforschen», mit einem Knopf zur Forschung. Die erste Uni geht jetzt schon ab Stadtstufe 3 und kostet 250 000 statt 1 Mio. Nationen sind frei, sobald ihre Städte zusammen 3 Stufen haben, spätestens nach 8 Minuten. Wer angegriffen wird, darf immer zurückschlagen. Hier hast du eine Stadt auf Stufe 3: Baue die Uni, erforsche etwas, dann geht der Angriff auf Brenna.',
      map: { w: 300, h: 200, seed: 1215, shapes: [rect(4, 4, 296, 196)] },
      me: { x: 90, y: 100, box: [0, 0, 160, 200], troops: 200000, gold: 400000, build: [[UT.CITY, 80, 100, 3]] },
      foes: [{ name: 'Brenna', x: 230, y: 100, box: [160, 0, 300, 200], troops: 100000 }],
      allow: ALL, quest: none, cam: [140, 100, 2],
      tips: [{ text: 'Hier öffnest du die Forschung, mit «Uni bauen» oben.', el: '#techFab' }]
    },
    {
      n: 215, date: '16.12.2026', title: 'Pixel-Version: kein Verdichten von Hand, Angriffe in einer Zeile, kein Platz «Uni»', lang: true, pixel: true,
      text: 'Von Hand verdichten und ausdünnen gibt es in der Pixel-Version vorerst nicht mehr: Der Knopf im Menü, die Tasten N und V und das Doppeltippen sind weg; die Truppen stellen sich von selbst an der Grenze auf wie bisher. Ab drei eigenen Angriffen steht über dem Truppenfeld nur noch eine Zeile («3 Angriffe · …»), antippen klappt die Liste auf und wieder zu. Und in der Bauleiste ist der Platz «Uni» weg: Die Forschung öffnet der Knopf «Forschung» unten rechts. Hier greifst du drei Nachbarn auf einmal an.',
      map: { w: 300, h: 200, seed: 1214, shapes: [rect(4, 4, 296, 196)] },
      me: { x: 150, y: 100, box: [100, 50, 200, 150], troops: 240000, gold: 300000 },
      foes: [{ name: 'Brenna', x: 50, y: 100, box: [0, 0, 100, 200], troops: 60000 },
        { name: 'Varnholm', x: 250, y: 100, box: [200, 0, 300, 200], troops: 60000 },
        { name: 'Ostlan', x: 150, y: 25, box: [100, 0, 200, 50], troops: 60000 }],
      allow: ALL, quest: none, cam: [150, 100, 1.5],
      loop: [2, 6, function (Q) { const g = Q.g, me = Q.me; for (let i = 0; i < 3; i++) if (!me.out.some(function (a) { return a.tid === Q.foe[i].id; })) g.attack(me, Q.foe[i].id, me.troops * 0.12, -1, -1, 0); }],
      tips: [{ text: 'Drei Angriffe: eine Zeile, antippen klappt sie auf.', el: '#feedLive' }]
    },
    {
      n: 213, date: '16.12.2026', title: 'Langes Spiel: Land bringt kaum Truppen, Städte schon', lang: true,
      text: 'Wie viele Truppen du höchstens haben kannst, hing bisher stark an deinem Land. Ein grosses Reich wurde so immer stärker, je mehr es eroberte. Jetzt zählt das Land nur noch ein Viertel so viel, dafür ist der Sockel höher, so bleibt der Start gleich schnell. Wer stärker werden will, baut Städte aus: jede Stufe bringt weiter 300 000 Plätze. Hier hast du fast dreimal so viel Land wie Brenna, aber keine Stadt: Deine Grenze liegt bei etwa 740 000 (bisher wären es 1,6 Mio. gewesen). Brenna hat drei Städte auf Stufe 3 und kommt auf fast 2,9 Mio.',
      map: { w: 300, h: 200, seed: 1213, shapes: [rect(4, 4, 296, 196)] },
      me: { x: 100, y: 100, box: [0, 0, 220, 200], troops: 150000, gold: 300000 },
      foes: [{ name: 'Brenna', x: 260, y: 100, box: [220, 0, 300, 200], troops: 150000,
        build: [[UT.CITY, 250, 50, 3], [UT.CITY, 255, 100, 3], [UT.CITY, 250, 150, 3]] }],
      allow: ALL, quest: none, cam: [150, 100, 1.5]
    },
    {
      n: 214, date: '16.12.2026', title: 'Langes Spiel: grosser Kessel fällt in 20 Sekunden', lang: true,
      text: 'Ein grosser Kessel fiel bisher mit 3 Prozent des ganzen Reichs pro Sekunde. In einem grossen Reich war er damit fast sofort weg. Jetzt richtet sich das Tempo nach dem Kessel selbst: Er fällt mit 5 Prozent seiner Grösse pro Sekunde, also in höchstens 20 Sekunden, egal wie gross das Reich ist. Ein kleiner Kessel (bis 200 Felder) fällt weiter auf einmal. Hier liegt ein Stück deines Landes (3000 Felder) abgeschnitten in Varnholm. Nach 30 Sekunden fällt es in 15 Sekunden von aussen nach innen, an Varnholm und an Brenna, je nachdem, wer es berührt.',
      map: { w: 300, h: 160, seed: 1206, shapes: [rect(10, 10, 290, 150)] },
      me: { x: 250, y: 80, box: [200, 0, 300, 160], troops: 300000, gold: 100000 },
      foes: [{ name: 'Varnholm', x: 50, y: 80, box: [0, 0, 150, 160], troops: 300000 },
        { name: 'Brenna', x: 175, y: 30, box: [150, 0, 200, 160], troops: 300000 }],
      allow: ALL, quest: none, cam: [150, 80, 2],
      // the pocket: 60 × 50 tiles of Varnholm next to Brenna become the player's
      events: [[0, function (Q) { const g = Q.g; for (let y = 55; y < 105; y++) for (let x = 90; x < 150; x++) { const t = y * g.W + x; if (g.map.land[t]) g.conquer(Q.me, t); } }]]
    },
    {
      n: 212, date: '16.12.2026', title: 'Langes Spiel: Kessel fallen nach und nach, an wer angrenzt', lang: true,
      text: 'Ein abgeschnittenes Stück Land fiel bisher auf einen Schlag, und zwar an den Nachbarn mit dem grössten Angriff, auch wenn dieser Angriff ganz woanders lief. Jetzt fällt es vom Rand her nach und nach (ein grosses Stück in höchstens 20 Sekunden), und jedes Feld geht an den, der es berührt. Wer den Kessel geschlossen hat, bekommt ihn. Hier ist ein Stück von Varnholm zwischen dir und Brenna eingeschlossen. Es hält 30 Sekunden, dann teilen du und Brenna es unter euch auf, je nachdem, wie lang ihr daran grenzt.',
      map: { w: 300, h: 200, seed: 1212, shapes: [rect(4, 4, 296, 196)] },
      me: { x: 90, y: 100, box: [0, 0, 200, 200], troops: 300000, gold: 300000 },
      foes: [{ name: 'Brenna', x: 250, y: 50, box: [200, 0, 300, 100], troops: 200000 },
        { name: 'Varnholm', x: 250, y: 150, box: [200, 100, 300, 200], troops: 200000 }],
      allow: ALL, quest: none, cam: [180, 65, 3],
      // a piece of Varnholm cut off between you and Brenna (it borders you on three sides, Brenna on one)
      events: [[0, function (Q) { const g = Q.g, v = Q.foe[1]; for (let y = 40; y < 90; y++) for (let x = 160; x < 200; x++) { const t = y * g.W + x; if (g.map.land[t]) g.conquer(v, t); } }]]
    },
    {
      n: 211, date: '16.12.2026', title: 'Pixel-Version: obere Leiste kürzer, fremde Länder immer eingefärbt', lang: true, pixel: true,
      text: 'Oben rechts sind es vier Knöpfe weniger. «L» ist weg: Fremde Länder sind immer in ihrer Farbe eingefärbt, dein eigenes zeigt nur seine Grenze, darunter die Landschaft. «Handelswege» (B), Ton und Vollbild stehen jetzt im Menü (☰); Shift + B geht weiter. Auf dem Handy hat die Leiste damit wieder Luft.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 110, y: 100, box: [0, 0, 150, 200], troops: 60000, gold: 2000000, build: [[UT.CITY, 100, 90, 4]] },
      foes: [{ name: 'Ostlan', x: 200, y: 100, box: [150, 0, 300, 200], troops: 50000 }],
      allow: ALL, quest: none,
      tips: [{ text: 'Hier sind es jetzt vier Knöpfe weniger. Handelswege, Ton und Vollbild: im Menü.', el: '#bMenu' }]
    },
    {
      n: 210, date: '16.12.2026', title: 'Pixel-Version: Knöpfe «Aufstellung», «Verdichten» und «Ausdünnen» weg', lang: true, pixel: true,
      text: 'Die zwei Knöpfe «Verdichten» und «Ausdünnen» über dem Truppenfeld sind weg, dort ist jetzt mehr Karte frei, und oben der Knopf «Aufstellung» (das Raster). Das Fenster der Aufstellung (verdichten, ausdünnen, ausgleichen) öffnet jetzt nur noch an einer Stelle: im Menü (☰), oder mit der Taste N. Verdichten geht weiter: Taste V halten (Shift + V dünnt aus), am Handy doppelt tippen und ziehen. Hier wird die Front alle paar Sekunden dichter und wieder dünner.',
      map: { w: 300, h: 200, seed: 914, shapes: [circ(150, 100, 92), rect(50, 35, 250, 165)] },
      me: { x: 70, y: 100, box: [0, 0, 150, 200], troops: 80000, gold: 300000 },
      foes: [{ name: 'Brenn', x: 230, y: 100, box: [150, 0, 300, 200], troops: 70000 }],
      allow: ALL, quest: none,
      loop: [1, 8, function (Q, k) { thick(Q, 112, k % 2 ? 4 : 1); }],
      tips: [{ text: 'Hier standen die zwei Knöpfe. Verdichten: Taste V halten oder doppelt tippen.', el: '#ctrl' }]
    },
    {
      n: 209, date: '15.12.2026', title: 'Langes Spiel: Forschungsbaum verständlicher', lang: true, research: true,
      text: 'Unter jedem Kästchen steht jetzt sein Name. Gesperrte haben ein Schloss und darunter den Grund: «in 12 min», bis ihre Stufe aufgeht (vorher stand «15′», das sah aus wie Level 15), oder «zuerst Flugplatz», wenn noch etwas fehlt. Die drei echten Wahlen «entweder oder» stehen in einem Rahmen mit «oder»; tippst du eines an, steht dort, was du damit ausschliesst. Was nicht zusammengehört, steht mit Abstand: «Infrastruktur» und «Totaler Krieg» sind kein Paar. Die vier Bereiche Land, Schutz, Luft und Meer sind gleich grosse Karten im Querformat, zwei oben, zwei unten: Am PC siehst du alle auf einmal, auf einem kleineren Bildschirm schiebst du sie zur Seite. Hier läuft eine Forschung, einige sind erforscht.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 6]] },
      foes: [], allow: ALL, quest: none,
      events: [[1, function (Q) { for (const c of Q.me.units) if (c.type === UT.CITY) c.uni = 1; Q.me.tech = Q.me.tech || {}; for (const id of ['blitz', 'heer1', 'auf1']) Q.g.techDone(Q.me, id); Q.g.research(Q.me, 'rak1'); }]],
      tips: [{ text: 'Hier öffnest du den Forschungsbaum.', el: '#techFab' }]
    },
    {
      n: 208, date: '15.12.2026', title: 'Langes Spiel: «Uni» öffnet gleich die Forschung', lang: true, research: true,
      text: 'Der Knopf «Uni» öffnet jetzt direkt den Forschungsbaum, nicht mehr zuerst die Liste der Städte. Ohne Uni steht oben im Baum «Uni bauen»: Ein Klick baut sie in deiner grössten Stadt. Geht es nicht, steht dort warum, etwa «Stadt zuerst auf Stufe 5 ausbauen (jetzt 3)». Die Liste der Städte öffnet «Unis verwalten». Hier hast du eine Stadt auf Stufe 6 und genug Gold.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 6], [UT.CITY, 190, 110, 3]] },
      foes: [], allow: ALL, quest: none,
      tips: [{ text: 'Hier öffnest du die Forschung, mit «Uni bauen» oben.', el: '#techFab' }]
    },
    {
      n: 207, date: '15.12.2026', title: 'Pixel-Version: Bauleiste in der Mitte, mit Namen', lang: true, pixel: true,
      text: 'Die Bauleiste steht jetzt unten in der Mitte, mit grösseren Bildern, und unter jedem Bild steht sein Name und der Preis: «Stadt», «Flugplatz», «Bomber». Lange Namen sind gekürzt («H-Bombe»). Reihenfolge, Tasten und die vier Gruppen (Taste R) bleiben. Ist neben dem Truppenfeld zu wenig Platz, rückt sie nach rechts oder darüber. Auf dem Handy zeigt das Baumenü die Namen wie bisher.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 6], [UT.PORT, 70, 100, 1]] },
      foes: [], allow: ALL, quest: none,
      tips: [{ text: 'Name und Preis unter jedem Bild. Taste R wechselt die Gruppe.', el: '#hotbar' }]
    },
    {
      n: 206, date: '15.12.2026', title: 'Pixel-Version: Bedienung wieder gross und einstellbar', lang: true, pixel: true,
      text: 'Rangliste, Truppenfeld, Bauleiste und die Knöpfe oben sind wieder in voller Grösse (vorher 80 %). Mit «−» und «+» oben rechts oder im Menü stellst du sie zwischen 80 und 150 % ein; das bleibt gespeichert. Was auf dem Bildschirm keinen Platz hat, bleibt von selbst kleiner, auf dem Handy etwa die Knöpfe oben.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 6]] },
      foes: [], allow: ALL, quest: none,
      tips: [{ text: 'Hier machst du die Bedienung grösser oder kleiner.', el: '#bUiMore' }]
    },
    {
      n: 205, date: '16.12.2026', title: 'Ausgeschieden: keine alten Zahlen mehr unten',
      text: 'Wurde dein Land erobert, blieb unten die Leiste mit deinen Truppen, deinem Gold und «+306/s» stehen, eingefroren auf der letzten Sekunde, dazu «Verdichten», «Ausdünnen» und «Forschung». Jetzt verschwindet sie, sobald du ausgeschieden bist, und du schaust nur noch zu. Hier erobert Varnholm dein kleines Land nach ein paar Sekunden; wähle dann «Zuschauen».',
      map: { w: 200, h: 120, seed: 1204, shapes: [rect(10, 10, 190, 110)] },
      me: { x: 40, y: 60, box: [0, 0, 60, 120], troops: 3000, gold: 100000 },
      foes: [{ name: 'Varnholm', x: 130, y: 60, box: [60, 0, 200, 120], troops: 400000 }],
      allow: ALL, quest: none,
      // every 2 s (once the protection at the start is over) until Varnholm attacks; your army stays small
      loop: [1, 2, function (Q) { const f = Q.foe[0]; if (!Q.me.alive || f.out.some(function (a) { return a.active; })) return; Q.me.troops = Math.min(Q.me.troops, 3000); Q.push(f, Q.me, 0.6, 61, 60); }]
    },
    {
      n: 204, date: '16.12.2026', title: 'Pixel-Version: Flugzeug anklicken zeigt seine Daten', lang: true, pixel: true,
      text: 'Klickst oder tippst du auf ein Flugzeug, bleibt seine Karte offen: wem es gehört, was es tut und wohin es fliegt. Die Karte fliegt neben dem Flugzeug mit, bis du woanders hinklickst oder es landet. Das geht jetzt auch auf dem Handy, wo man nicht mit der Maus darüberfahren kann, und auch für Frachtflugzeuge. Hier ist der Bomber schon angeklickt.',
      map: { w: 320, h: 160, seed: 1204, shapes: [rect(10, 20, 310, 140)] },
      me: { x: 40, y: 80, box: [0, 0, 110, 160], troops: 80000, gold: 0, build: [[3.5, 40, 80, 3], [UT.CITY, 60, 60, 4]] },
      foes: [{ name: 'Varnholm', x: 270, y: 80, box: [110, 0, 320, 160], troops: 120000, build: [[UT.CITY, 250, 70, 6], [UT.FACTORY, 265, 105, 3]] }],
      allow: ALL, quest: none, cam: [120, 80, 3],
      loop: [6, 10, function (Q, k) { Q.fire(Q.me, UT.BOMBER, 250, 70 + (k % 2) * 35); }],
      // on the page only: as if the player had clicked the bomber, its card stays beside it
      look: function (v, g) {
        if (!G.ui || !G.ui.pinDemo) return;
        const a = v.nwPin && v.nwPin.g === g ? v.nwPin : (v.nwPin = { g: g, u: null });
        if (a.u && a.u.active) return;
        a.u = g.units.find(function (u) { return u.active && G.isPlane(u.type); }) || null;
        if (a.u) G.ui.pinDemo(a.u);
      }
    },
    {
      n: 203, date: '15.12.2026', title: 'Langes Spiel: Angriffe auf Länder langsamer', lang: true,
      text: 'Im Langen Spiel laufen Angriffe auf das Land anderer Spieler jetzt mit 60 Prozent des bisherigen Tempos. Neutrales Land nimmst du so schnell wie bisher. Dazu nimmt ein einzelner Angriff einem grossen Reich (ab 3000 Feldern) höchstens 3 Prozent seines Landes pro Sekunde, auch mit grosser Übermacht. Hier stehen deine Truppen im Osten, der Westen ist leer, und Varnholm greift alle 20 Sekunden mit fast zehnfacher Übermacht an. Bisher hätte es fast die Hälfte deines Landes in einer Sekunde genommen, jetzt frisst es sich Schritt für Schritt hinein.',
      map: { w: 300, h: 200, seed: 996, shapes: [rect(10, 20, 290, 180)] },
      me: { x: 200, y: 100, box: [60, 0, 300, 200], troops: 600000, gold: 300000 },
      foes: [{ name: 'Varnholm', x: 35, y: 100, box: [0, 0, 60, 200], troops: 900000 }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { emptyWest(Q, 200); }]],
      // before every attack the player gets the land back and the west is emptied again
      loop: [4, 20, function (Q) { giveBack(Q, 60); emptyWest(Q, 200); Q.foe[0].troops = Math.max(Q.foe[0].troops, 6000000); Q.push(Q.foe[0], Q.me, 0.8, 62, 100); }]
    },
    {
      n: 202, date: '15.12.2026', title: 'Pixel-Version: Ladebild beim Spielstart', lang: true, pixel: true,
      text: 'Beim Start eines Spiels zeigt die Pixel-Version ein Ladebild mit echtem Fortschritt: Karte laden, Spiel aufbauen, Landschaft vorbereiten. Dahinter bekommen die Helfer, die die Landschaft zeichnen, ihre Kopie der Karte und wärmen sich auf. So muss das erste Hineinzoomen nicht mehr auf sie warten. Höchstens 5 Sekunden, dann geht es auf jeden Fall los. Beim Zoomen gibt es nie ein Ladebild. Hier siehst du es einmal kurz.',
      map: { w: 160, h: 90, seed: 1202, shapes: [rect(4, 4, 156, 86)] },
      me: { x: 50, y: 45, box: [20, 15, 80, 75], troops: 60000, gold: 1000000, build: [[UT.CITY, 50, 45, 8]] },
      foes: [{ name: 'Ostland', x: 125, y: 45, box: [100, 20, 150, 70], troops: 60000, build: [[UT.CITY, 125, 45, 5]] }],
      allow: ALL, quest: none, cam: [80, 45, 4],
      look: function (v, g) {
        const a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || g.ticks < 10 || !G.ui || !G.ui.ladeDemo) return;
        a.done = true; G.ui.ladeDemo(3000);
      }
    },
    {
      n: 201, date: '15.12.2026', title: 'Pixel-Version: Nebel deutlicher, Städte im Nebel versteckt', lang: true, pixel: true,
      text: 'Der Nebel ist jetzt auf jeder Stufe gleich gut zu sehen, auch ganz weit weg und dort, wo die Karte noch lädt. Im Nebel sind nun auch Städte, Fabriken, Häfen und Handelsschiffe versteckt, bis du sie siehst. Bomben in den Nebel bleiben erlaubt, aber blind: Die Vorschau verrät nichts Verstecktes. Hier siehst du die Stadt von Varnholm an der Grenze, die Hauptstadt, die Fabrik und den Hafen weiter hinten nicht. Auf dem Startbildschirm lässt sich der Nebel mit der Option «Nebel» ausschalten.',
      map: { w: 900, h: 600, seed: 1201, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 300, box: [0, 0, 420, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 260, 20], [UT.CITY, 360, 360, 8], [UT.FACTORY, 250, 330, 2]] },
      foes: [{ name: 'Varnholm', x: 620, y: 300, box: [420, 0, 900, 600], troops: 60000,
        build: [[UT.CITY, 452, 300, 6], [UT.CITY, 620, 300, 20], [UT.FACTORY, 640, 220, 3], [UT.PORT, 750, 380, 2], [UT.DEFENSE, 560, 360, 2]] }],
      allow: ALL, quest: none, cam: [470, 300, 1.4]
    },
    {
      n: 200, date: '15.12.2026', title: 'Pixel-Version: Grenzen zwischen fremden Ländern deutlicher', lang: true, pixel: true,
      text: 'Zwischen zwei fremden Ländern sah man von nah nur eine dünne graue Linie. Jetzt hat jede Seite einen schmalen Streifen in der Farbe ihres Landes. Deine eigene Grenze bleibt die kräftigste. Die Ansicht fliegt an die Ecke, wo dein Land, Varnholm und Brenna zusammenstossen. Im Nebel bleiben die Grenzen schwach.',
      map: { w: 900, h: 600, seed: 974, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 260, box: [0, 0, 450, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 360, 330, 10], [UT.CITY, 420, 290, 5], [UT.FACTORY, 250, 250, 2], [UT.SAM, 330, 160, 3]] },
      foes: [{ name: 'Varnholm', x: 600, y: 200, box: [450, 0, 900, 300], troops: 60000, build: [[UT.CITY, 610, 210, 12], [UT.CITY, 490, 270, 4]] },
        { name: 'Brenna', x: 600, y: 420, box: [450, 300, 900, 600], troops: 60000, build: [[UT.CITY, 580, 410, 7], [UT.CITY, 495, 335, 3]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(472, 300, N.fitZoom(60, 36));
      }
    },
    {
      n: 199, date: '15.12.2026', title: 'Pixel-Version: Eigene Inseln erkennbar', lang: true, pixel: true,
      text: 'Gehörte dir eine ganze Insel, sah man von nah keine Farbe, nur die Küste. Jetzt läuft dein Streifen auch der Küste entlang, etwas schmaler als an einer Landgrenze. Kleine eigene Stücke (unter 400 Feldern) sind zusätzlich leicht getönt. Hier gehören dir die grosse Insel links und die kleine oben, die Insel rechts unten gehört niemandem.',
      map: { w: 240, h: 140, seed: 1199, rough: 4, shapes: [circ(60, 70, 34), circ(130, 30, 9), circ(180, 50, 22), circ(170, 112, 16), circ(218, 115, 12)] },
      me: { x: 60, y: 70, box: [0, 0, 145, 140], troops: 90000, gold: 5000000, build: [[UT.CITY, 60, 66, 12], [UT.CITY, 130, 30, 3], [UT.PORT, 92, 64, 2]] },
      foes: [{ name: 'Varnholm', x: 180, y: 50, box: [150, 0, 240, 85], troops: 60000, build: [[UT.CITY, 180, 48, 8]] },
        { name: 'Brenna', x: 170, y: 112, box: [150, 90, 200, 140], troops: 60000, build: [[UT.CITY, 170, 110, 5]] }],
      allow: ALL, quest: none, cam: [120, 70, 2.2]
    },
    {
      n: 198, date: '15.12.2026', title: 'Pixel-Version: Ausbreitung gleitet statt zu springen', lang: true, pixel: true,
      text: 'Breitet sich ein Land aus, springt die Grenze in der Pixel-Ansicht nicht mehr Stück für Stück an verschiedenen Stellen, sondern rückt überall gleichzeitig vor und gleitet weich an den neuen Ort. Auf dem Handy rückt sie gleichzeitig vor, aber ohne Gleiten, das spart Leistung.',
      map: { w: 160, h: 90, seed: 1196, shapes: [rect(4, 4, 156, 86)] },
      me: { x: 40, y: 45, box: [28, 33, 52, 57], troops: 400000, gold: 5000000, build: [[UT.CITY, 40, 45, 6]] },
      foes: [{ name: 'Ostland', x: 142, y: 45, box: [132, 30, 154, 60], troops: 60000, build: [[UT.CITY, 143, 45, 4]] }],
      allow: ALL, quest: none, cam: [56, 45, 5],
      // into the free land again and again, a quarter of the troops each time
      loop: [3, 4, function (Q) { if (Q.me.tiles < 6000) Q.g.attack(Q.me, 0, Q.me.troops * 0.25, -1, -1, 0); }]
    },
    {
      n: 197, date: '15.12.2026', title: 'Pixel-Version: Beim Zoomen lädt kein Feld mehr einzeln', lang: true, pixel: true,
      text: 'Beim Hineinzoomen sah man, wie die Felder eines nach dem anderen scharf wurden. Jetzt bleibt das gröbere Bild stehen, bis alles fertig ist, und wird dann auf einmal weich scharf. Geladen wird dort, wo der Mauszeiger steht (auf dem Handy zwischen den zwei Fingern), schon bevor du hineinzoomst.',
      map: { w: 900, h: 600, seed: 974, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 260, box: [0, 0, 450, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 360, 330, 10], [UT.CITY, 230, 400, 5], [UT.FACTORY, 250, 250, 2], [UT.SAM, 330, 160, 3]] },
      foes: [{ name: 'Varnholm', x: 600, y: 200, box: [450, 0, 900, 300], troops: 60000, build: [[UT.CITY, 610, 210, 12]] },
        { name: 'Brenna', x: 600, y: 420, box: [450, 300, 900, 600], troops: 60000, build: [[UT.CITY, 580, 410, 7]] }],
      allow: ALL, quest: none,
      look: glideTour
    },
    {
      n: 196, date: '15.12.2026', title: 'Pixel-Version: Zoomen auch nah sanft', lang: true, pixel: true,
      text: 'Ganz aussen ging das Zoomen schon sanft. Ein Stück weiter innen sprang die Ansicht beim Hineinzoomen auf einen Schlag doppelt so nah. Jetzt bleibt das Zoomen frei, bis die Pixel-Landschaft beginnt. Danach gleitet jeder Klick am Mausrad weich auf die nächste Stufe, und erst dort rastet die Ansicht wieder auf ganze Pixel ein. Hier gleitet die Ansicht von selbst hinein und hinaus, bis du selbst zoomst.',
      map: { w: 900, h: 600, seed: 974, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 260, box: [0, 0, 450, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 360, 330, 10], [UT.CITY, 230, 400, 5], [UT.FACTORY, 250, 250, 2], [UT.SAM, 330, 160, 3]] },
      foes: [{ name: 'Varnholm', x: 600, y: 200, box: [450, 0, 900, 300], troops: 60000, build: [[UT.CITY, 610, 210, 12]] },
        { name: 'Brenna', x: 600, y: 420, box: [450, 300, 900, 600], troops: 60000, build: [[UT.CITY, 580, 410, 7]] }],
      allow: ALL, quest: none,
      look: glideTour
    },
    {
      n: 195, date: '15.12.2026', title: 'Leeres Land ist nicht mehr gratis',
      text: 'Bisher kostete ein Feld in einer leeren Zelle (frisch erobert, oder die Truppen stehen an einer anderen Front) weder Zeit noch Truppen. Ein Angriff mit 90 Mann nahm so ein Reich mit Millionen in unter einer Sekunde, und der Nächste nahm es ihm gleich wieder ab. Leeres Land ist weiter leichter zu nehmen, aber nicht mehr gratis. Hier stehen deine Truppen alle im Osten, der Westen ist leer: Varnholm greift alle 15 Sekunden mit wenigen Truppen an und kommt nur ein kleines Stück weit.',
      map: { w: 300, h: 200, seed: 993, shapes: [rect(10, 20, 290, 180)] },
      me: { x: 200, y: 100, box: [70, 0, 300, 200], troops: 400000, gold: 300000 },
      foes: [{ name: 'Varnholm', x: 35, y: 100, box: [0, 0, 70, 200], troops: 60000 }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { emptyWest(Q, 190); }]],
      // before every attack the west is emptied again (the march would fill it slowly)
      loop: [6, 15, function (Q) { emptyWest(Q, 190); Q.push(Q.foe[0], Q.me, 0.05, 72, 100); }]
    },
    {
      n: 194, date: '15.12.2026', title: 'Pixel-Version: Ganz weit auch im Pixel-Stil', lang: true, pixel: true,
      text: 'Ganz weit draussen steht nicht mehr die Karte des normalen Spiels, sondern dieselbe einfache Pixel-Karte wie auf der mittleren Stufe: dieselben Farben für Wiese, Wald, Wüste, Schnee und Berge, das Wasser hell an der Küste und dunkel weiter draussen, nur die grossen Flüsse. Zoomst du hinein, wird es nur schärfer, nah kommen Relief, Baumkronen und Felder dazu. Die Ansicht wechselt hier alle 12 Sekunden zwischen weit und nah, bis du selbst zoomst.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 12], [UT.CITY, 9, 5, 5], [UT.PORT, 34, 26, 4]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 8]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        // far and near in turn every 12 s (120 ticks), until the player zooms himself (as scene 185)
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, k: -1, z: 0, off: false, done: false });
        if (a.off || a.done || !N || !N.flyTo || v.fly) return;
        if (a.z && Math.abs(v.cam.z - a.z) > 1e-6) { a.off = true; return; }
        const k = Math.floor((g.ticks - 8) / 120);
        if (k < 0 || k === a.k) { if (a.k >= 0 && !a.z) a.z = v.cam.z; return; }
        a.k = k; a.z = 0;
        if (k % 2) N.flyTo(21, 15, N.fitZoom(12, 8)); else N.flyTo(30, 16, N.fitZoom(120, 72));
      }
    },
    {
      n: 193, date: '15.12.2026', title: 'Pixel-Version: Boote und Kriegsschiffe langsamer', lang: true, pixel: true,
      text: 'Im Langen Spiel der Pixel-Version fahren Truppenboote und Kriegsschiffe jetzt langsamer, mit 60 Prozent des bisherigen Tempos. Die Handelsschiffe fahren gleich schnell wie bisher. Auf der Jagd ist ein Kriegsschiff immer noch schneller als ein Handelsschiff und fängt es ab.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 12], [UT.CITY, 9, 5, 5], [UT.PORT, 34, 26, 4], [UT.DEFENSE, 38, 12, 1], [UT.DEFENSE, 30, 4, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 8], [UT.DEFENSE, 49, 9, 1]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { for (const u of [Q.ship(Q.me, 40, 31), Q.ship(Q.foe[0], 51, 32)]) if (u) u.hp = Q.g.shipFull(u); }]],   // (whole: no trip to the port for repairs)
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(42, 18, N.fitZoom(24, 18));
      },
      tips: [{ text: 'Fahre mit der Maus über ein Schiff oder einen Verteidigungsposten.', pins: function (Q) { return Q.units(Q.me, UT.WARSHIP, 1); } }]
    },
    {
      n: 192, date: '15.12.2026', title: 'Langes Spiel: Option «Alle Forschung»', lang: true, research: true,
      text: 'Unter «Optionen» auf dem Startbildschirm gibt es neben «Unendlich Gold» und «Unendlich Truppen» jetzt «Alle Forschung». Im Langen Spiel ist damit der ganze Forschungsbaum von Anfang an erforscht, auch beide Seiten einer Wahl, ohne Uni und ohne Warten. Gut zum Ausprobieren aller Waffen. Hier ist schon alles erforscht: Öffne den Forschungsbaum.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 6]] },
      foes: [], allow: ALL, quest: none,
      events: [[2, function (Q) { const tech = Q.me.tech || (Q.me.tech = {}); for (const t of G.TECH) tech[t.id] = 1; }]],
      tips: [{ text: 'Hier öffnest du den Forschungsbaum.', el: '#techFab' }]
    },
    {
      n: 191, date: '14.12.2026', title: 'Pixel-Version: Ab Level 20 alle 10 Level eine neue Stadt', lang: true, pixel: true,
      text: 'Eine Stadt bekam bisher nur bis Level 30 ein neues Bild. Jetzt kommt ab Level 20 alle 10 Level eines dazu, bis Level 100: Die Stadt wird vor allem höher und dichter, mit mehr und höheren Türmen, und nur wenig breiter. Oben stehen Städte auf Level 20, 30, 40, 50 und 60, unten auf 70, 80, 90 und 100. Die Bilder bis Level 30 sind gleich wie vorher.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 46, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 4, 7, 20], [UT.CITY, 13, 7, 30], [UT.CITY, 22, 7, 40], [UT.CITY, 31, 7, 50], [UT.CITY, 40, 7, 60], [UT.CITY, 8, 19, 70], [UT.CITY, 17, 19, 80], [UT.CITY, 26, 19, 90], [UT.CITY, 35, 19, 100]] },
      foes: [{ name: 'Ostland', x: 53, y: 14, box: [48, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 5]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(22, 13, N.fitZoom(46, 26));
      }
    },
    {
      n: 190, date: '14.12.2026', title: 'Pixel-Version: Karte von grob zu fein wie bei Google Earth', lang: true, pixel: true,
      text: 'Weit weg zeigt die Karte nur noch das Einfache: Land, Wasser, Länderfarben, ruhigen Wald und die grossen Flüsse. Mittel sieht genau gleich aus, nur mit doppelt so vielen Pixeln. Relief, Höhenlinien, Baumkronen, Felder und Ufer kommen erst nah. Zoomst du hinein, bleibt das gröbere Bild stehen, bis das feinere da ist, und das feinere blendet darüber ein. Die nächste feinere Stufe in der Mitte des Bilds ist schon vorbereitet, auch auf dem Handy. Die Ansicht wechselt hier alle 12 Sekunden zwischen weit und nah, bis du selbst zoomst.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 12], [UT.CITY, 9, 5, 5], [UT.PORT, 34, 26, 4]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 8]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        // far and near in turn every 12 s (120 ticks), until the player zooms himself (as scene 185)
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, k: -1, z: 0, off: false, done: false });
        if (a.off || a.done || !N || !N.flyTo || v.fly) return;
        if (a.z && Math.abs(v.cam.z - a.z) > 1e-6) { a.off = true; return; }
        const k = Math.floor((g.ticks - 8) / 120);
        if (k < 0 || k === a.k) { if (a.k >= 0 && !a.z) a.z = v.cam.z; return; }
        a.k = k; a.z = 0;
        if (k % 2) N.flyTo(21, 15, N.fitZoom(12, 8)); else N.flyTo(30, 14, N.fitZoom(60, 36));
      }
    },
    {
      n: 189, date: '14.12.2026', title: 'Pixel-Version: fremde Länder eingefärbt, dein Rand kräftiger', lang: true, pixel: true,
      text: 'Jedes fremde Land ist jetzt von Anfang an in seiner Farbe eingefärbt, dein eigenes nicht: Dort siehst du die Landschaft. Dafür ist der Streifen deiner Farbe an deiner Grenze doppelt so breit und kräftig, nach innen wird er weicher. Mit Shift + L oder dem Knopf «L» schaltest du das Einfärben aus.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 12], [UT.CITY, 9, 5, 5], [UT.PORT, 34, 26, 4], [UT.DEFENSE, 38, 12, 1], [UT.DEFENSE, 30, 4, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 8], [UT.DEFENSE, 49, 9, 1]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { for (const u of [Q.ship(Q.me, 40, 31), Q.ship(Q.foe[0], 51, 32)]) if (u) u.hp = Q.g.shipFull(u); }]],   // (whole: no trip to the port for repairs)
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(42, 18, N.fitZoom(24, 18));
      }
    },
    {
      n: 188, date: '14.12.2026', title: 'Pixel-Version: Jede Stufe einer Stadt sieht gleich aus', lang: true, pixel: true,
      text: 'Bisher sah jede Stadt anders aus, auch auf derselben Stufe. Darum erkannte man nicht, welches Level eine Stadt hat. Jetzt gibt es pro Stufe nur noch ein Stadtbild: Oben stehen vier Städte auf Level 1, unten drei auf Level 5, und alle sehen gleich aus. Wo Wasser im Weg ist, fallen einzelne Häuser weg, und nimmt das Wasser zu viel, rückt das Bild der Stadt ein bis zwei Felder davon weg. Die Wüsten- und die Schneestadt sind ebenfalls nur noch ein Bild pro Stufe.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 6, 6, 1], [UT.CITY, 14, 6, 1], [UT.CITY, 22, 6, 1], [UT.CITY, 30, 6, 1], [UT.CITY, 8, 18, 5], [UT.CITY, 20, 18, 5], [UT.CITY, 32, 18, 5]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 5]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(19, 12, N.fitZoom(32, 20));
      }
    },
    {
      n: 187, date: '14.12.2026', title: 'Pixel-Version: Zug wie die Schiffe, kein Ersatzzug neben dem Bahnhof', lang: true, pixel: true,
      text: 'Neben dem Bahnhof einer Grossstadt steht kein Abstellgleis mit wartendem Zug mehr. Er sah aus wie ein zweiter, kaputter Zug. Die Züge sehen jetzt aus wie die Schiffe: schräg von oben, mit Wand, dunklem Rand und Schatten, eine graue Lok mit Führerstand in deiner Farbe und Wagen mit Containern. Der Bahnhof hängt direkt an der Stadt, sein Dach hat deine Farbe. Alle Gleise einer Stadt fahren um die Häuser herum in ihren einen Bahnhof, keins endet mehr einfach am Stadtrand.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(21, 14, N.fitZoom(16, 11));
      }
    },
    {
      n: 186, date: '13.12.2026', title: 'Pixel-Version: Grenzen deutlich, Länder einfärben, Maus zeigt Schiffe und Posten', lang: true, pixel: true,
      text: 'Die Grenzen sind jetzt auf jedem Boden gut zu sehen: dein Land hat aussen eine helle Kante, dann eine dunkle Linie und innen einen Streifen deiner Farbe, fremde Länder eine dunkle Linie mit heller Kante innen, auch zwischen zwei fremden Ländern. Mit Shift + L oder dem Knopf «L» (auch auf dem Startbildschirm unter «Länder einfärben») färbst du jedes Land auf jeder Zoomstufe in seiner Farbe ein. Fährst du mit der Maus über einen Verteidigungsposten, siehst du seinen Radius, bei deinen eigenen alle zusammen. Über einem Schiff steht neben der Maus eine Karte: wem es gehört, was es ist, Leben, Auftrag und Ladung.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 12], [UT.CITY, 9, 5, 5], [UT.PORT, 34, 26, 4], [UT.DEFENSE, 38, 12, 1], [UT.DEFENSE, 30, 4, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 8], [UT.DEFENSE, 49, 9, 1]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { for (const u of [Q.ship(Q.me, 40, 31), Q.ship(Q.foe[0], 51, 32)]) if (u) u.hp = Q.g.shipFull(u); }]],   // (whole: no trip to the port for repairs)
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(42, 18, N.fitZoom(24, 18));
      },
      tips: [{ text: 'Fahre mit der Maus über ein Schiff oder einen Verteidigungsposten.', pins: function (Q) { return Q.units(Q.me, UT.WARSHIP, 1); } }]
    },
    {
      n: 185, date: '13.12.2026', title: 'Pixel-Version: Zug hält nur nah am Bahnhof', lang: true, pixel: true,
      text: 'Erst wenn man nah heranzoomt, sieht man den Bahnhof und wie der Zug dort hält: Er bremst, steht kurz am Bahnsteig und fährt ruhig wieder an. Weiter weg gibt es keinen Bahnhof und keinen Halt: Das Gleis endet am Stadtrand, der Zug fährt in die Stadt hinein und verschwindet dort, beim Abfahren kommt er aus der Stadt heraus. Gleich bei Fabriken und Häfen. Zoomt man hinaus, während ein Zug steht, fährt er sanft an und weiter in die Stadt, ohne Sprung. Die Ansicht wechselt hier alle 12 Sekunden zwischen weit und nah, bis du selbst zoomst.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        // far and near in turn every 12 s (120 ticks), until the player zooms himself
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, k: -1, z: 0, off: false, done: false });
        if (a.off || a.done || !N || !N.flyTo || v.fly) return;
        if (a.z && Math.abs(v.cam.z - a.z) > 1e-6) { a.off = true; return; }
        const k = Math.floor((g.ticks - 8) / 120);
        if (k < 0 || k === a.k) { if (a.k >= 0 && !a.z) a.z = v.cam.z; return; }
        a.k = k; a.z = 0;
        if (k % 2) N.flyTo(30, 14, N.fitZoom(60, 36)); else N.flyTo(21, 15, N.fitZoom(12, 8));
      }
    },
    {
      n: 184, date: '13.12.2026', title: 'Pixel-Version: Züge halten ruhig am Bahnhof', lang: true, pixel: true,
      text: 'Ein Zug bremst jetzt sanft in den Bahnhof, steht gut eineinhalb Sekunden am Bahnsteig und fährt dann langsam wieder an. Vorher blieb er stehen, während er im Spiel schon weiterfuhr, und sprang dann auf das nächste Gleis. Fährt er auf einem anderen Gleis weiter, das am selben Bahnhof beginnt, folgen ihm die Wagen aus dem Bahnhof. Wechselt er an ein Gleis, das anderswo am Stadtrand beginnt, blendet er aus und dort wieder ein. Dazu hat jeder Zug einen Schatten und die Lok vorne ein Licht.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(23, 12, N.fitZoom(9, 7));
      }
    },
    {
      n: 183, date: '13.12.2026', title: 'Langes Spiel: Forschungsbaum wie bei Nordhold', lang: true, research: true,
      text: 'Das Forschungsfenster zeigt jetzt alles auf einmal, in vier farbigen Karten: Land (Doktrin, Heer), Schutz (Aufklärung, Abwehr), Luft (Raketen, Atomwaffen, Luftwaffe) und Meer (Marine). Jeder Schritt ist ein Kästchen mit Symbol, die Linien leuchten in der Farbe der Karte, sobald der Schritt darüber erforscht ist. Oben auf jeder Karte steht, wie viel schon erforscht ist. Tippst du ein Kästchen an, steht rechts, was es tut, was es braucht und was es kostet, und darunter alles, was du in dieser Karte schon hast. Geforscht wird wie bisher mit den Unis.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 6], [UT.SAM, 150, 60, 1], [4.7, 150, 140, 1]] },
      foes: [], allow: ALL, quest: none,
      events: [[2, function (Q) {
        const g = Q.g, cs = Q.me.units.filter(function (u) { return u.type === UT.CITY; });
        for (const c of cs) g.buildUni(Q.me, c.tile);
        for (const id of ['blitz', 'heer1', 'werft', 'abw1', 'auf1', 'rak1']) g.techDone(Q.me, id);
        for (const id of ['ub1', 'heer2', 'abw2']) g.research(Q.me, id, -1);
      }]],
      tips: [{ text: 'Hier öffnest du den Forschungsbaum.', el: '#techFab' }]
    },
    {
      n: 182, date: '13.12.2026', title: 'Pixel-Version: ein Bahnhof pro Stadt, nur ein Gleis', lang: true, pixel: true,
      text: 'Jede Stadt hat nur noch einen Bahnhof, auf der Seite, von der die meisten Gleise kommen. Alle Gleise dieser Seite enden dort und laufen ein Stück gemeinsam hinaus, bevor sie sich trennen. Ein Gleis von einer anderen Seite endet ohne Bahnhof am Stadtrand. Der Bahnhof ist so lang wie ein Zug: ein Dorf hat eine kleine Haltestelle, ab Stufe 5 gibt es ein Haus und Lastwagen, erst eine Grossstadt hat ein Abstellgleis mit wartendem Zug. Die Strasse neben dem Gleis ist weg, sie sah aus wie ein zweites Gleis.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(21, 14, N.fitZoom(16, 11));
      }
    },
    {
      n: 181, date: '13.12.2026', title: 'Pixel-Version: Zoomen ohne Klötze, weit die normale Karte', lang: true, pixel: true,
      text: 'Weit weg zeigt die Pixel-Version jetzt die Karte des normalen Spiels, scharf und sofort da. Beim Hineinzoomen bleibt diese Karte stehen, bis die Pixel-Landschaft für den ganzen Bildschirm fertig ist, dann blendet sie in einem Zug über, ohne grobe Klötze und ohne Stück für Stück. Jeder Klick am Mausrad zoomt, keiner bleibt mehr hängen. Hier gleitet die Ansicht von selbst hinein und hinaus, bis du selbst zoomst.',
      map: { w: 900, h: 600, seed: 974, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 260, box: [0, 0, 450, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 360, 330, 10], [UT.CITY, 230, 400, 5], [UT.FACTORY, 250, 250, 2], [UT.SAM, 330, 160, 3]] },
      foes: [{ name: 'Varnholm', x: 600, y: 200, box: [450, 0, 900, 300], troops: 60000, build: [[UT.CITY, 610, 210, 12]] },
        { name: 'Brenna', x: 600, y: 420, box: [450, 300, 900, 600], troops: 60000, build: [[UT.CITY, 580, 410, 7]] }],
      allow: ALL, quest: none,
      look: glideTour
    },
    {
      n: 180, date: '11.12.2026', title: 'Pixel-Version: Städte ohne Ruckeln, Sandstadt und Schneestadt', lang: true, pixel: true,
      text: 'Eine Stadt bringt ihren Boden jetzt selbst mit: eine Platte mit weichem, unregelmässigem Rand, die den Wald darunter zudeckt wie eine Lichtung, mit ein paar Baumstümpfen am Rand, nie über Wasser. Die Landschaft muss darum beim Gründen und Ausbauen nicht mehr neu gemalt werden, das Ruckeln ist weg. In der Wüste entsteht eine Sandstadt aus Lehmhäusern mit flachen Dächern und Palmen, im Schnee eine Schneestadt aus Holzhäusern mit steilen, verschneiten Dächern und rauchenden Kaminen. Der Typ hängt nur vom Ort ab. Hier wachsen alle drei alle 6 Sekunden um eine Stufe.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: typesPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 24, y: 14, box: [0, 0, 60, 27], troops: 90000, gold: 5000000, build: [] },
      foes: [{ name: 'Ostland', x: 50, y: 25, box: [46, 24, 60, 27], troops: 20000, build: [] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { for (const p of TYPES180) Q.g.levelPlace(Q.me, UT.CITY, p[0], p[1], 1); }]],
      // every 6 s each town grows a picture (levels 1, 3, 5, 7, 9, 30; G.neuStufe 0..5 holds one)
      loop: [6, 6, function (Q, k) {
        const g = Q.g, me = Q.me, lv = [3, 5, 7, 9, 30, 1][(G.neuStufe !== undefined ? G.neuStufe + 5 : k) % 6];
        for (const p of TYPES180) {
          const old = me.units.find(function (u) { return u.type === UT.CITY && u.x === p[0] && u.y === p[1]; });
          if (old) g.removeUnit(old);
          g.levelPlace(me, UT.CITY, p[0], p[1], lv);
        }
      }],
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(30, 13, N.fitZoom(60, 26));
      }
    },
    {
      n: 179, date: '11.12.2026', title: 'Pixel-Version: ruhigere Gleise, weite Ansicht ausgedünnt, kleinere Bedienung', lang: true, pixel: true,
      text: 'Die Gleise sind ruhiger als die Städte: mittelgraue Schienen auf einem nur wenig dunkleren Bett statt fast weiss auf fast schwarz. Die Bahnhöfe bleiben hell und fallen auf. Weit weg zeigt die Karte von anderen Ländern nur noch die Städte, Häfen, Fabriken und Verteidigung erst beim Hineinzoomen. Ein Land mit wenig Land, dessen Name weit weg zu klein wäre, behält einen Punkt in seiner Farbe. Nachbarn, die fast gleich aussehen, unterscheiden sich in der Helligkeit. Rangliste, Truppenfeld und Bauleiste sind auf grossen Bildschirmen ein Fünftel kleiner. Die Szene fliegt erst weit hinaus und dann nah an die Gleise.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12], [UT.PORT, 50, 26, 6], [UT.DEFENSE, 55, 10, 2]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false, far: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        if (!a.far) { a.far = true; N.flyTo(30, 14, N.fitZoom(60, 36)); return; }
        if (g.ticks < 60) return;
        a.done = true; N.flyTo(26, 12, N.fitZoom(12, 8));
      }
    },
    {
      n: 178, date: '10.12.2026', title: 'Pixel-Version: die Bahn bringt sichtbar Geld', lang: true, pixel: true,
      text: 'Kommt ein eigener Zug am Bahnhof an, steigt der Betrag in Gold über dem Bahnhof auf (nur nah und mittel, höchstens 30 auf einmal). Die Wagen tragen Container in der Spielerfarbe, am Bahnsteig werden sie einer nach dem anderen ausgeladen. Der Bahnhof wächst mit der Stadt: ab Stufe 3 stehen Lastwagen auf dem Vorplatz, ab Stufe 5 wartet ein Zug auf einem Abstellgleis daneben. Der erste Zug in einer Stadt wird mit Ton gemeldet. Zeigt man auf ein eigenes Gleis oder einen Bahnhof, sieht man die Einnahmen der letzten Minute und die Zahl der Züge.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(22, 13, N.fitZoom(12, 8));
      }
    },
    {
      n: 177, date: '10.12.2026', title: 'Pixel-Version: Bahnhof an jedem Gleis, Zug bleibt auf dem Gleis, Wiese ohne Würmer', lang: true, pixel: true,
      text: 'Der Zug fährt nicht mehr über die Häuser: Er bleibt ganz auf dem Gleis, steht beim Abfahren kurz am Bahnsteig und hält beim Ankommen mit der Lok am Prellbock. Danach bleibt er ein paar Sekunden stehen. Jedes Gleis hat an einer Stadt seinen eigenen Bahnhof, und der Bahnsteig ist so lang wie das gerade Stück am Ende, bis zur Länge eines ganzen Zuges. An jedem Gleisende steht ein Kopfbahnhof mit Bahnsteig, Dach und Haus. Auf der Wiese liegen grosse, runde helle Flächen und kleine dunkle Büschel statt langer, zackiger Streifen.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(21, 14, N.fitZoom(12, 8));
      }
    },
    {
      n: 176, date: '10.12.2026', title: 'Pixel-Version: Blaue Spur, die Handelswege', lang: true, pixel: true,
      text: 'Shift + B oder der Knopf «B» oben rechts zeigt, wo deine Waren fliessen: alle eigenen Bahn- und Schiffsrouten als hellblaue Linien, dicker, je mehr Gold sie in der letzten Minute gebracht haben, mit Lichtpunkten in Fahrtrichtung. Die Karte wird dabei etwas dunkler. Nochmals Shift + B schaltet die Ansicht aus. Die Szene zeigt die Handelswege von Anfang an.',
      spur: true,
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12], [UT.PORT, 50, 26, 6]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(27, 14, N.fitZoom(26, 17));
      }
    },
    {
      n: 175, date: '10.12.2026', title: 'Zoomen schneller und flüssiger',
      text: 'Ein Klick am Mausrad zoomt jetzt 30 % statt 14 %, Q und E gleich stark: Von der ganzen Erde bis ganz nah sind es 18 Klicks statt 25. Der Zoom gleitet in einer Sechstelsekunde ans Ziel, mehrere Klicks schnell hintereinander in einem Zug, und der Punkt unter der Maus bleibt unter der Maus. Solange sich der Zoom bewegt, fehlen Namen, Reichweiten und Stufenzahlen, kurz danach blenden sie wieder ein. Hier gleitet die Ansicht von selbst hinein und hinaus, bis du selbst zoomst.',
      map: { w: 900, h: 600, seed: 974, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 300, y: 260, box: [0, 0, 450, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 360, 330, 10], [UT.CITY, 230, 400, 5], [UT.FACTORY, 250, 250, 2], [UT.SAM, 330, 160, 3]] },
      foes: [{ name: 'Varnholm', x: 600, y: 200, box: [450, 0, 900, 300], troops: 60000, build: [[UT.CITY, 610, 210, 12]] },
        { name: 'Brenna', x: 600, y: 420, box: [450, 300, 900, 600], troops: 60000, build: [[UT.CITY, 580, 410, 7]] }],
      allow: ALL, quest: none,
      look: glideTour
    },
    {
      n: 174, date: '09.12.2026', title: 'Pixel-Version: Strasse am Gleis ohne Kerben, ruhiger Sprung auf nah', lang: true, pixel: true,
      text: 'Wo die Strasse neben dem schrägen Gleis gerade wird, hat ihr Rand keine Kerben mehr, die Kurve ist eine saubere Treppe. Beim Sprung auf die nahe Stufe kommen die Bilder in kleinen Portionen auf die Grafikkarte, das Bild stockt nicht mehr.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(25, 19, N.fitZoom(14, 9));
      }
    },
    {
      n: 173, date: '08.12.2026', title: 'Pixel-Version: ruhigere Städte und Länderfarben, Hafen ohne Quadrat, saubere Strasse am Gleis', lang: true, pixel: true,
      text: 'Städte bestehen aus weniger, dafür grösseren Gebäuden. Die Türme sind aus blauem Glas mit heller Kante und hellem Dach, stehen nie direkt hintereinander und werfen einen deutlichen Schatten, man kann sie auf einen Blick zählen. Die Dächer sind ruhig, oft mit grossem Dachgarten, und ein dunkler Rand fasst die ganze Stadt gegen Wald und Wiese ein. Auch die kleinste Stadt hat einen Turm, an einem Fluss steht er auf dem nächsten trockenen Grund. Hafen und Fabrik stehen auf einem unregelmässigen Fleck statt auf einem Quadrat. Die Strasse neben dem schrägen Gleis ist gleich breit wie die gerade, die Kurve eine saubere Treppe, die Mittellinie durchgehend. Die Länderfarben sind ruhiger, mit weniger Pink und Violett, Nachbarn bleiben unterscheidbar. Weit weg laufen die Küsten ohne grobe Treppen und ohne gepunkteten Schaum. Beim Zoomen wechseln die Stufen ruhiger, und im späten Spiel brauchen die Kacheln höchstens 32 MB.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.PORT, 34, 26, 12], [UT.CITY, 4, 22, 1]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(20, 14, N.fitZoom(30, 20));
      }
    },
    {
      n: 172, date: '07.12.2026', title: 'Pixel-Version: Länderfarben beim Zoomen, Gleis schräg, Hochhäuser mit Dach, weniger Speicher', lang: true, pixel: true,
      text: 'Beim schnellen Zoomen bleiben die Länderfarben immer sichtbar: Eine kleine Länderkarte liegt unter jeder Kachel, die ihre eigenen Farben noch nicht hat, weit weg kräftig, mittel leicht. Ein schräges Gleis ist ein eigenes, sauberes Bild: dunkles Bett, zwei helle Schienen, gleich breit wie das gerade Gleis, und es geht ohne Versatz in das gerade über. Jedes Hochhaus hat ein eigenes Dach mit Aufbauten, Dachgarten oder Wassertank, der höchste Turm jeder Stadt eine Krone mit Helipad. Büros gibt es in vier Formen (Quader, L, zwei Stufen, Hof) und mehreren Dachfarben. Schon die kleinste Stadt hat einen Turm in der Mitte und rote Häuser am Rand. Fabrik und Flugabwehr stehen auf einem Fleck mit weichem Rand statt auf einer grauen Platte. Die Pixel-Version braucht rund 300 MB weniger Speicher. Mit ?messen=1 zeigt sie unten links, wie flüssig sie läuft.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 9, 5, 12], [UT.CITY, 27, 21, 9], [UT.FACTORY, 33, 8, 8], [UT.CITY, 4, 22, 1], [UT.SAM, 16, 21, 3]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(20, 13, N.fitZoom(30, 20));
      }
    },
    {
      n: 171, date: '06.12.2026', title: 'Pixel-Version: Länder je nach Zoom, Städte in der Landschaft, Bahn lesbar', lang: true, pixel: true,
      text: 'Weit weg ist jedes Land kräftig in seiner Farbe, mittel nur leicht getönt mit klarer Grenze, nah gibt es nur noch die Grenzlinie und einen schmalen Saum. Beim Zoomen blendet die neue Stufe weich ein. Städte sind ein dichter Haufen ohne Strassen: in der Mitte Türme, darum Büros und flache Blöcke mit verschiedenen Dächern, am Rand Häuser mit Gärten und Bäumen. Jede Stadt hat einen eigenen Umriss aus Kern und Anbauten, steht auf hellem Boden, der weich ins Gras übergeht, und der Bahnhof steht an ihrem Rand, wo das Gleis ankommt. Das Gleis hat ein dunkles Bett mit hellen Schienen, der Bahnhof einen langen Bahnsteig mit Dach. Der Schnee liegt auf Graten und Schattenseiten.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.CITY, 20, 13, 30], [UT.CITY, 9, 21, 9], [UT.PORT, 34, 26, 12], [UT.FACTORY, 31, 13, 8]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(24, 15, N.fitZoom(30, 18));
      }
    },
    {
      n: 170, date: '06.12.2026', title: 'Pixel-Version: einfacher, leichter, klarer', lang: true, pixel: true,
      text: 'Die Pixel-Version ist aufgeräumt. Städte sind ein ruhiges Raster aus Blöcken mit Türmen in der Mitte, in sechs Stufen, und bleiben immer in der eigenen Grenze. Die Bahn fährt in geraden Stücken auf einem schmalen Gleis zu einem kleinen Bahnhof, die Züge haben Lok und Wagen in der Farbe des Besitzers. Berge zeigen grosse ruhige Flächen mit Schattenseite und Schnee. Truppenboote sieht man auf jeder Zoomstufe, weit weg als Zeichen in der Farbe des Besitzers. Bots bauen keine Kriegsschiffe mehr auf Seen. Die Karte braucht weniger Speicher und wird beim Zoomen schneller scharf.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.PORT, 34, 26, 12], [UT.FACTORY, 31, 13, 8], [UT.SAM, 30, 4, 6]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.levelPlace(Q.me, UT.CITY, 20, 13, 1); }]],
      // every 6 s the town grows a picture (levels 1, 3, 5, 7, 9, 30: the six stages; G.neuStufe 0..5 holds one);
      // every 12 s a troop boat leaves for Ostland's coast
      loop: [6, 6, function (Q, k) {
        const g = Q.g, me = Q.me, old = me.units.find(function (u) { return u.type === UT.CITY && Math.abs(u.x - 20) < 3 && Math.abs(u.y - 13) < 3; });
        if (old) g.removeUnit(old);
        g.levelPlace(me, UT.CITY, 20, 13, [3, 5, 7, 9, 30, 1][(G.neuStufe !== undefined ? G.neuStufe + 5 : k) % 6]);
        if (k % 2 === 0) Q.boat(me, 55, 30, 2000);
      }],
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(26, 15, N.fitZoom(34, 22));
      }
    },
    {
      n: 169, date: '05.12.2026', title: 'Pixel-Version: fünf Stadtformen, Bahnhof mit Vorplatz, Gleise im Bogen', lang: true, pixel: true,
      text: 'Die Städte der Pixel-Version haben fünf Grundformen, die man auf den ersten Blick unterscheidet: eine Hauptstrasse mit schmalen Gassen, ein Raster aus gleichen Blöcken, ein Ring um einen runden Platz mit dem Rathaus, ein T aus zwei Strassen und eine Stadt längs am Wasser mit Promenade. Der grosse Bahnhof hat seinen Vorplatz mit Bus und Taxis an der Strasse, die Gleise liegen hinter dem Gebäude unter einer Glashalle, durch die man Gleise und Bahnsteige sieht. Weichen und Gleisecken sind Bögen, Strassen queren Flüsse ohne Buckel.',
      map: { w: 76, h: 30, rough: 2, seed: 1169, paint: formPaint, shapes: [rect(0, 0, 76, 30), circ(67, 18, 5, 0), circ(71, 21, 4, 0), circ(63, 21, 3, 0), circ(66, 23, 3, 0), circ(60, 18, 2, 0), circ(69, 14, 2, 0), circ(74, 23, 3, 0)] },   // (round 7: a bay of three rounds, no octagon)
      me: { x: 37, y: 18, box: [0, 0, 76, 30], troops: 90000, gold: 5000000, build: FORMS169.map(function (f) { return [UT.CITY, f[0], f[1], 40]; }).concat([[UT.FACTORY, 30, 21, 8]]) },
      foes: [],
      allow: ALL, quest: none,
      // the forms are only the picture: the page reads them from G.PIX_FORMS (src/06_view.js townForm)
      look: function (v, g) {
        if (!G.PIX_FORMS || G.PIX_FORMS.g !== g) { G.PIX_FORMS = new Map(FORMS169.map(function (f) { return [f[0] + ',' + f[1], [f[2], f[3], f[4]]]; })); G.PIX_FORMS.g = g; }
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(37, 13, N.fitZoom(72, 22));
      }
    },
    {
      n: 168, date: '04.12.2026', title: 'Pixel-Version: Bahnhöfe, Brücken, Stadtformen', lang: true, pixel: true,
      text: 'Jede Siedlung der Pixel-Version hat jetzt einen Bahnhof nach ihrer Grösse: das Dorf eine Haltestelle mit Dach, Hütte und Velos, die Kleinstadt einen Bahnhof mit zwei Bahnsteigen, Treppen zur Unterführung, Bushaltestelle und Bus, die Grossstadt eine Glashalle über drei Gleisen mit Kopfbau, Vorplatz, Taxis und Bussen. Das Gleis führt in den Bahnhof, wo kein Zug herkommt, steht ein Prellbock. Ein ankommender Zug bleibt einen Moment am Bahnsteig stehen. Die Bahn quert den Fluss gerade auf einer Stahlbrücke mit Widerlagern und Pfeilern. Städte haben verschiedene Grundformen (Kreuz, Hauptstrasse, T, Raster), Bäume stehen in Reihen und Gruppen, der Fluss hat ein Ufer mit Schilf und Steinen, das Startgebiet ist rund.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.FACTORY, 31, 13, 8], [UT.SAM, 30, 4, 6]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.levelPlace(Q.me, UT.CITY, 20, 13, 1); }]],
      // the rail from the factory crosses the river to the town; every 7 s the town grows a picture, A (a halt) to E (a big station) (G.neuStufe 0..4: held, for the tests' pictures)
      loop: [6, 7, function (Q, k) {
        const g = Q.g, me = Q.me, old = me.units.find(function (u) { return u.type === UT.CITY && Math.abs(u.x - 20) < 3 && Math.abs(u.y - 13) < 3; });
        if (old) g.removeUnit(old);
        g.levelPlace(me, UT.CITY, 20, 13, [3, 7, 15, 40, 1][(G.neuStufe !== undefined ? G.neuStufe + 4 : k) % 5]);
      }],
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(25, 13, N.fitZoom(16, 10));
      }
    },
    {
      n: 167, date: '03.12.2026', title: 'Pixel-Version: Bahnhof, Trasse, Fluss frei, natürliche Felder', lang: true, pixel: true,
      text: 'Die Bahn hat in der Pixel-Version eine eigene Trasse mit Schotterbett, Schwellen und zwei Schienen neben der Strasse. In der Stadt läuft sie auf einem eigenen Streifen zum Bahnhof am Rand der Innenstadt, wo sie eine Strasse quert, steht ein Bahnübergang, über Flüssen eine Stahlbrücke. Die Fabrik am Fluss rückt zur Seite, der Fluss bleibt frei. Die Felder um die Stadt sind verschieden gross und gerichtet, mit Wiesen dazwischen, wenigen Hecken, Feldwegen und einzelnen Bäumen.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: farmPaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.PORT, 34, 26, 12], [UT.FACTORY, 31, 13, 8], [UT.SAM, 30, 4, 6], [UT.CITY, 10, 13, 7]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.levelPlace(Q.me, UT.CITY, 22, 19, 1); }]],
      // every 7 s the town grows a picture, A to E (G.neuStufe 0..4: held, for the tests' pictures)
      loop: [6, 7, function (Q, k) {
        const g = Q.g, me = Q.me, old = me.units.find(function (u) { return u.type === UT.CITY && Math.abs(u.x - 22) < 3 && Math.abs(u.y - 19) < 3; });
        if (old) g.removeUnit(old);
        g.levelPlace(me, UT.CITY, 22, 19, [3, 7, 15, 40, 1][(G.neuStufe !== undefined ? G.neuStufe + 4 : k) % 5]);
      }],
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(27, 17, N.fitZoom(24, 14));
      }
    },
    {
      n: 166, date: '02.12.2026', title: 'Pixel-Version: Städte im Raster der Landschaft', lang: true, pixel: true,
      text: 'Die Städte der Pixel-Version stehen jetzt im gleichen Raster wie Felder, Strassen und Schienen: gerade Strassen in Verlängerung der Strassen draussen, Blöcke mit Wohnhäusern, Büros und Türmen, Plätze, Parks und Parkplätze, ein ausfransender Rand mit Vorort und Bauernhof. Häuser haben Satteldach, Garten, Hecke und Einfahrt, Hochhäuser werfen lange Schatten. Brücken führen Strassen und Schienen über den Fluss. Fabrik, Hafen und Militär stehen auf geraden Höfen statt auf Rauten.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: samplePaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.PORT, 34, 26, 12], [UT.FACTORY, 38, 14, 8], [UT.SAM, 30, 4, 6], [UT.CITY, 10, 13, 7]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.levelPlace(Q.me, UT.CITY, 24, 18, 1); }]],
      // every 7 s the town grows a picture: A, B, C, D, E, then from A again (G.neuStufe 0..4: held at A..E, for the tests' pictures)
      loop: [6, 7, function (Q, k) {
        const g = Q.g, me = Q.me, old = me.units.find(function (u) { return u.type === UT.CITY && Math.abs(u.x - 24) < 3 && Math.abs(u.y - 18) < 3; });
        if (old) g.removeUnit(old);
        g.levelPlace(me, UT.CITY, 24, 18, [3, 7, 15, 40, 1][(G.neuStufe !== undefined ? G.neuStufe + 4 : k) % 5]);
      }],
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(27, 18, N.fitZoom(24, 14));
      }
    },
    {
      n: 165, date: '01.12.2026', title: 'Pixel-Version: moderne Städte', lang: true, pixel: true,
      text: 'Die Städte der Pixel-Version sind jetzt von heute: Ein Dorf mit Einfamilienhäusern wächst zur Kleinstadt mit Schule und Parkplatz, zur Stadt mit Wohnblöcken und Bahnhof, zur Grossstadt mit Bürohäusern und zuletzt zur Metropole mit Hochhäusern und Stadion. Dazu Fabrik mit Lastwagen, Hafen, Zug und Flugabwehr auf Beton hinter dem Zaun.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: samplePaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.PORT, 34, 26, 12], [UT.FACTORY, 30, 12, 8], [UT.SAM, 30, 4, 6], [UT.CITY, 12, 12, 7]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.levelPlace(Q.me, UT.CITY, 22, 19, 1); }]],
      // every 6 s the town in the middle grows a picture: A, B, C, D, E, then from A again
      loop: [6, 6, function (Q, k) {
        const g = Q.g, me = Q.me, old = me.units.find(function (u) { return u.type === UT.CITY && Math.abs(u.x - 22) < 3 && Math.abs(u.y - 19) < 3; });
        if (old) g.removeUnit(old);
        g.levelPlace(me, UT.CITY, 22, 19, [3, 7, 15, 40, 1][k % 5]);
      }],
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(25, 18, N.fitZoom(24, 14));
      }
    },
    {
      n: 164, date: '01.12.2026', title: 'Pixel-Version: Städte aus einem Guss, Umland, Nebel', lang: true, pixel: true,
      text: 'Alle Städte haben jetzt einen Baustil: Ziegeldächer, helle Wände, vom Weiler über das Dorf mit Brunnen und die Kleinstadt mit Kirche bis zur Stadt mit Mauer. Um die Städte stehen Häuschen mit Gärten an den Wegen, die Felder sind ruhig und von Hecken gesäumt, die Wege schmal und geschwungen. Grenzen sind glatt, der Nebel ein ausgefranster Schleier.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: samplePaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.PORT, 34, 26, 12], [UT.FACTORY, 41, 11, 8], [UT.SAM, 30, 4, 6]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12], [UT.PORT, 50, 25, 4]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        [1, 3, 7, 15, 40].forEach(function (lv, i) { Q.g.levelPlace(Q.me, UT.CITY, 4 + i * 7, 19, lv); });
        Q.ship(Q.me, 30, 32, 0); Q.ship(Q.me, 41, 31, 1); Q.ship(Q.me, 20, 33, 3);
      }]],
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(32, 20, N.fitZoom(20, 12));
      }
    },
    {
      n: 163, date: '01.12.2026', title: 'Pixel-Version: Landschaft und Gebäude aus einem Guss', lang: true, pixel: true,
      text: 'Die Pixel-Version hat jetzt eine Landschaft wie in einem Strategiespiel: Relief im Licht, Wald, Schnee, Strand und Wasser in Stufen. Gebäude stehen auf eigenem Boden, werfen Schatten, der Wald weicht ihnen aus. Karte und Gebäude haben die gleiche Pixelgrösse. Die Länder liegen nur leicht getönt darüber, die Grenzen sind kräftig.',
      map: { w: SAMPLE.w, h: SAMPLE.h, rough: 2, seed: 1163, paint: samplePaint, shapes: [rect(0, 0, 60, 27), rect(0, 0, 30, 29), circ(40, 26, 5, 0), circ(56, 29, 5)] },
      me: { x: 20, y: 14, box: [0, 0, 44, 27], troops: 90000, gold: 5000000, build: [[UT.PORT, 34, 26, 12], [UT.FACTORY, 41, 11, 8], [UT.SAM, 30, 4, 6]] },
      foes: [{ name: 'Ostland', x: 52, y: 14, box: [46, 0, 60, 27], troops: 60000, build: [[UT.CITY, 53, 18, 12], [UT.PORT, 50, 25, 4]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        [1, 3, 7, 15, 40].forEach(function (lv, i) { Q.g.levelPlace(Q.me, UT.CITY, 4 + i * 7, 19, lv); });
        Q.ship(Q.me, 30, 32, 0); Q.ship(Q.me, 41, 31, 1); Q.ship(Q.me, 20, 33, 3);
      }]],
      look: function (v, g) {
        const N = G.Neuheiten, a = v.nwTour && v.nwTour.g === g ? v.nwTour : (v.nwTour = { g: g, done: false });
        if (a.done || !N || !N.flyTo || g.ticks < 8) return;
        a.done = true; N.flyTo(22, 20, N.fitZoom(34, 20));
      }
    },
    {
      n: 162, date: '29.11.2026', title: 'Pixel-Version: steiler von oben, Zeichen von weitem', lang: true, pixel: true,
      text: 'Die Pixel-Version schaut jetzt fast senkrecht von oben: Gebäude zeigen mehr Dach, Schiffe mehr Deck und fahren in acht Richtungen. Weit weg stehen die bekannten Zeichen, nah die Pixelbilder, dazwischen blendet die Karte kurz über. Hier zoomt die Ansicht von selbst hinein und hinaus, bis du selbst zoomst.',
      map: { w: 340, h: 235, rough: 3, seed: 956, shapes: [rect(0, 0, 340, 150), rect(0, 218, 340, 235)] },
      me: { x: 170, y: 95, box: [0, 0, 340, 150], troops: 90000, gold: 5000000, build: [[UT.PORT, 60, 149, 3], [UT.PORT, 280, 149, 12], [UT.CITY, 170, 60, 8]] },
      foes: [{ name: 'Südküste', x: 170, y: 228, box: [0, 218, 340, 235], troops: 40000, build: [[UT.PORT, 90, 219, 2], [UT.PORT, 260, 219, 2], [UT.CITY, 170, 230, 5]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        PIX_ROW.forEach(function (ty, i) { Q.g.levelPlace(Q.me, ty, 150 + i * 20, 136, 15); });
        Q.ship(Q.me, 160, 163, 0); Q.ship(Q.me, 185, 173, 1); Q.ship(Q.me, 212, 164, 3); Q.ship(Q.me, 240, 174, 2); Q.ship(Q.me, 265, 163, 4); Q.ship(Q.me, 292, 173, 5);
      }]],
      loop: [5, 10, function (Q) { Q.boat(Q.me, 170, 228, 2000); }],
      look: zoomTour
    },
    {
      n: 161, date: '29.11.2026', title: 'Rohstoffe: neuer Modus «Markt»', markt: [
        ['OL', 'Ölland', 0, 80, [['oel', 3, 52, 92], ['korn', 1, 22, 50]]],
        ['GK', 'Goldküste', 80, 160, [['gold', 2, 120, 70], ['eisen', 1, 115, 100]]],
        ['FR', 'Fabrikreich', 160, 240, [['elek', 2, 200, 70], ['med', 1, 210, 85]]]],
      text: 'In der Version «Rohstoffe» gibt es den Modus «Markt». Ölfelder, Minen, Farmen und Fabriken gehören dir erst nach einer Übernahme (Ladebalken). Oben stehen die Weltpreise: Ist ein Ölfeld offline, steigt der Ölpreis.',
      map: { w: 240, h: 140, seed: 956, shapes: [rect(6, 10, 234, 130)] },
      me: { x: 36, y: 70, r: 32, troops: 60000, gold: 500000, build: [[UT.FACTORY, 30, 98, 2]] },
      foes: [{ name: 'Varnholm', x: 200, y: 70, r: 30, troops: 60000 }],
      allow: ALL, quest: none, cam: [85, 80, 3.2],
      // the oil field is taken over again every 65 s: offline, the price of oil goes up, then it pays
      loop: [65, 65, function (Q) { if (Q.g.mk) Q.g.mk.hold[0] = 0; }],
      tips: [{ text: 'Die Weltpreise. Tippe auf ein Gut für die Kurve.', el: '#mkBar' }]
    },
    {
      n: 160, date: '29.11.2026', title: 'Langes Spiel: Forschungsbaum, vier Forschungen gleichzeitig', lang: true, research: true,
      text: 'Die Forschung ist ein Baum, von oben nach unten: Was ein Schritt freischaltet, steht darunter (U-Boot, darunter Sonar, Torpedos, Raketen-U-Boot). Ein Reiter pro Zweig. Bis vier Forschungen laufen gleichzeitig, die Punkte deiner Unis teilen sich auf sie auf; kleine Verbesserungen gehen schneller, grosse Waffen dauern länger. Neu sind Verbesserungen für einzelne Einheiten, etwa Zerstörer-Panzerung oder schnellere Jäger. Dazu: Die Flugabwehr reicht am Anfang weiter, und jede Art lässt sich nur mit sich selbst ausbauen.',
      map: { w: 300, h: 200, seed: 960, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 6], [UT.SAM, 150, 60, 1], [4.7, 150, 140, 1]] },
      foes: [], allow: ALL, quest: none,
      events: [[2, function (Q) {
        const g = Q.g, cs = Q.me.units.filter(function (u) { return u.type === UT.CITY; });
        for (const c of cs) g.buildUni(Q.me, c.tile);
        for (const id of ['werft', 'abw1']) g.techDone(Q.me, id);
        for (const id of ['ub1', 'zPanz', 'abw2']) g.research(Q.me, id, -1);
      }]],
      tips: [{ text: 'Hier öffnest du den Forschungsbaum.', el: '#techFab' }]
    },
    {
      n: 159, date: '29.11.2026', title: 'Langes Spiel: Abfangraketen starten richtig', lang: true,
      text: 'Feuert deine Flugabwehr, siehst du einen richtigen Raketenstart: Blitz und Rauchsäule am Werfer, die Rakete steigt fast senkrecht auf und biegt dann gerade auf den Treffpunkt ein, mit Flamme und einer Rauchspur, die noch eine Weile am Himmel steht. Gegen Atombomben startet sie früher, und der Treffer ist viel grösser. Auch Bomben aus dem Silo steigen jetzt zuerst steil auf.',
      map: { w: 320, h: 200, seed: 959, shapes: [circ(80, 100, 60), circ(235, 100, 72)] },
      me: { x: 80, y: 100, r: 64, troops: 60000, gold: 0, build: [[UT.SAM, 100, 80, 5], [4.5, 100, 125, 4], [UT.CITY, 60, 90, 3]] },
      foes: [{ name: 'Vellmar', x: 235, y: 100, r: 76, troops: 200000, build: [[UT.SILO, 230, 100, 5], [UT.SILO, 215, 75, 5]] }],
      allow: ALL, quest: none, cam: [112, 100, 6],
      // the missile defence may take on atom bombs (research abm3), nuclear weapons allowed at once
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; Q.me.tech = Q.me.tech || {}; Q.g.techDone(Q.me, 'abm3'); }]],
      loop: [6, 6, function (Q, k) { if (k % 2) Q.fire(Q.foe[0], UT.ATOM, 72 + (k % 4) * 3, 122); else Q.fire(Q.foe[0], UT.CRUISE, 96 + (k % 3) * 3, 86); }],
      tips: [{ text: 'Deine Raketenabwehr: Sie holt die Atombomben herunter.', pins: function (Q) { return Q.me.units.filter(function (u) { return u.type === UT.SAM && u.cls === 1; }).map(function (u) { return u.tile; }); } }]
    },
    {
      n: 158, date: '29.11.2026', title: 'Langes Spiel: Flugzeuge weiter, Hyperschall abfangbar, Forschung schneller', lang: true,
      text: 'Flugplatz, Bomber und Flugzeugträger reichen doppelt so weit (der Träger so weit wie ein Flugplatz). Hyperschall macht Raketen nur noch etwas schneller: Die Flugabwehr holt sie weiterhin herunter, du musst gezielt schiessen. Forschung kostet rund 40 % weniger Punkte, Unis forschen schneller. Ein Radar sieht mit jeder Stufe gleich viel weiter, der Ausbau kostet immer 500K.',
      map: { w: 320, h: 160, seed: 958, shapes: [rect(10, 20, 310, 140)] },
      me: { x: 40, y: 80, box: [0, 0, 110, 160], troops: 80000, gold: 0, build: [[3.5, 40, 80, 3], [4.7, 70, 50, 3]] },
      foes: [{ name: 'Varnholm', x: 270, y: 80, box: [110, 0, 320, 160], troops: 120000, build: [[UT.CITY, 250, 70, 6], [UT.FACTORY, 265, 105, 3]] }],
      allow: ALL, quest: none,
      // the bomb lands about 210 tiles from the airfield: before 29.11.2026 out of reach (about 107)
      loop: [6, 10, function (Q, k) { Q.fire(Q.me, UT.BOMBER, 250, 70 + (k % 2) * 35); }],
      tips: [{ text: 'Dein Flugplatz: Der Bomber fliegt bis ganz nach Varnholm.', pins: function (Q) { return Q.units(Q.me, UT.SILO, 1); } }]
    },
    {
      n: 156, date: '29.11.2026', title: 'Langes Spiel: Überzahl zählt, weniger Kram, Gold verständlich', lang: true,
      text: 'Überzahl zählt jetzt: Mit doppelt so vielen Truppen kommst du auch gegen eingegrabene Gegner weit voran, mit dreifacher durch. Verteidigungsposten sind viel schwächer, und alle Bremsen zusammen kosten höchstens das Vierfache. Gestrichen (vorerst): Streubombe, Bunkerbrecher, thermobare Bombe, Tarnbomber, Seeminen, Abwehr- und Radarschiff. Ein Bomber bleibt, und ihn schiesst vorerst nichts ab. Tippe auf dein Gold: Dort steht, woher es kommt.',
      map: { w: 200, h: 100, seed: 956, shapes: [rect(20, 20, 180, 80)] },
      me: { x: 50, y: 50, box: [0, 0, 100, 100], troops: 160000, gold: 2000000, build: [[UT.CITY, 45, 50, 6]] },
      foes: [{ name: 'Varnholm', x: 150, y: 50, box: [100, 0, 200, 100], troops: 80000, build: [[UT.DEFENSE, 112, 45, 2]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { const f = Q.foe[0]; if (f.post) for (const c of f.post.cells.values()) c.dig0 = -1e9; }],   // dug in all over
        [6, function (Q) { const g = Q.g, f = Q.foe[0]; Q.me.troops = 280000; f.troops = 90000; g.attack(Q.me, f.id, Q.me.troops * 0.95, -1, -1, 0); }]],   // three times the troops
      tips: [{ text: 'Hier: woher dein Gold kommt.', el: '#statGold' }]
    },
    {
      n: 155, date: '28.11.2026', title: 'Langes Spiel: Silo und Waffen im Pixel-Stil, Maus zeigt den Besitzer', lang: true, pixel: true,
      text: 'Das Raketensilo und alle Waffen im Flug (Marschflugkörper, Kurzstreckenrakete, Atom- und Wasserstoffbombe, MIRV, Abwehrraketen) sind jetzt im Pixel-Stil wie Schiffe und Flugzeuge. Fährst du mit der Maus über ein fremdes Schiff, Flugzeug oder eine Waffe, siehst du, wem es gehört und was es gerade tut.',
      map: { w: 320, h: 200, seed: 955, shapes: [circ(80, 100, 66), circ(240, 100, 66)] },
      me: { x: 80, y: 100, r: 68, troops: 80000, gold: 0, build: [[UT.SILO, 90, 100, 10], [UT.SAM, 110, 70, 4], [4.5, 110, 130, 4]] },
      foes: [{ name: 'Varnholm', x: 240, y: 100, r: 68, troops: 120000, build: [[UT.SILO, 250, 100, 3], [UT.CITY, 220, 80, 8], [UT.FACTORY, 225, 125, 3]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.HYDRO]; }]],
      loop: [6, 5, function (Q, k) {
        const own = [UT.CRUISE, UT.SRBM];
        Q.fire(Q.me, own[k % own.length], 222, 82 + (k % 3) * 20);
        if (k % 3 === 0) Q.fire(Q.foe[0], k % 6 === 0 ? UT.CRUISE : UT.SRBM, 90, 100);
      }],
      tips: [{ text: 'Dein Silo im Pixel-Stil.', pins: function (Q) { return Q.units(Q.me, UT.SILO, 1); } }]
    },
    {
      n: 153, date: '28.11.2026', title: 'Langes Spiel: neue Grafik', lang: true, pixel: true,
      text: 'Neue Grafik im Stil des Vorbilds: Schiffe, Städte, Fabriken, Häfen und alle militärischen Gebäude als Pixelbilder, schräg von oben. Gebäude wachsen in fünf Bildern mit ihrer Stufe, der Besitzer zeigt sich an Flagge und Streifen.',
      map: { w: 340, h: 235, rough: 3, seed: 936, shapes: [rect(0, 0, 340, 150), rect(0, 218, 340, 235)] },
      me: { x: 170, y: 95, box: [0, 0, 340, 150], troops: 90000, gold: 5000000, build: [[UT.PORT, 70, 149, 3], [UT.PORT, 280, 149, 12], [UT.CITY, 250, 125, 8]] },
      foes: [{ name: 'Südküste', x: 170, y: 228, box: [0, 218, 340, 235], troops: 40000, build: [[UT.PORT, 90, 219, 2], [UT.PORT, 260, 219, 2], [UT.CITY, 170, 230, 5]] }],
      allow: ALL, quest: none, cam: [170, 118, 4],
      events: [[0, function (Q) {
        pixStep(Q, 0);
        Q.ship(Q.me, 30, 180, 0); Q.ship(Q.me, 85, 195, 1); Q.ship(Q.me, 140, 175, 3); Q.ship(Q.me, 200, 195, 2); Q.ship(Q.me, 250, 178, 4); Q.ship(Q.me, 310, 195, 5);
      }]],
      loop: [5, 5, function (Q, k) {
        pixStep(Q, k);
        if (k % 4 === 1) Q.boat(Q.me, 170, 228, 2000);
      }]
    },
    {
      n: 152, date: '28.11.2026', title: 'Langes Spiel: U-Boote kapern zuerst Handelsschiffe', lang: true,
      text: 'Das U-Boot kommt erst auf Stufe 2 der Marine (Stufe 1 sind jetzt die Werften: Kriegsschiffe 15 % billiger). Am Anfang kapert es nur Handelsschiffe und bringt sie in deinen Hafen. Mit «U-Boot-Sonar» (Stufe 3) greift es auch Kriegsschiffe an und findet feindliche U-Boote, danach kommen Raketen. Hier lässt dein U-Boot den Zerstörer in Ruhe und holt sich die Frachter.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 3000000, build: [[UT.PORT, 150, 44, 2]] },
      foes: [{ name: 'Südküste', x: 70, y: 180, box: [0, 154, 150, 200], troops: 90000, build: [[UT.PORT, 115, 156, 3], [UT.CITY, 70, 180, 6]] },
        { name: 'Ostküste', x: 230, y: 180, box: [150, 154, 300, 200], troops: 90000, build: [[UT.PORT, 185, 156, 3], [UT.CITY, 230, 180, 6]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        delete Q.me.tech.ubsonar; delete Q.me.tech.ub3; delete Q.me.tech.ub4;
        Q.ship(Q.me, 150, 140, 2); Q.ship(Q.foe[0], 165, 135, 0);
      }]],
      tips: [{ text: 'Dein U-Boot: ohne U-Boot-Sonar nur gegen Handelsschiffe.', pins: function (Q) { return Q.units(Q.me, UT.WARSHIP, 1); } }]
    },
    {
      n: 151, date: '28.11.2026', title: 'Langes Spiel: Unis gut sichtbar', lang: true, research: true,
      text: 'Ohne Uni keine Forschung. Neu gibt es in der Bauleiste unter «Gebäude» den Knopf «Uni»: Er zeigt alle Städte, und mit einem Tipp baust du dort eine Uni (ab Stadtstufe 5). Eine Stadt mit Uni trägt auf der Karte einen blauen Kolben. Im Forschungsbaum steht bei jedem Kästchen, wie viele Punkte es braucht.',
      map: { w: 300, h: 200, seed: 951, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 6]] },
      foes: [], allow: ALL, quest: none,
      events: [[3, function (Q) { const g = Q.g, c = Q.me.units.find(function (u) { return u.type === UT.CITY; }); if (c) g.buildUni(Q.me, c.tile); }]],
      tips: [{ text: 'Bauleiste, Gruppe «Gebäude»: Knopf «Uni».', el: '#hotbar' }]
    },
    {
      n: 150, date: '28.11.2026', title: 'Langes Spiel: Forschungspunkte immer sichtbar', lang: true, research: true,
      text: 'Neben dem Gold steht jetzt immer die Forschung: Punkte der laufenden Forschung (zum Beispiel 45 / 120), wie viel Prozent und wie viele Punkte pro Sekunde. Antippen öffnet das Forschungsfenster. Auch im Baum und in der Karte der Stadt stehen die Punkte.',
      map: { w: 300, h: 200, seed: 950, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8]] },
      foes: [], allow: ALL, quest: none,
      events: [[2, function (Q) { const g = Q.g, c = Q.me.units.find(function (u) { return u.type === UT.CITY; }); if (c) { g.buildUni(Q.me, c.tile); g.research(Q.me, 'blitz', -1); } }]],
      tips: [{ text: 'Neben dem Gold: Forschungspunkte.', el: '#statTech' }]
    },
    {
      n: 149, date: '28.11.2026', title: 'Langes Spiel: Masse allein gewinnt nicht mehr', lang: true, research: true,
      text: 'Erobertes Land eines Menschen oder einer Nation ist 2 Minuten «besetzt» und zählt so lange weniger ins Truppen-Limit, eine eroberte Stadt gar nicht. Ab Minute 35 laufen die Bremsen aus, ab 45 sind sie weg. «Totaler Krieg» (Forschung, Stufe 5): alles Eroberte sofort deins. Mehr Gold, Sieg ab 40 % der Welt (seit 29.11.2026, vorher 60 %). Sie ist ausgegraut, ein Kreis um sie füllt sich, bis sie dir ganz gehört. Wer viel erobert, wird kriegsmüde und wächst langsamer. Städte zählen mehr, blosse Fläche weniger, und jede Forschung gibt 1 % mehr Truppen-Limit (höchstens 25 %). Neu im Forschungsfenster: Forschungsgeld. Mehr Gold pro Uni, und sie forscht bis 3-mal so schnell.',
      map: { w: 300, h: 200, seed: 949, shapes: [circ(90, 100, 70), circ(210, 100, 70)] },
      me: { x: 90, y: 100, r: 75, troops: 90000, gold: 4000000, build: [[UT.CITY, 80, 100, 6]] },
      foes: [{ name: 'Varnholm', x: 215, y: 100, r: 60, troops: 20000, build: [[UT.CITY, 175, 100, 4]] }],
      allow: ALL, quest: none,
      events: [[2, function (Q) { const g = Q.g, c = Q.foe[0].units.find(function (u) { return u.type === UT.CITY; }); if (c) g.conquer(Q.me, c.tile); }]],
      tips: [{ text: 'Die eroberte Stadt ist ausgegraut, bis der Kreis voll ist.' }, { text: 'Forschung (Kolben oben): Forschungsgeld wählen.', el: '#bTech' }]
    },
    {
      n: 148, date: '28.11.2026', title: 'Einstellungen: Ton und Tasten',
      text: 'Im Menü (und auf dem Startbildschirm) gibt es jetzt «Einstellungen»: Lautstärke für alles, Musik und Töne einzeln, und alle Tastenkürzel lassen sich auf eine andere Taste legen. Taste anklicken, neue Taste drücken; ist sie schon vergeben, tauschen die beiden. Alles bleibt gespeichert.',
      map: { w: 240, h: 160, seed: 948, shapes: [circ(80, 80, 55), circ(170, 80, 50)] },
      me: { x: 80, y: 80, r: 56, troops: 40000, gold: 500000 },
      foes: [{ name: 'Varnholm', x: 170, y: 80, r: 50, troops: 30000 }],
      allow: ALL, quest: none,
      tips: [{ text: 'Menü oben rechts, dann «Einstellungen».' }]
    },
    {
      n: 147, date: '28.11.2026', title: 'Langes Spiel: Flugabwehr ohne Forschung', lang: true, research: true,
      text: 'Kleine Flugabwehr und Raketenabwehr baust du jetzt von Anfang an, ohne Forschung; die Forschung macht sie nur besser. Das Forschungsfenster zeigt den Fortschritt laufend, ohne Ruckeln.',
      map: { w: 300, h: 200, seed: 947, shapes: [circ(90, 100, 70), circ(230, 100, 60)] },
      me: { x: 90, y: 100, r: 72, troops: 60000, gold: 3000000, build: [[UT.CITY, 80, 100, 6]] },
      foes: [{ name: 'Varnholm', x: 230, y: 100, r: 62, troops: 80000, build: [[UT.SILO, 240, 100, 2]] }],
      allow: ALL, quest: none,
      events: [[2, function (Q) { const g = Q.g; Q.me.gold += 6e6; g.build(Q.me, UT.SAM, g.levelTile(115, 70)); g.build(Q.me, UT.SAM, g.levelTile(115, 130), 1); }]],
      loop: [8, 12, function (Q) { Q.fire(Q.foe[0], UT.CRUISE, 80, 100); }],
      tips: [{ text: 'Beide Flugabwehren, ohne Forschung gebaut.', pins: function (Q) { return Q.units(Q.me, UT.SAM, 2); } }]
    },
    {
      n: 146, date: '27.11.2026', title: 'Langes Spiel: Liste der Flotte', lang: true,
      text: 'In den Gruppen «Schiffe» und «Flugzeuge» der Bauleiste (und in der Karte des Hafens) öffnet «Liste» alle eigenen Schiffe und Flugzeuge in der Luft: Art, Leben, wo und was es gerade tut. Antippen springt auf der Karte hin.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 3000000, build: [[UT.PORT, 150, 44, 2], [3.5, 60, 20, 2]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.PORT, 150, 156, 1], [UT.CITY, 200, 180, 4]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.ship(Q.me, 90, 90, 0); Q.ship(Q.me, 150, 100, 3); Q.ship(Q.me, 210, 80, 4); Q.ship(Q.foe[0], 180, 120, 1); }]],
      loop: [6, 15, function (Q) { Q.fire(Q.me, UT.RECON, 200, 175); }],
      tips: [{ text: 'Gruppe «Schiffe», dann «Liste».', el: '#hotbar .gtabs' }]
    },
    {
      n: 144, date: '27.11.2026', title: 'Langes Spiel: Bauleiste in vier Gruppen', lang: true,
      text: 'Die Bauleiste hat oben vier Reiter: Gebäude, Bomben und Raketen, Schiffe, Flugzeuge. Taste R geht zur nächsten Gruppe (Shift + R zurück), 1, 2, 3 … wählen darin. Auf dem Handy hat das Baumenü dieselben vier Reiter.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 5000000, build: [[UT.PORT, 150, 44, 2], [UT.SILO, 90, 20, 2], [3.5, 210, 20, 2], [UT.CITY, 150, 15, 4]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.CITY, 150, 180, 4]] }],
      allow: ALL, quest: none,
      tips: [{ text: 'Hier wechselst du die Gruppe (Taste R).', el: '#hotbar .gtabs' }]
    },
    {
      n: 143, date: '27.11.2026', title: 'Langes Spiel: Wer schiesst?', lang: true,
      text: 'Jeder Schuss auf eine Rakete oder ein Flugzeug zeigt kurz eine helle Spur vom Schützen: Flugabwehr, Raketenabwehr, Abfangjäger (gestrichelt, wenn er aufsteigt). Wer etwas verliert, liest, wer es war: «Dein Marschflugkörper wurde von der Flugabwehr von X abgefangen».',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 3000000, build: [[UT.PORT, 150, 44, 2], [3.5, 60, 20, 3], [UT.SAM, 185, 30, 6], [UT.CITY, 150, 15, 5]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[3.5, 150, 185, 3], [UT.SILO, 230, 180, 3], [UT.PORT, 150, 156, 1]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { const f = Q.foe[0]; f.tech = {}; for (const t of G.TECH) f.tech[t.id] = 1; }]],
      loop: [6, 7, function (Q, k) {
        const f = Q.foe[0];
        Q.fire(f, UT.CRUISE, k % 2 ? 205 : 150, k % 2 ? 32 : 15);
      }]
    },
    {
      n: 142, date: '27.11.2026', title: 'Langes Spiel: Flugzeuge decken auf', lang: true,
      text: 'Jedes eigene Flugzeug (Bomber, Tarnbomber, Jäger, Aufklärer) hebt den Nebel um sich auf, rund 15 Felder, solange es dort ist. So siehst du auf dem Weg zum Ziel Gebäude und Schiffe im Nebel. Hier fliegen deine Bomber tief über das Land von Ostmark.',
      map: { w: 380, h: 200, seed: 942, shapes: [circ(60, 100, 50), circ(250, 100, 115)] },
      me: { x: 60, y: 100, r: 52, troops: 80000, gold: 0, build: [[3.5, 80, 100, 3]] },
      foes: [{ name: 'Ostmark', x: 250, y: 100, r: 117, troops: 150000, build: [[UT.CITY, 230, 80, 6], [UT.FACTORY, 250, 120, 2], [UT.SILO, 270, 95, 1], [UT.PORT, 362, 100, 1]] }],
      allow: ALL, quest: none,
      loop: [6, 8, function (Q, k) { Q.fire(Q.me, k % 2 ? UT.RECON : UT.BOMBER, k % 2 ? 275 : 255, k % 2 ? 110 : 90); }]
    },
    {
      n: 141, date: '27.11.2026', title: 'Langes Spiel: Abschussort wählen, auch ein U-Boot', lang: true,
      text: 'Mit einer Waffe in der Hand ein eigenes Silo oder U-Boot antippen wählt es als Abschussort (weisser Ring). Gestrichelte Kreise zeigen, wie weit jeder Abschussort reicht. Beim Planen mit Shift + Klick merkt sich jedes Ziel seinen Abschussort. Ein U-Boot hat ein Rohr: Zwei Ziele vom selben U-Boot schlagen nicht gleichzeitig ein, das spätere Ziel ist orange mit «+27 s».',
      map: { w: 300, h: 150, rough: 4, seed: 941, shapes: [rect(0, 0, 300, 40), rect(0, 100, 300, 150)] },
      me: { x: 150, y: 18, box: [0, 0, 300, 40], troops: 60000, gold: 3000000, build: [[UT.PORT, 120, 39, 2], [UT.SILO, 60, 20, 1]] },
      foes: [{ name: 'Südreich', x: 150, y: 130, box: [0, 100, 300, 150], troops: 90000, build: [[UT.CITY, 150, 125, 6], [UT.CITY, 230, 120, 4], [UT.FACTORY, 70, 125, 2]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.ship(Q.me, 190, 70, 2); }]],
      loop: [6, 40, function (Q) {
        const g = Q.g, me = Q.me, sub = me.units.find(function (u) { return u.type === UT.WARSHIP && u.cls === 2; }), silo = me.units.find(function (u) { return u.type === UT.SILO; });
        if (!sub || !silo) return;
        me.gold += 3e6;
        g.salvo(me, [{ u: UT.CRUISE, t: g.levelTile(70, 125), s: silo.id }, { u: UT.CRUISE, t: g.levelTile(150, 125), s: sub.id }, { u: UT.CRUISE, t: g.levelTile(230, 120), s: sub.id }]);
      }],
      // only for the eye: the reach of both launchers (the strikes still waiting show by themselves)
      look: function (v) { v.reachType = UT.CRUISE; }
    },
    {
      n: 140, date: '27.11.2026', title: 'Langes Spiel: Träger stärker, Schiffe teurer', lang: true,
      text: 'Der Flugzeugträger hält doppelt so viel aus. Schiffe kosten mehr: U-Boot und Flugzeugträger das Doppelte, Zerstörer, Schlachtschiff, Abwehr- und Radarschiff das 1.3-Fache. Hier beschiessen die Schlachtschiffe der Südküste deinen Träger; er hält lange durch.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 3000000, build: [[UT.PORT, 150, 44, 2]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.PORT, 150, 156, 2]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        Q.ship(Q.me, 150, 100, 3);
        Q.ship(Q.foe[0], 130, 125, 1); Q.ship(Q.foe[0], 170, 125, 1);
      }]],
      tips: [{ text: 'Die Schiffe in der Bauleiste: neue Preise.', el: hot(7.7) }]
    },
    {
      n: 137, date: '27.11.2026', title: 'Langes Spiel: Krieg und Frieden', lang: true,
      text: 'Wer einen anderen angreift (Boden, Boot, Bombe, Rakete, Bomber), ist mit ihm im Krieg, beide Seiten. Nur im Krieg schiessen Schiffe, U-Boote, Minen, Jäger und die Flugabwehr gegen Flugzeuge von selbst. Mit Varnholm bist du im Krieg (⚔ auf der Rangliste), mit Brenna nicht: Eure Zerstörer fahren friedlich nebeneinander. «Frieden anbieten» steht in der Info des Gegners.',
      map: { w: 300, h: 200, seed: 937, shapes: [rect(0, 0, 300, 46), rect(0, 154, 140, 200), rect(160, 154, 300, 200)] },
      me: { x: 150, y: 20, box: [0, 0, 300, 52], troops: 60000, gold: 3000000, build: [[UT.PORT, 150, 43, 2]] },
      foes: [{ name: 'Varnholm', x: 70, y: 180, box: [0, 148, 150, 200], troops: 60000, build: [[UT.PORT, 70, 157, 1]] },
        { name: 'Brenna', x: 230, y: 180, box: [150, 148, 300, 200], troops: 60000, build: [[UT.PORT, 230, 157, 1]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        const g = Q.g;
        g.makePeace(Q.me, Q.foe[1]);
        Q.ship(Q.me, 70, 95); Q.ship(Q.me, 230, 95);
        Q.ship(Q.foe[0], 70, 112); Q.ship(Q.foe[1], 230, 112);
      }], [40, function (Q) { Q.g.offerPeace(Q.foe[0], Q.me); }]],
      tips: [{ text: 'Links Krieg, rechts Frieden.', pins: function (Q) { return Q.units(Q.me, UT.WARSHIP, 2); } }]
    },
    {
      n: 136, date: '27.11.2026', title: 'Langes Spiel: Bündnis dauert 8 Minuten', lang: true,
      text: 'Ein Bündnis dauert im Langen Spiel 8 Minuten statt 5. Nach 3 Minuten teilt ihr die Sicht, nach 6 Minuten das Radar, und du darfst Stützpunkte bauen. Beim Verlängern zählt die Zeit weiter. Hier ist das Bündnis mit Brenna fast 6 Minuten alt: gleich entsteht dein Silo in ihrem Land.',
      map: { w: 300, h: 160, seed: 936, shapes: [circ(80, 80, 62), circ(220, 80, 62)] },
      me: { x: 80, y: 80, r: 64, troops: 80000, gold: 3000000, build: [[UT.CITY, 70, 80, 4]] },
      foes: [{ name: 'Brenna', x: 220, y: 80, r: 64, troops: 80000, build: [[UT.CITY, 230, 80, 3]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        const g = Q.g, b = Q.foe[0];
        g.makeAlliance(Q.me, b);
        const al = Q.me.allies.get(b.id); if (al) al.since = g.ticks - G.LANG.allyRadar + 60;   // 6 s short of six minutes
      }], [8, function (Q) {
        const g = Q.g;
        Q.me.gold += 3e6;
        g.build(Q.me, UT.SILO, g.levelTile(200, 105, Q.foe[0]));     // a base in Brenna's land
      }]],
      tips: [{ text: 'Dein Silo als Stützpunkt im Land von Brenna.', pins: function (Q) { return Q.units(Q.me, UT.SILO, 1); } }]
    },
    {
      n: 135, date: '27.11.2026', title: 'Langes Spiel: Flotte', lang: true,
      text: 'Das U-Boot kommt aus dem Hafen und feuert mit «Raketen-U-Boot» selbst Marschflugkörper, später auch Atombomben, und zeigt sich dabei.',
      map: { w: 300, h: 150, rough: 4, seed: 935, shapes: [rect(0, 0, 300, 40), rect(0, 100, 300, 150)] },
      me: { x: 150, y: 18, box: [0, 0, 300, 40], troops: 60000, gold: 3000000, build: [[UT.PORT, 120, 39, 2], [UT.CITY, 200, 25, 6]] },
      foes: [{ name: 'Südreich', x: 150, y: 130, box: [0, 100, 300, 150], troops: 90000, build: [[UT.CITY, 150, 125, 6], [UT.DEFENSE, 80, 106, 2], [UT.SILO, 200, 104, 2], [UT.PORT, 260, 101, 1]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        Q.ship(Q.me, 150, 80, 2); Q.ship(Q.me, 80, 80, 1);
      }]],
      loop: [3, 8, function (Q, k) {
        if (k % 2 === 0) Q.fire(Q.me, UT.CRUISE, 150, 125);
        else Q.fire(Q.foe[0], UT.CRUISE, 200, 39);
      }]
    },
    {
      n: 134, date: '26.11.2026', title: 'Langes Spiel: Rüstungsindustrie', lang: true,
      text: 'Atomwaffen baut die nächste eigene Fabrik; eine gestrichelte Spur zeigt den Weg zum Silo. Jede weitere Fabrikstufe macht es schneller, ohne Fabrik dauert es doppelt so lange. Fällt die Fabrik, kommt die Waffe später. Ein Stoss aus dem Umkreis einer grossen Stadt startet mit mehr Schwung.',
      map: { w: 380, h: 200, seed: 934, shapes: [circ(90, 100, 70), circ(280, 100, 72)] },
      me: { x: 90, y: 100, r: 72, troops: 80000, gold: 0, build: [[UT.FACTORY, 150, 100, 1], [UT.FACTORY, 50, 80, 2], [UT.SILO, 125, 135, 2], [UT.CITY, 85, 150, 8]] },
      foes: [{ name: 'Ostmark', x: 280, y: 100, r: 74, troops: 120000, build: [[UT.CITY, 290, 100, 10], [UT.SILO, 214, 100, 2]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; }], [50, function (Q) { Q.fire(Q.foe[0], UT.CRUISE, 150, 100); }]],
      loop: [3, 45, function (Q) { Q.fire(Q.me, UT.ATOM, 290, 100); }]
    },
    {
      n: 133, date: '26.11.2026', title: 'Langes Spiel: Marine', lang: true,
      text: 'Das U-Boot ist unsichtbar, bis es feuert; finden kann es nur ein Zerstörer mit Sonar. Der Flugzeugträger ist ein Flugplatz auf See und schickt Bomber. Kriegsschiffe halten mehr aus und kosten mehr Unterhalt, Handelsschiffe bringen mehr Gold.',
      map: STRAIT,
      me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 3000000, build: [[UT.PORT, 150, 44, 2]] },
      foes: [{ name: 'Südküste', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, build: [[UT.PORT, 150, 156, 2], [UT.CITY, 120, 180, 4]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        Q.ship(Q.me, 118, 118, 2); Q.ship(Q.me, 150, 105, 3);
        Q.ship(Q.foe[0], 120, 128); Q.ship(Q.foe[0], 180, 128);
      }]],
      loop: [2, 8, function (Q, k) {
        if (k % 2 === 0) Q.boat(Q.foe[0], 150, 25, 6000);
        else Q.fire(Q.me, UT.BOMBER, 150, 168);
      }]
    },
    {
      n: 131, date: '26.11.2026', title: 'Langes Spiel: Luftwaffe', lang: true,
      text: 'Der Flugplatz (Taste 9) schickt Flugzeuge in seiner Reichweite. Bomber treffen Truppen und Gebäude im Zielgebiet, das Aufklärungsflugzeug deckt kurz ein Gebiet auf, und Abfangjäger starten von selbst gegen Marschflugkörper. Flugzeuge fliegen selbst hin und zurück; man schiebt sie nicht.',
      map: { w: 300, h: 200, seed: 931, shapes: [circ(150, 100, 92), rect(50, 35, 250, 165)] },
      me: { x: 70, y: 100, box: [0, 0, 150, 200], troops: 80000, gold: 0, build: [[3.5, 100, 100, 3]] },
      foes: [{ name: 'Varnholm', x: 230, y: 100, box: [150, 0, 300, 200], troops: 120000, build: [[UT.SILO, 240, 100, 3]] }],
      allow: ALL, quest: none,
      loop: [6, 9, function (Q, k) {
        if (k % 3 === 0) Q.fire(Q.me, UT.BOMBER, 168, 90 + (k % 2) * 30);
        else if (k % 3 === 1) Q.fire(Q.me, UT.RECON, 250, 60);
        else Q.fire(Q.foe[0], UT.CRUISE, 95, 120);
      }]
    },
    {
      n: 130, date: '26.11.2026', title: 'Langes Spiel: Forschung', lang: true, research: true,
      text: 'Im Langen Spiel wird geforscht: Baue in einer Stadt ab Stufe 5 eine Uni (Ausbaukarte der Stadt, höchstens 3). Jede Uni forscht an einer Sache, grosse Städte schneller. Der Knopf mit dem Kolben oben zeigt alle Stufen. Zuerst wählst du eine Doktrin: Blitzkrieg oder Tiefenverteidigung.',
      map: { w: 300, h: 200, seed: 930, shapes: [circ(150, 100, 90)] },
      me: { x: 150, y: 100, r: 92, troops: 60000, gold: 4000000, build: [[UT.CITY, 110, 90, 8], [UT.CITY, 190, 110, 5], [UT.CITY, 150, 150, 2]] },
      foes: [], allow: ALL, quest: none,
      events: [[2, function (Q) {
        const g = Q.g, cs = Q.me.units.filter(function (u) { return u.type === UT.CITY && u.level >= 5; });
        for (const c of cs) g.buildUni(Q.me, c.tile);
        g.research(Q.me, 'blitz', cs[0] ? cs[0].tile : -1);
        g.research(Q.me, 'rak1', cs[1] ? cs[1].tile : -1);
      }]],
      tips: [{ text: 'Hier ist die Forschung.', el: '#bTech' }]
    },
    {
      n: 129, date: '26.11.2026', title: 'Langes Spiel: Bündnisse, Stützpunkte, Spione', lang: true,
      text: 'Ein Bündnis wird mit der Zeit wertvoller: nach 3 Minuten teilt ihr die Sicht, nach 6 Minuten auch das Radar, und du darfst im Land des Partners Stützpunkte bauen (Hafen, Silo, Flugabwehr). Du zahlst ihm dafür laufend Pacht. Ein Spion zeigt dir ein fremdes Land ein paar Minuten lang ganz.',
      map: { w: 360, h: 200, seed: 929, shapes: [circ(70, 100, 60), circ(185, 100, 55), circ(300, 100, 55)] },
      me: { x: 70, y: 100, r: 62, troops: 80000, gold: 3000000, build: [[UT.CITY, 60, 100, 4]] },
      foes: [{ name: 'Brenna', x: 185, y: 100, r: 57, troops: 80000, build: [[UT.CITY, 185, 100, 3]] },
        { name: 'Ostmark', x: 300, y: 100, r: 57, troops: 90000, build: [[UT.CITY, 300, 80, 6], [UT.SILO, 310, 120, 2], [UT.SAM, 285, 120, 2]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        const g = Q.g, b = Q.foe[0];
        g.makeAlliance(Q.me, b);
        const al = Q.me.allies.get(b.id); if (al) { al.since = g.ticks - G.LANG.allyRadar; al.end += 60000; }
      }], [6, function (Q) {
        const g = Q.g;
        Q.me.gold += G.LANG.radarCost + 3e6;
        g.build(Q.me, UT.SILO, g.levelTile(185, 125, Q.foe[0]));     // a base in Brenna's land
        g.sendSpy(Q.me, Q.foe[1]);
      }]],
      tips: [{ text: 'Dein Silo im Land von Brenna.', pins: function (Q) { return Q.units(Q.me, UT.SILO, 1); } }]
    },
    {
      n: 128, date: '26.11.2026', title: 'Langes Spiel: Nebel und Radar', lang: true,
      text: 'Im Langen Spiel liegt Nebel über allem, was weiter als etwa 50 Felder von deinem Land weg ist. Dort siehst du nur, wem das Land gehört: keine Gebäude, Schiffe, Bomben, und die Truppen nur grob geschätzt (~). Ein Radar (Taste X) sieht in seinem grossen Kreis alles. Ein Silo, das feuert, verrät sich eine Minute lang.',
      map: { w: 400, h: 220, seed: 928, shapes: [circ(70, 110, 62), rect(150, 20, 390, 200)] },
      me: { x: 70, y: 110, r: 64, troops: 80000, gold: 0, build: [[4.7, 95, 140, 1], [UT.CITY, 60, 100, 3]] },
      foes: [{ name: 'Vellmar', x: 300, y: 110, box: [150, 0, 400, 220], troops: 200000, build: [[UT.CITY, 175, 150, 4], [UT.CITY, 330, 70, 8], [UT.SILO, 225, 160, 2], [UT.FACTORY, 280, 100, 3], [UT.SAM, 240, 60, 2]] }],
      allow: ALL, quest: none,
      loop: [8, 30, function (Q) { Q.fire(Q.foe[0], UT.CRUISE, 110, 110); }]
    },
    {
      n: 127, date: '26.11.2026', title: 'Langes Spiel: Waffen für den Krieg', lang: true,
      text: 'Im Langen Spiel trägt nicht die Atombombe den Krieg. Der Marschflugkörper nimmt Gebäuden Stufen, die Kurzstreckenrakete ist schnell und schwer abzufangen, reicht aber nur kurz. Jede Waffe reicht nur so weit vom Silo (gestrichelte Kreise beim Zielen).',
      map: { w: 320, h: 200, seed: 927, shapes: [circ(150, 100, 92), rect(50, 35, 250, 165)] },
      me: { x: 70, y: 100, box: [0, 0, 150, 200], troops: 80000, gold: 0, build: [[UT.SILO, 110, 100, 6]] },
      foes: [{ name: 'Varnholm', x: 230, y: 100, box: [150, 0, 300, 200], troops: 120000, build: [[UT.CITY, 200, 70, 12], [UT.FACTORY, 210, 130, 6], [UT.SAM, 245, 100, 1]] }],
      allow: ALL.concat([UT.SRBM]), quest: none,
      loop: [6, 6, function (Q, k) {
        const kinds = [UT.CRUISE, UT.SRBM];
        const t = kinds[k % kinds.length], at = t === UT.CRUISE ? (k % 4 ? [200, 70] : [210, 130]) : [170, 112];
        Q.fire(Q.me, t, at[0], at[1]);
      }]
    },
    {
      n: 126, date: '26.11.2026', title: 'Langes Spiel: Atomwaffen schrecken ab', lang: true,
      text: 'Atomwaffen sind teuer, erst spät erlaubt (Atombombe ab Minute 30) und müssen im Silo scharfgemacht werden: Alle sehen den roten Ring. Wer eine einsetzt, verliert seine Bündnisse und seinen Handel, und alle kämpfen eine Weile härter gegen ihn. Wer ein Silo hat, trägt ☢ hinter dem Namen.',
      map: { w: 320, h: 200, seed: 926, shapes: [circ(80, 100, 60), circ(235, 100, 72)] },
      me: { x: 80, y: 100, r: 64, troops: 200000, gold: 0, build: [[UT.CITY, 70, 100, 8], [4.5, 95, 80, 4]] },
      foes: [{ name: 'Vellmar', x: 235, y: 100, r: 76, troops: 200000, build: [[UT.SILO, 230, 100, 2]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; }]],
      loop: [6, 50, function (Q) { Q.fire(Q.foe[0], UT.ATOM, 70, 100); }]
    },
    {
      n: 125, date: '26.11.2026', title: 'Langes Spiel: Evakuieren und Schutzräume', lang: true,
      text: 'Fliegt eine Bombe auf deine Stadt, erscheint oben «Evakuieren»: Dann sterben nur ein Drittel der Leute, aber die Stadt wächst eine Weile nicht. Eine Bombe nimmt der Stadt Stufen (Atombombe die Hälfte), statt sie ganz zu zerstören. Schutzräume (in der Ausbaukarte der Stadt) halbieren den Schaden.',
      map: { w: 320, h: 200, seed: 925, shapes: [circ(80, 100, 60), circ(235, 100, 72)] },
      me: { x: 80, y: 100, r: 64, troops: 200000, gold: 0, build: [[UT.CITY, 70, 60, 10], [UT.CITY, 70, 140, 10]] },
      foes: [{ name: 'Vellmar', x: 235, y: 100, r: 76, troops: 200000, build: [[UT.SILO, 230, 100, 3]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; const c = Q.me.units.find(function (u) { return u.type === UT.CITY && u.y > 100; }); if (c) c.shelter = 1; }]],
      loop: [6, 30, function (Q) {
        // the northern city is evacuated by the script; the southern one has shelters
        for (const u of Q.me.units.slice()) if (u.type === UT.CITY && u.built) Q.fire(Q.foe[0], UT.ATOM, u.x, u.y);
        const n = Q.me.units.find(function (u) { return u.type === UT.CITY && u.y < 100; });
        if (n) Q.g.evacuate(Q.me, n.tile);
      }],
      tips: [{ text: 'Hier erscheint «Evakuieren».', el: '#evac' }]
    },
    {
      n: 124, date: '26.11.2026', title: 'Langes Spiel: zwei Flugabwehren', lang: true,
      text: 'Im Langen Spiel gibt es zwei Flugabwehren: die kleine (Taste 6) gegen Marschflugkörper, mit vielen Schüssen, und die Raketenabwehr (Taste J) gegen Atom- und Wasserstoffbomben, mit wenigen Schüssen. Stehen mehrere nahe beieinander, lädt die zweite halb so schnell nach, die dritte nur noch ein Viertel.',
      map: { w: 320, h: 200, seed: 924, shapes: [circ(80, 100, 60), circ(235, 100, 72)] },
      me: { x: 80, y: 100, r: 64, troops: 60000, gold: 0, build: [[UT.SAM, 100, 80, 5], [4.5, 100, 125, 4], [4.5, 70, 125, 4], [UT.CITY, 60, 90, 3]] },
      foes: [{ name: 'Vellmar', x: 235, y: 100, r: 76, troops: 200000, build: [[UT.SILO, 230, 100, 5], [UT.SILO, 215, 75, 5]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; }]],   // nuclear weapons allowed at once (normally from minute 30)
      loop: [6, 7, function (Q, k) { if (k % 2) Q.fire(Q.foe[0], UT.CRUISE, 104, 87); else Q.fire(Q.foe[0], UT.ATOM, 85 + (k % 4) * 2, 118); }]
    },
    {
      n: 123, date: '26.11.2026', title: 'Langes Spiel: Abnutzung und Eingraben', lang: true,
      text: 'Wer an einem Abschnitt mehr als doppelt so dicht steht wie im Schnitt seiner Front, verliert dort laufend Truppen, ausser eine Stadt oder Schiene versorgt ihn (sonst erst ab Minute 20). Ruhige Grenzen graben sich ein, Verteidigungsposten halten auch mit wenigen Truppen.',
      map: { w: 300, h: 200, seed: 923, shapes: [circ(150, 100, 92), rect(50, 35, 250, 165)] },
      me: { x: 70, y: 100, box: [0, 0, 150, 200], troops: 80000, gold: 300000, build: [[UT.DEFENSE, 140, 60, 1]] },
      foes: [{ name: 'Varnholm', x: 230, y: 100, box: [150, 0, 300, 200], troops: 90000, ai: 1 }],
      allow: ALL, quest: none,
      events: [[0, function (Q) {
        // the north half of the own front stands six times as dense: more than twice the front's average
        const g = Q.g, me = Q.me, CS = G.POST.cell, ids = [], vals = [];
        g.wearFrom = 0;
        for (const c of me.post.cells.values()) if ((c.id % g.CW) * CS >= 128 && Math.floor(c.id / g.CW) * CS < 96) { ids.push(c.id); vals.push(6); }
        g.postPaint(me, ids, vals);
      }]],
      loop: [8, 20, function (Q) { Q.push(Q.foe[0], Q.me, 0.1, 150, 140); }]
    },
    {
      n: 122, date: '26.11.2026', title: 'Langes Spiel: Truppen sammeln sich', lang: true,
      text: 'Die Dichte des Nachbarn siehst du nur nahe an deiner Grenze. Sammelt er dort in kurzer Zeit viele Truppen, kommt die Meldung «Truppen sammeln sich an deiner Grenze». Truppen marschieren im Langen Spiel halb so schnell.',
      map: { w: 300, h: 200, seed: 922, shapes: [circ(150, 100, 92), rect(50, 35, 250, 165)] },
      me: { x: 70, y: 100, box: [0, 0, 150, 200], troops: 80000, gold: 300000 },
      foes: [{ name: 'Varnholm', x: 230, y: 100, box: [150, 0, 300, 200], troops: 120000 }],
      allow: ALL, quest: none,
      loop: [6, 45, function (Q, k) { gather(Q, Q.foe[0], 128, 176, k % 2 ? 6 : 1); }]
    },
    {
      n: 121, date: '26.11.2026', title: 'Langes Spiel: das Meer wirkt grösser', lang: true,
      text: 'Neuer Spielmodus «Langes Spiel»: Schiffe fahren halb so schnell, Bomben und Raketen fliegen langsamer (hier ein Marschflugkörper), und Flugabwehr, Kriegsschiffe und Häfen reichen nur halb so weit. Der Bodenkampf bleibt im Tempo.',
      map: { w: 300, h: 200, seed: 921, rough: 4, shapes: [rect(0, 0, 120, 200), rect(180, 0, 300, 200)] },
      me: { x: 50, y: 100, box: [0, 0, 125, 200], troops: 60000, gold: 500000, build: [[UT.PORT, 120, 60, 2], [UT.PORT, 120, 140, 2], [UT.SILO, 105, 100, 2], [UT.SAM, 70, 100, 2]] },
      foes: [{ name: 'Ostmark', x: 250, y: 100, box: [175, 0, 300, 200], troops: 60000, build: [[UT.PORT, 180, 50, 2], [UT.PORT, 180, 150, 2], [UT.SAM, 200, 100, 1]] }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.g.langEarly = G.LANG.nukeFrom[UT.ATOM]; }]],   // nuclear weapons allowed at once (normally from minute 30)
      loop: [6, 12, function (Q, k) { Q.fire(Q.me, UT.CRUISE, 235, 40 + (k % 2) * 120); }]
    },
    {
      n: 120, date: '25.11.2026', title: 'Schüsse bereit auf der Bauleiste',
      text: 'Auf den Bomben in der Bauleiste steht jetzt, wie viele du sofort abfeuern kannst (geladene Silo-Schüsse), rot 0, solange alles nachlädt. Bei der Flugabwehr steht die Zahl aller Abwehrschüsse zusammen (eine pro Stufe), nicht mehr die Anzahl Türme.',
      map: { w: 320, h: 200, seed: 920, shapes: [circ(80, 100, 60), circ(235, 100, 72)] },
      me: { x: 80, y: 100, r: 64, troops: 60000, gold: 0, build: [[UT.SILO, 95, 125, 3], [UT.SAM, 70, 80, 3], [UT.SAM, 55, 120, 1]] },
      foes: [{ name: 'Vellmar', x: 235, y: 100, r: 76, troops: 200000 }],
      allow: ALL, quest: none,
      loop: [6, 8, function (Q, k) { Q.fire(Q.me, UT.ATOM, 215 + (k % 3) * 18, 80 + (k % 2) * 40); }],
      tips: [{ text: 'Hier: bereit zum Abfeuern.', el: hot(UT.ATOM) }]
    },
    {
      n: 119, date: '25.11.2026', title: 'Hohe Stufen von weitem',
      text: 'Die Stufe über einem Gebäude erscheint umso früher, je höher sie ist. Hier siehst du von weitem nur die 30 und die 10. Zoom hinein: Erst dann kommen die 5 und die 3 dazu.',
      map: { w: 900, h: 600, seed: 919, rough: 8, shapes: [circ(450, 300, 270), rect(140, 110, 760, 490)] },
      me: { x: 450, y: 300, box: [0, 0, 900, 600], troops: 60000, gold: 1000000,
        build: [[UT.CITY, 300, 200, 30], [UT.CITY, 600, 220, 10], [UT.CITY, 330, 400, 5], [UT.CITY, 580, 410, 3], [UT.FACTORY, 450, 300, 2]] },
      foes: [], allow: ALL, quest: none
    },
    {
      n: 118, date: '25.11.2026', title: 'Silo zeigt das Nachladen',
      text: 'Hat dein Raketensilo eine Bombe abgefeuert, zeigt ein Ring, wie weit es nachgeladen hat, und darunter die Sekunden bis zum nächsten Schuss. Ein Silo auf Stufe 2 hat zwei Teile im Ring, einen pro Schuss. Anders als beim Bauen (dünner goldener Bogen) ist der Ring dunkel mit rotem Fortschritt.',
      map: { w: 320, h: 200, seed: 918, shapes: [circ(80, 100, 60), circ(235, 100, 72)] },
      me: { x: 80, y: 100, r: 64, troops: 60000, gold: 0, build: [[UT.SILO, 95, 125, 2]] },
      cam: [110, 115, 7],
      foes: [{ name: 'Torvik', x: 235, y: 100, r: 76, troops: 200000 }],
      allow: ALL, quest: none,
      loop: [6, 14, function (Q, k) { Q.fire(Q.me, UT.ATOM, 215 + (k % 3) * 18, 80 + (k % 2) * 40); }]
    },
    {
      n: 117, date: '25.11.2026', title: 'Alle Reichweiten auf einen Blick',
      text: 'Zeigst du mit der Maus auf eine Flugabwehr, tippst sie an oder wählst sie zum Bauen, siehst du die Reichweite aller deiner Flugabwehren, so erkennst du Lücken. Bei Fabriken und Häfen (wie weit ihre Handelsschiffe fahren) genauso, jede Art für sich. Schliesst du die Karte mit dem Kreuz, bleiben die Kreise stehen. Ganz herausgezoomt bleiben sie weg.',
      map: { w: 300, h: 200, seed: 916, shapes: [circ(150, 100, 95), rect(40, 30, 260, 170)] },
      me: { x: 150, y: 100, box: [0, 0, 300, 200], troops: 60000, gold: 3000000,
        build: [[UT.SAM, 95, 75], [UT.SAM, 150, 130], [UT.SAM, 210, 70], [UT.FACTORY, 150, 70], [UT.CITY, 120, 95], [UT.CITY, 185, 100], [UT.PORT, 257, 100, 2], [UT.PORT, 42, 140, 1]] },
      foes: [], allow: ALL, quest: none,
      // drawn only: the rings show at once, as if the mouse pointed at the first air defence
      look: function (v, g) { if (!v.hoverUnit) v.hoverUnit = g.human.units.find(function (u) { return u.type === UT.SAM && u.built; }) || null; },
      tips: [{ text: 'Zeig mit der Maus auf eine Fabrik oder einen Hafen.', pins: function (Q) { return Q.units(Q.me, UT.FACTORY, 1).concat(Q.units(Q.me, UT.PORT, 2)); } }]
    },
    {
      n: 116, date: '25.11.2026', title: 'Neue Zeichen für Atom- und Wasserstoffbombe',
      text: 'Die Atombombe ist jetzt ein dicker Bombenkörper in Eiform mit vollem Kastenleitwerk. Die Wasserstoffbombe ist lang und massiv, mit zwei Ringen und Flossen am Heck.',
      map: { w: 300, h: 200, seed: 916, shapes: [circ(150, 100, 95), rect(40, 30, 260, 170)] },
      me: { x: 150, y: 100, box: [0, 0, 300, 200], troops: 60000, gold: 2000000 },
      foes: [], allow: ALL, quest: none,
      tips: [{ text: 'Die neuen Zeichen der Bomben.', el: hot(UT.HYDRO) }]
    },
    {
      n: 115, date: '24.11.2026', title: 'Knopf «?» mit allen Kürzeln',
      text: 'Oben rechts zeigt der Knopf «?» alle Tasten auf einen Blick. Die Bau-Tasten sind neu verteilt und stehen auch auf der Bauleiste.',
      map: { w: 300, h: 200, seed: 915, shapes: [circ(150, 100, 95), rect(40, 30, 260, 170)] },
      me: { x: 150, y: 100, box: [0, 0, 300, 200], troops: 60000, gold: 2000000 },
      foes: [], allow: ALL, quest: none,
      tips: [{ text: 'Hier sind alle Kürzel.', el: '#bKeys' }]
    },
    {
      n: 114, date: '24.11.2026', title: 'Schnell verdichten',
      text: 'Truppen verdichten geht jetzt ohne Fenster: Taste V halten (Shift + V dünnt aus), am Handy die Knöpfe + und − am Rand oder doppelt tippen und ziehen. Hier wird die Front alle paar Sekunden dichter und wieder dünner.',
      map: { w: 300, h: 200, seed: 914, shapes: [circ(150, 100, 92), rect(50, 35, 250, 165)] },
      me: { x: 70, y: 100, box: [0, 0, 150, 200], troops: 80000, gold: 300000 },
      foes: [{ name: 'Brenn', x: 230, y: 100, box: [150, 0, 300, 200], troops: 70000 }],
      allow: ALL, quest: none,
      loop: [1, 8, function (Q, k) { thick(Q, 112, k % 2 ? 4 : 1); }],
      tips: [{ text: '', el: '#brMore' }]
    },
    {
      n: 101, date: '24.11.2026', title: 'Ruhige Dichte',
      text: 'Wo mehr Truppen stehen, ist das Land dunkler, hier an deiner Front. Neu ist das geglättet und hat nur drei Stufen: Es flackert nicht mehr bei jedem Marsch, auch nicht bei den Nationen.',
      map: { w: 300, h: 200, seed: 901, shapes: [circ(150, 100, 92), rect(50, 35, 250, 165)] },
      me: { x: 70, y: 100, box: [0, 0, 150, 200], troops: 80000, gold: 300000 },
      foes: [{ name: 'Varnholm', x: 230, y: 100, box: [150, 0, 300, 200], troops: 90000, ai: 1 }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { thick(Q, 112, 4); }]],
      loop: [8, 25, function (Q) { Q.push(Q.foe[0], Q.me, 0.12, 150, 100); }]
    },
    {
      n: 102, date: '24.11.2026', title: 'Schlachtschiff fährt flüssig',
      text: 'Das Schlachtschiff (gross) gleitet jetzt gleichmässig übers Wasser, im Tempo des Spiels, statt Feld für Feld zu springen. Daneben ein Zerstörer zum Vergleich.',
      map: Object.assign({ seed: 902 }, STRAIT),
      me: { x: 150, y: 180, box: [0, 150, 300, 200], troops: 60000, gold: 2000000, build: [[UT.PORT, 150, 156]] },
      foes: [{ name: 'Quellmark', x: 150, y: 20, box: [0, 0, 300, 50], troops: 60000 }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.ship(Q.me, 90, 100, 1); Q.ship(Q.me, 210, 100, 0); }]],
      tips: [{ text: '', pins: function (Q) { return Q.units(Q.me, UT.WARSHIP, 2); } }]
    },
    {
      n: 103, date: '24.11.2026', title: 'Reichweite nur beim Antippen',
      text: 'Reichweiten zeigt das Spiel nicht mehr dauernd für alle Gebäude, sondern erst, wenn du eines antippst. Die Karte bleibt so ruhig. Auch die Schiffe sind jetzt alle gleich gross gezeichnet. (Bei Flugabwehr und Fabriken siehe 25.11.)',
      map: { w: 300, h: 200, seed: 903, shapes: [circ(150, 100, 95), rect(40, 30, 260, 170)] },
      me: { x: 150, y: 100, box: [0, 0, 300, 200], troops: 60000, gold: 1000000,
        build: [[UT.SAM, 110, 90], [UT.SILO, 190, 90], [UT.DEFENSE, 150, 140], [UT.CITY, 150, 60], [UT.CITY, 95, 130], [UT.FACTORY, 205, 130]] },
      foes: [], allow: ALL, quest: none,
      tips: [{ text: 'Tippe auf die Flugabwehr.', pins: function (Q) { return Q.units(Q.me, UT.SAM, 1); } }]
    },
    {
      n: 104, date: '23.11.2026', title: 'Transportboot und Bootsspur',
      text: 'Das Transportboot ist schlichter gezeichnet, und seine Spur im Wasser ist ruhig wie in OpenFront. Tippe selbst aufs Ufer gegenüber, um ein Boot zu schicken.',
      map: { w: 320, h: 200, seed: 904, shapes: [circ(75, 100, 58), circ(245, 100, 58)] },
      me: { x: 75, y: 100, r: 62, troops: 80000, gold: 300000 },
      foes: [{ bot: 1, x: 235, y: 75, r: 10 }, { bot: 1, x: 255, y: 125, r: 10 }],
      allow: ALL, quest: none,
      loop: [1, 6, function (Q, k) { Q.boat(Q.me, 195 + (k % 3) * 4, 70 + (k * 23) % 60, 4000); }]
    },
    {
      n: 105, date: '23.11.2026', title: 'Zerstörer und Schlachtschiff',
      text: 'Es gibt zwei Kriegsschiffe: den schnellen Zerstörer und das langsame Schlachtschiff mit grosser Reichweite, das auch an Land schiesst. Tippe ein Schiff an: wählen, zurückrufen oder im Hafen lagern. Schiffe kosten Unterhalt.',
      map: Object.assign({ seed: 905 }, STRAIT),
      me: { x: 150, y: 180, box: [0, 150, 300, 200], troops: 60000, gold: 3000000, build: [[UT.PORT, 80, 156], [UT.PORT, 220, 156]] },
      foes: [{ name: 'Quellmark', x: 150, y: 20, box: [0, 0, 300, 50], troops: 80000 }],
      allow: ALL, quest: none,
      events: [[0, function (Q) { Q.ship(Q.me, 100, 120, 1); Q.ship(Q.me, 200, 120, 0); }]],
      loop: [3, 30, function (Q) { if (Q.ships(Q.foe[0]) < 2) Q.ship(Q.foe[0], 150, 75, 0); }],
      tips: [{ text: 'Tippe auf ein Schiff.', pins: function (Q) { return Q.units(Q.me, UT.WARSHIP, 2); } }]
    },
    {
      n: 106, date: '23.11.2026', title: 'Handel in drei Klassen',
      text: 'Je höher ein Hafen ausgebaut ist, desto grössere Handelsschiffe schickt er: kleine Frachter für kurze Wege, Containerschiffe für weite Strecken, mit mehr Gold.',
      map: { w: 300, h: 200, seed: 906, rough: 4, shapes: [rect(0, 0, 95, 200), rect(205, 0, 300, 200)] },
      me: { x: 40, y: 100, box: [0, 0, 100, 200], troops: 60000, gold: 500000, build: [[UT.PORT, 95, 45, 1], [UT.PORT, 95, 155, 3]] },
      foes: [{ name: 'Ostmark', x: 260, y: 100, box: [200, 0, 300, 200], troops: 60000, build: [[UT.PORT, 205, 40, 3], [UT.PORT, 205, 100, 2], [UT.PORT, 205, 160, 3]] }],
      allow: ALL, quest: none,
      tips: [{ text: '', pins: function (Q) { return Q.units(Q.me, UT.PORT, 2); } }]
    },
    {
      n: 107, date: '23.11.2026', title: 'Grüne Schienen-Vorschau',
      text: 'Wählst du eine Fabrik oder Stadt zum Bauen, zeigt eine grüne Linie, wo die Schienen hinkommen. Das Land hat jetzt die Farben wie in OpenFront.',
      map: { w: 300, h: 200, seed: 907, shapes: [circ(150, 100, 95), rect(40, 30, 260, 170)] },
      me: { x: 150, y: 100, box: [0, 0, 300, 200], troops: 60000, gold: 2000000,
        build: [[UT.FACTORY, 150, 100], [UT.CITY, 115, 80], [UT.CITY, 185, 80], [UT.CITY, 140, 135]] },
      foes: [], allow: ALL, quest: none,
      tips: [{ text: 'Fabrik wählen, dann über die Karte fahren.', el: hot(UT.FACTORY) }]
    },
    {
      n: 108, date: '23.11.2026', title: 'Kampf wie OpenFront',
      text: 'Ein Angriff auf der ganzen Front rechnet jetzt genau wie OpenFront. Das Gelände zählt: Durch das Gebirge in der Mitte geht der Angriff langsamer und kostet mehr.',
      map: { w: 300, h: 200, seed: 908, shapes: [circ(150, 100, 92), rect(45, 30, 255, 170), circ(150, 70, 22, 3), circ(150, 135, 16, 2)] },
      me: { x: 60, y: 100, box: [0, 0, 125, 200], troops: 120000, gold: 300000 },
      foes: [{ name: 'Grauwald', x: 240, y: 100, box: [125, 0, 300, 200], troops: 60000 }],
      allow: ALL, quest: none,
      loop: [6, 20, function (Q) { Q.push(Q.me, Q.foe[0], 0.35, 220, 100); }]
    },
    {
      n: 109, date: '23.11.2026', title: 'Nationen schlagen nicht sofort zurück',
      text: 'Greifst du eine Nation an, wirft sie nicht mehr sofort alle Truppen zurück. Sie wehrt sich, aber du hast Zeit zu reagieren. Greif selbst an: Linksklick auf ihr Land.',
      map: { w: 300, h: 200, seed: 909, shapes: [circ(150, 100, 92), rect(45, 30, 255, 170)] },
      me: { x: 60, y: 100, box: [0, 0, 150, 200], troops: 90000, gold: 300000 },
      foes: [{ name: 'Selvia', x: 240, y: 100, box: [150, 0, 300, 200], troops: 90000, ai: 1 }],
      allow: ALL, quest: none,
      loop: [6, 30, function (Q) { Q.push(Q.me, Q.foe[0], 0.25, 200, 100); }]
    },
    {
      n: 110, date: '20.11.2026', title: 'Bots wachsen in Armen',
      text: 'Bots breiten sich am Anfang schneller aus und wachsen in Armen statt als runder Fleck. Wer einen Bot erobert, bekommt 20 % weniger Gold als früher.',
      map: { w: 300, h: 200, seed: 910, shapes: [circ(150, 100, 95), rect(40, 25, 260, 175)] },
      me: { x: 50, y: 100, r: 10, troops: 30000, gold: 0 },
      foes: [{ bot: 1, x: 130, y: 60, r: 2 }, { bot: 1, x: 200, y: 70, r: 2 }, { bot: 1, x: 160, y: 140, r: 2 }, { bot: 1, x: 235, y: 130, r: 2 }, { bot: 1, x: 100, y: 145, r: 2 }],
      allow: ALL, quest: none
    },
    {
      n: 111, date: '19.11.2026', title: 'MIRV',
      text: 'Die MIRV teilt sich in viele Sprengköpfe. Wie viele, hängt von der Grösse des Ziels ab. Wer getroffen wird, verliert weniger Truppen als früher.',
      map: { w: 320, h: 200, seed: 911, shapes: [circ(70, 100, 55), circ(225, 100, 85)] },
      me: { x: 70, y: 100, r: 60, troops: 60000, gold: 0, build: [[UT.SILO, 70, 90], [UT.SILO, 60, 115]] },
      foes: [{ name: 'Kaldor', x: 225, y: 100, r: 90, troops: 200000, build: [[UT.CITY, 210, 80], [UT.CITY, 245, 120], [UT.CITY, 230, 70]] }],
      allow: ALL, quest: none,
      loop: [6, 32, function (Q) { Q.fire(Q.me, UT.MIRV, 225, 100); }]
    },
    {
      n: 113, date: '17.11.2026', title: 'Boot auf feindliche Inseln',
      text: 'Ein Tipp auf eine Insel des Gegners schickt sofort ein Boot hin, auch während du an Land angreifst.',
      map: { w: 320, h: 200, seed: 913, shapes: [circ(110, 100, 75), circ(255, 50, 22), circ(265, 150, 22), circ(215, 100, 14)] },
      me: { x: 110, y: 100, r: 80, troops: 90000, gold: 300000 },
      foes: [{ bot: 1, x: 255, y: 50, r: 24 }, { bot: 1, x: 265, y: 150, r: 24 }, { bot: 1, x: 215, y: 100, r: 16 }],
      allow: ALL, quest: none,
      tips: [{ text: 'Tippe auf eine Insel.', pins: function (Q) { return Q.realms(G.PT.BOT, 3); } }]
    }
  ];
  for (const L of G.NEUES) { L.show = true; L.name = L.title; }
})(globalThis.G = globalThis.G || {});
