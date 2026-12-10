// Round 14: one picture per way a train stops at a town (G.ZUG, ?zug=0..6, src/06_view.js): scene 173,
// near (cam.z 60) at the town at 21,15, one train arriving there and one leaving it, the game paused.
//   node test/zugbild.js <ordner> [varianten, e.g. 0,1,2]     writes <ordner>/zug<v>.png
// The two trains are put on the page's own game (?worker=0) for the picture only.
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const HTML = path.resolve(process.env.HTML || path.join(__dirname, '..', 'build', 'pixel.html'));
const dir = process.argv[2] || 'docs/assets/zug', VS = (process.argv[3] || '0,1,2,3,4,5,6').split(',').map(Number);
const AT = (process.env.AT || '21,15').split(',').map(Number), CZ = +(process.env.CZ || 60), DPR = +(process.env.DPR || 1);
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0;
  for (const v of VS) {
    const page = await browser.newPage({ viewport: { width: +(process.env.W || 900), height: +(process.env.H || 600) }, deviceScaleFactor: DPR });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('file://' + HTML + '?worker=0&zug=' + v);
    await page.waitForTimeout(800);
    await page.evaluate(() => G.Neuheiten.start(173));
    await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play' && G.debug.game.ticks > 10, null, { timeout: 60000 });
    const info = await page.evaluate(([ax, ay, arr]) => {
      const g = G.debug.game, v = G.debug.view, b = document.getElementById('nwBar');
      if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
      if (b) b.style.display = 'none';
      document.getElementById('bPause').click();
      for (const u of g.units.slice()) if (u.active && u.type === G.UT.TRAIN) g.removeUnit(u);
      // the town nearest the spot, its routes: one train arriving on the first, one leaving on the second
      let town = null, best = 1e9;
      for (const u of g.human.units) if (u.type === G.UT.CITY) { const d = (u.x - ax) ** 2 + (u.y - ay) ** 2; if (d < best) { best = d; town = u; } }
      const rs = g.rails.filter((r) => r.a === town || r.b === town), out = [];
      rs.slice(0, 2).forEach((e, k) => {
        const n = e.path.length, t = g.newUnit(G.UT.TRAIN, g.human, e.path[0]);
        const toTown = k === 0;   // arriving: towards the town; leaving: away from it
        t.edge = e; t.fwd = toTown ? e.b === town : e.a === town;
        const end = t.fwd ? n - 1 : 0, start = t.fwd ? 0 : n - 1;
        t.pi = toTown ? end - (t.fwd ? arr : -arr) : start; t.hops = 1; t.mv = 0;
        g.setPos(t, e.path[t.pi]); g.addUnit(t);
        out.push([g.rails.indexOf(e), t.pi, t.fwd]);
      });
      v.fly = null; v.cam.x = town.x + 0.5; v.cam.y = town.y + 0.5; v.cam.z = 60; v.clampCam();
      return { town: [town.x, town.y], trains: out, z: v.cam.z };
    }, [AT[0], AT[1], +(process.env.ARR || 0)]);
    await page.evaluate((z) => { const v = G.debug.view; v.cam.z = z; v.clampCam(); }, CZ);
    await page.waitForTimeout(+(process.env.WAIT || 6000));
    await page.screenshot({ path: path.join(dir, 'zug' + v + '.png') });
    console.log('zug', v, G_NAMES(v), JSON.stringify(info), errors.length ? 'Fehler: ' + errors.slice(0, 3).join(' | ') : '');
    if (errors.length) bad++;
    await page.close();
  }
  await browser.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
function G_NAMES(v) { return ['wie bisher', 'Kopfbahnhof', 'Halle', 'Kopfbau quer', 'Portal', 'Halt nah', 'aus Teilen'][v]; }
