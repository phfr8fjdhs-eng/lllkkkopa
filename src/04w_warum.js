(function (G) {
  'use strict';
  // «Rework», plan 12, step 1 (2.1.2027, Lenno: «irgendwie checkt man nicht, warum es gut oder schlecht läuft, es kommt einfach
  // weniger Geld»; doku/welt.md, «Warum»). It changes no rule, it only notes for every person
  //   p.wy      gold a minute by who it comes from: { 'sea:7': [rate, x, y] } trade by sea with realm 7, 'deal:7' contracts with it,
  //             'cut:7' what 7 captured, 'lost:7' what was lost of the trade with 7 (so a loss is told once, by its captor);
  //             x, y: where it happened last. Smoothed as p.finM (src/04d_welt.js). Shown by src/07s_warum.js
  //   verdict   one sentence when an attack of a person has failed: why
  // And the order «krieg»: war from the card at the pointer, on a merchant with the nearest ship sent after it.
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT;
  const Y_ = G.WARUM = { soft: 0.025, drop: 2e4, big: 0.02 };
  const real = function (p) { return !!p && p.type === PT.HUMAN; };
  Game.prototype.wyNote = function (p, key, n, x, y) {
    if (!this.eco || !real(p) || !(n > 0)) return;
    const m = p.wyN || (p.wyN = {}), e = m[key] || (m[key] = [0, 0, 0]);
    e[0] += n; e[1] = Math.round(x); e[2] = Math.round(y);
  };
  // once a second: what has gathered goes into the smoothed rates
  const home0 = Game.prototype.homeTick;
  Game.prototype.homeTick = function () {
    home0.call(this);
    for (const p of this.players) {
      if (!real(p) || !p.alive) continue;
      const m = p.wy || (p.wy = {}), n = p.wyN || {};
      for (const k in n) if (!m[k]) m[k] = [0, n[k][1], n[k][2]];
      for (const k in m) {
        const e = m[k], a = n[k]; e[0] += ((a ? a[0] * 60 : 0) - e[0]) * Y_.soft; if (a) { e[1] = a[1]; e[2] = a[2]; }
        if (!a && e[0] < Y_.drop) delete m[k];
      }
      p.wyN = {};
    }
  };
  // ---------- the sea ----------
  const trade0 = Game.prototype.tickTrade;
  Game.prototype.tickTrade = function (u) {
    const d = u.dstPort, a = u.owner, b = d && d.owner;
    if (!this.eco || u.captured || u.load || !b || !(u.gold > 0) || !(real(a) || real(b)) || !u.path || u.pi < u.path.length - 1) { trade0.call(this, u); return; }
    const n = this.tradePaid || 0; trade0.call(this, u);
    if ((this.tradePaid || 0) <= n) return;
    this.wyNote(a, 'sea:' + b.id, u.gold, d.x, d.y); this.wyNote(b, 'sea:' + a.id, u.gold * G.WELT.partner, d.x, d.y);
  };
  // what a captured ship costs both sides; the sign over it (fx) shows it: amt, of: whose it was
  const take0 = Game.prototype.captureTrade;
  Game.prototype.captureTrade = function (w, ts) {
    if (!this.eco) { take0.call(this, w, ts); return; }
    const o = ts.owner, np = w.owner, d = ts.dstPort && ts.dstPort.owner, x = ts.x, y = ts.y, n = ts.load ? ts.load * (ts.pr || 1) * (this.mkP[ts.good] || 1) : ts.gold || 0;
    if (d && d !== o) {
      // (freight the buyer has paid for already, u.ord, is the buyer's loss; freight of a contract the seller's)
      if (ts.load) this.wyNote(ts.ord ? d : o, 'cut:' + np.id, n, x, y);
      else for (const e of [[o, d, n], [d, o, n * G.WELT.partner]]) { this.wyNote(e[0], 'cut:' + np.id, e[2], x, y); this.wyNote(e[0], 'lost:' + e[1].id, e[2], x, y); }
    }
    const loser = ts.ord && d ? d : o; take0.call(this, w, ts);
    for (let i = this.fx.length; i-- > 0;) { const f = this.fx[i]; if (f.k !== 'flag') continue; if (f.x === x && f.y === y) { f.amt = Math.round(n); f.of = loser.id; f.by = np.id; } break; }
  };
  // ---------- contracts ----------
  const earn0 = Game.prototype.earn;
  Game.prototype.earn = function (p, k, n, q) { earn0.call(this, p, k, n); if (q && k === 'deal' && p.type === PT.HUMAN) this.wyNote(p, 'deal:' + q.id, n, (q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2); };

  // ---------- an attack is over ----------
  // at.wy: how it stood at its worst while it ran, [times as many troops at home, share of trenches, how much supply was missing, no oil]
  const front0 = Game.prototype.ecoFront;
  Game.prototype.ecoFront = function (at) {
    front0.call(this, at);
    if (!real(at.a) || !at.active) return;
    const t = this.players[at.tid]; if (!t || !t.alive) return;
    const w = at.wy || (at.wy = [0, 0, 0, 0, 0]); let n = 0, k = 0; const st = Math.max(1, Math.floor(at.front.size / 12));
    for (const f of at.front) { if (n++ % st) continue; if (this.trenchAt(t, f) > 0.4) k++; }
    w[0] = t.troops / Math.max(1, at.sum || at.troops); w[1] += (k / Math.max(1, Math.ceil(n / st)) - w[1]) * 0.3; w[2] += ((at.sk || 0) - w[2]) * 0.3; w[3] = this.dry(at.a) ? 1 : 0; w[4] += ((at.air || 0) - w[4]) * 0.3;
  };
  // the sentence: the two strongest reasons
  Game.prototype.verdict = function (at) {
    const w = at.wy, l = []; if (!w) return '';
    const r = w[0];
    if (r >= 1.3) l.push([r / 2, 'Er hatte ' + (r >= 1.8 ? (r >= 9.5 ? 'über 9' : Math.round(r)) + '-mal' : 'mehr als') + (r >= 1.8 ? ' so viele Truppen' : ' deine Truppen')]);
    if (w[1] > 0.3) l.push([w[1] * 2, 'Gräben']);
    if (w[2] > 0.15) l.push([w[2] * 2.5, 'dein Nachschub kam nicht an']);
    if (w[3]) l.push([1.2, 'dir fehlte Öl']);
    if (w[4] < -0.3) l.push([-w[4] * 1.5, 'seine Jäger waren über der Front']);
    l.sort(function (a, b) { return b[0] - a[0]; });
    const s = l.slice(0, 2).map(function (e) { return e[1]; });
    return s.length ? s.map(function (e, i) { return i ? e : e.charAt(0).toUpperCase() + e.slice(1); }).join(' und ') : 'Zu wenig Truppen geschickt';
  };
  const end0 = Game.prototype.endAttack, guard0 = Game.prototype.homeGuard;
  Game.prototype.homeGuard = function (at, a, t) { const on = at.active, r = guard0.call(this, at, a, t); if (r && on) at.said = 1; return r; };
  Game.prototype.endAttack = function (at, refund) {
    const on = at.active, t = at.tid ? this.players[at.tid] : null; end0.call(this, at, refund);
    if (!this.eco || !on || refund || at.said || at.a !== this.human || !at.a.alive || !t || !t.alive || t.type === PT.BOT || !at.wy) return;
    if ((at.sum || 0) < at.a.troops * Y_.big) return;   // (a handful of soldiers)
    this.say('Angriff auf ' + t.name + ' gescheitert: ' + this.verdict(at) + '.', 'warn');
  };

  // ---------- war from the card at the pointer ----------
  // c.s: a merchant of q to go after, with the nearest own ship that may take it
  Game.prototype.warCard = function (p, q, id) {
    if (!q || q === p || !q.alive || q.type === PT.BOT) return 'Nicht möglich';
    if (this.friendly(p, q)) return 'Ihr seid verbündet';
    if (!this.mayWar(p, q)) return this.lockWhy(p);
    const u = id ? this.taker(p, q, id) : null; if (!this.atWar(p, q)) this.declareWar(p, q);
    if (u) return this.jagShip(p, u.id, q, id);
    return '';
  };
  // the nearest free ship of p that can take the merchant `id` of q
  Game.prototype.taker = function (p, q, id) {
    let v = null; for (const e of q.units) if (e.id === id && e.type === UT.TRADE) v = e; if (!v) return null;
    const c = this.map.wcomp; let b = null, bd = Infinity;
    for (const u of p.units) { if (u.type !== UT.WARSHIP || !u.active || (u.cls && u.cls !== 2) || u.storing || u.repair || u.docked || c[u.tile] !== c[v.tile]) continue; const d = (u.x - v.x) * (u.x - v.x) + (u.y - v.y) * (u.y - v.y); if (d < bd) { bd = d; b = u; } }
    return b && this.portNear(p, b.tile) ? b : null;
  };
  const exec0 = Game.prototype.ecoExec;
  Game.prototype.ecoExec = function (p, c, q) { return c.k === 'krieg' ? this.warCard(p, q, c.s | 0) : exec0.call(this, p, c, q); };
})(globalThis.G = globalThis.G || {});
