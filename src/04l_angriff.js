(function (G) {
  'use strict';
  // «Rework», the three attacks (Plan 9, doku/plan-9-angriff-abwehr-luft.md; doku/welt.md, «Die drei Angriffe»):
  //   whole front    as ever, for cleaning up and for whoever is far stronger
  //   piece          a stretch of the border between two points (mode 4): the land before it, as deep as the stretch is long,
  //                  or a whole exclave. at.piece, its tiles in at.lane; when they are taken the troops come home
  //   wedge          narrow, to a place (mode 2). Its head moves evenly: faster the stronger it is, slower in a trench,
  //                  before a post, in a big town
  // How fast land falls hangs on the odds (paceAt): a realm as strong holds for minutes, one four times weaker is overrun.
  //   supply         every attack lives a minute on its stock, then on tracks and cities near it (supplyTick)
  // frontGuess says beforehand how long an attack takes and what it costs.
  const Math = G.M, UT = G.UT, PT = G.PT, Game = G.Game, within = G.within;
  G.ANGRIFF = {
    pace: [4.2, 3, 1.1],               // time per tile at 1:1, 2:1 and from 4:1 on (troops in the attack against his whole army)
    head: [0.75, 1.15, 1.7], few: 0.05,    // pace of a wedge's head at so many of his troops (few), a fifth, all
    far: 60,                           // a wedge goes at most so deep (tiles x S), a goal farther off is cut short
    hold: 0.85,                        // how much of a trench's, post's or town's brake the head feels (power)
    deep: 0.8, least: 14, most: 110, all: 60000,   // a piece: depth by its length, at least, at most (tiles x S); tiles at most
    wait: 80,                          // «Stücke 4×4»: a taken cell is paid off over at most so many ticks (a wedge: G.LANG.cellWait)
    snap: 26, gap: 3,                  // how near the border a point of a piece lies (tiles x S); gaps in the border it goes over
    // supply: ticks an attack lives on what it brought; then the tracks near it feed it (2.1.2027, Lenno: «a level: how many rails
    // are near; a limited value, a hundred towns are no better than two; then one can bomb the rails»). The land within `reach`
    // tiles x S is looked at in squares of `cell`: `full` of them with an own track that runs are all it can use, several tracks in
    // one square count once. An own town, port or factory near gives `town` alone. Without any: losses, time. From odds[0] to
    // odds[1] times his army it matters less and less. A captured one counts after `own` ticks; `cut`: how long a blow is shown
    sup: { stock: 600, town: 0.3, reach: 110, cell: 7, full: 10, steps: 5, loss: 0.35, time: 0.35, odds: [2.5, 4], own: 600, near: 5, cut: 400, least: 20000, island: 4000 },
    small: 0.35                        // an exclave: land that hangs together and is less than that share of the realm
  };
  const A_ = G.ANGRIFF;
  // (1.1.2027, Lenno: «Keile nur für kurze Ziele») the way ends where the wedge has gone as far as it may
  // (2.1.2027: for a goal far inside a large realm the whole search was made tile by tile and then all but its first part
  // thrown away, up to 0.15 s for one order. Now a goal too far off is found on pieces of 4 x 4 tiles first, a sixteenth of the
  // work, and only the part the wedge goes is searched tile by tile.)
  const route0 = Game.prototype.thrustRoute;
  const CO = { n: 0, d: null, from: null, t: null, seen: null, done: null, now: 0, heap: new G.Heap(256) };
  // the tile a wedge bound for `goal` may reach, `most` fields from p's border; -1: it is no farther off than that, or no way was found
  Game.prototype.thrustFar = function (p, tid, goal, start, most) {
    const C = G.CELL, W = this.W, H = this.H, own = this.owner, land = this.map.land, cw = Math.ceil(W / C), ch = Math.ceil(H / C), nc = cw * ch, pid = p.id, t = tid ? this.players[tid] : null, dp = t ? t.dposts : null, dr2 = this.R.defense * this.R.defense;
    if (own[goal] !== tid || !land[goal]) return -1;
    if (CO.n < nc) { CO.n = nc; CO.d = new Float64Array(nc); CO.from = new Int32Array(nc); CO.t = new Int32Array(nc); CO.seen = new Int32Array(nc); CO.done = new Int32Array(nc); CO.now = 0; }
    const now = ++CO.now, D = CO.d, h = CO.heap, hasS = start >= 0 && own[start] === pid, sx = hasS ? start % W : 0, sy = hasS ? (start - sx) / W : 0;
    // a tile of tid's land in piece c, -1: none; looked up once
    const at = function (c) {
      if (CO.seen[c] === now) return CO.t[c]; CO.seen[c] = now; CO.done[c] = 0; D[c] = Infinity; const x0 = (c % cw) * C, y0 = ((c / cw) | 0) * C; let r = -1;
      for (let k = 0; k < C * C && r < 0; k++) { const q = (k + 5) % (C * C), x = x0 + q % C, y = y0 + ((q / C) | 0); if (x < W && y < H && land[y * W + x] && own[y * W + x] === tid) r = y * W + x; }
      return CO.t[c] = r;
    };
    const touches = function (c) {   // does p's land lie at the edge of this piece?
      const x0 = (c % cw) * C, y0 = ((c / cw) | 0) * C; for (let i = 0; i < C; i++) for (const q of [[x0 - 1, y0 + i], [x0 + C, y0 + i], [x0 + i, y0 - 1], [x0 + i, y0 + C], [x0 + i, y0 + i]]) if (q[0] >= 0 && q[1] >= 0 && q[0] < W && q[1] < H && own[q[1] * W + q[0]] === pid) return true; return false;
    };
    const c0 = ((goal / W / C) | 0) * cw + ((goal % W / C) | 0); at(c0); CO.t[c0] = goal; D[c0] = 0; CO.from[c0] = -1; h.clear(); h.push(0, c0);
    let entry = -1, best = Infinity;
    while (h.n > 0) {
      const d = h.k[0], c = h.pop(); if (CO.done[c] === now) continue; if (d >= best) break; CO.done[c] = now;
      if (touches(c)) { if (!hasS) { entry = c; break; } const q = CO.t[c], s1 = d + 2 * Math.sqrt((q % W - sx) * (q % W - sx) + (((q / W) | 0) - sy) * (((q / W) | 0) - sy)); if (s1 < best) { best = s1; entry = c; } }
      const x = c % cw, y = (c / cw) | 0, k0 = this.crossCost(CO.t[c], dp, dr2);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || x + dx < 0 || y + dy < 0 || x + dx >= cw || y + dy >= ch) continue; const m = c + dy * cw + dx, q = at(m); if (q < 0 || CO.done[m] === now) continue;
        const nd = d + (k0 + this.crossCost(q, dp, dr2)) / 2 * C * (dx && dy ? 1.4142135623730951 : 1); if (nd < D[m]) { D[m] = nd; CO.from[m] = c; h.push(nd, m); }
      }
    }
    if (entry < 0) return -1;
    let way = 0; for (let c = entry; CO.from[c] >= 0; c = CO.from[c]) { const a = CO.t[c], b = CO.t[CO.from[c]], x = a % W - b % W, y = ((a / W) | 0) - ((b / W) | 0); way += Math.sqrt(x * x + y * y); if (way > most) return CO.t[c]; }
    return -1;
  };
  Game.prototype.thrustRoute = function (p, tid, goal, width, start) {
    const W = this.W, most = A_.far * this.S * this.reach;
    if (this.eco && this.zell && width > 0 && goal >= 0 && goal < this.N) { const e = this.thrustFar(p, tid, goal, start === undefined ? -1 : start, most), c = e >= 0 ? route0.call(this, p, tid, e, width, start) : null; if (c) { c.cut = 1; return c; } }
    const r = route0.call(this, p, tid, goal, width, start); if (!r || !this.eco) return r;
    let d = 0;
    for (let i = 1; i < r.path.length; i++) { const a = r.path[i - 1], b = r.path[i], x = a % W, y = b % W; d += Math.hypot(y - x, (b - y - a + x) / W); if (d > most) { const c = route0.call(this, p, tid, r.path[i], width, start); if (c) { c.cut = 1; return c; } break; } }
    return r;
  };
  // the brake on every tile at q times his army
  G.paceAt = function (q) { const p = A_.pace; return q >= 4 ? p[2] : q >= 2 ? p[1] + (p[2] - p[1]) * (q - 2) / 2 : q > 1 ? p[0] + (p[1] - p[0]) * (q - 1) : p[0]; };
  // the pace of a wedge's head, over open land
  G.headAt = function (q) { const h = A_.head, f = A_.few; return q <= f ? h[0] : q <= 0.2 ? h[0] + (h[1] - h[0]) * (q - f) / (0.2 - f) : q < 1 ? h[1] + (h[2] - h[1]) * (q - 0.2) / 0.8 : h[2]; };
  // the share of that pace it has at `tile` (trench, town, post)
  Game.prototype.headHold = function (a, t, tile, at) {
    const e = this.groundFor(a, t, tile, at); let k = 1 + (e.time - G.FRONT.open[1]) / G.FRONT.open[1]; if (!(k > 1)) k = 1;
    if (t.dposts && t.dposts.length) { const x = tile % this.W, y = (tile - x) / this.W, r2 = this.R.defense * this.R.defense; for (const d of t.dposts) if ((d.x - x) * (d.x - x) + (d.y - y) * (d.y - y) <= r2) { k *= this.postSpd(d.level); break; } }
    return Math.pow(Math.min(k, G.LANG.defCap[1] * 1.5), -A_.hold);
  };
  // ---------- supply ----------
  // (28.12.2026, instead of the depot behind the attack; Lenno: «rails above all, cities, factories a little; not so harsh, one
  // must only be able to weaken him a bit», «who has far more troops must be able to overrun»)
  // What feeds an army of p at (x, y): { v: 0 to 1 in steps, tile: the nearest track or town that does, or -1, n: squares with a
  // track }. Reads the game only
  const S0 = { v: 0, tile: -1, n: 0 }; let GR = new Uint8Array(0);
  Game.prototype.supplyAt = function (p, x, y) {
    const C = A_.sup, W = this.W, R = C.reach * this.S, R2 = R * R, T = this.ticks, c = Math.max(1, C.cell * this.S), m = Math.ceil(2 * R / c) + 1; S0.v = 0; S0.tile = -1; S0.n = 0; let bd = 1e18, town = 0, n = 0;
    for (const u of p.units) {
      if (!u.built || !u.active || !G.isStation(u.type) || (u.capT && T - u.capT < C.own)) continue;
      const d = (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y); if (d <= R2) { town = C.town; if (d < bd) { bd = d; S0.tile = u.tile; } }
    }
    if (GR.length < m * m) GR = new Uint8Array(m * m); else GR.fill(0); let rd = 1e18;
    for (const e of this.rails || []) {
      if ((e.a.owner !== p && e.b.owner !== p) || e.cutUntil > T || x < e.x0 - R || x > e.x1 + R || y < e.y0 - R || y > e.y1 + R) continue;
      if ((e.a.owner === p && e.a.capT && T - e.a.capT < C.own) || (e.b.owner === p && e.b.capT && T - e.b.capT < C.own)) continue;
      for (let i = 0; i < e.path.length; i += 2) {
        const t = e.path[i], tx = t % W, dx = tx - x, dy = (t - tx) / W - y, d = dx * dx + dy * dy; if (d > R2 || this.owner[t] !== p.id) continue;
        const k = Math.floor((dy + R) / c) * m + Math.floor((dx + R) / c); if (!GR[k]) { GR[k] = 1; n++; } if (d < rd) { rd = d; S0.tile = t; }
      }
    }
    S0.n = n; const v = Math.max(town, Math.min(1, n / C.full)); S0.v = Math.round(v * 100) / 100; return S0;
  };
  const cap0 = Game.prototype.captureUnit;
  Game.prototype.captureUnit = function (u, np) { cap0.call(this, u, np); if (this.eco && u.owner === np && G.isStation(u.type)) u.capT = this.ticks; };
  // how much supply matters at these odds
  G.supNeed = function (q) { const o = A_.sup.odds; return within((o[1] - q) / (o[1] - o[0]), 0, 1); };
  // once a second: what the attack lives on. at.st: ticks its stock lasts, at.sv: 0 to 1 how well it is fed (what counts, it
  // sinks and rises over some seconds), at.dep: the tile that feeds it, at.cutT: until then a blow has cut it
  Game.prototype.supplyTick = function (at, a, t) {
    const C = A_.sup, T = this.ticks, all = a.troops + a.out.reduce(function (s, o) { return s + (o.active && o.tid ? o.troops : 0); }, 0), v = a.vor || (a.vor = {});
    const need = at.land !== undefined || at.troops < C.least || a.type === PT.BOT || this.opts.supply === false ? 0 :   // (option «Nachschub über Schienen»)
      G.supNeed(Math.max(at.od, all / Math.max(1, t.troops)));
    const e = v[at.tid] || (v[at.tid] = [0, T]); if (e[1] !== T) { e[0] = Math.max(0, e[0] - Math.max(0, T - e[1] - 10)) + 10; e[1] = T; }   // it fills up again while nobody fights
    at.st = Math.max(0, C.stock - e[0]);
    if (!(need > 0) || at.cx === undefined) { at.dep = -1; at.sv = 1; at.sk = 0; return; }
    // an exclave or an island without a city lives on what it has (Lenno: no further weakening there)
    if (at.isoT === undefined || T - at.isoT >= 300) {
      at.isoT = T; at.iso = 0; const c = at.cy * this.W + at.cx; let own = -1;
      if (this.owner[c] === a.id) own = c; else for (const n of [c - 1, c + 1, c - this.W, c + this.W]) if (n >= 0 && n < this.N && this.owner[n] === a.id) { own = n; break; }
      const part = own >= 0 ? this.landPart(a.id, own, Math.min(C.island, a.tiles * A_.small)) : null;
      if (part) { at.iso = 1; for (const u of a.units) if (u.built && G.isStation(u.type) && part.has(u.tile)) { at.iso = 0; break; } }
    }
    if (at.iso) { at.dep = -1; at.sv = 1; at.sk = 0; return; }
    // a wedge at its head; a front at a few of its tiles, and the source that feeds most of them is the one shown
    let fed = 0;
    if (at.goal >= 0 && !at.reached || !at.front.size) { const r = this.supplyAt(a, at.cx, at.cy); fed = r.v; at.dep = r.tile; }
    else {
      const st = Math.max(1, Math.floor(at.front.size / 8)), by = new Map(); let i = 0, n = 0, bn = 0; at.dep = -1;
      for (const f of at.front) { if (i++ % st || n > 9) continue; const x = f % this.W, r = this.supplyAt(a, x, (f - x) / this.W); n++; fed += r.v; if (r.tile >= 0) { const m = (by.get(r.tile) || 0) + 1; by.set(r.tile, m); if (m > bn || (m === bn && r.tile < at.dep)) { bn = m; at.dep = r.tile; } } }
      fed /= Math.max(1, n);
    }
    at.sf = Math.round(100 * fed) / 100;   // (what there is now: shown)
    const to = at.st > 0 && !(at.cutT > T) ? 1 : fed, now = at.sv === undefined ? 1 : at.sv;
    at.sv = Math.round(100 * (to < now ? Math.max(to, now - (at.cutT > T ? 0.15 : 0.05)) : Math.min(to, now + 0.1))) / 100;
    const k = need * (1 - at.sv); at.wl *= 1 + C.loss * k; at.wt *= 1 + C.time * k; if (at.spd) at.spd /= 1 + C.time * k;
    at.sk = Math.round(100 * k) / 100;
  };
  // A blow of p at (x, y), r wide, on what feeds an attack: its stock is no help for a while, it has the tracks that still run
  // (those that were hit stand still: cutRails)
  Game.prototype.supplyHit = function (p, x, y, r) {
    const W = this.W, C = A_.sup, R = r + C.near * this.S; let n = 0;
    for (const at of this.attacks) {
      if (!at.active || !(at.dep >= 0) || at.a === p || this.friendly(at.a, p)) continue;
      const Q = C.reach * this.S + r, dx = at.dep % W - x, dy = ((at.dep / W) | 0) - y, d2 = dx * dx + dy * dy; if (d2 > Q * Q) continue;   // (from what feeds it, not from the middle of a long front)
      let hit = d2 <= R * R; if (!hit) for (const e of this.rails) if (e.hitT === this.ticks && (e.a.owner === at.a || e.b.owner === at.a)) { hit = true; break; } if (!hit) continue;
      const old = at.cutT > this.ticks; at.cutT = this.ticks + C.cut; n++; if (old) continue;
      if (at.a === this.human) this.say('Nachschub gegen ' + this.players[at.tid].name + ' getroffen: dein Angriff wird schwächer', 'bad');
      else if (p === this.human) this.say('Nachschub von ' + at.a.name + ' getroffen: sein Angriff wird schwächer', 'good');
    }
    return n;
  };
  const front0 = Game.prototype.ecoFront;
  Game.prototype.ecoFront = function (at) {
    front0.call(this, at);
    const a = at.a, t = this.players[at.tid]; if (!t || t.type === PT.BOT || !a.alive || !t.alive) return;
    let sum = 0; for (const o of a.out) if (o.active && o.tid === at.tid) sum += o.troops;
    at.od = Math.round(100 * sum / Math.max(1, t.troops)) / 100;
    if (at.goal >= 0 && !at.reached) at.spd = G.headAt(at.troops / Math.max(1, t.troops)); else at.wt *= G.paceAt(at.od);
    this.supplyTick(at, a, t);
  };

  // ---------- a piece of the front ----------
  // the own border tiles that touch land of q: tile -> 1
  const edge = function (g, p, tid) {
    const own = g.owner, W = g.W, out = new Set();
    for (const b of p.border) { const x = b % W; if ((x > 0 && own[b - 1] === tid && g.map.land[b - 1]) || (x < W - 1 && own[b + 1] === tid && g.map.land[b + 1]) || (b >= W && own[b - W] === tid && g.map.land[b - W]) || (b + W < g.N && own[b + W] === tid && g.map.land[b + W])) out.add(b); }
    return out;
  };
  const nearest = function (W, set, t, r) { const x = t % W, y = (t - x) / W; let b = -1, bd = r * r; for (const s of set) { const sx = s % W, dx = sx - x, dy = (s - sx) / W - y, d = dx * dx + dy * dy; if (d < bd || (d === bd && s < b)) { bd = d; b = s; } } return b; };
  // the way along the border from s to e (tiles of `set`, over gaps of a few tiles), or null
  const along = function (g, set, s, e) {
    const W = g.W, R = A_.gap, from = new Map([[s, -1]]), q = [s];
    for (let i = 0; i < q.length && !from.has(e); i++) {
      const c = q[i], x = c % W, y = (c - x) / W;
      for (let r = 1; r <= R; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= g.H) continue;
        const n = c + dy * W + dx; if (set.has(n) && !from.has(n)) { from.set(n, c); q.push(n); }
      }
    }
    if (!from.has(e)) return null;
    const out = []; for (let c = e; c >= 0; c = from.get(c)) out.push(c);
    return out.reverse();
  };
  // the land of tid that hangs together with `tile`, or null when there is more of it than `most`
  Game.prototype.landPart = function (tid, tile, most) {
    const own = this.owner, land = this.map.land, W = this.W, seen = new Set([tile]), q = [tile];
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % W;
      for (let k = 0; k < 4; k++) { const n = k === 0 ? (x > 0 ? c - 1 : -1) : k === 1 ? (x < W - 1 ? c + 1 : -1) : k === 2 ? c - W : c + W; if (n < 0 || n >= this.N || own[n] !== tid || !land[n] || seen.has(n)) continue; seen.add(n); q.push(n); }
      if (q.length > most) return null;
    }
    return seen;
  };
  // What a stroke from s to e (tiles) means: { s, e, tid } a piece of the front when both ends lie near the own border and the
  // stroke runs along it (r: how near, in tiles), else null, and it is a wedge
  Game.prototype.strokeOf = function (p, s, e, r, far) {
    const W = this.W, own = this.owner, sx = s % W, sy = (s - sx) / W, ex = e % W, ey = (e - ex) / W, len = Math.sqrt((sx - ex) * (sx - ex) + (sy - ey) * (sy - ey));
    let a = -1, ad = r * r, b = -1, bd = r * r;
    for (const t of p.border) {
      const x = t % W, y = (t - x) / W, d1 = (x - sx) * (x - sx) + (y - sy) * (y - sy), d2 = (x - ex) * (x - ex) + (y - ey) * (y - ey); if (d1 >= ad && d2 >= bd) continue;
      let foe = false; for (const n of [x > 0 ? t - 1 : -1, x < W - 1 ? t + 1 : -1, t - W, t + W]) if (n >= 0 && n < this.N && this.map.land[n]) { const o = own[n]; if (o && o !== p.id && !this.friendly(p, this.players[o])) { foe = true; break; } }
      if (!foe) continue; if (d1 < ad) { ad = d1; a = t; } if (d2 < bd) { bd = d2; b = t; }
    }
    // an exclave: a stroke into it is enough (far: the caller knows that this is no exclave, and saves the search)
    const o = own[e], q = !far && o && o !== p.id && !this.friendly(p, this.players[o]) ? this.landPart(o, e, Math.min(A_.all, this.players[o].tiles * A_.small)) : null;
    if (q) {
      let c = -1, cd = 1e9;
      for (const t of p.border) {
        const x = t % W, y = (t - x) / W, d = (x - sx) * (x - sx) + (y - sy) * (y - sy);
        if (d < cd && ((x > 0 && q.has(t - 1)) || (x < W - 1 && q.has(t + 1)) || q.has(t - W) || q.has(t + W))) { cd = d; c = t; }
      }
      if (c >= 0) return { s: c, e: c, tid: o };
    }
    if (a < 0 || b < 0) return null;
    if (Math.sqrt(bd) > 0.45 * len) return null;
    const tid = this.pieceFoe(p, a, b); return tid ? { s: a, e: b, tid: tid } : null;
  };
  // Which realm a stroke along the border from s to e means: the one with the most border near the two ends
  Game.prototype.pieceFoe = function (p, s, e) {
    const W = this.W, r = Math.round(A_.snap * this.S), cnt = new Map(); let best = 0, bn = 0;
    for (const m of [s, e]) { const mx = m % W, my = (m - mx) / W;
      for (const b of p.border) { const x = b % W, y = (b - x) / W; if (Math.abs(x - mx) > r || Math.abs(y - my) > r) continue; for (const n of [x > 0 ? b - 1 : -1, x < W - 1 ? b + 1 : -1, b - W, b + W]) { if (n < 0 || n >= this.N || !this.map.land[n]) continue; const o = this.owner[n]; if (o && o !== p.id && !this.friendly(p, this.players[o])) cnt.set(o, (cnt.get(o) || 0) + 1); } } }
    for (const [o, n] of cnt) if (n > bn || (n === bn && o < best)) { bn = n; best = o; }
    return best;
  };
  // The piece of the front against tid from s to e (any tiles near the border): { line: own border tiles, lane: the land it
  // takes, goal: a tile in its middle, depth, whole: an exclave }, or null. Reads the game only (the preview asks as well)
  Game.prototype.pieceOf = function (p, tid, s, e) {
    const t = this.players[tid]; if (!t || !p.border) return null;
    const W = this.W, own = this.owner, land = this.map.land, set = edge(this, p, tid), r = Math.round(A_.snap * this.S), ss = nearest(W, set, s, r), ee = nearest(W, set, e, r);
    if (ss < 0 || ee < 0) return null;
    const line = along(this, set, ss, ee); if (!line) return null;
    // an exclave goes as a whole
    let first = -1; for (const n of [ss % W > 0 ? ss - 1 : -1, ss % W < W - 1 ? ss + 1 : -1, ss - W, ss + W]) if (n >= 0 && n < this.N && own[n] === tid && land[n]) { first = n; break; }
    const part = first >= 0 ? this.landPart(tid, first, Math.min(A_.all, t.tiles * A_.small)) : null;
    if (part) return { line: line, lane: part, goal: first, depth: 0, whole: true, tid: tid };
    const len = line.length, deep = Math.round(within(len * A_.deep, A_.least * this.S, A_.most * this.S));
    // the land nearer to this stretch of the border than to the rest of it, so many tiles deep
    const on = new Set(line), who = new Map(), more = []; let q = [];
    for (const b of set) { if (on.has(b)) continue; let y = (b / W) | 0, x = b % W, nr = 0; for (let dy = -1; dy <= 1 && !nr; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < this.H && on.has(b + dy * W + dx)) { nr = 1; break; } if (nr) more.push(b); }
    for (const b of more) on.add(b);
    for (const b of set) { const k = on.has(b) ? 1 : 0, x = b % W; for (const n of [x > 0 ? b - 1 : -1, x < W - 1 ? b + 1 : -1, b - W, b + W]) if (n >= 0 && n < this.N && own[n] === tid && land[n] && (k || !who.has(n))) { if (!who.has(n)) q.push(n); who.set(n, k); } }
    let lane = new Set(), goal = -1; for (const n of q) if (who.get(n)) lane.add(n);
    for (let d = 1; d < deep && q.length && lane.size < A_.all; d++) {
      const nq = [];
      for (const c of q) { const k = who.get(c), x = c % W; for (let i = 0; i < 4; i++) { const n = i === 0 ? (x > 0 ? c - 1 : -1) : i === 1 ? (x < W - 1 ? c + 1 : -1) : i === 2 ? c - W : c + W; if (n < 0 || n >= this.N || own[n] !== tid || !land[n] || who.has(n)) continue; who.set(n, k); nq.push(n); if (k) lane.add(n); } }
      q = nq;
    }
    // («Stücke 4×4»: whole cells, or a cell half in it would come along and the preview would lie)
    if (this.zell) { const n = new Map(), all = new Set(); for (const c of lane) { const k = this.cellAt(c); n.set(k, (n.get(k) || 0) + 1); } for (const [k, m] of n) if (k >= 0 && m * 2 >= this.map.cLand[k]) this.cellTiles(k, all); if (all.size) lane = all; }
    { const m = line[line.length >> 1]; goal = nearest(W, lane, m, 1e6); }
    return lane.size ? { line: line, lane: lane, goal: goal, depth: deep, whole: false, tid: tid } : null;
  };
  Game.prototype.cellTiles = function (k, into) { const C = G.CELL, cW = this.map.cW, W = this.W, bx = (k % cW) * C, by = ((k - k % cW) / cW) * C; for (let y = by; y < Math.min(this.H, by + C); y++) for (let x = bx; x < Math.min(W, bx + C); x++) if (this.map.land[y * W + x]) into.add(y * W + x); };

  // supply of an attack to come: st ticks its stock lasts, k how much it lacks after that (0 to 1)
  Game.prototype.supplyFor = function (p, t, troops, tile) {
    let all = p.troops; for (const o of p.out) if (o.active && o.tid) all += o.troops;
    const need = t.type === PT.BOT || troops < A_.sup.least ? 0 : G.supNeed(all / Math.max(1, t.troops)), e = p.vor && p.vor[t.id];
    return { st: Math.max(0, A_.sup.stock - (e ? Math.max(0, e[0] - Math.max(0, this.ticks - e[1])) : 0)), k: need > 0 ? need * (1 - this.supplyAt(p, tile % this.W, (tile / this.W) | 0).v) : 0 };
  };
  // whole cells come along with a lane: how many tiles of tid that is, against those in the lane
  Game.prototype.cellMore = function (lane, tid) { const seen = new Set(); let n = 0, m = 0; for (const c of lane) { if (this.owner[c] !== tid) continue; m++; const k = this.cellAt(c); if (k >= 0 && !seen.has(k)) { seen.add(k); n += this.map.cLand[k]; } } return m ? Math.max(1, n / m) : 1; };

  // ---------- what an attack will take: seconds, losses ----------
  // The rules of the fight in steps of a second over the mean of the land: p sends `troops` at t, over the land of `lane`
  // (null: the whole realm). { secs, dead, kill, won: share of that land, left }. Within about a fifth of the real thing
  // (test/angriff.js); it knows nothing of what the other does about it. Reads the game only.
  Game.prototype.frontGuess = function (p, t, troops, lane, near) {
    const W = this.W, own = this.owner, map = this.map, tid = t.id, W_ = G.WELT; let F = 0, N = lane ? lane.size : t.tiles;
    const spots = [];
    if (lane) { let i = 0; const st = Math.max(1, Math.floor(lane.size / 160)); for (const n of lane) if (i++ % st === 0) spots.push(n); }
    else { const x0 = t.x0, y0 = t.y0, w = t.x1 - x0 + 1, h = t.y1 - y0 + 1; let k = 0; for (let i = 0; i < 1500 && spots.length < 160; i++) { k = (k + 0.61803398875) % 1; const n = (y0 + Math.floor((i + 0.5) / 1500 * h)) * W + x0 + Math.floor(k * w); if (own[n] === tid) spots.push(n); } }
    for (const b of p.border) { const x = b % W; for (const n of [x > 0 ? b - 1 : -1, x < W - 1 ? b + 1 : -1, b - W, b + W]) if (n >= 0 && n < this.N && own[n] === tid && map.land[n] && (!lane || lane.has(n))) { F++; break; } }
    if (!F || !spots.length) return null;
    let ml = 0, mt = 0; const dp = t.dposts, dr2 = this.R.defense * this.R.defense;
    for (const n of spots) {
      const m = map.mag[n]; let l = 80 * (m < 10 ? 1 : m < 20 ? 1.25 : 1.5) * G.groundLoss(map, n), s = 16.5 * (m < 10 ? 1 : m < 20 ? 1.2121 : 1.5152) * G.groundSpeed(map, n); const l0 = l, s0 = s;
      if (dp && dp.length) { const x = n % W, y = (n - x) / W; for (const d of dp) if ((d.x - x) * (d.x - x) + (d.y - y) * (d.y - y) <= dr2) { l *= this.postMag(d.level, t); s *= this.postSpd(d.level); break; } }
      const e = this.groundFor(p, t, n, { goal: -1, cas: 0, ka: 0 }); ml += Math.min(l * e.loss, l0 * G.LANG.defCap[0]); mt += Math.min(s * e.time, s0 * G.LANG.defCap[1]);
    }
    ml /= spots.length; mt /= spots.length;
    const V = this.vsOf(p, t, troops, near >= 0 ? near : spots[0]), sup = this.supplyFor(p, t, troops, near >= 0 ? near : spots[0]), traitor = t.traitorUntil > this.ticks ? 0.5 : 1, die = G.FRONT.die, pace = this.paceOf(t), grow = lane ? 0 : this.troopGrowth(t) * 0.8, bot = t.type === PT.BOT, w = this.warMul(p, t, !!lane, 0, { part: troops / Math.max(1, p.troops) }), wl = w.loss * V.wl, wt = w.time * V.wt;
    let others = 0; for (const o of t.inc) if (o.active) others += o.troops;   // (who attacks t already wears its home guard)
    let A = troops, T = t.troops, R = N, n = t.tiles, secs = 0, dead = 0, kill = 0;
    while (secs < 900 && A > troops * 0.01 && R > N * 0.02) {
      const q = T / Math.max(1, A), avg = T / Math.max(1, n), f = lane ? F * 0.7 : F * Math.sqrt(Math.max(0.1, R / N)) * 1.05;
      // who loses land and cities loses the will to go on (ecoWill)
      const soft = lane || bot ? 1 : 1 - W_.willSoft * within((W_.willLand + W_.willCity) / 100 * (1 - R / N), 0, 1);
      const thin = secs < sup.st / 10 ? 0 : sup.k;
      const used = soft * (1 + A_.sup.time * thin) * this.tileTime(mt, q, 1, traitor, f) * wt * (bot ? 1 : G.paceAt(1 / Math.max(1e-3, q)));
      let d = 10 * pace / used; if (n >= G.LANG.capFrom) d = Math.min(d, n * G.LANG.capShare); d = Math.min(d, R);
      const loss = Math.min(A, d * this.tileLoss(ml, q, avg, 1, 1, bot, traitor) * wl * soft * (1 + A_.sup.loss * thin) * die), k = Math.min(T, d * avg * die);
      const g = bot ? 0 : A * (1 - Math.pow(1 - this.guardRate(T, A + others, A, lane ? W_.guardSlim : 1, 0), 10));   // too small an attack is ground down
      A = Math.max(0, A - loss - g); dead += g; T += grow * R / N - k; R -= d; n -= d; dead += loss; kill += k; secs++;
      if (!lane && n < 100) break;
    }
    return { secs: secs, dead: Math.round(dead), kill: Math.round(kill), won: within(1 - R / N, 0, 1) > 0.97 ? 1 : 1 - R / N, left: Math.round(A), sup: sup.k, st: sup.st };
  };
})(globalThis.G = globalThis.G || {});
