// Mode «Markt» of the version «Rohstoffe» in the browser (doku/markt.md): chosen on the start
// screen, the market bar at the top, a takeover with its bar on the map and in the card of the
// country, the price of oil rising while the field is offline, income once it is taken, the curve
// with its reason, a factory without gold standing still, the «?» panel. Phone or desktop.
//   node test/markt_ui.js [desktop] [worker]   (pictures in build/mk_*.png; «worker»: the game runs
//   in the worker as in the real page, only the parts that need no direct access are checked)
let pw;
try { pw = require('/opt/npm-tools/node_modules/playwright'); } catch (e) { pw = require('playwright'); }
const fs = require('fs'), path = require('path');
const out = (n) => path.join(__dirname, '..', 'build', n);
(async () => {
  const mobile = process.argv.indexOf('desktop') < 0, worker = process.argv.indexOf('worker') >= 0, tag = (mobile ? 'm' : 'd') + (worker ? 'w' : '');
  const browser = await pw.chromium.launch(fs.existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] } : {});
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 760 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message + '\n' + (e.stack || '')));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
  const must = (ok, what) => { if (!ok) { errors.push('FAILED: ' + what); console.log('FAILED', what); } else console.log('ok', what); };
  await page.goto('file://' + out('rohstoffe.html') + '?karte=erde' + (worker ? '' : '&worker=0'));
  await page.waitForTimeout(800);
  must(await page.evaluate(() => !!document.getElementById('fEcon')), 'the start screen offers the economy');
  await page.click('#fEcon [data-id="markt"]');
  must(/Markt/.test(await page.textContent('#fStart small')), 'the start button says «Markt»');
  await page.screenshot({ path: out(`mk_${tag}_0start.png`) });
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5 && G.debug.game.mk, null, { timeout: 120000 });
  must(await page.evaluate(() => G.debug.game.markt && !G.debug.game.res), 'the game runs the market, not the deposits');
  must(await page.evaluate(() => !document.getElementById('mkBar').hidden && document.querySelectorAll('#mkBar [data-mk]').length === 7), 'the market bar shows seven goods');
  // start next to the big oil field of Saudi Arabia
  const plant = await page.evaluate(() => {
    const g = G.debug.game, ps = g.map.plants, k = g.map.countries.find((c) => c && c.iso === 'SA');
    const i = k.mkPlants.find((j) => ps[j].size === 3), p = ps[i], W = g.W;
    let t = -1;
    for (let r = 4; r < 40 && t < 0; r += 2) for (let a = 0; a < 6.28 && t < 0; a += 0.3) { const q = Math.round(p.y + Math.sin(a) * r) * W + Math.round(p.x + Math.cos(a) * r); if (g.canSpawnAt(q) && !g.map.shore[q]) t = q; }
    G.debug.act({ k: 'spawn', t: t });
    return { i, x: p.x, y: p.y, t: p.t };
  });
  await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 30000 });
  await page.evaluate((p) => { const v = G.debug.view; v.cam.z = 5; v.flyTo(p.x, p.y, 5); }, plant);
  await page.waitForTimeout(1500);
  if (!worker) {
    // the own land reaches the oil field: the takeover begins
    const before = await page.evaluate((p) => {
      const g = G.debug.game, h = g.human, W = g.W;
      g.immuneUntil = 1e9;
      for (let k = 0; k < 20; k++) g.tick();
      const tgt = g.mk.tgt[0];
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const t = p.t + dy * W + dx; if (g.map.land[t]) g.conquer(h, t); }
      for (let k = 0; k < 25; k++) g.tick();
      while (g.ticks % 10) g.tick();
      // the supply of oil is the oil fields online, without this one (other fields come and go too,
      // so the price itself is checked headless, in test/markt.js)
      let on = 0;
      g.map.plants.forEach((q, j) => { if (q.g === 0 && !g.mk.cap[j]) on += q.size; });
      return { tgt, cap: g.mk.cap[p.i] === h.id, sup: g.mk.sup[0], on };
    }, plant);
    must(before.cap, 'the takeover of the oil field began');
    must(before.sup === before.on, 'the field in its takeover adds nothing to the supply of oil (' + before.sup + ' = ' + before.on + ')');
    const sx = await page.evaluate((p) => { const v = G.debug.view, z = v.cam.z; return { x: (p.x + 0.5 - v.cam.x) * z + v.cw / 2, y: (p.y + 0.5 - v.cam.y) * z + v.ch / 2, z }; }, plant);
    console.log('plant on screen at', JSON.stringify(sx));
    await page.evaluate(() => { const g = G.debug.game; for (let k = 0; k < 150; k++) g.tick(); });
    await page.waitForTimeout(600);
    // the card of the country
    await page.evaluate((p) => G.Markt.pick(G.debug.game, p.t), plant);
    await page.waitForTimeout(400);
    const card = await page.textContent('#land');
    must(/Saudi/.test(card) && /Übernahme/.test(card), 'the card shows the takeover: ' + card.slice(0, 120));
    must(await page.evaluate(() => !!document.querySelector('#land .mkProg')), 'the card shows the loading bar');
    // the curve of oil and why
    await page.click('#mkBar [data-mk="0"]');
    await page.waitForTimeout(300);
    const why = await page.textContent('#mkPop .mkWhy');
    must(/Saudi|übernommen/.test(why), 'the curve says why: ' + why);
    await page.screenshot({ path: out(`mk_${tag}_1takeover.png`) });
    // the takeover finishes: income
    const done = await page.evaluate((p) => { const g = G.debug.game; for (let k = 0; k < 500; k++) g.tick(); return { hold: g.mk.hold[p.i] === g.human.id, earn: g.human.mkEarn | 0, rate: g.goldRate(g.human) }; }, plant);
    must(done.hold && done.earn > 0, 'after the takeover the field pays: +' + done.earn + '/s');
    await page.waitForTimeout(500);
    must(/dein/.test(await page.textContent('#land')), 'the card says the field is yours');
    // a factory without gold stands still (grey)
    const fab = await page.evaluate(() => {
      const g = G.debug.game, h = g.human;
      g.opts.instantBuild = true; h.gold = 5e7;
      let ft = -1;
      g.forTiles(h, (t) => { if (ft < 0 && g.map.ctile[t] && !g.structNear(t, g.R.structDist)) ft = t; });
      const u = g.build(h, G.UT.FACTORY, ft);
      for (let k = 0; k < 12; k++) g.tick();
      u.level = 5;
      const ware = G.MK_GOODS[g.marktFab(u)].id;
      h.gold = 0;
      for (let k = 0; k < 21; k++) g.tick();
      return { ware, still: !!u.mkStall, x: u.x, y: u.y };
    });
    console.log('factory makes', fab.ware);
    must(fab.ware === 'med', 'a factory in Saudi Arabia makes medicines');
    await page.evaluate((f) => G.debug.view.flyTo(f.x, f.y, 5), fab);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: out(`mk_${tag}_2factory.png`) });
    console.log('factory stands still without gold:', fab.still);
  } else {
    await page.waitForTimeout(4000);
    must(await page.evaluate(() => G.debug.game.mk.hn > 0), 'the market counts in the worker and the mirror sees it');
    await page.click('#mkBar [data-mk="1"]');
    await page.waitForTimeout(1500);
    must(await page.evaluate(() => !document.getElementById('mkPop').hidden && /\S/.test(document.querySelector('#mkPop .mkWhy').textContent)), 'the curve opens with a reason');
    await page.screenshot({ path: out(`mk_${tag}_1bar.png`) });
  }
  // the «?» explains the mode
  await page.click(mobile ? '#bKeys' : '#mkBar .mkQ');   // on a phone the bar leaves the «?» to the tools
  await page.waitForTimeout(300);
  must(/Modus Markt/.test(await page.textContent('#keysPanel')), 'the «?» explains the mode');
  await page.screenshot({ path: out(`mk_${tag}_3help.png`) });
  // no sideways scrolling of the page
  must(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'nothing sticks out sideways');
  await browser.close();
  if (errors.length) { console.log(errors.join('\n')); process.exit(1); }
  console.log('OK');
})();
