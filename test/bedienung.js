// Plan 1, steps 2 and 3 (15.12.2026): the controls of the pixel version at every size (cfg.ui, 80 to
// 150 %) on three screens: nothing sticks out of the screen, nothing covers anything else (tools,
// rankings, troop panel, the buttons above it, the build bar, «Forschung»); the build bar shows a
// name under every picture, none cut off, in every group, and stands at the bottom where there is
// room. Needs the build (python3 tools/build.py) and Playwright.
//   node test/bedienung.js [ordner für Bilder]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const SHOTS = process.argv[2];
const SCREENS = [{ w: 1280, h: 760 }, { w: 1920, h: 1080 }, { w: 430, h: 932, phone: true }];
const STEPS = [80, 90, 100, 115, 130, 150];
const fails = [];
const must = (ok, what) => { if (!ok) { fails.push(what); console.log('FEHLER', what); } };
(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  for (const S of SCREENS) {
    const ctx = await browser.newContext(S.phone ? { viewport: { width: S.w, height: S.h }, isMobile: true, hasTouch: true } : { viewport: { width: S.w, height: S.h } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?karte=welt');
    await page.waitForTimeout(800);
    await page.click('#fStart');
    await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 60000 });
    await page.evaluate(() => { const g = G.debug.game; for (let t = Math.floor(g.N / 3); t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) { G.debug.act({ k: 'spawn', t: t }); break; } });
    await page.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 20000 });
    await page.waitForTimeout(2000);
    for (const step of STEPS) {
      await page.evaluate((v) => G.ui.setUi(v), step);
      await page.waitForTimeout(250);
      const r = await page.evaluate(() => {
        const W = innerWidth, H = innerHeight, out = [];
        const box = (id) => { const e = document.getElementById(id); if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 ? { id, l: b.left, t: b.top, r: b.right, b: b.bottom } : null; };
        const all = ['tools', 'lb', 'ctrl', 'brushBtns', 'techFab', 'hotbar'].map(box).filter(Boolean);
        for (const a of all) if (a.l < -1 || a.t < -1 || a.r > W + 1 || a.b > H + 1) out.push(a.id + ' ragt aus dem Bild');
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
          const a = all[i], b = all[j];
          if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) out.push(a.id + ' überdeckt ' + b.id);
        }
        return { out, fit: G.ui.uiFit, n: all.length, hot: box('hotbar'), ctrl: box('ctrl') };
      });
      console.log(S.w + '×' + S.h, step + ' %', 'passt', r.fit.join('/'), r.out.length ? r.out.join(', ') : 'ok');
      must(r.out.length === 0, S.w + '×' + S.h + ' ' + step + ' %: ' + r.out.join(', '));
      must(r.fit.every((f) => f <= step), 'nie grösser als gewählt');
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'bedienung_' + S.w + 'x' + S.h + '_' + step + '.png') });
    }
    if (!S.phone) {
      await page.evaluate(() => G.ui.setUi(100));
      await page.waitForTimeout(250);
      // the build bar: a name under every picture in each of the four groups, none cut off
      for (let gi = 0; gi < 4; gi++) {
        const hb = await page.evaluate(() => [...document.querySelectorAll('#hotbar .hk')].map((e) => { const n = e.querySelector('.hn'); return { name: n ? n.textContent : '', cut: !!n && n.scrollWidth > n.clientWidth + 1 }; }));
        console.log('  Bauleiste Gruppe ' + (gi + 1) + ':', hb.map((x) => x.name + (x.cut ? ' (abgeschnitten)' : '')).join(', '));
        must(hb.length > 2 && hb.every((x) => x.name && !x.cut), 'Bauleiste Gruppe ' + (gi + 1) + ': jeder Knopf mit ganzem Namen');
        await page.keyboard.press('r');
        await page.waitForTimeout(250);
      }
      // at 100 % on these screens the bar stands at the bottom, beside the troop panel
      const r = await page.evaluate(() => { const h = document.getElementById('hotbar').getBoundingClientRect(); return { bottom: innerHeight - h.bottom, mid: (h.left + h.right) / 2 / innerWidth }; });
      console.log('  Bauleiste unten', Math.round(r.bottom), 'px, Mitte bei', Math.round(r.mid * 100), '%');
      must(r.bottom < 12, 'die Bauleiste steht unten');
    }
    // the size stays after a new start (saved in cfg.ui)
    await page.evaluate(() => G.ui.setUi(130));
    must(await page.evaluate(() => JSON.parse(localStorage.getItem('grenzland.v1')).ui === 130), 'die Stufe ist gespeichert');
    await page.evaluate(() => G.ui.setUi(100));
    must(errors.length === 0, 'Fehler auf der Seite: ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(fails.length ? fails.length + ' Fehler' : 'alles ok');
  process.exitCode = fails.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
