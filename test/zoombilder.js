// Pictures of zooming in the pixel version (11.12.2026, «Zoomen sauber und flüssig»): the whole Earth,
// slowly in, fast in (10 clicks of the wheel in 0.5 s), fast out, and on a phone (390 × 844) with two
// fingers. A picture every few frames while it moves, so a blurred stage, a coarse block, a tile popping
// in, a black piece or a jump would be seen. First `python3 tools/build.py`.
//   node test/zoombilder.js <ordner> [desktop|handy|beide]
// HTML=build/pixel.html (default), Q='&gl=1' for the plain map on the graphics card (SwiftShader).
// Prints per sequence the frames, the longest gap and whether the pixel version was on (lodOn, MODEL).
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const HTML = path.resolve(process.env.HTML || path.join(__dirname, '..', 'build', 'pixel.html'));
const DIR = process.argv[2] || 'zoombilder', WHAT = process.argv[3] || 'beide';
fs.mkdirSync(DIR, { recursive: true });
async function start(browser, opts, phone) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
  await page.goto('file://' + HTML + '?karte=erde&worker=0&schaerfe=' + (opts.deviceScaleFactor || 1) + (process.env.Q || ''));
  await page.waitForTimeout(800);
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 300000 });
  // a start in Europe (the middle of the Earth's map has land and towns round it)
  await page.evaluate(() => { const g = G.debug.game, W = g.W; for (let r = 0; r < 400; r += 3) for (let a = 0; a < 6.28; a += 0.3) { const x = Math.round(W * 0.52 + r * Math.cos(a)), y = Math.round(g.H * 0.3 + r * Math.sin(a)), t = y * W + x; if (g.canSpawnAt(t) && !g.map.shore[t]) { g.spawn(g.human, t); return; } } });
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 60000 });
  await page.evaluate(() => { const g = G.debug.game; for (let i = 0; i < 1500; i++) g.tick(); G.debug.view.flush(); G.debug.view.placeNames(); G.ui.setPaused(true); });
  await page.evaluate(() => new Promise((res) => { G.debug.view.fit(); setTimeout(res, 2500); }));
  // where to zoom: the town with the most towns within 40 tiles (a land with towns, not the sea)
  await page.evaluate(() => { window.town = function (g) { const C = []; for (const u of g.structAt.values()) if (u.type === G.UT.CITY) C.push(u); let best = C[0], bn = -1; for (const a of C) { let n = 0; for (const b of C) if (Math.abs(a.x - b.x) < 40 && Math.abs(a.y - b.y) < 40) n += 1 + b.level; if (n > bn) { bn = n; best = a; } } return best ? best.y * g.W + best.x : (g.H >> 1) * g.W + (g.W >> 1); }; });
  // frames: the gap between frames, the zoom, the share of the pixel version
  await page.evaluate(() => { const v = G.debug.view, L = window.__F = []; let last = performance.now(); const f = (now) => { L.push([now - last, v.cam.z, v.lodOn ? 1 : 0]); last = now; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  return { ctx, page, errs, phone };
}
async function shot(s, name) { await s.page.screenshot({ path: path.join(DIR, name + '.png') }); }
async function stats(s, label) {
  const r = await s.page.evaluate(() => { const L = window.__F.splice(0); const g = L.slice(1).map((e) => e[0]).sort((a, b) => a - b); return { n: g.length, p95: g.length ? g[Math.floor(g.length * 0.95)] : 0, max: g.length ? g[g.length - 1] : 0, on: L.length ? L[L.length - 1][2] : 0, z: G.debug.view.cam.z, d: G.debug.view.cam.z * G.debug.view.dpr / G.PixWorld.K(G.debug.game) }; });
  console.log(label.padEnd(26), 'Bilder', r.n, ' 95 %', r.p95.toFixed(1), 'ms  max', r.max.toFixed(1), 'ms  Pixel', r.on, ' d', r.d.toFixed(2));
}
// the wheel at a point: n clicks, gap ms between them; a picture every `every` ms meanwhile
async function wheel(s, x, y, n, gap, dy, name, every, after) {
  await s.page.mouse.move(x, y);
  let k = 0;
  const t0 = Date.now();
  const shots = [];
  for (let i = 0; i < n; i++) {
    await s.page.mouse.wheel(0, dy);
    if (gap) await s.page.waitForTimeout(gap);
    if (every && Date.now() - t0 >= shots.length * every) shots.push(shot(s, name + '_' + String(k++).padStart(2, '0')));
  }
  for (let t = 0; t < after; t += every) { await s.page.waitForTimeout(every); await shot(s, name + '_' + String(k++).padStart(2, '0')); }
  await Promise.all(shots);
}
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  if (WHAT !== 'handy') {
    const s = await start(browser, { viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1 });
    const c = await s.page.evaluate(() => { const v = G.debug.view, g = G.debug.game, p = v.screenOf(town(g)); return { x: Math.round(p.x), y: Math.round(p.y) }; });
    console.log('Start', JSON.stringify(c));
    await shot(s, 'a_ganz_raus'); await stats(s, 'ganz raus');
    await wheel(s, c.x, c.y, 18, 450, -100, 'b_langsam_rein', 450, 1200); await stats(s, 'langsam rein (450 ms)');
    await wheel(s, c.x, c.y, 18, 30, 100, 'c_schnell_raus', 120, 1500); await stats(s, 'schnell raus');
    await wheel(s, c.x, c.y, 10, 50, -100, 'd_schnell_rein', 100, 2500); await stats(s, 'schnell rein (10 in 0.5 s)');
    await wheel(s, c.x, c.y, 10, 50, -100, 'e_schnell_rein2', 100, 3000); await stats(s, 'noch einmal 10 hinein');
    // hin und her
    for (let r = 0; r < 3; r++) { await wheel(s, c.x, c.y, 4, 40, 100, 'f_hinher' + r + 'a', 0, 0); await wheel(s, c.x, c.y, 4, 40, -100, 'f_hinher' + r + 'b', 0, 0); }
    await s.page.waitForTimeout(100); await shot(s, 'f_hinher_ende0'); await s.page.waitForTimeout(400); await shot(s, 'f_hinher_ende1'); await stats(s, 'hin und her');
    await wheel(s, c.x, c.y, 20, 50, 100, 'g_ganz_raus', 150, 1500); await stats(s, 'ganz raus');
    if (s.errs.length) console.log('FEHLER', s.errs.slice(0, 3));
    await s.ctx.close();
  }
  if (WHAT !== 'desktop') {
    const s = await start(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, true);
    const cdp = await s.ctx.newCDPSession(s.page);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
    const pinch = async (name, f, steps, every) => {
      const cx = 195, cy = 420, d0 = f > 1 ? 40 : 160, d1 = d0 * f;
      await touch('touchStart', [[cx - d0 / 2, cy]]); await touch('touchStart', [[cx - d0 / 2, cy], [cx + d0 / 2, cy]]);
      let k = 0;
      for (let i = 1; i <= steps; i++) {
        const d = d0 + (d1 - d0) * i / steps;
        await touch('touchMove', [[cx - d / 2, cy], [cx + d / 2, cy]]);
        await s.page.waitForTimeout(16);
        if (every && i % every === 0) await shot(s, name + '_' + String(k++).padStart(2, '0'));
      }
      await touch('touchEnd', []);
      for (let t = 0; t < 4; t++) { await s.page.waitForTimeout(250); await shot(s, name + '_' + String(k++).padStart(2, '0')); }
    };
    const c = await s.page.evaluate(() => { const v = G.debug.view, g = G.debug.game, t = town(g); v.cam.x = t % g.W + 0.5; v.cam.y = ((t / g.W) | 0) + 0.5; v.clampCam(); return t; });
    void c;
    await shot(s, 'h_handy_raus'); await stats(s, 'Handy raus');
    for (let r = 0; r < 3; r++) { await pinch('i_handy_rein' + r, 4, 20, 5); await stats(s, 'Handy Zwei-Finger rein ' + r); }
    for (let r = 0; r < 2; r++) { await pinch('j_handy_raus' + r, 0.25, 12, 4); await stats(s, 'Handy Zwei-Finger raus ' + r); }
    for (let r = 0; r < 3; r++) { await pinch('k_handy_hinher' + r + 'a', 2.5, 8, 0); await pinch('k_handy_hinher' + r + 'b', 0.4, 8, 0); }
    await stats(s, 'Handy hin und her');
    if (s.errs.length) console.log('FEHLER', s.errs.slice(0, 3));
    await s.ctx.close();
  }
  await browser.close();
  console.log('Bilder in', DIR);
})().catch((e) => { console.error(e); process.exit(1); });
