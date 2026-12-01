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
  PW.source = source;
  PW.foot = function (kind, level) { return foot(kind, level); };

  // ---------------------------------------------------------------- the cache
  // key: stage, tile x, tile y. A tile: { lv, tx, ty, cv (canvas), mask (canvas: alpha on land),
  // sig (the buildings it was made with), seen (last frame), bytes }
  const CACHE = new Map(), QUEUE = [];
  PW.cache = CACHE; PW.queue = QUEUE;   // for the tests
  let FRAME = 0, BYTES = 0, GAME = null;
  const keyOf = function (lv, tx, ty) { return (lv * 4096 + ty) * 4096 + tx; };
  PW.clear = function () { CACHE.clear(); QUEUE.length = 0; BYTES = 0; TINT.clear(); TVER = null; TW = 0; BUSY.clear(); GEN++; if (WK) for (const s of WK) s.job = null; };
  function evict() {
    const max = S.cacheMB * 1048576;
    if (BYTES <= max) return;
    const all = [...CACHE.values()].filter(function (t) { return t.cv && t.seen < FRAME; }).sort(function (a, b) { return a.seen - b.seen; });
    for (const t of all) {
      if (BYTES <= max * 0.9) break;
      CACHE.delete(keyOf(t.lv, t.tx, t.ty)); BYTES -= t.bytes;
      if (t.cv && t.cv.close) t.cv.close();   // an ImageBitmap gives its memory back at once
    }
  }

  // ---------------------------------------------------------------- buildings in a tile
  // The ground of a building and its clearing depend on its kind and picture (src/06h_pixmap.js,
  // P.groundR); per tile the list x, y, kind, picture of the buildings in it and in a rim around it
  // (buckets, once per frame), and a signature of that list: a tile is made anew when it changes.
  const KIND = { city: 1, factory: 2, port: 3, defense: 4, sam0: 5, sam1: 5, radar: 5, airfield: 6, silo: 7, cloak: 4 };
  PW.KIND = KIND;
  function sigOf(list) { let s = ''; for (let i = 0; i < list.length; i++) s += list[i] + ','; return s; }

  // ---------------------------------------------------------------- work: one tile
  function make(job) {
    geom(job);
    const mask = new Uint8Array(job.aw * job.ah);
    const px = PM.render(source(GAME.map), job.ax0, job.ay0, job.aw, job.ah, job.k, job.detail, null, { structs: job.structs, mask: mask, scale: job.scale, K: job.K });
    return { px: px, mask: mask, aw: job.aw, ah: job.ah };
  }
  function store(job, r) {
    if (typeof document === 'undefined') return;
    let cv = r.bm;
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = r.aw; cv.height = r.ah;
      const cx = cv.getContext('2d'), im = cx.createImageData(r.aw, r.ah);
      new Uint32Array(im.data.buffer).set(r.px);
      cx.putImageData(im, 0, 0);
    }
    const key = keyOf(job.lv, job.tx, job.ty), old = CACHE.get(key);
    if (old && old.cv) BYTES -= old.bytes;
    const t = { lv: job.lv, tx: job.tx, ty: job.ty, cv: cv, maskA: r.mask, ax0: job.ax0, ay0: job.ay0, sig: job.sig, seen: FRAME, bytes: r.aw * r.ah * 9, busy: false, ov: null, ovVer: null };
    CACHE.set(key, t);
    BYTES += t.bytes;
    PW.stats.tiles = CACHE.size; PW.stats.bytes = BYTES;
    evict();
  }
  // ---------------------------------------------------------------- workers
  // The tiles are worked out in workers of their own (not the game's), so the page never waits:
  // each gets the code of src/06h_pixmap.js (G.PIXMAP_SRC, put in by tools/build.py) and the map
  // once. Without workers (or ?pixworker=0) the page does it itself, G.PIX_STYLE.budgetMs per frame.
  let WK = null, GEN = 0, JOBID = 0;
  const BUSY = new Map();
  function workerMain() {
    let src = null;
    onmessage = function (e) {
      const m = e.data;
      if (m.map) { src = new G.PixMap.Source(m.map); return; }
      const mask = new Uint8Array(m.aw * m.ah);
      const px = G.PixMap.render(src, m.ax0, m.ay0, m.aw, m.ah, m.k, m.detail, null, { structs: m.structs, mask: mask, scale: m.scale, K: m.K });
      // the picture ready to draw (no work for the page), where the browser can
      if (typeof createImageBitmap !== 'undefined' && typeof ImageData !== 'undefined' && m.aw && m.ah) {
        createImageBitmap(new ImageData(new Uint8ClampedArray(px.buffer), m.aw, m.ah)).then(function (bm) {
          postMessage({ id: m.id, gen: m.gen, bm: bm, mask: mask }, [bm, mask.buffer]);
        }, function () { postMessage({ id: m.id, gen: m.gen, px: px, mask: mask }, [px.buffer, mask.buffer]); });
        return;
      }
      postMessage({ id: m.id, gen: m.gen, px: px, mask: mask }, [px.buffer, mask.buffer]);
    };
  }
  function workers() {
    if (WK) return WK;
    WK = [];
    let off = false;
    try { off = /[?&]pixworker=0/.test(location.search); } catch (e) { off = true; }
    if (off || typeof Worker === 'undefined' || typeof Blob === 'undefined' || !G.PIXMAP_SRC) return WK;
    try {
      const pre = 'globalThis.G = ' + JSON.stringify({ CLIMATE: G.CLIMATE, PIX_VIEW: G.PIX_VIEW, PIX_STYLE: G.PIX_STYLE, PIX_PAL: G.PIX_PAL, PIX_PAL_MAP: G.PIX_PAL_MAP }) + ';\n';
      const url = URL.createObjectURL(new Blob([pre + G.PIXMAP_SRC + '\n(' + workerMain.toString() + ')();'], { type: 'text/javascript' }));
      const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2;
      const n = Math.max(1, Math.min(2, cores - 2));
      for (let i = 0; i < n; i++) {
        const w = new Worker(url), slot = { w: w, job: null, map: null };
        w.onmessage = function (e) { done(slot, e.data); };
        w.onerror = function () { slot.dead = true; };
        WK.push(slot);
      }
    } catch (e) { WK = []; }
    return WK;
  }
  // what the map picture reads of a map (a copy goes to each worker)
  function mapMsg(map) {
    const o = { W: map.W, H: map.H, ox: 0, oy: 0, land: map.land, mag: map.mag, rowT: map.rowT };
    for (const k of ['cover', 'feat', 'snow', 'hgt', 'hw', 'hh']) if (map[k] !== undefined) o[k] = map[k];
    return o;
  }
  function done(slot, m) {
    const job = slot.job;
    slot.job = null;
    if (!job || m.gen !== GEN) return;
    BUSY.delete(job.key);
    store(job, { px: m.px, bm: m.bm, mask: m.mask, aw: job.aw, ah: job.ah });
    PW.stats.jobs++; PW.stats.ms = perf.now() - job.t0;
  }
  function geom(job) {
    const g = GAME, map = g.map, K = PW.K(g), lv = job.lv, k = kOf(K, lv), F = fieldsOf(lv);
    const fx0 = job.tx * F, fy0 = job.ty * F, fw = Math.min(F, map.W - fx0), fh = Math.min(F, map.H - fy0);
    job.ax0 = Math.round(fx0 * k); job.ay0 = Math.round(fy0 * k);
    job.aw = Math.round((fx0 + fw) * k) - job.ax0; job.ah = Math.round((fy0 + fh) * k) - job.ay0;
    job.k = k; job.K = K; job.detail = Math.max(0, 2 - lv); job.scale = 1 / (1 << lv);
  }
  function pump() {
    const ws = workers().filter(function (s) { return !s.dead; });
    if (!ws.length) { runInline(); return; }
    for (const slot of ws) {
      if (slot.job || !QUEUE.length) continue;
      if (slot.map !== GAME.map) { slot.w.postMessage({ map: mapMsg(GAME.map) }); slot.map = GAME.map; }
      const job = QUEUE.shift();
      geom(job);
      job.t0 = perf.now(); slot.job = job; BUSY.set(job.key, job);
      slot.w.postMessage({ id: ++JOBID, gen: GEN, ax0: job.ax0, ay0: job.ay0, aw: job.aw, ah: job.ah, k: job.k, K: job.K, detail: job.detail, scale: job.scale, structs: job.structs });
    }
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
    const busy = BUSY.get(key);
    if (busy && busy.sig === sig) return t.cv ? t : null;
    const q = QUEUE.find(function (j) { return j.key === key; });
    if (q && q.sig === sig) { q.prio = Math.min(q.prio, prio); q.frame = FRAME; }
    else {
      if (q) QUEUE.splice(QUEUE.indexOf(q), 1);
      QUEUE.push({ key: key, lv: lv, tx: tx, ty: ty, sig: sig, structs: structs.slice(), prio: prio, frame: FRAME });
    }
    return t.cv ? t : null;   // an older picture of this tile (a building changed) stays until the new one is there
  }

  // ---------------------------------------------------------------- the realms and the fog over the land
  // Round 2: one overlay per landscape tile at its art pixels, worked out anew when the game marks
  // one of its tiles (PW.mark, from View.flush) or the fog changes, at most budgetMs / 3 per frame,
  // the visible ones first (until then the last one stays):
  //  - the realm of each art pixel from the four tiles around it, weighted by distance (so a border
  //    runs straight or round across the tiles, not in their stairs), only on the land;
  //  - its colour light (G.PIX_STYLE.tint), a band inside the border, the border strong where the
  //    player's own realm meets another (S.border art pixels), quieter between two others (1, 55 %);
  //  - the fog («Langes Spiel», View.fogScan): a dark veil over land and water, its edge round and
  //    frayed by a fixed noise, a row of mixed pixels at the rim; never the cells' squares.
  let TVER = null, TW = 0, TH2 = 0;
  PW.mark = function (g, dirty, n) {
    const W = g.W, F = S.tile;
    if (!TVER || TW !== Math.ceil(W / F)) { TW = Math.ceil(W / F); TH2 = Math.ceil(g.H / F); TVER = new Uint32Array(TW * TH2); }
    for (let i = 0; i < n; i++) { const t = dirty[i], x = t % W, y = (t - x) / W; TVER[((y / F) | 0) * TW + ((x / F) | 0)]++; }
  };
  let TBUDGET = 0;
  const TINT = new Map();   // kept for PW.clear
  function verOf(g, t, viewObj) {
    const F = fieldsOf(t.lv), F0 = S.tile, x0 = Math.floor(t.tx * F / F0) - 1, y0 = Math.floor(t.ty * F / F0) - 1, x1 = Math.floor(((t.tx + 1) * F - 1) / F0) + 1, y1 = Math.floor(((t.ty + 1) * F - 1) / F0) + 1;
    let v = 0;
    if (TVER) for (let y = Math.max(0, y0); y <= Math.min(TH2 - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(TW - 1, x1); x++) v = (v * 31 + TVER[y * TW + x]) | 0;
    return v + ':' + (viewObj.fogGrid ? viewObj.fogScanN : 0);
  }
  const OWN = { buf: null };
  function overlay(g, t, K, viewObj, force) {
    const ver = verOf(g, t, viewObj);
    if (t.ovVer === ver) return t.ov;
    if (!force && perf.now() > TBUDGET) return t.ov;   // the last one (or none yet) until a frame has time
    t.ovVer = ver;
    const aw = t.cv.width, ah = t.cv.height, k = kOf(K, t.lv), m = t.maskA, ax0 = t.ax0, ay0 = t.ay0;
    if (!t.ov) { t.ov = document.createElement('canvas'); t.ov.width = aw; t.ov.height = ah; t.ovIm = t.ov.getContext('2d').createImageData(aw, ah); }
    const out = new Uint32Array(t.ovIm.data.buffer), own = g.owner, W = g.W, H = g.H, h = g.human ? g.human.id : -1;
    // 1. the realm of every art pixel, with a rim of B pixels for the borders
    const B = 2, bw2 = aw + 2 * B, bh2 = ah + 2 * B, n2 = bw2 * bh2;
    if (!OWN.buf || OWN.buf.length < n2) OWN.buf = new Int32Array(n2);
    const O = OWN.buf;
    const at = function (x, y) { x = x < 0 ? 0 : x >= W ? W - 1 : x; y = y < 0 ? 0 : y >= H ? H - 1 : y; return own[y * W + x]; };
    for (let y = 0; y < bh2; y++) {
      const fy = (ay0 + y - B + 0.5) / k - 0.5, iy = Math.floor(fy), wy = fy - iy;
      for (let x = 0; x < bw2; x++) {
        const fx = (ax0 + x - B + 0.5) / k - 0.5, ix = Math.floor(fx), wx = fx - ix;
        const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
        let o = a;
        if (!(a === b && a === c && a === d)) {
          // the owner with the most weight of the four (a smooth line between the tile centres)
          const wa = (1 - wx) * (1 - wy), wb = wx * (1 - wy), wc = (1 - wx) * wy, wd = wx * wy;
          let best = -1, bwt = -1;
          for (const cand of [a, b, c, d]) {
            const s2 = (cand === a ? wa : 0) + (cand === b ? wb : 0) + (cand === c ? wc : 0) + (cand === d ? wd : 0);
            if (s2 > bwt + 1e-9 || (Math.abs(s2 - bwt) <= 1e-9 && cand > best)) { bwt = s2; best = cand; }
          }
          o = best;
        }
        O[y * bw2 + x] = o;
      }
    }
    // 2. colour: tint, band, border (only on the land)
    const al = Math.round(S.tint * 255), sc = t.lv ? 1 : 1, bwA = Math.max(1, Math.round(S.border / (1 << t.lv))), bandA = Math.max(1, Math.round(S.band / (1 << t.lv)));
    void sc;
    const P = g.players;
    for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) {
      const i = y * aw + x;
      let col = 0;
      if (m[i] === 1) {
        const j = (y + B) * bw2 + x + B, o = O[j];
        if (o) {
          // the nearest other realm within the border's width (4 directions), and whether it is the player's
          let dist = 99, other = 0;
          for (let r = 1; r <= Math.max(bwA, bandA + bwA) && r <= B + 1 && dist === 99; r++) {
            if (r > B) break;
            const q1 = O[j - r], q2 = O[j + r], q3 = O[j - r * bw2], q4 = O[j + r * bw2];
            if (q1 !== o) { dist = r; other = q1; } else if (q2 !== o) { dist = r; other = q2; } else if (q3 !== o) { dist = r; other = q3; } else if (q4 !== o) { dist = r; other = q4; }
          }
          const p = P[o];
          const mine = o === h || other === h;
          if (dist <= (mine ? bwA : 1)) col = ((mine ? 255 : 140) << 24 | (p.b << 16) | (p.g << 8) | p.r) >>> 0;
          else if (dist <= bwA + bandA && mine) col = (Math.round(S.bandA * 255) << 24 | (p.b << 16) | (p.g << 8) | p.r) >>> 0;
          else col = (al << 24 | (p.b << 16) | (p.g << 8) | p.r) >>> 0;
        }
      }
      out[i] = col;
    }
    // 3. the fog over all of it
    const FG = viewObj.fogGrid;
    if (FG) {
      const CS = G.POST.cell, CW = viewObj.fogCW, CH = Math.ceil(H / CS), fa = 120, fr = 22, fgc = 40, fb = 58;
      for (let y = 0; y < ah; y++) {
        const fy = (ay0 + y + 0.5) / k / CS - 0.5, iy = Math.floor(fy), wy = fy - iy;
        const y0 = iy < 0 ? 0 : iy >= CH ? CH - 1 : iy, y1 = iy + 1 >= CH ? CH - 1 : iy + 1 < 0 ? 0 : iy + 1;
        for (let x = 0; x < aw; x++) {
          const fx = (ax0 + x + 0.5) / k / CS - 0.5, ix = Math.floor(fx), wx = fx - ix;
          const x0 = ix < 0 ? 0 : ix >= CW ? CW - 1 : ix, x1 = ix + 1 >= CW ? CW - 1 : ix + 1 < 0 ? 0 : ix + 1;
          // seen (1) or not (0), smooth between the cells, frayed by a fixed noise
          let v = (FG[y0 * CW + x0] * (1 - wx) + FG[y0 * CW + x1] * wx) * (1 - wy) + (FG[y1 * CW + x0] * (1 - wx) + FG[y1 * CW + x1] * wx) * wy;
          const hx = ax0 + x, hy = ay0 + y;
          v += PM.noise(hx / (6 * k), hy / (6 * k), 201) * 0.18 + PM.noise(hx / 3, hy / 3, 202) * 0.06;
          if (v > 0.56 || (v > 0.48 && ((hx + hy) & 1))) continue;   // seen; a row of mixed pixels at the rim
          const i = y * aw + x, c = out[i], ca = c >>> 24;
          // the veil over the colour that is there: alpha fa over ca
          const A = fa + ca * (255 - fa) / 255, f = fa / A;
          const r = Math.round(fr * f + (c & 255) * (1 - f)), gg = Math.round(fgc * f + ((c >>> 8) & 255) * (1 - f)), bb = Math.round(fb * f + ((c >>> 16) & 255) * (1 - f));
          out[i] = ((Math.round(A) << 24) | (bb << 16) | (gg << 8) | r) >>> 0;
        }
      }
    }
    t.ov.getContext('2d').putImageData(t.ovIm, 0, 0);
    return t.ov;
  }

  // ---------------------------------------------------------------- drawing
  // the buildings per tile of the stage (once per frame): x, y, kind, picture, in the tile and a rim
  const BUCKET = new Map();
  function buckets(g, F) {
    BUCKET.clear();
    const r = g.R.structDist, KIND = PW.KIND;
    for (const u of g.structAt.values()) {
      const kind = G.PixDraw.kindOf(u);
      if (!kind) continue;
      const st = u.built ? G.PixArt.stage(u.level) : 0, f = foot(kind, u.built ? u.level : 1);
      for (let ty = Math.floor((u.y - r) / F); ty <= Math.floor((u.y + r) / F); ty++) for (let tx = Math.floor((u.x - r) / F); tx <= Math.floor((u.x + r) / F); tx++) {
        const key = ty * 4096 + tx;
        let b = BUCKET.get(key);
        if (!b) { b = []; BUCKET.set(key, b); }
        b.push(u.x, u.y, KIND[kind] || 1, st, f[0], f[1], f[2]);
      }
    }
  }
  const NONE = [];
  // Where a building's picture stands on its ground: the middle of its foot (the lowest, widest
  // part of what is drawn, a diamond as high as wide) from the middle of its tile, and its radius,
  // in art pixels of the full size; once per picture. The ground and the clearing follow it.
  const FOOT = new Map();
  function foot(kind, level) {
    const key = kind + G.PixArt.stage(level);
    let f = FOOT.get(key);
    if (f) return f;
    const p = G.PixDraw.pix('foot/' + key, function () { return G.PixDraw.building(kind, level, true, 0, false); }), w = p.w;
    let x0 = w, x1 = -1, y1 = -1;
    for (let y = 0; y < p.h; y++) for (let x = 0; x < w; x++) { const v = p.d[y * w + x]; if (v && (v >>> 24) >= 254) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > y1) y1 = y; } }
    const bw = x1 - x0 + 1, cx = (x0 + x1 + 1) / 2, cy = y1 + 1 - bw / 2;
    f = [Math.round(cx - p.cx), Math.round(cy - p.cy), Math.min(Math.round(S.gap / 2 - 2), Math.round(bw / 2 + 8))];   // a rim of ground shows around it, never into the next building's
    FOOT.set(key, f);
    return f;
  }
  // the visible tiles of the stage for the camera
  function view(viewObj, g, z, ox, oy) {
    const dpr = viewObj.dpr, K = PW.K(g), lv = PW.stage(K, z, dpr), F = fieldsOf(lv), W = g.W, H = g.H;
    const vx0 = Math.max(0, Math.floor(-ox / z)), vy0 = Math.max(0, Math.floor(-oy / z));
    const vx1 = Math.min(W, Math.ceil((viewObj.cw - ox) / z)), vy1 = Math.min(H, Math.ceil((viewObj.ch - oy) / z));
    return { K: K, lv: lv, F: F, k: kOf(K, lv), vx0: vx0, vy0: vy0, vx1: vx1, vy1: vy1 };
  }
  // Is everything in view drawn by tiles (of this or a coarser stage)? Then the plain map under it
  // is not needed (src/06_view.js skips it).
  PW.covers = function (viewObj, g, z, ox, oy) {
    if (GAME !== g) return false;
    const v = view(viewObj, g, z, ox, oy);
    if (v.vx1 <= v.vx0) return true;
    for (let ty = Math.floor(v.vy0 / v.F); ty * v.F < v.vy1; ty++) for (let tx = Math.floor(v.vx0 / v.F); tx * v.F < v.vx1; tx++) {
      let ok = false;
      for (let l2 = v.lv; l2 <= v.lv + 4 && !ok; l2++) { const F2 = fieldsOf(l2), t2 = CACHE.get(keyOf(l2, Math.floor(tx * v.F / F2), Math.floor(ty * v.F / F2))); ok = !!(t2 && t2.cv); }
      if (!ok) return false;
    }
    return true;
  };
  // Draws the landscape, the tint and the borders for the camera (z CSS pixels per tile, ox, oy
  // the screen position of tile 0).
  PW.draw = function (viewObj, ctx, g, z, ox, oy) {
    if (GAME !== g) { PW.clear(); GAME = g; }
    FRAME++;
    const t0 = perf.now();
    TBUDGET = t0 + S.budgetMs / 3;
    const dpr = viewObj.dpr, v = view(viewObj, g, z, ox, oy), K = v.K, lv = v.lv, F = v.F, k = v.k, W = g.W, H = g.H;
    if (v.vx1 <= v.vx0 || v.vy1 <= v.vy0) return true;
    const tx0 = Math.max(0, Math.floor(v.vx0 / F) - 1), ty0 = Math.max(0, Math.floor(v.vy0 / F) - 1);
    const tx1 = Math.min(Math.ceil(W / F) - 1, Math.floor((v.vx1 - 1) / F) + 1), ty1 = Math.min(Math.ceil(H / F) - 1, Math.floor((v.vy1 - 1) / F) + 1);
    const cxm = (v.vx0 + v.vx1) / 2 / F, cym = (v.vy0 + v.vy1) / 2 / F;
    if (lv <= 2) buckets(g, F);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = lv > 2;     // the overview is drawn smoothed, the stages near to far pixel for pixel
    const s = z * dpr / k, zd = z * dpr;      // device pixels per art pixel of this stage (a whole number from stage 0 to 2)
    const OX = Math.round(ox * dpr), OY = Math.round(oy * dpr);
    const drawn = [];
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const list = lv <= 2 ? (BUCKET.get(ty * 4096 + tx) || NONE) : NONE, sig = lv <= 2 ? sigOf(list) : '';
      const inView = tx * F < v.vx1 && (tx + 1) * F > v.vx0 && ty * F < v.vy1 && (ty + 1) * F > v.vy0;
      const prio = (inView ? 0 : 100) + Math.abs(tx + 0.5 - cxm) + Math.abs(ty + 0.5 - cym);
      const t = want(lv, tx, ty, sig, list, prio);
      if (!inView) continue;
      if (t) { blitTile(ctx, t, t.cv, s, OX, OY, zd); drawn.push(t); continue; }
      // a coarser stage stands in (its tiles cover this one); else the plain map shows through
      let found = false;
      for (let l2 = lv + 1; l2 <= lv + 4 && !found; l2++) {
        const F2 = fieldsOf(l2), t2 = CACHE.get(keyOf(l2, Math.floor(tx * F / F2), Math.floor(ty * F / F2)));
        if (t2 && t2.cv) {
          t2.seen = FRAME;
          const k2 = kOf(K, l2), x = tx * F, y = ty * F, w = Math.min(F, W - x), h = Math.min(F, H - y);
          const sx = (x - t2.tx * F2) * k2, sy = (y - t2.ty * F2) * k2;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(t2.cv, sx, sy, w * k2, h * k2, OX + x * zd, OY + y * zd, w * zd, h * zd);
          ctx.imageSmoothingEnabled = lv > 2;
          found = true;
        }
      }
      // and the next coarser one is asked for, so a stand-in comes soon
      if (!found && lv + 1 <= 6) { const l2 = Math.max(lv + 1, 2), F2 = fieldsOf(l2), tx2 = Math.floor(tx * F / F2), ty2 = Math.floor(ty * F / F2); want(l2, tx2, ty2, l2 <= 2 ? '' : '', NONE, 50); }
    }
    // only what this frame asked for stays in the queue (the camera moves on)
    let n = 0;
    for (let i = 0; i < QUEUE.length; i++) if (QUEUE[i].frame === FRAME) QUEUE[n++] = QUEUE[i];
    QUEUE.length = n;
    QUEUE.sort(function (a, b) { return a.prio - b.prio; });
    pump();
    // the realms and the fog: the overlay per drawn tile (borders and fog are in it, round 2)
    ctx.imageSmoothingEnabled = lv > 2;
    for (const t of drawn) { const ov = overlay(g, t, K, viewObj, !t.ov && perf.now() < TBUDGET + S.budgetMs); if (ov) blitTile(ctx, t, ov, s, OX, OY, zd); }
    ctx.restore();
    PW.stats.drawMs = perf.now() - t0;
    return true;
  };
  function blitTile(ctx, t, cv, s, OX, OY, zd) {
    const F = fieldsOf(t.lv), x = OX + t.tx * F * zd, y = OY + t.ty * F * zd;
    ctx.drawImage(cv, Math.round(x), Math.round(y), Math.round(t.cv.width * s), Math.round(t.cv.height * s));
  }
})(globalThis.G);
