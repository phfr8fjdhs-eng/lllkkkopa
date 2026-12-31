// Pixel version: the plan view (key M, with «Rework» the space bar held down, 24.12.2026; Lenno: «mountains with contour lines, switched with a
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

  // The height on a grid of 2 fields, smoothed once with its neighbours (a line of the raw steps is ragged).
  function soften(map) {
    MAP = map; PIECES.clear();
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
    const c = cv.getContext('2d'), im = c.createImageData(n, n), px = im.data, W = map.W, H = map.H, ft = map.feat;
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
        if (ft && (ft[t] & 3)) { px[i] = 58; px[i + 1] = 128; px[i + 2] = 214; px[i + 3] = 215; continue; }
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
  P.draw = function (ctx, map, z, ox, oy, cw, ch) {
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
    ctx.restore();
    if (miss.length) {
      miss.sort(function (a, b) { return a[0] - b[0]; });
      const t0 = performance.now();
      for (const m of miss) { PIECES.set(key(r, m[1], m[2]), { cv: paint(map, m[1], m[2], r), at: FR }); if (performance.now() - t0 > MS) break; }
    }
    // the longest not drawn go, never one drawn in this picture
    if (PIECES.size > KEEP) for (const [k, e] of PIECES) { if (PIECES.size <= KEEP) break; if (e.at < FR - 1) PIECES.delete(k); }
  };
  // ---------- «Rework» (31.12.2026, held space bar as in OpenFront): who is who, a grid, the buildings, names ----------
  const REL = { own: [70, 205, 110], ally: [80, 165, 255], war: [240, 70, 55], other: [214, 190, 130], tribe: [120, 120, 130] };
  P.relOf = function (g, q) { const h = g.human; return q === h ? 'own' : h && h.allies.has(q.id) ? 'ally' : h && g.atWar(h, q) ? 'war' : q.type === G.PT.BOT ? 'tribe' : 'other'; };
  // the land in the colour of the relation, borders darker: a small picture, one point for Q x Q fields, anew every second
  let LAND = null, LAT = 0, LG = null;
  function relations(g, now) {
    const Q = g.W * g.H > 4e6 ? 4 : 2, w = Math.ceil(g.W / Q), h = Math.ceil(g.H / Q);
    if (LAND && LG === g && now - LAT < 1000) return Q;
    if (!LAND || LAND.width !== w || LAND.height !== h) { LAND = document.createElement('canvas'); LAND.width = w; LAND.height = h; }
    LAT = now; LG = g; const c = LAND.getContext('2d'), im = c.createImageData(w, h), px = new Uint32Array(im.data.buffer), own = g.owner, land = g.map.land, col = [0], dark = [0];
    for (const q of g.players) if (q) { const k = REL[P.relOf(g, q)], n = (q.id % 5) * 5 - 10; col[q.id] = (135 << 24) | (Math.min(255, k[2] + n) << 16) | (Math.min(255, k[1] + n) << 8) | Math.min(255, k[0] + n); dark[q.id] = (235 << 24) | ((k[2] * 0.55) << 16) | ((k[1] * 0.55) << 8) | (k[0] * 0.55); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y * Q * g.W + x * Q; if (!land[t]) continue; const o = own[t]; if (!o) continue; const r = x + 1 < w ? own[t + Q] : o, d = y + 1 < h ? own[t + Q * g.W] : o; px[y * w + x] = (r !== o && (r || 1) && land[t + Q]) || (d !== o && land[t + Q * g.W]) ? dark[o] : col[o]; }
    c.putImageData(im, 0, 0); return Q;
  }
  P.land = function (ctx, g, z, ox, oy, now) { const Q = relations(g, now); ctx.save(); ctx.imageSmoothingEnabled = z * Q < 3; ctx.drawImage(LAND, ox, oy, LAND.width * Q * z, LAND.height * Q * z); ctx.restore(); };
  const PATHS = {}, path = function (k) { return PATHS[k] || (PATHS[k] = new Path2D(G.ICON[k] || G.ICON.city)); };
  const signOf = function (u) { const T = G.UT; return u.type === T.SAM ? (u.cls === 2 ? 'radar' : u.cls === 1 ? 'abm' : 'sam') : u.type === T.SILO ? (u.cls ? 'airfield' : 'silo') : u.type === T.CITY ? 'city' : u.type === T.PORT ? 'port' : u.type === T.FACTORY ? 'factory' : 'defense'; };
  const RANK = { silo: 0, airfield: 1, sam: 2, abm: 2, radar: 3, port: 4, city: 5, factory: 6, defense: 7 };
  // over everything else: the signs of the buildings with their level, a grid A1 to Z26, who is who
  P.over = function (ctx, g, z, ox, oy, cw, ch) {
    if (!P.show || !g.eco) return;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const list = [], taken = new Set();
    if (z < 9) for (const u of g.structAt.values()) {
      const x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy; if (x < -10 || y < -10 || x > cw + 10 || y > ch + 10 || (G.fogHides && G.fogHides(g, u))) continue;
      const rel = P.relOf(g, u.owner); if (rel === 'tribe') continue; const k = signOf(u); if (z < 1 && RANK[k] > 5) continue; list.push([RANK[k] * 1000 - u.level, x, y, k, rel, u.level]);
    }
    list.sort(function (a, b) { return a[0] - b[0]; }); let n = 0; const R = 10;
    for (const e of list) {
      const cx = Math.floor(e[1] / 18), cy = Math.floor(e[2] / 18), k = cy * 1000 + cx; if (taken.has(k)) continue; taken.add(k); if (++n > 400) break;
      const c = REL[e[4]]; ctx.beginPath(); ctx.arc(e[1], e[2], R, 0, 6.2832); ctx.fillStyle = 'rgba(12,21,32,.88)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgb(' + c + ')'; ctx.stroke();
      ctx.save(); ctx.translate(e[1] - 6.5, e[2] - 6.5); ctx.scale(13 / 24, 13 / 24); ctx.fillStyle = '#f4efe2'; ctx.fill(path(e[3])); ctx.restore();
      if (e[5] > 1 && z >= 1.4) { ctx.font = '700 11px "Barlow Condensed",sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,21,32,.9)'; ctx.strokeText(e[5], e[1] + 10, e[2] + 9); ctx.fillStyle = '#ffd666'; ctx.fillText(e[5], e[1] + 10, e[2] + 9); }
    }
    // the grid: 26 columns over the whole map; near, each square again in four (A1 a to d would say nothing: only lines)
    const S = Math.ceil(g.W / 26), sq = S * z, x0 = Math.max(0, Math.floor(-ox / sq)), x1 = Math.min(26, Math.ceil((cw - ox) / sq)), rows = Math.ceil(g.H / S), y0 = Math.max(0, Math.floor(-oy / sq)), y1 = Math.min(rows, Math.ceil((ch - oy) / sq));
    ctx.beginPath(); for (let i = x0; i <= x1; i++) { const x = Math.round(i * sq + ox) + 0.5; ctx.moveTo(x, Math.max(0, oy)); ctx.lineTo(x, Math.min(ch, g.H * z + oy)); } for (let i = y0; i <= y1; i++) { const y = Math.round(i * sq + oy) + 0.5; ctx.moveTo(Math.max(0, ox), y); ctx.lineTo(Math.min(cw, g.W * z + ox), y); }
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.stroke();
    ctx.font = '700 15px "Barlow Condensed",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,14,22,.8)'; ctx.fillStyle = '#fff';
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const s = String.fromCharCode(65 + i) + (j + 1), x = Math.max(4, i * sq + ox + 5), y = Math.max(4, j * sq + oy + 4); if (sq < 34 && (i + j) % 2) continue; ctx.strokeText(s, x, y); ctx.fillText(s, x, y); }
    // who is who
    const L = [['own', 'Du'], ['ally', 'Verbündet'], ['war', 'Im Krieg'], ['other', 'Andere'], ['tribe', 'Stämme']]; ctx.font = '600 14px "Barlow Condensed",sans-serif'; ctx.textBaseline = 'middle';
    let w = 14; for (const e of L) w += ctx.measureText(e[1]).width + 32; let x = (cw - w) / 2; const y = 78; ctx.fillStyle = 'rgba(12,21,32,.88)'; ctx.fillRect(x, y - 15, w, 30); x += 14;
    for (const e of L) { ctx.fillStyle = 'rgb(' + REL[e[0]] + ')'; ctx.fillRect(x, y - 6, 12, 12); ctx.fillStyle = '#f4efe2'; ctx.fillText(e[1], x + 17, y + 1); x += ctx.measureText(e[1]).width + 32; }
    ctx.restore();
  };
  P.reset = function () { LAND = null; LG = null; MAP = null; SOFT = null; PIECES.clear(); P.show = false; };
})(globalThis.G = globalThis.G || {});
