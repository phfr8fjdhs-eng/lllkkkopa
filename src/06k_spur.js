// Option «Blaue Spur» (round 14, doku/stil.md «Blaue Spur», doku/recherche-runde14.md): four ways to
// show where goods flow, chosen in the settings (section «Grafik») or with ?spur=a..d. Only in the
// pixel version (PIX_PAGE in tools/build.py). Drawing only: it reads the mirror of the game and keeps
// its own small notes (which train went where, what a route brought); the game never knows.
//   a  a glowing trail behind own trains, merchant ships and cargo planes (near and middle stage)
//   b  the trade routes view (Shift + B or the button): own rail and sea routes as blue lines, thicker
//      the more gold they brought in the last minute, small lights running along in the direction of travel
//   c  while placing a factory, city or port: the coming track as a blue dashed line, with the gold a minute
//   d  a blue pulse running from the station back to the factory when a train pays
// The view hands its helpers over in `use` (src/06_view.js: railAt, the geometry of a track, the fog).
(function () {
  const UT = G.UT;   // (page code, not the simulation: the browser's Math is fine here)
  // the colour: light, a little turquoise, with a dark rim, so it never reads as water or a river
  const CORE = 'rgb(128,240,236)', RIM = 'rgb(9,38,46)', GLOW = 'rgb(214,255,250)';
  const MAX_TRAILS = 40, MAX_PULSES = 12, PULSE_MS = 1000, SLOTS = 6, SLOT = 100;   // (100 ticks = 10 s; 6 of them a minute)
  const S = G.Spur = {
    mode: '',          // '', 'a', 'b', 'c' or 'd' (the settings; ?spur= wins)
    show: false,       // b: the view is on
    scene: '',         // a scene of «Änderungen» may show a mode of its own (def.spur)
    use: null,         // the view's helpers: { railAt(geo, f, out), geo(e, g), hid(g, u) }
    drawn: 0           // trails drawn in the last picture (for test/pixleistung.js)
  };
  try { const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('spur'); if (q && /^[abcd]$/.test(q)) S.url = q; } catch (e) { /* no address */ }
  S.on = function () { return S.scene || S.url || S.mode; };

  // ---------- notes on own trains and ships (for b and d) ----------
  const trains = new Map();   // id -> { u, way, goal, fwd, f } of own delivery trains seen
  const ships = new Map();    // id -> { u, path, dst, f, hx, hy, n, i } of own merchant ships (with the trail's history)
  const gone = [];            // trains and ships no longer in the game, for a few pictures (their pay comes as a coin)
  const edgeGold = new Map(); // a track (edge) -> { b: slots of gold, s: slot, dir }
  const routeGold = new Map(); // a sea route (first and last tile: in the worker's mirror each ship has its own copy of the path) -> { b, s, seen, path }
  const routeKey = function (p) { return p[0] * 16777216 + p[p.length - 1]; };
  let frame = 0;
  const HIST = 24;
  function book(m, key, ticks, amt) {
    let r = m.get(key);
    if (!r) { r = { b: new Float32Array(SLOTS), s: 0, dir: 1, seen: 0 }; m.set(key, r); }
    roll(r, ticks);
    r.b[((ticks / SLOT) | 0) % SLOTS] += amt;
    return r;
  }
  function roll(r, ticks) {
    const s = (ticks / SLOT) | 0;
    if (s - r.s >= SLOTS) r.b.fill(0);
    else for (let k = r.s + 1; k <= s; k++) r.b[k % SLOTS] = 0;
    if (s > r.s) r.s = s;
  }
  function sum(r, ticks) { roll(r, ticks); let t = 0; for (let k = 0; k < SLOTS; k++) t += r.b[k]; return t; }

  // Once a picture, before the units are drawn: who is where. Cheap: one look at each unit.
  S.scan = function (g) {
    frame++;
    const h = g.human, m = S.on();
    if (!h || !m) return;
    const us = g.units;
    for (let i = 0; i < us.length; i++) {
      const u = us[i];
      if (!u.active || u.owner !== h) continue;
      if (u.type === UT.TRAIN && u.way) {
        let t = trains.get(u.id);
        if (!t) { t = { u: u, way: u.way, goal: u.goal, f: 0 }; trains.set(u.id, t); }
        t.u = u; t.f = frame;
        if (u.edge) { const r = edgeGold.get(u.edge); if (r) { r.dir = u.fwd ? 1 : -1; r.seen = g.ticks; } else book(edgeGold, u.edge, g.ticks, 0).dir = u.fwd ? 1 : -1; }
      } else if (u.type === UT.TRADE && u.path && !u.captured) {
        let s = ships.get(u.id);
        if (!s) { s = { u: u, path: u.path, dst: u.dstPort, f: 0, hx: new Float32Array(HIST), hy: new Float32Array(HIST), n: 0, i: 0 }; ships.set(u.id, s); }
        s.u = u; s.f = frame;
        const k = routeKey(u.path);
        let r = routeGold.get(k);
        if (!r) r = book(routeGold, k, g.ticks, 0);
        r.seen = g.ticks; r.path = u.path;
      }
    }
    // gone this picture: kept a few pictures for their coin, then forgotten
    for (const [id, t] of trains) if (t.f !== frame) { trains.delete(id); gone.push({ k: 0, t: t, f: frame }); }
    for (const [id, s] of ships) if (s.f !== frame) { ships.delete(id); gone.push({ k: 1, t: s, f: frame }); }
    for (let i = gone.length - 1; i >= 0; i--) if (frame - gone[i].f > 90) gone.splice(i, 1);
    // routes nobody used for two minutes drop out
    if (frame % 120 === 0) {
      for (const [e, r] of edgeGold) if (g.ticks - r.seen > 1200 && sum(r, g.ticks) === 0) edgeGold.delete(e);
      for (const [p, r] of routeGold) if (g.ticks - r.seen > 1200 && sum(r, g.ticks) === 0) routeGold.delete(p);
    }
  };
  // a coin of the game (src/04b_rail.js, src/04_units.js): whose was it?
  S.fx = function (f, g, now) {
    if (f.k !== 'coin' || !f.mine || !f.amt || !S.on()) return;
    for (let i = gone.length - 1; i >= 0; i--) {
      const o = gone[i], t = o.t;
      if (o.k === 0 && t.goal && t.goal.x === f.x && t.goal.y === f.y) {
        gone.splice(i, 1);
        for (let w = 0; w < t.way.length; w++) book(edgeGold, t.way[w], g.ticks, f.amt);
        if (S.on() === 'd') pulse(g, t, now);
        return;
      }
      if (o.k === 1 && t.dst && t.dst.x === f.x && t.dst.y === f.y) { gone.splice(i, 1); book(routeGold, routeKey(t.path), g.ticks, f.amt); return; }
    }
  };

  // ---------- drawing helpers ----------
  const PX = new Float32Array(64), PY = new Float32Array(64);
  const RP = { x: 0, y: 0, a: 0 };
  // a trail through the points PX/PY [0, n): the head at 0, fading to nothing at n - 1
  function trail(ctx, n, w, a0) {
    if (n < 2) return;
    const bands = Math.min(5, n - 1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? CORE : RIM; ctx.lineWidth = pass ? w : w + 2;
      for (let b = 0; b < bands; b++) {
        const i0 = Math.floor(b * (n - 1) / bands), i1 = Math.floor((b + 1) * (n - 1) / bands);
        ctx.globalAlpha = a0 * (1 - b / bands) * (pass ? 1 : 0.6);
        ctx.beginPath(); ctx.moveTo(PX[i0], PY[i0]);
        for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(PX[i], PY[i]);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- a: trails behind own trains, merchant ships and cargo planes ----------
  // Called by drawUnits after the wakes, under the vehicles. lv: the landscape's stage (0 near, 1 middle).
  S.trails = function (v, ctx, g, z, ox, oy, alpha, lv, K) {
    S.drawn = 0;
    if (S.on() !== 'a' || lv > 1 || !S.use) return;
    const h = g.human, us = g.units, cw = v.cw, ch = v.ch, U = z / (K || 4);
    const w = Math.max(2.5, 2.5 * U), Lpx = Math.max(16, 36 * U), m = Lpx + 20;
    let n = 0;
    for (let i = 0; i < us.length && n < MAX_TRAILS; i++) {
      const u = us[i];
      if (!u.active || u.owner !== h) continue;
      if (u.type === UT.TRAIN && u.edge) {
        if (S.use.hid(g, u.edge.a) || S.use.hid(g, u.edge.b)) continue;
        const x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy;
        if (x < -m || y < -m || x > cw + m || y > ch + m) continue;
        const geo = S.use.geo(u.edge, g), N = u.edge.path.length, dir = u.fwd ? 1 : -1;
        const head = G.within(u.pi + dir * ((u.mv || 0) + (u.st === g.ticks ? alpha * (u.sr || g.pace) : 0)), 0, N - 1);
        // about the train's own length behind it, from just under its last wagon
        const per = geo.simple ? (N - 1) / (geo.T || 1) : 1, L = geo.simple ? 38 * per : Lpx / z;
        let k = 0;
        for (let s = 0; s <= 12; s++) {
          const f = G.within(head - dir * (L * 0.85 + L * 1.15 * s / 12), 0, N - 1);
          S.use.railAt(geo, f, RP);
          PX[k] = (RP.x + 0.5) * z + ox; PY[k] = (RP.y + 0.5) * z + oy;   // (both kinds of track in tiles)
          k++;
        }
        trail(ctx, k, w, 0.8); n++;
      } else if (u.type === UT.TRADE) {
        const s = ships.get(u.id);
        if (!s) continue;
        const sx = u.vx !== undefined ? u.vx : u.x, sy = u.vy !== undefined ? u.vy : u.y;
        // the history: a point every 0.4 tiles of the way
        const li = (s.i + HIST - 1) % HIST;
        if (!s.n || (sx - s.hx[li]) * (sx - s.hx[li]) + (sy - s.hy[li]) * (sy - s.hy[li]) > 0.16) { s.hx[s.i] = sx; s.hy[s.i] = sy; s.i = (s.i + 1) % HIST; if (s.n < HIST) s.n++; }
        const x = (sx + 0.5) * z + ox, y = (sy + 0.5) * z + oy;
        if (x < -m || y < -m || x > cw + m || y > ch + m) continue;
        if (S.use.fogged && S.use.fogged(g, u)) continue;
        PX[0] = x; PY[0] = y;
        let k = 1, len = 0;
        for (let q = 1; q <= s.n && len < Lpx * 1.2 && k < 40; q++) {
          const j = (s.i - q + HIST * 2) % HIST, px = (s.hx[j] + 0.5) * z + ox, py = (s.hy[j] + 0.5) * z + oy;
          len += Math.hypot(px - PX[k - 1], py - PY[k - 1]);
          PX[k] = px; PY[k] = py; k++;
        }
        trail(ctx, k, w, 0.65); n++;
      } else if (u.type === UT.CARGO) {
        const pr = Math.min(1, u.prog + alpha * u.speed / u.dist);
        const x = (u.sx + (u.dx - u.sx) * pr + 0.5) * z + ox, y = (u.sy + (u.dy - u.sy) * pr + 0.5) * z + oy;
        if (x < -m || y < -m || x > cw + m || y > ch + m) continue;
        const a = Math.atan2(u.dy - u.sy, u.dx - u.sx), back = Math.min(Lpx * 1.3, pr * u.dist * z);
        for (let q = 0; q <= 6; q++) { PX[q] = x - Math.cos(a) * back * q / 6; PY[q] = y - Math.sin(a) * back * q / 6; }
        trail(ctx, 7, w, 0.6); n++;
      }
    }
    S.drawn = n;
  };

  // ---------- b: the trade routes view ----------
  const BOX = new WeakMap();
  function boxOf(key, xs, ys, nPts) {
    let b = BOX.get(key);
    if (b && b.n === nPts) return b;
    b = { n: nPts, x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (let i = 0; i < nPts; i++) { const x = xs(i), y = ys(i); if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; }
    BOX.set(key, b);
    return b;
  }
  const LEN = new Float32Array(512);
  // a route through PX/PY [0, n): a dark rim, the blue line, and lights running along in direction dir
  function route(ctx, n, w, dir, now) {
    if (n < 2) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(PXL[0], PYL[0]);
    for (let i = 1; i < n; i++) ctx.lineTo(PXL[i], PYL[i]);
    ctx.globalAlpha = 0.8; ctx.strokeStyle = RIM; ctx.lineWidth = w + 3; ctx.stroke();
    ctx.globalAlpha = 0.95; ctx.strokeStyle = CORE; ctx.lineWidth = w; ctx.stroke();
    // the lights: one every 26 pixels, moving 22 pixels a second
    LEN[0] = 0;
    for (let i = 1; i < n; i++) LEN[i] = LEN[i - 1] + Math.hypot(PXL[i] - PXL[i - 1], PYL[i] - PYL[i - 1]);
    const all = LEN[n - 1], gap = 26, off = ((now * 0.022) % gap + gap) % gap, r = Math.max(1.5, w * 0.45);
    ctx.globalAlpha = 1; ctx.fillStyle = GLOW;
    let j = 0;
    for (let d = off; d < all; d += gap) {
      const at = dir > 0 ? d : all - d;
      while (j < n - 2 && LEN[j + 1] < at) j++;
      while (j > 0 && LEN[j] > at) j--;
      const seg = LEN[j + 1] - LEN[j] || 1, t = (at - LEN[j]) / seg;
      ctx.fillRect(PXL[j] + (PXL[j + 1] - PXL[j]) * t - r, PYL[j] + (PYL[j + 1] - PYL[j]) * t - r, r * 2, r * 2);
    }
  }
  const PXL = new Float32Array(512), PYL = new Float32Array(512);
  S.routes = function (v, ctx, g, z, ox, oy, now, K) {
    if (S.on() !== 'b' || !S.show || !S.use) return;
    const h = g.human, cw = v.cw, ch = v.ch, W = g.W;
    if (!h) return;
    // the map a little darker, so the routes stand out (a data view)
    ctx.globalAlpha = 0.32; ctx.fillStyle = 'rgb(6,14,22)'; ctx.fillRect(0, 0, cw, ch); ctx.globalAlpha = 1;
    let most = 1;
    for (const r of edgeGold.values()) most = Math.max(most, sum(r, g.ticks));
    for (const r of routeGold.values()) most = Math.max(most, sum(r, g.ticks));
    const x0 = -ox / z - 2, y0 = -oy / z - 2, x1 = (cw - ox) / z + 2, y1 = (ch - oy) / z + 2;
    // own tracks
    for (const e of g.rails) {
      if (e.a.owner !== h && e.b.owner !== h) continue;
      if (S.use.hid(g, e.a) || S.use.hid(g, e.b)) continue;
      const p = e.path, np = p.length, b = boxOf(e, function (i) { return p[i] % W; }, function (i) { return (p[i] / W) | 0; }, np);
      if (b.x1 < x0 || b.y1 < y0 || b.x0 > x1 || b.y0 > y1) continue;
      const geo = S.use.geo(e, g), r = edgeGold.get(e), gold = r ? sum(r, g.ticks) : 0;
      const n = Math.min(512, geo.xs.length);
      for (let i = 0; i < n; i++) {
        const k = Math.floor(i * (geo.xs.length - 1) / Math.max(1, n - 1));
        PXL[i] = (geo.xs[k] + 0.5) * z + ox; PYL[i] = (geo.ys[k] + 0.5) * z + oy;
      }
      route(ctx, n, 2 + 7 * Math.sqrt(gold / most), r ? r.dir : 1, now);
    }
    // own sea routes: those sailed in the last two minutes
    for (const r of routeGold.values()) {
      if (!r.path || (g.ticks - r.seen > 1200 && !sum(r, g.ticks))) continue;
      const p = r.path, np = p.length, b = boxOf(p, function (i) { return p[i] % W; }, function (i) { return (p[i] / W) | 0; }, np);
      if (b.x1 < x0 || b.y1 < y0 || b.x0 > x1 || b.y0 > y1) continue;
      const step = Math.max(1, Math.ceil(np / 200));
      let n = 0;
      for (let i = 0; i < np && n < 511; i += step) { PXL[n] = (p[i] % W + 0.5) * z + ox; PYL[n] = (((p[i] / W) | 0) + 0.5) * z + oy; n++; }
      PXL[n] = (p[np - 1] % W + 0.5) * z + ox; PYL[n] = (((p[np - 1] / W) | 0) + 0.5) * z + oy; n++;
      route(ctx, n, 2 + 7 * Math.sqrt(sum(r, g.ticks) / most), 1, now);
    }
    ctx.globalAlpha = 1;
  };

  // ---------- c: the preview while placing ----------
  // pv: the view's rail preview (paths of tiles to the stations it would join), perMin: railGuess
  S.preview = function (ctx, g, z, ox, oy, pv, perMin) {
    const W = g.W;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    let lx = 0, ly = 0, best = 0;
    for (let pass = 0; pass < 2; pass++) {
      ctx.setLineDash(pass ? [10, 6] : []);
      ctx.strokeStyle = pass ? CORE : RIM; ctx.lineWidth = pass ? 4 : 7.5; ctx.globalAlpha = pass ? 1 : 0.8;
      for (const c of pv.paths) {
        ctx.beginPath();
        for (let i = 0; i < c.length; i++) { const x = (c[i] % W + 0.5) * z + ox, y = (((c[i] / W) | 0) + 0.5) * z + oy; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
        if (!pass && (!best || c.length < best)) { best = c.length; const m = c[Math.min(c.length - 1, 1 + (c.length >> 2))]; lx = (m % W + 0.5) * z + ox; ly = (((m / W) | 0) + 0.5) * z + oy; }   // (the label on the shortest line, a quarter along)
      }
    }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    // the towns it joins: a blue ring
    for (const c of pv.paths) {
      const t = c[c.length - 1], x = (t % W + 0.5) * z + ox, y = (((t / W) | 0) + 0.5) * z + oy;
      ctx.beginPath(); ctx.arc(x, y, 14, 0, 6.2832);
      ctx.lineWidth = 5; ctx.strokeStyle = RIM; ctx.globalAlpha = 0.75; ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = CORE; ctx.globalAlpha = 1; ctx.stroke();
    }
    // the estimate at the line
    if (best && perMin > 0) {
      const label = '≈ +' + G.fmt(Math.round(perMin)) + '/min';
      lx = G.within(lx, 70, (S.cw || 800) - 70); ly = G.within(ly, 40, (S.ch || 600) - 20);
      ctx.font = '700 12px ' + (S.font || 'sans-serif'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(9,38,46,.92)';
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(lx - tw / 2, ly - 20, tw, 18, 9); else ctx.rect(lx - tw / 2, ly - 20, tw, 18); ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = CORE; ctx.stroke();
      ctx.fillStyle = GLOW; ctx.fillText(label, lx, ly - 10.5);
    }
  };

  // ---------- d: a pulse from the station back to the factory ----------
  const PULSES = [];
  for (let i = 0; i < MAX_PULSES; i++) PULSES.push({ on: false, t0: 0, n: 0, x: new Float32Array(400), y: new Float32Array(400), l: new Float32Array(400), gap: new Uint8Array(400) });
  function pulse(g, t, now) {
    let p = null;
    for (const q of PULSES) if (!q.on) { p = q; break; }
    if (!p) return;   // (at most MAX_PULSES at once)
    let cur = t.goal, n = 0;
    p.gap.fill(0);
    for (let w = t.way.length - 1; w >= 0 && n < 399; w--) {
      const e = t.way[w], geo = S.use.geo(e, g), rev = e.b === cur, m = geo.xs.length;
      if (n) p.gap[n - 1] = 1;   // (from one track to the next the light jumps the town, it does not cross it)
      const step = Math.max(1, Math.ceil(m / 120));
      for (let k = 0; k < m && n < 399; k += step) { const j = rev ? m - 1 - k : k; p.x[n] = geo.xs[j]; p.y[n] = geo.ys[j]; n++; }
      const j = rev ? 0 : m - 1; p.x[n] = geo.xs[j]; p.y[n] = geo.ys[j]; n++;
      cur = rev ? e.a : e.b;
    }
    if (n < 2) return;
    p.l[0] = 0;
    for (let i = 1; i < n; i++) p.l[i] = p.l[i - 1] + Math.hypot(p.x[i] - p.x[i - 1], p.y[i] - p.y[i - 1]);
    p.on = true; p.t0 = now; p.n = n;
  }
  S.pulses = function (ctx, g, z, ox, oy, now, K) {
    const w = Math.max(3, 2.5 * z / (K || 4));
    if (S.on() !== 'd') { for (const p of PULSES) p.on = false; return; }
    for (const p of PULSES) {
      if (!p.on) continue;
      const k = (now - p.t0) / PULSE_MS;
      if (k >= 1) { p.on = false; continue; }
      const all = p.l[p.n - 1], sc = z, head = all * (k * (2 - k)), tail = Math.max(0, head - all * 0.3);
      // the stretch [tail, head] of the way, fading towards the tail
      let q = 0, j = 0;
      for (let s = 0; s <= 10; s++) {
        const at = head - (head - tail) * s / 10;
        while (j < p.n - 2 && p.l[j + 1] < at) j++;
        while (j > 0 && p.l[j] > at) j--;
        if (p.gap[j] && s) break;
        const seg = p.l[j + 1] - p.l[j] || 1, t = p.gap[j] ? 1 : Math.min(1, Math.max(0, (at - p.l[j]) / seg));
        PX[q] = (p.x[j] + (p.x[j + 1] - p.x[j]) * t + 0.5) * sc + ox; PY[q] = (p.y[j] + (p.y[j + 1] - p.y[j]) * t + 0.5) * sc + oy; q++;
      }
      const fade = 1 - k * k;
      trail(ctx, q, w, 0.95 * fade);
      ctx.globalAlpha = fade; ctx.fillStyle = GLOW;
      ctx.beginPath(); ctx.arc(PX[0], PY[0], w * 0.9, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
    }
  };
  S.pulseOf = function (g, u, now) { if (u.way && u.goal) pulse(g, u, now); };   // (for test/spurlast.js)
  S.pulsing = function () { let n = 0; for (const p of PULSES) if (p.on) n++; return n; };   // (for the tests)
  S.reset = function () { trains.clear(); ships.clear(); gone.length = 0; edgeGold.clear(); routeGold.clear(); for (const p of PULSES) p.on = false; };
})();
