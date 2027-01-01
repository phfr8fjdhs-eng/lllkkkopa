(function (G) {
  'use strict';
  // «Rework», 28.12.2026 (Lenno: «oil is there to keep things running: a small need always, more with ships and planes, more
  // when they fly; without oil ships lie where they are; steel is for making things, no strange buff»; doku/welt.md,
  // «Vorrat»). Only with game.eco.
  //   oil            burns all the time (oilNeed): a little for the land, more for ships, planes and tanks, and for each
  //                  flight. None left: ships lie still, planes stay on the ground, tanks stay behind
  //   steel, chips are used up when something is made of them (G.matOf): what is not in the store cannot be built
  // A person buys what is missing themself (one click, a contract, a factory), or leaves it to p.autoB (on at the start since 1.1.2027, the switch is on the page «Güter»): then it is bought by
  // itself. A nation always does that.
  //   p.vorr = { oel, stahl, elek }   1: plenty there, 0: some, -1: missing. Only shown
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT;
  const V_ = G.VORRAT = {
    rich: 3,                       // minutes of its own need that count as plenty of oil
    again: 0.25,                   // minutes of need that must be there again before ships and planes move after a drought
    warn: 1                        // minutes left at which a person is told
  };
  const KEYS = ['oel', 'stahl', 'elek'];
  Game.prototype.supOf = function (p, k) { return this.eco && p && p.vorr ? p.vorr[k] : 0; };
  // does p buy what is missing by itself?
  Game.prototype.autoBuys = function (p) { return p.type !== PT.HUMAN || !!p.autoB || !!this.opts.infiniteGold; };

  // ---------- oil ----------
  // What p burns a minute without a flight, and for what (one object, used again)
  const NEED = { base: 0, ship: 0, air: 0, tank: 0, all: 0 };
  Game.prototype.oilNeed = function (p) {
    const k = this.has(p, 'sprit') ? 0.75 : 1, dry = this.dry(p), air = this.airKeep(p); let ship = 0;
    for (const u of p.units) {
      if (u.type === UT.WARSHIP) ship += W_.ship[u.cls || 0] * (u.docked || dry ? W_.oilPort : W_.oilShip) * (u.cls === 2 ? W_.oilSub : 1);   // (a submarine waits on its post for little)
    }
    NEED.base = (p.income || 0) * 60 * W_.oilBase; NEED.ship = ship * k; NEED.air = air;
    NEED.tank = (p.tank || 0) * W_.tank * W_.oilTank * (p.out.length ? 2 : 0.3) * k; NEED.all = NEED.base + NEED.ship + NEED.air + NEED.tank;
    return NEED;
  };
  // is there oil worth n for a flight?
  Game.prototype.oilOk = function (p, n) { return !this.dry(p) && (!p.st || p.st.oel >= n || (this.autoBuys(p) && (p.gold >= n * 2 || (p.type === PT.HUMAN && this.opts.infiniteGold)))); };
  const burn0 = Game.prototype.burnOil;
  Game.prototype.burnOil = function (p, n) {
    if (this.autoBuys(p) || !p.st || p.st.oel >= n) return burn0.call(this, p, n);
    const own = p.st.oel; if (own > 0) burn0.call(this, p, own);
    if (p.fl) p.fl.uoel += (n - own) * 0.6;
    p.oilDry = this.ticks; return false;
  };

  // ---------- steel and chips ----------
  // What is missing of the material for a thing that costs base: '' or a sentence
  Game.prototype.matWhy = function (p, base, mat) {
    if (!this.eco || !mat || this.autoBuys(p)) return '';
    const n = this.matNeed(p, base, mat) - (p.st ? p.st[mat] : 0); if (n <= 1) return '';
    return mat === 'elek' ? 'Es fehlen ' + G.goodT(mat, n) + ' Chips: Fenster «Wirtschaft», Seite «Chips»' : 'Es fehlen ' + G.fmt(n) + ' ' + G.GOOD[mat].name + ': kaufen unter «Wirtschaft», «Güter»';
  };
  const check0 = Game.prototype.buildCheck;
  Game.prototype.buildCheck = function (p, type, tile, cls, fresh, pick) {
    const c = check0.call(this, p, type, tile, cls, fresh, pick);
    if (!this.eco || !c.ok || c.gift || c.stored || (G.isPlane(type) && !c.buy)) return c;
    const w = this.matWhy(p, this.ecoBase(p, type, cls), this.matOf(type, cls)); if (w) { c.ok = false; c.why = w; }
    return c;
  };
  const up0 = Game.prototype.upgrade;
  Game.prototype.upWhy = function (p, u) { return this.eco ? this.matWhy(p, this.ecoBase(p, u.type, u.cls), this.matOf(u.type, u.cls)) : ''; };
  Game.prototype.upgrade = function (p, u) { return this.eco && u && this.upWhy(p, u) ? false : up0.call(this, p, u); };
  const plan0 = Game.prototype.upgradePlan;
  Game.prototype.upgradePlan = function (p, u, want) {
    const mat = this.eco && u && !this.autoBuys(p) ? this.matOf(u.type, u.cls) : ''; if (!mat) return plan0.call(this, p, u, want);
    let n = 0, left = p.st ? p.st[mat] : 0; for (; n < want; n++) { left -= this.matNeed(p, this.ecoBase(p, u.type, u.cls, n), mat); if (left < -1) break; }
    return plan0.call(this, p, u, n);
  };

  // ---------- once a second, after everything has been used ----------
  const home0 = Game.prototype.homeTick;
  Game.prototype.homeTick = function () {
    home0.call(this);
    const T = this.ticks;
    for (const p of this.players) {
      if (!p || !p.alive || p.type === PT.BOT || !p.st) continue;
      if (p.autoB === undefined && p.type === PT.HUMAN && !this.lv) p.autoB = 1;   // (1.1.2027, Lenno: «automatisch, aber man kann ausstellen»)
      const need = this.oilNeed(p).all, was = p.vorr, me = p === this.human && (!this.autoBuys(p) || this.dry(p));   // (bought by itself: only said when there is no gold for it)
      if (!this.autoBuys(p) && this.dry(p) && p.st.oel < need * V_.again) p.oilDry = T;
      const now = { oel: 0, stahl: 0, elek: 0 }; let same = !!was;
      for (const k of KEYS) {
        now[k] = k === 'oel' ? (this.dry(p) ? -1 : p.st.oel >= need * V_.rich ? 1 : 0) : p.st[k] >= this.storeOfGood(p, k) * 0.2 ? 1 : p.st[k] < 1e5 && !this.autoBuys(p) ? -1 : 0;
        if (was && was[k] !== now[k]) same = false;
      }
      if (me && need > 1e6) {   // (1.1.2027: everybody is told, without oil the buildings bring half)
        const say = now.oel < 0 ? 2 : p.st.oel < need * V_.warn && !(p.fl && p.fl.oel > need) ? 1 : 0;
        if (say > (p.oilSaid | 0)) this.say(say > 1 ? (p.autoB ? 'Kein Gold für Öl:' : 'Kein Öl mehr:') + ' Gebäude bringen die Hälfte, Schiffe und Flugzeuge stehen.' + (p.autoB ? '' : ' Oben auf Öl klicken und kaufen.') : 'Dein Öl reicht noch eine Minute. Oben auf Öl klicken und kaufen.', 'warn');
        if (say || p.st.oel > need * V_.warn * 1.5) p.oilSaid = say;
      }
      if (!same) p.vorr = now;
    }
  };
  const buy0 = Game.prototype.tradeNow;
  Game.prototype.tradeNow = function (p, k, r) { if (k === 'auto') { p.autoB = r > 0 ? 1 : 0; return ''; } return buy0.call(this, p, k, r); };
})(globalThis.G = globalThis.G || {});
