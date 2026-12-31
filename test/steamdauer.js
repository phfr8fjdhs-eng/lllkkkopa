// The Steam page as a player has it, some minutes long: worker on, Earth map, 4×, the camera jumps to where something
// happens. Nothing may go wrong in the console, no angle may be NaN, particles, fires, craters and memory may not keep growing.
//   tools/steam/schwer.sh node test/steamdauer.js [minutes=5] [ordner]     (after python3 tools/build.py steam)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), E = process.env, MIN = +(process.argv[2] || 5), dir = process.argv[3], t0 = Date.now(), log = (...a) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s]', ...a);
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: +(E.W || 800), height: +(E.H || 560) } }), bad = [], say = (m) => { if (bad.length < 40) { bad.push(m); log(m.slice(0, 600)); } };
  p.on('pageerror', (e) => say('SEITE ' + (e.stack || e.message))); p.on('crash', () => say('ABGESTÜRZT')); p.on('console', (m) => { if (m.type() === 'error' && !/Bild fehlt|Failed to load/.test(m.text()) || /Effekte|Kielwasser|NAN/.test(m.text())) say(m.text()); });
  await p.goto('file://' + path.resolve(path.join(__dirname, '../app/spiel/steam.html')) + '?karte=' + (E.KARTE || 'erde') + '&fog=0'); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('fStart').click());
  await p.waitForFunction(() => { const g = G.debug.game, l = document.getElementById('lade'); return g && g.players.length > 5 && !(l && !l.hidden); }, null, { timeout: 300000 }); log('Spiel geladen');
  await p.evaluate(() => {
    const g = G.debug.game, W = g.W; let best = -1; for (let y = Math.round(g.H * 0.2); y < g.H * 0.6 && best < 0; y++) for (let x = Math.round(W * 0.53); x < W * 0.58 && best < 0; x += 3) { const t = y * W + x; if (g.canSpawnAt(t) && !g.map.shore[t]) best = t; } G.debug.act({ k: 'spawn', t: best });
    // where an angle or a place that is no number comes from
    const R = G.Real, V = G.View.prototype, D = globalThis.DAUER = { nan: 0, seen: {}, sam: 0 }, fin = Number.isFinite;
    for (const o of [G.Rework, R]) if (o && o.weapon) { const w = o.weapon; o.weapon = function (c, t, p1, x, y, a) { if (!fin(a) || !fin(x) || !fin(y)) { if (D.nan++ < 3) console.log('NAN weapon', t, x, y, a); } return w.apply(this, arguments); }; }
    const I = V.drawInterceptor; V.drawInterceptor = function (ctx, g2, u, x, y, z, ox, oy, al) {
      const n = u.target, s = u.src; D.sam++; if (n && s) { const m = R.samMouth ? R.samMouth(g2, s, u) : s, h = G.View.liftAt(n, u.ap); if (![m.x, m.y, h, u.px, u.py, u.ax, u.ay, n.dist].every(fin) && D.nan++ < 5) console.log('NAN interceptor ' + JSON.stringify({ m: [m.x, m.y], h: String(h), p: [String(u.px), String(u.py)], a: [u.ax, u.ay, String(u.ap)], n: { t: n.type, d: String(n.dist), pr: String(n.prog), act: n.active }, src: [s.type, s.level, s.cls] })); }
      return I.apply(this, arguments);
    };
  });
  await p.waitForFunction(() => G.debug.game.phase === 'play', null, { timeout: 120000 }); await p.evaluate(() => { const b = document.getElementById('bSpeed'); b.click(); b.click(); }); log('läuft, Worker', await p.evaluate(() => !!(G.debug.host && G.debug.host.w)));
  const rows = [], end = Date.now() + MIN * 60000; let k = 0;
  while (Date.now() < end) {
    await p.evaluate(() => {   // the player attacks whoever lies next to it, so that there is a front
      for (const b of document.querySelectorAll('button')) if (b.textContent === 'Zuschauen' && b.offsetParent) b.click();
      const g = G.debug.game, h = g.human, W = g.W, near = (ok) => { for (const b of h.border) for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && g.map.land[n] && g.owner[n] !== h.id && ok(g.owner[n])) return n; return -1; }; if (!h || !h.alive || h.out.filter((a) => a.active).length > 2 || h.troops < g.maxTroops(h) * 0.35) return;
      const f = near((o) => !o), t = near((o) => o && !g.friendly(h, g.players[o]) && g.players[o].troops * 2 < h.troops && !h.out.some((a) => a.active && a.tid === o)); if (f >= 0) G.debug.act({ k: 'strike', t: f, r: 0.25 }); if (t >= 0) G.debug.act({ k: 'strike', t: t, r: 0.4 });
    });
    await p.evaluate((k) => { const g = G.debug.game, v = G.debug.view, UT = G.UT, L = g.nukes.filter((u) => u.active), sam = g.units.filter((u) => u.type === UT.SAMM), at = g.attacks.filter((a) => a.active && a.tid).sort((a, b) => (b.a === g.human) - (a.a === g.human)), sh = g.units.filter((u) => u.type === UT.WARSHIP), l = sam.length ? sam : [L, at, sh][k % 3].length ? [L, at, sh][k % 3] : at.length ? at : sh, q = l[k % Math.max(1, l.length)]; if (!q) return; v.fly = null;
      if (q.front) { for (const t of q.front.keys ? q.front.keys() : q.front) { v.cam.x = t % g.W; v.cam.y = t / g.W | 0; break; } } else { v.cam.x = q.x; v.cam.y = q.y; } v.cam.z = [3, 12, 1.5, 24][(k >> 1) % 4]; v.clampCam(); }, k);
    await p.waitForTimeout(5000);
    if (++k % 6 === 0) { const r = await p.evaluate(() => { if (globalThis.gc) gc(); const g = G.debug.game, F = G.Steam.FX, m = performance.memory; return { min: +(g.ticks / 600).toFixed(1), live: F.live, born: F.stats.born, feuer: F.fires.length, krater: F.scars.length, heap: Math.round(m.usedJSHeapSize / 1e6), einh: g.units.length, waffen: g.nukes.length, sam: DAUER.sam, nan: DAUER.nan, js: +F.stats.js.toFixed(2), dom: document.getElementsByTagName('*').length }; }); rows.push(r); log(JSON.stringify(r)); if (dir) { fs.mkdirSync(dir, { recursive: true }); await p.screenshot({ path: path.join(dir, 'dauer_' + String(k).padStart(3, '0') + '.png') }).catch(() => {}); } }
  }
  const h = rows.length > 5 ? rows.slice(-3).reduce((s, r) => s + r.heap, 0) / 3 - rows.slice(2, 5).reduce((s, r) => s + r.heap, 0) / 3 : 0; log('Speicher danach minus davor', Math.round(h), 'MB'); if (rows.some((r) => r.feuer > 70 || r.live > 12000 || r.nan)) bad.push('Grenzen überschritten');
  if (bad.length) { console.log('FEHLER', bad.length); process.exitCode = 1; } else console.log('Dauerlauf in Ordnung'); await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
