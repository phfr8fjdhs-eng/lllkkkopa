// Version «Rohstoffe», headless: the Earth with its countries. Checks that every piece of land has a
// country, that every deposit lies on land of its own country, that the count of land per country
// and player matches the map, that the income is exactly deposits plus factories, and that two
// copies of the same game stay equal.
//   node --max-old-space-size=4096 test/res.js [ticks] [bots]
// MODUS=lang the same in «Langes Spiel», MODUS=zellen with «Stücke 4×4», KARTE=erde-leicht on the light Earth
const fs = require('fs'), path = require('path');
const sharp = require('/opt/npm-tools/node_modules/sharp');
const root = path.join(__dirname, '..'), src = path.join(root, 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(src, f));
const G = globalThis.G, loadMap = require('./load.js');
const ZELL = process.env.MODUS === 'zellen', LANG = ZELL || process.env.MODUS === 'lang';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };
(async () => {
  const map = await loadMap(G, process.env.KARTE || 'erde', { lang: LANG });
  const def = JSON.parse(fs.readFileSync(path.join(root, 'build', 'laender.json'), 'utf8'));
  const r = await sharp(Buffer.from(def.png, 'base64')).raw().toBuffer({ resolveWithObject: true });
  const cells = new Uint8Array(def.w * def.h);
  for (let i = 0; i < cells.length; i++) cells[i] = r.data[i * r.info.channels];
  G.attachCountries(map, def, cells);
  let bare = 0;
  for (let i = 0; i < map.N; i++) if (map.land[i] && !map.ctile[i]) bare++;
  // the base islands of «Langes Spiel» (G.ISLES) belong to no country
  if (bare > (LANG ? map.N / 1000 : 0)) fail(bare + ' land tiles without a country');
  const cs = map.countries, by = (iso) => cs.find((k) => k && k.iso === iso);
  for (const k of cs) if (k) { for (const x of k.raw) if (!G.RAW[x]) fail('raw ' + x); if (!G.WARE[k.ware]) fail('ware ' + k.ware); }
  const deps = map.deposits;
  for (const d of deps) {
    if (!map.land[d.t] || map.ctile[d.t] !== d.c) fail('deposit off its country: ' + cs[d.c].name);
    if (!G.RES_ICON[d.raw] || d.gold <= 0) fail('deposit ' + d.raw);
  }
  for (const k of cs) if (k && k.tiles) { if (!k.deps.length || k.deps.length > 2) fail('deposits of ' + k.name + ': ' + k.deps.length); if (new Set(k.deps.map((i) => deps[i].t)).size !== k.deps.length) fail('two deposits on one spot in ' + k.name); }
  console.log('countries', cs.length - 1, 'with land', cs.filter((k) => k && k.tiles).length, 'deposits', deps.length, 'worth per tick in all', deps.reduce((s, d) => s + d.gold, 0));
  for (const iso of ['CH', 'SA', 'DE', 'RU', 'US', 'QA', 'CD', 'LU'])
    { const k = by(iso); console.log(' ', k.name.padEnd(14), 'tiles', String(k.tiles).padStart(7), 'factor', k.f / 100, '| dig', k.deps.map((i) => G.RAW[deps[i].raw][0] + ' ' + deps[i].gold + ' at ' + deps[i].x + ',' + deps[i].y).join(', '), '| make', G.WARE[k.ware][0], k.wareGold); }
  const ticks = +(process.argv[2] || 1500), bots = +(process.argv[3] || 200);
  const check = (g) => {
    const n = cs.length, cnt = g.players.map(() => new Int32Array(n));
    for (let t = 0; t < g.N; t++) { const o = g.owner[t]; if (o) cnt[o][map.ctile[t]]++; }
    for (let i = 1; i < g.players.length; i++) {
      const p = g.players[i];
      let sum = 0;
      for (let c = 1; c < n; c++) { const have = p.own ? p.own[c] : 0; if (have !== cnt[i][c]) fail('land of ' + p.name + ' in ' + cs[c].name + ': ' + have + ' counted ' + cnt[i][c]); sum += have; }
      sum += cnt[i][0];
      if (sum !== p.tiles) fail('sum of ' + p.name);
      const re = p.resRate; p.resRate = 0; const base = g.goldRate(p); p.resRate = re;
      if (p.alive && (g.goldRate(p) !== base + (re | 0) || (!LANG && base !== (p.type === G.PT.BOT ? 50 : 100)))) fail('rate');
    }
    // right after the income was counted it is exactly: deposits held plus factory levels (five per country at most)
    g.resTick();
    const raw = new Int32Array(g.players.length), ware = new Int32Array(g.players.length), lv = new Map();
    // a deposit pays only through a finished plant: yield at level 1, half as much again per level after
    deps.forEach((d, i) => { if (g.dg && g.dg.lv[i] && g.ticks >= g.dg.at[i]) raw[g.owner[d.t]] += Math.floor(d.gold * (1 + g.dg.lv[i]) / 2); });
    for (const u of g.structAt.values()) if (u.type === G.UT.FACTORY && u.built && u.active) { const key = u.owner.id + ':' + map.ctile[u.tile]; lv.set(key, (lv.get(key) || 0) + u.level); }
    for (const [key, n] of lv) { const [id, c] = key.split(':').map(Number); ware[id] += Math.min(n, 5) * cs[c].wareGold; }
    for (let i = 1; i < g.players.length; i++) {
      const p = g.players[i], bot = p.type === G.PT.BOT;
      if (p.alive && p.resRate !== (bot ? raw[i] >> 1 : raw[i]) + (bot ? ware[i] >> 1 : ware[i])) fail('income of ' + p.name + ': ' + p.resRate + ' expected ' + raw[i] + ' + ' + ware[i]);
    }
  };
  const make = () => { const g = new G.Game(map, { seed: 7, bots: bots, difficulty: 1, spawnTicks: 10, lang: LANG, zellen: ZELL, res: !process.env.NORES }); g.setup(null); return g; };
  // The two copies run one after the other, each with a sea graph of its own, as on two devices.
  const run = (g) => {
    const log = [];
    for (let i = 0; i < ticks; i++) {
      g.tick();
      g.dirtyN = 0; g.dirtyFlag.fill(0); g.fx.length = 0; g.events.length = 0;
      if (i % 500 === 499) {
        if (g.res) check(g);
        log.push(g.players.slice(1).map((p) => p.gold + ':' + p.tiles + ':' + Math.round(p.troops)).join(','));
        const top = g.players.filter((p) => p && p.alive).sort((x, y) => (y.resRate | 0) - (x.resRate | 0)).slice(0, 4);
        console.log('t=' + (i + 1), top.map((p) => p.name + ' +' + (p.resRaw | 0) + ' dug +' + (p.resWare | 0) + ' made (' + G.fmt(p.gold) + ' gold)').join(', '));
      }
    }
    return log;
  };
  const a = make();
  if (!a.res && !process.env.NORES) fail('rules not switched on');
  const la = run(a);
  if (a.res) {
    // every raw material has a kind of plant, the nations have built some, and the rules of one plant hold
    for (const raw of Object.keys(G.RAW)) if (!G.digOf(raw)) fail('no plant for ' + raw);
    const built = a.dg ? Array.from(a.dg.lv).filter((v) => v > 0).length : 0;
    console.log('plants:', built, 'of', deps.length, 'deposits');
    if (!built) fail('no nation built a plant');
    const i = deps.findIndex((d, j) => a.owner[d.t] && a.players[a.owner[d.t]].type === G.PT.NATION && !a.dg.lv[j]);
    if (i >= 0) {
      const d = deps[i], p = a.players[a.owner[d.t]], other = a.players.find((q) => q && q.alive && q !== p);
      if (a.digCheck(other, i).ok) fail('a plant on a deposit of someone else');
      p.gold = 1e9;
      const c1 = a.digCheck(p, i), before = p.gold;
      if (!c1.ok || c1.cost !== d.gold * 800) fail('price of a plant ' + c1.cost);
      if (!a.dig(p, i) || a.dg.lv[i] !== 1 || p.gold !== before - c1.cost) fail('building a plant');
      if (a.digGold(i) !== 0 || a.digCheck(p, i).ok) fail('a plant under construction');
      a.ticks = a.dg.at[i];
      if (a.digGold(i) !== d.gold) fail('yield at level 1: ' + a.digGold(i) + ' of ' + d.gold);
      const c2 = a.digCheck(p, i);
      if (!c2.ok || c2.cost !== d.gold * 1600) fail('price of level 2 ' + c2.cost);
      a.dig(p, i);
      if (a.digGold(i) !== Math.floor(d.gold * 3 / 2)) fail('yield at level 2');
      for (let n = 0; n < 9; n++) a.dig(p, i);
      if (a.dg.lv[i] !== G.RES.DIG_CAP) fail('level cap ' + a.dg.lv[i]);
      console.log('plant on', d.raw, 'in', cs[d.c].name, 'ok: level', a.dg.lv[i], 'pays', a.digGold(i), 'of', d.gold);
    }
  }
  map.sea = null;
  const lb = run(make());
  for (let i = 0; i < la.length; i++) if (la[i] !== lb[i]) fail('the two copies differ at tick ' + (i + 1) * 500);
  console.log('OK');
})();
