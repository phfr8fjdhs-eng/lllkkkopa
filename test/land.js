// Who owns how much land and gold, minute by minute: a whole round on the Earth as the pixel page starts
// it («Langes Spiel», cells, 600 bots, all nations), with a scripted player (the one of test/durchspielen.js).
// Without a browser, no worker, so the numbers are the rules alone.
//   node --max-old-space-size=4096 test/land.js [minutes=60] [seed=7] [bots=600]
//   SPIELER=stark a player who plays well (default: the plain one)
//   REWORK=0 the switch off, FREI=1 a start with much free land around, SETS='{"growBots":2}' numbers of G.LANG for this run,
//   KURVE=<file.json> the incomes and spendings for test/geldkurve.js
//   OHNE=0|1|ich: every second nation (or only the player) gets nothing from areas with oil and steel, to compare them with the others
//   DIFF=0..3 difficulty, ROOT=<worktree> another state of the code
const fs = require('fs'), path = require('path');
const root = path.resolve(process.env.ROOT || path.join(__dirname, '..'));
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js']) if (fs.existsSync(path.join(root, 'src', f))) require(path.join(root, 'src', f));
const G = globalThis.G, UT = G.UT, PT = G.PT;
const sharp = require(process.env.SHARP || '/opt/npm-tools/node_modules/sharp');
const MIN = +(process.argv[2] || 60), SEED = +(process.argv[3] || 7), BOTS = +(process.argv[4] || 600);
Object.assign(G.LANG, JSON.parse(process.env.SETS || '{}'));
if (process.env.PATCH) new Function('G', process.env.PATCH)(G);   // PATCH: code run before the game, to try a rule
async function gray(b64) {
  const r = await sharp(Buffer.from(b64, 'base64'), { limitInputPixels: false }).raw().toBuffer({ resolveWithObject: true });
  const ch = r.info.channels, n = r.info.width * r.info.height, out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = r.data[i * ch];
  return out;
}
(async () => {
  const def = JSON.parse(fs.readFileSync(path.join(root, 'build', 'erde.json'), 'utf8'));
  const map = G.buildWorld(def, await gray(def.png), await gray(def.mag), await gray(def.hgt), { isles: true });
  if (G.attachSites) { const l = JSON.parse(fs.readFileSync(path.join(root, 'build', 'laender.json'), 'utf8')); G.attachSites(map, l, await gray(l.png)); }
  const g = new G.Game(map, { seed: SEED, bots: BOTS, difficulty: +(process.env.DIFF || 1), spawnTicks: 50, nations: true, lang: true, zellen: true, rework: process.env.REWORK !== '0', pixel: true, kampf: 'grenzland', pfeile: true, bahn: true, hafen: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] });
  // the start: middle of Europe, or of many tiles the one with most free land around
  const W = g.W; let best = -1;
  if (process.env.FREI) {
    let q = SEED * 31 + 7, top = -1;
    for (let k = 0; k < 4000; k++) {
      q = (q * 1103515245 + 12345) % 2147483648; const t = Math.floor(q / 2147483648 * g.N);
      if (!g.canSpawnAt(t) || map.shore[t] || map.coldOf(t) > 1.2) continue;
      const x = t % W, y = (t - x) / W; let n = 0;
      for (let dy = -48; dy <= 48; dy += 4) for (let dx = -48; dx <= 48; dx += 4) { const u = (y + dy) * W + x + dx; if (y + dy >= 0 && y + dy < g.H && map.land[u] && !g.owner[u]) n++; }
      if (n > top) { top = n; best = t; }
    }
  } else {
    const x0 = Math.round((9.2 - G.EARTH_LON0) / 360 * W);
    for (let y = Math.round(g.H * 0.2); y < g.H * 0.5 && best < 0; y++) for (let dx = 0; dx < 60 && best < 0; dx += 3) { const t = y * W + x0 + dx; if (g.canSpawnAt(t) && !map.shore[t]) best = t; }
  }
  g.exec(g.human.id, { k: 'spawn', t: best });
  g.human.autoB = 1;   // (the computer that plays the person buys what is missing)
  // the scripted player: the same code as in test/durchspielen.js
  const src = fs.readFileSync(path.join(__dirname, 'durchspielen.js'), 'utf8');
  const think = src.slice(src.indexOf('S.think = () => {'), src.indexOf('// what a person reads'));
  const S = { turn: 0, orders: {}, deny: {} };
  let q = SEED * 7919 + 1;
  const rnd = (n) => { q = (q * 1103515245 + 12345) % 2147483648; return Math.floor(q / 2147483648 * n); };
  const order = (c) => { S.orders[c.k] = (S.orders[c.k] || 0) + 1; const why = g.exec(g.human.id, c); if (why) { const k = c.k + ': ' + why; S.deny[k] = (S.deny[k] || 0) + 1; } };
  G.debug = { game: g };
  const OHNE = process.env.OHNE, bar = (p) => !!OHNE && p.type !== PT.BOT && (OHNE === 'ich' ? p === g.human : p !== g.human && p.id % 2 === +OHNE);
  if (OHNE) {   // their factories there work like factories anywhere else; whoever takes one has the area again
    const tick0 = g.tick, all = [];
    g.tick = function () {
      const r = tick0.apply(this, arguments);
      if (g.phase !== 'play') return r;
      for (const u of g.units) if (u.type === UT.FACTORY && u.site !== undefined) { if (u.site0 === undefined) u.site0 = u.site; u.site = u.site0 >= 0 && bar(u.owner) && map.sites[u.site0].good !== 'lux' ? -1 : u.site0; }
      const m = (g.ticks - g.playStart) / 600; if (!all.length) for (const p of g.players) if (p && p.type !== PT.BOT && p !== g.human) all.push(p);
      if (m % (process.env.ALLE || 20) === 0 && m > 0) for (const b of [true, false]) {
        const l = all.filter((p) => bar(p) === b), live = l.filter((p) => p.alive), inc = live.map((p) => (p.income || 0) * 60 / 1e6).sort((x, y) => x - y);
        console.log('VERGLEICH Min ' + m + (b ? ' ohne' : ' mit ') + ' Öl und Stahl: ' + live.length + ' von ' + l.length + ' leben, Land ' + (100 * live.reduce((n, p) => n + p.tiles, 0) / map.landTiles).toFixed(1) + ' %, Einkommen Mitte ' + (inc[inc.length >> 1] || 0).toFixed(0) + ', im Schnitt ' + (inc.reduce((n, v) => n + v, 0) / Math.max(1, inc.length)).toFixed(0) + ' Mio, Schiffe ' + live.reduce((n, p) => n + p.cnt[UT.WARSHIP], 0));
        const f = {}; for (const p of live) for (const k in p.finM || {}) f[k] = (f[k] || 0) + p.finM[k] / live.length / 1e6; console.log('          ' + Object.keys(f).sort((x, y) => Math.abs(f[y]) - Math.abs(f[x])).slice(0, 14).map((k) => k + ' ' + f[k].toFixed(1)).join(', ') + ' | Städte ' + (live.reduce((n, p) => n + p.cityLv, 0) / live.length).toFixed(1) + ' Fabriken ' + (live.reduce((n, p) => n + p.units.reduce((m0, u) => m0 + (u.type === UT.FACTORY ? u.level : 0), 0), 0) / live.length).toFixed(1) + ' Preise ' + JSON.stringify(g.mkP));
      }
      return r;
    };
  }
  new Function('S', 'G', 'rnd', 'order', think)(S, G, rnd, order);

  // SPIELER=stark: plays as a good person would: free land at once and all the time, then the weakest bots,
  // then nations it clearly outweighs, several at a time; every coin into cities, factories and ports
  if (process.env.SPIELER === 'stark') S.think = function () {
    const h = g.human, max = g.maxTroops(h), nb = g.neighbors(h), full = h.troops / max;
    const near = new Map();
    for (const b of h.border) for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < g.N && map.land[n] && g.owner[n] !== h.id && !near.has(g.owner[n])) near.set(g.owner[n], n);
    const on = (id) => h.out.some((a) => a.active && a.tid === id);
    const strike = (id, r) => order({ k: 'strike', t: near.get(id), r: Math.max(0.05, Math.min(0.8, r)) });
    for (const a of h.inc) if (a.active && near.has(a.a.id) && !on(a.a.id) && a.a.type !== PT.BOT && full > 0.15) { strike(a.a.id, a.troops * 1.3 / h.troops); break; }
    if (near.has(0) && !on(0) && full > 0.12) strike(0, 0.35);
    const foes = [...nb.ids].map((id) => g.players[id]).filter((p) => p.alive && near.has(p.id) && !on(p.id) && !g.friendly(h, p));
    const bots = foes.filter((p) => p.type === PT.BOT).sort((a, b) => a.troops - b.troops), nats = foes.filter((p) => p.type !== PT.BOT).sort((a, b) => a.troops - b.troops);
    const wars = h.out.filter((a) => a.active && a.tid).length, L = G.LANG, dear = h.gold < 60000;
    if (bots[0] && wars < 3 && full > 0.3 && h.troops * 0.5 > bots[0].troops * 1.4 && !dear) strike(bots[0].id, bots[0].troops * 1.8 / h.troops);
    else if (!bots.length && nats[0] && wars < 2 && full > 0.45 && h.troops * 0.6 > nats[0].troops * 1.3 && !dear && g.ticks >= g.immuneUntil) strike(nats[0].id, nats[0].troops * 1.6 / h.troops);
    const inner = () => { for (let k = 0; k < 60; k++) { const t = (h.y0 + rnd(h.y1 - h.y0 + 1)) * W + h.x0 + rnd(h.x1 - h.x0 + 1); if (g.owner[t] === h.id && !h.border.has(t)) return t; } return -1; };
    const c = h.cnt, cities = h.units.filter((u) => u.type === UT.CITY && u.built).sort((a, b) => b.level - a.level), need = g.uniNeed(h), unis = h.units.filter((u) => u.uni).length;
    const spare = h.gold - 80000;
    const site = cities.find((u) => !u.uni && u.level >= need.lv);
    if (unis < 1 && cities.length && !site) { if (spare > g.cost(h, UT.CITY)) order({ k: 'up', t: cities[0].tile, n: 1 }); } else if (unis < 1 && site) { if (spare > need.cost) order({ k: 'uni', t: site.tile }); } else {
      const want = c[UT.PORT] < 1 ? UT.PORT : c[UT.FACTORY] < Math.min(4, c[UT.CITY] * 0.7) ? UT.FACTORY : c[UT.PORT] < Math.min(5, c[UT.CITY] / 2) ? UT.PORT : UT.CITY;
      if (spare > g.cost(h, want)) {
        if (want === UT.CITY && cities.length >= 6) { const u = cities[cities.length - 1]; order({ k: 'up', t: u.tile, n: 1 }); }
        else { let t = -1; if (want === UT.PORT) { const sh = [...h.border].filter((b) => map.shore[b]); if (sh.length) t = sh[rnd(sh.length)]; else t = -2; } if (t === -1) t = inner(); if (t >= 0) order({ k: 'build', u: want, t: t }); else if (want === UT.PORT && spare > g.cost(h, UT.CITY)) { const v = inner(); if (v >= 0) order({ k: 'build', u: UT.CITY, t: v }); } }
      }
    }
    if (unis && (h.lab || []).length < unis) { const open = (g.eco ? G.TECH_ECO : G.TECH).filter((t) => !g.has(h, t.id) && !(h.lab || []).some((r) => r.id === t.id) && !g.techWhy(h, t.id)); if (open.length) order({ k: 'research', id: open[rnd(open.length)].id }); }
  };

  const den = map.landTiles, pc = (n) => (n / den * 100).toFixed(1).padStart(5), M = (v) => (v / 1e6).toFixed(1);
  const real = g.players.filter((p) => p && p.type !== PT.BOT), was = new Map(), st = new Map(), dead = [];
  for (const p of real) st.set(p.id, { inc: 0, out: 0, war: 0, loot: 0, base: 0, trade: 0, rail: 0 });
  // trade and railway: what the functions that pay give to the owner and the partner
  let inside = 0;   // tickTrain calls tickDelivery: only the outer one counts
  const src2 = (fn, key) => { const o = g[fn]; if (!o) return; g[fn] = function (u) { if (inside) return o.apply(this, arguments); inside = 1; const a = u.owner, b = u.tid ? g.players[u.tid] : null, a0 = a.gold, b0 = b ? b.gold : 0, r = o.apply(this, arguments), x = st.get(a.id), y = b && b !== a && st.get(b.id); if (x && a.gold > a0) x[key] += a.gold - a0; if (y && b.gold > b0) y[key] += b.gold - b0; inside = 0; return r; }; };
  src2('tickTrade', 'trade'); src2('tickCargo', 'trade'); src2('tickTrain', 'rail'); src2('tickDelivery', 'rail');
  const first = {}, t0 = Date.now();
  let deadSeen = new Set(), launches = {};
  let used = {}; const count = (fn, key, ok) => { const o = g[fn]; if (o) g[fn] = function () { const r = o.apply(this, arguments); if (ok(r, arguments)) used[key] = (used[key] || 0) + 1; return r; }; };
  count('raid', 'Fernangriffe', () => true); count('giveIn', 'nachgegeben', () => true); count('send', 'geschickt', (r) => !r); count('gather', 'gesammelt', (r) => !!r); count('capitulate', 'Kapitulationen', () => true);
  const addU = g.addUnit; g.addUnit = function (u) { if (u.type >= UT.ATOM && u.type !== UT.MINE && u.type !== UT.CARGO && u.type !== UT.WARHEAD) launches[G.UNAME[u.type]] = (launches[G.UNAME[u.type]] || 0) + 1; return addU.apply(this, arguments); };
  console.log('Land ' + den + ' Felder, ' + g.players.filter((p) => p && p.type === PT.BOT).length + ' Bots, ' + (real.length - 1) + ' Nationen, Startwert ' + SEED + (process.env.SETS ? ' ' + process.env.SETS : '') + (process.env.PATCH ? ' ' + process.env.PATCH : ''));
  const M0 = () => (g.ticks - g.playStart) / 600;
  let line = 1; const KU = [];
  for (let i = 0; i < 1e6 && M0() < MIN; i++) {
    for (const p of real) was.set(p.id, p.gold);
    g.tick(); g.dirtyN = 0; g.dirtyFlag.fill(0); g.events.length = 0;
    if (g.phase !== 'play') continue;
    for (const p of real) { const d = p.gold - was.get(p.id), s = st.get(p.id); if (d > 0) s.inc += d; else s.out -= d; if (p.alive) s.base += g.goldRate(p); }
    if (g.ticks % 20 === 0 && g.human.alive) S.think();
    if (g.ticks % 50 === 0) for (const p of real) {
      const s = p.tiles / den;
      for (const lim of [1, 2, 5, 10, 20]) if (s >= lim / 100 && !first[lim]) first[lim] = p.name + ' Min ' + M0().toFixed(1);
      if (!p.alive && !deadSeen.has(p.id) && M0() > 0.2) { deadSeen.add(p.id); dead.push(M0()); if (p === g.human) console.log('   >> Spieler ausgeschieden nach Min ' + M0().toFixed(1)); }
    }
    if (M0() < line && !g.winner) continue;
    const step = line < 6 ? 1 : line < 12 ? 2 : 4, m = line; line += step;
    const al = g.players.filter((p) => p && p.alive), nat = al.filter((p) => p.type !== PT.BOT).sort((a, b) => b.tiles - a.tiles), bot = al.filter((p) => p.type === PT.BOT);
    const sum = (l) => l.reduce((s, p) => s + p.tiles, 0), gold = nat.map((p) => p.gold).sort((a, b) => a - b), h = g.human;
    const span = m < 2 ? 1 : m <= 6 ? 1 : m <= 12 ? 2 : 4;
    console.log(`Min ${String(m).padStart(2)} | frei ${pc(den - sum(al))} % | Bots ${String(bot.length).padStart(3)} mit ${pc(sum(bot))} % | Reiche ${String(nat.length).padStart(2)} | Top 5 ${pc(sum(nat.slice(0, 5)))} % | Gold Mitte ${M(gold[gold.length >> 1])}, reichstes ${M(gold[gold.length - 1])} Mio | ${((Date.now() - t0) / 1000) | 0} s`);
    { // what all nations own together, and what they fired since the last line
      const n = {}, add = (k, v) => { n[k] = (n[k] || 0) + v; }; let far = 0, ships = 0;
      for (const p of nat) if (p !== h) for (const u of p.units) {
        if (u.type === UT.WARSHIP) { add(['Zerstörer', 'Schlachtschiffe', 'U-Boote', 'Träger', 'Abwehrschiffe', 'Radarschiffe'][u.cls || 0], 1); ships++; const pt = g.portNear(p, u.tile); if (!pt || Math.hypot(pt.x - u.x, pt.y - u.y) > 150 * g.S) far++; }
        else if (u.type <= UT.CLOAK) { const k = u.type === UT.SILO && u.cls ? 'Flugplatz' : u.type === UT.SAM ? ['Flugabwehr', 'Raketenabwehr', 'Radar'][u.cls || 0] : (G.UNAME[u.type] || u.type).replace('\u00AD', ''); add(k, 1); add(k + '-Stufen', u.level); }
      }
      console.log('      Nationen: ' + Object.keys(n).filter((k) => !/-Stufen/.test(k)).sort((a, b) => n[b] - n[a]).map((k) => k + ' ' + n[k] + (n[k + '-Stufen'] > n[k] ? ' (Stufen ' + n[k + '-Stufen'] + ')' : '')).join(', ') + ' | Schiffe weg von daheim ' + far + '/' + ships + ' | gestartet ' + JSON.stringify(launches));
    }
    const show = nat.slice(0, 4); if (h.alive && !show.includes(h)) show.push(h);
    for (const p of show) {
      const s = st.get(p.id), loot = (p.lootTotal || 0) - s.loot, war = (p.warSum || 0) - s.war;
      console.log(`      ${(p.name + (p === h ? ' *' : '')).slice(0, 18).padEnd(18)} ${pc(p.tiles)} % Gold ${M(p.gold).padStart(7)} | pro Min +${M(s.inc / span)} (Grund ${M(s.base / span)}, Beute ${M(loot / span)}, Handel ${M(s.trade / span)}, Bahn ${M(s.rail / span)}) −${M(s.out / span)} (Krieg ${M(war / span)}) | Truppen ${(p.troops / 1e4).toFixed(0)}K von ${(g.maxTroops(p) / 1e4).toFixed(0)}K | St ${p.cityLv} Fa ${p.cnt[UT.FACTORY]} Ha ${p.cnt[UT.PORT]} Schiffe ${p.cnt[UT.WARSHIP]} Forsch ${(g.eco ? G.TECH_ECO : G.TECH).filter((t) => g.has(p, t.id)).length}`);
    }
    if (g.eco) {   // «Rework»: income by kind (Mio a minute), stores, arms (src/04d_welt.js)
      const T5 = nat.map((p) => p.income * 60 / 1e6).sort((a, b) => a - b), q = (k) => (T5[Math.floor((T5.length - 1) * k)] || 0).toFixed(1);
      console.log('      Einkommen Mio/min: arm ' + q(0.1) + ' Mitte ' + q(0.5) + ' reich ' + q(0.9) + ' höchstes ' + q(1) + ' | Preise ' + JSON.stringify(g.mkP) + ' Verträge ' + g.deals.length + ' Panzer ' + nat.reduce((s, p) => s + (p.tank || 0), 0).toFixed(0) + ' Handelsschiffe ' + g.tradeCount + ' Kapitulationen ' + (g.capits || 0));
      for (const p of show.concat(nat.slice().sort((a, b) => b.income - a.income).slice(0, 2))) { const f = p.finM || {}, pl = [0, 0, 0]; for (const u of p.units) if (u.air) { pl[0] += u.air[26]; pl[1] += u.air[23]; pl[2] += u.air[24]; }
        console.log('        ' + p.name.slice(0, 14).padEnd(14) + ' ' + (p.income * 60 / 1e6).toFixed(1).padStart(5) + '/min | ' + Object.keys(f).filter((k) => Math.abs(f[k]) > 5e4).map((k) => k + ' ' + (f[k] / 1e6).toFixed(1)).join(', ') + ' | Stufen ' + p.cnt[UT.CITY] + '/' + p.cnt[UT.FACTORY] + '/' + p.cnt[UT.PORT] + ' Schiffe ' + p.cnt[UT.WARSHIP] + ' Jäger ' + pl[0] + ' Bomber ' + pl[1] + '+' + pl[2] + ' Panzer ' + (p.tank || 0).toFixed(0) + ' Technik ' + (p.techN | 0) + ' Wille ' + (p.will === undefined ? 100 : p.will | 0)); }
    }
    if (g.eco && process.env.KURVE) {   // for test/geldkurve.js: incomes, what the money went into, projects, what a realm owns
      const I = nat.map((p) => p.income * 60).sort((a, b) => a - b), at = (k) => Math.round(I[Math.floor((I.length - 1) * k)] || 0), out = {}, mid = {};
      for (const p of nat) for (const k in p.finM || {}) { const v = p.finM[k]; if (v < 0) out[k] = (out[k] || 0) - v; else mid[k] = (mid[k] || 0) + v; }
      const own = (f) => nat.reduce((s, p) => s + p.units.filter(f).length, 0) / nat.length, rich = nat.slice().sort((a, b) => b.income - a.income)[0];
      KU.push({ m, n: nat.length, inc: [at(0.1), at(0.5), at(0.9), at(1)], out, src: mid, lv: nat.map((p) => p.cnt[UT.CITY] + p.cnt[UT.FACTORY] + p.cnt[UT.PORT]).sort((a, b) => a - b)[nat.length >> 1], city: nat.map((p) => p.cityLv).sort((a, b) => a - b)[nat.length >> 1], level: Math.round(nat.map((p) => g.ecoLevel(p)).sort((a, b) => a - b)[nat.length >> 1]),
        top: nat[0].tiles / den, wars: nat.filter((p) => g.warsOf(p).some((q) => q.type !== PT.BOT)).length, ships: own((u) => u.type === UT.WARSHIP), flak: own((u) => u.type === UT.SAM && u.cls !== 2), silo: own((u) => u.type === UT.SILO && !u.cls), field: own((u) => G.isField(u)),
        tech: nat.reduce((s, p) => s + Object.keys(p.tech || {}).filter((k) => p.tech[k] === 1 && k[0] === 'L').length, 0) / nat.length, rich: rich.name, era: g.eraN, dead: dead.length });
      fs.writeFileSync(process.env.KURVE, JSON.stringify({ seed: SEED, win: g.winner ? M0() : 0, rows: KU }));
    }
    if (g.eco && g.lineLv) {   // plan 8: who uses the new things now, and how often since the last line
      const c = (f) => nat.filter((p) => p !== h && f(p)).length, fit = {}; let gun = 0, cas = 0, gr = 0; for (const p of nat) if (p !== h) { for (const u of p.units) if (u.air) cas += u.air[UT.CAS] | 0; gr += p.gr ? p.gr.length / 3 : 0; for (const u of p.units) { if (u.fit) fit[u.fit] = (fit[u.fit] || 0) + 1; if (u.type === UT.SAM && u.cls === 3) gun++; } }
      if (g.kindsDone) { const k = [0, 0, 0, 0, 0, 0, 0]; for (const p of nat) k[g.kindsDone(p, '').length]++; console.log('      Ganz ausgebaut: 0 bis 6 Arten ' + k.join('/') + ' Reiche | Stellvertreterkriege ' + (g.pxw || []).length + ' | Weltmarkt ' + (g.mkE ? g.mkE.text : 'ruhig') + ' | Angebot/Nachfrage ' + ['oel', 'stahl', 'elek'].map((k) => (g.mkS[k] / 1e6).toFixed(0) + '/' + (g.mkD[k] / 1e6).toFixed(0)).join(' ') + ' | Helfer ' + JSON.stringify(g.pxN || {}) + ' | ohne Öl ' + nat.filter((p) => g.dry(p)).length + ' | Öl zum halben Preis ' + g.deals.filter((d) => d.px === 0.5).length); }
      console.log('      Neues: Ausrüstung ' + JSON.stringify(fit) + ' Kanonen ' + gun + ' A-10 ' + cas + ' Gräben ' + Math.round(gr) + ' Reiche mit: Krieg ' + c((p) => g.warsOf(p).some((q) => q.type !== PT.BOT)) + ' Kriegswirtschaft ' + c((p) => p.kw) + ' müde ' + c((p) => p.tireN > 30) + ' | seither ' + JSON.stringify(used)); used = {};
    }
    for (const p of real) { const s = st.get(p.id); s.inc = s.out = s.base = s.trade = s.rail = 0; s.war = p.warSum || 0; s.loot = p.lootTotal || 0; }
    if (g.winner) { console.log('Sieger ' + g.winner.name + ' nach ' + M0().toFixed(1) + ' min'); break; }
  }
  console.log('Zuerst über … % Land: ' + JSON.stringify(first));
  dead.sort((a, b) => a - b); console.log('Reiche ausgeschieden: ' + dead.length + ', Minuten ' + dead.map((x) => x.toFixed(0)).join(' '));
  console.log('Gestartet ' + JSON.stringify(launches) + ' | Befehle ' + JSON.stringify(S.orders) + ' | abgelehnt ' + JSON.stringify(S.deny));
})().catch((e) => { console.error(e); process.exit(1); });
