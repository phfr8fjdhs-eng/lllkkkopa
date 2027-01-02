// «Rework», the three attacks (src/04l_angriff.js, doku/welt.md, «Die drei Angriffe»): two realms side by side. How long a
// realm holds at 1:1, 2:1 and 4:1, a wedge is faster the stronger it is and held up by a trench, a piece of the front takes
// just its land and comes home, an exclave goes as a whole, and the preview says about what then happens.
//   node test/angriff.js
const path = require('path'), src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js', '03d_level.js', '03e_neu.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT, S = G.NEUES.find((x) => x.n === 303);
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
function make(o) {
  const L = { n: 9001, lang: true, rework: true, eco: true, title: '', text: '', map: Object.assign({}, S.map, { w: 360, h: 200 }), allow: S.allow, quest: S.quest, cam: [150, 80, 4], events: [],
    me: { x: 80, y: 80, box: [0, 0, 149, 180], troops: 1, gold: 5e8, build: [...(o.near ? [[UT.CITY, 128, 80, 8], [UT.CITY, 128, 30, 8], [UT.CITY, 128, 130, 8]] : []), [UT.CITY, 80, 80, 10], [UT.CITY, 60, 40, 10], [UT.FACTORY, 40, 100, 8]] },
    foes: [{ name: 'Feind', x: 220, y: 80, box: [149, 0, 300, 180], troops: 1, gold: 5e8, build: [[UT.CITY, 200, 80, o.town || 4], [UT.CITY, 250, 40, 10], [UT.FACTORY, 250, 110, 8]] }] };
  const old = G.levelDef; G.levelDef = (n) => (n === 9001 ? L : old(n));
  const g = new G.Game(G.levelMap(L), { seed: 5, level: 9001, bots: 0, nations: false, lang: true, rework: true, eco: true, zellen: !!o.zellen, kampf: 'grenzland', pfeile: true });
  g.setup({ name: 'Ich', color: [208, 92, 84] }); while (g.ticks < 30 || g.ticks < g.immuneUntil) g.tick();
  const me = g.human, foe = g.lv.foes[0]; g.langNationTech = () => {}; me.tech = {}; foe.tech = {}; me.troops = foe.troops = 900000;
  for (const k of o.tech || []) g.techDone(me, k);
  if (o.dig) { g.trench(foe, g.trenchLine(foe, me, 60)); foe.gr = foe.gr.map((v, i) => (i % 3 === 1 ? -999 : v)); }
  return { g, me, foe };
}

const M = 900000, TALK = !!process.env.LAUT;
// one attack to its end; what was said before and what came of it
function run(o) {
  const { g, me, foe } = make({ zellen: 1, ...o }), W = g.W; me.troops = M * (o.q || 1); foe.troops = M; const n = me.troops * (o.part || 1), t0 = foe.tiles;
  let guess, at, lane = null;
  if (o.mode === 2) { const r = g.thrustRoute(me, foe.id, 80 * W + 220, g.thrustWidth(2), 80 * W + 147), e = g.thrustEstimate(me, r, n); guess = { secs: e.secs, dead: n - e.left, won: e.reach }; at = g.attack(me, foe.id, n, -1, 80 * W + 220, 2, 80 * W + 147); }
  else if (o.mode === 4) { const p = g.pieceOf(me, foe.id, o.s, o.e); lane = p.lane; guess = g.frontGuess(me, foe, n, lane, p.goal); at = g.attack(me, foe.id, n, -1, p.goal, 4, o.s, o.e); }
  else { guess = g.frontGuess(me, foe, n, null, -1); at = g.attack(me, foe.id, n, -1, -1, 0); }
  let i = 0, lost = 0; const max = o.max || 6000; while (at.active && i < max && !(o.mode === 2 && at.reached) && foe.tiles > t0 * 0.02) { g.tick(); i++; }
  const r = me.wst[foe.id] || { lost: 0, kill: 0 }; let out = 0, inn = 0; if (lane) { for (const t of lane) if (g.owner[t] === me.id) inn++; out = t0 - foe.tiles - inn; }
  return { secs: i / 10, dead: r.lost, kill: r.kill, won: lane ? inn / lane.size : (t0 - foe.tiles) / t0, out: out, guess: guess, at: at, g: g, me: me, foe: foe, lane: lane, n: n };
}
const K = (x) => Math.round(x / 1000) + 'K', show = (n, r) => console.log('       ' + n.padEnd(26) + 'vorher ' + Math.round(r.guess.secs) + ' s, ' + K(r.guess.dead) + ' Tote, ' + Math.round(100 * r.guess.won) + ' %   echt ' + Math.round(r.secs) + ' s, ' + K(r.dead) + ' Tote, ' + Math.round(100 * r.won) + ' %');
const near = (r, k) => r.secs > r.guess.secs * (1 - k) && r.secs < r.guess.secs / (1 - k) && r.dead > r.guess.dead * (1 - k) && r.dead < r.guess.dead / (1 - k);
const f1 = run({ q: 1 }), f2 = run({ q: 2 }), f4 = run({ q: 4 }), W = f1.g.W;
show('ganze Front 1:1', f1); show('ganze Front 2:1', f2); show('ganze Front 4:1', f4);
const k5 = run({ mode: 2, part: 0.5 }), k2 = run({ mode: 2, q: 2 }), kg = run({ mode: 2, part: 0.5, dig: 1 });
show('Keil, halbe Armee', k5); show('Keil, 2:1', k2); show('Keil, halbe Armee, Graben', kg);
const at = (y) => y * W + 147, p1 = run({ mode: 4, part: 0.4, s: at(60), e: at(100) }), p2 = run({ mode: 4, q: 2, s: at(60), e: at(100) }), pg = run({ mode: 4, part: 0.4, s: at(60), e: at(100), dig: 1 });
show('Stück Front, 40 %', p1); show('Stück Front, 2:1', p2); show('Stück Front, Graben', pg);
// supply: struck again and again, against left alone; 4:1 it does not matter
const sup = (o) => {
  const { g, me, foe } = make({ zellen: 1, near: 1 }); me.troops = M * o.q; foe.troops = M; const t0 = foe.tiles; g.attack(me, foe.id, me.troops * 0.98, -1, -1, 0);
  let fed = 0, hits = 0; for (let i = 0; i < 900; i++) { g.tick(); const at = me.out.find((a) => a.active); if (!at) break; if (at.sv < 1) fed = Math.max(fed, 1 - at.sv); if (o.hit && i > 20 && at.dep >= 0 && !(at.cutT > g.ticks)) { const x = at.dep % W, y = Math.floor(at.dep / W); g.cutRails(x, y, 4); hits += g.supplyHit(foe, x, y, 3); } }
  const r = me.wst[foe.id]; return { won: t0 - foe.tiles, per: r.lost / (t0 - foe.tiles), hits: hits };
};
const S1 = [1, 2, 4].map((q) => { const a = sup({ q: q }), b = sup({ q: q, hit: 1 }); console.log('       ' + (q + ':1, 90 s').padEnd(26) + 'Land ' + a.won + ', Versorgung getroffen ' + b.won + ' (' + Math.round(100 * b.won / a.won) + ' %), Tote pro Feld ' + a.per.toFixed(1) + ' / ' + b.per.toFixed(1) + ', Treffer ' + b.hits); return [a, b]; });
ok(S1[0][1].won < S1[0][0].won * 0.93 && S1[0][1].won > S1[0][0].won * 0.6, 'gleich stark: getroffene Versorgung schwächt spürbar, stoppt aber nicht');
ok(S1[2][1].won > S1[2][0].won * 0.98, 'vierfache Übermacht: Versorgung ist egal');
{ // near a track or a city it is fed, far away not; a captured city counts after a minute; a cut track does not
  const { g, me } = make({ zellen: 1 }), c = me.units.find((u) => u.type === UT.CITY), R = G.ANGRIFF.sup.reach * g.S, v = (x, y) => g.supplyAt(me, x, y).v, rails = g.rails; g.rails = [];
  const n = v(c.x + R * 0.8, c.y - 30 * 0), f = v(c.x + R * 3 + 200, c.y); c.capT = g.ticks; me.units.forEach((u) => { u.capT = g.ticks; }); const cap = v(c.x + 3, c.y); g.rails = rails;
  ok(n > 0.2 && n < 0.5 && f === 0 && cap === 0, 'eine Stadt ohne Gleis versorgt ein wenig, weit weg nichts, frisch erobert noch nicht');
  // tracks count by how much land they run through, up to a limit; several beside each other are one
  const C = G.ANGRIFF.sup, t = (y, x0, x1) => { const l = []; for (let x = x0; x <= x1; x++) l.push(y * g.W + x); return { a: c, b: c, path: l, x0: x0, x1: x1, y0: y, y1: y }; }, X = c.x, Y = c.y, own = (l) => { for (const e of l) for (const q of e.path) g.owner[q] = me.id; g.rails = l; const r = v(X, Y); return r; }; c.capT = 0;
  const a = Math.round(2.2 * C.cell * g.S), b = Math.round(3.2 * C.cell * g.S), far = Math.round(3 * C.cell * g.S);   // (squares grow with the scale of the map: one track of 4 to 5, long ones of 6 to 7)
  const one = own([t(Y, X - a, X + a)]), five = own([0, 1].map((i) => t(Y - i, X - a, X + a))), long = own([t(Y, X - b, X + b), t(Y + far, X - b, X + b)]), cut = (g.rails[0].cutUntil = g.ticks + 100, v(X, Y)); g.rails = rails;
  console.log('       Nachschub: ein Gleis ' + one + ', zwei nebeneinander ' + five + ', zwei lange ' + long + ', eines davon zerbombt ' + cut); ok(one > n && five <= one + 0.2 && long === 1 && cut < long, 'mehr Gleise bis zur Grenze, nebeneinander bringt nichts, zerbombt fehlt es');
}
ok(f4.secs < 110 && f2.secs > 110 && f2.secs < 260 && f1.secs > 300, 'ein ganzes Land: 4:1 unter 2 Minuten, 2:1 einige Minuten, 1:1 lange');
ok(k2.secs < k5.secs * 0.75, 'ein Keil mit mehr Truppen ist schneller'); ok(kg.secs > k5.secs * 1.2 && kg.at.reached, 'ein Graben hält ihn auf, aber nicht für immer');
ok(p1.won > 0.97 && p1.out < p1.lane.size * 0.05, 'ein Stück Front nimmt genau sein Land (' + p1.out + ' Felder daneben)'); ok(!p1.at.active && p1.at.troops > 0, 'danach kommen die Truppen heim');
for (const [n, r] of [['ganze Front 2:1', f2], ['ganze Front 4:1', f4], ['Keil', k5], ['Keil 2:1', k2], ['Stück Front', p1], ['Stück Front 2:1', p2]]) ok(near(r, 0.35), 'Vorschau stimmt etwa: ' + n);
{ // a wedge goes only for near goals: cut short where it may not go on
  const { g, me, foe } = make({}), W = g.W, go = () => { const r = g.thrustRoute(me, foe.id, 80 * W + 220, g.thrustWidth(2), 80 * W + 147); return [r.path.length, r.cut | 0]; }, c = go(), k = G.ANGRIFF.far; G.ANGRIFF.far = 1e9; const l = go(); G.ANGRIFF.far = k; ok(c[1] === 1 && !l[1] && c[0] < l[0] * 0.8, 'ein Keil geht höchstens ' + k + ' Felder (mal Massstab) tief: ' + c[0] + ' statt ' + l[0]);
}
{ // an exclave goes as a whole; an own one without a city is not weakened; nonsense orders
  const { g, me, foe } = make({ zellen: 1 }); for (let y = 40; y < 60; y++) for (let x = 100; x < 124; x++) g.conquer(foe, y * W + x);
  const p = g.pieceOf(me, foe.id, 50 * W + 98, 50 * W + 99); ok(p && p.whole && p.lane.size >= 480 && p.lane.size < 700, 'eine Exklave geht als Ganzes (' + (p && p.lane.size) + ' Felder)');
  me.troops = M; ok(g.exec(me.id, { k: 'strike', t: 50 * W + 110, w: 4, s: 50 * W + 98, e: 50 * W + 99, r: 0.3 }) === '', 'als Befehl'); for (let i = 0; i < 900 && me.out.length; i++) g.tick(); ok(g.owner[50 * W + 110] === me.id && !me.out.length, 'genommen, Truppen wieder daheim');
  for (const c of [{ s: -1, e: 5 }, { s: 1e12, e: 2 }, { s: 5, e: 5 }, {}]) ok(g.exec(me.id, { k: 'strike', t: 80 * W + 200, w: 4, r: 0.3, ...c }) !== '', 'Unsinn wird abgelehnt');
}
console.log(bad ? bad + ' nicht gut' : 'alles gut'); process.exitCode = bad ? 1 : 0;
