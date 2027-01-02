// Pixel version, «Rework» (25.12.2026, Lenno): the switch, the canvases and everything that moves. The pictures
// come from 06n_oben.js (painter, parts, ships, planes) and 06o_orte.js (places). G.Rework stands in for
// G.Real (src/06m_real.js) where the page draws ships, planes and buildings and takes the rest (smoke of
// explosions, rockets, trains) from it. Display only, nothing here changes the game.
//
// A place is painted in workers of its own (10 to 50 ms each, too long for a frame), as an image of the size
// it is shown at: 1/1, 1/2, 1/4 or 1/8. Until it is there the building keeps the picture it had, or its sign.
// Ships, planes and the small moving things are painted on the page, a few a frame, once per direction.
(function () {
  'use strict';
  const G = globalThis.G, R = G.Real, O = G.Oben;
  if (!R || !O) return;
  const W = G.Rework = Object.create(R), UT = G.UT, TAU = Math.PI * 2, perf = performance;
  const LIMIT = 56e6, BUDGET = 4;   // bytes of pictures kept; ms per frame for new small ones
  const DIRS = 48;
  W.on = false;   // (off until the settings or a game switch it on, src/07_ui.js)
  G.PIX_STYLE.rework = false;
  // half sizes of the places in art pixels by the stages A to E of the landscape's plans (src/06h_pixmap.js yardPlan)
  { const r = G.PIX_STYLE.reworkR = {}, S = O.SIZE, at = [0, 2, 4, 7, 9]; for (const [k, n] of [['factory', 2], ['port', 3], ['defense', 4], ['sam0', 5], ['airfield', 6], ['silo', 7]]) r[n] = at.map(function (s) { const q = S[k][s]; return typeof q === 'number' ? [q / 4, q / 4, q / 4] : [q[0] / 4, q[1] / 4, q[2] / 4]; }); }
  // the matt borders and stronger land colours of «Rework»; without it the numbers of 06c_pixel.js
  // (26.12.2026, Lenno: «the colours still don't match when zooming»: near and in the middle the lands lie in the same
  // pale colour over the ground as on the far map: pale, a share of white; fillMid, fillNear, how much covers the ground)
  const LOOK = { coastA: 0.5, foeA: 0.5, ownBand: 8, ownSat: 1.1, satF: 1, pale: 0.3, dull: 0, fillMid: 0.7, fillNear: 0.56 }, PLAIN = {};
  for (const k of ['pale', 'satF', 'dull']) if (G.PIX_STYLE[k] === undefined) G.PIX_STYLE[k] = 0;
  for (const k in LOOK) PLAIN[k] = G.PIX_STYLE[k];
  W.near = false;   // the landscape with its places is on the screen (set by src/06_view.js)
  W.set = function (on) {
    on = !!on; if (W.on === on) return;
    W.on = on; R.skin = on ? skin : null; G.PIX_STYLE.rework = on;
    if (!(G.Ernst && G.Ernst.tune())) W.look();
  };
  // the numbers of the look put in place («Ernster Look»: its own over them, src/06z_ernst.js)
  W.look = function () {
    Object.assign(G.PIX_STYLE, W.on ? LOOK : PLAIN, G.Ernst && G.Ernst.on ? G.Ernst.LOOK : null);
    if (G.PixWorld && G.PixWorld.restyle) G.PixWorld.restyle();
  };
  // the ground round a place as calm as the map under the sheet of «Ernster Look»: the same colour mixed in
  const calm = function (px, v) { if (v) { const k = 1 - v[3], r = v[0] * v[3], g = v[1] * v[3], b = v[2] * v[3]; for (let i = 0; i < px.length; i += 4) { px[i] = px[i] * k + r; px[i + 1] = px[i + 1] * k + g; px[i + 2] = px[i + 2] * k + b; } } return px; };

  // ---------------------------------------------------------------- the canvases
  const KEEP = new Map(), STATE = new WeakMap();
  let BYTES = 0, FRAME = 0, spent = 0, made = 0;
  W.frame = function () {
    FRAME++; spent = 0; pump();
    if (BYTES > LIMIT) for (const [k, e] of KEEP) { if (e.seen >= FRAME - 2) continue; drop(k, e); if (BYTES < LIMIT * 0.8) break; }   // the longest unused first (touch puts them last)
  };
  function drop(k, e) { KEEP.delete(k); BYTES -= e.bytes; if (e.cv.close) e.cv.close(); }
  function touch(k, e) { if (e.seen !== FRAME) { if (FRAME - e.seen > 30) { KEEP.delete(k); KEEP.set(k, e); } e.seen = FRAME; } return e; }
  function keep(k, cv, f, meta) { const old = KEEP.get(k); if (old) drop(k, old); const e = { cv: cv, f: f, w: cv.width * f, h: cv.height * f, meta: meta, seen: FRAME, bytes: cv.width * cv.height * 4, sh: null }; KEEP.set(k, e); BYTES += e.bytes; made++; return e; }
  W.stats = function () { return { made: made, kept: KEEP.size, mb: BYTES / 1e6, open: OPEN.size }; };
  // the size for d device pixels per picture pixel: 0 full, 1 half, 2 a quarter, 3 an eighth
  // ships and planes near by are painted twice as fine and, up to a certain size, shrunk again: soft edges, no steps (27.12.2026)
  function sizeOf(d) { return d >= 1.35 ? -1 : sizeFor(d); }
  function sizeFor(d) { return d >= 0.7 ? 0 : d >= 0.35 ? 1 : d >= 0.17 ? 2 : 3; }
  const ownKey = function (p) { return p ? p.id + ':' + ((p.r << 16) | (p.g << 8) | p.b) : ''; };
  function canvasOf(px, w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0); return cv; }
  // a picture on the screen: its middle at (x, y), one picture pixel U CSS pixels; on whole device pixels, but
  // while the zoom glides (W.free) exactly where it is, or it would shake against the ground
  function blit(ctx, e, x, y, U, dpr) {
    const w = e.w * U, h = e.h * U, s = w * dpr / e.cv.width;
    ctx.imageSmoothingEnabled = !(s > 0.98 && Math.abs(s - Math.round(s)) < 0.02);
    if (W.free) { ctx.imageSmoothingEnabled = true; ctx.drawImage(e.cv, x - w / 2, y - h / 2, w, h); return; }
    ctx.drawImage(e.cv, Math.round((x - w / 2) * dpr) / dpr, Math.round((y - h / 2) * dpr) / dpr, w, h);
  }

  // one that moves: exactly where it is, and turned by what its direction leaves (a picture stands for 7.5°; without
  // this a ship on a bend went round in jerks and trembled between the pixels)
  function blitTo(ctx, e, x, y, U, dpr, a) {
    const c = Math.cos(a - (e.a || 0)) * dpr, s = Math.sin(a - (e.a || 0)) * dpr, w = e.w * U, h = e.h * U;
    ctx.imageSmoothingEnabled = true; ctx.setTransform(c, s, -s, c, x * dpr, y * dpr); if (R.roll !== 1) { const q = e.a || 0; ctx.rotate(q); ctx.scale(1, R.roll); ctx.rotate(-q); } ctx.drawImage(e.cv, -w / 2, -h / 2, w, h); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------------------------------------------------------------- places: painted in workers
  const OPEN = new Map(), ASK = new Map();   // what is being painted; what this frame would like
  let WK = null;
  function workMain() {
    const O = G.Oben, KEPT = new Map(), calm = G.calm;
    onmessage = function (e) {
      const m = e.data; let q = KEPT.get(m.base);
      try {
        if (!q) { q = O.build(m.kind, m.s, m.o, m.still); if (KEPT.size > 5) KEPT.delete(KEPT.keys().next().value); KEPT.set(m.base, q); }
        const px = O.shrink(q.p.finish(m.rgb, { fill: m.fill }), q.p.w, q.p.h, m.f);
        createImageBitmap(new ImageData(calm(new Uint8ClampedArray(px.px.buffer), m.veil), px.w, px.h)).then(function (bm) { postMessage({ key: m.key, bm: bm, meta: q.meta }, [bm]); }, function () { postMessage({ key: m.key }); });
      } catch (err) { postMessage({ key: m.key, err: String(err && err.stack || err) }); }
    };
  }
  function workers() {
    if (WK) return WK;
    WK = [];
    try {
      const url = URL.createObjectURL(new Blob(['globalThis.G = { OBEN_FNS: [] };\nG.calm = ' + calm.toString() + ';\n(' + G.OBEN_FNS[0].toString() + ')();\n(' + G.OBEN_FNS[1].toString() + ')();\n(' + workMain.toString() + ')();'], { type: 'text/javascript' }));
      const n = (navigator.hardwareConcurrency || 2) >= 8 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const w = new Worker(url), slot = { w: w, n: 0 };
        w.onmessage = function (e) { const m = e.data, j = OPEN.get(m.key); slot.n--; OPEN.delete(m.key); if (m.err) { BAD.add(m.key); console.error('Rework', m.key, m.err); return; } if (m.bm && j) keep(m.key, m.bm, j.f, ready(m.meta)); };
        w.onerror = function () { slot.dead = true; };
        WK.push(slot);
      }
    } catch (e) { WK = []; }
    return WK;
  }
  const BAD = new Set();
  function pump() {
    if (!ASK.size) return;
    const ws = workers().filter(function (s) { return !s.dead; });
    if (!ws.length) {   // no workers here: one a frame on the page
      const j = ASK.values().next().value, q = O.build(j.kind, j.s, j.o, j.still);
      const px = O.shrink(q.p.finish(j.rgb, { fill: j.fill }), q.p.w, q.p.h, j.f); keep(j.key, canvasOf(calm(px.px, j.veil), px.w, px.h), j.f, ready(q.meta)); ASK.clear(); return;
    }
    for (const j of ASK.values()) { let s = ws[0]; for (const q of ws) if (q.n < s.n) s = q; if (s.n >= 2) break; s.n++; OPEN.set(j.key, j); s.w.postMessage(j); }
    ASK.clear();
  }
  // the ways of a town's cars get their lengths once
  function ready(M) { for (const c of (M.cars || []).concat(M.main || [])) { const q = c.way || c.loop, l = [0]; for (let i = 2; i < q.length; i += 2) l.push(l[l.length - 1] + Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1])); c.q = q; c.l = l; c.len = l[l.length - 1]; } return M; }
  function place(kind, s, o, ok, p, lv) {
    const still = lv >= 2, base = kind + s + '/' + ok + (still ? 's' : ''), key = base + '/' + lv + '/' + (G.PIX_STYLE.fill ? 'F' : '') + (G.Ernst && G.Ernst.on ? 'E' : '') + ownKey(p), e = KEEP.get(key);
    if (e) return touch(key, e);
    if (!OPEN.has(key) && !ASK.has(key) && !BAD.has(key)) ASK.set(key, { key: key, base: base, kind: kind, s: s, o: o, still: still, f: 1 << lv, rgb: p ? [p.r, p.g, p.b] : null, fill: p && G.PIX_STYLE.fill ? G.PIX_STYLE.fillNear : 0, veil: G.Ernst && G.Ernst.on ? G.Ernst.VEIL : null });
    return null;
  }

  // ---------------------------------------------------------------- small pictures: painted on the page
  // name: a ship or plane (O.UNITS) or a small thing (O.SMALL); dir of n; null: not now
  function sprite(name, dir, n, p, lv, arg, flat) {
    const key = name + ':' + dir + ':' + (arg === undefined ? '' : arg) + ':' + lv + ':' + ownKey(p), e = KEEP.get(key);
    if (e) return touch(key, e);
    if (spent > BUDGET) {   // the direction beside it, if that is there
      for (let i = 1; i < 5; i++) for (const s of [i, -i]) { const k = name + ':' + ((dir + s + n) % n) + ':' + (arg === undefined ? '' : arg) + ':' + lv + ':' + ownKey(p), q = KEEP.get(k); if (q) return touch(k, q); }
      if (spent > 3 * BUDGET) return null;
    }
    const t0 = perf.now(), a = dir / n * TAU, unit = O.UNITS[name], fine = unit && lv < 1 ? 2 : 1, q = unit ? O.unit(name, a, arg !== 'full', fine) : O.small(name, a, arg), f = lv < 0 ? 0.5 : 1 << lv, px = O.shrink(q.finish(p ? [p.r, p.g, p.b] : null, { flat: flat }), q.w, q.h, f * fine), r = keep(key, canvasOf(px.px, px.w, px.h), f, null); r.a = a;
    spent += perf.now() - t0;
    return r;
  }
  const dirOf = function (a, n) { return ((Math.round(a / TAU * n) % n) + n) % n; };
  function shadeOf(e) {
    if (e.sh) return e.sh;
    const cv = document.createElement('canvas'); cv.width = e.cv.width; cv.height = e.cv.height; const c = cv.getContext('2d'); c.drawImage(e.cv, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#1c183e'; c.fillRect(0, 0, cv.width, cv.height);
    return (e.sh = { cv: cv, w: e.w, h: e.h, a: e.a });
  }
  const FLY = { fighter: 1, bomber: 1, stealth: 1, recon: 1, cargo: 1, cas: 1 }; for (const k in O.UNITS) if (/^(fighter|bomber|stealth)\d$/.test(k)) FLY[k] = 1;
  let OIL = false;   // the merchant that is just being drawn has oil aboard: a tanker
  let GAME = null, MK = 0;   // the model of the warship that is just being drawn (u.mk), 0: the common picture
  function skin(ctx, kind, p, x, y, len, a, dpr, sh) {
    if (OIL) kind = 'tank' + kind[5]; const l = O.UNITS[kind]; if (!l) return false; if (sh !== 1 && MK && kind.length === 4) kind = O.model(kind, MK);
    if (sh === 1) return true;   // on the water: in the picture
    const U = len / l, e = sprite(kind, dirOf(a, DIRS), DIRS, p, sizeOf(U * dpr), undefined, !!FLY[kind]);
    if (!e) return false;
    blitTo(ctx, sh ? shadeOf(e) : e, x, y, U, dpr, a);
    return true;
  }
  // the picture of a model for the windows (nose up), w pixels wide: an <img>; '' where there is none
  const ART = { jaeger: 'fighter', bomber: 'bomber', tarnb: 'stealth' }, HULL = { zerst: 'war0', schlacht: 'war1', uboot: 'war2', traeger: 'war3', wtower: 'war4' }, PIC = new Map();
  W.pic = function (line, mk, p, w) {
    const ship = HULL[line], k = ship ? O.model(ship, mk) : line === 'cas' ? line : (ART[line] || '') + mk; if (!O.UNITS[k]) return '';
    const id = k + ownKey(p); let u = PIC.get(id);
    if (!u) {
      const q = O.unit(k, ship ? -Math.PI / 5 : -Math.PI / 2, !ship), px = q.finish(p ? [p.r, p.g, p.b] : null, { flat: true }), cv = canvasOf(px, q.w, q.h), m = document.createElement('canvas'), n = ship ? Math.round(O.UNITS[k] * 0.92) : ART[line] === 'fighter' ? 48 : line === 'cas' ? 56 : 108; m.width = m.height = n;
      m.getContext('2d').drawImage(cv, Math.round((n - q.w) / 2), Math.round((n - q.h) / 2)); if (PIC.size > 60) PIC.clear(); PIC.set(id, u = m.toDataURL());
    }
    return '<img class="mpic" alt="" width="' + w + '" height="' + w + '" src="' + u + '">';
  };
  R.skin = W.on ? skin : null;
  function thing(ctx, name, x, y, a, n, p, U, dpr, arg, flat) { const e = sprite(name, dirOf(a, n), n, p, Math.min(1, sizeFor(U * dpr)), arg, flat); if (e) { if (n > 1) blitTo(ctx, e, x, y, U, dpr, a); else blit(ctx, e, x, y, U, dpr); } return e; }
  // a puff: k 0 white, 1 grey, 2 dark, 3 fire; r in picture pixels
  function puff(ctx, x, y, r, al, k, U, dpr) { if (al <= 0.02) return; const g = ctx.globalAlpha; ctx.globalAlpha = g * Math.min(1, al); thing(ctx, 'pf' + k, x, y, 0, 1, null, U, dpr, Math.max(2, Math.round(r)), true); ctx.globalAlpha = g; }
  const rnd = function (a, b) { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  function state(u) { let s = STATE.get(u); if (!s) { s = { last: null, tur: [], tw: [], turAt: 0, fired: -1e9, gun: 0, aim: 0 }; STATE.set(u, s); } return s; }
  W.stateOf = state;   // (test/leben.js)
  function turnTo(a, b, k) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; }

  // ---------------------------------------------------------------- far out: signs as on a radar screen
  // (Lenno, 25.12.2026: «zoomed out the ships must get the radar look again, merchants become points, all of
  // them simple icons»): merchants points, the others a hull in the owner's colour with the mark of their
  // class, planes small arrows; the size on the screen stays the same. Further in they turn into the
  // pictures. Kept per kind, colour and one of 32 directions.
  // (27.12.2026: together with the buildings and later, G.PixWorld.modelBlend)
  W.model = 0; const farOf = function () { return W.model; };
  const PL = {}; if (UT) { PL[UT.FIGHTER] = 'fighter'; PL[UT.BOMBER] = 'bomber'; PL[UT.STEALTH] = 'stealth'; PL[UT.RECON] = 'recon'; PL[UT.CARGO] = 'cargo'; PL[UT.CAS] = 'cas'; }
  // far out: the signs of src/06w_einheiten.js, al: how much of them (they fade into the pictures)
  function sign(ctx, kind, p, x, y, a, dpr, al) { const g0 = ctx.globalAlpha; ctx.globalAlpha = g0 * al; G.UnitSign(ctx, kind, p, x, y, a, dpr, Math.sqrt(R.SMALL[kind] || 1)); ctx.globalAlpha = g0; }

  // ---------------------------------------------------------------- ships: what moves on them
  // The close-in guns (a Phalanx, a heavy machine gun): only shown, the hits are the game's. They turn to what comes
  // near, boats before all, and fire short bursts: rounds as bright dashes, a flicker at the muzzle, spray at the end
  const CIWS = { war0: [[16.6, 0], [-14.8, 0]], war1: [[-27, -5], [-27, 5]], war4: [[-3.6, 0], [14, 0]], war3: [[-60, 15], [58, -12]] }, NEAR = 26;
  function closeGuns(ctx, g, u, kind, X, Y, a, U, dpr, zz, now) {
    const tg = u.target && u.target.active && u.target.type !== UT.TRADE ? u.target : null, dx = tg ? ((tg.vx === undefined ? tg.x : tg.vx) - u.vx) / g.S : 0, dy = tg ? ((tg.vy === undefined ? tg.y : tg.vy) - u.vy) / g.S : 0, d = Math.hypot(dx, dy), on = !!tg && d < NEAR && tg.type !== UT.CITY, S = state(u);
    CIWS[kind].forEach(function (q, i) {
      const air = S.ga && S.ga.i === i && now < S.ga.to ? S.ga : null;   // at something that flies (stream)
      const rest = a + (q[0] < 0 ? Math.PI : 0) + Math.sin(now / 2600 + u.id + q[0]) * 0.8, want = air ? air.w : on ? Math.atan2(dy, dx) : rest, o = S.tw[i] === undefined ? want : S.tw[i], b = S.tw[i] = turnTo(o, want, air ? 0.5 : 0.12), x = X(q[0], q[1]), y = Y(q[0], q[1]);
      thing(ctx, 'ciws', x, y, b, 32, null, U * 0.7, dpr);
      // (1.1.2027, Lenno: «clean») every round has its own time: out of the muzzle, straight to the hull, a small splash of sparks where it lands.
      // A burst begins only when the barrel bears, and then it is fired to its end
      const at = now + u.id * 517 + i * 2300, t = at % 4600, bn = Math.floor(at / 4600); if (air || !on || zz < 6 || t > 1500) return; if (!S.cb) S.cb = [];
      if (t < 150 && S.cb[i] !== bn && Math.abs(Math.atan2(Math.sin(want - b), Math.cos(want - b))) < 0.1) S.cb[i] = bn; if (S.cb[i] !== bn) return;
      const c = Math.cos(b), s = Math.sin(b), g0 = ctx.globalAlpha, mx = x + c * 6 * U, my = y + s * 6 * U, ex = X(0, 0) + dx * zz - mx, ey = Y(0, 0) + dy * zz - my, L = Math.hypot(ex, ey) || 1, F = G.within(L / zz * 26, 130, 520), l = Math.min(0.45, 6 * U / L);
      ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, 0.8 * U); ctx.strokeStyle = 'rgba(255,226,160,.9)'; ctx.beginPath();
      for (let k = 0; k < 9; k++) { const q = (t - 150 - k * 80) / F; if (q <= 0 || q >= 1) continue; const w = (rnd(k, bn) - 0.5) * 6 * U, q0 = Math.max(0, q - l); ctx.moveTo(mx + (ex - ey / L * w) * q0, my + (ey + ex / L * w) * q0); ctx.lineTo(mx + (ex - ey / L * w) * q, my + (ey + ex / L * w) * q); } ctx.stroke(); ctx.lineCap = 'butt';
      if (t > 150 && t < 820 && ((t - 150) / 40 & 1) === 0) puff(ctx, mx, my, 2, 0.9, 3, U, dpr);
      for (let k = 0; k < 9; k++) { const q = (t - 150 - k * 80 - F) / 240; if (q < 0 || q >= 1) continue; const w = (rnd(k, bn) - 0.5) * 6 * U; puff(ctx, mx + ex - ey / L * w, my + ey + ex / L * w, 1.6 + 1.4 * q, 0.7 * (1 - q), q < 0.35 ? 3 : 0, U, dpr); }
      ctx.globalAlpha = g0;
    });
  }
  // (2.1.2027, Lenno: «flak of the ships does not hit right, a machine gun would be great to see») the same gun at a missile or
  // a plane, as a Phalanx does it: one long stream, the first rounds beside the target, then it walks onto it and stays there
  // until it goes down (t of T ms). One that misses stays beside it. The whole stream is led by where the target is seen now
  function stream(ctx, x, y, X, Y, t, T, hit, id, zz, dpr) {
    const dx = X - x, dy = Y - y, d = Math.hypot(dx, dy) || 1, FL = G.within(d / zz * 13, 110, 300), GAP = 26, n = Math.floor((T - FL) / GAP), g0 = ctx.globalAlpha, sd = id & 1 ? 1 : -1, l = Math.min(0.4, Math.max(5, zz * 1.1) / d);
    const off = function (i) { const k = i / n; return ((hit ? Math.max(0, 1 - k / 0.5) * 2.2 : 0.9 + Math.max(0, 1 - k / 0.5) * 1.6) * sd * Math.cos(k * 7) + (rnd(i, id) - 0.5) * 0.35) * zz; };
    ctx.lineCap = 'round';
    for (const [w, c] of [[G.within(zz * 0.16, 1.4, 3.4), 'rgba(255,150,60,.35)'], [G.within(zz * 0.07, 0.8, 1.6), 'rgba(255,240,190,.95)']]) {
      ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath();
      for (let i = Math.max(0, Math.floor((t - FL * 1.3) / GAP)); i < n && i * GAP < t; i++) {
        const q = (t - i * GAP) / FL, o = off(i), on = hit && Math.abs(o) < 0.5 * zz; if (q > (on ? 1 : 1.25)) continue; const a = Math.max(0, q - l), ex = dx - dy / d * o, ey = dy + dx / d * o;
        ctx.moveTo(x + ex * a, y + ey * a); ctx.lineTo(x + ex * q, y + ey * q);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    if (t < T - FL && (t / 30 & 1) === 0) G.Real.soft(ctx, 'glow', x + dx / d * 2, y + dy / d * 2, G.within(zz * 0.35, 2, 8), 0.9);
    // sparks on its skin once the stream is on it
    if (hit && t > T * 0.5 && t < T) { const k = Math.floor(t / 45); G.Real.soft(ctx, 'glow', X + (rnd(k, id) - 0.5) * zz * 0.5, Y + (rnd(id, k) - 0.5) * zz * 0.5, G.within(zz * 0.3, 2, 7), 0.95); }
    ctx.globalAlpha = g0;
  }
  // what it is fitted out with (G.FIT), seen on its deck: [x, y, size]; the launchers and the laser turn to what they fire at
  const FITS = { war0: { luft: [-24, 0, 0.8], jagd: [-26, 0, 0.8], land: [-24, 0, 0.72], laser: [-24, 0, 0.95] }, war1: { land: [-16, 0, 0.9] } };
  function fitted(ctx, g, u, q, X, Y, a, U, dpr, now) {
    const S = state(u), turns = u.fit === 'luft' || u.fit === 'laser', rest = a + Math.PI + Math.sin(now / 3100 + u.id) * 0.5, b = turns ? S.fa = turnTo(S.fa === undefined ? rest : S.fa, now - (S.fs || -1e9) < 1600 ? S.fw : rest, 0.14) : a;
    thing(ctx, 'fit' + u.fit, X(q[0], q[1]), Y(q[0], q[1]), b, 32, u.owner, U * q[2], dpr);
    if (u.fit === 'jagd') thing(ctx, 'rotor', X(q[0], q[1]), Y(q[0], q[1]), u.target ? now / 38 : 0.4, 12, null, U * q[2] * 0.85, dpr, undefined, true);
  }
  const BAR = { war0: [6, 0], war1: [13, 0], war4: [5, 0], war5: [13, 0], war3: [2, 10] }, FIELD = new Map();   // a carrier's last start and landing
  const turretsOf = function (g, u, kind) { return g && g.eco && u.cls < 4 && O.TURRETS[O.model(kind, u.mk)] || O.TURRETS[kind]; };
  W.ship = function (ctx, g, u, x, y, a, zz, dpr, now) { const L = shipAt(ctx, g, u, x, y, a, zz, dpr, now); if (g.eco && u.type === UT.WARSHIP && u.mk > 1 && u.cls < 4) rank(ctx, x, y + (L * 0.5 + 5) * dpr, u.mk, dpr); return L; };
  // (1.1.2027, Lenno: «one should see the level on the ship») the model as small gold bars under it: two rectangles each
  function rank(ctx, x, y, n, dpr) { const w = 3 * dpr, h = 2.5 * dpr, st = 4.5 * dpr, x0 = Math.round(x - (n * st - 1.5 * dpr) / 2), y0 = Math.round(y); ctx.fillStyle = 'rgba(12,21,32,.75)'; ctx.fillRect(x0 - dpr, y0 - dpr, n * st + 0.5 * dpr, h + 2 * dpr); ctx.fillStyle = '#ffd257'; for (let i = 0; i < n; i++) ctx.fillRect(x0 + i * st, y0, w, h); }
  const shipAt = function (ctx, g, u, x, y, a, zz, dpr, now) {
    GAME = g; const far = farOf(zz), al0 = ctx.globalAlpha;
    if (far < 1) { sign(ctx, R.kind(u), u.owner, x, y, a, dpr, 1 - far); if (far <= 0) return R.len(R.kind(u), zz); ctx.globalAlpha = al0; }
    MK = g.eco && u.type === UT.WARSHIP && u.cls < 4 ? u.mk || 1 : 0; OIL = u.type === UT.TRADE && u.good === 'oel'; const L = R.ship(ctx, g, u, x, y, a, zz, dpr, now), kind = R.kind(u); MK = 0; OIL = false; const l = O.UNITS[kind], U = L / l, d = U * dpr;
    if (u.type !== UT.WARSHIP) return L;
    const S0 = state(u), up0 = d > (S0.up ? 0.33 : 0.37); if (up0 !== S0.up) { S0.up = up0; S0.upAt = now; }   // what moves on it fades in and out, it does not pop up
    const lf = up0 ? Math.min(1, (now - S0.upAt) / 300) : 1 - (now - S0.upAt) / 300; if (!(lf > 0)) return L; ctx.globalAlpha *= lf * R.dim;
    const c = Math.cos(a), s = Math.sin(a), X = function (px, py) { return x + (c * px - s * py) * U; }, Y = function (px, py) { return y + (s * px + c * py) * U; }, p = u.owner, S = state(u), T = turretsOf(g, u, kind);
    if (T) {
      // the turrets turn to the enemy, not through their own superstructure, and come back; the one that fires recoils
      const tg = u.target && u.target.active && u.target.type !== UT.TRADE ? u.target : null, dt = Math.min(0.1, Math.max(0, (now - S.turAt) / 1000)), ft = now - S.fired; S.turAt = now;
      for (let i = 0; i < T.length; i++) {
        const t = T[i], off = S.tur[i] || 0; let want = tg ? Math.atan2(tg.y - u.y, tg.x - u.x) - a - t[1] : 0; want -= TAU * Math.round(want / TAU); if (Math.abs(want) > 2.5) want = 0;
        S.tur[i] = off + (want - off) * (1 - Math.exp(-dt * 2.4)); const b = a + t[1] + S.tur[i], rc = ft < 900 && (t[3] === 1 || i === S.gun) ? 2.6 * Math.exp(-ft / 260) : 0;
        thing(ctx, t[3] === 3 ? 'turret3' : 'turret1', X(t[0], 0) - Math.cos(b) * rc * U, Y(t[0], 0) - Math.sin(b) * rc * U, b, 32, p, U, dpr);
      }
    }
    if (kind === 'war2' && S.hatch) {   // a hatch opens, its missile comes, the smoke drifts off, it closes
      const t = (now - S.hatch.at) / 1000, q = S.hatch.q, o = t < 0.7 ? 0 : t < 1.2 ? (t - 0.7) * 2 : t < 3.4 ? 1 : 1 - (t - 3.4) * 1.6;
      if (o <= 0 && t > 3.4) S.hatch = null;
      else if (o > 0) { ctx.fillStyle = '#0b0f16'; ctx.beginPath(); ctx.arc(X(q[0], q[1]), Y(q[0], q[1]), 1.7 * U, 0, TAU); ctx.fill(); ctx.fillStyle = '#aab4c2'; ctx.beginPath(); ctx.ellipse(X(q[0], q[1] * (1 + 1.5 * o)), Y(q[0], q[1] * (1 + 1.5 * o)), 1.7 * U, 1.7 * U * (1 - 0.6 * o), a, 0, TAU); ctx.fill(); }
    }
    if (kind === 'war3') { deckOps(ctx, g, u, X, Y, a, U, dpr, now, p); rolled(ctx, FIELD.get(u.id), X, Y, a, zz, dpr, now); }
    if (u.fit && FITS[kind] && FITS[kind][u.fit]) fitted(ctx, g, u, FITS[kind][u.fit], X, Y, a, U, dpr, now);
    if (BAR[kind]) thing(ctx, 'bar', X(BAR[kind][0], BAR[kind][1]), Y(BAR[kind][0], BAR[kind][1]), now / 900 + u.id, 16, null, U * (kind === 'war3' ? 0.9 : 0.7), dpr);
    if (kind === 'war0' || kind === 'war1' || kind === 'war3' || kind === 'war4') closeGuns(ctx, g, u, kind, X, Y, a, U, dpr, zz, now);
    if (U > 0.42 && kind !== 'war2') banner(ctx, p, X(-l * 0.46, 0), Y(-l * 0.46, 0), U * 0.8, dpr, now + u.id * 311);
    ctx.imageSmoothingEnabled = true;
    return L;
  };
  // Where a ship's shot leaves it, from its middle, in lengths of the ship turned with it: the muzzle of the turret
  // that bears, the battleship's launchers, the submarine's bow. out: { x, y } (screen, from the middle), a: aim
  W.gunAt = function (u, L, aim, out) {
    const k = R.kind(u), a = u.va || 0, l = O.UNITS[k], T = turretsOf(GAME, u, k), S = state(u), U = L / l; let px = l * 0.45, py = 0;
    if (k === 'war1') { const q = O.BOX[S.box ? 1 : 0]; px = q[0]; py = q[1]; }
    else if (T) { let d = aim - a; d -= TAU * Math.round(d / TAU); S.gun = T.length > 1 && Math.abs(d) > 1.8 ? T.length - 1 : 0; const t = T[S.gun]; out.x = (Math.cos(a) * t[0] + Math.cos(aim) * 9 * t[2]) * U; out.y = (Math.sin(a) * t[0] + Math.sin(aim) * 9 * t[2]) * U; return out; }
    out.x = (Math.cos(a) * px - Math.sin(a) * py) * U; out.y = (Math.sin(a) * px + Math.cos(a) * py) * U; return out;
  };
  // where the missile box of a ship fitted out against land stands, in fields, as the ship is shown now
  W.boxAt = function (g, u) {
    if (u.vx === undefined) return null; const k = R.kind(u), q = FITS[k] && FITS[k][u.fit] || [0, 0], e = O_LEN(k) / O.UNITS[k] * (g.S || 1), a = u.va || 0;
    return { x: u.vx + (Math.cos(a) * q[0] - Math.sin(a) * q[1]) * e, y: u.vy + (Math.sin(a) * q[0] + Math.cos(a) * q[1]) * e };
  };
  const O_LEN = function (k) { return R.len(k, 60) / 60; };   // its length in fields of the plan, near
  W.fired = function (u, now) { const S = state(u); S.fired = now; S.box = !S.box; };
  // The flight deck as on a real carrier (no catapult since 2.1.2027, Lenno): a wire is pulled out when one lands, the crew in their colours, and the planes that are really aboard.
  // with the economy: as many as really stand on it (u.air)
  const NONE = [], LIST = [0, 0, 0, 0, 0, 0];
  function aboard(u) { let n = 0; if (u.air) for (const k in u.air) n += u.air[k]; n -= G.Flug.coming(u.id); if (!(n > 0)) return NONE; LIST.length = Math.min(6, n); LIST.fill(0); return LIST; }
  function deckOps(ctx, g, u, X, Y, a, U, dpr, now, p) {
    const f = FIELD.get(u.id), k = 144 / 130, px = Math.max(1 / dpr, U);
    const t = now / 1000, r = g.eco ? aboard(u) : u.ready || [], S = state(u);
    // its planes, those ready to start: with folded shadow on the deck at the bow; one that is out is missing
    for (let i = 0, n = 0; i < r.length && n < 6; i++) {
      const on = r[i] <= g.ticks, A = S.st || (S.st = []), v = A[i] === undefined ? +on : Math.max(0, Math.min(1, A[i] + (on ? 0.03 : -0.05))); A[i] = v;
      if (v > 0) { const q = i < 4 ? [34 + i * 8, 4.6, -2.5] : [-56 + (i - 4) * 8, 6, -2.2], ga = ctx.globalAlpha; ctx.globalAlpha = ga * v; if (g.eco) thing(ctx, 'fighter' + g.fieldMk(u, UT.FIGHTER), X(q[0] * k, q[1] * k), Y(q[0] * k, q[1] * k), a + q[2], 32, p, U * 0.23, dpr, 'full'); else thing(ctx, 'jet', X(q[0] * k, q[1] * k), Y(q[0] * k, q[1] * k), a + q[2], 32, p, U * 0.7, dpr); ctx.globalAlpha = ga; }
      n++;
    }
    if (f && now - f.land < 2600) {   // the wire: pulled out into a V, then back
      const q = (now - f.land) / 2600, e = q < 0.35 ? q / 0.35 : 1 - (q - 0.35) / 0.65, wx = -42 * k, wy = -6 * k, r = 26 * k * e;
      ctx.strokeStyle = '#e9e9ee'; ctx.lineWidth = px; ctx.beginPath(); ctx.moveTo(X(wx + 1.4 * k, wy + 4 * k), Y(wx + 1.4 * k, wy + 4 * k)); ctx.lineTo(X(wx + r, wy - r * 0.2), Y(wx + r, wy - r * 0.2)); ctx.lineTo(X(wx - 1.4 * k, wy - 4 * k), Y(wx - 1.4 * k, wy - 4 * k)); ctx.stroke();
    }
    for (let i = 0; i < 7; i++) { const w = Math.floor(t / 5 + i * 0.7), m = Math.min(1, ((t / 5 + i * 0.7) % 1) * 2.2), x0 = (rnd(i, w) - 0.5) * 84, x1 = (rnd(i, w + 1) - 0.5) * 84, y0 = 3 + rnd(i + 9, w) * 4, y1 = 3 + rnd(i + 9, w + 1) * 4, xx = x0 + (x1 - x0) * m, yy = y0 + (y1 - y0) * m; ctx.fillStyle = ['#ffd23a', '#5fd06a', '#ff5b45', '#f4f4f4', '#8f6bd8', '#5aa7ff', '#ffd23a'][i]; ctx.fillRect(X(xx, yy) - px / 2, Y(xx, yy) - px / 2, px * 1.2, px * 1.2); }
  }
  function quad(ctx, X, Y, x, y, w, h) { ctx.beginPath(); ctx.moveTo(X(x, y), Y(x, y)); ctx.lineTo(X(x + w, y), Y(x + w, y)); ctx.lineTo(X(x + w, y + h), Y(x + w, y + h)); ctx.lineTo(X(x, y + h), Y(x, y + h)); ctx.closePath(); ctx.fill(); }
  // a plane that has just landed stands a moment longer where it stopped, then it is taken away (its unit is gone at once)
  function parked(ctx, g, f, x, y, a, zz, dpr, now) {
    const h = f && f.hold; if (!h) return; if (now - h.seen < 120) return;
    const q = now - h.seen; if (q > 2600) { f.hold = null; return; }
    const al = ctx.globalAlpha, k = q < 1700 ? 1 : 1 - (q - 1700) / 900, L = R.planeLen(h.u.type, zz, h.u.mk) * R.DECK; ctx.globalAlpha = al * k; R.planeAt(ctx, h.u, x, y, L, a, dpr); ctx.globalAlpha = al;
  }
  // on a carrier (1.1.2027): it frees the landing deck for the next one: rolls over to the lift before the island and goes down
  // with it. Several at once: f.roll
  const RK = 144 / 130, RX = [-14, 8, 17], RY = [-9.8, -7, 10.5];
  function rolled(ctx, f, X, Y, a, zz, dpr, now) {
    if (!f) return; const h = f.hold, L0 = f.roll || (f.roll = []); if (h && now - h.seen >= 120) { L0.push(h); f.hold = null; }
    for (let i = L0.length - 1; i >= 0; i--) {
      const e = L0[i], q = (now - e.seen - 500) / 2600; if (q >= 1.35 || q < -1) { L0.splice(i, 1); continue; }
      const t0 = G.within(q, 0, 1), t = t0 * t0 * (3 - 2 * t0), m = 1 - t, x = (m * m * RX[0] + 2 * m * t * RX[1] + t * t * RX[2]) * RK, y = (m * m * RY[0] + 2 * m * t * RY[1] + t * t * RY[2]) * RK;
      const d = Math.atan2(m * (RY[1] - RY[0]) + t * (RY[2] - RY[1]), m * (RX[1] - RX[0]) + t * (RX[2] - RX[1])), w = Math.min(1, t * 6), down = G.within((q - 1) / 0.35, 0, 1), al = ctx.globalAlpha;
      ctx.globalAlpha = al * (1 - down); R.planeAt(ctx, e.u, X(x, y), Y(x, y), R.planeLen(e.u.type, zz, e.u.mk) * R.DECK * (1 - 0.12 * down), a - 0.176 * (1 - w) + d * w, dpr); ctx.globalAlpha = al;
    }
  }
  W.plane = function (ctx, g, u, x, y, fl, zz, dpr, now, z) {
    const k = farOf(zz), al = ctx.globalAlpha; if (k < 1) { const f1 = fl.deck ? Math.min(fl.up, fl.dn) : 1; if (f1 > 0.03) sign(ctx, PL[u.type] || 'fighter', u.owner, x, y, fl.a, dpr, (1 - k) * f1);   // (over its carrier it fades into it)
      if (k <= 0) return 0; ctx.globalAlpha = al; }
    let home = u.home; if (home === undefined && fl.touch && g.structAt) { const v = g.structAt.get(u.dy * g.W + u.dx); if (v) home = v.id; }
    if (home !== undefined) {
      let f = FIELD.get(home);
      if (fl.start || fl.touch) { if (!f) { f = { go: -1e9, land: -1e9 }; if (FIELD.size > 600) FIELD.clear(); FIELD.set(home, f); } if (fl.start) { if (now - f.go > 4500) f.go = now; } else { if (f.hold && f.hold.u !== u && f.roll) f.roll.push(f.hold); if (now - f.land > 4500 || (f.hold && f.hold.u !== u && f.roll)) f.land = now; f.hold = { u: u, seen: now, x: fl.x - u.dx, y: fl.y - u.dy, a: fl.a }; } }
    }
    return R.plane(ctx, g, u, x, y, fl, zz, dpr, now, z);
  };
  // a flak battery has fired towards (tx, ty): its launchers turn there, smoke behind one of them
  const SHOT = new Map();
  // which of its launchers an interceptor leaves, and where that stands (fields): the one that turns and smokes
  const MOUTH = new WeakMap();
  W.samMouth = function (g, src, u) {
    let m = MOUTH.get(u); if (m) return m; const S = state(src), M = S.last && S.last.meta && S.last.meta.launch; m = { x: src.x, y: src.y };
    if (M && M.length) { S.sam = ((S.sam === undefined ? -1 : S.sam) + 1) % M.length; const e = spot(g, src, M[S.sam][0], M[S.sam][1], S.last.meta); m.x += e[0]; m.y += e[1]; }
    MOUTH.set(u, m); return m;
  };
  // a point of a place's picture in fields from its tile
  function spot(g, u, a0, b0, M) { const r = M.rot || 0, a = (M.mx || 1) * (Math.cos(r) * a0 - Math.sin(r) * b0), b = (M.my || 1) * (Math.sin(r) * a0 + Math.cos(r) * b0), K = G.PixWorld.K(g), off = G.PixWorld.placeOf(u), e = 1 / (O.SP * K); return [a * e + (off ? off[0] / K : 0), b * e + (off ? off[1] / K : 0)]; }
  // where a rocket leaves its silo: a cruise or short-range missile the truck on its yard (raised at its tail),
  // the great ones the holes in turn; kept, so that lid, truck, smoke and rocket belong together
  const TEL = UT ? new Set([UT.CRUISE, UT.SRBM, UT.CLUSTER, UT.BUNKER, UT.THERMO]) : new Set();
  W.hole = function (g, v, u) {
    const S = state(v), M = S.last && S.last.meta; if (!M || !M.silos) return null;
    const tel = !!M.tel && TEL.has(u.type), i = tel ? 0 : (S.hole || 0) % M.silos.length, q = tel ? [M.tel[0] - 10 * (M.mx || 1), M.tel[1]] : M.silos[i]; if (!tel) S.hole = i + 1;
    const F = S.fire || (S.fire = []); F.push({ tel: tel, i: i, at: g.ticks - Math.round(u.prog * u.dist / u.speed) }); if (F.length > 12) F.shift();
    return spot(g, v, q[0], q[1], M);
  };
  // is a submarine firing? It stays at the surface until its hatch is closed again
  W.firing = function (u) { const h = state(u).hatch; return !!h && perf.now() - h.at < 4200; };
  // the tube a submarine's missile leaves, in fields; away: seconds since the launch
  W.tube = function (g, w, u, away) {
    const S = state(w), e = R.len('war2', 1000) / 1000 * (g.S || 1) / O.UNITS.war2; if (S.tubeOf !== u) { const l = O.tubes(g.eco ? w.mk || 1 : 0); S.tubeOf = u; S.tube = ((S.tube === undefined ? -1 : S.tube) + 1) % l.length; S.tubeQ = l[S.tube]; S.hatch = { q: S.tubeQ, at: perf.now() - away * 1000 }; }
    const q = S.tubeQ, a = w.va || 0, c = Math.cos(a), s = Math.sin(a); return { x: (w.vx === undefined ? w.x : w.vx) + (c * q[0] - s * q[1]) * e, y: (w.vy === undefined ? w.y : w.vy) + (s * q[0] + c * q[1]) * e };
  };
  W.samShot = function (x, y, tx, ty, now) { if (SHOT.size > 300) SHOT.clear(); const o = SHOT.get(x + ',' + y); SHOT.set(x + ',' + y, { a: Math.atan2(ty - y, tx - x), at: now, n: o ? o.n + 1 : 0 }); };

  // ---------------------------------------------------------------- buildings
  // the warships of a port: those laid up in it (`store`, 27.12.2026: a ship out at sea lies in no port as well); of a
  // stranger only what can be seen, and never his submarines. By class
  const NOFLEET = [0, 0, 0, 0, 0, 0], FLEET = [0, 0, 0, 0, 0, 0];
  function fleetOf(g, u) {
    const st = u.store; if (!st) return NOFLEET;
    const p = u.owner, h = g.human, mine = !h || p === h || g.friendly(p, h); for (let c = 0; c < 6; c++) FLEET[c] = c === 2 && !mine ? 0 : st[c] || 0;
    return FLEET;
  }
  W.fleetOf = fleetOf;
  W.has = function (kind) { return kind === 'city' || !!O.SIZE[kind]; };
  W.site = true;   // also draws what is still being built
  // the free water before a port, in picture pixels, in steps
  const REACH = new WeakMap();
  function reachOf(g, u, dir) {
    let r = REACH.get(u); if (r !== undefined) return r;
    const D = [[0, 1], [-1, 0], [0, -1], [1, 0]][dir], K = G.PixWorld.K(g), L = g.map.land; let sea = false; r = 0;
    for (let t = 1; t < 9; t++) { let dry = 0; for (let s = -3; s <= 3; s++) { const x = u.x + D[0] * t + D[1] * s, y = u.y + D[1] * t + D[0] * s; if (x < 0 || y < 0 || x >= g.W || y >= g.H || L[y * g.W + x]) dry++; } if (dry < 3) sea = true; else if (sea) break; r = t; }
    r = Math.min(160, Math.max(32, Math.floor(r * K * O.SP / 16) * 16)); REACH.set(u, r); return r;
  }
  // every town its own: by where it stands (the same on every device, at every size)
  const seedOf = function (u) { return (u.x * 7919 + u.y * 104729) % 9973; };
  // how far on to its next picture: three steps between two of them, so that every few levels show
  function midOf(u, s, L) { const a = L[s], b = L[s + 1] || 2 * a; return Math.max(0, Math.min(2, Math.floor(3 * (u.level - a) / (b - a)))); }
  // a building just hit: how badly (1 to 3) while its ruin is shown, for 10 seconds, also when the game runs faster; else 0
  W.ruin = function (g, u) {
    const T = g.ticks - u.hitT; if (!(T >= 0 && T < 360)) return 0; const S = state(u), t = perf.now(); if (S.hitT !== u.hitT) { S.hitLv = S.hitAt !== undefined && t - S.hitAt < 10000 ? Math.max(S.hitLv || 0, u.hitL) : u.hitL; S.hitT = u.hitT; S.hitAt = t - T * 100; }   // (hit again while it lies in ruins, at 4x: still the place it was before)
    return T < 100 || t - S.hitAt < 10000 ? u.hitK : 0;
  };
  // the level whose size it has on the screen: while it lies in ruins still the one before the hit (the tracks end there)
  W.ruinLv = function (g, u) { return u.hitT !== undefined && W.ruin(g, u) ? state(u).hitLv || u.hitL : u.level; };
  function want(g, u, kind, U, dpr, ty, wet) {
    const lv = sizeFor(U * dpr), p = u.owner;
    const L = kind === 'city' ? G.PixArt.CLEV : O.LEVELS, sd = seedOf(u), l = G.PixWorld.cityLand(u); if (!l) return null;
    const S = state(u), hurt = W.ruin(g, u), was = hurt ? { level: S.hitLv || u.hitL } : u;   // (hurt: the building as it was, in ruins)
    if (!u.built && !hurt) { const q = Math.min(3, Math.floor(4 * (g.ticks - u.buildStart) / Math.max(1, u.buildEnd - u.buildStart))); return place('site', Math.max(0, q), { type: l.type, seed: sd, land: l }, 'g' + l.id, p, lv); }
    const rk = hurt ? '.r' + hurt : '';
    if (kind === 'city') { const s = hurt ? (S.pre === undefined ? G.PixArt.cstage(u.hitL) : S.pre) : G.pixStage(u), m = midOf(was, s, L); if (!hurt) S.pre = s; return place('city', s, { type: ty, seed: sd, mid: m, R: G.PixMap.cityR(s), land: l, ruin: hurt }, 'g' + l.id + '.' + m + rk, p, lv); }
    const s = O.stage(was.level), t = Math.max(0, ty | 0), m = midOf(was, s, L);   // (the trees of the land it stands in)
    if (kind === 'port') { const d = R.seaSide(g, u), r = reachOf(g, u, d); if (wet === undefined) return null; return place('port', s, { dir: d, reach: r, type: t, seed: sd, mid: m, land: l, wet: wet ? { R: wet.R, m: wet.m } : null, ruin: hurt }, 'g' + l.id + '.' + m + '.' + r + rk, p, lv); }
    const mk = kind === 'factory' && g.eco ? G.Leben.look(g, u) : undefined;   // (its shape follows what it makes)
    return place(kind, s, { type: t, seed: sd, mid: m, land: l, made: mk, ruin: hurt }, 'g' + l.id + '.' + m + (mk ? '.' + mk : '') + rk, p, lv);
  }
  // where the tracks begin at a town: its last houses to the east, south, west and north, in art pixels
  const RIM = new Map();
  W.townRim = function (u) {
    const S0 = state(u), s = S0.pre !== undefined && S0.hitAt !== undefined && perf.now() - S0.hitAt < 10000 ? S0.pre : G.pixStage(u), ty = Math.max(0, G.pixCityType(u)), l = G.PixWorld.cityLand(u), sd = seedOf(u), m = midOf(u, s, G.PixArt.CLEV), k = (l ? l.id * 64 : -64 * sd - 64) + s * 4 + m; let r = RIM.get(k);
    if (!r) { r = { organic: true, rim: O.rim(s, { type: ty, seed: sd, mid: m, R: G.PixMap.cityR(s), land: l }).map(function (v) { return Math.ceil(v / O.SP) + 1; }), key: k }; if (RIM.size > 3000) RIM.clear(); RIM.set(k, r); }
    return r;
  };
  // u at (x, y); unit: CSS pixels per art pixel. The top of the picture, null while there is none yet
  W.building = function (ctx, g, u, kind, st, x, y, unit, dpr, now, ty, wet) {
    const U = unit / O.SP, S = state(u); let e = want(g, u, kind, U, dpr, ty, wet);
    const hurt = W.ruin(g, u), kd = hurt ? 'ruin' : u.built ? kind : 'site';
    if (e) { S.last = e; S.by = u.owner; S.kd = kd; } else if (S.last && S.by === u.owner && KEEP.size && alive(S.last)) { e = S.last; e.seen = FRAME; } else return null;
    blit(ctx, e, x, y, U, dpr);
    if (e.meta && !hurt && S.kd === kd && (e.f <= 2 || kind === 'airfield' || kind === 'port')) { const g0 = ctx.globalAlpha; moving(ctx, g, u, kd, e.meta, x, y, U, dpr, now, S, e); ctx.globalAlpha = g0; }
    ctx.imageSmoothingEnabled = false;
    const q = kind === 'city' ? G.PixMap.cityR(st) * O.SP : e.h / 2 - 14; W.h = 2 * q * U;
    return y - q * U;
  };
  // the picture a building had last, once it is gone (src/06t_treffer.js); which way the sea lies at a port
  // A burst of the flak gun or a ship's flak (fx `burst`): a stream of tracers, small clouds at its end; a laser: one beam.
  // The barrel turns to it (SHOT); on a ship it leaves the middle of the hull.
  const LZ = {};
  // which weapon on the deck of ship w fires f: its launcher (missiles), else the rapid gun on the side it comes from
  const RAM = { war3: [[-60, 15], [58, -12]] };
  function gunOf(kd, w, f) {
    if (f.w && FITS[kd] && FITS[kd][w.fit]) return FITS[kd][w.fit]; const l = f.w ? RAM[kd] : CIWS[kd]; if (!l) return f.w ? [0, 0] : [0, 0];
    const a = Math.atan2(f.ty - f.y, f.tx - f.x) - (w.va || 0), c = Math.cos(a), s = Math.sin(a); let b = l[0]; for (const q of l) if (q[0] * c + q[1] * s > b[0] * c + b[1] * s) b = q; return b;
  }
  // where the barrel of a gun on land stands, off its tile, in fields
  W.gunMouth = function (g, f) {
    const v = g.structAt && g.structAt.get(Math.round(f.y) * g.W + Math.round(f.x)), M = v && state(v).last && state(v).last.meta, l = M && M.launch; if (!l || !l.length) return null; return spot(g, v, l[0][0], l[0][1], M);
  };
  W.burst = function (ctx, g, f, x, y, z, k, now, zz, dpr) {
    if (!f.told) { f.told = 1; W.samShot(f.x, f.y, f.tx, f.ty, now); }
    // from a ship: its launcher where the ship is drawn now
    if (f.u && f.ship === undefined) f.ship = g.units.find(function (e) { return e.id === f.u; }) || null;
    const AB = G.Abschuss, aimed = f.n ? AB.at(f.n) : null; if (aimed && !f.w) { f.tx = aimed.x; f.ty = aimed.y; }   // it follows what it is at, as that is seen
    const x0 = x, y0 = y, X = x + (f.tx - f.x) * z, Y = y + (f.ty - f.y) * z, w = f.ship; if (zz < 0.8) return;
    if (!w && f.u) { if (!f.src) f.src = AB.at(f.u) || { x: f.x, y: f.y }; x += (f.src.x - f.x) * z; y += (f.src.y - f.y) * z; }   // out of a plane: from where it was seen when it fired
    if (!w && !f.u && !f.w) { if (f.mo === undefined) f.mo = W.gunMouth(g, f); if (f.mo) { x += f.mo[0] * z; y += f.mo[1] * z; } }
    if (w && w.vx !== undefined && w.active) {
      const kd = R.kind(w), q = f.q || (f.q = gunOf(kd, w, f)), U = R.len(kd, zz) / O.UNITS[kd], a = w.va || 0, S = state(w); x += (w.vx - f.x) * z + (Math.cos(a) * q[0] - Math.sin(a) * q[1]) * U; y += (w.vy - f.y) * z + (Math.sin(a) * q[0] + Math.cos(a) * q[1]) * U;
      const l = CIWS[kd], T = f.gun || 0, left = f.w && f.hit ? Math.max(0, (f.d || 9) - (AB.tf - f.tf0)) * AB.ms : 0;
      if (f.w) { S.fs = now; S.fw = Math.atan2(Y - y, X - x); }
      // its missile is nearly there and the target close to the ship: the gun fires along with it
      if (f.w && l && aimed && f.hit && !f.gs && left > 0 && left < 800 && Math.hypot(aimed.x - w.vx, aimed.y - w.vy) < 24 * (g.S || 1)) { f.gs = now; f.gT = left; }
      if (l && ((T && now - f.t0 < T) || (f.gs && now - f.gs < f.gT))) {
        const c = Math.cos(a), s = Math.sin(a), bx = x0 + (w.vx - f.x) * z, by = y0 + (w.vy - f.y) * z, tx = f.w ? x0 + (aimed ? aimed.x - f.x : f.tx - f.x) * z : X, ty = f.w ? y0 + (aimed ? aimed.y - f.y : f.ty - f.y) * z : Y; let i = f.gi;
        if (i === undefined) { const b = Math.atan2(ty - by, tx - bx); i = 0; l.forEach(function (q2, j) { if (q2[0] * Math.cos(b - a) + q2[1] * Math.sin(b - a) > l[i][0] * Math.cos(b - a) + l[i][1] * Math.sin(b - a)) i = j; }); f.gi = i; }
        const gx = bx + (c * l[i][0] - s * l[i][1]) * U, gy = by + (s * l[i][0] + c * l[i][1]) * U, b = Math.atan2(ty - gy, tx - gx); S.ga = { i: i, w: b, to: now + 250 };
        stream(ctx, gx + Math.cos(b) * 6 * U, gy + Math.sin(b) * 6 * U, tx, ty, now - (f.gs || f.t0), f.gs ? f.gT : T, f.hit, f.n | 0, zz, dpr);
      }
    }
    if (f.w) {   // a missile: to where the target is shown, as long as it is there
      const d = Math.max(0.3, (f.d || 9) / 10), tt = Math.max(0, AB.tf - f.tf0) / 10; if (tt >= d && !f.there) f.there = now; const t = f.there ? d + (now - f.there) / 1000 : tt;   // (in ticks: it arrives when the simulation says so, at every speed of the game)
      if (f.nu === undefined) f.nu = g.nukes.find(function (e) { return e.id === f.n; }) || null;
      if (t < d || f.there === now) {   // it follows its target as that is seen; one that misses goes past beside it and blows itself up there
        const q = aimed || (f.nu && f.nu.active && G.Flug.aim ? G.Flug.aim(f.nu, 0, g) : null);
        if (q) { const e = f.hit ? 0 : 1.7 * (g.S || 1) * Math.min(1, t / d), vx = q.x - f.x, vy = q.y - f.y, D = Math.hypot(vx, vy) || 1, m = f.n & 1 ? 1 : -1; f.ax = q.x - vy / D * e * m; f.ay = q.y + vx / D * e * m; }
      }
      const AX = f.ax === undefined ? X : X + (f.ax - f.tx) * z, AY = f.ay === undefined ? Y : Y + (f.ay - f.ty) * z; if (f.X0 === undefined) { f.X0 = (x - X) / z; f.Y0 = (y - Y) / z; }
      R.guard(ctx, g.players[f.p], f.u && !w ? 'jet' : f.w, X + f.X0 * z, Y + f.Y0 * z, AX, AY, t, d, f.hit, zz, dpr, now, f.n | 0); return;
    }
    if (f.gun && w) return;   // (drawn above)
    const dx = X - x, dy = Y - y, d = Math.hypot(dx, dy) || 1;
    if (f.beam) {   // a laser: a thin still beam that comes up, stands and goes, and a spot that begins to glow (26.12.2026: calmer)
      const by = f.by || (f.by = w ? state(w) : LZ[f.x + ',' + f.y] || (LZ[f.x + ',' + f.y] = {})), up = by.lz === f; if (by.lz !== f && !f.lit) { by.lz = f; f.lit = 1; } else if (!up && !f.off) f.off = now;   // one beam at a time: the older one goes as the next comes up
      const ms = now - f.t0, B = AB.BEAM, al = Math.min(1, ms / 70) * (ms < B ? 1 : Math.max(0, 1 - (ms - B) / 140)) * (f.off ? Math.max(0, 1 - (now - f.off) / 220) : 1), g0 = ctx.globalAlpha; ctx.save(); ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
      for (const [w, c, o] of [[0.42, '255,80,60', 0.2], [0.09, '255,214,196', 0.95]]) { ctx.strokeStyle = 'rgba(' + c + ',' + (o * al).toFixed(3) + ')'; ctx.lineWidth = Math.max(0.8, Math.min(5, zz * w)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(X, Y); ctx.stroke(); }
      ctx.restore(); G.Real.soft(ctx, 'glow', X, Y, Math.max(2.5, Math.min(13, zz * (0.3 + 0.35 * k))), al); G.Real.soft(ctx, 'glow', x, y, Math.max(1.5, Math.min(6, zz * 0.2)), 0.7 * al); ctx.globalAlpha = g0; return;
    }
    // the gun: six rounds one after the other, the last is there when the target goes down (AB.GUN). Hit: all run together on it;
    // missed: past beside it. The clouds burst where the rounds were then and stay in the sky, they do not fly along
    const n = 6, FL = 230, g0 = ctx.globalAlpha, l = G.within(zz * 0.9, 3, 20) / d, ms = now - f.t0, off = f.hit ? 0 : 1.5 * (g.S || 1) * z * (f.n & 1 ? 1 : -1), end = f.hit ? 1 : 1.12; if (!f.cl) f.cl = [];
    ctx.lineCap = 'round'; ctx.lineWidth = G.within(zz * 0.12, 1, 2.4); ctx.strokeStyle = 'rgba(255,232,170,.9)'; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const q = (ms - i * (AB.GUN - FL) / (n - 1)) / FL; if (q <= 0) continue; const o = off + (rnd(i, f.x) - 0.5) * zz * (f.hit ? 0.5 : 1.2), px = X - dy / d * o, py = Y + dx / d * o;
      if (q >= 1) { if (!f.cl[i]) f.cl[i] = [(x + (px - x) * end - x0) / z, (y + (py - y) * end - y0) / z, now]; continue; }
      const a = Math.max(0.02, q - l); ctx.moveTo(x + (px - x) * a * end, y + (py - y) * a * end); ctx.lineTo(x + (px - x) * q * end, y + (py - y) * q * end);
    }
    ctx.stroke(); ctx.lineCap = 'butt';
    for (let i = 2; i < n; i++) { const e = f.cl[i], v = e ? (now - e[2]) / 760 : 1; if (v >= 1) continue; const r = G.within(zz * 0.75, 2, 22) * (0.7 + 0.9 * Math.sqrt(v)) * (f.hit ? 0.7 : 1), px = x0 + e[0] * z + r * v, py = y0 + e[1] * z; if (v < 0.18) G.Real.soft(ctx, 'glow', px, py, r * 0.9, 0.8 * (1 - v / 0.18)); G.Real.soft(ctx, 'dark' + i % 3, px, py, r, 0.6 * (1 - v) * Math.min(1, v * 8)); }
    ctx.globalAlpha = g0;
  };
  W.ghost = function (ctx, u, x, y, unit, dpr, al) { const e = state(u).last; if (!e || !alive(e)) return; e.seen = FRAME; const g0 = ctx.globalAlpha; ctx.globalAlpha = al; blit(ctx, e, x, y, unit / O.SP, dpr); ctx.globalAlpha = g0; };
  W.seaDir = function (g, u) { return R.seaSide(g, u); };
  function alive(e) { return e.cv.width > 0; }   // (a closed bitmap is 0 wide)
  // the pictures of the buildings in view asked for ahead, while the page still shows the signs (U as it will be near)
  W.ahead = function (g, L, unit, dpr) { let n = 0; for (const u of L) { const kind = G.PixDraw.kindOf(u); if (!kind || !W.has(kind)) continue; const ty = G.pixCityType(u); if (ty < 0 && kind === 'city') continue; if (!want(g, u, kind, unit / O.SP, dpr, ty, kind === 'city' || kind === 'port' ? G.PixWorld.cityWet(u) : null) && ++n > 6) return; } };

  // a small flag on its pole, seen a little from the side: the cloth in five strips that wave; the country's own flag,
  // else the owner's colour
  function banner(ctx, p, x, y, U, dpr, now, up) {
    if (!p) return; const h = Math.max(4.5, Math.min(13, 7.5 * U)), w = h * 1.45, top = y - h * 1.7, px = 1 / dpr, g0 = ctx.globalAlpha, F = G.Flaggen, pic = F && F.has(p.flag) ? F.pic(p.flag, h * dpr) : null;
    const low = up === undefined ? 0 : (1 - up) * h * 1.1;   // (being hauled down or up: src/06y_leben.js)
    ctx.globalAlpha = g0 * 0.3; ctx.strokeStyle = '#1c183e'; ctx.lineWidth = Math.max(px, h * 0.1); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + h * 0.9, y + h * 0.8); ctx.stroke(); ctx.globalAlpha = g0;
    ctx.strokeStyle = '#eef1f4'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, top); ctx.stroke();
    const n = 5, sw = w / n; if (!pic) ctx.fillStyle = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')';
    for (let i = 0; i < n; i++) { const d = Math.sin(now / 330 - i * 1.05) * h * 0.028 * (i + 0.4) + low, a = x + i * sw; if (pic) ctx.drawImage(pic, pic.width * i / n, 0, pic.width / n, pic.height, a, top + d, sw + px * 0.6, h); else ctx.fillRect(a, top + d, sw + px * 0.6, h); }
  }
  W.banner = banner; W.thing = thing; W.skin = skin;   // (for src/07g_krieg.js)
  // everything that moves on a place. Models: a Patriot battery's launchers standing about their radar, an
  // S-400's turning one, a Minuteman's lid sliding off, a Topol's container rising while it is armed, quay
  // cranes with their trolleys, a lighthouse, a submarine slipping out of its pen, helicopters on their pads
  function moving(ctx, g, u, kind, M, x, y, U, dpr, now, S, e0) {
    const p = u.owner, mx = M.mx || 1, my = M.my || 1, D = (M.dir || 0) * Math.PI / 2 + (M.rot || 0), c = Math.cos(D), s = Math.sin(D), near = U * dpr > 0.35, id = u.id, px = Math.max(1 / dpr, U);
    const X = function (a, b) { return x + mx * (c * a - s * b) * U; }, Y = function (a, b) { return y + my * (s * a + c * b) * U; };
    // an angle in the place's own frame as it is on the screen (mx, my: the picture turned over), and back
    const AN = function (a) { return mx < 0 ? Math.PI - a - D : my < 0 ? -a - D : a + D; }, IN = function (a) { return (mx < 0 ? Math.PI - a : my < 0 ? -a : a) - D; };
    const T = function (name, a, b, ang, n, arg, flat, k) { return thing(ctx, name, X(a, b), Y(a, b), AN(ang), n || 32, p, U * (k || 1), dpr, arg, flat); };
    const dot = function (a, b, col, w) { ctx.fillStyle = col; const q = px * (w || 1); ctx.fillRect(Math.round((X(a, b) - q / 2) * dpr) / dpr, Math.round((Y(a, b) - q / 2) * dpr) / dpr, q, q); };
    const smoke = function (a, b, r, k, ms, al) { for (let i = 0; i < 4; i++) { const t = (now / ms + i / 4 + id * 0.37 + a * 0.13) % 1; puff(ctx, X(a, b) + t * t * 26 * U, Y(a, b) - t * 13 * U, r * (0.5 + t * 1.5), al * Math.min(1, t * 6) * (1 - t), k, U, dpr); } };
    if (kind === 'airfield') { freighter(); planes(); } else if (kind === 'port' && M.berths) ships();
    const lf = e0.f > 2 ? 0 : G.Leben.at(U * dpr); if (lf <= 0) return;   // (far off: only what is there, nothing that moves; it fades in with the zoom)
    ctx.globalAlpha *= lf;
    if (M.flag && U > 0.3) { const w = G.Leben.flag(S, p, now); banner(ctx, w[0], x + M.flag[0] * U, y + M.flag[1] * U, U, dpr, now + id * 311, w[1]); }
    const fd = FIELD.get(id), live = function () { G.Leben.place(ctx, g, u, kind, M, { X: X, Y: Y, T: T, dot: dot, smoke: smoke, U: U, dpr: dpr, now: now, S: S, id: id, p: p, land: fd && fd.land, shot: SHOT.get(u.x + ',' + u.y), put: function (n, a, b, k) { thing(ctx, n, a, b, 0, 1, p, U * k, dpr, undefined, true); } }); };
    if (kind === 'site') {
      if (M.crane) T('jib', M.crane[0], M.crane[1], Math.sin(now / 3100 + id) * 1.3 + 2.6, 48);
      live(); return;
    }
    if (M.launch) {
      const f = SHOT.get(u.x + ',' + u.y), t = f ? now - f.at : 1e9, n = M.launch.length;
      for (let i = 0; i < n; i++) {
        const q = M.launch[i], idle = q[2] + Math.sin(now / 9000 + id + i * 1.7) * 0.35, k = t < 700 ? t / 700 : t < 4500 ? 1 : t < 6500 ? 1 - (t - 4500) / 2000 : 0;
        T('launch' + M.tubes, q[0], q[1], kind === 'sam1' ? q[2] : k > 0 ? turnTo(idle, IN(f.a), k * k * (3 - 2 * k)) : idle);
        if (t < 2600 && i === (S.sam === undefined ? f.n % n : S.sam)) { const a = kind === 'sam1' ? AN(q[2]) : f.a; for (let j = 0; j < 7; j++) { const v = t / 2600 * 1.3 - j * 0.04; if (v <= 0 || v >= 1) continue; puff(ctx, X(q[0], q[1]) - Math.cos(a) * (9 + v * 26 * rnd(j, 5)) * U + (rnd(j, 1) - 0.5) * 16 * v * U, Y(q[0], q[1]) - Math.sin(a) * (9 + v * 26 * rnd(j, 5)) * U + (rnd(j, 2) - 0.5) * 16 * v * U, 3 + v * 7, 0.85 * (1 - v), t < 260 && j < 2 ? 3 : 0, U, dpr); } }
      }
    }
    if (M.radar) T('flatr', M.radar[0], M.radar[1], now / 1900 + id);
    if (M.flat) T('flatr', M.flat[0], M.flat[1], -1.57 + Math.sin(now / 5200 + id) * 0.9);
    if (M.big) T('dish', M.big[0], M.big[1], now / 1700 + id, 48);
    if (M.dish) T('dishS', M.dish[0], M.dish[1], now / 1100 + id);
    if (M.dishes) for (let i = 0; i < M.dishes.length; i++) T('dishS', M.dishes[i][0], M.dishes[i][1], Math.sin(now / 4100 + i * 2 + id) * 1.6 - 0.8);
    if (M.phase && near) { const i = Math.floor(now / 140) % 8, a = i / 8 * TAU; dot(M.phase[0] + Math.cos(a) * M.phase[2] * 0.7, M.phase[1] + Math.sin(a) * M.phase[2] * 0.7, '#8fe3ff', 1.6); }
    if (M.sky) {   // the flak gun: every turret turns to what it fires at, looks about while there is nothing
      const f = SHOT.get(u.x + ',' + u.y), t = f ? now - f.at : 1e9;
      for (let i = 0; i < M.sky.length; i++) { const q = M.sky[i], w = t < 2600 ? IN(f.a) : -1.57 + Math.sin(now / 3300 + i * 2.3 + id) * 1.2, k = 1 - Math.exp(-Math.min(120, now - (S.skyAt || now)) / 110); S.sky = S.sky || []; if (S.sky[i] === undefined) S.sky[i] = w; S.sky[i] = turnTo(S.sky[i], w, k); T('sky', q[0], q[1], S.sky[i]); }
      S.skyAt = now;
    }
    const hot = kind === 'defense' && M.guns ? G.Leben.hot(g, u, now) : null;
    if (hot !== null) for (let i = 0; i < M.guns.length; i++) {   // there is fighting before it: the guns turn there, fire in turn, recoil
      const q = M.guns[i], per = 2300 + 700 * rnd(i, id), t = (now + per * rnd(id, i)) % per, w = IN(hot) + Math.sin(now / 1900 + i) * 0.12, a = AN(w), rc = t < 260 ? (1 - t / 260) * 3 : 0;
      T('how', q[0] - Math.cos(w) * rc, q[1] - Math.sin(w) * rc, w);
      if (t < 1100) { const v = t / 1100, mx1 = X(q[0], q[1]) + Math.cos(a) * 15 * U, my1 = Y(q[0], q[1]) + Math.sin(a) * 15 * U; if (t < 110) puff(ctx, mx1, my1, 5, 1, 3, U, dpr); for (let j = 0; j < 3; j++) puff(ctx, mx1 + Math.cos(a + j - 1) * v * 9 * U, my1 + Math.sin(a + j - 1) * v * 9 * U, 2.5 + 5 * v, 0.7 * (1 - v), 0, U, dpr); }
    }
    else if (M.guns) for (let i = 0; i < M.guns.length; i++) { const q = M.guns[i], out = Math.hypot(q[0], q[1]) > 20 && M.s >= 4 || kind !== 'defense' ? Math.atan2(q[1], q[0]) : -1.57; T(kind === 'defense' ? 'how' : 'ciws', q[0], q[1], out + Math.sin(now / (kind === 'defense' ? 6100 : 2300) + i * 2.1 + id) * (kind === 'defense' ? 0.35 : 1.1)); }
    if (M.tanks) for (let i = 0; i < M.tanks.length; i++) { const q = M.tanks[i]; T('tankh', q[0], q[1], q[2]); T('tankt', q[0], q[1], q[2] + Math.sin(now / 4700 + i * 1.9 + id) * 0.8); }

    live();
    if (kind === 'airfield') {
      const f = FIELD.get(id), hd = f && f.hold; if (hd) { const zf = U * O.SP * G.PixWorld.K(g), off = G.PixWorld.placeOf(u); parked(ctx, g, f, x + hd.x * zf - (off ? off[0] * O.SP * U : 0), y + hd.y * zf - (off ? off[1] * O.SP * U : 0), hd.a, zf * (g.S || 1), dpr, now); }
      const busy = f && (now - f.go < 9000 || now - f.land < 9000), R0 = M.run;
      if (near) {   // the lights along the runway, running when something starts or lands
        const n = 14, r = Math.floor(now / 90) % n; for (let i = 0; i < n; i++) { const a = -M.hw + 6 + i * (2 * M.hw - 12) / (n - 1), on = busy ? i === r || i === r - 1 : (i + Math.floor(now / 900)) % 2 === 0; for (const b of [-R0.w / 2 - 1.5, R0.w / 2 + 1.5]) dot(a, b, on ? '#fff3b0' : '#c99b3c'); }
        if (M.s >= 2) { const l = M.apron[2] - M.apron[0] - 20, t = (now / 1000 * 9 + id * 31) % (2 * l), a = M.apron[0] + 10 + (t < l ? t : 2 * l - t); T(id % 2 ? 'fuel' : 'truck', a, M.apron[3] - 3, t < l ? 0 : Math.PI, 16); }
      }
      if (M.tower) T('bar', M.tower[0], M.tower[1], now / 800 + id, 16);
    } else if (kind === 'port') {
      if (M.cranes) for (let i = 0; i < M.cranes.length; i++) { const q = M.cranes[i], t = (now / 7600 + i * 0.37 + id * 0.21) % 1, v = t < 0.1 ? 0 : t < 0.5 ? (t - 0.1) / 0.4 : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4, b = q[1] - 10 + 30 * v * v * (3 - 2 * v); T('box', q[0], b, t < 0.55 ? 0.001 : 0, 16, undefined, false, t > 0.55 ? 0.55 : 1); }
      if (M.light) {   // the beam of the lighthouse
        const a = now / 2300 + id, gA = ctx.globalAlpha, lx = X(M.light[0], M.light[1]), ly = Y(M.light[0], M.light[1]); ctx.fillStyle = '#fff6c8';
        for (const v of [0, Math.PI]) for (const [w, r, al] of [[0.16, 62, 0.13], [0.07, 74, 0.2]]) { ctx.globalAlpha = gA * al; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.arc(lx, ly, r * U, a + v - w, a + v + w); ctx.closePath(); ctx.fill(); }
        ctx.globalAlpha = gA; dot(M.light[0], M.light[1], '#fffbe0', 2);
      }
      heli(M.pads && M.pads[0]);
    } else if (kind === 'silo') {
      const arm = u.arm ? Math.min(1, (g.ticks - u.arm.from) / Math.max(1, u.arm.len)) : 0, byTel = !!M.tel && arm > 0 && TEL.has(u.arm.type), next = (S.hole || 0) % M.silos.length, F = S.fire || []; let telUp = byTel ? Math.min(1, arm * 1.25) : 0;
      for (const f of F) if (f.tel) { const t = (g.ticks - f.at) / 10; telUp = Math.max(telUp, t < 3 ? 1 : t < 5.5 ? 1 - (t - 3) / 2.5 : 0); }
      for (let i = 0; i < M.silos.length; i++) {   // the lid slides off before the start, waits for the smoke, closes
        const q = M.silos[i]; let open = !byTel && arm > 0.85 && i === next ? (arm - 0.85) / 0.15 : 0, ago = 1e9;
        for (const f of F) if (!f.tel && f.i === i) { const t = (g.ticks - f.at) / 10; if (t >= 0) { ago = Math.min(ago, t); open = Math.max(open, t < 5 ? 1 : t < 7.5 ? 1 - (t - 5) / 2.5 : 0); } }
        if (open <= 0.02) continue;
        thing(ctx, 'silo', X(q[0], q[1]) + 7 * U, Y(q[0], q[1]), 0, 1, p, U * M.r / 13.5, dpr, ago < 1e9 ? 2 + Math.round(open * 8) / 8 : Math.round(open * 8) / 8);
        if (near && ago < 7) for (let k = 0; k < 6; k++) { const v = (now / 1700 + k / 6) % 1; puff(ctx, X(q[0], q[1]) + (rnd(k, 1) - 0.5) * 22 * v * U + v * 10 * U, Y(q[0], q[1]) + (rnd(k, 2) - 0.5) * 18 * v * U - v * 8 * U, 4 + v * 7, 0.7 * (1 - v) * (1 - ago / 7), 0, U, dpr); }
      }
      if (M.tel) T('tel', M.tel[0], M.tel[1], 0, 1, Math.round(telUp * 10) / 10);
      if (near) { if (arm > 0 && (now / 400 | 0) % 2) for (const q of M.silos) dot(q[0], q[1] - M.r - 2, '#ff4a36', 2); if (M.pad) smoke(M.pad[0] - 3, M.pad[1], 3, 0, 4200, 0.5); if (M.road && M.s >= 2) { const q = M.road[0], l = q[2] - q[0], t = (now / 1000 * 10 + id * 17) % (2 * l); T('truck', q[0] + (t < l ? t : 2 * l - t), q[1] + (t < l ? 1.4 : -1.4), t < l ? 0 : Math.PI, 16); } }
    } else if (kind === 'defense') heli(M.pads && M.pads[0]);
    else if (kind === 'factory') {
      if (M.gantry) { const q = M.gantry, a = q[0] + 5 + (Math.sin(now / 4600 + id) * 0.5 + 0.5) * (q[2] - 10); T('bar', a, q[1] + 5, 0.001, 16, undefined, false, 1.3); T('box', a, q[1] + 5 + Math.sin(now / 1900 + id) * 4, 1.57, 16, undefined, false, 0.7); }
      if (near && M.road) { const q = M.road, l = q[2] - q[0], t = (now / 1000 * 8 + id * 23) % (l * 1.6); if (t < l) T(Math.floor((now / 1000 * 8 + id * 23) / (l * 1.6)) % 4 === 3 ? 'truck' : G.Leben.load(g, u), q[0] + t, q[1] + 1.6, 0); }
      if (M.steam) for (const q of M.steam) smoke(q[0], q[1], 7, 0, 5200, 0.6);
      if (M.smoke) for (const q of M.smoke) smoke(q[0], q[1], 4.6, 1, 4300, 0.62);
    } else if (kind === 'cloak' && M.wave) {
      const gA = ctx.globalAlpha; ctx.strokeStyle = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')'; ctx.lineWidth = px * 1.4;
      for (let i = 0; i < 3; i++) { const t = (now / 3000 + i / 3) % 1; ctx.globalAlpha = gA * 0.7 * (1 - t); ctx.beginPath(); ctx.arc(X(M.wave[0], M.wave[1]), Y(M.wave[0], M.wave[1]), (6 + t * 40) * U, 0, TAU); ctx.stroke(); } ctx.globalAlpha = gA;
    } else if (kind === 'city') {
      if (near) for (let i = 0; i < M.cars.length; i++) drive(M.cars[i], i);
      if (M.wheel) thing(ctx, 'wheel', X(M.wheel[0], M.wheel[1]), Y(M.wheel[0], M.wheel[1]), (now / 5200 % 1) * TAU / 6, 48, p, U, dpr, M.wheel[2]);
      if (M.fountain && near) for (let i = 0; i < 3; i++) { const t = (now / 900 + i / 3) % 1; dot(M.fountain[0] + Math.cos(i * 2.1) * t * 3, M.fountain[1] + Math.sin(i * 2.1) * t * 3, '#ffffff'); }
      if (M.beacon && (now / 700 + id | 0) % 3 === 0) dot(M.beacon[0], M.beacon[1], '#ff4a36', 2);
      if (near) for (let i = 0; i < M.smoke.length && i < 5; i++) smoke(M.smoke[i][0], M.smoke[i][1], 1.9, 1, 4600 + i * 300, 0.4);
    }
    // The planes standing ready: every slot of the airfield that is free is one of them. One that flies is missing, one
    // that has come home is looked after in the hangar and rolls out again when it is ready. The kinds are those the
    // owner has: fighters, with their research bombers and scouts; of a stranger only that there is one.
    // the field's own freighter stands on its apron (27.12.2026, Lenno: «the standard plane should park there too»); while
    // it flies its stand is empty
    function freighter() {
      const q = M.freight; if (!q || !u.built || !g.eco) return;
      const F = S.fr || (S.fr = { a: 1, at: 0, out: false });
      if (g.ticks !== F.t && now - F.at > 400) { F.at = now; F.t = g.ticks; F.out = false; for (const v of p.units) if (v.type === UT.CARGO && v.active && v.sx === u.x && v.sy === u.y) { F.out = true; break; } }
      const dt = Math.min(0.2, Math.max(0, (now - (F.l || 0)) / 1000)); F.l = now; F.a = Math.max(0, Math.min(1, F.a + (F.out ? -dt : dt) * 1.5));
      if (F.a > 0) { const gA = ctx.globalAlpha; ctx.globalAlpha = gA * F.a; T('cargo', q[0], q[1], Math.PI / 2, 32, 'full', false, 29 / O.UNITS.cargo); ctx.globalAlpha = gA; }
    }
    function planes() {
      const st = M.stand, r = u.ready; if (!st || !st.length || !r || !u.built) return;
      if (g.eco && u.air) return owned(st, u.air);
      let n = 0; for (let i = 0; i < r.length; i++) if (r[i] <= g.ticks) n++;
      const h = g.human, own = !h || p === h || g.friendly(p, h), big = own && g.has(p, 'luft4'), rec = own && g.has(p, 'reco'), all = r.length, room = st.length, A = S.st || (S.st = []), dt = Math.min(0.2, Math.max(0, (now - (S.stAt || 0)) / 1000)), gA = ctx.globalAlpha; S.stAt = now;
      if (all > room) n = n === all ? room : Math.floor(n * room / all);   // (a great airfield has more planes than stands: as large a part of them)
      let nb = 0, nj = 0; for (const q of st) if (q[2]) nb++; else nj++;
      let b = big ? Math.min(nb, Math.max(1, Math.round(n / 3))) : 0; if (!n) b = 0; b = Math.max(b, 0); let j = Math.min(nj, n - b), ij = 0, ib = 0;
      for (let i = 0; i < room; i++) {
        const q = st[i], on = q[2] ? ib++ < b : ij++ < j, a = A[i] === undefined ? +on : Math.max(0, Math.min(1, A[i] + (on ? dt : -dt) * 1.5)); A[i] = a; if (a <= 0) continue;
        ctx.globalAlpha = gA * a;
        if (q[2]) T('bomber', q[0], q[1], Math.PI / 2, 32, 'full', false, 34 / O.UNITS.bomber); else if (rec && ij === nj) T('recon', q[0], q[1], Math.PI / 2, 32, 'full', false, 18 / O.UNITS.recon); else T('jet', q[0], q[1], Math.PI / 2);
      }
      ctx.globalAlpha = gA;
    }
    // planes that are owned (src/04d_welt.js): exactly those that stand here, each as its model; of a stranger only how many
    function owned(st, air) {
      const h = g.human, own = !h || p === h || g.friendly(p, h), A = S.st || (S.st = []), dt = Math.min(0.2, Math.max(0, (now - (S.stAt || 0)) / 1000)), gA = ctx.globalAlpha, F = air[UT.FIGHTER] | 0, B = air[UT.BOMBER] | 0, L = air[UT.STEALTH] | 0, V = air[UT.RECON] | 0; S.stAt = now;
      const all = F + B + L + V, mF = g.fieldMk(u, UT.FIGHTER), mB = g.fieldMk(u, UT.BOMBER), mL = g.fieldMk(u, UT.STEALTH); let f = own ? F : all, b = own ? B : 0, l = own ? L : 0, v = own ? V : 0, big = 0; for (const q of st) if (q[2]) big++;
      for (let i = 0; i < st.length; i++) {
        const q = st[i]; let k = '', s = 1;
        if (q[2] && l > 0 && (l >= b || big < 2)) { l--; k = 'stealth' + mL; s = 34 / O.UNITS.bomber; } else if (q[2] && b > 0) { b--; k = 'bomber' + mB; s = 34 / O.UNITS.bomber; }
        else if (v > 0 && !q[2]) { v--; k = 'recon'; s = 18 / O.UNITS.recon; } else if (f > 0) { f--; k = 'fighter' + mF; s = 17 / O.UNITS.fighter; }
        const a = A[i] === undefined ? +!!k : Math.max(0, Math.min(1, A[i] + (k ? dt : -dt) * 1.5)); A[i] = a; if (a <= 0 || !k) continue;
        ctx.globalAlpha = gA * a; T(k, q[0], q[1], Math.PI / 2, 32, 'full', false, s);
      }
      ctx.globalAlpha = gA;
    }
    // the warships laid up here (26.12.2026, Lenno: «in the port it must show what one has»), each at a berth that fits
    function ships() {
      const F = fleetOf(g, u), L = F.slice(); let wide = 0;
      for (const b of M.berths) {
        if (wide && b[4] === wide) continue;   // (beside a carrier lies nothing more)
        const cl = b[3] === 2 ? (L[2] ? 2 : -1) : [3, 1, 0, 4, 5].find((c) => L[c] > 0 && (c !== 3 || b[2] >= 70)); if (cl === undefined || cl < 0) continue; L[cl]--; if (cl === 3) wide = b[4];
        const w = 'war' + cl, l = Math.min(O.UNITS[w] * 0.8, b[2] * (cl === 3 ? 1.15 : 1)), a = AN(Math.PI / 2), e = sprite(w, dirOf(a, DIRS), DIRS, p, sizeFor(U * l / O.UNITS[w] * dpr), 'full');
        if (e) blitTo(ctx, e, X(b[0] + (cl === 3 ? b[4] * 4 : 0), b[1] + l / 2), Y(b[0] + (cl === 3 ? b[4] * 4 : 0), b[1] + l / 2), U * l / O.UNITS[w], dpr, a);
      }
    }
    // a helicopter: the rotor starts, it lifts off, hangs a while over its pad, comes down
    function heli(q) {
      if (!q) return;
      const t = (now / 1000 + id * 5.1) % 34, h = t < 6 ? 0 : t < 9 ? (t - 6) / 3 : t < 19 ? 1 : t < 22 ? 1 - (t - 19) / 3 : 0, e = h * h * (3 - 2 * h), on = t > 3 && t < 25, a = 0.7 + Math.sin(t * 0.35) * 0.9 * e, gA = ctx.globalAlpha, ax = q[0] + Math.sin(t * 0.6) * 5 * e, ay = q[1] - 4 * e;
      if (e > 0) { const sh = sprite('heli', dirOf(AN(a), 32), 32, p, Math.min(1, sizeFor(U * dpr)), undefined, false); if (sh) { ctx.globalAlpha = gA * 0.34; blit(ctx, shadeOf(sh), X(ax, ay) + 11 * e * U, Y(ax, ay) + 14 * e * U, U, dpr); ctx.globalAlpha = gA; } }
      T('heli', ax, ay, a, 32, undefined, false, 1 + 0.12 * e); T('rotor', ax, ay, on ? now / 38 : 0.4, 12, undefined, true);
    }
    // cars on a street, both ways, on the right
    function drive(w, i) {
      const n = Math.min(9, Math.max(1, Math.round(w.len / (M.s < 9 ? 90 : 60)))), side = w.w / 4 + 0.2;
      for (let k = 0; k < n; k++) for (const v of [1, -1]) {
        const sp = 7 + rnd(k, i + id) * 5; let t = (now / 1000 * sp + (k + rnd(k + 3, i)) / n * w.len) % w.len; if (v < 0) t = w.len - t;
        let j = 1; while (j < w.l.length - 1 && w.l[j] < t) j++; const f = (t - w.l[j - 1]) / Math.max(0.01, w.l[j] - w.l[j - 1]), ax = w.q[2 * j - 2], ay = w.q[2 * j - 1], bx = w.q[2 * j], by = w.q[2 * j + 1], an = Math.atan2(by - ay, bx - ax) + (v < 0 ? Math.PI : 0), ex = Math.min(1, Math.min(t, w.len - t) / 6), gA = ctx.globalAlpha;
        ctx.globalAlpha = gA * ex; T(['car0', 'car1', 'car0', 'car3', 'car2', 'bus'][Math.floor(rnd(k * 2 + (v > 0 ? 1 : 0), i + id * 3) * 6)], ax + (bx - ax) * f - Math.sin(an) * side, ay + (by - ay) * f + Math.cos(an) * side, an, 16); ctx.globalAlpha = gA;
      }
    }
  }
})();
