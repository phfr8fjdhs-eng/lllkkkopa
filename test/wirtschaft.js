// Economy probe: where the gold of the biggest realms comes from and goes, minute by minute.
// node test/wirtschaft.js [kampf] [minutes] [seed] [map]   (doku/plan-4-wirtschaft.md)
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '..');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(R, 'src', f));
const G = globalThis.G, PT = G.PT, UT = G.UT;
const sharp = require('/opt/npm-tools/node_modules/sharp');
const kampf = process.argv[2] || 'grenzland', minutes = +(process.argv[3] || 40), seed = +(process.argv[4] || 5), mapId = process.argv[5] || 'welt';
(async () => {
  const maps = JSON.parse(fs.readFileSync(path.join(R, 'build', 'maps.json'), 'utf8'));
  const m = maps.find((x) => x.id === mapId);
  const raw = await sharp(Buffer.from(m.png, 'base64')).raw().toBuffer({ resolveWithObject: true });
  const cls = new Uint8Array(m.w * m.h);
  for (let i = 0; i < cls.length; i++) cls[i] = Math.round(raw.data[i * raw.info.channels] / 85);
  const map = G.buildMap(m.w, m.h, cls, 12345, { id: m.id, name: m.name, nations: m.nations, lat: m.lat, lon: m.lon });
  const g = new G.Game(map, { seed: seed, bots: 150, difficulty: 1, spawnTicks: 50, kampf: kampf, pfeile: false, lang: true });
  g.setup({ name: 'Zuschauer', color: [208, 92, 84] });
  const step = () => { g.tick(); g.dirtyN = 0; g.dirtyFlag.fill(0); g.events.length = 0; };
  { const rng = new G.RNG(seed * 7 + 1); let start = -1; for (let k = 0; k < 4000 && start < 0; k++) { const t = rng.int(0, g.N); if (g.canSpawnAt(t) && !map.shore[t] && map.coldOf(t) < 1.2) start = t; } g.exec(g.human.id, { k: 'spawn', t: start }); }
  for (let i = 0; i < 2000 && g.phase !== 'play'; i++) step();
  // income by source: wrap the functions that pay
  const acc = new Map();   // id -> {base, trade, rail, cargo, loot, spend, nukes, troopsMade}
  const A = (p) => { let a = acc.get(p.id); if (!a) acc.set(p.id, a = { base: 0, trade: 0, rail: 0, cargo: 0, loot: 0, spend: 0 }); return a; };
  // per unit: the owner and its partner (u.tid) are the only ones paid; loot pays its first argument
  const wrapU = (fn, key) => { const o = g[fn]; g[fn] = function (u) { const p = u.owner, q = u.tid ? g.players[u.tid] : null, a0 = p.gold, b0 = q ? q.gold : 0; const r = o.apply(this, arguments); if (p.gold > a0) A(p)[key] += p.gold - a0; if (q && q !== p && q.gold > b0) A(q)[key] += q.gold - b0; return r; }; };
  wrapU('tickTrade', 'trade'); wrapU('tickCargo', 'cargo'); wrapU('tickTrain', 'rail'); wrapU('tickDelivery', 'rail');
  { const o = g.loot; g.loot = function (a) { const a0 = a.gold; const r = o.apply(this, arguments); if (a.gold > a0) A(a).loot += a.gold - a0; return r; }; }
  const launches = [];
  const addU = g.addUnit.bind(g);
  g.addUnit = function (u) { if (u.type >= UT.ATOM && u.type <= UT.MIRV) launches.push(((g.ticks - g.playStart) / 600).toFixed(1) + ' ' + G.UNAME[u.type] + ' von ' + u.owner.name); return addU(u); };
  let prev = g.players.map((p) => p ? p.gold : 0);
  const warSeen = new Map();   // p.warSum at the last line (plan 4: what war cost)
  for (let i = 1; i <= minutes * 600; i++) {
    for (let k = 1; k < g.players.length; k++) { const p = g.players[k]; if (p && p.alive && p.type !== PT.BOT) A(p).base += g.goldRate(p); }
    step();
    if (i % 1200 === 0) {
      const al = g.players.filter((p) => p && p.alive && p.type !== PT.BOT).sort((a, b) => b.tiles - a.tiles).slice(0, 4);
      const den = map.landTiles;
      console.log('-- ' + (i / 600) + ' min');
      for (const p of al) {
        const a = A(p), inc = a.base + a.trade + a.rail + a.cargo + a.loot, now = p.gold, spent = inc - (now - prev[p.id]);
        console.log('  ' + p.name.padEnd(16) + (p.tiles / den * 100).toFixed(1).padStart(5) + ' %  Gold ' + (now / 1e6).toFixed(1).padStart(6) + ' Mio | pro Min: Grund+Städte ' + (a.base / 2e3).toFixed(0) + 'K, Handel ' + (a.trade / 2e3).toFixed(0) + 'K, Bahn ' + (a.rail / 2e3).toFixed(0) + 'K, Fracht ' + (a.cargo / 2e3).toFixed(0) + 'K, Beute ' + (a.loot / 2e3).toFixed(0) + 'K, ausgegeben ' + (spent / 2e3).toFixed(0) + 'K, davon Krieg ' + (((p.warSum || 0) - (warSeen.get(p.id) || 0)) / 2e3).toFixed(0) + 'K | Truppen ' + (p.troops / 1e6).toFixed(2) + ' Mio, Max ' + (g.maxTroops(p) / 1e6).toFixed(2) + ' Mio, Städte-Stufen ' + p.cityLv + ', Silos ' + (p.cnt[UT.SILO] || 0));
      }
      prev = g.players.map((p) => p ? p.gold : 0);
      for (const p of g.players) if (p) warSeen.set(p.id, p.warSum || 0);
      acc.clear();
    }
    if (g.winner) { console.log('Sieger ' + g.winner.name + ' nach ' + ((g.ticks - g.playStart) / 600).toFixed(1) + ' min'); break; }
  }
  console.log('Atomwaffen: ' + (launches.length ? launches.slice(0, 20).join(' | ') : 'keine'));
})();
