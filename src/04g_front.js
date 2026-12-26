(function (G) {
  'use strict';
  // «Rework», plan 8 step 3: the war on land (26.12.2026, doku/welt.md, «Der Krieg an Land»). Only with game.eco.
  // It is slow where somebody defends, and nowhere else:
  //   trenches  drawn by hand (p.gr), a limited number, dug in 20 s; with artillery (research) guns stand in them.
  //             Bombs, A-10s and artillery wear them down, whoever takes the ground levels them
  //   towns     the higher, the longer the fight for its streets; a bombed town falls faster
  //   the rest  open land: quicker than before, and fewer die on both sides. No digging in by itself, no density
  //   shape     a wedge or a section is the normal attack; the whole front costs dear unless nearly all go along
  //   A-10      circle over the own attacks (p.cas): trenches hold less; flak and guns bring them down
  //   record    p.wst: losses, gold and land of every war of a person, for the window «Krieg»
  //   warning   a nation gathers its troops before it strikes (p.gath); border scouts, radar or a spy see it
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, within = G.within;
  const F_ = G.FRONT = {
    cell: 4, ticks: 200, price: 12000, more: 40, room: 30, city: 0.8, back: 120,   // tiles of a side, digging, price (+100 % every `more`), how many, tiles behind the front
    loss: 1.6, time: 4.6, near: 0.75,        // a finished trench: losses x (1 + loss), time x (1 + time); the cells beside it
    wire: 0.15, guns: 0.15, how: 0.25,       // research: barbed wire, guns in the trenches, howitzers against them
    heal: 0.04, bomb: 0.9,     // strength back every 10 s; a bomb takes so much
    town: [4, 0.25, 14], tLoss: [0.012, 0.7], tTime: [0.045, 2.6],   // reach by level, losses and time per level, at most
    open: [1.35, 0.72], die: 0.3, wedge: 0.8, mom: [0.6, 1.3],   // open land (whole front and rolling up, a wedge on its way); how many die; «Bewegungskrieg»; how fast a wedge tires
    all: 0.55, wide: [0.9, 0.7],             // the whole front: with that share of the army no penalty, else up to (losses, time)
    cas: [8000, 0.45, 0.12], gather: [250, 200], calm: 2400
  };
  const lv = function (g, p, id) { return p ? g.lineLv(p, id) : 0; };
  // ---------- trenches ----------
  // p.gr: [cell, tick it was begun, strength 0 to 1, …]; never changed in place, so the page and the look-up see a new one
  const gridW = function (g) { return Math.ceil(g.W / F_.cell); };
  Game.prototype.trenchCell = function (t) { const x = t % this.W, C = F_.cell; return Math.floor((t - x) / this.W / C) * gridW(this) + Math.floor(x / C); };
  // the tile in the middle of a trench cell
  Game.prototype.trenchTile = function (c) { const w = gridW(this), C = F_.cell, x = Math.min(this.W - 1, (c % w) * C + 2), y = Math.min(this.H - 1, Math.floor(c / w) * C + 2); return y * this.W + x; };
  Game.prototype.trenchRoom = function (p) { return Math.floor((F_.room + F_.city * p.cityLv) * (lv(this, p, 'ldokb') ? 1.5 : 1)); };
  Game.prototype.trenchCost = function (p, n) {   // n more
    const k = lv(this, p, 'ldokb') ? 0.5 : 1, have = p.gr ? p.gr.length / 3 : 0; let s = 0;
    for (let i = 0; i < n; i++) s += F_.price * (1 + (have + i) / F_.more) * k;
    return Math.round(s);
  };
  const LOOK = new WeakMap();
  const look = function (p) { let m = LOOK.get(p.gr); if (!m) { m = new Map(); for (let i = 0; i < p.gr.length; i += 3) m.set(p.gr[i], i); LOOK.set(p.gr, m); } return m; };
  const ready = function (g, a, i) { return within((g.ticks - a[i + 1]) / F_.ticks, 0, 1) * a[i + 2]; };
  Game.prototype.trenchHas = function (p, c) { return !!(p.gr && p.gr.length && look(p).has(c)); };
  // how strong the trench is that covers this tile, 0 to 1
  Game.prototype.trenchAt = function (p, t) {
    if (!p.gr || !p.gr.length) return 0;
    const m = look(p), w = gridW(this), c = this.trenchCell(t); let i = m.get(c), s = i === undefined ? 0 : ready(this, p.gr, i);
    if (s < F_.near) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) { i = m.get(c + dy * w + dx); if (i !== undefined) s = Math.max(s, F_.near * ready(this, p.gr, i)); }
    return s;
  };
  // Order gr: dig at these cells, or fill them in (x)
  Game.prototype.trench = function (p, cells, off) {
    if (!Array.isArray(cells) || !cells.length || cells.length > 400) return 'Nicht möglich';
    if (off) { if (!p.gr) return ''; const cut = new Set(cells), out = []; for (let i = 0; i < p.gr.length; i += 3) if (!cut.has(p.gr[i])) out.push(p.gr[i], p.gr[i + 1], p.gr[i + 2]); p.gr = out; return ''; }
    const out = (p.gr || []).slice(), have = new Set(), room = this.trenchRoom(p), max = gridW(this) * Math.ceil(this.H / F_.cell); let n = 0, why = '';
    for (let i = 0; i < out.length; i += 3) have.add(out[i]);
    for (const e of cells) {
      const c = Math.floor(+e); if (!(c >= 0 && c < max) || have.has(c)) continue;
      if (this.owner[this.trenchTile(c)] !== p.id) { why = why || 'Gräben gehen nur auf eigenem Land'; continue; }
      if (out.length / 3 >= room) { why = 'Mehr Gräben gehen nicht: Städte ausbauen oder alte zuschütten'; break; }
      const cost = Math.round(F_.price * (1 + out.length / 3 / F_.more) * (lv(this, p, 'ldokb') ? 0.5 : 1));
      if (!(p.type === PT.HUMAN && this.opts.infiniteGold)) { if (p.gold < cost) { why = 'Zu wenig Gold'; break; } this.spend(p, 'arms', cost); }
      have.add(c); out.push(c, this.ticks, 1); n++;
    }
    if (n) p.gr = out;
    return n ? '' : why || 'Dort ist schon ein Graben';
  };
  // A line one cell behind the border to q, towns first: for nations and for the button «Grenze sichern»
  Game.prototype.trenchLine = function (p, q, max) {
    const own = this.owner, W = this.W, H = this.H, w = gridW(this), edge = new Set();
    for (const t of p.border) { const x = t % W; if ((x > 0 && own[t - 1] === q.id) || (x < W - 1 && own[t + 1] === q.id) || (t >= W && own[t - W] === q.id) || (t < W * (H - 1) && own[t + W] === q.id)) edge.add(this.trenchCell(t)); }
    const ring = new Set();
    for (const c of edge) for (const d of [1, -1, w, -w]) { const n = c + d; if (n >= 0 && !edge.has(n) && !ring.has(n) && !this.trenchHas(p, n) && own[this.trenchTile(n)] === p.id) ring.add(n); }
    if (ring.size <= max) return Array.from(ring);
    const towns = p.units.filter(function (u) { return u.type === UT.CITY; }), C = F_.cell, l = [];
    for (const c of ring) { const x = (c % w) * C, y = Math.floor(c / w) * C; let b = 1e12; for (const u of towns) b = Math.min(b, ((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y)) / (1 + u.level)); l.push([b, c]); }
    l.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return l.slice(0, max).map(function (e) { return e[1]; });
  };
  // Something hit the ground at (x, y): the trenches within r tiles lose `hit` of their strength
  Game.prototype.trenchHit = function (x, y, r, hit) {
    const w = gridW(this), C = F_.cell, ps = this.players;
    for (let i = 1; i < ps.length; i++) {
      const p = ps[i], a = p.gr; if (!p.alive || !a || !a.length) continue;
      let out = null;
      for (let k = 0; k < a.length; k += 3) { const dx = (a[k] % w) * C + 2 - x, dy = Math.floor(a[k] / w) * C + 2 - y; if (dx * dx + dy * dy <= r * r) { if (!out) out = a.slice(); out[k + 2] = Math.max(0.05, Math.round((a[k + 2] - hit) * 100) / 100); } }
      if (out) p.gr = out;
    }
  };
  const boom0 = Game.prototype.detonate;
  Game.prototype.detonate = function (u) {
    if (this.eco) this.trenchHit(u.dx, u.dy, Math.max(G.blastR(this.R, u.type)[1], F_.cell), F_.bomb);
    return boom0.call(this, u);
  };
  // every second: trenches on lost ground are gone, damaged ones are mended
  Game.prototype.trenchTick = function () {
    const ps = this.players, T = this.ticks;
    for (let i = 1; i < ps.length; i++) {
      const p = ps[i], a = p.gr; if (!a || !a.length) continue;
      if (!p.alive) { p.gr = []; continue; }
      const heal = (T + i * 10) % 100 < 10; let lost = false, hurt = false;
      for (let k = 0; k < a.length; k += 3) { if (this.owner[this.trenchTile(a[k])] !== p.id) lost = true; else if (heal && a[k + 2] < 1) hurt = true; }
      if (!lost && !hurt) continue;
      const out = [];
      for (let k = 0; k < a.length; k += 3) if (this.owner[this.trenchTile(a[k])] === p.id) out.push(a[k], a[k + 1], heal ? Math.min(1, Math.round((a[k + 2] + F_.heal) * 100) / 100) : a[k + 2]);
      p.gr = out;
    }
  };

  // ---------- what the ground does to an attack of a on t (tickAttack, thrustEstimate) ----------
  const E = { loss: 1, time: 1, trench: 0, town: 0 };
  Game.prototype.townR = function (level) { return within(F_.town[0] + F_.town[1] * level, 0, F_.town[2]) * Math.max(0.6, this.S || 1); };
  const towns = function (g, t) {   // t's towns, looked up once a second
    if (t.twT === g.ticks - g.ticks % 10 && t.tw) return t.tw;
    t.twT = g.ticks - g.ticks % 10; t.tw = [];
    for (const u of t.units) if (u.type === UT.CITY && u.built && u.level > 4) t.tw.push(u);
    return t.tw;
  };
  Game.prototype.groundFor = function (a, t, tile, at) {
    E.loss = 1; E.trench = E.town = 0; const k = t.type === PT.BOT ? 0.75 : F_.open[at && (at.goal < 0 || at.reached) ? 0 : 1]; E.time = k;
    if (t.type === PT.BOT) return E;
    let s = this.trenchAt(t, tile);
    if (s > 0) {
      const how = within(lv(this, a, 'artil') - 1, 0, 2), air = at && at.cas || 0, jets = 1 - G.WAFFEN.air[0] * this.airOver(a, tile % this.W, (tile / this.W) | 0), ka = at && at.ka || 0;
      s *= jets * (1 - F_.how * how) * (1 - F_.cas[1] * air) * (1 - 0.25 * ka) * (1 + F_.wire * Math.min(1, lv(this, t, 'wehr')));
      E.trench = s; E.loss += (F_.loss + F_.guns * Math.min(1, lv(this, t, 'artil'))) * s; E.time += k * F_.time * s;
    }
    const x = tile % this.W, y = (tile - x) / this.W;
    E.time *= 1 - G.WAFFEN.air[1] * this.airOver(a, x, y) + G.WAFFEN.air[2] * this.airOver(t, x, y);   // fighters over it (src/04f_waffen.js, f.post)
    for (const u of towns(this, t)) {
      const r = this.townR(u.level), dx = u.x - x, dy = u.y - y;
      if (dx * dx + dy * dy <= r * r) { E.town = u.level; E.loss += Math.min(F_.tLoss[1], F_.tLoss[0] * u.level); E.time += k * Math.min(F_.tTime[1], F_.tTime[0] * u.level); break; }
    }
    return E;
  };
  // the shape of an attack: the whole front costs dear, unless nearly the whole army goes along
  const mul0 = Game.prototype.warMul, M = { loss: 1, time: 1 };
  Game.prototype.warMul = function (a, t, narrow, prep, at) {
    if (!this.eco || !t) return mul0.call(this, a, t, narrow, prep);
    const o = mul0.call(this, a, t, true, prep); M.loss = o.loss; M.time = o.time;
    if (t.type === PT.BOT) return M;
    if (narrow) { if (lv(this, a, 'ldoka')) M.time *= F_.wedge; return M; }
    const r = 0.4 + 0.6 * this.langRamp(), q = r * within(1 - (at ? at.part === undefined ? 0.5 : at.part : 0.2) / F_.all, 0, 1);
    M.loss *= 1 + F_.wide[0] * q; M.time *= 1 + F_.wide[1] * q;
    return M;
  };
  // ---------- once a second for every attack on a realm: its share of the army, the A-10s over it ----------
  const front0 = Game.prototype.ecoFront;
  Game.prototype.ecoFront = function (at) {
    front0.call(this, at);
    const a = at.a, t = this.players[at.tid]; if (!t || !a.alive || !t.alive) return;
    let sum = 0; for (const o of a.out) if (o.active && o.tid) sum += o.troops;
    at.part = Math.round(100 * at.troops / Math.max(1, a.troops + sum)) / 100;
    { const c = at.goal >= 0 && !at.reached ? this.headOf(at) : this.anyFront(at); if (c >= 0) { at.cx = c % this.W; at.cy = (c / this.W) | 0; } }
    at.ka = Math.round(100 * within((at.tk || 0) * G.WELT.tankPer / Math.max(1, at.troops), 0, 1)) / 100;
    if (!(a.cas >= 1) || this.dry(a) || t.type === PT.BOT) { at.cas = 0; return; }
    at.cas = Math.round(100 * within(a.cas * at.troops / Math.max(1, sum) * F_.cas[0] / Math.max(1, at.troops), 0, 1)) / 100;
    // what stands below and shoots: one more flak or gun, more of them lost (guns are made for it)
    if (at.cx === undefined) return;
    const x = at.cx, y = at.cy; let flak = 0;
    for (const u of t.units) if (u.type === UT.SAM && u.built && (!u.cls || u.cls === 3)) { const r = this.samRange(u) * (u.cls ? 1.5 : 1); if ((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) <= r * r) flak += u.cls ? 2 : 1; }
    if (flak) {
      const share = at.troops / Math.max(1, sum), n = Math.min(a.cas * share, F_.cas[2] * flak * share * (lv(this, a, 'erdk') > 1 ? 0.5 : 1) / 10);
      at.cas = Math.round(100 * at.cas / (1 + 0.25 * flak)) / 100; a.cas = Math.max(0, a.cas - n); a.casOut = (a.casOut || 0) + n;
      if (a.casOut >= 1) { a.casOut -= 1; if (a === this.human) this.say('Eine A-10 ist über ' + t.name + ' abgeschossen worden', 'warn'); this.emit({ k: 'cas', x: x, y: y, p: a.id }); }
    }
  };
  // the tip of a wedge on its way
  Game.prototype.headOf = function (at) { const P = at.path; if (P) for (let i = P.length - 1; i >= 0; i--) if (this.owner[P[i]] === at.a.id) return P[i]; return this.anyFront(at); };
  Game.prototype.anyFront = function (at) { if (at.front) for (const t of at.front) return t; return -1; };

  // ---------- the record of a war ----------
  // p.wst[enemy] = { t: begun, at: last fight, lost, kill, gold, won, gone, h: [tick, lost, kill, land won, …] every 10 s }
  Game.prototype.warRec = function (p, q) {
    if (p.type !== PT.HUMAN || q.type === PT.BOT) return null;
    const m = p.wst || (p.wst = {}); let r = m[q.id];
    if (!r || this.ticks - r.at > F_.calm) r = m[q.id] = { t: this.ticks, at: this.ticks, lost: 0, kill: 0, gold: 0, won: 0, gone: 0, h: [] };
    r.at = this.ticks; return r;
  };
  const lost0 = Game.prototype.ecoLost;
  Game.prototype.ecoLost = function (t, a, n, dead, kill) {
    lost0.call(this, t, a, n);
    if (!(dead >= 0)) return;
    const ra = this.warRec(a, t), rt = this.warRec(t, a);
    if (ra) { ra.lost += dead; ra.kill += kill; ra.won += n; }
    if (rt) { rt.lost += kill; rt.kill += dead; rt.gone += n; }
  };
  Game.prototype.warTick = function () {
    for (const p of this.players) if (p && p.wst) for (const id in p.wst) { const r = p.wst[id]; if (this.ticks - r.at < 300) r.h = r.h.concat([this.ticks, Math.round(r.lost), Math.round(r.kill), r.won - r.gone]).slice(-480); }
  };
  const pay0 = Game.prototype.warPay;
  Game.prototype.warPay = function (at, a, t) {
    if (!this.eco) return pay0.call(this, at, a, t);
    const g0 = a.gold; pay0.call(this, at, a, t);
    if (a.type === PT.HUMAN) { const r = this.warRec(a, t); if (r) r.gold += Math.max(0, g0 - a.gold); }
  };

  // ---------- a nation gathers before it strikes ----------
  // p.gath = { q, at: when it strikes, x, y: where }. Who can see it: border scouts, a spy or a radar in reach.
  Game.prototype.gather = function (p, q) {
    let n = 0, sx = 0, sy = 0; const W = this.W, own = this.owner;
    for (const t of q.border) { const x = t % W; if (own[t - 1] === p.id || own[t + 1] === p.id || own[t - W] === p.id || own[t + W] === p.id) { n++; if (n === 1 || this.rng.chance(n)) { sx = x; sy = (t - x) / W; } } }
    if (!n) return false;
    p.gath = { q: q.id, at: this.ticks + F_.gather[0] + this.rng.int(0, F_.gather[1]), x: sx, y: sy, by: this.sees(q, p, sx, sy) ? 1 : 0 };
    if (q === this.human && p.gath.by) { this.say(p.name + ' sammelt Truppen an deiner Grenze', 'warn'); this.emit({ k: 'mass', p: q.id, q: p.id, x: sx, y: sy }); }
    return true;
  };
  Game.prototype.sees = function (p, q, x, y) {
    if (lv(this, p, 'spaeh') || (this.knows && this.knows(p, q))) return true;
    for (const u of p.units) if (u.type === UT.SAM && u.cls === 2 && u.built) { const r = this.radarRange(u); if ((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) <= r * r) return true; }
    return false;
  };

  const tick0 = Game.prototype.ecoTick;
  Game.prototype.ecoTick = function () {
    tick0.call(this);
    if (this.ticks % 10 === 3) this.trenchTick();
    if (this.ticks % 100 === 47) this.warTick();
  };
  const exec0 = Game.prototype.ecoExec;
  Game.prototype.ecoExec = function (p, c, q) {
    if (c.k === 'gr') return this.trench(p, c.c, !!c.x);
    if (c.k === 'grl') { const e = this.players[c.q | 0]; if (!e || e === p || !e.alive) return 'Nicht möglich'; const l = this.trenchLine(p, e, Math.max(0, this.trenchRoom(p) - (p.gr ? p.gr.length / 3 : 0))); return l.length ? this.trench(p, l) : 'Keine gemeinsame Grenze ohne Graben'; }
    return exec0.call(this, p, c, q);
  };
})(globalThis.G = globalThis.G || {});
