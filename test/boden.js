// «Rework», defence on the ground (src/04j_abwehr.js, doku/welt.md, «Abwehr am Boden»): cluster bombs and the carpet kill
// troops, a hit depot slows an attack, a counter-attack does not end a wedge, a beaten nation shows the white flag and keeps its land,
// a ship sails home to change its outfit.
//   node test/boden.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, S = G.NEUES.find((x) => x.n === 303); let bad = 0;
const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
function make(o) {
  const L = Object.assign({ n: 9001, lang: true, rework: true, eco: true, title: '', text: '', map: Object.assign({}, S.map, { w: 360, h: 200 }), allow: S.allow.concat(UT.SRBM), quest: S.quest, cam: [150, 80, 4], events: [],
    me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 1, gold: 5e9, build: [[UT.CITY, 80, 80, 10], [UT.CITY, 60, 40, 10], [UT.FACTORY, 40, 100, 8]] },
    foes: [{ name: 'Feind', x: 220, y: 80, box: [149, 0, 300, 180], troops: 1, gold: 5e9, build: [[UT.CITY, 200, 80, 4], [UT.CITY, 250, 40, 10], [UT.FACTORY, 250, 110, 8]] }] }, o || {});
  const old = G.levelDef; G.levelDef = (n) => (n === 9001 ? L : old(n));
  const g = new G.Game(G.levelMap(L), { seed: 5, level: 9001, bots: 0, nations: false, lang: true, rework: true, eco: true, zellen: true, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human, foe = g.lv.foes[0]; g.langNationTech = () => {}; me.tech = {}; foe.tech = {}; for (const p of [me, foe]) g.techDone(p, 'Lbomber1'); me.troops = foe.troops = 900000; me.autoB = foe.autoB = 1; g.declareWar(me, foe);
  return { g, me, foe };
}
const field = (g, p, x, y, n) => { const f = g.levelPlace(p, UT.SILO, x, y, 5); f.cls = 1; g.hangar(f)[UT.FIGHTER] = n; return f; };
const mid = (g, at) => { let x = 0, y = 0, n = 0; for (const t of at.front) { x += t % g.W; y += (t / g.W) | 0; n++; } return [Math.round(x / n), Math.round(y / n)]; };
{ // the front missile (src/04n_bomben.js): a wedge suffers most, buildings stay
  const hit = (slim) => {
    const { g, me, foe } = make(), f = g.levelPlace(me, UT.SILO, 110, 50, 6); f.ready = [0, 0]; g.techDone(me, 'Lsrbm1'); me.troops = 1e6; foe.troops = 1e6;
    const at = slim ? g.attack(foe, me.id, 400000, -1, 80 * g.W + 90, 2, 80 * g.W + 151) : g.attack(foe, me.id, 400000); for (let i = 0; i < 30; i++) g.tick();
    const m = mid(g, at), a0 = at.troops, lv = me.cityLv, u = g.exec(me.id, { k: 'build', u: UT.SRBM, t: m[1] * g.W + m[0] }); let n = 0, said = ''; const say0 = g.say; g.say = function (t) { if (/^Frontr/.test(t)) said = t; return say0.apply(g, arguments); };
    while (n++ < 400 && !said) g.tick();
    return { u, said, k: 1 - at.troops / a0, lv: lv - me.cityLv, back: f, g };
  };
  const w = hit(true), b = hit(false); ok(/Truppen getroffen/.test(w.said), w.said + w.u); ok(w.k > 0.1, 'ein Keil verliert ' + Math.round(100 * w.k) + ' %'); ok(b.k > 0.03 && b.k < w.k, 'ein Angriff auf der ganzen Front ' + Math.round(100 * b.k) + ' %'); ok(!w.lv, 'Gebäude bleiben stehen');
  const { g, me } = make(); g.techDone(me, 'Lsrbm1'); g.levelPlace(me, UT.SILO, 20, 80, 1).ready = [0]; g.weaponReach = () => 60; { const w1 = g.buildCheck(me, UT.SRBM, 80 * g.W + 290).why; ok(/weit|Reichweite/.test(w1), 'weit weg geht es nicht: ' + w1); }
}
{ // supply (src/04l_angriff.js)
  const run = (cut) => { const { g, me, foe } = make(); g.levelPlace(foe, UT.CITY, 168, 80, 8); const at = g.attack(foe, me.id, 500000); for (let i = 0; i < 60; i++) g.tick(); const dep = at.dep, own = g.owner[dep] === foe.id; if (cut) g.detonate({ type: UT.CRUISE, dx: dep % g.W, dy: (dep / g.W) | 0, owner: me }); const t0 = me.tiles; for (let i = 0; i < 300; i++) g.tick(); return { dep, own, lost: t0 - me.tiles, left: at.troops }; };
  const a = run(false), b = run(true); ok(a.dep >= 0 && a.own, 'jeder grosse Angriff wird von einer Stadt oder einem Gleis versorgt'); ok(b.lost < a.lost * 0.93 && b.lost > a.lost * 0.6, 'getroffen: er nimmt in 30 s ' + b.lost + ' statt ' + a.lost + ' Felder');
}
{ // the bomber's carpet
  const { g, me, foe } = make(), f = field(g, me, 125, 80, 0); me.tech = { luft4: 1 }; g.frontOdds = () => 0; /* (the soldiers' dice, 25 %, have their own check in luft.js) */ g.hangar(f)[UT.BOMBER] = 1; const at = g.attack(foe, me.id, 400000, -1, 80 * g.W + 90, 2, 80 * g.W + 151); for (let i = 0; i < 15; i++) g.tick(); const m = mid(g, at); let said = ''; const say0 = g.say; g.say = function (t) { if (/teppich/.test(t)) said = t; return say0.apply(g, arguments); };
  g.launchPlane(me, UT.BOMBER, f, m[1] * g.W + m[0], 0); for (let i = 0; i < 400 && !said; i++) g.tick(); ok(!!said, said || 'kein Bombenteppich');
}
{ // a counter-attack takes half of a wedge at most
  const { g, me, foe } = make(), at = g.attack(me, foe.id, 300000, -1, 80 * g.W + 220, 2, 80 * g.W + 147); for (let i = 0; i < 40; i++) g.tick(); const a0 = at.troops; g.attack(foe, me.id, 600000); ok(at.active && at.troops > a0 * 0.45, 'ein Gegenangriff nimmt dem Keil höchstens die Hälfte');
  g.attack(foe, me.id, 100000); ok(at.troops > a0 * 0.45, 'und gleich danach nicht nochmals');
}
{ // giving up: a white flag, the land stays where it is until somebody takes it
  const { g, me, foe } = make(), f0 = foe.tiles, m0 = me.tiles, t0 = foe.troops; g.attack(foe, me.id, 200000, -1); g.tick(); g.giveUp(foe); const w = foe.troops; for (let i = 0; i < 300; i++) g.tick();
  ok(foe.white && foe.alive && foe.tiles >= f0 && me.tiles <= m0, 'ein Land gibt auf: niemand bekommt sein Gebiet geschenkt'); ok(!foe.out.length && w < t0 * 0.35 && foe.troops <= w, 'es greift nicht mehr an, seine Armee geht heim und wächst nicht');
  const at = g.attack(me, foe.id, 20000, -1); for (let i = 0; i < 200; i++) g.tick(); ok(at && foe.tiles < f0, 'auch ein kleiner Angriff nimmt sein Land');
}
{ // a ship sails home for its refit
  const N = G.NEUES.find((x) => x.n === 302), { g, me } = make({ map: N.map, me: N.me, foes: N.foes }); me.gold = 1e11; me.tech = {}; const port = me.units.find((u) => u.type === UT.PORT), u = g.build(me, UT.WARSHIP, 100 * g.W + 150, 0); for (let i = 0; i < 900; i++) g.tick();
  const d = Math.hypot(u.x - port.x, u.y - port.y); G.STUFEN.yard = 8; g.techDone(me, 'Lzerst2'); const m0 = u.mk, h0 = u.hp; ok(g.exec(me.id, { k: 'refit', s: u.id, u: 0 }) === '' && u.toFit === 1, 'unterwegs umgerüstet: es fährt heim (' + Math.round(d) + ' Felder)'); for (let i = 0; i < 1500 && u.toFit !== undefined; i++) g.tick(); ok(u.mk > m0 && u.hp > h0 && u.toFit === undefined, 'im Hafen wird es das neue Modell');
}
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
