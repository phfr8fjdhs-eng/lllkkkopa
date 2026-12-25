// Flicker while zooming on the pixel page (16.12.2026, «villages, factories and boats flicker when I zoom in
// and out»): a scene with every kind of building and ships; the wheel goes in to the near stage and out again.
// After every frame the canvas of buildings and ships (see-through, over the landscape) is read at each
// building and ship in view: how much of a 14 x 14 pixel square round its middle is covered. A frame is
// «blass» where it is covered clearly less than it is at rest before and after (below 85 %), «weg» below 35 %.
//   python3 tools/build.py && node test/flackern.js [html=build/pixel.html] [cpu=1] [szene=163]
// Fails when more than 1 % of the looks are pale or any is gone.
// 17.12.2026 («the towns vibrate when zooming in and out»): also, while the zoom glides (view.zFree), each
// building must be drawn at the landscape's scale (art pixel = z · dpr / K) and keep its place against the
// ground: the drawn edge, in art pixels from its point, may move by at most one art pixel (the grid) over
// the whole glide. Before, the buildings were drawn at whole steps and moved by up to 18 art pixels.
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
const HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')), CPU = +(process.argv[3] || 1), N = +(process.argv[4] || 163);
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 } }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + HTML + '?worker=0');
  await page.waitForTimeout(800);
  await page.evaluate((n) => G.Neuheiten.start(n), N);
  await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  if (CPU > 1) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const r = await page.evaluate(async () => {
    const v = G.debug.view, g = G.debug.game, PW = G.PixWorld, K = PW.K(g), dpr = v.dpr, c = v.cam, UT = G.UT, cv = v.cv, rc = cv.getBoundingClientRect();
    const wait = (ms) => new Promise((f) => setTimeout(f, ms));
    if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
    G.ui.setPaused(true);
    const own = [...g.structAt.values()].concat(g.units.filter((u) => u.active && (u.type === UT.WARSHIP || u.type === UT.TRADE || u.type === UT.TRANSPORT)));
    const tx = own.reduce((s, u) => s + u.x, 0) / own.length, ty = own.reduce((s, u) => s + u.y, 0) / own.length;
    const near = K / dpr, far = near / 5;
    v.fly = null; v.zoomStop(); c.z = far; c.x = tx; c.y = ty; v.clampCam(); await wait(2500);
    let log = null;
    const PD = G.PixDraw, bf = PD.blitFit, zit = { looks: 0, size: 0, spread: 0, by: new Map() };
    PD.blitFit = function (cx2, p, owner, x, y, wMax, uMax, dp, mirror, anchor) {
      const w = bf.apply(this, arguments);
      if (log && w && p && anchor !== 'mid' && v.zFree && PD.fixed) {
        const s0 = c.z * dpr / K * (1 << PD.lastLv), n = PD.lastN * dpr / (1 << PD.lastLv), off = (PD.lastX - x) * dpr / s0;
        zit.looks++; if (Math.abs(n / s0 - 1) > 0.08) zit.size++;
        const key = p.d || p, a = zit.by.get(key) || zit.by.set(key, { lo: 1e9, hi: -1e9, lv: PD.lastLv }).get(key);
        if (a.lv === PD.lastLv) { a.lo = Math.min(a.lo, off); a.hi = Math.max(a.hi, off); zit.spread = Math.max(zit.spread, a.hi - a.lo); }
      }
      return w;
    };
    // «Rework» (src/06p_rework.js) draws the buildings itself: its picture's left edge and width as they came out
    const RW = G.Rework, rb = RW && RW.building;
    if (rb) RW.building = function (cx2, g2, u, kind, st, x, y, unit, dp) {
      const di = cx2.drawImage; let q = null; cx2.drawImage = function (cv, a, b, w) { if (!q && arguments.length === 5) q = [a, w, cv.width]; return di.apply(this, arguments); };
      let top; try { top = rb.apply(this, arguments); } finally { delete cx2.drawImage; }
      if (log && top !== null && q && v.zFree) {
        const s0 = c.z * dpr / K, big = q[1] * dp / s0, off = (q[0] - x) * dp / s0, key = u.id + ':' + q[2];   // (art pixels)
        const a = zit.by.get(key) || zit.by.set(key, { lo: 1e9, hi: -1e9, w: big }).get(key);
        zit.looks++; if (Math.abs(big / a.w - 1) > 0.02) zit.size++;
        a.lo = Math.min(a.lo, off); a.hi = Math.max(a.hi, off); zit.spread = Math.max(zit.spread, a.hi - a.lo);
      }
      return top;
    };
    const draw = v.draw;
    v.draw = function (a, now) {
      draw.call(v, a, now);
      if (!log) return;
      const f = { z: c.z, t: performance.now(), m: new Map() };
      for (const u of own) {
        const s = !!(u.type === UT.WARSHIP || u.type === UT.TRADE || u.type === UT.TRANSPORT), q = !s && PW.placeOf ? PW.placeOf(u) : null;
        const x = ((s ? u.vx : u.x) + 0.5) * c.z + v.cw / 2 - c.x * c.z + (q ? q[0] * c.z / K : 0), y = ((s ? u.vy : u.y) + 0.5) * c.z + v.ch / 2 - c.y * c.z + (q ? q[1] * c.z / K : 0);
        if (x < 30 || y < 30 || x > v.cw - 30 || y > v.ch - 30) continue;
        // (a picture moved off a river or a neighbour stands beside its sign: the fuller of the two places counts)
        const at = (px, py) => { const d = v.ctx.getImageData(Math.round(px * dpr) - 7, Math.round(py * dpr) - 7, 14, 14).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i]; return n / (196 * 255); };
        f.m.set(u, q ? Math.max(at(x, y), at(x - q[0] * c.z / K, y - q[1] * c.z / K)) : at(x, y));
      }
      log.push(f);
    };
    const out = { looks: 0, pale: 0, gone: 0, frames: 0, worst: 1, kinds: {} };
    for (let k = 0; k < 4; k++) {
      log = []; zit.by.clear(); await wait(500);
      for (let i = 0; i < 12; i++) { cv.dispatchEvent(new WheelEvent('wheel', { clientX: rc.left + v.cw / 2, clientY: rc.top + v.ch / 2, deltaY: k % 2 ? 100 : -100, bubbles: true, cancelable: true })); await wait(60); if (k % 2 ? c.z < far * 1.1 : c.z >= near * 0.99) break; }
      await wait(2500);
      const L = log; log = null;
      for (const u of own) {
        const e = L.filter((f) => f.m.has(u));
        if (e.length < 4) continue;
        const a = e[0].m.get(u), b = e[e.length - 1].m.get(u), rest = Math.min(a, b);
        if (rest < 0.2) continue;
        // (25.12.2026: ships shrink with the map now, so one seen from further out than at rest covers less of the
        // square by its size alone: pale is judged at the zooms between the two rests; gone always)
        const sea = u.type === UT.WARSHIP || u.type === UT.TRADE || u.type === UT.TRANSPORT, zMin = Math.min(e[0].z, e[e.length - 1].z) * 0.98;
        for (const f of e) { const q = f.m.get(u) / rest; out.looks++; if (q < 0.85 && !(sea && f.z < zMin)) { out.pale++; const kn = G.UNAME[u.type]; out.kinds[kn] = (out.kinds[kn] || 0) + 1; } if (q < 0.35) out.gone++; out.worst = Math.min(out.worst, q); }
      }
      out.frames += L.length;
      out['z' + k] = L.length ? [L[0].z, L[L.length - 1].z].map((z) => +z.toFixed(1)) : 0;
    }
    out.zitter = { looks: zit.looks, size: zit.size, spread: +zit.spread.toFixed(2) };
    return out;
  });
  console.log(JSON.stringify(r));
  console.log('Zittern beim Gleiten: Gebäude-Blicke', r.zitter.looks, '| falsch gross', r.zitter.size, '| rutscht bis', r.zitter.spread, 'Kunstpixel');
  console.log('Blicke', r.looks, '| blass', r.pale, '(' + (100 * r.pale / r.looks).toFixed(1) + ' %) | weg', r.gone, '| am dünnsten', Math.round(r.worst * 100) + ' %');
  await browser.close();
  for (const e of errs) console.log('FEHLER', e);
  const flick = r.looks > 200 && r.gone === 0 && r.pale <= r.looks * 0.01, zitter = r.zitter.looks > 100 && r.zitter.size === 0 && r.zitter.spread <= 1.01;
  const ok = !errs.length && flick && zitter;
  console.log(ok ? 'alles ok' : !flick ? 'FEHLER: es flackert' : !zitter ? 'FEHLER: Gebäude zittern beim Gleiten' : 'FEHLER');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
