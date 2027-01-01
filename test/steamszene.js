// A scene of «Änderungen» in the Steam version, with the windows of the game, and which units still have no 3D picture.
//   python3 tools/build.py steam && node test/steamszene.js <ordner> <nummer> <schritte.js>
//   schritte.js: [[name, seconds before the picture, function run in the page (g the game, v the view, G) or null], ...]
//   W=1600 H=900. A step may return false: no picture. Pictures <nummer>_<name>.png
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), E = process.env, dir = process.argv[2], nr = +process.argv[3], S = eval(fs.readFileSync(process.argv[4], 'utf8'));
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: +(E.W || 1600), height: +(E.H || 900) } }), bad = []; fs.mkdirSync(dir, { recursive: true });
  p.on('pageerror', (e) => bad.push(e.stack || e.message)); p.on('console', (m) => { if (m.type() === 'error' || /Steam/.test(m.text())) bad.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../app/spiel/steam.html') + '?worker=0'); await p.waitForFunction(() => globalThis.G && G.Neuheiten && G.debug && G.Steam.unit, null, { timeout: 60000 });
  await p.evaluate(() => { const Z = G.Steam, u0 = Z.unit; globalThis.FEHLT = {}; Z.unit = function (n, a, q, d, arg) { const e = u0.apply(Z, arguments); if (!e && !Z.unitLen(n) && !Z.unitLen(n + '/' + arg)) FEHLT[n] = (FEHLT[n] || 0) + 1; return e; }; });
  await p.evaluate((n) => G.Neuheiten.start(n), nr); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
  await p.evaluate(() => { const v = G.debug.view; if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; } const s = document.createElement('style'); s.textContent = '#nwBar{display:none!important}'; document.head.appendChild(s); });
  globalThis.at = null;
  for (const [name, sec, fn] of S) {
    if (fn) { const r = await p.evaluate('(' + fn.toString() + ')(G.debug.game,G.debug.view,G)').catch((e) => { bad.push(name + ': ' + e.message); }); if (r !== undefined && r !== null) console.log(name, JSON.stringify(r)); if (r === false) continue; if (r && r.klick) await p.mouse.click(r.klick[0], r.klick[1], { button: r.rechts ? 'right' : 'left' }); }
    await p.waitForTimeout(sec * 1000); const f = path.join(dir, nr + '_' + name + '.png'); if (name[0] !== '-') { await p.screenshot({ path: f }); console.log(f); }
  }
  console.log('ohne 3D-Bild:', JSON.stringify(await p.evaluate(() => FEHLT))); if (bad.length) { console.log('FEHLER', bad.slice(0, 6)); process.exitCode = 1; } await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
