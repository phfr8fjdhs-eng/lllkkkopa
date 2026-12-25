// Pixel version: the signs (27.12.2026, Lenno: «all icons new and better, a little chance in them, fitted to the land»).
// One set for the map, the building bar and the menus, drawn for 24 pixels. Rules, from what other games and icon
// guides do: the outline alone must say what it is (test: filled black), few and thick parts, one light from the upper
// left, colour only helps. A sign is up to four layers on a 24 grid:
//   m the body (white, or the colour of the text), a the part in the colour of its kind, s its side in the shade, d dark holes
// On the map a building's sign sits on a plate in its owner's colour, whose outline says the kind as well, with a strip of
// the ground it stands on (grass, forest, sand, snow, bare hills). A place keeps its own variant; the kind stays the same outline.
(function (G) {
  'use strict';
  const Z = G.Zeichen = {};
  const R = function (x, y, w, h) { return 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z'; };
  const P = function () { let s = ''; for (let i = 0; i < arguments.length; i += 2) s += (i ? 'L' : 'M') + arguments[i] + ' ' + arguments[i + 1]; return s + 'z'; };
  const C = function (x, y, r) { return 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z'; };
  const rnd = function (s, i) { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  const windows = function (x, y, w, h, n) { let s = ''; const cw = w / (2 * n + 1); for (let j = 0; y + 1.5 + j * 3 + 1.6 < y + h - 1; j++) for (let i = 0; i < n; i++) s += R(+(x + cw * (1 + 2 * i)).toFixed(2), y + 1.5 + j * 3, +cw.toFixed(2), 1.6); return s; };

  // ---------------------------------------------------------------- the places; v: which variant (a number), g: 0 grass, 1 forest, 2 sand, 3 snow; b: 0 village, 1 town, 2 city
  const house = function (q, x, w, top, roof, g) {   // a house with its gable, or a flat one with a dome in the sand
    const y = top + roof;
    if (g === 2) { q.m += R(x, y - 1, w, 22 - y); q.a += 'M' + (x + w * 0.2) + ' ' + (y - 1) + 'a' + w * 0.3 + ' ' + w * 0.32 + ' 0 0 1 ' + w * 0.6 + ' 0z'; }
    else { q.m += R(x, y, w, 21 - y); q.a += P(x - 1, y + 0.4, x + w / 2, top - (g === 3 ? 1.6 : 0), x + w + 1, y + 0.4); }
    q.s += R(x + w * 0.62, y, w * 0.38, 21 - y); q.d += R(x + w / 2 - 1.1, 17.2, 2.2, 3.8);
  };
  const tower = function (q, x, w, top, k, g) {
    q.m += R(x, top, w, 21 - top); q.s += R(x + w * 0.64, top, w * 0.36, 21 - top); q.d += windows(x, top + (k === 1 ? 1 : 0), w * 0.64, 21 - top, 1);
    if (k === 0) q.m += R(x + w / 2 - 0.5, top - 2.4, 1, 2.6); else if (k === 1) q.a += P(x, top + 0.1, x + w, top + 0.1, x + w, top - 2.2); else q.a += R(x, top - 1, w, 1.6);
    if (g === 3) q.m += R(x - 0.5, top - 0.8, w + 1, 1.4);
  };
  const MAP = {
    city: function (v, g, b) {
      const q = { m: '', a: '', s: '', d: '' }, f = rnd(v, 1) < 0.5, X = function (x, w) { return f ? 24 - x - w : x; };
      if (b === 0) { house(q, X(3, 8), 8, 11, 4.4, g); house(q, X(12.5, 8.5), 8.5, 6 + Math.round(rnd(v, 2) * 3), 5.2, g); }
      else if (b === 1) { house(q, X(2.6, 7), 7, 11.5, 4, g); tower(q, X(10.4, 5.4), 5.4, 4.5 + Math.round(rnd(v, 2) * 2), Math.floor(rnd(v, 3) * 3), g); house(q, X(16.6, 5.4), 5.4, 10.5 + Math.round(rnd(v, 4) * 2), 3.6, g); }
      else { const h = [[9, 3, 7], [6, 3.4, 10], [11, 3, 5.5]][Math.floor(rnd(v, 5) * 3)]; tower(q, X(2.6, 5.6), 5.6, h[0], 2, g); tower(q, X(8.9, 6.2), 6.2, h[1], Math.floor(rnd(v, 6) * 2), g); tower(q, X(15.8, 5.6), 5.6, h[2], Math.floor(rnd(v, 7) * 3), g); }
      return q;
    },
    factory: function (v, g) {   // the saw-tooth roof and chimneys with smoke
      const two = v % 2 === 1, q = { m: P(2.5, 21, 2.5, 11.5, 7.3, 8.6, 7.3, 11.5, 12.1, 8.6, 12.1, 11.5, 14.5, 10, 14.5, 21) + P(15.6, 21, 16.2, 6, 19.6, 6, 20.6, 21), a: C(18.6, 3.6, 1.7) + C(21.2, 2.4, 1.3), s: P(18.4, 21, 18.2, 6, 19.6, 6, 20.6, 21), d: R(4.4, 14.6, 2.6, 2.4) + R(8.6, 14.6, 2.6, 2.4) };
      if (two) { q.m += P(11.4, 9, 11.8, 4.4, 14.2, 4.4, 14.6, 10); q.a += C(13.6, 2.4, 1.3); }
      if (g === 3) q.a += P(2.5, 12.3, 2.5, 11, 7.3, 8, 7.3, 9.4);
      return q;
    },
    port: function (v) {   // an anchor, large and simple
      return { m: C(12, 4.6, 3.2) + C(12, 4.6, 1.3) + R(10.6, 7.6, 2.8, 14) + 'M2.6 13.4L6.8 11.8L7.4 15.4C8.4 17.4 10 18.3 12 18.5C14 18.3 15.6 17.4 16.6 15.4L17.2 11.8L21.4 13.4C20.8 18.6 17 22 12 22.4C7 22 3.2 18.6 2.6 13.4z', a: R(6.6, 9, 10.8, 2.8), s: 'M12 18.5C14 18.3 15.6 17.4 16.6 15.4L17.2 11.8L21.4 13.4C20.8 18.6 17 22 12 22.4z', d: v % 2 ? '' : C(12, 10.4, 0.01) };
    },
    defense: function (v) {   // a bunker with its gun, sandbags before it
      return { m: P(3.4, 17.4, 5.4, 10.4, 15.6, 10.4, 18, 17.4) + P(13, 9.2, 22.4, 4.6, 23.4, 6.8, 14.6, 11.4), a: [3, 7.6, 12.2, 16.8].map(function (x) { return 'M' + (x - 0.4) + ' 19.4a1.6 1.6 0 0 1 1.6 -1.7h1.8a1.7 1.7 0 0 1 0 3.4h-1.8a1.6 1.6 0 0 1 -1.6 -1.7z'; }).join(''), s: P(12.4, 17.4, 11.6, 10.4, 15.6, 10.4, 18, 17.4), d: R(6.6, 12.4, 6.4, 1.8) + (v % 2 ? R(14, 13, 1.6, 1.4) : '') };
    },
    silo: function (v) {   // a rocket standing in its open hatch
      return { m: 'M12 1.4C14.6 3.8 15.4 6.6 15.4 9.4V16.6H8.6V9.4C8.6 6.6 9.4 3.8 12 1.4z' + P(2.4, 17.6, 21.6, 17.6, 19.6, 21.8, 4.4, 21.8), a: 'M12 1.4C13.6 2.9 14.5 4.5 15 6.2H9C9.5 4.5 10.4 2.9 12 1.4z' + P(8.6, 11.4, 5.6, 14.8, 5.6, 16.6, 8.6, 16.6) + P(15.4, 11.4, 18.4, 14.8, 18.4, 16.6, 15.4, 16.6), s: 'M12.8 6.2H15C15.3 7.2 15.4 8.3 15.4 9.4V16.6H12.8z' + P(14, 17.6, 21.6, 17.6, 19.6, 21.8, 14, 21.8), d: C(11, 9.4, v % 2 ? 1.2 : 1) };
    },
    sam: function (v) {   // one tube of missiles, raised aslant on its launcher
      return { m: P(4.2, 13.6, 13.4, 4.4, 17.6, 8.6, 8.4, 17.8) + R(2.6, 18.2, 17.4, 3.4), a: P(14.2, 3.6, 20.8, 1.6, 18.4, 7.8), s: P(6.6, 16, 15.8, 6.8, 17.6, 8.6, 8.4, 17.8) + R(12.6, 18.2, 7.4, 3.4), d: C(6, 21, 1.5) + C(11.2, 21, 1.5) + C(16.4, 21, 1.5) + (v % 2 ? P(8, 11.4, 9, 10.4, 12, 13.4, 11, 14.4) : '') };
    },
    abm: function (v) {   // two tall interceptors, side by side
      const M = function (x, t) { return 'M' + x + ' ' + t + 'C' + (x + 2.2) + ' ' + (t + 2) + ' ' + (x + 2.6) + ' ' + (t + 4) + ' ' + (x + 2.6) + ' ' + (t + 6) + 'V17H' + (x - 2.6) + 'V' + (t + 6) + 'C' + (x - 2.6) + ' ' + (t + 4) + ' ' + (x - 2.2) + ' ' + (t + 2) + ' ' + x + ' ' + t + 'z'; }, T = function (x, t) { return 'M' + x + ' ' + t + 'C' + (x + 1.7) + ' ' + (t + 1.6) + ' ' + (x + 2.3) + ' ' + (t + 3.2) + ' ' + (x + 2.5) + ' ' + (t + 4.6) + 'H' + (x - 2.5) + 'C' + (x - 2.3) + ' ' + (t + 3.2) + ' ' + (x - 1.7) + ' ' + (t + 1.6) + ' ' + x + ' ' + t + 'z'; }, u = v % 2 ? [3.4, 1.4] : [1.4, 3.4];
      return { m: M(7.4, u[0]) + M(16.6, u[1]) + R(2.4, 18, 19.2, 3.8), a: T(7.4, u[0]) + T(16.6, u[1]), s: R(8.2, 9, 1.8, 8) + R(17.4, 9, 1.8, 8) + R(13, 18, 8.6, 3.8), d: '' };
    },
    radar: function (v) {   // the dish looking up to one side, its waves
      const q = { m: 'M3.4 6.2C2.6 13.6 8.6 18.6 15.4 17.2L10 11.8z' + P(8, 16.6, 12.4, 17.6, 15.6, 21.8, 5, 21.8), a: 'M12.4 9.2l1.8 1.8l2.6 -2.6l-1.8 -1.8z' + 'M14.6 1.8A8.4 8.4 0 0 1 22 9.2H19.8A6.2 6.2 0 0 0 14.6 4z', s: 'M10 11.8L15.4 17.2C12.4 17.8 9.6 17.2 7.4 15.6z' + P(11, 17.4, 12.4, 17.6, 15.6, 21.8, 11.6, 21.8), d: '' };
      if (v % 2) for (const k in q) q[k] = flip(q[k]); return q;
    },
    airfield: function (v) {   // a jet from above over its runway
      return { m: 'M12 1.4C13.2 2.8 13.6 4.6 13.6 6.6V8.8L22 14.2V16.6L13.6 14.6V17.6L16 19.4V21.2L12 20.2L8 21.2V19.4L10.4 17.6V14.6L2 16.6V14.2L10.4 8.8V6.6C10.4 4.6 10.8 2.8 12 1.4z', a: P(22, 14.2, 22, 16.6, 18.4, 15.7, 18.4, 11.9) + P(2, 14.2, 2, 16.6, 5.6, 15.7, 5.6, 11.9), s: 'M12 1.4C13.2 2.8 13.6 4.6 13.6 6.6V8.8L22 14.2V16.6L13.6 14.6V17.6L16 19.4V21.2L12 20.2z', d: v % 2 ? R(11.3, 5, 1.4, 2.8) : 'M11.2 5.4a.8 1.6 0 0 1 1.6 0v1.8h-1.6z' };
    },
    cloak: function () { return { m: 'M12 2C7.2 2 4 5.6 4 10.4V21.6L7.2 19.4L9.6 21.6L12 19.4L14.4 21.6L16.8 19.4L20 21.6V10.4C20 5.6 16.8 2 12 2z', a: C(8.8, 10.4, 1.9) + C(15.2, 10.4, 1.9), s: 'M12 2C16.8 2 20 5.6 20 10.4V21.6L16.8 19.4L15 21V10C15 6 14 3.4 12 2z', d: '' }; }
  };
  function flip(p) { return p.replace(/M[^Mz]*z?/g, function (s) { return mirror(s); }); }
  // a path turned over left to right (absolute and relative commands of the kind used here)
  function mirror(s) {
    return s.replace(/([MLHCVAmlhvcaz])([^MLHCVAmlhvcaz]*)/g, function (_, c, r) {
      const n = (r.match(/-?\d*\.?\d+/g) || []).map(Number);
      if (c === 'V' || c === 'v' || c === 'z') return c + r;
      if (c === 'H') return c + n.map(function (x) { return 24 - x; }).join(' ');
      if (c === 'h') return c + n.map(function (x) { return -x; }).join(' ');
      if (c === 'A' || c === 'a') { const o = n.slice(); for (let i = 0; i + 6 < n.length; i += 7) { o[i + 4] = 1 - n[i + 4]; o[i + 5] = c === 'A' ? 24 - n[i + 5] : -n[i + 5]; } return c + o.join(' '); }
      return c + n.map(function (x, i) { return i % 2 ? x : c === c.toUpperCase() ? 24 - x : -x; }).join(' ');
    });
  }

  // ---------------------------------------------------------------- weapons, ships, planes and the rest, for the bar and the menus
  const SHIP = function (deck, a, d) { return { m: P(1, 14.6, 23, 14.6, 20, 20.4, 4.4, 20.4) + deck, a: a, s: P(12, 14.6, 23, 14.6, 20, 20.4, 12, 20.4), d: d || '' }; };
  const SET = {
    warship: SHIP(P(6.6, 14.6, 7.6, 10.6, 15.6, 10.6, 16.6, 14.6) + R(9.2, 6.8, 4.6, 4) + R(11, 2.4, 1.4, 4.6), P(17.4, 11.6, 19.8, 11.6, 19.8, 14.6, 17.4, 14.6) + R(19.6, 12, 3.6, 1.2), R(9.2, 12, 1.4, 1.4) + R(12, 12, 1.4, 1.4)),
    battleship: SHIP(P(8, 14.6, 8.6, 9.4, 15.4, 9.4, 16, 14.6) + R(10, 5, 4, 4.6) + R(11.3, 1.6, 1.4, 3.6), P(2.4, 14.6, 2.8, 11.6, 6.8, 11.6, 7.2, 14.6) + R(0.4, 10.6, 4, 1.4) + P(16.8, 14.6, 17.2, 11.6, 21.2, 11.6, 21.6, 14.6) + R(19.6, 10.6, 4, 1.4), R(10, 11, 4, 1.6)),
    sub: { m: 'M1.4 14.4C1.4 11.8 3.6 10.6 7 10.6H18C21 10.6 22.8 12.2 22.8 14.4C22.8 16.6 21 18.2 18 18.2H7C3.6 18.2 1.4 17 1.4 14.4z' + P(9.4, 10.8, 10.2, 6.6, 15, 6.6, 15, 10.8), a: R(12.4, 2.6, 1.6, 4) + R(12.4, 2.6, 3.6, 1.6), s: 'M1.4 14.4H22.8C22.8 16.6 21 18.2 18 18.2H7C3.6 18.2 1.4 17 1.4 14.4z', d: C(7, 13.6, 0.9) + C(11, 13.6, 0.9) + C(15, 13.6, 0.9) },
    carrier: { m: P(1, 11.6, 23.2, 11.6, 21.4, 14.6, 19, 19.6, 5, 19.6, 3.4, 14.6) + R(15, 6.4, 4.4, 5.4) + R(16.6, 3, 1.2, 3.6), a: P(3.4, 10.8, 5.2, 7.2, 6.4, 9, 11.6, 9.6, 12.4, 10.8), s: P(1, 14, 21.8, 14, 21.4, 14.6, 19, 19.6, 5, 19.6, 3.4, 14.6), d: R(16.2, 8, 2, 1.4) },
    boat: { m: P(1.6, 14, 22.4, 14, 19, 20, 5, 20) + R(11, 2, 1.8, 12.2), a: P(13.8, 3, 20.4, 12.6, 13.8, 12.6), s: P(12, 14, 22.4, 14, 19, 20, 12, 20), d: '' },
    mine: { m: C(12, 12, 6.6) + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), f = function (r, w) { return (12 + c * r - s * w).toFixed(2) + ' ' + (12 + s * r + c * w).toFixed(2); }; return 'M' + f(6, -1.2) + 'L' + f(10.6, -1.2) + 'L' + f(10.6, 1.2) + 'L' + f(6, 1.2) + 'z'; }).join(''), a: C(12, 12, 2.6), s: 'M12 18.6A6.6 6.6 0 0 0 18.6 12H14.6A2.6 2.6 0 0 1 12 14.6z', d: '' },
    cruise: tilt({ m: 'M12 1C14 2.6 14.6 4.6 14.6 6.6V18.6H9.4V6.6C9.4 4.6 10 2.6 12 1z' + P(9.4, 9, 2.6, 13, 2.6, 15.4, 9.4, 13.4) + P(14.6, 9, 21.4, 13, 21.4, 15.4, 14.6, 13.4), a: P(9.4, 15.8, 6.6, 18.6, 6.6, 20.6, 9.4, 19.4) + P(14.6, 15.8, 17.4, 18.6, 17.4, 20.6, 14.6, 19.4) + P(10.2, 19.4, 13.8, 19.4, 12, 23.6), s: 'M12.8 1.8C14.2 3.2 14.6 5 14.6 6.6V18.6H12.8z', d: '' }),
    srbm: tilt({ m: 'M12 1C14.6 4 15.6 7 15.6 10V18.4H8.4V10C8.4 7 9.4 4 12 1z', a: P(8.4, 13, 4.4, 17.4, 4.4, 20.4, 8.4, 18.4) + P(15.6, 13, 19.6, 17.4, 19.6, 20.4, 15.6, 18.4) + P(9.4, 19.4, 14.6, 19.4, 12, 24), s: 'M12.8 2C14.8 4.6 15.6 7.2 15.6 10V18.4H12.8z', d: R(8.4, 9.6, 7.2, 1.6) }),
    atom: tilt({ m: 'M12 2.6C16 2.6 18.4 5.6 18.4 9.4C18.4 12.8 15.8 15.4 14.4 17.4H9.6C8.2 15.4 5.6 12.8 5.6 9.4C5.6 5.6 8 2.6 12 2.6z', a: P(9.4, 16.4, 6, 18.6, 6, 22.6, 18, 22.6, 18, 18.6, 14.6, 16.4), s: 'M13.4 2.8C16.6 3.4 18.4 6.2 18.4 9.4C18.4 12.8 15.8 15.4 14.4 17.4H12.6C14.6 13 15 7 13.4 2.8z', d: C(12, 9.2, 1.2) + P(12.6, 7.6, 14.4, 4.8, 16, 7.4) + P(11.4, 7.6, 9.6, 4.8, 8, 7.4) + P(11, 10.6, 13, 10.6, 13.8, 13.6, 10.2, 13.6) }),
    hydro: tilt({ m: 'M12 0.6C15 2.4 16.2 5 16.2 8V17.6H7.8V8C7.8 5 9 2.4 12 0.6z', a: P(7.8, 14, 4.6, 18, 4.6, 23, 9, 21, 15, 21, 19.4, 23, 19.4, 18, 16.2, 14, 16.2, 17.6, 7.8, 17.6), s: 'M13.4 1.6C15.4 3.4 16.2 5.6 16.2 8V17.6H13.4z', d: R(7.8, 7.2, 8.4, 1.5) + R(7.8, 10.2, 8.4, 1.5) }),
    mirv: { m: [[5.6, 7], [12, 2.4], [18.4, 7]].map(function (q) { return P(q[0], q[1], q[0] + 2.9, q[1] + 12.6, q[0] - 2.9, q[1] + 12.6); }).join(''), a: [[5.6, 7], [12, 2.4], [18.4, 7]].map(function (q) { return P(q[0], q[1], q[0] + 1.1, q[1] + 4.8, q[0] - 1.1, q[1] + 4.8) + R(q[0] - 1.4, q[1] + 13.6, 2.8, 1.8); }).join(''), s: [[5.6, 7], [12, 2.4], [18.4, 7]].map(function (q) { return P(q[0] + 0.4, q[1] + 2, q[0] + 2.9, q[1] + 12.6, q[0] + 0.4, q[1] + 12.6); }).join(''), d: '' },
    laser: { m: P(4, 3, 9.4, 3, 9.4, 8, 4, 8) + P(14.6, 3, 20, 3, 20, 8, 14.6, 8) + R(9.8, 2, 4.4, 7), a: P(11, 9.4, 13, 9.4, 14.6, 19, 9.4, 19) + 'M4.6 20.4C7 18.4 17 18.4 19.4 20.4C17 22.6 7 22.6 4.6 20.4z', s: P(14.6, 5.5, 20, 5.5, 20, 8, 14.6, 8) + R(12.4, 2, 1.8, 7), d: '' },
    cluster: { m: 'M12 1.6C14.4 3.4 15 5.4 15 7.4V10.6H9V7.4C9 5.4 9.6 3.4 12 1.6z', a: C(5, 15.4, 2.3) + C(12, 14.6, 2.3) + C(19, 15.4, 2.3) + C(8.4, 20.4, 2.1) + C(15.6, 20.4, 2.1), s: 'M12.8 2.2C14.6 3.8 15 5.6 15 7.4V10.6H12.8z', d: '' },
    bunker: { m: P(12, 13.6, 8.6, 9.6, 8.6, 1.6, 15.4, 1.6, 15.4, 9.6), a: P(2, 22, 4.4, 16.4, 9, 16.4, 12, 19.4, 15, 16.4, 19.6, 16.4, 22, 22), s: P(12.8, 12.6, 12.8, 1.6, 15.4, 1.6, 15.4, 9.6), d: R(8.6, 4, 6.8, 1.6) },
    thermo: { m: 'M12.4 1.2C17.4 5 20 9 20 13.6A8 8 0 0 1 4 13.6C4 10.6 5.4 7.8 7.6 5.8C8 8.2 8.8 9.6 10.2 10.2C10.2 7 10.6 4 12.4 1.2z', a: 'M12.4 11C14.8 12.8 16 14.4 16 16.4A4 4 0 0 1 8 16.4C8 15 8.6 13.8 9.6 13C10.2 14 10.8 14.4 11.6 14.4C11.4 13.2 11.6 12 12.4 11z', s: '', d: '' },
    bomber: { m: P(12, 1.2, 13.8, 4, 13.8, 8.4, 23, 13.2, 23, 16, 13.8, 13.8, 13.4, 18.4, 16.8, 20.6, 16.8, 22.4, 12, 21.4, 7.2, 22.4, 7.2, 20.6, 10.6, 18.4, 10.2, 13.8, 1, 16, 1, 13.2, 10.2, 8.4, 10.2, 4), a: R(5, 9.4, 2, 5) + R(17, 9.4, 2, 5) + R(8, 8.2, 1.6, 4.6) + R(14.4, 8.2, 1.6, 4.6), s: P(12, 1.2, 13.8, 4, 13.8, 8.4, 23, 13.2, 23, 16, 13.8, 13.8, 13.4, 18.4, 16.8, 20.6, 16.8, 22.4, 12, 21.4), d: R(11.2, 4, 1.6, 1.8) },
    stealth: { m: P(12, 4.4, 23, 16, 19.6, 18.2, 17, 15.8, 14.4, 18.2, 12, 15.8, 9.6, 18.2, 7, 15.8, 4.4, 18.2, 1, 16), a: P(12, 6.6, 14.2, 11, 12, 13.4, 9.8, 11), s: P(12, 4.4, 23, 16, 19.6, 18.2, 17, 15.8, 14.4, 18.2, 12, 15.8), d: '' },
    recon: { m: P(12, 1.4, 13.4, 4, 13.4, 8.8, 23, 10.6, 23, 12.6, 13.2, 12.8, 12.8, 17.4, 15.6, 19, 15.6, 20.8, 12, 20, 8.4, 20.8, 8.4, 19, 11.2, 17.4, 10.8, 12.8, 1, 12.6, 1, 10.6, 10.6, 8.8, 10.6, 4), a: 'M2.6 17.4C4 15.6 6.6 15.6 8 17.4C6.6 19.2 4 19.2 2.6 17.4z' + C(12, 5.6, 1), s: P(12, 1.4, 13.4, 4, 13.4, 8.8, 23, 10.6, 23, 12.6, 13.2, 12.8, 12.8, 17.4, 15.6, 19, 15.6, 20.8, 12, 20), d: C(5.3, 17.4, 0.8) },
    flask: { m: 'M8 1.8H16V4H15V9.4L21 19.2A2 2 0 0 1 19.3 22.2H4.7A2 2 0 0 1 3 19.2L9 9.4V4H8zM11 4V10L9.2 13H14.8L13 10V4z', a: 'M8 15H16L18.8 19.6A.6 .6 0 0 1 18.2 20.4H5.8A.6 .6 0 0 1 5.2 19.6z', s: '', d: '' },
    gold: { m: 'M12 21.8A9.8 9.8 0 1 1 12 2.2A9.8 9.8 0 1 1 12 21.8zM12 19.2A7.2 7.2 0 1 0 12 4.8A7.2 7.2 0 1 0 12 19.2z', a: C(12, 12, 6.4), s: 'M12 18.4A6.4 6.4 0 0 0 18.4 12H16A4 4 0 0 1 12 16z', d: R(11, 8, 2, 8) },
    troops: { m: 'M4 22C4 17 7.4 14 12 14C16.6 14 20 17 20 22z' + C(12, 9, 4), a: 'M5.6 8.6C5.6 4.8 8.4 2 12 2C15.6 2 18.4 4.8 18.4 8.6L19.6 9.8H4.4z', s: 'M12 14C16.6 14 20 17 20 22H14z', d: '' },
    sword: { m: P(21.6, 2.4, 20.6, 7.6, 10.4, 17.8, 6.2, 13.6, 16.4, 3.4), a: P(2.8, 12.8, 5, 10.8, 13.2, 19, 11.2, 21.2) + P(5.6, 15.8, 8.2, 18.4, 4.2, 22.4, 1.6, 19.8), s: P(21.6, 2.4, 20.6, 7.6, 10.4, 17.8, 8.3, 15.7), d: '' },
    hammer: { m: P(8.6, 8.4, 14, 2.6, 21.4, 10, 18.8, 12.6, 16.6, 10.6, 13.4, 13.4), a: P(9.8, 9.8, 13.6, 13.6, 5.6, 21.8, 2.2, 18.4), s: P(17, 5.6, 21.4, 10, 18.8, 12.6, 16.6, 10.6), d: '' },
    flag: { m: R(3.6, 1.6, 2.8, 21), a: 'M6.4 3C10 1.2 13 5 21 3L18.4 8.4L21 13.6C13 15.6 10 11.8 6.4 13.6z', s: 'M13.6 4C15.8 4.2 18.2 3.8 21 3L18.4 8.4L21 13.6C18.2 14.4 15.8 14.6 13.6 14z', d: '' }
  };
  // weapons lie aslant, point to the upper right: they read as «flying there», a silo's rocket stands
  function tilt(q) { q.rot = 40; return q; }
  SET.heavy = { m: SET.bomber.m, a: SET.bomber.a + C(5.4, 20.2, 1.9) + C(18.6, 20.2, 1.9), s: SET.bomber.s, d: SET.bomber.d };
  // the colour of a kind (its accent), the same in the bar and on the map
  const TINT = { city: '#ff9a6b', factory: '#ffc05a', port: '#7fd4ff', defense: '#e2bd7c', silo: '#ff6f5e', sam: '#a6e277', abm: '#cda6ff', radar: '#7be8d6', airfield: '#9ccbff', cloak: '#c3b4ff',
    warship: '#ffb45a', battleship: '#ff8d6a', sub: '#7be8d6', carrier: '#9ccbff', boat: '#ffc05a', mine: '#ff6f5e', cruise: '#ffb45a', srbm: '#ff8d6a', atom: '#ffd84f', hydro: '#ff6f5e', mirv: '#ff6f5e', laser: '#7fe9ff', cluster: '#ffb45a', bunker: '#d6a368', thermo: '#ff8a3c',
    bomber: '#ffb45a', heavy: '#ff8d6a', stealth: '#cda6ff', recon: '#7be8d6', flask: '#7fd4ff', gold: '#ffc93c', troops: '#a6e277', sword: '#ffb45a', hammer: '#d6a368', flag: '#ff7f6b' };
  Z.names = Object.keys(MAP).concat(Object.keys(SET));
  Z.layers = function (name, v, g, b) { return MAP[name] ? MAP[name](v || 0, g || 0, b === undefined ? 2 : b) : SET[name]; };

  // ---------------------------------------------------------------- in the page: SVG, takes the colour of the text around it
  const SVGS = new Map();
  Z.svg = function (name, size) {
    if (!MAP[name] && !SET[name]) return null;
    let s = SVGS.get(name);
    if (!s) {
      const q = Z.layers(name), one = function (d, f, o) { return d ? '<path fill="' + f + '"' + (o ? ' opacity="' + o + '"' : '') + ' fill-rule="' + (d === q.m && RULE[name] ? 'evenodd' : 'nonzero') + '" d="' + d + '"/>' : ''; };
      s = one(q.m, 'currentColor') + one(q.a, TINT[name]) + one(q.s, '#0b1622', 0.34) + one(q.d, '#0b1622', 0.85); if (q.rot) s = '<g transform="rotate(' + q.rot + ' 12 12)">' + s + '</g>'; SVGS.set(name, s);
    }
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">' + s + '</svg>';
  };
  const RULE = { port: 1, flask: 1, gold: 1 };   // (rings: their hole stays open)

  // ---------------------------------------------------------------- on the map
  const PATHS = new Map(), path = function (d) { let p = PATHS.get(d); if (!p) { if (PATHS.size > 900) PATHS.clear(); PATHS.set(d, p = new Path2D(d)); } return p; };
  // the sign alone, its middle at 0/0 and s high; edge: how wide its dark outline is (24 grid)
  Z.paint = function (c, name, s, edge, v, g, b, grey) {
    const q = Z.layers(name, v, g, b); if (!q) return; const rule = RULE[name] ? 'evenodd' : 'nonzero';
    c.save(); c.scale(s / 24, s / 24); if (q.rot) c.rotate(q.rot * Math.PI / 180); c.translate(-12, -12); c.lineJoin = 'round';
    if (edge) { c.strokeStyle = '#0b1622'; c.lineWidth = 2 * edge; for (const k of ['m', 'a']) if (q[k]) c.stroke(path(q[k])); }
    c.fillStyle = '#ffffff'; if (q.m) c.fill(path(q.m), rule); c.fillStyle = grey ? '#c9ced3' : TINT[name]; if (q.a) c.fill(path(q.a));
    c.fillStyle = 'rgba(11,22,34,.34)'; if (q.s) c.fill(path(q.s)); c.fillStyle = 'rgba(11,22,34,.88)'; if (q.d) c.fill(path(q.d));
    c.restore();
  };
  const NAME = { 0: 'city', 1: 'defense', 2: 'port', 3: 'silo', 4: 'sam', 5: 'factory', 6: 'cloak', 4.5: 'abm', 4.7: 'radar', 3.5: 'airfield' };
  Z.nameOf = NAME;
  // the plate's outline: every kind its own; r: half its size
  function plate(c, name, r) {
    const poly = function (n, rot, k, sy) { for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * k, Math.sin(a) * r * k * (sy || 1)); } c.closePath(); }, box = function (w, h, q) { w *= r; h *= r; q *= r; c.moveTo(-w + q, -h); c.arcTo(w, -h, w, h, q); c.arcTo(w, h, -w, h, q); c.arcTo(-w, h, -w, -h, q); c.arcTo(-w, -h, w, -h, q); c.closePath(); };
    c.beginPath();
    if (name === 'city') c.arc(0, 0, r, 0, 2 * Math.PI);
    else if (name === 'port') { c.moveTo(-0.92 * r, -0.86 * r); c.lineTo(0.92 * r, -0.86 * r); c.lineTo(0.92 * r, 0.1 * r); c.quadraticCurveTo(0.8 * r, 0.78 * r, 0, 1.06 * r); c.quadraticCurveTo(-0.8 * r, 0.78 * r, -0.92 * r, 0.1 * r); c.closePath(); }
    else if (name === 'factory') poly(6, 0, 1.06);
    else if (name === 'defense') { c.moveTo(-0.95 * r, -0.62 * r); c.lineTo(-0.5 * r, -0.95 * r); c.lineTo(0.5 * r, -0.95 * r); c.lineTo(0.95 * r, -0.62 * r); c.lineTo(0.95 * r, 0.62 * r); c.lineTo(0.5 * r, 0.95 * r); c.lineTo(-0.5 * r, 0.95 * r); c.lineTo(-0.95 * r, 0.62 * r); c.closePath(); }
    else if (name === 'silo') { c.moveTo(0, -1.14 * r); c.lineTo(1.0 * r, -0.2 * r); c.lineTo(1.0 * r, 0.92 * r); c.lineTo(-1.0 * r, 0.92 * r); c.lineTo(-1.0 * r, -0.2 * r); c.closePath(); }
    else if (name === 'sam') box(0.92, 0.92, 0.2);
    else if (name === 'abm') poly(6, Math.PI / 6, 1.1);
    else if (name === 'radar') { c.moveTo(-r, 0.92 * r); c.lineTo(-r, 0); c.arc(0, 0, r, Math.PI, 0); c.lineTo(r, 0.92 * r); c.closePath(); }
    else if (name === 'airfield') poly(4, 0, 1.24);
    else poly(8, Math.PI / 8, 1.02);
  }
  Z.plate = plate;
  const GROUND = ['#7da45a', '#4c7a4a', '#dcb878', '#eef4f8', '#b48c60'];
  // which ground a building stands on: the land's cover and how cold it is
  const WHERE = new WeakMap();
  Z.groundOf = function (g, u) {
    let q = WHERE.get(u); if (q !== undefined) return q; const m = g.map, t = u.tile, V = G.COVER, c = m.cover ? m.cover[t] : 1;
    q = c === V.DESERT ? 2 : c === V.ICE || c === V.TUNDRA || (m.temp10 && m.temp10(t) < -20) ? 3 : c === V.FOREST || c === V.SWAMP ? 1 : m.mag[t] >= 10 ? 4 : 0; WHERE.set(u, q); return q;
  };
  const KEEP = new Map(), mix = function (a, b, t) { return Math.round(a + (b - a) * t); }, SIZES = []; for (let s = 10; s < 260; s *= 1.16) SIZES.push(Math.round(s));
  // the whole sign with its plate, kept as a picture; r: half its size in device pixels
  Z.badge = function (name, p, r, v, gr, b, grey, built) {
    let i = 0; while (i < SIZES.length - 1 && SIZES[i] < r) i++; const q = SIZES[i], rgb = built === false ? [150, 152, 156] : [p.r, p.g, p.b], key = name + q + '/' + v + gr + b + (grey ? 'g' : '') + '/' + rgb; let e = KEEP.get(key);
    if (e) { KEEP.delete(key); KEEP.set(key, e); return e; }
    const n = 2 * Math.ceil(q * 1.34), cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), l = grey ? Math.round(0.21 * rgb[0] + 0.72 * rgb[1] + 0.07 * rgb[2]) : 0, B = grey ? [l, l, l] : rgb, tone = function (t, k) { return 'rgb(' + B.map(function (x) { return mix(x, t, k); }) + ')'; };
    c.translate(n / 2, n / 2); c.lineJoin = 'round';
    plate(c, name, q); c.strokeStyle = '#0b1622'; c.lineWidth = q * 0.26; c.stroke();   // the dark edge, reads on any land
    c.strokeStyle = tone(255, 0.34); c.lineWidth = q * 0.1; c.stroke();                  // the rim in the owner's colour, light
    c.save(); plate(c, name, q); c.clip(); const f = c.createLinearGradient(-q, -q, q * 0.6, q); f.addColorStop(0, tone(10, 0.1)); f.addColorStop(1, tone(10, 0.42)); c.fillStyle = f; c.fillRect(-2 * q, -2 * q, 4 * q, 4 * q);
    if (q > 11) { c.globalAlpha = grey ? 0.4 : 0.9; c.fillStyle = GROUND[gr]; c.fillRect(-2 * q, q * 0.56, 4 * q, 2 * q); c.fillStyle = 'rgba(11,22,34,.25)'; c.fillRect(-2 * q, q * 0.56, 4 * q, q * 0.07); c.globalAlpha = 1; }
    c.restore();
    c.translate(0, -q * (name === 'silo' ? 0 : 0.03)); Z.paint(c, name, q * (name === 'airfield' ? 1.36 : name === 'port' ? 1.3 : 1.42), q < 14 ? 1.5 : 1.15, v, gr, b, grey);
    e = { cv: cv, k: q }; KEEP.set(key, e); if (KEEP.size > 900) for (const k of KEEP.keys()) { KEEP.delete(k); if (KEEP.size <= 700) break; }
    return e;
  };
  // draws a building's sign; r in CSS pixels. bare: without its sign (from far off)
  Z.draw = function (ctx, g, u, name, x, y, r, dpr, grey) {
    const s = (u.x * 7919 + u.y * 104729) % 9973, v = name === 'city' ? s % 12 : s % 2, b = name === 'city' ? (u.level < 5 ? 0 : u.level < 20 ? 1 : 2) : 0, e = Z.badge(name, u.owner, r * dpr, v, Z.groundOf(g, u), b, grey, u.built), w = e.cv.width * r / e.k, sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(e.cv, x - w / 2, y - w / 2, w, w); ctx.imageSmoothingEnabled = sm;
  };

})(globalThis.G = globalThis.G || {});
