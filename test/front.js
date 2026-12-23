// The travelling border (src/06a_front.js, 23.12.2026): how evenly the front moves on the pixel page with
// «Stücke 4×4». Scene 300, the camera still over the front; the page's clock is stepped 1/60 s per frame, so
// a slow machine measures the same as a fast one (only the old way, ?live=0, works in workers in real time:
// there it looks better than it is on a slow clock). After every frame the place of the white own line is
// read in rows across the picture. Printed: how much of the time the line moves, its largest jump in
// one frame, the share of its whole way made in jumps over 3 pixels.
//   python3 tools/build.py && node test/front.js [zoom=14] [frames=240] [ordner]   Q='&live=0' for the old way
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const Z = +(process.argv[2] || 14), N = +(process.argv[3] || 240), OUT = process.argv[4];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 420, height: 300 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (/Grenze ohne|WebGL:/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => {
    let T = 0, on = false; const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); let off = 0;
    window.__clock = (v) => { T = performance.now(); on = v; };
    performance.now = () => (on ? T : real() + off);
    let fr = -1;
    window.requestAnimationFrame = (f) => raf((t) => { if (on && t !== fr) { fr = t; T += 1000 / 60; } f(on ? T : t); });
  });
  await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?worker=0' + (process.env.Q || '&live=1'));
  await page.waitForTimeout(500);
  await page.evaluate(() => G.Neuheiten.start(300));
  await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
  await page.evaluate((z) => { if (!/live=0/.test(location.search)) window.__clock(true); window.__cx = 104; setInterval(() => { const v = G.debug.view; v.fly = null; v.cam.x = window.__cx; v.cam.y = 50; v.cam.z = z; v.clampCam(); }, 20); }, Z);
  // wait until the front is in the picture and its tiles are there
  await page.waitForFunction(() => { const s = G.PixWorld.stats; return G.debug.game.attacks && G.debug.game.ticks > 75 && s.lv < 2 && s.fl === s.lv && !s.noOv; }, null, { timeout: 180000 });
  const R = await page.evaluate((n) => new Promise((done) => {
    const PW = G.PixWorld, end = PW.glEnd, rows = []; let k = 0;
    { const g = G.debug.game, h = g.human; let sx = 0, m = 0; for (const b of h.border) { const x = b % g.W, y = (b / g.W) | 0; if (x > 60 && Math.abs(y - 50) < 12) { sx += x; m++; } } if (m) window.__cx = sx / m + 1; }
    let wait = 8;
    PW.glEnd = function () {
      end.call(PW);
      if (wait-- > 0) return;
      const cv = document.getElementById('cvPix'), gl = cv.getContext('webgl2'), w = cv.width, h = cv.height, p = new Uint8Array(w * 4), r = [];
      for (let y = 40; y < h - 20; y += 20) { gl.readPixels(0, h - 1 - y, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); let at = -1; for (let x = w - 1; x >= 0; x--) if (Math.abs(p[x * 4] - 250) < 3 && Math.abs(p[x * 4 + 1] - 248) < 3 && Math.abs(p[x * 4 + 2] - 244) < 3) { at = x; break; } r.push(at); }
      rows.push(r);
      if (++k >= n) { PW.glEnd = end; done({ rows: rows, z: G.debug.view.cam.z, live: PW.stats.live || 0 }); }
    };
  }), N);
  if (OUT) { fs.mkdirSync(OUT, { recursive: true }); for (let i = 0; i < 6; i++) await page.screenshot({ path: path.join(OUT, 'front_' + i + '.png') }); }
  let way = 0, jumps = 0, max = 0, moved = 0, back = 0;
  for (let i = 1; i < R.rows.length; i++) { let any = false; R.rows[i].forEach((x, j) => { const a = R.rows[i - 1][j]; if (x < 0 || a < 0) return; const d = x - a; if (d) any = true; way += Math.abs(d); if (Math.abs(d) > 3 * Math.max(1, R.z / 15)) jumps += Math.abs(d); if (d < 0) back += -d; max = Math.max(max, Math.abs(d)); }); if (any) moved++; }
  const nr = R.rows[0].length;
  console.log(JSON.stringify({ zoom: R.z, bilder: R.rows.length, live: R.live, wegPx: +(way / nr).toFixed(1), bewegtProzent: Math.round(moved / R.rows.length * 100), groessterSprungPx: max, wegInSpruengenProzent: Math.round(jumps / Math.max(1, way) * 100), zurueckProzent: Math.round(back / Math.max(1, way) * 100) }));
  if (errors.length) { console.log('FEHLER', errors.slice(0, 5)); process.exitCode = 1; }
  if (!/live=0/.test(process.env.Q || '')) { if (!R.live || max > 8 * Math.max(1, R.z / 15) || way < 20) { console.log('NICHT GUT: die Grenze springt oder steht'); process.exitCode = 1; } else console.log('gut: die Grenze wandert ohne Sprung'); }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
