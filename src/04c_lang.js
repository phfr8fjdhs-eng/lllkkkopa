(function (G) {
  'use strict';
  const Math = G.M;   // same results on every device, see 00_util.js
  const Game = G.Game, PT = G.PT, UT = G.UT, within = G.within;

  // ---------- mode «Langes Spiel» (opts.lang, doku/langes-spiel.md) ----------
  // Rules that only exist in the mode. The numbers are in G.LANG (src/03_game.js). Everything here
  // runs only with this.lang; the classic game never calls it.
  //
  // Every 50 ticks (5 s), spread over the players by id:
  //   - which own cells are front (touch a realm one is not allied with), and how many troops of
  //     each neighbour stand in its cells along the common border (one pass over the border tiles)
  //   - the warning «Truppen sammeln sich an deiner Grenze (X)» when that number rises fast
  //   - wear on cells far denser than the own front (from minute 20)
  // Cost: the border tiles of the realms with a net, every 5 s; nothing grows with the whole map.
  const EVERY = 50;

  Game.prototype.langTick = function () {
    const T = this.ticks, ps = this.posted;
    if (this.phase !== 'play') return;
    if (this.eco) this.ecoTick();   // src/04d_welt.js
    if (this.armed && this.armed.length) this.langArmTick();
    if (this.salvoQ && this.salvoQ.length) this.langSalvoTick();
    if (this.offQ && this.offQ.length) this.langOffTick();
    if (T % EVERY === 7) this.langBases();
    if (T % 10 === 3) this.langResearch();
    if (T % EVERY === 11) this.langOcc();
    if (T % EVERY === 23) for (const p of this.players) if (p && p.rep) this.langRepair(p);
    if (T % EVERY === 0) for (let i = 0; i < this.humans.length; i++) {
      const h = this.humans[i];
      // civil defence (research): threatened cities evacuate by themselves
      if (this.has(h, 'zivil') && this.nukes.length) for (const u of h.units) if (u.type === UT.CITY && u.built && !this.evacuated(u) && this.cityThreat(u)) u.evac = T;
      if (h.evacW || h.units.some(function (u) { return u.evac !== undefined; })) this.langEvacW(h);
    }
    if (!ps) return;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (!p.post || !p.alive || (T + p.id * 13) % EVERY !== 0) continue;
      const seen = this.langFront(p);
      if (p.type === PT.HUMAN) this.langMass(p, seen);
      if (!this.eco && T - this.playStart >= this.wearFrom) this.langWear(p);
    }
  };

  // Front cells of p (kept in p.post.front, a Set of cell ids) and, per neighbour with a net,
  // the cells of that neighbour along the border. Returns Map(neighbour id -> Set of their cells).
  Game.prototype.langFront = function (p) {
    const own = this.owner, W = this.W, N = this.N, ps = this.players, pid = p.id;
    const front = p.post.front || (p.post.front = new Set());
    front.clear();
    const seen = new Map();
    for (const t of p.border) {
      const x = t % W;
      for (let k = 0; k < 4; k++) {
        const n = k === 0 ? (x > 0 ? t - 1 : -1) : k === 1 ? (x < W - 1 ? t + 1 : -1) : k === 2 ? t - W : t + W;
        if (n < 0 || n >= N) continue;
        const o = own[n];
        if (!o || o === pid) continue;
        const q = ps[o];
        if (q.type === PT.BOT || this.friendly(p, q)) continue;
        front.add(this.cellOf(t));
        if (!q.post) continue;
        let s = seen.get(o);
        if (!s) { s = new Set(); seen.set(o, s); }
        s.add(this.cellOf(n));
      }
    }
    return seen;
  };

  // The warning: how dense a neighbour stands along the common border (1 = his average), a
  // minute ago and now. It comes only for a big rise: the density grows by G.LANG.massRise (and
  // is above average by as much), and the troops there grow by G.LANG.massShare of one's own
  // army. Plain growth of the whole realm does not count, it lifts every cell alike. Then not
  // again for that neighbour for G.LANG.massQuiet ticks.
  Game.prototype.langMass = function (p, seen) {
    const L = G.LANG, T = this.ticks, ps = this.players;
    const mass = p.mass || (p.mass = {});
    const slots = Math.round(L.massSpan / EVERY);
    for (const e of seen) {
      const q = ps[e[0]];
      let sum = 0, n = 0;
      for (const id of e[1]) { const c = q.post.cells.get(id); if (c) { sum += this.postReal(q, c); n += c.n; } }
      const dens = n > 0 && q.tiles > 0 && q.troops > 0 ? sum / n / (q.troops / q.tiles) : 1;
      let m = mass[q.id];
      if (!m) { m = mass[q.id] = { d: [], t: [], quiet: 0 }; }
      m.d.push(Math.round(dens * 1000) / 1000); m.t.push(Math.round(sum));
      if (m.d.length > slots) { m.d.shift(); m.t.shift(); }
      if (m.d.length < 2 || T < m.quiet) continue;
      // against the thinnest moment of the last minute
      let lo = 0;
      for (let j = 1; j < m.d.length; j++) if (m.d[j] < m.d[lo]) lo = j;
      const k = 1 + L.massRise;
      if (dens >= k * m.d[lo] && dens >= k && sum - m.t[lo] >= L.massShare * p.troops) {
        m.quiet = T + L.massQuiet;
        if (p === this.human) this.say('Truppen sammeln sich an deiner Grenze (' + q.name + ')', 'warn');
        this.emit({ k: 'mass', p: p.id, q: q.id });
      }
    }
    // neighbours no longer at the border are forgotten
    for (const k in mass) if (!seen.has(+k)) delete mass[k];
  };

  // Supply of a cell, 0 to 1: a railway in or next to it, an own city or port nearby. Full
  // supply means no wear at all.
  Game.prototype.langSupply = function (p, id) {
    const L = G.LANG, CW = this.CW, cx = id % CW, cy = (id - cx) / CW;
    let v = 0;
    if (this.cellRail) v = within((1 - this.cellRail[id]) / (1 - L.rail[0]), 0, 1);
    if (v >= 1) return 1;
    const CS = G.POST.cell;
    for (const u of p.units) {
      if (!u.active || !u.built || (u.type !== UT.CITY && u.type !== UT.PORT)) continue;
      const d = Math.max(Math.abs(Math.floor(u.x / CS) - cx), Math.abs(Math.floor(u.y / CS) - cy)), infra = this.has(p, 'infra');
      if (d > (infra ? 4 : 2)) continue;
      const w = (u.type === UT.CITY ? within(infra ? 0.5 * u.level : 0.4 + 0.15 * u.level, 0, 1) : 0.6) * (d <= (infra ? 2 : 1) ? 1 : 0.5);
      if (w > v) v = w;
      if (v >= 1) return 1;
    }
    return v;
  };

  // Wear: a front cell more than G.LANG.wearOver times as dense as the average of the own front
  // loses G.LANG.wear of what stands above that line per minute, less with supply.
  Game.prototype.langWear = function (p) {
    const L = G.LANG, post = p.post, front = post.front;
    if (!front || front.size < 2 || !(post.H > 0) || !(p.troops > 0) || p.tiles <= 0) return;
    let sum = 0, n = 0;
    for (const id of front) { const c = post.cells.get(id); if (c && c.n > 0) { sum += this.postDens(p, c); n++; } }
    if (n < 2) return;
    const avg = sum / n, line = L.wearOver * avg, per = post.H / p.tiles, rate = L.wear * EVERY / 600 * (this.has(p, 'tief') ? 0.5 : 1);
    let lost = 0;
    for (const id of front) {
      const c = post.cells.get(id);
      if (!c || c.n <= 0) continue;
      const top = line * per * c.n;
      if (c.u <= top) continue;
      const v = this.langSupply(p, id);
      if (v >= 1) continue;
      const uu = (c.u - top) * rate * (1 - v);
      c.u -= uu; lost += uu;
    }
    if (!(lost > 0)) return;
    const H0 = post.H;
    post.H = H0 - lost;
    p.troops = p.troops * post.H / H0;
    p.wearLost = (p.wearLost || 0) + p.troops * lost / Math.max(1, post.H);
    if (p === this.human && this.ticks >= (p.wearSaid || 0)) { p.wearSaid = this.ticks + 3000; this.say('Deine Truppen an der überdichten Front nutzen sich ab. Eine Stadt oder Schiene in der Nähe versorgt sie.', 'warn'); }
  };

  // ---------- two air defences ----------
  // Class 0 (air defence) shoots at cruise missiles and the conventional weapons of Paket 2 (the
  // short-range missile it picks up only inside a quarter of its reach; later also planes),
  // class 1 (missile defence) at atom and hydrogen bombs and MIRV warheads.
  Game.prototype.samCan = function (u, type) {
    if (u.cls === 2) return false;
    if (type === UT.FIGHTER) return false;
    if (this.eco) return this.ecoCan(u, type);
    // planes (27.11.2026): only the missile defence from a higher level, the stealth bomber from a
    // higher one still and with research; the small air defence leaves them alone, else planes are useless
    if (type === UT.STEALTH) return u.cls === 1 && u.level >= G.LANG.abmStealth && this.has(u.owner, 'abw5');
    if (type === UT.BOMBER) return false;   // 29.11.2026: for now nothing shoots the bomber down
    if (type === UT.RECON) return u.cls === 1 && u.level >= G.LANG.abmPlane;
    if (u.cls) return (type === UT.ATOM && this.has(u.owner, 'abm3')) || (type === UT.HYDRO && this.has(u.owner, 'abm4')) || (type === UT.WARHEAD && this.has(u.owner, 'abm5'));
    return type === UT.CRUISE || G.LANG_WEAPON(type);
  };
  // Shots per salvo: class 0 G.LANG.samShots per level, class 1 1 + floor(level / 4).
  Game.prototype.samShotsOf = function (u) {
    if (u.cls === 2) return 0;   // a radar only looks
    const o = u.owner;
    if (this.eco && u.cls) return u.level;
    return u.cls ? 1 + Math.floor(u.level / 4) : ((this.eco ? G.WELT.samShots : G.LANG.samShots) + (this.has(o, 'abw2') ? 1 : 0) + (this.has(o, 'abw3a') ? 1 : 0)) * u.level;
  };
  Game.prototype.samSlots = function (u) {
    const n = this.samShotsOf(u), r = u.ready || (u.ready = []);
    while (r.length < n) r.push(0);
    if (r.length > n) r.length = n;
  };
  // Reload in ticks, times the stacking: the oldest of the own launchers of a class standing within
  // reach of each other reloads at full speed, the next at half, the third at a quarter...
  Game.prototype.samReload = function (u) {
    const L = G.LANG, base = u.cls ? Math.round(L.abmReload * 8 / (u.level + 7)) : this.eco ? G.WELT.samReload : L.samReload;
    if (u.stackSig !== this.samSig) {
      u.stackSig = this.samSig;
      const r = this.samRange(u), r2 = r * r;
      let k = 0;
      for (const v of u.owner.units) {
        if (v === u || v.type !== UT.SAM || !v.built || !v.active || (v.cls || 0) !== (u.cls || 0) || v.id > u.id) continue;
        if ((v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y) <= r2) k++;
      }
      u.stackF = Math.pow(L.abmStack, k);
    }
    return Math.round(base / u.stackF * (this.has(u.owner, 'abw4') ? 0.7 : 1));
  };

  // ---------- bombs on cities, evacuating, shelters ----------
  // The people of a city: its share of the troop limit, as full as the realm is.
  Game.prototype.cityPeople = function (p, level) {
    const max = this.maxTroops(p);
    return max > 0 ? 250000 * level * within(p.troops / max, 0, 1) : 0;
  };
  // Is city u evacuated (an order not older than G.LANG.evacHold)?
  Game.prototype.evacuated = function (u) { return u.evac !== undefined && this.ticks - u.evac <= G.LANG.evacHold; };
  // A bomb hits a city (inner ring or outer): it loses levels, its people die (fewer if evacuated).
  Game.prototype.cityHit = function (u, type, inner, by, take) {
    const L = G.LANG, p = u.owner, L0 = u.level;
    let f = L.cityHit[type] * (inner ? 1 : 0.5);
    if (u.shelter) f *= this.shelterF(p);
    const lost = take || (f >= 1 ? L0 : Math.min(L0, Math.max(1, Math.round(L0 * f))));
    const L1 = L0 - lost, evac = this.evacuated(u);
    let dead = evac ? L.evacDie * this.cityPeople(p, L1 > 0 ? L1 : L0) : this.cityPeople(p, take || L0);
    if (!inner) dead *= 0.5;
    if (u.shelter) dead *= this.shelterF(p);
    dead = Math.min(dead, p.troops);
    p.troops -= dead;
    if (L1 <= 0) this.removeUnit(u);
    else { u.level = L1; p.cnt[UT.CITY] -= lost; p.cityLv -= lost; this.cityHurt(u, lost); }
    if (p === this.human) this.say((L1 <= 0 ? 'Stadt zerstört' : 'Stadt verliert ' + lost + ' Stufe' + (lost === 1 ? '' : 'n')) + ', ' + G.fmtTroops(dead) + ' Tote' + (evac ? ' (evakuiert)' : '') + this.repSay(u), 'bad');
  };
  Game.prototype.shelterF = function (p) { return this.has(p, 'schutz2') ? G.LANG.shelter2 : G.LANG.shelter; };
  // ---------- a bombed building repairs itself (25.12.2026 cities, 26.12.2026 all) ----------
  // Building u (often a city) has just lost `lost` levels and still stands: they come back one after the other, for gold.
  // On the city: repLv levels still to come, repT ticks left, repE ticks a level, repA ticks in all, repC gold still to pay.
  // Another hit adds to what is left. Conquered, the repair ends (dropRepair in captureUnit).
  // «Rework» (31.12.2026, Blackout: «first one sees it destroyed, the building site only after some 10 seconds»): when a
  // building was hit, the level it had, and how badly (1 to 3), for its ruin on the screen (src/06p_rework.js)
  Game.prototype.scar = function (u, was) {
    if (!this.eco) return; const T = this.ticks; if (u.hitT === undefined || T - u.hitT >= 100 || was > u.hitL) u.hitL = was;
    const k = u.built ? 1 - u.level / u.hitL : 1; u.hitT = T; u.hitK = k < 0.34 ? 1 : k < 0.7 ? 2 : 3;
  };
  Game.prototype.cityHurt = function (u, lost) {
    this.scar(u, u.level + lost);
    const L = G.LANG, p = u.owner, n = (u.repLv || 0) + lost;
    let c = u.repC || 0;
    for (let i = 0; i < lost; i++) c += Math.max(this.px(L.repMin), L.repShare * this.upCost(p, u, i));
    u.repLv = n; u.repT = Math.min(L.repMax, L.repBase + L.repLv * n); u.repE = u.repT / n; u.repA = u.repT;
    u.repC = Math.round(Math.min(c, L.repCap * this.goldRate(p)));
    this.repWeigh(p);
  };
  Game.prototype.dropRepair = function (u) { delete u.repLv; delete u.repT; delete u.repE; delete u.repA; delete u.repC; delete u.repWait; };
  Game.prototype.repSay = function (u) { return u.active && u.repLv ? '. Reparatur läuft' + (u.repC > 0 && !(u.owner.type === PT.HUMAN && this.opts.infiniteGold) ? ', kostet ' + G.fmt(u.repC) + ' Gold' : '') : ''; };
  // A conventional hit on a building of level 1 (Blackout, 26.12.2026: «only an atom bomb should destroy it all»): it is
  // out of use, a building site again for repOut ticks, and works on its own afterwards. While it is one, nothing
  // conventional hits it; whoever takes the land, or an atom bomb, finishes it. True when it stands (not a post).
  const NAME = function (u) { return (u.type === UT.SILO && u.cls === 1 ? 'Flugplatz' : u.type === UT.SAM && u.cls === 1 ? 'Raketenabwehr' : u.type === UT.SAM && u.cls === 2 ? 'Radar' : u.type === UT.SAM && u.cls === 3 ? 'Flugabwehrkanone' : G.UNAME[u.type]).replace('\u00AD', ''); };
  Game.prototype.knockOut = function (u) {
    const p = u.owner, L = G.LANG;
    if (!this.lang) return false;
    const c = p.type === PT.HUMAN && this.opts.infiniteGold ? 0 : Math.min(Math.max(0, p.gold), this.px(L.repMin)), T = this.ticks;
    if (u.type === UT.CITY) p.cityLv -= u.level;
    u.built = false; u.buildStart = T; u.buildEnd = T + L.repOut; this.scar(u, u.level);
    if (u.type === UT.DEFENSE) { this.refreshPosts(p); this.dirtyDisc(u.tile); }
    else if (u.type === UT.PORT) this.portList = null;
    if (u.type === UT.SAM) this.samSig = (this.samSig | 0) + 1;
    if (G.railStop(this, u)) this.railDirty = true;
    if (c > 0) { p.gold -= c; p.warSum = (p.warSum || 0) + c; }
    if (p === this.human) this.say(NAME(u) + ' ausser Betrieb, in ' + Math.round(L.repOut / 10) + ' s wieder da' + (c > 0 ? ' (' + G.fmt(c) + ' Gold)' : ''), 'bad');
    return true;
  };
  // How much of the growth p's damaged cities hold back (p.repW), and how many there are (p.rep).
  Game.prototype.repWeigh = function (p) {
    const L = G.LANG, max = this.langMax(p), up = 1 + Math.min(p.techN | 0, L.techTroopsMax) * L.techTroops;
    let w = 0, n = 0;
    for (const u of p.units) if (u.repLv && u.active) { n++; if (u.type === UT.CITY) w += L.cityTroops * u.level * up; }
    p.rep = n; p.repW = n && max > 0 ? L.repGrow * within(w / max, 0, 1) : 0;
  };
  // Every 5 s, only for realms with a damaged city: pay a part, go on as far as it was paid. Without gold
  // the repair waits. It counts as cost of the war (warSum), like the attacks (warPay).
  Game.prototype.langRepair = function (p) {
    const free = p.type === PT.HUMAN && this.opts.infiniteGold, T = this.ticks;
    for (const u of p.units) {
      if (!u.repLv || !u.active || !u.built || u.repWait) continue;
      const step = Math.min(EVERY, u.repT), due = free ? 0 : u.repC * step / u.repT, paid = Math.min(due, Math.max(0, p.gold));
      if (paid > 0) {
        p.gold -= paid; u.repC -= paid;
        if (!(T - (p.warLast || 0) <= G.LANG.warReset)) p.warNow = 0;
        p.warNow = (p.warNow || 0) + paid; p.warSum = (p.warSum || 0) + paid; p.warLast = T;
      }
      u.repT -= due > 0 ? step * paid / due : step;
      while (u.repLv > 0 && u.repT <= (u.repLv - 1) * u.repE + 0.001) {
        u.repLv--;
        if (u.level < G.maxLevel(u.type)) {
          u.level++; p.cnt[u.type]++;
          if (u.type === UT.CITY) p.cityLv++;
          else if (u.type === UT.DEFENSE) this.dirtyDisc(u.tile);
          else if (u.ready) { u.ready.push(T); if (u.type === UT.SAM) this.samSlots(u); }
        }
      }
      if (u.repLv <= 0) { this.dropRepair(u); if (p === this.human) this.say(NAME(u) + ' repariert, wieder Stufe ' + u.level, 'good'); }
    }
    this.repWeigh(p);
  };
  // How far a bomb's blast reaches (outer ring).
  Game.prototype.blastOut = function (type) {
    const R = this.R;
    return type === UT.HYDRO ? R.hydroOut : type === UT.ATOM ? R.atomOut : type === UT.MIRV ? R.mirvRange : R.headOut;
  };
  // Enemy bombs on their way to city u (atom, hydrogen, MIRV, warheads): the one due first, or null.
  Game.prototype.cityThreat = function (u) {
    let best = null, bt = 1e9;
    for (const n of this.nukes) {
      if (!n.active || (n.type !== UT.ATOM && n.type !== UT.HYDRO && n.type !== UT.MIRV && n.type !== UT.WARHEAD)) continue;
      if (n.owner === u.owner || this.friendly(n.owner, u.owner)) continue;
      const r = this.blastOut(n.type) + 2;
      if ((n.dx - u.x) * (n.dx - u.x) + (n.dy - u.y) * (n.dy - u.y) > r * r) continue;
      const eta = Math.ceil((1 - n.prog) * n.dist / Math.max(0.01, n.speed)) + (n.delay || 0);
      if (eta < bt) { bt = eta; best = n; }
    }
    return best ? { n: best, eta: bt } : null;
  };
  // Order: evacuate an own city with a bomb on its way.
  Game.prototype.evacuate = function (p, tile) {
    const u = this.structNear(tile, 4);
    if (!u || u.owner !== p || u.type !== UT.CITY || !u.built) return 'Keine eigene Stadt';
    if (this.evacuated(u)) return 'Die Stadt wird schon evakuiert';
    if (!this.cityThreat(u)) return 'Keine Bombe im Anflug';
    u.evac = this.ticks;
    this.langEvacW(p);
    return '';
  };
  // Order: shelters for an own city (an upgrade, no building of its own).
  Game.prototype.buildShelter = function (p, tile) {
    const u = this.structNear(tile, 4), c = this.px(G.LANG.shelterCost);
    if (!u || u.owner !== p || u.type !== UT.CITY || !u.built) return 'Keine eigene Stadt';
    if (u.shelter) return 'Hat schon Schutzräume';
    if (!this.has(p, 'schutz')) return 'Braucht Forschung: Schutzräume';
    if (p.gold < c && !(p.type === PT.HUMAN && this.opts.infiniteGold)) return 'Zu wenig Gold';
    p.gold -= c; u.shelter = 1;
    return '';
  };
  // How much of the growth p's evacuated cities hold back: 0 for evacStop ticks, then back over
  // evacBack ticks. Worked out on an order and every 50 ticks (langTick), not every tick.
  Game.prototype.langEvacW = function (p) {
    const L = G.LANG, T = this.ticks, max = this.maxTroops(p);
    let w = 0, any = false;
    for (const u of p.units) {
      if (u.type !== UT.CITY || u.evac === undefined) continue;
      const k = T - u.evac, back = k <= L.evacStop ? 0 : (k - L.evacStop) / L.evacBack;
      if (back >= 1) { delete u.evac; continue; }
      any = true; w += 250000 * u.level * (1 - back);
    }
    p.evacW = any && max > 0 ? within(w / max, 0, 1) : 0;
  };

  // ---------- weapons (Paket 2) ----------
  const NUCLEAR = function (t) { return t === UT.ATOM || t === UT.HYDRO || t === UT.MIRV; };
  G.isNuclear = NUCLEAR;
  // Reach from the silo in tiles of this map: G.LANG.range is in tiles of the Earth (5600 wide),
  // scaled to the width of the map, but as if it were at least G.LANG.rangeW wide: on a small map
  // the weapons would otherwise reach only a few tiles.
  Game.prototype.weaponReach = function (type, p) {
    const r = G.LANG.range[type];
    return r ? r / 5600 * Math.max(this.W, G.LANG.rangeW) * (p && ((type === UT.CRUISE && this.has(p, 'cruR')) || (type === UT.SRBM && this.has(p, 'srbR'))) ? 1.25 : 1) : Infinity;
  };
  // Why p may not fire this weapon now ('' if he may): nuclear weapons only late in the game.
  Game.prototype.weaponWhy = function (p, type) {
    if (type === UT.CAS && !this.eco) return 'Gibt es hier nicht';   // the A-10 came with «Rework»
    const need = this.techFor(type, 0);
    // («Rework»: nations need the research for nuclear weapons too; without this they fired them unlearnt, 30.12.2026)
    if (need && (p.type === PT.HUMAN || (this.eco && NUCLEAR(type))) && !this.has(p, need)) return 'Braucht Forschung: ' + (this.eco ? G.needName(this, need) : G.TECH_BY[need].name);
    if (this.eco) return '';   // no clock: the price of the research and of the bomb decide
    const from = G.LANG.nukeFrom[type === UT.STEALTH ? UT.ATOM : type];
    if (from && this.ticks - this.playStart + this.langEarly < from) return G.UNAME[type].replace('\u00AD', '') + ' erst ab Minute ' + Math.round(from / 600);
    return '';
  };
  // A nuclear weapon is armed in the silo for G.LANG.arm ticks, then flies. Everybody sees it.
  // Paket 7, arms industry: the weapon is made in the nearest own factory (fab) and goes to the
  // silo; every further factory level makes it armFab faster (to armFabMin of the time), with no
  // factory it takes armNoFab times as long. If that factory is lost while it works, the weapon
  // is armLost of its time later.
  Game.prototype.armFactory = function (p, silo) {
    let f = null, bd = Infinity, lv = 0;
    for (const u of p.units) {
      if (u.type !== UT.FACTORY || !u.built) continue;
      lv += u.level;
      const d = (u.x - silo.x) * (u.x - silo.x) + (u.y - silo.y) * (u.y - silo.y);
      if (d < bd) { bd = d; f = u; }
    }
    const L = G.LANG;
    return { f: f, k: f ? Math.max(L.armFabMin, 1 / (1 + L.armFab * (lv - 1))) : L.armNoFab };
  };
  Game.prototype.armSilo = function (p, type, silo, tile) {
    const T = this.ticks, af = this.armFactory(p, silo), dur = Math.round(G.LANG.arm[type] * af.k * this.armMul(p, type));
    for (let i = 0; i < silo.ready.length; i++) if (silo.ready[i] <= T) { silo.ready[i] = T + dur + this.siloLoad(silo); break; }
    const a = { type: type, tile: tile, at: T + dur, from: T, fab: af.f, len: dur };
    // «Rework» (31.12.2026, «with a silo of level 100 I can still place only one atom bomb»): a weapon per tube at the same
    // time. arm is the one that starts first, armQ the others in the order they start
    if (this.eco && silo.arm) { const q = [silo.arm].concat(silo.armQ || [], a).sort(function (x, y) { return x.at - y.at; }); silo.arm = q.shift(); silo.armQ = q; }
    else { silo.arm = a; silo.armQ = null; (this.armed || (this.armed = [])).push(silo); }
    const h = this.human;
    if (h && h !== p) this.say('Raketensilo von ' + p.name + ' macht eine ' + G.UNAME[type].replace('\u00AD', '') + ' scharf', 'bad');
    else if (h === p) this.say(G.UNAME[type].replace('\u00AD', '') + ' wird ' + (af.f ? 'in der Fabrik gebaut' : 'ohne Fabrik gebaut (langsam)') + ': Start in ' + Math.round(dur / 10) + ' s', 'warn');
    this.emit({ k: 'arm', p: p.id, s: silo.id });
    return silo;
  };
  Game.prototype.langArmTick = function () {
    const T = this.ticks, list = this.armed;
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i], a = s.arm;
      if (!s.active || !s.built || !a) { if (s.active) { s.arm = null; s.armQ = null; } list.splice(i, 1); continue; }
      if (a.fab && (!a.fab.active || a.fab.owner !== s.owner)) {
        // the factory that made it is gone: the work is set back
        const late = Math.round(a.len * G.LANG.armLost);
        a.fab = null; a.at += late;
        for (let k = 0; k < s.ready.length; k++) if (s.ready[k] > T) s.ready[k] += late;
        if (s.owner === this.human) this.say('Rüstungsfabrik verloren: ' + G.UNAME[a.type].replace('\u00AD', '') + ' kommt ' + Math.round(late / 10) + ' s später', 'bad');
      }
      if (T < a.at) continue;
      s.arm = s.armQ && s.armQ.length ? s.armQ.shift() : null; if (!s.arm) list.splice(i, 1);
      if (s.owner.alive) this.launch(s.owner, a.type, s, a.tile, this.eco);
    }
  };
  // Second strike: whoever a nuclear weapon hits fires what his silos are arming at once.
  Game.prototype.langNukeHit = function (type, cx, cy, r) {
    if (!(NUCLEAR(type) || type === UT.WARHEAD) || !this.armed || !this.armed.length) return;
    const own = this.owner, W = this.W, t = Math.round(cy) * W + Math.round(cx), o = own[t];
    if (!o) return;
    for (const s of this.armed) if (s.active && s.arm && s.owner.id === o) { s.arm.at = Math.min(s.arm.at, this.ticks + 1); if (s.armQ) for (const a of s.armQ) a.at = Math.min(a.at, this.ticks + 1); }
  };
  // After a launch: a nuclear weapon makes an outcast of whoever fired it, a cruise missile makes
  // the next one dearer.
  Game.prototype.langLaunch = function (p, u) {
    const T = this.ticks, type = u.type;
    if (type === UT.CRUISE) { const l = p.cruiseT || (p.cruiseT = []); l.push(T); while (l.length && l[0] < T - G.LANG.cruiseCool) l.shift(); }
    if (!NUCLEAR(type) && !u.pay) return;
    p.outlawUntil = T + G.LANG.outlaw;
    for (const id of Array.from(p.allies.keys())) { const q = this.players[id]; if (q) this.breakAlliance(p, q); }
    this.say(p === this.human ? 'Du hast eine Atomwaffe eingesetzt: Bündnisse gebrochen, ' + Math.round(G.LANG.outlaw / 600) + ' Minuten kein Handel, alle kämpfen härter gegen dich' : p.name + ' hat eine Atomwaffe eingesetzt und ist geächtet', 'bad');
  };
  // A planned strike (command salvo): several targets, each with its weapon and launcher (silo,
  // submarine or airfield), timed so that all land at once. The one that takes longest (arming
  // included) starts now, the others later. Each start is checked and paid for when it comes, like
  // a single order.
  // A launcher has as many slots as levels (a submarine one tube): one used twice has to reload in
  // between, so a target that cannot start in time starts as soon as the slot is free and lands
  // `late` ticks after the others (salvoPlan; the interface shows it while planning).
  Game.prototype.salvoPlan = function (p, list) {
    if (!Array.isArray(list) || !list.length || list.length > 12) return { why: 'Nicht möglich' };
    const T = this.ticks, W = this.W, plan = [];
    let top = 0;
    for (const e of list) {
      const t = e && e.t | 0, u = e && e.u | 0, c1 = e && e.c === 1 ? 1 : 0;
      if (this.eco && u === UT.WARSHIP && t >= 0 && t < this.N) {   // a ship's missiles at a building (src/04s_weite.js)
        const L = p.units.find(function (v) { return v.id === e.s && v.type === UT.WARSHIP && v.active; }); if (!L) return { why: 'Das Schiff gibt es nicht mehr' };
        const need = this.seaFly(Math.hypot(t % W - L.x, ((t / W) | 0) - L.y)); if (need > top) top = need;
        plan.push({ u: u, t: t, s: L.id, c: 0, need: need, busy: G.WAFFEN.land.aimT, at: 0, late: 0, L: L }); continue;
      }
      if (!(t >= 0 && t < this.N) || !(u >= UT.ATOM) || u === UT.LASER || u === UT.WARHEAD || (u === UT.FIGHTER && !this.eco)) return { why: 'Nicht möglich' };
      const g = this, c = this.asked ? this.asked(e, function () { return g.buildCheck(p, u, t, c1, false, e.s | 0); }) : this.buildCheck(p, u, t, c1, false, e.s | 0);
      if (!c.silo) return { why: c.why || 'Nicht möglich' };
      if (u === UT.FIGHTER && !c.raid && !(e.po && c.post)) return { why: 'Dort ist kein Ziel für Jäger' };
      const L = c.silo, t1 = this.eco && e.l && e.l.length && u === UT.BOMBER ? this.goalWay(L, this.goalList(t, e.l) || [t]).list[0] : t;   // (a bomber over several goals: the first it comes to)
      const d = Math.max(1, Math.hypot(t1 % W - L.x, ((t1 / W) | 0) - L.y));
      const v = c.by || u, plane = G.isPlane(v);   // (by: the bomber that carries an atom bomb)
      const sp = plane ? this.R.nukeSpeed * (this.eco ? G.WELT.speed : G.LANG.planeSpeed)[v] * this.planeMul(p, v) * (this.eco ? this.mkMul({ mk: c.byMk || e.m || this.fieldMk(L, v) }, 'speed') : 1) : this.R.nukeSpeed * (u === UT.SRBM ? G.LANG.srbmSpeed : G.lowFly(u) ? 1.6 : 1) * this.weaponPace(p, u);
      const arm = !plane && G.LANG.arm[u] ? Math.round(G.LANG.arm[u] * this.armFactory(p, L).k * this.armMul(p, u)) : 0;
      const need = Math.ceil(d / sp) + arm;
      // how long the slot stays taken: the flight there and back for a plane, else arming and reloading
      const busy = plane ? this.eco ? 0 : Math.ceil(2 * d / sp) + G.LANG.planeRest : arm + this.siloLoad(L);
      if (need > top) top = need;
      plan.push({ u: u, t: t, s: L.id, c: c1, need: need, busy: busy, at: 0, late: 0, L: L, m: e.m, l: e.l });
    }
    // per launcher, in the order the starts are wanted: the slot free first
    const free = new Map();
    const order = plan.slice().sort(function (a, b) { return (b.need - a.need) || (a.t - b.t); });
    for (const e of order) {
      let f = free.get(e.s);
      if (!f) { f = e.u === UT.WARSHIP ? [Math.max(T, e.L.landAt || 0)] : e.L.ready.map(function (r) { return Math.max(T, r); }); if (e.L.arm && !this.eco) for (let i = 0; i < f.length; i++) f[i] = Math.max(f[i], e.L.arm.at); free.set(e.s, f); }
      let k = 0;
      for (let i = 1; i < f.length; i++) if (f[i] < f[k]) k = i;
      const want = T + top - e.need, at = Math.max(want, f[k]);
      e.at = at; e.late = at - want; f[k] = at + e.busy;
    }
    for (const e of plan) delete e.L;
    return { why: '', plan: plan };
  };
  Game.prototype.salvo = function (p, list) {
    const r = this.salvoPlan(p, list);
    if (r.why) return r.why;
    const q = this.salvoQ || (this.salvoQ = []);
    for (const e of r.plan) { const o = { p: p.id, u: e.u, t: e.t, s: e.s, c: e.c, at: e.at, wait: e.at + 600, late: e.late }; if (this.eco && e.m) o.m = e.m; if (this.eco && e.l) o.l = e.l; q.push(o); }
    if (p === this.human) { const late = r.plan.filter(function (e) { return e.late > 0; }).length; if (late) this.say(late + ' Ziel' + (late === 1 ? '' : 'e') + ' später: derselbe Abschussort muss nachladen', 'warn'); }
    return '';
  };
  // Is this launcher (by id) of p ready to fire now? (true if it is gone: then the nearest one fires)
  Game.prototype.launcherFree = function (p, id) {
    let L = null;
    for (const u of p.units) if (u.id === id) { L = u; break; }
    if (!L || !L.active || !L.ready || (L.arm && !this.eco)) return !L || !L.active || !L.ready;
    for (let i = 0; i < L.ready.length; i++) if (L.ready[i] <= this.ticks) return true;
    return false;
  };
  Game.prototype.langSalvoTick = function () {
    const q = this.salvoQ, T = this.ticks;
    for (let i = 0; i < q.length; i++) {
      const e = q[i];
      if (e.at > T) continue;
      const p = this.players[e.p];
      // the launcher it was planned from fires it, once it is free (a submarine has one tube)
      if (p && p.alive && e.s && T < (e.wait || 0) && !this.launcherFree(p, e.s)) continue;
      q.splice(i--, 1);
      if (!p || !p.alive) continue;
      if (e.u === UT.WARSHIP) { const why = this.fireAt(p, [e.s], e.t); if (why) { if (p === this.human) this.say('Geplanter Schlag: ' + why, 'warn'); } else for (const v of p.units) if (v.id === e.s) { v.landAt = Math.min(v.landAt || 0, T); v.aimOne = 1; } continue; }
      const g = this, done = e.m || e.l ? this.asked(e, function () { return g.build(p, e.u, e.t, e.c || 0, false, e.s); }) : this.build(p, e.u, e.t, e.c || 0, false, e.s);
      if (!done && p === this.human) this.say('Geplanter Schlag: ' + G.UNAME[e.u].replace('\u00AD', '') + ' konnte nicht starten', 'warn');
    }
  };
  // Research on the speed of weapons: Marschflugkörper: Tempo (x1.3), Hyperschall (cruise and short-range).
  Game.prototype.weaponPace = function (p, type) {
    let k = 1;
    if (type === UT.CRUISE && this.has(p, 'cruS')) k *= 1.3;
    if ((type === UT.CRUISE || type === UT.SRBM) && this.has(p, 'hyper')) k *= G.LANG.hyperSpeed;
    return k;
  };
  Game.prototype.cruiseHeatOf = function (p) {
    const l = p.cruiseT;
    if (!l) return 0;
    let n = 0;
    for (let i = 0; i < l.length; i++) if (l[i] >= this.ticks - G.LANG.cruiseCool) n++;
    return n;
  };
  Game.prototype.outlawed = function (p) { return !!p && p.outlawUntil > this.ticks; };
  // A nuclear power: from minute 30 on, whoever has a silo (everyone sees it, it deters).
  Game.prototype.nuclearPower = function (p) {
    if (!this.lang || (this.eco ? !this.has(p, 'atom') : this.ticks - this.playStart + this.langEarly < G.LANG.nukeFrom[UT.ATOM])) return false;
    for (const u of p.units) if (u.type === UT.SILO && !u.cls) return true;
    return false;
  };
  // A cruise missile or short-range missile takes a share of a building's levels (at least one; a
  // building on level 1 falls). Shelters of a city halve it.
  Game.prototype.structHit = function (v) {
    const o = v.owner, L0 = v.level;
    return this.structHitBy(v, null);
  };
  Game.prototype.structHitBy = function (v, by, share) {
    const o = v.owner, L0 = v.level;
    let f = share || (by && this.has(by, 'rakA2') ? 0.5 : by && this.has(by, 'rakA1') ? 0.35 : G.LANG.share);
    if (v.shelter) f *= this.shelterF(o);
    let lost = L0 <= 1 ? 1 : Math.min(L0, Math.max(1, Math.round(L0 * f)));
    // «Rework» (29.12.2026, Lenno): a bombed city is never gone, it keeps one level and repairs the rest for gold;
    // people die for every level it loses (cityDead)
    const city = this.eco && v.type === UT.CITY, dead = city ? this.cityDead(o, Math.min(lost, L0)) : 0;
    if (dead > 0) { o.troops -= dead; this.tire(o, dead); }
    if (city && lost >= L0) lost = L0 - 1;
    // «Rework» (2.1.2027, Lenno: «bombs still only put things out of use, that is wrong»): what is lost is lost, at none left
    // the building is gone. Only cities (and tracks, cutRails) mend themselves
    if (city && !lost) { this.scar(v, L0); if (o === this.human) this.say('Stadt getroffen, ' + G.fmtTroops(dead) + ' Tote', 'bad'); return; }
    if (this.eco && lost >= L0) { this.removeUnit(v); if (o === this.human) this.say(NAME(v) + ' zerstört', 'bad'); return; }
    if (lost >= L0) { if (!this.knockOut(v)) this.removeUnit(v); return; }
    v.level = L0 - lost; o.cnt[v.type] -= lost;
    if (v.type === UT.CITY) o.cityLv -= lost;
    else if (v.type === UT.DEFENSE) this.dirtyDisc(v.tile);
    if (v.ready) { if (v.type === UT.SAM) this.samSlots(v); else if (v.ready.length > v.level) v.ready.length = v.level; }
    if (this.eco && !city) this.scar(v, L0); else this.cityHurt(v, lost);
    if (o === this.human) this.say(NAME(v) + ' verliert ' + lost + ' Stufe' + (lost === 1 ? '' : 'n') + (dead > 0 ? ', ' + G.fmtTroops(dead) + ' Tote' : '') + this.repSay(v), 'bad');
  };
  // the people a conventional hit kills in a city that loses `lost` levels (only «Rework», G.HANDEL.bombDead)
  Game.prototype.cityDead = function (p, lost) { return this.eco ? Math.min(Math.max(0, p.troops), G.HANDEL.bombDead * this.cityPeople(p, lost)) : 0; };

  // ---------- who shot it down (27.11.2026) ----------
  // A message to both sides: «Dein Bomber wurde von der Raketenabwehr von X abgeschossen».
  // by: the launcher (air defence), ship or fighter; q its owner.
  const SHOOTER = function (by) {
    if (by.type === UT.SAM) return by.cls === 3 ? 'der Flugabwehrkanone' : by.cls === 1 ? 'der Raketenabwehr' : 'der Flugabwehr';
    if (by.type === UT.FIGHTER) return 'einem Abfangjäger';
    if (by.type === UT.WARSHIP) return by.cls === 4 ? 'einem Abwehrschiff' : 'einem Zerstörer';
    return 'der Abwehr';
  };
  const SHOOTER_OWN = function (by) {
    if (by.type === UT.SAM) return by.cls === 3 ? 'Deine Flugabwehrkanone' : by.cls === 1 ? 'Deine Raketenabwehr' : 'Deine Flugabwehr';
    if (by.type === UT.FIGHTER) return 'Dein Abfangjäger';
    if (by.type === UT.WARSHIP) return by.cls === 4 ? 'Dein Abwehrschiff' : 'Dein Zerstörer';
    return 'Deine Abwehr';
  };
  Game.prototype.shotDown = function (n, by, q) {
    const h = this.human, name = G.UNAME[n.type].replace('\u00AD', ''), plane = G.isPlane(n.type);
    const fem = /(bombe|rakete|Bombe)$/.test(name), verb = plane ? 'abgeschossen' : 'abgefangen';
    if (n.owner === h) this.say((fem ? 'Deine ' : 'Dein ') + name + ' wurde von ' + SHOOTER(by) + ' von ' + q.name + ' ' + verb, 'warn');
    else if (q === h) this.say(SHOOTER_OWN(by) + ' hat ' + (fem ? 'eine ' : n.type === UT.RECON || n.type === UT.MIRV ? 'ein ' : 'einen ') + name + ' von ' + n.owner.name + ' ' + verb, 'good');
  };

  // ---------- war (27.11.2026) ----------
  // In the mode two realms are at war once one of them has attacked the other: on the ground, by
  // boat, with a bomb, missile or bomber (a recon flight and a spy are no attack). Both sides alike,
  // p.war[q.id] = the tick of the last blow. Only at war do warships, submarines, mines, fighters
  // and air defence against planes go for each other by themselves. Bots need no war, allies never
  // are at war. Outside the mode everybody who is not a friend is fair game, as before.
  Game.prototype.atWar = function (a, b) { return !!a && !!b && !!a.war && a.war[b.id] !== undefined; };
  Game.prototype.hostile = function (a, b) {
    if (a === b || this.friendly(a, b)) return false;
    if (!this.lang || a.type === PT.BOT || b.type === PT.BOT) return true;
    return this.atWar(a, b);
  };
  Game.prototype.declareWar = function (a, b, quiet) {
    if (!this.lang || !a || !b || a === b || a.type === PT.BOT || b.type === PT.BOT || this.friendly(a, b)) return;
    const fresh = !this.atWar(a, b), T = this.ticks;
    (a.war || (a.war = {}))[b.id] = T; (b.war || (b.war = {}))[a.id] = T;
    if (a.peace) delete a.peace[b.id];
    if (b.peace) delete b.peace[a.id];
    if (a.truce) delete a.truce[b.id];
    if (!fresh || quiet) return;
    const h = this.human;
    if (b === h) this.say(a.name + ' ist jetzt im Krieg mit dir', 'bad');
    else if (a === h) this.say('Du bist jetzt im Krieg mit ' + b.name, 'warn');
  };
  // A nation leaves a realm alone for a while after making peace with it.
  Game.prototype.truce = function (p, q) { return this.lang && !!p.truce && p.truce[q.id] > this.ticks; };
  Game.prototype.makePeace = function (a, b) {
    if (a.war) delete a.war[b.id];
    if (b.war) delete b.war[a.id];
    if (a.peace) delete a.peace[b.id];
    if (b.peace) delete b.peace[a.id];
    const until = this.ticks + G.LANG.truce;
    (a.truce || (a.truce = {}))[b.id] = until; (b.truce || (b.truce = {}))[a.id] = until;
    for (const at of a.out.slice()) if (at.tid === b.id) this.endAttack(at, true);
    for (const at of b.out.slice()) if (at.tid === a.id) this.endAttack(at, true);
    const h = this.human;
    if (a === h || b === h) this.say('Frieden mit ' + (a === h ? b : a).name, 'good');
  };
  // Order peace: p offers q peace, or takes the offer q made. A nation takes it once
  // G.LANG.peaceWait ticks have passed since the last blow between the two.
  Game.prototype.offerPeace = function (p, q) {
    const T = this.ticks, L = G.LANG;
    if (!this.atWar(p, q)) return 'Nicht im Krieg';
    if (q.peace && q.peace[p.id] > T) { this.makePeace(p, q); return ''; }
    if (q.type !== PT.HUMAN) {
      if (T - p.war[q.id] >= L.peaceWait) this.makePeace(p, q);
      else if (p === this.human) this.say(q.name + ' will noch keinen Frieden (frühestens in ' + Math.ceil((p.war[q.id] + L.peaceWait - T) / 10) + ' s)', 'warn');
      return '';
    }
    (p.peace || (p.peace = {}))[q.id] = T + L.peaceAsk;
    if (q === this.human) this.emit({ k: 'peaceReq', from: p.id, until: T + L.peaceAsk });
    if (p === this.human) this.say('Frieden angeboten: ' + q.name + ' kann ' + Math.round(L.peaceAsk / 600) + ' Minuten lang annehmen', 'info');
    return '';
  };
  // Whom p is at war with (living realms), for the info and the leaderboard.
  Game.prototype.warsOf = function (p) {
    const out = [];
    if (!p.war) return out;
    for (const id in p.war) { const q = this.players[+id]; if (q && q.alive) out.push(q); }
    return out;
  };

  // ---------- Paket 3: reconnaissance, alliances, bases ----------
  // How long two realms have been allied, in ticks (-1: not allied).
  Game.prototype.allyAge = function (a, b) {
    const al = a.allies.get(b.id);
    return al ? this.ticks - (al.since || 0) : -1;
  };
  // What an alliance gives with time: the partner's sight after G.LANG.allySight, his radar and
  // bases in his land after G.LANG.allyRadar. A new alliance starts at nought.
  Game.prototype.allySees = function (a, b) { return this.allyAge(a, b) >= (this.eco ? 0 : G.LANG.allySight); };
  Game.prototype.allyRadar = function (a, b) { return this.allyAge(a, b) >= (this.eco ? 0 : G.LANG.allyRadar); };
  // Reach of a radar: (radarR + radarUpR x (level - 1)) x S tiles; every level adds as much.
  Game.prototype.radarRange = function (u) { return Math.round((G.LANG.radarR + G.LANG.radarUpR * (u.level - 1)) * this.S * (this.has(u.owner, 'auf2') ? 1.5 : 1)); };
  // A spy (order spy): for G.LANG.spyTicks p sees q's troops, density and buildings.
  Game.prototype.sendSpy = function (p, q) {
    const better = this.has(p, 'spy2'), c = this.px(G.LANG.spyCost) * (better ? 0.5 : 1);
    if (!q.alive) return 'Nicht möglich';
    if (p.gold < c && !this.opts.infiniteGold) return 'Zu wenig Gold';
    p.gold -= c;
    (p.spy || (p.spy = {}))[q.id] = this.ticks + G.LANG.spyTicks * (better ? 2 : 1);
    if (p === this.human) this.say('Spion in ' + q.name + ': ' + Math.round(G.LANG.spyTicks / 600) + ' Minuten lang siehst du dort alles', 'good');
    if (q === this.human) this.say(p.name + ' spioniert dich aus', 'warn');   // no war: what to do about it is up to you
    return '';
  };
  Game.prototype.spying = function (p, q) { return !!p.spy && p.spy[q.id] > this.ticks; };
  // Does p know q well: himself, an ally of long standing, or under a spy's eye.
  Game.prototype.knows = function (p, q) {
    return p === q || (!!p && !!q && (this.allySees(p, q) || this.spying(p, q)));
  };
  // A base: p may build a port, silo or radar in the land of an ally of G.LANG.allyRadar ticks who
  // lets him (a nation always does). The base is p's; it stands in the host's land.
  const BASE_TYPES = function (t) { return t === UT.PORT || t === UT.SILO || t === UT.SAM; };
  Game.prototype.baseHost = function (p, tile, type) {
    const o = this.owner[tile], q = o ? this.players[o] : null;
    if (!q || !BASE_TYPES(type) || !this.allyRadar(p, q)) return null;
    if (q.type === PT.HUMAN && !(q.hostOk && q.hostOk[p.id])) return null;
    return q;
  };
  Game.prototype.baseWhy = function (p, tile, type) {
    const q = this.players[this.owner[tile]];
    if (!BASE_TYPES(type)) return 'Als Stützpunkt nur Hafen, Silo oder Flugabwehr';
    if (!this.allyRadar(p, q)) return 'Stützpunkte erst nach ' + Math.round(G.LANG.allyRadar / 600) + ' Minuten Bündnis';
    return q.name + ' erlaubt keine Stützpunkte';
  };
  // Every 50 ticks: bases pay their rent; a base whose alliance has ended goes to the host after
  // G.LANG.baseLeave ticks.
  Game.prototype.langBases = function () {
    const T = this.ticks, L = G.LANG;
    for (const u of this.structAt.values()) {
      if (!u.base || !u.built) continue;
      const host = this.players[u.base], p = u.owner;
      if (!host || !host.alive || this.owner[u.tile] !== host.id) { delete u.base; delete u.baseEnd; continue; }
      if (!p.allies.has(host.id)) {
        if (u.baseEnd === undefined) { u.baseEnd = T + L.baseLeave; if (p === this.human) this.say('Bündnis mit ' + host.name + ' beendet: dein Stützpunkt geht in ' + Math.round(L.baseLeave / 10) + ' s an ' + host.name, 'warn'); }
        else if (T >= u.baseEnd) { delete u.base; delete u.baseEnd; this.captureUnit(u, host); }
        continue;
      }
      delete u.baseEnd;
      const pay = Math.min(p.gold, this.px(L.rent) * 50);
      p.gold -= pay; host.gold += pay;
    }
  };

  // ---------- Paket 4: research ----------
  // Universities are an upgrade of a city (u.uni), at most G.LANG.uniMax, only in cities of level
  // uniLevel or more; they cost gold to build and keep, and every one brings research points (the
  // larger the city, the more). 16.12.2026: one university works on one step (p.lab): as many
  // steps run at once as there are universities (labCap), in the order of labUnis; a
  // university with nothing to do brings nothing. From 29.11.2026 up to 4 ran with any number of
  // universities, the points shared out among them. Steps cost points, not gold.
  // Tiers 1 and 2 from the start, 3 from minute 15, 4 from 30, 5 from 45 (G.LANG.tierFrom). Steps
  // with the same `or` exclude each other for the whole game. Nations get theirs
  // by the clock, stage by stage from minute 10 (langNationTech, 26.12.2026; before every step of a tier when it opened).
  //   id, branch, tier, name, what it does (said on screen), needs (ids), or (group)
  // 29.11.2026: a tree read from top to bottom. A step stands under the step it needs first in its
  // own branch (G.techParent), so what a step opens follows below it (U-Boot: Sonar, Torpedos,
  // Raketen-U-Boot). `w`: how long a step takes against the others of its tier (its points are
  // G.LANG.tierCost[tier - 1] x w): small improvements go quicker, big new weapons take longer.
  // The tier is when it can start (G.LANG.tierFrom). Improvements belong to one unit each, not to
  // all weapons at once (a destroyer faster, the cruise missile further).
  //   id, branch, tier, name, what it does (said on screen), needs (ids), or (group), w
  const T_ = function (id, br, tier, name, what, needs, or, w) { return { id: id, br: br, tier: tier, name: name, what: what, needs: needs || [], or: or || '', w: w || 1 }; };
  // with «Rework» these two say what is true there
  G.TECH_RE = { luft4: 'Bomber treffen Truppen und Gebäude im Zielgebiet; Abfangjäger können sie abschiessen' };
  G.TECH = [
    T_('blitz', 'Doktrin', 1, 'Blitzkrieg', 'Truppen marschieren schneller, Stösse starten mit mehr Schwung', [], 'doktrin'),
    T_('tief', 'Doktrin', 1, 'Tiefenverteidigung', 'Eingraben schneller, Verteidigungsposten stärker, halbe Abnutzung bei Überdichte', [], 'doktrin'),
    // Heer
    T_('heer1', 'Heer', 1, 'Eingraben', 'Eingegrabene Truppen halten besser: Angreifer bis 2.2-mal so viele Verluste (ohne 1.8)'),
    T_('heer2', 'Heer', 2, 'Schienen', 'Auf Schienen marschieren Truppen schneller', ['heer1']),
    T_('heer3a', 'Heer', 3, 'Warthog', 'Angriffe in Reichweite eines eigenen Flugplatzes verlieren 15 % weniger Truppen', ['heer2'], 'heer3'),
    T_('heer3b', 'Heer', 3, 'Apache', 'Feinde kommen hinter deiner Front 1.3-mal langsamer voran', ['heer2'], 'heer3'),
    T_('heer4', 'Heer', 4, 'Panzerkeil', 'Deine Angriffe verlieren 30 % langsamer Schwung', ['heer2', 'blitz']),
    T_('pionier', 'Heer', 5, 'Pioniere', 'Gebirge, Wald und Flüsse bremsen deinen Angriff weniger', ['heer2']),
    T_('posten', 'Heer', 3, 'Stärkere Posten', 'Verteidigungsposten 1.3-mal so stark', ['heer1'], '', 0.8),
    T_('heer5', 'Heer', 5, 'Stärkstes Eingraben', 'Eingegrabene Truppen: Angreifer bis 2.6-mal so viele Verluste', ['heer1', 'tief']),
    T_('infra', 'Heer', 2, 'Infrastruktur', 'Städte versorgen im doppelten Umkreis, eine Stadt ab Stufe 2 voll'),
    T_('total', 'Heer', 5, 'Totaler Krieg', 'Erobertes Land und Städte gehören dir sofort, keine Kriegsmüdigkeit', [], '', 1.5),
    // Aufklärung
    T_('auf1', 'Aufklärung', 1, 'Radarstation', 'Radar bauen (Taste X)'),
    T_('auf2', 'Aufklärung', 2, 'Grösserer Radarkreis', 'Radare sehen 1.5-mal so weit', ['auf1']),
    T_('radB', 'Aufklärung', 2, 'Radar: billiger ausbauen', 'Eine Radarstufe kostet 40 % weniger', ['auf1'], '', 0.6),
    T_('auf3', 'Aufklärung', 3, 'Tarnung erkennen', 'Im Kreis eigener Radare sind getarnte Gebäude sichtbar', ['auf2']),
    T_('auf4', 'Aufklärung', 4, 'Frühwarnradar', 'Bomben und Raketen siehst du im dreifachen Radarkreis', ['auf3']),
    T_('auf5', 'Aufklärung', 5, 'Satellit', 'Jeder Raketenstart auf der Welt ist zu sehen', ['auf4'], '', 1.5),
    T_('spy2', 'Aufklärung', 2, 'Bessere Spione', 'Spione bleiben doppelt so lange, kosten die Hälfte'),
    T_('reco', 'Aufklärung', 2, 'Aufklärungsflugzeug', 'Deckt vom Flugplatz aus kurz ein Gebiet auf', ['luft1']),
    // Abwehr
    T_('abw1', 'Abwehr', 1, 'Flugabwehr', 'Flugabwehr und Raketenabwehr in der halben Zeit gebaut (bauen kann man sie auch ohne)'),
    T_('abw2', 'Abwehr', 2, 'Mehr Schüsse', 'Kleine Flugabwehr: 3 statt 2 Schüsse pro Stufe', ['abw1']),
    T_('abw3a', 'Abwehr', 3, 'Noch mehr Schüsse', 'Kleine Flugabwehr: ein Schuss mehr pro Stufe', ['abw2'], 'abw3'),
    T_('abw3b', 'Abwehr', 3, 'Mehr Reichweite', 'Flugabwehr reicht 1.3-mal so weit', ['abw2'], 'abw3'),
    T_('abw4', 'Abwehr', 4, 'Schneller nachladen', 'Flugabwehr lädt 30 % schneller nach', ['abw2']),
    T_('samS', 'Abwehr', 3, 'Schnelle Abfangraketen', 'Abfangraketen fliegen 1.3-mal so schnell', ['abw1'], '', 0.8),
    T_('abm3', 'Abwehr', 3, 'Raketenabwehr gegen Atombomben', 'Die Raketenabwehr fängt Atombomben ab', ['abw1'], '', 1.3),
    T_('abmR', 'Abwehr', 3, 'Raketenabwehr: Reichweite', 'Die Raketenabwehr reicht 1.25-mal so weit', ['abm3'], '', 0.8),
    T_('abm4', 'Abwehr', 4, 'Raketenabwehr gegen Wasserstoffbomben', 'Die Raketenabwehr fängt auch Wasserstoffbomben ab', ['abm3'], '', 1.3),
    T_('abm5', 'Abwehr', 5, 'Raketenabwehr gegen MIRV', 'Die Raketenabwehr fängt einzelne MIRV-Sprengköpfe ab', ['abm4'], '', 1.3),
    T_('schutz', 'Abwehr', 2, 'Schutzräume', 'Ausbau der Stadt: halber Schaden durch Bomben'),
    T_('schutz2', 'Abwehr', 3, 'Stärkere Schutzräume', 'Schutzräume lassen nur noch 30 % des Schadens durch', ['schutz']),
    T_('zivil', 'Abwehr', 4, 'Zivilschutz', 'Bedrohte Städte evakuieren von selbst', ['schutz']),
    // Raketen
    T_('rak1', 'Raketen', 1, 'Marschflugkörper', 'Marschflugkörper abfeuern'),
    T_('cruR', 'Raketen', 2, 'Marschflugkörper: Reichweite', 'Marschflugkörper reichen 1.25-mal so weit', ['rak1'], '', 0.7),
    T_('cruS', 'Raketen', 3, 'Marschflugkörper: Tempo', 'Marschflugkörper fliegen 1.3-mal so schnell', ['rak1'], '', 0.7),
    T_('rakA1', 'Raketen', 3, 'Sprengkraft', 'Marschflugkörper nimmt 35 % der Stufen', ['rak1']),
    T_('rakA2', 'Raketen', 4, 'Mehr Sprengkraft', 'Marschflugkörper nimmt 50 % der Stufen', ['rakA1']),
    T_('rak4', 'Raketen', 4, 'Kurzstreckenrakete', 'Schnell, schwer abzufangen, kurze Reichweite', ['rak1'], '', 1.2),
    T_('srbR', 'Raketen', 4, 'Kurzstrecke: Reichweite', 'Kurzstreckenraketen reichen 1.25-mal so weit', ['rak4'], '', 0.7),
    T_('hyper', 'Raketen', 5, 'Hyperschall', 'Marschflugkörper und Kurzstreckenraketen 1.25-mal so schnell, die Flugabwehr erfasst sie erst später (80 % ihrer Reichweite)', ['rak4']),
    // Atomwaffen
    T_('atom', 'Atomwaffen', 4, 'Atombombe', 'Atombombe bauen (nicht verbesserbar)', [], '', 1.5),
    T_('atomA', 'Atomwaffen', 4, 'Schneller scharf', 'Atomwaffen sind im Silo 40 % schneller scharf', ['atom'], '', 0.8),
    T_('hydro', 'Atomwaffen', 5, 'Wasserstoffbombe', 'Wasserstoffbombe bauen', ['atom'], '', 1.5),
    T_('mirv', 'Atomwaffen', 5, 'MIRV', 'MIRV bauen (ab Minute 60)', ['hydro'], '', 1.5),
    // Luftwaffe
    T_('luft1', 'Luftwaffe', 1, 'Flugplatz', 'Flugplatz bauen (Taste 9); ohne ihn keine Luftwaffe'),
    T_('luft2', 'Luftwaffe', 2, 'Abfangjäger', 'Flugplätze schicken Jäger gegen Bomber und Marschflugkörper in ihrer Reichweite', ['luft1']),
    T_('jagdS', 'Luftwaffe', 3, 'Schnellere Jäger', 'Abfangjäger fliegen 1.3-mal so schnell', ['luft2'], '', 0.7),
    T_('luft4', 'Luftwaffe', 4, 'Bomber', 'Bomber treffen Truppen und Gebäude im Zielgebiet; vorerst schiesst sie nichts ab', ['luft2']),
    T_('bombS', 'Luftwaffe', 4, 'Schnellere Bomber', 'Bomber fliegen 1.3-mal so schnell', ['luft4'], '', 0.7),
    T_('bombH', 'Luftwaffe', 5, 'Schwere Bomben', 'Bomber nehmen Gebäuden 40 % statt 25 % der Stufen', ['luft4'], '', 0.8),
    T_('luft3', 'Luftwaffe', 3, 'Luftbetankung', 'Flugplätze reichen 1.5-mal so weit', ['luft1']),
    T_('luftbr', 'Luftwaffe', 3, 'Luftbrücke', 'Ein Kessel in Reichweite eines eigenen Flugplatzes hungert nicht', ['luft1']),
    // Marine
    T_('werft', 'Marine', 1, 'Werften', 'Kriegsschiffe kosten 15 % weniger'),
    T_('mar2', 'Marine', 2, 'Schnelle Zerstörer', 'Zerstörer fahren 1.25-mal so schnell', ['werft']),
    T_('zPanz', 'Marine', 2, 'Zerstörer: Panzerung', 'Zerstörer halten 1.3-mal so viel aus', ['werft'], '', 0.7),
    T_('sonar', 'Marine', 3, 'Sonar', 'Zerstörer finden U-Boote und Seeminen in ihrer Nähe', ['mar2']),
    T_('mar4', 'Marine', 4, 'Flugabwehr an Bord', 'Zerstörer schiessen Bomber und Marschflugkörper in der Nähe ab', ['sonar']),
    T_('marinf', 'Marine', 3, 'Marineinfanterie', 'Deine Boote landen mit 1.25-mal so vielen Truppen', ['mar2']),
    T_('bs2', 'Marine', 2, 'Schlachtschiff: Panzerung', 'Schlachtschiffe halten 1.3-mal so viel aus'),
    T_('bsS', 'Marine', 3, 'Schlachtschiff: schneller', 'Schlachtschiffe fahren 1.25-mal so schnell', ['bs2'], '', 0.7),
    T_('bs3', 'Marine', 3, 'Weitreichende Geschütze', 'Schlachtschiffe schiessen 1.3-mal so weit', ['bs2']),
    T_('bs4', 'Marine', 4, 'Schwere Granaten', 'Schlachtschiffe treffen 1.3-mal so hart', ['bs3']),
    T_('ub1', 'Marine', 2, 'U-Boot', 'U-Boote bauen: unsichtbar, kapern Handelsschiffe (brauchen einen eigenen Hafen am selben Gewässer)', [], '', 1.2),
    T_('ubS', 'Marine', 3, 'U-Boot: schneller', 'U-Boote fahren 1.25-mal so schnell', ['ub1'], '', 0.7),
    T_('ub2', 'Marine', 3, 'Leise U-Boote', 'Sonar findet deine U-Boote erst auf 60 % der Entfernung', ['ub1']),
    T_('ubsonar', 'Marine', 3, 'U-Boot-Sonar', 'U-Boote greifen auch Kriegsschiffe an und finden feindliche U-Boote in ihrer Nähe', ['ub1']),
    T_('ub4', 'Marine', 4, 'Stärkere Torpedos', 'U-Boote treffen 1.5-mal so hart', ['ubsonar']),
    T_('ub3', 'Marine', 4, 'Raketen-U-Boot', 'Das U-Boot feuert selbst Marschflugkörper, mit Atombombe oder Wasserstoffbombe erforscht auch diese', ['ubsonar', 'rak1'], '', 1.3),
    T_('traeger', 'Marine', 4, 'Flugzeugträger', 'Flugzeugträger: ein Flugplatz auf See', ['luft1', 'mar2'], '', 1.4),
    T_('tPanz', 'Marine', 4, 'Träger: Panzerung', 'Flugzeugträger halten 1.4-mal so viel aus', ['traeger'], '', 0.7),
    T_('geleit', 'Marine', 5, 'Geleitschutz', 'Zu jedem Flugzeugträger fährt ein Zerstörer mit', ['traeger'])
  ];
  // 29.11.2026, Plan Schritt 1: fewer things, each with a clear use. Cut for now (the code stays, so
  // they can come back one by one): cluster bomb, bunker buster, thermobaric bomb, stealth bomber,
  // sea mines, defence ship (warship 4), radar ship (warship 5), and their research. One bomber is
  // left (bombs on troops and buildings), and for now nothing shoots it down.
  G.LANG_CUT_TECH = new Set(['rak2', 'rak3a', 'rak3b', 'luft5', 'mine', 'rads', 'abws', 'abw5', 'luft1', 'luft2']);   // (luft1, luft2, 25.12.2026: airfield and fighters need no research, fighters come with the airfield's level)
  G.langCut = function (type, cls) {
    return type === UT.CLUSTER || type === UT.BUNKER || type === UT.THERMO || type === UT.STEALTH || type === UT.MINE || (type === UT.WARSHIP && (cls === 4 || cls === 5));
  };
  G.TECH = G.TECH.filter(function (t) { return !G.LANG_CUT_TECH.has(t.id); });
  for (const t of G.TECH) t.needs = t.needs.filter(function (n) { return !G.LANG_CUT_TECH.has(n); });   // what needed a cut step needs what that one needed
  G.SHIP_TECH = [0, 0, 'ub1', 'traeger', 'abws', 'rads'];
  const TECH = G.TECH_BY = Object.create(null);   // no prototype: an order naming «constructor» finds nothing
  G.techList = function () { return G.TECH; };       // the steps of this game («Rework» has a list of its own: src/04d_welt.js, only in the pixel version)
  for (const t of G.TECH) TECH[t.id] = t;
  // The step a step stands under in the tree: the first it needs in its own branch ('' at the top).
  G.techParent = function (t) { for (const n of t.needs) if (TECH[n] && TECH[n].br === t.br) return n; return ''; };
  // What a step costs in points, and from when its tier can be researched.
  Game.prototype.techCost = function (id) { const t = TECH[id]; return Math.round(G.LANG.tierCost[t.tier - 1] * t.w); };
  Game.prototype.tierOpen = function (tier) { return this.eco || this.ticks - this.playStart + this.langEarly >= G.LANG.tierFrom[tier - 1]; };
  // Has p researched id? Bots have nothing; nations get theirs by the clock (langNationTech).
  Game.prototype.has = function (p, id) { return !!p && !!p.tech && p.tech[id] === 1; };
  // Can p start on id now: open tier, what it needs done, not done, not shut out by an `or`.
  Game.prototype.techWhy = function (p, id) {
    const t = TECH[id];
    if (!t || (t.re && !this.eco)) return 'Gibt es nicht';
    if (this.has(p, id)) return 'Schon erforscht';
    if (p.tech && p.tech[id] === -1) return 'Durch eine andere Wahl ausgeschlossen';
    if (!this.tierOpen(t.tier)) return 'Stufe ' + t.tier + ' ab Minute ' + Math.round(G.LANG.tierFrom[t.tier - 1] / 600);
    for (const n of this.eco ? G.ecoNeeds(t) : t.needs) if (!this.has(p, n)) return 'Braucht zuerst: ' + TECH[n].name;
    return '';
  };
  // A step is done: the others of its `or` are gone for this game.
  Game.prototype.techDone = function (p, id) {
    const t = TECH[id], tech = p.tech || (p.tech = {});
    tech[id] = 1;
    if (t.or) for (const o of G.TECH) if (o.or === t.or && o.id !== id && tech[o.id] !== 1) tech[o.id] = -1;
    if (p.lab) for (let i = p.lab.length - 1; i >= 0; i--) if (p.lab[i].id === id) p.lab.splice(i, 1);
    if (p === this.human) this.say('Erforscht: ' + t.name, 'good');
    if (t.id === 'auf2' || t.id === 'abw2' || t.id === 'abw3a') for (const u of p.units) if (u.type === UT.SAM) this.samSlots(u);
  };
  // What p's next university needs (Plan 3, step 4): the first one from city level firstUniLevel
  // for firstUniCost, every further one from uniLevel for uniCost.
  Game.prototype.uniNeed = function (p) {
    const L = G.LANG, first = !p.units.some(function (v) { return v.uni; });
    return first ? { lv: L.firstUniLevel, cost: this.px(L.firstUniCost), first: true } : { lv: L.uniLevel, cost: Math.round(this.px(L.uniCost) * Math.pow(L.uniUp, Math.max(0, p.units.filter(function (v) { return v.uni; }).length - 1))), first: false };   // (24.12.2026: the third three times the second)
  };
  // Plan 3, step 4 (16.12.2026): in the mode a realm attacks players and nations only once it is
  // free (p.warOk, set in langWarOpen): a person after the first step researched, a nation once its
  // cities have G.LANG.warCity levels together (nations build many small cities and upgrade none),
  // at the latest G.LANG.warAt ticks after the start. Neutral land and bots always, and a realm it is at war with
  // (that one struck first, declareWar) always. Nothing is locked with «Alle Forschung», nor in
  // levels and scenes (unless the scene says lock: true).
  Game.prototype.warLock = function () { return this.lang && !this.opts.allTech && (!this.lv || !!this.lv.def.lock); };
  // 16.12.2026: people are never locked (Szene 233); only nations wait, so they leave you alone at the start.
  Game.prototype.mayWar = function (a, t) {
    return !t || a === t || t.type === PT.BOT || a.type === PT.BOT || a.type === PT.HUMAN || !!a.warOk || !this.warLock() || this.atWar(a, t);
  };
  G.WAR_LOCK = 'Gesperrt: zuerst eine Uni bauen und etwas erforschen';
  Game.prototype.lockWhy = function (a) { return a.type === PT.NATION ? 'Gesperrt: zuerst ' + G.LANG.warCity + ' Stadtstufen' : G.WAR_LOCK; };
  // ---------- plan 4, step 1: war costs gold ----------
  // What an attack of `troops` on t costs a second (G.LANG.warGold per 1000 troops; on a bot warBot).
  // Read by the page too (the counter top left, the estimate before an attack).
  // 26.12.2026: one price the whole game (no more by the time of play or the size of the attacker).
  G.warCost = function (troops, t, g, a) {
    if (g && g.eco && a && t) return g.ecoWarCost(Math.max(0, troops), t, a);   // «Rework»: a share of the income
    const L = G.LANG;
    return t ? Math.max(0, troops) * L.warGold / 1000 * (t.type === PT.BOT ? L.warBot : 1) : 0;
  };
  // 0 while wars are easy (the early game), 1 from G.LANG.rampFrom + rampSpan ticks of play on.
  Game.prototype.langRamp = function () {
    const L = G.LANG;
    if (this.eco) return this.lv ? 0 : within((this.era() * 600 - L.rampFrom) / L.rampSpan, 0, 1);
    return this.lang && !this.lv ? within((this.ticks - (this.playStart || 0) - L.rampFrom) / L.rampSpan, 0, 1) : 0;
  };
  // How overstretched a realm is: its share of the world's land over G.LANG.gross (1: half pace).
  Game.prototype.langGross = function (a) {
    return this.lang && !this.lv && a.type !== PT.BOT ? a.tiles / Math.max(1, this.map.landTiles) / G.LANG.gross : 0;
  };
  // What an attack of a on t loses and how long it takes, as factors on every tile: the whole front is
  // bad late, a big realm is overstretched, a planned arrow that ripened (prep 0 to 1) is better. One
  // object is used again and again (read it at once).
  const WM = { loss: 1, time: 1 };
  Game.prototype.warMul = function (a, t, narrow, prep) {
    WM.loss = WM.time = 1;
    if (!t || !this.lang) return WM;
    const L = G.LANG, k = this.langGross(a);
    WM.loss = 1 + 0.5 * k; WM.time = 1 + k * k;
    if (t.type !== PT.BOT && !narrow) { const r = this.langRamp() * (this.eco ? G.WELT.rampPart : 1); WM.loss *= 1 + L.frontLoss * r; WM.time /= 1 - L.frontPace * r; }
    if (prep > 0) { WM.loss *= 1 - L.prepLoss * prep; WM.time *= 1 - L.prepTime * prep; }
    return WM;
  };
  // ---------- offensives: arrows and missiles planned, started together ----------
  // Command prep: the goals of the arrows planned now. Each ripens from the moment it was planned
  // (p.prep: goal tile and tick); one taken off the plan starts anew.
  Game.prototype.setPrep = function (p, list) {
    if (!Array.isArray(list) || list.length > G.THRUST.max) return 'Nicht möglich';
    const old = p.prep || [], out = [];
    for (const t of list) {
      if (!(t >= 0 && t < this.N) || out.some(function (e) { return e.t === t; })) continue;
      const o = old.find(function (e) { return e.t === t; });
      out.push(o || { t: Math.floor(t), at: this.ticks });
    }
    p.prep = out;
    return '';
  };
  // How ripe the arrow to this goal is, 0 to 1.
  Game.prototype.prepOf = function (p, t) {
    const e = p.prep && p.prep.find(function (o) { return o.t === t; });
    return e ? within((this.ticks - e.at) / G.LANG.prepTicks, 0, 1) : 0;
  };
  // Command off: the arrows (goal t, kind w, start s) with the share r of the army together, and the
  // planned strikes. The strikes are timed to land at once (salvo); the arrows set out when they land.
  Game.prototype.offensive = function (p, list, strikes, r) {
    if (!Array.isArray(list) || !list.length || list.length > G.THRUST.max) return 'Nicht möglich';
    for (const e of list) if (!e || !(e.t >= 0 && e.t < this.N) || !(e.w >= 1 && e.w <= 4)) return 'Nicht möglich';
    let at = this.ticks;
    if (Array.isArray(strikes) && strikes.length) {
      const plan = this.salvoPlan(p, strikes);
      if (plan.why) return plan.why;
      for (const e of plan.plan) if (!e.late) at = Math.max(at, e.at + e.need);
      const why = this.salvo(p, strikes);
      if (why) return why;
    }
    const q = this.offQ || (this.offQ = []);
    q.push({ p: p.id, at: at, r: r, list: list.map((e) => ({ t: Math.floor(e.t), w: e.w, s: e.s >= 0 && e.s < this.N ? Math.floor(e.s) : -1, e: e.e >= 0 && e.e < this.N ? Math.floor(e.e) : -1, k: this.prepOf(p, Math.floor(e.t)) })) });
    p.prep = [];
    if (at <= this.ticks) this.langOffTick();
    return '';
  };
  Game.prototype.langOffTick = function () {
    const q = this.offQ, T = this.ticks;
    for (let i = 0; i < q.length; i++) {
      const e = q[i];
      if (e.at > T) continue;
      q.splice(i--, 1);
      if (e.op) { this.planStep(e); continue; }   // «Rework»: the second step of a plan (src/04v_plan.js)
      const p = this.players[e.p], n = e.list.length;
      if (!p || !p.alive || this.phase !== 'play') continue;
      let bad = 0;
      for (let k = 0; k < n; k++) {
        const o = e.list[k], tid = this.owner[o.t], share = within(e.r / n / Math.max(1e-6, 1 - e.r * k / n), 0, 1);
        const at = this.map.land[o.t] && tid !== p.id ? this.attack(p, tid, p.troops * share, -1, o.t, o.w === 3 && !this.punkt ? 1 : o.w === 4 && !this.eco ? 0 : o.w, o.s, o.e) : null;
        if (!at) { bad++; continue; }
        if (at.start === T && o.k > 0) { at.prep = o.k; if (at.mom !== undefined) at.mom *= 1 + G.LANG.prepMom * o.k; }
      }
      if (p === this.human && bad) this.say(bad + (bad === 1 ? ' Pfeil konnte' : ' Pfeile konnten') + ' nicht starten', 'warn');
    }
  };
  // ---------- help for allies ----------
  // Command arms: buy a weapon for an ally at the own price; it lies ready there (q.gifts) and costs him nothing.
  G.GIFT = [17, 19, 20, 22];   // cruise missile, cluster bomb, bunker buster, short-range missile (UT)
  Game.prototype.giveArms = function (p, q, u) {
    if (G.GIFT.indexOf(u) < 0 || !p.allies.has(q.id) || !q.alive) return 'Nur an Verbündete';
    const c = this.cost(p, u);
    if (p.gold < c) return 'Zu wenig Gold';
    p.gold -= c;
    const g = q.gifts || (q.gifts = {});
    g[u] = (g[u] | 0) + 1;
    this.relate(q, p, 50);
    if (q === this.human) this.say(p.name + ' liefert dir: ' + G.UNAME[u].replace('\u00AD', ''), 'good');
    return '';
  };
  Game.prototype.giftUsed = function (p, u) { if (p.gifts && p.gifts[u] > 0) p.gifts[u]--; };
  // Every tick of a running attack on a realm: pay a tenth of the cost a second; what cannot be paid
  // takes troops out of the attack (no supply: it runs dry). The counters: p.warNow for the war going
  // on (starts over after G.LANG.warReset ticks without paying), p.warSum for the whole game.
  Game.prototype.warPay = function (at, a, t) {
    if (a.type === PT.HUMAN && this.opts.infiniteGold) return;
    const L = G.LANG, c = G.warCost(at.troops, t, this, a) / 10;
    if (!(c > 0)) return;
    const paid = Math.min(c, Math.max(0, a.gold));
    if (this.eco) this.spend(a, 'war', paid); else a.gold -= paid;
    if (paid < c) at.troops -= at.troops * L.warStarve / 10 * (1 - paid / c);
    const T = this.ticks;
    if (!(T - (a.warLast || 0) <= L.warReset)) a.warNow = 0;
    a.warNow = (a.warNow || 0) + paid; a.warSum = (a.warSum || 0) + paid; a.warLast = T;
    if (paid < c) a.warDry = T;
  };
  // Every second (langResearch): is p free now? Once free, always.
  Game.prototype.langWarOpen = function (p) {
    if (p.warOk || p.type === PT.BOT || p.type === PT.HUMAN) return;
    let ok = false;
    if (p.type === PT.NATION) ok = p.cityLv >= G.LANG.warCity || (!this.eco && this.ticks - this.playStart >= G.LANG.warAt);
    else if (p.tech) { for (const k in p.tech) if (p.tech[k] === 1) { ok = true; break; } }
    if (!ok || (this.eco && p.type === PT.NATION && !((p.income || 0) * 60 >= G.WELT.ready))) return;   // («Rework»: first it builds up, until its economy carries a war)
    p.warOk = this.ticks || 1;
    if (p === this.human && this.warLock()) this.say('Angriffe auf andere Länder sind jetzt möglich', 'good');
  };
  // Order: build a university in an own city.
  Game.prototype.buildUni = function (p, tile) {
    const u = this.structNear(tile, 4), L = G.LANG;
    if (!u || u.owner !== p || u.type !== UT.CITY || !u.built) return 'Keine eigene Stadt';
    if (u.uni) return 'Hat schon eine Uni';
    const need = this.uniNeed(p);
    if (u.level < need.lv) return 'Erst ab Stadtstufe ' + need.lv;
    let n = 0;
    for (const v of p.units) if (v.uni) n++;
    if (n >= L.uniMax) return 'Höchstens ' + L.uniMax + ' Unis';
    if (p.gold < need.cost && !this.opts.infiniteGold) return 'Zu wenig Gold';
    if (!this.opts.infiniteGold) p.gold -= need.cost;
    u.uni = 1;
    return '';
  };
  // Order: a university (the free one, or the one asked for) works on id.
  Game.prototype.research = function (p, id, tile) {
    const why = this.techWhy(p, id);
    if (why) return why;
    if (TECH[id].gold) {
      if (p.gold < TECH[id].gold && !this.opts.infiniteGold) return 'Zu wenig Gold';
      if (!this.opts.infiniteGold) p.gold -= TECH[id].gold;
      this.techDone(p, id);
      return '';
    }
    const lab = p.lab || (p.lab = []);
    for (const r of lab) if (r.id === id) return 'Wird schon erforscht';
    const cap = this.labCap(p);
    if (!cap) return 'Keine Uni';
    if (lab.length >= cap) return cap === 1 ? 'Deine Uni forscht schon an etwas' : 'Jede deiner ' + cap + ' Unis forscht schon an etwas';
    if (this.eco) { const c = this.techPay(p, id); if (c) return c; }   // «Rework»: it costs gold too (src/04d_welt.js)
    lab.push({ id: id, pts: p.techPts && p.techPts[id] || 0 });   // what was done before is kept
    return '';
  };
  // 16.12.2026, wish from the playtest: a queue of steps (p.queue, ids in order, at most
  // G.LANG.queueMax). A step may wait there for what it needs, as long as that is done, running or
  // earlier in the queue, and for its tier. When a running step is done, the first queued one that
  // can start takes its place (langQueue); with nothing running the first one starts at once.
  Game.prototype.queueWhy = function (p, id) {
    const t = TECH[id], q = p.queue || [], lab = p.lab || [];
    const inLab = function (k) { for (const r of lab) if (r.id === k) return true; return false; };
    if (!t || (t.re && !this.eco) || (this.eco && !t.line)) return 'Gibt es nicht';
    if (this.has(p, id)) return 'Schon erforscht';
    if (p.tech && p.tech[id] === -1) return 'Durch eine andere Wahl ausgeschlossen';
    if (inLab(id)) return 'Wird schon erforscht';
    if (q.indexOf(id) >= 0) return 'Schon in der Warteschlange';
    if (q.length >= G.LANG.queueMax) return 'Warteschlange voll (höchstens ' + G.LANG.queueMax + ')';
    if (t.or) for (const k of q.concat(lab.map(function (r) { return r.id; }))) if (TECH[k].or === t.or) return 'Die andere Wahl steht schon an: ' + TECH[k].name;
    for (const n of this.eco ? G.ecoNeeds(t) : t.needs) if (!this.has(p, n) && !inLab(n) && q.indexOf(n) < 0) return 'Braucht zuerst: ' + TECH[n].name;
    if (!p.units.some(function (v) { return v.uni; })) return 'Keine Uni';
    return '';
  };
  // Order: put a step at the end of the queue.
  Game.prototype.enqueue = function (p, id) {
    const why = this.queueWhy(p, id);
    if (why) return why;
    (p.queue || (p.queue = [])).push(id);
    this.langQueue(p);
    return '';
  };
  // Order: take a step out of the queue.
  Game.prototype.unqueue = function (p, id) {
    const i = p.queue ? p.queue.indexOf(id) : -1;
    if (i < 0) return 'Nicht in der Warteschlange';
    p.queue.splice(i, 1);
    return '';
  };
  // Start up to n queued steps (at least one when nothing runs); drop what can no longer be done.
  // Every university without a step takes the first queued one that can start; what can no longer
  // be done drops out.
  Game.prototype.langQueue = function (p) {
    const q = p.queue;
    if (!q || !q.length) return;
    const cap = this.labCap(p);
    for (let i = 0; i < q.length;) {
      const id = q[i];
      if (this.has(p, id) || (p.tech && p.tech[id] === -1)) { q.splice(i, 1); continue; }
      if ((p.lab ? p.lab.length : 0) >= cap) return;
      if (!this.techWhy(p, id) && this.research(p, id, -1) === '') { q.splice(i, 1); continue; }
      i++;
    }
  };
  // Order: stop a step; its points are kept for later.
  Game.prototype.researchStop = function (p, id) {
    const lab = p.lab || [];
    for (let i = 0; i < lab.length; i++) if (lab[i].id === id) { lab.splice(i, 1); return ''; }
    return 'Läuft nicht';
  };
  // Points per tick p's universities bring now (with research money while something runs).
  // How many steps p can run at once: one per university.
  Game.prototype.labCap = function (p) { let n = 0; for (const u of p.units) if (u.uni && u.type === UT.CITY) n++; return n; };
  // p's universities, the best first (the order they take the running steps in).
  Game.prototype.labUnis = function (p) {
    const us = [];
    for (const u of p.units) if (u.uni && u.type === UT.CITY) us.push(u);
    us.sort(function (a, b) { return b.level - a.level || a.id - b.id; });
    return us;
  };
  // Points per tick on each running step (in the order of p.lab), with research money.
  Game.prototype.labRates = function (p) {
    const L = G.LANG, f = p.fund | 0, us = this.labUnis(p), lab = p.lab || [], out = [];
    for (let k = 0; k < lab.length; k++) out.push(us[k] ? this.uniRate(us[k]) * (f && p.gold >= this.px(L.fundCost[f]) * 10 ? L.fundMul[f] : 1) : 0);
    return out;
  };
  // Points per tick p's universities bring now, all running steps together.
  Game.prototype.labRate = function (p) { let r = 0; for (const x of this.labRates(p)) r += x; return r; };
  // Points per tick of a university: uniRp, the size of its city makes no difference (16.12.2026;
  // until then uniRp x (1 + level / 10) of its city, with uniRp 0.12 and for a few hours 0.09).
  Game.prototype.uniRate = function () { return G.LANG.uniRp; };
  // Every 10 ticks: universities work and cost their upkeep; nations take what their time allows.
  Game.prototype.langResearch = function () {
    const L = G.LANG, ps = this.players;
    for (let i = 1; i < ps.length; i++) {
      const p = ps[i];
      if (!p.alive) continue;
      if (!p.warOk) this.langWarOpen(p);
      if (p.type === PT.NATION) { this.langNationTech(p); continue; }
      const us = this.labUnis(p), lab = p.lab;
      // a university lost: what it worked on goes back to the front of the queue (its points stay)
      if (lab && lab.length > us.length) { const q = p.queue || (p.queue = []); while (lab.length > us.length) q.unshift(lab.pop().id); }
      const run = lab ? lab.length : 0, tp = p.techPts || (p.techPts = {}), done = [];
      for (let k = 0; k < us.length; k++) {
        const pay = Math.min(p.gold, this.px(L.uniUpkeep) * 10);
        p.gold -= pay;
        if (k >= run || pay < this.px(L.uniUpkeep) * 10) continue;   // nothing to do, or without gold it stands still
        // research money (Paket 9): paid only by a university at work; without the gold the base rate
        const f = p.fund | 0, extra = this.px(L.fundCost[f]) * 10, paid = f && p.gold >= extra;
        if (paid) p.gold -= extra;
        const r = lab[k];
        r.pts += this.uniRate(us[k]) * 10 * (paid ? L.fundMul[f] : 1); tp[r.id] = r.pts;
        if (r.pts >= this.techCost(r.id)) done.push(r.id);
      }
      for (const id of done) this.techDone(p, id);
      if (p.queue && p.queue.length) this.langQueue(p);
    }
  };
  // 26.12.2026: nations no longer hold every open step from the start. Stage by stage: tier 1 from
  // minute 10, tier 2 from 20, 3 from 30, 4 from 40, 5 from 50 (G.LANG.natFrom), and within a stage one
  // step after the other over natSpan ticks. What comes first depends on the kind of nation (natKind):
  // 0 army, 1 defence, 2 navy (only with a port); without a port it researches nothing for ships.
  const NAT_ORDER = [
    ['Doktrin', 'Heer', 'Raketen', 'Luftwaffe', 'Abwehr', 'Aufklärung', 'Marine', 'Atomwaffen'],
    ['Doktrin', 'Abwehr', 'Heer', 'Aufklärung', 'Luftwaffe', 'Raketen', 'Marine', 'Atomwaffen'],
    ['Doktrin', 'Marine', 'Abwehr', 'Raketen', 'Luftwaffe', 'Aufklärung', 'Heer', 'Atomwaffen']
  ];
  // of steps that exclude each other the defenders take these, the others the first one
  const NAT_PICK = { doktrin: 'tief', heer3: 'heer3b', abw3: 'abw3b' };
  // NAT_LIST[kind][tier - 1]: the steps of a tier in the order that kind of nation takes them
  const NAT_LIST = NAT_ORDER.map(function (order, kind) {
    const out = [[], [], [], [], []], seen = {};
    for (const br of order) for (const t of G.TECH) {
      if (t.br !== br) continue;
      if (t.or) { if (kind === 1 ? NAT_PICK[t.or] !== t.id : seen[t.or]) continue; seen[t.or] = 1; }
      out[t.tier - 1].push(t);
    }
    return out;
  });
  Game.prototype.natKind = function (p) { const k = p.id % 3; return k === 2 && !(p.cnt[UT.PORT] > 0) ? 0 : k; };
  Game.prototype.langNationTech = function (p) {
    if (this.eco && !this.lv) { this.ecoNationTech(p); return; }   // it pays for it
    const L = G.LANG;
    // the little maps (campaign, «Änderungen») last a few minutes: there a nation holds what is open
    if (this.lv && !this.lv.def.natStages) {
      for (const t of this.eco ? G.TECH_ECO : G.TECH) if (!this.techWhy(p, t.id)) this.techDone(p, t.id);
      return;
    }
    if ((((this.ticks / 10) | 0) + p.id) % 10) return;   // every 10 s
    const e = this.ticks - this.playStart + this.langEarly, sea = p.cnt[UT.PORT] > 0, lists = NAT_LIST[this.natKind(p)];
    for (let s = 0; s < 5 && e >= L.natFrom[s]; s++) {
      let all = 0, have = 0;
      for (const t of lists[s]) if (sea || t.br !== 'Marine') { all++; if (this.has(p, t.id)) have++; }
      const due = Math.min(all, 1 + Math.floor((e - L.natFrom[s]) / L.natSpan * all));
      for (const t of lists[s]) { if (have >= due) break; if ((sea || t.br !== 'Marine') && !this.techWhy(p, t.id)) { this.techDone(p, t.id); have++; } }
    }
  };
  // ---------- Paket 9: mass alone does not win (doku/langes-spiel.md) ----------
  // Order: research money, level 0 (off) to 4.
  Game.prototype.setFund = function (p, v) { p.fund = within(v | 0, 0, 4); return ''; };
  // The troop limit of the mode: occupied land and cities count little, cities more than land,
  // research adds a share.
  Game.prototype.langMax = function (p) {
    const L = G.LANG, tiles = Math.max(0, p.tiles - (p.occ | 0) * (1 - L.occShare) * (1 - this.langLate()));
    const lv = Math.max(0, p.cityLv - (p.occLv | 0) * (1 - this.langLate()));
    if (this.eco) return this.ecoMax(p, tiles, lv);
    const m = 2 * (Math.pow(tiles, L.tileExp) * L.tileK + L.troopBase) + lv * L.cityTroops;
    return m * (1 + Math.min(p.techN | 0, L.techTroopsMax) * L.techTroops);
  };
  // A tile changes hands (from conquer and relinquish): land taken from a human or a nation during play is
  // occupied for occTicks. taken[t] = tick + 1 of the taking, 0 = not occupied. The queue occQ of
  // the taker holds (tile, stamp) pairs in order; langOcc lets them go.
  // (13.12.2026, memory on the phone: taken holds the stamp folded into 16 bits, occStamp, 31 MB instead of
  // 62 on the Earth; occQ keeps the full tick. Two stamps 65535 ticks apart look the same, but an entry of
  // occQ is let go after occTicks (1200), langOcc runs every 5 s: an old one is never still waiting)
  const occStamp = function (s) { return ((s - 1) % 65535) + 1; };
  Game.prototype.langTake = function (p, prev, t) {
    const tk = this.taken || (this.taken = new Uint16Array(this.N));
    const was = tk[t];
    if (was) { if (prev) { const q = this.players[prev]; if (q.occ > 0) q.occ--; } tk[t] = 0; }
    // land still occupied comes back free (taken back); land of bots counts at once, as empty land
    if (was || !p || !prev || this.phase !== 'play' || this.players[prev].type === PT.BOT || this.has(p, 'total')) return;
    const s = this.ticks + 1;
    tk[t] = occStamp(s); p.occ = (p.occ | 0) + 1;
    (p.occQ || (p.occQ = [])).push(t, s);
  };
  // Every 5 s: occupied land and cities whose time is up count in full; weariness and the count of
  // researched steps follow.
  Game.prototype.langOcc = function () {
    const L = G.LANG, tk = this.taken, own = this.owner, now = this.ticks + 1, ps = this.players;
    for (let i = 1; i < ps.length; i++) {
      const p = ps[i];
      if (!p.alive) continue;
      const Q = p.occQ;
      if (Q && tk) {
        let k = p.occI | 0;
        while (k < Q.length && now - Q[k + 1] >= L.occTicks) {
          const t = Q[k];
          if (tk[t] === occStamp(Q[k + 1]) && own[t] === p.id) { tk[t] = 0; if (p.occ > 0) p.occ--; }
          k += 2;
        }
        if (k >= Q.length) { Q.length = 0; k = 0; } else if (k > 4096) { Q.splice(0, k); k = 0; }
        p.occI = k;
      }
      if (p.occ && this.has(p, 'total')) { if (Q) for (let k = p.occI | 0; k < Q.length; k += 2) if (tk[Q[k]] === occStamp(Q[k + 1])) tk[Q[k]] = 0; if (Q) Q.length = 0; p.occI = 0; p.occ = 0; }
      let lv = 0;
      for (const u of p.units) if (u.taken !== undefined) {
        if (now - 1 - u.taken >= L.occTicks || this.has(p, 'total') || u.type !== UT.CITY) delete u.taken;
        else lv += u.level;
      }
      p.occLv = lv;
      p.weary = p.tiles > 0 ? Math.min(L.wearyMax, L.weary * (p.occ | 0) / p.tiles) * (1 - this.langLate()) : 0;
      let n = 0;
      if (p.tech) for (const id in p.tech) if (p.tech[id] === 1 && (!this.eco || (TECH[id] && TECH[id].line))) n++;
      p.techN = n;
    }
  };
  // What p researches right now (for the screen: neighbours, allies and spies see it).
  Game.prototype.researching = function (p) {
    const out = [];
    if (p.lab) for (const r of p.lab) out.push(TECH[r.id].name);
    return out;
  };
  // Giving and selling technology to an ally: the giver offers (price 0 = a gift), the taker accepts.
  Game.prototype.techOffer = function (p, q, id, price) {
    if (!this.has(p, id) || !p.allies.has(q.id)) return 'Nicht möglich';
    if (this.has(q, id) || (q.tech && q.tech[id] === -1)) return q.name + ' kann das nicht mehr erforschen';
    price = Math.max(0, Math.min(1e9, Math.round(+price || 0)));
    if (!price) { this.techDone(q, id); if (q === this.human) this.say(p.name + ' schenkt dir: ' + TECH[id].name, 'good'); return ''; }
    (q.techOffers || (q.techOffers = {}))[id] = { from: p.id, price: price, until: this.ticks + 1200 };
    if (q === this.human) this.say(p.name + ' bietet dir ' + TECH[id].name + ' für ' + G.fmt(price) + ' an (Forschung)', 'info');
    if (q.type === PT.NATION && q.gold >= price * 2) return this.techTake(q, p, id);
    return '';
  };
  Game.prototype.techTake = function (q, p, id) {
    const o = q.techOffers && q.techOffers[id];
    if (!o || o.from !== p.id || o.until < this.ticks || !p.allies.has(q.id)) return 'Kein Angebot';
    if (q.gold < o.price) return 'Zu wenig Gold';
    q.gold -= o.price; p.gold += o.price; delete q.techOffers[id];
    this.techDone(q, id);
    return '';
  };
  // The step a weapon or building needs (by UT, and class for the air defences).
  Game.prototype.techFor = function (type, cls) {
    switch (type) {
      case UT.CRUISE: return 'rak1'; case UT.CLUSTER: return this.eco ? 'luft4' : 'rak2'; case UT.BUNKER: return 'rak3a'; case UT.THERMO: return 'rak3b';
      case UT.SRBM: return 'rak4'; case UT.ATOM: return 'atom'; case UT.HYDRO: return 'hydro'; case UT.MIRV: return 'mirv';
      case UT.SAM: return cls === 2 ? 'auf1' : cls === 3 ? 'kanone' : null;   // both air defences are built without research (28.11.2026)
      case UT.BOMBER: return 'luft4'; case UT.STEALTH: return this.eco ? 'tarnb' : 'luft5'; case UT.RECON: return 'reco'; case UT.CAS: return 'erdk1'; case UT.MINE: return 'mine';
    }
    return '';
  };

  // ---------- Paket 5: the air force ----------
  // An airfield is a silo of class 1 (u.cls = 1): it fires nothing, it sends planes, one sortie per
  // level at a time (its slots). Planes fly straight there and back on their own; nobody steers them.
  //   bomber   drops a cluster bomb at the target (research Bomber)
  //   stealth  carries an atom bomb (a hydrogen bomb with that research), hard to pick up
  //   recon    shows reconR tiles around its target for reconTicks (research Aufklärungsflugzeug)
  //   fighter  starts by itself against enemy bombers and cruise missiles in reach (Abfangjäger)
  // An airfield, or a carrier at sea (Paket 6), that can send planes.
  G.isField = function (u) { return u.active && ((u.type === UT.SILO && u.cls === 1 && u.built) || (u.type === UT.WARSHIP && u.cls === 3 && !!u.ready)); };
  Game.prototype.airRange = function (u) {
    return (u.type === UT.WARSHIP ? G.LANG.carrierAir : 1) * (this.eco ? G.WELT.airR : G.LANG.airR) / 5600 * Math.max(this.W, G.LANG.rangeW) * (1 + 0.05 * (u.level - 1)) * (this.has(u.owner, 'luft3') ? 1.5 : 1);
  };
  Game.prototype.planeReach = function (u, type) { return this.airRange(u) * (type === UT.STEALTH ? 2 : 1); };
  Game.prototype.planeCheck = function (p, type, tile, pick, res) {
    if (this.eco) { this.ecoPlaneCheck(p, type, tile, pick, res); return; }
    const W = this.W, tx = tile % W, ty = (tile / W) | 0, T = this.ticks;
    let best = null, bd = Infinity, any = false, far = false;
    for (const u of p.units) {
      if (!G.isField(u)) continue;
      any = true;
      let free = false;
      for (let i = 0; i < u.ready.length; i++) if (u.ready[i] <= T) free = true;
      if (!free) continue;
      const d = (u.x - tx) * (u.x - tx) + (u.y - ty) * (u.y - ty), r = this.planeReach(u, type);
      if (d > r * r) { far = true; continue; }
      if (pick && u.id === pick) { best = u; bd = -1; continue; }
      if (d < bd) { bd = d; best = u; }
    }
    if (!best) { res.why = far ? 'Kein Flugplatz in Reichweite' : any ? 'Flugplatz noch nicht bereit' : 'Dafür brauchst du einen Flugplatz'; return; }
    if (this.ticks < this.immuneUntil) { res.why = 'Schonfrist läuft noch'; return; }
    res.silo = best;
    if (type === UT.STEALTH) res.cost += this.cost(p, this.has(p, 'hydro') ? UT.HYDRO : UT.ATOM);
    if (p.gold < res.cost) { res.why = 'Zu wenig Gold'; return; }
    res.ok = true;
  };
  // Research for one kind each (29.11.2026): Schneller scharf, Schnellere Jäger, Schnellere Bomber.
  Game.prototype.armMul = function (p, type) { return (type === UT.ATOM || type === UT.HYDRO || type === UT.MIRV) && this.has(p, 'atomA') ? 0.6 : 1; };
  Game.prototype.planeMul = function (p, type) { return (type === UT.FIGHTER && this.has(p, 'jagdS')) || (type === UT.BOMBER && this.has(p, 'bombS')) ? 1.3 : 1; };
  Game.prototype.newPlane = function (p, type, field, tx, ty) {
    const u = this.newUnit(type, p, field.tile);
    u.sx = u.x; u.sy = u.y; u.dx = tx; u.dy = ty; u.dist = Math.max(1, Math.hypot(tx - u.sx, ty - u.sy));
    u.prog = 0; u.speed = this.R.nukeSpeed * (this.eco ? G.WELT.speed : G.LANG.planeSpeed)[type] * this.planeMul(p, type); u.tid = this.owner[ty * this.W + tx]; u.sam = false; u.delay = 0;
    if (this.eco) { u.mk = this.fieldMk(field, type); u.speed *= this.mkMul(u, 'speed'); }
    u.home = field.id; u.leg = 0; u.hp = type === UT.STEALTH && !this.eco ? G.LANG.stealthHp : 0;
    return u;
  };
  Game.prototype.launchPlane = function (p, type, field, tile, cls) {
    const T = this.ticks, W = this.W, tx = tile % W, ty = (tile / W) | 0;
    const u = this.newPlane(p, type, field, tx, ty);
    if (type === UT.BOMBER && cls === 1) u.load = 1;   // explosive bombs instead of the cluster bomb
    if (this.eco) this.ecoStart(p, type, field, u); else
    if (type === UT.STEALTH) u.pay = this.has(p, 'hydro') ? UT.HYDRO : UT.ATOM;
    if (!this.eco)
    for (let i = 0; i < field.ready.length; i++) if (field.ready[i] <= T) { field.ready[i] = T + Math.ceil(2 * u.dist / u.speed) + G.LANG.planeRest; break; }
    this.addUnit(u);
    this.langLaunch(p, u);
    const q = this.players[u.tid];
    if (type !== UT.RECON) this.declareWar(p, q);   // a recon flight is no attack, like a spy
    if (!this.eco && q && q !== p && type === UT.BOMBER && q === this.human) this.say('Bomber von ' + p.name + ' im Anflug', 'bad');
    return u;
  };
  // A plane: out to the target, do its job there, back home; it lands and is gone.
  Game.prototype.tickPlane = function (u) {
    if (u.type === UT.FIGHTER && u.leg === 0) { this.tickFighter(u); return; }
    u.prog += u.speed / u.dist;
    if (u.prog < 1) { u.x = u.sx + (u.dx - u.sx) * u.prog; u.y = u.sy + (u.dy - u.sy) * u.prog; return; }
    u.x = u.dx; u.y = u.dy;
    if (u.leg === 1) { if (this.eco) this.planeBack(u); this.removeUnit(u); return; }
    // over the target
    if (this.eco && u.pay) { this.detonate({ type: u.pay, dx: u.dx, dy: u.dy, owner: u.owner, x: u.dx, y: u.dy }); u.pay = 0; }
    else if (u.type === UT.BOMBER) { this.detonate({ type: UT.CLUSTER, dx: u.dx, dy: u.dy, owner: u.owner, x: u.dx, y: u.dy }); this.bombHit(u); }   // one bomber: troops and buildings (29.11.2026)
    else if (u.type === UT.STEALTH && this.eco && !u.pay) this.bombHit(u);
    else if (u.type === UT.STEALTH && u.pay) { this.detonate({ type: u.pay, dx: u.dx, dy: u.dy, owner: u.owner, x: u.dx, y: u.dy }); u.pay = 0; }
    else if (u.type === UT.RECON) { const l = u.owner.recon || (u.owner.recon = []); for (let i = l.length - 1; i >= 0; i--) if (l[i].until <= this.ticks) l.splice(i, 1); l.push({ x: u.dx, y: u.dy, until: this.ticks + G.LANG.reconTicks }); }
    this.planeHome(u);
  };
  // Explosive bombs (27.11.2026): every building in the area of a cluster bomb loses
  // G.LANG.bombShare of its levels, as from a cruise missile (level 1 falls, shelters halve it).
  // No troops die, no land changes hands.
  Game.prototype.bombHit = function (u) {
    const cx = u.dx, cy = u.dy, r = this.R.clusterOut, r2 = r * r, hit = [];
    for (const v of this.units) {
      if (!v.active || !v.built || v.type > UT.CLOAK || v.owner === u.owner || this.friendly(v.owner, u.owner)) continue;
      if ((v.x - cx) * (v.x - cx) + (v.y - cy) * (v.y - cy) <= r2) hit.push(v);
    }
    if (this.eco) {   // «Rework»: a fixed number of levels, in full for the building aimed at (src/04n_bomben.js)
      const n = this.bombLv(u.owner, u.type, u.mk) * (u.split || 1); const d = function (v) { return (v.x - cx) * (v.x - cx) + (v.y - cy) * (v.y - cy); }; let main = null; for (const v of hit) if (!main || d(v) < d(main)) main = v;
      for (const v of hit) this.structHitBy(v, u.owner, (v === main ? this.bombOn(v, n, u.type, u.mk) : n * G.BOMBEN.side) / Math.max(1, v.level));
    } else for (const v of hit) this.structHitBy(v, u.owner, G.LANG.bombShare * (this.has(u.owner, 'bombH') ? 1.6 : 1) * (u.type === UT.STEALTH ? 1.8 : 1));
    if (this.eco) this.cutRails(cx, cy, r * 0.7);
    this.fx.push(this.eco && u.type === UT.STEALTH ? { k: 'boom', x: cx, y: cy, r: this.R.clusterIn, bombs: true, fat: u.mk < 2 ? 1 : 2 } : { k: 'boom', x: cx, y: cy, r: this.R.clusterIn, bombs: true });
    if (u.owner === this.human) this.say('Sprengbomben: ' + (hit.length ? hit.length + ' Gebäude getroffen' : 'kein Gebäude getroffen'), hit.length ? 'good' : 'info');
  };
  Game.prototype.planeHome = function (u) {
    let f = this.eco ? this.fieldBy(u.owner, u.home) : null;
    if (!this.eco) for (const v of u.owner.units) if (v.id === u.home && v.active) { f = v; break; }
    if (!f) { this.removeUnit(u); return; }
    u.leg = 1; u.sx = u.x; u.sy = u.y; u.dx = f.x; u.dy = f.y; u.prog = 0; u.dist = Math.max(1, Math.hypot(u.dx - u.sx, u.dy - u.sy)); u.sam = false;
  };
  // Trade by air (30.11.2026): an airfield now and then sends a cargo plane to a foreign airfield or
  // city in reach, of a realm it may trade with and is not at war with. Checked once a second per
  // airfield; the candidates are only looked for when a plane is due. Few planes (G.LANG.cargoMax).
  Game.prototype.tickCargoField = function (f) {
    const L = G.LANG;
    if ((this.ticks + f.id) % 10 !== 0 || (this.cargoCount | 0) >= L.cargoMax || this.ticks < this.immuneUntil) return;
    if (f.due) f.due = false; else if (!this.rng.chance(L.cargoEvery / 10)) return;   // (due: one for a scene)
    const p = f.owner, r = L.cargoR * this.S * (this.reach || 1), r2 = r * r, cand = [];
    for (const v of this.units) {
      if (!v.active || !v.built || v.owner === p || !v.owner.alive) continue;
      if (!(v.type === UT.CITY || (v.type === UT.SILO && v.cls === 1))) continue;
      const dx = v.x - f.x, dy = v.y - f.y, d2 = dx * dx + dy * dy;
      if (d2 > r2 || d2 < 400 * this.S * this.S) continue;            // not next door: a flight worth its while
      if (!this.canTrade(p, v.owner) || this.atWar(p, v.owner)) continue;
      cand.push(v);
      if (v.type === UT.SILO) cand.push(v);                            // airfields twice as likely
    }
    if (!cand.length) return;
    const v = this.rng.pick(cand), u = this.newUnit(UT.CARGO, p, f.tile);
    u.sx = u.x; u.sy = u.y; u.dx = v.x; u.dy = v.y; u.dist = Math.max(1, Math.hypot(v.x - u.x, v.y - u.y));
    u.prog = 0; u.speed = this.R.nukeSpeed * L.cargoSpeed; u.dst = v.id; u.tid = v.owner.id;
    const d = (Math.abs(v.x - f.x) + Math.abs(v.y - f.y)) / this.S;   // as a merchant's way (spawnTrade)
    u.gold = Math.floor((75000 / (1 + Math.exp(-0.03 * (d - 300))) + 50 * d) * L.cargoGold * Math.sqrt(Math.max(1, f.level)));
    if (this.eco) { u.gold = this.ecoLoad(f, G.farMul(d)); u.good = this.cargoGood(p, f); }
    this.addUnit(u);
  };
  // 26.12.2026: what one building of level lv brings p a second at this place, shown before it is built and
  // for every level (07_ui.js); reads the game only. u: the building itself, if it stands already. A city
  // is exact; trains, ships and planes are the mean over their goals, by the rules of tickDeliveries,
  // tickPort and tickCargoField (without the limits on how many sail and fly in the whole world).
  Game.prototype.goldGuess = function (p, type, cls, tile, lv, u) {
    if (this.eco) return this.ecoGuess(p, type, cls, tile, lv, u);
    const L = G.LANG, W = this.W, x = tile % W, y = (tile / W) | 0;
    if (type === UT.CITY) return L.cityGold * 10 * lv;
    if (type === UT.FACTORY) {
      let pay = 0, n = 0;
      if (u) { for (const t of this.railTargets(u)) { pay += this.deliveryPay(p, t.st, t.len); n++; } }
      else { const g = this.railGuess(p, type, tile); pay = g.stations ? g.perMin * G.BAHN.every / 600 : 0; n = g.stations ? 1 : 0; }
      // (a train leaves every `every` / sqrt(level) ticks and up to 20 more, looked at every 10: 15 on the mean)
      return L.fabGold * 10 * lv + (n ? pay / n * 10 / (G.BAHN.every / Math.sqrt(lv) + 15) : 0);
    }
    const port = type === UT.PORT;
    if (!port && !(type === UT.SILO && cls === 1)) return 0;
    const top = port && this.hafen ? this.shipTop(lv) : 0, reach = (port ? (this.hafen ? this.portRange(lv, top) : 1e9) : L.cargoR) * this.S * (this.reach || 1);
    const wc = this.map.wcomp, comp = port && u ? wc[u.water] : -1, to = [];
    let ports = port && !u ? 1 : 0;
    for (const v of this.units) {
      if (!v.active || !v.built) continue;
      if (v.type === UT.PORT) ports++;
      if (port ? v.type !== UT.PORT : !(v.type === UT.CITY || (v.type === UT.SILO && v.cls === 1))) continue;
      if (v.owner === p || !v.owner.alive || !this.canTrade(p, v.owner) || (!port && this.atWar(p, v.owner))) continue;
      if (comp >= 0 && wc[v.water] !== comp) continue;
      const d = Math.hypot(v.x - x, v.y - y);
      if (d > reach || (!port && d < 20 * this.S)) continue;
      to.push([Math.abs(v.x - x) + Math.abs(v.y - y), v.type === UT.SILO ? 2 : 1, d]);
    }
    if (!to.length) return 0;
    to.sort(function (a, b) { return a[0] - b[0]; });
    let sum = 0, n = 0;
    for (let i = 0; i < to.length; i++) {
      const w = port ? (i < to.length / 2 ? 2 : 1) : to[i][1], way = to[i][0] / this.S;
      const ship = port && this.hafen ? G.HAFEN.ships[this.shipFor(to[i][2] / (this.S * (this.reach || 1)), top)].gold : 1;
      sum += w * ship * (75000 / (1 + Math.exp(-0.03 * (way - 300))) + 50 * way); n += w;
    }
    const every = port ? Math.min(25, Math.round(5 * Math.pow(Math.max(1, ports), 0.6))) * L.tradeSlow : L.cargoEvery / 10;   // seconds between two trips
    return sum / n * (port ? L.tradeGold : L.cargoGold) * Math.sqrt(lv) / every;
  };
  // A cargo plane flies straight; on landing both sides are paid, as for a merchant ship.
  Game.prototype.tickCargo = function (u) {
    u.prog += u.speed / u.dist;
    if (u.prog < 1) { u.x = u.sx + (u.dx - u.sx) * u.prog; u.y = u.sy + (u.dy - u.sy) * u.prog; return; }
    u.x = u.dx; u.y = u.dy;
    const p = u.owner, q = this.players[u.tid];
    let ok = false;
    if (q && q.alive && p.alive && this.canTrade(p, q) && !this.atWar(p, q)) for (const v of q.units) if (v.id === u.dst && v.active) { ok = true; break; }
    if (ok) {
      const part = this.eco ? Math.floor(u.gold * G.WELT.partner) : u.gold, got = q === this.human ? part : u.gold;
      if (this.eco) { this.earn(p, 'air', u.gold); this.earn(q, 'air', part); } else { p.gold += u.gold; q.gold += u.gold; }
      this.tradePaid = (this.tradePaid || 0) + u.gold;
      const h = this.human;
      this.fx.push({ k: 'coin', x: p === h ? u.sx : u.dx, y: p === h ? u.sy : u.dy, gx: u.dx, gy: u.dy, t: this.ticks, mine: p === h || q === h, amt: u.gold });   // (over the own airfield that sent it, 26.12.2026)
      if (this.fx.length > 300) this.fx.splice(0, 150);
      if (h && (p === h || q === h)) { h.tradeGold += got; h.airTotal = (h.airTotal || 0) + got; }
    }
    this.removeUnit(u);
  };
  // An airfield with fighters looks every 5 ticks for enemy bombers and cruise missiles in its reach.
  Game.prototype.tickField = function (f) {
    if (this.eco) { this.ecoField(f); return; }
    if ((this.ticks + f.id) % 5 !== 0 || !this.nukes.length) return;
    const lv = f.type === UT.WARSHIP ? G.LANG.jagdFrom : f.level;
    if (lv < G.LANG.jagdFrom) return;
    const T = this.ticks, r = this.airRange(f), r2 = r * r;
    let slot = -1;
    for (let i = 0; i < f.ready.length; i++) if (f.ready[i] <= T) { slot = i; break; }
    if (slot < 0) return;
    for (const n of this.nukes) {
      if (!n.active || n.sam || (n.type !== UT.CRUISE && !(this.rework && n.type === UT.BOMBER) && !G.lowFly(n.type) && !(n.type === UT.SRBM && lv >= G.LANG.srbmFrom))) continue;
      if (!this.hostile(n.owner, f.owner)) continue;   // fighters only go up at war
      if ((n.x - f.x) * (n.x - f.x) + (n.y - f.y) * (n.y - f.y) > r2) continue;
      if (n.type === UT.BOMBER && !this.canCatch(f, n, r * G.LANG.fighterR)) continue;   // (26.12.2026: bombers again, but only one that passes near)
      if (n.type === UT.SRBM && !this.canStop(f, n)) continue;
      const j = this.newPlane(f.owner, UT.FIGHTER, f, Math.round(n.x), Math.round(n.y));
      j.target = n; n.sam = true;
      this.fx.push({ k: 'tracer', x: f.x, y: f.y, tx: n.x, ty: n.y, slow: true });   // the fighter goes up: who hunts is seen
      f.ready[slot] = T + G.LANG.fighterRest;
      this.addUnit(j);
      return;
    }
  };
  // Where the plane n will be in t ticks (AHEAD): out to its target, then back home; false once it has landed.
  const AHEAD = { x: 0, y: 0 };
  function ahead(n, t) {
    let s = n.prog * n.dist + t * n.speed;
    if (s <= n.dist) { AHEAD.x = n.sx + (n.dx - n.sx) * s / n.dist; AHEAD.y = n.sy + (n.dy - n.sy) * s / n.dist; return true; }
    s -= n.dist; if (n.leg === 1 || s > n.dist) return false;
    AHEAD.x = n.dx + (n.sx - n.dx) * s / n.dist; AHEAD.y = n.dy + (n.sy - n.dy) * s / n.dist; return true;
  }
  // How long a fighter at (x, y) with speed sp takes to the plane n, flying to where they meet (then in AHEAD); -1: never.
  function meet(n, x, y, sp) {
    let t = Math.hypot(n.x - x, n.y - y) / sp;
    for (let i = 0; i < 6; i++) { if (!ahead(n, t)) return -1; t = Math.hypot(AHEAD.x - x, AHEAD.y - y) / sp; }
    return ahead(n, t) ? t : -1;
  }
  // Does a fighter from f reach the bomber n while it is within r of f? Too fast or too far past: it stays down.
  Game.prototype.canCatch = function (f, n, r) {
    const t = meet(n, f.x, f.y, this.R.nukeSpeed * G.LANG.planeSpeed[UT.FIGHTER] * this.planeMul(f.owner, UT.FIGHTER));
    return t >= 0 && (AHEAD.x - f.x) * (AHEAD.x - f.x) + (AHEAD.y - f.y) * (AHEAD.y - f.y) <= r * r;
  };
  // A short-range missile is much faster than a fighter: it goes up only if they meet before it strikes.
  Game.prototype.canStop = function (f, n) {
    return !(n.delay > 0) && cut(n, f.x, f.y, this.R.nukeSpeed * G.LANG.planeSpeed[UT.FIGHTER] * this.planeMul(f.owner, UT.FIGHTER));
  };
  // The first of 24 points on the rest of missile n's way that a fighter at (x, y) reaches in time (then in AHEAD).
  function cut(n, x, y, sp) {
    const left = (1 - n.prog) * n.dist / n.speed;
    for (let i = 1; i < 24; i++) { const t = left * i / 24; if (ahead(n, t) && Math.hypot(AHEAD.x - x, AHEAD.y - y) <= t * sp) return true; }
    return false;
  }
  Game.prototype.tickFighter = function (u) {
    if (this.eco) { this.ecoFighter(u); return; }
    const n = u.target;
    if (!n || !n.active) { this.planeHome(u); return; }
    let dx = n.x - u.x, dy = n.y - u.y, d = Math.hypot(dx, dy);
    const sp = u.speed;
    if (n.type === UT.BOMBER) {
      n.sam = true;   // (one hunter each, also after it has turned for home)
      if (d <= Math.max(sp, G.LANG.fighterShot * this.S)) {   // two rockets, and it goes down where it is
        this.fx.push({ k: 'tracer', x: u.x, y: u.y, tx: n.x, ty: n.y, aam: 1, id: u.id, to: n.id, p: n.owner.id, by: u.owner.id });
        this.fx.push({ k: 'crash', id: n.id, x: n.x, y: n.y, dx: n.dx - n.sx, dy: n.dy - n.sy, t: n.type, p: n.owner.id, by: u.owner.id });
        this.removeUnit(n); this.shotDown(n, u, u.owner); this.planeHome(u); return;
      }
      if (meet(n, u.x, u.y, sp) < 0) { n.sam = false; this.planeHome(u); return; }   // it gets away
      dx = AHEAD.x - u.x; dy = AHEAD.y - u.y; d = Math.max(sp, Math.hypot(dx, dy));
      u.x += dx / d * sp; u.y += dy / d * sp; return;
    }
    if (n.type === UT.SRBM && d > n.speed + sp && cut(n, u.x, u.y, sp)) { dx = AHEAD.x - u.x; dy = AHEAD.y - u.y; d = Math.hypot(dx, dy); if (d <= sp) return; }   // (to where they meet)
    if (d > (n.type === UT.SRBM ? n.speed + sp : sp)) { u.x += dx / d * sp; u.y += dy / d * sp; return; }
    this.fx.push({ k: 'pop', id: n.id, t: n.type, x: n.x, y: n.y, air: 0 });
    if (n.hp > 1) { n.hp--; n.sam = false; } else { this.removeUnit(n); this.shotDown(n, u, u.owner); }
    this.planeHome(u);
  };
  // A launcher has to hold a stealth bomber inside a quarter of its reach for stealthLock ticks.
  Game.prototype.stealthLocked = function (u, n, sr) {
    const r = sr * G.LANG.stealthSeen, inside = (n.x - u.x) * (n.x - u.x) + (n.y - u.y) * (n.y - u.y) <= r * r;
    if (!inside) { if (u.lockId === n.id) u.lockId = 0; return false; }
    if (u.lockId !== n.id) { u.lockId = n.id; u.lockAt = this.ticks; return false; }
    return this.ticks - u.lockAt >= G.LANG.stealthLock;
  };
  // Research Luftbrücke: a cell within reach of an own airfield.
  Game.prototype.airlift = function (p, id) {
    const CS = G.POST.cell, CW = this.CW, x = (id % CW + 0.5) * CS, y = (Math.floor(id / CW) + 0.5) * CS;
    for (const u of p.units) if (G.isField(u)) { const r = this.airRange(u); if ((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) <= r * r) return true; }
    return false;
  };
  // Research Warthog: an attack is stronger within reach of an own airfield.
  Game.prototype.airCover = function (p, tile) {
    const W = this.W, x = tile % W, y = (tile - x) / W;
    for (const u of p.units) if (G.isField(u)) { const r = this.airRange(u); if ((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) <= r * r) return true; }
    return false;
  };

  // ---------- Paket 6: the navy ----------
  // Warships are heavier (shipHp) and dearer to keep (shipUpkeep); merchants pay tradeGold times
  // as much. A submarine (class 2) cannot be targeted until it has fired (for subShow ticks) or an
  // enemy destroyer with sonar is within sonarR of it. A carrier (class 3) sends planes like an
  // airfield, with carrierSlots sorties. Sea mines lie unseen on the water.
  Game.prototype.shipFull = function (u) {
    const c = u.cls || 0, p = u.owner;
    return G.SHIP_CLASS[c].hp * G.LANG.shipHp * ((c === 1 && this.has(p, 'bs2')) || (c === 0 && this.has(p, 'zPanz')) ? 1.3 : 1) * (c === 3 ? G.LANG.carrierHp * (this.has(p, 'tPanz') ? 1.4 : 1) : 1);
  };
  Game.prototype.shipSpeed = function (u) { const c = u.cls || 0, p = u.owner; return G.SHIP_CLASS[c].speed * (this.eco && (c === 2 || c === 3) ? 1.55 : 1) * ((c === 0 && this.has(p, 'mar2')) || (c === 1 && this.has(p, 'bsS')) || (c === 2 && this.has(p, 'ubS')) ? 1.25 : 1); };
  Game.prototype.langShip = function (u) {
    u.hp = this.shipFull(u);
    if (u.cls === 3) { u.ready = []; for (let i = 0; i < G.LANG.carrierSlots; i++) u.ready.push(0); }
    if (u.cls === 2) u.ready = [0];   // a launch tube, used with research Marschflugkörper-U-Boot
  };
  // What a submarine of p may fire (one kind of submarine, built in a port): with research
  // Raketen-U-Boot cruise missiles, and the atom or hydrogen bomb once that is researched too.
  Game.prototype.subCan = function (p, type) {
    if (type === undefined) return this.has(p, 'ub3');
    if (type === UT.CRUISE) return this.has(p, 'ub3');
    if (type === UT.ATOM) return this.has(p, 'ub3') && this.has(p, 'atom');
    if (type === UT.HYDRO) return this.has(p, 'ub3') && this.has(p, 'hydro');
    return false;
  };
  // Research Geleitschutz: a destroyer sails with every new carrier and keeps to its waters.
  Game.prototype.escort = function (p, carrier, c) {
    const e = this.newUnit(UT.WARSHIP, p, c.port.water);
    e.cls = 0; e.fol = this.rework ? carrier.id : 0; e.patrol = carrier.patrol; e.shotAt = 0; e.target = null; e.path = null; e.pi = 0; e.wait = false;
    this.langShip(e);
    this.addUnit(e);
    this.sail(e, c.tile, false, 'order');
  };
  // Ships that follow a ship (26.12.2026, Lenno: destroyers or submarines with a destroyer, a battleship or a
  // carrier): u.fol, the id of the ship it goes with. They keep their place round it, fight what comes into range,
  // chase no merchants, go to port when badly hit and come back after. An order of their own ends it.
  const leadOf = function (p, id) { for (const v of p.units) if (v.id === id) return v.active && v.type === UT.WARSHIP && !v.storing ? v : null; return null; };
  Game.prototype.followShip = function (p, ids, lead) {
    let L = leadOf(p, lead); if (!L || !Array.isArray(ids)) return 'Kein Schiff zum Folgen';
    const pick = [], comp = this.map.wcomp;
    for (const u of p.units) if (u.type === UT.WARSHIP && u.active && u !== L && ids.indexOf(u.id) >= 0 && comp[u.tile] === comp[L.tile]) pick.push(u);
    if (!pick.length) return 'Kein gewähltes Schiff kann dorthin';
    // the one it follows itself leads them all, unless that is one of those told to follow: then L leads
    const top = L.fol ? leadOf(p, L.fol) : null;
    if (top && pick.indexOf(top) < 0) L = top; else L.fol = 0;
    for (const u of pick) {
      if (u === L) continue;
      for (const v of p.units) if (v.fol === u.id && v !== L) v.fol = L.id;   // its own followers come along
      u.fol = L.id; u.fq = 0; u.wait = false; u.repair = null; u.hunt = null; u.storing = null; u.leg = 'folge'; u.patrol = L.patrol;
    }
    return '';
  };
  // 27.12.2026 (Lenno: «they buzz about, are pulled along like on a leash; calmer, submarines and carriers stay where they
  // are»). How the warships of «Langes Spiel» move when nobody gives an order:
  // - submarine, carrier and a ship that leads others lie still on their post (26.12.2026, with the economy of «Rework» all
  //   of them: the small rounds looked like wobbling);
  // - the others sail slow rounds about their post, all of them in step (one angle from the clock), so that ships with
  //   posts side by side never meet; where the round is over land or too near to it they wait until it comes back to sea;
  // - ships that follow have a fixed place round the leader (heavy ones and submarines on the inner ring, the light ones on
  //   the outer). Under way each sails its own whole way, once, to where that place will be at the end, and only trims its
  //   speed so that all arrive together. At rest the light ones go slowly round.
  const IDLE = 0.45, GAP = 6.5;   // speed on the round, share of the cruising speed; room between two ships, OpenFront fields
  const calm = function (u) { return u.cls === 1 || u.cls === 2 || u.cls === 3; };
  // open water of the same sea there? its tile, else -1
  const seaAt = function (g, x, y, comp, off) {
    const map = g.map; x = Math.round(x); y = Math.round(y); if (x < 1 || y < 1 || x >= g.W - 1 || y >= g.H - 1) return -1;
    const t = y * g.W + x; return map.land[t] || map.wcomp[t] !== comp || map.mag[t] < off ? -1 : t;
  };
  // What a ship on its post goes out for: an enemy, or a merchant it may take, just beyond its guns. It reaches as far as
  // the wide rounds of before did (half the patrol area and its range), so a post guards as much sea as it did, only calmly.
  Game.prototype.preyOf = function (u) {
    const C = G.SHIP_CLASS[u.cls || 0], p = u.owner, W = this.W, T = this.ticks, map = this.map, comp = map.wcomp[u.tile]; if (!C.range) return null;
    const px = u.patrol % W, py = (u.patrol / W) | 0, rr = this.R.warPatrol * 0.5 + C.range * this.S * this.reach, p2 = this.R.warPatrol * this.R.warPatrol; let best = null, bs = rr * rr, home;
    for (const v of this.seaNear(px, py, rr)) {
      if (!v.active || v.owner === p || v.docked || v.safeUntil > T || map.wcomp[v.tile] !== comp || !this.hostile(v.owner, p)) continue;
      const d = (v.x - px) * (v.x - px) + (v.y - py) * (v.y - py); if (d >= bs) continue;
      if (v.type === UT.WARSHIP) { if ((v.cls === 2 && !this.subSeen(v, p)) || (C.sub && !(this.eco ? this.can(u, 'ubsonar') : this.has(p, 'ubsonar')))) continue; }
      else if (v.type === UT.TRADE) {
        if ((!C.capture && !C.sub) || v.captured || !v.path || d > p2 || this.friendly(v.dstPort.owner, p)) continue;
        if (home === undefined) home = this.portNear(p, u.tile); if (!home) continue;
      } else continue;
      bs = d; best = v;
    }
    return best;
  };
  Game.prototype.standBy = function (u) {
    const T = this.ticks, W = this.W, S = this.S, left = u.path ? u.path.length - 1 - u.pi : 0;
    if (u.leg !== 'patrol' && u.leg !== 'hunt' && u.leg !== 'prey' && left > 0) return;   // still on its way as ordered
    if (this.nearQ.length > 12 || (left > 4 && u.leg === 'patrol')) return;
    if ((T + u.id) % 10 !== 0 && left === 0) return;
    const px = u.patrol % W, py = (u.patrol / W) | 0, out = u.leg === 'hunt' || u.leg === 'prey';
    if (u.target) { if (u.leg === 'prey') { u.path = null; u.pi = 0; } return; }   // it fights: no rounds meanwhile
    if ((T + u.id) % 20 === 0 || out) {
      const v = (T + u.id) % 20 === 0 ? this.preyOf(u) : null;
      if (v) {
        const dx = u.x - v.x, dy = u.y - v.y, d = Math.sqrt(dx * dx + dy * dy) || 1, k = v.type === UT.TRADE ? 0 : Math.min(1, 0.75 * this.gunR(u) / d);
        const t = seaAt(this, v.x + dx * k, v.y + dy * k, this.map.wcomp[u.tile], 2); this.sail(u, t >= 0 ? t : v.tile, false, 'prey'); return;
      }
      if (u.leg === 'prey' && (T + u.id) % 20 !== 0) return;   // on its way to one: looked at every two seconds
    }
    let still = u.cls === 2 || u.cls === 3 || !!this.eco; if (!still) for (const v of u.owner.units) if (v.fol === u.id && v.type === UT.WARSHIP) { still = true; break; }
    if (still) { if (left === 0 || out) if ((u.x - px) * (u.x - px) + (u.y - py) * (u.y - py) > 9 * S * S + 2) this.sail(u, u.patrol, false, 'patrol'); return; }
    const C = G.SHIP_CLASS[u.cls || 0], r0 = this.R.warPatrol * 0.3, a = T * this.paceWar * IDLE / r0 + 1, r = r0 * C.speed;
    const t = seaAt(this, px + Math.cos(a) * r, py + Math.sin(a) * r, this.map.wcomp[u.tile], Math.max(2, Math.round(C.deep * 0.5 * S)));
    if (t >= 0) this.sail(u, t, false, 'patrol'); else if (out) this.sail(u, u.patrol, false, 'patrol');
  };
  // A place of its own near tile w for ship u: none of its owner's other ships has its post there.
  Game.prototype.berth = function (u, w) {
    const W = this.W, gap = GAP * this.S * (u.cls === 3 ? 1.2 : 1), g2 = gap * gap, comp = this.map.wcomp[w], cx = w % W, cy = (w / W) | 0, others = [];
    for (const v of u.owner.units) if (v !== u && v.type === UT.WARSHIP && v.active && !v.fol && !v.storing && v.patrol >= 0) { const x = v.patrol % W, y = (v.patrol / W) | 0; if (Math.abs(x - cx) < 8 * gap && Math.abs(y - cy) < 8 * gap) others.push(x, y); }
    for (let k = 0; k < 7; k++) for (let i = 0; i < Math.max(1, 6 * k); i++) {
      const a = k ? i / (6 * k) * 2 * Math.PI : 0, t = k ? seaAt(this, cx + Math.cos(a) * gap * 1.05 * k, cy + Math.sin(a) * gap * 1.05 * k, comp, 2) : w; if (t < 0) continue;
      const x = t % W, y = (t / W) | 0; let free = true; for (let j = 0; j < others.length; j += 2) if ((others[j] - x) * (others[j] - x) + (others[j + 1] - y) * (others[j + 1] - y) < g2) { free = false; break; }
      if (free) return t;
    }
    return w;
  };
  Game.prototype.keepWith = function (u) {
    const T = this.ticks, W = this.W, S = this.S, map = this.map, p = u.owner;
    if ((T + u.id) % 5 !== 0) return;
    const L = leadOf(p, u.fol);
    if (!L || map.wcomp[L.tile] !== map.wcomp[u.tile]) { u.fol = 0; u.patrol = u.tile; if (u.leg === 'folge') u.leg = 'patrol'; return; }   // alone again: it stays where it is
    const lp = L.path, lleft = lp ? lp.length - 1 - L.pi : 0, under = lleft > 0, at = under ? lp[lp.length - 1] : L.tile, ax = at % W, ay = (at / W) | 0;
    u.patrol = at;
    // how long the formation has gone round: it stands while the leader sails, so all sail side by side and nobody crosses
    L.ph = (L.ph || 0) + (under || L.ft === undefined ? 0 : T - L.ft); L.ft = T;
    // its place: which of the inner or the outer ring; in the order in which they lie round the leader when they join, so
    // that nobody has to pass through it to the other side (fk: 0..4 instead of an angle)
    if (u.fkl !== L.id) { const X = u.x - L.x, Y = u.y - L.y, b = Math.abs(X) + Math.abs(Y) || 1; u.fkl = L.id; u.fk = Y >= 0 ? 1 - X / b : 3 + X / b; }
    const inn = calm(u); let i = 0, n = 0, m = 0; for (const v of p.units) if (v.fol === L.id && v.type === UT.WARSHIP) { if (calm(v) === inn) { n++; if (v !== u && (v.fk === undefined ? 9 : v.fk) < u.fk || v.fk === u.fk && v.id < u.id) i++; } else m++; }
    const ring = function (k, r) { return Math.max(r, k * GAP / 6); }, r0 = ring(inn ? n : m, 7.5), r = (inn ? r0 : ring(n, (inn || !m ? 8 : r0 + GAP))) * S, own = this.shipSpeed(u), round = !inn && !under && !this.eco, slow = IDLE * 0.8;
    const a = ((i + 0.5) / n * 2 + (inn ? 0.5 : 0)) * Math.PI + (inn ? 0 : L.ph * this.paceWar * slow / r + (round ? 0.8 : 0)), vx = Math.cos(a), vy = Math.sin(a), comp = map.wcomp[L.tile];
    let t = -1; for (const k of [1, 0.75, 0.5]) if ((t = seaAt(this, ax + vx * r * k, ay + vy * r * k, comp, 2)) >= 0) break;
    const left = u.path ? u.path.length - 1 - u.pi : 0, dl = Math.hypot(u.x - ax, u.y - ay); if (t < 0) { if (round || dl < 20 * S) return; t = at; }
    // its speed: under way so that it arrives with the leader; else at leisure, only from far off as fast as it can
    const ls = this.shipSpeed(L) * (L.leg === 'patrol' ? IDLE : 1), far = Math.hypot(u.x - t % W, u.y - ((t / W) | 0)), want = under && lleft > 5 * S ? Math.min(1.3 * Math.max(own, ls), Math.max(0.35 * ls, ls * left / lleft)) : round && dl < r + 4 * S ? slow : Math.min(own, Math.max(slow, own * far / (16 * S)));
    u.fq = u.fq ? u.fq + (want - u.fq) * 0.35 : want;
    if (u.wait || u.repair || u.storing || u.hunt || this.nearQ.length > 12) return;
    if (round) { if (left <= 4) this.sail(u, t, false, 'folge'); return; }
    const end = left > 0 ? u.path[u.path.length - 1] : u.tile, off = Math.hypot(end % W - t % W, ((end / W) | 0) - ((t / W) | 0));
    if (off > (left > 0 ? 3 : 2) * S && (left === 0 || u.leg !== 'folge' || T - (u.fat || 0) >= 30)) { u.fat = T; this.sail(u, t, false, 'folge'); }
  };
  // Two ships that come close: the one with the higher number slows down until the other has passed.
  Game.prototype.giveWay = function (u) {
    if ((this.ticks + u.id) % 5 !== 0) return; u.way = false;
    if (!u.path || u.pi >= u.path.length - 1) return;
    const r = 4 * this.S, q = u.path[Math.min(u.path.length - 1, u.pi + Math.max(2, Math.round(4 * this.S)))], hx = q % this.W - u.x, hy = ((q / this.W) | 0) - u.y;
    for (const v of this.seaNear(u.x, u.y, r)) if (v !== u && v.type === UT.WARSHIP && v.active && v.id < u.id && v.path && v.pi < v.path.length - 1 && (v.x - u.x) * hx + (v.y - u.y) * hy > 0) { u.way = true; return; }
  };
  // Has player p a sonar destroyer within r of (x, y)? (Over p's own units, not seaNear: this is
  // asked from inside loops over seaNear's shared list.)
  Game.prototype.sonarNear = function (p, x, y, r) {
    if (!p) return false;
    if (this.eco) {
      for (const w of p.units) if (w.type === UT.WARSHIP && ((!w.cls && w.mk > 1) || (w.cls === 2 && w.mk > 2)) && (w.x - x) * (w.x - x) + (w.y - y) * (w.y - y) <= r * r) return true;
      return false;
    }
    const r2 = r * r, dd = this.has(p, 'sonar'), subs = this.has(p, 'ubsonar');   // with U-Boot-Sonar own submarines listen too
    if (!dd && !subs) return false;
    for (const w of p.units) if (w.type === UT.WARSHIP && ((dd && !w.cls) || (subs && w.cls === 2)) && (w.x - x) * (w.x - x) + (w.y - y) * (w.y - y) <= r2) return true;
    return false;
  };
  Game.prototype.subSeen = function (v, p) {
    if (!this.lang || v.cls !== 2 || !p || p === v.owner || this.friendly(p, v.owner) || v.shown > this.ticks) return true;
    return this.sonarNear(p, v.x, v.y, G.LANG.sonarR * this.S * this.reach * ((this.eco ? this.can(v, 'ub2') : this.has(v.owner, 'ub2')) ? G.LANG.subQuiet : 1));
  };
  Game.prototype.mineSeen = function (v, p) {
    return !p || p === v.owner || this.friendly(p, v.owner) || this.sonarNear(p, v.x, v.y, G.LANG.mineClear * this.S);
  };
  // Why p cannot lay a mine at tile ('' if it can): open water, an own port on it in reach.
  Game.prototype.mineWhy = function (p, tile, res) {
    const map = this.map, W = this.W, L = G.LANG;
    res.cost = p.type === PT.HUMAN && this.opts.infiniteGold ? 0 : this.px(L.mineCost);
    if (p.type === PT.HUMAN && !this.has(p, 'mine')) return 'Braucht Forschung: Seeminen';
    if (map.land[tile]) return 'Tippe dafür auf Wasser';
    if ((p.cnt[UT.MINE] | 0) >= L.mineMax) return 'Höchstens ' + L.mineMax + ' Seeminen';
    const x = tile % W, y = (tile / W) | 0, r = L.mineR * this.S * this.reach;
    for (const u of p.units) if (u.type === UT.PORT && u.built && map.wcomp[u.water] === map.wcomp[tile] && (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) <= r * r) return '';
    return 'Kein eigener Hafen in der Nähe';
  };
  // A mine looks every 3 ticks: an enemy ship on top of it sets it off; an enemy destroyer with
  // sonar close by clears it.
  Game.prototype.tickMine = function (u) {
    if ((this.ticks + u.id) % 3) return;
    const L = G.LANG, p = u.owner, hit = Math.max(2, L.mineHit * this.S), clr = L.mineClear * this.S, h = this.human;
    for (const v of this.seaNear(u.x, u.y, Math.max(hit, clr))) {
      if (!v.active || !this.hostile(v.owner, p)) continue;   // a mine goes off only under an enemy at war
      const d2 = (v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y);
      if (v.type === UT.WARSHIP && !v.cls && d2 <= clr * clr && (this.eco ? this.can(v, 'sonar') : this.has(v.owner, 'sonar'))) {
        this.removeUnit(u);
        if (v.owner === h) this.say('Seemine von ' + p.name + ' geräumt', 'good');
        return;
      }
      if (d2 > hit * hit) continue;
      this.fx.push({ k: 'shipboom', x: v.x, y: v.y, a: v.ang || 0 });
      if (v.type === UT.WARSHIP) { v.hp -= L.mineDmg; if (v.hp <= 0) this.removeUnit(v); }
      else this.removeUnit(v);
      if (v.owner === h) this.say('Dein Schiff ist auf eine Seemine von ' + p.name + ' gelaufen', 'bad');
      else if (p === h) this.say('Schiff von ' + v.owner.name + ' auf deine Seemine gelaufen', 'good');
      this.removeUnit(u);
      return;
    }
  };
  // Research Flugabwehr an Bord: a destroyer shoots a bomber or cruise missile in its gun range.
  // The defence ship (class 4) does the same further out and also takes short-range missiles and recon planes.
  Game.prototype.shipFlak = function (u) {
    const big = u.cls === 4;
    if (!this.nukes.length || (this.ticks + u.id) % (big ? G.LANG.flakEvery : 10) || (!big && !this.has(u.owner, 'mar4') && !this.eco)) return;
    const r = (big ? G.LANG.flakR : G.SHIP_CLASS[0].range) * this.S * this.reach, r2 = r * r;
    for (const n of this.nukes) {
      if (!n.active || n.sam || (n.type !== UT.CRUISE && !G.lowFly(n.type) && !(this.eco && n.type === UT.BOMBER && this.can(u, 'mar4')) && !(big && (n.type === UT.SRBM || n.type === UT.RECON)))) continue;
      if (n.owner === u.owner || (G.isPlane(n.type) ? !this.hostile(n.owner, u.owner) : this.friendly(n.owner, u.owner))) continue;   // planes only at war
      if ((n.x - u.x) * (n.x - u.x) + (n.y - u.y) * (n.y - u.y) > r2) continue;
      this.fx.push({ k: 'pop', id: n.id, t: n.type, x: n.x, y: n.y, air: 0 });
      this.fx.push({ k: 'tracer', x: u.x, y: u.y, tx: n.x, ty: n.y });
      this.removeUnit(n);
      this.shotDown(n, u, u.owner);
      return;
    }
  };

  // ---------- digging in and defence posts ----------
  // A cell that loses nothing digs in: from 0 to 1 within G.LANG.digTicks. Every tile it loses
  // takes G.LANG.digDrop of it again. Fresh land starts at 0.
  Game.prototype.digOf = function (c, p) {
    if (!c || c.dig0 === undefined) return 0;
    return within((this.ticks - c.dig0) / (G.LANG.digTicks * (p && this.has(p, 'tief') ? 0.6 : 1)), 0, 1) * (1 - G.LANG.lateDig * this.langLate());
  };
  // The late game (Paket 9): 0 until lateFrom ticks of play, then up to 1 over lateSpan. It takes
  // the brakes off, so the end can be fought out: occupied land counts in full, no weariness, digging in weaker.
  Game.prototype.langLate = function () {
    const L = G.LANG;
    if (this.eco && !this.langEarly) return within((this.era() * 600 - L.lateFrom) / L.lateSpan, 0, 1);
    return this.phase === 'play' ? within((this.ticks - this.playStart + this.langEarly - L.lateFrom) / L.lateSpan, 0, 1) : 0;
  };
  // How much more an attacker loses on fully dug-in ground of p: 1 + this.
  Game.prototype.digLossOf = function (p) { return G.LANG.digLoss + (this.has(p, 'heer1') ? G.LANG.digLossR : 0) + (this.has(p, 'heer5') ? G.LANG.digLossR : 0); };
  Game.prototype.digLose = function (c) {
    const e = this.digOf(c), L = G.LANG;
    c.dig0 = this.ticks - Math.max(0, e - L.digDrop) * L.digTicks;
  };
  // What a defence post does to a tile it covers: [factor on losses, factor on time].
  Game.prototype.postMag = function (level, p) { return this.lang ? (G.LANG.postLoss[0] + G.LANG.postLoss[1] * level) * (p && this.has(p, 'tief') ? 1.2 : 1) * (p && this.has(p, 'posten') ? 1.3 : 1) : 3 + 2 * level; };
  Game.prototype.postSpd = function (level) { return this.lang ? 1 + G.LANG.postTime * level : 1 + 2 * level; };

})(globalThis.G = globalThis.G || {});
