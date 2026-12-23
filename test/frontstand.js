// The front (src/06a_front.js) on every piece of the map at the same state (23.12.2026, Blackout's picture: the own
// border ended in a straight cut at the seam of two tiles). Plays on the pixel page with «Stücke 4×4» in
// the worker, from the start on, spreading; the camera moves and zooms. Again and again every tile on the
// screen is worked out anew and compared with what it showed, and the front's cells with the game's land.
//   python3 tools/build.py && node test/frontstand.js [karte=welt] [runden=14] [ordner]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const MAP = process.argv[2] || 'welt', N = +(process.argv[3] || 14), OUT = process.argv[4];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 700, height: 500 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?karte=' + MAP + '&zellen=1&live=1' + (process.env.Q || ''));
  await page.waitForTimeout(800);
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 300000 });
  await page.evaluate(() => { const g = G.debug.game; for (let t = Math.floor(g.N / 3); t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { G.debug.act({ k: 'spawn', t: t }); break; } });
  const look = (z) => page.evaluate((z2) => { const g = G.debug.game, h = g.human, v = G.debug.view; let x = 0, y = 0, n = 0; for (const b of h.border) { x += b % g.W; y += (b / g.W) | 0; n++; } if (!n) return; v.fly = null; v.cam.x = x / n + 8 * Math.random(); v.cam.y = y / n; v.cam.z = z2 * G.PixWorld.K(g) / v.dpr; v.clampCam(); }, z);
  await look(1); await page.waitForTimeout(4000);
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 120000 });
  await page.evaluate(() => setInterval(() => { const g = G.debug.game, h = g.human, W = g.W; if (!h || !h.alive) return; const c = []; for (const b of h.border) for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && g.map.land[n] && !g.owner[n]) c.push(n); if (c.length) G.debug.host.exec(h.id, { k: 'strike', t: c[(Math.random() * c.length) | 0], r: 0.3 }, () => {}); }, 700));
  let bad = 0, tiles = 0;
  for (let i = 0; i < N; i++) {
    await look([1, 1, 0.5, 2, 0.5, 1][i % 6]); await page.waitForTimeout(3500);
    const r = await page.evaluate(() => new Promise((ok) => { const PW = G.PixWorld, e = PW.glEnd; PW.glEnd = function () { e.call(PW); PW.glEnd = e; const s = PW.stats; ok(Object.assign(PW.liveCheck(G.debug.view), { lv: s.lv, fl: s.fl, tick: G.debug.game.ticks })); }; }));
    tiles += r.tiles; bad += r.old.length + (r.cells ? 1 : 0);
    console.log((r.old.length || r.cells ? 'FEHLER ' : 'ok     ') + JSON.stringify(r));
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, 'stand_' + i + '.png') }); }
  }
  if (errors.length) { console.log('FEHLER', errors.slice(0, 5)); bad++; }
  console.log(bad || !tiles ? 'NICHT GUT' : 'alles gleich: ' + tiles + ' Kacheln geprüft');
  if (bad || !tiles) process.exitCode = 1;
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
