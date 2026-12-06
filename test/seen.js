// Round 10 (doku/pixel-auftrag.md, point 18): bots build no warships on a lake. A map with an ocean
// (west) and a lake (inland); a bot with a port on each and gold to spare: its warships appear only
// on the ocean, never on the lake. Also G.seaPort itself (a water body under 5 % of the largest is a lake),
// and a bot with only a port on the lake: no warship at all.
//   node test/seen.js
const path = require('path');
const src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT;
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

const W = 240, H = 140, cls = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const lake = x >= 134 && x < 150 && y >= 62 && y < 78;   // (256 tiles: a port needs 150, a sea 5 % of the ocean, 420)
  cls[y * W + x] = x < 60 || lake ? 0 : 1;
}
const map = G.buildMap(W, H, cls, 7, { id: 'seen', name: 'Seen', nations: [] });
const sea = map.wcomp[70 * W + 10], lake = map.wcomp[70 * W + 140];
ok(sea && lake && sea !== lake, 'Meer und See sind zwei Wasserflächen');

for (const seed of [1, 2, 3]) {
  const g = new G.Game(map, { seed: seed, bots: 0, nations: 0, difficulty: 3, me: 0, instantBuild: true });
  g.setup([{ name: 'A' }]);
  const A = g.players[1];
  g.spawn(A, 70 * W + 90);
  g.spawnEnd = g.ticks + 1; g.immuneUntil = 0;
  for (let i = 0; i < 3; i++) g.tick();
  for (let t = 0; t < map.N; t++) if (map.land[t] && !g.owner[t]) g.conquer(A, t);
  A.gold = 1e12;
  const coast = (x0, x1, y0, y1, want) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const t = y * W + x; if (map.shore[t] && map.land[t] && g.buildCheck(A, UT.PORT, t).ok !== false && g.build(A, UT.PORT, t)) { const u = A.units[A.units.length - 1]; if (u.type === UT.PORT && map.wcomp[u.water] === want) return u; } } return null; };
  const pl = coast(130, 150, 60, 80, lake), ps = coast(60, 64, 20, 120, sea);
  ok(pl && ps, 'Seed ' + seed + ': ein Hafen am See und einer am Meer');
  if (!pl || !ps) continue;
  ok(!G.seaPort(g, pl) && G.seaPort(g, ps), 'Seed ' + seed + ': G.seaPort: See nein, Meer ja');
  const ai = new G.AI(g, A);   // (its building only: the player is no nation with relations)
  let onLake = 0, onSea = 0;
  for (let i = 0; i < 3000; i++) {
    A.gold = 1e12;
    ai.construct();
    g.tick();
    for (const u of A.units) if (u.type === UT.WARSHIP) { const c = map.wcomp[u.tile]; if (c === lake) onLake++; else if (c === sea) onSea++; }
    if (onSea > 50) break;
  }
  ok(onLake === 0, 'Seed ' + seed + ': kein Kriegsschiff auf dem See (' + onLake + ')');
  ok(onSea > 0, 'Seed ' + seed + ': Kriegsschiffe auf dem Meer (' + onSea + ' Schiff-Ticks)');
}

// a bot with only a port on the lake (it may build no other port): no warship at all
for (const seed of [1, 2]) {
  const g = new G.Game(map, { seed: seed, bots: 0, nations: 0, difficulty: 3, me: 0, instantBuild: true });
  g.setup([{ name: 'A' }]);
  const A = g.players[1];
  g.spawn(A, 70 * W + 90);
  g.spawnEnd = g.ticks + 1; g.immuneUntil = 0;
  for (let i = 0; i < 3; i++) g.tick();
  for (let t = 0; t < map.N; t++) if (map.land[t] && !g.owner[t]) g.conquer(A, t);
  A.gold = 1e12;
  let pl = null;
  for (let y = 60; y < 80 && !pl; y++) for (let x = 130; x < 150 && !pl; x++) { const t = y * W + x; if (map.shore[t] && map.land[t] && g.build(A, UT.PORT, t)) { const u = A.units[A.units.length - 1]; if (u.type === UT.PORT && map.wcomp[u.water] === lake) pl = u; } }
  ok(!!pl, 'nur See, Seed ' + seed + ': ein Hafen am See');
  if (!pl) continue;
  const build = g.build;
  g.build = function (p, type) { return type === UT.PORT ? null : build.apply(this, arguments); };   // (this bot builds no second port)
  const ai = new G.AI(g, A);
  let ships = 0;
  for (let i = 0; i < 3000; i++) { A.gold = 1e12; ai.construct(); g.tick(); for (const u of A.units) if (u.type === UT.WARSHIP) ships++; }
  ok(A.units.filter((u) => u.type === UT.PORT).length === 1, 'nur See, Seed ' + seed + ': weiterhin nur der eine Hafen');
  ok(ships === 0, 'nur See, Seed ' + seed + ': kein Kriegsschiff (' + ships + ' Schiff-Ticks)');
}
console.log(fails ? fails + ' Fehler' : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
