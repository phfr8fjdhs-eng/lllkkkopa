// Cuts of the real maps for the test page of the map picture (plan «Karte mit Höhenkurven»,
// docs/pixel-test.html, section «Karte»). Builds the maps exactly as the game does (G.buildWorld,
// G.buildMap from build/erde.json and build/maps.json) and keeps of each region what the picture
// reads: cover and features (as the builder's class byte), map.mag, the height map, the
// temperature of each row, the long rivers (worked out on the whole map). Writes src/assets/karte-ausschnitte.json; tools/build.py puts it into
// the test page. Run after the map data change:  node tools/karte_ausschnitte.js
// Node only, no packages: the PNGs are decoded with zlib.
const fs = require('fs'), vm = require('vm'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..');
globalThis.G = globalThis.G || {};
if (!G.PixMap) for (const f of ['00_util.js', '01_map.js', '06h_pixmap.js']) vm.runInThisContext(fs.readFileSync(path.join(root, 'src', f), 'utf8'), { filename: f });

// the regions: id, name, map, left and top tile, 230 × 140 tiles each (as the sample picture)
const REGIONS = [
  ['alpen', 'Alpen (Musterbild)', 'erde', 2640, 590],
  ['himalaya', 'Himalaya', 'erde', 3860, 905],
  ['rocky', 'Rocky Mountains', 'erde', 790, 800],
  ['anden', 'Anden', 'erde', 1450, 1810],
  ['skandinavien', 'Skandinavien (Taiga, Fjorde)', 'erde', 2640, 280],
  ['amazonas', 'Amazonas (Regenwald)', 'erde', 1410, 1510],
  ['sahara', 'Sahara (Wüste)', 'erde', 2560, 1130],
  ['groenland', 'Grönland (Eis)', 'erde', 1720, 100],
  ['welt', 'Kleine Karte «welt»', 'welt', 760, 160]
];
const RW = 230, RH = 140, MARGIN = 48;   // margin: the snow line looks 2 blocks of 16 tiles around

// 8-bit grey PNG (colour type 0, not interlaced), as the builders write them
function png(b64) {
  const b = Buffer.from(b64, 'base64');
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  if (b[24] !== 8 || b[25] !== 0 || b[28] !== 0) throw new Error('PNG: only 8-bit grey');
  const parts = [];
  for (let p = 8; p < b.length;) {
    const n = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8);
    if (type === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const raw = zlib.inflateSync(Buffer.concat(parts)), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (w + 1)], s = y * (w + 1) + 1, o = y * w;
    for (let x = 0; x < w; x++) {
      const a = x ? out[o + x - 1] : 0, u = y ? out[o - w + x] : 0, c = x && y ? out[o - w + x - 1] : 0;
      let v = raw[s + x];
      if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1;
      else if (f === 4) { const p0 = a + u - c, pa = Math.abs(p0 - a), pb = Math.abs(p0 - u), pc = Math.abs(p0 - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
      out[o + x] = v & 255;
    }
  }
  return { w: w, h: h, d: out };
}

const maps = {};
function load(id) {
  if (maps[id]) return maps[id];
  if (id === 'erde') {
    const def = JSON.parse(fs.readFileSync(path.join(root, 'build', 'erde.json'), 'utf8'));
    return (maps[id] = G.buildWorld(def, png(def.png).d, png(def.mag).d, png(def.hgt).d));
  }
  const m = JSON.parse(fs.readFileSync(path.join(root, 'build', 'maps.json'), 'utf8')).find((x) => x.id === id);
  const g = png(m.png).d, cls = new Uint8Array(m.w * m.h);
  for (let i = 0; i < cls.length; i++) cls[i] = Math.round(g[i] / 85);
  return (maps[id] = G.buildMap(m.w, m.h, cls, 12345, { id: m.id, name: m.name, nations: m.nations, lat: m.lat, lon: m.lon }));
}

function main() {
const out = [];
for (const [id, name, mapId, rx, ry] of REGIONS) {
  const map = load(mapId), W = map.W, H = map.H;
  // origin on the grid of 16 tiles, so the blocks of the snow line fall as on the whole map
  const ox = Math.max(0, Math.floor((rx - MARGIN) / 16) * 16), oy = Math.max(0, Math.floor((ry - MARGIN) / 16) * 16);
  const cw = Math.min(W - ox, Math.ceil((rx + RW + MARGIN - ox) / 16) * 16), ch = Math.min(H - oy, Math.ceil((ry + RH + MARGIN - oy) / 16) * 16);
  const hasH = !!map.hgt, n = cw * ch, hn = hasH ? (cw >> 1) * (ch >> 1) : 0;
  const buf = Buffer.alloc(3 * n + hn + 2 * ch);
  // the long rivers come from the whole map (a river can be long outside the cut)
  const src = new G.PixMap.Source(map);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const t = (oy + y) * W + ox + x, i = y * cw + x;
    let c = 0;
    if (map.cover) {
      const f = map.feat[t];
      c = map.cover[t] | ((f & 1) << 3) | (((f >> 1) & 1) << 4) | (((f >> 2) & 1) << 5) | (((f >> 3) & 1) << 6) | (map.snow[t] << 7);
    } else c = map.land[t];
    buf[i] = c; buf[n + i] = map.mag[t];
  }
  if (hasH) for (let y = 0; y < ch >> 1; y++) for (let x = 0; x < cw >> 1; x++) buf[2 * n + y * (cw >> 1) + x] = map.hgt[((oy >> 1) + y) * map.hw + (ox >> 1) + x];
  for (let y = 0; y < ch; y++) buf.writeInt16LE(map.rowT[oy + y], 2 * n + hn + 2 * y);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const t = (oy + y) * W + ox + x; buf[2 * n + hn + 2 * ch + y * cw + x] = (src.long[t >> 3] >> (t & 7)) & 1; }
  const data = zlib.deflateSync(buf, { level: 9 }).toString('base64');
  out.push({ id: id, name: name, map: mapId, W: cw, H: ch, ox: ox, oy: oy, earth: hasH, cover: !!map.cover, show: [rx - ox, ry - oy, RW, RH], data: data });
  console.log(id, cw + ' × ' + ch, Math.round(data.length / 1024) + ' KB');
}
fs.writeFileSync(path.join(root, 'src', 'assets', 'karte-ausschnitte.json'), JSON.stringify(out));
console.log('wrote src/assets/karte-ausschnitte.json');
}
if (require.main === module) main();
module.exports = { png: png, load: load };
