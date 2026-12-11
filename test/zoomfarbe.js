// Round 12, block 2 (doku/pixel-auftrag.md, points 6 and 7): the colours of the countries while
// zooming. The same game as test/speicher.js (Earth, Alps, paused); then
//  - far, settled → middle (by the landscape's stage): a picture at once and one settled (point 7: the colour does not drop out),
//  - the game zoom → far in one jump, and a fast sweep in and out: a picture at once (point 6: never
//    the coarse map without the countries' colours).
// For each picture taken at once: how far it is from the settled one of the same view (mean of
// |Δ| over the RGB of all pixels), and its colourfulness (mean of max − min of RGB) against the
// settled one's. Pictures at DPR 2 into the folder given (default: none).
//   python3 tools/build.py && node test/zoomfarbe.js [ordner] [html=build/pixel.html]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const OUT = process.argv[2] || '', HTML = path.resolve(process.argv[3] || path.join(__dirname, '..', 'build', 'pixel.html'));
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + HTML + '?worker=0&karte=erde');
  await page.waitForTimeout(800);
  await page.evaluate(() => { let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });
  await page.click('#fStart');
  await page.waitForFunction(() => {
    const g = G.debug.game;
    if (!g || g.players.length <= 5) return false;
    if (!window.__held) { const m = document.getElementById('modal'); if (m) m.style.display = 'none'; document.getElementById('bPause').click(); window.__held = true; }
    return true;
  }, null, { timeout: 300000, polling: 'raf' });
  await page.evaluate(() => {
    const g = G.debug.game, W = g.W;
    while (g.ticks < 8) g.tick();
    const x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W);
    let best = -1;
    for (let y = 600; y < 900 && best < 0; y++) { const t = y * W + x0; if (g.canSpawnAt(t)) best = t; }
    G.debug.act({ k: 'spawn', t: best }); window.__spawn = best;
    while (g.phase !== 'play') g.tick();
    const m = document.getElementById('modal'); if (m) m.style.display = 'none';
    while (g.ticks < g.playStart + 1200) g.tick();
    // a large realm round the Alps (radius 80 fields), so far and middle show the player's land seen
    const h = g.human, cx = best % W, cy = (best / W) | 0;
    for (let y = -80; y <= 80; y++) for (let x = -80; x <= 80; x++) { const q = (cy + y) * W + cx + x; if (x * x + y * y <= 6400 && g.map.land[q] && g.owner[q] !== h.id) g.conquer(h, q); }
    for (let i = 0; i < 20; i++) g.tick();
  });
  const at = await page.evaluate(() => { const g = G.debug.game; return [window.__spawn % g.W, (window.__spawn / g.W) | 0, g.S || 1]; });
  // the zooms by the landscape's stage (G.PixWorld.stage): 2 far (since 11.12.2026 the plain map of the
  // game, the landscape only from G.PIX_STYLE.pixFrom on), 1 middle, 0 the game zoom; the camera in the
  // middle of the stage's range (device pixels per art pixel 0.35, 0.7, 2)
  const camZ = (lv) => page.evaluate((lv) => { const g = G.debug.game, v = G.debug.view, K = G.PixWorld.K(g); return [0.7, 1.41, 4][2 - lv] * K / 2 / v.dpr; }, lv);
  const cam = async (lv) => { const z = await camZ(lv); return page.evaluate(([x, y, z, lv]) => { const v = G.debug.view; v.fly = null; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = z; v.clampCam(); if (lv < 2 && G.PixWorld.stage(G.PixWorld.K(G.debug.game), v.cam.z, v.dpr) !== lv) console.log('Stufe nicht getroffen'); }, [at[0], at[1], z, lv]); };
  // a fast sweep from z0 to z1 (by the logarithm), one step per frame, n frames
  const sweep = (z0, z1, n) => page.evaluate(([x, y, S, z0, z1, n]) => new Promise((done) => {
    const v = G.debug.view;
    let k = 0;
    const step = () => {
      const z = z0 * Math.pow(z1 / z0, k / (n - 1));
      v.fly = null; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = z; v.clampCam();
      if (++k < n) requestAnimationFrame(step); else requestAnimationFrame(() => done());
    };
    requestAnimationFrame(step);
  }), [at[0], at[1], at[2], z0, z1, n]);
  const shot = async (name) => {
    const b = await page.screenshot({ clip: { x: 0, y: 0, width: 1280, height: 760 } });
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, name + '.png'), b); }
    return b.toString('base64');
  };
  // the numbers of a picture against a settled one, worked out in the page (a canvas reads the PNG)
  const cmp = (a, b) => page.evaluate(([a, b]) => new Promise((done) => {
    const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); r(x.getImageData(0, 0, c.width, c.height).data); }; i.src = 'data:image/png;base64,' + s; });
    Promise.all([load(a), load(b)]).then(([p, q]) => {
      let d = 0, ca = 0, cb = 0;
      const n = p.length / 4;
      for (let i = 0; i < p.length; i += 4) {
        d += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]);
        ca += Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]);
        cb += Math.max(q[i], q[i + 1], q[i + 2]) - Math.min(q[i], q[i + 1], q[i + 2]);
      }
      done({ diff: d / n / 3, chroma: ca / n, chromaRef: cb / n });
    });
  }), [a, b]);
  const res = [];
  const report = async (name, now) => {
    const ref = await shot(name + '_ruhig'); const r = await cmp(now, ref); res.push([name, r]);
    if (process.env.DBG) console.log(name, JSON.stringify(await page.evaluate(() => { const s = G.PixWorld.stats, v = G.debug.view; return { drawn: s.drawn, noOv: s.noOv, ovErr: s.ovErr, z: v.cam.z, fog: !!v.fogGrid, glOn: G.PixWorld.glOn(), lv: G.PixWorld.stage(G.PixWorld.K(G.debug.game), v.cam.z, v.dpr) }; })));
  };
  // point 7: far, settled → middle
  const zF = await camZ(2), zG = await camZ(0), zM = await camZ(1);
  await cam(2); await page.waitForTimeout(6000);
  await cam(1);
  const a1 = await shot('weit_mittel_sofort');
  await page.waitForTimeout(6000);
  await report('weit_mittel', a1);
  // point 6: from the game zoom to far in one jump
  await cam(0); await page.waitForTimeout(6000);
  await cam(2);
  const a2 = await shot('spiel_weit_sofort');
  await page.waitForTimeout(6000);
  await report('spiel_weit', a2);
  // point 6: a fast sweep in and out (20 frames each way), then a picture at once
  await sweep(zF, zG, 20); await sweep(zG, zM, 20);
  const a3 = await shot('sweep_sofort');
  await page.waitForTimeout(6000);
  await report('sweep', a3);
  for (const [n, r] of res) console.log(n.padEnd(12), 'Abstand zum ruhigen Bild', r.diff.toFixed(1), ', Farbigkeit', r.chroma.toFixed(1), 'statt', r.chromaRef.toFixed(1), '(' + (100 * r.chroma / r.chromaRef).toFixed(0) + ' %)');
  if (errors.length) console.log('Fehler:', errors.slice(0, 5));
  await browser.close();
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
