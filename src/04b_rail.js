(function (G) {
  'use strict';
  const Math = G.M;   // same results on every device, see 00_util.js
  // Factories, railways and trains. A factory links itself to nearby cities, ports and factories
  // with tracks laid over land; trains run along them and pay gold at every station they reach.
  const Game = G.Game, UT = G.UT;
  // Gold per station a train reaches: own station, a trade partner's, an ally's (as in OpenFront: 10K / 25K / 35K).
  // From the tenth station of its journey on a train pays 5K less per stop, but never under 5K.
  const TRAIN_OWN = 10000, TRAIN_FOREIGN = 25000, TRAIN_ALLY = 35000, TRAIN_EVERY = 200, HOPS = 4;

  G.isStation = function (t) { return t === UT.CITY || t === UT.PORT || t === UT.FACTORY; };
  // whether trains stop at building u: with «Rework» at airfields as well (27.12.2026)
  G.railStop = function (g, u) { return G.isStation(u.type) || (!!g.eco && u.type === UT.SILO && u.cls === 1); };

  // Switch `bahn` (22.11.2026): trains carry goods from a factory to a city or port of the network
  // and are paid on arrival.
  //   base       gold for a delivery to a city of level 1 over a short way
  //   every      ticks between two trains of a factory of level 1; level L sends every every/sqrt(L)
  //   way        a long way pays up to (1 + way) times as much (it also takes longer, so the gold per
  //              minute of a line stays about the same whatever its length)
  //   ally       a delivery into an ally's city pays the sender that many times, the ally half of it
  //   cut        ticks a track stays closed after a train found it running through hostile land
  //   factoryGap factories stand that many times the usual room between buildings apart
  // A city or port of level L pays sqrt(L) times the base: every level brings more, each a
  // little less than the one before (from level 3 on every level costs the same 1M).
  G.BAHN = { clear: 0.7,   // «Rework»: how near a track may pass a building it does not serve (x structDist)
    base: 30000, every: 200, way: 1, ally: 1.5, cut: 300, factoryGap: 3 };

  // A track between two stations, the way OpenFront lays it: only along the two axes of the map,
  // never at a slant, and every bend costs as much as three tiles of straight track. So a line
  // runs in long straight stretches with a few right-angled corners, like a drawn plan. Tiles on
  // the shore cost extra, which keeps tracks off the beaches. Searched (Dijkstra over tile and
  // heading) inside a box around the two ends; returns the tiles from a to b, the corners in
  // `.pts` for drawing, or null if there is no way over land or it would be too long.
  const TURN = 3, SHORE = 2, DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  Game.prototype.railPath = function (a, b) {
    const W = this.W, H = this.H, land = this.map.land, shore = this.map.shore, pad = 24;
    const ax = a % W, ay = (a / W) | 0, bx = b % W, by = (b / W) | 0;
    const x0 = Math.max(0, Math.min(ax, bx) - pad), x1 = Math.min(W - 1, Math.max(ax, bx) + pad);
    const y0 = Math.max(0, Math.min(ay, by) - pad), y1 = Math.min(H - 1, Math.max(ay, by) + pad);
    const w = x1 - x0 + 1, h = y1 - y0 + 1, n = w * h;
    const dist = new Float32Array(n * 4).fill(1e9), prev = new Int32Array(n * 4).fill(-1), done = new Uint8Array(n * 4);
    // «Rework» (27.12.2026, Lenno: «this town makes no sense, a train goes right through it»): round every other building the
    // ground costs more, so a track goes past it, not through
    let near = null; if (this.eco) {
      const r = this.R.structDist * G.BAHN.clear, R = Math.ceil(r);
      for (const u of this.structAt.values()) {
        if (u.tile === a || u.tile === b || u.x < x0 - R || u.x > x1 + R || u.y < y0 - R || u.y > y1 + R) continue; if (!near) near = new Float32Array(n);
        for (let y = Math.max(y0, u.y - R); y <= Math.min(y1, u.y + R); y++) for (let x = Math.max(x0, u.x - R); x <= Math.min(x1, u.x + R); x++) { const q = Math.hypot(x - u.x, y - u.y); if (q < r) { const i = (y - y0) * w + x - x0; near[i] = Math.max(near[i], 1.5 + 6 * (1 - q / r)); } }
      }
    }
    const heap = this.railHeap || (this.railHeap = new G.Heap(4096));
    heap.clear();
    const start = (by - y0) * w + (bx - x0), goal = (ay - y0) * w + (ax - x0);
    for (let d = 0; d < 4; d++) { dist[start * 4 + d] = 0; heap.push(0, start * 4 + d); }
    let found = -1, work = 0;
    while (heap.n > 0) {
      const s = heap.pop();
      if (done[s]) continue;
      done[s] = 1; work++;
      const c = s >> 2, d = s & 3;
      if (c === goal) { found = s; break; }
      const cx = c % w, cy = (c - cx) / w, ds = dist[s];
      for (let k = 0; k < 4; k++) {
        if ((k ^ 1) === d && c !== start) continue;                  // no turning back on itself
        const nx = cx + DX[k], ny = cy + DY[k];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const t = (ny + y0) * W + nx + x0;
        if (!land[t]) continue;
        const ns = (ny * w + nx) * 4 + k;
        if (done[ns]) continue;
        const nd = ds + 1 + (k !== d ? TURN : 0) + (shore[t] ? SHORE : 0) + (near ? near[ny * w + nx] : 0);
        if (nd < dist[ns]) { dist[ns] = nd; prev[ns] = s; heap.push(nd, ns); }
      }
    }
    this.railWork = (this.railWork | 0) + work;
    if (found < 0) return null;
    const out = [], pts = [];
    let last = -1;
    for (let s = found; s !== -1; s = prev[s]) {
      const c = s >> 2, t = ((c / w | 0) + y0) * W + (c % w) + x0;
      if (out.length && t === out[out.length - 1]) continue;
      out.push(t);
    }
    if (out.length > this.R.rail * 2) return null;                   // as in OpenFront a single track has a longest length
    for (let i = 0; i < out.length; i++) {
      const d = i < out.length - 1 ? out[i + 1] - out[i] : last;
      if (i === 0 || i === out.length - 1 || d !== last) pts.push(out[i]);
      last = d;
    }
    const path = Int32Array.from(out);
    path.pts = Int32Array.from(pts);
    return path;
  };

  // «Rework»: a building put up on a track after it was laid (or right beside it): the track is laid anew, round it or by way of it
  Game.prototype.railBlocked = function (e, fresh) {   // (fresh: the buildings that can be newer than what e has seen)
    const r = this.R.structDist * G.BAHN.clear * 0.6, W = this.W, from = e.see || 0; let hit = false, top = from;
    for (const u of fresh || this.structAt.values()) {
      if (u.id <= from || G.railStop(this, u)) continue; if (u.id > top) top = u.id; if (hit || u === e.a || u === e.b || u.x < e.x0 - r || u.x > e.x1 + r || u.y < e.y0 - r || u.y > e.y1 + r) continue;
      for (let i = 0; i < e.path.length; i++) { const x = e.path[i] % W - u.x, y = ((e.path[i] / W) | 0) - u.y; if (x * x + y * y < r * r) { hit = true; break; } }
    }
    e.see = top; return hit;
  };
  // Bring the network in line with the stations that exist now. Works in small steps so a big map never stalls.
  // «Rework», many factories (1.1.2027, minute 25: 56 ms in one tick): a quarter of them at a time, a few ticks apart
  const PARTS = 4, MANY = 60;
  // «Rework», 2.1.2027 (Lenno: «one cannot build a town on a track, the track goes away or makes a detour»): a new station on a
  // track, or right beside it, takes its place in it: a to s, s to b. Nothing else of the network changes. While it is being
  // built the trains still run
  Game.prototype.railInto = function (s) {
    const W = this.W, r = this.R.structDist * G.BAHN.clear; let best = null, bd = r * r;
    for (const e of this.rails) {
      if (e.a === s || e.b === s || s.x < e.x0 - r || s.x > e.x1 + r || s.y < e.y0 - r || s.y > e.y1 + r || !((e.a.owner === s.owner || this.friendly(e.a.owner, s.owner)) && (e.b.owner === s.owner || this.friendly(e.b.owner, s.owner)))) continue;
      for (let i = 0; i < e.path.length; i++) { const t = e.path[i], x = t % W - s.x, y = ((t / W) | 0) - s.y, d = x * x + y * y; if (d < bd) { bd = d; best = e; } }
    }
    if (!best) return false; const e = best, k1 = railKey(e.a, s), k2 = railKey(s, e.b); if (this.railKeys.has(k1) || this.railKeys.has(k2)) return false;
    const p1 = this.railPath(e.a.tile, s.tile), p2 = p1 && this.railPath(s.tile, e.b.tile); if (!p2 || p1.length + p2.length > e.path.length * 1.3 + 4 * r) return false;
    this.rails.splice(this.rails.indexOf(e), 1); this.railKeys.delete(e.key);
    for (const q of [[k1, e.a, s, p1], [k2, s, e.b, p2]]) { const n = this.railEdge(q[0], q[1], q[2], q[3]); if (e.cutUntil > this.ticks) { n.cutUntil = e.cutUntil; n.hit = q[3][q[3].length >> 1]; } }
    return true;
  };
  const railKey = function (a, b) { return Math.min(a.id, b.id) + '_' + Math.max(a.id, b.id); };
  Game.prototype.railEdge = function (key, a, b, path) {
    const W = this.W; let x0 = W, x1 = 0, y0 = this.H, y1 = 0;
    for (let j = 0; j < path.length; j++) { const x = path[j] % W, y = (path[j] / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const e = { key: key, a: a, b: b, path: path, x0: x0, x1: x1, y0: y0, y1: y1 }; if (this.eco) this.railBlocked(e);   // (what stands there now it has gone round as well as it could)
    this.rails.push(e); this.railKeys.set(key, e); return e;
  };
  Game.prototype.rebuildRails = function () {
    const range2 = this.R.rail * this.R.rail;
    const keep = [];
    let fresh = null;
    if (this.eco) { let see = Infinity; for (const e of this.rails) see = Math.min(see, e.see || 0); fresh = []; for (const u of this.structAt.values()) if (u.id > see) fresh.push(u); }
    for (const e of this.rails) {
      if (e.a.active && e.b.active && e.a.built && e.b.built && !(this.eco && this.railBlocked(e, fresh))) keep.push(e);
      else this.railKeys.delete(e.key);
    }
    this.rails = keep;
    const stations = [], factories = [];
    for (const u of this.structAt.values()) {
      if (!u.built || !G.railStop(this, u)) continue;
      stations.push(u);
      if (u.type === UT.FACTORY) factories.push(u);
    }
    // The network grows the way OpenFront's does: a station is only tied in if it cannot already be
    // reached over four tracks or fewer, and a newcomer is joined to the nearest station of the
    // network instead of always to the factory. That gives a branching web without tracks lying on
    // top of or across each other.
    const links = new Map(), byId = new Map();
    for (const s of stations) byId.set(s.id, s);
    const tie = function (e) {
      if (!links.has(e.a.id)) links.set(e.a.id, []);
      if (!links.has(e.b.id)) links.set(e.b.id, []);
      links.get(e.a.id).push(e.b.id); links.get(e.b.id).push(e.a.id);
    };
    this.railWork = 0;
    if (this.eco && this.rails.length) { const tied = new Set(); for (const e of this.rails) { tied.add(e.a.id); tied.add(e.b.id); } for (const s of stations) if (!tied.has(s.id) && this.railInto(s)) tied.add(s.id); }
    for (const e of this.rails) tie(e);
    // with `bahn` only who hangs together counts (a tree, one way to every station): kept as lists that
    // are joined, not searched anew for every factory (24.12.2026: 300 factories, 1000 stations)
    const group = new Map();
    const groupOf = function (id) { let l = group.get(id); if (!l) group.set(id, l = [id]); return l; };
    const join = function (e) {
      let a = groupOf(e.a.id), b = groupOf(e.b.id);
      if (a === b) return;
      if (a.length < b.length) { const c = a; a = b; b = c; }
      for (const id of b) { a.push(id); group.set(id, a); }
    };
    if (this.bahn) for (const e of this.rails) join(e);
    const hopsFrom = function (id) {      // how many tracks away every connected station is
      const hop = new Map([[id, 0]]);
      let frontier = [id];
      while (frontier.length) {
        const next = [];
        for (const c of frontier) for (const n of links.get(c) || []) if (!hop.has(n)) { hop.set(n, hop.get(c) + 1); next.push(n); }
        frontier = next;
      }
      return hop;
    };
    // 24.12.2026: at most 6 tracks, and no new one once their searches have looked at RAIL_WORK places (6 long
    // ones in a row stood the game still for up to a second on the Earth); the rest two ticks later
    let budget = 6, more = false;
    const part = this.eco && factories.length > MANY; let left = 0;
    if (part) { left = (this.railDirty === true ? PARTS : this.railLeft || 1) - 1; this.railLeft = left; this.railPart = ((this.railPart || 0) + 1) % PARTS; }
    const cell = Math.max(1, this.R.rail), grid = new Map(), NONE = [];
    for (const s of stations) { const k = ((s.y / cell) | 0) * 4096 + ((s.x / cell) | 0), l = grid.get(k); if (l) l.push(s); else grid.set(k, [s]); }
    for (const f of factories) {
      if (part && f.id % PARTS !== this.railPart) continue;
      const near = [];
      // (2.1.2027: only the stations of the nine squares round it: each factory looked at every station of the world)
      const gx = (f.x / cell) | 0, gy = (f.y / cell) | 0;
      for (let cy = gy - 1; cy <= gy + 1; cy++) for (let cx = gx - 1; cx <= gx + 1; cx++) for (const s of grid.get(cy * 4096 + cx) || NONE) {
        if (s === f) continue;
        const d = (s.x - f.x) * (s.x - f.x) + (s.y - f.y) * (s.y - f.y);
        if (d > range2 || (this.bahn && groupOf(s.id) === groupOf(f.id))) continue;   // (too far, or tied in already: nothing to do)
        // only the factory owner's own stations and those of allies: a track to a foreign station
        // carried no train of his anyway and ran across other realms (until 23.11.2026)
        if (s.owner !== f.owner && !this.friendly(f.owner, s.owner)) continue;
        near.push({ s: s, d: d });
      }
      near.sort(function (m, n) { return m.d - n.d || m.s.id - n.s.id; });
      let hop = this.bahn ? null : hopsFrom(f.id);
      for (let i = 0; i < near.length; i++) {
        const s = near[i].s, far = this.bahn ? (groupOf(s.id) === groupOf(f.id) ? 1 : undefined) : hop.get(s.id);
        if (far !== undefined && (this.bahn || far <= HOPS)) continue;     // with `bahn` a tree: one way to every station
        // join it to the closest station that is already part of this factory's network
        let from = f, bd = near[i].d;
        if (far === undefined) for (const id of this.bahn ? groupOf(f.id) : hop.keys()) {
          const c = byId.get(id);
          if (!c || c === f) continue;
          const d = (c.x - s.x) * (c.x - s.x) + (c.y - s.y) * (c.y - s.y);
          if (d < bd || (d === bd && c.id < from.id)) { bd = d; from = c; }
        }
        // Two tracks must not leave a station side by side. If a station that is already tied to
        // `from` lies almost in the same direction and nearer to the newcomer, the new track
        // branches off there instead, so the network forks cleanly instead of fanning out.
        for (let turn = 0; turn < 3; turn++) {
          const vx = s.x - from.x, vy = s.y - from.y, vl = Math.sqrt(vx * vx + vy * vy) || 1;
          let via = null, vd = vl * vl;
          for (const id of links.get(from.id) || []) {
            const c = byId.get(id);
            if (!c || c === s) continue;
            const cx = c.x - from.x, cy = c.y - from.y, cl = Math.sqrt(cx * cx + cy * cy) || 1;
            if ((vx * cx + vy * cy) / (vl * cl) < 0.88) continue;            // more than about 28 degrees apart: fine
            const d = (c.x - s.x) * (c.x - s.x) + (c.y - s.y) * (c.y - s.y);
            if (d < vd || (d === vd && via && c.id < via.id)) { vd = d; via = c; }
          }
          if (!via) break;
          from = via;
        }
        let key = Math.min(from.id, s.id) + '_' + Math.max(from.id, s.id);
        if (this.railBad.has(key) && from !== f) { from = f; key = Math.min(f.id, s.id) + '_' + Math.max(f.id, s.id); }
        if (this.railKeys.has(key) || this.railBad.has(key)) continue;
        if (budget <= 0 || this.railWork > 60000) { more = true; break; }
        budget--;
        const path = this.railPath(from.tile, s.tile);
        if (!path) { this.railBad.add(key); continue; }
        const e = this.railEdge(key, from, s, path);
        tie(e); if (this.bahn) join(e); else hop = hopsFrom(f.id);
      }
    }
    const adj = new Map();
    for (const e of this.rails) {
      if (!adj.has(e.a.id)) adj.set(e.a.id, []);
      if (!adj.has(e.b.id)) adj.set(e.b.id, []);
      adj.get(e.a.id).push(e); adj.get(e.b.id).push(e);
    }
    this.railAdj = adj;
    if (part && more) { this.railPart = (this.railPart + PARTS - 1) % PARTS; this.railLeft = ++left; }   // (not done with this quarter)
    this.railDirty = left > 0 ? 2 : more;
    this.railAt = this.ticks + (more ? 2 : part ? 5 : 10);
  };

  // Pick a track leaving this station that the train's owner may use.
  Game.prototype.railNext = function (p, st, not) {
    const list = this.railAdj.get(st.id);
    if (!list) return null;
    const ok = [];
    for (const e of list) {
      if (e === not) continue;
      const o = (e.a === st ? e.b : e.a).owner;
      if (o === p || (o.alive && this.canTrade(p, o))) ok.push(e);
    }
    return ok.length ? ok[this.rng.int(0, ok.length)] : null;
  };
  // Switch `bahn`: whether a track can carry p's trains now: both ends are p's or an ally's, and it
  // is not closed after running through hostile land.
  Game.prototype.railOpen = function (p, e) {
    if ((e.cutUntil || 0) > this.ticks) return false;
    const a = e.a.owner, b = e.b.owner;
    return (a === p || p.allies.has(a.id)) && (b === p || p.allies.has(b.id));
  };
  // Every city and port a factory's trains can reach, with the tracks of the way there (breadth
  // first over the stations, so the way with the fewest tracks) and its length in tiles.
  const goalOf = function (o) { return o.type === UT.CITY || o.type === UT.PORT || o.type === UT.SILO; };
  const reach = function (g, f, first) {
    const p = f.owner, seen = new Map([[f.id, null]]), out = [], l = [f];
    for (let i = 0; i < l.length; i++) {
      const st = l[i], es = g.railAdj.get(st.id); if (!es) continue;
      for (const e of es) {
        const o = e.a === st ? e.b : e.a;
        if (seen.has(o.id) || !o.active || !o.built || !g.railOpen(p, e)) continue;
        seen.set(o.id, { e: e, from: st }); l.push(o);
        if (goalOf(o)) { out.push(o); if (first) return { out: out, seen: seen }; }
      }
    }
    return { out: out, seen: seen };
  };
  const wayTo = function (o, seen) {
    const way = []; let len = 0;
    for (let c = o; seen.get(c.id); c = seen.get(c.id).from) { const s = seen.get(c.id); way.push(s.e); len += s.e.path.length; }
    return { st: o, way: way.reverse(), len: len };
  };
  Game.prototype.railTargets = function (f) { const r = reach(this, f); return r.out.map(function (o) { return wayTo(o, r.seen); }); };
  // does a factory's rail reach any of them at all?
  Game.prototype.railAny = function (f) { return reach(this, f, true).out.length > 0; };
  // For the build preview (switch `bahn`): what a new building of `type` at `tile` would bring by
  // rail, roughly, in gold per minute, and which factories it would hang on. Reads the game only.
  Game.prototype.railGuess = function (p, type, tile) {
    const W = this.W, x = tile % W, y = (tile / W) | 0, rr = this.R.rail * this.R.rail, B = G.BAHN, res = { perMin: 0, factories: [], stations: 0 };
    const near = function (u) { return (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) <= rr; };
    if (type === UT.FACTORY) {
      // a new factory: one train every B.every ticks, shared out over the cities and ports in reach
      let pay = 0;
      for (const u of p.units) if (u.built && u.type !== UT.FACTORY && G.railStop(this, u) && near(u)) { res.stations++; pay += this.deliveryPay(p, u, Math.sqrt((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y)) * 1.3); }
      if (res.stations) res.perMin = 600 / B.every * pay / res.stations;
      return res;
    }
    // a new city or port: a share of the trains of every own factory in reach
    for (const f of p.units) {
      if (f.type !== UT.FACTORY || !f.built || !near(f)) continue;
      res.factories.push(f);
      const n = this.railTargets(f).length + 1, d = Math.sqrt((f.x - x) * (f.x - x) + (f.y - y) * (f.y - y)) * 1.3;
      res.perMin += 600 / (B.every / Math.sqrt(Math.max(1, f.level))) / n * this.deliveryPay(p, { level: 1, owner: p }, d);
    }
    return res;
  };
  // What a delivery to station `st` pays its sender p, over a way of `len` tiles.
  Game.prototype.deliveryPay = function (p, st, len) {
    const B = G.BAHN, way = 1 + B.way * Math.min(1, len / Math.max(1, 2 * this.R.rail));
    return Math.round(B.base * Math.sqrt(Math.max(1, st.level)) * way * (st.owner === p ? 1 : B.ally) * (this.lang ? G.LANG.railGold : 1));   // «Langes Spiel»: railGold more
  };

  Game.prototype.tickRail = function () {
    if (this.railDirty && this.ticks >= this.railAt) this.rebuildRails();
    if (this.eco && this.bahn) { this.tickDeliveries(this.ticks % 10); return; }   // (each factory once a second, a tenth of them a tick)
    if (this.ticks % 10) return;
    if (this.bahn) { this.tickDeliveries(); return; }
    for (const u of this.structAt.values()) {
      if (u.type !== UT.FACTORY || !u.built || this.ticks < u.nextTrain) continue;
      const p = u.owner;
      if (!p.alive) continue;
      u.nextTrain = this.ticks + Math.round(TRAIN_EVERY * 2 / (1 + u.level)) + this.rng.int(0, 60);
      if (p.cnt[UT.TRAIN] >= 2 * p.cnt[UT.FACTORY] + 1) continue;
      const e = this.railNext(p, u, null);
      if (!e) continue;
      const t = this.newUnit(UT.TRAIN, p, u.tile);
      t.edge = e; t.fwd = e.a === u; t.pi = t.fwd ? 0 : e.path.length - 1; t.hops = 4;
      this.addUnit(t);
    }
  };

  // Switch `bahn`: every factory sends a train every G.BAHN.every / sqrt(level) ticks to the next
  // city or port of its network in turn (so every station gets its share), on the way there.
  Game.prototype.tickDeliveries = function (at) {
    for (const u of this.facts) {   // (in the order they were built, as in structAt)
      if (!u.active || (at !== undefined && u.id % 10 !== at) || !u.built || this.ticks < u.nextTrain) continue;
      const p = u.owner;
      if (!p.alive) continue;
      u.nextTrain = this.ticks + Math.round(G.BAHN.every / Math.sqrt(Math.max(1, u.level))) + this.rng.int(0, 20);
      const r = reach(this, u), n = r.out.length;
      if (!n) continue;
      u.turn = ((u.turn || 0) + 1) % n;
      const tg = wayTo(r.out[u.turn], r.seen);
      const t = this.newUnit(UT.TRAIN, p, u.tile);
      t.way = tg.way; t.wi = 0; t.goal = tg.st; t.len = tg.len; t.at = u;
      if (this.eco) { t.sum = this.ecoLoad(u, 1); t.good = this.goodOf(u); }
      const e = tg.way[0];
      t.edge = e; t.fwd = e.a === u; t.pi = t.fwd ? 0 : e.path.length - 1;
      this.addUnit(t);
    }
  };
  // A delivery train: along its way, track by track; paid when it reaches its goal.
  Game.prototype.tickDelivery = function (u) {
    const p = u.owner;
    let e = u.edge;
    if (!e.a.active || !e.b.active || !p.alive || !u.goal.active) { this.removeUnit(u); return; }
    const end = u.fwd ? e.path.length - 1 : 0;
    if (u.pi !== end) {
      for (let n = this.stride(u, this.pace0); n > 0 && u.pi !== end; n--) {
        u.pi += u.fwd ? 1 : -1;
        this.setPos(u, e.path[u.pi]);
        if (e.hit === u.tile && e.cutUntil > this.ticks) { this.removeUnit(u); return; }   // bombed here (src/04h_handel.js)
        const o = this.owner[u.tile];
        if (o && o !== p.id && !p.allies.has(o)) { e.cutUntil = this.ticks + G.BAHN.cut; this.removeUnit(u); return; }   // the line is cut
      }
      return;
    }
    const st = u.fwd ? e.b : e.a;
    if (st !== u.goal) {
      const nx = u.way[++u.wi];
      if (!nx || !this.railOpen(p, nx)) { this.removeUnit(u); return; }
      u.edge = nx; u.fwd = nx.a === st; u.pi = u.fwd ? 0 : nx.path.length - 1;
      return;
    }
    const q = st.owner, h = this.human;
    if (q !== p && !p.allies.has(q.id)) { this.removeUnit(u); return; }
    const pay = this.eco ? Math.round(u.sum || 0) : this.deliveryPay(p, st, u.len);
    if (this.eco) {   // «Rework»: what it carries, into the store or for gold (src/04d_welt.js)
      if (!u.sum) { this.removeUnit(u); return; }
      this.ecoGoods(p, u.good, u.sum, u.at);
      if (q !== p) this.earn(q, 'fab', Math.round(u.sum * 0.2));
      if (st.type === UT.SILO) st.acc = (st.acc || 0) + u.sum * G.WELT.airGoods;   // an airfield flies a part of it on
    } else {
    p.gold += pay;
    if (q !== p) q.gold += Math.round(pay / G.BAHN.ally / 2);
    }
    this.railPaid = (this.railPaid || 0) + pay;
    // 26.12.2026: the gold shows over the factory that sent the train, since the factory earns it (before, over
    // the town, which itself brings next to nothing); gx, gy: where the train arrived. A train of an
    // ally shows over the own station, with the own share.
    const got = p === h ? pay : q === h ? Math.round(pay / G.BAHN.ally / 2) : 0, from = p === h && u.at && u.at.active ? u.at : st;
    if (h && got) { h.trainGold = (h.trainGold || 0) + got; h.trainTotal = (h.trainTotal || 0) + got; }
    this.fx.push({ k: 'coin', x: from.x, y: from.y, gx: st.x, gy: st.y, t: this.ticks, mine: got > 0, amt: got || pay });
    if (this.fx.length > 300) this.fx.splice(0, 150);
    if (this.eco && u.good) this.fx[this.fx.length - 1].good = u.good;
    if (st.type === UT.PORT && this.hafen && !this.eco) this.portCargo(st, pay);      // goods for the sea trade
    this.removeUnit(u);
  };

  Game.prototype.tickTrain = function (u) {
    if (u.way) { this.tickDelivery(u); return; }
    const e = u.edge, p = u.owner;
    if (!e.a.active || !e.b.active || !p.alive) { this.removeUnit(u); return; }
    const end = u.fwd ? e.path.length - 1 : 0;
    if (u.pi !== end) {
      for (let n = this.stride(u, this.pace0); n > 0 && u.pi !== end; n--) {
        u.pi += u.fwd ? 1 : -1;
        this.setPos(u, e.path[u.pi]);
        const o = this.owner[u.tile];
        if (o && o !== p.id && !this.canTrade(p, this.players[o])) { this.removeUnit(u); return; }   // rolled into hostile land
      }
      return;
    }
    const st = u.fwd ? e.b : e.a, q = st.owner, h = this.human;
    u.stops = (u.stops || 0) + 1;
    const worn = Math.max(0, u.stops - 9) * 5000;
    let pay = Math.max(5000, TRAIN_OWN - worn);
    this.railPaid = (this.railPaid || 0) + pay;
    if (q === p) p.gold += pay;
    else if (q.alive && this.canTrade(p, q)) {
      pay = Math.max(5000, (p.allies.has(q.id) ? TRAIN_ALLY : TRAIN_FOREIGN) - worn);
      p.gold += pay; q.gold += pay;
    } else { this.removeUnit(u); return; }
    // what the railways bring the player is kept apart from the sea trade, so each can be shown
    if (h && (p === h || q === h)) { h.trainGold = (h.trainGold || 0) + pay; h.trainTotal = (h.trainTotal || 0) + pay; }
    this.fx.push({ k: 'coin', x: st.x, y: st.y, t: this.ticks, mine: p === h || q === h, amt: pay });
    if (this.fx.length > 300) this.fx.splice(0, 150);
    // at the end of a branch the train turns round
    const nx = --u.hops > 0 ? (this.railNext(p, st, e) || this.railNext(p, st, null)) : null;
    if (!nx) { this.removeUnit(u); return; }
    u.edge = nx; u.fwd = nx.a === st; u.pi = u.fwd ? 0 : nx.path.length - 1;
  };
})(globalThis.G = globalThis.G || {});
