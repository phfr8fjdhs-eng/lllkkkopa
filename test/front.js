// The front tile by tile (src/06a_front.js, 23.12.2026): how evenly it moves on the pixel page with «Stücke
// 4×4». Scene 300, the camera still over the front; the page's clock is stepped 1/60 s per frame, so a slow
// machine measures the same as a fast one. After every frame the place of the light own line is read in rows
// across the picture. Good: it moves in many small steps (24.12.2026: before in ten a second), by at most two
// tiles in one, and never stands still for long while the attack goes on.
//   python3 tools/build.py && node test/front.js [zoom=14] [frames=240] [ordner]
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
    // (25.12.2026: the own line is the own colour mixed 42 % to white, FS_OVER in src/06j_pixworld.js)
    const me = G.debug.game.human, st = G.PIX_STYLE, pale = st.pale || 0;
    // (with «Rework» the realms are paler; without it the line is nearly white)
    const C = st.rework ? [me.r, me.g, me.b].map((c) => Math.round(c + (255 - c) * pale)).map((c) => c + (255 - c) * 0.42) : [250, 248, 244];
    let wait = 8;
    PW.glEnd = function () {
      end.call(PW);
      if (wait-- > 0) return;
      const cv = document.getElementById('cvPix'), gl = cv.getContext('webgl2'), w = cv.width, h = cv.height, p = new Uint8Array(w * 4), r = [];
      for (let y = 40; y < h - 20; y += 20) { gl.readPixels(0, h - 1 - y, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); let at = -1; for (let x = w - 1; x >= 0; x--) if (Math.abs(p[x * 4] - C[0]) < 4 && Math.abs(p[x * 4 + 1] - C[1]) < 4 && Math.abs(p[x * 4 + 2] - C[2]) < 4) { at = x; break; } r.push(at); }
      rows.push(r);
      if (++k >= n) { PW.glEnd = end; done({ rows: rows, z: G.debug.view.cam.z, live: PW.stats.live || 0 }); }
    };
  }), N);
  if (OUT) { fs.mkdirSync(OUT, { recursive: true }); for (let i = 0; i < 6; i++) await page.screenshot({ path: path.join(OUT, 'front_' + i + '.png') }); }
  // (a frame in which nothing changed is not drawn: nothing to read, the picture before stands)
  for (let i = 1; i < R.rows.length; i++) if (R.rows[i].every((x) => x < 0)) R.rows[i] = R.rows[i - 1];
  let way = 0, max = 0, moved = 0, still = 0, rest = 0;
  for (let i = 1; i < R.rows.length; i++) { let any = false; R.rows[i].forEach((x, j) => { const a = R.rows[i - 1][j]; if (x < 0 || a < 0) return; const d = Math.abs(x - a); if (d) any = true; way += d; max = Math.max(max, d); }); if (any) { moved++; rest = 0; } else still = Math.max(still, ++rest); }
  const nr = R.rows[0].length, sec = R.rows.length / 60;
  console.log(JSON.stringify({ zoom: R.z, bilder: R.rows.length, kacheln: R.live, wegFelder: +(way / nr / R.z).toFixed(1), schritteProSekunde: +(moved / sec).toFixed(1), laengsterHaltMs: Math.round(still * 1000 / 60), groessterSchrittFelder: +(max / R.z).toFixed(1) }));
  if (errors.length) { console.log('FEHLER', errors.slice(0, 5)); process.exitCode = 1; }
  if (!R.live || way / nr < R.z || max > 2 * R.z + 1 || moved / sec < 11) { console.log('NICHT GUT: die Front steht, springt oder kommt in Schüben'); process.exitCode = 1; } else console.log('gut: Feld für Feld, laufend');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
