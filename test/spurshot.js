// Picture of the option «Blaue Spur» (round 14, src/06k_spur.js): the trade routes view near scene 173.
//   node test/spurshot.js [ordner]      (after the build; default docs/assets/spur)
// Writes <ordner>/spur_b.png and prints the time per frame.
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const HTML = path.resolve(process.env.HTML || path.join(__dirname, '..', 'build', 'pixel.html'));
const dir = process.argv[2] || path.join(__dirname, '..', 'docs', 'assets', 'spur');
const W = +(process.env.W || 1280), H = +(process.env.H || 760), DPR = +(process.env.DPR || 1);
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0;
  for (const m of ['b']) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (x) => { if (x.type() === 'error') errors.push(x.text()); });
    await page.goto('file://' + HTML + (process.env.WORKER ? '' : '?worker=0'));   // WORKER=1: the game in its worker, as in a real game
    await page.waitForTimeout(800);
    await page.evaluate(() => G.Neuheiten.start(173));
    await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
    await page.waitForFunction(() => G.debug.game.ticks >= 12, null, { timeout: 60000 });
    await page.waitForTimeout(400);   // (the scene's own camera flight has started: stopped below)
    await page.evaluate(() => { const v = G.debug.view, b = document.getElementById('nwBar'); if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; } if (b) b.style.display = 'none'; });
    // the game at four times the speed for a while, so trains run and routes earn
    await page.keyboard.press('Period'); await page.keyboard.press('Period');
    // z: screen pixels per tile (the scene's map is small, 60 × 36)
    const cam = (x, y, z) => page.evaluate(([x, y, z]) => { const v = G.debug.view; v.fly = null; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = z; v.clampCam(); }, [x, y, z]);
    await page.waitForTimeout(25000);
    await page.keyboard.press('Shift+KeyB');
    await cam(22, 15, 34);
    await page.waitForTimeout(2500);
    const out = await page.evaluate(() => new Promise((res) => {
      const v = G.debug.view, t = [];
      let n = 0;
      const step = () => { const t0 = performance.now(); v.draw(0, performance.now()); t.push(performance.now() - t0); if (++n < 3) requestAnimationFrame(step); else { t.sort((a, b) => a - b); res([t[1]]); } };
      requestAnimationFrame(step);
    }));
    await page.screenshot({ path: path.join(dir, 'spur_' + m + '.png') });
    console.log('spur', m, 'Bild', out[0].toFixed(1), 'ms');
    if (errors.length) { bad = 1; console.log('Fehler:', errors.slice(0, 5)); }
    await ctx.close();
  }
  await browser.close();
  process.exit(bad);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
