(function (G) {
  'use strict';
  // «Rework»: the great investments of a country (26.12.2026, Lenno: «neue Investitionen, nicht einfach nur Städte und
  // Leute»; doku/welt.md, «Investitionen»). Only with game.eco. Four lines of five projects, one after the other, each
  // bought once at about its real price. A project raises what the country has already (its cities, its factories, its
  // trade), so it pays the more the larger that is: this is what lets the income bend upwards, without any clock.
  //   p.inv    {line: projects finished}      p.invB   {line: tick the running one is ready}
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, within = G.within;
  const I_ = G.INV = {
    // 30.12.2026: the last projects bring less and cost less. All twenty made an income 66 times as large, so a few realms had
    // thirty times what the middle had and no price fitted both; now it is 25 times
    up: [0.4, 0.55, 0.7, 0.85, 1],             // what the projects of a line add to its kind of income, times each other
    all: [0.08, 0.1, 0.13, 0.16, 0.2],         // the line «Technik»: to every kind of income
    tech: 0.1,                                // and so much off the price of research, a project
    ticks: [450, 600, 900, 1200, 1500],       // building
    size: [0.5, 0.5, 60, 2.5],                // a larger country pays more: a + b x levels / n, at most the last
    less: 0.05, min: 0.45                    // every country that has it already makes it cheaper, down to min
  };
  // id, name, sign, what it raises, [[project, price], …]
  G.INVEST = [
    { id: 'geld', name: 'Finanzen', icon: 'gold', what: 'Steuern aus Städten', steps: [['Nationalbank', 30e6], ['Börse', 220e6], ['Finanzplatz', 0.8e9], ['Staatsfonds', 2e9], ['Weltbank', 5e9]] },
    { id: 'energie', name: 'Energie', icon: 'factory', what: 'Fabriken und Güter', steps: [['Kohlekraftwerk', 40e6], ['Staudamm', 280e6], ['Windpark auf See', 1e9], ['Kernkraftwerk', 3e9], ['Fusionsreaktor', 8e9]] },
    { id: 'handel', name: 'Verkehr', icon: 'port', what: 'Häfen und Frachtflüge', steps: [['Autobahnen', 35e6], ['Containerhafen', 250e6], ['Grossflughafen', 0.9e9], ['Kanal', 2.2e9], ['Magnetbahn', 6e9]] },
    { id: 'technik', name: 'Technik', icon: 'flask', what: 'Alles ein wenig, Forschung billiger', steps: [['Universitäten', 50e6], ['Forschungspark', 320e6], ['Satelliten', 1e9], ['Chipfabrik', 3e9], ['KI-Rechenzentrum', 7e9]] }
  ];
  const BY = Object.create(null); for (const l of G.INVEST) BY[l.id] = l;
  Game.prototype.invLv = function (p, id) { return p.inv ? p.inv[id] | 0 : 0; };
  // what the finished projects of a line multiply its income with; n: as if so many were finished
  Game.prototype.invMul = function (p, id, n) {
    if (n === undefined) n = this.invLv(p, id);
    const l = id === 'technik' ? I_.all : I_.up; let m = 1; for (let i = 0; i < n; i++) m *= 1 + l[i];
    return m;
  };
  const levels = function (p) { return p.cnt[UT.CITY] + p.cnt[UT.FACTORY] + p.cnt[UT.PORT]; };
  Game.prototype.invCost = function (p, id) {
    const n = this.invLv(p, id), l = BY[id]; if (n >= l.steps.length) return 0;
    let have = 0; for (const q of this.players) if (q && q !== p && q.alive && q.type !== PT.BOT && this.invLv(q, id) > n) have++;
    const c = l.steps[n][1] * Math.min(I_.size[3], I_.size[0] + I_.size[1] * levels(p) / I_.size[2]) * Math.max(I_.min, 1 - I_.less * have);
    return Math.round(c / 1e6) * 1e6;
  };
  Game.prototype.invWhy = function (p, id) {
    const l = BY[id]; if (!this.eco || !l || p.type === PT.BOT) return 'Nicht möglich';
    if (this.invLv(p, id) >= l.steps.length) return 'Alles gebaut';
    return p.invB && p.invB[id] ? 'Ist schon im Bau' : '';
  };
  Game.prototype.invest = function (p, id) {
    const why = this.invWhy(p, id); if (why) return why;
    const c = p.type === PT.HUMAN && this.opts.infiniteGold ? 0 : this.invCost(p, id);
    if (p.gold < c) return 'Zu wenig Gold';
    this.spend(p, 'inv', c);
    (p.invB || (p.invB = {}))[id] = this.ticks + I_.ticks[this.invLv(p, id)];
    return '';
  };
  // what the next project of a line would bring p now, in gold a minute (from the means of the last minute, p.finM)
  Game.prototype.invGain = function (p, id) {
    const n = this.invLv(p, id), f = p.finM || {}, v = function (k) { return Math.max(0, f[k] || 0); }, fl = p.fl || {}; if (n >= 5) return 0;
    const goods = 0.8 * ((fl.oel || 0) + (fl.stahl || 0) + (fl.elek || 0));
    if (id === 'geld') return v('city') * I_.up[n];
    if (id === 'energie') return (v('fab') + v('site') + v('prod') + goods) * I_.up[n];
    if (id === 'handel') return (v('sea') + v('air')) * I_.up[n];
    return (v('city') + v('fab') + v('site') + v('prod') + goods + v('sea') + v('air')) * I_.all[n] - Math.min(0, f.tech || 0) * I_.tech;
  };
  // finished ones, once a second; and the mean of the world, for what its towns use up (ecoMarket)
  const sec0 = Game.prototype.ecoSecond;
  Game.prototype.ecoSecond = function () {
    let s = 0, n = 0;
    for (const p of this.players) {
      if (!p || !p.alive || p.type === PT.BOT) continue;
      if (p.invB) for (const id in p.invB) if (this.ticks >= p.invB[id]) {
        delete p.invB[id]; const k = (p.inv || (p.inv = {}))[id] = this.invLv(p, id) + 1;
        if (p === this.human) this.say(BY[id].steps[k - 1][0] + ' fertig: ' + BY[id].what + (id === 'technik' ? '' : ' +' + Math.round(100 * I_.up[k - 1]) + ' %'), 'good');
      }
      s += this.invMul(p, 'energie') * this.invMul(p, 'technik'); n++;
    }
    this.invAll = n ? s / n : 1;
    sec0.call(this);
  };
  // ---------- where it counts ----------
  const fab0 = Game.prototype.fabMul, sea0 = Game.prototype.seaMul, eco0 = Game.prototype.ecoMul, gold0 = Game.prototype.techGold, exec0 = Game.prototype.ecoExec;
  Game.prototype.fabMul = function (p) { return fab0.call(this, p) * this.invMul(p, 'energie') * this.invMul(p, 'technik'); };
  Game.prototype.seaMul = function (p) { return sea0.call(this, p) * this.invMul(p, 'handel') * this.invMul(p, 'technik'); };
  Game.prototype.ecoMul = function (p) { return eco0.call(this, p) * this.invMul(p, 'geld') * this.invMul(p, 'technik'); };
  Game.prototype.techGold = function (p, id) { return Math.round(gold0.call(this, p, id) * (1 - I_.tech * this.invLv(p, 'technik')) / 1e5) * 1e5; };
  Game.prototype.ecoExec = function (p, c, q) { return c.k === 'inv' ? this.invest(p, String(c.g)) : exec0.call(this, p, c, q); };
  // ---------- for the nations (src/05c_weltai.js): the project that pays back first, {id, cost, mins} ----------
  Game.prototype.invBest = function (p) {
    let b = null;
    for (const l of G.INVEST) {
      if (this.invWhy(p, l.id)) continue;
      const c = this.invCost(p, l.id), m = c / Math.max(1, this.invGain(p, l.id)) + I_.ticks[this.invLv(p, l.id)] / 600;
      if (!b || m < b.mins) b = { id: l.id, cost: c, mins: m };
    }
    return b;
  };
  // minutes until one more level of a city, factory or port has paid itself
  Game.prototype.levelMins = function (p) { return this.ecoLevel(p) / Math.max(1, (W_.city * this.ecoMul(p) + W_.fab * this.fabMul(p) * this.railMul(p) + W_.port * this.seaMul(p)) / 3); };
})(globalThis.G = globalThis.G || {});
