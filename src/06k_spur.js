// Option «Blaue Spur» (round 14, doku/stil.md «Blaue Spur», doku/recherche-runde14.md): the trade
// routes view of the pixel version (PIX_PAGE in tools/build.py), on and off with Shift + B or the
// button «B»: own rail and sea routes as blue lines, thicker the more gold they brought in the last
// minute, small lights running along in the direction of travel. Drawing only: it reads the mirror of
// the game and keeps its own small notes (which train went where, what a route brought); the game
// never knows. (Three other ways, a trail, a preview and a pulse, were compared and removed after round 14.)
// The view hands its helpers over in `use` (src/06_view.js: the geometry of a track, the fog).
(function () {
  const UT = G.UT;   // (page code, not the simulation: the browser's Math is fine here)
  // the colour: light, a little turquoise, with a dark rim, so it never reads as water or a river
  const CORE = 'rgb(128,240,236)', RIM = 'rgb(9,38,46)', GLOW = 'rgb(214,255,250)';
  const SLOTS = 6, SLOT = 100;   // (100 ticks = 10 s; 6 of them a minute)
  const S = G.Spur = {
    show: false,       // the view is on
    use: null          // the view's helpers: { geo(e, g), hid(g, u) }
  };

  // ---------- notes on own trains and ships ----------
  const trains = new Map();   // id -> { u, way, goal, fwd, f } of own delivery trains seen
  const ships = new Map();    // id -> { u, path, dst, f } of own merchant ships
  const gone = [];            // trains and ships no longer in the game, for a few pictures (their pay comes as a coin)
  const edgeGold = new Map(); // a track (edge) -> { b: slots of gold, s: slot, dir }
  const routeGold = new Map(); // a sea route (first and last tile: in the worker's mirror each ship has its own copy of the path) -> { b, s, seen, path }
  const routeKey = function (p) { return p[0] * 16777216 + p[p.length - 1]; };
  let frame = 0;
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
  let scanG = null, scanT = -1;
  S.scan = function (g) {
    if (scanG === g && scanT === g.ticks) return;   // (25.12.2026: once a tick, not every picture: nothing it reads changes between)
    scanG = g; scanT = g.ticks;
    frame++;
    const h = g.human;
    if (!h) return;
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
        if (!s) { s = { u: u, path: u.path, dst: u.dstPort, f: 0 }; ships.set(u.id, s); }
        s.u = u; s.f = frame;
        const k = routeKey(u.path);
        let r = routeGold.get(k);
        if (!r) r = book(routeGold, k, g.ticks, 0);
        r.seen = g.ticks; r.path = u.path;
      }
    }
    // gone this tick: kept a moment for their coin, then forgotten
    for (const [id, t] of trains) if (t.f !== frame) { trains.delete(id); gone.push({ k: 0, t: t, f: frame }); }
    for (const [id, s] of ships) if (s.f !== frame) { ships.delete(id); gone.push({ k: 1, t: s, f: frame }); }
    for (let i = gone.length - 1; i >= 0; i--) if (frame - gone[i].f > 15) gone.splice(i, 1);
    // routes nobody used for two minutes drop out
    if (frame % 120 === 0) {
      for (const [e, r] of edgeGold) if (g.ticks - r.seen > 1200 && sum(r, g.ticks) === 0) edgeGold.delete(e);
      for (const [p, r] of routeGold) if (g.ticks - r.seen > 1200 && sum(r, g.ticks) === 0) routeGold.delete(p);
    }
  };
  // a coin of the game (src/04b_rail.js, src/04_units.js): whose was it?
  S.fx = function (f, g) {
    if (f.k !== 'coin' || !f.mine || !f.amt) return;
    for (let i = gone.length - 1; i >= 0; i--) {
      const o = gone[i], t = o.t;
      if (o.k === 0 && t.goal && t.goal.x === (f.gx === undefined ? f.x : f.gx) && t.goal.y === (f.gy === undefined ? f.y : f.gy)) {
        gone.splice(i, 1);
        for (let w = 0; w < t.way.length; w++) book(edgeGold, t.way[w], g.ticks, f.amt);
        return;
      }
      if (o.k === 1 && t.dst && t.dst.x === (f.gx === undefined ? f.x : f.gx) && t.dst.y === (f.gy === undefined ? f.y : f.gy)) { gone.splice(i, 1); book(routeGold, routeKey(t.path), g.ticks, f.amt); return; }
    }
  };

  // ---------- the trade routes view ----------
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
    if (!S.show || !S.use) return;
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
      let n = 0;
      const step = Math.max(1, Math.ceil(np / 200));
      if (G.Fahrt) {   // evened out, as the ships are shown (2.1.2027)
        const w = G.Fahrt.wayOn(g, p), m = w.length / 2, k = Math.max(1, Math.ceil(m / 300));
        for (let i = 0; i < m - 1 && n < 510; i += k) { PXL[n] = (w[2 * i] + 0.5) * z + ox; PYL[n] = (w[2 * i + 1] + 0.5) * z + oy; n++; }
        PXL[n] = (w[2 * m - 2] + 0.5) * z + ox; PYL[n] = (w[2 * m - 1] + 0.5) * z + oy; n++; route(ctx, n, 2 + 7 * Math.sqrt(sum(r, g.ticks) / most), 1, now); continue;
      }
      for (let i = 0; i < np && n < 511; i += step) { PXL[n] = (p[i] % W + 0.5) * z + ox; PYL[n] = (((p[i] / W) | 0) + 0.5) * z + oy; n++; }
      PXL[n] = (p[np - 1] % W + 0.5) * z + ox; PYL[n] = (((p[np - 1] / W) | 0) + 0.5) * z + oy; n++;
      route(ctx, n, 2 + 7 * Math.sqrt(sum(r, g.ticks) / most), 1, now);
    }
    // the economy of «Rework»: what is on the road, on every own train, ship and cargo plane, and on the merchants
    // that call at own ports (doku/welt.md)
    if (g.eco && G.Welt) {
      const seen = [];
      for (const u of g.units) {
        if (!u.active || (u.type !== UT.TRAIN && u.type !== UT.TRADE && u.type !== UT.CARGO)) continue;
        if (u.owner !== h && !(u.type === UT.TRADE && u.dstPort && u.dstPort.owner === h) && !(u.type === UT.CARGO && u.tid === h.id)) continue;
        if (u.x < x0 || u.y < y0 || u.x > x1 || u.y > y1 || S.use.hid(g, u)) continue;
        const X = (u.x + 0.5) * z + ox, Y = (u.y + 0.5) * z + oy - 13;
        let free = true;
        for (let i = 0; i < seen.length && free; i += 2) if (Math.abs(seen[i] - X) < 15 && Math.abs(seen[i + 1] - Y) < 15) free = false;
        if (!free || seen.length > 160) continue;
        seen.push(X, Y); G.Welt.cargo(ctx, u.good, X, Y);
      }
    }
    ctx.globalAlpha = 1;
  };

  S.reset = function () { trains.clear(); ships.clear(); gone.length = 0; edgeGold.clear(); routeGold.clear(); };
})();
