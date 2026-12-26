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
  // Per p.gr (always a new array when something changed): the links between neighbouring cells, as zigzag lines in tiles
  const SHAPE = new Map();
  function shape(g, p) {
    let s = SHAPE.get(p.id); if (s && s.src === p.gr && s.g === g) return s;
    const w = Math.ceil(g.W / C), at = new Map(), seg = [], gun = [];
    for (let i = 0; i < p.gr.length; i += 3) at.set(p.gr[i], i);
    const X = function (c) { return (c % w) * C + 2 + (rnd(c, 1) - 0.5) * 1.1; }, Y = function (c) { return Math.floor(c / w) * C + 2 + (rnd(c, 2) - 0.5) * 1.1; };
    for (const e of at) {
      const c = e[0], x = X(c), y = Y(c); let any = false;
      for (const d of [1, w, w + 1, w - 1, -1, -w, -w - 1, -w + 1]) {
        if (!at.has(c + d)) continue;
        if (Math.abs(d) !== 1 && Math.abs(d) !== w && (at.has(c + (d > 0 ? w : -w)) || at.has(c + d - (d > 0 ? w : -w)))) continue;   // (a corner cell joins them already)
        any = true; if (d > 0) seg.push([x, y, X(c + d), Y(c + d), e[1], c]);
      }
      if (!any) seg.push([x - 1.7, y, x + 1.7, y, e[1], c]);
      if ((c % w + 2 * Math.floor(c / w)) % 3 === 0) gun.push([x, y, c, e[1]]);
    }
    s = { src: p.gr, g: g, seg: seg, gun: gun, w: w, X: X, Y: Y }; SHAPE.set(p.id, s); return s;
  }
  function zig(ctx, a, z, ox, oy, k) {
    const dx = a[2] - a[0], dy = a[3] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * k, ny = dx / l * k, P = function (f, s, m) { ctx[m || 'lineTo']((a[0] + dx * f + nx * s) * z + ox, (a[1] + dy * f + ny * s) * z + oy); };
    P(0, 0, 'moveTo'); if (k > 0) { P(0.2, 1); P(0.42, 1); P(0.58, -1); P(0.8, -1); } P(1, 0);
  }
  // who fights at a trench: an enemy tile close by with an attack under way (looked at twice a second)
  const HOT = new Map();
  function hot(g, p, c, x, y, now) {
    let e = HOT.get(c); if (e && now - e.at < 500) return e; if (HOT.size > 3000) HOT.clear();
    e = { at: now, a: null }; HOT.set(c, e);
    for (let i = 0; i < 16; i++) { const a = i / 8 * TAU, r = i < 8 ? 5 : 8, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r); if (X < 0 || Y < 0 || X >= g.W || Y >= g.H) continue; const o = g.owner[Y * g.W + X]; if (!o || o === p.id) continue; if (g.attacks.some(function (t) { return t.active && ((t.tid === p.id && t.a.id === o) || (t.a === p && t.tid === o)); })) { e.a = a; break; } }
    return e;
  }
  K.ground = function (ctx, g, z, ox, oy, v, now, dpr) {
    if (!g.eco || z < 0.5) return;
    const cw = v.cw, ch = v.ch, m = 4 * z, near = z >= 7, RL = G.Rework && G.Rework.on ? G.Rework : null;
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
      const col = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')', kz = near ? 0.5 : 0, line = function (l, w, c, dash) { if (!l.length) return; ctx.beginPath(); for (const a of l) zig(ctx, a, z, ox, oy, kz); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.setLineDash(dash || []); ctx.stroke(); };
      const all = full.concat(hurt);
      if (!near) {   // from far: a dark line with short bars, in the colour of its owner
        const w = Math.max(3, Math.min(6, z * 1.1));
        line(all, w + 2, 'rgba(20,16,12,.9)'); line(all, w - 0.5, col); line(hurt, w - 0.5, 'rgba(20,16,12,.55)', [2, 5]); line(young, w, 'rgba(20,16,12,.55)', [3, 5]);
        continue;
      }
      line(young, 1.5 * z, 'rgba(120,88,56,.45)'); line(young, 0.5 * z, 'rgba(48,34,24,.6)', [z * 0.8, z * 0.9]);
      line(all, 1.9 * z, 'rgba(92,66,42,.55)'); line(all, 1.45 * z, '#a98558'); line(all, 1.1 * z, '#7a5a3a'); line(all, 0.75 * z, '#33251a'); line(all, 0.3 * z, '#4d3a29');
      line(hurt, 1.5 * z, 'rgba(120,96,66,.85)', [z * 0.7, z * 2.1]);
      // sandbags, wire posts and soldiers
      if (z >= 14) for (const a of all) {
        const dx = a[2] - a[0], dy = a[3] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
        for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) { const f = (i + 0.5) / 5, o = (f > 0.2 && f < 0.45 ? 0.5 : f > 0.55 && f < 0.8 ? -0.5 : 0) + sd * 0.72; ctx.beginPath(); ctx.ellipse((a[0] + dx * f + nx * o) * z + ox, (a[1] + dy * f + ny * o) * z + oy, z * 0.26, z * 0.17, Math.atan2(dy, dx), 0, TAU); ctx.fillStyle = i % 2 ? '#cbb78c' : '#bba578'; ctx.fill(); ctx.lineWidth = Math.max(0.6, z * 0.03); ctx.strokeStyle = 'rgba(60,44,28,.7)'; ctx.stroke(); }
        const t = now / 1000, h = hot(g, p, a[5], a[0], a[1], now);
        for (let i = 0; i < 2; i++) { const f = 0.15 + 0.7 * rnd(a[5], 5 + i) + Math.sin(t * 0.35 + i * 3 + a[5]) * 0.12, o = f > 0.2 && f < 0.45 ? 0.45 : f > 0.55 && f < 0.8 ? -0.45 : 0, x = (a[0] + dx * f + nx * o) * z + ox, y = (a[1] + dy * f + ny * o) * z + oy; ctx.beginPath(); ctx.arc(x, y, z * 0.17, 0, TAU); ctx.fillStyle = '#4b5a37'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, z * 0.085, 0, TAU); ctx.fillStyle = col; ctx.fill();
          if (h.a !== null && rnd(Math.floor(now / 130) + i * 7, a[5]) > 0.72) { const q = h.a + (rnd(Math.floor(now / 130), i) - 0.5) * 0.7, e = 2.5 + 3 * rnd(Math.floor(now / 130), a[5] + i); ctx.beginPath(); ctx.moveTo(x + Math.cos(q) * z * 0.3, y + Math.sin(q) * z * 0.3); ctx.lineTo(x + Math.cos(q) * z * e, y + Math.sin(q) * z * e); ctx.lineWidth = Math.max(1, z * 0.06); ctx.strokeStyle = 'rgba(255,226,140,.75)'; ctx.stroke(); } }
      }
      // guns stand in the trenches once they are researched
      if (RL && RL.thing && g.lineLv(p, 'artil')) for (const q of s.gun) {
        const x = q[0] * z + ox, y = q[1] * z + oy; if (x < -m || y < -m || x > cw + m || y > ch + m || !all.some(function (a) { return a[5] === q[2] || a[4] === q[3]; })) continue;
        const h = hot(g, p, q[2], q[0], q[1], now), a = h.a === null ? -1.57 + Math.sin(now / 5200 + q[2]) * 0.5 : h.a, per = 2600 + 900 * rnd(q[2], 3), t = (now + per * rnd(q[2], 9)) % per, rec = h.a !== null && t < 260 ? (1 - t / 260) * z * 0.35 : 0;
        ctx.beginPath(); ctx.arc(x, y, z * 1.15, 0, TAU); ctx.fillStyle = '#8d6d48'; ctx.fill(); ctx.lineWidth = z * 0.28; ctx.strokeStyle = '#bba578'; ctx.stroke();
        RL.thing(ctx, 'how', x - Math.cos(a) * rec, y - Math.sin(a) * rec, a, 48, p, z * 0.12, dpr);
        if (h.a !== null && t < 900) puffs(ctx, x + Math.cos(a) * z * 1.7, y + Math.sin(a) * z * 1.7, a, t / 900, z);
      }
    }
    if (K.on && draft && draft.size) { ctx.setLineDash([]); for (const c of draft) { const t = g.trenchTile(c), x = (t % g.W - 2) * z + ox, y = (Math.floor(t / g.W) - 2) * z + oy; ctx.fillStyle = off ? 'rgba(230,80,60,.45)' : 'rgba(244,183,64,.55)'; ctx.fillRect(x, y, C * z, C * z); } }
    ctx.restore();
  };
  // a shot: a flash at once, then smoke that drifts away
  function puffs(ctx, x, y, a, k, z) {
    if (k < 0.12) { ctx.beginPath(); ctx.arc(x, y, z * 0.55, 0, TAU); ctx.fillStyle = 'rgba(255,214,120,.95)'; ctx.fill(); }
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(a + (i - 1) * 0.4) * k * z * 1.6, y + Math.sin(a + (i - 1) * 0.4) * k * z * 1.6, z * (0.3 + 0.6 * k), 0, TAU); ctx.fillStyle = 'rgba(214,206,192,' + (0.5 * (1 - k)).toFixed(3) + ')'; ctx.fill(); }
  }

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
      return ['Deine Front hält besser mit Geschützen in den Gräben (Forschung, Land) und Panzern.'];
    }
    if (out.length) {
      const wide = out.some(function (a) { return a.goal < 0 && a.spot < 0 && (a.part || 0) < G.FRONT.all * 0.8; }), air = Math.min.apply(null, out.map(function (a) { return a.air || 0; }));
      if (h.gold < min * 0.1 && war > min) return ['Der Krieg kostet mehr, als du verdienst. Kürzere Angriffe oder Frieden.'];
      if (wide) return ['Du greifst auf der ganzen Front mit wenig Truppen an: viele Verluste. Zieh lieber einen Keil (rechts ziehen).'];
      if (air < -0.25) return ['Er beherrscht die Luft. Mehr Jäger auf Flugplätzen nahe der Front.'];
      if (q.gr && q.gr.length > 9 && !g.lineLv(h, 'artil') && !(h.cas >= 1)) return ['Er hat Gräben. Haubitzen (Forschung, Land), A-10 oder Bomben brechen sie auf.'];
      if ((h.tank || 0) < 1) return ['Ohne Panzer verlierst du viel mehr Truppen. Fenster «Armee».'];
      if (q.will !== undefined && q.will < 45) return ['Er ist fast am Ende. Seine Hauptstadt entscheidet.'];
      return ['Es läuft. Bomben auf seine Städte schwächen Nachschub und Willen.'];
    }
    return ['Gerade kein Angriff. Ein geplanter Pfeil (Planansicht) reift und trifft härter.'];
  };
  K.page = function (g, h) {
    css();
    const m = h.wst || {}, ids = Object.keys(m).map(Number).sort(function (a, b) { return m[b].at - m[a].at; }), wars = g.warsOf(h).filter(function (q) { return q.type !== PT.BOT && q.alive; });
    for (const q of wars) if (ids.indexOf(q.id) < 0) ids.push(q.id);
    let s = '<div class="wbtns"><button type="button" class="wb" data-act="we:dig">' + G.ui.svg('defense', 16) + 'Gräben ziehen</button></div>' + G.Handel.home(g, h);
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
