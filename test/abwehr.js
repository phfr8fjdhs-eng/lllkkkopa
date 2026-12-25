// «Langes Spiel», 27.12.2026: the circles of the air defence on the map are where weapons are really shot down.
// Weapons fly at a launcher from one side and land just inside or just outside the circle Game.samZones gives; the
// simulation decides. Also the warning while aiming (samsOnPath).
//   node test/abwehr.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT;
let bad = 0, n = 0; const ok = (c, t) => { if (!c) { bad++; console.log('FEHLER ' + t); } else n++; };
const L = { n: 9001, lang: true, show: true, map: G.NEUES.find((x) => x.n === 261).map, me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 1e7, build: [[UT.CITY, 20, 20, 1]] },
  foes: [{ name: 'Süd', x: 150, y: 180, box: [0, 154, 300, 200], troops: 90000, gold: 1e9, build: [[UT.SILO, 150, 180, 20]] }], events: [], quest: () => null, allow: {} };
G.levelDef = () => L;
const TECHS = [[], ['abm3'], ['abm3', 'abm4'], ['abm3', 'abm4', 'abm5', 'abmR', 'samS', 'abw3b']];
const TY = [UT.CRUISE, UT.SRBM, UT.ATOM, UT.HYDRO, UT.WARHEAD];
let g, me, foe, silo, s;
function start(cls, lv, tech, hyper) {
  g = new G.Game(G.levelMap(L), { seed: 7, level: 9001, bots: 0, nations: false, lang: true, rework: true, kampf: 'grenzland' });
  g.setup({ name: 'Ich', color: [208, 92, 84] });
  while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  me = g.human; foe = g.lv.foes[0]; silo = foe.units.find((u) => u.type === UT.SILO);
  me.tech = {}; for (const t of tech) me.tech[t] = 1;
  foe.tech = hyper ? { hyper: 1 } : {};
  s = g.levelPlace(me, cls ? 4.5 : UT.SAM, 150, 14, lv);
}
// a real weapon from the silo straight at (x, y) from the south: is it shot down?
function fly(type, x, y) {
  let u;
  if (type === UT.WARHEAD) {   // one warhead of a MIRV on its own (Game.split gives each such a flight)
    u = g.newUnit(type, foe, silo.tile); u.sx = x; u.sy = 170; u.x = x; u.y = 170; u.dx = x; u.dy = y; u.prog = 0; u.dist = Math.abs(170 - y); u.speed = g.weaponBase(type); u.delay = 0; u.tid = me.id; g.addUnit(u);
  } else { g.launch(foe, type, silo, y * g.W + x); u = g.nukes[g.nukes.length - 1]; }
  if (!u || u.type !== type) throw new Error('kein Start: ' + G.UNAME[type]);
  let hit = false;
  for (let i = 0; i < 3000 && u.active; i++) { g.tick(); for (const f of g.fx) if (f.k === 'pop') hit = true; g.fx.length = 0; }
  if (u.active) throw new Error('fliegt noch');
  return hit;
}
for (const cls of [0, 1]) for (const lv of [1, 6]) for (const tech of TECHS) for (const hyper of cls ? [false] : [false, true]) {
  if (!cls && tech.length && tech.length < 4) continue;
  for (const ty of TY) {
    start(cls, lv, tech, hyper);
    const name = G.UNAME[ty].replace('\u00ad', ''), tag = (cls ? 'Raketenabwehr' : 'Flugabwehr') + ' Stufe ' + lv + ' [' + tech + ']' + (hyper ? ' gegen Hyperschall' : '') + ', ' + name;
    const z = g.samZones(s, foe).find((q) => q.types.indexOf(ty) >= 0), r = z ? z.r : 0;
    if (!r) { ok(!fly(ty, s.x, Math.round(s.y + g.samRange(s) * 0.5)), tag + ': ohne Kreis abgefangen'); continue; }
    for (const inside of [true, false]) {
      if (!inside) start(cls, lv, tech, hyper);
      const y = inside ? Math.floor(s.y + r - 0.5) : Math.ceil(s.y + r + 0.5), warn = g.samsOnPath(foe, s.x, 180, s.x, y, ty).length === 1;
      ok(warn === inside, tag + ': die Warnung beim Zielen stimmt nicht'); ok(fly(ty, s.x, y) === inside, tag + ': ' + (y - s.y) + ' Felder weg, Kreis ' + r.toFixed(1) + (inside ? ', nicht abgefangen' : ', trotzdem abgefangen'));
    }
  }
}
console.log(n + ' Fälle gut' + (bad ? ', ' + bad + ' nicht gut' : ', alles gut')); process.exitCode = bad ? 1 : 0;
