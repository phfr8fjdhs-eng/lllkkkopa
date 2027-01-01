// Pixel version, «Rework»: craters and poisoned land (31.12.2026, Lenno: «where an atom bomb lands the area should be
// poisoned and there should be a crater; the other rockets a small crater that goes away again»).
//   crater     that of a nuclear weapon stays for a quarter of an hour. Bombs, cruise and front missiles leave no pit but a flat
//              mark of soot where they went off in the open, which fades (1.1.2027, Lenno: their craters «looked odd»); on a
//              building nothing but its ruin. Under the buildings, so a new town simply stands on it.
//   poison     the fallout of the game (game.fallout) in the circle of a nuclear weapon: ash and yellow-green ground, field
//              by field, until somebody takes the land. Fumes drift over it when near, a sign marks it from afar.
// Only looks: remembered on the page from the effect `boom`, nothing here changes the game. Times in ticks: a pause holds.
(function (G) {
  'use strict';
  const H = G.Krater = {}, UT = G.UT, TAU = Math.PI * 2, LIST = [], MAX = 70, within = G.within;
  const SMALL = [450, 150], BIG = [9000, 600];   // ticks: how long, and how long it fades at the end
  let of = null, FUME = null;
  H.list = LIST;
  const hash = function (x, y, s) { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const noise = function (x, y, s) {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b;
  };
  const K = function (g) { return G.PixWorld ? G.PixWorld.K(g) : 4; };
  const nuclear = function (t) { return t === UT.ATOM || t === UT.HYDRO || t === UT.WARHEAD; };

  // a blast of the game (View.drawFx): what it leaves in the ground
  H.boom = function (g, f) {
    if (of !== g) { of = g; LIST.length = 0; }
    if (!f.r || f.beam) return;
    const nu = nuclear(f.t), S = g.R.structDist / 6, seed = (f.x * 73 + f.y * 151 + g.ticks) % 9973; let on = false;
    // (a hit on a building: that lies in ruins)
    if (!nu) for (const u of g.structAt.values()) if (Math.abs(u.x - f.x) < 1.5 * S && Math.abs(u.y - f.y) < 1.5 * S) { on = true; break; }
    if (on) return;
    const many = nu ? 1 : f.streu ? 6 : f.bombs && f.t === undefined ? 5 : 1, r0 = nu ? G.blastR(g.R, f.t)[0] * 0.85 : within(f.r * 0.35, 0.8 * S, 1.3 * S);
    for (let i = 0; i < many; i++) {
      const r = many > 1 ? S * (0.45 + 0.35 * hash(i, 4, seed)) : r0, w = (i + 0.7 * hash(i, 1, seed)) / many * TAU, d = many === 1 ? 0 : Math.max(S, f.r * 0.75) * Math.sqrt(hash(i, 2, seed)), x = f.x + Math.cos(w) * d, y = f.y + Math.sin(w) * d, tx = Math.round(x), ty = Math.round(y);
      if (tx < 0 || ty < 0 || tx >= g.W || ty >= g.H || !g.map.land[ty * g.W + tx]) { if (!nu) continue; }
      for (let j = LIST.length - 1; j >= 0; j--) { const o = LIST[j]; if (!o.nu && (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < r * r * (nu ? 1 : 0.4)) LIST.splice(j, 1); }   // the new one lies over it
      LIST.push({ x: x, y: y, r: r, R: nu ? f.r : 0, nu: nu, t: g.ticks + (nu ? 8 : 1), seed: seed + i, cv: null, fo: null, foN: -1, foT: 0, any: true });
    }
    while (LIST.length > MAX) { let j = LIST.findIndex(function (o) { return !o.nu; }); LIST.splice(Math.max(0, j), 1); }
  };

  // the crater itself: a bowl with a thrown-up rim, lit from the upper left, rays of earth around it; k art pixels per field
  function paint(g, o, k) {
    const n = Math.max(4, Math.round(o.r * k)), m = Math.ceil(n * 1.5), w = 2 * m + 1, h = new Float32Array(w * w), cv = document.createElement('canvas'); cv.width = cv.height = w;
    const c = cv.getContext('2d'), img = c.createImageData(w, w), D = img.data, s = o.seed, q = new Float32Array(w * w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const dx = x - m, dy = y - m, a = Math.atan2(dy, dx), e = 1 + 0.26 * (noise(Math.cos(a) * 1.7 + 9, Math.sin(a) * 1.7 + 9, s) - 0.5) + 0.12 * (noise(Math.cos(a) * 5 + 9, Math.sin(a) * 5 + 9, s + 1) - 0.5), d = Math.sqrt(dx * dx + dy * dy) / n / e;
      q[y * w + x] = d; const b = d / 0.72;
      h[y * w + x] = (b < 1 ? -(1 - b * b) * (o.nu ? 0.5 + 0.5 * Math.min(1, b * 1.6) : 1) * 0.55 : 0) + 0.34 * Math.exp(-Math.pow((d - 0.8) / 0.13, 2)) + 0.07 * noise(x * 0.35, y * 0.35, s + 2);
    }
    const FLOOR = o.nu ? [44, 40, 38] : [66, 50, 38], WALL = o.nu ? [88, 76, 62] : [104, 80, 58], EARTH = o.nu ? [112, 98, 78] : [132, 106, 78], up = n * 0.55;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, d = q[i]; if (d > 1.48) continue;
      const tx = Math.round(o.x + (x - m) / k), ty = Math.round(o.y + (y - m) / k); if (tx < 0 || ty < 0 || tx >= g.W || ty >= g.H || !g.map.land[ty * g.W + tx]) continue;
      const gx = h[y * w + Math.min(w - 1, x + 1)] - h[y * w + Math.max(0, x - 1)], gy = h[Math.min(w - 1, y + 1) * w + x] - h[Math.max(0, y - 1) * w + x];
      const lit = Math.round(within((gx + gy) * up * 0.55, -1, 1) * 3) / 3;   // (three steps to each side, as the land)
      const A = d < 0.4 ? FLOOR : d < 0.72 ? WALL : EARTH, f = lit > 0 ? 1 + 0.32 * lit : 1 + 0.42 * lit, a = Math.atan2(y - m, x - m);
      const ray = noise(Math.cos(a) * 6 + 20, Math.sin(a) * 6 + 20, s + 3), out = within((1.48 - d) / 0.55, 0, 1), al = d < 0.93 ? 1 : out * (0.25 + 0.75 * ray) > 0.34 + 0.3 * hash(x, y, s) ? 0.75 * out + 0.1 : 0;
      if (!al) continue;
      const g0 = 0.94 + 0.12 * hash(x, y, s + 4); for (let j = 0; j < 3; j++) D[i * 4 + j] = within(A[j] * f * g0, 0, 255); D[i * 4 + 3] = 255 * al;
    }
    c.putImageData(img, 0, 0); o.m = m; o.k = k; return cv;
  }
  // soot of a small blast: dark in the middle, torn at its edge, flat; the ground shows through
  function soot(g, o, k) {
    const m = Math.max(4, Math.ceil(o.r * k * 1.5)), w = 2 * m + 1, cv = document.createElement('canvas'), c = (cv.width = cv.height = w, cv.getContext('2d')), img = c.createImageData(w, w), D = img.data, s = o.seed;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const dx = x - m, dy = y - m, a = Math.atan2(dy, dx), d = Math.sqrt(dx * dx + dy * dy) / m, e = d * (1.35 - 0.7 * noise(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, s)) + 0.25 * (noise(x * 0.22, y * 0.22, s + 1) - 0.5); if (e >= 0.95) continue;
      const tx = Math.round(o.x + dx / k), ty = Math.round(o.y + dy / k); if (tx < 0 || ty < 0 || tx >= g.W || ty >= g.H || !g.map.land[ty * g.W + tx]) continue;
      const q = Math.ceil((1 - Math.max(0, e) / 0.95) * 4) / 4, i = 4 * (y * w + x); D[i] = 40; D[i + 1] = 33; D[i + 2] = 28; D[i + 3] = 255 * 0.5 * q;
    }
    c.putImageData(img, 0, 0); o.m = m; o.k = k; return cv;
  }
  // the poisoned fields in its circle; o.any: is there still one
  function poison(g, o, k0) {
    const k = Math.max(0.5, Math.min(k0, 150 / o.R)), R = o.R + 1, w = Math.ceil(2 * R * k), cv = o.fo || document.createElement('canvas'); cv.width = cv.height = w;
    const c = cv.getContext('2d'), img = c.createImageData(w, w), D = img.data, W = g.W, fo = g.fallout, s = o.seed; let any = 0;
    // (the outer ring is hit field by field at random: the share of poisoned fields around each one gives one closed area)
    const bx = Math.floor(o.x - R) - 1, by = Math.floor(o.y - R) - 1, bn = Math.ceil(2 * R) + 4, B = new Float32Array(bn * bn);
    for (let y = 0; y < bn; y++) for (let x = 0; x < bn; x++) { let n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = bx + x + i, Y = by + y + j; if (X >= 0 && Y >= 0 && X < W && Y < g.H && fo[Y * W + X]) n++; } B[y * bn + x] = n / 9; }
    const at = function (x, y) { x -= bx; y -= by; return x < 0 || y < 0 || x >= bn || y >= bn ? 0 : B[y * bn + x]; };
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const fx = o.x - R + x / k, fy = o.y - R + y / k, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
      const p = (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v; if (!p) continue;
      const tx = Math.round(fx), ty = Math.round(fy); if (tx < 0 || ty < 0 || tx >= W || ty >= g.H || !g.map.land[ty * W + tx]) continue;
      any++; const n = noise(x * 0.09 + 5, y * 0.09 + 5, s) * 0.65 + noise(x * 0.31, y * 0.31, s + 7) * 0.35; if (p < 0.08 + 0.34 * n) continue;
      const d = Math.hypot(fx - o.x, fy - o.y) / o.R, i = 4 * (y * w + x), hot = n > 0.63, C = hot ? [178, 182, 46] : n > 0.55 ? [122, 120, 60] : n > 0.42 ? [92, 86, 74] : [70, 65, 60];
      D[i] = C[0]; D[i + 1] = C[1]; D[i + 2] = C[2]; D[i + 3] = 255 * (hot ? 0.72 : 0.84) * (1 - 0.22 * d);
    }
    c.putImageData(img, 0, 0); o.any = any > 0; o.fk = k; o.fr = R; return cv;
  }
  const fume = function () {
    if (FUME) return FUME; const c = (FUME = document.createElement('canvas')).getContext('2d'); FUME.width = FUME.height = 64;
    const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(190,214,70,.8)'); q.addColorStop(0.5, 'rgba(160,190,60,.32)'); q.addColorStop(1, 'rgba(140,170,50,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); return FUME;
  };
  // the sign for radiation, r its radius
  H.sign = function (ctx, x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#f2c51d'; ctx.fill(); ctx.lineWidth = Math.max(1, r * 0.16); ctx.strokeStyle = '#1b1a17'; ctx.stroke(); ctx.fillStyle = '#1b1a17';
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + Math.PI / 3 + i * TAU / 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.74, a - Math.PI / 6, a + Math.PI / 6); ctx.closePath(); ctx.fill(); }
    ctx.beginPath(); ctx.arc(x, y, r * 0.26, 0, TAU); ctx.fillStyle = '#f2c51d'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, r * 0.15, 0, TAU); ctx.fillStyle = '#1b1a17'; ctx.fill();
  };
  // on the ground, before the tracks and the buildings; near: pictures are shown, not signs
  H.ground = function (ctx, g, z, ox, oy, cw, ch, now, near) {
    if (of !== g || !LIST.length) return;
    const T = g.ticks, a0 = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled, k0 = K(g); let made = 0;
    for (let i = LIST.length - 1; i >= 0; i--) {
      const o = LIST[i], L = o.nu ? BIG : SMALL, t = T - o.t; if (t >= L[0] && (!o.nu || !o.any)) { LIST.splice(i, 1); continue; } if (t < 0) continue;
      const x = (o.x + 0.5) * z + ox, y = (o.y + 0.5) * z + oy, rr = Math.max(o.R, o.r * 1.5) * z; if (x < -rr || y < -rr || x > cw + rr || y > ch + rr || rr < 1.5) continue;
      const al = within(t / 6, 0, 1) * within((L[0] - t) / L[1], 0, 1); ctx.imageSmoothingEnabled = false;
      if (o.nu && o.any) {
        if (!o.fo || (made < 1 && o.foN !== g.falloutCount && now - o.foT > 1500)) { o.fo = poison(g, o, k0); o.foN = g.falloutCount; o.foT = now; made++; }
        if (o.any) { ctx.globalAlpha = within(t / 10, 0, 1); ctx.drawImage(o.fo, x - (o.fr + 0.5) * z, y - (o.fr + 0.5) * z, o.fo.width / o.fk * z, o.fo.height / o.fk * z); }
      }
      if (al > 0) {
        if (!o.cv) { if (made > 2) continue; o.cv = (o.nu ? paint : soot)(g, o, Math.min(k0, 130 / o.r)); made++; }
        const w = o.cv.width / o.k * z; ctx.globalAlpha = al; ctx.imageSmoothingEnabled = o.k * 0.9 > z; ctx.drawImage(o.cv, x - w / 2, y - w / 2, w, w);
        if (o.nu && t < 500 && G.Real) { G.Real.soften(); ctx.imageSmoothingEnabled = true; G.Real.soft(ctx, 'glow', x, y, o.r * z * 0.7, 0.6 * (1 - t / 500) * (0.85 + 0.15 * Math.sin(now / 300))); }
      }
      if (o.nu && o.any) {
        ctx.imageSmoothingEnabled = true;
        if (near) for (let j = 0; j < 9; j++) {   // fumes: they rise from a field, drift to the upper right and thin out
          const v = (now / 9000 + hash(j, 3, o.seed)) % 1, c = Math.floor(now / 9000 + hash(j, 3, o.seed)), w = hash(j, c, o.seed) * TAU, d = o.R * 0.85 * Math.sqrt(hash(c, j, o.seed)), px = o.x + Math.cos(w) * d, py = o.y + Math.sin(w) * d, tx = Math.round(px), ty = Math.round(py);
          if (tx < 0 || ty < 0 || tx >= g.W || ty >= g.H || !g.fallout[ty * g.W + tx]) continue;
          const q = o.R * z * (0.1 + 0.16 * v); ctx.globalAlpha = 0.6 * Math.sin(Math.PI * v); ctx.drawImage(fume(), (px + 0.5) * z + ox + v * o.R * z * 0.18 - q, (py + 0.5) * z + oy - v * o.R * z * 0.14 - q, 2 * q, 2 * q);
        } else if (o.R * z > 5 && t > 60) { ctx.globalAlpha = 0.95; H.sign(ctx, x, y, within(o.R * z * 0.3, 5, 11)); }
      }
    }
    ctx.globalAlpha = a0; ctx.imageSmoothingEnabled = sm;
  };

  // ---------- where a nuclear weapon will land: a dark bowl and in it the seconds left, for everybody ----------
  H.aim = function (ctx, x, y, rin, rgb, sec, name) {
    const r = Math.max(rin * 0.85, 17), fs = within(r * 0.8, 17, 84); ctx.save();
    ctx.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, q = r * (0.95 + 0.1 * hash(i % 28, 5, 3)); ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.fillStyle = 'rgba(24,18,14,.46)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(' + rgb + ',.95)'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = '800 ' + fs.toFixed(0) + 'px Barlow, "Segoe UI", sans-serif'; ctx.lineWidth = Math.max(3, fs * 0.16); ctx.strokeStyle = 'rgba(8,8,10,.9)'; const n = String(Math.max(0, Math.ceil(sec - 0.05))); ctx.strokeText(n, x, y); ctx.fillStyle = sec < 4 ? '#ff6a4d' : '#fff'; ctx.fillText(n, x, y);
    if (name && r > 40) { ctx.font = '700 14px Barlow, "Segoe UI", sans-serif'; ctx.lineWidth = 3; ctx.strokeText(name, x, y + fs * 0.62 + 5); ctx.fillStyle = '#ffe9c9'; ctx.fillText(name, x, y + fs * 0.62 + 5); }
    ctx.restore();
  };
})(globalThis.G = globalThis.G || {});
