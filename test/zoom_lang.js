// How long one picture takes late in a game, zoomed out against zoomed in, and which part of the
// drawing the time goes to. Plays TICKS ticks fast (no worker), then draws.   First `python3 tools/build.py`.
//   node test/zoom_lang.js [karte] [ticks]      MODE=lang for «Langes Spiel», CPU=4 slows the page like a phone
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const [MAP, TICKS] = [process.argv[2] || 'welt', +(process.argv[3] || 6000)];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto('file://' + (process.env.HTML || path.join(__dirname, '..', 'build', 'index.html')) + '?karte=' + MAP + '&worker=0' + (process.env.Q || ''));
  await page.waitForTimeout(800);
  if (process.env.MODE) await page.evaluate((m) => { const b = document.querySelector('#fMode [data-id="' + m + '"]'); if (b) b.click(); }, process.env.MODE);
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 300000 });
  await page.evaluate(() => { const g = G.debug.game; for (let t = 0; t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { g.spawn(g.human, t); break; } });
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 60000 });
  await page.evaluate((n) => { const g = G.debug.game; for (let i = 0; i < n; i++) g.tick(); G.debug.view.flush(); G.debug.view.placeNames(); G.ui.setPaused(true); }, TICKS);
  if (process.env.CPU) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU });
  const cdp = await ctx.newCDPSession(page);
  if (process.env.PROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  const r = await page.evaluate(() => {
    const g = G.debug.game, v = G.debug.view, P = G.View ? G.View.prototype : Object.getPrototypeOf(v);
    const parts = {};
    for (const k of Object.keys(P)) if (/^draw[A-Z]|^shadeScan$|^fogScan$|^checkAllies$/.test(k) && typeof P[k] === 'function') {
      const f = P[k]; P[k] = function () { const t = performance.now(); const r = f.apply(this, arguments); parts[k] = (parts[k] || 0) + performance.now() - t; return r; };
    }
    const out = {};
    const time = (name, z, n) => {
      v.fly = null; v.cam.z = z; v.cam.x = g.map.W / 2; v.cam.y = g.map.H / 2; v.clampCam();
      for (let i = 0; i < 3; i++) v.draw(0.5, performance.now());
      for (const k in parts) parts[k] = 0;
      // (10.12.2026) each picture painted before the next: without it the browser gathers the drawing of
      // many pictures and paints them all at once, without a graphics card on the processor, in whichever
      // drawing call comes then (zz 1.5 to 3.8: 90 to 100 ms «in drawStructures», never so in a browser).
      // The painting (getImageData forces it) is counted apart: «malen».
      let tot = 0, paint = 0;
      for (let i = 0; i < n; i++) {
        const a = performance.now(); v.draw(0.5, performance.now() + i * 16); const b = performance.now();
        v.ctx.getImageData(0, 0, 1, 1); paint += performance.now() - b; tot += b - a;
      }
      tot /= n; paint /= n;
      const top = Object.entries(parts).map(([k, x]) => [k, x / n]).filter((e) => e[1] > 0.05).sort((a, b) => b[1] - a[1]).slice(0, 8).map((e) => e[0] + ' ' + e[1].toFixed(2));
      out[name] = { ms: +tot.toFixed(2), paint: +paint.toFixed(1), zz: +(v.cam.z * (g.S || 1)).toFixed(2), top: top };
    };
    v.fit(); const zf = v.cam.z;
    time('ganz', zf, 30); time('weit', zf * 2, 30); time('mittel', zf * 5, 30); time('nah', zf * 15, 30);
    const units = g.units.filter((u) => u.active).length, structs = g.structAt.size, alive = g.players.filter((p) => p && p.alive).length;
    return { ticks: g.ticks, units, structs, alive, out };
  });
  // real pictures through the browser (with raster and compositing): gaps between frames at each zoom
  for (const f of [1, 1.4, 2, 3, 5, 15]) {
    await page.evaluate((f) => { const v = G.debug.view, g = G.debug.game; v.fit(); const z = v.cam.z * f; v.fly = null; v.cam.z = z; v.clampCam(); window.__gap = []; let l = performance.now(); const lp = (n) => { window.__gap.push(n - l); l = n; if (window.__gap.length < 400) requestAnimationFrame(lp); }; requestAnimationFrame(lp); }, f);
    await page.waitForTimeout(2500);
    const q = await page.evaluate(() => { const s = window.__gap.slice(5).sort((a, b) => a - b); const v = G.debug.view, g = G.debug.game; return { zz: +(v.cam.z * (g.S || 1)).toFixed(2), n: s.length, mittel: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), max: +s[s.length - 1].toFixed(1), gl: !!v.glm }; });
    console.log('Bildabstand x' + f, JSON.stringify(q));
  }
  if (process.env.PROF) {
    const prof = (await cdp.send('Profiler.stop')).profile, byId = {}, cnt = {}, self = {}; let tot = 0;
    for (const n of prof.nodes) byId[n.id] = n;
    for (let i = 0; i < prof.samples.length; i++) cnt[prof.samples[i]] = (cnt[prof.samples[i]] || 0) + (prof.timeDeltas[i] || 0);
    for (const id in cnt) { const f = byId[id].callFrame, k = (f.functionName || '(anon)') + ' :' + (f.lineNumber + 1); self[k] = (self[k] || 0) + cnt[id]; tot += cnt[id]; }
    for (const [k, x] of Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log((x / tot * 100).toFixed(1).padStart(5) + ' %  ' + k);
  }
  console.log(MAP, process.env.MODE || 'klassisch', 'Ticks', r.ticks, 'Einheiten', r.units, 'Gebäude', r.structs, 'Reiche', r.alive);
  for (const k in r.out) console.log(k.padEnd(7), String(r.out[k].ms).padStart(7), 'ms  malen', String(r.out[k].paint).padStart(5), 'ms  zz', r.out[k].zz, ' ', r.out[k].top.join(' | '));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
