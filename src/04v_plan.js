(function (G) {
  'use strict';
  // «Rework», the plan mode (2.1.2027, Lenno: «Angriff planen, dort sollten auch Vorstösse, alles drin sein»; doku/welt.md,
  // «Plan-Modus»): one plan for everything that attacks, in two steps.
  //   command op   { r: share of the army, a: step, b: step }   a «Zuerst», b «Dann»; a step is { s: strikes, o: orders }
  //     strikes    { u weapon, t goal, s launcher, c class, m model, l further goals of a bomber, po patrol }: as in salvo
  //                (src/04c_lang.js), all of a step land together
  //     orders     { t goal, w 1 to 4 kind of thrust, s, e } as in off, { t } the whole front, { t, sea: 1 } a boat
  // The second step starts when the strikes of the first land; with none there after G.PLAN.wait, and at once if the first
  // is empty. It waits in g.offQ like an offensive (op: 1). The share is split evenly among all orders of both steps.
  const PLAN = G.PLAN = { wait: 150, strikes: 12, orders: 12 }, UT = G.UT, Game = G.Game, within = G.within;
  const okTile = function (g, t) { return t >= 0 && t < g.N && (t | 0) === t; };
  // runs fn with the model and the further goals of a planned strike set (buildCheck and build read them)
  Game.prototype.asked = function (e, fn) {
    if (!this.eco || (!e.l && !e.m)) return fn();
    const go = e.m > 0 && G.isPlane(e.u) ? function () { return G.withModel(e.m, fn); } : fn;
    if (!e.l || e.u !== UT.BOMBER) return go();
    const old = this.goalAsk; this.goalAsk = this.goalList(e.t, e.l); try { return go(); } finally { this.goalAsk = old || null; }
  };
  // a step as it came over the net, in clean numbers; null if it makes no sense
  function clean(g, a) {
    const s = a && a.s || [], o = a && a.o || [], out = { s: [], o: [] };
    if (!Array.isArray(s) || !Array.isArray(o) || s.length > PLAN.strikes || o.length > PLAN.orders) return null;
    for (const e of s) {
      if (!e || !okTile(g, e.t)) return null;
      const v = { u: e.u | 0, t: e.t, s: e.s | 0, c: e.c === 1 ? 1 : 0 };
      if (e.m > 0) v.m = within(e.m | 0, 1, 5); if (Array.isArray(e.l)) v.l = e.l.slice(0, 8).filter(function (t) { return okTile(g, t); }); if (e.po) v.po = 1;
      out.s.push(v);
    }
    for (const e of o) {
      if (!e || !okTile(g, e.t)) return null; const w = e.w === 1 || e.w === 2 || (e.w === 3 && g.punkt) || e.w === 4 ? e.w : 0;
      const v = { t: e.t, w: w, s: okTile(g, e.s) ? e.s : -1, e: okTile(g, e.e) ? e.e : -1, k: 0, sea: e.sea ? 1 : 0 }; if (w === 4 && (v.s < 0 || v.e < 0)) return null;
      out.o.push(v);
    }
    return out;
  }
  Game.prototype.planGo = function (p, c, r) {
    const a = clean(this, c.a), b = clean(this, c.b); if (!a || !b) return 'Nicht möglich';
    const n = a.o.length + b.o.length; if (!n && !a.s.length && !b.s.length) return 'Nichts geplant';
    if (a.o.concat(b.o).filter(function (e) { return e.w > 0; }).length > G.THRUST.max) return 'Höchstens ' + G.THRUST.max + ' Pfeile gleichzeitig';
    let at = this.ticks;
    if (a.s.length) {
      const pl = this.salvoPlan(p, a.s); if (pl.why) return pl.why;
      for (const e of pl.plan) if (!e.late) at = Math.max(at, e.at + e.need);
      const why = this.salvo(p, a.s); if (why) return why;
    } else if (a.o.length) at += PLAN.wait;
    for (const e of a.o.concat(b.o)) if (e.w > 0) e.k = this.prepOf(p, e.t);
    p.prep = []; this.planOrders(p, a.o, r, 0, n);
    if (b.o.length || b.s.length) {
      const e = { op: 1, p: p.id, at: at, r: r, list: b.o, s: b.s, k0: a.o.length, n: n };
      if (at <= this.ticks) this.planStep(e); else (this.offQ || (this.offQ = [])).push(e);
    }
    return '';
  };
  // The second step, when its time has come (langOffTick): what no longer works is said, the rest goes
  Game.prototype.planStep = function (e) {
    const p = this.players[e.p]; if (!p || !p.alive || this.phase !== 'play') return;
    const good = [];
    for (const v of e.s) { const why = this.salvoPlan(p, [v]).why; if (!why) good.push(v); else if (p === this.human) this.say('Plan: ' + why, 'warn'); }
    if (good.length) this.salvo(p, good);
    this.planOrders(p, e.list, e.r, e.k0, e.n);
  };
  // The own bombs of the first step leave burnt land that is nobody's: then the nearest field beside it that is somebody's
  Game.prototype.aimLand = function (p, t) {
    const W = this.W, own = this.owner, H = this.H, m = this.zell ? G.CELL : 1; if (!this.map.land[t] || this.players[own[t]]) return t; const x = t % W, y = (t - x) / W;
    for (let r = 1; r < 30; r++) for (let i = -r; i <= r; i++) for (const q of [[x + i, y - r], [x + i, y + r], [x - r, y + i], [x + r, y + i]]) {
      if (q[0] < 0 || q[1] < 0 || q[0] >= W || q[1] >= this.H) continue; const e = q[1] * W + q[0], o = this.players[own[e]]; if (!o || o === p || !this.map.land[e] || this.friendly(p, o)) continue;
      let all = true; for (const k of [-m, m, -m * W, m * W]) { const f = e + k; if (f < 0 || f >= W * H || own[f] !== own[e]) { all = false; break; } } if (all) return e;   // (well within his land: a whole cell of it)
    }
    return t;
  };
  // orders k0 and on of n: each takes its part of what is left, so all get the same
  Game.prototype.planOrders = function (p, list, r, k0, n) {
    const T = this.ticks;
    for (let i = 0; i < list.length; i++) {
      const o = list[i], k = k0 + i, share = within(r / n / Math.max(1e-6, 1 - r * k / n), 0.001, 1); let why = '';
      if (o.w > 0) {
        const t = this.aimLand(p, o.t), tid = this.owner[t], at = this.map.land[t] && tid !== p.id ? this.attack(p, tid, p.troops * share, -1, t, o.w === 3 && !this.punkt ? 1 : o.w, o.s, o.e) : null;
        if (!at) why = 'ein Vorstoss konnte nicht starten'; else if (at.start === T && o.k > 0) { at.prep = o.k; if (at.mom !== undefined) at.mom *= 1 + G.LANG.prepMom * o.k; }
      } else {
        const a = this.actionsAt(p, o.t);
        if (!o.sea && a.canAttack) { if (!this.attack(p, a.tid, p.troops * share, -1, o.t, 0, -1, -1)) why = this.attackWhy || 'Zu wenig Truppen'; }
        else if (a.boat) { if (!this.sendBoat(p, a.boat, p.troops * share)) why = 'Boot kann nicht auslaufen'; }
        else if (this.owner[o.t] !== p.id) why = a.why || 'ein Angriff konnte nicht starten';
      }
      if (why && p === this.human) this.say('Plan: ' + why, 'warn');
    }
  };
  const exec0 = Game.prototype.ecoExec;
  Game.prototype.ecoExec = function (p, c, q) { return c.k === 'op' ? this.planGo(p, c, within(+c.r || 0, 0.01, 1)) : exec0.call(this, p, c, q); };
})(globalThis.G = globalThis.G || {});
