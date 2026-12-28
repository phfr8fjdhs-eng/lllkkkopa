(function (G) {
  'use strict';
  // «Rework»: how nations use the economy and the war rules of src/04d_welt.js (game.eco, doku/welt.md). They play by the
  // same prices as a person. What is not here they do as before (src/05_ai.js).
  const Math = G.M, UT = G.UT, PT = G.PT, Game = G.Game, AI = G.AI, W_ = G.WELT, A = AI.prototype, within = G.within;
  G.AI_WELT = {
    pause: [2400, 450],                 // ticks between two wars a nation starts itself: with a small economy, with a large one
    bold: [9, 20],                      // its first own war: with an economy as at these minutes (G.WELT.era)
    ahead: [1.3, 1.8],                        // it starts one only against a realm with fewer than so many times its own troops
    // a realm with that share of the world is everyone's business: the first while the economies of the world are small, the
    // second once they are large (eraN from topEra[0] to topEra[1]). So nobody runs away early, and late one can win
    top: [0.11, 0.24], topEra: [60, 76], strongTop: 3.5,
    aim: 1500,                         // ticks it stays with the neighbour it picked: long enough to gather and strike
    seaNear: 4, seaAim: 3000,          // across the water: one of so many of the nearest, and so long it stays with it
    gang: 2,                           // one in so many looks at a giant next door starts the war with it
    strong: 1.6,                       // nobody picks a realm more than so many times as strong
    arms: [0.1, 0.25, 0.4], war: 0.45, // share of the income for arms: with an economy as at minute 8, 20, 45 (G.WELT.era); in a war
    kw: 0.3,                           // war economy: when the war costs so much of the income
    block: 600,                        // ticks between two looks at the enemy's ports
    gift: 0.08,                        // what it sends a realm that holds out against the giant
    inv: 2, invSave: 3,                // a project may pay back so much slower than a level; so many minutes it saves for it
    save: 10,                          // minutes of the arms budget saved for one thing
    lean: [                            // what a nation likes: land, sea, air, missiles, trade
      { tank: 2.5, flak: 1.4 }, { dest: 2, battle: 2.2, sub: 1.6, carrier: 2.6, port: 1.4 }, { field: 1.8, fighter: 2.2, bomber: 2.2, stealth: 2.5, carrier: 1.4 },
      { silo: 2.4, abm: 1.5, sub: 1.4 }, { port: 1.8, fab: 1.3, dest: 1.3 }
    ],
    want: { flak: 2, abm: 1, silo: 1.2, field: 1.3, radar: 0.4, fighter: 1.5, bomber: 1, stealth: 0.8, tank: 1.6, cas: 1.2, gun: 1.1, dest: 1.2, battle: 1, sub: 1, carrier: 1.3, eye: 0.7 }
  };
  const P_ = G.AI_WELT;
  // ---------- whom to attack ----------
  A.tooFew = function (q, troops) {
    for (const a of q.inc) if (a.active) troops += a.troops;
    return q.troops > troops * (W_.guard - 1);
  };
  // all who are at it already count, and against the leader of the world everyone does: no realm runs away alone
  A.tooStrong = function (q) {
    if (q.type === PT.BOT) return false;
    let n = this.p.troops; for (const a of q.inc) if (a.active && a.a !== this.p) n += a.troops * 1.5;
    return q.troops > n * (this.giant(q) ? P_.strongTop : P_.strong);
  };
  // how far its own economy is (G.WELT.era): what it does early and late hangs on that, never on the clock
  A.age = function () { return G.eraOf((this.p.income || 0) * 60); };
  A.giant = function (q) { const e = P_.topEra; return q.tiles > this.g.map.landTiles * (P_.top[0] + (P_.top[1] - P_.top[0]) * within(((this.g.eraN || 0) - e[0]) / (e[1] - e[0]), 0, 1)); };
  const over0 = A.overseas, send0 = A.send, strike0 = A.strikeBack, sail0 = A.sail, choose0 = A.choose, plan0 = A.plan, blows0 = A.blows;
  A.send = function (target) {
    if (!this.g.eco || !target) return send0.call(this, target);
    const g = this.g, p = this.p, late = within(this.age() / 60, 0, 1);
    let troops = p.troops - g.maxTroops(p) * this.reserve * (1 - 0.4 * late);
    troops = Math.min(troops, p.gold / Math.max(1e-9, G.warCost(1, target, g, p) * G.AI_WAR_SECS));
    if (target.type === PT.BOT) troops = Math.min(troops, target.troops * 3 + 2000);
    if (troops < 1 || this.tooFew(target, troops)) return false;
    // before a new blow against a realm it gathers its troops at the border, and who looks sees it (src/04g_front.js)
    if (target.type !== PT.BOT && !p.out.some(function (a) { return a.active && a.tid === target.id; }) && !p.inc.some(function (a) { return a.active && a.a === target; })) {
      const e = p.gath;
      if (!e || e.q !== target.id || g.ticks > e.at + 600) { if (g.gather(p, target)) return true; }
      else if (g.ticks < e.at) return true;
      p.gath = null;
    }
    // a planned blow against a realm that holds: two in three attacks go for a city as a wedge
    if (target.type !== PT.BOT && g.rng.int(0, 3)) {
      let best = null, bd = Infinity; const c = (p.x0 + p.x1) / 2, e = (p.y0 + p.y1) / 2;
      for (const u of target.units) if (u.type === UT.CITY && u.built) { const d = (u.x - c) * (u.x - c) + (u.y - e) * (u.y - e); if (d < bd) { bd = d; best = u; } }
      if (best && g.attack(p, target.id, troops, -1, best.tile, 2)) return true;
    }
    return !!g.attack(p, target.id, troops, -1);
  };
  A.strikeBack = function (at) {
    if (!this.g.eco) return strike0.call(this, at);
    const g = this.g, p = this.p;
    if (g.ticks - at.start < G.AI_REACT || g.guardOf(at, p)) return false;
    const troops = Math.min(p.troops - g.maxTroops(p) * this.reserve * 0.6, at.troops * (this.tooStrong(at.a) ? 1 : 1.5));
    return troops >= 1 && !!g.attack(p, at.a.id, troops, -1);
  };
  A.ripe = function () { if (this.bold === undefined) this.bold = P_.bold[0] + (P_.bold[1] - P_.bold[0]) * this.g.rng.next(); return this.age() >= this.bold; };   // its economy is large enough for a war of its own choice
  A.sail = function (plan, want) {
    const g = this.g, q = plan.tid ? g.players[plan.tid] : null;
    if (g.eco && q && (this.tooFew(q, want) || this.tooStrong(q) || (q.type !== PT.BOT && !g.atWar(this.p, q) && !this.ripe()))) return false;
    const fresh = g.eco && q && q.type !== PT.BOT && !g.atWar(this.p, q), done = sail0.call(this, plan, want);
    if (fresh && done) this.rest();   // a landing is a war of its own choice too: the pause counts for it
    return done;
  };
  A.choose = function (list) {
    const g = this.g, p = this.p;
    if (!g.eco) return choose0.call(this, list);
    // the one it is winning against already: finish it (its will is nearly gone)
    for (const q of list) if (q.type === PT.NATION && q.will < 60 && !g.friendly(p, q) && !g.truce(p, q) && !this.tooStrong(q) && g.atWar(p, q)) return q;
    // the neighbour it picked and gathers troops against: without this the pause below made it forget him, and it sent boats instead
    const T = g.ticks, aim = this.aim && T < this.aim.till ? g.players[this.aim.id] : null;
    const q = choose0.call(this, list);
    if (!this.hit && aim && list.indexOf(aim) >= 0 && !(q && q.type === PT.BOT) && !g.atWar(p, aim) && this.fair(aim)) return aim;
    if (!q || q.type === PT.BOT || this.hit) return q;
    if (this.tooStrong(q)) return null;
    if (g.atWar(p, q)) return q;
    // the giant next door: anyone who dares, again and again (it is the world's great war)
    for (const o of list) if (this.giant(o) && !g.friendly(p, o) && !g.truce(p, o) && g.mayWar(p, o) && !this.tooStrong(o) && g.rng.chance(P_.gang)) return o;
    // a war of its own choice: one at a time, with time to build up between two of them
    if (this.nextWar === undefined) this.nextWar = T + g.rng.int(0, P_.pause[0] * 3);   // (first when it may at all, langWarOpen; not all in the same minute)
    // first the economy: with a small one it takes only bots and defends itself (no clock: its own income decides, and each
    // nation has its own mark). So the first minutes belong to building (Lenno, 26.12.2026)
    if (!this.ripe()) return null;
    if (T < this.nextWar || !this.fair(q)) return null;
    if (g.warsOf(p).some(function (o) { return o.type !== PT.BOT && o.alive; }) && !g.rng.chance(4)) return null;
    this.rest(); this.aim = { id: q.id, till: T + P_.aim };
    return q;
  };
  // the pause until the next war of its own choice, by land or by sea
  A.rest = function () {
    const k = within(this.age() / 60, 0, 1);
    this.nextWar = this.g.ticks + Math.round((P_.pause[0] + (P_.pause[1] - P_.pause[0]) * k) * (0.7 + 0.6 * this.g.rng.next()));
  };
  // a realm it may and can take on in a war of its own choice
  A.fair = function (q) {
    const g = this.g, p = this.p;
    return q.alive && q !== p && !g.friendly(p, q) && !g.truce(p, q) && g.mayWar(p, q) && !this.tooStrong(q) && q.troops <= p.troops * (P_.ahead[0] + (P_.ahead[1] - P_.ahead[0]) * within(this.age() / 60, 0, 1));
  };
  // ---------- across the water (28.12.2026, Blackout) ----------
  // Whom to land at: whoever it is at war with, else one of the nearest realms with a coast on its own sea, and only if no
  // neighbour on land can be taken on. Before, everyone took the largest realm of the world: Antarctica, then Canada.
  const rival0 = A.rival;
  const base = function (p) { let b = null; for (const u of p.units) if (u.type === UT.CITY && (!b || u.level > b.level)) b = u; return b ? [b.x, b.y] : [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2]; };
  A.rival = function () {
    if (!this.g.eco) return rival0.call(this);
    const g = this.g, p = this.p, T = g.ticks, mine = g.coastComps(p), self = this;
    const sea = function (q) { for (const c of g.coastComps(q)) if (mine.has(c)) return true; return false; };
    const own = base(p), far = function (q) { const b = base(q); return (b[0] - own[0]) * (b[0] - own[0]) + (b[1] - own[1]) * (b[1] - own[1]); };
    let foe = null, fd = Infinity;
    for (const q of g.warsOf(p)) if (q.type !== PT.BOT && !g.friendly(p, q)) { const d = far(q); if (d < fd) { fd = d; foe = q; } }
    if (foe) return foe;
    if (!this.ripe()) return null;
    const s = this.seaAim, o = s && T < s.till ? g.players[s.id] : null;
    if (o && this.fair(o)) return o;
    if (this.nextWar === undefined) this.nextWar = T + g.rng.int(0, P_.pause[0] * 3);
    if (T < this.nextWar) return null;
    for (const id of g.neighbors(p).ids) { const q = g.players[id]; if (q.type === PT.BOT || this.fair(q)) return null; }
    const l = [], human = g.opts.difficulty < 2;
    for (const q of g.players) if (q && q.alive && q !== p && q.type !== PT.BOT && !(q.type === PT.HUMAN && human && !g.isTraitor(q)) && self.fair(q)) l.push({ q: q, d: far(q) });
    l.sort(function (a, b) { return a.d - b.d || a.q.id - b.q.id; });
    const near = []; for (const e of l) { if (near.length >= P_.seaNear) break; if (sea(e.q)) near.push(e.q); }
    if (!near.length) return null;
    const q = g.rng.pick(near); this.seaAim = { id: q.id, till: T + P_.seaAim };
    return q;
  };
  // at war with a realm next door the troops walk; boats only go to one it has no border with
  A.overseas = function () {
    const g = this.g, p = this.p;
    if (g.eco) for (const id of g.neighbors(p).ids) { const q = g.players[id]; if (q.type !== PT.BOT && g.atWar(p, q)) { const e = this.atWar(); if (e && g.hostile(p, e)) this.langStrike(e); return; } }
    return over0.call(this);
  };
  // ---------- blows from afar: where the fewest air defences stand in the way ----------
  A.blows = function (q) {
    if (!this.g.eco) return blows0.call(this, q);
    const g = this.g, p = this.p, r = g.rng, goals = [];
    if (!g.knows(p, q) && p.gold >= g.px(G.LANG.spyCost) * 3 && r.chance(3) && g.sendSpy(p, q) === '') return true;
    for (const u of q.units) if (u.built && u.type <= UT.CLOAK && u.type !== UT.DEFENSE) goals.push(u);
    if (!goals.length) return false;
    const kinds = [];
    if (g.has(p, 'tarnb')) kinds.push(UT.STEALTH);
    if (g.lineLv(p, 'agm')) kinds.push(UT.FIGHTER);           // from afar (src/04f_waffen.js, raid)
    if (g.has(p, 'luft4')) kinds.push(UT.BOMBER);
    if (g.has(p, 'rak4')) kinds.push(UT.SRBM);
    if (g.has(p, 'rak1')) kinds.push(UT.CRUISE);
    let done = 0;
    for (const type of kinds) {
      if (done > 1) break;
      if (G.isPlane(type) && !p.units.some(function (u) { return u.air && u.air[type] > (type === UT.FIGHTER ? 3 : 0) && G.isField(u); })) continue;   // (bought in peace, by the plan)
      if (!G.isPlane(type) && (p.gold < g.cost(p, type) * 3 || !r.chance(2))) continue;
      let best = null, bs = -1e9, from = null;
      for (let k = 0; k < 5; k++) {
        const u = r.pick(goals), c = g.buildCheck(p, type, u.tile);
        if (!c.ok || !c.silo) continue;
        const s = u.level * (u.type === UT.CITY ? 1.5 : u.type === UT.SAM ? 1.6 : 1) - (type === UT.FIGHTER ? 4 : 12) * g.samsOnPath(p, c.silo.x, c.silo.y, u.x, u.y, type).length;
        if (s > bs) { bs = s; best = u; from = c.silo; }
      }
      if (!best || bs < -30) continue;
      // missiles against a guarded place in a volley, so that some get through
      const n = !G.isPlane(type) && bs < 0 ? 3 : 1;
      for (let k = 0; k < n; k++) if (g.build(p, type, best.tile, 0, false, from.id)) done++;
    }
    return done > 0;
  };
  // ---------- fighters over the front (f.post, src/04f_waffen.js) ----------
  // Every field with four fighters or more keeps a pair over the heaviest fighting in reach, else half way to the enemy's field
  A.airOrders = function () {
    const g = this.g, p = this.p, foes = g.warsOf(p).filter(function (q) { return q.type !== PT.BOT; });
    for (const f of p.units) {
      if (!G.isField(f) || !f.built) continue;
      if (!foes.length || !f.air || (f.air[UT.FIGHTER] | 0) + (f.airOut | 0) < 4) { if (f.post >= 0) g.setPost(p, f, -1); continue; }
      const r = g.jetRange(f); let x = -1, y = 0, bs = 0;
      for (const l of [p.out, p.inc]) for (const at of l) {
        const q = l === p.out ? g.players[at.tid] : at.a; if (!at.active || at.cx === undefined || !q || q.type === PT.BOT || Math.hypot(at.cx - f.x, at.cy - f.y) > r * 0.9) continue;
        if (at.troops > bs) { bs = at.troops; x = at.cx; y = at.cy; }
      }
      if (x < 0) {
        let bd = 4 * r * r, b = null; for (const q of foes) for (const v of q.units) if (G.isField(v) && v.active) { const d = (v.x - f.x) * (v.x - f.x) + (v.y - f.y) * (v.y - f.y); if (d < bd) { bd = d; b = v; } }
        if (b) { const k = Math.min(0.5, 0.85 * r / Math.max(1, Math.sqrt(bd))); x = Math.round(f.x + (b.x - f.x) * k); y = Math.round(f.y + (b.y - f.y) * k); }
      }
      if (x < 0) { if (f.post >= 0) g.setPost(p, f, -1); continue; }
      const t = y * g.W + x, o = g.players[g.owner[t]];
      if (o && o !== p && !g.friendly(p, o) && !g.atWar(p, o)) continue;
      if (!(f.post >= 0) || Math.hypot(f.post % g.W - x, ((f.post / g.W) | 0) - y) > 12 * g.S) g.setPost(p, f, t);
    }
  };
  // ---------- spending ----------
  A.siteList = function () {
    const g = this.g, p = this.p;
    if (this.sitesT !== undefined && g.ticks - this.sitesT < 400) return this.sitesL;
    this.sitesT = g.ticks; this.sitesL = [];
    for (const s of g.map.sites) if (g.owner[s.t] === p.id) this.sitesL.push(s);
    return this.sitesL;
  };
  // Trenches (src/04g_front.js): against whoever attacks, gathers or is much stronger next door, towns first
  A.digIn = function () {
    const g = this.g, p = this.p, T = g.ticks;
    if (T < (this.digT || 0)) return; this.digT = T + 300 + g.rng.int(0, 200);
    const free = g.trenchRoom(p) - (p.gr ? p.gr.length / 3 : 0); if (free < 1) return;
    let q = null; for (const a of p.inc) if (a.active && a.a.type !== PT.BOT && !g.guardOf(a, p) && (!q || a.a.troops > q.troops)) q = a.a;
    if (!q) { const ids = g.neighbors(p).ids; for (const id of ids) { const o = g.players[id]; if (o.type === PT.BOT || g.friendly(p, o)) continue; if ((o.gath && o.gath.q === p.id && o.gath.by) || g.atWar(p, o) || (o.troops > p.troops * 1.3 && this.age() > 12)) if (!q || o.troops > q.troops) q = o; } }
    if (!q) return;
    const n = Math.min(free, 12, Math.floor(p.gold * 0.3 / Math.max(1, g.trenchCost(p, 1)))); if (n < 2) return;
    const l = g.trenchLine(p, q, n); if (l.length) g.trench(p, l);
  };
  A.plan = function () {
    const g = this.g, p = this.p, r = g.rng, T = g.ticks, self = this, d = g.opts.difficulty;
    if (!g.eco) return plan0.call(this);
    this.digIn(); this.press();
    if (this.lean === undefined) { this.lean = r.int(0, P_.lean.length); this.skip = {}; this.armsG = 0; this.planT = T; }
    const inc = (p.income || 0) * 60, min = this.age(), war = this.atWar(), lean = P_.lean[this.lean];
    const share = war ? P_.war : min < 8 ? P_.arms[0] : P_.arms[0] + (P_.arms[1] - P_.arms[0]) * within((min - 8) / 12, 0, 1) + (P_.arms[2] - P_.arms[1]) * within((min - 20) / 25, 0, 1);
    this.armsG = Math.min(Math.max(p.gold, 0) * 0.9, this.armsG + inc * share * (T - this.planT) / 600); this.planT = T;
    const by = { city: [], fab: [], port: [], silo: [], field: [], flak: [], abm: [], radar: [], gun: [] }, sea = [], ships = [0, 0, 0, 0, 0, 0];
    let planes = [0, 0, 0], room = null, afloat = 0;
    for (const u of p.units) {
      if (u.type === UT.CITY) by.city.push(u); else if (u.type === UT.FACTORY) by.fab.push(u);
      else if (u.type === UT.PORT) { by.port.push(u); if (u.built && G.seaPort(g, u)) sea.push(u); }
      else if (u.type === UT.SILO) (u.cls ? by.field : by.silo).push(u);
      else if (u.type === UT.SAM) (u.cls === 1 ? by.abm : u.cls === 2 ? by.radar : u.cls === 3 ? by.gun : by.flak).push(u);
      else if (u.type === UT.WARSHIP) { ships[u.cls || 0]++; afloat++; }
      if (u.air) { planes[0] += u.air[26]; planes[1] += u.air[23]; planes[2] += u.air[24]; }
      if (G.isField(u) && !room && g.airCount(u) < g.airSlots(u)) room = u;
    }
    const lv = function (l) { let n = 0; for (const u of l) n += u.level; return n; };
    const low = function (l) { let b = null; for (const u of l) if (g.canUpgrade(p, u) && (!b || u.level < b.level)) b = u; return b; };
    // ---- the economy: cities, factories (in areas first), ports, in proportion, all at one price a level
    const sites = this.siteList(), spots = Math.max(2, Math.min(14, 2 + Math.floor(Math.sqrt(p.tiles) / 45)));
    let free = null;                                       // an own area without an own factory
    for (const s of sites) { let has = false; for (const u of by.fab) if (u.site === s.id || (u.x - s.x) * (u.x - s.x) + (u.y - s.y) * (u.y - s.y) < s.r * s.r) has = true; if (!has && (!free || s.rich > free.rich) && !(this.skip['s' + s.id] > T)) free = s; }
    let left = d >= 2 ? 5 : 3;
    const want = [['city', by.city, 1.1], ['fab', by.fab, (lean.fab || 1) * (free ? 1.5 : 1)], ['port', by.port, (lean.port || 1) * 0.9]];
    while (left-- > 0) {
      const price = g.ecoLevel(p);
      // a great project instead, once it pays back sooner than one more level (src/04i_invest.js): it saves for it, not for ever
      const big = by.city.length && by.fab.length ? g.invBest(p) : null;
      if (big && big.mins < g.levelMins(p) * P_.inv) {
        if (p.gold - this.armsG >= big.cost) { if (!g.invest(p, big.id)) continue; } else if (big.cost - (p.gold - this.armsG) < inc * P_.invSave) break;
      }
      if (p.gold - this.armsG - price * (min < 4 ? 0 : 0.1) < price) break;
      let k = null, ks = Infinity;
      for (const w of want) if (!(this.skip[w[0]] > T)) { const s = (lv(w[1]) + 0.5) / w[2]; if (s < ks) { ks = s; k = w; } }
      if (by.city.length < 1 && !(this.skip.city > T)) k = want[0];   // a town first: without a station nothing sells well
      if (!k) break;
      let ok = false; const u = low(k[1]), many = k[1].length;
      if (k[0] === 'city') {
        if (many < spots && (many < 2 || lv(k[1]) >= many * 2)) { const s = r.chance(2) && sites.length ? r.pick(sites) : null, t = s ? this.tileBeside(s.t, Math.round(s.r * 1.2)) : this.tileOf(p, true); ok = t >= 0 && !!g.build(p, UT.CITY, t); }
      } else if (k[0] === 'fab') {
        if (free) { const t = this.tileBeside(free.t, Math.round(free.r * 0.7)); ok = t >= 0 && !!g.build(p, UT.FACTORY, t); if (ok) { this.sitesT = -1e9; free = null; } else this.skip['s' + free.id] = T + 900; }
        else if (many < spots && by.city.length && (!many || lv(k[1]) >= many * 3)) { const t = this.tileNear(r.pick(by.city).tile); ok = t >= 0 && !!g.build(p, UT.FACTORY, t); }
      } else if (many < Math.max(2, spots / 2) && (!many || lv(k[1]) >= many * 3)) { const t = this.coastTile(); ok = t >= 0 && !!g.build(p, UT.PORT, t); }
      if (!ok && u) ok = g.upgrade(p, u);
      if (!ok) { this.skip[k[0]] = T + 300; if (k[0] === 'port' && !many) this.skip.port = T + 3000; continue; }
      by.city.length = by.fab.length = by.port.length = 0;
      for (const v of p.units) if (v.type === UT.CITY) by.city.push(v); else if (v.type === UT.FACTORY) by.fab.push(v); else if (v.type === UT.PORT) by.port.push(v);
    }
    // ---- arms: what it wants most for the money, by what it likes
    if (by.city.length < 1) return;
    const opt = [], nc = by.city.length;
    const add = function (k, n, cost, go) {
      if (self.skip[k] > T) return;
      opt.push({ k: k, cost: cost, go: go, s: P_.want[k] * (lean[k] || 1) / (n + 1) / Math.pow(Math.max(0.1, cost / W_.big), 0.28) });
    };
    const grow = function (k, l, max, type, cls, place) {
      const n = lv(l), u = low(l), fresh = l.length < max && (!u || n >= l.length * 2);
      add(k, n / Math.max(1, nc / 3), g.ecoCost(p, type, cls), function () { if (fresh) { const t = place(); if (t >= 0 && g.build(p, type, t, cls)) return true; } return !!u && g.upgrade(p, u); });
    };
    const inner = function () { return self.tileOf(p, true); };
    grow('flak', by.flak, Math.ceil(nc * 0.8), UT.SAM, 0, function () { return self.guardTile(by.flak); });
    if (min > 25 || g.threat(p).silo > 1) grow('abm', by.abm, Math.ceil(nc / 2), UT.SAM, 1, function () { return self.guardTile(by.abm); });
    if (g.lineLv(p, 'kanone') && nc > 1) grow('gun', by.gun, Math.ceil(nc / 2), UT.SAM, 3, function () { return self.guardTile(by.gun); });
    if (g.has(p, 'rak1')) grow('silo', by.silo, 2, UT.SILO, 0, inner);
    if (min > 6) grow('field', by.field, p.tiles > 1e5 ? 3 : 1, UT.SILO, 1, inner);
    if (by.radar.length < 2 && g.has(p, 'auf1')) add('radar', by.radar.length, W_.radar, function () { const t = self.guardTile(by.radar); return t >= 0 && !!g.build(p, UT.SAM, t, 2); });
    if (room) {
      const buy = function (k, n, type) { if (!g.planeWhy(p, type)) add(k, n, g.ecoCost(p, type), function () { return g.buyPlane(p, room.id, type) === ''; }); };
      buy('fighter', planes[0] * 0.7, UT.FIGHTER); buy('bomber', planes[1], UT.BOMBER); buy('stealth', planes[2] * 2, UT.STEALTH);
    }
    if (by.fab.length && (p.tank || 0) + 1 <= g.tankRoom(p)) add('tank', (p.tank || 0) * 0.5, g.ecoPrice(p, W_.tank * G.mkCost(g.bestMk(p, 'tank'), 'tank'), 'stahl'), function () { return g.buyTanks(p, 1) === ''; });
    if (g.lineLv(p, 'erdk') && (p.cas || 0) + 1 <= g.casRoom(p)) add('cas', (p.cas || 0) * 0.5, g.casCost(p), function () { return g.buyCas(p, 1) === ''; });
    if (sea.length && g.berths(p) > 0) {
      this.fitOut(ships);
      const ship = function (k, cls, n, tech) { if (!tech || g.has(p, tech)) add(k, n, g.ecoCost(p, UT.WARSHIP, cls), function () { return !!g.build(p, UT.WARSHIP, r.pick(sea).water, cls); }); };
      ship('dest', 0, ships[0]); if (ships[0] > 1 && !ships[5] && g.has(p, 'auf2')) ship('eye', 5, 0); if (ships[0]) { ship('battle', 1, ships[1] * 1.5); ship('sub', 2, ships[2] * 1.3, 'ub1'); ship('carrier', 3, ships[3] * 2, 'traeger'); }
    }
    opt.sort(function (a, b) { return b.s - a.s || (a.k < b.k ? -1 : 1); });
    let n = 0;
    for (const o of opt) {
      if (o.cost > this.armsG + inc * share * P_.save) continue;       // out of reach for now
      if (this.armsG < o.cost || p.gold < o.cost) break;               // this one is next: save for it
      const g0 = p.gold;
      if (!o.go()) { this.skip[o.k] = T + 600; continue; }
      this.armsG -= g0 - p.gold;
      if (++n >= 3) break;
    }
    this.airOrders();
    if (r.chance(6)) this.deals();
    if (r.chance(5)) g.aiProds(p);
    if (r.chance(3)) { const g0 = p.gold; if (g.aiRefit(p, Math.min(this.armsG, p.gold))) this.armsG -= g0 - p.gold; }
  };
  // ---------- answers: what the enemies have decides what it builds and studies ----------
  // The realms it is at war with, else the strongest neighbour it is no friend of
  Game.prototype.rivals = function (p) {
    const l = this.warsOf(p).filter(function (q) { return q.type !== PT.BOT; }); if (l.length) return l;
    let b = null; for (const id of this.neighbors(p).ids) { const o = this.players[id]; if (o && o.type !== PT.BOT && !this.friendly(p, o) && (!b || o.troops > b.troops)) b = o; }
    return b ? [b] : l;
  };
  const NEED = { planes: 0, stealth: 0, subs: 0, ships: 0, silo: 0, dug: 0, tank: 0 };
  Game.prototype.threat = function (p) {
    const N = NEED; for (const k in N) N[k] = 0;
    for (const q of this.rivals(p)) {
      N.tank += q.tank || 0; if (q.gr && q.gr.length > 11) N.dug = 1;
      for (const u of q.units) {
        if (u.type === UT.WARSHIP) { if (u.cls === 2) N.subs++; else N.ships++; } else if (u.type === UT.SILO && !u.cls) N.silo++;
        if (u.air) { N.planes += u.air[UT.FIGHTER] + u.air[UT.BOMBER]; N.stealth += u.air[UT.STEALTH]; }
      }
    }
    return N;
  };
  // how much sooner a nation studies a line because of them (ecoNationTech in src/04e_stufen.js)
  Game.prototype.needLine = function (p) {
    const n = this.threat(p), sea = p.cnt[UT.WARSHIP] > 1, o = {}, set = function (k, v) { o[k] = Math.max(o[k] || 0, v); };
    if (n.planes > 2) { set('flak', 7); set('kanone', 8); set('aam', 5); if (sea) set('aegis', 16); }
    if (n.stealth) { set('tiefr', 12); set('radar', 6); set('awacs', 6); }
    if (n.subs && sea) set('ujagd', 14);
    if (sea) set('seel', 8);
    if (n.ships > 1) { set('asm', 7); if (sea) set('torp', 5); }
    if (n.silo) { set('abm', 5); set('strahl', 5); set('schutz', 4); }
    if (n.dug) { set('artil', 8); set('erdk', 9); }
    if (n.tank > 5) { set('wehr', 5); set('artil', 6); }
    return o;
  };
  // how its next ships are fitted out: against planes first, one in three against submarines, the rest against the coast
  A.fitOut = function (ships) {
    const g = this.g, p = this.p, n = g.threat(p), have = {}; let c = 0;
    for (const u of p.units) if (u.type === UT.WARSHIP && !u.cls) { have[u.fit || ''] = (have[u.fit || ''] || 0) + 1; c++; }
    const can = function (f) { return g.fitWhy(p, 0, f) === ''; }, few = function (f, part) { return can(f) && (have[f] || 0) < Math.max(1, c * part); };
    let f = ''; if (n.planes > 2 && few('laser', 0.34)) f = 'laser'; else if ((n.planes > 2 || ships[3]) && few('luft', 0.34)) f = 'luft'; else if (n.subs && few('jagd', 0.34)) f = 'jagd'; else if (g.warsOf(p).length && few('land', 0.3)) f = 'land';
    if (((p.fitN && p.fitN[0]) || '') !== f) g.setFit(p, 0, 0, f);
    const b = ships[1] % 2 && g.fitWhy(p, 1, 'land') === '' ? 'land' : ''; if (((p.fitN && p.fitN[1]) || '') !== b) g.setFit(p, 0, 1, b);
  };
  // ---------- pressure, the war economy, help against the giant ----------
  A.press = function () {
    const g = this.g, p = this.p, T = g.ticks, r = g.rng;
    if (T < (this.pressT || 0)) return; this.pressT = T + 200 + r.int(0, 100);
    const wars = g.warsOf(p).filter(function (q) { return q.type !== PT.BOT; });
    // the war economy while the war eats much of what comes in
    let cost = 0; for (const a of p.out) if (a.active && a.tid && g.players[a.tid].type !== PT.BOT) cost += g.ecoWarCost(a.troops, g.players[a.tid], p);
    this.warK = (this.warK || 0) * 0.8 + 0.2 * cost / Math.max(1, (p.income || 0) / 10);
    if (!wars.length) { if (p.kw) g.warEco(p, false); } else if (!p.kw && this.warK > P_.kw) g.warEco(p, true); else if (p.kw && this.warK < P_.kw * 0.4) g.warEco(p, false);
    // one that is on its knees pays or delivers, and there is peace: only when it cannot finish the war itself, for it is
    // tired or another realm attacks it (else every second war ended so, and nobody grew)
    const other = p.inc.find(function (a) { return a.active && a.a.type !== PT.BOT; });
    for (const q of wars) {
      if (!((p.tireN || 0) > 35 || (other && other.a !== q)) || !(q.will > 45) || g.pressOf(p, q)[0] < G.HANDEL.press.free) continue;
      let good = 'gold'; if (p.fl) for (const k of ['oel', 'stahl', 'elek']) if (p.fl['u' + k] > p.fl[k] * 1.3 + 5000 * W_.unit && !g.wantWhy(p, q, k, true)) good = k;
      if (!g.wantWhy(p, q, good, true)) { g.demand(p, q, good, true); break; }
    }
    // attacked by a stronger one, or at war with the giant: it calls the world to sanctions
    if (r.chance(4)) for (const q of wars) if ((this.giant(q) || q.troops > p.troops * 1.2) && !g.sanctionWhy(p, q)) { let n = 0; for (const o of g.players) if (g.sanctionJoin(o, p, q)) n++; if (n > 4) { g.sanction(p, q); break; } }
    // help for a friend, or for whoever stands up to the giant
    if (!wars.length && p.gold > 0 && r.chance(12)) for (const q of g.players) {
      if (!q || q === p || !q.alive || q.type === PT.BOT || g.sendWhy(p, q) || q.gold > p.gold) continue;
      if (!g.warsOf(q).some(this.giant, this) || this.giant(q)) continue;
      g.send(p, q, 'gold', P_.gift); break;
    }
  };
  // ---------- the fleet closes the enemy's ports ----------
  const fleet0 = A.fleet;
  A.fleet = function () {
    const g = this.g, p = this.p, T = g.ticks;
    if (g.eco && p.cnt[UT.WARSHIP] > 0 && T >= (this.blockAt || 0)) {
      this.blockAt = T + P_.block;
      let best = null, bs = 0; const mine = p.units.filter(function (u) { return u.type === UT.WARSHIP && u.active; });
      for (const q of g.warsOf(p)) if (q.type !== PT.BOT && q.cnt[UT.PORT] > 0 && mine.length >= 2 && mine.length >= q.cnt[UT.WARSHIP] * 0.8) { const s = q.cnt[UT.PORT] / (1 + q.cnt[UT.WARSHIP]); if (s > bs) { bs = s; best = q; } }
      if (best) { if (this.blockQ !== best.id || !mine.some(function (u) { return u.block; })) g.blockade(p, best); this.blockQ = best.id; }
      else if (this.blockQ) { this.blockQ = 0; for (const u of mine) if (u.block) u.block = 0; }
      // too few for his ports: then his merchants out at sea (src/04h_handel.js, hunt)
      if (!best) { let q = null; for (const o of g.warsOf(p)) if (o.type !== PT.BOT && o.cnt[UT.PORT] > 0 && (!q || (o.income || 0) > (q.income || 0))) q = o; if (q) g.hunt(p, q); }
    }
    return fleet0.call(this);
  };
  // ---------- contracts: what it lacks it looks for in a realm that has too much of it ----------
  A.deals = function () {
    const g = this.g, p = this.p, f = p.fl;
    if (!f) return;
    for (const k of ['oel', 'stahl', 'elek']) {
      if (f['u' + k] < f[k] * 1.3 + 5000 * W_.unit) continue;
      let best = null, bs = 0;
      for (const q of g.players) {
        if (!q || !q.alive || q === p || q.type === PT.BOT || !q.fl) continue;
        const s = (q.fl[k] - q.fl['u' + k]) * (p.allies.has(q.id) ? 2 : 1);
        if (s > bs && g.relation(p, q) >= -10 && (q.type !== PT.HUMAN || !(this.askT > g.ticks)) && !g.dealWhy(p, q, k, false)) { bs = s; best = q; }
      }
      if (best) { if (best.type === PT.HUMAN) this.askT = g.ticks + 3000; g.makeDeal(p, best, k, false); return; }
    }
  };
})(globalThis.G = globalThis.G || {});
