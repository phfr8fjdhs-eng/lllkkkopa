(function (G) {
  'use strict';
  // «Rework», air defence (31.12.2026, Lenno: «like in reality: guard closely what matters, the rest less … one sees the
  // percentages before»; doku/welt.md, «Flugabwehr, Radar und Tarnung»). Only with game.eco. One rule for all of it:
  //   one try    every launcher gets exactly one try at every thing that flies into its circle (n.tried). The number shown is
  //              the die that is rolled (hitOdds). So what gets through is the product of (1 - hit) over the launchers on
  //              the way: three close together guard a place well, one alone does not. The circles are small on purpose
  //   hitting    strength of its level x what flies x (1 - 0.1 x stealth); a radar and research take the stealth away
  //   magazine   an air defence has a number of rockets (magMax), they come back one by one (magEvery). Shot empty it is
  //              out until a third is back (u.dryT): with many cheap missiles it can be emptied
  //   levels     (2.1.2027, Lenno: «everything is guarded, a jet that cost a fortune does nothing; one should have to choose»)
  //              the vibe of OpenFront: a small circle, a level is one more rocket. Up to level `top` a level also makes it hit
  //              more, reach farther and see through stealth; above that a level is only one more to bomb away
  //   jets       turn round where their missile leaves them; only the circles up to there are after the jet, the rest have
  //              the small missile to hit, which is hard (agm)
  //   the front  where armies stand, soldiers fire at planes too, with their eyes: stealth does not help there (frontOdds)
  //   bombs      atom and hydrogen bombs go from the silo, a submarine, or under a bomber (nukeField); cluster bombs under a
  //              bomber or two jets; MIRV only from the silo
  //   carriers   planes follow a carrier that has sailed on, and find another field if theirs is gone (homeward)
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, within = G.within;
  const L_ = G.LUFT = {
    top: 10,                                              // the last level that makes it better
    mag: [[1, 1], [1, 0.5], null, [4, 1]],                // by class: rockets at level 0, per level
    fill: [900, 1500, 0, 450],                            // ticks to fill an empty one
    dry: 1 / 3, hurt: 0.4,                                // empty: back at this share; what a hit on it costs of the magazine
    r: [30, 2], rAbm: [66, 3], over: [1.3, 0.6], wide: 1.2, wideAbm: 1.25,  // the circle: r0 + r1 x L; missile defence its own, a bomb is stopped far out or not at all; with research x
    str: [0.26, 0.034], eye: 0.3, agm: 0.7, hard: 0.5,               // strength of a level: s0 + s1 x L; points of stealth a level takes away; x against a jet's missile; what a missile takes of an air defence
    blind: 7.5,                                           // stealth left from which a plane is not shown on the map
    lit: 0.5,                                             // found by a plane's radar or a satellite: its stealth counts half
    // how easy each thing is to hit: cruise missile, front missile, atom, hydrogen, warhead, bomber, stealth bomber, fighter, A-10
    kind: { 17: 1, 22: 0.6, 13: 1.4, 14: 1.25, 16: 0.8, 23: 1.2, 24: 1.15, 26: 0.8, 29: 0.75 },
    gun: { kind: { 17: 1.4, 22: 0.5, 26: 0.9, 29: 1.5 }, k: [1, 1, 1.3, 1.6] },   // the gun: only what flies low, by its research
    small: [0.3, 0.1],                                    // against stealth bombers and the newest jets (model 4 on) a small launcher is far weaker: x (s0 + s1 x L), from level 7 on full. A launcher for 60 Mio does not down a B-21 for 800
    mk: 0.04, know: 0.03, low: 0.75, hyper: 0.45,         // less per model, more per level of research; x against low and hypersonic missiles
    front: { r: 22, odds: 0.25 },                         // planes over a front: how near own soldiers stand (tiles x S), the chance
                                                // jets without «Fernangriff»: bombs that glide (reach tiles x S)
  };
  const lvOf = function (u) { return Math.min(L_.top, u.level); };
  // ---------- the magazine ----------
  Game.prototype.magMax = function (u) {
    const M = L_.mag[u.cls || 0]; if (!M) return 0;
    const f = !u.cls ? (this.has(u.owner, 'abw2') ? 1.25 : 1) * (this.has(u.owner, 'abw3a') ? 1.25 : 1) : 1;
    return Math.round((M[0] + M[1] * lvOf(u)) * f);
  };
  // ticks until one more rocket is there
  Game.prototype.magEvery = function (u) { return L_.fill[u.cls || 0] / Math.max(1, this.magMax(u)) * (this.has(u.owner, 'abw4') ? 0.7 : 1); };
  // rockets there now (worked out from the last shot: nothing to do while nothing happens)
  Game.prototype.ammo = function (u) { const m = this.magMax(u); return u.mag === undefined ? m : Math.min(m, u.mag + (this.ticks - u.magT) / this.magEvery(u)); };
  Game.prototype.isDry = function (u) { return u.dryT > this.ticks; };
  Game.prototype.useAmmo = function (u, n) {
    const a = Math.max(0, this.ammo(u) - n); u.mag = a; u.magT = this.ticks;
    if (a < 1) u.dryT = this.ticks + Math.ceil((Math.max(1, this.magMax(u) * L_.dry) - a) * this.magEvery(u));
  };
  // ---------- circle and chance ----------
  const range0 = Game.prototype.samRange;
  Game.prototype.samRange = function (u) {
    if (!this.eco || u.cls === 3 || u.cls === 2) return range0.call(this, u);
    const R = u.cls ? L_.rAbm : L_.r, W = G.WAFFEN;
    return Math.round((R[0] + R[1] * lvOf(u)) * this.S * this.reach * (u.cls ? (this.has(u.owner, 'abmR') ? L_.wideAbm : 1) : this.has(u.owner, 'abw3b') ? L_.wide : 1) * (u.rad ? W.radar.lead : 1) * this.highMul(u.tile));
  };
  // the stealth points of a plane (st: what it has) left for launcher u of realm by; without a launcher: as if a radar stood there
  Game.prototype.stealthLeft = function (st, by, u, found) {
    const k = by && (u ? u.rad : by.type !== PT.BOT) ? this.lineLv(by, 'radar') : 0;
    return Math.max(0, st - k - (u && u.cls !== 3 ? L_.eye * lvOf(u) : 0)) * (found ? L_.lit : 1);
  };
  const seen0 = Game.prototype.ecoSeen;
  Game.prototype.ecoSeen = function (type, p, by, n, u) { return this.eco ? 1 : seen0.call(this, type, p, by, n, u); };   // one circle for everything
  const share0 = Game.prototype.seenShare;
  Game.prototype.seenShare = function (sr, type, p, by, n, u) { return this.eco ? sr : share0.call(this, sr, type, p, by, n, u); };
  const mkOf = function (g, type, p, n) { return n ? n.mk || 1 : p && G.modelLine(type) ? g.bestMk(p, type) : 1; };
  // How near the straight way from (sx, sy) to (dx, dy) passes launcher u, as a share of its circle r: 0 right over it, 1 at the edge
  Game.prototype.nearOf = function (u, r, sx, sy, dx, dy) {
    const vx = dx - sx, vy = dy - sy, L = vx * vx + vy * vy, q = L > 0 ? within(((u.x - sx) * vx + (u.y - sy) * vy) / L, 0, 1) : 0;
    return within(Math.hypot(sx + vx * q - u.x, sy + vy * q - u.y) / Math.max(1, r), 0, 1);
  };
  // The chance of launcher u to bring down what flies (n: the thing itself, or none: the best of p). The die rolled is this one
  // (1.1.2027) near: how near its way passes (nearOf): right over the launcher it is hit more often, at the edge less
  Game.prototype.hitOdds = function (u, type, p, n, near) {
    const by = u.owner, gun = u.cls === 3, k = (gun ? L_.gun.kind : L_.kind)[type]; if (!k) return 0;
    const kn = gun ? this.lineLv(by, 'kanone') : 0, mk = mkOf(this, type, p, n), e = G.planeEye(type, mk), hyper = (type === UT.CRUISE || type === UT.SRBM) && p && this.has(p, 'hyper');
    let c = (L_.str[0] + L_.str[1] * lvOf(u) + (gun ? 0 : L_.know * this.lineLv(by, u.cls === 1 ? 'abm' : 'flak'))) * k * (gun ? L_.gun.k[Math.min(3, Math.max(0, kn - 1))] : 1);
    if (type === UT.STEALTH || (type === UT.FIGHTER && mk > 3 && !(n && n.agm !== undefined))) c *= Math.min(1, L_.small[0] + L_.small[1] * lvOf(u));
    if (e) c *= (1 - L_.mk * (mk - 1)) * (1 - 0.1 * this.stealthLeft(e[1], by, u, this.located(by, n)));
    if (n && n.agm !== undefined && (n.w === 2 || n.w === 3)) c *= L_.agm;   // (a jet's missile is small, not hypersonic)
    else if (hyper && kn < 4) c *= L_.hyper;
    if (near !== undefined) c *= L_.over[0] + (L_.over[1] - L_.over[0]) * near;
    return within(c * (n && n.low && !gun ? L_.low : 1), 0.03, 0.95);
  };
  // Planes over a front: soldiers of q near it fire with what they carry. p flies to tile; 0: no front there
  Game.prototype.frontOdds = function (p, type, tile) {
    if (type !== UT.BOMBER && type !== UT.STEALTH) return 0;
    const W = this.W, q = this.players[this.owner[tile]]; if (!q || q === p || q.type === PT.BOT || this.friendly(q, p)) return 0;
    const r = L_.front.r * this.S * this.reach, x = tile % W, y = (tile - x) / W, own = this.owner;
    for (let i = 0; i < 24; i++) for (let k = 1; k <= 3; k++) {
      const X = Math.round(x + Math.cos(i * 0.2618) * r * k / 3), Y = Math.round(y + Math.sin(i * 0.2618) * r * k / 3); if (X < 0 || Y < 0 || X >= W || Y >= this.H) continue;
      const o = this.players[own[Y * W + X]]; if (o && o !== q && (o === p || this.friendly(o, p)) && this.atWar(o, q)) return L_.front.odds;
    }
    return 0;
  };
  // ---------- firing ----------
  const mayHit = function (g, u, n) {
    if (!n.active || n.delay > 0 || n.owner === u.owner || !g.samCan(u, n.type)) return false;
    if (G.isPlane(n.type) ? n.leg === 1 || (n.type === UT.FIGHTER && !n.job) || !g.hostile(n.owner, u.owner) : g.friendly(n.owner, u.owner)) return false;   // (who has dropped his bombs comes home)
    return !(n.tried && n.tried.indexOf(u.id) >= 0);
  };
  // Where each thing in the air can still come to (the box round the way it has left), once a tick: of hundreds of launchers
  // and hundreds of things nearly no pair ever meets, and a box is four comparisons (1.1.2027: a third of a late tick)
  let bxT = -1, bxG = null, bxN = [], bx = new Float32Array(4 * 256);
  const boxes = function (g) {
    bxT = g.ticks; bxG = g; const l = g.nukes, n = l.length; bxN.length = n; if (bx.length < 4 * n) bx = new Float32Array(8 * n);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const u = l[i]; bxN[i] = u;
      bx[j] = Math.min(u.x, u.dx) - 2; bx[j + 1] = Math.max(u.x, u.dx) + 2; bx[j + 2] = Math.min(u.y, u.dy) - 2; bx[j + 3] = Math.max(u.y, u.dy) + 2;
    }
  };
  const tick0 = Game.prototype.tickSam;
  Game.prototype.tickSam = function (u) {
    if (!this.eco) { tick0.call(this, u); return; }
    const T = this.ticks;
    if (u.cls === 2 || !this.nukes.length || u.dryT > T) return;
    if (bxT !== T || bxG !== this) boxes(this);
    const sr = this.samRange(u), gun = u.cls === 3, l = this.nukes, x = u.x, y = u.y;
    for (let i = 0; i < l.length; i++) {
      const n = l[i], j = 4 * i;
      if (bxN[i] === n && (x + sr < bx[j] || x - sr > bx[j + 1] || y + sr < bx[j + 2] || y - sr > bx[j + 3])) continue;
      if (!mayHit(this, u, n)) continue;
      if (gun) { if ((n.x - u.x) * (n.x - u.x) + (n.y - u.y) * (n.y - u.y) > sr * sr) continue; } else if (!this.samSolve(u, n, sr)) continue;
      const hit = this.rng.next() < this.hitOdds(u, n.type, n.owner, n, this.nearOf(u, sr, n.sx, n.sy, n.dx, n.dy));
      (n.tried || (n.tried = [])).push(u.id); this.useAmmo(u, 1);
      if (gun) {
        const beam = this.lineLv(u.owner, 'kanone') > 3; if (!beam) this.shotCost(u.owner, G.WAFFEN.gun.shot);
        this.fx.push({ k: 'burst', x: u.x, y: u.y, tx: n.x, ty: n.y, beam: beam ? 1 : 0, hit: hit ? 1 : 0, p: u.owner.id, n: n.id });
        if (hit) this.knockDown(n, u, u.owner);
      } else { this.ecoShot(u); const m = this.samRocket(u, n); m.hit = hit ? 1 : 0; n.sam = true; this.addUnit(m); }
      if (u.dryT > T) return;
    }
  };
  // Planes over a front: the soldiers' try, once, just before the bombs fall
  const planeF = Game.prototype.tickPlane;
  Game.prototype.tickPlane = function (u) {
    if (this.eco && u.leg === 0 && u.prog + u.speed / u.dist >= 1 && !u.frontT && (u.type === UT.BOMBER || u.type === UT.STEALTH)) {
      u.frontT = 1; const t = Math.round(u.dy) * this.W + Math.round(u.dx), c = this.frontOdds(u.owner, u.type, t);
      if (c > 0 && this.rng.next() < c) {
        const q = this.players[this.owner[t]]; this.fx.push({ k: 'crash', id: u.id, x: u.x, y: u.y, dx: u.dx - u.sx, dy: u.dy - u.sy, t: u.type, p: u.owner.id, by: q.id });
        this.removeUnit(u); if (u.owner === this.human) this.say('Dein Bomber wurde an der Front von Soldaten abgeschossen', 'bad'); else if (q === this.human) this.say('Deine Soldaten an der Front haben einen Bomber von ' + u.owner.name + ' abgeschossen', 'good');
        return;
      }
    }
    planeF.call(this, u);
  };
  // a hit on it costs a part of the magazine, out of use it has none
  const hit0 = Game.prototype.structHitBy;
  Game.prototype.structHitBy = function (v, by, share) {
    hit0.call(this, v, by, share);
    if (this.eco && v.type === UT.SAM && v.cls !== 2 && v.active) this.useAmmo(v, this.magMax(v) * (v.built ? L_.hurt : 1));
  };
  // The chance that at least one of n such weapons gets through from (sx, sy) to (dx, dy): the same dice as in tickSam.
  // { through, list: [{ u, hit, ammo, dry }], front: chance of the soldiers there }
  Game.prototype.passOdds = function (p, type, sx, sy, dx, dy, n, hide, leg) {
    if (type === UT.FIGHTER && !leg) {   // a strike: the jet up to where it turns, then its missile (src/04f_waffen.js, raid)
      const al = this.lineLv(p, 'agm'), d = Math.hypot(dx - sx, dy - sy), k = d > 0 ? within((d - G.WAFFEN.agmR[al] * this.S * this.reach) / d, 0.02, 1) : 1, mx = sx + (dx - sx) * k, my = sy + (dy - sy) * k;
      const a = this.passOdds(p, type, sx, sy, mx, my, 1, hide, 1), b = this.passOdds(p, UT.CRUISE, mx, my, dx, dy, 1, hide, { agm: 1, w: al ? 3 : 2, low: al > 2 ? 1 : 0 });
      return { through: 1 - Math.pow(1 - a.through * b.through, Math.max(1, n || 1)), list: a.list.concat(b.list), front: 0, jet: a.through };
    }
    const list = []; n = Math.max(1, n || 1); const vx = dx - sx, vy = dy - sy, L = vx * vx + vy * vy;
    for (const u of this.structAt.values()) {
      if (u.type !== UT.SAM || u.cls === 2 || !u.built || u.owner === p || !this.samCan(u, type) || (hide && hide(u))) continue;
      if (G.isPlane(type) ? !this.hostile(p, u.owner) && this.friendly(p, u.owner) : this.friendly(p, u.owner)) continue;
      const r = this.samRange(u); let q = L > 0 ? ((u.x - sx) * vx + (u.y - sy) * vy) / L : 0; q = within(q, 0, 1);
      const ex = sx + vx * q - u.x, ey = sy + vy * q - u.y; if (ex * ex + ey * ey > r * r) continue;
      const h = this.hitOdds(u, type, p, leg && leg.agm ? leg : undefined, Math.sqrt(ex * ex + ey * ey) / r); if (!(h > 0)) continue;
      const dry = this.isDry(u); list.push({ u: u, hit: h, ammo: dry ? 0 : Math.floor(this.ammo(u)), dry: dry });
    }
    const front = this.frontOdds(p, type, Math.round(dy) * this.W + Math.round(dx)); let none = 1;
    for (let i = 0; i < n; i++) { let one = 1 - front; for (const e of list) if (e.ammo > i) one *= 1 - e.hit; none *= 1 - one; }
    return { through: 1 - none, list: list, front: front };
  };
  // How well the place (x, y) is guarded against such a weapon of p coming from anywhere: the chance to stop it there
  Game.prototype.guardAt = function (o, x, y, type, p, mk) {
    let one = 1, k = 0;
    for (const u of this.structAt.values()) {
      if (u.type !== UT.SAM || u.cls === 2 || !u.built || !(u.owner === o || this.friendly(u.owner, o)) || !this.samCan(u, type) || this.isDry(u)) continue;
      const r = this.samRange(u); if ((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) > r * r) continue;
      one *= 1 - this.hitOdds(u, type, p, mk ? { mk: mk } : undefined, Math.hypot(u.x - x, u.y - y) / r); k++;
    }
    return { stop: 1 - one, n: k };
  };
  // ---------- atom and hydrogen bombs under a bomber ----------
  // the field with a plane that can carry it that far: B-52 or newer the atom bomb, B-21 and Tu-160 the hydrogen bomb as well
  G.carries = function (type, mk, bomb) { return type === UT.BOMBER ? mk >= (bomb === UT.HYDRO ? 4 : 2) : type === UT.STEALTH && mk >= 3; };
  const mkFor = function (g, f, type, bomb) { const l = g.planesAt(f, type); for (let i = l.length - 1; i > 0; i--) if (l[i] > 0 && G.carries(type, i, bomb)) return i; return 0; };
  Game.prototype.nukeField = function (p, bomb, tile, pick) {
    const x = tile % this.W, y = (tile / this.W) | 0; let best = null, bd = Infinity;
    for (const f of p.units) {
      if (!G.isField(f) || !f.air || f.still > this.ticks) continue;
      for (const k of [UT.STEALTH, UT.BOMBER]) {
        if (!(f.air[k] > 0)) continue; const mk = mkFor(this, f, k, bomb); if (!mk) continue;
        const d = Math.hypot(f.x - x, f.y - y); if (!this.flies(f, k, mk, x, y)) continue;
        const s = pick && f.id === pick ? -1 : d; if (s < bd) { bd = s; best = { f: f, type: k, mk: mk }; }
      }
    }
    return best;
  };
  const check0 = Game.prototype.buildCheck;
  Game.prototype.buildCheck = function (p, type, tile, cls, fresh, pick) {
    const c = check0.call(this, p, type, tile, cls, fresh, pick);
    if (!this.eco || (type !== UT.ATOM && type !== UT.HYDRO) || (c.silo && !(pick && c.silo.id !== pick)) || !p.alive || this.phase !== 'play' || this.weaponWhy(p, type)) return c;
    const o = this.players[this.owner[tile]]; if (o && o !== p && !this.mayWar(p, o)) return c;
    const b = this.nukeField(p, type, tile, pick); if (!b || (c.silo && b.f.id !== pick)) return c;
    c.silo = b.f; c.by = b.type; c.byMk = b.mk; c.ok = false;
    const w = c.gift ? '' : this.matWhy(p, this.ecoBase(p, type), this.matOf(type));
    c.why = this.ticks < this.immuneUntil ? 'Schonfrist läuft noch' : !this.oilOk(p, this.oilFlight(b.type, Math.hypot(b.f.x - tile % this.W, b.f.y - ((tile / this.W) | 0)))) ? 'Zu wenig Öl: Flugzeuge bleiben am Boden' : p.gold < c.cost ? 'Zu wenig Gold' : w;
    c.ok = !c.why; return c;
  };
  const build0 = Game.prototype.build;
  Game.prototype.build = function (p, type, tile, cls, fresh, pick) {
    if (this.eco && (type === UT.ATOM || type === UT.HYDRO)) {
      const c = this.buildCheck(p, type, tile, cls, fresh, pick);
      if (c.ok && c.by) {
        const g = this; if (c.gift) p.gifts[type]--; else { this.ecoTake(p, type); this.spend(p, 'arms', c.cost); }
        this.bombIn = type; const u = G.withModel(c.byMk, function () { return g.launchPlane(p, c.by, c.silo, tile, 0); }); this.bombIn = 0;
        return u;
      }
    }
    return build0.call(this, p, type, tile, cls, fresh, pick);
  };
  // ---------- the way home ----------
  // A plane on its way home follows a carrier that sails; is its field gone, it goes to the next one with room
  const plane0 = Game.prototype.tickPlane;
  Game.prototype.homeward = function (u) {
    const q = u.give ? this.players[u.give] : u.owner; if (!q || !q.alive) return;
    let f = this.fieldBy(q, u.home);
    if (!f) {
      let bd = Infinity; for (const v of q.units) if (G.isField(v) && !this.deckWhy(v, u.type) && this.airCount(v) < this.airSlots(v)) { const d = Math.hypot(v.x - u.x, v.y - u.y); if (d < bd) { bd = d; f = v; } }
      if (!f || bd > this.modelReach(f, u.type, u.mk)) return;
      u.home = f.id; f.airOut = (f.airOut | 0) + 1;
    }
    if (Math.abs(f.x - u.dx) + Math.abs(f.y - u.dy) < 1.5) return;
    const d = Math.hypot(f.x - u.x, f.y - u.y); u.sx = u.x; u.sy = u.y; u.dx = f.x; u.dy = f.y; u.dist = Math.max(1, d); u.prog = 0;
  };
  Game.prototype.tickPlane = function (u) {
    if (this.eco && u.leg === 1 && ((this.ticks + u.id) % 10 === 0 || u.prog + u.speed / u.dist >= 1)) this.homeward(u);
    plane0.call(this, u);
  };
  // Another field or carrier is as far away as the plane flies, no farther; '' or why not
  Game.prototype.moveWhy = function (f, v, type, mk) {
    const r = this.modelReach(f, type, mk || this.fieldMk(f, type)), d = Math.hypot(v.x - f.x, v.y - f.y);
    return d <= r ? '' : (v.type === UT.WARSHIP ? 'Der Träger ist zu weit weg: ' : 'Zu weit weg: ') + Math.round(d) + ' Felder, das Flugzeug schafft ' + Math.round(r);
  };
  const move0 = Game.prototype.movePlane;
  Game.prototype.movePlane = function (p, id, type, to, mk) {
    if (this.eco && to) { const f = this.fieldBy(p, id); let v = null; for (const o of this.players) if (!v && o && o.alive) v = this.fieldBy(o, to); if (f && v && v !== f) { const w = this.moveWhy(f, v, type, mk); if (w) return w; } }
    return move0.call(this, p, id, type, to, mk);
  };
})(globalThis.G = globalThis.G || {});
