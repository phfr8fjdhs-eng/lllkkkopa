// The switch «Rework» (opts.rework, 25.12.2026): off, the ships, fighters and speeds of «Langes Spiel» are those of
// before; on, the new ones. Only in «Langes Spiel», and off when nobody asks for it.
//   node test/schalter.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '03d_level.js', '03e_neu.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, L = G.NEUES.find((q) => q.n === 269), map = G.levelMap(L);
let bad = 0; const ok = (v, t) => { console.log((v ? 'ok     ' : 'FEHLER ') + t); if (!v) bad++; };
const make = (o) => { const g = new G.Game(map, Object.assign({ seed: 7, level: 269, bots: 0, nations: false, lang: true, pixel: true, pfeile: true }, o)); g.setup({ name: 'Ich', color: [208, 92, 84] }); return g; };
const off = make({}), on = make({ rework: true }), classic = make({ rework: true, lang: false });
ok(!off.rework && on.rework && !classic.rework, 'ohne Angabe aus, nur im Langen Spiel an');
ok(off.paceWar === off.pace * 0.6 && off.paceTrade === off.pace && off.tradeMax() === G.LANG.tradeMax, 'aus: Tempo und Zahl der Schiffe wie bisher');
ok(on.paceWar > off.paceWar && on.paceTrade < on.pace && on.tradeMax() > off.tradeMax(), 'an: Kriegsschiffe schneller (seit 30.12.2026), Handelsschiffe langsamer, dafür mehr');
const run = (g) => {
  for (let i = 0; i < 20; i++) g.tick();
  const Q = g.lv.Q, a = Q.ship(g.human, 200, 96, 0), c = Q.ship(g.human, 220, 96, 3), say = g.exec(g.human.id, { k: 'folge', l: [a.id], s: c.id }); let hunted = false, way = 0, x = c.x, y = c.y;
  for (let i = 0; i < 900; i++) { g.tick(); way += Math.hypot(c.x - x, c.y - y); x = c.x; y = c.y; for (const f of g.fx) if (f.k === 'crash') hunted = true; g.fx.length = 0; }
  return { say: say, fol: !!a.fol, crash: hunted, way: way };
};
const x = run(off), y = run(on);
ok(!!x.say && !x.fol && !y.say && y.fol, 'einem Schiff folgen: nur mit Rework');
ok(!x.crash && y.crash, 'Jäger holen Bomber: nur mit Rework');
ok(x.way > 5 && y.way < 5, 'Träger: aus fährt er seine Runden (' + x.way.toFixed(0) + ' Felder), an bleibt er stehen (' + y.way.toFixed(0) + ')');
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
