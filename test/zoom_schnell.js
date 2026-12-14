// Fast zoom with the wheel: from the whole map to the nearest zoom and back in about two seconds,
// with wheel events as a mouse sends them (a click = deltaY 100). Measures the gaps between frames
// (mean, 95 %, max), the time View.draw takes in JavaScript, and how far the map point under the mouse
// wanders (at most 1.5 px). First `python3 tools/build.py`.
//   node test/zoom_schnell.js [karte=erde] [ticks=1000]     MODE=lang for «Langes Spiel», CPU=4 slows the page like a phone,
//   HTML=build/pixel.html for the pixel version, Q='&gl=1' for the map on the graphics card (SwiftShader headless)
// Without a graphics card the browser paints every frame on the processor: the gaps then show more than in a
// browser with one; the time of View.draw is the part that is the game's own.
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const [MAP, TICKS] = [process.argv[2] || 'erde', +(process.argv[3] || 1000)];
const STEP = 1.3, SWEEP_MS = 1000;   // a click of the wheel now: 30 %. The clicks for the whole way (whole map to the nearest zoom) in one second each way
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
  await page.goto('file://' + (process.env.HTML ? path.resolve(process.env.HTML) : path.join(__dirname, '..', 'build', 'index.html')) + '?karte=' + MAP + '&worker=0' + (process.env.Q || ''));
  await page.waitForTimeout(800);
  if (process.env.MODE) await page.evaluate((m) => { const b = document.querySelector('#fMode [data-id="' + m + '"]'); if (b) b.click(); }, process.env.MODE);
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 300000 });
  await page.evaluate(() => { const g = G.debug.game; for (let t = 0; t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { g.spawn(g.human, t); break; } });
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 60000 });
  await page.evaluate((n) => { const g = G.debug.game; for (let i = 0; i < n; i++) g.tick(); G.debug.view.flush(); G.debug.view.placeNames(); G.ui.setPaused(true); }, TICKS);
  if (process.env.CPU) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU });
  await page.evaluate(() => new Promise((res) => { const v = G.debug.view; v.fit(); setTimeout(res, 1500); }));
  const r = await page.evaluate((o) => new Promise((res) => {
    const v = G.debug.view, g = G.debug.game, cv = v.cv, c = v.cam, P = Object.getPrototypeOf(v), draw0 = P.draw;
    const rc = cv.getBoundingClientRect(), mx = Math.round(v.cw * 0.55), my = Math.round(v.ch * 0.45);
    const zr = v.zoomRange ? v.zoomRange() : [c.z * 0.75, 28], n = Math.ceil(Math.log(zr[1] / c.z) / Math.log(o.step));
    const z0 = c.z, wx = (mx - v.cw / 2) / c.z + c.x, wy = (my - v.ch / 2) / c.z + c.y;
    const gaps = [], drawMs = [], light = { n: 0 };
    let drift = 0, zMax = 0, last = performance.now(), done = false, sent = 0;
    const parts = {}, wrapped = [];   // PARTS=1: which part of the drawing the time goes to
    if (o.parts) for (const k of Object.keys(P)) if (/^draw[A-Z]|^shadeScan$|^fogScan$|^glideStep$/.test(k) && typeof P[k] === 'function') {
      const f = P[k]; wrapped.push([k, f]); P[k] = function () { const t = performance.now(); const x = f.apply(this, arguments); parts[k] = (parts[k] || 0) + performance.now() - t; return x; };
    }
    P.draw = function () { const t = performance.now(); const x = draw0.apply(this, arguments); drawMs.push(performance.now() - t); return x; };
    const frame = (now) => {
      gaps.push(now - last); last = now;
      const sx = (wx - c.x) * c.z + v.cw / 2, sy = (wy - c.y) * c.z + v.ch / 2;
      drift = Math.max(drift, Math.hypot(sx - mx, sy - my));
      zMax = Math.max(zMax, c.zs !== undefined && c.zs === c.z ? c.zw : c.z);   // the pixel page: the zoom wanted (it snaps below)
      if (v.zoomLight && v.zMoveAt !== undefined && now - v.zMoveAt < 150) light.n++;
      if (!done) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    const wheel = (dy) => cv.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, deltaMode: 0, clientX: rc.left + mx, clientY: rc.top + my, bubbles: true, cancelable: true }));
    const t0 = performance.now();
    for (let i = 0; i < n * 2; i++) setTimeout(() => { wheel(i < n ? -100 : 100); sent++; }, i * o.ms / n + (i < n ? 0 : 300));   // a short rest at the nearest zoom
    setTimeout(() => {
      done = true; P.draw = draw0; for (const w of wrapped) P[w[0]] = w[1];
      const s = gaps.slice(2).sort((a, b) => a - b), d = drawMs.slice(2).sort((a, b) => a - b);
      const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
      res({
        frames: s.length, mean: +mean(s).toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), max: +s[s.length - 1].toFixed(1),
        drawMean: +mean(d).toFixed(2), drawP95: +d[Math.floor(d.length * 0.95)].toFixed(2), drawMax: +d[d.length - 1].toFixed(2),
        drift: +drift.toFixed(2), zIn: +(zMax / z0).toFixed(1), want: +(zr[1] / z0).toFixed(1), clicks: n, zBack: +(c.z / z0).toFixed(2), sent, light: light.n,
        parts: Object.entries(parts).sort((a, b) => b[1] - a[1]).slice(0, 8).map((e) => e[0] + ' ' + (e[1] / drawMs.length).toFixed(2)).join(' | '), gl: !!v.glm, pix: c.zs !== undefined, ms: Math.round(performance.now() - t0), zz: +(zMax * (g.S || 1)).toFixed(1)
      });
    }, o.ms * 2 + 900);
  }), { step: STEP, ms: SWEEP_MS, parts: !!process.env.PARTS });
  const name = (process.env.HTML ? path.basename(process.env.HTML) + ' ' : '') + (process.env.MODE || 'klassisch') + (process.env.CPU ? ' CPU=' + process.env.CPU : '');
  console.log(MAP, name, 'Ticks', TICKS, 'gl', r.gl, r.pix ? '(Zoom rastet ein, Pixel-Landschaft)' : '');
  console.log('  Bildabstand ms: Mittel', r.mean, ' 95 %', r.p95, ' max', r.max, ' (' + r.frames + ' Bilder in ' + r.ms + ' ms)');
  console.log('  View.draw ms:   Mittel', r.drawMean, ' 95 %', r.drawP95, ' max', r.drawMax, ' leichte Bilder', r.light);
  console.log('  Zoom: ' + r.clicks + ' Klicks hinein bis x' + r.zIn, 'von x' + r.want, '(zz ' + r.zz + '), ebensoviele zurück bis x' + r.zBack, ' Punkt unter der Maus wandert', r.drift, 'px');
  if (r.parts) console.log('  Teile ms/Bild:', r.parts);
  let bad = errs.length > 0;
  if (r.drift > 1.5) { console.log('FEHLER: der Punkt unter der Maus wandert', r.drift, 'px (höchstens 1.5)'); bad = true; }
  if (r.zIn < r.want * 0.97) { console.log('FEHLER: ' + r.clicks + ' Klicks zoomen nur x' + r.zIn + ' hinein (ganz nah: x' + r.want + ')'); bad = true; }
  if (r.zBack > 1.02) { console.log('FEHLER: zurück nur bis x' + r.zBack); bad = true; }
  await browser.close();
  console.log(bad ? 'zoom_schnell: FEHLER' : 'zoom_schnell: ok');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
