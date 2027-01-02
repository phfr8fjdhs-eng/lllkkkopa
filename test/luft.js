// «Rework» (30.12.2026): Flugabwehr mit Munition, Radar und Tarnung, Bomben unter Flugzeugen, Umziehen auf Träger
// (src/04m_luft.js, doku/welt.md «Flugabwehr, Radar und Tarnung»), Schaden der Atomwaffen nach Stufe.
//   node test/luft.js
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
const W3 = [0, -3, 3];
const wave = (type, n, mk, lv, cls, tech, tech2, radar, k) => {
  let left = 1, dry = 0; const thr = mean((seed) => {
    const o = start(seed, tech, tech2), g = o.g; g.levelPlace(o.foe, UT.CITY, 150, 170, 20); const S = []; for (let i = 0; i < (k || 1); i++) S.push(sam(o, o.foe, 150 + W3[i], 162, lv, cls)); if (radar) sam(o, o.foe, 140, 175, 1, 2); run(g, 15);
    const us = [], f = G.isPlane(type) ? field(o, o.me, 150, 45, 0) : g.levelPlace(o.me, UT.SILO, 150, 45, 10);
    for (let i = 0; i < n; i++) { if (G.isPlane(type)) { const u = g.newPlane(o.me, type, f, 150, 170); u.mk = mk; if (type === UT.FIGHTER) u.job = 'cap'; g.addUnit(u); us.push(u); } else us.push(g.launch(o.me, type, f, 170 * g.W + 150)); }
    const got = new Set(); run(g, 900, () => { for (const u of us) if (u.active && (u.leg === 1 || u.prog >= 0.93)) got.add(u); if (g.isDry(S[0])) dry = 1; left = Math.min(left, g.ammo(S[0]) / g.magMax(S[0])); return us.some((u) => u.active); });
    return got.size / n; });
  return { thr: thr, left: left, dry: dry };
};
{ // ---------- the magazine
  const o = start(1), g = o.g, s = sam(o, o.foe, 150, 165, 5), m = g.magMax(s); ok(m === 6 && g.ammo(s) === 6, 'Stufe 5 hat ' + m + ' Raketen'); g.useAmmo(s, 15); ok(g.isDry(s) && g.ammo(s) < 1, 'leer geschossen');
  const t0 = g.ticks; while (g.isDry(s)) g.ticks++; const w = g.ticks - t0; ok(w > 200 && w < 400 && g.ammo(s) >= 2, 'nach ' + Math.round(w / 10) + ' s wieder bereit, mit ' + Math.floor(g.ammo(s)) + ' Raketen'); g.ticks += 1200; ok(g.ammo(s) === 6, 'dann wieder voll'); g.structHitBy(s, o.me, 0.2); ok(g.ammo(s) < g.magMax(s) * 0.65, 'ein Treffer kostet einen Teil der Munition');
const r = g.samRange(s); const R = (l) => g.samRange({ level: l, cls: 0, owner: o.foe, tile: s.tile }), M = (l) => g.magMax({ level: l, cls: 0, owner: o.foe }), H = (l) => g.hitOdds({ level: l, cls: 0, owner: o.foe }, UT.CRUISE, o.me);
  ok(r <= 2 * g.R.structDist && R(1) < r && R(10) > r && R(10) <= 2 * g.R.structDist, 'kleine Kreise, mit der Stufe grösser: ' + [R(1), r, R(10)].join(', ')); ok(M(1) === 2 && M(10) === 11, 'Stufe 1 hat 2 Raketen, Stufe 10 elf');
  ok(R(30) === R(10) && M(30) === M(10) && H(30) === H(10), 'über Stufe 10 nur noch Leben');
}
{ // ---------- one try each: what gets through is what is shown
  const o = start(3, '', ''), g = o.g, S = [0, 1, 2].map((i) => sam(o, o.foe, 150 + W3[i], 162, 5)); const show = (n, k) => { S.forEach((u, i) => { u.built = i < k; }); return g.passOdds(o.me, UT.CRUISE, 150, 45, 150, 170, n).through; };
  const e = [1, 2, 3].map((k) => show(1, k)), m = [1, 2, 3].map((k) => wave(UT.CRUISE, 5, 1, 5, 0, '', '', false, k).thr);
  console.log('       gezeigt ' + e.map(pct).join(', ') + ', in echt ' + m.map(pct).join(', ')); ok(m.every((v, i) => Math.abs(v - e[i]) < 0.13), 'was gezeigt ist, passiert auch (1, 2, 3 Stellungen)'); ok(e[2] < e[0] * 0.4, 'drei dicht beieinander schützen gut'); { const a = wave(UT.CRUISE, 5, 1, 1, 0, '', '').thr, b = wave(UT.CRUISE, 5, 1, 10, 0, '', '').thr, c = wave(UT.CRUISE, 24, 1, 10, 0, '', '').thr; console.log('       Marschflugkörper: 5 gegen Stufe 1 ' + pct(a) + ', 5 gegen Stufe 10 ' + pct(b) + ', 24 gegen Stufe 10 ' + pct(c)); ok(a > 0.75 && b < 0.5 && c > b + 0.2, 'klein lässt viel durch, gross wenig, überlasten geht'); }
  const d = wave(UT.BOMBER, 30, 1, 1, 0, '', ''); ok(d.dry === 1, '30 Bomber schiessen eine kleine Stellung leer'); const f = show(20, 1); ok(f > 0.99, 'von 20 kommt eines durch');
  const h = wave(UT.CRUISE, 6, 1, 5, 0, 'Lcruise5', '', false, 2), i = wave(UT.CRUISE, 6, 1, 5, 0, '', '', false, 2); ok(h.thr > i.thr, 'Hyperschall kommt öfter durch: ' + pct(h.thr) + ' gegen ' + pct(i.thr));
}
{ // ---------- stealth, radar, the front
  const o = start(2, '', ''), g = o.g, s = sam(o, o.foe, 150, 165, 5), h = (t, m, r) => { s.rad = r ? 1 : 0; return g.hitOdds(s, t, o.me, { mk: m }); };
  const e = [[UT.BOMBER, 1], [UT.STEALTH, 1], [UT.STEALTH, 2], [UT.STEALTH, 3]].map((q) => [h(q[0], q[1], 0), h(q[0], q[1], 1)]); console.log('       ohne und mit Radar: ' + e.map((q) => q.map(pct).join('/')).join(', ') + ' (B-47, F-117, B-2, B-21)');
  ok(e[2][0] < 0.2 && e[0][0] > 0.4, 'ein B-2 kommt tief im Land meist durch, ein B-47 nicht'); ok(e[2][1] > e[2][0] * 1.4, 'ein Radar daneben hilft gegen Tarnung');
  { const q = start(2, '', 'Lflak5 Lradar4'), f = q.foe, H = (l, rad, m, t) => q.g.hitOdds({ level: l, cls: 0, owner: f, tile: s.tile, rad: rad }, t || UT.STEALTH, q.me, { mk: m }); ok(H(1, 0, 3) < 0.1 && H(5, 1, 3) < 0.5 && H(10, 1, 3) > 0.55, 'ein B-21 kommt durch, ausser gegen Stufe 10 mit Radar und voller Forschung: ' + [H(1, 0, 3), H(5, 1, 3), H(10, 1, 3)].map(pct).join(', ')); }
  { // a jet with «Fernangriff» turns round before the circle: nothing there is after it, its missile is hard to hit
    const q = start(2, 'Lagm2'), G0 = q.g, F = field(q, q.me, 150, 40, 1, 2), c = G0.levelPlace(q.foe, UT.FACTORY, 150, 170, 20), d = sam(q, q.foe, 150, 166, 10), w = G0.passOdds(q.me, UT.FIGHTER, F.x, F.y, c.x, c.y, 1), m = G0.passOdds(q.me, UT.CRUISE, F.x, F.y, c.x, c.y, 1);
    ok(w.jet === 1 && w.through > m.through, 'der Jet dreht vorher um, seine Rakete kommt öfter durch (' + pct(w.through) + ' statt ' + pct(m.through) + ')'); let at = 0; G0.exec(q.me.id, { k: 'build', u: UT.FIGHTER, t: c.tile }); run(G0, 900, () => { for (const n of G0.nukes) if (n.type === UT.FIGHTER && n.tried && n.tried.indexOf(d.id) >= 0) at = 1; }); ok(!at, 'auf den Jet selbst schiesst niemand'); }
  const cas = g.passOdds(o.me, UT.STEALTH, 150, 45, 150, 160, 1); ok(cas.front === 0, 'keine Front, keine Soldaten'); for (let x = 140; x < 160; x++) g.conquer(o.me, 156 * g.W + x); g.passOdds(o.me, UT.STEALTH, 150, 45, 150, 165, 1); ok(g.frontOdds(o.me, UT.STEALTH, 160 * g.W + 150) === G.LUFT.front.odds, 'an der Front schiessen Soldaten auch auf den B-2');
  const k = sam(o, o.foe, 170, 165, 5, 3); ok(g.hitOdds(k, UT.BOMBER, o.me) === 0 && !g.samCan(k, UT.STEALTH) && g.hitOdds(k, UT.CAS, o.me) > 0.4, 'die Kanone trifft nur, was tief fliegt');
}
{ // ---------- the money (doku/welt.md): a cheap launcher hardly downs a dear plane, a strong one does; it costs more than the missiles that break it
  const o = start(2, 'Lcruise3 Lagm2', 'Lflak3 Lradar3'), g = o.g, u = (l) => ({ type: UT.SAM, level: l, cls: 0, owner: o.foe, tile: 160 * g.W + 150, rad: 1 }), W = G.WELT, worth = (l) => l * W.sam[0] + W.sam[1] * l * (l - 1) / 2;
  const b21 = 800e6, lose = (l) => g.hitOdds(u(l), UT.STEALTH, o.me, { mk: 3 }, 0) * b21; ok(lose(1) < 1.6 * worth(1) && lose(10) > 0.25 * worth(10), 'B-21: Stufe 1 kostet sie im Schnitt ' + Math.round(lose(1) / 1e6) + ', Stufe 10 ' + Math.round(lose(10) / 1e6) + ' Mio');
  let L = 10, n = 0; const v = u(10); while (L > 0 && n < 50) { n += 1 / (1 - g.hitOdds(v, UT.CRUISE, o.me, null, 0)); v.level = L = g.levelAfter(o.me, UT.CRUISE, 0, v); } const c = n * g.ecoCost(o.me, UT.CRUISE); ok(c < worth(10) && c > 0.2 * worth(10), 'Stufe 10 für ' + Math.round(worth(10) / 1e6) + ' Mio fällt nach ' + n.toFixed(1) + ' Salven für ' + Math.round(c / 1e6) + ' Mio');
}
{ // ---------- bombs: levels, as shown
  const o = start(3, 'Latom3 Lbomber2 Lcruise2'), g = o.g, f = field(o, o.me, 150, 30, 0), t = g.levelPlace(o.foe, UT.CITY, 150, 165, 4), far = g.levelPlace(o.foe, UT.CITY, 150, 190, 12); g.hangar(f)[UT.BOMBER] = 1; f.amk = { [UT.BOMBER]: 1 };
  ok(g.exec(o.me.id, { k: 'build', u: UT.ATOM, t: t.tile }) !== '', 'der B-47 trägt keine Atombombe'); f.amk = { [UT.BOMBER]: 2 }; { const w = g.exec(o.me.id, { k: 'build', u: UT.HYDRO, t: t.tile }); ok(/silo/i.test(w), 'der B-52 keine Wasserstoffbombe: ' + w); }
  const v = g.levelPlace(o.foe, UT.FACTORY, 220, 170, 20), n = [[UT.BOMBER, 2], [UT.STEALTH, 2], [UT.FIGHTER, 1], [UT.CRUISE, 0]].map((q) => g.levelAfter(o.me, q[0], q[1], v)); ok(n.join() === '9,2,17,14', 'Stufe 20 danach (B-52, B-2, F-4, Marschflugkörper): ' + n.join(', '));
  g.exec(o.me.id, { k: 'build', u: UT.BOMBER, t: v.tile }); let low = 20; run(g, 900, () => { low = Math.min(low, v.active ? v.level : 0); }); ok(low === n[0], 'der B-52 macht genau das: ' + low);
  // (2.1.2027) what is lost stays lost, at no level left it is gone at once, never out of use; only a city mends itself
  const w = g.levelPlace(o.foe, UT.FACTORY, 220, 170, 20), c1 = g.levelPlace(o.foe, UT.CITY, 250, 150, 1), c9 = g.levelPlace(o.foe, UT.CITY, 200, 120, 9), cru = (v) => g.detonate({ type: UT.CRUISE, dx: v.x, dy: v.y, owner: o.me }); cru(w); ok(w.level === n[3], 'der Marschflugkörper auch: ' + w.level);
  cru(c1); cru(c9); ok(!c1.active && g.levelAfter(o.me, UT.BOMBER, 1, { type: UT.CITY, level: 1, owner: o.foe }) === 0, 'eine Stadt der Stufe 1 ist weg'); ok(c9.level === 3 && c9.repLv === 6, 'eine Stadt 9 → ' + c9.level); run(g, 2000); ok(c9.level === 9 && w.level === n[3] && w.built, 'nur die Stadt repariert sich: Stadt ' + c9.level + ', Fabrik ' + w.level); w.level = 5; cru(w); ok(!w.active, 'Stufe 5 und 6 Stufen Schaden: weg');
  ok([1, 2, 3, 4, 5].every((m) => g.bombLv(o.me, UT.FIGHTER, m) >= g.bombLv(o.me, UT.FIGHTER, 1) && g.bombLv(o.me, UT.FIGHTER, m) <= 1.5 * g.bombLv(o.me, UT.FIGHTER, 1)), 'ein neuer Jet nimmt wenig mehr, es zählt die Waffe'); { const a = g.bombLv(o.me, UT.FIGHTER, 1); g.techDone(o.me, 'Lagm1'); const b = g.bombLv(o.me, UT.FIGHTER, 1); g.techDone(o.me, 'Lagm2'); g.techDone(o.me, 'Lagm3'); const c = g.bombLv(o.me, UT.FIGHTER, 1); ok(a < b && b < c, 'nach Stufe der Waffe: ' + [a, b, c].join(', ')); }
  g.hangar(f)[UT.BOMBER] = 1; f.amk = { [UT.BOMBER]: 2 }; far.level = 40; const e = g.exec(o.me.id, { k: 'build', u: UT.ATOM, t: far.tile }); run(g, 900); ok(e === '' && !far.active && !t.active === (Math.hypot(t.x - far.x, t.y - far.y) <= g.R.atomOut), 'der B-52 wirft die Atombombe: eine Stadt mit Stufe 40 ist weg ' + e); ok(g.airCount(f) === 1 && g.hangar(f)[UT.BOMBER] === 1, 'und er kommt heim');
}
{ // ---------- the front missile and the silo
  const o = start(4, 'Lsrbm1 Lcruise1'), g = o.g, s = g.levelPlace(o.me, UT.SILO, 150, 40, 1); run(g, 12); const r1 = g.siloReach(s, UT.CRUISE), n1 = s.ready.length; s.level = 12; run(g, 12); ok(n1 === 1 && s.ready.length === G.siloTubes(12) && s.ready.length < 12 && g.siloReach(s, UT.CRUISE) > r1 * 1.2 && g.siloLoad(s) < G.SILO_RELOAD * 0.7, 'ein Silo Stufe 12: ' + s.ready.length + ' Raketen, lädt in ' + Math.round(g.siloLoad(s) / 10) + ' s, reicht ' + Math.round(r1) + ' → ' + Math.round(g.siloReach(s, UT.CRUISE)));
  ok(g.exec(o.me.id, { k: 'build', u: UT.CLUSTER, t: 170 * g.W + 150 }) !== '', 'Streubomben gibt es nicht mehr'); const L0 = g.levelPlace(o.foe, UT.CITY, 150, 170, 6), fall = g.clusterFall; let dead = 0; g.clusterFall = function () { return dead = fall.apply(this, arguments); }; g.weaponReach = () => 500; const e = g.exec(o.me.id, { k: 'build', u: UT.SRBM, t: L0.tile }); run(g, 200); ok(e === '' && dead > 100 && L0.level === 6, 'die Frontrakete trifft Truppen, die Stadt bleibt ganz ' + e);
}
{ // ---------- planes and carriers
  const o = start(5, 'Ltraeger1'), g = o.g, f = field(o, o.me, 150, 30, 3), c = ship(o, o.me, 150, 90, 3); g.hangar(c)[UT.FIGHTER] = 0;
  const R = g.modelReach(f, UT.FIGHTER, 1); ok(g.exec(o.me.id, { k: 'pmove', s: f.id, u: UT.FIGHTER, to: c.id, n: 1 }) === '', 'ein Jet zieht auf den Träger um'); g.moveWarship(o.me, 100 * g.W + 200, c.id); const x0 = c.x; let jump = 0, last = null, end = [0, 0]; run(g, 500, () => { const u = g.nukes.find((n) => n.type === UT.FIGHTER); if (u) { if (last) jump = Math.max(jump, Math.hypot(u.x - last[0], u.y - last[1]) / u.speed); end = last = [u.x, u.y]; } else last = null; });
  ok(Math.abs(c.x - x0) > 5 && c.air[UT.FIGHTER] === 1 && !c.airOut && Math.hypot(end[0] - c.x, end[1] - c.y) < 60, 'er landet auf dem fahrenden Träger'); ok(jump < 1.6, 'ohne Sprung (' + jump.toFixed(2) + ')');
  g.modelReach = () => 10; ok(/zu weit weg/.test(g.exec(o.me.id, { k: 'pmove', s: f.id, u: UT.FIGHTER, to: c.id, n: 1 })), 'zu weit weg geht es nicht, mit Grund'); delete g.modelReach; void R;
  g.exec(o.me.id, { k: 'pmove', s: f.id, u: UT.FIGHTER, to: c.id, n: 1 }); run(g, 5); g.removeUnit(c); run(g, 500); ok(g.airCount(f) === 2 && f.air[UT.FIGHTER] === 2, 'ist der Träger gesunken, kehren sie um');
}
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
