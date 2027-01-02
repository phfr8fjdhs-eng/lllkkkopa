(function (G) {
  'use strict';
  // «Rework», plan 12, step 4 (2.1.2027, Lenno: «Chips hat vielleicht nur jemand, also jeder kann auf dem Weltmarkt, aber exklusive
  // Deals nicht; man soll seine Fabrik auch upgraden können, und dann hat vielleicht jemand das zweite in der Runde»;
  // doku/welt.md, «Spitzen-Chipwerk»). Chips as before are made and sold by everybody. The very best ones come out of a top
  // work only: a factory for chips of level T_.level whose owner has the last research on chips, for gold (order «top»). There
  // are at most two in the world, the second earliest T_.second ticks after the first.
  //   u.top   since when this factory is one; p.tc  top chips in the store (pieces, not a good of the market)
  //   use     a B-21 takes two, the last level that makes an air defence better one (G.LUFT.top)
  //   others  buy a pack from the holder (src/04y_bitte.js, kind «chip»): it says yes or no, nobody has to
  //   lost    bombed below T_.keep levels it is gone for everybody, conquered it works for whoever has it now
  // Off with the option «Chips», and in scenes unless def.top says so.
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT;
  const T_ = G.TOP = { level: 15, keep: 8, cost: 1.2e9, max: 2, second: 6000, rate: 2, store: 12, pack: 2, price: 120e6, plane: 2, sam: 1, big: 1.6, pause: 1200 };
  Game.prototype.topOn = function () { return !!this.eco && this.chips() && (!this.lv || !!this.lv.def.top); };
  const free = function (g, p) { return p.type === PT.HUMAN && !!g.opts.infiniteGold; };
  // the top works there are: [{ u, p }]
  Game.prototype.topList = function () {
    const l = []; if (!this.topOn() || !this.topN) return l;
    for (const p of this.players) if (p && p.alive && p.type !== PT.BOT) for (const u of p.units) if (u.type === UT.FACTORY && u.top && u.active) l.push({ u: u, p: p });
    return l;
  };
  // why factory u cannot become one now: '' it can
  Game.prototype.topWhy = function (p, u) {
    if (!this.topOn()) return 'Nicht möglich';
    if (!u || u.owner !== p || u.type !== UT.FACTORY || !u.built) return 'Nicht möglich';
    if (u.top) return 'Ist schon eines';
    const l = this.topList(); if (l.length >= T_.max) return 'Es gibt schon ' + T_.max + ' auf der Welt';
    if (l.length && this.ticks < (this.topT || 0) + T_.second) return 'Das zweite erst in ' + Math.ceil((this.topT + T_.second - this.ticks) / 600) + ' min';
    if (!this.has(p, 'Lchip2')) return 'Braucht Forschung: ' + G.TECH_BY.Lchip2.name;
    if (this.prodOf(u) !== 'elek') return 'Diese Fabrik macht keine Chips';
    if (u.level < T_.level) return 'Ab Stufe ' + T_.level + ', jetzt ' + u.level;
    return p.gold < T_.cost && !free(this, p) ? 'Kostet ' + G.fmt(T_.cost) + ' Gold' : '';
  };
  Game.prototype.topBuild = function (p, id) {
    let u = null; for (const v of p.units) if (v.id === id) u = v; const no = this.topWhy(p, u); if (no) return no;
    const n = this.topList().length; if (!free(this, p)) this.spend(p, 'build', T_.cost);
    u.top = this.ticks; this.topN = 1; this.topT = this.ticks; const h = this.human;
    if (h) this.say((p === h ? 'Du hast' : p.name + ' hat') + ' das ' + (n ? 'zweite' : 'erste') + ' Spitzen-Chipwerk der Welt' + (p === h ? ': B-21 und die letzte Stufe der Flugabwehr gibt es nur damit' : ''), p === h ? 'good' : 'info');
    return '';
  };
  // once a second: what they make, and whether they still stand
  Game.prototype.topTick = function () {
    if (!this.topN || !this.topOn()) return; const h = this.human;
    for (const e of this.topList()) {
      const u = e.u, p = e.p;
      if (u.level < T_.keep) { u.top = 0; if (h) this.say('Das Spitzen-Chipwerk ' + (p === h ? 'in deinem Land' : 'von ' + p.name) + ' ist zerstört', p === h ? 'bad' : 'info'); continue; }
      if (!u.built || u.still > this.ticks || this.dry(p)) continue;
      p.tc = Math.min(T_.store, Math.round(((p.tc || 0) + T_.rate / 60) * 1e4) / 1e4);
    }
  };
  const take0 = Game.prototype.captureUnit;
  Game.prototype.captureUnit = function (u, np) {
    const o = u.owner, top = u.top && u.built && this.topOn(); take0.call(this, u, np); if (!top || u.owner !== np) return;
    if (np.type === PT.BOT) { u.top = 0; return; }
    if (u.level < T_.keep) { np.cnt[u.type] += T_.keep - u.level; u.level = T_.keep; }
    const h = this.human; if (h) this.say((np === h ? 'Du hast' : np.name + ' hat') + ' das Spitzen-Chipwerk von ' + (o === h ? 'dir' : o.name) + ' erobert', np === h ? 'good' : o === h ? 'bad' : 'info');
  };
  // ---------- what needs them ----------
  const has = function (g, p, n) { return (p.tc || 0) >= n || free(g, p) || p.tcT === g.ticks; };   // (tcT: paid for in this very tick)
  Game.prototype.topNeed = function (type, mk) { return type === UT.STEALTH && mk >= 3 && this.topOn() ? T_.plane : 0; };
  const buy0 = Game.prototype.buyMk, ask0 = Game.prototype.refitAsk, pay0 = Game.prototype.ecoTake, refit0 = Game.prototype.refit;
  Game.prototype.buyMk = function (p, type) { const m = buy0.call(this, p, type), n = this.topNeed(type, m); return n && !has(this, p, n) ? 2 : m; };
  Game.prototype.ecoTake = function (p, type, cls, i) {
    const n = G.isPlane(type) ? this.topNeed(type, this.buyMk(p, type)) : 0; pay0.call(this, p, type, cls, i);
    if (n && !free(this, p)) { p.tc = (p.tc || 0) - n; p.tcT = this.ticks; }
  };
  // refitting a Spirit to a Raider: only as many chips as there are (the model below needs none)
  Game.prototype.refitAsk = function (p, u, type, only) {
    if (type !== UT.STEALTH || !this.topOn() || free(this, p) || this.bestMk(p, type) < 3) return ask0.call(this, p, u, type, only);
    const l = this.planesAt(u, type); let n = 0; for (let i = 1; i < 3; i++) if (!only || only === i) n += l[i];
    if (n && (p.tc || 0) >= n * T_.plane) { const a = ask0.call(this, p, u, type, only); if (a) a.tc = n * T_.plane; return a; }
    return null;
  };
  Game.prototype.refit = function (p, id, type, only) {
    let n = 0; if (type === UT.STEALTH) for (const v of p.units) if (v.id === id && v.air) { const a = this.refitAsk(p, v, type, only); n = a && a.tc || 0; }
    const why = refit0.call(this, p, id, type, only); if (!why && n) p.tc -= n; return why;
  };
  // the last level of an air defence
  const last = function (g, u, lv) { return u.type === UT.SAM && (u.cls || 0) < 2 && lv === G.LUFT.top - 1 && g.topOn(); };
  const why0 = Game.prototype.upWhy, up0 = Game.prototype.upgrade, plan0 = Game.prototype.upgradePlan, can0 = Game.prototype.canUpgrade;
  Game.prototype.upWhy = function (p, u) { return this.eco && u && last(this, u, u.level) && !has(this, p, T_.sam) ? 'Stufe ' + G.LUFT.top + ' braucht ' + T_.sam + ' Spitzen-Chip: «Wirtschaft», «Chips»' : why0.call(this, p, u); };
  Game.prototype.canUpgrade = function (p, u) { return can0.call(this, p, u) && !(p.type === PT.NATION && this.eco && last(this, u, u.level) && !has(this, p, T_.sam)); };
  Game.prototype.upgrade = function (p, u) { const l = this.eco && u && last(this, u, u.level), ok = up0.call(this, p, u); if (ok && l && !free(this, p)) p.tc = (p.tc || 0) - T_.sam; return ok; };
  Game.prototype.upgradePlan = function (p, u, want) { if (this.eco && u && u.type === UT.SAM && (u.cls || 0) < 2 && u.level < G.LUFT.top && this.topOn() && !has(this, p, T_.sam)) want = Math.min(want, G.LUFT.top - 1 - u.level); return plan0.call(this, p, u, want); };
  // ---------- buying them from the holder ----------
  Game.prototype.topPrice = function () { return T_.price * T_.pack; };
  Game.prototype.topHard = function (p, q) {
    if (!this.topOn()) return 'Nicht möglich';
    if (!q.units.some(function (u) { return u.top > 0; }) && (q.tc || 0) < T_.pack) return q.name + ' hat kein Spitzen-Chipwerk';
    if ((p.tc || 0) + T_.pack > T_.store) return 'Dein Lager ist voll';
    return p.gold < this.topPrice() && !free(this, p) ? 'Kostet ' + G.fmt(this.topPrice()) + ' Gold' : '';
  };
  Game.prototype.topMind = function (p, q) {
    if (this.betrayer(p)) return p.name + ' hat einen Verbündeten verraten';
    if ((q.tc || 0) < T_.pack) return q.name + ' hat gerade keine übrig';
    if (q.topS && q.topS[p.id] > this.ticks) return q.name + ' hat dir eben welche verkauft';
    const ally = q.allies.has(p.id); if (ally) return '';
    for (const id of q.allies.keys()) if (this.atWar(p, this.players[id])) return 'Du bist im Krieg mit ' + this.players[id].name + ', einem Verbündeten von ' + q.name;
    if (this.relation(q, p) < -10) return q.name + ' traut dir nicht: ein Geschenk hilft';
    return p.tiles > q.tiles * T_.big ? q.name + ' will dich nicht noch stärker machen: nur ein Bündnis hilft' : '';
  };
  Game.prototype.topSell = function (p, q) {
    if ((q.tc || 0) < T_.pack) return q.name + ' hat gerade keine übrig';
    const c = this.topPrice(); if (!free(this, p)) { if (p.gold < c) return 'Zu wenig Gold'; this.spend(p, 'buy', c); }
    q.tc -= T_.pack; p.tc = (p.tc || 0) + T_.pack; this.earn(q, 'deal', c, p); (q.topS || (q.topS = {}))[p.id] = this.ticks + T_.pause; this.relate(q, p, 5); this.relate(p, q, 10);
    return '';
  };
  const exec0 = Game.prototype.ecoExec, tick0 = Game.prototype.ecoTick;
  Game.prototype.ecoExec = function (p, c, q) {
    if (c.k === 'top') return this.topBuild(p, c.s | 0);
    if (c.k === 'pbuy' && c.u === UT.STEALTH && (c.m | 0) === 3 && this.topNeed(c.u, this.bestMk(p, c.u)) && !has(this, p, T_.plane)) return 'Braucht ' + T_.plane + ' Spitzen-Chips: «Wirtschaft», «Chips»';
    return exec0.call(this, p, c, q);
  };
  Game.prototype.ecoTick = function () { tick0.call(this); if (this.ticks % 10 === 8) this.topTick(); };
})(globalThis.G = globalThis.G || {});
