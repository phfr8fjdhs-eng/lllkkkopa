// The Earth game without a browser, with the same options as docs/pixel.html, so the orders found here can be
// replayed in the page (capture.js, source {run}).  node --max-old-space-size=3500 sim.js <seed> <minutes> <out.json> [spawn lon,lat]
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = '/home/user/lllkkkopa';
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '03d_level.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04l_angriff.js', '04m_luft.js', '05_ai.js', '05c_weltai.js']) require(path.join(root, 'src', f));
const G = globalThis.G;
const SEED = +(process.argv[2] || 7), MIN = +(process.argv[3] || 40), OUT = process.argv[4], LL = (process.argv[5] || '8.3,47.0').split(',').map(Number);
const def = JSON.parse(fs.readFileSync(root + '/build/erde.json', 'utf8'));
function raw(r, w, h) {
  const a = new Uint8Array(zlib.inflateSync(Buffer.from(r[1], 'base64')));
  if (r[0] === 1) { for (let y = 0; y < h; y++) for (let i = y * w + 1, e = (y + 1) * w; i < e; i++) a[i] = (a[i] + a[i - 1]) & 255; }
  else if (r[0] === 2) for (let i = w; i < a.length; i++) a[i] = (a[i] + a[i - w]) & 255;
  return a;
}
const map = G.buildWorld(def, raw(def.raw.png, def.w, def.h), raw(def.raw.mag, def.w, def.h), raw(def.raw.hgt, def.w >> 1, def.h >> 1), { isles: 2, minIsland: 0, oneBank: true });
const lj = JSON.parse(fs.readFileSync(__dirname + '/tmp/ctry.json', 'utf8'));
G.attachSites(map, lj, new Uint8Array(fs.readFileSync(__dirname + '/tmp/laender.raw')));
const OPT = { seed: SEED, difficulty: +(process.env.DIFF || 1), bots: 600, nations: true, lang: true, res: false, markt: false, kampf: 'grenzland', pfeile: true, bahn: true, hafen: true, instantBuild: false, infiniteGold: false, infiniteTroops: false, allTech: false, zellen: true, rework: true, mat: false, supply: false, pixel: true, fog: true };
const g = new G.Game(map, OPT);
g.setup({ name: 'Schweiz', color: [208, 60, 56], flag: 'CH' });
const W = g.W, lats = G.rowLats(g.H, { proj: 'pat', lat: def.lat });
const x0 = Math.round((LL[0] - G.EARTH_LON0) / 360 * W); let y0 = 0; while (lats[y0] > LL[1]) y0++;
const log = [];                      // [tick, order]: carried out before the tick with this number
const S = { orders: {}, deny: {} };
const order = (c) => { const why = g.exec(g.human.id, c); S.orders[c.k] = (S.orders[c.k] || 0) + 1; if (why) { const k = c.k + (c.u !== undefined ? c.u : '') + ': ' + why; S.deny[k] = (S.deny[k] || 0) + 1; } else log.push([g.ticks, c]); return why; };
const WORLD = !!process.env.WORLD;   // no person: only the nations and bots play
if (WORLD) { g.human.spawned = true; g.human.alive = false; }
let best = -1; if (!WORLD) for (let r = 0; r < 40 && best < 0; r++) for (let dy = -r; dy <= r && best < 0; dy++) for (let dx = -r; dx <= r; dx++) { const t = (y0 + dy) * W + x0 + dx; if (g.canSpawnAt(t)) { best = t; break; } }
if (!WORLD) order({ k: 'spawn', t: best }); console.log('spawn', best % W, (best / W) | 0);
const think = require('./player.js')(G, g, order, SEED);
const t0 = Date.now(), sums = [], kf = [];
if (process.env.DBG) { const out = { opts: g.opts, sites: map.sites.length, lt: map.landTiles, sum: [], arr: {} }; for (const k of Object.keys(map).filter((k) => map[k] && map[k].BYTES_PER_ELEMENT)) { let q = 0; const a = map[k]; for (let i = 0; i < a.length; i++) q = (q * 31 + Math.round(a[i] * 1000)) | 0; out.arr[k] = q; } while (g.ticks < 420) { if (g.phase === 'play' && g.ticks % 10 === 0) think(); g.tick(); g.dirtyN = 0; g.dirtyFlag.fill(0); g.events.length = 0; out.sum.push(g.checksum()); if (g.ticks === 400) out.pl = g.players.filter(Boolean).map((p) => [p.name, p.tiles, p.troops, p.gold]); } fs.writeFileSync('tmp/node.json', JSON.stringify(out)); process.exit(); }
let next = 1, max = 0;
const hist = [];   // every 5 s: [tick, id, tiles, id, tiles …] of the nations
const PRE = process.env.FROM ? JSON.parse(fs.readFileSync(process.env.FROM, 'utf8')) : null, PT0 = +(process.env.FROMT || 0); let pi = 0;
const save = () => { if (OUT) fs.writeFileSync(OUT, JSON.stringify({ hist, names: g.players.filter(Boolean).map((p) => [p.id, p.name, [p.r, p.g, p.b], p.type]), land: map.landTiles, world: WORLD, winner: g.winner ? [g.winner.name, g.ticks] : null, seed: SEED, opt: OPT, people: { name: 'Schweiz', color: [208, 60, 56], flag: 'CH' }, end: g.ticks, playStart: g.playStart, log, sums, curve: kf, notes: think.notes })); };
while (true) {
  if (PRE && g.ticks < PT0) { while (pi < PRE.log.length && PRE.log[pi][0] <= g.ticks) { const c = PRE.log[pi++][1]; if (c.k !== 'spawn') order(c); } }
  else if (g.phase === 'play' && g.human.alive && g.ticks % 10 === 0) think();
  g.tick(); g.dirtyN = 0; g.dirtyFlag.fill(0); g.events.length = 0;
  if (process.env.DUMP && g.phase === 'play' && (g.ticks - g.playStart) % 600 === 0) {   // pictures of Europe
    const X0 = 2400, Y0 = 330, w = 420, hh = 270, b = Buffer.alloc(w * hh * 3); for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const t = (Y0 + y * 2) * W + X0 + x * 2, p = g.players[g.owner[t]], c = !map.land[t] ? [20, 40, 70] : p && g.owner[t] ? p === g.human ? [255, 30, 30] : [p.r, p.g, p.b] : [200, 200, 190]; b.set(c, (y * w + x) * 3); }
    fs.writeFileSync(process.env.DUMP + '_' + String(Math.round((g.ticks - g.playStart) / 600)).padStart(2, '0') + '.ppm', Buffer.concat([Buffer.from('P6 ' + w + ' ' + hh + ' 255\n'), b])); }
  if (g.ticks % 50 === 0) { const l = [g.ticks]; for (const p of g.players) if (p && p.alive && p.type !== G.PT.BOT) l.push(p.id, p.tiles); hist.push(l); }
  if (g.ticks % 100 === 0) sums.push(g.ticks, g.checksum());
  const m = (g.ticks - g.playStart) / 600, h = g.human;
  if (g.phase === 'play' && g.ticks % 100 === 0) kf.push([g.ticks, h.tiles, h.x0, h.y0, h.x1, h.y1, Math.round(h.troops), Math.round(h.gold)]);
  if (g.phase === 'play' && m >= next) {
    next += m < 10 ? 1 : 2;
    const al = g.players.filter((p) => p && p.alive && p.type !== G.PT.BOT).sort((a, b) => b.tiles - a.tiles);
    console.log('Min ' + m.toFixed(0), (h.tiles / map.landTiles * 100).toFixed(2) + '%', 'Platz ' + (al.indexOf(h) + 1) + '/' + al.length, 'Truppen ' + (h.troops / g.maxTroops(h)).toFixed(2) + ' von ' + Math.round(g.maxTroops(h) / 1000) + 'K', 'Gold ' + (h.gold / 1e6).toFixed(0) + 'M +' + ((h.income || 0) * 60 / 1e6).toFixed(0), 'S/F/H ' + h.cnt[G.UT.CITY] + '/' + h.cnt[G.UT.FACTORY] + '/' + h.cnt[G.UT.PORT], 'Stufen ' + h.units.filter((u) => u.type === G.UT.CITY).reduce((s, u) => s + u.level, 0), 'Spitze ' + al.slice(0, 3).map((p) => p.name + ' ' + (p.tiles / map.landTiles * 100).toFixed(1)).join(', '), 'von ' + h.inc.filter((a) => a.active).map((a) => a.a.name + ' ' + Math.round(a.troops / 1000) + 'K').join(','), 'gegen ' + h.out.filter((a) => a.active).map((a) => (a.tid ? g.players[a.tid].name : 'frei') + ' ' + Math.round(a.troops / 1000) + 'K').join(','), ((Date.now() - t0) / 1000 | 0) + 's');
    save();
  }
  if (!WORLD && !h.alive && g.phase === 'play') { console.log('AUSGESCHIEDEN Min', m.toFixed(1)); break; }
  if (g.winner) { console.log('SIEGER', g.winner.name, m.toFixed(1)); for (let i = 0; i < 50; i++) g.tick(); break; }
  if (m >= MIN) break;
}
save(); console.log(JSON.stringify(S));
