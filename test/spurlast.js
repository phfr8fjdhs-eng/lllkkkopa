// Cost of the option «Blaue Spur» (round 14, src/06k_spur.js) at its limit: scene 173 with many own
// trains (copies on the page's game, only for the measurement), phone-like (390 × 844, sharpness 2,
// CPU 4 × slower). Prints the time of View.draw per frame without a trail and with A, B (view on), D.
//   python3 tools/build.py && node test/spurlast.js [cpu=4] [züge=60]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const CPU = +(process.argv[2] || 4), NT = +(process.argv[3] || 60);
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const out = [];
  let bad = 0;
  for (const m of ['', 'a', 'b', 'd']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?worker=0' + (m ? '&spur=' + m : ''));
    await page.waitForTimeout(800);
    await page.evaluate(() => G.Neuheiten.start(173));
    await page.waitForFunction(() => G.debug.game && G.debug.game.ticks > 40 && G.debug.game.units.some((u) => u.active && u.type === G.UT.TRAIN), null, { timeout: 90000 });
    await page.evaluate(([NT, m]) => {
      const g = G.debug.game, v = G.debug.view;
      if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
      document.getElementById('bPause').click();
      // copies of the trains on every own track, spread along it
      const own = g.rails.filter((e) => e.a.owner === g.human);
      for (let i = 0; i < NT; i++) {
        const e = own[i % own.length], n = e.path.length, t = g.newUnit(G.UT.TRAIN, g.human, e.path[0]);
        t.edge = e; t.fwd = i % 2 === 0; t.pi = Math.floor((i * 7) % n); t.way = [e]; t.goal = t.fwd ? e.b : e.a; t.len = n;
        g.units.push(t);
      }
      if (m === 'b') G.Spur.show = true;
      v.fly = null; v.cam.x = 22; v.cam.y = 14; v.cam.z = 26; v.clampCam();   // the middle stage: the whole network in the picture
    }, [NT, m]);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await page.waitForTimeout(1500);
    const r = await page.evaluate((m) => new Promise((done) => {
      const v = G.debug.view, t = [];
      let n = 0, sp = 0;
      const step = () => {
        // d: a pulse on each track now and then, as if trains arrived
        if (m === 'd' && n % 10 === 0) { const g = G.debug.game; for (const u of g.units) if (u.active && u.type === G.UT.TRAIN && u.goal && G.Spur.pulsing() < 12) G.Spur.pulseOf(g, u, performance.now()); }
        const t0 = performance.now(); v.draw(0, performance.now()); t.push(performance.now() - t0);
        sp = Math.max(sp, G.Spur.drawn, G.Spur.pulsing());
        if (++n < 120) requestAnimationFrame(step); else { t.sort((a, b) => a - b); done({ mittel: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(2), p95: +t[Math.floor(t.length * 0.95)].toFixed(2), spuren: sp }); }
      };
      requestAnimationFrame(step);
    }), m);
    out.push((m || 'aus') + ' ' + JSON.stringify(r));
    if (errors.length) { bad = 1; out.push('  Fehler ' + errors.slice(0, 3).join(' | ')); }
    await ctx.close();
  }
  console.log('Blaue Spur, CPU x' + CPU + ', ' + NT + ' zusätzliche Züge, Zeit von View.draw in ms:');
  for (const l of out) console.log('  ' + l);
  await browser.close();
  process.exit(bad);
})().catch((e) => { console.error(e); process.exit(1); });
