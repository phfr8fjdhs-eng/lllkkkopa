// Does any frame break off? Opens scenes of «Änderungen» in the pixel page, far, middle and near, each in a fresh page (what is
// prepared by another picture must not help), and reports every error of the page. A frame that breaks off looks like a stutter.
//   node test/bildfehler.js [first] [last] [seconds of game per scene]     (after the build)
const { chromium } = require('playwright'), path = require('path');
const from = +process.argv[2] || 296, to = +process.argv[3] || 330, sec = +process.argv[4] || 36;
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] }), url = 'file://' + path.join(__dirname, '../build/pixel.html') + '?worker=0&rework=1';
  const first = await b.newPage(); await first.goto(url); const ids = (await first.evaluate(() => G.NEUES.map(e => e.n))).filter(i => i >= from && i <= to); await first.close();
  if (!ids.length) { console.log('FEHLER: keine Szene gefunden'); process.exit(1); }
  let bad = 0; const jobs = ids.slice();
  const run = async () => {
    while (jobs.length) {
      const id = jobs.shift(), p = await b.newPage({ viewport: { width: 700, height: 450 } }), errs = new Map();
      p.on('pageerror', e => { const k = (e.stack || e.message).split('\n').slice(0, 3).map(s => s.slice(0, 110)).join(' | '); errs.set(k, (errs.get(k) || 0) + 1); });
      await p.goto(url); await p.waitForTimeout(500); await p.evaluate(n => G.Neuheiten.start(n), id);
      await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 }).catch(() => errs.set('Szene startet nicht', 1));
      for (let i = 0; i < 150 && await p.evaluate(t => !G.debug.game || G.debug.game.ticks < t, sec * 10); i++) {   // over an attack when there is one, else where the scene shows; far out until the end (near, other pictures prepare things that hide a mistake), then closer
        await p.evaluate(q => { const v = G.debug.view, a = G.debug.game && G.debug.game.attacks.find(e => e.active && e.cx !== undefined); if (!v) return; if (a) { v.cam.x = a.cx; v.cam.y = a.cy; } v.cam.z = !G.debug.game || G.debug.game.ticks < q * 8 ? 3 : [6, 12, 22][Math.floor(performance.now() / 1000) % 3]; v.fly = null; v.clampCam(); }, sec);
        await p.waitForTimeout(1000);
      }
      if (errs.size) { bad++; for (const e of errs) console.log('FEHLER Szene ' + id + ': ' + e[1] + 'x ' + e[0]); } else console.log('Szene ' + id + ' gut');
      await p.close();
    }
  };
  await Promise.all([run(), run()]); await b.close(); console.log(bad ? bad + ' Szenen mit Fehlern' : 'alles gut'); process.exit(bad ? 1 : 0);
})();
