// Robustness: a whole game in every mode, with random orders (now and then with nonsense in them:
// NaN, strings, negative numbers, objects) and every question the interface asks all the time
// (actionsAt, buildCheck, cost, the thrust preview ...). Nothing may throw, no stock may turn into
// NaN or below nought, every realm's tile count must match the map. (01.12.2026: the preview of a
// thrust broke off in «Langes Spiel» for two days, `mag0 is not defined`; this test finds that at once.)
//   node test/fuzz.js                         all modes, 1500 ticks each
//   node test/fuzz.js lang 6000 11            one mode (klassisch, grenzen, lang), ticks, seed
const path = require('path');
const src = path.join(__dirname, '..', 'src');
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03b_posture.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT;
const ALL = ['klassisch', 'grenzen', 'lang', 'rework', 'welt'];   // klassisch fights as «Grenzland» (the default)
const which = process.argv[2] && process.argv[2] !== 'alle' ? [process.argv[2]] : ALL;
const TICKS = +(process.argv[3] || 1500), SEED = +(process.argv[4] || 7);
if (which.some((m) => ALL.indexOf(m) < 0)) { console.log('Modus unbekannt: ' + which.join(', ') + ' (' + ALL.join(', ') + ')'); process.exit(2); }

function run(mode) {
  const ECO = mode === 'welt', RE = mode === 'rework' || ECO, LANG = mode === 'lang' || RE, KAMPF = mode === 'grenzen' ? mode : undefined;
  const map = G.buildMap(480, 300, G.randomClassMap(480, 300, SEED), SEED, { id: 'zufall', name: 'Test', nations: [] });
  const g = new G.Game(map, { seed: SEED, bots: 40, difficulty: 1, me: 0, lang: LANG, rework: RE, eco: ECO, pixel: RE, kampf: KAMPF, pfeile: true, punkt: true });
  g.setup([{ name: 'A' }, { name: 'B' }]);
  // in the mode both people have everything researched, so every weapon and building is tried
  if (LANG) for (const p of g.players) if (p && p.type === G.PT.HUMAN) { p.tech = {}; for (const t of G.TECH) p.tech[t.id] = 1; if (g.eco) G.allLines(p.tech); }
  let r = SEED * 7919 + 1;
  const rnd = (n) => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return r % n; };
  const errs = new Map(), bad = [];
  const guard = (what, fn) => {
    try { return fn(); } catch (e) {
      const k = what + ': ' + e.message;
      if (!errs.has(k)) errs.set(k, { n: 0, tick: g.ticks, at: (e.stack || '').split('\n')[1] || '' });
      errs.get(k).n++;
    }
  };
  let n = 0;
  for (let t = 0; t < map.N && n < 2; t += 53) if (g.canSpawnAt(t) && !map.shore[t]) { g.exec(++n, { k: 'spawn', t: t }); t += 20000; }
  const junk = [NaN, -1, 1e12, 'x', null, undefined, {}, [], 0.5, Infinity];
  const J = () => junk[rnd(junk.length)];
  const kinds = ['strike', 'feed', 'ship', 'dock', 'folge', 'build', 'salvo', 'peace', 'spy', 'host', 'uni', 'fund', 'research', 'resstop', 'queue', 'unqueue', 'techoffer', 'techtake',
    'evac', 'shelter', 'up', 'mesh', 'even', 'ret', 'bret', 'ally', 'ans', 'renew', 'break', 'don', 'emb', 'nonsense'];
  if (ECO) for (const k of ['tank', 'pbuy', 'pmove', 'deal', 'dealans', 'dealend', 'refit', 'prod', 'pbuy', 'deal', 'refit', 'prod', 'mkt', 'op', 'op']) kinds.push(k);
  const types = Object.keys(UT).map((k) => UT[k]);
  let orders = 0, asked = 0;
  for (let i = 0; i < TICKS; i++) {
    guard('tick', () => g.tick());
    g.dirtyN = 0; g.dirtyFlag.fill(0); g.events.length = 0;
    const id = 1 + rnd(2), h = g.players[id];
    if (!h.alive) { if (!g.players[3 - id].alive) break; continue; }
    if (i % 5 === 0) { h.troops += 20000; if (i > 300) h.gold += 300000; }
    const border = Array.from(h.border), W = map.W;
    if (!border.length) continue;
    const t0 = border[rnd(border.length)], t = [t0 - 1, t0 + 1, t0 - W, t0 + W][rnd(4)], far = rnd(map.N);
    // the questions of the interface
    asked++;
    guard('actionsAt', () => g.actionsAt(h, rnd(2) ? t : far));
    guard('buildCheck', () => g.buildCheck(h, types[rnd(types.length)], rnd(2) ? t0 : far, rnd(6), !!rnd(2), rnd(3)));
    guard('cost', () => g.cost(h, types[rnd(types.length)], rnd(6)));
    guard('structNear', () => g.structNear(t0, 4));
    if (g.readySilo) guard('readySilo', () => g.readySilo(h, far));
    if (i % 3 === 0) guard('Vorschau eines Stosses', () => {
      const o = g.owner[t];
      if (!o || o === h.id) return;
      let goal = t;
      for (let k = 0; k < 40; k++) { const q = t + (rnd(41) - 20) * W + rnd(41) - 20; if (q >= 0 && q < map.N && map.land[q] && g.owner[q] === o) { goal = q; break; } }
      const route = g.thrustRoute(h, o, goal, g.thrustWidth(1 + rnd(2)));
      if (!route) return;
      const e = g.thrustEstimate(h, route, h.troops * 0.5);
      if (!(e.reach >= 0) || !isFinite(e.left)) bad.push('Vorschau ohne Zahl bei Tick ' + g.ticks + ': ' + JSON.stringify(e));
    });
    // orders, a quarter of them with nonsense in every field
    if (i % 4 === 0) {
      const k = kinds[rnd(kinds.length)], wild = rnd(4) === 0;
      const c = {
        k: k, t: wild ? J() : (rnd(3) ? t : far), r: wild ? J() : rnd(100) / 100, w: wild ? J() : rnd(4), s: wild ? J() : rnd(5) - 1,
        p: wild ? J() : 1 + rnd(g.players.length - 1), u: wild ? J() : types[rnd(types.length)], cls: wild ? J() : rnd(6),
        a: wild ? J() : (h.out[0] && h.out[0].id), id: wild ? J() : (LANG ? G.TECH[rnd(G.TECH.length)].id : rnd(5)),
        v: wild ? J() : rnd(6), on: rnd(2), y: rnd(2), g: rnd(2) ? 'gold' : 'troops', n: wild ? J() : 1 + rnd(3), price: wild ? J() : rnd(100000),
        list: wild ? J() : [{ u: types[rnd(types.length)], t: far, s: 0 }], c: wild ? J() : [rnd(50)], fresh: rnd(2)
      };
      if (ECO && !wild) {   // the orders of src/04d_welt.js
        const F = h.units.filter((u) => G.isField(u)), q = g.players[c.p], X = q ? q.units.filter((u) => G.isField(u)) : [];
        if (k === 'pbuy' || k === 'pmove') { c.u = 23 + rnd(4); if (F.length) c.s = F[rnd(F.length)].id; c.to = X.length ? X[0].id : 0; if (rnd(2)) delete c.p; }
        if (k === 'mkt') { c.g = ['oel', 'stahl', 'elek', 'auto', 'lux'][rnd(5)]; c.r = [0.1, 0.5, -0.5, 1, 0, 9][rnd(6)]; }
        if (k === 'deal') { c.g = ['oel', 'stahl', 'elek'][rnd(3)]; c.sell = rnd(2); }
        if (k === 'refit' || k === 'prod') { const own = g.players[c.p0 || 1].units; const u = own.length ? own[rnd(own.length)] : null; c.s = u ? u.id : 0; c.u = [0, 23, 24, 26, 'tank'][rnd(5)]; c.g = ['raw'].concat(G.PRODS)[rnd(1 + G.PRODS.length)]; if (!rnd(3)) c.o = ['', 'band', 'spar', 'x'][rnd(4)]; }
        if (k === 'dealend' && g.deals.length) c.id = g.deals[rnd(g.deals.length)].id;
      }
      if (k === 'op') {   // the plan of src/04v_plan.js, with nonsense inside
        const S = h.units.filter((u) => u.type === UT.SILO || u.type === UT.WARSHIP), tile = () => rnd(9) ? (rnd(2) ? t : far) : J(), step = () => rnd(9) ? {
          s: Array.from({ length: rnd(4) }, () => rnd(9) ? { u: rnd(2) ? types[rnd(types.length)] : 17 + rnd(13), t: tile(), s: S.length ? S[rnd(S.length)].id : 0, m: rnd(7), l: rnd(3) ? undefined : [tile(), tile()], po: rnd(2) } : J()),
          o: Array.from({ length: rnd(4) }, () => rnd(9) ? { t: tile(), w: rnd(6), s: rnd(2) ? t0 : J(), e: rnd(2) ? t0 : J(), sea: rnd(2) } : J()) } : J();
        c.a = step(); c.b = step();
      }
      if (k === 'folge' && !wild) { const S = h.units.filter((u) => u.type === UT.WARSHIP); if (S.length) { c.s = S[rnd(S.length)].id; c.l = S.filter(() => rnd(2)).map((u) => u.id); } }
      if (k === 'build' && !wild && rnd(2)) { c.u = [UT.CITY, UT.SILO, UT.SAM, UT.FACTORY, UT.DEFENSE, UT.PORT][rnd(6)]; c.t = t0; }
      orders++;
      const why = guard('Befehl ' + k + (wild ? ' (Unsinn)' : ''), () => g.exec(id, c));
      if (why !== undefined && typeof why !== 'string') bad.push('Befehl ' + k + ' antwortet ' + typeof why + ' statt Text');
    }
    if (i % 50 === 0) {
      for (const p of g.players) if (p && p.alive && (!Number.isFinite(p.troops) || !Number.isFinite(p.gold) || p.troops < 0 || p.gold < -1e-6)) bad.push('Tick ' + g.ticks + ' ' + p.name + ': Truppen ' + p.troops + ', Gold ' + p.gold);
      for (const u of g.units) if (u.active && (!Number.isFinite(u.x) || !Number.isFinite(u.y))) bad.push('Tick ' + g.ticks + ': Einheit ' + u.type + ' ohne Ort');
    }
    if (i % 500 === 499 || i === TICKS - 1) {
      const cnt = new Int32Array(g.players.length);
      for (let x = 0; x < map.N; x++) cnt[g.owner[x]]++;
      for (const p of g.players) if (p && cnt[p.id] !== p.tiles) bad.push('Tick ' + g.ticks + ' ' + p.name + ': ' + p.tiles + ' Felder gezählt, ' + cnt[p.id] + ' auf der Karte');
    }
  }
  const fail = errs.size + bad.length;
  console.log((fail ? 'FAIL ' : 'ok   ') + mode.padEnd(10) + ' Ticks ' + g.ticks + ', Befehle ' + orders + ', Fragen ' + asked + ', Einheiten ' + g.units.filter((u) => u.active).length +
    (fail ? ', ' + errs.size + ' Ausnahmen, ' + bad.length + ' kaputte Werte' : ''));
  for (const [k, v] of errs) console.log('       ' + v.n + 'x ab Tick ' + v.tick + '  ' + k + '  ' + v.at.trim());
  for (const b of bad.slice(0, 8)) console.log('       ' + b);
  return fail;
}

let failed = 0;
for (const m of which) if (run(m)) failed++;
if (failed) { console.log(failed + ' Modus' + (failed === 1 ? '' : 'e') + ' mit Fehlern'); process.exit(1); }
console.log('alles robust');
