// Screenshots of the pixel version (plan «Songs of Conquest», doku/pixel-auftrag.md): a scene of
// «Änderungen» or a game on the Earth, far, middle and near, always town and land together.
//   node test/pixshot.js szene <n> <ordner> [x,y] [zz,zz,zz]     e.g. szene 163 docs/assets/nachher
//   node test/pixshot.js erde <ordner> [zz,zz,zz]      (zz: OpenFront's zoom, or z60: cam.z itself)
//        PHASE=start (right after the start) or spaet (3 minutes, towns)
// HTML=build/pixel.html (default), W=1280 H=760 DPR=1, Q='&gl=0' for the 2D fallback. Writes
// <ordner>/<what>_weit.png, _mittel.png, _nah.png and prints the time per frame at each zoom.
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const HTML = path.resolve(process.env.HTML || path.join(__dirname, '..', 'build', 'pixel.html'));
const [what, a1, a2, a3, a4] = process.argv.slice(2);
const W = +(process.env.W || 1280), H = +(process.env.H || 760), DPR = +(process.env.DPR || 1);
const NAMES = (process.env.NAMES || 'weit,mittel,nah').split(',');
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  let dir, tag, at = null, zooms;
  if (what === 'szene') {
    dir = a2; tag = 'szene' + a1; at = a3 ? a3.split(',').map(Number) : null; zooms = a4 ? a4.split(',').map((v) => v[0] === 'z' ? v : +v) : null;
    await page.goto('file://' + HTML + '?worker=0' + (process.env.Q || ''));
    await page.waitForTimeout(800);
    // STUFE=0..4: a scene that grows a town holds it at that picture (G.neuStufe, scene 166)
    await page.evaluate(([n, st]) => { if (st !== '') G.neuStufe = +st; G.Neuheiten.start(n); }, [+a1, process.env.STUFE || '']);
    await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
    await page.waitForTimeout(process.env.STUFE ? 8000 : 1500);
    // the scene's own camera tour stops when the camera is moved by hand
    await page.evaluate((hide) => {
      const v = G.debug.view, b = document.getElementById('nwBar');
      if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
      if (b && hide) b.style.display = 'none';   // HIDE=1: without the bar of the scene
    }, !!process.env.HIDE);
  } else {
    dir = a1; tag = 'erde'; zooms = a2 ? a2.split(',').map((v) => v[0] === 'z' ? v : +v) : null;
    await page.goto('file://' + HTML + '?worker=0&karte=erde' + (process.env.Q || ''));
    await page.waitForTimeout(800);
    await page.evaluate(() => { let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });   // (round 8: the game's seed fixed, the same game every run)
    await page.click('#fStart');
    if (process.env.PHASE === 'spaet') await page.evaluate(() => { window.__byTicks = true; });
    await page.waitForFunction(() => {
      const g = G.debug.game;
      if (!g || g.players.length <= 5) return false;
      if (window.__byTicks && !window.__held) { const m = document.getElementById('modal'); if (m) m.style.display = 'none'; document.getElementById('bPause').click(); window.__held = true; }   // (round 8: paused at once, «spaet» by ticks)
      return true;
    }, null, { timeout: 300000, polling: 'raf' });
    if (process.env.PHASE === 'spaet') await page.evaluate(() => { const g = G.debug.game; while (g.ticks < 8) g.tick(); });   // (the start point always at the same tick)
    await page.evaluate(() => {
      const g = G.debug.game, W = g.W;
      // the Alps: Lombardy, Po and the snow of the Alps, coast of Liguria
      const x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W);
      let best = -1;
      for (let y = 600; y < 900 && best < 0; y++) { const t = y * W + x0; if (g.canSpawnAt(t)) best = t; }
      G.debug.act({ k: 'spawn', t: best }); window.__spawn = best;   // (round 8: the towns of «spaet» around it, the same every run)
    });
    if (process.env.PHASE === 'spaet') await page.evaluate(() => { const g = G.debug.game; while (g.phase !== 'play') g.tick(); });
    await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 120000 });
    // PHASE=start: right after the start point is chosen (nothing built); PHASE=spaet: about 3
    // minutes of play (4 × speed) with several towns (round 4)
    // round 8: «spaet» by ticks, not by the clock (as test/pixfehler.js): paused, the game run on to a
    // fixed tick, so every run shows the same routes and towns
    const tickTo = (n) => page.evaluate((n) => { const g = G.debug.game; while (g.ticks < g.playStart + n) g.tick(); }, n);
    if (process.env.PHASE === 'spaet') { await page.evaluate(() => { const m = document.getElementById('modal'); if (m) m.style.display = 'none'; }); await tickTo(60); }
    else await page.waitForTimeout(process.env.PHASE === 'start' ? 300 : 6000);
    if (process.env.PHASE === 'spaet') process.env.BAUTEN = '1';
    // BAUTEN=1: a few buildings of the player around the start, so town and land are seen together
    if (process.env.STUFEN) await page.evaluate(() => { window.__stufen = true; });
    if (process.env.BAUTEN) await page.evaluate(() => {
      const g = G.debug.game, h = g.human, UT = G.UT, W = g.W;
      let sx = 0, sy = 0, n = 0;
      for (const b of h.border) { sx += b % W; sy += (b / W) | 0; if (++n > 300) break; }
      const cx = window.__spawn !== undefined ? window.__spawn % W : Math.round(sx / n), cy = window.__spawn !== undefined ? (window.__spawn / W) | 0 : Math.round(sy / n);
      const put = (ty, dx, dy, lv) => { const x = cx + dx, y = cy + dy, t = y * W + x; if (!g.map.land[t]) return; for (let ey = -10; ey <= 10; ey++) for (let ex = -10; ex <= 10; ex++) { const q = (y + ey) * W + x + ex; if (ex * ex + ey * ey <= 100 && g.map.land[q] && g.owner[q] !== h.id) g.conquer(h, q); } g.levelPlace(h, ty, x, y, lv); };   // (round 10: the land round it the player's, as in a game: a town never reaches over its border)
      if (window.__stufen) { [1, 3, 5, 7, 9, 30].forEach((lv, i) => put(UT.CITY, -40 + i * 16, -28, lv)); window.__stufenAt = [cx, cy - 28]; }   // STUFEN=1 (round 10): a town at each picture stage, in a row
      else { put(UT.CITY, 0, 0, 40); put(UT.CITY, 16, 2, 7); put(UT.FACTORY, -15, 4, 5); put(UT.CITY, 2, 16, 15); put(UT.SAM, -14, -12, 6); }
    });
    if (process.env.PHASE === 'spaet') {
      await tickTo(1860);   // (about 45 s at four times the speed)
      await page.evaluate(() => { document.getElementById('bPause').click(); const b = document.getElementById('spawnBar'); if (b) b.hidden = true; });   // on again, so the bar and the clock show the game
      await page.waitForTimeout(1500);
    }
  }
  fs.mkdirSync(dir, { recursive: true });
  const def = await page.evaluate(([at]) => {
    const g = G.debug.game, h = g.human, S = g.S || 1;
    let x, y;
    if (at) { x = at[0]; y = at[1]; }
    else if (window.__stufenAt) { x = window.__stufenAt[0]; y = window.__stufenAt[1]; }
    else {
      const c = h.units.find((u) => u.type === G.UT.CITY) || h.units[0];
      if (c) { x = c.x; y = c.y; } else { x = h.x0 !== undefined ? (h.x0 + h.x1) / 2 : g.W / 2; y = h.y0 !== undefined ? (h.y0 + h.y1) / 2 : g.H / 2; }
    }
    return { x: x, y: y, S: S };
  }, [at]);
  // (round 14: «nah 8» was snapped back to the middle stage by clampCam, «mittel» and «nah» the same
  // picture: near is cam.z 60 itself, a value with a leading «z» (z60) is cam.z, not OpenFront's zoom)
  const zz = zooms || [1.5, 3, 'z60'];
  for (let i = 0; i < zz.length; i++) {
    const cz = String(zz[i])[0] === 'z' ? +String(zz[i]).slice(1) : zz[i] / def.S;
    await page.evaluate(([x, y, z]) => { const v = G.debug.view; v.fly = null; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = z; v.clampCam(); }, [def.x, def.y, cz]);
    // let tiles and pictures finish (budgeted per frame)
    await page.waitForTimeout(+(process.env.WAIT || 2500));
    const ms = await page.evaluate(() => new Promise((res) => {
      const v = G.debug.view, t = [];
      let n = 0;
      const step = () => { const t0 = performance.now(); v.draw(0, performance.now()); t.push(performance.now() - t0); if (++n < 20) requestAnimationFrame(step); else { t.sort((a, b) => a - b); res(t[10]); } };
      requestAnimationFrame(step);
    }));
    const name = NAMES[i] || ('z' + zz[i]);
    await page.screenshot({ path: path.join(dir, tag + '_' + name + '.png') });
    const mem = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0) + ' MB, Kacheln ' + (G.PixWorld ? G.PixWorld.stats.tiles + ' / ' + Math.round(G.PixWorld.stats.bytes / 1048576) + ' MB' : '-'));
    console.log(tag, name, 'zz', zz[i], 'Bild', ms.toFixed(1), 'ms', mem);
  }
  if (errors.length) console.log('Fehler:', errors.slice(0, 5));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
