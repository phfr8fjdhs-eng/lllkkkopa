// Pixel version: the plan view (key M, 24.12.2026; Lenno: «mountains with contour lines, switched with a
// key, so that one can really plan attacks from further out»). Over the calm map of the middle and far
// zoom it lays what matters to an attack: the hills shaded, a contour line at every step of height, the
// peaks that slow an attack darkest, and the rivers. The tints of the realms stay visible under it.
//   G.PlanView.show   on or off (src/07_ui.js planToggle)
//   G.PlanView.draw   from View.frame, under borders' labels, buildings and units
// Drawn only when switched on. The map does not change, so a piece of CH fields is painted once and
// kept; at most MS milliseconds a frame go into new pieces, the ones in the middle of the view first.
(function (G) {
  'use strict';
  const CH = 128, MS = 5, KEEP = 90;
  const STEPS = [150, 300, 500, 800, 1200, 1700, 2400, 3200, 4200, 5500];   // metres
  const P = G.PlanView = { show: false, made: 0 };
  let MAP = null, SOFT = null, SW = 0, SH = 0;
  const PIECES = new Map();   // r * 1e8 + cy * 1e4 + cx -> { cv, at }
  let FR = 0;
  // 25.12.2026 (Blackout: «the rivers go over the border, and over the numbers»): the rivers are no longer in
  // the pieces but in small pictures of their own, one point a field, made again every REDO ms while seen: a river
  // leaves the fields near a border free (the landscape's own thin river runs there, under the border)
  const RIV = new Map(), REDO = 500, NEAR = 2;   // cy * 1e4 + cx -> { list, cv, at, fr }
  function rivers(map, own, cx, cy, now, may) {
    const key = cy * 1e4 + cx, W = map.W, H = map.H, ft = map.feat;
    let e = RIV.get(key);
    if (!e) {
      const list = [];
      if (ft) for (let y = cy * CH; y < Math.min(H, (cy + 1) * CH); y++) for (let x = cx * CH; x < Math.min(W, (cx + 1) * CH); x++) if ((ft[y * W + x] & 3) && map.land[y * W + x]) list.push(y * W + x);
      RIV.set(key, e = { list: list, cv: null, at: -1e9, fr: FR });
    }
    e.fr = FR;
    if (!e.list.length || (e.cv && (!may || now - e.at < REDO))) return e;
    if (!e.cv) { e.cv = document.createElement('canvas'); e.cv.width = e.cv.height = CH; }
    const c = e.cv.getContext('2d');
    c.clearRect(0, 0, CH, CH); c.fillStyle = 'rgba(58,128,214,0.84)';
    for (const t of e.list) {
      const x = t % W, y = (t / W) | 0, o = own[t];
      let edge = false;
      for (let dy = -NEAR; dy <= NEAR && !edge; dy++) for (let dx = -NEAR; dx <= NEAR; dx++) {
        const X = x + dx, Y = y + dy;
        if (X >= 0 && Y >= 0 && X < W && Y < H && map.land[Y * W + X] && own[Y * W + X] !== o) { edge = true; break; }
      }
      if (!edge) c.fillRect(x - cx * CH, y - cy * CH, 1, 1);
    }
    e.at = now;
    return e;
  }

  // The height on a grid of 2 fields, smoothed once with its neighbours (a line of the raw steps is ragged).
  function soften(map) {
    MAP = map; PIECES.clear(); RIV.clear();
    SW = (map.W >> 1) + 2; SH = (map.H >> 1) + 2;
    const raw = new Float32Array(SW * SH), out = new Float32Array(SW * SH);
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const t = Math.min(map.H - 1, y * 2) * map.W + Math.min(map.W - 1, x * 2);
      raw[y * SW + x] = map.land[t] ? map.elevOf(t) : 0;
    }
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= SW || Y >= SH) continue;
        const w = (2 - Math.abs(dx)) * (2 - Math.abs(dy));
        s += raw[Y * SW + X] * w; n += w;
      }
      out[y * SW + x] = s / n;
    }
    SOFT = out;
  }
  function levelOf(h) { let i = 0; while (i < STEPS.length && h >= STEPS[i]) i++; return i; }
  // one piece: r picture points a field
  function paint(map, cx, cy, r) {
    const n = CH * r, cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const c = cv.getContext('2d'), im = c.createImageData(n, n), px = im.data, W = map.W, H = map.H;
    const row = new Float32Array(n + 1), next = new Float32Array(n + 1);
    const fill = function (o, py) {
      const fy = Math.min(SH - 1.001, (cy * CH + (py + 0.5) / r) / 2), y = fy | 0, b = fy - y;
      for (let i = 0; i <= n; i++) {
        const fx = Math.min(SW - 1.001, (cx * CH + (i + 0.5) / r) / 2), x = fx | 0, a = fx - x, k = y * SW + x;
        o[i] = (SOFT[k] * (1 - a) + SOFT[k + 1] * a) * (1 - b) + (SOFT[k + SW] * (1 - a) + SOFT[k + SW + 1] * a) * b;
      }
    };
    let A = row, B = next;
    fill(B, 0);
    for (let y = 0; y < n; y++) {
      const s = A; A = B; B = s; fill(B, y + 1);
      const ty = cy * CH + ((y / r) | 0);
      if (ty >= H) break;
      for (let x = 0; x < n; x++) {
        const tx = cx * CH + ((x / r) | 0);
        if (tx >= W) break;
        const t = ty * W + tx;
        if (!map.land[t]) continue;
        const h = A[x], l = levelOf(h), i = (y * n + x) * 4;
        const e = Math.max(levelOf(A[x + 1]), levelOf(B[x])), top = Math.max(l, e);
        if (l !== e) { px[i] = 58; px[i + 1] = 34; px[i + 2] = 16; px[i + 3] = 120 + top * 12; continue; }
        // light from the top left; the higher, the browner
        const d = Math.max(-1, Math.min(1, (B[x] - A[x] + A[x + 1] - A[x]) * r / 260));
        const hi = l * 9;
        if (d > 0) { px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = d * 70; if (hi > d * 70) { px[i] = 122; px[i + 1] = 78; px[i + 2] = 40; px[i + 3] = hi; } }
        else { px[i] = 60; px[i + 1] = 34; px[i + 2] = 18; px[i + 3] = Math.min(190, hi - d * 85); }
      }
    }
    c.putImageData(im, 0, 0);
    P.made++;
    return cv;
  }
  P.draw = function (ctx, map, own, z, ox, oy, cw, ch) {
    if (!P.show || !map || !map.elevOf) return;
    if (MAP !== map) soften(map);
    FR++;
    const r = z < 1.5 ? 1 : z < 3 ? 2 : z < 9 ? 4 : 6, cx0 = Math.max(0, Math.floor(-ox / z / CH)), cy0 = Math.max(0, Math.floor(-oy / z / CH));
    const cx1 = Math.min(Math.ceil(map.W / CH), Math.ceil((cw - ox) / z / CH)), cy1 = Math.min(Math.ceil(map.H / CH), Math.ceil((ch - oy) / z / CH));
    const key = function (q, x, y) { return q * 1e8 + y * 1e4 + x; }, miss = [];
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (let y = cy0; y < cy1; y++) for (let x = cx0; x < cx1; x++) {
      let e = PIECES.get(key(r, x, y)), q = r;
      if (!e) {
        miss.push([Math.hypot((x + 0.5) * CH * z + ox - cw / 2, (y + 0.5) * CH * z + oy - ch / 2), x, y]);
        for (const o of [4, 2, 1, 6]) if (!e && o !== r) { e = PIECES.get(key(o, x, y)); q = o; }   // another size of it meanwhile
      }
      if (!e) continue;
      e.at = FR; PIECES.delete(key(q, x, y)); PIECES.set(key(q, x, y), e);
      ctx.drawImage(e.cv, x * CH * z + ox, y * CH * z + oy, CH * z, CH * z);
    }
    const now = performance.now();
    let redo = 12;   // so many river pictures made again a frame at most
    ctx.imageSmoothingEnabled = z < 1;
    for (let y = cy0; y < cy1; y++) for (let x = cx0; x < cx1; x++) {
      const e = rivers(map, own, x, y, now, redo > 0);
      if (e.at === now) redo--;
      if (e.cv) ctx.drawImage(e.cv, x * CH * z + ox, y * CH * z + oy, CH * z, CH * z);
    }
    if (RIV.size > KEEP) for (const [k, e] of RIV) if (e.cv && e.fr < FR - 300) RIV.delete(k);
    ctx.restore();
    if (miss.length) {
      miss.sort(function (a, b) { return a[0] - b[0]; });
      const t0 = performance.now();
      for (const m of miss) { PIECES.set(key(r, m[1], m[2]), { cv: paint(map, m[1], m[2], r), at: FR }); if (performance.now() - t0 > MS) break; }
    }
    // the longest not drawn go, never one drawn in this picture
    if (PIECES.size > KEEP) for (const [k, e] of PIECES) { if (PIECES.size <= KEEP) break; if (e.at < FR - 1) PIECES.delete(k); }
  };
  P.reset = function () { MAP = null; SOFT = null; PIECES.clear(); RIV.clear(); P.show = false; };
})(globalThis.G = globalThis.G || {});
