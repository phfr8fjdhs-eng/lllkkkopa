// Steam version only: what the bombs leave in the ground (the rules: src/06t_krater.js). The craters are the ones of
// src/06z_steam_fx.js (`scar`), here the poisoned land of nuclear weapons, its fumes, and the goal of one still in the air.
// Display only; with the effects off (G.Steam.fxStaerke 0) src/06t_krater.js draws as in the browser.
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam, H = G.Krater, UT = G.UT, F = Z && Z.FX, TAU = Math.PI * 2, within = G.within; if (!F || !H || !UT) return;
  const TILE = 512, SPAN = 13;   // the texture of the ground: points, and how many fields it covers
  let TEX = null, NA = null, NB = null;
  // noise that repeats after n steps, on 256 x 256 points
  const wrap = function (oct, seed) {
    const A = new Float32Array(65536), h = function (x, y, s) { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }; let sum = 0;
    for (const [n, w] of oct) { sum += w; const L = new Float32Array(n * n); for (let i = 0; i < L.length; i++) L[i] = h(i % n, i / n | 0, seed + n); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const X = x * n / 256, Y = y * n / 256, i = X | 0, j = Y | 0, a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), i2 = (i + 1) % n, j2 = (j + 1) % n; A[y * 256 + x] += w * ((L[j * n + i] * (1 - u) + L[j * n + i2] * u) * (1 - v) + (L[j2 * n + i] * (1 - u) + L[j2 * n + i2] * u) * v); } }
    for (let i = 0; i < 65536; i++) A[i] /= sum; return A;
  };
  const look = function (A, x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = (j & 255) << 8, b = (j + 1 & 255) << 8, p = i & 255, q = i + 1 & 255; return (A[a + p] * (1 - u) + A[a + q] * u) * (1 - v) + (A[b + p] * (1 - u) + A[b + q] * u) * v; };
  function texture() {   // grey ash with a relief of its own, sulphur-yellow crusts, thin dark cracks
    NA = wrap([[4, 1], [8, 0.8], [16, 0.5], [32, 0.3]], 3); NB = wrap([[16, 1], [32, 0.9], [64, 0.7], [128, 0.5]], 8); TEX = document.createElement('canvas'); TEX.width = TEX.height = TILE; const c = TEX.getContext('2d'), im = c.createImageData(TILE, TILE), D = im.data, q = 256 / TILE;
    const crust = function (x, y) { return within((look(NA, x, y) * 0.86 + look(NB, x, y) * 0.14 - 0.5) / 0.16, 0, 1); }, hi = function (x, y) { return look(NB, x, y) * 0.55 + look(NA, x * 2, y * 2) * 0.6 + 0.16 * crust(x, y); };
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const X = x * q, Y = y * q, i = 4 * (y * TILE + x), s = crust(X, Y), l = within(0.8 + 3.1 * (hi(X + 0.7, Y + 0.7) - hi(X - 0.7, Y - 0.7)), 0.35, 1.6), n = look(NB, X * 2 + 31, Y * 2 + 7), cr = Math.abs(look(NA, X * 2 + 90, Y * 2 + 50) - 0.5) < 0.012 ? 0.5 : 1, ring = s > 0.05 && s < 0.6 ? 0.25 : 0;
      const A = [74 + 40 * n, 72 + 38 * n, 58 + 30 * n], C = [138 + 56 * n, 146 + 56 * n, 36 + 30 * n]; for (let j = 0; j < 3; j++) D[i + j] = within(((A[j] * (1 - s) + C[j] * s) * (1 - ring) + ring * [104, 92, 30][j]) * l * cr, 0, 255); D[i + 3] = 255 * within(0.8 + 0.4 * (n - 0.4), 0.5, 0.94);
    }
    c.putImageData(im, 0, 0);
  }
  const MASK = document.createElement('canvas');
  // the poisoned fields in the circle of one blast as one picture; o.any: is there still one
  function lay(g, o) {
    if (!TEX) texture(); const R = Math.ceil(o.R + 2), x0 = Math.floor(o.x - R), y0 = Math.floor(o.y - R), n = 2 * R + 2, W = g.W, fo = g.fallout, land = g.map.land, B = new Float32Array((n + 1) * (n + 1));
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x0 + x + i, Y = y0 + y + j; if (X >= 0 && Y >= 0 && X < W && Y < g.H && fo[Y * W + X]) s += i || j ? 1 : 2; } B[y * (n + 1) + x] = s / 10; }
    const k = Math.min(5, 300 / n), w = Math.ceil(n * k), m = MASK; m.width = m.height = w; const c = m.getContext('2d'), im = c.createImageData(w, w), D = im.data; let any = 0;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {   // (a field's middle lies half a step in)
      const fx = Math.max(0, x / k - 0.5), fy = Math.max(0, y / k - 0.5), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, a = j * (n + 1) + i, p = (B[a] * (1 - u) + B[a + 1] * u) * (1 - v) + (B[a + n + 1] * (1 - u) + B[a + n + 2] * u) * v; if (p < 0.05) continue;
      const tx = x0 + (x / k | 0), ty = y0 + (y / k | 0); if (tx < 0 || ty < 0 || tx >= W || ty >= g.H || !land[ty * W + tx]) continue; any++;
      const t = -0.06 + 0.5 * (look(NA, (x0 + x / k) * 6, (y0 + y / k) * 6) * 0.72 + look(NB, (x0 + x / k) * 5, (y0 + y / k) * 5) * 0.28), d = Math.hypot(x0 + x / k - o.x, y0 + y / k - o.y) / o.R; D[4 * (y * w + x) + 3] = 255 * within((p - t) / 0.22, 0, 1) * (1 - 0.3 * d * d);
    }
    o.any = any > 0; if (!o.any) return; c.putImageData(im, 0, 0);
    const K = Math.min(26, 1100 / n), S = Math.ceil(n * K), cv = o.gift || (o.gift = document.createElement('canvas')); cv.width = cv.height = S; const q = cv.getContext('2d'), f = SPAN * K / TILE; q.imageSmoothingQuality = 'high';
    q.save(); q.scale(f, f); const mx = ((x0 % SPAN) + SPAN) % SPAN * TILE / SPAN, my = ((y0 % SPAN) + SPAN) % SPAN * TILE / SPAN; q.translate(-mx, -my); q.fillStyle = q.createPattern(TEX, 'repeat'); q.fillRect(mx, my, S / f, S / f); q.restore();
    q.globalCompositeOperation = 'destination-in'; q.drawImage(m, 0, 0, w / k * K, w / k * K); q.globalCompositeOperation = 'source-over'; o.gx = x0; o.gy = y0; o.gn = S / K;
  }
  // under the craters; also lets the fumes rise
  F.under = function (ctx, v, g, z, ox, oy, now) {
    const T = g.ticks, a0 = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled; let made = 0;
    for (const o of H.list) {
      if (!o.nu || !o.any || T < o.t) continue; const x = (o.x + 0.5) * z + ox, y = (o.y + 0.5) * z + oy, r = (o.R + 2) * z; if (r < 2 || x < -r || y < -r || x > v.cw + r || y > v.ch + r) continue;
      if (o.giftN !== g.falloutCount && (!o.gift || now - o.giftT > 1500 || now < o.giftT) && !made) { made++; lay(g, o); o.giftN = g.falloutCount; o.giftT = now; }
      if (!o.gift || !o.any) continue; ctx.imageSmoothingEnabled = true; ctx.globalAlpha = a0 * within((T - o.t) / 25, 0, 1); ctx.drawImage(o.gift, o.gx * z + ox, o.gy * z + oy, o.gn * z, o.gn * z);
      if (z * (g.S || 1) > 3.2 && F.P) for (let n = F.rate(within(o.R * z / 60, 1, 7)); n > 0; n--) {   // fumes: they creep over the ground and drift off
        const a = F.rnd() * TAU, d = o.R * 0.9 * Math.sqrt(F.rnd()), X = o.x + Math.cos(a) * d, Y = o.y + Math.sin(a) * d, i = Math.round(Y) * g.W + Math.round(X); if (!g.fallout[i]) continue; const s = within(o.R * 0.2, 1, 5), l = F.rr(0.75, 1.1);
        F.at(X, Y, s, 3); F.P(1, F.K.PUFF, 0, F.rr(5, 9), 0, 0, s * F.rr(0.08, 0.3), s * F.rr(0.02, 0.2), 0.1, s * 0.35, s * F.rr(1.1, 2), F.rnd() * TAU, F.rr(-0.12, 0.12), -1, F.rr(0.13, 0.26), 0.66 * l, 0.72 * l, 0.24 * l, 1.2);
      }
    }
    ctx.globalAlpha = a0; ctx.imageSmoothingEnabled = sm;
  };
  const ground0 = H.ground; H.ground = function (ctx, g, z, ox, oy, cw, ch, now, near) {
    if (!F.on) return ground0.apply(this, arguments);   // (else only the signs from afar: ground and craters lie in F.under and `scar`)
    if (!near) for (const o of H.list) { if (!o.nu || !o.any || g.ticks - o.t < 60 || o.R * z < 5) continue; const x = (o.x + 0.5) * z + ox, y = (o.y + 0.5) * z + oy; if (x > -20 && y > -20 && x < cw + 20 && y < ch + 20) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 1; ctx.beginPath(); H.sign(ctx, x, y, within(o.R * z * 0.3, 6, 13)); ctx.restore(); } }
  };
  // what a blast leaves: a nuclear weapon its great crater, a bomb on a building smaller ones beside it
  const boom0 = H.boom; H.boom = function (g, f) {
    const n = H.list.length, last = n ? H.list[n - 1] : null; boom0.call(this, g, f); if (!F.on || !F.scar) return; let i = H.list.length - 1; const one = [];
    while (i >= 0 && H.list[i] !== last && one.length < 7) one.push(H.list[i--]);
    for (const o of one) if (o.nu) F.scar(o.x, o.y, f.r * 1.05 * 1.12, 0, 1, 1); else if (one.length > 2 && !f.row && !f.streu) F.scar(o.x, o.y, o.r * 2.3, 0, 0.95, 0, 0.1);
  };

  // twelve missiles at one place: one circle, that of the first (else they add up to a solid red disc)
  const ONE = new Set(); let oneT = 0; Z.twice = function (g, u, now) { if (now !== oneT) { oneT = now; ONE.clear(); } const k = (u.dy * g.W + u.dx) * 64 + (u.type * 2 | 0); if (ONE.has(k)) return true; ONE.add(k); return false; };

  // ---------------------------------------------------------------- where a nuclear weapon will land, with the seconds left
  // a dark field in it, a ring of ticks that runs off with the time, brackets that close in, the number large
  H.aim = function (ctx, x, y, rin, rgb, sec, name) {
    const t = (F.clock === undefined ? performance.now() : F.clock) / 1000, r = Math.max(rin * 0.9, 26), hot = sec < 4, col = function (a) { return 'rgba(' + (hot ? '255,74,48' : rgb) + ',' + a + ')'; }, beat = 1 - sec % 1; ctx.save(); ctx.translate(x, y); ctx.lineCap = 'butt'; ctx.imageSmoothingEnabled = true;
    const q = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.12); q.addColorStop(0, 'rgba(8,8,11,.72)'); q.addColorStop(0.72, 'rgba(12,9,10,.46)'); q.addColorStop(0.9, col(0.3)); q.addColorStop(1, col(0)); ctx.fillStyle = q; ctx.beginPath(); ctx.arc(0, 0, r * 1.12, 0, TAU); ctx.fill();
    const lw = within(r * 0.03, 1.4, 5); ctx.lineWidth = lw + 2; ctx.strokeStyle = 'rgba(6,6,9,.7)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.lineWidth = lw; ctx.strokeStyle = col(0.95); ctx.stroke();
    // sixty ticks: those still bright are the seconds left (a whole round: 20 s)
    const n = r < 60 ? 40 : 60, left = within(sec / 20, 0, 1), a1 = r * 0.93, a0 = r * 0.84; for (let p = 0; p < 2; p++) { ctx.beginPath(); for (let i = 0; i < n; i++) if ((i / n < left) === (p > 0)) { const a = -Math.PI / 2 + (i + 0.5) / n * TAU, c = Math.cos(a), s = Math.sin(a), e = i % 5 ? a0 + (a1 - a0) * 0.35 : a0; ctx.moveTo(c * e, s * e); ctx.lineTo(c * a1, s * a1); } ctx.lineWidth = within(r * 0.022, 1.2, 4); ctx.strokeStyle = p ? '#fff4e2' : 'rgba(255,255,255,.16)'; ctx.stroke(); }
    // four brackets close in with every second, a thin ring turns
    const b = r * (1.2 + 0.16 * (1 - beat * beat)); ctx.lineWidth = lw * 1.5; ctx.strokeStyle = col(0.55 + 0.45 * beat); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; ctx.beginPath(); ctx.arc(0, 0, b, a - 0.2, a + 0.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(Math.cos(a) * b, Math.sin(a) * b); ctx.lineTo(Math.cos(a) * b * 0.93, Math.sin(a) * b * 0.93); ctx.stroke(); }
    if (r > 40) { ctx.lineWidth = Math.max(1, lw * 0.45); ctx.strokeStyle = col(0.75); for (let i = 0; i < 3; i++) { const a = t * 0.5 + i * TAU / 3; ctx.beginPath(); ctx.arc(0, 0, r * 0.76, a, a + 1.5); ctx.stroke(); } }
    const fs = within(r * 0.74, 20, 96), s = String(Math.max(0, Math.ceil(sec - 0.05))); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.font = '800 ' + fs.toFixed(0) + 'px Barlow, "Segoe UI", sans-serif'; const up = name && r > 44 ? -fs * 0.1 : fs * 0.04;
    ctx.shadowColor = hot ? 'rgba(255,60,30,.9)' : 'rgba(0,0,0,.8)'; ctx.shadowBlur = fs * 0.22; ctx.fillStyle = hot ? '#ff8a66' : '#fff'; ctx.lineWidth = Math.max(3, fs * 0.09); ctx.strokeStyle = 'rgba(8,8,10,.85)'; ctx.strokeText(s, 0, up); ctx.fillText(s, 0, up);
    if (name && r > 44) { ctx.shadowBlur = 0; ctx.font = '700 ' + within(r * 0.13, 12, 17).toFixed(0) + 'px Barlow, "Segoe UI", sans-serif'; ctx.lineWidth = 3; ctx.strokeText(name, 0, up + fs * 0.62); ctx.fillStyle = '#ffe9c9'; ctx.fillText(name, 0, up + fs * 0.62); }
    ctx.restore();
  };
})();
