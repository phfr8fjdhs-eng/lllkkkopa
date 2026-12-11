// Runde «Stadt-Typen» (doku/stil.md, «Stadt-Typen»): welchen Typ eine Stadt der Pixel-Version bekommt.
//   python3 tools/build.py && node test/stadttypen.js [ordner]
// 1. Orte auf der Erde mit dem erwarteten Typ (Sahara Sand, Grönland Schnee, Alpen normal, ...).
// 2. Über die ganze Erde: jedes Landfeld auf einem Raster von SCHRITT Feldern (Standard 40) als möglicher
//    Platz einer Stadt, wie viele welchen Typ bekämen, nach Breitengrad.
// 3. Mit [ordner]: Bilder nah und mittel an jedem Ort mit einer Stadt der Stufe 9 (Bild D) und einer der
//    Stufe 30 (Bild E) daneben, <ordner>/<ort>_nah.png und _mittel.png.
// Fehler, wenn ein Ort einen anderen Typ bekommt als erwartet. Nur Anzeige: das Spiel bleibt gleich.
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const DIR = process.argv[2] || null, STEP = +(process.env.SCHRITT || 40);
const HTML = path.resolve(process.env.HTML || path.join(__dirname, '..', 'build', 'pixel.html'));
// [name, lon, lat, expected type (0 normal, 1 sand, 2 snow; null: whatever is painted)]
const ORTE = [
  ['sahara', 9.0, 24.5, 1], ['sahara2', 0.5, 27.0, 1], ['wuestenrand', -7.99, 31.63, null], ['sahel', 2.1, 13.5, null],
  ['groenland', -40.0, 72.0, 2], ['tibet_hoch', 85.0, 33.0, null], ['spitzbergen', 16.0, 78.5, null], ['groenland_kueste', -51.7, 64.2, null],
  ['alpen', 7.75, 46.02, 0], ['alpen2', 8.6, 46.6, 0], ['himalaya', 86.9, 28.0, null], ['tibet', 88.0, 31.5, null],
  ['wald', 8.2, 48.3, 0], ['taiga', 100.0, 60.0, null], ['kueste', 8.93, 44.41, 0], ['fluss', 6.96, 50.94, 0], ['nil', 31.2, 30.0, null]
];
const NAMES = ['normal', 'Sand', 'Schnee'];
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + HTML + '?worker=0&karte=erde');
  await page.waitForTimeout(800);
  await page.evaluate(() => { let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 600000 });
  // the fields of the places: the nearest land field to (lon, lat)
  const orte = await page.evaluate((ORTE) => {
    const g = G.debug.game, W = g.W, H = g.H, lats = g.map.rowLat;
    const yOf = (lat) => { let best = 0; for (let y = 0; y < H; y++) if (Math.abs(lats[y] - lat) < Math.abs(lats[best] - lat)) best = y; return best; };
    return ORTE.map(([n, lon, lat, exp]) => {
      let x = Math.round(((lon - G.EARTH_LON0 + 360) % 360) / 360 * W), y = yOf(lat);
      search: for (let r = 0; r < 30; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const t = (y + dy) * W + x + dx; if (g.map.land[t]) { x += dx; y += dy; break search; } }
      const c = G.PixWorld.cityTypeAt(g, x, y);
      return { n: n, x: x, y: y, exp: exp, type: c.type, snow: c.snow, desert: c.desert, land: c.land, wide: c.wide };
    });
  }, ORTE);
  let fail = 0;
  console.log('Orte (Anteile am Land im Kreis von 6 Feldern, wie die Pixel-Version malt):');
  for (const o of orte) {
    const bad = o.exp !== null && o.exp !== o.type;
    if (bad) fail++;
    console.log((bad ? 'FEHLER ' : '  ') + o.n.padEnd(17) + ' ' + (o.x + ',' + o.y).padEnd(10) + ' ' + NAMES[o.type].padEnd(7) + ' Schnee ' + (o.snow * 100).toFixed(0).padStart(3) + ' %, Wüste ' + (o.desert * 100).toFixed(0).padStart(3) + ' %, Land ' + (o.land * 100).toFixed(0).padStart(3) + ' %, Schnee weit ' + (o.wide * 100).toFixed(0).padStart(3) + ' %' + (o.exp !== null ? ' (erwartet ' + NAMES[o.exp] + ')' : ''));
  }
  // the whole Earth on a grid
  const t0 = Date.now();
  const all = await page.evaluate((STEP) => {
    const g = G.debug.game, W = g.W, H = g.H, lats = g.map.rowLat, n = [0, 0, 0], band = {};
    for (let y = STEP >> 1; y < H; y += STEP) for (let x = STEP >> 1; x < W; x += STEP) {
      if (!g.map.land[y * W + x]) continue;
      const c = G.PixWorld.cityTypeAt(g, x, y), b = Math.floor(lats[y] / 15) * 15;
      n[c.type]++;
      const k = (b >= 0 ? 'N ' : 'S ') + Math.abs(b) + '..' + Math.abs(b + 15) + '°';
      (band[k] || (band[k] = [0, 0, 0]))[c.type]++;
    }
    return { n: n, band: band };
  }, STEP);
  const tot = all.n[0] + all.n[1] + all.n[2];
  console.log('Ganze Erde, jedes ' + STEP + '. Feld auf Land (' + tot + ' Plätze, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s): normal ' + all.n[0] + ' (' + (all.n[0] / tot * 100).toFixed(0) + ' %), Sand ' + all.n[1] + ' (' + (all.n[1] / tot * 100).toFixed(0) + ' %), Schnee ' + all.n[2] + ' (' + (all.n[2] / tot * 100).toFixed(0) + ' %)');
  for (const k of Object.keys(all.band).sort((a, b) => (a[0] === b[0] ? 0 : a[0] === 'N' ? -1 : 1) || (a[0] === 'N' ? -1 : 1) * (parseInt(a.slice(2)) - parseInt(b.slice(2))))) console.log('  ' + k.padEnd(12) + ' normal ' + String(all.band[k][0]).padStart(4) + ', Sand ' + String(all.band[k][1]).padStart(4) + ', Schnee ' + String(all.band[k][2]).padStart(4));
  if (all.n[1] < tot * 0.05 || all.n[2] < tot * 0.03) { fail++; console.log('FEHLER: zu wenige Sand- oder Schneestädte'); }
  if (DIR) {
    fs.mkdirSync(DIR, { recursive: true });
    // paused; each place: the land round it the player's, a town of level 9 there and one of level 30 beside
    await page.evaluate(() => { const m = document.getElementById('modal'); if (m) m.style.display = 'none'; document.getElementById('bPause').click(); });
    for (const o of orte) {
      await page.evaluate((o) => {
        const g = G.debug.game, h = g.human, W = g.W;
        for (let ey = -24; ey <= 24; ey++) for (let ex = -24; ex <= 24; ex++) { const q = (o.y + ey) * W + o.x + ex; if (g.map.land[q] && g.owner[q] !== h.id) g.conquer(h, q); }
        g.levelPlace(h, G.UT.CITY, o.x, o.y, 9);
        for (const [dx, dy] of [[12, 3], [-12, -3], [3, 12], [-3, -12], [12, -8]]) { const t = (o.y + dy) * W + o.x + dx; if (g.map.land[t] && !g.structNear(t, g.R.structDist)) { g.levelPlace(h, G.UT.CITY, o.x + dx, o.y + dy, 30); break; } }
      }, o);
      for (const [zn, zz] of [['mittel', 20], ['nah', 60]]) {
        await page.evaluate(([x, y, zz]) => new Promise((done) => {
          const v = G.debug.view, g = G.debug.game, t0 = performance.now();
          v.fly = null; v.cam.x = x + 5; v.cam.y = y; v.cam.z = zz; v.clampCam();
          let ok = 0;
          const loop = () => { if ((G.PixWorld.sharp(v, g) && !G.PixWorld.queue.length && ++ok > 20) || performance.now() - t0 > 30000) { setTimeout(done, 800); return; } requestAnimationFrame(loop); };
          requestAnimationFrame(loop);
        }), [o.x, o.y, zz]);
        await page.screenshot({ path: path.join(DIR, o.n + '_' + zn + '.png') });
      }
    }
    console.log('Bilder in ' + DIR);
  }
  if (errors.length) { fail++; console.log('Fehler auf der Seite', errors.slice(0, 3)); }
  console.log(fail ? fail + ' Fehler' : 'alles in Ordnung');
  await browser.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
