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
    await page.goto('file://' + path.join(__dirname, '..', 'build', file) + '?karte=welt&worker=0&rework=0');
    await page.waitForTimeout(800);
    await page.click('#fStart');
    await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 60000 });
    must(await page.evaluate(() => !!G.debug.game.lang), 'Langes Spiel');
    await page.evaluate(() => { const g = G.debug.game; for (let t = Math.floor(g.N / 3); t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { G.debug.act({ k: 'spawn', t: t }); break; } });
    await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 20000 });
    await page.waitForTimeout(800);
    const open = async () => { await page.evaluate(() => { G.ui.closeModal(); (document.querySelector('#hotbar [data-unis]') || document.getElementById('techFab')).click(); }); await page.waitForTimeout(250); };
    const uni = () => page.evaluate(() => {
      const b = document.querySelector('#techCard .tunirow .btn'), t = document.querySelector('#techCard .tunirow small');
      return { modal: G.ui.modalKind, can: !!b && !b.disabled, line: t ? t.textContent : '', top: document.getElementById('modalCard').scrollTop };
    });
    await open();
    let u = await uni();
    if (file === 'pixel.html') must(await page.evaluate(() => !document.querySelector('#hotbar [data-unis]')), 'Pixel-Version: kein Platz «Uni» in der Bauleiste (16.12.2026)');
    must(u.modal === 'tech', '«Uni» oder «Forschung» öffnet den Forschungsbaum');
    must(u.top === 0, 'der Baum steht oben');
    must(!u.can && /Zuerst eine Stadt/.test(u.line), 'ohne Stadt: ' + u.line);
    // a city, level 3
    await page.evaluate(() => {
      const g = G.debug.game, h = g.human, t = Math.round(h.nameY) * g.W + Math.round(h.nameX);
      h.gold = 2e6;   // (the start gold may not do for it)
      for (let i = 0; i < 1500 && !g.buildCheck(h, G.UT.CITY, t).ok; i++) { if (i % 100 === 0) g.exec(h.id, { k: 'strike', t: [...h.border].map((b) => b + 1).find((q) => !g.owner[q] && g.map.land[q]) || t, r: 0.3 }); g.tick(); }   // (land enough round the place)
      let at = t; if (!g.buildCheck(h, G.UT.CITY, t).ok) for (let q = 0; q < g.N; q++) if (g.owner[q] === h.id && g.buildCheck(h, G.UT.CITY, q).ok) { at = q; break; }   // the middle of the realm may be water or hill
      h.gold = 1e8; G.debug.act({ k: 'build', u: G.UT.CITY, t: at });
      for (let i = 0; i < 400; i++) g.tick();
      const c = h.units.find((x) => x.type === G.UT.CITY); if (c) c.level = 2;
      h.gold = 2e6;
    });
    await open();
    u = await uni();
    must(!u.can && u.line === 'Stadt zuerst auf Stufe 3 ausbauen (jetzt 2)', 'Stadt Stufe 2 (die erste Uni ab Stufe 3, Plan 3 Schritt 4): ' + u.line);
    await page.evaluate(() => { const h = G.debug.game.human; h.units.find((x) => x.type === G.UT.CITY).level = 6; h.gold = 100000; });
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
    // step 5: a name under every box; a locked box says why (the time left, or the research missing);
    // the three «or» pairs in frames with «oder»; «Infrastruktur» and «Totaler Krieg» apart; no
    // names overlapping; an «or» box says what it shuts out
    const tree = await page.evaluate(() => {
      const ks = [...document.querySelectorAll('#techCard .ncanvas .nk')];
      const name = (k) => { const n = k.querySelector('.nn'); return n ? n.firstChild.textContent : ''; };
      const why = (k) => { const n = k.querySelector('.nn small'); return n ? n.textContent : ''; };
      const n = ks.map((k) => k.querySelector('.nn').getBoundingClientRect());
      let clash = 0;
      for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) { const a = n[i], b = n[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) clash++; }
      const at = (id) => document.querySelector('#techCard [data-act="tsel:' + id + '"]').getBoundingClientRect();
      const locked = ks.filter((k) => k.classList.contains('lock'));
      return {
        n: ks.length, named: ks.every((k) => name(k).length > 1), locked: locked.length,
        lockWhy: locked.every((k) => /^in \d+ min$|^zuerst .+|^ausgeschlossen$/.test(why(k))), timed: locked.filter((k) => /^in \d+ min$/.test(why(k))).length,
        old: ks.some((k) => /\d+′/.test(k.textContent)),
        frames: [...document.querySelectorAll('#techCard .ncanvas .nor')].map((f) => f.textContent), clash,
        gap: at('total').left - at('infra').right, pairGap: at('heer3b').left - at('heer3a').right
      };
    });
    console.log('  Baum', JSON.stringify(tree));
    must(tree.n > 40 && tree.named, 'ein Name unter jedem Kästchen');
    must(tree.locked > 10 && tree.lockWhy && tree.timed > 5 && !tree.old, 'gesperrt mit Grund («in 12 min», «zuerst …»), kein «45′» mehr');
    must(tree.frames.length === 3 && tree.frames.every((f) => f === 'oder'), 'drei «oder»-Paare im Rahmen');
    must(tree.gap > tree.pairGap + 20, '«Infrastruktur» und «Totaler Krieg» stehen weiter auseinander als ein Paar');
    must(tree.clash === 0, 'keine Namen übereinander');
    await page.click('#techCard [data-act="tsel:heer3a"]');
    await page.waitForTimeout(250);
    must(await page.evaluate(() => /Entweder oder: .*«Apache»/.test(document.getElementById('tDetail').textContent)), 'ein «oder»-Kästchen sagt, was es ausschliesst');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'forschung_baum_' + file.replace('.html', '') + '.png') });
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
