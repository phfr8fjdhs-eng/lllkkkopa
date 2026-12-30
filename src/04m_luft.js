(function (G) {
  'use strict';
  // «Rework», 30.12.2026 (Lenno: «air defence is illogical», «ammunition that reloads», «can be overloaded», «a radar signature
  // for every plane»; doku/welt.md, «Flugabwehr, Radar und Tarnung»). Only with game.eco.
  //   magazine   an air defence has a number of rockets (magMax). Each shot takes one, they come back one by one (magEvery).
  //              Shot empty it is out until a third is back (u.dryT). It leads only a few rockets at a time (guides) and
  //              fires one after the other: many targets at once get through
  //   hitting    a rocket does not always hit (hitOdds): by what flies, its stealth, research and radar
  //   seeing     a plane has a stealth value (G.WAFFEN.eye); a radar in whose circle the air defence stands and the research
  //              «Aufklärung» take points off it. With `blind` points or more left it is not seen at all (stealthLeft)
  //   bombs      atom and hydrogen bombs go from the silo, a submarine, or under a bomber (nukeField); cluster bombs under a
  //              bomber or two jets; MIRV only from the silo
  //   carriers   planes follow a carrier that has sailed on, and find another field if theirs is gone (homeward)
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, within = G.within;
  const L_ = G.LUFT = {
    mag: [[5, 2, 60], [2, 1, 20], null, [24, 5, 90]],     // by class: rockets at level 0, per level, at most (class 3, the gun: bursts)
    fill: [900, 1500, 0, 450],                            // ticks to fill an empty one
    guide: [[2, 3], [1, 4]],                              // rockets led at once: so many, one more every n levels
    gap: [9, 14],                                         // ticks between two launches
    dry: 1 / 3, hurt: 0.4,                                // empty: back at this share; what a hit on it costs of the magazine
    crowd: 0.5,                                           // each older one of its kind in its circle: so much slower to reload (at most 3 count)
    blind: 7.5,                                           // stealth left from which a plane is not seen
    lit: 0.5,                                             // found by a plane's radar or a satellite: its stealth counts half
    // chance of a rocket to hit, by what flies
    hit: { 17: 0.62, 22: 0.45, 13: 0.8, 14: 0.75, 16: 0.45, 23: 0.55, 24: 0.42, 25: 0.5, 26: 0.45 },
    slip: 40,                                             // ticks until what slipped past a rocket can be aimed at again
    mk: 0.04, know: 0.03, lead: 0.08, hyper: 0.45,        // less per model, more per level of research, with a radar; x against hypersonic missiles
    cluLoad: 2.4, cluHouse: 0.35,                         // a bomber full of cluster bombs against one jet; chance that they cost a building one level
    glide: [15, 0.1]                                      // jets without «Fernangriff»: bombs that glide (reach tiles x S, share of the levels)
  };
  // ---------- the magazine ----------
  Game.prototype.magMax = function (u) {
    const M = L_.mag[u.cls || 0]; if (!M) return 0;
    const f = !u.cls ? (this.has(u.owner, 'abw2') ? 1.25 : 1) * (this.has(u.owner, 'abw3a') ? 1.25 : 1) : 1;
    return Math.round(Math.min(M[2], M[0] + M[1] * u.level) * f);
  };
  // ticks until one more rocket is there
  Game.prototype.magEvery = function (u) {
    if (u.stackSig !== this.samSig) {
      u.stackSig = this.samSig; const r = this.samRange(u), r2 = r * r; let k = 0;
      for (const v of u.owner.units) if (v !== u && v.type === UT.SAM && v.built && v.active && (v.cls || 0) === (u.cls || 0) && v.id < u.id && (v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y) <= r2) k++;
      u.stackN = Math.min(3, k);
    }
    return L_.fill[u.cls || 0] / Math.max(1, this.magMax(u)) * (1 + L_.crowd * (u.stackN | 0)) * (this.has(u.owner, 'abw4') ? 0.7 : 1);
  };
  // rockets there now (worked out from the last shot: nothing to do while nothing happens)
  Game.prototype.ammo = function (u) { const m = this.magMax(u); return u.mag === undefined ? m : Math.min(m, u.mag + (this.ticks - u.magT) / this.magEvery(u)); };
  Game.prototype.isDry = function (u) { return u.dryT > this.ticks; };
  Game.prototype.useAmmo = function (u, n) {
    const a = Math.max(0, this.ammo(u) - n); u.mag = a; u.magT = this.ticks;
    if (a < 1) u.dryT = this.ticks + Math.ceil((this.magMax(u) * L_.dry - a) * this.magEvery(u));
  };
  Game.prototype.guides = function (u) { const q = L_.guide[u.cls || 0]; return q ? q[0] + Math.floor(u.level / q[1]) + (!u.cls && this.has(u.owner, 'abw2') ? 1 : 0) : 1; };
  // ---------- seeing ----------
  // the stealth points of a plane (e: its values) left for launcher u of realm by; without a launcher: as if a radar stood there
  Game.prototype.stealthLeft = function (st, by, u, found) {
    const k = by && (u ? u.rad : by.type !== PT.BOT) ? 1 + this.lineLv(by, 'radar') : 0;
    return Math.max(0, st - k) * (found ? L_.lit : 1);
  };
  const seen0 = Game.prototype.ecoSeen;
  Game.prototype.ecoSeen = function (type, p, by, n, u) {
    const e = G.planeEye(type, n ? n.mk : p && G.modelLine(type) ? this.bestMk(p, type) : 1); if (!e) return seen0.call(this, type, p, by, n);
    const s = this.stealthLeft(e[1], by, u, this.located(by, n)); return s >= L_.blind ? 0 : 1 - 0.1 * s;
  };
  // the chance of one rocket of launcher u against what flies (n: the thing itself, or none: the best of p)
  Game.prototype.hitOdds = function (u, type, p, n) {
    let c = L_.hit[type] || 0.7; const by = u.owner;
    if (G.isPlane(type)) c -= L_.mk * ((n ? n.mk || 1 : p && G.modelLine(type) ? this.bestMk(p, type) : 1) - 1);
    if ((type === UT.CRUISE || type === UT.SRBM) && p && this.has(p, 'hyper')) c *= L_.hyper;
    c += L_.know * this.lineLv(by, u.cls === 1 ? 'abm' : 'flak') + (u.rad ? L_.lead : 0);
    return within(c * (n && n.low ? 0.6 : 1), 0.1, 0.95);
  };
  // ---------- firing ----------
  const tick0 = Game.prototype.tickSam;
  Game.prototype.tickSam = function (u) {
    if (!this.eco) { tick0.call(this, u); return; }
    const T = this.ticks;
    if (u.cls === 2 || !this.nukes.length || u.dryT > T) return;
    if (u.cls === 3) { const a = u.gunAt; tick0.call(this, u); if (u.gunAt !== a) this.useAmmo(u, 1); return; }
    if (u.shotAt > T) return;
    if (u.led > 0) { if (u.led >= this.guides(u)) { if (T - u.shotAt < 400) return; u.led = 0; } } else u.led = 0;
    const sr = this.samRange(u), c = u.cls || 0;
    for (const n of this.nukes) {
      if (!n.active || n.sam || n.slip > T || n.owner === u.owner || !this.samCan(u, n.type) || (n.type === UT.FIGHTER && (!n.job || n.leg))) continue;
      if (G.isPlane(n.type) ? !this.hostile(n.owner, u.owner) : this.friendly(n.owner, u.owner)) continue;
      const see = this.seenShare(sr, n.type, n.owner, u.owner, n, u); if (!(see > 0) || !this.samSolve(u, n, see)) continue;
      this.ecoShot(u); this.useAmmo(u, 1); n.sam = true; u.led++; u.shotAt = T + Math.max(3, Math.round(L_.gap[c] * 12 / (11 + u.level)));
      const m = this.samRocket(u, n); this.addUnit(m);
      return;
    }
  };
  const miss0 = Game.prototype.tickSamMissile;
  Game.prototype.tickSamMissile = function (m) { miss0.call(this, m); if (this.eco && !m.active && m.src && m.src.led > 0) m.src.led--; };
  // a hit on it costs a part of the magazine, out of use it has none
  const hit0 = Game.prototype.structHitBy;
  Game.prototype.structHitBy = function (v, by, share) {
    hit0.call(this, v, by, share);
    if (this.eco && v.type === UT.SAM && v.cls !== 2 && v.active) this.useAmmo(v, this.magMax(v) * (v.built ? L_.hurt : 1));
  };
  // The chance that at least one of n such weapons gets through from (sx, sy) to (dx, dy), and which air defences are in the
  // way: { through, list: [{ u, ammo, dry }], blind: how many stand at the target and do not see it }. An estimate: how often each can fire while they cross its circle
  Game.prototype.passOdds = function (p, type, sx, sy, dx, dy, n, hide) {
    const list = []; let one = 1, blind = 0; n = Math.max(1, n || 1); const ln = Math.hypot(dx - sx, dy - sy), v = this.weaponBase(type), Z = 40;
    for (const u of this.structAt.values()) {
      if (u.type !== UT.SAM || u.cls === 2 || !u.built || u.owner === p || !this.samCan(u, type) || (hide && hide(u))) continue;
      if (G.isPlane(type) ? !this.hostile(p, u.owner) && this.friendly(p, u.owner) : this.friendly(p, u.owner)) continue;
      const r = u.cls === 3 ? this.samRange(u) * this.ecoSeen(type, p, u.owner, null, u) : this.seenShare(this.samRange(u), type, p, u.owner, null, u);
      if (!(r > 0)) { if ((dx - u.x) * (dx - u.x) + (dy - u.y) * (dy - u.y) <= this.samRange(u) * this.samRange(u)) blind++; continue; }
      let k = 0; for (let i = 0; i <= Z; i++) { const x = sx + (dx - sx) * i / Z, y = sy + (dy - sy) * i / Z; if ((x - u.x) * (x - u.x) + (y - u.y) * (y - u.y) <= r * r) k++; }
      if (!k) continue;
      const dry = this.isDry(u), a = dry ? 0 : Math.floor(this.ammo(u)), t = Math.max(1, k / Z * ln / v); list.push({ u: u, ammo: a, dry: dry });
      if (!a) continue;
      let shots, h;
      if (u.cls === 3) { h = G.WAFFEN.gun.hit * (this.lineLv(u.owner, 'kanone') > 2 ? 2 : 1); shots = t / G.WAFFEN.gun.t; }
      else { h = this.hitOdds(u, type, p); const sp = this.sammSpeed(u.owner, { type: type }) || v, fly = Math.max(4, r * 0.6 / (sp + v)); shots = Math.min(1 + t / (fly + L_.slip), 3) * n; shots = Math.min(shots, this.guides(u) * Math.max(1, t / fly * 0.7), t / L_.gap[u.cls || 0] * (11 + u.level) / 12); }
      one *= Math.pow(1 - h, Math.min(shots, a) / n);
    }
    return { through: 1 - Math.pow(1 - one, n), list: list, blind: blind };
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
        const d = Math.hypot(f.x - x, f.y - y); if (d > this.modelReach(f, k, mk)) continue;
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
    c.why = this.ticks < this.immuneUntil ? 'Schonfrist läuft noch' : !this.oilOk(p, W_.oilSortie) ? 'Zu wenig Öl: Flugzeuge bleiben am Boden' : p.gold < c.cost ? 'Zu wenig Gold' : w;
    c.ok = !c.why; return c;
  };
  const build0 = Game.prototype.build;
  Game.prototype.build = function (p, type, tile, cls, fresh, pick) {
    if (this.eco && (type === UT.ATOM || type === UT.HYDRO)) {
      const c = this.buildCheck(p, type, tile, cls, fresh, pick);
      if (c.ok && c.by) {
        const g = this; if (c.gift) p.gifts[type]--; else { this.ecoTake(p, type); this.spend(p, 'arms', c.cost); }
        this.bombIn = type; const u = G.withModel(c.byMk, function () { return g.launchPlane(p, c.by, c.silo, tile, 0); }); this.bombIn = 0;
        if (u && u.tid) { const q = this.players[u.tid]; if (q === this.human && q !== p) this.say('Bomber von ' + p.name + ' mit ' + G.UNAME[type].replace('\u00AD', '') + ' im Anflug!', 'bad'); }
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
