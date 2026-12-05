// Round 8 of the pixel version (doku/pixel-auftrag.md, «Runde 8»): the errors the reviewers found in
// rounds 5 to 7, measured on the data the page draws from, not on screenshots: the plans of the towns
// (G.pixPlanOf), the pixels of tracks and roads (trackShape, roadShape in src/06_view.js, kept with
// G.pixTest) and the landscape as a tile shows it, with what each pixel is (G.PixWorld.testRender,
// G.PixMap.render with o.cls; no menu, fog or realms).
//   node test/pixfehler.js [abschnitt,...] [ort,...]
// Abschnitte: gleise, bahnhof, treppe, strassen, formen, landschaft, stil. Orte: s167-0 s167-2 s167-4 s168-0 s168-2 s168-4 s169
// start spaet (default all). HTML=build/pixel.html. Every number must be 0 («alles 0»).
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const HTML = path.resolve(process.env.HTML || path.join(__dirname, '..', 'build', 'pixel.html'));
const ALL_SEC = ['gleise', 'bahnhof', 'treppe', 'strassen', 'formen', 'landschaft', 'stil'];
const ALL_ORT = ['s167-0', 's167-2', 's167-4', 's168-0', 's168-2', 's168-4', 's169', 'start', 'spaet'];
const SEC = process.argv[2] && process.argv[2] !== 'alle' ? process.argv[2].split(',') : ALL_SEC;
const ORT = process.argv[3] ? process.argv[3].split(',') : ALL_ORT;
const VERB = !!process.env.V;   // V=1: every error with its place

// ------------------------------------------------------------------ the page: set up and read out
async function open(browser, ort) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 760 } })).newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  if (process.env.PCON) page.on('console', (m) => console.log('PAGE', m.text()));
  if (ort === 'start' || ort === 'spaet') {
    await page.goto('file://' + HTML + '?worker=0&karte=erde');
    await page.evaluate(() => { G.pixTest = true; });
    await page.waitForTimeout(800);
    await page.evaluate(() => { let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });   // (round 8: the game's seed fixed, the same game every run)
    await page.click('#fStart');
    if (ort === 'spaet') await page.evaluate(() => { window.__byTicks = true; });
    await page.waitForFunction(() => {
      const g = G.debug.game;
      if (!g || g.players.length <= 5) return false;
      if (window.__byTicks && !window.__held) { const m = document.getElementById('modal'); if (m) m.style.display = 'none'; document.getElementById('bPause').click(); window.__held = true; }   // (round 8: paused at once, «spaet» by ticks)
      return true;
    }, null, { timeout: 300000, polling: 'raf' });
    if (ort === 'spaet') await page.evaluate(() => { const g = G.debug.game; while (g.ticks < 8) g.tick(); });   // (the start point always at the same tick)
    await page.evaluate(() => {
      const g = G.debug.game, W = g.W, x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W);   // as test/pixshot.js: Lombardy
      let best = -1;
      for (let y = 600; y < 900 && best < 0; y++) { const t = y * W + x0; if (g.canSpawnAt(t)) best = t; }
      G.debug.act({ k: 'spawn', t: best }); window.__spawn = best;   // (round 8: the towns of «spaet» around it, the same every run)
    });
    if (ort === 'spaet') await page.evaluate(() => { const g = G.debug.game; while (g.phase !== 'play') g.tick(); });
    await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 120000 });
    // round 8: «spaet» by ticks, not by the clock (as test/pixshot.js): paused, the game run on to a
    // fixed tick, so every run measures the same routes and towns
    const tickTo = (n) => page.evaluate((n) => { const g = G.debug.game; while (g.ticks < g.playStart + n) g.tick(); }, n);
    if (ort === 'spaet') { await page.evaluate(() => { const m = document.getElementById('modal'); if (m) m.style.display = 'none'; }); await tickTo(60); }
    else await page.waitForTimeout(300);
    if (ort === 'spaet') {
      await page.evaluate(() => {   // as test/pixshot.js, BAUTEN
        const g = G.debug.game, h = g.human, UT = G.UT, W = g.W;
        let sx = 0, sy = 0, n = 0;
        for (const b of h.border) { sx += b % W; sy += (b / W) | 0; if (++n > 300) break; }
        const cx = window.__spawn !== undefined ? window.__spawn % W : Math.round(sx / n), cy = window.__spawn !== undefined ? (window.__spawn / W) | 0 : Math.round(sy / n);
        const put = (ty, dx, dy, lv) => { const x = cx + dx, y = cy + dy, t = y * W + x; if (!g.map.land[t]) return; g.owner[t] = h.id; g.levelPlace(h, ty, x, y, lv); };
        put(UT.CITY, 0, 0, 40); put(UT.CITY, 16, 2, 7); put(UT.FACTORY, -15, 4, 5); put(UT.CITY, 2, 16, 15); put(UT.SAM, -14, -12, 6);
      });
      await tickTo(1860);   // (about 45 s at four times the speed)
    }
  } else {
    const [n, st] = ort.slice(1).split('-');
    await page.goto('file://' + HTML + '?worker=0');
    await page.evaluate(() => { G.pixTest = true; });
    await page.waitForTimeout(800);
    await page.evaluate(([n, st]) => { if (st !== undefined) G.neuStufe = +st; G.Neuheiten.start(+n); }, [n, st]);
    await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
    await page.waitForTimeout(st !== undefined ? 8000 : 4000);
    await page.evaluate(() => { const v = G.debug.view; if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; } });
  }
  // round 8: «spaet»: the tiles over every route seen once (a route's drawing goes round a river only
  // when the tile with the river has come, G.PixWorld.riverKey), so every run measures the same lines
  if (ort === 'spaet') {
    const mids = await page.evaluate(() => { const g = G.debug.game, h = g.human, c = h.units.find((u) => u.type === G.UT.CITY); return g.rails.filter((e) => Math.abs(e.a.x - c.x) < 70 && Math.abs(e.a.y - c.y) < 70 && Math.abs(e.b.x - c.x) < 70 && Math.abs(e.b.y - c.y) < 70).flatMap((e) => [[e.a.x, e.a.y], [(e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2], [e.b.x, e.b.y]]); });
    for (const [x, y] of mids) { await page.evaluate(([x, y]) => { const v = G.debug.view, g = G.debug.game; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = 12 / (g.S || 1); v.clampCam(); v.draw(0, performance.now()); }, [x, y]); await page.waitForTimeout(400); }
    let last = '', same = 0;
    for (let k = 0; k < 60 && same < 4; k++) {
      await page.waitForTimeout(500);
      const key = await page.evaluate(() => { const g = G.debug.game; return g.rails.map((e) => G.PixWorld.riverKey(g, e)).join(','); });
      same = key === last ? same + 1 : 0; last = key;
    }
  }
  // draw once near, so placeOf and the shifts of the towns are known as on the screen
  await page.evaluate(() => { const v = G.debug.view, g = G.debug.game, h = g.human, c = (h && h.units.find((u) => u.type === G.UT.CITY)) || [...g.structAt.values()][0]; if (c) { v.cam.x = c.x + 0.5; v.cam.y = c.y + 0.5; } v.cam.z = 40 / (g.S || 1); v.clampCam(); v.draw(0, performance.now()); });
  await page.waitForTimeout(500);
  return { page, errs };
}

// read out all that is measured: plans, routes (track and road pixels), the landscape with classes
const COLLECT = function () {
  const g = G.debug.game, K = G.PixWorld.K(g), D = G.pixDbg, W = g.W, h = g.human;
  const hc = h && h.units.find((u) => u.type === G.UT.CITY);
  const near = (u) => !hc || g.mode !== undefined && false || (Math.abs(u.x - hc.x) < 70 && Math.abs(u.y - hc.y) < 70);
  const rails = g.rails.filter((e) => near(e.a) && near(e.b));
  for (const e of rails) D.road(e, g);
  const arr = (set) => set ? Array.from(set) : [];
  let fx0 = 1e9, fy0 = 1e9, fx1 = -1e9, fy1 = -1e9;
  const grow = (x, y, r) => { fx0 = Math.min(fx0, x - r); fy0 = Math.min(fy0, y - r); fx1 = Math.max(fx1, x + r); fy1 = Math.max(fy1, y + r); };
  const R = rails.map((e) => {
    D.track(e, g);
    const t = D.tsets(e) || {}, r = D.rsets(e) || {}, c = e.path.pts || e.path;
    for (let i = 0; i < c.length; i++) grow(c[i] % W, (c[i] / W) | 0, 4);
    return {
      a: [e.a.x, e.a.y, e.a.type], b: [e.b.x, e.b.y, e.b.type],
      bed: arr(t.bed), rim: arr(t.rim), sleep: arr(t.sleep), rail: arr(t.rail), bars: arr(t.bars), posts: arr(t.posts), deck: arr(t.deck), gird: arr(t.gird), abut: arr(t.abut), bufR: arr(t.bufR), bufW: arr(t.bufW),
      SX: t.SX || [], SY: t.SY || [], SC: t.SC || [], SW: t.SW || [],
      body: arr(r.body), rrim: arr(r.rim), rbr: r.bridges || [],
      keep: (() => { const k = G.pixRailGeo(e, g).keep; return k ? k.x.map((x, i) => [+((x + 0.5) * K).toFixed(1), +((k.y[i] + 0.5) * K).toFixed(1), +k.r[i].toFixed(2)]) : null; })(),
      ease: (() => { const k = G.pixRailGeo(e, g).keep; return k ? k.ex.map((x, i) => [+((x + 0.5) * K).toFixed(1), +((k.ey[i] + 0.5) * K).toFixed(1)]) : null; })(),
      path: (() => { const o = []; for (let i = 0; i < c.length; i++) o.push([c[i] % W, (c[i] / W) | 0]); return o; })()
    };
  });
  const plans = [];
  for (const u of g.structAt.values()) {
    if (!near(u)) continue;
    const P = G.pixPlanOf(u);
    if (!P || !P.pl) continue;
    grow(u.x, u.y, P.pl.R / K + 3);
    plans.push({ code: P.pl.code !== undefined ? P.pl.code : P.city && G.pixRailDirs ? (u.built ? G.PixArt.stage(u.level) : 0) + 8 * G.pixRailDirs(u) : 0, x: u.x, y: u.y, type: u.type, st: u.built ? G.PixArt.stage(u.level) : 0, city: P.city, off: P.off, fac: P.fac, R: P.pl.R, ground: P.pl.ground, b: P.pl.b.map((q) => q.slice(0, 7)), cars: P.pl.cars, trk: P.pl.trk || null });
  }
  // (round 8, Phase 4, try 2: the cottages round the towns, the opaque pixels of their pictures in art pixels, as drawCottages lays them)
  const cott = [];
  for (const u of g.structAt.values()) {
    if (!near(u) || u.type !== G.UT.CITY || !u.built) continue;
    const hs = G.pixCottages(u);
    for (let m = 0; m < hs.length; m += 4) {
      const v = hs[m + 2] >= 0.9 ? 4 + (Math.floor(hs[m + 2] * 1000) & 1) : Math.floor(hs[m + 2] * 97) & 3, q = G.PixArt.cottage(v);
      const ax = q.cx !== undefined ? q.cx : q.w / 2, ay = q.cx !== undefined ? q.cy : q.ay - q.w * (G.PIX_VIEW.grid ? 0.5 : G.PIX_VIEW.gy / 4);
      const X0 = Math.round(hs[m] - ax), Y0 = Math.round(hs[m + 1] - ay), px = [];
      for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (q.d[y * q.w + x]) px.push((Y0 + y) * 65536 + X0 + x);
      cott.push({ x: Math.round(hs[m]), y: Math.round(hs[m + 1]), px: px });
    }
  }
  // (and the towns' pictures, their buildings and trees as the page draws them: where they cover a street)
  const tpic = [];
  for (const u of g.structAt.values()) {
    if (!near(u) || u.type !== G.UT.CITY || !u.built) continue;
    const P = G.pixPlanOf(u);
    if (!P || !P.pl || P.pl.code === undefined) continue;
    const q = G.PixArt.city(P.pl.code, 0, P.off && P.off[2]);
    if (!q || q.cx === undefined) continue;
    const X0 = Math.round((u.x + 0.5) * K + (P.off ? P.off[0] : 0)) - q.cx, Y0 = Math.round((u.y + 0.5) * K + (P.off ? P.off[1] : 0)) - q.cy, px = [];
    for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (q.d[y * q.w + x]) px.push((Y0 + y) * 65536 + X0 + x);
    tpic.push({ x: u.x, y: u.y, px: px });
  }
  if (fx0 > fx1) return { K: K, none: true };
  // (the late Earth: at most 120 tiles around the human's town, else the picture's buffers fail)
  if (hc) { fx0 = Math.max(fx0, hc.x - 60); fx1 = Math.min(fx1, hc.x + 60); fy0 = Math.max(fy0, hc.y - 60); fy1 = Math.min(fy1, hc.y + 60); }
  fx0 = Math.max(0, Math.floor(fx0)); fy0 = Math.max(0, Math.floor(fy0)); fx1 = Math.min(W, Math.ceil(fx1)); fy1 = Math.min(g.H, Math.ceil(fy1));
  const img = G.PixWorld.testRender(g, fx0, fy0, fx1 - fx0, fy1 - fy0);
  const b64 = (c8) => { let s = ''; for (let i = 0; i < c8.length; i += 8192) s += String.fromCharCode.apply(null, c8.subarray(i, i + 8192)); return btoa(s); };
  // (round 8, Phase 4: the land under the plans, and where the plan's ground has the asphalt's own tone, not a shadow)
  const base = new Uint8Array(img.aw * img.ah), px = img.px;
  const hist = new Map(), c8a = img.cls;   // (the asphalt's own tone: the commonest under the plans' asphalt)
  for (let i = 0; i < base.length; i++) if (c8a[i] === 101) { const k = (px[i * 4] << 16) | (px[i * 4 + 1] << 8) | px[i * 4 + 2]; hist.set(k, (hist.get(k) || 0) + 1); }
  let tone = -1, best = 0; for (const [k, v] of hist) if (v > best) { best = v; tone = k; }
  for (let i = 0; i < base.length; i++) if (((px[i * 4] << 16) | (px[i * 4 + 1] << 8) | px[i * 4 + 2]) === tone) base[i] = 1;
  return { K: K, px: b64(new Uint8Array(img.px.buffer, img.px.byteOffset, img.px.byteLength)), pal: G.PixMap.palSet(), ax0: img.ax0, ay0: img.ay0, aw: img.aw, ah: img.ah, cls: b64(img.cls), bare: img.bare ? b64(img.bare) : null, base: b64(base), rails: R, plans: plans, cott: cott, tpic: tpic };
};

// ------------------------------------------------------------------ the composite and helpers
function build(d) {
  const { aw, ah, ax0, ay0 } = d, n = aw * ah;
  const cls = Uint8Array.from(Buffer.from(d.cls, 'base64'));
  const at = (x, y) => (x < ax0 || y < ay0 || x >= ax0 + aw || y >= ay0 + ah) ? -1 : (y - ay0) * aw + (x - ax0);
  const XY = (v) => { const y = Math.floor(v / 65536); return [v - y * 65536, y]; };
  // page layers over the landscape: road body 1, road rim 2; track rim 3, bed 4, sleeper 5, rail 6, bars 7, bridge 8, buffer 9
  const pg = new Uint8Array(n);
  const lay = (list, code) => { for (const v of list) { const [x, y] = XY(v), i = at(x, y); if (i >= 0) pg[i] = code; } };
  for (const r of d.rails) { lay(r.rrim, 2); lay(r.body, 1); }
  for (const r of d.rails) { lay(r.rim, 3); lay(r.bed, 4); lay(r.sleep, 5); lay(r.rail, 6); lay(r.bars, 7); lay(r.deck, 8); lay(r.gird, 8); lay(r.abut, 8); lay(r.bufR, 9); lay(r.bufW, 9); }
  // the inside of the level crossings (the road across the track's width, between the bars)
  const xz = new Uint8Array(n);
  for (const r of d.rails) for (let q = 1; q + 1 < r.SC.length; q++) {
    if (r.SC[q] !== 1) continue;
    const tx = r.SX[q + 1] - r.SX[q - 1], ty = r.SY[q + 1] - r.SY[q - 1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
    for (let o = -3; o <= 3; o += 0.5) { const i = at(Math.floor(r.SX[q] + nx * o), Math.floor(r.SY[q] + ny * o)); if (i >= 0) xz[i] = 1; }
  }
  // buildings of the plans (their footprints, art pixels)
  const bld = new Uint8Array(n), yard = new Uint8Array(n), K = d.K;
  const planXY = (p) => { const ox = p.off ? p.off[0] : 0, oy = p.off ? p.off[1] : 0; return [Math.round((p.x + 0.5) * K + ox), Math.round((p.y + 0.5) * K + oy)]; };   // (the plan's x q lies on the pixel round(cx) + q, as G.PixMap.render lays it)
  for (const p of d.plans) {
    const [cx, cy] = planXY(p);
    // (the paved yard of a factory or port: no street, it runs up to its own siding)
    if (!p.city) for (let y = cy - p.R; y <= cy + p.R; y++) for (let x = cx - p.R; x <= cx + p.R; x++) { const i = at(x, y); if (i >= 0) yard[i] = 1; }
    for (const q of p.b) { if (q[0] === 'buffer' || q[0] === 'glasshall') continue;   /* (round 8: the hall's own tracks run out of it) */ for (let y = Math.floor(cy + q[2]); y < Math.ceil(cy + q[4]); y++) for (let x = Math.floor(cx + q[1]); x < Math.ceil(cx + q[3]); x++) { const i = at(x, y); if (i >= 0) bld[i] = 1; } }
  }
  const ROADC = new Set([101, 117, 112, 105, 103]);   // asphalt, lane line, drive, car park, square
  const isRoad = (i) => i >= 0 && (pg[i] === 1 || pg[i] === 7 || (!pg[i] && ROADC.has(cls[i])) || (pg[i] === 2 && false));
  const TRKC = new Set([119, 120, 121]);   // (ballast, rail, sleeper; the light rim 122 also rims platforms and stairs)
  const isTrack = (i) => i >= 0 && ((pg[i] >= 3 && pg[i] <= 6) || pg[i] === 9 || (!pg[i] && TRKC.has(cls[i])));
  const bare = d.bare ? Uint8Array.from(Buffer.from(d.bare, 'base64')) : cls, base = Uint8Array.from(Buffer.from(d.base, 'base64'));
  return { cls, pg, bld, yard, xz, at, XY, isRoad, isTrack, planXY, aw, ah, ax0, ay0, K, bare, base, cott: d.cott || [], tpic: d.tpic || [] };
}
// group places closer than r into one (an error counts once per place)
function places(list, r) {
  const out = [];
  for (const p of list) if (!out.some((q) => Math.abs(q[0] - p[0]) <= r && Math.abs(q[1] - p[1]) <= r)) out.push(p);
  return out;
}
const ang = (ax, ay, bx, by) => { const d = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)); return d * 180 / Math.PI; };

// the drawn pieces of a route's middle line: [[x, y], ...] every half art pixel, split where it is not drawn (a station)
function pieces(r) {
  const out = []; let cur = null;
  for (let q = 0; q < r.SX.length; q++) {
    if (r.SC[q] === 2) { cur = null; continue; }
    if (!cur) { cur = { pts: [], q0: q, endA: q === 0, stA: q > 0 }; out.push(cur); }
    cur.pts.push([r.SX[q], r.SY[q]]); cur.q1 = q; cur.endB = q === r.SX.length - 1; cur.stB = q < r.SX.length - 1;
  }
  return out;
}
// every track's middle line as a chain of pixels: the routes as drawn, the stations' tracks of the plans
function chains(d, B) {
  const out = [];
  for (const r of d.rails) for (const pc of pieces(r)) {
    const ch = [];
    for (const [x, y] of pc.pts) { const X = Math.floor(x), Y = Math.floor(y); const l = ch[ch.length - 1]; if (!l || l[0] !== X || l[1] !== Y) ch.push([X, Y]); }
    out.push({ px: ch, f: pc.pts, kind: 'strecke' });
  }
  for (const p of d.plans) if (p.trk && p.trk.lines) {
    const [cx, cy] = B.planXY(p);
    let ls = p.trk.lines.map((l) => { const ch = []; for (let i = 0; i < l.length; i += 2) ch.push([Math.floor(cx + l[i]), Math.floor(cy + l[i + 1])]); return ch; }).filter((l) => l.length);
    // a track and the curve that goes on from its end are one line (the switch out of the hall)
    for (let again = true; again;) {
      again = false;
      for (let a = 0; a < ls.length && !again; a++) for (let b = 0; b < ls.length && !again; b++) {
        if (a === b) continue;
        const e = ls[a][ls[a].length - 1], f = ls[b][0];
        if (Math.abs(e[0] - f[0]) <= 1 && Math.abs(e[1] - f[1]) <= 1 && f[0] > e[0]) { ls[a] = ls[a].concat(ls[b]); ls.splice(b, 1); again = true; }
      }
    }
    for (const ch of ls) out.push({ px: ch, f: ch.map((q) => [q[0] + 0.5, q[1] + 0.5]), kind: 'bahnhof' });
  }
  return out;
}
// runs of a pixel chain along one axis: sequences of run lengths between steps across (null splits)
function runs(ch, ax) {
  const seqs = []; let seq = [], cur = 1;
  for (let i = 1; i < ch.length; i++) {
    const dx = ch[i][0] - ch[i - 1][0], dy = ch[i][1] - ch[i - 1][1];
    const along = ax === 'x' ? dx : dy, across = ax === 'x' ? dy : dx;
    if (across === 0 && along !== 0) cur++;
    else if (along !== 0 && across !== 0) { seq.push([cur, i]); cur = 1; }
    else { seq.push([cur, i]); if (seq.length > 1) seqs.push(seq); seq = []; cur = 1; }
  }
  seq.push([cur, ch.length - 1]); if (seq.length > 1) seqs.push(seq);
  return seqs;
}

// ------------------------------------------------------------------ section «gleise» (phase 1)
function gleise(d, B, out) {
  const CH = chains(d, B);
  // 1. a turn of more than 45° within less than 8 art pixels (the middle line as drawn)
  const knick = [];
  for (const c of CH) {
    const f = c.f, s = [0];
    for (let i = 1; i < f.length; i++) s.push(s[i - 1] + Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1]));
    const tan = (i) => { let a = i, b = i; while (a > 0 && s[i] - s[a] < 1.5) a--; while (b < f.length - 1 && s[b] - s[i] < 1.5) b++; return [f[b][0] - f[a][0], f[b][1] - f[a][1]]; };
    if (s[s.length - 1] < 4) continue;
    for (let i = 0; i < f.length; i++) {
      const ti = tan(i);
      for (let j = i + 1; j < f.length && s[j] - s[i] < 8; j++) { const tj = tan(j); if (ang(ti[0], ti[1], tj[0], tj[1]) > 45) { knick.push([Math.round(f[i][0]), Math.round(f[i][1])]); break; } }
    }
  }
  out('gleise', 'Knick über 45° auf weniger als 8 Kunstpixeln', places(knick, 8));
  // 2. a slope without a curve: in a curve the steps grow and shrink gradually (a run at most twice the
  // next, plus one); out of a straight (8 and more) the first step at least 3 long (a circle of 19 art pixels,
  // the curves on the Earth, begins with 6, 3, 2, ...; the S's of round 7 run at 1 : 3). A 45° stair or a
  // straight slope off a straight track breaks it
  const bad = [];
  for (const c of CH) for (const ax of ['x', 'y']) for (const seq of runs(c.px, ax)) {
    for (let k = 0; k + 1 < seq.length; k++) {
      const a = seq[k][0], b = seq[k + 1][0], firstOrLast = k === 0 || k + 1 === seq.length - 1;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      // a partial run at the end of a chain counts only when it is long (a straight)
      if (firstOrLast && ((k === 0 && a < 8 && a < b) || (k + 1 === seq.length - 1 && b < 8 && b < a))) continue;
      const wrong = hi >= 8 ? lo < 3 : hi > 2 * lo + 1;
      if (wrong) { const p = c.px[seq[k][1]]; bad.push([p[0], p[1], c.kind]); }
    }
  }
  out('gleise', 'Schräge ohne Bogen (45°-Treppe, Keil)', places(bad, 6));
  // 3. track on a river without a bridge
  const wet = [];
  for (const r of d.rails) for (const list of [r.bed, r.rim, r.rail, r.sleep]) for (const v of list) { const [x, y] = B.XY(v), i = B.at(x, y); if (i >= 0 && (B.cls[i] === 3 || B.cls[i] === 6) && B.pg[i] !== 8) wet.push([x, y]); }
  out('gleise', 'Gleis auf einem Fluss ohne Brücke', places(wet, 6));
  // 3b. a bridge along a river (the track in its bed): a crossing is short, at most 24 art pixels (a river 6 wide crossed at 45°, with the abutments)
  const longBr = [];
  for (const r of d.rails) { let run = 0, q0 = 0; for (let q = 0; q <= r.SW.length; q++) { if (q < r.SW.length && r.SW[q] === 1 && r.SC[q] !== 2) { if (!run) q0 = q; run++; continue; } if (run > 48) longBr.push([Math.floor(r.SX[q0]), Math.floor(r.SY[q0]), (run / 2) + ' px']); run = 0; } }
  out('gleise', 'Gleisbrücke länger als 24 Kunstpixel (längs im Fluss)', places(longBr, 8));
  // 4. a track that ends neither at a buffer stop nor at another track
  // (the big stations D and E, with their forecourt and hall, are built anew in phase 2: their open ends
  // count there, section «bahnhof»)
  const ends = [], endsDE = [];
  const deNear = (x, y) => d.plans.some((p) => { if (!p.city || p.st < 3) return false; const [cx, cy] = B.planXY(p); return Math.abs(cx - x) <= p.R + 2 && Math.abs(cy - y) <= p.R + 2; });   // (a gap within the square of a D or E town)
  const trackNear = (x, y, rad, self) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const i = B.at(x + dx, y + dy); if (i >= 0 && B.isTrack(i) && !(self && self.has((y + dy) * 65536 + x + dx))) return true; } return false; };
  for (const r of d.rails) {
    const own = new Set([...r.bed, ...r.rim, ...r.rail, ...r.sleep]);
    for (const pc of pieces(r)) for (const [isA, isEnd, inSt] of [[true, pc.endA, pc.stA], [false, pc.endB, pc.stB]]) {
      const p = isA ? pc.pts[0] : pc.pts[pc.pts.length - 1], X = Math.floor(p[0]), Y = Math.floor(p[1]);
      if (inSt) {
        // the station's track must go on where the route's stops (within 3 art pixels on)
        const q = isA ? pc.pts[Math.min(4, pc.pts.length - 1)] : pc.pts[Math.max(0, pc.pts.length - 5)];
        const ux = p[0] - q[0], uy = p[1] - q[1], ul = Math.hypot(ux, uy) || 1;
        let ok = false;
        for (let t = 2; t <= 6 && !ok; t++) { const i = B.at(Math.floor(p[0] + ux / ul * t), Math.floor(p[1] + uy / ul * t)); ok = i >= 0 && (B.cls[i] === 120 || B.cls[i] === 121 || B.cls[i] === 119); }
        if (!ok) (deNear(X, Y) ? endsDE : ends).push([X, Y, 'Lücke zum Bahnhof']);
        continue;
      }
      if (!isEnd) continue;
      const u = isA ? r.a : r.b;
      const hasBuf = r.bufR.length && [...r.bufR].some((v) => { const [bx, by] = B.XY(v); return Math.abs(bx - X) < 6 && Math.abs(by - Y) < 6; });
      if (hasBuf) continue;
      if (trackNear(X, Y, 3, own)) continue;
      ends.push([X, Y, 'offenes Ende bei ' + u.join(',')]);
    }
  }
  for (const p of d.plans) if (p.trk && p.trk.lines) {
    const [cx, cy] = B.planXY(p), bufs = p.b.filter((q) => q[0] === 'buffer');
    const lines = p.trk.lines.map((l) => { const a = []; for (let i = 0; i < l.length; i += 2) a.push([cx + l[i], cy + l[i + 1]]); return a; });
    lines.forEach((l, li) => {
      for (const e of [l[0], l[l.length - 1]]) {
        if (B.at(Math.floor(e[0]), Math.floor(e[1])) < 0) continue;   // (outside the picture measured)
        const atBuf = bufs.some((q) => e[0] >= cx + q[1] - 2 && e[0] <= cx + q[3] + 1 && e[1] >= cy + q[2] - 2 && e[1] <= cy + q[4] + 1);
        const atLine = lines.some((m, mi) => mi !== li && m.some((q) => Math.abs(q[0] - e[0]) <= 1.5 && Math.abs(q[1] - e[1]) <= 1.5));
        let atRoute = false;
        for (const r of d.rails) { for (let q = 0; q < r.SX.length && !atRoute; q += 2) if (r.SC[q] !== 2 && Math.abs(r.SX[q] - e[0] - 0.5) <= 3 && Math.abs(r.SY[q] - e[1] - 0.5) <= 3) atRoute = true; if (atRoute) break; }
        if (!atBuf && !atLine && !atRoute) (p.st >= 3 ? endsDE : ends).push([Math.floor(e[0]), Math.floor(e[1]), 'Bahnhofsgleis offen']);
      }
    });
  }
  out('gleise', 'Gleisende ohne Prellbock und ohne Anschluss', places(ends, 4));
  out('bahnhof', 'Bahnhof D/E: Gleisende offen oder Lücke zur Halle', places(endsDE, 4));
  // 5. a level crossing without a road across, and barriers along a road (a box over the junction)
  const noRoad = [], along = [];
  for (const r of d.rails) {
    for (const v of r.bars) { const [x, y] = B.XY(v), i = B.at(x, y); if (i < 0) continue; if (!roadUnder(d, B, x, y)) noRoad.push([x, y]); }
    let run = 0, q0 = 0;
    for (let q = 0; q <= r.SC.length; q++) {
      if (q < r.SC.length && r.SC[q] === 1) { if (!run) q0 = q; run++; continue; }
      if (run > 28) along.push([Math.floor(r.SX[q0]), Math.floor(r.SY[q0])]);
      run = 0;
    }
  }
  out('gleise', 'Schranke ohne kreuzende Strasse', places(noRoad, 6));
  out('gleise', 'Schranken längs einer Strasse (Kasten)', places(along, 8));
  // 6. a road that ends at a track without crossing it
  out('gleise', 'Strasse endet am Gleis, ohne es zu queren', places(roadEnds(B, (i) => B.isTrack(i) && !B.bld[i]), 6));
  // 7. sleepers on a straight piece: all the same and the same distance apart
  const irr = [];
  for (const r of d.rails) {
    const sl = new Set(r.sleep), seen = new Set(), comps = [];
    for (const v of r.sleep) {
      if (seen.has(v)) continue;
      const st = [v]; seen.add(v); let n = 0, sx = 0, sy = 0;
      while (st.length) { const w = st.pop(); const [x, y] = B.XY(w); n++; sx += x; sy += y; for (const nb of [w + 1, w - 1, w + 65536, w - 65536]) if (sl.has(nb) && !seen.has(nb)) { seen.add(nb); st.push(nb); } }
      comps.push([sx / n, sy / n, n]);
    }
    // along each drawn piece: the components near its straight stretches, in order
    for (const pc of pieces(r)) {
      const f = pc.pts; if (f.length < 40) continue;
      for (let i = 10; i + 30 < f.length; i += 20) {
        const a = f[i], b = f[i + 20], c2 = f[i + 30], t1 = [b[0] - a[0], b[1] - a[1]], t2 = [c2[0] - b[0], c2[1] - b[1]];
        if (ang(t1[0], t1[1], t2[0], t2[1]) > 2) continue;
        let xing = false; for (let q = pc.q0 + i; q <= pc.q0 + i + 30 && !xing; q++) xing = r.SC[q] === 1 || r.SW[q] === 1;   // (no sleepers in a level crossing, none on a bridge's deck)
        if (xing) continue;
        const L = Math.hypot(t1[0], t1[1]) || 1, ux = t1[0] / L, uy = t1[1] / L;
        const on = comps.filter((q) => { const px = q[0] - a[0], py = q[1] - a[1], al = px * ux + py * uy, ac = Math.abs(-px * uy + py * ux); return al >= 0 && al <= L && ac < 1.6; }).map((q) => [(q[0] - a[0]) * ux + (q[1] - a[1]) * uy, q[2]]).sort((p, q) => p[0] - q[0]);
        if (on.length < 3) continue;
        const sizes = on.map((q) => q[1]), gaps = []; for (let k = 1; k < on.length; k++) gaps.push(on[k][0] - on[k - 1][0]);
        const gmin = Math.min(...gaps), gmax = Math.max(...gaps);
        if (Math.min(...sizes) !== Math.max(...sizes) || gmax - gmin > 0.75) irr.push([Math.floor(a[0]), Math.floor(a[1])]);
      }
    }
  }
  out('gleise', 'Schwellen ungleich auf einem geraden Stück', places(irr, 10));
  // 8. a track with no room beside it: its bed within 2 art pixels (along a row or a column) of a road or a house (not at a crossing)
  const tight = [];
  for (const r of d.rails) for (const v of r.bed) {
    const [x, y] = B.XY(v); let hit = false;
    // (into its own yard at a factory, port ...: the siding runs into the paved yard)
    if (d.plans.some((p) => !p.city && ((p.x === r.a[0] && p.y === r.a[1]) || (p.x === r.b[0] && p.y === r.b[1])) && (() => { const [cx, cy] = B.planXY(p); return Math.abs(x - cx) <= p.R && Math.abs(y - cy) <= p.R; })())) continue;
    for (let dy = -2; dy <= 2 && !hit; dy++) for (let dx = -2; dx <= 2 && !hit; dx++) { if (Math.abs(dx) + Math.abs(dy) > 2) continue; const i = B.at(x + dx, y + dy); if (i < 0) continue; if (B.bld[i] || ((B.pg[i] === 1 || (!B.pg[i] && (B.cls[i] === 101 || B.cls[i] === 110 || B.cls[i] === 115))) && !barsNear(B, x, y))) hit = true; }
    if (hit) tight.push([x, y]);
  }
  out('gleise', 'Gleis ohne Rand neben Strasse, Haus oder Piste', places(tight, 8));
}
const ROADLIKE = (B, i) => i >= 0 && (B.cls[i] === 101 || B.cls[i] === 117 || B.cls[i] === 112 || B.cls[i] === 103 || B.cls[i] === 102);
function roadUnder(d, B, x, y) { const i = B.at(x, y); return ROADLIKE(B, i) || d.rails.some((r) => r.body.includes(y * 65536 + x)); }
// (round 8, Phase 1, try 3: half barriers, one on each side over half the road: the other half's bar is up to 7 away)
function barsNear(B, x, y) { for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const i = B.at(x + dx, y + dy); if (i >= 0 && B.pg[i] === 7) return true; } return false; }
// road pixels that end at something (a track) without going on across it: a street running up to it
// (3 pixels of road before), nothing of road within 16 pixels beyond, and the end not a long edge along it
function roadEnds(B, isStop) {
  const res = [];
  for (let y = B.ay0; y < B.ay0 + B.ah; y++) for (let x = B.ax0; x < B.ax0 + B.aw; x++) {
    const i = B.at(x, y); if (!B.isRoad(i) || B.pg[i] === 7 || B.xz[i] || (B.yard[i] && !B.pg[i])) continue;   // (the bars of a crossing run along the track's side)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!isStop(B.at(x + dx, y + dy))) continue;
      if (!B.isRoad(B.at(x - dx, y - dy)) || !B.isRoad(B.at(x - 2 * dx, y - 2 * dy)) || !B.isRoad(B.at(x - 3 * dx, y - 3 * dy))) continue;
      let across = false;
      for (let k = 2; k <= 16 && !across; k++) across = B.isRoad(B.at(x + k * dx, y + k * dy));
      if (across) continue;
      // the width of the end along the stop: a street ends with 3 to 12 pixels, a road along it is longer
      let w = 1;
      for (const s of [1, -1]) for (let k = 1; k < 20; k++) { const xx = x + s * k * dy, yy = y + s * k * dx; if (B.isRoad(B.at(xx, yy)) && isStop(B.at(xx + dx, yy + dy))) w++; else break; }
      // (round 8: the edge of a street the track crosses at a slant in a curve: the street runs on along
      // the stop, over more than 12, with free ground ahead: no end)
      let ws = 1;
      for (const s of [1, -1]) for (let k = 1; k < 20; k++) { if (B.isRoad(B.at(x + s * k * dy, y + s * k * dx))) ws++; else break; }
      if (w <= 12 && ws <= 12) res.push([x, y]);
    }
  }
  return res;
}

// ------------------------------------------------------------------ a picture of the classes (BILD=ordner)
function png(file, w, h, rgb) {
  const crc = (b) => { let c, t = png.t || (png.t = Array.from({ length: 256 }, (_, n) => { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; })); c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
const COL = { 10: [40, 70, 120], 11: [220, 230, 235], 3: [80, 130, 190], 6: [60, 100, 140], 4: [150, 140, 110], 41: [50, 90, 55], 42: [140, 140, 150], 5: [30, 70, 45], 7: [230, 235, 245], 12: [70, 80, 60], 13: [210, 190, 120], 20: [60, 100, 50], 21: [150, 120, 80], 22: [190, 180, 90], 90: [170, 160, 150], 2: [110, 140, 70] };
function picture(file, B, marks) {
  const S = 2, w = B.aw * S, h = B.ah * S, rgb = Buffer.alloc(w * h * 3);
  for (let y = 0; y < B.ah; y++) for (let x = 0; x < B.aw; x++) {
    const i = y * B.aw + x, c = B.cls[i], p = B.pg[i];
    let col = COL[c] || (c >= 100 ? ({ 101: [70, 72, 85], 117: [200, 200, 200], 102: [170, 160, 150], 103: [190, 175, 150], 104: [100, 130, 65], 119: [90, 95, 105], 120: [165, 170, 175], 121: [90, 55, 50], 122: [140, 140, 110], 118: [210, 210, 200], 124: [40, 45, 60], 123: [30, 30, 40] }[c] || [150, 150, 150]) : [255, 0, 255]);
    if (B.bld[i]) col = [150, 60, 50];
    if (p === 1) col = [60, 62, 75]; else if (p === 2) col = [105, 110, 125]; else if (p === 3) col = [142, 144, 113]; else if (p === 4) col = [91, 98, 110]; else if (p === 5) col = [89, 52, 47]; else if (p === 6) col = [190, 195, 200]; else if (p === 7) col = [255, 255, 255]; else if (p === 8) col = [120, 80, 160]; else if (p === 9) col = [220, 30, 40];
    for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) { const o = ((y * S + dy) * w + x * S + dx) * 3; rgb[o] = col[0]; rgb[o + 1] = col[1]; rgb[o + 2] = col[2]; }
  }
  for (const c of B.cott) for (const v of c.px) { const y = Math.floor(v / 65536), x = v - y * 65536 - B.ax0, yy = y - B.ay0; if (x < 0 || yy < 0 || x >= B.aw || yy >= B.ah) continue; for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) { const o = ((yy * S + dy) * w + x * S + dx) * 3; rgb[o] = 230; rgb[o + 1] = 60; rgb[o + 2] = 200; } }   // (the cottages' pictures, magenta)
  if (process.env.TPIC) for (const c of B.tpic) for (const v of c.px) { const y = Math.floor(v / 65536), x = v - y * 65536 - B.ax0, yy = y - B.ay0; if (x < 0 || yy < 0 || x >= B.aw || yy >= B.ah) continue; const i = yy * B.aw + x; if (B.bld[i] || !(B.pg[i] === 1 || (!B.pg[i] && B.cls[i] === 117))) continue; for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) { const o = ((yy * S + dy) * w + x * S + dx) * 3; rgb[o] = 255; rgb[o + 1] = 150; rgb[o + 2] = 0; } }
  if (!process.env.NOMARK) for (const m of marks) { const cx = (m[0] - B.ax0) * S, cy = (m[1] - B.ay0) * S; for (let k = -7; k <= 7; k++) for (const [x, y] of [[cx + k, cy - 7], [cx + k, cy + 7], [cx - 7, cy + k], [cx + 7, cy + k]]) { if (x < 0 || y < 0 || x >= w || y >= h) continue; const o = (y * w + x) * 3; rgb[o] = 255; rgb[o + 1] = 0; rgb[o + 2] = 0; } }
  png(file, w, h, rgb);
  fs.writeFileSync(file + '.json', JSON.stringify({ ax0: B.ax0, ay0: B.ay0 }));
}

// ------------------------------------------------------------------ phase 2: the big station (D, E)
// measured on the towns' plans (plan pixels, x from the tile's middle, y north negative) and the routes'
// samples: the track between the forecourt and the main street, the forecourt on the street, vehicles
// on the carriageway, square or car park only and not on each other, tracks under the hall, the
// building beside the hall and off the streets, the station not the same in every town
const M = { ASPH: 1, WALK: 2, PLAZA: 3, PARK: 5, DRIVE: 12, MARK: 17, PLATFORM: 18, TBED: 19, TRAIL: 20, TSLEEP: 21, PORTAL: 23, STAIRS: 24 };
function matAt(p, x, y) { for (let k = p.ground.length - 1; k >= 0; k--) { const r = p.ground[k]; if (x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) return r[4]; } return 0; }
// ------------------------------------------------------------------ section «treppe» (phase 3)
// A and B/C: the stairs on both platforms of B/C seen (no vehicle over them, no roof), a second stairs on
// a long platform edge, 3 to 5 bikes at A
function treppe(d, B, out) {
  const under = [], none = [], long = [], bikes = [];
  for (const p of d.plans) {
    if (!p.city || p.st > 2) continue;
    const [cx, cy] = B.planXY(p), at = (x, y) => [cx + x, cy + y];
    // what stands over the ground, on the screen: a vehicle or a building rises 0.75 of its height, and
    // its dark outline is one pixel more
    const cover = [];
    for (const c of p.cars) { const [x, y, ax, kd] = c; if (kd === 3) continue; const w = kd === 1 ? (ax ? 8.4 : 2.7) : (ax ? 3.3 : 1.8), h = kd === 1 ? (ax ? 2.7 : 8.4) : (ax ? 1.8 : 3.3); cover.push([x, y - (kd === 1 ? 1.5 : 0.75), x + w, y + h]); }
    for (const q of p.b) if (q[0] !== 'buffer') cover.push([q[1], q[2] - q[5] * 0.75, q[3], q[4]]);
    const stairs = [];
    for (const r of p.ground) if (r[4] === M.STAIRS) for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) if (matAt(p, x, y) === M.STAIRS) stairs.push([x, y]);
    for (const [x, y] of stairs) if (cover.some((c) => x + 2 > c[0] && x - 1 < c[2] && y + 2 > c[1] && y - 2 < c[3]))   /* (round 8, Phase 4, try 3: the bus's outline and shadow reach a row further, the reviewer saw only a dark bar) */ { under.push([...at(x, y), 'Treppe verdeckt']); break; }
    if (p.st >= 1) {
      const seen = new Set();
      for (const r of p.ground) {
        if (r[4] !== M.PLATFORM) continue;
        const k = r.slice(0, 4).join(','); if (seen.has(k)) continue; seen.add(k);
        // the stairs on this platform, as groups along it
        const xs = [...new Set(stairs.filter(([x, y]) => x >= r[0] - 1 && x <= r[2] && y >= r[1] - 1 && y <= r[3]).map((q) => q[0]))].sort((a, b) => a - b);
        let groups = 0; for (let i = 0; i < xs.length; i++) if (!i || xs[i] - xs[i - 1] > 1) groups++;
        if (!groups) none.push([...at(r[0], r[1]), 'Bahnsteig ohne Treppe']);
        else if (r[2] - r[0] >= 30 && groups < 2) long.push([...at(r[0], r[1]), 'lange Bahnsteigkante mit einer Treppe']);
      }
    } else {
      const n = p.cars.filter((c) => c[3] === 3).length;
      if (n < 3 || n > 5) bikes.push([...at(0, -14), n + ' Velos']);
    }
  }
  out('treppe', 'Treppe unter einem Fahrzeug oder Dach', under);
  out('treppe', 'Bahnsteig von B/C ohne Treppe', none);
  out('treppe', 'Lange Bahnsteigkante mit nur einer Treppe', long);
  out('treppe', 'Haltestelle A nicht mit 3 bis 5 Velos', bikes);
}
function bahnhof(d, B, out) {
  const between = [], notOn = [], cars = [], few = [], bld = [], sig = [];
  const TRK = new Set([M.TBED, M.TRAIL, M.TSLEEP, M.PORTAL]), CARON = new Set([M.ASPH, M.PLAZA, M.PARK, M.DRIVE, M.MARK]);
  for (const p of d.plans) {
    if (!p.city) continue;
    const [cx, cy] = B.planXY(p), at = (x, y) => [cx + x, cy + y];
    // vehicles (bus 1, taxi 2, car 0; bikes stand in their rack): on a road, the square or a car park, not over one another
    const fp = p.cars.filter((c) => c[3] !== 3).map((c) => { const [x, y, ax, kd] = c, w = kd === 1 ? (ax ? 8.4 : 2.7) : (ax ? 3.3 : 1.8), h = kd === 1 ? (ax ? 2.7 : 8.4) : (ax ? 1.8 : 3.3), up = kd === 1 ? 1.5 : 0.75; return [x, y, x + w, y + h, up, kd]; });
    for (const f of fp) {
      let bad = 0;
      for (let y = Math.floor(f[1]); y < Math.ceil(f[3]); y++) for (let x = Math.floor(f[0]); x < Math.ceil(f[2]); x++) if (!CARON.has(matAt(p, x, y)) && !(p.st === 0 && matAt(p, x, y) === 7)) bad++;   // (round 8: at the halt A a car on its gravel, doku/stil.md)
      if (bad) cars.push([...at(Math.floor(f[0]), Math.floor(f[1])), 'Fahrzeug ' + f[5] + ' neben der Fahrbahn ' + f[0] + ',' + f[1]]);
    }
    for (let a = 0; a < fp.length; a++) for (let c = a + 1; c < fp.length; c++) { const f = fp[a], g = fp[c]; if (f[0] < g[2] && g[0] < f[2] && f[1] - f[4] < g[3] && g[1] - g[4] < f[3]) cars.push([...at(Math.floor(f[0]), Math.floor(f[1])), 'Fahrzeuge übereinander']); }
    if (p.st < 3 || !p.trk) continue;
    const t = p.trk, hall = p.b.find((q) => q[0] === 'glasshall'), house = p.b.find((q) => q[0] === 'hall2');
    const xa = Math.min(t.x0, t.x1) - 12, xb = Math.max(t.x0, t.x1) + 12;
    // the forecourt: the square of the station (north of the main street, within the station's reach)
    const fore = (x, y) => matAt(p, x, y) === M.PLAZA;
    const inB = (q, x, y) => q && x >= q[1] && x < q[3] && y >= q[2] && y < q[4];
    let touch = 0;
    for (let x = xa; x < xb; x++) {
      let ymax = -1e9;
      for (let y = -40; y < 1; y++) if (fore(x, y) || inB(house, x, y)) ymax = y;
      if (ymax < -1e8) continue;
      let trk = false;
      for (let y = ymax + 1; y < 3; y++) if (TRK.has(matAt(p, x, y))) trk = true;
      if (trk) between.push([...at(x, ymax + 1), 'Gleis zwischen Vorplatz und Strasse']);
      else if (ymax >= -1 && fore(x, ymax) && matAt(p, x, 3) === M.ASPH) touch++;
    }
    // the routes' line under the forecourt or the building (a way in under them)
    for (const r of d.rails) for (let q = 0; q < r.SX.length; q += 2) {
      const x = Math.floor(r.SX[q]) - cx, y = Math.floor(r.SY[q]) - cy;
      if (x < xa || x >= xb || y < -40 || y > 2) continue;
      if (fore(x, y) || inB(house, x, y)) { between.push([cx + x, cy + y, 'Strecke unter Vorplatz oder Gebäude']); break; }
    }
    if (touch < 8) notOn.push([...at(t.x0, 0), 'Vorplatz nicht an der Hauptstrasse (' + touch + ' px)']);
    // the tracks under the hall: rows of sleepers over most of its length
    if (hall) {
      // (round 8, try 3: a ladder of switches at one end: per column the separate rows of sleepers, curves
      // included; three in more than half of the hall's columns: the ladder takes the rest)
      let cols = 0, mn = 9;
      for (let x = hall[1]; x < hall[3]; x++) {
        let n = 0, prev = false;
        for (let y = hall[2]; y < hall[4]; y++) { const sl = matAt(p, x, y) === M.TSLEEP; if (sl && !prev) n++; prev = sl; }
        if (n >= 3) cols++; mn = Math.min(mn, n);
      }
      if (cols < 0.55 * (hall[3] - hall[1])) few.push([...at(hall[1], hall[2]), Math.round(100 * cols / (hall[3] - hall[1])) + ' % der Halle mit 3 Gleisen']);
    } else few.push([...at(t.x0, -10), 'keine Halle']);
    // the building: off the streets, beside the hall (along one of its sides, not past it)
    if (house) {
      let road = 0;
      for (let y = Math.floor(house[2]); y < Math.ceil(house[4]); y++) for (let x = Math.floor(house[1]); x < Math.ceil(house[3]); x++) { const m = matAt(p, x, y); if (m === M.ASPH || m === M.MARK) road++; }
      if (road) bld.push([...at(house[1], house[2]), 'Empfangsgebäude auf der Strasse']);
      if (hall) {
        const inX = house[1] >= hall[1] && house[3] <= hall[3], inY = house[2] >= hall[2] && house[4] <= hall[4];
        const touches = house[1] <= hall[3] && hall[1] <= house[3] && house[2] <= hall[4] + 3 && hall[2] <= house[4];   /* (+3: the hall's front wall stands on the rows before it, the building against it or a row of forecourt apart) */
        // (round 8, try 2: «across the head»: beside an end of the hall within its rows, at most 8 apart; or
        // with routes at both ends in front of it, against its front wall)
        const head = inY && ((house[1] >= hall[3] && house[1] - hall[3] <= 8) || (house[3] <= hall[1] && hall[1] - house[3] <= 8));
        if (!head && !(touches && inX)) bld.push([...at(house[1], house[2]), 'Empfangsgebäude ragt über die Halle']);
      }
    }
    sig.push([p, JSON.stringify([t.x0, t.x1, hall && hall.slice(1, 5), house && house.slice(1, 5)])]);
  }
  out('bahnhof', 'Gleis zwischen Vorplatz und Hauptstrasse', places(between, 6));
  out('bahnhof', 'Vorplatz nicht an der Hauptstrasse', notOn);
  out('bahnhof', 'Fahrzeug neben der Fahrbahn oder auf einem anderen', places(cars, 2));
  out('bahnhof', 'Weniger als 3 Gleise unter der Halle', few);
  out('bahnhof', 'Empfangsgebäude auf der Strasse oder über die Halle', bld);
  // (scene 169: five towns of five forms; the late Earth: its D and E towns)
  const same = sig.length >= 2 && sig.every((s) => s[1] === sig[0][1]) ? [[...B.planXY(sig[0][0]), sig.length + ' Bahnhöfe gleich']] : [];
  out('bahnhof', 'Bahnhof in allen Städten gleich und an derselben Stelle', same);
}

// ------------------------------------------------------------------ strassen (round 8, Phase 4)
// the screen at one device pixel per art pixel round the measured area's middle: what a road looks like
async function screen(page, d) {
  const mx = (d.ax0 + d.aw / 2) / d.K, my = (d.ay0 + d.ah / 2) / d.K;
  await page.evaluate(([mx, my]) => { const v = G.debug.view, g = G.debug.game, K = G.PixWorld.K(g); v.cam.x = mx; v.cam.y = my; v.cam.z = K / v.dpr; v.clampCam(); v.draw(0, performance.now()); }, [mx, my]);
  for (let k = 0; k < 40; k++) {   // (until the near tiles and their overlays are there)
    await page.waitForTimeout(300);
    const ok = await page.evaluate(() => { const v = G.debug.view; v.draw(0, performance.now()); const s = G.PixWorld.stats; return s.noOv === 0 && !G.PixWorld.busy; });
    if (ok && k > 4) break;
  }
  return page.evaluate(() => {
    const v = G.debug.view, g = G.debug.game, K = G.PixWorld.K(g), dpr = v.dpr, z = v.cam.z;
    v.draw(0, performance.now());
    const cv = v.cv, ctx = cv.getContext('2d'), w = cv.width, h = cv.height, im = ctx.getImageData(0, 0, w, h).data;
    const ox = cv.width / dpr / 2 - v.cam.x * z, oy = cv.height / dpr / 2 - v.cam.y * z;
    let s = ''; for (let i = 0; i < im.length; i += 8192) s += String.fromCharCode.apply(null, im.subarray(i, i + 8192));
    return { OX: Math.round(ox * dpr), OY: Math.round(oy * dpr), sc: z * dpr / K, w: w, h: h, rgba: btoa(s) };
  });
}
function strassen(d, B, out, scr) {
  const ends = [], seams = [], angles = [], wet = [];
  if (process.env.PEEK) { const [px0, py0] = process.env.PEEK.split(',').map(Number); for (let y = py0 - 8; y <= py0 + 8; y++) { let l = String(y).padStart(5) + ' '; for (let x = px0 - 10; x <= px0 + 10; x++) { const i = B.at(x, y); l += i < 0 ? '   -' : (B.bld[i] ? '  H' : '   ') + String(B.pg[i] ? 'p' + B.pg[i] : B.cls[i]).padStart(B.bld[i] ? 1 : 1); l += ' '; } console.log(l); } }   // (debug: the classes round a place)
  const WATER = new Set([3, 6, 10, 11]), RIVER = new Set([3, 6]);
  const n = B.aw * B.ah, brg = new Uint8Array(n);
  // the bridges: page road bridges (their rectangles) and the rail decks
  for (const r of d.rails) {
    for (const b of r.rbr) for (let y = Math.floor(b[1]) - 1; y <= Math.ceil(b[3]); y++) for (let x = Math.floor(b[0]) - 1; x <= Math.ceil(b[2]); x++) { const i = B.at(x, y); if (i >= 0) brg[i] = 1; }
    for (const v of r.deck.concat(r.gird, r.abut)) { const [x, y] = B.XY(v), i = B.at(x, y); if (i >= 0) brg[i] = 1; }
  }
  // the plans' ground in art pixels (what each plan lays there)
  const pmat = new Uint8Array(n), pcity = new Uint8Array(n);
  for (const p of d.plans) {
    const [cx, cy] = B.planXY(p);
    for (const q of p.ground) for (let y = Math.max(q[1], -p.R); y < Math.min(q[3], p.R); y++) for (let x = Math.max(q[0], -p.R); x < Math.min(q[2], p.R); x++) { const i = B.at(cx + x, cy + y); if (i >= 0) { pmat[i] = q[4]; pcity[i] = p.city ? 1 : 2; } }
  }
  const PAVE = new Set([M.ASPH, M.MARK, M.DRIVE, M.PARK, M.PLAZA]);
  // 1. road on water: a road pixel over water without a bridge, or a plan's street that the water cuts
  for (let y = B.ay0; y < B.ay0 + B.ah; y++) for (let x = B.ax0; x < B.ax0 + B.aw; x++) {
    const i = B.at(x, y);
    if (brg[i]) continue;
    if ((B.pg[i] === 1 || (!B.pg[i] && B.isRoad(i))) && WATER.has(B.bare[i]) && !(!B.pg[i] && pcity[i] && !RIVER.has(B.bare[i]))) wet.push([x, y, 'Strasse auf Wasser']);   // (a town's street at the coast on land filled up under it, a quay: render)
    else if (PAVE.has(pmat[i]) && WATER.has(B.cls[i]) && !B.pg[i]) wet.push([x, y, 'Strasse vom Wasser abgeschnitten']);
  }
  const cotM = new Uint8Array(n);
  for (const c of d.cott || []) for (const v of c.px) { const [x, y] = B.XY(v), i = B.at(x, y); if (i >= 0) cotM[i] = 1; }
  // 2. ends: a street (3 pixels of road before) that stops at something that is no road, no square, no
  // yard and no turning circle, with no road within 16 beyond; narrow (≤ 12, a road along it is longer)
  const road = (i) => i >= 0 && (B.isRoad(i) || B.pg[i] === 2);   // (a page road's rim is road too)
  // (a drive's patch with a house on it or beside it is the house's yard: its edge is no street's end)
  const yard112 = new Uint8Array(n);
  {
    const lab = new Int32Array(n), stk = [];
    let id = 0;
    for (let i0 = 0; i0 < n; i0++) {
      if (lab[i0] || B.cls[i0] !== 112 || B.pg[i0]) continue;
      id++; lab[i0] = id; stk.push(i0); const pix = []; let house = false;
      while (stk.length) {
        const i = stk.pop(), x = i % B.aw, y = (i / B.aw) | 0; pix.push(i);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= B.aw || yy >= B.ah) continue; const j = yy * B.aw + xx; if (B.bld[j]) house = true; if (!lab[j] && B.cls[j] === 112 && !B.pg[j]) { lab[j] = id; stk.push(j); } }
      }
      if (house) for (const i of pix) yard112[i] = 1;
    }
  }
  for (let y = B.ay0; y < B.ay0 + B.ah; y++) for (let x = B.ax0; x < B.ax0 + B.aw; x++) {
    const i = B.at(x, y); if (!road(i) || B.pg[i] === 7 || B.xz[i]) continue;
    if (!B.pg[i] && B.cls[i] !== 101 && B.cls[i] !== 117 && B.cls[i] !== 112) continue;   // (a street ends; a square or a car park meets a building with its edge)
    if (B.bld[i] && !B.pg[i]) continue;   // (under a house: what shows ends at the house)
    if (x < B.ax0 + 3 || y < B.ay0 + 3 || x >= B.ax0 + B.aw - 3 || y >= B.ay0 + B.ah - 3) continue;   // (at the picture's edge: what lies beyond is not known)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = B.at(x + dx, y + dy);
      if (j < 0 || road(j) || B.isTrack(j) || brg[j]) continue;   // (at a track: test «gleise»)
      if (!road(B.at(x - dx, y - dy)) || !road(B.at(x - 2 * dx, y - 2 * dy)) || !road(B.at(x - 3 * dx, y - 3 * dy))) continue;
      let across = false;
      for (let k = 2; k <= 16 && !across; k++) { const q = B.at(x + k * dx, y + k * dy); across = q < 0 || road(q); }
      if (across) continue;
      // the end's width along the stop, and the width 4 back (a turning circle widens to 11 or more)
      const wid = (x0, y0, stop) => { let w = 1; for (const s2 of [1, -1]) for (let k = 1; k < 20; k++) { const xx = x0 + s2 * k * dy, yy = y0 + s2 * k * dx; if (road(B.at(xx, yy)) && (!stop || !road(B.at(xx + dx, yy + dy)))) w++; else break; } return w; };
      const w = wid(x, y, false);
      if (w > 12) continue;
      if (wid(x - 4 * dx, y - 4 * dy, false) >= 10) continue;   // a turning circle's rim
      // a real end is capped: the two rows ahead are free of road over its width and two beyond (the side
      // of a curving road has road ahead, a step further along)
      let capped = true;
      for (let k = 1; k <= 2 && capped; k++) for (let jj = -w - 2; jj <= w + 2 && capped; jj++) { const q = B.at(x + k * dx + jj * dy, y + k * dy + jj * dx); if (q >= 0 && road(q)) capped = false; }
      if (!capped) continue;
      // into a yard (a factory's, a port's: paved, no building), a house's drive at its house
      if (pcity[j] === 2 && !B.bld[j]) continue;
      // (along a yard's edge up to its corner: the yard beside the end, within 6 of its side)
      { let yd = false; for (let t = 1; t <= w + 6 && !yd; t++) for (const s2 of [-1, 1]) { const q = B.at(x + s2 * t * dy, y + s2 * t * dx); if (q >= 0 && pcity[q] === 2 && !B.bld[q]) yd = true; } if (yd) continue; }
      // (a drive ends at its house, or in the garden in front of it: a building within 3 ahead)
      if (yard112[B.at(x, y)]) continue;
      if (B.cls[i] === 112) { let nc = false; for (let yy = -4; yy <= 4 && !nc; yy++) for (let xx = -4; xx <= 4 && !nc; xx++) { const q = B.at(x + xx, y + yy); nc = q >= 0 && !!cotM[q]; } if (nc) continue; }   // (round 8: a cottage's drive ends at its house)
      if (B.cls[i] === 112 && pcity[j] === 1) { let near = false; for (let yy = -4; yy <= 4 && !near; yy++) for (let xx = -4; xx <= 4 && !near; xx++) { const q = B.at(x + xx, y + yy); near = q >= 0 && !!B.bld[q]; } if (near) continue; }   // (a house's yard: the house on it or beside it)
      ends.push([x, y, 'Ende an ' + (B.bld[j] ? 'Gebäude' : 'Klasse ' + B.cls[j]) + (process.env.V ? ' (von ' + B.cls[i] + ', Plan ' + pcity[i] + ')' : '')]);
    }
  }
  // 2b. loose pieces: a patch of road (fewer than 60 pixels) that touches no other road, alone in the grass
  {
    const lab = new Int32Array(n), st = [];
    let id = 0;
    for (let i0 = 0; i0 < n; i0++) {
      if (lab[i0] || !road(i0) || B.pg[i0] === 7) continue;
      id++; lab[i0] = id; st.push(i0); let cnt = 0, edge = false, sx = 0, sy = 0, yardOf = true, sqOf = true, hidden = true; const pix = [];
      while (st.length) {
        const i = st.pop(), x = i % B.aw, y = (i / B.aw) | 0; cnt++; sx += x; sy += y;
        if (x === 0 || y === 0 || x === B.aw - 1 || y === B.ah - 1) edge = true;
        if (B.cls[i] !== 112) yardOf = false;
        if (B.cls[i] !== 103) sqOf = false;
        if (!B.bld[i] || B.pg[i]) hidden = false;
        if (pix.length < 80) pix.push(i);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= B.aw || yy >= B.ah) continue; const j = yy * B.aw + xx; if (!lab[j] && (road(j) || B.pg[j] === 7 || B.xz[j])) { lab[j] = id; st.push(j); } }
      }
      // (a drive's patch at its house: the yard in front of a house, a house standing on it)
      let atHouse = false;
      if (yardOf && cnt < 60) for (const i of pix) { const x = i % B.aw, y = (i / B.aw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < B.aw && yy < B.ah && B.bld[yy * B.aw + xx]) atHouse = true; } }
      // (a square on the pavement: a forecourt beside the walk, no street)
      if (sqOf && cnt < 60) for (const i of pix) { const x = i % B.aw, y = (i / B.aw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < B.aw && yy < B.ah && B.cls[yy * B.aw + xx] === 102) atHouse = true; } }
      // (a drive inside a factory's yard, from its gravel to its apron or its siding: ends in the yard)
      if (yardOf && cnt < 60 && !atHouse) { let gr = false, ap = false; for (const i of pix) { const x = i % B.aw, y = (i / B.aw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= B.aw || yy >= B.ah) continue; const q = yy * B.aw + xx, c = B.cls[q]; if (c === 107) gr = true; if (c === 106 || (B.pg[q] >= 3 && B.pg[q] <= 6)) ap = true; } } if (gr && ap) atHouse = true; }
      // (round 8, Phase 4, try 3: a cottage's drive, its middle under the cottage's picture: the pieces round it)
      if (cnt < 60 && !atHouse) for (const i of pix) { const x = i % B.aw, y = (i / B.aw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < B.aw && yy < B.ah && cotM[yy * B.aw + xx]) atHouse = true; } }
      if (cnt < 60 && !edge && !atHouse && !hidden) ends.push([B.ax0 + Math.round(sx / cnt), B.ay0 + Math.round(sy / cnt), 'loses Strassenstück (' + cnt + ' px)']);
    }
  }
  // 2c (round 8, Phase 4, try 2): a street or a turning circle with no way in: a patch of road (60 to 800
  // pixels; what runs under a building does not join), not at the picture's edge
  const lost = [];
  {
    // (a track between two pieces of road on its row or its column, within 8: a level crossing joins them)
    const rd = (x, y) => { const j = B.at(x, y); return j >= 0 && road(j) && !B.isTrack(j); };
    const cross = (i) => { const x = B.ax0 + i % B.aw, y = B.ay0 + ((i / B.aw) | 0); let l = false, r = false, u = false, dn = false; for (let k = 1; k <= 8; k++) { l = l || rd(x - k, y); r = r || rd(x + k, y); u = u || rd(x, y - k); dn = dn || rd(x, y + k); } return (l && r) || (u && dn); };
    const open = (i) => i >= 0 && ((road(i) || B.pg[i] === 7 || B.xz[i]) && !(B.bld[i] && !B.pg[i]) || (B.isTrack(i) && cross(i)));
    const lab = new Int32Array(n), st = [];
    for (let i0 = 0; i0 < n; i0++) {
      if (lab[i0] || !open(i0)) continue;
      lab[i0] = 1; st.push(i0); let cnt = 0, edge = false, sx = 0, sy = 0, plain = 0;
      while (st.length) {
        const i = st.pop(), x = i % B.aw, y = (i / B.aw) | 0; cnt++; sx += x; sy += y;
        if (B.cls[i] === 101 || B.cls[i] === 117 || B.pg[i] === 1) plain++;
        if (x === 0 || y === 0 || x === B.aw - 1 || y === B.ah - 1) edge = true;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= B.aw || yy >= B.ah) continue; const j = yy * B.aw + xx; if (!lab[j] && open(j)) { lab[j] = 1; st.push(j); } }
      }
      if (cnt >= 60 && cnt < 800 && !edge && plain >= 30) lost.push([B.ax0 + Math.round(sx / cnt), B.ay0 + Math.round(sy / cnt), 'Strasse ohne Zufahrt (' + cnt + ' px)']);
    }
  }
  // 2d (round 8, Phase 4, try 2): a building on the roadway: a cottage's picture or a plan's building over a road's body
  const onRoad = [];
  for (const c of d.cott || []) { let k = 0; for (const v of c.px) { const [x, y] = B.XY(v), i = B.at(x, y); if (i >= 0 && (B.pg[i] === 1 || (!B.pg[i] && (B.cls[i] === 101 || B.cls[i] === 117) && !B.bld[i]))) k++; } if (k >= 2) onRoad.push([c.x, c.y, 'Häuschen auf der Fahrbahn (' + k + ' px)']); }
  // (a town's picture over a road from outside, or down to the lane line of a main street: a roof over
  // the middle of the road; a roof over the pavement or the edge of a lane behind it is the view's depth;
  // cars are not in the picture)
  // (only what hangs together with a building's foot: the buses and taxis of the picture stand apart)
  for (const t of d.tpic || []) {
    const P = d.plans.find((p) => p.city && p.x === t.x && p.y === t.y), car = new Set();
    if (P && P.cars) { const [cx, cy] = B.planXY(P); for (const c of P.cars) for (let y = Math.floor(cy + c[1]) - 2; y <= cy + c[1] + 10; y++) for (let x = Math.floor(cx + c[0]) - 2; x <= cx + c[0] + 10; x++) car.add(y * 65536 + x); }   // (the vehicles: a box round each)
    const set = new Set(t.px.filter((v) => !car.has(v))), seen = new Set(), st = [];
    // (the houses: a monument on a square rises over the avenue behind it as any tall thing does in this view)
    const home = new Set();
    // (round 8, Phase 4, try 3, review «town hall, tower, office on the main street, its lane line gone»:
    // every building of the plan, not only the houses; over the lane line of a street of the town)
    if (P) { const [cx, cy] = B.planXY(P); for (const q of P.b) if (q[0] !== 'buffer') for (let y = Math.floor(cy + q[2]); y < Math.ceil(cy + q[4]); y++) for (let x = Math.floor(cx + q[1]); x < Math.ceil(cx + q[3]); x++) home.add(y * 65536 + x); }
    for (const v of set) if (home.has(v)) { seen.add(v); st.push(v); }
    while (st.length) { const v = st.pop(); for (const dv of [1, -1, 65536, -65536]) { const u = v + dv; if (set.has(u) && !seen.has(u)) { seen.add(u); st.push(u); } } }
    const mid = (x, y) => { let k = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (B.pg[B.at(x + dx, y + dy)] === 1 && B.pg[B.at(x + 2 * dx, y + 2 * dy)] === 1) k++; return k >= 3; };   // (the middle of a road from outside, 2 from its edges)
    for (const v of seen) { const [x, y] = B.XY(v), i = B.at(x, y); if (i >= 0 && !home.has(v) && ((B.pg[i] === 1 && mid(x, y)) || (!B.pg[i] && B.cls[i] === 117))) onRoad.push([x, y, 'Gebäude über der Fahrbahn' + (process.env.V && P ? ' (Plan ' + (x - B.planXY(P)[0]) + ',' + (y - B.planXY(P)[1]) + ')' : '')]); }
  }
  // 3. the bridges' angle to the river: the axis of the road (its pixels round the bridge) against the river's (its pixels there)
  const axis = (pts) => { let sx = 0, sy = 0; for (const [x, y] of pts) { sx += x; sy += y; } sx /= pts.length; sy /= pts.length; let a = 0, b = 0, c = 0; for (const [x, y] of pts) { a += (x - sx) * (x - sx); b += (x - sx) * (y - sy); c += (y - sy) * (y - sy); } return 0.5 * Math.atan2(2 * b, a - c); };
  const bridges = [];
  for (const r of d.rails) {
    for (const b of r.rbr) bridges.push([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 'Strasse', (i) => B.pg[i] === 1]);
    // rail decks: one per cluster of deck pixels
    const seen = new Set();
    for (const v of r.deck) { if (seen.has(v)) continue; const [x0, y0] = B.XY(v); const cl = r.deck.filter((u) => { const [x, y] = B.XY(u); return Math.abs(x - x0) + Math.abs(y - y0) < 30; }); for (const u of cl) seen.add(u); let mx = 0, my = 0; for (const u of cl) { const [x, y] = B.XY(u); mx += x; my += y; } bridges.push([mx / cl.length, my / cl.length, 'Bahn', (i) => B.pg[i] === 6 || B.pg[i] === 5]); }
  }
  for (const [bx, by, kind, on] of bridges) {
    const rp = [], wp = [];
    for (let y = Math.round(by) - 12; y <= Math.round(by) + 12; y++) for (let x = Math.round(bx) - 12; x <= Math.round(bx) + 12; x++) {
      const i = B.at(x, y); if (i < 0) continue;
      if ((x - bx) ** 2 + (y - by) ** 2 > 144) continue;
      if (on(i)) rp.push([x, y]);
      if (RIVER.has(B.bare[i])) wp.push([x, y]);
    }
    if (rp.length < 6 || wp.length < 6) continue;
    let a = Math.abs(axis(rp) - axis(wp)) * 180 / Math.PI; if (a > 90) a = 180 - a;
    if (a < 70) angles.push([Math.round(bx), Math.round(by), kind + ' quert den Fluss unter ' + Math.round(a) + '°']);
  }
  // 4. one colour: where a page road meets a town's street (both the asphalt's own tone, no shadow), the screen shows one colour
  if (scr) {
    if (process.env.BILD) { fs.mkdirSync(process.env.BILD, { recursive: true }); const rgb = Buffer.alloc(scr.w * scr.h * 3), im4 = Buffer.from(scr.rgba, 'base64'); for (let k = 0; k < scr.w * scr.h; k++) { rgb[k * 3] = im4[k * 4]; rgb[k * 3 + 1] = im4[k * 4 + 1]; rgb[k * 3 + 2] = im4[k * 4 + 2]; } png(path.join(process.env.BILD, 'schirm.png'), scr.w, scr.h, rgb); console.log('schirm', scr.OX, scr.OY, scr.sc, scr.w, scr.h); }
    const im = Buffer.from(scr.rgba, 'base64'), col = (x, y) => { const sx = Math.floor(scr.OX + (x + 0.5) * scr.sc), sy = Math.floor(scr.OY + (y + 0.5) * scr.sc); if (sx < 0 || sy < 0 || sx >= scr.w || sy >= scr.h) return -1; const k = (sy * scr.w + sx) * 4; return (im[k] << 16) | (im[k + 1] << 8) | im[k + 2]; };
    const pageR = (i) => B.pg[i] === 1, townR = (i) => !B.pg[i] && B.cls[i] === 101 && B.base[i] && !B.bld[i];
    for (let y = B.ay0; y < B.ay0 + B.ah; y++) for (let x = B.ax0; x < B.ax0 + B.aw; x++) {
      const i = B.at(x, y); if (!pageR(i)) continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const j = B.at(x + dx, y + dy); if (j < 0 || !townR(j)) continue;
        // (two pixels in from the seam on both sides: the seam itself may carry the rim's antialiasing)
        const a = col(x - dx, y - dy), b = col(x + 2 * dx, y + 2 * dy);
        if (a < 0 || b < 0 || !pageR(B.at(x - dx, y - dy)) || !townR(B.at(x + 2 * dx, y + 2 * dy))) continue;
        // (a tone of the asphalt, tinted or not; something drawn over the road, a tree, an outline, is no road colour)
        const dA = (c) => Math.abs((c >> 16) - 79) + Math.abs(((c >> 8) & 255) - 81) + Math.abs((c & 255) - 94);
        if (a !== b && dA(a) <= 40 && dA(b) <= 40) seams.push([x, y, 'Fahrbahn ' + a.toString(16) + ' neben ' + b.toString(16)]);
      }
    }
  }
  out('strassen', 'Strassenende ohne Anschluss', places(ends, 8));
  out('strassen', 'Strasse oder Wendeplatz ohne Zufahrt', places(lost, 16));
  out('strassen', 'Gebäude auf der Fahrbahn', places(onRoad, 16));
  out('strassen', 'Strasse mit mehr als einer Fahrbahnfarbe', places(seams, 16));
  out('strassen', 'Brücke nicht fast rechtwinklig zum Fluss (70° bis 110°)', places(angles, 10));
  out('strassen', 'Strassenpixel auf Wasser ohne Brücke', places(wet, 6));
}

// ------------------------------------------------------------------ Phase 5: the forms of the towns
// (from C on; the form from the plan's code, src/06h_pixmap.js cityPlan: bits 10..12 the form, 13 the axis (form 1: always across))
// 1 main street, 5 along the water: the built area (all buildings, the station too) at least twice as long
// as wide; 1: no turning circle on the axis; 4 (T): no turning circle on the cross bar, a square at the crossing
function formen(d, out) {
  const asp = [], axb = [], tq = [];
  for (const p of d.plans) {
    if (!p.city || p.st < 2) continue;
    const fm = (p.code >> 10) & 7, ax = (p.code >> 13) & 1;
    if (fm !== 1 && fm !== 4 && fm !== 5) continue;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of p.b) { if (q[0] === 'buffer') continue; x0 = Math.min(x0, q[1]); y0 = Math.min(y0, q[2]); x1 = Math.max(x1, q[3]); y1 = Math.max(y1, q[4]); }
    const a = Math.max(x1 - x0, y1 - y0) / Math.max(1, Math.min(x1 - x0, y1 - y0));
    if (process.env.FV) console.log('  Form', fm, 'ax', ax, 'Stufe', p.st, 'bei', p.x, p.y, Math.round(x1 - x0) + ' × ' + Math.round(y1 - y0), a.toFixed(2));
    if ((fm === 1 || fm === 5) && a < 2) asp.push([p.x, p.y, 'Form ' + fm + (fm === 1 ? '' : ax ? ' senkrecht' : ' waagrecht') + ' Stufe ' + p.st + ': ' + Math.round(x1 - x0) + ' × ' + Math.round(y1 - y0) + ' (' + a.toFixed(2) + ')']);
    // the turning circles: places where a square of 7 × 7 is all asphalt (a street is at most 6 wide; the crossing of the two avenues at 5, 5 is none)
    const PM = 64, PW = 2 * PM, pm = new Uint8Array(PW * PW);
    for (const q of p.ground) for (let y = Math.max(q[1], -PM); y < Math.min(q[3], PM); y++) for (let x = Math.max(q[0], -PM); x < Math.min(q[2], PM); x++) pm[(y + PM) * PW + x + PM] = q[4];
    const asph = (x, y) => { const v = pm[(y + PM) * PW + x + PM]; return v === 1 || v === 17; };
    const bul = [];
    for (let y = -PM + 4; y < PM - 4; y++) for (let x = -PM + 4; x < PM - 4; x++) {
      let all = true;
      for (let yy = -3; yy <= 3 && all; yy++) for (let xx = -3; xx <= 3 && all; xx++) if (!asph(x + xx, y + yy)) all = false;
      if (all && Math.max(Math.abs(x - 5), Math.abs(y - 5)) > 6 && !bul.some((q) => Math.abs(q[0] - x) <= 8 && Math.abs(q[1] - y) <= 8)) bul.push([x + 0.5, y + 0.5]);
    }
    if (process.env.FV) console.log('    Wendeplätze', JSON.stringify(bul));
    for (const q of bul) {
      const onX = Math.abs(q[1] - 5.5) <= 4, onY = Math.abs(q[0] - 5.5) <= 4;   // (on the avenue across, y 3..9; on the street down, x 3..9)
      if (fm === 1 && onX) axb.push([p.x, p.y, 'Wendeplatz auf der Achse bei ' + Math.round(q[0]) + ',' + Math.round(q[1])]);
      if (fm === 4 && onX) tq.push([p.x, p.y, 'Wendeplatz am Querbalken bei ' + Math.round(q[0]) + ',' + Math.round(q[1])]);
    }
    if (fm === 4) {
      // the square at the crossing: the plan's ground painted, square pixels within 18 of the crossing (5, 5)
      const M = 24, W = 2 * M, m = new Uint8Array(W * W);
      for (const q of p.ground) for (let y = Math.max(q[1], 5 - M); y < Math.min(q[3], 5 + M); y++) for (let x = Math.max(q[0], 5 - M); x < Math.min(q[2], 5 + M); x++) m[(y - 5 + M) * W + x - 5 + M] = q[4];
      let n = 0; for (let y = -18; y <= 18; y++) for (let x = -18; x <= 18; x++) if (m[(y + M) * W + x + M] === 3) n++;
      if (n < 60) tq.push([p.x, p.y, 'kein Platz an der Kreuzung (' + n + ' Pixel)']);
    }
  }
  out('formen', 'Form 1, 5: bebaute Fläche nicht doppelt so lang wie breit', asp);
  out('formen', 'Form 1: Wendeplatz auf der Achse', axb);
  out('formen', 'Form 4: Wendeplatz am Querbalken, kein Platz an der Kreuzung', tq);
}

// ------------------------------------------------------------------ Phase 6: the landscape
// (on G.PixMap.render as a tile shows it close up, with what each pixel is: cls, src/06h_pixmap.js;
// no fog, realms or menu). cls: 2 land, 3 river, 4 bank (41 reeds, 42 a stone), 5 forest, 6 brook,
// 7 snow, 10 sea, 11 foam, 12 dark coast, 13 sand, 20 hedge, 21 field track, 22 field, 90 a building's
// ground, 100 + the plan's material
function landschaft(d, B, out) {
  const { cls, aw, ah, ax0, ay0 } = B, n = aw * ah;
  const px = Buffer.from(d.px, 'base64'), col = (i) => (px[i * 4] << 16) | (px[i * 4 + 1] << 8) | px[i * 4 + 2];
  const XYi = (i) => [ax0 + (i % aw), ay0 + ((i / aw) | 0)];
  const near = (i, r, f) => { const x = i % aw, y = (i / aw) | 0; for (let yy = Math.max(0, y - r); yy <= Math.min(ah - 1, y + r); yy++) for (let xx = Math.max(0, x - r); xx <= Math.min(aw - 1, x + r); xx++) if (f(yy * aw + xx)) return true; return false; };
  const water = (c) => c === 10 || c === 11 || c === 3;
  // 1. the forest round a town: on a ring 10 to 30 art pixels round its built area, in each quarter at
  // most 60 % forest, in one at least under 20 %
  const ring = [];
  for (const p of d.plans) {
    if (!p.city || !p.b || !p.b.length) continue;
    const [cx, cy] = B.planXY(p);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of p.b) { if (q[0] === 'buffer') continue; x0 = Math.min(x0, q[1]); y0 = Math.min(y0, q[2]); x1 = Math.max(x1, q[3]); y1 = Math.max(y1, q[4]); }
    const mx = cx + (x0 + x1) / 2, my = cy + (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2;
    const tot = [0, 0, 0, 0], fo = [0, 0, 0, 0];
    let cut = false;
    for (let y = Math.floor(my - hh - 30); y <= my + hh + 30; y++) for (let x = Math.floor(mx - hw - 30); x <= mx + hw + 30; x++) {
      const dd = Math.max(Math.abs(x + 0.5 - mx) - hw, Math.abs(y + 0.5 - my) - hh);
      if (dd < 10 || dd > 30) continue;
      const i = B.at(x, y);
      if (i < 0) { cut = true; continue; }
      const c = cls[i];
      if (water(c) || c === 12 || c === 13) continue;
      const dx = x + 0.5 - mx, dy = y + 0.5 - my, qd = Math.abs(dx) * hh >= Math.abs(dy) * hw ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
      tot[qd]++; if (c === 5) fo[qd]++;
    }
    if (cut) continue;   // (at the picture's edge: what lies beyond is not known)
    const sh = tot.map((t, k) => (t > 40 ? fo[k] / t : 0));
    if (process.env.LV) console.log('  Stadt', p.x, p.y, 'Wald je Viertel N O S W', sh.map((v) => Math.round(v * 100) + ' %').join(' '));
    if (sh.some((v) => v > 0.6) || !sh.some((v) => v < 0.2)) ring.push([p.x, p.y, 'Wald um die Stadt ' + sh.map((v) => Math.round(v * 100)).join('/') + ' %']);
  }
  out('landschaft', 'Wald um eine Stadt (Viertel über 60 % oder keins unter 20 %)', ring);
  // 2. the river's mouth: no coast line or foam on or right beside the river
  const mouth = [];
  for (let i = 0; i < n; i++) if ((cls[i] === 11 || cls[i] === 12) && near(i, 1, (j) => cls[j] === 3)) mouth.push(XYi(i));
  out('landschaft', 'Küstenlinie oder Brandung am Flussende', places(mouth, 6));
  // 3. the banks: no stretch of 20 art pixels without reeds or a stone; no gap in a river
  const bank = [];
  for (let i = 0; i < n; i++) if (cls[i] === 4 && !near(i, 10, (j) => cls[j] === 41 || cls[j] === 42)) bank.push(XYi(i));
  out('landschaft', 'Ufer 20 Kunstpixel ohne Schilf oder Stein', places(bank, 10));
  const gaps = [];
  {
    const seen = new Uint8Array(n);
    for (let i0 = 0; i0 < n; i0++) {
      if (cls[i0] !== 3 || seen[i0]) continue;
      const st = [i0], comp = []; seen[i0] = 1; let edge = false, sea = false;
      while (st.length) {
        const i = st.pop(), x = i % aw, y = (i / aw) | 0; comp.push(i);
        if (x < 2 || y < 2 || x >= aw - 2 || y >= ah - 2) edge = true;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= aw || yy >= ah) continue;
          const j = yy * aw + xx;
          if (cls[j] === 10 || cls[j] === 11) sea = true;
          if (cls[j] === 3 && !seen[j]) { seen[j] = 1; st.push(j); }
          if (!B.cls[j] || B.pg[j] || cls[j] >= 90) edge = true;   // (under a bridge, a plan's canal or the page's road: it goes on there)
        }
      }
      if (!edge && !sea) gaps.push(XYi(comp[0]).concat(['Flussstück ohne Anschluss (' + comp.length + ' px)']));
    }
  }
  out('landschaft', 'Lücke im Fluss (Stück ohne Anschluss)', gaps);
  // 4. fields at least 2 art pixels off the river
  const fld = [];
  for (let i = 0; i < n; i++) if (cls[i] === 22 && near(i, 2, (j) => cls[j] === 3 || cls[j] === 4)) fld.push(XYi(i));
  out('landschaft', 'Feld auf oder neben dem Fluss', places(fld, 8));
  // 5. hedges in one tone
  const hedge = [];
  for (let i = 0; i < n; i++) if (cls[i] === 20) { const x = i % aw; if (x + 1 < aw && cls[i + 1] === 20 && col(i + 1) !== col(i)) hedge.push(XYi(i)); else if (i + aw < n && cls[i + aw] === 20 && col(i + aw) !== col(i)) hedge.push(XYi(i)); }
  out('landschaft', 'Hecke in mehr als einem Ton (gepunktet)', places(hedge, 8));
  // 6. the pale lines in the blend tone (138, 153, 123)
  const pale = [];
  for (let i = 0; i < n; i++) if (col(i) === 0x8a997b) pale.push(XYi(i));
  out('landschaft', 'fahle Linie im Mischton (138,153,123)', places(pale, 8));
  // stil: every colour from the palette and its steps of light; no single pixel in water or grass that
  // differs from all eight neighbours
  const pal = new Set(d.pal.map((v) => ((v & 0xff) << 16) | (v & 0xff00) | ((v >>> 16) & 0xff)));
  const off = [], lone = [];
  for (let i = 0; i < n; i++) if (!pal.has(col(i))) off.push(XYi(i).concat(['#' + col(i).toString(16).padStart(6, '0')]));
  for (let y = 1; y < ah - 1; y++) for (let x = 1; x < aw - 1; x++) {
    const i = y * aw + x, c = cls[i];
    if (!(c === 2 || c === 3 || c === 10) || B.pg[i]) continue;
    const v = col(i); let same = false;
    for (let dy = -1; dy <= 1 && !same; dy++) for (let dx = -1; dx <= 1 && !same; dx++) if ((dx || dy) && col(i + dy * aw + dx) === v) same = true;
    if (!same) lone.push(XYi(i).concat([c === 2 ? 'Gras' : 'Wasser']));
  }
  out('stil', 'Farbe ausserhalb der Palette', places(off, 8));
  out('stil', 'Einzelpixel in Wasser oder Gras', places(lone, 4));
}

// ------------------------------------------------------------------ run
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const total = {};
  let fail = 0;
  for (const ort of ORT) {
    const t0 = Date.now();
    const { page, errs } = await open(browser, ort);
    let d, scr = null;
    for (let k = 0; ; k++) {   // (the late Earth: an allocation can fail once while the page is full; again after a pause)
      try { d = await page.evaluate(COLLECT); break; } catch (e) { if (k >= 2 || !/allocation/.test(e.message)) throw e; await page.waitForTimeout(3000); }
    }
    if (SEC.includes('strassen') && !d.none) scr = await screen(page, d);
    await page.context().close();
    if (d.none) { console.log(ort.padEnd(8), 'nichts zu messen'); continue; }
    const B = build(d);
    const marks = [];
    const out = (sec, what, list) => {
      if (!SEC.includes(sec)) return;
      const key = sec + ': ' + what;
      for (const p of list) marks.push(p);
      total[key] = (total[key] || 0) + list.length;
      if (list.length) fail++;
      console.log((list.length ? 'FEHLER ' : 'ok     ') + ort.padEnd(8) + key.padEnd(62) + list.length + (VERB && list.length ? '  ' + list.slice(0, +(process.env.VN || 12)).map((p) => p.join(':')).join(' ') : ''));
    };
    if (process.env.KEEP) { const [kx, ky] = process.env.KEEP.split(',').map(Number); for (const r of d.rails) if (r.keep && r.keep.some((q, i) => i && Math.hypot(q[0] - kx, q[1] - ky) + Math.hypot(r.keep[i - 1][0] - kx, r.keep[i - 1][1] - ky) < Math.hypot(q[0] - r.keep[i - 1][0], q[1] - r.keep[i - 1][1]) + 30)) console.log('KEEP', JSON.stringify({ a: r.a, b: r.b, keep: r.keep, ease: r.ease, path: r.path })); for (const p of d.plans) if (p.city) { console.log('PLAN', p.x, p.y, 'st', p.st, B.planXY(p).join(','), p.trk ? Object.keys(p.trk).join('/') + ' cov ' + JSON.stringify(p.trk.cov) + ' sx ' + p.trk.sx : ''); if (process.env.PQ) { const [qx, qy] = process.env.PQ.split(',').map(Number); console.log('  at', qx, qy, JSON.stringify(p.ground.filter((q) => qx >= q[0] && qx < q[2] && qy >= q[1] && qy < q[3]).slice(-3))); } } }
    if (SEC.includes('gleise') || SEC.includes('bahnhof')) gleise(d, B, out);
    if (SEC.includes('bahnhof')) bahnhof(d, B, out);
    if (SEC.includes('treppe')) treppe(d, B, out);
    if (SEC.includes('strassen')) strassen(d, B, out, scr);
    if (SEC.includes('formen')) formen(d, out);
    if (SEC.includes('landschaft') || SEC.includes('stil')) landschaft(d, B, out);
    if (process.env.BILD) { fs.mkdirSync(process.env.BILD, { recursive: true }); picture(path.join(process.env.BILD, ort + '.png'), B, marks); }
    if (errs.length) { fail++; console.log('FEHLER ' + ort + ' Seitenfehler: ' + errs.slice(0, 3).join(' | ')); }
    console.log('       ' + ort + ' gemessen in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s, Bild ' + d.aw + ' × ' + d.ah + ' Kunstpixel ab ' + d.ax0 + ',' + d.ay0 + ', ' + d.rails.length + ' Strecken, ' + d.plans.length + ' Pläne' + (process.env.V ? ' ' + d.plans.map((p) => p.x + ',' + p.y + ':' + p.code).join(' ') : ''));
  }
  await browser.close();
  console.log('\nSumme:');
  for (const k in total) console.log('  ' + k.padEnd(62) + total[k]);
  console.log(fail ? 'nicht alles 0' : 'alles 0');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('ERR', e.stack || e.message); process.exit(2); });
