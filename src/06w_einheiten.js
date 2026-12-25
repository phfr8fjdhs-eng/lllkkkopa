// Pixel version: the signs of planes, missiles and ships far out (25.12.2026, «they look like dirt»). One set for all:
// a plain flat silhouette in the owner's colour with a white rim and a dark edge, so it reads on any land and on water,
// and on it one clear mark per kind (Blackout: «cleaner, always to be told apart, but not 3D»).
// Smooth, not pixels; one size at every zoom. With and without «Rework» (src/06p_rework.js, src/06_view.js).
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, DIRS = 48, ON = new Map();
  // Every sign is made of a few flat parts, in screen pixels, the nose to +x. A part is one side of its outline from
  // front to back (x, y, x, y ...), the other side is its mirror image; it may lie off the axis when it closes itself
  // (`two`: drawn on both sides). One rim runs round all of them together. After that the mark that tells the kind.
  const wing = function (x0, y0, x1, y1, w0, w1) { return { two: [x0, -y0, x1, -y1, x1 - w1, -y1, x0 - w0, -y0] }; };
  const box = function (x, y, w, h) { return { two: [x + w / 2, y - h / 2, x + w / 2, y + h / 2, x - w / 2, y + h / 2, x - w / 2, y - h / 2] }; };
  const HULL = [15, 0, 11, -2.6, 6, -4, -11, -4, -13, -2.4, -13, 0];
  const SHAPE = {
    // planes. Scout: long thin wings and the round radar disc on its back
    recon: [[15, 0, 13, -1.6, 8, -2.1, -10, -1.3, -12, 0], wing(3, 0, 1.4, 16.5, 4.4, 2.2), wing(-8.8, 0, -10.2, 5.6, 3, 2)],
    // bomber: big, swept back, four engines in front of the wings, white bands on them
    bomber: [[17, 0, 15, -2.3, 11, -2.9, -11, -1.9, -14, 0], wing(7.5, 0, -4.5, 18, 8, 3.4), wing(-9.4, 0, -14, 7, 4, 2.4), box(4.4, 6.6, 6, 2), box(0.6, 12, 5.4, 2)],
    // fighter: a small dart with two tail fins
    fighter: [[14.5, 0, 6, -2, 2, -2.6, -6, -10, -9, -10, -8.4, -2.6, -10, 0], wing(-7.4, 1.8, -11.6, 5.6, 3.4, 1.8)],
    // stealth bomber: one dark wing with a jagged back edge
    stealth: [[9, 0, -6, -18, -9.6, -17, -5, -10.4, -9, -5.6, -5, 0]],
    // cargo plane: a fat body, straight wings, a gold load
    cargo: [[15.5, 0, 14, -3, 11, -4.2, -7, -4.2, -13, -1.6, -14, 0], wing(5, 0, 2.4, 17, 6.4, 3.8), wing(-9.4, 0, -11.4, 7.4, 4, 2.8), box(5, 9.4, 5, 2.4)],
    // missiles and bombs: cruise missile with little wings, short-range rocket with big fins, the nuclear ones round and with yellow
    cruise: [[16.5, 0, 14, -2.3, -11, -2.3, -13, 0], wing(0.6, 0, -2.4, 6.4, 3.2, 2.4), wing(-9.8, 0, -12, 4.4, 2.8, 2)],
    rocket: [[13.5, 0, 7, -2.8, -8, -2.8, -9.4, 0], wing(-3.6, 1, -9.4, 7, 5.4, 2.6)],
    atom: [[12, 0, 9.6, -4, 4, -5.9, -1.6, -5, -7, -2.2, -8, 0], wing(-5, 0.6, -8.6, 6.4, 4, 3.4)],
    hydro: [[16, 0, 13.4, -4.8, 7, -7.2, -3.6, -6.4, -10, -3, -11, 0], wing(-7, 0.8, -11.6, 8, 5, 4)],
    head: [[6.5, 0, -5, -3.6, -3.6, 0]],
    // ships, all seen from above. Troop boat: blunt, with three soldiers
    boat: [[9, 0, 8.4, -3, 5, -4.4, -8.4, -4.4, -9.4, -3, -9.4, 0]],
    trade0: [[10.4, 0, 7.4, -3.4, -8.6, -3.4, -9.4, -2.4, -9.4, 0]],
    trade1: [[13.4, 0, 10, -4, -11, -4, -12, -3, -12, 0]],
    trade2: [[17, 0, 13, -4.8, -14.4, -4.8, -15.6, -3.6, -15.6, 0]],
    // destroyer: slim, one gun; battleship: broad, three big guns; submarine: a round cigar; carrier: a slanted deck
    war0: [[16, 0, 7, -3.5, -10.6, -3.3, -12.4, -2, -12.4, 0]],
    war1: [[18.4, 0, 12, -4, 4, -6.2, -9, -6.2, -15, -3.6, -16, 0]],
    war2: [[13, 0, 12, -2.4, 9, -3.5, -5, -3.2, -12, -1, -13, 0], wing(-9, 0, -11, 5, 2.8, 2)],
    war3: [[17.6, 0, 17.6, -4, 12.6, -5.6, 7, -7.8, -7, -7.8, -10, -5.6, -16.4, -5.6, -16.4, 0]],
    war4: [HULL],
    war5: [HULL]
  };
  // marks, flat: [colour, what, ...]; o: the owner's, w: white, y: yellow, d: dark. Each kind has its own
  const gun = function (x, l, r) { return [['w', 'bar', x + l / 2, 0, l, 1.9], ['w', 'dot', x, 0, r]]; };
  const aft = function (x, l, r) { return [['w', 'bar', x - l / 2, 0, l, 1.9], ['w', 'dot', x, 0, r]]; };
  const boxes = function (x, n, h) { const o = []; for (let i = 0; i < n; i++) o.push([i % 2 ? 'd' : 'w', 'bar', x + i * 4.6, 0, 3.4, h]); return o; };
  const atomic = function (x, r) { return [['y', 'dot', x, 0, r], ['d', 'fan', x, 0, r * 0.8], ['y', 'dot', x, 0, r * 0.26]]; };
  const MARK = {
    recon: [['w', 'dot', 0.4, 0, 5.4], ['d', 'ring', 0.4, 0, 5.4, 1.1], ['d', 'dot', 0.4, 0, 2.1]],
    bomber: [['w', 'bar', 11.6, 0, 2.2, 3], ['w', 'shape', [6, 0, 4.6, -1.7, -1, -1.7, -3, 0]], ['w', 'shape', [-1.6, 0, -4.8, -2.3, -4.8, 0]]],
    fighter: [['w', 'shape', [8, 0, 5, -1.3, 1.6, 0]]],
    stealth: [['d', 'shape', [6.6, 0, -6, -14.6, -7, -14, -2.6, -9.2, -6.6, -5, -2.8, 0]], ['w', 'shape', [5, 0, 0.8, -4.7, -0.6, -3.4, 2.4, 0]]],
    cargo: [['d', 'bar', 0, 0, 8, 6.6], ['y', 'bar', 0, 0, 6.2, 4.8], ['d', 'bar', 0, 0, 1.2, 4.8], ['w', 'bar', 11.4, 0, 1.8, 4]],
    cruise: [['w', 'bar', 10, 0, 2, 4.6], ['w', 'bar', 6.4, 0, 2, 4.6]],
    rocket: [['w', 'shape', [13.5, 0, 7, -2.8, 6, -2.8, 6, 0]], ['w', 'bar', -1, 0, 1.8, 5.6]],
    atom: atomic(3, 4.3), hydro: atomic(4.4, 5.6), head: [['y', 'dot', -0.6, 0, 1.5]],
    boat: [['w', 'dot', 4.4, 0, 1.6], ['w', 'dot', 0, 0, 1.6], ['w', 'dot', -4.4, 0, 1.6]],
    trade0: boxes(-5.4, 2, 4), trade1: boxes(-8, 4, 5), trade2: boxes(-11.4, 5, 6.4),
    war0: gun(3.4, 6.4, 2.1).concat([['w', 'bar', -5.4, 0, 5, 3]]),
    war1: gun(6.4, 7, 2.7).concat(aft(-7.4, 6, 2.7), [['w', 'bar', -0.5, 0, 4, 6]]),
    war2: [['w', 'shape', [4.4, 0, 3, -1.5, -1.6, -1.2, -3, 0]]],
    war3: [['w', 'bar', 12, 0, 4.4, 1.5], ['w', 'bar', 4.6, 0, 4.4, 1.5], ['w', 'bar', -2.8, 0, 4.4, 1.5], ['w', 'bar', -10.2, 0, 4.4, 1.5], ['w', 'bar', 1, 5.6, 5.4, 2.4]],
    // defence ship: three arrows going up; radar ship: the round disc of the scout
    war4: [['w', 'shape', [9, 0, 4.6, -3, 2, -3, 6.2, 0]], ['w', 'shape', [3, 0, -1.4, -3, -4, -3, 0.2, 0]], ['w', 'shape', [-3, 0, -7.4, -3, -10, -3, -5.8, 0]]],
    war5: [['w', 'dot', 0, 0, 4.6], ['d', 'ring', 0, 0, 4.6, 1.1], ['d', 'dot', 0, 0, 1.8]]
  };
  function side(c, h) {
    c.moveTo(h[0], h[1]); for (let i = 2; i < h.length; i += 2) c.lineTo(h[i], h[i + 1]);
    for (let i = h.length - 2; i >= 0; i -= 2) c.lineTo(h[i], -h[i + 1]);
    c.closePath();
  }
  // `fn` for every part's path on its own: together, parts that overlap would cut holes into each other
  function parts(c, kind, fn) {
    for (const q of SHAPE[kind]) {
      if (!q.two) { c.beginPath(); side(c, q); fn(); continue; }
      for (const m of [1, -1]) { const h = q.two; c.beginPath(); for (let i = 0; i < h.length; i += 2) c[i ? 'lineTo' : 'moveTo'](h[i], h[i + 1] * m); c.closePath(); fn(); }
    }
  }
  const DARK = '#0e1722';
  function picture(kind, p, d, dpr) {
    const n = 2 * Math.ceil(24 * dpr), cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = cv.height = n;
    // a dark colour of an owner is lifted, so it stays a colour at this size
    const l = (p.r * 0.3 + p.g * 0.59 + p.b * 0.11) / 255, up = l < 0.4 ? 0.22 : 0, col = 'rgb(' + [p.r, p.g, p.b].map(function (v) { return Math.round(v + (255 - v) * up); }) + ')';
    c.setTransform(dpr, 0, 0, dpr, n / 2, n / 2); c.rotate(d / DIRS * TAU); c.lineJoin = 'round';
    const pass = function (st, w) { c.strokeStyle = c.fillStyle = st; c.lineWidth = w; parts(c, kind, function () { c.fill(); c.stroke(); }); };
    pass(DARK, 5.6); pass('#fff', 3.2); pass(col, 0.8);
    const INK = { o: col, w: '#fff', y: '#ffd23f', d: DARK };
    for (const m of MARK[kind] || []) {
      c.fillStyle = c.strokeStyle = INK[m[0]]; c.beginPath();
      if (m[1] === 'dot') { c.arc(m[2], m[3], m[4], 0, TAU); c.fill(); }
      else if (m[1] === 'ring') { c.arc(m[2], m[3], m[4], 0, TAU); c.lineWidth = m[5]; c.stroke(); }
      else if (m[1] === 'bar') { c.rect(m[2] - m[4] / 2, m[3] - m[5] / 2, m[4], m[5]); c.fill(); }   // about its middle
      else if (m[1] === 'fan') { for (let i = 0; i < 3; i++) { const a = i * TAU / 3; c.moveTo(m[2], m[3]); c.arc(m[2], m[3], m[4], a - 0.52, a + 0.52); c.closePath(); } c.fill(); }   // the radiation sign
      else { side(c, m[2]); c.fill(); }   // 'shape'
    }
    return cv;
  }
  // kind: a name of SHAPE; p: the owner; a: where it heads; k: size, 1 as drawn
  G.UnitSign = function (ctx, kind, p, x, y, a, dpr, k) {
    if (!SHAPE[kind]) kind = kind.indexOf('trade') === 0 ? 'trade0' : 'war0';
    const d = ((Math.round(a / TAU * DIRS) % DIRS) + DIRS) % DIRS, key = kind + d + '/' + dpr + '/' + p.r + ',' + p.g + ',' + p.b;
    let cv = ON.get(key);
    if (!cv) { if (ON.size > 2500) ON.clear(); ON.set(key, cv = picture(kind, p, d, dpr)); }
    const w = cv.width / dpr * (k || 1), sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(cv, x - w / 2, y - w / 2, w, w); ctx.imageSmoothingEnabled = sm;
  };
  // the sign of a plane or a weapon by its number (UT)
  const UT = G.UT, BY = {};
  if (UT) {
    BY[UT.FIGHTER] = 'fighter'; BY[UT.BOMBER] = 'bomber'; BY[UT.STEALTH] = 'stealth'; BY[UT.RECON] = 'recon'; BY[UT.CARGO] = 'cargo';
    BY[UT.CRUISE] = 'cruise'; BY[UT.ATOM] = 'atom'; BY[UT.HYDRO] = BY[UT.MIRV] = 'hydro'; BY[UT.WARHEAD] = 'head';
  }
  G.UnitSign.kind = function (t) { return BY[t] || 'rocket'; };
})(globalThis.G = globalThis.G || {});
