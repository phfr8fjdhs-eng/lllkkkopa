(function (G) {
  'use strict';
  // «Rework», 31.12.2026 (Lenno: «bombs really destroy, for example up to 20 levels, and one sees it before; atom bomb,
  // hydrogen bomb and MIRV always destroy everything»; «short-range missile and cluster bomb become one weapon against
  // troops»; «make the silo better, not twelve short ones»; doku/welt.md, «Bomben, Frontrakete und Silo»). Only with game.eco.
  //   levels     every weapon takes a fixed number of levels off a building, by its kind and model (bombLv): what the preview
  //              says is what happens. A bomber hits the building it aims at in full, what lies beside it half
  //   nuclear    everything in the whole circle is gone, cities too (nukeHit in 04h_handel.js)
  //   front      the front missile (UT.SRBM): from the silo, against troops only, four steps of research
  //   silo       fewer tubes than levels, but they load faster, and a larger silo throws farther
  const Math = G.M, Game = G.Game, UT = G.UT, within = G.within;
  const N_ = G.BOMBEN = {
    // levels off a building: cruise missile by its line, a jet by its weapon («Fernangriff»), a newer jet a little more (jetMk; until 2.1.2027 whatever jet it was,
    // Lenno), ships; bombers by their model (the steps of their research). Nobody destroys at one blow (Lenno, evening)
    lv: { 17: [4, 6, 8, 10, 13], 23: [8, 11, 15, 20], 24: [10, 18, 25] }, agm: [3, 5, 8, 12], ship: [4, 6], seel: 1.6,
    shipMk: 0.25, jetMk: 0.1,                                     // each newer model of a ship (against the coast) and of a jet takes so much more
    side: 0.5,                                                    // a bomber: of it what lies beside the goal
    // the front missile by its step: radius (x a cluster bomb), strength, reach (OpenFront fields of the Earth)
    front: { r: [1.15, 1.3, 1.45, 1.7], load: [2.6, 3, 3.5, 4.2], reach: [190, 240, 300, 380], cap: [0.4, 0.45, 0.5, 0.6] },
    cruise: 420,                                                  // reach of a cruise missile, before 300
    tube: 3, tubes: 8, load: 0.05, far: 0.02, farMax: 0.4         // silo: a tube more every n levels, at most; each level loads and reaches so much better
  };
  const at = function (l, i) { return l[within(i, 0, l.length - 1)]; };
  // Levels weapon `type` of p takes off a building; mk: the model of a plane, ship: the class of the ship that fires
  Game.prototype.bombLv = function (p, type, mk, ship) {
    if (ship !== undefined) return Math.round(N_.ship[ship ? 1 : 0] * (this.lineLv(p, 'seel') > 1 ? N_.seel : 1) * (1 + N_.shipMk * ((mk || 1) - 1)));
    if (type === UT.CRUISE) return at(N_.lv[17], this.lineLv(p, 'cruise') - 1);
    if (type === UT.FIGHTER) return Math.round(at(N_.agm, this.lineLv(p, 'agm')) * (1 + N_.jetMk * ((mk || 1) - 1)));
    if (type === UT.BOMBER || type === UT.STEALTH) return at(N_.lv[type], (mk || 1) - 1);
    return G.isNuclear(type) || type === UT.WARHEAD ? 1e6 : 0;
  };
  // What is left of building v after one hit: its level then, 0: gone (a city too, 2.1.2027)
  // an air defence stands dug in and spread out: a missile takes half of it, a bomber all (2.1.2027)
  G.hardOf = function (v) { return v.type === UT.SAM && v.cls !== 2 ? G.LUFT.hard : 1; };
  Game.prototype.levelAfter = function (p, type, mk, v, ship) {
    const n = this.bombLv(p, type, mk, ship); if (n >= 1e6) return 0; if (!n) return v.level;
    const lost = v.level <= 1 ? 1 : Math.max(1, Math.round(n * (type === UT.CRUISE || type === UT.FIGHTER || ship !== undefined ? G.hardOf(v) : 1) * (v.shelter ? this.shelterF(v.owner) : 1)));
    return Math.max(0, v.level - lost);
  };
  const hit0 = Game.prototype.structHitBy;
  Game.prototype.structHitBy = function (v, by, share) { hit0.call(this, v, by, this.eco && by && !share ? this.bombLv(by, UT.CRUISE) * G.hardOf(v) / Math.max(1, v.level) : share); };
  // ---------- the front missile ----------
  const short = G.UNAME[UT.SRBM]; let inEco = false;
  Object.defineProperty(G.UNAME, UT.SRBM, { get: function () { return (G.Rework ? G.Rework.on : inEco) ? 'Frontrakete' : short; } });   // (without «Rework» it stays what it was)
  const blast0 = Game.prototype.ecoBlast;
  Game.prototype.ecoBlast = function () { inEco = true; blast0.call(this); };
  Game.prototype.frontLv = function (p) { return Math.max(1, this.lineLv(p, 'srbm')); };
  Game.prototype.frontR = function (p) { return this.cluR() * at(N_.front.r, this.frontLv(p) - 1); };
  const boom0 = Game.prototype.detonate;
  Game.prototype.detonate = function (u) {
    if (!this.eco || u.type !== UT.SRBM) return boom0.call(this, u);
    const p = u.owner, i = this.frontLv(p) - 1, m = this.clusterAim(p, u.dx, u.dy) || [u.dx, u.dy];   // (the front has moved while it flew)
    this.clusterFall(p, m[0], m[1], at(N_.front.load, i), false, 0.25 + 0.1 * i, at(N_.front.r, i), at(N_.front.cap, i));
  };
  const why0 = Game.prototype.weaponWhy;
  Game.prototype.weaponWhy = function (p, type) { return this.eco && (type === UT.CLUSTER || type === UT.BUNKER || type === UT.THERMO) ? 'Gibt es hier nicht: nimm die Frontrakete' : why0.call(this, p, type); };
  // ---------- the silo ----------
  const reach0 = Game.prototype.weaponReach;
  Game.prototype.weaponReach = function (type, p) {
    if (!this.eco) return reach0.call(this, type, p);
    const k = Math.max(this.W, G.LANG.rangeW) / 5600;
    if (type === UT.CRUISE) return N_.cruise * k * (p && this.has(p, 'cruR') ? 1.25 : 1);
    if (type === UT.SRBM) return at(N_.front.reach, p ? this.frontLv(p) - 1 : 0) * k;
    return reach0.call(this, type, p);
  };
  // how far weapon `type` flies from launcher u (a silo by its level)
  Game.prototype.siloReach = function (u, type, p) { return this.weaponReach(type, p || u.owner) * (this.eco && u.type === UT.SILO ? 1 + Math.min(N_.farMax, N_.far * (u.level - 1)) : 1); };
  G.siloTubes = function (lv) { return Math.min(N_.tubes, 1 + Math.floor((lv + 1) / N_.tube)); };
  const load0 = Game.prototype.siloLoad;
  Game.prototype.siloLoad = function (u) { return this.eco && u.type === UT.SILO ? Math.round(G.SILO_RELOAD / (1 + N_.load * (u.level - 1))) : load0.call(this, u); };
  const tick0 = Game.prototype.ecoTick;
  Game.prototype.ecoTick = function () {
    tick0.call(this);
    if (this.ticks % 10 === 0) for (const u of this.structAt.values()) if (u.type === UT.SILO && !u.cls && u.ready) { const n = G.siloTubes(u.level); if (u.ready.length > n) u.ready.length = n; while (u.ready.length < n) u.ready.push(this.ticks); }
  };
})(globalThis.G = globalThis.G || {});
