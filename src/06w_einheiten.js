// Pixel version: the signs of planes, missiles and ships far out (25.12.2026, «they look like dirt»). One set for all:
// a plain silhouette in the owner's colour with a white rim and a thin dark edge, so it reads on any land and on water.
// Smooth, not pixels; one size at every zoom. With and without «Rework» (src/06p_rework.js, src/06_view.js).
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, DIRS = 48, ON = new Map();
  // one side of each outline from nose (+x) to tail, in screen pixels; the other side is its mirror image
  const HALF = {
    fighter: [11, 0, 5.5, -1.7, 2, -2, -4, -7.6, -6.6, -7.6, -5, -2, -7.8, -1.9, -9.6, -4.4, -11.2, -4.4, -10, 0],
    bomber: [12, 0, 10, -1.9, 4, -2, -2.5, -11, -5.6, -11, -2.6, -2, -8, -1.6, -10.4, -4.8, -12.4, -4.8, -11, 0],
    stealth: [7.5, 0, -4.4, -12, -7.6, -11.6, -4, -6.2, -6.4, -3.2, -3.4, 0],
    cas: [11, 0, 9.6, -1.5, 3.4, -1.8, 3.2, -10.6, -0.6, -10.9, -1, -4.4, -6, -4.4, -6, -1.6, -8.4, -1.5, -8.6, -5.2, -10.8, -5.2, -10.8, 0],
    recon: [9.5, 0, 7.6, -1.6, 2.6, -1.6, 1.8, -11.5, -1, -11.5, -1.6, -1.6, -7.6, -1.2, -9, -4.2, -11, -4.2, -10, 0],
    cargo: [12, 0, 10.4, -2.5, 3.8, -2.6, 0, -11.4, -3.6, -11.4, -2.2, -2.6, -8, -2, -10, -5.4, -12.6, -5.4, -11.6, 0],
    cruise: [10, 0, 7.4, -1.8, 1.4, -1.8, -0.6, -5.4, -3.2, -5.4, -2.6, -1.8, -6.8, -1.8, -8.6, -3.8, -10.4, -3.8, -9.6, 0],
    rocket: [10.5, 0, 5.4, -2.3, -5, -2.3, -8.4, -5, -10.4, -5, -9, 0],
    atom: [11, 0, 8.6, -3.2, 3, -4, -4.4, -2.6, -7.4, -5.2, -10.2, -5.2, -9, 0],
    hydro: [13, 0, 10.4, -3.9, 3.6, -4.9, -5, -3.2, -8.4, -6.2, -11.8, -6.2, -10.4, 0],
    head: [5, 0, -4, -2.6, -3, 0],
    boat: [7, 0, 3, -3, -5.4, -3, -6.4, 0],
    trade0: [7.6, 0, 5.4, -2.6, -7, -2.6, -7, 0], trade1: [9.4, 0, 7, -3, -8.8, -3, -8.8, 0], trade2: [11.6, 0, 8.8, -3.5, -11, -3.5, -11, 0],
    war0: [11.5, 0, 4.6, -3.2, -9, -3.2, -10.4, 0], war1: [14, 0, 5.6, -4, -11, -4, -13, 0], war2: [10.4, 0, 8, -2, -7, -1.8, -11, 0],
    war3: [14, -2.6, 11.6, -5, -12.4, -5, -13.6, -3.8], war4: [11.5, 0, 4.6, -3.4, -9, -3.4, -10.4, 0], war5: [11.5, 0, 4.6, -3.2, -9, -3.2, -10.4, 0]
  };
  // what tells them apart, in white (y: nuclear yellow, d: dark): [colour, x, y, w, h] a bar, [colour, x, y, r] a dot
  const MARK = {
    atom: [['y', 5.4, 0, 1.9]], hydro: [['y', 6.2, 0, 2.1], ['y', 0.6, 0, 1.5]],
    boat: [['w', -4.2, -1.3, 2.8, 2.6]], trade0: [['w', -5.4, -1.3, 2, 2.6], ['d', -1.6, -1, 4.6, 2]], trade1: [['w', -7, -1.5, 2, 3], ['d', -3, -1.3, 3, 2.6], ['d', 1.4, -1.3, 3.4, 2.6]],
    trade2: [['w', -9, -1.8, 2.2, 3.6], ['d', -4.8, -1.6, 3, 3.2], ['d', -0.6, -1.6, 3, 3.2], ['d', 3.6, -1.6, 3, 3.2]],
    war0: [['w', -3.4, -1.3, 5, 2.6]], war1: [['w', -3.6, -1.6, 5.4, 3.2], ['w', 5, 0, 1.4], ['w', -7.6, 0, 1.4]], war2: [['w', -1, -0.9, 3.6, 1.8]],
    war3: [['w', -10, -0.6, 4, 1.2], ['w', -3.6, -0.6, 4, 1.2], ['w', 2.8, -0.6, 4, 1.2]], war4: [['w', -4.6, -0.7, 5.6, 1.4], ['w', -2.5, -2.2, 1.4, 4.4]], war5: [['w', -3, 0, 1.9], ['w', 1.6, -0.7, 3, 1.4]]
  };
  function picture(kind, p, d, dpr) {
    const er = G.Ernst && G.Ernst.on, n = 2 * Math.ceil(18 * dpr), cv = document.createElement('canvas'), c = cv.getContext('2d'), h = HALF[kind];
    cv.width = cv.height = n;
    // a dark colour of an owner is lifted, so it stays a colour at this size
    const l = (p.r * 0.3 + p.g * 0.59 + p.b * 0.11) / 255, up = l < 0.4 ? 0.22 : 0, col = 'rgb(' + [p.r, p.g, p.b].map(function (v) { return Math.round(v + (255 - v) * up); }) + ')';
    c.setTransform(dpr, 0, 0, dpr, n / 2, n / 2); c.rotate(d / DIRS * TAU); c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i < h.length; i += 2) c.lineTo(h[i], h[i + 1]);
    for (let i = h.length - 2; i >= 0; i -= 2) c.lineTo(h[i], -h[i + 1]);
    c.closePath();
    c.strokeStyle = 'rgba(11,18,27,.85)'; c.lineWidth = er ? 3.4 : 4.6; c.stroke();
    c.strokeStyle = er ? '#d5d9d4' : '#fff'; c.lineWidth = er ? 1.6 : 2.6; c.stroke();
    c.fillStyle = col; c.fill();
    for (const m of MARK[kind] || []) {
      c.fillStyle = m[0] === 'y' ? '#ffd23f' : m[0] === 'd' ? 'rgba(11,18,27,.45)' : '#fff';
      c.beginPath(); if (m.length === 4) c.arc(m[1], m[2], m[3], 0, TAU); else c.rect(m[1], m[2], m[3], m[4]); c.fill();
    }
    return cv;
  }
  // kind: a name of HALF; p: the owner; a: where it heads; k: size, 1 as drawn
  G.UnitSign = function (ctx, kind, p, x, y, a, dpr, k) {
    if (!HALF[kind]) kind = kind.indexOf('trade') === 0 ? 'trade0' : 'war0';
    const d = ((Math.round(a / TAU * DIRS) % DIRS) + DIRS) % DIRS, key = kind + d + (G.Ernst && G.Ernst.on ? 'e/' : '/') + dpr + '/' + p.r + ',' + p.g + ',' + p.b;
    let cv = ON.get(key);
    if (!cv) { if (ON.size > 2500) ON.clear(); ON.set(key, cv = picture(kind, p, d, dpr)); }
    const w = cv.width / dpr * (k || 1) * (G.UnitSign.far || 1), sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, x - w / 2, y - w / 2, w, w); ctx.imageSmoothingEnabled = sm;
  };
  // the sign of a plane or a weapon by its number (UT)
  const UT = G.UT, BY = {};
  if (UT) {
    BY[UT.FIGHTER] = 'fighter'; BY[UT.BOMBER] = 'bomber'; BY[UT.STEALTH] = 'stealth'; BY[UT.RECON] = 'recon'; BY[UT.CARGO] = 'cargo'; BY[UT.CAS] = 'cas';
    BY[UT.CRUISE] = 'cruise'; BY[UT.ATOM] = 'atom'; BY[UT.HYDRO] = BY[UT.MIRV] = 'hydro'; BY[UT.WARHEAD] = 'head';
  }
  G.UnitSign.kind = function (t) { return BY[t] || 'rocket'; };
})(globalThis.G = globalThis.G || {});
