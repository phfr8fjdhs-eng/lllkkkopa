// Plan 5, step 1.1 (doku/plan-5-leistung.md): the cell layer G.cellLayer (src/01_map.js). On a small
// made map: a pass one tile wide is fast along and slow across, a forest is slow, a river costs only
// on the edge it lies on. On the Earth: known passes in the Alps and the Himalaya are faster in their
// direction than the mountains around; the time to make it and the memory. Twice the same.
//   node --max-old-space-size=4096 test/zellen.js [klein]      (klein: without the Earth)
const path = require('path');
const src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js']) require(path.join(src, f));
const G = globalThis.G, C = G.CELL, CO = G.COVER;
let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

// ---- the made map: 48 x 24 tiles of open lowland ----
function made() {
  const W = 48, H = 24, N = W * H;
  const map = { W, H, N, land: new Uint8Array(N).fill(1), mag: new Uint8Array(N), cover: new Uint8Array(N).fill(CO.GRASS), feat: new Uint8Array(N) };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = y * W + x;
    if (x >= 16 && x < 32 && y !== 10) map.mag[t] = 25;   // mountains with a valley one tile wide along y = 10
    if (x >= 36 && x < 40) map.cover[t] = CO.FOREST;      // a strip of forest, cells x 9
    if (x === 43) map.feat[t] = G.FEAT.RIVER;             // a river on the edge between cells x 10 and 11
  }
  return G.cellLayer(map);
}
const m = made(), cW = m.cW, N = 0, E = 1, S = 2, Wd = 3;
const sp = (cx, cy, d) => m.cSpd[(cy * cW + cx) * 4 + d], riv = (cx, cy, d) => (m.cRiv[cy * cW + cx] >> d) & 1;
console.log('Zellen ' + m.cW + ' x ' + m.cH + ' (G.CELL = ' + C + ')');
ok(m.cLand[0] === C * C, 'a cell of land has ' + C * C + ' land tiles');
ok(sp(0, 0, E) === 128 && sp(0, 0, N) === 0, 'open lowland: 128 eastward, nothing northward off the map (' + sp(0, 0, E) + ', ' + sp(0, 0, N) + ')');
// the pass: cell (5, 2) holds the valley (y 8..11), cell (5, 4) only mountains
const pass = sp(5, 2, E), across = sp(5, 2, N), rock = sp(5, 4, E);
ok(pass >= 120, 'the pass is fast along its way: eastward ' + pass);
ok(across < 100 && rock < 100, 'across the pass and in the mountains it is slow: northward ' + across + ', mountains eastward ' + rock);
ok(pass > rock * 1.3, 'along the pass at least 1.3 times as fast as the mountains (' + pass + ' / ' + rock + ')');
// the forest: cell (9, 2) all forest northward
const wood = sp(9, 2, N);
ok(wood < 100 && wood < sp(0, 2, N), 'the forest is slow: northward ' + wood + ' against ' + sp(0, 2, N) + ' on grass');
// the river on x = 43: the edge east of cell 10 and west of cell 11, nowhere else
ok(riv(10, 2, E) === 1 && riv(11, 2, Wd) === 1, 'the river lies on the edge between cells 10 and 11 (both sides)');
ok(riv(10, 2, N) === 0 && riv(10, 2, S) === 0 && riv(9, 2, E) === 0, 'not on the edges along it, not on the cell before');
ok(sp(10, 2, N) === 128, 'along the river the cell costs nothing more (' + sp(10, 2, N) + ')');
ok(m.cDef[cW * 2 + 5] > m.cDef[cW * 2 + 0], 'the mountains defend better than the lowland (cDef ' + m.cDef[cW * 2 + 5] + ' > ' + m.cDef[cW * 2] + ')');
ok(m.cCover[cW * 2 + 9] === CO.FOREST, 'the cover of the forest cell is forest');
// twice the same
const m2 = made();
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
ok(['cLand', 'cSpd', 'cDef', 'cRiv', 'cCover'].every((k) => same(m[k], m2[k])), 'the same layer the second time');

if (process.argv[2] !== 'klein') (async () => {
  const load = require('./load');
  const earth = await load(G, 'erde');
  const t0 = process.hrtime.bigint();
  G.cellLayer(earth);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const bytes = earth.cLand.length + earth.cSpd.length + earth.cDef.length + earth.cRiv.length + earth.cCover.length;
  console.log('Erde ' + earth.W + ' x ' + earth.H + ': ' + earth.cW + ' x ' + earth.cH + ' Zellen, ' + ms.toFixed(0) + ' ms, ' + (bytes / 1048576).toFixed(1) + ' MB');
  ok(bytes < 10 * 1048576, 'memory on the Earth under 10 MB');
  ok(ms < 3000, 'made in under 3 s (' + ms.toFixed(0) + ' ms; goal 1 s)');
  // passes: [name, lat, lon, direction along the pass (0 N .. 3 W)]
  const def = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'build', 'erde.json'), 'utf8'));
  const lats = G.rowLats(earth.H, { proj: 'pat', lat: def.lat || [-57.5, 79.5] });   // as buildWorld places the islands
  const yOf = (lat) => { let b = 0; for (let y = 0; y < earth.H; y++) if (Math.abs(lats[y] - lat) < Math.abs(lats[b] - lat)) b = y; return b; };
  const xOf = (lon) => Math.floor((((lon - G.EARTH_LON0) % 360) + 360) % 360 / 360 * earth.W);
  const PASSES = [['Brenner (Alpen)', 47.0, 11.5, N], ['Grosser St. Bernhard (Alpen)', 45.87, 7.17, N], ['Gotthard (Alpen)', 46.56, 8.57, N], ['Nathu La (Himalaya)', 27.39, 88.83, N], ['Khyber (Hindukusch)', 34.08, 71.1, Wd]];
  let found = 0;
  for (const [name, lat, lon, d] of PASSES) {
    const cx = Math.floor(xOf(lon) / C), cy = Math.floor(yOf(lat) / C);
    // the fastest cell in the direction within 2 cells of the pass, against the mountain cells around (7 x 7)
    let best = 0, sum = 0, k = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const c = (cy + dy) * earth.cW + cx + dx;
      if (!earth.cLand[c]) continue;
      const v = earth.cSpd[c * 4 + d];
      if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2 && v > best) best = v;
      if (earth.cDef[c] > 64) { sum += v; k++; }
    }
    const avg = k ? sum / k : 0, hit = k > 0 && best > avg * 1.1;
    if (hit) found++;
    console.log('      ' + name.padEnd(28) + ' Zelle ' + cx + ',' + cy + ': schnellste ' + best + ', Gebirge rundum im Mittel ' + avg.toFixed(0) + ' (' + k + ' Zellen)' + (hit ? '' : '  (kein Pass zu sehen)'));
  }
  ok(found >= 3, found + ' of ' + PASSES.length + ' passes stand out (at least 3)');
  const e2 = G.cellLayer({ W: earth.W, H: earth.H, N: earth.N, land: earth.land, mag: earth.mag, cover: earth.cover, feat: earth.feat });
  ok(['cLand', 'cSpd', 'cDef', 'cRiv', 'cCover'].every((k) => same(earth[k], e2[k])), 'the Earth: the same layer the second time');
  console.log(bad ? 'FEHLER: ' + bad : 'alles ok');
  process.exit(bad ? 1 : 0);
})(); else { console.log(bad ? 'FEHLER: ' + bad : 'alles ok'); process.exit(bad ? 1 : 0); }
