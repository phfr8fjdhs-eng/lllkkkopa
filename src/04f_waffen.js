(function (G) {
  'use strict';
  // «Rework», plan 8 step 2: the weapons and what answers them (26.12.2026, doku/welt.md, «Waffen und Antworten»).
  // Only with game.eco, as 04d and 04e, which it builds on.
  //   ships      two destroyers, normal and against planes (u.fit 'luft'); submarines with the missiles they were built or
  //              refitted with (u.wp)
  //   fighters   (26.12.2026, Lenno: «a jet for 140 million must not fly off by itself and get lost») three tasks. By
  //              themselves they only defend: at most A_.guard of a field are up, against what comes at the own land, ships
  //              or the field. On order they strike what is marked (raid): a building near the coast or the border, any ship.
  //              Or they circle over a place (f.post): air cover and support for the fighting below (at.air, at.airD).
  //              Their missiles are cruise missiles with one target (u.agm, u.tgt), u.w says which kind
  //   stealth    hides from the flak and the fighters until deep radar or a flying radar sees it (spots)
  //   gun        the third air defence (SAM class 3): short reach, fires bursts, quick to set up, can be taken back
  //   ground     A-10 (UT.CAS): a pair is sent to circle over a fight, hits troops, tanks and trenches
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, within = G.within;
  const A_ = G.WAFFEN = {
    // 30.12.2026 (Lenno: «atom and hydrogen bombs much more destructive»): share of its levels a building loses below level 5,
    // from 5 to 9, of the levels above 10, and what part of it at the edge of the blast; troops nukeKill x as many;
    // radii inner and outer (OpenFront fields)
    nukeKill: 1.7,
    blast: { atom: [17, 38], hydro: [105, 135], head: [13, 20] },
    // ships: the air defence destroyer costs so much of a normal one; what cruise and atomic missiles add to the price of a submarine
    aaShip: 1.3, subCru: 0.25, subAtom: 0.75,
    // on-board flak: every n ticks one shot, chance to hit, reach (tiles x S)
    flak: { luft: [12, 0.6, 62], aegis: [8, 0.65, 86], cv: [14, 0.55, 50] }, self: 0.2, verbR: 40, verb: 1.25,
    // fighters' missiles: reach by level of «Fernangriff» (tiles x S), share of the levels of a building, damage to a ship
    agmR: [40, 70, 100, 135], asmR: [90, 110, 140, 180], asm: 380, asmK: [1, 1.4, 1.9, 2.5], shot: 1e6, agmShot: [3e6, 10e6, 16e6, 24e6], pair: 2,   // shot: a fighter's missiles a sortie (29.12.2026, Lenno: «gekauft, dann viel billiger im Einsatz»: 1 instead of 3 Mio)
    // Every plane has a value for its radar and one for its stealth, 0 to 10, by model (28.12.2026, Lenno: «gib jedem einen
    // Radarwert … jedem einen Tarnwert, das gibt eine Nähe»). Stealth: air defence sees it at 10 % less of its reach per
    // point. Radar: in the air it finds enemy planes within eyeR x radar (tiles x S), stealth takes off half as much there.
    // Who is found, or seen by a satellite with a radar, keeps only half of its stealth against that realm's air defence (src/04m_luft.js)
    eye: { 23: [[1, 0], [2, 0], [4, 3], [4, 4]], 24: [[2, 7], [5, 8], [7, 9]], 25: [[7, 4]], 26: [[2, 1], [4, 2], [6, 1], [8, 7], [10, 9]], 29: [[1, 3]] },
    eyeR: 17, awacs: 3,
    autoR: 45, autoT: 260,          // flak against fighters; ships struck by themselves
    duel: 1.6, home: 1.15,                                         // every model beats the one before 1.6 to 1; who defends is a little better
    land: { r: 180, t: 260, aimT: 150, cost: 4e6 },     // ships against the coast: destroyer, battleship
    // the gun: price, reach, ticks between bursts, chance to hit
    spy: { min: 3e6, part: 0.3, most: 2 },                          // price: so many minutes of the other's income, at least; spies of one realm at once
    radar: { ship: 150, lead: 1.15, sea: 1.8 },                     // radar ship: how far it sees (tiles x S); air defence in a radar's circle reaches so much farther; stations see so much farther over water
    gun: { price: [25e6, 5e6], r: 26, lv: 1.6, t: 12, hit: 0.25, hit3: 0.5, laser: 0.95, shot: 150000, back: 0.8, best: 0.5 },   // (best: against the newest cruise missiles)
    // 27.12.2026 (Lenno: «everything that is shot down costs, always»): what a ship's shot costs, by what it fires
    seaShot: { sm: 2.5e6, ram: 1e6, gun: 150000 },
    high: [0.12, 0.25],                                            // air defence and radar on hills, on mountains: so much farther than in the plain
    cas: { wide: 1.4, more: 1.15, stay: 450, every: 40, load: 0.12, tank: 0.2, dig: 0.04, tough: 0.55 },   // A-10: ticks over the place and between two runs; what a run takes: troops (x a cluster bomb), tanks, trench; how well a hit brings it down
    // the fighters as they are in reality (26.12.2026, Lenno: «different ranges, look what there is»): how far they fly from
    // their field: G.WEITE in src/04s_weite.js) and how well they turn in a dogfight, by model: F-4, F-16, F-15E, F-22, F-47
    jet: { turn: [0.9, 1.15, 0.95, 1.1, 1] },
    dog: [200, 300], bvr: 0.3,                                      // ticks a dogfight lasts; how many end with the first missile from afar
    drop: [16, 16, 20],                                            // a fighter's missile (first, against ships, long range) is let go at least so many ticks of its own flight before the target, and flies as long: it leaves the plane at the plane's pace
    fly: 20,                                                       // a missile at one target is at least so many ticks under way, else nobody sees it
    guard: 2, guardR: 45,                                          // fighters of a field up by themselves at once; how near its field one goes for anything (tiles x S)
    // What each model is good for against the ground (27.12.2026, Lenno: «jets should bomb too, as in reality»), by model:
    // what bombers and stealth planes carry (how far they fly: G.WEITE in src/04s_weite.js). The Nighthawk is a
    // small stealth jet with two bombs, the Spirit a bomber for the deepest targets
    bombs: { 23: [1, 1.15, 1.3, 1.45], 24: [0.6, 1.15, 1.3] },
    cap: { every: 350, stay: 220, once: 900, see: 24, sup: 44 },              // over a place (f.post): ticks between two pairs, over the place, how far they see, how far they help the front
    air: [0.3, 0.12, 0.12],                                        // a pair over an attack: trenches hold less, the attack is faster; over the own land: the attacker is slower
    kill: [9, 22]                                                       // ticks a ship's missile needs to what it shoots down: at least, at most (what is slow: until it is across the circle)
  };
  const JET = A_.jet, jet = function (u, k) { return JET[k][within((u.mk || 1) - 1, 0, 4)]; };
  const jet0 = function (l, mk) { return l[within((mk || 1) - 1, 0, l.length - 1)]; };
  const lv = function (g, p, id) { return p ? g.lineLv(p, id) : 0; };
  // ---------- prices ----------
  const base0 = Game.prototype.ecoBase;
  Game.prototype.ecoBase = function (p, type, cls, i) {
    if (type === UT.SAM && cls === 3) return (A_.gun.price[0] + A_.gun.price[1] * (this.classLv(p, type, 3) + (i || 0)));
    let c = base0.call(this, p, type, cls, i);
    if (type === UT.SAM && !cls) c -= W_.sam[1] * this.classLv(p, type, 3);
    return c;
  };
  const slots0 = Game.prototype.airSlots, seen0 = Game.prototype.subSeen, aam0 = Game.prototype.aamR, range0 = Game.prototype.samRange;
  // a branch of its own for each of the three goods arms are made of
  const GOOD_LINE = { oel: 'raff', stahl: 'huette', elek: 'chip' };
  Game.prototype.goodMul = function (p, good) { const l = GOOD_LINE[good]; return l ? 1 + 0.25 * this.lineLv(p, l) : 1; };
  Game.prototype.airSlots = function (u) { return slots0.call(this, u) + (u.type === UT.WARSHIP ? 2 * this.lineLv(u.owner, 'deck') : 0); };
  Game.prototype.aamR = function (p, mk) { return aam0.call(this, p, mk) * (1 + 0.25 * this.lineLv(p, 'aam')); };
  // A radar (station or ship) leads the air defence in its circle: it reaches farther. u.rad is set once a second (radarTick).
  // How much farther it sees and fires from where it stands: over a hill it looks, in the plain the hill hides low flyers
  Game.prototype.highMul = function (t) { const m = t >= 0 && this.map.land[t] ? this.map.mag[t] : 0; return 1 + (m >= 20 ? A_.high[1] : m >= 10 ? A_.high[0] : 0); };
  const see0 = Game.prototype.radarRange;
  Game.prototype.radarRange = function (u) { return this.eco && u.type === UT.WARSHIP ? Math.round(A_.radar.ship * this.S * (this.has(u.owner, 'auf2') ? 1.5 : 1)) : this.eco ? Math.round(see0.call(this, u) * this.highMul(u.tile)) : see0.call(this, u); };
  G.isRadar = function (u) { return (u.type === UT.SAM && u.cls === 2 && u.built) || (u.type === UT.WARSHIP && u.cls === 5); };
  Game.prototype.radarTick = function () {
    for (const p of this.players) {
      if (!p || !p.alive || p.type === PT.BOT) continue;
      const l = []; for (const u of p.units) if (u.active && G.isRadar(u)) l.push([u.x, u.y, Math.pow(this.radarRange(u), 2)]);
      for (const u of p.units) if ((u.type === UT.SAM && u.cls !== 2) || u.type === UT.WARSHIP) { let k = 0; for (const r of l) if ((u.x - r[0]) * (u.x - r[0]) + (u.y - r[1]) * (u.y - r[1]) <= r[2]) { k = 1; break; } if ((u.rad | 0) !== k) u.rad = k; }
    }
  };
  // Spies (2.1.2027, Lenno: «ein Radar bringt nichts, weil man überall Spione machen kann»): a spy tells what a realm is worth
  // and where its buildings stand, air defence too (3.1.2027, Lenno: «die Luftabwehr ist das Einzige, was man sehen will»), for
  // a while. What moves (troops, planes, ships) shows a radar, for good, or a jet or recon plane. Two at once at most, and the price goes with the size of the realm spied on
  const spy0 = Game.prototype.sendSpy;
  Game.prototype.spyPrice = function (p, q) { return this.eco ? Math.round(Math.max(A_.spy.min, (q.income || 0) * 60 * A_.spy.part) * (this.has(p, 'spy2') ? 0.5 : 1) / 1e5) * 1e5 : this.px(G.LANG.spyCost) * (this.has(p, 'spy2') ? 0.5 : 1); };
  Game.prototype.spyOut = function (p) { let n = 0; if (p.spy) for (const k in p.spy) { const q = this.players[k]; if (q && q.alive && p.spy[k] > this.ticks) n++; } return n; };
  Game.prototype.spyWhy = function (p, q) { return !q.alive ? 'Nicht möglich' : this.spying(p, q) ? 'Dein Spion ist schon dort' : this.spyOut(p) >= A_.spy.most ? 'Du hast schon ' + A_.spy.most + ' Spione im Einsatz' : p.gold < this.spyPrice(p, q) && !this.opts.infiniteGold ? 'Zu wenig Gold' : ''; };
  Game.prototype.sendSpy = function (p, q) {
    if (!this.eco) return spy0.call(this, p, q);
    const w = this.spyWhy(p, q), t = G.LANG.spyTicks * (this.has(p, 'spy2') ? 2 : 1); if (w) return w;
    this.spend(p, 'arms', this.spyPrice(p, q)); (p.spy || (p.spy = {}))[q.id] = this.ticks + t;
    if (p === this.human) this.say('Spion in ' + q.name + ': ' + Math.round(t / 600) + ' Minuten lang siehst du alle Gebäude, auch die Flugabwehr, dazu Wirtschaft und Forschung. Truppen und Flugzeuge zeigt nur ein Radar oder ein Aufklärer', 'good');
    if (q === this.human) this.say(p.name + ' spioniert dich aus', 'warn');
    return '';
  };
  Game.prototype.samRange = function (u) {
    if (!this.eco) return range0.call(this, u);
    const k = (u.rad ? A_.radar.lead : 1) * this.highMul(u.tile);
    if (u.cls === 3) return Math.round((A_.gun.r + A_.gun.lv * (u.level - 1)) * this.S * this.reach * (this.lineLv(u.owner, 'kanone') > 1 ? 1.3 : 1) * k);
    return Math.round(range0.call(this, u) * k);
  };
  // ---------- radar and stealth ----------
  const eyeOf = function (type, mk) { const l = A_.eye[type]; return l ? l[within((mk || 1) - 1, 0, l.length - 1)] : null; };
  G.planeEye = eyeOf;
  // how far a plane sees others with its radar, tiles
  Game.prototype.radarOf = function (p, type, mk) { const e = eyeOf(type, mk); return e ? (e[0] + (this.lineLv(p, 'awacs') ? A_.awacs : 0)) * A_.eyeR * this.S * this.reach : 0; };
  Game.prototype.isStealth = function (n) { const e = eyeOf(n.type, n.mk); return !!e && e[1] > 6; };
  // Does p know where plane n is? With a satellite and one radar always (p.sat), else while a plane of his has it on its radar (n.lit)
  Game.prototype.located = function (p, n) { return !!p && (!!p.sat || (!!n && !!n.lit && n.lit.indexOf(p.id) >= 0)); };
  // Who has whom on the radar, twice a second: every plane in the air looks round itself
  Game.prototype.eyes = function () {
    if (this.ticks % 50 === 0) for (const p of this.players) if (p && p.alive && p.type !== PT.BOT) { const on = this.has(p, 'auf5') && p.units.some(function (u) { return u.type === UT.SAM && u.cls === 2 && u.built; }); if (on !== !!p.sat) p.sat = on; }
    if (this.ticks % 5 || !this.nukes.length) return;
    const l = []; for (const n of this.nukes) if (n.active && G.isPlane(n.type) && !(n.delay > 0)) l.push(n);
    for (const n of l) {
      let by = null;
      for (const u of l) {
        if (u.owner === n.owner || u.owner.sat || (by && by.indexOf(u.owner.id) >= 0)) continue;
        const e = eyeOf(n.type, n.mk), r = this.radarOf(u.owner, u.type, u.mk) * (1 - 0.05 * (e ? e[1] : 0)), dx = n.x - u.x, dy = n.y - u.y;
        if (dx * dx + dy * dy <= r * r && this.hostile(n.owner, u.owner)) (by || (by = [])).push(u.owner.id);
      }
      if (by ? !n.lit || by.join() !== n.lit.join() : !!n.lit) n.lit = by;
    }
  };
  const eyeTick0 = Game.prototype.ecoTick;
  Game.prototype.ecoTick = function () { eyeTick0.call(this); this.eyes(); };
  const can0 = Game.prototype.ecoCan, samCan0 = Game.prototype.samCan;
  Game.prototype.samCan = function (u, type) { return this.eco && type === UT.FIGHTER && u.cls !== 2 ? u.cls !== 1 : samCan0.call(this, u, type); };
  Game.prototype.ecoCan = function (u, type) {
    if (u.cls !== 3) return can0.call(this, u, type);
    return type === UT.CRUISE || type === UT.SRBM || type === UT.FIGHTER || type === UT.CAS;   // (only what flies low, not a bomber high up)
  };
  // What a fighter of p goes up for: planes only (27.12.2026; missiles belong to the air defence): bombers, scouts, fighters
  // on a strike; stealth only when p sees it
  Game.prototype.canHunt = function (p, n) {
    const t = n.type;
    if (t === UT.STEALTH) return this.located(p, n);
    if (t === UT.FIGHTER) return !!n.job && !n.leg && (!this.isStealth(n) || this.located(p, n));
    return t === UT.BOMBER || t === UT.RECON || t === UT.CAS;
  };
  // Shots of the air defence have a line of their own among the expenses
  Game.prototype.shotCost = function (p, c) { if (c > 0 && !(p.type === PT.HUMAN && this.opts.infiniteGold)) this.spend(p, 'shot', Math.min(Math.max(0, p.gold), c)); };
  // n goes down where it is (hit by a gun, a ship's flak or in a duel)
  Game.prototype.knockDown = function (n, by, p) {
    if (G.isPlane(n.type)) this.fx.push({ k: 'crash', id: n.id, x: n.x, y: n.y, dx: n.dx - n.sx, dy: n.dy - n.sy, t: n.type, p: n.owner.id, by: p.id });
    else this.fx.push({ k: 'pop', id: n.id, t: n.type, x: n.x, y: n.y, air: 0 });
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

  // the blasts of the atomic weapons with «Rework» (called while the game is set up)
  Game.prototype.ecoBlast = function () { const R = this.R, S = this.S; for (const k in A_.blast) { const b = A_.blast[k]; R[k + 'In'] = Math.max(R[k + 'In'], Math.round(b[0] * S)); R[k + 'Out'] = Math.max(R[k + 'Out'], Math.round(b[1] * S)); } };
  // ---------- what a ship carries ----------
  // 30.12.2026 (Lenno: «genau zwei Varianten», nothing to choose on a single ship any more): a destroyer is bought as one
  // of two ships. The normal one has guns and, once researched, U-Jagd and land attack missiles; the air defence one
  // (u.fit 'luft', ship class 4 in an order to build) shoots down planes and missiles and has machine guns and a gun of
  // its own. A battleship has land missiles once researched. A submarine keeps what it was built with (u.wp: 1 cruise,
  // 2 atomic missiles): new weapons come on board in the port, with the refit (refitAsk). (An old outfit 'jagd' or
  // 'land' on a destroyer still counts, as in scenes.)
  Game.prototype.subArms = function (p) { return (this.lineLv(p, 'ubk') > 0 ? 1 : 0) | (this.lineLv(p, 'ubatom') > 0 ? 2 : 0); };
  G.subPrice = function (wp) { return 1 + (wp & 1 ? A_.subCru : 0) + (wp & 2 ? A_.subAtom : 0); };
  Game.prototype.fitHas = function (u, f) {
    const o = u.fit || '', c = u.cls || 0;
    if (!this.eco) return o === f;
    if (c === 0) return f === 'luft' ? o === 'luft' : o !== 'luft' && (o === f || (f === 'jagd' && this.has(u.owner, 'Lujagd1')) || (f === 'land' && this.has(u.owner, 'Lseel1')));
    if (c === 2) { const w = u.wp === undefined ? this.subArms(u.owner) : u.wp; return f === 'cru' ? !!(w & 1) : f === 'atom' ? !!(w & 2) : false; }
    return o === f || (c === 1 && f === 'land' && this.has(u.owner, 'Lseel1'));
  };
  // the name of a warship by what it is
  G.shipName = function (u) { return !u.cls && u.fit === 'luft' ? 'Flugabwehr-Zerstörer' : u.cls === 2 && u.wp & 2 ? 'Atom-U-Boot' : G.SHIP_CLASS[u.cls || 0].name; };
  const build0 = Game.prototype.build;
  Game.prototype.build = function (p, type, tile, cls, fresh, pick) {
    const u = build0.call(this, p, type, tile, cls, fresh, pick);
    if (u && this.eco && type === UT.WARSHIP) {
      const port = u.fromStore, k = u.cls || 0; u.fit = k === 4 ? 'luft' : ''; if (k === 4) { u.cls = 0; u.mk = this.bestMk(p, type, 0); u.hp = this.shipFull(u); }
      if (k === 2) u.wp = this.subArms(p);
      if (port) { const l = port.fits || [], i = l.findIndex(function (e) { return e[0] === k; }); if (i >= 0) { u.mk = l[i][2]; if (k === 2) u.wp = l[i][3] | 0; u.hp = this.shipFull(u); l.splice(i, 1); } u.fromStore = null; }
    }
    if (u && this.eco && type === UT.SAM && u.cls === 3) u.buildEnd = this.ticks + (this.opts.instantBuild ? 0 : 60);
    return u;
  };
  // damage of a warship's shot at tg, by what it is
  Game.prototype.fitMul = function (u, tg) {
    const f = u.fit || '', sub = tg.type === UT.WARSHIP && tg.cls === 2;
    if (!u.cls) return f === 'luft' ? 0.9 : sub && this.fitHas(u, 'jagd') ? 2 : 1.2;
    if (u.cls === 2) return this.lineLv(u.owner, 'torp') ? 1.3 : 1;
    return 1;
  };
  Game.prototype.subShow = function (u) { return G.LANG.subShow * (this.eco && this.lineLv(u.owner, 'torp') > 1 ? 0.5 : 1); };
  Game.prototype.subSeen = function (v, p) {
    if (!this.eco || v.cls !== 2) return seen0.call(this, v, p);
    if (seen0.call(this, v, p)) return true;
    const r = 2 * G.LANG.sonarR * this.S * this.reach * (this.can(v, 'ub2') ? G.LANG.subQuiet : 1);
    for (const w of p.units) if (w.type === UT.WARSHIP && this.fitHas(w, 'jagd') && (w.x - v.x) * (w.x - v.x) + (w.y - v.y) * (w.y - v.y) <= r * r) return true;
    return false;
  };
  // what a submarine fires: by its outfit
  const sub0 = Game.prototype.subCan;
  Game.prototype.subCan = function (p, type, u) {
    if (!this.eco) return sub0.call(this, p, type, u);
    const cru = this.lineLv(p, 'ubk') > 0, atom = this.lineLv(p, 'ubatom') > 0;   // (which boat has them on board: fitHas)
    if (u) return type === undefined || type === UT.CRUISE ? cru && this.fitHas(u, 'cru') : (type === UT.ATOM || type === UT.HYDRO) && atom && this.fitHas(u, 'atom') && this.has(p, type === UT.ATOM ? 'atom' : 'hydro');
    if (type === undefined) return cru;
    if (type === UT.CRUISE) return cru;
    if (type === UT.ATOM || type === UT.HYDRO) return atom && this.has(p, type === UT.ATOM ? 'atom' : 'hydro');
    return false;
  };
  // On-board flak: a destroyer fitted out for it, a carrier with «Schutzschirm»; the others have one try at each missile
  const flak0 = Game.prototype.shipFlak;
  Game.prototype.shipFlak = function (u) {
    if (!this.eco || u.cls === 4) { flak0.call(this, u); return; }
    if (!this.nukes.length) return;
    const p = u.owner, f = u.fit || '', cv = u.cls === 3;
    if (cv && !this.lineLv(p, 'verb')) return;
    const F = f === 'luft' ? this.lineLv(p, 'aegis') > 1 ? A_.flak.aegis : A_.flak.luft : cv ? A_.flak.cv : null;
    if (F ? u.flakAt > this.ticks : (this.ticks + u.id) % 3) return;
    const r = this.flakOf(u), r2 = r * r;
    for (const n of this.nukes) {   // (2.1.2027: how far first: hundreds of ships asked every flying thing of the world for its kind, a fifth of what the fleets cost)
      const d2 = (n.x - u.x) * (n.x - u.x) + (n.y - u.y) * (n.y - u.y); if (d2 > r2) continue;
      if (!n.active || n.owner === p || !(n.type === UT.CRUISE || n.type === UT.BOMBER || n.type === UT.CAS || G.lowFly(n.type) || (n.type === UT.FIGHTER && n.job && !n.leg))) continue;
      if (n.doomT) continue;
      if (G.isPlane(n.type) ? !this.hostile(n.owner, p) : this.friendly(n.owner, p)) continue;
      if (G.isPlane(n.type)) { const k = this.ecoSeen(n.type, n.owner, p, n, u); if (d2 > r2 * k * k) continue; }
      if (n.tried && n.tried.indexOf(u.id) >= 0) continue;   // one try at each, as every air defence
      let c = F ? F[1] : A_.self; if (this.guarded(u)) c *= A_.verb; if (n.low) c *= 0.5;
      if (F) u.flakAt = this.ticks + 2; (n.tried || (n.tried = [])).push(u.id);
      this.shotCost(p, !F ? A_.seaShot.gun : cv ? A_.seaShot.ram : A_.seaShot.sm);
      const hit = this.rng.next() < c;
      // what it defends itself with: every ship has a rapid gun for the last moment; one for air defence sends missiles, a
      // carrier small ones. A missile takes its time to get there, a gun does not
      const w = !F ? '' : cv ? 'ram' : this.lineLv(p, 'aegis') > 1 ? 'sm6' : 'sm2', left = Math.max(1, Math.floor((1 - n.prog) * n.dist / n.speed)), t = w ? Math.min(Math.max(A_.kill[0], Math.min(A_.kill[1], Math.round(1.6 * r / n.speed))), left - 1) : 0;
      this.fx.push({ k: 'burst', x: u.x, y: u.y, tx: n.x, ty: n.y, beam: 0, hit: hit ? 1 : 0, p: p.id, u: u.id, w: w, n: n.id, d: t });
      if (hit && t > 0) { n.doomT = this.ticks + t; n.doomU = u.id; n.doomP = p.id; } else if (hit) this.knockDown(n, u, p);
      return;
    }
  };
  // how far its flak reaches, 0: none worth a circle
  Game.prototype.flakOf = function (u) { const p = u.owner, F = u.cls === 4 ? null : u.fit === 'luft' ? this.lineLv(p, 'aegis') > 1 ? A_.flak.aegis : A_.flak.luft : u.cls === 3 && this.lineLv(p, 'verb') ? A_.flak.cv : null; return (F ? F[2] : 22) * this.S * this.reach * this.shipUp(u, 'flak'); };
  // Does u sail with a carrier under «Schutzschirm»?
  Game.prototype.guarded = function (u) {
    if (!this.lineLv(u.owner, 'verb')) return false;
    const r = A_.verbR * this.S;
    for (const v of u.owner.units) if (v.type === UT.WARSHIP && v.cls === 3 && (v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y) <= r * r) return true;
    return false;
  };
  // A ship with land attack missiles: now and then one at an enemy building in reach, what is dangerous first
  const RANK = function (v) { return v.type === UT.SILO || v.type === UT.SAM ? 0 : v.type === UT.PORT || v.type === UT.DEFENSE ? 1 : 2; };
  Game.prototype.landR = function (u) { return A_.land.r * this.S * this.reach * (this.lineLv(u.owner, 'seel') > 1 ? 1.4 : 1) * (u.cls ? 1.15 : 1) * this.shipUp(u, 'land'); };
  // what such a shot costs: a newer ship fires more at once and takes more levels (G.BOMBEN.shipMk)
  Game.prototype.landCost = function (u) { return Math.round(A_.land.cost * (1 + G.BOMBEN.shipMk * ((u.mk || 1) - 1))); };
  // For the menus: what one shot of a ship at a building on land does and costs: [levels, gold], null where it has none
  G.landShot = function (g, p, cls, mk) { return g.eco && cls < 2 && g.has(p, 'Lseel1') ? [g.bombLv(p, UT.CRUISE, mk, cls), g.landCost({ mk: mk })] : null; };
  // The order: ships l fire at the enemy building near tile
  Game.prototype.fireAt = function (p, l, tile) {
    const tg = tile >= 0 && tile < this.N ? this.structNear(tile, 4) : null; if (!tg || !tg.built || tg.owner === p || this.friendly(tg.owner, p)) return 'Tippe auf ein feindliches Gebäude';
    if (!this.mayWar(p, tg.owner)) return this.lockWhy(p);
    let n = 0, far = 0, bare = 0;
    for (const u of p.units) if (u.type === UT.WARSHIP && u.active && l.indexOf(u.id) >= 0) { if (!this.fitHas(u, 'land')) bare++; else if (Math.hypot(tg.x - u.x, tg.y - u.y) > this.landR(u)) far++; else { u.aim = tg.tile; u.aimOne = 0; n++; } }
    if (n) { this.declareWar(p, tg.owner); return ''; }
    return far ? 'Zu weit weg: fahre näher an die Küste' : bare ? 'Keine Landraketen an Bord: im Hafen ausrüsten' : 'Kein Schiff gewählt';
  };
  Game.prototype.shipLand = function (u) {
    if (!u.owner.war || u.landAt > this.ticks || !this.fitHas(u, 'land')) return;
    const p = u.owner, r = this.landR(u); let best = null, bs = Infinity;
    if (u.aim) {   // the target it was given: until it is gone
      const t = this.structAt.get(u.aim); if (!t || !t.active || !t.built || t.owner === p || !this.atWar(p, t.owner)) { u.aim = 0; if (p === this.human) this.say('Ziel ausgeschaltet, das Schiff wartet auf ein neues', 'good'); return; }
      if (Math.hypot(t.x - u.x, t.y - u.y) > r) return;
      best = t;
    } else if (!(this.preyOn(u) & G.PREY.coast)) return;   // (src/04o_flotte.js)
    if (p.gold < this.landCost(u)) return;
    if (!best) for (const q of this.warsOf(p)) for (const v of q.units) {
      if (v.type > UT.CLOAK || !v.built) continue;
      const d = Math.hypot(v.x - u.x, v.y - u.y); if (d > r) continue;
      const s = RANK(v) * 1000 + d; if (s < bs) { bs = s; best = v; }
    }
    if (!best) { u.landAt = this.ticks + 60; return; }
    u.landAt = this.ticks + (u.aim ? A_.land.aimT : A_.land.t);
    this.spend(p, 'arms', this.landCost(u));
    if (u.aimOne) { u.aim = 0; u.aimOne = 0; }   // (a planned strike: one shot)
    this.missile(p, u.x, u.y, best, this.bombLv(p, UT.CRUISE, u.mk, u.cls | 0), 0, u);
    this.fx.push({ k: 'launch', x: u.x, y: u.y, mine: p === this.human });
  };

  // ---------- fighters: strikes ----------
  const isShip = function (v) { return v.type === UT.WARSHIP || v.type === UT.TRANSPORT || v.type === UT.TRADE; };
  // A missile from (x, y) at one target tg, a building (share: levels it loses) or a ship (dmg)
  Game.prototype.missile = function (p, x, y, tg, share, dmg, from) {
    const m = this.newUnit(UT.CRUISE, p, from.tile);
    m.x = m.sx = x; m.y = m.sy = y; m.dx = tg.x; m.dy = tg.y; m.dst = tg.tile; m.dist = Math.max(1, Math.hypot(tg.x - x, tg.y - y));
    m.prog = 0; m.speed = Math.min(this.R.nukeSpeed * 1.5, m.dist / (from.type !== UT.FIGHTER ? A_.fly : dmg ? A_.drop[1] : A_.drop[Math.max(0, this.lineLv(p, 'agm') - 1)])); m.tid = tg.owner.id; m.sam = false; m.delay = 0; m.tgt = tg; m.agm = share; m.dmg = dmg;
    // how it flies and hits (src/06q_flug.js, F.shot): 1 skims the sea, 2 a bomb that glides (before «Fernangriff»), 3 a missile with an engine, 4 up out of a ship and low over land
    m.by = from.id; m.w = dmg ? 1 : from.type === UT.WARSHIP ? 4 : this.lineLv(p, 'agm') ? 3 : 2; if (dmg) { m.kl = this.lineLv(p, 'asm'); if (m.kl > 1) m.low = 1; }
    if (!dmg && this.lineLv(p, 'agm') > 2 && from.type === UT.FIGHTER) m.low = 1;
    this.addUnit(m);
    return m;
  };
  // A ship's missile has reached n
  Game.prototype.doomed = function (n) {
    if (!n.doomT || this.ticks < n.doomT) return false;
    const p = this.players[n.doomP]; let by = null; if (p) for (const w of p.units) if (w.id === n.doomU) by = w;
    n.doomT = 0; if (!p || !by) return false; this.knockDown(n, by, p); return true;
  };
  const plane0 = Game.prototype.tickPlane;
  Game.prototype.tickPlane = function (u) { if (u.doomT && this.doomed(u)) return; plane0.call(this, u); };
  const nuke0 = Game.prototype.tickNuke;
  Game.prototype.tickNuke = function (u) {
    if (u.doomT && this.doomed(u)) return;
    const tg = u.tgt;
    if (!tg) { nuke0.call(this, u); return; }
    if (isShip(tg) && tg.active) {   // it follows the ship
      const dx = tg.x - u.x, dy = tg.y - u.y, d = Math.hypot(dx, dy);
      if (d > u.speed) { u.x += dx / d * u.speed; u.y += dy / d * u.speed; u.sx = u.x; u.sy = u.y; u.dx = tg.x; u.dy = tg.y; u.prog = 0; u.dist = Math.max(1, d - u.speed); return; }
      this.removeUnit(u); this.fx.push({ k: 'shiphit', x: tg.x, y: tg.y, dx: dx, dy: dy, sv: tg.id });
      if (tg.type === UT.WARSHIP) this.shellHit(u.owner, tg, u.dmg, true); else this.sink(u.owner, tg);
      return;
    }
    u.prog += u.speed / u.dist;
    if (u.prog < 1) { u.x = u.sx + (u.dx - u.sx) * u.prog; u.y = u.sy + (u.dy - u.sy) * u.prog; return; }
    this.removeUnit(u);
    if (tg.active && !this.friendly(tg.owner, u.owner)) this.structHitBy(tg, u.owner, u.agm * G.hardOf(tg) / Math.max(1, tg.level));
    this.fx.push({ k: 'boom', x: u.dx, y: u.dy, r: Math.max(2, Math.round(3 * this.S)), t: UT.CRUISE, bombs: true, w: u.w });
  };
  // A missile has hit a troop boat or a merchant: it goes down with what is on it
  Game.prototype.sink = function (by, tg) {
    const h = this.human, was = tg.owner, boat = tg.type === UT.TRANSPORT; if (was === by || this.friendly(was, by)) return;
    this.fx.push({ k: 'shipboom', x: tg.x, y: tg.y, a: tg.ang || 0 }); this.removeUnit(tg);
    const what = boat ? 'Truppenboot mit ' + G.fmtTroops(tg.troops) + ' Truppen' : 'Handelsschiff';
    if (was === h) this.say('Dein ' + what + ' wurde von ' + by.name + ' versenkt', 'bad'); else if (by === h) this.say(what + ' von ' + was.name + ' versenkt', 'good');
  };
  // What a strike at tile would go for: the enemy ship nearest to it, else the building; null: nothing there
  Game.prototype.raidTarget = function (p, tile) {
    const W = this.W, x = tile % W, y = (tile / W) | 0; let best = null, bs = Infinity;
    const far = 14 * this.S * this.reach, near = 9 * this.S * this.reach, foe = function (g, v) { return v.owner !== p && !g.friendly(v.owner, p); };
    // the nearest to the click; ships move, so they are easier to hit
    for (const v of this.seaNear(x, y, far)) if (v.active && foe(this, v) && this.subSeen(v, p)) { const d = Math.hypot(v.x - x, v.y - y) * (v.type === UT.WARSHIP ? 0.5 : 0.6); if (d < bs) { bs = d; best = v; } }
    for (const v of this.structAt.values()) if (v.active && v.built && foe(this, v)) { const d = Math.hypot(v.x - x, v.y - y); if (d < bs && d <= near) { bs = d; best = v; } }
    return best;
  };
  const check0 = Game.prototype.ecoPlaneCheck;
  Game.prototype.ecoPlaneCheck = function (p, type, tile, pick, res) {
    check0.call(this, p, type, tile, pick, res);
    if (type !== UT.FIGHTER) return;
    const tg = this.raidTarget(p, tile);
    if (!tg) {   // nothing to strike there: they circle over it (f.post)
      const o = this.players[this.owner[tile]]; res.post = true; res.cost = (res.buy ? res.cost : 0) + (this.jagd || (p.type === PT.HUMAN && this.opts.infiniteGold) ? 0 : A_.shot);
      if (o && o !== p && !this.friendly(p, o) && !this.atWar(p, o)) { res.ok = false; res.why = 'Mit ' + o.name + ' bist du nicht im Krieg'; }
      else if (res.silo && res.why === 'Zu wenig Gold' && !res.buy && p.gold >= res.cost) { res.ok = true; res.why = ''; }
      return;
    }
    if (tg.owner && !this.mayWar(p, tg.owner)) { res.ok = false; res.why = this.lockWhy(p); return; }
    res.raid = tg;
    if (res.silo && !res.buy) { const n = Math.min(A_.pair, res.silo.air[UT.FIGHTER] | 0); res.pair = n; }
    if (!isShip(tg) && res.ok && !(p.type === PT.HUMAN && this.opts.infiniteGold)) {   // 2.1.2027: what it fires at a building costs something, a better missile more
      res.cost += (res.pair || 1) * A_.agmShot[this.lineLv(p, 'agm')]; if (p.gold < res.cost) { res.ok = false; res.why = 'Zu wenig Gold'; }
    }
  };
  const launch0 = Game.prototype.launchPlane;
  Game.prototype.launchPlane = function (p, type, field, tile, cls) {
    if (!this.eco || type !== UT.FIGHTER) return launch0.call(this, p, type, field, tile, cls);
    const tg = this.raidTarget(p, tile); let u = null;
    if (!tg) { this.setPost(p, field, tile); field.postMk = G.wantModel(); return field; }
    for (let i = Math.min(A_.pair, field.air[UT.FIGHTER] | 0); i-- > 0;) u = this.raid(p, field, tg, i);
    return u;
  };
  // the pace of a fighter of model mk, fields a tick
  Game.prototype.planeV = function (mk) { return G.WELT.speed[UT.FIGHTER] * this.R.nukeSpeed * (1 + G.STUFEN.speed * ((mk || 1) - 1)); };
  // how far a jet's missiles against ships reach (research «Seezielraketen»)
  Game.prototype.asmR = function (p) { return A_.asmR[this.lineLv(p, 'asm')]; };
  // One fighter leaves field to strike tg; i: its place in the formation
  Game.prototype.raid = function (p, field, tg, i) {
    const S = this.S, ship = isShip(tg), mk = this.fieldMk(field, UT.FIGHTER);
    const al = this.lineLv(p, 'agm'), r = (ship ? this.asmR(p) : A_.agmR[al]) * S * this.reach, least = this.planeV(mk) * A_.drop[ship ? 1 : Math.max(0, al - 1)];
    const d = Math.max(1, Math.hypot(tg.x - field.x, tg.y - field.y)), k = Math.max(0.02, (d - Math.max(r, least)) / d), nx = -(tg.y - field.y) / d, ny = (tg.x - field.x) / d, o = i * 2.2 * S;
    const u = this.newPlane(p, UT.FIGHTER, field, within(Math.round(field.x + (tg.x - field.x) * k + nx * o), 0, this.W - 1), within(Math.round(field.y + (tg.y - field.y) * k + ny * o), 0, this.H - 1));
    u.job = ship ? 'sea' : 'land'; u.tgt = tg; u.tid = tg.owner.id; u.delay = i * 6; u.mk = mk;
    this.takePlane(field, UT.FIGHTER, mk); field.airOut = (field.airOut | 0) + 1; this.burnOil(p, this.oilFlight(UT.FIGHTER, d));
    this.addUnit(u); this.declareWar(p, tg.owner);
    return u;
  };
  const strength = function (g, u, q) { return Math.pow(A_.duel, (u.mk || 1) - 1) * (1 + 0.25 * g.lineLv(u.owner, 'aam')) * jet(u, 'turn') * (g.isStealth(u) && !g.located(q, u) ? 1.5 : 1); };
  // the chance that fighter a (it defends) beats fighter b
  Game.prototype.duelOdds = function (a, b) { const x = strength(this, a, b.owner) * A_.home, y = strength(this, b, a.owner); return x / (x + y); };
  const fight0 = Game.prototype.ecoFighter;
  Game.prototype.ecoFighter = function (u) {
    if (u.dogE) { this.tickDog(u); return; }
    if (!u.job) {
      const n = u.target;
      if (n && n.active && n.type === UT.FIGHTER && !(u.wait > 0)) {
        if (n.dogE || n.leg) { this.planeHome(u); return; }   // (someone else has it, or it has turned for home)
        if (Math.hypot(n.x - u.x, n.y - u.y) <= Math.max(u.speed, this.aamR(u.owner, u.mk)) && this.rng.next() >= A_.bvr) { this.merge(u, n); return; }
      }
      fight0.call(this, u); return;
    }
    if (u.delay > 0) { u.delay--; return; }
    if (u.job === 'cap') { this.patrolFly(u); return; }
    const tg = u.tgt;
    if (!tg || !tg.active) { u.sam = false; this.planeHome(u); return; }
    u.prog += u.speed / u.dist;
    if (u.prog < 1) { u.x = u.sx + (u.dx - u.sx) * u.prog; u.y = u.sy + (u.dy - u.sy) * u.prog; return; }
    u.x = u.dx; u.y = u.dy;
    const p = u.owner, sea = u.job === 'sea', r = (sea ? this.asmR(p) : 0) * this.S * this.reach;
    if (sea && Math.hypot(tg.x - u.x, tg.y - u.y) > r * 1.5) { u.sx = u.x; u.sy = u.y; u.dx = Math.round(tg.x); u.dy = Math.round(tg.y); u.dist = Math.max(1, Math.hypot(u.dx - u.x, u.dy - u.y)); u.prog = 0; return; }   // the ship has sailed on
    const k = 1 + 0.1 * ((u.mk || 1) - 1);
    if (!this.friendly(p, tg.owner)) this.missile(p, u.x, u.y, tg, sea ? 0 : this.bombLv(p, UT.FIGHTER, u.mk), sea ? A_.asm * k * A_.asmK[this.lineLv(p, 'asm')] : 0, u);
    u.sam = false; this.planeHome(u);
  };
  // ---------- dogfights (26.12.2026) ----------
  // The first missile from afar has missed (A_.bvr of the fights end with it): the two meet and turn round each other for some
  // seconds, then one goes down. Who wins is drawn at the start, so that the picture can show him getting behind the
  // other (src/06q_flug.js): dogA, dogE from when to when, dogX, dogY where, dogO the other, dogW 1 for the winner
  Game.prototype.merge = function (u, n) {
    const win = this.rng.next() < this.duelOdds(u, n), T = this.ticks, t = Math.round(A_.dog[0] + this.rng.next() * (A_.dog[1] - A_.dog[0]));
    for (const [a, b, w] of [[u, n, win], [n, u, !win]]) { a.dogA = T; a.dogE = T + t; a.dogO = b.id; a.dogW = w ? 1 : 0; a.dogX = n.x; a.dogY = n.y; a.dogS = a === u ? 1 : -1; }
    u.x = n.x; u.y = n.y; n.sam = true;
  };
  Game.prototype.tickDog = function (u) {
    if (u.dogS < 0) { const h = this.nukes.find(function (e) { return e.id === u.dogO; }); if (!h || !h.active) { u.dogE = 0; u.sam = false; } return; }   // (the hunter keeps the time)
    const n = u.target; if (!n || !n.active) { u.dogE = 0; this.planeHome(u); return; }
    if (this.ticks < u.dogE) return;
    u.dogE = n.dogE = 0; n.sam = false; if (u.dogW) { this.knockDown(n, u, u.owner); this.planeHome(u); } else this.knockDown(u, n, n.owner);
  };
  // A pair on patrol: over its place it circles for a while, then it goes home. What it sees of the enemy it goes for
  Game.prototype.patrolFly = function (u) {
    if (this.jagd && (this.ticks + u.id) % 4 === 0 && (u.prog > 0.25 || u.loit)) {
      const r = A_.cap.see * this.S * this.reach; let best = null, bd = r * r;
      for (const n of this.nukes) {
        if (!n.active || n.sam || n.dogE || n.delay > 0 || n.owner === u.owner || (n.leg && G.isPlane(n.type))) continue;
        const d = (n.x - u.x) * (n.x - u.x) + (n.y - u.y) * (n.y - u.y); if (d < bd && this.canHunt(u.owner, n) && this.hostile(n.owner, u.owner)) { bd = d; best = n; }
      }
      if (best) { u.job = ''; u.target = best; u.wait = 0; best.sam = true; return; }
    }
    if (u.prog < 1) { u.prog += u.speed / u.dist; u.x = u.sx + (u.dx - u.sx) * Math.min(1, u.prog); u.y = u.sy + (u.dy - u.sy) * Math.min(1, u.prog); u.loit = 0; return; }
    u.x = u.dx; u.y = u.dy; if (++u.loit > (this.jagd ? A_.cap.stay : A_.cap.once)) { u.sam = false; this.planeHome(u); }
  };
  const reach0 = Game.prototype.planeReach;
  // how much a bomber or stealth plane carries
  Game.prototype.bombLoad = function (u) { return A_.bombs[u.type] ? jet0(A_.bombs[u.type], u.mk) : 1; };
  Game.prototype.planeReach = function (u, type) { return !this.eco ? reach0.call(this, u, type) : this.modelReach(u, type, this.fieldMk(u, type)); };
  // ---------- what a field does by itself: only defend ----------
  // how many fighters of f are up by themselves
  const upN = function (f) { let n = 0; if (f.airOut > 0) for (const u of f.owner.units) if (u.auto && u.home === f.id && u.type === UT.FIGHTER) n++; return n; };
  // Is n a danger to f's owner? It flies over his land, comes for him or his ships, or is near the field
  const danger = function (g, f, n) {
    const p = f.owner, t = n.tgt; if (n.tid === p.id && !n.leg || t && t.owner === p) return true;
    if (g.owner[(Math.round(n.y) * g.W + Math.round(n.x)) | 0] === p.id) return true;
    const r = A_.guardR * g.S * g.reach; return (n.x - f.x) * (n.x - f.x) + (n.y - f.y) * (n.y - f.y) <= r * r;
  };
  Game.prototype.guards = function (f, n) { return !f.calm && danger(this, f, n) && upN(f) < A_.guard; };
  // An enemy warship close to an airfield or a carrier, or a troop boat on its way here: two fighters go for it by themselves; one stays home
  Game.prototype.autoStrike = function (f) {
    const p = f.owner, T = this.ticks;
    if (!this.jagd || (T + f.id) % 20 || f.calm || f.strikeAt > T || !f.air || !(f.air[UT.FIGHTER] > 2) || !this.inWar(p) || f.still > T || !this.oilOk(p, W_.oilSortie) || T < this.immuneUntil) return;
    const r = Math.min(this.jetRange(f), A_.autoR * this.S * this.reach); let best = null, bs = Infinity;
    for (const v of this.seaNear(f.x, f.y, r)) {
      if (!(v.type === UT.WARSHIP ? !v.docked : v.type === UT.TRANSPORT && v.tid === p.id && !v.retreat) || !v.active || !this.atWar(p, v.owner) || !this.subSeen(v, p)) continue;
      const d = (v.x - f.x) * (v.x - f.x) + (v.y - f.y) * (v.y - f.y); if (d > r * r) continue;
      const s = d * (v.cls === 3 ? 0.3 : v.cls === 1 ? 0.6 : 1); if (s < bs) { bs = s; best = v; }
    }
    if (!best || upN(f)) { f.strikeAt = T + 60; return; }
    f.strikeAt = T + A_.autoT;
    for (let i = 0; i < A_.pair; i++) this.raid(p, f, best, i).auto = 1;
  };
  // ---------- over a place ----------
  Game.prototype.inWar = function (p) { if (p.war) for (const k in p.war) { const q = this.players[k]; if (q && q.alive) return true; } return false; };
  // f.post: the tile a field keeps a pair over as long as there is war; -1 or none: they are home
  Game.prototype.setPost = function (p, f, tile) {
    if (!(tile >= 0)) { f.post = -1; for (const u of p.units) if (u.job === 'cap' && u.home === f.id && !u.leg) { u.sam = false; this.planeHome(u); } return ''; }
    const x = tile % this.W, y = (tile / this.W) | 0; if (!this.flies(f, UT.FIGHTER, this.fieldMk(f, UT.FIGHTER), x, y)) return 'Zu weit für diese Jäger';
    if (f.post === tile) return '';
    f.post = tile; f.capAt = 0; f.capN = 0;   // (who is up already goes there)
    for (const u of p.units) if (u.job === 'cap' && u.home === f.id && !u.leg && !u.dogE && !(u.delay > 0)) { u.sx = u.x; u.sy = u.y; u.dx = x; u.dy = y; u.dist = Math.max(1, Math.hypot(x - u.x, y - u.y)); u.prog = 0; u.loit = 0; }
    return '';
  };
  Game.prototype.patrolSend = function (f) { const g = this; if (f.postMk) G.withModel(f.postMk, function () { g.patrolNow(f); }); else this.patrolNow(f); };
  Game.prototype.patrolNow = function (f) {
    const p = f.owner, T = this.ticks, C = A_.cap;
    if (!(f.post >= 0) || (T + f.id) % 20 || f.still > T || !f.air || (this.jagd && !this.inWar(p)) || !this.oilOk(p, W_.oilSortie) || f.capAt > T) return;
    const x = f.post % this.W, y = (f.post / this.W) | 0, o = this.players[this.owner[f.post]], far = !this.flies(f, UT.FIGHTER, this.fieldMk(f, UT.FIGHTER), x, y, 1.1), d = Math.hypot(x - f.x, y - f.y);
    if (far || (o && o !== p && !this.friendly(p, o) && !this.atWar(p, o))) { f.post = -1; if (p === this.human) this.say('Jäger zurückgerufen: der Platz ist ' + (far ? 'zu weit weg' : 'nicht mehr im Krieg'), 'warn'); return; }
    f.capAt = T + C.every; const e = Math.max(1, d), nx = -(y - f.y) / e, ny = (x - f.x) / e; let up = 0; for (const u of p.units) if (u.job === 'cap' && u.home === f.id && !u.leg) up++;
    // Without interceptors an order is one flight (28.12.2026, Lenno: «der fliegt da rum ein bisschen, braucht Geld, kommt
    // zurück»): one jet, a minute over the place with its radar on, then home, and the field is free again
    if (!this.jagd) {
      if (up) { f.capAt = T + 20; return; }
      if (f.capN) { f.capN = 0; f.post = -1; return; }
      if (!(f.air[UT.FIGHTER] > 0)) { f.post = -1; return; }
      f.capN = 1; f.capAt = T + 20;
    }
    const n = Math.min(2 - up, f.air[UT.FIGHTER] | 0); if (n <= 0) { f.capAt = T + 40; return; }
    for (let i = 0; i < n; i++) {
      const q = (this.jagd ? i - 0.5 : 0) * 5 * this.S, u = this.newPlane(p, UT.FIGHTER, f, within(Math.round(x + nx * q), 0, this.W - 1), within(Math.round(y + ny * q), 0, this.H - 1));
      u.job = 'cap'; u.tid = o && o !== p ? o.id : 0; u.delay = i * 8; u.loit = 0; this.takePlane(f, UT.FIGHTER, u.mk); f.airOut = (f.airOut | 0) + 1; this.addUnit(u);
    }
    this.burnOil(p, n * (this.oilFlight(UT.FIGHTER, d) + 0.4 * W_.oilSortie));   // (and a while in circles)
  };
  // the pairs of p over (x, y), 0 to 1 (one pair is all that helps); where they circle is looked up once a second (p.sup: x, y, …)
  Game.prototype.airOver = function (p, x, y) {
    const t = this.ticks - this.ticks % 10; let l = p.sup;
    if (!l || p.supT !== t) { p.supT = t; l = p.sup = []; if (p.war) for (const u of this.nukes) if (u.job === 'cap' && u.loit > 0 && u.active && !u.leg && !u.dogE && u.owner === p) l.push(u.dx, u.dy); }
    if (!l.length) return 0;
    const r = A_.cap.sup * this.S * this.reach; let n = 0; for (let i = 0; i < l.length; i += 2) if ((l[i] - x) * (l[i] - x) + (l[i + 1] - y) * (l[i + 1] - y) <= r * r) n++;
    return Math.min(1, n / (this.jagd ? 2 : 1));
  };
  const field0 = Game.prototype.ecoField;
  Game.prototype.ecoField = function (f) { field0.call(this, f); this.autoStrike(f); this.patrolSend(f); };
  // a silo of «Erstschlag» reloads faster
  const fire0 = Game.prototype.launch;
  Game.prototype.launch = function (p, type, silo, tile, armed) {
    const u = fire0.call(this, p, type, silo, tile, armed);
    return u;
  };

  // ---------- A-10 Warthog (28.12.2026, Lenno: «sent with a circle like the jets, seen, also how they are shot down») ----------
  // An order sends a pair to a place at the front. They circle there, and every few seconds one flies at the troops below:
  // enemy attacks whose front runs there and troops at home lose men (clusterFall), realms with tanks lose tanks, trenches
  // crumble, the own attack breaks through better (casOver). Slow and low: the gun brings them down first of all
  // (1.1.2027: the A-10C works a wider circle)
  Game.prototype.casR = function (p) { return this.cluR() * (p && this.lineLv(p, 'erdk') > 1 ? A_.cas.wide : 1); };
  const check1 = Game.prototype.ecoPlaneCheck, launch1 = Game.prototype.launchPlane, plane1 = Game.prototype.tickPlane;
  Game.prototype.ecoPlaneCheck = function (p, type, tile, pick, res) {
    check1.call(this, p, type, tile, pick, res);
    if (type !== UT.CAS || !res.ok) return;
    const o = this.players[this.owner[tile]];
    if (!this.map.land[tile]) { res.ok = false; res.why = 'Nur auf Land'; }
    else if (o && o !== p && !this.friendly(p, o) && !this.atWar(p, o)) { res.ok = false; res.why = 'Mit ' + o.name + ' bist du nicht im Krieg'; }
  };
  Game.prototype.launchPlane = function (p, type, field, tile, cls) {
    if (type !== UT.CAS) return launch1.call(this, p, type, field, tile, cls);
    const W = this.W, x = tile % W, y = (tile / W) | 0, o = this.players[this.owner[tile]]; let u = null;
    for (let i = 0, n = Math.min(A_.pair, Math.max(1, this.hangar(field)[type] | 0)); i < n; i++) {
      u = this.newPlane(p, type, field, x, y);   // both to the same place, one behind the other
      u.job = 'cas'; u.delay = i * 14; u.loit = 0; u.tid = o && o !== p ? o.id : 0; this.ecoStart(p, type, field, u); this.addUnit(u);
    }
    return u;
  };
  Game.prototype.tickPlane = function (u) {
    if (u.type !== UT.CAS || u.leg) { plane1.call(this, u); return; }
    if (u.doomT && this.doomed(u)) return;
    if (u.delay > 0) { u.delay--; return; }
    if (u.prog < 1) { u.prog += u.speed / u.dist; const k = Math.min(1, u.prog); u.x = u.sx + (u.dx - u.sx) * k; u.y = u.sy + (u.dy - u.sy) * k; return; }
    const K = A_.cas; u.x = u.dx; u.y = u.dy;
    if (++u.loit > K.stay) { u.sam = false; this.planeHome(u); this.casSay(u.owner); return; }
    if (u.loit % K.every === 0) this.casFire(u);
  };
  // one run of the gun of u at what is below
  Game.prototype.casFire = function (u) {
    const p = u.owner, x = u.dx, y = u.dy, two = this.lineLv(p, 'erdk') > 1, r = this.casR(p), K = A_.cas; let tanks = 0;
    const n = this.clusterFall(p, x, y, K.load * (two ? K.more : 1), true, K.dig, two ? K.wide : 1, undefined, p);
    for (const q of this.players) {   // tanks: those that go along with an attack here, or stand behind the front
      if (!q || !q.alive || q === p || !(q.tank > 0) || !this.atWar(p, q)) continue;
      let here = this.owner[Math.round(y) * this.W + Math.round(x)] === q.id;
      for (const at of q.out) if (!here && at.active && at.cx !== undefined && Math.hypot(at.cx - x, at.cy - y) <= r * 2) here = true;
      if (here) { const k = Math.min(q.tank, K.tank); q.tank -= k; tanks += k; }
    }
    p.casN = Math.round((p.casN || 0) + n); p.casK = Math.round(100 * ((p.casK || 0) + tanks)) / 100;
  };
  // the last one turns for home: what they did
  Game.prototype.casSay = function (p) {
    for (const u of this.nukes) if (u.type === UT.CAS && u.owner === p && u.active && !u.leg) return;
    if (p === this.human) this.say(p.casN > 50 || p.casK >= 1 ? 'A-10: ' + G.fmtTroops(p.casN || 0) + ' Truppen' + (p.casK >= 1 ? ' und ' + Math.round(p.casK) + ' Panzer' : '') + ' getroffen' : 'A-10: dort war nichts zu treffen, sie kommen zurück', p.casN > 50 || p.casK >= 1 ? 'good' : 'info');
    p.casN = p.casK = 0;
  };
  // how much A-10s of p help an attack of his at (x, y), 0 to 1 (a pair is all that helps)
  Game.prototype.casOver = function (p, x, y) {
    if (!p.cnt[UT.CAS]) return 0;
    const r = this.casR(p) * 1.6; let n = 0;
    for (const u of this.nukes) if (u.type === UT.CAS && u.owner === p && u.loit > 0 && !u.leg && (u.dx - x) * (u.dx - x) + (u.dy - y) * (u.dy - y) <= r * r) n++;
    return Math.min(1, n / 2);
  };

  // ---------- orders ----------
  const exec0 = Game.prototype.ecoExec;
  Game.prototype.ecoExec = function (p, c, q) {
    switch (c.k) {
      case 'take': return this.takeGun(p, c.s | 0);
      case 'fire': return this.fireAt(p, Array.isArray(c.l) ? c.l.slice(0, 40) : [], c.t | 0);
      case 'luft': { const u = this.fieldBy(p, c.s | 0); if (!u) return 'Kein eigener Flugplatz'; return this.setPost(p, u, c.t >= 0 && c.t < this.N ? c.t | 0 : -1); }
      case 'calm': { const u = this.fieldBy(p, c.s | 0); if (!u) return 'Kein eigener Flugplatz'; u.calm = c.y ? 1 : 0; return ''; }
    }
    return exec0.call(this, p, c, q);
  };
})(globalThis.G = globalThis.G || {});
