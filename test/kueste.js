// «Rework», Schiffe an der Küste und weite Wege (Lenno, 27.12.2026: «neu gekaufte Schiffe teleportieren herum, vor allem nahe
// der Küste, Heimruf geht über weite Distanz nicht»). Auf der Erde mit allen Nationen und Bots, wie die Pixel-Seite startet:
//   node --max-old-space-size=4096 test/kueste.js [ticks Vorlauf=1500]
// Häfen in Hamburg, Genua, Istanbul und Lissabon, dort je zwei Schiffe gekauft und weggeschickt, nach einer Minute heimgerufen.
// Gemessen wird, was man sieht (src/06r_fahrt.js, 30 Bilder pro Sekunde): Sprünge, Zeit an Land, wie weit das Bild
// neben dem Spiel liegt; und wie lange ein Befehl braucht, bis das Schiff fährt.
'use strict';
const fs = require('fs'), path = require('path'), root = path.resolve(process.env.ROOT || path.join(__dirname, '..')), src = path.join(root, 'src');
for (const f of ['00_util', '01_map', '02_path', '03_game', '03c_res', '03b_posture', '04_units', '04b_rail', '04c_lang', '04d_welt', '04e_stufen', '04f_waffen', '04g_front', '04h_handel', '04j_abwehr', '04k_vorrat', '04u_liefern', '04l_angriff', '04m_luft', '04n_bomben', '04o_flotte', '04p_wege', '04q_oel', '04r_pacht', '04s_weite', '04t_bomber', '04v_plan', '04w_warum', '04x_enge', '04y_bitte', '04z_chipwerk', '04za_abfang', '05_ai', '05c_weltai', '05d_planai']) require(path.join(src, f + '.js'));
globalThis.G.Rework = { on: true };
(0, eval)(fs.readFileSync(path.join(src, '06q_flug.js'), 'utf8')); (0, eval)(fs.readFileSync(path.join(src, '06r_fahrt.js'), 'utf8'));
const G = globalThis.G, UT = G.UT, F = G.Fahrt, FPS = 30, PRE = +(process.argv[2] || 1500);
const sharp = require(process.env.SHARP || '/opt/npm-tools/node_modules/sharp');
async function gray(b64) {
  const r = await sharp(Buffer.from(b64, 'base64'), { limitInputPixels: false }).raw().toBuffer({ resolveWithObject: true });
  const ch = r.info.channels, n = r.info.width * r.info.height, out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = r.data[i * ch];
  return out;
}
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
(async () => {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(root, 'build', f), 'utf8')), def = read('erde.json'), l = read('laender.json');
  const map = G.buildWorld(def, await gray(def.png), await gray(def.mag), await gray(def.hgt), { isles: true });
  G.attachSites(map, l, await gray(l.png));
  const g = new G.Game(map, { seed: 7, bots: 600, difficulty: 1, spawnTicks: 50, nations: true, lang: true, zellen: true, rework: true, pixel: true, kampf: 'grenzland', pfeile: true, bahn: true, hafen: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] });
  const LATS = G.rowLats(g.H, { proj: 'pat', lat: def.lat || [-57.5, 79.5] }), W = g.W, H = g.H, S = g.S, at = (lon, lat) => { const x = Math.round((lon - G.EARTH_LON0) / 360 * W); let y = 0, b = 1e9; const L = LATS; for (let i = 0; i < H; i++) if (Math.abs(L[i] - lat) < b) { b = Math.abs(L[i] - lat); y = i; } return y * W + x; };
  const me = g.human; for (let r = 0, t0 = at(10, 51); r < 60 && me.spawn === undefined; r += 3) { const t = t0 + r; if (g.canSpawnAt(t)) { g.exec(me.id, { k: 'spawn', t: t }); break; } }
  const step = () => { g.tick(); g.fx.length = 0; g.events.length = 0; };
  while (g.ticks < PRE) step();
  me.gold = 1e12; g.opts.infiniteGold = true; me.st = { oel: 1e9, stahl: 1e9, elek: 1e9 }; g.langNationTech = function () {};
  // ports at four coasts
  const near = (t, R) => { for (let r = 0; r < R; r++) for (let k = 0; k < Math.max(1, 8 * r); k++) { const a = k / Math.max(1, 8 * r) * 2 * Math.PI, x = Math.round(t % W + Math.cos(a) * r), y = Math.round((t / W | 0) + Math.sin(a) * r), q = y * W + x; if (map.shore[q] && map.land[q]) { const w = g.portWater(q); if (w >= 0 && map.wcomp[w] === map.wcomp[OCEAN]) return q; } } return -1; };
  let OCEAN = at(-30, 40);
  const P = [['Hamburg', 9.5, 53.9], ['Genua', 9, 44.4], ['Istanbul', 29, 41], ['Lissabon', -9.2, 38.7]].map((c) => { const t = near(at(c[1], c[2]), 80); if (t < 0) { const q = at(c[1], c[2]); throw new Error(c[0]); } const u = g.newUnit(UT.PORT, me, t); u.built = true; u.level = 3; u.water = g.portWater(t); g.addUnit(u); return { n: c[0], u: u }; });
  const far = [at(-40, 30), at(-60, 38)], ships = [], M = new Map(); let now = 1000;
  const start = P.map((p) => p.u);
  for (const p of P) for (let i = 0; i < 2; i++) {
    const u = g.newUnit(UT.WARSHIP, me, p.u.water); Object.assign(u, { cls: i ? 3 : 0, mk: 1, patrol: 0, shotAt: 0, target: null, path: null, pi: 0, wait: false, fit: '' }); u.hp = G.SHIP_CLASS[u.cls].hp; g.langShip(u); g.addUnit(u);
    // half go close by along the coast, half far out
    const w = p.u.water, t = i ? far[P.indexOf(p) % 2] : g.waterNear(w + Math.round(20 * S), 12) >= 0 ? g.waterNear(w + Math.round(20 * S), 12) : w;
    u.patrol = t; u.req = 0; g.sail(u, t, true, 'order'); ships.push(u); M.set(u, { n: p.n + (i ? ' Träger weit' : ' Zerstörer nah'), t0: g.ticks, go: -1, jump: 0, max: 0, dry: 0, off: 0, X: null });
  }
  const run = (secs) => {
    for (let t = 0; t < secs * 10; t++) {
      step();
      for (const u of ships) { const m = M.get(u); if (!u.active) { if (m.home === undefined) m.home = g.ticks; continue; } u.hp = 1e6; if (m.go < 0 && u.path && u.pi < u.path.length - 1 && !u.wait) m.go = g.ticks - m.t0; }
      for (let k = 0; k < 3; k++) {
        now += 1000 / FPS; const L = ships.filter((u) => u.active); for (const u of L) F.pose(g, u, k / 3, now); F.spread(g, L.slice(), () => 30, 6, now);
        for (const u of L) { const m = M.get(u); if (m.X) { const d = Math.hypot(u.vx - m.X[0], u.vy - m.X[1]) * FPS / S; if (d > m.max) m.max = d; if (d > 14) m.jump++; } m.X = [u.vx, u.vy]; if (map.land[Math.round(u.vy) * W + Math.round(u.vx)]) m.dry++; const o = Math.hypot(u.vx - u.x, u.vy - u.y) / S; if (o > m.off) m.off = o; }
      }
    }
  };
  const say = (t) => { console.log(t); for (const u of ships) { const m = M.get(u); console.log('  ' + m.n.padEnd(26), 'fährt nach', (m.go / 10).toFixed(1), 's, schnellste Bewegung', m.max.toFixed(1), 'Felder/s, Sprünge', m.jump, ', an Land', (m.dry / FPS).toFixed(1), 's, neben dem Spiel höchstens', m.off.toFixed(1), u.active ? 'Rest ' + (u.path ? u.path.length - 1 - u.pi : '-') + ' ' + (u.leg || '') : 'im Hafen'); } };
  run(60); say('gekauft und losgeschickt:');
  ok([...M.values()].every((m) => m.go <= 50), 'jeder Befehl fährt nach höchstens 5 s');
  ok([...M.values()].every((m) => !m.jump), 'kein Schiff springt'); ok([...M.values()].every((m) => m.dry < 1.6 * FPS), 'keines fährt über Land (höchstens eine Ecke gestreift)');
  // each called to a port at another coast
  for (const u of ships) { const m = M.get(u); m.t0 = g.ticks; m.go = -1; m.jump = m.max = m.dry = m.off = 0; m.path = u.path; const i = ships.indexOf(u) >> 1; m.r = g.exec(me.id, { k: 'dock', s: u.id, t: start[(i + 2) % 4].tile }); if (m.r) console.log('  ' + m.n, m.r); }
  const w0 = new Map(ships.map((u) => [u, u.path])); let n = 0; const got = new Map();
  for (; n < 600; n++) { run(0.1); for (const u of ships) if (!got.has(u) && (!u.active || (u.path && u.path !== w0.get(u) && u.leg === 'dock' && !u.wait))) got.set(u, n / 10); if (got.size === ships.length && n > 200) break; }
  console.log('Heimruf, Weg bereit nach s:', ships.map((u) => got.has(u) ? got.get(u).toFixed(1) : 'nie').join(' ')); say('heimgerufen:');
  ok(got.size === ships.length && [...got.values()].every((v) => v <= 5), 'jeder Heimruf wirkt nach höchstens 5 s');
  ok([...M.values()].every((m) => !m.jump), 'kein Schiff springt nach dem Heimruf');
  for (const u of ships) M.get(u).rest = u.path ? u.path.length - u.pi : 0;
  let k = 0; while (ships.some((u) => u.active && u.storing) && k++ < +(process.env.ENDE || 600)) step();
  ok(ships.every((u) => !u.active || (u.path && u.path.length - u.pi < M.get(u).rest - 50)), 'alle sind da oder kommen näher (' + ships.filter((u) => !u.active).length + ' von ' + ships.length + ')'); for (const u of ships) if (u.active) console.log('  nicht da:', M.get(u).n, u.leg, !!u.storing, u.wait, u.path && u.path.length - u.pi);
  console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
})();
