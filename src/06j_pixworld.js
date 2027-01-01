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
  // swaps: overlays put in place; swapT: the times of the last 256 (test/ausbreitung.js)
  const PW = G.PixWorld = { stats: { jobs: 0, ms: 0, tiles: 0, bytes: 0, denied: 0, swaps: 0, swapT: [] } };
  function swapNote() { const s = PW.stats; s.swaps++; s.swapT.push(perf.now()); if (s.swapT.length > 256) s.swapT.shift(); }
  // 13.12.2026 (as map viewers do: the stages next to the view are loaded ahead, prefetch): a strong device
  // (8 GB of memory and 8 cores or more, as Chrome reports them) keeps three times the tiles and runs more
  // tile workers, so the stage above and below the view fit beside it; phones keep the numbers of round 13
  const DEVF = (function () { try { return (navigator.deviceMemory || 0) >= 8 && (navigator.hardwareConcurrency || 0) >= 8 ? 3 : 1; } catch (e) { return 1; } })();
  // 17.12.2026 (zoom without waiting: the band below the middle stage and the tiles asked ahead filled the
  // 90 MB, and tiles in view were let go while zooming in): on a strong device twice that for the tiles,
  // which live as textures on the graphics card (round 12)
  // (23.12.2026: 8 instead of 6 times, and AHEADM: so many middle tiles at most ahead, a whole view of the band
  // where the landscape comes in, instead of 60)
  const MEMF = DEVF > 1 ? 8 : 1, AHEADM = DEVF > 1 ? 360 : 60;
  PW.devf = DEVF;
  // ?spar=k (13.12.2026, a version to try on the phone, doku/leistung.md «iPhone»): the landscape thrifty,
  // one tile worker and one overlay worker, no tiles made ahead (home, next stage), the cap not grown
  // with the screen. Display only. On phones by itself since 14.12.2026 (G.spar in src/06b_gl.js).
  const SPARK = !!(G.spar && G.spar('k'));
  PW.spark = SPARK;
  // 15.12.2026: phones put overlays in place less often (their one overlay worker)
  // (phones: no fade by default, its every-frame redraw costs; ?ovfade=300 tries it)
  if (SPARK) { S.ovBeat = Math.max(S.ovBeat, 300); S.ovFadeMs = 0; }
  if (typeof location !== 'undefined') { const mq = /[?&]ovfade=(\d+)/.exec(location.search), mb = /[?&]ovbeat=(\d+)/.exec(location.search); if (mq) S.ovFadeMs = +mq[1]; if (mb) S.ovBeat = +mb[1]; }   // (tests: test/ausbreitung.js)
  const perf = typeof performance !== 'undefined' ? performance : { now: function () { return 0; } };

  // ---------------------------------------------------------------- scale and stages
  PW.K = function (g) { return G.pixK(g.R.structDist); };
  // 14.12.2026 (Blackout: «die ganze Map sieht man viel zu früh»; as map viewers do, each coarser stage
  // the same picture with fewer pixels): the full look (relief, contour lines, crowns, fields, banks)
  // only near; the middle stage as simple as the far one (colour of the land, calm forest, the great
  // rivers), only with twice the pixels, so zooming in from far to middle only sharpens, nothing pops
  // in. Before: the middle stage had a look of its own (detail 1). Display only.
  const detailOf = function (lv) { return lv === 0 ? 2 : 0; };
  PW.detailOf = detailOf;
  // fields per tile and art pixels per field of a stage
  // (tried in round 3: near tiles half as wide; not sooner sharp, and panning near got much slower)
  const fieldsOf = function (lv) { return S.tile << Math.max(0, lv - 2); };
  const kOf = function (K, lv) { return K / (1 << lv); };
  // the stage for a zoom: device pixels per art pixel of the full size
  PW.stage = function (K, z, dpr) {
    const d = z * dpr / K;
    if (d >= NEAR - 1e-6) return 0;
    let lv = 1;
    while (lv < 7 && d * (1 << lv) < 1 - 1e-6) lv++;
    return lv;
  };
  // 24.12.2026 (Lenno: «the new zoom comes too early, mountains and fields only quite near»): the near look of
  // the landscape begins S.nearAt times further in than one device pixel per art pixel; until there the calm
  // middle stage, twice as large. The towns, rails and ships keep their own stage (artStage) and come as before.
  const NEAR = S.nearAt || 1;
  PW.artStage = function (K, z, dpr) { return z * dpr / K >= 1 - 1e-6 ? 0 : PW.stage(K, z, dpr); };
  // The zooms the camera may stand at: n device pixels per art pixel at stage 0, 1, 2; below that
  // free (the overview is drawn smoothed). Snap to the nearest (in steps of the logarithm).
  // 15.12.2026 («outside the zoom is clean, but a little in and it jumps right in»): the far stage
  // (S.plainLv and up) is the plain map, drawn at any zoom, so the camera is free up to the middle stage
  // (K / 2 per field); only from there on does it stand on whole magnifications.
  PW.snap = function (K, z, dpr, zMax) {
    const lo = kOf(K, S.plainLv - 1) / dpr, b = S.plainBand || 0;
    // (17.12.2026: in the band below the middle stage, where the landscape fades in with the zoom, the camera
    // goes to its nearer end: a half faded landscape at rest would be neither map)
    if (b > 0 && z < lo && z > lo * b) return Math.log(z / (lo * b)) < Math.log(lo / z) ? lo * b : lo;
    if (z <= lo) return z;
    let best = lo, bd = Math.abs(Math.log(z / lo));
    for (let lv = 0; lv < S.plainLv; lv++) {
      const k = kOf(K, lv);
      for (let n = 1; n * k / dpr <= zMax + 1e-9 && (lv === 0 || n === 1); n++) {   // the middle and far stage only at 1 device pixel per art pixel
        const c = n * k / dpr, dd = Math.abs(Math.log(z / c));
        if (dd < bd - 1e-9) { bd = dd; best = c; }
      }
    }
    return best;
  };
  PW.zMax = function (K, dpr) { return (S.rework ? G.STEAM ? 16 : 8 : 4) * K / dpr; };   // («Rework»: its pictures have four points per art pixel, so twice as near)
  // the zooms the camera may stand at, from the far stage up (13.12.2026, «zooming in and out is stuck»:
  // a click of the wheel is 30 %, a stage 100 %, so every second click did nothing and the next one
  // jumped; View.glideStep takes the next of these for each click)
  PW.levels = function (K, dpr, zMax) {
    const out = [];
    // (17.12.2026: the near end of the band below the middle stage too, PW.snap: a touchpad's small steps
    // stuck there, each snapped back onto it)
    if (S.plainBand > 0) out.push(S.plainBand * kOf(K, S.plainLv - 1) / dpr);
    for (let lv = S.plainLv - 1; lv >= 0; lv--) {
      const k = kOf(K, lv);
      for (let n = 1; n * k / dpr <= zMax + 1e-9 && (lv === 0 || n === 1); n++) out.push(n * k / dpr);
    }
    return out;
  };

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
  const CACHE = new Map(), QUEUE = [], PARTS = new Map();   // PARTS (round 3): the part in view of a near tile not made yet
  PW.cache = CACHE; PW.queue = QUEUE;   // for the tests
  PW.verOf = function (g, t, viewObj) { return verOf(g, t, viewObj); };
  let FRAME = 0, BYTES = 0, GAME = null, LASTFL = -1, FADEFROM = -1, FADEAT = -1e9;
  // 23.12.2026 (Blackout: «rather load longer, it must be clean from the first moment»): on a strong device the
  // loading screen makes the middle stage of the whole map: the land first, then the sea round it (STOCKR
  // tiles; the rows next to the poles last, behind the running game), so the first zoom anywhere finds the landscape there. From 16 GB of memory all of it (on the Earth
  // 3091 tiles of 192 × 192 points, 5 bytes each: some 570 MB), kept for the game; with 8 GB the STOCK8 most
  // likely ones, and their room goes when the game runs. room: what the limits of the tiles grow by meanwhile
  // (a phone, on the light Earth: STOCKP tiles, some 80 MB, kept for the game)
  const STOCK = { g: null, list: [], i: 0, n: 0, need: 0, open: [], room: 0 }, STOCKR = 2, STOCK8 = 900, STOCKP = 450, STOCKQ = 48;
  const ZOOM = [0, -1e9];   // the zoom of the last frame and when it changed
  let HOLD = false, ZBLAST = 0, NOFADE = false;
  const keyOf = function (lv, tx, ty) { return (lv * 4096 + ty) * 4096 + tx; };
  PW.clear = function () { STOCK.g = null; STOCK.list = []; STOCK.open.length = 0; STOCK.room = 0; liveFree(); CTY.g = null; SHOW.lv = -1; SHOW.ok = false; for (const pt of PARTS.values()) freeImg(pt.cv); PARTS.clear(); for (const t of CACHE.values()) { freeImg(t.cv); if (!t.ovBusy) freeImg(t.ov); freeImg(t.ovOld); freeImg(t.ovNew); t.ovOld = t.ovNew = null; } PEND.length = 0; PENDAT = 0; RND.id++; RND.n = 0; RND.open = false; OVQ.length = 0; OVFN = 0; FADING.length = 0; CACHE.clear(); QUEUE.length = 0; BYTES = 0; TINT.clear(); TVER = null; TW = 0; OVBUSY.length = 0; if (OVW) for (const q of OVW) q.busy.length = 0; BUSY.clear(); GEN++; if (WK) for (const s of WK) s.job = null; };
  // the switch «Rework» (src/06p_rework.js): other plans under the buildings, so every tile anew
  PW.restyle = function () { PM.forget(); FOOT.clear(); if (WK) for (const s of WK) if (!s.dead) s.w.postMessage({ style: !!S.rework }); LAST.n = -1; PW.clear(); };
  // Round 13, block 1 (point 1; Mapbox's tileCacheBudget, MapLibre's maxTileCacheSize, doku/recherche-runde13.md):
  // the tiles never above S.capMB, in view too. Before a job starts, room is made for it: tiles not
  // wanted this frame go first (the oldest first), then tiles in view farther from the middle than
  // it (rank: the job's priority, lower is more important), the home tiles last (round 2, prewarm).
  // When no room is left the job is not started: the coarser stage stands in for that tile (coarser).
  // Parts and jobs under way count as well. A tile kept back is asked for again each frame (want)
  // and comes once room is made (the camera moved).
  const HOMEK = new Set();
  // (a coarse tile, stage 2 and up, a few kB, not wanted this frame: after the fine ones, before those
  // in view; the stand-ins of the stages passed when zooming were made again on each way back, and
  // took the cores from the picture: test/speicher.js, doku/leistung.md «Runde 13»)
  function rankOf(t, key) { const r = t.pf === FRAME ? t.pr : t.lv >= 2 ? 200 + (FRAME - t.seen) / 1e4 : 1000 + FRAME - t.seen; return HOMEK.has(key) ? Math.min(r, 150) : r; }
  function usedBytes() {
    let b = BYTES;
    for (const j of BUSY.values()) b += j.need || 0;
    for (const p of PARTS.values()) b += p.cv.width * p.cv.height * 8;   // (a part: its bitmap and its texture)
    return b;
  }
  let VICT = null;   // the tiles that may give way, worst rank first (once per pump)
  // (round 13, review of block 4: at sharpness 2 the far and middle stage stayed coarse, «denied» up to
  // 59 163, the borders gone): the hard limit holds for a screen of 1280 × 760 device pixels, the size
  // it was measured at; a screen with more device pixels (sharpness 2, a large window) needs that many
  // more tile pixels for the same view and gets a limit grown by the same factor, at most 4 (like the
  // tile caches of Mapbox and MapLibre, which grow with the viewport)
  let SCRF = 1;
  function admit(job) {
    const t = CACHE.get(keyOf(job.lv, job.tx, job.ty));
    job.need = job.part ? job.aw * job.ah * 8 : Math.max(0, job.aw * job.ah * (roadIn(job) ? 13 : 9) - (t && t.cv ? t.bytes : 0));
    const cap = S.capMB * SCRF * MEMF * 1048576 + STOCK.room;
    let used = usedBytes();
    if (used + job.need <= cap) return true;
    const jr = job.prio;
    if (!VICT) {
      VICT = [];
      for (const [key, c] of CACHE) if (c.cv && c.lv !== TOP && !BUSY.has(key)) VICT.push([rankOf(c, key), key, c]);
      VICT.sort(function (a, b) { return b[0] - a[0]; });
    }
    // (only tiles clearly worse than the job: 1.5 more in rank, so two tiles at the same distance from
    // the middle do not take each other's place frame after frame)
    // («Rework», film of the weapons: right near on a device with little memory the middle tiles of the ring
    // pushed out the near tiles in view, which then came again, and the ground jumped between sharp and
    // coarse for good: while the map stands still a middle tile never takes the place of a near one in view; while it moves it
    // may, the middle stage is what stands in at the edge then)
    const still = S.rework && perf.now() - SHOW.mv > 300;
    const near = function (c) { return still && job.lv > 0 && c.lv === 0 && c.pf === FRAME && c.pr < 50; };
    let free = 0;
    for (const v of VICT) { if (v[0] <= jr + 1.5) break; if (v[2].cv && !near(v[2]) && v[1] !== keyOf(job.lv, job.tx, job.ty)) free += v[2].bytes; }
    if (used + job.need - free > cap) { PW.stats.denied++; if (t) t.deny = FRAME; return false; }
    for (let i = 0; used + job.need > cap && i < VICT.length;) {
      const c = VICT[i][2];
      if (near(c)) { i++; continue; }
      const v = VICT.splice(i, 1)[0];
      if (!c.cv || v[1] === keyOf(job.lv, job.tx, job.ty) || CACHE.get(v[1]) !== c) continue;
      drop(v[1], c); used -= c.bytes;
    }
    return true;
  }
  function roadIn(job) {
    if (job.lv < 2 && job.structs) for (let i = 2; i < job.structs.length; i += 7) if (job.structs[i] === 98 || job.structs[i] === 99) return true;
    return false;
  }
  // the memory of the tiles and parts (test/speicher.js, the panel of ?messen=1)
  function statsUpd() { let b = BYTES; for (const p of PARTS.values()) b += p.cv.width * p.cv.height * 8; PW.stats.tiles = CACHE.size; PW.stats.bytes = b; }
  // (13.12.2026, iPhone: Safari keeps a canvas's memory until it is collected, often long after, and
  // counts it against the tab: WebKit bug 195325; set to 0 × 0 it goes at once. An ImageBitmap: close)
  function freeImg(img) { if (!img) return; glDrop(img); if (img.close) img.close(); else if (img.width !== undefined && img.getContext) { img.width = 0; img.height = 0; } }
  PW.freeImg = freeImg;
  function dropPart(pk) { const pt = PARTS.get(pk); if (pt) { freeImg(pt.cv); PARTS.delete(pk); } }
  function drop(key, t) {
    CACHE.delete(key); BYTES -= t.bytes;
    // an ImageBitmap gives its memory back at once (round 11: its texture too, and the overlay's)
    freeImg(t.cv);
    if (t.ov && !t.ovBusy) freeImg(t.ov);
    if (t.ovOld) { freeImg(t.ovOld); t.ovOld = null; }
    if (t.ovNew) { freeImg(t.ovNew); t.ovNew = null; }
    statsUpd();
  }
  function evict() {
    const max = S.cacheMB * MEMF * 1048576 + STOCK.room;
    if (BYTES <= max) return;
    const all = [];
    // (round 13: only the fine tiles not wanted this frame; the coarse ones and those in view give way only
    // to a job under the hard cap, admit)
    for (const [key, t] of CACHE) if (t.cv && t.seen < FRAME && t.lv < 2 && !HOMEK.has(key)) all.push([rankOf(t, key), key, t]);
    all.sort(function (a, b) { return b[0] - a[0]; });   // (round 13: the same order as admit, worst first)
    for (const v of all) {
      if (BYTES <= max * 0.9) break;
      drop(v[1], v[2]);
    }
  }

  // ---------------------------------------------------------------- buildings in a tile
  // The ground of a building and its clearing depend on its kind and picture (src/06h_pixmap.js,
  // P.groundR); per tile the list x, y, kind, picture of the buildings in it and in a rim around it
  // (buckets, once per frame), and a signature of that list: a tile is made anew when it changes.
  const KIND = { city: 1, factory: 2, port: 3, defense: 4, sam0: 5, sam1: 5, gun: 4, radar: 5, airfield: 6, silo: 7, cloak: 4 };
  PW.KIND = KIND;
  // (15.12.2026: in a fixed order. The same buildings found in another order, buckets against listFor, gave
  // another signature: a tile made ahead was made again when it came into view, and the view and the
  // warm-up at home asked for the same tile in turns, each time putting it back in the queue)
  function sigOf(list) {
    if (list.length < 8) return list.length ? list.join(',') + ',' : '';
    const a = [];
    for (let i = 0; i < list.length; i += 7) a.push(list[i] + ',' + list[i + 1] + ',' + list[i + 2] + ',' + list[i + 3] + ',' + list[i + 4] + ',' + list[i + 5] + ',' + list[i + 6] + ',');
    a.sort();
    return a.join('');
  }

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
    if (job.part) { PARTS.set(job.key, { cv: cv, part: job.part, lv: job.lv, tx: job.tx, ty: job.ty }); statsUpd(); return; }
    const key = keyOf(job.lv, job.tx, job.ty), old = CACHE.get(key);
    if (old && old.cv) BYTES -= old.bytes;
    // (round 12, bytes per art pixel as they lie in memory: the picture's texture 4 (its bitmap goes
    // once it is on the graphics card, glKeep), the mask 1, the overlay's texture 4 and, near and
    // middle, its bitmap 4 where a road can run, a tile with rails (t.road; PW.reOverlay lays it over
    // the roads in 2D); before, picture and texture were counted, the overlay not)
    const road = roadIn(job);
    const t = { stamp: ++STAMP, lv: job.lv, tx: job.tx, ty: job.ty, cv: cv, maskA: r.mask, aw: r.aw, ax0: job.ax0, ay0: job.ay0, sig: job.sig, seen: FRAME, pf: old ? old.pf : -1, pr: old ? old.pr : 0, bytes: r.aw * r.ah * (road ? 13 : 9), busy: false, ov: null, ovVer: null, road: road };
    if (cv.close) { cv.__own = t; cv.__f = 'cv'; }
    // round 7 (a town's ground tinted for a moment when its tile is made again, a growing town): the
    // tile's old overlay stays until its new one is there, not a coarser tile's (the same picture
    // but for what changed); 16.12.2026: also while the old one still waits for a worker (before, the
    // tile stood without its realms for up to a second, «a field where the land is gone»): the answer
    // for the old tile is dropped (ovWorker, CACHE), it closes nothing
    if (old && old.ovOld) { freeImg(old.ovOld); old.ovOld = null; }
    if (old && old.ov && old.aw === r.aw) { t.ov = old.ov; t.ovFog = old.ovFog; if (t.ov.__own) t.ov.__own = t; if (t.ov.gltok) { if (road) t.ovVer = null; else t.ov.t = t; } }   // (round 12: a token kept for the new tile; one with roads now asks for an overlay with its bitmap)
    // (round 11: a tile made again was on screen already: no fade-in, PW.draw; its old picture goes)
    if (old) { t.shown = old.shown === undefined ? undefined : 0; if (old.cv && old.cv !== cv) { glDrop(old.cv); if (old.cv.close) old.cv.close(); } }
    CACHE.set(key, t);
    if (job.lv === 0 && perf.now() - RIVAT > 400) { RIVAT = perf.now(); PW.riverVer++; }   // round 5: bridges look again (at most every 0.4 s)
    BYTES += t.bytes;
    statsUpd();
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
      if (m.style !== undefined) { G.PIX_STYLE.rework = m.style; G.PixMap.forget(); return; }   // the switch «Rework»
      if (m.map) {
        src = new G.PixMap.Source(m.map);
        // warm up (round 3): a few small pictures on land at the near stage, with a town on one, so
        // the first real tiles do not wait for the compiler (they took 3 to 8 times longer cold)
        if (m.warm) try {
          const W = m.map.W, H = m.map.H, L = m.map.pk, K = m.warm;   // (round 12: the packed tiles, bit 0 land)
          let n = 0;
          for (let i = 1; i < 40 && n < 3; i++) {
            const x = ((i * 0.618034) % 1) * (W - 40) + 20 | 0, y = (H * (0.25 + 0.5 * ((i * 0.381966) % 1))) | 0;
            if (!(L[y * W + x] & 1) || !(L[y * W + x + 12] & 1) || !(L[(y + 12) * W + x] & 1)) continue;
            n++;
            G.PixMap.render(src, x * K, y * K, 12 * K, 12 * K, K, 2, null, { structs: n === 1 ? [x + 6, y + 6, 1, 3, 0, 0, 3] : [], mask: new Uint8Array(144 * K * K), scale: 1, K: K });
          }
        } catch (err) { /* only a warm-up */ }
        postMessage({ warm: 1 });   // (plan 2, step 4: the loading screen counts the warm workers, PW.warm)
        return;
      }
      if (m.town) { let site = null; try { site = G.PixMap.townSite(src, m.x, m.y, m.K, m.ox, m.oy); } catch (err) { /* the page asks again */ } postMessage({ town: m.town, gen: m.gen, site: site }); return; }   // round «Stadt-Typen»
      if (m.ov) {   // an overlay (realms, borders, fog) for the page; always an answer (the page counts them)
        let px = null;
        const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
        try { px = G.PixMap.overlay(m); } catch (err) { postMessage({ gen: m.gen, err: String(err && err.message || err) }); return; }
        if (typeof createImageBitmap !== 'undefined' && typeof ImageData !== 'undefined' && m.aw && m.ah) {   // (13.12.2026: an empty overlay threw in the worker, «ImageData: width is zero»)
          const ms = (typeof performance !== 'undefined' ? performance.now() : 0) - t0;
          createImageBitmap(new ImageData(new Uint8ClampedArray(px.buffer), m.aw, m.ah)).then(function (bm) { postMessage({ gen: m.gen, bm: bm, ms: ms }, [bm]); }, function () { postMessage({ gen: m.gen, px: px, ms: ms }, [px.buffer]); });
        } else postMessage({ gen: m.gen, px: px }, [px.buffer]);
        return;
      }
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
      // each worker holds a copy of the map: two at most on the full Earth, three on smaller maps
      const big = GAME && GAME.map && GAME.map.W * GAME.map.H > 4e6, n = SPARK ? (big || cores < 4 || G.spar('n') ? 1 : 2) : Math.max(1, Math.min(big ? (DEVF > 1 ? Math.min(6, cores - 2) : cores >= 8 ? 3 : 2) : 3, cores - 1));   // round 3: three on the full Earth from 8 cores (most phones); 13.12.2026: up to six on a strong device
      for (let i = 0; i < n; i++) {
        const w = new Worker(url), slot = { w: w, job: null, map: null };
        w.onmessage = function (e) { if (e.data && e.data.warm) slot.warm = true; else if (e.data && e.data.town) siteDone(e.data); else done(slot, e.data); };
        w.onerror = function () { slot.dead = true; };
        WK.push(slot);
      }
    } catch (e) { WK = []; }
    return WK;
  }
  // what the map picture reads of a map (a copy goes to each worker). Round 12: packed, two bytes
  // per tile instead of five (G.PixMap.packMsg; on the Earth 31 instead of 78 MB per worker); made
  // once for all workers and let go here right after
  function mapMsgs(map, slots) {
    const o = PM.packMsg(map);
    for (const s of slots) if (s.map !== map) { s.w.postMessage({ map: o, warm: PW.K(GAME) }); s.map = map; s.warm = false; }
  }
  // Plan 2, step 4 (15.12.2026): the loading screen at the start of a game (src/07_ui.js, lade) starts the
  // workers at once, gives each its copy of the map and lets it warm up (a few small pictures, workerMain),
  // instead of at the first tile wanted; it also starts the overlay workers. Returns the share of the tile
  // workers that are warm (1 with none: the page makes the tiles itself).
  function stockList(g) {
    const F = fieldsOf(1), tw = Math.ceil(g.W / F), th = Math.ceil(g.H / F), W = g.W, L = g.map.land, ring = new Uint8Array(tw * th).fill(255), out = [];
    for (let y = 0; y < g.H; y += 2) for (let x = 0; x < W; x += 2) if (L[y * W + x]) ring[((y / F) | 0) * tw + ((x / F) | 0)] = 0;
    for (let q = 1; q <= STOCKR; q++) for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      if (ring[y * tw + x] !== 255) continue;
      let hit = false;
      for (let j = -1; j <= 1 && !hit; j++) for (let i = -1; i <= 1 && !hit; i++) if (x + i >= 0 && y + j >= 0 && x + i < tw && y + j < th && ring[(y + j) * tw + x + i] === q - 1) hit = true;
      if (hit) ring[y * tw + x] = q;
    }
    // the land first, the rows next to the poles last
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const q = ring[y * tw + x]; if (q !== 255) out.push([q + (th > 20 && (y < th * 0.13 || y > th * 0.82) ? 4 : 0), 1, x, y]); }
    out.sort(function (a, b) { return a[0] - b[0]; });
    const max = SPARK ? STOCKP : (navigator.deviceMemory || 0) < 16 ? STOCK8 : 1e9;
    if (out.length > max) out.length = max;
    // and one near tile per worker, spread over the land: the first of each is slow (the compiler)
    const near = out.filter(function (a) { return a[0] === 0; }), m = Math.min(near.length, workers().length), all = [];
    for (let k = 0; k < m; k++) { const a = near[Math.floor((k + 0.5) * near.length / m)]; all.push([0, 0, a[2], a[3]]); }
    return all.concat(out);
  }
  // asks for the next ones, a few at a time (each frame, from PW.draw, behind everything the view wants)
  function stockUp(g) {
    if (STOCK.g !== g) return;
    if (STOCK.room && !SPARK && g.phase === 'play' && (navigator.deviceMemory || 0) < 16) { STOCK.room = 0; STOCK.i = STOCK.list.length; STOCK.open.length = 0; }
    if (STOCK.i >= STOCK.list.length && !STOCK.open.length) return;
    let n = 0;
    for (const a of STOCK.open) { const t = CACHE.get(keyOf(a[1], a[2], a[3])); if (t && t.cv) STOCK.n++; else STOCK.open[n++] = a; }
    STOCK.open.length = n;
    while (STOCK.open.length < STOCKQ && STOCK.i < STOCK.list.length) STOCK.open.push(STOCK.list[STOCK.i++]);
    for (const a of STOCK.open) { const e = aheadList(g, fieldsOf(a[1]), a[2], a[3]); want(a[1], a[2], a[3], e.sig, e.list, 600 + a[1]); }
  }
  // for the loading screen: the share of it that is there (1: nothing to load ahead)
  PW.stock = function (g) {
    if (G.Steam && G.Steam.boden && !G.Steam.boden.bad) return 1;   // (no tiles there)
    if ((SPARK ? G.spar('n') : DEVF < 2) || !WK || !WK.length || typeof document === 'undefined') return 1;
    if (STOCK.g !== g) {
      STOCK.g = g; STOCK.list = stockList(g); STOCK.need = STOCK.list.filter(function (a) { return a[0] < 4; }).length; STOCK.i = STOCK.n = 0; STOCK.open.length = 0;
      const k = S.tile * kOf(PW.K(g), 1); STOCK.room = STOCK.list.length * k * k * 9;
    }
    return STOCK.need ? Math.min(1, STOCK.n / STOCK.need) : 1;
  };
  PW.warm = function (g) {
    if (!g || !g.map) return 1;
    if (GAME !== g) { PW.clear(); GAME = g; }
    const ws = workers().filter(function (s) { return !s.dead; });
    if (!ws.length) return 1;
    if (ws.some(function (s) { return s.map !== g.map; })) mapMsgs(g.map, ws);
    ovWorker();
    const own = G.Steam && G.Steam.boden ? G.Steam.boden.warm(g) : 1;
    return Math.min(own, ws.filter(function (s) { return s.warm; }).length / ws.length);
  };
  function done(slot, m) {
    const job = slot.job;
    // (13.12.2026, from PR #45: the answer to a job given before PW.clear came while the slot's new job
    // was under way; it freed the slot, the new job's answer was thrown away and its tile stayed busy for good)
    if (job && m.id !== job.id) return;
    slot.job = null;
    if (!job || m.gen !== GEN) return;
    BUSY.delete(job.key);
    store(job, { px: m.px, bm: m.bm, mask: m.mask, aw: job.aw, ah: job.ah });
    if (PW.log) PW.log.push([Math.round(perf.now()), job.lv, job.part ? 'p' : 't', job.tx, job.ty, Math.round(perf.now() - job.t0), Math.round(job.prio)]);   // tests only
    PW.stats.jobs++; PW.stats.ms = perf.now() - job.t0;
    // 13.12.2026: the next job at once, not only with the next picture (a browser draws a covered or
    // background window once a second, and the view then took 20 s instead of 0.5 s to be sharp)
    if (QUEUE.length) pump();
  }
  function geom(job) {
    const g = GAME, map = g.map, K = PW.K(g), lv = job.lv, k = kOf(K, lv), F = fieldsOf(lv);
    let fx0 = job.tx * F, fy0 = job.ty * F, fw = Math.min(F, map.W - fx0), fh = Math.min(F, map.H - fy0);
    if (job.part) { fx0 = job.part[0]; fy0 = job.part[1]; fw = job.part[2]; fh = job.part[3]; }   // only the part of the tile in view
    job.ax0 = Math.round(fx0 * k); job.ay0 = Math.round(fy0 * k);
    job.aw = Math.round((fx0 + fw) * k) - job.ax0; job.ah = Math.round((fy0 + fh) * k) - job.ay0;
    job.k = k; job.K = K; job.detail = detailOf(lv); job.scale = 1 / (1 << lv);
  }
  // the next job: in the order of the queue; while the zoom moves (HOLD) only the tiles of the stage it
  // goes to (AIM, 15.12.2026), not those of the stages passed on the way
  const HOMET = 300;   // (ticks: only at the start of a game)
  function nextJob() {
    if (!HOLD) return QUEUE.shift();
    for (let i = 0; i < QUEUE.length; i++) if ((QUEUE[i].lv === AIM.lv || (AIM.lv === 1 && QUEUE[i].lv === 0 && QUEUE[i].prio >= 125)) && !QUEUE[i].part) return QUEUE.splice(i, 1)[0];   // (17.12.2026: and the near tiles asked ahead, prefetch)
    // 23.12.2026: the near tiles at home from the click on the start point on, not when the flight there has ended
    if ((DEVF > 1 || SPARK) && GAME && GAME.ticks < HOMET) for (let i = 0; i < QUEUE.length; i++) if (QUEUE[i].lv === 0 && !QUEUE[i].part && HOMEK.has(QUEUE[i].key)) return QUEUE.splice(i, 1)[0];
    return null;
  }
  function pump() {
    const ws = workers().filter(function (s) { return !s.dead; });
    if (!ws.length) { if (perf.now() - ZOOM[1] >= S.settleMs) runInline(); return; }   // (from PR #45: a tile on the page is some 100 ms, not while zooming)
    if (QUEUE.length && ws.some(function (s) { return s.map !== GAME.map; })) mapMsgs(GAME.map, ws);
    VICT = null;
    for (const slot of ws) {
      if (slot.job || !QUEUE.length) continue;
      let job = null;
      for (let j = nextJob(); j && !job; j = job ? null : nextJob()) { geom(j); if (admit(j)) job = j; }
      if (!job) break;
      job.t0 = perf.now(); job.id = ++JOBID; slot.job = job; BUSY.set(job.key, job);
      slot.w.postMessage({ id: job.id, gen: GEN, ax0: job.ax0, ay0: job.ay0, aw: job.aw, ah: job.ah, k: job.k, K: job.K, detail: job.detail, scale: job.scale, structs: job.structs });
    }
  }
  // one job at a time on the page, as long as this frame's time allows (at least one per frame,
  // so a tile larger than the budget still comes)
  function runInline() {
    const t0 = perf.now();
    let n = 0;
    VICT = null;
    while (QUEUE.length && (n === 0 || perf.now() - t0 < S.budgetMs)) {
      const job = QUEUE.shift(), t1 = perf.now();
      geom(job);
      if (!admit(job)) continue;
      store(job, make(job));
      PW.stats.jobs++; PW.stats.ms = perf.now() - t1;
      n++;
      if (perf.now() - t0 >= S.budgetMs) break;
    }
  }
  // (round 13: the best priority a tile was asked for this frame, rankOf)
  function seen(t, prio) { t.seen = FRAME; if (t.pf !== FRAME) { t.pf = FRAME; t.pr = prio; } else if (prio < t.pr) t.pr = prio; }
  function want(lv, tx, ty, sig, structs, prio) {
    const key = keyOf(lv, tx, ty);
    let t = CACHE.get(key);
    if (t && t.cv && t.sig === sig) { seen(t, prio); return t; }
    // (round 8: a stand-in without buildings, sig '', takes any picture of the tile or the one under way:
    // the middle stage was asked for as a stand-in without buildings and by the warm-up with them in the
    // same frame, and was made again and again, each time showing the other)
    if (sig === '' && t && (t.cv || BUSY.has(key) || QUEUE.some(function (j) { return j.key === key; }))) { seen(t, prio); const q0 = QUEUE.find(function (j) { return j.key === key; }); if (q0) { q0.prio = q0.frame === FRAME ? Math.min(q0.prio, prio) : prio; q0.frame = FRAME; } return t.cv ? t : null; }
    if (!t) { t = { lv: lv, tx: tx, ty: ty, cv: null, sig: null, seen: FRAME, bytes: 0, busy: false }; CACHE.set(key, t); }
    seen(t, prio);
    const busy = BUSY.get(key);
    if (busy && busy.sig === sig) return t.cv ? t : null;
    const q = QUEUE.find(function (j) { return j.key === key; });
    if (q && q.sig !== sig && q.frame === FRAME && q.prio <= prio) return t.cv ? t : null;   // (15.12.2026: asked for more urgently this frame)
    if (q && q.sig === sig) { q.prio = q.frame === FRAME ? Math.min(q.prio, prio) : prio; q.frame = FRAME; }   // (15.12.2026: how urgent it is this frame; a tile made ahead kept its low rank when it came into view)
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
    if (G.Steam && G.Steam.boden) G.Steam.boden.mark(g, dirty, n);
    const W = g.W, F = S.tile;
    if (!TVER || TW !== Math.ceil(W / F)) { TW = Math.ceil(W / F); TH2 = Math.ceil(g.H / F); TVER = new Uint32Array(TW * TH2); }
    for (let i = 0; i < n; i++) { const t = dirty[i], x = t % W, y = (t - x) / W; TVER[((y / F) | 0) * TW + ((x / F) | 0)]++; }
    if (CTY.g === g) ctyMark(g, dirty, n);
    if (LIVE.f) liveMark(g, dirty, n);
  };
  // Round 12, block 2 (Mapbox and MapLibre keep a coarser tile in view until the finer one is there,
  // doku/recherche-runde12.md): the small map of the countries, one pixel per CF × CF fields (on the
  // Earth 8, 700 × 363), each realm in its strong far colour and a darker line at its edge, kept up to
  // date from the changed tiles (PW.mark). It stands in wherever a tile or a stand-in has no overlay of
  // its own yet (a new stage after a fast zoom, the overview two stages and more coarser, the middle
  // stage after the far one): the countries never drop out of the picture, they only sharpen
  const CTY = { g: null, f: 1, w: 0, h: 0, cov: null, px: null, cv: null, cx: null, img: null, r0: 1 << 30, r1: -1 };
  function ctyRep(i) { const f = CTY.f, g = CTY.g, x = i % CTY.w, y = (i - x) / CTY.w; return Math.min(g.H - 1, y * f + (f >> 1)) * g.W + Math.min(g.W - 1, x * f + (f >> 1)); }
  // Round 13, block 4 (point 13: «coasts in the far view in coarse stairs»): a pixel of the small map
  // was land when the one field in its middle was, so its coast ran in stairs of CF fields, sharp under
  // the smoothed scaling. Now its colour is see-through by the share of land in its CF × CF fields
  // (CTY.cov, counted once: the land does not change): the scaling makes a soft edge along the true
  // coast; a pixel whose middle is water takes the owner of its first land field
  function ctyCov(g) {
    const f = CTY.f, W = g.W, H = g.H, land = g.map.land, cov = new Uint8Array(CTY.w * CTY.h);
    for (let y = 0; y < CTY.h; y++) for (let x = 0; x < CTY.w; x++) {
      let n = 0, m = 0;
      for (let yy = y * f; yy < Math.min(H, y * f + f); yy++) for (let xx = x * f, r = yy * W; xx < Math.min(W, x * f + f); xx++) { m++; if (land[r + xx]) n++; }
      cov[y * CTY.w + x] = m ? Math.round(255 * n / m) : 0;
    }
    return cov;
  }
  function ctyLand(i) {
    const f = CTY.f, g = CTY.g, W = g.W, x = i % CTY.w, y = (i - x) / CTY.w, land = g.map.land;
    for (let yy = y * f; yy < Math.min(g.H, y * f + f); yy++) for (let xx = x * f; xx < Math.min(W, x * f + f); xx++) if (land[yy * W + xx]) return yy * W + xx;
    return -1;
  }
  function ctyPaint(i) {
    const g = CTY.g, own = g.owner, land = g.map.land, cv0 = CTY.cov[i];
    let t = ctyRep(i);
    if (cv0 && !land[t]) t = ctyLand(i);
    const o = t >= 0 ? own[t] : 0;
    if (!o || !cv0) { CTY.px[i] = 0; return; }
    const w = CTY.w, x = i % w, y = (i - x) / w, P = palOf(g), rgb = P[o] & 0xffffff;
    let edge = false;
    if (x > 0) { const u = ctyRep(i - 1); edge = own[u] !== o && land[u]; }
    if (!edge && x < w - 1) { const u = ctyRep(i + 1); edge = own[u] !== o && land[u]; }
    if (!edge && y > 0) { const u = ctyRep(i - w); edge = own[u] !== o && land[u]; }
    if (!edge && y < CTY.h - 1) { const u = ctyRep(i + w); edge = own[u] !== o && land[u]; }
    const r0 = rgb & 0xff, g0 = (rgb >> 8) & 0xff, b0 = (rgb >> 16) & 0xff;
    let r, gg, b;
    if (edge) { r = r0 * 0.55; gg = g0 * 0.55; b = b0 * 0.55; }   // (as the far overlay, src/06h_pixmap.js: the line at 55 %, the land a little from its grey)
    else { const gy = (r0 + g0 + b0) / 3; r = gy + (r0 - gy) * 1.25; gg = gy + (g0 - gy) * 1.25; b = gy + (b0 - gy) * 1.25; }   // (round 13: ×1.25, as the far overlay)
    CTY.px[i] = (cv0 << 24 | (Math.min(255, Math.max(0, b)) | 0) << 16 | (Math.min(255, Math.max(0, gg)) | 0) << 8 | (Math.min(255, Math.max(0, r)) | 0)) >>> 0;
  }
  function ctyMark(g, dirty, n) {
    const W = g.W, f = CTY.f, h = f >> 1, w = CTY.w;
    for (let k = 0; k < n; k++) {
      const t = dirty[k], x = t % W, y = (t - x) / W, sx = (x / f) | 0, sy = (y / f) | 0;
      if (x !== Math.min(W - 1, sx * f + h) || y !== Math.min(g.H - 1, sy * f + h)) continue;   // (only the middle tile of each pixel shows)
      const i = sy * w + sx;
      ctyPaint(i);
      if (sx > 0) ctyPaint(i - 1);
      if (sx < w - 1) ctyPaint(i + 1);
      if (sy > 0) ctyPaint(i - w);
      if (sy < CTY.h - 1) ctyPaint(i + w);
      if (sy - 1 < CTY.r0) CTY.r0 = Math.max(0, sy - 1);
      if (sy + 1 > CTY.r1) CTY.r1 = Math.min(CTY.h - 1, sy + 1);
    }
  }
  // the canvas of the small map, up to date (made whole the first time, a few ms on the Earth)
  PW.ctyReset = function () { if (CTY.cv) glDrop(CTY.cv); CTY.g = null; };   // (the setting «Kartenschärfe» changed: made again at its size)
  function ctyCanvas(g) {
    if (CTY.g !== g) {
      // (twice the plain map's View.lf: 1 MB on the Earth, the page's memory as after block 1;
      // 17.12.2026: by the setting «Kartenschärfe», G.lowF: the Earth at «normal» 4 MB)
      CTY.g = g; CTY.f = Math.max(2, 2 * G.lowF(g.W, g.H, 0)); CTY.w = Math.ceil(g.W / CTY.f); CTY.h = Math.ceil(g.H / CTY.f); CTY.cov = ctyCov(g);
      CTY.cv = document.createElement('canvas'); CTY.cv.width = CTY.w; CTY.cv.height = CTY.h;
      CTY.cx = CTY.cv.getContext('2d'); CTY.img = CTY.cx.createImageData(CTY.w, CTY.h); CTY.px = new Uint32Array(CTY.img.data.buffer);
      for (let i = 0; i < CTY.px.length; i++) ctyPaint(i);
      CTY.r0 = 0; CTY.r1 = CTY.h - 1;
    }
    if (CTY.r1 >= CTY.r0) {
      CTY.cx.putImageData(CTY.img, 0, 0, 0, CTY.r0, CTY.w, CTY.r1 - CTY.r0 + 1);
      CTY.r0 = 1 << 30; CTY.r1 = -1;
      CTY.cv.__v = (CTY.cv.__v || 0) + 1;   // (its texture is loaded again)
    }
    return CTY.cv;
  }
  // the small map over the fields x, y, w, h, in the strength of the view's stage lv: far as the far
  // overlay (S.fillFar), middle lighter (its overlay is a light tint with a band at the edge), near none
  function ctyDraw(ctx, g, lv, x, y, w, h, OX, OY, zd) {
    if (lv < 1 || ctx === NOCTX) return;
    const cv = ctyCanvas(g), f = CTY.f, a0 = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled;
    ctx.globalAlpha = lv >= 2 ? S.fillFar : S.fill ? Math.max(S.ctyMid, S.fillMid) : S.ctyMid; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cv, x / f, y / f, w / f, h / f, OX + x * zd, OY + y * zd, w * zd, h * zd);
    ctx.globalAlpha = a0; ctx.imageSmoothingEnabled = sm;
  }
  let TBUDGET = 0;
  const TINT = new Map();   // kept for PW.clear
  function verOf(g, t, viewObj) {
    const F = fieldsOf(t.lv), F0 = S.tile, x0 = Math.floor(t.tx * F / F0) - 1, y0 = Math.floor(t.ty * F / F0) - 1, x1 = Math.floor(((t.tx + 1) * F - 1) / F0) + 1, y1 = Math.floor(((t.ty + 1) * F - 1) / F0) + 1;
    let v = 0;
    if (TVER) for (let y = Math.max(0, y0); y <= Math.min(TH2 - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(TW - 1, x1); x++) v = (v * 31 + TVER[y * TW + x]) | 0;
    // the fog cells under the tile (only those: a scan that changes nothing here keeps the overlay)
    const FG = viewObj.fogGrid;
    if (FG) {
      const CS = G.POST.cell, CW = viewObj.fogCW, CH = Math.ceil(g.H / CS), F0f = S.tile;
      const c0 = Math.max(0, Math.floor(x0 * F0f / CS) - 2), r0 = Math.max(0, Math.floor(y0 * F0f / CS) - 2), c1 = Math.min(CW - 1, Math.ceil((x1 + 1) * F0f / CS) + 1), r1 = Math.min(CH - 1, Math.ceil((y1 + 1) * F0f / CS) + 1);
      let f = 1;
      for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) f = (Math.imul(f, 31) + FG[y * CW + x]) | 0;
      return v + ':' + f + (S.fill ? 'F' : '');
    }
    return v + ':-' + (S.fill ? 'F' : '');
  }
  // the colour of every player by id (0xBBGGRR), made anew when players come
  let PAL = null, PALN = -1;
  // (17.12.2026: once a frame; it was asked for each pixel of the small map of the countries, ctyPaint, and
  // counted all the players each time: 360 ms in one frame when the zoom went out into the far map)
  let PALF = -1;
  let PALE = 0;
  function palOf(g) {
    const P = g.players;
    if (PAL && PALF === FRAME && PAL.length === P.length) return PAL;
    PALF = FRAME;
    let ns = 0;
    for (let i = 1; i < P.length; i++) if (P[i] && P[i].spawned) ns++;
    if (!PAL || PAL.length !== P.length || PALN !== ns || PALE !== (S.pale || 0)) {
      const w = PALE = S.pale || 0, up = function (v) { return Math.round(v + (255 - v) * w); };
      PAL = new Uint32Array(P.length); PALN = ns;
      for (let i = 1; i < P.length; i++) if (P[i]) PAL[i] = G.PixMap.calm((P[i].b << 16) | (P[i].g << 8) | P[i].r);   // (round 13, block 4: calmer colours on the map, G.PixMap.calm)
      apart(g, P, PAL);
      if (w) for (let i = 1; i < P.length; i++) { const c = PAL[i]; PAL[i] = (up((c >> 16) & 255) << 16) | (up((c >> 8) & 255) << 8) | up(c & 255); }   // («Rework»: paler, as on the far map)
    }
    return PAL;
  }
  // Round 14, part A point 2 (open since round 13: Hungary and its northern neighbour ΔE 8): two
  // players who start near each other and whose calm colours are nearly alike (ΔE under 14) part by
  // lightness: the later one lighter or darker by 0.14, as the political maps part neighbours. Page
  // only, once when players come (pairs of the spawned: 170 nations, 14 000 pairs).
  function lab(c) {
    const f = function (v) { v /= 255; v = v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; return v; };
    const r = f(c & 255), gg = f((c >> 8) & 255), b = f((c >> 16) & 255);
    const X = (0.4124 * r + 0.3576 * gg + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * gg + 0.0722 * b, Z = (0.0193 * r + 0.1192 * gg + 0.9505 * b) / 1.08883;
    const t = function (v) { return v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116; };
    return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))];
  }
  function lighten(c, dl) {
    const r = (c & 255) / 255, gg = ((c >> 8) & 255) / 255, b = ((c >> 16) & 255) / 255;
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn;
    let l = (mx + mn) / 2, h = 0;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    if (d) h = mx === r ? 60 * (((gg - b) / d) % 6) : mx === gg ? 60 * ((b - r) / d + 2) : 60 * ((r - gg) / d + 4);
    if (h < 0) h += 360;
    l = Math.max(0.3, Math.min(0.76, l + (l < 0.53 ? dl : -dl)));
    const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs((h / 60) % 2 - 1)), m = l - C / 2, k = Math.floor(h / 60) % 6;
    const rr = [C, X, 0, 0, X, C][k], g2 = [X, C, C, X, 0, 0][k], bb = [0, 0, X, C, C, X][k];
    return (Math.round((bb + m) * 255) << 16) | (Math.round((g2 + m) * 255) << 8) | Math.round((rr + m) * 255);
  }
  function apart(g, P, pal) {
    const W = g.W, R = Math.max(40, W * 0.09), idx = [], L = [];
    for (let i = 1; i < P.length; i++) if (P[i] && P[i].spawned && P[i].spawnTile >= 0 && P[i] !== g.human) { idx.push(i); L.push(lab(pal[i])); }
    for (let a = 0; a < idx.length; a++) for (let b = a + 1; b < idx.length; b++) {
      const i = idx[a], j = idx[b], ti = P[i].spawnTile, tj = P[j].spawnTile, dx = ti % W - tj % W, dy = ((ti / W) | 0) - ((tj / W) | 0);
      if (dx * dx + dy * dy > R * R) continue;
      const A = L[a], B = L[b];
      if (Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) >= 14) continue;
      pal[j] = lighten(pal[j], 0.14); L[b] = lab(pal[j]);
    }
  }
  // 15.12.2026 (plan 2, step 1: «an own island has no colour close up, only a white coast»): the own
  // band runs along the coast too, and small own pieces are tinted. Only where the player owns land in
  // the tile's window (ownIn), only near and middle (far, every realm is filled anyway).
  function ownIn(own, n, hid) { for (let i = 0; i < n; i++) if (own[i] === hid) return true; return false; }
  // the water round the tile, WETB[lv] art pixels wide (1 water): from the neighbouring tiles of the
  // stage when they are made (the coast as painted), else from the map's fields (a coarser coast, only
  // at a seam whose neighbour is not there yet). Only the rim, in strips: above (bw × B), below (bw × B),
  // left (B × ah), right (B × ah); the worker puts the tile's own mask in between (G.PixMap.overlay)
  const WETB = [14, 7];   // (16.12.2026: as B in G.PixMap.overlay, room for the wider own band)
  function wetOf(g, t, k) {
    const B = WETB[t.lv], aw = t.cv.width, ah = t.cv.height, bw = aw + 2 * B, bh = ah + 2 * B, rim = new Uint8Array(2 * bw * B + 2 * B * ah);
    const W = g.W, H = g.H, LD = g.map.land;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const n = CACHE.get(keyOf(t.lv, t.tx + dx, t.ty + dy)), nm = n && n.maskA && n.aw ? n.maskA : null, nw = nm ? n.aw : 0, nh = nm ? (nm.length / nw) | 0 : 0;
      // the rim's part on that side
      const x0 = dx < 0 ? 0 : dx > 0 ? aw + B : B, x1 = dx < 0 ? B : dx > 0 ? bw : aw + B, y0 = dy < 0 ? 0 : dy > 0 ? ah + B : B, y1 = dy < 0 ? B : dy > 0 ? bh : ah + B;
      for (let y = y0; y < y1; y++) {
        const Y = t.ay0 + y - B, fy = Math.floor(Y / k), ly = nm ? Y - n.ay0 : 0;
        for (let x = x0; x < x1; x++) {
          const X = t.ax0 + x - B;
          let w = 0;
          if (nm) { const lx = X - n.ax0; w = lx >= 0 && ly >= 0 && lx < nw && ly < nh && nm[ly * nw + lx] === 0 ? 1 : 0; } else { const fx = Math.floor(X / k); w = fx < 0 || fy < 0 || fx >= W || fy >= H || LD[fy * W + fx] ? 0 : 1; }
          if (!w) continue;
          rim[y < B ? y * bw + x : y >= ah + B ? bw * B + (y - ah - B) * bw + x : 2 * bw * B + (x < B ? (y - B) * B + x : B * ah + (y - B) * B + x - aw - B)] = 1;
        }
      }
    }
    return rim;
  }
  // the own pieces of land smaller than S.smallN fields among the fields of the window (1; 0 else):
  // each piece is counted from one of its fields, the count stopping at S.smallN, so a job costs its
  // window and a few hundred fields, never the whole realm; worked out only with a new overlay, that is
  // when the realm changed there (verOf)
  let SMQ = null, SMS = null;
  function smallOf(g, hid, rx0, ry0, rw, rh) {
    const W = g.W, H = g.H, O = g.owner, LD = g.map.land, N = S.smallN, out = new Uint8Array(rw * rh), done = new Uint8Array(rw * rh);
    if (!SMQ || SMQ.length < N + 8) SMQ = new Int32Array(N + 8);
    const seen = new Set(), Q = SMQ;
    for (let y0 = 0; y0 < rh; y0++) for (let x0 = 0; x0 < rw; x0++) {
      const s = (ry0 + y0) * W + rx0 + x0;
      if (done[y0 * rw + x0] || O[s] !== hid || !LD[s]) continue;
      // count the piece (breadth first, the four neighbours as the game's)
      seen.clear(); seen.add(s);
      let n = 0, q = 0, big = false;
      Q[n++] = s;
      while (q < n) {
        const c = Q[q++], cx = c % W, cy = (c - cx) / W;
        for (let d = 0; d < 4; d++) {
          const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const u = ny * W + nx;
          if (O[u] !== hid || !LD[u] || seen.has(u)) continue;
          if (n >= N) { big = true; break; }
          seen.add(u); Q[n++] = u;
        }
        if (big) break;
      }
      if (!big) {
        for (let i = 0; i < n; i++) { const c = Q[i], cx = c % W - rx0, cy = ((c / W) | 0) - ry0; if (cx >= 0 && cy >= 0 && cx < rw && cy < rh) { out[cy * rw + cx] = 1; done[cy * rw + cx] = 1; } }
        continue;
      }
      // a big piece: its fields in the window (joined inside it) are done, none counted again
      if (!SMS || SMS.length < rw * rh) SMS = new Int32Array(rw * rh);
      let m = 0;
      SMS[m++] = y0 * rw + x0; done[y0 * rw + x0] = 1;
      while (m) {
        const c = SMS[--m], cx = c % rw, cy = (c - cx) / rw;
        for (let d = 0; d < 4; d++) {
          const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (nx < 0 || ny < 0 || nx >= rw || ny >= rh) continue;
          const v = ny * rw + nx, u = (ry0 + ny) * W + rx0 + nx;
          if (done[v] || O[u] !== hid || !LD[u]) continue;
          done[v] = 1; SMS[m++] = v;
        }
      }
    }
    return out;
  }
  // the overlay job of a tile: everything G.PixMap.overlay needs, copied (the game goes on meanwhile)
  function ovJob(g, t, K, viewObj) {
    const k = kOf(K, t.lv), aw = t.cv.width, ah = t.cv.height, W = g.W, H = g.H;
    // the tiles round it that the rounding reads: 2 on each side, with cells (plan 5) 4 cells and one more
    const CL = g.zell ? G.CELL : 0, mg = CL ? (S.rework ? 7 : 5) * CL : 2;
    const rx0 = Math.max(0, Math.floor(t.ax0 / k) - mg), ry0 = Math.max(0, Math.floor(t.ay0 / k) - mg);
    const rx1 = Math.min(W, Math.ceil((t.ax0 + aw) / k) + mg), ry1 = Math.min(H, Math.ceil((t.ay0 + ah) / k) + mg), rw = rx1 - rx0, rh = ry1 - ry0;
    const own = new Uint16Array(rw * rh), O = g.owner, LD = g.map.land, lnd = new Uint8Array(rw * rh);
    for (let y = 0; y < rh; y++) { const r = (ry0 + y) * W + rx0; for (let x = 0; x < rw; x++) { own[y * rw + x] = O[r + x]; lnd[y * rw + x] = LD[r + x] ? 1 : 0; } }   // (round 7: the water has no say in a realm's shape)
    let fog = null;
    const FG = viewObj.fogGrid;
    if (FG) {
      const CS = G.POST.cell, CW = viewObj.fogCW, CH = Math.ceil(H / CS);
      const cx0 = Math.max(0, Math.floor(rx0 / CS) - 2), cy0 = Math.max(0, Math.floor(ry0 / CS) - 2), cx1 = Math.min(CW, Math.ceil(rx1 / CS) + 2), cy1 = Math.min(CH, Math.ceil(ry1 / CS) + 2);   // (round 6: two cells on, the B-spline of the fog's edge reaches that far)
      const cw = cx1 - cx0, ch = cy1 - cy0, grid = new Float32Array(cw * ch);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) grid[y * cw + x] = FG[(cy0 + y) * CW + cx0 + x] / 255;
      fog = { cs: CS, grid: grid, cx0: cx0, cy0: cy0, cw: cw, ch: ch };
    }
    const hid = g.human ? g.human.id : -1, mine = hid > 0 && t.lv < 2 && ownIn(own, rw * rh, hid), t0 = mine ? perf.now() : 0;
    const wet = mine && lnd.indexOf(0) >= 0 ? wetOf(g, t, k) : null, small = mine ? smallOf(g, hid, rx0, ry0, rw, rh) : null;
    if (mine) { const dt = perf.now() - t0; PW.stats.ownMs = Math.max(PW.stats.ownMs || 0, dt); PW.stats.ownN = (PW.stats.ownN || 0) + 1; PW.stats.ownSum = (PW.stats.ownSum || 0) + dt; }   // (plan 2, step 1: their cost on the page, test/ausbreitung.js)
    return { aw: aw, ah: ah, ax0: t.ax0, ay0: t.ay0, k: k, cell: CL, lv: t.lv, own: own, lnd: lnd, rx0: rx0, ry0: ry0, rw: rw, rh: rh, W: W, H: H, pal: palOf(g), h: hid,
      wet: wet, wetB: WETB[t.lv] || 0, small: small, smallA: S.smallA, smallMidA: S.smallMidA, coast: S.coast, coastA: S.coastA, foeBand: S.foeBand, foeA: S.foeA, ownBand: S.ownBand, ownBandMid: S.ownBandMid, ownSat: S.ownSat, satF: S.satF || 0, fogA: S.fogA, fogC: S.fogC,
      mask: t.maskA.slice(), fog: fog, tint: S.tint, tintMid: S.tintMid, fillFar: S.fillFar, border: S.border, band: S.band, bandA: S.bandA, fill: !!S.fill, fillNear: S.fillNear, fillMid: S.fillMid, neu: !!S.rework };
  }
  // (review 6: right after the start, tiles still waiting for their overlay showed the stand-in fog
  // as squares for a few seconds) up to two overlay workers, each with its own queue; they hold no map
  let OVW = null, OVFIRST = false;
  // 15.12.2026 (Blackout: «die Ausbreitung kommt ruckartig, Ding, Ding, Ding»): the overlays of the
  // tiles in view are asked for together once per beat (S.ovBeat; before: each tile at most every
  // 300 ms, each at its own time) and put in place together (PEND, ovFlush); on the graphics card the
  // old one then fades into the new over S.ovFadeMs (t.ovOld, the shader's uP), so the border glides
  // instead of jumping. Display only.
  // 16.12.2026 (Playtest: «the tiles load at different speeds, for a moment my land is further on one
  // tile than on the next, lines at the edge»; test/grenznaht.js: in 96 % of the frames tiles side by
  // side showed moments up to a second apart): each tile asked when its last job was done, so each at
  // its own tick. Now in rounds (RND): every ovBeat ms, once the last round is in place, all tiles in
  // view whose land changed ask in the same frame (the same tick of the game), and they are put in
  // place together when all are back (at most ovHold ms later). A tile with no overlay yet asks at once.
  const PEND = [], FADING = [];
  let PENDAT = 0;
  const RND = { id: 0, open: false, at: 0, n: 0, next: 0 };
  // the fade lasts as long as the time since the round before (at least ovFadeMs, at most 0.6 s): a slow
  // device's border glides all the time instead of standing still between short fades
  let FADEMS = S.ovFadeMs, LASTPUT = 0;
  function rndStart(now) {
    RND.open = false;
    if (RND.n > 0 && now - RND.at > 4000) RND.n = 0;   // (a worker that never answered: do not wait for ever)
    if (RND.n > 0 || PEND.length || now < RND.next) return;
    RND.id++; RND.open = true; RND.at = now; RND.next = now + S.ovBeat;
  }
  // an overlay into its tile; the one it replaces stays for the fade (only on the graphics card, and
  // only when both have the same fog: a fog coming or going changes at once)
  function ovPut(t, img, ver, fog) {
    const old = t.ov;
    if (old && GLX.on && S.ovFadeMs > 0 && !!t.ovFog === !!fog && old.width === img.width && old.height === img.height) {
      if (t.ovOld) freeImg(t.ovOld);
      t.ovOld = old; t.ovOldAt = perf.now(); PW.stats.fades = (PW.stats.fades || 0) + 1; if (FADING.indexOf(t) < 0) FADING.push(t);
    } else if (old) freeImg(old);
    t.ov = img;
    if (!t.road && !img.getContext) { img.__own = t; img.__f = 'ov'; }   // (round 12: on a tile with roads the overlay is laid over them again, PW.reOverlay, in 2D: its bitmap stays)
    t.ovVer = ver; t.ovFog = fog; t.ovTick = t.ovWantTick; swapNote();
  }
  // the overlays of a beat in place together: when no tile of that beat is still in work, or after S.ovHold
  function ovFlush(now) {
    if (!PEND.length) return;
    if (RND.n > 0 && now - RND.at < S.ovHold) return;
    FADEMS = S.ovFadeMs > 0 ? Math.max(S.ovFadeMs, Math.min(600, now - LASTPUT)) : 0; LASTPUT = now;
    for (const t of PEND) {
      const img = t.ovNew; t.ovNew = null;
      if (!img) continue;
      if (CACHE.get(keyOf(t.lv, t.tx, t.ty)) !== t) { freeImg(img); continue; }
      ovPut(t, img, t.ovNewVer, t.ovNewFog);
    }
    PEND.length = 0; PENDAT = 0;
  }
  // old overlays whose fade is over go, also of tiles not drawn any more
  function fadeSweep(now) {
    let n = 0;
    for (const t of FADING) { if (t.ovOld && now - t.ovOldAt >= FADEMS) { freeImg(t.ovOld); t.ovOld = null; } if (t.ovOld) FADING[n++] = t; }
    FADING.length = n;
  }
  const OVBUSY = [];   // all tiles in work (PW.clear empties it)
  // 16.12.2026: the jobs wait here, not in the worker, and a worker gets one at a time; a tile with no
  // overlay yet goes first (before, it waited behind a whole round, up to 2 s without its realms when
  // it came into view: «the land is gone, then it comes back»). OVFN: such jobs not answered yet.
  const OVQ = [];
  let OVFN = 0;
  function ovPump() {
    if (!OVW || !OVQ.length) return;
    for (const slot of OVW) {
      if (slot.busy.length || !OVQ.length) continue;
      let i = 0;
      while (i < OVQ.length && !OVQ[i].first) i++;
      if (i === OVQ.length) i = 0;
      const j = OVQ[i];
      OVQ.splice(i, 1);
      slot.busy.push(j.t);
      slot.w.postMessage(j.m, j.tr);
    }
  }
  function ovWorker() {
    if (OVW !== null) return OVW;
    OVW = false;
    if (!workers().length) return OVW;   // the same code as the tile workers, without a map
    try {
      const pre = 'globalThis.G = ' + JSON.stringify({ CLIMATE: G.CLIMATE, PIX_VIEW: G.PIX_VIEW, PIX_STYLE: G.PIX_STYLE, PIX_PAL: G.PIX_PAL, PIX_PAL_MAP: G.PIX_PAL_MAP }) + ';\n';
      const url = URL.createObjectURL(new Blob([pre + G.PIXMAP_SRC + '\n(' + workerMain.toString() + ')();'], { type: 'text/javascript' }));
      const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2, n = SPARK ? 1 : Math.max(1, Math.min(2, cores - 3));   // (beside the tile workers: two from 5 cores)
      const pool = [];
      for (let i = 0; i < n; i++) {
        const w = new Worker(url), slot = { w: w, busy: [] };
        w.onmessage = function (e) {
          const m = e.data, t = slot.busy.shift();
          if (!t) return;
          const k = OVBUSY.indexOf(t);
          if (k >= 0) OVBUSY.splice(k, 1);
          t.ovBusy = false;
          if (t.ovFirst) { t.ovFirst = false; OVFN = Math.max(0, OVFN - 1); }
          ovPump();
          const rnd = t.ovRnd === RND.id && RND.n > 0;
          if (rnd) RND.n--;
          t.ovRnd = undefined;
          if (m.err) { PW.stats.ovErr = m.err; return; }
          if (m.ms) { PW.stats.ovMs = Math.max(PW.stats.ovMs || 0, m.ms); PW.stats.ovN = (PW.stats.ovN || 0) + 1; PW.stats.ovSum = (PW.stats.ovSum || 0) + m.ms; }   // (the overlay's time in its worker, test/ausbreitung.js)
          if (m.gen !== GEN) return;
          if (CACHE.get(keyOf(t.lv, t.tx, t.ty)) !== t) { if (m.bm && m.bm.close) m.bm.close(); return; }   // (the tile was made again meanwhile and has the overlay, PW.draw asks anew)
          let img = m.bm;
          if (!img) { const cv = document.createElement('canvas'); cv.width = t.cv.width; cv.height = t.cv.height; const cx = cv.getContext('2d'), im = cx.createImageData(cv.width, cv.height); new Uint32Array(im.data.buffer).set(m.px); cx.putImageData(im, 0, 0); img = cv; }
          // 15.12.2026: a tile that has an overlay waits for the others of its round (ovFlush), so the
          // front moves in one step on the whole screen; one without any gets it at once
          if (t.ov && rnd) { if (t.ovNew) freeImg(t.ovNew); t.ovNew = img; t.ovNewVer = t.ovWant; t.ovNewFog = t.ovFogWant; if (PEND.indexOf(t) < 0) PEND.push(t); if (!PENDAT) PENDAT = perf.now(); }
          else ovPut(t, img, t.ovWant, t.ovFogWant);
        };
        pool.push(slot);
      }
      OVW = pool;
    } catch (e) { OVW = false; }
    return OVW;
  }
  // ---------------------------------------------------------------- the travelling border (23.12.2026)
  // Blackout: «when you attack there are so few ticks, and then all at once it jerks ahead», «sometimes you
  // see squares». With the switch «Stücke 4×4» (game.zell) the overlay of a near or middle tile is no more
  // worked out in a worker and faded into the next one (0.2 to over 1 s a round, the front stood still and
  // then dissolved into its new place): the graphics card works it out itself, into the tile's overlay
  // texture, at every beat at which the front there moves (G.Front, src/06a_front.js). A tile at rest
  // costs nothing. Three passes: the realm of every field, of every art pixel (with a rim), then the lines, bands, tints and the
  // fog by the same rules as G.PixMap.overlay (src/06h_pixmap.js; change both together). Without a graphics
  // card, without the switch and in the medieval look (its roads lie under the overlay in 2D) as before.
  // When the device cannot keep up, the front is drawn every 2nd to 4th beat, all tiles in the same one;
  // when that is not enough either, the workers do it again.
  const LIVE = { f: null, p: null, bad: false, ver: null, until: null, bw: 0, bh: 0, now: 0, go: true, every: 1, slow: 0, lazy: null, soft: undefined, gap: 16, last: 0, n: 0, list: new Set(), pal: null, palT: null, fogT: null, fogN: -1, fogG: null, sm: null, rt: null, rw: 0, rh: 0, ft: null, fw: 0, beat: -1, ms: 0, sum: 0, z: 0, zAt: -1e9 };
  function liveOn(g, lv) {
    if (!(g.zell && lv < 2 && GLX.on && !LIVE.bad && G.Front && townsOwn()) || /[?&]live=0/.test(LOCS)) return false;
    if (LIVE.soft === undefined) {
      // a graphics card worked out by the processor would take the time from the game itself: the old way
      // there (?live=1: here too, for the tests)
      const gl = GLX.gl, info = gl.getExtension('WEBGL_debug_renderer_info');
      LIVE.soft = !/[?&]live=1/.test(LOCS) && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '');
    }
    return !LIVE.soft;
  }
  const LOCS = typeof location !== 'undefined' ? location.search : '';
  // how many beats of the front (16 ms) a picture of it waits: at least EVERY0, while the zoom moves at least
  // EVERYZ (single tiles are not to be seen then, and every tile of the picture would be worked out anew),
  // and so many that the work on the page stays under LIVEPART of the time (24.12.2026)
  const EVERY0 = SPARK ? 6 : 1, EVERYZ = SPARK ? 12 : 6, LIVEPART = 0.1;
  const RB = [14, 7];   // the rim, as B in G.PixMap.overlay
  // the realm + 1 of every tile (field) of a landscape tile with a rim, then of every art pixel (that of its tile)
  const FS_FIELD = function () { return `#version 300 es
precision highp float; precision highp int;
uniform vec2 uF0; uniform float uC;
out uvec4 outO;
${G.Front.GLSL}
void main() { outO = uvec4(uint(frontAt((uF0 + gl_FragCoord.xy) / uC) + 1), 0u, 0u, 1u); }`; };
  const FS_REALM = function () { return `#version 300 es
precision highp float; precision highp int;
uniform highp usampler2D uFld; uniform vec2 uAt, uF0; uniform float uK;
out uvec4 outO;
void main() { outO = uvec4(texelFetch(uFld, ivec2(floor((uAt + gl_FragCoord.xy) / uK - uF0)), 0).r, 0u, 0u, 1u); }`; };
  const FS_OVER = `#version 300 es
precision highp float; precision highp int;
uniform highp usampler2D uO;       // the realm + 1 (0 water) of each art pixel, with the rim B
uniform sampler2D uMask;           // the ground of each art pixel with the rim: 0 water, 1 land, 2 a building's, 3 land in the rim
uniform sampler2D uPal; uniform sampler2D uSmall; uniform sampler2D uFog;
uniform ivec2 uA0, uR0, uRN, uFogN;
uniform int uB, uLv, uH, uWet, uHasSmall, uHasFog, uFill, uNeu;
uniform float uK, uCS;
uniform int uBwA, uBandA, uFW, uCW, uBo;
uniform float uBA, uTint, uFillA, uSmA, uCoastA, uFoeA, uSat, uOwnSat, uFogA;
uniform vec3 uFogC;
out vec4 outc;
int at(ivec2 p) { return int(texelFetch(uO, p + uB, 0).r) - 1; }
float mk(ivec2 p) { return floor(texelFetch(uMask, p + uB, 0).r * 255.0 + 0.5); }
vec3 pal(int o) { return texelFetch(uPal, ivec2(o & 1023, o >> 10), 0).rgb; }
vec3 sat(vec3 c, float s) { float y = (c.r + c.g + c.b) / 3.0; return clamp(y + (c - y) * s, 0.0, 1.0); }
bool foe(int q, int o) { return q >= 0 && q != o; }
// «Rework» (28.12.2026, Lenno: «up there I suddenly lost land»): the realm of a field of water at a strait is that of one bank;
// no border runs against it on the other bank
bool dry(ivec2 p) { return uNeu == 0 || mk(p) != 0.0; }
// the seen share round p (cells): the cubic B-spline over 4 × 4 cells, in four reads of the smoothed texture
float seen(vec2 p) {
  vec2 i = floor(p), t = p - i, u = 1.0 - t, a = u * u * u / 6.0, b = (3.0 * t * t * t - 6.0 * t * t + 4.0) / 6.0, d = t * t * t / 6.0, c = 1.0 - a - b - d, g0 = a + b, g1 = c + d, n = vec2(uFogN);
  vec2 h0 = (i - 0.5 + b / g0) / n, h1 = (i + 1.5 + d / g1) / n;
  return g0.y * (g0.x * texture(uFog, h0).r + g1.x * texture(uFog, vec2(h1.x, h0.y)).r) + g1.y * (g0.x * texture(uFog, vec2(h0.x, h1.y)).r + g1.x * texture(uFog, h1).r);
}
vec4 realm(ivec2 p, float m) {
  // (25.12.2026: over a river, 3 or 5, the border runs on: lines whole, the band at RIVA, no colour beyond it)
  bool riv = m == 3.0 || m == 5.0;
  if (m != 1.0 && m != 4.0 && !riv) return vec4(0.0);
  int o = at(p);
  if (o <= 0) return vec4(0.0);
  bool mine = o == uH;
  // the way to the next realm: along the axes and the diagonals, so a slanting line is as wide as a straight one
  int reach = mine ? uB : min(uB, 3 + max(uBandA, uFW)), other = 0; float d = 99.0;
  for (int r = 1; r <= reach; r++) {
    float R = float(r);
    if (R >= d) break;
    int a = at(p - ivec2(r, 0)), b = at(p + ivec2(r, 0)), c = at(p - ivec2(0, r)), e = at(p + ivec2(0, r));
    if (foe(a, o) && dry(p - ivec2(r, 0))) { d = R; other = a; break; } if (foe(b, o) && dry(p + ivec2(r, 0))) { d = R; other = b; break; }
    if (foe(c, o) && dry(p - ivec2(0, r))) { d = R; other = c; break; } if (foe(e, o) && dry(p + ivec2(0, r))) { d = R; other = e; break; }
    float D = R * 1.4142;
    if (D < d && r * 7 <= reach * 5) {
      a = at(p + ivec2(r, r)); b = at(p + ivec2(-r, r)); c = at(p + ivec2(r, -r)); e = at(p - ivec2(r, r));
      if (foe(a, o) && dry(p + ivec2(r, r))) { d = D; other = a; } else if (foe(b, o) && dry(p + ivec2(-r, r))) { d = D; other = b; } else if (foe(c, o) && dry(p + ivec2(r, -r))) { d = D; other = c; } else if (foe(e, o) && dry(p - ivec2(r, r))) { d = D; other = e; }
    }
  }
  int dist = int(d);
  if (riv && (mine ? d - float(uBwA) - 1.0 > float(uBo) : dist > max(2 + uBandA, other != uH ? (uLv > 0 ? 1 : 2) + uFW : 0))) return vec4(0.0);
  float ra = riv ? ${G.PixMap.RIVA} : 1.0;
  vec3 rgb = pal(o), dk = rgb * 0.55, st = sat(rgb, uSat);
  if (mine) {
    vec3 RIM = uNeu == 1 ? mix(rgb, vec3(1.0), 0.42) : vec3(250.0, 248.0, 244.0) / 255.0;   // (25.12.2026, «the borders glow like neon»: a matt light line of the own colour, no white one)
    float fa = uFill == 1 ? max(uTint, uFillA) : uTint;
    if (uHasSmall == 1) {
      ivec2 s = ivec2(floor((vec2(uA0 + p) + 0.5) / uK)) - uR0; bool sm = false;
      for (int k = 0; k < 9 && !sm; k++) { ivec2 q = s + ivec2(k % 3 - 1, k / 3 - 1); if (q.x >= 0 && q.y >= 0 && q.x < uRN.x && q.y < uRN.y && texelFetch(uSmall, q, 0).r > 0.0) sm = true; }
      if (sm) fa = max(fa, uSmA);
    }
    float ca = 0.0;
    if (uWet == 1) for (int r = 1; r <= uCW; r++) if (mk(p - ivec2(r, 0)) == 0.0 || mk(p + ivec2(r, 0)) == 0.0 || mk(p - ivec2(0, r)) == 0.0 || mk(p + ivec2(0, r)) == 0.0) {
      ca = uCoastA - (uCoastA - (uLv > 0 ? 0.7 : 0.5)) * float(r - 1) / float(max(1, uCW - 1)); break;
    }
    if (dist == 1) return vec4(uLv > 0 ? dk : RIM, 1.0);
    if (uLv > 0 && dist == 2) return vec4(RIM, 1.0);
    if (uLv == 0 && dist <= uBwA + 1) return vec4(dk, 1.0);
    float k0 = d - float(uBwA) - 1.0;
    if (k0 <= float(uBo)) return vec4(sat(rgb, uOwnSat), ra * max(max(fa, ca), (uNeu == 1 ? 0.72 : 0.95) - (uNeu == 1 ? 0.34 : 0.45) * max(0.0, k0 - 1.0) / float(max(1, uBo - 1))));
    return ca > fa ? vec4(st, ca) : vec4(uFill == 1 ? st : rgb, fa);
  }
  float fa = uFill == 1 ? max(uTint, uFillA) : uTint;
  if (other != uH && dist == 1) return vec4(dk, 1.0);
  if (other != uH && dist == 2 && uLv == 0) return uNeu == 1 ? vec4(mix(rgb, vec3(1.0), 0.25), 190.0 / 255.0) : vec4(mix(st, vec3(1.0), 0.55), 225.0 / 255.0);
  if (other > 0 && other != uH) {
    int k1 = dist - (uLv > 0 ? 2 : 3);
    if (k1 >= 0 && k1 < uFW) return vec4(st, ra * max(fa, uFoeA - 0.2 * float(k1) / float(max(1, uFW - 1))));
  }
  return dist <= 2 + uBandA ? vec4(st, ra * max(uBA * 0.7, fa)) : vec4(uFill == 1 ? st : rgb, ra * fa);
}
// (24.12.2026: a soft edge, the same as G.PixMap.fogVeil; before frayed by three layers of noise)
vec4 fogged(ivec2 p, vec4 c) {
  float s = 1.0 - smoothstep(0.08, 0.92, seen((vec2(uA0 + p) + 0.5) / uK / uCS - 0.5));
  if (s <= 0.0) return c;
  vec4 c0 = c;
  if (uLv == 0 && c.a * 255.0 >= (uFill == 1 ? 200.0 : 80.0)) c.a = uFill == 1 ? uFillA : uTint * 0.25;
  float ca = uLv > 0 || uFill == 1 ? c.a : c.a * 0.33,   // (27.12.2026: with «Länder einfärben» the colour stays in the fog too, before it went away up close)
    A = uFogA + ca * (1.0 - uFogA), a = mix(c0.a, A, s);
  return vec4(mix(c0.rgb * c0.a, mix(c.rgb, uFogC, uFogA / A) * A, s) / a, a);
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = realm(p, mk(p));
  if (uHasFog == 1) c = fogged(p, c);
  outc = vec4(c.rgb * c.a, c.a);
}`;
  // changed fields: which cells begin to go over, and the tiles they touch
  function liveMark(g, dirty, n) {
    const f = LIVE.f;
    if (!f || f.g !== g) return;
    const now = perf.now();
    for (let i = 0; i < n; i++) { const t = dirty[i]; if (f.mark(t, now)) { const x = t % g.W; liveArea((x / f.C) | 0, ((t - x) / g.W / f.C) | 0); } }
  }
  // the squares of S.tile fields the picture of cell (bx, by) reaches (the lines at a border reach up to a cell further)
  function liveArea(bx, by) {
    const C = G.CELL, R = G.Front.REACH + 1, F = S.tile;
    const x0 = Math.max(0, Math.floor((bx - R) * C / F)), x1 = Math.min(LIVE.bw - 1, Math.floor((bx + R + 1) * C / F)), y0 = Math.max(0, Math.floor((by - R) * C / F)), y1 = Math.min(LIVE.bh - 1, Math.floor((by + R + 1) * C / F));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) LIVE.ver[y * LIVE.bw + x]++;
  }
  function liveFree() {
    const gl = GLX.gl, L = LIVE;
    if (L.f) L.f.free();
    if (gl && !gl.isContextLost()) for (const t of [L.palT, L.fogT, L.sm, L.rt, L.ft]) if (t) gl.deleteTexture(t);
    L.f = L.pal = L.palT = L.fogT = L.fogG = L.sm = L.rt = L.ft = null; L.beat = -1; L.now = L.ms = L.sum = 0; L.fogN = -1; L.rw = L.rh = L.fw = 0; L.list.clear();
  }
  // once a frame, before the tiles are drawn: is this a frame of the front, and the cells for its time
  function liveFrame(g, lv, z) {
    const L = LIVE;
    if (L.lazy && L.lazy !== g) L.bad = L.lazy = false;   // (too slow in the game before: a new one tries again)
    if (!liveOn(g, 0)) { if (L.f) liveFree(); return; }
    if (!L.f || L.f.g !== g) {
      liveFree();
      L.f = new G.Front(g); L.bw = Math.ceil(g.W / S.tile); L.bh = Math.ceil(g.H / S.tile); L.ver = new Uint32Array(L.bw * L.bh); L.every = EVERY0; L.gap = 16; L.slow = 0;
    }
    const now = perf.now();
    // the pace: frames further apart than 1/42 s while the front moves: half as many pictures of it, down to
    // every 8th beat, than 1/25 s down to every 16th; quick ones: more again (a phone starts at EVERY0)
    const dt = now - L.last; L.last = now;
    if (dt > 0 && dt < 1000 && L.f.anim.length) {
      L.gap += (dt - L.gap) * 0.1;
      if (++L.n % 30 === 0) { if (L.gap > 40 ? L.every < (S.rework && !SPARK ? 4 : 16) : L.gap > 24 && L.every < (S.rework && !SPARK ? 4 : 8)) { L.every *= 2; L.slow = 0; }
        else if (L.gap > 80 && lv < 2 && ++L.slow > 5 && !/[?&]live=1/.test(LOCS)) { L.bad = true; L.lazy = g; liveFree(); return; }   // (still under 13 pictures a second after some 20 s: the workers again)
        else if (L.every > EVERY0 && L.gap < (L.every > 8 ? 30 : 18)) L.every /= 2; }
    }
    // the front steps in its beat (Front.BEAT): between two beats no tile is worked out
    if (z !== L.z) { L.z = z; L.zAt = now; }
    const n = Math.max(L.every, now - L.zAt < 200 ? EVERYZ : 1, Math.min(16, Math.ceil(L.ms / (G.Front.BEAT * LIVEPART))));
    G.Front.far = Math.max(lv < 2 ? 8 : 4, n);   // (under the landscape the far map only keeps up)
    const bt = G.Front.beat(now);
    L.go = !(bt - L.beat < n && bt >= L.beat);
    if (!L.go) return;
    L.ms += (L.sum - L.ms) * 0.3; L.sum = 0;
    L.beat = bt; L.now = now;
    L.f.step(now, liveArea);
    if (L.f.box[2] > L.f.box[0]) try { L.f.render(GLX.gl, now); } catch (e) { liveBad(e); } finally { glBack(); }
    L.sum += perf.now() - now;
  }
  // how the fog may move (View.fogShow): 0 in small steps, 1 in one step (a phone, a slow device, no
  // graphics card), 2 not now (the view zooms)
  PW.fogCalm = function (now) {
    const L = LIVE;
    if (L.f && perf.now() - L.zAt < 300) return 2;
    return SPARK || !L.f || L.bad || L.every > 1 || L.ms > G.Front.BEAT * LIVEPART ? 1 : 0;
  };
  function liveBad(e) { LIVE.bad = true; if (typeof console !== 'undefined') console.warn('Grenze ohne Grafikkarte:', e.message); }
  // the tile painter's state again after passes of one's own
  function glBack() {
    const gl = GLX.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(GLX.pr); gl.bindVertexArray(GLX.vao); gl.enable(gl.BLEND);
    gl.viewport(0, 0, GLX.w || GLX.cv.width, GLX.h || GLX.cv.height);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    GLX.bound[0] = GLX.bound[1] = GLX.bound[2] = null; GLX.unit = -1;
  }
  // the mask with its rim (the water round the tile from its neighbours, wetOf), made again when one of them changed
  function liveMask(g, t, k, e) {
    let key = '' + t.stamp;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = dx || dy ? CACHE.get(keyOf(t.lv, t.tx + dx, t.ty + dy)) : null; key += n && n.maskA ? '.' + n.stamp : '.'; }
    if (e.mt && e.mk === key) return;
    const B = RB[t.lv], aw = t.aw, ah = (t.maskA.length / aw) | 0, bw = aw + 2 * B, bh = ah + 2 * B, m = new Uint8Array(bw * bh), M = t.maskA, R = wetOf(g, t, k);
    let wet = 0;
    for (let y = 0; y < bh; y++) {
      const r = y * bw, inn = y >= B && y < ah + B;
      for (let x = 0; x < bw; x++) {
        let v;
        if (inn && x >= B && x < aw + B) v = M[(y - B) * aw + x - B];
        else v = R[y < B ? r + x : !inn ? bw * B + (y - ah - B) * bw + x : 2 * bw * B + (x < B ? (y - B) * B + x : B * ah + (y - B) * B + x - aw - B)] ? 0 : 3;
        if (!v) wet = 1;
        m[r + x] = v;
      }
    }
    const gl = GLX.gl;
    gl.activeTexture(gl.TEXTURE1); G.Front.plain(gl); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (e.mt) gl.deleteTexture(e.mt);
    e.mt = G.Front.tex(gl, gl.R8, bw, bh, gl.RED, gl.UNSIGNED_BYTE, m); e.mk = key; e.wet = wet;
  }
  function liveKey(g, t, viewObj) {
    const n = Math.round(fieldsOf(t.lv) / S.tile); let v = 0;
    for (let y = t.ty * n; y < Math.min(LIVE.bh, (t.ty + 1) * n); y++) for (let x = t.tx * n; x < Math.min(LIVE.bw, (t.tx + 1) * n); x++) v += LIVE.ver[y * LIVE.bw + x];
    const FG = viewObj.fogGrid;
    let f = 1;
    if (FG) {
      const CS = G.POST.cell, CW = viewObj.fogCW, CH = Math.ceil(g.H / CS), F = fieldsOf(t.lv);
      const c1 = Math.min(CW - 1, Math.ceil((t.tx + 1) * F / CS) + 1), r1 = Math.min(CH - 1, Math.ceil((t.ty + 1) * F / CS) + 1);
      for (let y = Math.max(0, Math.floor(t.ty * F / CS) - 2); y <= r1; y++) for (let x = Math.max(0, Math.floor(t.tx * F / CS) - 2); x <= c1; x++) f = (Math.imul(f, 31) + FG[y * CW + x]) | 0;
    }
    // (the neighbours too: their water makes the rim of the mask, liveMask)
    let nb = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n2 = CACHE.get(keyOf(t.lv, t.tx + dx, t.ty + dy)); nb = (nb * 31 + (n2 ? n2.stamp : 0)) | 0; }
    return v + ':' + (FG ? f : '-') + (S.fill ? 'F' : '') + ':' + t.stamp + ':' + nb;
  }
  // the overlay of tile t from the graphics card, up to date in the frames of the front
  function liveOv(g, t, K, viewObj) {
    let tok = t.ov;
    const has = tok && tok.live && GLX.tex.has(tok);
    // (all tiles always show the front of the same beat, LIVE.now: also one that comes into view between two beats
    // with a picture of long ago)
    if (has && t.liveT === LIVE.now && t.ovFog === !!viewObj.fogGrid) return tok;
    const t0 = perf.now(), key = liveKey(g, t, viewObj);
    if (has && t.ovVer === key) { LIVE.sum += perf.now() - t0; t.liveT = LIVE.now; return tok; }
    const gl = GLX.gl, aw = t.aw, ah = (t.maskA.length / aw) | 0, k = kOf(K, t.lv), B = RB[t.lv], L = LIVE;
    try {
      if (!L.p) {
        L.p = { f: G.Front.prog(gl, G.Front.VS, FS_FIELD()), f0: gl.createFramebuffer(), r: G.Front.prog(gl, G.Front.VS, FS_REALM()), o: G.Front.prog(gl, G.Front.VS, FS_OVER), vao: gl.createVertexArray(), f1: gl.createFramebuffer(), f2: gl.createFramebuffer() };
      }
      gl.activeTexture(gl.TEXTURE0); G.Front.plain(gl); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (!has) {
        if (tok) freeImg(tok);
        if (t.ovOld) { freeImg(t.ovOld); t.ovOld = null; }
        tok = { width: aw, height: ah, __v: 0, gltok: true, live: true, t: t };
        GLX.tex.set(tok, { t: G.Front.tex(gl, gl.RGBA8, aw, ah, gl.RGBA, gl.UNSIGNED_BYTE), v: 0, filt: gl.NEAREST, w: aw, h: ah, used: GLX.frame });
        t.ov = tok;
      }
      tok.t = t;
      const e = GLX.tex.get(tok), bw = aw + 2 * B, bh = ah + 2 * B;
      liveMask(g, t, k, e);
      gl.activeTexture(gl.TEXTURE0);
      if (L.rw < bw || L.rh < bh) {
        if (L.rt) gl.deleteTexture(L.rt);
        L.rw = Math.max(L.rw, bw); L.rh = Math.max(L.rh, bh);
        L.rt = G.Front.tex(gl, gl.R16UI, L.rw, L.rh, gl.RED_INTEGER, gl.UNSIGNED_SHORT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, L.p.f1); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, L.rt, 0);
      }
      const M = Math.ceil(B / k) + 2, fn = fieldsOf(t.lv) + 2 * M, fx0 = t.tx * fieldsOf(t.lv) - M, fy0 = t.ty * fieldsOf(t.lv) - M;
      if (L.fw < fn) {
        if (L.ft) gl.deleteTexture(L.ft);
        L.fw = fn; L.ft = G.Front.tex(gl, gl.R16UI, fn, fn, gl.RED_INTEGER, gl.UNSIGNED_SHORT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, L.p.f0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, L.ft, 0);
      }
      // the colours, the fog, the small own pieces
      const pal = palOf(g);
      if (L.pal !== pal || !L.palT) {
        const rows = Math.max(1, Math.ceil(pal.length / 1024)), d = new Uint32Array(rows * 1024); d.set(pal);
        if (L.palT) gl.deleteTexture(L.palT);
        L.palT = G.Front.tex(gl, gl.RGBA8, 1024, rows, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer)); L.pal = pal;
      }
      const FG = viewObj.fogGrid, CS = G.POST.cell, fw = viewObj.fogCW, fh = Math.ceil(g.H / CS);
      if (FG && (L.fogN !== viewObj.fogScanN || L.fogG !== FG || !L.fogT)) {
        if (L.fogT) gl.deleteTexture(L.fogT);
        L.fogT = G.Front.tex(gl, gl.R8, fw, fh, gl.RED, gl.UNSIGNED_BYTE, FG);
        for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);   // (FS_OVER: the B-spline in four reads)
        L.fogN = viewObj.fogScanN; L.fogG = FG;
      }
      const F = fieldsOf(t.lv), rx = t.tx * F, ry = t.ty * F, rw = Math.min(F, g.W - rx), rh = Math.min(F, g.H - ry), hid = g.human ? g.human.id : -1;
      if (hid > 0 && (!e.sa || L.now - e.sa > S.ovBeat || !L.f.anim.length)) {   // (a flood over the fields: no more often than the overlays before)
        e.sa = L.now; e.st = 0;
        const own = new Uint8Array(rw * rh);
        let any = false;
        for (let y = 0; y < rh && !any; y++) for (let x = 0, r = (ry + y) * g.W + rx; x < rw; x++) if (g.owner[r + x] === hid) { any = true; break; }
        if (any) {
          const sm = smallOf(g, hid, rx, ry, rw, rh);
          let one = false;
          for (let i = 0; i < own.length; i++) if (sm[i]) { own[i] = 255; one = true; }
          if (one) { if (e.sm) gl.deleteTexture(e.sm); e.sm = G.Front.tex(gl, gl.R8, rw, rh, gl.RED, gl.UNSIGNED_BYTE, own); e.st = 1; }
        }
      }
      gl.bindVertexArray(L.p.vao); gl.disable(gl.BLEND);
      // 1. the realms of the fields, then of the art pixels
      gl.bindFramebuffer(gl.FRAMEBUFFER, L.p.f0); gl.viewport(0, 0, fn, fn); gl.useProgram(L.p.f.p);
      gl.uniform2f(L.p.f.u.uF0, fx0, fy0); gl.uniform1f(L.p.f.u.uC, L.f.C); L.f.bind(gl, L.p.f.u, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, L.p.f1); gl.viewport(0, 0, bw, bh); gl.useProgram(L.p.r.p);
      gl.uniform2f(L.p.r.u.uAt, t.ax0 - B, t.ay0 - B); gl.uniform2f(L.p.r.u.uF0, fx0, fy0); gl.uniform1f(L.p.r.u.uK, k);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, L.ft); gl.uniform1i(L.p.r.u.uFld, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // 2. their colours
      const u = L.p.o.u, sh = 1 << t.lv, lv = t.lv;
      gl.bindFramebuffer(gl.FRAMEBUFFER, L.p.f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, e.t, 0);
      gl.viewport(0, 0, aw, ah); gl.useProgram(L.p.o.p);
      const T = function (i, tx, loc) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(loc, i); };
      T(0, L.rt, u.uO); T(1, e.mt, u.uMask); T(2, L.palT, u.uPal); T(3, e.st ? e.sm : e.mt, u.uSmall); T(4, FG ? L.fogT : e.mt, u.uFog);
      gl.uniform2i(u.uA0, t.ax0, t.ay0); gl.uniform2i(u.uR0, rx, ry); gl.uniform2i(u.uRN, rw, rh); gl.uniform2i(u.uFogN, fw || 1, fh);
      gl.uniform1i(u.uB, B); gl.uniform1i(u.uLv, lv); gl.uniform1i(u.uH, hid); gl.uniform1i(u.uWet, e.wet); gl.uniform1i(u.uHasSmall, e.st ? 1 : 0); gl.uniform1i(u.uHasFog, FG ? 1 : 0); gl.uniform1i(u.uFill, S.fill ? 1 : 0); gl.uniform1i(u.uNeu, S.rework ? 1 : 0);
      gl.uniform1f(u.uK, k); gl.uniform1f(u.uCS, CS);
      gl.uniform1i(u.uBwA, Math.max(1, Math.round(S.border / sh))); gl.uniform1i(u.uBandA, Math.max(1, Math.round(S.band / sh)));
      gl.uniform1i(u.uFW, Math.min(lv ? B - 1 : B - 2, Math.max(1, Math.round(S.foeBand / sh)))); gl.uniform1i(u.uCW, Math.min(B, Math.max(1, Math.round(S.coast / sh)))); gl.uniform1i(u.uBo, lv ? S.ownBandMid : S.ownBand);
      gl.uniform1f(u.uBA, S.bandA); gl.uniform1f(u.uTint, lv ? S.tintMid : S.tint); gl.uniform1f(u.uFillA, lv ? S.fillMid : S.fillNear || 0); gl.uniform1f(u.uSmA, lv ? S.smallMidA : S.smallA);
      gl.uniform1f(u.uCoastA, S.coastA); gl.uniform1f(u.uFoeA, S.foeA); gl.uniform1f(u.uSat, S.satF || 1.3); gl.uniform1f(u.uOwnSat, S.ownSat || 1.3); gl.uniform1f(u.uFogA, S.fogA || 0.125);
      gl.uniform3f(u.uFogC, S.fogC[0] / 255, S.fogC[1] / 255, S.fogC[2] / 255);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      tok.__v++; e.v = tok.__v; e.used = GLX.frame;
      t.ovVer = key; t.ovFog = !!FG; t.liveT = L.now; t.ovTick = g.ticks; PW.stats.live = (PW.stats.live || 0) + 1; swapNote();
    } catch (err) { liveBad(err); if (t.ov && t.ov.live) { glDrop(t.ov); t.ov = null; } glBack(); return null; }
    glBack();
    LIVE.sum += perf.now() - t0;
    return tok;
  }
  // for test/frontstand.js: every tile of the last frame against the same tile worked out anew, and the front's
  // cells against the game. Returns the tiles that stood on an old state and the cells that missed a change
  PW.liveCheck = function (viewObj) {
    const g = GAME, L = LIVE, out = { tiles: 0, old: [], cells: 0, live: !!L.f, bad: L.bad };
    if (!L.f || !PW.lastDrawn) return out;
    const f = L.f, C = f.C, W = g.W, fl = g.dirtyFlag;
    for (let t = 0; t < g.N; t++) if (g.map.land[t] && !(fl && fl.has && fl.has(t))) { const x = t % W, y = (t - x) / W; if (f.cells[(((y / C) | 0) * f.BW + ((x / C) | 0)) * 4] !== g.owner[t]) out.cells++; }
    const gl = GLX.gl, rd = function (t) { const n = t.aw * (t.maskA.length / t.aw | 0) * 4, b = new Uint8Array(n); gl.bindFramebuffer(gl.FRAMEBUFFER, L.p.f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, GLX.tex.get(t.ov).t, 0); gl.readPixels(0, 0, t.aw, n / 4 / t.aw, gl.RGBA, gl.UNSIGNED_BYTE, b); glBack(); return b; };
    for (const t of PW.lastDrawn) {
      if (!t.ov) { out.old.push([t.lv, t.tx, t.ty, 'ohne']); continue; }
      if (!t.ov.live) { out.old.push([t.lv, t.tx, t.ty, 'alter Weg']); continue; }
      out.tiles++;
      const a = rd(t); t.ovVer = null; t.liveT = -1; liveOv(g, t, PW.K(g), viewObj); const b = rd(t);
      let n = 0;
      for (let i = 3; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 40 || Math.abs(a[i - 1] - b[i - 1]) > 40) n++;
      if (n > a.length / 4 * 0.002) out.old.push([t.lv, t.tx, t.ty, n]);
    }
    return out;
  };
  const LIVEN = [-1, 0], LIVENEW = 32;
  function overlay(g, t, K, viewObj, force) {
    if (LIVE.f && t.cv && t.maskA && t.aw && liveOn(g, t.lv)) {
      // (23.12.2026: at most LIVENEW first ones a frame: with the landscape there at once, a whole view of 230 tiles
      // got its overlays in one frame, 48 ms; the view shows when all are there, some frames later)
      if (!(t.ov && t.ov.live)) { if (LIVEN[0] !== FRAME) { LIVEN[0] = FRAME; LIVEN[1] = 0; } if (LIVEN[1]++ >= LIVENEW && !force) return null; }
      const o = liveOv(g, t, K, viewObj); if (o) return o;
    }
    const ver = verOf(g, t, viewObj);
    // round 4 (last review): an overlay made before there was fog (a tile made ahead while the start
    // point was being chosen) is not shown once there is fog: the fog of the game stands in until the new one
    const OV = viewObj.fogGrid && t.ov && !t.ovFog ? null : t.ov;
    if (t.ovVer === ver || t.ovBusy || (HOLD && OV)) return OV;
    const w = ovWorker();
    if (w) {
      // a few at a time; a tile that has one waits a little (the front changes every tick), so the
      // tiles without any come first and none starves
      if (OV ? !RND.open || OVFIRST || t.ovNew : OVFN >= 4 * w.length) return OV;   // (16.12.2026: with an overlay only in the frame a round starts)
      t.ovAt = perf.now();
      t.ovBusy = true; t.ovWant = ver; t.ovWantTick = g.ticks; OVBUSY.push(t);   // (ovWantTick: the game's tick of the job, test/grenznaht.js)
      if (OV) { t.ovRnd = RND.id; RND.n++; } else { t.ovFirst = true; OVFN++; }
      const m = ovJob(g, t, K, viewObj);   // (the game copied now: all of a round from the same tick)
      t.ovFogWant = !!m.fog;
      m.ov = true; m.gen = GEN;
      const tr = [m.own.buffer, m.mask.buffer, m.lnd.buffer];
      if (m.wet) tr.push(m.wet.buffer);
      if (m.small) tr.push(m.small.buffer);
      OVQ.push({ t: t, m: m, tr: tr, first: !OV });
      ovPump();
      return OV;
    }
    // no worker: here, as long as this frame's time allows
    if (!force && perf.now() > TBUDGET) return OV;
    t.ovVer = ver; t.ovFog = !!viewObj.fogGrid;
    const px = PM.overlay(ovJob(g, t, K, viewObj));
    if (!t.ov || t.ov.close || t.ov.gltok) { if (t.ov && t.ov.gltok) glDrop(t.ov); t.ov = document.createElement('canvas'); t.ov.width = t.cv.width; t.ov.height = t.cv.height; }
    const cx = t.ov.getContext('2d'), im = cx.createImageData(t.ov.width, t.ov.height);
    new Uint32Array(im.data.buffer).set(px); cx.putImageData(im, 0, 0);
    t.ov.__v = (t.ov.__v || 0) + 1;   // (round 11: changed in place, its texture is loaded again)
    return t.ov;
  }

  // ---------------------------------------------------------------- drawing
  // the buildings per tile of the stage (once per frame): x, y, kind, picture, in the tile and a rim
  const BUCKET = new Map();
  // round 8, Phase 4: the straight legs of the drawn tracks (G.pixRailGeo), along a row or a column for
  // a tile or more: under them a river crosses square (src/06h_pixmap.js, kind 98). Per leg the tiles
  // it touches with the river's bend round it (2 tiles), and the 7 numbers of the struct
  // (a factory's siding looks where the river ran before, G.PixWorld.riverPx orig: no loop from the
  // leg over the river to the siding, the line and the leg)
  function railLegs(g, e) {
    const geo = G.pixRailGeo ? G.pixRailGeo(e, g) : null;
    if (!geo) return NONE;
    if (geo.legs) return geo.legs;
    const xs = geo.xs, ys = geo.ys, out = [];
    const flat = function (j) { const ux = xs[j] - xs[j - 1], uy = ys[j] - ys[j - 1]; return Math.abs(uy) <= 0.01 * Math.abs(ux) ? 1 : Math.abs(ux) <= 0.01 * Math.abs(uy) ? 2 : Math.abs(ux) + Math.abs(uy) < 1e-6 ? 3 : 0; };
    const push = function (hor, a, b, c) {
      if (b - a < 1) return;
      const x0 = Math.floor((hor ? a : c) - 2), x1 = Math.ceil((hor ? b : c) + 2), y0 = Math.floor((hor ? c : a) - 2), y1 = Math.ceil((hor ? c : b) + 2);
      out.push([x0, y0, x1, y1, [Math.round(hor ? a : c), Math.round(hor ? c : a), 98, hor ? 0 : 1, Math.round(a * 1024), Math.round(b * 1024), Math.round(c * 1024)]]);
    };
    for (let i = 1; i < xs.length; i++) {
      // (nearly straight: a long line between two towns' rows may drop a pixel over 20 tiles)
      const f = flat(i);
      if (f !== 1 && f !== 2) continue;
      const hor = f === 1, dx = xs[i] - xs[i - 1], dy = ys[i] - ys[i - 1];
      // (a straight runs over several points: one leg from its first to its last)
      let k = i;
      while (k + 1 < xs.length && (flat(k + 1) === f || flat(k + 1) === 3) && (hor ? Math.sign(xs[k + 1] - xs[k]) !== -Math.sign(dx) : Math.sign(ys[k + 1] - ys[k]) !== -Math.sign(dy))) k++;
      const ex = xs[k], ey = ys[k], sx = xs[i - 1], sy = ys[i - 1];
      i = k;
      push(hor, hor ? Math.min(ex, sx) : Math.min(ey, sy), hor ? Math.max(ex, sx) : Math.max(ey, sy), hor ? (ey + sy) / 2 : (ex + sx) / 2);
    }
    geo.legs = out;
    return out;
  }
  // round 7: how many tiles further than structDist a town is known to the tiles round it (its clearing in a
  // wood reaches 60 art pixels further than other ground: G.PIX_STYLE.gap + 60)
  // (only a town with forest round it on 5 of 8 sides has that clearing: the same test as planGround;
  // the others keep structDist, so the tiles do not carry more towns than they draw)
  function RC(g, u) {
    const cov = g.map.cover;
    if (!cov) return 0;
    const key = u.y * g.W + u.x;
    let v = OPENC.get(key);
    if (v === undefined) {
      let sec = 0;
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
        const x = u.x + dx, y = u.y + dy;
        if ((dx || dy) && x >= 0 && y >= 0 && x < g.W && y < g.H && cov[y * g.W + x] === 3) sec |= 1 << (Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4)) & 7);
      }
      let ns = 0;
      for (let b = 0; b < 8; b++) if (sec & (1 << b)) ns++;
      v = ns >= 5 ? Math.ceil(60 / PW.K(g)) : 0;
      OPENC.set(key, v);
    }
    return v;
  }
  const OPENC = new Map();
  // Round «Stadt-Typen»: a modern town is no longer painted into the tiles (its ground, the clearing, the
  // flattened land): placing or growing one made the tiles round it anew, a stutter. Its picture brings a
  // plate of its own (G.PixArt.city). The medieval towns, laid aside, keep their ground in the tiles.
  function townsOwn() { return G.PIX_STYLE.era !== 'mittelalter'; }
  PW.townsOwn = townsOwn;
  // round 10, block 1: the lists are made again only when the stage's tile size changes or every
  // BUCKET_EVERY frames (a quarter second), not every frame (zooming: 2 ms a frame and the garbage
  // of a signature string per tile); a new building comes into its tile at most that much later
  // 25.12.2026: by the time, not by frames: 15 frames were a quarter second at 60 Hz, but 12 times a second at
  // 180 Hz (14 % of the page's time, late in a round). And each tile's list on its own, spread over the time
  // (never all in one frame): kept while its signature stays the same
  const BUCKET_MS = 400, SIGS = new Map(), BKAT = new Map();
  let BUCKET_F = -1, BUCKET_T = null, BUCKET_G = null, CLOCK = 0;   // CLOCK: the time of the frame (PW.draw)
  function sigAt(key) {
    bucketAt(key);
    let s = SIGS.get(key);
    if (s === undefined) { const l = BUCKET.get(key); s = l.length ? sigOf(l) : ''; SIGS.set(key, s); }
    return s;
  }
  function railHid(g, e) { return !!(G.pixHidden && g.human && (G.pixHidden(g, e.a) || G.pixHidden(g, e.b))); }
  function buckets(g, F, towns) {   // towns: only the towns (the overview: their clearing), no rails
    CLOCK = perf.now();
    if (BUCKET_G === g && BUCKET_F === F && BUCKET_T === towns && BUCKET.size < 4000) return;
    BUCKET_G = g; BUCKET_F = F; BUCKET_T = towns;
    BUCKET.clear(); SIGS.clear(); BKAT.clear();
  }
  // 24.12.2026 («from minute 40 it lags»): the list of a tile only when a tile is asked for (bucketAt), out of
  // an index of all buildings and rails by squares of IC fields. Before, all lists of the whole world were
  // made every 15 frames, with the drawn line of every rail of the world, and each tile made ahead went
  // through every building and rail: hitches of 30 to 180 ms with 300 factories. The same lists.
  const IC = 64, IXS = new Map(), IXE = new Map();
  let IXAT = -1e9, IXG = null, IXN = 0;
  function index(g) {
    IXAT = CLOCK; IXG = g; IXS.clear(); IXE.clear();
    const put = function (m, x, y, o) { const k = y * 4096 + x, l = m.get(k); if (l) l.push(o); else m.set(k, [o]); };
    for (const u of g.structAt.values()) put(IXS, (u.x / IC) | 0, (u.y / IC) | 0, u);
    // a rail in every square its way touches and one round it (the drawn line leaves the way a little)
    for (const e of g.rails) for (let y = Math.max(0, ((e.y0 / IC) | 0) - 1); y <= ((e.y1 / IC) | 0) + 1; y++) for (let x = Math.max(0, ((e.x0 / IC) | 0) - 1); x <= ((e.x1 / IC) | 0) + 1; x++) put(IXE, x, y, e);
  }
  function bucketAt(key) {
    let b = BUCKET.get(key);
    const at = BKAT.get(key);
    if (b === undefined || CLOCK > at || CLOCK < at - 2 * BUCKET_MS) {
      b = listFor(BUCKET_G, BUCKET_F, key % 4096, (key / 4096) | 0, BUCKET_T);
      BUCKET.set(key, b); SIGS.delete(key); BKAT.set(key, CLOCK + BUCKET_MS * (0.75 + 0.5 * ((key * 7919) % 97) / 97));
    }
    return b;
  }
  const NONE = [];
  // (round 8, Phase 4, try 2: a route's path keeps only its corners; the tiles between them, for the
  // houses round the towns, which keep off every tile a track runs over, not only its corners)
  const RCELLS = new WeakMap();
  // round 9, Phase 1 (test/pixfehler.js «Häuschen auf Gleis»): the tiles of the game's path and of the
  // line as drawn (out of a yard round its side, a loop, an S: src/06_view.js pixRailGeo), for the houses
  // of the country and of the suburbs (none on a track), the same on the page and in the landscape's worker
  const RTILES = new WeakMap();
  PW.railTiles = function (g, e) {
    const c = PW.railCells(g, e), geo = G.pixRailGeo ? G.pixRailGeo(e, g) : null;
    let v = RTILES.get(e);
    if (v && v.c === c && v.geo === geo) return v.t;
    const set = new Set(c), t = c.slice();
    if (geo) for (let i = 0; i < geo.xs.length; i++) { const x = Math.round(geo.xs[i]), y = Math.round(geo.ys[i]); if (x < 0 || y < 0 || x >= g.W || y >= g.H) continue; const k = y * g.W + x; if (!set.has(k)) { set.add(k); t.push(k); } }
    RTILES.set(e, { c: c, geo: geo, t: t });
    return t;
  };
  PW.railCells = function (g, e) {
    const c = e.path.pts || e.path;
    let v = RCELLS.get(e);
    if (v && v.c === c && v.n === c.length) return v.t;
    const W = g.W, t = [];
    for (let i = 0; i < c.length; i++) {
      const bx = c[i] % W, by = (c[i] / W) | 0;
      if (!i) { t.push(c[i]); continue; }
      const ax = c[i - 1] % W, ay = (c[i - 1] / W) | 0, n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
      for (let k = 1; k <= n; k++) t.push((ay + Math.round((by - ay) * k / n)) * W + ax + Math.round((bx - ax) * k / n));
    }
    RCELLS.set(e, { c: c, n: c.length, t: t });
    return t;
  };
  // Round 5: is the art pixel (ax, ay) of the full size a river as the landscape draws it (its mask: 3)?
  // From a near tile that is there; else from the game's river tiles (feat). Roads and rails ask it for
  // their bridges, so a bridge stands where the drawn river is (riverVer: a near tile came, ask again).
  let RIVAT = 0, STAMP = 0;
  PW.riverVer = 0;
  // which near tiles over a rail's box are there (a road's or track's shape asks again only when this changes;
  // round 8: also when one of them is made again, its river may have moved square under a track)
  PW.riverKey = function (g, e) {
    const F = fieldsOf(0);
    let n = 0;
    for (let ty = Math.floor((e.y0 - 2) / F); ty <= Math.floor((e.y1 + 2) / F); ty++) for (let tx = Math.floor((e.x0 - 2) / F); tx <= Math.floor((e.x1 + 2) / F); tx++) { const t = CACHE.get(keyOf(0, tx, ty)); if (t && t.maskA) n = (n * 31 + t.stamp) | 0; }
    return n;
  };
  // (orig: the river as it ran before a track's leg moved it square under the track, mask 4 and 5)
  PW.riverPx = function (g, ax, ay, orig) {
    if (G.Steam && G.Steam.boden && G.Steam.boden.on) { const r = G.Steam.boden.river(g, ax, ay); if (r !== null) return r; }
    const K = PW.K(g), F = fieldsOf(0), tx = Math.floor(ax / K / F), ty = Math.floor(ay / K / F), t = CACHE.get(keyOf(0, tx, ty));
    if (t && t.maskA && t.aw) {
      const x = Math.floor(ax) - t.ax0, y = Math.floor(ay) - t.ay0;
      if (x >= 0 && y >= 0 && x < t.aw && y * t.aw + x < t.maskA.length) { const v = t.maskA[y * t.aw + x]; return v === 3 || v === (orig ? 4 : 5); }
    }
    const feat = g.map.feat, X = Math.floor(ax / K), Y = Math.floor(ay / K);
    return !!(feat && X >= 0 && Y >= 0 && X < g.W && Y < g.H && (feat[Y * g.W + X] & 3)) && Math.abs(ax - (X + 0.5) * K) < K * 0.3 && Math.abs(ay - (Y + 0.5) * K) < K * 0.3;
  };
  // round 5: the stage of a building for the landscape; a town's carries the directions its rails leave in
  // Round 10, block 2: the picture stage of a building (a modern town: G.PixArt.cstage of its level, but
  // never larger than its owner's land round it allows: the largest stage whose square, R of the plan
  // round the tile, holds no land of anyone else; worked out again every 10 ticks or when its level or
  // owner changes). The page only; the game's levels stay as they are.
  const CLV = new WeakMap(), LV_OF = G.PixArt.CLEV;   // (plan «Stadt alle 10 Level»: 14 stages)
  G.pixStage = function (u, g) {
    g = g || GAME;
    const kind = G.PixDraw.kindOf(u);
    if (!u.built) return 0;
    if (kind !== 'city' || !g || (G.PIX_STYLE && G.PIX_STYLE.era === 'mittelalter')) return G.PixArt.stageOf(kind, u.level);
    const oid = u.owner ? u.owner.id : 0;
    let c = CLV.get(u);
    if (c && c.l === u.level && c.o === oid && g.ticks - c.t < 10 && c.t <= g.ticks) return c.v;
    const K = PW.K(g), W = g.W, H = g.H, own = g.owner, land = g.map.land;
    let st = G.PixArt.cstage(u.level);
    for (; st > 0; st--) {
      const r = Math.ceil(G.PixMap.plan(1, st).R / K);
      let ok = true;
      for (let dy = -r; dy <= r && ok; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = u.x + dx, y = u.y + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) { ok = false; break; }
        const t = y * W + x;
        if (land[t] && own[t] !== oid) { ok = false; break; }
      }
      if (ok) break;
    }
    c = { l: u.level, o: oid, t: g.ticks, v: st };
    CLV.set(u, c);
    return st;
  };
  G.pixLevelOf = function (st) { return LV_OF[st]; };
  // the level a building is drawn at (a town held small by its border: the least level of its stage)
  function lvlOf(u, kind) { if (!u.built) return 1; if (kind !== 'city' || G.PIX_STYLE.era === 'mittelalter') return u.level; const st = G.pixStage(u); return st === G.PixArt.cstage(u.level) ? u.level : LV_OF[st]; }
  PW.lvlOf = lvlOf;
  // round 11, block 3: the variant of a modern town's plan for its place (0..7, G.PixMap cityPlan11):
  // the one with the fewest lots on water or a river (the town follows the coast), the place's own
  // one of the eight first among equals; again when its stage changes
  const CVAR = new WeakMap();
  // Plan «Städte besser erkennbar» (doku/plan-stadt-erkennbar.md): one picture per biome and stage, so
  // always 0 while G.PixMap.cityVars is 1 (water: the lots on the mask drop out, cityModern; a town
  // near the water is moved off it, townShifts). The choice below stays for more variants.
  G.pixCityVar = function (u) {
    const g = GAME, map = g && g.map;
    if ((G.PixMap.cityVars || 1) <= 1) return 0;
    if (!map || G.PIX_STYLE.era === 'mittelalter' || G.PixDraw.kindOf(u) !== 'city') return 0;
    const st = G.pixStage(u), c = CVAR.get(u);
    if (c && c.st === st) return c.v;
    const K = PW.K(g), W = map.W, H = map.H, feat = map.feat, land = map.land, cx = (u.x + 0.5) * K, cy = (u.y + 0.5) * K, n = G.PixMap.cityVars || 1;
    const wet = function (x0, y0, x1, y1) {
      const tx0 = Math.floor((cx + x0) / K), ty0 = Math.floor((cy + y0) / K), tx1 = Math.floor((cx + x1 - 1) / K), ty1 = Math.floor((cy + y1 - 1) / K);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { if (tx < 0 || ty < 0 || tx >= W || ty >= H) return 1; const t = ty * W + tx; if (!land[t] || (feat && (feat[t] & 3))) return 1; }
      return 0;
    };
    // round 11, new block 3 (point 10, review: «two towns of the same stage alike»): the plan also
    // keeps off the border (tiles of another owner) and off steep ground, and a town near by of the
    // same stage with that plan counts against it, so neighbours differ
    const own = g.owner, oid = u.owner && u.owner.id, el = map.elevOf ? function (tx, ty) { return map.elevOf(ty * W + tx) || 0; } : null;
    const hill = function (x0, y0, x1, y1) {
      if (!el) return 0;
      const tx0 = Math.max(0, Math.floor((cx + x0) / K)), ty0 = Math.max(0, Math.floor((cy + y0) / K)), tx1 = Math.min(W - 1, Math.floor((cx + x1 - 1) / K)), ty1 = Math.min(H - 1, Math.floor((cy + y1 - 1) / K));
      let lo = Infinity, hi = -Infinity;
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const e = el(tx, ty); if (e < lo) lo = e; if (e > hi) hi = e; }
      return hi - lo;
    };
    const foreign = function (x0, y0, x1, y1) {
      if (!own || oid === undefined) return 0;
      const tx0 = Math.floor((cx + x0) / K), ty0 = Math.floor((cy + y0) / K), tx1 = Math.floor((cx + x1 - 1) / K), ty1 = Math.floor((cy + y1 - 1) / K);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (tx >= 0 && ty >= 0 && tx < W && ty < H && own[ty * W + tx] !== oid) return 1;
      return 0;
    };
    const near = [];
    if (g.units) for (const o of g.units) { if (o === u || o.type !== u.type) continue; const c2 = CVAR.get(o); if (c2 && c2.st === st && Math.abs(o.x - u.x) + Math.abs(o.y - u.y) < 80) near.push(c2.v); }
    const h0 = (((u.x * 73856093) ^ (u.y * 19349663)) >>> 0) % n;
    let best = h0, bn = 1e9;
    for (let k = 0; k < n; k++) {
      const v = (h0 + k) % n, pl = G.PixMap.plan(1, st + 8 * v);
      let w = 0;
      for (const q of pl.b) { w += 2 * wet(q[1], q[2], q[3], q[4]) + foreign(q[1], q[2], q[3], q[4]); if (q[0] === 'glass' || q[0] === 'office') w += Math.min(1, hill(q[1], q[2], q[3], q[4]) / 300); }   // (a tower on a slope of 300 m and more across its tiles counts as one in the water)
      for (const q of pl.ground) if (q[4] === 1) w += wet(q[0], q[1], q[2], q[3]);   // (review of block 3: and the avenues over a river or the sea)
      for (const nv of near) if (nv === v) w += 3;
      if (w < bn) { bn = w; best = v; }
    }
    CVAR.set(u, { st: st, v: best });
    return best;
  };
  // Round «Stadt-Typen» (doku/stil.md, «Stadt-Typen»): the type of a modern town and the water round it,
  // from the map alone (G.PixMap.townSite), so the same on every device and fixed from its founding (the
  // map does not change). Worked out in a landscape worker (40 to 100 ms each on the page: a stutter of
  // its own when a town is founded), on the page only without workers. Until the answer is there
  // G.pixCityType gives −1 and the town's picture waits (a dot in the owner's colour). Page only.
  const SITE = new Map(), SITEQ = new Map();
  let WETID = 0;
  function siteKey(u, ox, oy) { return u.y * 65536 + u.x + '/' + (ox | 0) + ',' + (oy | 0); }
  function siteAsk(u, ox, oy) {
    const g = GAME, key = siteKey(u, ox, oy);
    let v = SITE.get(key);
    if (v) return v;
    if (SITEQ.has(key)) return null;
    const K = PW.K(g), ws = workers().filter(function (s) { return !s.dead; });
    if (!ws.length) { v = PM.townSite(source(g.map), u.x, u.y, K, ox | 0, oy | 0); if (v.wet) v.wet.id = ++WETID; SITE.set(key, v); return v; }
    if (ws.some(function (s) { return s.map !== g.map; })) mapMsgs(g.map, ws);
    const slot = ws[(SITEQ.size + SITE.size) % ws.length];
    SITEQ.set(key, GEN);
    slot.w.postMessage({ town: key, gen: GEN, x: u.x, y: u.y, K: K, ox: ox | 0, oy: oy | 0 });
    return null;
  }
  function siteDone(m) {
    SITEQ.delete(m.town);
    if (m.gen !== GEN || !m.site) return;
    if (m.site.wet) m.site.wet.id = ++WETID;
    SITE.set(m.town, m.site);
    if (SITE.size > 4000) { let n = 1000; for (const k of SITE.keys()) { SITE.delete(k); if (--n <= 0) break; } }
  }
  // 0 normal, 1 sand town, 2 snow town; −1 not known yet
  G.pixCityType = function (u) {
    const g = GAME;
    if (!g || !g.map || G.PIX_STYLE.era === 'mittelalter') return 0;
    const off = PW.placeOf(u), v = siteAsk(u, off ? off[0] : 0, off ? off[1] : 0);
    return v ? v.type : -1;
  };
  // the water round it ({ R, m } or null, G.PixMap.townSite), undefined while not known
  PW.cityWet = function (u) {
    const off = PW.placeOf(u), v = siteAsk(u, off ? off[0] : 0, off ? off[1] : 0);
    return v ? v.wet : undefined;
  };
  // all of it, for the towns of «Rework» (its lie: water, heights, colour), with a number of its own
  let LANDID = 0;
  PW.cityLand = function (u) { const off = PW.placeOf(u), v = siteAsk(u, off ? off[0] : 0, off ? off[1] : 0); if (v && !v.id) v.id = ++LANDID; return v; };
  // the shares (test/stadttypen.js), worked out at once
  PW.cityTypeAt = function (g, x, y) { return PM.townSite(source(g.map), x, y, PW.K(g), 0, 0, true); };
  function stCode(u, kind) { const st = G.pixStage(u); return kind === 'city' ? (G.PIX_STYLE.era === 'mittelalter' ? (G.pixRailDirs ? st + 8 * G.pixRailDirs(u) : st) : st + 8 * G.pixCityVar(u)) : st; }
  PW.stCode = stCode;
  // round 5: where a building's picture and ground stand off its tile (art pixels), so no river runs
  // under it (filled in below, point 2 of round 5); null: on its tile
  // Round 5: no river runs under a building. A yard (factory, port, military, airfield, silo) moves its
  // picture and ground off its tile, as little as it can (rings of 6 art pixels, at most 60), until its
  // square no longer lies on a river's tile; a town keeps its place and leaves out the houses of its
  // plan that would stand on the river (there the canal runs on, its streets are bridges, render).
  // Returns [dx, dy, skip] (art pixels; skip: the indices of the plan's things left out, or null), or
  // null when nothing is in the way. Only the picture: the game's tile stays where it is.
  const PLACE = new WeakMap();
  // Round 6 (review 5: main street offset, rail changing sides): two towns joined by a rail so close
  // that the line cannot swing over between their rows (or columns) in the land between them: the
  // smaller one's picture moves the one to three rows over to the bigger one's (only the picture,
  // like a yard off a river; src/06_view.js easePath then draws the line straight through).
  // Map town → [dx, dy] in tiles; again when the rails or the towns' sizes change (looked at once a second).
  let SH = null;
  function townShifts(g, K) {
    const now = perf.now(), n = g.rails ? g.rails.length : 0;
    if (SH && SH.g === g && SH.n === n && now - SH.t < 1000) return SH.m;
    let sig = 0;
    for (const e of g.rails) sig = (sig * 31 + (e.a.built ? e.a.level : 0) * 7 + (e.b.built ? e.b.level : 0)) | 0;
    if (SH && SH.g === g && SH.n === n && SH.sig === sig) { SH.t = now; return SH.m; }
    const m = new Map(), big = new Map(), Rof = function (u) { return G.PixMap.cityR(G.pixStage(u, g)) / K; };   // (round 7: the largest form)
    for (const e of g.rails) {
      const a = e.a, b = e.b;
      if (!a || !b || G.PixDraw.kindOf(a) !== 'city' || G.PixDraw.kindOf(b) !== 'city') continue;
      const la = a.built ? a.level : 0, lb = b.built ? b.level : 0, aBig = la > lb || (la === lb && a.id < b.id), o = aBig ? a : b, s2 = aBig ? b : a;
      const dx = s2.x - o.x, dy = s2.y - o.y, hor = Math.abs(dx) >= Math.abs(dy), d = hor ? dy : dx, gap = (hor ? Math.abs(dx) : Math.abs(dy)) - Rof(o) - Rof(s2);
      if (!d || Math.abs(d) > 3 || gap >= 1.25 * Math.abs(d) + 1.5) continue;   // room for the S: easePath
      const lo = aBig ? la : lb;
      if ((big.get(s2) || -1) >= lo) continue;   // the biggest neighbour wins
      big.set(s2, lo); m.set(s2, hor ? [0, -d] : [-d, 0]);
    }
    SH = { g: g, n: n, t: now, sig: sig, m: m };
    return m;
  }
  // 24.12.2026 («from minute 40 it lags»): a town's place depends on its own rails and the towns beside it,
  // not on every rail and building of the world (each new one made all places anew, every town through all
  // rails). An index of both, made again when either list changes; NEARC: squares of 32 fields.
  const NEARC = 32;
  let LOC = null;
  function local(g) {
    const R = g.rails || [], n = R.length, last = R[n - 1], ns = g.structAt.size;
    if (LOC && LOC.g === g && LOC.R === R && LOC.n === n && LOC.last === last && LOC.ns === ns && FRAME - LOC.at < 60) return LOC;
    const L = LOC && LOC.g === g && LOC.R === R && LOC.n === n && LOC.last === last && LOC.ns === ns ? LOC : null;
    if (L && L.ids === idSum(g)) { L.at = FRAME; return L; }
    const rails = new Map(), towns = new Map();
    const add = function (m, k, v) { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
    for (const e of R) { if (e.a) add(rails, e.a, e); if (e.b && e.b !== e.a) add(rails, e.b, e); }
    for (const o of g.structAt.values()) if (G.PixDraw.kindOf(o) === 'city') add(towns, ((o.y / NEARC) | 0) * 4096 + ((o.x / NEARC) | 0), o);
    LOC = { g: g, R: R, n: n, last: last, ns: ns, at: FRAME, ids: idSum(g), rails: rails, towns: towns };
    return LOC;
  }
  function idSum(g) { let s = 0; for (const o of g.structAt.values()) s = (s + Math.imul(o.id | 0, 2654435761)) | 0; return s; }   // (one gone and one new in the same moment)
  function townsNear(L, u, r, f) {
    for (let y = Math.max(0, ((u.y - r) / NEARC) | 0); y <= ((u.y + r) / NEARC | 0); y++) for (let x = Math.max(0, ((u.x - r) / NEARC) | 0); x <= ((u.x + r) / NEARC | 0); x++) {
      const l = L.towns.get(y * 4096 + x);
      if (l) for (const o of l) if (o !== u && Math.abs(o.x - u.x) <= r && Math.abs(o.y - u.y) <= r) f(o);
    }
  }
  // the towns within r fields of a place (the names over them, src/06_view.js pixNameLift)
  PW.townsAt = function (g, x, y, r, f) { townsNear(local(g), { x: x, y: y }, r, f); };
  PW.placeOf = function (u) {
    const g = GAME, map = g && g.map, feat = map && map.feat;
    if (!feat) return null;
    const kd = G.PixDraw.kindOf(u), KD = kd && KIND[kd];
    if (!KD) return null;
    // 31.12.2026 (Blackout: «when the airfield has no room it just goes up»): with «Rework» a building stays where it was
    // built, a river runs on in a pipe under it (src/06o_orte.js, culvert). Before, its picture stood up to ten fields
    // off, away from its track, its circles and the place one has to click. Towns still move over by a field or two.
    if (KD !== 1 && G.Rework && G.Rework.on) return null;
    let c = PLACE.get(u);
    // 25.12.2026: looked at again some four times a second per building, not several times a frame
    if (c && CLOCK < c.until && c.l === u.level && c.b === u.built && c.o === u.owner && !G.pixTest) return c.v;
    const until = CLOCK + 200 + (u.id * 37) % 100, st = G.pixStage(u), code = KD === 1 ? stCode(u, kd) : st;
    const K = PW.K(g), sh = KD === 1 && g.rails ? townShifts(g, K).get(u) : null, sk = sh ? sh[0] * 8 + sh[1] : 0;
    // (round 8: a town built near it changes what it leaves out; its own rails too)
    let rn = 0, ns = 0, L = null;
    if (KD === 1) {
      L = local(g);
      for (const e of L.rails.get(u) || NONE) { const p = e.path.pts || e.path; rn = (rn + Math.imul(p[p.length >> 1] + 1, 31 + p.length) + (e.a === u ? 1 : 2)) | 0; }
      const p0 = G.PixMap.plan(KD, code);
      if (p0) townsNear(L, u, Math.ceil(2 * p0.R / K) + 2, function (o) { ns = (ns + Math.imul(o.y * g.W + o.x + 1, 2654435761)) | 0; });
    }
    if (c && c.code === code && c.rn === rn && c.sk === sk && c.ns === ns) { c.until = until; c.l = u.level; c.b = u.built; c.o = u.owner; return c.v; }
    const W = map.W, H = map.H, cx = (u.x + 0.5 + (sh ? sh[0] : 0)) * K, cy = (u.y + 0.5 + (sh ? sh[1] : 0)) * K;
    const wet = function (x0, y0, x1, y1) {   // art pixels on the whole map
      for (let ty = Math.floor((y0 - 1) / K); ty <= Math.floor((y1 + 1) / K); ty++) for (let tx = Math.floor((x0 - 1) / K); tx <= Math.floor((x1 + 1) / K); tx++) {
        if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
        if (feat[ty * W + tx] & 3) return true;
      }
      return false;
    };
    let v = null;
    const pl = G.PixMap.plan(KD, code);
    if (KD === 1 && pl) {
      const skip = [];
      // (review 5.1) and the houses at the ends of the avenues (outside the plan's square) that a rail would cross
      const RT = new Set();
      for (const e of L.rails.get(u) || NONE) { const p = e.path.pts || e.path; for (let i = 1; i < p.length; i++) { const ax = p[i - 1] % W, ay = (p[i - 1] / W) | 0, bx = p[i] % W, by = (p[i] / W) | 0; for (let t = 0; t <= Math.max(Math.abs(bx - ax), Math.abs(by - ay)); t++) RT.add((ay + Math.sign(by - ay) * t) * W + ax + Math.sign(bx - ax) * t); } }
      const onRail = function (x0, y0, x1, y1) {
        for (let ty = Math.floor((y0 - 6) / K); ty <= Math.floor((y1 + 6) / K); ty++) for (let tx = Math.floor((x0 - 6) / K); tx <= Math.floor((x1 + 6) / K); tx++) {
          if (!RT.has(ty * W + tx)) continue;
          const mx = (tx + 0.5) * K, my = (ty + 0.5) * K;
          if (mx > x0 - 6 && mx < x1 + 6 && my > y0 - 6 && my < y1 + 6) return true;
        }
        return false;
      };
      // round 8, Phase 5: a building nearer to another town's middle than to its own is left out (its
      // ground too, G.PixMap render: two plans close by do not lie over each other)
      const NB = [], RN = Math.ceil(2 * pl.R / K) + 2;
      townsNear(L, u, RN, function (o) { NB.push((o.x + 0.5) * K, (o.y + 0.5) * K); });
      const nearer = function (x, y) { const dm = Math.max(Math.abs(x - cx), Math.abs(y - cy)); for (let k = 0; k < NB.length; k += 2) if (Math.max(Math.abs(x - NB[k]), Math.abs(y - NB[k + 1])) < dm) return true; return false; };
      const skipsAt = function (cx, cy, out) {
        for (let i = 0; i < pl.b.length; i++) {
          const q = pl.b[i], far = Math.max(Math.abs(q[1]), Math.abs(q[2]), Math.abs(q[3]), Math.abs(q[4])) > pl.R;
          if (wet(cx + q[1], cy + q[2], cx + q[3], cy + q[4]) || (far && onRail(cx + q[1], cy + q[2], cx + q[3], cy + q[4])) || (NB.length && nearer(cx + (q[1] + q[3]) / 2, cy + (q[2] + q[4]) / 2))) out.push(i);
        }
        return out;
      };
      skipsAt(cx, cy, skip);
      // plan «Städte besser erkennbar»: one picture per stage, no variant to choose; when the water takes
      // more than a quarter of the lots, the whole picture moves one or two tiles off it (only the
      // picture; the nearest place that loses the fewest lots)
      let mv = null;
      if ((G.PixMap.cityVars || 1) <= 1 && skip.length * 4 > pl.b.length) {
        let best = skip.length;
        for (let r = 1; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const s2 = skipsAt(cx + dx * K, cy + dy * K, []), sc = s2.length + r * 0.5;
          if (sc < best) { best = sc; mv = [dx, dy, s2]; }
        }
        if (mv) { skip.length = 0; for (const i of mv[2]) skip.push(i); }
      }
      const ox = (sh ? sh[0] : 0) + (mv ? mv[0] : 0), oy = (sh ? sh[1] : 0) + (mv ? mv[1] : 0);
      if (skip.length || ox || oy) v = [ox * K, oy * K, skip.length ? skip : null];
    } else if (pl) {
      const n = (KD === 2 || KD === 3 || KD === 6 ? [8, 11, 14, 18, 24] : [8, 10, 12, 15, 19])[st], h = 1.5 * n + 2;
      if (wet(cx - h, cy - h, cx + h, cy + h)) {
        search: for (let d = 6; d <= 60; d += 6) for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 1], [-2, 1], [2, -1], [-2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2]]) {
          const dx = Math.round(ax * d / Math.hypot(ax, ay)), dy = Math.round(ay * d / Math.hypot(ax, ay)), t = Math.floor((cy + dy) / K) * W + Math.floor((cx + dx) / K);
          if (!map.land[t] || wet(cx + dx - h, cy + dy - h, cx + dx + h, cy + dy + h)) continue;
          v = [dx, dy, null]; break search;
        }
      }
    }
    PLACE.set(u, { code: code, rn: rn, sk: sk, ns: ns, v: v, until: until, l: u.level, b: u.built, o: u.owner });
    return v;
  };
  // Where a building's picture stands on its ground: the middle of its foot (the lowest, widest
  // part of what is drawn, a diamond as high as wide) from the middle of its tile, and its radius,
  // in art pixels of the full size; once per picture. The ground and the clearing follow it.
  const FOOT = new Map();
  function foot(kind, level) {
    const key = kind + G.PixArt.stageOf(kind, level);
    let f = FOOT.get(key);
    if (f) return f;
    // round 4: a building with a plan stands with its tile in the middle of its plan
    const pl = G.PixMap.plan(KIND[kind] || 0, G.PixArt.stageOf(kind, level));
    if (pl) { f = [0, 0, Math.round(kind === 'city' ? G.PixMap.cityR(G.PixArt.stageOf(kind, level)) : pl.R)]; FOOT.set(key, f); return f; }   // (round 7: a town as far as its largest form)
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
    const dpr = viewObj.dpr, K = PW.K(g);
    // (14.12.2026: under two fingers, or gliding after them, the stage of the pinch's start is held while the
    // zoom stays within half and twice of it: its tiles are drawn larger or smaller instead of waiting for
    // the tiles of each stage passed, View.zoomFree)
    let lv = PW.stage(K, z, dpr);
    if (viewObj.zFree && viewObj.zLock) { const r = z / viewObj.zLock; if (r > 0.5 && r < 2) lv = PW.stage(K, viewObj.zLock, dpr); }
    // 17.12.2026: below the middle stage, in the band where the landscape fades in with the zoom (plainOp),
    // its tiles drawn smaller; further out the map of the normal game, whatever stage was held
    const z1 = kOf(K, S.plainLv - 1) / dpr;
    if (S.plainLv > 0 && z < z1 * (1 - 1e-9)) lv = S.plainBand > 0 && z > z1 * S.plainBand ? S.plainLv - 1 : Math.max(lv, S.plainLv);
    const F = fieldsOf(lv), W = g.W, H = g.H;
    const vx0 = Math.max(0, Math.floor(-ox / z)), vy0 = Math.max(0, Math.floor(-oy / z));
    const vx1 = Math.min(W, Math.ceil((viewObj.cw - ox) / z)), vy1 = Math.min(H, Math.ceil((viewObj.ch - oy) / z));
    return { K: K, lv: lv, F: F, k: kOf(K, lv), vx0: vx0, vy0: vy0, vx1: vx1, vy1: vy1, zp: plainZoom(K, z, dpr) };
  }
  // 17.12.2026: the share of the landscape over the map of the normal game by the zoom: 0 at S.plainBand of
  // the middle stage's zoom, 1 at it and nearer (smooth, as zoomBlend)
  function plainZoom(K, z, dpr) {
    const b = S.plainBand || 0, z1 = kOf(K, S.plainLv - 1) / dpr;
    if (z >= z1) return 1;
    if (!(b > 0) || z <= z1 * b) return 0;
    const u = Math.log(z / (z1 * b)) / Math.log(1 / b);
    return u * u * (3 - 2 * u);
  }
  // Round 2: the near tiles round the player's own land and towns are asked for even when not in
  // view (after those in view), and kept: the first zoom to the own land is sharp at once.
  let HOME = null, HOMEAT = -1e9;
  // the buildings and rails for one tile (as buckets does), for the tiles made ahead
  const SEENE = new WeakMap();
  function listFor(g, F, tx, ty, towns) {
    const out = [], r = g.R.structDist, rc = r + Math.ceil(60 / PW.K(g)), x0 = tx * F - rc, y0 = ty * F - rc, x1 = (tx + 1) * F + rc, y1 = (ty + 1) * F + rc, KIND = PW.KIND;
    if (IXG !== g || CLOCK - IXAT > 250 || CLOCK < IXAT) index(g);
    const cx0 = Math.max(0, Math.floor(x0 / IC)), cy0 = Math.max(0, Math.floor(y0 / IC)), cx1 = Math.floor(x1 / IC), cy1 = Math.floor(y1 / IC);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) for (const u of IXS.get(cy * 4096 + cx) || NONE) {
      if (u.x < x0 || u.y < y0 || u.x >= x1 || u.y >= y1) continue;
      const kind = G.PixDraw.kindOf(u);
      const rr = kind === 'city' ? r + RC(g, u) : r;   // (round 7: a town's clearing reaches further, G.PixMap planGround)
      if (u.x < tx * F - rr || u.y < ty * F - rr || u.x >= (tx + 1) * F + rr || u.y >= (ty + 1) * F + rr) continue;
      // (round 4: hidden in the fog: no ground either; round «Stadt-Typen»: a modern town brings its own ground)
      if (!kind || (towns && kind !== 'city') || (G.pixHidden && g.human && G.pixHidden(g, u)) || (kind === 'city' && townsOwn())) continue;
      const f = foot(kind, lvlOf(u, kind));
      const off = PW.placeOf(u);
      out.push(u.x, u.y, KIND[kind] || 1, stCode(u, kind), off ? off[0] : f[0], off ? off[1] : f[1], f[2]);
    }
    if (towns) return out;
    // the rails too (kind 99), for the houses of the country: none on or right beside a track, as far round as
    // the buildings (round 4); not in the fog (plan 2, step 3: it would give its towns away)
    const seen = ++IXN;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) for (const e of IXE.get(cy * 4096 + cx) || NONE) {
      if (SEENE.get(e) === seen) continue;
      SEENE.set(e, seen);
      if (railHid(g, e)) continue;
      const c = PW.railTiles(g, e);
      for (let i = 0; i < c.length; i++) { const x = c[i] % g.W, y = (c[i] / g.W) | 0; if (x >= tx * F - r - 2 && x < (tx + 1) * F + r + 2 && y >= ty * F - r - 2 && y < (ty + 1) * F + r + 2) out.push(x, y, 99, 0, 0, 0, 0); }
      for (const L of railLegs(g, e)) if (L[2] >= tx * F && L[0] < (tx + 1) * F && L[3] >= ty * F && L[1] < (ty + 1) * F) for (let j = 0; j < 7; j++) out.push(L[4][j]);
    }
    return out;
  }
  // round 8 (test/pixfehler.js): the landscape of a piece of the map at the near stage, as a tile
  // would show it (the buildings' ground and plans of the tiles around), with what each pixel shows
  // (round 9, test/pixfehler.js: lv 1, the middle stage, as the workers draw it: half the art pixels,
  // the plans at half their size, less detail; only the classes are kept)
  PW.testRender = function (g, fx0, fy0, fw, fh, lv) {
    const K = PW.K(g), F = fieldsOf(0), seen = new Set(), structs = [];
    for (let ty = Math.floor(fy0 / F); ty * F < fy0 + fh; ty++) for (let tx = Math.floor(fx0 / F); tx * F < fx0 + fw; tx++) {
      const l = listFor(g, F, tx, ty);
      for (let i = 0; i < l.length; i += 7) { const key = l.slice(i, i + 7).join(','); if (!seen.has(key)) { seen.add(key); for (let j = 0; j < 7; j++) structs.push(l[i + j]); } }
    }
    if (lv) {
      const k = kOf(K, lv), ax0 = Math.round(fx0 * k), ay0 = Math.round(fy0 * k), aw = Math.round((fx0 + fw) * k) - ax0, ah = Math.round((fy0 + fh) * k) - ay0, cls = new Uint8Array(aw * ah);
      PM.render(source(g.map), ax0, ay0, aw, ah, k, detailOf(lv), null, { structs: structs, mask: new Uint8Array(aw * ah), cls: cls, scale: 1 / (1 << lv), K: K });
      return { cls: cls, ax0: ax0, ay0: ay0, aw: aw, ah: ah, k: k };
    }
    const ax0 = Math.round(fx0 * K), ay0 = Math.round(fy0 * K), aw = Math.round((fx0 + fw) * K) - ax0, ah = Math.round((fy0 + fh) * K) - ay0;
    const mask = new Uint8Array(aw * ah), cls = new Uint8Array(aw * ah);
    const rv = new Uint8Array(aw * ah);
    const px = PM.render(source(g.map), ax0, ay0, aw, ah, K, 2, null, { structs: structs, mask: mask, cls: cls, rv: rv, scale: 1, K: K });
    // round 8, Phase 4: the land without the buildings' plans too (what lies under a street: water?)
    const bare = new Uint8Array(aw * ah);
    const legs = []; for (let i = 0; i < structs.length; i += 7) if (structs[i + 2] === 98) for (let j = 0; j < 7; j++) legs.push(structs[i + j]);   // (the rivers square under the tracks as drawn)
    PM.render(source(g.map), ax0, ay0, aw, ah, K, 2, null, { structs: legs, mask: new Uint8Array(aw * ah), cls: bare, scale: 1, K: K });
    // (its rivers as the full picture draws them: a river moved square under a track keeps clear of a town's plan there)
    for (let k = 0; k < aw * ah; k++) if (rv[k]) { if (rv[k] === 3) bare[k] = 3; else if (rv[k] === 2) bare[k] = 6; else if (bare[k] === 3 || bare[k] === 6) bare[k] = 2; }
    return { px: px, mask: mask, cls: cls, bare: bare, ax0: ax0, ay0: ay0, aw: aw, ah: ah, K: K };
  };
  const PREW = [];
  let IDLE = null;
  // round 10, block 1: the overview of the whole map (stage TOP, tiles of 1024 fields, one art pixel
  // for four fields, 18 on the Earth, about 3 MB inside cacheMB) is always kept:
  // zooming or jumping anywhere, the landscape stands in coarse until the stage comes, never the plain
  // map of the other style (stage 7 was tried: one art pixel for 8 fields, a blur near); made when the
  // workers have nothing nearer to do (stage 5 was tried too: 11 MB more than before round 10)
  const TOP = 6;
  // 13.12.2026 (map viewers load the zoom next to the view ahead): when the workers have nothing of the
  // view left to do, the next finer stage is made ahead, and the one coarser (not on phones).
  // 15.12.2026 (Blackout: «load where the arrow is, before one zooms in»): not round the middle of the
  // view but where the zoom goes. AIM is the view the camera is about to have: while it glides, the end of
  // the glide (cam.zt round its anchor, known from the first click of the wheel on); while two fingers
  // pull apart, the next stage round the point between them; else, the mouse resting for S.restMs, the
  // view after one more stage round the mouse (without a mouse round the middle). From the far map too
  // (before only from its last stage). Its tiles come from the anchor outwards, at most S.aheadN (phones
  // S.aheadPhone) when nothing moves; last of all, and never in place of a tile in view (admit)
  const AIM = { lv: -1, to: -1, moving: false, out: false, ax: 0, ay: 0, x0: 0, y0: 0, x1: 0, y1: 0 };
  let DPR = 1, VW = 1280, VH = 760;   // (the view's, for prefetch)
  function aimAt(viewObj, g, K, z, ox, oy, now) {
    DPR = viewObj.dpr || 1; VW = viewObj.cw || VW; VH = viewObj.ch || VH;
    const c = viewObj.cam, dpr = viewObj.dpr, p = viewObj.ptr, pinch = viewObj.zFree === true;
    let zt = 0, sx = viewObj.cw / 2, sy = viewObj.ch / 2;
    AIM.lv = -1; AIM.moving = false;
    AIM.out = false;
    if (c.zt !== undefined) { zt = c.zt; sx = c.ax; sy = c.ay; AIM.moving = true; AIM.out = zt < z; }
    else {
      if (p && p.x >= 0) { if (!pinch && now - p.at < S.restMs) return; sx = p.x; sy = p.y; }
      if (pinch && z < viewObj.zLock * 1.1) return;
      AIM.moving = pinch;
      const L = PW.levels(K, dpr, viewObj.zoomRange()[1]);
      for (const l of L) if (l > z * 1.001) { zt = l; break; }
      if (!zt) return;
    }
    let lv = PW.stage(K, zt, dpr);
    // 17.12.2026: gliding in towards the middle stage from far (from a quarter of its zoom on), its tiles round
    // the anchor are made on the way: the landscape fades in with the zoom, not after it (plainZoom)
    if (lv >= S.plainLv) { const z1 = kOf(K, S.plainLv - 1) / dpr; if (!(zt > z && zt * 4 >= z1)) return; zt = z1; lv = S.plainLv - 1; }
    const wx = (sx - ox) / z, wy = (sy - oy) / z;
    AIM.lv = lv; AIM.ax = wx; AIM.ay = wy;
    AIM.x0 = Math.max(0, wx - sx / zt); AIM.y0 = Math.max(0, wy - sy / zt);
    AIM.x1 = Math.min(g.W, wx + (viewObj.cw - sx) / zt); AIM.y1 = Math.min(g.H, wy + (viewObj.ch - sy) / zt);
  }
  // the buildings in a tile of the near grid while the view stands on a coarser one (buckets has only the
  // grid of the view): kept for a second
  const AHL = new Map();
  let AHLG = null, AHLAT = 0;
  function aheadList(g, F, tx, ty) {
    if (AHLG !== g || CLOCK - AHLAT > 1000 || CLOCK < AHLAT) { AHL.clear(); AHLG = g; AHLAT = CLOCK; }
    const key = ty * 4096 + tx;
    let e = AHL.get(key);
    if (!e) { const l = listFor(g, F, tx, ty); e = { list: l, sig: sigOf(l) }; AHL.set(key, e); }
    return e;
  }
  const AHEAD = [];
  function askAhead(g, lv, vF, x0, y0, x1, y1, ax, ay, prio0, max) {
    const F = fieldsOf(lv), same = F === vF;
    AHEAD.length = 0;
    for (let ty = Math.floor(y0 / F); ty * F < y1; ty++) for (let tx = Math.floor(x0 / F); tx * F < x1; tx++) AHEAD.push([Math.hypot(tx + 0.5 - ax / F, ty + 0.5 - ay / F), tx, ty]);
    AHEAD.sort(function (a, b) { return a[0] - b[0]; });
    if (AHEAD.length > max) AHEAD.length = max;
    for (const a of AHEAD) {
      const key = a[2] * 4096 + a[1], e = same ? null : aheadList(g, F, a[1], a[2]);
      want(lv, a[1], a[2], e ? e.sig : sigAt(key), e ? e.list : bucketAt(key), prio0 + Math.min(11, a[0]));
    }
  }
  // the fields in view round (x, y) at the furthest zoom that shows the landscape (S.plainBand), as [x0, y0, x1, y1]
  function bandView(g, x, y) {
    const z = kOf(PW.K(g), S.plainLv - 1) / DPR * (S.plainBand > 0 ? S.plainBand : 1), hw = VW / z / 2, hh = VH / z / 2;
    return [Math.max(0, x - hw), Math.max(0, y - hh), Math.min(g.W, x + hw), Math.min(g.H, y + hh)];
  }
  function prefetch(g, lv, v) {
    // the zoom moves: the tiles where it will stand, now (after those in view, which stand in meanwhile)
    if (AIM.moving) {
      if (AIM.lv >= 0 && AIM.lv !== lv) askAhead(g, AIM.lv, v.F, AIM.x0, AIM.y0, AIM.x1, AIM.y1, AIM.ax, AIM.ay, 110, SPARK ? S.aheadPhone * 2 : AHEADM);
      // 17.12.2026: zooming out near, the middle stage round the anchor too, as its view would be: it stands
      // ready when the zoom gets there, not a moment after it stopped
      // 17.12.2026: zooming in onto the middle stage, the near one round the anchor as well (a few tiles, after
      // the middle stage's): a near tile takes some 100 ms, and the next click is often there before
      if (!AIM.out && AIM.lv === 1 && !SPARK) { const K = PW.K(g), z0 = K * NEAR / DPR, hw = VW / z0 / 2, hh = VH / z0 / 2; askAhead(g, 0, v.F, Math.max(0, AIM.ax - hw), Math.max(0, AIM.ay - hh), Math.min(g.W, AIM.ax + hw), Math.min(g.H, AIM.ay + hh), AIM.ax, AIM.ay, 125, 30); }
      if (AIM.out && 1 < S.plainLv) { const e = bandView(g, AIM.ax, AIM.ay); askAhead(g, 1, v.F, e[0], e[1], e[2], e[3], AIM.ax, AIM.ay, 120, SPARK ? S.aheadPhone : AHEADM); }
      return;
    }
    // at rest: what was made ahead is asked for again each frame (it stays), new ones only when the workers
    // have nothing of the view left to do
    if (!WK || !WK.length || QUEUE.some(function (j) { return j.prio < 28; })) return;
    const cx = (v.vx0 + v.vx1) / 2, cy = (v.vy0 + v.vy1) / 2, hw = v.vx1 - v.vx0, hh = v.vy1 - v.vy0;
    if (AIM.lv >= 0 && AIM.lv !== lv) askAhead(g, AIM.lv, v.F, AIM.x0, AIM.y0, AIM.x1, AIM.y1, AIM.ax, AIM.ay, 28, SPARK ? S.aheadPhone : S.aheadN * DEVF);   // (before the home tiles, prewarm 40 and up)
    if (QUEUE.some(function (j) { return j.prio < 400; })) return;
    // 17.12.2026: at the middle stage, its tiles for the band further out (zooming out the landscape fades with the zoom)
    // 23.12.2026: from the near stage too, the whole view that zooming out will need (bandView)
    if (lv < S.plainLv && !SPARK) { const e = bandView(g, cx, cy); askAhead(g, S.plainLv - 1, v.F, e[0], e[1], e[2], e[3], cx, cy, 400, AHEADM); }
  }
  function prewarm(g, lv, v) {
    // (13.12.2026: the overview of the whole map is no more asked for: far the map of the normal game stands)
    const h = g.human;
    if (!h) return;
    const spawn = h.spawnTile !== undefined && h.spawnTile >= 0;   // chosen, even before the game runs: start then
    if (!spawn && (!h.alive || !h.border || !h.border.size)) {
      // round 4: while the start point is being chosen, the workers make near tiles round the middle of
      // the view, last of all: in Chrome the first pictures of a worker take 4 to 6 times longer (the
      // compiler); so the near view after the start comes at the speed of a warm worker
      if (v && g.phase !== 'play') {
        const F = fieldsOf(0), cx = Math.floor((v.vx0 + v.vx1) / 2 / F), cy = Math.floor((v.vy0 + v.vy1) / 2 / F);
        if (!IDLE || IDLE[0] !== cx || IDLE[1] !== cy) IDLE = [cx, cy, 0];
        if (IDLE[2] < 4 && !QUEUE.length && WK && WK.length && WK.every(function (sl) { return !sl.job; })) {
          const k = IDLE[2]++, tx = cx + (k & 1), ty = cy + (k >> 1);
          if (tx >= 0 && ty >= 0 && tx * F < g.W && ty * F < g.H && g.map.land[Math.min(g.H - 1, ty * F + (F >> 1)) * g.W + Math.min(g.W - 1, tx * F + (F >> 1))]) want(0, tx, ty, '', NONE, 200);
        }
      }
      return;
    }
    if (FRAME - HOMEAT > 60 || !HOME) {
      HOMEAT = FRAME;
      let sx = 0, sy = 0, n = 0;
      if (h.border) for (const b of h.border) { sx += b % g.W; sy += (b / g.W) | 0; if (++n >= 200) break; }
      HOME = n ? [sx / n, sy / n] : [h.spawnTile % g.W, (h.spawnTile / g.W) | 0];
      for (const u of h.units) if (u.type === G.UT.CITY && u.active !== false && HOME.length < 8) HOME.push(u.x, u.y);   // the first three towns
      // near: 3 × 3 tiles round the land's middle (closest first), one at each town; middle: 3 × 3 round the middle
      PREW.length = 0; HOMEK.clear();
      for (let i = 0; i < HOME.length; i += 2) for (const lvp of i ? [0] : [0, 1]) {
        const F = fieldsOf(lvp), cx = Math.floor(HOME[i] / F), cy = Math.floor(HOME[i + 1] / F), rx = i ? 0 : lvp ? 2 : DEVF > 1 ? Math.max(1, Math.min(4, Math.ceil(VW / (PW.K(g) / DPR) / F / 2))) : 1, ry = i ? 0 : lvp ? 2 : DEVF > 1 ? Math.max(1, Math.min(3, Math.ceil(VH / (PW.K(g) / DPR) / F / 2))) : 1;   // round 5: the middle stage 5 × 5 round home (review: a coarse tile at the start)
        for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {   // (23.12.2026: on a strong device the whole near view at home)
          const tx = cx + dx, ty = cy + dy;
          if (tx < 0 || ty < 0 || tx * F >= g.W || ty * F >= g.H) continue;
          const list = listFor(g, F, tx, ty);
          HOMEK.add(keyOf(lvp, tx, ty));
          PREW.push({ lv: lvp, tx: tx, ty: ty, list: list, sig: sigOf(list), prio: (lvp ? (Math.max(Math.abs(dx), Math.abs(dy)) > 1 ? 90 : 60) : 40) + Math.abs(dx) + Math.abs(dy) + i });   // the outer ring of the middle stage last
        }
      }
    }
    for (const p of PREW) want(p.lv, p.tx, p.ty, p.sig, p.list, p.prio);
    // 23.12.2026: right after the start point is chosen, on a strong device, the whole middle view round home too
    if (DEVF > 1 && HOME && g.phase !== 'play') { const e = bandView(g, HOME[0], HOME[1]); askAhead(g, 1, v.F, e[0], e[1], e[2], e[3], HOME[0], HOME[1], 300, AHEADM); }
  }
  // For the tests: is the near view sharp (every tile in view made, or the part of it in view)?
  // round 7: the part of a near tile in view (snapped to 8 fields) in pieces of at most 32 × 32 fields
  // (on the grid of 32), so two workers share a big part; [x0, y0, w, h] in fields
  function partsOf(v, tx, ty) {
    const F = fieldsOf(0), W = GAME ? GAME.W : 0, H = GAME ? GAME.H : 0, out = [];
    const px0 = Math.max(tx * F, Math.floor(v.vx0 / 8) * 8), py0 = Math.max(ty * F, Math.floor(v.vy0 / 8) * 8);
    const px1 = Math.min((tx + 1) * F, W, Math.ceil(v.vx1 / 8) * 8), py1 = Math.min((ty + 1) * F, H, Math.ceil(v.vy1 / 8) * 8);
    for (let y = py0; y < py1; y = (Math.floor(y / 32) + 1) * 32) for (let x = px0; x < px1; x = (Math.floor(x / 32) + 1) * 32) {
      const x1 = Math.min(px1, (Math.floor(x / 32) + 1) * 32), y1 = Math.min(py1, (Math.floor(y / 32) + 1) * 32);
      out.push([x, y, x1 - x, y1 - y]);
    }
    return out;
  }
  function partKey(tx, ty, p) { return 'p' + keyOf(0, tx, ty) + ':' + p[0] + ',' + p[1] + ',' + p[2] + ',' + p[3]; }
  function partsDone(v, tx, ty) {
    const L = partsOf(v, tx, ty);
    if (!L.length) return false;
    for (const p of L) if (!PARTS.has(partKey(tx, ty, p))) return false;
    return true;
  }
  PW.sharp = function (viewObj, g) {
    const z = viewObj.cam.z, v = view(viewObj, g, z, viewObj.cw / 2 - viewObj.cam.x * z, viewObj.ch / 2 - viewObj.cam.y * z);
    if (v.lv !== 0) return false;
    for (let ty = Math.floor(v.vy0 / v.F); ty * v.F < v.vy1; ty++) for (let tx = Math.floor(v.vx0 / v.F); tx * v.F < v.vx1; tx++) {
      const t = CACHE.get(keyOf(0, tx, ty));
      if (t && t.cv) continue;
      if (!partsDone(v, tx, ty)) return false;
    }
    return true;
  };
  // Is everything in view drawn by tiles (of this or a coarser stage)? Then the plain map under it
  // is not needed (src/06_view.js skips it).
  // round 7 (start): a stage shows only once it covers the whole view (until then the finest coarser
  // stage that does, the same over the whole view): no straight edges between big and small pixels
  // while a new view comes. Once there, a tile coming into view while the camera moves on at the same
  // stage has a coarser one standing in (at the rim of the view), as before. A new stage, or a jump
  // of the camera further than the view, asks anew.
  // 15.12.2026 (Blackout: «one must not see the fields load all over»): the new stage comes as ONE picture.
  // Until every tile in view is made, has its overlay (realms, borders, fog) and lies on the graphics card
  // (READY, found in PW.draw), what stood there before stays alone: the stage one coarser, a finer one, or
  // the plain map. Then the whole view fades over at once (S.stageMs). Only when that takes longer than
  // S.wholeMs, or the limit of the tiles leaves no room (a large screen on a phone), the tiles come one
  // by one, from the mouse outwards, as before (at: since when this stage is waited for)
  const SHOW = { mv: 0, lv: -1, ok: false, x: 0, y: 0, at: 0, ready: false, full: false, gap: 0 };
  // the landscape against the map of the normal game (13.12.2026): since when the zoom is at the far
  // stages (at), the stage shown before (from); the cross-fade is the opacity of the landscape's canvas
  const PLAIN = { lv: -1, at: -1e9, from: -1, op0: 1 };
  // how much of the landscape shows over the map of the normal game now (1: all, the map under it unseen)
  function plainOp(now, lv, FL, zp) {
    if (FL < 0) return 0;
    if (lv >= S.plainLv) return Math.max(0, PLAIN.op0 - (now - PLAIN.at) / S.plainFadeMs);
    // 17.12.2026: the landscape lost (its stage not ready after the zoom went out): the last one fades out
    if (LOST.l >= 0 && FL === LOST.l && LOST.lv === lv && FL !== lv) return Math.min(zp, Math.max(0, LOST.op0 - (now - LOST.at) / S.plainFadeMs));
    if (zp < 1 && GLX.on) return zp * BAND.f;
    if (FADEFROM < 0) return Math.min(zp, (now - FADEAT) / S.plainFadeMs);
    return zp;
  }
  // what the landscape's canvas showed last (its opacity), so a fade out starts there, not at full
  let OPNOW = 0;
  const LOST = { l: -1, lv: -1, at: -1e9, op0: 1 }, BAND = { ok: false, f: 1, at: 0 };
  function complete(v, l, whole) {
    const F2 = fieldsOf(l);
    for (let ty = Math.floor(v.vy0 / F2); ty * F2 < v.vy1; ty++) for (let tx = Math.floor(v.vx0 / F2); tx * F2 < v.vx1; tx++) {
      const t = CACHE.get(keyOf(l, tx, ty));
      if (t && t.cv) continue;
      if (l !== 0 || whole || !partsDone(v, tx, ty)) return false;
    }
    return true;
  }
  function floorOf(v) {
    const cx = (v.vx0 + v.vx1) / 2, cy = (v.vy0 + v.vy1) / 2;
    if (SHOW.lv !== v.lv || Math.abs(cx - SHOW.x) > v.vx1 - v.vx0 || Math.abs(cy - SHOW.y) > v.vy1 - v.vy0) { SHOW.ok = SHOW.ready = SHOW.full = false; SHOW.at = perf.now(); }
    if (SHOW.lv !== v.lv || SHOW.x !== cx || SHOW.y !== cy) SHOW.mv = perf.now();
    SHOW.lv = v.lv; SHOW.x = cx; SHOW.y = cy;
    // 13.12.2026 («three stages», «zooming builds about, it must be clean»): far, from S.plainLv up,
    // the map of the normal game (no landscape; the one shown before fades out over it, PLAIN). Nearer,
    // only this stage or a finer one drawn smaller (zooming out), never a coarser one (it was a blur of
    // big blocks, the overview of the whole map up to 64 times enlarged): until this stage covers the
    // whole view the sharp map of the normal game stands there, and the landscape fades in over it at once
    const now = perf.now();
    if (v.lv >= S.plainLv) {
      if (PLAIN.lv < S.plainLv) { PLAIN.at = now; PLAIN.from = LASTFL; PLAIN.op0 = OPNOW; }
      PLAIN.lv = v.lv;
      const l = PLAIN.from;
      return now - PLAIN.at < S.plainFadeMs && l >= 0 && l < S.plainLv && complete(v, l, true) ? l : -1;
    }
    PLAIN.lv = v.lv;
    // 17.12.2026: in the band below the middle stage the landscape lies faded over the map of the normal game
    // (plainZoom): its tiles as they come, each fading in, the plain map where one is missing (no waiting
    // for the whole view, which is up to three times the middle stage's)
    // 23.12.2026 (Blackout: «zooming in and out you see one part, and another part not»: 63 of 220 tiles lay on
    // the plain map): on the graphics card the landscape shows there only when every tile of the view is
    // made and on the card (BAND.ok, found in PW.draw), and it goes as a whole when one is missing: its
    // share BAND.f moves in S.plainFadeMs (plainOp), over the map of the normal game, which is whole
    if (v.lv === S.plainLv - 1 && v.zp < 1) {
      if (!GLX.on) return v.lv;
      const dt = Math.min(50, now - BAND.at); BAND.at = now;
      if (LASTFL < 0) BAND.f = 0;
      BAND.f = Math.max(0, Math.min(1, BAND.f + (BAND.ok ? dt : -dt) / S.plainFadeMs));
      return BAND.f > 0 || BAND.ok ? v.lv : -1;
    }
    BAND.f = 1; BAND.at = now;
    // moved so fast that half the view or more is not there yet: the whole view in the middle stage, and
    // sharp again as one picture, not sharp and soft pieces side by side
    let fast = false;
    if (SHOW.ok && v.lv === 0 && SHOW.gap >= 0.5 && 1 < S.plainLv && complete(v, 1, true)) { SHOW.ok = SHOW.ready = SHOW.full = false; SHOW.at = now; SHOW.gap = 0; fast = true; }
    if (SHOW.ok) return v.lv;
    // 17.12.2026 (a zoom ended on the stage it already showed, drawn larger or smaller, and the picture went back
    // to the coarser one for a moment): what is shown stays; a tile missing has its stand-in (PW.draw)
    if (!fast && LASTFL === v.lv) { if (complete(v, v.lv)) SHOW.ok = true; return v.lv; }
    // (zooming out from near onto the middle stage: the near tiles went over into it with the zoom, ZB; the
    // middle stage at once, a middle tile not there yet has the near ones drawn smaller in its place)
    if (v.lv === 1 && LASTFL === 0 && 1 < S.plainLv) { NOFADE = true; if (complete(v, 1)) SHOW.ok = true; return 1; }
    // 17.12.2026: the zoom glided onto this stage and the picture already showed it (the near tiles faded in
    // with the zoom, ZB, or out to the middle stage): shown at once, no wait and no fade from the other one
    if (LASTFL === v.lv + 1 && ZBLAST > 0.98) {
      if (complete(v, v.lv)) { SHOW.ok = true; NOFADE = true; return v.lv; }
    }
    const late = now - SHOW.at > S.wholeMs || SHOW.full;
    if ((SHOW.ready || late) && complete(v, v.lv)) { SHOW.ok = true; return v.lv; }
    for (let l = v.lv - 1; l >= Math.max(0, v.lv - 2); l--) if (complete(v, l, true)) return l;
    // 14.12.2026 (Blackout: «der Übergang von grob zu fein soll geschmeidig sein», as Google Earth: the
    // coarser picture stays until the finer one is there): zooming in, the stage one coarser stands in
    // when it covers the view (only one: twice the pixels, the same simple look since detailOf; not the
    // blocks of several stages, 13.12.2026), its tiles fade out under the finer ones as they come
    // (15.12.2026: once it stands there it stays while the map is moved on; a piece missing at the rim
    // shows the plain map under it for that moment, not the whole view)
    if (v.lv + 1 < S.plainLv && (LASTFL === v.lv + 1 || complete(v, v.lv + 1, true))) return v.lv + 1;
    // 17.12.2026 (zooming out from near, the landscape went in one frame, the map of the normal game stood
    // there at once): what was shown stays, drawn smaller as far as its tiles go, and fades out over the
    // plain map in S.plainFadeMs (plainOp); the stage of the view fades in when it is there
    if (LASTFL >= 0 && LASTFL < S.plainLv && LASTFL !== v.lv && !(LOST.l === LASTFL && LOST.lv === v.lv)) { LOST.l = LASTFL; LOST.lv = v.lv; LOST.at = now; LOST.op0 = OPNOW; }
    if (LOST.l >= 0 && LOST.lv === v.lv && LOST.l !== v.lv && now - LOST.at < S.plainFadeMs) return LOST.l;
    LOST.l = -1;
    return -1;
  }
  PW.covers = function (viewObj, g, z, ox, oy) {
    if (GAME !== g) return false;
    const v = view(viewObj, g, z, ox, oy);
    if (v.vx1 <= v.vx0) return true;
    const fl = floorOf(v);
    if (fl < 0) return false;
    if (v.lv >= S.plainLv || LASTFL < 0 || (FADEFROM < 0 && perf.now() - FADEAT < S.plainFadeMs) || v.zp < 1 || (LOST.l >= 0 && fl === LOST.l)) return false;   // the map of the normal game under the cross-fade
    if (fl !== v.lv) return complete(v, fl, true);
    // (17.12.2026, film: a near tile with no middle one under it was drawn whole, its neighbours at the zoom's
    // share over theirs: a square of another look) while the near look is only a share of the zoom, every
    // tile needs the middle stage under it, or the far map (now by the same rule) shows under it
    const part = v.lv === 0 && GLX.on && 1 < S.plainLv && zoomBlend(v.K, z, viewObj.dpr) < 1;
    for (let ty = Math.floor(v.vy0 / v.F); ty * v.F < v.vy1; ty++) for (let tx = Math.floor(v.vx0 / v.F); tx * v.F < v.vx1; tx++) {
      let ok = false;
      if (!part) { const t2 = CACHE.get(keyOf(v.lv, tx, ty)); ok = !!(t2 && t2.cv && (!GLX.on || (onCard(t2.cv) && onCard(t2.ov)))); }   // (13.12.2026: this stage only, the map of the normal game under a hole; 18.12.2026: with its overlay)
      // (round 7) near, the part of a tile in view counts too (as in PW.sharp; not on the graphics card, it has no overlay)
      if (!ok && v.lv === 0 && !part && !GLX.on) ok = partsDone(v, tx, ty);
      if (!ok && v.lv + 1 < S.plainLv) { const c1 = CACHE.get(keyOf(v.lv + 1, tx, ty)); ok = !!(c1 && c1.cv && c1.cv.gltok && onCard(c1.ov)); }   // (15.12.2026: the middle stage fills the gap)
      if (!ok) return false;
    }
    return true;
  };
  // the Steam version draws its own landscape (src/06z_steam_boden.js): only what the buildings, roads and rails ask for
  // from now on this game (the Steam version asks for its tracks before the first frame is drawn)
  PW.take = function (g) { if (GAME !== g) { PW.clear(); GAME = g; } };
  PW.rest = function (g) { if (GAME !== g) { PW.clear(); GAME = g; } FRAME++; OVN = 0; if (LIVE.f) liveFree(); PW.lastDrawn = []; };
  // Draws the landscape, the tint and the borders for the camera (z CSS pixels per tile, ox, oy
  // the screen position of tile 0).
  PW.draw = function (viewObj, ctx, g, z, ox, oy) {
    if (GAME !== g) { PW.clear(); GAME = g; }
    if (CTY.g !== g && typeof document !== 'undefined') ctyCanvas(g);   // (17.12.2026: the small map of the countries at the start, not in the frame the zoom first goes out, 40 ms on the Earth)
    FRAME++; OVN = 0;
    const t0 = perf.now();
    TBUDGET = t0 + S.budgetMs / 3;
    const dpr = viewObj.dpr, v = view(viewObj, g, z, ox, oy), K = v.K, lv = v.lv, F = v.F, k = v.k, W = g.W, H = g.H;
    liveFrame(g, lv, z);
    SCRF = SPARK ? 1 : Math.max(1, Math.min(4, (viewObj.cw || 1280) * (viewObj.ch || 760) * dpr * dpr / (1280 * 760)));
    if (v.vx1 <= v.vx0 || v.vy1 <= v.vy0) return true;
    const tx0 = Math.max(0, Math.floor(v.vx0 / F) - 1), ty0 = Math.max(0, Math.floor(v.vy0 / F) - 1);
    const tx1 = Math.min(Math.ceil(W / F) - 1, Math.floor((v.vx1 - 1) / F) + 1), ty1 = Math.min(Math.ceil(H / F) - 1, Math.floor((v.vy1 - 1) / F) + 1);
    const cxm = (v.vx0 + v.vx1) / 2 / F, cym = (v.vy0 + v.vy1) / 2 / F;
    buckets(g, F, lv > 2);   // (round 7: the overview knows the towns too, for their clearing in a wood: no ring round Ostland)
    // round 7 (start): a coarse stand-in (2 stages up, a few tiles for the whole view) is always
    // kept, and asked for first while it is missing. Until tiles of this stage or a coarser one cover
    // the whole view the plain map stays alone (nothing is drawn, the tiles are only asked for): never
    // single landscape tiles with straight edges beside the plain map
    // (then the stage between, so the view sharpens in whole steps: coarse, half, sharp)
    // (near, the coarse one is stage 3, not 2: stage 2 has tiles of the near stage's size, 6 to 9 for the
    // view, each a job of 100 ms before the sharp parts; stage 3 is 1 to 2 of them)
    // (round 10, block 1: at the middle and far stage only the one two stages up; the overview of the
    // whole map stands in below it, and the stage between was 24 jobs before the view's own on the Earth)
    // (13.12.2026: the coarse stand-in is no more; a coarser stage is never shown, the map of the normal
    // game stands in until this stage covers the view, floorOf)
    const FL = floorOf(v), FAR = lv >= S.plainLv;   // FAR: the map of the normal game, no tiles asked for
    // round 11, block 1: for S.settleMs after the zoom changed, while something covers the view, no new
    // tiles are started and no overlay that is there is made again: the stages passed on the way were
    // made for nothing and took the cores from the picture (on 4 cores 200 tiles in a sweep of
    // test/speicher.js), and each new overlay drew the whole view anew; the stage next to it stands in,
    // scaled, and the tiles of the stage where the zoom stops come then
    // (round 13, block 1: the zoom asked for, before the snap, src/06_view.js clampCam: the camera stands on
    // a whole magnification for up to 15 frames while the wheel or the fingers zoom on, and the stage
    // there was started after S.settleMs, for nothing; test/speicher.js, doku/leistung.md «Runde 13»)
    const zw = viewObj.cam && viewObj.cam.zw !== undefined ? viewObj.cam.zw : z;
    if (zw !== ZOOM[0]) { ZOOM[0] = zw; ZOOM[1] = t0; }
    HOLD = t0 - ZOOM[1] < S.settleMs;
    aimAt(viewObj, g, K, z, ox, oy, t0);
    if (AIM.moving) AIM.to = AIM.lv;
    else if (HOLD) AIM.lv = (!FAR && AIM.to === lv) || (FAR && AIM.lv === S.plainLv - 1 && AIM.to === AIM.lv) ? AIM.lv : -1;   // (17.12.2026: between the clicks towards the middle stage too)   // (the glide has arrived: the stage of the view itself goes on; a zoom set from outside, frame by frame, waits as before)
    // (15.12.2026) the new stage is not shown yet: its tiles are made ready behind what stands there
    // (17.12.2026: or the near tiles there were already faded in with the zoom: they stay, the rest come one by one)
    const WAIT = !FAR && FL !== lv, LATE = WAIT && (t0 - SHOW.at > S.wholeMs || SHOW.full || (lv === 0 && FL === 1 && ZBLAST > 0.5)), PRE = ctx;
    const pax = AIM.lv >= 0 ? AIM.ax / F : viewObj.ptr && viewObj.ptr.x >= 0 ? (viewObj.ptr.x - ox) / z / F : (v.vx0 + v.vx1) / 2 / F;
    const pay = AIM.lv >= 0 ? AIM.ay / F : viewObj.ptr && viewObj.ptr.x >= 0 ? (viewObj.ptr.y - oy) / z / F : (v.vy0 + v.vy1) / 2 / F;
    let nIn = 0, nGap = 0, nReady = 0, nDeny = 0;
    if (FL < 0) ctx = NOCTX;
    if (FL !== LASTFL) { if (FL === lv && !FAR) SHOW.whole = FRAME; FADEFROM = NOFADE ? lv : LASTFL; LASTFL = FL; FADEAT = t0; }
    NOFADE = false;   // (the stage shown before this one: the fade starts from it)
    if (FL >= 0 && LOST.l >= 0 && FL !== LOST.l) LOST.l = -1;   // (the stage of the view came: it fades in as before)
    if (GLX.on) { const op = FL < 0 ? 1 : plainOp(t0, lv, FL, v.zp), o = op >= 1 || (S.rework && !viewObj.glm) ? '' : String(Math.round(op * 50) / 50); OPNOW = FL < 0 ? 0 : op; if (GLX.cv.style.opacity !== o) GLX.cv.style.opacity = o; }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = lv > 2;     // the overview is drawn smoothed, the stages near to far pixel for pixel
    const s = z * dpr / k, zd = z * dpr;      // device pixels per art pixel of this stage (a whole number from stage 0 to 2)
    // 17.12.2026 (Lenno: «der Zoom muss nahtlos sein, wie wenn man auf die Erde fällt»; it stood still, then the
    // near look came at once): between the middle stage (K / 2 per field) and the near one (K) the near look
    // is a function of the zoom, not of the time: its share ZB grows smoothly with the logarithm of the
    // zoom, 0 at the middle stage, 1 at the near one. The camera rests only on those two (PW.snap), so at
    // rest nothing changes; while it glides or two fingers pull, the near tiles fade in or out with it
    const ZB = ctx.gl && 1 < S.plainLv && (lv === 0 || lv === 1) ? zoomBlend(K, z, dpr) : lv === 0 ? 1 : 0;
    const OX = Math.round(ox * dpr), OY = Math.round(oy * dpr);
    const drawn = [];
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const list = bucketAt(ty * 4096 + tx), sig = sigAt(ty * 4096 + tx);
      const inView = tx * F < v.vx1 && (tx + 1) * F > v.vx0 && ty * F < v.vy1 && (ty + 1) * F > v.vy0;
      // near, a tile only partly in view: its part comes first, the whole tile after the others in view
      const partly = lv === 0 && inView;   // (round 7: every one; its parts in view come first, partsOf)
      const prio = (inView ? (partly ? 10 : 0) : 100) + (inView && WAIT ? Math.abs(tx + 0.5 - pax) + Math.abs(ty + 0.5 - pay) : Math.abs(tx + 0.5 - cxm) + Math.abs(ty + 0.5 - cym));   // (15.12.2026: a new stage from the mouse outwards)
      const t = FAR ? null : want(lv, tx, ty, sig, list, prio);
      // (15.12.2026, moving the map near: a piece not made yet showed the plain map in blocks; the middle
      // stage of it takes a tenth of the time, so it comes first, in view and in the ring round it)
      if (lv === 0 && 1 < S.plainLv && (WAIT || !t)) {
        const c1 = CACHE.get(keyOf(1, tx, ty)), d1 = 0.1 * (Math.abs(tx + 0.5 - cxm) + Math.abs(ty + 0.5 - cym));
        if (c1 && c1.cv) seen(c1, inView ? 0 : 95); else want(1, tx, ty, sig, list, (inView ? -5 : WAIT ? -3 : 95) + d1);
      }
      if (!inView) continue;
      nIn++;
      if (!t) nGap++;
      if (WAIT) {
        const c = CACHE.get(keyOf(lv, tx, ty));
        if (c && c.cv && c.sig === sig) {
          const ov = overlay(g, c, K, viewObj, false), a = glPre(PRE, c.cv), b = !!ov && glPre(PRE, ov);
          if (a && b) nReady++;
        } else if (c && c.deny >= FRAME - 30) nDeny++;
        // what stands in meanwhile stays, however full the cache is (admit)
        if (FL === lv + 1) { const c2 = CACHE.get(keyOf(FL, tx, ty)); if (c2) seen(c2, 0); if (!LATE) { coarser(ctx, g, viewObj, K, lv, lv + 1, tx, ty, OX, OY, zd, true); continue; } }
      }
      if (FL >= 0 && FL < lv) { finer(ctx, g, viewObj, K, FL, tx * F, ty * F, Math.min(F, W - tx * F), Math.min(F, H - ty * F), OX, OY, zd); continue; }
      // round 13, block 1 (point 2): at most S.upMax new pictures per frame go onto the graphics card
      // (glTake); a tile made but not loaded yet waits a frame under its stand-in, the coarser stage
      // (18.12.2026, film: a tile came with its landscape and without its overlay, the realms vanished and came
      // back a moment later) on the graphics card a tile is shown only with its overlay; till then what
      // stands under it (the middle stage or the far map, both by the same rule) stays
      const ovOk = !t || !ctx.gl || ovReady(g, t, K, viewObj, ctx);
      const up = t && ovOk && FL <= lv + 1 && glTake(ctx, t.cv);
      if (t && FL <= lv + 1 && !up) { coarser(ctx, g, viewObj, K, lv, lv + 1, tx, ty, OX, OY, zd, true); continue; }
      if (up) {
        // round 11, block 1: a tile new on screen fades in over what stood there (a coarser stage), in
        // S.fadeMs; block 2 (point 8): after a change of the stage shown, the whole view fades from
        // the stage before, its landscape and its overlay (the colours of the realms change with the
        // stage). On the graphics card only (each a quad more)
        let a = 1;
        if (ctx.gl) {
          if (t.shown === undefined) t.shown = FL === lv && SHOW.whole === FRAME ? 0 : partsDone(v, tx, ty) && lv === 0 ? 0 : t0;   // (15.12.2026: shown with the whole view, or its parts stood there: it does not fade on its own)
          const na = t.shown ? (t0 - t.shown) / S.fadeMs : 1, sa = FADEFROM >= 0 && FADEFROM !== lv ? (t0 - FADEAT) / S.stageMs : 1;
          if (na >= 1) t.shown = 0;
          // round 11, block 2 (measured): in four steps (a quarter each), not every frame: the graphics
          // card's layer is drawn anew only when something changed, and a fade changed every frame
          // (17.12.2026: no more in steps, Lenno: «nichts darf springen»; the frames of a fade are few, the zoom redraws anyway)
          a = Math.min(1, Math.max(0.02, na), Math.max(0.02, sa));
          if (lv === 0 && ZB < a) a = ZB;   // (17.12.2026: the near look by the zoom, over the middle stage)
          if (a < 1) {
            const x = tx * F, y = ty * F, w = Math.min(F, W - x), h = Math.min(F, H - y);
            const under = sa < 1 ? (FADEFROM < lv ? finer(ctx, g, viewObj, K, FADEFROM, x, y, w, h, OX, OY, zd, true) : coarser(ctx, g, viewObj, K, lv, FADEFROM, tx, ty, OX, OY, zd, true)) : coarser(ctx, g, viewObj, K, lv, lv + 1, tx, ty, OX, OY, zd, true);
            if (!under && lv !== S.plainLv - 1 && !(lv === 0 && ZB < 1)) a = 1;   // (17.12.2026: a middle tile fades in over the plain map, not at once; a near one at the zoom's share over the far map, PW.covers)
          }
          ctx.globalAlpha = a;
          ctx.imageSmoothingEnabled = lv > 2;
        }
        t.fadeA = a;
        blitTile(ctx, t, t.cv, s, OX, OY, zd); drawn.push(t);
        ctx.globalAlpha = 1; if (PARTS.size) for (const pk of PARTS.keys()) if (pk.indexOf('p' + keyOf(lv, tx, ty) + ':') === 0) dropPart(pk); continue; }
      if (FL === lv + 1 || (FL === lv && lv + 1 < S.plainLv)) coarser(ctx, g, viewObj, K, lv, lv + 1, tx, ty, OX, OY, zd, true);   // (15.12.2026: in a gap while the map is moved too)
      else if (FL === 1 && lv === 1) { const x = tx * F, y = ty * F; finer(ctx, g, viewObj, K, 0, x, y, Math.min(F, W - x), Math.min(F, H - y), OX, OY, zd, true); }   // (17.12.2026: a middle tile not there yet: the near ones in its place)
        // (14.12.2026: the stage one coarser under a tile not there yet, floorOf)
      // (13.12.2026: no coarser stage stands in; the map of the normal game shows through, PW.covers)
      // round 3: near, only the part in view is asked for first (snapped to 8 tiles): at the start a
      // view is sharp sooner than when its tiles are made whole
      if (lv === 0 && FL !== 1 && !ctx.gl) {   // (15.12.2026: while the middle stage stands in the whole tiles at once, not their parts and then them again; 18.12.2026: not on the graphics card, a part has no overlay: the realms vanished where it stood)
        // (round 7: in pieces of at most 32 × 32 fields, so both workers share a big part, partsOf)
        let allP = true;
        for (const pp of partsOf(v, tx, ty)) {
          const px0 = pp[0], py0 = pp[1], pk = partKey(tx, ty, pp), pt = PARTS.get(pk);
          if (pt) {
            pt.seen = FRAME;
            if (FL > 1) continue;   // (round 7: shown once the whole view is there; 14.12.2026: or over the middle stage standing in)
            // round 14 (open point 2 of round 13: a jump to near loaded up to 27 parts in one frame): a part
            // goes onto the graphics card within the frame's budget too; till then the stand-in shows
            if (!glTake(ctx, pt.cv)) continue;
            ctx.imageSmoothingEnabled = false;
            const qx = Math.round(OX + px0 * zd), qy = Math.round(OY + py0 * zd);   // (17.12.2026: both edges rounded, no gap between parts, tileRect)
            if (ctx.gl && ZB < 1) ctx.globalAlpha = ZB;   // (17.12.2026: a part at the zoom's share too, as its tile)
            ctx.drawImage(pt.cv, qx, qy, Math.round(OX + px0 * zd + pt.cv.width * s) - qx, Math.round(OY + py0 * zd + pt.cv.height * s) - qy);
            ctx.globalAlpha = 1;
            const fc = viewObj.fogCv;
            if (viewObj.fogGrid && fc) { const CS = G.POST.cell; ctx.imageSmoothingEnabled = true; ctx.drawImage(fc, px0 / CS, py0 / CS, pp[2] / CS, pp[3] / CS, OX + px0 * zd, OY + py0 * zd, pp[2] * zd, pp[3] * zd); }
            ctx.imageSmoothingEnabled = lv > 2;
            continue;
          }
          allP = false;
          if (!BUSY.has(pk) && !QUEUE.some(function (j) { return j.key === pk; })) QUEUE.push({ key: pk, lv: 0, tx: tx, ty: ty, sig: sig, structs: list.slice(), prio: prio - 10.5, frame: FRAME, part: pp });
          else { const q = QUEUE.find(function (j) { return j.key === pk; }); if (q) q.frame = FRAME; }
        }
        if (allP && FL > 0) continue;
      }
      // and the next coarser one is asked for, so a stand-in comes soon
      // round 4: at the middle and far stage before anything else (it is cheap): no plain map of the
      // other style shows through for long; near, the parts in view come first (sharp sooner)
      // (13.12.2026: no coarser stage asked for as a stand-in, floorOf)
    }
    SHOW.gap = FL === lv && nIn ? nGap / nIn : 0;   // (the share of the view not made yet)
    BAND.ok = WAIT ? nReady === nIn : drawn.length === nIn;
    if (WAIT) { SHOW.ready = nReady === nIn; SHOW.full = nDeny > 0 && nReady + nDeny === nIn; }
    if (!FAR && (!SPARK || (g.ticks < HOMET && !G.spar('n')))) prewarm(g, lv, v);   // (23.12.2026: on a phone at the start of a game)
    stockUp(g);
    prefetch(g, lv, v);   // (14.12.2026: on phones too, there only the stage one finer for the middle of the view)
    if (PARTS.size && FRAME % 120 === 0) for (const [pk, pt] of PARTS) if ((pt.seen || 0) < FRAME - 120) dropPart(pk);
    // only what this frame asked for stays in the queue (the camera moves on)
    let n = 0;
    for (let i = 0; i < QUEUE.length; i++) if (QUEUE[i].frame === FRAME) QUEUE[n++] = QUEUE[i];
    QUEUE.length = n;
    QUEUE.sort(function (a, b) { return a.prio - b.prio; });
    pump();
    // the realms and the fog: the overlay per drawn tile (borders and fog are in it, round 2)
    // (round 8, Phase 4: every overlay drawn is kept for the frame, PW.reOverlay lays it again over the
    // page's roads, so a road has one colour on its whole length, in a town and between)
    OVN = 0;
    ctx.imageSmoothingEnabled = lv > 2;
    const tNow = perf.now();
    ovFlush(tNow);
    rndStart(tNow);
    if (FADING.length) fadeSweep(tNow);
    OVFIRST = drawn.some(function (t) { return !t.ov && !t.ovBusy; });
    drawn.sort(function (a, b) { return Math.abs(a.tx + 0.5 - cxm) + Math.abs(a.ty + 0.5 - cym) - Math.abs(b.tx + 0.5 - cxm) - Math.abs(b.ty + 0.5 - cym); });
    let noOv = 0;
    for (const t of drawn) {
      const ov = overlay(g, t, K, viewObj, !t.ov && perf.now() < TBUDGET + S.budgetMs);
      if (ov) {
        // 15.12.2026: the overlay it replaced fades into this one (graphics card only, GLCTX.prev)
        if (t.ovOld) { const a = (tNow - t.ovOldAt) / Math.max(1, FADEMS); if (a >= 1 || ov !== t.ov || !ctx.gl) { freeImg(t.ovOld); t.ovOld = null; } else { ctx.prev = t.ovOld; ctx.mix = Math.max(0, a); } }
        ctx.globalAlpha = t.fadeA === undefined ? 1 : t.fadeA; ovDraw(ctx, ov, null, tileRect(t, s, OX, OY, zd, []), lv > 2); ctx.globalAlpha = 1;
        ctx.prev = null; ctx.mix = 1;
        continue;
      }
      noOv++;
      // no overlay yet: a coarser tile's overlay (round 7: the same edge of the fog), else the fog of
      // the game, smooth, over this tile (never a bright square)
      let o2 = null, t2 = null;
      for (let l2 = t.lv + 1; l2 <= t.lv + 2 && !o2 && (t.lv >= 2 || l2 < 2); l2++) {   // (round 10: two stages up at most; further up its borders are thick blocks; round 11: no far colours on a middle or near tile)
        const F2 = fieldsOf(l2), Fd = fieldsOf(t.lv);
        t2 = CACHE.get(keyOf(l2, Math.floor(t.tx * Fd / F2), Math.floor(t.ty * Fd / F2)));
        if (t2 && t2.cv && t2.ov && (!viewObj.fogGrid || t2.ovFog)) o2 = t2.ov;
      }
      if (o2) {
        const F2 = fieldsOf(t2.lv), Fd = fieldsOf(t.lv), k2 = kOf(K, t2.lv), x = t.tx * Fd, y = t.ty * Fd, w = Math.min(Fd, W - x), h = Math.min(Fd, H - y);
        ovDraw(ctx, o2, [(x - t2.tx * F2) * k2, (y - t2.ty * F2) * k2, w * k2, h * k2], [OX + x * zd, OY + y * zd, w * zd, h * zd], false);
        ctx.imageSmoothingEnabled = lv > 2;
        continue;
      }
      const fc = viewObj.fogCv;
      { const Fd = fieldsOf(t.lv), x = t.tx * Fd, y = t.ty * Fd; ctyDraw(ctx, g, t.lv, x, y, Math.min(Fd, W - x), Math.min(Fd, H - y), OX, OY, zd); }   // (round 12, block 2: the countries at once)
      if (viewObj.fogGrid && fc) {
        const CS = G.POST.cell, Fd = fieldsOf(t.lv), x = t.tx * Fd, y = t.ty * Fd, w = Math.min(Fd, W - x), h = Math.min(Fd, H - y);
        ovDraw(ctx, fc, [x / CS, y / CS, w / CS, h / CS], [OX + x * zd, OY + y * zd, w * zd, h * zd], true);
        ctx.imageSmoothingEnabled = lv > 2;
      }
    }
    // 17.12.2026: zooming out from the near stage (the middle one locked, View.glideStep), the near tiles
    // over it with their overlay, their share by the zoom (ZB), as zooming in
    // (and before that, while the near look is not there yet or only a little, the near tiles under the view
    // go onto the graphics card ahead, within the frame's budget, picture and overlay)
    if (lv === 1 && FL === 1 && ctx.gl && GLX.upLeft > 0) {
      const F0 = fieldsOf(0);
      for (let ty = Math.floor(v.vy0 / F0); ty * F0 < v.vy1 && GLX.upLeft > 0; ty++) for (let tx = Math.floor(v.vx0 / F0); tx * F0 < v.vx1 && GLX.upLeft > 0; tx++) {
        const c0 = CACHE.get(keyOf(0, tx, ty));
        if (!c0 || !c0.cv) continue;
        if (glPre(ctx, c0.cv)) { const o0 = overlay(g, c0, K, viewObj, false); if (o0) glPre(ctx, o0); }
      }
    }
    if (lv === 1 && FL === 1 && ZB > 0.004) {
      ctx.globalAlpha = Math.min(1, ZB);
      for (const t of drawn) {
        const Fd = fieldsOf(t.lv), x = t.tx * Fd, y = t.ty * Fd;
        finer(ctx, g, viewObj, K, 0, x, y, Math.min(Fd, W - x), Math.min(Fd, H - y), OX, OY, zd, true, Math.min(1, ZB), t0); ctx.globalAlpha = Math.min(1, ZB);
      }
      ctx.globalAlpha = 1;
    }
    readyAhead(g, K, viewObj, PRE);
    PW.stats.zb = ZB; ZBLAST = ZB;
    ctx.restore();
    statsUpd();
    PW.stats.drawMs = perf.now() - t0; PW.stats.noOv = noOv; PW.stats.drawn = drawn.length; PW.lastDrawn = drawn; PW.stats.liveOld = LIVE.f ? drawn.filter(function (t) { return t.ov && t.ov.live && t.liveT !== LIVE.now; }).length : 0;   // (lastDrawn: the tiles of this frame, test/grenznaht.js)
    // (for test/zoomladen.js: the stage of the zoom and the one shown, the tiles in view, and whether tiles fade on their own)
    PW.stats.lv = lv; PW.stats.fl = FL; PW.stats.inv = nIn; PW.stats.mix = 0; PW.stats.ready = nReady;
    for (let i = 1; i < drawn.length; i++) if (drawn[i].fadeA !== drawn[0].fadeA) PW.stats.mix = 1;
      // (tiles drawn without their overlay yet: the stand-in fog)
    return true;
  };
  // 17.12.2026: the share of the near look at zoom z: 0 at the middle stage (K / 2 device pixels per field),
  // 1 at the near one (K), smooth between (smoothstep of the logarithm, no kink where it starts or ends)
  function zoomBlend(K, z, dpr) {
    return share(Math.log2(z * dpr * 2 / K / NEAR));
  }
  function share(u) { return u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u); }
  PW.artBlend = function (K, z, dpr) { return share(Math.log2(z * dpr * 2 / K)); };   // (the towns over their signs)
  PW.zoomBlend = zoomBlend;
  // 27.12.2026 (Lenno: «the real pictures come too early, then they are too small»): with «Rework» the models of
  // buildings, ships and planes come in at the first zoom the camera can stand at from S.modelZ on (OpenFront's
  // tiles), out of the signs at the stop before it. So no half faded picture ever stands still, whatever the
  // sharpness of the screen. modelStop: that zoom (CSS pixels per field)
  PW.modelStop = function (g, dpr) { const k = PW.K(g) / dpr; return k * Math.max(1, Math.ceil(S.modelZ / (k * (g.S || 1)) - 0.02)); };
  PW.modelBlend = function (g, z, dpr) { const k = PW.K(g) / dpr, b = PW.modelStop(g, dpr), a = b > k * 1.5 ? b - k : b / 2; return share(Math.log(z / a) / Math.log(b / a)); };
  // 17.12.2026, 18.12.2026 (Lenno: «ganz aussen die alte Karte … je näher desto ähnlicher wie nahe»): how the far map
  // of the graphics card (src/06b_gl.js FS_PIXM) looks at zoom z. far: the share of the map of the normal game, 1 out to
  // S.farZ of the middle stage's zoom (only that map, nothing more to draw), 0 from the band where the landscape's
  // tiles fade in (S.plainBand), smooth between (log of the zoom); m[0]: the light realm tint it goes towards (tintMid)
  const LOOK = { far: 1, m: [0] };
  PW.realmLook = function (g, z, dpr) {
    const K = PW.K(g), z1 = kOf(K, S.plainLv - 1) / dpr, a = z1 * (S.farZ || 0.25), b = z1 * (S.plainBand || 1);
    let far = z <= a ? 1 : z >= b ? 0 : 1 - Math.log(z / a) / Math.log(b / a);
    if (far > 0 && far < 1) far = far * far * (3 - 2 * far);
    LOOK.far = far; LOOK.m[0] = S.rework ? S.fillMid : S.tintMid;   // («Rework»: the same strength as the tiles that come next)
    return LOOK;
  };
  PW.palOf = palOf;
  // round 10, block 1: the tiles of a finer stage l2 over the fields x, y, w, h, drawn smaller (with
  // their overlay), while the stage of the zoom is being made
  // (17.12.2026: a0, now: the zoom's share of the near look, PW.draw; a tile drawn so for the first time fades
  // in over S.fadeMs, not all at once when it comes in the middle of a glide)
  function finer(ctx, g, viewObj, K, l2, x, y, w, h, OX, OY, zd, withOv, a0, now) {
    const F2 = fieldsOf(l2), k2 = kOf(K, l2);
    ctx.imageSmoothingEnabled = true;
    let any = false;
    for (let ty = Math.floor(y / F2); ty * F2 < y + h; ty++) for (let tx = Math.floor(x / F2); tx * F2 < x + w; tx++) {
      const t2 = CACHE.get(keyOf(l2, tx, ty));
      if (!t2 || !t2.cv) continue;
      t2.seen = FRAME;
      if (a0 !== undefined) {
        // (17.12.2026: onto the graphics card within the frame's budget, picture and overlay; twelve new near
        // tiles in one frame were a stall of 45 ms on the way in)
        if (ctx.gl) { const o3 = withOv === false ? null : overlay(g, t2, K, viewObj, false); if (!glTake(ctx, t2.cv) || (o3 && !glTake(ctx, o3))) continue; }
        if (t2.shown === undefined) t2.shown = now;
        const f = t2.shown ? Math.min(1, (now - t2.shown) / S.fadeMs) : 1;
        if (f >= 1 && t2.shown) t2.shown = 0;
        ctx.globalAlpha = a0 * Math.max(0.02, f);
      }
      const x0 = Math.max(x, tx * F2), y0 = Math.max(y, ty * F2), x1 = Math.min(x + w, (tx + 1) * F2, g.W), y1 = Math.min(y + h, (ty + 1) * F2, g.H);
      if (x1 <= x0 || y1 <= y0) continue;
      const sx = (x0 - tx * F2) * k2, sy = (y0 - ty * F2) * k2, sw = (x1 - x0) * k2, sh = (y1 - y0) * k2;
      if (ctx.gl && withOv !== false && !ovReady(g, t2, K, viewObj, ctx)) continue;   // (18.12.2026: on the graphics card only with its overlay, PW.draw)
      ctx.drawImage(t2.cv, sx, sy, sw, sh, OX + x0 * zd, OY + y0 * zd, (x1 - x0) * zd, (y1 - y0) * zd);
      any = true;
      if (withOv === false) continue;
      const o2 = overlay(g, t2, K, viewObj, false);
      ctx.ov = true;
      if (o2) ctx.drawImage(o2, sx, sy, sw, sh, OX + x0 * zd, OY + y0 * zd, (x1 - x0) * zd, (y1 - y0) * zd);
      ctx.ov = false;
      if (!o2) ctyDraw(ctx, g, l2, x0, y0, x1 - x0, y1 - y0, OX, OY, zd);   // (round 12, block 2)
    }
    return any;
  }
  // a coarser stage stands in over the tile tx, ty of stage lv (from stage l0 up): its tiles cover
  // this one; withOv: with its overlay. True when one was there
  function coarser(ctx, g, viewObj, K, lv, l0, tx, ty, OX, OY, zd, withOv) {
    const F = fieldsOf(lv), W = g.W, H = g.H;
    for (let l2 = l0; l2 <= TOP; l2++) {
      const F2 = fieldsOf(l2), t2 = CACHE.get(keyOf(l2, Math.floor(tx * F / F2), Math.floor(ty * F / F2)));
      // (18.12.2026: on the graphics card a stand-in of the middle or near stage only, with its overlay; else the far
      // map under it shows, by the same rule, instead of the far tiles or the small map of the countries)
      if (ctx.gl && withOv && lv < S.plainLv && (l2 >= S.plainLv || !t2 || !t2.cv || !ovReady(g, t2, K, viewObj, ctx))) { if (l2 >= S.plainLv) break; continue; }
      if (!t2 || !t2.cv || (l2 < TOP && !glTake(ctx, t2.cv))) continue;
      seen(t2, 0);   // (15.12.2026: it stands on the screen: never let go for a tile not shown yet)
      const k2 = kOf(K, l2), x = tx * F, y = ty * F, w = Math.min(F, W - x), h = Math.min(F, H - y);
      const sx = (x - t2.tx * F2) * k2, sy = (y - t2.ty * F2) * k2;
      // (round 10: drawn smoothed when two stages coarser was tried, as map viewers do: the software
      // raster took longer, 84 instead of 43 frames over 33 ms in test/speicher.js; coarse pixels it is)
      // (round 11, block 1: on the graphics card smoothing costs nothing: more than one stage coarser
      // it is smoothed, no blocks)
      ctx.imageSmoothingEnabled = !!ctx.gl && l2 - lv > 1;
      ctx.drawImage(t2.cv, sx, sy, w * k2, h * k2, OX + x * zd, OY + y * zd, w * zd, h * zd);
      // round 4: the fog over a stand-in too (it has no overlay of this stage): never a bright patch
      // (round 7: its own overlay, worked out like any tile's: the same frayed fog edge and the realms,
      // not the smooth veil of the cells with two or three bands of half tones at its edge)
      // (round 10, review of block 1: more than two stages coarser, its overlay is left out, its borders
      // would be thick blocks of colour, smoothed a glow; the landscape alone for that moment)
      if (withOv) {
        // (round 11, review of block 2: a stand-in of the far stages, 2 and up, keeps its overlay only for
        // a far view: its countries in full colour stood as blocks beside the light tint of the middle,
        // and over the near view as a violet veil while it faded)
        const o2 = l2 - lv <= 2 && (lv >= 2 || l2 < 2) ? overlay(g, t2, K, viewObj, false) : null, fc = viewObj.fogCv;
        ctx.ov = true;
        if (o2) ctx.drawImage(o2, sx, sy, w * k2, h * k2, OX + x * zd, OY + y * zd, w * zd, h * zd);
        ctx.ov = false;
        if (!o2) {
          // (round 12, block 2: the small map of the countries, then the fog over it)
          ctyDraw(ctx, g, lv, x, y, w, h, OX, OY, zd);
          if (viewObj.fogGrid && fc) { const CS = G.POST.cell; ctx.imageSmoothingEnabled = true; ctx.drawImage(fc, x / CS, y / CS, w / CS, h / CS, OX + x * zd, OY + y * zd, w * zd, h * zd); }
        }
      }
      ctx.imageSmoothingEnabled = lv > 2;
      return true;
    }
    return false;
  }
  // round 8, Phase 4 (review 7: «the streets partly mauve, partly grey»): the overlays of the last frame,
  // drawn again over the page's roads (src/06_view.js roadPix: they come after the landscape, untinted)
  const OVL = [];
  let OVN = 0;
  function ovDraw(ctx, img, src, dst, smooth) {
    ctx.imageSmoothingEnabled = smooth;
    ctx.ov = true;   // (on the graphics card it goes with the landscape under it in one pass, PW.glEnd)
    if (src) ctx.drawImage(img, src[0], src[1], src[2], src[3], dst[0], dst[1], dst[2], dst[3]); else ctx.drawImage(img, dst[0], dst[1], dst[2], dst[3]);
    ctx.ov = false;
    if (ctx === NOCTX) return;
    const e = OVL[OVN] || (OVL[OVN] = {});
    e.img = img; e.src = src; e.dst = dst; e.sm = smooth; OVN++;
  }
  // ctx clipped by the caller to its roads; the overlays at the device's pixels, as PW.draw laid them
  PW.reOverlay = function (ctx) {
    if (!OVN) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < OVN; i++) { const e = OVL[i]; if (e.img.gltok || !(e.img.width > 0)) continue; ctx.imageSmoothingEnabled = e.sm; if (e.src) ctx.drawImage(e.img, e.src[0], e.src[1], e.src[2], e.src[3], e.dst[0], e.dst[1], e.dst[2], e.dst[3]); else ctx.drawImage(e.img, e.dst[0], e.dst[1], e.dst[2], e.dst[3]); }
    ctx.restore();
  };
  const NOCTX = { save: function () {}, restore: function () {}, setTransform: function () {}, drawImage: function () {}, imageSmoothingEnabled: false, globalAlpha: 1, globalCompositeOperation: 'source-over' };
  // 18.12.2026: a picture already a texture (PW.covers: what is drawn this frame without waiting for the budget)
  function onCard(img) { if (!img) return false; const e = GLX.tex.get(img); return !!e && e.v === (img.__v || 0); }
  // 18.12.2026: the overlay of a tile there and on the graphics card (asked for when not; within the frame's budget)
  function ovReady(g, t, K, viewObj, ctx) {
    const ov = overlay(g, t, K, viewObj, false);
    return !!ov && glPre(ctx, ov);
  }
  function blitTile(ctx, t, cv, s, OX, OY, zd) {
    const r = tileRect(t, s, OX, OY, zd);
    ctx.drawImage(cv, r[0], r[1], r[2], r[3]);
  }
  // 17.12.2026 (Blackout: «stripes of boxes when zooming in and out», a line of one pixel in the colour
  // of the page across the map): a tile's place on the screen, both edges rounded to device pixels and
  // the size their difference. Before, the left edge and the width were rounded each on its own: while
  // the zoom glides (and on a phone at a scale between whole steps) round(x) + round(w) fell one pixel
  // short of the next tile's round(x), and the page showed through between them. Now the right edge of
  // one tile is the left edge of the next. The overlay goes to the same rectangle (GLCTX pairs them)
  const RECT = [0, 0, 0, 0];
  function tileRect(t, s, OX, OY, zd, out) {
    const F = fieldsOf(t.lv), x = OX + t.tx * F * zd, y = OY + t.ty * F * zd, r = out || RECT;
    r[0] = Math.round(x); r[1] = Math.round(y);
    r[2] = Math.round(x + t.cv.width * s) - r[0]; r[3] = Math.round(y + t.cv.height * s) - r[1];
    return r;
  }

  // ---------------------------------------------------------------- the graphics card (round 11, block 1)
  // The tiles as textures on a WebGL 2 canvas of their own, just under the page's canvas (which carries
  // the roads, buildings and the rest, see-through): PW.draw keeps all its choices and draws through
  // GLCTX, a stand-in for the 2D context that notes each drawImage as a textured quad; PW.glEnd draws
  // them. «nearest» where the 2D path drew without smoothing (the pixels stay sharp), linear where it
  // smoothed. A tile and its overlay (realms, borders, fog) at the same place go in one pass. Each
  // picture is loaded once, and again when it changed (__v); its texture goes with its tile (glDrop) or
  // after two seconds unused. Without WebGL 2 (or ?pixgl=0, or the context lost) the 2D path as before.
  const GLX = { nq: 0, px: 0, nup: 0, upPx: 0, upLeft: 0, held: 0, on: false, tried: false, gl: null, cv: null, u: null, tex: new Map(), frame: 0, w: 0, h: 0, unit: 0, bound: [null, null, null], alias: [] };
  const GLVS = '#version 300 es\nuniform vec4 uDst; uniform vec4 uSrc; uniform vec4 uSrc2; uniform vec2 uView; out vec2 vT; out vec2 vO;\n' +
    'void main() { vec2 p = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)); vT = uSrc.xy + p * uSrc.zw; vO = uSrc2.xy + p * uSrc2.zw;\n' +
    ' vec2 d = (uDst.xy + p * uDst.zw) / uView; gl_Position = vec4(d.x * 2.0 - 1.0, 1.0 - d.y * 2.0, 0.0, 1.0); }';
  // 15.12.2026: uP the overlay an overlay replaces, uF how far the fade has come (1: none); both
  // premultiplied, so the mix is exact (no border paler halfway)
  // 17.12.2026 (Lenno: «nichts darf flackern oder schwabbeln»): a picture drawn pixel for pixel (uS, uS2: its
  // overlay) is sampled «sharp bilinear»: inside an art pixel its colour, only across the edge between two
  // a blend one device pixel wide. At a whole magnification the same pixels as before (every device pixel
  // samples the middle of its art pixel); while the zoom glides between them, the edges of the land, the
  // borders and the pixels move smoothly with it instead of jumping a device pixel here and there
  const GLFS = '#version 300 es\nprecision highp float; uniform sampler2D uT; uniform sampler2D uO; uniform sampler2D uP; uniform float uA; uniform float uM; uniform float uF; uniform float uS; uniform float uS2; uniform float uG; in vec2 vT; in vec2 vO; out vec4 o;\n' +
    // 25.12.2026 («too pixelated»): drawn larger, the stairs of the art pixels become slopes: each art pixel in four
    // quarters, a quarter taking the colour of its two neighbours when those are alike and the other two differ
    // (Scale2x), and soft transitions between the quarters. Straight lines and single dots stay. ?glatt=0: as before
    'bool eq(vec4 a, vec4 b) { vec4 d = abs(a - b); return d.r + d.g + d.b + d.a < 0.09; }\n' +
    'vec4 qt(sampler2D s, ivec2 q, ivec2 hi) { ivec2 c = q >> 1, o = (q & 1) * 2 - 1; vec4 P = texelFetch(s, clamp(c, ivec2(0), hi), 0), A = texelFetch(s, clamp(c + ivec2(o.x, 0), ivec2(0), hi), 0), B = texelFetch(s, clamp(c + ivec2(0, o.y), ivec2(0), hi), 0);\n' +
    ' if (!eq(A, B) || eq(A, P)) return P; vec4 C = texelFetch(s, clamp(c - ivec2(o.x, 0), ivec2(0), hi), 0), D = texelFetch(s, clamp(c - ivec2(0, o.y), ivec2(0), hi), 0); return eq(A, C) || eq(B, D) ? P : A; }\n' +
    'vec4 px(sampler2D s, vec2 uv, float sh) { if (sh < 0.5) return texture(s, uv); vec2 sz = vec2(textureSize(s, 0)), t = uv * sz;\n' +
    (/[?&]glatt=0/.test(typeof location !== 'undefined' ? location.search : '') ? '' : ' vec2 w = fwidth(t) * 2.0; if (uG > 0.5 && w.x < 1.05) { vec2 u = t * 2.0 - 0.5, b = floor(u), f = clamp((u - b - 0.5) / max(w, vec2(0.7)) + 0.5, 0.0, 1.0); ivec2 i = ivec2(b), hi = ivec2(sz) - 1; return mix(mix(qt(s, i, hi), qt(s, i + ivec2(1, 0), hi), f.x), mix(qt(s, i + ivec2(0, 1), hi), qt(s, i + ivec2(1, 1), hi), f.x), f.y); }\n') +
    ' vec2 m = floor(t + 0.5), d = max(fwidth(t), vec2(1e-4)); return texture(s, (m + clamp((t - m) / d, -0.5, 0.5)) / sz); }\n' +
    // 25.12.2026, «Rework» (uG 1): quite near the ground gets a grain in quarters of an art pixel, the size of the new
    // pictures' own points: tufts of grass, stones, darker and lighter in groups; on water only the broad change
    'float hs(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\n' +
    'vec3 grain(vec3 c, vec2 uv) { vec2 t = uv * vec2(textureSize(uT, 0)); float d = 1.0 / max(fwidth(t.x), 1e-3), k = clamp((d - 2.6) / 2.4, 0.0, 1.0); if (k <= 0.0) return c; vec2 q = floor(t * 4.0), g = floor(t * 4.0 / 3.0), b = floor(t * 4.0 / 7.0); float w = step(c.r + 0.06, c.b), n = hs(q), m = hs(g + 51.0), l = hs(b + 17.0);\n' +
    ' float v = (m - 0.5) * 0.045 + (l - 0.5) * 0.035 + (n > 0.965 ? 0.09 : n < 0.05 ? -0.11 : (n - 0.5) * 0.03); if (hs(floor((t * 4.0 + vec2(0.0, 1.0)))) < 0.05 && n >= 0.05) v += 0.05; return c * (1.0 + v * k * mix(1.0, 0.0, w)); }\n' +
    'void main() { vec4 c = px(uT, vT, uS); if (uG > 0.5 && uS > 0.5) c.rgb = grain(c.rgb, vT); if (uM > 0.5) { vec4 q = px(uO, vO, uS2); if (uF < 1.0) q = mix(px(uP, vO, uS2), q, uF); c = q + c * (1.0 - q.a); } else if (uF < 1.0) c = mix(px(uP, vT, uS), c, uF); o = c * uA; }';
  function glDrop(img) {
    if (!img || !GLX.gl) return;
    const e = GLX.tex.get(img);
    if (e) { GLX.gl.deleteTexture(e.t); if (e.mt) GLX.gl.deleteTexture(e.mt); if (e.sm) GLX.gl.deleteTexture(e.sm); GLX.tex.delete(img); GLX.bound[0] = GLX.bound[1] = GLX.bound[2] = null; }
  }
  PW.glInit = function (under) {
    if (GLX.tried) return GLX.on;
    GLX.tried = true;
    try {
      if (typeof document === 'undefined' || !under || !under.parentNode) return false;
      if (/[?&]pixgl=0/.test(location.search)) return false;
      const cv = document.createElement('canvas');
      cv.id = 'cvPix'; cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
      const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      if (!gl) return false;
      const sh = function (type, src) { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, GLVS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, GLFS));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr); GLX.pr = pr;
      const U = function (n) { return gl.getUniformLocation(pr, n); };
      GLX.u = { dst: U('uDst'), src: U('uSrc'), src2: U('uSrc2'), view: U('uView'), a: U('uA'), m: U('uM'), f: U('uF'), s: U('uS'), s2: U('uS2'), g: U('uG') };
      gl.uniform1i(U('uT'), 0); gl.uniform1i(U('uO'), 1); gl.uniform1i(U('uP'), 2); gl.uniform1f(GLX.u.f, 1); GLX.fm = 1;
      GLX.vao = gl.createVertexArray(); gl.bindVertexArray(GLX.vao);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); GLX.on = false; GLX.tex.clear(); LIVE.p = null; LIVE.f = null; LIVE.rt = LIVE.ft = LIVE.palT = LIVE.fogT = null; LIVE.rw = LIVE.rh = LIVE.fw = 0; cv.hidden = true; PW.clear(); });   // (round 12: the tiles live only as textures: all made again, as bitmaps for the 2D path)
      under.parentNode.insertBefore(cv, under);
      GLX.gl = gl; GLX.cv = cv; GLX.on = true;
    } catch (e) {
      if (typeof console !== 'undefined') console.warn('Pixel-Landschaft ohne WebGL:', e.message);
      GLX.on = false;
    }
    return GLX.on;
  };
  PW.glOn = function () { return GLX.on; };
  PW.glForget = function (img) { glDrop(img); };   // (a picture that is gone: its texture too)
  // the largest texture of the landscape's WebGL (0 without it): the plain map of the page must fit (G.lowF)
  PW.glMaxTex = function () { return GLX.on && GLX.gl ? GLX.gl.getParameter(GLX.gl.MAX_TEXTURE_SIZE) : 0; };
  // nothing of the landscape there this frame (the 2D path draws it, or the plain map shows)
  PW.glBlank = function () { if (GLX.on && !GLX.cv.hidden) GLX.cv.hidden = true; };
  // The start of a frame: the canvas at the size of the page's, to be cleared (to the sea when the
  // landscape covers the whole view); then PW.draw with the returned context, then PW.glEnd.
  // The quads are only noted while PW.draw runs; PW.glEnd draws them when they differ from the last
  // ones drawn (another camera, a new or changed picture). Else the canvas keeps its picture: a view
  // that stands still costs the graphics card nothing, and a second View.draw in the same frame
  // with the same camera neither (the software graphics of the tests fills about 10 ms per screen)
  const ST = 12;   // numbers per quad: source x, y, w, h, target x, y, w, h, smooth, alpha, overlay, fade (1: none; REC.img2 the old one)
  const REC = { n: 0, img: [], img2: [], v: [], f: new Float64Array(0), sea: -1 }, LAST = { n: -1, img: [], img2: [], v: [], f: new Float64Array(0), w: 0, h: 0, sea: -2 };
  let PAIR = new Int32Array(0);
  PW.glFrame = function (cvw, cvh, sea) {
    if (!GLX.on) return null;
    const cv = GLX.cv;
    if (cv.hidden) { cv.hidden = false; LAST.n = -1; }
    if (cv.width !== cvw || cv.height !== cvh) { cv.width = cvw; cv.height = cvh; LAST.n = -1; }
    REC.n = 0; REC.sea = sea ? (sea[0] << 16) | (sea[1] << 8) | sea[2] : -1;
    GLX.frame++; GLX.upLeft = S.upMax;
    // the bitmaps of the last frame now held only as textures (glKeep) are forgotten here
    if (GLX.alias.length) { for (const img of GLX.alias) GLX.tex.delete(img); GLX.alias.length = 0; }
    // textures unused for two seconds go (a part, the fog, a picture let go without glDrop); not those
    // of the tiles in the cache, which live only there (round 12; they go with their tile, glDrop)
    if (GLX.frame % 60 === 0) for (const [img, e] of GLX.tex) if (!(img.gltok && tokLive(img)) && e.used < GLX.frame - 120) { GLX.gl.deleteTexture(e.t); GLX.tex.delete(img); GLX.bound[0] = GLX.bound[1] = GLX.bound[2] = null; }
    GLCTX.globalAlpha = 1; GLCTX.imageSmoothingEnabled = false; GLCTX.ov = false;
    return GLCTX;
  };
  PW.glEnd = function () {
    if (!GLX.on) return;
    const gl = GLX.gl, cv = GLX.cv, n = REC.n, f = REC.f;
    let same = LAST.n === n && LAST.sea === REC.sea && LAST.w === cv.width && LAST.h === cv.height;
    for (let i = 0; i < n && same; i++) if (REC.img[i] !== LAST.img[i] || REC.v[i] !== LAST.v[i] || REC.img2[i] !== LAST.img2[i]) same = false;
    for (let i = 0; i < n * ST && same; i++) if (f[i] !== LAST.f[i]) same = false;
    if (same) return;
    GLX.nd = (GLX.nd || 0) + 1;
    if (GLX.w !== cv.width || GLX.h !== cv.height) { GLX.w = cv.width; GLX.h = cv.height; gl.viewport(0, 0, GLX.w, GLX.h); gl.uniform2f(GLX.u.view, GLX.w, GLX.h); }
    { const v = S.rework ? 1 : 0; if (GLX.gr !== v) { GLX.gr = v; gl.uniform1f(GLX.u.g, v); } }
    const sea = REC.sea;
    if (sea >= 0) gl.clearColor((sea >> 16) / 255, ((sea >> 8) & 255) / 255, (sea & 255) / 255, 1); else gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // a landscape quad (alpha 1) and an overlay later at exactly the same place: one pass (the tiles of
    // a stage do not overlap, so the overlay may come sooner)
    if (PAIR.length < n) PAIR = new Int32Array(Math.max(256, n * 2));
    PAIR.fill(-1, 0, n);
    for (let j = 0; j < n; j++) {
      const oj = j * ST;
      if (!f[oj + 10] || f[oj + 9] !== 1) continue;
      for (let i = j - 1; i >= 0; i--) {
        const oi = i * ST;
        if (f[oi + 10] || PAIR[i] !== -1 || f[oi + 9] !== 1) continue;
        if (f[oi + 4] === f[oj + 4] && f[oi + 5] === f[oj + 5] && f[oi + 6] === f[oj + 6] && f[oi + 7] === f[oj + 7]) { PAIR[i] = j; PAIR[j] = -2; break; }
      }
    }
    for (let i = 0; i < n; i++) if (PAIR[i] !== -2) glQuad(i, PAIR[i]);
    // what was drawn, for the next frame (the lists swap)
    const ti = LAST.img, tv = LAST.v, tf = LAST.f, t2 = LAST.img2;
    LAST.img = REC.img; LAST.v = REC.v; LAST.f = REC.f; LAST.img2 = REC.img2; LAST.n = n; LAST.sea = sea; LAST.w = cv.width; LAST.h = cv.height;
    REC.img = ti; REC.v = tv; REC.f = tf; REC.img2 = t2;
  };
  function rec(img, sx, sy, sw, sh, dx, dy, dw, dh, smooth, alpha, ov, prev, mix) {
    if (!img || !(img.width > 0) || alpha <= 0) return;
    const i = REC.n++, o = i * ST;
    if (REC.f.length < o + ST) { const f2 = new Float64Array(Math.max(64 * ST, REC.f.length * 2)); f2.set(REC.f); REC.f = f2; }
    const f = REC.f;
    REC.img[i] = img; REC.v[i] = img.__bn > 0 ? -GLX.frame : img.__v || 0;   // (the plain map with blocks still to load: drawn again, upBlocks goes on) REC.img2[i] = prev && mix < 1 ? prev : null;
    f[o] = sx; f[o + 1] = sy; f[o + 2] = sw; f[o + 3] = sh; f[o + 4] = dx; f[o + 5] = dy; f[o + 6] = dw; f[o + 7] = dh; f[o + 8] = smooth ? 1 : 0; f[o + 9] = alpha; f[o + 10] = ov ? 1 : 0; f[o + 11] = REC.img2[i] ? mix : 1;
    const e = GLX.tex.get(img);
    if (e) e.used = GLX.frame;
    if (REC.img2[i]) { const e2 = GLX.tex.get(REC.img2[i]); if (e2) e2.used = GLX.frame; }
  }
  // round 13, block 1 (point 2; Babylon.js and 3DTilesRenderer load a few textures per frame, doku/recherche-runde13.md):
  // may this tile's picture be drawn this frame? Yes when its texture is there; a new one only while
  // the frame's budget lasts (S.upMax, reset in PW.glFrame)
  function glTake(ctx, img) {
    if (!ctx.gl || !GLX.on || !img) return true;
    const e = GLX.tex.get(img);
    if (e && e.v === (img.__v || 0)) return true;
    if (GLX.upLeft > 0) { GLX.upLeft -= upCost(img); return true; }
    GLX.held++;
    return false;
  }
  // (15.12.2026) a picture onto the graphics card before it is shown, within the frame's budget; true
  // when it is there (or no card is used)
  function glPre(ctx, img) {
    if (!ctx.gl || !GLX.on || !img) return true;
    const e = GLX.tex.get(img);
    if (e && e.v === (img.__v || 0)) { e.used = GLX.frame; return true; }
    if (GLX.upLeft <= 0) return false;
    GLX.upLeft -= upCost(img);
    return !!bindTex(0, img, false);
  }
  // (23.12.2026) what a picture takes of the frame's budget S.upMax: a near tile 1, a middle one of the Earth (192 ×
  // 192) a quarter, or a whole view of them came two by two, over seconds
  function upCost(img) { return Math.max(0.15, Math.min(1, img.width * img.height / 160000)); }
  // tiles made ahead onto the card, and their overlays worked out, with what this frame's budget leaves over: a
  // view zoomed or moved onto them then stands there whole, without a long frame
  function readyAhead(g, K, viewObj, ctx) {
    if (!GLX.on || !ctx.gl) return;
    let n = 3;
    for (const t of CACHE.values()) {
      if (t.seen !== FRAME || !t.cv || t.lv >= S.plainLv) continue;
      if (GLX.upLeft <= 0) return;
      if (!t.cv.gltok) glPre(ctx, t.cv);
      else if (n > 0 && !t.ov && LIVE.f && t.maskA && liveOn(g, t.lv)) { n--; liveOv(g, t, K, viewObj); }
    }
  }
  PW.glStats = function () { let n = 0, b = 0; for (const e of GLX.tex.values()) { n++; b += e.w * e.h * 4; } return { on: GLX.on, tex: n, bytes: b, frames: GLX.frame, quads: GLX.nq, uploads: GLX.nup, upPx: GLX.upPx, held: GLX.held, px: GLX.px, redraws: GLX.nd }; };
  // the changed blocks of the plain map into its bound texture, runs of blocks in a row as one piece,
  // from where the last frame stopped, until UP_PX points; true when none is left
  const UP_PX = 196608;
  function pxU8(img) { const px = img.__px; return img.__pu && img.__pu.buffer === px.buffer ? img.__pu : (img.__pu = new Uint8Array(px.buffer, px.byteOffset, px.length)); }
  function upBlocks(gl, img) {
    const bd = img.__bd, bw = img.__bw, B = img.__blk, W = img.width, H = img.height, n = bd.length;
    if (!img.__bn) return true;
    let left = UP_PX, i = img.__bc % n, seen = 0;
    const pu = pxU8(img);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W);
    while (seen < n && left > 0 && img.__bn > 0) {
      if (!bd[i]) { i++; seen++; if (i >= n) i = 0; continue; }
      const bx = i % bw, by = (i / bw) | 0;
      let ex = bx;
      while (ex + 1 < bw && bd[i + ex + 1 - bx]) ex++;
      const x = bx * B, y = by * B, w = Math.min(W, (ex + 1) * B) - x, h = Math.min(B, H - y);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pu);
      for (let k = bx; k <= ex; k++) bd[i + k - bx] = 0;
      img.__bn -= ex - bx + 1; left -= w * h; GLX.upPx += w * h;
      seen += ex - bx + 1; i += ex - bx + 1; if (i >= n) i = 0;
    }
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    img.__bc = i;
    return img.__bn <= 0;
  }
  // the texture of a picture on unit 0 or 1, loaded when new or changed, with its filter
  function bindTex(unit, img, smooth) {
    const gl = GLX.gl, v = img.__v || 0;
    if (GLX.unit !== unit) { gl.activeTexture(gl.TEXTURE0 + unit); GLX.unit = unit; }
    let e = GLX.tex.get(img);
    if (!e) { e = { t: gl.createTexture(), v: -1, filt: -1, w: img.width, h: img.height, used: GLX.frame }; GLX.tex.set(img, e); }
    if (GLX.bound[unit] !== e.t) { gl.bindTexture(gl.TEXTURE_2D, e.t); GLX.bound[unit] = e.t; }
    if (e.v !== v) {
      GLX.nup++;
      // 17.12.2026: the plain map of the page (View.picture: __px, the blocks changed __bd) only in its
      // changed blocks, at most UP_PX points a frame; the rest in the next frames (e.v stays behind).
      // Loading the changed rows at once was 16 MB every 300 ms on the phone (every tile of «Erde
      // (leicht)»: frames of 120 ms while the borders move everywhere)
      let full = true;
      if (img.__px && img.__bd && e.v >= 0 && e.w === img.width && e.h === img.height && !img.__all) {
        full = false;
        if (upBlocks(gl, img)) e.v = v;
      } else {
        GLX.upPx += img.width * img.height;
        if (img.__px) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, img.width, img.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pxU8(img));   // (the plain map: from its pixels, its canvas may be empty, View.picture)
        else try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); } catch (err) { gl.deleteTexture(e.t); GLX.tex.delete(img); GLX.bound[unit] = null; return null; }   // (a closed bitmap)
        if (img.__bd) { img.__bd.fill(0); img.__bn = 0; img.__all = 0; }
      }
      if (e.v < 0) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      if (full) e.v = v;
      e.w = img.width; e.h = img.height;
      if (img.__own) glKeep(img, e);
    }
    const fl = gl.LINEAR;   // (17.12.2026: pixel for pixel too, the shader samples it sharp, GLFS)
    if (e.filt !== fl) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl); e.filt = fl; }
    return e;
  }
  // Round 12 (memory; Mapbox and OpenLayers keep a tile as a texture only): a tile's picture or
  // overlay, once on the graphics card, is held only there. A token of its size takes its place in
  // the tile (and as the key of its texture), the bitmap is closed; the texture goes with the tile
  // (glDrop). This frame's list still names the bitmap: an alias until the next frame.
  function glKeep(img, e) {
    const t = img.__own, f = img.__f;
    img.__own = null;
    if (!t || t[f] !== img) return;
    const tok = { width: img.width, height: img.height, __v: img.__v || 0, gltok: true, t: t };
    GLX.tex.set(tok, e); GLX.alias.push(img);
    t[f] = tok;
    if (img.close) img.close();
  }
  // a token's tile still in the cache and holding it (else its texture goes after two seconds unused:
  // a tile let go by PW.clear, or replaced while its overlay went another way)
  function tokLive(tok) { const t = tok.t; return CACHE.get(keyOf(t.lv, t.tx, t.ty)) === t && (t.cv === tok || t.ov === tok || t.ovOld === tok); }
  // quad i of the list, with quad j (its overlay) in the same pass when j >= 0
  function glQuad(i, j) {
    const gl = GLX.gl, u = GLX.u, f = REC.f, o = i * ST;
    const e = bindTex(0, REC.img[i], f[o + 8] > 0);
    if (!e) return;
    gl.uniform4f(u.dst, f[o + 4], f[o + 5], f[o + 6], f[o + 7]);
    gl.uniform4f(u.src, f[o] / e.w, f[o + 1] / e.h, f[o + 2] / e.w, f[o + 3] / e.h);
    gl.uniform1f(u.a, f[o + 9]);
    const sh = f[o + 8] > 0 ? 0 : 1;
    if (GLX.sh !== sh) { gl.uniform1f(u.s, sh); GLX.sh = sh; }
    let m = 0;
    if (j >= 0) {
      const p = j * ST, e2 = bindTex(1, REC.img[j], f[p + 8] > 0);
      if (e2) { m = 1; gl.uniform4f(u.src2, f[p] / e2.w, f[p + 1] / e2.h, f[p + 2] / e2.w, f[p + 3] / e2.h); const sh2 = f[p + 8] > 0 ? 0 : 1; if (GLX.sh2 !== sh2) { gl.uniform1f(u.s2, sh2); GLX.sh2 = sh2; } }
    }
    if (GLX.m !== m) { gl.uniform1f(u.m, m); GLX.m = m; }
    // 15.12.2026: the overlay's old picture on unit 2 while it fades (same size, same place in it)
    const k = j >= 0 ? j : i, pk = REC.img2[k];
    let fm = 1;
    if (pk && (j >= 0 || f[o + 10])) { const ek = GLX.tex.get(REC.img[k]), ep = bindTex(2, pk, f[k * ST + 8] > 0); if (ep && ek && ep.w === ek.w && ep.h === ek.h) fm = f[k * ST + 11]; }
    if (GLX.fm !== fm) { gl.uniform1f(u.f, fm); GLX.fm = fm; }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); GLX.nq++; GLX.px += Math.max(0, Math.min(GLX.w, f[o + 4] + f[o + 6]) - Math.max(0, f[o + 4])) * Math.max(0, Math.min(GLX.h, f[o + 5] + f[o + 7]) - Math.max(0, f[o + 5]));   // (round 13: the area filled, test/speicher.js)
    // (an overlay that could not be loaded: the landscape alone; one that was: drawn)
  }
  const GLCTX = {
    gl: true, ov: false, prev: null, mix: 1, imageSmoothingEnabled: false, globalAlpha: 1, globalCompositeOperation: 'source-over',
    save: function () {}, restore: function () { this.globalAlpha = 1; }, setTransform: function () {},
    drawImage: function (img, a, b, c, d, e, f, g, h) {
      if (e === undefined) rec(img, 0, 0, img.width, img.height, a, b, c, d, this.imageSmoothingEnabled, this.globalAlpha, this.ov, this.prev, this.mix);
      else rec(img, a, b, c, d, e, f, g, h, this.imageSmoothingEnabled, this.globalAlpha, this.ov, this.prev, this.mix);
    }
  };

  // Round 12, block 2 (point 9, doku/leistung.md «Auf einem echten Handy messen»): with ?messen=1 a small
  // panel in the corner: frames per second, the gap between frames (median, share over 33 ms) over the
  // last 10 s, the landscape's tiles and textures, the JS heap where the browser tells it. «Zoomtest»
  // zooms as test/speicher.js does (3 × 120 frames from far to the game zoom and back, round the middle
  // of the view) and shows its numbers; they can be read off and copied
  if (typeof location !== 'undefined' && /[?&]messen=1/.test(location.search)) {
    const gaps = [], q = function (a, p) { const s2 = a.slice().sort(function (x, y) { return x - y; }); return s2.length ? s2[Math.min(s2.length - 1, Math.floor(p * s2.length))] : 0; };
    let last = 0, box = null, out = null, run = null;
    const loop = function (now) {
      if (last) { gaps.push(now - last); if (gaps.length > 600) gaps.shift(); }
      last = now;
      if (run) run(now);
      requestAnimationFrame(loop);
    };
    const show = function () {
      if (!box) return;
      const n = gaps.length, md = q(gaps, 0.5), over = gaps.filter(function (x) { return x > 33.4; }).length, gs = PW.glStats(), mem = performance.memory;
      out.textContent = 'Bilder/s ' + (md ? (1000 / md).toFixed(0) : '-') + ' | Abstand Median ' + md.toFixed(1) + ' ms, über 33 ms ' + over + ' von ' + n +
        '\nKacheln ' + PW.stats.tiles + ' / ' + (PW.stats.bytes / 1048576).toFixed(0) + ' MB, Texturen ' + gs.tex + ' / ' + (gs.bytes / 1048576).toFixed(0) + ' MB' +
        (mem ? '\nJS-Heap der Seite ' + (mem.usedJSHeapSize / 1048576).toFixed(0) + ' MB' : '') + (box.res ? '\n' + box.res : '');
    };
    const zoomTest = function () {
      const v = G.debug && G.debug.view, g = v && v.game;
      if (!v || !g || run) return;
      const S2 = g.S || 1, cx = v.cam.x, cy = v.cam.y, z0 = v.cam.z, N = 60, all = [];
      let k = 0, rep = 0, prev = 0;
      box.res = 'Zoomtest läuft …';
      run = function (now) {
        if (prev) all.push(now - prev);
        prev = now;
        const f = k < N ? k / (N - 1) : 1 - (k - N) / (N - 1);
        v.fly = null; v.cam.x = cx; v.cam.y = cy; v.cam.z = 1.5 * Math.pow(16 / 1.5, f) / S2; v.clampCam();
        if (++k >= 2 * N) { k = 0; prev = 0; if (++rep >= 3) {
          run = null; v.cam.z = z0; v.clampCam();
          box.res = 'Zoomtest (3 × 120 Bilder): Abstand Median ' + q(all, 0.5).toFixed(1) + ' ms, 95 % ' + q(all, 0.95).toFixed(1) + ', max ' + q(all, 1).toFixed(0) + ', über 33 ms ' + all.filter(function (x) { return x > 33.4; }).length + ' von ' + all.length;
        } }
      };
    };
    const make = function () {
      box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:99999;background:rgba(20,22,30,.85);color:#e8e8e8;font:11px/1.35 monospace;padding:4px 6px;white-space:pre;pointer-events:auto;border-radius:3px';
      out = document.createElement('div');
      const b = document.createElement('button');
      b.textContent = 'Zoomtest'; b.style.cssText = 'font:11px monospace;margin-top:3px';
      b.onclick = zoomTest;
      box.appendChild(out); box.appendChild(b); document.body.appendChild(box);
      setInterval(show, 1000);
      requestAnimationFrame(loop);
    };
    if (document.body) make(); else addEventListener('DOMContentLoaded', make);
  }
})(globalThis.G);
