(function (G) {
  'use strict';
  // «Rework», 28.12.2026 (Lenno: «it does not matter what one has, oil or so; steel and oil have to do something»;
  // doku/welt.md, «Vorrat»). Only with game.eco. What lies in the store works, and what is missing hurts:
  //   p.sup = { oel, stahl, elek }   1: well supplied, 0: just enough, -1: missing (used, but there is none)
  //   oil        well: ships, planes and attacks quicker; missing: ships crawl, planes stay down, attacks are slow
  //   steel      well: attacks lose fewer troops, buildings stand in half the time; missing: attacks bleed, building is slow
  //   Technik    well: air defence loads quicker, research is cheaper; missing (with air defence of one's own): slower loading
  // A person buys what is missing themself (one click, a contract, a factory), or switches on p.autoB: then it is bought
  // all the time, dearer. A nation buys by itself, as before.
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT;
  const V_ = G.VORRAT = {
    rich: 0.2, keep: 0.1,          // share of the store from which one is well supplied, and down to which one stays it
    auto: 1.3,                     // what buying all the time costs more
    trucks: 0.4,                   // oil an attack on a realm needs, for each worth of steel
    wait: 50,                      // ticks something is said to be missing after it was last asked for in vain
    oel: { ship: [0.65, 1.15], air: [0.8, 1.15], war: [1.2, 0.9] },   // [missing, well]: pace of ships and planes, time of an attack
    stahl: { loss: [1.25, 0.88], build: [1.5, 0.5] },
    elek: { load: [1.35, 0.8], tech0: [1, 0.8] }
  };
  const KEYS = ['oel', 'stahl', 'elek'];
  Game.prototype.supOf = function (p, k) { return this.eco && p && p.sup ? p.sup[k] : 0; };
  const pick = function (s, pair) { return s > 0 ? pair[1] : s < 0 ? pair[0] : 1; };
  Game.prototype.supK = function (p, k, what) { return pick(this.supOf(p, k), V_[k][what]); };
  // does p buy what is missing by itself?
  Game.prototype.autoBuys = function (p) { return p.type !== PT.HUMAN || !!p.autoB; };
  Game.prototype.lack = function (p, k) { (p.lackT || (p.lackT = {}))[k] = this.ticks; };
  const burn0 = Game.prototype.burnOil;
  Game.prototype.burnOil = function (p, n) {
    if (this.autoBuys(p) || this.opts.infiniteGold || !p.st || p.st.oel >= n) return burn0.call(this, p, n);
    const own = p.st.oel; if (own > 0) burn0.call(this, p, own);
    if (p.fl) p.fl.uoel += (n - own) * 0.6; this.mkD.oel += n - own;
    p.oilDry = this.ticks; this.lack(p, 'oel'); return false;
  };
  // once a second, after everything has been used
  const TEXT = {
    oel: 'Kein Öl mehr: Schiffe und Angriffe werden langsam, Flugzeuge bleiben am Boden. Kauf Öl unter «Güter».',
    stahl: 'Kein Stahl mehr: Deine Angriffe verlieren mehr Truppen, Bauen dauert länger. Kauf Stahl unter «Güter».',
    elek: 'Keine Technik mehr: Deine Flugabwehr lädt langsamer. Kauf Technik unter «Güter».'
  };
  const home0 = Game.prototype.homeTick;
  Game.prototype.homeTick = function () {
    home0.call(this);
    const T = this.ticks;
    for (const p of this.players) {
      if (!p || !p.alive || p.type === PT.BOT || !p.st) continue;
      if (p.st.elek < 1 && !(p.type === PT.HUMAN && this.opts.infiniteGold)) for (const u of p.units) if (u.type === UT.SAM && u.built && u.cls !== 2) { this.lack(p, 'elek'); break; }
      const old = p.sup, now = { oel: 0, stahl: 0, elek: 0 }; let same = !!old;
      for (const k of KEYS) {
        const f = p.st[k] / this.storeOfGood(p, k), l = p.lackT && p.lackT[k];
        now[k] = f >= (old && old[k] > 0 ? V_.keep : V_.rich) ? 1 : l !== undefined && T - l < V_.wait ? -1 : 0;
        if (old && old[k] !== now[k]) same = false;
        if (now[k] < 0 && !(old && old[k] < 0) && p === this.human && !(p.supSaid && T - (p.supSaid[k] || -1e9) < 1200)) { (p.supSaid || (p.supSaid = {}))[k] = T; this.say(TEXT[k], 'warn'); }
      }
      if (!same) p.sup = now;
    }
  };
  // ---------- what it does ----------
  const ship0 = Game.prototype.shipSpeed;
  Game.prototype.shipSpeed = function (u) { return ship0.call(this, u) * this.supK(u.owner, 'oel', 'ship'); };
  const air0 = Game.prototype.planeMul;
  Game.prototype.planeMul = function (p, type) { return air0.call(this, p, type) * this.supK(p, 'oel', 'air'); };
  const load0 = Game.prototype.samReload;
  Game.prototype.samReload = function (u) { const n = load0.call(this, u); return this.eco ? Math.round(n * this.supK(u.owner, 'elek', 'load')) : n; };
  const war0 = Game.prototype.warMul;
  Game.prototype.warMul = function (a, t, narrow, prep, at) {
    const o = war0.call(this, a, t, narrow, prep, at); if (!this.eco || !t || t.type === PT.BOT) return o;
    o.time *= this.supK(a, 'oel', 'war'); o.loss *= this.supK(a, 'stahl', 'loss'); return o;
  };
  const buy0 = Game.prototype.tradeNow;
  Game.prototype.tradeNow = function (p, k, r) { if (k === 'auto') { p.autoB = r > 0 ? 1 : 0; return ''; } return buy0.call(this, p, k, r); };
})(globalThis.G = globalThis.G || {});
