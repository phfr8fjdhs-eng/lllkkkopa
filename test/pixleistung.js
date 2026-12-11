// Performance of the pixel landscape on the Earth (plan «Songs of Conquest», step 4.4, doku/leistung.md):
// load time, how long until the tiles of a view are there (far out: the plain map, since 11.12.2026), time per frame while panning at the three
// stages and at the game zoom, memory, with N towns of the player (they change their tiles).
//   python3 tools/build.py && node test/pixleistung.js [cpu=4] [staedte=300]
// Phone-like: 390 × 844, sharpness 2, the page's processor CPU times slower (the workers are not).
// bild*: the time of View.draw per frame (the page's work); abstand*: the gap between frames, here with
// the simulation on the page as well (?worker=0, to place the towns), so larger than in a real game.
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const CPU = +(process.argv[2] || 4), N = +(process.argv[3] || 300), FAB = !!process.env.FABRIKEN;
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-precise-memory-info'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?worker=0&karte=erde' + (process.env.Q || ''));   // Q='&…': more switches in the address
  await page.waitForTimeout(800);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const t0 = Date.now();
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 600000 });
  const load = (Date.now() - t0) / 1000;
  // a player looks for a start point for a few seconds; meanwhile the workers get the map (round 3)
  await page.waitForTimeout(+(process.env.PICK || 3000));
  // the player in Central Europe, then N towns spread over the land around (levels 1 to 40)
  const towns = await page.evaluate((N) => {
    const g = G.debug.game, W = g.W, x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W);
    for (let y = 600; y < 900; y++) { const t = y * W + x0; if (g.canSpawnAt(t)) { G.debug.act({ k: 'spawn', t: t }); break; } }
    return x0;
  }, N);
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 300000 });
  // round 2: from the start of play, how long until the near view of the own land is sharp
  // (the tiles round it are made ahead, G.PixWorld prewarm); the camera at the game zoom there
  const sharp = await page.evaluate(() => new Promise((done) => {
    const v = G.debug.view, g = G.debug.game, h = g.human, t0 = performance.now();
    let sx = 0, sy = 0, n = 0;
    for (const b of h.border) { sx += b % g.W; sy += (b / g.W) | 0; if (++n >= 200) break; }
    v.fly = null; v.cam.x = sx / n; v.cam.y = sy / n; v.cam.z = 6; v.clampCam();
    const loop = () => {
      const ok = G.PixWorld.sharp(v, g);   // every tile in view made, or the part of it in view (round 3)
      if (ok || performance.now() - t0 > 20000) { done(Math.round(performance.now() - t0)); return; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }));
  const placed = await page.evaluate(([N, FAB]) => {
    const g = G.debug.game, h = g.human, W = g.W, cx = Math.round((9.2 - G.EARTH_LON0) / 360 * W), cy = 700, LV = [1, 3, 7, 15, 40];
    let n = 0;
    for (let r = 0; r < 400 && n < N; r += 15) for (let a = 0; a < 6.283 && n < N; a += 15 / Math.max(15, r)) {
      const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.7), t = y * W + x;
      if (x < 0 || y < 0 || x >= W || y >= g.H || !g.map.land[t] || g.structNear(t, g.R.structDist)) continue;
      g.owner[t] = h.id;   // only for the measurement: a town on this tile
      if (g.levelPlace(h, FAB && n % 4 === 3 ? G.UT.FACTORY : G.UT.CITY, x, y, LV[n % 5])) n++;   // FAB: a factory every 4th (trains)
    }
    if (FAB) g.rebuildRails();
    return n;
  }, [N, FAB]);
  // FABRIKEN=1 (round 14, option «Blaue Spur»): the trains run for a while before the measurement
  if (FAB) await page.evaluate(() => new Promise((done) => { const g = G.debug.game; for (let i = 0; i < 400; i++) g.tick(); done(); }));
  if (FAB) console.log('Züge', await page.evaluate(() => G.debug.game.units.filter((u) => u.active && u.type === G.UT.TRAIN && u.owner === G.debug.game.human).length));
  // per zoom: fly there, count until the view's tiles are there, then pan for 3 s and measure the frames
  const res = [];
  for (const [name, zz] of [['weit', 1.5], ['mittel', 3], ['nah', 6], ['spiel', 12]]) {
    const r = await page.evaluate(([zz]) => new Promise((done) => {
      const v = G.debug.view, g = G.debug.game, W = g.W, cx = Math.round((9.2 - G.EARTH_LON0) / 360 * W);
      v.fly = null; v.cam.x = cx; v.cam.y = 700; v.cam.z = zz; v.clampCam();
      const start = performance.now();
      let ready = -1, frames = [], last = 0, k = 0;
      // the page's own work per frame: View.draw (the simulation runs in its worker in a real game; here,
      // with ?worker=0 to place the towns, it runs on the page too and is not counted)
      const draws = [], orig = v.draw;
      v.draw = function () { const t = performance.now(); const r = orig.apply(this, arguments); if (ready >= 0) draws.push(performance.now() - t); return r; };
      const loop = (now) => {
        // (11.12.2026: further out than the switch point the plain map shows, there is no landscape to wait for)
        const plain = G.PixWorld.dOf(G.PixWorld.K(g), v.cam.z, v.dpr) < G.PIX_STYLE.pixFrom * G.PIX_STYLE.pixOut;
        if (ready < 0 && (plain || (G.PixWorld.covers(v, g, v.cam.z, v.cw / 2 - v.cam.x * v.cam.z, v.ch / 2 - v.cam.y * v.cam.z) && !G.PixWorld.queue.length))) ready = now - start;
        if (ready >= 0 || now - start > 20000) {
          if (last) frames.push(now - last);
          last = now;
          v.pan(3, 1);   // pan slowly
          if (++k > 180) {
            frames.sort((a, b) => a - b); draws.sort((a, b) => a - b); v.draw = orig;
            const m = performance.memory || {};
            done({ z: +v.cam.z.toFixed(2), fertigMs: Math.round(ready), bildMittel: +(draws.reduce((a, b) => a + b, 0) / draws.length).toFixed(1), bildP95: +draws[Math.floor(draws.length * 0.95)].toFixed(1), abstandMittel: +(frames.reduce((a, b) => a + b, 0) / frames.length).toFixed(1), abstandP95: +frames[Math.floor(frames.length * 0.95)].toFixed(1), zeichnenMs: +(G.PixWorld.stats.drawMs || 0).toFixed(2), kacheln: G.PixWorld.stats.tiles, kachelMB: +(G.PixWorld.stats.bytes / 1048576).toFixed(1), heapMB: Math.round((m.usedJSHeapSize || 0) / 1048576) });
            return;
          }
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }), [zz]);
    res.push(name + ' ' + JSON.stringify(r));
  }
  console.log((process.env.Q || '') + ' Erde, CPU x' + CPU + ', Laden ' + load.toFixed(1) + ' s, scharf nach dem Start ' + sharp + ' ms, Städte ' + placed);
  for (const r of res) console.log('  ' + r);
  if (errors.length) console.log('Fehler', errors.slice(0, 3));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
