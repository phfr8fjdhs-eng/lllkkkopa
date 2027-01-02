// «Rework», the war on land (src/04g_front.js, doku/welt.md, «Der Krieg an Land»): two realms as strong as each other
// side by side. A wedge gets there, a trench holds it up, howitzers, A-10s and bombs help against trenches, a big town
// takes long, the whole front with few troops is punished, whoever gathers is seen, the record of the war adds up.
//   node test/graben.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, S = G.NEUES.find((x) => x.n === 303);
G.ANGRIFF.far = 1e9;   // (how far a wedge may go is looked at in test/angriff.js)
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
function make(o) {
  const L = { n: 9001, lang: true, rework: true, eco: true, title: '', text: '', map: Object.assign({}, S.map, { w: 360, h: 200 }), allow: S.allow, quest: S.quest, cam: [150, 80, 4], events: [],
    me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 1, gold: 5e8, build: [[UT.CITY, 80, 80, 10], [UT.CITY, 60, 40, 10], [UT.FACTORY, 40, 100, 8]] },
    foes: [{ name: 'Feind', x: 220, y: 80, box: [149, 0, 300, 180], troops: 1, gold: 5e8, build: [[UT.CITY, 200, 80, o.town || 4], [UT.CITY, 250, 40, 10], [UT.FACTORY, 250, 110, 8]] }] };
  const old = G.levelDef; G.levelDef = (n) => (n === 9001 ? L : old(n));
  const g = new G.Game(G.levelMap(L), { seed: 5, level: 9001, bots: 0, nations: false, lang: true, rework: true, eco: true, zellen: !!o.zellen, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human, foe = g.lv.foes[0]; g.langNationTech = () => {}; me.tech = {}; foe.tech = {}; me.troops = foe.troops = 900000;
  for (const k of o.tech || []) g.techDone(me, k);
  if (o.dig) { g.trench(foe, g.trenchLine(foe, me, 60)); foe.gr = foe.gr.map((v, i) => (i % 3 === 1 ? -999 : v)); }
  return { g, me, foe };
}
function war(o) {
  const { g, me, foe } = make(o), W = g.W, t0 = foe.tiles; if (o.cas) me.st = { oel: 9e7, stahl: 0, elek: 9e7 }; const af = o.cas && g.build(me, G.UT.SILO, 90 * W + 110, 1); if (af) { af.built = true; af.level = 10; }
  const at = g.attack(me, foe.id, me.troops * o.part, -1, o.mode ? 80 * W + 220 : -1, o.mode || 0, o.mode ? 80 * W + 147 : undefined); let n = 0;
  if (o.bomb) for (let y = 60; y < 100; y += 4) g.trenchHit(152, y, 12, 0.9);
  while (at.active && n < (o.max || 1500) && !(o.mode && at.reached)) { if (af && n % 100 === 0 && at.cx !== undefined) { g.hangar(af)[G.UT.CAS] = 6; af.airOut = 0; g.build(me, G.UT.CAS, at.cy * W + at.cx, 0); } g.tick(); n++; }
  const r = me.wst[foe.id]; return { t: n / 10, there: at.reached, won: (t0 - foe.tiles) / t0, lost: r.lost, kill: r.kill, r: r, g: g, me: me, foe: foe };
}
const line = (n, r) => console.log('       ' + n.padEnd(34) + r.t.toFixed(0) + ' s, ' + (100 * r.won).toFixed(1) + ' % Land, Verluste ' + Math.round(r.lost / 1000) + 'K gegen ' + Math.round(r.kill / 1000) + 'K');
const base = { part: 0.5, mode: 2 };
const open = war(base), dug = war({ ...base, dig: 1 }), how = war({ ...base, dig: 1, tech: ['Lwehr1', 'Lartil1', 'Lartil2', 'Lartil3'] }), cas = war({ ...base, dig: 1, tech: ['Lerdk1'], cas: 60 }), bomb = war({ ...base, dig: 1, bomb: 1 }), town = war({ ...base, town: 40, max: 900 }), cell = war({ ...base, zellen: 1 });
line('Keil, offenes Land', open); line('Keil, Graben', dug); line('Keil, Graben, Haubitzen', how); line('Keil, Graben, A-10', cas); line('Keil, Graben vorher bombardiert', bomb); line('Keil, grosse Stadt im Weg', town); line('Keil, Stücke 4×4', cell);
ok(open.there && dug.there && cell.there, 'ein Keil kommt an, auch durch einen Graben und mit Stücken 4×4');
ok(dug.t > open.t * 1.25, 'ein Graben hält ihn auf'); ok(dug.t < open.t * 2.5, 'aber nicht für immer');
ok(how.t < dug.t && cas.t < dug.t && bomb.t < dug.t, 'Haubitzen, A-10 und Bomben helfen gegen Gräben');
ok(!town.there || town.t > open.t * 1.4, 'eine grosse Stadt braucht viel länger');
const few = war({ part: 0.25, max: 300 }), all = war({ part: 0.95, max: 300 }), sect = war({ part: 0.25, mode: 1, max: 300 });
line('ganze Front, 25 %', few); line('ganze Front, 95 %', all); line('Abschnitt, 25 %', sect);
ok(few.lost / few.kill > 1.25 * all.lost / all.kill, 'die ganze Front mit wenig Truppen kostet viel mehr als mit allen');
ok(few.lost / few.kill > 1.15 * sect.lost / sect.kill, 'und mehr als ein Abschnitt');
ok(open.r.gold > 0 && open.r.won > 0 && open.r.h.length >= 8, 'die Statistik zählt Gold, Land und den Verlauf');
{ const { g, me, foe } = make({}), room = g.trenchRoom(me), gold = me.gold, l = []; for (let i = 0; i < room + 30; i++) l.push((12 + (i / 20 | 0)) * 90 + 10 + i % 20);
  g.trench(me, l); ok(me.gr.length / 3 === room && me.gold < gold, 'die Zahl der Gräben ist begrenzt (' + room + '), sie kosten Gold');
  g.trench(me, l, true); ok(!me.gr.length, 'zuschütten'); ok(g.trench(me, [20 * 90 + 60]) !== '', 'nur auf eigenem Land');
  g.gather(foe, me); const blind = foe.gath && !foe.gath.by; { const r = g.levelPlace(me, G.UT.SAM, 130, 90, 10); r.cls = 2; } g.gather(foe, me); ok(blind && foe.gath.by === 1, 'ohne Radar sieht man das Sammeln nicht, mit einem in Reichweite schon');
  for (const c of [{ k: 'gr' }, { k: 'gr', c: [-1, 1e9, NaN, 'x'] }, { k: 'grl', q: 99 }, { k: 'gr', c: [], x: 1 }]) g.exec(me.id, c); g.tick(); ok(me.gold === me.gold && Array.isArray(me.gr), 'unsinnige Befehle machen nichts kaputt'); }
console.log(bad ? bad + ' nicht gut' : 'alles gut'); process.exitCode = bad ? 1 : 0;
