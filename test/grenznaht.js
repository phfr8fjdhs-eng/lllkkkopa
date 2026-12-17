// Pixel version: do tiles of the landscape show the border from different moments side by side?
// (Playtest 16.12.2026: «the tiles load at different speeds, so for a moment my land is further on
// one tile than on the next; lines; a field where the land is gone, then it comes back».) Plays on
// the pixel page, spreads into neutral land every 0.7 s, the camera still over the own border at zoom
// Z, and counts for SECS seconds in every frame: tiles whose overlay (realms, borders) is from an older
// moment than another tile's while their own land changed in between (a seam: the border jumps at the
// edge of a tile), and tiles drawn without an overlay (the stand-in). Display only.
//   python3 tools/build.py && node test/grenznaht.js [karte=welt] [sekunden=12] [zoom=6] [cpu=1]
//   Like a phone: PHONE=1; the camera moving sideways (new tiles come into view): PAN=1
//   Another build: HTML=path/to/pixel.html
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const [MAP, SECS, Z, CPU] = [process.argv[2] || 'welt', +(process.argv[3] || 12), +(process.argv[4] || 6), +(process.argv[5] || 1)];
const PHONE = !!process.env.PHONE;
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext(PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await page.goto('file://' + (process.env.HTML ? path.resolve(process.env.HTML) : path.join(__dirname, '..', 'build', 'pixel.html')) + '?karte=' + MAP + (PHONE ? '&spar=kgl' : '') + (process.env.Q || ''));
  await page.waitForTimeout(800);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 300000 });
  await page.evaluate(() => { const g = G.debug.game; for (let t = Math.floor(g.N / 3); t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { G.debug.act({ k: 'spawn', t: t }); break; } });
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 120000 });
  await page.evaluate(() => {
    window.__play = setInterval(() => {
      const g = G.debug.game, h = g && g.human; if (!h || !h.alive) return;
      const W = g.W; let tgt = -1;
      for (const b of h.border) { for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && g.map.land[n] && !g.owner[n]) { tgt = n; break; } if (tgt >= 0) break; }
      if (tgt >= 0) G.debug.host.exec(h.id, { k: 'strike', t: tgt, r: 0.3 }, () => {});
    }, 700);
  });
  await page.waitForTimeout(3000);
  await page.evaluate((z) => {
    const g = G.debug.game, h = g.human, v = G.debug.view;
    let sx = 0, sy = 0, n = 0; for (const b of h.border) { sx += b % g.W; sy += (b / g.W) | 0; n++; }
    v.fly = null; v.cam.x = sx / n; v.cam.y = sy / n; v.cam.z = z / (g.S || 1); v.clampCam();
  }, Z);
  await page.waitForTimeout(4000);
  const res = await page.evaluate(([secs, pan]) => new Promise((done) => {
    const PW = G.PixWorld, g = G.debug.game, v = G.debug.view, t0 = performance.now();
    const hist = new Map();   // tile -> [[tick, ver], ...] as seen in the frames
    let frames = 0, seamFrames = 0, noOvFrames = 0, run = 0, runMax = 0, noRun = 0, noRunMax = 0, last = t0, seamTiles = 0, worstTicks = 0;
    const verAt = (t, tick) => { const h = hist.get(t); if (!h) return null; let r = null; for (const e of h) { if (e[0] <= tick) r = e[1]; else break; } return r; };
    const loop = (now) => {
      const dt = now - last; last = now;
      if (pan) { v.cam.x += 6 * dt / 1000 * Math.sin((now - t0) / 4000); v.cam.y += 3 * dt / 1000; v.clampCam(); }   // (fields per second, back and forth)
      const D = PW.lastDrawn || [], T = g.ticks;
      for (const t of D) { let h = hist.get(t); if (!h) hist.set(t, h = []); const ver = PW.verOf(g, t, v); if (!h.length || h[h.length - 1][1] !== ver) h.push([T, ver]); }
      let newest = -1;
      for (const t of D) if (t.ov && t.ovTick !== undefined && t.ovTick > newest) newest = t.ovTick;
      let bad = 0, gap = 0;
      for (const t of D) {
        if (!t.ov || t.ovTick === undefined || t.ovTick >= newest) continue;
        const a = verAt(t, t.ovTick), b = verAt(t, newest);
        if (a !== null && b !== null && a !== b) { bad++; if (newest - t.ovTick > gap) gap = newest - t.ovTick; }
      }
      const noOv = PW.stats.noOv || 0;
      frames++;
      if (bad) { seamFrames++; seamTiles += bad; run += dt; if (run > runMax) runMax = run; if (gap > worstTicks) worstTicks = gap; } else run = 0;
      if (noOv) { noOvFrames++; noRun += dt; if (noRun > noRunMax) noRunMax = noRun; } else noRun = 0;
      if (now - t0 < secs * 1000) requestAnimationFrame(loop);
      else done({ frames, drawn: D.length, seamPct: +(seamFrames / frames * 100).toFixed(1), seamTilesPerFrame: +(seamTiles / Math.max(1, seamFrames)).toFixed(1), seamRunMs: Math.round(runMax), seamTicksMax: worstTicks,
        noOvPct: +(noOvFrames / frames * 100).toFixed(1), noOvRunMs: Math.round(noRunMax), ovMs: +((PW.stats.ovSum || 0) / Math.max(1, PW.stats.ovN || 0)).toFixed(1), workers: PW.stats.ovW });
    };
    requestAnimationFrame(loop);
  }), [SECS, !!process.env.PAN]);
  console.log(JSON.stringify(res));
  if (errors.length) { console.log('FEHLER', errors.slice(0, 5)); process.exitCode = 1; }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
