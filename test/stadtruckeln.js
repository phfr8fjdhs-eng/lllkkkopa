// Runde «Stadt-Typen» (doku/leistung.md): Ruckeln beim Platzieren und Ausbauen einer Stadt in der
// Pixel-Version. Auf der Erde (Mitteleuropa) wird das Spiel angehalten, die Kamera steht über einem
// freien Platz im eigenen Land; dann wird dort eine Stadt gesetzt und Stufe für Stufe ausgebaut
// (Bildstufe 0 bis 5). Nach jeder Handlung 150 Bilder: Abstand zwischen den Bildern, Bilder über 33 ms.
//   python3 tools/build.py && node test/stadtruckeln.js [cpu=1] [zoom=weit|mittel|spiel|nah]
// HTML=… eine andere Seite (vorher und nachher). Zeiten nie messen, während andere Browser-Tests laufen.
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const CPU = +(process.argv[2] || 1), ZN = process.argv[3] || 'spiel';
const ZZ = { weit: 3, mittel: 6, spiel: 12, nah: 60 }[ZN] || 12;
const HTML = path.resolve(process.env.HTML || path.join(__dirname, '..', 'build', 'pixel.html'));
const NF = +(process.env.BILDER || 150);
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-precise-memory-info'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await page.goto('file://' + HTML + '?worker=0&karte=erde' + (process.env.Q || ''));
  await page.waitForTimeout(800);
  await page.evaluate(() => { let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 600000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const g = G.debug.game, W = g.W, x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W);
    for (let y = 600; y < 900; y++) { const t = y * W + x0; if (g.canSpawnAt(t)) { G.debug.act({ k: 'spawn', t: t }); window.__spawn = t; break; } }
  });
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 300000 });
  // paused: only the view runs; a free place 12 tiles from the start, its land the player's
  const at = await page.evaluate(() => {
    const m = document.getElementById('modal'); if (m) m.style.display = 'none';
    document.getElementById('bPause').click();
    const g = G.debug.game, h = g.human, W = g.W, s = window.__spawn, sx = s % W, sy = (s / W) | 0;
    h.gold = 1e12;
    for (let r = 10; r < 60; r += 2) for (let a = 0; a < 6.283; a += 0.3) {
      const x = Math.round(sx + Math.cos(a) * r), y = Math.round(sy + Math.sin(a) * r), t = y * W + x;
      if (!g.map.land[t] || g.structNear(t, g.R.structDist * 2)) continue;
      let ok = true;
      for (let ey = -14; ey <= 14 && ok; ey++) for (let ex = -14; ex <= 14; ex++) if (ex * ex + ey * ey <= 196 && !g.map.land[(y + ey) * W + x + ex]) { ok = false; break; }
      if (!ok) continue;
      for (let ey = -16; ey <= 16; ey++) for (let ex = -16; ex <= 16; ex++) { const q = (y + ey) * W + x + ex; if (ex * ex + ey * ey <= 256 && g.map.land[q] && g.owner[q] !== h.id) g.conquer(h, q); }
      return [x, y];
    }
    return null;
  });
  if (!at) throw new Error('kein Platz');
  // camera there, wait until the view is sharp
  await page.evaluate(([x, y, zz]) => new Promise((done) => {
    const v = G.debug.view, g = G.debug.game, t0 = performance.now();
    v.fly = null; v.cam.x = x; v.cam.y = y; v.cam.z = zz; v.clampCam();
    const loop = () => { if ((G.PixWorld.sharp(v, g) && !G.PixWorld.queue.length) || performance.now() - t0 > 30000) { setTimeout(done, 1500); return; } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }), [at[0], at[1], ZZ]);
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.waitForTimeout(1000);
  // n frames after an action: gaps between frames
  const measure = (what) => page.evaluate(([what, x, y, NF]) => new Promise((done) => {
    const g = G.debug.game, h = g.human, W = g.W, t = y * W + x;
    const gaps = [], draws = [], v = G.debug.view, orig = v.draw, j0 = G.PixWorld.stats.jobs;
    v.draw = function () { const t0 = performance.now(); const r = orig.apply(this, arguments); draws.push(performance.now() - t0); return r; };
    const PA = G.PixArt, oc = PA.city, pics = [];   // the time of building a town's picture (one per stage and type)
    PA.city = function () { const t0 = performance.now(); const r = oc.apply(this, arguments); pics.push(performance.now() - t0); return r; };
    let last = 0, k = 0;
    const act = () => {
      if (what === 'ruhe') return;
      if (what === 'setzen') { g.levelPlace(h, G.UT.CITY, x, y, 1); return; }
      const u = g.structAt.get(t), want = +what.slice(5);
      while (u && u.level < want && g.upgrade(h, u));
    };
    const loop = (now) => {
      if (last) gaps.push(now - last);
      last = now;
      if (k === 1) act();
      if (++k > NF) { v.draw = orig; PA.city = oc; done({ gaps: gaps, draws: draws, jobs: G.PixWorld.stats.jobs - j0, pics: pics }); return; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }), [what, at[0], at[1], NF]);
  const rows = [];
  const all = { n: 0, over: 0, max: 0 };
  for (const what of ['ruhe', 'setzen', 'stufe3', 'stufe5', 'stufe7', 'stufe9', 'stufe30']) {
    const m = await measure(what), gaps = m.gaps.slice(1), dr = m.draws.slice().sort((a, b) => a - b);
    const s = gaps.slice().sort((a, b) => a - b), over = gaps.filter((v) => v > 33.4).length, mx = s[s.length - 1];
    rows.push(what.padEnd(8) + ' Bilder ' + gaps.length + ', über 33 ms ' + String(over).padStart(3) + ', Median ' + s[s.length >> 1].toFixed(1) + ' ms, P95 ' + s[Math.floor(s.length * 0.95)].toFixed(1) + ' ms, grösstes ' + mx.toFixed(1) + ' ms; View.draw P95 ' + (dr[Math.floor(dr.length * 0.95)] || 0).toFixed(1) + ' grösstes ' + (dr[dr.length - 1] || 0).toFixed(1) + ' ms; Kacheln gebaut ' + m.jobs + (m.pics.length ? '; Stadtbild ' + m.pics.map((t) => t.toFixed(0)).join('+') + ' ms' : ''));
    if (process.env.BILD) await page.screenshot({ path: process.env.BILD + '_' + what + '.png' });
    if (what !== 'ruhe') { all.n += gaps.length; all.over += over; all.max = Math.max(all.max, mx); }
    if (process.env.V) console.log(what, await page.evaluate(([x, y]) => { const g = G.debug.game, u = g.structAt.get(y * g.W + x); return u ? [u.level, u.built, G.pixStage(u), g.human.gold, u.owner === g.human] : null; }, at));
    await page.waitForTimeout(500);
  }
  console.log(path.basename(HTML) + ', Erde, CPU ' + CPU + '×, Zoom ' + ZN + ' (' + ZZ + '), Stadt bei ' + at.join(','));
  for (const r of rows) console.log('  ' + r);
  console.log('  Summe nach Handlungen: ' + all.over + ' von ' + all.n + ' Bildern über 33 ms, grösstes ' + all.max.toFixed(1) + ' ms');
  if (errors.length) console.log('Fehler', errors.slice(0, 3));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
