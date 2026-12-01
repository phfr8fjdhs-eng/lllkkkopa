// The style sample of the pixel version (doku/stil.md, «Stilregeln»): tree, house, meadow and water
// side by side, map and buildings at the same art pixel, from the same code as the game (a cut of
// scene 163, the sample piece). Node only:  node tools/stil_muster.js  → docs/assets/stil-muster.png
const fs = require('fs'), vm = require('vm'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..');
globalThis.G = {};
for (const f of ['assets/palette.js', '00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '03d_level.js', '03e_neu.js', '06c_pixel.js', '06d_pixart.js', '06h_pixmap.js'])
  vm.runInThisContext(fs.readFileSync(path.join(root, 'src', f), 'utf8'), { filename: f });
const map = G.levelMap(G.NEUES.find((L) => L.n === 163)), src = new G.PixMap.Source(map);
const K = G.pixK(Math.max(5, Math.round(15 * map.S)));
// the cut: forest at the left, two towns (pictures B and C), fields, the coast below
const X0 = 0, Y0 = 11, TW = 24, TH = 18, towns = [[9, 18, 1], [17, 19, 2]];
const structs = [];
for (const [x, y, st] of towns) structs.push(x, y, 1, st, 0, 0, 0);
const w = TW * K, h = TH * K;
const px = G.PixMap.render(src, X0 * K, Y0 * K, w, h, K, 2, null, { structs: structs, scale: 1, K: K });
// the buildings on it, their anchor (the middle of the plate) on their tile; see-through pixels blend
const put = (x, y, v) => {
  if (x < 0 || y < 0 || x >= w || y >= h || !v) return;
  const a = (v >>> 24) / 255, i = y * w + x, o = px[i];
  if (a >= 0.99) { px[i] = v; return; }
  const m = (s) => Math.round(((o >>> s) & 255) * (1 - a) + ((v >>> s) & 255) * a);
  px[i] = (0xff000000 | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0;
};
for (const [x, y, st] of towns) {
  const p = G.PixArt.city(st);
  const pc = G.Pixel.colorize(p, [214, 96, 82]);
  const ox = Math.round((x - X0 + 0.5) * K - p.cx), oy = Math.round((y - Y0 + 0.5) * K - p.cy);
  for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) put(ox + i, oy + j, pc[j * p.w + i]);
}
// 3 × as an image
const S = 3, W = w * S, H = h * S, raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0;
  for (let x = 0; x < W; x++) { const v = px[Math.floor(y / S) * w + Math.floor(x / S)], o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = v & 255; raw[o + 1] = (v >>> 8) & 255; raw[o + 2] = (v >>> 16) & 255; }
}
const tbl = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tbl[n] = c >>> 0; }
const crc = (b) => { let r = -1; for (const x of b) r = tbl[(r ^ x) & 255] ^ (r >>> 8); return (r ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
const out = path.join(root, 'docs', 'assets', 'stil-muster.png');
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('wrote', out, W + ' × ' + H, 'K =', K);
