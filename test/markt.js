// Mode «Markt» of the version «Rohstoffe» (doku/markt.md), headless on the Earth. Checks the plants
// (one to three per country, on its own land), the prices at the start, a takeover (bar, offline,
// the price goes up, then the plant pays), factories that buy what they lack (the gold price goes
// up with many electronics factories, a factory without gold stands still), that the old mode
// «Vorkommen» stays off, and that two copies of the same game stay equal.
//   node --max-old-space-size=4096 test/markt.js [ticks] [bots]
const fs = require('fs'), path = require('path');
const sharp = require('/opt/npm-tools/node_modules/sharp');
const root = path.join(__dirname, '..'), src = path.join(root, 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03f_markt.js', '03b_posture.js', '03d_level.js', '03e_neu.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(src, f));
const G = globalThis.G, loadMap = require('./load.js'), UT = G.UT, GI = G.MK_GI;
const fail = (m) => { console.error('FAIL', m); process.exit(1); };
(async () => {
  const map = await loadMap(G, 'erde');
  const def = JSON.parse(fs.readFileSync(path.join(root, 'build', 'laender.json'), 'utf8'));
  const r = await sharp(Buffer.from(def.png, 'base64')).raw().toBuffer({ resolveWithObject: true });
  const cells = new Uint8Array(def.w * def.h);
  for (let i = 0; i < cells.length; i++) cells[i] = r.data[i * r.info.channels];
  G.attachCountries(map, def, cells);
  let t0 = Date.now();
  G.attachMarket(map);
  console.log('plants placed in', Date.now() - t0, 'ms');
  const cs = map.countries, ps = map.plants, by = (iso) => cs.find((k) => k && k.iso === iso);
  for (const k of cs) if (k && k.tiles) {
    if (k.mkPlants.length < 1 || k.mkPlants.length > 3) fail('plants of ' + k.name + ': ' + k.mkPlants.length);
    if (new Set(k.mkPlants.map((i) => ps[i].t)).size !== k.mkPlants.length) fail('two plants on one spot in ' + k.name);
  }
  for (const p of ps) if (!map.land[p.t] || map.ctile[p.t] !== p.c) fail('plant off its country: ' + cs[p.c].name);
  const count = G.MK_GOODS.map((d, g) => ps.filter((p) => p.g === g).reduce((s, p) => s + p.size, 0));
  console.log('plants', ps.length, 'units per second:', G.MK_GOODS.map((d, g) => d.name + ' ' + count[g]).join(', '));
  for (const iso of ['SA', 'ZA', 'CH', 'CN', 'US', 'FR', 'LU']) { const k = by(iso); console.log(' ', k.name.padEnd(14), k.mkPlants.map((i) => G.marktName(map, i) + ' ' + G.MK.SIZE[ps[i].size]).join(', '), '| own factories make', G.MK_GOODS[k.mkWare].name); }
  if (G.MK_GOODS[by('CH').mkWare].id !== 'med' || G.MK_GOODS[by('SA').mkWare].id !== 'med' || G.MK_GOODS[by('ZA').mkWare].id !== 'elek') fail('goods of the factories');

  const ticks = +(process.argv[2] || 1500), bots = +(process.argv[3] || 200);
  const make = (o) => { const g = new G.Game(map, Object.assign({ seed: 7, bots: bots, difficulty: 1, spawnTicks: 10, res: true, markt: true }, o || {})); g.setup(null); return g; };
  const step = (g, n) => { for (let i = 0; i < n; i++) { g.tick(); g.dirtyN = 0; g.dirtyFlag.fill(0); g.fx.length = 0; g.events.length = 0; } };
  const a = make();
  if (!a.markt || a.res) fail('mode «Markt» on, «Vorkommen» off: ' + a.markt + ' ' + a.res);
  for (let g = 0; g < 7; g++) if (a.mk.price[g] !== G.MK_GOODS[g].base) fail('start price of ' + G.MK_GOODS[g].name);
  // the market of the start: every plant online, supply and demand even
  step(a, 30);
  a.marktTick();
  for (let g = 0; g < 7; g++) console.log('  ', G.MK_GOODS[g].name.padEnd(12), 'supply', a.mk.sup[g], 'demand', a.mk.dem[g], 'price', a.mk.price[g], 'target', a.mk.tgt[g]);

  // ---- a takeover: the largest oil field of Saudi Arabia goes to a nation
  const sa = by('SA'), oi = sa.mkPlants.find((i) => ps[i].g === GI.oel && ps[i].size === 3), op = ps[oi];
  const nat = a.players.find((p) => p && p.alive && p.type === G.PT.NATION);
  while (a.ticks % 10) step(a, 1);
  step(a, 10);
  const oilT0 = a.mk.tgt[GI.oel];
  a.conquer(nat, op.t);
  step(a, 1);
  if (a.mk.cap[oi] !== nat.id || a.marktProg(oi) < 0) fail('takeover did not start');
  while (a.ticks % 10) step(a, 1);
  step(a, 1);
  if (a.mk.tgt[GI.oel] <= oilT0) fail('oil price did not rise while the field is offline: ' + oilT0 + ' -> ' + a.mk.tgt[GI.oel]);
  console.log('takeover of', G.marktName(map, oi), 'started; oil target', oilT0, '->', a.mk.tgt[GI.oel], '|', G.marktWhy(a, GI.oel));
  if (!/Saudi|übernommen/.test(G.marktWhy(a, GI.oel))) fail('why line: ' + G.marktWhy(a, GI.oel));
  // another realm takes the spot: its bar starts again at 0
  const other = a.players.find((p) => p && p.alive && p.type === G.PT.NATION && p !== nat);
  step(a, 100);
  a.conquer(other, op.t); step(a, 1);
  if (a.mk.cap[oi] !== other.id || a.marktProg(oi) > 0.01) fail('takeover did not start again for the other');
  a.conquer(nat, op.t); step(a, 1);
  const need = G.MK.CAP[op.size];
  for (let k = 0; k < need + 20 && a.mk.hold[oi] !== nat.id; k++) { if (a.owner[op.t] !== nat.id) a.conquer(nat, op.t); step(a, 1); }
  if (a.mk.hold[oi] !== nat.id) fail('takeover did not finish');
  console.log('takeover done after', need / 10, 's');
  for (let k = 0; k < 20; k++) { if (a.owner[op.t] !== nat.id) a.conquer(nat, op.t); step(a, 1); }   // keep the spot: a neighbour may take the single tile back
  if (!(nat.mkEarn > 0)) fail('no income from the field');

  // ---- many electronics factories: the gold price goes up
  const goldT0 = a.mk.tgt[GI.gold], cn = by('CN');
  const tilesOf = (p, c) => { const out = []; for (let t = 0; t < a.N && out.length < 4000; t += 7) if (a.owner[t] === p.id && map.ctile[t] === c) out.push(t); return out; };
  let rich = a.players.find((p) => p && p.alive && p.type === G.PT.NATION && tilesOf(p, cn.id).length > 30) || nat;
  let spots = tilesOf(rich, cn.id);
  if (spots.length < 30) { for (let t = 0; t < a.N; t++) if (map.ctile[t] === cn.id) a.conquer(rich, t); spots = tilesOf(rich, cn.id); }
  rich.gold = 1e12;
  for (let k = 0; k < 12; k++) {
    const u = a.newUnit(UT.FACTORY, rich, spots[Math.floor(k * spots.length / 12)]);
    u.level = 5; a.addUnit(u); a.finishBuild(u);
  }
  step(a, 30);
  if (a.mk.tgt[GI.gold] <= goldT0) fail('gold price did not rise with 12 electronics factories: ' + goldT0 + ' -> ' + a.mk.tgt[GI.gold]);
  console.log('12 electronics factories: gold target', goldT0, '->', a.mk.tgt[GI.gold], '|', G.marktWhy(a, GI.gold));
  // without gold they stand still
  rich.gold = 0; step(a, 20);
  const still = Array.from(a.structAt.values()).filter((u) => u.type === UT.FACTORY && u.owner === rich && u.mkStall).length;
  // those that live on the realm's own gold and iron run on; the others stand still
  if (still < 1) fail('factories without gold run on');
  if (rich.gold < 0) fail('gold went below zero: ' + rich.gold);
  console.log('without gold', still, 'factories stand still');

  // ---- two copies stay equal (and the mode costs little per tick)
  const run = (g) => {
    const log = [];
    mkMs = 0;
    for (let i = 0; i < ticks; i++) {
      step(g, 1);
      if (i % 500 === 499) {
        log.push(g.players.slice(1).map((p) => p.gold + ':' + p.tiles + ':' + Math.round(p.troops)).join(',') + '|' + Array.from(g.mk.price).join(',') + '|' + Array.from(g.mk.hold).join(','));
        const top = g.players.filter((p) => p && p.alive).sort((x, y) => (y.mkEarn | 0) - (x.mkEarn | 0)).slice(0, 3);
        console.log('t=' + (i + 1), 'prices', Array.from(g.mk.price).join(' '), '| top', top.map((p) => p.name + ' +' + G.fmt(p.mkEarn | 0) + '/s').join(', '));
      }
    }
    console.log('market:', (mkMs / ticks).toFixed(3), 'ms per tick');
    return log;
  };
  let mkMs = 0;
  const tick0 = G.Game.prototype.marktTick;
  G.Game.prototype.marktTick = function () { const t = process.hrtime.bigint(); tick0.call(this); mkMs += Number(process.hrtime.bigint() - t) / 1e6; };
  map.sea = null;
  const la = run(make());
  map.sea = null;
  const lb = run(make());
  for (let i = 0; i < la.length; i++) if (la[i] !== lb[i]) fail('the two copies differ at tick ' + (i + 1) * 500);
  console.log('OK');
})();
