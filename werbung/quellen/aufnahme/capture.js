// Smooth, deterministic video of the game «Grenzland» without a graphics card: the page's clock is virtual, every frame
// waits until the workers have painted what is in view, then is photographed and goes to ffmpeg.
//   node capture.js <shots.js> <id[,id…]|all> [--draft] [--out dir] [--fps 30] [--from f] 
// See README.md for the shot format.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execFileSync } = require('child_process');
const DIR = __dirname, ROOT = '/home/user/lllkkkopa';
const argv = process.argv.slice(2), flag = (n) => argv.includes('--' + n), val = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };
const DRAFT = flag('draft'), FPS = +val('fps', DRAFT ? 4 : 30), OUT = path.resolve(val('out', path.join(DIR, DRAFT ? 'drafts' : 'shots')));
const T0 = Date.now(), log = (...a) => console.log('[' + ((Date.now() - T0) / 1000).toFixed(0) + 's]', ...a);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- the page: a copy of docs/pixel.html with a few read-only peepholes (the repository is not touched) ----------
function pageHtml() {
  let h = fs.readFileSync(path.join(ROOT, 'docs', 'pixel.html'), 'utf8');
  const rep = (a, b) => { if (!h.includes(a)) throw new Error('hook not found: ' + a.slice(0, 60)); h = h.replace(a, () => b); };
  rep('    SHOW.gap = FL === lv && nIn ? nGap / nIn : 0;', '    PW.__f = { lv: lv, FL: FL, nIn: nIn, gap: nGap, drawn: drawn.length, FAR: FAR, noOv: drawn.filter(function (t) { return !t.ov; }).length, op: typeof OPNOW === "undefined" ? 1 : OPNOW };\n    SHOW.gap = FL === lv && nIn ? nGap / nIn : 0;');
  rep('  const BAD = new Set();', '  const BAD = new Set(); G.__open = function () { return OPEN.size; };');
  rep('const na = t.shown ? (t0 - t.shown) / S.fadeMs : 1,', 'const na = 1,');   // a tile is there at once: every frame waits for its tiles
  rep('  const OVQ = [];', '  const OVQ = []; PW.__ov = function () { return OVQ.length + OVBUSY.length; };');
  return h;
}

// ---------- the virtual clock, before anything of the page runs ----------
function clockInit(cfg) {
  const real = { now: performance.now.bind(performance), st: window.setTimeout.bind(window), raf: window.requestAnimationFrame.bind(window), Date: Date };
  const V = window.__v = { now: 1000, on: true, real, pend: 0, busy: new Map(), raf: [], id: 1, timers: new Map(), hooks: [], ev: [], fx: [], rec: false, t: 0 };
  const base = 1798650000000;
  performance.now = () => V.now;
  Date.now = () => base + Math.round(V.now);
  window.requestAnimationFrame = (f) => { const i = V.id++; V.raf.push([i, f]); return i; };
  window.cancelAnimationFrame = (i) => { V.raf = V.raf.filter((e) => e[0] !== i); };
  window.setTimeout = (f, ms, ...a) => { const i = V.id++; V.timers.set(i, { at: V.now + Math.max(0, +ms || 0), f, a }); return i; };
  window.setInterval = (f, ms, ...a) => { const i = V.id++, every = Math.max(4, +ms || 0); V.timers.set(i, { at: V.now + every, f, a, every }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { V.timers.delete(i); };
  window.requestIdleCallback = (f) => window.setTimeout(() => f({ didTimeout: false, timeRemaining: () => 50 }), 1);
  window.cancelIdleCallback = window.clearTimeout;
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => cfg.cores });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 4 });
  // the same dice in every run
  let q = cfg.dice || 20260; const dice = () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; };
  V.fix = null; Math.random = () => (V.fix !== null ? V.fix : dice());
  // jobs given to workers and not answered yet
  const W0 = window.Worker;
  window.Worker = class extends W0 {
    constructor(...a) { super(...a); this.__n = 0; this.addEventListener('message', () => { if (this.__n > 0) { this.__n--; V.pend--; } }); }
    postMessage(m, t) { if (!(m && m.style !== undefined)) { this.__n++; V.pend++; } return super.postMessage(m, t); }
  };
  // no sound while capturing (the real one is made afterwards, wav())
  V.OAC = window.OfflineAudioContext; window.AudioContext = undefined; window.webkitAudioContext = undefined;
  const anims = new WeakMap();
  V.css = () => { for (const a of document.getAnimations()) { let s = anims.get(a); if (s === undefined) { s = V.now; anims.set(a, s); try { a.pause(); } catch (e) { continue; } } const e = a.effect && a.effect.getComputedTiming(), t = V.now - s; try { if (e && isFinite(e.endTime) && t >= e.endTime) a.finish(); else a.currentTime = t; } catch (x) { /* gone */ } } };
  V.runRaf = () => { const l = V.raf; V.raf = []; for (const e of l) { try { e[1](V.now); } catch (x) { console.error('raf ' + (x.stack || x)); } } };
  V.tick = (dt) => {
    const to = V.now + dt;
    for (let n = 0; n < 5000; n++) { let b = null, bi = 0; for (const [i, t] of V.timers) if (t.at <= to && (!b || t.at < b.at)) { b = t; bi = i; } if (!b) break; V.now = Math.max(V.now, b.at); if (b.every) b.at = V.now + b.every; else V.timers.delete(bi); try { if (typeof b.f === 'function') b.f(...b.a); } catch (x) { console.error('timer ' + (x.stack || x)); } }
    V.now = to; V.runRaf(); V.css();
  };
  const yieldNow = () => new Promise((r) => real.st(r, 4));
  // until what is in view is painted
  V.state = () => { const G = window.G, f = G.PixWorld && G.PixWorld.__f, g = G.debug && G.debug.game; const o = G.__open ? G.__open() : 0, ov = G.PixWorld && G.PixWorld.__ov ? G.PixWorld.__ov() : 0; return { o, ov, f, ok: !g || (o === 0 && ov === 0 && (!f || f.FAR || f.op < 0.04 || (f.gap === 0 && f.FL === f.lv && f.drawn === f.nIn && f.noOv === 0))) }; };
  V.settle = async (maxMs) => {
    const t0 = real.now(); let calm = 0, n = 0, idle = t0;
    while (real.now() - t0 < maxMs) {
      await yieldNow(); V.runRaf(); n++;
      const s = V.state();
      if (s.ok) { if (++calm >= 2) return { n, ms: real.now() - t0, ok: true }; } else { calm = 0; if (s.o || s.ov || V.pend > 0) idle = real.now(); else if (real.now() - idle > 1500) return { n, ms: real.now() - t0, ok: true, idle: true }; await new Promise((r) => real.st(r, 12)); }
    }
    return { n, ms: real.now() - t0, ok: false, s: JSON.stringify(V.state()) };
  };
  // ---------- camera ----------
  const smooth = { lin: (k) => k, io: (k) => k * k * k * (k * (k * 6 - 15) + 10), out: (k) => 1 - Math.pow(1 - k, 3), in: (k) => k * k * k, sine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k) };
  V.camAt = (L, t) => {
    let i = 0; while (i + 1 < L.length && t >= L[i + 1].t) i++;
    const a = L[i], b = L[i + 1]; if (!b) return { x: a.x, y: a.y, z: a.z };
    const k = (smooth[b.ease || 'io'] || smooth.io)(Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))));
    const z = a.z * Math.pow(b.z / a.z, k), far = Math.abs(Math.log(b.z / a.z)) > 0.15, m = far ? (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z) : k;
    return { x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m, z };
  };
  // a camera that follows a unit: units move ten times a second, twice filtered (time constant `smooth`) it glides
  V.soft = (c) => { const tau = V.tau; if (!tau || !c) return c; let s = V.sf; if (!s) s = V.sf = { t: V.t, a: Object.assign({}, c), b: Object.assign({}, c) }; const dt = V.t - s.t; if (dt > 0) { const k = 1 - Math.exp(-dt / tau); for (const q of ['x', 'y', 'z']) { s.a[q] += (c[q] - s.a[q]) * k; s.b[q] += (s.a[q] - s.b[q]) * k; } s.t = V.t; } return { x: s.b.x, y: s.b.y, z: s.b.z }; };
  // the start of a shot: `cam` a list of keys, or a function (t, g) => {x, y, z}
  V.camera = (cam) => {
    const v = window.G.debug.view;
    if (!v.__draw) {
      v.__draw = v.draw; v.__fly = v.flyTo;
      v.draw = function (a, now) {
        if (V.cam) { const c = V.soft(typeof V.cam === 'function' ? V.cam(V.t, window.G.debug.game) : V.camAt(V.cam, V.t)); if (c) { this.fly = null; if (this.zoomStop) this.zoomStop(); this.zFree = true; this.zLock = 0; this.cam.z = c.z; this.cam.x = c.x + (0.5 - V.focus[0]) * this.cw / c.z; this.cam.y = c.y + (0.5 - V.focus[1]) * this.ch / c.z; if (c.roll === undefined) this.clampCam(); } }
        return this.__draw(a, now);
      };
      v.flyTo = function (...a) { if (!V.cam) return this.__fly(...a); };
    }
    V.cam = cam; V.focus = V.focus || [0.5, 0.5]; if (!cam) { v.zFree = false; }
  };
  // ---------- the finger ----------
  V.finger = (x, y, down, seen) => {
    let e = document.getElementById('__fing');
    if (!e) {
      e = document.createElement('div'); e.id = '__fing'; e.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:99999;pointer-events:none;';
      e.innerHTML = '<i style="position:absolute;left:-46px;top:-46px;width:92px;height:92px;border-radius:50%;border:3px solid #fff;box-sizing:border-box;opacity:0"></i><b style="position:absolute;left:-23px;top:-23px;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.62);border:3px solid #fff;box-sizing:border-box;box-shadow:0 3px 12px rgba(0,0,0,.55)"></b>';
      document.body.appendChild(e);
    }
    e.style.transform = 'translate(' + x + 'px,' + y + 'px)'; e.style.opacity = seen;
    e.lastChild.style.transform = 'scale(' + (1 - 0.28 * down) + ')'; e.lastChild.style.background = 'rgba(255,255,255,' + (0.55 + 0.35 * down) + ')';
  };
  V.ring = (k) => { const e = document.getElementById('__fing'); if (!e) return; const i = e.firstChild; i.style.opacity = k < 1 ? 0.9 * (1 - k) : 0; i.style.transform = 'scale(' + (0.4 + 0.9 * k) + ')'; };
  // ---------- sounds: names and times, for the sound design ----------
  V.wire = () => {
    const G = window.G, A = G.Audio, lastAt = {};
    A.play = (name, gap) => { if (!V.rec) return; const n = V.t; if (n - (lastAt[name] === undefined ? -9 : lastAt[name]) < (gap || 0.05)) return; lastAt[name] = n; V.ev.push({ t: +n.toFixed(3), sound: name }); };
    V.play0 = A.play;
    const f0 = G.onFx; G.onFx = (f, seen) => { if (V.rec) { const v = G.debug.view, c = v.cam; const e = { t: +V.t.toFixed(3), fx: f.k, seen: !!seen }; if (f.x !== undefined) { e.sx = +(((f.x + 0.5 - c.x) * c.z + v.cw / 2) / v.cw).toFixed(2); e.sy = +(((f.y + 0.5 - c.y) * c.z + v.ch / 2) / v.ch).toFixed(2); } for (const k of ['big', 'head', 'mine', 'amt', 'r', 'u']) if (typeof f[k] === 'number' || f[k] === true) e[k] = f[k]; V.fx.push(e); } return f0(f, seen); };
  };
  // ---------- building a stage on the Earth (setup functions of shots) ----------
  V.ll = (lon, lat) => { const G = window.G, g = G.debug.game, L = V.lats || (V.lats = G.rowLats(g.H, { proj: 'pat', lat: [-79.9745, 79.5] })); let y = 0; while (y < g.H - 1 && L[y] > lat) y++; return [Math.round((lon - G.EARTH_LON0) / 360 * g.W), y]; };
  V.own = (p, x, y, r, only) => { const g = window.G.debug.game; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const w = r * (1 + 0.12 * Math.sin(Math.atan2(dy, dx) * 5 + x) + 0.07 * Math.sin(Math.atan2(dy, dx) * 11 + y)); if (dx * dx + dy * dy > w * w) continue; const X = x + dx, Y = y + dy, t = Y * g.W + X; if (X < 0 || Y < 0 || X >= g.W || Y >= g.H || !g.map.land[t] || g.owner[t] === p.id || (only && !only(X, Y))) continue; g.conquer(p, t); } };
  V.put = (p, type, x, y, lv) => { const g = window.G.debug.game; const u = g.levelPlace(p, type, x, y, lv); if (!u) console.error('put failed ' + type + ' ' + x + ',' + y); return u; };
  V.ship = (p, x, y, cls, mk, fit) => { const G = window.G, g = G.debug.game, t = y * g.W + x; const u = g.newUnit(G.UT.WARSHIP, p, t); u.cls = cls | 0; u.hp = G.SHIP_CLASS[u.cls].hp; u.patrol = t; u.shotAt = 0; u.target = null; u.path = null; u.pi = 0; u.wait = false; if (g.langShip) g.langShip(u); g.addUnit(u); if (mk) u.mk = mk; if (fit) u.fit = fit; if (g.shipFull) u.hp = g.shipFull(u); return u; };
  V.tech = (p, l) => { const G = window.G, g = G.debug.game; p.tech = p.tech || {}; for (const k of l || G.TECH_ECO.map((t) => t.id)) g.techDone(p, k); p.st = { oel: 5e8, stahl: 5e8, elek: 5e8 }; };
  V.stop = () => { V.runAt = 1e9; V.off = 1; };   // the recorded orders end here
  // more ticks than the button gives (8x and up), with the interface told once
  V.ticks = (n) => { const h = window.G.debug.host; while (n > 0) { const m = Math.min(8, n); h.step(Array.from({ length: m }, () => V.orders ? V.orders(window.G.debug.game) : []), false); n -= m; } };
}

// the game's own sounds of a shot, rendered offline by the game's own code (src/06a_audio.js)
async function wav(page, ev, dur, music) {
  const src = fs.readFileSync(path.join(ROOT, 'src', '06a_audio.js'), 'utf8');
  return page.evaluate(async ([src, ev, dur, music]) => {
    const V = window.__v, rate = 48000, oc = new V.OAC(2, Math.ceil(rate * (dur + 1.5)), rate); let now = 0;
    Object.defineProperty(oc, 'currentTime', { get: () => now }); Object.defineProperty(oc, 'state', { get: () => 'running' });
    const g2 = { within: (v, a, b) => Math.max(a, Math.min(b, v)) }, ivs = [], win = { AudioContext: function () { return oc; } };
    new Function('globalThis', 'window', 'setInterval', 'clearInterval', src)({ G: g2 }, win, (f) => { ivs.push(f); return 1; }, () => {});
    const A = g2.Audio; A.on.music = music; A.on.sfx = !music; A.init(); if (A.failed) return null;
    if (music) for (now = 0; now < dur + 1; now += 0.1) ivs.forEach((f) => f()); else for (const e of ev) { if (!e.sound) continue; now = e.t; A.play(e.sound, 0.001); }
    const b = await oc.startRendering(), n = b.length, L = b.getChannelData(0), R = b.getChannelData(1), out = new DataView(new ArrayBuffer(44 + n * 4));
    const s = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, rate, true); out.setUint32(28, rate * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); s(36, 'data'); out.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { out.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); out.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    let bin = ''; const u = new Uint8Array(out.buffer); for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(bin);
  }, [src, ev, dur, !!music]);
}

let SERVER = null;
async function open(spec) {
  if (!SERVER) { const html = pageHtml(); SERVER = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); }); await new Promise((r) => SERVER.listen(0, '127.0.0.1', r)); }
  const vw = spec.vw || 540, vh = spec.vh || 960, dpr = spec.dpr || 2;
  const browser = await chromium.launch({ args: ['--force-device-scale-factor=' + dpr, '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-vsync', '--force-color-profile=srgb', '--js-flags=--max-old-space-size=4096'] });
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, hasTouch: !!spec.touch, isMobile: false, locale: 'de-CH' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => log('PAGEERROR', e.message.slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') log('CONSOLE', m.text().slice(0, 300)); });
  await page.addInitScript(clockInit, { cores: 4, dice: spec.dice });
  await page.addInitScript({ path: path.join(DIR, 'pagelib.js') });
  await page.addInitScript((c) => { try { localStorage.setItem('grenzland.v1', JSON.stringify(c)); } catch (e) { /* */ } }, Object.assign({ name: 'Schweiz', flag: 'CH', color: 0, bots: 600, botsV3: true, music: false, sfx: true }, spec.cfg || {}));
  const url = 'http://127.0.0.1:' + SERVER.address().port + '/pixel.html?worker=0&gl=1&live=1&spar=0' + (spec.query || '');
  await page.goto(url);
  const ev = (f, a) => page.evaluate(f, a);
  const spin = async (cond, ms, dt) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(cond)) return; await ev((d) => { window.__v.tick(d); }, dt || 33.3); await wait(10); } throw new Error('timeout: ' + String(cond).slice(0, 120)); };
  await spin(() => !!(window.G && G.debug), 60000);
  if (await ev(() => devicePixelRatio) !== dpr) log('WARNING: pixel ratio', await ev(() => devicePixelRatio));
  await ev(() => { __v.wire(); const S = G.PIX_STYLE; S.settleMs = 0; S.upMax = 9999; S.cacheMB = 700; S.budgetMs = 1e9; });
  return { browser, page, ev, spin };
}
// ---------- where a shot begins ----------
async function begin(o, spec) {
  const { ev, spin } = o;
  if (spec.scene) {
    await ev((n) => G.Neuheiten.start(n), spec.scene);
    await spin(() => G.debug.game && G.debug.game.phase === 'play', 90000);
    await ev(() => { const v = G.debug.view; if (v.nwTour) { v.nwTour.off = true; v.nwTour.done = true; } G.debug.game.lv.def.look = null; });
  } else if (spec.run || spec.earth) {
    const run = spec.run ? JSON.parse(fs.readFileSync(path.resolve(DIR, spec.run), 'utf8')) : { seed: spec.earth.seed || 7, log: [], sums: [] };
    await ev((r) => { window.__run = r; if (r.opt) { G.debug.cfg.diff = r.opt.difficulty; G.debug.cfg.bots = r.opt.bots; } __v.fix = (r.seed + 0.5) / 2e9; document.getElementById('fStart').click(); }, run);
    await spin(() => !!(G.debug.game && G.debug.game.players.length > 5), 300000);
    await ev(() => { __v.fix = null; G.ui.setPaused(true); const g = G.debug.game; __v.runAt = 0; if (window.__run.world) { g.human.spawned = true; g.human.alive = false; } else for (const p of g.players) if (p && p !== g.human && p.name === g.human.name) { p.name = ' '; p.flag = ''; } if (g.ticks) console.error('game already at tick ' + g.ticks);
      // the recorded orders of the run, before the tick they belong to
      __v.replay = function (g) { const L = window.__run.log; while (__v.runAt < L.length && L[__v.runAt][0] <= g.ticks) { const c = L[__v.runAt++][1]; const why = g.exec(g.human.id, c); if (why && !__v.stray) { __v.stray = true; console.error('order refused at ' + g.ticks + ': ' + why + ' ' + JSON.stringify(c)); } } };
      const t0 = g.tick; g.tick = function () { __v.replay(this); const r = t0.apply(this, arguments); return r; };
      __v.sum = new Map(); const s = window.__run.sums || []; for (let i = 0; i < s.length; i += 2) __v.sum.set(s[i], s[i + 1]); });
    const n = await ev(() => { let k = 0; while (!document.getElementById('lade').hidden && k++ < 3) __v.tick(33); return k; });
    await spin(() => { const l = document.getElementById('lade'); return !l || l.hidden; }, 240000);
    await ev(() => { const s = document.getElementById('spawnBar'); if (s) s.hidden = true; });
    if (spec.ff) await forward(o, spec.ff);
    await ev(() => G.ui.setPaused(false));
    void n;
  }
}
// the game run on to a tick (Earth), with the checksums of the run compared
async function forward(o, to) {
  let at = 0;
  do {
    at = await o.ev((to) => {
      const g = G.debug.game, t0 = __v.real.now();
      while (g.ticks < to && __v.real.now() - t0 < 8000) { g.tick(); if (g.ticks % 100 === 0 && __v.sum.has(g.ticks) && !__v.off) { if (g.checksum() !== __v.sum.get(g.ticks)) { __v.off = g.ticks; console.error('REPLAY DIFFERS from tick ' + g.ticks); } } g.events.length = 0; }
      G.debug.view.flush(1e9); return g.ticks;
    }, to);
    log('Tick', at, '/', to);
  } while (at < to);
}

const CINE = '#app>*:not(canvas),#hud{opacity:0!important;pointer-events:none!important}';
async function shoot(o, S) {
  const { page, ev } = o, dur = S.dur, n = Math.round(dur * FPS), dt = 1000 / FPS;
  fs.mkdirSync(OUT, { recursive: true });
  if (S.fog === false) await ev(() => { G.debug.game.opts.fog = false; });
  if (S.setup) await ev('(' + S.setup.toString() + ')()');
  // the interface: none, all, or all but what a style hides
  await ev(([ui, css, cine]) => { let s = document.getElementById('__css'); if (!s) { s = document.createElement('style'); s.id = '__css'; document.head.appendChild(s); } s.textContent = (ui === 'none' ? cine : '') + '#nwBar,#lvTip,#lvBar{display:none!important}' + (css || ''); }, [S.ui || 'none', S.css || '', CINE]);
  let cam = S.cam; if (Array.isArray(cam)) cam = cam.map((k) => Array.isArray(k) ? { t: k[0], x: k[1], y: k[2], z: k[3], ease: k[4] } : k);
  await ev(([f, tau]) => { __v.focus = f; __v.tau = tau; __v.sf = null; }, [S.focus || [0.472, 0.443], S.smooth || 0]);
  await ev(([cam, fn]) => { __v.t = 0; __v.camera(fn ? (0, eval)('(' + fn + ')') : cam); }, typeof cam === 'function' ? [null, cam.toString()] : [cam || null, null]);
  const fnSpeed = typeof S.speed === 'function' ? S.speed : null, speed = fnSpeed ? 0.5 : S.speed || 1, base = [1, 2, 4].includes(speed) ? speed : 1;
  await ev((b) => { for (let i = 0; i < 3; i++) if (+document.getElementById('bSpeed').textContent.replace(/\D/g, '') !== b) document.getElementById('bSpeed').click(); if (document.getElementById('bSpeed').textContent.replace(/\D/g, '') !== String(b)) console.error('speed ' + document.getElementById('bSpeed').textContent); }, base);
  // run in: the scene plays (seconds of the game) before the first picture
  if (S.pre) { for (let i = 0; i < S.pre * 15; i++) await ev(() => __v.tick(66.7)); }
  for (let i = 0; i < 6; i++) { await ev(() => __v.tick(1)); await ev(() => __v.settle(20000)); }
  let st = await ev(() => __v.settle(60000)); log(S.id, 'ready', JSON.stringify(st), await ev(() => JSON.stringify({ tick: G.debug.game && G.debug.game.ticks, f: G.PixWorld.__f })));
  const file = path.join(OUT, S.id + '.mp4'), part = file.replace(/\.mp4$/, '.part.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', DRAFT ? 'veryfast' : 'medium', '-crf', DRAFT ? '22' : '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-r', String(FPS), part], { stdio: ['pipe', 'inherit', 'inherit'] });
  const cdp = await page.context().newCDPSession(page), acts = (S.do || []).slice().sort((a, b) => a.t - b.t), done = new Set(), moves = [];
  await ev(() => { __v.ev = []; __v.fx = []; __v.rec = true; });
  const track = [];
  let extra = 0, slow = 0, bad = 0, fin = { x: 270, y: 1040, seen: 0 }, ringAt = -9, held = false;
  // the finger: every action with `tap` or `drag` is a target; it glides there in `lead` seconds
  const where = async (p) => p === undefined ? null : Array.isArray(p) ? p : await ev((p) => { if (typeof p === 'object') { const v = G.debug.view, c = v.cam; return [(p.x + 0.5 - c.x) * c.z + v.cw / 2, (p.y + 0.5 - c.y) * c.z + v.ch / 2]; } const l = [...document.querySelectorAll(p)].filter((e) => e.offsetParent !== null || e.getClientRects().length); if (!l.length) return null; const r = l[0].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, p);
  for (let i = 0; i < n; i++) {
    const t = i / FPS;
    await ev((t) => { __v.t = t; }, t);
    for (const a of acts) {
      if (a.run && t >= a.t && !done.has(a)) { done.add(a); await ev('(' + a.run.toString() + ')()'); }
      const pt = a.tap || a.drag; if (!pt) continue;
      const lead = a.lead === undefined ? 0.5 : a.lead, len = a.drag ? a.len || 1 : 0.12;
      if (t >= a.t - lead && t < a.t && !done.has(a)) { if (!a.from) { a.from = [fin.x, fin.y]; } a.to = await where(a.drag ? a.drag[0] : a.tap) || a.to || a.from; const k = (t - a.t + lead) / lead, e = k * k * (3 - 2 * k); fin.x = a.from[0] + (a.to[0] - a.from[0]) * e; fin.y = a.from[1] + (a.to[1] - a.from[1]) * e; fin.seen = Math.min(1, fin.seen + 0.2 * 30 / FPS); if (!S.touch) await page.mouse.move(fin.x, fin.y); }
      if (t >= a.t && !done.has(a)) { done.add(a); const p = await where(a.drag ? a.drag[0] : a.tap); if (!p) { log('no target for', JSON.stringify(a.tap || a.drag)); continue; } fin.x = p[0]; fin.y = p[1]; fin.seen = 1; ringAt = t; held = true; a.at = t; a.end = t + len; if (S.touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] }); else { await page.mouse.move(p[0], p[1]); await page.mouse.down({ button: a.button || 'left' }); } }
      if (a.at !== undefined && !a.up) {
        if (a.drag) { const k = Math.min(1, (t - a.at) / len), e = k * k * (3 - 2 * k), q = e * (a.drag.length - 1), j = Math.min(a.drag.length - 2, Math.floor(q)), A = await where(a.drag[j]), B = await where(a.drag[j + 1]), u = q - j; fin.x = A[0] + (B[0] - A[0]) * u; fin.y = A[1] + (B[1] - A[1]) * u; if (S.touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: fin.x, y: fin.y }] }); else await page.mouse.move(fin.x, fin.y); }
        if (t >= a.end) { a.up = true; held = false; if (S.touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await page.mouse.up({ button: a.button || 'left' }); moves.push({ t: +a.at.toFixed(2), tap: true }); if (a.hide) fin.seen = 0.01; }
      }
    }
    const rate = typeof S.rate === 'function' ? S.rate(t) : S.rate || 1;
    extra += speed === base ? 0 : ((fnSpeed ? fnSpeed(t) : speed) - base) * dt * rate / 100; const m = Math.floor(extra); extra -= m;
    await ev(([d, m, f, ring, held]) => { if (m > 0) __v.ticks(m); __v.tick(d); if (f) { __v.finger(f.x, f.y, held ? 1 : 0, f.seen); __v.ring(ring); } }, [dt * rate, m, fin.seen > 0 ? fin : null, (t - ringAt) / 0.45, held]);
    st = await ev((ms) => __v.settle(ms), S.settle || 15000); slow += st.ms; if (!st.ok) { bad++; if (bad < 4) log('frame', i, 'not settled', st.s); }
    if (S.each) track.push(await ev('(' + S.each.toString() + ')()'));
    const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true });
    if (!ff.stdin.write(Buffer.from(r.data, 'base64'))) await new Promise((q) => ff.stdin.once('drain', q));
    if (i % Math.max(1, Math.round(FPS)) === 0) log(S.id, t.toFixed(1) + ' s of ' + dur, 'settle ' + st.ms.toFixed(0) + ' ms', 'bad ' + bad);
  }
  await ev(() => { __v.rec = false; });
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); fs.renameSync(part, file);
  const all = await ev(() => ({ s: __v.ev, f: __v.fx, tick: G.debug.game ? G.debug.game.ticks : 0 }));
  const events = all.s.concat(all.f, moves.map((m) => ({ t: m.t, finger: 'tap' }))).sort((a, b) => a.t - b.t);
  fs.writeFileSync(path.join(OUT, S.id + '.events.json'), JSON.stringify({ id: S.id, dur, fps: FPS, unsettled: bad, note: 'sound: the sounds the game itself plays (names of src/06a_audio.js); fx: what happens on the map, sx/sy = place on screen 0..1', events }, null, 1));
  if (S.each) fs.writeFileSync(path.join(OUT, S.id + (S.trackName || '.track.json')), JSON.stringify({ fps: FPS, frames: track }));
  if (!DRAFT) { const b = await wav(page, all.s, dur, false); if (b) fs.writeFileSync(path.join(OUT, S.id + '.game.wav'), Buffer.from(b, 'base64')); }
  sheet(file, S.id, dur);
  log(S.id, 'done', n, 'frames, unsettled', bad, 'tick', all.tick);
}
function sheet(file, id, dur) {
  const c = 6, r = 2; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-vf', `fps=${c * r}/${dur},scale=230:-1,tile=${c}x${r}:padding=4`, '-frames:v', '1', path.join(OUT, id + '.sheet.png')]);
}
module.exports = { open, begin, forward, shoot, wav, log };
if (require.main === module) (async () => {
  const lib = require(path.resolve(argv[0])), ids = (argv[1] || 'all').split(',');
  const list = Object.keys(lib).filter((k) => ids.includes(k) || ids[0] === 'all').map((k) => Object.assign({ id: k }, lib[k]));
  if (!list.length) throw new Error('no such shot');
  let o = null, key = '';
  for (const S of list) {
    if (flag('skip') && fs.existsSync(path.join(OUT, S.id + '.mp4'))) { log('skip', S.id); continue; }
    try {
      // shots of the same run at later ticks share one page
      const k = S.run ? S.run + (S.touch ? 't' : '') + (S.dpr || 2) + (S.vw || '') : '';
      if (o && k && k === key && S.ff >= await o.ev(() => G.debug.game.ticks)) { await o.ev(() => G.ui.setPaused(true)); await forward(o, S.ff); await o.ev(() => G.ui.setPaused(false)); }
      else { if (o) await o.browser.close(); o = await open(S); await begin(o, S); }
      key = k; await shoot(o, S);
    } catch (e) { log('ERROR', S.id, e.stack); process.exitCode = 1; if (o) { try { await o.browser.close(); } catch (x) { /* */ } o = null; } key = ''; }
  }
  if (o) await o.browser.close(); process.exit();
})();
