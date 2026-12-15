// Pixel version (plan 2, step 4): the start of a game on the Earth, as a player sees it. From the click on
// «Start»: when the map is there (loading screen gone, choice of the start point), then, WAHL ms later, the
// start point at home; at once a zoom with the wheel to the middle stage and on to the near stage. Reports
// the ms until each is sharp (as test/zoomladen.js), the frames over 50 ms, and the memory (page heap,
// tiles). The first zoom after the start was the slowest (the workers still cold).
//   python3 tools/build.py && node test/startladen.js [html=build/pixel.html] [cpu=1]
//   HANDY=1: a phone's screen and thrifty settings; WAHL=ms the time to choose (2000), NACH=ms from the start
//   point to the zoom (1000)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')), CPU = +(process.argv[3] || 1), HANDY = !!process.env.HANDY, WAHL = +(process.env.WAHL || 2000), NACH = +(process.env.NACH || 1000);
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const ctx = await browser.newContext(HANDY ? { viewport: { width: 440, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 760 } });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
  await page.goto('file://' + HTML + '?worker=0&karte=erde' + (HANDY ? '&spar=kgl' : '') + (process.env.Q || ''));
  await page.waitForTimeout(800);
  if (CPU > 1) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.evaluate(() => {
    let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; };
    // every frame: the longest gap, and when the loading screen (#lade) was seen and went
    const L = window.__lade = { t0: performance.now(), shown: -1, gone: -1, seen: false, gaps: [], last: performance.now(), pct: [] };
    const fr = (now) => {
      L.gaps.push(now - L.last); L.last = now;
      const el = document.getElementById('lade'), on = !!el && !el.hidden;
      if (on && !L.seen) { L.seen = true; L.shown = now - L.t0; }
      if (on) { const b = el.querySelector('[data-pct]'); if (b) L.pct.push(+b.dataset.pct); }
      if (L.seen && !on && L.gone < 0) L.gone = now - L.t0;
      requestAnimationFrame(fr);
    };
    requestAnimationFrame(fr);
    L.t0 = performance.now();
  });
  await page.click('#fStart');
  await page.waitForFunction(() => { const g = G.debug.game, h = document.getElementById('hud'); return g && g.players.length > 5 && h && !h.hidden && !(document.getElementById('lade') && !document.getElementById('lade').hidden); }, null, { timeout: 300000, polling: 'raf' });
  const tMap = await page.evaluate(() => Math.round(performance.now() - window.__lade.t0));
  await page.waitForTimeout(WAHL);
  const r = await page.evaluate(async ({ HANDY, NACH }) => {
    const g = G.debug.game, W = g.W, x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W), PW = G.PixWorld, v = G.debug.view, c = v.cam, cv = v.cv, dpr = v.dpr, rc = cv.getBoundingClientRect();
    let best = -1;
    for (let y = Math.round(g.H * 0.2); y < g.H * 0.5 && best < 0; y++) { const t = y * W + x0; if (g.canSpawnAt(t)) best = t; }
    PW.log = [];
    G.debug.act({ k: 'spawn', t: best });
    while (g.phase !== 'play') g.tick();
    const wait = (ms) => new Promise((f) => setTimeout(f, ms)), K = PW.K(g), mid = K / 2 / dpr, near = K / dpr;
    const mx = Math.round(v.cw * 0.5), my = Math.round(v.ch * 0.45), wx = best % W, wy = (best / W) | 0;
    await wait(NACH);   // (the player sees the own land appear, then zooms)
    const ev = (t, o) => cv.dispatchEvent(new (t === 'wheel' ? WheelEvent : PointerEvent)(t, Object.assign({ clientX: rc.left + mx, clientY: rc.top + my, bubbles: true, cancelable: true, pointerType: 'mouse' }, o)));
    v.fly = null; v.zoomStop(); c.z = Math.min(c.z, mid / 3); c.zw = undefined; c.x = wx - (mx - v.cw / 2) / c.z; c.y = wy - (my - v.ch / 2) / c.z; v.clampCam();
    if (!HANDY) ev('pointermove', {});
    await wait(100);
    const go = async (z) => {
      if (HANDY) {
        v.zoomFree(true); const z0 = c.z, n = 18;
        for (let i = 1; i <= n; i++) { v.zoomTo(wx, wy, mx, my, z0 * Math.pow(z / z0, i / n)); await wait(16); }
        v.zoomFree(false, mx, my); return performance.now();
      }
      let k = 0; while ((c.zt || c.z) < z * 0.97 && k++ < 14) { ev('wheel', { deltaY: -100, deltaMode: 0 }); await wait(90); }
      return performance.now();
    };
    const out = [], L = window.__lade;
    for (const [nm, z, lv] of [['mittel', mid, 1], ['nah', near, 0]]) {
      const g0 = L.gaps.length, j0 = PW.stats.jobs, t0 = await go(z);
      let sharp = -1;
      while (performance.now() - t0 < 15000) {
        await wait(16); const s = PW.stats;
        if (s.lv === lv && s.fl === lv && s.drawn === s.inv && s.noOv === 0 && !s.mix) { sharp = performance.now() - t0; break; }
      }
      const G2 = L.gaps.slice(g0).sort((a, b) => a - b);
      out.push({ nm, sharp: Math.round(sharp), jobs: PW.stats.jobs - j0, max: Math.round(G2[G2.length - 1] || 0), over50: G2.filter((x) => x > 50).length });
      await wait(800);
    }
    const jl = {}; for (const e of PW.log) { const k = e[1] + e[2]; const o = jl[k] || (jl[k] = { n: 0, ms: 0 }); o.n++; o.ms += e[5]; }
    for (const k in jl) jl[k] = jl[k].n + ' × ' + Math.round(jl[k].ms / jl[k].n) + ' ms';
    const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1;
    return { out, jl, mem, tiles: Math.round(PW.stats.bytes / 1048576), lade: { shown: Math.round(L.shown), gone: Math.round(L.gone), seen: L.seen, pct: L.pct.filter((p, i, a) => i === 0 || p !== a[i - 1]).slice(0, 30) } };
  }, { HANDY, NACH });
  console.log('Karte da nach', tMap, 'ms', r.lade.seen ? '| Ladebild ' + r.lade.shown + ' bis ' + r.lade.gone + ' ms, Fortschritt ' + r.lade.pct.join(' ') : '| kein Ladebild');
  for (const o of r.out) console.log('erstes Zoomen', o.nm.padEnd(7), 'scharf nach', o.sharp, 'ms | Kacheln', o.jobs, '| Bild über 50 ms:', o.over50, ', längstes', o.max, 'ms');
  console.log('Kacheln nach dem Start (Stufe, t ganz / p Teil):', JSON.stringify(r.jl));
  console.log('Speicher: Seite', r.mem, 'MB, Kacheln', r.tiles, 'MB');
  await browser.close();
  if (errs.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
