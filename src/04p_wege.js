(function (G) {
  'use strict';
  // «Rework», 31.12.2026 (Lenno: «man muss nicht Geld haben für alles maxed, mehr Entscheidungen, selten 2 Dinge», «lieber
  // ausbauen als viel Neues bauen»; doku/welt.md, «Was man ganz ausbaut»). Only with game.eco.
  //   the last step   of ships, submarines, jets and carriers, bombers, ground troops, factories is far stronger than the
  //                   one before (power), and dear. Whoever has one of another kind already pays so many times more (twice):
  //                   one kind to the end is normal, two are rare, all of them nobody can pay
  //   levels          a building brings more for a level the higher it is (bigLv); a new one of the same ladder costs more
  //                   the more buildings one has (newMul)
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, S_ = G.STUFEN, within = G.within;
  const E_ = G.WEGE = {
    // by tier, for everything that is not economy (G.STUFEN.gold is what those lines cost)
    gold: [6e6, 40e6, 220e6, 1e9, 4.5e9],
    twice: 2,                        // each other kind that is at its end already: so many times the price on top
    kinds: [
      { id: 'see', name: 'Schiffe', top: ['Lzerst5', 'Lschlacht5'] }, { id: 'sub', name: 'U-Boote', top: ['Luboot4'] },
      { id: 'jet', name: 'Jets und Träger', top: ['Ljaeger5', 'Ltraeger3'] }, { id: 'bomb', name: 'Bomber', top: ['Lbomber4', 'Ltarnb3'] },
      { id: 'land', name: 'Bodentruppen', top: ['Langriff5', 'Lwehr5'] }, { id: 'fab', name: 'Fabriken und Handel', top: ['Lindu5', 'Lstadt5', 'Lhandel5'] }
    ],
    // what the last model has on top: hull and damage of a ship, fighting of a jet, levels of a bomb, losses in the attack, of the attacker
    power: { hull: 1.6, dmg: 1.6, quiet: 0.6, slots: 2, duel: 1.8, jetLv: 4, bombLv: 6, loss: 0.8, wall: 1.25 },
    lv: 0.0125, lvMax: 0.5,          // each level of a building brings so much more than the one before, at most
    fresh: 0.15, free: 4, freshMax: 4   // a new city, factory or port: dearer with each one beyond `free`, at most so many times
  };
  const TOP = {}; for (const k of E_.kinds) for (const id of k.top) TOP[id] = k;
  const ECO = { indu: 1, stadt: 1, handel: 1, bahn: 1, stoff: 1, raff: 1, huette: 1, chip: 1 }, last = function (line, mk) { const l = G.LINE[line]; return !!l && l.steps.length > 1 && mk >= l.steps.length; };
  // the kinds p has brought to the end (or paid for), other than that of step id
  Game.prototype.kindsDone = function (p, id) {
    const out = []; for (const k of E_.kinds) if (k !== TOP[id] && k.top.some(function (t) { return (p.tech && p.tech[t] === 1) || (p.techPaid && p.techPaid[t]); })) out.push(k);
    return out;
  };
  // the kind a nation takes to the end (its lines come about one tier before all others, but never far ahead of industry and cities): by its number, without a port none at sea
  const LINES_OF = E_.kinds.map(function (k) { return k.top.map(function (t) { return t.slice(1).replace(/\d+$/, ''); }); });
  Game.prototype.ownKind = function (p) { let i = (p.id * 5 + (p.id >> 3)) % 6; if (i < 2 && !(p.cnt[UT.PORT] > 0)) i += 3; return LINES_OF[i]; };
  G.topOf = function (id) { return TOP[id] || null; };
  const gold0 = Game.prototype.techGold;
  Game.prototype.techGold = function (p, id) {
    const t = G.TECH_BY[id]; let c = gold0.call(this, p, id); if (!this.eco || !t || !t.line) return c;
    if (!ECO[t.line]) c *= E_.gold[t.tier - 1] / S_.gold[t.tier - 1];
    if (TOP[id]) c *= 1 + E_.twice * this.kindsDone(p, id).length;
    return Math.round(c / 1e5) * 1e5;
  };

  // ---------- the last model ----------
  const P = E_.power, full0 = Game.prototype.shipFull, mul0 = Game.prototype.mkMul, heard0 = Game.prototype.heardR, slots0 = Game.prototype.airSlots, duel0 = Game.prototype.duelOdds, lv0 = Game.prototype.bombLv, strike0 = Game.prototype.strike;
  const topShip = function (g, u) { return !!g.eco && u.type === UT.WARSHIP && u.owner.type !== PT.BOT && last(G.modelLine(UT.WARSHIP, u.cls), u.mk || 1); };
  Game.prototype.shipFull = function (u) { return full0.call(this, u) * (topShip(this, u) ? P.hull : 1); };
  Game.prototype.mkMul = function (u, k) { return mul0.call(this, u, k) * (k === 'dmg' && topShip(this, u) ? P.dmg : 1); };
  if (heard0) Game.prototype.heardR = function (v, k) { return heard0.call(this, v, k) * (topShip(this, v) ? P.quiet : 1); };
  Game.prototype.airSlots = function (u) { return slots0.call(this, u) + (topShip(this, u) && u.cls === 3 ? P.slots : 0); };
  Game.prototype.duelOdds = function (a, b) { const o = duel0.call(this, a, b); if (!this.eco) return o; const r = o / Math.max(1e-6, 1 - o) * (last('jaeger', a.mk || 1) ? P.duel : 1) / (last('jaeger', b.mk || 1) ? P.duel : 1); return r / (1 + r); };
  Game.prototype.bombLv = function (p, type, mk, ship) {
    const n = lv0.call(this, p, type, mk, ship); if (!this.eco || ship !== undefined || !G.isPlane(type) || !last(G.modelLine(type), mk || 1)) return n;
    return n + (type === UT.FIGHTER ? P.jetLv : P.bombLv);
  };
  Game.prototype.strike = function (a, t) { const m = strike0.call(this, a, t); return this.eco ? m * (a && a.tech && a.tech.Langriff5 === 1 ? P.loss : 1) * (t && t.tech && t.tech.Lwehr5 === 1 ? P.wall : 1) : m; };

  // ---------- buildings ----------
  // what a building of level l counts for (used by src/04d_welt.js and 04e_stufen.js wherever a yield is worked out)
  G.bigLv = function (l) { return l * (1 + Math.min(E_.lvMax, Math.max(0, l - 1) * E_.lv)); };
  Game.prototype.newMul = function (p) { return within(1 + E_.fresh * ((p.nB | 0) - E_.free), 1, E_.freshMax); };   // (p.nB: counted once a second, ecoSecond)
  const cost0 = Game.prototype.ecoCost;
  Game.prototype.ecoCost = function (p, type, cls, i) {   // (i: levels already planned, given by upCost; none: a new building)
    const c = cost0.call(this, p, type, cls, i); return i === undefined && (type === UT.CITY || type === UT.FACTORY || type === UT.PORT) && p.type !== PT.BOT ? Math.round(c * this.newMul(p) / 1e5) * 1e5 : c;
  };
})(globalThis.G = globalThis.G || {});
