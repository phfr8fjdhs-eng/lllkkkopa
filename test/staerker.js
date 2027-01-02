// «Rework»: can the stronger take the other? (26.12.2026, Lenno: «man soll schon jemanden einnehmen können, wenn man
// stärker ist», no war of positions.) Two realms side by side, the attacker with k times the towns and troops of the other.
// It attacks as a person would, the other strikes back and digs in. How long until the other gives up, and at what loss?
//   node test/staerker.js [zellen]
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, S = G.NEUES.find((x) => x.n === 303), ZELLEN = process.argv[2] === 'zellen';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
function duel(k, o) {
  o = o || {};
  const c = (n) => Math.max(1, Math.round(n)), L = { n: 9002, lang: true, rework: true, eco: true, title: '', text: '', map: Object.assign({}, S.map, { w: 380, h: 200 }), allow: S.allow, quest: S.quest, cam: [150, 80, 4], events: [],
    me: { x: 80, y: 80, box: [0, 0, 159, 199], troops: 1, gold: 3e9, build: [[UT.CITY, 80, 80, c(10 * k)], [UT.CITY, 60, 40, c(8 * k)], [UT.CITY, 60, 140, c(6 * k)], [UT.FACTORY, 40, 100, c(8 * k)]] },
    foes: [{ name: 'Feind', x: 240, y: 80, box: [159, 0, 320, 199], troops: 1, gold: 3e9, build: [[UT.CITY, 225, 80, 10], [UT.CITY, 260, 40, 8], [UT.CITY, 260, 140, 6], [UT.FACTORY, 280, 110, 8]] }] };
  const old = G.levelDef; G.levelDef = (n) => (n === 9002 ? L : old(n));
  const g = new G.Game(G.levelMap(L), { seed: o.seed || 5, level: 9002, bots: 0, nations: false, lang: true, rework: true, eco: true, zellen: ZELLEN, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  G.levelDef = old;
  const me = g.human, foe = g.lv.foes[0]; g.langNationTech = () => {}; me.tech = {}; foe.tech = {}; me.gold = foe.gold = 3e9;
  me.troops = g.maxTroops(me) * 0.9; foe.troops = g.maxTroops(foe) * 0.9;
  for (const q of o.tech || []) g.techDone(me, q);
  if (o.dig) { g.trench(foe, g.trenchLine(foe, me, 60)); foe.gr = foe.gr.map((v, i) => (i % 3 === 1 ? -999 : v)); }
  const W = g.W, t0 = g.ticks, land = foe.tiles; let turn = 0;
  for (; g.ticks - t0 < 9000 && foe.alive && foe.tiles > land * 0.05 && me.alive; ) {
    if ((g.ticks - t0) % 50 === 0) {
      const out = me.out.filter((a) => a.active && a.tid === foe.id), part = me.troops / g.maxTroops(me);
      if (!out.length && part > 0.45) {   // in turn a wedge towards the next town and a section behind it
        const towns = foe.units.filter((u) => u.type === UT.CITY).sort((a, b) => a.x - b.x), t = towns[turn % Math.max(1, towns.length)]; turn++;
        let from = -1, bd = 1e9; if (t) for (const b of me.border) for (const n of [b + 1, b - 1, b + W, b - W]) if (g.owner[n] === foe.id) { const d = Math.hypot(b % W - t.x, ((b / W) | 0) - t.y); if (d < bd) { bd = d; from = b; } }
        if (t && from >= 0 && turn % 3) g.attack(me, foe.id, me.troops * 0.6, -1, t.tile, 2, from); else g.attack(me, foe.id, me.troops * 0.6, -1);
      }
      for (const a of foe.inc) if (a.active && !foe.out.some((b) => b.active)) { const n = Math.min(foe.troops - g.maxTroops(foe) * 0.3, a.troops * 1.1); if (n > 0) g.attack(foe, me.id, n, -1); }   // much as the nations do (strikeBack), but keeping a third at home
    }
    g.tick();
  }
  const r = me.wst && me.wst[foe.id] || {}, min = (g.ticks - t0) / 600;
  return { min, won: !foe.alive || foe.tiles <= land * 0.05, land: 1 - (foe.alive ? foe.tiles : 0) / land, lost: r.lost || 0, kill: r.kill || 0 };
}
const show = (n, r) => { console.log('       ' + n.padEnd(38) + (r.won ? 'fällt nach ' + r.min.toFixed(1) + ' min' : 'steht nach ' + r.min.toFixed(0) + ' min, ' + (100 * r.land).toFixed(0) + ' % Land weg').padEnd(34) + 'Verluste ' + Math.round(r.lost / 1e4) + 'K gegen ' + Math.round(r.kill / 1e4) + 'K'); return r; };
const R = {}; for (const k of [0.7, 1, 1.3, 1.6, 2, 3]) R[k] = show(k + '-mal so stark', duel(k));
const d16 = show('1.6-mal, Gegner eingegraben', duel(1.6, { dig: 1 })), d2 = show('2-mal, Gegner eingegraben', duel(2, { dig: 1 })), h16 = show('1.6-mal, eingegraben, mit Haubitzen', duel(1.6, { dig: 1, tech: ['Lwehr1', 'Lartil1', 'Lartil2', 'Lartil3'] }));
ok(!R[0.7].won || R[0.7].min > 9, 'der Schwächere nimmt den Stärkeren nicht');
ok(R[1.6].won && R[2].won && R[3].won, 'wer deutlich stärker ist, nimmt den anderen ganz');
ok(R[2].min < 8 && R[3].min < 6, 'und das in ein paar Minuten, kein Stellungskrieg');
ok(R[3].min <= R[2].min + 0.3 && R[2].min <= R[1.6].min + 0.3 && R[1.6].min < R[1].min, 'je stärker, desto schneller');
ok(d2.won, 'Gräben halten den doppelt so Starken nur auf');
{ // one duel is luck (which town falls when): the mean of five
  let a = d16.min, b = h16.min; for (const seed of [6, 7, 8, 9]) { a += duel(1.6, { dig: 1, seed }).min; b += duel(1.6, { dig: 1, seed, tech: ['Lwehr1', 'Lartil1', 'Lartil2', 'Lartil3'] }).min; }
  ok(b < a, 'Haubitzen helfen gegen Gräben (im Schnitt ' + (b / 5).toFixed(1) + ' statt ' + (a / 5).toFixed(1) + ' min)');
}
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
