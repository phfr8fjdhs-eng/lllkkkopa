// «Rework», plan 8 step 3: the war on land on the screen (rules: src/04g_front.js, doku/welt.md). The tool to draw
// trenches, the trenches with their guns and soldiers, the A-10s over an attack, the sign where a neighbour gathers its
// troops, and the page «Krieg» of the window (losses, gold, land, what is missing). Reads the game, never changes it.
(function (G) {
  'use strict';
  const $ = function (id) { return document.getElementById(id); }, UT = G.UT, PT = G.PT, TAU = Math.PI * 2;
  const fmt = function (v) { return G.fmt(Math.round(v)); }, esc = function (s) { return G.ui.esc(s); };
  const K = G.Krieg = { on: false };
  const C = G.FRONT.cell;
  const rnd = function (a, b) { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

  // ---------------------------------------------------------------- the tool: draw trenches
  let off = false, draft = null, bar = null, last = null, down = null, shownBar = '', two = null, nearAt = -1e9, nearL = [];
  const fingers = new Map();
  const game = function () { return G.ui && G.ui.game; };
  K.can = function () { const g = game(); return !!(g && g.eco && g.phase === 'play' && g.human && g.human.alive); };
  let styled = false;
  function css() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = '#digBar{position:absolute;left:50%;bottom:calc(var(--uiPad,10px) + 6px);transform:translateX(-50%);z-index:30;width:min(620px,calc(100% - 20px));padding:10px 12px;display:grid;gap:8px}#digBar[hidden]{display:none}' +
      '#digBar p{margin:0;font:600 14px var(--display);color:var(--ink)}#digBar p small{color:var(--muted);font-size:12.5px}#digBar div{display:flex;gap:6px;flex-wrap:wrap}' +
      '#digBar button{min-height:40px;padding:4px 13px;border:1px solid var(--line);border-radius:9px;background:rgba(255,255,255,.05);color:var(--ink);font:600 14px var(--display);cursor:pointer}#digBar button small{color:var(--muted)}' +
      '#digBar button[aria-pressed=true]{border-color:var(--accent);background:rgba(244,183,64,.2)}#digBar .dgo{margin-left:auto;background:var(--accent);color:#1b1405;border-color:transparent}' +
      'body.digging #ctrl,body.digging #hotbar,body.digging #techFab{visibility:hidden!important}body.digging #cv{cursor:crosshair}' +
      '.kwBars{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;font:600 13.500px var(--display);margin:6px 0}.kwBars i{display:block;height:10px;border-radius:5px;background:var(--c)}.kwBars b{font-variant-numeric:tabular-nums}' +
      '.kwNum{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;margin:8px 0}.kwNum span{padding:6px 9px;border-radius:9px;background:rgba(255,255,255,.05);font:600 12px var(--display);color:var(--muted)}.kwNum b{display:block;font-size:18px;color:var(--ink)}' +
      '.kwTip{margin:8px 0 2px;padding:7px 10px;border-left:3px solid var(--accent);background:rgba(244,183,64,.1);font-size:13.500px;border-radius:0 8px 8px 0}.kwBox svg.kwLine{display:block;width:100%;height:90px;margin:6px 0}' +
      '.kwLeg{display:flex;gap:14px;font:600 12px var(--display);color:var(--muted)}.kwLeg i{display:inline-block;width:12px;height:3px;border-radius:2px;background:var(--c);margin-right:5px;vertical-align:middle}';
    document.head.appendChild(st);
  }
  function makeBar() {
    if (bar) return; css();
    bar = document.createElement('div'); bar.id = 'digBar'; bar.className = 'panel'; bar.hidden = true; $('cv').parentNode.appendChild(bar);
    bar.addEventListener('click', function (e) {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.d;
      if (a === 'end') K.tool(false); else if (a === 'dig') { off = false; paintBar(); } else if (a === 'fill') { off = true; paintBar(); }
      else if (a[0] === 'l') { G.ui.order({ k: 'grl', q: +a.slice(1), say: 'Die Grenze wird gesichert' }); }
    });
    const cv = $('cv');
    cv.addEventListener('pointerdown', function (e) {
      if (!K.on || (e.pointerType === 'mouse' && e.button !== 0) || e.shiftKey) return;
      e.stopImmediatePropagation(); e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ }
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size > 1) { draft = null; last = null; two = null; return; }   // two fingers move the map
      down = e.pointerId; draft = new Set(); last = null; stroke(e);
    }, true);
    cv.addEventListener('pointermove', function (e) {
      if (!K.on || !fingers.has(e.pointerId)) return;
      e.stopImmediatePropagation(); fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size > 1) { const p = Array.from(fingers.values()), v = G.ui.view, x = (p[0][0] + p[1][0]) / 2, y = (p[0][1] + p[1][1]) / 2, d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); if (two) { v.pan(x - two[0], y - two[1]); if (Math.abs(d / two[2] - 1) > 0.02) { const r = cv.getBoundingClientRect(), sx = x - r.left, sy = y - r.top; v.zoomTo((sx - v.cw / 2) / v.cam.z + v.cam.x, (sy - v.ch / 2) / v.cam.z + v.cam.y, sx, sy, v.cam.z * d / two[2]); } } two = [x, y, d]; return; }
      if (e.pointerId === down && draft) stroke(e);
    }, true);
    const up = function (e) {
      if (!fingers.has(e.pointerId)) return;
      fingers.delete(e.pointerId); if (!K.on) return; e.stopImmediatePropagation();
      if (e.pointerId !== down) return; down = null;
      const d = draft; draft = null; last = null; if (e.type !== 'pointerup' || !d || !d.size) return;
      const g = game(), l = Array.from(d).filter(function (c) { return g.trenchHas(g.human, c) === off; }).slice(0, 400);
      if (l.length) G.ui.order({ k: 'gr', c: l, x: off ? 1 : 0 });
    };
    cv.addEventListener('pointerup', up, true); cv.addEventListener('pointercancel', up, true);
    document.addEventListener('keydown', function (e) { if (K.on && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); K.tool(false); } }, true);
  }
  function stroke(e) {
    const g = game(), v = G.ui.view, r = $('cv').getBoundingClientRect(), x = (e.clientX - r.left - v.cw / 2) / v.cam.z + v.cam.x, y = (e.clientY - r.top - v.ch / 2) / v.cam.z + v.cam.y;
    const a = last || [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - a[0], y - a[1]) / (C / 2)));
    for (let i = 0; i <= n; i++) { const X = Math.floor(a[0] + (x - a[0]) * i / n), Y = Math.floor(a[1] + (y - a[1]) * i / n); if (X >= 0 && Y >= 0 && X < g.W && Y < g.H) { const c = g.trenchCell(Y * g.W + X); if (g.owner[g.trenchTile(c)] === g.human.id) draft.add(c); } }
    last = [x, y]; paintBar();
  }
  function paintBar() {
    if (!bar || !K.on) return;
    const g = game(), h = g.human, have = h.gr ? h.gr.length / 3 : 0, room = g.trenchRoom(h);
    let n = 0; if (draft && !off) for (const c of draft) if (!g.trenchHas(h, c)) n++;
    if (performance.now() - nearAt > 1500) { nearAt = performance.now(); const nb = g.neighbors(h).ids; nearL = g.players.filter(function (q) { return q && q !== h && q.alive && q.type !== PT.BOT && nb.has(q.id) && !g.friendly(h, q); }); }
    const near = nearL.filter(function (q) { return q.alive; });
    near.sort(function (a, b) { return g.atWar(h, b) - g.atWar(h, a) || b.troops - a.troops; });
    const s = '<p>' + (off ? 'Über Gräben ziehen, um sie zuzuschütten.' : 'Ziehe eine Linie über dein Land. Nur dort wird der Gegner langsam.') + ' <small>' + (have + n) + ' von ' + room + ' Gräben · ' + (n ? 'kostet ' + fmt(g.trenchCost(h, Math.min(n, room - have))) : fmt(g.trenchCost(h, 1)) + ' pro Stück') + '</small></p>' +
      '<div><button type="button" data-d="dig" aria-pressed="' + !off + '">Graben ziehen</button><button type="button" data-d="fill" aria-pressed="' + off + '">Zuschütten</button>' +
      near.slice(0, 2).map(function (q) { return '<button type="button" data-d="l' + q.id + '">Grenze zu ' + esc(q.name) + ' sichern</button>'; }).join('') + '<button type="button" class="dgo" data-d="end">Fertig</button></div>';
    if (s !== shownBar) { shownBar = s; bar.innerHTML = s; }
  }
  K.tool = function (on) {
    if (on === undefined) on = !K.on;
    if (on && !K.can()) return;
    if (on) makeBar(); if (!bar) return;
    K.on = !!on; off = false; draft = null; last = null; down = null; fingers.clear(); shownBar = ''; nearAt = -1e9;
    bar.hidden = !K.on; document.body.classList.toggle('digging', K.on);
    if ($('bDig')) $('bDig').setAttribute('aria-pressed', K.on ? 'true' : 'false');
    paintBar();
  };
  K.reset = function () { if (K.on) K.tool(false); SHAPE.clear(); };
  K.hud = function (g) { if ($('bDig')) $('bDig').hidden = !(g.eco && g.phase === 'play' && g.human.alive); if (K.on) { if (K.can()) paintBar(); else K.tool(false); } };

  // ---------------------------------------------------------------- trenches on the map
  // Per p.gr (always a new array when something changed): the links between neighbouring cells, straight, with teeth like the
  // trenches on old aerial photographs. Nothing small on them, no men and no guns (Lenno, 26.12.2026)
  const SHAPE = new Map();
  function shape(g, p) {
    let s = SHAPE.get(p.id); if (s && s.src === p.gr && s.g === g) return s;
    const w = Math.ceil(g.W / C), at = new Map(), seg = [];
    for (let i = 0; i < p.gr.length; i += 3) at.set(p.gr[i], i);
    const X = function (c) { return (c % w) * C + 2; }, Y = function (c) { return Math.floor(c / w) * C + 2; };
    for (const e of at) {
      const c = e[0], x = X(c), y = Y(c); let any = false;
      for (const d of [1, w, w + 1, w - 1, -1, -w, -w - 1, -w + 1]) {
        if (!at.has(c + d)) continue;
        if (Math.abs(d) !== 1 && Math.abs(d) !== w && (at.has(c + (d > 0 ? w : -w)) || at.has(c + d - (d > 0 ? w : -w)))) continue;   // (a corner cell joins them already)
        any = true; if (d > 0) seg.push([x, y, X(c + d), Y(c + d), e[1], c]);
      }
      if (!any) seg.push([x - 1.7, y, x + 1.7, y, e[1], c]);
    }
    s = { src: p.gr, g: g, seg: seg, w: w, X: X, Y: Y }; SHAPE.set(p.id, s); return s;
  }
  function zig(ctx, a, z, ox, oy, k) {
    const dx = a[2] - a[0], dy = a[3] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * k, ny = dx / l * k, P = function (f, s, m) { ctx[m || 'lineTo']((a[0] + dx * f + nx * s) * z + ox, (a[1] + dy * f + ny * s) * z + oy); };
    P(0, 0, 'moveTo'); if (k > 0) { P(0.27, 0); P(0.33, 1); P(0.67, 1); P(0.73, 0); } P(1, 0);
  }
  // Near (29.12.2026, Lenno: «genauer, nicht mehr als Symbol, so wie die Städte»): a trench as it is dug, from above, in
  // tiles: churned ground, the thrown-up earth on both sides lit from the top left (stil.md), the cut with its sunlit far
  // wall and its floor, from closer duckboards along it; square fire bays. Still nothing on it, no men and no guns
  // (26.12.2026). Hurt: shell holes, filled in here and there. Young: being dug, spoil in heaps, the cut not yet through.
  function dug(ctx, g, p, all, hurt, young, z, ox, oy, line, col) {
    const sh = function (dx, dy, f) { ctx.save(); ctx.translate(dx * z, dy * z); f(); ctx.restore(); }, fine = z >= 14;
    line(all.concat(young), 2.3 * z, 'rgba(' + p.r + ',' + p.g + ',' + p.b + ',.16)');            // the owner's ground
    line(all, 2 * z, 'rgba(96,74,48,.32)');                                                       // churned, trodden
    sh(0.14, 0.16, function () { line(all, 1.55 * z, 'rgba(34,24,16,.38)'); });                  // the mounds' shadow
    line(all, 1.5 * z, '#9c8058'); sh(-0.07, -0.07, function () { line(all, 1.12 * z, '#b39570'); });
    sh(-0.13, -0.13, function () { line(all, 0.62 * z, 'rgba(206,182,140,.55)'); });              // light on the tops
    ctx.lineJoin = 'miter';
    line(all, 0.74 * z, '#2c2017');                                                               // the cut
    sh(0.09, 0.09, function () { line(all, 0.52 * z, '#6e533a'); });                             // its far wall, in the sun
    sh(0.05, 0.05, function () { line(all, 0.3 * z, '#47352a'); });                               // the floor
    if (fine) sh(0.05, 0.05, function () { line(all, 0.24 * z, '#8c7051', [0.09 * z, 0.13 * z]); });   // duckboards
    ctx.lineJoin = 'round';
    if (fine) {   // clods of earth along the mounds
      ctx.fillStyle = 'rgba(70,52,34,.5)';
      for (const a of all) for (let i = 0; i < 5; i++) {
        const f = rnd(a[5], i), side = rnd(a[5], i + 7) < 0.5 ? -1 : 1, dx = a[2] - a[0], dy = a[3] - a[1], l = Math.hypot(dx, dy) || 1;
        const x = a[0] + dx * f - dy / l * side * (0.62 + 0.18 * rnd(a[5], i + 3)), y = a[1] + dy * f + dx / l * side * (0.62 + 0.18 * rnd(a[5], i + 3));
        ctx.fillRect(x * z + ox, y * z + oy, Math.max(1, 0.12 * z), Math.max(1, 0.1 * z));
      }
    }
    for (const a of hurt) for (let i = 0; i < 2; i++) {   // shell holes, and the trench filled in by them
      const f = 0.25 + 0.5 * rnd(a[5], i + 20), x = (a[0] + (a[2] - a[0]) * f) * z + ox, y = (a[1] + (a[3] - a[1]) * f) * z + oy, r = (0.55 + 0.3 * rnd(a[5], i + 30)) * z;
      ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, TAU); ctx.fillStyle = '#a08660'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#4d3a2a'; ctx.fill();
      ctx.beginPath(); ctx.arc(x + 0.12 * r, y + 0.12 * r, r * 0.72, 0, TAU); ctx.fillStyle = '#6a5038'; ctx.fill();
    }
    // being dug: heaps of earth first, a cut that is not through yet
    line(young, 1.3 * z, 'rgba(156,128,88,.85)', [0.55 * z, 0.75 * z]);
    line(young, 0.42 * z, 'rgba(44,32,23,.8)', [0.35 * z, 0.95 * z]);
  }
  // ---- near, in the style of the towns (29.12.2026, Lenno: «so wie die Städte, realistischer»): painted with the towns' painter
  // (G.Oben, 06n_oben.js) in art pixels, heights and long violet shadows to the lower right, per piece of PIECE x PIECE tiles,
  // once for each state of its trenches. A trench as from an aircraft: the earth thrown up on both sides, the narrow cut with
  // its floor of duckboards, fire bays and traverses like a row of battlements. Nothing on it, no men and no guns (26.12.2026)
  const PIECE = 32, PX = 14, PICS = new Map();   // tiles a piece, painter pixels a tile; the pictures by player and piece
  const EARTH = [0x9a7a52, 0xa8875c, 0xb39468, 0x8d6e48], FLOOR = 0x4a3a2b, BOARD = 0x8f6c46, CRATER = 0x5b4632;
  function bays(P, a, x0, y0, f) {   // the line of one link as battlements: f(xa, ya, xb, yb) for each straight bit, in painter pixels
    const ax = (a[0] - x0) * PX - P.cx, ay = (a[1] - y0) * PX - P.cy, bx = (a[2] - x0) * PX - P.cx, by = (a[3] - y0) * PX - P.cy;
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, n = Math.max(1, Math.round(l / 11)), L = l / n, A = 5;
    let px = ax, py = ay;
    for (let j = 0; j < n; j++) {
      const o = j > 0 && j < n - 1 && j % 2 ? A : 0, sx = ax + ux * L * j + nx * o, sy = ay + uy * L * j + ny * o, ex = sx + ux * L, ey = sy + uy * L;
      if (Math.abs(px - sx) + Math.abs(py - sy) > 0.5) f(px, py, sx, sy); f(sx, sy, ex, ey); px = ex; py = ey;
    }
    if (Math.abs(px - bx) + Math.abs(py - by) > 0.5) f(px, py, bx, by);
  }
  function paint(g, p, list, X0, Y0) {
    const O = G.Oben, P = new O.P(PIECE * PX, PIECE * PX), soil = function (u, v) { const h = O.hash(Math.floor(u), Math.floor(v), 11); return EARTH[h < 0.55 ? 1 : h < 0.8 ? 0 : h < 0.93 ? 2 : 3]; };
    const each = function (st, f) { for (const e of list) if (e[1] === st || (st < 0 && e[1] !== 2)) bays(P, e[0], X0, Y0, f); };
    const run = function (st, w, col, z, cap) { each(st, function (xa, ya, xb, yb) { P.line(xa, ya, xb, yb, w, col, z); if (cap) P.disc(xb, yb, w / 2, col, z); }); };
    P.ink = 70; run(-1, 22, OWN_T(p), 0, true); run(2, 18, OWN_T(p), 0, true); P.ink = 255;   // the trodden ground, in the owner's colour
    run(-1, 14, soil, 4, true);                                                                // the earth thrown up, the parapet
    run(-1, 6, FLOOR, 0, true);                                                                // the cut; the shadow falls into it
    each(-1, function (xa, ya, xb, yb) {                                                       // duckboards across its floor
      const l = Math.hypot(xb - xa, yb - ya), ux = (xb - xa) / (l || 1), uy = (yb - ya) / (l || 1);
      for (let t = 1; t < l; t += 3) P.line(xa + ux * t - uy * 1.6, ya + uy * t + ux * 1.6, xa + ux * t + uy * 1.6, ya + uy * t - ux * 1.6, 1, BOARD, 0.2);
    });
    for (const e of list) if (e[1] === 1) {                                                    // shot to pieces: shell holes, filled in here and there
      for (let i = 0; i < 3; i++) {
        const a = e[0], f = 0.15 + 0.7 * rnd(a[5], i + 20), x = (a[0] + (a[2] - a[0]) * f - X0) * PX - P.cx + (rnd(a[5], i + 40) - 0.5) * 8, y = (a[1] + (a[3] - a[1]) * f - Y0) * PX - P.cy + (rnd(a[5], i + 50) - 0.5) * 8, r = 5 + 3 * rnd(a[5], i + 30);
        P.disc(x, y, r + 3, soil, 2.2); P.disc(x, y, r, CRATER, 0); P.disc(x - r * 0.25, y - r * 0.25, r * 0.45, 0x6e5640, 0);
      }
    }
    each(2, function (xa, ya, xb, yb) {                                                        // being dug: heaps of earth, the cut here and there
      const l = Math.hypot(xb - xa, yb - ya); for (let t = 0; t < l; t += 7) { const x = xa + (xb - xa) * t / l, y = ya + (yb - ya) * t / l; P.disc(x + 4, y - 3, 3.4, soil, 2.5); if ((t / 7 | 0) % 2) P.line(x, y, x + (xb - xa) / l * 5, y + (yb - ya) / l * 5, 5, FLOOR, 0); }
    });
    const px = P.finish([p.r, p.g, p.b]), c = document.createElement('canvas'); c.width = P.w; c.height = P.h;
    const cx = c.getContext('2d'), im = cx.createImageData(P.w, P.h); new Uint32Array(im.data.buffer).set(px); cx.putImageData(im, 0, 0);
    return c;
  }
  function OWN_T(p) { return G.Oben.OWN + 70; }   // (the owner's colour, darker)
  // the pieces in sight: painted when their trenches changed, at most two new ones a frame; false: none could be shown
  function painted(ctx, g, p, s, segs, z, ox, oy, cw, ch) {
    const by = new Map();
    for (const e of segs) { const a = e[0]; for (const X of [Math.floor((Math.min(a[0], a[2]) - 1) / PIECE), Math.floor((Math.max(a[0], a[2]) + 1) / PIECE)]) for (const Y of [Math.floor((Math.min(a[1], a[3]) - 1) / PIECE), Math.floor((Math.max(a[1], a[3]) + 1) / PIECE)]) by.set(X + ',' + Y, 1); }
    let budget = 2, all = true; ctx.imageSmoothingEnabled = false;
    for (const k of by.keys()) {
      const i = k.indexOf(','), X0 = +k.slice(0, i) * PIECE, Y0 = +k.slice(i + 1) * PIECE, x = X0 * z + ox, y = Y0 * z + oy;
      if (x > cw || y > ch || x + PIECE * z < 0 || y + PIECE * z < 0) continue;
      const l = []; for (const e of segs) { const a = e[0]; if (Math.max(a[0], a[2]) >= X0 - 2 && Math.min(a[0], a[2]) <= X0 + PIECE + 2 && Math.max(a[1], a[3]) >= Y0 - 2 && Math.min(a[1], a[3]) <= Y0 + PIECE + 2) l.push(e); }
      let sig = l.length; for (const e of l) sig = (sig * 31 + e[0][4] * 3 + e[1]) % 1000000007;
      const key = p.id + ':' + k; let c = PICS.get(key);
      if (!c || c.sig !== sig) { if (budget-- > 0) { const pic = paint(g, p, l, X0, Y0); c = { pic: pic, sig: sig }; PICS.set(key, c); if (PICS.size > 400) PICS.delete(PICS.keys().next().value); } }
      if (c) ctx.drawImage(c.pic, x, y, PIECE * z, PIECE * z); else all = false;
    }
    return all;
  }
  K.ground = function (ctx, g, z, ox, oy, v, now, dpr) {
    if (!g.eco || z < 0.5) return;
    const cw = v.cw, ch = v.ch, m = 4 * z, near = z >= 7;
    // the Steam version: dug in 3D (src/06z_steam_front.js), what is still being dug as before
    const dug3 = near && !!G.Steam && G.Steam.trenches(ctx, g, z, ox, oy, dpr, now, function (fn) {
      for (const p of g.players) {
        if (!p || !p.alive || !p.gr || !p.gr.length) continue; const s = shape(g, p), all = p === g.human || g.friendly(p, g.human);
        for (const a of s.seg) { const x = a[0] * z + ox, y = a[1] * z + oy; if (x < -12 * z || y < -12 * z || x > cw + 12 * z || y > ch + 12 * z || g.ticks - p.gr[a[4] + 1] < G.FRONT.ticks || (!all && !G.fogSeen(g, g.trenchTile(a[5])))) continue; fn(a, p.gr[a[4] + 2] < 0.6); }
      }
    });
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const p of g.players) {
      if (!p || !p.alive || !p.gr || !p.gr.length) continue;
      const s = shape(g, p), own = p === g.human, full = [], young = [], hurt = [];
      for (const a of s.seg) {
        const x = a[0] * z + ox, y = a[1] * z + oy; if (x < -m || y < -m || x > cw + m || y > ch + m) continue;
        if (!own && !g.friendly(p, g.human) && !G.fogSeen(g, g.trenchTile(a[5]))) continue;
        const k = (g.ticks - p.gr[a[4] + 1]) / G.FRONT.ticks; (k < 1 ? young : p.gr[a[4] + 2] < 0.6 ? hurt : full).push(a);
      }
      if (!full.length && !young.length && !hurt.length) continue;
      const col = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')', kz = near ? 1 : 0, line = function (l, w, c, dash) { if (!l.length) return; ctx.beginPath(); for (const a of l) zig(ctx, a, z, ox, oy, kz); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.setLineDash(dash || []); ctx.stroke(); };
      const all = full.concat(hurt);
      if (!near) {   // from far: a dark line with short bars, in the colour of its owner
        const w = Math.max(3, Math.min(6, z * 1.1));
        line(all, w + 2, 'rgba(20,16,12,.9)'); line(all, w - 0.5, col); line(hurt, w - 0.5, 'rgba(20,16,12,.55)', [2, 5]); line(young, w, 'rgba(20,16,12,.55)', [3, 5]);
        continue;
      }
      if (dug3) { line(young, 0.3 * z, 'rgba(48,34,24,.55)', [z * 0.5, z * 0.7]); continue; }
      if (G.Oben && typeof document !== 'undefined') {   // painted like the towns; until a piece is painted, the lines
        const segs = []; for (const a of full) segs.push([a, 0]); for (const a of hurt) segs.push([a, 1]); for (const a of young) segs.push([a, 2]);
        if (painted(ctx, g, p, s, segs, z, ox, oy, cw, ch)) continue;
      }
      dug(ctx, g, p, all, hurt, young, z, ox, oy, line, col);
    }
    if (K.on && draft && draft.size) { ctx.setLineDash([]); for (const c of draft) { const t = g.trenchTile(c), x = (t % g.W - 2) * z + ox, y = (Math.floor(t / g.W) - 2) * z + oy; ctx.fillStyle = off ? 'rgba(230,80,60,.45)' : 'rgba(244,183,64,.55)'; ctx.fillRect(x, y, C * z, C * z); } }
    ctx.restore();
  };

  // ---------------------------------------------------------------- over the map: A-10s, who gathers
  // One run of an A-10 over an attack: where it fires, which way it comes (from its own land to the enemy's), which way it leaves
  const RUN = 13000;
  function casRun(g, at, S, m, i, z) {
    const own = function (x, y) { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= g.W || y >= g.H ? -1 : g.owner[y * g.W + x]; };
    const px = S.x + (rnd(m, i) - 0.5) * 6, py = S.y + (rnd(m, i + 5) - 0.5) * 6, w0 = rnd(m, i + 9) * TAU; let best = -1, b = w0;
    for (let k = 0; k < 12; k++) { const w = w0 + k * TAU / 12, c = Math.cos(w), s = Math.sin(w); let q = 0; for (const d of [5, 7, 9]) { if (own(px + c * d, py + s * d) === at.tid) q += 2; if (own(px - c * d, py - s * d) === at.a.id) q++; } if (q > best) { best = q; b = w; } }
    return { m: m, x: px, y: py, a: b, c: Math.cos(b), s: Math.sin(b), v: Math.max(4, 105 / z), t: rnd(m, i + 3) < 0.5 ? 1 : -1, on: best >= 5 };
  }
  // where it is t seconds into its run: over its place after 3.4, from 4 on a wide bank away
  function casAt(r, t) {
    const s = r.v * (t - 3.4), s0 = r.v * 0.6; if (s <= s0) return { x: r.x + r.c * s, y: r.y + r.s * s, a: r.a };
    const T = t - 4, W = 0.42 * r.t; let x = r.x + r.c * s0, y = r.y + r.s * s0, a = r.a; const n = 8, d = T / n;   // (the turn comes on softly: its rate grows over the first second)
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * d; a = r.a + W * (u < 1 ? u * u / 2 : u - 0.5); x += Math.cos(a) * r.v * d; y += Math.sin(a) * r.v * d; }
    return { x: x, y: y, a: r.a + W * (T < 1 ? T * T / 2 : T - 0.5) };
  }
  K.above = function (ctx, g, z, ox, oy, v, now, dpr) {
    if (!g.eco) return;
    const h = g.human, RL = G.Rework && G.Rework.on ? G.Rework : null;
    if (RL && RL.skin && z >= 2) for (const at of g.attacks) {
      if (!at.active || !(at.cas > 0.02) || at.cx === undefined) continue;
      if (at.a !== h && !G.fogSeen(g, at.cy * g.W + at.cx)) continue;
      const S = at.vis || (at.vis = { x: at.cx, y: at.cy, t: now }), f = 1 - Math.exp(-Math.min(500, now - S.t) / 1800); S.t = now; S.x += (at.cx - S.x) * f; S.y += (at.cy - S.y) * f;
      // one after the other they come in straight and low over the front, fire once, bank away and are gone (26.12.2026: calm)
      const n = Math.min(3, Math.max(1, Math.round((at.a.cas || 1) / 4))), L = Math.max(24, z * 2.6), RS = S.r || (S.r = []);
      for (let i = 0; i < n; i++) {
        const c = now / RUN + i / n + at.id * 0.37, m = Math.floor(c), t = (c - m) * RUN / 1000; if (t > 8.4) { RS[i] = null; continue; }
        let r = RS[i]; if (!r || r.m !== m) r = RS[i] = casRun(g, at, S, m, i, z); if (!r) continue;
        const a = casAt(r, t), x = a.x * z + ox, y = a.y * z + oy, al = Math.min(1, t / 0.9, (8.4 - t) / 1.6); if (al <= 0) continue;
        const tx = (r.x + r.c * 7) * z + ox, ty = (r.y + r.s * 7) * z + oy; if (Math.max(x, tx) < -80 || Math.max(y, ty) < -80 || Math.min(x, tx) > v.cw + 80 || Math.min(y, ty) > v.ch + 80) continue;
        const f = t - 3; if (r.on && f > 0 && f < 3) {   // the burst: one line of dust running over the ground ahead of it
          const g0 = ctx.globalAlpha, R = G.Real; if (f < 0.9) { ctx.strokeStyle = 'rgba(255,226,150,' + (0.8 * Math.min(1, f / 0.1, (0.9 - f) / 0.25)).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, z * 0.07); ctx.lineCap = 'round'; ctx.beginPath(); for (let j = 0; j < 4; j++) { const q = (f * 2.6 + j / 4) % 1, X = x + r.c * L * 0.48, Y = y + r.s * L * 0.48, h = f / 0.9, gx = (r.x + r.c * (5 + 4 * h)) * z + ox - X, gy = (r.y + r.s * (5 + 4 * h)) * z + oy - Y; ctx.moveTo(X + gx * q, Y + gy * q); ctx.lineTo(X + gx * Math.min(1, q + 0.13), Y + gy * Math.min(1, q + 0.13)); } ctx.stroke(); ctx.lineCap = 'butt'; }
          for (let j = 0; j < 7; j++) { const q = (f - 0.15 - j * 0.11) / 1.7; if (q <= 0 || q >= 1) continue; const e = 5 + 4 * j / 6, o = (rnd(j, m) - 0.5) * 0.7; R.soft(ctx, 'ash' + j % 3, (r.x + r.c * e - r.s * o) * z + ox, (r.y + r.s * e + r.c * o) * z + oy - z * 0.5 * q, z * (0.35 + 0.75 * Math.sqrt(q)), 0.75 * (1 - q)); }
          ctx.globalAlpha = g0;
        }
        const up = 0.45 + 0.75 * Math.min(1, Math.abs(t - 3.4) / 3); ctx.save(); ctx.globalAlpha = 0.28 * al; RL.skin(ctx, 'cas', at.a, x + L * 0.35 * up, y + L * 0.45 * up, L, a.a, dpr, 2); ctx.globalAlpha = al; RL.skin(ctx, 'cas', at.a, x, y, L, a.a, dpr); ctx.restore();
      }
    }
    for (const q of g.players) {
      const e = q && q.alive && q.gath; if (!e || e.q !== h.id || !e.by || g.ticks > e.at) continue;
      const x = e.x * z + ox, y = e.y * z + oy, k = (now / 900) % 1; if (x < -40 || y < -40 || x > v.cw + 40 || y > v.ch + 40) continue;
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, 16 + 16 * k, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,106,84,' + (0.9 * (1 - k)).toFixed(3) + ')'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - 15); ctx.lineTo(x + 14, y + 10); ctx.lineTo(x - 14, y + 10); ctx.closePath(); ctx.fillStyle = '#ff6a54'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#2a0f0b'; ctx.stroke();
      ctx.fillStyle = '#2a0f0b'; ctx.fillRect(x - 1.7, y - 6, 3.4, 9); ctx.fillRect(x - 1.7, y + 5, 3.4, 3);
      const s = 'Truppen sammeln sich: ' + Math.max(1, Math.ceil((e.at - g.ticks) / 10)) + ' s'; ctx.font = '700 13px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12,18,28,.9)'; ctx.strokeText(s, x, y + 27); ctx.fillStyle = '#ffd9d2'; ctx.fillText(s, x, y + 27); ctx.restore();
    }
  };

  // Fighters over a fight (f.post, src/04f_waffen.js): each round of a few seconds one lets a missile go at the enemy's side
  const SUP = new WeakMap(), ROUND = 3400;
  K.support = function (ctx, g, u, fl, z, ox, oy, now, dpr) {
    const RL = G.Rework, zz = z * (g.S || 1); if (zz < 3 || !RL || !RL.homing) return;
    let s = SUP.get(u); if (!s) SUP.set(u, s = { n: -1, to: null }); const t = now + (u.id * 977) % ROUND, n = Math.floor(t / ROUND), q = (t - n * ROUND) / 1000;
    if (n !== s.n) {
      s.n = n; s.to = null; const r = G.WAFFEN.cap.sup * g.S * g.reach * 0.75, me = u.owner, foe = new Set();
      for (const at of g.attacks) if (at.active && at.tid && (at.a === me || at.tid === me.id)) foe.add(at.a === me ? at.tid : at.a.id);
      if (foe.size) for (let i = 0; i < 20; i++) { const w = rnd(n, i) * TAU, d = r * Math.sqrt(rnd(i, n)), x = Math.round(u.dx + Math.cos(w) * d), y = Math.round(u.dy + Math.sin(w) * d); if (x > 0 && y > 0 && x < g.W && y < g.H && foe.has(g.owner[y * g.W + x])) { s.to = [x, y]; s.x = fl.x; s.y = fl.y; s.h = fl.a; break; } }
    }
    if (!s.to) return; const X = (s.to[0] + 0.5) * z + ox, Y = (s.to[1] + 0.5) * z + oy;
    if (q < 1) RL.homing(ctx, u.owner, (s.x + 0.5) * z + ox, (s.y + 0.5) * z + oy, X, Y, q, s.h, zz, dpr, now); else RL.strike(ctx, 2, X, Y, Math.min(30, zz * 0.9), q - 1, n, 0);
  };

  // ---------------------------------------------------------------- the page «Krieg»
  const clock = function (t) { t = Math.max(0, Math.floor(t / 10)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); };
  function chart(r) {
    const n = r.h.length / 4; if (n < 2) return '';
    let top = 1; for (let i = 0; i < n; i++) top = Math.max(top, r.h[i * 4 + 1], r.h[i * 4 + 2]);
    const t0 = r.h[0], t1 = r.h[(n - 1) * 4], P = function (k) { let s = ''; for (let i = 0; i < n; i++) s += (i ? 'L' : 'M') + (600 * (r.h[i * 4] - t0) / Math.max(1, t1 - t0)).toFixed(1) + ' ' + (84 - 78 * r.h[i * 4 + k] / top).toFixed(1); return s; };
    return '<svg class="kwLine" viewBox="0 0 600 90" preserveAspectRatio="none" role="img" aria-label="Verluste im Verlauf"><path d="M0 84H600" stroke="rgba(255,255,255,.15)" fill="none"/><path d="' + P(2) + '" fill="none" stroke="#63d391" stroke-width="2.500" vector-effect="non-scaling-stroke"/><path d="' + P(1) + '" fill="none" stroke="#ff8a80" stroke-width="2.500" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="kwLeg"><span><i style="--c:#ff8a80"></i>deine Verluste</span><span><i style="--c:#63d391"></i>Verluste des Gegners</span></div>';
  }
  // one sentence on what is missing most
  K.tip = function (g, h, q, r) {
    const out = h.out.filter(function (a) { return a.active && a.tid === q.id; }), inc = h.inc.filter(function (a) { return a.active && a.a === q; }), min = (h.income || 0) * 60, war = r ? r.gold / Math.max(1, (r.at - r.t) / 600) : 0;
    if (inc.length && !out.length) {
      if (!(h.gr && h.gr.length)) return ['Er greift an, und du hast keine Gräben. Zieh eine Linie hinter die Grenze.', 'dig'];
      if (inc.some(function (a) { return a.cas > 0; })) return ['Über der Front kreisen A-10. Eine Flugabwehrkanone nahe der Front holt sie herunter.'];
      return ['Deine Front hält besser mit Geschützen in den Gräben (Forschung, Land).'];
    }
    if (out.length) {
      const wide = out.some(function (a) { return a.goal < 0 && a.spot < 0 && (a.part || 0) < G.FRONT.all * 0.8; }), air = Math.min.apply(null, out.map(function (a) { return a.air || 0; }));
      if (h.gold < min * 0.1 && war > min) return ['Der Krieg kostet mehr, als du verdienst. Kürzere Angriffe oder Frieden.'];
      if (wide) return ['Du greifst auf der ganzen Front mit wenig Truppen an: viele Verluste. Zieh lieber einen Keil (rechts ziehen).'];
      if (air < -0.25) return ['Er beherrscht die Luft. ' + (g.jagd ? 'Mehr Jäger auf Flugplätzen nahe der Front.' : 'Eine Flugabwehr oder Kanone nahe der Front hilft.')];
      if (q.gr && q.gr.length > 9 && !g.lineLv(h, 'artil') && !(h.cas >= 1)) return ['Er hat Gräben. Haubitzen (Forschung, Land), A-10 oder Bomben brechen sie auf.'];
      if (G.WELT.tanks && (h.tank || 0) < 1) return ['Ohne Panzer verlierst du viel mehr Truppen. Fenster «Armee».'];
      if (q.will !== undefined && q.will < 45) return ['Er ist fast am Ende. Seine Hauptstadt entscheidet.'];
      return ['Es läuft. Bomben auf seine Städte schwächen Nachschub und Willen.'];
    }
    return ['Gerade kein Angriff. Ein geplanter Pfeil (Planansicht) reift und trifft härter.'];
  };
  K.page = function (g, h) {
    css();
    const m = h.wst || {}, ids = Object.keys(m).map(Number).sort(function (a, b) { return m[b].at - m[a].at; }), wars = g.warsOf(h).filter(function (q) { return q.type !== PT.BOT && q.alive; });
    for (const q of wars) if (ids.indexOf(q.id) < 0) ids.push(q.id);
    let s = '<div class="wbtns"><button type="button" class="wb" data-act="we:dig">' + G.ui.svg('defense', 16) + 'Gräben ziehen</button></div>' + G.Handel.home(g, h) + G.Kurve.people(g, h, true);
    if (!ids.length) return s + '<p class="notes">Noch kein Krieg. Hier siehst du dann Verluste, Kosten, gewonnenes Land und was dir fehlt.</p>';
    for (const id of ids.slice(0, 8)) {
      const q = g.players[id], r = m[id], live = wars.indexOf(q) >= 0, top = r ? Math.max(1, r.lost, r.kill) : 1, mins = r ? Math.max(0.5, (r.at - r.t) / 600) : 1, tip = live ? K.tip(g, h, q, r) : null;
      const land = r ? Math.round(1000 * (r.won - r.gone) / Math.max(1, g.map.landTiles)) / 10 : 0;
      s += '<div class="wbox kwBox"><div class="whd">' + G.ui.svg('sword', 16) + esc(q.name) + ' <small>' + (!q.alive ? 'besiegt' : live ? 'Krieg' + (r ? ' seit ' + clock(g.ticks - r.t) : '') : 'vorbei') + '</small></div>';
      if (r) s += '<div class="kwBars"><span>Du verloren</span><i style="--c:#ff8a80;width:' + (100 * r.lost / top).toFixed(1) + '%"></i><b>' + fmt(r.lost) + '</b><span>Er verloren</span><i style="--c:#63d391;width:' + (100 * r.kill / top).toFixed(1) + '%"></i><b>' + fmt(r.kill) + '</b></div>' + chart(r) +
        '<div class="kwNum"><span><b>' + fmt(r.gold / mins) + '</b>Gold pro Minute</span><span><b>' + fmt(r.gold) + '</b>Gold bisher</span><span><b class="' + (land < 0 ? 'neg' : 'pos') + '">' + (land > 0 ? '+' : land < 0 ? '−' : '') + String(Math.abs(land)).replace('.', ',') + ' %</b>Land der Welt</span>' + (live && q.will !== undefined ? '<span><b>' + Math.round(q.will) + ' %</b>sein Wille</span>' : '') + '</div>';
      if (tip) s += '<div class="kwTip">' + tip[0] + '</div>' + (tip[1] ? '<div class="wbtns"><button type="button" class="wb" data-act="we:line:' + q.id + '">Grenze zu ' + esc(q.name) + ' sichern <small>' + fmt(g.trenchCost(h, Math.min(20, g.trenchRoom(h)))) + ' für 20</small></button></div>' : '');
      s += '</div>';
    }
    return s;
  };
})(globalThis.G = globalThis.G || {});
