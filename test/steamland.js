// Pictures of the landscape of the Steam version on the Earth map (doku/steam/boden.md): fixed places, no waiting for a game.
//   python3 tools/build.py steam && node test/steamland.js <ordner> [alpen@1,4;sahara@0.25,...]
// zoom: device pixels per art pixel (0.05: the whole continent, 16: as near as it goes). W, H, Q like test/steambild.js
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), E = process.env, dir = process.argv[2];
const ORT = { alpen: [9.4, 46.4], sahara: [3, 27], mittelmeer: [10.5, 42.6], norwegen: [7, 61.3], himalaja: [87, 28.3], kongo: [21, 1], sibirien: [100, 66], frankreich: [2.5, 47], nil: [31, 27], anden: [-70, -15], usa: [-95, 39], florida: [-81, 26], totes: [35.5, 31.3], pazifik: [-150, 5], atlantik: [-30, 30], tibet: [88, 27.5] };
const list = (process.argv[3] || 'alpen@0.05,0.25,1,4;sahara@1,4;mittelmeer@1,4;norwegen@1').split(';').map((q) => q.split('@'));
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: +(E.W || 1280), height: +(E.H || 760) }, deviceScaleFactor: 1 }), bad = [];
  p.on('pageerror', (e) => bad.push(e.stack || e.message)); p.on('console', (m) => { if (m.type() === 'error' || /Steam/.test(m.text())) bad.push(m.text()); });
  await p.goto('file://' + path.resolve(E.HTML || path.join(__dirname, '../app/spiel/steam.html')) + '?worker=0&karte=erde&titelbild=0' + (E.Q || '')); await p.waitForTimeout(1000);
  await p.evaluate(() => { const s = document.createElement('style'); s.textContent = 'body *{visibility:hidden!important}canvas{visibility:visible!important}'; document.head.appendChild(s); document.getElementById('fStart').click(); });
  await p.waitForFunction(() => { const g = G.debug.game; if (!g || g.players.length <= 5) return false; if (!window.__h) { window.__h = 1; document.getElementById('bPause').click(); } return true; }, null, { timeout: 200000, polling: 'raf' });
  await p.evaluate(([lon, lat]) => { const g = G.debug.game; let q = -1; const x = Math.round((lon - G.EARTH_LON0) / 360 * g.W); for (let y = 600; y < 900 && q < 0; y++) if (g.canSpawnAt(y * g.W + x)) q = y * g.W + x; G.debug.act({ k: 'spawn', t: q }); for (let i = 0; i < 1200 && (g.phase !== 'play' || g.ticks < 500); i++) g.tick(); }, [9.2, 45]);
  if (E.NEBEL !== '1') await p.evaluate(() => { G.debug.game.opts.fog = false; });   // NEBEL=1: with the fog of war
  if (E.JS) { await p.evaluate(E.JS); await p.waitForTimeout(6000); }
  fs.mkdirSync(dir, { recursive: true });
  for (const [o, zs] of list) for (const z of zs.split(',').map(Number)) {
    const q = ORT[o] || o.split(':').map(Number); await p.evaluate(([lon, lat, z]) => { const g = G.debug.game, v = G.debug.view, K = G.PixWorld.K(g), L = G.rowLats(g.H, { proj: 'pat', lat: [-80, 79.5] }); let y = 0; while (y < g.H - 1 && L[y] > lat) y++; if (v.nwTour) v.nwTour.off = true; v.fly = null; v.cam.x = (lon - G.EARTH_LON0) / 360 * g.W; v.cam.y = y; v.cam.z = z * K / v.dpr; v.clampCam(); }, [q[0], q[1], z]);
    await p.waitForFunction(() => G.Steam.boden.on, null, { timeout: 60000 }).catch(() => 0); await p.waitForTimeout(+(E.WARTE || 1800)); const f = path.join(dir, o + '_' + z + '.png'); await p.screenshot({ path: f, timeout: 90000 }); console.log(f);
  }
  // what a frame of the running water costs on the page itself, and how much of it is spent inside the graphics driver (software here)
  console.log(JSON.stringify(await p.evaluate(() => { const v = G.debug.view, P = WebGL2RenderingContext.prototype; let on = 0; for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (typeof d.value !== 'function') continue; const f = d.value; P[k] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { on += performance.now() - a; } }; }
    const B = G.Steam.boden, f = B.draw, t = [], c = []; B.film = true; B.draw = function () { const a = performance.now(), o = on, r = f.apply(B, arguments), e = performance.now() - a; t.push(e); c.push(e - (on - o)); return r; }; for (let i = 0; i < 30; i++) v.draw(0, performance.now()); B.film = false; B.draw = f; const m = (l) => +l.sort((x, y) => x - y)[15].toFixed(3); return { boden_ms: m(t), davon_seite_ms: m(c) }; })));
  console.log(JSON.stringify(await p.evaluate(() => ({ boden: G.Steam.boden.stats, an: G.Steam.boden.on, heap: performance.memory && Math.round(performance.memory.usedJSHeapSize / 1e6) }))));
  if (bad.length) { console.log('FEHLER', bad.slice(0, 6)); process.exitCode = 1; } await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
