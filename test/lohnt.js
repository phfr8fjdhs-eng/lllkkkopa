// What pays most in the Long game: each building alone on a flat test map in the size of the Earth
// (S = 1), gold per second over MIN minutes. Partner: a peaceful nation with a port and cities as
// destinations; a far realm with 60 ports only so the ships sail at the pace of a full game.
// node test/lohnt.js   (MIN=10 minutes, SEEDS=3; doku/langes-spiel.md, «Was sich lohnt»)
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03f_markt.js', '03b_posture.js', '03d_level.js', '03e_neu.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT;
const W = 2000, H = 1000, MIN = +(process.env.MIN || 10), SEEDS = +(process.env.SEEDS || 3);
const R = (x0, y0, x1, y1, v) => ({ c: 'r', x0, y0, x1, y1, v, sharp: true });
let nr = 9000;
const ME = [0, 0, 500, 500];
function run(build, opt, seed) {
  opt = opt || {};
  const n = ++nr, px = opt.px || 560, foes = [];
  if (opt.partner !== false) foes.push({ name: 'Handelsland', x: px + 100, y: 300, box: [px - 20, 0, px + 300, 500], troops: 60000,
    build: [[UT.PORT, px, 499, 1], [UT.CITY, px + 40, 300, 3], [UT.CITY, px + 200, 300, 3]] });
  const far = [];
  for (let i = 0; i < 60; i++) far.push([UT.PORT, 1440 + i * 9, 499, 1]);
  foes.push({ name: 'Fernland', x: 1700, y: 300, box: [1420, 0, 2000, 500], troops: 60000, build: far });
  const def = { n, title: 'x', lang: true, lock: true, research: true,
    map: { w: W, h: H, seed: 77, shapes: [R(0, 0, W, 500, 1)] },
    me: { x: 250, y: 300, box: opt.box || ME, troops: 60000, gold: 0, build },
    foes, allow: [], quest: { text: '', check: () => ({ ok: false }) }, events: [], tips: [] };
  G.NEUES.push(def);
  const g = new G.Game(G.levelMap(def), { seed, level: n, bots: 0, nations: false, lang: true, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] });
  const h = g.human, acc = { out: 0, inb: 0, rail: 0 };
  let on = false;
  for (const [fn, key] of [['tickTrade', 'sea'], ['tickCargo', 'air'], ['tickTrain', 'rail']]) {
    const o = g[fn];
    g[fn] = function (u) { const a = h.gold; const r = o.apply(this, arguments); if (on && h.gold > a) acc[key === 'rail' ? 'rail' : u.owner === h ? 'out' : 'inb'] += h.gold - a; return r; };
  }
  const step = () => { g.tick(); g.dirtyN = 0; if (g.dirtyFlag) g.dirtyFlag.fill(0); g.events.length = 0; };
  for (let i = 0; i < 600; i++) step();   // 1 min warm-up
  const g0 = h.gold; on = true;
  for (let i = 0; i < MIN * 600; i++) step();
  const sec = MIN * 60;
  return { tot: (h.gold - g0) / sec, rail: acc.rail / sec, out: acc.out / sec, inb: acc.inb / sec, tiles: h.tiles, ports: g.getPorts().length };
}
const avg = (build, opt) => { const s = { tot: 0, rail: 0, out: 0, inb: 0 }; let r; for (let k = 0; k < SEEDS; k++) { r = run(build, opt, 5 + k); for (const key in s) s[key] += r[key] / SEEDS; } s.tiles = r.tiles; s.ports = r.ports; return s; };
const BASE = avg([]);
const ladder = (k, have) => { let s = 0; for (let i = 0; i < k; i++) s += Math.min(1e6, Math.pow(2, (have || 0) + i) * 125000); return s; };
const rows = [];
const add = (label, build, cost, opt) => { const r = avg(build, opt); r.label = label; r.cost = cost; r.own = r.tot - BASE.tot - r.inb; rows.push(r); };
for (const lv of [1, 3, 5, 10]) add('Stadt Stufe ' + lv, [[UT.CITY, 250, 300, lv]], ladder(lv));
add('Fabrik allein', [[UT.FACTORY, 250, 300, 1]], ladder(1));
add('Fabrik + Stadt 1', [[UT.FACTORY, 250, 300, 1], [UT.CITY, 290, 300, 1]], ladder(1) + ladder(1));
add('Fabrik + Stadt 5', [[UT.FACTORY, 250, 300, 1], [UT.CITY, 290, 300, 5]], ladder(1) + ladder(5));
add('Fabrik + 3 Städte 1', [[UT.FACTORY, 250, 300, 1], [UT.CITY, 290, 300, 1], [UT.CITY, 210, 300, 1], [UT.CITY, 250, 340, 1]], ladder(1) + ladder(3));
add('Fabrik 4 + Stadt 1', [[UT.FACTORY, 250, 300, 4], [UT.CITY, 290, 300, 1]], ladder(4) + ladder(1));
add('2 Fabriken + Stadt 1', [[UT.FACTORY, 220, 280, 1], [UT.FACTORY, 220, 340, 1], [UT.CITY, 290, 300, 1]], ladder(2) + ladder(1));
for (const [lv, d] of [[1, 150], [3, 150], [3, 330], [8, 330], [8, 650]]) add('Hafen Stufe ' + lv + ', Partner ' + d + ' Felder', [[UT.PORT, 380, 499, lv]], ladder(lv), { px: 380 + d });
add('Hafen 1, kein Partner', [[UT.PORT, 380, 499, 1]], ladder(1), { partner: false });
add('Fabrik + Stadt 1 + Hafen 1', [[UT.FACTORY, 300, 420, 1], [UT.CITY, 260, 420, 1], [UT.PORT, 380, 499, 1]], ladder(1) + ladder(2), { px: 530 });
add('Flugplatz Stufe 1', [[3.5, 250, 300, 1]], 2e6);
add('Flugplatz Stufe 3', [[3.5, 250, 300, 3]], 2e6 + 2 * 3e6);
const f = (v) => Math.round(v).toLocaleString('de-CH');
console.log('Karte ' + W + 'x' + H + ', ' + MIN + ' min, ' + SEEDS + ' Startwerte, ' + BASE.ports + ' Häfen auf der Welt. Ohne Gebäude (' + f(BASE.tiles) + ' Felder): ' + f(BASE.tot) + ' Gold/s');
console.log('was | kostet | eigenes Gold/s | davon Bahn | Schiffe/Flüge selbst geschickt | von anderen zu mir | bezahlt sich in');
for (const side of [32, 71, 141, 245]) { const r = run([], { box: [0, 0, side, side] }, 5); console.log(['Land ' + f(r.tiles) + ' Felder', '-', f(r.tot - 1500) + ' (ohne Grundeinkommen)', '', '', '', '-'].join(' | ')); }
for (const r of rows) console.log([r.label, f(r.cost), f(r.own), f(r.rail), f(r.out), f(r.inb), r.cost && r.own > 1 ? (r.cost / r.own / 60).toFixed(1) + ' min' : '-'].join(' | '));
