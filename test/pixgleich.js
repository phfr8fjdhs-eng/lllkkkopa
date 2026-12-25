// The other versions draw as before (plan «Songs of Conquest», step 7, doku/pixel-auftrag.md): the
// same scene in two builds, the game held at its start (no tick, the camera fixed), screenshots
// compared pixel for pixel. Animated details (ship bob, smoke, blinking) follow the clock and may
// differ in a few pixels; the map must not.
//   node test/pixgleich.js <ordner-alt> [<ordner-neu>]    (folders that hold the built pages, e.g. a worktree of main)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const A = path.resolve(process.argv[2]), B = path.resolve(process.argv[3] || path.join(__dirname, '..'));
// [page, what, number]: a scene of «Änderungen» (n) or a level of the campaign (L n)
// PIXEL=221,184: scenes of the pixel page instead, near by, with the switch «Rework» off (REWORK=1: on)
const PIXEL = process.env.PIXEL;
const CASES = PIXEL ? PIXEL.split(',').map((n) => ['pixel.html', 'scene', +n]) : [['index.html', 'scene', 160], ['index.html', 'scene', 150], ['index.html', 'level', 3], ['rohstoffe.html', 'scene', 161], ['index.html', 'scene', 140]];
async function shot(browser, root, c) {
  const page = await (await browser.newContext({ viewport: { width: 1000, height: 640 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + path.join(root, 'build', c[0]) + '?worker=0&karte=welt&rework=' + (process.env.REWORK || 0));
  await page.waitForTimeout(700);
  await page.evaluate(([what, n]) => {
    // hold the game: no tick ever runs (the same state in both builds)
    const H = G.Host.prototype, keep = H && H.step;
    void keep;
    if (what === 'scene') G.Neuheiten.start(n); else if (G.Feldzug && G.Feldzug.start) G.Feldzug.start(n); else G.Neuheiten.start(n);
  }, [c[1], c[2]]);
  await page.waitForFunction(() => G.debug.game && G.debug.host, null, { timeout: 60000 });
  // exactly TICKS ticks, then the game stands still (both builds at the same state)
  await page.evaluate((T) => {
    const h = G.debug.host, step = h.step;
    h.step = function (ticks, sum) { const g = G.debug.game, n = Math.max(0, T - g.ticks); if (!n) return; return step.call(this, ticks.length > n ? ticks.slice(0, n) : ticks, sum); };
  }, +(process.env.TICKS || 60));
  await page.waitForFunction((T) => G.debug.game.ticks >= T, +(process.env.TICKS || 60), { timeout: 60000 });
  await page.waitForTimeout(400);
  await page.evaluate((near) => { const v = G.debug.view, g = G.debug.game, u = near && g.human.units.find((q) => q.type === G.UT.CITY) || { x: g.W / 2, y: g.H / 2 }; v.fly = null; v.cam.x = u.x; v.cam.y = u.y; v.cam.z = near ? 10 : Math.min(v.cw / g.W, v.ch / g.H) * 1.6; v.clampCam(); const b = document.getElementById('nwBar'); if (b) b.style.display = 'none'; }, !!PIXEL);
  await page.waitForTimeout(PIXEL ? 6000 : 500);
  const png = await page.screenshot();
  await page.close();
  return { png, errors };
}
(async () => {
  const sharp = (function () { try { return require('sharp'); } catch (e) { return require(process.env.SHARP || '/opt/npm-tools/node_modules/sharp'); } })();
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  let bad = 0;
  for (const c of CASES) {
    const a = await shot(browser, A, c), b = await shot(browser, B, c);
    if (process.env.OUT) { require('fs').writeFileSync(path.join(process.env.OUT, 'alt_' + c[2] + '.png'), a.png); require('fs').writeFileSync(path.join(process.env.OUT, 'neu_' + c[2] + '.png'), b.png); }
    const ra = await sharp(a.png).raw().toBuffer(), rb = await sharp(b.png).raw().toBuffer();
    let diff = 0;
    for (let i = 0; i < ra.length; i += 3) if (ra[i] !== rb[i] || ra[i + 1] !== rb[i + 1] || ra[i + 2] !== rb[i + 2]) diff++;
    const share = diff / (ra.length / 3);
    const ok = share < 0.002 && !a.errors.length && !b.errors.length;
    if (!ok) bad++;
    console.log((ok ? 'ok     ' : 'FEHLER ') + (c[0] + ' ' + c[1] + ' ' + c[2]).padEnd(26) + diff + ' Pixel anders (' + (share * 100).toFixed(3) + ' %)' + (a.errors.length || b.errors.length ? ' Fehler: ' + a.errors.concat(b.errors).join('; ') : ''));
  }
  await browser.close();
  console.log(bad ? bad + ' Fehler' : 'alles gleich');
  process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
