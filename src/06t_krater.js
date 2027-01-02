// Pixel version, «Rework»: craters and poisoned land (31.12.2026, Lenno: «where an atom bomb lands the area should be
// poisoned and there should be a crater; the other rockets a small crater that goes away again»).
//   mark       a flat dark stain where something went off in the open, for twenty seconds (a nuclear weapon five minutes). No
//              pits (1.1.2027, Lenno: craters «do not fit in»); on a building nothing but its ruin. One picture for all.
//   poison     the fallout of the game (game.fallout) in the circle of a nuclear weapon: ash and yellow-green ground, field
//              by field, until somebody takes the land. A sign marks it from afar.
// Only looks: remembered on the page from the effect `boom`, nothing here changes the game. Times in ticks: a pause holds.
(function (G) {
  'use strict';
  const H = G.Krater = {}, UT = G.UT, TAU = Math.PI * 2, LIST = [], MAX = 30, within = G.within;
  const SMALL = [200, 100], BIG = [3000, 600];   // ticks: how long, and how long it fades at the end
  let of = null;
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
    const r = nu ? G.blastR(g.R, f.t)[0] * 0.85 : within(f.r * 0.35, 0.8 * S, 1.3 * S), t = Math.round(f.y) * g.W + Math.round(f.x); if (!nu && !g.map.land[t]) return;
    for (let j = LIST.length - 1; j >= 0; j--) { const o = LIST[j]; if (!o.nu && (o.x - f.x) * (o.x - f.x) + (o.y - f.y) * (o.y - f.y) < r * r) LIST.splice(j, 1); }   // the new one lies over it
    LIST.push({ x: f.x, y: f.y, r: r, R: nu ? f.r : 0, nu: nu, t: g.ticks + (nu ? 8 : 1), seed: seed, fo: null, foN: -1, foT: 0, any: true });
    while (LIST.length > MAX) { let j = LIST.findIndex(function (o) { return !o.nu; }); LIST.splice(Math.max(0, j), 1); }
  };

  // The mark of every blast: one of three flat dark stains, painted once for the whole game and only drawn larger or smaller
  // (1.1.2027, Lenno: «these craters do not fit in, it need not be much, and it must not lag»): no pit, no rim, no picture of its own
  const MARK = [];
  const mark = function (i) {
    if (MARK[i]) return MARK[i]; const w = 48, m = w / 2, cv = MARK[i] = document.createElement('canvas'), c = (cv.width = cv.height = w, cv.getContext('2d')), img = c.createImageData(w, w), D = img.data;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - m) / m, dy = (y + 0.5 - m) / m, a = Math.atan2(dy, dx), d = Math.sqrt(dx * dx + dy * dy) * (1.3 - 0.5 * noise(Math.cos(a) * 1.6 + 9, Math.sin(a) * 1.6 + 9, i * 13 + 2));
      if (d >= 1) continue; const q = 1 - d, j = 4 * (y * w + x); D[j] = 46; D[j + 1] = 40; D[j + 2] = 34; D[j + 3] = 255 * 0.42 * q * q * (3 - 2 * q);
    }
    c.putImageData(img, 0, 0); return cv;
  };
  // the poisoned fields in its circle; o.any: is there still one
  function poison(g, o, k0) {
    const k = Math.max(0.5, Math.min(k0, 48 / o.R)), R = o.R + 1, w = Math.ceil(2 * R * k), cv = o.fo || document.createElement('canvas'); cv.width = cv.height = w;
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
        if (!o.fo || (made < 1 && o.foN !== g.falloutCount && now - o.foT > 5000)) { o.fo = poison(g, o, k0); o.foN = g.falloutCount; o.foT = now; made++; }
        if (o.any) { ctx.globalAlpha = within(t / 10, 0, 1); ctx.drawImage(o.fo, x - (o.fr + 0.5) * z, y - (o.fr + 0.5) * z, o.fo.width / o.fk * z, o.fo.height / o.fk * z); }
      }
      if (al > 0) {
        const w = o.r * (o.nu ? 2.6 : 3) * z; ctx.globalAlpha = al; ctx.imageSmoothingEnabled = true; ctx.drawImage(mark(o.seed % 3), x - w / 2, y - w / 2, w, w);
      }
      if (o.nu && o.any) {
        ctx.imageSmoothingEnabled = true;
        if (!near && o.R * z > 5 && t > 60) { ctx.globalAlpha = 0.95; H.sign(ctx, x, y, within(o.R * z * 0.3, 5, 11)); }
      }
    }
    ctx.globalAlpha = a0; ctx.imageSmoothingEnabled = sm;
  };

  // ---------- where a nuclear weapon will land: a dark bowl and in it the seconds left, for everybody ----------
  H.aim = function (ctx, x, y, rin, rgb, sec, name) {
    if (G.Linien && G.Linien.on()) { G.Linien.count(ctx, x, y, rin * 0.85, rgb === '70,230,120' ? 'ok' : rgb === '255,225,70' ? 'ally' : 'foe', sec, name); return; }
    const r = Math.max(rin * 0.85, 17), fs = within(r * 0.8, 17, 84); ctx.save();
    ctx.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, q = r * (0.95 + 0.1 * hash(i % 28, 5, 3)); ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.fillStyle = 'rgba(24,18,14,.46)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(' + rgb + ',.95)'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = '800 ' + fs.toFixed(0) + 'px Barlow, "Segoe UI", sans-serif'; ctx.lineWidth = Math.max(3, fs * 0.16); ctx.strokeStyle = 'rgba(8,8,10,.9)'; const n = String(Math.max(0, Math.ceil(sec - 0.05))); ctx.strokeText(n, x, y); ctx.fillStyle = sec < 4 ? '#ff6a4d' : '#fff'; ctx.fillText(n, x, y);
    if (name && r > 40) { ctx.font = '700 14px Barlow, "Segoe UI", sans-serif'; ctx.lineWidth = 3; ctx.strokeText(name, x, y + fs * 0.62 + 5); ctx.fillStyle = '#ffe9c9'; ctx.fillText(name, x, y + fs * 0.62 + 5); }
    ctx.restore();
  };
})(globalThis.G = globalThis.G || {});
