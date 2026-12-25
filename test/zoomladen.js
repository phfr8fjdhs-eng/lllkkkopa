// Zooming in with the wheel on the pixel page, as a player does: far, a pause, a few clicks to the middle
// stage, a pause, clicks to the near stage, all round a point beside the middle of the view. Per frame:
// what stands on the screen (stage shown, PW.stats.fl; tiles drawn of those in view; how far each has
// faded in). Reports for each stop: ms from the last click until the whole view is sharp, with the
// countries on it; frames in which the view was patchy (some tiles sharp, others not, or
// fading on their own); frames with the plain map under a near stage; gaps between frames; the tile cache.
//   python3 tools/build.py && node test/zoomladen.js [html=build/pixel.html] [cpu=1]     HANDY=1: a phone's
//   screen and thrifty settings, zoomed with two fingers by View.zoomFree / zoomTo; WARTE=ms the pause before (1500);
//   BILD=folder: pictures; PIXGL=0 without the graphics card
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')), CPU = +(process.argv[3] || 1), HANDY = !!process.env.HANDY, WARTE = +(process.env.WARTE || 1500), BILD = process.env.BILD;
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext(HANDY ? { viewport: { width: 440, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 760 } });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
  await page.goto('file://' + HTML + '?worker=0&karte=erde' + (HANDY ? '&spar=kgl' : '') + (process.env.PIXGL === '0' ? '&pixgl=0' : '') + (process.env.Q || ''));
  await page.waitForTimeout(800);
  await page.evaluate(() => { let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });
  await page.click('#fStart');
  await page.waitForFunction(() => { const g = G.debug.game; return g && g.players.length > 5; }, null, { timeout: 300000 });
  const at = await page.evaluate(() => {
    const g = G.debug.game, W = g.W, x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W);
    if (g.phase !== 'play') while (g.ticks < 8) g.tick();
    let best = -1;
    for (let y = Math.round(g.H * 0.2); y < g.H * 0.5 && best < 0; y++) { const t = y * W + x0; if (g.canSpawnAt(t)) best = t; }
    G.debug.act({ k: 'spawn', t: best });
    while (g.phase !== 'play') g.tick();
    for (let i = 0; i < 600; i++) g.tick();
    const m = document.getElementById('modal'); if (m) m.style.display = 'none';
    G.ui.setPaused(true);
    return [best % W, (best / W) | 0];
  });
  if (CPU > 1) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: CPU });
  // two places: at home, and one far from it, where nothing was made ahead
  for (const [name, dx, dy] of [['daheim', 0, 0], ['fern', -0.22, 0.03]]) {
    const r = await page.evaluate(async ({ at, dx, dy, HANDY, WARTE }) => {
      const v = G.debug.view, g = G.debug.game, PW = G.PixWorld, c = v.cam, cv = v.cv, K = PW.K(g), dpr = v.dpr, rc = cv.getBoundingClientRect();
      const wait = (ms) => new Promise((f) => setTimeout(f, ms)), mid = K / 2 / dpr, near = K / dpr * (G.PIX_STYLE.nearAt || 1);   // (24.12.2026: the near stage begins later)
      const mx = Math.round(v.cw * 0.68), my = Math.round(v.ch * 0.36);
      const wx = at[0] + dx * g.W, wy = at[1] + dy * g.H;
      v.fly = null; v.zoomStop(); c.z = mid / 3; c.zw = undefined; c.x = wx - (mx - v.cw / 2) / c.z; c.y = wy - (my - v.ch / 2) / c.z; v.clampCam();
      const ev = (t, o) => cv.dispatchEvent(new (t === 'wheel' ? WheelEvent : PointerEvent)(t, Object.assign({ clientX: rc.left + mx, clientY: rc.top + my, bubbles: true, cancelable: true, pointerType: 'mouse' }, o)));
      if (!HANDY) { ev('pointermove', {}); }
      await wait(WARTE);
      const log = []; let on = true, last = performance.now();
      const fr = (now) => {
        const s = PW.stats;
        log.push({ t: performance.now(), gap: now - last, lv: s.lv, fl: s.fl, d: s.drawn, inv: s.inv, no: s.noOv, mix: s.mix, den: s.denied }); last = now;
        if (on) requestAnimationFrame(fr);
      };
      requestAnimationFrame(fr);
      const go = async (z) => {   // zoom to z as the hand does; returns the time of the last click
        if (HANDY) {
          v.zoomFree(true); const z0 = c.z, n = 18;
          const p = () => { if (v.pointAt) v.pointAt(mx, my); };
          for (let i = 1; i <= n; i++) { p(); v.zoomTo(wx, wy, mx, my, z0 * Math.pow(z / z0, i / n)); await wait(16); }
          v.zoomFree(false, mx, my); if (v.pointAt) v.pointAt(-1, -1); return performance.now();
        }
        let k = 0; while ((c.zt || c.z) < z * 0.97 && k++ < 12) { ev('wheel', { deltaY: -100, deltaMode: 0 }); await wait(90); }
        return performance.now();
      };
      const out = [];
      for (const [nm, z, lv] of [['mittel', mid, 1], ['nah', near, 0]]) {
        const i0 = log.length, j0 = PW.stats.jobs, t0 = await go(z);
        let sharp = -1;
        while (performance.now() - t0 < 12000) {
          await wait(16); const s = PW.stats;
          if (s.lv === lv && s.fl === lv && s.drawn === s.inv && s.noOv === 0 && !s.mix) { sharp = performance.now() - t0; break; }
        }
        await wait(400);
        const L = log.slice(i0), G2 = L.map((e) => e.gap).sort((a, b) => a - b);
        const patch = L.filter((e) => e.lv < 2 && e.fl >= 0 && (e.d < e.inv && e.fl === e.lv || e.mix));
        const ms = (a) => Math.round(a.reduce((s, e) => s + Math.min(e.gap, 500), 0));
        out.push({ nm, sharp: Math.round(sharp), patch: patch.length, patchMs: ms(patch), ov: ms(L.filter((e) => e.fl === e.lv && e.lv < 2 && e.no > 0)), plain: ms(L.filter((e) => e.lv < 2 && e.fl < 0)), n: L.length, med: Math.round(G2[G2.length >> 1]), p95: Math.round(G2[Math.floor(G2.length * 0.95)]), max: Math.round(G2[G2.length - 1]), jobs: PW.stats.jobs - j0, MB: Math.round(PW.stats.bytes / 1048576), inv: PW.stats.inv, den: L[L.length - 1].den - L[0].den });
        await wait(WARTE);
      }
      on = false;
      return out;
    }, { at, dx, dy, HANDY, WARTE });
    for (const o of r) console.log(name.padEnd(7), o.nm.padEnd(7), 'scharf nach', o.sharp, 'ms | fleckig', o.patchMs, 'ms (' + o.patch + ' Bilder) | ohne Länder/Nebel', o.ov, 'ms | einfache Karte', o.plain, 'ms | Abstand', o.med + '/' + o.p95 + '/' + o.max, '| Kacheln', o.jobs, 'im Bild', o.inv, '|', o.MB, 'MB, abgelehnt', o.den);
    if (BILD) { fs.mkdirSync(BILD, { recursive: true }); await page.screenshot({ path: path.join(BILD, name + '.png') }); }
  }
  await browser.close();
  if (errs.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
