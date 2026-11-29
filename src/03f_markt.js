(function (G) {
  'use strict';
  // Mode «Markt» of the version «Rohstoffe» (doku/markt.md): every country has one to three plants
  // (oil field, mine, farm or factory) as fixed spots on the map. Taking the land is not enough: a
  // plant becomes yours only after a takeover (a loading bar, 20 / 40 / 60 s), and while it is being
  // taken over it makes nothing. Seven goods have one world price each, from supply and demand.
  // Factories buy what they lack at that price; what is left over is sold. Only the simulation is
  // here (it runs in the worker and could run on a server); the page part is src/07d_markt.js.
  // Whole numbers only, so every device counts the same gold.
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT;

  G.MK = {
    EVERY: 10,                     // the market is counted every so many ticks (1 s)
    CAP: [0, 200, 400, 600],       // ticks of a takeover by size: small 20 s, middle 40 s, large 60 s
    SIZE: ['', 'klein', 'mittel', 'gross'],
    LO: 3, HI: 40,                 // the price stays between 0.3 and 4 times the base price (tenths)
    STEP: 4,                       // every count moves the price a quarter of the way to its target
    HIST: 120,                     // price samples kept for the curve (one per count: 2 minutes)
    FAB_CAP: 5,                    // units per second a factory you built makes at most (one per level)
    ZOOM: 3                        // from this zoom on the map shows the plants
  };
  // The goods: id, name, base price (gold per unit), what makes it (raw: a plant; else a factory and
  // its recipe [[good, units], ...] per unit made), the name of the plant.
  const GOODS = G.MK_GOODS = [
    { id: 'oel', name: 'Öl', base: 600, plant: 'Ölfeld' },
    { id: 'gold', name: 'Gold', base: 900, plant: 'Goldmine' },
    { id: 'eisen', name: 'Eisen', base: 400, plant: 'Eisenmine' },
    { id: 'korn', name: 'Getreide', base: 250, plant: 'Farm' },
    { id: 'elek', name: 'Elektronik', base: 2800, plant: 'Fabrik', make: [[1, 1], [2, 1]] },
    { id: 'med', name: 'Medikamente', base: 2200, plant: 'Fabrik', make: [[0, 2]] },
    { id: 'nahr', name: 'Nahrung', base: 900, plant: 'Fabrik', make: [[3, 2]] }
  ];
  const NG = GOODS.length, RAW = 4;
  const GI = {};
  GOODS.forEach(function (d, i) { GI[d.id] = i; });
  G.MK_GI = GI;
  // Signs, drawn by hand on 24 x 24 (no emojis): the raw materials take those of the version
  // «Rohstoffe» (src/03c_res.js), the three factory goods have their own.
  G.MK_ICON = {
    oel: G.RES_ICON.oel, gold: G.RES_ICON.gold, eisen: G.RES_ICON.eisen, korn: G.RES_ICON.korn,
    elek: [['#c9a94a', 'M8 2h1.6v4H8zM11.2 2h1.6v4h-1.6zM14.4 2H16v4h-1.6zM8 18h1.6v4H8zM11.2 18h1.6v4h-1.6zM14.4 18H16v4h-1.6zM2 8h4v1.6H2zM2 11.2h4v1.6H2zM2 14.4h4V16H2zM18 8h4v1.6h-4zM18 11.2h4v1.6h-4zM18 14.4h4V16h-4z'],
      ['#2f6f4f', 'M5.5 5.5h13v13h-13z'], ['#9fe0b8', 'M9.5 9.5h5v5h-5z']],
    med: [['#eef1f4', 'M7 3.5h10A3.5 3.5 0 0 1 20.5 7v10a3.5 3.5 0 0 1-3.5 3.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5z'],
      ['#d8433b', 'M10 6.5h4v3.5h3.5v4H14v3.5h-4V14H6.5v-4H10z']],
    nahr: [['#c68a3e', 'M3 13c0-4.6 4-7.5 9-7.5s9 2.900 9 7.500V19H3z'], ['#8a5a24', 'M7.6 8.6l1.6 1.3-1 1.2-1.6-1.3zM11.4 7.6l1.6 1.3-1 1.2-1.6-1.3zM15.2 8.6l1.6 1.3-1 1.2-1.6-1.3z'],
      ['#e8c07a', 'M3 16h18v3H3z']]
  };

  // ISO code: the plants of a country, good and size (1 small, 2 middle, 3 large), at most three.
  // Where the goods come from on the real Earth: oil in the Gulf, gold in South Africa, medicines
  // in Switzerland, electronics in East Asia. Countries not listed have a small farm.
  const T = {
    // oil
    SA: 'oel3 oel2', IQ: 'oel3', IR: 'oel3 korn1', KW: 'oel2', AE: 'oel2', QA: 'oel1', OM: 'oel1', LY: 'oel2', DZ: 'oel2',
    NG: 'oel2 korn1', AO: 'oel2', VE: 'oel3', NO: 'oel2', AZ: 'oel1', KZ: 'oel2 korn2', MX: 'oel2 korn1', EG: 'korn1 oel1',
    GQ: 'oel1', GA: 'oel1', CG: 'oel1', BN: 'oel1', EC: 'oel1', CO: 'oel1 gold1', SS: 'oel1', TD: 'oel1', YE: 'oel1',
    // gold and iron
    ZA: 'gold3 eisen1', AU: 'eisen3 gold2', PE: 'gold2', GH: 'gold2', UZ: 'gold1', ML: 'gold1', TZ: 'gold1', PG: 'gold1',
    SD: 'gold1', BF: 'gold1', ZW: 'gold1', KG: 'gold1', GN: 'eisen1 gold1', MR: 'eisen1', SE: 'eisen1 elek1', CL: 'eisen1 gold1',
    UA: 'korn3 eisen2', MN: 'gold1', SR: 'gold1', GY: 'gold1', LR: 'eisen1', SL: 'eisen1',
    // the big ones
    US: 'oel3 korn3 elek2', RU: 'oel3 gold2 korn2', CN: 'elek3 eisen2 gold2', IN: 'eisen2 korn2 med2', BR: 'eisen3 korn2 nahr1',
    CA: 'oel2 korn2 gold1', ID: 'oel1 korn1', AR: 'korn3 nahr1',
    // factories
    CH: 'med3', DE: 'elek2 med1 korn1', JP: 'elek3', KR: 'elek3', TW: 'elek2', VN: 'elek1 korn1', MY: 'elek1 oel1', SG: 'elek1',
    IL: 'elek1', GB: 'med2 oel1', IE: 'med1', BE: 'med1', DK: 'med1 nahr1', NL: 'nahr2 korn1', FR: 'korn3 nahr2', IT: 'nahr2 korn1',
    ES: 'nahr1 korn1', TH: 'korn2 nahr1', NZ: 'korn1 nahr1', PL: 'korn2', TR: 'korn2 nahr1', PK: 'korn2', BD: 'korn1',
    HU: 'korn1', RO: 'korn1 oel1', CZ: 'elek1', AT: 'med1', PH: 'elek1 korn1', MA: 'korn1', ET: 'korn1'
  };
  const NONE = 'korn1';
  // What a factory you build in a country makes: the good of the country's own factory, else
  // what its raw materials go into (oil: medicines, gold or iron: electronics), else food.
  function wareOf(list) {
    for (const s of list) if (GOODS[s[0]].make) return s[0];
    for (const s of list) { if (s[0] === GI.oel) return GI.med; if (s[0] === GI.gold || s[0] === GI.eisen) return GI.elek; }
    return GI.nahr;
  }

  // The plants of the map: spots from a hash of the tile number (the same on every device), inland
  // where the country has an inland, as far apart as the choice allows. Needs the countries of the
  // version «Rohstoffe» (G.attachCountries). Done once per map, on the page before the game starts
  // (the worker gets the map with it), or by the game itself (tests).
  G.attachMarket = function (map) {
    if (map.plants || !map.ctile) return;
    const W = map.W, H = map.H, land = map.land, cs = map.countries, n = cs.length, SL = 8;
    const best = new Float64Array(n * SL).fill(-1), spot = new Int32Array(n * SL).fill(-1);
    const anyBest = new Float64Array(n).fill(-1), anySpot = new Int32Array(n).fill(-1);
    for (let i = 0, N = W * H; i < N; i++) {
      if (!land[i]) continue;
      const c = map.ctile[i];
      if (!c) continue;
      let h = Math.imul((i + 0x7F4A7C15) | 0, 0x9E3779B1); h ^= h >>> 16; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; h >>>= 0;
      if (h > anyBest[c]) { anyBest[c] = h; anySpot[c] = i; }
      if (map.shore[i] || (map.feat && map.feat[i])) continue;
      const k = c * SL + h % SL;
      if (h > best[k]) { best[k] = h; spot[k] = i; }
    }
    const plants = [];
    for (let c = 1; c < n; c++) {
      const k = cs[c];
      k.mkPlants = [];
      const list = (T[k.iso] || NONE).split(' ').map(function (s) { return [GI[s.slice(0, -1)], +s.slice(-1)]; });
      k.mkWare = wareOf(list);
      if (!k.tiles) continue;
      const cand = [];
      for (let j = 0; j < SL; j++) if (spot[c * SL + j] >= 0) cand.push(spot[c * SL + j]);
      if (!cand.length && anySpot[c] >= 0) cand.push(anySpot[c]);
      const got = [];
      for (const s of list) {
        let t = -1, far = -1;
        for (const q of cand) {                           // the first spot, then the one farthest from those taken
          if (got.indexOf(q) >= 0) continue;
          if (!got.length) { t = q; break; }
          let dd = Infinity;
          for (const o of got) { const dx = q % W - o % W, dy = ((q / W) | 0) - ((o / W) | 0); dd = Math.min(dd, dx * dx + dy * dy); }
          if (dd > far) { far = dd; t = q; }
        }
        if (t < 0) break;                                  // a country of a single spot has a single plant
        got.push(t);
        k.mkPlants.push(plants.length);
        plants.push({ id: plants.length, t: t, x: t % W, y: (t / W) | 0, c: c, g: s[0], size: s[1] });
      }
    }
    map.plants = plants;
  };
  // A tiny map of its own for a scene of «Änderungen» (src/03e_neu.js): countries as columns of the
  // map, plants where the scene puts them. def: [[iso, name, x0, x1, [[good id, size, x, y], ...]], ...]
  G.marktFake = function (map, def) {
    const W = map.W, H = map.H, ct = new Uint8Array(map.N), cs = [null], plants = [];
    def.forEach(function (d, j) {
      const c = j + 1, k = { id: c, iso: d[0], name: d[1], x: (d[2] + d[3]) >> 1, y: H >> 1, tiles: 0, mkPlants: [] };
      for (let y = 0; y < H; y++) for (let x = d[2]; x < d[3] && x < W; x++) { const t = y * W + x; if (map.land[t]) { ct[t] = c; k.tiles++; } }
      const list = d[4].map(function (s) { return [GI[s[0]], s[1]]; });
      k.mkWare = wareOf(list);
      d[4].forEach(function (s) { const t = s[3] * W + s[2]; k.mkPlants.push(plants.length); plants.push({ id: plants.length, t: t, x: s[2], y: s[3], c: c, g: GI[s[0]], size: s[1] }); });
      cs.push(k);
    });
    map.ctile = ct; map.countries = cs; map.plants = plants;
  };

  // ---------- the state of the market ----------
  // Per plant: hold (whose it is, 0: nobody, it sells to the world market for nobody), cap (who is
  // taking it over, 0: nobody), at (tick the takeover began), stall (1: a factory without gold for
  // what it needs). Per good: price, target, supply and demand per second, the base demand of the
  // world, and the last prices (a ring of HIST samples).
  Game.prototype.marktInit = function () {
    G.attachMarket(this.map);
    const ps = this.map.plants, n = ps.length, M = G.MK;
    const mk = this.mk = {
      hold: new Uint16Array(n), cap: new Uint16Array(n), at: new Int32Array(n), stall: new Uint8Array(n),
      price: new Int32Array(NG), tgt: new Int32Array(NG), sup: new Int32Array(NG), dem: new Int32Array(NG), base: new Int32Array(NG),
      need0: new Int32Array(NG), hist: new Int32Array(NG * M.HIST), hi: 0, hn: 0
    };
    // The world buys a fixed amount on top of what the factories need: as much as makes supply and
    // demand even while every plant runs, so the prices start at their base and move from there.
    const cap = new Int32Array(NG), need = new Int32Array(NG);
    for (const p of ps) {
      cap[p.g] += p.size;
      const r = GOODS[p.g].make;
      if (r) for (const e of r) need[e[0]] += e[1] * p.size;
    }
    for (let g = 0; g < NG; g++) {
      mk.base[g] = g < RAW ? Math.max(1, cap[g] - need[g], Math.ceil(cap[g] / 4)) : Math.max(1, cap[g]);
      mk.price[g] = mk.tgt[g] = GOODS[g].base;
      mk.need0[g] = need[g];                                // what the factories of the map need: more than this is new demand
    }
  };
  // The name of a plant for the messages: «Ölfeld in Irak», «Fabrik (Medikamente) in Schweiz».
  G.marktName = function (map, i) {
    const p = map.plants[i], d = GOODS[p.g];
    return (d.make ? 'Fabrik (' + d.name + ')' : d.plant) + ' in ' + map.countries[p.c].name;
  };

  // Every tick: takeovers. A plant is online only while its holder holds the spot (or nobody does).
  // Own land on the spot starts the takeover; another realm taking the spot starts it again from 0
  // for that realm; the holder getting the spot back ends it.
  Game.prototype.marktCap = function () {
    const mk = this.mk, ps = this.map.plants, own = this.owner, T = this.ticks, h = this.human, M = G.MK;
    for (let i = 0; i < ps.length; i++) {
      const o = own[ps[i].t], hd = mk.hold[i];
      if (o === hd) { if (mk.cap[i]) mk.cap[i] = 0; continue; }
      if (!o) { mk.hold[i] = 0; mk.cap[i] = 0; continue; }     // the spot fell free: it sells to the world again
      if (mk.cap[i] !== o) {
        mk.cap[i] = o; mk.at[i] = T;
        if (h && this.phase === 'play') {
          if (o === h.id) this.say('Übernahme: ' + G.marktName(this.map, i) + ' (' + M.CAP[ps[i].size] / 10 + ' s)', 'info');
          else if (hd === h.id) this.say(G.marktName(this.map, i) + ' wird von ' + this.players[o].name + ' übernommen', 'bad');
        }
        continue;
      }
      if (T - mk.at[i] >= M.CAP[ps[i].size]) {
        mk.hold[i] = o; mk.cap[i] = 0; mk.stall[i] = 0;
        if (h && o === h.id) this.say(G.marktName(this.map, i) + ' gehört dir: liefert jetzt', 'good');
      }
    }
  };
  // The share of a takeover done (0..1), or -1 when there is none.
  Game.prototype.marktProg = function (i) {
    const mk = this.mk;
    if (!mk || !mk.cap[i]) return -1;
    return Math.min(1, (this.ticks - mk.at[i]) / G.MK.CAP[this.map.plants[i].size]);
  };
  // The good a factory you build here makes, and how many units a second.
  Game.prototype.marktFab = function (u) {
    const c = this.map.ctile[u.tile];
    return c ? this.map.countries[c].mkWare : GI.nahr;
  };

  // Working memory of one count, kept between counts (never part of the game).
  let pool = new Int32Array(0), earn = new Float64Array(0), spent = new Float64Array(0), stalls = new Int32Array(0);
  // One count of the world market (every G.MK.EVERY ticks):
  //  1. every plant online adds to the supply, every factory not in a takeover to the demand
  //  2. per realm the raw materials of its plants go into its factories first; what is missing is
  //     bought at the world price; without the gold for it the factory stands still
  //  3. what is left is sold; factories sell what they made
  //  4. every price moves a step toward base price x demand / supply (0.3 to 4 times the base)
  Game.prototype.marktTick = function () {
    this.marktCap();
    if (this.ticks % G.MK.EVERY) return;
    const mk = this.mk, ps = this.map.plants, P = this.players, np = P.length, h = this.human, M = G.MK;
    if (pool.length < np * NG) { pool = new Int32Array(np * NG); earn = new Float64Array(np); spent = new Float64Array(np); stalls = new Int32Array(np); }
    pool.fill(0, 0, np * NG); earn.fill(0, 0, np); spent.fill(0, 0, np); stalls.fill(0, 0, np);
    const sup = mk.sup, dem = mk.dem, price = mk.price;
    for (let g = 0; g < NG; g++) { sup[g] = 0; dem[g] = mk.base[g]; }
    // 1 + 2: raw plants
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (mk.cap[i] || GOODS[p.g].make) continue;
      sup[p.g] += p.size;
      if (mk.hold[i]) pool[mk.hold[i] * NG + p.g] += p.size;
    }
    // A factory (plant i, or a factory you built u) of realm o makes n units of good g.
    const run = (function (o, g, n) {
      const r = GOODS[g].make;
      for (const e of r) dem[e[0]] += e[1] * n;
      if (!o) { sup[g] += n; return true; }                 // nobody's factory: it simply runs
      const q = P[o];
      let cost = 0;
      for (const e of r) { const want = e[1] * n, have = pool[o * NG + e[0]]; if (want > have) cost += (want - have) * price[e[0]]; }
      if (cost > 0 && q.gold - spent[o] < cost && !(q.type === PT.HUMAN && this.opts.infiniteGold)) { stalls[o]++; return false; }
      for (const e of r) { const k = o * NG + e[0]; pool[k] = Math.max(0, pool[k] - e[1] * n); }
      spent[o] += cost; earn[o] += n * price[g]; sup[g] += n;
      return true;
    }).bind(this);
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (mk.cap[i] || !GOODS[p.g].make) continue;
      const ok = run(mk.hold[i], p.g, p.size) ? 0 : 1;
      if (ok !== mk.stall[i]) {
        mk.stall[i] = ok;
        if (ok && h && mk.hold[i] === h.id && this.phase === 'play') this.say(G.marktName(this.map, i) + ' steht still: zu wenig Gold für die Zutaten', 'bad');
      }
    }
    for (const u of this.structAt.values()) {
      if (u.type !== UT.FACTORY || !u.built || !u.active) continue;
      const n = Math.min(u.level, M.FAB_CAP), st = !run(u.owner.id, this.marktFab(u), n);
      if (!!u.mkStall !== st) {
        u.mkStall = st;
        if (st && h && u.owner === h && this.phase === 'play') this.say('Deine Fabrik in ' + ((this.map.countries[this.map.ctile[u.tile]] || {}).name || 'deinem Land') + ' steht still: zu wenig Gold für die Zutaten', 'bad');
      }
    }
    // 3: sell what is left
    for (let o = 1; o < np; o++) for (let g = 0; g < RAW; g++) { const n = pool[o * NG + g]; if (n) earn[o] += n * price[g]; }
    for (let o = 1; o < np; o++) {
      const q = P[o];
      if (!q.alive) { q.mkGain = 0; q.mkEarn = 0; q.mkBuy = 0; q.mkStall = 0; continue; }
      let e = Math.floor(earn[o]), s = Math.floor(spent[o]);
      if (q.type === PT.BOT) e >>= 1;                       // bots stay weak
      q.gold -= s;
      q.mkEarn = e; q.mkBuy = s; q.mkStall = stalls[o];
      q.mkGain = Math.floor(e / M.EVERY);                  // paid out over the next ticks (goldRate)
    }
    // 4: prices
    for (let g = 0; g < NG; g++) {
      const b = GOODS[g].base, lo = Math.floor(b * M.LO / 10), hi = Math.floor(b * M.HI / 10);
      const tg = sup[g] ? G.within(Math.floor(b * dem[g] / sup[g]), lo, hi) : hi;
      mk.tgt[g] = tg;
      const d = tg - price[g];
      price[g] += d > 0 ? Math.max(1, Math.floor(d / M.STEP)) : d < 0 ? -Math.max(1, Math.floor(-d / M.STEP)) : 0;
      mk.hist[g * M.HIST + mk.hi] = price[g];
    }
    mk.hi = (mk.hi + 1) % M.HIST;
    if (mk.hn < M.HIST) mk.hn++;
  };
  // The last prices of good g, oldest first (for the curve on the page).
  G.marktHist = function (g, gi) {
    const mk = g.mk, M = G.MK, out = [];
    for (let k = mk.hn; k > 0; k--) out.push(mk.hist[gi * M.HIST + (mk.hi - k + M.HIST) % M.HIST]);
    return out;
  };
  // Where the price of good gi goes (1 up, -1 down, 0 calm), from the price a few counts ago.
  G.marktDir = function (g, gi) {
    const mk = g.mk, M = G.MK, b = GOODS[gi].base;
    if (mk.hn < 2) return 0;
    const back = Math.min(mk.hn - 1, 5), was = mk.hist[gi * M.HIST + (mk.hi - 1 - back + 2 * M.HIST) % M.HIST], now = mk.price[gi];
    const tol = Math.max(2, Math.floor(b / 100));
    return now > was + tol ? 1 : now < was - tol ? -1 : mk.tgt[gi] > now + tol ? 1 : mk.tgt[gi] < now - tol ? -1 : 0;
  };
  // One line on why the price of good gi goes where it goes, e.g. «Ölfeld in Irak wird übernommen».
  // Only reads the game (the page asks the mirror).
  G.marktWhy = function (g, gi) {
    const mk = g.mk, ps = g.map.plants, d = GOODS[gi], dir = G.marktDir(g, gi);
    const high = mk.tgt[gi] > mk.price[gi] || (dir > 0), low = mk.tgt[gi] < mk.price[gi] || dir < 0;
    const takeovers = [];
    for (let i = 0; i < ps.length; i++) if (ps[i].g === gi && mk.cap[i]) takeovers.push(i);
    takeovers.sort(function (a, b) { return ps[b].size - ps[a].size || a - b; });
    const more = function (n) { return n > 1 ? ' (und ' + (n - 1) + ' weitere)' : ''; };
    let users = '', off = 0;
    for (let k = RAW; k < NG; k++) for (const e of GOODS[k].make) if (e[0] === gi) users = users ? users + ', ' + GOODS[k].name : GOODS[k].name;
    for (const i of takeovers) off += ps[i].size;
    const extra = mk.dem[gi] - mk.base[gi] - mk.need0[gi];   // demand of factories that were not there at the start
    if (high) {
      if (!d.make && extra > off) return 'Viele neue Fabriken brauchen ' + d.name + ' (für ' + users + ')';
      if (takeovers.length) return G.marktName(g.map, takeovers[0]) + ' wird übernommen' + more(takeovers.length) + ': weniger Angebot';
      if (d.make) {
        let st = -1;
        for (let i = 0; i < ps.length; i++) if (ps[i].g === gi && mk.stall[i]) { st = i; break; }
        if (st >= 0) return G.marktName(g.map, st) + ' steht still: weniger Angebot';
        return 'Wenig Angebot: es gibt mehr Käufer als Fabriken für ' + d.name;
      }
      if (extra > 0) return 'Viele neue Fabriken brauchen ' + d.name + ' (für ' + users + ')';
      return 'Mehr Nachfrage als Angebot';
    }
    if (low) {
      if (takeovers.length) return 'Viel Angebot, obwohl ' + G.marktName(g.map, takeovers[0]) + ' übernommen wird' + more(takeovers.length);
      if (d.make) return 'Viele Fabriken stellen ' + d.name + ' her: mehr Angebot als Nachfrage';
      return 'Viel Angebot: mehr ' + d.name + ' als die Fabriken brauchen';
    }
    return 'Ruhig: Angebot und Nachfrage halten sich die Waage';
  };
  // What plant i brings its holder per second right now (0 while offline or still).
  Game.prototype.marktValue = function (i) {
    const mk = this.mk, p = this.map.plants[i], d = GOODS[p.g];
    if (mk.cap[i] || mk.stall[i]) return 0;
    let v = p.size * mk.price[p.g];
    if (d.make) for (const e of d.make) v -= e[1] * p.size * mk.price[e[0]];   // at least: as if it bought everything it needs
    return v;
  };
})(globalThis.G);
