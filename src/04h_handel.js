(function (G) {
  'use strict';
  // «Rework», plan 8 step 4 (game.eco, doku/welt.md «Handel, Druck und Preis des Krieges»): what realms do to each other
  // without marching, and what a war costs at home.
  //   sending    gold, goods, tanks and planes to anybody who is no enemy (send)
  //   blockade   warships before a hostile port close it (u.shut): no sea trade; all ports closed (p.shutK 1): only
  //              contracts with neighbours get through and the world market is dearer
  //   pressure   bombs, lost land, a blockade and a larger army add up (pressOf); above a mark a nation gives in and
  //              delivers, for gold or for nothing (demand)
  //   at home    dead soldiers tire a country (p.tireN: fewer taxes), attacks use up steel, the war economy (p.kw)
  //              makes arms cheaper and everything else poorer
  //   repair     a person's damaged buildings wait for the click (u.repWait), tracks mend themselves
  //   the end    no clock: whoever owns `win` of the land wins, less of it once the economies of the world are large (winAt)
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, within = G.within, fmt = G.fmt;
  const H_ = G.HANDEL = {
    blockR: 26,                      // a warship so near a port (tiles x S) counts for or against its blockade
    dear: 0.6,                       // world market: so much dearer with every port closed
    giftMin: 6,                      // a present of so many minutes of the receiver's income is as good as it gets
    press: { trade: 30, free: 55 },  // the pressure at which a nation delivers for gold, or for nothing
    will: 0.5, bomb: [160, 45], shut: 25, army: [12, 20],   // what makes pressure: lost will, bombed levels (their share, at most), blockade, more troops
    fade: 0.97,                      // bombs are forgotten: every 10 s
    ask: 300,                        // ticks before the same demand can be made again
    tribute: 0.15,                   // gold: the share of its income a beaten realm pays
    // 27.12.2026 (Lenno: «so that not simply every war is worth it»): a country at war pays for it every second, fighting or
    // not: soldiers called up, supplies, ships and planes in readiness. Shares of its income: the first enemy, each further, at most
    mob: [0.08, 0.04, 0.2],
    tire: 80, rest: 0.015, tired: 0.3,   // weariness: per army lost, healing a tick x 10, the share of the taxes it can take
    kw: { less: 0.25, arms: 0.8, war: 0.75, move: 60 },
    // (kw.move: changing over costs so many seconds of the income)
    // sanctions: ticks between two calls, how long the countries that join keep to it, how much liking of the caller over
    // the other it takes, and what they do when the whole world joins: buying dearer, selling cheaper, pressure
    sank: { ask: 1800, run: 4800, like: 12, buy: 0.8, sell: 0.4, press: 45 },
    airEvery: 300,                   // ticks between two freighters of one contract by air
    railWay: 2.5,                    // neighbours' factories so near each other (times the reach of a railway) are linked by rail
    fix: 0.4,                        // repairing a level costs this share of building one
    cut: 600,                        // ticks a bombed track stands still
    win: [0.25, 0.12], winEra: [42, 52]   // the share of the land that wins: while the economies of the world are small, once they are large (eraN)
  };
  const STOCK = ['oel', 'stahl', 'elek'];
  const lv = function (g, p, id) { return g.lineLv ? g.lineLv(p, id) : 0; };
  G.goodName = function (k) { return k === 'gold' ? 'Gold' : k === 'tank' ? 'Panzer' : G.GOOD[k].name; };

  // ---------- sending ----------
  Game.prototype.sendWhy = function (p, q) {
    if (!q || q === p || !q.alive || q.type === PT.BOT) return 'Nicht möglich';
    if (this.atWar(p, q)) return 'Ihr seid im Krieg';
    return this.canTrade(p, q) ? '' : 'Handel gestoppt';
  };
  // what: gold or a good (n: share of what p has), tank (n pieces); planes: movePlane
  Game.prototype.send = function (p, q, what, n) {
    const why = this.sendWhy(p, q); if (why) return why;
    if (!(n > 0)) return 'Nicht möglich';
    let val = 0, text = '';
    if (what === 'gold') {
      const v = Math.floor(Math.max(0, p.gold) * Math.min(1, n)); if (v < 1) return 'Zu wenig Gold';
      this.spend(p, 'gift', v); q.gold += v; val = v; text = fmt(v) + ' Gold';
    } else if (STOCK.indexOf(what) >= 0) {
      const a = p.st, b = q.st, v = a && b ? Math.floor(Math.min(a[what] * Math.min(1, n), this.storeOfGood(q, what) - b[what])) : 0;
      if (v < 1) return a && b && a[what] >= 1 ? q.name + ' hat keinen Platz im Lager' : 'Dein Lager ist leer';
      a[what] -= v; b[what] += v; val = v * this.mkP[what]; text = G.GOOD[what].name + ' für ' + fmt(v);
    } else if (what === 'tank') {
      const room = this.tankRoom(q) - (q.tank || 0), v = Math.floor(Math.min(n, p[what] || 0, room));
      if (v < 1) return (p[what] || 0) >= 1 ? q.name + ' hat keinen Platz dafür' : 'Du hast keine';
      { const k = Math.floor(q.tank || 0); q.tmk = Math.max(1, Math.round(((q.tmk || 1) * k + this.tankMk(p) * v) / (k + v))); }
      p[what] -= v; q[what] = (q[what] || 0) + v; val = v * W_.tank; text = v + ' Panzer';
    } else return 'Nicht möglich';
    this.thank(q, p, val);
    if (q === this.human) this.say(p.name + ' schickt dir ' + text, 'good');
    return '';
  };
  // A present makes friends, and its enemies angry
  Game.prototype.thank = function (q, p, val) {
    this.relate(q, p, Math.round(within(10 + 60 * val / Math.max(5000 * W_.unit, (q.income || 0) * 60 * H_.giftMin), 10, 60)));
    for (const o of this.warsOf(q)) if (o !== p && o.type === PT.NATION) this.relate(o, p, -8);
  };

  // ---------- blockade ----------
  // may ships of a close the ports of q? At war, or while a has stopped the trade with q.
  Game.prototype.blocks = function (a, q) { return a !== q && a.type !== PT.BOT && !this.friendly(a, q) && (this.atWar(a, q) || a.embargo.has(q.id)); };
  Game.prototype.isShut = function (u) { return u.shut > this.ticks; };
  const MIGHT = [1, 2.8, 2, 6.4];
  const might = function (u) { return u.cls === 4 || u.cls === 5 ? 0.5 : MIGHT[u.cls || 0] * (u.mk || 1); };
  Game.prototype.blockTick = function () {
    const T = this.ticks, r = Math.max(12, H_.blockR * this.S * (this.reach || 1)), r2 = r * r, h = this.human, ports = this.getPorts(), at = new Map(), fleet = [];
    for (const p of this.players) if (p && p.alive && p.cnt[UT.WARSHIP]) for (const u of p.units) if (u.type === UT.WARSHIP && u.active) fleet.push(u);
    // the ports in squares of the reach, so that a ship asks only its neighbourhood
    const n = Math.ceil(this.W / r) + 1, key = function (x, y) { return Math.floor(y / r) * n + Math.floor(x / r); };
    if (fleet.length) for (const v of ports) { const k = key(v.x, v.y), l = at.get(k); if (l) l.push(v); else at.set(k, [v]); }
    const foe = new Map();
    for (const u of fleet) {
      const k = key(u.x, u.y);
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const v of at.get(k + j * n + i) || []) {
        if ((v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y) > r2) continue;
        const mine = u.owner === v.owner || this.friendly(u.owner, v.owner);
        if (!mine && !this.blocks(u.owner, v.owner)) continue;
        let e = foe.get(v); if (!e) foe.set(v, e = { a: 0, d: 0, p: null, b: 0 });
        const m = might(u); if (mine) e.d += m; else { e.a += m; if (m > e.b) { e.b = m; e.p = u.owner; } }
      }
    }
    for (const e of foe) {
      const v = e[0], f = e[1]; if (!(f.a > f.d) || !f.p) continue;
      if (!this.isShut(v)) {
        if (v.owner === h) this.say(f.p.name + ' blockiert deinen Hafen: Schick Kriegsschiffe dorthin', 'bad');
        else if (f.p === h) this.say('Hafen von ' + v.owner.name + ' blockiert', 'good');
        this.relate(v.owner, f.p, -15);
      }
      v.shut = T + 25; v.shutBy = f.p.id;
    }
    // the share of a realm's port levels that are closed
    const all = new Map(); for (const v of ports) { let e = all.get(v.owner); if (!e) all.set(v.owner, e = [0, 0]); e[0] += v.level; if (this.isShut(v)) e[1] += v.level; }
    for (const p of this.players) if (p && (p.shutK || all.has(p))) { const e = all.get(p); p.shutK = e ? Math.round(100 * e[1] / e[0]) / 100 : 0; }
  };
  // open water before a port, a little way out
  Game.prototype.offPort = function (v) {
    const W = this.W, map = this.map, wx = v.water % W, wy = (v.water / W) | 0, dx = wx - v.x, dy = wy - v.y; let best = v.water, bs = -1e9;
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) {
      const X = wx + x, Y = wy + y; if (X < 1 || Y < 1 || X >= W - 1 || Y >= this.H - 1 || x * x + y * y > 64) continue;
      const t = Y * W + X; if (map.land[t] || map.wcomp[t] !== map.wcomp[v.water]) continue;
      const s = x * dx + y * dy + 0.4 * map.mag[t]; if (s > bs) { bs = s; best = t; }
    }
    return best;
  };
  // Send free warships before the ports of q, the largest first; the trade with it stops
  Game.prototype.blockade = function (p, q) {
    if (!q || q === p || q.type === PT.BOT || this.friendly(p, q)) return 'Nicht möglich';
    const ports = this.getPorts().filter(function (v) { return v.owner === q; }).sort(function (a, b) { return b.level - a.level || a.id - b.id; }).slice(0, 5);
    if (!ports.length) return q.name + ' hat keinen Hafen';
    const free = p.units.filter(function (u) { return u.type === UT.WARSHIP && u.active && (u.cls || 0) < 3 && !u.storing; }), used = new Set(); let done = 0;
    for (const v of ports) {
      let b = null, bd = Infinity;
      for (const u of free) { if (used.has(u) || this.map.wcomp[u.tile] !== this.map.wcomp[v.water]) continue; const d = (u.x - v.x) * (u.x - v.x) + (u.y - v.y) * (u.y - v.y) + (u.fol ? 1e6 : 0); if (d < bd) { bd = d; b = u; } }
      if (b && this.moveWarship(p, this.offPort(v), b.id)) { used.add(b); done++; b.block = 1; }
    }
    if (!done) return 'Du hast kein freies Kriegsschiff, das dorthin kommt';
    if (!p.embargo.has(q.id)) { p.embargo.add(q.id); this.relate(q, p, -40); }
    if (p === this.human) this.say(done + (done === 1 ? ' Schiff fährt' : ' Schiffe fahren') + ' zur Blockade von ' + q.name, 'info');
    return '';
  };
  // Cut the sea lanes of q: destroyers and submarines go where most of the merchants from and to its ports pass, and take
  // what comes along (src/04_units.js brings the cargo home). For whoever cannot hold the water before the ports.
  Game.prototype.hunt = function (p, q) {
    if (!q || q === p || q.type === PT.BOT || this.friendly(p, q)) return 'Nicht möglich';
    if (!this.atWar(p, q)) return 'Frachter kapern geht nur im Krieg';
    const W = this.W, map = this.map, c = Math.max(6, 0.6 * this.R.warPatrol), cols = Math.ceil(W / c), cell = new Map(); let n = 0;
    for (const o of this.players) if (o && o.alive && o.cnt[UT.TRADE]) {
      if (o === p || this.friendly(o, p)) continue;
      for (const v of o.units) {
        if (v.type !== UT.TRADE || !v.path || v.captured || !v.dstPort || (o !== q && v.dstPort.owner !== q) || this.friendly(v.dstPort.owner, p)) continue;
        n++; const seen = new Set();
        for (let i = 0.25; i < 0.8; i += 0.05) { const t = v.path[Math.floor(v.path.length * i)], k = Math.floor(((t / W) | 0) / c) * cols + Math.floor(t % W / c); if (seen.has(k)) continue; seen.add(k); let e = cell.get(k); if (!e) cell.set(k, e = { t: t, n: 0, k: k }); e.n++; }
      }
    }
    // nothing on its way just now: they wait before its ports, every merchant has to pass there
    if (!n) for (const v of this.getPorts()) if (v.owner === q) cell.set(v.id, { t: this.offPort(v), n: v.level, k: v.id });
    const l = Array.from(cell.values()).sort(function (a, b) { return b.n - a.n || a.k - b.k; }), took = []; let done = 0;
    const free = p.units.filter(function (u) { return u.type === UT.WARSHIP && u.active && (!u.cls || u.cls === 2) && !u.storing && !u.fol; }), used = new Set();
    if (!free.length) return 'Dafür brauchst du freie Zerstörer oder U-Boote';
    for (const e of l) {
      if (done >= 4 || used.size >= free.length) break; const x = e.t % W, y = (e.t / W) | 0; if (took.some(function (o) { return Math.hypot(o[0] - x, o[1] - y) < 2 * c; })) continue;
      let b = null, bd = Infinity; for (const u of free) { if (used.has(u) || map.wcomp[u.tile] !== map.wcomp[e.t]) continue; const d = (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y); if (d < bd) { bd = d; b = u; } }
      if (b && this.moveWarship(p, e.t, b.id)) { used.add(b); took.push([x, y]); done++; }
    }
    if (!done) return cell.size ? 'Keines deiner Schiffe kommt auf seine Seewege' : q.name + ' hat keinen Hafen';
    if (p === this.human) this.say(done + (done === 1 ? ' Schiff lauert' : ' Schiffe lauern') + ' auf den Seewegen von ' + q.name, 'info');
    return '';
  };
  // How goods get from a to b (27.12.2026, Lenno: a contract needs a link): 'see' a port of each on the same water, one
  // in reach of the other and not blockaded; 'bahn' neighbours whose factories lie near each other; 'luft' the airfield
  // of one reaches an airfield or a town of the other (28.12.2026, Lenno: «wenn ein Flugzeug das erreichen kann, kann man
  // Verträge machen»; Technik only, oil and steel are too heavy). '' no way.
  const ends = function (g, p) {
    const l = { see: [], fab: [], luft: [], town: [] };
    for (const u of p.units) if (u.active && u.built) { if (u.type === UT.PORT) { if (!g.isShut(u)) l.see.push(u); } else if (u.type === UT.FACTORY) l.fab.push(u); else if (u.type === UT.SILO && u.cls === 1) l.luft.push(u); else if (u.type === UT.CITY) l.town.push(u); }
    return l;
  };
  const within2 = function (A, B, r) { for (const u of A) for (const v of B) { const d = r(u, v); if ((u.x - v.x) * (u.x - v.x) + (u.y - v.y) * (u.y - v.y) <= d * d) return true; } return false; };
  Game.prototype.dealWay = function (a, b, mine, good) {
    const g = this, A = mine || ends(this, a), B = ends(this, b), wc = this.map.wcomp, s = this.S * (this.reach || 1);
    const sea = function (u) { return (g.hafen ? g.portRange(u.level, g.shipTop(u.level)) : 1e9) * s; };
    if (A.fab.length && B.fab.length && this.neighbors(a).ids.has(b.id) && within2(A.fab, B.fab, function () { return g.R.rail * H_.railWay; })) return 'bahn';
    if (within2(A.see, B.see, function (u, v) { return wc[u.water] === wc[v.water] ? Math.max(sea(u), sea(v)) : -0.1; })) return 'see';
    if (good === 'oel' || good === 'stahl') return '';   // (28.12.2026, Lenno: planes bring goods and Technik, no oil)
    const air = function () { return G.LANG.cargoR * s; };
    return within2(A.luft, B.luft, air) || within2(A.luft, B.town, air) || within2(B.luft, A.town, air) ? 'luft' : '';
  };
  // The freighter of contract d with what is loaded, from the seller a to the buyer b: the nearest pair, one of the two an airfield
  Game.prototype.dealFly = function (d, a, b) {
    const A = ends(this, a), B = ends(this, b), r = G.LANG.cargoR * this.S * (this.reach || 1); let x = null, y = null, bd = r * r;
    const look = function (l, m, k) { for (const u of l) for (const v of m) { const q = ((u.x - v.x) * (u.x - v.x) + (u.y - v.y) * (u.y - v.y)); if (q <= r * r && q * k < bd) { bd = q * k; x = u; y = v; } } };
    look(A.luft, B.luft, 0.25); look(A.luft, B.town, 1); look(A.town, B.luft, 1); if (!x) return false;   // (rather to an airfield)
    const u = this.newUnit(UT.CARGO, a, x.tile); u.sx = u.x; u.sy = u.y; u.dx = y.x; u.dy = y.y; u.dist = Math.max(1, Math.hypot(y.x - u.x, y.y - u.y));
    u.prog = 0; u.speed = this.R.nukeSpeed * G.LANG.cargoSpeed; u.dst = y.id; u.tid = b.id; u.gold = 0; u.good = d.good; u.load = Math.round(d.load); u.deal = d.id; u.pr = d.free ? 0 : W_.deal + Math.min(0.15, (this.ticks - d.from) / 60000); d.load = 0; this.addUnit(u); return true;
  };
  // a contract is over: what still lay on the apron goes back into the store of the seller
  Game.prototype.dealDrop = function (d) { const a = this.players[d.a]; if (d.load > 0 && a.st) a.st[d.good] += d.load; d.load = 0; };
  const cargo0 = Game.prototype.tickCargo;
  Game.prototype.tickCargo = function (u) {
    if (!u.load) { cargo0.call(this, u); return; }
    u.prog += u.speed / u.dist;
    if (u.prog < 1) { u.x = u.sx + (u.dx - u.sx) * u.prog; u.y = u.sy + (u.dy - u.sy) * u.prog; return; }
    u.x = u.dx; u.y = u.dy; this.removeUnit(u);
    this.unload(u, u.owner, u.dx, u.dy);
  };
  // What u carries for a contract is there: into the store of the buyer, who pays; at war by now it stays with the seller a
  Game.prototype.unload = function (u, a, x, y) {
    const b = this.players[u.tid], k = u.good, back = !b || !b.alive || this.atWar(a, b);
    const to = back ? a : b; if (!to.alive) return;
    const n = Math.min(u.load, Math.max(0, this.storeOfGood(to, k) - (to.st ? to.st[k] : 0))); if (!to.st) return;
    to.st[k] += n; if (back) return; if (u.load > n && a.st) a.st[k] += u.load - n;   // (no room: it takes the rest home)
    if (!u.pr || !(n > 0)) return;
    const pay = Math.min(Math.max(0, b.gold), n * this.mkP[k] * u.pr); this.spend(b, 'buy', pay); this.earn(a, 'deal', pay);
    const h = this.human; if (h && (a === h || b === h)) this.fx.push({ k: 'coin', x: x, y: y, gx: x, gy: y, t: this.ticks, mine: true, amt: Math.round(pay) });
  };
  // The ship of contract d: from the port of a to the nearest one of b on the same water, open and in reach. Enemies of
  // the two can take it on its way like any merchant; then what it carries is theirs
  Game.prototype.dealSail = function (d, a, b) {
    const A = ends(this, a).see, B = ends(this, b).see, wc = this.map.wcomp, s = this.S * (this.reach || 1), g = this; let x = null, y = null, bd = Infinity;
    const sea = function (u) { return (g.hafen ? g.portRange(u.level, g.shipTop(u.level)) : 1e9) * s; };
    for (const u of A) for (const v of B) { if (wc[u.water] !== wc[v.water]) continue; const q = Math.hypot(u.x - v.x, u.y - v.y); if (q < bd && q <= Math.max(sea(u), sea(v))) { bd = q; x = u; y = v; } }
    if (!x) return false;
    const key = x.water * this.N + y.water, path = this.pathCache.get(key);
    if (!path) {
      if (path === undefined && this.pathQ.length < 12) { this.pathCache.set(key, null); this.requestPath(x.water, y.water, (w) => { if (w) this.pathCache.set(key, w); else this.pathCache.delete(key); }, false, true); }
      return false;
    }
    const u = this.newUnit(UT.TRADE, a, x.water); u.path = path; u.pi = 0; u.home = x.tile; u.dstPort = y; u.captured = false; u.gold = 0; u.hits = 1;
    u.kind = d.load > 4e6 ? 2 : d.load > 1e6 ? 1 : 0; if (this.hafen) u.hits = G.HAFEN.ships[u.kind].hits;
    u.good = d.good; u.load = Math.round(d.load); u.deal = d.id; u.tid = b.id; u.pr = d.free ? 0 : W_.deal + Math.min(0.15, (this.ticks - d.from) / 60000); d.load = 0; this.addUnit(u); return true;
  };
  Game.prototype.dealLand = function (u, port) {
    const p = u.owner, h = this.human; this.removeUnit(u);
    if (!u.captured) { this.unload(u, p, port.x, port.y); return; }
    if (p.st) p.st[u.good] = Math.max(p.st[u.good], Math.min(this.storeOfGood(p, u.good), p.st[u.good] + u.load));
    if (p === h) this.say('Gekapertes Schiff bringt ' + fmt(u.load) + ' ' + G.goodName(u.good), 'good');
  };
  G.wayEnds = ends; G.WAYS = { see: ['port', 'Schiff'], bahn: ['factory', 'Bahn'], luft: ['airfield', 'Flugzeug, nur Technik'] };
  // what would link them, in one line
  Game.prototype.noWay = function (p, q, good) {
    if ((good === 'oel' || good === 'stahl') && this.dealWay(p, q)) return G.GOOD[good].name + ' kommt nur mit Schiff oder Bahn';
    const A = ends(this, p), B = ends(this, q), near = this.neighbors(p).ids.has(q.id);
    if (p.shutK >= 1) return 'Deine Häfen sind blockiert';
    if (q.shutK >= 1) return 'Die Häfen von ' + q.name + ' sind blockiert';
    if (B.see.length && !A.see.length) return 'Keine Verbindung: Bau einen Hafen';
    if (B.luft.length && !A.luft.length) return 'Keine Verbindung: Bau einen Flugplatz, von dem ein Flugzeug hinkommt';
    if (near && B.fab.length) return 'Keine Verbindung: Bau eine Fabrik näher an seiner';
    if (A.see.length && B.see.length) return 'Ausser Reichweite: Bau einen Hafen näher bei ' + q.name + ' oder deinen aus';
    return q.name + ' hat keinen Hafen und keinen Flugplatz in deiner Reichweite. Bau einen Flugplatz näher bei ihm, eine Stadt als Ziel genügt';
  };

  // ---------- sanctions ----------
  // p calls the world to stop trading with q. Its friends join, whoever likes it better than q, and against the giant
  // everybody who is no friend of the giant. What counts is not how many but how rich they are: q.sanK, 0 to 1.
  const big = function (g, q) { return q.tiles > g.map.landTiles * G.AI_WELT.top[0]; };
  Game.prototype.sanctionWhy = function (p, q) {
    if (!q || q === p || !q.alive || q.type === PT.BOT) return 'Nicht möglich';
    if (this.friendly(p, q)) return q.name + ' ist dein Verbündeter';
    return p.sankAt > this.ticks ? 'Wieder in ' + Math.ceil((p.sankAt - this.ticks) / 600) + ' min' : '';
  };
  // would o join p against q? A nation decides at once, a person is not asked
  Game.prototype.sanctionJoin = function (o, p, q) {
    if (!o || !o.alive || o === p || o === q || o.type !== PT.NATION || this.friendly(o, q)) return false;
    return o.allies.has(p.id) || this.atWar(o, q) || big(this, q) || this.relation(o, p) - this.relation(o, q) >= H_.sank.like;
  };
  Game.prototype.sanction = function (p, q) {
    const why = this.sanctionWhy(p, q); if (why) return why;
    const T = this.ticks; let n = 0; p.sankAt = T + H_.sank.ask;
    if (!p.embargo.has(q.id)) p.embargo.add(q.id);
    if (p.type === PT.NATION) (p.sank || (p.sank = {}))[q.id] = T + H_.sank.run;
    for (const o of this.players) if (this.sanctionJoin(o, p, q)) { o.embargo.add(q.id); (o.sank || (o.sank = {}))[q.id] = T + H_.sank.run; n++; }
    this.relate(q, p, -40); this.sankTick();
    const k = Math.round(100 * (q.sanK || 0));
    if (p === this.human) this.say(n ? 'Sanktionen gegen ' + q.name + ': ' + n + (n === 1 ? ' Land macht' : ' Länder machen') + ' mit, zusammen ' + k + ' % der Weltwirtschaft' : 'Niemand macht bei deinen Sanktionen mit: Du brauchst mehr Freunde', n ? 'good' : 'warn');
    else if (q === this.human && n) this.say(p.name + ' ruft Sanktionen gegen dich aus: ' + k + ' % der Weltwirtschaft handeln nicht mehr mit dir', 'bad');
    return '';
  };
  // every 10 s: who has had enough of it, and what share of the world's economy does not trade with each realm
  Game.prototype.sankTick = function () {
    const T = this.ticks, ps = this.players; let all = 0;
    for (const p of ps) if (p && p.alive && p.type !== PT.BOT) { all += p.income || 0; p.sanN = 0; if (p.sank) for (const id in p.sank) if (p.sank[id] <= T) { delete p.sank[id]; if (!this.atWar(p, ps[id])) p.embargo.delete(+id); } }
    for (const p of ps) if (p && p.alive && p.type !== PT.BOT) for (const id of p.embargo) { const q = ps[id]; if (q && q.alive && q.type !== PT.BOT) q.sanN = (q.sanN || 0) + (p.income || 0); }
    for (const p of ps) if (p && p.alive && p.type !== PT.BOT) { p.sanK = all > (p.income || 0) ? Math.round(100 * Math.min(1, p.sanN / (all - (p.income || 0)))) / 100 : 0; delete p.sanN; }
  };
  // what p gets on the world market for what it has too much of
  Game.prototype.sellAt = function (p) { return W_.sell * (1 - H_.sank.sell * (p.sanK || 0)); };

  // ---------- pressure and demands ----------
  // what weighs on q from p: [sum, [[what, points], …]]
  Game.prototype.pressOf = function (p, q) {
    const l = [], war = this.atWar(p, q), will = q.will === undefined ? 100 : q.will;
    if (war) l.push(['Verlorenes Land und Städte', H_.will * (100 - will)]);
    l.push(['Bomben', within((q.hurt && q.hurt[p.id] || 0) * H_.bomb[0], 0, H_.bomb[1])]);
    let mine = 0, all = 0; for (const v of q.units) if (v.type === UT.PORT) { all += v.level; if (this.isShut(v) && v.shutBy === p.id) mine += v.level; }
    l.push(['Blockade der Häfen', all ? H_.shut * mine / all : 0]);
    l.push(['Deine grössere Armee', within((p.troops / Math.max(1, q.troops) - 1) * H_.army[0], 0, H_.army[1])]);
    l.push(['Sanktionen der Welt', p.embargo.has(q.id) ? H_.sank.press * (q.sanK || 0) : 0]);
    let s = 0; for (const e of l) { e[1] = Math.round(e[1]); s += e[1]; }
    return [Math.min(100, s), l];
  };
  Game.prototype.wantWhy = function (p, q, good, free) {
    if (!q || q === p || !q.alive || q.type === PT.BOT || this.friendly(p, q)) return 'Nicht möglich';
    if (STOCK.indexOf(good) < 0 && !(good === 'gold' && free)) return 'Nicht möglich';
    if (p.asked && p.asked[q.id] > this.ticks) return q.name + ' überlegt noch';
    if (good !== 'gold' && !((q.fl && q.fl[good]) > 1500 * W_.unit) && !((q.st && q.st[good]) > 15000 * W_.unit)) return q.name + ' hat kein ' + G.GOOD[good].name;
    for (const d of this.deals) if (d.a === q.id && d.b === p.id && d.good === good) return 'Läuft schon';
    return '';
  };
  Game.prototype.demand = function (p, q, good, free) {
    const why = this.wantWhy(p, q, good, free); if (why) return why;
    (p.asked || (p.asked = {}))[q.id] = this.ticks + H_.ask;
    if (q.type === PT.HUMAN) {
      const l = q.dealAsk || (q.dealAsk = []); l.push({ id: ++this.dealN, p: p.id, good: good, sell: 0, free: free ? 1 : 0, want: 1, at: this.ticks }); if (l.length > 4) l.shift();
      if (q === this.human) this.emit({ k: 'deal', id: l[l.length - 1].id, p: p.id, good: good, sell: 0, want: 1, free: free ? 1 : 0 });
      return '';
    }
    if (this.pressOf(p, q)[0] < H_.press[free ? 'free' : 'trade']) { this.relate(q, p, -5); return q.name + ' lehnt ab: der Druck reicht noch nicht'; }
    this.giveIn(p, q, good, free);
    return '';
  };
  // q gives in to p: the war and the stop of trade are over, and it delivers
  Game.prototype.giveIn = function (p, q, good, free) {
    if (this.atWar(p, q)) this.makePeace(p, q);
    p.embargo.delete(q.id); q.embargo.delete(p.id);
    this.relate(q, p, Math.max(0, 5 - this.relation(q, p)));
    if (q.hurt) delete q.hurt[p.id];
    this.addDeal(q, p, good, free);
    if (p === this.human) this.say(q.name + ' gibt nach: ' + (free ? 'liefert dir zehn Minuten lang ' + G.goodName(good) + ' umsonst' : 'verkauft dir wieder ' + G.goodName(good)), 'good');
  };
  const hurt = function (g, q, by, lost) {
    if (!by || by === q || !(lost > 0)) return;
    const h = q.hurt || (q.hurt = {}); h[by.id] = Math.round(1e4 * ((h[by.id] || 0) + lost / Math.max(10, q.cnt[UT.CITY] + q.cnt[UT.FACTORY] + q.cnt[UT.PORT] + lost))) / 1e4;
  };

  // ---------- what bombs do to buildings ----------
  // planes on a field and ships in a port go down with it
  Game.prototype.goneWith = function (v, by, lost, L0) {
    const p = v.owner, all = !v.active || !v.built; let n = 0, s = 0;
    if (v.type === UT.SILO && v.cls === 1 && v.air) {
      const max = all ? 0 : this.airSlots(v);
      for (let i = 0; i < 200 && this.airCount(v) - (v.airOut | 0) > max; i++) { let k = null; for (const t of G.AIR_KINDS) if (v.air[t] > 0 && (k === null || v.air[t] > v.air[k])) k = t; if (k === null) break; this.takePlane(v, k, 0, true); n++; }
    } else if (v.type === UT.PORT) {
      if (v.store && all) for (const k in v.store) { s += v.store[k] | 0; v.store[k] = 0; }
      const r = 7 * this.S; for (const u of p.units.slice()) if (u.type === UT.WARSHIP && u.active && (u.x - v.x) * (u.x - v.x) + (u.y - v.y) * (u.y - v.y) <= r * r) {
        u.hp -= (all ? 1 : 0.5 * lost / Math.max(1, L0)) * this.shipFull(u); if (u.hp <= 0) { this.fx.push({ k: 'pop', x: u.x, y: u.y, air: 0 }); this.removeUnit(u); s++; }
      }
    }
    if (p === this.human && (n || s)) this.say((n ? n + (n === 1 ? ' Flugzeug' : ' Flugzeuge') + ' am Boden' : s + (s === 1 ? ' Schiff' : ' Schiffe') + ' im Hafen') + ' zerstört', 'bad');
  };
  const hit0 = Game.prototype.structHitBy, town0 = Game.prototype.cityHit, hurt0 = Game.prototype.cityHurt, say0 = Game.prototype.repSay;
  Game.prototype.structHitBy = function (v, by, share) {
    if (!this.eco) return hit0.call(this, v, by, share);
    const L0 = v.level, was = v.built; hit0.call(this, v, by, share);
    const lost = !v.active || (was && !v.built) ? L0 : L0 - v.level; hurt(this, v.owner, by, lost); this.goneWith(v, by, lost, L0);
  };
  Game.prototype.cityHit = function (u, type, inner, by) {
    if (!this.eco) return town0.call(this, u, type, inner);
    const L0 = u.level; town0.call(this, u, type, inner); hurt(this, u.owner, by, u.active ? L0 - u.level : L0);
  };
  // a person clicks to repair (or lets it run by itself: p.autoRep); builders halve the price
  Game.prototype.cityHurt = function (u, lost) {
    if (!this.eco) return hurt0.call(this, u, lost);
    const c0 = u.repC || 0; hurt0.call(this, u, lost);
    u.repC = Math.round(c0 + lost * H_.fix * this.ecoLevel(u.owner) * (lv(this, u.owner, 'repar') ? 0.5 : 1));
    this.repWeigh(u.owner);
    if (u.owner.type === PT.HUMAN && !u.owner.autoRep) u.repWait = 1;
  };
  Game.prototype.repSay = function (u) {
    return u.repWait && u.active && u.repLv ? '. Klick sie an: Reparieren für ' + fmt(u.repC) + ' Gold' : say0.call(this, u);
  };
  Game.prototype.fix = function (p, tile, auto) {
    if (auto !== undefined) p.autoRep = auto ? 1 : 0;
    let n = 0;
    for (const u of p.units) if (u.repWait && (auto || tile < 0 || u.tile === tile)) { u.repWait = 0; n++; }
    return n || auto !== undefined ? '' : 'Nichts zu reparieren';
  };
  // A bomb cuts the tracks it falls on; they mend themselves
  Game.prototype.cutRails = function (x, y, r) {
    if (!this.eco) return;
    const W = this.W, T = this.ticks, r2 = r * r; let told = false;
    for (const e of this.rails) {
      if (x < e.x0 - r || x > e.x1 + r || y < e.y0 - r || y > e.y1 + r) continue;
      let at = -1, bd = r2 + 1;
      for (let i = 6; i < e.path.length - 6; i++) { const t = e.path[i], dx = t % W - x, dy = (t / W | 0) - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; at = t; } }
      if (at < 0) continue;
      const p = e.a.owner;
      e.cutUntil = T + H_.cut * (lv(this, p, 'repar') > 1 ? 1 / 3 : 1); e.hit = at;
      if (p === this.human && !told) { told = true; this.say('Gleise zerbombt: in ' + Math.round((e.cutUntil - T) / 10) + ' s fahren sie wieder', 'warn'); }
    }
  };
  const boom0 = Game.prototype.detonate;
  Game.prototype.detonate = function (u) { boom0.call(this, u); if (this.eco) this.cutRails(u.dx, u.dy, Math.max(1.5, G.blastR(this.R, u.type)[0] * 0.8)); };

  // ---------- what a war costs at home ----------
  Game.prototype.tire = function (p, dead) { if (p.type !== PT.BOT && dead > 0) p.tireN = Math.min(100, (p.tireN || 0) + H_.tire * dead / Math.max(1, this.maxTroops(p))); };
  const lost0 = Game.prototype.ecoLost, rate0 = Game.prototype.ecoRate, cost0 = Game.prototype.ecoWarCost, base0 = Game.prototype.ecoBase, earn0 = Game.prototype.earn;
  Game.prototype.ecoLost = function (t, a, n, dead, kill) { lost0.call(this, t, a, n, dead, kill); if (dead >= 0) { this.tire(a, dead); this.tire(t, kill); } };
  // the share of its taxes a country still pays
  Game.prototype.homeMul = function (p) { return (1 - H_.tired * (p.tireN || 0) / 100) * (p.kw ? 1 - H_.kw.less : 1); };
  Game.prototype.ecoRate = function (p) { const b = this.baseRate(p); return b + (rate0.call(this, p) - b) * this.homeMul(p); };
  Game.prototype.ecoWarCost = function (troops, t, a) { return cost0.call(this, troops, t, a) * (a.kw ? H_.kw.war : 1) * (lv(this, a, 'wdokb') ? 0.7 : 1); };
  Game.prototype.ecoBase = function (p, type, cls, i) { const c = base0.call(this, p, type, cls, i); return p.kw && (G.matOf(type, cls) || G.isPlane(type) || G.WELT.arms[type]) ? Math.round(c * H_.kw.arms) : c; };
  Game.prototype.earn = function (p, k, n) { earn0.call(this, p, k, p.kw && n > 0 && (k === 'fab' || k === 'prod' || k === 'site') ? n * (1 - H_.kw.less) : n); };
  Game.prototype.warEco = function (p, on) {
    on = on ? 1 : 0; if ((p.kw || 0) === on) return '';
    const c = p.type === PT.HUMAN && this.opts.infiniteGold ? 0 : Math.round((p.income || 0) * H_.kw.move);
    if (p.gold < c) return 'Umstellen kostet ' + fmt(c) + ' Gold';
    if (c > 0) this.spend(p, 'arms', c);
    p.kw = on; return '';
  };
  // what being at war costs p a second
  Game.prototype.warKeep = function (p) { let n = 0; if (p.war) for (const k in p.war) { const q = this.players[k]; if (q && q.alive && !q.white) n++; } return n ? (p.income || 0) * Math.min(H_.mob[2], H_.mob[0] + H_.mob[1] * (n - 1)) : 0; };
  Game.prototype.homeTick = function () {
    for (const p of this.players) {
      if (!p || !p.alive || p.type === PT.BOT) continue;
      if (p.tireN) { p.tireN -= H_.rest * 10; if (p.tireN < 0) p.tireN = 0; }
      if (this.ticks % 100 === 4 && p.hurt) for (const k in p.hurt) { p.hurt[k] = Math.round(p.hurt[k] * H_.fade * 1e4) / 1e4; if (p.hurt[k] < 0.004) delete p.hurt[k]; }
      const mob = this.warKeep(p); if (mob > 0 && !(p.type === PT.HUMAN && this.opts.infiniteGold)) this.spend(p, 'mob', Math.min(Math.max(0, p.gold), mob));
    }
  };
  // what p pays on the world market, times the price
  Game.prototype.buyAt = function (p) { return W_.buy * (1 + H_.dear * (p.shutK || 0) + H_.sank.buy * (p.sanK || 0)); };

  // ---------- the end of a match ----------
  Game.prototype.winAt = function () {
    return this.eco ? H_.win[0] + (H_.win[1] - H_.win[0]) * within(((this.eraN || 0) - H_.winEra[0]) / (H_.winEra[1] - H_.winEra[0]), 0, 1) : G.LANG.winShare;
  };

  const tick0 = Game.prototype.ecoTick, exec0 = Game.prototype.ecoExec, contr0 = Game.prototype.dealWhy;
  Game.prototype.ecoTick = function () {
    tick0.call(this);
    const T = this.ticks;
    if (T % 20 === 15) this.blockTick();
    if (T % 10 === 4) this.homeTick();
    if (T % 100 === 14) this.eraTick();
    if (T % 100 === 64) this.sankTick();
    if (T % 10 === 8) this.radarTick();
  };
  Game.prototype.dealWhy = function (p, q, good, sell) {
    const why = contr0.call(this, p, q, good, sell);
    return why || (this.eco && !this.dealWay(p, q, null, good) ? this.noWay(p, q, good) : '');
  };
  Game.prototype.ecoExec = function (p, c, q) {
    switch (c.k) {
      case 'send': return this.send(p, q, c.g, +c.r);
      case 'want': return this.demand(p, q, c.g, !!c.free);
      case 'block': return this.blockade(p, q);
      case 'hunt': return this.hunt(p, q);
      case 'sank': return this.sanction(p, q);
      case 'kw': return this.warEco(p, !!c.on);
      case 'fix': return this.fix(p, c.t >= 0 ? c.t | 0 : -1, c.auto === undefined ? undefined : !!c.auto);
    }
    return exec0.call(this, p, c, q);
  };
})(globalThis.G = globalThis.G || {});
