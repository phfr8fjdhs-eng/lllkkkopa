(function (G) {
  'use strict';
  // «Rework», plan 8 step 2: the weapons and what answers them (26.12.2026, doku/welt.md, «Waffen und Antworten»).
  // Only with game.eco, as 04d and 04e, which it builds on.
  //   outfits    a warship is one hull with one job (u.fit, G.FIT): destroyers against planes, submarines, the coast;
  //              submarines with cruise or atomic missiles. Chosen in the port, or once for all new ones (p.fitN)
  //   fighters   strike ships and buildings from afar (raid), fight each other (duel), go for ships near a carrier or
  //              an airfield by themselves; their missiles are cruise missiles with one target (u.agm, u.tgt)
  //   stealth    hides from the flak and the fighters until deep radar or a flying radar sees it (spots)
  //   gun        the third air defence (SAM class 3): short reach, fires bursts, quick to set up, can be taken back
  //   ground     A-10 (p.cas), a number like the tanks: they circle over the own attacks (src/04g_front.js)
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, within = G.within;
  const A_ = G.WAFFEN = {
    // ship outfits: price as a share of the hull's first price
    fit: { luft: 0.3, jagd: 0.2, land: 0.3, laser: 0.9, cru: 0.35, atom: 1.2 },
    // on-board flak: every n ticks one shot, chance to hit, reach (tiles x S)
    flak: { luft: [12, 0.6, 75], aegis: [8, 0.65, 105], laser: [4, 0.7, 80], cv: [14, 0.55, 60] }, self: 0.2, verbR: 40, verb: 1.25,
    // fighters' missiles: reach by level of «Fernangriff» (tiles x S), share of the levels of a building, damage to a ship
    agmR: [0, 12, 26, 42], agm: [0, 0.14, 0.18, 0.23], asmR: [14, 22, 34], asm: [180, 270, 400], shot: 150000, pair: 2,
    seenJet: 0.34, stealth: 0.25, autoR: 0.5, autoT: 260,          // flak against fighters; ships struck by themselves
    duel: 1.35, home: 1.15,                                        // every model beats the one before 1.35 to 1; who defends is a little better
    land: { r: 48, t: 260, share: [0.1, 0.17], cost: 120000 },     // ships against the coast: destroyer, battleship
    // the gun: price, reach, ticks between bursts, chance to hit
    gun: { price: [0.7e6, 0.12e6], r: 30, lv: 2, t: 12, hit: 0.25, hit3: 0.5, laser: 0.95, shot: 8000, back: 0.8 },
    cas: { cost: 2.5e6, room: 2, loss: 0.02 }                      // A-10: price, room per airfield level
  };
  const lv = function (g, p, id) { return p ? g.lineLv(p, id) : 0; };
  // ---------- prices: the ways and what they make cheaper ----------
  const base0 = Game.prototype.ecoBase;
  Game.prototype.ecoBase = function (p, type, cls, i) {
    if (type === UT.SAM && cls === 3) return (A_.gun.price[0] + A_.gun.price[1] * (this.classLv(p, type, 3) + (i || 0))) * (lv(this, p, 'rwegb') ? 0.8 : 1);
    let c = base0.call(this, p, type, cls, i), k = 1;
    if (type === UT.SAM && !cls) c -= W_.sam[1] * this.classLv(p, type, 3);
    if (type === UT.CITY || type === UT.FACTORY || type === UT.PORT) return c;
    if (type === UT.WARSHIP) k = cls === 3 && lv(this, p, 'swega') ? 0.75 : cls === 2 && lv(this, p, 'swegb') ? 0.7 : 1;
    else if (type === UT.FIGHTER) k = lv(this, p, 'lwega') ? 0.75 : lv(this, p, 'lwegb') && this.bestMk(p, type) > 3 ? 0.8 : 1;
    else if (type === UT.STEALTH) k = lv(this, p, 'lwegb') ? 0.8 : 1;
    else if (type === UT.SAM && cls < 2) k = lv(this, p, 'rwegb') ? 0.8 : 1;
    else if (type === UT.CRUISE || type === UT.SRBM || type === UT.ATOM || type === UT.HYDRO || type === UT.MIRV) k = lv(this, p, 'rwega') ? 0.8 : 1;
    if (type !== UT.SILO && type !== UT.DEFENSE && lv(this, p, 'wdokb')) k *= 0.85;
    return c * k;
  };
  const sea0 = Game.prototype.seaMul, full0 = Game.prototype.shipFull, slots0 = Game.prototype.airSlots, seen0 = Game.prototype.subSeen, aam0 = Game.prototype.aamR, range0 = Game.prototype.samRange;
  Game.prototype.seaMul = function (p) { return sea0.call(this, p) * (lv(this, p, 'wdoka') ? 1.25 : 1); };
  // a branch of its own for each of the three goods arms are made of
  const GOOD_LINE = { oel: 'raff', stahl: 'huette', elek: 'chip' };
  Game.prototype.goodMul = function (p, good) { const l = GOOD_LINE[good]; return l ? 1 + 0.25 * this.lineLv(p, l) : 1; };
  Game.prototype.shipFull = function (u) { return full0.call(this, u) * (this.eco && u.cls === 3 && lv(this, u.owner, 'swega') ? 1.25 : 1); };
  Game.prototype.airSlots = function (u) { return slots0.call(this, u) + (u.type === UT.WARSHIP ? 2 * this.lineLv(u.owner, 'deck') : 0); };
  Game.prototype.aamR = function (p, mk) { return aam0.call(this, p, mk) * (1 + 0.25 * this.lineLv(p, 'aam')); };
  Game.prototype.samRange = function (u) {
    if (!this.eco) return range0.call(this, u);
    const k = lv(this, u.owner, 'rwegb') ? 1.15 : 1;
    if (u.cls === 3) return Math.round((A_.gun.r + A_.gun.lv * (u.level - 1)) * this.S * this.reach * (this.lineLv(u.owner, 'kanone') > 1 ? 1.3 : 1) * k);
    return Math.round(range0.call(this, u) * k);
  };
  // ---------- stealth: who sees it ----------
  // Does p see stealth at (x, y)? With deep radar everywhere its own air defence stands, with AWACS near its airfields
  // and carriers that have fighters.
  Game.prototype.spots = function (p, x, y) {
    if (!p) return false;
    if (this.lineLv(p, 'tiefr') && p.units.some(function (u) { return u.type === UT.SAM && u.cls === 2 && u.built; })) return true;
    if (!this.lineLv(p, 'awacs')) return false;
    for (const f of p.units) if (G.isField(f) && f.air && f.air[UT.FIGHTER] > 0) { const r = this.airRange(f); if ((f.x - x) * (f.x - x) + (f.y - y) * (f.y - y) <= r * r) return true; }
    return false;
  };
  Game.prototype.isStealth = function (n) { return n.type === UT.STEALTH || (n.type === UT.FIGHTER && (n.mk || 1) > 3 && this.lineLv(n.owner, 'tarnj') > 0); };
  const eseen0 = Game.prototype.ecoSeen;
  // (by: whose air defence looks, n: the plane or missile itself; both can be missing, for the circles on the map)
  Game.prototype.ecoSeen = function (type, p, by, n) {
    if (type === UT.FIGHTER) return n && this.isStealth(n) && !this.spots(by, n.x, n.y) ? A_.stealth * 0.5 : A_.seenJet;
    if (type === UT.STEALTH && by && this.spots(by, n ? n.x : 0, n ? n.y : 0)) return 0.85;
    return eseen0.call(this, type, p);
  };
  const can0 = Game.prototype.ecoCan, samCan0 = Game.prototype.samCan;
  Game.prototype.samCan = function (u, type) { return this.eco && type === UT.FIGHTER && u.cls !== 2 ? u.cls !== 1 : samCan0.call(this, u, type); };
  Game.prototype.ecoCan = function (u, type) {
    if (u.cls !== 3) return can0.call(this, u, type);
    if (type === UT.SRBM) return this.lineLv(u.owner, 'kanone') > 2;
    return type === UT.CRUISE || type === UT.BOMBER || type === UT.STEALTH || type === UT.RECON || type === UT.FIGHTER || G.LANG_WEAPON(type);
  };
  // What a fighter of p goes up for: bombers, missiles that fly low, fighters on a strike; stealth only when p sees it
  Game.prototype.canHunt = function (p, n) {
    const t = n.type;
    if (t === UT.STEALTH) return this.spots(p, n.x, n.y);
    if (t === UT.FIGHTER) return !!n.job && !n.leg && (!this.isStealth(n) || this.spots(p, n.x, n.y));
    return t === UT.CRUISE || t === UT.BOMBER || t === UT.RECON || G.lowFly(t);
  };
  // ---------- the gun (Skyranger) ----------
  const samTick0 = Game.prototype.tickSam;
  Game.prototype.tickSam = function (u) {
    if (u.cls !== 3) { samTick0.call(this, u); return; }
    if (!this.nukes.length || u.gunAt > this.ticks) return;
    const p = u.owner, K = this.lineLv(p, 'kanone'), beam = this.lineLv(p, 'strahl') > 0, r = this.samRange(u);
    for (const n of this.nukes) {
      if (!n.active || n.owner === p || (n.type === UT.FIGHTER && !n.job) || !this.ecoCan(u, n.type)) continue;
      const d2 = (n.x - u.x) * (n.x - u.x) + (n.y - u.y) * (n.y - u.y); if (d2 > r * r) continue;
      if (G.isPlane(n.type) ? !this.hostile(n.owner, p) : this.friendly(n.owner, p)) continue;
      if (this.isStealth(n) && d2 > r * r * 0.12 && !this.spots(p, n.x, n.y)) continue;
      u.gunAt = this.ticks + Math.max(3, Math.round((A_.gun.t - (K > 1 ? 2 : 0)) * 6 / (5 + u.level)));
      if (!beam && !(p.type === PT.HUMAN && this.opts.infiniteGold)) this.spend(p, 'arms', Math.min(Math.max(0, p.gold), A_.gun.shot));
      const fast = n.type === UT.SRBM || (n.type === UT.CRUISE && this.has(n.owner, 'hyper'));
      const hit = this.rng.next() < (beam ? A_.gun.laser : K > 2 ? A_.gun.hit3 : A_.gun.hit * (fast ? 0.3 : 1)) * (n.low ? 0.5 : 1);
      this.fx.push({ k: 'burst', x: u.x, y: u.y, tx: n.x, ty: n.y, beam: beam ? 1 : 0, hit: hit ? 1 : 0, p: p.id });
      if (hit) this.knockDown(n, u, p);
      return;
    }
  };
  // n goes down where it is (hit by a gun, a ship's flak or in a duel)
  Game.prototype.knockDown = function (n, by, p) {
    if (G.isPlane(n.type)) this.fx.push({ k: 'crash', id: n.id, x: n.x, y: n.y, dx: n.dx - n.sx, dy: n.dy - n.sy, t: n.type, p: n.owner.id, by: p.id });
    else this.fx.push({ k: 'pop', x: n.x, y: n.y, air: 0 });
    this.removeUnit(n); this.shotDown(n, by, p);
  };
  // taken back onto its lorry: most of the money returns, it can be set up elsewhere at once
  Game.prototype.takeGun = function (p, id) {
    let u = null; for (const v of p.units) if (v.id === id && v.type === UT.SAM && v.cls === 3) u = v;
    if (!u) return 'Keine Flugabwehrkanone';
    if (!u.built) return 'Wird noch aufgestellt';
    let c = 0; for (let i = 0; i < u.level; i++) c += (A_.gun.price[0] + A_.gun.price[1] * i) * A_.gun.back;
    this.removeUnit(u); this.earn(p, 'loot', Math.round(c));
    return '';
  };

  // ---------- ship outfits ----------
  // by class: [id, name, what it does, the step that opens it]
  G.FIT = {
    0: [['', 'Geschütze', '20 % mehr Schaden gegen Schiffe', ''], ['luft', 'Flugabwehr', 'Schiesst Flugzeuge und Raketen ab, auch für die Schiffe daneben', 'Laegis1'], ['jagd', 'U-Jagd', 'Findet U-Boote doppelt so weit und trifft sie doppelt', 'Lujagd1'], ['land', 'Landziel-Raketen', 'Beschiesst feindliche Gebäude an der Küste', 'Lseel1'], ['laser', 'Laser', 'Schiesst Flugzeuge und Raketen fast ohne Pause ab', 'Llaser1']],
    1: [['', 'Geschütze', 'Gegen Kriegsschiffe', ''], ['land', 'Landziel-Raketen', 'Beschiesst feindliche Gebäude an der Küste', 'Lseel1']],
    2: [['', 'Torpedos', 'Gegen Schiffe', ''], ['cru', 'Marschflugkörper', 'Feuert Marschflugkörper wie ein Silo', 'Lubk1'], ['atom', 'Atomraketen', 'Feuert deine Atomwaffen von See', 'Lubatom1']]
  };
  const fitRow = function (cls, f) { const l = G.FIT[cls]; return l ? l.find(function (e) { return e[0] === f; }) : null; };
  Game.prototype.fitWhy = function (p, cls, f) { const e = fitRow(cls, f); return !e ? 'Nicht möglich' : e[3] && !this.has(p, e[3]) ? 'Braucht Forschung: ' + G.needName(this, e[3]) : ''; };
  Game.prototype.fitCost = function (p, cls, f) { return f ? this.ecoPrice(p, W_.ship[cls] * A_.fit[f] * (lv(this, p, 'wdokb') ? 0.85 : 1), 'stahl') : 0; };
  Game.prototype.fitPay = function (p, cls, f) { const c = this.fitCost(p, cls, f); if (f) this.ecoPrice(p, W_.ship[cls] * A_.fit[f] * (lv(this, p, 'wdokb') ? 0.85 : 1), 'stahl', true); this.spend(p, 'arms', c); };
  // id 0: how new ships of the class are fitted out
  Game.prototype.setFit = function (p, id, cls, f) {
    let u = null; f = typeof f === 'string' ? f : '';
    if (id) { for (const v of p.units) if (v.id === id && v.type === UT.WARSHIP) u = v; if (!u) return 'Nicht möglich'; cls = u.cls || 0; }
    const why = this.fitWhy(p, cls, f); if (why) return why;
    if (!u) { (p.fitN || (p.fitN = {}))[cls] = f; return ''; }
    if ((u.fit || '') === f) return 'Schon so ausgerüstet';
    if (!this.nearYard(p, u)) return 'Zum Ausrüsten muss das Schiff bei einem eigenen Hafen sein';
    if (p.gold < this.fitCost(p, cls, f)) return 'Zu wenig Gold';
    this.fitPay(p, cls, f); u.fit = f;
    return '';
  };
  const build0 = Game.prototype.build;
  Game.prototype.build = function (p, type, tile, cls, fresh, pick) {
    const u = build0.call(this, p, type, tile, cls, fresh, pick);
    if (u && this.eco && type === UT.WARSHIP) {
      const port = u.fromStore; u.fit = '';
      if (port) { const l = port.fits || [], i = l.findIndex(function (e) { return e[0] === (u.cls || 0); }); if (i >= 0) { u.fit = l[i][1]; u.mk = l[i][2]; u.hp = this.shipFull(u); l.splice(i, 1); } u.fromStore = null; }
      else { const f = p.fitN && p.fitN[u.cls || 0] || ''; if (f && !this.fitWhy(p, u.cls || 0, f) && p.gold >= this.fitCost(p, u.cls || 0, f)) { this.fitPay(p, u.cls || 0, f); u.fit = f; } }
    }
    if (u && this.eco && type === UT.SAM && u.cls === 3) u.buildEnd = this.ticks + (this.opts.instantBuild ? 0 : 60);
    return u;
  };
  // damage of a warship's shot at tg, by its outfit
  Game.prototype.fitMul = function (u, tg) {
    const f = u.fit || '', sub = tg.type === UT.WARSHIP && tg.cls === 2;
    if (!u.cls) return f === '' ? 1.2 : f === 'jagd' && sub ? 2 : 0.9;
    if (u.cls === 2) return (f ? 0.8 : 1) * (this.lineLv(u.owner, 'torp') ? 1.3 : 1);
    return 1;
  };
  Game.prototype.subShow = function (u) { return G.LANG.subShow * (this.eco && this.lineLv(u.owner, 'torp') > 1 ? 0.5 : 1); };
  Game.prototype.subSeen = function (v, p) {
    if (!this.eco || v.cls !== 2) return seen0.call(this, v, p);
    if (seen0.call(this, v, p)) return true;
    const quiet = lv(this, v.owner, 'swegb') ? 0.75 : 1, r = 2 * G.LANG.sonarR * this.S * this.reach * (this.can(v, 'ub2') ? G.LANG.subQuiet : 1) * quiet;
    for (const w of p.units) if (w.type === UT.WARSHIP && w.fit === 'jagd' && (w.x - v.x) * (w.x - v.x) + (w.y - v.y) * (w.y - v.y) <= r * r) return true;
    return false;
  };
  // what a submarine fires: by its outfit
  const sub0 = Game.prototype.subCan;
  Game.prototype.subCan = function (p, type, u) {
    if (!this.eco) return sub0.call(this, p, type, u);
    const cru = this.lineLv(p, 'ubk') > 0, atom = this.lineLv(p, 'ubatom') > 0, f = u ? u.fit || '' : '';
    if (type === undefined) return cru;
    if (type === UT.CRUISE) return cru && (!u || f === 'cru');
    if (type === UT.ATOM || type === UT.HYDRO) return atom && this.has(p, type === UT.ATOM ? 'atom' : 'hydro') && (!u || f === 'atom');
    return false;
  };
  // On-board flak: a destroyer fitted out for it, a carrier with «Schutzschirm»; the others have one try at each missile
  const flak0 = Game.prototype.shipFlak;
  Game.prototype.shipFlak = function (u) {
    if (!this.eco || u.cls === 4) { flak0.call(this, u); return; }
    if (!this.nukes.length) return;
    const p = u.owner, f = u.fit || '', cv = u.cls === 3;
    if (cv && !this.lineLv(p, 'verb')) return;
    const F = f === 'laser' ? A_.flak.laser : f === 'luft' ? this.lineLv(p, 'aegis') > 1 ? A_.flak.aegis : A_.flak.luft : cv ? A_.flak.cv : null;
    if (F ? u.flakAt > this.ticks : (this.ticks + u.id) % 3) return;
    const r = (F ? F[2] : 22) * this.S * this.reach, r2 = r * r;
    for (const n of this.nukes) {
      if (!n.active || n.owner === p || !(n.type === UT.CRUISE || n.type === UT.BOMBER || G.lowFly(n.type) || (n.type === UT.FIGHTER && n.job && !n.leg) || (f === 'laser' && n.type === UT.SRBM))) continue;
      if ((n.x - u.x) * (n.x - u.x) + (n.y - u.y) * (n.y - u.y) > r2) continue;
      if (G.isPlane(n.type) ? !this.hostile(n.owner, p) : this.friendly(n.owner, p)) continue;
      if (this.isStealth(n) && !this.spots(p, n.x, n.y)) continue;
      if (!F && n.cg === u.id) continue;
      let c = F ? F[1] : A_.self; if (this.guarded(u)) c *= A_.verb; if (n.low) c *= 0.5;
      if (F) u.flakAt = this.ticks + F[0]; else n.cg = u.id;
      const hit = this.rng.next() < c;
      this.fx.push({ k: 'burst', x: u.x, y: u.y, tx: n.x, ty: n.y, beam: f === 'laser' ? 1 : 0, hit: hit ? 1 : 0, p: p.id, u: u.id });
      if (hit) this.knockDown(n, u, p);
      return;
    }
  };
  // Does u sail with a carrier under «Schutzschirm»?
  Game.prototype.guarded = function (u) {
    if (!this.lineLv(u.owner, 'verb')) return false;
    const r = A_.verbR * this.S;
    for (const v of u.owner.units) if (v.type === UT.WARSHIP && v.cls === 3 && (v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y) <= r * r) return true;
    return false;
  };
  // A ship with land attack missiles: now and then one at an enemy building in reach, what is dangerous first
  const RANK = function (v) { return v.type === UT.SILO || v.type === UT.SAM ? 0 : v.type === UT.PORT || v.type === UT.DEFENSE ? 1 : 2; };
  Game.prototype.shipLand = function (u) {
    if (u.fit !== 'land' || (this.ticks + u.id * 7) % A_.land.t || !u.owner.war) return;
    const p = u.owner, two = this.lineLv(p, 'seel') > 1, r = A_.land.r * this.S * this.reach * (two ? 1.4 : 1) * (u.cls ? 1.3 : 1); let best = null, bs = Infinity;
    if (p.gold < A_.land.cost) return;
    for (const q of this.warsOf(p)) for (const v of q.units) {
      if (v.type > UT.CLOAK || !v.built) continue;
      const d = Math.hypot(v.x - u.x, v.y - u.y); if (d > r) continue;
      const s = RANK(v) * 1000 + d; if (s < bs) { bs = s; best = v; }
    }
    if (!best) return;
    this.spend(p, 'arms', A_.land.cost);
    this.missile(p, u.x, u.y, best, A_.land.share[u.cls ? 1 : 0] * (two ? 1.3 : 1), 0, u);
    this.fx.push({ k: 'launch', x: u.x, y: u.y, mine: p === this.human });
  };

  // ---------- fighters: strikes ----------
  // A missile from (x, y) at one target tg, a building (share: of its levels) or a ship (dmg)
  Game.prototype.missile = function (p, x, y, tg, share, dmg, from) {
    const m = this.newUnit(UT.CRUISE, p, from.tile);
    m.x = m.sx = x; m.y = m.sy = y; m.dx = tg.x; m.dy = tg.y; m.dst = tg.tile; m.dist = Math.max(1, Math.hypot(tg.x - x, tg.y - y));
    m.prog = 0; m.speed = this.R.nukeSpeed * 1.5; m.tid = tg.owner.id; m.sam = false; m.delay = 0; m.tgt = tg; m.agm = share; m.dmg = dmg;
    if (this.lineLv(p, dmg ? 'asm' : 'agm') > (dmg ? 1 : 2) && from.type === UT.FIGHTER) m.low = 1;
    this.addUnit(m);
    return m;
  };
  const nuke0 = Game.prototype.tickNuke;
  Game.prototype.tickNuke = function (u) {
    const tg = u.tgt;
    if (!tg) { nuke0.call(this, u); return; }
    if (tg.type === UT.WARSHIP && tg.active) {   // it follows the ship
      const dx = tg.x - u.x, dy = tg.y - u.y, d = Math.hypot(dx, dy);
      if (d > u.speed) { u.x += dx / d * u.speed; u.y += dy / d * u.speed; u.sx = u.x; u.sy = u.y; u.dx = tg.x; u.dy = tg.y; u.prog = 0; u.dist = Math.max(1, d - u.speed); return; }
      this.removeUnit(u); this.shellHit(u.owner, tg, u.dmg, true); return;
    }
    u.prog += u.speed / u.dist;
    if (u.prog < 1) { u.x = u.sx + (u.dx - u.sx) * u.prog; u.y = u.sy + (u.dy - u.sy) * u.prog; return; }
    this.removeUnit(u);
    if (tg.active && !this.friendly(tg.owner, u.owner)) this.structHitBy(tg, u.owner, u.agm);
    this.fx.push({ k: 'boom', x: u.dx, y: u.dy, r: Math.max(2, Math.round(3 * this.S)), t: UT.CRUISE, bombs: true });
  };
  // What a strike at tile would go for: the enemy ship nearest to it, else the building; null: nothing there
  Game.prototype.raidTarget = function (p, tile) {
    const W = this.W, x = tile % W, y = (tile / W) | 0; let best = null, bs = Infinity;
    const far = 14 * this.S * this.reach, near = 9 * this.S * this.reach, land = this.lineLv(p, 'agm') > 0;
    for (const v of this.seaNear(x, y, far)) if (v.type === UT.WARSHIP && v.active && v.owner !== p && !this.friendly(v.owner, p) && this.subSeen(v, p)) { const d = Math.hypot(v.x - x, v.y - y); if (d < bs) { bs = d; best = v; } }
    if (!best && land) for (const v of this.structAt.values()) if (v.active && v.built && v.owner !== p && !this.friendly(v.owner, p)) { const d = Math.hypot(v.x - x, v.y - y); if (d < bs && d <= near) { bs = d; best = v; } }
    return best;
  };
  const check0 = Game.prototype.ecoPlaneCheck;
  Game.prototype.ecoPlaneCheck = function (p, type, tile, pick, res) {
    check0.call(this, p, type, tile, pick, res);
    if (type !== UT.FIGHTER) return;
    const tg = this.raidTarget(p, tile);
    if (!tg) { res.ok = false; res.why = this.lineLv(p, 'agm') ? 'Tippe auf ein feindliches Schiff oder Gebäude' : 'Tippe auf ein feindliches Schiff (Gebäude ab JDAM)'; return; }
    if (tg.owner && !this.mayWar(p, tg.owner)) { res.ok = false; res.why = this.lockWhy(p); return; }
    res.raid = tg;
    if (res.silo && !res.buy) { const n = Math.min(A_.pair, res.silo.air[UT.FIGHTER] | 0); res.pair = n; res.cost = p.type === PT.HUMAN && this.opts.infiniteGold ? 0 : n * (W_.oilSortie / 2 + A_.shot); }
    if (res.ok && p.gold < res.cost) { res.ok = false; res.why = 'Zu wenig Gold'; }
  };
  const launch0 = Game.prototype.launchPlane;
  Game.prototype.launchPlane = function (p, type, field, tile, cls) {
    if (!this.eco || type !== UT.FIGHTER) return launch0.call(this, p, type, field, tile, cls);
    const tg = this.raidTarget(p, tile); let u = null;
    if (tg) for (let i = Math.min(A_.pair, field.air[UT.FIGHTER] | 0); i-- > 0;) u = this.raid(p, field, tg, i);
    return u;
  };
  // One fighter leaves field to strike tg; i: its place in the formation
  Game.prototype.raid = function (p, field, tg, i) {
    const S = this.S, ship = tg.type === UT.WARSHIP, mk = this.fieldMk(field, UT.FIGHTER);
    const r = (ship ? A_.asmR[this.lineLv(p, 'asm')] : A_.agmR[Math.max(1, this.lineLv(p, 'agm'))]) * S * this.reach;
    const d = Math.max(1, Math.hypot(tg.x - field.x, tg.y - field.y)), k = Math.max(0.02, (d - r) / d), nx = -(tg.y - field.y) / d, ny = (tg.x - field.x) / d, o = i * 2.2 * S;
    const u = this.newPlane(p, UT.FIGHTER, field, within(Math.round(field.x + (tg.x - field.x) * k + nx * o), 0, this.W - 1), within(Math.round(field.y + (tg.y - field.y) * k + ny * o), 0, this.H - 1));
    u.job = ship ? 'sea' : 'land'; u.tgt = tg; u.tid = tg.owner.id; u.delay = i * 6; u.mk = mk;
    field.air[UT.FIGHTER]--; field.airOut = (field.airOut | 0) + 1;
    this.addUnit(u); this.declareWar(p, tg.owner);
    if (tg.owner === this.human && !i) this.say('Jäger von ' + p.name + ' im Anflug auf ' + (ship ? 'dein Schiff' : 'deine Gebäude'), 'bad');
    return u;
  };
  const strength = function (g, u, q) { return Math.pow(A_.duel, (u.mk || 1) - 1) * (1 + 0.25 * g.lineLv(u.owner, 'aam')) * (lv(g, u.owner, 'lwega') ? 1.2 : 1) * (g.isStealth(u) && !g.spots(q, u.x, u.y) ? 1.5 : 1); };
  // the chance that fighter a (it defends) beats fighter b
  Game.prototype.duelOdds = function (a, b) { const x = strength(this, a, b.owner) * A_.home, y = strength(this, b, a.owner); return x / (x + y); };
  const fight0 = Game.prototype.ecoFighter;
  Game.prototype.ecoFighter = function (u) {
    if (!u.job) { fight0.call(this, u); return; }
    if (u.delay > 0) { u.delay--; return; }
    const tg = u.tgt;
    if (!tg || !tg.active) { u.sam = false; this.planeHome(u); return; }
    u.prog += u.speed / u.dist;
    if (u.prog < 1) { u.x = u.sx + (u.dx - u.sx) * u.prog; u.y = u.sy + (u.dy - u.sy) * u.prog; return; }
    u.x = u.dx; u.y = u.dy;
    const p = u.owner, sea = u.job === 'sea', r = (sea ? A_.asmR[this.lineLv(p, 'asm')] : 0) * this.S * this.reach;
    if (sea && Math.hypot(tg.x - u.x, tg.y - u.y) > r * 1.5) { u.sx = u.x; u.sy = u.y; u.dx = Math.round(tg.x); u.dy = Math.round(tg.y); u.dist = Math.max(1, Math.hypot(u.dx - u.x, u.dy - u.y)); u.prog = 0; return; }   // the ship has sailed on
    const k = 1 + 0.1 * ((u.mk || 1) - 1);
    if (!this.friendly(p, tg.owner)) this.missile(p, u.x, u.y, tg, sea ? 0 : A_.agm[Math.max(1, this.lineLv(p, 'agm'))] * k, sea ? A_.asm[this.lineLv(p, 'asm')] * k : 0, u);
    u.sam = false; this.planeHome(u);
  };
  // An airfield or carrier with enough fighters goes for enemy warships near it by itself, two at a time; one stays home
  Game.prototype.autoStrike = function (f) {
    const p = f.owner, T = this.ticks;
    if ((T + f.id) % 20 || f.calm || f.strikeAt > T || !f.air || !(f.air[UT.FIGHTER] > 2) || !p.war || f.still > T || this.dry(p) || T < this.immuneUntil) return;
    const r = this.airRange(f) * A_.autoR; let best = null, bs = Infinity;
    if (p.gold < A_.pair * A_.shot * 3) return;
    for (const v of this.seaNear(f.x, f.y, r)) {
      if (v.type !== UT.WARSHIP || !v.active || v.docked || !this.atWar(p, v.owner) || !this.subSeen(v, p) || (v.inc || 0) >= v.hp) continue;
      const d = (v.x - f.x) * (v.x - f.x) + (v.y - f.y) * (v.y - f.y); if (d > r * r) continue;
      const s = d * (v.cls === 3 ? 0.3 : v.cls === 1 ? 0.6 : 1); if (s < bs) { bs = s; best = v; }
    }
    if (!best) { f.strikeAt = T + 60; return; }
    f.strikeAt = T + A_.autoT;
    for (let i = 0; i < A_.pair; i++) this.raid(p, f, best, i);
    if (!(p.type === PT.HUMAN && this.opts.infiniteGold)) this.spend(p, 'arms', A_.pair * (A_.shot + W_.oilSortie / 2));
  };
  const field0 = Game.prototype.ecoField;
  Game.prototype.ecoField = function (f) { field0.call(this, f); this.autoStrike(f); };
  // a silo of «Erstschlag» reloads faster
  const fire0 = Game.prototype.launch;
  Game.prototype.launch = function (p, type, silo, tile) {
    const u = fire0.call(this, p, type, silo, tile);
    if (this.eco && lv(this, p, 'rwega')) for (let i = 0; i < silo.ready.length; i++) if (silo.ready[i] === this.ticks + G.SILO_RELOAD) silo.ready[i] = this.ticks + Math.round(G.SILO_RELOAD * 0.75);
    return u;
  };

  // ---------- A-10: a number like the tanks ----------
  Game.prototype.casRoom = function (p) { let n = 0; for (const u of p.units) if (u.type === UT.SILO && u.cls === 1 && u.built) n += u.level; return n * A_.cas.room; };
  Game.prototype.casCost = function (p) { return this.ecoPrice(p, A_.cas.cost * (lv(this, p, 'wdokb') ? 0.85 : 1), 'elek'); };
  Game.prototype.buyCas = function (p, n) {
    if (!this.lineLv(p, 'erdk')) return 'Braucht Forschung: ' + G.needName(this, 'Lerdk1');
    n = within(n | 0, 1, 20); let k = 0;
    const room = this.casRoom(p); if (!room) return 'Dafür brauchst du einen Flugplatz';
    while (k < n && (p.cas || 0) + 1 <= room) { const c = this.casCost(p); if (p.gold < c) break; this.ecoPrice(p, A_.cas.cost * (lv(this, p, 'wdokb') ? 0.85 : 1), 'elek', true); this.spend(p, 'arms', c); p.cas = (p.cas || 0) + 1; k++; }
    return k ? '' : (p.cas || 0) + 1 > room ? 'Kein Platz mehr: Flugplatz ausbauen' : 'Zu wenig Gold';
  };

  // ---------- orders ----------
  const exec0 = Game.prototype.ecoExec;
  Game.prototype.ecoExec = function (p, c, q) {
    switch (c.k) {
      case 'fit': return this.setFit(p, c.s | 0, within(c.c | 0, 0, 3), c.f);
      case 'take': return this.takeGun(p, c.s | 0);
      case 'cas': return this.buyCas(p, +c.n || 1);
      case 'calm': { const u = this.fieldBy(p, c.s | 0); if (!u) return 'Kein eigener Flugplatz'; u.calm = c.y ? 1 : 0; return ''; }
    }
    return exec0.call(this, p, c, q);
  };
})(globalThis.G = globalThis.G || {});
