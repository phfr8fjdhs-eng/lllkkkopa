// Pixel version, the moving things drawn smooth (25.12.2026, wish: «away from the pixel style, modern
// war, real from near, simple from far»): ships, planes, weapons, smoke, fire and blasts. Every thing is
// painted once as a shape (paths, gradients) in a few sizes and the owner's colour, kept as a canvas and
// then only copied, turned freely to its course; so a thing in the picture costs one drawImage, as before.
// Three stages by the size on the screen: a plain shape in the owner's colour (small), the model, and the
// model with its details (deck, windows, planes on the carrier, wake, bombs falling).
// Only the page, only looks: nothing here changes the game. `G.Real`, used by src/06_view.js.
(function () {
  'use strict';
  const G = globalThis.G, UT = G.UT, R = G.Real = {};
  const within = G.within, TAU = 6.2832;
  // ---------------------------------------------------------------- colours
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const css = (c, a) => a === undefined ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')';
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const W = [255, 255, 255], K = [12, 17, 24];
  const GREY = hex('#8b949e'), LGREY = hex('#b4bcc4'), DGREY = hex('#4a535d'), DECK = hex('#5d6670'), GLASS = hex('#24333f');
  // the owner's colour, a little calmer, with its light and its dark
  function own(p) {
    const c = p ? [p.r, p.g, p.b] : GREY, y = (c[0] + c[1] + c[2]) / 3, m = mix([y, y, y], c, 0.85);
    return { m: m, l: mix(m, W, 0.3), d: mix(m, K, 0.4), dd: mix(m, K, 0.65) };
  }
  // ---------------------------------------------------------------- painting (length 100, nose at x = +50, y across)
  function poly(c, pts, fill, line, w) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = w || 1; c.stroke(); }
  }
  // the same shape on both sides of the long axis
  function twin(c, pts, fill, line, w) {
    poly(c, pts, fill, line, w);
    const q = pts.slice(); for (let i = 1; i < q.length; i += 2) q[i] = -q[i];
    poly(c, q, fill, line, w);
  }
  function box(c, x, y, w, h, fill, r) { c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, r === undefined ? Math.min(w, h) * 0.18 : r); c.fillStyle = fill; c.fill(); }
  function disc(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
  // light from the middle to the edge across a body of half width h
  function round(c, h, mid, edge) { const g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, css(edge)); g.addColorStop(0.42, css(mid)); g.addColorStop(0.58, css(mid)); g.addColorStop(1, css(edge)); return g; }
  // a body: pointed nose, straight sides, tail width t (both half widths)
  function body(c, nose, tail, h, t, fill, line, w) {
    c.beginPath(); c.moveTo(nose, 0);
    c.quadraticCurveTo(nose - h * 1.6, -h, nose - h * 5, -h); c.lineTo(tail + (nose - tail) * 0.3, -h); c.lineTo(tail, -t); c.lineTo(tail, t);
    c.lineTo(tail + (nose - tail) * 0.3, h); c.lineTo(nose - h * 5, h); c.quadraticCurveTo(nose - h * 1.6, h, nose, 0);
    c.closePath(); c.fillStyle = fill; c.fill();
    if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); }
  }
  // a hull seen from above: bow at +50, beam half width h, stern half width s
  function hull(c, h, s, bow, fill, line, w) {
    c.beginPath(); c.moveTo(50, 0);
    c.bezierCurveTo(50 - bow * 0.35, -h * 0.62, 50 - bow * 0.7, -h, 50 - bow, -h); c.lineTo(-38, -h); c.quadraticCurveTo(-49, -h, -50, -s);
    c.lineTo(-50, s); c.quadraticCurveTo(-49, h, -38, h); c.lineTo(50 - bow, h); c.bezierCurveTo(50 - bow * 0.7, h, 50 - bow * 0.35, h * 0.62, 50, 0);
    c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); }
  }
  const OUT = 'rgba(10,15,22,.85)';
  function gun(c, x, s, dir) {
    c.strokeStyle = css(DGREY); c.lineWidth = s * 0.28;
    c.beginPath(); c.moveTo(x, -s * 0.22); c.lineTo(x + dir * s * 2, -s * 0.22); c.moveTo(x, s * 0.22); c.lineTo(x + dir * s * 2, s * 0.22); c.stroke();
    poly(c, [x + s * 0.9 * dir, -s * 0.4, x + s * 0.9 * dir, s * 0.4, x - s * 0.7 * dir, s * 0.75, x - s * 0.7 * dir, -s * 0.75], css(LGREY), OUT, 0.5);
  }
  // o: owner's colours, d: detail (0 small, 1 model, 2 with details), w: a line of about one device pixel
  const ART = {
    // ---- planes
    // fighter: a jet of today (twin tails, cranked delta, chines)
    fighter: { wide: 0.72, paint: function (c, o, d, w) {
      const m = d ? mix(GREY, o.m, 0.25) : o.m, e = d ? mix(DGREY, o.m, 0.25) : o.d;
      twin(c, [12, -4, -18, -33, -30, -33, -28, -5], css(m), OUT, w);                  // wings
      twin(c, [-30, -4, -44, -19, -50, -19, -46, -4], css(m), OUT, w);                 // tailplanes
      poly(c, [50, 0, 40, -2.6, 26, -4.4, 12, -8, -30, -8, -46, -5.5, -46, 5.5, -30, 8, 12, 8, 26, 4.4, 40, 2.6], round(c, 8, mix(m, W, 0.2), e), OUT, w);
      if (d) {
        twin(c, [-16, -29, -18, -33, -30, -33, -29.5, -26], css(o.m));                 // wing tips in the owner's colour
        twin(c, [-20, -6, -36, -11, -43, -10.5, -40, -5.5], css(mix(e, K, 0.25)), OUT, w * 0.7);   // the canted fins
        box(c, -45, -2.8, 7, 4, css(K)); box(c, -45, 2.8, 7, 4, css(K));               // nozzles
        c.beginPath(); c.ellipse(26, 0, 8.5, 2.7, 0, 0, TAU); c.fillStyle = css(GLASS); c.fill();
        c.beginPath(); c.ellipse(28, -0.8, 4.5, 0.8, 0, 0, TAU); c.fillStyle = 'rgba(200,225,240,.7)'; c.fill();
      }
    } },
    // bomber: long, slim, swept wings, four engines close to the body (a supersonic heavy bomber)
    bomber: { wide: 0.96, paint: function (c, o, d, w) {
      const m = d ? mix(hex('#69727c'), o.m, 0.2) : o.m, e = d ? hex('#434c56') : o.d;
      twin(c, [12, -5, -14, -46, -21, -46, -14, -5], css(m), OUT, w);
      twin(c, [-36, -2, -46, -17, -50.5, -17, -47, -2], css(m), OUT, w);
      if (d) { twin(c, [-9.5, -38.5, -14, -46, -21, -46, -19.4, -37], css(o.m)); for (const y of [-11, -6.8, 6.8, 11]) { box(c, -14, y, 21, 3.6, css(e), 1.5); box(c, -24.5, y, 3, 2.6, css(K), 0.6); } }
      poly(c, [50, 0, 45, -2, 34, -3.4, 14, -5.6, -20, -5, -48, -1.6, -48, 1.6, -20, 5, 14, 5.6, 34, 3.4, 45, 2], round(c, 5.5, mix(m, W, 0.18), e), OUT, w);
      if (d) {
        poly(c, [-28, 0, -44, -0.9, -50, -0.9, -50, 0.9, -44, 0.9], css(o.m));          // the fin from above
        poly(c, [41, -1.6, 37, -2.6, 36, 0, 37, 2.6, 41, 1.6], css(GLASS));
        c.strokeStyle = 'rgba(10,15,22,.45)'; c.lineWidth = 0.6; c.strokeRect(-2, -2.2, 16, 4.4); c.strokeRect(-20, -2, 14, 4);   // bomb bays
      }
    } },
    // stealth bomber: a flying wing
    stealth: { wide: 1.9, paint: function (c, o, d, w) {
      const m = d ? hex('#39424c') : o.m;
      poly(c, [50, 0, -30, -92, -42, -86, -22, -56, -44, -34, -26, -17, -48, 0, -26, 17, -44, 34, -22, 56, -42, 86, -30, 92], css(m), OUT, w);
      if (d) {
        twin(c, [-22, -83, -30, -92, -42, -86, -36.5, -77], css(o.m));
        c.beginPath(); c.ellipse(8, 0, 32, 10, 0, 0, TAU); c.fillStyle = round(c, 10, hex('#55606b'), hex('#39424c')); c.fill();
        twin(c, [12, -14, -6, -20, -10, -14, 8, -10], css(K)); poly(c, [36, -3, 28, -7, 25, 0, 28, 7, 36, 3], css(GLASS));
      }
    } },
    // reconnaissance: an unmanned plane, very long straight wings, a bulged nose
    recon: { wide: 2.1, paint: function (c, o, d, w) {
      const m = d ? hex('#b9c1c8') : o.m;
      twin(c, [6, -5, -6, -100, -13, -100, -12, -5], css(m), OUT, w);
      twin(c, [-34, -2, -50, -22, -56, -20, -46, -2], css(d ? o.m : o.m), OUT, w);
      if (d) twin(c, [-4, -84, -6, -100, -13, -100, -12.8, -84], css(o.m));
      body(c, 50, -50, 7, 2.4, round(c, 7, W, hex('#8e98a2')), OUT, w);
      if (d) { box(c, -34, 0, 22, 6, css(DGREY), 3); c.beginPath(); c.ellipse(36, 0, 9, 4, 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); }
    } },
    // cargo plane: high straight-swept wing, four engines, a wide body, a T tail
    cargo: { wide: 1.02, paint: function (c, o, d, w) {
      const m = d ? hex('#dfe4e8') : o.m, e = d ? hex('#9aa4ad') : o.d;
      if (d) for (const [x, y] of [[7, 17], [-1, 31]]) for (const s of [1, -1]) { box(c, x, s * y, 13, 4.6, css(GREY), 2); box(c, x + 6, s * y, 2, 4.6, css(DGREY), 0.8); }
      body(c, 50, -50, 6.4, 1.6, round(c, 6.4, m, e), OUT, w);
      if (d) { c.save(); c.beginPath(); c.rect(-34, -8, 9, 16); c.clip(); body(c, 50, -50, 6.4, 1.6, css(o.m)); c.restore(); }   // a band round the body
      twin(c, [11, 0, -13, -50, -19, -50, -9, 0], css(mix(m, K, d ? 0.12 : 0)), OUT, w);
      if (d) twin(c, [-10, -43, -13, -50, -19, -50, -17.5, -42.5], css(o.m));
      twin(c, [-38, 0, -49, -17, -53, -17, -48, 0], css(o.m), OUT, w);
      if (d) poly(c, [46, -2, 41, -4, 40, 0, 41, 4, 46, 2], css(GLASS));
    } },
    // ---- weapons (the engine's flame is drawn apart)
    cruise: { wide: 0.5, paint: function (c, o, d, w) {
      twin(c, [7, -3, -7, -23, -13, -23, -5, -3], css(LGREY), OUT, w); twin(c, [-37, -3, -46, -12, -51, -12, -47, -3], css(GREY), OUT, w);
      body(c, 50, -50, 5, 3.8, round(c, 5, hex('#eef1f3'), hex('#76818b')), OUT, w); box(c, 21, 0, 5, 9.6, css(o.m), 0);
      if (d) { poly(c, [50, 0, 42, -3.4, 36, -4.2, 36, 4.2, 42, 3.4], css(hex('#3a434c'))); twin(c, [-1, -14, -7, -23, -13, -23, -9.4, -14], css(o.m)); box(c, -22, 0, 11, 4.6, css(hex('#59636d')), 2); box(c, 4, 0, 0.9, 9, css(DGREY, 0.6), 0); box(c, -48, 0, 4, 6, css(K), 1); }
    } },
    // the missiles at one target (R.shot): one for ships (cross of fins, a white nose), a guided bomb, a stealthy one from afar
    ashm: { wide: 0.44, paint: function (c, o, d, w) {
      twin(c, [6, -4, -6, -17, -14, -17, -10, -4], css(LGREY), OUT, w); twin(c, [-36, -4, -44, -15, -50, -15, -48, -4], css(GREY), OUT, w);
      body(c, 50, -50, 5.6, 5, round(c, 5.6, hex('#dfe4e8'), hex('#6d7882')), OUT, w); box(c, -20, 0, 6, 11, css(o.m), 0);
      if (d) { poly(c, [50, 0, 42, -4, 33, -5.2, 33, 5.2, 42, 4], css(W)); box(c, 24, 0, 1.4, 11, css(hex('#d8a53a')), 0); box(c, -48, 0, 4, 7, css(K), 1); }
    } },
    jdam: { wide: 0.5, paint: function (c, o, d, w) {
      twin(c, [-26, -6, -40, -21, -50, -21, -46, -5], css(hex('#59636d')), OUT, w); twin(c, [18, -7, 8, -12, -16, -12, -20, -7], css(hex('#6f7a68')), OUT, w * 0.8);
      body(c, 46, -40, 10, 6, round(c, 10, hex('#8d9880'), hex('#454e41')), OUT, w); box(c, 22, 0, 4, 18, css(hex('#d8b13a')), 0); box(c, -28, 0, 8, 13, css(o.m), 0);
    } },
    jassm: { wide: 0.6, paint: function (c, o, d, w) {
      twin(c, [6, -5, -12, -28, -20, -28, -12, -5], css(hex('#6b7681')), OUT, w); twin(c, [-38, -4, -46, -14, -51, -14, -49, -4], css(hex('#59636d')), OUT, w);
      poly(c, [50, 0, 34, -8, -44, -7, -50, -4, -50, 4, -44, 7, 34, 8], round(c, 8, hex('#9aa5ae'), hex('#414b55')), OUT, w); box(c, -22, 0, 7, 14, css(o.m), 0); if (d) box(c, -2, 0, 14, 5, css(hex('#39424d')), 2);
    } },
    srbm: { wide: 0.42, paint: function (c, o, d, w) {
      twin(c, [-32, -5, -45, -18, -51, -18, -50, -5], css(DGREY), OUT, w);
      body(c, 50, -50, 6.8, 6, round(c, 6.8, hex('#dfe5df'), hex('#5f6c62')), OUT, w); box(c, 12, 0, 6, 13.4, css(o.m), 0);
      if (d) { poly(c, [50, 0, 41, -4.4, 32, -5.9, 32, 5.9, 41, 4.4], css(hex('#39433c'))); for (const x of [22, -18]) box(c, x, 0, 1.2, 12.8, css(DGREY), 0); box(c, -48, 0, 5, 9, css(K), 1); twin(c, [-41, -9, -45, -18, -51, -18, -50.6, -9], css(o.d)); }
    } },
    // ballistic missile of an atom bomb: stages, a pointed shroud, the owner's band
    atom: { wide: 0.36, paint: function (c, o, d, w) {
      twin(c, [-38, -7, -48, -16, -52, -16, -51, -7], css(DGREY), OUT, w);
      body(c, 50, -50, 7.6, 7.2, round(c, 7.6, hex('#eef1f3'), hex('#7d8790')), OUT, w);
      if (d) { box(c, -12, 0, 2.4, 15.2, css(DGREY), 0); box(c, 14, 0, 2.4, 15.2, css(DGREY), 0); box(c, -46, 0, 6, 14, css(DGREY), 1); }
      box(c, 6, 0, 8, 15.2, css(o.m), 0); if (d) { poly(c, [50, 0, 42, -4.6, 37, -6.2, 37, 6.2, 42, 4.6], css(hex('#c8412f'))); for (const x of [-20, -28]) box(c, x, -3.6, 5, 1.6, css(K, 0.55), 0); box(c, -49, 0, 4, 10, css(K), 1.5); }
    } },
    hydro: { wide: 0.34, paint: function (c, o, d, w) {
      twin(c, [-36, -8, -48, -16, -52, -16, -51, -8], css(DGREY), OUT, w);
      body(c, 50, -50, 8.4, 8.2, round(c, 8.4, hex('#d9dee2'), hex('#5f6972')), OUT, w);
      if (d) { for (const x of [-26, -2, 20]) box(c, x, 0, 2.2, 16.8, css(DGREY), 0); box(c, -46, 0, 6, 16, css(K), 1); c.beginPath(); c.ellipse(34, 0, 13, 5, 0, 0, TAU); c.fillStyle = css(hex('#3f4851'), 0.9); c.fill(); }
      box(c, 10, 0, 9, 16.8, css(o.m), 0); box(c, -14, 0, 9, 16.8, css(o.m), 0);
    } },
    // «Rework» (26.12.2026, Lenno: «how the rockets look»): slim ones after real ones, without wings. icbm: Minuteman III (white
    // stages, dark rings between them, an olive cone); icbh: a heavy one after the R-36 (dark green, a black and white check
    // round its waist); icbm3: after the MX, one thickness, a broad nose for its warheads; tact: after ATACMS, short, small fins
    // (1.1.2027, Lenno: «how it looks itself»: one clean body after the Trident and the Minuteman: a round nose, two thin joints, a
    // black and white ring to see it roll, the band of its owner, a real nozzle; the pointed olive cone looked like a pen)
    icbm: { wide: 0.24, paint: function (c, o, d, w) {
      poly(c, [-42, -2.6, -49, -4.6, -49, 4.6, -42, 2.6], round(c, 4.6, hex('#59636c'), hex('#1d2227')), OUT, w);
      poly(c, [50, 0, 49, -1.7, 46, -3.5, 41, -5.1, 34, -6.3, 26, -6.8, -42, -6.8, -42, 6.8, 26, 6.8, 34, 6.3, 41, 5.1, 46, 3.5, 49, 1.7], round(c, 6.8, hex('#fafbfb'), hex('#84909a')), OUT, w);
      poly(c, [50, 0, 49, -1.7, 46, -3.5, 41, -5.1, 41, 5.1, 46, 3.5, 49, 1.7], round(c, 5.1, hex('#58626b'), hex('#1f252b')), null, 0);
      box(c, -4, 0, 6, 13.4, css(o.m), 0);
      if (d) { for (const x of [25, -10]) box(c, x, 0, 1.2, 13.6, css(hex('#4a545d')), 0); for (let i = 0; i < 4; i++) { box(c, -36.5, -5.1 + i * 3.4, 3, 3.4, i % 2 ? '#f2f4f5' : '#20262b', 0); box(c, -33.5, -5.1 + i * 3.4, 3, 3.4, i % 2 ? '#20262b' : '#f2f4f5', 0); } box(c, 10, 0.4, 16, 1, css(K, 0.28), 0); }
    } },
    icbh: { wide: 0.24, paint: function (c, o, d, w) {
      poly(c, [26, -7.6, -46, -7.6, -46, 7.6, 26, 7.6], round(c, 7.6, hex('#8b9a7c'), hex('#384235')), OUT, w); poly(c, [50, 0, 47, -1.8, 40, -4.4, 31, -6.6, 25, -7.4, 25, 7.4, 31, 6.6, 40, 4.4, 47, 1.8], round(c, 7.4, hex('#e8ebec'), hex('#737d86')), OUT, w); box(c, -47.5, 0, 4, 11, css(hex('#23292e')), 1); box(c, -22, 0, 7, 14.8, css(o.m), 0);
      if (d) { for (let i = 0; i < 5; i++) box(c, -1, -6 + i * 3, 5, 3, i % 2 ? '#f0f2f3' : '#1d2226', 0); for (const x of [-34, 8, 22]) box(c, x, 0, 1.1, 14.8, css(hex('#2a322a')), 0); box(c, 14, -3.4, 8, 1.2, css(W, 0.55), 0); }
    } },
    icbm3: { wide: 0.22, paint: function (c, o, d, w) {
      poly(c, [28, -7, -46, -7, -46, 7, 28, 7], round(c, 7, hex('#dfe2e0'), hex('#66706f')), OUT, w); poly(c, [50, 0, 48.5, -2.4, 42, -5, 33, -6.7, 27, -7, 27, 7, 33, 6.7, 42, 5, 48.5, 2.4], round(c, 7, hex('#5a646c'), hex('#262d33')), OUT, w); box(c, -47.5, 0, 4, 10, css(hex('#23292e')), 1); box(c, 14, 0, 6, 13.6, css(o.m), 0);
      if (d) { for (const x of [-20, 1, 25]) box(c, x, 0, 2, 13.6, css(hex('#30373d')), 0); box(c, -10, -3.2, 9, 1.1, css(W, 0.6), 0); }
    } },
    tact: { wide: 0.3, paint: function (c, o, d, w) {
      twin(c, [-36, -5, -43, -13, -49, -13, -48, -5], css(hex('#5b6558')), OUT, w); poly(c, [26, -6.4, -50, -6.4, -50, 6.4, 26, 6.4], round(c, 6.4, hex('#a3ae92'), hex('#4a5443')), OUT, w); poly(c, [50, 0, 42, -3, 32, -5.4, 25, -6.2, 25, 6.2, 32, 5.4, 42, 3], round(c, 6.2, hex('#8b9580'), hex('#3a4335')), OUT, w); box(c, 10, 0, 6, 12.4, css(o.m), 0);
      if (d) { box(c, 25, 0, 1.2, 12, css(hex('#2c342b')), 0); box(c, -16, 0, 1, 12.4, css(hex('#3c4538')), 0); box(c, -48, 0, 4, 8, css(K), 1); }
    } },
    warhead: { wide: 0.5, paint: function (c, o, d, w) { poly(c, [50, 0, -44, -20, -50, 0, -44, 20], round(c, 20, hex('#7b858e'), hex('#2f3840')), OUT, w); poly(c, [-30, -17.5, -44, -20, -50, 0, -44, 20, -30, 17.5], css(o.m)); } },
    samm: { wide: 0.36, paint: function (c, o, d, w) {
      twin(c, [-30, -3, -46, -15, -50, -15, -48, -3], css(GREY), OUT, w); twin(c, [6, -3, -2, -10, -6, -10, -4, -3], css(GREY), OUT, w * 0.7);
      body(c, 50, -50, 4.4, 4, round(c, 4.4, W, hex('#98a2ab')), OUT, w); box(c, 22, 0, 6, 8.8, css(o.m), 0);
    } },
    // ---- ships
    // troop boat: a landing craft, an open well with trucks, the ramp ahead
    boat: { wide: 0.42, paint: function (c, o, d, w) {
      c.beginPath(); c.roundRect(-50, -17, 100, 34, [7, 4, 4, 7]); c.fillStyle = css(d ? mix(o.m, DGREY, 0.25) : o.m); c.fill(); c.strokeStyle = OUT; c.lineWidth = w; c.stroke();
      if (!d) { box(c, -34, 0, 18, 18, css(o.l)); return; }
      box(c, 10, 0, 66, 23, css(hex('#3f464d')), 2);
      for (const [x, y] of [[-10, -5.6], [-10, 5.6], [8, -5.6], [8, 5.6], [26, -5.6], [26, 5.6]]) { box(c, x, y, 13, 7.4, css(hex('#6f7657')), 1.5); box(c, x + 4.5, y, 3, 6, css(GLASS), 0.8); }
      box(c, 46, 0, 6, 27, css(LGREY), 1); box(c, -37, 0, 17, 25, css(LGREY)); box(c, -33, 0, 4, 19, css(GLASS), 1); twin(c, [-50, -17, 46, -17, 46, -14.4, -50, -14.4], css(o.l));
    } },
    // freighters: a bulk carrier, a small and a large container ship
    trade0: { wide: 0.3, paint: function (c, o, d, w) {
      hull(c, 11, 8, 20, css(d ? mix(hex('#5a4a48'), o.m, 0.6) : o.m), OUT, w); if (!d) { box(c, -38, 0, 14, 15, css(W)); return; }
      hull(c, 9.4, 6.6, 20, css(hex('#8d9696'))); for (const x of [-18, -2, 14]) { box(c, x, 0, 13, 13, css(hex('#69757a')), 1); box(c, x, 0, 0.8, 13, css(DGREY), 0); }
      for (const x of [-10, 6, 22]) { box(c, x, 0, 2.4, 2.4, css(hex('#d8a53a'))); box(c, x + 4, -2.4, 8, 1.1, css(hex('#d8a53a')), 0); }
      box(c, -39, 0, 13, 17, css(hex('#eef1f2'))); box(c, -34, 0, 2.6, 17, css(GLASS), 0.6); box(c, -45, 0, 6, 6, css(o.m)); box(c, 34, 0, 5, 9, css(o.m), 1);
    } },
    trade1: { wide: 0.28, paint: function (c, o, d, w) { ship40(c, o, d, w, 10, 3); } },
    trade2: { wide: 0.23, paint: function (c, o, d, w) { ship40(c, o, d, w, 9, 5); } },
    // destroyer: a slender hull, gun ahead, launch cells, bridge, two funnels, the helicopter deck aft
    war0: { wide: 0.26, paint: function (c, o, d, w) {
      hull(c, 8.6, 6, 34, css(d ? mix(LGREY, o.m, 0.68) : o.m), OUT, w); if (!d) { box(c, -4, 0, 34, 7, css(o.l)); return; }
      hull(c, 6.8, 4.6, 34, css(mix(DECK, o.m, 0.26)));
      gun(c, 28, 4, 1); cells(c, 17, 7, 6); box(c, 5, 0, 13, 11, css(LGREY)); box(c, 10.6, 0, 2, 10, css(GLASS), 0.5); disc(c, 2, 0, 2.6, css(W));
      box(c, -7, 0, 8, 6, css(DGREY)); box(c, -17, 0, 8, 6, css(DGREY)); box(c, -12, 0, 24, 10, css(GREY, 0.55)); box(c, -7, 0, 4, 3, css(K)); box(c, -17, 0, 4, 3, css(K));
      box(c, -29, 0, 11, 9.6, css(LGREY)); pad(c, -42, 4, o); flag(c, o, -23, 10);
    } },
    // battleship (heavy cruiser): three twin turrets, a high bridge
    war1: { wide: 0.29, paint: function (c, o, d, w) {
      hull(c, 10.4, 7, 36, css(d ? mix(LGREY, o.m, 0.68) : o.m), OUT, w); if (!d) { box(c, -4, 0, 40, 9, css(o.l)); return; }
      hull(c, 8.4, 5.4, 36, css(mix(hex('#77695a'), o.m, 0.12)));
      gun(c, 30, 5.4, 1); gun(c, 18, 5.4, 1); gun(c, -34, 5.4, -1);
      box(c, -4, 0, 34, 12.6, css(GREY)); box(c, 5, 0, 13, 11, css(LGREY)); box(c, 10, 0, 2, 9, css(GLASS), 0.5); disc(c, 3, 0, 3, css(W));
      box(c, -8, 0, 7, 6, css(DGREY)); box(c, -17, 0, 7, 6, css(DGREY)); box(c, -8, 0, 4, 3.4, css(K)); box(c, -17, 0, 4, 3.4, css(K));
      for (const x of [-20, -12, -2]) for (const s of [-1, 1]) disc(c, x, s * 7.4, 1.5, css(DGREY)); flag(c, o, -25, 12);
    } },
    // submarine: a drop of steel, the sail, the rudder cross
    war2: { wide: 0.2, paint: function (c, o, d, w) {
      twin(c, [-40, -2, -45, -9, -50, -9, -49, -1], css(DGREY), OUT, w);
      c.beginPath(); c.moveTo(-50, 0); c.bezierCurveTo(-34, -6.4, -28, -6.8, -10, -6.8); c.lineTo(34, -6.8); c.bezierCurveTo(46, -6.8, 50, -3, 50, 0); c.bezierCurveTo(50, 3, 46, 6.8, 34, 6.8); c.lineTo(-10, 6.8); c.bezierCurveTo(-28, 6.8, -34, 6.4, -50, 0);
      c.fillStyle = d ? round(c, 6.8, hex('#5a6570'), hex('#232c35')) : css(o.m); c.fill(); c.strokeStyle = OUT; c.lineWidth = w; c.stroke();
      if (!d) { box(c, 12, 0, 14, 5, css(o.l)); return; }
      twin(c, [16, -2, 12, -9, 8, -9, 8, -2], css(DGREY)); c.beginPath(); c.ellipse(13, 0, 9, 3, 0, 0, TAU); c.fillStyle = css(hex('#39434d')); c.fill(); c.strokeStyle = css(o.m); c.lineWidth = 1.2; c.stroke();
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) disc(c, -4 - i * 5, s * 2.6, 1.5, 'rgba(12,17,24,.55)'); disc(c, 15, 0, 1, css(W));
    } },
    // carrier: the angled deck, the island to starboard, catapults, lifts; the jets are put on it apart
    war3: { wide: 0.34, paint: function (c, o, d, w) {
      const dk = [50, -5, 46, -9, 18, -10, 2, -16.4, -38, -16.4, -50, -11, -50, 9, -44, 12, 30, 12, 46, 8, 50, 5];
      poly(c, dk, css(d ? hex('#4c545c') : o.m), d ? css(o.m) : OUT, d ? Math.max(w * 1.4, 1.2) : w); if (!d) { box(c, 2, 9, 14, 5, css(o.l)); return; }
      poly(c, dk, null, OUT, w * 0.6);
      c.lineWidth = 0.8; c.strokeStyle = 'rgba(240,240,235,.85)'; c.beginPath(); c.moveTo(-49, -2); c.lineTo(14, -13.4); c.moveTo(-46, 4.4); c.lineTo(20, -8); c.stroke();
      c.setLineDash([4, 3]); c.strokeStyle = 'rgba(236,190,70,.95)'; c.beginPath(); c.moveTo(-48, 1.2); c.lineTo(17, -10.8); c.stroke(); c.setLineDash([]);
      c.strokeStyle = 'rgba(225,230,232,.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(10, -2.6); c.lineTo(48, -2.6); c.moveTo(14, 3); c.lineTo(48, 2.4); c.stroke();
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-36 + i * 3, -7 - i * 0.5); c.lineTo(-35 + i * 3, 1 - i * 0.5); c.stroke(); }   // the wires
      for (const x of [-22, 18]) { c.strokeStyle = 'rgba(12,17,24,.5)'; c.strokeRect(x - 4, 6, 8, 5.4); }
      box(c, -3, 9.4, 15, 4.6, css(LGREY)); box(c, 0, 9.4, 7, 3.4, css(W)); box(c, 3.2, 9.4, 1.4, 3.4, css(GLASS), 0.3); disc(c, -6, 9.4, 1.6, css(DGREY)); box(c, -8.6, 9.4, 2.4, 4.6, css(o.m), 0);
    } },
    // air defence ship and radar ship: hulls as the destroyer, launch cells or a great dome on deck
    war4: { wide: 0.28, paint: function (c, o, d, w) {
      hull(c, 9.4, 7, 32, css(d ? mix(LGREY, o.m, 0.68) : o.m), OUT, w); if (!d) { box(c, -4, 0, 34, 7, css(o.l)); return; }
      hull(c, 7.6, 5.6, 32, css(mix(DECK, o.m, 0.26))); gun(c, 31, 3.6, 1); cells(c, 18, 12, 9); box(c, 2, 0, 12, 12.6, css(LGREY)); box(c, 7.4, 0, 2, 11, css(GLASS), 0.5); disc(c, 0, 0, 3, css(W));
      box(c, -9, 0, 8, 6, css(DGREY)); cells(c, -24, 14, 9); pad(c, -42, 4, o); flag(c, o, -15, 11);
    } },
    war5: { wide: 0.28, paint: function (c, o, d, w) {
      hull(c, 9.4, 7, 30, css(d ? mix(LGREY, o.m, 0.68) : o.m), OUT, w); if (!d) { disc(c, -2, 0, 6, css(W)); return; }
      hull(c, 7.6, 5.6, 30, css(mix(DECK, o.m, 0.26))); box(c, 14, 0, 14, 11, css(LGREY)); box(c, 20, 0, 2, 9, css(GLASS), 0.5);
      disc(c, -8, 0, 7, css(hex('#c3ccd3'))); disc(c, -9, -1.6, 4.4, css(W)); disc(c, -26, 0, 4.4, css(hex('#c3ccd3'))); disc(c, -26.6, -1, 2.6, css(W)); box(c, 3, 0, 5, 5, css(DGREY)); pad(c, -42, 4, o); flag(c, o, 27, 9);
    } }
  };
  const BOXES = ['#a8553a', '#3d6f9c', '#8f3f3a', '#4d7f58', '#b8973c', '#7a838c'].map(hex);
  function ship40(c, o, d, w, h, rows) {
    hull(c, h, h * 0.75, 18, css(d ? mix(hex('#38424c'), o.m, 0.6) : o.m), OUT, w); if (!d) { box(c, -38, 0, 10, h * 1.4, css(W)); return; }
    hull(c, h * 0.86, h * 0.62, 18, css(hex('#6a4a42')));
    const nx = rows + 3, x0 = -26, x1 = 30, bw = (x1 - x0) / nx, ny = 4, bh = h * 1.62 / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = BOXES[(i * 7 + j * 5 + (i * j) % 3) % 6]; const x = x0 + (i + 0.5) * bw, y = (j - ny / 2 + 0.5) * bh; box(c, x, y, bw * 0.9, bh * 0.9, css(q), 0.3); box(c, x, y - bh * 0.25, bw * 0.9, bh * 0.22, css(mix(q, W, 0.22)), 0); }
    box(c, -34, 0, 8, h * 1.6, css(hex('#eef1f2'))); box(c, -30.8, 0, 1.6, h * 1.6, css(GLASS), 0.3); box(c, -42, 0, 6, 6, css(o.m)); box(c, 36, 0, 3, h, css(o.m), 0.6);
  }
  function cells(c, x, w, h) { box(c, x, 0, w, h, css(DGREY), 0.6); c.fillStyle = css(LGREY); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) c.fillRect(x - w / 2 + (i + 0.2) * w / 4, -h / 2 + (j + 0.2) * h / 3, w / 4 * 0.6, h / 3 * 0.6); }
  function pad(c, x, r) { c.strokeStyle = 'rgba(240,240,235,.9)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, 0, r, 0, TAU); c.moveTo(x - 1.4, -1.6); c.lineTo(x + 1.4, -1.6); c.moveTo(x, -1.6); c.lineTo(x, 1.6); c.stroke(); }
  function flag(c, o, x, h) { box(c, x, 0, 3.4, h, css(o.m), 0); }
  // ---------------------------------------------------------------- the pictures kept
  const SIZES = [16, 24, 32, 48, 64, 96, 128, 192, 256], KEEP = new Map();
  let made = 0;
  // the picture of `kind` for a length of `px` device pixels in the owner's colour: { cv, L: its length in canvas pixels }
  ART.loco = { wide: 0.62, paint: function (c, o) {
    box(c, 0, 0, 100, 46, css(mix(o.m, K, 0.45)), 9); box(c, 0, 0, 96, 40, css(o.m), 8);
    box(c, -14, 0, 62, 26, css(hex('#aab2b8')), 3); box(c, -14, -5, 62, 9, css(hex('#d3d9dd')), 3); for (const x of [-34, -20, -6]) { box(c, x, 0, 8, 18, css(hex('#4d565e')), 2); disc(c, x, 0, 3, css(hex('#8a949b'))); }
    poly(c, [26, -17, 42, -14, 45, 0, 42, 14, 26, 17], css(GLASS)); poly(c, [28, -14, 40, -12, 42, -3, 28, -3], 'rgba(255,255,255,.4)'); box(c, 21, 0, 5, 40, css(o.l), 0); disc(c, 46, -12, 3, '#fff3c0'); disc(c, 46, 12, 3, '#fff3c0');
  } };
  for (let q = 0; q < 4; q++) ART['wagon' + q] = { wide: 0.7, paint: function (c, o) {
    box(c, 0, 0, 100, 48, css(hex('#2e363e')), 4); box(c, 0, 0, 94, 40, css(hex('#5a646c')), 2); for (let i = -40; i < 45; i += 11) box(c, i, 0, 2, 40, css(hex('#434c54')), 0);
    for (let i = 0; i < q; i++) { const x = -30 + i * 30, b = i === 1 ? mix(o.m, W, 0.12) : BOXES[(i * 3 + 1) % 6]; box(c, x, 0, 28, 40, css(mix(b, K, 0.4)), 2); box(c, x, -1, 26, 36, css(b), 1); for (let r = -10; r < 12; r += 4) box(c, x + r, -1, 1.2, 36, 'rgba(255,255,255,.2)', 0); }
  } };
  R.car = function (ctx, p, k, cargo, x, y, len, a, dpr) {
    ctx.imageSmoothingEnabled = true; const e = pic(k ? 'wagon' + cargo : 'loco', p, len * dpr), al = ctx.globalAlpha;
    ctx.globalAlpha = al * 0.3; put(ctx, shadowOf(e), len / e.L, x + len * 0.09, y + len * 0.1, a, dpr); ctx.globalAlpha = al; put(ctx, e.cv, len / e.L, x, y, a, dpr);
  };
  // A track as strokes along its line (ctx in art pixels): ballast, sleepers, two rails; from afar one matt line.
  R.track = function (ctx, geo, K, p, lv, w) {
    const xs = geo.xs, ys = geo.ys, o = own(p); ctx.beginPath();
    for (let i = 0; i < xs.length; i++) ctx[i ? 'lineTo' : 'moveTo']((xs[i] + 0.5) * K, (ys[i] + 0.5) * K);
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    const st = function (col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); };
    if (lv) { st('rgba(16,22,28,.35)', 2.6 * w); st(css(mix(o.m, W, 0.3)), 1.3 * w); return; }
    st('rgba(12,16,20,.25)', 6); st('#7d776c', 5); ctx.setLineDash([0.9, 1.1]); st('#4b4038', 3.9); ctx.setLineDash([]);
    ctx.globalCompositeOperation = 'source-over';
    // two rails: the line set off to both sides (a miter at the bends)
    for (const s of [-1.15, 1.15]) {
      ctx.beginPath();
      for (let i = 0; i < xs.length; i++) {
        const a = Math.max(0, i - 1), b = Math.min(xs.length - 1, i + 1); let ax = xs[i] - xs[a], ay = ys[i] - ys[a], bx = xs[b] - xs[i], by = ys[b] - ys[i], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
        if (!la) { ax = bx; ay = by; la = lb; } if (!lb) { bx = ax; by = ay; lb = la; } if (!la) continue;
        ax /= la; ay /= la; bx /= lb; by /= lb; let nx = -(ay + by), ny = ax + bx; const q = nx * nx + ny * ny, m = q > 0.4 ? 2 * s / q : s; if (q <= 0.4) { nx = -ay; ny = ax; }
        ctx[i ? 'lineTo' : 'moveTo']((xs[i] + 0.5) * K + nx * m, (ys[i] + 0.5) * K + ny * m);
      }
      st('#c9cfd3', 0.55);
    }
  };
  // The station where a track ends (E: endsOf in src/06_view.js; ctx in art pixels): t along the track from its
  // end, d across. A town: platforms on both sides, a long roof, a hall from level 5. A port or a factory:
  // a freight terminal, a paved yard with containers and a crane on rails across the track.
  R.station = function (ctx, E, kind, p, now, id) {
    if (!E.ux && !E.uy) return;
    const o = own(p), L = E.L, sd = E.ux ? -1 : 1, q = function (t, d, w, h, col, up) {   // a rectangle from (t, d), w along, h across, lifted up
      const x0 = E.x + 0.5 + E.ux * t + E.nx * d * sd, y0 = E.y + 0.5 + E.uy * t + E.ny * d * sd, x1 = E.x + 0.5 + E.ux * (t + w) + E.nx * (d + h) * sd, y1 = E.y + 0.5 + E.uy * (t + w) + E.ny * (d + h) * sd;
      ctx.fillStyle = typeof col === 'string' ? col : css(col); ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1) - (up || 0), Math.abs(x1 - x0), Math.abs(y1 - y0));
    };
    if (kind === 'city') {
      q(-3, -7, L + 4, 14, CONC2); q(-2.4, -6.4, L + 2.8, 12.8, CONC);
      q(-2, -2.6, L + 2.4, 5.2, '#7d776c'); q(0, 2.8, L, 3.4, '#c4c8c6'); q(0, -6.2, L, 3.4, '#c4c8c6'); q(0, 2.8, L, 0.4, '#f1e7b8'); q(0, -3.2, L, 0.4, '#f1e7b8');
    } else {
      q(-4, -9, L + 5, 18, CONC2); q(-3.4, -8.4, L + 3.8, 16.8, CONC); q(-3, -2.7, L + 3.4, 5.4, '#7d776c'); q(0, 3.2, L, 0.5, '#d8b23a'); q(0, -3.7, L, 0.5, '#d8b23a');
      for (let i = 0; i * 4.6 + 4 < L; i++) for (const s of [0, 1]) if (rnd(id, i * 2 + s) > 0.25) { const b = BOXES[(i * 5 + s * 2 + id) % 6], d = s ? 4.6 : -7; q(1 + i * 4.6 + 0.5, d, 4, 2.4, 'rgba(8,12,18,.3)', -0.7); q(1 + i * 4.6, d, 4, 2.4, mix(b, K, 0.35)); q(1 + i * 4.6, d, 4, 2.4, b, 1.1); }
    }
    q(-1.4, -2, 1.2, 4, '#9c3a34'); q(-1.4, -2, 0.5, 4, '#e9e4d8');
  };
  // what stands above the trains: the roof over the platform, the travelling crane
  R.stationTop = function (ctx, E, kind, p, now, id) {
    if (!E.ux && !E.uy) return;
    const o = own(p), L = E.L, sd = E.ux ? -1 : 1, q = function (t, d, w, h, col, up) {
      const x0 = E.x + 0.5 + E.ux * t + E.nx * d * sd, y0 = E.y + 0.5 + E.uy * t + E.ny * d * sd, x1 = E.x + 0.5 + E.ux * (t + w) + E.nx * (d + h) * sd, y1 = E.y + 0.5 + E.uy * (t + w) + E.ny * (d + h) * sd;
      ctx.fillStyle = typeof col === 'string' ? col : css(col); ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1) - (up || 0), Math.abs(x1 - x0), Math.abs(y1 - y0));
    };
    if (kind === 'city') {
      const a = 1.5, w = L - 3;
      for (const d of [3.4, -6]) { q(a + 0.6, d, w, 2.7, 'rgba(8,12,18,.28)', -1.2); q(a, d, w, 2.7, mix(o.m, K, 0.3), 1.2); q(a, d, w, 2.7, mix(o.m, W, 0.18), 2); for (let t = a + 2; t < a + w - 1; t += 3) q(t, d + 0.3, 0.3, 2.1, 'rgba(10,15,22,.3)', 2); }
      if (E.lvl >= 5) { const h = E.lvl >= 13 ? 12 : 8, t0 = (L - h) / 2; for (let t = t0; t < t0 + h; t += 1.5) { q(t, -6.4, 1.3, 12.8, t - t0 < h / 2 ? 'rgba(190,220,235,.62)' : 'rgba(150,185,205,.62)', 3); } q(t0, -6.4, 0.5, 12.8, '#59636b', 3); q(t0 + h - 0.4, -6.4, 0.5, 12.8, '#59636b', 3); }
    } else {
      const w = (Math.sin(now / 4200 + id) * 0.5 + 0.5) * (L - 7) + 2.5, k = Math.sin(now / 1500 + id * 2) * 5;
      q(w + 1, -8, 2.6, 16.4, 'rgba(8,12,18,.25)', -2); for (const d of [-8, 7.2]) q(w - 0.6, d, 3.8, 0.9, mix(o.m, K, 0.45), 0); for (const t of [w, w + 1.8]) q(t, -8.2, 0.8, 16.4, mix(o.m, W, 0.15), 4); q(w - 0.2, k - 1, 3, 2, '#eef1f2', 4.4);
    }
  };
  function pic(kind, p, px) {
    let s = 0;
    while (s < SIZES.length - 1 && SIZES[s] < px * 0.95) s++;
    const key = kind + s + (p ? ':' + p.id + ':' + p.r + ',' + p.g + ',' + p.b : '');
    let e = KEEP.get(key);
    if (e) return e;
    if (KEEP.size > 1200) KEEP.clear();
    const A = ART[kind], L = SIZES[s], m = 3, w = Math.ceil(L * 1.12) + 2 * m, h = Math.ceil(L * A.wide) + 2 * m + 4;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    c.translate(w / 2, h / 2); c.scale(L / 100, L / 100); c.lineJoin = 'round';
    const o = own(p); if (L <= 16) o.m = mix(o.m, W, 0.14);
    A.paint(c, o, L <= 16 ? 0 : L >= 64 ? 2 : 1, 100 / L * (L <= 16 ? 0.8 : 1));
    e = { cv: cv, L: L, sh: null }; KEEP.set(key, e); made++;
    return e;
  }
  function shadowOf(e) {
    if (e.sh) return e.sh;
    const cv = document.createElement('canvas'); cv.width = e.cv.width; cv.height = e.cv.height;
    const c = cv.getContext('2d'); c.drawImage(e.cv, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#050a10'; c.fillRect(0, 0, cv.width, cv.height);
    return (e.sh = cv);
  }
  R.stats = function () { return { made: made, kept: KEEP.size }; };
  R.pic = pic; R.ART = ART;
  // one picture at (x, y) (CSS pixels), len long, turned by a, on a context scaled by dpr
  R.roll = 1;   // (a plane on its side in a turn: so much of its span is seen)
  let SQ = 1;   // a picture shortened along its axis (R.weapon)
  function put(ctx, img, scale, x, y, a, dpr) {
    const c = Math.cos(a) * scale * dpr, s = Math.sin(a) * scale * dpr;
    ctx.setTransform(c * SQ, s * SQ, -s * R.roll, c * R.roll, x * dpr, y * dpr);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // 25.12.2026: with «Rework» (src/06p_rework.js) ships and planes are pixel pictures from above, turned when they
  // are made: skin puts one (sh 1: its shadow on the water, 2: a shadow apart) and says whether it had one
  function show(ctx, kind, p, x, y, len, a, dpr, sh) {
    if (R.skin && R.skin(ctx, kind, p, x, y, len, a, dpr, sh || 0)) return;
    if (/^(fighter|bomber|stealth)\d$/.test(kind)) kind = kind.slice(0, -1);   // (no time left in this frame to paint the model: the common picture for a moment)
    if (!ART[kind]) kind = 'recon';   // (an A-10: only the picture from above has it)
    const e = pic(kind, p, len * dpr); put(ctx, sh ? shadowOf(e) : e.cv, len / e.L, x, y, a, dpr);
  }
  function stamp(ctx, kind, p, x, y, len, a, dpr) { show(ctx, kind, p, x, y, len, a, dpr); }
  R.stamp = function (ctx, kind, p, x, y, len, a, dpr) { ctx.imageSmoothingEnabled = true; return stamp(ctx, kind, p, x, y, len, a, dpr); };
  // ---------------------------------------------------------------- smoke, fire, glow, foam: soft pictures, made once
  const rnd = function (s, i) { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  const SOFT = {};
  function cloud(name, seed, light, dark) {   // a billow: many soft balls, lit from the upper left
    const S = 96, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const a = rnd(seed, i) * TAU, d = Math.sqrt(rnd(seed, i + 40)) * 25, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, r = 10 + rnd(seed, i + 80) * 11, t = within(0.5 + (x + y - S) / 70 + (rnd(seed, i + 9) - 0.5) * 0.3, 0, 1), q = mix(light, dark, t);
      const g = c.createRadialGradient(x - r * 0.25, y - r * 0.25, 0, x, y, r); g.addColorStop(0, css(q, 0.55)); g.addColorStop(0.55, css(q, 0.34)); g.addColorStop(1, css(q, 0));
      c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    SOFT[name] = cv;
  }
  function glow(name, stops) {
    const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    for (const [t, q, a] of stops) g.addColorStop(t, css(q, a)); c.fillStyle = g; c.fillRect(0, 0, S, S); SOFT[name] = cv;
  }
  function soften() {
    if (SOFT.glow) return;
    for (let i = 0; i < 3; i++) {
      cloud('white' + i, 3 + i, hex('#ffffff'), hex('#b9c2ca')); cloud('grey' + i, 13 + i, hex('#a8a6a3'), hex('#4b4a4c')); cloud('dark' + i, 23 + i, hex('#6b6764'), hex('#1f1f22'));
      cloud('dust' + i, 33 + i, hex('#c7b195'), hex('#6d5a47')); cloud('fire' + i, 43 + i, hex('#ffd98a'), hex('#c4481a')); cloud('ash' + i, 53 + i, hex('#d8c3ae'), hex('#5b4a43'));
    }
    glow('glow', [[0, hex('#fff6dc'), 0.95], [0.18, hex('#ffd890'), 0.7], [0.5, hex('#ff9a3c'), 0.22], [1, hex('#ff7a20'), 0]]);
    glow('flash', [[0, W, 1], [0.35, hex('#fffbef'), 0.85], [0.7, hex('#ffeec4'), 0.3], [1, hex('#ffdf9c'), 0]]);
    glow('foam', [[0, W, 0.5], [0.45, W, 0.3], [0.7, hex('#dff1f7'), 0.38], [0.86, W, 0.18], [1, W, 0]]);
    // the exhaust: a white-hot core running out into orange
    let cv = document.createElement('canvas'); cv.width = 96; cv.height = 32; let c = cv.getContext('2d');
    for (const [w, a, q] of [[15, 0.35, '#ff8a2a'], [10, 0.7, '#ffb84e'], [5, 1, '#fff6d8']]) { c.beginPath(); c.moveTo(94, 16 - w * 0.55); c.quadraticCurveTo(94 - w * 3, 16 - w, 94 - w * 5.8, 16); c.quadraticCurveTo(94 - w * 3, 16 + w, 94, 16 + w * 0.55); c.closePath(); c.fillStyle = css(hex(q), a); c.fill(); }
    SOFT.flame = cv;
  }
  function soft(ctx, name, x, y, r, al) {
    if (al <= 0.01 || r <= 0.2) return;
    if (!SOFT.glow) soften();   // (26.12.2026: an A-10 before the first blast found nothing here, and the frame broke off)
    ctx.globalAlpha = al > 1 ? 1 : al; ctx.drawImage(SOFT[name], x - r, y - r, 2 * r, 2 * r);
  }
  // ---------------------------------------------------------------- ships
  // lengths in tiles of OpenFront's map, and the least in screen pixels (far out: small and plain)
  // (25.12.2026: in proportion as the real ones, evened a little so that a boat is still seen: a carrier 333 m, a
  // battleship 270, a cruiser 173, a submarine 170, a destroyer 155, a radar ship 163, merchants 110, 190 and 300)
  const LEN = { boat: 1.7, trade0: 2.6, trade1: 3.5, trade2: 4.7, war0: 3.3, war1: 5.1, war2: 3.4, war3: 6, war4: 3.6, war5: 3.4 };
  const MIN = { boat: 9, trade0: 7, trade1: 8, trade2: 9.5, war0: 16, war1: 22, war2: 15, war3: 26, war4: 17, war5: 16 };   // (as long as the signs, src/06p_rework.js)
  // «Rework», 2.1.2027 (Lenno: «merchants too large, the map looks so full»): boats and merchants a third smaller, tankers a little
  // and all ships a little
  const SMALL = R.SMALL = { boat: 0.6, trade0: 0.56, trade1: 0.6, trade2: 0.72, war0: 0.8, war1: 0.8, war2: 0.8, war3: 0.8, war4: 0.8, war5: 0.8 };
  R.len = function (kind, zz) { return Math.max(MIN[kind] || 12, (LEN[kind] || 3) * zz) * (G.Rework && G.Rework.on && SMALL[kind] || 1); };
  R.kind = function (u) { return u.type === UT.WARSHIP ? 'war' + (u.cls || 0) : u.type === UT.TRADE ? 'trade' + (u.kind || 0) : 'boat'; };
  // The wake (25.12.2026, Lenno: «the steam behind them is a bit annoying»): no foam any more, only a calm light
  // streak behind the stern and the two thin waves of the bow, on the way the ship has come, fading out
  const WK = { x: 0, y: 0 };
  function wake(ctx, g, u, x, y, a, L, zz, al) {
    if (al < 0.04 || !G.Fahrt) return;
    const z = zz / (g.S || 1), n = 9, l0 = -0.3 * L, l1 = Math.min(1.7 * L, G.Fahrt.reach(u) * z), b = L * 0.075, g0 = ctx.globalAlpha; let px = 0, py = 0, qx = 0, qy = 0;
    if (l1 < 0.5 * L) return;
    // turning on the spot or just put about: the water it came through no longer lies astern, no wake then
    if (G.Fahrt.behind(u, 0.55 * L / z, WK)) al *= 1 - within((Math.hypot((WK.x - u.vx) * z + Math.cos(a) * 0.55 * L, (WK.y - u.vy) * z + Math.sin(a) * 0.55 * L) / L - 0.12) / 0.2, 0, 1);
    if (al < 0.04) return; ctx.lineCap = 'butt'; ctx.strokeStyle = '#e4f3f8';
    for (let i = 0; i <= n; i++) {
      const d = l0 + (l1 - l0) * i / n; let X = x - Math.cos(a) * d, Y = y - Math.sin(a) * d;
      if (d > 0.3 * L) { if (!G.Fahrt.behind(u, d / z, WK)) break; const w = within((d / L - 0.3) / 0.3, 0, 1); X += (x + (WK.x - u.vx) * z - X) * w; Y += (y + (WK.y - u.vy) * z - Y) * w; }
      if (i) {
        const dx = px - X, dy = py - Y, q = Math.hypot(dx, dy) || 1, o = b * (0.7 + 1.2 * (d / L + 0.3)), nx = -dy / q * o, ny = dx / q * o, f = 1 - i / (n + 1);
        if (i > 1) { ctx.globalAlpha = 0.34 * al * f * f; ctx.lineWidth = Math.max(0.7, L * 0.016); ctx.beginPath(); ctx.moveTo(px + qx, py + qy); ctx.lineTo(X + nx, Y + ny); ctx.moveTo(px - qx, py - qy); ctx.lineTo(X - nx, Y - ny); ctx.stroke(); }
        if (d > 0.42 * L) { ctx.globalAlpha = 0.22 * al * f * Math.min(1, (1 - i / n) * 3 + 0.08); ctx.lineWidth = b * (1 + 0.5 * d / L); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(X, Y); ctx.stroke(); }
        qx = nx; qy = ny;
      }
      px = X; py = Y;
    }
    ctx.globalAlpha = g0;
  }
  const SURF = new WeakMap();   // a submarine: how far it has come up (0 dived, 1 at the surface) and when that was worked out
  // a ship at (x, y) heading a; h: the player at the screen
  R.dim = 1;
  R.ship = function (ctx, g, u, x, y, a, zz, dpr, now) {
    soften();
    const kind = R.kind(u), L = R.len(kind, zz), near = L > 26, run = !!(u.path && u.pi < u.path.length - 1);
    ctx.imageSmoothingEnabled = true;
    let up = 1; const D = R.dim;   // (fading in or out at its quay)
    if (kind === 'war2') {
      const want = u.shown > g.ticks || u.repair || !run || (g.eco && G.Rework.firing && G.Rework.firing(u)) ? 1 : 0; let s = SURF.get(u);
      if (!s) { s = { v: want, t: now }; SURF.set(u, s); }
      const dt = within(now - s.t, 0, 100); s.t = now; s.v = want > s.v ? Math.min(1, s.v + dt / 1000) : Math.max(0, s.v - dt / 2200); up = s.v;
      if (near && up > 0.02 && up < 0.98) { const q = Math.sin(Math.PI * up); soft(ctx, 'foam', x, y, L * (0.5 + 0.25 * up), 0.75 * q); for (let i = 0; i < 7; i++) soft(ctx, 'white' + i % 3, x + Math.cos(a) * L * (rnd(u.id, i) - 0.5) * 0.9 + (rnd(i, 3) - 0.5) * L * 0.16, y + Math.sin(a) * L * (rnd(u.id, i) - 0.5) * 0.9, L * 0.07 * (1 + rnd(i, now >> 7)), 0.5 * q); }
    }
    if (L > 13 && up > 0.1) wake(ctx, g, u, x, y, a, L, zz, (near ? 1 : 0.6) * D * up * (G.Fahrt ? G.Fahrt.speed(u) : run ? 1 : 0));
    const p = u.owner;
    if (up < 1) { if (g.eco && up > 0.3) { ctx.globalAlpha = 0.3 * D * (up - 0.3) / 0.7; show(ctx, kind, p, x + L * 0.025 + 0.6, y + L * 0.035 + 0.8, L, a, dpr, 1); } ctx.globalAlpha = D * 0.42 * (1 - up); show(ctx, kind, p, x, y, L, a, dpr, 2); ctx.globalAlpha = D * (0.3 + 0.7 * up); }
    else { ctx.globalAlpha = 0.3 * D; show(ctx, kind, p, x + L * 0.025 + 0.6, y + L * 0.035 + 0.8, L, a, dpr, 1); ctx.globalAlpha = D; }
    show(ctx, kind, p, x, y, L, a, dpr);
    ctx.globalAlpha = 1;
    // the jets waiting on the carrier's deck, as many as could start now
    if (kind === 'war3' && L > 34 && u.ready && !R.skin) {   // (with «Rework»: 06p_rework.js)
      let n = 1; for (let i = 0; i < u.ready.length; i++) if (u.ready[i] <= g.ticks) n += 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      for (let i = 0; i < n && i < 7; i++) { const dx = (-0.4 + i * 0.075 + (i > 2 ? 0.16 : 0)) * L, dy = 0.075 * L; stamp(ctx, 'fighter', u.owner, x + ca * dx - sa * dy, y + sa * dx + ca * dy, L * 0.1, a - 0.9, dpr); }
    }
    return L;
  };
  // ---------------------------------------------------------------- planes
  const PL = { len: {}, min: {}, art: {} };
  for (const [t, k, l, m] of [[UT.FIGHTER, 'fighter', 1.5, 10], [UT.BOMBER, 'bomber', 3.3, 17], [UT.STEALTH, 'stealth', 2, 11], [UT.RECON, 'recon', 1.5, 10], [UT.CARGO, 'cargo', 3.5, 15], [UT.CAS, 'cas', 1.7, 12]]) { PL.art[t] = k; PL.len[t] = l; PL.min[t] = m; }
  // «Rework» (1.1.2027, Lenno: «one plane looks huge, compare with reality»): each model at its true size beside the others, by
  // wing span: B-52 56 m, Tu-160 54, B-2 52, B-1B and B-21 about 43, B-47 35, F-117 13 (20 long)
  PL.by = {}; PL.by[UT.BOMBER] = [0.72, 1, 0.9, 1]; PL.by[UT.STEALTH] = [0.75, 0.86, 0.82];
  const sizeOf = function (type, mk) { const l = PL.by[type]; return l && mk && G.PIX_STYLE.rework ? l[Math.min(l.length, mk) - 1] : 1; };
  // the picture of a plane: with «Rework» each model has its own (u.mk, src/04e_stufen.js; the shapes in src/06n_oben.js)
  const look = function (type, mk) { const k = PL.art[type] || 'fighter', m = k + (mk || 1); return mk && R.skin && G.Oben && G.Oben.UNITS[m] ? m : k; };
  // u at (x, y) as fl says (G.Flug.plane); z: pixels per field
  R.plane = function (ctx, g, u, x, y, fl, zz, dpr, now, z) {
    soften();
    const kind = PL.art[u.type] || 'fighter', a = fl.a, up = fl.up, h = Math.min(up, fl.dn), left = fl.left / (g.S || 1);
    const L = Math.max(PL.min[u.type] || 10, (PL.len[u.type] || 3) * zz) * sizeOf(u.type, u.mk) * ((fl.deck ? R.DECK : R.LOW) + (R.HIGH - (fl.deck ? R.DECK : R.LOW)) * h), near = L > 24;
    const ca = Math.cos(a), sa = Math.sin(a);
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.3; show(ctx, look(u.type, u.mk), u.owner, x + L * (0.04 + 0.3 * h), y + L * (0.06 + 0.42 * h), L * (1 - 0.12 * h), a, dpr, 2);
    // thin vapour behind the engines, high up, along the way it came; a jet's burner at the start
    if (h > 0.7 && L > 13) {
      ctx.lineCap = 'round'; const tl = L * (kind === 'fighter' ? 1.6 : 2.4) / z, sp = kind === 'cargo' ? 0.24 : kind === 'bomber' ? 0.1 : 0.04, n = 6, b0 = 0.42 * L / z; let ax = 0, ay = 0, nx = 0, ny = 0;
      ctx.strokeStyle = '#f4f8fb';
      for (let i = 0; i <= n; i++) {
        const p = fl.at(b0 + tl * i / n), X = x + (p.x - fl.x) * z, Y = y + (p.y - fl.y) * z;
        if (i) { const d = Math.hypot(ax - X, ay - Y) || 1, mx = -(ay - Y) / d * sp * L, my = (ax - X) / d * sp * L; if (i === 1) { nx = mx; ny = my; } ctx.globalAlpha = 0.2 * (1 - i / (n + 1)) * (h - 0.7) / 0.3; ctx.lineWidth = Math.max(0.8, L * 0.022) * (1 + i * 0.4); ctx.beginPath(); for (const s of [1, -1]) { ctx.moveTo(ax + nx * s, ay + ny * s); ctx.lineTo(X + mx * s, Y + my * s); } ctx.stroke(); nx = mx; ny = my; }
        ax = X; ay = Y;
      }
      ctx.lineCap = 'butt';
    }
    if ((kind === 'fighter' || kind === 'bomber') && near && (up < 1 && u.leg !== 1 || kind === 'fighter' && u.leg === 0)) for (const s of kind === 'fighter' ? [0.028, -0.028] : [0.09, -0.09]) flame(ctx, x - ca * L * (kind === 'fighter' ? 0.47 : 0.27) - sa * s * L, y - sa * L * (kind === 'fighter' ? 0.47 : 0.27) + ca * s * L, a, L * 0.26, L * 0.05, now + s * 999, dpr);
    if (fl.dog) dogfight(ctx, fl, x, y, L, z, zz, dpr, now);
    ctx.globalAlpha = 1;
    if (fl.bank && Math.abs(fl.bank) > 0.06) {   // in a hard turn it lies on its side: narrower from above
      R.roll = 1 - 0.5 * fl.bank * fl.bank; show(ctx, look(u.type, u.mk), u.owner, x, y, L, a, dpr); R.roll = 1;
    } else show(ctx, look(u.type, u.mk), u.owner, x, y, L, a, dpr);
    // over the target the bays open: a stick of bombs (below)
    if ((kind === 'bomber' || kind === 'stealth' && G.PIX_STYLE.rework) && u.leg === 0) { const v = u.speed * 10, t = -fl.left / v; if (t > -2.5) { const o = { h: a, v: v, L: L, at: now, n: kind === 'bomber' ? u.split ? 4 : BN : u.pay || u.mk < 2 ? 1 : 2, fat: kind === 'stealth' && G.PIX_STYLE.rework && !u.pay ? 1 : 0,  lag: u.pay ? 0 : LAG }; if (DROP.size > 60) DROP.clear(); DROP.set(u.dx + ',' + u.dy, o); if (L > 15 && t < 0) R.bombs(ctx, x + (u.dx - fl.x) * z, y + (u.dy - fl.y) * z, o, z, t, g.R.clusterIn * z, 1, 1, zz); } }
    if (fl.shot) R.homing(ctx, u.owner, (fl.shot.x0 - fl.x) * z + x, (fl.shot.y0 - fl.y) * z + y, (fl.shot.x - fl.x) * z + x, (fl.shot.y - fl.y) * z + y, fl.shot.k, fl.shot.h, zz, dpr, now);
    // position lights
    if (near && ((now / 110) | 0) % 9 === 0) { ctx.globalAlpha = 0.9; disc(ctx, x - ca * L * 0.46, y - sa * L * 0.46, Math.max(0.8, L * 0.018), '#fff'); }
    ctx.globalAlpha = 1;
  };
  // What two fighters throw at each other (G.Flug, dogOf; 2.1.2027 flown anew): missiles on their own steered way, a trail of smoke
  // that stays where they were, flares that lead them astray, the gun once the winner sits behind. Everything is read from tables
  const TRAIL = new Float32Array(64);
  function dogfight(ctx, fl, x, y, L, z, zz, dpr, now) {
    if (zz < 1.4) return; const g = fl.dog, d = g.d, t = g.t, T = d.T, X = function (p) { return x + (p.x - fl.x) * z; }, Y = function (p) { return y + (p.y - fl.y) * z; }, g0 = ctx.globalAlpha, me = g.w ? d.win : d.los, o = me.owner;
    // vapour off the wing tips, the more the harder it turns, and a thin line in its owner's colour: one sees who is behind whom
    ctx.lineCap = 'butt'; for (const e of [0, 1, -1]) { let ax = 0, ay = 0; ctx.strokeStyle = e ? '#f4f8fb' : 'rgb(' + o.r + ',' + o.g + ',' + o.b + ')'; for (let i = 0; i <= 18; i++) { const tt = t - 0.04 - i * (e ? 0.05 : 0.085); if (tt < 0) break; const p = g.at(d, g.w, tt), hard = e ? within((Math.abs(p.r) - 0.45) / 0.6, 0, 1) : 1, w = e * 0.3 * L * (1 - 0.4 * Math.min(1, Math.abs(p.r) / 1.25)), px = X(p) - Math.sin(p.h) * w - Math.cos(p.h) * L * 0.2, py = Y(p) + Math.cos(p.h) * w - Math.sin(p.h) * L * 0.2; if (i && hard > 0) { ctx.globalAlpha = (e ? 0.6 * hard : 0.5) * (1 - i / 19); ctx.lineWidth = e ? Math.max(0.7, L * 0.028) * (1 + i * 0.07) : Math.max(1, L * 0.06); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(px, py); ctx.stroke(); } ax = px; ay = py; } }
    const hurt = T - 0.62;   // (from here the rounds of the gun strike)
    if (!g.w && d.gun && t > hurt) for (let i = 0; i < 16; i++) { const a = i * 0.06, tt = t - a; if (tt < hurt) break; const p = g.at(d, 0, tt); soft(ctx, (i % 2 ? 'dark' : 'ash') + i % 3, X(p), Y(p) - a * L * 0.1, L * (0.1 + 0.22 * a), 0.8 * (1 - i / 16)); }
    for (let n = 0; n < d.shots.length; n++) {
      const m = d.shots[n];
      if (m.by !== g.w) {   // flares of the one it is for
        if (!m.hit || zz > 3) for (let i = 0; i < (m.hit ? 3 : 6); i++) {
          const a = t - m.tf - i * 0.13, life = 1.7; if (a <= 0 || a >= life) continue; const q = a / life, e = G.Flug.flareAt(d, m, i, a), px = X(e), py = Y(e), r = Math.max(1.5, L * 0.055) * (1 - 0.5 * q), f = G.Flug.flareAt(d, m, i, Math.max(0, a - 0.35)), fx = X(f), fy = Y(f);
          ctx.globalAlpha = 0.5 * (1 - q); ctx.strokeStyle = '#e8ecf0'; ctx.lineWidth = r * 1.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(px, py); ctx.stroke(); soft(ctx, 'glow', px, py, r * 4.2 * (0.85 + 0.15 * Math.sin(now / 30 + i * 2)), 0.95 * (1 - q * q)); ctx.globalAlpha = 1 - q * q; disc(ctx, px, py, r, '#fffbe6');
        }
        continue;
      }
      if (t < m.t0 || t > m.t1 + 0.5) continue;
      const k = m.k || 1, at = function (q) { const f = within((q - m.t0) / k / 0.05, 0, m.n - 1), i = Math.min(m.n - 2, Math.floor(f)), r = f - i; HM.x = m.P[2 * i] + (m.P[2 * i + 2] - m.P[2 * i]) * r; HM.y = m.P[2 * i + 1] + (m.P[2 * i + 3] - m.P[2 * i + 1]) * r; return HM; };
      if (m.n < 2) continue; const te = Math.min(t, m.t1), len = Math.min(0.6, te - m.t0), N = 18, gone = Math.max(0, t - m.t1), l = Math.max(5, 0.62 * zz);
      if (len > 0.04) { for (let i = 0; i < N; i++) { const p = at(te - len * (1 - i / (N - 1))); TRAIL[2 * i] = X(p); TRAIL[2 * i + 1] = Y(p); } ctx.globalAlpha = Math.max(0, 1 - gone / 0.45); R.ribbon(ctx, TRAIL, N, l * 0.3, l * 0.1, 0.75); }
      if (gone) { if (!m.hit && gone < 0.5) { const p = at(m.t1); ctx.globalAlpha = 1; blast(ctx, X(p), Y(p), within(L * 0.24, 2.5, 18), gone / 0.5, d.seed + n, L > 20 ? 5 : 0, false); } continue; }
      at(t); const px = X(HM), py = Y(HM); at(t + 0.04); const bx = HM.x, by = HM.y; at(t - 0.04); const h = Math.atan2(by - HM.y, bx - HM.x), on = Math.min(1, (t - m.t0) / 0.12);
      ctx.globalAlpha = 1; soft(ctx, 'glow', px - Math.cos(h) * l * 0.5, py - Math.sin(h) * l * 0.5, l * 0.8 * on, 0.7); flame(ctx, px - Math.cos(h) * l * 0.45, py - Math.sin(h) * l * 0.45, h, l * 1.1 * on, l * 0.15, now, dpr); ctx.globalAlpha = 1; show(ctx, 'samm', o, px, py, l, h, dpr);
    }
    if (!g.w) { ctx.globalAlpha = g0; return; }
    const foe = g.at(d, 0, t), fx = X(foe), fy = Y(foe), c = Math.cos(fl.a), s = Math.sin(fl.a);
    // the gun (1.1.2027, clean): each round leaves the nose where that was, and flies straight to where the other one is when it gets
    // there. A burst that does not hit goes past beside him. Nothing is fired unless he is ahead of the nose and near
    for (const tb of d.gun ? [T - 2.3, T - 0.84] : [T - 3.1]) {
      const a = t - tb, hit = d.gun && tb > T - 1, F = 0.22, N = hit ? 15 : 9, gap = 0.045; if (a <= 0 || a > N * gap + F + 0.3) continue;
      const p0 = g.at(d, 1, tb), e0 = g.at(d, 0, tb + F), off = Math.atan2(e0.y - p0.y, e0.x - p0.x) - p0.h; if (Math.cos(off) < (hit ? 0.5 : 0.92) || Math.hypot(e0.x - p0.x, e0.y - p0.y) > 13 * d.S) continue;
      if (a < N * gap) { ctx.globalAlpha = 1; soft(ctx, 'glow', x + c * L * 0.52, y + s * L * 0.52, L * 0.22, 0.8); flame(ctx, x + c * L * 0.5, y + s * L * 0.5, fl.a + Math.PI, L * 0.26, L * 0.05, now, dpr); }
      ctx.globalAlpha = 0.95; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffe58a'; ctx.lineWidth = within(L * 0.035, 1, 2.6); ctx.beginPath(); const S0 = [];
      for (let i = 0; i < N; i++) {
        const t0 = tb + i * gap, q = (t - t0) / F; if (q <= 0 || q >= (hit ? 1.6 : 1.25)) continue;
        const m = g.at(d, 1, t0), e = g.at(d, 0, t0 + F), x0 = X(m) + Math.cos(m.h) * L * 0.45, y0 = Y(m) + Math.sin(m.h) * L * 0.45, D = Math.hypot(X(e) - x0, Y(e) - y0) || 1, o = (hit ? (rnd(i, d.seed) - 0.5) * 0.3 : 0.55 + 0.3 * rnd(i, d.seed)) * L, ex = X(e) - (Y(e) - y0) / D * o, ey = Y(e) + (X(e) - x0) / D * o;
        if (hit && q >= 1) { S0.push((q - 1) / 0.6, fx + ex - X(e), fy + ey - Y(e)); continue; }   // (its spark stays on him)
        const q0 = Math.max(0, q - Math.min(0.5, L * 0.5 / D)); ctx.moveTo(x0 + (ex - x0) * q0, y0 + (ey - y0) * q0); ctx.lineTo(x0 + (ex - x0) * q, y0 + (ey - y0) * q);
      }
      ctx.stroke(); ctx.lineCap = 'butt';
      for (let i = 0; i < S0.length; i += 3) { soft(ctx, 'glow', S0[i + 1], S0[i + 2], L * 0.14, 0.9 * (1 - S0[i])); ctx.globalAlpha = 1 - S0[i]; disc(ctx, S0[i + 1], S0[i + 2], Math.max(1, L * 0.045), '#ffd27a'); }
    }
    ctx.globalAlpha = g0;
  }
  // A bomber's stick of bombs (25.12.2026, Lenno: «the dropped ones cleaner»), t seconds from when the simulation
  // hits: each leaves the plane, falls along with it and gets smaller, its shadow runs in from the side and meets it
  // on the ground; there a small blast, one after the other along the flight. o: { h heading, v fields a second, L the plane }
  const DROP = new Map(), BN = 7, BF = 1.25, BD = 0.13, LAG = 0.25;
  R.stick = function (x, y, now) { const o = DROP.get(x + ',' + y); return o && now - o.at < 4000 ? o : null; };
  R.bombs = function (ctx, x, y, o, z, t, R0, al, seed, zz) {
    const c = Math.cos(o.h), s = Math.sin(o.h), sp = R0 * (o.fat ? 0.34 : 0.27), L = o.L, now = G.PIX_STYLE.rework, n = now ? o.n : BN, F = now ? 1.8 : BF;   // («Rework», 27.12.2026: let go earlier, larger, and they fall back behind the plane, so that one sees them come out of it)
    for (let i = 0; i < n; i++) {
      const hit = i * BD + (now ? o.lag : 0), sd = (i % 2 ? 1 : -1) * R0 * 0.05, l = (i - (n - 1) / 2) * sp, X = x + c * l - s * sd, Y = y + s * l + c * sd, q = (t - hit + F) / F;
      // a stealth bomber's one or two heavy bombs: each goes off like a good cruise missile, larger (1.1.2027)
      if (q >= 1 && o.fat) { R.impact(ctx, UT.CRUISE, false, X, Y, R0 * 0.55 * al, t - hit, seed + i); continue; }
      if (q >= 1) { const k = (t - hit) / 1.35; if (k < 1) blast(ctx, X, Y, within(R0 * 0.2, 2.4, 30) * al, k, seed + i, zz > 6 ? 5 : 0, false); continue; }
      if (q <= 0 || !L) continue;
      const pl = o.v * z * (hit - F), e = now ? q * (1.35 - 0.35 * q) : q * (1 - 0.15 * q * (1 - q)), bx = x + c * pl, by = y + s * pl, px = bx + (X - bx) * e, py = by + (Y - by) * e, h = 1 - q * q, b = Math.max(now ? 4 : 3, L * (o.fat ? 0.42 : now ? n < 7 ? 0.3 : 0.2 : 0.13)) * (0.72 + 0.28 * h), a = al * Math.min(1, q * 8);
      ctx.globalAlpha = 0.3 * a; bomb(ctx, px + L * 0.34 * h + 1, py + L * 0.48 * h + 1, c, s, b * 0.9, true, o.fat); ctx.globalAlpha = a; bomb(ctx, px, py, c, s, b, false, o.fat);
    }
    ctx.globalAlpha = 1;
  };
  function bomb(ctx, x, y, c, s, l, dark, fat) {
    const w = l * (fat ? 0.2 : 0.17), P = function (u, v) { ctx.lineTo(x + c * u * l - s * v * w, y + s * u * l + c * v * w); };
    ctx.fillStyle = dark ? '#10141c' : '#3d4636'; ctx.beginPath(); P(0.5, 0); P(0.3, 1); P(-0.15, 1); P(-0.36, 0.4); P(-0.5, 1.5); P(-0.5, -1.5); P(-0.36, -0.4); P(-0.15, -1); P(0.3, -1); ctx.closePath(); ctx.fill();
    if (dark || l < 5) return; ctx.fillStyle = '#7d8a68'; ctx.beginPath(); P(0.4, -0.3); P(0.28, -0.8); P(-0.15, -0.8); P(-0.15, -0.2); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e2b93b'; ctx.beginPath(); P(0.26, 1); P(0.18, 1); P(0.18, -1); P(0.26, -1); ctx.closePath(); ctx.fill();
  }
  // for one that has just landed: its length, and only its picture
  // 27.12.2026 (Lenno: «they get big and small far too fast»): a plane high up is only a quarter larger than on the ground
  R.LOW = 0.72; R.HIGH = 0.92; R.DECK = 0.3;   // (DECK: on a carrier, true to its size there; it grows as it climbs)
  R.planeLen = function (type, zz, mk) { return Math.max(PL.min[type] || 10, (PL.len[type] || 3) * zz) * sizeOf(type, mk); };
  R.planeAt = function (ctx, u, x, y, L, a, dpr) { show(ctx, look(u.type, u.mk), u.owner, x, y, L, a, dpr); };
  // A plane shot down (26.12.2026): hit, it burns, rolls over to one side and goes down in a bend, smaller and slower
  // the lower it is, a black trail behind it, and breaks up on the ground. o: { x, y, a, L } as last shown, p its owner,
  // t seconds since the shot, o.v its speed (fields a second), z pixels a field, zz pixels an OpenFront field
  const FALL = 2.3, HIT = 0.08;   // (HIT: the rockets' way to it, until then it flies on)
  R.wreck = function (ctx, type, p, o, t, z, ox, oy, zz, dpr, seed) {
    soften(); ctx.imageSmoothingEnabled = true;
    const kind = look(type, o.mk), L = R.planeLen(type, zz, o.mk) * R.HIGH, side = rnd(seed, 3) < 0.5 ? -1 : 1, v = o.v * 0.85;
    if (t < HIT) { const x = (o.x + Math.cos(o.a) * o.v * t + 0.5) * z + ox, y = (o.y + Math.sin(o.a) * o.v * t + 0.5) * z + oy; ctx.globalAlpha = 0.3; show(ctx, kind, p, x + L * 0.34, y + L * 0.48, L * 0.88, o.a, dpr, 2); ctx.globalAlpha = 1; show(ctx, kind, p, x, y, L, o.a, dpr); return; }
    t -= HIT; o = { x: o.x + Math.cos(o.a) * o.v * HIT, y: o.y + Math.sin(o.a) * o.v * HIT, a: o.a };
    const way = function (q) { const u = q * FALL, f = u - u * u / (2 * FALL) * 0.75, b = side * 0.9 * q * q; return { x: (o.x + Math.cos(o.a + b * 0.5) * v * f + 0.5) * z + ox, y: (o.y + Math.sin(o.a + b * 0.5) * v * f + 0.5) * z + oy, a: o.a + b + side * 1.1 * q * q * q }; };
    const k = Math.min(1, t / FALL), gone = Math.max(0, t - FALL), n = L > 14 ? 44 : 14;
    for (let i = 0; i < n; i++) {   // its smoke: where it was, spreading and thinning
      const q = (i + 0.5) / n; if (q > k) break; const w = way(q), age = t - q * FALL, al = 0.6 * within(1 - age / 2.4, 0, 1) * Math.min(1, age * 6); if (al <= 0.01) continue;
      soft(ctx, 'dark' + i % 3, w.x + age * L * 0.1 + (rnd(seed, i) - 0.5) * L * 0.09, w.y - age * L * 0.14, L * (0.12 + 0.17 * age), al * 0.8);
    }
    const e = way(k), low = 1 - 0.42 * k * k, l = L * low;
    if (!gone) {
      const h = 1 - k * k; ctx.globalAlpha = 0.3; show(ctx, kind, p, e.x + L * (0.04 + 0.3 * h), e.y + L * (0.06 + 0.42 * h), l * 0.9, e.a, dpr, 2);
      ctx.globalAlpha = 1; show(ctx, kind, p, e.x, e.y, l, e.a, dpr);
      const c = Math.cos(e.a), s = Math.sin(e.a), f = 0.8 + 0.2 * Math.sin(t * 41); soft(ctx, 'fire0', e.x - s * l * 0.16 * side, e.y + c * l * 0.16 * side, l * 0.2 * f, 0.95); soft(ctx, 'fire1', e.x - c * l * 0.2, e.y - s * l * 0.2, l * 0.15 * f, 0.8); soft(ctx, 'glow', e.x, e.y, l * 0.5, 0.35 * f);
      if (t < 0.7) blast(ctx, e.x, e.y, within(L * 0.34, 3, 30), t / 0.7, seed, L > 20 ? 7 : 0, false);
    } else if (gone < 1.3) blast(ctx, e.x, e.y, within(L * 0.42, 4, 42), gone / 1.3, seed + 5, L > 20 ? 10 : 0, false);
    ctx.globalAlpha = 1;
  };
  R.FALL = FALL + HIT + 1.3; R.HIT = HIT;
  function flame(ctx, x, y, a, l, w, now, dpr) {
    const f = 0.82 + 0.18 * Math.sin(now * 0.061) + 0.1 * Math.sin(now * 0.173), c = Math.cos(a), s = Math.sin(a), kx = l * f / 94 * dpr, ky = w * 2 / 32 * dpr;
    ctx.globalAlpha = 1; ctx.setTransform(c * kx, s * kx, -s * ky, c * ky, x * dpr, y * dpr); ctx.drawImage(SOFT.flame, -94, -16); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------------------------------------------------------------- buildings (all but towns and factories, which
  // grow together with the landscape's streets and tracks, src/06d_pixart.js): seen from above at a slant as the
  // towns, a roof and below it the wall towards the viewer, a shadow to the lower right. 100 = the plate's width.
  const WALL = hex('#8f979e'), ROOF = hex('#c3c9ce'), CONC = hex('#a3a7a6'), CONC2 = hex('#8b908f'), ASPH = hex('#464c52'), STEEL = hex('#6e7780'), OLIVE = hex('#6c7455');
  function blk(c, x, y, w, d, h, roof, wall, r) {   // the ground w × d with its upper left corner at (x, y), h high
    poly(c, [x + w, y - h * 0.2, x + w + h * 0.7, y + h * 0.5, x + w + h * 0.7, y + d + h * 0.4, x + h * 0.6, y + d + h * 0.4, x, y + d], 'rgba(8,12,18,.28)');
    c.fillStyle = css(wall || mix(roof, K, 0.35)); c.fillRect(x, y + d - h, w, h);
    c.beginPath(); c.roundRect(x, y - h, w, d, r || 0); const g = c.createLinearGradient(x, y - h, x + w, y - h + d); g.addColorStop(0, css(mix(roof, W, 0.16))); g.addColorStop(1, css(roof)); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(10,15,22,.5)'; c.lineWidth = 0.5; c.strokeRect(x, y - h, w, d + h - h);
  }
  function rows(c, x, y, w, h, n, col) { c.fillStyle = col; for (let i = 0; i < n; i++) c.fillRect(x + (i + 0.25) * w / n, y, w / n * 0.5, h); }
  function cyl(c, x, y, r, h, roof) { c.beginPath(); c.ellipse(x + h * 0.4, y + h * 0.25, r * 1.1, r * 0.95, 0, 0, TAU); c.fillStyle = 'rgba(8,12,18,.28)'; c.fill(); c.fillStyle = css(mix(roof, K, 0.32)); c.beginPath(); c.arc(x, y, r, 0, Math.PI); c.lineTo(x - r, y - h); c.lineTo(x + r, y - h); c.closePath(); c.fill(); disc(c, x, y - h, r, css(roof)); disc(c, x - r * 0.2, y - h - r * 0.2, r * 0.6, css(mix(roof, W, 0.3))); }
  // a rectangle of the port's frame (x along the shore, y towards the sea) turned to its side of the water: 0 south, 1 west, 2 north, 3 east
  const turn = function (dir, x, y, w, d) { return dir === 0 ? [x, y, w, d] : dir === 1 ? [-y - d, x, d, w] : dir === 2 ? [-x - w, -y - d, w, d] : [y, -x - w, d, w]; };
  function truck(c, x, y, w, col, a) { c.save(); c.translate(x, y); c.rotate(a || 0); box(c, w * 0.06, w * 0.06, w, w * 0.42, 'rgba(8,12,18,.35)'); box(c, 0, 0, w, w * 0.4, css(col)); box(c, w * 0.36, 0, w * 0.22, w * 0.36, css(mix(col, K, 0.25))); box(c, w * 0.4, 0, w * 0.07, w * 0.3, css(GLASS)); c.restore(); }
  const B = {
    port: function (c, o, st, x) {
      const T = (a, b, w, d) => turn(x.dir, a, b, w, d), R4 = (a, b, w, d, col) => { const q = T(a, b, w, d); c.fillStyle = css(col); c.fillRect(q[0], q[1], q[2], q[3]); }, BK = (a, b, w, d, h, col, wall) => { const q = T(a, b, w, d); blk(c, q[0], q[1], q[2], q[3], h, col, wall); };
      const J = [];   // what stands up, from the back to the front
      R4(-49, -44, 98, 62, CONC2); R4(-48, -43, 96, 59, CONC); R4(-49, 14, 98, 4, hex('#5f666c'));
      for (let i = -40; i <= 40; i += 10) R4(i, -43, 0.5, 58, CONC2);
      const pier = st >= 3 ? [-34, 24] : st >= 1 ? [-6] : [];
      for (const a of pier) { R4(a, 18, 10, 30, CONC2); R4(a + 1, 18, 8, 29, CONC); }
      J.push([-38, () => { BK(-46, -41, 36, 15, 8, ROOF, WALL); for (let i = 0; i < 6; i++) R4(-44 + i * 6, -41, 1, 14, mix(ROOF, K, 0.12)); const q = T(-46, -41, 36, 15); box(c, q[0] + q[2] / 2, q[1] + q[3] / 2 - 8, 7, 7, css(o.m), 1); }]);
      if (st >= 2) J.push([-37, () => { for (let i = 0; i < (st >= 4 ? 4 : 2); i++) { const q = T(4 + i * 10.5, -40, 9, 9); cyl(c, q[0] + 4.5, q[1] + 5, 4.4, 5, hex('#dfe3e6')); } }]);
      const nb = 3 + st * 2;
      J.push([-4, () => { for (let i = 0; i < nb; i++) { const q = BOXES[(i * 5 + 1) % 6]; BK(-44 + (i % 8) * 11, -14 + ((i / 8) | 0) * 9 + (nb < 9 ? 6 : 0), 9.6, 4.4, 3 + 2.6 * (rnd(i, 7) > 0.5 ? 1 : 0), q); } }]);
      const cr = st >= 4 ? [-40, -14, 12, 38] : st >= 2 ? [-30, 30] : [18];
      J.push([10, () => { for (const a of cr) { const q = T(a - 1.6, 0, 3.2, 40), p2 = T(a - 5, 6, 10, 8); poly(c, [q[0] + 5, q[1] + 4, q[0] + q[2] + 5, q[1] + 4, q[0] + q[2] + 5, q[1] + q[3] + 4, q[0] + 5, q[1] + q[3] + 4], 'rgba(8,12,18,.25)');
        for (const [lx, ly] of [[p2[0], p2[1]], [p2[0] + p2[2] - 1.4, p2[1]], [p2[0], p2[1] + p2[3] - 1.4], [p2[0] + p2[2] - 1.4, p2[1] + p2[3] - 1.4]]) { c.fillStyle = css(mix(o.m, K, 0.3)); c.fillRect(lx, ly - 13, 1.4, 14.4); }
        c.fillStyle = css(mix(o.m, W, 0.12)); c.fillRect(p2[0] - 0.6, p2[1] - 14, p2[2] + 1.2, p2[3]); c.fillStyle = css(o.l); c.fillRect(q[0], q[1] - 15, q[2], q[3]); c.fillStyle = 'rgba(10,15,22,.45)'; for (let i = 0; i < 9; i++) if (q[3] > q[2]) c.fillRect(q[0], q[1] - 15 + i * 4.4, q[2], 0.7); else c.fillRect(q[0] + i * 4.4, q[1] - 15, 0.7, q[3]);
        const k = T(a - 2.4, 22, 4.8, 5); box(c, k[0] + k[2] / 2, k[1] + k[3] / 2 - 15, 5, 5, css(W), 0.8); } }]);
      J.sort((a, b) => x.dir === 2 ? b[0] - a[0] : a[0] - b[0]); for (const j of J) j[1]();
    },
    airfield: function (c, o, st) {
      c.fillStyle = css(CONC); c.beginPath(); c.roundRect(-46, -34, 92, 38, 3); c.fill(); c.strokeStyle = css(CONC2); c.lineWidth = 0.6; for (let i = -36; i < 46; i += 10) { c.beginPath(); c.moveTo(i, -34); c.lineTo(i, 4); c.stroke(); } c.beginPath(); c.moveTo(-46, -15); c.lineTo(46, -15); c.stroke();
      c.fillStyle = css(ASPH); c.fillRect(-50, 14, 100, 14); c.fillRect(-40, 2, 7, 14); c.fillRect(33, 2, 7, 14); c.fillStyle = 'rgba(8,12,18,.3)'; c.fillRect(-50, 28, 100, 0.8);
      c.fillStyle = '#eef0ee'; for (let i = -34; i < 34; i += 8) c.fillRect(i, 20.6, 4.6, 0.9); for (let i = 0; i < 6; i++) { c.fillRect(-48, 15.4 + i * 2, 7, 1); c.fillRect(41, 15.4 + i * 2, 7, 1); } c.fillRect(-50, 14.4, 100, 0.5); c.fillRect(-50, 27.1, 100, 0.5);
      c.strokeStyle = '#e0b43a'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-36.5, 20); c.lineTo(-36.5, -4); c.lineTo(36.5, -4); c.lineTo(36.5, 20); c.stroke();
      const n = 1 + Math.min(3, st);
      for (let i = 0; i < n; i++) { const x = -43 + i * 17; blk(c, x, -28, 15, 13, 7, i ? hex('#9aa5a0') : mix(o.m, W, 0.15), hex('#4d565d'), 2); c.fillStyle = css(hex('#2c343b')); c.fillRect(x + 1.6, -20.6, 11.8, 5.6); c.fillStyle = 'rgba(255,255,255,.18)'; for (let k = 1; k < 4; k++) c.fillRect(x + k * 3.6, -35, 0.8, 13); }
      blk(c, 28, -29, 16, 9, 5, ROOF, WALL); rows(c, 29, -24.2, 14, 2, 6, css(GLASS)); blk(c, 24, -24, 5, 5, 15, hex('#dfe3e6'), WALL); box(c, 26.5, -36.2, 7.4, 4.4, css(GLASS), 1); box(c, 26.5, -39.2, 8, 3, css(W), 1); box(c, 26.5, -41, 1, 4, css(o.m), 0);
      for (let i = 0; i < 1 + st; i++) { c.save(); c.translate(-38 + i * 13.5, -8.5); c.rotate(-1.57); c.scale(0.115, 0.115); if (i % 3 === 1) ART.bomber.paint(c, o, 2, 3); else ART.fighter.paint(c, o, 2, 3); c.restore(); }
      truck(c, 40, -9, 6, hex('#d8a53a'), 1.57);
    },
    silo: function (c, o, st, x) {
      c.fillStyle = css(CONC2); c.beginPath(); c.roundRect(-46, -40, 92, 80, 4); c.fill(); c.fillStyle = css(CONC); c.beginPath(); c.roundRect(-44, -38, 88, 76, 3); c.fill(); c.strokeStyle = 'rgba(10,15,22,.35)'; c.lineWidth = 0.7; c.setLineDash([2, 1.4]); c.strokeRect(-41, -35, 82, 70); c.setLineDash([]);
      c.fillStyle = css(ASPH); c.fillRect(-4, -38, 8, 76); c.fillRect(-44, -4, 88, 8);
      const P = st >= 3 ? [[-23, 21], [23, 21], [23, -19], [-23, -19]] : st >= 1 ? [[-23, 21], [23, 21], [23, -19]] : [[-23, 21], [23, 21]];
      P.forEach(function (q, i) {
        if (st < 3 || i < 3) {
          disc(c, q[0] + 1, q[1] + 1.4, 13.6, 'rgba(8,12,18,.3)'); disc(c, q[0], q[1], 13, css(STEEL)); disc(c, q[0], q[1], 11, css(hex('#b9c0c5'))); const op = x.open && i === 0;
          if (op) { disc(c, q[0], q[1], 9.6, '#0c1118'); disc(c, q[0], q[1], 6, '#2a1a12'); for (const s of [-1, 1]) { c.beginPath(); c.arc(q[0] + s * 12, q[1], 9, s > 0 ? -1.4 : 1.74, s > 0 ? 1.4 : 4.54); c.closePath(); c.fillStyle = css(hex('#dfe3e6')); c.fill(); } }
          else { disc(c, q[0], q[1], 9.6, css(hex('#cfd5d9'))); c.strokeStyle = 'rgba(10,15,22,.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(q[0], q[1] - 9.6); c.lineTo(q[0], q[1] + 9.6); c.stroke(); c.strokeStyle = '#d8a53a'; c.lineWidth = 1.3; c.setLineDash([2, 2]); c.beginPath(); c.arc(q[0], q[1], 12, 0, TAU); c.stroke(); c.setLineDash([]); disc(c, q[0] - 4.8, q[1], 1.6, css(o.m)); disc(c, q[0] + 4.8, q[1], 1.6, css(o.m)); }
        }
      });
      blk(c, -36, -27, 22, 13, 8, mix(ROOF, OLIVE, 0.2), WALL); rows(c, -35, -20, 20, 2.4, 5, css(GLASS)); c.fillStyle = css(o.m); c.fillRect(-36, -35, 22, 2.4); blk(c, -33, -34, 4, 4, 12, hex('#dfe3e6'), WALL); truck(c, 0, 12, 11, OLIVE, 1.57);
    },
    // against planes: a launcher truck with four tubes, a radar truck, earth walls round it
    sam0: function (c, o, st) {
      pit(c); const n = st >= 3 ? 3 : st >= 1 ? 2 : 1, P = [[-6, 12], [20, 4], [-24, 0]];
      for (let i = 0; i < n; i++) launcher(c, P[i][0], P[i][1], 25, o, i);
      truck(c, 14, -20, 17, OLIVE); blk(c, 8, -21, 3, 3, 13, STEEL); c.save(); c.translate(9.5, -36); c.rotate(-0.25); box(c, 0, 0, 14, 5, css(hex('#cfd6da')), 1); c.strokeStyle = 'rgba(10,15,22,.5)'; c.lineWidth = 0.5; for (let i = -6; i < 7; i += 2) { c.beginPath(); c.moveTo(i, -2.4); c.lineTo(i, 2.4); c.stroke(); } c.restore();
    },
    // against missiles: high canisters standing upright, a flat radar wall
    sam1: function (c, o, st) {
      pit(c); const n = 1 + Math.min(3, st), P = [[-14, 10], [14, 12], [-2, -8], [24, -8]];
      for (let i = n - 1; i >= 0; i--) { const q = P[i]; truck(c, q[0], q[1] + 4, 24, OLIVE); for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) { const X = q[0] - 9 + k * 5, Y = q[1] + 1 + j * 5; blk(c, X, Y, 4, 4, 11, mix(hex('#dfe3dc'), OLIVE, 0.25), hex('#8d947c'), 1); disc(c, X + 2, Y - 9, 1.2, css(o.m)); } }
      blk(c, -34, -20, 16, 7, 15, hex('#8f9a86'), hex('#6c7763')); c.fillStyle = css(hex('#39434d')); c.fillRect(-32.4, -26.4, 12.8, 11); c.strokeStyle = 'rgba(180,200,210,.35)'; c.lineWidth = 0.4; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-32.4 + i * 2.5, -26.4); c.lineTo(-32.4 + i * 2.5, -15.4); c.stroke(); } c.fillStyle = css(o.m); c.fillRect(-34, -35, 16, 2);
    },
    radar: function (c, o) {
      c.fillStyle = css(CONC2); c.beginPath(); c.roundRect(-34, -20, 68, 52, 4); c.fill(); c.fillStyle = css(CONC); c.beginPath(); c.roundRect(-32, -18, 64, 48, 3); c.fill();
      blk(c, -28, 8, 24, 15, 9, ROOF, WALL); rows(c, -27, 16.6, 22, 3, 6, css(GLASS)); c.fillStyle = css(o.m); c.fillRect(-28, -1, 24, 2.4); cyl(c, 14, 12, 9, 12, hex('#cfd5d9')); cyl(c, 14, 1, 4, 5, STEEL);
    },
    defense: function (c, o, st) {
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, x = Math.cos(a) * 33, y = Math.sin(a) * 25; c.save(); c.translate(x, y); c.rotate(a + 1.57); box(c, 0.8, 1.2, 13, 7, 'rgba(8,12,18,.3)', 3); box(c, 0, 0, 13, 6.4, css(mix(hex('#a08d62'), K, 0.08 * (i % 3))), 3); c.restore(); }
      blk(c, -15, -8, 30, 20, 8, hex('#a7aca6'), hex('#6f7570'), 3); c.fillStyle = '#0c1118'; c.fillRect(-11, 6.6, 22, 2.6); c.save(); c.translate(0, -6); c.rotate(-0.5); disc(c, 0, 0, 7, css(OLIVE)); c.strokeStyle = css(mix(OLIVE, K, 0.5)); c.lineWidth = 2.4; c.beginPath(); c.moveTo(4, 0); c.lineTo(23, 0); c.stroke(); disc(c, -1, -1, 3.4, css(mix(OLIVE, W, 0.2))); c.restore(); box(c, -9, -12, 7, 5, css(o.m), 0.6);
      if (st >= 1) for (const s of st >= 3 ? [-1, 1] : [1]) { c.save(); c.translate(s * 24, 12); c.rotate(s > 0 ? -0.3 : 3.4); box(c, 0.8, 1, 16, 10, 'rgba(8,12,18,.35)', 2); box(c, 0, 0, 16, 9.4, css(OLIVE), 2); box(c, 0, -4.2, 16, 1.8, css(K), 0.8); box(c, 0, 4.2, 16, 1.8, css(K), 0.8); disc(c, -1, 0, 3.6, css(mix(OLIVE, W, 0.15))); c.strokeStyle = css(mix(OLIVE, K, 0.4)); c.lineWidth = 1.3; c.beginPath(); c.moveTo(2, 0); c.lineTo(13, 0); c.stroke(); disc(c, -1, 0, 1.4, css(o.m)); c.restore(); }
    },
    factory: function (c, o, st) {
      c.fillStyle = css(CONC2); c.beginPath(); c.roundRect(-46, -30, 92, 68, 3); c.fill(); c.fillStyle = css(CONC); c.beginPath(); c.roundRect(-44, -28, 88, 64, 2); c.fill(); c.fillStyle = css(ASPH); c.fillRect(-44, 25, 88, 7); c.fillStyle = '#d9c26a'; for (let i = -40; i < 42; i += 8) c.fillRect(i, 28.2, 4, 0.6);
      const ch = st >= 3 ? [16, 27, 38] : st >= 1 ? [24, 36] : [34];
      for (const x of ch) { cyl(c, x, -18, 3.4, 30, hex('#a9a39b')); box(c, x, -42, 6.8, 2.6, css(o.m), 0); disc(c, x, -48, 2.2, '#1d2228'); }
      const n = 2 + Math.min(4, st);   // the hall with its saw roof, a skylight in each tooth
      blk(c, -42, -16, n * 9.4 + 2, 34, 11, hex('#8c969d'), hex('#59636b'));
      for (let i = 0; i < n; i++) { const x = -41 + i * 9.4, g = c.createLinearGradient(x, 0, x + 9.4, 0); g.addColorStop(0, css(mix(o.m, W, 0.28))); g.addColorStop(0.62, css(mix(o.m, K, 0.12))); c.fillStyle = g; c.fillRect(x, -26.4, 9, 32.8); c.fillStyle = css(GLASS); c.fillRect(x + 6.2, -25, 2, 30); }
      rows(c, -41, 10, n * 9.4, 3.4, n * 2, css(GLASS)); c.fillStyle = css(hex('#2c343b')); c.fillRect(-36, 11, 8, 7);
      if (st < 4) { for (let i = 0; i < 1 + (st >= 2); i++) cyl(c, 38 - i * 11, 14, 5, 9, hex('#dfe3e6')); }
      truck(c, 22, 26.4, 11, o.m); truck(c, -16, 26.4, 11, hex('#dfe3e6'));
    },
    cloak: function (c, o) {
      c.fillStyle = css(CONC2); c.beginPath(); c.roundRect(-28, -14, 56, 44, 4); c.fill(); blk(c, 6, 10, 18, 12, 7, ROOF, WALL); blk(c, -16, 2, 13, 13, 34, hex('#7d8790'), hex('#4f5962')); cyl(c, -9.5, -24, 10, 5, mix(o.m, W, 0.35)); c.strokeStyle = css(o.m); c.lineWidth = 1.2; c.beginPath(); c.ellipse(-9.5, -31, 14, 6, 0, 0, TAU); c.stroke();
    }
  };
  function pit(c) { c.beginPath(); c.ellipse(1, 3, 46, 36, 0, 0, TAU); c.fillStyle = 'rgba(8,12,18,.22)'; c.fill(); c.beginPath(); c.ellipse(0, 0, 45, 35, 0, 0, TAU); c.fillStyle = css(hex('#8d7d58')); c.fill(); c.beginPath(); c.ellipse(0, 1, 39, 29.5, 0, 0, TAU); c.fillStyle = css(hex('#a99a74')); c.fill(); c.fillStyle = css(hex('#a99a74')); c.fillRect(-6, 26, 13, 11); }
  function launcher(c, x, y, w, o, i) {
    truck(c, x, y, w, OLIVE); c.save(); c.translate(x - w * 0.12, y - 2); c.rotate(-0.7 - i * 0.1);
    for (let k = 0; k < 4; k++) { const Y = (k - 1.5) * w * 0.13; box(c, w * 0.12, Y, w * 0.78, w * 0.11, css(hex('#d9ddd2')), 0.8); box(c, w * 0.5, Y, w * 0.06, w * 0.11, css(o.m), 0.3); box(c, w * 0.12, Y + w * 0.04, w * 0.78, w * 0.025, 'rgba(10,15,22,.35)', 0); } c.restore();
  }
  // widths in the landscape's art pixels by the stage of the level (A to E)
  const BW = { port: [32, 40, 48, 58, 70], airfield: [42, 50, 58, 65, 72], silo: [28, 31, 35, 40, 45], sam0: [25, 28, 31, 35, 40], sam1: [28, 30, 34, 38, 42], radar: [28, 30, 32, 35, 40], defense: [22, 25, 28, 31, 35], cloak: [28, 30, 32, 35, 38], factory: [30, 36, 44, 54, 66] };
  const SEA = new WeakMap();
  function seaSide(g, u) {   // which side of a port the water lies on (looked at once): 0 south, 1 west, 2 north, 3 east
    let d = SEA.get(u); if (d !== undefined) return d;
    const L = g.map.land, N = [0, 0, 0, 0]; d = 0;
    for (let r = 2; r <= 7; r++) for (let s = -2; s <= 2; s++) [[s, r], [-r, s], [s, -r], [r, s]].forEach(function (q, i) { const x = u.x + q[0], y = u.y + q[1]; if (x >= 0 && y >= 0 && x < g.W && y < g.H && !L[y * g.W + x]) N[i]++; });
    for (let i = 1; i < 4; i++) if (N[i] > N[d]) d = i;
    SEA.set(u, d); return d;
  }
  R.seaSide = seaSide;
  R.has = function (kind) { return !!B[kind]; };
  // the building u at (x, y); unit: screen pixels per art pixel. Returns the top of the picture, its height in R.h
  R.building = function (ctx, g, u, kind, st, x, y, unit, dpr, now) {
    soften(); const al0 = ctx.globalAlpha;
    const L = BW[kind][st] * unit, p = u.owner, ex = { dir: kind === 'port' ? seaSide(g, u) : 0, open: kind === 'silo' && g.ticks - (u.firedAt || -1e9) < 40 };
    let s = 0; while (s < SIZES.length - 1 && SIZES[s] < L * dpr * 0.95) s++;
    const key = 'b' + kind + st + (ex.dir + (ex.open ? 8 : 0)) + '/' + s + ':' + p.id + ':' + p.r + ',' + p.g + ',' + p.b, P = SIZES[s];
    let e = KEEP.get(key);
    if (!e) {
      if (KEEP.size > 1200) KEEP.clear();
      const cv = document.createElement('canvas'); cv.width = Math.ceil(P * 1.24); cv.height = Math.ceil(P * 1.24);
      const c = cv.getContext('2d'); c.translate(cv.width / 2, cv.height / 2); c.scale(P / 100, P / 100); c.lineJoin = 'round'; B[kind](c, own(p), st, ex); e = { cv: cv, L: P }; KEEP.set(key, e); made++;
    }
    ctx.imageSmoothingEnabled = true;
    const w = e.cv.width * L / e.L; ctx.drawImage(e.cv, x - w / 2, y - w / 2, w, w);
    if (L > 26) {
      const q = L / 100;
      if (kind === 'radar') {   // the dish turns
        const a = now / 1400 + u.id, X = x + 14 * q, Y = y - 12 * q, cw = Math.cos(a), r = 17 * q;
        ctx.beginPath(); ctx.ellipse(X, Y, Math.max(1.2, Math.abs(cw) * r), r * 0.8, 0, 0, TAU); ctx.fillStyle = Math.sin(a) > 0 ? '#e8edf0' : '#9aa5ad'; ctx.fill(); ctx.lineWidth = Math.max(0.6, q); ctx.strokeStyle = OUT; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.sin(a) * r * 0.7, Y); ctx.strokeStyle = '#59636c'; ctx.stroke(); disc(ctx, X + Math.sin(a) * r * 0.7, Y, 1.8 * q, css(own(p).m));
      } else if (kind === 'port' && u.built && L > 60) {   // a container on its way between ship and quay
        const t = (now / 5200 + u.id * 0.37) % 1, h = t < 0.5 ? t * 2 : 2 - t * 2, k = turn(ex.dir, (st >= 4 ? 12 : st >= 2 ? 30 : 18) - 2.5, 2 + 30 * h, 5, 3);
        ctx.strokeStyle = 'rgba(10,15,22,.6)'; ctx.lineWidth = Math.max(0.5, 0.5 * q); ctx.beginPath(); ctx.moveTo(x + (k[0] + k[2] / 2) * q, y + (k[1] - 13) * q); ctx.lineTo(x + (k[0] + k[2] / 2) * q, y + (k[1] - 5) * q); ctx.stroke(); ctx.fillStyle = css(BOXES[u.id % 6]); ctx.fillRect(x + k[0] * q, y + (k[1] - 5) * q, k[2] * q, k[3] * q);
      } else if (kind === 'airfield' && ((now / 160) | 0) % 8 < 6) { const i = ((now / 160) | 0) % 8; ctx.fillStyle = '#ffe9a0'; for (const s2 of [13.4, 28.2]) ctx.fillRect(x + (-46 + i * 15) * q, y + s2 * q, Math.max(1, 1.3 * q), Math.max(1, 1.3 * q)); }
    }
    if (kind === 'factory' && L > 22) for (const cx of st >= 3 ? [16, 27, 38] : st >= 1 ? [24, 36] : [34]) for (let i = 0; i < 3; i++) { const t = (now / 3600 + i / 3 + cx * 0.13 + u.id * 0.37) % 1; R.puff(ctx, x + (cx + t * t * 22) * L / 100, y - (48 + t * 26) * L / 100, (3 + t * 9) * L / 100, al0 * 0.42 * Math.min(1, t * 6) * (1 - t), i); }
    ctx.globalAlpha = al0;
    R.h = L * 0.8;
    return y - L * 0.42;
  };
  // ---------------------------------------------------------------- weapons in flight
  const WP = {};
  if (UT) for (const [t, k, l, m] of [[UT.CRUISE, 'cruise', 1.8, 12], [UT.SRBM, 'tact', 1.7, 12], [UT.CLUSTER, 'tact', 1.6, 12], [UT.BUNKER, 'tact', 1.8, 12], [UT.THERMO, 'tact', 1.8, 12], [UT.ATOM, 'icbm', 2.1, 14], [UT.HYDRO, 'icbh', 2.4, 15], [UT.MIRV, 'icbm3', 2.5, 16], [UT.WARHEAD, 'warhead', 0.8, 6], [UT.SAMM, 'samm', 1.1, 8]]) WP[t] = { k: k, l: l, m: m };
  // a fighter's homing missile from (x0, y0) to (x1, y1) (the target as it is shown now), k 0..1 of its flight, h its
  // heading when it dropped off the rail: it falls clear, lights, curves over and leaves a thin clean trail
  R.homing = function (ctx, p, x0, y0, x1, y1, k, h, zz, dpr, now) {
    soften(); const d = Math.hypot(x1 - x0, y1 - y0) || 1, cx = x0 + Math.cos(h) * d * 0.5, cy = y0 + Math.sin(h) * d * 0.5, fast = G.PIX_STYLE.rework ? 0.72 : 0.45, e = k * k * (1 - fast) + k * fast, L = Math.max(5, 0.62 * zz);
    const at = function (q, o) { const r = 1 - q; o.x = r * r * x0 + 2 * r * q * cx + q * q * x1; o.y = r * r * y0 + 2 * r * q * cy + q * q * y1; };
    ctx.lineCap = 'butt'; ctx.strokeStyle = '#eef2f5'; at(e, HM); const hx = HM.x, hy = HM.y; let X = hx, Y = hy;
    for (let i = 1; i <= 14; i++) { const q = e - i * 0.05; at(Math.max(0.06, q), HM); if (e <= 0.06) break; ctx.globalAlpha = 0.62 * (1 - i / 15); ctx.lineWidth = Math.max(0.8, L * 0.12 * (1 + i * 0.13)); ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(HM.x, HM.y); ctx.stroke(); X = HM.x; Y = HM.y; if (q <= 0.06) break; }
    ctx.globalAlpha = 1; at(Math.min(1, e + 0.03), HM); const a = Math.atan2(HM.y - hy, HM.x - hx) || h, b = e < 0.06 ? 0 : 1;
    if (b) { soft(ctx, 'glow', hx - Math.cos(a) * L * 0.5, hy - Math.sin(a) * L * 0.5, L * 0.7, 0.6); flame(ctx, hx - Math.cos(a) * L * 0.45, hy - Math.sin(a) * L * 0.45, a, L * 0.9, L * 0.14, now, dpr); }
    ctx.globalAlpha = 1; show(ctx, 'samm', p, hx, hy, L, a, dpr);
  };
  const HM = { x: 0, y: 0 };
  // The smoke behind a rocket: one tapered ribbon through the points P (x, y, ... n of them, the oldest first), wide and
  // gone at its old end, dense and as thin as the engine at the new one
  R.ribbon = function (ctx, P, n, w0, w1, al, core) {
    if (n < 2) return; const gx = P[0], gy = P[1], hx = P[2 * n - 2], hy = P[2 * n - 1]; if (Math.abs(gx - hx) + Math.abs(gy - hy) < 1) return;
    const g = ctx.createLinearGradient(gx, gy, hx, hy); g.addColorStop(0, 'rgba(226,231,236,0)'); g.addColorStop(0.45, 'rgba(230,235,240,' + (al * 0.4).toFixed(3) + ')'); g.addColorStop(1, 'rgba(246,248,250,' + al.toFixed(3) + ')'); ctx.fillStyle = g; ctx.beginPath();
    for (let s = 1; s >= -1; s -= 2) for (let j = 0; j < n; j++) { const i = s > 0 ? j : n - 1 - j, a = i ? i - 1 : 0, b = i < n - 1 ? i + 1 : i, dx = P[2 * b] - P[2 * a], dy = P[2 * b + 1] - P[2 * a + 1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * Math.sqrt(i / (n - 1))) * 0.5 * s * (core || 1); ctx.lineTo(P[2 * i] - dy / l * w, P[2 * i + 1] + dx / l * w); }
    ctx.closePath(); ctx.fill();
  };
  // sq: how much of its length is seen from above (a rocket still standing on its tail: little; lying over: all of it)
  R.rocketLen = function (type, zz) { const w = WP[type] || WP[UT.CRUISE]; return Math.max(w.m, w.l * zz); };
  R.weapon = function (ctx, type, p, x, y, a, zz, up, dpr, now, burn, sq) {
    soften(); if (sq === undefined) sq = 1;
    const w = WP[type] || WP[UT.CRUISE], L = Math.max(w.m, w.l * zz) * up; ctx.imageSmoothingEnabled = true;
    if (burn > 0) { const bx = x - Math.cos(a) * L * 0.5 * sq, by = y - Math.sin(a) * L * 0.5 * sq; soft(ctx, 'glow', bx, by, L * 0.45 * burn, 0.5 * burn); flame(ctx, bx, by, a, L * (0.3 + 0.6 * burn) * (0.4 + 0.6 * sq), L * 0.12 * (0.6 + 0.6 * burn), now, dpr); }
    ctx.globalAlpha = 1; SQ = sq; stamp(ctx, w.k, p, x, y, L, a, dpr); SQ = 1;
    return L;
  };
  // a missile at one target, w as in G.Flug.shotAt; how it hits: 1 a ship at the waterline: a sheet of water on the side it came
  // from, fire out of the far side; 2 a bomb straight from above: a column of earth, a ring in the dust; 3 through the wall and
  // out of the roof: two blasts and burning pieces; 4 a big one: a ball of fire, then a black cloud. r pixels, t seconds, a its heading
  const SH = [null, ['ashm', 1.3, 9], ['jdam', 0.95, 7], ['jassm', 1.35, 9], ['cruise', 1.6, 10]];
  R.shot = function (ctx, w, p, x, y, a, zz, up, dpr, now, burn) {
    soften(); const q = SH[w] || SH[4], L = Math.max(q[2], q[1] * zz) * up; ctx.imageSmoothingEnabled = true;
    if (burn > 0) { const bx = x - Math.cos(a) * L * 0.5, by = y - Math.sin(a) * L * 0.5; soft(ctx, 'glow', bx, by, L * 0.5 * burn, 0.45); flame(ctx, bx, by, a, L * (0.2 + 0.65 * burn), L * 0.13 * (0.6 + 0.5 * burn), now, dpr); }
    ctx.globalAlpha = 1; stamp(ctx, q[0], p, x, y, L, a, dpr);
  };
  R.strike = function (ctx, w, x, y, r, t, seed, a) {
    soften(); ctx.imageSmoothingEnabled = true; const sp = r > 9 ? 10 : 0, c = Math.cos(a), s = Math.sin(a);
    if (w === 1) {
      const k = t / 1.3; if (k < 1) { const u = Math.sin(Math.PI * Math.min(1, k * 1.1)); for (let i = 0; i < 14; i++) { const v = (i % 7 - 3) / 3, w = i < 7 ? 1 : 0.5; soft(ctx, 'white' + i % 3, x - c * r * 0.55 - s * v * r * 0.55, y - s * r * 0.55 + c * v * r * 0.55 - r * 1.7 * u * w * (0.75 + 0.25 * rnd(seed, i)) * (1 - 0.3 * v * v), r * (0.36 + 0.4 * k), 0.6 * (1 - k)); } soft(ctx, 'foam', x - c * r * 0.5, y - s * r * 0.5, r * (0.6 + k), 0.8 * (1 - k)); }
      if (t < 1.1) blast(ctx, x + c * r * 0.2, y + s * r * 0.2, r * 0.7, t / 1.1, seed, sp, false);
      if (t > 0.06 && t < 0.7) { const q = (t - 0.06) / 0.64; for (let i = 0; i < 4; i++) soft(ctx, 'fire' + i % 3, x + c * r * (0.3 + 0.5 * i * q), y + s * r * (0.3 + 0.5 * i * q), r * (0.34 - 0.05 * i), 0.95 * (1 - q)); }
      for (let i = 0; i < 4; i++) { const v = (t * 0.45 + i / 4) % 1, f = Math.min(1, t * 2) * within((2.6 - t) / 1.2, 0, 1); soft(ctx, 'dark' + i % 3, x + v * r * 1.3, y - v * r * 1.7, r * (0.25 + 0.55 * v), 0.6 * f * (1 - v)); }
    } else if (w === 2) {
      const k = t / 1.9; if (k < 1) { const e = 1 - (1 - k) * (1 - k); for (let i = 0; i < 9; i++) { const q = (i + 1) / 9, fl = 4 * k * (1 - k); soft(ctx, 'dust' + i % 3, x + (rnd(seed, i) - 0.5) * r * (0.3 + 1.1 * q * e), y - r * 2.6 * q * Math.min(1, fl + 0.25), r * (0.28 + 0.4 * e), 0.85 * (1 - k)); }
        for (let i = 0; i < 12; i++) { const h = i / 12 * TAU, d = r * (0.3 + 1.5 * e); soft(ctx, 'dust' + i % 3, x + Math.cos(h) * d, y + Math.sin(h) * d * 0.75, r * (0.22 + 0.3 * e), 0.5 * (1 - k)); } }
      if (t < 0.45) { ctx.globalAlpha = 0.7 * (1 - t / 0.45); ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = Math.max(1, r * 0.08); ctx.beginPath(); ctx.ellipse(x, y, r * (0.3 + 4 * t), r * (0.22 + 3 * t), 0, 0, TAU); ctx.stroke(); }
      if (t < 0.9) blast(ctx, x, y, r * 0.75, t / 0.9, seed, sp, false);
    } else if (w === 3) {
      if (t < 0.35) soft(ctx, 'flash', x, y, r * 0.5, 1 - t / 0.35); if (t < 0.8) blast(ctx, x, y, r * 0.5, t / 0.8, seed, sp, false);
      if (t > 0.28 && t < 1.9) blast(ctx, x, y - r * 0.2, r * 0.95, (t - 0.28) / 1.62, seed + 5, sp, false);
      if (t > 0.3) for (let i = 0; i < 6; i++) { const q = (t - 0.3) / (0.9 + 0.5 * rnd(seed, i)); if (q >= 1) continue; const h = rnd(seed, i + 11) * TAU, d = r * (0.8 + 1.3 * rnd(seed, i + 21)); for (let j = 0; j < 5; j++) { const v = Math.max(0, q - j * 0.05); soft(ctx, j ? 'dark' + j % 3 : 'fire' + i % 3, x + Math.cos(h) * d * v, y + Math.sin(h) * d * 0.8 * v - 4 * v * (1 - v) * r * 0.9, r * (j ? 0.09 + 0.03 * j : 0.13), (j ? 0.5 : 1) * (1 - q)); } }
    } else {
      if (t < 1.4) { const k = t / 1.4, e = 1 - Math.pow(1 - k, 3); soft(ctx, 'glow', x, y, r * 2.2, 0.9 * (1 - k)); for (let i = 0; i < 8; i++) { const h = rnd(seed, i) * TAU; const n = i % 3 ? 1 : 0.35; soft(ctx, 'fire' + i % 3, x + Math.cos(h) * r * 0.6 * n * e, y + Math.sin(h) * r * 0.45 * n * e - r * 0.7 * e, r * (0.4 + 0.35 * e), 0.95 * Math.pow(1 - k, 1.3)); } if (t < 0.12) soft(ctx, 'flash', x, y, r * 1.3, 1); }
      if (t > 0.25) { const k = Math.min(1, (t - 0.25) / 2.3); for (let i = 0; i < 9; i++) { const h = i / 9 * TAU; soft(ctx, 'dark' + i % 3, x + Math.cos(h) * r * (0.4 + 0.3 * k) + r * 0.5 * k, y + Math.sin(h) * r * 0.35 - r * (0.6 + 1.7 * k), r * (0.35 + 0.35 * k), 0.75 * Math.min(1, k * 7) * (1 - k)); } for (let i = 0; i < 4; i++) soft(ctx, 'grey' + i % 3, x + r * 0.2 * k * i, y - r * 0.4 * i * (0.5 + k), r * 0.32, 0.6 * Math.min(1, k * 7) * (1 - k)); }
    }
    ctx.globalAlpha = 1;
  };
  // a start at (x, y): t seconds since; the flash, smoke rolling out over the ground, the column; sea: from a submarine, foam
  // 26.12.2026 (Lenno: «different launches»): each weapon starts its own way (ty, and a, where it flies to): a cruise missile is
  // thrown out of its box at a slant, its booster falls off; a short range rocket tears off in a ring of dust; an atom
  // bomb's rocket is pushed out by steam, hangs, lights above the hole and blows smoke out of both sides of it
  R.COLD = 0.9;
  R.plume = function (ctx, x, y, z, t, big, sea, ty, a) {
    soften();
    const T = ty === UT.ATOM || ty === UT.HYDRO || ty === UT.MIRV ? 7 : 4.5; if (t >= T) return;
    if (a !== undefined && !sea) {
      const r = within(z * 1.1, 3.5, 26) * big, f = 1 - t / T, c = Math.cos(a), s = Math.sin(a), e = 1 - Math.pow(1 - Math.min(1, t / 1.6), 2.4); ctx.imageSmoothingEnabled = true;
      if (ty === UT.CRUISE) {
        for (let i = 0; i < 9; i++) { const q = (i + 1) / 9, w = (rnd(i, 4) - 0.5) * q; soft(ctx, (i % 2 ? 'white' : 'grey') + i % 3, x - c * r * 3.4 * q * e - s * w * r * 1.5, y - s * r * 3 * q * e + c * w * r * 1.5 - r * 0.25 * t * q, r * (0.3 + 0.65 * q * e), 0.62 * f * f * (1.1 - q * 0.5)); }
        if (t < 0.5) { ctx.globalAlpha = 1; soft(ctx, 'glow', x - c * r * 0.5, y - s * r * 0.5, r * 2, 0.95 * (1 - t / 0.5)); }
        const b = t - 1.1; if (b > 0 && b < 1.5 && r > 8) { const q = b / 1.5, px = x + c * r * (2.6 + 2.6 * q), py = y + s * r * (2.6 + 2.6 * q) - r * 1.1 * (1 - q * q), k = a + b * 7; ctx.globalAlpha = Math.min(1, (1 - q) * 4); ctx.strokeStyle = '#4a525c'; ctx.lineWidth = Math.max(1.2, r * 0.13); ctx.beginPath(); ctx.moveTo(px - Math.cos(k) * r * 0.24, py - Math.sin(k) * r * 0.24); ctx.lineTo(px + Math.cos(k) * r * 0.24, py + Math.sin(k) * r * 0.24); ctx.stroke(); if (q > 0.86) soft(ctx, 'dust1', px, py, r * 0.3, 0.6 * (1 - q) * 7); }   // the booster
        ctx.globalAlpha = 1; return;
      }
      if (ty === UT.SRBM) {
        for (let i = 0; i < 14; i++) { const h = i / 14 * TAU, d = r * (0.4 + 2.7 * e) * (0.85 + 0.3 * rnd(i, 2)); soft(ctx, 'dust' + i % 3, x + Math.cos(h) * d, y + Math.sin(h) * d * 0.6, r * (0.35 + 0.6 * e), 0.62 * f * f); }
        for (let i = 0; i < 5; i++) { const q = i / 5; soft(ctx, 'grey' + i % 3, x + c * r * 2.2 * q * e, y + s * r * 2.2 * q * e - r * 1.2 * q * e, r * (0.4 + 0.35 * e), 0.6 * f * f * (1 - q * 0.5)); }
        if (t < 0.9) { soft(ctx, 'glow', x, y, r * 3.2, 0.95 * (1 - t / 0.9)); soft(ctx, 'fire0', x, y, r * (0.8 + t), 0.9 * (1 - t / 0.9)); } ctx.globalAlpha = 1; return;
      }
      if (ty === UT.ATOM || ty === UT.HYDRO || ty === UT.MIRV) {
        const cold = R.COLD, h = t - cold;
        if (t < 1.6) for (let i = 0; i < 7; i++) { const q = i / 7 * TAU; soft(ctx, 'white' + i % 3, x + Math.cos(q) * r * 0.7 * Math.min(1, t * 2.4), y + Math.sin(q) * r * 0.4 * Math.min(1, t * 2.4) - r * 0.5 * t, r * (0.35 + 0.5 * t), 0.75 * (1 - t / 1.6)); }   // steam
        if (h > 0) {
          const g = 1 - Math.pow(1 - Math.min(1, h / 2), 2), p = 1 - h / (T - cold);
          // 1.1.2027: an even ring of pale smoke that rolls out round the hole (it blew two dark arms to the sides before)
          for (let i = 0; i < 14; i++) { const q = i / 14 * TAU + 0.3 * rnd(i, 3), d = r * (0.45 + 1.5 * g) * (0.8 + 0.35 * rnd(i, 7)); soft(ctx, 'white' + i % 3, x + Math.cos(q) * d, y + Math.sin(q) * d * 0.66, r * (0.4 + 0.6 * g), 0.55 * p * p); }
          for (let i = 0; i < 6; i++) { const q = i / 6; soft(ctx, 'white' + i % 3, x + r * 0.3 * h * q, y - r * (0.4 + 3.2 * q) * g, r * (0.45 + 0.5 * g * (1 - q * 0.4)), 0.72 * p * p * (1 - q * 0.4)); }
          const L = ty === UT.ATOM ? 1.1 : 1.9; if (h < L) { const q = Math.sin(Math.PI * Math.min(1, 0.12 + h / L)); soft(ctx, 'glow', x, y, r * (1.7 + (ty === UT.ATOM ? 0 : 0.5)), 0.8 * q); soft(ctx, 'fire1', x, y, r * 0.55, 0.7 * q); }
        }
        ctx.globalAlpha = 1; return;
      }
    }
    const r = within(z * 1.1, 3.5, 26) * big, f = 1 - t / T, e = 1 - Math.pow(1 - Math.min(1, t / 1.8), 2), k = sea ? 'white' : 'grey';
    ctx.imageSmoothingEnabled = true;
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, d = r * (0.3 + 1.5 * e) * (0.7 + 0.5 * rnd(i, 2)); soft(ctx, (i % 2 ? 'white' : k) + i % 3, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55, r * (0.5 + 0.75 * e), 0.6 * f * f); }
    for (let i = 0; i < 5; i++) { const q = i / 5; soft(ctx, 'white' + i % 3, x + r * 0.35 * t * q, y - r * (0.3 + 2.6 * q) * e, r * (0.42 + 0.5 * e * (1 - q * 0.4)), 0.7 * f * f * (1 - q * 0.45)); }
    if (sea && t < 1.2) soft(ctx, 'foam', x, y, r * (0.8 + 1.6 * t), 0.8 * (1 - t / 1.2));
    if (t < 0.7) soft(ctx, 'glow', x, y, r * 2.6 * (1 - 0.4 * t), 0.95 * (1 - t / 0.7));
    ctx.globalAlpha = 1;
  };
  // What comes down (26.12.2026): a cruise missile goes through the roof and then goes off inside; a short range rocket throws
  // up a fountain of earth; a fighter's or a ship's missile is one sharp hit with splinters. t: seconds since, r pixels
  R.impact = function (ctx, ty, small, x, y, r, t, seed) {
    soften(); ctx.imageSmoothingEnabled = true;
    if (small) { const k = t / 1.1; if (k < 1) blast(ctx, x, y, within(r, 3, 34), k, seed, r > 9 ? 10 : 0, false); return; }
    if (ty === UT.SRBM) {
      for (let i = 0; i < 16; i++) { const h = (rnd(seed, i) - 0.5) * 1.5, v = 1.1 + 1.3 * rnd(seed, i + 30), q = t / (1.1 + 0.5 * rnd(seed, i + 60)); if (q >= 1) continue; soft(ctx, 'dust' + i % 3, x + Math.sin(h) * r * 1.5 * q * v, y - r * 3.4 * v * q * (1 - q) + Math.abs(h) * r * 0.2 * q, r * (0.16 + 0.24 * q), 0.9 * (1 - q * q)); }
      const w = t / 0.55; if (w < 1) { ctx.globalAlpha = 0.6 * (1 - w); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, r * 0.09 * (1 - w)); ctx.beginPath(); ctx.ellipse(x, y, r * (0.3 + 2 * w), r * (0.25 + 1.6 * w), 0, 0, TAU); ctx.stroke(); }
      if (t < 1.7) blast(ctx, x, y, within(r * 0.9, 3, 60), t / 1.7, seed, r > 9 ? 14 : 0, false); ctx.globalAlpha = 1; return;
    }
    if (t < 0.5) { soft(ctx, 'dust0', x, y - r * 0.4 * t, r * (0.3 + t), 0.8 * (1 - t * 2)); soft(ctx, 'glow', x, y, r * 0.6, 0.8 * (1 - t * 2)); }
    if (t > 0.22 && t < 1.92) blast(ctx, x, y, within(r, 4, 90), (t - 0.22) / 1.7, seed, r > 9 ? 12 : 0, false);
    if (t > 0.6 && t < 1.8) blast(ctx, x + r * 0.35, y - r * 0.15, within(r * 0.55, 3, 50), (t - 0.6) / 1.2, seed + 3, 0, false); ctx.globalAlpha = 1;
  };
  // A ship's missile on its way to what it shoots down (again 2.1.2027, Lenno: «they do not come out, they just appear»). Out of
  // a cell in the deck: fire and steam burst out of it, the rocket slides up out of it nose first, slowly, stands on its flame,
  // tips over in a tight bend and only then races off; 'ram': the same, flat out of its box. kind: 'ram', 'sm2', 'sm6' (larger); 'jet': off a jet's wing, no cell.
  // (x, y) the launcher, (X, Y) the target, t of d seconds
  const GP = function (q, a, b, c, e) { const r = 1 - q; return r * r * r * a + 3 * r * r * q * b + 3 * r * q * q * c + q * q * q * e; };
  R.guard = function (ctx, p, kind, x, y, X, Y, t, d, hit, zz, dpr, now, seed) {
    const old = Math.max(0, t - d); if (old > 1.2) return;
    soften(); ctx.imageSmoothingEnabled = true; const jet = kind === 'jet', ram = jet || kind === 'ram', D = Math.hypot(X - x, Y - y) || 1, L = Math.max(ram ? 4 : 6, zz * (ram ? 0.42 : kind === 'sm6' ? 0.95 : 0.75)), ux = ram ? (X - x) / D : 0, uy = ram ? (Y - y) / D : -1, up = ram ? D * 0.3 : Math.max(2.2 * L, Math.min(D * 0.5, zz * (kind === 'sm6' ? 4.6 : 3.8)));
    const bx = ram ? x + (X - x) * 0.6 - uy * D * 0.1 * (seed % 2 ? 1 : -1) : x + (X - x) * 0.3, by = ram ? y + (Y - y) * 0.6 + ux * D * 0.1 * (seed % 2 ? 1 : -1) : y - up * 1.15 + (Y - y) * 0.2, at = function (q, o) { o.x = GP(q, x, x + ux * up, bx, X); o.y = GP(q, y, y + uy * up, by, Y); };
    // out of the cell first (OUT seconds for its own length and a little), then ever faster
    const OUT = Math.min(0.5, d * 0.3), q0 = Math.min(0.3, 1.2 * L / (3 * up)), k = Math.min(1, t / d), w = Math.min(1, t / OUT), e = t < OUT ? q0 * w * w : q0 + (1 - q0) * Math.pow((t - OUT) / (d - OUT || 1), 1.55), q = Math.min(1, e);
    // the cell: a flash, jets of white to both sides, a cloud that stays over the deck and drifts off
    if (!jet && t < 0.45) { soft(ctx, 'glow', x, y, L * (1 + 0.5 * Math.sin(now * 0.05)), 0.95 * (1 - t / 0.45)); soft(ctx, 'fire' + (now / 60 | 0) % 3, x, y, L * 0.55, 0.9 * (1 - t / 0.45)); }
    for (let i = jet ? 9 : 0; i < 9; i++) { const a = t - i * 0.05, v = a / 1.15; if (v <= 0 || v >= 1) continue; const s = i % 2 ? 1 : -1, o = L * (0.35 + 0.9 * rnd(seed, i)) * (1 - (1 - v) * (1 - v)) * s, jx = ram ? -ux * Math.abs(o) * 1.5 - uy * o * 0.35 : o, jy = ram ? -uy * Math.abs(o) * 1.5 + ux * o * 0.35 : -L * (0.1 + 0.5 * rnd(seed, i + 9)) * v; soft(ctx, 'white' + i % 3, x + jx, y + jy, L * (0.25 + 0.5 * v), 0.7 * Math.min(1, v * 8) * (1 - v)); }
    // the smoke it leaves on its way: thick where it was slow, thin later on, gone soon after
    const n = 20, fade = Math.max(0, 1 - old / 0.45), from = Math.max(0, q - Math.max(0.3, 5 * zz / (D + 2 * up))); ctx.strokeStyle = '#eef2f5'; ctx.lineCap = 'butt';
    if (fade > 0) { at(q, HM); let px = HM.x, py = HM.y; for (let i = 1; i <= n; i++) { const r = q + (from - q) * i / n; at(r, HM); ctx.globalAlpha = 0.65 * fade * (1 - i / (n + 1)); ctx.lineWidth = Math.max(0.8, L * (ram ? 0.07 : 0.11) * (1 + 0.5 * i / n + 0.9 * Math.max(0, 1 - r * 4))); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(HM.x, HM.y); ctx.stroke(); px = HM.x; py = HM.y; } }
    if (k < 1) {
      at(q, HM); const hx = HM.x, hy = HM.y; at(Math.min(1, q + 0.02), HM); const a = q < 0.001 ? Math.atan2(uy, ux) : Math.atan2(HM.y - hy, HM.x - hx) || 0, cut = !jet && t < OUT * 1.3; ctx.globalAlpha = 1;
      if (cut) { const W = 40 * L, r = Math.atan2(uy, ux), c = Math.cos(r), s = Math.sin(r); ctx.save(); ctx.beginPath(); ctx.moveTo(x - s * W, y + c * W); ctx.lineTo(x - s * W + c * W, y + c * W + s * W); ctx.lineTo(x + s * W + c * W, y - c * W + s * W); ctx.lineTo(x + s * W, y - c * W); ctx.closePath(); ctx.clip(); }   // what is still in the cell is not seen
      const m = cut ? 0.5 * Math.max(0, 1 - Math.max(0, t - OUT) / (OUT * 0.3)) : 0, rx = hx - Math.cos(a) * L * m, ry = hy - Math.sin(a) * L * m;
      soft(ctx, 'glow', rx - Math.cos(a) * L * 0.5, ry - Math.sin(a) * L * 0.5, L * 0.9, 0.75); flame(ctx, rx - Math.cos(a) * L * 0.4, ry - Math.sin(a) * L * 0.4, a, L * 1.15, L * 0.18, now, dpr); ctx.globalAlpha = 1; show(ctx, 'samm', p, rx, ry, L, a, dpr); if (cut) ctx.restore();
    } else if (old < 0.6) blast(ctx, X, Y, within(L * (hit ? 0.7 : 0.4), 2.5, 20), old / 0.6, seed, hit && L > 10 ? 6 : 0, false);
    ctx.globalAlpha = 1;
  };
  // ---------------------------------------------------------------- blasts
  // k 0..1; r: how far the fire reaches (screen pixels); o: { smoke, sparks, sea, seed }
  // (1.1.2027, Lenno: «it must not lag because of this») more than four blasts in one picture: the further ones with half the parts
  let bsN = 0, bsT = -1; const BUSY = function () { return bsT === R.now ? ++bsN > 4 : (bsT = R.now, bsN = 1, false); };
  function blast(ctx, x, y, r, k, seed, sparks, sea) {
    soften(); ctx.imageSmoothingEnabled = true;
    if (r < 3.2) { const f = 1 - k; if (k < 0.35) soft(ctx, 'glow', x, y, r * 1.8, 0.9 * (1 - k / 0.35)); soft(ctx, 'grey0', x, y - r * k, r * (0.8 + k), 0.45 * f); ctx.globalAlpha = 1; return; }
    const many = G.PIX_STYLE.rework && BUSY(), e = 1 - Math.pow(1 - k, 2.4), S = many ? 3 : 6, FI = many ? 2 : 5; if (many) sparks = 0;
    for (let i = 0; i < S; i++) {   // smoke, rising and drifting off
      const t = within((k - 0.06 - i * 0.02) / 0.9, 0, 1); if (t <= 0) continue; const a = rnd(seed, i) * TAU, d = r * 0.55 * Math.sqrt(t);
      soft(ctx, (i % 3 ? 'dark' : 'grey') + i % 3, x + Math.cos(a) * d + r * 0.35 * t, y + Math.sin(a) * d * 0.7 - r * 0.95 * t, r * (0.38 + 0.62 * t), 0.72 * Math.min(1, t * 6) * Math.pow(1 - t, 1.3));
    }
    if (sea && k < 0.7) soft(ctx, 'foam', x, y, r * (0.7 + 1.5 * e), 0.6 * (1 - k / 0.7));
    if (k < 0.5) { const q = k / 0.5; for (let i = 0; i < FI; i++) { const a = rnd(seed, i + 20) * TAU, d = r * 0.42 * e; soft(ctx, 'fire' + i % 3, x + Math.cos(a) * d, y + Math.sin(a) * d - r * 0.25 * q, r * (0.3 + 0.32 * e), 0.95 * (1 - q)); } soft(ctx, 'glow', x, y, r * 1.5, 0.75 * (1 - q)); }
    if (k < 0.1) soft(ctx, 'flash', x, y, r * 1.1, 1 - k / 0.1);
    if (sparks && k < 0.55) {
      const q = k / 0.55, qe = 1 - (1 - q) * (1 - q); ctx.globalAlpha = 0.9 * (1 - q); ctx.lineWidth = Math.max(0.8, r * 0.035); ctx.strokeStyle = '#ffcf87'; ctx.beginPath();
      for (let i = 0; i < sparks; i++) { const a = rnd(seed, i + 50) * TAU, d = r * (0.6 + 1.1 * rnd(seed, i + 70)) * qe, dy = r * 0.7 * q * q, l = r * 0.16 * (1 - q), c = Math.cos(a), s = Math.sin(a) * 0.8; ctx.moveTo(x + c * d, y + s * d + dy); ctx.lineTo(x + c * (d + l), y + s * (d + l) + dy); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  R.blast = blast;
  R.splash = function (ctx, x, y, r, k) { soften(); ctx.imageSmoothingEnabled = true; soft(ctx, 'foam', x, y, r * (0.5 + 1.1 * k), 0.8 * (1 - k)); const h = Math.sin(Math.PI * Math.min(1, k * 1.25)); for (let i = 0; i < 3; i++) soft(ctx, 'white' + i, x + (i - 1) * r * 0.16, y - r * h * (0.4 + 0.5 * i), r * (0.42 - i * 0.07), 0.8 * h * (1 - k)); ctx.globalAlpha = 1; };
  // A ship going down (s: the ship as it was shown, or none): the hit, the magazine a moment later, the hull breaks
  // in two, both ends list and slide under, burning oil and foam stay a while
  R.shipBoom = function (ctx, x, y, a, zz, k, seed, dpr, s) {
    soften(); const kind = s ? R.kind(s) : 'war0', L = s ? R.len(kind, zz) : Math.max(11, 3.2 * zz), r = Math.max(L * 0.3, 0.75 * zz), ca = Math.cos(a), sa = Math.sin(a), big = L > 20;
    const at = function (d, w) { return [x + ca * d * L - sa * (w || 0) * L, y + sa * d * L + ca * (w || 0) * L]; };
    if (big) {
      soft(ctx, 'foam', x, y, L * (0.3 + 0.25 * k), 0.26 * Math.min(1, k * 6) * (1 - k));
      const o = within((k - 0.1) / 0.2, 0, 1) * (1 - within((k - 0.75) / 0.25, 0, 1));   // the oil
      for (let i = 0; i < 4; i++) { const q = at((rnd(seed, i) - 0.5) * 0.7, (rnd(seed, i + 7) - 0.5) * 0.2); soft(ctx, 'dark' + i % 3, q[0], q[1], L * (0.1 + 0.1 * k), 0.4 * o); }
      const br = within((k - 0.14) / 0.5, 0, 1), e = br * br * (3 - 2 * br), sink = within((k - 0.24) / 0.5, 0, 1);
      if (sink < 1) for (const h of [1, -1]) {   // both halves: apart, turned, smaller and paler as they go under
        const b = a + h * 0.42 * e * (h > 0 ? 1 : 0.7), X = x + ca * h * L * 0.1 * e, Y = y + sa * h * L * 0.1 * e, c = Math.cos(b) * dpr, n = Math.sin(b) * dpr, l = L * (1 - 0.16 * sink);
        ctx.save(); ctx.setTransform(c, n, -n, c, X * dpr, Y * dpr); ctx.beginPath(); if (br > 0) { ctx.moveTo(0, -L * 0.3); ctx.lineTo(h * L * 0.025, -L * 0.04); ctx.lineTo(-h * L * 0.012, L * 0.03); ctx.lineTo(0, L * 0.3); ctx.lineTo(h * L, L * 0.3); ctx.lineTo(h * L, -L * 0.3); } else ctx.rect(h > 0 ? 0 : -L, -L * 0.3, L, L * 0.6); ctx.clip(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = 1 - sink; show(ctx, kind, s ? s.owner : null, X, Y, l, b, dpr); ctx.globalAlpha = 0.75 * sink * (1 - sink); show(ctx, kind, s ? s.owner : null, X, Y, l, b, dpr, 2); ctx.restore();
      }
      for (let i = 0; i < 5; i++) { const t = (k * 3 + i * 0.2) % 1, q = at((rnd(seed, i + 20) - 0.5) * 0.5, (rnd(seed, i + 30) - 0.5) * 0.12), f = o * (0.6 + 0.4 * rnd(i, (k * 60) | 0)); soft(ctx, 'fire' + i % 3, q[0], q[1], L * 0.07 * f, 0.7 * f); soft(ctx, 'dark' + i % 3, q[0] + L * 0.1 * t, q[1] - L * 0.3 * t, L * (0.05 + 0.1 * t), 0.45 * o * (1 - t)); }
    }
    if (k < 0.45) { const q = at(0.1); blast(ctx, q[0], q[1], r * 0.8, k / 0.45, seed, big ? 8 : 0, true); }
    if (k > 0.12 && k < 0.72) { const q = at(-0.05); blast(ctx, q[0], q[1], r * (kind === 'war1' || kind === 'war3' ? 1.5 : 1.15), (k - 0.12) / 0.6, seed + 5, big ? 14 : 0, false); }
    if (big && k > 0.3 && k < 0.7) { const q = at(-0.3); blast(ctx, q[0], q[1], r * 0.6, (k - 0.3) / 0.4, seed + 9, 5, false); }
    ctx.globalAlpha = 1;
  };
  // an atom or hydrogen bomb: flash, fireball, the pressure wave over the ground, the stem and the rolling cap
  R.nuke = function (ctx, x, y, r, t, T, big, cw, ch) {
    soften(); ctx.imageSmoothingEnabled = true;
    const end = within((T - t) / (T * 0.4), 0, 1), RB = Math.max(6, r);
    if (x < -2 * RB || y < -RB || x > cw + 2 * RB || y > ch + 3 * RB) return;
    if (t < 0.5 && big) { ctx.globalAlpha = 0.4 * (1 - t / 0.5); ctx.fillStyle = '#fff8e6'; ctx.fillRect(0, 0, cw, ch); }
    const wv = within(t / 1.5, 0, 1), we = 1 - (1 - wv) * (1 - wv);
    if (wv < 1) {   // the wave: a soft pale ring, thin and flat
      const q = RB * (0.2 + 1.25 * we); ctx.globalAlpha = 0.3 * (1 - wv); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, RB * 0.1 * (1 - wv * 0.6)); ctx.beginPath(); ctx.ellipse(x, y, q, q * 0.92, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 0.5 * (1 - wv); ctx.lineWidth = Math.max(0.8, RB * 0.012); ctx.stroke();
    }
    const far = RB < 22, N = far ? 6 : big ? 18 : 14, gr = 1 - Math.pow(1 - within(t / 2.6, 0, 1), 2.2), heat = within(1 - (t - 0.25) / 2.2, 0, 1);
    const H = RB * (big ? 1.25 : 1.05) * gr, capW = RB * (0.2 + 0.42 * gr), roll = t * 0.55;
    for (let i = 0; i < N; i++) { const a = (i + 0.7 * rnd(i, 8)) / N * TAU, d = RB * (0.2 + 0.5 * we) * (0.6 + 0.6 * rnd(i, 4)); soft(ctx, 'dust' + i % 3, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55, RB * (0.17 + 0.17 * gr) * (0.7 + 0.6 * rnd(i, 5)), 0.5 * end * Math.min(1, t * 2.5) * (1 - 0.35 * gr)); }
    if (t > 0.35) {   // the stem
      const s = Math.min(1, (t - 0.35) / 0.8), m = far ? 4 : 11;
      for (let i = 0; i < m; i++) { const q = i / (m - 1), w = RB * (0.23 - 0.08 * Math.sin(Math.PI * q)) * (0.7 + 0.3 * gr); soft(ctx, (heat > 0.5 && q > 0.3 ? 'fire' : 'ash') + i % 3, x + Math.sin(i * 2.1 + t) * w * 0.16, y - H * q * 0.92, w, 0.85 * s * end); }
      for (let i = 0; i < (far ? 0 : 5); i++) { const a = i * 1.257; soft(ctx, 'dust' + i % 3, x + Math.cos(a) * RB * 0.2, y + Math.sin(a) * RB * 0.08, RB * 0.17, 0.6 * s * end); }
    }
    // the cap: a ring of billows turning over, darker below, still glowing from inside
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) {
      const a = i / N * TAU + 0.2, back = Math.sin(a) < 0; if (back !== (pass === 0)) continue;
      const w = capW * (0.78 + 0.12 * Math.sin(roll * 2 + i * 1.7)), X = x + Math.cos(a) * w, Y = y - H + Math.sin(a) * w * 0.42, q = RB * (0.17 + 0.12 * gr) * (0.85 + 0.3 * rnd(i, 6));
      soft(ctx, 'ash' + i % 3, X, Y, q, 0.9 * end * Math.min(1, t * 3)); if (heat > 0) soft(ctx, 'fire' + (i + 1) % 3, X, Y + q * 0.18, q * 0.92, 0.9 * heat * end);
    }
    soft(ctx, 'ash1', x, y - H - capW * 0.2, capW * 0.85, 0.95 * end * Math.min(1, t * 3)); if (!far) { soft(ctx, 'ash0', x - capW * 0.36, y - H - capW * 0.3, capW * 0.5, 0.8 * end * gr); soft(ctx, 'ash2', x + capW * 0.34, y - H - capW * 0.24, capW * 0.5, 0.8 * end * gr); }
    if (heat > 0) { soft(ctx, 'fire0', x, y - H, capW * 0.9, 0.85 * heat * end); soft(ctx, 'glow', x, y - H, capW * 1.9, 0.6 * heat); }
    if (t < 0.9) { soft(ctx, 'flash', x, y - H * 0.6, RB * (0.55 + 0.5 * t), 1 - t / 0.9); }
    ctx.globalAlpha = 1;
  };
  // the smoke of a rocket along the points of its way: { x, y, age 0..1, w }
  R.puff = function (ctx, x, y, r, al, i) { soft(ctx, 'white' + i % 3, x, y, r, al); };
  R.soften = soften; R.soft = soft; R.SOFT = SOFT;
  // a shot leaving a barrel: a short tongue of fire and a wisp of smoke
  R.muzzle = function (ctx, x, y, a, r, k, dpr, now) { soften(); ctx.imageSmoothingEnabled = true; if (k < 0.45) { flame(ctx, x, y, a + Math.PI, r * 1.6, r * 0.32, now, dpr); soft(ctx, 'glow', x, y, r * 0.9, 0.5 * (1 - k / 0.45)); } soft(ctx, 'white1', x + Math.cos(a) * r * (0.6 + k), y + Math.sin(a) * r * (0.6 + k), r * (0.25 + 0.5 * k), 0.4 * (1 - k)); ctx.globalAlpha = 1; };
})();
