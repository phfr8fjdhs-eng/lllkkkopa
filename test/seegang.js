// «Rework»: was man von den Schiffen wirklich sieht (src/06r_fahrt.js mit dem Auseinanderschieben, wie in 06_view.js).
//   node test/seegang.js [svg-Datei]
// Sechs Lagen mit vielen Schiffen, 30 Bilder pro Sekunde. Gezählt wird pro Schiff und Minute, was Lenno gestört hat: Rümpfe
// ineinander, seitwärts rutschen, auf der Stelle drehen, Schwabbeln (die Drehrichtung wechselt), Kehrtwenden.
'use strict';
const path = require('path'), fs = require('fs'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
globalThis.G.Rework = { on: true };
(0, eval)(fs.readFileSync(path.join(src, '06q_flug.js'), 'utf8')); (0, eval)(fs.readFileSync(path.join(src, '06r_fahrt.js'), 'utf8'));
const G = globalThis.G, UT = G.UT, F = G.Fahrt, FPS = 30, norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const LEN = { boat: 1.7, trade0: 2.6, trade1: 3.5, trade2: 4.7, war0: 3.3, war1: 5.1, war2: 3.4, war3: 6, war4: 3.6, war5: 3.4 }, MIN = { boat: 9, trade0: 7, trade1: 8, trade2: 9.5, war0: 16, war1: 22, war2: 15, war3: 26, war4: 17, war5: 16 };   // (as in src/06m_real.js)
const kind = (u) => u.type === UT.WARSHIP ? 'war' + (u.cls || 0) : u.type === UT.TRADE ? 'trade' + (u.kind || 0) : 'boat', len = (u, zz) => Math.max(MIN[kind(u)], LEN[kind(u)] * zz);
const map = G.NEUES.find((x) => x.n === 261).map, B = [[UT.CITY, 60, 20, 6], [UT.PORT, 90, 43, 12], [UT.PORT, 210, 43, 12]], C = [[UT.CITY, 60, 175, 4], [UT.PORT, 90, 157, 12], [UT.PORT, 210, 157, 12]];
const L = { n: 9005, lang: true, show: true, map: map, me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 1e10, build: B }, foes: [{ name: 'Süd', x: 150, y: 180, box: [0, 154, 300, 200], troops: 60000, gold: 1e10, build: C }], events: [], quest: () => null, allow: [] };
G.levelDef = () => L;
function start(war) {
  const g = new G.Game(G.levelMap(L), { seed: 11, level: 9005, bots: 0, nations: false, lang: true, rework: true, eco: true, kampf: 'grenzland' }); g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human, foe = g.lv.foes[0]; g.langNationTech = function () {}; for (const p of [me, foe]) p.st = { oel: 1e9, stahl: 1e9, elek: 1e9 }; if (war) g.declareWar(me, foe); return { g: g, me: me, foe: foe };
}
const ship = (o, p, x, y, cls) => { const u = o.g.lv.Q.ship(p, x, y, cls); u.hp = o.g.shipFull(u); return u; };
// hull in hull: seven points along the one, inside the other's oval
function inside(a, b, zz) {
  const la = len(a, zz) / zz, lb = len(b, zz) / zz, ca = Math.cos(a.va), sa = Math.sin(a.va), cb = Math.cos(b.va), sb = Math.sin(b.va);
  for (let i = -3; i <= 3; i++) { const x = a.vx + ca * la * 0.15 * i - b.vx, y = a.vy + sa * la * 0.15 * i - b.vy, u = (x * cb + y * sb) / (lb * 0.48), v = (y * cb - x * sb) / (lb * 0.1); if (u * u + v * v < 1) return true; }
  return false;
}
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); }, pics = [];
const total = { min: 0, pair: 0, slip: 0, spin: 0, wob: 0, about: 0, jump: 0 };
function watch(name, o, secs, zz, step) {
  const g = o.g, S = g.S, z = zz / S, m = { min: 0, pair: 0, slip: 0, spin: 0, wob: 0, about: 0, jump: 0 }, R = new Map(), tracks = new Map(); let now = 1000;
  for (let t = 0; t < secs * 10; t++) {
    if (step) step(t); g.tick(); g.fx.length = 0; g.events.length = 0;
    for (let k = 0; k < FPS / 10; k++) {
      now += 1000 / FPS; const al = k / (FPS / 10), A = g.units.filter((u) => u.active && (u.type === UT.WARSHIP || u.type === UT.TRADE || u.type === UT.TRANSPORT));
      for (const u of A) F.pose(g, u, al, now); F.spread(g, A.slice(), (u) => len(u, zz), z, now);
      for (const u of A) {
        let r = R.get(u); if (!r) { R.set(u, { x: u.vx, y: u.vy, a: u.va, w: 0, dir: 0, sw: 0, was: 0, cnt: false, h: [], n: 0 }); tracks.set(u, []); continue; }
        const dx = (u.vx - r.x) / S * FPS, dy = (u.vy - r.y) / S * FPS, v = Math.hypot(dx, dy), w = norm(u.va - r.a) * FPS; r.x = u.vx; r.y = u.vy; r.a = u.va; m.min += 1 / FPS / 60;
        if (v > 60) m.jump++; if (v > 0.5 && Math.abs(norm(Math.atan2(dy, dx) - u.va)) > 0.5) m.slip += 1 / FPS; if (v < 0.25 && Math.abs(w) > 0.1) m.spin += 1 / FPS;
        r.w += (w - r.w) * 0.2; const d = r.w > 0.06 ? 1 : r.w < -0.06 ? -1 : 0;   // (a swing counts from 8 degrees each way: less nobody sees)
        if (d && d !== r.dir) { r.was = r.dir && now - r.at < 2500 ? Math.abs(r.sw) : 0; r.dir = d; r.sw = 0; r.cnt = false; } if (d) { r.at = now; r.sw += w / FPS; if (!r.cnt && r.was > 0.14 && Math.abs(r.sw) > 0.14) { m.wob++; r.cnt = true; } }
        if (++r.n % 10 === 0) { r.h.push(u.va); if (r.h.length > 12) r.h.shift(); let q = 0; for (let i = 1; i < r.h.length; i++) q += norm(r.h[i] - r.h[i - 1]); if (Math.abs(q) > 2.3) { m.about++; r.h.length = 0; } tracks.get(u).push([u.vx / S, u.vy / S]); }
      }
      if (t % 2 === 0 && !k) { for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j], q = (len(a, zz) + len(b, zz)) / 2 / z; if (Math.abs(a.vx - b.vx) < q && Math.abs(a.vy - b.vy) < q && (inside({ vx: a.vx / S, vy: a.vy / S, va: a.va, type: a.type, cls: a.cls, kind: a.kind }, { vx: b.vx / S, vy: b.vy / S, va: b.va, type: b.type, cls: b.cls, kind: b.kind }, zz) || inside({ vx: b.vx / S, vy: b.vy / S, va: b.va, type: b.type, cls: b.cls, kind: b.kind }, { vx: a.vx / S, vy: a.vy / S, va: a.va, type: a.type, cls: a.cls, kind: a.kind }, zz))) m.pair += 0.2; } }
    }
  }
  const q = (v) => (v / m.min).toFixed(2); console.log(name.padEnd(26) + 'Zoom ' + String(zz).padEnd(3) + ' pro Schiff und Minute: ineinander ' + q(m.pair) + ' s, seitwärts ' + q(m.slip) + ' s, auf der Stelle ' + q(m.spin) + ' s, schwabbelt ' + q(m.wob) + '-mal, Kehren ' + q(m.about) + ', Sprünge ' + m.jump + '  (' + R.size + ' Schiffe)');
  for (const k of Object.keys(total)) total[k] += m[k]; pics.push([name + ' ' + zz, [...tracks.values()]]);
}
for (const zz of (process.env.ZOOM ? [+process.env.ZOOM] : [8, 2.5])) {
  { const o = start(); for (let i = 0; i < 12; i++) ship(o, o.me, 100 + (i % 4) * 9, 75 + (i / 4 | 0) * 9, [0, 1, 4, 0, 2, 5][i % 6]); watch('ohne Befehl', o, 90, zz); }
  { const o = start(), A = []; for (let i = 0; i < 10; i++) A.push(ship(o, o.me, 60 + i * 8, 75 + (i % 3) * 9, [0, 1, 0, 4, 2][i % 5])); watch('alle an denselben Ort', o, 90, zz, (t) => { if (t === 20 || t === 450) for (const u of A) o.g.moveWarship(o.me, 100 * o.g.W + (t === 20 ? 200 : 90), u.id); }); }
  { const o = start(), A = []; for (let i = 0; i < 9; i++) A.push(ship(o, o.me, 80 + (i % 3) * 9, 75 + (i / 3 | 0) * 9, i === 4 ? 3 : [0, 1, 0, 2][i % 4])); o.g.followShip(o.me, A.map((u) => u.id), A[4].id); watch('Verband kehrt um', o, 120, zz, (t) => { if (t % 300 === 20) o.g.moveWarship(o.me, 95 * o.g.W + (t % 600 === 20 ? 200 : 90), A[4].id); }); }
  { const o = start(true); for (let i = 0; i < 7; i++) { ship(o, o.me, 110 + i * 9, 70, [0, 1, 0, 4, 1][i % 5]); ship(o, o.foe, 110 + i * 9, 128, [0, 1, 0, 4, 1][i % 5]); } watch('Gefecht 7 gegen 7', o, 90, zz, (t) => { for (const u of o.g.units) if (u.type === UT.WARSHIP) u.hp = Math.max(u.hp, 900); if (t === 20) o.me.units.filter((u) => u.type === UT.WARSHIP).forEach((u, i) => o.g.moveWarship(o.me, 104 * o.g.W + 110 + i * 9, u.id)); }); }
  { const o = start(true); for (let i = 0; i < 6; i++) ship(o, o.me, 90 + i * 22, 95 + (i % 2) * 14, [0, 4, 0][i % 3]); watch('Handel und Patrouille', o, 120, zz, (t) => { if (t % 25 === 0) { const P = o.g.units.filter((u) => u.type === UT.PORT); const a = P[(t / 25) % 4], b = P[((t / 25) + 1 + (t / 100 | 0) % 3) % 4]; if (a !== b) o.g.startTrade ? o.g.startTrade(a, b) : 0; } }); }
  { const o = start(), A = []; for (let i = 0; i < 6; i++) A.push(ship(o, o.me, 120 + i * 9, 90, i % 3 === 1 ? 1 : 0)); let s = 7; watch('immer neue Befehle', o, 90, zz, (t) => { if (t % 15 === 0) { s = (s * 1103515245 + 12345) & 0x7fffffff; const u = A[(t / 15) % 6]; o.g.moveWarship(o.me, (70 + (s >> 8) % 60) * o.g.W + 70 + (s >> 16) % 160, u.id); } }); }
}
const q = (k) => total[k] / total.min;
console.log('zusammen: ineinander ' + q('pair').toFixed(2) + ' s, seitwärts ' + q('slip').toFixed(2) + ' s, auf der Stelle ' + q('spin').toFixed(2) + ' s, schwabbelt ' + q('wob').toFixed(2) + ', Kehren ' + q('about').toFixed(2));
ok(q('pair') < 0.4, 'kein Rumpf in einem anderen'); ok(q('slip') < 0.5, 'niemand rutscht seitwärts'); ok(q('spin') < 0.2, 'niemand dreht auf der Stelle'); ok(q('wob') < 0.7, 'niemand schwabbelt'); ok(!total.jump, 'niemand springt');
if (process.argv[2]) { const c = ['#c33', '#36c', '#393', '#a3a', '#c80', '#088', '#555', '#000']; fs.writeFileSync(process.argv[2], '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 ' + Math.ceil(pics.length / 2) * 124 + '" width="1280"><rect width="100%" height="100%" fill="#dfeaf2"/>' + pics.map((r, i) => '<g transform="translate(' + (i % 2) * 320 + ',' + (Math.floor(i / 2) * 124 - 40) + ')"><text x="4" y="52" font-size="8">' + r[0] + '</text>' + r[1].map((t, k) => '<path fill="none" stroke-width="0.5" stroke="' + c[k % 8] + '" d="M' + t.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + '"/>').join('') + '</g>').join('') + '</svg>'); }
console.log(bad ? bad + ' nicht gut' : 'alles gut'); process.exitCode = bad ? 1 : 0;
