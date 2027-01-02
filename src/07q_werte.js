// «Rework», 2.1.2027 (Lenno: «in the research one must see exactly what it does: a radius, kilometres, values like those of the
// radar, something to compare: do I need the F-47 or is the F-22 enough, the costs too»): what a step of the research gives, in
// numbers and pictures beside the tree (src/07f_baum.js).
//   G.Werte.html(g, h, l, i)   step i (from 0) of line l: bars from what one has to what one gets, a small map with the reach before
//                              and after, for jets how they do against every other, for models all of them side by side
//   G.Werte.rows(g, h, l, k)   the numbers alone, as they are with k steps: [[name, value, format, less is better], …]
// The values come from the rules themselves, asked with a stand-in for the player who has exactly those steps: nothing is written
// down twice. Reads the game only.
(function (G) {
  'use strict';
  const V = G.Werte = {}, UT = G.UT;
  const num = function (v, d) { const k = Math.pow(10, d || 0); return (Math.round(v * k) / k).toLocaleString('de-CH'); };
  const FMT = {
    km: function (v, g) { const k = v / g.perKm(); return (k < 200 ? Math.round(k / 10) * 10 : Math.round(k / 50) * 50).toLocaleString('de-CH') + ' km'; },
    n: function (v) { return v >= 10000 ? G.fmtN(v) : num(v, v < 10 && v % 1 ? 1 : 0); }, pct: function (v) { return Math.round(100 * v) + ' %'; }, x: function (v) { return '× ' + num(v, 2); },
    gold: function (v) { return G.fmt(v); }, s: function (v) { return num(v, v < 10 ? 1 : 0) + ' s'; }, ten: function (v) { return v + '/10'; }, st: function (v) { return '−' + v; }, pt: function (v) { return v + (v === 1 ? ' Punkt' : ' Punkte'); }
  };
  const SHIP = { zerst: 0, schlacht: 1, uboot: 2, traeger: 3 }, AIR = { jaeger: UT.FIGHTER, bomber: UT.BOMBER, tarnb: UT.STEALTH };
  const NO = { tech: {} };
  // the player with exactly k steps of line l, everything else as it is
  const as = function (h, l, k) { const t = Object.assign({}, h.tech); l.steps.forEach(function (s, i) { const on = i < k ? 1 : 0; t[s.id] = on; for (const o of s.gives || []) t[o] = on; }); return Object.create(h, { tech: { value: t } }); };
  const thing = function (p, type, cls, lv, mk, at) { return { id: 0, type: type, cls: cls, level: lv, mk: mk || 1, owner: p, x: at ? at.x : 0, y: at ? at.y : 0, tile: at ? at.tile : 0, built: true, active: true, fit: '' }; };
  const spot = function (h, type, cls) { let b = null; for (const u of h.units) if (u.active && u.type === type && (u.cls | 0) === cls && (!b || u.level > b.level)) b = u; return b; };
  const home = function (h) { let b = null; for (const u of h.units) if (u.type === UT.CITY && (!b || u.level > b.level)) b = u; return b || h.units[0] || null; };
  const price = function (g, l, k) { const c = SHIP[l.id], ty = c >= 0 ? UT.WARSHIP : AIR[l.id]; return g.modelBase(ty, Math.max(0, c | 0)) * G.mkCost(k, ty, Math.max(0, c | 0), g.late()); };
  V.rows = function (g, h, l, k) {
    const p = as(h, l, k), id = l.id, W = G.WAFFEN, S = g.S * g.reach, r = [], add = function (n, v, f, less) { r.push([n, v, f || 'n', less ? 1 : 0]); }, c = SHIP[id];
    const ground = spot(h, UT.SAM, 0), sam = thing(p, UT.SAM, 0, ground ? ground.level : 5, 1, ground || home(h));
    if (k < 1 && !/^(flak|abm|agm|asm|deck|platz|awacs|ujagd|seel|aegis|torp|indu|stadt|handel|bahn|raff|huette|chip|angriff|aam|wehr|werft|repar|artil|stoff)$/.test(id)) return r;
    if (AIR[id]) {
      const ty = AIR[id], e = G.planeEye(ty, k) || [0, 0], f = thing(p, UT.SILO, 1, 5, 1, home(h));
      add('Radius', g.modelReach(f, ty, k), 'km'); if (ty === UT.BOMBER) add('Ziele pro Flug', g.goalMax(ty, k)); add('Stufen pro Treffer', g.bombLv(p, ty, k), 'st');
      add('Abgeschossen', g.hitOdds(thing({ tech: {}, type: h.type, units: [], allies: new Set() }, UT.SAM, 0, 8, 1, home(h)), ty, p, { mk: k }), 'pct', 1); add('Radar', e[0], 'ten'); add('Tarnung', e[1], 'ten'); if (ty === UT.FIGHTER) { add('Tempo', g.planeV(k) / g.planeV(1), 'pct'); add('Raketen treffen ab', g.aamR(p, k), 'km'); }
      add('Preis', price(g, l, k), 'gold', 1);
    } else if (c >= 0) {
      const u = thing(p, UT.WARSHIP, c, 1, k), K = G.SHIP_CLASS[c]; u.path = [0, 0, 0]; u.pi = 0;
      if (K.range) add(c === 2 ? 'Torpedo' : 'Geschütz', g.gunR(u), 'km'); add('Sicht', g.shipEye(u), 'km'); if (c === 2) add('Hörbar ab', g.heardR(u), 'km', 1);
      if (K.dmg) add('Schaden', K.dmg * g.mkMul(u, 'dmg')); if (c < 2 && g.lineLv(p, 'seel')) add('Stufen an der Küste', g.bombLv(p, 0, k, c), 'st'); if (c < 2 && g.lineLv(p, 'seel')) add('Ein Schuss aufs Land', g.landCost({ mk: k }), 'gold', 1); if (c === 3) add('Flugzeuge', g.airSlots(u)); add('Leben', g.shipFull(u)); add('Tempo', g.shipSpeed(u) / g.shipSpeed(thing(p, UT.WARSHIP, 0, 1, 1)), 'pct'); add('Preis', price(g, l, k), 'gold', 1);
    } else if (id === 'cruise') { add('Reichweite', g.weaponReach(UT.CRUISE, p), 'km'); add('Stufen pro Treffer', g.bombLv(p, UT.CRUISE), 'st'); add('Eine Salve', g.ecoCost(p, UT.CRUISE), 'gold', 1); add('Abgefangen', g.hitOdds(thing({ tech: {}, type: h.type, units: [], allies: new Set() }, UT.SAM, 0, 8, 1, home(h)), UT.CRUISE, p), 'pct', 1); }
    else if (id === 'srbm') { const F = G.BOMBEN.front; add('Reichweite', g.weaponReach(UT.SRBM, p), 'km'); add('Umkreis', g.frontR(p), 'km'); add('Trifft höchstens', F.cap[k - 1], 'pct'); }
    else if (id === 'atom') { const ty = k > 2 ? UT.HYDRO : UT.ATOM, b = G.blastR(g.R, ty); add('Alles weg im Umkreis', b[0], 'km'); add('Schaden bis', b[1], 'km'); }
    else if (id === 'flak') { add('Umkreis', g.samRange(sam), 'km'); add('Trifft Bomber', g.hitOdds(sam, UT.BOMBER, null, { mk: 1 }), 'pct'); add('Trifft Marschflugkörper', g.hitOdds(sam, UT.CRUISE, null), 'pct'); add('Magazin', g.magMax(sam)); add('Lädt eine in', g.magEvery(sam) / 10, 's', 1); }
    else if (id === 'kanone') { const u = thing(p, UT.SAM, 3, 5, 1, home(h)); add('Umkreis', g.samRange(u), 'km'); add('Trifft Marschflugkörper', g.hitOdds(u, UT.CRUISE, null), 'pct'); add('Trifft Jets und A-10', g.hitOdds(u, UT.CAS, null), 'pct'); add('Ein Schuss', k > 3 ? 0 : W.gun.shot, 'gold', 1); }
    else if (id === 'abm') { const o = spot(h, UT.SAM, 1), u = thing(p, UT.SAM, 1, o ? o.level : 5, 1, o || home(h)); add('Umkreis', g.samRange(u), 'km'); add('Trifft Atombombe', g.hitOdds(u, UT.ATOM, null), 'pct'); add('Trifft Wasserstoffbombe', k > 1 ? g.hitOdds(u, UT.HYDRO, null) : 0, 'pct'); add('Magazin', g.magMax(u)); }
    else if (id === 'radar') { const o = spot(h, UT.SAM, 2); add('Sicht', g.radarRange(thing(p, UT.SAM, 2, o ? o.level : 5, 1, o || home(h))), 'km'); add('Flugabwehr reicht', W.radar.lead, 'x'); add('Nimmt Tarnflugzeugen', k, 'pt'); }
    else if (id === 'agm') { add('Schiesst aus', k ? W.agmR[k] * S : 0, 'km'); add('Stufen pro Treffer', k ? g.bombLv(p, UT.FIGHTER, g.bestMk(h, UT.FIGHTER)) : 0, 'st'); add('Ein Schuss', W.agmShot[k], 'gold', 1); }
    else if (id === 'asm') { add('Schiesst aus', g.asmR(p) * S, 'km'); add('Schaden an Schiffen', W.asm * W.asmK[k]); }
    else if (id === 'erdk') { add('Umkreis', g.casR(p), 'km'); add('Radius', g.modelReach(thing(p, UT.SILO, 1, 5, 1), UT.CAS, 1), 'km'); add('Über der Front', W.cas.stay / 10, 's'); }
    else if (id === 'platz') { const b = g.bestMk(h, UT.FIGHTER), f = thing(p, UT.SILO, 1, 5, 1, home(h)); add(G.modelName('jaeger', b).split(' ')[0] + ' fliegt', g.modelReach(f, UT.FIGHTER, b), 'km'); add('B-52 fliegt', g.modelReach(f, UT.BOMBER, 2), 'km'); }
    else if (id === 'awacs') { const b = g.bestMk(h, UT.FIGHTER), e = Math.min(10, G.planeEye(UT.FIGHTER, b)[0] + W.awacs * k); add('Radar der Jets', e, 'ten'); add('Patrouille sieht', W.eyeR * e * S, 'km'); }
    else if (id === 'aegis') { if (k) { const u = thing(p, UT.WARSHIP, 0, 1, g.bestMk(h, UT.WARSHIP, 0)), F = k > 1 ? W.flak.aegis : W.flak.luft; u.fit = 'luft'; add('Umkreis', g.flakOf(u), 'km'); add('Trifft', F[1], 'pct'); } else { add('Umkreis', g.flakOf(thing(p, UT.WARSHIP, 0, 1, 1)), 'km'); add('Trifft', W.self, 'pct'); } }
    else if (id === 'ujagd') { const u = thing(p, UT.WARSHIP, 2, 1, 2); u.path = [0, 0, 0]; u.pi = 0; add('Hört ein U-Boot', g.heardR(u, k ? G.FLOTTE.ear.hunt : G.FLOTTE.ear.sonar), 'km'); add('Schaden an U-Booten', k ? 2 : 1, 'x'); }
    else if (id === 'seel') { const u = thing(p, UT.WARSHIP, 0, 1, g.bestMk(h, UT.WARSHIP, 0)); add('Reichweite', k ? g.landR(u) : 0, 'km'); add('Zerstörer', k ? g.bombLv(p, 0, g.bestMk(h, UT.WARSHIP, 0), 0) : 0, 'st'); add('Schlachtschiff', k ? g.bombLv(p, 0, g.bestMk(h, UT.WARSHIP, 1), 1) : 0, 'st'); }
    else if (id === 'deck') add('Flugzeuge pro Träger', g.airSlots(thing(p, UT.WARSHIP, 3, 1, Math.max(1, g.bestMk(h, UT.WARSHIP, 3)))));
    else if (id === 'aam') add('Jäger treffen aus', g.aamR(p, g.bestMk(h, UT.FIGHTER)), 'km');
    else if (id === 'werft') { add('Kriegsschiffe kosten', k ? 0.85 : 1, 'pct', 1); add('Truppen pro Boot', k > 1 ? 1.25 : 1, 'x'); add('Umrüsten kostet', k > 2 ? 0.5 : 1, 'pct', 1); }
    else if (id === 'repar') { add('Städte reparieren', k ? 0.5 : 1, 'pct', 1); add('Gleise wieder nach', k > 1 ? 1 / 3 : 1, 'pct', 1); }
    else if (id === 'artil') { add('Verluste vor deinen Gräben', k ? 1.15 : 1, 'pct'); add('Feindliche Gräben halten', k > 2 ? 0.5 : k > 1 ? 0.75 : 1, 'pct', 1); }
    else if (id === 'ubk') { if (k) add('U-Boot schiesst', g.weaponReach(UT.CRUISE, p), 'km'); }
    else if (id === 'stoff') { add('Lager', g.storeOfGood(p, 'oel')); add('Schiffe brauchen Öl', k > 2 ? 0.75 : 1, 'pct', 1); add('Fabriken brauchen Material', k > 3 ? 0.75 : 1, 'pct', 1); }
    else if (id === 'torp') add('Torpedo', k ? 1.3 : 1, 'x');
    else if (id === 'schutz') add('Bomben schaden Städten', g.shelterF(p), 'pct', 1);
    else if (id === 'angriff') add('Eigene Verluste', g.strike(p, NO), 'pct', 1);
    else if (id === 'wehr') add('Verluste der Angreifer', g.strike(NO, p), 'pct');
    else if (id === 'indu') add('Ertrag der Fabriken', g.fabMul(p), 'x'); else if (id === 'stadt') add('Steuern der Städte', g.ecoMul(p), 'x'); else if (id === 'handel') add('Ertrag der Häfen', g.seaMul(p), 'x'); else if (id === 'bahn') add('Ertrag der Züge', g.railMul(p), 'x');
    else if (id === 'raff' || id === 'huette' || id === 'chip') add(id === 'raff' ? 'Öl' : id === 'huette' ? 'Stahl' : 'Chips', g.goodMul(p, id === 'raff' ? 'oel' : id === 'huette' ? 'stahl' : 'elek'), 'x');
    return r;
  };
  // where the small map lies, and whether its circle is for others (1) or protects (0)
  const MAP = { jaeger: [3, 1, 1], bomber: [3, 1, 1], tarnb: [3, 1, 1], platz: [3, 1, 1], erdk: [3, 1, 1, 'Radius'], cruise: [3, 0, 1], srbm: [3, 0, 1], flak: [5, 0, 0], kanone: [5, 3, 0], abm: [5, 1, 0], radar: [5, 2, 0], atom: [0, 0, 1] };
  function map(g, h, l, A, B) {
    const m = MAP[l.id]; if (!m) return ''; const key = m[3] || B[0][0], b = B.find(function (r) { return r[0] === key; }), a = A.find(function (r) { return r[0] === key; }); if (!b || b[2] !== 'km' || !(b[1] > 0)) return '';
    const ty = m[0] === 3 ? UT.SILO : m[0] === 5 ? UT.SAM : -1, u = (ty >= 0 && spot(h, ty, m[1])) || home(h); if (!u) return '';
    return '<div class="wtMap">' + G.Vorher.picture(g, h, u, [[a ? a[1] : 0, b[1], m[2]]]) + '<small>' + (u.type === ty ? 'von hier aus' : 'ab deiner Hauptstadt') + '</small></div>';
  }
  const pic = function (id, mk, h, w) { return G.Rework.pic ? G.Rework.pic(id, mk, h, w) : ''; };
  // jet k against every model, both with the same research: the picture of each, how often it wins under it
  function duels(g, h, k) {
    const me = { mk: k, owner: h, type: UT.FIGHTER, active: true }; let s = '<div class="wtDu"><b>Luftkampf, so oft gewinnt er</b><div>';
    for (let m = 1; m <= 5; m++) { const foe = { mk: m, owner: h, type: UT.FIGHTER, active: true }, a = g.fightOdds(me, foe), v = (a + 1 - g.fightOdds(foe, me)) / 2, c = v > 0.6 ? '#7ee787' : v < 0.4 ? '#ff8a80' : '#ffd257', n = G.modelName('jaeger', m).split(' ')[0]; s += '<span title="' + n + '">' + pic('jaeger', m, null, 38) + '<u><i style="width:' + Math.round(100 * v) + '%;background:' + c + '"></i></u><em style="color:' + c + '">' + Math.round(100 * v) + ' %</em><small>' + n + '</small></span>'; }
    return s + '</div></div>';
  }
  // every model beside the others
  function table(g, h, l, i, own) {
    const all = l.steps.map(function (s, k) { return V.rows(g, h, l, k + 1); }), names = all[0].map(function (r) { return r[0]; }); let s = '<div class="wtAll"><table><tr><th></th>';
    l.steps.forEach(function (t, k) { s += '<th class="' + (k === i ? 'wtMe ' : '') + (k + 1 === own ? 'wtOwn' : '') + '"><button type="button" data-act="bm:s:' + t.id + '" title="' + G.ui.esc(t.name) + '">' + pic(l.id, k + 1, h, 36) + '<span>' + G.ui.esc(AIR[l.id] ? t.name.split(' ')[0] : t.name) + '</span></button></th>'; }); s += '</tr>';
    names.forEach(function (n, j) {
      const v = all.map(function (r) { return r[j][1]; }), less = all[0][j][3], best = less ? Math.min.apply(null, v) : Math.max.apply(null, v), same = v.every(function (x) { return x === v[0]; }), f = all[0][j][2];
      s += '<tr><td>' + n + '</td>' + v.map(function (x, k) { return '<td class="' + (k === i ? 'wtMe' : '') + (!same && x === best ? ' wtTop' : '') + '">' + FMT[f](x, g).replace(/ (km|%)$/, '').replace(/\/10$/, '') + '</td>'; }).join('') + '</tr>';
    });
    return s + '</table></div>';
  }
  V.html = function (g, h, l, i) {
    const model = G.isModel(l.id), own = g.lineLv(h, l.id), k = i + 1, from = k > own ? model ? own : Math.min(own, k - 1) : k - 1, B = V.rows(g, h, l, k); if (!B.length) return ''; css(); G.Vorher.css();
    const A = V.rows(g, h, l, from), most = {}; for (let q = 1; q <= l.steps.length; q++) for (const r of V.rows(g, h, l, q)) most[r[0]] = Math.max(most[r[0]] || 0, r[1]);
    let s = '<div class="wt">' + (A.length && model ? '<div class="wtVs"><i></i>' + G.ui.esc(l.steps[from - 1].name) + '<i class="n"></i>' + G.ui.esc(l.steps[i].name) + '</div>' : '') + '<div class="vvNum">';
    for (const r of B) {
      const a = A.find(function (q) { return q[0] === r[0]; }), x = a ? a[1] : 0, y = r[1], m = Math.max(most[r[0]] || 0, x, y) || 1, tb = FMT[r[2]](y, g), ta = a ? FMT[r[2]](x, g) : '', lo = Math.min(x, y) / m, d = Math.abs(y - x) / m, bad = a && (r[3] ? y > x : y < x);
      s += '<div><span>' + r[0] + '</span><b>' + (a && ta !== tb ? ta + ' <i' + (bad ? ' class="bad"' : '') + '>→ ' + tb + '</i>' : tb) + '</b><u><i style="width:' + (100 * lo).toFixed(1) + '%"></i><em' + (bad ? ' class="bad"' : '') + ' style="width:' + (100 * d).toFixed(1) + '%"></em></u></div>';
    }
    return s + '</div>' + (l.id === 'jaeger' ? duels(g, h, k) : '') + (model ? table(g, h, l, i, own) : '') + map(g, h, l, A, B) + '</div>';
  };
  function css() {
    if (document.getElementById('wtCss')) return; const e = document.createElement('style'); e.id = 'wtCss';
    e.textContent = '.wt{display:grid;gap:12px;margin:2px 0}.wt .vvNum{gap:6px}.wt .bad,.wt .vvNum b i.bad{color:#ff9a8f}.wt .vvNum u em.bad{background:#ff8a80}.wtVs{display:flex;align-items:center;gap:6px;font:600 13px var(--display);color:var(--muted)}.wtVs i{width:10px;height:10px;background:rgba(200,214,232,.62)}.wtVs i.n{background:#ffd257;margin-left:8px}' +
      '.wtMap{width:min(100%,250px)}.wtMap .vvMap{width:100%;height:auto;aspect-ratio:1}.wtMap small{display:block;margin-top:3px}.wtDu>b{font:600 14px var(--display)}.wtDu>div{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:5px}.wtDu span{display:grid;justify-items:center;gap:2px;padding:4px 2px;background:rgba(255,255,255,.05)}.wtDu u{width:100%;height:5px;background:rgba(255,255,255,.12)}.wtDu u i{display:block;height:100%}.wtDu em{font:700 14px var(--display)}.wtDu small{font-size:12px!important}.wtDu .mpic,.wtAll .mpic{image-rendering:pixelated}' +
      '.wtAll{overflow-x:auto}.wtAll table{width:100%;border-collapse:collapse;font:600 12.5px/1.15 var(--display);font-variant-numeric:tabular-nums}.wtAll td,.wtAll th{padding:4px 3px;text-align:center;border-top:1px solid rgba(190,215,240,.12)}.wtAll th{border:0;padding:2px 1px}.wtAll td:first-child{text-align:left;color:var(--muted);font-weight:500}.wtAll th button{display:grid;justify-items:center;gap:1px;width:100%;padding:3px 0;border:0;border-bottom:3px solid transparent;background:none;color:var(--ink);font:600 11.5px var(--display);cursor:pointer}.wtAll th.wtOwn button{border-color:rgba(200,214,232,.7)}.wtAll .wtMe{background:rgba(255,210,87,.16)}.wtAll .wtTop{color:#7ee787}';
    document.head.appendChild(e);
  }
})(globalThis.G = globalThis.G || {});
