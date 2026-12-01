// The landscape of the pixel version (plan «Songs of Conquest», doku/pixel-auftrag.md, doku/stil.md
// «Stilregeln»): the map picture of src/06h_pixmap.js on the whole map, in tiles, at the same art
// pixel as the buildings, ships and trees (G.PIX_STYLE). Only on the pixel page (PIX_PAGE in
// tools/build.py), only drawing: nothing here touches the game.
//
//  - The map has K = G.pixK(structDist) art pixels per tile. Near (stage 0) the picture has all
//    K, middle (1) K / 2, far (2) K / 4; further out (overview, stages 3 and up) K / 8, K / 16 ...
//    The buildings use their prepared sizes 1/1, 1/2, 1/4 at the same stage (G.PIXLOD and the
//    stages in one place: PW.stage), so a fine town never stands on a coarse map.
//  - The camera snaps to whole numbers of device pixels per art pixel (PW.snap): 1×, 2×, 3× ...
//    The pixels stay sharp and of one size.
//  - Tiles of 64 × 64 tiles of the game (overview: 128, 256 ...), worked out in a worker of their
//    own (or here, at most G.PIX_STYLE.budgetMs per frame), kept up to G.PIX_STYLE.cacheMB; the
//    longest unseen go first. Until a tile is there, a coarser one stands in (scaled), or the
//    plain map. A tile is worked out again when a building in or near it comes or goes.
//  - Over the landscape: the realms as a light tint (G.PIX_STYLE.tint), only on the land, and
//    their borders, G.PIX_STYLE.border art pixels wide, strong in the owner's colour.
(function (G) {
  'use strict';
  const S = G.PIX_STYLE, PM = G.PixMap;
  const PW = G.PixWorld = { stats: { jobs: 0, ms: 0, tiles: 0, bytes: 0 } };
  const perf = typeof performance !== 'undefined' ? performance : { now: function () { return 0; } };

  // ---------------------------------------------------------------- scale and stages
  PW.K = function (g) { return G.pixK(g.R.structDist); };
  // fields per tile and art pixels per field of a stage
  const fieldsOf = function (lv) { return S.tile << Math.max(0, lv - 2); };
  const kOf = function (K, lv) { return K / (1 << lv); };
  // the stage for a zoom: device pixels per art pixel of the full size
  PW.stage = function (K, z, dpr) {
    const d = z * dpr / K;
    if (d >= 1 - 1e-6) return 0;
    let lv = 1;
    while (lv < 7 && d * (1 << lv) < 1 - 1e-6) lv++;
    return lv;
  };
  // The zooms the camera may stand at: n device pixels per art pixel at stage 0, 1, 2; below that
  // free (the overview is drawn smoothed). Snap to the nearest (in steps of the logarithm).
  PW.snap = function (K, z, dpr, zMax) {
    const lo = K / 4 / dpr;
    if (z <= lo) return z;
    let best = lo, bd = Math.abs(Math.log(z / lo));
    for (let lv = 0; lv < 3; lv++) {
      const k = kOf(K, lv);
      for (let n = 1; n * k / dpr <= zMax + 1e-9 && (lv === 0 || n === 1); n++) {   // the middle and far stage only at 1 device pixel per art pixel
        const c = n * k / dpr, dd = Math.abs(Math.log(z / c));
        if (dd < bd - 1e-9) { bd = dd; best = c; }
      }
    }
    return best;
  };
  PW.zMax = function (K, dpr) { return 4 * K / dpr; };

  // ---------------------------------------------------------------- the source of the map pictures
  // one Source per map (the derived layers per block are kept in it)
  let SRC = null, SRCMAP = null;
  function source(map) {
    if (SRCMAP !== map) { SRC = new PM.Source(map); SRCMAP = map; }
    return SRC;
  }

  // ---------------------------------------------------------------- the cache
  // key: stage, tile x, tile y. A tile: { lv, tx, ty, cv (canvas), mask (canvas: alpha on land),
  // sig (the buildings it was made with), seen (last frame), bytes }
  const CACHE = new Map(), QUEUE = [];
  PW.cache = CACHE; PW.queue = QUEUE;   // for the tests
  let FRAME = 0, BYTES = 0, GAME = null;
  const keyOf = function (lv, tx, ty) { return (lv * 4096 + ty) * 4096 + tx; };
  PW.clear = function () { CACHE.clear(); QUEUE.length = 0; BYTES = 0; TINT.clear(); };
  function evict() {
    const max = S.cacheMB * 1048576;
    if (BYTES <= max) return;
    const all = [...CACHE.values()].filter(function (t) { return t.cv && t.seen < FRAME; }).sort(function (a, b) { return a.seen - b.seen; });
    for (const t of all) {
      if (BYTES <= max * 0.9) break;
      CACHE.delete(keyOf(t.lv, t.tx, t.ty)); BYTES -= t.bytes;
    }
  }

  // ---------------------------------------------------------------- buildings in a tile
  // The ground of a building and its clearing depend on its kind and picture; per tile a list of
  // [x, y, kind, stage] of the buildings in it and in a rim around it, and a signature of that list.
  const KIND = { city: 1, factory: 2, port: 3, defense: 4, sam0: 5, sam1: 5, radar: 5, airfield: 6, silo: 7, cloak: 4 };
  PW.KIND = KIND;
  function structsIn(g, x0, y0, x1, y1, list) {
    list.length = 0;
    const r = g.R.structDist;
    for (const u of g.structAt.values()) {
      if (u.x < x0 - r || u.y < y0 - r || u.x >= x1 + r || u.y >= y1 + r) continue;
      const kind = G.PixDraw.kindOf(u);
      if (!kind) continue;
      list.push(u.x, u.y, KIND[kind] || 1, u.built ? G.PixArt.stage(u.level) : 0);
    }
    return list;
  }
  const LIST = [];
  function sigOf(list) { let s = ''; for (let i = 0; i < list.length; i++) s += list[i] + ','; return s; }

  // ---------------------------------------------------------------- work: one tile
  function make(job) {
    const g = GAME, map = g.map, src = source(map), K = PW.K(g), lv = job.lv, k = kOf(K, lv), F = fieldsOf(lv);
    const fx0 = job.tx * F, fy0 = job.ty * F, fw = Math.min(F, map.W - fx0), fh = Math.min(F, map.H - fy0);
    const ax0 = Math.round(fx0 * k), ay0 = Math.round(fy0 * k), aw = Math.round((fx0 + fw) * k) - ax0, ah = Math.round((fy0 + fh) * k) - ay0;
    const mask = new Uint8Array(aw * ah);
    const px = PM.render(src, ax0, ay0, aw, ah, k, Math.max(0, 2 - lv), null, { structs: job.structs, mask: mask, scale: 1 / (1 << lv), K: K });
    return { px: px, mask: mask, aw: aw, ah: ah };
  }
  function store(job, r) {
    if (typeof document === 'undefined') return;
    const cv = document.createElement('canvas'); cv.width = r.aw; cv.height = r.ah;
    const cx = cv.getContext('2d'), im = cx.createImageData(r.aw, r.ah);
    new Uint32Array(im.data.buffer).set(r.px);
    cx.putImageData(im, 0, 0);
    const mk = document.createElement('canvas'); mk.width = r.aw; mk.height = r.ah;
    const mx = mk.getContext('2d'), mi = mx.createImageData(r.aw, r.ah), md = mi.data;
    for (let i = 0; i < r.mask.length; i++) if (r.mask[i]) md[4 * i + 3] = 255;
    mx.putImageData(mi, 0, 0);
    const key = keyOf(job.lv, job.tx, job.ty), old = CACHE.get(key);
    if (old && old.cv) BYTES -= old.bytes;
    const t = { lv: job.lv, tx: job.tx, ty: job.ty, cv: cv, mask: mk, sig: job.sig, seen: FRAME, bytes: r.aw * r.ah * 8, busy: false };
    CACHE.set(key, t);
    BYTES += t.bytes;
    PW.stats.tiles = CACHE.size; PW.stats.bytes = BYTES;
    evict();
  }
  // one job at a time on the page, as long as this frame's time allows (at least one per frame,
  // so a tile larger than the budget still comes)
  function runInline() {
    const t0 = perf.now();
    let n = 0;
    while (QUEUE.length && (n === 0 || perf.now() - t0 < S.budgetMs)) {
      const job = QUEUE.shift(), t1 = perf.now();
      store(job, make(job));
      PW.stats.jobs++; PW.stats.ms = perf.now() - t1;
      n++;
      if (perf.now() - t0 >= S.budgetMs) break;
    }
  }
  function want(lv, tx, ty, sig, structs, prio) {
    const key = keyOf(lv, tx, ty);
    let t = CACHE.get(key);
    if (t && t.cv && t.sig === sig) { t.seen = FRAME; return t; }
    if (!t) { t = { lv: lv, tx: tx, ty: ty, cv: null, sig: null, seen: FRAME, bytes: 0, busy: false }; CACHE.set(key, t); }
    t.seen = FRAME;
    if (!QUEUE.some(function (j) { return j.key === key && j.sig === sig; })) {
      for (let i = QUEUE.length - 1; i >= 0; i--) if (QUEUE[i].key === key) QUEUE.splice(i, 1);
      QUEUE.push({ key: key, lv: lv, tx: tx, ty: ty, sig: sig, structs: structs.slice(), prio: prio });
    }
    return t.cv ? t : null;   // an older picture of this tile (a building changed) stays until the new one is there
  }

  // ---------------------------------------------------------------- the realms over the land
  // per tile of stage 0 (64 × 64 tiles of the game): a canvas of one pixel per tile with the
  // owner's colour at G.PIX_STYLE.tint (fallout greenish), and the borders as rectangles per owner
  const TINT = new Map();
  PW.mark = function (g, dirty, n) {
    if (!TINT.size) return;
    const W = g.W, F = S.tile;
    for (let i = 0; i < n; i++) {
      const t = dirty[i], x = t % W, y = (t - x) / W, tx = (x / F) | 0, ty = (y / F) | 0;
      const a = TINT.get(ty * 4096 + tx);
      if (a) a.dirty = true;
      // a border tile at the edge of a tile changes the neighbour's border too
      const lx = x - tx * F, ly = y - ty * F;
      if (lx === 0 || ly === 0 || lx === F - 1 || ly === F - 1) for (const k of [ty * 4096 + tx - 1, ty * 4096 + tx + 1, (ty - 1) * 4096 + tx, (ty + 1) * 4096 + tx]) { const b = TINT.get(k); if (b) b.dirty = true; }
    }
  };
  function tintOf(g, tx, ty) {
    const key = ty * 4096 + tx;
    let a = TINT.get(key);
    if (a && !a.dirty) return a;
    const F = S.tile, W = g.W, H = g.H, x0 = tx * F, y0 = ty * F, w = Math.min(F, W - x0), h = Math.min(F, H - y0);
    if (!a) {
      a = { cv: document.createElement('canvas'), paths: new Map(), bands: new Map(), dirty: true };
      a.cv.width = F; a.cv.height = F;
      TINT.set(key, a);
    }
    a.dirty = false;
    const cx = a.cv.getContext('2d'), im = cx.createImageData(F, F), d = new Uint32Array(im.data.buffer);
    const own = g.owner, fall = g.fallout, land = g.map.land, al = Math.round(S.tint * 255) << 24, bw = S.border / PW.K(g);
    a.paths.clear(); a.bands.clear();
    const bb = S.band / PW.K(g);
    const path = function (o, m) {
      let p = m.get(o);
      if (!p) { p = new Path2D(); m.set(o, p); }
      return p;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = x0 + x, gy = y0 + y, t = gy * W + gx, o = own[t];
      if (!o) { if (fall[t]) d[y * F + x] = (0x60 << 24) | (78 << 16) | (214 << 8) | 104; continue; }
      const p = g.players[o];
      d[y * F + x] = (al | (p.b << 16) | (p.g << 8) | p.r) >>> 0;
      // a border toward other land (the coast is the landscape's own edge)
      const L = gx > 0 && land[t - 1] && own[t - 1] !== o, R = gx < W - 1 && land[t + 1] && own[t + 1] !== o;
      const U = gy > 0 && land[t - W] && own[t - W] !== o, D = gy < H - 1 && land[t + W] && own[t + W] !== o;
      if (!(L || R || U || D)) continue;
      const pa = path(o, a.paths), pb = path(o, a.bands);
      if (L) { pa.rect(gx, gy, bw, 1); pb.rect(gx + bw, gy, bb, 1); }
      if (R) { pa.rect(gx + 1 - bw, gy, bw, 1); pb.rect(gx + 1 - bw - bb, gy, bb, 1); }
      if (U) { pa.rect(gx, gy, 1, bw); pb.rect(gx, gy + bw, 1, bb); }
      if (D) { pa.rect(gx, gy + 1 - bw, 1, bw); pb.rect(gx, gy + 1 - bw - bb, 1, bb); }
    }
    cx.putImageData(im, 0, 0);
    return a;
  }

  // ---------------------------------------------------------------- drawing
  let LAYER = null;
  // Draws the landscape, the tint and the borders for the camera (z tiles to device... CSS pixels
  // per tile, ox, oy the screen position of tile 0). Returns false when nothing could be drawn
  // (the plain map stays).
  PW.draw = function (view, ctx, g, z, ox, oy) {
    if (GAME !== g) { PW.clear(); GAME = g; }
    FRAME++;
    const dpr = view.dpr, K = PW.K(g), lv = PW.stage(K, z, dpr), F = fieldsOf(lv), k = kOf(K, lv);
    const cw = view.cw, ch = view.ch, W = g.W, H = g.H;
    // visible tiles of the game, with one tile of the stage around
    const vx0 = Math.max(0, Math.floor(-ox / z)), vy0 = Math.max(0, Math.floor(-oy / z));
    const vx1 = Math.min(W, Math.ceil((cw - ox) / z)), vy1 = Math.min(H, Math.ceil((ch - oy) / z));
    if (vx1 <= vx0 || vy1 <= vy0) return true;
    const tx0 = Math.max(0, Math.floor(vx0 / F) - 1), ty0 = Math.max(0, Math.floor(vy0 / F) - 1);
    const tx1 = Math.min(Math.ceil(W / F) - 1, Math.floor((vx1 - 1) / F) + 1), ty1 = Math.min(Math.ceil(H / F) - 1, Math.floor((vy1 - 1) / F) + 1);
    const cxm = (vx0 + vx1) / 2 / F, cym = (vy0 + vy1) / 2 / F;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = lv > 2;     // the overview is drawn smoothed, the stages near to far pixel for pixel
    const s = z * dpr / k;                    // device pixels per art pixel of this stage (a whole number from stage 0 to 2)
    const OX = Math.round(ox * dpr), OY = Math.round(oy * dpr);
    const drawn = [];
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const sig = lv <= 2 ? sigOf(structsIn(g, tx * F, ty * F, (tx + 1) * F, (ty + 1) * F, LIST)) : '';
      const inView = tx * F < vx1 && (tx + 1) * F > vx0 && ty * F < vy1 && (ty + 1) * F > vy0;
      const prio = (inView ? 0 : 100) + Math.abs(tx + 0.5 - cxm) + Math.abs(ty + 0.5 - cym);
      const t = want(lv, tx, ty, sig, LIST, prio);
      if (!inView) continue;
      if (t) { blitTile(ctx, t, K, s, OX, OY, z * dpr); drawn.push(t); continue; }
      // a coarser stage stands in (its tiles cover this one); else the plain map shows through
      let done = false;
      for (let l2 = lv + 1; l2 <= lv + 4 && !done; l2++) {
        const F2 = fieldsOf(l2), t2 = CACHE.get(keyOf(l2, Math.floor(tx * F / F2), Math.floor(ty * F / F2)));
        if (t2 && t2.cv) {
          t2.seen = FRAME;
          const k2 = kOf(K, l2), x = tx * F, y = ty * F, w = Math.min(F, W - x), h = Math.min(F, H - y);
          const sx = (x - t2.tx * F2) * k2, sy = (y - t2.ty * F2) * k2;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(t2.cv, sx, sy, w * k2, h * k2, OX + x * z * dpr, OY + y * z * dpr, w * z * dpr, h * z * dpr);
          ctx.imageSmoothingEnabled = lv > 2;
          done = true;
        }
      }
      if (!done) { for (let l2 = lv + 1; l2 <= lv + 4; l2++) { const F2 = fieldsOf(l2); want(l2, Math.floor(tx * F / F2), Math.floor(ty * F / F2), l2 <= 2 ? sigOf(structsIn(g, Math.floor(tx * F / F2) * F2, Math.floor(ty * F / F2) * F2, (Math.floor(tx * F / F2) + 1) * F2, (Math.floor(ty * F / F2) + 1) * F2, LIST)) : '', LIST, 50); if (l2 >= 2) break; } }
    }
    QUEUE.sort(function (a, b) { return a.prio - b.prio; });
    runInline();
    // the realms: tint on the land only, then the borders
    if (drawn.length) tint(view, ctx, g, z, OX, OY, dpr, drawn, K, lv);
    ctx.restore();
    return true;
  };
  function blitTile(ctx, t, K, s, OX, OY, zd, mask) {
    const F = fieldsOf(t.lv), x = OX + t.tx * F * zd, y = OY + t.ty * F * zd;
    ctx.drawImage(mask ? t.mask : t.cv, Math.round(x), Math.round(y), Math.round(t.cv.width * s), Math.round(t.cv.height * s));
  }
  function tint(view, ctx, g, z, OX, OY, dpr, drawn, K, lv) {
    const cw = view.cv.width, ch = view.cv.height;
    if (!LAYER) LAYER = document.createElement('canvas');
    if (LAYER.width !== cw || LAYER.height !== ch) { LAYER.width = cw; LAYER.height = ch; }
    const lx = LAYER.getContext('2d'), zd = z * dpr, F0 = S.tile;
    lx.setTransform(1, 0, 0, 1, 0, 0);
    lx.globalCompositeOperation = 'source-over';
    lx.clearRect(0, 0, cw, ch);
    lx.imageSmoothingEnabled = false;
    // the tint per tile of stage 0 under the drawn tiles
    const vx0 = Math.max(0, Math.floor(-OX / zd)), vy0 = Math.max(0, Math.floor(-OY / zd));
    const vx1 = Math.min(g.W, Math.ceil((cw - OX) / zd)), vy1 = Math.min(g.H, Math.ceil((ch - OY) / zd));
    const A = [];
    for (let ty = Math.floor(vy0 / F0); ty * F0 < vy1; ty++) for (let tx = Math.floor(vx0 / F0); tx * F0 < vx1; tx++) {
      const a = tintOf(g, tx, ty);
      A.push(a, tx, ty);
      lx.drawImage(a.cv, Math.round(OX + tx * F0 * zd), Math.round(OY + ty * F0 * zd), Math.round(F0 * zd), Math.round(F0 * zd));
    }
    // only where the landscape is land (the coast is round, the tiles of the game are square)
    lx.globalCompositeOperation = 'destination-in';
    const s = zd / kOf(K, lv);
    for (const t of drawn) blitTile(lx, t, K, s, OX, OY, zd, true);   // the land masks
    lx.globalCompositeOperation = 'source-over';
    ctx.drawImage(LAYER, 0, 0);
    // the borders, in the owner's colour, on whole device pixels (the zoom is snapped)
    if (lv > 2) return;
    ctx.setTransform(zd, 0, 0, zd, OX, OY);
    ctx.globalAlpha = S.bandA;
    for (let i = 0; i < A.length; i += 3) for (const [o, p] of A[i].bands) {
      const pl = g.players[o];
      ctx.fillStyle = 'rgb(' + pl.r + ',' + pl.g + ',' + pl.b + ')';
      ctx.fill(p);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < A.length; i += 3) for (const [o, p] of A[i].paths) {
      const pl = g.players[o];
      ctx.fillStyle = 'rgb(' + pl.r + ',' + pl.g + ',' + pl.b + ')';
      ctx.fill(p);
    }
  }
})(globalThis.G);
