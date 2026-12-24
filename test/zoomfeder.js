// The zoom of the wheel as a spring (View.glideStep, 24.12.2026): starts and stops softly, never swings over,
// the same at any frame rate, several clicks flow into one motion.  python3 tools/build.py && node test/zoomfeder.js
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] }), page = await browser.newPage();
  await page.goto('file://' + path.join(__dirname, '..', 'build', 'pixel.html') + '?worker=0');
  await page.waitForTimeout(500);
  await page.evaluate(() => G.Neuheiten.start(246));
  await page.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
  const R = await page.evaluate(() => {
    const v = G.debug.view, c = v.cam, P = Object.getPrototypeOf(v), out = [];
    P.draw = function () {};   // (only the motion, by a clock of its own)
    for (const [hz, clicks, dir] of [[180, 1, 1], [60, 1, 1], [30, 1, 1], [180, 6, 1], [60, 6, 1], [60, 6, -1]]) {
      v.zoomStop(); v.zFree = false; c.x = 80; c.y = 70; c.z = dir > 0 ? 1.5 : 12; v.clampCam();
      let t = 1000, last = c.z, vp = 0, vm = 0, jm = 0, back = 0, n = 0, sent = 0, end = 0;
      const px = v.cw * 0.7, py = v.ch * 0.4, wx = (px - v.cw / 2) / c.z + c.x, wy = (py - v.ch / 2) / c.z + c.y; let off = 0;
      for (; n < 2000; n++) {
        if (sent < clicks && t >= 1000 + sent * 70) { v.zoomGlide(px, py, dir > 0 ? 1.3 : 1 / 1.3); sent++; }
        v.glideStep(t); t += 1000 / hz;
        const s = Math.log(c.z / last) * hz; last = c.z;
        if (s * dir < -1e-6) back++;
        vm = Math.max(vm, Math.abs(s)); jm = Math.max(jm, Math.abs(s - vp)); vp = s;
        off = Math.max(off, Math.hypot((wx - c.x) * c.z + v.cw / 2 - px, (wy - c.y) * c.z + v.ch / 2 - py));
        if (sent === clicks && c.zt === undefined) { end = t - 1000 - (clicks - 1) * 70; break; }
      }
      out.push({ hz: hz, klicks: clicks, richtung: dir, ziel: +c.z.toFixed(3), msNachLetztemKlick: Math.round(end), tempoSprung: +(jm / vm).toFixed(2), zurueck: back, punktWandert: +off.toFixed(2) });
    }
    return out;
  });
  let bad = 0;
  for (const r of R) { const no = r.zurueck > 0 || r.punktWandert > 1.5 || !r.msNachLetztemKlick || r.msNachLetztemKlick > 500 || (r.hz === 180 && r.tempoSprung > 0.35); if (no) bad++; console.log((no ? 'FEHLER ' : 'ok     ') + JSON.stringify(r)); }
  if (R[0].ziel !== R[1].ziel || R[1].ziel !== R[2].ziel || R[3].ziel !== R[4].ziel) { bad++; console.log('FEHLER anderes Ziel je nach Bildrate'); }
  console.log(bad ? 'NICHT GUT' : 'gut'); process.exitCode = bad ? 1 : 0;
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
