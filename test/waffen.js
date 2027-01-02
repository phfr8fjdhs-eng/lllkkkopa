// «Rework», plan 8: every weapon against what answers it (src/04f_waffen.js, doku/welt.md, «Waffen und Antworten»).
//   node test/waffen.js [zahl]     (number of tries for each pair)
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, N = +process.argv[2] || 12;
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
// n tries of f(seed) -> 0..1, the mean
const mean = (f, n) => { let s = 0; for (let i = 0; i < (n || N); i++) s += f(100 + i * 17); return s / (n || N); };
const pct = (v) => Math.round(v * 100) + ' %';
{ // ---------- strikes on a building
  const raid = (lv, set) => mean((seed) => { const o = start(seed, 'Lagm' + lv + (lv > 2 ? '' : '')), f = field(o, o.me, 150, 30, 2), t = o.g.levelPlace(o.foe, UT.FACTORY, 150, 170, 20); if (set) set(o);
    const e = o.g.exec(o.me.id, { k: 'build', u: UT.FIGHTER, t: t.tile }); if (e) throw new Error(e); let hit = 0; run(o.g, 700, () => { if (!t.active || t.level < 20) hit = 1; }); return hit * 1 + 0 * f.id; });
  const frei = raid(1); ok(frei === 1, 'SLAM-ER ohne Abwehr trifft: ' + pct(frei));
  const s1 = raid(1, (o) => sam(o, o.foe, 154, 172, 3)), s3 = raid(3, (o) => sam(o, o.foe, 154, 172, 3)), k1 = raid(2, (o) => { for (const u of [146, 155]) sam(o, o.foe, u, 166, 2, 3); });
  console.log('       gegen Flugabwehr Stufe 3: SLAM-ER ' + pct(s1) + ', JASSM-ER ' + pct(s3) + '; JASSM gegen zwei Skyranger ' + pct(k1));
  ok(s1 < 0.95, 'die Flugabwehr hält SLAM-ER oft ab, aber nicht immer'); ok(k1 < 1, 'die Kanone hält einiges ab');
  const jet = raid(2, (o) => { o.g.jagd = true; field(o, o.foe, 170, 170, 4, 1); }); console.log('       JASSM gegen vier Abfangjäger ' + pct(jet)); ok(jet < 0.8, 'Jäger fangen Jäger ab');
  { const o = start(5), f = field(o, o.me, 150, 30, 2), t = o.g.levelPlace(o.foe, UT.FACTORY, 150, 170, 20); const e = o.g.exec(o.me.id, { k: 'build', u: UT.FIGHTER, t: t.tile }); let near = 1e9; run(o.g, 500, () => { for (const n of o.g.nukes) if (n.type === UT.FIGHTER && !n.leg) near = Math.min(near, Math.hypot(n.x - t.x, n.y - t.y)); }); ok(e === '' && t.level < 20 && near > 2, 'ohne SLAM-ER wirft ein Jet Gleitbomben aus der Nähe: Stufe ' + t.level + ', ' + near.toFixed(1) + ' Felder davor'); }
}
{ // ---------- dogfights
  const odds = (a, ta, b, tb) => { const o = start(1, ta, tb), n = (p, mk) => { const u = o.g.newUnit(UT.FIGHTER, p, 5000); u.mk = mk; return u; }; return o.g.duelOdds(n(o.me, a), n(o.foe, b)); };
  const same = odds(2, '', 2, ''), up = odds(3, '', 2, ''), aam = G.LINE.aam ? odds(2, 'Laam2', 2, '') : 1, st = odds(4, '', 4, ''), stR = odds(4, '', 4, 'Lradar4'), top = odds(5, G.LINE.aam ? 'Laam2' : '', 1, '');
  console.log('       Luftkampf (Verteidiger gewinnt): gleich ' + pct(same) + ', ein Modell besser ' + pct(up) + ', Meteor ' + pct(aam) + ', Tarnjäger ' + pct(st) + ', F-47 gegen F-4 ' + pct(top));
  ok(same > 0.5 && same < 0.6 && up > same && aam > same && st >= same && top < 0.97, 'bessere Jäger gewinnen öfter, aber nie immer'); ok(stR <= st, 'fliegendes Radar hilft gegen Tarnjäger');
}
{ // ---------- models of jets, patrols that meet, the time a dogfight takes
  { const o = start(2), f = field(o, o.me, 150, 30, 4), R = [1, 2, 3, 4, 5].map((m) => { f.amk = { [UT.FIGHTER]: m }; o.me.tech = {}; for (let i = 1; i < m; i++) o.me.tech['Ljaeger' + (i + 1)] = 1; return Math.round(o.g.jetRange(f)); });
    console.log('       Reichweite F-4, F-16, F-15, F-22, F-47: ' + R.join(', ')); ok((G.JAGD ? R[1] < R[0] : R[1] > R[0]) && R[2] > R[0] && R[4] > R[2] && new Set(R).size === 5, 'jeder Jäger hat seine eigene Reichweite'); }
  let met = 0, one = 0, both = 0, long = []; for (let i = 0; i < 6; i++) { const o = start(40 + i), a = field(o, o.me, 140, 34, 6), b = field(o, o.foe, 160, 166, 6); a.calm = b.calm = 0; o.g.jagd = true; const D = new Map(); o.g.declareWar(o.me, o.foe); for (const [p, f, y] of [[o.me, a, 99], [o.foe, b, 101]]) { const e = o.g.ecoExec(p, { k: 'luft', s: f.id, t: y * o.g.W + 150 }); if (e) throw new Error(e); }
    run(o.g, 1500, () => { for (const u of o.g.nukes) if (u.dogE) D.set(u.id, [u.dogA, u.dogE, u.dogO]); }); if (D.size) met++; for (const d of D.values()) long.push(d[1] - d[0]);
    const pairs = [...D.keys()].filter((k) => D.has(D.get(k)[2]) && k < D.get(k)[2]); both += pairs.length; one += (a.air[UT.FIGHTER] | 0) + (b.air[UT.FIGHTER] | 0) < 12 ? 1 : 0; }
  console.log('       Patrouillen zweier Plätze: Luftkampf in ' + met + ' von 6 Versuchen, ' + both + ' Paare, ' + Math.min(...long) / 10 + ' bis ' + Math.max(...long) / 10 + ' s');
  ok(met >= 4 && both > 0 && one > 0, 'Patrouillen treffen sich und Jäger gehen verloren'); ok(Math.min(...long) >= 200 && Math.max(...long) <= 300, 'ein Luftkampf dauert 20 bis 30 Sekunden');
}
{ // ---------- control (Lenno, 26.12.2026): by themselves fighters only defend, never more than two at once
  const up = (g, f) => g.nukes.filter((u) => u.active && u.type === UT.FIGHTER && u.home === f.id).length;
  { const o = start(7), a = field(o, o.me, 140, 34, 8), b = field(o, o.foe, 160, 166, 8); o.g.declareWar(o.me, o.foe); let n = 0; run(o.g, 1500, () => { n = Math.max(n, up(o.g, a), up(o.g, b)); }); ok(n === 0, 'ohne Befehl und ohne Angriff bleiben alle Jäger am Boden'); }
  { const o = start(8, '', 'Lagm2'); o.g.jagd = true; const a = field(o, o.me, 150, 34, 8), b = [140, 160, 150].map((x) => field(o, o.foe, x, 150, 6)), t = o.g.levelPlace(o.me, UT.CITY, 150, 60, 8); let n = 0, n0 = 0;
    for (const f of b) o.g.raid(o.foe, f, t, 0), o.g.raid(o.foe, f, t, 1); run(o.g, 500, () => { n = Math.max(n, up(o.g, a)); }); ok(n > 0 && n <= 2, 'gegen sechs Angreifer starten höchstens zwei von selbst: ' + n);
    o.g.exec(o.me.id, { k: 'calm', s: a.id, y: 1 }); run(o.g, 600); for (const f of b) { f.air[UT.FIGHTER] = 4; o.g.raid(o.foe, f, t, 0); } run(o.g, 400, () => { n0 = Math.max(n0, up(o.g, a)); }); ok(n0 === 0, 'Abwehr aus: keiner startet'); }
  { const o = start(9), a = field(o, o.me, 150, 34, 6), at = 90 * o.g.W + 150; ok(o.g.exec(o.me.id, { k: 'build', u: UT.FIGHTER, t: at }) === '' && a.post === at, 'freie Stelle: dort kreisen sie'); const g0 = o.me.gold;
    let air = 0; run(o.g, 700, () => { air = Math.max(air, o.g.airOver(o.me, 150, 92)); }); ok(air === 1, 'im Krieg hilft das Paar der Front dort'); ok(up(o.g, a) <= 2, 'nie mehr als ein Paar'); ok(up(o.g, a) === 2 && o.me.gold < g0 + 1e9, 'es ist ein Paar'); run(o.g, 1900); ok(up(o.g, a) === 0 && a.post === -1 && a.air[UT.FIGHTER] === 6, 'nach anderthalb Minuten kommt es von selbst zurück und bleibt da'); o.g.exec(o.me.id, { k: 'build', u: UT.FIGHTER, t: at }); run(o.g, 300); o.g.exec(o.me.id, { k: 'luft', s: a.id, t: -1 }); run(o.g, 500); ok(up(o.g, a) === 0 && a.air[UT.FIGHTER] === 6, 'zurückgerufen: alle wieder zu Hause'); }
  { const o = start(10, 'Lagm1'), a = field(o, o.me, 20, 10, 4), t = o.g.levelPlace(o.foe, UT.FACTORY, 165, 185, 10); ok(/Reichweite/.test(o.g.exec(o.me.id, { k: 'build', u: UT.FIGHTER, t: t.tile })), 'tief im Land: zu weit für Jäger'); void a; }
  { const o = start(11), a = field(o, o.me, 150, 34, 4), v = o.g.newUnit(UT.TRANSPORT, o.foe, 100 * o.g.W + 150); v.x = 150; v.y = 100; v.troops = 5000; v.path = null; v.tid = o.me.id; o.g.addUnit(v); const step = o.g.tickTransport; o.g.tickTransport = () => {};
    const e = o.g.exec(o.me.id, { k: 'build', u: UT.FIGHTER, t: v.tile }); ok(e === '', 'Jäger gegen ein Truppenboot: ' + (e || 'ja')); run(o.g, 400); ok(!v.active, 'das Truppenboot ist versenkt'); o.g.tickTransport = step; void a; }
  { const o = start(12, 'Lseel1'), d = ship(o, o.me, 150, 100, 0, ''), z = ship(o, o.me, 154, 100, 0, 'luft'), t = o.g.levelPlace(o.foe, UT.CITY, 150, 140, 12), far = o.g.levelPlace(o.foe, UT.CITY, 150, 190, 12), go = (l, u) => o.g.exec(o.me.id, { k: 'fire', l: l, t: u.tile });
    o.g.landR = () => 60; ok(/Landraketen/.test(go([z.id], t)) && /Zu weit/.test(go([d.id], far)) && go([d.id], t) === '', 'ein Schiff beschiesst eine Stadt, wenn man sie anwählt'); run(o.g, 600); ok(t.level < 12, 'die Stadt verliert Stufen: 12 → ' + t.level); ok(far.level === 12, 'andere Ziele lässt es in Ruhe'); }
}
{ // ---------- strikes on ships
  const sea = (tech, tech2, fit, n, cls, set) => mean((seed) => { const o = start(seed, tech, tech2), f = field(o, o.me, 150, 30, n), t = ship(o, o.foe, 150, 100, cls, fit); if (set) set(o, t); const full = t.hp; let min = full;
    for (let k = 0; k < n / 2; k++) o.g.exec(o.me.id, { k: 'build', u: UT.FIGHTER, t: (Math.round(t.y)) * o.g.W + Math.round(t.x) }); f.calm = 1; run(o.g, 260, () => { if (!t.active) { min = 0; return false; } min = Math.min(min, t.hp); }); return (full - Math.max(0, min)) / full; });
  const a = sea('', '', '', 4, 0), c = sea('', 'Laegis1', 'luft', 4, 0), d = sea('', 'Laegis2', 'luft', 4, 0);
  console.log('       vier Jäger gegen einen Zerstörer, Schaden: ohne alles ' + pct(a) + ', gegen Flak ' + pct(c) + ', gegen Aegis ' + pct(d));
  ok(a > 0.2 && c < a && d <= c + 0.05, 'Seezielraketen und Flak wirken gegeneinander');
  const cv = sea('', '', '', 8, 3), cv2 = sea('', 'Lverb1 Laegis1', '', 8, 3, (o, t) => { for (const x of [-6, 6]) ship(o, o.foe, t.x + x, t.y, 0, 'luft'); });
  console.log('       acht Jäger gegen einen Träger: allein ' + pct(cv) + ', im Verband ' + pct(cv2)); ok(cv2 < cv * 0.7, 'der Verband schützt den Träger');
}
{ // ---------- outfits
  // (29.12.2026: two destroyers, normal and air defence; the normal one hunts submarines once U-Jagd is researched)
  const hunt = (fit, tech) => mean((seed) => { const o = start(seed, tech), s = ship(o, o.foe, 150, 100, 2, '', 2), d = ship(o, o.me, 150, 100 - Math.round(0.8 * o.g.heardR(s, G.FLOTTE.ear.hunt)), 0, fit, 2); void d; return o.g.subSeen(s, o.me) ? 1 : 0; }, 2);
  ok(hunt('', '') === 0 && hunt('luft', 'Lujagd1') === 0 && hunt('', 'Lujagd1') === 1, 'nur der normale Zerstörer mit U-Jagd findet das leise U-Boot so weit weg');
  const o = start(3, 'Lubk1 Lcruise1 Luboot2'), u = ship(o, o.me, 150, 100, 2, '', 2), t = o.g.levelPlace(o.foe, UT.CITY, 150, 176, 6), e = o.g.exec(o.me.id, { k: 'build', u: UT.CRUISE, t: t.tile }); u.ready = u.ready || [0]; ok(!e, 'ein U-Boot mit Marschflugkörpern schiesst: ' + (e || 'ja')); run(o.g, 500); ok(t.level < 6, 'und trifft');
  { const o = start(3, 'Lcruise1 Luboot2'); ship(o, o.me, 150, 100, 2, '', 2); ok(o.g.exec(o.me.id, { k: 'build', u: UT.CRUISE, t: 176 * o.g.W + 150 }) !== '', 'ohne die Forschung schiesst ein U-Boot keine'); }
  { const o = start(3, 'Lseel1'), d = ship(o, o.me, 150, 152, 0, ''), t = o.g.levelPlace(o.foe, UT.SAM, 150, 160, 6); t.cls = 1; o.g.exec(o.me.id, { k: 'fire', l: [d.id], t: t.tile }); run(o.g, 900); ok(t.level < 6 || !t.active, 'Landziel-Raketen treffen die Küste: Stufe 6 → ' + (t.active ? t.level : 0)); void d; }
  { // (30.12.2026: two destroyers to buy, nothing to choose afterwards; an old submarine gets new missiles in the port)
    const o = start(3, ''), g = o.g, me = o.me, port = g.levelPlace(me, UT.PORT, 200, 42, 5); port.water = g.portWater(port.tile); const at = 90 * g.W + 200, C = G.WARSHIP;
    ok(/Forschung/.test(g.exec(me.id, { k: 'build', u: UT.WARSHIP, cls: 4, t: at })), 'der Flugabwehr-Zerstörer braucht Forschung'); g.techDone(me, 'Laegis1');
    const g0 = me.gold, a = g.build(me, UT.WARSHIP, at, 4), c4 = g0 - me.gold, b = g.build(me, UT.WARSHIP, at, 0), c0 = g0 - c4 - me.gold; void C;
    ok(a && a.cls === 0 && a.fit === 'luft' && b && b.cls === 0 && b.fit === '' && Math.abs(c4 / c0 - 1.3) < 0.02, 'zwei Zerstörer: normal ' + G.fmt(c0) + ', Flugabwehr ' + G.fmt(c4)); ok(g.fitMul(a, b) > 0.5, 'auch der Flugabwehr-Zerstörer schiesst auf Schiffe'); ok(g.exec(me.id, { k: 'fit', s: b.id, f: 'luft' }) !== '' && b.fit === '', 'umbauen kann man sie nicht');
    g.techDone(me, 'Luboot1'); const s = g.build(me, UT.WARSHIP, at, 2), p0 = g.ecoCost(me, UT.WARSHIP, 2); for (const k of ['Lcruise1', 'Luboot2', 'Lubk1']) g.techDone(me, k); const p1 = g.ecoCost(me, UT.WARSHIP, 2); g.techDone(me, 'Lubatom1'); g.techDone(me, 'Latom1'); const p2 = g.ecoCost(me, UT.WARSHIP, 2), n = g.build(me, UT.WARSHIP, at, 2);
    ok(s && !g.fitHas(s, 'cru') && n && g.fitHas(n, 'cru') && g.fitHas(n, 'atom') && p2 > p1 * 1.3 && p1 > p0, 'neue U-Boote haben die Atomraketen, das alte nicht; Preis ' + [p0, p1, p2].map(G.fmt).join(', '));
    s.x = port.water % g.W; s.y = (port.water / g.W) | 0; s.tile = port.water; ok(g.exec(me.id, { k: 'refit', s: s.id, u: 0 }) === '' && g.fitHas(s, 'atom'), 'im Hafen bekommt es sie auch');
    // (30.12.2026, Blackout: submarines fire hydrogen bombs) the new boat, out at sea, with «Wasserstoffbombe» researched
    g.techDone(me, 'Latom2'); g.techDone(me, 'Latom3'); n.ready = [0]; const hb = g.levelPlace(o.foe, UT.CITY, 200, 170, 6), eh = g.exec(me.id, { k: 'build', u: UT.HYDRO, t: hb.tile });
    ok(g.subCan(me, UT.HYDRO, n) && !eh, 'ein Atom-U-Boot schiesst eine Wasserstoffbombe: ' + (eh || 'ja'));
  }
}
{ // ---------- stealth
  const st = (tech2, radar) => mean((seed) => { const o = start(seed, 'Ltarnb1', tech2), f = field(o, o.me, 150, 30, 0); o.g.hangar(f)[UT.STEALTH] = 1; f.amk = { [UT.STEALTH]: 1 }; const t = o.g.levelPlace(o.foe, UT.FACTORY, 150, 170, 20); sam(o, o.foe, 153, 167, 5); if (radar) sam(o, o.foe, 140, 175, 1, 2);
    const e = o.g.exec(o.me.id, { k: 'build', u: UT.STEALTH, t: t.tile }); if (e) throw new Error(e); let hit = 0; run(o.g, 900, () => { if (!t.active || t.level < 20) hit = 1; }); return hit; }, 4);
  const a = st('', false), b = st('Lradar4', true), cap = mean((seed) => { const o = start(seed, 'Ltarnb1', ''), f = field(o, o.me, 150, 30, 0), h = field(o, o.foe, 130, 175, 2, 5); o.g.hangar(f)[UT.STEALTH] = 1; f.amk = { [UT.STEALTH]: 1 }; const t = o.g.levelPlace(o.foe, UT.FACTORY, 150, 170, 20); sam(o, o.foe, 153, 167, 5); o.g.setPost(o.foe, h, 160 * o.g.W + 150); run(o.g, 150); o.g.exec(o.me.id, { k: 'build', u: UT.STEALTH, t: t.tile }); let hit = 0; run(o.g, 900, () => { if (!t.active || t.level < 20) hit = 1; }); return hit; }, 4); console.log('       mit einem F-47 auf Patrouille ' + pct(cap)); console.log('       Tarnbomber gegen Flugabwehr: ' + pct(a) + ', mit Satellit und Radar ' + pct(b)); ok(a > 0.6 && b < a - 0.15, 'der Satellit ist die Antwort auf Tarnung');
}
{ // ---------- radar and stealth values: how near a plane has to come
  const o = start(4, '', ''), g = o.g, s = sam(o, o.foe, 150, 170, 5), n = (p, t, mk, x, y) => { const f = field(o, p, x, p === o.me ? 30 : 180, 1), u = g.newPlane(p, t, f, x, y); u.mk = mk; u.x = x; u.y = y; g.addUnit(u); return u; };
  const near = (t, mk) => g.hitOdds(s, t, o.me, { mk: mk });
  const l = [[26, 1], [26, 5], [23, 2], [24, 1], [24, 3]].map((e) => near(e[0], e[1])); console.log('       getroffen: F-4, F-47, B-52, F-117, B-21 ' + l.map(pct).join(', '));
  ok(l[0] > l[1] && l[2] > l[3] && l[3] > l[4], 'je mehr Tarnung, desto seltener getroffen');
  const find = (mk) => { const b = g.newUnit(UT.STEALTH, o.me, 5000); b.mk = 3; b.active = true; b.x = 100; b.y = 100; const j = g.newUnit(UT.FIGHTER, o.foe, 5000); j.mk = mk; j.active = true; j.y = 100; g.nukes.push(b, j); let r = 0; for (let d = 40; d > 0; d--) { j.x = 100 + d; b.lit = null; g.ticks = 1001 - 1 + 5 - 5; g.ticks -= g.ticks % 5; if (g.ticks % 50 === 0) g.ticks += 5; g.eyes(); if (b.lit) { r = d; break; } } g.nukes.length = 0; return r; };
  const a = find(1), b = find(5); ok(b > a * 2 && a > 0, 'der F-47 findet einen B-21 früher als der F-4: ' + b + ' gegen ' + a + ' Felder'); void n;
}
{ // ---------- the gun
  const cru = (tech2, hyper) => mean((seed) => { const o = start(seed, hyper ? 'Lcruise5' : 'Lcruise1', tech2), t = o.g.levelPlace(o.foe, UT.FACTORY, 150, 160, 20), s = o.g.levelPlace(o.me, UT.SILO, 150, 42, 3); for (const x of [145, 156]) sam(o, o.foe, x, 158, 3, 3); s.ready = [0, 0, 0]; const e = o.g.exec(o.me.id, { k: 'build', u: UT.CRUISE, t: t.tile }); if (e) throw new Error(e); let hit = 0; run(o.g, 500, () => { if (!t.active || t.level < 20) hit = 1; }); return hit; });
  const a = cru('Lkanone1'), b = cru('Lkanone3'), c = cru('Lkanone1', true), d = cru('Lkanone4', true); console.log('       Marschflugkörper gegen zwei Kanonen kommt durch: ' + pct(a) + ', Airburst ' + pct(b) + ', Hyperschall ' + pct(c) + ', Hyperschall gegen Laser ' + pct(d)); ok(b <= a && c > a && d < 0.3, 'Kanone, Airburst und Laser wirken');
  const o = start(2, 'Lkanone1'); ok(o.g.exec(o.me.id, { k: 'build', u: UT.SAM, cls: 3, t: 20 * o.g.W + 100 }) === '', 'Kanone gebaut'); run(o.g, 90); const gun = o.me.units.find((u) => u.cls === 3 && u.type === UT.SAM); ok(gun && gun.built, 'in 6 Sekunden aufgestellt'); const g1 = o.me.gold; ok(o.g.exec(o.me.id, { k: 'take', s: gun.id }) === '' && o.me.gold > g1, 'und wieder eingesammelt');
}
{ // ---------- nations answer what the enemy has, close ports and take tribute (src/05c_weltai.js)
  const brain = (o) => { const a = o.foe.ai = new G.AI(o.g, o.foe); a.lean = 1; a.skip = {}; o.foe.type = G.PT.NATION; return a; }, S0 = [0, 0, 0, 0, 0, 0];
  { const o = start(3, '', 'Laegis1 Lujagd1 Lseel1'), a = brain(o); field(o, o.me, 150, 30, 8, 2); a.fitOut(S0); ok(a.dest === 4, 'gegen Flugzeuge baut eine Nation Flugabwehr-Zerstörer'); }
  { const o = start(4, '', 'Laegis1 Lujagd1 Lseel1'), a = brain(o); ship(o, o.me, 150, 90, 2); ship(o, o.me, 156, 90, 2); a.fitOut(S0); ok(a.dest === 0, 'gegen U-Boote nimmt sie den normalen Zerstörer (U-Jagd mit der Forschung)'); }
  { const o = start(5, '', ''); brain(o); const f = field(o, o.me, 150, 30, 0); o.g.hangar(f)[UT.STEALTH] = 2; const n = o.g.needLine(o.foe); ok(n.radar > 9 && n.radar > (n.flak || 0), 'gegen Tarnbomber forscht sie zuerst das Radar bis zum Satelliten'); }
  { const o = start(6, '', ''), a = brain(o), port = o.g.levelPlace(o.me, UT.PORT, 150, 43, 5); for (let i = 0; i < 3; i++) ship(o, o.foe, 140 + i * 8, 130, 0); run(o.g, 700, (i) => { if (i % 50 === 0) a.fleet(); });
    ok(o.foe.units.some((u) => u.type === UT.WARSHIP && Math.hypot(u.x - port.x, u.y - port.y) < 60), 'ihre Flotte lauert auf den Seewegen des Gegners'); }
  { const o = start(7, '', ''), a = brain(o); o.g.attack(o.foe, o.me.id, 20000, -1); o.foe.income = 1; for (let i = 0; i < 12 && !o.foe.kw; i++) { a.pressT = 0; a.warK = 1; a.press(); } ok(o.foe.kw === 1, 'ein teurer Krieg bringt die Kriegswirtschaft'); }
}
{ // ---------- A-10 (28.12.2026): sent to a place, hits troops and tanks there, short of oil it stays, the gun brings it down
  const go = (seed, guns) => { const o = start(seed, 'Lerdk1', 'Lkanone1'), g = o.g, f = field(o, o.me, 150, 30, 0); g.hangar(f)[UT.CAS] = 2; o.foe.tank = 20; const x = 150, y = 160; if (guns) for (const u of [147, 153]) sam(o, o.foe, u, 161, 1, 3);
    const gold = o.me.gold, oil = o.me.st.oel, e = g.exec(o.me.id, { k: 'build', u: UT.CAS, t: y * g.W + x }); if (e) throw new Error(e); const paid = gold - o.me.gold, burnt = oil - o.me.st.oel; let top = 0, tk = 20;
    run(g, 2000, () => { top = Math.max(top, o.me.casN || 0); tk = Math.min(tk, o.foe.tank); }); return { paid: paid, burnt: burnt, hit: top, tank: 20 - tk, left: g.hangar(f)[UT.CAS] | 0 }; };
  const a = go(21), n = [1, 2, 3, 4, 5, 6].map((k) => go(30 + k, true)), lost = n.reduce((s0, r) => s0 + 2 - r.left, 0);
  console.log('       zwei A-10: ' + Math.round(a.hit) + ' Truppen, ' + a.tank.toFixed(1) + ' Panzer; gegen zwei Kanonen ' + lost + ' von 12 verloren');
  ok(a.paid <= 0 && a.burnt > 0, 'ein Einsatz kostet kein Gold, nur Öl (' + G.fmt(a.burnt) + ')'); ok(a.hit > 0 && a.tank > 1 && a.left === 2, 'sie treffen Truppen und Panzer und kommen zurück'); ok(lost >= 4, 'Kanonen schiessen sie ab');
  { const o = start(5, 'Lerdk1'), g = o.g, r1 = g.casR(o.me); g.techDone(o.me, 'Lerdk2'); ok(g.casR(o.me) > r1 * 1.3, 'der A-10C trifft einen grösseren Kreis'); }
}
{ // ---------- the hangar and what war costs (27.12.2026): every model for sale, upkeep, shots, heights
  const o = start(12, 'Ljaeger2 Ljaeger3 Lbomber1 Lkanone1', ''), g = o.g, p = o.me, f = field(o, p, 150, 30, 0), c = ship(o, p, 150, 100, 3); p.gold = 1e9; g.hangar(c);
  const price = (m) => { const a = p.gold, e = g.buyPlane(p, f.id, UT.FIGHTER, m); ok(!e, 'Modell ' + m + ' gekauft ' + (e || '')); return a - p.gold; }, a = price(1), b = price(3);
  ok(a < b * 0.5 && g.planesAt(f, UT.FIGHTER)[1] === 1 && g.planesAt(f, UT.FIGHTER)[3] === 1, 'der F-4 kostet weniger als halb so viel wie der F-15, beide stehen da'); ok(g.keepOf(UT.FIGHTER, 1) < g.keepOf(UT.FIGHTER, 3) && g.keepOf(UT.FIGHTER, 1) > 0, 'und weniger Unterhalt');
  g.buyPlane(p, f.id, UT.FIGHTER, 5); ok(!g.planesAt(f, UT.FIGHTER)[5] && g.planesAt(f, UT.FIGHTER)[3] === 2, 'ein Modell ohne Forschung gibt es nicht, man bekommt das beste, das man hat'); ok(!!g.deckWhy(c, UT.BOMBER) && !g.deckWhy(c, UT.FIGHTER), 'auf den Träger passen Jäger, keine Bomber');
  p.income = 1e6; const w1 = g.warKeep(p); g.makePeace(p, o.foe); const w0 = g.warKeep(p); g.declareWar(p, o.foe); ok(!w0 && w1 > 0, 'im Krieg kostet die Bereitschaft laufend');
  const gold = p.gold; g.shotCost(p, 5e5); ok(p.gold === gold - 5e5, 'ein Schuss der Abwehr kostet');
  const t = 30 * g.W + 60, m0 = g.map.mag[t]; g.map.mag[t] = 25; const hi = g.highMul(t); g.map.mag[t] = 5; ok(hi > 1.2 && g.highMul(t) === 1, 'auf dem Berg reicht die Abwehr weiter'); g.map.mag[t] = m0;
  // let go early enough to fly at the plane's pace, so that one sees it leave the plane
  const tg = g.levelPlace(o.foe, UT.FACTORY, 150, 160, 10); p.tech.Lagm1 = 1; const j = g.raid(p, f, tg, 0); let shot = null; run(g, 900, () => { shot = shot || g.nukes.find((u) => u.by === j.id); return !shot; });
  ok(shot && Math.abs(shot.speed / j.speed - 1) < 0.6, 'die Bombe fliegt etwas schneller weiter als der Jet (' + (shot ? (shot.speed / j.speed).toFixed(2) : '-') + ')');
}
{ // ---------- radar: it leads the air defence in its circle, and a ship can carry one
  const o = start(11, '', ''), g = o.g, s = g.levelPlace(o.me, UT.SAM, 120, 30, 3); run(g, 20); const r0 = g.samRange(s); g.levelPlace(o.me, 4.7, 130, 30, 1); run(g, 20);
  ok(g.samRange(s) > r0 * 1.08, 'mit einem Radar daneben reicht die Flugabwehr weiter (' + r0 + ' → ' + g.samRange(s) + ')');
  const w = ship(o, o.me, 150, 100, 5); ok(G.isRadar(w) && g.radarRange(w) > 100 * g.S, 'das Radarschiff sieht ' + g.radarRange(w) + ' Felder weit'); ok(g.sees(o.me, o.foe, 150, 150), 'bis ins fremde Land');
}
{ // ---------- the page paints the ground round a new post of another realm (its posts cross later than the ground)
  require(path.join(src, '05b_sync.js')); const o = start(8, '', ''), W = o.g.W, out = new G.SyncOut(o.g), inn = new G.SyncIn(G.mapUnpack(G.mapPack(o.g.map, true))), m = inn.m; let miss = 0, n = 0;
  const send = () => inn.apply(structuredClone(out.step().msg)), seen = new Set(), flush = () => { for (let i = 0; i < m.dirtyN; i++) { seen.add(m.dirty[i]); m.dirtyFlag.set(m.dirty[i], 0); } m.dirtyN = 0; }; send(); flush();
  for (let k = 0; k < 8; k++) { const d = o.g.levelPlace(o.foe, UT.DEFENSE, 30 + k * 32, 172, 1); seen.clear(); const had = () => (m.players[o.foe.id].dposts || []).some((u) => u.tile === d.tile); let i = 0; for (; i < 40 && !had(); i++) { run(o.g, 1); seen.clear(); send(); flush(); } if (!had()) { miss++; continue; } n++; if (!seen.has(d.tile + 5 * W + 3)) miss++; }
  ok(n > 5 && !miss, 'ein Posten eines anderen Reichs: die Seite malt seinen Boden neu, sobald er drüben ist (' + n + ', verpasst ' + miss + ')');
}
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
