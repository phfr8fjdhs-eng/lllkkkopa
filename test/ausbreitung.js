// Pixel version: how smoothly the own land spreads on the screen (Playtest 15.12.2026: «die Ausbreitung
// kommt ruckartig, Ding, Ding, Ding»). Plays on the pixel page, attacks neutral land every 0.7 s, the
// camera stands still over the own border at zoom Z, and counts for SECS seconds when the overlays of
// the landscape's tiles (realms and borders) are put in place: moments (swaps within 40 ms are one), the
// gaps between them, swaps per moment; the gaps between frames and the graphics card's memory.
//   python3 tools/build.py && node test/ausbreitung.js [karte=welt] [sekunden=10] [zoom=6] [cpu=1]
//   Like a phone: PHONE=1 (390 × 844, sharpness 2, ?spar=kgl, the saving mode an iPhone gets by itself)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const [MAP, SECS, Z, CPU] = [process.argv[2] || 'welt', +(process.argv[3] || 10), +(process.argv[4] || 6), +(process.argv[5] || 1)];
const PHONE = !!process.env.PHONE;
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-precise-memory-info', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext(PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const cdp = await ctx.newCDPSession(page);
  await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?karte=' + MAP + (PHONE ? '&spar=kgl' : '') + (process.env.Q || ''));
  await page.waitForTimeout(800);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 300000 });
  await page.evaluate(() => { const g = G.debug.game; for (let t = Math.floor(g.N / 3); t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { G.debug.act({ k: 'spawn', t: t }); break; } });
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 120000 });
  // spread: a strike on neutral land beside the border every 0.7 s
  await page.evaluate(() => {
    window.__play = setInterval(() => {
      const g = G.debug.game, h = g && g.human; if (!h || !h.alive) return;
      const W = g.W; let tgt = -1;
      for (const b of h.border) { for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && g.map.land[n] && !g.owner[n]) { tgt = n; break; } if (tgt >= 0) break; }
      if (tgt >= 0) G.debug.host.exec(h.id, { k: 'strike', t: tgt, r: 0.3 }, () => {});
    }, 700);
  });
  await page.waitForTimeout(3000);
  // the camera over the own land, still; time for its tiles
  await page.evaluate((z) => {
    const g = G.debug.game, h = g.human, v = G.debug.view;
    let sx = 0, sy = 0, n = 0; for (const b of h.border) { sx += b % g.W; sy += (b / g.W) | 0; n++; }
    v.fly = null; v.cam.x = sx / n; v.cam.y = sy / n; v.cam.z = z / (g.S || 1); v.clampCam();
  }, Z);
  await page.waitForTimeout(4000);
  const res = await page.evaluate((secs) => new Promise((done) => {
    const PW = G.PixWorld, gaps = [], t0 = performance.now(), s0 = PW.stats.swaps;
    let last = t0, texMax = 0;
    const loop = (now) => {
      gaps.push(now - last); last = now;
      const gs = PW.glStats ? PW.glStats() : null; if (gs && gs.bytes > texMax) texMax = gs.bytes;
      if (now - t0 < secs * 1000) requestAnimationFrame(loop);
      else {
        const T = PW.stats.swapT.filter((x) => x >= t0), mom = [];
        for (const x of T) { if (!mom.length || x - mom[mom.length - 1].t1 > 40) mom.push({ t0: x, t1: x, n: 0 }); const m = mom[mom.length - 1]; m.t1 = x; m.n++; }
        const mg = []; for (let i = 1; i < mom.length; i++) mg.push(mom[i].t0 - mom[i - 1].t0);
        const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b.length ? Math.round(b[Math.min(b.length - 1, Math.floor(p * b.length))]) : 0; };
        done({ swaps: PW.stats.swaps - s0, moments: mom.length, perSec: +(mom.length / secs).toFixed(1), perMoment: +(T.length / Math.max(1, mom.length)).toFixed(1),
          gapMed: q(mg, 0.5), gap90: q(mg, 0.9), gapMax: q(mg, 1), frameMed: q(gaps, 0.5), frame95: q(gaps, 0.95), over33: +(gaps.filter((x) => x > 33).length / gaps.length * 100).toFixed(1),
          texMB: +(texMax / 1048576).toFixed(1), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1, tiles: PW.stats.tiles, gl: !!(PW.glOn && PW.glOn()), fades: PW.stats.fades || 0, spark: !!PW.spark,
          // (plan 2, step 1) an overlay's time in its worker, and the own coast and small pieces on the page (ms, mean and most)
          ovMs: +((PW.stats.ovSum || 0) / Math.max(1, PW.stats.ovN || 0)).toFixed(1), ovMax: +(PW.stats.ovMs || 0).toFixed(1), ownMs: +((PW.stats.ownSum || 0) / Math.max(1, PW.stats.ownN || 0)).toFixed(2), ownMax: +(PW.stats.ownMs || 0).toFixed(2) });
      }
    };
    requestAnimationFrame(loop);
  }), SECS);
  console.log(JSON.stringify(res));
  // SHOT=folder: 8 pictures of the middle of the screen, 60 ms apart (the border gliding)
  if (process.env.SHOT) {
    const fs = require('fs'); fs.mkdirSync(process.env.SHOT, { recursive: true });
    const vp = page.viewportSize(), w = Math.min(500, vp.width), h = Math.min(400, vp.height);
    for (let i = 0; i < 8; i++) { await page.screenshot({ path: path.join(process.env.SHOT, 'front_' + i + '.png'), clip: { x: (vp.width - w) / 2, y: (vp.height - h) / 2, width: w, height: h } }); await page.waitForTimeout(60); }
  }
  if (errors.length) { console.log('FEHLER', errors.slice(0, 5)); process.exitCode = 1; }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
