// Round 12 (doku/pixel-auftrag.md, «So arbeitest du»): the memory of ALL processes of a version on the
// Earth, as in a real game (the game in its worker, not ?worker=0): the page, the game's worker, the
// tile workers of the pixel landscape, the graphics card. Plays the Earth for a while from the Alps,
// zooms far, middle, near, game zoom and back, then measures:
//  - JS heap of the page and of each worker (DevTools: Runtime.getHeapUsage per target),
//  - PSS of each Chrome process (Linux, /proc/<pid>/smaps_rollup: shared pages split fairly), by type
//    (browser, renderer = page and its workers and pictures, gpu-process = the graphics card; here
//    SwiftShader, so in the main memory),
//  - the textures the page itself counts (pixel landscape: PixWorld.glStats; classic: MapGL).
//   python3 tools/build.py && node test/prozesse.js [html=build/pixel.html] [sekunden=40]
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), cp = require('child_process');
const HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'pixel.html')), SEC = +(process.argv[3] || 40);
const MARK = '--r12-mark=' + process.pid;
function procs() {
  // the browser process (the one with the mark) and all under it
  const rows = cp.execSync('ps -eo pid=,ppid=,args=', { maxBuffer: 1 << 24 }).toString().trim().split('\n').map((l) => { const m = l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/); return m ? { pid: +m[1], ppid: +m[2], args: m[3] } : null; }).filter(Boolean);
  const root = rows.find((r) => r.args.includes(MARK) && !/--type=/.test(r.args));
  if (!root) return [];
  const set = new Set([root.pid]);
  let grew = true;
  while (grew) { grew = false; for (const r of rows) if (!set.has(r.pid) && set.has(r.ppid)) { set.add(r.pid); grew = true; } }
  return rows.filter((r) => set.has(r.pid)).map((r) => {
    let pss = 0;
    try { const s = fs.readFileSync('/proc/' + r.pid + '/smaps_rollup', 'utf8').match(/^Pss:\s+(\d+)/m); pss = s ? +s[1] / 1024 : 0; } catch (e) { /* gone */ }
    const t = (r.args.match(/--type=(\S+)/) || [0, 'browser'])[1], u = (r.args.match(/--utility-sub-type=(\S+)/) || [0, ''])[1];
    return { pid: r.pid, type: t + (u ? ' ' + u.split('.').pop() : ''), pss: pss };
  });
}
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc', MARK] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  // the workers: attached by DevTools, asked through their sessions (not flattened)
  const workers = new Map(), pend = new Map();
  let mid = 1000;
  cdp.on('Target.attachedToTarget', (e) => { if (e.targetInfo.type === 'worker') workers.set(e.sessionId, { url: e.targetInfo.url, title: e.targetInfo.title }); });
  cdp.on('Target.detachedFromTarget', (e) => workers.delete(e.sessionId));
  cdp.on('Target.receivedMessageFromTarget', (e) => { const m = JSON.parse(e.message); if (pend.has(m.id)) { pend.get(m.id)(m.result || {}); pend.delete(m.id); } });
  const ask = (sid, method, params) => new Promise((res) => { const id = ++mid; pend.set(id, res); cdp.send('Target.sendMessageToTarget', { sessionId: sid, message: JSON.stringify({ id: id, method: method, params: params || {} }) }).catch(() => res({})); setTimeout(() => { if (pend.has(id)) { pend.delete(id); res({}); } }, 5000); });
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  await page.goto('file://' + HTML + '?karte=erde');
  await page.waitForTimeout(800);
  await page.evaluate(() => { let q = 20260; Math.random = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }; });
  await page.click('#fStart');
  await page.waitForFunction(() => { const g = G.debug.game; return g && g.players && g.players.length > 5 && g.canSpawnAt; }, null, { timeout: 300000 });
  await page.evaluate(() => {
    const m = document.getElementById('modal'); if (m) m.style.display = 'none';
    const g = G.debug.game, W = g.W, x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W);
    let best = -1;
    for (let y = 600; y < 900 && best < 0; y++) { const t = y * W + x0; if (g.canSpawnAt(t)) best = t; }
    G.debug.act({ k: 'spawn', t: best }); window.__spawn = best;
  });
  await page.waitForTimeout(SEC * 1000);
  const at = await page.evaluate(() => { const g = G.debug.game; return [window.__spawn % g.W, (window.__spawn / g.W) | 0, g.S || 1]; });
  const cam = (z) => page.evaluate(([x, y, z]) => { const v = G.debug.view; v.fly = null; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = z; v.clampCam(); }, [at[0], at[1], z / at[2]]);
  for (const z of [1.5, 3, 8, 16, 3, 1.5, 16]) { await cam(z); await page.waitForTimeout(3000); }
  // collect everywhere, then measure
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => { if (window.gc) window.gc(); });
    for (const sid of workers.keys()) await ask(sid, 'HeapProfiler.collectGarbage');
    await page.waitForTimeout(400);
  }
  const out = { page: 0, workers: [] };
  const hp = await cdp.send('Runtime.getHeapUsage');
  const mbOf = (h) => ((h.usedSize || 0) + (h.backingStorageSize || 0) + (h.embedderHeapUsedSize || 0)) / 1048576;   // the JS objects and the bytes of the typed arrays
  out.page = mbOf(hp); out.pageJs = (hp.usedSize || 0) / 1048576;
  for (const [sid, w] of workers) {
    const h = await ask(sid, 'Runtime.getHeapUsage');
    out.workers.push({ name: w.url.slice(-6), mb: mbOf(h), js: (h.usedSize || 0) / 1048576 });
  }
  const tex = await page.evaluate(() => {
    const r = {};
    if (G.PixWorld && G.PixWorld.glStats) { const s = G.PixWorld.glStats(); r.pixTex = s.tex; r.pixTexMB = s.bytes / 1048576; r.tileMB = G.PixWorld.stats.bytes / 1048576; r.tiles = G.PixWorld.stats.tiles; }
    const v = G.debug.view;
    if (v && v.gl && v.gl.stats) r.mapgl = v.gl.stats();
    return r;
  });
  const pr = procs(), by = new Map();
  for (const p of pr) by.set(p.type, (by.get(p.type) || 0) + p.pss);
  const f = (x) => x.toFixed(0);
  console.log('Version', path.basename(HTML), ', Erde, ' + SEC + ' s gespielt, gezoomt');
  console.log('Seite', f(out.page), 'MB (davon JS-Objekte', f(out.pageJs) + ')');
  // which worker is which: the game's worker holds the most; the tile workers come from a blob
  out.workers.sort((a, b) => b.mb - a.mb).forEach((w, i) => console.log('Worker', i + 1, f(w.mb), 'MB (davon JS-Objekte', f(w.js) + ')', w.name));
  if (tex.pixTex !== undefined) console.log('Texturen der Landschaft', tex.pixTex, 'Stück,', f(tex.pixTexMB), 'MB; Kacheln', tex.tiles, '/', f(tex.tileMB), 'MB (gezählt)');
  let tot = 0;
  for (const [t, mb] of [...by.entries()].sort((a, b) => b[1] - a[1])) { console.log('Prozess', t.padEnd(22), f(mb), 'MB (PSS)'); tot += mb; }
  console.log('Alle Prozesse zusammen', f(tot), 'MB (PSS)');
  if (errors.length) console.log('Fehler:', errors.slice(0, 5));
  await browser.close();
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
