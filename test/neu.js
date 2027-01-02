// «Änderungen» (src/03e_neu.js, doku/neuheiten.md). For every scene: the map builds, every realm
// starts with land, two copies stay identical, the scene never ends, and what it is meant to show
// really happens within the first minute (a ship sails, a boat goes out, trade runs ...).
//   node test/neu.js [nummer]
const path = require('path');
const src = path.join(__dirname, '..', 'src');
// 03c_res.js and 03f_markt.js: the scenes of the mode «Markt» (version «Rohstoffe»)
for (const f of ['00_util.js', '01_map.js', '02_path.js', '03_game.js', '03c_res.js', '03f_markt.js', '03b_posture.js', '03d_level.js', '03e_neu.js', '04_units.js', '04b_rail.js', '04c_lang.js', '04d_welt.js', '04e_stufen.js', '04f_waffen.js', '04g_front.js', '04h_handel.js', '04j_abwehr.js', '04k_vorrat.js', '04u_liefern.js', '04l_angriff.js', '04m_luft.js', '04n_bomben.js', '04o_flotte.js', '04p_wege.js', '04q_oel.js', '04r_pacht.js', '04s_weite.js', '04t_bomber.js', '04v_plan.js', '04w_warum.js', '04x_enge.js', '04y_bitte.js', '04z_chipwerk.js', '04za_abfang.js', '05_ai.js', '05c_weltai.js', '05d_planai.js']) require(path.join(src, f));
const G = globalThis.G, UT = G.UT;
const count = (g, type, p) => g.units.filter((u) => u.active && u.type === type && (!p || u.owner === p)).length;
// what has to be seen in each scene, asked every second; seen once is enough
const SEEN = {
  407: (g) => G.goldU === 1e5 && g.human.units.some((u) => u.type === UT.WARSHIP) && g.human.income * 60 > 2e7,
  406: (g) => { const [a, b] = g.lv.foes, h = g.human, r = h.units.find((u) => u.type === UT.SAM && u.cls === 2), R = r && g.radarRange(r), far = (p) => p.units.filter((u) => u.type === UT.SAM || u.type === UT.SILO).map((u) => Math.hypot(u.x - r.x, u.y - r.y)); return !!r && g.spying(h, a) && g.spyWhy(h, a) !== '' && far(a).every((d) => d > R) && far(b).every((d) => d < R); },   // (what the page hides: src/06_view.js)
  405: (g, s) => { const n = g.nukes.find((u) => u.duel === 1 && u.firstT); if (n && g.firstShot(n, n.target) > 0.2 && n.mk === 4) s.a = 1; return !!s.a; },
  404: (g, s) => { for (const u of g.nukes) { if (u.duel && u.target && !u.leg) s.c = 1; if (u.owner === g.lv.foes[0] && (u.dogE || u.doomT)) s[u.leg === 1 || s.h === u.id ? 'b' : 'a'] = 1; if (u.owner === g.lv.foes[0] && u.leg === 1) s.h = u.id; } return !!(s.a && s.b && s.c); },
  403: (g) => g.topList().length === 1 && g.topList()[0].p === g.human && g.human.tc > 2 && (g.human.bitAsk || []).some((e) => e.g === 'chip'),
  402: (g) => { const b = g.human.bit || [], f = g.lv.foes; return b.some((e) => e.ans === 1 && e.q === f[1].id) && b.some((e) => e.ans === 2 && e.q === f[2].id && e.why) && g.atWar(f[1], f[0]); },
  401: (g, s) => { const e = g.eng && g.eng[0]; if (e && e.o === g.human.id && e.by[g.lv.foes[0].id] > 0) s.a = 1; if (e && e.took) s.b = 1; return !!(s.a && s.b); },
  400: (g) => { const y = g.human.wy || {}, k = 'cut:' + g.lv.foes[0].id; return !!y[k] && y[k][0] > 1e5; },
  399: (g) => g.units.filter((u) => u.type === G.UT.WARSHIP && u.active).length === 3 && new Set(g.units.filter((u) => u.type <= G.UT.CLOAK).map((u) => u.type)).size >= 5,
  397: (g, s) => { for (const f of g.fx) if (f.k === 'burst' && /^sm/.test(f.w || '') && f.hit && f.d > 9) s.a = 1; return !!s.a; },
  398: (g, a) => { const c = g.lv.foes[0].units.filter((u) => u.type === UT.CITY).sort((x, y) => x.x - y.x); if (c.length < 2) return false; a.lo = (a.lo || [40, 40]).map((v, i) => Math.min(v, c[i].level)); return a.lo[0] < 40 && a.lo[1] < a.lo[0]; },   // the newer one takes more off its town
  396: (g) => g.deals.length === 2 && g.deals.every((d) => d.rate > 0) && g.dealGold(g.deals.find((d) => d.a === g.human.id), g.human) > 0 && g.units.some((u) => u.type === UT.TRADE && u.load > 0),   // (the page: test/handel_ui.js)
  395: (g, a) => { const n = (p) => p.units.filter((u) => u.type === UT.WARSHIP).length; if (n(g.human) && !n(g.lv.foes[0])) a.won = 1; if (!n(g.human) && n(g.lv.foes[0])) a.lost = 1; return a.won && !a.lost; },   // for the same gold the newer ships win
  394: (g) => { const h = g.human; return h.units.some((u) => u.type === UT.FACTORY && u.make > 0) && h.finM && h.finM.city > 0; },   // (the page itself: test/info.js)
  393: (g, s) => { const c = (x) => g.units.find((u) => u.active && u.type === UT.CITY && u.x === x), a = c(120), b = c(180); if (a) s.a = 1; if (b && b.level === 12) s.b = 1; return !!s.a && !a && !!s.b; },
  392: (g, s) => { const a = g.units.filter((u) => u.type === UT.SAM && u.cls !== 2).sort((x, y) => x.x - y.x); if (a[1] && a[1].mag !== undefined) s.b = 1; if (a[0] && a[0].mag !== undefined) s.a = 1; return !!s.a && !!s.b && g.magMax(a[1]) < g.magMax(a[0]) / 3 && g.samRange(a[1]) < g.samRange(a[0]); },   // (both fire, the small one has far less)
  391: (g, s) => { for (const u of g.units) if (u.type === UT.SAMM) s.sam = 1; else if (u.type === UT.SHELL && u.missile) s.ship = 1; return !!s.sam && !!s.ship; },   // (the smoke itself: pictures; here only that both kinds fly)
  390: (g) => { const l = G.LINE.jaeger, a = g.modelBase(UT.FIGHTER, 0) * G.mkCost(4, UT.FIGHTER, 0, g.late()), b = g.modelBase(UT.FIGHTER, 0) * G.mkCost(5, UT.FIGHTER, 0, g.late()); return l.steps.length === 5 && b > a && !/fliegt weiter/i.test(l.steps.map((s) => s.what).join()); },   // (the page itself: test/forschung.js)
  389: (g, s) => { const at = g.human.out.find((a) => a.active); if (at && at.sf > 0.6) s.a = 1; if (s.a && at && at.sf < 0.4) s.b = 1; if (g.rails.some((e) => e.cutUntil > g.ticks)) s.c = 1; return !!(s.a && s.b && s.c) && g.human.units.filter((u) => u.type === UT.CITY).length === 3; },   // fed by the tracks, less after the bombs
  388: (g, s) => { const u = g.nukes.find((n) => n.dogE > g.ticks && n.dogW === 1); if (u) s[u.mk === 5 ? 'a' : 'b'] = 1; return !!s.a; },
  387: (g, s) => { for (const x of g.fx) if (x.k === 'burst' && !x.w && !x.beam && g.units.some((u) => u.id === x.u && u.type === UT.WARSHIP)) s[x.hit ? 'h' : 'm'] = 1; return !!(s.h && s.m); },
  386: (g, s) => { const c = g.human.units.find((u) => u.type === UT.WARSHIP && u.cls === 3); if (c && c.air && c.air[UT.FIGHTER] >= 2) s.a = 1; else if (s.a) s.b = 1; return !!s.b; },
  385: (g, s) => { const f = g.lv.foes[0].units, k = f.find((u) => u.type === UT.FACTORY), c = f.find((u) => u.type === UT.CITY), p = f.find((u) => u.type === UT.PORT); if (k && k.level < 20 && k.built && !k.repLv) s.a = 1; if (c && c.repLv) s.b = 1; if (!p) s.c = 1; if (f.some((u) => u.type <= UT.CLOAK && !u.built)) s.bad = 1; return !!(s.a && s.b && s.c) && !s.bad; },
  384: (g) => g.fx.some((f) => f.k === 'shipboom') && g.fx.some((f) => f.k === 'boom' && f.w === 1),   // sunk by the first missile, and the second one comes down all the same
  383: (g, s) => { for (const u of g.nukes) if (u.type === UT.CAS && u.loit > 0) s[u.owner === g.human ? 'a' : 'b'] = 1; if (g.human.units.some((u) => u.type === UT.WARSHIP && u.target)) s.c = 1; return !!(s.a && s.b && s.c); },
  382: (g, s) => { const h = g.human; if (g.offQ && g.offQ.some((o) => o.op)) s.wait = 1; if (s.wait && h.out.some((a) => a.goal >= 0)) s.go = 1; return !!s.go; },
  381: (g, s) => { if (g.units.some((u) => u.ord && u.good === 'oel' && u.tid === g.human.id)) s.sail = 1; return !!s.sail && !!g.human.autoB; },
  380: (g) => { const c = g.buildCheck(g.human, UT.BOMBER, 80 * g.W + 260, 0); return !c.ok && !c.silo; },
  379: (g) => { const p = g.human; return g.units.some((u) => u.ord && u.load > 0) || (!!p.st && p.st.oel > 5e6) || !!(p.ord && p.ord.length); },
  378: (g) => { const p = g.human, f = g.lv.foes; return p.allies.has(f[0].id) && g.atWar(p, f[2]) && g.deals.some((d) => d.b === p.id && d.good === 'stahl' && d.way); },
  377: (g, s) => { const u = g.human.units.find((e) => e.type === UT.WARSHIP && e.cls === 2); if (u && u.jag) s.j = 1; if (u && u.target) s.t = 1; return !!(s.j && s.t); },
  376: (g, s) => { for (const u of g.nukes) if (u.active && u.owner === g.human) { if (u.type === UT.BOMBER && u.goals) s.b = u.goals.length === 1 ? 2 : s.b || 1; if (u.type === UT.STEALTH) s.t = 1; } return s.b === 2 && !!s.t; },
  375: (g, s) => { for (const u of g.nukes) if (u.active) { if (u.type === UT.CRUISE) s.c = 1; if (G.isPlane(u.type)) s.p = 1; if (u.type === UT.ATOM) s.a = 1; } return !!(s.c && s.p && s.a); },
  374: (g, s) => { for (const u of g.nukes) if (u.active && u.owner === g.human) { if (u.type === UT.CRUISE) s.c = 1; if (G.isPlane(u.type)) s.p = 1; } const f = g.lv.foes[0].units.find((u) => u.type === UT.FACTORY); if (!f || f.level < 20) s.h = 1; return !!(s.c && s.p && s.h); },
  373: (g) => g.falloutCount > 50 || g.human.units.some((u) => u.arm && u.armQ && u.armQ.length === 2),
  372: (g) => g.lv.foes[0].units.some((u) => u.type === UT.CITY && u.hitL === 14 && u.hitK > 0 && u.level < 14),
  371: (g) => g.rails.length >= 2 && g.human.units.filter((u) => (u.type === UT.FACTORY || u.type === UT.SILO) && g.map.feat[u.tile] & 3).length === 2,
  370: (g) => { const p = g.human, l = p.units.filter((u) => u.base && u.built); return l.length === 3 && l.every((u) => g.owner[u.tile] === g.lv.foes[0].id) && g.pacht[0].sum > 0; },
  369: (g) => g.deals.some((d) => d.good === 'oel' && d.b === g.human.id && d.px === G.OEL.cheap && d.sum > 0),
  368: (g, s) => { const o = g.nukes.filter((u) => u.active && u.owner === g.human && !u.leg); if (o.some((u) => u.type === UT.BOMBER) && o.some((u) => u.job === 'cap')) s.a = 1; if (g.human.units.some((u) => u.type === UT.WARSHIP && g.refitAsk(g.human, u))) s.r = 1; return !!(s.a && s.r); },
  367: (g, s) => { for (const u of g.nukes) { if (u.job === 'cap' && u.used) s.f = 1; if (u.dogE) s.d = 1; if (u.type === UT.STEALTH && u.owner === g.human) s.c = 1; } return !!(s.f && s.d && s.c); },
  366: (g, s) => { const f = g.lv.foes[0], v = f.units.find((u) => u.type === UT.FACTORY && u.x === 196); if (v && v.level === 5) s.b = 1; for (const x of g.fx) { if (x.streu) s.t = 1; if (x.k === 'boom' && x.t === UT.ATOM) s.a = !f.units.some((u) => u.x === 205 || u.x === 214); } return !!(s.b && s.t && s.a); },
  365: (g, s) => { for (const n of g.nukes) if (n.tried) s.n = Math.max(s.n | 0, n.tried.length); for (const u of g.human.units) if (u.type === UT.SAM && u.cls !== 2 && g.isDry(u)) s.d = 1; for (const x of g.fx) { if (x.k === 'tracer' && x.sam === 2) s.h = 1; if (x.miss) s.m = 1; } return s.n === 3 && !!(s.d && s.h && s.m); },
  364: (g) => { const h = g.human, q = g.players.find((p) => p && p.name === 'Selvia'); return h.allies.has(q.id) && g.atWar(h, g.players.find((p) => p && p.name === 'Varnholm')); },
  363: (g) => g.human.out.some((a) => a.active && a.goal >= 0 && a.front && a.front.size > 0),
  362: (g, s) => { for (const u of g.nukes) if (u.type === UT.CAS && u.loit > 0) s.up = 1; for (const f of g.fx) if (f.k === 'crash' && f.t === UT.CAS) s.down = 1; return !!(s.up && s.down); },
  361: (g, s) => { for (const u of g.nukes) { if (u.type === UT.ATOM) s.a = 1; if (u.type === UT.HYDRO) s.h = 1; } return !!(s.a && s.h) && g.late() && g.ecoBase(g.human, UT.HYDRO) === 4e9 && g.ecoBase(g.human, UT.SILO, 0, 30) > g.ecoBase(g.human, UT.SILO, 0, 8); },   // (30.12.2026: the last phase)
  360: (g) => g.eco && !G.WELT.tanks && !g.tankRoom(g.human) && G.WELT.airR === 429 && G.PRODS.indexOf('panzer') < 0,   // (30.12.2026: no tanks, planes reach 30 % further)
  // (30.12.2026: the ways show on the page only, src/06q_flug.js; here that planes of both sides are on their way)
  359: (g, s) => { for (const u of g.nukes) if (G.isPlane(u.type) && !u.leg) s[u.owner === g.human ? u.type : 'foe' + (u.tid === g.human.id)] = 1; return !!s[UT.BOMBER] && !!s[UT.FIGHTER] && !!s.foetrue; },
  358: (g) => g.eco && !G.TECH_BY.Lpanzer2 && !G.TECH_ECO.some((t) => t.line === 'panzer') && g.bestMk(g.human, 'tank') === 1,   // (30.12.2026: no research for tanks)
  357: (g) => g.deals.length > 0 && g.human.st.oel > 4e6,   // (30.12.2026: a contract asked for by the player, and the load arrives; test/handel.js)
  356: (g) => g.human.units.filter((u) => u.built && u.y > 60).length === 5 && g.human.units.filter((u) => G.isField(u)).length === 2,   // (test/inseln.js)
  355: (g, s) => { const c = g.human.units.find((u) => u.type === UT.WARSHIP && u.cls === 3); if (c && c.air && c.air[UT.FIGHTER] > 0) s.d = 1; for (const u of g.nukes) if (u.w === 1 && u.kl === 2) s.m = 1; return !!(s.d && s.m); },   // (test/luft.js)
  350: (g, s) => { const l = g.human.units.filter((u) => u.type === UT.WARSHIP), b = l.filter((u) => u.cls === 2); if (l.some((u) => !u.cls && u.fit === 'luft') && l.some((u) => !u.cls && !u.fit)) s.z = 1; if (b.length === 2 && b.every((u) => g.fitHas(u, 'atom'))) s.b = 1; return !!(s.z && s.b); },
  349: (g) => g.human.gr && g.human.gr.length >= 60 && g.players.some((p) => p && p !== g.human && p.gr && p.gr.length > 0),   // (29.12.2026: near, painted)
  348: (g) => { const c = g.human.units.find((u) => u.type === UT.CITY && u.x === 90); return !!c && c.active && c.level >= 1 && (c.repLv > 0 || c.level === 8) && !c.repWait && g.human.troops < 6e6; },
  347: (g) => G.WELT.gain === 3 && G.WAFFEN.shot === 1e6 && g.opts.mat === false && g.opts.supply === false && g.matOf(UT.SAM) === '' && g.ecoWarCost(1e5, g.players.find((p) => p && p.name === 'Varnholm'), g.human) >= 1e5 * G.WELT.warMin / 1000,
  346: (g) => Math.round(g.portRange(1)) === 910 && Math.round(g.portRange(7)) === 3640,   // (29.12.2026: twice as far, G.HANDEL.portMul)
  345: (g) => { const l = g.human.units.filter((u) => u.type === UT.WARSHIP), d = l.find((u) => !u.cls && !u.fit), a = l.find((u) => !u.cls && u.fit === 'luft'), b = l.find((u) => u.cls === 2);
    return !!(d && a && b) && g.fitHas(d, 'jagd') && g.fitHas(d, 'land') && !g.fitHas(a, 'land') && g.fitHas(b, 'cru'); },
  344: (g, s) => { for (const u of g.units) if (u.type === UT.CARGO && u.load > 0 && u.good === 'oel' && u.tid === g.human.id) s.f = u.load; if (s.f) s.st = Math.max(s.st || 0, g.human.st.oel); return !!s.f && g.deals.length > 0 && g.deals[0].way === 'luft' && s.st > 1e5; },
  343: (g, s) => { for (const u of g.nukes || []) { if (u.w === 1) s.sea = 1; if (u.w === 3) s.land = 1; if (u.job === 'cap' && u.loit > 0) s.cap = 1; if (u.lit) s.lit = 1; if (u.type === UT.FIGHTER && (u.dogE || u.auto)) s.bad = 1; } return !!(s.sea && s.land && s.cap && s.lit && !s.bad); },
  342: (g, s) => { for (const f of g.fx) if (f.k === 'pop') s.c = 1; for (const u of g.nukes) if (u.type === UT.STEALTH) s.p = 1; return !!(s.p && s.c); },
  341: (g) => g.attacks.some((a) => a.active && a.tid === g.human.id && a.cutT > g.ticks && a.sv < 0.5),
  340: (g, s) => { for (const a of g.human.out) { if (a.piece === 1) s.p = 1; if (a.piece === 2) s.x = 1; if (a.goal >= 0 && a.reached) s.k = 1; } return !!(s.p && s.x && s.k); },
  321: (g) => g.human.units.some((u) => u.type === UT.WARSHIP && u.cls === 5) && g.human.units.some((u) => u.type === UT.SAM && u.cls === 2 && u.built) && g.human.units.some((u) => u.type === UT.SAM && !u.cls && u.rad > 0),
  328: (g, s) => { const W = g.human.units.filter((u) => u.type === UT.WARSHIP); s.m = Math.max(s.m || 0, new Set(W.map((u) => u.cls + ':' + u.mk)).size); if (W.some((u) => u.storing && u.path)) s.d = 1; return s.m >= 10 && s.d; },
  327: (g, s) => { if (g.human.inc.some((a) => a.active && a.troops > 1000)) s.i = 1; if (g.human.out.some((a) => a.active && a.tid)) s.o = 1; return s.i && s.o; },
  326: (g) => g.shipTop(1) === 0 && g.shipTop(2) === 1 && g.shipTop(4) === 2 && Math.round(g.portRange(2)) === 1365 && Math.round(g.portRange(7)) === 3640 && g.portRange(20) === g.portRange(7) && g.goldGuess(g.human, G.UT.PORT, 0, g.human.units.find((u) => u.type === G.UT.PORT).tile, 2) > 0,
  333: (g, s) => { for (const u of g.units) { if (u.type === UT.TRANSPORT) s.b = 1; if (u.type === UT.TRADE) s.t = 1; } return !!(s.b && s.t); },
  332: (g, s) => { for (const u of g.human.units) if (u.type === UT.WARSHIP && !u.cls) { if (u.mk < 3) s.o = 1; else if (s.o) s.f = 1; } return !!s.f; },
  331: (g, s) => { for (const u of g.nukes) if (u.type === UT.FIGHTER && u.owner === g.human && u.auto) s.j = 1; return !!s.j; },
  339: (g, s) => { if (g.checkCells() >= 0) return false; for (const u of g.human.units) if (u.type === G.UT.TRANSPORT && u.ashore) { s.lay = u; s.was = g.owner[u.dst]; } if (s.lay && !s.lay.active && g.owner[s.lay.dst] === g.human.id && s.was !== g.human.id) s.ok = 1; return !!s.ok; },
  338: (g, s) => { const a = g.human.out.find((o) => o.active && o.land !== undefined); if (a && a.taken > 100) s.ok = 1; return !!s.ok; },
  337: (g) => { const f = g.lv.foes[0]; return !!f.white && (f.tiles > 0 || !f.alive); },
  336: (g, s) => { const p = g.human, u = p.units.find((x) => x.type === UT.WARSHIP); if (!u || !p.st) return false; if (g.dry(p)) { if (s.x === u.x && s.y === u.y) s.l = 1; } else if (s.x !== undefined && (s.x !== u.x || s.y !== u.y)) s.v = 1; s.x = u.x; s.y = u.y; if (g.matWhy(p, 1e8, 'stahl')) s.m = 1; return !!(s.v && s.l && s.m); },
  335: (g, s) => { for (const u of g.units) if (u.type === UT.TRADE && u.good === 'oel') s.o = 1; return !!s.o && g.human.units.filter((u) => u.type === UT.WARSHIP).length >= 10; },
  334: (g, s) => { const p = g.human, f = p.units.find(G.isField); if (f && (g.railAdj.get(f.id) || []).length) s.r = 1; if (p.units.some((u) => u.type === UT.CARGO)) s.c = 1; return !!(s.r && s.c); },
  329: (g, s) => { const p = g.human; if (!p.st) return false; if (s.o === undefined) s.o = p.st.oel; if (p.st.oel > s.o * 1.05) s.b = 1; const f = p.units.find((u) => u.type === UT.FACTORY && g.prodOf(u) === 'elek'); if (f && f.lk === 3) s.l = 1; return !!(s.b && s.l); },
  325: (g, s) => { const p = g.human; if (p.units.some((u) => G.isField(u) && g.planesAt(u, UT.FIGHTER)[1] && g.planesAt(u, UT.FIGHTER)[3])) s.b = 1; for (const u of g.nukes) if (u.type === UT.STEALTH && u.mk === 1) s.t = 1; if ((p.finM && p.finM.mob || p.fin && p.fin.mob) < 0) s.m = 1; if ((p.finM && p.finM.shot || p.fin && p.fin.shot) < 0) s.s = 1; return !!(s.b && s.t && s.m && s.s); },
  324: (g, s) => { s.w = s.w || new Set(); for (const u of g.nukes) { if (u.type === UT.BOMBER && u.leg !== 1) s.w.add('b' + u.owner.id); if (u.w && !u.delay) s.w.add(u.w); if (u.type === UT.FIGHTER && u.auto) s.w.add('i'); } return s.w.size >= 5; },
  323: (g, s) => { const F = g.human.units.filter(G.isField); if (F.length > 1) { if (g.planesAt(F[1], UT.FIGHTER)[2] === 1 && g.planesAt(F[1], UT.FIGHTER)[3] === 1) s.moved = 1; for (const u of g.nukes) if (u.type === UT.BOMBER && u.mk === 1 && u.leg !== 1) s.b = 1; } return !!s.moved && !!s.b; },
  320: (g, s) => { const f = g.lv.foes[0]; if (f.sanK > 0.1) s.k = 1; if (g.units.some((u) => u.type === UT.TRADE && u.captured) || g.human.units.some((u) => u.type === UT.WARSHIP && u.y > 118)) s.c = 1; return !!s.k && !!s.c; },   // (30.12.2026: the ships lie on the sea lanes)
  319: (g) => g.human.tech.Lstadt1 && g.human.tech.Lindu1,
  // (26.12.2026: the economy and the war of «Rework», src/04d_welt.js, test/welt.js)
  301: (g) => g.human.inc.some((a) => a.active && !g.guardOf(a, g.human)),
  318: (g, s) => { s.t = s.t || new Set(); for (const u of g.nukes || []) { s.t.add(u.type); if (u.dogE) s.dog = 1; } return !!s.dog && s.t.has(G.UT.ATOM) && s.t.has(G.UT.HYDRO) && s.t.has(G.UT.SRBM); },
  317: (g, s) => { s.w = s.w || new Set(); for (const u of g.nukes || []) { if (u.w && !u.delay) s.w.add(u.w); if (u.job === 'cap' && u.loit > 0) s.cap = 1; } return !!s.cap && s.w.has(1) && s.w.has(3) && s.w.has(4); },
  315: (g, s) => { s.t = s.t || new Set(); for (const u of g.nukes || []) { if (u.dogE) s.dog = 1; if (!G.isPlane(u.type)) s.t.add(u.type); if (u.doomT) s.doom = 1; } for (const f of g.fx) if (f.k === 'burst') s.fl = 1; return !!s.dog && s.fl && s.t.has(G.UT.CRUISE) && s.t.has(G.UT.SRBM); },
  316: (g) => new Set(g.human.units.filter((u) => u.type === UT.FACTORY).map((u) => g.goodOf(u))).size >= 5,
  313: (g, s) => { s.m = s.m || g.nukes.some((u) => u.type === UT.ATOM); return s.m && g.langEarly === 0 && g.tierOpen(5) && g.ticks < 18000; },
  312: (g, s) => { s.m = s.m || new Set(); for (const f of g.fx || []) if (f.k === 'burst' && f.u) s.m.add(f.beam ? 'beam' : 'flak'); return s.m.size > 0 && new Set(g.human.units.filter((u) => u.type === UT.WARSHIP && u.fit).map((u) => u.fit)).size === 3; },
  311: (g) => g.rails.some((e) => e.hit >= 0) && (g.human.units.some((u) => u.repWait) || g.human.units.some((u) => !u.built)),
  310: (g) => g.atWar(g.human, g.lv.foes[0]) && g.human.units.some((u) => u.type === UT.WARSHIP && u.y > 128),
  309: (g) => { const f = g.lv.foes[0]; return !!f.gath && f.gath.by === 1; },
  308: (g) => { const f = g.lv.foes[0], a = g.human.out.find((o) => o.active); return !!f.gr && f.gr.length > 20 && !!g.human.gr && !!a && a.cas > 0.1 && !!g.human.wst; },
  307: (g, s) => { s.m = s.m || new Set(); for (const u of g.nukes) { if (u.job) s.m.add('raid'); if (u.agm) s.m.add('agm'); } for (const f of g.fx || []) if (f.k === 'burst') s.m.add(f.beam ? 'beam' : 'flak'); return s.m.has('raid') && (s.m.has('beam') || s.m.has('flak')) && g.human.units.some((u) => u.type === UT.SAM && u.cls === 3 && u.built); },
  306: (g) => (g.human.lab || []).length === 1 && g.lineLv(g.human, 'zerst') === 2,
  305: (g, s) => { s.m = s.m || new Set(); for (const u of g.nukes) if (u.mk && (u.type === UT.BOMBER || u.type === UT.STEALTH || u.type === UT.FIGHTER)) s.m.add(u.type + '/' + u.mk); for (const u of g.units) if (u.type === UT.FIGHTER && u.mk) s.m.add('26/' + u.mk); return s.m.size >= 5; },
  304: (g) => { const p = g.human, f = p.units.find(G.isField), s = p.units.find((u) => u.type === UT.WARSHIP); return !!f && !!g.refitAsk(p, f, UT.FIGHTER) && !!s && s.mk === 2 && (p.lab || []).length === 1; },
  303: (g) => { const f = g.human.units.filter((u) => u.type === UT.FACTORY); return g.prodOf(f[0]) === 'raw' && g.prodOf(f[1]) === 'elek' && g.human.st.elek > 0; },
  302: (g) => g.deals.length > 0 && g.human.st && g.human.st.oel > 0,
  299: (g, s) => { if (g.human.out.some((a) => a.active && a.tid)) s.on = 1; return !!s.on && g.human.tank > 0; },
  298: (g, s) => { if (g.units.some((u) => u.type === UT.FIGHTER && u.owner === g.human && u.wait > 0)) s.up = 1; if (s.b && !s.b.active && s.b.prog < 0.95 && !(s.b.leg > 0)) s.ok = 1; s.b = g.nukes.find((n) => n.type === UT.BOMBER && n.sam) || null; return !!s.up && !!s.ok; },
  297: (g, s) => { for (const n of g.nukes) if (n.type === UT.CRUISE && n.sam) s.on = 1; for (const u of g.human.units) if (u.type === UT.SAM && u.mag !== undefined) s.on = 1; return g.ticks > 700 && !!s.on && g.human.units.filter((u) => u.type === UT.CITY).reduce((n, u) => n + u.level, 0) >= 7; },   // (many cruise missiles are caught; since 30.12.2026 not all)
  296: (g) => (g.capits | 0) > 0 && !!g.lv.foes[0].white,
  295: (g, s) => { const a = g.human.inc.find((x) => x.active && g.guardOf(x, g.human) > 0); if (a) s.on = 1; return !!s.on && !g.human.inc.some((x) => x.active); },
  294: (g) => g.map.sites.length === 4 && g.human.units.some((u) => u.type === UT.FACTORY && u.site >= 0) && g.units.some((u) => u.type === UT.TRAIN && u.good),
  292: (g) => { const p = g.lv.foes[0], n = [0, 0, 0, 0]; for (const u of p.units) if (u.type === UT.WARSHIP) n[u.cls]++; return n[3] === 1 && n[0] >= 1 && p.units.some((u) => u.fol); },   // (25.12.2026: a nation with a plan has a carrier and a ship that goes with it)
  283: (g) => g.lv.foes.every((f) => f.tiles > 1000),   // (25.12.2026: land colours in the fog, on the page only)
  282: (g, s) => { const o = g.human.out.find((x) => x.active && x.goal >= 0); if (o && (o.taken || 0) > 60) s.on = 1; else if (s.on && !o) s.off = 1; return !!s.off; },   // (25.12.2026: cut off, a wedge goes home, test/keil.js)
  281: (g) => g.units.some((u) => u.active && u.type === UT.TRANSPORT && u.path && u.path.length > 180),   // (25.12.2026: a long way, shown calmer; on the page only, test/fahrt.js)
  276: (g) => count(g, UT.CITY, g.human) === 1 && g.lv.foes[0].tiles > 1000,   // (25.12.2026: fast forward together, on the page only; test/net.js)
  273: (g) => { const W = g.W, o = g.owner, f = g.map.feat; for (let t = 1; t < W * g.H; t++) if ((f[t] & 3) && (f[t - 1] & 3) && o[t] !== o[t - 1] && (o[t] === g.human.id || o[t - 1] === g.human.id)) return true; return false; },   // (25.12.2026: a river crosses the own border; the line over it on the page only)
  271: (g) => g.rework && g.human.units.filter((u) => u.fol).length === 2,   // (25.12.2026: the switch «Rework»; test/schalter.js)
  270: (g) => count(g, UT.CITY, g.human) >= 5 && count(g, UT.PORT, g.human) === 2 && g.human.units.filter((u) => u.active && G.isField(u)).length >= 3,   // (27.12.2026: places in their land, flags, on the page only; test/oben.js)
  269: (g, s) => { for (const f of g.fx) if (f.k === 'crash') s.c = 1; return !!s.c; },   // (27.12.2026: calm planes, a fighter's guided missile, on the page only; test/flug.js)
  268: (g, s) => { for (const f of g.fx) if (f.k === 'muzzle') s.m = 1; return !!s.m && g.human.units.filter((u) => u.fol).length >= 5; },   // (27.12.2026: calm ships; test/schiffe.js)
  267: (g) => g.lv.foes.length === 5 && g.lv.foes.every((f) => /^[A-Z]{2}$/.test(f.flag)),   // (27.12.2026: flags before the names, on the page only; test/flaggen.js)
  266: (g) => [UT.CITY, UT.FACTORY, UT.SILO, UT.SAM, UT.PORT, UT.DEFENSE].every((t) => count(g, t, g.human) >= 2) && count(g, UT.WARSHIP, g.human) >= 5,   // (27.12.2026: every sign twice, on the page only)
  265: (g) => count(g, UT.BOMBER, g.human) > 0 && g.human.units.some((u) => u.active && u.type === UT.PORT && u.store && u.store.some((n) => n > 0)),   // (27.12.2026: planes and ships that are really there)
  264: (g, s) => { for (const f of g.fx) if (f.k === 'boom' || f.k === 'nuke' || f.r) s.c = 1; return !!s.c && g.lv.foes[0].units.length >= 5; },   // (27.12.2026: hits by kind of building, src/06t_treffer.js, on the page only)
  263: (g) => g.human.units.filter((u) => u.active && u.type === UT.CITY).map((u) => u.level).join() === '1,5,10,20,40,80',   // (27.12.2026: towns with towers, on the page only; test/oben.js)
  262: (g, s) => { if (g.nukes.some((n) => n.active && n.sam && n.owner !== g.human)) s.s = 1; return !!s.s; },   // (27.12.2026: the circles of the air defence; test/abwehr.js)
  261: (g, s) => { for (const f of g.fx) if (f.k === 'crash') s.c = 1; return !!s.c && g.human.units.filter((u) => u.fol).length >= 3; },   // (26.12.2026: a bomber shot down by a fighter, ships that keep with the carrier; test/verband.js)
  260: (g) => g.rails.length >= 3 && count(g, UT.WARSHIP, g.human) >= 4 && g.units.some((u) => u.active && u.type === UT.TRAIN),   // (26.12.2026: rails as in the preview, small stations, ships in the port they belong to; test/schiene.js)
  259: (g, s) => { if (count(g, UT.CRUISE) > 0) s.c = 1; if (g.nukes.some((n) => n.active && n.sam && n.owner !== g.human)) s.s = 1; return !!(s.c && s.s) && count(g, UT.WARSHIP, g.human) >= 4; },   // (25.12.2026: places in the land, calm ships, the green circle)
  258: (g) => count(g, UT.CITY, g.human) >= 4 && count(g, UT.WARSHIP, g.human) >= 4 && (count(g, UT.BOMBER, g.human) > 0 || count(g, UT.CRUISE) > 0),   // (25.12.2026: towns in the land, planes and rockets on their ways)
  257: (g) => count(g, UT.WARSHIP, g.human) >= 3 && g.human.units.filter((u) => u.active && G.isStruct(u.type) && u.built).length >= 8 && (count(g, UT.BOMBER, g.human) > 0 || count(g, UT.CRUISE) > 0),   // (25.12.2026: «Rework», every place and what moves on it)
  256: (g) => g.rails.length >= 3 && g.units.some((u) => u.active && u.type === UT.TRAIN),   // (25.12.2026: port, factory and towns on the railway)
  255: (g) => count(g, UT.BOMBER, g.human) > 0 && count(g, UT.WARSHIP, g.human) >= 3,   // (25.12.2026: ships and planes in the new drawing)
  254: (g) => g.human.tiles > 12000,   // (25.12.2026: names stand still, matt borders; on the page only)
  253: (g) => { const b = g.lv.foes[0]; return !!(b.gifts && b.gifts[UT.CRUISE] > 0 && b.gold > 2e6); },   // (24.12.2026: gold and a weapon for an ally)
  252: (g) => { const u = g.human.units.find((v) => v.type === UT.CITY); return u.level >= 3; },   // (24.12.2026: dearer with every step)
  251: (g) => g.human.tiles > 2500,   // (24.12.2026: details only near, all realms tinted; on the page only)
  250: (g, s) => { const f = g.lv.foes[0]; s.t0 = s.t0 || f.tiles; return f.tiles < s.t0 * 0.95; },   // (24.12.2026: a whole front, test/kampf.js for the numbers)
  249: (g) => g.human.out.filter((a) => a.active && a.goal >= 0 && a.prep > 0.4).length === 2,   // (24.12.2026: planned, ripened, started together)
  248: (g, s) => SEEN[243](g, s),   // (24.12.2026: the soft fog, on the page only: test/nebel.js)
  247: (g, s) => SEEN[243](g, s),   // (24.12.2026: the front in many small steps; on the page only: test/front.js)
  246: (g, s) => SEEN[243](g, s),   // (24.12.2026: the border in steps of one tile, the zoom as a spring; on the page only: test/front.js, test/zoomfeder.js)
  245: (g) => count(g, UT.CITY) >= 2,   // (23.12.2026: the whole map loaded behind the loading screen, on the pixel page only)
  244: (g, s) => { const o = g.human.out.find((x) => x.active && x.goal >= 0); if (o && (o.taken || 0) > 200) s.ok = 1; return !!s.ok; },   // (23.12.2026: a wedge goes on, test/keil.js)
  243: (g, s) => { const f = g.lv.foes[0]; s.t0 = s.t0 || f.tiles; return g.zell && f.tiles < s.t0 * 0.9; },   // (23.12.2026: the front tile by tile, src/06a_front.js; how evenly it moves: test/front.js)
  300: (g, s) => { const f = g.lv.foes[0]; s.t0 = s.t0 || f.tiles; return g.zell && f.tiles < s.t0 * 0.8; },   // (17.12.2026, plan 5: the attack takes cells of G.CELL x G.CELL)
  240: (g, s) => { const v = g.players.find((p) => p && p.name === 'Varnholm'); if (s.v0 === undefined) { s.v0 = v.tiles; s.prev = v.tiles; s.worst = 0; } if (s.prev > 0) s.worst = Math.max(s.worst, (s.prev - v.tiles) / s.prev); s.prev = v.tiles; return v.tiles < s.v0 * 0.5 && s.worst <= 0.21; },   // (17.12.2026: a realm loses at most G.LANG.lossMax of its land a second; checked every second)
  242: (g) => SEEN[181](g),   // (18.12.2026: the far map by the landscape's rule, a tile only with its overlay; on the page only, test/flackern.js, the films in doku/aenderungen.md; same map as 196)
  241: (g, s) => { const f = g.lv.foes[0]; s.t0 = s.t0 || f.tiles; return SEEN[181](g) && g.zell && f.tiles < s.t0; },   // (17.12.2026: the small plain map of the pixel page finer, «Kartenschärfe», soft pieces; the soft borders on the page only; same map as 196)
  239: (g) => SEEN[181](g),   // (17.12.2026: no gap of a pixel between the landscape's tiles while zooming; on the page only, test/kachelnaht.js; same map as 196)
  238: (g) => SEEN[181](g),   // (17.12.2026: the buildings at the landscape's scale while the zoom glides; on the page only, test/flackern.js; same map as 196)
  237: (g) => g.human.tiles > 2500,   // (17.12.2026: the overlays of the pixel tiles in rounds; on the page only, test/grenznaht.js)
  236: (g) => !!g.human.lab && g.human.lab.length === 1,   // (16.12.2026: cross and click beside close the research, «Mausrad umkehren»; on the page only)
  234: (g) => G.LANG.warGold >= 8 && g.human.warSum > 0,   // (17.12.2026: war dearer, 80 per 1000 troops shown)
  231: (g) => g.nukes.some((n) => n.active && n.type === UT.CRUISE && n.owner === g.lv.foes[0]) || g.units.some((u) => u.active && u.type === UT.CRUISE && u.owner === g.lv.foes[0]),   // (plan 4 step 2: the nation answers from afar)
  233: (g) => { const h = g.human, b = g.lv.foes[0]; return g.mayWar(h, b) && !h.warOk && g.atWar(h, b); },
  232: (g) => { const b = g.lv.foes[0], l = g.human.lootTotal || 0; return !b.alive && l >= 150000 && l < 200000 && g.bounty(b) === 0; },   // (16.12.2026: the loot is the loser's gold only)
  230: (g, s) => { const h = g.human; if (s.g0 === undefined && g.ticks > 50) { s.g0 = h.gold; s.t0 = g.ticks; } return s.g0 !== undefined && g.ticks - s.t0 >= 100 && h.tiles > 30000 && h.gold - s.g0 === (g.ticks - s.t0) * 100 * G.LANG.gold; },   // (16.12.2026: land pays no gold again, only the base)
  235: (g) => G.LANG.tradeGold >= 1.875 && G.LANG.cargoGold >= 6.3 && G.LANG.railGold >= 2.25 && G.LANG.fabGold === 6 && (g.human.trainTotal || 0) > 0,   // (17.12.2026: factories, ports and airfields pay 1.5 x)
  228: (g) => G.LANG.tradeGold > 1 && G.LANG.railGold > 1 && (g.human.trainTotal || 0) > 0 && (g.human.shipTotal || 0) > 0,   // (16.12.2026: more gold by rail, less by sea, more by air)
  226: (g, s) => { const h = g.human, n = h.warNow || 0; if (n > (s.hi || 0)) s.hi = n; if (s.hi > 0 && n < s.hi) s.reset = 1; return !!s.reset && n > 0 && h.warSum > s.hi && h.warSum > n; },   // (plan 4: the counter adds up, starts anew after a pause; the box itself is on the page only)
  225: (g, s) => count(g, UT.WARSHIP, g.human) === 4 && s.moved > 20,   // (16.12.2026: a group of ships sent at once; the frame, the lines and the mist are on the page only)
  224: (g) => g.human.units.filter((u) => u.type === UT.SILO && !u.cls && u.ready && u.ready.length === 2).length === 3 && g.human.units.some((u) => u.type === UT.SILO && u.cls === 1),   // (16.12.2026: «bereit/alle» on the buttons; on the page only)
  223: (g) => !!g.human.lab && g.human.lab.length === 1,   // (16.12.2026: the info panel of the research swiped aside; on the page only, test/forschung_wisch.js)
  222: (g) => g.human.units.filter((u) => u.type === UT.SILO && u.cls === 1).map((u) => u.level).join() === '1,3,7,15,40',
  221: (g) => count(g, UT.WARSHIP, g.human) >= 3 && [UT.CITY, UT.FACTORY, UT.DEFENSE, UT.SAM, UT.SILO].every((t) => g.human.units.some((u) => u.type === t && u.level >= 3)),   // (no flicker in the zoom: on the page only, test/flackern.js)
  // (16.12.2026: a pocket falls bit by bit, to those who border it) the piece of Varnholm in x 160 to 200,
  // y 40 to 90 gone, shared by you and Brenna, never more than 1000 of its 2000 tiles in a second
  213: (g) => { const b = g.players.find((p) => p && p.name === 'Brenna'); return g.human.tiles > 2 * b.tiles && g.maxTroops(g.human) < 0.9 * g.maxTroops(b); },
  // (16.12.2026) the big pocket (3000 tiles) falls in some 15 s, never more than 5 % of it in a second
  220: (g) => { const h = g.human, r = h.lab && h.lab[0]; return !!r && r.id === 'blitz' && Math.abs(g.labRate(h) - G.LANG.uniRp) < 1e-9 && G.LANG.uniRp === 0.12; },
  219: (g) => { const h = g.human; return !!h.lab && h.lab.length === 2 && g.labCap(h) === 2 && !!h.queue && h.queue.join() === 'abw1'; },
  218: (g) => { const h = g.human; return !!h.lab && h.lab.length === 1 && h.lab[0].id === 'auf1' && !!h.queue && h.queue.join() === 'auf2,abw1'; },
  217: (g) => { const h = g.human, b = g.players.find((p) => p && p.name === 'Brenna'), t = b && b.border.values().next().value; const a = t !== undefined ? g.actionsAt(h, t) : null; return !!a && a.locked !== true && g.uniNeed(h).lv === 3 && g.uniNeed(h).cost === 250000; },
  214: (g, s) => { const W = g.W, own = g.owner; let me = 0; for (let y = 55; y < 105; y++) for (let x = 90; x < 150; x++) if (own[y * W + x] === g.human.id) me++; if (s.prev !== undefined) s.max = Math.max(s.max || 0, s.prev - me); s.prev = me; return g.ticks > 100 && me === 0 && s.max <= 250; },
  212: (g, s) => { const v = g.players.find((p) => p && p.name === 'Varnholm'), b = g.players.find((p) => p && p.name === 'Brenna'); let n = 0, me = 0, br = 0; for (let y = 40; y < 90; y++) for (let x = 160; x < 200; x++) { const o = g.owner[y * g.W + x]; if (o === v.id) n++; else if (o === g.human.id) me++; else if (o === b.id) br++; } if (s.last !== undefined && s.last - n > 1000) s.bad = true; s.last = n; return !s.bad && n === 0 && me > 200 && br > 200; },
  229: (g, s) => { const h = g.human, f = g.players.find((p) => p && p.name === 'Tunesien'), e = f && f.ai && f.ai.sea && f.ai.sea[h.id]; for (const u of g.units) if (u.active && u.type === UT.TRANSPORT && u.owner === f && u.tid === h.id && e && e.hit > 0 && u.troops <= e.max + 1) s.ok = 1; return !!s.ok; },   // (16.12.2026: a nation across the water answers a landing with no more than came)
  227: (g) => g.units.some((u) => u.active && u.type === UT.TRANSPORT && u.path),   // (16.12.2026: the own band, the boat sign in 8 directions; on the page only)
  215: (g) => g.human.out.length >= 3,   // (16.12.2026: three own attacks fold into one line in the pixel version; on the page only)
  211: (g) => g.human.units.some((u) => u.type === UT.CITY) && g.players.some((p) => p && p.name === 'Ostlan' && p.tiles > 1000),   // (16.12.2026: the shorter tools, foreign realms always tinted; on the page only)
  210: (g) => SEEN[114](g),   // (16.12.2026: the buttons «Verdichten» and «Ausdünnen» gone in the pixel version; on the page only)
  209: (g) => g.human.tech && g.human.tech.blitz === 1 && g.human.tech.tief === -1 && (g.human.lab || []).some((r) => r.id === 'rak1'),   // (15.12.2026: the research tree with names, locks, «or» frames; on the page only)
  208: (g) => g.human.units.some((u) => u.type === UT.CITY && u.level === 6) && !g.human.units.some((u) => u.uni),   // (15.12.2026: «Uni» opens the tree, «Uni bauen» there; on the page only)
  207: (g) => g.human.units.some((u) => u.type === UT.PORT),   // (15.12.2026: the build bar in the middle, with names; on the page only)
  206: (g) => g.human.units.filter((u) => u.type === UT.CITY).length === 2,   // (15.12.2026: the size of the controls; on the page only)
  205: (g) => !g.human.alive,   // (16.12.2026: out of the game, the own bar goes; on the page only) Varnholm has taken all
  // (15.12.2026, Plan 3 step 1: attacks on a realm slower, at most 3 % of a large realm per second)
  // Varnholm's attack with almost ten times the troops has taken a tenth of the land, never more than
  // 3.5 % of it in a second (before, 45 % in the second second)
  204: (g) => g.units.some((u) => u.active && G.isPlane(u.type)),   // (16.12.2026: a click on a plane pins its card; on the page only, the scene pins the bomber)
  203: (g, s) => { const n = g.human.tiles; if (s.t0 === undefined) s.t0 = n; if (s.prev !== undefined && s.prev > n) s.max = Math.max(s.max || 0, (s.prev - n) / s.prev); s.prev = n; return n < s.t0 * 0.9 && s.max <= 0.035; },
  202: (g) => count(g, UT.CITY) >= 2,   // (15.12.2026: the loading screen at the start, on the pixel page only; the scene shows it once)
  // (15.12.2026: fog on the pixel page only) Varnholm's town at the border and the one deep inside both stand
  201: (g) => g.units.filter((u) => u.type === UT.CITY && u.active && u.owner.name === 'Varnholm').length === 2 && count(g, UT.PORT) >= 1,
  // (15.12.2026: borders between foreign countries, on the pixel page only) Varnholm and Brenna side by side at x 480
  200: (g) => { const a = g.owner[290 * g.W + 480], b = g.owner[310 * g.W + 480]; return a > 0 && b > 0 && a !== b && a !== g.human.id && b !== g.human.id; },
  // (15.12.2026: own islands marked on the pixel page only) both own islands, the empty one nobody's
  199: (g) => g.owner[30 * g.W + 130] === g.human.id && g.owner[70 * g.W + 60] === g.human.id && !g.owner[115 * g.W + 218],
  198: (g) => g.human.tiles > 2500,   // (15.12.2026: the realm spreads; its border glides on the page only)
  197: (g) => SEEN[181](g),   // (15.12.2026: a stage shown as one picture, made ahead at the mouse; on the page only, test/zoomladen.js)
  196: (g) => SEEN[181](g),   // (15.12.2026: zoom free up to the middle stage, a free glide between stages; on the page only)
  // (15.12.2026: empty land no longer free) Varnholm has attacked the empty west at least twice and
  // taken only a little of it (before, its first attack ran through the whole west in a second)
  195: (g, s) => { const me = g.human; if (s.t0 === undefined) s.t0 = me.tiles; if (me.inc.some((a) => a.active)) s.hit = (s.hit || 0) + (s.was ? 0 : 1); s.was = me.inc.some((a) => a.active); return s.hit >= 2 && !s.was && me.tiles > s.t0 * 0.9; },
  194: (g) => count(g, UT.CITY) >= 3,   // (15.12.2026: far out the pixel colours; on the page only)
  193: (g) => SEEN[186](g),   // (15.12.2026: slower boats and warships in the pixel version; same map as 186)
  192: (g) => G.TECH.every((t) => g.human.tech && g.human.tech[t.id] === 1),   // (15.12.2026: option «Alle Forschung»; the scene does it by hand)
  191: (g) => g.units.filter((u) => u.type === G.UT.CITY && u.built && u.level >= 20).length >= 9,   // (14.12.2026: a town picture every 10 levels from 20 on; on the page only: nine towns of levels 20 to 100)
  190: (g) => count(g, UT.CITY) >= 3,   // (14.12.2026: far and middle simple, near the full look; on the page only)
  189: (g) => SEEN[186](g),   // (14.12.2026: foreign realms filled, the own band stronger; on the page only; same map as 186)
  188: (g) => g.units.filter((u) => u.type === G.UT.CITY && u.built).length >= 8,   // (14.12.2026: one town picture per stage; on the page only: seven towns of two levels and a foe's)
  187: (g) => SEEN[173](g),   // (14.12.2026: no siding with a waiting train; on the page only; same map as 182)
  186: (g) => g.units.filter((u) => u.active && u.type === G.UT.WARSHIP).length === 2 && g.units.filter((u) => u.type === G.UT.DEFENSE).length === 3,   // (13.12.2026: borders, fill and the hover cards show on the page only; two ships and three posts to point at)
  185: (g) => g.rails && g.rails.length > 0 && g.units.some((u) => u.active && u.type === UT.TRAIN && u.owner === g.human),   // (Zug-Zoom: the stop near, the train gone into the town further out, show on the page only; an own train runs)
  183: (g) => (g.human.lab || []).length === 2,   // (13.12.2026: the new research window; since 16.12.2026 one step per university, two)
  184: (g) => SEEN[173](g),   // (13.12.2026: trains at the station, on the page only; same map as 173)
  182: (g) => SEEN[173](g),   // (13.12.2026: one station a town shows on the page only; same map as 173)
  181: (g) => SEEN[175](g),   // (13.12.2026: the three stages of the zoom show on the page only; same towns as 175)
  180: (g) => { const C = G.COVER, on = (c) => g.human.units.some((u) => u.type === UT.CITY && g.map.cover[u.y * g.map.W + u.x] === c); return on(C.DESERT) && on(C.ICE) && g.human.units.filter((u) => u.type === UT.CITY).length >= 3; },   // (round 15: the plate and the picture of each type show on the page only; towns stand on desert, ice and other land)
  179: (g) => g.rails && g.rails.length > 0 && g.units.some((u) => u.active && u.type === UT.PORT && u.owner !== g.human),   // (round 14, part A: calmer tracks, the far view, the controls show on the page only; tracks and a foreign port are there)
  175: (g) => [30, 10, 5].every((l) => g.human.units.some((u) => u.type === UT.CITY && u.level === l)) && g.players.filter((p) => p && p.alive && p !== g.human).length >= 2,   // (the glide of the zoom shows on the page only)
  // the sample piece of the pixel version: five towns A to E, factory, port, air defence, three ships, and the neighbour with its town
  // the modern town grows: a city in the middle at level 15 or more once, factory, port, air defence
  // round 11: a big town, the rail with a train running
  178: (g) => g.rails && g.rails.length > 0 && g.units.some((u) => u.type === UT.TRAIN),   // (round 14: coins, cargo and the growing station show on the page only; a train runs)
  177: (g) => g.rails && g.rails.length > 0 && g.units.some((u) => u.type === UT.CITY),   // (round 14: stations, held trains and the meadow show on the page only; the scene has towns on rails)
  176: (g, s) => { if (g.units.some((u) => u.active && u.type === UT.TRAIN && u.owner === g.human)) s.t = 1; if (g.units.some((u) => u.active && u.type === UT.TRADE)) s.s = 1; return !!s.t && !!s.s; },   // (round 14: the blue trail is the page's; the scene has trains and merchant ships)
  174: (g) => g.rails && g.rails.length > 0,   // (round 14: the road's curve and the upload budget show on the page only; the scene has rails)
  173: (g) => g.rails && g.rails.length > 0 && g.units.some((u) => u.type === G.UT.PORT),   // (round 13: the towns, the yards and the road show on the page only; the scene has a port and rails)
  172: (g, s) => g.rails && g.rails.length > 0,   // (round 12: the slope of the track and the colours while zooming show on the page only)
  171: (g, s) => g.rails && g.rails.length > 0 && g.units.some((u) => u.active && u.type === UT.TRAIN),
  170: (g, s) => { if (g.human.units.some((u) => u.type === UT.CITY && u.level >= 30 && Math.abs(u.x - 20) < 3)) s.big = 1; if (g.units.some((u) => u.type === UT.TRANSPORT && u.owner === g.human)) s.boat = 1; return !!s.big && !!s.boat && g.rails && g.rails.length > 0; },
  169: (g) => g.human.units.filter((u) => u.type === UT.CITY && u.level >= 15).length >= 5 && g.rails && g.rails.length > 0,
  168: (g, s) => { if (g.human.units.some((u) => u.type === UT.CITY && u.level >= 15 && Math.abs(u.x - 20) < 3)) s.big = 1; return !!s.big && g.rails && g.rails.length > 0; },
  167: (g, s) => { if (g.human.units.some((u) => u.type === UT.CITY && u.level >= 15 && Math.abs(u.x - 22) < 3)) s.big = 1; return !!s.big && [UT.FACTORY, UT.PORT, UT.SAM].every((t) => g.human.units.some((u) => u.type === t)); },
  166: (g, s) => { if (g.human.units.some((u) => u.type === UT.CITY && u.level >= 15 && Math.abs(u.x - 24) < 3)) s.big = 1; return !!s.big && [UT.FACTORY, UT.PORT, UT.SAM].every((t) => g.human.units.some((u) => u.type === t)); },
  165: (g, s) => { if (g.human.units.some((u) => u.type === UT.CITY && u.level >= 15 && Math.abs(u.x - 22) < 3)) s.big = 1; return !!s.big && [UT.FACTORY, UT.PORT, UT.SAM].every((t) => g.human.units.some((u) => u.type === t)); },
  164: (g) => SEEN[163](g),
  163: (g) => count(g, UT.WARSHIP, g.human) >= 3 && [1, 3, 7, 15, 40].every((lv) => g.human.units.some((u) => u.type === UT.CITY && u.level === lv)) && [UT.FACTORY, UT.PORT, UT.SAM].every((t) => g.human.units.some((u) => u.type === t)) && g.players.some((p) => p && p !== g.human && p.units && p.units.some((u) => u.type === UT.CITY)),
  162: (g) => count(g, UT.WARSHIP, g.human) >= 6 && count(g, UT.TRANSPORT, g.human) > 0 && [UT.CITY, UT.FACTORY, UT.DEFENSE, UT.SAM, UT.SILO].every((t) => g.human.units.some((u) => u.type === t && u.level >= 3)),
  291: (g, s) => Math.round(G.LANG.cityGold * 600) === 50000 && g.goldRate(g.human) > 400,
  290: (g) => G.LANG.railGold === 2.4 && (g.human.trainTotal || 0) > 0,   // (where it shows: test/lang.js)
  289: (g) => { const f = g.players.find((p) => p && p.name === 'Varnholm'); const n = G.TECH.filter((t) => g.has(f, t.id)).length; return n > 0 && n < 12; },
  288: (g) => G.LANG.warGold === 30 && g.human.warSum > 0,   // (one price the whole game: test/lang.js)
  287: (g) => G.LANG.fieldUp === 1.2 && g.human.units.some((u) => u.type === UT.SILO && u.cls === 1),   // (prices: test/lang.js)
  286: (g, s) => { for (const u of g.human.units) if (u.type === UT.FACTORY && (!u.built || u.repLv)) s.hurt = (s.hurt || 0) | (u.built ? 1 : 2); return s.hurt === 3; },
  285: (g, s) => g.human.tiles > s.tiles0 + 150,
  284: (g, s) => g.human.tiles > s.tiles0 * 1.2,   // (25.12.2026: how fast the picture follows shows on the page only)
  280: (g) => !G.TECH_BY.luft1 && !G.TECH_BY.luft2 && g.nukes.some((n) => n.active && n.type === UT.FIGHTER && n.owner === g.human),
  279: (g, s) => SEEN[269](g, s),   // (25.12.2026: the signs show on the page only; same map as 269)
  278: (g, s) => { for (const u of g.human.units) if (u.type === UT.CITY && u.repLv) s.hurt = 1; return !!s.hurt; },
  277: (g) => SEEN[178](g),   // (25.12.2026: the gold number shows on the page only; same map as 178)
  275: (g) => G.LANG.warGold >= 10 && g.human.warSum > 0 && (g.human.trainTotal || 0) > 0 && (g.human.shipTotal || 0) > 0,   // (25.12.2026: trade x 1.25, war 100 per 1000 shown)
  274: (g) => !!g.res && g.human.resRaw > 0 && Array.from(g.dg.lv).filter((v) => v > 0).length === 8 && g.ticks > g.dg.at[0],   // (25.12.2026: the plants; pictures: test/anlagen.js)
  272: (g, s) => { if (g.mk.cap[0] === g.human.id) s.cap = 1; return !!g.lang && !!s.cap && g.mk.hold[0] === g.human.id && g.human.mkEarn > 0; },
  161: (g, s) => { if (g.mk.cap[0] === g.human.id) s.cap = 1; return !!s.cap && g.mk.hold[0] === g.human.id && g.human.mkEarn > 0 && g.mk.hold[4] === g.lv.foes[0].id; },
  160: (g) => (g.human.lab || []).length === 2,   // four steps at once until 16.12.2026; now one per university, two
  159: (g, s) => {   // interceptors go up against a cruise missile and against an atom bomb
    for (const f of g.fx) if (f.k === 'tracer' && f.sam === 1) { if (f.t === UT.ATOM) s.a = true; if (f.t === UT.CRUISE) s.c = true; }   // the starts (fx stays in the list here)
    for (const u of g.units) if (u.active && u.type === UT.SAMM && u.target) { if (u.target.type === UT.ATOM) s.a = true; if (u.target.type === UT.CRUISE) s.c = true; }
    return s.a && s.c;
  },
  158: (g) => g.units.some((u) => u.active && u.type === UT.BOMBER && u.owner === g.human),   // the bomber reaches 210 tiles away
  156: (g, s) => { const f = g.lv.foes[0]; s.t0 = s.t0 || f.tiles; return f.tiles < s.t0 * 0.6; },   // twice the troops get through a dug-in nation
  155: (g) => g.nukes.some((n) => n.active && n.owner === g.human && (n.type === UT.CRUISE || G.LANG_WEAPON(n.type))),
  153: (g, s) => { const lv = g.human.units.filter((u) => u.type === UT.CITY && u.x < 80).map((u) => u.level); s.top = Math.max(s.top || 0, ...lv, 0); return s.top >= 40 && g.units.filter((u) => u.active && u.type === UT.WARSHIP && u.owner === g.human).length >= 6 && [UT.FACTORY, UT.DEFENSE, UT.SAM, UT.SILO].every((t) => g.human.units.some((u) => u.type === t)); },
  152: (g) => g.human.units.some((u) => u.type === UT.TRADE && u.captured) && g.lv.foes[0].units.every((u) => u.type !== UT.WARSHIP || u.hp >= g.shipFull(u)),
  151: (g) => g.human.units.some((u) => u.uni),   // a university built, its flask on the map
  150: (g) => (g.human.lab || []).length > 0,   // a university at work, its points beside the gold
  149: (g) => g.human.units.some((u) => u.type === G.UT.CITY && u.taken !== undefined),   // a captured city, occupied
  148: (g) => g.human.alive,   // settings window: nothing on the map to see
  147: (g) => count(g, UT.SAM, g.human) === 2 && !g.has(g.human, 'abw2'),
  146: (g) => count(g, UT.WARSHIP, g.human) >= 3,
  144: (g) => g.human.tiles > 0,
  143: (g, s) => { for (const f of g.fx) if (f.k === 'tracer') s.n = (s.n || 0) + 1; return s.n >= 2; },
  142: (g) => g.human.units.some((u) => u.active && G.isPlane(u.type) && u.x > 200),
  141: (g, s) => {
    // the submarine fires twice, one after the other, the silo once (where from: decided when first seen)
    const sub = g.human.units.find((u) => u.type === UT.WARSHIP && u.cls === 2);
    for (const n of g.nukes) if (n.active && n.owner === g.human && n.type === UT.CRUISE && !(s.from && s.from.has(n.id))) (s.from || (s.from = new Map())).set(n.id, sub && Math.abs(n.sx - sub.x) < 3 && Math.abs(n.sy - sub.y) < 3 ? 'sub' : 'silo');
    const v = s.from ? Array.from(s.from.values()) : [];
    return v.filter((x) => x === 'sub').length >= 2 && v.includes('silo');
  },
  140: (g) => { const c = g.human.units.find((u) => u.type === UT.WARSHIP && u.cls === 3); return !!c && c.hp < g.shipFull(c) && c.hp > G.SHIP_CLASS[3].hp * G.LANG.shipHp; },
  137: (g, s) => {
    // the ships at war (left) hit each other, the ones at peace (right) stay whole
    const me = g.human, war = g.lv.foes[0], calm = g.lv.foes[1];
    for (const u of g.units) if (u.active && u.type === UT.WARSHIP && u.hp < g.shipFull(u)) { if (u.owner === war || (u.owner === me && u.x < 150)) s.war = true; else if (u.owner === me) s.calm = true; }
    return !!s.war && !s.calm && g.atWar(me, war) && !g.atWar(me, calm) && g.ticks > 300;
  },
  136: (g) => g.human.units.some((u) => u.type === UT.SILO && u.base) && g.allyRadar(g.human, g.lv.foes[0]) && g.allyAge(g.human, g.lv.foes[0]) < G.LANG.allyRadar + 900,
  135: (g, s) => (s.sub = s.sub || g.units.some((u) => u.active && u.type === UT.WARSHIP && u.cls === 2 && u.shown > g.ticks && g.nukes.some((n) => n.active && n.type === UT.CRUISE && n.owner === g.human))),
  134: (g) => g.human.units.some((u) => u.arm && u.arm.fab),
  133: (g, s) => (s.sub = s.sub || g.units.some((u) => u.active && u.type === UT.WARSHIP && u.cls === 2 && u.shown > g.ticks)) && (s.air = s.air || g.units.some((u) => u.active && u.type === UT.BOMBER)) && g.human.cnt[UT.MINE] < 7 && g.units.some((u) => u.active && u.type === UT.WARSHIP && u.cls === 3),
  131: (g) => (g.human.recon || []).length > 0 && g.units.some((u) => u.active && (u.type === UT.FIGHTER || u.type === UT.BOMBER)),
  130: (g) => g.human.units.filter((u) => u.uni).length === 2 && (g.human.lab || []).filter((r) => r.pts > 0).length === 2,
  129: (g) => g.human.units.some((u) => u.type === UT.SILO && u.base) && g.spying(g.human, g.lv.foes[1]) && g.allyRadar(g.human, g.lv.foes[0]),
  128: (g) => g.human.units.some((u) => u.type === UT.SAM && u.cls === 2) && g.lv.foes[0].units.some((u) => u.type === UT.SILO && u.firedAt > 0),
  127: (g) => { const f = g.lv.foes[0], c = f.units.find((u) => u.type === UT.CITY); return g.ticks > 400 && (!c || c.level < 12) && (f.cruiseT || g.human.cruiseT || []).length >= 0 && !!g.human.cruiseT; },
  126: (g) => g.lv.foes[0].units.some((u) => u.type === UT.SILO && u.arm) || g.outlawed(g.lv.foes[0]),
  125: (g) => g.human.units.some((u) => u.type === UT.CITY && u.evac !== undefined) && g.human.units.some((u) => u.type === UT.CITY && u.level < 10),
  124: (g, s) => {   // both air defences fire (not necessarily at the same time)
    for (const u of g.human.units) if (u.type === UT.SAM && u.ready.some((r) => r > g.ticks)) { if (u.cls === 1) s.abm = true; else if (!u.cls) s.sam = true; }
    return s.abm && s.sam;
  },
  123: (g) => (g.human.wearLost || 0) > 0 && g.ticks > 300,
  122: (g) => { const m = g.human.mass; return !!m && Object.keys(m).some((k) => m[k].quiet > 0); },
  121: (g) => g.lang && g.nukes.some((n) => n.active && n.type === UT.CRUISE && n.speed < 3.9) && g.units.some((u) => u.active && u.type === UT.TRADE),
  116: (g) => g.human.tiles > 0,
  120: (g) => { const u = g.human.units.find((x) => x.type === UT.SILO); return !!u && u.ready.length === 3 && u.ready.some((r) => r > g.ticks); },
  119: (g) => [30, 10, 5, 3].every((l) => g.human.units.some((u) => u.type === UT.CITY && u.level === l)),
  118: (g) => { const u = g.human.units.find((x) => x.type === UT.SILO); return !!u && u.ready.length === 2 && u.ready.some((r) => r > g.ticks); },
  117: (g) => count(g, UT.SAM, g.human) === 3 && count(g, UT.FACTORY, g.human) === 1 && count(g, UT.PORT, g.human) === 2,
  115: (g) => g.human.tiles > 0,
  114: (g) => { let d = 0; for (const c of g.human.post.cells.values()) if (c.m > 1) d++; return d > 3; },
  101: (g) => { let d = 0; for (const c of g.human.post.cells.values()) if (c.m > 1) d++; return d > 3; },
  102: (g, s) => s.moved > 20,
  103: (g) => count(g, UT.SAM, g.human) === 1,
  104: (g) => count(g, UT.TRANSPORT) > 0,
  105: (g) => count(g, UT.WARSHIP, g.human) === 2 && count(g, UT.WARSHIP, g.lv.foes[0]) > 0,
  106: (g) => count(g, UT.TRADE, g.human) > 0,
  107: (g) => count(g, UT.TRAIN) > 0 || (g.rails && g.rails.length > 0) || (g.railSegs && g.railSegs.size > 0),
  108: (g, s) => g.human.tiles > s.tiles0 * 1.2,
  109: (g) => g.attacks.some((a) => a.active && a.a === g.human),
  110: (g, s) => g.lv.foes.every((b) => b.tiles > 30),
  111: (g) => count(g, UT.MIRV) + count(g, UT.WARHEAD) > 0 || g.falloutCount > 0,
  113: (g) => g.lv.foes.every((b) => b.tiles > 0)
};
const only = +process.argv[2] || 0;
let bad = 0;
const fail = (n, what) => { bad++; console.log('FAILED', n, what); };
for (const L of G.NEUES) {
  if (only && L.n !== only) continue;
  const map = G.levelMap(L);
  const make = () => { const g = new G.Game(map, { seed: 2000 + L.n, level: L.n, bots: 0, nations: false, lang: !!L.lang, zellen: !!L.zellen, rework: !!L.rework, eco: !!L.eco, mat: L.mat, supply: L.supply, markt: !!L.markt, res: !!L.roh, kampf: 'grenzland', pfeile: true }); g.setup({ name: 'Ich', color: [208, 92, 84] }); return g; };
  const g = make(), twin = make();
  if (G.levelDef(L.n) !== L) fail(L.n, 'not found by its number');
  if (!(g.human.tiles > 0)) fail(L.n, 'player starts without land');
  for (const f of g.lv.foes) if (!(f.tiles > 0)) fail(L.n, (f.name || 'bot') + ' starts without land');
  for (const f of L.foes) for (const b of f.build || []) if (!g.lv.foes[L.foes.indexOf(f)].units.some((u) => u.type === (b[0] === 4.5 || b[0] === 4.7 ? UT.SAM : b[0] === 3.5 ? UT.SILO : b[0]))) fail(L.n, 'building ' + G.UNAME[b[0]] + ' of the opponent missing');
  for (const b of L.me.build || []) if (!g.human.units.some((u) => u.type === (b[0] === 4.5 || b[0] === 4.7 ? UT.SAM : b[0] === 3.5 ? UT.SILO : b[0]))) fail(L.n, 'own building ' + G.UNAME[b[0]] + ' missing');
  const st = { tiles0: g.human.tiles, moved: 0, last: new Map() };
  let seen = false, ended = false, drift = false;
  for (let i = 0; i < 900; i++) {
    g.tick(); twin.tick();
    for (const x of [g, twin]) { x.dirtyN = 0; x.dirtyFlag.fill(0); }
    for (const e of g.events) if (e.k === 'quest') ended = true;
    g.events.length = twin.events.length = 0;
    if (i % 10 === 0) {
      for (const u of g.units) if (u.active && u.type === UT.WARSHIP) { const t = st.last.get(u.id); if (t !== undefined && t !== u.tile) st.moved++; st.last.set(u.id, u.tile); }
      if (!seen && g.phase === 'play') { try { seen = !!SEEN[L.n](g, st); } catch (e) { fail(L.n, 'check broke: ' + e.message); seen = true; } }
    }
    if (i % 100 === 0 && g.checksum() !== twin.checksum()) drift = true;
  }
  if (drift || g.checksum() !== twin.checksum()) fail(L.n, 'the two copies drifted apart');
  if (ended) fail(L.n, 'the scene ended');
  if (!seen) fail(L.n, 'what it shows did not happen in 90 s');
  console.log(String(L.n).padEnd(4), L.title.padEnd(38), seen ? 'zeigt es' : '-', '| Land', g.human.tiles, '| Einheiten', g.units.filter((u) => u.active).length);
}
console.log(bad ? bad + ' problems' : 'all scenes fine');
process.exit(bad ? 1 : 0);
