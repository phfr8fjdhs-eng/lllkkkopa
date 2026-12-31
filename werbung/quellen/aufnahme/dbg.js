// compares the page and sim.js: first tick where they part
const { open, begin } = require('./capture.js');
(async () => { const S = { run: 'runs/a7.json', ff: 0 }; const o = await open(S); await begin(o, S);
  const r = await o.ev(() => { const g = G.debug.game, out = { opts: g.opts, sites: G.debug.game.map.sites.length, lt: g.map.landTiles, sum: [] }; const ks = Object.keys(g.map).filter((k) => g.map[k] && g.map[k].BYTES_PER_ELEMENT); out.arr = {}; for (const k of ks) { let q = 0; const a = g.map[k]; for (let i = 0; i < a.length; i++) q = (q * 31 + Math.round(a[i] * 1000)) | 0; out.arr[k] = q; } out.t0 = g.ticks; while (g.ticks < 420) { g.tick(); out.sum.push(g.checksum()); if (g.ticks === 400) out.pl = g.players.filter(Boolean).map((p) => [p.name, p.tiles, p.troops, p.gold]); } return out; });
  require('fs').writeFileSync('tmp/page.json', JSON.stringify(r)); await o.browser.close(); process.exit(); })();
