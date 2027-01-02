// «Rework», Plan 11 Paket 3: Bomber mit mehreren Zielen, Ortung, Radarschiff, Abwehr im Überflug (src/04t_bomber.js, 04m_luft.js).
//   node test/bomber.js
'use strict';
globalThis.G = globalThis.G || {};
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, N = 12;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const L = { n: 9003, lang: true, show: true, map: G.NEUES.find((x) => x.n === 261).map, me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 1e10, build: [[UT.CITY, 60, 20, 6]] },
  foes: [{ name: 'Süd', x: 150, y: 180, box: [0, 154, 300, 200], troops: 60000, gold: 1e10, build: [[UT.CITY, 60, 175, 4]] }], events: [], quest: () => null, allow: [] };
G.levelDef = () => L;
function start(seed, tech, tech2) {
  const g = new G.Game(G.levelMap(L), { seed: seed, level: 9003, bots: 0, nations: false, lang: true, rework: true, eco: true, kampf: 'grenzland' });
  g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human, foe = g.lv.foes[0]; for (const p of [[me, tech], [foe, tech2]]) { p[0].tech = {}; p[0].st = { oel: 1e9, stahl: 1e9, elek: 1e9 }; for (const k of (p[1] || '').split(' ')) if (k) { if (!G.TECH_BY[k]) throw new Error('gibt es nicht: ' + k); const l = G.LINE[G.TECH_BY[k].line]; for (let i = l.free; i < G.TECH_BY[k].lv; i++) g.techDone(p[0], 'L' + l.id + (i + 1)); } }
  g.langNationTech = function () {}; g.declareWar(me, foe); g.langEarly = 1e6;   // (else the foe of a scene has every step at once)
  return { g: g, me: me, foe: foe };
}
const run = (g, n, f) => { for (let i = 0; i < n; i++) { g.tick(); if (f && f(i) === false) break; g.fx.length = 0; g.events.length = 0; } };
const field = (o, p, x, y, n, mk) => { const f = o.g.levelPlace(p, UT.SILO, x, y, 10); f.cls = 1; o.g.hangar(f)[UT.FIGHTER] = n; f.amk = { [UT.FIGHTER]: mk || 1 }; return f; };
const sam = (o, p, x, y, lv, cls) => { const s = o.g.levelPlace(p, UT.SAM, x, y, lv || 1); s.cls = cls || 0; o.g.samSlots(s); return s; };
const ship = (o, p, x, y, cls, fit, mk) => { const u = o.g.lv.Q.ship(p, x, y, cls); u.fit = fit || ''; u.mk = mk || 1; u.hp = o.g.shipFull(u); u.calm = 1; return u; };
const mean = (f, n) => { let s = 0; for (let i = 0; i < (n || N); i++) s += f(100 + i * 17); return s / (n || N); };
const pct = (v) => Math.round(v * 100) + ' %';
// n planes or missiles of a type at a place guarded by k air defences of level lv: how many get there, and how much is left in the first magazine
const W3 = [0, -8, 8];
{ // ---------- several goals in one flight
  const o = start(3, 'Lbomber2'), g = o.g, f = field(o, o.me, 150, 40, 0); g.hangar(f)[UT.BOMBER] = 1; const c = [[140, 162], [150, 168], [165, 164]].map((q) => g.levelPlace(o.foe, UT.FACTORY, q[0], q[1], 20)), t = c.map((u) => u.tile);
  const way = g.goalWay(f, t); ok(way.list.length === 3 && way.dist > 120, 'der Weg geht über alle drei'); const p = g.passWay(o.me, UT.BOMBER, f, way.list); ok(p === 1, 'ohne Abwehr kommt er sicher durch'); sam(o, o.foe, 150, 160, 5); const p2 = g.passWay(o.me, UT.BOMBER, f, way.list); ok(p2 < 0.9 && p2 > 0.1, 'mit einer Abwehr: ' + pct(p2));
  for (const u of Array.from(g.structAt.values())) if (u.type === UT.SAM) g.removeUnit(u);
  ok(/Höchstens/.test(g.exec(o.me.id, { k: 'build', u: UT.BOMBER, t: t[0], l: [1, 2, 3, 4, 5, 6].map((i) => t[0] + i) })), 'mehr Ziele, als er tragen kann: abgelehnt');
  ok(g.exec(o.me.id, { k: 'build', u: UT.BOMBER, t: t[0], l: ['x', -5, 1e12, null, t[1], t[2]] }) === '', 'Unsinn in der Liste stört nicht'); let booms = 0, turned = 0; const lv = c.map((u) => u.level); for (let i = 0; i < 1500; i++) { g.tick(); c.forEach((u, j) => { lv[j] = Math.min(lv[j], u.active ? u.level : 0); }); for (const e of g.fx) if (e.k === 'boom' && e.bombs) booms++; if (!turned && g.nukes.some((u) => u.leg === 1)) turned = booms; g.fx.length = 0; }
  ok(booms === 3 && turned === 3, 'er wirft an jedem Ziel ab und kehrt erst dann um (' + booms + ')'); ok(lv.every((v) => v < 18 && v > 12), 'jedes verliert einen Teil: 20 → ' + lv.join(', ')); ok(g.hangar(f)[UT.BOMBER] === 1, 'er ist wieder zu Hause');
}
{ // ---------- what a bomb takes: levels, never everything (2.1.2027); a B-21 has one goal only
  const o = start(4, 'Ltarnb3'), g = o.g, f = field(o, o.me, 150, 40, 0), b = g.levelPlace(o.foe, UT.FACTORY, 150, 168, 60), n = g.levelPlace(o.foe, UT.CITY, 110, 168, 60); ok(g.levelAfter(o.me, UT.STEALTH, 3, b) === 60 - g.bombLv(o.me, UT.STEALTH, 3) && g.levelAfter(o.me, UT.STEALTH, 3, n) === 60 - g.bombLv(o.me, UT.STEALTH, 3), 'gezeigt: Fabrik Stufe 60 → ' + g.levelAfter(o.me, UT.STEALTH, 3, b) + ', Stadt 60 → ' + g.levelAfter(o.me, UT.STEALTH, 3, n)); ok(g.goalMax(UT.STEALTH, 3) === 1, 'ein Ziel');
  const u = g.newPlane(o.me, UT.STEALTH, f, b.x, b.y); u.mk = 3; g.addUnit(u); run(g, 900, () => u.active); ok(b.active && b.built && b.level === 60 - g.bombLv(o.me, UT.STEALTH, 3), 'steht noch, mit weniger Stufen: ' + b.level);
}
{ // ---------- right over it is worse than past it
  const o = start(5), g = o.g, s = sam(o, o.foe, 150, 120, 20), r = g.samRange(s), m = g.hitOdds(s, UT.BOMBER, o.me, { mk: 1 }, 0), e = g.hitOdds(s, UT.BOMBER, o.me, { mk: 1 }, 1); ok(m > e * 1.8, 'mitten darüber ' + pct(m) + ', am Rand ' + pct(e)); ok(Math.abs(g.nearOf(s, r, s.x, 0, s.x, 200)) < 0.01 && g.nearOf(s, r, s.x + r, 0, s.x + r, 200) > 0.99, 'der Abstand zum Flugweg zählt');
}
{ // ---------- who sees a plane
  const see = (mk, type, radar) => { const o = start(6), g = o.g; field(o, o.foe, 250, 180, 0); if (radar) sam(o, o.me, 150, 20, 1, 2); const f = o.foe.units.find((u) => G.isField(u)), u = g.newPlane(o.foe, type, f, 150, 30); u.mk = mk; g.addUnit(u); let at = -1; run(g, 900, () => { if (u.leg === 1) return false; if (at < 0 && g.planeSeen(o.me, u)) at = Math.hypot(u.x - 150, u.y - 30); return at < 0; }); return at; };
  const no = see(1, UT.BOMBER, false), yes = see(1, UT.BOMBER, true), st = see(3, UT.STEALTH, true); ok(yes > no * 2, 'ein Bomber: mit Radar auf ' + Math.round(yes) + ' Felder gesehen, ohne auf ' + Math.round(no)); ok(st < yes * 0.5, 'eine B-21 mit Radar erst auf ' + Math.round(st));
}
{ // ---------- the radar ship
  const M = Object.assign({}, L), o = start(8), g = o.g, v = { type: UT.WARSHIP, cls: 5, owner: o.foe, x: 150, y: 100, shown: 0 }, w = { type: UT.WARSHIP, cls: 0, x: 150, y: 100, active: true }, r = (d) => { w.x = 150 + d; o.me.units.push(w); const s = g.subSeen(v, o.me); o.me.units.pop(); return s; }, k = g.S * g.reach;
  ok(r(50 * k) && !r(60 * k), 'ein Radarschiff wird erst ab ' + Math.round(55 * k) + ' Feldern gefunden, es selbst sieht ' + g.radarRange(Object.assign(w, { owner: o.me, cls: 5, tile: 0 })));
}
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
