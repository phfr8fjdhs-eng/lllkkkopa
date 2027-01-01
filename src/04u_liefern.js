(function (G) {
  'use strict';
  // «Rework», 1.1.2027 (plan 11, package 6; Lenno: «echte Routen auf der Karte: Lieferungen kommen mit dem Schiff an, und man
  // kann sie kapern»; doku/welt.md, «Lieferungen»). Only with game.eco.
  //   order      what a person buys on the world market is paid at once and comes with a merchant: from the nearest country
  //              with a port on the same water that makes the good (else any), to the nearest own port. Without a port it
  //              comes over land after G.LIEFER.land ticks (p.ord: { k, n, at, from })
  //   on its way a merchant like any other (u.load, u.tid the buyer, u.ord 1: paid already). Enemies can take it
  //   nations    buy by themselves as before. Once a person at war with them has warships, their oil comes by ship too, and
  //              while a delivery was taken a moment ago (q.cutT) they get nothing from the world market
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT;
  const L_ = G.LIEFER = {
    land: 150, wait: 200,            // ticks over land; after so many without a course by sea it comes over land
    cut: 900,                        // ticks without the world market after a delivery was taken
    min: 1, less: 0.5                // oil ordered by itself: minutes of need, once the store and what is under way hold less than so many
  };
  Game.prototype.coming = function (p, k) {
    let n = 0; for (const o of p.ord || []) if (o.k === k) n += o.n;
    for (const u of this.sent(p)) if (u.good === k) n += u.load;
    return n;
  };
  // the merchants on their way to p with something on board (contracts and the world market)
  Game.prototype.sent = function (p) {
    const l = []; for (const q of this.players) if (q && q !== p && q.cnt && q.cnt[UT.TRADE]) for (const u of q.units) if (u.type === UT.TRADE && u.active && u.load > 0 && u.tid === p.id && !u.captured) l.push(u);
    return l;
  };
  Game.prototype.orderGood = function (p, k, n) {
    const l = p.ord || (p.ord = []), o = l.find(function (e) { return e.k === k; });
    if (o) { o.n += n; return; }
    l.push({ k: k, n: n, at: this.ticks });
  };
  // does a person at war with q have warships? Then its oil comes by ship, where it can be taken
  Game.prototype.watched = function (q) {
    for (const p of this.players) if (p && p.type === PT.HUMAN && p.alive && p !== q && p.cnt[UT.WARSHIP] && this.atWar(p, q)) return true;
    return false;
  };
  const buy0 = Game.prototype.tradeNow;
  Game.prototype.tradeNow = function (p, k, r) {
    if (!(r > 0) || k === 'auto' || !p.st) return buy0.call(this, p, k, r);
    const have = p.st[k]; if (!(have >= 0)) return buy0.call(this, p, k, r);
    const way = this.coming(p, k); p.st[k] = Math.min(this.storeOfGood(p, k), have + way);   // (what is under way needs its room too)
    const from = p.st[k], why = buy0.call(this, p, k, r), n = p.st[k] - from; p.st[k] = have;
    if (!why && n > 0) this.orderGood(p, k, n);
    return why;
  };
  // the nearest pair of ports: a seller that makes the good counts as twice as near
  const course = function (g, p, k) {
    const wc = g.map.wcomp, mine = G.wayEnds(g, p).see; let x = null, y = null, bd = Infinity; if (!mine.length) return null;
    for (const v of g.getPorts()) {
      const q = v.owner; if (q === p || q.type === PT.BOT || !v.active || !g.canTrade(q, p) || g.atWar(p, q)) continue;
      const w = q.fl && q.fl[k] > 1e6 ? 1 : 4;
      for (const u of mine) if (wc[u.water] === wc[v.water]) { const d = ((u.x - v.x) * (u.x - v.x) + (u.y - v.y) * (u.y - v.y)) * w; if (d < bd) { bd = d; x = v; y = u; } }
    }
    return x ? [x, y] : null;
  };
  const arrive = function (g, p, o) {
    const n = Math.min(o.n, Math.max(0, g.storeOfGood(p, o.k) - p.st[o.k])); p.st[o.k] += n;
    if (p === g.human) g.say('Angekommen: ' + G.goodT(o.k, n) + ' ' + G.goodName(o.k), 'good');
  };
  Game.prototype.orderTick = function (p) {
    const T = this.ticks, l = p.ord;
    if (l) for (let i = l.length - 1; i >= 0; i--) {
      const o = l[i]; if (!(o.n > 1)) { l.splice(i, 1); continue; }
      const c = o.by === 'land' ? null : course(this, p, o.k);
      if (!c) { o.by = 'land'; if (T - o.at >= L_.land) { l.splice(i, 1); arrive(this, p, o); } continue; }
      const u = this.freight(c[0].owner, c[0], c[1], o.k, Math.round(o.n));
      if (u) { u.tid = p.id; u.ord = 1; u.pr = 0; l.splice(i, 1); } else if (T - o.at > L_.wait) o.by = 'land';
    }
    // oil that is bought by itself: for a person with the switch on, and for a nation somebody lies in wait for
    if (!this.autoBuys(p) || (p.type === PT.HUMAN && this.opts.infiniteGold) || (p.type !== PT.HUMAN && !this.watched(p)) || !p.cnt[UT.PORT]) return;
    const need = this.oilNeed(p).all; if (!(need > 1e6) || p.st.oel + this.coming(p, 'oel') > need * L_.less) return;
    const price = this.mkP.oel * this.buyAt(p), n = Math.min(need * L_.min, Math.max(0, p.gold) * 0.5 / price); if (!(n > 1e5)) return;
    this.spend(p, 'buy', n * price); this.mkD.oel += n; this.orderGood(p, 'oel', n);
  };
  const auto0 = Game.prototype.autoBuys;
  Game.prototype.autoBuys = function (p) { return auto0.call(this, p) && !(p.type !== PT.HUMAN && p.cutT > this.ticks); };
  const home0 = Game.prototype.homeTick;
  Game.prototype.homeTick = function () {
    home0.call(this); if (this.lv && !this.eco) return;
    for (const p of this.players) if (p && p.alive && p.type !== PT.BOT && p.st && (p.ord && p.ord.length || p.cnt[UT.PORT])) this.orderTick(p);
  };
  const un0 = Game.prototype.unload;
  Game.prototype.unload = function (u, to, a) {
    un0.call(this, u, to, a); u.ord = 0;
    if (a && a !== to && to === this.human) this.say('Angekommen: ' + G.goodT(u.good, u.load) + ' ' + G.goodName(u.good) + ' von ' + a.name, 'good');
  };
  // the way there is closed (a war, the port is gone): what was paid is sent again
  const trade0 = Game.prototype.tickTrade;
  Game.prototype.tickTrade = function (u) {
    const ord = u.ord && !u.captured; trade0.call(this, u); if (!ord || u.active || !u.ord) return;
    const p = this.players[u.tid]; if (p && p.alive) this.orderGood(p, u.good, u.load);
  };
  const take0 = Game.prototype.captureTrade;
  Game.prototype.captureTrade = function (w, ts) {
    const q = ts.load > 0 && !ts.captured && ts.tid ? this.players[ts.tid] : null, by = w.owner; take0.call(this, w, ts);
    if (!q || q === by || !this.eco) return;
    const l = q.lane || (q.lane = {}); l[by.id] = Math.min(20, (l[by.id] || 0) + 1); q.cutT = this.ticks + L_.cut;
    if (q === this.human) this.say(by.name + ' hat deine Lieferung gekapert: ' + G.goodT(ts.good, ts.load) + ' ' + G.goodName(ts.good), 'warn');
  };
})(globalThis.G = globalThis.G || {});
