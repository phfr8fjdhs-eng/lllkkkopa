// «Rework» (30.12.2026): Flugabwehr mit Munition, Radar und Tarnung, Bomben unter Flugzeugen, Umziehen auf Träger
// (src/04m_luft.js, doku/welt.md «Flugabwehr, Radar und Tarnung»), Schaden der Atomwaffen nach Stufe.
//   node test/luft.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04l_angriff.js', '04m_luft.js', '05_ai.js', '05c_weltai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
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
const wave = (type, n, mk, lv, cls, tech, tech2, radar, k) => {
  let left = 1, dry = 0; const thr = mean((seed) => {
    const o = start(seed, tech, tech2), g = o.g; g.levelPlace(o.foe, UT.CITY, 150, 170, 20); const S = []; for (let i = 0; i < (k || 1); i++) S.push(sam(o, o.foe, 150 + i * 8, 162, lv, cls)); if (radar) sam(o, o.foe, 140, 175, 1, 2); run(g, 15);
    const us = [], f = G.isPlane(type) ? field(o, o.me, 150, 45, 0) : g.levelPlace(o.me, UT.SILO, 150, 45, 10);
    for (let i = 0; i < n; i++) { if (G.isPlane(type)) { const u = g.newPlane(o.me, type, f, 150, 170); u.mk = mk; if (type === UT.FIGHTER) u.job = 'streu'; g.addUnit(u); us.push(u); } else us.push(g.launch(o.me, type, f, 170 * g.W + 150)); }
    const got = new Set(); run(g, 900, () => { for (const u of us) if (u.active && (u.leg === 1 || u.prog >= 0.93)) got.add(u); if (g.isDry(S[0])) dry = 1; left = Math.min(left, g.ammo(S[0]) / g.magMax(S[0])); return us.some((u) => u.active); });
    return got.size / n; });
  return { thr: thr, left: left, dry: dry };
};
{ // ---------- the magazine
  const o = start(1), g = o.g, s = sam(o, o.foe, 150, 165, 5), m = g.magMax(s); ok(m === 15 && g.ammo(s) === 15, 'Stufe 5 hat ' + m + ' Raketen'); g.useAmmo(s, 15); ok(g.isDry(s) && g.ammo(s) < 1, 'leer geschossen');
  const t0 = g.ticks; while (g.isDry(s)) g.ticks++; const w = g.ticks - t0; ok(w > 200 && w < 400 && g.ammo(s) >= 4, 'nach ' + Math.round(w / 10) + ' s wieder bereit, mit ' + Math.floor(g.ammo(s)) + ' Raketen'); g.ticks += 1200; ok(g.ammo(s) === 15, 'dann wieder voll'); g.structHitBy(s, o.me, 0.2); ok(g.ammo(s) < g.magMax(s) * 0.65, 'ein Treffer kostet einen Teil der Munition');
  const a = sam(o, o.foe, 200, 175, 5), b = sam(o, o.foe, 206, 175, 5); g.samSig = (g.samSig | 0) + 1; ok(g.magEvery(b) > g.magEvery(a) * 1.3, 'dicht nebeneinander laden sie langsamer nach');
}
{ // ---------- one alone hardly gets through, many do
  const a = wave(UT.BOMBER, 1, 1, 5, 0, '', ''), b = wave(UT.BOMBER, 12, 1, 5, 0, '', ''), c = wave(UT.CRUISE, 1, 1, 5, 0, '', ''), d = wave(UT.CRUISE, 10, 1, 5, 0, '', ''), e = wave(UT.BOMBER, 6, 1, 5, 0, '', '', false, 3), f = wave(UT.BOMBER, 14, 1, 1, 0, '', '');
  console.log('       es kommen durch: 1 Bomber ' + pct(a.thr) + ', 12 Bomber ' + pct(b.thr) + ', 1 Marschflugkörper ' + pct(c.thr) + ', 10 ' + pct(d.thr) + ', 6 Bomber gegen drei Stellungen ' + pct(e.thr));
  ok(a.thr < 0.35 && b.thr > a.thr + 0.1 && d.thr > c.thr, 'viele zugleich überlasten sie'); ok(e.thr < b.thr, 'mehrere Stellungen halten mehr ab'); ok(f.dry === 1, '14 Bomber schiessen eine kleine Stellung leer');
  const h = wave(UT.CRUISE, 3, 1, 5, 0, 'Lcruise5', ''), i = wave(UT.CRUISE, 3, 1, 5, 0, '', ''); ok(h.thr > i.thr, 'Hyperschall kommt öfter durch: ' + pct(h.thr) + ' gegen ' + pct(i.thr));
  const n1 = wave(UT.ATOM, 1, 1, 5, 1, 'Latom1', ''), n4 = wave(UT.ATOM, 6, 1, 1, 1, 'Latom1', ''); ok(n1.thr < 0.3 && n4.thr > n1.thr, 'Raketenabwehr: eine Atombombe ' + pct(n1.thr) + ', sechs gegen Stufe 1 ' + pct(n4.thr));
}
{ // ---------- stealth against radar
  const none = wave(UT.STEALTH, 1, 2, 5, 0, '', ''), old = wave(UT.STEALTH, 1, 2, 5, 0, '', 'Lradar1', true), j = wave(UT.FIGHTER, 1, 5, 5, 0, '', 'Lradar4', true), j0 = wave(UT.FIGHTER, 1, 5, 5, 0, '', '', false);
  ok(none.thr === 1 && none.left > 0.55, 'ohne Radar sieht die Flugabwehr den B-2 nicht ' + JSON.stringify(none)); ok(old.thr < 1, 'mit Radar manchmal: ' + pct(old.thr) + ' kommen durch'); ok(j0.thr === 1 && j.thr < 1, 'den F-47 erst mit hoher Aufklärung: ' + pct(j.thr));
  const o = start(2, '', 'Lradar1'), g = o.g, s = sam(o, o.foe, 150, 165, 5); const e = [1, 2, 3, 4, 5].map((m) => g.ecoSeen(UT.FIGHTER, o.me, o.foe, { mk: m }, s)); ok(e[0] === 0.9 && e[3] < 0.4 && e[4] === 0, 'gesehen ab (Anteil der Reichweite) F-4 bis F-47: ' + e.map((v) => v.toFixed(1)).join(', ')); sam(o, o.foe, 146, 165, 1, 2); run(g, 15); ok(s.rad === 1 && g.ecoSeen(UT.FIGHTER, o.me, o.foe, { mk: 4 }, s) > e[3], 'ein Radar daneben hilft');
}
{ // ---------- bombs under planes
  const o = start(3, 'Latom3 Lbomber2'), g = o.g, f = field(o, o.me, 150, 30, 0), t = g.levelPlace(o.foe, UT.CITY, 150, 165, 4), far = g.levelPlace(o.foe, UT.CITY, 150, 190, 12); g.hangar(f)[UT.BOMBER] = 1; f.amk = { [UT.BOMBER]: 1 };
  ok(g.exec(o.me.id, { k: 'build', u: UT.ATOM, t: t.tile }) !== '', 'der B-47 trägt keine Atombombe'); f.amk = { [UT.BOMBER]: 2 }; { const w = g.exec(o.me.id, { k: 'build', u: UT.HYDRO, t: t.tile }); ok(/silo/i.test(w), 'der B-52 keine Wasserstoffbombe: ' + w); }
  const g0 = o.me.gold, e = g.exec(o.me.id, { k: 'build', u: UT.ATOM, t: t.tile }); run(g, 900); ok(e === '' && !t.active && g0 - o.me.gold > 1e6, 'der B-52 wirft die Atombombe, die kleine Stadt ist weg ' + e); ok(g.airCount(f) === 1 && g.hangar(f)[UT.BOMBER] === 1, 'und kommt heim ' + g.airCount(f) + JSON.stringify(f.air)); void far;
  const L = (type, l, inner) => G.nukeLost(type, l, inner); ok(L(13, 4, true) === 4 && L(13, 9, true) === 6 && L(13, 20, true) === 10 && L(14, 9, true) === 9 && L(14, 20, true) === 17 && L(14, 20, false) < 17, 'Atombombe: Stufe 4 weg, 9 → 3, 20 → 10; Wasserstoffbombe: 9 weg, 20 → 3');
  const c = g.levelPlace(o.foe, UT.FACTORY, 200, 175, 8), n0 = o.foe.troops; g.detonate({ type: UT.ATOM, dx: 200, dy: 175, owner: o.me }); ok(c.active && c.level === 2 && o.foe.troops < n0, 'auch eine Fabrik verliert Stufen: 8 → ' + c.level);
}
{ // ---------- cluster bombs
  const o = start(4, 'Lbomber1'), g = o.g, f = field(o, o.me, 150, 30, 2), y = 34 * g.W + 150; let c = g.buildCheck(o.me, UT.CLUSTER, y); ok(c.ok && !c.by, 'Streubomben mit zwei Jets'); g.hangar(f)[UT.BOMBER] = 1; f.amk = { [UT.BOMBER]: 1 }; const t = g.levelPlace(o.foe, UT.CITY, 150, 170, 6); c = g.buildCheck(o.me, UT.CLUSTER, t.tile); ok(c.ok && c.by === UT.BOMBER, 'weit weg mit einem Bomber');
  let dead = 0; const fall = g.clusterFall; g.clusterFall = function () { return dead += fall.apply(this, arguments); }; g.exec(o.me.id, { k: 'build', u: UT.CLUSTER, t: t.tile }); run(g, 400); ok(dead > 100 && t.level >= 5, 'sie töten ' + Math.round(dead) + ' Truppen, die Stadt verliert höchstens eine Stufe: ' + t.level); for (let i = 0; i < 40; i++) g.clusterFall(o.me, 150, 170, 1); ok(t.active && t.level >= 1, 'und nie die letzte');
}
{ // ---------- planes and carriers
  const o = start(5, 'Ltraeger1'), g = o.g, f = field(o, o.me, 150, 30, 3), c = ship(o, o.me, 150, 90, 3); g.hangar(c)[UT.FIGHTER] = 0;
  const R = g.modelReach(f, UT.FIGHTER, 1); ok(g.exec(o.me.id, { k: 'pmove', s: f.id, u: UT.FIGHTER, to: c.id, n: 1 }) === '', 'ein Jet zieht auf den Träger um'); g.moveWarship(o.me, 100 * g.W + 200, c.id); const x0 = c.x; let jump = 0, last = null, end = [0, 0]; run(g, 500, () => { const u = g.nukes.find((n) => n.type === UT.FIGHTER); if (u) { if (last) jump = Math.max(jump, Math.hypot(u.x - last[0], u.y - last[1]) / u.speed); end = last = [u.x, u.y]; } else last = null; });
  ok(Math.abs(c.x - x0) > 5 && c.air[UT.FIGHTER] === 1 && !c.airOut && Math.hypot(end[0] - c.x, end[1] - c.y) < 60, 'er landet auf dem fahrenden Träger'); ok(jump < 1.6, 'ohne Sprung (' + jump.toFixed(2) + ')');
  g.airRange = () => 20; ok(/zu weit weg/.test(g.exec(o.me.id, { k: 'pmove', s: f.id, u: UT.FIGHTER, to: c.id, n: 1 })), 'zu weit weg geht es nicht, mit Grund'); delete g.airRange; void R;
  g.exec(o.me.id, { k: 'pmove', s: f.id, u: UT.FIGHTER, to: c.id, n: 1 }); run(g, 5); g.removeUnit(c); run(g, 500); ok(g.airCount(f) === 2 && f.air[UT.FIGHTER] === 2, 'ist der Träger gesunken, kehren sie um');
}
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
