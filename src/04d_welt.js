(function (G) {
  'use strict';
  // «Rework»: economy and war of the pixel version (26.12.2026, doku/welt.md; from doku/plan-6-wirtschaft.md and the
  // version «Rohstoffe»). On with game.eco = the switch «Rework» in a normal game (a scene asks with `eco: true`).
  // Everything here is behind game.eco: with the switch off nothing of it runs.
  //   areas      map.sites: spots all over the map with a good (oil, steel, electronics, food, luxuries); a factory
  //              inside works on that good and brings more
  //   goods      oil runs ships, planes and tanks; steel and electronics are a share of the price of arms; what is
  //              too much is sold, what is missing is bought on the world market by itself, dearer
  //   contracts  two realms trade one good directly, better for both than the world market
  //   war        costs a share of the income; small attacks melt (home guard); tanks and the air help; a realm
  //              that has lost too much gives up (will)
  //   planes     are bought once and belong to an airfield
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, within = G.within, fmt = G.fmt;
  // Interceptors are taken out as a trial (28.12.2026, Lenno: «vielleicht bringe ich es irgendwann wieder rein»): nothing
  // starts by itself, no fighter meets a fighter; planes are stopped by air defence on land and on ships. To bring them
  // back: G.JAGD = true. In a game it is game.jagd (a scene from before asks with `jagd: true`).
  if (G.JAGD === undefined) G.JAGD = false;
  const W_ = G.WELT = {
    // ---------- economy ----------
    // every level of a city, factory or port: price step x (1 + n / (flat + wide x sqrt(share of the world in %))),
    // n = levels owned of all three. Yields in gold a minute and level
    // All sums are real money (26.12.2026, Lenno: «so hoch wie in Real Life»; sources in doku/welt.md): a jet costs what
    // it costs. unit: how much gold of the old prices (src/03_game.js) one of these is; steep: the ladder bends upwards
    eraLag: 4, unit: 20, big: 25e6, show: 1e5,   // show: so much is «1 Gold» on the screen (G.fmt)
    // gain (29.12.2026, Lenno: «dreimal so viel Geld von überall»): every yield below and the incomes of the era ladder
    // are gain times those of 26.12.; prices stay. warX: the troops in a war cost so many times the gold of before
    gain: 3, warX: 10,
    base: 3e6, step: 4.5e6, steep: 0.25, flat: 4, wide: 6.5, city: 1.8e6, fab: 2.4e6, port: 2.6e6, field: 1.2e6,
    siteMul: 1.1, siteRich: 0.12,     // a factory in an area: x siteMul, + siteRich per star above one
    lux: 1.05,                       // a gold mine: what it makes is money at once
    siteLv: 5,                       // full yield for so many factory levels per star, half beyond
    airGoods: 0.25,                  // what a train brings to an airfield goes on by plane: that much more load
    noRail: 0.5,                     // share of a factory's yield without any station in reach
    partner: 0.3,                    // what the other side gets of a ship's or plane's load
    still: 1800,                     // ticks a captured building brings nothing
    cityTroops: 100000, tileShare: 0.35,   // room for troops: a city level, and the share land still counts
    // ---------- goods ----------
    share: 0.2,                      // so much of the price of a warship is steel (1.1.2027; before 0.35)
    // 1.1.2027 (Lenno, plan 11: «Öl und Stahl gibt es an weniger Orten, auf dem Weltmarkt sind sie viel billiger; Stahl ist das
    // Normale, davon macht man selber etwas»): the usual world price of a good, how much more an area of it yields (few, but
    // large), and the steel every factory without an area makes beside its goods
    level: { oel: 0.5, stahl: 0.5, elek: 1.3 }, yield: { oel: 2.2, stahl: 1.8 }, bigOil: 1.5, ownSteel: 0.15, steelStart: 30e6,
    // Chips (elek, only with the switch «Chips», G.Game.chips; 30.12.2026, Lenno: «eine Kanone soll nicht Millionen von
    // Chips kosten»): few pieces, each worth much. chip: gold value of one; chipUse: a thing that costs x million needs
    // chipUse[0] x x^chipUse[1] of them, at most chipUse[2] of its price; what lies in the store at the start, its room
    chip: 5e6, chipUse: [0.4, 0.6, 0.5], chipStart: 10, chipStore: 200,
    // the world price of each good stays between these (1 = usual): what is rare can become really dear
    range: { oel: [0.5, 5], stahl: [0.6, 2.5], elek: [0.6, 4] },
    buy: 1.25, sell: 0.8, deal: 1,   // world market: buying, selling; a contract, times the price of the good
    store: 40e6, storeMin: 5,     // room: store + so many minutes of what is made or used (the larger one): a big fleet has a big store
    storeInc: 3,                     // a person's store also grows by so many minutes of the income: what a carrier needs must fit in
    dealTicks: 6000,                 // a contract runs ten minutes, then again by itself
    // ---------- running costs (gold value of oil a minute, share of the price) ----------
    // oil a minute (doku/welt.md, «Öl ist Unterhalt»): of the income (what the land itself needs), of the price of a ship
    // under way and in port, of a tank, of a plane that stands; for one flight; what lies in the store at the start
    oilBase: 0.06, oilShip: 0.025, oilSub: 0.3, oilPort: 0.003, oilTank: 0.03, oilAir: 0.025, oilSortie: 2.5e6, oilStart: 15e6,
    // ---------- prices ----------
    // of the first model of each kind; the later ones cost their own price (G.STUFEN.mk)
    ship: [60e6, 160e6, 320e6, 1100e6, 60e6, 160e6], silo: [200e6, 50e6], fieldP: [60e6, 20e6], sam: [60e6, 10e6], abm: [800e6, 150e6], radar: 40e6, post: [2e6, 1e6, 10e6],
    arms: { 13: 2e9, 14: 6e9, 15: 25e9, 17: 30e6, 20: 60e6, 21: 150e6, 22: 24e6 },   // (a missile is a salvo of ten or so)
    cruiseUp: [1, 1.25, 1.5, 2, 2.5],   // a newer cruise missile costs more (2.1.2027: else 60 Mio broke an air defence of 1.2 Bio)
    armsLate: { 13: 1.5e9, 14: 4e9, 15: 12e9 },   // in the last phase (game.late, src/04h_handel.js), as the newer models (G.STUFEN.mkLate)
    plane: { 23: 40e6, 24: 120e6, 25: 15e6, 26: 20e6, 29: 90e6 }, tank: 20e6,   // (a tank is a company of them)
    tanks: false,                     // 30.12.2026 (Blackout): no tanks any more, not to buy, not from factories, not for nations
    berth: 3,                        // warships per port level
    // ---------- air ----------
    slots: 2, cvSlots: [4, 7, 10],     // planes per airfield level, on a carrier by its model (the last one 2 more: G.WEGE)
    airR: 429,   // (30.12.2026, Blackout: all planes reach 30 % further, was 330)
    speed: { 23: 0.38, 24: 0.42, 25: 0.55, 26: 0.56, 29: 0.36 }, up: 30,   // reach, pace, ticks before a fighter is up
    civil: { oel: 300000, stahl: 250000, elek: 50000 },   // value of goods a level of a town uses in 10 s, on the world market only
    climb: 12, scramble: 120, airHit: 0.6, again: 25,   // fighters on alarm: ticks in the air before the first missile, between two starts of a field, chance to hit, ticks to the second missile
    aam: 18, hunt: 0.6,              // fighters: reach of their rockets (tiles x S), share of the airfield's reach they defend
    stealthSam: 0.25, samShots: 4, samReload: 60, samSeen: 0.95, srbmSeen: 0.6, shot: 2.5e6, abmShot: 14e6,
    // ---------- war ----------
    ready: 12e6,                   // a nation goes to war against realms once its economy carries it: income a minute
    // how far an economy is, as minutes of a usual match (measured with test/land.js): instead of the clock, which
    // decides nothing any more (Lenno, 26.12.2026)
    era: [[0, 0], [35e6, 4], [100e6, 8], [230e6, 16], [400e6, 24], [560e6, 32], [720e6, 40], [880e6, 48], [1.03e9, 56], [1.2e9, 66], [1.5e9, 80], [2.2e9, 98]],
    warShare: 0.6, warMin: 200, warBot: 0.5, incomeSecs: 90,
    guard: 8, guardRate: 0.05, guardPrep: 3, guardKeep: 4, guardSolo: 10, guardSlim: 2.5,
    tankPer: 60000, tankLoss: 0.35, tankTime: 0.4, tankDef: 0.35, tankWear: 0.0004, tankLv: 3,
    airLoss: 0.25, airTime: 0.2, rampPart: 0.5,
    willLand: 110, willCity: 40, willCap: 15, willSoft: 0.5, spoil: 0.67, willCalm: 1200, rebuild: 0.0004,
    // ---------- research in gold ----------
    // no level is locked by the clock: who is first pays techLead times the price from the third level on, every realm
    // that has it already takes techLess off it, down to techMin
    techLess: 0.08, techMin: 0.4, techLead: 1.6
  };
  // 29.12.2026 (Lenno): gain times every yield; the troops of a war cost warX times
  // the gold of before (warShare is a share of the income, which is gain times larger already)
  for (const k of ['base', 'city', 'fab', 'port', 'field']) W_[k] *= W_.gain;
  W_.warMin *= W_.warX; W_.warShare *= W_.warX / W_.gain;
  // The goods, in this order everywhere. mat: material for arms
  G.GOODS = ['oel', 'stahl', 'lux', 'elek'];
  G.GOOD = {
    oel: { name: 'Öl', col: '#1d1d22', what: 'Treibstoff für Schiffe, Flugzeuge und Panzer', icon: 'oel' },
    stahl: { name: 'Stahl', col: '#74808c', what: 'Material für Panzer und moderne Fabriken', icon: 'eisen' },
    lux: { name: 'Gold', col: '#e2b33c', what: 'Ist sofort Geld', icon: 'gold' },
    elek: { name: 'Chips', col: '#7a5cd6', what: 'Für Flugzeuge, Raketen und Abwehr', icon: 'chips' }
  };
  // 27.12.2026 (Lenno: «es soll Stahl, Öl, Gold geben, mehr nicht»): three kinds of areas. Technik (elek) comes out of
  // no ground, a factory makes it from steel and gold (src/04e_stufen.js); a factory without an area makes «Güter»
  const STOCK = ['oel', 'stahl', 'elek'];
  // A gold value of good k as it is shown: chips are counted in pieces, everything else by its value
  G.goodN = function (k, v) { return k === 'elek' ? Math.round(v / W_.chip * 10) / 10 : v; };
  G.goodT = function (k, v) { const n = G.goodN(k, v); return k === 'elek' ? (Math.abs(n) < 10 ? n : Math.round(n)).toLocaleString('de-CH') : fmt(Math.round(n)); };
  // is the switch «Chips» on? (opts.mat of the start page; a game made without it, a test or a scene, has them)
  Game.prototype.chips = function () { return !!this.eco && !(this.opts && this.opts.mat === false); };
  // which good a raw material of the countries' table (src/03c_res.js) stands for
  const RAW_GOOD = {
    oel: 'oel', gas: 'lux', kohle: 'stahl', eisen: 'stahl', kupfer: 'stahl', gold: 'lux', edel: 'lux', lith: 'lux', selt: 'lux', uran: 'lux'
  };
  const MADE = { oel: 'oel', stahl: 'eisen', lux: 'gold' }, REST = ['eisen', 'gold', 'eisen', 'eisen', 'gold'];
  // the area a raw material of the table becomes: what lies in no ground here (corn, fish, wood …) one of the three
  // (31.12.2026: few places with oil, but large ones: gas only brings money, and a country has at most one area of oil, two if it is
  // huge)
  const areaOf = function (raw, h) { return RAW_GOOD[raw] ? MADE[RAW_GOOD[raw]] : REST[h % REST.length]; };
  const GEN = ['oel', 'eisen', 'gold', '', 'gold', 'eisen', 'gold', '', 'eisen', 'gold'];   // on maps without countries (31.12.2026: oil is rare, one in ten)
  // ---------- the areas ----------
  const hash = function (i) { let h = Math.imul((i + 0x9E3779B9) | 0, 0x85EBCA6B); h ^= h >>> 15; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 13; return h >>> 0; };
  const siteR = function (map, rich) { return Math.round((26 + 10 * rich) * map.S); };
  const put = function (map, t, raw, land, rich, fix) {
    const L = map.sites; raw = areaOf(raw, hash(t));
    if ((raw === 'oel' || raw === 'eisen') && rich < 3 && !fix) rich = 3;
    return L[L.push({ id: L.length, t: t, x: t % map.W, y: (t / map.W) | 0, raw: raw, good: RAW_GOOD[raw], rich: rich, r: siteR(map, rich), land: land }) - 1];
  };
  // the areas of a scene: [x, y, raw, stars] each (src/03e_neu.js, def.sites)
  G.fakeSites = function (map, list) { map.sites = []; for (const e of list || []) put(map, e[1] * map.W + e[0], e[2], '', e[3] || 2, true); };
  const crowd = function (map, x, y, good) {   // how near the next area is, 1: as near as allowed (the same good keeps further off)
    let m = 1e9;
    for (const s of map.sites) { const d = Math.hypot(s.x - x, s.y - y) / ((s.good === good ? (good === 'oel' ? 220 : 150) : 80) * map.S); if (d < m) m = d; }
    return m;
  };
  // On the Earth: every country gets its raw materials (one to eight areas by size), def and cells as in
  // attachCountries. On every other map a loose net of areas in turn. The same on every device: hashes and whole numbers.
  G.OILFIELDS = [['Persischer Golf', 48.5, 29.2, 5], ['Arabische Wüste', 49.5, 24.5, 5], ['Westsibirien', 73, 61.5, 5], ['Texas', -99.5, 31.5, 5], ['Alberta', -113, 56.5, 4], ['Venezuela', -65, 8.8, 5],
    ['Nordsee', 6.2, 60.2, 4], ['Libysche Wüste', 20, 29, 4], ['Nigerdelta', 6.5, 5.6, 4], ['Kaspisches Meer', 53.5, 46.5, 4], ['Mandschurei', 125, 46.5, 4], ['Brasilien', -41.5, -20.5, 4], ['Sumatra', 101.8, 0.2, 3]];
  G.attachSites = function (map, def, cells) {
    if (G.attachStraits && !map.straits) G.attachStraits(map);
    const W = map.W, H = map.H, land = map.land;
    map.sites = [];
    const spot = function (list, raw, name, rich, must) {
      let best = -1, bs = -1;
      for (const t of list) { const s = crowd(map, t % W, (t / W) | 0, RAW_GOOD[raw]); if (s > bs) { bs = s; best = t; } }
      if (best >= 0 && (bs >= 1 || (must && bs >= 0.35))) { put(map, best, raw, name, rich); return true; }
      return false;
    };
    const ok = function (t) { return land[t] && !map.shore[t] && !(map.feat && map.feat[t]) && map.mag[t] < 20 && !(map.isle && map.isle.has(t)); };
    if (def && G.COUNTRY_GOODS) {
      const n = def.list.length, SL = 40, cw = def.w, ch = def.h, sh = cw * 2 > W + 2 ? 0 : 1;
      const area = new Int32Array(n + 1), best = new Float64Array((n + 1) * SL).fill(-1), at = new Int32Array((n + 1) * SL).fill(-1);
      for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
        const c = cells[cy * cw + cx]; if (!c || c > n) continue;
        area[c]++;
        const x = cx << sh, y = cy << sh; if (x >= W || y >= H) continue;
        const t = y * W + x; if (!ok(t)) continue;
        const h = hash(cy * cw + cx), k = c * SL + h % SL;
        if (h > best[k]) { best[k] = h; at[k] = t; }
      }
      let all = 0; for (let c = 1; c <= n; c++) all += area[c];
      // oil (2.1.2027, Lenno: «wenige grosse Felder statt viele kleine»): the large fields of the real world, whoever owns them
      if (map.lat && G.earthTile) for (const e of G.OILFIELDS) {
        const t0 = G.earthTile(map, e[1], e[2]); let t = -1, bd = Infinity; const x0 = t0 % W, y0 = (t0 / W) | 0, R = Math.round(40 * map.S);
        for (let y = Math.max(0, y0 - R); y <= Math.min(H - 1, y0 + R); y++) for (let x = Math.max(0, x0 - R); x <= Math.min(W - 1, x0 + R); x++) { const q = (x - x0) * (x - x0) + (y - y0) * (y - y0); if (q < bd && ok(y * W + x)) { bd = q; t = y * W + x; } }
        if (t >= 0) { const s = put(map, t, 'oel', '', e[3], true); s.n = e[0]; s.big = 1; }
      }
      const order = []; for (let c = 1; c <= n; c++) if (area[c]) order.push(c);
      order.sort(function (a, b) { return area[b] - area[a] || a - b; });
      for (const c of order) {
        const e = def.list[c - 1], raws = G.COUNTRY_GOODS(e[0], e[1]), list = [];
        for (let j = 0; j < SL; j++) if (at[c * SL + j] >= 0) list.push(at[c * SL + j]);
        const share = area[c] / all, num = within(Math.round(Math.sqrt(share * 900)), 1, 9);
        // few places (1.1.2027): one area of oil, one of steel, two in a huge country; small countries often have no steel
        let wells = map.lat ? 0 : share > 0.03 ? 2 : 1, mines = share > 0.03 ? 2 : share > 0.015 || hash(c * 7) % 5 < 2 ? 1 : 0;
        for (let i = 0; i < num; i++) {
          let raw = areaOf(i < raws.length ? raws[i] : i % 3 === 2 ? REST[(c + i) % REST.length] : raws[i % raws.length], hash(c * 13 + i));
          if (raw === 'eisen') { if (mines-- <= 0) raw = ''; } else if (raw === 'oel') { if (wells-- <= 0) raw = i % 2 ? 'gold' : ''; }
          if (raw) spot(list, raw, e[1], 1 + (hash(c * 31 + i) % 5 === 0 ? 2 : hash(c * 17 + i) % 2), i < raws.length);
        }
      }
      return;
    }
    const step = Math.max(24, Math.round(70 * map.S)), first = hash(W * 7 + H) % GEN.length;
    let k = 0;
    for (let y = step >> 1; y < H; y += step) for (let x = step >> 1; x < W; x += step) {
      const list = [];
      for (let j = 0; j < 12; j++) {
        const h = hash((y * W + x) * 13 + j), t = Math.min(H - 1, y + (h >>> 8) % step - (step >> 1)) * W + Math.min(W - 1, x + (h >>> 18) % step - (step >> 1));
        if (t >= 0 && ok(t)) list.push(t);
      }
      const raw = GEN[(first + k) % GEN.length];
      if (list.length > 4 && !raw) k++; else if (list.length > 4 && spot(list, raw, '', 1 + hash(k + 5) % 3, false)) k++;
    }
  };
  // The area a tile lies in (the nearest middle), or null.
  G.siteAt = function (map, x, y) {
    let best = null, bd = 1;
    if (map.sites) for (const s of map.sites) { const d = ((s.x - x) * (s.x - x) + (s.y - y) * (s.y - y)) / (s.r * s.r); if (d < bd) { bd = d; best = s; } }
    return best;
  };

  // ---------- start ----------
  Game.prototype.ecoInit = function () {
    if (!this.map.sites) G.attachSites(this.map, null, null);
    if (G.fakeStraits && !this.map.straits) G.fakeStraits(this.map, null);
    this.mkP = { oel: W_.level.oel, stahl: W_.level.stahl, elek: W_.level.elek };   // world prices (usual: W_.level)
    this.mkD = { oel: 0, stahl: 0, elek: 0 }; this.mkS = { oel: 0, stahl: 0, elek: 0 };
    this.mkH = { oel: [], stahl: [], elek: [] };    // price every 20 s, for the curve
    this.deals = []; this.dealN = 0; this.siteLv = [];
  };
  const bag = function (p) { return p.st || (p.st = { oel: W_.oilStart, stahl: W_.steelStart, elek: W_.chipStart * W_.chip }); };
  const flow = function (p) { return p.fl || (p.fl = { oel: 0, stahl: 0, elek: 0, uoel: 0, ustahl: 0, uelek: 0 }); };   // gold value a minute: made, and used (u)
  // Income by where it comes from: k in city, fab, site, sea, air, sale, deal, base, loot; costs: war, buy, oil. A minute's mean.
  Game.prototype.earn = function (p, k, n) {
    p.gold += n;
    const f = p.fin || (p.fin = {}); f[k] = (f[k] || 0) + n;
    if (n > 0 && k !== 'loot') p.earnN = (p.earnN || 0) + n;
  };
  Game.prototype.spend = function (p, k, n) { p.gold -= n; const f = p.fin || (p.fin = {}); f[k] = (f[k] || 0) - n; };   // (costs below nought in p.fin, as build and arms)
  // ---------- prices ----------
  // The next level of the economy (city, factory and port share one ladder), i more already planned
  G.eraOf = function (inc) {
    const l = W_.era; let k = 1; while (k < l.length - 1 && inc > l[k][0]) k++;
    return Math.min(l[k][1], l[k - 1][1] + (l[k][1] - l[k - 1][1]) * Math.max(0, inc - l[k - 1][0]) / (l[k][0] - l[k - 1][0]));
  };
  // how far the world is: from the income of the realm in the middle, looked at every 10 s; it never goes back (30.12.2026;
  // before, the mean, which two or three very rich realms pulled far ahead)
  Game.prototype.era = function () { return this.eraN || 0; };
  Game.prototype.eraTick = function () { const l = []; for (const p of this.players) if (p && p.alive && p.type !== PT.BOT) l.push((p.income || 0) * 60); if (l.length) { l.sort(function (a, b) { return a - b; }); this.eraN = Math.max(this.eraN || 0, G.eraOf(l[(l.length - 1) >> 1]), this.lv ? 0 : (this.ticks - (this.playStart || 0)) / 600 - W_.eraLag); } };   // (2.1.2027: at most eraLag minutes behind the clock, so a world worn down by war comes to an end too)
  Game.prototype.ecoLevel = function (p, i) {
    const n = p.cnt[UT.CITY] + p.cnt[UT.FACTORY] + p.cnt[UT.PORT] + (i || 0), L = 100 * p.tiles / Math.max(1, this.map.landTiles) * Math.min(1, this.map.landTiles / 2e6);
    const x = n / (W_.flat + W_.wide * Math.sqrt(L));
    return Math.round(W_.step * (1 + x + W_.steep * x * x) / 1e5) * 1e5;
  };
  // What a building, weapon or ship costs before material; have: how many levels one counts as owning
  Game.prototype.ecoBase = function (p, type, cls, i) {
    i = i || 0;
    const lad = function (e, n) { return e[0] + e[1] * (n + i); };
    switch (type) {
      case UT.CITY: case UT.PORT: case UT.FACTORY: return this.ecoLevel(p, i);
      case UT.DEFENSE: return Math.min(W_.post[2], W_.post[0] + W_.post[1] * (p.cnt[type] + i));
      case UT.SILO: return cls ? lad(W_.fieldP, this.classLv(p, type, 1)) : lad(W_.silo, p.cnt[type] - this.classLv(p, type, 1));
      case UT.SAM: return cls === 2 ? W_.radar : cls ? lad(W_.abm, this.classLv(p, type, 1)) : lad(W_.sam, p.cnt[type] - this.classLv(p, type, 1) - this.classLv(p, type, 2));
      case UT.WARSHIP: { const c = cls === 4 ? 0 : cls || 0; return W_.ship[c] * (this.has(p, 'werft') ? 0.85 : 1) * G.mkCost(this.bestMk(p, type, c), type, c, this.late()) * (cls === 4 ? G.WAFFEN.aaShip : c === 2 ? G.subPrice(this.subArms(p)) : 1); }
      case UT.MINE: return this.px(G.LANG.mineCost);
    }
    if (G.isPlane(type)) return W_.plane[type] * G.mkCost(this.buyMk(p, type), type, 0, this.late());
    return ((this.late() && W_.armsLate[type]) || W_.arms[type] || 0) * (type === UT.CRUISE ? W_.cruiseUp[within(this.lineLv(p, 'cruise') - 1, 0, 4)] : 1);
  };
  // the material a thing is made of ('' none)
  G.matOf = function (type, cls) {
    if (type === 'tank' || type === UT.WARSHIP) return 'stahl';   // (1.1.2027: ships are made of steel again)
    if (type === UT.SAM || type === UT.SILO || G.isPlane(type) || W_.arms[type]) return 'elek';
    return '';
  };
  // in a game: Technik only with the option «Technik als Material» (opts.mat; 29.12.2026, Lenno: «vorerst raus, ein Modus
  // mit und einer ohne»); the start page leaves it off, a game made without the option (a test, a scene) has it
  Game.prototype.matOf = function (type, cls) { const m = G.matOf(type, cls); return m === 'elek' && !this.chips() ? '' : m; };
  // How much of a price is material, at its usual value; and what p needs of it (chips in whole pieces)
  const pieces = function (base) { return base < 1e6 ? 0 : Math.max(1, Math.round(Math.min(W_.chipUse[0] * Math.pow(Math.max(0, base) / 1e6, W_.chipUse[1]), W_.chipUse[2] * base / W_.chip))); };
  Game.prototype.matPart = function (base, mat) { return mat === 'elek' ? Math.min(base, pieces(base) * W_.chip) : base * W_.share; };
  Game.prototype.matNeed = function (p, base, mat) {
    const k = this.has(p, 'indu') ? 0.75 : 1; return mat === 'elek' ? Math.ceil(pieces(base) * k) * W_.chip : base * W_.share * k;
  };
  // Price with material: from the own store it costs nothing more, the rest comes from the world market.
  Game.prototype.ecoPrice = function (p, base, mat, take) {
    if (p.type === PT.HUMAN && this.opts.infiniteGold) return 0;
    if (!mat) return base;
    const need = this.matNeed(p, base, mat), gold = base - this.matPart(base, mat), st = bag(p), own = Math.min(need, st[mat]), rest = need - own;
    if (take) { st[mat] -= own; this.mkD[mat] += this.autoBuys(p) ? need : own; const f = flow(p); f['u' + mat] += need * 0.6; }
    if (!this.autoBuys(p)) return Math.round(gold);   // (a person needs it in the store: matWhy, src/04k_vorrat.js)
    return Math.round(gold + rest * this.mkP[mat] * this.buyAt(p));
  };
  Game.prototype.ecoCost = function (p, type, cls, i) { return this.ecoPrice(p, this.ecoBase(p, type, cls, i), this.matOf(type, cls)); };
  Game.prototype.ecoTake = function (p, type, cls, i) { const m = this.matOf(type, cls); if (m) this.ecoPrice(p, this.ecoBase(p, type, cls, i), m, true); };

  // Bought: the material leaves the store (c: as buildCheck gave it; the gold is taken by build and upgrade)
  Game.prototype.ecoPaid = function (p, type, cls, c) {
    const f = p.fin || (p.fin = {}), k = type === UT.CITY || type === UT.FACTORY || type === UT.PORT ? 'build' : 'arms';
    f[k] = (f[k] || 0) - c.cost;
    if (!G.isPlane(type)) this.ecoTake(p, type, cls); else if (c.buy) this.ecoTake(p, type);
  };
  // gold a tick by itself: a basic amount and the cities
  Game.prototype.baseRate = function (p) { return p.type === PT.BOT ? 50 * W_.unit : W_.base / 600; };
  Game.prototype.ecoRate = function (p) { return this.baseRate(p) + (p.type === PT.BOT ? 0 : Math.max(0, p.cityLv - (p.cityIdle | 0) + (p.cityUp || 0)) * W_.city / 600 * this.ecoMul(p) * (this.dry(p) ? G.OEL.dry : 1)); };
  // room for troops: land counts little, cities and food a lot
  Game.prototype.ecoMax = function (p, tiles, lv) {
    const L = G.LANG, more = this.roomMul(p);
    return (2 * (Math.pow(tiles, L.tileExp) * L.tileK * W_.tileShare + L.troopBase) + lv * W_.cityTroops * more) * (1 + Math.min(p.techN | 0, L.techTroopsMax) * L.techTroops);
  };
  // berths left for warships (ships laid up in port count too)
  Game.prototype.berths = function (p) {
    let n = p.cnt[UT.PORT] * W_.berth - p.cnt[UT.WARSHIP];
    for (const u of p.units) if (u.type === UT.PORT && u.store) for (const k in u.store) n -= u.store[k] | 0;
    return n;
  };
  // the good a factory makes ('': just wares), and what a ship from a port or a plane from an airfield carries, for the picture
  Game.prototype.goodOf = function (u) { const k = this.prodOf(u); return k === 'raw' ? this.map.sites[u.site].good : k === 'ware' ? '' : k; };
  Game.prototype.cargoGood = function (p, u) {
    const l = [];
    for (const v of p.units) if (v.type === UT.FACTORY && (v.site >= 0 || v.prod)) { const g = this.goodOf(v); if (g && g !== 'panzer' && l.indexOf(g) < 0) l.push(g); }
    l.push('');
    return l[(((this.ticks / 100) | 0) + u.id) % l.length];
  };

  // troops that still have room at q (sent as a gift)
  Game.prototype.roomFor = function (q) { return Math.max(0, this.maxTroops(q) - q.troops); };
  // ---------- once a second ----------
  Game.prototype.ecoTick = function () {
    const T = this.ticks, ps = this.players;
    if (T % 10 === 6) this.ecoSecond();
    if (T % 100 === 56) this.ecoMarket();
    if (T % 10 === 1) for (const at of this.attacks) if (at.active && at.tid) this.ecoFront(at);
    if (T % 10 === 9) for (let i = 1; i < ps.length; i++) if (ps[i].alive && ps[i].type !== PT.BOT) this.ecoWill(ps[i]);
  };
  Game.prototype.ecoSecond = function () {
    const T = this.ticks, ps = this.players, per = 1 / 60, lvs = this.siteLv;
    for (let i = 0; i < this.map.sites.length; i++) lvs[i] = 0;
    for (const p of ps) if (p && p.alive) { p.cityIdle = 0; p.cityUp = 0; p.nB = 0; const f = flow(p); for (const k of STOCK) { f[k] *= 0.99; f['u' + k] *= 0.99; } }
    for (const u of this.structAt.values()) {
      if (u.type === UT.CITY || u.type === UT.FACTORY || u.type === UT.PORT) u.owner.nB++;
      if (u.type === UT.CITY) { if (u.still > T) u.owner.cityIdle += u.level; else u.owner.cityUp += G.bigLv(u.level) - u.level; }
      if (!u.active || !u.built || u.type === UT.CITY || u.type === UT.SAM || u.type === UT.DEFENSE) continue;
      if (u.type === UT.SILO && u.cls !== 1) continue;
      const p = u.owner, mul = per * (p.type === PT.BOT ? 0.3 : 1) * (this.dry(p) ? G.OEL.dry : 1), big = G.bigLv(u.level);
      if (u.still > T) { u.acc = 0; continue; }
      if (u.type === UT.FACTORY) {
        if (u.site === undefined) { const s = G.siteAt(this.map, u.x, u.y); u.site = s ? s.id : -1; }
        let v = u.level;
        const fm = this.fabMul(p) * this.railMul(p), job = p.type === PT.BOT ? (u.site >= 0 ? 'raw' : 'ware') : this.prodOf(u);
        if (job === 'elek' && (u.lk === undefined || ((T / 10 | 0) + u.id) % 5 === 0)) u.lk = this.chipPlace(u);
        if (job !== 'raw') {
          bag(p);
          v = this.prodMake(p, u, job, fm * (p.type === PT.BOT ? 0.3 : 1), per);
          if (job === 'panzer') continue;
          if (job === 'ware' && p.type !== PT.BOT) this.ecoGoods(p, 'stahl', v * W_.ownSteel);
          u.acc = Math.min((u.acc || 0) + v, v * 300); u.make = this.prodNet(p, job, u.level, u.opt, u.lk);
          if (!this.railAny(u)) { const n = u.acc * W_.noRail; u.acc = 0; this.ecoGoods(p, job === 'ware' ? '' : job, n, u); }
          continue;
        }
        if (u.site >= 0) {
          const s = this.map.sites[u.site], room = Math.max(0, s.rich * W_.siteLv - lvs[u.site]), full = Math.min(v, room);
          lvs[u.site] += v; v = (full + (v - full) / 2) * (W_.siteMul + W_.siteRich * (s.rich - 1));
        }
        v *= big / u.level * W_.fab * mul * fm * this.siteMul(p) * (u.site >= 0 ? this.goodMul(p, this.map.sites[u.site].good) : 1);
        u.make = v * 60;                                    // gold value a minute, shown on the page
        if (u.site >= 0) v *= (W_.yield[this.map.sites[u.site].good] || 1) * (this.map.sites[u.site].big ? W_.bigOil : 1);   // (cheap on the market, so an area gives more of it)
        u.acc = Math.min((u.acc || 0) + v, v * 300);
        if (!this.railAny(u)) { const n = u.acc * W_.noRail; u.acc = 0; this.ecoGoods(p, u.site >= 0 ? this.map.sites[u.site].good : '', n, u); }
      } else if (u.type === UT.PORT) { const v = big * W_.port * mul * this.seaMul(p); u.acc = Math.min((u.acc || 0) + v, v * 900); u.make = v * 60; }
      else { const v = big * W_.field * mul * this.seaMul(p); u.acc = Math.min((u.acc || 0) + v, v * 900); u.make = v * 60; }
    }
    this.ecoDeals();
    for (const p of ps) {
      if (!p || !p.alive) continue;
      const base = this.baseRate(p) * 10, rate = this.goldRate(p) * 10, f0 = p.fin || (p.fin = {});
      p.earnN = (p.earnN || 0) + rate; f0.base = (f0.base || 0) + base; f0.city = (f0.city || 0) + rate - base;
      p.income = p.income === undefined ? (p.earnN || 0) : p.income + ((p.earnN || 0) - p.income) / Math.min(W_.incomeSecs, 5 + T / 20);
      p.earnN = 0;
      const f = p.fin, m = p.finM || (p.finM = {});
      if (f) { for (const k in f) { m[k] = (m[k] || 0) + (f[k] * 60 - (m[k] || 0)) * 0.025; f[k] = 0; } }
      if (p.type === PT.BOT) continue;
      // oil: what ships, tanks and planes burn; missing oil is bought, without gold everything crawls
      const burn = this.oilNeed(p).all * per;
      if (burn > 0) this.burnOil(p, burn);
      // what is over the room of the store is sold
      const st = bag(p), fl = flow(p);
      for (const k of STOCK) {
        const cap = this.storeOfGood(p, k);
        if (st[k] > cap) { const n = Math.min(st[k] - cap, Math.max(1000 * W_.unit, (st[k] - cap) * 0.1)); st[k] -= n; this.earn(p, 'sale', n * this.mkP[k] * this.sellAt(p)); }
      }
    }
  };
  Game.prototype.storeOfGood = function (p, k) { const f = flow(p); if (k === 'elek') return (W_.chipStore * W_.chip + f.elek * 3) * (this.has(p, 'lager') ? 2 : 1); return (W_.store + (p.type === PT.HUMAN ? (p.income || 0) * 60 * W_.storeInc : 0) + Math.max(f[k], f['u' + k]) * W_.storeMin) * (this.has(p, 'lager') ? 2 : 1); };
  // burn oil worth n (0: nothing left and no gold for more)
  Game.prototype.burnOil = function (p, n) {
    if (p.type === PT.HUMAN && this.opts.infiniteGold) return true;
    const st = bag(p), own = Math.min(n, st.oel), f = flow(p);
    st.oel -= own; this.mkD.oel += n; f.uoel += n * 0.6;
    let rest = (n - own) * this.mkP.oel * this.buyAt(p);
    if (rest <= 0) return true;
    if (p.gold < rest) { p.oilDry = this.ticks; return false; }
    this.spend(p, 'buy', rest);
    return true;
  };
  Game.prototype.dry = function (p) { return !!this.eco && p.oilDry !== undefined && this.ticks - p.oilDry < 30; };
  // Goods worth n gold have arrived: into the store, or straight into gold
  Game.prototype.ecoGoods = function (p, good, n, from) {
    if (!(n > 0)) return 0;
    if (good === 'elek' && !this.chips()) good = '';
    if (STOCK.indexOf(good) >= 0 && p.type !== PT.BOT) {
      bag(p)[good] += n; flow(p)[good] += n * 0.6; this.mkS[good] += n;
      return 0;
    }
    const g = good === 'lux' ? n * W_.lux : n;
    this.earn(p, good ? 'site' : 'fab', g);
    return g;
  };
  // ---------- the world market: a price rises when more is used than made ----------
  Game.prototype.ecoMarket = function () {
    // what the towns of the world use themselves, whoever owns them: keeps every good worth something
    let towns = 0, all = 0, n = 0; for (const p of this.players) if (p && p.alive) { towns += p.cityLv || 0; if (p.type !== PT.BOT) { all += this.fabMul(p); n++; } }
    all = n ? all / n : 1;   // (richer factories make more, the towns use more)
    for (const k of STOCK) {
      if (k === 'elek' && !this.chips()) continue;
      this.mkD[k] += towns * W_.civil[k] * (k === 'elek' ? Math.sqrt(all) : all);
      const goal = within(Math.sqrt((this.mkD[k] + 5e5 * W_.unit) / (this.mkS[k] + 5e5 * W_.unit)) * (this.mkE && this.mkE.k === k ? this.mkE.f : 1), W_.range[k][0], W_.range[k][1]) * W_.level[k];
      this.mkP[k] = Math.round((this.mkP[k] + (goal - this.mkP[k]) * 0.08) * 1000) / 1000;
      this.mkD[k] *= 0.9; this.mkS[k] *= 0.9;
      if (this.ticks % 200 === 56) { const h = this.mkH[k]; h.push(this.mkP[k]); if (h.length > 90) h.shift(); }
    }
  };
  // Buying (r > 0) or selling (r < 0) at once on the world market: this share of the store's room; of chips so many pieces
  Game.prototype.tradeNow = function (p, k, r) {
    if (k === 'elek' && this.chips()) r = within(r * W_.chip / this.storeOfGood(p, k), -1, 1);
    if (STOCK.indexOf(k) < 0 || (k === 'elek' && !this.chips()) || !(Math.abs(r) <= 1) || !r) return 'Nicht möglich';
    const st = bag(p), cap = this.storeOfGood(p, k); let n = Math.min(Math.abs(r) * cap, r > 0 ? cap - st[k] : st[k]);
    if (!(n > 1)) return r > 0 ? 'Dein Lager ist voll' : 'Dein Lager ist leer';
    const price = this.mkP[k] * (r > 0 ? this.buyAt(p) : this.sellAt(p));
    if (r > 0) {
      if (!(p.type === PT.HUMAN && this.opts.infiniteGold)) { n = Math.min(n, Math.max(0, p.gold) / price); if (!(n > 1)) return 'Zu wenig Gold'; this.spend(p, 'buy', n * price); }
      st[k] += n; this.mkD[k] += n;
    } else { st[k] -= n; this.mkS[k] += n; this.earn(p, 'sale', n * price); }
    return '';
  };
  // ---------- contracts ----------
  // {id, a: seller, b: buyer, good, until, sum, px}: the seller's store fills the buyer's.
  // 30.12.2026 (Lenno: «man kann selbst keine Anfragen stellen»): a person asks whomever they like (askDeal). Only what
  // cannot work at all stops them (dealHard: a war, no way there …); whether the other side wants to is its answer a few
  // seconds later (dealMind), with the reason if it is no. p.asks: { id, q, good, sell, more, at, ans (0 open, 1 yes,
  // 2 no), why }. Whoever offers more (d.px) is refused less
  Game.prototype.dealMax = function (p) { return p.type === PT.HUMAN ? 8 : 6; };
  Game.prototype.dealHard = function (p, q, good, sell) {
    if (!this.eco || !q || !q.alive || q === p || q.type === PT.BOT || STOCK.indexOf(good) < 0 || (good === 'elek' && !this.chips())) return 'Nicht möglich';
    if (this.atWar(p, q)) return 'Ihr seid im Krieg';
    if (p.embargo.has(q.id)) return 'Du hast den Handel gestoppt';
    if (!this.canTrade(p, q)) return q.name + ' handelt nicht mit dir';
    const a = sell ? p : q, b = sell ? q : p; let n = 0, m = 0;
    for (const d of this.deals) { if (d.a === a.id && d.b === b.id && d.good === good) return 'Läuft schon'; if (d.a === p.id || d.b === p.id) n++; if (d.a === q.id || d.b === q.id) m++; }
    if (n >= this.dealMax(p)) return 'Du hast schon ' + n + ' Verträge';
    if (m >= this.dealMax(q)) return q.name + ' hat schon zu viele Verträge';
    if (sell && this.noneOf(p, good)) return 'Du hast kein ' + G.GOOD[good].name.replace('Chips', 'Chip') + ' zum Liefern';
    return '';
  };
  // nothing made and next to nothing in the store
  Game.prototype.noneOf = function (p, good) { return flow(p)[good] < 2500 * W_.unit && bag(p)[good] < (good === 'elek' ? 3 * W_.chip : 25000 * W_.unit); };
  // What nation q thinks of it: '' it agrees, or why not
  Game.prototype.dealMind = function (p, q, good, sell, more) {
    const f = flow(q), name = G.GOOD[good].name, st = bag(q)[good];
    if (!sell && this.noneOf(q, good)) return q.name + (good === 'elek' ? ' hat keine Chips' : ' hat kein ' + name);
    if (q.type !== PT.NATION) return '';
    if (this.relation(q, p) < (more ? -45 : -20)) return q.name + ' traut dir nicht: ein Geschenk hilft';
    if (sell && (st > this.storeOfGood(q, good) * 0.85 || (!more && f[good] > f['u' + good] * 1.5 + 2500 * W_.unit))) return q.name + ' hat selbst genug';
    if (!sell && f[good] < f['u' + good] * (more ? 0.3 : 0.8) && st < this.storeOfGood(q, good) * (more ? 0.12 : 0.3)) return q.name + ' braucht es selbst';
    return '';
  };
  Game.prototype.dealWhy = function (p, q, good, sell) { return this.dealHard(p, q, good, sell) || this.dealMind(p, q, good, sell); };
  // p asks q: it answers a few seconds later (askTick), a person when they click
  Game.prototype.askDeal = function (p, q, good, sell, more) {
    const why = this.dealHard(p, q, good, sell); if (why) return why;
    const l = p.asks || (p.asks = []);
    if (l.some(function (e) { return !e.ans && e.q === q.id && e.good === good && e.sell === (sell ? 1 : 0); })) return q.name + ' überlegt noch';
    if (l.length > 7) { const i = l.findIndex(function (e) { return e.ans; }); if (i < 0) return 'Warte erst die offenen Anfragen ab'; l.splice(i, 1); }
    const e = { id: ++this.dealN, q: q.id, good: good, sell: sell ? 1 : 0, more: more ? 1 : 0, at: this.ticks, ans: 0, why: '' };
    for (let i = l.length; i-- > 0;) if (l[i].ans && l[i].q === q.id && l[i].good === good && l[i].sell === e.sell) l.splice(i, 1);
    l.push(e);
    if (q.type === PT.HUMAN) this.putAsk(p, q, good, sell, e.more, e.id);
    return '';
  };
  // a question on the table of person q
  Game.prototype.putAsk = function (p, q, good, sell, more, id) {
    const l = q.dealAsk || (q.dealAsk = []);
    if (!l.some(function (e) { return e.p === p.id && e.good === good && e.sell === (sell ? 1 : 0); })) l.push({ id: id || ++this.dealN, p: p.id, good: good, sell: sell ? 1 : 0, more: more ? 1 : 0, at: this.ticks });
    if (l.length > 4) l.shift();
    if (q === this.human) this.emit({ k: 'deal', id: l[l.length - 1].id, p: p.id, good: good, sell: sell ? 1 : 0 });
  };
  // the answers, once a second; an answered question stays to be read for a minute, one nobody answers is over after two
  Game.prototype.askTick = function () {
    const T = this.ticks, h = this.human;
    for (const p of this.players) {
      if (!p || !p.asks || !p.asks.length) continue;
      for (let i = p.asks.length - 1; i >= 0; i--) {
        const e = p.asks[i], q = this.players[e.q];
        if (e.ans) { if (T - e.at > 600) p.asks.splice(i, 1); continue; }
        let why = '';
        if (!q || !q.alive || !p.alive) why = 'Das Land gibt es nicht mehr';
        else if (q.type === PT.HUMAN) { if (T - e.at < 1200) continue; why = 'Keine Antwort'; }
        else { if (T - e.at < 20 + (e.id * 7) % 20) continue; why = this.dealHard(p, q, e.good, e.sell) || this.dealMind(p, q, e.good, e.sell, e.more); }
        e.ans = why ? 2 : 1; e.why = why; e.at = T;
        if (!why) this.addDeal(e.sell ? p : q, e.sell ? q : p, e.good, 0, e.more ? (e.sell ? 0.8 : 1.25) : 0);
        else if (p === h) this.say('Handel mit ' + (q ? q.name : 'dem Land') + ' abgelehnt: ' + why, 'warn');
      }
    }
  };
  // a nation closes a contract at once with a nation; a person has to agree
  Game.prototype.makeDeal = function (p, q, good, sell) {
    const why = this.dealWhy(p, q, good, sell);
    if (why) return why;
    if (q.type === PT.HUMAN) { this.putAsk(p, q, good, sell); return ''; }
    this.addDeal(sell ? p : q, sell ? q : p, good);
    return '';
  };
  // free: 1 = the seller has to (a demand, src/04h_handel.js): nothing is paid, and after ten minutes it is over
  // px: the price, times the one of the world market (0: the usual one)
  Game.prototype.addDeal = function (a, b, good, free, px) {
    this.deals.push({ id: ++this.dealN, a: a.id, b: b.id, good: good, until: this.ticks + W_.dealTicks, from: this.ticks, sum: 0, rate: 0, free: free ? 1 : 0, px: px || 0 });
    if (free) return;
    this.relate(a, b, 10); this.relate(b, a, 10);
    const h = this.human;
    if (h && (a === h || b === h)) this.say('Vertrag: ' + (a === h ? b : a).name + (a === h ? good === 'elek' ? ' kauft deine ' : ' kauft dein ' : ' liefert dir ') + G.goodName(good), 'good');
  };
  Game.prototype.answerDeal = function (p, id, yes) {
    const l = p.dealAsk || [], i = l.findIndex(function (e) { return e.id === id; });
    if (i < 0) return 'Nicht möglich';
    const e = l[i], q = this.players[e.p]; l.splice(i, 1);
    const mine = q && q.asks ? q.asks.find(function (o) { return o.id === id; }) : null; if (mine) { mine.ans = yes ? 1 : 2; mine.at = this.ticks; mine.why = yes ? '' : p.name + ' will nicht'; }
    if (!yes) { if (q && q === this.human) this.say(p.name + ' lehnt deine Anfrage ab', 'warn'); return ''; }
    if (e.want && q && q.alive) { this.giveIn(q, p, e.good, e.free); return ''; }
    if (!q || !q.alive || this.atWar(p, q) || !this.canTrade(p, q)) return 'Nicht möglich';
    this.addDeal(e.sell ? q : p, e.sell ? p : q, e.good, 0, e.more ? (e.sell ? 0.8 : 1.25) : 0);
    return '';
  };
  Game.prototype.endDeal = function (p, id) {
    const i = this.deals.findIndex(function (d) { return d.id === id && (d.a === p.id || d.b === p.id); });
    if (i < 0) return 'Nicht möglich';
    const d = this.deals[i], q = this.players[d.a === p.id ? d.b : d.a];
    if (d.free && d.a === p.id) this.relate(q, p, -60);   // the beaten realm stops paying
    this.dealDrop(d); this.deals.splice(i, 1); this.relate(q, p, -10);
    return '';
  };
  // what a contract pays, times the price of the world market: long partners a little more
  Game.prototype.dealPay = function (d) { return d.free ? 0 : (d.px || W_.deal) + Math.min(0.15, (this.ticks - d.from) / 60000); };
  Game.prototype.ecoDeals = function () {
    this.askTick();
    const T = this.ticks, h = this.human;
    for (let i = this.deals.length - 1; i >= 0; i--) {
      const d = this.deals[i], a = this.players[d.a], b = this.players[d.b];
      if (!a.alive || !b.alive || this.atWar(a, b) || !this.canTrade(a, b)) {
        this.dealDrop(d); this.deals.splice(i, 1);
        if (h && (a === h || b === h)) this.say('Vertrag mit ' + (a === h ? b : a).name + ' ist geplatzt: kein ' + G.goodName(d.good) + ' mehr', 'warn');
        continue;
      }
      if (T >= d.until) {
        if (d.free) { this.dealDrop(d); this.deals.splice(i, 1); if (h && (a === h || b === h)) this.say((a === h ? 'Du musst ' + b.name : a.name + ' muss dir') + ' nichts mehr liefern', 'info'); continue; }
        d.until = T + W_.dealTicks;
      }
      if (T % 50 === 6 || d.way === undefined) d.way = d.good === 'gold' ? 'bank' : this.dealWay(a, b);
      if (!d.way) { d.rate = 0; continue; }                // no link (the port or the airfield is gone): it waits
      if (d.good === 'gold') { const n = Math.min(Math.max(0, a.gold), (a.income || 0) * G.HANDEL.tribute); this.spend(a, 'deal', n); this.earn(b, 'deal', n, a); d.sum += n; d.rate += (n * 60 - d.rate) * 0.05; continue; }
      const sa = bag(a), sb = bag(b), k = d.good, cb = this.storeOfGood(b, k);
      // as much a second as the seller makes, from what lies in its store; long partners pay a little more
      let n = Math.min(sa[k] * 0.02, Math.max(1000 * W_.unit, flow(a)[k] / 30), (cb - sb[k]) * 0.2) * (G.WAYS[d.way] ? G.WAYS[d.way][2] : 1);
      const price = this.mkP[k] * this.dealPay(d);
      if (n * price > b.gold * 0.1) n = b.gold * 0.1 / price;
      if (!(n > 1)) { d.rate *= 0.95; continue; }
      // By air and by sea it is loaded and really goes over, if a person is in it or at war with one of the two (28.12.2026,
      // Lenno: «der soll auch Öl und so transportieren, ein Flugzeug»; 30.12.2026: ships too, so that a route is worth
      // guarding and worth cutting); it is there and paid when it arrives. Among nations it goes over at once
      if ((d.way === 'luft' || d.way === 'see') && this.dealSeen(a, b)) {
        sa[k] -= n; d.load = (d.load || 0) + n;
        if (d.flyT === undefined) d.flyT = T + 60;   // (the first one waits for a load worth the way)
        if (!(d.flyT > T) && (d.way === 'luft' ? this.dealFly(d, a, b) : this.dealSail(d, a, b))) d.flyT = T + (d.way === 'luft' ? G.HANDEL.airEvery : G.HANDEL.seaEvery);
      } else { sa[k] -= n; sb[k] += n; this.spend(b, 'buy', n * price); this.earn(a, 'deal', n * price, b); }
      d.sum += n; d.rate += (n * 60 - d.rate) * 0.05;
    }
  };

  // ---------- ships, trains and planes carry what has gathered ----------
  // what a way of d tiles (OpenFront's) makes of a load: far trade pays more
  G.farMul = function (d) { return within(0.55 + d / 650, 0.55, 2.4); };
  Game.prototype.ecoLoad = function (u, far) { const n = u.acc || 0; u.acc = 0; return Math.floor(n * far); };
  // a building's gold a minute, as the page shows it before it is built and for every level
  Game.prototype.ecoGuess = function (p, type, cls, tile, lv, u) {
    const x = tile % this.W, y = (tile / this.W) | 0, m = this.ecoMul(p);
    if (type === UT.CITY) return W_.city * G.bigLv(lv) * m / 60;
    if (type === UT.FACTORY) {
      const job = u ? this.prodOf(u) : 'raw', s = job === 'raw' ? G.siteAt(this.map, x, y) : null, m = this.fabMul(p) * this.railMul(p) * (s ? this.siteMul(p) * this.goodMul(p, s.good) : 1), rail = u ? this.railTargets(u).length : this.railGuess(p, type, tile).stations;
      if (job !== 'raw') return this.prodNet(p, job, lv, u.opt, u.lk) * (rail ? 1 : W_.noRail) / 60;
      let v = lv;
      if (s) { const room = Math.max(0, s.rich * W_.siteLv - ((this.siteLv[s.id] | 0) - (u ? u.level : 0))), full = Math.min(lv, room); v = (full + (lv - full) / 2) * (W_.siteMul + W_.siteRich * (s.rich - 1)); if (s.good === 'lux') v *= W_.lux; }
      return v * G.bigLv(lv) / lv * W_.fab * m * (rail ? 1 : W_.noRail) / 60;
    }
    if (type === UT.PORT || (type === UT.SILO && cls === 1)) {
      const port = type === UT.PORT, reach = (port ? (this.hafen ? this.portRange(lv, this.shipTop(lv)) : 1e9) : G.LANG.cargoR) * this.S * (this.reach || 1), wc = this.map.wcomp, comp = port && u ? wc[u.water] : -1;
      let n = 0, sum = 0;
      for (const v of this.structAt.values()) {
        if (!v.built || v.owner === p || !v.owner.alive || (port ? v.type !== UT.PORT : !(v.type === UT.CITY || (v.type === UT.SILO && v.cls === 1))) || (comp >= 0 && wc[v.water] !== comp) || !this.canTrade(p, v.owner)) continue;
        const d = Math.hypot(v.x - x, v.y - y);
        if (d > reach || (!port && d < 20 * this.S)) continue;
        sum += G.farMul((Math.abs(v.x - x) + Math.abs(v.y - y)) / this.S); n++;
      }
      return n ? G.bigLv(lv) * (port ? W_.port : W_.field) * this.seaMul(p) * sum / n / 60 : 0;
    }
    return 0;
  };
  // A captured building: two thirds of its levels are gone, and it stands still for a while
  Game.prototype.ecoSpoil = function (u, np) {
    const lose = Math.floor(u.level * W_.spoil);
    if (lose) { u.level -= lose; np.cnt[u.type] -= lose; if (u.type === UT.CITY) np.cityLv -= lose; if (u.ready) { if (u.type === UT.SAM) this.samSlots(u); else u.ready.length = Math.min(u.ready.length, u.level); } }
    u.still = this.ticks + W_.still; u.acc = 0;
    u.mix = undefined; if (u.air) u.air = { 23: 0, 24: 0, 25: 0, 26: 0, 29: 0 };   // the planes on it are lost
    u.airOut = 0;
  };

  // ---------- war: what it costs, small attacks, tanks and planes, giving up ----------
  Game.prototype.ecoWarCost = function (troops, t, a) {
    const c = Math.max(troops * W_.warMin / 1000, W_.warShare * (a.income || 0) * troops / this.maxTroops(a));
    return t.type === PT.BOT ? c * W_.warBot : c;
  };
  // The share of its troops the attack `at` on t loses a tick because t is so much stronger than all attacks on it
  // together; 0 for a serious attack. It counts as large as it was sent until it is down to a guardKeep-th.
  Game.prototype.guardOf = function (at, t) {
    if (!this.eco) return 0;
    let all = 0, one = 0;
    for (const o of t.inc) if (o.active) { const n = Math.max(o.troops + (o.want > 0 ? o.want : 0), Math.min(o.sum || 0, W_.guardKeep * o.troops)); all += n; if (o === at) one = n; }
    // (a wedge, a sector or a landing stands on a narrow piece: it holds out against 2.5 times as many, 27.12.2026)
    const slim = at.goal >= 0 || at.spot >= 0 || at.piece || at.land !== undefined ? W_.guardSlim : 1;
    return this.guardRate(t.troops, all, one, slim, at.prep || 0);
  };
  // The share an attack loses a tick to the home guard: T troops at home, all: everyone who attacks, one: this attack
  Game.prototype.guardRate = function (T, all, one, slim, prep) {
    const over = Math.max(T / Math.max(1, all) - W_.guard * slim, T / Math.max(1, one) - W_.guardSolo * slim) - W_.guardPrep * prep;
    return over > 0 ? Math.min(0.2, W_.guardRate * over / 10) : 0;
  };
  // Every tick of an attack on a realm; true: it is over
  Game.prototype.homeGuard = function (at, a, t) {
    const k = this.guardOf(at, t), T = this.ticks, h = this.human;
    if (!k) {
      if (t === h && !at.told) { at.told = 1; if (T - (a.warnAt || -999) > 300) { a.warnAt = T; this.say(a.name + ' greift dich an', 'bad'); this.emit({ k: 'raid', id: a.id }); } }
      return false;
    }
    at.troops *= 1 - k;
    if (at.troops >= 100 || at.want > 0) return false;
    if (a === h) this.say('Dein Angriff auf ' + t.name + ' war viel zu klein, die Heimatabwehr hat ihn aufgerieben', 'warn');
    this.endAttack(at, false);
    return true;
  };
  // Once a second for every attack on a realm: how many tanks go along (each for tankPer troops, 0 to 1) on both
  // sides, who rules the air over it (-1 to 1), and what that makes of its losses and its pace (at.wl, at.wt).
  const middle = function (at, W) { if (at.near >= 0) return at.near; for (const t of at.front) return t; return -1; };
  Game.prototype.fightersNear = function (p, tile) {
    const x = tile % this.W, y = (tile / this.W) | 0; let n = 0;
    for (const u of p.units) if (u.air && u.air[UT.FIGHTER] > 0 && G.isField(u)) { const r = this.jetRange(u); if ((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) <= r * r) n += u.air[UT.FIGHTER] * (1 + 0.25 * (this.fieldMk(u, UT.FIGHTER) - 1)); }
    return n;
  };
  // What tanks, planes, the will to go on and the research make of an attack of a on t with `troops`, near tile m: factors on
  // its losses (wl) and its time (wt); sum: all a has attacking, inc: all that attacks t. The preview asks too (frontGuess)
  Game.prototype.vsOf = function (a, t, troops, m, sum, inc) {
    if (sum === undefined) { sum = inc = troops; for (const o of a.out) if (o.active && o.tid) sum += o.troops; for (const o of t.inc) if (o.active) inc += o.troops; }
    const dryA = this.dry(a), dryT = this.dry(t);
    const ta = dryA ? 0 : (a.tank || 0) * troops / Math.max(1, sum), tt = dryT ? 0 : (t.tank || 0) * troops / Math.max(1, inc);
    const ka = within(ta * W_.tankPer / Math.max(1, troops), 0, 1), kt = within(tt * W_.tankPer / Math.max(1, troops), 0, 1);
    let air = 0;
    if (m >= 0 && (a.cnt[UT.SILO] || t.cnt[UT.SILO] || a.cnt[UT.WARSHIP] || t.cnt[UT.WARSHIP])) { const fa = dryA ? 0 : this.fightersNear(a, m), ft = dryT ? 0 : this.fightersNear(t, m); air = (fa - ft) / (fa + ft + 2); }
    const w = t.will === undefined ? 1 : t.will / 100, pz = 1 + G.STUFEN.tank * (this.tankMk(a) - 1), pt = 1 + G.STUFEN.tank * (this.tankMk(t) - 1);
    return {
      ta: ta, tt: tt, ka: ka, kt: kt, pz: pz, pt: pt, air: air,
      wl: (1 - W_.tankLoss * ka * pz) * (1 + W_.tankDef * kt * pt) * (1 - W_.airLoss * air) * (1 - W_.willSoft + W_.willSoft * w) * this.strike(a, t),
      wt: (dryA ? G.OEL.slow : 1) * (1 - W_.tankTime * ka * pz) * (1 + W_.tankDef * kt * pt) * (1 - W_.airTime * air) * (1 - W_.willSoft + W_.willSoft * w)
    };
  };
  Game.prototype.ecoFront = function (at) {
    const a = at.a, t = this.players[at.tid];
    if (!t || !a.alive || !t.alive) return;
    let sum = 0, inc = 0;
    for (const o of a.out) if (o.active && o.tid) sum += o.troops;
    for (const o of t.inc) if (o.active) inc += o.troops;
    const m = middle(at, this.W), V = this.vsOf(a, t, at.troops, m, sum, inc), ta = V.ta, tt = V.tt, ka = V.ka, kt = V.kt, pz = V.pz, pt = V.pt;
    at.tk = ta; at.air = V.air; at.wl = V.wl; at.wt = V.wt;
    // both sides lose tanks while they fight
    if (ka > 0) a.tank = Math.max(0, a.tank - ta * W_.tankWear * 10 * 1 / pz * (1 + kt));
    if (kt > 0) t.tank = Math.max(0, t.tank - tt * W_.tankWear * 10 * 1 / pt * (1 + ka));
  };
  Game.prototype.tankRoom = function (p) { return W_.tanks ? 2 + p.cnt[UT.FACTORY] * W_.tankLv : 0; };
  Game.prototype.buyTanks = function (p, n) {
    n = within(Math.floor(n), 1, 50);
    if (!W_.tanks) return 'Panzer gibt es nicht mehr';
    if (p.cnt[UT.FACTORY] < 1) return 'Dafür brauchst du eine Fabrik';
    let done = 0;
    for (; done < n; done++) {
      if ((p.tank || 0) + 1 > this.tankRoom(p) + 0.001) return done ? '' : 'Kein Platz: mehr Fabrikstufen erlauben mehr Panzer';
      const mk = this.bestMk(p, 'tank'), base = W_.tank * G.mkCost(mk, 'tank', 0, this.late()), c = this.ecoPrice(p, base, 'stahl');
      if (p.gold < c) return done ? '' : 'Zu wenig Gold';
      { const w = this.matWhy(p, base, 'stahl'); if (w) return done ? '' : w; }
      this.ecoPrice(p, base, 'stahl', true); this.spend(p, 'arms', c); { const n = p.tank || 0; p.tmk = Math.floor(((p.tmk || mk) * n + mk) / (n + 1)); p.tank = n + 1; }
    }
    return '';
  };
  // Land taken in a war (from tickAttack): who took how much of whom
  Game.prototype.ecoLost = function (t, a, n) {
    const w = t.wz; if (!w) return;
    w.by[a.id] = (w.by[a.id] || 0) + n; w.at = this.ticks;
  };
  // The capital: the city of the highest level when the war began. What a realm still has against what it had
  // then makes its will to go on; at 0 a nation gives up (white flag).
  Game.prototype.ecoWill = function (p) {
    const T = this.ticks; if (p.white) return;
    let inc = 0;
    for (const a of p.inc) if (a.active && a.a.type !== PT.BOT && !this.guardOf(a, p)) inc += a.troops;
    let w = p.wz;
    if (!w) {
      if (!inc) { p.will = 100; return; }
      let cap = null; for (const u of p.units) if (u.type === UT.CITY && u.built && (!cap || u.level > cap.level)) cap = u;
      w = p.wz = { t: p.tiles, l: p.cityLv, cap: cap ? cap.tile : -1, by: {}, at: T };
    }
    if (inc) w.at = T;
    if (T - w.at > W_.willCalm) { p.wz = null; p.will = 100; return; }
    if (p.tiles > w.t) w.t = p.tiles;
    if (p.cityLv > w.l) w.l = p.cityLv;
    const cap = w.cap >= 0 && this.owner[w.cap] !== p.id ? 1 : 0, steel = this.has(p, 'moral') ? 0.8 : 1;
    p.will = within(100 - steel * (W_.willLand * (1 - p.tiles / Math.max(1, w.t)) + (w.l ? W_.willCity * (1 - p.cityLv / w.l) : 0) + W_.willCap * cap), 0, 100);
    if (cap && !w.told) { w.told = 1; if (p === this.human) this.say('Deine Hauptstadt ist gefallen', 'bad'); }
    if (p.will > 0 || p.type !== PT.NATION) return;
    const h = this.human;
    this.capits = (this.capits | 0) + 1;
    this.emit({ k: 'capit', id: p.id });
    if (h && (w.by[h.id] || h.allies.has(p.id) || w.t > this.map.landTiles * 0.015)) this.say(p.name + ' gibt auf (weisse Flagge) und wehrt sich kaum noch. Das Land gehört, wer es nimmt', w.by[h.id] ? 'good' : 'info');
    this.giveUp(p);   // src/04j_abwehr.js
  };

  // ---------- planes that belong to an airfield ----------
  // u.air: how many stand on it, by type; u.airOut: how many are in the air
  const AIR = [UT.FIGHTER, UT.CAS, UT.BOMBER, UT.STEALTH];
  G.AIR_KINDS = AIR;
  Game.prototype.hangar = function (u) { return u.air || (u.air = { 23: 0, 24: 0, 25: 0, 26: 0, 29: 0 }); };
  Game.prototype.airSlots = function (u) { return u.type === UT.WARSHIP ? W_.cvSlots[within((u.mk || 1) - 1, 0, 2)] : W_.slots * u.level; };
  Game.prototype.airCount = function (u) { const a = this.hangar(u); let n = u.airOut | 0; for (const k of AIR) n += a[k]; return n; };
  Game.prototype.planeWhy = function (p, type) {
    if (AIR.indexOf(type) < 0) return 'Nicht möglich';
    const need = type === UT.BOMBER ? 'luft4' : type === UT.STEALTH ? 'tarnb' : type === UT.CAS ? 'erdk1' : '';
    return need && !this.has(p, need) && p.type === PT.HUMAN ? 'Braucht Forschung: ' + G.needName(this, need) : need && !this.has(p, need) ? 'Nicht möglich' : '';
  };
  Game.prototype.fieldBy = function (p, id) { for (const u of p.units) if (u.id === id && G.isField(u)) return u; return null; };
  // (mk: the model, any that is researched; 0: the newest)
  Game.prototype.buyPlane = function (p, id, type, mk) { const g = this; return mk ? G.withModel(mk, function () { return g.buyNow(p, id, type); }) : this.buyNow(p, id, type); };
  // (what fits on a carrier: G.onDeck, deckWhy in src/04o_flotte.js)
  Game.prototype.buyNow = function (p, id, type) {
    const u = this.fieldBy(p, id), why = this.planeWhy(p, type);
    if (!u) return 'Kein eigener Flugplatz';
    if (why || this.deckWhy(u, type)) return why || this.deckWhy(u, type);
    if (this.airCount(u) >= this.airSlots(u)) return 'Kein Platz mehr: Flugplatz ausbauen';
    const c = this.ecoCost(p, type);
    if (p.gold < c) return 'Zu wenig Gold';
    { const w = this.matWhy(p, this.ecoBase(p, type), this.matOf(type)); if (w) return w; }
    this.ecoTake(p, type); this.spend(p, 'arms', c); this.putPlane(u, type, this.buyMk(p, type));
    return '';
  };
  // Sell a plane (half the price), move it to another own field, or give it to an ally for `price` gold
  Game.prototype.movePlane = function (p, id, type, to, mk) {
    const u = this.fieldBy(p, id);
    if (!u || AIR.indexOf(type) < 0 || !(this.hangar(u)[type] > 0)) return 'Kein solches Flugzeug';
    if (!to) { const m = this.takePlane(u, type, mk); this.earn(p, 'loot', this.planeWorth(type, m)); return ''; }
    let q = null, v = null;
    for (const o of this.players) { if (!o || !o.alive || (o !== p && this.sendWhy(p, o))) continue; v = this.fieldBy(o, to); if (v) { q = o; break; } }
    if (!v || v === u) return 'Kein Flugplatz dort';
    if (this.deckWhy(v, type)) return this.deckWhy(v, type);
    if (this.airCount(v) >= this.airSlots(v)) return 'Dort ist kein Platz';
    this.hangar(v);
    const f = this.newPlane(p, type, u, v.x, v.y); f.mk = this.takePlane(u, type, mk);        // it flies there and stays (tickPlane, leg 1)
    f.leg = 1; f.home = v.id; f.give = q.id; v.airOut = (v.airOut | 0) + 1; this.addUnit(f);
    if (q !== p) { this.relate(q, p, 40); if (q === this.human) this.say(p.name + ' schickt dir ein Flugzeug: ' + G.UNAME[type], 'good'); }
    return '';
  };
  // what a plane brings when it is sold: half of what its model costs
  Game.prototype.planeWorth = function (type, mk) { return Math.round(W_.plane[type] * G.mkCost(mk || 1, type, 0, this.late()) / 2); };
  // to an ally without choosing the field: the first of its fields with room
  Game.prototype.sendPlane = function (p, id, type, q, mk) {
    const why = this.sendWhy(p, q); if (why) return why;
    for (const v of q.units) if (G.isField(v) && !this.deckWhy(v, type) && this.airCount(v) < this.airSlots(v)) return this.movePlane(p, id, type, v.id, mk);
    return q.name + ' hat keinen Platz auf einem Flugplatz';
  };
  // A plane is back (tickPlane): it stands on its field again
  Game.prototype.planeBack = function (u) {
    u.back = 1;
    const q = u.give ? this.players[u.give] : u.owner, v = q && q.alive ? this.fieldBy(q, u.home) : null;
    if (v) { this.putPlane(v, u.type, u.mk || 1); v.airOut = Math.max(0, (v.airOut | 0) - 1); }
  };
  Game.prototype.planeLost = function (u) { const v = this.fieldBy(u.give ? this.players[u.give] : u.owner, u.home); if (v) v.airOut = Math.max(0, (v.airOut | 0) - 1); };
  // Where a sortie can start: a field in reach with a plane of the kind, else one with room, where it is bought first
  Game.prototype.ecoPlaneCheck = function (p, type, tile, pick, res) {
    const W = this.W, tx = tile % W, ty = (tile / W) | 0;
    let best = null, bd = Infinity, any = false, far = false, room = null, rd = Infinity;
    for (const u of p.units) {
      if (!G.isField(u)) continue;
      any = true;
      const d = (u.x - tx) * (u.x - tx) + (u.y - ty) * (u.y - ty), mk = this.fieldMk(u, type);
      if (!this.flies(u, type, mk, tx, ty)) { far = true; continue; }
      if (this.hangar(u)[type] > 0) { if (pick && u.id === pick) { best = u; bd = -1; } else if (d < bd) { bd = d; best = u; } }
      else if (d < rd && !this.deckWhy(u, type) && this.airCount(u) < this.airSlots(u)) { rd = d; room = u; }
    }
    res.cost = 0;   // (a flight costs oil, not gold)
    const why = this.planeWhy(p, type);
    if (why) { res.why = why; return; }
    if (!best && room) { best = room; res.buy = true; res.cost += this.ecoCost(p, type); }
    if (!best) { res.why = !any ? 'Dafür brauchst du einen Flugplatz' : far ? 'Kein Flugplatz in Reichweite' : 'Alle Flugzeuge sind unterwegs'; return; }
    if (this.ticks < this.immuneUntil) { res.why = 'Schonfrist läuft noch'; return; }
    if (!this.oilOk(p, this.oilFlight(type, Math.hypot(best.x - tx, best.y - ty)))) { res.why = 'Zu wenig Öl: Flugzeuge bleiben am Boden'; return; }
    res.silo = best;
    if (p.type === PT.HUMAN && this.opts.infiniteGold) res.cost = 0;
    if (p.gold < res.cost) { res.why = 'Zu wenig Gold'; return; }
    res.ok = true;
  };
  // The first of 30 points on the rest of n's way (out, and home for a plane) that a plane at (x, y) can be within
  // `reach` of in time, `wait` ticks after now; then in AIM. false: it gets away.
  const AIM = { x: 0, y: 0 };
  Game.prototype.ecoAim = function (n, x, y, sp, reach, wait) {
    const out = (1 - n.prog) * n.dist, all = out + (G.isPlane(n.type) && n.leg !== 1 ? n.dist : 0), late = n.delay || 0;
    for (let i = 0; i <= 30; i++) {
      const s = all * i / 30, t = s / n.speed + late;
      if (s <= out) { const k = n.prog + s / n.dist; AIM.x = n.sx + (n.dx - n.sx) * k; AIM.y = n.sy + (n.dy - n.sy) * k; }
      else { const k = (s - out) / n.dist; AIM.x = n.dx + (n.sx - n.dx) * k; AIM.y = n.dy + (n.sy - n.dy) * k; }
      if (t >= wait && Math.hypot(AIM.x - x, AIM.y - y) <= (t - wait) * sp + reach * 0.9) return true;
    }
    return false;
  };
  // A sortie starts (launchPlane): the plane leaves its field, or is bought at that moment
  Game.prototype.ecoStart = function (p, type, field, u) {
    if (this.hangar(field)[type] > 0) this.takePlane(field, type, u.mk);
    field.airOut = (field.airOut | 0) + 1; this.burnOil(p, this.oilFlight(type, u.dist));
    if (this.bombIn) u.pay = this.bombIn;   // (an atom or hydrogen bomb, src/04m_luft.js)
  };
  // ---------- air defence ----------
  // The flak stops everything that flies low and every plane; the missile defence what comes from above.
  Game.prototype.ecoCan = function (u, type) {
    if (u.cls) return type === UT.ATOM || (type === UT.HYDRO && this.has(u.owner, 'abm4')) || (type === UT.WARHEAD && this.has(u.owner, 'abm5'));
    return type === UT.CRUISE || type === UT.BOMBER || type === UT.STEALTH || type === UT.RECON || type === UT.CAS || G.LANG_WEAPON(type);
  };
  // the share of its reach at which it sees a weapon of p
  Game.prototype.ecoSeen = function (type, p) {
    return type === UT.SRBM ? W_.srbmSeen : type === UT.STEALTH ? W_.stealthSam : type === UT.BOMBER ? (p && this.lineLv(p, 'bomber') > 3 ? 0.7 : 1) : G.lowFly(type) ? W_.samSeen : 1;
  };
  Game.prototype.ecoShot = function (u) { this.shotCost(u.owner, u.cls ? W_.abmShot : W_.shot); };
  // Fighters: they go up for bombers and missiles that they can still meet, climb first, and fire from afar.
  Game.prototype.ecoField = function (f) {
    if (!this.jagd || (this.ticks + f.id) % 5 !== 0 || !this.nukes.length || !f.air || !(f.air[UT.FIGHTER] > 0) || f.still > this.ticks || f.scrT > this.ticks || !this.oilOk(f.owner, W_.oilSortie / 4)) return;
    const r = this.jetRange(f), r2 = r * r;
    for (const n of this.nukes) {
      if (!n.active || n.sam || n.owner === f.owner || !this.canHunt(f.owner, n) || (n.type === UT.BOMBER && n.leg === 1 && n.give)) continue;
      if ((n.x - f.x) * (n.x - f.x) + (n.y - f.y) * (n.y - f.y) > r2 * 1.7 || !this.hostile(n.owner, f.owner) || !this.guards(f, n)) continue;
      if (!this.ecoAim(n, f.x, f.y, W_.speed[26] * this.R.nukeSpeed * (1 + G.STUFEN.speed * (this.fieldMk(f, UT.FIGHTER) - 1)), this.aamR(f.owner, this.fieldMk(f, UT.FIGHTER)), W_.up + W_.climb) || (AIM.x - f.x) * (AIM.x - f.x) + (AIM.y - f.y) * (AIM.y - f.y) > r2 * W_.hunt * W_.hunt) continue;
      const j = this.newPlane(f.owner, UT.FIGHTER, f, Math.round(n.x), Math.round(n.y));
      j.target = n; n.sam = true; j.wait = W_.up; j.auto = 1;
      this.takePlane(f, UT.FIGHTER, j.mk); f.airOut = (f.airOut | 0) + 1; this.burnOil(f.owner, W_.oilSortie / 4);
      this.fx.push({ k: 'tracer', x: f.x, y: f.y, tx: n.x, ty: n.y, slow: true });
      this.addUnit(j); j.upT = this.ticks; f.scrT = this.ticks + W_.scramble;
      if (f.owner === this.human && !(this.scrSay > this.ticks)) { this.scrSay = this.ticks + 200; this.say('Deine Abfangjäger steigen auf: ' + G.UNAME[n.type] + ' von ' + n.owner.name, 'info'); }
      return;
    }
  };
  Game.prototype.aamR = function (p, mk) { return W_.aam * this.S * (1 + G.STUFEN.aam * ((mk || 1) - 1)); };   // by the model of the fighter
  Game.prototype.ecoFighter = function (u) {
    const n = u.target, sp = u.speed;
    if (!n || !n.active) { this.planeHome(u); return; }
    n.sam = true;
    if (u.wait > 0) { u.wait--; return; }
    const d = Math.hypot(n.x - u.x, n.y - u.y);
    if (d <= Math.max(sp, this.aamR(u.owner, u.mk)) && !(this.ticks - u.upT < W_.up + W_.climb)) {
      if (u.missT > this.ticks) return;
      // 27.12.2026 (Lenno: «they are quite OP»): not every missile hits; one that misses tries once more, then it goes home
      if (n.type !== UT.FIGHTER && this.rng.next() >= W_.airHit + 0.06 * ((u.mk || 1) - 1)) {
        this.fx.push({ k: 'tracer', x: u.x, y: u.y, tx: n.x, ty: n.y, aam: 1, id: u.id, to: n.id, p: n.owner.id, by: u.owner.id, miss: 1 });
        u.miss = (u.miss | 0) + 1; u.missT = this.ticks + W_.again; if (u.miss > 1) { n.sam = false; this.planeHome(u); } return;
      }
      if (n.type === UT.FIGHTER && this.rng.next() >= this.duelOdds(u, n)) {   // it loses the fight, the other flies on
        this.fx.push({ k: 'tracer', x: n.x, y: n.y, tx: u.x, ty: u.y, aam: 1, id: n.id, to: u.id, p: u.owner.id, by: n.owner.id });
        n.sam = false; this.knockDown(u, n, n.owner); return;
      }
      this.fx.push({ k: 'tracer', x: u.x, y: u.y, tx: n.x, ty: n.y, aam: 1, id: u.id, to: n.id, p: n.owner.id, by: u.owner.id });
      if (G.isPlane(n.type)) { this.fx.push({ k: 'crash', id: n.id, x: n.x, y: n.y, dx: n.dx - n.sx, dy: n.dy - n.sy, t: n.type, p: n.owner.id, by: u.owner.id }); }
      else this.fx.push({ k: 'pop', id: n.id, t: n.type, x: n.x, y: n.y, air: 0 });
      this.removeUnit(n); this.shotDown(n, u, u.owner); this.planeHome(u); return;
    }
    if (!this.ecoAim(n, u.x, u.y, sp, this.aamR(u.owner, u.mk), 0)) { n.sam = false; this.planeHome(u); return; }     // it gets away
    const dx = AIM.x - u.x, dy = AIM.y - u.y, e = Math.max(sp, Math.hypot(dx, dy));
    u.x += dx / e * sp; u.y += dy / e * sp;
  };

  // ---------- research for gold (the lines: src/04e_stufen.js) ----------
  G.techList = function (g) { return g && g.eco ? G.TECH_ECO : G.TECH; };   // (over the one of src/04c_lang.js)
  // Researching a step costs its gold once, when it starts (what is stopped and taken up again is paid already)
  Game.prototype.techPay = function (p, id) {
    if (p.type === PT.HUMAN && this.opts.infiniteGold) return '';
    const paid = p.techPaid || (p.techPaid = {});
    if (paid[id]) return '';
    const c = this.techGold(p, id);
    if (p.gold < c) return 'Zu wenig Gold';
    this.spend(p, 'tech', c); paid[id] = 1;
    return '';
  };
  // ---------- orders ----------
  Game.prototype.ecoExec = function (p, c, q) {
    switch (c.k) {
      case 'tank': return this.buyTanks(p, +c.n || 1);
      case 'pbuy': return this.buyPlane(p, c.s | 0, c.u | 0, c.m | 0);
      case 'pmove': {
        let why = '', i = 0; const n = within(c.n | 0, 1, 40), mk = c.m | 0;   // n of one model at once: as many as fit
        for (; i < n && !why; i++) why = q ? this.sendPlane(p, c.s | 0, c.u | 0, q, mk) : this.movePlane(p, c.s | 0, c.u | 0, c.to | 0, mk);
        return i > 1 ? '' : why;
      }
      case 'deal': return q ? this.askDeal(p, q, c.g, !!c.sell, !!c.more) : 'Nicht möglich';
      case 'dealans': return this.answerDeal(p, c.id | 0, !!c.y);
      case 'dealend': return this.endDeal(p, c.id | 0);
      case 'refit': return this.refit(p, c.s | 0, c.u === 'tank' ? 'tank' : c.u | 0, c.m | 0);
      case 'mkt': return this.tradeNow(p, c.g, +c.r);
      case 'prod': return this.setProd(p, c.s | 0, c.g, c.o === undefined ? undefined : c.o);
    }
    return 'Nicht möglich';
  };
})(globalThis.G = globalThis.G || {});
