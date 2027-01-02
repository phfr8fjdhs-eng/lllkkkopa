// Pixel version, «Ernster Look» (2.1.2027, Lenno: «the crosshairs, the arrows of the ships and the bombs, the lines and the
// circles look sloppy; arcade like a military simulation»; doku/stil.md): one language for everything that is drawn on the map
// as an instrument. Fine unbroken lines over a dark under-line, marks like on a scale at circles, corners round a target,
// small square plates for words. Only with G.Ernst.on; without it every caller draws as before.
(function (G) {
  'use strict';
  const L = G.Linien = {}, TAU = 6.283185, DARK = 'rgba(9,13,15,', within = G.within;
  // the tones, as «r,g,b»
  const T = L.TONE = { own: '156,198,214', ally: '212,190,116', foe: '222,98,78', gold: '214,178,96', ok: '138,192,148', plain: '224,230,226', fire: '226,142,90', dim: '160,170,168' };
  L.on = function () { return !!G.Ernst && G.Ernst.on; };
  const col = function (c, a) { return 'rgba(' + (T[c] || c) + ',' + a + ')'; };
  // any css colour «rgb(…)» or «#rrggbb» as «r,g,b»
  L.rgb = function (c) { if (T[c]) return T[c]; if (c[0] === '#') { const n = parseInt(c.length === 4 ? c.replace(/[0-9a-f]/gi, '$&$&').slice(1) : c.slice(1), 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); } return c.replace(/^rgba?\(|\)$/g, '').split(',').slice(0, 3).join(','); };
  // the path that is open now: a dark under-line, then the fine line
  L.rim = function (ctx, c, a, w) {
    w = w || 1.3; ctx.setLineDash([]); ctx.lineWidth = w + 2; ctx.strokeStyle = DARK + (0.42 * a).toFixed(3) + ')'; ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = col(c, a); ctx.stroke();
  };
  // A circle of reach. o: a strength, soft (a quiet one: no scale), fill, name (its plate), at (where, radians), turn (the scale wanders)
  L.ring = function (ctx, x, y, r, c, o) {
    o = o || {}; const a = o.a === undefined ? 0.85 : o.a; if (r < 3) return;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); if (o.fill) { ctx.fillStyle = col(c, o.fill); ctx.fill(); } L.rim(ctx, c, o.soft ? a * 0.6 : a, o.soft ? 1 : 1.3);
    if (!o.soft && r > 16) L.scale(ctx, x, y, r, c, a, o.turn || 0);
    if (o.name && r > 26) { const w = o.at === undefined ? -0.9 : o.at; L.tag(ctx, o.name, x + Math.cos(w) * r, y + Math.sin(w) * r, c, { left: Math.cos(w) < -0.2, mid: Math.abs(Math.cos(w)) <= 0.2 }); }
  };
  // the scale on the inside of a circle: every 30 degrees a mark, every 90 a long one, between them fine ones on a large circle
  L.scale = function (ctx, x, y, r, c, a, turn) {
    const n = r > 90 ? 72 : r > 40 ? 24 : 12, big = n / 4, s = within(r * 0.07, 3, 9);
    ctx.beginPath(); for (let i = 0; i < n; i++) { const w = turn + i * TAU / n, e = i % big === 0 ? s * 1.5 : i % (n / 12) === 0 ? s : s * 0.45, u = Math.cos(w), v = Math.sin(w); ctx.moveTo(x + u * r, y + v * r); ctx.lineTo(x + u * (r - e), y + v * (r - e)); }
    ctx.lineCap = 'butt'; ctx.lineWidth = 1; ctx.strokeStyle = col(c, a * 0.75); ctx.stroke();
  };
  // four corners round something picked or aimed at, s: half the side
  L.box = function (ctx, x, y, s, c, a, w) {
    const e = s * 0.42; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const u = i & 1 ? 1 : -1, v = i & 2 ? 1 : -1; ctx.moveTo(x + u * s, y + v * (s - e)); ctx.lineTo(x + u * s, y + v * s); ctx.lineTo(x + u * (s - e), y + v * s); }
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; L.rim(ctx, c, a === undefined ? 0.95 : a, w || 1.5);
  };
  // a target: a thin circle broken by four marks that point in, a dot in the middle
  L.aim = function (ctx, x, y, r, c, a) {
    a = a === undefined ? 0.95 : a; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const w = i * TAU / 4; ctx.moveTo(x + Math.cos(w + 0.3) * r, y + Math.sin(w + 0.3) * r); ctx.arc(x, y, r, w + 0.3, w + TAU / 4 - 0.3); ctx.moveTo(x + Math.cos(w) * r * 0.5, y + Math.sin(w) * r * 0.5); ctx.lineTo(x + Math.cos(w) * r * 1.35, y + Math.sin(w) * r * 1.35); }
    ctx.lineCap = 'butt'; L.rim(ctx, c, a, 1.4); ctx.fillStyle = col(c, a); ctx.fillRect(x - 1.25, y - 1.25, 2.5, 2.5);
  };
  // a place to go to: a small open diamond
  L.point = function (ctx, x, y, c, a) { const s = 5; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); ctx.fillStyle = DARK + 0.75 * a + ')'; ctx.fill(); ctx.lineJoin = 'miter'; L.rim(ctx, c, a, 1.4); };
  // A way (points [x, y]): a fine line, on it small heads that drift the way it goes. o: now (they move), gap, soft (no heads), bare (only the heads), cut
  // (so much is left out at both ends, for what stands there)
  L.way = function (ctx, pts, c, a, o) {
    o = o || {}; if (pts.length < 2) return; ctx.beginPath(); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    let all = 0; for (let i = 1; i < pts.length; i++) all += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const cut = o.cut && all > 3 * o.cut ? o.cut : 0;
    const cutAt = function (i, j) { const d = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]), k = d > cut ? cut / d : 0; return [pts[i][0] + (pts[j][0] - pts[i][0]) * k, pts[i][1] + (pts[j][1] - pts[i][1]) * k]; }, n = pts.length, p0 = cutAt(0, 1), p1 = cutAt(n - 1, n - 2);
    ctx.moveTo(p0[0], p0[1]); for (let i = 1; i < n - 1; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(p1[0], p1[1]); if (!o.bare) L.rim(ctx, c, o.soft ? a * 0.55 : a * 0.8, o.w || (o.soft ? 1 : 1.3));
    if (o.soft || all < 26) return; const gap = o.gap || 54, h = 4.2; let at = gap * (0.5 + (o.now ? (o.now / 2400) % 1 - 0.5 : 0)), run = 0; if (all > gap * 80) return;
    ctx.beginPath(); for (let i = 1; i < n; i++) {
      const q = pts[i - 1], e = pts[i], d = Math.hypot(e[0] - q[0], e[1] - q[1]); if (d < 1e-6) continue; const u = (e[0] - q[0]) / d, v = (e[1] - q[1]) / d;
      for (; at <= run + d; at += gap) { if (at < cut + 6 || at > all - cut - 6) continue; const x = q[0] + u * (at - run), y = q[1] + v * (at - run); ctx.moveTo(x + u * h, y + v * h); ctx.lineTo(x - u * h * 0.8 - v * h * 0.75, y - v * h * 0.8 + u * h * 0.75); ctx.lineTo(x - u * h * 0.8 + v * h * 0.75, y - v * h * 0.8 - u * h * 0.75); ctx.closePath(); } run += d;
    }
    ctx.lineWidth = 2; ctx.strokeStyle = DARK + 0.5 * a + ')'; ctx.stroke(); ctx.fillStyle = col(c, a); ctx.fill();
  };
  // A plate with words: square, dark, a bar in its colour at the left. (x, y): the middle of its height; o: left (it ends at x),
  // mid (x is its middle), cw (the width of the picture, it stays inside), big, sub (a second word, in the colour), bad. Returns its box
  L.tag = function (ctx, s, x, y, c, o) {
    o = o || {}; const fs = o.big ? 14 : 12, h = o.big ? 21 : 17, f = '"Barlow Condensed","Arial Narrow",sans-serif', ls = ctx.letterSpacing; ctx.font = '600 ' + fs + 'px ' + f; if (ls !== undefined) ctx.letterSpacing = '0.35px';
    const w1 = ctx.measureText(s).width, w2 = o.sub ? ctx.measureText(o.sub).width + 7 : 0, w = Math.round(w1 + w2 + 15); let X = o.mid ? x - w / 2 : o.left ? x - w - 5 : x + 5; if (o.cw) X = within(X, 5, Math.max(5, o.cw - w - 5)); X = Math.round(X); const Y = Math.round(y - h / 2);
    ctx.setLineDash([]); ctx.fillStyle = o.bad ? 'rgba(84,24,18,.94)' : 'rgba(15,20,22,.9)'; ctx.fillRect(X, Y, w, h); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(206,216,212,.22)'; ctx.strokeRect(X + 0.5, Y + 0.5, w - 1, h - 1); ctx.fillStyle = col(c, 1); ctx.fillRect(X, Y, 2.5, h);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e9ece8'; ctx.fillText(s, X + 9, Y + h / 2 + 0.75); if (o.sub) { ctx.fillStyle = col(c, 1); ctx.fillText(o.sub, X + 16 + w1, Y + h / 2 + 0.75); } if (ls !== undefined) ctx.letterSpacing = ls;
    return [X, Y, w, h];
  };
  // a number of a plan: a small square
  L.num = function (ctx, n, x, y, c) { ctx.setLineDash([]); ctx.fillStyle = 'rgba(15,20,22,.92)'; ctx.fillRect(x - 8, y - 8, 16, 16); ctx.lineWidth = 1.3; ctx.strokeStyle = col(c, 0.95); ctx.strokeRect(x - 8, y - 8, 16, 16); ctx.font = '700 12px "Barlow Condensed","Arial Narrow",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#eef0ec'; ctx.fillText(String(n), x, y + 0.75); };
  // where a bomb hits: the inner circle (nothing stands) lightly hatched by its tone, the outer one with its scale
  L.blast = function (ctx, x, y, rin, rout, c, now) {
    ctx.beginPath(); ctx.arc(x, y, rout, 0, TAU); ctx.fillStyle = col(c, 0.06); ctx.fill(); L.rim(ctx, c, 0.9, 1.3); if (rout > 16) L.scale(ctx, x, y, rout, c, 0.9, (now || 0) / 9000 % TAU);
    if (rin > 3) { ctx.beginPath(); ctx.arc(x, y, rin, 0, TAU); ctx.fillStyle = col(c, 0.13); ctx.fill(); L.rim(ctx, c, 0.65, 1); }
  };
  // the seconds until a nuclear weapon lands, for everybody: the number in the middle, its name on a plate under it
  L.count = function (ctx, x, y, r, c, sec, name) {
    const fs = Math.round(within(r * 0.62, 16, 46)), n = Math.max(0, Math.ceil(sec - 0.05)), hot = sec < 4; r = Math.max(r, fs * 0.9); L.box(ctx, x, y, Math.max(fs * 0.82, 15), hot ? 'foe' : c, 0.95, 1.6);
    ctx.font = '600 ' + fs + 'px "Barlow Condensed","Arial Narrow",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2.5, fs * 0.1); ctx.strokeStyle = DARK + '.8)'; ctx.strokeText(String(n), x, y + fs * 0.05); ctx.fillStyle = hot ? '#f08a74' : '#f1f3ef'; ctx.fillText(String(n), x, y + fs * 0.05);
    if (name) L.tag(ctx, name, x, y + Math.max(fs * 0.82, 15) + 14, c, { mid: true });
  };
  // Something that fills up round a sign: a dark track and a thin arc, in n pieces. parts: how full each piece is, 0 to 1
  L.dial = function (ctx, x, y, r, c, parts, done) {
    const n = parts.length, gap = n > 1 ? Math.min(0.16, 2.2 / n) : 0, seg = 6.2832 / n; ctx.setLineDash([]); ctx.lineCap = 'butt';
    for (let i = 0; i < n; i++) {
      const a = -1.5708 + i * seg + gap / 2, l = seg - gap, q = within(parts[i], 0, 1); ctx.beginPath(); ctx.arc(x, y, r, a, a + l); ctx.lineWidth = 3.6; ctx.strokeStyle = DARK + '.72)'; ctx.stroke();
      if (q > 0) { ctx.beginPath(); ctx.arc(x, y, r, a, a + l * q); ctx.lineWidth = 1.7; ctx.strokeStyle = col(q >= 1 ? done || c : c, 0.95); ctx.stroke(); }
    }
  };
  // An attack as an arrow on a staff map: one flat piece that fades in from its tail and ends in a slim head. pts: its way
  L.arrow = function (ctx, pts, c, w, a) {
    let all = 0; const n = pts.length; for (let i = 1; i < n; i++) all += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (n < 2 || all < 4) return;
    const H = Math.min(Math.max(13, w * 1.9), all * 0.6), W = Math.max(7, w * 0.95), half = w * 0.3, B = [], end = pts[n - 1]; let run = 0, bx = pts[0][0], by = pts[0][1];
    for (let i = 0; i < n; i++) { if (i) { const q = pts[i - 1], d = Math.hypot(pts[i][0] - q[0], pts[i][1] - q[1]); if (run + d >= all - H) { const f = (all - H - run) / Math.max(1e-6, d); bx = q[0] + (pts[i][0] - q[0]) * f; by = q[1] + (pts[i][1] - q[1]) * f; B.push([bx, by]); break; } run += d; } B.push(pts[i]); }
    const h = Math.atan2(end[1] - by, end[0] - bx), A = [], R = []; for (let i = 0; i < B.length; i++) { const p = B[Math.max(0, i - 1)], q = B[Math.min(B.length - 1, i + 1)], g = i === B.length - 1 || (p[0] === q[0] && p[1] === q[1]) ? h : Math.atan2(q[1] - p[1], q[0] - p[0]), k = half * (0.55 + 0.45 * i / Math.max(1, B.length - 1)); A.push([B[i][0] - Math.sin(g) * k, B[i][1] + Math.cos(g) * k]); R.push([B[i][0] + Math.sin(g) * k, B[i][1] - Math.cos(g) * k]); }
    ctx.globalAlpha = a; ctx.setLineDash([]); ctx.beginPath(); A.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.lineTo(bx - Math.sin(h) * W - Math.cos(h) * H * 0.16, by + Math.cos(h) * W - Math.sin(h) * H * 0.16); ctx.lineTo(end[0], end[1]); ctx.lineTo(bx + Math.sin(h) * W - Math.cos(h) * H * 0.16, by - Math.cos(h) * W - Math.sin(h) * H * 0.16); for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath();
    const t = pts[0]; let f = col(c, 0.92); if (Math.hypot(end[0] - t[0], end[1] - t[1]) > 1) { f = ctx.createLinearGradient(t[0], t[1], end[0], end[1]); f.addColorStop(0, col(c, 0.18)); f.addColorStop(0.6, col(c, 0.8)); f.addColorStop(1, col(c, 0.95)); }
    ctx.lineJoin = 'miter'; ctx.lineWidth = 2.6; ctx.strokeStyle = DARK + '.7)'; ctx.stroke(); ctx.fillStyle = f; ctx.fill(); ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(240,244,240,.38)'; ctx.stroke(); ctx.globalAlpha = 1;
  };
})(globalThis.G = globalThis.G || {});
