(function (G) {
  'use strict';
  // «Rework», 27.12.2026 (Lenno: «one can do nothing against an attack on the ground», «wedges bug and stay where they are»,
  // «suddenly somebody got the whole of Australia»; doku/welt.md, «Abwehr am Boden»). Only with game.eco.
  //   cluster bombs  two fighters drop them on troops, a short way only: an attack on the own land melts under them, a
  //                  wedge most of all. The one weapon against troops; buildings stay whole
  //   supply         behind every attack lies its depot (at.dep), as in reality: a cruise missile, bombs or cluster bombs
  //                  on it, and the attack goes on slower and with more losses for a while
  //   bombers        lay a carpet: a row of cluster bombs along their way
  //   wedges         a counter-attack takes at most half of a wedge and never ends it at one blow
  //   giving up      a beaten nation shows the white flag and does nothing any more (28.12.2026)
  //   refit at sea   a warship told to change its outfit sails home by itself, is refitted and stays in the port
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, within = G.within;
  const B_ = G.ABWEHR = {
    // r: what they cover (tiles x S), far: the share of a fighter's reach; kill: of an attack's troops per plane, first with
    // little of its front below, then with all of it; home: of the troops at home, all on the land below
    clu: { r: 9, far: 0.5, kill: [0.025, 0.12], home: 4, homeMax: 0.012, pair: 2, see: 3 },
    sup: { back: 26, near: 6, cut: 400, loss: 1.4, time: 1.7, least: 20000 },   // the depot: how far behind the front (tiles x S), how near a blow must fall, ticks it is out, what that makes of the attack's losses and pace; attacks smaller than this have none
    carpet: { n: 5, gap: 0.9, load: 0.45 },         // a bomber's row: how many, how far apart (x the radius), how strong each
    meet: 0.5, meetT: 300,                          // a wedge: how much of it one counter-attack takes, ticks until the next can
    beach: [110, 300],   // a landing: tiles of front it counts as at first, ticks until that is gone
    boat: [10, 15],      // a troop boat: ticks at the own coast to load, at the beach until the troops are ashore
    white: 0.3   // giving up: the share of its army that stays
  };
  // ---------- cluster bombs ----------
  Game.prototype.cluR = function () { return Math.max(5, B_.clu.r * this.S * (this.reach || 1)); };
  Game.prototype.cluReach = function (f) { return this.jetRange(f) * B_.clu.far; };
  const check0 = Game.prototype.buildCheck;
  Game.prototype.buildCheck = function (p, type, tile, cls, fresh, pick) {
    if (!this.eco || type !== UT.CLUSTER) return check0.call(this, p, type, tile, cls, fresh, pick);
    const res = { ok: false, why: '', cost: 0, tile: tile, port: null, silo: null, stored: false }, x = tile % this.W, y = (tile / this.W) | 0;
    if (!p.alive || this.phase !== 'play') { res.why = 'Nicht möglich'; return res; }
    res.cost = this.ecoCost(p, UT.CLUSTER);
    let bd = Infinity, any = false, far = false;
    for (const f of p.units) {
      if (!G.isField(f)) continue; any = true;
      if (!f.air || !(f.air[UT.FIGHTER] > 0) || f.still > this.ticks) continue;
      const d = (f.x - x) * (f.x - x) + (f.y - y) * (f.y - y), r = this.cluReach(f);
      if (d > r * r) { far = true; continue; }
      if (pick && f.id === pick) { res.silo = f; bd = -1; } else if (d < bd) { bd = d; res.silo = f; }
    }
    const o = this.players[this.owner[tile]];
    if (!res.silo) res.why = !any ? 'Dafür brauchst du einen Flugplatz mit Jägern' : far ? 'Zu weit: Streubomben gehen nur nahe am Flugplatz' : 'Kein Jäger bereit: kaufe welche im Hangar';
    else if (!this.map.land[tile]) res.why = 'Nur auf Land';
    else if (this.ticks < this.immuneUntil) res.why = 'Schonfrist läuft noch';
    else if (o && o !== p && !this.friendly(p, o) && !this.mayWar(p, o)) res.why = this.lockWhy(p);
    else if (o && o !== p && this.friendly(p, o)) res.why = o.name + ' ist dein Verbündeter';
    else if (!this.oilOk(p, W_.oilSortie)) res.why = 'Zu wenig Öl: Flugzeuge bleiben am Boden';
    else if (p.gold < res.cost) res.why = 'Zu wenig Gold';
    else res.ok = true;
    return res;
  };
  const build0 = Game.prototype.build;
  Game.prototype.build = function (p, type, tile, cls, fresh, pick) {
    if (!this.eco || type !== UT.CLUSTER) return build0.call(this, p, type, tile, cls, fresh, pick);
    const c = this.buildCheck(p, type, tile, cls, fresh, pick); if (!c.ok) return null;
    this.ecoTake(p, type); this.spend(p, 'arms', c.cost); this.burnOil(p, W_.oilSortie);
    const f = c.silo, W = this.W, x = tile % W, y = (tile / W) | 0, d = Math.max(1, Math.hypot(x - f.x, y - f.y)), nx = -(y - f.y) / d, ny = (x - f.x) / d, n = Math.min(B_.clu.pair, f.air[UT.FIGHTER] | 0); let u = null;
    for (let i = 0; i < n; i++) {
      const o = n > 1 ? (i - 0.5) * this.cluR() * 0.7 : 0;
      u = this.newPlane(p, UT.FIGHTER, f, within(Math.round(x + nx * o), 0, W - 1), within(Math.round(y + ny * o), 0, this.H - 1));
      u.job = 'streu'; u.tid = this.owner[tile] !== p.id ? this.owner[tile] : 0; u.delay = i * 6; this.takePlane(f, UT.FIGHTER, u.mk); f.airOut = (f.airOut | 0) + 1; this.addUnit(u);
    }
    const q = this.players[this.owner[tile]]; if (q && q !== p) { this.declareWar(p, q); if (q === this.human) this.say('Jäger von ' + p.name + ' mit Streubomben im Anflug', 'bad'); }
    return u;
  };
  // A front moves on while they fly: where they really let go, the enemy's front nearest to the goal (not farther than `see` radii)
  Game.prototype.clusterAim = function (p, x, y) {
    const r = this.cluR(), W = this.W; let best = -1, bd = r * r * B_.clu.see * B_.clu.see, at0 = null;
    for (const at of this.attacks) {
      if (!at.active || !at.tid || at.a === p || this.friendly(at.a, p)) continue;
      const a = this.players[at.tid]; if (a !== p && !this.friendly(a, p) && !this.atWar(p, at.a)) continue;
      for (const t of at.front) { const tx = t % W, dx = tx - x, dy = (t - tx) / W - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = t; at0 = at; } }
    }
    if (best < 0) return null;
    // the middle of what one row covers there
    let sx = 0, sy = 0, n = 0; const bx = best % W, by = (best / W) | 0; for (const t of at0.front) { const tx = t % W, ty = (t - tx) / W; if ((tx - bx) * (tx - bx) + (ty - by) * (ty - by) <= r * r) { sx += tx; sy += ty; n++; } }
    return [Math.round(sx / n), Math.round(sy / n)];
  };
  // They fall at (x, y): on every attack of an enemy of p whose front runs there, and on the troops at home below
  Game.prototype.clusterFall = function (p, x, y, load, quiet) {
    const C = B_.clu, r = this.cluR(), r2 = r * r, W = this.W; let sum = 0;
    for (const q of this.players) {
      if (!q || !q.alive || q === p || this.friendly(q, p)) continue;
      let hit = 0;
      for (const at of q.out) {
        if (!at.active || !at.tid || !at.front.size) continue;
        const a = this.players[at.tid]; if (a !== p && !this.friendly(a, p) && !this.atWar(p, q)) continue;
        let n = 0; for (const t of at.front) { const tx = t % W, dx = tx - x, dy = (t - tx) / W - y; if (dx * dx + dy * dy <= r2) n++; }
        if (!n) continue;
        const k = Math.min(0.5, load * (C.kill[0] + (C.kill[1] - C.kill[0]) * Math.min(1, 2.5 * n / at.front.size))), dead = at.troops * k; at.troops -= dead; hit += dead;
      }
      if (this.atWar(p, q) && x > q.x0 - r && x < q.x1 + r && y > q.y0 - r && y < q.y1 + r) {
        let n = 0; for (let Y = Math.max(0, Math.ceil(y - r)); Y <= Math.min(this.H - 1, y + r); Y++) for (let X = Math.max(0, Math.ceil(x - r)); X <= Math.min(W - 1, x + r); X++) if ((X - x) * (X - x) + (Y - y) * (Y - y) <= r2 && this.owner[Y * W + X] === q.id) n++;
        const dead = q.troops * Math.min(C.homeMax, C.home * n / Math.max(1, q.tiles)) * load; q.troops -= dead; hit += dead;
      }
      if (hit > 0) { sum += hit; { const w = this.warRec(p, q); if (w) w.kill += hit; const v = this.warRec(q, p); if (v) v.lost += hit; } if (q === this.human && hit > 500) this.say('Streubomben von ' + p.name + ' treffen ' + G.fmtTroops(hit) + ' deiner Truppen', 'bad'); }
    }
    this.trenchHit(x, y, r, 0.2);
    if (quiet) return sum;
    const dep = this.supplyHit(p, x, y, r);
    this.fx.push({ k: 'boom', x: x, y: y, r: r, t: UT.CLUSTER, streu: 1 });
    if (p === this.human && (sum > 100 || !dep)) this.say(sum > 100 ? 'Streubomben: ' + G.fmtTroops(sum) + ' Truppen getroffen' : 'Streubomben: dort standen keine Truppen', sum > 100 ? 'good' : 'info');
    return sum;
  };
  const fight0 = Game.prototype.ecoFighter;
  Game.prototype.ecoFighter = function (u) {
    if (u.job !== 'streu' || u.dogE) { fight0.call(this, u); return; }
    if (u.delay > 0) { u.delay--; return; }
    u.prog += u.speed / u.dist;
    if (u.prog < 1) { u.x = u.sx + (u.dx - u.sx) * u.prog; u.y = u.sy + (u.dy - u.sy) * u.prog; return; }
    u.x = u.dx; u.y = u.dy;
    if (!u.aimed) { u.aimed = 1; const m = this.clusterAim(u.owner, u.x, u.y); if (m && Math.hypot(m[0] - u.x, m[1] - u.y) > this.cluR() * 0.5) { u.sx = u.x; u.sy = u.y; u.dx = m[0]; u.dy = m[1]; u.dist = Math.max(1, Math.hypot(u.dx - u.x, u.dy - u.y)); u.prog = 0; return; } }
    this.clusterFall(u.owner, u.dx, u.dy, G.WAFFEN.load[within((u.mk || 1) - 1, 0, 4)]);
    u.sam = false; this.planeHome(u);
  };
  // a bomber's carpet, along the way it came
  const bomb0 = Game.prototype.bombHit;
  Game.prototype.bombHit = function (u) {
    if (this.eco && u.type === UT.BOMBER) {
      const K = B_.carpet, r = this.cluR() * K.gap, d = Math.max(1, Math.hypot(u.dx - u.sx, u.dy - u.sy)), kx = (u.dx - u.sx) / d * r, ky = (u.dy - u.sy) / d * r; let sum = 0;
      for (let i = 0; i < K.n; i++) { const o = i - (K.n - 1) / 2; sum += this.clusterFall(u.owner, Math.round(u.dx + kx * o), Math.round(u.dy + ky * o), K.load * this.bombLoad(u), true); }
      if (u.owner === this.human && sum > 1000) this.say('Bombenteppich: ' + G.fmtTroops(sum) + ' Truppen getroffen', 'good');
    }
    if (this.eco) this.supplyHit(u.owner, u.dx, u.dy, this.R.clusterOut);
    return bomb0.call(this, u);
  };
  // ---------- supply ----------
  // The depot of an attack: behind its front, on the way to the nearest city, factory or port of its owner
  Game.prototype.depotFind = function (at) {
    const a = at.a, W = this.W, S = this.S * (this.reach || 1); let m = at.near >= 0 ? at.near : -1; if (m < 0) for (const t of at.front) { m = t; break; }
    if (m < 0) return -1;
    const x = m % W, y = (m / W) | 0; let b = null, bd = Infinity;
    for (const u of a.units) if (u.built && G.isStation(u.type)) { const d = (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y); if (d < bd) { bd = d; b = u; } }
    if (!b) return -1;
    bd = Math.max(1, Math.sqrt(bd));
    for (const k of [1, 1.3, 0.75, 0.5]) { const e = Math.min(B_.sup.back * S * k, bd * 0.8), t = Math.round(y + (b.y - y) / bd * e) * W + Math.round(x + (b.x - x) / bd * e); if (this.owner[t] === a.id) return t; }
    return b.tile;
  };
  const front0 = Game.prototype.ecoFront;
  Game.prototype.ecoFront = function (at) {
    front0.call(this, at);
    const C = B_.sup, T = this.ticks, t = this.players[at.tid]; if (!t || t.type === PT.BOT || at.a.type === PT.BOT || at.troops < C.least) { at.dep = -1; return; }
    if (at.dep === undefined || at.dep < 0 || this.owner[at.dep] !== at.a.id || T >= (at.depT || 0)) { at.dep = this.depotFind(at); at.depT = T + 600; }   // (it moves up with the front, once a minute)
    if (at.cutT > T) { at.wl *= C.loss; at.wt *= C.time; }
  };
  // A blow of p at (x, y), r wide: the depots there burn
  Game.prototype.supplyHit = function (p, x, y, r) {
    const W = this.W, R = r + B_.sup.near * this.S * (this.reach || 1); let n = 0;
    for (const at of this.attacks) {
      if (!at.active || !(at.dep >= 0) || at.a === p || this.friendly(at.a, p)) continue;
      const dx = at.dep % W - x, dy = ((at.dep / W) | 0) - y; if (dx * dx + dy * dy > R * R) continue;
      at.cutT = this.ticks + B_.sup.cut; n++;
      this.fx.push({ k: 'boom', x: at.dep % W, y: (at.dep / W) | 0, r: 3, t: UT.CRUISE, bombs: true });
      if (at.a === this.human) this.say('Dein Nachschub gegen ' + this.players[at.tid].name + ' ist getroffen: der Angriff wird langsamer und verlustreicher', 'bad');
      else if (p === this.human) this.say('Nachschub von ' + at.a.name + ' getroffen: sein Angriff stockt', 'good');
    }
    return n;
  };
  const boom0 = Game.prototype.detonate;
  Game.prototype.detonate = function (u) { if (this.eco && u.type !== UT.CLUSTER) this.supplyHit(u.owner, u.dx, u.dy, G.blastR(this.R, u.type)[0]); return boom0.call(this, u); };
  // ---------- wedges ----------
  const meet0 = Game.prototype.meetIncoming;
  Game.prototype.meetIncoming = function (a, t, troops) {
    if (!this.eco) return meet0.call(this, a, t, troops);
    const T = this.ticks;
    for (const inc of a.inc.slice()) {
      if (!inc.active || inc.a !== t || !(troops > 0)) continue;
      const slim = inc.goal >= 0 || inc.spot >= 0;
      if (slim && inc.metT > T) continue;           // the rest goes past it, for the land beside
      const n = Math.min(troops, slim ? inc.troops * B_.meet : inc.troops); if (!(n >= 1)) continue;
      troops -= n; inc.troops -= n; inc.metT = T + B_.meetT;
      if (t === this.human && n > 1000) this.say('Gegenangriff von ' + a.name + ': ' + G.fmtTroops(n) + ' deiner Truppen gefallen' + (inc.troops < 1 ? ', dein Angriff ist gestoppt' : ', der Rest greift weiter an'), 'warn');
      if (inc.troops < 1) this.endAttack(inc, false);
    }
    return Math.max(0, troops);
  };
  // ---------- landings ----------
  // 28.12.2026 (Lenno: «transport ships do not even arrive and the pixel is already there»): over a narrow strait a boat was
  // across within a few ticks, before it was even seen, and the shown ship always follows the game's by a little. So it loads
  // at its own coast first, and lies at the beach (u.wait again) before the land there changes hands. True while it waits
  Game.prototype.boatWait = function (u) {
    if (u.wait > 0) { u.wait--; return true; }
    if (u.pi < u.path.length - 1 || u.ashore) return false;
    u.ashore = true; u.wait = B_.boat[1] - 1;
    return true;
  };
  // 28.12.2026 (Lenno: «when somebody lands by ship it is not smooth at all»): the time of a tile is shared over the front,
  // and a beach is only a cell or two, so after the first cells nothing happened for seconds. At first it now goes on as if
  // its front were B_.beach[0] tiles long; that fades within B_.beach[1] ticks
  Game.prototype.beach = function (at) { return Math.max(at.front.size, B_.beach[0] * Math.max(0, 1 - (this.ticks - at.land) / B_.beach[1])); };
  // more troops by a click while it goes on: where there is only the beach it stays a landing (it must not stall because of
  // the click), with a long border besides the whole front goes along
  Game.prototype.beachMore = function (at) {
    const n = at.front.size; this.refreshFront(at);
    if (at.front.size > 2 * n + 40) at.land = undefined;
  };
  // ---------- giving up ----------
  // 28.12.2026 (Lenno: «surrender out, or simply a white flag as an emoji, and then it does nothing any more; that somebody
  // gets the land, out»). p.white: since when. The realm keeps its land, builds, attacks, trades and shoots no more, its
  // army goes home but for a rest: whoever wants the land has to take it
  Game.prototype.giveUp = function (p) {
    p.white = this.ticks || 1; p.will = 0; p.wz = null; p.troops *= B_.white;
    for (const at of p.out.slice()) this.endAttack(at, false);
    this.deals = this.deals.filter(function (d) { return d.a !== p.id && d.b !== p.id; });
    p.lab = []; p.queue = []; p.tank = 0; p.cas = 0; p.gath = null;
    for (const u of p.units) if (u.air) for (const k of G.AIR_KINDS) u.air[k] = 0;
  };
  const grow0 = Game.prototype.troopGrowth, sam0 = Game.prototype.tickSam, ship0 = Game.prototype.tickWarship, guard0 = Game.prototype.guardOf;
  Game.prototype.troopGrowth = function (p) { return p.white ? 0 : grow0.call(this, p); };
  Game.prototype.tickSam = function (u) { if (!u.owner.white) sam0.call(this, u); };
  Game.prototype.tickWarship = function (u) { if (!u.owner.white) ship0.call(this, u); };
  Game.prototype.guardOf = function (at, t) { return t.white ? 0 : guard0.call(this, at, t); };   // nobody left who throws a small attack back
  // ---------- a warship changes its outfit: it sails home by itself ----------
  const fit0 = Game.prototype.setFit;
  Game.prototype.setFit = function (p, id, cls, f) {
    let u = null; if (this.eco && id) for (const v of p.units) if (v.id === id && v.type === UT.WARSHIP) u = v;
    f = typeof f === 'string' ? f : '';
    if (!u || this.nearYard(p, u)) { if (u) u.toFit = undefined; return fit0.call(this, p, id, cls, f); }
    const why = this.fitWhy(p, u.cls || 0, f); if (why) return why;
    if ((u.fit || '') === f) { u.toFit = undefined; return 'Schon so ausgerüstet'; }
    if (p.gold < this.fitCost(p, u.cls || 0, f)) return 'Zu wenig Gold';
    let port = null, bd = Infinity; for (const v of p.units) if (v.type === UT.PORT && v.built && this.map.wcomp[v.water] === this.map.wcomp[u.tile]) { const d = (v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y); if (d < bd) { bd = d; port = v; } }
    if (!port) return 'Kein eigener Hafen an diesem Gewässer';
    if (u.fol) u.fol = 0;
    if (!this.moveWarship(p, port.water, u.id)) return 'Das Schiff kommt nicht zum Hafen';
    u.toFit = f; u.fitP = port.id; p.fitting = 1;
    return '';
  };
  // (another order on the way calls the refit off)
  const move0 = Game.prototype.moveWarship;
  Game.prototype.moveWarship = function (p, tile, id) { if (this.eco && p.fitting) for (const u of p.units) if (u.id === id && u.toFit !== undefined) u.toFit = undefined; return move0.apply(this, arguments); };
  Game.prototype.fitTick = function (p) {
    let any = 0;
    for (const u of p.units) {
      if (u.type !== UT.WARSHIP || u.toFit === undefined) continue;
      if (!this.nearYard(p, u)) { any = 1; continue; }
      const f = u.toFit, why = fit0.call(this, p, u.id, u.cls || 0, f); u.toFit = undefined;
      if (p === this.human) this.say(why ? 'Umrüsten ging nicht: ' + why : G.SHIP_CLASS[u.cls || 0].name + ' ist umgerüstet und liegt im Hafen', why ? 'warn' : 'good');
    }
    p.fitting = any;
  };
  const tick0 = Game.prototype.ecoTick;
  Game.prototype.ecoTick = function () {
    tick0.call(this);
    const T = this.ticks % 10; if (T !== 5) return;
    for (const p of this.players) { if (!p || !p.alive) continue; if (p.fitting) this.fitTick(p); }
  };
})(globalThis.G = globalThis.G || {});
