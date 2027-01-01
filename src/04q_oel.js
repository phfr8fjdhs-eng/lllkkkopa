(function (G) {
  'use strict';
  // «Rework», 31.12.2026 (Lenno: «weniger Ölvorkommen, dafür Öl viel wichtiger, mit Stellvertreterkriegen darum, der
  // Weltmarkt soll spürbar sein»; doku/welt.md, «Öl und Weltmarkt»). Only with game.eco.
  //   scarce      few areas have oil (G.attachSites, src/04d_welt.js), but large ones. A country without oil stands still in
  //               part: ships and planes as before, and cities, factories and ports bring less (G.OEL.dry)
  //   news        now and then something happens on the world market (game.mkE): a war at the largest oil country, new wells,
  //               a building boom. The price moves for some minutes, everybody is told
  //   proxy wars  two countries fight, one of them has oil: large countries back a side each with gold (game.pxw). Who backed
  //               the winner gets its oil cheaply. A person can do the same: gold to a country at war (send); once it is
  //               enough, that country sells its oil at half the price
  //   greed       nations with too little oil pick wars against neighbours that have some (src/05c_weltai.js)
  const Math = G.M, Game = G.Game, PT = G.PT, fmt = G.fmt;
  const O_ = G.OEL = {
    dry: 0.5, slow: 1.3,             // without oil: what its buildings still earn, how much longer its attacks take (1.1.2027; 0.7 and 1 before)
    every: 3600, run: 2400, from: 8, // news: ticks between two at least, how long one lasts, from which age of the world (G.WELT.era)
    war: 1.9, news: [['oel', 1.7, 'Die Öl-Länder fördern weniger: Öl ist knapp'], ['oel', 0.6, 'Neue Ölfelder gefunden: Öl ist billig'], ['stahl', 1.6, 'Überall wird gebaut: Stahl ist knapp'], ['stahl', 0.65, 'Zu viel Stahl auf dem Markt: Stahl ist billig']],
    pxMax: 3, pxEvery: 600, pxGold: 0.08,   // proxy wars at a time, ticks between two payments, share of a minute's income each time
    thanks: 1.2, cheap: 0.5          // help worth so many minutes of its income: it sells its oil, for that share of the price
  };
  // the areas with oil that p holds
  Game.prototype.oilSites = function (p) { let n = 0; for (const s of this.map.sites || []) if (s.good === 'oel' && this.owner[s.t] === p.id) n++; return n; };
  // the realms at war with each other, one of them with oil: [a, b]
  Game.prototype.oilWars = function () {
    const l = [], done = new Set(), own = new Set(); for (const s of this.map.sites || []) if (s.good === 'oel' && this.owner[s.t]) own.add(this.owner[s.t]);
    for (const p of this.players) if (p && p.alive && p.type !== PT.BOT && own.has(p.id)) for (const q of this.warsOf(p)) if (q.type !== PT.BOT && !done.has(q.id * 4096 + p.id)) { done.add(p.id * 4096 + q.id); l.push([p, q]); }
    return l;
  };

  // ---------- the world market ----------
  const market0 = Game.prototype.ecoMarket;
  Game.prototype.ecoMarket = function () {
    market0.call(this);
    const T = this.ticks, e = this.mkE;
    if (e && T < e.until) return;
    if (e) { this.mkE = null; this.mkN = T; }
    if (this.lv || this.era() < O_.from || T - (this.mkN || 0) < O_.every || !this.rng.chance(12)) return;
    let ev = null, top = null; for (const p of this.players) if (p && p.alive && p.fl && p.fl.oel > 1e6 && (!top || p.fl.oel > top.fl.oel)) top = p;
    if (top && this.warsOf(top).some(function (q) { return q.type !== PT.BOT; }) && this.rng.chance(2)) ev = ['oel', O_.war, 'Krieg in ' + top.name + ', dem grössten Öl-Land: Öl wird knapp'];
    else ev = this.rng.pick(O_.news);
    this.mkE = { k: ev[0], f: ev[1], text: ev[2], until: T + O_.run };
    this.say('Weltmarkt: ' + ev[2] + '.', ev[1] > 1 ? 'warn' : 'good');
  };

  // ---------- proxy wars ----------
  Game.prototype.proxyTick = function () {
    const T = this.ticks, l = this.pxw || (this.pxw = []), g = this;
    for (let i = l.length - 1; i >= 0; i--) {
      const e = l[i], a = this.players[e.a], b = this.players[e.b], x = this.players[e.x], y = this.players[e.y];
      if (a.alive && b.alive && this.atWar(a, b)) {
        if (T < e.next) continue; e.next = T + O_.pxEvery;
        for (const [s, q] of [[x, a], [y, b]]) if (s.alive && !this.sendWhy(s, q)) { const v = Math.min(s.gold * 0.3, (s.income || 0) * 60 * O_.pxGold); if (v > 1e5) { this.spend(s, 'gift', v); q.gold += v; e.sum += v; if (q === this.human) this.say(s.name + ' hilft dir im Krieg mit ' + fmt(v) + ' Gold', 'good'); } }
        continue;
      }
      l.splice(i, 1);
      // over: the side that stands, or holds more than at the start, has won; its backer gets the oil
      const da = a.alive && !a.white ? a.tiles / Math.max(1, e.ta) : 0, db = b.alive && !b.white ? b.tiles / Math.max(1, e.tb) : 0, w = da >= db ? a : b, s = w === a ? x : y;
      if (w.alive && s.alive && this.oilSites(w)) { this.dealRoom(w); this.dealRoom(s); }
      const N = this.pxN || (this.pxN = {}), why = !w.alive || !s.alive ? 'tot' : !this.oilSites(w) ? 'kein Öl' : this.dealHard(s, w, 'oel', false).replace(/^.*(Verbindung|Reichweite|Hafen und keinen|viele Verträge|Verträge|Krieg|handelt).*$/, '$1'); N[why || 'ja'] = (N[why || 'ja'] | 0) + 1;
      if (!why) { this.addDeal(w, s, 'oel', 0, O_.cheap); if (this.human && !this.lv) this.say(w.name + ' hat gewonnen und liefert jetzt Öl an ' + s.name, 'info'); }
    }
    if (l.length >= O_.pxMax || this.era() < O_.from || !this.rng.chance(3)) return;
    const wars = this.oilWars().filter(function (e) { return !l.some(function (o) { return (o.a === e[0].id && o.b === e[1].id) || (o.a === e[1].id && o.b === e[0].id); }); });
    if (!wars.length) return; const w = this.rng.pick(wars);
    const big = this.players.filter(function (p) { return p && p.alive && p.type === PT.NATION && p !== w[0] && p !== w[1]; }).sort(function (p, q) { return (q.income || 0) - (p.income || 0) || p.id - q.id; }).slice(0, 8);
    const like = function (p, q) { return g.sendWhy(p, q) ? -1e9 : g.relation(p, q) + (p.allies.has(q.id) ? 60 : 0) + (g.dealWay(p, q) ? 40 : 0); };   // (rather somebody the oil can reach)
    let x = null, y = null, bs = -1e8;
    for (const p of big) for (const q of big) if (p !== q && !p.allies.has(q.id)) { const s = like(p, w[0]) - like(p, w[1]) * 0.5 + like(q, w[1]) - like(q, w[0]) * 0.5 - g.relation(p, q) * 0.3; if (like(p, w[0]) > -1e8 && like(q, w[1]) > -1e8 && s > bs) { bs = s; x = p; y = q; } }
    if (!x) return;
    l.push({ a: w[0].id, b: w[1].id, x: x.id, y: y.id, ta: w[0].tiles, tb: w[1].tiles, at: T, next: T + 50, sum: 0 });
    this.relate(x, y, -15); this.relate(y, x, -15); this.relate(w[1], x, -15); this.relate(w[0], y, -15); this.relate(w[0], x, 10); this.relate(w[1], y, 10);
    if (this.human && !this.lv && !w.includes(this.human)) this.say('Stellvertreterkrieg um Öl: ' + x.name + ' hilft ' + w[0].name + ', ' + y.name + ' hilft ' + w[1].name + '. Mit einem Rechtsklick auf eines der beiden Länder kannst du mitmischen.', 'info');
  };
  // a nation whose contracts are all taken lets the oldest go that no person is part of
  Game.prototype.dealRoom = function (p) {
    if (p.type !== PT.NATION) return; const g = this, l = this.deals.filter(function (d) { return d.a === p.id || d.b === p.id; }); if (l.length < this.dealMax(p)) return;
    const d = l.find(function (e) { return g.players[e.a].type === PT.NATION && g.players[e.b].type === PT.NATION; }); if (d) this.endDeal(p, d.id);
  };
  // gold a person (or anybody) sends to a country at war is help: enough of it, and it sells its oil at a low price
  const send0 = Game.prototype.send;
  Game.prototype.send = function (p, q, what, n) {
    const was = q ? q.gold : 0, why = send0.call(this, p, q, what, n); if (why || what !== 'gold' || !this.eco || !this.warsOf(q).some(function (o) { return o !== p && o.type !== PT.BOT; })) return why;
    const h = q.helpG || (q.helpG = {}); h[p.id] = (h[p.id] || 0) + Math.max(0, q.gold - was);
    if (h[p.id] >= this.helpNeed(q)) this.dealRoom(q);
    if (h[p.id] >= this.helpNeed(q) && this.oilSites(q) && !this.dealHard(p, q, 'oel', false)) { h[p.id] = 0; this.addDeal(q, p, 'oel', 0, O_.cheap); if (p === this.human) this.say(q.name + ' dankt dir für die Hilfe: Öl zum halben Preis', 'good'); }
    return why;
  };
  Game.prototype.helpNeed = function (q) { return Math.max(5e6, (q.income || 0) * 60 * O_.thanks); };

  const tick0 = Game.prototype.ecoTick;
  Game.prototype.ecoTick = function () { tick0.call(this); if (this.ticks % 100 === 84 && !this.lv) this.proxyTick(); };
})(globalThis.G = globalThis.G || {});
