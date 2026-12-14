// Zug-Zoom (11.12.2026, on round 16 since 13.12.2026, doku/aenderungen.md): pictures of a train arriving at and leaving the town at
// 20,13 of scene 185 (camera on 21,15), near (cam.z 60) and further out, and a zoom from far to near
// while a train comes in. Checks on the way: near the train stops at the platform (it is still drawn
// once the game took it off or sent it on), further out it is gone into the town within 4 s.
//   node test/zugzoom.js <ordner> [nah|mittel|weit|gif|alle]      (after python3 tools/build.py)
// Writes <ordner>/<stufe>_an_<n>.png (arriving), <stufe>_ab_<n>.png (leaving), zoom_<n>.png (the GIF's frames).
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const HTML = path.resolve(process.env.HTML || path.join(__dirname, '..', 'build', 'pixel.html'));
const dir = process.argv[2] || 'zugzoom', what = process.argv[3] || 'alle', SCENE = +(process.env.SZENE || 185);
const W = 1280, H = 760, DPR = +(process.env.DPR || 1);
const STAGES = { nah: 60, mittel: 15, weit: 15 };
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  let bad = 0;
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('file://' + HTML + '?worker=0');
    await page.waitForTimeout(800);
    await page.evaluate((n) => G.Neuheiten.start(n), SCENE);
    await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
    await page.waitForTimeout(1200);
    await page.evaluate(() => { const v = G.debug.view, b = document.getElementById('nwBar'); if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; } if (b) b.style.display = 'none'; v.fly = null; });
    return page;
  };
  const cam = (page, x, y, z) => page.evaluate(([x, y, z]) => { const v = G.debug.view; v.fly = null; v.cam.x = x; v.cam.y = y; v.cam.z = z; v.cam.zw = undefined; v.clampCam(); }, [x, y, z]);
  // a train of the player on a route of the town at 20,13 going towards (to = 'an') or away from (to = 'ab') the town
  const waitTrain = (page, to, near) => page.waitForFunction(([to, near]) => {
    const g = G.debug.game;
    for (const u of g.units) {
      if (!u.active || u.type !== G.UT.TRAIN) continue;
      const e = u.edge, n = e.path.length, town = e.a.x === 20 && e.a.y === 13 ? 'a' : e.b.x === 20 && e.b.y === 13 ? 'b' : '';
      if (!town) continue;
      const toTown = town === 'a' ? !u.fwd : u.fwd, left = town === 'a' ? u.pi : n - 1 - u.pi;
      if (to === 'an' && toTown && left <= near) { window.__zug = u.id; return true; }
      if (to === 'ab' && !toTown && n - 1 - left <= near) { window.__zug = u.id; return true; }
    }
    return false;
  }, [to, near], { timeout: 120000, polling: 'raf' });
  const shots = async (page, tag, n, every) => {
    for (let i = 0; i < n; i++) {
      await page.screenshot({ path: path.join(dir, tag + '_' + i + '.png'), clip: { x: 340, y: 120, width: 600, height: 420 } });
      await page.waitForTimeout(every);
    }
  };
  const state = (page) => page.evaluate(() => { const v = G.debug.view; return { park: (v.tPark || []).map((p) => ({ coast: !!p.coast, left: p.left })), trN: v.trN, trA: v.trA }; });
  for (const st of what === 'alle' ? ['nah', 'mittel'] : what === 'gif' ? [] : [what]) {
    const page = await open();
    await cam(page, 21.5, 15.5, STAGES[st]);
    await page.waitForTimeout(1500);
    await waitTrain(page, 'an', 3);
    await shots(page, st + '_an', +(process.env.AN || 8), +(process.env.EVERY || 700));
    const s = await state(page);
    console.log(st, 'an: Abstellen', JSON.stringify(s));
    await waitTrain(page, 'ab', 2);
    await shots(page, st + '_ab', 6, 500);
    await page.close();
  }
  if (what === 'alle' || what === 'gif') {
    // the GIF: far (cam.z 15), a train comes in, the zoom glides in to near (cam.z 60) meanwhile
    const page = await open();
    await cam(page, 21.5, 15.5, 15);
    await page.waitForTimeout(1500);
    await waitTrain(page, 'an', 5);
    for (let i = 0; i < 36; i++) {
      if (i === 6) await page.evaluate(() => { const v = G.debug.view; const r = v.canvas ? v.canvas.getBoundingClientRect() : { left: 0, top: 0 }; v.zoomGlide(v.cw / 2, v.ch / 2, 4); });
      await page.screenshot({ path: path.join(dir, 'zoom_' + String(i).padStart(2, '0') + '.png'), clip: { x: 240, y: 80, width: 800, height: 520 } });
      await page.waitForTimeout(120);
    }
    console.log('gif: Zustand am Ende', JSON.stringify(await state(page)));
    await page.close();
  }
  if (errors.length) { console.log('Fehler:', errors.slice(0, 5)); bad++; }
  await browser.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
