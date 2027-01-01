// Railways, trains, trenches and attacks of the Steam version, held still: every kind of train at a given place of its track.
// After python3 tools/build.py steam:
//   tools/steam/schwer.sh node test/steambahn.js <ordner> <bild,bild ...> [zoom,zoom ...]
// bild: gleis:<edge>:<art 0-6>:<art pixels from its end a the engine stands at, negative: from b> · graben · angriff · liste
const { chromium } = (function () { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), E = process.env, dir = process.argv[2], what = (process.argv[3] || 'gleis:0:0:30').split(','), zooms = (process.argv[4] || '8').split(',').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: +(E.W || 1600), height: +(E.H || 900) } }), bad = [];
  p.on('pageerror', (e) => bad.push(e.stack || e.message)); p.on('console', (m) => { if (m.type() === 'error' || /Steam/.test(m.text())) bad.push(m.text()); });
  await p.goto('file://' + path.resolve(path.join(__dirname, '../app/spiel/steam.html')) + '?worker=0'); await p.waitForFunction(() => globalThis.G && G.Neuheiten && G.debug, null, { timeout: 60000 });
  await p.evaluate((n) => G.Neuheiten.start(n), +(E.SZENE || 163)); await p.waitForFunction(() => G.debug.game && G.debug.game.phase === 'play', null, { timeout: 60000 });
  if (!E.SZENE) await p.waitForFunction(() => { const g = G.debug.game; return [].concat(...Object.keys(g).filter((k) => Array.isArray(g[k])).map((k) => g[k])).some((u) => u && u.edge && u.pi !== undefined); }, null, { timeout: 60000 });
  await p.evaluate((mode) => {
    const g = G.debug.game, v = G.debug.view, UT = G.UT; if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; }
    const s = document.createElement('style'); s.textContent = 'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}#nwBar,#hotbar,.modal{display:none!important}'; document.head.appendChild(s); for (const id of ['nwBar', 'lvBar', 'hud', 'hotbar', 'panel', 'top', 'weBar', 'bar']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
    const T = globalThis.TB = { key: null, first: null }; for (const k in g) if (Array.isArray(g[k])) { const u = g[k].find((u) => u && u.edge && u.pi !== undefined); if (u) { T.key = k; T.first = u; } }
    for (let i = 0; i < mode.vor; i++) g.tick();   // (VOR: so many ticks of the scene first)
    if (mode.graben && g.eco) for (let i = 0; i < (mode.ticks || 240); i++) g.tick();
    if (mode.kaputt) for (const q of g.players) if (q && q.gr) for (let i = 2; i < q.gr.length; i += 3) q.gr[i] = 0.3;
    if (mode.graben && !g.eco) {
      const l = [], put = (x, y) => l.push(g.trenchCell(y * g.W + x)); for (let x = 6; x <= 38; x += 4) put(x, 15); for (let y = 15; y <= 23; y += 4) put(38, y); put(30, 11); put(26, 7);
      g.human.gr = [].concat(...l.map((c, i) => [c, g.ticks - 9000, i === 3 || i === 4 ? 0.3 : 1]));
    }
    if (mode.angriff) { const q = g.players.find((q) => q && q !== g.human && q.alive); g.human.troops = 9e5; q.troops = 5e5; const W = g.W; for (let i = 0; i < g.owner.length; i++) { const x = i % W; if (x >= 40 && x < 52 && g.map.land[i] && !g.owner[i]) g.conquer(x < 44 ? g.human : q, i); } g.attack(g.human, q.id, 200000); g.attack(q, g.human.id, 120000); }
  }, { ticks: +E.TICKS || 0, vor: +E.VOR || 0, kaputt: !!E.KAPUTT, graben: what.some((o) => /^graben/.test(o)), angriff: what.includes('angriff') });
  await p.waitForTimeout(what.includes('angriff') ? 2500 : 600); console.log(await p.evaluate(() => { const g = G.debug.game; return 'eco ' + !!g.eco + ' gr ' + (g.human.gr || []).length + ' ticks ' + g.ticks; }));
  if (what[0] === 'lauf') {   // the real trains, 25 s: how evenly they run, how far apart the cars are, how far beside the line
    const r = await p.evaluate(async ([sec, z]) => {
      const g = G.debug.game, v = G.debug.view, S = G.Steam, old = S.train, K = G.PixWorld.K(g), C = G.Schiene.CARS, T = new Map(), out = { bilder: 0, zuege: 0, wagen: 0, sprung: [], luecke: [], neben: [] }; let now = 0;
      v.fly = null; v.cam.x = 24; v.cam.y = 16; v.cam.z = z * K / v.dpr; v.clampCam();
      S.train = function (ctx, P) {
        const id = S.trainId, was = T.get(id) || T.set(id, { t: 0, c: [] }).get(id), same = now - was.t < 200 && was.n !== now, c = [];
        for (let k = 0; k < C.length; k++) {
          const q = P[k]; if (!q.on) { c.push(null); continue; } c.push([q.px * K, q.py * K, q.a]); out.wagen++;
          if (k && P[k - 1].on) { const d = Math.hypot(q.px - P[k - 1].px, q.py - P[k - 1].py) * K, w = (C[k] + C[k - 1]) / 2 + G.Schiene.GAP; if (Math.abs(d - w) > 0.45) out.luecke.push([id, k, +(d - w).toFixed(2)]); }
          let m = 1e9; for (const e of g.rails) { const o = G.Schiene.geo(e, g, now); for (let i = 1; i < o.xs.length; i++) { const x = o.xs[i - 1], y = o.ys[i - 1], X = o.xs[i] - x, Y = o.ys[i] - y, l = X * X + Y * Y, t = l ? ((q.px - x) * X + (q.py - y) * Y) / l : 0, u = i === 1 ? Math.min(1, t) : i === o.xs.length - 1 ? Math.max(0, t) : Math.max(0, Math.min(1, t)); m = Math.min(m, Math.hypot(q.px - x - X * u, q.py - y - Y * u) * K); } } if (m > 0.35) out.neben.push([id, k, +m.toFixed(2)]);
          const b = same && was.c[k]; if (b) { const d = Math.hypot(c[k][0] - b[0], c[k][1] - b[1]), t = now - was.t, da = Math.abs(Math.atan2(Math.sin(q.a - b[2]), Math.cos(q.a - b[2]))); if (d / t > 0.06 || da > 0.25) out.sprung.push([id, k, +(d / t * 1000).toFixed(1), +da.toFixed(2), Math.round(t)]); }
        }
        if (was.n !== now) { was.t = now; was.n = now; was.c = c; } return old.apply(this, arguments);
      };
      const t0 = performance.now(); await new Promise((ok) => { const f = () => { now = performance.now(); v.draw(0, now); out.bilder++; if (now - t0 < sec * 1000) requestAnimationFrame(f); else ok(); }; f(); });
      out.zuege = T.size; S.train = old; for (const k of ['sprung', 'luecke', 'neben']) { const l = out[k]; out[k + 'N'] = l.length; out[k] = l.slice(0, 12); } return out;
    }, [+(E.SEK || 25), zooms[0]]);
    console.log(JSON.stringify(r)); await b.close(); return;
  }
  await p.evaluate(() => { G.debug.game.tick = function () {}; }); fs.mkdirSync(dir, { recursive: true });
  for (const o of what) for (const z of zooms) {
    const q = await p.evaluate(([o, z]) => {
      const g = G.debug.game, v = G.debug.view, K = G.PixWorld.K(g), T = globalThis.TB, m = o.split(':'); let x = 24, y = 17;
      if (m[0] === 'liste') return g.rails.map((e, i) => i + ' ' + e.a.type + '/' + e.a.level + ' (' + e.a.x + ',' + e.a.y + ') - ' + e.b.type + '/' + e.b.level + ' (' + e.b.x + ',' + e.b.y + ') ' + G.Schiene.geo(e, g, performance.now()).T.toFixed(0)).join('\n');
      if (m[0] === 'angriff') {   // two attacks held still, on their real front: the northern half goes out, the southern one comes in
        x = 44; y = 13; const h = g.human, f = g.players.find((f) => f && f !== h && f.alive), W = g.W, own = g.owner, A = new Set(), I = new Set();
        for (let t = 0; t < own.length; t++) { const e = own[t + 1], w = own[t - 1]; if (own[t] === f.id && (e === h.id || w === h.id) && t / W < 13) A.add(t); if (own[t] === h.id && (e === f.id || w === f.id) && t / W >= 13) I.add(t); }
        h.out = [{ active: true, a: h, tid: f.id, troops: 182000, want: 46000, front: A }]; h.inc = [{ active: true, a: f, tid: h.id, troops: 95400, want: 0, front: I }]; g.attacks = h.out.concat(h.inc);
      }
      if (m[0] === 'graben') { const q = g.players.find((q) => q && q.gr && q.gr.length), t = q ? g.trenchTile(q.gr[Math.floor(q.gr.length / 6) * 3]) : 0; x = +(m[1] || t % g.W); y = +(m[2] || Math.floor(t / g.W)); }
      if (m[0] === 'ort') { x = +m[1]; y = +m[2]; }
      if (m[0] === 'gleis') {
        const e = g.rails[+m[1]], geo = G.Schiene.geo(e, g, performance.now()), at = +m[3] < 0 ? geo.T + +m[3] : +m[3], n = e.path.length, P = {}; G.Schiene.at(geo, at, P); x = P.x; y = P.y;
        const u = Object.assign(Object.create(Object.getPrototypeOf(T.first)), T.first, { id: 7000 + +m[2], x: Math.round(x), y: Math.round(y), px: x, py: y, tile: Math.round(y) * g.W + Math.round(x), edge: e, pi: at / geo.T * (n - 1), mv: 0, st: -1, fwd: m[4] !== 'r' }); g[T.key] = g[T.key].filter((q) => !(q && q.edge && q.pi !== undefined)); g[T.key].push(u); v.tSeen = new Map(); v.tPark = [];
      }
      v.fly = null; v.cam.x = x + 0.5; v.cam.y = y + 0.5; v.cam.z = z * K / v.dpr; v.clampCam(); return null;
    }, [o, z]);
    if (q) { console.log(q); break; }
    await p.waitForTimeout(+(E.WARTE || 2500)); const f = path.join(dir, o.replace(/[:-]/g, '_') + '_' + z + '.png'); await p.screenshot({ path: f }); console.log(f, E.WAS ? await p.evaluate((w) => { const g = G.debug.game, v = G.debug.view; return JSON.stringify((0, eval)(w)(g, v)); }, E.WAS) : '');
  }
  const s = await p.evaluate(() => new Promise((r) => { const v = G.debug.view, t = []; let n = 0; const f = () => { const a = performance.now(); v.draw(0, performance.now()); t.push(performance.now() - a); if (++n < 20) requestAnimationFrame(f); else { t.sort((x, y) => x - y); r({ bild_ms: +t[10].toFixed(1), zellen_ms: +G.Steam.Front.ms.toFixed(1) }); } }; f(); }));
  console.log(JSON.stringify(s)); if (bad.length) { console.log('FEHLER', bad.slice(0, 6)); process.exitCode = 1; } await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
