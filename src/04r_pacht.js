(function (G) {
  'use strict';
  // «Rework», 31.12.2026 (Lenno: «bei Verbündeten einen Stützpunkt anfragen: Fläche einzeichnen, Preis bieten. Dort stehen
  // keine eigenen Truppen, nur seine, aber ich kann dort bauen»; doku/welt.md, «Stützpunkte»). Only with game.eco.
  // game.pacht: [{ id, g: guest, h: host, x, y, r (a circle in tiles), rent (gold a minute), at, sum }]. The land stays the
  // host's and so do the troops on it; the guest may build a port, silo, airfield, air defences and radars there. It ends
  // with the alliance, when the guest cannot pay, or when the guest gives it up; the buildings then go to the host
  // (langBases, src/04c_lang.js). p.pacAsk: the questions of p, [{ id, q, x, y, r, rent, at, ans, why }]
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, within = G.within, fmt = G.fmt;
  const B_ = G.PACHT = {
    r: [5, 45], max: 0.2,            // radius: at least so many tiles, at most so many x S (28 on small maps), and the largest share of the host's land all bases may take
    base: 0.05, area: 0.6,           // what is fair a minute: this share of the host's income, and so much for all its land
    like: 0.5, wait: 25              // how much the liking (−100 … 100) moves the price asked, ticks until the answer
  };
  const KINDS = function (t) { return t === UT.PORT || t === UT.SILO || t === UT.SAM; };
  const inside = function (g, e, tile) { const x = tile % g.W - e.x, y = ((tile / g.W) | 0) - e.y; return x * x + y * y <= e.r * e.r; };
  G.pachtR = function (g, r) { return within(Math.round(r), B_.r[0], Math.max(28, Math.round(B_.r[1] * g.S * (g.reach || 1)))); };
  // the base of p that covers tile (of anybody with p = null)
  Game.prototype.leaseAt = function (p, tile) { for (const e of this.pacht || []) if ((!p || e.g === p.id) && inside(this, e, tile)) return e; return null; };
  // tiles of q in the circle, counted on every second one of large circles
  Game.prototype.leaseLand = function (q, x, y, r) {
    const st = r > 16 ? 2 : 1; let n = 0;
    for (let dy = -r; dy <= r; dy += st) for (let dx = -r; dx <= r; dx += st) { const X = x + dx, Y = y + dy; if (dx * dx + dy * dy <= r * r && X >= 0 && Y >= 0 && X < this.W && Y < this.H && this.owner[Y * this.W + X] === q.id) n++; }
    return n * st * st;
  };
  // what q finds fair a minute for that land, and the least it takes from p
  Game.prototype.leaseFair = function (q, land) { return Math.max(1e5, Math.round((q.income || 0) * 60 * (B_.base + B_.area * land / Math.max(1, q.tiles)) / 1e4) * 1e4); };
  Game.prototype.leaseLeast = function (p, q, land) { return this.leaseFair(q, land) * within(1 - B_.like * this.relation(q, p) / 100, 0.5, 1.5); };
  // what cannot work at all
  Game.prototype.leaseHard = function (p, q, x, y, r) {
    if (!this.eco || !q || !q.alive || !p.alive || q === p || q.type === PT.BOT) return 'Nicht möglich';
    if (!p.allies.has(q.id)) return 'Nur bei Verbündeten';
    if (!(x >= 0 && y >= 0 && x < this.W && y < this.H) || !(r >= 1)) return 'Nicht möglich';
    const n = this.leaseLand(q, x, y, r); if (n < 40) return 'Zeichne die Fläche auf das Land von ' + q.name;
    let all = n; for (const e of this.pacht || []) if (e.h === q.id) { all += this.leaseLand(q, e.x, e.y, e.r); if ((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y) < (e.r + r) * (e.r + r)) return 'Dort ist schon ein Stützpunkt'; }
    if (all > q.tiles * B_.max) return 'Zu gross: höchstens ' + Math.round(100 * B_.max) + ' % des Landes';
    return '';
  };
  // whether q would say no to this offer, and why
  Game.prototype.leaseMind = function (p, q, x, y, r, rent) {
    if (q.type !== PT.NATION) return '';
    if (this.relation(q, p) < -30) return q.name + ' traut dir nicht: ein Geschenk hilft';
    const cap = q.wz ? q.wz.cap : -1; if (cap >= 0 && inside(this, { x: x, y: y, r: r }, cap)) return 'Nicht in der Hauptstadt';
    return rent < this.leaseLeast(p, q, this.leaseLand(q, x, y, r)) ? q.name + ' will mehr Pacht' : '';
  };
  Game.prototype.leaseAsk = function (p, q, x, y, r, rent) {
    x = Math.round(x); y = Math.round(y); r = G.pachtR(this, r); rent = Math.round(rent);
    if (!(rent >= 0 && rent < 1e13)) return 'Nicht möglich';
    const why = this.leaseHard(p, q, x, y, r); if (why) return why;
    const l = p.pacAsk || (p.pacAsk = []); if (l.some(function (e) { return !e.ans && e.q === q.id; })) return q.name + ' überlegt noch';
    while (l.length > 3) l.shift();
    const e = { id: ++this.dealN, q: q.id, x: x, y: y, r: r, rent: rent, at: this.ticks, ans: 0, why: '' }; l.push(e);
    if (q.type === PT.HUMAN) { const d = q.dealAsk || (q.dealAsk = []); d.push({ id: e.id, p: p.id, good: 'gold', pac: 1, rent: rent, r: r, at: this.ticks }); if (d.length > 4) d.shift(); if (q === this.human) this.say(p.name + ' will bei dir einen Stützpunkt pachten: Fenster «Handel»', 'info'); }
    return '';
  };
  Game.prototype.leaseStart = function (p, q, e) {
    (this.pacht || (this.pacht = [])).push({ id: e.id, g: p.id, h: q.id, x: e.x, y: e.y, r: e.r, rent: e.rent, at: this.ticks, sum: 0 });
    this.relate(q, p, 5); if (p === this.human) this.say(q.name + ' verpachtet dir die Fläche: Du kannst dort bauen', 'good');
  };
  Game.prototype.leaseEnd = function (p, id) {
    const l = this.pacht || [], i = l.findIndex(function (e) { return e.id === id && (e.g === p.id || e.h === p.id); }); if (i < 0) return 'Nicht möglich';
    const e = l[i], a = this.players[e.g], b = this.players[e.h]; l.splice(i, 1);
    for (const u of [a, b]) if (u === this.human) this.say('Stützpunkt bei ' + b.name + ' beendet: Die Gebäude gehen in ' + Math.round(G.LANG.baseLeave / 10) + ' s an ' + b.name, 'warn');
    return '';
  };
  // once a second: answers and rent
  Game.prototype.leaseTick = function () {
    const T = this.ticks;
    for (const p of this.players) {
      if (!p || !p.pacAsk) continue;
      for (let i = p.pacAsk.length - 1; i >= 0; i--) {
        const e = p.pacAsk[i], q = this.players[e.q]; if (e.ans) { if (T - e.at > 600) p.pacAsk.splice(i, 1); continue; }
        if (T - e.at < (q.type === PT.HUMAN && q.alive ? 1200 : B_.wait)) continue;
        const why = q.type === PT.HUMAN ? 'Keine Antwort' : this.leaseHard(p, q, e.x, e.y, e.r) || this.leaseMind(p, q, e.x, e.y, e.r, e.rent);
        e.ans = why ? 2 : 1; e.why = why; e.at = T; if (!why) this.leaseStart(p, q, e); else if (p === this.human) this.say('Stützpunkt abgelehnt: ' + why, 'warn');
      }
    }
    for (const e of (this.pacht || []).slice()) {
      const p = this.players[e.g], q = this.players[e.h], v = e.rent / 60, free = p.type === PT.HUMAN && this.opts.infiniteGold;
      if (!p.alive || !q.alive || !p.allies.has(q.id) || (!free && p.gold < v)) { this.leaseEnd(p, e.id); continue; }
      if (!free) this.spend(p, 'rentO', v); this.earn(q, 'rentI', v); e.sum += v;
    }
  };
  const host0 = Game.prototype.baseHost, why0 = Game.prototype.baseWhy, bases0 = Game.prototype.langBases, check0 = Game.prototype.buildCheck, ans0 = Game.prototype.answerDeal, tick0 = Game.prototype.ecoTick, exec0 = Game.prototype.ecoExec;
  Game.prototype.baseHost = function (p, tile, type) {
    if (!this.eco) return host0.call(this, p, tile, type);
    const e = KINDS(type) && this.leaseAt(p, tile); return e && this.owner[tile] === e.h && p.allies.has(e.h) ? this.players[e.h] : null;
  };
  Game.prototype.baseWhy = function (p, tile, type) {
    if (!this.eco) return why0.call(this, p, tile, type);
    if (this.leaseAt(p, tile)) return 'Hier nur Hafen, Flugplatz, Silo, Flugabwehr und Radar';
    return 'Land von ' + this.players[this.owner[tile]].name + ': Rechtsklick, «Stützpunkt anfragen»';
  };
  Game.prototype.buildCheck = function (p, type, tile, cls, fresh, pick) {
    const res = check0.call(this, p, type, tile, cls, fresh, pick);
    if (res.ok && this.eco && type <= UT.CLOAK && this.pacht && this.owner[tile] === p.id) { const e = this.leaseAt(null, tile); if (e && e.h === p.id) { res.ok = false; res.why = 'Diese Fläche ist verpachtet'; } }
    return res;
  };
  Game.prototype.langBases = function () {
    if (!this.eco) return bases0.call(this);
    const T = this.ticks;
    for (const u of this.structAt.values()) {
      if (!u.base) continue; const q = this.players[u.base], p = u.owner;
      if (!q || !q.alive || this.owner[u.tile] !== q.id) { delete u.base; delete u.baseEnd; continue; }
      // (a port lies on the shore next to the place: a little outside still counts)
      if ((this.pacht || []).some(function (e) { return e.g === p.id && e.h === q.id && (u.x - e.x) * (u.x - e.x) + (u.y - e.y) * (u.y - e.y) <= (e.r + 12) * (e.r + 12); })) { delete u.baseEnd; continue; }
      if (u.baseEnd === undefined) u.baseEnd = T + G.LANG.baseLeave; else if (T >= u.baseEnd) { delete u.base; delete u.baseEnd; this.captureUnit(u, q); }
    }
  };
  Game.prototype.answerDeal = function (p, id, yes) {
    const l = p.dealAsk || [], i = l.findIndex(function (e) { return e.id === id && e.pac; }); if (i < 0) return ans0.call(this, p, id, yes);
    const q = this.players[l[i].p], e = q && (q.pacAsk || []).find(function (o) { return o.id === id && !o.ans; }); l.splice(i, 1); if (!e) return 'Nicht mehr aktuell';
    const why = yes ? this.leaseHard(q, p, e.x, e.y, e.r) : p.name + ' will nicht'; e.ans = why ? 2 : 1; e.why = why; e.at = this.ticks; if (!why) this.leaseStart(q, p, e); else if (q === this.human) this.say('Stützpunkt abgelehnt: ' + why, 'warn');
    return yes ? why : '';
  };
  Game.prototype.ecoTick = function () { tick0.call(this); if (this.ticks % 10 === 3) this.leaseTick(); };
  Game.prototype.ecoExec = function (p, c, q) {
    if (c.k === 'lease') return this.leaseAsk(p, q, +c.x, +c.y, +c.r, +c.v);
    if (c.k === 'leasend') return this.leaseEnd(p, +c.id);
    return exec0.call(this, p, c, q);
  };
  G.leaseText = function (e) { return fmt(e.rent) + ' pro Minute'; };
})(globalThis.G = globalThis.G || {});
