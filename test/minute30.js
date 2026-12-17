// Pixel version at minute 30 (plan 5, part A, 17.12.2026): Earth, 600 bots, 4x, the player either kept
// alive with «Unendlich Truppen» (inf=1) or left to fall (inf=0; KILL=1 throws its troops away from
// minute 8 on). At the minute: pictures per second, gap 50/95/99 %, script and task time per picture
// (Chrome's own counters), with and without the defeat card; PROF=1 adds a 10 s profile of the page.
//   python3 tools/build.py && node test/minute30.js [html=build/pixel.html] [inf=1] [out=build/minute30] [minute=30]
//   SEK=seconds per case (10); CHROME=1: the installed Chrome with its graphics card, window visible
//   (on a real PC; the container draws without one, its numbers say little about the GPU)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')), INF = (process.argv[3] || '1') === '1';
const OUT = path.resolve(process.argv[4] || path.join(__dirname, '..', 'build', 'minute30'));
const MINUTE = +(process.argv[5] || 30);
fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), log = (...a) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s]', ...a);
(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { channel: 'chrome', headless: false } : { args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => log('PAGEERROR', e.message));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.goto('file://' + HTML + '?karte=erde&mess=1');
  await page.waitForFunction(() => window.G && G.debug, null, { timeout: 120000 });
  await page.evaluate((inf) => { G.debug.cfg.bots = 600; G.debug.cfg.troops = inf; }, INF);
  // the bots slider is read at start: set it too
  await page.evaluate(() => { const b = document.getElementById('fBots'); if (b) { b.value = 600; b.dispatchEvent(new Event('input')); } });
  if (INF) await page.evaluate(() => { const c = document.getElementById('fTroops'); if (c && !c.checked) c.click(); });
  await page.click('#fStart');
  await page.waitForFunction(() => { const g = G.debug.game, h = document.getElementById('hud'), l = document.getElementById('lade'); return g && g.players.length > 5 && h && !h.hidden && !(l && !l.hidden); }, null, { timeout: 300000 });
  await page.evaluate(() => {
    const g = G.debug.game, W = g.W, x0 = Math.round(((G.EARTH_LON0 !== undefined ? 9.2 - G.EARTH_LON0 : 180) / 360) * W);
    let best = -1;
    for (let y = Math.round(g.H * 0.2); y < g.H * 0.5 && best < 0; y++) for (let dx = 0; dx < 60 && best < 0; dx += 3) { const t = y * W + x0 + dx; if (g.canSpawnAt(t) && !g.map.shore[t]) best = t; }
    G.debug.act({ k: 'spawn', t: best });
  });
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 120000 });
  await page.click('#bSpeed'); await page.click('#bSpeed');
  const info = await page.evaluate(() => { const g = G.debug.game; return { bots: g.players.filter((p) => p && p.type === G.PT.BOT).length, inf: g.opts.infiniteTroops, speed: document.getElementById('bSpeed').textContent }; });
  log('Start', JSON.stringify(info));
  // keep the player spreading (only with infinite troops), close nothing else
  const min = () => page.evaluate(() => { const g = G.debug.game; return (g.ticks - g.playStart) / 600; });
  let lastLog = -1;
  for (;;) {
    const m = await min();
    if (Math.floor(m) !== lastLog) {
      lastLog = Math.floor(m);
      const s = await page.evaluate(() => { const g = G.debug.game, h = g.human; return { alive: h.alive, tiles: h.tiles, players: g.players.filter((p) => p && p.alive).length, units: g.units ? g.units.length : -1, modal: !document.getElementById('modal').hidden, mess: (document.querySelector('div[style*="99999"]') || {}).textContent }; });
      log('Minute', m.toFixed(1), JSON.stringify(s));
    }
    if (m >= MINUTE) break;
    if (process.env.KILL && m > 8) await page.evaluate(() => {
      // throw every troop away at the neighbours, so the player is taken (the case «besiegt»)
      const g = G.debug.game, h = g.human; if (!h.alive) return;
      const W = g.W; let tgt = -1;
      for (const b of h.border) { for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && g.map.land[n] && g.owner[n] && g.owner[n] !== h.id && g.players[g.owner[n]].type !== G.PT.BOT) { tgt = n; break; } if (tgt >= 0) break; }
      if (tgt < 0) for (const b of h.border) { for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && g.map.land[n] && g.owner[n] !== h.id) { tgt = n; break; } if (tgt >= 0) break; }
      if (tgt >= 0) G.debug.host.exec(h.id, { k: 'strike', t: tgt, r: 1 }, () => {});
    });
    if (INF) await page.evaluate(() => {
      const g = G.debug.game, h = g.human; if (!h.alive) return;
      if (h.out.some((a) => a.active)) return;
      const W = g.W; let tgt = -1;
      for (const b of h.border) { for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && g.map.land[n] && g.owner[n] !== h.id) { tgt = n; break; } if (tgt >= 0) break; }
      if (tgt >= 0) G.debug.host.exec(h.id, { k: 'strike', t: tgt, r: 0.3 }, () => {});
    });
    await page.waitForTimeout(2000);
  }
  // zoom 6 on the player's land (or the middle of Europe when gone)
  async function measure(name) {
    await page.waitForTimeout(1500);
    const m0 = await cdp.send('Performance.getMetrics');
    const SEK = +process.env.SEK || 10;
    const r = await page.evaluate((SEK) => new Promise((res) => {
      const gaps = []; let last = performance.now(); const end = last + SEK * 1000;
      function f(now) { gaps.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else res(gaps); }
      requestAnimationFrame(f);
    }), SEK);
    const m1 = await cdp.send('Performance.getMetrics');
    const get = (m, k) => m.metrics.find((x) => x.name === k).value;
    const d = (k) => (get(m1, k) - get(m0, k)) * 1000;
    const g = r.slice(1).sort((a, b) => a - b), n = g.length, q = (p) => g[Math.min(n - 1, Math.floor(n * p))];
    const st = await page.evaluate(() => { const gm = G.debug.game, h = gm.human; return { alive: h.alive, tiles: h.tiles, players: gm.players.filter((p) => p && p.alive).length, modal: !document.getElementById('modal').hidden, mess: (document.querySelector('div[style*="99999"]') || {}).textContent, minute: ((gm.ticks - gm.playStart) / 600).toFixed(1) }; });
    const res = { name, frames: n, fps: +(n / SEK).toFixed(1), p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), p99: +q(0.99).toFixed(1), max: +g[n - 1].toFixed(1), over33: g.filter((x) => x > 33.4).length,
      scriptPerFrame: +(d('ScriptDuration') / n).toFixed(2), taskPerFrame: +(d('TaskDuration') / n).toFixed(2), layoutPerFrame: +(d('LayoutDuration') / n).toFixed(2), stylePerFrame: +(d('RecalcStyleDuration') / n).toFixed(2), ...st };
    log(JSON.stringify(res));
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    fs.appendFileSync(path.join(OUT, 'mess.jsonl'), JSON.stringify(res) + '\n');
    return res;
  }
  await page.evaluate(() => {
    const g = G.debug.game, v = G.debug.view, h = g.human;
    let t = -1; if (h.alive && h.border.size) t = h.border.values().next().value;
    if (t < 0) t = Math.round(g.H * 0.3) * g.W + Math.round(g.W * 0.52);
    const c = v.cam; v.fly = null; if (v.zoomStop) v.zoomStop(); c.z = 6; c.zw = undefined; c.x = t % g.W; c.y = (t / g.W) | 0; v.clampCam();
  });
  const alive = await page.evaluate(() => G.debug.game.human.alive);
  if (alive) {
    await page.evaluate(() => { document.getElementById('modal').hidden = true; });
    await measure('lebend-ohne-fenster');
    // the defeat card exactly as showEnd builds it (openModal is private): same element, same classes
    await page.evaluate(() => {
      const c = document.getElementById('modalCard');
      c.className = 'card panel';
      c.innerHTML = '<h2>Niederlage</h2><p>Dein Gebiet wurde vollständig erobert.</p><div class="facts"><div><small>Spielzeit</small><b>30:00</b></div><div><small>Eroberte Gegner</small><b>3</b></div><div><small>Dein Gebiet</small><b>0.0 %</b></div></div><button class="btn" type="button">Neues Spiel</button><button class="btn ghost" type="button">Zuschauen</button>';
      document.getElementById('modal').hidden = false;
    });
    await measure('lebend-mit-fenster-niederlage');
    await page.evaluate(() => { document.getElementById('modal').hidden = true; });
  } else {
    // alternate: the real defeat card (kept as built by showEnd) shown and hidden at the same moment
    for (let r = 0; r < 3; r++) {
      await page.evaluate(() => { document.getElementById('modal').hidden = false; });
      await measure('besiegt-mit-fenster-' + r);
      await page.evaluate(() => { document.getElementById('modal').hidden = true; });
      await measure('besiegt-ohne-fenster-' + r);
    }
  }
  if (process.env.PROF) {
    // 10 s CPU profile of the page (the main thread), self time per function
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
    await cdp.send('Profiler.start');
    await page.waitForTimeout(10000);
    const { profile } = await cdp.send('Profiler.stop');
    const dt = {}; const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    for (let i = 0; i < profile.samples.length; i++) { const id = profile.samples[i]; dt[id] = (dt[id] || 0) + (profile.timeDeltas[i] || 0); }
    const self = new Map(); let total = 0;
    for (const [id, us] of Object.entries(dt)) {
      const n = byId.get(+id), cf = n.callFrame, k = (cf.functionName || '(anon)') + ':' + (cf.lineNumber + 1);
      self.set(k, (self.get(k) || 0) + us); total += us;
    }
    // inclusive time: walk parents
    const parent = new Map(); for (const n of profile.nodes) for (const c of (n.children || [])) parent.set(c, n.id);
    const incl = new Map();
    for (const [id, us] of Object.entries(dt)) {
      const seen = new Set(); let cur = +id;
      while (cur !== undefined) { const n = byId.get(cur), cf = n.callFrame, k = (cf.functionName || '(anon)') + ':' + (cf.lineNumber + 1); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + us); } cur = parent.get(cur); }
    }
    const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => (v / 1e4).toFixed(1).padStart(6) + ' ms/s  ' + k).join('\n');
    const txt = 'total ' + (total / 1e4).toFixed(1) + ' ms/s (10 s)\n--- self ---\n' + top(self) + '\n--- inclusive ---\n' + top(incl);
    fs.writeFileSync(path.join(OUT, 'profil.txt'), txt); log('\n' + txt);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
