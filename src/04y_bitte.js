(function (G) {
  'use strict';
  // «Rework», plan 12, step 3 (2.1.2027, Lenno: «Hilferuf finde ich gut, allgemein so, man soll anfragen können»; doku/welt.md,
  // «Bitten»). One way to ask somebody for something, yes or no comes back with the reason:
  //   hilf   «Hilf mir gegen Polen»: it goes to war with him            mit    «Greif Polen mit mir an»: both go to war with him
  //   sperr  «Verkauf Polen nichts mehr»: it stops all trade with him    chip   two top chips for gold (src/04z_chipwerk.js)
  //   ruf    the call for help: hilf to all allies at once. A nation that is attacked calls its allies by itself, a person among
  //          them too. Who joins a war because of a call starts no further call, so no war eats the whole world
  // p.bit: what p asked [{ id, q, g, z, at, ans (0 open, 1 yes, 2 no), why }], q.bitAsk: what waits for person q
  // [{ id, p, g, z, at }]. A nation says yes when it likes the asker better than the other, has its hands free and the other is not
  // too strong; a favour is not done twice in a row (q.fav). Whoever breaks an alliance gets nothing for a long time (p.betT):
  // no favour, no contract.
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT;
  const Q_ = G.BITTE = { think: [20, 30], wait: 900, fav: 3000, again: 600, bet: 6000, need: { hilf: 30, mit: 30, sperr: 10 }, ally: 45, strong: 1.6, busy: 0.8, max: 6, keep: 900, run: 4800, calls: 1, no: 25 };
  const KIND = { hilf: 1, mit: 1, sperr: 1, chip: 1 };
  const real = function (q) { return !!q && q.alive && q.type !== PT.BOT; };
  // has p broken its word lately?
  Game.prototype.betrayer = function (p) { return p.betT > this.ticks; };
  const betWhy = function (g, p) { const o = g.players[p.betQ]; return (p === g.human ? 'Du hast ' : p.name + ' hat ') + (o ? o.name : 'einen Verbündeten') + ' verraten, noch ' + Math.ceil((p.betT - g.ticks) / 600) + ' min traut dir niemand'; };
  // What cannot work at all: '' or why
  Game.prototype.bittHard = function (p, q, k, z) {
    if (!this.eco || !KIND[k] || !real(q) || q === p) return 'Nicht möglich';
    if (this.atWar(p, q)) return 'Ihr seid im Krieg';
    if (k === 'chip') return this.topHard(p, q);
    if (!real(z) || z === p || z === q) return 'Nicht möglich';
    if (this.friendly(p, z)) return z.name + ' ist dein Verbündeter';
    if (this.friendly(q, z)) return q.name + ' ist mit ' + z.name + ' verbündet';
    if (k === 'sperr') return q.embargo.has(z.id) || this.atWar(q, z) ? q.name + ' handelt schon nicht mit ' + z.name : '';
    if (this.atWar(q, z)) return q.name + ' ist schon im Krieg mit ' + z.name;
    if (k === 'hilf' && !this.atWar(p, z)) return 'Du bist nicht im Krieg mit ' + z.name;
    return this.mayWar(q, z) && (k === 'hilf' || this.mayWar(p, z)) ? '' : 'Noch zu früh für Kriege';
  };
  // can q reach z at all: a common border, or ports of q on a sea where z has a coast
  Game.prototype.canReach = function (q, z) {
    if (this.neighbors(q).ids.has(z.id)) return true;
    const c = this.map.wcomp, l = []; for (const u of q.units) if (u.type === UT.PORT && u.built) l.push(c[u.water]);
    return l.length > 0 && z.units.some(function (u) { return u.type === UT.PORT && l.indexOf(c[u.water]) >= 0; });
  };
  // What nation q thinks of it: '' yes, or why not
  Game.prototype.bittMind = function (p, q, k, z) {
    if (k === 'chip') return this.topMind(p, q);
    const T = this.ticks, ally = q.allies.has(p.id);
    if (this.betrayer(p)) return betWhy(this, p);
    if (q.fav && q.fav[p.id] > T) return q.name + ' hat dir gerade erst geholfen';
    const like = this.relation(q, p) + (ally ? Q_.ally : 0) - 0.5 * this.relation(q, z);
    if (k === 'sperr') {
      let n = 0; for (const d of this.deals) if ((d.a === q.id && d.b === z.id) || (d.b === q.id && d.a === z.id)) n++;
      if (like < Q_.need.sperr + 15 * n) return n ? q.name + ' verdient an ' + z.name : q.name + ' kennt dich kaum: ein Geschenk hilft';
      return '';
    }
    if (like < Q_.need[k]) return this.relation(q, z) > 20 ? q.name + ' mag ' + z.name + ' mehr als dich' : q.name + ' will deswegen keinen Krieg: ein Geschenk oder ein Bündnis hilft';
    // (a small war of its own does not hold it back: after ten minutes nearly everybody has one; measured 2.1.2027)
    const w = this.warsOf(q).filter(function (o) { return o.type !== PT.BOT; }).sort(function (a, b) { return b.troops - a.troops || a.id - b.id; }); let busy = 0; for (const o of w) busy += o.troops;
    if (busy > Q_.busy * q.troops) return q.name + ' hat selbst Krieg mit ' + w[0].name;
    if (z.troops > Q_.strong * (q.troops + 0.7 * p.troops)) return z.name + ' ist ' + q.name + ' zu stark';
    if (!this.canReach(q, z)) return q.name + ' kommt nicht nach ' + z.name;
    return '';
  };
  Game.prototype.askBitt = function (p, q, k, z, call) {
    const no = this.bittHard(p, q, k, z); if (no) return no;
    const l = p.bit || (p.bit = []), T = this.ticks, zi = z ? z.id : 0;
    for (const e of l) if (e.q === q.id && e.g === k && e.z === zi) { if (!e.ans) return q.name + ' überlegt noch'; if (e.ans === 2 && T - e.at < Q_.again && !call) return q.name + ' hat eben Nein gesagt'; }
    for (let i = l.length; i-- > 0;) if (l[i].q === q.id && l[i].g === k && l[i].z === zi) l.splice(i, 1);
    while (l.length >= Q_.max) l.shift();
    const e = { id: ++this.dealN, q: q.id, g: k, z: zi, at: T, ans: 0, why: '', call: call ? 1 : 0 }; l.push(e);
    if (q.type === PT.HUMAN) { const a = q.bitAsk || (q.bitAsk = []); if (a.length > 3) a.shift(); a.push({ id: e.id, p: p.id, g: k, z: zi, at: T, c: k === 'chip' ? this.topPrice() : 0 }); if (q === this.human) this.emit({ k: 'bitt', p: p.id, g: k, z: zi }); }
    return '';
  };
  // the call for help against z to all allies
  Game.prototype.callAllies = function (p, z) {
    if (!real(z)) return 'Nicht möglich'; if (!this.atWar(p, z)) return 'Du bist nicht im Krieg mit ' + z.name;
    if (!p.allies.size) return 'Du hast keine Verbündeten. Bitte einzelne Länder unter «Länder»';
    let n = 0, why = ''; for (const id of p.allies.keys()) { const no = this.askBitt(p, this.players[id], 'hilf', z, true); if (no) why = no; else n++; }
    if (n && p === this.human) this.say('Hilferuf gegen ' + z.name + ' an ' + n + (n === 1 ? ' Verbündeten' : ' Verbündete'), 'info');
    return n ? '' : why;
  };
  // yes: what then happens
  Game.prototype.bittDo = function (p, q, k, z) {
    const T = this.ticks;
    if (k === 'chip') return this.topSell(p, q);
    (q.fav || (q.fav = {}))[p.id] = T + Q_.fav;
    if (k === 'sperr') { q.embargo.add(z.id); if (q.type === PT.NATION) (q.sank || (q.sank = {}))[z.id] = T + Q_.run; this.relate(z, q, -25); this.sankTick(); return ''; }
    this.joining = true; this.relate(z, q, -50);
    if (k === 'mit' && !this.atWar(p, z)) this.declareWar(p, z);
    this.declareWar(q, z); this.joining = false;
    return '';
  };
  const SAY = { hilf: ['hilft dir gegen ', 'hilft dir nicht gegen '], mit: ['greift mit dir an: ', 'greift nicht mit dir an: '], sperr: ['verkauft nichts mehr an ', 'handelt weiter mit '] };
  Game.prototype.bittAnswer = function (p, e, why) {
    const q = this.players[e.q], z = e.z ? this.players[e.z] : null, h = this.human;
    if (!why) why = this.bittHard(p, q, e.g, z) || this.bittDo(p, q, e.g, z) || '';
    e.ans = why ? 2 : 1; e.why = why; e.at = this.ticks;
    if (!h || (p !== h && !(e.call && h.allies.has(p.id)) && z !== h)) return;
    if (p === h) { if (e.g === 'chip') this.say(why ? q.name + ' verkauft dir keine Spitzen-Chips: ' + why : q.name + ' liefert dir ' + G.TOP.pack + ' Spitzen-Chips', why ? 'warn' : 'good'); else this.say(q.name + ' ' + SAY[e.g][why ? 1 : 0] + z.name + (why ? '. ' + why : ''), why ? 'warn' : 'good'); } else if (!why && e.g !== 'chip' && q !== h) this.say(q.name + (z === h ? (e.g === 'sperr' ? ' verkauft dir nichts mehr, ' + p.name + ' hat darum gebeten' : ' hilft ' + p.name + ' gegen dich') : ' hilft ' + p.name + ' gegen ' + z.name), z === h ? 'bad' : 'info');
  };
  // once a second
  Game.prototype.bittTick = function () {
    const T = this.ticks;
    for (const p of this.players) {
      if (!p || p.type === PT.BOT) continue;
      if (p.bitAsk) for (let i = p.bitAsk.length; i-- > 0;) { const o = this.players[p.bitAsk[i].p]; if (!o.alive || !p.alive || T - p.bitAsk[i].at > Q_.wait) p.bitAsk.splice(i, 1); }
      if (!p.bit) continue;
      for (let i = p.bit.length; i-- > 0;) {
        const e = p.bit[i], q = this.players[e.q];
        if (!p.alive) { p.bit.splice(i, 1); continue; }
        if (e.ans) { if (T - e.at > Q_.keep) p.bit.splice(i, 1); continue; }
        if (!q.alive) { e.ans = 2; e.at = T; e.why = 'Das Land gibt es nicht mehr'; continue; }
        if (q.type === PT.HUMAN) { if (T - e.at > Q_.wait) this.bittAnswer(p, e, 'Keine Antwort'); continue; }
        if (T - e.at < Q_.think[0] + (e.id * 7) % Q_.think[1]) continue;
        const z = e.z ? this.players[e.z] : null; this.bittAnswer(p, e, this.bittHard(p, q, e.g, z) || this.bittMind(p, q, e.g, z));
      }
    }
  };
  // a person says yes or no
  Game.prototype.bittReply = function (q, id, yes) {
    const l = q.bitAsk || [], i = l.findIndex(function (e) { return e.id === id; }); if (i < 0) return 'Nicht möglich';
    const a = l[i], p = this.players[a.p], e = p.bit && p.bit.find(function (o) { return o.id === id; }); l.splice(i, 1);
    if (!e || e.ans) return 'Zu spät';
    this.bittAnswer(p, e, yes ? '' : q.name + ' will nicht');
    if (e.ans === 1) { this.relate(p, q, 40); return ''; }
    this.relate(p, q, e.g === 'chip' ? -5 : -Q_.no); return yes ? e.why : '';
  };
  // ---------- war: the one who is attacked calls ----------
  const war0 = Game.prototype.declareWar;
  Game.prototype.declareWar = function (a, b, quiet) {
    const fresh = this.eco && a && b && !this.atWar(a, b); war0.call(this, a, b, quiet);
    if (!fresh || !this.atWar(a, b) || this.joining || this.lv || b.type !== PT.NATION || !b.allies.size) return;
    let n = 0; for (const id of b.allies.keys()) { if (n >= Q_.calls) break; if (!this.askBitt(b, this.players[id], 'hilf', a, true)) n++; }
  };
  // ---------- betrayal ----------
  const break0 = Game.prototype.breakAlliance;
  Game.prototype.breakAlliance = function (a, b) {
    const ok = break0.call(this, a, b); if (!ok || !this.eco || this.isTraitor(b)) return ok;
    a.betT = this.ticks + Q_.bet; a.betQ = b.id; let n = 0;
    for (const d of this.deals.slice()) if (d.a === a.id || d.b === a.id) { const q = this.players[d.a === a.id ? d.b : d.a]; if (q.type === PT.NATION && !q.allies.has(a.id)) { this.endDeal(q, d.id); n++; } }
    if (a === this.human) this.say('Du hast ' + b.name + ' verraten: ' + Math.round(Q_.bet / 600) + ' Minuten lang schliesst niemand mehr Verträge mit dir' + (n ? ', ' + n + (n === 1 ? ' Vertrag ist' : ' Verträge sind') + ' geplatzt' : ''), 'warn');
    return ok;
  };
  const mind0 = Game.prototype.dealMind;
  Game.prototype.dealMind = function (p, q, good, sell, more) { return q.type === PT.NATION && this.betrayer(p) && !q.allies.has(p.id) ? betWhy(this, p) : mind0.call(this, p, q, good, sell, more); };

  const exec0 = Game.prototype.ecoExec, tick0 = Game.prototype.ecoTick;
  Game.prototype.ecoExec = function (p, c, q) {
    switch (c.k) {
      case 'bitt': return this.askBitt(p, q, String(c.g), this.players[c.z | 0] || null);
      case 'bittans': return this.bittReply(p, c.id | 0, !!c.y);
      case 'ruf': return this.callAllies(p, q);
    }
    return exec0.call(this, p, c, q);
  };
  Game.prototype.ecoTick = function () { tick0.call(this); if (this.ticks % 10 === 7) this.bittTick(); };
})(globalThis.G = globalThis.G || {});
