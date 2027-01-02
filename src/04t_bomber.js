// «Rework», plan 11 package 3 (1.1.2027): bombers over several goals, and who sees a plane (doku/welt.md, «Bomber und
// Ortung»). Only with game.eco.
//   goals    a normal bomber flies over up to A.goals[model] goals in one sortie and drops a part at each without stopping
//            (u.goals: those still to come, u.split: the part each gets). A stealth bomber has one goal and hits it in full
//   seen     a foreign plane is known only when something has found it: radar, air defence, a ship, an own jet or satellite.
//            Stealth shortens all of that. What is not found is not drawn and not announced (planeSeen)
//   radar ship  hunts from afar and is found itself only from near (shipFound)
//   over     air defence hits best what flies right over it, worst what only grazes its circle (nearOf, used in 04m_luft.js)
(function (G) {
  'use strict';
  const Math = G.M, Game = G.Game, UT = G.UT, within = G.within;
  const B = G.BOMBER = {
    goals: [3, 5, 4, 6], more: 0.3,      // most goals by model (B-47, B-52, B-1B, Tu-160); n goals get (1 + more x (n - 1)) / n each
    hide: 0.1, least: 0.06,              // a point of stealth takes off so much of the distance it is found at; never less than
    ship: 0.6,                           // a warship finds planes at so much of the distance it sees ships
    last: 30,                            // ticks round the drop in which people on the ground see it anyway
    find: [55, 30]                       // a radar ship is found by warships from so near, by buildings on the coast (tiles x S)
  };
  // ---------- several goals ----------
  Game.prototype.goalMax = function (type, mk) { return this.eco && type === UT.BOMBER ? B.goals[within((mk || 1) - 1, 0, 3)] : 1; };
  G.goalShare = function (n) { return n < 2 ? 1 : (1 + B.more * (n - 1)) / n; };
  // The way from field f over all goals (tiles), always on to the nearest: { list, dist }
  Game.prototype.goalWay = function (f, tiles) {
    const W = this.W, left = tiles.slice(), list = []; let x = f.x, y = f.y, dist = 0;
    while (left.length) {
      let b = 0, bd = Infinity; for (let i = 0; i < left.length; i++) { const X = left[i] % W, d = Math.hypot(X - x, (left[i] - X) / W - y); if (d < bd) { bd = d; b = i; } }
      const t = left.splice(b, 1)[0]; x = t % W; y = (t - x) / W; dist += bd; list.push(t);
    }
    return { list: list, dist: dist };
  };
  // why a bomber of model mk from f cannot take all these goals in one flight; ''
  Game.prototype.goalsWhy = function (p, f, mk, tiles) {
    const W = this.W, n = this.goalMax(UT.BOMBER, mk); if (tiles.length > n) return 'Höchstens ' + n + ' Ziele';
    for (const t of tiles) { const o = this.players[this.owner[t]], x = t % W; if (o && o !== p && !this.mayWar(p, o)) return this.lockWhy(p); if (o && o !== p && this.friendly(p, o)) return 'Das Land ist verbündet'; if (!this.flies(f, UT.BOMBER, mk, x, (t - x) / W)) return 'Zu weit weg'; }
    return this.goalWay(f, tiles).dist > this.modelReach(f, UT.BOMBER, mk) ? 'Der Weg über alle Ziele ist zu weit' : '';
  };
  // the chance that it gets through from `from` over all of them (list: in the order of the flight)
  Game.prototype.passWay = function (p, type, from, list, hide) {
    const W = this.W, best = new Map(); let x = from.x, y = from.y, k = 1;
    for (const t of list) { const X = t % W, Y = (t - X) / W, o = this.passOdds(p, type, x, y, X, Y, 1, hide); k *= 1 - o.front; for (const e of o.list) if (e.ammo > 0) best.set(e.u, Math.max(best.get(e.u) || 0, e.hit)); x = X; y = Y; }
    for (const h of best.values()) k *= 1 - h; return k;
  };
  const launch0 = Game.prototype.launchPlane;
  Game.prototype.launchPlane = function (p, type, field, tile, cls) {
    const l = this.eco && type === UT.BOMBER && !this.bombIn ? this.goalIn : null; this.goalIn = null;
    if (!l || l.length < 2) return launch0.call(this, p, type, field, tile, cls);
    const way = this.goalWay(field, l), u = launch0.call(this, p, type, field, way.list[0], cls);
    if (u) { u.goals = way.list.slice(1); u.split = G.goalShare(l.length); for (const t of u.goals) { const q = this.players[this.owner[t]]; if (q && q !== p) this.declareWar(p, q); } this.burnOil(p, Math.max(0, this.oilFlight(type, way.dist) - this.oilFlight(type, u.dist))); }
    return u;
  };
  const build0 = Game.prototype.build, check0 = Game.prototype.buildCheck;
  // (this.goalAsk: the further goals of the order that is worked on, set by the command «build»)
  Game.prototype.buildCheck = function (p, type, tile, cls, fresh, pick) {
    const c = check0.call(this, p, type, tile, cls, fresh, pick), l = this.goalAsk;
    if (!l || !this.eco || type !== UT.BOMBER || !c.ok) return c;
    const w = this.goalsWhy(p, c.silo, c.buy ? this.bestMk(p, type) : this.fieldMk(c.silo, type), l); if (w) { c.ok = false; c.why = w; }
    return c;
  };
  Game.prototype.build = function (p, type, tile, cls, fresh, pick) {
    this.goalIn = this.eco && type === UT.BOMBER && this.goalAsk ? this.goalAsk : null;
    const r = build0.call(this, p, type, tile, cls, fresh, pick); this.goalIn = null; return r;
  };
  // the goals of an order: l as it came over the net, t the first one
  Game.prototype.goalList = function (t, l) { const a = [t]; if (Array.isArray(l)) for (const v of l.slice(0, 8)) if (v >= 0 && v < this.N && (v | 0) === v && a.indexOf(v) < 0) a.push(v); return a.length > 1 ? a : null; };
  const plane0 = Game.prototype.tickPlane, home0 = Game.prototype.planeHome;
  Game.prototype.tickPlane = function (u) {
    this.overGoal = this.eco && u.goals && u.goals.length && !u.leg && u.prog + u.speed / u.dist >= 1 ? u : null;
    plane0.call(this, u); this.overGoal = null;
  };
  Game.prototype.planeHome = function (u) {
    if (this.overGoal !== u) { if (u.goals) u.goals = null; home0.call(this, u); return; }
    this.overGoal = null; const t = u.goals[0], W = this.W; u.goals = u.goals.length > 1 ? u.goals.slice(1) : null;   // (a new list: so it goes over to the page)
    u.x = u.sx = u.dx; u.y = u.sy = u.dy; u.dx = t % W; u.dy = (t - u.dx) / W; u.dist = Math.max(1, Math.hypot(u.dx - u.sx, u.dy - u.sy)); u.prog = 0; u.tid = this.owner[t]; u.frontT = 0;
  };
  // ---------- who sees a plane ----------
  const SEE = new WeakMap();   // game → what finds planes for whom, worked out anew every ten ticks (no part of the game)
  const finders = function (g, p) {
    let m = SEE.get(g); if (!m) SEE.set(g, m = new Map()); let e = m.get(p.id);
    if (e && g.ticks >= e.t && g.ticks - e.t < 10) return e; if (!e) m.set(p.id, e = { seen: new Map() });
    e.t = g.ticks; e.l = eyesOf(g, p);
    for (const [id, s] of e.seen) if (g.ticks - s > 100) e.seen.delete(id);
    return e;
  };
  const eyesOf = function (g, p) {
    const l = [], add = function (q) {
      for (const u of q.units) {
        if (!u.active) continue; let r = 0;
        if (G.isRadar(u)) r = g.radarRange(u); else if (u.type === UT.SAM && u.built) r = g.samRange(u); else if (u.type === UT.WARSHIP && u.cls !== 2) r = g.shipEye(u) * B.ship;
        if (r > 0) l.push(u.x, u.y, r);
      }
    };
    add(p); for (const id of p.allies.keys()) { const q = g.players[id]; if (q && q.alive && g.allyRadar(p, q)) add(q); }
    return l;
  };
  // the same for the rules of the game, which must not hang on what a screen has asked for: does p find plane n now (k: farther by so much)
  Game.prototype.planeFound = function (p, n, k) {
    if (n.owner === p || this.friendly(n.owner, p) || this.located(p, n)) return true;
    const near = (n.leg === 1 ? n.prog : 1 - n.prog) * n.dist / n.speed, tx = n.leg === 1 ? n.sx : n.dx, ty = n.leg === 1 ? n.sy : n.dy;
    if (near <= B.last && this.owner[Math.round(ty) * this.W + Math.round(tx)] === p.id) return true;
    const l = eyesOf(this, p), m = this.foundShare(p, n) * k; for (let i = 0; i < l.length; i += 3) { const r = l[i + 2] * m, dx = n.x - l[i], dy = n.y - l[i + 1]; if (dx * dx + dy * dy <= r * r) return true; }
    return false;
  };
  // the share of the usual distance at which plane n is found by p
  Game.prototype.foundShare = function (p, n) { const e = G.planeEye(n.type, n.mk); return e ? Math.max(B.least, 1 - B.hide * this.stealthLeft(e[1], p, null)) : 1; };
  Game.prototype.planeSeen = function (p, n) {
    if (!p || n.owner === p || this.friendly(n.owner, p) || this.located(p, n)) return true;
    if (n.dogE) { const v = this.nukes.find(function (w) { return w.id === n.dogO; }); if (v && v.owner === p) return true; }
    const near = n.leg === 1 ? n.prog * n.dist / n.speed : (1 - n.prog) * n.dist / n.speed, tx = n.leg === 1 ? n.sx : n.dx, ty = n.leg === 1 ? n.sy : n.dy;
    if (near <= B.last && this.owner[Math.round(ty) * this.W + Math.round(tx)] === p.id) return true;
    const e = finders(this, p), l = e.l, k = this.foundShare(p, n), s = e.seen.get(n.id);
    if (s !== undefined && this.ticks >= s && this.ticks - s < 8) return true;   // (at the edge of a circle it does not flicker)
    for (let i = 0; i < l.length; i += 3) { const r = l[i + 2] * k, dx = n.x - l[i], dy = n.y - l[i + 1]; if (dx * dx + dy * dy <= r * r) { e.seen.set(n.id, this.ticks); return true; } }
    return false;
  };
  // it is announced when it is found, once (the message is for the player at this screen only, so nothing of it is kept in the game)
  const TOLD = new WeakSet(), eyes0 = Game.prototype.eyes;
  Game.prototype.eyes = function () {
    eyes0.call(this); const h = this.human; if (!h || !h.alive || this.ticks % 5 || !this.nukes.length) return;
    for (const n of this.nukes) {
      if (!n.active || n.delay > 0 || n.leg === 1 || n.tid !== h.id || n.owner === h || !G.isPlane(n.type) || n.type === UT.CARGO || n.type === UT.RECON || n.job === 'cap' || (n.type === UT.FIGHTER && !n.job) || TOLD.has(n) || !this.planeSeen(h, n)) continue;
      TOLD.add(n); const t = n.tgt, name = G.modelLine(n.type) ? G.modelName(G.modelLine(n.type), n.mk || 1) : 'A-10';
      this.say(name + ' von ' + n.owner.name + ' im Anflug' + (n.pay ? ' mit ' + G.UNAME[n.pay].replace('\u00AD', '') : '') + (t ? ' auf ' + (t.type === UT.TRANSPORT ? 'dein Truppenboot' : t.type === UT.TRADE ? 'dein Handelsschiff' : t.type === UT.WARSHIP ? 'dein Schiff' : 'deine Gebäude') : n.job === 'cas' ? ' auf deine Front' : ''), 'bad', n);
    }
  };
  // ---------- the radar ship ----------
  // It is found only from near: by the warships of p, by his buildings on the coast, by his jets and the satellite
  Game.prototype.shipFound = function (v, p) {
    if (!p || p === v.owner || this.friendly(p, v.owner) || p.sat || v.shown > this.ticks) return true;
    const k = this.S * this.reach, a = B.find[0] * k, b = B.find[1] * k;
    for (const w of p.units) { const r = w.type === UT.WARSHIP ? a : w.type === UT.PORT || w.type === UT.DEFENSE || w.type === UT.SAM ? b : G.isPlane(w.type) && w.job === 'cap' ? a : 0; if (r && (w.x - v.x) * (w.x - v.x) + (w.y - v.y) * (w.y - v.y) <= r * r) return true; }
    return false;
  };
  const sub0 = Game.prototype.subSeen;
  Game.prototype.subSeen = function (v, p) { return this.eco && v.type === UT.WARSHIP && v.cls === 5 ? this.shipFound(v, p) : sub0.call(this, v, p); };
})(globalThis.G = globalThis.G || {});
