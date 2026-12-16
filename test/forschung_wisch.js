// The info panel of the research window is swiped aside and back (16.12.2026): real touches on a phone,
// upright and across, and the mouse on a computer; it stays away when the window opens again; a tap on a
// button in it still works, a swipe up or down does not put it away. Needs the build and Playwright.
//   node test/forschung_wisch.js [ordner für Bilder]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), SHOTS = process.argv[2];
const fails = [], must = (ok, what) => { if (!ok) fails.push(what); console.log(ok ? 'ok' : 'FEHLER', what); };
(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  for (const [name, vp, touch] of [['hoch', { width: 440, height: 956 }, true], ['quer', { width: 956, height: 440 }, true], ['computer', { width: 1600, height: 900 }, false]]) {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
    page.on('pageerror', (e) => must(false, name + ': ' + e.message));
    await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?karte=welt&worker=0');
    await page.waitForTimeout(800);
    await page.click('#fStart');
    await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 60000 });
    await page.evaluate(() => { const g = G.debug.game; for (let t = Math.floor(g.N / 3); t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { G.debug.act({ k: 'spawn', t: t }); break; } });
    await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 20000 });
    const open = async () => { await page.evaluate(() => { G.ui.closeModal(); document.getElementById('techFab').click(); }); await page.waitForTimeout(300); };
    const has = () => page.evaluate(() => ({ side: !!document.querySelector('#techCard .nside'), tab: !!document.querySelector('#techCard .ntab') }));
    const swipe = async (sel, dx, dy) => {
      const b = await page.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, Math.min(innerHeight - 30, Math.max(20, r.top + Math.min(60, r.height / 2)))]; }, sel);
      const at = (i) => [{ x: b[0] + dx * i / 8, y: b[1] + dy * i / 8 }];
      if (touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) }); else { await page.mouse.move(b[0], b[1]); await page.mouse.down(); }
      for (let i = 1; i <= 8; i++) { if (touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) }); else await page.mouse.move(at(i)[0].x, at(i)[0].y); await page.waitForTimeout(25); }
      if (touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await page.mouse.up();
      await page.waitForTimeout(400);
    };
    await open();
    await page.evaluate(() => document.querySelector('#techCard [data-act="tsel:heer3a"]').click()); await page.waitForTimeout(200);
    let h = await has(); must(h.side && !h.tab, name + ': das Kästchen ist da');
    await swipe('#techCard .nside', 25, 0); h = await has(); must(h.side, name + ': ein kleiner Zug lässt es stehen');
    must(await page.evaluate(() => { const e = document.querySelector('#techCard .nside'); return !e.style.transform; }), name + ': und es rutscht zurück');
    await swipe('#techCard .nside', 0, -90); h = await has(); must(h.side, name + ': hoch wischen blättert nur');
    await swipe('#techCard .nside', 120, 0); h = await has(); must(!h.side && h.tab, name + ': weggewischt, die Lasche bleibt');
    must(await page.evaluate(() => /Warthog/.test(document.querySelector('#techCard .ntab').textContent)), name + ': die Lasche nennt das gewählte Kästchen');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'wisch_' + name + '_weg.png') });
    await open(); h = await has(); must(h.tab, name + ': bleibt weg beim nächsten Öffnen');
    await swipe('#techCard .ntab', -60, 0); h = await has(); must(h.side, name + ': hergewischt');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'wisch_' + name + '_da.png') });
    const tap = async (sel) => { await page.locator(sel).scrollIntoViewIfNeeded(); if (touch) await page.tap(sel); else await page.click(sel); await page.waitForTimeout(300); };
    await tap('#techCard .nhide'); h = await has(); must(h.tab, name + ': der Pfeil räumt es weg');
    await tap('#techCard .ntab'); h = await has(); must(h.side, name + ': Antippen der Lasche holt es zurück');
    await ctx.close();
  }
  await browser.close();
  console.log(fails.length ? fails.length + ' Fehler' : 'alles ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
