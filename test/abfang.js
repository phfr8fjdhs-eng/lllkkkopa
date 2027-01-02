// «Rework», 2.1.2027: Abfangen auf Befehl (src/04za_abfang.js): die Mission zuerst, dann der Kampf, Heimweg, schneller,
// Reichweite, gezeigt = gewürfelt, Sicht, Nationen. Aufruf: node test/abfang.js
const path = require('path');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '05_ai.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(__dirname, '..', 'src', f));
const G = globalThis.G, UT = G.UT; let bad = 0; const ok = (c, t) => { console.log((c ? 'ok     ' : 'FEHLER ') + t); if (!c) bad++; }, pct = (v) => Math.round(v * 100) + ' %';
const run = (g, n, f) => { for (let i = 0; i < n; i++) { g.tick(); if (f) f(); } };
const L = { n: 9004, lang: true, show: true, map: G.NEUES.find((x) => x.n === 365).map, me: { x: 150, y: 20, box: [0, 0, 300, 46], troops: 60000, gold: 1e10, build: [[UT.CITY, 60, 20, 6], [UT.PORT, 150, 43, 5]] }, foes: [{ name: 'Süd', x: 150, y: 180, box: [0, 154, 300, 200], troops: 60000, gold: 1e10, build: [[UT.CITY, 60, 175, 4], [UT.PORT, 150, 156, 5]] }], events: [], quest: () => null, allow: [UT.WARSHIP] };
G.levelDef = () => L;
const start = (seed, tech, tech2) => {
  const g = new G.Game(G.levelMap(L), { seed: seed, level: 9004, bots: 0, nations: false, lang: true, rework: true, eco: true, kampf: 'grenzland' }); g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human, foe = g.lv.foes[0]; for (const [p, t] of [[me, tech], [foe, tech2]]) { p.tech = {}; p.st = { oel: 1e9, stahl: 1e9, elek: 1e9 }; p.gold = 1e11; for (const k of (t || '').split(' ')) if (k) g.techDone(p, k); } g.langNationTech = () => {}; g.langEarly = 1e6; g.declareWar(me, foe); return { g, me, foe };
};
const ship = (o, p, x, y, cls, mk) => { const u = o.g.lv.Q.ship(p, x, y, cls); u.fit = ''; u.mk = mk || 1; u.hp = o.g.shipFull(u); return u; };
const field = (o, p, x, y, type, mk, n) => { const f = o.g.levelPlace(p, UT.SILO, x, y, 5); f.cls = 1; o.g.hangar(f)[type] = n; f.amk = { [type]: mk }; return f; };
// foe's jet (model mk) from (150, 190) against my destroyer at (x, y); my field at (fx, fy) with jets of model m
const scene = (seed, o1) => {
  const c = Object.assign({ type: UT.FIGHTER, mk: 2, m: 2, y: 100, fx: 150, fy: 20, at: 5, radar: 1, home: 190 }, o1), o = start(seed, c.tech || '', c.tech2 || 'Lasm1'), g = o.g, f = field(o, o.me, c.fx, c.fy, UT.FIGHTER, c.m, c.n || 1), e = field(o, o.foe, 150, c.home, c.type, c.mk, 1);
  const s = ship(o, o.me, 150, c.y, 0); s.hp = 1e9; if (c.radar) { const r = g.levelPlace(o.me, UT.SAM, 150, 40, 20); r.cls = 2; o.me.sat = c.radar > 1; } else ship(o, o.me, 290, 50, 0);
  g.fx.length = 0; let n; if (c.type === UT.FIGHTER) { n = g.raid(o.foe, e, s, 0); } else n = G.withModel(c.mk, () => g.launchPlane(o.foe, c.type, e, (c.ty || 20) * g.W + 150, 0));
  for (const u of g.structAt.values()) if (u.type === UT.SAM && u.cls !== 2) g.removeUnit(u); run(g, c.at); return Object.assign(o, { f, e, s, n, c });
};
const fly = (o, T) => {   // one chase to its end: { ask, why, dropped: he fired, when, dog, down: who went down, when }
  const g = o.g, n = o.n, ask = g.catchAsk(o.me, n), r = { ask, why: g.exec(o.me.id, { k: 'abf', q: o.foe.id, u: n.id }), dropped: -1, dog: -1, legAtFight: -1, n: 0, u: 0 }; const u = g.nukes.find((v) => v.duel && v.owner === o.me); if (!u) return r;
  const shot0 = g.shotDown; g.shotDown = function (v) { if (v === n) r.n = g.ticks; if (v === u) r.u = g.ticks; return shot0.apply(this, arguments); };
  const t0 = g.ticks; run(g, T || 900, () => { if (r.dropped < 0 && n.leg === 1) r.dropped = g.ticks; if (r.dog < 0 && (n.dogE || n.doomT || u.doomT)) { r.dog = g.ticks; r.legAtFight = r.dropped >= 0 ? 1 : 0; } }); r.t0 = t0; r.home = !u.active && !r.u; return r;
};
{ // ---------- the mission first
  let early = 0, late = 0, lateDrop = 0, earlyN = 0, lateN = 0, told = 0, all = 0;
  for (let i = 0; i < 24; i++) {
    const a = fly(scene(10 + i, { y: 60, fy: 24 })); if (a.ask.ok && a.dog >= 0) { earlyN++; if (a.legAtFight !== 1) early++; all++; if (a.ask.drop === (a.legAtFight === 1)) told++; }
    const b = fly(scene(40 + i, { y: 100, fy: 38, m: 4 })); if (b.ask.ok && b.dog >= 0) { lateN++; if (b.legAtFight === 1) late++; if (b.dropped >= 0 && b.dropped <= b.dog) lateDrop++; all++; if (b.ask.drop === (b.legAtFight === 1)) told++; }
  }
  console.log('       weit im eigenen Meer: ' + early + ' von ' + earlyN + ' vor dem Schuss gestellt; nah bei ihm: ' + late + ' von ' + lateN + ' erst auf dem Rückweg');
  ok(earlyN > 15 && early === earlyN, 'wer vor dem Schuss erwischt wird, muss vorher kämpfen'); ok(lateN > 15 && late === lateN && lateDrop === lateN, 'wer vorher schiessen kann, schiesst zuerst'); ok(told >= all * 0.9, 'die Karte sagt vorher richtig, ob vor oder nach dem Schuss: ' + told + ' von ' + all);
}
{ // ---------- faster, farther
  const r = { same: 0, fast: 0 }; for (const [k, m, mk] of [['same', 1, 5], ['fast', 5, 1]]) for (let i = 0; i < 10; i++) { const o = scene(80 + i, { y: 90, fy: 22, m, mk, at: 12, radar: 2 }); if (fly(o).dog >= 0) r[k]++; }
  console.log('       F-4 gegen F-47 eingeholt: ' + r.same + ' von 10, F-47 gegen F-4: ' + r.fast + ' von 10'); ok(r.fast > r.same, 'der schnellere holt ihn eher ein');
  ok(r.same === 0, 'ein F-4 holt einen F-47 nie von hinten ein');
  const o = scene(1, { m: 1 }), g = o.g, R = [1, 2, 3, 4, 5].map((m) => g.aamR(o.me, m)), V = (m) => g.planeV(m) * G.ABFANG.pace; ok(R.every((v, k) => !k || v > R[k - 1] * 1.15), 'jeder neuere Jet schiesst deutlich weiter: ' + R.map((v) => v.toFixed(0)).join(', ') + ' Felder'); ok(V(1) < g.planeV(3) && V(3) < g.planeV(5), 'auch ohne Bomben bleibt ein alter Jet langsamer');
  const U = (p, mk) => ({ type: UT.FIGHTER, mk, owner: p }), a = g.firstShot(U(o.me, 5), U(o.foe, 1)); ok(a > 0.3 && g.firstShot(U(o.me, 1), U(o.foe, 5)) === -a && g.firstShot(U(o.me, 3), U(o.foe, 3)) === 0, 'der F-47 schiesst vor dem F-4 und trifft zu ' + pct(a));
  console.log('       Chance, Zeile gegen Spalte (F-4 bis F-47): ' + [1, 2, 3, 4, 5].map((m) => [1, 2, 3, 4, 5].map((k) => Math.round(50 * (g.fightOdds(U(o.me, m), U(o.foe, k)) + 1 - g.fightOdds(U(o.foe, k), U(o.me, m))))).join(' ')).join(' | '));
  let first = 0, both = 0; for (let i = 0; i < 12; i++) { const q = scene(500 + i, { y: 50, fy: 24, m: 2, mk: 4, radar: 2 }), h = q.g; q.g.exec(q.me.id, { k: 'abf', q: q.foe.id, u: q.n.id }); let who = null; run(h, 500, () => { if (!who) who = h.fx.find((f) => f.k === 'burst' && f.w === 'ram' && (f.p === q.me.id || f.p === q.foe.id)) || null; h.fx.length = 0; }); if (who) { both++; if (who.p === q.foe.id) first++; } }
  ok(both > 3 && first === both, 'der F-22 schiesst vor dem F-16: ' + first + ' von ' + both);
}
{ // ---------- shown = rolled
  for (const [name, c] of [['F-16 gegen F-16', { m: 2, mk: 2 }], ['F-22 gegen F-4', { m: 4, mk: 1 }], ['F-15 gegen B-47', { m: 3, type: UT.BOMBER, mk: 1, ty: 20, fy: 40 }], ['F-15 gegen F-117', { m: 3, type: UT.STEALTH, mk: 1, ty: 20, fy: 40, radar: 2 }]]) {
    let s = 0, w = 0, k = 0; for (let i = 0; i < 60; i++) { const a = fly(scene(200 + i * 3, Object.assign({ y: 70 }, c)), 700); if (!a.ask.ok || (c.type === undefined && a.dog < 0)) continue; k++; s += a.ask.odds; if (a.n) w++; }
    console.log('       ' + name + ': gezeigt ' + pct(s / k) + ', in echt ' + pct(w / k) + ' (' + k + ' Flüge)'); ok(k > 30 && Math.abs(s - w) / k < 0.15, 'gezeigt ist gewürfelt');
  }
}
{ // ---------- what does not go
  const a = scene(5, { radar: 0, y: 60 }); a.g.removeUnit(a.s); for (const u of a.me.units.slice()) if (u.type === UT.WARSHIP || u.type === UT.SAM) a.g.removeUnit(u); ok(/siehst/.test(a.g.catchAsk(a.me, a.n).why) && a.g.exec(a.me.id, { k: 'abf', q: a.foe.id, u: a.n.id }) !== '', 'ohne Radar, Schiff oder Patrouille siehst du ihn nicht');
  const b = scene(6, {}); b.f.air[UT.FIGHTER] = 0; ok(/Kein Jäger/.test(b.g.catchAsk(b.me, b.n).why), 'ohne Jäger geht es nicht');
  const c = scene(7, { y: 60 }); c.g.exec(c.me.id, { k: 'abf', q: c.foe.id, u: c.n.id }); const u = c.g.nukes.find((v) => v.duel); ok(u && c.g.exec(c.me.id, { k: 'back', u: u.id }) === '' && u.leg === 1, 'man kann ihn zurückrufen'); run(c.g, 400); ok(!u.active && c.f.air[UT.FIGHTER] === 1, 'er steht wieder auf seinem Platz');
  const d = scene(8, { home: 198, y: 140 }); while (d.n.active && d.n.leg !== 1) d.g.tick(); ok(!d.n.active || !d.g.catchAsk(d.me, d.n).ok, 'wer fast zu Hause ist, den holt keiner mehr: ' + d.g.catchAsk(d.me, d.n).why);
}
{ // ---------- nations go for some of them
  let n = 0, up = 0; for (let i = 0; i < 30; i++) { const o = start(300 + i, 'Lasm1', ''), g = o.g; o.foe.type = G.PT.NATION; field(o, o.foe, 150, 176, UT.FIGHTER, 3, 4); const r = g.levelPlace(o.foe, UT.SAM, 150, 160, 20); r.cls = 2; const e = field(o, o.me, 150, 20, UT.FIGHTER, 2, 1), s = ship(o, o.foe, 150, 120, 0); for (let j = 0; j < i; j++) g.newUnit(UT.RECON, o.me, s.tile); const p = g.raid(o.me, e, s, 0); let seen = 0; run(g, 400, () => { if (g.nukes.some((v) => v.duel && v.target === p)) seen = 1; }); n++; up += seen; }
  console.log('       Nationen schicken bei ' + up + ' von ' + n + ' Angriffen einen Jäger'); ok(up > 2 && up < n * 0.6, 'nur manchmal');
}
console.log(bad ? bad + ' FEHLER' : 'alles gut'); process.exit(bad ? 1 : 0);
