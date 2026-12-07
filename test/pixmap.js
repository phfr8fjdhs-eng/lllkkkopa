// The map picture of «Langes Spiel» (src/06h_pixmap.js, plan «Karte mit Höhenkurven»): every cut
// of the test page (src/assets/karte-ausschnitte.json) gives the same picture as the whole map at
// that place; the picture comes out the same twice; the Alps carry snow, rock and contour lines.
// Every colour named in G.PIXMAP is in the palette.
// Node only, no packages:  node test/pixmap.js
const fs = require('fs'), vm = require('vm'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..');
globalThis.G = {};
for (const f of ['assets/palette.js', '00_util.js', '01_map.js', '06c_pixel.js', '06h_pixmap.js']) vm.runInThisContext(fs.readFileSync(path.join(root, 'src', f), 'utf8'), { filename: f });
const tool = require(path.join(root, 'tools', 'karte_ausschnitte.js'));
const cuts = JSON.parse(fs.readFileSync(path.join(root, 'src', 'assets', 'karte-ausschnitte.json'), 'utf8'));
const PM = G.PixMap;
let fail = 0;
const bad = (msg) => { fail++; console.log('FEHLER ' + msg); };
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = (c) => (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
// every colour named in G.PIXMAP comes from the palette (src/assets/palette.js)
{
  const pal = new Set(G.PIX_PAL_ALL), seen = [];
  (function walk(v) { if (typeof v === 'string' && v[0] === '#') seen.push(v); else if (v && typeof v === 'object') for (const k in v) walk(v[k]); })(G.PIXMAP);
  const off = seen.filter((c) => !pal.has(c));
  console.log((off.length ? 'FEHLER ' : 'ok     ') + seen.length + ' Farben in G.PIXMAP' + (off.length ? ', nicht in der Palette: ' + [...new Set(off)].join(' ') : ', alle aus der Palette'));
  if (off.length) bad('Farben ausserhalb der Palette');
}
const snowSet = new Set(G.PIXMAP.snow.map((h) => pack(hex(h))));
for (const cut of cuts) {
  const m = PM.fromCut(cut, new Uint8Array(zlib.inflateSync(Buffer.from(cut.data, 'base64'))));
  const src = new PM.Source(m), full = new PM.Source(tool.load(cut.map));
  const [sx, sy, sw, sh] = cut.show;
  for (const K of [1, 3, 5]) {
    const w = sw * K, h = sh * K, t0 = Date.now();
    const a = PM.render(src, sx * K, sy * K, w, h, K), ms = Date.now() - t0;
    const b = PM.render(src, sx * K, sy * K, w, h, K);
    const c = PM.render(full, (cut.ox + sx) * K, (cut.oy + sy) * K, w, h, K);
    let diff = 0, same = 0, snow = 0, opaque = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) same++;
      if (a[i] !== c[i]) diff++;
      if (snowSet.has(a[i] >>> 0)) snow++;
      if ((a[i] >>> 24) === 255) opaque++;
    }
    // the place is worked out from the cut's origin, so a sum may differ in the last bit and tip a
    // threshold: at most 1 art pixel in 100 000. Since 1.12.2026 (plan «Songs of Conquest») every colour
    // goes to a step of the palette and the land casts shadows, both more thresholds for that last
    // bit: at most 1 in 2000 (a few pixels of a tile; the tiles do not overlap, so no seam shows)
    const tooMany = diff > a.length / 2000;
    console.log((tooMany || same ? 'FEHLER ' : 'ok     ') + (cut.id + ' K=' + K).padEnd(18) + (w + ' × ' + h).padEnd(12) + String(ms).padStart(5) + ' ms, Schnee ' + (100 * snow / a.length).toFixed(1) + ' %' + (diff ? ', ' + diff + ' Pixel anders als die ganze Karte' : ''));
    if (same) bad(cut.id + ': nicht gleich beim zweiten Mal (' + same + ' Pixel)');
    if (tooMany) bad(cut.id + ': Ausschnitt anders als die ganze Karte (' + diff + ' Pixel)');
    if (opaque !== a.length) bad(cut.id + ': durchsichtige Pixel');
    if (cut.id === 'alpen' && K === 5 && (snow < a.length * 0.004 || snow > a.length * 0.05)) bad('Alpen: Schnee ' + snow + ' Pixel, erwartet 0.4 bis 5 %');
  }
}
// round 4: a tile with towns A to E on their plans (G.PixMap.plan) and a rail leaving each (their suburb,
// gardens, farm) renders without error and lays the plan's ground under the town
{
  const cut = cuts[0], m = PM.fromCut(cut, new Uint8Array(zlib.inflateSync(Buffer.from(cut.data, 'base64')))), src = new PM.Source(m);
  let lx = -1, ly = -1;
  for (let y = 20; y < m.H - 20 && lx < 0; y++) for (let x = 20; x < m.W - 60; x++) { let ok = true; for (let k = 0; k < 40 && ok; k++) ok = m.land[y * m.W + x + k] && !(m.feat && (m.feat[y * m.W + x + k] & 3)); if (ok) { lx = x; ly = y; break; } }
  for (let st = 0; st < 5; st++) {
    const K = 6, structs = [lx + 4, ly, 1, st, 0, 0, Math.round(PM.plan(1, st).R)];
    for (let k = 5; k < 40; k++) structs.push(lx + k, ly, 99, 0, 0, 0, 0);
    let err = null, px = null;
    try { px = PM.render(src, (lx - 8) * K, (ly - 12) * K, 40 * K, 24 * K, K, 2, null, { structs: structs, mask: new Uint8Array(40 * 24 * K * K), scale: 1, K: K }); } catch (e) { err = e.message; }
    // round 11, new block 3: the town is a heap without streets: its ground is the light paving under
    // the heap (any change against the same tile without the town), not asphalt
    const bare = err ? null : PM.render(src, (lx - 8) * K, (ly - 12) * K, 40 * K, 24 * K, K, 2, null, { structs: structs.slice(7), mask: new Uint8Array(40 * 24 * K * K), scale: 1, K: K });
    let asph = 0;
    if (px && bare) for (let i = 0; i < px.length; i++) if (px[i] !== bare[i]) asph++;
    const ok = !err && asph > 50;
    if (!ok) fail++;
    console.log((ok ? 'ok     ' : 'FEHLER ') + 'Stadt ' + 'ABCDE'[st] + ' mit Bahn und Vorort'.padEnd(12) + (err ? ': ' + err : ', Boden ' + asph + ' Pixel'));
  }
}
console.log(fail ? fail + ' Fehler' : 'alles in Ordnung');
process.exit(fail ? 1 : 0);
