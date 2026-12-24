// The fog of the pixel page (View.fogScan, fogShow; 24.12.2026): soft, gathered, and it must cost nothing.
// node test/nebel.js [map] [html]   (after the build)
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), map = process.argv[2] || 'welt', html = path.resolve(process.argv[3] || path.join(__dirname, '..', 'build', 'pixel.html'));
let bad = 0;
const must = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FEHLER', what); };
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 900, height: 640 } })).newPage();
  page.on('pageerror', (e) => must(false, 'Seite: ' + e.message));
  await page.goto('file://' + html + '?worker=0&zellen=1&karte=' + map);
  await page.waitForTimeout(600);
  await page.evaluate(() => { let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });
  await page.click('#fStart');
  await page.waitForFunction(() => G.debug.game && G.debug.game.players.length > 5, null, { timeout: 100000 });
  const r = await page.evaluate(() => {
    const g = G.debug.game, v = G.debug.view, W = g.W, P = G.PixWorld, calm = P.fogCalm;
    window.requestAnimationFrame = () => 0;   // (the page draws nothing more: the fog is called here by hand)
    while (g.ticks < 8) g.tick();
    let t = Math.floor(g.N / 3);
    for (; t < g.N; t += 97) if (g.canSpawnAt(t) && !g.map.shore[t]) break;
    g.exec(g.human.id, { k: 'spawn', t: t });
    while (g.phase !== 'play') g.tick();
    const h = g.human, med = (a) => { a.sort((x, y) => x - y); return +a[a.length >> 1].toFixed(2); };
    // the player grows; every 1/60 s a picture, ten ticks a second
    const run = (mode, sec) => {
      P.fogCalm = () => mode;
      let redraw = 0, last = v.fogScanN, jump = 0, prev = v.fogGrid ? v.fogGrid.slice() : null, all = 0, top = 0;
      for (let f = 0; f < sec * 60; f++) {
        if (f % 6 === 0) { g.tick(); if (f % 120 === 0) for (const b of h.border) { let hit = 0; for (const n of [b - 1, b + 1, b - W, b + W]) if (g.map.land[n] && g.owner[n] !== h.id) { g.exec(h.id, { k: 'strike', t: n, r: 0.2 }); hit = 1; break; } if (hit) break; } }
        const now = clock += 1000 / 60, t0 = performance.now();
        v.fogScan(now); v.fogShow(now);
        const dt = performance.now() - t0; all += dt; top = Math.max(top, dt);
        if (v.fogScanN !== last) { redraw++; last = v.fogScanN; if (prev) for (let i = 0; i < prev.length; i++) jump = Math.max(jump, Math.abs(prev[i] - v.fogGrid[i])); prev = v.fogGrid.slice(); }
      }
      return { redraw: redraw, jump: jump, frame: +(all / sec / 60).toFixed(3), top: +top.toFixed(1) };
    };
    let clock = performance.now() + 1e6;
    const pc = run(0, 20), phone = run(1, 20), zoom = run(2, 3.5);
    // caught up: shown is what the game sees
    P.fogCalm = () => 0;
    for (let f = 0; f < 600; f++) { clock += 1000 / 60; v.fogScan(clock); v.fogShow(clock); }
    let off = 0; for (let i = 0; i < v.fogGrid.length; i++) if (v.fogGrid[i] !== v.fogRound[i]) off++;
    const n0 = v.fogScanN; for (let f = 0; f < 600; f++) { clock += 1000 / 60; v.fogScan(clock); v.fogShow(clock); }
    const rest = v.fogScanN - n0, scan = [];
    for (let i = 0; i < 25; i++) { v.fogSig = null; clock += 5000; const t0 = performance.now(); v.fogScan(clock); v.fogShow(clock); scan.push(performance.now() - t0); }
    P.fogCalm = calm;
    return { cells: v.fogGrid.length, land: h.tiles, pc: pc, phone: phone, zoom: zoom, off: off, rest: rest, scan: med(scan) };
  });
  console.log(JSON.stringify(r));
  must(r.pc.jump > 0 && r.pc.jump <= 43, 'am PC gleitet er: höchstens ein Sechstel pro Schritt (' + r.pc.jump + ' von 255)');
  must(r.pc.redraw <= 20 * 3 + 6, 'am PC höchstens drei Schritte pro Sekunde (' + r.pc.redraw + ' in 20 s)');
  must(r.phone.redraw > 0 && r.phone.redraw <= 11, 'Handy: höchstens alle 2 s einmal (' + r.phone.redraw + ' in 20 s)');
  must(r.zoom.redraw <= 1, 'beim Zoomen wartet er (' + r.zoom.redraw + ')');
  must(r.off === 0, 'danach zeigt er genau, was das Spiel sieht');
  must(r.rest === 0, 'ändert sich nichts, wird nichts gezeichnet');
  must(r.pc.frame < 0.5, 'im Mittel unter 0.5 ms pro Bild (' + r.pc.frame + ' ms)');
  await b.close();
  console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
