// Pixel version: the signs of planes, missiles and ships far out. The same signs as in the building bar with «Rework»
// (src/06u_zeichen.js; Blackout, 25.12.2026: «we have symbols down there already, look at those»): flat, white with one
// half in the shade. On the map the shaded half and the rim take the owner's colour, a thin dark edge keeps them readable
// on any land and on water. Planes and missiles turn to where they fly; ships stand upright, seen from the side, and look
// left or right. One size at every zoom, smooth, not pixels. With and without «Rework» (src/06p_rework.js, src/06_view.js).
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, DIRS = 48, ON = new Map();
  const R = function (x, y, w, h) { return 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z'; };
  const P = function () { let s = ''; for (let i = 0; i < arguments.length; i += 2) s += (i ? 'L' : 'M') + arguments[i] + ' ' + arguments[i + 1]; return s + 'z'; };
  const C = function (x, y, r) { return 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z'; };
  const HULL = P(1, 14.6, 23, 14.6, 20, 20.4, 4.4, 20.4), SHADE = P(12, 14.6, 23, 14.6, 20, 20.4, 12, 20.4);
  // what the bar has no sign for, on the same grid of 24 and with the same layers: m body, a second part, s shade, d dark
  const OWN = {
    // interceptor: a narrow dart, two tail fins
    fighter: { m: P(12, 0.8, 13.6, 7, 14, 10, 20.4, 17.6, 20.4, 19.4, 14.2, 18.6, 14.2, 20, 9.8, 20, 9.8, 18.6, 3.6, 19.4, 3.6, 17.6, 10, 10, 10.4, 7), a: P(9.8, 17, 9.8, 23, 7.4, 23, 8.2, 17.8) + P(14.2, 17, 14.2, 23, 16.6, 23, 15.8, 17.8), s: P(12, 0.8, 13.6, 7, 14, 10, 20.4, 17.6, 20.4, 19.4, 14.2, 18.6, 14.2, 20, 12, 20), d: 'M11.1 8.4a.9 2.4 0 0 1 1.8 0v1.6h-1.8z' },
    // freight plane: a fat body, straight wings, two engines, its load
    cargo: { m: 'M12 1C14.6 1 15.6 3 15.6 5.4V8.4H23V12.4L15.6 13.2V17.2L18.6 19.6V22L12 21L5.4 22V19.6L8.4 17.2V13.2L1 12.4V8.4H8.4V5.4C8.4 3 9.4 1 12 1z', a: R(3.8, 6, 2.6, 4) + R(17.6, 6, 2.6, 4), s: 'M12 1C14.6 1 15.6 3 15.6 5.4V8.4H23V12.4L15.6 13.2V17.2L18.6 19.6V22L12 21z', d: R(9.8, 3.6, 4.4, 1.4), g: R(9.4, 8, 5.2, 6.6) },
    // merchants: the bridge aft; two boxes, heaps of bulk goods, stacks of containers
    trade0: { m: HULL + P(3, 14.6, 3, 8, 8, 8, 8, 14.6), a: '', s: SHADE, d: R(4.2, 9.4, 2.6, 1.5), g: R(9.6, 10.6, 4.6, 4) + R(15.2, 10.6, 4.6, 4) },
    trade1: { m: HULL + P(2, 14.6, 2, 7, 6.6, 7, 6.6, 14.6), a: '', s: SHADE, d: R(3, 8.4, 2.6, 1.5), g: P(7.6, 14.6, 10, 10.2, 12.4, 14.6) + P(12.4, 14.6, 14.8, 10.2, 17.2, 14.6) + P(17.2, 14.6, 19.4, 10.8, 21.6, 14.6) },
    trade2: { m: HULL + P(1.4, 14.6, 1.4, 4, 5.6, 4, 5.6, 14.6), a: '', s: SHADE, d: R(2.2, 5.4, 2.6, 1.5), g: R(6.6, 10.6, 4.4, 3.8) + R(11.8, 10.6, 4.4, 3.8) + R(17, 10.6, 4.4, 3.8) + R(6.6, 6, 4.4, 3.8) + R(11.8, 6, 4.4, 3.8) },
    // defence ship: two interceptors on deck; radar ship: the dish of the radar station
    war4: { m: HULL + P(2.6, 14.6, 3.4, 9.6, 8.4, 9.6, 9, 14.6), a: P(12.6, 2, 14.4, 5.6, 14.4, 14.4, 10.8, 14.4, 10.8, 5.6) + P(18.2, 2, 20, 5.6, 20, 14.4, 16.4, 14.4, 16.4, 5.6), s: SHADE + P(12.6, 2, 14.4, 5.6, 14.4, 14.4, 12.6, 14.4) + P(18.2, 2, 20, 5.6, 20, 14.4, 18.2, 14.4), d: R(4.6, 11, 2.8, 1.5) },
    war5: { m: HULL + P(8, 14.6, 10.4, 10, 13.6, 10, 16, 14.6), a: 'M6.6 2.4C5.4 8.6 10.4 12.6 16.8 10.6z' + C(15, 3.8, 1.6), s: SHADE + 'M11.7 6.5L16.8 10.6C13.6 11.6 10.6 11.2 8.6 9.4z', d: '' },
    head: { m: P(12, 3, 17, 20, 12, 18, 7, 20), a: '', s: P(12, 3, 17, 20, 12, 18), d: '' }
  };
  const BAR = { recon: 'recon', bomber: 'bomber', stealth: 'stealth', cruise: 'cruise', rocket: 'srbm', atom: 'atom', hydro: 'hydro', mirv: 'mirv', boat: 'boat', war0: 'warship', war1: 'battleship', war2: 'sub', war3: 'carrier' };
  // how large on the screen; a line of its own, so the big ones look big
  const SIZE = { recon: 32, bomber: 34, fighter: 27, stealth: 32, cargo: 34, cruise: 28, rocket: 28, atom: 29, hydro: 35, mirv: 33, head: 15, boat: 27, trade0: 25, trade1: 28, trade2: 32, war0: 29, war1: 35, war2: 29, war3: 36, war4: 31, war5: 31 };
  const upright = function (kind) { return kind === 'boat' || kind.indexOf('trade') === 0 || kind.indexOf('war') === 0; };
  const PATHS = new Map();
  function paths(kind) {
    let q = PATHS.get(kind);
    if (!q) { const l = OWN[kind] || G.Zeichen.layers(BAR[kind]); PATHS.set(kind, q = { m: new Path2D(l.m), a: new Path2D(l.a), s: new Path2D(l.s), d: new Path2D(l.d), g: new Path2D(l.g || '') }); }
    return q;
  }
  const DARK = '#0b1016';
  function picture(kind, p, d, dpr) {
    const w = SIZE[kind], n = 2 * Math.ceil((w * 0.72 + 4) * dpr), cv = document.createElement('canvas'), c = cv.getContext('2d'), q = paths(kind), f = w / 24;
    cv.width = cv.height = n;
    // a dark colour of an owner is lifted, so it stays a colour at this size
    const l = (p.r * 0.3 + p.g * 0.59 + p.b * 0.11) / 255, up = l < 0.4 ? 0.22 : 0, col = 'rgb(' + [p.r, p.g, p.b].map(function (v) { return Math.round(v + (255 - v) * up); }) + ')';
    c.setTransform(dpr, 0, 0, dpr, n / 2, n / 2);
    if (upright(kind)) c.scale(d ? -1 : 1, 1); else c.rotate(d / DIRS * TAU + TAU / 4);
    c.scale(f, f); c.translate(-12, -12); c.lineJoin = 'round';
    const rim = function (st, px) { c.strokeStyle = c.fillStyle = st; c.lineWidth = px / f; for (const k of ['m', 'a', 'g']) { c.stroke(q[k]); c.fill(q[k]); } };
    rim(DARK, 4.6); rim(col, 2.7);
    c.fillStyle = '#fff'; c.fill(q.m); c.fill(q.a);
    c.globalAlpha = 0.78; c.fillStyle = col; c.fill(q.s); c.globalAlpha = 1;
    if (OWN[kind] && OWN[kind].g) { c.fillStyle = '#ffd23f'; c.fill(q.g); c.strokeStyle = DARK; c.lineWidth = 1 / f; c.stroke(q.g); }   // goods, golden
    c.fillStyle = DARK; c.fill(q.d);
    return cv;
  }
  // which way a ship looks: kept while it sails nearly straight up or down, so it does not flip to and fro
  const LOOK = new WeakMap();
  function left(u, a) {
    const c = Math.cos(a); let v = u ? LOOK.get(u) : undefined;
    if (v === undefined || Math.abs(c) > 0.2) { v = c < 0 ? 1 : 0; if (u) LOOK.set(u, v); }
    return v;
  }
  // kind: a name of SIZE; p: the owner; a: where it heads; k: size, 1 as drawn; u: the ship itself
  G.UnitSign = function (ctx, kind, p, x, y, a, dpr, k, u) {
    if (!SIZE[kind]) kind = kind.indexOf('trade') === 0 ? 'trade0' : 'war0';
    const d = upright(kind) ? left(u, a) : ((Math.round(a / TAU * DIRS) % DIRS) + DIRS) % DIRS, key = kind + d + '/' + dpr + '/' + p.r + ',' + p.g + ',' + p.b;
    let cv = ON.get(key);
    if (!cv) { if (ON.size > 2500) ON.clear(); ON.set(key, cv = picture(kind, p, d, dpr)); }
    const w = cv.width / dpr * (k || 1), sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, x - w / 2, y - w / 2, w, w); ctx.imageSmoothingEnabled = sm;
  };
  // the sign of a plane or a weapon by its number (UT)
  const UT = G.UT, BY = {};
  if (UT) {
    BY[UT.FIGHTER] = 'fighter'; BY[UT.BOMBER] = 'bomber'; BY[UT.STEALTH] = 'stealth'; BY[UT.RECON] = 'recon'; BY[UT.CARGO] = 'cargo';
    BY[UT.CRUISE] = 'cruise'; BY[UT.ATOM] = 'atom'; BY[UT.HYDRO] = 'hydro'; BY[UT.MIRV] = 'mirv'; BY[UT.WARHEAD] = 'head';
  }
  G.UnitSign.kind = function (t) { return BY[t] || 'rocket'; };
})(globalThis.G = globalThis.G || {});
