// «Rework», Paket 4 (31.12.2026): Schiffe und Jets (src/04o_flotte.js): Kreise, Ziele, U-Boot hören, Patrouille als
// fliegende Abwehr (gezeigt = gewürfelt), umkehren, Bomber auf dem Träger. Aufruf: node test/flotte.js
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
{ // ---------- circles
  const o = start(1, ''), g = o.g, l = [0, 1, 2, 3].map((c) => ship(o, o.me, 60 + c * 20, 90, c)), d = l[0], b = l[1], s = l[2];
  console.log('       sieht/schiesst: ' + l.map((u) => Math.round(g.shipEye(u)) + '/' + Math.round(g.gunR(u))).join(', ') + ' (Zerstörer, Schlachtschiff, U-Boot, Träger), U-Boot gehört ab ' + Math.round(g.heardR(s)));
  ok(g.shipEye(d) > 1.8 * g.gunR(d), 'der Zerstörer sieht viel weiter, als er schiesst'); ok(g.gunR(b) > 1.4 * g.gunR(d) && g.gunR(b) < g.shipEye(b), 'das grosse Schiff schiesst weiter, aber nicht weiter, als es sieht'); ok(g.heardR(s) < g.gunR(s) && g.heardR(s) < g.shipEye(s) / 3, 'das ruhige U-Boot hört man erst nah');
  ok(g.shipSpeed(s) > 1 && g.shipSpeed(l[3]) > 0.7, 'U-Boot und Träger sind schneller: ' + g.shipSpeed(s).toFixed(2) + ', ' + g.shipSpeed(l[3]).toFixed(2));
  const c = g.buildCheck(o.me, UT.WARSHIP, 90 * g.W + 150, 5); ok(!/Forschung/.test(c.why), 'das Radarschiff braucht keine Forschung: ' + (c.why || 'baubar')); ok(g.lineLv(o.me, 'radar') === 2 && g.radarRange({ type: UT.SAM, cls: 2, level: 1, tile: 20 * g.W + 80, owner: o.me }) > 1.4 * G.LANG.radarR * g.S, 'der grosse Radarschirm auch nicht');
}
{ // ---------- goes out for what it is told
  const go = (bits, cls, y) => {   const o = start(2, ''), g = o.g, u = ship(o, o.me, 150, 70, 2, 3), v = ship(o, o.foe, 150, y || 100, cls); v.calm = 1; g.exec(o.me.id, { k: 'prey', l: [u.id], b: 15, y: 0 }); if (bits) g.exec(o.me.id, { k: 'prey', l: [u.id], b: bits, y: 1 }); const d0 = Math.hypot(v.x - u.x, v.y - u.y); let near = d0, shot = 0; const hp = v.hp; run(g, 250, () => { near = Math.min(near, Math.hypot(v.x - u.x, v.y - u.y)); if (v.hp < hp || !v.active) shot = 1; }); return { near: near / d0, shot, o, u }; };
  const a = go(G.PREY.war, 0), b = go(0, 0); ok(a.shot && a.near < 0.8, 'ein U-Boot fährt auf Befehl von selbst auf ein Kriegsschiff los und trifft es'); ok(!b.shot || b.near > 0.8, 'ohne den Auftrag bleibt er auf seinem Posten');
  ok(b.o.g.exec(b.o.me.id, { k: 'prey', l: [b.u.id], b: G.PREY.coast, y: 1 }) !== '', 'ohne Landraketen keine Küste');
  const o = start(3, 'Lcruise1 Lseel1'), g = o.g, u = ship(o, o.me, 150, 130, 1), t = g.levelPlace(o.foe, UT.FACTORY, 150, 164, 20); run(g, 300); const l0 = t.level; g.exec(o.me.id, { k: 'fire', l: [u.id], t: t.tile }); run(g, 400); ok(l0 === 20 && t.level < 20, 'die Küste beschiesst es erst auf Befehl: Stufe ' + l0 + ' → ' + t.level);
}
{ // ---------- a patrol: what is shown is what happens
  const one = (type, mk, seed, tech) => { const o = start(seed, tech, 'Ljaeger2 Ljaeger3'), g = o.g, f = field(o, o.foe, 150, 172, UT.FIGHTER, 3, 1), e = field(o, o.me, 150, 20, type, mk, 1), at = 130 * g.W + 150; g.levelPlace(o.foe, UT.FACTORY, 150, 160, 20); g.setPost(o.foe, f, at); f.postMk = 3; run(g, 260); const w = g.nukes.find((u) => u.job === 'cap'); if (!w || !(w.loit > 0)) throw new Error('keine Patrouille'); const odds = 1 - g.passOdds(o.me, type, e.x, e.y, 150, 160, 1).through;
    const n = G.withModel(mk, () => g.launchPlane(o.me, type, e, 160 * g.W + 150, 0)); let down = 1; run(g, 500, () => { if (n.leg === 1) down = 0; }); return [odds, down && !n.active ? 1 : 0]; };
  for (const [type, mk, name, tech] of [[UT.BOMBER, 1, 'B-47', 'Lbomber1'], [UT.STEALTH, 1, 'F-117', 'Ltarnb1'], [UT.FIGHTER, 1, 'F-4', '']]) { let s = 0, w = 0; const N = 40; for (let i = 0; i < N; i++) { const r = one(type, mk, 20 + i * 7, tech); s += r[0]; w += r[1]; } console.log('       eine F-15 gegen ' + name + ': gezeigt ' + pct(s / N) + ', in echt ' + pct(w / N)); ok(Math.abs(s - w) / N < 0.2, 'gezeigt ist etwa, was passiert'); }
}
{ // ---------- turn back, and bombers on the deck
  const o = start(4, 'Lbomber1 Ltarnb1 Ltarnb2 Ltraeger1'), g = o.g, f = field(o, o.me, 150, 20, UT.BOMBER, 1, 2); g.levelPlace(o.foe, UT.FACTORY, 150, 170, 20); const a = g.launchPlane(o.me, UT.BOMBER, f, 170 * g.W + 150, 0); run(g, 20); ok(g.exec(o.me.id, { k: 'back', u: a.id }) === '' && a.leg === 1, 'ein Bomber kehrt auf Befehl um'); run(g, 200); ok(g.airCount(f) === 2 && !f.airOut, 'er steht wieder da');
  const c = ship(o, o.me, 150, 80, 3); ok(/Langes Deck/.test(g.buyPlane(o.me, c.id, UT.STEALTH, 2)), 'ohne «Langes Deck» passt kein B-2 auf den Träger'); g.techDone(o.me, 'Ldeck1'); ok(g.buyPlane(o.me, c.id, UT.STEALTH, 2) === '', 'mit «Langes Deck» schon'); ok(g.buyPlane(o.me, c.id, UT.CAS) !== '', 'eine A-10 nie');
  const e = g.exec(o.me.id, { k: 'build', u: UT.STEALTH, t: 170 * g.W + 150, s: c.id }); run(g, 20); const n = g.nukes.find((u) => u.type === UT.STEALTH); ok(e === '' && n && n.home === c.id, 'und startet von dort ' + e); run(g, 700); ok(c.air[UT.STEALTH] === 1 && !c.airOut, 'und landet wieder darauf');
}
{ // ---------- a destroyer: takes what comes, stays on its post, and turns on who fires at it
  const o = start(5, ''), g = o.g, u = ship(o, o.me, 150, 70, 0), v = ship(o, o.foe, 150, 70 + 1.5 * g.gunR(u), 0), y0 = u.y; v.calm = 1; v.prey = 0; v.owner.type = G.PT.NATION; run(g, 200); ok(Math.abs(u.y - y0) < 6 && v.hp > 0.99 * g.shipFull(v), 'ein Zerstörer fährt niemandem von selbst nach');
  const c = start(6, ''), d = ship(c, c.me, 150, 90, 0), a = ship(c, c.foe, 150, 90 + 0.8 * c.g.gunR(d), 0), b = ship(c, c.foe, 150, 90 - 0.4 * c.g.gunR(d), 3); let first = null; run(c.g, 40, () => { if (!first && d.target && a.target === d) first = d.target; }); run(c.g, 6); ok(b.active && (d.target === a || first === a), 'zuerst wehrt er sich gegen den, der auf ihn schiesst, nicht gegen den näheren Träger');
  const e = start(7, ''), s = ship(e, e.me, 150, 90, 2), w = [140, 160].map((x) => ship(e, e.foe, x, 100, 0)); e.g.techDone(e.me, 'ubsonar'); for (const x of w) { x.prey = 0; x.target = null; } ok(e.g.quiet(s, w[0]), 'ein U-Boot zwischen zwei Zerstörern verrät sich nicht'); e.g.removeUnit(w[1]); ok(!e.g.quiet(s, w[0]), 'gegen einen allein schiesst es');
}
{ // ---------- scale: kilometres, tanker, oil by the way
  const o = start(8, 'Ljaeger2 Ltarnb1 Ltarnb2 Ltarnb3'), g = o.g, f = field(o, o.me, 60, 30, UT.FIGHTER, 1, 2), km = (t, m) => g.modelReach(f, t, m) / g.perKm(); ok(Math.round(km(UT.STEALTH, 3)) === 5000 && Math.round(km(UT.FIGHTER, 1)) === 950, 'B-21 5000 km, F-4 950 km');
  f.level = 10; ok(Math.round(km(UT.STEALTH, 3)) === 5000, 'ein grösserer Flugplatz macht kein Flugzeug weiter');
  const r = g.modelReach(f, UT.FIGHTER, 1), x = f.x + r * 1.3; ok(!g.flies(f, UT.FIGHTER, 1, x, 30), 'zu weit ohne Tankflugzeug'); field(o, o.me, Math.round(f.x + r * 0.9), 30, UT.FIGHTER, 1, 0); ok(g.flies(f, UT.FIGHTER, 1, x, 30), 'mit einem zweiten Flugplatz dazwischen geht es');
  const q = o.me.st.oel; g.oilFlight(UT.BOMBER, 100); ok(o.me.st.oel === q && g.oilFlight(UT.FIGHTER, 200) > 1.3 * g.oilFlight(UT.FIGHTER, 50), 'weiter fliegen braucht mehr Öl');
}
{ // ---------- a planned strike: every launcher is chosen, all land together
  const o = start(9, 'Lcruise1 Lseel1 Lbomber1'), g = o.g, t = g.levelPlace(o.foe, UT.FACTORY, 150, 170, 40), s1 = g.levelPlace(o.me, UT.SILO, 100, 42, 3), s2 = g.levelPlace(o.me, UT.SILO, 200, 42, 3), u = ship(o, o.me, 150, 130, 1), f = field(o, o.me, 150, 20, UT.BOMBER, 1, 2); run(g, 30);
  const l = g.launchers(o.me, t.tile), has = (w, s) => l.some((e) => e.u === w && e.s === s); ok(has(UT.CRUISE, s1) && has(UT.CRUISE, s2) && has(UT.WARSHIP, u) && has(UT.BOMBER, f), 'die Liste zeigt beide Silos, das Schiff und den Flugplatz: ' + l.length);
  const list = [[UT.CRUISE, s1], [UT.CRUISE, s2], [UT.WARSHIP, u], [UT.BOMBER, f]].map((e) => ({ u: e[0], t: t.tile, s: e[1].id })), r0 = [s1, s2].map((s) => s.ready.filter((v) => v > g.ticks).length); ok(g.exec(o.me.id, { k: 'salvo', list }) === '', 'der Plan startet');
  let lv = t.level, hits = []; run(g, 900, () => { if (t.level < lv) { hits.push(g.ticks); lv = t.level; } }); ok(hits.length >= 2 && t.level <= 26 && hits[hits.length - 1] - hits[0] < 40, 'die Einschläge kommen fast zusammen (Stufe 40 → ' + t.level + '): ' + hits.map((h) => h - hits[0]).join(', ')); ok(s1.firedAt > 0 && s2.firedAt > 0 && !r0[0], 'beide Silos haben gefeuert, nicht nur das nächste');
}
{ // ---------- a higher model brings more of everything; an order to go for one ship
  const o = start(11, 'Lzerst2 Lseel1 Laegis1'), g = o.g, grow = (cls, fit, f) => { const at = (mk) => { const u = ship(o, o.me, 150, 90, cls); u.fit = fit; u.mk = mk; return f(u); }, a = at(1), b = at(3); return b > a * 1.1; };
  ok([0, 1, 2].every((c) => grow(c, '', (u) => g.gunR(u))) && [0, 1, 2, 3].every((c) => grow(c, '', (u) => g.shipEye(u))) && grow(0, '', (u) => g.landR(u)) && grow(0, 'luft', (u) => g.flakOf(u)), 'eine höhere Stufe schiesst, sieht und wehrt weiter ab, bei jeder Art');
  const c = start(12, ''), a = ship(c, c.me, 150, 60, 0), v = ship(c, c.foe, 150, 60 + 2.5 * c.g.gunR(a), 0); v.prey = 0; c.g.chk = 0; const no = c.g.exec(c.me.id, { k: 'jag', s: a.id, q: c.me.id, u: a.id }), d0 = Math.hypot(a.x - v.x, a.y - v.y); ok(no !== '' && c.g.exec(c.me.id, { k: 'jag', s: a.id, q: 1e9, u: 'x' }) !== '', 'sich selbst oder Unsinn verfolgt es nicht');
  ok(c.g.exec(c.me.id, { k: 'jag', s: a.id, q: c.foe.id, u: v.id }) === '', 'der Befehl «verfolgen» geht'); let hit = 0; for (let i = 0; i < 400 && !hit; i++) { c.g.tick(); hit = a.target === v; } ok(hit && Math.hypot(a.x - v.x, a.y - v.y) < d0 * 0.7, 'es fährt hin und schiesst'); c.g.moveWarship(c.me, 60 * c.g.W + 120, a.id); ok(!a.jag, 'ein neuer Kurs beendet die Verfolgung');
}
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
