// «Rework», 31.12.2026: ships and jets (Lenno: «Zerstörer erkennt Schiffe viel weiter, greift aber näher an», «U-Boot: man
// hört sie, getrennt vom Angriff», «Ziele wählen für jedes Schiff», «Kampfjets komplett überarbeiten»).
//   ships     three circles, each its own: how far the guns reach (gunR), how far it sees and goes out for an enemy (shipEye),
//             how far a submarine is heard (heardR)
//   targets   a destroyer or battleship takes whatever comes into the reach of its guns and does not leave its post for it;
//             who fires at it comes first, and only after him it sails (hitting). Nothing to switch (evening of 31.12.2026,
//             Lenno: «das mit automatisch angreifen raus, die nehmen alles, aber Priorität, wenn angegriffen»)
//   u.prey    a submarine has switches: what it goes for by itself in war, bits G.PREY. A torpedo gives it away, so it lies
//             still near several warships (quiet) and leaves merchants alone unless told. Nations' ships hunt as before
//   jets      on patrol they are an air defence that flies: whatever comes into the circle of their radar gets one try, the
//             chance shown is the die (catchOdds, as src/04m_luft.js does it); against a fighter it is a dogfight
//   back      an order calls planes home before they have dropped anything
//   deck      with «Langes Deck» bombers and stealth bombers fit on a carrier
(function (G) {
  'use strict';
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, within = G.within, A_ = G.WAFFEN;
  const F_ = G.FLOTTE = {
    guns: [1.3, 1, 1, 1, 1, 1],                   // x the reach of the class (G.SHIP_CLASS): destroyer 91 (325 km on the Earth), battleship 140 (500 km), torpedo 60
    eye: [190, 150, 170, 150, 0, 0],              // how far it sees ships, tiles x S (radar ships: radarRange)
    // (1.1.2027) each model over the first: guns and torpedoes, sight, ear, flak and missiles against the land reach so much farther
    grow: { gun: 0.08, eye: 0.12, ear: 0.1, flak: 0.1, land: 0.08 },
    torp: 3e6,                                    // what a torpedo costs
    loud: 46, still: 0.5, model: [1, 0.6, 0.55, 0.5],   // how far a submarine under way is heard; lying still; by model
    ear: { none: 0.7, sonar: 1.3, hunt: 2.2, sub: 1 },  // who listens: any destroyer, with sonar, a hunter, a submarine
    jet: { hit: [0.45, 0.06], kind: { 17: 0.55, 23: 1, 24: 1, 26: 1, 29: 1.2 }, see: 0.4, shots: 4 }   // patrol: chance and per model; stealth points its radar takes away, per point; missiles on board
  };
  G.PREY = { boat: 1, trade: 2, war: 4, coast: 8 };
  // ---------- ships: how far ----------
  Game.prototype.shipUp = function (u, k) { return this.eco && u.cls < 4 ? 1 + F_.grow[k] * ((u.mk || 1) - 1) : 1; };
  const gun0 = Game.prototype.gunR;
  Game.prototype.gunR = function (u) { const c = u.cls || 0; return this.eco ? G.SHIP_CLASS[c].range * F_.guns[c] * this.S * this.reach * (c === 1 ? this.mkMul(u, 'reach') : this.shipUp(u, 'gun')) : gun0.call(this, u); };
  Game.prototype.shipEye = function (u) { return u.cls === 5 ? this.radarRange(u) : F_.eye[u.cls || 0] * this.S * this.reach * this.shipUp(u, 'eye'); };
  // how far submarine v is heard by an ordinary destroyer with sonar; k: by another listener (F_.ear)
  Game.prototype.heardR = function (v, k) { return F_.loud * F_.model[within((v.mk || 1) - 1, 0, 3)] * (v.path && v.pi < v.path.length - 1 ? 1 : F_.still) * (k || F_.ear.sonar) * this.S * this.reach; };
  const seen0 = Game.prototype.subSeen;
  Game.prototype.subSeen = function (v, p) {
    if (!this.eco || v.cls !== 2) return seen0.call(this, v, p);
    if (!p || p === v.owner || this.friendly(p, v.owner) || v.shown > this.ticks) return true;
    const r = this.heardR(v, 1), E = F_.ear;
    for (const w of p.units) {
      if (w.type !== UT.WARSHIP || (w.cls && w.cls !== 2)) continue;
      const k = r * (w.cls ? E.sub : this.fitHas(w, 'jagd') ? E.hunt : this.can(w, 'sonar') ? E.sonar : E.none) * this.shipUp(w, 'ear');
      if ((w.x - v.x) * (w.x - v.x) + (w.y - v.y) * (w.y - v.y) <= k * k) return true;
    }
    return false;
  };
  // ---------- ships: what they go for ----------
  // everything it can go for, and what it goes for unless told otherwise (the coast costs a missile a shot: only when told)
  Game.prototype.preyCan = function (u) {
    const c = u.cls || 0, P = G.PREY; if (c > 2) return 0;
    return P.boat | P.trade | (c === 2 && !this.can(u, 'ubsonar') ? 0 : P.war) | (this.fitHas(u, 'land') ? P.coast : 0);
  };
  Game.prototype.preyOn = function (u) {
    const P = G.PREY, all = P.boat | P.trade | P.war; let on = u.prey;
    if (u.owner.type !== PT.HUMAN) { if (on === undefined) on = (u.cls === 1 ? P.boat | P.war : all) | P.coast; }
    else if (u.cls !== 2) on = all; else if (on === undefined) on = P.boat | P.war;
    return this.preyCan(u) & on;
  };
  // does warship v fire at u?
  Game.prototype.hitting = function (v, u) { return v.type === UT.WARSHIP && v.target === u; };
  // A submarine of a person does not fire where two warships or more of the foe would have it in reach of their guns afterwards
  Game.prototype.quiet = function (u, v) {
    if (u.cls !== 2 || u.owner.type !== PT.HUMAN || u.shown > this.ticks || this.hitting(v, u)) return false; let n = 0;
    for (const w of this.seaNear(u.x, u.y, F_.guns[0] * G.SHIP_CLASS[0].range * this.S * this.reach)) if (w.active && w.type === UT.WARSHIP && (!w.cls || w.cls === 2) && !w.docked && this.hostile(w.owner, u.owner) && (w.x - u.x) * (w.x - u.x) + (w.y - u.y) * (w.y - u.y) <= Math.pow(this.gunR(w), 2) && ++n > 1) return true;
    return false;
  };
  // does ship u go for ship v (at war, seen, not in port: looked at before)
  Game.prototype.wants = function (u, v, home) {
    if (u.jag && u.jag[1] === v.id) return v.type !== UT.TRADE || (!v.captured && !!v.path && !!home());
    const on = this.preyOn(u), P = G.PREY, map = this.map;
    if (v.type === UT.WARSHIP) return this.hitting(v, u) || (!!(on & P.war) && !this.quiet(u, v));
    if (v.type === UT.TRANSPORT) return !!(on & P.boat) && !v.retreat;
    if (v.type !== UT.TRADE || !(on & P.trade) || u.fol || v.captured || !v.path || !v.dstPort || this.friendly(v.dstPort.owner, u.owner) || map.wcomp[v.tile] !== map.wcomp[u.tile]) return false;
    return !!home();
  };
  // An order to go for one ship (u.jag: [owner, id]): it follows it as long as it is known where that one is, its post with it
  const SHIPS = function (v) { return v.type === UT.WARSHIP || v.type === UT.TRANSPORT || v.type === UT.TRADE; };
  const jagged = function (g, u) {
    const q = g.players[u.jag[0]]; let v = null; if (q) for (const e of q.units) if (e.id === u.jag[1]) { v = e; break; }
    if (!v || !v.active || !SHIPS(v) || v.docked || v.captured || !g.hostile(q, u.owner) || g.map.wcomp[v.tile] !== g.map.wcomp[u.tile] || (v.cls === 2 && v.type === UT.WARSHIP && !g.subSeen(v, u.owner))) { u.jag = null; return null; }
    u.patrol = v.tile; return v;
  };
  Game.prototype.jagShip = function (p, s, q, id) {
    let u = null, v = null; for (const e of p.units) if (e.id === s && e.type === UT.WARSHIP && e.active && G.SHIP_CLASS[e.cls || 0].range) u = e;
    if (u && q && q !== p) for (const e of q.units) if (e.id === id && SHIPS(e) && e.active) v = e;
    if (!v || (v.type === UT.TRADE && u.cls === 1)) return 'Nicht möglich'; if (this.friendly(p, q)) return 'Verbündet'; if (!this.mayWar(p, q)) return this.lockWhy(p);
    if (this.map.wcomp[v.tile] !== this.map.wcomp[u.tile]) return 'Kein Seeweg dorthin';
    if (v.type === UT.TRADE && !this.portNear(p, u.tile)) return 'Du brauchst einen Hafen an diesem Meer';
    this.declareWar(p, q); u.jag = [q.id, v.id]; u.fol = 0; u.storing = null; u.leg = 'patrol'; u.path = null; u.pi = 0; u.patrol = v.tile; return '';
  };
  const move0 = Game.prototype.moveWarship;
  Game.prototype.moveWarship = function (p, tile, id) { if (this.eco && id >= 0) for (const u of p.units) if (u.id === id && u.jag) u.jag = null; return move0.call(this, p, tile, id); };
  const prey0 = Game.prototype.preyOf;
  Game.prototype.preyOf = function (u) {
    if (!this.eco) return prey0.call(this, u);
    if (u.jag) { const v = jagged(this, u); if (v) return v; }
    if (!G.SHIP_CLASS[u.cls || 0].range || !this.inWar(u.owner)) return null;
    const p = u.owner, W = this.W, T = this.ticks, map = this.map, comp = map.wcomp[u.tile], g = this, px = u.patrol % W, py = (u.patrol / W) | 0, rr = Math.max(this.shipEye(u), this.gunR(u)); let best = null, bs = Infinity, port;
    const calm = p.type === PT.HUMAN && u.cls !== 2;   // it only sails after who fires at it
    const home = function () { if (port === undefined) port = g.portNear(p, u.tile); return port; };
    for (const v of this.seaNear(px, py, rr)) {
      if (!v.active || v.owner === p || v.docked || v.safeUntil > T || map.wcomp[v.tile] !== comp || !this.hostile(v.owner, p)) continue;
      const d = (v.x - px) * (v.x - px) + (v.y - py) * (v.y - py); if (d > rr * rr || (calm && !this.hitting(v, u))) continue;
      const s = d * (v.type === UT.TRANSPORT ? v.tid === p.id ? 0.1 : 0.5 : 1); if (s >= bs || !this.wants(u, v, home) || (v.type === UT.WARSHIP && v.cls === 2 && !this.subSeen(v, p))) continue;
      bs = s; best = v;
    }
    return best;
  };
  // ---------- jets on patrol ----------
  // The circle of its radar: it finds what flies in it and shoots at it
  Game.prototype.radarOf = function (p, type, mk) { const e = G.planeEye(type, mk); return e ? (10 + (e[0] + (this.lineLv(p, 'awacs') ? A_.awacs : 0)) * A_.eyeR) * this.S * this.reach : 0; };
  Game.prototype.jetShots = function (u) { return Math.max(0, F_.jet.shots + (u.mk || 1) - (u.used | 0)); };
  // the chance that jet u on patrol brings down type of p (n: the thing itself)
  Game.prototype.catchOdds = function (u, type, p, n) {
    const J = F_.jet, k = J.kind[type]; if (!k) return 0;
    const mk = n ? n.mk || 1 : G.modelLine(type) ? this.bestMk(p, type) : 1;
    if (type === UT.FIGHTER) return this.duelOdds(u, n || { type: type, mk: mk, owner: p });
    const e = G.planeEye(type, mk), r = G.planeEye(u.type, u.mk);
    return within((J.hit[0] + J.hit[1] * ((u.mk || 1) - 1)) * k * (e ? 1 - 0.1 * Math.max(0, e[1] - r[0] * J.see) : 1) * (type === UT.CRUISE && this.has(p, 'hyper') ? 0.5 : 1), 0.03, 0.95);
  };
  const onWatch = function (u) { return u.active && u.job === 'cap' && u.leg !== 1 && u.loit > 0 && !u.dogE && !(u.delay > 0); };
  const fly0 = Game.prototype.patrolFly;
  Game.prototype.patrolFly = function (u) {
    fly0.call(this, u);
    if (this.jagd || !onWatch(u) || (this.ticks + u.id) % 2 || !this.jetShots(u)) return;
    const p = u.owner, r = this.radarOf(p, u.type, u.mk), r2 = r * r;
    for (const n of this.nukes) {
      if (!n.active || n.delay > 0 || n.owner === p || n.dogE || n.doomT || !F_.jet.kind[n.type] || (n.x - u.x) * (n.x - u.x) + (n.y - u.y) * (n.y - u.y) > r2) continue;
      if (G.isPlane(n.type) ? n.leg === 1 || !this.hostile(n.owner, p) : this.friendly(n.owner, p)) continue;
      if (n.tried && n.tried.indexOf(u.id) >= 0) continue;
      if (n.type === UT.FIGHTER && this.nukes.some(function (v) { return v.duel && v.target === n && v.active; })) continue;   // the other one of the pair is on its way
      (n.tried || (n.tried = [])).push(u.id); u.used = (u.used | 0) + 1; this.shotCost(p, A_.shot);
      if (n.type === UT.FIGHTER) { (u.tried || (u.tried = [])).push(n.id); u.target = n; u.job = ''; u.duel = 1; u.wait = 0; return; }   // it flies there first (ecoFighter)
      const hit = this.rng.next() < this.catchOdds(u, n.type, n.owner, n), t = Math.min(14, Math.max(1, Math.floor((1 - n.prog) * n.dist / n.speed) - 1));
      this.fx.push({ k: 'burst', x: u.x, y: u.y, tx: n.x, ty: n.y, beam: 0, hit: hit ? 1 : 0, p: p.id, u: u.id, w: 'ram', n: n.id, d: t });
      if (hit) { if (t > 1) { n.doomT = this.ticks + t; n.doomU = u.id; n.doomP = p.id; } else this.knockDown(n, u, p); }
      if (!this.jetShots(u)) { u.sam = false; this.planeHome(u); }
      return;
    }
  };
  // One of the pair goes for a foreign jet: straight at it, and when they have met the two turn round each other (merge)
  const fight0 = Game.prototype.ecoFighter;
  Game.prototype.ecoFighter = function (u) {
    if (!u.duel || u.dogE || this.jagd) { fight0.call(this, u); return; }
    const n = u.target; if (!n || !n.active || n.leg === 1) { u.duel = 0; u.sam = false; this.planeHome(u); return; }
    if (n.dogE) return;   // another one is at it: he waits
    const dx = n.x - u.x, dy = n.y - u.y, d = Math.hypot(dx, dy), v = u.speed * 1.4;
    if (d <= v + 3 * this.S) { u.duel = 0; this.merge(u, n); return; }
    u.x += dx / d * v; u.y += dy / d * v; u.sx = u.x; u.sy = u.y; u.dx = n.x; u.dy = n.y; u.dist = Math.max(1, d - v); u.prog = 0;
  };
  // every foreign patrol on the way counts in what is shown before a strike
  const pass0 = Game.prototype.passOdds;
  Game.prototype.passOdds = function (p, type, sx, sy, dx, dy, n, hide, leg) {
    const o = pass0.call(this, p, type, sx, sy, dx, dy, n, hide, leg); if (!this.eco || !F_.jet.kind[type] || (type === UT.FIGHTER && !leg)) return o;   // (a strike: counted on the way of the jet already)
    const vx = dx - sx, vy = dy - sy, L = vx * vx + vy * vy, m = Math.max(1, n || 1), k0 = o.list.length;
    for (const u of this.nukes) {
      if (!onWatch(u) || u.owner === p || !this.hostile(u.owner, p) || (hide && hide(u))) continue;
      const r = this.radarOf(u.owner, u.type, u.mk), q = L > 0 ? within(((u.dx - sx) * vx + (u.dy - sy) * vy) / L, 0, 1) : 0, ex = sx + vx * q - u.dx, ey = sy + vy * q - u.dy; if (ex * ex + ey * ey > r * r) continue;
      o.list.push({ u: u, hit: this.catchOdds(u, type, p), ammo: this.jetShots(u), dry: false, jet: true });
    }
    if (o.list.length > k0) { let none = 1; for (let i = 0; i < m; i++) { let one = 1 - o.front; for (const e of o.list) if (e.ammo > i) one *= 1 - e.hit; none *= 1 - one; } o.through = 1 - none; }
    return o;
  };
  // ---------- called back ----------
  // Planes of p on their way out turn round: all of field s, or the one plane u
  Game.prototype.callBack = function (p, s, id) {
    let n = 0; const f = s ? this.fieldBy(p, s) : null; if (f && f.post >= 0) f.post = -1;
    for (const u of p.units.slice()) if (u.active && G.isPlane(u.type) && u.type !== UT.CARGO && !u.leg && !u.dogE && !u.give && (id ? u.id === id : s && u.home === s)) { u.delay = 0; u.sam = false; this.planeHome(u); n++; }
    return n ? '' : 'Dieses Flugzeug kehrt schon um';
  };
  const exec0 = Game.prototype.ecoExec;
  Game.prototype.ecoExec = function (p, c, q) {
    if (c.k === 'back') return this.callBack(p, c.s | 0, c.u | 0);
    if (c.k === 'jag') return this.jagShip(p, c.s | 0, this.players[c.q | 0], c.u | 0);
    if (c.k === 'prey') {   // l: ships, b: one bit, y: on or off
      const l = Array.isArray(c.l) ? c.l.slice(0, 60) : [], b = c.b & 15; let n = 0;
      for (const u of p.units) if (u.type === UT.WARSHIP && u.cls === 2 && l.indexOf(u.id) >= 0 && (this.preyCan(u) & b)) { u.prey = c.y ? this.preyOn(u) | b : this.preyOn(u) & ~b; u.target = null; n++; }
      return n ? '' : 'Das wählt man nur bei U-Booten';
    }
    return exec0.call(this, p, c, q);
  };
  // ---------- bombers on a carrier ----------
  G.onDeck = function (type, g, p) { return type === UT.FIGHTER || (type !== UT.CAS && !!g && g.lineLv(p, 'deck') > 0); };
  Game.prototype.deckWhy = function (u, type) { return u.type !== UT.WARSHIP || G.onDeck(type, this, u.owner) ? '' : type === UT.CAS ? 'Braucht eine lange Piste' : 'Braucht «Langes Deck» (Trägerdeck)'; };
})(globalThis.G = globalThis.G || {});
