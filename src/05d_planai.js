(function (G) {
  'use strict';
  // «Rework», plan 12 (2.1.2027): what nations make of the straits, the requests and the top chip works (src/04x_enge.js,
  // 04y_bitte.js, 04z_chipwerk.js). Only with game.eco.
  const Math = G.M, UT = G.UT, PT = G.PT, E_ = G.ENGE, A = G.AI.prototype;
  // ---------- straits (src/04x_enge.js) ----------
  // With a war and destroyers at hand one goes to the strait where most of the enemy's ships pass; in peace a realm with a
  // port close by keeps a ship there
  const fleet0 = A.fleet;
  A.fleet = function () {
    fleet0.call(this);
    const g = this.g, p = this.p, T = g.ticks, L = g.map.straits; if (!g.eco || !g.eng || !L || !L.length || p.cnt[UT.WARSHIP] < 2 || T < (this.engT || 0)) return;
    this.engT = T + 600 + g.rng.int(0, 200); const foes = g.warsOf(p), c = g.map.wcomp, free = p.units.filter(function (u) { return u.type === UT.WARSHIP && u.active && !u.cls && !u.storing && !u.repair && !(u.lie > T) && !u.jag; }); if (!free.length) return;
    let best = null, bs = 0;
    for (const e of g.eng) {
      const s = L[e.id]; if (e.o === p.id) continue; let v = 0;
      for (const q of foes) v += e.by[q.id] || 0;
      if (v < E_.seen) { v = 0; if (!e.o && !e.x) for (const u of p.units) if (u.type === UT.PORT && u.built && c[u.water] === c[s.t] && Math.hypot(u.x - s.x, u.y - s.y) < E_.home * g.S) v = 0.1; }
      else if (e.o && g.friendly(g.players[e.o], p)) v = 0;
      if (v > bs && free.some(function (u) { return c[u.tile] === c[s.t]; })) { bs = v; best = s; }
    }
    if (!best) return;
    let b = null, bd = Infinity; for (const u of free) { if (c[u.tile] !== c[best.t]) continue; const d = (u.x - best.x) * (u.x - best.x) + (u.y - best.y) * (u.y - best.y); if (d < bd) { bd = d; b = u; } }
    if (b && b.fol) b.fol = 0;
    if (b && g.moveWarship(p, best.t, b.id)) b.lie = T + E_.send * 4;   // (lie: the fleet leaves it there, src/05_ai.js)
  };
  // ---------- requests (src/04y_bitte.js) ----------
  // Now and then a nation at war asks: a friend to come along, or a realm that trades with the enemy to stop. Never a person
  // twice within B_.man
  const B_ = { every: [1500, 1200], man: 3000, top: 3000, rich: 1.5, fab: 8, race: 25 }, plan0 = A.plan;
  A.ask = function () {
    const g = this.g, p = this.p, T = g.ticks, r = g.rng; if (g.lv || T < (this.bitT || 0)) return; this.bitT = T + B_.every[0] + r.int(0, B_.every[1]);
    const foes = g.warsOf(p).filter(function (q) { return q.type !== PT.BOT && !q.white; }); if (!foes.length) return;
    let z = foes[0]; for (const q of foes) if (q.troops > z.troops) z = q;
    const hard = z.troops > p.troops * 0.9; let best = null, bs = -15, kind = 'sperr';
    for (const q of g.players) {
      if (!q || !q.alive || q === p || q === z || q.type === PT.BOT || g.atWar(p, q)) continue;
      if (q.type === PT.HUMAN && T < (q.bitMan || 0)) continue;
      const k = hard && (p.allies.has(q.id) || g.relation(p, q) > 20) ? 'hilf' : 'sperr', s = g.relation(p, q) + g.relation(q, p) + (p.allies.has(q.id) ? 50 : 0) - g.relation(q, z) + (q.type === PT.HUMAN ? 10 : 0);
      if (s > bs && !g.bittHard(p, q, k, z)) { bs = s; best = q; kind = k; }
    }
    if (best && !g.askBitt(p, best, kind, z) && best.type === PT.HUMAN) best.bitMan = T + B_.man;
  };
  // ---------- top chip works (src/04z_chipwerk.js) ----------
  // The first rich nations with the research bring one factory up to the level and make it one; the others buy from the holder
  A.topPlan = function () {
    const g = this.g, p = this.p, T = g.ticks, K = G.TOP; if (!g.topOn() || T < (this.topAt || 0)) return; this.topAt = T + 400 + g.rng.int(0, 200);
    const l = g.topList(), mine = l.some(function (e) { return e.p === p; });
    if (!mine && l.length < K.max && !(l.length && T < g.topT + K.second) && g.has(p, 'Lchip2')) {
      let u = null; for (const v of p.units) if (v.type === UT.FACTORY && v.built && !(v.still > T) && g.prodOf(v) !== 'raw' && (!u || v.level > u.level)) u = v;
      if (u && p.gold > K.cost * (u.level >= K.level ? 1 : 0.4)) {
        if (g.prodOf(u) !== 'elek') g.setProd(p, u.id, 'elek');
        for (let i = 0; i < 4 && u.level < K.level; i++) if (!g.upgrade(p, u)) break;
        if (u.level >= K.level) g.topBuild(p, u.id); else this.topAt = T + 100;
      }
      return;
    }
    if (mine || !l.length || (p.tc || 0) >= K.pack || p.gold < g.topPrice() * B_.rich) return;
    if (!(g.lineLv(p, 'tarnb') > 2) && !p.units.some(function (u) { return u.type === UT.SAM && (u.cls || 0) < 2 && u.level === G.LUFT.top - 1; })) return;
    for (const e of l) { if (e.p.type === PT.HUMAN && T < (e.p.bitMan || 0)) continue; if (!g.bittHard(p, e.p, 'chip', null) && !g.askBitt(p, e.p, 'chip', null)) { if (e.p.type === PT.HUMAN) e.p.bitMan = T + B_.top; break; } }
  };
  // the race for the works: realms with a large factory study chips early, as long as there is one to get (measured 2.1.2027:
  // without this the first stood after 51 minutes, too late for a game of 60 to 70)
  const need0 = G.Game.prototype.needLine;
  G.Game.prototype.needLine = function (p) {
    const n = need0.call(this, p); if (!this.topOn() || p.id % 2 || this.topList().length >= G.TOP.max) return n;
    if (p.units.some(function (u) { return u.type === UT.FACTORY && u.level >= B_.fab; })) { const o = Object.assign({}, n); o.chip = (o.chip || 0) + B_.race; return o; }
    return n;
  };
  A.plan = function () { plan0.call(this); if (this.g.eco) { this.ask(); this.topPlan(); } };
})(globalThis.G = globalThis.G || {});
