// Plan 1, steps 4 and 5 (15.12.2026): the research tree of «Langes Spiel», in the pixel version and in
// the normal one. Step 4: «Uni» in the build bar opens the tree at once; without a university it shows
// «Uni bauen» at the top, with the city it goes into or why it cannot (no city, level too low, too
// little gold); the button builds it; «Unis verwalten» opens the table of the cities; the tree opens
// at its top. Needs the build (python3 tools/build.py) and Playwright.
//   node test/forschung.js [ordner für Bilder]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const SHOTS = process.argv[2];
const fails = [];
const must = (ok, what) => { if (!ok) { fails.push(what); console.log('FEHLER', what); } else console.log('ok', what); };
(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  for (const file of ['pixel.html', 'index.html']) {
    console.log('--', file);
    const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => { const c = JSON.parse(localStorage.getItem('grenzland.v1') || '{}'); c.mode = 'lang'; localStorage.setItem('grenzland.v1', JSON.stringify(c)); });
    await page.goto('file://' + path.join(__dirname, '..', 'build', file) + '?karte=welt&worker=0');
    await page.waitForTimeout(800);
    await page.click('#fStart');
    await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 60000 });
    must(await page.evaluate(() => !!G.debug.game.lang), 'Langes Spiel');
    await page.evaluate(() => { const g = G.debug.game; for (let t = Math.floor(g.N / 3); t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { G.debug.act({ k: 'spawn', t: t }); break; } });
    await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 20000 });
    await page.waitForTimeout(800);
    const open = async () => { await page.evaluate(() => { G.ui.closeModal(); document.querySelector('#hotbar [data-unis]').click(); }); await page.waitForTimeout(250); };
    const uni = () => page.evaluate(() => {
      const b = document.querySelector('#techCard .tunirow .btn'), t = document.querySelector('#techCard .tunirow small');
      return { modal: G.ui.modalKind, can: !!b && !b.disabled, line: t ? t.textContent : '', top: document.getElementById('modalCard').scrollTop };
    });
    await open();
    let u = await uni();
    must(u.modal === 'tech', '«Uni» öffnet den Forschungsbaum');
    must(u.top === 0, 'der Baum steht oben');
    must(!u.can && /Zuerst eine Stadt/.test(u.line), 'ohne Stadt: ' + u.line);
    // a city, level 3
    await page.evaluate(() => {
      const g = G.debug.game, h = g.human, t = Math.round(h.nameY) * g.W + Math.round(h.nameX);
      G.debug.act({ k: 'build', u: G.UT.CITY, t: t });
      for (let i = 0; i < 400; i++) g.tick();
      const c = h.units.find((x) => x.type === G.UT.CITY); if (c) c.level = 3;
      h.gold = 2e6;
    });
    await open();
    u = await uni();
    must(!u.can && u.line === 'Stadt zuerst auf Stufe 5 ausbauen (jetzt 3)', 'Stadt Stufe 3: ' + u.line);
    await page.evaluate(() => { const h = G.debug.game.human; h.units.find((x) => x.type === G.UT.CITY).level = 6; h.gold = 500000; });
    await open();
    u = await uni();
    must(!u.can && /Zu wenig Gold/.test(u.line), 'zu wenig Gold: ' + u.line);
    await page.evaluate(() => { G.debug.game.human.gold = 3e6; });
    await open();
    u = await uni();
    must(u.can && /grössten Stadt \(Stufe 6\)/.test(u.line), 'möglich: ' + u.line);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'forschung_uni_' + file.replace('.html', '') + '.png') });
    await page.click('#techCard .tunirow .btn');
    await page.waitForTimeout(500);
    must(await page.evaluate(() => G.debug.game.human.units.filter((x) => x.uni).length === 1 && G.ui.modalKind === 'tech' && !document.querySelector('#techCard .tunirow')), '«Uni bauen» baut sie, der Baum bleibt offen');
    await page.click('#techCard .tmanage');
    await page.waitForTimeout(250);
    must(await page.evaluate(() => G.ui.modalKind === 'unis'), '«Unis verwalten» öffnet die Tabelle');
    must(errors.length === 0, 'keine Fehler auf der Seite ' + errors.join(' | '));
    await page.context().close();
  }
  await browser.close();
  console.log(fails.length ? fails.length + ' Fehler' : 'alles ok');
  process.exitCode = fails.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
