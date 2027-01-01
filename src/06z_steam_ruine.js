// Steam version only: a building just hit, shown as a ruin for ten seconds (src/06p_rework.js, W.ruin). The pack has no
// pictures of ruins: each is made once from the building's own 3D picture and kept like the others. Display only.
//   roofs fall in along the rooms (blocks in the direction the place lies), rubble at the bottom of the holes, walls that
//   still stand round them, slabs of the old roof lying in them, soot, edges that still glow. Grade 1 to 3: how much of it
// The picture's own points are never read (a page opened as a file may not), everything is laid over it.
(function () {
  'use strict';
  const G = globalThis.G, Z = G.Steam, within = G.within; if (!Z) return;
  const hash = function (x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = function (x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; };
  const RUB = [[134, 126, 114], [110, 102, 92], [90, 83, 75], [122, 105, 87], [112, 80, 64], [76, 71, 66]];
  // how much has fallen in, by grade; how far the soot reaches
  const FALL = [0.27, 0.34, 0.4], SOOT = [0.45, 0.62, 0.8], CELL = 8.5;
  const dirOf = function (M) { const w = M && M.main && M.main.way; return w && w.length > 3 ? Math.atan2(w[w.length - 1] - w[1], w[w.length - 2] - w[0]) : M && M.rot || 0; };
  // w, h: size in picture pixels; k: points of the canvas per picture pixel. What lies over the picture
  function over(w, h, k, grade, seed, rot, town) {
    const q = Math.min(k, 760 / Math.max(w, h)), W = Math.max(8, Math.round(w * q)), H = Math.max(8, Math.round(h * q)), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), im = c.createImageData(W, H), D = im.data, F = new Float32Array(W * H), ca = Math.cos(rot), sa = Math.sin(rot), lim = 1 - FALL[grade - 1], R = Math.hypot(w, h) * 0.36, cx = (hash(1, 2, seed) - 0.5) * w * 0.22, cy = (hash(3, 4, seed) - 0.5) * h * 0.22;
    // F: above 0 fallen in. Whole blocks go down together, their edges are broken
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const px = x / q - w / 2, py = y / q - h / 2, a = ca * px + sa * py + (noise(px * 0.45, py * 0.45, seed + 5) - 0.5) * 3.4, b = -sa * px + ca * py + (noise(px * 0.45 + 40, py * 0.45, seed + 6) - 0.5) * 3.4, i = Math.floor(a / CELL), j = Math.floor(b / CELL);
      const big = noise(i * 0.42 + 9, j * 0.42 + 9, seed + 1), d = Math.hypot(px - cx, py - cy) / R;
      F[y * W + x] = 0.62 * big + 0.38 * hash(i, j, seed + 2) + 0.2 * (1 - Math.min(1.6, d)) + (noise(px * 0.9, py * 0.9, seed + 3) - 0.5) * 0.1 - lim - (town ? 3 * Math.max(0, d - 0.82) : 0);   // (not out among the trees round a town)
    }
    const s1 = Math.max(1, Math.round(1.1 * q)), s2 = Math.max(1, Math.round(2.6 * q)), f = function (x, y) { return F[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))]; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4, v = F[i], px = x / q, py = y / q; let r, g, b, al;
      if (v > 0) {   // rubble: broken pieces of all sizes, lit from the upper left, in the shadow of the walls round it
        const u = noise(px * 0.34, py * 0.34, seed + 11), u2 = noise(px * 0.34 + 0.4, py * 0.34 + 0.4, seed + 11), t = noise(px * 1.3, py * 1.3, seed + 12), t2 = noise(px * 1.3 + 0.5, py * 1.3 + 0.5, seed + 12), C = RUB[Math.floor(hash(Math.floor(px * 0.4 + u * 2.2), Math.floor(py * 0.4 + t * 1.2), seed + 13) * 6)];
        let l = within(0.84 + (u - u2) * 1.5 + (t - t2) * 0.55, 0.3, 1.45) * (0.75 + 0.5 * noise(px * 0.13, py * 0.13, seed + 14)); if (f(x - s1, y - s1) <= 0) l *= 0.3; else if (f(x - s2, y - s2) <= 0) l *= 0.52;
        r = C[0] * l; g = C[1] * l; b = C[2] * l; al = 0.5 + 0.5 * within((noise(px * 0.24, py * 0.24, seed + 24) - 0.25) * 2.2, 0, 1);
        const e = noise(px * 0.16 + 70, py * 0.16 + 70, seed + 21); if (e > 0.6 && v < 0.09) { const n = within((e - 0.6) * 5, 0, 1) * (1 - v / 0.09) * (0.2 + 0.6 * t); r += 255 * n; g += 104 * n; b += 22 * n; }
      } else {
        const edge = f(x + s1, y + s1) > 0 ? 1 : f(x - s1, y - s1) > 0 ? 2 : f(x + s1, y - s1) > 0 || f(x - s1, y + s1) > 0 ? 3 : 0, br = noise(px * 0.55, py * 0.55, seed + 15);
        if (edge && br > 0.38) { const l = (edge === 2 ? 142 : edge === 1 ? 92 : 116) * (0.8 + 0.4 * noise(px * 3, py * 3, seed + 16)); r = l; g = l * 0.95; b = l * 0.88; al = 0.92; }   // walls that still stand, seen from above
        else { const n = 0.6 * noise(px * 0.07 + 20, py * 0.07 + 20, seed + 17) + 0.4 * noise(px * 0.3, py * 0.3, seed + 18); al = within(within((v + 0.34) / 0.34, 0, 1) * 0.55 + (n - 0.42) * 1.5, 0, 1) * SOOT[grade - 1]; r = 24; g = 21; b = 19;
          if (v > -0.3 && hash(Math.floor(px * 0.75), Math.floor(py * 0.75), seed + 19) > 0.992 - 0.005 * grade) { const m = 96 + 70 * hash(x >> 1, y >> 1, seed + 20); r = m; g = m * 0.94; b = m * 0.86; al = 0.9; } }   // pieces thrown about
      }
      D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255 * al;
    }
    c.putImageData(im, 0, 0); return { cv: cv, at: function (px, py) { return f(Math.round((px + w / 2) * q), Math.round((py + h / 2) * q)); } };
  }
  // base: the building's canvas; b: its entry in the pack; returns a canvas of the same size
  Z.ruinOf = function (base, b, grade, seed, town) {
    const w = b.w, h = b.h, W = base.width, H = base.height, k = W / w, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), rot = dirOf(b.meta), O = over(w, h, k, grade, seed, rot, town);
    c.drawImage(base, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(52,44,38,' + (0.12 + 0.08 * grade) + ')'; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; c.drawImage(O.cv, 0, 0, W, H);
    // slabs of the roofs lying aslant in the holes, with their own shadow
    let n = 0; const most = Math.round((town ? 60 : 26) * (0.6 + 0.3 * grade));
    for (let i = 0; i < 900 && n < most; i++) {
      const x = (hash(i, 1, seed + 40) - 0.5) * w * 0.86, y = (hash(i, 2, seed + 40) - 0.5) * h * 0.86; if (!(O.at(x, y) > 0.05)) continue; n++;
      const L = 2.6 + 5 * hash(i, 3, seed + 40), B = 2 + 3.5 * hash(i, 4, seed + 40), a = rot + (hash(i, 5, seed + 40) - 0.5) * 1.5, path = function () { c.beginPath(); c.moveTo(-L / 2, -B / 2); c.lineTo(L * 0.35, -B / 2 - 0.5); c.lineTo(L / 2, -B * 0.1); c.lineTo(L * 0.3, B / 2); c.lineTo(-L * 0.12, B * 0.36); c.lineTo(-L * 0.46, B / 2); c.closePath(); };
      c.save(); c.setTransform(k, 0, 0, k, (x + w / 2) * k, (y + h / 2) * k); c.translate(0.9, 1); c.rotate(a); path(); c.fillStyle = 'rgba(8,8,12,.6)'; c.fill(); c.restore();
      c.save(); c.setTransform(k, 0, 0, k, (x + w / 2) * k, (y + h / 2) * k); c.rotate(a); path(); c.clip(); c.fillStyle = '#776d62'; c.fill(); c.rotate(-rot); c.drawImage(base, -w / 2 - x * 0.75, -h / 2 - y * 0.75, w, h); c.fillStyle = 'rgba(30,24,20,' + (0.2 + 0.3 * hash(i, 6, seed + 40)).toFixed(2) + ')'; c.fillRect(-w, -h, 2 * w, 2 * h); c.restore();
    }
    return cv;
  };
})();
