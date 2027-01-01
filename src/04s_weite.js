(function (G) {
  'use strict';
  // «Rework», 31.12.2026 (Lenno: «mach die Reichweite von Flugzeugen massstabgetreu … wenn man Stützpunkte hat mit Flughafen,
  // dann wird dort erweitert, weil ja ein Tankflugzeug hochkommen würde», «Öl als Rechnung, nicht einfach ein Fixwert»,
  // «braucht alles extrem viel Platz», «Schläge planen: auswählen, von welchem Silo, Schiff oder U-Boot»; doku/welt.md,
  // «Massstab»). Only with game.eco.
  //   scale      a tile of the Earth is KM kilometres wide. Planes have a radius in kilometres by model (there and back), the
  //              same on every field, whatever its level
  //   tanker     every other own airfield within that radius (a base at an ally's too) sends one up: round it the plane
  //              reaches `tank` of its radius more (flies). Without a stop: it flies straight there and back
  //   oil        a flight burns by its way and by what flies (oilFlight)
  //   room       silo, airfield, air defence, radar and post stand closer together than towns and factories (crowded)
  //   strikes    everything p could hit a tile with, launcher by launcher (launchers), for the plan on the screen
  const Math = G.M, Game = G.Game, UT = G.UT, within = G.within, W_ = G.WELT, A_ = G.WAFFEN, N_ = G.BOMBEN;
  const R_ = G.WEITE = {
    km: 40075 / 5600,
    // radius in km by model. Bombers as in reality (B-47, B-52, B-1B, Tu-160; B-2, B-21); jets and the F-117 about 1.4 times
    // as far, else they would hardly leave their field; the A-10 as well
    r: { 23: [3200, 7200, 5500, 7300], 24: [1300, 5500, 5000], 26: [950, 1050, 1800, 1350, 2600], 29: [700] },
    tank: 0.6, ferry: 2, up: 1.5,          // round a tanker's field; to another field it flies one way only; research «Luftbetankung»
    oil: [0.4, 0.6, 1800], burn: { 23: 2.5, 24: 1.8 },   // a flight: fixed part, part by the way (km), x W_.oilSortie; bombers drink more
    room: [1, 0.8, 0.6]                    // least distance: x structDist, by how many of the two are small
  };
  N_.cruise = 350;                         // 2500 km, a Tomahawk
  // Tiles of this map in a kilometre. Scenes are miniatures: there planes fly 1.4 times as many as on the Earth, or none would cross the water
  Game.prototype.perKm = function () { return (this.opts.level ? 7840 : Math.max(this.W, G.LANG.rangeW)) / 5600 / R_.km; };
  Game.prototype.modelReach = function (u, type, mk) {
    const l = R_.r[type]; if (!this.eco || !l) return this.airRange(u);
    return l[within((mk || 1) - 1, 0, l.length - 1)] * this.perKm() * (this.has(u.owner, 'luft3') ? R_.up : 1);
  };
  Game.prototype.jetRange = function (f) { return this.modelReach(f, UT.FIGHTER, this.eco ? this.fieldMk(f, UT.FIGHTER) : 1); };
  // the own fields that send a tanker up for planes of field f with radius r
  Game.prototype.tankers = function (f, r) {
    const l = []; for (const v of f.owner.units) if (v !== f && v.type === UT.SILO && G.isField(v) && (v.x - f.x) * (v.x - f.x) + (v.y - f.y) * (v.y - f.y) <= r * r) l.push(v);
    return l;
  };
  // does a plane of field f get to (x, y) and back? k: a little more or less than its radius
  Game.prototype.flies = function (f, type, mk, x, y, k) {
    const r = this.modelReach(f, type, mk) * (k || 1), d2 = (f.x - x) * (f.x - x) + (f.y - y) * (f.y - y), t = r * R_.tank;
    if (d2 <= r * r) return true; if (d2 > (r + t) * (r + t)) return false;
    for (const v of this.tankers(f, r)) if ((v.x - x) * (v.x - x) + (v.y - y) * (v.y - y) <= t * t) return true;
    return false;
  };
  const move0 = Game.prototype.moveWhy;
  Game.prototype.moveWhy = function (f, v, type, mk) {
    if (!this.eco) return move0.call(this, f, v, type, mk);
    const r = this.modelReach(f, type, mk || this.fieldMk(f, type)) * R_.ferry, d = Math.hypot(v.x - f.x, v.y - f.y);
    return d <= r ? '' : (v.type === UT.WARSHIP ? 'Der Träger ist zu weit weg: ' : 'Zu weit weg: ') + Math.round(d) + ' Felder, das Flugzeug schafft ' + Math.round(r);
  };
  // ---------- oil ----------
  // what a flight of so many tiles burns, there and back
  Game.prototype.oilFlight = function (type, d) { return W_.oilSortie * (R_.burn[type] || 1) * (R_.oil[0] + R_.oil[1] * d / (R_.oil[2] * this.perKm())); };
  // ---------- room ----------
  const small = function (type) { return type === UT.SILO || type === UT.SAM || type === UT.DEFENSE; };   // (airfield, radar, gun are classes of these)
  // the building that stands too close to tile t for a new one of this type, d: the least distance there (structGap)
  Game.prototype.crowded = function (t, type, d) {
    const W = this.W, x = t % W, y = (t - x) / W, a = small(type) ? 1 : 0;
    for (const u of this.structAt.values()) { const r = Math.max(5, d * R_.room[a + (small(u.type) ? 1 : 0)]); if ((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) < r * r) return u; }
    return null;
  };
  // ---------- strikes ----------
  // The ship u fires at a building d tiles away: ticks its missile flies
  Game.prototype.seaFly = function (d) { return Math.max(A_.fly, Math.ceil(d / (this.R.nukeSpeed * 1.5))); };
  // Everything of p that reaches tile, the nearest first: [{ u: weapon (UT.WARSHIP: a ship's missiles), s: launcher, d,
  // n: shots ready there now, at: ticks until the next one, by, mk: plane that flies or carries it }]
  Game.prototype.launchers = function (p, tile) {
    const l = [], g = this, T = this.ticks, x = tile % this.W, y = (tile - x) / this.W, tg = this.structNear(tile, 4), may = {}, foe = tg && tg.built && tg.owner !== p && !this.friendly(tg.owner, p);
    const ok = function (t) { return may[t] === undefined ? may[t] = !(G.isPlane(t) ? g.planeWhy(p, t) : g.weaponWhy(p, t)) : may[t]; };
    const wait = function (u) { let n = 0, at = Infinity; for (const r of u.ready) if (r <= T) n++; else at = Math.min(at, r - T); return [n, n ? 0 : at]; };   // (a weapon being armed holds only its own tube)
    for (const u of p.units) {
      if (!u.active) continue; const d = Math.hypot(u.x - x, u.y - y), silo = u.type === UT.SILO && u.built && !u.cls, sub = u.type === UT.WARSHIP && u.cls === 2 && !!u.ready;
      if (silo || sub) for (const t of [UT.CRUISE, UT.SRBM, UT.ATOM, UT.HYDRO, UT.MIRV]) {
        if (!ok(t) || (sub && !this.subCan(p, t, u)) || d > this.siloReach(u, t, p)) continue;
        const w = wait(u); l.push({ u: t, s: u, d: d, n: w[0], at: w[1], by: 0, mk: 0 });
      }
      if (G.isField(u) && u.air) for (const t of [UT.FIGHTER, UT.BOMBER, UT.STEALTH]) {
        if (!(u.air[t] > 0) || !ok(t) || u.still > T) continue; const mk = this.fieldMk(u, t);
        if ((t !== UT.FIGHTER || foe) && this.flies(u, t, mk, x, y)) l.push({ u: t, s: u, d: d, n: u.air[t], at: 0, by: t, mk: mk });
        if (t !== UT.FIGHTER) for (const b of [UT.ATOM, UT.HYDRO]) if (ok(b) && G.carries(t, mk, b) && this.flies(u, t, mk, x, y)) l.push({ u: b, s: u, d: d, n: u.air[t], at: 0, by: t, mk: mk });
      }
      if (foe && u.type === UT.WARSHIP && this.fitHas(u, 'land') && !u.docked && !u.storing && d <= this.landR(u)) l.push({ u: UT.WARSHIP, s: u, d: d, n: 1, at: Math.max(0, (u.landAt || 0) - T), by: 0, mk: u.mk || 1 });
    }
    return l.sort(function (a, b) { return a.u - b.u || a.d - b.d || a.s.id - b.s.id; });
  };
})(globalThis.G = globalThis.G || {});
