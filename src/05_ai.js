(function (G) {
  'use strict';
  const Math = G.M;   // same results on every device, see 00_util.js
  G.AI_REACT = 40;    // ticks before a nation answers an attack on it (strikeBack)
  const PT = G.PT, UT = G.UT;

  // Computer opponents. Bots only spread a little and are there to be conquered; nations build, sail, ally and bomb.
  function AI(g, p) {
    const r = g.rng;
    this.g = g; this.p = p;
    // bots act a little more often than before (28-52 ticks until 25.11.2026), so they spread faster
    // 30.11.2026: bots every 1.2 to 2.2 s (was 2.1 to 3.9 s), they spread faster
    this.rate = p.type === PT.BOT ? r.int(12, 22) : r.int(40, 80); this.off = r.int(0, this.rate);
    if (p.type === PT.BOT) { this.trigger = r.int(60, 90) / 100; this.reserve = r.int(30, 60) / 100; }
    else { this.trigger = r.int(50, 60) / 100; this.reserve = r.int(30, 40) / 100; }
    this.expand = r.int(10, 20) / 100;
    this.enemy = null;
  }

  // A mine spot a little out from a port: open water some tiles from its quay, toward the sea.
  AI.prototype.mineSpot = function (p, port) {
    const g = this.g, map = g.map, W = g.W, x0 = port.water % W, y0 = (port.water / W) | 0, r = g.rng;
    for (let k = 0; k < 12; k++) {
      const a = r.next() * 6.2832, d = 4 + r.next() * 10 * g.S, x = Math.round(x0 + Math.cos(a) * d), y = Math.round(y0 + Math.sin(a) * d);
      if (x < 0 || y < 0 || x >= W || y >= g.H) continue;
      const t = y * W + x;
      if (!map.land[t] && map.wcomp[t] === map.wcomp[port.water]) return t;
    }
    return port.water;
  };
  AI.prototype.tick = function () {
    if ((this.g.ticks + this.off) % this.rate !== 0) return;
    if (this.p.type === PT.BOT) this.bot(); else this.nation();
  };

  // Keep a reserve at home and send everything above it.
  G.AI_WAR_SECS = 30;   // «Langes Spiel», plan 4: a nation's attack on a realm must be paid for this long
  AI.prototype.send = function (target) {
    const g = this.g, p = this.p;
    let troops = p.troops - g.maxTroops(p) * (target ? this.reserve : this.expand);
    // «Langes Spiel», plan 4: war costs gold; a nation sends no more than it can keep supplied for
    // G.AI_WAR_SECS seconds (src/04c_lang.js, warCost)
    if (g.lang && target) troops = Math.min(troops, p.gold / Math.max(1e-9, G.warCost(1, target, g, p) * G.AI_WAR_SECS));
    if (troops < 1 || (target && this.tooFew(target, troops))) return false;
    return !!g.attack(p, target ? target.id : 0, troops, -1);
  };

  // «Langes Spiel», plan 6: the home guard of q would only grind so few troops down (src/04c_lang.js, guardOf)
  AI.prototype.tooFew = function (q, troops) {
    if (!this.g.lang) return false;
    for (const a of q.inc) if (a.active) troops += a.troops;
    return q.troops > troops * (G.LANG.guard - 1);
  };
  // and nobody picks a realm more than G.AI_STRONG times as strong
  G.AI_STRONG = 2;
  AI.prototype.tooStrong = function (q) { return this.g.lang && q.type !== PT.BOT && q.troops > this.p.troops * G.AI_STRONG; };

  // Answer an attack as a person would: not in the very second it starts but after a few seconds
  // (`G.AI_REACT`), and with about one and a half times what comes at us, enough to catch it
  // (a counter-attack cancels the attack one for one) and carry on a little. Until 23.11.2026 a
  // nation answered at once with everything above its reserve: a click with 20 % was caught on
  // the spot and the rest of its army swept into the attacker's land, and the land swung to and fro.
  AI.prototype.strikeBack = function (at) {
    const g = this.g, p = this.p;
    if (g.ticks - at.start < G.AI_REACT) return false;
    const troops = Math.min(p.troops - g.maxTroops(p) * this.reserve, at.troops * (this.tooStrong(at.a) ? 1 : 1.5));   // (plan 6: only catch it, do not march on a giant)
    if (troops < 1) return false;
    return !!g.attack(p, at.a.id, troops, -1);
  };

  // Bots are easy prey and build nothing. They take free land at a steady pace until they have a
  // small realm of their own. The only one they ever attack is a neighbour with far fewer troops
  // than they have themselves, and then only with a small party, so the attack creeps forward.
  AI.prototype.bot = function () {
    const g = this.g, p = this.p;
    if (!this.cap) {
      const share = g.map.landTiles / Math.max(50, g.players.length - 1);
      this.cap = G.within(share * 0.5, 150, 2500) * (0.6 + this.expand * 4);
    }
    const nb = g.neighbors(p);
    if (p.tiles < this.cap && nb.tn) {
      // never more than the land still missing needs (a free tile costs about ten troops)
      // at the start a bot keeps back far less, so it spreads from the first seconds on
      const keep = g.maxTroops(p) * this.reserve * (p.tiles < this.cap * 0.3 ? 0.5 : 1);
      const troops = Math.min((p.troops - keep) * 0.6, (this.cap - p.tiles) * 10, 7000);   // 30.11.2026: 0.6 and 7000 (was 0.4 and 4800)
      if (troops >= 1 && !this.stretch(troops)) g.attack(p, 0, troops, -1);
    }
    if (g.ticks < g.immuneUntil) return;
    for (const id of nb.ids) {
      const q = g.players[id];
      if (!q || !q.alive || q.type === PT.BOT || g.friendly(p, q)) continue;
      // «Langes Spiel», plan 4 step 2: a bot only answers who attacks it, then whatever its strength
      if (g.lang ? !p.inc.some(function (a) { return a.active && a.a === q; }) : q.troops * 3 >= p.troops) continue;
      // one small party at a time: nothing is added while the last one is still on its way
      let busy = false;
      for (const at of p.out) if (at.active && at.tid === id) { busy = true; break; }
      if (!busy) g.attack(p, id, p.troops / 100, -1);
      break;
    }
  };

  // A bot spreads towards a heading of its own that drifts a little each time, as a band (a
  // direction attack) instead of a ring all around: it grows into arms and bulges, not a circle.
  // The heading starts at the border tile that points that way and has free land beside it.
  // Returns false when no such tile was found, then the bot takes land all around as before.
  // Boats onto a person (16.12.2026, from playing): a nation across the water sent a boat about
  // every 10 s, without end, and the person never had a rest. Now a nation sends a person at most
  // one boat every `rest` ticks. If the person attacked it within the last `hot` ticks it may answer
  // every `gap` ticks, but with no more than the largest attack it saw from that person, so it
  // pushes back a little and the two armies do not eat each other up. Land neighbours: unchanged.
  G.AI_SEA = { rest: 1200, hot: 600, gap: 200 };
  // who of the people attacks us, and with how much (called every AI turn of a nation)
  AI.prototype.noteHits = function () {
    const p = this.p, T = this.g.ticks;
    for (const a of p.inc) {
      if (!a.active || a.a.type !== PT.HUMAN) continue;
      const e = this.seaOf(a.a);
      if (T - e.hit >= G.AI_SEA.hot) e.max = 0;
      e.hit = T; if (a.troops > e.max) e.max = a.troops;
    }
  };
  AI.prototype.seaOf = function (q) {
    const s = this.sea || (this.sea = {});
    return s[q.id] || (s[q.id] = { at: -1e9, hit: -1e9, max: 0 });
  };
  // how many troops a boat onto q may carry now (0: not now)
  AI.prototype.seaCap = function (q, want) {
    if (!q || q.type !== PT.HUMAN) return want;
    const T = this.g.ticks, e = this.seaOf(q), hot = T - e.hit < G.AI_SEA.hot;
    if (T - e.at < (hot ? G.AI_SEA.gap : G.AI_SEA.rest)) return 0;
    return hot ? Math.min(want, e.max) : want;
  };
  // send a boat, minding the rest above
  AI.prototype.sail = function (plan, want) {
    const g = this.g, q = plan.tid ? g.players[plan.tid] : null, troops = this.seaCap(q, want);
    if (troops < 1 || (q && this.tooFew(q, troops))) return false;
    const u = g.sendBoat(this.p, plan, troops);
    if (u && q && q.type === PT.HUMAN) this.seaOf(q).at = g.ticks;
    return !!u;
  };

  AI.prototype.stretch = function (troops) {
    const g = this.g, p = this.p, W = g.W, H = g.H, r = g.rng, land = g.map.land, own = g.owner;
    if (this.ang === undefined) this.ang = r.int(0, 628) / 100;
    this.ang += r.int(-60, 60) / 100;
    for (let k = 0; k < 4; k++) {
      const dx = Math.cos(this.ang), dy = Math.sin(this.ang);
      let best = -1, bs = -1e9;
      for (const b of p.border) {
        if (!((land[b - 1] && !own[b - 1]) || (land[b + 1] && !own[b + 1]) || (b >= W && land[b - W] && !own[b - W]) || (b + W < g.N && land[b + W] && !own[b + W]))) continue;
        const sc = (b % W) * dx + ((b / W) | 0) * dy;
        if (sc > bs || (sc === bs && b < best)) { bs = sc; best = b; }
      }
      if (best < 0) return false;
      const tx = Math.round(best % W + dx * 3), ty = Math.round(((best / W) | 0) + dy * 3);
      if (tx >= 0 && tx < W && ty >= 0 && ty < H && g.attack(p, 0, troops, -1, ty * W + tx, 3)) return true;
      this.ang += r.int(100, 300) / 100;   // blocked that way: turn away
    }
    return false;
  };

  AI.prototype.nation = function () {
    const g = this.g, p = this.p, r = g.rng;
    this.embargoes();
    this.noteHits();
    this.construct();
    this.nuke();
    const nb = g.neighbors(p);
    if (nb.tn) { this.send(null); if (r.chance(2)) return; }
    const list = [];
    for (const id of nb.ids) { const q = g.players[id]; if (q.alive) list.push(q); }
    if (!list.length) { this.overseas(); return; }
    if (r.chance(18)) { this.boat(); return; }
    if (r.chance(20)) {
      const q = r.pick(list);
      if (!g.friendly(p, q) && g.relation(p, q) >= 0 && !g.isTraitor(q) && g.requestAlliance(p, q)) return;
    }
    this.hit = null;
    const target = this.choose(list);
    if (!target) { this.overseas(); return; }
    if (this.hit) { this.strikeBack(this.hit); if (g.lang) this.langStrike(this.hit.a); return; }
    // «Langes Spiel», plan 4 step 2: a realm is weakened from afar first (spy, cruise missiles,
    // bombers), the troops follow G.AI_PREP ticks after it was first picked, if there is anything
    // to weaken it with at all
    if (g.lang && target.type !== PT.BOT && this.armed()) {
      const prep = this.prep || (this.prep = {});
      if (prep[target.id] === undefined) prep[target.id] = g.ticks;
      this.langStrike(target);
      if (g.ticks - prep[target.id] < G.AI_PREP) return;
    }
    if (p.troops / g.maxTroops(p) >= this.trigger) this.send(target);
  };

  // ---------- «Langes Spiel», plan 4 step 2: war from afar (doku/plan-4-wirtschaft.md) ----------
  G.AI_PREP = 200;     // ticks between picking a realm and sending troops, while it is weakened from afar
  G.AI_STRIKE = 150;   // a blow from afar at most every 15 to 30 s per nation
  // the own airfields (silo class 1) that are built
  AI.prototype.fields = function () {
    const out = [];
    for (const u of this.p.units) if (u.type === UT.SILO && u.cls === 1 && u.built) out.push(u);
    return out;
  };
  // Has the nation anything to weaken a realm with from afar: an airfield with bombers researched,
  // or a silo (or missile submarine) and cruise missiles researched?
  AI.prototype.armed = function () {
    const g = this.g, p = this.p;
    if (g.has(p, 'luft4') && this.fields().length) return true;
    if (!g.has(p, 'rak1')) return false;
    for (const u of p.units) if ((u.type === UT.SILO && !u.cls && u.built) || (u.type === UT.WARSHIP && u.cls === 2 && u.ready && g.has(p, 'ub3'))) return true;
    return false;
  };
  // What to hit in q: one of its cities, ports or factories that p can see, a high level likelier.
  AI.prototype.strikeTile = function (q) {
    const g = this.g, p = this.p, r = g.rng;
    let best = -1, bs = -1;
    for (const u of q.units) {
      if (!u.built || (u.type !== UT.CITY && u.type !== UT.PORT && u.type !== UT.FACTORY)) continue;
      const sc = u.level + r.next() * 4;
      if (sc > bs) { bs = sc; best = u.tile; }
    }
    return best;
  };
  // One blow from afar on q: now and then a spy first (to see it), then a bomber on a city, port or
  // factory, else a cruise missile on its air defence or a building. Only on a realm p may make war
  // on, with gold to spare (the price one and a half times over). Returns true when something went.
  AI.prototype.langStrike = function (q) {
    const g = this.g, p = this.p, r = g.rng, T = g.ticks, L = G.LANG;
    if (!q || !q.alive || q.type === PT.BOT || g.friendly(p, q) || !g.mayWar(p, q) || T < g.immuneUntil || T < (this.strikeAt || 0)) return false;
    this.strikeAt = T + G.AI_STRIKE + r.int(0, G.AI_STRIKE);
    if (!g.knows(p, q) && p.gold >= L.spyCost * 3 && r.chance(3) && g.sendSpy(p, q) === '') return true;
    if (g.has(p, 'luft4') && p.gold >= g.cost(p, UT.BOMBER) * 1.5) {
      const t = this.strikeTile(q);
      if (t >= 0 && g.build(p, UT.BOMBER, t)) return true;
    }
    if (g.has(p, 'rak1') && p.gold >= g.cost(p, UT.CRUISE) * 1.5) {
      let t = -1;
      if (r.chance(2)) for (const u of q.units) if (u.type === UT.SAM && u.cls !== 2 && u.built) { t = u.tile; break; }
      if (t < 0) t = this.strikeTile(q);
      if (t >= 0 && g.build(p, UT.CRUISE, t)) return true;
    }
    return false;
  };

  AI.prototype.choose = function (list) {
    const g = this.g, p = this.p, r = g.rng, d = g.opts.difficulty;
    const foes = list.filter(function (q) { return !g.friendly(p, q) && !g.truce(p, q) && g.mayWar(p, q); });   // truce, mayWar: «Langes Spiel» (just made peace; not free yet)
    // strike back at the heaviest attack against us
    let top = null, best = p.troops * (g.lang ? 1 / (G.LANG.guard + 1) : 0.05);   // («Langes Spiel»: smaller ones the home guard deals with)
    for (const a of p.inc) if (a.active && a.troops > best && foes.indexOf(a.a) >= 0) { best = a.troops; top = a; }
    if (top) { this.hit = top; return top.a; }
    // stand by an ally who is being attacked by one of our neighbours
    for (const e of p.allies) {
      for (const a of g.players[e[0]].inc) if (a.active && foes.indexOf(a.a) >= 0 && r.chance(2)) return a.a;
    }
    // easy prey first: the most thinly held bot next door
    let bot = null, dens = Infinity;
    for (const q of foes) {
      if (q.type !== PT.BOT) continue;
      const v = q.troops / Math.max(1, q.tiles);
      if (v < dens) { dens = v; bot = q; }
    }
    if (bot) return bot;
    let hated = null, hv = -50;
    for (const q of foes) { const v = g.relation(p, q); if (v < hv) { hv = v; hated = q; } }
    if (hated) return this.tooStrong(hated) ? null : hated;   // (null: nobody instead, not somebody weaker; else the small realms fall much faster)
    // otherwise the weakest neighbour or a random one; an ally is only attacked after a rare betrayal
    const byTroops = function (a, b) { return a.troops - b.troops; };
    list.sort(byTroops); foes.sort(byTroops);
    let q = r.chance(2) ? list[0] : r.pick(list);
    if (this.tooStrong(q)) return null;
    if (g.friendly(p, q)) {
      const careful = q.type === PT.HUMAN && d < 2 && !g.isTraitor(q);
      if (r.chance(careful ? 200 : 50)) { g.breakAlliance(p, q); return q; }
      if (!foes.length) return null;
      q = r.chance(2) ? foes[0] : r.pick(foes);
    } else if (g.truce(p, q)) {
      if (!foes.length) return null;
      q = r.pick(foes);
    }
    // on the lower levels nations mostly leave the human alone unless provoked
    if (q.type === PT.HUMAN && !g.isTraitor(q) && d < 2 && !r.chance(d === 0 ? 8 : 4)) {
      const others = foes.filter(function (o) { return o.type !== PT.HUMAN; });
      q = others.length ? r.pick(others) : null;
    }
    if (q && !g.mayWar(p, q)) q = foes.length ? r.pick(foes) : null;   // «Langes Spiel»: not free yet (src/04c_lang.js)
    return q && this.tooStrong(q) ? null : q;
  };

  AI.prototype.embargoes = function () {
    const g = this.g, p = this.p;
    for (const e of p.rel) if (e[1] < -50) p.embargo.add(e[0]);
    for (const id of p.embargo) if (g.relation(p, g.players[id]) > -20) p.embargo.delete(id);
  };

  // ---------- picking tiles ----------
  AI.prototype.tileOf = function (q, inner) {
    const g = this.g, r = g.rng, W = g.W;
    if (q.x1 < q.x0) return -1;
    for (let i = 0; i < 40; i++) {
      const t = r.int(q.y0, q.y1 + 1) * W + r.int(q.x0, q.x1 + 1);
      if (g.owner[t] === q.id && (!inner || !q.border.has(t))) return t;
    }
    return -1;
  };
  AI.prototype.coastTile = function () {
    const g = this.g, r = g.rng, shore = g.map.shore;
    let pick = -1, n = 0;
    for (const t of this.p.border) {
      if (shore[t] !== 1 || g.portWater(t) < 0) continue;
      n++;
      if (r.next() * n < 1) pick = t;
    }
    return pick;
  };
  AI.prototype.frontTile = function (enemy) {
    const g = this.g, r = g.rng, own = g.owner, W = g.W, H = g.H, id = enemy.id;
    let pick = -1, n = 0;
    for (const t of this.p.border) {
      const x = t % W, y = (t - x) / W;
      if (!((x > 0 && own[t - 1] === id) || (x < W - 1 && own[t + 1] === id) ||
            (y > 0 && own[t - W] === id) || (y < H - 1 && own[t + W] === id))) continue;
      n++;
      if (r.next() * n < 1) pick = t;
    }
    return pick;
  };
  // From a border tile step towards the middle of the own realm, up to `far` tiles; the last own
  // tile off the border on the way (or the start, if there is none).
  AI.prototype.inland = function (t, far) {
    const g = this.g, p = this.p, W = g.W, own = g.owner;
    const x0 = t % W, y0 = (t - x0) / W, cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2;
    const dx = cx - x0, dy = cy - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return t;
    let best = t;
    for (let k = 1; k <= Math.min(far, len); k++) {
      const x = Math.round(x0 + dx / len * k), y = Math.round(y0 + dy / len * k), u = y * W + x;
      if (x < 0 || y < 0 || x >= W || y >= g.H || own[u] !== p.id) break;
      if (!p.border.has(u)) best = u;
    }
    return best;
  };
  AI.prototype.nearOwn = function (t, rad) {
    const g = this.g, p = this.p, W = g.W, H = g.H, x0 = t % W, y0 = (t / W) | 0;
    for (let ring = 0; ring <= 2; ring++) {
      const rr = rad * ring / 2;
      for (let k = 0; k < 12; k++) {
        const x = Math.round(x0 + Math.cos(k * 0.5236) * rr), y = Math.round(y0 + Math.sin(k * 0.5236) * rr);
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const o = g.owner[y * W + x];
        if (o && (o === p.id || p.allies.has(o))) return true;
        if (!ring) break;
      }
    }
    return false;
  };

  // Round 10 (doku/pixel-auftrag.md, point 18): a port on the sea, not on a lake. Its water is a body
  // (map.wcomp) at least 5 % as large as the largest of the map: the oceans and the seas joined to them;
  // a lake (Caspian Sea included on the Earth) is not. A bot builds warships only at such ports.
  const SEA_MIN = new WeakMap();
  G.seaPort = function (g, u) {
    const m = g.map, c = u && u.water >= 0 ? m.wcomp[u.water] : 0;
    if (!c) return false;
    let min = SEA_MIN.get(m);
    if (min === undefined) { let mx = 0; for (let i = 1; i < m.wsize.length; i++) if (m.wsize[i] > mx) mx = m.wsize[i]; min = mx * 0.05; SEA_MIN.set(m, min); }
    return m.wsize[c] >= min;
  };

  // An own tile at a comfortable rail distance from the given one.
  AI.prototype.tileNear = function (tile) {
    const g = this.g, p = this.p, W = g.W, H = g.H, r = g.rng, d = g.R.structDist;
    const cx = tile % W, cy = (tile / W) | 0;
    for (let i = 0; i < 30; i++) {
      const a = r.next() * 6.2832, k = d * (1.3 + r.next() * 2);
      const x = Math.round(cx + Math.cos(a) * k), y = Math.round(cy + Math.sin(a) * k);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const t = y * W + x;
      if (g.owner[t] === p.id && !p.border.has(t) && !g.structNear(t, d)) return t;
    }
    return -1;
  };

  // An own inland tile free for a building, at most `reach` tiles from the given one.
  AI.prototype.tileBeside = function (tile, reach) {
    const g = this.g, p = this.p, W = g.W, H = g.H, r = g.rng, d = g.R.structDist;
    const cx = tile % W, cy = (tile / W) | 0;
    for (let i = 0; i < 30; i++) {
      const a = r.next() * 6.2832, k = d + r.next() * Math.max(1, reach - d);
      const x = Math.round(cx + Math.cos(a) * k), y = Math.round(cy + Math.sin(a) * k);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const t = y * W + x;
      if (g.owner[t] === p.id && !p.border.has(t) && !g.structNear(t, d)) return t;
    }
    return -1;
  };

  // ---------- building ----------
  AI.prototype.construct = function () {
    const g = this.g, p = this.p, r = g.rng, c = p.cnt, d = g.opts.difficulty;
    const can = function (t, margin) { return p.gold >= g.cost(p, t) * (margin || 1); };
    if (g.res && g.digAuto(p)) return;              // version «Rohstoffe»: a nation works its deposits too
    // «Langes Spiel»: airfields are silos of class 1 and do not count as silos here
    const fields = g.lang ? p.units.filter(function (u) { return u.type === UT.SILO && u.cls === 1; }).length : 0;
    let fieldLv = 0;   // (c counts levels: an airfield may have more than one, 25.12.2026)
    if (fields) for (const u of p.units) if (u.type === UT.SILO && u.cls === 1) fieldLv += u.level;
    if (c[UT.PORT] < 1 && can(UT.PORT)) {
      const t = this.coastTile();
      if (t >= 0 && g.build(p, UT.PORT, t)) return;
    }
    if (c[UT.CITY] < [2, 4, 8, 12][d] && can(UT.CITY)) {
      const t = this.tileOf(p, true);
      if (t >= 0 && g.build(p, UT.CITY, t)) return;
    }
    if (c[UT.CITY] >= 1 && c[UT.FACTORY] < [1, 2, 3, 4][d] && c[UT.FACTORY] <= c[UT.CITY] && can(UT.FACTORY, 1.3)) {
      const cities = p.units.filter(function (u) { return u.built && G.isStation(u.type); });
      const t = cities.length ? this.tileNear(r.pick(cities).tile) : -1;
      if (t >= 0 && g.build(p, UT.FACTORY, t)) return;
    }
    // «Langes Spiel», plan 4 step 2: a silo early, right after the first cities and factories, so
    // that a war can start from afar (cruise missiles, langStrike); until then nations had none
    // before minute 16 or so (median gold 0.1 to 1.7M, measured 16.12.2026)
    if (g.lang && c[UT.SILO] - fieldLv < 1 && c[UT.CITY] >= 2 && g.has(p, 'rak1') && can(UT.SILO, 1.1)) {
      const t = this.tileOf(p, true);
      if (t >= 0 && g.build(p, UT.SILO, t)) return;
    }
    // later, with a fleet already afloat and gold to spare: now and then a battleship
    if (c[UT.WARSHIP] >= 2 && p.gold >= 3e6 && p.gold >= g.cost(p, UT.WARSHIP) * G.SHIP_CLASS[1].cost * 1.5 && r.chance(6)) {
      const ports = p.units.filter(function (u) { return u.type === UT.PORT && u.built && G.seaPort(g, u); });   // (round 10: no warships in lakes)
      if (ports.length && g.build(p, UT.WARSHIP, r.pick(ports).water, 1)) return;
    }
    // «Langes Spiel»: with a fleet afloat, now and then a submarine, and a few mines before the ports
    if (g.lang && c[UT.WARSHIP] >= 2 && g.has(p, 'ub1') && p.gold >= g.cost(p, UT.WARSHIP) * G.SHIP_CLASS[2].cost && r.chance(4)) {
      const ports = p.units.filter(function (u) { return u.type === UT.PORT && u.built && G.seaPort(g, u); });   // (round 10: no warships in lakes)
      if (ports.length && g.build(p, UT.WARSHIP, r.pick(ports).water, 2)) return;
    }
    if (g.lang && c[UT.PORT] >= 1 && (c[UT.MINE] | 0) < 6 && g.has(p, 'mine') && p.gold >= 1e6 && r.chance(8)) {
      const ports = p.units.filter(function (u) { return u.type === UT.PORT && u.built; });
      if (ports.length && g.build(p, UT.MINE, this.mineSpot(p, r.pick(ports)))) return;
    }
    if (c[UT.PORT] >= 1 && c[UT.WARSHIP] < Math.min(3, c[UT.PORT]) && can(UT.WARSHIP, 1.5) && r.chance(3)) {
      const ports = p.units.filter(function (u) { return u.type === UT.PORT && u.built && G.seaPort(g, u); });   // (round 10: no warships in lakes)
      if (ports.length && g.build(p, UT.WARSHIP, r.pick(ports).water)) return;
    }
    // its fighters come with level G.LANG.jagdFrom (25.12.2026)
    if (g.lang && fields && p.gold >= 3e6 && r.chance(3)) {
      const f = p.units.find(function (u) { return u.type === UT.SILO && u.cls === 1 && u.built && u.level < G.LANG.jagdFrom && g.canUpgrade(p, u); });
      if (f && g.upgrade(p, f)) return;
    }
    // «Langes Spiel», plan 4 step 2: an airfield (silo class 1); it
    // sends them against bombers and missiles, and later the own bombers (langStrike)
    if (g.lang && fields < (d >= 2 ? 2 : 1) && c[UT.SILO] - fieldLv >= 1 && c[UT.CITY] >= 2 && p.gold >= G.LANG.fieldCost * 1.3 && r.chance(3)) {
      const t = this.tileOf(p, true);
      if (t >= 0 && g.build(p, UT.SILO, t, 1)) return;
    }
    // every nation gets a silo, richer ones more of them and with more missiles per load
    if (c[UT.SILO] - fieldLv < 1 + (d >= 2 ? 1 : 0) && can(UT.SILO, 1.2)) {
      const t = this.tileOf(p, true);
      if (t >= 0 && g.build(p, UT.SILO, t)) return;
    }
    if (c[UT.SILO] - fieldLv >= 1 && p.gold >= 4e6 && c[UT.SILO] - fieldLv < 2 + 2 * d) {
      const silo = p.units.find(function (u) { return u.type === UT.SILO && !u.cls && u.built && g.canUpgrade(p, u); });
      if (silo && g.upgrade(p, silo)) return;
    }
    // «Langes Spiel»: a missile defence first, then an air defence against cruise missiles
    if (d >= 1 && c[UT.SAM] < (g.lang ? 2 : 1) && c[UT.CITY] > 0 && can(UT.SAM, 1.2)) {
      const t = this.tileOf(p, true);
      if (t >= 0 && g.build(p, UT.SAM, t, g.lang && c[UT.SAM] === 0 ? 1 : 0)) return;
    }
    if (c[UT.PORT] >= 1 && c[UT.PORT] < 2 + d && c[UT.CITY] >= 2 && can(UT.PORT, 2) && r.chance(4)) {
      const t = this.coastTile();
      if (t >= 0 && g.build(p, UT.PORT, t)) return;
    }
    if (c[UT.DEFENSE] < 3 && can(UT.DEFENSE)) {
      let worst = null;
      for (const a of p.inc) if (a.active && a.troops > p.troops * 0.25 && (!worst || a.troops > worst.troops)) worst = a;
      if (worst) {
        // not on the border itself (it fell at once): a little way inland, towards the middle of the
        // realm, about two radii (measured: 83 % of the posts fell within 30 s, now 57 %) (28.11.2026)
        const f = this.frontTile(worst.a), t = f >= 0 ? this.inland(f, Math.round(g.R.defense * 2)) : -1;
        if (t >= 0) g.build(p, UT.DEFENSE, t);
      }
    }
    // a richer economy: now and then a level more for a port or a city, the lowest first and ports
    // before cities (a port's level brings the larger merchants, see G.HAFEN). Until 23.11.2026
    // nations never raised a port above level 1, so their trade never grew.
    if (p.gold >= 2.5e6 && r.chance(2)) {   // only with gold to spare: below that it saves for silos and the like
      let best = null, bk = Infinity;
      for (const u of p.units) {
        if ((u.type !== UT.PORT && u.type !== UT.CITY) || !g.canUpgrade(p, u)) continue;
        const k = u.level * (u.type === UT.PORT ? 1 : 3);
        if (k < bk) { bk = k; best = u; }
      }
      if (best && p.gold >= g.upCost(p, best) * 1.3 && g.upgrade(p, best)) return;
    }
  };

  // ---------- going to sea ----------
  AI.prototype.boat = function () {
    const g = this.g, p = this.p, r = g.rng, map = g.map, W = g.W, H = g.H, d = g.opts.difficulty;
    if (p.boats >= 2) return false;
    const s = this.coastTile();
    if (s < 0) return false;
    const sx = s % W, sy = (s / W) | 0, reach = g.R.boatBox * 1.5;
    for (let i = 0; i < 14; i++) {
      const ang = r.next() * 6.2832, cx = Math.cos(ang), cy = Math.sin(ang);
      let sea = false;
      for (let k = 2; k < reach; k++) {
        const x = Math.round(sx + cx * k), y = Math.round(sy + cy * k);
        if (x < 0 || y < 0 || x >= W || y >= H) break;
        const t = y * W + x, o = g.owner[t];
        if (!map.land[t]) { sea = true; continue; }
        if (!sea) { if (o === p.id) continue; break; }
        if (o === p.id) break;
        if (o) {
          const q = g.players[o];
          if (g.friendly(p, q)) break;
          if (q.type !== PT.BOT && d < 2 && g.relation(p, q) > -50) break;
          if (this.seaCap(q, 1) < 1) break;
        }
        const plan = g.boatPlan(p, t);
        if (plan && this.sail(plan, p.troops / 5)) return true;
        break;
      }
    }
    return false;
  };

  // ---------- missiles ----------
  // Whom to bomb: anybody who is not a bot or a friend, wherever they live (a bomb has no range).
  // The more a nation dislikes someone, and the bigger and more human they are, the likelier the choice.
  AI.prototype.nukeTarget = function () {
    const g = this.g, p = this.p, r = g.rng;
    let best = null, bs = -Infinity;
    for (let i = 1; i < g.players.length; i++) {
      const o = g.players[i];
      if (!o || o === p || !o.alive || o.type === PT.BOT || g.friendly(p, o) || g.truce(p, o) || !g.mayWar(p, o)) continue;
      const s = -g.relation(p, o) + o.tiles / Math.max(1, g.map.landTiles) * 150 + (o.type === PT.HUMAN ? 25 : 0) + r.next() * 40;
      if (s > bs) { bs = s; best = o; }
    }
    return best;
  };
  // Called every turn of a nation: now and then pick a target and fire a small volley. A nation
  // waits G.NUKE_PAUSE ticks between volleys (twice as long on the easiest level) and fires at
  // most G.NUKE_VOLLEY bombs, so the sky does not fill up with bombs (doku/openfront-abgleich.md).
  AI.prototype.nuke = function () {
    const g = this.g, p = this.p, r = g.rng, d = g.opts.difficulty;
    if (p.cnt[UT.SILO] < 1 || g.ticks < g.immuneUntil || g.ticks - g.playStart < G.NUKE_PEACE) return;
    if (g.ticks - (p.nukeAt === undefined ? -1e9 : p.nukeAt) < G.NUKE_PAUSE * (d === 0 ? 2 : 1)) return;
    if (this.mirvLate()) return;
    if (!r.chance(2)) return;
    const q = this.nukeTarget();
    if (!q) return;
    p.nukeAt = g.ticks;
    const n = d >= 2 ? G.NUKE_VOLLEY + 1 : G.NUKE_VOLLEY;
    // the first bomb always flies, each further one only every other time
    for (let i = 0; i < n; i++) if ((i > 0 && !r.chance(2)) || !this.strikeFromAir(q)) break;
  };
  // Late in the game, now and then, a MIRV on one of the three biggest realms. Only from
  // G.MIRV_LATE ticks of play on, not on the easiest level, with a chance of 1 in G.MIRV_RARE per
  // turn of a nation, and at most one MIRV of all nations together every G.MIRV_PAUSE ticks.
  // Returns true when one flew.
  AI.prototype.mirvLate = function () {
    const g = this.g, p = this.p, r = g.rng;
    if (g.opts.difficulty === 0 || g.ticks - g.playStart < G.MIRV_LATE) return false;
    if (g.ticks - (g.mirvAt === undefined ? -1e9 : g.mirvAt) < G.MIRV_PAUSE || !r.chance(G.MIRV_RARE)) return false;
    const big = [];
    for (const q of g.players) if (q && q.alive && q !== p && q.type !== PT.BOT && !g.friendly(p, q)) big.push(q);
    big.sort(function (a, b) { return b.tiles - a.tiles || a.id - b.id; });
    if (!big.length) return false;
    const q = big[r.int(0, Math.min(3, big.length))], t = this.tileOf(q, false);
    if (t < 0 || !g.build(p, UT.MIRV, t)) return false;
    g.mirvAt = g.ticks; p.nukeAt = g.ticks;
    return true;
  };
  // Returns true when a missile was launched.
  AI.prototype.strikeFromAir = function (q) {
    const g = this.g, p = this.p, r = g.rng, d = g.opts.difficulty, W = g.W;
    if (q.type === PT.BOT || p.cnt[UT.SILO] < 1 || g.friendly(p, q) || g.ticks < g.immuneUntil) return false;
    // now and then knock out an air defence first, so the big bombs get through (not every time:
    // a nation that always aims at the air defence is too easy to read, doku/openfront-abgleich.md)
    if (q.cnt[UT.SAM] > 0 && p.gold >= 1.5e6 && r.chance(5)) {
      const s = q.units.find(function (u) { return u.type === UT.SAM && u.built; });
      if (s && g.build(p, UT.CRUISE, s.tile)) return true;
    }
    let type = -1;
    if (d >= 2 && p.gold >= 6e6 && q.tiles > 3000) type = UT.HYDRO;   // a MIRV only late, see mirvLate
    else if (p.gold >= 1e6) type = UT.ATOM;
    if (type < 0) return false;
    const rad = type === UT.HYDRO ? g.R.hydroOut : g.R.atomOut;
    // one bomb in three just falls on the land somewhere; the others aim where most buildings are
    const cands = [], onLand = r.chance(3);
    if (!onLand) for (const u of q.units) if (u.type <= UT.CLOAK) cands.push(u.tile);
    for (let i = 0; i < 8; i++) { const t = this.tileOf(q, false); if (t >= 0) cands.push(t); }
    let best = -1, bs = -1;
    for (const t of cands) {
      if (type !== UT.MIRV && this.nearOwn(t, rad + 3)) continue;
      const x = t % W, y = (t / W) | 0;
      let s = r.next();
      if (!onLand) for (const u of q.units) {
        if (u.type > UT.CLOAK) continue;
        if ((u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) <= rad * rad) s += 1;
      }
      if (s > bs) { bs = s; best = t; }
    }
    return best >= 0 && !!g.build(p, type, best);
  };
  // Nobody left to fight over land: pick a rival across the water, bomb it and land troops there.
  AI.prototype.rival = function () {
    const g = this.g, p = this.p, d = g.opts.difficulty;
    let q = null, hv = -50;
    for (const e of p.rel) {
      const o = g.players[e[0]];
      if (o && o.alive && !g.friendly(p, o) && e[1] < hv) { hv = e[1]; q = o; }
    }
    if (q) return q;
    for (let i = 1; i < g.players.length; i++) {
      const o = g.players[i];
      if (!o.alive || o === p || g.friendly(p, o)) continue;
      if (o.type === PT.HUMAN && d < 2 && !g.isTraitor(o)) continue;
      if (!q || o.tiles > q.tiles) q = o;
    }
    return q;
  };
  AI.prototype.overseas = function () {
    const g = this.g, p = this.p, r = g.rng;
    const q = this.rival();
    if (!q) { if (r.chance(4)) this.boat(); return; }
    if (p.boats >= 2 || !r.chance(2) || p.troops / g.maxTroops(p) < this.trigger * 0.8) return;
    if (this.seaCap(q, 1) < 1) { if (r.chance(3)) this.boat(); return; }   // a person across the water gets a rest
    for (let i = 0; i < 12; i++) {
      const t = this.tileOf(q, false);
      if (t < 0) break;
      const plan = g.boatPlan(p, t);
      if (plan) { this.sail(plan, p.troops / 4); return; }
    }
    if (r.chance(3)) this.boat();
  };

  // Answer to an alliance request (or to a request to renew one).
  AI.prototype.decide = function (from, renew) {
    const g = this.g, p = this.p;
    if (g.isTraitor(from)) return false;
    if (p.type === PT.BOT) return true;
    if (g.relation(p, from) < 0) return false;
    for (const a of from.out) if (a.active && a.tid === p.id) return false;
    if (renew) return true;
    if (from.troops > p.troops * 3) return true;
    if (from.type === PT.HUMAN) return from.allies.size < 4;
    // computer players keep few alliances among themselves and do not ally with easy prey
    return from.allies.size < 2 && p.allies.size < 2 && from.troops > p.troops * 0.5;
  };

  G.AI = AI;
})(globalThis.G = globalThis.G || {});
