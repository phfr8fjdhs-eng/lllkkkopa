// The simulation in its own thread (doku/leistung.md, 24.11.2026).
//
// The game runs in a Web Worker; the page keeps a read-only copy of it, the mirror, that the
// drawing and the controls read as they read the game itself. After every step the worker sends
// what changed:
//   tiles    owner and fallout of every changed tile (the list the game keeps for painting anyway)
//   objects  the game, every player, unit and rail, and the attacks on or by the person at this
//            device: the fields that changed since the last message. A plain value is compared
//            as it is; a list, map, set or nested object by a hash of its content, and sent whole
//            when that changed.
//   queues   new messages (events) and effects (fx), handed over and emptied in the worker
// A reference to a player, unit, attack, rail or the game itself travels as its id and is turned
// back into the mirror's own object, so `u.owner === game.human` holds on the page as well.
// Objects of a class (heaps, path finders, the AI) stay in the worker.
//
// Nothing here changes the game: the worker reads it after a step, the page writes only the
// mirror. Orders go the other way as messages and are carried out with game.exec, between ticks,
// in the order they were sent, as they always were.
(function (G) {
  'use strict';
  // ---------- what does not go across, or goes another way ----------
  // the game: tile arrays have their own channel, lists of objects too, the rest is the worker's
  // own working memory
  const SKIP_GAME = new Set(['cOwner', 'cSt', 'cSid', 'fallCnt', 'bpSt', 'bpQ', 'bpSid', 'bpWater', 'taken', 'armed', 'map', 'sea', 'rng', 'owner', 'fallout', 'stamp', 'sid', 'q', 'dirty', 'dirtyN', 'dirtyFlag', 'edge',
    'players', 'units', 'attacks', 'rails', 'events', 'fx', 'pathLeg', 'pathNear', 'pathCache', 'pathQ', 'pathJob', 'nearQ', 'nearJob',
    'postHeap', 'postList', 'postAt', 'postB0', 'railSeenT', 'railWork', 'pocketQ', 'railHeap', 'mkD', 'mkS', 'facts', 'thrustHeap', 'thrustWay', 'deferList', 'sg', 'opts', 'lv']);
  // a player: the border is sent for the person at this device only (the mirror works it out
  // for the others when asked); the posture of the others only as much as the shading needs
  const SKIP_PLAYER = new Set(['sup', 'supT', 'tw', 'twT', 'lossT', 'lossN', 'lossA', 'occQ', 'occI', 'border', 'ai', 'post', 'pocketFrom', 'pocketSeen', 'fall', 'mass', 'fin', 'earnN', 'techG', 'wyN']);
  // attacks: only those on or by the person at this device (the page shows no others, and on
  // the Earth some 2500 of them change every tick)
  const SKIP_OTHER = new Set(Array.from(SKIP_PLAYER).concat(['out', 'inc', 'finM', 'wy']));
  const SKIP_ATTACK = new Set(['heap', 'front', 'taken', 'dist', 'lane', 'next']);
  const SKIP_UNIT = new Set(['acc']);     // a unit goes whole (acc: what has gathered in a building, src/04d_welt.js)
  const SKIP_EDGE = new Set(['geo']);     // a rail: its drawn shape is the page's own
  const SLOW = 10;   // the posture of the others goes across every SLOW ticks

  // ---------- content hash: has a value changed since it was last sent? ----------
  const f64 = new Float64Array(1), i32 = new Int32Array(f64.buffer);
  const mix = function (h, x) { h = Math.imul(h ^ x, 0x01000193); return (h ^ (h >>> 15)) | 0; };
  const BIG = 4096;   // longer lists are compared by length and a few samples, and by who they are
  let nextId = 1;
  const oid = new WeakMap();
  const idOf = function (o) { let i = oid.get(o); if (!i) { i = nextId++; oid.set(o, i); } return i; };
  function num(h, v) {
    if ((v | 0) === v) return mix(h, v);
    f64[0] = v; return mix(mix(h, i32[0]), i32[1]);
  }
  function hash(v, h, d, out) {
    if (v === null || v === undefined) return mix(h, v === null ? 7 : 11);
    const t = typeof v;
    if (t === 'number') return num(h, v);
    if (t === 'boolean') return mix(h, v ? 13 : 17);
    if (t === 'string') { h = mix(h, v.length); for (let i = 0; i < v.length; i++) h = mix(h, v.charCodeAt(i)); return h; }
    if (t !== 'object') return h;
    const r = out && out.ref.get(v);
    if (r !== undefined) return mix(mix(h, 19), r.h);
    if (d > 5) return mix(h, idOf(v));
    if (ArrayBuffer.isView(v) || Array.isArray(v)) {
      const n = v.length;
      h = mix(h, n);
      if (n > BIG) {
        h = mix(h, idOf(v));
        for (let k = 0; k < 64; k++) { const x = v[(k * 7919) % n]; h = typeof x === 'number' ? num(h, x) : hash(x, h, d + 1, out); }
        return h;
      }
      if (ArrayBuffer.isView(v)) { for (let i = 0; i < n; i++) h = num(h, v[i]); return h; }
      for (let i = 0; i < n; i++) h = hash(v[i], h, d + 1, out);
      return h;
    }
    if (v instanceof Map) { h = mix(h, v.size); for (const e of v) { h = hash(e[0], h, d + 1, out); h = hash(e[1], h, d + 1, out); } return h; }
    if (v instanceof Set) { h = mix(h, v.size + 1e6); for (const e of v) h = hash(e, h, d + 1, out); return h; }
    const pr = Object.getPrototypeOf(v);
    if (pr !== Object.prototype && pr !== null) return h;
    for (const k in v) { const x = v[k]; if (typeof x === 'function') continue; h = hash(k, h, d + 1, out); h = hash(x, h, d + 1, out); }
    return h;
  }

  // ---------- the worker's side ----------
  // 24.12.2026 («from minute 40 it lags»; measured on the Earth at minute 20: comparing everything cost as much
  // as the tick itself, 22 of 45 ms): what hardly changes is compared less often. A building of someone else and a
  // rail every CALM ticks, another realm every REALM ticks, each at its own turn; a dead one no more
  // once it was sent. New objects, own things, everything that moves and all lists go every tick as before.
  // `full` (first message, the tests' dump): everything at once.
  const CALM = 5, REALM = 3;
  function Out(game) {
    this.g = game; this.full = false; this.dead = new Set(); this.turn = 0; this.refs = new WeakMap();
    this.first = true;
    this.prev = new Map();     // object -> Map(field -> plain value or content hash)
    this.ref = new Map();      // object -> { r: reference as sent, h: its hash }
    this.lists = {};           // name -> hash of the id list last sent
  }
  // References: every player, unit, attack and rail, and the game, by id.
  Out.prototype.tables = function () {
    const g = this.g, ref = this.ref;
    ref.clear();
    const made = this.refs;   // (24.12.2026: an object's reference stays the same, made once)
    const put = function (o, k, i) {
      if (!o || ref.has(o)) return;
      let e = made.get(o);
      if (!e) { e = { r: { $r: k, i: i }, s: '@' + k + i, h: hash(i, k.charCodeAt(0), 0, null) }; made.set(o, e); }
      ref.set(o, e);
    };
    put(g, 'g', 0);
    for (let i = 1; i < g.players.length; i++) put(g.players[i], 'p', i);
    const units = [], attacks = [], edges = [];
    const unit = function (u) { if (u && !ref.has(u)) { put(u, 'u', u.id); units.push(u); } };
    for (const u of g.units) unit(u);
    for (const u of g.nukes) unit(u);
    for (let i = 1; i < g.players.length; i++) for (const u of g.players[i].units) unit(u);
    const attack = function (a) { if (a && !ref.has(a)) { put(a, 'a', a.id); attacks.push(a); } };
    const me = g.human;
    if (me) { for (const a of me.out) attack(a); for (const a of me.inc) attack(a); }
    for (const e of g.rails) if (!ref.has(e)) { put(e, 'e', e.key); edges.push(e); }
    return { units: units, attacks: attacks, edges: edges };
  };
  // A value as it crosses over; NOPE for what stays in the worker (functions, objects of a class).
  const NOPE = {};
  Out.prototype.enc = function (v, d) {
    if (v === null || typeof v !== 'object') return typeof v === 'function' ? NOPE : v;
    const r = this.ref.get(v);
    if (r !== undefined) return r.r;
    if (d > 6) return NOPE;
    if (ArrayBuffer.isView(v)) return v.slice();
    if (Array.isArray(v)) { const o = new Array(v.length); for (let i = 0; i < v.length; i++) { const x = this.enc(v[i], d + 1); o[i] = x === NOPE ? null : x; } return o; }
    if (v instanceof Map) { const o = []; for (const e of v) { const a = this.enc(e[0], d + 1), b = this.enc(e[1], d + 1); if (a !== NOPE && b !== NOPE) o.push(a, b); } return { $M: o }; }
    if (v instanceof Set) { const o = []; for (const e of v) { const x = this.enc(e, d + 1); if (x !== NOPE) o.push(x); } return { $S: o }; }
    const pr = Object.getPrototypeOf(v);
    if (pr !== Object.prototype && pr !== null) return NOPE;
    const o = {};
    for (const k in v) { const x = this.enc(v[k], d + 1); if (x !== NOPE) o[k] = x; }
    return o;
  };
  // What was last sent of an object: per field, in the order `for (k in o)` gives them (objects of
  // one kind keep their shape, so the fields are compared by position, not looked up by name),
  // and in `x` the extras sent another way (border, front, post, lv). 27.11.2026: a Map per
  // object and a lookup per field was 3 of the 3.8 ms this took per tick on the Earth.
  const UNSEEN = {}, SKIPPED = {}, GONE = { $X: 1 };
  Out.prototype.memo = function (o) {
    let pv = this.prev.get(o);
    if (!pv) { pv = { ks: [], vs: [], x: new Map() }; this.prev.set(o, pv); }
    return pv;
  };
  // The fields of one object that changed: { field: value }, or null.
  Out.prototype.diff = function (o, skip) {
    const pv = this.memo(o);
    let ks = pv.ks, vs = pv.vs, i = 0, ch = null, byName = null;
    for (const k in o) {
      // a field came or went since the last call: from here on compare by name
      if (!byName && ks[i] !== k) {
        byName = new Map();
        for (let j = i; j < ks.length; j++) byName.set(ks[j], vs[j]);
        ks.length = i; vs.length = i;
      }
      const at = i++;
      if (!byName && vs[at] === SKIPPED) continue;
      if (skip.has(k)) { if (byName) { byName.delete(k); ks.push(k); vs.push(SKIPPED); } continue; }
      const v = o[k];
      if (typeof v === 'function') { if (byName) { byName.delete(k); ks.push(k); vs.push(UNSEEN); } continue; }
      let key;
      if (v === null || typeof v !== 'object') key = v;
      else { const r = this.ref.get(v); key = r !== undefined ? r.s : k === 'path' && v.length > 8 ? '@' + idOf(v) : '#' + hash(v, 0, 0, this); }   // (a way is never changed in place, only replaced)
      if (byName) {
        const had = byName.has(k) ? byName.get(k) : UNSEEN;
        byName.delete(k);
        ks.push(k); vs.push(key);
        if (had !== UNSEEN && had === key) continue;
      } else {
        if (vs[at] !== UNSEEN && vs[at] === key) continue;
        vs[at] = key;
      }
      const e = this.enc(v, 0);
      if (e === NOPE) continue;
      (ch || (ch = {}))[k] = e;
    }
    // a field that went (`delete u.taken`): sent as { $X: 1 }, so the mirror drops it too
    // (28.11.2026: before, a taken city stayed grey on the screen for good)
    if (!byName && i < ks.length) {
      for (let j = i; j < ks.length; j++) if (vs[j] !== SKIPPED && vs[j] !== UNSEEN) (ch || (ch = {}))[ks[j]] = GONE;
      ks.length = i; vs.length = i;
    }
    if (byName) for (const [k, had] of byName) if (had !== SKIPPED && had !== UNSEEN) (ch || (ch = {}))[k] = GONE;
    return ch;
  };
  // An id list: sent when it changed.
  Out.prototype.list = function (name, arr, idf) {
    let h = arr.length;
    for (let i = 0; i < arr.length; i++) h = mix(h, typeof idf(arr[i]) === 'number' ? idf(arr[i]) : idOf(arr[i]));
    if (this.lists[name] === h) return undefined;
    this.lists[name] = h;
    return arr.map(idf);
  };
  // the posture of a realm: every cell with its numbers for the person at this device (a link
  // to another cell goes as that cell's id), for the others only what the shading and the
  // tooltips need (cell, tiles in it, troops in it), every SLOW ticks
  Out.prototype.post = function (p, mine) {
    const post = p.post, T = this.g.ticks;
    if (!post) return undefined;
    if (!mine && !this.first && (T + p.id) % SLOW !== 0) return undefined;
    let h = num(num(post.cells.size, post.H), post.edits);
    if (mine) for (const c of post.cells.values()) for (const k in c) { const v = c[k]; if (typeof v === 'number' || typeof v === 'boolean') h = hash(v, h, 0, null); }
    else for (const c of post.cells.values()) h = num(num(num(h, c.id), c.n), c.u);
    const pv = this.memo(p).x;
    if (pv.get('post') === h) return undefined;
    pv.set('post', h);
    if (mine) {
      const cells = [];
      for (const c of post.cells.values()) {
        const o = {};
        for (const k in c) { const v = c[k]; o[k] = v && typeof v === 'object' ? (v.id !== undefined ? v.id : null) : v; }
        cells.push(o);
      }
      return { $P: 2, H: post.H, edits: post.edits, autoAt: post.autoAt, cells: cells };
    }
    const n = post.cells.size, id = new Int32Array(n), cn = new Float64Array(n), cu = new Float64Array(n);
    let i = 0;
    for (const c of post.cells.values()) { id[i] = c.id; cn[i] = c.n; cu[i] = c.u; i++; }
    return { $P: 1, H: post.H, edits: post.edits, id: id, n: cn, u: cu };
  };
  // A level: its definition is the same code on both sides and goes as its number; of its
  // helper Q only the plain numbers go (the page makes its own Q with the same functions).
  Out.prototype.level = function () {
    const lv = this.g.lv;
    if (!lv) return undefined;
    const q = {}, o = {};
    for (const k in lv.Q) { const v = lv.Q[k]; if (v === null || typeof v !== 'object' && typeof v !== 'function') q[k] = v; }
    for (const k in lv) if (k !== 'def' && k !== 'Q') o[k] = lv[k];
    const h = '#' + hash(o, hash(q, 0, 0, this), 0, this), pv = this.memo(this.g).x;
    if (pv.get('lv') === h) return undefined;
    pv.set('lv', h);
    const e = this.enc(o, 0);
    e.def = lv.def.n; e.Q = q;
    return e;
  };
  // Plan 5, step 1.6 (only with game.zell): the changed tiles (flag 2) of a cell whose land tiles all
  // have one owner and no fallout leave the list (flag 0) and go as the cell with its owner instead.
  Out.prototype.cellTiles = function (msg, xfer) {
    const g = this.g, map = g.map, W = g.W, H = map.H, C = G.CELL, cw = Math.ceil(W / C), n = g.dirtyN, d = g.dirty, fl = g.dirtyFlag;
    const own = g.owner, fo = g.fallout, land = map.land;
    if (!this.cSeen || this.cSeen.length !== cw * Math.ceil(H / C)) { this.cSeen = new Uint32Array(cw * Math.ceil(H / C)); this.cStamp = 0; this.cList = new Int32Array(64); }
    const seen = this.cSeen, st = ++this.cStamp;
    let list = this.cList, nl = 0;
    for (let i = 0; i < n; i++) {
      const k = d[i];
      if (fl.get(k) !== 2) continue;
      const c = ((k / W | 0) / C | 0) * cw + ((k % W) / C | 0);
      if (seen[c] === st) continue;
      seen[c] = st;
      if (nl === list.length) { const l2 = new Int32Array(nl * 2); l2.set(list); list = this.cList = l2; }
      list[nl++] = c;
    }
    const cc = new Int32Array(nl), co = new Uint16Array(nl);
    let m = 0;
    for (let i = 0; i < nl; i++) {
      const c = list[i], x0 = (c % cw) * C, y0 = ((c / cw) | 0) * C, x1 = Math.min(W, x0 + C), y1 = Math.min(H, y0 + C);
      let o = -1, ok = true;
      for (let y = y0; y < y1 && ok; y++) for (let x = x0; x < x1; x++) {
        const t = y * W + x;
        if (!land[t]) continue;
        if (fo[t] || (o >= 0 && own[t] !== o)) { ok = false; break; }
        o = own[t];
      }
      if (!ok || o < 0) continue;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const t = y * W + x; if (fl.get(t) === 2) fl.set(t, 0); }
      cc[m] = c; co[m] = o; m++;
    }
    if (!m) return;
    msg.cells = { c: m < nl ? cc.slice(0, m) : cc, owner: m < nl ? co.slice(0, m) : co };
    xfer.push(msg.cells.c.buffer, msg.cells.owner.buffer);
  };
  // Everything that changed since the last call, as one message, and the buffers to hand over.
  Out.prototype.step = function () {
    const g = this.g, T = this.tables(), msg = { ticks: g.ticks }, xfer = [];
    // tiles
    if (this.first) {
      msg.tiles = { all: true, owner: g.owner.slice(), fallout: g.fallout.slice() };
      xfer.push(msg.tiles.owner.buffer, msg.tiles.fallout.buffer);
      for (let i = 0; i < g.dirtyN; i++) g.dirtyFlag.set(g.dirty[i], 0);
      g.dirtyN = 0;
    } else if (g.dirtyN) {
      // Only the tiles whose owner or fallout changed (flag 2, see markDirty) go with their
      // numbers; the page paints them and their four neighbours again itself, as fixAround marks
      // them here (flag 1, not sent). Tiles only to paint (flag 3: the ground a defence post
      // covers) go as a list `r`. Fallout goes only when one of the tiles has some.
      // 27.11.2026: before, every marked tile went with both numbers, four times as many.
      const n = g.dirtyN, d = g.dirty, fl = g.dirtyFlag, own = g.owner, fo = g.fallout;
      // plan 5, step 1.6: with cells (game.zell) a cell whose land all has one owner and no fallout goes as
      // cell and owner (`c`, `co`); the page sets its land tiles itself. Only the rest goes tile by tile.
      if (g.zell) this.cellTiles(msg, xfer);
      let nc = 0, nr = 0, anyF = false;
      for (let i = 0; i < n; i++) { const k = d[i], f = fl.get(k); if (f === 2) { nc++; if (fo[k]) anyF = true; } else if (f === 3) nr++; }
      const t = new Int32Array(nc), o = new Uint16Array(nc), f = anyF ? new Uint8Array(nc) : null, r = nr ? new Int32Array(nr) : null;
      let ic = 0, ir = 0;
      for (let i = 0; i < n; i++) {
        const k = d[i], v = fl.get(k);
        fl.set(k, 0);
        if (v === 2) { t[ic] = k; o[ic] = own[k]; if (f) f[ic] = fo[k]; ic++; }
        else if (v === 3) r[ir++] = k;
      }
      g.dirtyN = 0;
      msg.tiles = { t: t, owner: o };
      xfer.push(t.buffer, o.buffer);
      if (f) { msg.tiles.fallout = f; xfer.push(f.buffer); }
      if (r) { msg.tiles.r = r; xfer.push(r.buffer); }
    }
    if (this.first) msg.opts = this.enc(g.opts, 0);
    msg.game = this.diff(g, SKIP_GAME);
    const lv = this.level();
    if (lv !== undefined) msg.lv = lv;
    // players
    const me = g.human, pl = [], all = this.first || this.full, LAST = G.UT.CLOAK, turn = ++this.turn;   // (counted by messages: at 4× one comes every few ticks)
    this.full = false;
    for (let i = 1; i < g.players.length; i++) {
      const mine = g.players[i] === me, p = g.players[i];
      if (!all && !mine && this.prev.has(p) && (this.dead.has(i) || (p.alive && (turn + i) % REALM))) continue;
      if (p.alive) this.dead.delete(i); else if (!mine && g.phase === 'play') this.dead.add(i);
      const ch = this.diff(p, mine ? SKIP_PLAYER : SKIP_OTHER);
      let c = ch;
      const post = this.post(p, mine);
      if (post !== undefined) (c || (c = {})).post = post;
      if (mine) {
        const pv = this.memo(p).x, key = '#' + hash(p.border, 0, 0, this);
        if (pv.get('border') !== key) { pv.set('border', key); (c || (c = {})).border = Int32Array.from(p.border); }
      }
      if (c) pl.push(i, c);
    }
    msg.np = g.players.length;
    if (pl.length) msg.players = pl;
    // units, attacks, rails
    const ud = [];
    for (const u of T.units) { if (!all && u.type <= LAST && u.owner !== me && (turn + u.id) % CALM && this.prev.has(u) && !(g.ticks - u.hitT < 10)) continue;   // (just hit: together with its blast)
      const c = this.diff(u, SKIP_UNIT); if (c) ud.push(u.id, c); }
    if (ud.length) msg.units = ud;
    const ad = [];
    for (const a of T.attacks) {   // all of them on or by the person at this device, with their front
      let c = this.diff(a, SKIP_ATTACK);
      const pv = this.memo(a).x, key = '#' + hash(a.front, 0, 0, this);
      if (pv.get('front') !== key) { pv.set('front', key); (c || (c = {})).front = { $S: Array.from(a.front) }; }
      if (c) ad.push(a.id, c);
    }
    if (ad.length) msg.attacks = ad;
    const ed = [];
    for (let i = 0; i < T.edges.length; i++) { const e = T.edges[i]; if (!all && (turn + i) % CALM && this.prev.has(e)) continue; const c = this.diff(e, SKIP_EDGE); if (c) ed.push(e.key, c); }
    if (ed.length) msg.edges = ed;
    const id = function (o) { return o.id; };
    const lu = this.list('units', g.units, id), ln = this.list('nukes', g.nukes, id), la = this.list('attacks', T.attacks, id);
    const lr = this.list('rails', g.rails, function (e) { return e.key; });
    if (lu) msg.unitList = lu;
    if (ln) msg.nukeList = ln;
    if (la) msg.attackList = la;
    if (lr) msg.railList = lr;
    // the objects that are gone: their memory of what was sent goes too
    if (g.ticks % 50 === 0) for (const o of this.prev.keys()) if (!this.ref.has(o)) this.prev.delete(o);
    // queues
    if (g.events.length) { msg.events = this.enc(g.events, 0); g.events.length = 0; }
    if (g.fx.length) { msg.fx = this.enc(g.fx, 0); g.fx.length = 0; }
    this.first = false;
    return { msg: msg, xfer: xfer };
  };

  // ---------- the page's side: the mirror ----------
  // A game object without a simulation: the same prototype, so every question the controls ask
  // (buildCheck, cost, structNear ...) is answered as before, from the state of the last tick.
  function In(map) {
    const N = map.N, m = this.m = Object.create(G.Game.prototype);
    m.map = map; m.W = map.W; m.H = map.H; m.N = N; m.S = map.S;
    m.owner = new Uint16Array(N); m.fallout = new Uint8Array(N);
    // the tiles to paint again: a list that grows when needed (one for every tile of the map
    // would be 65 MB on the Earth, a tick changes some ten thousand)
    m.dirty = new Int32Array(1 << 16); m.dirtyN = 0; m.dirtyFlag = new G.Flags2(N);
    m.markDirty = function (t) {
      if (this.dirtyFlag.get(t)) return;
      this.dirtyFlag.set(t, 1);
      if (this.dirtyN === this.dirty.length) { const d = new Int32Array(Math.min(N, this.dirty.length * 2)); d.set(this.dirty); this.dirty = d; }
      this.dirty[this.dirtyN++] = t;
    };
    m.players = [null]; m.units = []; m.nukes = []; m.attacks = []; m.rails = []; m.events = []; m.fx = [];
    m.mirror = true;
    // working memory of the few questions that search (boatPlan, portSite): the marks made on
    // first use, the queue small and grown by qFor
    let stamp = null;
    Object.defineProperty(m, 'stamp', { get: function () { return stamp || (stamp = new Uint8Array(N)); }, configurable: true });
    m.q = new Int32Array(1024);
    m.sid = 0;
    this.byU = new Map(); this.byA = new Map(); this.byE = new Map();
    this.came = new WeakMap();   // object in the mirror -> the fields the worker gave it (note)
    this.Q = null;
  }
  In.prototype.player = function (i) {
    const m = this.m;
    while (m.players.length <= i) {
      const p = { id: m.players.length, out: [], inc: [] };
      borderOnAsk(m, p);
      m.players.push(p);
    }
    return m.players[i];
  };
  // the border of a realm that is not the own one, worked out from the tiles when asked
  function borderOnAsk(m, p) {
    let at = -1, set = null;
    Object.defineProperty(p, 'border', {
      configurable: true, enumerable: false,
      get: function () {
        if (set && at === m.ticks) return set;
        at = m.ticks; set = new Set();
        if (p.x1 < p.x0) return set;
        const W = m.W, H = m.H, own = m.owner, id = p.id;
        for (let y = p.y0; y <= p.y1; y++) for (let x = p.x0; x <= p.x1; x++) {
          const t = y * W + x;
          if (own[t] !== id) continue;
          if ((x > 0 && own[t - 1] !== id) || (x < W - 1 && own[t + 1] !== id) || (y > 0 && own[t - W] !== id) || (y < H - 1 && own[t + W] !== id)) set.add(t);
        }
        return set;
      },
      set: function (v) { Object.defineProperty(p, 'border', { value: v, writable: true, configurable: true, enumerable: false }); }
    });
  }
  In.prototype.get = function (kind, i) {
    let map;
    if (kind === 'u') map = this.byU; else if (kind === 'a') map = this.byA; else if (kind === 'e') map = this.byE;
    else if (kind === 'p') return this.player(i);
    else return this.m;
    let o = map.get(i);
    if (!o) { o = {}; map.set(i, o); }
    return o;
  };
  In.prototype.dec = function (v) {
    if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v)) return v;
    if (Array.isArray(v)) { const o = new Array(v.length); for (let i = 0; i < v.length; i++) o[i] = this.dec(v[i]); return o; }
    if (v.$r !== undefined) return this.get(v.$r, v.i);
    if (v.$M) { const o = new Map(), a = v.$M; for (let i = 0; i < a.length; i += 2) o.set(this.dec(a[i]), this.dec(a[i + 1])); return o; }
    if (v.$S) { const o = new Set(), a = v.$S; for (let i = 0; i < a.length; i++) o.add(this.dec(a[i])); return o; }
    const o = {};
    for (const k in v) o[k] = this.dec(v[k]);
    return o;
  };
  // fields into an object that stays the same object (the drawing keeps its notes on it)
  In.prototype.patch = function (o, ch) {
    for (const k in ch) {
      const v = ch[k], cur = o[k];
      if (v && v.$X) { delete o[k]; continue; }   // the field went in the worker
      if (v && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v) && v.$r === undefined && !v.$M && !v.$S &&
        cur && typeof cur === 'object' && Object.getPrototypeOf(cur) === Object.prototype) {
        if (this.m.eco) this.drop(cur, v);
        this.patch(cur, v);
        this.note(cur, v);
      } else {
        const n = o[k] = this.dec(v);
        this.note(n, v);
      }
    }
  };
  // «Rework», 28.12.2026: an object inside a field crosses over whole, so what is missing in it went in
  // the worker (peace: `delete p.war[q]`). Before, it stayed: at peace the page still said «Krieg» and
  // locked the trade. Only what came from the worker goes, not what the drawing wrote there itself.
  const plain = function (v) { return !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype; };
  In.prototype.note = function (o, v) {
    if (!plain(o) || !plain(v) || v.$r !== undefined || v.$M || v.$S) return;
    this.came.set(o, Object.keys(v));
    for (const k in v) if (plain(v[k])) this.note(o[k], v[k]);
  };
  In.prototype.drop = function (o, v) {
    const had = this.came.get(o);
    if (had) for (const k of had) if (!(k in v)) delete o[k];
  };
  In.prototype.post = function (p, v) {
    if (v.$P === 2) {
      const cells = new Map();
      for (const c of v.cells) cells.set(c.id, c);
      p.post = { cells: cells, H: v.H, edits: v.edits, autoAt: v.autoAt };
      return;
    }
    const cells = new Map(), n = v.id.length;
    for (let i = 0; i < n; i++) cells.set(v.id[i], { id: v.id[i], n: v.n[i], u: v.u[i], m: 1 });
    p.post = { cells: cells, H: v.H, edits: v.edits, autoAt: 0 };
  };
  In.prototype.apply = function (msg) {
    const m = this.m;
    m.ticks = msg.ticks;
    if (msg.opts) m.opts = this.dec(msg.opts);
    const tl = msg.tiles;
    if (tl && tl.all) { m.owner.set(tl.owner); m.fallout.set(tl.fallout); }
    else if (tl) {
      // the changed tiles, then each with its four neighbours to paint (as fixAround in the
      // worker), then the tiles only to paint
      const t = tl.t, o = tl.owner, f = tl.fallout, own = m.owner, fo = m.fallout, W = m.W, N = m.N;
      for (let i = 0; i < t.length; i++) { const k = t[i]; own[k] = o[i]; fo[k] = f ? f[i] : 0; }
      for (let i = 0; i < t.length; i++) {
        const k = t[i], x = k % W;
        m.markDirty(k);
        if (x > 0) m.markDirty(k - 1);
        if (x < W - 1) m.markDirty(k + 1);
        if (k >= W) m.markDirty(k - W);
        if (k + W < N) m.markDirty(k + W);
      }
      if (tl.r) { const r = tl.r; for (let i = 0; i < r.length; i++) m.markDirty(r[i]); }
    }
    // plan 5, step 1.6: whole cells, their land to the owner, the cell and the tiles round it to paint
    if (msg.cells) {
      const c = msg.cells.c, o = msg.cells.owner, own = m.owner, fo = m.fallout, land = m.map.land, W = m.W, H = m.H, C = G.CELL, cw = Math.ceil(W / C);
      for (let i = 0; i < c.length; i++) {
        const x0 = (c[i] % cw) * C, y0 = ((c[i] / cw) | 0) * C, x1 = Math.min(W, x0 + C), y1 = Math.min(H, y0 + C), v = o[i];
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const t = y * W + x; if (land[t]) { own[t] = v; fo[t] = 0; } }
        for (let y = Math.max(0, y0 - 1); y < Math.min(H, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x < Math.min(W, x1 + 1); x++) m.markDirty(y * W + x);
      }
    }
    for (let i = m.players.length; i < msg.np; i++) this.player(i);
    const discs = [], posts = [];
    if (msg.players) {
      const a = msg.players;
      for (let i = 0; i < a.length; i += 2) {
        const p = this.player(a[i]), ch = a[i + 1];
        if (ch.post !== undefined) { this.post(p, ch.post); delete ch.post; }
        if (ch.border !== undefined) { p.border = new Set(ch.border); delete ch.border; }
        // «Rework»: the posts of another realm come a few messages after the ground round them was marked
        // (REALM above), so its border was painted without them and stayed so; paint both discs again below
        if (ch.dposts && m.eco) for (const u of p.dposts || []) discs.push(u.tile);
        this.patch(p, ch);
        if (ch.dposts && m.eco) posts.push(p);
      }
    }
    let unitsChanged = false;
    if (msg.units) { const a = msg.units; unitsChanged = true; for (let i = 0; i < a.length; i += 2) this.patch(this.get('u', a[i]), a[i + 1]); }
    if (msg.attacks) { const a = msg.attacks; for (let i = 0; i < a.length; i += 2) { const o = this.get('a', a[i]); if (!o.front) o.front = new Set(); this.patch(o, a[i + 1]); } }
    if (msg.edges) { const a = msg.edges; for (let i = 0; i < a.length; i += 2) this.patch(this.get('e', a[i]), a[i + 1]); }
    const keep = function (map, list) { const s = new Set(list); for (const k of map.keys()) if (!s.has(k)) map.delete(k); };
    if (msg.unitList) {
      unitsChanged = true;
      m.units = msg.unitList.map((i) => this.get('u', i));
      if (msg.nukeList) m.nukes = msg.nukeList.map((i) => this.get('u', i));
      const all = msg.unitList.slice();
      for (const u of m.nukes) all.push(u.id);
      for (let i = 1; i < m.players.length; i++) for (const u of m.players[i].units || []) all.push(u.id);
      keep(this.byU, all);
    } else if (msg.nukeList) m.nukes = msg.nukeList.map((i) => this.get('u', i));
    if (msg.attackList) {
      m.attacks = msg.attackList.map((i) => this.get('a', i));
      const all = msg.attackList.slice();
      for (let i = 1; i < m.players.length; i++) { const p = m.players[i]; for (const a of p.out || []) all.push(a.id); for (const a of p.inc || []) all.push(a.id); }
      keep(this.byA, all);
    }
    if (msg.railList) { m.rails = msg.railList.map((k) => this.get('e', k)); keep(this.byE, msg.railList); }
    if (msg.game) this.patch(m, msg.game);
    if (msg.lv) {
      const q = msg.lv.Q, n = msg.lv.def;
      delete msg.lv.Q; delete msg.lv.def;
      if (!m.lv) m.lv = {};
      this.patch(m.lv, msg.lv);
      m.lv.def = G.levelDef(n);
      if (!this.Q) this.Q = m.levelQ();
      Object.assign(this.Q, q);
      m.lv.Q = this.Q;
    }
    for (const p of posts) for (const u of p.dposts) discs.push(u.tile);
    for (const t of discs) if (t !== undefined) m.dirtyDisc(t);
    if (msg.events) for (const e of this.dec(msg.events)) m.events.push(e);
    if (msg.fx) for (const f of this.dec(msg.fx)) m.fx.push(f);
  };

  // ---------- the map: built on the page (it needs the browser to read the pictures), copied over ----------
  // `worker`: for the simulation, without what only the picture needs
  G.mapPack = function (map, worker) {
    const o = {};
    if (G.attachSites && !map.sites) G.attachSites(map, null, null);   // «Rework»: the page and the worker know the same areas
    for (const k in map) {
      const v = map[k];
      if (typeof v === 'function' || k === 'sea') continue;
      if (worker && k === 'snow') continue;   // only the picture reads it (16 MB on the Earth)
      if (v && typeof v === 'object' && !ArrayBuffer.isView(v) && !Array.isArray(v)) {
        const pr = Object.getPrototypeOf(v);
        if (pr !== Object.prototype && pr !== null && !(v instanceof Map) && !(v instanceof Set)) continue;
      }
      o[k] = v;
    }
    return o;
  };
  G.mapUnpack = function (o) { return G.addClimate(o, o.rowLat); };

  G.SyncIn = In; G.SyncOut = Out;

  // ---------- the worker ----------
  // Messages from the page, carried out in the order they come:
  //   init  { map, opts, people }      a new game; answers 'ready' with everything
  //   step  { ticks: [orders, ...] }   one tick per entry, its orders [[player id, order], ...]
  //                                    first; answers 'state' with the changes, what each order
  //                                    of this device answered (acks) and the checksums
  //   exec  { id, c, seq }             one order at once (playing alone, also while paused);
  //                                    answers 'ack' with its answer and the changes
  //   dump  {}                         for the tests: the whole game as the mirror should have it
  G.simWorker = function (scope) {
    let game = null, out = null, me = -1;
    const send = function (k, extra) {
      const r = out.step(), msg = r.msg;
      msg.k = k;
      if (extra) for (const x in extra) msg[x] = extra[x];
      scope.postMessage(msg, r.xfer);
    };
    scope.onmessage = function (ev) {
      const d = ev.data;
      try {
        if (d.k === 'init') {
          const map = G.mapUnpack(d.map);
          game = new G.Game(map, d.opts);
          game.setup(d.people);
          out = new Out(game);
          me = game.human ? game.human.id : -1;
          send('ready');
        } else if (d.k === 'step') {
          const acks = [], sums = [];
          for (const list of d.ticks) {
            for (const o of list) { const why = game.exec(o[0], o[1]); if (o[0] === me) acks.push(o[2] === undefined ? -1 : o[2], why || ''); }
            game.tick();
            if (d.sum && game.ticks % 100 === 0) sums.push(game.ticks, game.checksum());
          }
          send('state', { acks: acks, sums: sums, n: d.ticks.length });
        } else if (d.k === 'exec') {
          const why = game.exec(d.id, d.c);
          send('ack', { acks: [d.seq, why || ''] });
        } else if (d.k === 'dump') {
          out.full = true; send('ack', { acks: [] });   // (the mirror whole first: some things cross over less often, CALM)
          scope.postMessage({ k: 'dump', dump: G.syncDump(game) });
        }
      } catch (e) {
        scope.postMessage({ k: 'error', message: String(e && e.stack || e) });
      }
    };
  };
  // A comparable picture of a game (worker or mirror) for the tests: what crosses over.
  G.syncDump = function (g) {
    const o = new Out(g);
    o.tables();
    const pick = function (x, skip) { const r = {}; for (const k in x) if (!skip.has(k) && o.enc(x[k], 0) !== NOPE) r[k] = '#' + hash(x[k], 0, 0, o); return r; };
    const ps = [];
    for (let i = 1; i < g.players.length; i++) ps.push(pick(g.players[i], g.players[i] === g.human ? SKIP_PLAYER : SKIP_OTHER));
    const me = g.human, atk = me ? me.out.concat(me.inc.filter(function (a) { return me.out.indexOf(a) < 0; })) : [];
    let own = 0;
    for (let i = 0; i < g.N; i++) own = mix(own, g.owner[i] * 256 + g.fallout[i]);
    return {
      ticks: g.ticks, owner: own, game: pick(g, new Set(Array.from(SKIP_GAME).concat(['mirror']))), players: ps,
      units: g.units.map(function (u) { return pick(u, SKIP_UNIT); }), attacks: atk.map(function (a) { return pick(a, SKIP_ATTACK); }),
      rails: g.rails.map(function (e) { return pick(e, SKIP_EDGE); })
    };
  };
  if (typeof WorkerGlobalScope !== 'undefined' && typeof self !== 'undefined' && self instanceof WorkerGlobalScope) G.simWorker(self);
})(globalThis.G = globalThis.G || {});
