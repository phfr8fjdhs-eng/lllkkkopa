// «Langes Spiel», 27.12.2026: wie ruhig die Kriegsschiffe fahren und schiessen. Auf der Karte der Szene 261.
//   node test/schiffe.js [bild.svg]     (mit einem Dateinamen: die gefahrenen Wege als Bild)
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
for (const f of ['06q_flug.js', '06r_fahrt.js']) (0, eval)(fs.readFileSync(path.join(src, f), 'utf8'));   // (und wie die Pixel-Version sie zeigt)
const G = globalThis.G, UT = G.UT, L0 = G.NEUES.find((x) => x.n === 261), norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
function start(pixel) {
  const L = Object.assign({}, L0, { loop: null, events: [] }); G.levelDef = ((o) => (n) => (n === 261 ? L : o(n)))(G.levelDef);
  const g = new G.Game(G.levelMap(L), { seed: 7, level: 261, bots: 0, nations: false, lang: true, rework: true, pixel: pixel !== false, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick(); g.fx.length = 0; return g;
}
// the way of each ship, a point a second; how far it went and how often it went about (over 130° within 3 s)
function track(g, ships, ticks) {
  const T = ships.map(() => []); let close = 0, near = 1e9; const S = g.S; SHOWN.length = 0; for (const u of ships) SHOWN.push({ t: [], slip: 0, n: 0, spin: 0, off: 0 });
  for (let i = 0; i < ticks; i++) {
    g.tick(); g.fx.length = 0; for (const p of g.players) if (p && p.gold < 1e7) p.gold = 3e7;
    ships.forEach((u, k) => { if (!u.active) return; for (const al of [0, 0.5]) {
      const o = SHOWN[k], x = u.vx, y = u.vy, a = u.va; CLOCK += 50; G.Fahrt.pose(g, u, al, CLOCK); if (x === undefined) continue; const d = Math.hypot(u.vx - x, u.vy - y) / S * 20, w = Math.abs(norm(u.va - a)) * 20; o.n++;
      if (d > 0.5 && Math.abs(norm(Math.atan2(u.vy - y, u.vx - x) - a)) > 0.45) o.slip++; if (d < 0.25 && w > 0.12) o.spin++; o.off = Math.max(o.off, Math.hypot(u.vx - u.x, u.vy - u.y) / S); if (i % 6 === 0 && !al) o.t.push([u.vx, u.vy, u.va]);
    } });
    if (i % 10 === 0) ships.forEach((u, k) => { if (u.active) T[k].push([u.x, u.y]); });
    if (i % 10 === 0) for (let a = 0; a < ships.length; a++) for (let b = a + 1; b < ships.length; b++) { const d = Math.hypot(ships[a].x - ships[b].x, ships[a].y - ships[b].y) / S; near = Math.min(near, d); if (d < 2.5) close++; }
  }
  return { V: shown(), T: T, close: close, near: near, of: ships.map((u, k) => { const t = T[k]; let way = 0, back = 0, last = -9; for (let i = 1; i < t.length; i++) way += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); for (let i = 3; i + 3 < t.length; i++) { const a = [t[i][0] - t[i - 3][0], t[i][1] - t[i - 3][1]], b = [t[i + 3][0] - t[i][0], t[i + 3][1] - t[i][1]]; if (Math.hypot(...a) > 1 && Math.hypot(...b) > 1 && Math.abs(norm(Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]))) > 2.2 && i - last > 4) { back++; last = i; } } return { cls: u.cls, way: way / S, back: back }; }) };
}
const SHOWN = []; let CLOCK = 1000, slip = 0, spin = 0, all = 0, off = 0; const shown = () => { for (const o of SHOWN) { slip += o.slip; spin += o.spin; all += o.n; off = Math.max(off, o.off); } return SHOWN.map((o) => o.t); };
const say = (r) => r.of.map((q) => ['Z', 'S', 'U', 'T', 'A', 'R'][q.cls] + ' ' + q.way.toFixed(0) + '/' + q.back).join('  ');
const pics = [];
{ const g = start(), me = g.human, ships = [[60, 90, 0], [110, 90, 1], [160, 90, 2], [210, 90, 3], [240, 80, 4], [90, 110, 5]].map((q) => g.lv.Q.ship(me, ...q)); const r = track(g, ships, 1800); pics.push(r); console.log('auf Posten, 3 Minuten (Weg/Kehrtwendungen): ' + say(r) + ', zu nahe ' + r.close);
  ok(r.of.every((q) => q.back <= 1), 'niemand dreht auf Posten ständig um'); ok(r.of[2].way < 40 && r.of[3].way < 40, 'U-Boot und Träger bleiben an ihrem Ort'); ok(!r.close, 'keine zwei Schiffe ineinander'); }
{ const g = start(), me = g.human, car = g.lv.Q.ship(me, 90, 90, 3), F = [[80, 84, 0], [80, 96, 0], [100, 82, 1], [100, 98, 2], [84, 74, 4], [110, 90, 0]].map((q) => g.lv.Q.ship(me, ...q)); g.followShip(me, F.map((u) => u.id), car.id);
  const all = [car].concat(F), a = track(g, all, 600); g.moveWarship(me, 92 * g.W + 160, car.id); const b = track(g, all, 2300), d = track(g, all, 600); pics.push(a, b, d);
  console.log('Verband steht: ' + say(a) + '\nVerband fährt: ' + say(b) + ', am nächsten ' + b.near.toFixed(1) + '\nVerband angekommen: ' + say(d) + ', am nächsten ' + d.near.toFixed(1));
  ok(b.of.every((q) => q.back <= 1), 'im Verband dreht keiner unterwegs um'); ok(d.of.every((q) => q.way < (q.cls === 3 || q.cls === 1 ? 6 : 110) && !q.back), 'angekommen liegen sie ruhig'); ok(d.near >= 2.5, 'keiner im anderen'); ok(F.every((u) => Math.hypot(u.x - car.x, u.y - car.y) < 26 * g.S), 'alle sind beim Träger'); }
{ // the same point for eight ships: they spread out
  const g = start(), me = g.human, A = []; for (let i = 0; i < 8; i++) A.push(g.lv.Q.ship(me, 60 + i * 8, 80 + (i % 3) * 8, i % 2 ? 1 : 0)); for (const u of A) g.moveWarship(me, 90 * g.W + 200, u.id); const r = track(g, A, 1500); let n = 1e9; for (const a of A) for (const b of A) if (a !== b && a.patrol !== undefined) n = Math.min(n, Math.hypot(a.patrol % g.W - b.patrol % g.W, ((a.patrol / g.W) | 0) - ((b.patrol / g.W) | 0)) / g.S); pics.push(r);
  console.log('acht zum selben Punkt: ' + say(r) + ', Plätze mindestens ' + n.toFixed(1) + ' auseinander'); ok(n >= 3, 'jedes bekommt seinen eigenen Platz'); }
{ // a battle: how many shots, how long, who wins
  const res = []; for (const mix of [[[1, 1], [1, 1]], [[0, 0, 0], [1]], [[0, 0, 1, 1, 2], [0, 0, 1, 1, 2]], [[0, 0], [0, 0]]]) {
    const g = start(), me = g.human, foe = g.lv.foes[0]; g.declareWar(foe, me); const A = mix[0].map((c, i) => g.lv.Q.ship(me, 120 + i * 9, 78, c)), B = mix[1].map((c, i) => g.lv.Q.ship(foe, 124 + i * 9, 112, c)); let shots = 0, most = 0, t = 0; const seen = new Set();
    for (; t < 3000; t++) { g.tick(); g.fx.length = 0; let f = 0; for (const u of g.units) if (u.active && u.type === UT.SHELL) { f++; if (!seen.has(u.id)) { seen.add(u.id); shots++; } } most = Math.max(most, f); if (!A.some((u) => u.active) || !B.some((u) => u.active)) break; }
    res.push([mix.map((m) => m.length).join(' gegen '), shots, most, t]); console.log('Gefecht ' + JSON.stringify(mix) + ': ' + shots + ' Schüsse in ' + (t / 10).toFixed(0) + ' s, höchstens ' + most + ' zugleich, übrig ' + A.filter((u) => u.active).length + ':' + B.filter((u) => u.active).length);
  } }
console.log('gezeigt: seitwärts ' + (100 * slip / all).toFixed(1) + ' % der Bilder, dreht auf der Stelle ' + (100 * spin / all).toFixed(1) + ' %, höchstens ' + off.toFixed(1) + ' Felder neben der Rechnung');
ok(slip / all < 0.03 && spin / all < 0.02, 'gezeigt fahren sie dorthin, wo der Bug hinzeigt');
if (process.argv[2]) { const C = ['#c33', '#36c', '#393', '#a3a', '#c80', '#088', '#555', '#000']; fs.writeFileSync(process.argv[2], '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 ' + Math.ceil(pics.length / 2) * 124 + '" width="1280"><rect width="100%" height="100%" fill="#dfeaf2"/>' + pics.map((r, i) => '<g transform="translate(' + (i % 2) * 320 + ',' + (Math.floor(i / 2) * 124 - 40) + ')">' + r.V.map((t, k) => t.length ? t.filter((q, i) => i % 5 === 0).map((q) => '<path stroke="' + C[k % 8] + '" stroke-width=".5" d="M' + q[0] + ' ' + q[1] + 'l' + Math.cos(q[2]) * 1.6 + ' ' + Math.sin(q[2]) * 1.6 + '"/>').join('') + '<polyline fill="none" stroke="' + C[k % 8] + '" stroke-width=".3" points="' + t.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ') + '"/><circle cx="' + t[t.length - 1][0] + '" cy="' + t[t.length - 1][1] + '" r="1.6" fill="' + C[k % 8] + '"/>' : '').join('') + '</g>').join('') + '</svg>'); }
console.log(bad ? bad + ' nicht gut' : 'alles gut'); process.exitCode = bad ? 1 : 0;
