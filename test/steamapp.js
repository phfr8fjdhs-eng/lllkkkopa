// Steam version, title screen and controls: the page loads without errors, the menu works with keyboard and mouse, the
// settings are kept, a game starts from the title and ends there again, and the bars of the game do not cover each other.
//   python3 tools/build.py steam && node test/steamapp.js [folder for pictures] [1280x720,1920x1080,3840x2160] [titel|menue|spiel]
// WebGL runs in software here, so the live picture behind the title stands still (src/06z_steam_szene.js, quiet).
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), dir = process.argv[2] || '', sizes = (process.argv[3] || '1280x720,1920x1080,3840x2160').split(',').map((s) => s.split('x').map(Number)), part = process.argv[4] || '';
const url = 'file://' + path.resolve(__dirname, '../app/spiel/steam.html');
let bad = 0; const ok = (v, t) => { console.log((v ? 'ok     ' : 'FEHLER ') + t); if (!v) bad++; };
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const page = async (w, h, q, bridge) => { const p = await b.newPage({ viewport: { width: w, height: h } }); p.bad = []; p.on('pageerror', (e) => p.bad.push(e.stack || e.message)); if (bridge) await p.addInitScript(() => { window.told = []; window.grenzland = { ende: () => window.told.push('ende'), vollbild: (v) => window.told.push('voll:' + v), ereignis: (n) => window.told.push(n), info: () => Promise.resolve({ version: '9.9.9', voll: true, steam: { an: false } }), beiVollbild: () => {} }; }); await p.goto(url + '?worker=0&titelbild=0&karte=welt' + (q || '')); await p.waitForFunction(() => globalThis.G && G.Steam && G.Steam.titel && document.querySelector('.stStart'), null, { timeout: 60000 }); return p; };
  const shot = async (p, n) => { if (!dir) return; fs.mkdirSync(dir, { recursive: true }); await p.screenshot({ path: path.join(dir, 'steamapp_' + n + '.png') }); };
  const inside = (p, sel) => p.evaluate((sel) => Array.from(document.querySelectorAll(sel)).filter((e) => e.offsetParent !== null).filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map((e) => e.id || e.className), sel);

  // ---------- title, on every size ----------
  if (!part || part === 'titel') for (const [w, h] of sizes) {
    const p = await page(w, h, '', true), n = w + 'x' + h;
    ok((await inside(p, '.stLogo,.stItem,.credit')).length === 0, n + ': Logo, Menü und Quellenangabe ganz im Bild');
    const over = await p.evaluate(() => { const L = ['.stHead', '.stNav', '.stBase'].map((s) => document.querySelector(s).getBoundingClientRect()); return L[0].bottom > L[1].top + 1 || L[1].bottom > L[2].top + 1; }); ok(!over, n + ': Logo, Menü und Fuss getrennt');
    const cr = await p.evaluate(() => { const c = document.querySelector('.credit'), s = getComputedStyle(c); return /Natural Earth/.test(c.textContent) && +s.opacity === 1 && parseFloat(s.fontSize) >= 12; }); ok(cr, n + ': Quellenangabe der Karten lesbar');
    await p.click('#stNeu'); await p.waitForTimeout(350); ok((await inside(p, '#fStart,#fHost,.stBack,.stPlanHead')).length === 0, n + ': Knöpfe im Formular sichtbar'); await shot(p, 'formular_' + n); await p.close();
  }

  // ---------- keyboard and mouse, with the bridge of the program ----------
  let p; if (!part || part === 'menue') {
  p = await page(1600, 900, '', true); const now = () => p.evaluate(() => (document.activeElement || {}).id);
  await p.keyboard.press('ArrowDown'); ok(await now() === 'stNeu', 'Pfeil nach unten: erster Eintrag'); await p.keyboard.press('ArrowDown'); ok(await now() === 'stCamp', 'nochmals: zweiter Eintrag'); await p.keyboard.press('ArrowUp');
  await p.keyboard.press('Enter'); await p.waitForTimeout(300); ok(await p.evaluate(() => G.Steam.titel.view) === 'plan', 'Enter öffnet «Neues Spiel»'); ok(await now() === 'fStart', '«Spiel starten» ist gewählt');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(await p.evaluate(() => G.Steam.titel.view) === 'menu', 'Esc geht zurück'); ok(await p.evaluate(() => document.querySelector('.stPlan').inert), 'das geschlossene Formular ist nicht mit Tab erreichbar');
  for (const [id, has] of [['stCamp', '.lvGrid'], ['stNews', '.nwItem'], ['stHelp', '[data-act=start]'], ['stSet', '.stGrafik']]) { await p.click('#' + id); await p.waitForTimeout(150); ok(await p.evaluate((s) => !!document.querySelector('#modalCard ' + s), has), id + ' öffnet seine Seite'); if (id !== 'stSet') { await p.evaluate(() => G.ui.showStart()); await p.waitForTimeout(80); } }
  await p.click('#stGuete [data-q=medium]'); await p.evaluate(() => { const e = document.getElementById('stWack'); e.value = 40; e.dispatchEvent(new Event('input')); });
  ok(await p.evaluate(() => G.Steam.guete === 'medium' && G.Steam.wackeln === 0.4 && JSON.parse(localStorage.getItem('grenzland.steam')).guete === 'medium'), 'Steam-Grafik wirkt sofort und bleibt gespeichert'); await shot(p, 'einstellungen');
  await p.reload(); await p.waitForFunction(() => document.querySelector('.stStart'), null, { timeout: 60000 }); ok(await p.evaluate(() => G.Steam.guete === 'medium' && G.Steam.wackeln === 0.4), 'nach dem Neuladen noch da');
  await p.click('#stEnde'); ok(await p.evaluate(() => !window.told.includes('ende')), '«Spiel verlassen» fragt zuerst'); await p.click('#stEnde'); ok(await p.evaluate(() => window.told.includes('ende')), 'der zweite Klick beendet');
  ok(p.bad.length === 0, 'keine Fehler im Menü ' + (p.bad[0] || '')); await p.close(); }

  // ---------- a game from the title; its bars on every size ----------
  if (!part || part === 'spiel') {
  p = await page(1280, 720, '', true); await p.click('#stNeu'); await p.waitForTimeout(250); await p.click('#fStart'); await p.waitForSelector('#stLade', { timeout: 5000 }).then(() => ok(true, 'Ladebild erscheint'), () => ok(false, 'Ladebild erscheint')); await shot(p, 'laden');
  await p.waitForFunction(() => G.debug.game && !document.getElementById('stLade'), null, { timeout: 90000 }); ok(true, 'das Spiel steht, das Ladebild ist weg'); ok(await p.evaluate(() => !document.getElementById('stScene') && document.documentElement.classList.contains('stSpiel')), 'das Titelbild ist abgeräumt');
  await p.evaluate(() => { G.Neuheiten.start(163); }); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play' && !document.getElementById('hotbar').hidden, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  for (const [w, h] of sizes) for (const ui of [100, 150]) {
    await p.setViewportSize({ width: w, height: h }); await p.evaluate((u) => { G.ui.setUi(u); G.ui.fitHud(); }, ui); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const L = ['tools', 'lb', 'weBar', 'ctrl', 'hotbar', 'techFab', 'nwBar'].map((id) => [id, document.getElementById(id)]).filter((e) => e[1] && !e[1].hidden && e[1].offsetParent !== null).map((e) => [e[0], e[1].getBoundingClientRect()]).filter((e) => e[1].width > 0), bad = []; for (let i = 0; i < L.length; i++) { const a = L[i][1]; if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) bad.push(L[i][0] + ' ragt hinaus'); for (let j = i + 1; j < L.length; j++) { const c = L[j][1]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) bad.push(L[i][0] + ' auf ' + L[j][0]); } } return [L.length, bad]; });
    ok(r[0] >= 5 && !r[1].length, w + 'x' + h + ' bei ' + ui + ' %: ' + r[0] + ' Leisten ohne Überdeckung ' + r[1].join(', ')); if (ui === 100) await shot(p, 'spiel_' + w + 'x' + h);
  }
  await p.setViewportSize({ width: 1600, height: 900 }); await p.click('#bMenu'); await p.waitForTimeout(200); ok(await p.evaluate(() => /Programm beenden/.test(document.getElementById('modalCard').textContent)), 'Pause: «Programm beenden»');
  await p.evaluate(() => G.ui.quitGame()); await p.evaluate(() => G.ui.showStart()); await p.waitForTimeout(200); ok(await p.evaluate(() => !!document.querySelector('.stStart') && document.documentElement.classList.contains('stTitel')), 'nach dem Spiel wieder am Titel');
  ok(p.bad.length === 0, 'keine Fehler im Spiel ' + (p.bad[0] || '')); }
  await b.close();
  console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FEHLER', e.message); process.exit(1); });
