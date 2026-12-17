// Plan «Städte besser erkennbar» (doku/plan-stadt-erkennbar.md): the sample of the modern towns of the
// pixel version, from the same code as the game. Node only:
//   node tools/stadt_muster.js [out.png]        → 3 rows (normal, sand, snow) × 6 stages, below the
//                                                 normal town of stage 3 in red and in blue
//   node tools/stadt_muster.js out.png var      → five normal towns of stage 3 (variants 0 to 4)
// Each picture on a ground of its biome's colour, 3 × enlarged.
const fs = require('fs'), vm = require('vm'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..');
globalThis.G = {};
for (const f of ['assets/palette.js', '00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '03d_level.js', '03e_neu.js', '06c_pixel.js', '06d_pixart.js', '06h_pixmap.js'])
  vm.runInThisContext(fs.readFileSync(path.join(root, 'src', f), 'utf8'), { filename: f });
const OUT = process.argv[2] || path.join(root, 'docs', 'assets', 'stadttypen', 'erkennbar.png'), MODE = process.argv[3] || 'typen';
const BG = [[122, 154, 76], [219, 198, 122], [242, 244, 254]];   // grass, sand, snow (palette)
const RED = [214, 96, 82], BLUE = [70, 110, 200];
const cells = [];   // [picture, colour, ground]
if (MODE === 'var') for (let v = 0; v < 5; v++) cells.push([G.PixArt.city(3 + 8 * v, false, null, true, 0, null), RED, 0]);
else {
  for (let ty = 0; ty < 3; ty++) for (let st = 0; st < G.PixArt.CLEV.length; st++) cells.push([G.PixArt.city(st, false, null, true, ty, null), RED, ty]);
  cells.push([G.PixArt.city(3, false, null, true, 0, null), RED, 0], [G.PixArt.city(3, false, null, true, 0, null), BLUE, 0]);
}
const COLS = MODE === 'var' ? 5 : 7, CW = Math.max(...cells.map((c) => c[0].w)) + 8, CH = Math.max(...cells.map((c) => c[0].h)) + 8;
const rows = Math.ceil(cells.length / COLS), w = COLS * CW, h = rows * CH, px = new Uint32Array(w * h).fill(0xff303030);
cells.forEach(([p, col, ty], n) => {
  const X0 = (n % COLS) * CW, Y0 = Math.floor(n / COLS) * CH, bg = BG[ty], bgv = (0xff000000 | (bg[2] << 16) | (bg[1] << 8) | bg[0]) >>> 0;
  for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) px[(Y0 + y) * w + X0 + x] = bgv;
  const pc = G.Pixel.colorize(p, col), ox = X0 + Math.round((CW - p.w) / 2), oy = Y0 + Math.round((CH - p.h) / 2);
  for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
    const v = pc[j * p.w + i]; if (!v) continue;
    const a = (v >>> 24) / 255, k = (oy + j) * w + ox + i, o = px[k];
    const m = (s) => Math.round(((o >>> s) & 255) * (1 - a) + ((v >>> s) & 255) * a);
    px[k] = (0xff000000 | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0;
  }
});
const S = 3, W = w * S, H = h * S, raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0;
  for (let x = 0; x < W; x++) { const v = px[Math.floor(y / S) * w + Math.floor(x / S)], o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = v & 255; raw[o + 1] = (v >>> 8) & 255; raw[o + 2] = (v >>> 16) & 255; }
}
const tbl = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tbl[n] = c >>> 0; }
const crc = (b) => { let r = -1; for (const x of b) r = tbl[(r ^ x) & 255] ^ (r >>> 8); return (r ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(OUT, W + '×' + H);
