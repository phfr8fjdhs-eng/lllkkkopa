// The pixel style on the map (only «Langes Spiel», `PIXEL = !!game.lang`; doku/stil.md).
//
// src/06c_pixel.js to 06e_pixfx.js build the pictures as pixel buffers; this file turns them into
// canvases and puts them on the screen:
//  - every picture is built once, on first use, and kept in 3 sizes: 1/1, 1/2, 1/4 (halved by
//    the most common colour of each 2 × 2 block, the outline drawn anew);
//  - for each size a canvas per player colour (and one mirrored, for ships going left);
//  - drawn at whole device pixels only (no smoothing): from the wanted size the nearest prepared
//    size times a whole number.
// Nothing here changes the game.
(function () {
  'use strict';
  const G = globalThis.G, X = G.Pixel, A = G.PixArt, F = G.PixFx;
  const D = G.PixDraw = { ships: null, built: 0, fixed: null };
  // Zoom levels (LOD), the only place for these numbers (doku/stil.md, «Zoom-Stufen»). `zz` is the
  // zoom in OpenFront's tiles (src/06_view.js). Below `modelOut` the map shows the signs of the
  // plain game (buildings and ships), above `modelIn` the pixel models; between the two the view
  // keeps what it has (hysteresis), so a zoom held near the edge does not flicker. A change fades
  // over `fadeMs`. Building a picture the first time costs (on a phone up to some 40 ms for a large
  // one): at most `buildMs` of that per frame, the rest in the next frames (a dot in the owner's
  // colour stands there until then), so the first zoom into a late game does not stall.
  G.PIXLOD = { modelIn: 2.4, modelOut: 2.0, fadeMs: 250, buildMs: 6 };
  const OUT = X.C('#16273b'), OUTW = X.C('#2e2118');

  // ---------------------------------------------------------------- pictures, once
  const PIX = new Map();
  function pix(key, make) {
    let p = PIX.get(key);
    if (!p) { p = make(); PIX.set(key, p); D.built++; }
    return p;
  }
  D.pix = pix;
  // the time spent this frame on new pictures and their canvases (G.PIXLOD.buildMs); D.frame()
  // at the start of each frame. `perf` only in the page (the view), never in the simulation.
  let spent = 0;
  const perf = typeof performance !== 'undefined' ? performance : { now: function () { return 0; } };
  D.frame = function () { spent = 0; };
  function over() { return spent >= G.PIXLOD.buildMs; }
  // like pix, but with `soon` (the map) null when this frame's time for new pictures is used up;
  // the build bar, the menus and the test page always get their picture
  function pixSoon(key, make, soon) {
    const p = PIX.get(key);
    if (p) return p;
    if (soon && over()) return null;
    const t0 = perf.now(), q = pix(key, make);
    spent += perf.now() - t0;
    return q;
  }
  // the eight ships of the sheet arrive when the image has loaded (a moment after the page)
  if (typeof document !== 'undefined') X.loadShips(function (s) { s.war4 = F.war4(s.war0); D.ships = s; });

  // Half size: the most common colour of each 2 × 2 block (outline colours only when nothing
  // else is there), a block with fewer than 2 pixels stays empty; then the outline anew.
  function half(p) {
    const w = Math.ceil(p.w / 2), h = Math.ceil(p.h / 2), q = new X.Pix(w, h), d = p.d;
    const c = [0, 0, 0, 0], n = [0, 0, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let k = 0, opaque = 0;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const xx = 2 * x + i, yy = 2 * y + j;
        if (xx >= p.w || yy >= p.h) continue;
        const v = d[yy * p.w + xx];
        if (!v) continue;
        opaque++;
        if (v === OUT || v === OUTW) continue;
        let m = 0;
        while (m < k && c[m] !== v) m++;
        if (m === k) { c[k] = v; n[k] = 0; k++; }
        n[m]++;
      }
      if (opaque < 2) continue;
      let best = 0;
      for (let m = 1; m < k; m++) if (n[m] > n[best]) best = m;
      q.d[y * w + x] = k ? c[best] : OUT;
    }
    // outline: transparent pixels next to the picture (see-through ones, smoke and shadow, get none)
    const add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (q.d[y * w + x]) continue;
      const nb = (xx, yy) => { if (xx < 0 || yy < 0 || xx >= w || yy >= h) return false; const v = q.d[yy * w + xx]; return v && (v >>> 24) === 255 && v !== OUT && v !== OUTW; };
      if (nb(x - 1, y) || nb(x + 1, y) || nb(x, y - 1) || nb(x, y + 1)) add.push(y * w + x);
    }
    for (const i of add) q.d[i] = OUT;
    q.ax = (p.ax || 0) / 2; q.ay = (p.ay || 0) / 2;
    if (p.cx !== undefined) { q.cx = p.cx / 2; q.cy = p.cy / 2; }
    q.smoke = p.smoke && p.smoke.map((s) => [s[0] / 2, s[1] / 2]);
    return q;
  }
  // The three sizes of a picture.
  function sizes(p) { return p.lv || (p.lv = [p, half(p), null]); }
  function level(p, lv) {
    const L = sizes(p);
    if (lv === 2 && !L[2]) L[2] = half(L[1]);
    return L[lv];
  }
  // Canvas of one size in one colour, mirrored or not; kept on the picture, by player id.
  function canvasOf(q, owner, mirror) {
    const m = q.cvs || (q.cvs = new Map()), key = (owner ? owner.id + 1 : 0) * 2 + (mirror ? 1 : 0);
    let cv = m.get(key);
    if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = q.w; cv.height = q.h;
    const cx = cv.getContext('2d'), im = cx.createImageData(q.w, q.h);
    const px = X.colorize(q, owner ? [owner.r, owner.g, owner.b] : null);
    if (mirror) { const w = q.w; for (let y = 0; y < q.h; y++) { const r = px.subarray(y * w, y * w + w); r.reverse(); } }
    new Uint32Array(im.data.buffer).set(px);
    cx.putImageData(im, 0, 0);
    m.set(key, cv);
    return cv;
  }

  // ---------------------------------------------------------------- scale
  // u: screen pixels (CSS) per art pixel. From it and the device's pixel ratio the prepared size
  // and the whole number it is drawn at: 1/1 × n from 0.75 device pixels per art pixel up, 1/2
  // from 0.375, 1/4 below.
  const PICK = { lv: 0, n: 1 };
  function pick(u, dpr) {
    const d = u * dpr;
    if (d >= 0.75) { PICK.lv = 0; PICK.n = Math.max(1, D.fixed && D.fixed.free ? d : Math.round(d)); }   // (17.12.2026: while the zoom glides, the landscape's own scale, see View.draw)
    else if (d >= 0.375) { PICK.lv = 1; PICK.n = 1; }
    else { PICK.lv = 2; PICK.n = 1; }
    return PICK;
  }
  D.pick = pick;
  // Draw picture p with its anchor at (x, y) (CSS pixels), u CSS pixels per art pixel.
  // Returns the drawn size in CSS pixels (width; D.lastH the height, D.lastTop the top edge,
  // D.lastN CSS pixels per art pixel of the full size, D.lastLv the prepared size used: 0 = 1/1).
  // down: that many prepared sizes smaller at the same pixel size (round 3: trains to the scale of the houses)
  D.blit = function (ctx, p, owner, x, y, u, dpr, mirror, far, down) {
    const k = pick(u, dpr), lv = far ? 2 : Math.min(2, k.lv + (down || 0)), n = far ? 1 : k.n, q = level(p, lv), cv = canvasOf(q, owner, mirror);
    const ax = mirror ? q.w - q.ax : q.ax;
    const X0 = Math.round(x * dpr - ax * n), Y0 = Math.round(y * dpr - q.ay * n);
    const w = q.w * n / dpr, h = q.h * n / dpr;
    ctx.drawImage(cv, X0 / dpr, Y0 / dpr, w, h);
    D.lastH = h; D.lastTop = Y0 / dpr; D.lastX = X0 / dpr; D.lastN = n / dpr * (1 << lv); D.lastLv = lv;
    return w;
  };

  // The picture at twice its size with the stairs of its art pixels turned into slopes (Scale2x, the same rule as
  // the landscape's shader in src/06j_pixworld.js), made once per picture and colour; null while this frame's
  // time for making pictures is used up (then the plain one is drawn).
  const SM0 = typeof location !== 'undefined' && /[?&]glatt=0/.test(location.search);
  function smoothOf(q, key, cv) {
    if (SM0) return null;
    const m = q.sms || (q.sms = new Map()); let s = m.get(key);
    if (s) return s;
    if (over()) return null;
    const t0 = perf.now(), w = cv.width, h = cv.height, a = new Uint32Array(cv.getContext('2d').getImageData(0, 0, w, h).data.buffer), out = new ImageData(2 * w, 2 * h), o = new Uint32Array(out.data.buffer);
    const eq = function (x, y) { return x === y || Math.abs((x & 255) - (y & 255)) + Math.abs((x >> 8 & 255) - (y >> 8 & 255)) + Math.abs((x >> 16 & 255) - (y >> 16 & 255)) + Math.abs((x >>> 24) - (y >>> 24)) < 23; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, P = a[i], L = x ? a[i - 1] : 0, R2 = x < w - 1 ? a[i + 1] : 0, U = y ? a[i - w] : 0, D2 = y < h - 1 ? a[i + w] : 0, j = 4 * y * w + 2 * x;
      const lr = !eq(L, R2) && !eq(U, D2);
      o[j] = lr && eq(L, U) ? L : P; o[j + 1] = lr && eq(R2, U) ? R2 : P; o[j + 2 * w] = lr && eq(L, D2) ? L : P; o[j + 2 * w + 1] = lr && eq(R2, D2) ? R2 : P;
    }
    s = document.createElement('canvas'); s.width = 2 * w; s.height = 2 * h; s.getContext('2d').putImageData(out, 0, 0);
    m.set(key, s); spent += perf.now() - t0;
    return s;
  }

  // Draw picture p as large as fits: at most wMax CSS pixels wide and at most uMax CSS pixels per
  // art pixel (its natural size), from the prepared sizes times a whole number. anchor: 'plate'
  // (the middle of a building's base plate), 'mid' (the middle of the picture) or its own anchor.
  // Returns the drawn width, or 0 when not even the quarter size fits (the caller draws a dot).
  // Also 0 for a picture not built yet (null, see pixSoon) or one whose size or colour would be
  // made new while this frame's time for that is used up.
  D.blitFit = function (ctx, p, owner, x, y, wMax, uMax, dpr, mirror, anchor) {
    if (!p) return 0;
    let lv = -1, n = 0, best = 0;
    const t0 = perf.now();
    // with the landscape (src/06j_pixworld.js): the stage and the whole number of the map, for all
    if (D.fixed) {
      if (D.fixed.lv > 0 && !(p.lv && p.lv[D.fixed.lv]) && over()) return 0;
      lv = D.fixed.lv; n = D.fixed.n;
    } else for (let l = 0; l < 3; l++) {
      // a ship ('mid') may lie in any direction: its longer side counts, a building its width
      if (l && !(p.lv && p.lv[l]) && over()) break;
      const q = level(p, l), side = anchor === 'mid' ? Math.max(q.w, q.h) : q.w;
      const k = Math.min(8, Math.floor(wMax * dpr / side), Math.floor(uMax * dpr * (1 << l) + 1e-6));
      if (k >= 1 && side * k > best) { best = side * k; lv = l; n = k; }
    }
    if (lv < 0) { spent += perf.now() - t0; return 0; }
    const q = level(p, lv), key = (owner ? owner.id + 1 : 0) * 2 + (mirror ? 1 : 0);
    if (!(q.cvs && q.cvs.has(key)) && over()) { spent += perf.now() - t0; return 0; }
    const cv = canvasOf(q, owner, mirror);
    spent += perf.now() - t0;
    let ax, ay;
    if (anchor === 'plate') { if (q.cx !== undefined) { ax = q.cx; ay = q.cy; } else { ax = q.w / 2; ay = q.ay - q.w * (G.PIX_VIEW.grid ? 0.5 : G.PIX_VIEW.gy / 4); } }   // middle of the plate's diamond
    else if (anchor === 'mid') { ax = q.w / 2; ay = q.h / 2; }
    else { ax = mirror ? q.w - q.ax : q.ax; ay = q.ay; }
    let X0 = Math.round(x * dpr - ax * n), Y0 = Math.round(y * dpr - ay * n);
    // (review 6.3: buildings sat half an art pixel off the landscape's grid) on the grid of the map's art
    // pixels (a ship, 'mid', moves freely)
    if (D.fixed && D.fixed.ox !== undefined && anchor !== 'mid') { const fo = D.fixed; X0 = fo.ox + Math.round((X0 - fo.ox) / n) * n; Y0 = fo.oy + Math.round((Y0 - fo.oy) / n) * n; }
    const w = q.w * n / dpr, h = q.h * n / dpr;
    const sm = G.Rework && G.Rework.on && n >= 2 ? smoothOf(q, key, cv) : null;   // 25.12.2026: drawn larger, without the stairs, as the landscape
    if (sm) ctx.imageSmoothingEnabled = true;
    ctx.drawImage(sm || cv, X0 / dpr, Y0 / dpr, w, h);
    if (sm) ctx.imageSmoothingEnabled = false;
    D.lastH = h; D.lastTop = Y0 / dpr; D.lastX = X0 / dpr; D.lastN = n / dpr * (1 << lv); D.lastLv = lv;
    return w;
  };

  // ---------------------------------------------------------------- what to draw for a unit
  const UT = G.UT;
  // the kind of picture for a building, by type and class (null: not in the pixel style yet)
  D.kindOf = function (u) {
    switch (u.type) {
      case UT.CITY: return 'city';
      case UT.FACTORY: return 'factory';
      case UT.PORT: return 'port';
      case UT.DEFENSE: return 'defense';
      case UT.SAM: return u.cls === 2 ? 'radar' : u.cls === 1 ? 'sam1' : 'sam0';
      case UT.SILO: return u.cls === 1 ? 'airfield' : 'silo';
      case UT.CLOAK: return 'cloak';
    }
    return null;
  };
  // The picture of a building: kind, stage of its level, the turning dish's frame, lit windows.
  const SK = ['', '', '', '', ''];
  // Pictures drawn by hand (src/assets/sprites/<kind>_<A–E>.png, doku/stil.md «Grafiken von Hand»):
  // loaded once when the page starts; the three magenta tones are the player colour, the tile of
  // the building lies in the middle of the picture's foot (cx = w / 2, cy = h − w / 2).
  D.hand = new Map();
  const MAG = { 'ff00ff': X.PC1, 'c000c0': X.PC2, '800080': X.PC3 };
  if (typeof document !== 'undefined' && G.PIX_SPRITES) for (const name in G.PIX_SPRITES) {
    const img = new Image();
    img.onload = function () {
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
      const d = cx.getImageData(0, 0, img.width, img.height).data, p = new X.Pix(img.width, img.height);
      for (let i = 0; i < img.width * img.height; i++) {
        const a = d[4 * i + 3];
        if (!a) continue;
        const h = ((d[4 * i] << 16) | (d[4 * i + 1] << 8) | d[4 * i + 2]).toString(16).padStart(6, '0');
        p.d[i] = MAG[h] || X.pack(d[4 * i], d[4 * i + 1], d[4 * i + 2], a);
      }
      if (name.indexOf('schiff_') === 0) { p.cx = img.width / 2; p.cy = img.height / 2; p.ax = p.cx; p.ay = p.cy; }   // a ship: its middle
      else { p.cx = img.width / 2; p.cy = img.height - img.width / 2; p.ax = p.cx; p.ay = img.height; }
      D.hand.set(name, p);
    };
    img.src = G.PIX_SPRITES[name];
  }
  // near: the game's zoom (2 device pixels or more per art pixel, round 10): the town with its cars
  // and bikes; further out without them, so they are neither worked out nor kept before
  // typ, wet (round «Stadt-Typen», a modern town): its type (G.pixCityType; −1 not known yet: no picture)
  // and the water round it (G.PixWorld.cityWet; its id in the key: a town at the water has a picture of its own)
  D.building = function (kind, lvl, built, frame, soon, dirs, skip, near, typ, wet) {
    const st = A.stageOf(kind, lvl), med = !!(G.PIX_STYLE && G.PIX_STYLE.era === 'mittelalter');
    // round 10, block 1 (point 4): a modern town has no lit windows, so no second picture either
    if (kind === 'city' && !med) frame = 0;
    // round 5: a modern town grows along the rails leaving it (G.PixMap.plan): its picture by those
    // directions, without the houses that would stand on a river (skip, G.PixWorld.placeOf)
    // (round 11, block 3: and its variant for the place, dirs 0..3, G.pixCityVar)
    const cs = st + 8 * ((dirs || 0) & 7);
    if (built && kind === 'city' && !med) {
      if (typ < 0) return null;
      return pixSoon('city' + cs + (skip ? 's' + skip.join('.') : '') + (near ? 'v' : '') + 't' + (typ | 0) + (wet ? 'w' + wet.id : ''), () => A.city(cs, 0, skip, !!near, typ | 0, wet || null), soon);   // (round 10: by its stage alone)
    }
    if (built && D.hand.size) { const h = D.hand.get(kind + '_' + 'ABCDE'[st]); if (h) return h; }
    if (!built) return pixSoon(kind + '/bau', () => A.building(kind, 0, { build: true }), soon);
    const turn = (kind === 'radar' || (kind === 'sam0' && st >= 2)) ? frame & 3 : 0;
    const key = kind + st + (turn ? '/' + turn : '') + (kind === 'city' && st === 4 && (frame & 4) ? '*' : '');
    return pixSoon(key, () => (kind === 'city' && st === 4 && (frame & 4)) ? A.city(4, 1) : A[kind](st, turn), soon);
  };
  void SK;
  // round «Stadt-Typen» (review: single frames up to 117 ms when a town grows at CPU 4×): a town's picture
  // costs 1 to 4 ms once its code is warm, many times that the first time (the JIT, cold paths). So the
  // page builds a few town pictures of each type, kept nowhere, in idle moments after it loads: the first
  // town the player founds or grows then finds warm code. Page only, no effect on the game.
  if (typeof requestIdleCallback === 'function' && typeof document !== 'undefined') {
    const WARM = [[1, 0], [3, 1], [3, 2], [5, 0], [5, 1], [5, 2], [2, 2], [2, 1], [4, 0]];
    let wk = 0;
    const warm = function () {
      if (wk >= WARM.length) return;
      if (G.PIX_STYLE && G.PIX_STYLE.era !== 'mittelalter') { const w = WARM[wk]; try { A.city(w[0], 0, null, false, w[1], null); } catch (e) { wk = WARM.length; return; } }
      wk++;
      requestIdleCallback(warm, { timeout: 4000 });
    };
    setTimeout(function () { requestIdleCallback(warm, { timeout: 4000 }); }, 1500);
  }
  // A ship's picture: the sheet's (merchant, warship) or ours (troop boat), null until the sheet is there.
  // A ship's picture, seen from above, for one of 8 directions (src/06i_pixships.js, 29.11.2026;
  // before the cut out ships of the reference, at one slant, mirrored by the heading)
  D.ship = function (type, cls, dir, soon) {
    const kind = type === UT.TRANSPORT ? 'boat' : (type === UT.TRADE ? 'trade' : 'war') + (cls || 0), d = dir || 0;
    // a ship drawn by hand: src/assets/sprites/schiff_<kind>_<direction 0–7>.png (doku/stil.md), the ship in the middle of the picture
    if (D.hand.size) { const h = D.hand.get('schiff_' + kind + '_' + d); if (h) return h; }
    return pixSoon('ship' + kind + d, () => G.PixShips.ship(kind, d), soon);
  };
  D.mine = function () { return pix('mine', F.mine); };
  D.target = function () { return pix('target', F.target); };
  D.shell = function () { return pix('shell', F.shell); };
  D.plane = function (type, dir) {
    const kind = type === UT.BOMBER ? 'bomber' : type === UT.STEALTH ? 'stealth' : type === UT.FIGHTER ? 'fighter' : 'recon';
    return pix('plane' + kind + dir, () => F.plane(kind, dir));
  };
  // a railway car ('loco', 0, 1, 2) running 'h' (right), 'l' (left), 'd' (down) or 'u' (up)
  D.car = function (k, dir) { return pix('car' + k + dir, () => F.car(k, dir)); };
  D.boom = function (big, f) { return pix('boom' + (big ? 40 : 16) + '/' + f, () => F.explosion(big ? 40 : 16)[f]); };
  D.splash = function (f) { return pix('splash' + f, () => F.splash()[f]); };
  D.coin = function () { return pix('coin', () => F.gold('')); };
  // A picture as an <img> for the build bar, the build menu and the building card: the largest
  // prepared size times a whole number that fits in maxW × maxH CSS pixels, crisp on the device.
  D.iconImg = function (p, owner, maxW, maxH) {
    const dpr = (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1;
    const key = (owner ? owner.id + 1 : 0) + '|' + maxW + 'x' + maxH + '|' + dpr;
    const m = p.icons || (p.icons = new Map());
    let html = m.get(key);
    if (html) return html;
    let q = level(p, 2), n = 1;
    search: for (let lv = 0; lv < 3; lv++) {
      const c = level(p, lv);
      for (let k = 4; k >= 1; k--) if (c.w * k <= maxW * dpr && c.h * k <= maxH * dpr) { q = c; n = k; break search; }
    }
    const src = canvasOf(q, owner, false), cv = document.createElement('canvas');
    cv.width = q.w * n; cv.height = q.h * n;
    const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(src, 0, 0, cv.width, cv.height);
    html = '<img class="pxi" alt="" src="' + cv.toDataURL() + '" width="' + (cv.width / dpr) + '" height="' + (cv.height / dpr) + '">';
    m.set(key, html);
    return html;
  };
  // 8 directions from an angle (screen, y down): 0 east, clockwise
  D.dir8 = function (a) { return ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; };
})();
