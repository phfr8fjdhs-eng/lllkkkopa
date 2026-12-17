// Seams between the landscape's tiles (17.12.2026, Blackout: «stripes of boxes when zooming in and out», with
// pictures from a phone: a line of one pixel in the page's colour right across the map, often a cross).
// Scene 239 on the pixel page at DPR 2 (the most the page draws with, a phone of DPR 3 too: one pixel of the
// canvas is one of the picture); the zoom set free (as under the fingers, view.zFree) to
// many scales between whole steps, each held until its tiles are there, then a picture. A seam is a column
// (or row) of the picture where over a third of its length the pixel differs from both neighbours while the
// neighbours agree with each other. Fails on any seam.
//   python3 tools/build.py && node test/kachelnaht.js [html=build/pixel.html] [n=40] [szene=239]   (238: same map, for a build before 239)
// Before the fix (tileRect in src/06j_pixworld.js): 4 of 40 pictures with a seam (scene 238, same map), 7 of 40 on
// the Earth; after: 0. LOG=1 prints every zoom with its stage and the tiles drawn.
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')), N = +(process.argv[3] || 40), SC = +(process.argv[4] || 239);
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 430, height: 800 }, deviceScaleFactor: 2 }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + HTML + '?worker=0');
  await page.waitForTimeout(800);
  await page.evaluate((n) => G.Neuheiten.start(n), SC);
  await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const zs = await page.evaluate((n) => {
    const v = G.debug.view, K = G.PixWorld.K(G.debug.game), r = [];
    if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
    G.ui.setPaused(true);
    for (let i = 0; i < n; i++) r.push(K / v.dpr * (0.3 + 1.9 * i / (n - 1)) * 1.013);   // (the middle and the near stage, never a whole step)
    return r;
  }, N);
  const bad = [];
  for (const z of zs) {
    await page.evaluate((z) => { const v = G.debug.view; v.fly = null; v.zoomStop(); v.zFree = true; v.cam.x = 300; v.cam.y = 260; v.cam.z = z; v.clampCam(); }, z);
    // (until the stage of this zoom stands, at most 6 s; then a moment for its fade)
    await page.waitForFunction(() => { const s = G.PixWorld.stats; return s.lv === s.fl && s.drawn > 0; }, null, { timeout: 6000, polling: 100 }).catch(() => {});
    await page.waitForTimeout(500);
    const png = (await page.screenshot()).toString('base64');
    const r = await page.evaluate((s) => new Promise((done) => {
      const i = new Image();
      i.onload = () => {
        const c = document.createElement('canvas'), W = c.width = i.width, H = c.height = i.height, x = c.getContext('2d');
        x.drawImage(i, 0, 0);
        const d = x.getImageData(0, 0, W, H).data, dif = (a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]);
        const odd = (p, l, q) => dif(p, l) > 25 && dif(p, q) > 25 && dif(l, q) < 20;
        const cols = [], rows = [];
        for (let cx = 1; cx < W - 1; cx++) { let n = 0; for (let y = 0; y < H; y++) { const p = (y * W + cx) * 4; if (odd(p, p - 4, p + 4)) n++; } if (n > H / 3) cols.push(cx); }
        for (let cy = 1; cy < H - 1; cy++) { let n = 0; for (let x2 = 0; x2 < W; x2++) { const p = (cy * W + x2) * 4; if (odd(p, p - W * 4, p + W * 4)) n++; } if (n > W / 3) rows.push(cy); }
        done({ cols, rows });
      };
      i.src = 'data:image/png;base64,' + s;
    }), png);
    const st = await page.evaluate(() => [G.debug.view.cam.z.toFixed(3), G.PixWorld.stats.lv, G.PixWorld.stats.fl]);
    if (process.env.LOG) console.log(st.join(" "), await page.evaluate(() => [G.debug.view.cam.x.toFixed(1), G.debug.view.cam.y.toFixed(1), G.debug.view.dpr, G.PixWorld.K(G.debug.game), G.PixWorld.stats.drawn].join(" ")));
    if (r.cols.length || r.rows.length) bad.push({ z: st[0], lv: st[1], fl: st[2], cols: r.cols.slice(0, 4), rows: r.rows.slice(0, 4) });
  }
  await browser.close();
  for (const b of bad) console.log('Naht bei z', b.z, 'Stufe', b.lv, 'gezeigt', b.fl, 'Spalten', b.cols.join(' '), 'Zeilen', b.rows.join(' '));
  console.log('Bilder mit Naht:', bad.length, 'von', zs.length, errs.length ? '| Fehler: ' + errs.join(' / ') : '');
  process.exit(bad.length || errs.length ? 1 : 0);
})();
