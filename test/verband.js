// «Langes Spiel», 26.12.2026: fighters against bombers, and ships that follow a ship. On the map of scene 261.
//   node test/verband.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, L0 = G.NEUES.find((x) => x.n === 261);
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
function start() {
  const L = Object.assign({}, L0, { loop: null, events: [] });
  G.levelDef = ((o) => (n) => (n === 261 ? L : o(n)))(G.levelDef);
  const g = new G.Game(G.levelMap(L), { seed: 7, level: 261, bots: 0, nations: false, lang: true, rework: true, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] });
  while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human;
  return { g: g, me: me, foe: g.lv.foes[0] };
}
// ---------- fighters: a bomber at the field itself is shot down, one that passes far away is left alone
function raid(tx, ty, tech) {
  const o = start(), g = o.g, f = o.me.units.find((u) => u.type === UT.SILO && u.cls === 1), h = o.foe.units.find((u) => u.type === UT.SILO && u.cls === 1);
  g.has = ((was) => function (p, k) { return p === o.me && k === 'luft2' ? tech : was.call(this, p, k); })(g.has);
  const b = g.newPlane(o.foe, UT.BOMBER, h, tx, ty); g.addUnit(b); g.declareWar(o.foe, o.me); let up = 0, crash = 0, far = 0;
  for (let i = 0; i < 900; i++) {
    g.tick(); for (const x of g.fx) if (x.k === 'crash') crash++; g.fx.length = 0;
    for (const n of g.nukes) if (n.active && n.type === UT.FIGHTER) { up = 1; far = Math.max(far, Math.hypot(n.x - f.x, n.y - f.y)); }
  }
  return { up: up, crash: crash, far: far, r: g.airRange(f) * G.LANG.fighterR, S: g.S, left: g.nukes.filter((n) => n.active && n.type === UT.FIGHTER).length, b: b };
}
let r = raid(176, 26, true); ok(r.up && r.crash === 1 && !r.b.active, 'Bomber über dem Flugplatz: abgeschossen (Jäger flog bis ' + r.far.toFixed(0) + ' von ' + r.r.toFixed(0) + ' Feldern)');
ok(r.far <= r.r + 8 * r.S, 'der Jäger bleibt in seinem Umkreis'); ok(!r.left, 'der Jäger ist wieder zu Hause');
r = raid(176, 26, false); ok(!r.up && !r.crash, 'ohne Forschung «Abfangjäger» steigt keiner auf');
{ const o = start(), g = o.g, f = o.me.units.find((u) => u.type === UT.SILO && u.cls === 1), R = g.airRange(f) * G.LANG.fighterR;
  const h = o.foe.units.find((u) => u.type === UT.SILO && u.cls === 1), b = g.newPlane(o.foe, UT.BOMBER, h, 176, 26); ok(g.canCatch(f, b, R), 'er kann den Bomber erreichen');
  ok(!g.canCatch(f, b, 2), 'ein viel zu kleiner Umkreis: er bleibt unten'); }
// ---------- ships
const o = start(), g = o.g, me = o.me, mk = (x, y, c) => { return g.lv.Q.ship(me, x, y, c); };
const run = (n, each) => { for (let i = 0; i < n; i++) { g.tick(); g.fx.length = 0; if (each) each(i); } };
const car = mk(130, 76, 3), d1 = mk(110, 70, 0), d2 = mk(112, 80, 0), sub = mk(150, 84, 2), bb = mk(160, 70, 1), S = g.S, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S;
const flock = [d1, d2, sub, bb], ids = flock.map((u) => u.id);
ok(g.exec(me.id, { k: 'folge', l: ids, s: car.id }) === '' && flock.every((u) => u.fol === car.id), 'vier Schiffe folgen dem Träger');
run(400); ok(flock.every((u) => dist(u, car) < 22), 'sie sind bei ihm: ' + flock.map((u) => dist(u, car).toFixed(1)).join(', '));
g.exec(me.id, { k: 'ship', t: 92 * g.W + 230, s: car.id }); let worst = 0, sum = 0, n = 0, together = 1e9;
run(700, (i) => { if (i > 80 && car.path && car.leg === 'order') for (const u of flock) { const d = dist(u, car); worst = Math.max(worst, d); sum += d; n++; } for (const a of flock) for (const b of flock) if (a !== b && i > 80) together = Math.min(together, dist(a, b)); });
ok(car.x > 190 && flock.every((u) => dist(u, car) < 22), 'er fährt weg, sie kommen mit: ' + flock.map((u) => dist(u, car).toFixed(1)).join(', '));
ok(worst < 30, 'unterwegs im Mittel ' + (sum / Math.max(1, n)).toFixed(1) + ', höchstens ' + worst.toFixed(1) + ' weg');
g.exec(me.id, { k: 'ship', t: 70 * g.W + 60, s: d1.id }); ok(!d1.fol, 'ein eigener Befehl löst es'); ok(d2.fol === car.id, 'die anderen bleiben');
g.exec(me.id, { k: 'folge', l: [car.id], s: bb.id }); ok(!bb.fol && car.fol === bb.id && d2.fol === bb.id && sub.fol === bb.id, 'der Träger folgt dem Schlachtschiff: alle folgen ihm, kein Kreis');
g.exec(me.id, { k: 'folge', l: [d1.id], s: car.id }); ok(d1.fol === bb.id, 'wer einem Folgenden folgt, folgt dem Führer');
ok(g.exec(me.id, { k: 'folge', l: [bb.id], s: bb.id }) !== '' && g.exec(me.id, { k: 'folge', l: 'x', s: NaN }) !== '' && g.exec(me.id, { k: 'folge', l: [NaN, null, {}], s: bb.id }) !== '', 'unsinnige Befehle werden abgelehnt');
g.removeUnit(bb); run(10); ok([car, d1, d2, sub].every((u) => !u.active || !u.fol), 'der Führer ist weg: sie sind frei');
run(200); ok([car, d1, d2, sub].every((u) => !u.active || (u.x === u.x && !g.map.land[u.tile])), 'und fahren weiter auf Wasser');
console.log(bad ? bad + ' nicht gut' : 'alles gut'); process.exitCode = bad ? 1 : 0;
