// «Rework», 2.1.2027 (Lenno: «wenn ich sehe, dass jemand meine Schiffe angreift, kann ich den auswählen und einen Jet
// raufschicken … die Mission hat höchste Prio»): a jet sent after a foreign plane (doku/welt.md, «Abfangen»). Only with game.eco.
//   order    { k: 'abf', q: whose, u: plane }: the field that catches it best sends one fighter (catchAsk: what the card shows)
//   engine   u.duel 1: on an order, 2: from a patrol (it is up already). It flies
//            to where it will meet the plane (catchAt), not behind it. So whoever is faster, nearer or shoots farther wins
//   mission  first: whoever can still drop before the missile arrives (dropIn) drops, and only then it is settled.
//            After that the same sum for the way home: home first, or caught
//   fight    fighter against fighter: whose missile reaches farther shoots first (firstShot), the other cannot answer yet.
//            Missed: once both reach each other some fights end with a missile (BVR), else a dogfight. Caught on his way home
//            he turns round and fights. What cannot fight is shot at twice. The chance shown is the die (fightOdds)
//   sight    only what radar, ships, jets and satellite find (planeFound); lost from sight for a while: it turns back
// Nothing here may look at planeSeen: it remembers what this screen has asked for.
(function (G) {
  'use strict';
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, within = G.within, W_ = G.WELT, A_ = G.WAFFEN;
  const C_ = G.ABFANG = {
    up: 20,                       // ticks until it is off the ground
    pace: 1.1,                    // without bombs under its wings it is a little faster than one on a strike, so an old jet never catches a new one from behind
    far: [1, 1.12, 1.34, 1.55, 1.88], first: 0.6, // its missile reaches so much farther, by model (F-4 to F-47: 7, 9, 12, 15, 20 tiles); the first shot of who reaches farther hits at most so often
    rocket: 2.5,                  // pace of a missile, x the jet's
    look: 900, step: 4,           // how far ahead the meeting is looked for, ticks
    fuel: 2.6, lost: 60, most: 2, // its way out and home, x its radius; ticks without sight; jets of one realm after one plane
    nat: 30, least: 0.45, keep: 1 // nations: every how manyth of a hundred planes they go for, from which chance on, jets that stay home
  };
  const CAN = {}; CAN[UT.BOMBER] = CAN[UT.STEALTH] = CAN[UT.RECON] = CAN[UT.FIGHTER] = CAN[UT.CAS] = 1;
  G.canChase = function (n) { return !!CAN[n.type]; };
  const circles = function (n) { return n.leg !== 1 && (n.job === 'cap' || n.job === 'cas' || !!n.duel); };
  // ticks until n has done what it came for at its next goal; on the way home: none left
  Game.prototype.dropIn = function (n) { return n.leg === 1 || circles(n) ? Infinity : (n.delay || 0) + Math.max(0, 1 - n.prog) * n.dist / n.speed; };
  // where n is in t ticks: P.x, P.y; false: it has landed
  const P = { x: 0, y: 0 };
  const whereIn = function (g, n, t, f) {
    if (n.dogE) t = Math.max(0, t - (n.dogE - g.ticks)); t = Math.max(0, t - (n.delay || 0)); let s = t * n.speed;
    if (circles(n) && (n.duel || n.loit > 0)) { P.x = n.x; P.y = n.y; return true; }
    let x = n.x, y = n.y; const go = function (X, Y) { const d = Math.hypot(X - x, Y - y); if (s <= d) { const k = d > 0 ? s / d : 0; P.x = x + (X - x) * k; P.y = y + (Y - y) * k; return true; } s -= d; x = X; y = Y; return false; };
    if (go(n.dx, n.dy)) return true; if (n.leg === 1) return false; if (circles(n)) { P.x = x; P.y = y; return true; }
    if (n.goals) for (const q of n.goals) if (go(q % g.W, (q / g.W) | 0)) return true;
    return f ? go(f.x, f.y) : true;
  };
  // Where a jet at (x, y) with pace v meets plane n when its missile reaches r, up in `wait` ticks: { t, x, y } or null: it gets away
  Game.prototype.catchAt = function (n, x, y, v, r, wait) {
    const f = this.fieldBy(n.owner, n.home);
    for (let t = wait; t <= C_.look; t += C_.step) { if (!whereIn(this, n, t, f)) return null; if (Math.hypot(P.x - x, P.y - y) - r <= v * (t - wait)) return { t: t, x: P.x, y: P.y }; }
    return null;
  };
  const aam0 = Game.prototype.aamR;
  Game.prototype.aamR = function (p, mk) { return aam0.call(this, p, mk) * (this.eco ? C_.far[within((mk || 1) - 1, 0, 4)] : 1); };
  // Who reaches farther shoots first: > 0: u does, and hits so often; < 0: n does; 0: both reach about as far
  Game.prototype.firstShot = function (u, n) { const a = this.aamR(u.owner, u.mk), b = this.aamR(n.owner, n.mk); return a > b * 1.05 ? C_.first * (1 - b / a) : b > a * 1.05 ? -C_.first * (1 - a / b) : 0; };
  // the chance of fighter u against fighter n from the first missile to the end
  Game.prototype.fightOdds = function (u, n) { const f = this.firstShot(u, n), o = this.duelOdds(u, n); return f > 0 ? f + (1 - f) * o : (1 + f) * o; };
  const shotT = function (d, v) { return Math.max(2, Math.ceil(d / (v * C_.rocket))); };
  // the chance of a fighter (type, mk, owner) sent after n
  Game.prototype.chaseOdds = function (u, n) { if (n.type === UT.FIGHTER) return this.fightOdds(u, n); const h = n.type === UT.RECON ? 0.8 : this.catchOdds(u, n.type, n.owner, n); return 1 - (1 - h) * (1 - h); };
  // how many jets of p are after n already
  const after = function (p, n) { let k = 0; for (const u of p.units) if (u.type === UT.FIGHTER && u.duel && u.target === n && u.active && !u.leg) k++; return k; };
  // What p can do about plane n: { ok, why, f: the field, mk, t: ticks until it has him, drop: he drops before that, odds, x, y }
  Game.prototype.catchAsk = function (p, n, slack) {
    const no = function (w) { return { ok: false, why: w }; };
    if (!this.eco || this.jagd || !n || !n.active || !CAN[n.type] || n.owner === p) return no('Nicht möglich');
    if (this.friendly(p, n.owner)) return no('Verbündet'); if (!this.hostile(n.owner, p)) return no('Ihr seid nicht im Krieg');
    if (!this.planeFound(p, n, slack || 1)) return no('Du siehst ihn nicht mehr'); if (n.doomT) return no('Er ist schon getroffen'); if (n.dogE) return no('Er ist schon im Luftkampf');
    if (after(p, n) >= C_.most) return no('Es sind schon Jäger dran');
    let best = null, bs = Infinity, any = false; const drop = this.dropIn(n);
    for (const f of p.units) {
      if (!G.isField(f) || !f.air || !(f.air[UT.FIGHTER] > 0) || f.still > this.ticks) continue; any = true;
      const mk = this.fieldMk(f, UT.FIGHTER), v = this.planeV(mk) * C_.pace, r = this.aamR(p, mk), c = this.catchAt(n, f.x, f.y, v, r * 0.9, C_.up);
      if (!c || !this.flies(f, UT.FIGHTER, mk, c.x, c.y)) continue;
      const late = drop < Infinity && drop <= c.t + shotT(r, this.planeV(mk)), s = c.t + (late ? 1e5 : 0); if (s < bs) { bs = s; best = { ok: true, why: '', f: f, mk: mk, t: c.t, drop: late, x: c.x, y: c.y }; }
    }
    if (!best) return no(any ? 'Keiner deiner Jäger holt ihn noch ein' : 'Kein Jäger bereit');
    const me = { type: UT.FIGHTER, mk: best.mk, owner: p }; best.odds = this.chaseOdds(me, n); best.first = n.type === UT.FIGHTER ? this.firstShot(me, n) : 0;
    if (!this.oilOk(p, this.oilFlight(UT.FIGHTER, Math.hypot(best.x - best.f.x, best.y - best.f.y)))) { best.ok = false; best.why = 'Zu wenig Öl'; }
    return best;
  };
  Game.prototype.chase = function (p, n) {
    const a = this.catchAsk(p, n, 1.2); if (!a.ok) return a.why;   // (a little slack: the order comes some ticks after the click)
    const f = a.f, u = this.newPlane(p, UT.FIGHTER, f, within(Math.round(a.x), 0, this.W - 1), within(Math.round(a.y), 0, this.H - 1));
    u.target = n; u.duel = 1; u.wait = C_.up; u.way = 0; u.tid = n.owner.id;
    u.mk = this.takePlane(f, UT.FIGHTER, a.mk); u.speed = this.planeV(u.mk); f.airOut = (f.airOut | 0) + 1; this.burnOil(p, this.oilFlight(UT.FIGHTER, u.dist)); this.addUnit(u); return '';
  };
  // ---------- the flight ----------
  const NAME = function (n) { const l = G.modelLine(n.type); return l ? G.modelName(l, n.mk || 1) : G.UNAME[n.type]; };
  const home = function (g, u, why) { if (why && u.duel === 1 && u.owner === g.human) g.say(why, 'warn'); u.duel = 0; u.sam = false; g.planeHome(u); };
  const doom = function (g, n, by, t) { n.doomT = g.ticks + t; n.doomU = by.id; n.doomP = by.owner.id; };
  const shot = function (g, by, n, t, hit) { g.shotCost(by.owner, A_.shot); by.used = (by.used | 0) + 1; g.fx.push({ k: 'burst', x: by.x, y: by.y, tx: n.x, ty: n.y, beam: 0, hit: hit ? 1 : 0, p: by.owner.id, u: by.id, w: 'ram', n: n.id, d: t }); };
  const fight0 = Game.prototype.ecoFighter;
  Game.prototype.ecoFighter = function (u) {
    if (!u.duel || u.dogE || this.jagd) { fight0.call(this, u); return; }
    const n = u.target, p = u.owner, S = this.S; if (!n || !n.active) { home(this, u); return; }
    if (u.turn) {   // caught on its way home it has turned round: towards the other one, who keeps the order of things, or home again
      if (n.leg || n.target !== u || u.doomT) { u.turn = 0; home(this, u); return; }
      const X = n.x - u.x, Y = n.y - u.y, D = Math.max(1e-6, Math.hypot(X, Y)), m = Math.min(u.speed, D); u.x += X / D * m; u.y += Y / D * m; return;
    }
    if (u.wait > 0) { u.wait--; return; }
    if (n.doomT) { home(this, u); return; }   // another one has him
    if (n.dogE) {   // another one is fighting him: up to them, and round them until it is settled
      const X = n.x - u.x, Y = n.y - u.y, D = Math.max(1, Math.hypot(X, Y)), R = 8 * S, a = D > R * 1.5 ? 1 : within((D - R) / R, -1, 1), b = Math.sqrt(1 - a * a), w = u.speed;
      u.x += (X * a - Y * b) / D * w; u.y += (Y * a + X * b) / D * w; u.way = (u.way || 0) + w; u.aim = null; return;
    }
    const now = (this.ticks + u.id) % 5 === 0;
    if (now) { if (this.planeFound(p, n, 1)) u.lost = 0; else if ((u.lost = (u.lost | 0) + 5) > C_.lost) { home(this, u, 'Dein Jäger hat ' + NAME(n) + ' von ' + n.owner.name + ' verloren: kein Radar sieht ihn mehr'); return; } }
    const r = this.aamR(p, u.mk), d = Math.hypot(n.x - u.x, n.y - u.y), near = d <= r, v = u.speed * C_.pace, drop = this.dropIn(n), left = n.leg === 1 ? (1 - n.prog) * n.dist / n.speed : Infinity;
    if (n.type === UT.FIGHTER && !u.firstT && d <= Math.max(r, this.aamR(n.owner, n.mk))) {   // whose missile reaches farther shoots first
      const o = this.firstShot(u, n), a = o < 0 ? n : u, b = o < 0 ? u : n, t = shotT(d, a.speed);
      if (drop > t && left > t) {
        u.firstT = this.ticks + t;
        if (o) { const hit = this.rng.next() < Math.abs(o); shot(this, a, b, t, hit); if (hit) { doom(this, b, a, t); home(this, u); return; } }
      }
    }
    if (near) {
      const t = shotT(d, u.speed), free = drop > t && left > t;   // (he still drops before the missile is there: then first that)
      if (free && n.type !== UT.FIGHTER) { const hit = this.rng.next() < this.chaseOdds(u, n); shot(this, u, n, t, hit); if (hit) doom(this, n, u, t); home(this, u, hit ? '' : 'Dein Jäger hat ' + NAME(n) + ' von ' + n.owner.name + ' verfehlt'); return; }
      if (free && n.leg === 1 && !n.turn) { n.turn = 1; n.leg = 0; n.duel = 2; n.job = ''; n.target = u; n.aim = null; n.way = 0; }
      if (free && !u.shotT && this.ticks >= u.firstT && d <= this.aamR(n.owner, n.mk)) {   // now both reach each other
        u.shotT = this.ticks;
        if (this.rng.next() < A_.bvr) {   // settled from afar: the loser is hit, whether he turns away or not
          const win = this.rng.next() < this.duelOdds(u, n); if (win) { shot(this, u, n, t, true); doom(this, n, u, t); } else { shot(this, n, u, t, true); doom(this, u, n, t); }
          home(this, u); return;
        }
      }
      if (n.type === UT.FIGHTER && d <= v + 3 * S && drop > shotT(3 * S, u.speed) + 3 && left > 5 && u.firstT && this.ticks >= u.firstT) { u.duel = n.duel = 0; n.turn = 0; this.merge(u, n); return; }
    }
    let x = n.x, y = n.y;
    if (!near) {
      if (now || !u.aim) {
        const c = this.catchAt(n, u.x, u.y, v, r * 0.9, 0), f = this.fieldBy(p, u.home);
        if (!c || (f && (u.way || 0) + Math.hypot(c.x - u.x, c.y - u.y) + Math.hypot(c.x - f.x, c.y - f.y) > C_.fuel * this.modelReach(f, UT.FIGHTER, u.mk))) { home(this, u, NAME(n) + ' von ' + n.owner.name + ' ist deinem Jäger entkommen'); return; }
        u.aim = [c.x, c.y];
      }
      x = u.aim[0]; y = u.aim[1];
    }
    const dx = x - u.x, dy = y - u.y, e = Math.hypot(dx, dy), m = Math.min(v, e); if (e > 0) { u.x += dx / e * m; u.y += dy / e * m; } u.way = (u.way || 0) + m;
    u.sx = u.x; u.sy = u.y; u.dx = n.x; u.dy = n.y; u.dist = Math.max(1, Math.hypot(n.x - u.x, n.y - u.y)); u.prog = 0;
  };
  // A patrol goes for a foreign jet; false: it would not get him
  Game.prototype.patrolChase = function (u, n) {
    const f = this.fieldBy(u.owner, u.home), c = this.catchAt(n, u.x, u.y, u.speed * C_.pace, this.aamR(u.owner, u.mk) * 0.9, 0);
    if (!c || (f && !this.flies(f, UT.FIGHTER, u.mk, c.x, c.y, 1.3))) return false;
    u.target = n; u.job = ''; u.duel = 2; u.wait = 0; u.way = Math.hypot(u.x - (f ? f.x : u.x), u.y - (f ? f.y : u.y)); u.aim = null; return true;
  };
  G.shotTicks = shotT;
  // A plane caught on its way home stands still in the sum of its flight while it fights (else it would land meanwhile); then home anew
  const plane0 = Game.prototype.tickPlane;
  Game.prototype.tickPlane = function (u) {
    if (!u.dogE || u.leg !== 1 || !this.eco) { plane0.call(this, u); return; }
    const h = this.nukes.find(function (e) { return e.id === u.dogO; }); if (h && h.active && h.dogE) return;
    u.dogE = 0; this.planeHome(u);
  };
  // ---------- nations ----------
  // Now and then, so that not every strike is met: a plane that came for them, a good chance, and a jet stays at home
  const tick0 = Game.prototype.ecoTick;
  Game.prototype.ecoTick = function () {
    tick0.call(this); if (this.ticks % 10 || this.jagd || !this.nukes.length || this.ticks < this.immuneUntil) return;
    for (const n of this.nukes) {
      if (!n.active || !CAN[n.type] || n.delay > 0 || n.duel || n.job === 'cap' || n.dogE || (n.id * 37 + n.tid) % 100 >= C_.nat) continue;
      const p = this.players[n.tid]; if (!p || !p.alive || p.type !== PT.NATION || (this.ticks / 10 + n.id) % 3 || !this.hostile(n.owner, p) || after(p, n) || (n.chased || 0) === p.id) continue;
      const a = this.catchAsk(p, n); if (!a.ok || a.odds < C_.least || a.f.air[UT.FIGHTER] <= C_.keep) continue;
      n.chased = p.id; this.chase(p, n);
    }
  };
  const exec0 = Game.prototype.ecoExec;
  Game.prototype.ecoExec = function (p, c, q) {
    if (c.k !== 'abf') return exec0.call(this, p, c, q);
    const o = this.players[c.q | 0]; let n = null; if (o && o !== p) for (const u of o.units) if (u.id === (c.u | 0) && u.active && CAN[u.type]) n = u;
    return n ? this.chase(p, n) : 'Er ist nicht mehr in der Luft';
  };
})(globalThis.G = globalThis.G || {});
