// Round 10 (doku/pixel-auftrag.md, «So arbeitest du»): memory and zooming of the pixel version on the
// Earth, the same game as test/pixshot.js «spaet» (fixed seed, about 3 minutes by ticks, the player's
// towns round the Alps). Measures the page's heap after a garbage collection zoomed out and zoomed in,
// the landscape's tile cache, and the time per frame while zooming from far to the game zoom and back
// (View.draw per frame and the gap between frames; paused, so only the drawing counts).
//   python3 tools/build.py && node test/speicher.js [cpu=1] [html=build/pixel.html]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const CPU = +(process.argv[2] || 1), HTML = path.resolve(process.argv[3] || path.join(__dirname, '..', 'build', 'pixel.html'));
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  await page.goto('file://' + HTML + '?worker=0&karte=erde' + (process.env.Q || ''));   // Q='&pixgl=0' and the like
  await page.waitForTimeout(800);
  await page.evaluate(() => { let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });
  await page.click('#fStart');
  await page.evaluate(() => { window.__byTicks = true; });
  await page.waitForFunction(() => {
    const g = G.debug.game;
    if (!g || g.players.length <= 5) return false;
    if (!window.__held) { const m = document.getElementById('modal'); if (m) m.style.display = 'none'; document.getElementById('bPause').click(); window.__held = true; }
    return true;
  }, null, { timeout: 300000, polling: 'raf' });
  await page.evaluate(() => {
    const g = G.debug.game, W = g.W;
    while (g.ticks < 8) g.tick();
    const x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W);
    let best = -1;
    for (let y = 600; y < 900 && best < 0; y++) { const t = y * W + x0; if (g.canSpawnAt(t)) best = t; }
    G.debug.act({ k: 'spawn', t: best }); window.__spawn = best;
    while (g.phase !== 'play') g.tick();
  });
  const tickTo = (n) => page.evaluate((n) => { const g = G.debug.game; while (g.ticks < g.playStart + n) g.tick(); }, n);
  await page.evaluate(() => { const m = document.getElementById('modal'); if (m) m.style.display = 'none'; });
  await tickTo(60);
  await page.evaluate(() => {
    const g = G.debug.game, h = g.human, UT = G.UT, W = g.W, cx = window.__spawn % W, cy = (window.__spawn / W) | 0;
    const put = (ty, dx, dy, lv) => { const x = cx + dx, y = cy + dy, t = y * W + x; if (!g.map.land[t]) return; for (let ey = -10; ey <= 10; ey++) for (let ex = -10; ex <= 10; ex++) { const q = (y + ey) * W + x + ex; if (ex * ex + ey * ey <= 100 && g.map.land[q] && g.owner[q] !== h.id) g.conquer(h, q); } g.levelPlace(h, ty, x, y, lv); };   // (round 10: the land round it the player's, as in a game: a town never reaches over its border)
    put(UT.CITY, 0, 0, 40); put(UT.CITY, 16, 2, 7); put(UT.FACTORY, -15, 4, 5); put(UT.CITY, 2, 16, 15); put(UT.SAM, -14, -12, 6);
  });
  await tickTo(1860);
  const at = await page.evaluate(() => { const g = G.debug.game; return [window.__spawn % g.W, (window.__spawn / g.W) | 0, g.S || 1]; });
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const cam = (z) => page.evaluate(([x, y, z]) => { const v = G.debug.view; v.fly = null; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = z; v.clampCam(); }, [at[0], at[1], z / at[2]]);
  // (round 10: three collections a little apart, one left about 2 MB behind now and then)
  const heap = async () => { for (let i = 0; i < 3; i++) { await page.evaluate(() => { if (window.gc) window.gc(); }); await page.waitForTimeout(300); } return heap1(); };
  const heap1 = () => page.evaluate(() => { if (window.gc) window.gc(); const s = G.PixWorld ? G.PixWorld.stats : null; return { heap: Math.round(performance.memory.usedJSHeapSize / 1048576), tiles: s ? s.tiles : 0, tileMB: s ? Math.round(s.bytes / 1048576) : 0, jobs: s ? s.jobs : 0 }; });
  const out = {};
  for (const [name, z] of [['weit', 1.5], ['mittel', 3], ['nah', 8], ['spiel', 16]]) {
    await cam(z);
    await page.waitForTimeout(4000);
    out[name] = await heap();
  }
  if (process.env.PROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  // the sweep: 60 frames from 1.5 to 16 (by the logarithm) and 60 back, one step per frame, three times
  const sweep = { dr: [], gap: [] };
  for (let rep = 0; rep < 3; rep++) {   // three times (the gaps vary much from run to run)
  const sw = await page.evaluate(([x, y, S]) => new Promise((done) => {
    const v = G.debug.view, N = 60, z0 = 1.5, z1 = 16, dr = [], gap = [];
    let k = 0, last = performance.now();
    const step = (now) => {
      gap.push(now - last); last = now;
      const f = k < N ? k / (N - 1) : 1 - (k - N) / (N - 1), z = z0 * Math.pow(z1 / z0, f);
      v.fly = null; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = z / S; v.clampCam();
      const t0 = performance.now(); v.draw(0, performance.now()); dr.push(performance.now() - t0);
      if (++k < 2 * N) requestAnimationFrame(step); else done({ dr: dr, gap: gap.slice(1) });
    };
    requestAnimationFrame(step);
  }), at);
  sweep.dr.push(...sw.dr); sweep.gap.push(...sw.gap);
  }
  if (process.env.PROF) {
    // PROF=1: where the time of the sweep goes (self time per function, the 25 largest)
    const { profile } = await cdp.send('Profiler.stop'), self = new Map(), dt = profile.timeDeltas, byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n);
    for (let i = 0; i < profile.samples.length; i++) { const n = byId.get(profile.samples[i]), cf = n.callFrame, pn = par.get(n.id), k = (cf.functionName || '(anon)') + ' :' + cf.lineNumber + (cf.url ? '' : ' < ' + (pn ? (pn.callFrame.functionName || '(anon)') + ' :' + pn.callFrame.lineNumber : '-')); self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000); }
    const tot = [...self.values()].reduce((a, b) => a + b, 0);
    console.log('Profil (Eigenzeit, ms, gesamt ' + tot.toFixed(0) + '):');
    for (const [k, v] of [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log('  ' + v.toFixed(0).padStart(6) + '  ' + k);
  }
  const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const f = (v) => v.toFixed(1);
  out.zoom = { bildMedian: f(q(sweep.dr, 0.5)), bild95: f(q(sweep.dr, 0.95)), bildMax: f(q(sweep.dr, 1)), abstandMedian: f(q(sweep.gap, 0.5)), abstand95: f(q(sweep.gap, 0.95)), abstandMax: f(q(sweep.gap, 1)), ueber33ms: sweep.gap.filter((g) => g > 33.4).length };
  out.nachZoom = await heap();
  if (process.env.SNAP) {
    // SNAP=datei (round 12): a heap snapshot after the zoom, for test/heapbrocken.js (the largest pieces)
    const fd = require('fs').openSync(process.env.SNAP, 'w');
    cdp.on('HeapProfiler.addHeapSnapshotChunk', (e) => require('fs').writeSync(fd, e.chunk));
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    require('fs').closeSync(fd);
  }
  for (const k of ['weit', 'mittel', 'nah', 'spiel', 'nachZoom']) console.log(k.padEnd(9), 'Heap', String(out[k].heap).padStart(4), 'MB  Kacheln', out[k].tiles, '/', out[k].tileMB, 'MB, gebaut', out[k].jobs);
  console.log('Zoom (3 × 120 Bilder, CPU ' + CPU + '×): View.draw Median ' + out.zoom.bildMedian + ' ms, 95 % ' + out.zoom.bild95 + ', max ' + out.zoom.bildMax + '; Abstand Median ' + out.zoom.abstandMedian + ' ms, 95 % ' + out.zoom.abstand95 + ', max ' + out.zoom.abstandMax + ', über 33 ms: ' + out.zoom.ueber33ms);
  // (round 13: the graphics card's layer: on, textures loaded, tiles held back a frame by the upload budget)
  const gs = await page.evaluate(() => G.PixWorld && G.PixWorld.glStats ? G.PixWorld.glStats() : null);
  if (gs) console.log('Grafikkarte', gs.on ? 'an' : 'aus', '· hochgeladen', gs.uploads, '(' + (gs.upPx / 1e6).toFixed(1) + ' Mpx) · zurückgehalten', gs.held || 0, '· abgelehnte Kacheln', await page.evaluate(() => G.PixWorld.stats.denied || 0));
  if (errors.length) console.log('Fehler:', errors.slice(0, 5));
  await browser.close();
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
