// Plan 5, step 1.5: bursts on the screen in the Langes Spiel with cells (?zellen=1, WebGL in software). The own
// realm strikes its neighbour every IV ms (default 6000); per tenth of a second, while the front moves, how many
// tiles the soft display flips: no wave, a fixed wave of 0.35 s or 1 s, and the wave by the front's tempo.
// Usage after the build: node test/schuebe.js (IV=1500 for a busier front). Prints the spread (sd / mean).
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 760 } })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + path.resolve('build/index.html') + '?karte=welt&zellen=1&gl=1');
  await page.waitForTimeout(800);
  await page.click('#fMode [data-id="lang"]'); await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5 && G.debug.view.glm, null, { timeout: 120000 });
  await page.evaluate(() => { const g = G.debug.game; for (let t = 0; t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { G.debug.act({ k: 'spawn', t: t }); break; } });
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 60000 });
  // (since 23.12.2026 the border travels, src/06a_front.js: a piece and how long it takes to go over)
  await page.evaluate(() => { window.__P = []; const P = G.Front.prototype, mk = P.mark;
    P.mark = function (t, now) { const on = mk.call(this, t, now); if (on && this.g.owner[t] === G.debug.game.human.id) { const b = ((((t / this.W) | 0) / 4) | 0) * this.BW + (((t % this.W) / 4) | 0); window.__P.push(performance.now(), this.cells[b * 4 + 3]); } return on; }; });
  await page.evaluate((IV) => setInterval(() => { const g = G.debug.game, h = g.human; if (!h || !h.alive) return; const W = g.W; let tgt = -1;
    for (const b of h.border) { for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && g.map.land[n] && g.owner[n] !== h.id) { tgt = n; break; } if (tgt >= 0) break; }
    if (tgt >= 0) G.debug.host.exec(h.id, { k: 'strike', t: tgt, r: 0.2 }, () => {}); }, IV), +(process.env.IV || 6000));
  await page.waitForTimeout(45000);
  const P = await page.evaluate(() => window.__P);
  const cv = (fixed) => { if (P.length < 20) return null; const t0 = P[0], t1 = P[P.length - 2] + 1000; const fr = []; let prev = 0;
    for (let t = t0; t <= t1; t += 1000 / 60) { let s = 0; for (let i = 0; i < P.length; i += 2) { const d = fixed ? fixed : P[i + 1], a = (t - P[i]) / d; s += a <= 0 ? 0 : a >= 1 ? 16 : 16 * a; } fr.push(s - prev); prev = s; }
    // in tenths of a second, as the eye sees it (a frame alone: 0 or 16)
    // only while the front moves: a tenth with a piece taken in the half second before and after
    const bin = []; for (let i = 0; i + 6 <= fr.length; i += 6) { const tm = t0 + (i + 3) * 1000 / 60; let on = false;
      for (let j = 0; j < P.length && !on; j += 2) if (Math.abs(P[j] - tm) < 500) on = true; if (on) bin.push(fr.slice(i, i + 6).reduce((x, y) => x + y, 0)); }
    const m = bin.reduce((x, y) => x + y, 0) / bin.length, sd = Math.sqrt(bin.reduce((x, y) => x + (y - m) * (y - m), 0) / bin.length);
    return { stuecke: P.length / 2, sekunden: ((t1 - t0) / 1000).toFixed(1), mittel: m.toFixed(1), streuung: (sd / m).toFixed(2) }; };
  console.log('ohne Welle', JSON.stringify(cv(1))); console.log('fest 0.35 s', JSON.stringify(cv(350))); console.log('fest 1 s', JSON.stringify(cv(1000))); console.log('nach Tempo', JSON.stringify(cv(0))); console.log('Fehler', errors.length); const h = {}; for (let i = 1; i < P.length; i += 2) { const k = Math.round(P[i] / 100) * 100; h[k] = (h[k] || 0) + 1; } console.log('Dauer', JSON.stringify(h)); const gp = {}; for (let i = 2; i < P.length; i += 2) { const k = Math.min(2000, Math.round((P[i] - P[i - 2]) / 50) * 50); gp[k] = (gp[k] || 0) + 1; } console.log('Abstand', JSON.stringify(gp));
  await browser.close();
})();
