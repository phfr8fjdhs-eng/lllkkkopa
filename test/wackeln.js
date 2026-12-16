// Buildings moving against the map while zooming (16.12.2026, «beim Reinzoomen bewegen sich Städte und
// Flugplätze noch»): a scene, the wheel goes in step by step; after every frame the middle of the drawn
// building (see-through canvas over the landscape, weighted by cover) is turned back into map tiles. A
// building that stays put keeps that point; the spread of it over the zoom, in tiles, is its «Wackeln».
//   python3 tools/build.py && node test/wackeln.js [html=build/pixel.html] [szene=163]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')), N = +(process.argv[3] || 163);
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 } }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + HTML + '?worker=0');
  await page.waitForTimeout(800);
  await page.evaluate((a) => { window.TRACE = a[1]; window.RAD = a[2]; window.ZF = a[3]; window.AIR = a[4]; G.Neuheiten.start(a[0]); }, [N, +(process.env.TRACE || 0), +(process.env.RAD || 3), +(process.env.ZF || 3), +(process.env.AIR || 0)]);
  await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async () => {
    const v = G.debug.view, g = G.debug.game, PW = G.PixWorld, K = PW.K(g), dpr = v.dpr, c = v.cam, cv = v.cv, rc = cv.getBoundingClientRect();
    const wait = (ms) => new Promise((f) => setTimeout(f, ms));
    if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
    if (window.AIR) {   // AIR=1: three airfields beside the middle of the own land (src/03d_level.js levelPlace)
      const h = g.human, b = [...g.structAt.values()].filter((u) => u.owner === h);
      const mx = Math.round(b.reduce((s, u) => s + u.x, 0) / b.length), my = Math.round(b.reduce((s, u) => s + u.y, 0) / b.length);
      [[-14, 14], [0, 18], [14, 14]].forEach((d, i) => g.levelPlace(h, 3.5, mx + d[0], my + d[1], [3, 15, 40][i]));
      await wait(3000);
    }
    G.ui.setPaused(true);
    const own = [...g.structAt.values()].filter((u) => !window.AIR || (u.type === G.UT.SILO && u.cls === 1));
    const tx = own.reduce((s, u) => s + u.x, 0) / own.length, ty = own.reduce((s, u) => s + u.y, 0) / own.length;
    const near = K / dpr, far = near / 5;
    v.fly = null; v.zoomStop(); c.z = far; c.x = tx; c.y = ty; v.clampCam(); await wait(2500);
    const R = window.RAD || 3;   // tiles round the building (RAD=5 for airfields)
    let log = null;
    const draw = v.draw;
    v.draw = function (a, now) {
      draw.call(v, a, now);
      if (!log) return;
      const f = { z: c.z, m: new Map() };
      for (const u of own) {
        const x0 = (u.x + 0.5 - R) * c.z + v.cw / 2 - c.x * c.z, y0 = (u.y + 0.5 - R) * c.z + v.ch / 2 - c.y * c.z, s = 2 * R * c.z;
        if (x0 < 0 || y0 < 0 || x0 + s > v.cw || y0 + s > v.ch) continue;
        const X = Math.round(x0 * dpr), Y = Math.round(y0 * dpr), S = Math.max(4, Math.round(s * dpr));
        const d = v.ctx.getImageData(X, Y, S, S).data;
        let w = 0, sx = 0, sy = 0, sxx = 0;
        for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = d[(j * S + i) * 4 + 3]; w += a; sx += a * i; sy += a * j; sxx += a * i * i; }
        if (w < 255 * 4) continue;
        // middle back in tiles, relative to the building's tile
        f.m.set(u, [((X + sx / w) / dpr - v.cw / 2) / c.z + c.x - u.x, ((Y + sy / w) / dpr - v.ch / 2) / c.z + c.y - u.y, Math.sqrt(Math.max(0, sxx / w - (sx / w) * (sx / w))) / dpr / c.z]);
      }
      log.push(f);
    };
    log = []; await wait(300);
    for (let i = 0; i < 80; i++) { cv.dispatchEvent(new WheelEvent('wheel', { clientX: rc.left + v.cw / 2, clientY: rc.top + v.ch / 2, deltaY: -60, bubbles: true, cancelable: true })); await wait(90); if (c.z >= near * (window.ZF || 1) * 0.99) break; }
    await wait(2500);
    const L = log; log = null;
    const out = [];
    for (const u of own) {
      const e = L.filter((f) => f.m.has(u));
      if (e.length < 6) continue;
      const xs = e.map((f) => f.m.get(u)[0]), ys = e.map((f) => f.m.get(u)[1]);
      const ws = e.map((f) => f.m.get(u)[2]).filter((q, i) => e[i].z >= e[e.length - 1].z / 2.2), wr = ws.length ? Math.max(...ws) / Math.min(...ws) : 1;
      let jump = 0, at = 0;
      for (let i = 1; i < e.length; i++) { const dd = Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]); if (dd > jump) { jump = dd; at = e[i].z; } }
      if (window.TRACE && u.level >= window.TRACE) out.push({ trace: e.map((f) => [+f.z.toFixed(2)].concat(f.m.get(u).map((q) => +q.toFixed(2))).concat([G.debug.view && 0])) });
      out.push({ k: G.UNAME[u.type].replace('­', ''), cls: u.cls || 0, lv: u.level, n: e.length,
        dx: +(Math.max(...xs) - Math.min(...xs)).toFixed(2), dy: +(Math.max(...ys) - Math.min(...ys)).toFixed(2), sprung: +jump.toFixed(2), beiZoom: +at.toFixed(1), groesse: +wr.toFixed(2),
        start: [xs[0], ys[0]].map((q) => +q.toFixed(2)), ende: [xs[xs.length - 1], ys[ys.length - 1]].map((q) => +q.toFixed(2)) });
    }
    return { K: K, far: far, near: near, frames: L.length, out: out };
  });
  console.log('K', r.K, 'Zoom', r.far.toFixed(1), '→', r.near.toFixed(1), 'Bilder', r.frames);
  for (const o of r.out) if (o.trace) console.log(o.trace.map((t) => t.join(" ")).join("\n")); else console.log(o.k + (o.cls ? ' (Klasse ' + o.cls + ')' : ''), 'Stufe', o.lv, '| Weg in Feldern x', o.dx, 'y', o.dy, '| grösster Sprung', o.sprung, 'bei Zoom', o.beiZoom, '| Grösse schwankt (nah) ×', o.groesse, '| Mitte vorher', o.start, 'nachher', o.ende);
  for (const e of errs) console.log('FEHLER', e);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
