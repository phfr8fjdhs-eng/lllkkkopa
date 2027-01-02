(function (G) {
  'use strict';
  const UT = G.UT, PT = G.PT, fmt = G.fmt, fmtT = G.fmtTroops, ICON = G.ICON, within = G.within;
  const $ = function (id) { return document.getElementById(id); };
  const esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function svg(name, size) {
    const own = G.VARIANT === 'pixel' && G.Zeichen && G.Rework && G.Rework.on && G.Zeichen.svg(name, size); if (own) return own;   // the signs of the pixel version (src/06u_zeichen.js)
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' + ICON[name] + '"/></svg>';
  }

  const COLORS = [[208, 92, 84], [84, 128, 200], [216, 164, 80], [146, 112, 196], [70, 160, 148], [206, 112, 160]];   // matt, but a touch stronger than the nations' palette
  // The keys are OpenFront's defaults (1 city, 2 factory, 3 port ... 0 MIRV); the two weapons OpenFront
  // does not have sit on free letters. They build at the mouse pointer.
  const BUILD = [
    { t: UT.CITY, icon: 'city', note: 'Truppen-Limit +25K', key: '1' },
    { t: UT.FACTORY, icon: 'factory', note: 'Gleise und Züge bringen Gold', key: '2' },
    { t: UT.PORT, icon: 'port', note: 'Handel und Kriegsschiffe', key: '3' },
    { t: UT.DEFENSE, icon: 'defense', note: 'Grenze fünfmal zäher', key: '4' },
    { t: UT.SILO, icon: 'silo', note: 'Startet Bomben', key: '5' },
    { t: UT.SAM, icon: 'sam', note: 'Fängt Bomben ab', key: '6' },
    { t: 4.5, icon: 'abm', note: 'Fängt Atom- und Wasserstoffbomben ab', key: 'j' },
    { t: 4.3, icon: 'gun', note: 'Nahe Flugabwehr: schnell aufgestellt, wieder einzusammeln', key: '' },   // «Rework» (src/04f_waffen.js)
    { t: 4.7, icon: 'radar', note: 'Sieht im grossen Kreis alles, auch im Nebel', key: 'x' },
    { t: 3.5, icon: 'airfield', note: 'Schickt Flugzeuge, ab Stufe 3 starten Abfangjäger von selbst', key: '9' },
    // the digits for what both modes have, the specials to the right (MIRV)
    { t: UT.WARSHIP, icon: 'warship', note: 'Schnell, kapert Handelsschiffe, wehrt Boote ab', key: '7' },
    { t: 7.5, icon: 'battleship', note: 'Gross, Raketen, sieht über Inseln, versenkt Schiffe', key: '8' },
    // «Langes Spiel», Paket 6
    { t: 7.2, icon: 'sub', note: 'Unsichtbar, bis es feuert; versenkt Kriegs- und Handelsschiffe', key: '' },
    { t: 7.7, icon: 'carrier', note: 'Ein Flugplatz auf See', key: '' },
    { t: 7.9, icon: 'mine', note: 'Unsichtbar, versenkt Boote und Handelsschiffe', key: '' },
    { t: 7.3, icon: 'aaship', note: 'Holt Flugzeuge und Raketen bei der Flotte herunter, hat auch Maschinengewehre', key: '' },
    { t: 7.4, icon: 'radar', note: 'Sieht weit ins Land und übers Meer; Flugabwehr in seinem Kreis reicht weiter', key: '' },
    { t: UT.CRUISE, icon: 'cruise', note: 'Trifft genau, keine Verstrahlung', key: '9' },
    { t: UT.ATOM, icon: 'atom', note: 'Zerstört alles in ihrem Kreis', key: '0' },
    { t: UT.HYDRO, icon: 'hydro', note: 'Löscht eine ganze Gegend aus', key: 'h' },
    { t: UT.MIRV, icon: 'mirv', note: 'Verwüstet ein ganzes Reich', key: 'm' },
    // «Langes Spiel» only, on the weapon bar (key R)
    { t: UT.BUNKER, icon: 'bunker', note: 'Zerstört ein Gebäude, auch mit Schutzräumen', key: '' },
    { t: UT.THERMO, icon: 'thermo', note: 'Mittleres Gebiet, Truppen und Gebäude, keine Verstrahlung', key: '' },
    { t: UT.SRBM, icon: 'srbm', note: 'Schnell, schwer abzufangen, kurze Reichweite', key: '' },
    { t: UT.BOMBER, icon: 'bomber', note: 'Vom Flugplatz aus: Bomben auf Truppen und Gebäude im Zielgebiet', key: '' },
    { t: 23.5, icon: 'heavy', note: 'Sprengbomben vom Flugplatz aus: Gebäude im Zielgebiet verlieren ¼ ihrer Stufen', key: '' },
    { t: UT.STEALTH, icon: 'stealth', note: 'Atombombe, kaum zu erfassen, fliegt zurück', key: '' },
    { t: UT.FIGHTER, icon: 'jet', note: 'Schiff oder Gebäude anklicken: zwei Jets schiessen aus der Ferne. Freie Stelle: einer kreist dort mit Radar und hilft der Front', key: '' },   // «Rework»
    { t: UT.CAS, icon: 'cas', note: 'Freie Stelle an der Front anklicken: zwei A-10 kreisen dort und treffen Truppen, Panzer und Gräben. Kanonen holen sie herunter', key: '' },   // «Rework»
    { t: UT.RECON, icon: 'recon', note: 'Deckt kurz ein Gebiet auf', key: '' }
  ];
  // (27.12.2026: in the pixel version the air defences say what they really stop, with today's research)
  const reOn = function () { return !!G.Rework && G.Rework.on; };   // the switch «Rework»
  // how G.fmt writes gold: the game itself may run in a worker, so the page sets it too
  const goldUnit = function () { G.mrd = !!(game && game.eco); G.goldU = G.mrd ? G.WELT.show : 1; };
  const num = function (v) { return Math.round(v).toLocaleString('de-CH'); };   // the whole number, 50’000
  const NOTE = { 7.3: 'Abwehr für die Flotte', 7.4: 'Sieht weit', 7.9: 'Versenkt Boote und Frachter' }; NOTE[UT.WARSHIP] = 'Schnell, kapert Frachter'; NOTE[7.5] = 'Gross, viele Raketen'; NOTE[7.2] = 'Unsichtbar, Torpedos'; NOTE[UT.BOMBER] = 'Bomben auf Truppen und Gebäude'; NOTE[UT.STEALTH] = 'Kaum zu sehen'; NOTE[UT.FIGHTER] = 'Greift an oder kreist'; NOTE[UT.CAS] = 'Truppen, Panzer, Gräben';   // «Rework»
  const noteOf = function (b) {
    if (game && game.eco && b.t === UT.SRBM) return 'Trifft Truppen an der Front';
    if (game && game.eco && b.t === UT.CRUISE) return 'Ein Gebäude verliert ' + game.bombLv(game.human, UT.CRUISE) + ' Stufen';
    if (game && game.eco) { const W = G.WELT; if (b.t === UT.CITY) return '+' + fmt(W.city) + ' Gold pro Minute, +' + fmtT(W.cityTroops) + ' Platz für Truppen'; if (b.t === UT.FACTORY) return 'Güter und Gold, am meisten in einem Gebiet'; if (b.t === UT.PORT) return 'Seehandel, +' + W.berth + ' Kriegsschiffe pro Stufe'; if (b.t === 3.5) return 'Fracht, +' + W.slots + ' Flugzeuge pro Stufe'; if (b.t === UT.SAM) return 'Gegen Marschflugkörper und Flugzeuge'; if (b.t === UT.WARSHIP || b.t === BS) { const c = real(b.t).cls, l = game.human && G.landShot(game, game.human, c, game.bestMk(game.human, UT.WARSHIP, c)); return NOTE[b.t] + (l ? '. Gegen Land: −' + l[0] + ' Stufen pro Schuss für ' + fmt(l[1]) : ''); } if (NOTE[b.t]) return NOTE[b.t]; }
    if (game && game.lang && b.t === UT.CITY) return '+' + num(G.LANG.cityGold * 600) + ' Gold pro Minute, +' + num(G.LANG.cityTroops / 10) + ' Truppen';
    if (!reOn() || !game || !game.lang || !game.human) return b.note;
    if (b.t === UT.SAM) return 'Fängt Marschflugkörper und Kurzstreckenraketen ab, keine Atombomben';
    if (b.t === 4.5) return samText(1, 1);
    return b.note;
  };
  // «Langes Spiel» (27.11.2026): the bar in four groups, one tab each; key R goes to the next group
  // (Shift + R back), then 1, 2, 3 ... pick within the group. The same groups in the build menu.
  const GROUPS = [
    { name: 'Gebäude', icon: 'city', ts: [UT.CITY, UT.FACTORY, UT.PORT, UT.DEFENSE, UT.SILO, UT.SAM, 4.5, 4.3, 4.7] },
    { name: 'Bomben und Raketen', short: 'Raketen', icon: 'cruise', ts: [UT.CRUISE, UT.SRBM, UT.ATOM, UT.HYDRO, UT.MIRV] },
    { name: 'Schiffe', icon: 'warship', ts: [UT.WARSHIP, 7.3, 7.5, 7.2, 7.7, 7.4] },
    { name: 'Flugzeuge', icon: 'airfield', ts: [3.5, UT.FIGHTER, UT.CAS, UT.BOMBER, UT.STEALTH, UT.RECON] }   // 29.11.2026: fewer things (src/04c_lang.js, langCut)
  ];
  const GKEY = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  let barGroup = 0, siloSel = 0;
  const marches = [];     // «Rework», plan mode: the whole front or a boat, planned (src/07n_schlag.js)
  const salvoList = [];   // planned strikes (Shift + click), fired together with Enter
  function groupItems(gi) {
    const out = [];
    for (const t of GROUPS[gi].ts) { const b = BUILD.find(function (x) { return x.t === t; }); if (b && offered(t)) out.push({ b: b, key: GKEY[out.length] || '' }); }
    return out;
  }
  function barItems() {
    if (!game.lang) return BUILD.filter(function (b) { return offered(b.t); }).map(function (b) { return { b: b, key: b.key }; });
    return groupItems(barGroup);
  }
  function setGroup(gi, say) {
    barGroup = (gi + GROUPS.length) % GROUPS.length; setGhost(null); hotSig = '';
    if (say) toast(GROUPS[barGroup].name + ': 1, 2, 3 … wählt');
    if (!$('sheet').hidden && buildTile >= 0) openBuild(buildTile);
  }
  const FIELD = 3.5;   // «Langes Spiel»: the airfield is silo class 1
  const TERRAIN = ['Ebene', 'Hochland', 'Gebirge'];
  // What the ground under a tile is called: its cover on the Earth, with height and river, and
  // what it does to an attack on a realm there (as tickAttack has it), so risky ground is learnt.
  function groundName(tile) {
    const m = game.map, mg = m.mag[tile], lvl = mg < 10 ? 0 : mg < 20 ? 1 : 2, TR = G.TERRAIN;
    let loss = [1, 1.25, 1.5][lvl] * G.groundLoss(m, tile), time = [1, 1.2121, 1.5152][lvl] * G.groundSpeed(m, tile);
    let n = TERRAIN[lvl];
    if (m.cover) {
      n = G.COVER_NAME[m.cover[tile]] + (lvl ? ', ' + TERRAIN[lvl] : '');
      if (m.feat[tile] & 2) { n += ', grosser Fluss'; loss *= TR.greatLoss; time *= TR.greatSpeed; }
      else if (m.feat[tile] & 1) { n += ', Fluss'; loss *= TR.riverLoss; time *= TR.riverSpeed; }
    }
    const x = function (v) { return (Math.round(v * 10) / 10).toLocaleString('de-CH'); };
    return n + (loss > 1.04 || time > 1.04 ? ' · Angriff ' + x(loss) + '× Verluste, ' + x(time) + '× langsamer' : ' · Angriff normal');
  }
  const snd = function (name, gap) { G.Audio.play(name, gap); };
  const plain = function (t) { return G.UNAME[t].replace('\u00AD', ''); };
  // Plan 1, step 3 (15.12.2026): the names under the pictures of the pixel version's build bar, short
  // ones for the long names (a whole word, never cut off)
  const SHORT = { 1: 'Posten', 3: 'Silo', 4.5: 'Rak.-Abwehr', 7.3: 'Flak-Zerstörer', 7.5: 'Schlachtsch.', 7.7: 'Träger', 13: 'Atombombe', 14: 'H-Bombe', 17: 'Marschflug.', 20: 'Bunkerbr.', 21: 'Thermobar', 22: 'Kurzstrecke', 25: 'Aufklärer', 29: 'A-10' };
  const short = function (t) { return SHORT[t] || plain(t); };
  const langOnly = function (t) { return t === 4.3 || t === 4.5 || t === 4.7 || t === 3.5 || t === 7.2 || t === 7.3 || t === 7.4 || t === 7.7 || t === 7.9 || G.LANG_WEAPON(t) || G.isPlane(t); };
  // what can be built in this game: in a level only what it unlocks
  const offered = function (t) { if (langOnly(t) && !game.lang) return false; if (t === UT.RECON && game.eco) return false; if ((t === GUN || t === UT.FIGHTER || t === UT.CAS) && !game.eco) return false; if (game.lang && G.langCut && ((G.langCut(real(t).u, real(t).cls) && !(game.eco && (t === UT.STEALTH || t === 7.4 || t === 7.3))) || t === 23.5)) return false; t = real(t).u; return !game.lv || game.levelAllows(t); };
  // what starts from an airfield: planes
  const fromField = function (t) { t = real(t).u; return G.isPlane(t); };
  // The battleship is warship class 1 in the game; the interface gives it a number of its own (BS,
  // between warship 7 and boat 8, so every test for 'a ship, not a bomb' holds) and turns it back
  // into the warship and its class wherever it talks to the game.
  const BS = 7.5;
  // «Langes Spiel»: the missile defence is air defence class 1 (ABM, between air defence 4 and factory 5)
  const ABM = 4.5;
  const GUN = 4.3;     // «Rework»: the flak gun is air defence class 3
  const RADAR = 4.7;   // «Langes Spiel»: the radar is air defence class 2
  const BOMB2 = 23.5;  // «Langes Spiel»: the bomber with explosive bombs (bomber, cls 1)
  function real(t) { return t === GUN ? { u: UT.SAM, cls: 3 } : t === BS ? { u: UT.WARSHIP, cls: 1 } : t === 7.2 ? { u: UT.WARSHIP, cls: 2 } : t === 7.3 ? { u: UT.WARSHIP, cls: 4 } : t === 7.4 ? { u: UT.WARSHIP, cls: 5 } : t === 7.7 ? { u: UT.WARSHIP, cls: 3 } : t === 7.9 ? { u: UT.MINE, cls: 0 } : t === ABM ? { u: UT.SAM, cls: 1 } : t === RADAR ? { u: UT.SAM, cls: 2 } : t === 3.5 ? { u: UT.SILO, cls: 1 } : t === BOMB2 ? { u: UT.BOMBER, cls: 1 } : { u: t, cls: 0 }; }
  function costOf(h, t) { if (game.eco && !(h.gifts && h.gifts[real(t).u] > 0)) return ecoCostOf(h, t); const r = real(t), c = game.cost(h, r.u); if (game.lang && h.gifts && h.gifts[r.u] > 0) return 0;   // (from an ally, command arms)
    if (r.u === UT.MINE) return game.opts.infiniteGold ? 0 : game.px(G.LANG.mineCost); if (r.u === UT.SAM && r.cls === 2) return game.opts.infiniteGold ? 0 : G.LANG.radarCost;
    if (r.u === UT.SILO && r.cls) return game.fieldPrice(game.human);
    if (r.u === UT.STEALTH) return c + game.cost(h, game.has(h, 'hydro') ? UT.HYDRO : UT.ATOM);
    if (r.u === UT.BOMBER) return c;   // explosive or cluster, the same price
    if (r.u === UT.WARSHIP && game.lang) return Math.round(Math.round(c * (r.cls ? G.SHIP_CLASS[r.cls].cost : 1)) * G.LANG.shipCost[r.cls] * (game.has(h, 'werft') ? 0.85 : 1));   // as buildCheck
    return r.cls ? Math.round(c * (r.u === UT.SAM ? G.LANG.abmCost : G.SHIP_CLASS[r.cls].cost)) : c; }
  const standing = function (h, type) { for (const u of h.units) if (u.air && u.air[type] > 0) return true; return false; };
  // «Rework»: a flight costs oil only; a plane its price while none of the kind stands on a field
  function ecoCostOf(h, t) {
    const r = real(t); if (game.opts.infiniteGold) return 0;
    if (!G.isPlane(r.u)) return game.ecoCost(h, r.u, r.cls || 0);
    const have = standing(h, r.u);
    return have ? 0 : game.ecoCost(h, r.u);   // (its flight costs oil only)
  }
  function nameShip(u) { return game.eco && G.shipName ? G.shipName(u) : G.SHIP_CLASS[u.cls || 0].name; }
  function shipsOf(h, cls) { let n = 0; for (const u of h.units) if (u.type === UT.WARSHIP && (game.eco && !u.cls && u.fit === 'luft' ? 4 : u.cls || 0) === cls) n++; return n; }   // (4 with «Rework»: the air defence destroyer)
  // how many of a kind of building you can see at player q
  // «Langes Spiel»: in the fog only what the player can see counts (src/06_view.js, fogHides)
  const seen = function (q, t) { if (game.lang && !game.knows(game.human, q)) { let n = 0; for (const u of q.units) if (u.type === t && u.built && !G.fogHides(game, u)) n++; return n; } return game.seenCount(game.human, q, t); };
  const coin = function (n) { return '<span class="price">' + svg('gold', 13) + (n ? fmt(n) : 'gratis') + '</span>'; };
  // What a building does at a given level, for the upgrade card.
  // «Langes Spiel», pixel version: what an air defence stops at a level and how far, from the rule of the game
  const SAMVS = {}; SAMVS[UT.CRUISE] = 'Marschflugkörper'; SAMVS[UT.SRBM] = 'Kurzstreckenraketen'; SAMVS[UT.ATOM] = 'Atombomben'; SAMVS[UT.HYDRO] = 'Wasserstoffbomben'; SAMVS[UT.WARHEAD] = 'MIRV-Sprengköpfe'; SAMVS[UT.RECON] = 'Aufklärer'; SAMVS[UT.BOMBER] = 'Bomber'; SAMVS[UT.STEALTH] = 'Tarnbomber'; SAMVS[UT.FIGHTER] = 'Jäger';
  function samText(cls, lv) {
    const u = { level: lv, cls: cls, owner: game.human };
    if (cls === 2) return 'Sieht ' + Math.round(game.radarRange(u)) + ' Felder weit' + (game.eco ? ', übers Meer ' + Math.round(game.radarRange(u) * G.WAFFEN.radar.sea) + '. Flugabwehr darin reicht ' + Math.round(100 * G.WAFFEN.radar.lead - 100) + ' % weiter und trifft Tarnflugzeuge besser' : '');
    if (game.eco) return (lv > G.LUFT.top ? 'Ab Stufe ' + G.LUFT.top + ' nur noch mehr Leben. ' : '') + 'Schützt ' + Math.round(game.samRange(u)) + ' Felder rundum, ' + game.magMax(u) + ' Schuss. Trifft ' + (cls === 1 ? [UT.ATOM, UT.HYDRO, UT.WARHEAD] : cls === 3 ? [UT.CRUISE, UT.CAS, UT.FIGHTER] : [UT.CRUISE, UT.BOMBER, UT.FIGHTER]).filter(function (t) { return game.samCan(u, t); }).map(function (t) { return (SAMVS[t] || 'A-10') + ' zu ' + Math.round(100 * game.hitOdds(u, t, null)) + ' %'; }).join(', ');
    const Z = game.samZones(u);
    return Z.length ? 'Fängt ' + Z.map(function (q) { return q.types.map(function (t) { return SAMVS[t]; }).join(', ') + ' bis ' + Math.round(q.r) + ' Felder'; }).join('; ') : 'Fängt noch nichts: erforsche «' + G.TECH_BY.abm3.name + '»';
  }
  // how much further than at level 1 the ships of a port sail, in percent («Langes Spiel», Game.portRange)
  const portMore = function (lv) { return Math.round((game.portRange(lv) / game.portRange(1) - 1) * 100); };
  const portText = function (lv) { const m = portMore(lv); return m ? 'Schiffe fahren ' + m + ' % weiter' + (portMore(lv + 1) > m ? '' : ' (weiter geht es nicht)') : 'Schiffe fahren kurze Wege, jede Stufe 50 % weiter'; };
  // «Rework»: how likely a weapon or plane from `from` gets through to a tile, and what stands in its way (src/04m_luft.js)
  function passText(type, from, tile, n, mk) {
    if (!game.eco || !from || type === UT.MIRV) return null;
    const W = game.W, h = game.human, f = function () { return game.passOdds(h, type, from.x, from.y, tile % W, (tile / W) | 0, n || 1, function (u) { return PIX && G.fogHides && G.fogHides(game, u); }); }, o = mk ? G.withModel(mk, f) : f();
    // what it does there: the building that is hit, before and after (src/04n_bomben.js)
    const v = effOf(type, tile, mk), eff = v ? ' · ' + v : '', brief = v.replace(/^.*(Stufe \d+ →)/, '$1');
    if (!o.list.length && !o.front) return { warn: false, through: 1, eff: brief, text: 'Keine Flugabwehr im Weg' + eff };
    let a = 0; for (const e of o.list) a += e.ammo;
    const k = Math.round(100 * o.through), dry = o.list.length > 0 && o.list.every(function (e) { return e.dry; });
    return { warn: k < 50, through: o.through, eff: brief, text: (n > 1 ? 'Mindestens eines kommt durch: ' : 'Kommt durch: ') + k + ' %' + eff + (o.list.length ? ' · ' + o.list.length + (o.list.some(function (e) { return e.jet; }) ? ' Abwehr mit Jets' : o.list.length === 1 ? ' Flugabwehr' : ' Flugabwehren') + (dry ? ', leer geschossen' : ' (' + o.list.slice(0, 4).map(function (e) { return e.dry ? 'leer' : Math.round(100 * e.hit) + ' %'; }).join(', ') + (o.list.length > 4 ? ' …' : '') + ')') : '') + (o.front ? ' · Soldaten an der Front ' + Math.round(100 * o.front) + ' %' : '') };
  }
  // «Hafen Stufe 14 → 6»: what a hit at tile does to the building there
  function effOf(type, tile, mk) {
    if (type === UT.SRBM) return 'trifft nur Truppen';
    const v = foeAt(tile); if (!v || !v.built || !G.isStruct(v.type) || Math.hypot(v.x - tile % game.W, v.y - ((tile / game.W) | 0)) > Math.max(3, game.R.cruiseOut)) return '';
    const L = game.levelAfter(game.human, type, mk || 1, v); if (L === v.level) return '';
    return (v.type === UT.SILO && v.cls ? 'Flugplatz' : plain(v.type)) + (v.level > 1 ? ' Stufe ' + v.level : '') + ' → ' + (L || 'weg');
  }
  // the same for what buildCheck c would send: the plane that carries it, or the rocket itself
  function passOf(c, type, tile) {
    if (!c.silo) return null;
    if (c.by) return passText(c.by, c.silo, tile, 1, c.byMk || withMk(function () { return game.fieldMk(c.silo, c.by); }));
    if (type === UT.FIGHTER) return c.raid && G.isStruct(c.raid.type) ? passText(UT.CRUISE, c.silo, c.raid.tile, 1) : null;
    return passText(type, c.silo, tile, 1, G.isPlane(type) ? withMk(function () { return game.fieldMk(c.silo, type); }) : 0);
  }
  function levelText(type, lv, cls) {
    if (type === UT.SAM && game.lang && reOn()) return samText(cls || 0, lv);
    if (game.eco && type === UT.SILO && cls === 1) return G.WELT.slots * lv + ' Plätze für Flugzeuge';
    if (game.eco && type === UT.PORT) return (game.hafen ? portText(lv) : 'Schickt Handelsschiffe') + ', ' + G.WELT.berth * lv + ' Liegeplätze';
    if (type === UT.CITY) return 'Truppen-Limit +' + (game.lang ? fmtT((game.eco ? G.WELT.cityTroops : G.LANG.cityTroops) * lv) : 25 * lv + 'K');
    if (type === UT.PORT && game.lang && game.hafen) return portText(lv);
    if (type === UT.PORT) return lv === 1 ? 'Schickt Handelsschiffe' : 'Schickt ' + lv + '-mal so oft Handelsschiffe';
    if (type === UT.SILO && cls === 1) return lv + (lv === 1 ? ' Flug' : ' Flüge') + ' gleichzeitig, ' + (lv < G.LANG.jagdFrom ? 'noch keine Jäger (ab Stufe ' + G.LANG.jagdFrom + ')' : 'Jäger gegen Marschflugkörper' + (lv < G.LANG.srbmFrom ? '' : ' und Kurzstreckenraketen'));
    if (game.eco && type === UT.SILO) { const n = G.siloTubes(lv), B = G.BOMBEN; return n + (n === 1 ? ' Rakete' : ' Raketen') + ' pro Ladung, lädt in ' + Math.round(G.SILO_RELOAD / 10 / (1 + B.load * (lv - 1))) + ' s' + (lv > 1 ? ', Raketen fliegen ' + Math.round(100 * Math.min(B.farMax, B.far * (lv - 1))) + ' % weiter' : ''); }
    if (type === UT.SILO) return lv === 1 ? '1 Rakete pro Ladung' : lv + ' Raketen pro Ladung';
    if (type === UT.SAM && game.lang) return lv + ' Stufe' + (lv === 1 ? '' : 'n') + ', Reichweite ' + Math.round((150 - 480 / (lv + 5)) * G.LANG.world) + ' (Radar: Sicht ' + Math.round(G.LANG.radarR + G.LANG.radarUpR * (lv - 1)) + ')';
    if (type === UT.SAM) return (lv === 1 ? '1 Abwehrrakete' : lv + ' Abwehrraketen') + ' pro Ladung, Reichweite ' + Math.round(150 - 480 / (lv + 5));
    if (type === UT.DEFENSE) return 'Grenze ' + (3 + 2 * lv) + '-mal zäher';
    return lv === 1 ? 'Schickt Züge los' : 'Züge fahren ' + ((1 + lv) / 2).toLocaleString('de-CH') + '-mal so oft';
  }

  let MAPS = [], maps = {}, game = null, view = null, pending = [];
  // where the game runs (src/08b_host.js): `game` is what host.game shows, the game itself or its mirror
  let host = null, stateAt = 0;
  let paused = false, speed = 1, acc = 0, last = 0, ratio = 0.2;
  // Aufstellung: the editing mode of the net (see 03b_posture.js)
  let trainSeen = 0, shipSeen = 0, incAt = -99;
  const incLog = [];          // [tick, gold from trains so far, gold from ships so far], one entry every five seconds
  let netOn = false, netLess = false, stroke = null, netTimer = 0, lastTile = -1, commitAt = -99;
  // Quick brush (24.11.2026), without the panel and without «Fertig»: the buttons + and - beside
  // the map (one stroke, lifting the finger ends it; held long, they stay on), the key V held
  // (Shift + V thins out; letting go ends it) and a double tap held on own land (thickens).
  // quick: null or { src: 'btn' | 'key' | 'tap', less, sticky }
  let quick = null, lastTapAt = -1e9, lastTapX = 0, lastTapY = 0;
  const netQueue = new Map();
  let sel = null, radialAt = 0, modalKind = '', infoId = 0, lbOpen = false, lbAt = -99, liveAt = -99, tradeAt = 0, weAt = 0;
  let toastTimer = 0, endShown = false, botsTouched = false;
  let mp = null, turnLeft = 0, aim = null, joinCode = '', lobbyNote = '', goldTimer = 0;
  const chips = new Map(), asks = new Map();
  const cfg = { name: 'Spieler', flag: '', flagOwn: '', color: 0, map: 'erde', diff: 1, bots: -1, nations: true, instant: false, gold: false, troops: false, tech: false, zellen: true, rework: false, tap: false, music: true, sfx: true, mode: 'klassisch', thrust: 0, botsV3: true, pfeile: true, kampf: 'grenzland', econ: 'vorkommen', fill: true, fillV: 2, fog: true, bahn: true, hafen: true, keys: {}, vol: { all: 100, music: 100, sfx: 100 }, ui: 100, wheelInv: false, schaerfe: 'normal' };
  // Two ways of fighting to compare (doku/kampfsysteme.md), and a few switches for both.
  const KAMPF = [['grenzland', 'Grenzland', 'Netz als passive Verteidigung: wo mehr Truppen stehen, geht ein Angriff langsamer, dort fallen aber auch mehr (dunkleres Land). Kessel halten 30 s. Keil und Abschnitt verlieren mit der Tiefe Schwung; Aufmarsch, Erholung und Schiene geben mehr.'],
    ['grenzen', 'Feste Grenzen', 'Kein Netz, deine Truppen stehen gleichmässig. Kein Schwung. Dazu der Richtungsangriff. Kessel fallen sofort.']];
  // the options of the game that the start screen decides
  function playOpts(c) {
    // planned arrows, rail deliveries and ports by level are always on (24.11.2026), no switch any more
    return { kampf: c.kampf === 'grenzen' ? 'grenzen' : 'grenzland', pfeile: true, bahn: true, hafen: true };
  }
  let plans = [];          // version «Pfeile»: arrows planned, not launched yet
  const MODES = [['klassisch', 'Klassisch', 'Das Spiel wie gewohnt.'], ['lang', 'Langes Spiel', 'Ruhiger und taktischer, gedacht für Runden von etwa 70 Minuten. Schiffe, Bomben und Raketen sind langsamer und reichen weniger weit, das Meer wirkt grösser. Der Bodenkampf bleibt im Tempo.'], ['pixel', 'Langes Spiel – Pixel', 'Die Regeln des Langen Spiels, mit der neuen Grafik im Pixel-Stil: Schiffe, Gebäude und Waffen als kleine Bilder schräg von oben. Eine eigene Version (eigene Seite).']];
  const MODE_TAG = { lang: ' · Langes Spiel', pixel: ' · Langes Spiel – Pixel' };
  // The version «Langes Spiel – Pixel» is a page of its own (build/pixel.html, doku/stil.md): there
  // the mode is always «pixel» (the rules of «Langes Spiel»); choosing another mode, or choosing
  // «pixel» on the other pages, goes to the other page.
  const PIX = G.VARIANT === 'pixel';
  // The bars of the pixel version in its style (plan «Songs of Conquest», step 5, doku/stil.md):
  // square frames in colours of the palette, a pixel font for the numbers (src/assets/pixelschrift.ttf,
  // only for digits and signs, letters keep the game's font), pictures from G.PixDraw.iconImg (the
  // build bar already has them). Only CSS under body.pix: the controls and keys stay the same.
  if (PIX && typeof document !== 'undefined') {
    const st = document.createElement('style');
    st.textContent = (G.PIX_FONT ? '@font-face{font-family:GrenzlandPixel;src:url(' + G.PIX_FONT + ') format("truetype");unicode-range:U+0025,U+002B-003A;}@font-face{font-family:GrenzlandPixelAll;src:url(' + G.PIX_FONT + ') format("truetype");}' : '') +
      'body.pix{--display:GrenzlandPixel,"Barlow Condensed","Arial Narrow",sans-serif;--panel:rgba(32,40,58,.95);--panel-solid:#20283a;--line:#3d4552;--accent:#dbc67a;}' +
      'body.pix .panel{border-radius:0;border:2px solid #16273b;box-shadow:inset 0 0 0 1px #4f515e,inset 0 2px 0 1px rgba(177,189,208,.14);-webkit-backdrop-filter:none;backdrop-filter:none;}' +
      'body.pix button,body.pix .stat>span,body.pix input,body.pix select{border-radius:0!important;}' +
      'body.pix #hotbar button,body.pix #hotbar .hb{background:#2c303d;border:2px solid #16273b;box-shadow:inset 1px 1px 0 #4f515e,inset -1px -1px 0 #20283a;}' +
      'body.pix #sheet,body.pix #modal,body.pix #hov{--display:"Barlow Condensed","Arial Narrow",sans-serif;}' +   // (31.12.2026: in cards and windows the numbers in the font of the text, «+5 Stufen» fell apart)
      'body.pix img.pxi,body.pix #hotbar img{image-rendering:pixelated;}' +
      'body.pix .stat b{font-size:20px;letter-spacing:0;text-shadow:2px 2px 0 #16273b;}' +
      'body.pix .stat>span{background:#2c303d;box-shadow:inset 1px 1px 0 #4f515e;}' +
      // plan 2, step 4: the loading screen at the start of a game (lade)
      '#lade{position:absolute;inset:0;z-index:70;display:grid;place-items:center;background:#16273b;}#lade[hidden]{display:none;}' +
      '#lade .ladeCard{display:grid;justify-items:center;gap:12px;padding:22px 30px;min-width:280px;}' +
      '#lade b{font-family:GrenzlandPixelAll,var(--display);font-size:28px;letter-spacing:1px;color:#dbc67a;text-shadow:2px 2px 0 #16273b;}' +
      '#lade .ladePic img{image-rendering:pixelated;display:block;}' +
      '#lade .ladeBar{width:240px;height:16px;background:#20283a;border:2px solid #16273b;box-shadow:inset 0 0 0 1px #4f515e;}' +
      '#lade .ladeBar i{display:block;height:100%;width:0;background:repeating-linear-gradient(90deg,#dbc67a 0 10px,#a08a4a 10px 12px);}' +
      '#lade small{color:#b1bdd0;font-size:14px;}';
    document.head.appendChild(st);
    document.body.classList.add('pix');
    try { if (document.fonts && document.fonts.load) document.fonts.load('10px GrenzlandPixelAll'); } catch (e) { /* the names wait for the font */ }
  }
  function isLang() { return cfg.mode === 'lang' || cfg.mode === 'pixel'; }
  let hoverX = -1, hoverY = -1;
  // this page is the game version «Rohstoffe» (src/03c_res.js): docs/rohstoffe/index.html, or since
  // 25.12.2026 docs/rohstoffe/pixel.html, the pixel version with raw materials (VARIANT 'pixel' there)
  const RES = !!G.ROH;
  // the two economies of the version «Rohstoffe»: deposits with plants to build (src/03c_res.js), or
  // the mode «Markt» with plants to take over and world prices (src/03f_markt.js, src/07d_markt.js)
  const ECON = [['vorkommen', 'Vorkommen', 'Baue Anlagen auf deinen Vorkommen, Fabriken stellen die Ware ihres Landes her.'],
    ['markt', 'Markt', 'Erobere Ölfelder, Minen, Farmen und Fabriken und übernimm sie. Jedes Gut hat einen Weltpreis aus Angebot und Nachfrage.']];
  const isMarkt = function () { return RES && cfg.econ === 'markt' && !!G.attachMarket; };
  let ghost = null, ghostKey = '', shiftHeld = false;   // the thing a build key is about to place

  let s0 = {}, EARTH_TO = null;
  function loadCfg() {
    try {
      const s = JSON.parse(localStorage.getItem('grenzland.v1') || '{}');
      s0 = s;
      for (const k in cfg) if (typeof s[k] === typeof cfg[k]) cfg[k] = s[k];
    } catch (e) { /* storage may be unavailable */ }
    if (G.Flaggen) { cfg.flagOwn = /^~/.test(G.flagOk(cfg.flagOwn)) ? cfg.flagOwn : G.Flaggen.random(); cfg.flag = G.flagOk(cfg.flag) || cfg.flagOwn; }   // (the first time a flag by chance)
    // 25.12.2026 (Lenno): «Stücke 4×4» is fixed in the «Langes Spiel», no switch any more (tests: ?zellen=0)
    cfg.zellen = true; delete cfg.zellenV;
    // 25.12.2026: the switch «Rework» of the pixel version (src/06p_rework.js); ?rework=0 or 1 for tests
    // 27.12.2026 (Blackout): «Rework» is the game now and the fog is always on, no choice any more (tests: ?rework=0, ?fog=0)
    if (PIX) { cfg.rework = true; cfg.fog = true; }
    try { const f = new URLSearchParams(location.search).get('fog'); if (f !== null) cfg.fog = f === '1'; } catch (e) { /* no address to read */ }
    try { const k = new URLSearchParams(location.search).get('rework'); if (k !== null) cfg.rework = k === '1'; } catch (e) { /* no address to read */ }
    if (cfg.ernst === undefined) cfg.ernst = true;   // (2.1.2027: «Ernster Look», on until it is decided; menu, settings, ?ernst=0)
    try { const k = new URLSearchParams(location.search).get('ernst'); if (k !== null) cfg.ernst = k === '1'; } catch (e) { /* no address to read */ }
    if (G.Ernst) G.Ernst.want = !!cfg.ernst;
    if (G.Rework) G.Rework.set(cfg.rework);
    // ?karte=welt in the address picks the map (the tests use it to stay off the big one)
    try { const k = new URLSearchParams(location.search).get('karte'); if (k) cfg.map = k; } catch (e) { /* no address to read */ }
    // plan 5: ?zellen=1 (or 0) sets the switch «Stücke 4×4», so browser tests need no click
    try { const z = new URLSearchParams(location.search).get('zellen'); if (z !== null) cfg.zellen = z === '1'; } catch (e) { /* no address to read */ }
    // 17.12.2026: the setting «Kartenschärfe» (G.lowF in src/06_view.js); ?schaerfe=spar|normal|fein for tests
    try { const k = new URLSearchParams(location.search).get('schaerfe'); if (k) cfg.schaerfe = k; } catch (e) { /* no address to read */ }
    if (!G.SHARP || G.SHARP[cfg.schaerfe] === undefined) cfg.schaerfe = 'normal';
    G.mapSharp = cfg.schaerfe;
    if (EARTH_TO && cfg.map === EARTH_TO) cfg.map = EARTH_TO + '-leicht';   // (the Earth chosen before, on a phone: the light one)
    if (!MAPS.some(function (m) { return m.id === cfg.map; })) cfg.map = MAPS[0].id;
    G.Audio.on.music = cfg.music; G.Audio.on.sfx = cfg.sfx;
    if (!cfg.keys || Array.isArray(cfg.keys)) cfg.keys = {};
    if (!cfg.vol) cfg.vol = { all: 100, music: 100, sfx: 100 };
    if (UI_STEPS.indexOf(cfg.ui) < 0) cfg.ui = 100;
    applyVol();
    delete cfg.spur;   // (round 14: the choice of four ways is gone, the trade routes view stays)
    if (PIX) cfg.mode = 'pixel';
    // 14.12.2026 (Blackout: «every country coloured, except your own»): the own realm keeps only its
    // border (overlay in src/06h_pixmap.js). 16.12.2026: always so, the option «Länder einfärben» is gone
    delete cfg.fill; delete cfg.fillV;
    if (PIX && G.PIX_STYLE) G.PIX_STYLE.fill = true;
    else if (cfg.mode !== 'lang') cfg.mode = 'klassisch';
    botsTouched = cfg.bots >= 0;
    if (!s0.botsV3) { cfg.bots = -1; botsTouched = false; }   // the default rose: forget a count stored under the old one
  }
  function saveCfg() {
    try { localStorage.setItem('grenzland.v1', JSON.stringify(cfg)); } catch (e) { /* ignore */ }
  }

  // ---------- maps ----------
  // «Langes Spiel» keeps the base islands on the Earth (G.ISLES): a map of its own, kept under id + '+lang'
  function loadMap(id, seed, lang) {
    const isEarth = MAPS.some(function (m) { return m.id === id && m.v === 2; });
    if (lang && isEarth && maps[id + '+lang']) return Promise.resolve(maps[id + '+lang']);
    if ((!lang || !isEarth) && maps[id]) return Promise.resolve(maps[id]);
    const def = MAPS.find(function (m) { return m.id === id; });
    if (!def) return Promise.reject(new Error('Diese Karte gibt es hier nicht'));
    if (def.v === 2) {
      // The Earth: three pictures (cover and rivers, crossing cost, height), read one after the
      // other so that only one of them is unpacked in memory at a time.
      const layer = function (b64, w, h) {
        return new Promise(function (resolve, reject) {
          const img = new Image();
          img.onload = function () {
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            const x = c.getContext('2d', { willReadFrequently: true });
            x.drawImage(img, 0, 0);
            const d = x.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h);
            for (let i = 0; i < out.length; i++) out[i] = d[i * 4];
            c.width = c.height = 1;
            resolve(out);
          };
          img.onerror = function () { reject(new Error('Karte konnte nicht geladen werden')); };
          img.src = 'data:image/png;base64,' + b64;
        });
      };
      // 13.12.2026 (doku/erde.md «Rohdaten»): the same pictures as raw bytes packed with zlib (tools/erde_roh.py),
      // unpacked straight into one byte per field: no <img>, canvas and RGBA copy of each (on the iPhone
      // some 200 MB less while loading). [filter, base64]: 1 minus the field to the left, 2 minus the one above
      const raw = function (r, w, h) {
        if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('Dieser Browser ist zu alt für die Erde'));
        const bin = atob(r[1]), z = new Uint8Array(bin.length);
        for (let i = 0; i < z.length; i++) z[i] = bin.charCodeAt(i);
        return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer().then(function (buf) {
          const a = new Uint8Array(buf);
          if (a.length !== w * h) throw new Error('Karte konnte nicht geladen werden');
          if (r[0] === 1) { for (let y = 0; y < h; y++) for (let i = y * w + 1, e = (y + 1) * w; i < e; i++) a[i] = (a[i] + a[i - 1]) & 255; }
          else if (r[0] === 2) { for (let i = w; i < a.length; i++) a[i] = (a[i] + a[i - w]) & 255; }
          return a;
        });
      };
      const pic = function (k, w, h) { const s = def.src || def; return s.raw && s.raw[k] ? raw(s.raw[k], w, h) : layer(s[k], w, h); };
      // only one Earth in memory: drop the other one (normal or «leicht») first
      for (const m of MAPS) if (m.v === 2 && m.id !== id) { delete maps[m.id]; delete maps[m.id + '+lang']; }
      const src = def.src || def;
      let cls, cost;
      return pic('png', src.w, src.h).then(function (a) { cls = a; return pic('mag', src.w, src.h); })
        .then(function (a) { cost = a; return pic('hgt', src.w >> 1, src.h >> 1); })
        .then(function (hgt) {
          if (def.half) { const r = G.halveEarth(src.w, src.h, cls, cost, hgt); cls = r.cls; cost = r.cost; hgt = r.hgt; }
          const map = G.buildWorld(def, cls, cost, hgt, { isles: lang ? (G.Rework && G.Rework.on ? 2 : 1) : 0, minIsland: def.half ? G.MIN_ISLAND >> 2 : 0, oneBank: !!(G.Rework && G.Rework.on) });
          const keep = function () { delete maps[id]; delete maps[id + '+lang']; maps[lang ? id + '+lang' : id] = map; return map; };   // one Earth in memory at a time
          // version «Rohstoffe»: the build adds a fourth picture, the country of every piece of land
          // (25.12.2026: also in «Langes Spiel» and on «Erde (leicht)», which had no raw materials)
          if (src.ctry && !RES && G.attachSites) return layer(src.ctry.png, src.ctry.w, src.ctry.h).then(function (cells) { G.attachSites(map, src.ctry, cells); return keep(); });   // «Rework»: the areas (src/04d_welt.js)
          if (!src.ctry || !G.attachCountries) return keep();
          return layer(src.ctry.png, src.ctry.w, src.ctry.h).then(function (cells) { G.attachCountries(map, src.ctry, cells); return keep(); });
        });
    }
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () {
        const c = document.createElement('canvas');
        c.width = def.w; c.height = def.h;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, def.w, def.h).data, cls = new Uint8Array(def.w * def.h);
        for (let i = 0; i < cls.length; i++) cls[i] = Math.round(d[i * 4] / 85);
        maps[id] = G.buildMap(def.w, def.h, cls, 12345, { id: def.id, name: def.name, nations: def.nations, lat: def.lat, lon: def.lon, oneBank: !!(G.Rework && G.Rework.on) });
        resolve(maps[id]);
      };
      img.onerror = function () { reject(new Error('Karte konnte nicht geladen werden')); };
      img.src = 'data:image/png;base64,' + def.png;
    });
  }
  // About half as many bots again as before (15.11.2026): more small prey early on.
  // One bot for every 850 tiles of land (22.11.2026: 630 made the big Earth lag), at most 600.
  function defaultBots(map) { return Math.min(600, Math.round(map.landTiles / 850 / 10) * 10); }
  function previewMap(id) {
    loadMap(id, undefined, isLang()).then(function (map) {
      if (game || cfg.map !== id) return;
      view.setMap(map); view.fit(true);
      if (!botsTouched) setBots(defaultBots(map));
    }).catch(function (e) { toast(e.message); });
  }
  function setBots(n) {
    cfg.bots = n;
    const s = $('fBots');
    if (s) { s.value = n; $('fBotsVal').textContent = n; }
  }

  // ---------- small helpers ----------
  function toast(text, ms) {
    const t = $('toast');
    t.textContent = text; t.hidden = false; t.classList.remove('act');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 2200);
  }
  // Plan 3, step 4: «Gesperrt: zuerst eine Uni bauen und etwas erforschen», with a button to the tree
  function toastLock(text) {
    toast(text, 4500);
    const t = $('toast'), b = document.createElement('button');
    b.type = 'button'; b.className = 'tbtn'; b.textContent = 'Zur Forschung';
    b.addEventListener('click', function () { t.hidden = true; if (game && game.lang) showTech(); });
    t.appendChild(b); t.classList.add('act');
  }
  // ---------- full screen ----------
  // The browser's Fullscreen API where there is one (Android, desktop, iPad). Safari on the iPhone
  // has none for a page: there the game runs without bars once it is added to the home screen.
  const fsEl = function () { return document.fullscreenElement || document.webkitFullscreenElement || null; };
  const fsCan = function () { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); };
  const fsApp = function () { return !!(navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches)); };
  function fsEnter() {
    const d = document.documentElement;
    try {
      const r = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen();
      if (r && r.catch) r.catch(function () { /* refused, e.g. without a tap */ });
    } catch (e) { /* refused */ }
  }
  function fsExit() {
    try {
      const r = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen && document.webkitExitFullscreen();
      if (r && r.catch) r.catch(function () {});
    } catch (e) { /* not in full screen */ }
  }
  function fsToggle() {
    if (fsEl()) { fsExit(); return; }
    if (fsCan()) { fsEnter(); return; }
    toast('Auf dem iPhone: unten auf «Teilen» tippen, dann «Zum Home-Bildschirm». Von dort startet Grenzland ohne Leisten.', 6500);
  }
  function fsShow() {
    const b = $('bFull'), on = !!fsEl();
    b.hidden = fsApp();
    b.innerHTML = svg(on ? 'fullx' : 'full', 18);
    b.setAttribute('aria-label', on ? 'Vollbild verlassen' : 'Vollbild');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function clock(sec) {
    sec = Math.max(0, Math.floor(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  // New HTML into an element, only what is different (27.12.2026 for the page «Wirtschaft»; 31.12.2026 for every panel that
  // is written anew while it is open, Lenno: «die Knöpfe oben gehen nicht»). Before, a panel whose numbers changed was
  // thrown away and built again, and a click that began on the old button and ended on the new one was lost
  function morph(a, b) {
    let x = a.firstChild, y = b.firstChild;
    while (y) {
      const ny = y.nextSibling;
      if (!x) a.appendChild(y);
      else {
        const nx = x.nextSibling;
        if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) a.replaceChild(y, x);
        else if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; }
        else {
          for (const t of Array.from(x.attributes)) if (!y.hasAttribute(t.name) && !(t.name === 'open' && x.nodeName === 'DETAILS')) x.removeAttribute(t.name);
          for (const t of Array.from(y.attributes)) if (x.getAttribute(t.name) !== t.value) x.setAttribute(t.name, t.value);
          if (x.nodeName === 'CANVAS' || x.innerHTML !== y.innerHTML) morph(x, y);
        }
        x = nx;
      }
      y = ny;
    }
    while (x) { const n = x.nextSibling; a.removeChild(x); x = n; }
  }
  function put(el, html) {
    if (el.dataset.html === html) return false;
    if (!el.firstChild) el.innerHTML = html; else { const t = document.createElement('div'); t.innerHTML = html; morph(el, t); }
    el.dataset.html = html; return true;
  }
  const LIVE = ['info', 'fleet', 'gold', 'unis'];
  function openModal(html, kind) {
    // a window that writes itself anew while it is open: only what changed, the click and the place stay (31.12.2026)
    if (kind === modalKind && !$('modal').hidden && LIVE.indexOf(kind) >= 0) { const t = document.createElement('div'); t.innerHTML = html; morph($('modalCard'), t); return; }
    if (kind !== 'res') $('modalCard').classList.remove('resCard');
    $('modalCard').classList.remove('techWide');
    $('modalCard').innerHTML = html; $('modalCard').dataset.html = kind === 'res' ? html : '';
    $('modalCard').scrollTop = 0;
    $('modal').hidden = false;
    modalKind = kind;
  }
  function closeModal() {
    $('modal').hidden = true;
    $('modalCard').classList.remove('resCard'); $('modalCard').dataset.html = '';
    if ((modalKind === 'menu' || modalKind === 'settings' || modalKind === 'help') && !mp) setPaused(false);
    modalKind = '';
  }
  function setPaused(v) {
    paused = v;
    $('bPause').innerHTML = svg(v ? 'play' : 'pause', 18);
    $('bPause').setAttribute('aria-label', v ? 'Weiter' : 'Pause');
  }
  function press(box, el) {
    for (const b of box.children) b.setAttribute('aria-pressed', b === el ? 'true' : 'false');
  }

  // ---------- start screen ----------
  // 25.12.2026 (Lenno: «on main, but with a switch, to test first»): «Rework» is off until it is chosen here
  function showStart() {
    const mapCard = function (id, name, note) {
      return '<button type="button" class="mapc" data-id="' + id + '" aria-pressed="' + (id === cfg.map) + '"><canvas width="132" height="84" data-thumb="' + id + '"></canvas><b>' + esc(name) + '</b><small>' + esc(note) + '</small></button>';
    };
    const check = function (id, label, on) {
      return '<label class="check" for="' + id + '"><input id="' + id + '" type="checkbox"' + (on ? ' checked' : '') + '>' + label + '</label>';
    };
    let h = '<h1>Grenzland <small>' + (RES ? PIX ? 'Rohstoffe – Pixel' : 'Rohstoffe' : 'Version 2.1') + '</small></h1>';
    h += joinCode ? '<p>Du wurdest in den Raum <b class="code">' + esc(joinCode) + '</b> eingeladen. Wähle Name und Farbe.</p>' : (RES ? '<p>Jedes Land hat Rohstoffe zum Abbauen und eine eigene Ware für Fabriken. Zoome in ein Land oder klicke es an, um zu sehen, was es dort gibt. Gilt auf den Karten «Erde» und «Erde (leicht)».</p>' : '<p>Erobere die Karte, allein oder mit Freunden.</p>');
    h += '<div class="field"><label for="fName">Dein Name</label><input id="fName" type="text" maxlength="18" autocomplete="off" value="' + esc(cfg.name) + '"></div>';
    if (PIX && G.Flaggen) h += '<div class="field" id="fFlagBox"' + (cfg.rework ? '' : ' hidden') + '><div class="lab">Deine Flagge</div><div id="fFlag">' + flagField() + '</div></div>';
    h += '<div class="field"><div class="lab">Farbe</div><div class="swatches" id="fColor">' + COLORS.map(function (c, i) {
      return '<button type="button" class="sw" data-i="' + i + '" aria-label="Farbe ' + (i + 1) + '" aria-pressed="' + (i === cfg.color) + '" style="background:rgb(' + c.join(',') + ')"></button>';
    }).join('') + '</div></div>';
    if (joinCode) {
      h += '<div class="goes">' + goRow('fJoin', 'people', 'Beitreten', 'Raum ' + esc(joinCode), true) + goRow('fSolo', 'sword', 'Lieber allein spielen', 'Eigene Karte und Regeln wählen', false) + '</div>';
    } else {
      h += '<div class="field" id="fMap"><div class="lab">Karte · Erde</div><div class="maprow">' + MAPS.map(function (m) {
        return mapCard(m.id, m.name, m.half ? 'Weniger Speicher · ' + m.nations.length + ' Nationen' : m.v === 2 ? 'Die grosse Karte · ' + m.nations.length + ' Nationen' : m.nations.length + ' Nationen');
      }).join('') + '</div></div>';
      // the makers of the data the Earth is built from ask to be named
      h += '<p class="credit">Kartendaten der Erde: Natural Earth · Global Map (Höhe, Bodenbedeckung, Wald) © Geospatial Information Authority of Japan, Chiba University and Collaborating Organizations</p>';
      h += '<div class="field"><div class="lab">Spielmodus</div><div class="seg" id="fMode" style="grid-template-columns:repeat(' + MODES.length + ',1fr)">' + MODES.map(function (m) {
        return '<button type="button" data-id="' + m[0] + '" aria-pressed="' + (m[0] === cfg.mode) + '">' + m[1] + '</button>';
      }).join('') + '</div><p class="hint" id="fModeNote">' + MODES.find(function (m) { return m[0] === cfg.mode; })[2] + '</p></div>';
      if (RES && G.attachMarket) {
        const eNow = isMarkt() ? 'markt' : 'vorkommen';
        h += '<div class="field"><div class="lab">Wirtschaft</div><div class="seg" id="fEcon">' + ECON.map(function (k) {
          return '<button type="button" data-id="' + k[0] + '" aria-pressed="' + (k[0] === eNow) + '">' + k[1] + '</button>';
        }).join('') + '</div><p class="hint" id="fEconNote">' + ECON.find(function (k) { return k[0] === eNow; })[2] + '</p></div>';
      }
      const kNow = cfg.kampf === 'grenzen' ? 'grenzen' : 'grenzland';
      h += '<div class="field"><div class="lab">Kampfsystem</div><div class="seg" id="fKampf">' + KAMPF.map(function (k) {
        return '<button type="button" data-id="' + k[0] + '" aria-pressed="' + (k[0] === kNow) + '">' + k[1] + '</button>';
      }).join('') + '</div><p class="hint" id="fKampfNote">' + KAMPF.find(function (k) { return k[0] === kNow; })[2] + '</p></div>';
      h += '<div class="field"><div class="lab">Schwierigkeit</div><div class="seg" id="fDiff">' + G.DIFF_NAMES.map(function (n, i) {
        return '<button type="button" data-i="' + i + '" aria-pressed="' + (i === cfg.diff) + '">' + n + '</button>';
      }).join('') + '</div></div>';
      h += '<div class="field"><label for="fBots">Bots <b id="fBotsVal">' + Math.max(0, cfg.bots) + '</b></label><input id="fBots" type="range" min="0" max="600" step="10" value="' + Math.max(0, cfg.bots) + '"></div>';
      h += '<div class="field"><div class="lab">Optionen</div><div class="checks">' + check('fNations', 'Nationen', cfg.nations) +
        check('fInstant', 'Sofort bauen', cfg.instant) + check('fGold', 'Unendlich Gold', cfg.gold) + check('fTroops', 'Unendlich Truppen', cfg.troops) + check('fTech', 'Alle Forschung', cfg.tech) +
        (PIX ? check('fMat', 'Chips', cfg.chip !== false) + check('fSupply', 'Nachschub über Schienen', cfg.sup !== false) : '') + '</div></div>';   // (1.1.2027: chips are on at first)
      // three ways to play, as rows: the free game (with the settings above), the levels, a room for friends
      const lv = G.Feldzug ? G.Feldzug.summary() : null;
      const mapName = (function () { const m = MAPS.find(function (x) { return x.id === cfg.map; }); return m ? m.name : MAPS[0].name; })();
      h += '<div class="goes">' + goRow('fStart', 'sword', 'Spiel starten', esc(mapName) + ' · ' + G.DIFF_NAMES[cfg.diff] + (MODE_TAG[cfg.mode] || '') + (isMarkt() ? ' · Markt' : ''), true);
      if (lv) h += goRow('fCamp', 'flag', 'Levels', lv.n ? 'Level ' + lv.n + ' · ' + esc(lv.name) + ' · ' + lv.stars + ' von ' + lv.max + ' Sternen' : 'Alle Lern-Levels geschafft · ' + lv.stars + ' von ' + lv.max + ' Sternen', false);
      const nw = G.Neuheiten ? G.Neuheiten.summary() : null;
      if (nw) h += goRow('fNews', 'star', 'Änderungen', (nw.fresh ? nw.fresh + ' neu' : nw.count + ' Änderungen') + ' · zuletzt: ' + esc(nw.newest.title), false);
      h += goRow('fHost', 'people', 'Mit Freunden spielen', 'Raum öffnen und Link teilen', false) + '</div>';
    }
    h += '<button class="linkb" id="fHelp" type="button">So wird gespielt</button><button class="linkb" id="fSet" type="button">Einstellungen</button>';
    openModal(h, 'start');
    if ($('fFlag')) flagBind($('fFlag'));
    $('fColor').addEventListener('click', function (e) {
      const b = e.target.closest('.sw');
      if (b) { cfg.color = +b.dataset.i; press(this, b); }
    });
    $('fHelp').addEventListener('click', function () { readForm(); showHelp(true); });
    $('fSet').addEventListener('click', function () { readForm(); showSettings('start'); });
    if (joinCode) {
      $('fJoin').addEventListener('click', function () { readForm(); openRoom(false); });
      $('fSolo').addEventListener('click', function () { readForm(); joinCode = ''; showStart(); });
      return;
    }
    $('fMap').addEventListener('click', function (e) {
      const b = e.target.closest('.mapc');
      if (!b) return;
      cfg.map = b.dataset.id; goSub();
      for (const c of this.querySelectorAll('.mapc')) c.setAttribute('aria-pressed', c === b ? 'true' : 'false');
      previewMap(cfg.map);
    });
    drawThumbs();
    const cur = $('fMap').querySelector('.mapc[aria-pressed=true]');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    $('fMode').addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      if ((b.dataset.id === 'pixel') !== PIX) {      // the other version: its own page
        cfg.mode = b.dataset.id; saveCfg();
        location.href = (PIX ? 'index.html' : 'pixel.html') + location.search;
        return;
      }
      cfg.mode = b.dataset.id; press(this, b); goSub();
      $('fModeNote').textContent = MODES.find(function (m) { return m[0] === cfg.mode; })[2];
    });
    if ($('fEcon')) $('fEcon').addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      cfg.econ = b.dataset.id; press(this, b); saveCfg(); goSub();
      $('fEconNote').textContent = ECON.find(function (k) { return k[0] === cfg.econ; })[2];
    });
    $('fKampf').addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      cfg.kampf = b.dataset.id; press(this, b); saveCfg();
      $('fKampfNote').textContent = KAMPF.find(function (k) { return k[0] === cfg.kampf; })[2];
    });
    $('fDiff').addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (b) { cfg.diff = +b.dataset.i; press(this, b); } goSub();
    });
    $('fBots').addEventListener('input', function () { botsTouched = true; cfg.bots = +this.value; $('fBotsVal').textContent = this.value; });
    $('fStart').addEventListener('click', function () {
      if (!fsEl() && fsCan() && !fsApp() && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) fsEnter();
      startGame();
    });
    $('fHost').addEventListener('click', function () { readForm(); openRoom(true); });
    function goSub() {
      const m = MAPS.find(function (x) { return x.id === cfg.map; });
      $('fStart').querySelector('small').textContent = (m ? m.name : MAPS[0].name) + ' · ' + G.DIFF_NAMES[cfg.diff] + (MODE_TAG[cfg.mode] || '') + (isMarkt() ? ' · Markt' : '');
    }
    if ($('fCamp')) $('fCamp').addEventListener('click', function () { readForm(); G.Feldzug.open(); });
    if ($('fNews')) $('fNews').addEventListener('click', function () { readForm(); G.Neuheiten.open(); });
  }
  // A way to start, as a row with an icon, a title and a line under it (the start screen and the level screen)
  function goRow(id, icon, title, sub, main) {
    return '<button type="button" class="go' + (main ? ' main' : '') + '" id="' + id + '"><span class="gi">' + svg(icon, 22) + '</span>' +
      '<span class="gt"><b>' + title + '</b><small>' + sub + '</small></span><span class="gc">' + svg('chev', 18) + '</span></button>';
  }
  // The flag beside the name (27.12.2026, pixel version): a country's or one's own, put together from a pattern, three
  // colours and a sign (src/06v_flaggen.js). It is shown at once and kept with the other settings.
  let flagOpen = '', flagFind = '';
  const LANDS = (function () { let n = null; return function () { if (!n && G.Flaggen) { let R = null; try { R = new Intl.DisplayNames(['de'], { type: 'region' }); } catch (e) { /* no names */ } n = G.Flaggen.codes.map(function (c) { let t = c; try { if (R) t = R.of(c) || c; } catch (e) { /* its letters */ } return [c, c === 'XK' ? 'Kosovo' : t]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'de'); }); } return n || []; }; })();
  function flagList() {
    const q = flagFind.trim().toLowerCase(), L = LANDS().filter(function (l) { return !q || l[1].toLowerCase().indexOf(q) >= 0 || l[0].toLowerCase() === q; });
    return L.length ? L.map(function (l) { return '<button type="button" data-flag="' + l[0] + '" title="' + esc(l[1]) + '" aria-label="' + esc(l[1]) + '" aria-pressed="' + (cfg.flag === l[0]) + '">' + G.Flaggen.html(l[0], 21) + '</button>'; }).join('') : '<p class="hint">Kein Land gefunden.</p>';
  }
  function flagField() {
    const F = G.Flaggen, own = cfg.flag[0] === '~', o = own ? cfg.flag : cfg.flagOwn, tab = function (id, t) { return '<button type="button" class="flbtn" data-ftab="' + id + '" aria-pressed="' + (flagOpen === id) + '">' + t + '</button>'; };
    let h = '<div class="flrow">' + F.html(cfg.flag, 36) + '<div class="chips">' + tab('land', 'Land wählen') + tab('own', 'Eigene machen') + '<button type="button" class="flbtn" data-frand="1">Zufall</button></div></div>';
    if (flagOpen === 'land') h += '<input id="fFind" type="text" placeholder="Land suchen" autocomplete="off" aria-label="Land suchen" value="' + esc(flagFind) + '"><div class="flgrid" id="fLands">' + flagList() + '</div>';
    if (flagOpen === 'own') {
      const set = function (i, v) { return o.slice(0, i) + v + o.slice(i + 1); }, pics = function (i, keys, name) { return '<div class="lab2 lab">' + name + '</div><div class="flgrid low">' + keys.map(function (k) { const c = set(i, k); return '<button type="button" data-flag="' + c + '" aria-label="' + name + ' ' + k + '" aria-pressed="' + (c === o) + '">' + F.html(c, 21) + '</button>'; }).join('') + '</div>'; };
      const cols = function (i, name) { return '<div class="flcol"><i>' + name + '</i>' + Object.keys(F.COL).map(function (k) { return '<button type="button" class="flsw" data-flag="' + set(i, k) + '" aria-label="' + name + ' ' + k + '" aria-pressed="' + (o[i] === k) + '" style="background:' + F.COL[k] + '"></button>'; }).join('') + '</div>'; };
      const used = F.PATTERNS[o[1]];
      h += pics(1, Object.keys(F.PATTERNS), 'Muster') + '<div class="lab2 lab">Farben</div>' + cols(2, '1') + (/b/.test(used) ? cols(3, '2') : '') + (/c/.test(used) ? cols(4, '3') : '') + pics(5, Object.keys(F.SIGNS), 'Zeichen') + (o[5] !== 'x' ? cols(6, '★') : '');
    }
    return h;
  }
  function flagBind(el) {
    const show = function () { const old = el.querySelectorAll('.flgrid'), at = Array.from(old).map(function (q) { return q.scrollTop; }); el.innerHTML = flagField(); el.querySelectorAll('.flgrid').forEach(function (q, i) { if (at[i]) q.scrollTop = at[i]; }); };
    const take = function (c) { cfg.flag = c; if (c[0] === '~') cfg.flagOwn = c; saveCfg(); };
    el.addEventListener('click', function (e) {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ftab) { flagOpen = flagOpen === b.dataset.ftab ? '' : b.dataset.ftab; if (flagOpen === 'own' && cfg.flag[0] !== '~') take(cfg.flagOwn); show(); }
      else if (b.dataset.frand) { take(G.Flaggen.random()); show(); }
      else if (b.dataset.flag) { take(b.dataset.flag); show(); }
    });
    el.addEventListener('input', function (e) { if (e.target.id === 'fFind') { flagFind = e.target.value; $('fLands').innerHTML = flagList(); } });
  }
  function readForm() {
    cfg.name = ($('fName').value || '').trim() || 'Spieler';
    if ($('fNations')) {
      cfg.nations = $('fNations').checked; cfg.instant = $('fInstant').checked;
      cfg.gold = $('fGold').checked; cfg.troops = $('fTroops').checked; cfg.tech = $('fTech').checked;
      if ($('fMat')) { cfg.chip = $('fMat').checked; cfg.sup = $('fSupply').checked; }
      cfg.bots = +$('fBots').value;
      if ($('fFog')) cfg.fog = $('fFog').checked;   // (no box any more since 27.12.2026, the fog is always on)   // 15.12.2026 (plan 2, step 3): option «Nebel», pixel version only
    }
    if (!botsTouched) { const keep = cfg.bots; cfg.bots = -1; saveCfg(); cfg.bots = keep; } else saveCfg();
  }

  // ---------- playing together: the room before the game ----------
  function myId() {
    let id = '';
    try { id = sessionStorage.getItem('grenzland.id') || ''; } catch (e) { /* storage may be unavailable */ }
    if (!id) { id = Math.random().toString(36).slice(2, 12); try { sessionStorage.setItem('grenzland.id', id); } catch (e) { /* ignore */ } }
    return id;
  }
  function roomLink() {
    const u = new URL(location.href);
    u.search = ''; u.hash = '';
    u.searchParams.set('raum', mp.code);
    const r = new URLSearchParams(location.search).get('relay');
    if (r) u.searchParams.set('relay', r);
    return u.toString();
  }
  function openRoom(host) {
    lobbyNote = '';
    const me = { id: myId(), name: cfg.name, color: cfg.color, flag: PIX ? cfg.flag : '' };
    mp = new G.Session(host, me, {
      lobby: function () { if (modalKind === 'lobby') renderLobby(); },
      status: function (text, fatal) {
        lobbyNote = text;
        if (modalKind === 'lobby') renderLobby(); else if (text && game) addMsg(text, fatal ? 'bad' : 'warn');
      },
      start: startMp,
      desync: function () { if (game) addMsg('Die Spielstände der Geräte weichen voneinander ab. Am besten startet ihr eine neue Runde.', 'bad'); },
      lost: function (text) { if (game) quitGame(); else { leaveRoom(); showStart(); previewMap(cfg.map); } toast(text); },
      paused: function (v) { setPaused(v); if (game) addMsg(v ? 'Der Gastgeber hat pausiert' : 'Weiter geht es', 'info'); },
      fast: fastChanged
    });
    openModal('', 'lobby');
    renderLobby();
    if (host) mp.create(); else mp.join(joinCode);
  }
  function leaveRoom() {
    if (mp) { mp.close(); mp = null; }
    turnLeft = 0;
    $('bPause').hidden = false; showSpeed();
  }
  function renderLobby() {
    if (!mp) return;
    let h = '<h2>' + (mp.code && (mp.host ? mp.up : true) ? 'Raum <span class="code">' + esc(mp.code) + '</span>' : 'Raum wird geöffnet') + '</h2>';
    if (mp.host && mp.up) {
      h += '<p>Schick diesen Link an deine Mitspieler. Wer ihn öffnet, landet in diesem Raum.</p>';
      h += '<div class="linkrow"><input id="lLink" type="text" readonly value="' + esc(roomLink()) + '"><button class="tb" id="lCopy" type="button" aria-label="Link kopieren">' + svg('copy', 18) + '</button></div>';
      if (navigator.share) h += '<button class="btn ghost" id="lShare" type="button">Link teilen</button>';
    } else if (!mp.host) h += '<p>Der Gastgeber startet das Spiel, sobald alle da sind.</p>';
    if (lobbyNote) h += '<p class="notes">' + esc(lobbyNote) + '</p>';
    if (mp.players.length) {
      h += '<div class="lab top">Im Raum · ' + mp.players.length + '</div><div class="plist">' + mp.players.map(function (p, i) {
        return '<div><span class="dot" style="background:rgb(' + COLORS[p.color % 6].join(',') + ')"></span>' + (p.flag ? G.flagOf(G.flagOk(p.flag)) + ' ' : '') + esc(p.name) +
          (i === 0 ? '<i>Gastgeber</i>' : '') + (p.id === mp.me.id ? '<i>du</i>' : '') + '</div>';
      }).join('') + '</div>';
    }
    if (mp.host) {
      const m = MAPS.find(function (x) { return x.id === cfg.map; });
      h += '<p>' + esc(m ? m.name : MAPS[0].name) + ' · ' + G.DIFF_NAMES[cfg.diff] + ' · ' + Math.max(0, cfg.bots) + ' Bots' + (cfg.nations ? ' · Nationen' : '') + '</p>';
      h += '<button class="btn" id="lStart" type="button"' + (mp.up ? '' : ' disabled') + '>' + (mp.players.length > 1 ? 'Spiel starten' : 'Allein starten') + '</button>';
    }
    h += '<button class="btn ghost" id="lLeave" type="button">' + (mp.host ? 'Raum schliessen' : 'Verlassen') + '</button>';
    $('modalCard').innerHTML = h;
    $('lLeave').addEventListener('click', function () { leaveRoom(); showStart(); });
    if ($('lCopy')) $('lCopy').addEventListener('click', function () {
      const el = $('lLink');
      el.select();
      const done = function () { toast('Link kopiert'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.value).then(done, function () { toast('Halte den Link gedrückt, um ihn zu kopieren'); });
      else { try { document.execCommand('copy'); done(); } catch (e) { toast('Halte den Link gedrückt, um ihn zu kopieren'); } }
    });
    if ($('lShare')) $('lShare').addEventListener('click', function () {
      navigator.share({ title: 'Grenzland', text: 'Spiel mit mir Grenzland', url: roomLink() }).catch(function () { /* closed */ });
    });
    if ($('lStart')) $('lStart').addEventListener('click', function () {
      this.disabled = true;
      mp.begin({
        seed: (Math.random() * 2e9) | 0, map: cfg.map, mapSeed: (Math.random() * 2e9) | 0,
        diff: cfg.diff, bots: Math.max(0, cfg.bots), nations: cfg.nations, lang: isLang(), zellen: !!cfg.zellen && isLang(), rework: PIX && !!cfg.rework, mat: cfg.chip !== false, supply: cfg.sup !== false, res: RES, markt: isMarkt(), pixel: PIX, fog: !PIX || cfg.fog !== false, opts: playOpts(cfg)
      });
    });
  }
  function startMp(m) {
    const me = mp.index();
    turnLeft = 0;
    ladeOpen();
    loadMap(m.map, m.mapSeed, !!m.lang).then(function (map) {
      ladeSet(1, 0); lade.t0 = performance.now();
      begin(map, {
        seed: m.seed, difficulty: m.diff, bots: m.bots, nations: m.nations, lang: !!m.lang, zellen: !!m.zellen && !!m.lang, rework: !!m.rework, mat: !!m.mat, supply: !!m.supply, pixel: !!m.pixel, fog: m.fog !== false, res: !!m.res, markt: !!m.markt, kampf: m.opts ? m.opts.kampf : 'grenzland', pfeile: true, bahn: true, hafen: true, spawnTicks: 300, autoSpawn: true, me: me
      }, m.players.map(function (p) { return { name: p.name, color: COLORS[p.color % 6], flag: p.flag }; }));
      mpSpeed = mp.fast; showSpeed(); $('bPause').hidden = !mp.host;
      addMsg(m.players.length > 1 ? m.players.length + ' Spieler sind dabei. Wählt eure Startpunkte.' : 'Du bist allein im Raum.', 'info');
    }).catch(function (e) { ladeClose(); toast(e.message); });
  }

  // Small pictures of every map for the picker.
  const THUMB = [[38, 88, 140], [150, 200, 116], [196, 184, 138], [228, 230, 236]];
  function paintThumb(cv, cls, w, h) {
    const x = cv.getContext('2d'), tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const tx = tmp.getContext('2d'), img = tx.createImageData(w, h), d = img.data;
    for (let i = 0; i < w * h; i++) {
      const c = THUMB[cls[i]];
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    tx.putImageData(img, 0, 0);
    x.fillStyle = 'rgb(38,88,140)'; x.fillRect(0, 0, cv.width, cv.height);
    const k = Math.min(cv.width / w, cv.height / h);
    x.imageSmoothingEnabled = true;
    x.drawImage(tmp, (cv.width - w * k) / 2, (cv.height - h * k) / 2, w * k, h * k);
  }
  function drawThumbs() {
    for (const cv of document.querySelectorAll('canvas[data-thumb]')) {
      const id = cv.dataset.thumb;
      if (MAPS.find(function (m) { return m.id === id; }).thumb) {
        // the Earth brings its own little picture
        const def = MAPS.find(function (m) { return m.id === id; }), img = new Image(), x = cv.getContext('2d');
        img.onload = function () {
          x.fillStyle = 'rgb(38,88,146)'; x.fillRect(0, 0, cv.width, cv.height);
          const k = Math.min(cv.width / img.width, cv.height / img.height);
          x.imageSmoothingEnabled = true;
          x.drawImage(img, (cv.width - img.width * k) / 2, (cv.height - img.height * k) / 2, img.width * k, img.height * k);
        };
        img.src = 'data:image/png;base64,' + def.thumb;
      } else {
        const def = MAPS.find(function (m) { return m.id === id; }), img = new Image();
        img.onload = function () {
          const w = Math.round(def.w / 6), h = Math.round(def.h / 6), c = document.createElement('canvas');
          c.width = w; c.height = h;
          const x = c.getContext('2d', { willReadFrequently: true });
          x.drawImage(img, 0, 0, w, h);
          const d = x.getImageData(0, 0, w, h).data, cls = new Uint8Array(w * h);
          for (let i = 0; i < cls.length; i++) cls[i] = Math.round(d[i * 4] / 85);
          paintThumb(cv, cls, w, h);
        };
        img.src = 'data:image/png;base64,' + def.png;
      }
    }
  }

  function helpHtml() {
    return '<h2>So wird gespielt</h2><ul class="help">' +
      '<li><b>Start:</b> Tippe auf freies Land. Damit wählst du deinen Startpunkt, und das Spiel beginnt sofort.</li>' +
      '<li><b>Angreifen:</b> Tippe auf Land oder auf einen Gegner neben deinem Gebiet und dann auf <b>Angreifen</b>. Der Regler unten legt fest, wie viele Truppen du schickst.</li>' +
      '<li><b>Truppen:</b> Sie wachsen von selbst, am schnellsten bei gut 40 % des Limits. Mehr Land und Städte heben das Limit.</li>' +
      '<li><b>Gold:</b> Kommt laufend dazu, ausserdem durch Handel und Eroberungen. Damit baust du Städte, Häfen, Fabriken, Verteidigung und Raketen.</li>' +
      '<li><b>Fabriken:</b> Eine Fabrik verbindet sich per Gleis mit Städten, Häfen und Fabriken in der Nähe. Jeder Zug bringt an jedem Bahnhof Gold, bei Handelspartnern sogar mehr.</li>' +
      '<li><b>Übers Wasser:</b> Tippe auf ein fremdes Ufer und schicke ein <b>Boot</b>. Höchstens drei sind gleichzeitig unterwegs.</li>' +
      '<li><b>Allianzen:</b> Verbündete greifen sich zehn Minuten lang nicht an. Wer eine Allianz bricht, ist 30 Sekunden lang leichter zu erobern.</li>' +
      '<li><b>Einkreisen:</b> Wer ganz von einem Gegner umschlossen ist, wird sofort übernommen.</li>' +
      (G.Rework && G.Rework.on && game && game.eco ? '<li><b>Sieg:</b> Wer 25 % des Landes hält, gewinnt. Wird die Wirtschaft der Welt gross, beginnt die Schlussphase: Der nötige Anteil sinkt langsam bis 8 %, und neue Modelle, Träger und Atombomben werden billiger. Die Zahl steht über der Rangliste.</li><li><b>Geld:</b> Am Anfang ist es knapp: erst Bots, Städte und Fabriken. Danach lohnt sich Forschung in Städte, Industrie und Handel, sie vermehrt alles, was du schon hast.</li><li><b>Handel stören:</b> Fenster «Handel», «Druck»: Seewege mit Schiffen sperren, Sanktionen ausrufen.</li><li><b>Radar:</b> sieht über See fast doppelt so weit, und die Flugabwehr in seinem Kreis schiesst weiter. Das Radarschiff schaut von der Küste ins Land.</li>' : '<li><b>Sieg:</b> Wer 80 % des Landes hält, gewinnt.</li>') +
      '<li><b>Bots:</b> Kleine Reiche mit langen Namen. Ihr Land ist grau. Sie bauen nichts, nehmen sich ein Stück freies Land und wehren sich kaum. Angreifen tun sie nur, wer viel weniger Truppen hat als sie selbst, und auch dann nur langsam. Wer eines erobert, bekommt sein Gold und eine Prämie.</li>' +
      '<li><b>Ausbauen:</b> Tippe auf ein eigenes Gebäude und dann auf <b>Ausbau</b>. Jede Stufe macht es stärker, bis Stufe 5.</li>' +
      '<li><b>Bomben:</b> Wähle im Baumenü eine Bombe. Die Karte zeigt dann die Flugbahn, den Einschlag, den Radius und die Reichweite jeder Flugabwehr. Erst <b>Abfeuern</b> startet sie.</li>' +
      '<li><b>Marschflugkörper:</b> Günstig, schnell und genau. Er zerstört Gebäude in einem kleinen Umkreis, hinterlässt kein verstrahltes Land und wird nur selten abgefangen. Gut, um zuerst die Flugabwehr auszuschalten.</li>' +
      '<li><b>Mit Freunden:</b> <b>Mit Freunden spielen</b> öffnet einen Raum. Schick den Link weiter, dann spielt ihr auf derselben Karte.</li>' +
      '<li><b>Schiffe:</b> Handelsschiffe fahren Gold von Hafen zu Hafen, beide Häfen verdienen daran. Ein <b>Kriegsschiff</b> nimmt fremde Schiffe ein, mit deren Besitzer du keine Allianz hast: Handelsschiffe samt Gold, Boote samt der Hälfte der Truppen, und besiegte Kriegsschiffe wechseln die Seite. Ein beschädigtes Kriegsschiff erholt sich langsam, solange ein eigener Hafen in der Nähe ist; unter 75 % fährt es von selbst zum nächsten eigenen Hafen und wird dort schnell repariert (je höher die Hafenstufe, desto schneller).</li>' +
      '<li><b>Züge:</b> Pro Bahnhof gibt es 10K Gold, bei Handelspartnern 25K für beide, bei Verbündeten 35K für beide. Ab dem zehnten Bahnhof einer Fahrt sinkt der Betrag um 5K pro Halt, aber nie unter 5K.</li>' +
      '<li><b>Ausbauen:</b> Tippe auf eines deiner Gebäude, dann öffnet sich gleich die Ausbaukarte mit drei Knöpfen: eine Stufe, fünf Stufen oder so viele, wie dein Gold reicht. Alle Gebäude gehen bis Stufe 100. Jede Stufe kostet so viel wie ein weiteres Gebäude derselben Art (Stadt: 125K, 250K, 500K, danach je 1M) und bringt bei Städten +25K Truppen-Limit. </li>' +
      '<li><b>Eroberung:</b> Wer ein Reich ganz einnimmt, bekommt dessen Gold (bei Mitspielern die Hälfte) und dazu eine Prämie nach Landgrösse: 60 Gold für jedes Feld, das das Reich zu seiner grössten Zeit hatte. Bots bringen zusätzlich 25K. Die Summe steht in der Spieler-Info.</li>' +
      '<li><b>Maus:</b> Ein Klick auf fremdes oder freies Land greift an (die ganze Front, mit dem Anteil vom Regler), ein Klick auf ein eigenes Gebäude öffnet seine Karte. Ziehen verschiebt die Karte, der Rechtsklick öffnet das Kreismenü. Fährst du über ein fremdes Reich, steht oben, was es hat. Dunkleres Land: dort stehen mehr Truppen.</li>' +
      '<li><b>Tippen (Handy):</b> Ein Tipp auf freies Land oder auf einen Bot greift sofort an. Bei Nationen und Mitspielern öffnet sich das Menü, dort musst du auf Angreifen tippen. Läuft dein Angriff auf sie schon, schickt jeder weitere Tipp auf ihr Land sofort mehr Truppen. Lange drücken öffnet das Menü überall.</li>' +
      '<li><b>Karte:</b> Ziehen verschiebt, zwei Finger oder das Mausrad zoomen.</li>' +
      '</ul><h2 class="h3">Tastenkürzel</h2><p>Die Belegung ist die von OpenFront.</p><div class="keys">' +
      BUILD.map(function (b) { return '<span><kbd>' + b.key.toUpperCase() + '</kbd>' + plain(b.t) + '</span>'; }).join('') +
      '<span><kbd>G</kbd>Angreifen</span><span><kbd>B</kbd>Boot schicken</span><span><kbd>T</kbd><kbd>Y</kbd>Truppenanteil −/+ 10 %</span>' + (game && game.eco || PIX ? '<span>Rechts ins Land ziehen: Keil</span><span>Rechts der Grenze entlang ziehen: Stück Front</span>' : '<span>Rechts ziehen: Stoss vom Start zum Ziel</span><span><kbd>F</kbd>Keil oder Abschnitt</span>') + '<span>Mausrad beim Ziehen: Truppenanteil</span><span>Klick auf einen Pfeil: verstärken oder zurückziehen</span>' +
      '<span><kbd>K</kbd>Allianz anfragen</span><span><kbd>L</kbd>Allianz brechen</span><span><kbd>I</kbd>Spieler-Info</span>' +
      '<span><kbd>Q</kbd><kbd>E</kbd>Zoom −/+</span><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>Karte schieben</span><span><kbd>C</kbd>Zum eigenen Gebiet</span>' +
      '<span><kbd>P</kbd>Pause</span><span><kbd>,</kbd><kbd>.</kbd>Tempo −/+</span><span><kbd>Strg</kbd>+ Klick: Baumenü</span><span>Klick: Angreifen</span><span>Rechtsklick: Kreismenü</span><span><kbd>N</kbd>Aufstellung</span><span><kbd>V</kbd> halten: verdichten</span><span><kbd>Shift</kbd>+<kbd>V</kbd> halten: ausdünnen</span><span><kbd>Shift</kbd>+ Mausrad: Truppenanteil</span>' +
      '<span><kbd>Esc</kbd>Schliessen</span></div><p>Eine Bau-Taste zeigt das Gebäude oder die Bombe zuerst am Mauszeiger: in deiner Farbe, wenn es dort geht, rot, wenn nicht. Fehlt nur das Gold, bleibt der Preis stehen und wird rot; sonst steht der Grund dabei. Bei Bomben siehst du schon beim Zielen die Flugbahn vom Silo (rot, wo gegnerische Flugabwehr sie erreicht), den Sprengradius und die Reichweite jeder Flugabwehr: die gegnerische violett, deine eigene grün. Fliegt eine Bombe auf dein Land zu, wird die Reichweite deiner eigenen Flugabwehr ebenfalls eingeblendet. Ein Klick setzt es, mit gedrückter <kbd>Shift</kbd>-Taste mehrere hintereinander. Klickst du damit auf ein eigenes Gebäude derselben Art, wird es um eine Stufe ausgebaut; dieselbe Taste, <kbd>Esc</kbd> oder ein Rechtsklick legt es wieder weg.</p><p>Zusätzlich, weil es das in OpenFront nicht gibt: <kbd>U</kbd> baut das Gebäude unter dem Mauszeiger aus, <kbd>Shift</kbd> + <kbd>1</kbd>–<kbd>6</kbd> das nächste Gebäude dieser Art, <kbd>Enter</kbd> feuert im Zielmodus des Baumenüs die Bombe ab, <kbd>O</kbd> schaltet den Ton, die Leertaste pausiert ebenfalls.</p><p>' +
      'Befehle gelten für die Stelle unter dem Mauszeiger.</p>';
  }
  function showHelp(fromStart) {
    openModal(helpHtml() + '<button class="btn" data-act="' + (fromStart ? 'start' : 'resume') + '" type="button">' + (fromStart ? 'Zurück' : 'Weiterspielen') + '</button>', fromStart ? 'starthelp' : 'help');
  }

  // Plan 2, step 4 (15.12.2026, pixel version only): a loading screen at the start of a game, in the pixel
  // style, with the real progress: the map, the game (made by the host), the landscape's workers getting
  // their copy of the map and warming up (G.PixWorld.warm), so the first zoom after the start does not wait
  // for cold workers. At most LADE_MS for the last step, then the game shows in any case. Only at the start,
  // never while zooming; the start point chosen, the own land comes first without another one (prewarm).
  const LADE_MS = 20000, LADE_CALM = 5000, LADE_PHONE = 12000, LADE_STEPS = ['Karte wird geladen', 'Spiel wird aufgebaut', 'Landschaft wird vorbereitet'], lade = { on: false, t0: 0, raf: 0, demo: 0, calm: 0, fr: 0, full: 0 };
  function ladeOpen() {
    if (!PIX || typeof document === 'undefined') return;
    let el = $('lade');
    if (!el) {
      el = document.createElement('div'); el.id = 'lade';
      el.innerHTML = '<div class="ladeCard panel"><div class="ladePic"></div><b>Grenzland</b><div class="ladeBar"><i data-pct="0"></i></div><small></small></div>';
      $('app').appendChild(el);
    }
    const pic = el.querySelector('.ladePic');
    if (!pic.firstChild && G.PixDraw) { try { pic.innerHTML = G.PixDraw.iconImg(G.PixDraw.building('city', 3, true, 0), null, 128, 96); } catch (e) { /* no picture */ } }
    lade.on = true; lade.calm = 0; lade.full = 0; lade.t0 = performance.now(); el.hidden = false; ladeSet(0, 0);
  }
  function ladeSet(step, f) {
    const el = $('lade');
    if (!el || !lade.on) return;
    const pct = Math.round(100 * (step + Math.max(0, Math.min(1, f))) / LADE_STEPS.length), bar = el.querySelector('[data-pct]');
    bar.dataset.pct = pct; bar.style.width = Math.round(pct / 5) * 5 + '%';   // (in steps of 5 %, chunky as the pixels)
    el.querySelector('small').textContent = LADE_STEPS[Math.min(step, LADE_STEPS.length - 1)] + ' …';
  }
  function ladeClose() { lade.on = false; cancelAnimationFrame(lade.raf); clearTimeout(lade.demo); const el = $('lade'); if (el) el.hidden = true; }
  // for the scene of «Änderungen» (202): the screen once, its three steps in ms milliseconds
  function ladeDemo(ms) {
    if (!PIX) return;
    ladeOpen();
    const t0 = performance.now(), step = function () { const f = (performance.now() - t0) / ms * 3; if (f >= 3) { ladeClose(); return; } ladeSet(Math.floor(f), f % 1); lade.demo = setTimeout(step, 100); };
    step();
  }
  // the game shown: the workers warm up behind the screen, then it goes
  function ladeWarm() {
    if (!lade.on) return;
    const f = game && G.PixWorld && G.PixWorld.warm ? G.PixWorld.warm(game) : 1, now = performance.now();
    // 23.12.2026 (Blackout: «make the loading screen longer»): the screen goes only when the game also runs
    // calmly behind it: 25 frames in a row under 40 ms (the first ones build the graphics card's programs)
    // the landscape of the whole map too, on a strong device (G.PixWorld.stock)
    const st = f >= 1 && game && G.PixWorld && G.PixWorld.stock ? G.PixWorld.stock(game) : f >= 1 ? 1 : 0;
    if (st >= 1 && !lade.full) lade.full = now;   // (a slow device never runs calmly: LADE_CALM at most from here)
    lade.calm = st >= 1 && now - lade.fr < 40 ? lade.calm + 1 : 0; lade.fr = now;
    ladeSet(2, f * 0.1 + 0.85 * st + 0.05 * Math.min(1, lade.calm / 25));
    if (lade.calm >= 25 || !game || now - lade.t0 > (G.PixWorld && G.PixWorld.spark ? LADE_PHONE : LADE_MS) || (lade.full && now - lade.full > LADE_CALM)) { ladeClose(); return; }
    lade.raf = requestAnimationFrame(ladeWarm);
  }

  function startGame() {
    readForm();
    $('fStart').disabled = true; $('fStart').querySelector('small').textContent = 'Karte wird vorbereitet';
    ladeOpen();
    loadMap(cfg.map, undefined, isLang()).then(function (map) {
      ladeSet(1, 0); lade.t0 = performance.now();   // (the 5 s count from here: the map itself is not the workers')
      begin(map, {
        seed: (Math.random() * 2e9) | 0, difficulty: cfg.diff, bots: cfg.bots, nations: cfg.nations, lang: isLang(), res: RES, markt: isMarkt(), kampf: playOpts(cfg).kampf, pfeile: playOpts(cfg).pfeile, bahn: playOpts(cfg).bahn, hafen: playOpts(cfg).hafen,
        instantBuild: cfg.instant, infiniteGold: cfg.gold, infiniteTroops: cfg.troops, allTech: !!cfg.tech, zellen: !!cfg.zellen && isLang(), rework: PIX && !!cfg.rework, mat: cfg.chip !== false, supply: cfg.sup !== false, pixel: PIX, fog: !PIX || cfg.fog !== false
      }, { name: cfg.name, color: COLORS[cfg.color], flag: PIX ? cfg.flag : '' });
    }).catch(function (e) {
      ladeClose(); toast(e.message);
      $('fStart').disabled = false; $('fStart').querySelector('small').textContent = 'Nochmals versuchen';
    });
  }
  // A new game: made by the host (in the worker it takes a moment), then shown.
  function begin(map, opts, people) {
    if (host) host.stop();
    if (G.Rework) G.Rework.set(!!opts.rework);   // a room plays as its host chose, a scene as it needs; back in quitGame
    if (opts.markt && G.attachMarket && map.ctile) G.attachMarket(map);   // mode «Markt»: its plants travel with the map
    game = null;
    const h = host = G.Host(map, opts, people, function (why) {
      if (host !== h) return;
      ladeClose();
      toast('Das Spiel ist abgebrochen: ' + String(why).split('\n')[0]);
      quitGame();
    });
    h.onState = afterSteps;
    h.ready(function () { if (host === h) shown(map, opts); });
  }
  function shown(map, opts) {
    game = host.game; goldUnit();
    if (G.sparRun) G.sparRun(true);   // (phones: src/06b_gl.js)
    view.setMap(map); view.setGame(game); view.fit(false); view.reachKind = -1; view.hoverUnit = null;
    landC = 0; view.resSel = 0; view.resSigns = true; renderLand(); closeDigCard();
    if (!RES && opts.res) setTimeout(function () { addMsg('Dieser Raum spielt die Version «Rohstoffe». Öffne den Einladungslink, sonst läuft dein Spiel auseinander.', 'bad'); }, 50);
    $('statGold').classList.toggle('res', game.res);
    $('statGold').title = game.lang ? 'Antippen: woher dein Gold kommt' : '';
    if (RES && !game.res && !game.markt && !opts.level) setTimeout(function () { addMsg(opts.res || opts.markt ? 'Rohstoffe gibt es nur auf der Erde. Diese Runde läuft klassisch.' : 'Dieser Raum spielt ohne Rohstoffe.', 'info'); }, 50);
    if (G.Markt) G.Markt.shown(game);
    if (G.Welt) G.Welt.hide();
    if (G.Krieg) G.Krieg.reset();
    if (G.Pacht) G.Pacht.stop();
    view.cam.z = within(Math.max(view.cw / map.W, view.ch / map.H) * 0.5, view.cam.z, 4);
    $('modal').hidden = true; modalKind = '';
    $('hud').hidden = false; $('spawnBar').hidden = false; $('ctrl').hidden = true; $('lb').hidden = true; $('aimBar').hidden = true;
    netOn = false; stroke = null; netQueue.clear(); lastTile = -1; commitAt = -99; view.net.on = false; view.net.edit.clear(); view.net.w = 0; view.net.at = -1e9;
    $('peek').hidden = true; trainSeen = 0; shipSeen = 0; incAt = -99; incLog.length = 0; $('incLine').hidden = true; $('incLine').dataset.html = '';
    $('bTech').hidden = true; $('techFab').hidden = true; $('bNet').hidden = true; $('bNet').setAttribute('aria-pressed', 'false'); $('netBar').hidden = true; $('commit').textContent = ''; quick = null; $('brushBtns').hidden = true; syncBrushBtns(); showKeys(false);
    $('bRes').hidden = true;
    if (G.Spur) { G.Spur.reset(); G.Spur.show = !!(game.lv && game.lv.def && game.lv.def.spur); }   // round 14: the trade routes view, a scene may show it
    plans.length = 0; salvoList.length = 0; marches.length = 0; if (G.Schlag) G.Schlag.on = false; if (G.Einsatz) G.Einsatz.reset(); prepSent = ''; syncPlans();
    if (G.PlanView) { G.PlanView.reset(); $('bPlan').hidden = !(PIX && game.lang); $('bPlan').dataset.key = game.eco ? 'Leertaste' : 'M'; $('bPlan').title = game.eco ? 'Leertaste halten: Gelände, Raster, Namen, Gebäude' : ''; planToggle(false); }
    $('mPunkt').hidden = !game.punkt; setThrust(cfg.thrust);
    $('feedMsgs').innerHTML = ''; $('feedLive').innerHTML = ''; $('news').innerHTML = ''; chips.clear(); asks.clear(); outOpen = false;
    $('lbRows').innerHTML = ''; $('lbRows').dataset.html = ''; $('clock').textContent = '0:00';
    speed = 1; showSpeed(); acc = 0; stateAt = performance.now(); endShown = false; lbAt = liveAt = fitAt = -99; tradeAt = 0; aim = null;
    setPaused(false);
    view.placeNames();
    hudTick();
    uiBtns(); fitHud();
    if (lade.on) { if (opts.level) ladeClose(); else ladeWarm(); }
  }
  // Every order of the player goes through here: carried out at once when playing alone (in the
  // worker: as soon as it gets there, its answer comes back), sent to the host of the room when
  // playing together.
  function act(c) {
    if (!game) return;
    if (game.eco && G.Schlag && G.Schlag.take(c)) return;   // «Rework», plan mode: it goes on the plan (src/07n_schlag.js)
    if (mp) { mp.send(c); return; }
    const h = host;
    host.exec(game.human.id, c, function (why) { if (host === h && game) done(c, why); });
  }
  function done(c, why) {
    if (c.k === 'mesh' || c.k === 'even' || c.k === 'prep') return;
    if (why) { if (why === G.WAR_LOCK) toastLock(why); else toast(why); snd('deny'); return; }
    if (c.k === 'off' || c.k === 'op') { marches.length = 0; plans.length = 0; salvoList.length = 0; view.salvo = salvoList; prepSent = ''; syncPlans(); snd('attack'); }   // (only now: refused, everything stays planned)
    if (c.k === 'strike') snd(c.sea ? 'boat' : 'attack');
    else if (c.k === 'build') { if (c.u === UT.WARSHIP) snd('ship'); else if (c.u < UT.ATOM) snd('build'); }
    else if (c.k === 'up') snd('upgrade');
    else if (c.k === 'dig') snd(game.dg && game.dg.lv[c.d] > 1 ? 'upgrade' : 'build');
    else if (c.k === 'ship') snd('ship');
    else if (c.k === 'spawn') snd('tap');
    if (c.k === 'spawn') { view.flush(); view.placeName(game.human); hudTick(); }
    else if (c.say) toast(c.say);
    if (modalKind === 'info') renderInfo();
  }
  // The orders of one turn of the room, as entries for host.step; the own ones get their answer.
  function turnOrders(list) {
    const me = game.human ? game.human.id : 0, h = host, out = [];
    for (let i = 0; i < list.length; i++) {
      const id = list[i][0] | 0, c = list[i][1];
      out.push(id === me ? host.order(id, c, function (why) { if (host === h && game) done(c, why); }) : [id, c]);
    }
    return out;
  }
  function quitGame() {
    const wasLevel = !!(game && game.lv), wasShow = wasLevel && !!game.lv.def.show;
    ladeClose();
    if (G.sparRun) G.sparRun(false);
    if (host) { host.stop(); host = null; }
    if (G.Rework) G.Rework.set(cfg.rework);
    game = null; closeRadial(); $('sheet').hidden = true; if (view) view.selUnit = null; stopAim();
    $('hud').hidden = true;
    leaveRoom();
    G.Feldzug.hide(); G.Neuheiten.hide();
    if (wasShow) { G.Neuheiten.open(); return; }
    if (wasLevel) { G.Feldzug.open(); return; }
    showStart();
    previewMap(cfg.map);
  }

  // ---------- feed ----------
  // Messages: at most three at the bottom right, gone after 6 s; the same message again counts up
  // on the one already there instead of stacking (until 23.11.2026 up to four on the left, among
  // the attacks, each repeat a new line).
  function addMsg(text, cls, e) {
    const box = $('news');
    for (const el of box.children) {
      if (el.dataset.text !== text) continue;
      el.dataset.n = (+el.dataset.n || 1) + 1;
      el.lastChild.textContent = '×' + el.dataset.n;
      clearTimeout(el.timer); el.timer = setTimeout(function () { el.remove(); }, 6000);
      return;
    }
    const el = document.createElement('div');
    el.className = 'msg ' + (cls || 'info');
    el.dataset.text = text;
    el.appendChild(document.createTextNode(text)); el.appendChild(document.createElement('b'));
    if (e && e.u) { el.classList.add('go'); el.title = 'Zeigen'; el.addEventListener('click', function () { showUnit(e.q, e.u); el.remove(); }); }
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    el.timer = setTimeout(function () { el.remove(); }, 6000);
  }
  // a click on a warning: to the foreign plane it is about, its card open beside it (src/04za_abfang.js)
  function showUnit(q, id) {
    const p = game && game.players[q]; let u = null; if (p) for (const v of p.units) if (v.id === id && v.active) u = v;
    if (!u || (game.lang && G.fogHides && G.fogHides(game, u))) { toast('Nicht mehr zu sehen'); return; }
    const a = airAt(u); pinU = u; view.flyTo(a.x, a.y, Math.max(view.cam.z, 3)); if ($('hov')) $('hov').dataset.html = ''; shipCard(); snd('tap');
  }
  // «where is that?»: a click on the text of a request flies to the land it is about (27.12.2026)
  function showLand(p) {
    if (!game || !p || !p.alive || !p.nameSize) return;
    view.flyTo(p.nameX, p.nameY, within(26 / Math.max(1, p.nameSize) * 1.2, 1, 6)); snd('tap');
  }
  function addAsk(key, text, yes, no, onYes, onNo, who) {
    if (asks.has(key)) return;
    const el = document.createElement('div');
    el.className = 'msg ask';
    el.innerHTML = (who && PIX ? '<button type="button" class="where" title="Zeigen, wo das Land liegt">' + (who.flag ? G.flagOf(who.flag) + ' ' : '') + '<u>' + esc(text) + '</u>' + svg('target', 15) + '</button>' : '<span>' + esc(text) + '</span>') + '<div><button type="button" class="yes">' + yes + '</button>' + (no ? '<button type="button" class="no">' + no + '</button>' : '') + '</div>';
    if (who && PIX) el.querySelector('.where').addEventListener('click', function () { showLand(who); });
    el.querySelector('.yes').addEventListener('click', function () { dropAsk(key); onYes(); });
    if (no) el.querySelector('.no').addEventListener('click', function () { dropAsk(key); onNo(); });
    $('feedMsgs').appendChild(el);
    asks.set(key, el);
  }
  function dropAsk(key) {
    const el = asks.get(key);
    if (el) { el.remove(); asks.delete(key); }
  }
  function pump() {
    const ev = game.events, h = game.human;
    if (!ev.length) return;
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      if (e.k === 'msg') {
        addMsg(e.text, e.cls, e);
        if (e.cls === 'bad') snd('bad', 0.6); else if (e.cls === 'warn') snd('warn', 0.6); else if (e.cls === 'good') snd(/Allianz/.test(e.text) ? 'ally' : 'good', 0.4);
      }
      else if (e.k === 'allyReq') {
        const from = game.players[e.from], id = e.id;
        addAsk('q' + id, from.name + ' bietet dir eine Allianz an', 'Annehmen', 'Ablehnen',
          function () { act({ k: 'ans', id: id, y: 1 }); }, function () { act({ k: 'ans', id: id, y: 0 }); }, from);
      } else if (e.k === 'peaceReq') {
        const from = game.players[e.from];
        addAsk('f' + from.id, from.name + ' bietet dir Frieden an', 'Annehmen', 'Ablehnen',
          function () { act({ k: 'peace', p: from.id }); }, function () { /* the war goes on */ }, from);
      } else if (e.k === 'renew') {
        const q = game.players[e.id];
        addAsk('r' + q.id, 'Die Allianz mit ' + q.name + ' läuft bald ab', 'Verlängern', 'Auslaufen lassen',
          function () { act({ k: 'renew', p: q.id }); }, function () { /* let it run out */ }, q);
      } else if (e.k === 'start') {
        $('spawnBar').hidden = true; $('ctrl').hidden = false; $('lb').hidden = false; $('lb').classList.remove('lvOnly'); $('techFab').hidden = !game.lang; $('bNet').hidden = PIX || !h.post || !game.netz; $('brushBtns').hidden = PIX || !h.post || !game.netz; $('bRes').hidden = !game.res; fitHud();   // (16.12.2026: the buttons «Aufstellung», «Verdichten», «Ausdünnen» not in the pixel version, the keys N, V and Shift + V stay)
        if (game.pfeile && !game.lv) addMsg(game.lang ? 'Angriff planen: Pfeile mit der rechten Maustaste ziehen, reifen lassen, dann «Los».' + (PIX ? ' Taste M: Höhenlinien.' : '') : 'Pfeile mit der rechten Maustaste planen, dann «Angreifen».', 'info');
        const W = game.W;
        view.flyTo(h.spawnTile % W, (h.spawnTile / W) | 0, within(Math.min(view.cw, view.ch) / 70, 2.2, 6));
        if (!game.lv) addMsg('Los geht es. Breite dich aus, bevor es andere tun.', 'good');   // a level shows its own tips
        snd('start');
      } else if (e.k === 'raid') {
        // under attack: the edge of the screen flashes red three times
        const al = $('alarm');
        al.classList.remove('on'); void al.offsetWidth; al.classList.add('on');
        snd('alarm', 0.5);
      } else if (e.k === 'deal') {
        const q = game.players[e.p]; if (q) addMsg(q.name + (e.want ? ' verlangt ' + G.goodName(e.good) : (e.sell ? ' will dir ' : e.good === 'elek' ? ' will deine ' : ' will dein ') + G.GOOD[e.good].name + (e.sell ? ' verkaufen' : ' kaufen')) + (e.good === 'elek' ? ': oben auf «Chips» tippen' : ': oben auf «Verträge» tippen'), e.want ? 'warn' : 'good');
      } else if (e.k === 'capit') {
        { const q = game.players[e.id]; if (q && h.wst && h.wst[e.id]) snd('good', 0.4); }
      } else if (e.k === 'dep') {
        const d = game.map.deposits[e.d], say = G.RAW[d.raw][0] + ' in ' + game.map.countries[d.c].name;
        if (e.won) {
          const dk = G.digOf(d.raw), dl = game.dg ? game.dg.lv[e.d] : 0;
          addMsg('Vorkommen erobert: ' + say + (dl ? ' mit ' + dk[0] + ' (Stufe ' + dl + ')' : ', dort fehlt noch: ' + dk[0]), 'good'); snd('good', 0.4);
        }
        else addMsg('Vorkommen verloren: ' + say, 'warn');
      } else if (e.k === 'loot') {
        if (e.by === h.id && e.gold > 0) { view.floatText(e.x, e.y, '+ ' + fmt(e.gold)); goldPop(e.gold); }
      } else if (e.k === 'quest') { setNet(false); stopAim(); G.Feldzug.end(e); }
      else if (e.k === 'defeat' && game.lv) { setNet(false); }   // a level reports its end itself ('quest')
      else if (e.k === 'defeat') { setNet(false); plans.length = 0; marches.length = 0; syncPlans(); $('bNet').hidden = true; showEnd('defeat', null); }
      else if (e.k === 'win') showEnd(game.players[e.id] === h ? 'win' : 'other', game.players[e.id]);
    }
    ev.length = 0;
  }

  // Show a sum of gold that just came in, right next to the gold counter.
  function goldPop(n) {
    const el = $('goldPop');
    el.textContent = '+' + fmt(n);
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    $('statGold').classList.add('flash');
    clearTimeout(goldTimer);
    goldTimer = setTimeout(function () { $('statGold').classList.remove('flash'); }, 1300);
  }

  // Gold of a train, ship or plane (pixel version): the counter gives a small jump, at most three a second.
  let bumpAt = 0;
  function goldBump() {
    const now = performance.now(), el = $('statGold');
    if (now - bumpAt < 330) return;
    bumpAt = now;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }

  let outOpen = false;   // the folded list of own attacks is open (pixel version)
  function live() {
    const h = game.human, seen = new Set(), box = $('feedLive');
    if (G.Kampf) { const a = box.getBoundingClientRect(), b = $('ctrl').getBoundingClientRect(); G.Kampf.low = [Math.max(b.right, a.height ? Math.min(a.right, 330) : 0), a.height ? Math.min(a.top, b.top) : b.top]; }   // what the panel at the lower left covers (src/06x_kampf.js)
    const put = function (key, cls, text, action, at) {   // at: the attack, a click on its line flies there
      seen.add(key);
      let el = chips.get(key);
      if (!el) {
        el = document.createElement('div');
        el.className = 'msg chip ' + cls;
        el.innerHTML = '<span></span>' + (action ? '<button type="button" aria-label="' + (cls === 'bad' ? 'Gegenangriff' : 'Zurückrufen') + '">' + svg(cls === 'bad' ? 'sword' : 'close', 13) + '</button>' : '');
        if (action) el.lastChild.addEventListener('click', action);
        if (at && game.eco) { const t = el.firstChild; t.classList.add('go'); t.title = 'Zeigen'; t.addEventListener('click', function () { flyFront(at); }); }
        box.appendChild(el);
        chips.set(key, el);
      }
      if (el.firstChild.textContent !== text) el.firstChild.textContent = text;
    };
    if (h.alive) {
      // 16.12.2026 (plan 1): pixel version, from three own attacks one line «3 Angriffe · 74K», a tap opens the list
      const fold = PIX && h.out.length >= 3;
      if (fold) {
        let sum = 0;
        for (const a of h.out) sum += a.troops;
        put('osum', 'info sum', h.out.length + ' Angriffe · ' + fmtT(sum) + (outOpen ? ' ▴' : ' ▾'), null);
        const el = chips.get('osum');
        if (!el.dataset.on) { el.dataset.on = '1'; el.addEventListener('click', function () { outOpen = !outOpen; live(); }); }
      }
      if (!fold || outOpen) for (const a of h.out) {
        const thin = game.eco && (a.goal >= 0 || a.wedge), gone = game.eco && a.front && !a.front.size;   // (a wedge by its name; one without a front left is on its way home)
        put('o' + a.id, 'info', (gone ? 'Truppen kehren heim aus ' : a.piece ? 'Stück Front gegen ' : thin ? 'Keil gegen ' : 'Angriff auf ') + (a.tid ? game.players[a.tid].name : 'freies Land') + ' · ' + fmtT(a.troops) + (a.want >= 1 ? ' · +' + fmtT(a.want) + ' unterwegs' : ''), function () { act({ k: 'ret', a: a.id }); }, a);
      }
      // «Rework»: what the home guard grinds down by itself is one quiet line, not an alarm each
      const small = game.eco ? h.inc.filter(function (a) { return a.active && game.guardOf(a, h) > 0; }) : [];
      const inc = h.inc.filter(function (a) { return small.indexOf(a) < 0; }).sort(function (a, b) { return b.troops - a.troops; });
      if (small.length) put('small', 'info', (small.length === 1 ? small[0].a.name + ': kleiner Angriff' : small.length + ' kleine Angriffe') + ' · die Heimatabwehr erledigt das', null);
      // incoming attacks, the largest first, each with a button to strike back at once (as OpenFront)
      for (let i = 0; i < inc.length && i < 3; i++) {
        const q = inc[i].a;
        put('i' + inc[i].id, 'bad', q.name + ' greift an · ' + fmtT(inc[i].troops) + (inc[i].sum > inc[i].troops * 1.2 ? ' (von ' + fmtT(inc[i].sum) + ')' : ''), q.type === PT.BOT ? null : function () {
          let t = -1;
          for (const b of h.border) { const W = game.W; for (const n of [b - 1, b + 1, b - W, b + W]) if (n >= 0 && n < game.N && game.owner[n] === q.id) { t = n; break; } if (t >= 0) break; }
          if (t >= 0) strikeAt(t);
        }, inc[i]);
      }
      if (inc.length > 3) put('more', 'bad', '+' + (inc.length - 3) + ' weitere Angriffe', null);
      for (const u of h.units) {
        if (u.type !== UT.TRANSPORT) continue;
        put('b' + u.id, 'info', (u.retreat ? 'Boot kehrt um · ' : 'Boot unterwegs · ') + fmtT(u.troops), function () { act({ k: 'bret', u: u.id }); });
      }
    }
    for (const e of chips) if (!seen.has(e[0])) { e[1].remove(); chips.delete(e[0]); }
    if (game.eco) G.Bitte.live(game, h, addAsk, dropAsk, Array.from(asks.keys()));   // «Rework»: requests (src/07u_bitte.js)
    for (const e of asks) {
      const key = e[0]; if (key[0] === 'b') continue;
      if (key[0] === 'q') {
        const id = +key.slice(1);
        if (!game.requests.some(function (r) { return r.id === id; })) dropAsk(key);
      } else {
        const id = +key.slice(1), al = h.allies.get(id);
        if (key[0] === 'f') { const q = game.players[id]; if (!q || !q.alive || !game.atWar(h, q)) dropAsk(key); }   // (an offer of peace stands as long as the war: until 27.12.2026 it vanished at once)
        else if (!al || !al.prompted) dropAsk(key);
      }
    }
  }

  function flyFront(at) {
    if (!at.active || !at.front || !at.front.size) return; let x = 0, y = 0, n = 0; for (const t of at.front) { x += t % game.W; y += (t / game.W) | 0; n++; }
    // the field of the front nearest its middle (the middle of a long front may lie elsewhere)
    x /= n; y /= n; let b = -1, bd = 1e18; for (const t of at.front) { const d = (t % game.W - x) * (t % game.W - x) + (((t / game.W) | 0) - y) * (((t / game.W) | 0) - y); if (d < bd) { bd = d; b = t; } }
    view.flyTo(b % game.W, (b / game.W) | 0, Math.max(view.cam.z, 4)); snd('tap');
  }
  function leaderboard() {
    const h = game.human, den = Math.max(1, game.map.landTiles - game.falloutCount);
    const ps = game.players.filter(function (p) { return p && p.alive; }).sort(function (a, b) { return b.tiles - a.tiles; });
    const n = lbOpen ? 10 : (view.cw < 700 ? 3 : 5);
    const row = function (p, i) {
      const s = p.tiles / den * 100;
      return '<button class="lbrow' + (p === h ? ' me' : '') + '" data-id="' + p.id + '" type="button"><i>' + (i + 1) + '</i><span><span class="dot" style="background:' + p.css + '"></span>' +
        (p.flag ? G.flagOf(p.flag) + ' ' : '') + esc(p.name) + (game.lang && game.atWar(h, p) ? ' <span class="war" title="Im Krieg mit dir">⚔</span>' : '') + '</span><b>' + s.toFixed(s >= 10 ? 0 : 1) + '%</b><b>' + G.troopsSeen(game, p) + '</b></button>';
    };
    let html = '';
    for (let i = 0; i < n && i < ps.length; i++) html += row(ps[i], i);
    const hi = ps.indexOf(h);
    if (hi >= n) html += row(h, hi);
    put($('lbRows'), html);
    $('lbCount').textContent = ps.length + ' im Spiel' + (game.eco && !game.lv ? ' · Sieg ab ' + Math.ceil(game.winAt() * 100 - 1e-6) + ' %' : '');
  }

  // The build bar at the bottom of a desktop screen, as in OpenFront: every building and weapon with
  // its key, how many you own and its price (red while you cannot pay). A click picks it up.
  // The small number on a button of the build bar and the build card (25.11.2026): ships as before;
  // air defence the shots of all of them together (one per level), not the number of buildings;
  // bombs and missiles how many can be fired right now (loaded silo slots), 0 in red while every
  // silo is reloading; other buildings how many there are.
  // («Rework», 30.12.2026: air defences by number, their magazine is the bar below each)
  function ownBadge(h, t) {
    if (t === UT.WARSHIP || t === BS || t === 7.2 || t === 7.3 || t === 7.4 || t === 7.7) return { n: shipsOf(h, real(t).cls), cls: '' };
    if (t === 7.9) return { n: h.cnt[UT.MINE] | 0, cls: '' };
    const T = game.ticks;
    if (game.lang && (t === UT.SILO || t === FIELD)) { const k = t === FIELD ? 1 : 0; let n = 0; for (const u of h.units) if (u.type === UT.SILO && (u.cls || 0) === k) n++; return { n: n, cls: '' }; }
    if (t === GUN) { let n = 0; for (const u of h.units) if (u.type === UT.SAM && u.cls === 3) n++; return { n: n, cls: '' }; }
    if (game.eco && G.isPlane(real(t).u)) { let n = 0; for (const u of h.units) if (u.air) n += u.air[real(t).u] | 0; return { n: n, cls: '' }; }   // «Rework»: how many stand ready
    if (t === UT.SAM || t === ABM || t === RADAR) { const k = t === ABM ? 1 : t === RADAR ? 2 : 0; let n = 0; for (const u of h.units) if (u.type === UT.SAM && u.built && (u.cls || 0) === k) n += game.eco ? 1 : game.lang ? game.samShotsOf(u) : u.level || 1; return { n: n, cls: '' }; }
    // 16.12.2026: «bereit / alle», so the count does not drop to a bare 0 while every launcher reloads;
    // «Langes Spiel» also the short-range missile, a missile submarine (with its research) and the
    // planes (free slots of airfields and carriers). A silo that is arming a weapon cannot fire.
    const rt = real(t).u;
    if (rt === UT.ATOM || rt === UT.HYDRO || rt === UT.MIRV || rt === UT.CRUISE || rt === UT.SRBM || (game.lang && G.isPlane(rt))) {
      const plane = game.lang && G.isPlane(rt);
      let n = 0, all = 0;
      for (const u of h.units) {
        if (!u.ready) continue;
        if (plane) { if (!G.isField(u)) continue; }
        else if (u.type === UT.WARSHIP) { if (!(game.lang && u.cls === 2 && game.subCan(h, rt))) continue; }
        else if (u.type !== UT.SILO || !u.built || u.cls) continue;
        all += u.ready.length;
        if (u.arm && !game.eco) continue;
        for (let i = 0; i < u.ready.length; i++) if (u.ready[i] <= T) n++;
      }
      return all ? { n: n, all: all, cls: n ? ' ammo' : ' ammo empty', show: true } : { n: 0, cls: '' };
    }
    if (t <= UT.CLOAK) { let n = 0; for (const u of h.units) if (u.type === t) n++; return { n: n, cls: '' }; }
    return { n: 0, cls: '' };
  }
  function badge(o) { return o.n || o.show ? '<i class="own' + o.cls + '"' + (o.all ? ' title="' + o.n + ' von ' + o.all + ' bereit"' : '') + '>' + o.n + (o.all > o.n ? '/' + o.all : '') + '</i>' : ''; }
  // «Rework»: a kind of plane in the bar goes by the model that would fly: the newest that stands ready, else the one it buys
  function planeBar(h, type) {
    const ln = G.modelLine(type), kind = plain(type); let mk = 0, n = 0;
    for (const u of h.units) if (u.air && u.air[type] > 0) { n += u.air[type]; mk = Math.max(mk, game.fieldMk(u, type)); }
    const name = ln ? G.modelName(ln, mk || game.bestMk(h, type)) : kind;
    return [ln ? name.split(' ')[0] : short(type), kind + (ln ? ' ' + name : '') + ': ' + (n ? n + ' stehen bereit. Es fliegt der vom nächsten Flugplatz; ein bestimmtes wählst du im Hangar' : 'du hast keinen, ein Klick aufs Ziel kauft ihn und schickt ihn los')];
  }
  let hotSig = '';
  function renderHotbar() {
    const el = $('hotbar'), h = game.human;
    if (!h.alive || game.phase !== 'play' || (game.lv && !game.lv.def.allow.length)) { el.hidden = true; return; }
    el.hidden = false;
    const rich = game.opts.infiniteGold;
    const cells = barItems().map(function (it) {
      const b = it.b, cost = costOf(h, b.t);
      const have = ownBadge(h, b.t), air = game.eco && G.isPlane(real(b.t).u) ? planeBar(h, real(b.t).u) : null;
      const mat = game.eco && G.Welt && !rich ? G.Welt.mat(game, h, real(b.t).u, real(b.t).cls, G.isPlane(real(b.t).u) && standing(h, real(b.t).u)) : null;
      return { mat: mat, b: b, air: air, key: it.key, cost: cost || !mat ? fmt(cost) : '', poor: !rich && h.gold < cost, have: have, on: !!ghost && ghost.t === b.t };
    });
    const sig = barGroup + ':' + cells.map(function (c) { return c.cost + (c.air ? c.air[0] : '') + (c.poor ? '!' : '') + c.have.n + '/' + (c.have.all || 0) + c.have.cls + (c.on ? '*' : '') + (c.mat ? c.mat.k[0] + +c.mat.ok + fmt(c.mat.n) : ''); }).join('|');
    if (sig === hotSig) return;
    hotSig = sig;
    // «Langes Spiel»: four tabs on top (key R goes to the next), the group's items below
    // HOTBAR SIGNS (Blackout, 16.12.2026 and 24.12.2026): bar, build menu and upgrade card show the plain
    // flat signs (svg(icon)), never the 3D pixel models, which did not read as signs. New flat pixel
    // icons may replace them here and in the menu, pictures of the models may not.
    const items = cells.map(function (c) {
      return '<button type="button" class="hk' + (c.poor ? ' poor' : '') + '" data-t="' + c.b.t + '" aria-pressed="' + c.on + '" title="' + (c.air ? esc(c.air[1]) : plain(c.b.t) + ': ' + esc(noteOf(c.b))) + (c.mat ? '. Braucht ' + fmt(c.mat.n) + ' ' + G.GOOD[c.mat.k].name + (c.mat.ok ? '' : h.autoB ? ', wird dazugekauft' : ': nicht genug im Lager') : '') + '">' +
        '<kbd>' + c.key.toUpperCase() + '</kbd>' + badge(c.have) + (PIX ? svg(c.b.icon, 28) + '<b class="hn">' + esc(c.air ? c.air[0] : short(c.b.t)) + '</b>' : svg(c.b.icon, 22)) + (c.cost ? '<span>' + c.cost + '</span>' : '') + (c.mat ? '<em class="mat ' + (c.mat.ok ? 'ok' : 'no') + '"><i>' + G.Welt.icon(c.mat.k, 11) + '</i>' + fmt(c.mat.n) + '</em>' : '') + '</button>';
    }).join('');
    el.classList.toggle('groups', !!game.lang);
    // in the groups ships and planes: the list of all own ships and planes in the air
    const uniB = game.lang && barGroup === 0 && !PIX ? '<button type="button" class="hk" data-unis="1" title="Forschung: der Baum, ohne Uni dort «Uni bauen»"><kbd></kbd>' + svg('flask', PIX ? 28 : 22) + (PIX ? '<b class="hn">Uni</b><span>Forschung</span>' : '<span>Uni</span>') + '</button>' : '';
    const list = game.eco && barGroup === 3 ? '<button type="button" class="hk" data-hangar="1" title="Hangar: alle Flugplätze, welches Flugzeug wo steht, losschicken, verlegen"><kbd></kbd>' + svg('airfield', PIX ? 28 : 22) + (PIX ? '<b class="hn">Hangar</b><span>alle</span>' : '<span>Hangar</span>') + '</button>' : game.lang && barGroup >= 2 ? '<button type="button" class="hk" data-fleet="1" title="Liste: alle eigenen Schiffe und Flugzeuge"><kbd></kbd>' + svg('table', PIX ? 28 : 22) + (PIX ? '<b class="hn">Liste</b><span>alle</span>' : '<span>Liste</span>') + '</button>' : '';
    put(el, game.lang ? groupTabs('gtab') + '<div class="hkrow">' + items + uniB + list + '</div>' : items);
    fitHud();
  }
  // the four tabs of «Langes Spiel», for the bar and the build menu
  function groupTabs(cls) {
    return '<div class="' + cls + 's" role="tablist">' + (cls === 'gtab' ? '<kbd title="Taste R: nächste Gruppe">R</kbd>' : '') + GROUPS.map(function (gr, i) {
      const n = groupItems(i).length;
      return '<button type="button" class="' + cls + '" role="tab" data-grp="' + i + '" aria-selected="' + (i === barGroup) + '"' + (n ? '' : ' disabled') + '>' + svg(gr.icon, 16) + '<span>' + (gr.short || gr.name) + '</span></button>';
    }).join('') + '</div>';
  }

  function hudTick() {
    if (plans.length) prunePlans();
    if (cardId >= 0 && !game.human.out.some(function (o) { return o.active && o.id === cardId && !o.reached; })) closeThrustCard();   // (the card of a thrust that is over goes with its arrow)
    if (plans.length || salvoList.length || marches.length || (G.Schlag && G.Schlag.on)) syncPlans();
    const h = game.human, T = game.ticks;
    if (game.phase === 'spawn') {
      if (mp) {
        let n = 0;
        for (const q of game.humans) if (q.spawned) n++;
        $('spawnBarLine').hidden = false;
        $('spawnFill').style.width = (Math.min(1, T / game.spawnEnd) * 100).toFixed(1) + '%';
        $('spawnHint').textContent = h.spawned ? 'Warte auf die anderen · ' + n + ' von ' + game.humans.length + ' bereit'
          : 'Tippe auf freies Land · noch ' + Math.max(0, Math.ceil((game.spawnEnd - T) / 10)) + ' s';
      } else {
        $('spawnBarLine').hidden = true;
        $('spawnHint').textContent = game.lv ? 'Tippe auf einen Ort' : 'Tippe auf freies Land, dann geht es sofort los';
      }
      if (game.lv) G.Feldzug.hud();
      return;
    }
    $('clock').textContent = clock((T - game.playStart) / 10);
    if (game.markt && G.Markt) G.Markt.hud(game);
    if (G.Krieg) G.Krieg.hud(game);
    if (G.Pacht) G.Pacht.hud();
    if (G.Welt) { if (game.eco) { G.Welt.hud(game); G.Welt.ship(game, view); } else G.Welt.hide(); }   // «Rework»: goods, money, planes (src/07e_welt.js)
    renderHotbar(); if (game.eco && G.Einsatz) G.Einsatz.show();
    if (game.lang) showEvac();
    if (h.alive) {
      $('sTroops').textContent = fmtT(h.troops);
      $('sTroopsSub').textContent = '+' + fmtT(Math.max(0, game.troopGrowth(h)) * 10) + '/s';
      // the bar: what stands at home, what is out in attacks, against the most you can hold
      const max = game.opts.infiniteTroops ? h.troops : Math.max(1, game.maxTroops(h));
      let out = 0;
      for (const a of h.out) if (a.active) out += a.troops + (a.want || 0);
      for (const u of h.units) if (u.type === UT.TRANSPORT) out += u.troops;
      const home = Math.min(1, h.troops / max), away = Math.min(1 - home, out / max);
      $('popHome').style.transform = 'scaleX(' + home.toFixed(4) + ')';
      $('popOut').style.transform = 'translateX(' + (home * 100).toFixed(2) + '%) scaleX(' + away.toFixed(4) + ')';
      $('popBar').classList.toggle('full', home > 0.985);
      $('popTxt').textContent = fmtT(h.troops) + (out >= 1 ? ' + ' + fmtT(out) : '') + ' / ' + (game.opts.infiniteTroops ? '∞' : fmtT(max));
      $('sGold').textContent = game.opts.infiniteGold ? '∞' : fmt(h.gold);
      // mode «Markt»: what the factories buy goes off at once each second; the line shows what is left
      const war = game.lang ? showWar(h) : 0;
      if (game.lang) showAtk(h, out); else $('atkBox').hidden = true;
      const net = (game.eco ? h.income || 0 : game.goldRate(h) * 10) - (game.markt ? h.mkBuy | 0 : 0) - war;
      $('sGoldSub').textContent = (net < 0 ? '−' : '+') + fmt(Math.abs(net) * (game.eco ? 60 : 1)) + (game.eco ? '/min' : '/s');
      if (game.lang) showTechStat(h); else $('statTech').hidden = true;
      $('ratioTroops').textContent = fmtT(h.troops * ratio);
      if (T - commitAt >= 3) { commitAt = T; goldUnit(); showCommit(); showPeek(); if (PIX && pinU && hoverX < 0) shipCard(); if (game.res) { renderLand(); drawDigCard(true); } }
      if (T - incAt >= 50) { incAt = T; showIncome(); }
    } else if (!$('ctrl').hidden || !$('techFab').hidden || !$('brushBtns').hidden) {
      // out of the game, watching (16.12.2026): nothing of one's own to steer, and not the last numbers
      // frozen with «+306/s» (stopAim and the net bar may show the bar again, so checked every time)
      $('ctrl').hidden = true; $('techFab').hidden = true; $('brushBtns').hidden = true;
    }
    if (T - lbAt >= 10) { lbAt = T; leaderboard(); }
    if (T - fitAt >= 50) { fitAt = T; fitHud(); }   // (the troop panel grows with a line of incoming attacks)
    if (T - liveAt >= 3) { liveAt = T; live(); }
    if (T - tradeAt >= 150) {
      tradeAt = T;
      // sea trade and railways are reported apart, so one can see what a port and what a factory earns
      const sg = (h.shipTotal || 0) - shipSeen;
      if (sg > 0) { addMsg('Seehandel bringt ' + fmt(sg) + ' Gold', 'good'); shipSeen = h.shipTotal || 0; }
      const tg = (h.trainTotal || 0) - trainSeen;
      if (tg > 0) { addMsg('Züge bringen ' + fmt(tg) + ' Gold', 'good'); trainSeen = h.trainTotal || 0; }
    }
    liveSheet(); if (G.Menu && G.Menu.on) G.Menu.refresh();
    if (modalKind === 'info' && T % 5 === 0) renderInfo();
    if (modalKind === 'fleet' && T % 10 === 0) showFleet();
    if (modalKind === 'gold' && T % 10 === 0) { const top = $('modalCard').scrollTop; showGoldCard(); $('modalCard').scrollTop = top; }
    if (modalKind === 'welt' && performance.now() - weAt > 450) { weAt = performance.now(); G.Welt.refresh(); }
    if (modalKind === 'tech' && T % 3 === 0 && !techPress) showTech();   // live: percentages, a step just started or done (only redrawn when something changed)
    if (modalKind === 'res' && T % 3 === 0) renderRes();
    if (aim && T % 3 === 0) refreshAim();
    if (game.lv) G.Feldzug.hud();
  }

  // «Langes Spiel», plan 4: war costs gold. Top left, over the ranking: what the attacks cost now
  // (the sum since the first one; an attack within warReset after the last adds to it, a longer pause
  // starts it anew) with the gold a second, and below what war cost in the whole game. Read only from
  // the mirror (warNow, warSum, warLast, warDry from Game.warPay). Returns the gold a second now.
  let warShown = '';
  // the repair of bombed cities (src/04c_lang.js, langRepair), gold a second
  function repRate(h) {
    let r = 0;
    if (h.rep && !game.opts.infiniteGold && h.gold > 0) for (const u of h.units) if (u.repLv && u.repT > 0) r += u.repC / u.repT * 10;
    return r;
  }
  function warRate(h) {
    if (game.opts.infiniteGold) return 0;
    return atkRate(h) + repRate(h);
  }
  function atkRate(h) {
    let r = 0;
    if (!game.opts.infiniteGold) for (const a of h.out) if (a.active && a.tid) r += G.warCost(a.troops, game.players[a.tid], game, h);
    return r;
  }
  // 26.12.2026: the two big numbers over the army (long game, always there): the troops out in attacks
  // (boats too, as in the bar) and what the attacks cost a second. With nothing out the right one says
  // what an attack with the share now picked would cost. Read only from the mirror.
  let atkShown = '';
  function showAtk(h, out) {
    const box = $('atkBox'), on = out >= 1, free = game.opts.infiniteGold;
    let lost = 0;
    for (const a of h.out) if (a.active && a.sum > a.troops) lost += a.sum - a.troops;
    const PER = game.eco ? '/min' : '/s';
    const rate = on ? atkRate(h) : free ? 0 : game.eco ? G.WELT.warShare * (h.income || 0) * h.troops * ratio / Math.max(1, game.maxTroops(h)) : Math.max(0, h.troops * ratio) * G.LANG.warGold / 1000;
    const dry = on && game.ticks - (h.warDry || -1e9) <= 20;
    const t = fmtT(on ? out : 0), g = (rate >= 1 ? '−' : '') + fmt(rate * (game.eco ? 60 : 1));
    const ts = 'im Angriff' + (lost >= 10 ? ' · ' + fmtT(lost) + ' gefallen' : '');
    const gs = dry ? 'kein Gold, Angriff schrumpft' : on ? (rate >= 1 ? 'Gold' + PER + ' kostet der Angriff' : 'Gold' + PER + ', kostet nichts') : 'Gold' + PER + ' würden ' + fmtT(h.troops * ratio) + ' kosten';
    const key = t + '|' + g + '|' + ts + '|' + gs;
    box.hidden = false;
    if (key === atkShown) return;
    atkShown = key;
    box.classList.toggle('on', on); box.classList.toggle('dry', dry);
    $('atkTroops').textContent = t; $('atkTroopsSub').textContent = ts;
    $('atkGold').textContent = g; $('atkGoldSub').textContent = gs;
  }
  function showWar(h) {
    const box = $('warBox');
    if (!box) return 0;
    const T = game.ticks, rate = warRate(h), sum = h.warSum || 0;
    if (!(sum > 0) && !(rate > 0)) { if (!box.hidden) { box.hidden = true; warShown = ''; } return rate; }
    const on = T - (h.warLast || 0) <= G.LANG.warReset, dry = T - (h.warDry || -1e9) <= 20;
    const now = on ? (dry ? 'Kein Gold: der Angriff schrumpft' : 'Krieg −' + fmt(h.warNow || 0) + (rate > 0 ? ' · −' + fmt(rate * (game.eco ? 60 : 1)) + (game.eco ? '/min' : '/s') : '')) : '';
    const tot = 'Kriegskosten gesamt ' + fmt(sum) + (game.eco ? ' · mehr' : '');
    const key = now + '|' + tot;
    if (key !== warShown) {
      warShown = key; box.hidden = false;
      const n = $('warNow');
      n.textContent = now; n.hidden = !now; n.classList.toggle('dry', dry);
      $('warSum').textContent = tot;
    }
    return rate;
  }
  // what one more second of war against q costs at the share now picked (for the strip at the top)
  function warHint(q) {
    if (!game.lang || game.opts.infiniteGold || !q) return '';
    const c = G.warCost(game.human.troops * ratio, q, game, game.human);
    return c >= 1 ? 'kostet ' + fmt(c * (game.eco ? 60 : 1)) + (game.eco ? ' Gold/min' : ' Gold/s') : '';
  }

  // ---------- end of game ----------
  function showEnd(kind, winner) {
    if (kind === 'other' && endShown === 'defeat' && !$('modal').hidden) { /* replace the defeat card */ }
    else if (endShown && kind !== 'other') return;
    endShown = kind;
    snd(kind === 'win' ? 'win' : 'lose');
    closeRadial(); $('sheet').hidden = true; if (view) view.selUnit = null;
    const h = game.human, den = Math.max(1, game.map.landTiles - game.falloutCount);
    let s;
    if (kind === 'win') s = '<h2>Sieg!</h2><p>Du hältst ' + (h.tiles / den * 100).toFixed(0) + ' % des Landes. Die Karte gehört dir.</p>';
    else if (kind === 'defeat') s = '<h2>Niederlage</h2><p>Dein Gebiet wurde vollständig erobert.</p>';
    else s = '<h2>' + esc(winner.name) + ' gewinnt</h2><p>' + esc(winner.name) + ' hält ' + (winner.tiles / den * 100).toFixed(0) + ' % des Landes.</p>';
    s += '<div class="facts">' + fact('Spielzeit', clock((game.ticks - game.playStart) / 10)) + fact('Eroberte Gegner', h.conquests) + fact('Dein Gebiet', (h.tiles / den * 100).toFixed(1) + ' %') + '</div>';
    if (game.lang && h.warSum > 0) s += '<div class="facts">' + fact('Kriegskosten', fmt(h.warSum)) + '</div>';
    s += '<button class="btn" data-act="quit" type="button">Neues Spiel</button>';
    s += '<button class="btn ghost" data-act="close" type="button">' + (kind === 'win' ? 'Weiterspielen' : 'Zuschauen') + '</button>';
    openModal(s, 'end');
  }

  // ---------- player card ----------
  function fact(label, value) { return '<div><small>' + label + '</small><b>' + value + '</b></div>'; }
  function openInfo(id) {
    infoId = id; const p = game.players[id], h = game.human;
    // «Rework» (plan 11 package 5): a country has its place in the page «Länder», oneself in «Volk und Krieg»
    if (game.eco && h.alive && p && p.alive && game.phase === 'play' && (p === h || p.type !== PT.BOT)) { if (p === h) G.Welt.open('krieg'); else { G.Handel.pick(id); G.Welt.open('land'); } return; }
    renderInfo();
  }
  function renderInfo() {
    const p = game.players[infoId], h = game.human, T = game.ticks;
    const den = Math.max(1, game.map.landTiles - game.falloutCount), me = p === h, al = h.allies.get(p.id);
    let kind;
    if (!p.alive) kind = 'Besiegt';
    else if (me) kind = 'Das bist du';
    else if (p.type === PT.NATION) {
      const r = game.relation(p, h);
      kind = 'Nation · ' + (r < -50 ? 'feindlich' : r < 0 ? 'misstrauisch' : r < 50 ? 'neutral' : 'freundlich') + ' gesinnt';
    } else kind = p.type === PT.HUMAN ? 'Mitspieler' : 'Bot · baut nichts, greift nur viel Schwächere langsam an';
    let s = '<div class="who"><span class="dot big" style="background:' + p.css + '"></span><div><h2>' + (p.flag ? G.flagOf(p.flag) + ' ' : '') + esc(p.name) + '</h2><p>' + kind + '</p></div></div>';
    s += '<div class="facts">' + fact('Truppen', G.troopsSeen(game, p)) + fact('Gold', me && game.opts.infiniteGold ? '∞' : fmt(p.gold)) + fact('Gebiet', (p.tiles / den * 100).toFixed(1) + ' %') + '</div>';
    if (!me && p.alive) s += '<p class="notes">Eroberung bringt ' + fmt(game.lootValue(p)) + ' Gold (' + (game.lang ? 'sein Gold' : 'sein Gold und die Prämie für ' + G.fmt(Math.max(p.peak, p.tiles)) + ' Felder') + ').</p>';
    s += '<div class="facts six">' + fact('Städte', seen(p, UT.CITY)) + fact('Häfen', seen(p, UT.PORT)) + fact('Fabriken', seen(p, UT.FACTORY)) +
      fact('Posten', seen(p, UT.DEFENSE)) + fact('Silos', seen(p, UT.SILO)) + fact('Abwehr', seen(p, UT.SAM)) + '</div>';
    const notes = [];
    if (al) notes.push('Verbündet, noch ' + clock((al.end - T) / 10));
    if (p.traitorUntil > T) notes.push('Verräter, noch ' + Math.ceil((p.traitorUntil - T) / 10) + ' s leichter zu erobern');
    if (!me && h.embargo.has(p.id)) notes.push('Du handelst nicht mit diesem Spieler');
    if (!me && p.embargo.has(h.id)) notes.push('Dieser Spieler handelt nicht mit dir');
    // «Langes Spiel»: who is at war with whom
    if (game.lang && p.alive) {
      if (!me && game.atWar(h, p)) notes.push('<b class="war">⚔ Im Krieg mit dir</b>' + (p.peace && p.peace[h.id] > T ? ', bietet dir Frieden an' : h.peace && h.peace[p.id] > T ? ', dein Friedensangebot steht' : ''));
      const ws = game.warsOf(p).filter(function (q) { return q !== h || me; });
      if (ws.length) notes.push((me ? 'Du bist im Krieg mit ' : 'Im Krieg mit ') + ws.map(function (q) { return esc(q.name); }).join(', '));
    }
    // 26.12.2026: the nations get their research by the clock (langNationTech): how far this one is
    if (game.lang && p.type === PT.NATION && p.alive) {
      const n = G.techList(game).filter(function (t) { return game.has(p, t.id); }).length, nx = !game.lv && G.LANG.natFrom.find(function (f) { return f > T - game.playStart; });
      notes.push('Forschung: ' + n + (n === 1 ? ' Schritt' : ' Schritte') + (nx && !game.eco ? ', nächste Etappe ab Minute ' + Math.round(nx / 600) : ''));
    }
    if (notes.length) s += '<p class="notes">' + notes.join(' · ') + '</p>';
    if (!me && p.alive && h.alive && game.phase === 'play') {
      if (game.lang && game.atWar(h, p)) s += '<button class="btn" data-act="peace" type="button">' + (p.peace && p.peace[h.id] > T ? 'Frieden annehmen' : 'Frieden anbieten') + '</button>';
      if (al) {
        // «Rework»: how many can go, and how many have room there
        const rm = game.eco ? game.roomFor(p) : 0;
        s += (game.eco ? '<p class="notes">Truppen schicken: du hast ' + fmtT(h.troops) + ', bei ' + esc(p.name) + ' ist Platz für ' + fmtT(rm) + '</p><div class="acts">' + [10, 25, 50, 100].map(function (k) { return '<button class="btn ghost" data-act="troops' + k + '" type="button"' + (rm < 10 ? ' disabled' : '') + '>' + k + ' % (' + fmtT(Math.min(h.troops * k / 100, rm)) + ')</button>'; }).join('') : '<div class="acts"><button class="btn ghost" data-act="troops" type="button">Truppen spenden (' + fmtT(h.troops * ratio) + ')</button>') +
          (game.lang ? '</div><p class="notes">Gold schicken</p><div class="acts">' + [10, 25, 50].map(function (k) { return '<button class="btn ghost" data-act="gold' + k + '" type="button">' + k + ' % (' + fmt((game.eco ? h.gold : Math.min(h.gold, 1e9)) * k / 100) + ')</button>'; }).join('') + '</div>' +
            '<p class="notes">Waffen liefern: du bezahlst, der Verbündete feuert sie gratis ab</p><div class="acts">' + G.GIFT.filter(function (u) { return !G.langCut(u); }).map(function (u) { const c = game.cost(h, u); return '<button class="btn ghost" data-act="arms' + u + '" type="button"' + (h.gold < c ? ' disabled' : '') + '>' + esc(plain(u)) + ' (' + fmt(c) + ')</button>'; }).join('') + '</div>'
            : '<button class="btn ghost" data-act="gold" type="button">Gold spenden (' + fmt((game.eco ? h.gold : Math.min(h.gold, 1e9)) * 0.1) + ')</button></div>');
        s += '<button class="btn ghost" data-act="renew" type="button">Allianz verlängern</button>';
        s += '<button class="btn danger" data-act="break" type="button">Allianz brechen</button>';
      } else {
        s += '<button class="btn" data-act="ally" type="button"' + (game.canRequestAlliance(h, p) ? '' : ' disabled') + '>Allianz anfragen</button>';
      }
      if (game.eco) s += '<button class="btn" data-act="we:open:handel:' + p.id + '" type="button">Handeln, schicken, Druck machen</button>';
      s += '<button class="btn ghost" data-act="embargo" type="button">' + (h.embargo.has(p.id) ? 'Handel wieder erlauben' : 'Handel stoppen') + '</button>';
      // «Langes Spiel»: a spy, and leave for an ally to build bases in your land
      if (game.lang) {
        s += '<button class="btn ghost" data-act="spy" type="button">' + (game.spying(h, p) ? 'Spion ist dort · ' + Math.ceil((h.spy[p.id] - T) / 600) + ' min' : 'Spion schicken (' + fmt(game.spyPrice(h, p)) + ')') + '</button>';
        if (al && p.type === PT.HUMAN && !game.eco) s += '<button class="btn ghost" data-act="host" type="button">' + (h.hostOk && h.hostOk[p.id] ? 'Stützpunkte verbieten' : 'Stützpunkte erlauben') + '</button>';
        // research is seen by neighbours, allies and spies (a hydrogen bomb in the works warns everyone)
        const rs = game.researching(p);
        if (rs.length && (al || game.spying(h, p) || game.sharesBorder(h, p.id))) s += '<p class="notes">Forscht an: ' + rs.map(esc).join(', ') + '</p>';
        if (al) {
          const mine = G.techList(game).filter(function (t) { return game.has(h, t.id) && !game.has(p, t.id) && !(p.tech && p.tech[t.id] === -1); });
          if (mine.length) s += '<div class="acts"><select id="giveTech">' + mine.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + '</option>'; }).join('') + '</select><select id="givePrice"><option value="0">schenken</option><option value="500000">für 500K</option><option value="1000000">für 1M</option><option value="3000000">für 3M</option></select><button class="btn ghost" data-act="give" type="button">Technik weitergeben</button></div>';
        }
        if (al) { const age = game.allyAge(h, p), L = G.LANG; s += '<p class="notes">Bündnis seit ' + Math.floor(age / 600) + ' min: ' + (game.eco || age >= L.allyRadar ? (game.eco ? 'Sicht und Radar geteilt' : 'Sicht, Radar und Stützpunkte geteilt') : age >= L.allySight ? 'Sicht geteilt, Radar und Stützpunkte ab Minute ' + Math.round(L.allyRadar / 600) : 'Sicht ab Minute ' + Math.round(L.allySight / 600)) + '</p>'; }
      }
    }
    if (p.alive) s += '<button class="btn ghost" data-act="show" type="button">Auf der Karte zeigen</button>';
    s += '<button class="btn ghost" data-act="close" type="button">Schliessen</button>';
    const card = $('modalCard'), top = card.scrollTop;
    if (modalKind === 'info' && !$('modal').hidden) { const t = document.createElement('div'); t.innerHTML = s; morph(card, t); } else card.innerHTML = s;
    $('modal').hidden = false; modalKind = 'info';
    card.scrollTop = top;
  }

  // ---------- settings: sound and keys (28.11.2026) ----------
  // Keys the player may move to another key. 'def' is the key the code below listens for;
  // a moved key is turned back into its 'def' before anything else looks at it (keyIn).
  const KEYS = [
    ['Angreifen', [['g', 'Angreifen unter der Maus'], ['b', 'Boot losschicken'], ['f', 'Angriffsart wechseln'], ['t', 'Truppenanteil −10 %'], ['y', 'Truppenanteil +10 %']]],
    ['Aufstellung', [['v', 'Verdichten (halten)'], ['n', 'Aufstellung mit allem']]],
    ['Bauen und Mitspieler', [['u', 'Gebäude ausbauen'], ['k', 'Allianz anfragen'], ['l', 'Allianz brechen'], ['i', 'Spieler-Info']]],
    ['Angriff planen', [['m', 'Planansicht ein/aus']]],
    ['Karte und Spiel', [['w', 'Karte nach oben'], ['a', 'Karte nach links'], ['s', 'Karte nach unten'], ['d', 'Karte nach rechts'], ['e', 'Hineinzoomen'], ['q', 'Herauszoomen'], ['c', 'Zum eigenen Gebiet'], ['p', 'Pause'], [',', 'Langsamer'], ['.', 'Schneller'], ['o', 'Ton an/aus'], ['?', 'Liste der Tasten']]]
  ];
  const KEY_DEFS = [].concat.apply([], KEYS.map(function (g) { return g[1].map(function (r) { return r[0]; }); }));
  const KEY_FIXED = ['r', 'enter', 'backspace', 'escape', ' ', 'shift', 'control', 'alt', 'meta', 'tab', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '=', '_'];
  function keyOf(def) { return cfg.keys[def] || def; }
  // the key pressed -> the key the game listens for ('' when its own action moved elsewhere)
  function keyIn(k) {
    for (const d in cfg.keys) if (cfg.keys[d] === k) return d;
    if (cfg.keys[k] && cfg.keys[k] !== k) return '';
    return k;
  }
  function keyName(k) { return k === ' ' ? 'Leertaste' : k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1); }
  let keyWait = '';   // the action waiting for its new key in the settings window
  function applyVol() {
    const v = cfg.vol;
    G.Audio.vol.all = within(+v.all || 0, 0, 100) / 100;
    G.Audio.vol.music = within(+v.music || 0, 0, 100) / 100;
    G.Audio.vol.sfx = within(+v.sfx || 0, 0, 100) / 100;
    G.Audio.apply();
  }
  let setBack = 'menu';
  // round 14: option «Blaue Spur» (pixel version only, src/06k_spur.js): the trade routes view, Shift + B
  // (16.12.2026: no button in the tools any more, a line in the menu instead)
  function spurToggle() {
    if (!G.Spur) return;
    G.Spur.show = !G.Spur.show;
    if ($('mSpur')) $('mSpur').checked = G.Spur.show;
    toast(G.Spur.show ? 'Handelswege an' : 'Handelswege aus');
  }
  // 24.12.2026: the plan view (src/06l_plan.js), key M: contour lines and rivers over the map, and while it is
  // on a click with a weapon plans the strike (as Shift + click), so that «Los» starts it with the arrows
  let planHold = false;   // «Rework» (31.12.2026): the space bar held down, as in OpenFront; let go, it is off again
  function planKey_(down) {
    if (down === planHold || (down && (!PIX || !game || !game.eco))) return;
    planHold = down; if (G.PlanView) planToggle(down);
  }
  function planToggle(on) {
    if (!G.PlanView || !PIX || !game || !game.lang) return;
    G.PlanView.show = on === undefined ? !G.PlanView.show : !!on;
    $('bPlan').setAttribute('aria-pressed', G.PlanView.show ? 'true' : 'false');
    if (on === undefined && !planHold) toast(G.PlanView.show ? 'Planansicht: Pfeile ziehen, Raketen setzen, dann «Los»' : 'Planansicht aus');
  }
  // Plan 1, step 2 (15.12.2026): the size of the controls, pixel version only (CSS in template.html):
  // cfg.ui in steps, «−» and «+» in the tools and in the menu. Three groups get their own factor: the
  // tools, the rankings, the troop panel with the build bar. A group that sticks out of the screen or
  // covers another shrinks a step (on an overlap the larger one, both when equal), until all fit or
  // stand at the smallest step: on a phone the tools may stay at 100 % while the troop panel grows.
  const UI_STEPS = [80, 90, 100, 115, 130, 150];
  const UI_GROUPS = [['--uiT', ['tools']], ['--uiL', ['lb']], ['--uiB', ['ctrl', 'netBar', 'aimBar', 'brushBtns', 'techFab', 'hotbar']]];
  let uiFit = [100, 100, 100], fitAt = -99;
  function hudRect(id) {
    const e = $(id);
    if (!e || e.hidden) return null;
    const r = e.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return null;
    // the rankings as they stand folded: opened (10 rows) they may cover the troop panel, it is the
    // player's own choice and it must not shrink the controls
    if (id === 'lb' && lbOpen) {
      const rows = $('lbRows').children, n = Math.min(rows.length, (view.cw < 700 ? 3 : 5) + 1);
      if (n) return { left: r.left, top: r.top, right: r.right, bottom: Math.min(r.bottom, rows[n - 1].getBoundingClientRect().bottom + 4) };
    }
    return r;
  }
  // the troop panel too narrow for its numbers (a phone at a large step): a number cut off, or two
  // overlapping
  function squeezed() {
    const st = $('ctrl').hidden ? [] : $('ctrl').querySelectorAll('.stat:not([hidden])');
    let right = -1e9;
    for (const e of st) {
      if (e.scrollWidth > e.clientWidth + 1) return true;
      const r = e.getBoundingClientRect();
      if (r.left < right - 1) return true;
      right = r.right;
    }
    return false;
  }
  // Plan 1, step 3: the build bar stands in the middle at the bottom. Where it would cover the troop
  // panel or the buttons above it, it moves right as far as needed (--hbX), staying at the bottom;
  // with no room there either (a narrow screen, a large step) it stands above the troop panel, on
  // the left, so the middle of the map stays free (--hbB). z: its zoom (the offsets are zoomed too)
  function raiseBar(z) {
    const st = document.body.style, set = function (k, v) { if (st.getPropertyValue(k) !== v) st.setProperty(k, v); };
    set('--hbB', '8px'); set('--hbX', '0px');
    const hb = hudRect('hotbar');
    if (!hb) return;
    const meet = function (a, b) { return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; };
    let right = -Infinity, top = Infinity, left = Infinity;
    for (const id of ['ctrl', 'netBar', 'aimBar', 'brushBtns']) {
      const r = hudRect(id);
      if (!r) continue;
      if (meet(r, hb)) right = Math.max(right, r.right);
      left = Math.min(left, r.left); top = Math.min(top, r.top);
    }
    if (right === -Infinity) return;
    let end = innerWidth - 8;
    const tf = hudRect('techFab');
    if (tf && tf.top < hb.bottom && hb.top < tf.bottom) end = Math.min(end, tf.left - 6);
    const dx = right + 8 - hb.left;
    if (hb.right + dx <= end) { set('--hbX', (dx / z).toFixed(1) + 'px'); return; }
    set('--hbX', ((left - hb.left) / z).toFixed(1) + 'px');
    set('--hbB', Math.ceil((innerHeight - top + 6) / z) + 'px');
  }
  function fitHud() {
    if (!PIX || !game || $('hud').hidden) return;
    const W = innerWidth, H = innerHeight, want = Math.max(0, UI_STEPS.indexOf(cfg.ui)), lv = [want, want, want], st = document.body.style;
    const meet = function (a, b) { return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; };
    for (let k = 0; k < 3 * UI_STEPS.length; k++) {
      for (let i = 0; i < 3; i++) { const v = String(UI_STEPS[lv[i]] / 100); if (st.getPropertyValue(UI_GROUPS[i][0]) !== v) st.setProperty(UI_GROUPS[i][0], v); }
      raiseBar(UI_STEPS[lv[2]] / 100);
      const R = UI_GROUPS.map(function (g) { return g[1].map(hudRect).filter(Boolean); }), bad = [false, false, false];
      for (let i = 0; i < 3; i++) {
        for (const r of R[i]) if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) bad[i] = true;
        for (let a = 0; a < R[i].length; a++) for (let b = a + 1; b < R[i].length; b++) if (meet(R[i][a], R[i][b])) bad[i] = true;
        // squeezed: on a narrow screen a panel keeps the screen's width, its content wraps or overlaps
        if (i === 2 && squeezed()) bad[i] = true;
        if (i === 2 && W >= 1100 && st.getPropertyValue('--hbB') !== '8px') bad[i] = true;   // (rather a step smaller than the build bar above the panel, in the middle of the map)
        for (let j = i + 1; j < 3; j++) for (const a of R[i]) for (const b of R[j]) if (meet(a, b)) { if (lv[i] >= lv[j]) bad[i] = true; if (lv[j] >= lv[i]) bad[j] = true; }
      }
      let moved = false;
      for (let i = 0; i < 3; i++) if (bad[i] && lv[i] > 0) { lv[i]--; moved = true; }
      if (!moved) break;
    }
    uiFit = lv.map(function (i) { return UI_STEPS[i]; });
    // what is not scaled moves out of the way: the card of the place under the mouse (top middle,
    // up to 420 px wide) below the tools or the rankings once these reach into the middle; on a
    // screen of 700 px and more the messages (bottom right) above the troop panel and the build bar
    const tl = hudRect('tools'), lb = hudRect('lb');
    let peek = 8;
    for (const r of [tl, lb, hudRect('weBar')]) if (r && r.left < W / 2 + 215 && r.right > W / 2 - 215) peek = Math.max(peek, Math.ceil(r.bottom) + 6);
    // «Rework»: on a wide screen it stands at the right under the bar of the economy, not in the middle over the map
    const we = W >= 900 ? hudRect('weBar') : null; document.body.classList.toggle('peekR', !!we); if (we) peek = Math.ceil(we.bottom) + 6;
    st.setProperty('--peekTop', peek + 'px');
    let news = 8;
    if (W >= 700) for (const id of UI_GROUPS[2][1]) { const r = hudRect(id); if (r && r.right > W - 348) news = Math.max(news, Math.ceil(H - r.top) + 6); }
    st.setProperty('--newsB', news + 'px');
    const hb = hudRect('hotbar');
    st.setProperty('--toastB', (hb ? Math.ceil(H - hb.top) + 8 : W >= 700 ? 40 : 132) + 'px');
    uiBtns();
  }
  function uiBtns() {
    const less = $('bUiLess'), more = $('bUiMore');
    if (!less) return;
    less.hidden = more.hidden = !PIX;
    const i = UI_STEPS.indexOf(cfg.ui), lim = Math.min.apply(null, uiFit) < cfg.ui ? ' (teils kleiner: Leiste ' + uiFit[0] + ' %, Rangliste ' + uiFit[1] + ' %, Truppen ' + uiFit[2] + ' %)' : '';
    less.disabled = i <= 0; more.disabled = i >= UI_STEPS.length - 1;
    less.title = 'Bedienung kleiner, jetzt ' + cfg.ui + ' %' + lim; more.title = 'Bedienung grösser, jetzt ' + cfg.ui + ' %' + lim;
    const m = $('mUi'); if (m) m.textContent = cfg.ui + ' %';
  }
  // d: a step up (1) or down (-1); or a size in percent
  function setUi(d) {
    const i = UI_STEPS.indexOf(cfg.ui), to = Math.abs(d) === 1 ? UI_STEPS[within(i + d, 0, UI_STEPS.length - 1)] : UI_STEPS.indexOf(d) >= 0 ? d : cfg.ui;
    cfg.ui = to; saveCfg(); fitHud(); uiBtns();
    const fit = Math.min.apply(null, uiFit);
    if (game && modalKind !== 'menu') toast('Bedienung ' + to + ' %' + (fit < to ? ' · was hier nicht Platz hat, bleibt kleiner' : ''));
  }
  function showSettings(back) {
    if (back) setBack = back;
    const top = $('modalCard').scrollTop;
    const slider = function (id, label, val) {
      return '<label class="setv" for="' + id + '"><span>' + label + '</span><input id="' + id + '" type="range" min="0" max="100" step="5" value="' + val + '"><b>' + val + ' %</b></label>';
    };
    let h = '<h2>Einstellungen</h2><h4>Ton</h4>' +
      '<label class="check" for="sMusic"><input id="sMusic" type="checkbox"' + (cfg.music ? ' checked' : '') + '>Musik</label>' +
      '<label class="check" for="sSfx"><input id="sSfx" type="checkbox"' + (cfg.sfx ? ' checked' : '') + '>Töne bei Aktionen</label>' +
      slider('vAll', 'Gesamt', cfg.vol.all) + slider('vMusic', 'Musik', cfg.vol.music) + slider('vSfx', 'Töne', cfg.vol.sfx) +
      '<button class="btn ghost" data-act="setTest" type="button">Ton testen</button>' +
      (PIX ? '<h4>Grafik</h4>' + ernstBox('sErnst') + sharpHtml() : '') +
      '<h4>Maus</h4><label class="check" for="sWheel"><input id="sWheel" type="checkbox"' + (cfg.wheelInv ? ' checked' : '') + '>Mausrad umkehren</label>' +
      '<p class="notes">Zoomt das Mausrad verkehrt herum (hinaus statt hinein), hier umschalten. Das gilt nur für dieses Gerät.</p>' +
      '<h4>Tastenkürzel</h4><p class="notes">Auf eine Taste klicken, dann die neue Taste drücken. Esc bricht ab. Ist die Taste schon vergeben, tauschen die beiden.</p>';
    KEYS.forEach(function (g) {
      h += '<h5>' + g[0] + '</h5>';
      g[1].forEach(function (r) {
        const moved = cfg.keys[r[0]] && cfg.keys[r[0]] !== r[0];
        h += '<div class="kr setk"><span>' + r[1] + '</span><button type="button" class="keyb' + (keyWait === r[0] ? ' wait' : '') + (moved ? ' moved' : '') + '" data-act="setKey:' + r[0] + '">' + (keyWait === r[0] ? 'Taste drücken …' : '<kbd>' + esc(keyName(keyOf(r[0]))) + '</kbd>') + '</button></div>';
      });
    });
    h += '<button class="btn ghost" data-act="setKeysReset" type="button">Tasten zurücksetzen</button>' +
      '<button class="btn" data-act="setDone" type="button">Fertig</button>';
    openModal(h, 'settings');
    $('modalCard').scrollTop = top;
    $('sMusic').addEventListener('change', function () { setSound('music', this.checked); });
    $('sSfx').addEventListener('change', function () { setSound('sfx', this.checked); });
    ernstOn('sErnst');
    $('sWheel').addEventListener('change', function () { cfg.wheelInv = this.checked; saveCfg(); });
    [['vAll', 'all'], ['vMusic', 'music'], ['vSfx', 'sfx']].forEach(function (x) {
      $(x[0]).addEventListener('input', function () { cfg.vol[x[1]] = +this.value; this.nextSibling.textContent = this.value + ' %'; applyVol(); });
      $(x[0]).addEventListener('change', function () { saveCfg(); });
    });
  }
  // 17.12.2026 (Blackout: «weit weg ist die Map verpixelt»): how sharp the map is far out where it is not
  // drawn by the graphics card (phones, computers without one), G.lowF in src/06_view.js
  const SHARP = [['spar', 'Sparsam', 'Wenig Speicher, grob: ein Punkt für bis zu 4 × 4 Felder.'],
    ['normal', 'Normal', 'Ein Punkt für höchstens 2 × 2 Felder, auf «Erde (leicht)» jedes Feld.'],
    ['fein', 'Fein', 'Jedes Feld einzeln. Braucht auf der grossen Erde etwa 190 MB, viermal so viel wie «Normal».']];
  // «Ernster Look» (src/06z_ernst.js): the same box in the menu and in the settings
  function ernstBox(id) { return PIX && G.Ernst && cfg.rework ? '<label class="check wide" for="' + id + '"><input id="' + id + '" type="checkbox"' + (cfg.ernst ? ' checked' : '') + '>Ernster Look (Test)</label>' : ''; }
  function ernstOn(id) { if ($(id)) $(id).addEventListener('change', function () { cfg.ernst = this.checked; G.Ernst.set(cfg.ernst); saveCfg(); }); }
  function sharpHtml() {
    const cur = SHARP.find(function (k) { return k[0] === cfg.schaerfe; }) || SHARP[1];
    let now = '';
    if (view && view.map) {
      if (view.glm) now = 'Auf diesem Gerät zeichnet die Grafikkarte die Karte, immer jedes Feld einzeln. Die Einstellung gilt nur ohne sie.';
      else { const f = view.lf || 1, mb = Math.round(view.picW * view.picH * 12 / 1048576); now = 'Gerade: ' + (f > 1 ? 'ein Punkt für ' + f + ' × ' + f + ' Felder' : 'jedes Feld einzeln') + ', etwa ' + mb + ' MB.'; }
    }
    return '<h4>Kartenschärfe</h4><div class="seg" id="sSharp">' + SHARP.map(function (k) {
      return '<button type="button" data-act="setSharp:' + k[0] + '" aria-pressed="' + (k === cur) + '">' + k[1] + '</button>';
    }).join('') + '</div><p class="notes">' + cur[2] + ' Gilt für die Karte von weit weg, wenn sie ohne Grafikkarte gezeichnet wird (Handy, Rechner ohne Grafikkarte). ' + now + '</p>';
  }
  function setSharp(k) {
    if (!G.SHARP || G.SHARP[k] === undefined) return;
    cfg.schaerfe = G.mapSharp = k; saveCfg();
    if (view && view.resharp) view.resharp();
    showSettings();
  }
  // a key pressed while an action waits for its new key
  function takeKey(e) {
    e.preventDefault(); e.stopPropagation();
    const k = e.key.toLowerCase(), d = keyWait;
    keyWait = '';
    if (k === 'escape') { showSettings(); return; }
    if (KEY_FIXED.indexOf(k) >= 0 || k.length > 1 && k.indexOf('arrow') !== 0) { toast(keyName(k) + ' ist fest vergeben'); showSettings(); return; }
    const other = KEY_DEFS.find(function (x) { return x !== d && keyOf(x) === k; });
    if (other) cfg.keys[other] = keyOf(d);   // swap
    cfg.keys[d] = k;
    for (const x in cfg.keys) if (cfg.keys[x] === x) delete cfg.keys[x];
    saveCfg();
    showSettings();
  }
  function settingsAct(what) {
    if (what === 'setTest') { G.Audio.resume(); snd('ui'); return; }
    if (what === 'setKeysReset') { cfg.keys = {}; keyWait = ''; saveCfg(); showSettings(); toast('Tasten zurückgesetzt'); return; }
    if (what === 'setDone') { keyWait = ''; if (setBack === 'start') showStart(); else if (game) showMenu(); else closeModal(); return; }
    if (what.indexOf('setSharp:') === 0) { setSharp(what.slice(9)); return; }
    if (what.indexOf('setKey:') === 0) { keyWait = keyWait === what.slice(7) ? '' : what.slice(7); showSettings(); }
  }

  function showMenu() {
    if (!mp) setPaused(true);
    openModal('<h2>' + (mp ? 'Menü' : 'Pause') + '</h2><p>' + (game.lv ? (game.lv.def.show ? 'Änderung · ' + esc(game.lv.def.title) : 'Level ' + game.lv.def.n + ' · ' + esc(game.lv.def.name)) : esc(game.map.name) + ' · ' + G.DIFF_NAMES[game.opts.difficulty] + (game.opts.lang ? ' · Langes Spiel' : '')) + '</p>' +
      '<button class="btn" data-act="resume" type="button">Weiterspielen</button>' +
      '<button class="btn ghost" data-act="help" type="button">So wird gespielt</button>' +
      '<button class="btn ghost" data-act="settings" type="button">Einstellungen</button>' +
      (PIX ? '<div class="uirow"><span>Grösse der Bedienung</span><button class="btn ghost" data-act="uiLess" type="button" aria-label="Kleiner">−</button><b id="mUi">' + cfg.ui + ' %</b><button class="btn ghost" data-act="uiMore" type="button" aria-label="Grösser">+</button></div>' : '') +
      ernstBox('mErnst') +
      (PIX && G.Spur ? '<label class="check wide" for="mSpur"><input id="mSpur" type="checkbox"' + (G.Spur.show ? ' checked' : '') + '>Handelswege zeigen (Shift + B)</label>' : '') +
      (PIX && netOk() ? '<button class="btn ghost" data-act="net" type="button">Aufstellung: verdichten, ausdünnen' + (window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? '' : ' (Taste N)') + '</button>' : '') +   // (16.12.2026: the only button for it in the pixel version)
      (PIX && !fsApp() ? '<button class="btn ghost" data-act="full" type="button">' + (fsEl() ? 'Vollbild verlassen' : 'Vollbild') + '</button>' : '') +
      '<label class="check wide" for="mMusic"><input id="mMusic" type="checkbox"' + (cfg.music ? ' checked' : '') + '>Musik</label>' +
      '<label class="check" for="mSfx"><input id="mSfx" type="checkbox"' + (cfg.sfx ? ' checked' : '') + '>Töne bei Aktionen</label>' +
      (game.lv && game.lv.def.show ? '<button class="btn ghost" data-act="nwRetry" type="button">Nochmals von vorn</button><button class="btn ghost" data-act="quit" type="button">Zur Liste der Änderungen</button>'
        : game.lv ? '<button class="btn ghost" data-act="lvRetry" type="button">Level neu starten</button><button class="btn ghost" data-act="quit" type="button">Zu den Levels</button>'
        : '<button class="btn ghost" data-act="quit" type="button">Spiel beenden</button>'), 'menu');
    $('mMusic').addEventListener('change', function () { setSound('music', this.checked); });
    $('mSfx').addEventListener('change', function () { setSound('sfx', this.checked); });
    ernstOn('mErnst');
    if ($('mSpur')) $('mSpur').addEventListener('change', function () { if (G.Spur.show !== this.checked) spurToggle(); });
  }
  function setSound(kind, v) {
    cfg[kind] = v; saveCfg();
    G.Audio.set(kind, v);
    const any = cfg.music || cfg.sfx;
    $('bSound').innerHTML = svg(any ? 'sound' : 'mute', 18);
    $('bSound').setAttribute('aria-label', any ? 'Ton aus' : 'Ton an');
    $('bSound').setAttribute('aria-pressed', any ? 'true' : 'false');
  }

  function onModalAct(what) {
    const h = game ? game.human : null, p = game ? game.players[infoId] : null;
    if (what === 'start') { showStart(); return; }
    if (what === 'close' || what === 'resume') { closeModal(); return; }
    if (what === 'goldcard') { $('modalCard').classList.remove('resCard'); showGoldCard(); return; }
    if (what.indexOf('bm:') === 0) { G.Baum.act(what); return; }
    if (what.indexOf('we:') === 0) { if (G.Welt) G.Welt.act(what); return; }
    if (what === 'help') { showHelp(false); return; }
    if (what === 'settings') { showSettings(game ? 'menu' : 'start'); return; }
    if (what === 'uiLess' || what === 'uiMore') { setUi(what === 'uiMore' ? 1 : -1); return; }
    if (what === 'full') { fsToggle(); closeModal(); return; }
    if (what === 'net') { closeModal(); setNet(true); return; }
    if (what.indexOf('set') === 0 && what !== 'settings') { settingsAct(what); return; }
    if (what === 'quit') { quitGame(); return; }
    if (what.indexOf('lv') === 0) { G.Feldzug.act(what); return; }
    if (what.indexOf('nw') === 0) { G.Neuheiten.act(what); return; }
    if (what === 'confirmBreak') { act({ k: 'break', p: p.id }); closeModal(); return; }
    if (what === 'ally') { act({ k: 'ally', p: p.id, say: 'Anfrage an ' + p.name + ' gesendet' }); return; }
    if (what === 'break') {
      openModal('<h2>Allianz brechen?</h2><p>Du wirst zum Verräter: 30 Sekunden lang verlieren Angreifer gegen dich nur halb so viele Truppen, und andere Nationen trauen dir weniger.</p>' +
        '<button class="btn danger" data-act="confirmBreak" type="button">Allianz mit ' + esc(p.name) + ' brechen</button>' +
        '<button class="btn ghost" data-act="close" type="button">Abbrechen</button>', 'confirm');
      return;
    }
    if (what === 'troops') { act({ k: 'don', p: p.id, g: 'troops', r: ratio, say: 'Truppen an ' + p.name + ' geschickt' }); return; }
    if (/^troops\d+$/.test(what)) { const r = +what.slice(6) / 100; act({ k: 'don', p: p.id, g: 'troops', r: r, say: fmtT(Math.min(h.troops * r, game.roomFor(p))) + ' Truppen an ' + p.name + ' geschickt' }); return; }
    if (what === 'gold') { act({ k: 'don', p: p.id, g: 'gold', say: 'Gold an ' + p.name + ' geschickt' }); return; }
    if (/^gold\d+$/.test(what)) { act({ k: 'don', p: p.id, g: 'gold', r: +what.slice(4) / 100, say: 'Gold an ' + p.name + ' geschickt' }); return; }
    if (/^arms\d+$/.test(what)) { act({ k: 'arms', p: p.id, u: +what.slice(4), say: plain(+what.slice(4)) + ' an ' + p.name + ' geliefert' }); return; }
    if (what === 'renew') { act({ k: 'renew', p: p.id }); dropAsk('r' + p.id); return; }
    if (what === 'tech') { showTech(); return; }
    if (what === 'unis') { showUnis(); return; }
    if (what.indexOf('unib:') === 0) { const back = modalKind === 'tech' ? showTech : showUnis; act({ k: 'uni', t: +what.slice(5), say: 'Uni gebaut' }); setTimeout(function () { if (game && (modalKind === 'tech' || modalKind === 'unis')) back(); }, 150); return; }
    if (what.indexOf('fly:') === 0) { const u = game.human.units.find(function (v) { return v.id === +what.slice(4); }); closeModal(); if (u) view.flyTo(u.x, u.y, Math.max(view.cam.z, 4)); return; }
    if (what.indexOf('tsel:') === 0) {
      if (performance.now() - techHeld < 700) return;   // the click after a long press, which queued the step
      // 28.11.2026: a second tap on the chosen box, or a double click, starts it, no need for the
      // button. The first tap opens the details above the boxes and moves them down, so the second
      // click of a double click lands elsewhere: within 450 ms it counts for the box of the first.
      const now = performance.now(), quick = now - tselAt < 450;
      const id = quick && techSel ? techSel : what.slice(5), box = document.querySelector('[data-act="tsel:' + id + '"]');
      tselAt = quick ? 0 : now;
      if ((quick || techSel === id) && box && box.classList.contains('can')) { tselGo = now; act({ k: 'research', id: id, say: 'Forschung gestartet' }); return; }
      if (quick) return;
      techSel = techSel === id ? '' : id; if (techSel) techBr = G.TECH_BY[techSel].br; showTech();
      { const tr = document.querySelector('#techCard .ttree'), bx = techSel && document.querySelector('#techCard .tcanvas [data-act="tsel:' + techSel + '"]');   // the chosen box in view sideways
        if (tr && bx && (bx.offsetLeft < tr.scrollLeft || bx.offsetLeft + bx.offsetWidth > tr.scrollLeft + tr.clientWidth)) tr.scrollLeft = bx.offsetLeft - (tr.clientWidth - bx.offsetWidth) / 2; }
      // the screen stays where it is; only if the explanation falls outside, it comes into view
      const d = $('tDetail'); if (d && d.scrollIntoView) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    if (what.indexOf('tinfo:') === 0) { techInfo(what === 'tinfo:1'); return; }
    if (what.indexOf('fund:') === 0) { act({ k: 'fund', v: +what.slice(5), say: 'Forschungsgeld geändert' }); return; }
    if (what.indexOf('tech:') === 0) { act({ k: 'research', id: what.slice(5), say: 'Forschung gestartet' }); return; }
    if (what.indexOf('tstop:') === 0) { act({ k: 'resstop', id: what.slice(6), say: 'Forschung gestoppt, die Punkte bleiben' }); return; }
    if (what.indexOf('tqueue:') === 0) { techQueue(what.slice(7)); return; }
    if (what.indexOf('tunq:') === 0) { act({ k: 'unqueue', id: what.slice(5), say: 'Aus der Warteschlange genommen' }); setTimeout(function () { if (modalKind === 'tech') showTech(); }, 150); return; }
    if (what.indexOf('tbr:') === 0) { techBr = what.slice(4); techSel = ''; showTech(); return; }   // the window follows by itself (hudTick)
    if (what.indexOf('take:') === 0) { const pr = what.split(':'); act({ k: 'techtake', p: +pr[2], id: pr[1], say: 'Gekauft' }); return; }
    if (what === 'give') { const sel = $('giveTech'), pr = $('givePrice'); if (sel && sel.value) act({ k: 'techoffer', p: p.id, id: sel.value, price: +pr.value, say: +pr.value ? 'Angebot an ' + p.name + ' geschickt' : 'An ' + p.name + ' geschenkt' }); return; }
    if (what === 'peace') { act({ k: 'peace', p: p.id }); dropAsk('f' + p.id); return; }
    if (what === 'spy') { if (!game.spying(h, p)) act({ k: 'spy', p: p.id }); return; }
    if (what === 'host') { act({ k: 'host', p: p.id, on: h.hostOk && h.hostOk[p.id] ? 0 : 1, say: h.hostOk && h.hostOk[p.id] ? 'Keine Stützpunkte mehr für ' + p.name : p.name + ' darf Stützpunkte bei dir bauen' }); return; }
    if (what === 'embargo') { act({ k: 'emb', p: p.id, on: h.embargo.has(p.id) ? 0 : 1 }); return; }
    if (what === 'show') {
      closeModal();
      if (p.nameSize) view.flyTo(p.nameX, p.nameY, within(26 / Math.max(1, p.nameSize) * 1.2, view.cam.z * 0.6, 8));
    }
  }

  // ---------- circle menu ----------
  function closeRadial() {
    if (G.Menu) G.Menu.close();
    $('radial').hidden = true; sel = null;
    if (view) view.mark = -1;
  }
  function openRadial(tile, sx, sy) {
    const h = game.human;
    if (game.eco && G.Menu) {   // «Rework»: a card with what makes sense there (src/07k_menu.js); an own building shows its own
      if (tile < 0) return; closeRadial(); if (!$('sheet').hidden) closeBuild();
      const en = h.alive ? G.Enge.hit(game, tile) : null; if (en) { G.Menu.open(en.t, sx, sy); return; }   // the sign of a strait
      const pl = h.alive ? hovShip(tile, 22) : null; if (pl && foeAir(pl)) { if (pinU !== pl) planeTap(tile); return; }   // a foreign plane: its card, with «Abfangen»
      const sh = h.alive ? shipNear(sx, sy) : null; if (sh) { G.Menu.open(tile, sx, sy, sh); return; }
      const o = h.alive ? ownHere(tile) : null; if (o) { openBuild(o.tile); return; }
      if (h.alive && !game.map.land[tile]) { const m = hovShip(tile, 26); if (m && m.type === UT.TRADE && m.owner !== h) { G.Menu.open(tile, sx, sy, m); return; } }   // (a merchant: war and capture right there, src/07t_enge.js)
      const f = h.alive ? foeAt(tile) : null;
      G.Menu.open(f ? f.tile : tile, sx, sy, f && !game.friendly(f.owner, h) ? f : null); return;
    }
    if (!h.alive) { if (game.owner[tile]) openInfo(game.owner[tile]); return; }
    const a = game.actionsAt(h, tile), R = $('radial');
    sel = a; view.mark = tile;
    R.style.left = within(sx, 118, Math.max(118, view.cw - 118)) + 'px';
    R.style.top = within(sy, 172, Math.max(172, view.ch - 230)) + 'px';
    let cap;
    if (!a.land) cap = 'Wasser';
    else if (a.own) cap = 'Dein Gebiet';
    else if (a.target) cap = a.target.name + ' · ' + (game.lang && PIX ? G.troopsSeen(game, a.target) : fmtT(a.target.troops));   // (15.12.2026, pixel version: in the fog a guess, as everywhere else)
    else cap = (game.fallout[tile] ? 'Verstrahltes Land' : 'Freies Land') + ' · ' + groundName(tile);
    if (a.land && a.target && game.map.cover) cap += ' · ' + groundName(tile);
    $('rCap').textContent = cap;
    let mode = '';
    if (a.canAttack) mode = 'attack';
    else if (a.boat) mode = 'boat';
    else if (!a.land && h.cnt[UT.WARSHIP] > 0) mode = 'ship';
    else if (a.locked && a.why === G.WAR_LOCK) mode = 'tech';   // Plan 3, step 4: not free yet, the way there
    const c = $('rC');
    c.dataset.mode = mode;
    c.classList.toggle('off', !mode);
    c.innerHTML = svg(mode === 'boat' ? 'boat' : mode === 'ship' ? 'warship' : mode === 'tech' ? 'flask' : 'sword', 28) + '<span>' + (mode === 'boat' ? 'Boot' : mode === 'ship' ? 'Schiff' : mode === 'tech' ? 'Forschung' : 'Angreifen') + '</span>';
    if (mode === 'tech') cap += ' · gesperrt';
    const near = a.own ? game.structNear(tile, 4) : null, canUp = !!near && near.owner === h && near.built;
    $('rN').firstChild.innerHTML = svg(canUp ? 'up' : 'hammer', 22) + '<span>' + (canUp ? 'Ausbau' : 'Bauen') + '</span>';
    if (canUp) cap = G.UNAME[near.type].replace('\u00AD', '') + ' · Stufe ' + near.level;
    $('rCap').textContent = cap;
    $('rE').disabled = !a.boat;
    const q = a.target, allied = !!q && h.allies.has(q.id), w = $('rW');
    w.classList.toggle('danger', allied);
    w.firstChild.lastChild.textContent = allied ? 'Brechen' : 'Allianz';
    w.disabled = !q || (!allied && !game.canRequestAlliance(h, q));
    R.hidden = false; radialAt = performance.now();
  }
  function radialAct(which) {
    if (!sel || performance.now() - radialAt < 260) return;
    const a = sel, h = game.human;
    if (which === 'C') {
      const mode = $('rC').dataset.mode;
      if (mode === 'attack') strikeAt(a.tile);
      else if (mode === 'boat') sendBoat(a);
      else if (mode === 'ship') act({ k: 'ship', t: a.tile, say: 'Kriegsschiff nimmt Kurs' });
      else if (mode === 'tech') { closeRadial(); toastLock(a.why); showTech(); return; }
      else toast(a.why || 'Hier nicht möglich');
    } else if (which === 'E') sendBoat(a);
    else if (which === 'N') { closeRadial(); openBuild(a.tile); return; }
    else if (which === 'S') {
      if (a.target) openInfo(a.target.id);
      else if (a.own) openInfo(h.id);
      else toast($('rCap').textContent);
    } else if (which === 'W') {
      const q = a.target;
      if (h.allies.has(q.id)) { infoId = q.id; onModalAct('break'); }
      else act({ k: 'ally', p: q.id, say: 'Anfrage an ' + q.name + ' gesendet' });
    }
    closeRadial();
  }
  function sendBoat(a) {
    act({ k: 'strike', t: a.tile, r: ratio, sea: 1, say: 'Boot läuft aus' });
  }

  // ---------- build menu ----------
  let buildTile = -1, sheetDrawn = 0;
  // the card is written anew while it is open (31.12.2026: gold, prices and the level stood still in it)
  function liveSheet(now) {
    if ($('sheet').hidden || buildTile < 0 || !game || !game.human.alive || (!now && performance.now() - sheetDrawn < 300)) return;
    fillBuild(buildTile);
  }
  function openBuild(tile) {
    if (G.Vorher) G.Vorher.n = 1;
    fillBuild(tile); if (buildTile < 0) return;
    $('sheet').scrollTop = 0; $('sheet').hidden = false; sheetAt = performance.now(); snd('open');
  }
  const upSum = function (h, u, n) { let s = 0; for (let i = 0; i < n; i++) s += game.upCost(h, u, i); return s; };
  // «Rework»: the card shows what the button under the pointer would bring (src/07o_vorher.js)
  function upLook(e) { const b = e.target.closest ? e.target.closest('[data-up]') : null, n = b ? +b.dataset.up : 1; if (!game || !game.eco || !G.Vorher || n === G.Vorher.n) return; G.Vorher.n = n; if (buildTile >= 0 && !$('sheet').hidden) fillBuild(buildTile); }
  function fillBuild(tile) {
    const h = game.human;
    buildTile = tile; sheetDrawn = performance.now();
    let html = '';
    const near = game.owner[tile] === h.id || game.eco ? game.structNear(tile, 4) : null;
    if (near && near.owner === h && near.built) {
      const top = G.maxLevel(near.type), max = near.level >= top, room = top - near.level;
      const one = game.upCost(h, near), rich = game.opts.infiniteGold;
      let bar;
      if (top > 10) bar = '<div class="lvbar" aria-label="Stufe ' + near.level + ' von ' + top + '"><i style="width:' + (100 * near.level / top) + '%"></i></div>';
      else {
        bar = '<div class="pips" aria-label="Stufe ' + near.level + ' von ' + top + '">';
        for (let i = 1; i <= top; i++) bar += '<i' + (i <= near.level ? ' class="on"' : '') + '></i>';
        bar += '</div>';
      }
      // three ways to buy: one level, five levels, or as many as the gold allows
      let btns = '';
      if (!max) {
        const five = Math.min(5, room), all = game.upgradePlan(h, near, room);
        let cost5 = 0;
        for (let i = 0; i < five; i++) cost5 += game.upCost(h, near, i);
        const btn = function (n, label, cost, ok) {
          return '<button class="upbtn" type="button" data-up="' + n + '"' + (ok ? '' : ' disabled') + '><span>' + label + '</span>' + (game.eco ? '<small>auf Stufe ' + (near.level + n) + '</small>' : '') + coin(cost) + '</button>';
        };
        const mt = game.eco && G.Welt && !rich ? G.Welt.mat(game, h, near.type, near.cls) : null;   // the material a level needs
        btns = (mt ? '<div class="upMat ' + (mt.ok ? 'ok' : 'no') + '"><i>' + G.Welt.icon(mt.k, 14) + '</i>' + fmt(mt.n) + ' ' + G.GOOD[mt.k].name + ' pro Stufe' + (mt.ok ? '' : h.autoB ? ', wird dazugekauft' : ', im Lager nur ' + fmt(h.st ? h.st[mt.k] : 0)) + '</div>' : '') + '<div class="uprow">' + btn(1, '+1 Stufe', one, rich || (h.gold >= one && (!mt || mt.ok || h.autoB)));
        if (room > 1) {
          btns += btn(five, '+' + five + ' Stufen', cost5, rich || (h.gold >= cost5 && all.n >= five));
          if (!game.eco) btns += btn(all.n || 1, all.n > 1 ? 'Max: +' + all.n : 'Max', all.n ? all.cost : one, all.n > 0);
          else if (all.n > 1 && all.n !== five) btns += btn(all.n, 'Alles: +' + all.n, all.cost, true);
        }
        btns += '</div>';
      }
      // «Langes Spiel»: shelters, an upgrade of the city
      if (game.lang && near.type === UT.CITY) {
        if (near.uni) {
          const r = h.lab && h.lab[game.labUnis(h).indexOf(near)];   // one university, one step (16.12.2026)
          btns += '<div class="uprow"><small>Uni: ' + (r ? 'forscht an «' + esc(G.TECH_BY[r.id].name) + '»' : 'frei, wähle unter «Forschung»') + ' · ' + (Math.round(game.uniRate(near) * 100) / 10).toLocaleString('de-CH') + ' Punkte/s</small></div>';
        } else { const un = game.uniNeed(h); btns += '<div class="uprow"><button class="upbtn" type="button" data-uni="1"' + (near.level >= un.lv && (rich || h.gold >= un.cost) ? '' : ' disabled') + '><span>Uni bauen' + (near.level < un.lv ? ' (ab Stufe ' + un.lv + ')' : '') + '</span>' + coin(un.cost) + '</button></div>'; }
      }
      if (game.lang && !game.eco && near.type === UT.PORT) btns += '<div class="uprow"><button class="upbtn" type="button" data-fleet="1"><span>Liste aller Schiffe und Flugzeuge</span></button></div>';
      if (near.repWait) btns += G.Handel.fixRow(game, h, near);
      else if (near.repLv) btns += game.eco ? '<div class="uprow"><small>Reparatur ' + Math.ceil(near.repT / 10) + ' s · ' + (rich ? 0 : fmt(near.repC)) + ' Gold · +' + near.repLv + '</small></div>' : '<div class="uprow"><small>Beschädigt: wird von selbst repariert, noch etwa ' + Math.ceil(near.repT / 10) + ' s und ' + (rich ? 0 : fmt(near.repC)) + ' Gold. Danach wieder +' + near.repLv + (near.repLv === 1 ? ' Stufe' : ' Stufen') + '' + (near.type === UT.CITY ? '; bis dahin wachsen hier nur halb so viele Truppen.' : '.') + (!rich && h.gold < 1 ? ' Kein Gold: die Reparatur wartet.' : '') + '</small></div>';
      if (game.lang && near.type === UT.CITY) btns += near.shelter ? '<div class="uprow"><small>Schutzräume ✓</small></div>' : '<div class="uprow"><button class="upbtn" type="button" data-shelter="1"' + (rich || h.gold >= G.LANG.shelterCost ? '' : ' disabled') + '><span>Schutzräume</span>' + coin(G.LANG.shelterCost) + '</button></div>';
      const vt = near.type === UT.SAM && near.cls ? (near.cls === 2 ? RADAR : near.cls === 3 ? GUN : ABM) : near.type === UT.SILO && near.cls ? 3.5 : near.type;
      html += '<div class="scard"><div class="shead"><span class="ic big">' + svg(BUILD.find(function (b) { return b.t === vt; }).icon, PIX ? 40 : 30) + '</span>' +
        '<div class="sinfo"><b>' + (game.eco && near.type === UT.SILO && near.cls === 1 ? 'Flugplatz' : vt === GUN ? 'Flugabwehrkanone' : G.UNAME[near.type]) + ' · Stufe ' + near.level + (top > 10 ? ' von ' + top : '') + '</b>' + bar +
        (game.eco && G.Vorher && !max ? (near.still > game.ticks ? goldLine(near) : '') + '</div></div>' + G.Vorher.html(game, h, near, Math.min(G.Vorher.n, room), G.Vorher.n > 1 ? upSum(h, near, Math.min(G.Vorher.n, room)) : one) : '<small>Jetzt: ' + levelText(near.type, near.level, near.cls) + '</small>' +
        goldLine(near) +
        (max ? '<small>' + (top === 1 ? 'Hat keine Stufen' : 'Höchste Stufe erreicht') + '</small>' : '<small class="next">Stufe ' + (near.level + 1) + ': ' + levelText(near.type, near.level + 1, near.cls) + '</small>') + '</div></div>') + (game.eco && G.Welt ? (near.type === UT.PORT || G.isField(near) ? btns + G.Welt.card(game, h, near) : G.Welt.card(game, h, near) + btns) + '' : levelTable(h, near) + btns) + '</div>';
    }
    const cell = function (b, key) {
      const plane = game.lang && fromField(b.t), nuke = b.t >= UT.ATOM && !plane;
      let ok, note, cost = costOf(h, b.t);
      if (nuke) {
        const s = game.readySilo(h, tile);
        ok = s.any && h.gold >= cost;
        note = !s.any ? 'Dafür brauchst du ein Raketensilo' + (game.lang && game.subCan(h, b.t) ? ' oder ein U-Boot' : '') : h.gold < cost ? 'Zu wenig Gold' : 'Ziel wählen und abfeuern';
      } else {
        const c = game.buildCheck(h, real(b.t).u, tile, real(b.t).cls);
        ok = c.ok; note = c.ok ? noteOf(b) : c.why; cost = c.cost;
      }
      const have = ownBadge(h, b.t);
      // a warship laid up in a port sails out first; a second button builds a new one all the same
      const lager = b.t === UT.WARSHIP || b.t === BS || b.t === 7.2 || b.t === 7.3 || b.t === 7.4 || b.t === 7.7 ? game.stored(h, real(b.t).cls) : 0;
      if (lager && ok) note = 'Aus dem Lager (' + lager + ' im Hafen), gratis';
      const extra = lager ? '<button class="item" type="button" data-t="' + b.t + '" data-fresh="1"><span class="ic">' + svg(b.icon, PIX ? 30 : 24) + '</span><b>Neu bauen</b><small>' + esc(b.note) + '</small>' + coin(costOf(h, b.t)) + '</button>' : '';
      return extra + '<button class="item' + (nuke ? ' nuke' : '') + (!game.opts.infiniteGold && h.gold < cost ? ' poor' : '') + '" type="button" data-t="' + b.t + '"' + (ok ? '' : ' disabled') + '><kbd>' + (key === undefined ? b.key : key).toUpperCase() + '</kbd>' + badge(have) +
        '<span class="ic">' + svg(b.icon, PIX ? 30 : 24) + '</span><b>' + G.UNAME[b.t] + '</b><small>' + esc(note) + '</small>' + coin(cost) + '</button>';
    };
    if (game.eco) {
      // «Rework» (31.12.2026): only the building itself, new ones come from the bar
      if (!html) { closeBuild(); return; }
    } else if (game.lang) {
      // «Langes Spiel»: the same four groups as the bar, as tabs (big enough for a finger)
      html += groupTabs('stab') + '<div class="grid">' + groupItems(barGroup).map(function (c) { return cell(c.b, c.key); }).join('') +
        (game.lang && barGroup === 0 && !PIX ? '<button class="item" type="button" data-unis="1"><span class="ic">' + svg('flask', 24) + '</span><b>Uni</b><small>Öffnet die Forschung; ohne Uni dort «Uni bauen» (Stadt ab Stufe ' + G.LANG.uniLevel + ')</small></button>' : '') +
        (barGroup >= 2 ? '<button class="item" type="button" data-fleet="1"><span class="ic">' + svg('table', 24) + '</span><b>Liste</b><small>Alle eigenen Schiffe und Flugzeuge</small></button>' : '') + '</div>';
    } else {
      html += '<h3>Gebäude</h3><div class="grid">' + BUILD.filter(function (b) { return b.t <= UT.CLOAK && offered(b.t); }).map(function (b) { return cell(b); }).join('') + '</div>';
      html += '<h3>Flotte und Raketen</h3><div class="grid">' + BUILD.filter(function (b) { return b.t > UT.CLOAK && offered(b.t); }).map(function (b) { return cell(b); }).join('') + '</div>';
    }
    put($('sheetBody'), html); $('sheet').classList.toggle('one', !!game.eco);
    { const t = $('sheet').querySelector('h2'), n = game.eco ? 'Ausbauen' : 'Bauen'; if (t.textContent !== n) t.textContent = n; }
    put($('purse'), svg('gold', 15) + (game.opts.infiniteGold ? '∞' : fmt(h.gold)));
    view.mark = tile;
    view.selUnit = near && near.owner === h && near.built ? near : null;     // its reach as a circle (drawReach)
  }
  // Build at a tile, or start aiming a bomb at it. Used by the menu and by the keys.
  function doBuild(t, tile, fresh) {
    if (!offered(t)) { toast(plain(t) + ': in diesem Level noch gesperrt'); snd('deny'); return; }
    if (t >= UT.ATOM) {
      const h = game.human, s = game.readySilo(h, tile);
      if (!s.any && !(game.lang && fromField(t))) { toast('Dafür brauchst du ein Raketensilo' + (game.lang && game.subCan(h, t) ? ' oder ein U-Boot' : '')); snd('deny'); return; }
      startAim(t, tile);
      return;
    }
    const r = real(t);
    act({ k: 'build', u: r.u, cls: r.cls, t: tile, fresh: fresh ? 1 : 0, say: r.u === UT.MINE ? 'Seemine gelegt' : r.u === UT.WARSHIP ? plain(t) + (fresh || !game.stored(game.human, r.cls) ? ' läuft aus' : ' läuft aus dem Lager aus') : plain(t) + (game.opts.instantBuild ? ' gebaut' : ' wird gebaut') });
  }
  // «Langes Spiel»: an enemy bomb on its way to an own city puts a button «Evakuieren» at the top
  // (src/04c_lang.js, cityThreat, evacuate); at most three cities, the one hit first on top
  function showEvac() {
    const el = $('evac'), h = game.human, list = [];
    for (const u of h.units) {
      if (u.type !== UT.CITY || !u.built) continue;
      const th = game.cityThreat(u);
      if (th) list.push({ u: u, eta: th.eta, n: th.n });
    }
    list.sort(function (a, b) { return a.eta - b.eta; });
    let s = '';
    for (const e of list.slice(0, 3)) {
      const done = game.evacuated(e.u);
      s += '<div class="ev"><span><b>' + esc(plain(e.n.type)) + '</b> auf Stadt Stufe ' + e.u.level + (e.u.shelter ? ' (Schutzräume)' : '') + ' · ' + Math.ceil(e.eta / 10) + ' s</span>' +
        '<button type="button" data-evac="' + e.u.tile + '"' + (done ? ' disabled>Evakuiert' : '>Evakuieren') + '</button></div>';
    }
    put(el, s);
    el.hidden = !s;
  }
  // «Langes Spiel»: the research window (src/04c_lang.js, G.TECH). Five tiers in columns, the
  // branches in rows; a tap on a step that can be started gives it to a free university.
  // «Langes Spiel», the research window (27.11.2026): one row per branch, its five tiers as boxes
  // with a short name and a sign; done, open, locked by time, needing another first, shut out by an
  // «oder» and running look different. What a step does shows only once it is tapped (or with the
  // mouse over it). Points and universities on top.
  const TSHORT = {
    blitz: ['Blitzkrieg', 'sword'], tief: ['Tiefenvert.', 'defense'],
    auf1: ['Radar', 'radar'], radB: ['Radar billiger', 'radar'], auf2: ['Radar ×1.5', 'radar'], spy2: ['Spione', 'people'], reco: ['Aufklärer', 'recon'], auf3: ['Tarnung sehen', 'cloak'], auf4: ['Frühwarnung', 'radar'], auf5: ['Satellit', 'target'],
    abw1: ['Flugabwehr', 'sam'], abw2: ['+1 Schuss', 'sam'], schutz: ['Schutzräume', 'defense'], abw3a: ['+1 Schuss', 'sam'], abw3b: ['Reichweite', 'target'], abm3: ['ABM: Atom', 'abm'], schutz2: ['Schutz 30 %', 'defense'],
    abw4: ['Nachladen', 'sam'], samS: ['Schnelle Abfang.', 'sam'], abmR: ['ABM: Reichweite', 'abm'], abm4: ['ABM: H-Bombe', 'abm'], zivil: ['Zivilschutz', 'people'], abm5: ['ABM: MIRV', 'abm'], abw5: ['Gegen Tarn', 'stealth'],
    rak1: ['Marschflug.', 'cruise'], rak2: ['Streubombe', 'cluster'], cruR: ['Reichweite', 'target'], cruS: ['Tempo', 'cruise'], srbR: ['Reichweite', 'target'], rak3a: ['Bunkerbr.', 'bunker'], rak3b: ['Thermobar', 'thermo'], rakA1: ['Sprengkraft', 'cruise'],
    rak4: ['Kurzstrecke', 'srbm'], rakA2: ['Sprengkr. 50 %', 'cruise'], hyper: ['Hyperschall', 'srbm'],
    atom: ['Atombombe', 'atom'], atomA: ['Schneller scharf', 'atom'], hydro: ['H-Bombe', 'hydro'], mirv: ['MIRV', 'mirv'],
    heer1: ['Eingraben', 'defense'], infra: ['Infrastruktur', 'city'], heer2: ['Schienen', 'factory'], heer3a: ['Warthog', 'bomber'], heer3b: ['Apache', 'recon'], posten: ['Posten ×1.3', 'defense'],
    heer4: ['Panzerkeil', 'sword'], heer5: ['Eingraben max', 'defense'], pionier: ['Pioniere', 'hammer'],
    luft1: ['Flugplatz', 'airfield'], luft2: ['Abfangjäger', 'recon'], jagdS: ['Jäger schneller', 'recon'], bombS: ['Bomber schneller', 'bomber'], bombH: ['Schwere Bomben', 'bomber'], luft3: ['Betankung', 'airfield'], luftbr: ['Luftbrücke', 'airfield'], luft4: ['Bomber', 'bomber'], luft5: ['Tarnbomber', 'stealth'],
    werft: ['Werften', 'port'], zPanz: ['Zerst. Panzer', 'warship'], bsS: ['Schlachts. schnell', 'battleship'], ubS: ['U-Boot schnell', 'sub'], tPanz: ['Träger Panzer', 'carrier'], ubsonar: ['U-Boot-Sonar', 'sub'], ub1: ['U-Boot', 'sub'], mar2: ['Zerst. schnell', 'warship'], bs2: ['Schlachts. Panzer', 'battleship'], mine: ['Seeminen', 'mine'], rads: ['Radarschiff', 'radar'],
    sonar: ['Sonar', 'warship'], bs3: ['Geschütze', 'battleship'], ub2: ['Leise U-Boote', 'sub'], abws: ['Abwehrschiff', 'abm'], marinf: ['Marineinf.', 'troops'],
    mar4: ['Flak an Bord', 'warship'], bs4: ['Granaten', 'battleship'], ub4: ['Torpedos', 'sub'], traeger: ['Träger', 'carrier'], ub3: ['Raketen-U-Boot', 'sub'], geleit: ['Geleitschutz', 'carrier'],
    wirt1: ['Industrie', 'factory'], wirt2: ['Fliessband', 'factory'], wirt3: ['Automaten', 'factory'], handel1: ['Welthandel', 'port'], lager: ['Lager', 'factory'], indu: ['Rüstung', 'hammer'], sprit: ['Motoren', 'hammer'], volk: ['Grossstadt', 'city'],
    grenz1: ['Grenzen', 'defense'], sturm1: ['Sturmtrupp', 'sword'], moral: ['Wille', 'people'], tarnb: ['Tarnbomber', 'stealth'], jagdR: ['Reichweite', 'target'], bombT: ['Störsender', 'bomber'], tarnA: ['Atombombe', 'atom'], cvH: ['Hangar', 'carrier'],
    panzP: ['Panzerung', 'defense'], panzM: ['Motoren', 'hammer'], panzA: ['Kanone', 'sword']
  };
  let techSwipe = null, techSwiped = -1e9;
  let techSel = '', techHtml = '', techPress = false, techDrag = null;   // techPress: a finger or button is down, so a click is not lost to a redraw
  let tselAt = 0, tselGo = 0;   // when a box of the research tree was last tapped, when a tap last started one (double click)
  let techHold = null, techHeld = 0;   // a finger held on a box (long press: into the queue), when that last happened
  let techBr = '';   // the branch shown (29.11.2026: one tab per branch)
  // the steps running, as id -> points
  // 16.12.2026: right click (a long press with a finger) puts a step into the research queue; with
  // nothing running it starts at once
  function techQueue(id) {
    const h = game.human, t = G.TECH_BY[id];
    if (!t) return;
    act({ k: 'queue', id: id, say: h.lab && h.lab.length ? 'In der Warteschlange: ' + t.name : 'Forschung gestartet: ' + t.name });
    setTimeout(function () { if (modalKind === 'tech') showTech(); }, 150);
  }
  // «Rework»: a step also costs gold, once, when it starts
  function goldNeed(h, id) { return !game.eco || (h.techPaid && h.techPaid[id]) ? '' : ' und ' + fmt(game.techGold(h, id)) + ' Gold'; }
  function techRun(h) { const run = {}; if (h.lab) for (const r of h.lab) run[r.id] = r.pts; return run; }
  function techState(h, t, run, free) {
    const done = game.has(h, t.id), gone = h.tech && h.tech[t.id] === -1, why = game.techWhy(h, t.id), pts = run[t.id];
    // Plan 1, step 5 (15.12.2026): `lock`, the short reason under a locked box: the time left (it said
    // «45′», read as «level 45»), the research missing first, or the other side of an «or»
    if (done) return { cls: 'done', line: 'Erforscht' };
    if (gone) { const o = G.techList(game).find(function (x) { return x.or === t.or && x.id !== t.id && game.has(h, x.id); }); return { cls: 'gone', line: 'Ausgeschlossen: ' + (o ? '«' + o.name + '» ist erforscht, es gibt nur das eine oder das andere' : 'die andere Wahl ist erforscht'), lock: 'ausgeschlossen' }; }
    const qi = h.queue ? h.queue.indexOf(t.id) : -1;
    if (qi >= 0 && pts === undefined) return { cls: 'queued', line: 'In der Warteschlange, Platz ' + (qi + 1) + (why ? ' (wartet: ' + why + ')' : ''), sub: 'Platz ' + (qi + 1) };
    if (pts !== undefined) { const pct = Math.floor(100 * pts / game.techCost(t.id)); return { cls: 'run', line: 'Läuft: ' + Math.floor(pts) + ' / ' + game.techCost(t.id) + ' Punkte (' + pct + ' %)', pct: pct, sub: pct + ' %' }; }
    if (!game.tierOpen(t.tier)) {
      const left = G.LANG.tierFrom[t.tier - 1] - (game.ticks - game.playStart + game.langEarly), m = Math.max(1, Math.ceil(left / 600));
      return { cls: 'time', line: 'Gesperrt: Stufe ' + t.tier + ' öffnet in ' + m + ' min (ab Minute ' + Math.round(G.LANG.tierFrom[t.tier - 1] / 600) + ')', lock: 'in ' + m + ' min' };
    }
    if (why) { const miss = (game.eco ? G.ecoNeeds(t) : t.needs).find(function (n) { return !game.has(h, n); }); return { cls: 'need', line: 'Gesperrt: ' + why, lock: miss ? 'zuerst ' + (TSHORT[miss] || [G.TECH_BY[miss].name])[0] : 'gesperrt' }; }
    return { cls: free ? 'can' : 'wait', line: game.techCost(t.id) + ' Punkte' + goldNeed(h, t.id) + (free ? '' : h.units.some(function (u) { return u.uni; }) ? ' · jede Uni forscht schon (Rechtsklick: Warteschlange)' : ' · keine Uni') };
  }
  // Points per second of all universities, with research money (Paket 9), shared among what runs.
  function techRate(h) { return game.labRate(h) * 10; }
  // 30.11.2026: was a second `clock`, which replaced the one above for the whole page, so the
  // game clock showed «7:20.100000000000023»; the one above already rounds, so it is simply gone

  // The research beside the gold (28.11.2026): what runs, how far, points per second.
  function showTechStat(h) {
    const el = $('statTech');
    if (!game.lang) { el.hidden = true; return; }
    el.hidden = false;
    const runs = h.lab || [];
    const rate = techRate(h), r1 = (Math.round(rate * 10) / 10).toLocaleString('de-CH');
    if (!runs.length) { $('sTech').textContent = h.units.some(function (u) { return u.uni; }) ? 'frei' : 'keine Uni'; $('sTechSub').textContent = game.eco ? (h.units.some(function (u) { return u.uni; }) ? 'nichts läuft' : 'Forschung') : r1 + ' Punkte/s'; el.title = 'Forschung'; return; }
    const a = runs[0], cost = game.techCost(a.id);
    $('sTech').textContent = Math.floor(a.pts) + ' / ' + cost;
    $('sTechSub').textContent = Math.floor(100 * a.pts / cost) + ' % · ' + r1 + ' Punkte/s' + (runs.length > 1 ? ' · +' + (runs.length - 1) : '');
    el.title = runs.map(function (r) { return G.TECH_BY[r.id].name + ': ' + Math.floor(r.pts) + ' / ' + game.techCost(r.id) + ' Punkte'; }).join('\n');
  }
  // Detail of a step (28.11.2026): what you have, what it needs, what is missing, how long it takes.
  function techNeed(h, st, run) {
    if (game.has(h, st.id)) return '';
    const bar = function (q) { return '<div class="tbar"><i style="width:' + Math.round(100 * within(q, 0, 1)) + '%"></i></div>'; };
    const need = game.techCost(st.id), on = run[st.id] !== undefined, have = on ? run[st.id] : (h.techPts && h.techPts[st.id]) || 0, miss = Math.max(0, need - have);
    // its share of the points: split among what runs (with it, if it is not running yet)
    const n = (h.lab ? h.lab.length : 0) + (on ? 0 : 1), rate = techRate(h) / Math.max(1, n), secs = rate > 0 ? Math.ceil(miss / rate) : 0;
    return bar(have / need) + '<div class="tneed"><span>Du hast <b>' + Math.floor(have) + '</b> Punkte</span><span>Braucht <b>' + need + '</b></span><span>Fehlt <b>' + Math.ceil(miss) + '</b></span>' +
      (rate > 0 ? '<span>Etwa <b>' + clock(secs) + '</b>' + (n > 1 ? ' (die Punkte teilen sich auf ' + n + ' Forschungen auf)' : '') + '</span>' : '<span>Keine Uni</span>') + '</div>';
  }
  // 13.12.2026 (Blackout: «the research tree as in Nordhold»): four coloured cards side by side, every
  // branch of a card as its own small tree of square icons (a step under the step it needs first,
  // G.techParent), lines between them in the card's colour once the upper step is done; the chosen
  // step explained in a panel beside the cards. The research itself is as before (universities).
  const TCARDS = [
    { k: 'land', name: 'Land', br: ['Doktrin', 'Heer'] },
    { k: 'schutz', name: 'Schutz', br: ['Aufklärung', 'Abwehr'] },
    { k: 'luft', name: 'Luft', br: ['Raketen', 'Atomwaffen', 'Luftwaffe'] },
    { k: 'meer', name: 'Meer', br: ['Marine'] }
  ];
  const cards = function () { return TCARDS; };
  // Plan 1, step 5 (15.12.2026): a name under every box (TSHORT), and under a locked one why; so the
  // columns are wider (NP) and the rows further apart (NLL: the name and reason under a box). Real
  // «or» pairs stand in one frame with «oder» between them; steps that do not belong together stand
  // apart (a gap between the trees of a branch, RG: «Infrastruktur» and «Totaler Krieg» looked like
  // a pair). Four looks: done, possible, running, locked (with the lock and its reason).
  const NS = 36, NP = 58, NLL = 34, NGY = 36, NLB = 26, NBR = 24, RG = 24, NE = (NP - NS) / 2;   // NE: room at the edges for the names
  function techCardOf(br) { for (const c of cards()) if (c.br.indexOf(br) >= 0) return c; return TCARDS[0]; }
  // 16.12.2026 (wish: «all four areas side by side on the PC, scroll sideways where the screen is too
  // small»): a card is at most TW wide. Its trees (a root with all below it, an «or» pair of roots
  // together) wrap into rows, in the order of the branches; a row is centred. So the four cards are
  // narrow and stand in one row (CSS: #techCard .ncards), on a phone one under the other.
  const NRG = 10;   // between two rows
  let treeW = 0;   // the widest tree of the four, so all four cards are as wide (showTech)
  function techCardTree(h, card, run, free) {
    const TW = innerWidth < 900 ? Math.max(300, innerWidth - 94) : 772;   // a phone: one card under the other, each as wide as the screen
    const units = [];
    for (const br of card.br) {
      const list = G.techList(game).filter(function (t) { return t.br === br; }), kids = {}, roots = [];
      if (!list.length) continue;
      for (const t of list) { const pa = G.techParent(t); if (pa) (kids[pa] || (kids[pa] = [])).push(t); else roots.push(t); }
      roots.forEach(function (r, i) {
        if (i && r.or && r.or === roots[i - 1].or) units[units.length - 1].roots.push(r);
        else units.push({ br: br, roots: [r], kids: kids });
      });
    }
    // each tree laid out from x 0: leaves side by side, a parent over the middle of its children
    for (const u of units) {
      const pos = {}, all = [];
      let cx = 0, deep = 0;
      const place = function (t, d) {
        deep = Math.max(deep, d); all.push(t);
        const k = u.kids[t.id] || [];
        if (!k.length) { pos[t.id] = { x: cx, d: d }; cx += NP; return; }
        for (const c of k) place(c, d + 1);
        pos[t.id] = { x: (pos[k[0].id].x + pos[k[k.length - 1].id].x) / 2, d: d };
      };
      for (const r of u.roots) place(r, 0);
      u.pos = pos; u.all = all; u.deep = deep; u.w = cx - NP + NS;
    }
    // into rows: the next tree beside the last where it fits, else a new row
    const rows = [];
    let row = null;
    for (const u of units) {
      const last = row && row.units[row.units.length - 1], gap = last ? (last.br === u.br ? RG + NP - NS : NBR) : 0;   // (in a branch as before: RG beside the room of a column)
      if (!row || row.w + gap + u.w > TW - 2 * NE) { row = { units: [], w: 0, deep: 0 }; rows.push(row); u.x = 0; }
      else u.x = row.w + gap;
      row.w = u.x + u.w; row.deep = Math.max(row.deep, u.deep); row.units.push(u);
    }
    let W = 0;
    for (const r of rows) W = Math.max(W, r.w + 2 * NE);
    let lines = '', boxes = '', labels = '', frames = '', y0 = 0;
    for (const r of rows) {
      const ox = (W - r.w) / 2;
      // a label over each branch of the row
      for (let a = 0; a < r.units.length;) {
        let b = a;
        while (b + 1 < r.units.length && r.units[b + 1].br === r.units[a].br) b++;
        const lx = ox + r.units[a].x, lw = r.units[b].x + r.units[b].w - r.units[a].x;
        labels += '<span class="nbr" style="left:' + (lx + lw / 2 - Math.max(lw, 60) / 2) + 'px;top:' + y0 + 'px;width:' + Math.max(lw, 60) + 'px">' + esc(r.units[a].br) + '</span>';
        a = b + 1;
      }
      for (const u of r.units) {
        const X = function (id) { return ox + u.x + u.pos[id].x; }, Y = function (id) { return y0 + NLB + u.pos[id].d * (NS + NGY); };
        // the «or» pairs of this tree: one frame round both, «oder» between them
        const ors = {};
        for (const t of u.all) if (t.or) (ors[t.or] || (ors[t.or] = [])).push(t.id);
        for (const k in ors) {
          const ids = ors[k].sort(function (a, b) { return u.pos[a].x - u.pos[b].x; });
          if (ids.length < 2 || ids.some(function (id) { return u.pos[id].d !== u.pos[ids[0]].d; })) continue;
          const fx = X(ids[0]) - 14, fy = Y(ids[0]) - 7, fw = X(ids[ids.length - 1]) + NS + 14 - fx;
          let mid = '';
          for (let i = 1; i < ids.length; i++) mid += '<i style="left:' + ((X(ids[i - 1]) + NS + X(ids[i])) / 2 - fx) + 'px">oder</i>';
          frames += '<div class="nor" style="left:' + fx + 'px;top:' + fy + 'px;width:' + fw + 'px;height:' + (NS + NLL + 10) + 'px">' + mid + '</div>';
        }
        for (const t of u.all) {
          const pa = G.techParent(t);
          if (pa) {
            // from under the name of the upper step, so the line never runs through a name
            const x1 = X(pa) + NS / 2, y1 = Y(pa) + NS + NLL, x2 = X(t.id) + NS / 2, y2 = Y(t.id), ym = y1 + (y2 - y1) / 2;
            lines += '<path d="M' + x1 + ' ' + y1 + 'V' + ym + 'H' + x2 + 'V' + y2 + '"' + (game.has(h, pa) ? ' class="on"' : '') + '/>';
          }
          const x = techState(h, t, run, free), sh = TSHORT[t.id] || [t.name, 'flask'], look = x.lock ? 'lock' : x.cls === 'wait' ? 'can wait' : x.cls;
          boxes += '<button type="button" class="nk ' + look + ' ' + x.cls + (techSel === t.id ? ' sel' : '') + '" style="left:' + X(t.id) + 'px;top:' + Y(t.id) + 'px;--nw:' + (NP - 2) + 'px" data-act="tsel:' + t.id + '" title="' + esc(t.name + ': ' + t.what + ' (' + x.line + ')') + '" aria-label="' + esc(t.name + ', ' + x.line) + '">' +
            svg(sh[1], 20) + (x.cls === 'done' ? '<em>✓</em>' : x.lock ? '<em class="lk">' + svg('lock', 10) + '</em>' : '') +
            (x.pct !== undefined ? '<u style="width:' + x.pct + '%"></u>' : '') +
            '<span class="nn">' + esc(sh[0]) + (x.lock || x.sub ? '<small>' + esc(x.lock || x.sub) + '</small>' : '') + '</span></button>';
        }
      }
      y0 += NLB + r.deep * (NS + NGY) + NS + NLL + NRG;
    }
    const H = y0 - NRG;
    treeW = Math.max(treeW, W);
    return '<div class="ntree"><div class="ncanvas" style="width:' + W + 'px;height:' + H + 'px"><svg width="' + W + '" height="' + H + '">' + lines + '</svg>' + frames + labels + boxes + '</div></div>';
  }
  // 16.12.2026 (Blackout: «the box with the infos, let me swipe it away and back»): the panel can be swiped
  // aside (or put away with its arrow); a narrow tab stays, a swipe or a tap on it brings the panel back.
  // Kept in the settings (cfg.techInfo), so it stays away the next time too. The swipe: techSwipe below.
  function techSide(h, run, free, unis) {
    const L = G.LANG, st = techSel && G.TECH_BY[techSel];
    if (cfg.techInfo === false) return '<button type="button" class="ntab' + (st ? ' c-' + techCardOf(st.br).k : '') + '" data-act="tinfo:1" aria-label="Infos zeigen">' + '<i>‹</i><b>Infos' + (st ? ': ' + esc(st.name) : '') + '</b></button>';
    const hide = '<button type="button" class="nhide" data-act="tinfo:0" title="Infos ausblenden (oder wegwischen)" aria-label="Infos ausblenden">›</button>';
    if (!st) return '<div class="nside">' + hide + '<b class="nst">Forschung</b><p>Tippe ein Kästchen an: hier steht, was es tut, was es braucht und was es kostet. Zweimal tippen (oder Doppelklick): gleich erforschen. Rechtsklick (am Handy lange drücken): in die Warteschlange, es beginnt, sobald eine laufende Forschung fertig ist.</p><p class="nmut">Von oben nach unten: was ein Kästchen freischaltet, steht darunter. Hell ist möglich, mit Haken erforscht, mit Schloss gesperrt (darunter warum). Im Rahmen mit «oder» gibt es nur das eine oder das andere.</p></div>';
    const x = techState(h, st, run, free), card = techCardOf(st.br), sh = TSHORT[st.id] || [st.name, 'flask'];
    let s = '<div class="nside c-' + card.k + ' ' + x.cls + '" id="tDetail">' + hide + '<div class="nhd">' + svg(sh[1], 26) + '<div><b class="nst">' + esc(st.name) + '</b><small>' + esc(card.name) + ' · ' + esc(st.br) + ' · Stufe ' + st.tier + (st.or ? ' · <i>oder</i>' : '') + '</small></div></div>' +
      '<p>' + esc((game.rework && G.TECH_RE[st.id]) || st.what) + '</p><small class="nline">' + esc(x.line) + '</small>' +
      (st.or && x.cls !== 'gone' && x.cls !== 'done' ? '<p class="norw"><b>Entweder oder:</b> Erforschst du das, kannst du ' + G.techList(game).filter(function (o) { return o.or === st.or && o.id !== st.id; }).map(function (o) { return '«' + esc(o.name) + '»'; }).join(', ') + ' in diesem Spiel nicht mehr erforschen.</p>' : '') +
      techNeed(h, st, run) +
      (x.cls === 'can' ? '<button class="btn" data-act="tech:' + st.id + '" type="button">Erforschen (' + game.techCost(st.id) + ' Punkte' + goldNeed(h, st.id) + ')</button>' :
        x.cls === 'run' ? '<button class="btn ghost" data-act="tstop:' + st.id + '" type="button">Stoppen (die Punkte bleiben)</button>' :
        x.cls === 'wait' ? '<button class="btn" type="button" disabled>' + (unis ? 'Erforschen: jede Uni forscht schon' : 'Erforschen: keine Uni') + '</button>' :
        x.cls === 'queued' ? '<button class="btn ghost" data-act="tunq:' + st.id + '" type="button">Aus der Warteschlange nehmen</button>' : '') +
      (x.cls !== 'done' && x.cls !== 'gone' && x.cls !== 'run' && x.cls !== 'queued' && !game.queueWhy(h, st.id) ? '<button class="btn ghost" data-act="tqueue:' + st.id + '" type="button">In die Warteschlange (Rechtsklick)</button>' : '');
    // what of this card is done already (as Nordhold's «Current Bonus»)
    const have = G.techList(game).filter(function (t) { return card.br.indexOf(t.br) >= 0 && game.has(h, t.id); });
    s += '<div class="nhave"><b>Schon erforscht: ' + esc(card.name) + '</b>' + (have.length ? '<ul>' + have.map(function (t) { return '<li><i>' + esc(t.name) + '</i> ' + esc(t.what) + '</li>'; }).join('') + '</ul>' : '<p class="nmut">Noch nichts.</p>') + '</div></div>';
    return s;
  }
  // Plan 1, step 4 (15.12.2026): «Uni bauen» right in the research tree: the largest own city that can
  // take one (built, no university yet, level uniLevel or more), or the reason none can
  function techInfo(on) { cfg.techInfo = on; saveCfg(); if (modalKind === 'tech') showTech(); }
  function uniPick(h) {
    const L = G.LANG;
    let n = 0, best = null;
    for (const u of h.units) {
      if (u.type !== UT.CITY || !u.built) continue;
      if (u.uni) { n++; continue; }
      if (!best || u.level > best.level) best = u;
    }
    if (n >= L.uniMax) return { why: 'Schon ' + L.uniMax + ' Unis, mehr gehen nicht' };
    if (!best) return { why: n ? 'Jede Stadt hat schon eine Uni: zuerst eine neue Stadt bauen' : 'Zuerst eine Stadt bauen' };
    const un = game.uniNeed(h);
    if (best.level < un.lv) return { why: 'Stadt zuerst auf Stufe ' + un.lv + ' ausbauen (jetzt ' + best.level + ')', u: best };
    if (!game.opts.infiniteGold && h.gold < un.cost) return { why: 'Zu wenig Gold: ' + fmt(un.cost) + ' nötig, du hast ' + fmt(h.gold), u: best };
    return { why: '', u: best };
  }
  function uniBlock(h, unis) {
    const L = G.LANG, pk = uniPick(h);
    const manage = '<button class="btn ghost tmanage" data-act="unis" type="button">' + svg('table', 14) + ' Unis verwalten</button>';
    if (unis) return '<div class="tuni has"><span>' + unis + ' von ' + L.uniMax + ' Unis · jede Uni forscht an einer Sache; mehr Unis, mehr gleichzeitig. Der Rest wartet in der Warteschlange.</span>' + manage + '</div>';
    return '<div class="tuni"><b>Noch keine Uni</b>' +
      '<div class="tunirow"><button class="btn" type="button"' + (pk.why ? ' disabled' : ' data-act="unib:' + pk.u.tile + '"') + '>' + svg('flask', 16) + ' Uni bauen · ' + fmt(game.uniNeed(h).cost) + ' Gold</button>' +
      '<small>' + (pk.why ? esc(pk.why) : 'in deiner grössten Stadt (Stufe ' + pk.u.level + ')') + '</small>' + manage + '</div></div>';
  }
  function showTech() {
    const h = game.human, T = game.ticks, L = G.LANG;
    let unis = 0;
    const rate = techRate(h), lab = h.lab || [];
    for (const u of h.units) if (u.uni) unis++;
    const run = techRun(h), free = unis > 0 && lab.length < unis;
    if (game.eco) { putTech(G.Baum.html(game, h, uniBlock(h, unis))); return; }   // «Rework»: the tree on the whole screen (src/07f_baum.js)
    const nextTier = L.tierFrom.findIndex(function (f) { return f > T; });
    // 16.12.2026 («I can't get out of the research»): a cross that stays at the top right while the
    // window scrolls (the button «Schliessen» is far down under the tree), and a click beside the window
    let s = '<div id="techCard"><button type="button" class="tx" data-act="close" aria-label="Forschung schliessen" title="Schliessen (Esc)">' + svg('close', 18) + '</button><div class="thead"><h2>Forschung</h2><div class="tstats">' +
      '<span><b>' + (Math.round(rate * 10) / 10).toLocaleString('de-CH') + '</b> Punkte/s</span>' +
      '<span><b>' + lab.length + '</b> von ' + unis + ' laufen</span>' +
      '<span><b>' + unis + '</b> ' + (unis === 1 ? 'Uni' : 'Unis') + '</span>' +
      (nextTier >= 0 ? '<span>Stufe <b>' + (nextTier + 1) + '</b> ab Minute ' + Math.round(L.tierFrom[nextTier] / 600) + '</span>' : '') + '</div></div>';
    s += uniBlock(h, unis);
    // what runs: one step per university, the best university on the first (labRates)
    if (lab.length) {
      const rates = game.labRates(h);
      s += '<div class="tlab">' + lab.map(function (r, k) {
        const t = G.TECH_BY[r.id], c = game.techCost(r.id), each = (rates[k] || 0) * 10, left = each > 0 ? Math.ceil((c - r.pts) / each) : 0;
        return '<div class="tslot"><button type="button" class="tname" data-act="tsel:' + r.id + '">' + svg((TSHORT[r.id] || ['', 'flask'])[1], 16) + '<b>' + esc(t.name) + '</b></button>' +
          '<div class="tbar"><i style="width:' + Math.floor(100 * r.pts / c) + '%"></i></div><small>' + Math.floor(100 * r.pts / c) + ' % · noch ' + (each > 0 ? clock(left) : '–') + '</small>' +
          '<button type="button" class="btn ghost tstop" data-act="tstop:' + r.id + '">Stopp</button></div>';
      }).join('') + '</div>';
    }
    // 16.12.2026: the queue, in order, each with a cross to take it out
    if (h.queue && h.queue.length) {
      s += '<div class="tqueue"><small>Warteschlange (Rechtsklick auf ein Kästchen, am Handy lange drücken):</small><ol>' + h.queue.map(function (id) {
        const t = G.TECH_BY[id], why = game.techWhy(h, id);
        return '<li><button type="button" class="tname" data-act="tsel:' + id + '">' + svg((TSHORT[id] || ['', 'flask'])[1], 14) + '<b>' + esc(t.name) + '</b>' + (why && why.indexOf('Braucht') !== 0 ? '<small>' + esc(why) + '</small>' : '') + '</button>' +
          '<button type="button" class="tunq" data-act="tunq:' + id + '" aria-label="' + esc(t.name) + ' aus der Warteschlange nehmen">×</button></li>';
      }).join('') + '</ol></div>';
    }
    { const f = h.fund | 0;
      s += '<div class="tfund"><small>Forschungsgeld (pro Uni, solange etwas läuft):</small><div>';
      for (let i = 0; i <= 4; i++) s += '<button class="btn' + (i === f ? '' : ' ghost') + '" data-act="fund:' + i + '" type="button">' + (i ? '×' + L.fundMul[i] + ' · ' + fmt(game.px(L.fundCost[i]) * 10) + '/s' : 'Aus') + '</button>';
      s += '</div></div>'; }
    if (h.techOffers) for (const id in h.techOffers) { const o = h.techOffers[id], q = game.players[o.from]; if (o.until > T && q) s += '<p class="notes">' + esc(q.name) + ' bietet ' + esc(G.TECH_BY[id].name) + ' für ' + fmt(o.price) + ' <button class="btn ghost" data-act="take:' + id + ':' + q.id + '" type="button">Kaufen</button></p>'; }
    // 13.12.2026: the four cards, each with how much of it is done, and the panel of the chosen step
    treeW = 0;
    const trees = cards().map(function (c) { return techCardTree(h, c, run, free); });
    s += '<div class="nbody"><div class="ncards" style="--cw:' + (treeW + 30) + 'px">' + cards().map(function (c, i) {
      const all = G.techList(game).filter(function (t) { return c.br.indexOf(t.br) >= 0; }), done = all.filter(function (t) { return game.has(h, t.id); }).length;
      const runs = all.some(function (t) { return run[t.id] !== undefined; });
      return '<div class="ncard c-' + c.k + (runs ? ' runs' : '') + '"><div class="ntitle"><b>' + esc(c.name) + '</b><span>' + done + '<small> / ' + all.length + '</small></span></div>' + trees[i] + '</div>';
    }).join('') + '</div>' + techSide(h, run, free, unis) + '</div>';
    s += '<div class="tlegend"><span class="nk done">✓ erforscht</span><span class="nk can">möglich</span><span class="nk run">läuft</span><span class="nk lock">' + svg('lock', 11) + ' gesperrt: Zeit oder fehlende Forschung</span><span class="nor">… oder …</span></div>' +
      '<button class="btn ghost" data-act="close" type="button">Schliessen</button></div>';
    putTech(s);
  }
  function putTech(s) {
    // already open: write only what changed, keep where it was scrolled (no flicker, no jump)
    if (modalKind === 'tech') {
      if (s !== techHtml) {
        const card = $('modalCard'), top = card.scrollTop, keep = game.eco ? ['.bmTree', '.bmSide', '.bmTabs'].map(function (k) { const el = card.querySelector(k); return [k, el ? el.scrollTop : 0, el ? el.scrollLeft : 0]; }) : null, tr = card.querySelector('.ncards'), left = tr ? tr.scrollLeft : 0;
        { const t = document.createElement('div'); t.innerHTML = s; morph(card, t); } card.scrollTop = top; techHtml = s;
        if (keep) for (const k of keep) { const el = card.querySelector(k[0]); if (el) { el.scrollTop = k[1]; el.scrollLeft = k[2]; } }
        const t2 = card.querySelector('.ncards'); if (t2) t2.scrollLeft = left;
      }
      return;
    }
    techHtml = s;
    openModal(s, 'tech');
    $('modalCard').classList.add('techWide');
    $('modalCard').scrollTop = 0;   // (15.12.2026: it opened scrolled to its end, the head and «Uni bauen» out of sight)
  }
  // «Langes Spiel» (27.11.2026): the own ships and planes as a list, kind, hull, where, what it does;
  // a tap flies the map to it. Opened from the groups «Schiffe» and «Flugzeuge».
  function fleetWhere(u) {
    const g = game, W = g.W, h = g.human, t = Math.round(u.y) * W + Math.round(u.x), o = g.owner[t];
    if (g.map.land[t]) return o === h.id ? 'über eigenem Land' : o ? 'über ' + g.players[o].name : 'über freiem Land';
    // at sea: the nearest land with an owner, looked for in rings
    for (let r = 4; r <= 40; r += 6) for (let a = 0; a < 8; a++) {
      const x = Math.round(u.x + r * Math.cos(a * 0.785)), y = Math.round(u.y + r * Math.sin(a * 0.785));
      if (x < 0 || y < 0 || x >= W || y >= g.H) continue;
      const k = g.owner[y * W + x];
      if (k) return 'auf See vor ' + (k === h.id ? 'der eigenen Küste' : g.players[k].name);
    }
    return 'auf offener See';
  }
  function fleetDoing(u) {
    if (G.isPlane(u.type)) return u.job === 'cap' && !u.leg ? (u.loit > 0 ? 'auf Patrouille, noch ' + game.jetShots(u) + ' Raketen' : 'fliegt zu seinem Platz') : u.job === 'cas' && !u.leg ? 'greift Truppen und Panzer an der Front an' : u.job && !u.leg ? 'greift an' : u.type === UT.FIGHTER && u.leg === 0 ? 'fängt ab' : u.leg === 1 ? 'fliegt zurück' : 'fliegt zum Ziel';
    if (u.docked) return 'liegt im Hafen (Reparatur)';
    if (game.eco && u.type === UT.WARSHIP && game.dry(u.owner)) return 'liegt fest: kein Öl';
    if (u.target && u.target.active) return u.cls === 3 ? 'startet Flugzeuge' : 'kämpft gegen ' + G.SHIP_CLASS[u.target.cls || 0].name.replace('Zerstörer', 'ein Schiff') + ' von ' + u.target.owner.name;
    if (u.jag) return 'verfolgt ein Schiff'; if (u.hunt) return 'jagt ein Handelsschiff'; if (game.eco && u.leg === 'prey' && u.path && u.pi < u.path.length - 1) return 'fährt auf einen Gegner los';
    if (u.leg === 'dock') return 'fährt zum Hafen';
    if (u.aim) { const t = game.structAt.get(u.aim); if (t && t.active) return (Math.hypot(t.x - u.x, t.y - u.y) > game.landR(u) ? 'zu weit für: ' : 'beschiesst: ') + goalName(t); }
    if (u.fol) { const L = game.human.units.find(function (v) { return v.id === u.fol; }); if (L) return 'folgt: ' + nameShip(L); }
    if (u.leg === 'order' && u.path && u.pi < u.path.length - 1) return 'fährt zum befohlenen Ziel';
    if (u.type === UT.WARSHIP && u.cls === 2 && u.shown > game.ticks) return 'hat gefeuert, ist sichtbar';
    return 'auf Patrouille';
  }
  function showFleet() {
    const h = game.human, rows = [];
    for (const u of h.units) {
      if (!u.active) continue;
      if (u.type === UT.WARSHIP) rows.push({ u: u, kind: nameShip(u), icon: ['warship', 'battleship', 'sub', 'carrier', 'abm', 'radar'][u.cls || 0], hp: Math.round(100 * u.hp / game.shipFull(u)) });
      else if (G.isPlane(u.type)) rows.push({ u: u, kind: plain(u.type), icon: u.type === UT.BOMBER && u.cls ? 'heavy' : ['bomber', 'stealth', 'recon', 'recon'][u.type - UT.BOMBER], hp: u.type === UT.STEALTH ? Math.round(100 * u.hp / G.LANG.stealthHp) : -1 });
    }
    let s = '<div id="fleetCard"><h2>Flotte und Flugzeuge</h2><p class="hint">' + rows.length + ' unterwegs · antippen zeigt es auf der Karte</p>';
    if (!rows.length) s += '<p class="notes">Keine Schiffe und keine Flugzeuge in der Luft.</p>';
    else s += '<div class="flist">' + rows.map(function (r) {
      return '<button type="button" class="frow" data-act="fly:' + r.u.id + '">' + svg(r.icon, 20) + '<b>' + esc(r.kind) + '</b>' +
        '<span class="fhp">' + (r.hp >= 0 ? '<i style="width:' + r.hp + '%;background:' + (r.hp > 60 ? '#63d391' : r.hp > 30 ? '#f4b740' : '#ff6b5e') + '"></i>' : '') + '</span>' +
        '<small>' + esc(fleetWhere(r.u)) + '</small><small>' + esc(fleetDoing(r.u)) + '</small></button>';
    }).join('') + '</div>';
    s += '<button class="btn ghost" data-act="close" type="button">Schliessen</button></div>';
    const top = modalKind === 'fleet' ? $('modalCard').scrollTop : 0;
    openModal(s, 'fleet');
    $('modalCard').scrollTop = top;
  }
  // «Langes Spiel» (28.11.2026): universities at a glance, from the bar (group Gebäude) and the
  // research window: what they are for, every own city with its button.
  function showUnis() {
    const h = game.human, L = G.LANG, rich = game.opts.infiniteGold;
    const cities = h.units.filter(function (u) { return u.type === UT.CITY && u.built; }).sort(function (a, b) { return (b.uni ? 1 : 0) - (a.uni ? 1 : 0) || b.level - a.level; });
    const n = cities.filter(function (u) { return u.uni; }).length, un = game.uniNeed(h);
    let s = '<div id="fleetCard"><h2>' + svg('flask', 22) + ' Unis</h2><p class="hint">Ohne Uni keine Forschung. Eine Uni ist ein Ausbau einer eigenen Stadt ab Stufe ' + L.uniLevel + ', kostet ' + fmt(game.px(L.uniCost)) + ' Gold (die erste schon ab Stufe ' + L.firstUniLevel + ' für ' + fmt(game.px(L.firstUniCost)) + ') und ' + fmt(L.uniUpkeep * 10) + ' Gold pro Sekunde. Jede Uni forscht an einer Sache, mehr Unis forschen an mehr gleichzeitig. Höchstens ' + L.uniMax + ' Unis (du hast ' + n + ').</p>';
    if (!cities.length) s += '<p class="notes">Noch keine Stadt.</p>';
    else s += '<div class="ulist">' + cities.map(function (u) {
      let right;
      if (u.uni) right = '<small>' + (Math.round(game.uniRate(u) * 100) / 10).toLocaleString('de-CH') + ' Punkte/s' + (h.lab && h.lab.length ? ' · forscht' : ' · frei') + '</small>';
      else if (u.level < un.lv) right = '<small>erst ab Stufe ' + un.lv + '</small>';
      else if (n >= L.uniMax) right = '<small>schon ' + L.uniMax + ' Unis</small>';
      else right = '<button type="button" class="btn' + (rich || h.gold >= un.cost ? '' : ' ghost') + '" data-act="unib:' + u.tile + '">Uni bauen · ' + fmt(un.cost) + ' Gold</button>';
      return '<div class="urow"><button type="button" class="uicon" data-act="fly:' + u.id + '" title="Auf der Karte zeigen">' + svg(u.uni ? 'flask' : 'city', 20) + '</button><div><b>Stadt Stufe ' + u.level + (u.uni ? ' · Uni' : '') + '</b>' + right + '</div></div>';
    }).join('') + '</div>';
    s += '<button class="btn" data-act="tech" type="button">Forschung öffnen</button><button class="btn ghost" data-act="close" type="button">Schliessen</button></div>';
    openModal(s, 'unis');
  }
  function fireSalvo() {
    act({ k: 'salvo', list: salvoList.slice(), say: salvoList.length + ' Schläge gestartet: sie schlagen gleichzeitig ein' });
    salvoList.length = 0; view.salvo = salvoList; syncPlans();
  }
  // «Rework» (31.12.2026, Lenno: «das muss besser erkennen, nicht nur wenn man pixelgenau drauf ist»): the nearest building of
  // one's own at a tile, counted on the screen, so far out as well (kind: only of this kind, for stacking). `foe`: one of somebody else
  function ownAt(tile, kind) {
    const h = game.human;
    if (!game.eco) { const u = game.structNear(tile, 3); return u && u.owner === h && u.built && (kind === undefined || sameKind(u, kind)) ? u : null; }
    const W = game.W, x = tile % W, y = (tile / W) | 0; let best = null, bd = Math.max(kind === undefined ? 4 : game.R.structDist * 0.9, (finePointer() ? 22 : 30) / view.cam.z);
    for (const u of h.units) if (G.isStruct(u.type) && u.built && u.active && (kind === undefined || sameKind(u, kind))) { const d = Math.hypot(u.x - x, u.y - y); if (d < bd) { bd = d; best = u; } }
    return best;
  }
  // an own building that a click at tile means: on own land, at the shore, and in a base in an ally's land (u.base; until the
  // evening of 31.12.2026 a click there asked about the ally, so nothing could be upgraded)
  function ownHere(tile) {
    const u = game.owner[tile] === game.human.id || (game.eco && (!game.map.land[tile] || game.human.allies.has(game.owner[tile]))) ? ownAt(tile) : null;
    return u && (game.owner[tile] === game.human.id || !game.map.land[tile] || u.base) ? u : null;
  }
  function foeAt(tile) {
    const W = game.W, x = tile % W, y = (tile / W) | 0; let best = null, bd = Math.max(4, (finePointer() ? 20 : 28) / view.cam.z);
    for (const u of game.structAt.values()) if (u.built && u.owner !== game.human && !(G.fogHides && G.fogHides(game, u))) { const d = Math.hypot(u.x - x, u.y - y); if (d < bd) { bd = d; best = u; } }
    return best;
  }
  function doUpgrade(tile, n) {
    const u = game.eco ? ownAt(tile) : game.structNear(tile, 4); if (u && game.eco) tile = u.tile;
    act({ k: 'up', t: tile, n: n || 1, say: (u ? plain(u.type) : 'Gebäude') + ' ausgebaut' });
  }
  // The mouse over an own air defence, factory or port (25.11.2026): the view then rings every one of
  // that kind (View.drawReach). Only the own buildings are searched, and only when the mouse moves.
  function hoverUnit() {
    if (!view) return;
    let best = null;
    if (game && game.human && game.phase === 'play' && !netOn) {
      const t = view.tileAt(hoverX, hoverY), h = game.human;
      if (t >= 0) {
        const W = game.W, x = t % W, y = (t / W) | 0, r = Math.max(2, 16 / view.cam.z);
        let bd = r * r;
        for (const u of h.units) {
          if (!u.built || !(G.REACH_ALL(u.type) || (PIX && u.type === UT.DEFENSE))) continue;
          const d = (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y);
          if (d <= bd) { bd = d; best = u; }
        }
        // 13.12.2026 (pixel version): the mouse over any defence post it can see, an own or a foreign
        // one, shows the post's reach (View.drawReach); a hidden or fogged one stays unseen
        if (PIX) for (const u of game.structAt.values()) {
          if (!u.built || u.type !== UT.DEFENSE || u.owner === h || (game.lang && G.fogHides && G.fogHides(game, u))) continue;
          const d = (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y);
          if (d < bd) { bd = d; best = u; }
        }
      }
    }
    view.hoverUnit = best;
  }
  // Is u a building of bar entry t? The air defences, radar and airfield share a type and differ by
  // class (29.11.2026: before, the small air defence upgraded radars and missile defences, and
  // those two could not be upgraded by dragging them onto themselves).
  function sameKind(u, t) { const r = real(t); return u.type === r.u && (u.cls || 0) === r.cls; }
  function upgradeKind(t) {
    const h = game.human, W = game.W;
    const at = hoverX >= 0 ? view.tileAt(hoverX, hoverY) : -1;
    const px = at >= 0 ? at % W : h.nameX, py = at >= 0 ? (at / W) | 0 : h.nameY;
    let best = null, bd = Infinity;
    for (const u of h.units) {
      if (!sameKind(u, t) || !game.canUpgrade(h, u)) continue;
      const d = (u.x - px) * (u.x - px) + (u.y - py) * (u.y - py);
      if (d < bd) { bd = d; best = u; }
    }
    if (!best) { toast(h.units.some(function (u) { return sameKind(u, t); }) ? plain(t) + ': alle schon auf der höchsten Stufe' : 'Du hast noch kein Gebäude dieser Art'); snd('deny'); return; }
    act({ k: 'up', t: best.tile, say: plain(t) + ' ausgebaut auf Stufe ' + (best.level + 1) });
    view.mark = best.tile;
    setTimeout(function () { if (view && view.mark === best.tile && $('sheet').hidden) view.mark = -1; }, 900);
  }
  // The tap that opens the card must not also press a button of it: on a phone the browser sends a click
  // to whatever lies under the finger after the touch, and that is the card by then.
  let sheetAt = 0;
  function closeBuild() { $('sheet').hidden = true; if (game && game.eco) buildTile = -1; if (view) { view.mark = -1; view.selUnit = null; } }
  function onBuild(e) {
    if (performance.now() - sheetAt < 350) return;
    const b = e.target.closest('[data-t],[data-up],[data-shelter],[data-uni],[data-unis],[data-grp],[data-fleet],[data-act^="we:"]');
    if (!b || b.disabled) return;
    if (b.dataset.act) { if (b.dataset.act.indexOf('we:open') === 0) closeBuild(); const back = buildTile; G.Welt.act(b.dataset.act); buildTile = back; setTimeout(function () { liveSheet(true); }, 160); return; }
    if (b.dataset.fleet) { closeBuild(); showFleet(); return; }
    if (b.dataset.unis) { closeBuild(); showTech(); return; }
    if (b.dataset.grp !== undefined) { setGroup(+b.dataset.grp); return; }   // a tab: the menu stays open
    if (b.dataset.uni) act({ k: 'uni', t: buildTile, say: 'Uni gebaut' });
    else if (b.dataset.fix) act({ k: 'fix', t: +b.dataset.fix, say: 'Reparatur läuft' });
    else if (b.dataset.shelter) act({ k: 'shelter', t: buildTile, say: 'Schutzräume gebaut' });
    else if (b.dataset.up) { doUpgrade(buildTile, +b.dataset.up); if (!game.eco) { closeBuild(); return; } setTimeout(function () { liveSheet(true); }, 160); return; }   // (it stays open: the next level is one click away)
    else {
      const t = +b.dataset.t;
      if (t >= UT.ATOM) closeBuild();
      doBuild(t, buildTile, !!b.dataset.fresh);
      if (t >= UT.ATOM) return;
    }
    closeBuild();
  }

  // ---------- aiming a bomb ----------
  // The map shows the flight path, the blast and every air defence in reach; a tap moves the target.
  function startAim(type, tile) {
    closeRadial(); setNet(false);
    aim = { type: type, tile: tile };
    $('ctrl').hidden = true; $('aimBar').hidden = false;
    $('aimIc').innerHTML = svg(BUILD.find(function (b) { return b.t === type; }).icon, 26);
    $('aimName').textContent = G.UNAME[type].replace('­', '');
    refreshAim();
  }
  function stopAim() {
    if (!aim) return;
    aim = null;
    if (view) view.aim = null;
    $('aimBar').hidden = true;
    if (game && game.phase === 'play') $('ctrl').hidden = false;
  }
  function refreshAim() {
    const h = game.human;
    if (!h.alive) { stopAim(); return; }
    const c = game.buildCheck(h, real(aim.type).u, aim.tile, real(aim.type).cls), W = game.W;
    const silo = c.silo || (noField(aim.type) ? null : game.readySilo(h, aim.tile).silo || h.units.find(function (u) { return u.type === UT.SILO && u.built; }) || null);
    view.aim = { type: aim.type, tile: aim.tile, silo: silo, ok: c.ok };
    let text, warn = false;
    if (!c.ok) { text = c.why; warn = true; }
    else {
      // (15.12.2026, plan 2, step 3, pixel version: a bomb into the fog flies blind: an air defence in the fog is not
      // counted here, or the warning would give it away)
      const sams = (aim.type === UT.MIRV || !silo ? [] : game.samsOnPath(h, silo.x, silo.y, aim.tile % W, (aim.tile / W) | 0, aim.type)).filter(function (u) { return !(PIX && game.lang && G.fogHides && G.fogHides(game, u)); });
      const ps = passOf(c, aim.type, aim.tile);
      if (ps) { warn = ps.warn; text = ps.text + (c.by ? ' · fliegt unter ' + planeName(c) : ''); }
      else if (sams.length && aim.type === UT.CRUISE) { warn = true; text = (sams.length === 1 ? 'Eine Flugabwehr steht' : sams.length + ' Flugabwehren stehen') + ' nah genug am Weg. Marschflugkörper fliegen tief, aber so nah werden sie abgefangen.'; }
      else if (sams.length) { warn = true; text = (sams.length === 1 ? 'Eine Flugabwehr liegt' : sams.length + ' Flugabwehren liegen') + ' auf dem Weg. Die Bombe wird abgefangen.'; }
      else text = 'Tippe auf die Karte, um das Ziel zu verschieben.';
    }
    $('aimInfo').textContent = text;
    $('aimInfo').classList.toggle('warn', warn);
    $('aimGo').disabled = !c.ok;
    $('aimCost').innerHTML = coin(c.cost);
  }
  function fireAim() {
    if (!aim) return;
    act({ k: 'build', u: real(aim.type).u, cls: real(aim.type).cls || undefined, t: aim.tile, say: G.UNAME[aim.type].replace('­', '') + ' gestartet' });
    stopAim();
  }

  // ---------- taps on the map ----------
  // A tap on free land or on a bot attacks at once. Against nations and other players the menu
  // opens and the attack has to be chosen there. A long press opens the menu everywhere.
  // A build key shows what it would place under the mouse pointer; the next click places it.
  // What a factory at this spot would be worth: the stations it would tie in, and roughly what
  // its trains earn a minute (a train every 23 seconds, 10K at each of up to four stops).
  function railHint(tile, type) {
    if (game.bahn) {
      // deliveries: a city or port shows whether it joins the network, a factory what it brings
      const r = game.railGuess(game.human, type === undefined ? UT.FACTORY : type, tile);
      if (type === UT.SILO) return r.factories.length ? ' · mit Fabrik verbunden, die Bahn bringt Fracht' : ' · keine Fabrik in Reichweite, weniger Fracht';
      if (type === UT.CITY || type === UT.PORT) return r.factories.length ? ' · mit Fabrik verbunden' : ' · keine Fabrik in Reichweite';
      return r.stations ? ' · ' + r.stations + (r.stations === 1 ? ' Stadt oder Hafen' : ' Städte und Häfen') + (game.lang ? '' : ', ca. +' + fmt(Math.round(r.perMin)) + '/min') : ' · keine Stadt in Reichweite';
    }
    const h = game.human, W = game.W, x = tile % W, y = (tile / W) | 0, rr = game.R.rail * game.R.rail;
    let n = 0;
    for (const u of h.units) if (u.built && G.railStop(game, u) && (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y) <= rr) n++;
    if (!n) return ' · keine Station in Reichweite';
    return ' · ' + n + (n === 1 ? ' Station' : ' Stationen') + ', ca. +' + fmt(Math.round(2.6 * Math.min(4, n) * 10000)) + '/min';
  }
  // 26.12.2026, «Langes Spiel»: what a building brings a second, said before it is built (the pill under the
  // cursor, View.drawGhost). `up`: the building that would get one more level. A city brings a fixed sum;
  // trains, ships and planes depend on the way, so there it is an estimate for this very place.
  function earnText(type, cls, tile, up) {
    if (!game.lang || tile < 0) return '';
    const L = G.LANG, lv = up ? up.level : 0;
    if (game.eco && type === UT.CITY) return '+' + num(G.WELT.city * game.ecoMul(game.human)) + ' Gold/min · +' + fmtT(G.WELT.cityTroops) + ' Platz für Truppen';
    if (game.eco && type === UT.FACTORY && !up && G.Welt) { const s = G.Welt.siteLine(game, tile % game.W, (tile / game.W) | 0); return (s ? s + ' · ' : 'Kein Gebiet hier · ') + 'ca. +' + fmt(levelGold(type, cls, tile, 1, null) * 60) + '/min'; }
    if (type === UT.CITY) return '+' + num(L.cityGold * 600) + ' Gold/min (' + num(L.cityGold * 10) + '/s) · +' + num(L.cityTroops / 10) + ' Truppen';
    if (!(type === UT.FACTORY || type === UT.PORT || (type === UT.SILO && cls === 1))) return '';
    const one = levelGold(type, cls, tile, lv + 1, up);
    if (type === UT.FACTORY && !game.eco && one <= L.fabGold * 10 * (lv + 1)) return 'Ohne Stadt oder Hafen in der Nähe fast kein Gold';
    // (a new port: say from which level on it pays, if this place needs further ships)
    if (type === UT.PORT && !up && game.hafen) for (let at = 2; at <= 7; at++) {
      const big = levelGold(type, cls, tile, at);
      if (big > one * 3 * at) return (one ? 'ca. +' + fmt(one * 60) + ' Gold/min' : 'Noch kein Handel') + ', ab Stufe ' + at + ' ca. +' + fmt(big * 60);
    }
    if (!one) return type === UT.PORT ? 'Noch kein Handel: kein fremder Hafen in Reichweite' : 'Noch kein Handel: kein Ziel in Reichweite';
    let v = one - (up ? levelGold(type, cls, tile, lv, up) : 0);
    v = Math.max(0, v); return 'ca. +' + fmt(v * 60) + ' Gold/min' + (game.eco ? '' : ' (' + fmt(v) + '/s)');
  }
  // gold a second of one building of level lv at this place (Game.goldGuess); u: the building, if it stands
  function levelGold(type, cls, tile, lv, u) { return game.goldGuess(game.human, type, cls, tile, lv, u); }
  // «Rework», the hangar (src/07e_welt.js): ghostMk the model picked there
  let ghostMk = 0;
  const withMk = function (f) { return game.eco && ghostMk ? G.withModel(ghostMk, f) : f(); };
  function allFields() {
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (const u of game.human.units) if (G.isField(u)) { x0 = Math.min(x0, u.x); x1 = Math.max(x1, u.x); y0 = Math.min(y0, u.y); y1 = Math.max(y1, u.y); }
    view.flyTo((x0 + x1) / 2, (y0 + y1) / 2, Math.min(Math.max(view.cam.z, 2), view.cw * 0.4 / Math.max(1, x1 - x0), view.ch * 0.3 / Math.max(1, y1 - y0)));   // all of them in sight
  }
  // the bar over the building bar says who does it (src/07p_einsatz.js)
  function aimFrom(tile) { const s = game.eco && G.Einsatz ? G.Einsatz.source(tile) : undefined; if (s !== undefined && s !== siloSel) { siloSel = s; view.siloSel = s; } }
  // an own building clicked: an airfield shows its planes there, everything else its card
  function openOwn(u) { if (game.eco && G.Einsatz && u.built && G.isField(u) && u.type === UT.SILO) { closeRadial(); G.Einsatz.open(u.id); } else openBuild(u.tile); }
  // what flies when a plane of this kind is sent to a tile (check c), in words
  function planeSays(c, type) {
    const mk = c.buy ? game.bestMk(game.human, type) : c.silo ? withMk(function () { return game.fieldMk(c.silo, type); }) : 1, ln = G.modelLine(type);
    return (ln ? G.modelName(ln, mk) : plain(type)) + (c.buy ? ' kaufen und losschicken' : ' fliegt los');
  }
  // the bomber that carries an atom, hydrogen bomb (src/04m_luft.js)
  // a plane never comes out of a silo: with no airfield in reach there is no way to draw (1.1.2027)
  const noField = function (type) { return game.eco && G.isPlane(type); };
  function planeName(c) { return G.modelName(G.modelLine(c.by), c.byMk || game.fieldMk(c.silo, c.by)); }
  function setGhost(t) {
    ghost = t === null ? null : { t: t }; if (goals.length) { goals = []; goalFrom = 0; if (view) view.goals = null; }
    if (ghostMk) { ghostMk = 0; siloSel = 0; if (view) { view.siloSel = 0; view.siloMk = 0; } }   // (what the hangar chose ends with it)
    if (ghost && pinU) { pinU = null; if ($('hov')) $('hov').hidden = true; }
    ghostKey = '';
    if (view) view.ghost = null;
    if (G.Schlag && game && game.eco) G.Schlag.show(ghost ? real(ghost.t).u : 0);
    if (G.Einsatz && game && game.eco) { siloSel = 0; if (view) view.siloSel = 0; G.Einsatz.tool(ghost ? real(ghost.t).u : 0); }
    document.body.classList.toggle('placing', !!ghost);
    if (game && game.phase === 'play') renderHotbar();
  }
  // «Rework»: a jet is aimed at a ship that sails on (28.12.2026, Lenno: «ich kann auch Schiffe auswählen, das ist mir sehr
  // wichtig»): the enemy ship within a finger's breadth of the pointer is meant, however far one has zoomed out
  function jetTile(t, tile) {
    if (!game.eco || tile < 0) return tile; if (t === UT.BOMBER || t === UT.STEALTH) { const f = foeAt(tile); return f && !game.friendly(f.owner, game.human) ? f.tile : tile; } if (t !== UT.FIGHTER) return tile;   // (a bomber aims at the building meant)
    const h = game.human, x = tile % game.W, y = (tile / game.W) | 0; let best = null, bd = 30 / Math.max(0.1, view.cam.z);
    for (const u of game.seaNear(x, y, bd)) {
      if (!u.active || u.owner === h || game.friendly(u.owner, h) || !game.subSeen(u, h) || G.fogHides(game, u)) continue;
      const d = Math.hypot(u.x - x, u.y - y) * (u.type === UT.TRADE ? 1.5 : 1); if (d < bd) { bd = d; best = u; }
    }
    return best ? Math.round(best.y) * game.W + Math.round(best.x) : tile;
  }
  function passLine(c, type, tile) { if (!c.ok && c.why !== 'Zu wenig Gold') return ''; const o = passOf(c, type, tile); return o ? (c.by ? 'Unter ' + planeName(c) + ' · ' : '') + o.text : ''; }
  function refreshGhost() {
    if (!ghost) return;
    if (!game || game.phase !== 'play' || !game.human.alive || aim || !$('modal').hidden) { setGhost(null); return; }
    const tile = hoverX >= 0 ? view.tileAt(hoverX, hoverY) : -1;
    const key = tile + ':' + ((game.ticks / 3) | 0);
    if (key === ghostKey) return;
    ghostKey = key;
    if (tile < 0) { view.ghost = null; return; }
    const h = game.human, icon = BUILD.find(function (b) { return b.t === ghost.t; }).icon;
    const mv = game.eco && G.Einsatz ? G.Einsatz.over(tile) : null; if (mv) { view.ghost = { type: ghost.t, icon: icon, tile: mv.to.tile, ok: mv.ok, text: mv.text, move: true }; return; }
    aimFrom(tile); const up = ghostUpgrade(tile);
    if (up) {
      // over one of your own buildings of this kind the click upgrades it
      const top = up.level >= G.maxLevel(up.type), cost = game.upCost(h, up), poor = !game.opts.infiniteGold && h.gold < cost;
      view.ghost = { type: ghost.t, icon: 'up', tile: up.tile, ok: !top && !poor,
        text: top ? 'Höchste Stufe erreicht' : 'Ausbauen auf Stufe ' + (up.level + 1) + ' · ' + G.fmt(cost), earn: top ? '' : earnText(up.type, up.cls || 0, up.tile, up) };   // too little gold: same text, shown in red
      return;
    }
    const c = withMk(function () { return game.buildCheck(h, real(ghost.t).u, jetTile(ghost.t, tile), real(ghost.t).cls, false, goalFrom || siloSel); });
    // for a bomb: the silo it would start from (or, while all are reloading, any silo), so the flight path can be shown
    const silo = ghost.t >= UT.ATOM ? c.silo || noField(real(ghost.t).u) ? c.silo || null : game.readySilo(h, tile, game.lang ? real(ghost.t).u : undefined, siloSel).silo || h.units.find(function (u) { return u.type === UT.SILO && u.built; }) || null : null;
    if (game.eco && ghost.t === UT.FIGHTER) {   // fighters: a target, or a place to circle over (src/04f_waffen.js)
      const g0 = c.raid, does = g0 ? 'Angriff: ' + goalName(g0) : c.post ? (game.jagd ? 'Hier kreisen: Luftunterstützung' : 'Patrouille: schiesst auf alles, was in den Kreis fliegt') : 'Jäger', who = c.silo ? planeSays(c, UT.FIGHTER) + ' · ' : '';
      view.ghost = { type: ghost.t, icon: icon, tile: g0 ? g0.tile : tile, ok: c.ok, silo: silo, watch: !g0 && c.post ? game.radarOf(h, UT.FIGHTER, withMk(function () { return c.silo && !c.buy ? game.fieldMk(c.silo, UT.FIGHTER) : game.bestMk(h, UT.FIGHTER); })) : 0, text: c.ok || c.why === 'Zu wenig Gold' ? who + does + (c.cost ? ' · ' + G.fmt(c.cost) : '') : does + ' · ' + (c.why || 'Hier nicht möglich'), earn: passLine(c, UT.FIGHTER, tile) };
      return;
    }
    view.ghost = { type: ghost.t === BOMB2 ? UT.BOMBER : ghost.t, icon: icon, tile: tile, ok: c.ok, silo: silo,
      text: game.eco && G.isPlane(real(ghost.t).u) && c.silo && (c.ok || c.why === 'Zu wenig Gold') ? planeSays(c, real(ghost.t).u) + (c.cost ? ' · ' + G.fmt(c.cost) : '') : c.ok && c.stored ? plain(ghost.t) + ' · aus dem Lager, gratis' : c.ok || c.why === 'Zu wenig Gold' ? plain(ghost.t) + ' · ' + G.fmt(costOf(h, ghost.t)) + (ghost.t === UT.FACTORY || (game.bahn && (ghost.t === UT.CITY || ghost.t === UT.PORT)) || (game.eco && real(ghost.t).u === UT.SILO && real(ghost.t).cls === 1) ? railHint(tile, ghost.t) : real(ghost.t).u === UT.SAM && game.eco ? highHint(tile) : '') : c.why || 'Hier nicht möglich',
      earn: game.eco && ghost.t >= UT.ATOM ? passLine(c, real(ghost.t).u, tile) : c.ok || c.why === 'Zu wenig Gold' ? earnText(real(ghost.t).u, real(ghost.t).cls || 0, tile, null) : '' };   // too little gold: the price stays, in red
  }
  // air defence and radar on high ground (src/04f_waffen.js, highMul)
  function highHint(t) { const k = Math.round(100 * game.highMul(t)) - 100; return k > 0 ? (k > 20 ? ' · auf dem Berg ' : ' · auf dem Hügel ') + k + ' % weiter' : ' · in der Ebene'; }
  // a target by name: «Truppenboot von Dänemark»
  function goalName(u) { return (u.type === UT.WARSHIP ? G.SHIP_CLASS[u.cls || 0].name : u.type === UT.TRANSPORT ? 'Truppenboot' : u.type === UT.TRADE ? 'Handelsschiff' : (u.type === UT.SILO && u.cls ? 'Flugplatz' : G.UNAME[u.type].replace('\u00AD', ''))) + ' von ' + u.owner.name; }
  // The player's own finished building of the kind being placed, if the pointer is on it.
  function ghostUpgrade(tile) {
    if (!ghost || ghost.t > UT.CLOAK) return null;
    return ownAt(tile, ghost.t);
  }
  // «Langes Spiel»: the own submarine at a tile (within 4 tiles) that can fire weapon u, or null
  function subAt(tile, u) {
    const h = game.human, W = game.W, x = tile % W, y = (tile / W) | 0;
    if (!game.subCan(h, u)) return null;
    let best = null, bd = 17;
    for (const v of h.units) if (v.type === UT.WARSHIP && v.cls === 2 && v.ready) { const d = (v.x - x) * (v.x - x) + (v.y - y) * (v.y - y); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  // The planned strikes as the simulation would time them: an entry that cannot start in time from
  // its launcher (a submarine has one tube) lands later; its cross shows it (e.late, in ticks).
  function salvoLate() {
    const r = game.salvoPlan(game.human, salvoList.map(function (e) { return { u: e.u, c: e.c, t: e.t, s: e.s }; }));
    let n = 0, most = 0;
    for (let i = 0; i < salvoList.length; i++) { const l = r.plan ? r.plan[i].late : 0; salvoList[i].late = l; if (l > 0) { n++; most = Math.max(most, l); } }
    return n ? n + ' Ziel' + (n === 1 ? '' : 'e') + ' bis ' + Math.ceil(most / 10) + ' s später (derselbe Abschussort lädt nach)' : '';
  }
  // «Rework» (1.1.2027, src/04t_bomber.js): a bomber in hand: every click adds a goal, a second click on one of them, «Los» or
  // Enter sends it over all of them in one flight; the last one it can take sends it as well
  let goals = [], goalFrom = 0;
  const manyGoals = function () { return !!ghost && !!game.eco && ghost.t === UT.BOMBER && !!G.Einsatz && G.Einsatz.multi; };
  const goalMk = function () { const f = game.fieldBy(game.human, goalFrom || siloSel); return ghostMk || (f && game.hangar(f)[UT.BOMBER] > 0 ? game.fieldMk(f, UT.BOMBER) : game.bestMk(game.human, UT.BOMBER)); };
  function goalsShow() { if (view) view.goals = goals.length ? { from: goalFrom, list: goals } : null; ghostKey = ''; if (G.Einsatz) G.Einsatz.show(); }
  function goalInfo() {
    if (!goals.length) return null; const f = game.fieldBy(game.human, goalFrom), mk = goalMk();
    return { n: goals.length, max: game.goalMax(UT.BOMBER, mk), through: f ? G.withModel(mk, function () { return game.passWay(game.human, UT.BOMBER, f, game.goalWay(f, goals).list, function (v) { return G.fogHides && G.fogHides(game, v); }); }) : 1, lv: Math.round(game.bombLv(game.human, UT.BOMBER, mk) * G.goalShare(goals.length)) };
  }
  function goalClick(tile) {
    const h = game.human, v = foeAt(tile); if (v) tile = v.tile;
    const near = Math.max(1.5, 12 / view.cam.z), x = tile % game.W, y = (tile / game.W) | 0;
    if (goals.some(function (t) { return Math.hypot(t % game.W - x, ((t / game.W) | 0) - y) <= near; })) { goalsGo(); return; }
    const c = withMk(function () { return game.buildCheck(h, UT.BOMBER, tile, 0, false, goalFrom || siloSel); });
    let why = c.ok ? '' : c.why || 'Hier nicht möglich'; if (!why && goals.length) why = game.goalsWhy(h, c.silo, goalMk(), goals.concat(tile));
    if (why) { toast('Bomber: ' + why); snd('deny'); return; }
    if (!goals.length) goalFrom = c.silo.id; goals.push(tile); snd('tap');
    if (goals.length >= game.goalMax(UT.BOMBER, goalMk())) goalsGo(); else goalsShow();
  }
  function goalsGo() {
    if (!goals.length) return; const c = withMk(function () { return game.buildCheck(game.human, UT.BOMBER, goals[0], 0, false, goalFrom); });
    act({ k: 'build', u: UT.BOMBER, t: goals[0], l: goals.length > 1 ? goals.slice(1) : undefined, s: goalFrom, m: ghostMk || undefined, say: (c.silo ? planeSays(c, UT.BOMBER).replace('kaufen und losschicken', 'gekauft und unterwegs') : 'Bomber fliegt los') + (goals.length > 1 ? ': ' + goals.length + ' Ziele' : '') });
    setGhost(null);
  }
  let nukeAt = 0;   // when the last nuclear weapon was placed
  function placeGhost(tile) {
    const h = game.human, t = ghost.t; if (game.eco && G.Einsatz && G.Einsatz.move(tile)) return;
    const up = ghostUpgrade(tile); aimFrom(tile);
    if (up) {
      act({ k: 'up', t: up.tile, n: 1, say: plain(t) + ' ausgebaut auf Stufe ' + (up.level + 1) });
      ghostKey = '';
      if (!shiftHeld) setGhost(null);
      return;
    }
    if (game.lang && t >= UT.ATOM) {
      // «Langes Spiel»: a tap on an own silo picks it for the next shot; Shift plans a strike
      const s = game.structNear(tile, 3);
      if (s && s.owner === h && s.type === UT.SILO && s.built && !s.cls === !fromField(t)) { siloSel = siloSel === s.id ? 0 : s.id; view.siloSel = siloSel; toast(siloSel ? (s.cls ? 'Flugplatz gewählt' : 'Silo gewählt') : 'Wieder der nächste Abschussort'); ghostKey = ''; return; }
      // an own submarine that can fire this weapon is a launcher as well (one tube)
      const sb = subAt(tile, real(t).u);
      if (sb) { siloSel = siloSel === sb.id ? 0 : sb.id; view.siloSel = siloSel; toast(siloSel ? 'U-Boot gewählt' : 'Wieder der nächste Abschussort'); ghostKey = ''; return; }
      if (shiftHeld || (G.PlanView && G.PlanView.show && PIX)) {
        const pc = game.buildCheck(h, real(t).u, tile, real(t).cls, false, siloSel);
        if (!pc.silo) { toast(plain(t) + ': ' + (pc.why || 'Hier nicht möglich')); snd('deny'); return; }
        if (salvoList.length >= 12) { toast('Höchstens 12 Ziele'); return; }
        salvoList.push({ u: real(t).u, c: real(t).cls || undefined, t: tile, s: pc.silo.id }); view.salvo = salvoList; syncPlans();
        const late = salvoLate();
        toast('Ziel ' + salvoList.length + ' geplant' + (late ? ' · ' + late : '') + ' · «Los» oder Enter startet alles zusammen');
        return;
      }
    }
    // «Rework» (31.12.2026, «I can still place only one atom bomb»): it stays in hand while another tube is free, and a double click is one shot
    if (manyGoals()) { goalClick(tile); return; }
    const nuke = !!game.eco && G.isNuclear(real(t).u); if (nuke && performance.now() - nukeAt < 350) return;
    tile = jetTile(t, tile);
    const c = withMk(function () { return game.buildCheck(h, real(t).u, tile, real(t).cls, false, siloSel); });
    if (!c.ok) { toast(plain(t) + ': ' + (c.why || 'Hier nicht möglich')); snd('deny'); return; }
    if (t >= UT.ATOM) act({ k: 'build', u: real(t).u, cls: real(t).cls || undefined, t: tile, s: siloSel || undefined, m: ghostMk || undefined, say: game.eco && t === UT.BOMBER || t === UT.STEALTH && game.eco ? planeSays(c, t).replace('kaufen und losschicken', 'gekauft und unterwegs') : c.raid ? (c.pair === 1 ? 'Ein Jäger greift an: ' : 'Zwei Jäger greifen an: ') + goalName(c.raid) : c.post ? (game.jagd ? 'Jäger übernehmen den Luftraum hier' : 'Ein Jet geht auf Patrouille') : plain(t) + (game.lang && G.LANG.arm[t] ? ' wird scharfgemacht' : ' gestartet') });
    else doBuild(t, tile);
    if (game.eco && t >= UT.ATOM && !c.post && G.Einsatz) for (let i = G.Einsatz.times(); i > 1; i--) act({ k: 'build', u: real(t).u, t: tile, s: siloSel || undefined, m: ghostMk || undefined });   // («Alle»)
    if (nuke) {
      nukeAt = performance.now(); let n = -1; for (const u of h.units) if (u.type === UT.SILO && u.built && !u.cls) for (const r of u.ready) if (r <= game.ticks) n++;
      if (n > 0 && (game.opts.infiniteGold || h.gold >= 2 * c.cost)) { toast(plain(t) + ' wird scharfgemacht. Noch ' + n + (n === 1 ? ' Rohr' : ' Rohre') + ' frei: nächstes Ziel wählen, Esc beendet'); ghostKey = ''; return; }
    }
    if (!shiftHeld) setGhost(null);   // hold Shift to place several in a row
  }

  // ---------- Aufstellung ----------
  // An order to attack over land: says beforehand how much is at hand and how much has to march.
  // ---------- attack modes ----------
  // 0 the whole front, 1 a section, 2 a wedge. With a mouse the whole front is a double click and
  // a section or a wedge is drawn with the right button (the switch picks which of the two); on a
  // touch screen the switch picks what a tap does.
  const THRUST_NAME = ['Ganze Front', 'Abschnitt', 'Keil', 'Richtung', 'Stück Front'];
  // «Rework» (28.12.2026, src/04l_angriff.js): what an attack will take, in words
  const guessTime = function (s) { return s >= 895 ? 'über 15 min' : s < 60 ? Math.max(5, Math.round(s / 5) * 5) + ' s' : Math.floor(Math.round(s / 10) / 6) + ' min' + (Math.round(s / 10) % 6 ? ' ' + Math.round(s / 10) % 6 * 10 + ' s' : ''); };
  const guessText = function (e) { return e.won < 0.97 ? (e.secs >= 895 ? 'nach 15 min etwa ' : 'reicht für etwa ') + Math.max(1, Math.round(e.won * 100)) + ' % · Verluste etwa ' + fmtT(e.dead) : 'etwa ' + guessTime(e.secs) + ' · Verluste etwa ' + fmtT(e.dead); };
  const guessCol = function (e) { return e.won < 0.97 ? 2 : e.left < e.dead ? 1 : 0; }, GUESS = ['rgb(99,211,145)', 'rgb(244,183,64)', 'rgb(255,107,94)'];
  const finePointer = function () { return !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches); };
  function dragWidth() { return game && game.eco ? 2 : cfg.thrust === 1 ? 1 : cfg.thrust === 3 && game && game.punkt ? 3 : 2; }
  function setThrust(w) {
    cfg.thrust = within(w | 0, 0, 3); if (cfg.thrust === 3 && !(game && game.punkt)) cfg.thrust = 2; if (cfg.thrust === 1 && game && game.eco) cfg.thrust = 2; saveCfg();
    if (game) { document.body.classList.toggle('drei', !!game.eco); const l = document.querySelector('#modes button[data-w="2"]'); if (l) l.textContent = game.eco ? 'Keil oder Stück Front' : 'Keil'; }
    const fine = finePointer(), on = fine ? dragWidth() : cfg.thrust;
    document.querySelectorAll('#modes button').forEach(function (b) { const k = +b.dataset.w; b.classList.toggle('on', k === on); b.setAttribute('aria-pressed', k === on ? 'true' : 'false'); });
    planKey = ''; planInfo = null; if (view) view.plan = null;
  }
  // The preview of a thrust: its way as an arrow, with a band as wide as the lane, coloured by
  // whether the troops set on the slider will get there. With a mouse it follows a drag with the
  // right button (`rdrag`: where it began, where it is now).
  let planKey = '', planMs = 0, planAt = 0, planInfo = null, rdrag = null, rdragEnd = 0, rdragDrew = false;
  let pieceLast = null;   // the stroke looked at last: { s, e, at, p }
  let noExkl = { tid: -1, start: -1, at: 0 };   // whose land was no exclave a moment ago (the search costs)
  function planPiece(h, start, tile, now) {
    const key = 'p' + start + ':' + tile + ':' + Math.round(ratio * 100) + ':' + plans.length;
    if (key === planKey && now - planAt < 1500) return planInfo && planInfo.mode === 4 || !!(planInfo && planInfo.pieceWhy);
    if (planKey.charAt(0) === 'p' && now - planAt < Math.max(50, planMs * 3)) return true;
    const p0 = performance.now(), to = game.owner[tile], far = noExkl.tid === to && noExkl.start === start && now - noExkl.at < 700;
    const e = game.strokeOf(h, start, tile, within(24 / view.cam.z, 3, Math.max(4, G.ANGRIFF.snap * game.S)), far);
    if (!far && (!e || e.s !== e.e)) noExkl = { tid: to, start: start, at: now };
    if (!e) { if (planKey.charAt(0) === 'p') planKey = ''; return false; }
    const g = pieceLast && pieceLast.s === e.s && pieceLast.e === e.e && now - pieceLast.at < 1500 ? pieceLast.p : game.pieceOf(h, e.tid, e.s, e.e);
    pieceLast = { s: e.s, e: e.e, at: now, p: g }; planKey = key; planAt = now;
    if (!g) { planMs = performance.now() - p0; planKey = ''; return false; }
    if (game.thrustCount(h) + plans.length >= G.THRUST.max) { view.plan = null; planInfo = { why: 'Höchstens ' + G.THRUST.max + ' Angriffe gleichzeitig', pieceWhy: 1 }; showCommit(); return true; }
    const troops = h.troops * ratio / (plans.length + 1), q = game.players[e.tid], est = game.frontGuess(h, q, troops, g.lane, g.goal); planMs = performance.now() - p0;
    if (!est) return false;
    const v = guessCol(est), text = guessText(est);
    view.plan = { piece: g, tid: e.tid, troops: troops, col: GUESS[v], label: (g.whole ? 'Ganze Exklave · ' : 'Stück Front · ') + fmtT(troops) + ' · ' + text };
    planInfo = { mode: 4, verdict: v, text: text, ci: null, piece: g, tid: e.tid, s: e.s, e: e.e, goal: g.goal, width: 0 };
    showCommit(); return true;
  }
  function updatePlan(now) {
    const h = game && game.human;
    let tile = -1, start = -1, mode = 0;
    if (h && h.alive && game.phase === 'play' && !netOn && !aim && !ghost && $('modal').hidden && rdrag && rdrag.started && !rdrag.box) {
      tile = view.tileAt(rdrag.x, rdrag.y); start = rdrag.tile; mode = dragWidth();
    }
    // «Rework»: a stroke along the border is a piece of the front (src/04l_angriff.js)
    if (game && game.eco && mode === 2 && tile >= 0 && start >= 0 && planPiece(h, start, tile, now)) return;
    const a = tile >= 0 && game.map.land[tile] && game.owner[tile] !== h.id ? game.actionsAt(h, tile) : null;
    if (!a || !a.canAttack) {
      // an island of theirs that we do not border: letting go there sends a boat
      if (a && a.boat && rdrag && rdrag.started && !rdrag.box) {
        if (!planInfo || !planInfo.boat) { view.plan = null; planInfo = { why: 'Insel: Loslassen schickt ein Boot', boat: true }; planKey = ''; showCommit(); }
        return;
      }
      if (planInfo || view.plan) { view.plan = null; planInfo = rdrag && rdrag.started && !rdrag.box ? { why: tile >= 0 && game.owner[tile] === h.id ? 'Ziehe ins Land eines Gegners' : (a && a.why) || 'Hier nicht möglich' } : null; planKey = ''; showCommit(); }
      return;
    }
    const key = tile + ':' + start + ':' + mode + ':' + Math.round(ratio * 100);
    // (23.12.2026: a long way takes a while to find: asked again only after four times as long as it took last)
    if ((key === planKey && now - planAt < 1500) || now - planAt < Math.max(70, planMs * 4)) return;
    planKey = key; planAt = now;
    const width = game.thrustWidth(mode);
    if (mode === 3) {
      const dir = game.dirFrom(h, tile);
      if (!dir) { view.plan = null; planInfo = { why: 'Zu weit von deiner Grenze' }; showCommit(); return; }
      if (game.thrustCount(h) + (game.pfeile ? plans.length : 0) >= G.THRUST.max) { view.plan = null; planInfo = { why: 'Höchstens ' + G.THRUST.max + ' Stösse gleichzeitig' }; showCommit(); return; }
      const troops = h.troops * ratio / (game.pfeile ? plans.length + 1 : 1);
      view.plan = { band: dir, troops: troops, col: 'rgb(244,183,64)', label: 'Richtung · ' + fmtT(troops) };
      planInfo = { mode: 3, verdict: 1, text: 'nur dieser Teil der Front', ci: null, band: dir, tid: a.tid, width: 0 };
      showCommit(); return;
    }
    if (game.pfeile && game.thrustCount(h) + plans.length >= G.THRUST.max) { view.plan = null; planInfo = { why: 'Höchstens ' + G.THRUST.max + ' Pfeile gleichzeitig' }; showCommit(); return; }
    if (game.thrustCount(h) >= G.THRUST.max && !h.out.some(function (o) { return o.active && o.goal >= 0 && o.tid === a.tid && o.width === width && Math.hypot(o.goal % game.W - tile % game.W, ((o.goal / game.W) | 0) - ((tile / game.W) | 0)) <= width; })) {
      view.plan = null; planInfo = { why: 'Höchstens ' + G.THRUST.max + ' Stösse gleichzeitig' }; showCommit(); return;
    }
    const p0 = performance.now(), r = game.thrustRoute(h, a.tid, tile, width, start);
    planMs = performance.now() - p0;
    if (!r) { view.plan = null; planInfo = { why: 'Kein Weg dorthin' }; showCommit(); return; }
    const troops = h.troops * ratio / (game.pfeile ? plans.length + 1 : 1), est = game.thrustEstimate(h, r, troops);
    planMs = performance.now() - p0;
    // green: arrives with a quarter or more to spare; yellow: arrives, or very nearly; red: stops short
    const verdict = est.reach >= 1 && est.left >= troops * 0.25 ? 0 : est.reach >= 0.9 ? 1 : 2;
    const verdictText = ['reicht bis zum Ziel', 'knapp', (est.stalled ? 'Schwung reicht etwa ' : 'reicht etwa ') + Math.max(5, Math.round(est.reach * 20) * 5) + ' % des Wegs'][verdict];
    const more = game.eco ? (est.reach >= 1 ? 'etwa ' + guessTime(est.secs) + ' · Verluste etwa ' + fmtT(Math.max(0, troops - est.left)) + ' · ' : '') : '';
    view.plan = { path: r.path, width: width, tid: a.tid, troops: troops, col: ['rgb(99,211,145)', 'rgb(244,183,64)', 'rgb(255,107,94)'][verdict], label: THRUST_NAME[mode] + ' · ' + fmtT(troops) + (r.cut ? ' · weiter geht ein Keil nicht' : '') + (more ? ' · ' + more.slice(0, -3) : est.mom > 0 && !game.eco ? ' · Schwung ' + Math.round(est.mom * 100) + ' %' : '') + ' · ' + verdictText };
    planInfo = { mode: mode, verdict: verdict, text: more + verdictText, ci: null, path: r.path, tid: a.tid, width: width };
    showCommit();
  }
  // The card for a thrust under way: reinforce it with the share on the slider, or call it back.
  let cardId = -1;
  function openThrustCard(id, sx, sy) {
    const at = game.human.out.find(function (o) { return o.active && o.id === id; });
    if (!at) return;
    cardId = id;
    const el = $('thrustCard');
    el.innerHTML = '<b>' + THRUST_NAME[at.piece ? 4 : at.spot >= 0 ? 3 : at.width === game.thrustWidth(1) ? 1 : 2] + ' · ' + fmtT(at.troops + (at.want || 0)) + (at.mom !== undefined ? ' · Schwung ' + Math.max(0, Math.round(at.mom * 100)) + ' %' : '') + '</b>' +
      '<button type="button" data-act="feed">' + svg('up', 14) + 'Verstärken +' + fmtT(game.human.troops * ratio) + '</button>' +
      '<button type="button" data-act="ret" class="ghost">' + svg('close', 13) + 'Zurückziehen</button>';
    el.hidden = false;
    const r = $('cv').getBoundingClientRect(), w = el.offsetWidth, hh = el.offsetHeight;
    el.style.left = within(sx + 12, 6, r.width - w - 6) + 'px'; el.style.top = within(sy - hh / 2, 6, r.height - hh - 6) + 'px';
  }
  function closeThrustCard() { cardId = -1; const el = $('thrustCard'); if (el) el.hidden = true; }
  // Version «Rohstoffe» (25.12.2026, wish of the owner: dig right there): a tap on an own deposit opens a small
  // card at its spot with one button, build the plant or make it better. It follows the map (frame).
  let digAt = -1;
  function openDigCard(i) { digAt = i; const el = $('digCard'); el.dataset.html = ''; drawDigCard(true); view.resSel = 0; landC = 0; renderLand(); }
  function closeDigCard() { digAt = -1; const el = $('digCard'); if (el) el.hidden = true; }
  function drawDigCard(full) {
    if (digAt < 0) return;
    const el = $('digCard'), h = game && game.human, d = game && game.res ? game.map.deposits[digAt] : null, z = view.cam.z;
    if (!d || !h.alive || game.phase !== 'play' || game.owner[d.t] !== h.id) { closeDigCard(); return; }
    if (full) {
      const c = game.digCheck(h, digAt), k = G.digOf(d.raw), lv = c.lv, left = lv ? game.dg.at[digAt] - game.ticks : 0, top = lv >= G.RES.DIG_CAP;
      const s = '<b>' + resSvg(d.raw, 20) + G.RAW[d.raw][0] + '</b><p>' + k[0] + ' · ' + (left > 0 ? 'im Bau, noch ' + Math.ceil(left / 10) + ' s' : lv ? 'Stufe ' + lv + ' · ' + perSec(game.digGold(digAt)) : 'noch nicht gebaut') + '</p>' +
        (left > 0 ? '' : top ? '<p>Höchste Stufe erreicht</p>' : '<button type="button" data-dig="' + digAt + '"' + (c.ok ? '' : ' class="poor"') + '><span>' + (lv ? 'Ausbauen auf Stufe ' + (lv + 1) : k[0] + ' bauen') + '<small>' + perSec(lv ? Math.floor(d.gold / 2) : d.gold) + ' mehr</small></span><i>' + fmt(c.cost) + '</i></button>');
      put(el, s);
    }
    el.hidden = false;
    const x = (d.x + 0.5 - view.cam.x) * z + view.cw / 2, y = (d.y + 0.5 - view.cam.y) * z + view.ch / 2, lv = game.dg ? game.dg.lv[digAt] : 0, r = G.Anlagen && game.lang && lv ? G.Anlagen.size(game, lv, z) * 0.9 : 14;
    if (x < -40 || y < -40 || x > view.cw + 40 || y > view.ch + 40) { closeDigCard(); return; }
    const w = el.offsetWidth, hh = el.offsetHeight, right = x + r + 10 + w <= view.cw - 6, left = x - r - 10 - w >= 6;
    if (!right && !left) {   // a narrow phone: below the spot, or above it
      const under = y + r + 24 + hh <= view.ch * 0.62;
      el.style.left = Math.round(within(x - w / 2, 6, view.cw - w - 6)) + 'px'; el.style.top = Math.round(within(under ? y + r + 24 : y - r - 34 - hh, 6, view.ch - hh - 6)) + 'px'; return;
    }
    el.style.left = Math.round(within(right ? x + r + 10 : x - r - 10 - w, 6, view.cw - w - 6)) + 'px'; el.style.top = Math.round(within(y - hh / 2, 6, view.ch - hh - 6)) + 'px';
  }
  let frontSaid = null;
  function commitText(tile) {
    const h = game.human;
    if (tile < 0 || game.owner[tile] === h.id || !game.map.land[tile]) return '';
    if (planInfo) {
      if (planInfo.why) return planInfo.why;
      let t = THRUST_NAME[planInfo.mode] + ' · ' + planInfo.text;
      const i = planInfo.ci;
      if (i && i.later >= 1) t += ' · ' + fmtT(i.now) + ' sofort, ' + fmtT(i.later) + ' unterwegs (ca. ' + Math.max(1, Math.round(i.eta)) + ' s)';
      return t;
    }
    const o = game.owner[tile], q = o ? game.players[o] : null;
    // «Rework»: an attack the home guard would grind down (src/04d_welt.js, guardOf), and what a serious one needs
    if (game.eco && o && game.players[o].alive && !game.friendly(h, game.players[o])) {
      const e = game.players[o], W = G.WELT; let all = h.troops * ratio;
      for (const a of h.out) if (a.active && a.tid === o) all += a.troops;
      if (e.troops > all * W.guard) return 'Zu wenig Truppen gegen ' + e.name + ': Schick mindestens ' + fmtT(e.troops / W.guard) + ', sonst reibt die Heimatabwehr sie auf';
    }
    // «Rework»: how long the whole front would take and what it costs (looked at anew once a second)
    if (game.eco && q && q.alive && !game.friendly(h, q) && game.neighbors(h).ids.has(o)) {
      let sent = h.troops * ratio; for (const a of h.out) if (a.active && a.tid === o && a.goal < 0 && !a.piece) sent += a.troops;
      const now = performance.now(), key = o + ':' + Math.round(ratio * 100); if (!frontSaid || frontSaid.key !== key || now - frontSaid.at > 1000) { const e = game.frontGuess(h, q, sent, null, tile); frontSaid = { key: key, at: now, s: e ? 'Ganze Front · ' + fmtT(sent) + ' · ' + (e.won < 0.97 ? guessText(e) : 'ganzes Land in ' + guessText(e).replace(/^etwa /, 'etwa ')) : '' }; }
      if (frontSaid.s) { const c = warHint(q); return frontSaid.s + (c ? ' · Krieg ' + c : ''); }
    }
    // the whole front: a warning when what goes against the other (this click and what already
    // runs against him) is small against his whole army; then every tile costs up to twice as much
    // (OpenFront: within(army / attack, 0.6, 2), tileLoss)
    const wh = q && q.alive && !game.friendly(h, q) ? warHint(q) : '';
    // «Langes Spiel»: a whole front against a country costs more and more with time (warMul); say so
    const fr = game.lang && q && q.alive && q.type !== PT.BOT && !game.friendly(h, q) ? game.langRamp() : 0;
    if (fr > 0.25) return 'Ganze Front · Verluste +' + Math.round(100 * G.LANG.frontLoss * fr) + ' %, besser einen Pfeil ziehen und vorbereiten' + (wh ? ' · Krieg ' + wh : '');
    if (q && q.alive && q.type !== PT.BOT && !game.friendly(h, q)) {
      let sent = h.troops * ratio;
      for (const a of h.out) if (a.active && a.tid === q.id) sent += a.troops;
      const k = q.troops / Math.max(1, sent);
      if (k > 1.2) return 'Ganze Front · ' + fmtT(sent) + ' gegen ' + G.troopsSeen(game, q) + ': jedes Feld kostet ' + (k >= 2 ? 'doppelt' : 'deutlich mehr') + ', schicke mehr' + (wh ? ' · Krieg ' + wh : '');
      if (k > 0.8) return 'Ganze Front · ' + fmtT(sent) + ' gegen ' + G.troopsSeen(game, q) + ': ausgeglichen, teuer' + (wh ? ' · Krieg ' + wh : '');
    }
    return wh ? 'Angriff auf ' + q.name + ' · ' + fmtT(h.troops * ratio) + ' Truppen ' + wh : '';
  }
  function showCommit() {
    const el = $('commit');
    if (!el) return;
    const tile = rdrag && rdrag.started && !rdrag.box ? view.tileAt(rdrag.x, rdrag.y) : hoverX >= 0 ? view.tileAt(hoverX, hoverY) : lastTile;
    const s = netOn || aim ? '' : commitText(tile);
    if (el.textContent !== s) el.textContent = s;
  }
  // The mouse over another realm: a strip at the top says who it is and what it has.
  const PEEK = [[UT.CITY, 'city'], [UT.PORT, 'port'], [UT.FACTORY, 'factory'], [UT.DEFENSE, 'defense'], [UT.SAM, 'sam'], [UT.SILO, 'silo'], [UT.WARSHIP, 'warship']];
  // The foreign unit nearest the pointer (within about 14 screen pixels): a ship, a boat, a plane or
  // a weapon in the air that the player can see (fog, hidden submarines, mines stay hidden).
  function peekUnit(tile) {
    const g = game, h = g.human, W = g.W, x = tile % W, y = (tile / W) | 0, r = Math.max(1.5, 14 / view.cam.z);
    let best = null, bd = r * r;
    for (const u of g.units) {
      if (!u.active || u.owner === h || !u.owner) continue;
      const ty = u.type;
      if (!(ty === UT.WARSHIP || ty === UT.TRADE || ty === UT.TRANSPORT || G.isPlane(ty) || (ty >= UT.ATOM && ty !== UT.SHELL))) continue;
      if (ty === UT.WARSHIP && g.lang && u.cls === 2 && !g.subSeen(u, h)) continue;
      if (g.lang && G.fogHides && G.fogHides(g, u)) continue;
      const d = (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y);
      if (d <= bd) { bd = d; best = u; }
    }
    return best;
  }
  function peekUnitLine(u) {
    const ty = u.type;
    if (ty === UT.WARSHIP) return nameShip(u) + ' · Leben ' + Math.max(0, Math.round(100 * u.hp / (game.lang ? game.shipFull(u) : G.SHIP_CLASS[u.cls || 0].hp))) + ' % · ' + fleetDoing(u);
    if (ty === UT.TRADE) return 'Handelsschiff' + (u.captured ? ' (gekapert)' : '') + (u.gold ? ' · ' + fmt(u.gold) + ' Gold an Bord' : '');
    if (ty === UT.CARGO) return 'Frachtflugzeug · ' + fmt(u.load || u.gold) + ' ' + (u.load ? G.goodName(u.good) : 'Gold') + ' an Bord' + (u.tid && game.players[u.tid] ? ' · fliegt nach ' + game.players[u.tid].name : '');
    if (ty === UT.TRANSPORT) return 'Boot mit ' + G.fmtTroops(u.troops) + ' Truppen' + (u.tid && game.players[u.tid] ? ' · auf dem Weg zu ' + game.players[u.tid].name : '');
    const dst = u.tid && game.players[u.tid] ? game.players[u.tid].name : '';
    if (G.isPlane(ty)) return plain(ty) + ' · ' + fleetDoing(u) + (dst && u.leg !== 1 ? ' (' + dst + ')' : '');
    return plain(ty) + ' im Anflug' + (dst ? ' auf ' + dst : '');
  }
  // 13.12.2026 (pixel version): the mouse over a ship, a boat or a plane, an own one too: a card beside
  // the pointer says whose it is and what it is doing (kind, life, cargo, task, reach), so a fleet
  // reads at a glance; only what the player can see (as peekUnit: fog, hidden submarines stay hidden)
  // 16.12.2026: a click (or a tap on the phone, which has no mouse to hover) on a plane pins its
  // card: it stays beside the plane and follows it until the next click elsewhere or the plane is gone
  let hovCX = -1, hovCY = -1, pinU = null;
  const ROCKET = function (t) { return t === UT.ATOM || t === UT.HYDRO || t === UT.CRUISE || t === UT.SRBM || t === UT.CLUSTER || t === UT.MIRV; };
  // what flies, where it is shown (src/06q_flug.js): in a dogfight that is far from where the game has it
  const airAt = function (u) { return game.eco && G.Flug && (G.isPlane(u.type) || ROCKET(u.type)) ? G.Flug.seen(u) : u; };
  // «Rework», 2.1.2027 (Lenno: «the mouse over all the things one sees»): a building under the mouse
  function hovBuild(tile) {
    if (!game.eco || view.ghost || !game.map.land[tile]) return null; const W = game.W, x = tile % W, y = (tile - x) / W, r = Math.max(1, 15 / view.cam.z); let b = null, bd = r * r;
    for (const u of game.structAt.values()) { const d = (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y); if (d <= bd && u.active && u.owner && !(u.owner !== game.human && G.fogHides && G.fogHides(game, u))) { bd = d; b = u; } }
    return b;
  }
  const buildName = function (u) { return u.type === UT.SAM ? ['Flugabwehr', 'Raketenabwehr', 'Radar', 'Flugabwehrkanone'][u.cls || 0] : G.isField(u) ? 'Flugplatz' : plain(u.type); };
  function buildRows(u, mine, rows) {
    const g = game, h = g.human, km = function (v) { return (Math.round(v / g.perKm() / 10) * 10).toLocaleString('de-CH') + ' km'; }, ty = u.type; if (!u.built) { rows.push(['Zustand', 'im Bau']); return; }
    if (ty === UT.SAM && u.cls === 2) rows.push(['Sieht', km(g.radarRange(u))]); else if (ty === UT.SAM) { rows.push(['Umkreis', km(g.samRange(u))]); if (mine) rows.push(['Raketen', Math.floor(g.ammo(u)) + ' von ' + g.magMax(u)]); }
    else if (G.isField(u)) { if (mine) rows.push(['Flugzeuge', G.Hangar.onIt(u) + ' von ' + g.airSlots(u)]); } else if (ty === UT.SILO) rows.push(['Marschflugkörper', km(g.siloReach(u, UT.CRUISE)) + ' weit']);
    if (!mine && !h.allies.has(u.owner.id) && g.has(h, 'rak1')) rows.push(['Marschflugkörper', 'nimmt ' + g.bombLv(h, UT.CRUISE) + ' Stufen']);
  }
  const foeAir = function (u) { return game.eco && !game.jagd && u.owner !== game.human && G.canChase(u) && game.hostile(u.owner, game.human); };
  function hovShip(tile, px) {
    const g = game, h = g.human, W = g.W, fx = px ? tile % W : (hoverX - view.cw / 2) / view.cam.z + view.cam.x - 0.5, fy = px ? (tile / W) | 0 : (hoverY - view.ch / 2) / view.cam.z + view.cam.y - 0.5, r = Math.max(1.5, (px || 16) / view.cam.z);
    let best = null, bd = r * r;
    for (const u of g.units) {
      if (!u.active || !u.owner) continue;
      const ty = u.type;
      if (!(ty === UT.WARSHIP || ty === UT.TRADE || ty === UT.TRANSPORT || ty === UT.CARGO || G.isPlane(ty) || (g.eco && ROCKET(ty)))) continue;
      if (u.delay > 0) continue;
      if (u.owner !== h) {
        if (ty === UT.WARSHIP && g.lang && u.cls === 2 && !g.subSeen(u, h)) continue;
        if (g.lang && G.fogHides && G.fogHides(g, u)) continue;
      }
      // where it is shown (the drawn course lies beside the game's, and hulls are pushed apart), and as big as its hull is drawn
      const on = game.eco && u.vf !== undefined && view.frame - u.vf < 3 && u.vx !== undefined, at = on ? null : airAt(u), X = (on ? u.vx : at.x) - fx, Y = (on ? u.vy : at.y) - fy;
      const L = game.eco && G.Real && isSea(ty) ? 0.5 * G.Real.len(G.Real.kind(u), view.cam.z) / view.cam.z : 0, k = Math.max(1, L / r) * (foeAir(u) ? 1.7 : 1), d = (X * X + Y * Y) / (k * k);   // (a foreign plane is quick: easier to hit)
      if (d <= bd) { bd = d; best = u; }
    }
    return best;
  }
  // what the card says about catching u, worked out twice a second
  let askU = null, askT = 0, askA = null;
  function chaseAsk(u) { if (askU !== u || game.ticks < askT || game.ticks - askT >= 5) { askU = u; askT = game.ticks; askA = game.catchAsk(game.human, u); } return askA; }
  // my jet that is after u already, or in a fight with it
  function mineAfter(u) { for (const v of game.nukes) if (v.active && v.owner === game.human && !v.leg && ((v.duel && v.target === u) || (v.dogE && v.dogO === u.id))) return v; return null; }
  function chasing() { return pinU && game && pinStill() && foeAir(pinU) ? chaseAsk(pinU) : null; }
  function sendJet(u) { act({ k: 'abf', q: u.owner.id, u: u.id, say: 'Jäger steigt auf' }); askU = null; }
  function shipCard() {
    const el = $('hov');
    if (!el) return null;
    let u = null;
    if (PIX && hoverX >= 0 && game && game.phase === 'play' && $('modal').hidden && !netOn && !aim) { const t = view.tileAt(hoverX, hoverY); if (t >= 0) u = hovShip(t) || hovBuild(t); }
    if (u && u === pinU) u = null;   // the pinned one keeps its card beside the plane, not at the pointer
    let pinned = false;
    if (!u && pinU) {
      if (pinStill()) { u = pinU; pinned = true; } else pinU = null;
    }
    if (!u) { if (!el.hidden) { el.hidden = true; el.dataset.html = ''; } return null; }
    const h = game.human, q = u.owner, ty = u.type, mine = q === h;
    let tag = mine ? 'Deins' : q.type === PT.BOT ? 'Bot' : q.type === PT.NATION ? 'Nation' : 'Mitspieler', cls = mine ? 'own' : '';
    if (!mine && h.allies.has(q.id)) { tag = 'Verbündet'; cls = 'good'; }
    else if (!mine && ((game.lang && game.atWar(h, q)) || h.out.some(function (a) { return a.active && a.tid === q.id; }) || h.inc.some(function (a) { return a.active && a.a === q; }))) { tag = 'Im Krieg'; cls = 'bad'; }
    const C = ty === UT.WARSHIP ? G.SHIP_CLASS[u.cls || 0] : null;
    let kind, icon, hp = -1;
    const rows = [];
    const dst = function (p) { return p && p.name ? p.name : ''; };
    if (C) {
      kind = (game.eco && G.modelLine(UT.WARSHIP, u.cls || 0) ? G.modelName(G.modelLine(UT.WARSHIP, u.cls || 0), u.mk) + ', ' : '') + C.name; icon = ['warship', 'battleship', 'sub', 'carrier', 'abm', 'radar'][u.cls || 0];
      hp = Math.max(0, Math.min(100, Math.round(100 * u.hp / (game.lang ? game.shipFull(u) : C.hp))));
      rows.push(['Auftrag', fleetDoing(u)]);
      if (C.dmg) rows.push(['Feuerkraft', G.fmtN(C.dmg) + ' · Reichweite ' + Math.round(game.eco ? game.gunR(u) : C.range)]); if (game.eco && mine) rows.push(['Sieht', Math.round(game.shipEye(u)) + ' Felder weit' + (u.cls === 2 ? ', wird gehört ab ' + Math.round(game.heardR(u)) : '')]);
      rows.push(['Tempo', (Math.round((game.lang ? game.shipSpeed(u) : C.speed) * 100) / 100).toLocaleString('de-CH') + '×']);
    } else if (ty === UT.TRADE) {
      kind = game.hafen && G.HAFEN.ships[u.kind || 0] ? G.HAFEN.ships[u.kind || 0].name : 'Handelsschiff'; icon = 'boat';
      rows.push(['Ladung', u.load ? fmt(u.load) + ' ' + G.goodName(u.good) : 'Güter für ' + fmt(u.gold || 0) + ' Gold']); if (u.load) rows.push(['Auftrag', 'Vertrag']);
      if (u.dstPort && u.dstPort.owner) rows.push(['Ziel', 'Hafen von ' + dst(u.dstPort.owner)]);
      if (u.captured) rows.push(['Zustand', 'gekapert']);
    } else if (ty === UT.CARGO) {
      kind = 'Frachtflugzeug'; icon = 'recon';
      rows.push(['Ladung', u.load ? fmt(u.load) + ' ' + G.goodName(u.good) : 'Güter für ' + fmt(u.gold || 0) + ' Gold']); if (u.load) rows.push(['Auftrag', 'Vertrag']);
      if (u.tid && game.players[u.tid]) rows.push(['Ziel', dst(game.players[u.tid])]);
    } else if (ty === UT.TRANSPORT) {
      kind = 'Truppenboot'; icon = 'boat';
      rows.push(['An Bord', G.fmtTroops(u.troops) + ' Truppen']);
      if (u.tid && game.players[u.tid]) rows.push(['Ziel', (u.retreat ? 'kehrt um, ' : '') + 'Angriff auf ' + dst(game.players[u.tid])]);
    } else if (G.isStruct(ty)) { kind = buildName(u); icon = ''; buildRows(u, mine, rows);
    } else if (ROCKET(ty)) {
      kind = plain(ty); icon = ty === UT.ATOM ? 'atom' : ty === UT.HYDRO ? 'hydro' : 'cruise'; const t = Math.round(u.dy) * game.W + Math.round(u.dx), b = game.structNear(t, 3), o = b ? b.owner : game.players[game.owner[t]];
      rows.push(['Ziel', (b ? buildName(b) + ' ' : '') + (o ? 'von ' + dst(o) : 'auf See')]); rows.push(['Einschlag', 'in ' + Math.max(0, Math.ceil((1 - (u.prog || 0)) * u.dist / u.speed / 10)) + ' s']); if (ty === UT.CRUISE) rows.push(['Nimmt', game.bombLv(q, ty) + ' Stufen']);
    } else {
      kind = game.eco && G.modelLine(ty) ? G.modelName(G.modelLine(ty), u.mk) : plain(ty); icon = ty === UT.BOMBER && u.cls ? 'heavy' : ['bomber', 'stealth', 'recon', 'recon'][ty - UT.BOMBER] || 'bomber';
      if (ty === UT.STEALTH) hp = Math.max(0, Math.round(100 * u.hp / G.LANG.stealthHp));
      const foe = game.eco && u.dogE && game.nukes.find(function (e) { return e.id === u.dogO; }); rows.push(['Auftrag', game.eco && G.Hangar && u.type !== UT.CARGO ? G.Hangar.flight(game, u)[1] : fleetDoing(u)]);
      if (foe) rows.push(['Gewinnt', 'zu ' + Math.round(100 * (u.dogS > 0 ? game.duelOdds(u, foe) : 1 - game.duelOdds(foe, u))) + ' %']);
      if (game.eco && u.type !== UT.CARGO) rows.push(['Radius', (Math.round(game.modelReach({ owner: q }, ty, u.mk || 1) / game.perKm() / 50) * 50).toLocaleString('de-CH') + ' km']);
      if (u.tid && game.players[u.tid] && u.leg !== 1) rows.push(['Ziel', dst(game.players[u.tid])]);
      const ey = game.eco && G.planeEye(ty, u.mk); if (ey) { const by = mine ? null : h, s = by ? game.hitOdds({ level: 10, cls: 0, owner: by, rad: 1 }, ty, q, u) : 0; rows.push(['Radar', ey[0] + ' von 10']); rows.push(['Tarnung', ey[1] + ' von 10']); if (by) rows.push(['Abwehr', 'deine Flugabwehr (Stufe 10, Radar) trifft es zu ' + Math.round(100 * s) + ' %']); }
    }
    let s = '<div class="hvTop"><i style="background:' + q.css + '"></i><b>' + (q.flag ? G.flagOf(q.flag) + ' ' : '') + esc(q.name) + '</b><em class="' + cls + '">' + tag + '</em></div>' +
      '<div class="hvKind">' + (icon ? svg(icon, 18) : '') + '<b>' + esc(kind) + '</b>' + (u.level > 1 ? '<small>Stufe ' + u.level + '</small>' : '') + '</div>';
    if (hp >= 0) s += '<div class="hvHp"><span><i style="width:' + hp + '%;background:' + (hp > 60 ? '#63d391' : hp > 30 ? '#f4b740' : '#ff6b5e') + '"></i></span><small>' + hp + ' %</small></div>';
    if (pinned && foeAir(u) && h.alive) {   // send a jet after it: what will come of it, before it is sent (first on the card: the plane is quick)
      const a = chaseAsk(u), m = mineAfter(u), more = m ? 'Noch einen schicken' : 'Abfangen';
      if (m && m.dogE) s += '<dl class="abf"><dt>Dein Jäger</dt><dd>ist im Luftkampf mit ihm</dd></dl>';
      else if (m) s += '<dl class="abf"><dt>Dein Jäger</dt><dd class="good">' + esc(G.modelName(G.modelLine(UT.FIGHTER), m.mk)) + ' ist unterwegs</dd><dt>Chance</dt><dd>' + Math.round(100 * (m.firstT && u.type === UT.FIGHTER ? game.duelOdds(m, u) : game.chaseOdds(m, u))) + ' %</dd></dl>';
      else if (a.f) s += '<dl class="abf"><dt>Dein Jäger</dt><dd>' + esc(G.modelName(G.modelLine(UT.FIGHTER), a.mk) + ', ' + buildName(a.f)) + '</dd><dt>Erwischt ihn</dt><dd class="' + (a.drop ? 'late' : 'good') + '">' + (a.drop ? 'erst nach dem Angriff' : u.leg === 1 ? 'auf dem Rückweg' : 'vor dem Angriff') + ', in ' + Math.ceil(a.t / 10) + ' s</dd>' + (a.first ? '<dt>Schiesst zuerst</dt><dd class="' + (a.first > 0 ? 'good">dein Jäger' : 'late">der Gegner') + ', trifft zu ' + Math.round(100 * Math.abs(a.first)) + ' %</dd>' : '') + '<dt>Chance</dt><dd>' + Math.round(100 * a.odds) + ' %</dd></dl>';
      if (!m || a.ok) s += '<div class="wbtns"><button type="button" class="wb" data-act="abf:' + u.id + '"' + (a.ok ? '' : ' disabled') + '>' + svg('jet', 16) + more + '</button></div>' + (a.ok ? '' : '<small class="notes">' + esc(a.why) + '</small>');
    }
    s += '<dl>' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>';
    if (pinned && game.eco && !mine && !h.allies.has(q.id) && isSea(ty)) {
      const c = game.buildCheck(h, UT.FIGHTER, Math.round(u.y) * game.W + Math.round(u.x)), hit = c.raid === u;
      s += '<div class="wbtns"><button type="button" class="wb" data-act="strike:' + u.id + '"' + (c.ok && hit ? '' : ' disabled') + '>' + svg('jet', 16) + 'Jäger schicken' + (c.ok && hit && c.cost ? ' <small>' + fmt(c.cost) + '</small>' : '') + '</button></div>' + (c.ok && hit ? '' : '<small class="notes">' + esc(c.why || 'Ein anderes Ziel ist näher') + '</small>');
    }
    if (pinned && game.eco && mine && G.isPlane(ty) && ty !== UT.CARGO && !u.leg && !u.dogE) s += '<div class="wbtns"><button type="button" class="wb" data-act="back:' + u.id + '">' + svg('jet', 16) + 'Umkehren</button></div>';
    put(el, s);
    el.hidden = false;
    el.classList.toggle('pin', pinned);
    if (pinned) pinPlace(); else hovPlace();
    return u;
  }
  function hovAct(e) {
    const b = e.target.closest && e.target.closest('button[data-act]'); if (!b || b.disabled || !pinU || !game) return;
    e.stopPropagation(); const u = pinU; if (b.dataset.act === 'back:' + u.id) { act({ k: 'back', u: u.id, say: 'Kehrt um' }); return; } if (b.dataset.act === 'abf:' + u.id) { sendJet(u); return; } if (b.dataset.act !== 'strike:' + u.id) return;
    act({ k: 'build', u: UT.FIGHTER, t: Math.round(u.y) * game.W + Math.round(u.x), say: 'Jäger greifen an: ' + goalName(u), now: 1 });
  }
  // the pinned plane still flies and the player may still see it (fog, as in hovShip)
  function pinStill() {
    const u = pinU;
    if (!u || !u.active || !u.owner || !game || game.phase !== 'play' || !$('modal').hidden) return false;
    if (u.owner !== game.human && game.lang && G.fogHides && G.fogHides(game, u)) return false;
    return true;
  }
  // the pinned card beside its plane, moved every picture (drawFrame) since the plane flies on
  function pinPlace() {
    const el = $('hov');
    if (!el || !pinU) return;
    if (!pinStill()) { pinU = null; el.hidden = true; el.dataset.html = ''; el.classList.remove('pin'); return; }
    const c = view.cam, r = $('cv').getBoundingClientRect();
    const w = el.offsetWidth, hh = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    const px = r.left + (u2x(pinU) - c.x) * c.z + view.cw / 2, py = r.top + (u2y(pinU) - c.y) * c.z + view.ch / 2;
    let x = px + 22, y = py + 22;
    if (x + w > vw - 8) x = px - 22 - w;
    if (y + hh > vh - 8) y = py - 22 - hh;
    el.style.left = Math.max(8, x) + 'px'; el.style.top = Math.max(8, y) + 'px';
  }
  function u2x(u) { const v = airAt(u); return (v.x === undefined ? u.tile % game.W : v.x) + 0.5; }
  function u2y(u) { const v = airAt(u); return (v.y === undefined ? (u.tile / game.W) | 0 : v.y) + 0.5; }
  // a click or tap on a plane (own or foreign, cargo planes too) pins its card; true if it hit one
  function isSea(t) { return t === UT.WARSHIP || t === UT.TRANSPORT || t === UT.TRADE; }
  function planeTap(tile) {
    const u = hovShip(tile, 22);
    if (!u || !(u.type === UT.CARGO || G.isPlane(u.type) || (game.eco && ROCKET(u.type) && !aim) || (game.eco && isSea(u.type) && u.owner !== game.human && !(view.shipSel >= 0) && !(view.shipPick && view.shipPick.size)))) return false;   // (a foreign ship: its card has the order for the fighters)
    pinU = pinU === u ? null : u;
    const el = $('hov');
    if (el) { el.dataset.html = ''; if (!pinU) { el.hidden = true; el.classList.remove('pin'); } }
    shipCard();
    snd('tap');
    return true;
  }
  // the card beside the pointer, turned to the other side near the edge of the screen
  function hovPlace() {
    const el = $('hov');
    if (!el || el.hidden || hovCX < 0) return;
    const w = el.offsetWidth, hh = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    let x = hovCX + 18, y = hovCY + 18;
    if (x + w > vw - 8) x = hovCX - 18 - w;
    if (y + hh > vh - 8) y = hovCY - 18 - hh;
    el.style.left = Math.max(8, x) + 'px'; el.style.top = Math.max(8, y) + 'px';
  }
  function showPeek() {
    const el = $('peek');
    if (!el) return;
    let q = null, unit = null;
    const h = game.human;
    if (hoverX >= 0 && game.phase === 'play' && $('modal').hidden && !netOn) {
      const t = view.tileAt(hoverX, hoverY), o = t >= 0 ? game.owner[t] : 0;
      // a foreign ship, plane or weapon under the pointer (also over the sea or over own land):
      // whose it is, since the colours alone do not always tell (28.11.2026)
      unit = t >= 0 ? peekUnit(t) : null;
      if (PIX && shipCard()) unit = null;   // (13.12.2026: the card beside the pointer tells it)
      if (unit) q = unit.owner;
      else if (o && o !== h.id && game.players[o].alive) q = game.players[o];
    }
    if (!q && hoverX >= 0 && game.phase === 'play' && $('modal').hidden && !netOn && G.VARIANT === 'pixel' && game.lang) {   // round 14: an own station or track
      const s0 = railPeek(view.tileAt(hoverX, hoverY));
      if (s0) { put(el, s0); el.hidden = false; return; }
    }
    if (!q) { if (!el.hidden) { el.hidden = true; el.dataset.id = ''; } return; }
    const den = Math.max(1, game.map.landTiles - game.falloutCount), tile = view.tileAt(hoverX, hoverY);
    let tag = q.type === PT.BOT ? 'Bot' : q.type === PT.NATION ? 'Nation' : 'Mitspieler', cls = '';
    if (h.allies.has(q.id)) { tag = 'Verbündet'; cls = 'good'; }
    else if ((game.lang && game.atWar(h, q)) || h.out.some(function (a) { return a.active && a.tid === q.id; }) || h.inc.some(function (a) { return a.active && a.a === q; })) { tag = 'Im Krieg'; cls = 'bad'; }
    let s = '<div class="pkTop"><i style="background:' + q.css + '"></i><b>' + (q.flag ? G.flagOf(q.flag) + ' ' : '') + esc(q.name) + '</b><em class="' + cls + '">' + tag + '</em></div>' +
      '<div class="pkNum"><span>' + svg('troops', 14) + G.troopsSeen(game, q) + '</span><span class="gold">' + svg('gold', 14) + fmt(q.gold) + '</span><span>' + (q.tiles / den * 100).toFixed(1) + '% Land</span></div><div class="pkHas">';
    let any = false;
    for (const e of PEEK) { const n = seen(q, e[0]); if (n > 0) { any = true; s += '<span title="' + G.UNAME[e[0]].replace('\u00AD', '') + '">' + svg(e[1], 15) + n + '</span>'; } }
    if (!any) s += '<span class="none">keine Gebäude</span>';
    s += '</div>';
    // «Rework»: how long it will go on fighting (src/04d_welt.js, ecoWill)
    if (q.white) s += '<div class="pkWill"><span>🏳️ hat aufgegeben</span></div>';
    else if (game.eco && q.type === PT.NATION && q.will !== undefined && q.will < 100) s += '<div class="pkWill"><span>Kriegswille ' + Math.ceil(q.will) + ' %</span><i><b style="width:' + Math.ceil(q.will) + '%"></b></i></div>';
    // the spot under the pointer: what the ground does to an attack, and how dense the troops stand
    // there (the net, drawn darker on the map)
    let here = 'Hier: ' + groundName(tile);
    const cell = q.post && game.CW ? q.post.cells.get(game.cellOf(tile)) : null, hid = game.lang && view.shadeNear && q !== game.human && !(game.human && game.friendly(q, game.human)) && cell && !view.shadeNear[cell.id];
    const dk = cell && cell.n > 0 && !hid ? game.postDensSeen(q, cell) : 1;
    if (dk >= 1.15) here += ' · Truppen ' + (Math.round(Math.min(dk, G.COMBAT.densMax) * 10) / 10).toLocaleString('de-CH') + '× so dicht: langsamer, dort fallen auch mehr';
    // «Langes Spiel»: how far the own cell has dug in (src/04c_lang.js)
    if (game.lang && cell && q === game.human && cell.dig0 !== undefined) { const e = Math.round(game.digOf(cell) * 100); if (e > 0) here += ' · eingegraben ' + e + ' %'; }
    s += unit ? '<div class="pkHere">' + esc(peekUnitLine(unit)) + '</div>' : '<div class="pkHere">' + esc(here) + '</div>';
    put(el, s);
    el.hidden = false;
  }

  // ---------- version «Rohstoffe»: the card of a country, the income sheet ----------
  let landC = 0;
  const perSec = function (v) { return '+' + fmt(v * (game.eco ? 600 : 10)) + (game.eco ? '/min' : '/s'); };
  function setLand(tile) {
    const k = game && game.res && tile >= 0 && game.map.land[tile] ? G.countryAt(game.map, tile) : null;
    landC = k ? k.id : 0;
    view.resSel = landC;
    renderLand();
  }
  function resSvg(id, size) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">' + G.RES_ICON[id].map(function (l) {
      return '<path d="' + l[1] + '" fill="' + l[0] + '" stroke="rgba(10,16,24,.55)" stroke-width="1" stroke-linejoin="round" paint-order="stroke"/>';
    }).join('') + '</svg>';
  }
  function renderLand() {
    const el = $('land');
    if (!el) return;
    if (!game || !game.res || !landC) { if (!el.hidden) { el.hidden = true; el.dataset.html = ''; } return; }
    const k = game.map.countries[landC], h = game.human, ps = game.players, R = G.RES;
    // who holds how much of it
    const owners = [];
    let taken = 0;
    for (let i = 1; i < ps.length; i++) { const p = ps[i], n = p.alive && p.own ? p.own[landC] : 0; if (n > 0) { owners.push([n, p]); taken += n; } }
    owners.sort(function (a, b) { return b[0] - a[0] || a[1].id - b[1].id; });
    const pct = function (n) { const v = n / Math.max(1, k.tiles) * 100; return (v > 0 && v < 1 ? '<1' : Math.round(v)) + ' %'; };
    let s = '<div class="ldTop"><b>' + (k.iso ? G.flagOf(k.iso) + ' ' : '') + esc(k.name) + '</b><button id="landX" class="ldX" type="button" aria-label="Schliessen">×</button></div>';
    if (!owners.length) s += '<p class="ldFree">Noch frei</p>';
    else {
      s += '<div class="ldOwn">' + owners.slice(0, 2).map(function (o) {
        return '<span><i style="background:' + o[1].css + '"></i>' + (o[1] === h ? 'Du' : esc(o[1].name)) + ' ' + pct(o[0]) + '</span>';
      }).join('') + (owners.length > 2 ? '<span class="free">+' + (owners.length - 2) + ' weitere</span>' : taken < k.tiles * 0.995 ? '<span class="free">frei ' + pct(k.tiles - taken) + '</span>' : '') + '</div>';
    }
    s += '<div class="ldSec">Abbauen und ernten <small>erst die Anlage bringt Gold</small></div>';
    for (const i of k.deps) {
      const d = game.map.deposits[i], g = G.RAW[d.raw], o = game.owner[d.t], q = o ? ps[o] : null, dk = G.digOf(d.raw);
      const dl = game.dg ? game.dg.lv[i] : 0, ready = dl > 0 && game.ticks >= game.dg.at[i], mine = q === h && h.alive;
      const plant = dl ? dk[0] + (ready ? ' Stufe ' + dl : ' im Bau') : 'ohne ' + dk[0];   // short: the card is narrow on a phone
      const sub = !q ? 'frei' : (mine ? (dl ? '' : 'dein · ') : esc(q.name) + ' · ') + plant;
      s += '<button class="ldRow" type="button" data-dep="' + i + '">' + resSvg(d.raw, 22) + '<b>' + g[0] + '<small' + (mine ? ' class="good"' : '') + '>' + sub + '</small></b>' +
        (ready ? '<em>' + perSec(game.digGold(i)) + '</em>' : '<em class="pot">' + perSec(d.gold) + '</em>') + '</button>';
      if (mine && (!dl || ready) && dl < R.DIG_CAP) {      // build the plant, or make it one level better
        const c = game.digCheck(h, i);
        s += '<button class="ldDig' + (h.gold < c.cost ? ' poor' : '') + '" type="button" data-dig="' + i + '">' +
          '<span>' + (dl ? 'Auf Stufe ' + (dl + 1) + ' ausbauen' : dk[0] + ' bauen') + '<small>' + dk[1] + ' ' + perSec(dl ? Math.floor(d.gold / 2) : d.gold) + '</small></span><i>' + fmt(c.cost) + '</i></button>';
      }
    }
    const w = G.WARE[k.ware], lv = h.alive && h.fac ? h.fac[landC] : 0;
    s += '<div class="ldSec">Herstellen <small>jede Fabrik im Land</small></div><div class="ldRow">' + resSvg('fabrik', 22) + '<b>' + w[0] +
      '<small' + (lv ? ' class="good"' : '') + '>' + (lv ? 'deine Stufen: ' + Math.min(lv, R.FACTORY_CAP) + ' von ' + R.FACTORY_CAP : 'pro Fabrikstufe (max. ' + R.FACTORY_CAP + ')') + '</small></b><em>' + perSec(w[1]) + '</em></div>';
    put(el, s);
    el.hidden = false;
  }
  // ---------- the table «Rohstoffe» ----------
  // Everything the player holds at a glance: per raw material the deposits, their plants and what
  // they bring, per country the factory goods; each line can be levelled up right there with the
  // commands the country card uses (`dig` for a plant, `up` for a factory). Replaces the old
  // «Einnahmen» window. Opened from the gold or the button in the bar; it stays live while open.
  function showRes() {
    $('modalCard').classList.add('resCard');
    openModal(resHtml(), 'res');
  }
  // The weakest built factory of the player in country c, or null.
  function facIn(h, c) {
    let best = null;
    for (const u of h.units) {
      if (u.type !== UT.FACTORY || !u.built || !u.active || game.map.ctile[u.tile] !== c) continue;
      if (!best || u.level < best.level) best = u;
    }
    return best;
  }
  const resFold = new Map();   // raw material -> list folded open (true) or shut (false); unset: open up to 3 deposits
  function resHtml() {
    const h = game.human, cs = game.map.countries, deps = game.map.deposits, R = G.RES, dg = game.dg;
    const groups = new Map();
    for (let i = 0; i < deps.length; i++) {
      if (game.owner[deps[i].t] !== h.id) continue;
      const d = deps[i];
      let gr = groups.get(d.raw);
      if (!gr) { gr = { raw: d.raw, rows: [], now: 0, built: 0 }; groups.set(d.raw, gr); }
      const lv = dg ? dg.lv[i] : 0, ready = lv > 0 && game.ticks >= dg.at[i], v = game.digGold(i);
      gr.rows.push({ i: i, d: d, lv: lv, ready: ready, v: v });
      gr.now += v; if (lv) gr.built++;
    }
    const list = Array.from(groups.values());
    for (const gr of list) gr.rows.sort(function (a, b) { return b.v - a.v || b.d.gold - a.d.gold || a.i - b.i; });
    list.sort(function (a, b) { return b.now - a.now || b.rows.length - a.rows.length || (a.raw < b.raw ? -1 : 1); });
    const raw = h.resRaw | 0, ware = h.resWare | 0;
    const base = Math.round(game.goldRate(h) - (h.resRate | 0));   // in «Langes Spiel» more than the 100 of the normal game: cities and factories pay too
    let s = '<h2>Rohstoffe</h2><div class="rtSum">' +
      '<div><small>' + (game.lang ? 'Grund und Städte' : 'Grundeinkommen') + '</small><b>' + perSec(base) + '</b></div>' +
      '<div><small>Rohstoffe</small><b>' + perSec(raw) + '</b></div>' +
      '<div><small>Fabrikwaren</small><b>' + perSec(ware) + '</b></div>' +
      '<div class="all"><small>Zusammen</small><b>' + perSec(base + raw + ware) + '</b></div></div>';
    // everything one level up at once: what it costs and how many plants the gold reaches
    const sumUp = function (rw) {
      let cost = 0, n = 0, all = 0;
      for (const e of game.digAllList(h, rw)) { all++; if (cost + e[0] <= h.gold || game.opts.infiniteGold) { cost += e[0]; n++; } }
      return { cost: cost, n: n, all: all };
    };
    const tot = sumUp('');
    if (tot.all) s += '<button class="btn rtAll" type="button" data-digall=""' + (tot.n ? '' : ' disabled') + '>Alles eine Stufe höher · ' + tot.n + ' von ' + tot.all + ' Anlagen · ' + fmt(tot.cost) + '</button>';
    s += '<div class="rtSec">Abbauen und ernten <small>Stufe 1 voller Ertrag, jede weitere die Hälfte dazu. Antippen klappt die Liste auf.</small></div>';
    if (!list.length) s += '<p class="rtEmpty">Noch kein Vorkommen. Erobere Land mit einem Vorkommen, dann steht es hier.</p>';
    for (const gr of list) {
      const g = G.RAW[gr.raw], dk = G.digOf(gr.raw), n = gr.rows.length;
      let lvs = 0; for (const r of gr.rows) lvs += r.lv;
      const su = sumUp(gr.raw), open = resFold.has(gr.raw) ? resFold.get(gr.raw) : n <= 3;
      s += '<div class="rtGrp"><div class="rtHead"><button type="button" class="rtFold" data-fold="' + gr.raw + '">' + resSvg(gr.raw, 22) + '<b>' + g[0] + '<small>' + n + ' Vorkommen · ' + gr.built + ' mit ' + dk[0] + (gr.built ? ' · Ø Stufe ' + (lvs / gr.built).toFixed(1) : '') + ' ' + (open ? '▴' : '▾') + '</small></b><em>' + (gr.now ? perSec(gr.now) : '–') + '</em></button>' +
        (su.all ? '<button class="rtBtn' + (su.n ? '' : ' poor') + '" type="button" data-digall="' + gr.raw + '">Alle +1 · ' + su.n + '/' + su.all + '<small>' + fmt(su.cost) + '</small></button>' : '<span class="rtBtn done">Alle voll</span>') + '</div>';
      if (open) for (const r of gr.rows) {
        const state = !r.lv ? '<small>ohne ' + dk[0] + '</small>' : !r.ready ? '<small>' + dk[0] + ' im Bau</small>' : '<small class="good">' + dk[0] + ' Stufe ' + r.lv + ' von ' + R.DIG_CAP + '</small>';
        s += '<div class="rtRow"><button class="rtWhere" type="button" data-go="' + r.i + '">' + esc(cs[r.d.c].name) + (r.v ? ' <i>' + perSec(r.v) + '</i>' : '') + state + '</button>';
        if (r.lv >= R.DIG_CAP) s += '<span class="rtBtn done">Höchste Stufe</span>';
        else if (r.lv && !r.ready) s += '<span class="rtBtn done">wird gebaut</span>';
        else {
          const c = game.digCheck(h, r.i), more = r.lv ? Math.floor(r.d.gold / 2) : r.d.gold;
          s += '<button class="rtBtn' + (h.gold < c.cost ? ' poor' : '') + '" type="button" data-dig="' + r.i + '">' + (r.lv ? 'Stufe ' + (r.lv + 1) : dk[0] + ' bauen') + ' · ' + perSec(more) + '<small>' + fmt(c.cost) + '</small></button>';
        }
        s += '</div>';
      }
      s += '</div>';
    }
    // factory goods: one line per country with an own factory
    const facs = [];
    if (h.fac) for (let c = 1; c < cs.length; c++) if (h.fac[c] > 0) facs.push([game.wareOf(c, h.fac[c]), c]);
    facs.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
    s += '<div class="rtSec">Herstellen <small>pro Land zählen ' + R.FACTORY_CAP + ' Fabrikstufen</small></div>';
    {
      let fc = 0, fn = 0, fall = 0;
      const one = game.cost(h, UT.FACTORY);
      for (const f of facs) { const u = facIn(h, f[1]); if (u && h.fac[f[1]] < R.FACTORY_CAP) { fall++; if (fc + one <= h.gold || game.opts.infiniteGold) { fc += one; fn++; } } }
      if (fall > 1) s += '<button class="btn rtAll" type="button" data-facall="1"' + (fn ? '' : ' disabled') + '>Alle Fabriken eine Stufe höher · ' + fn + ' von ' + fall + ' · ' + fmt(fc) + '</button>';
    }
    if (!facs.length) s += '<p class="rtEmpty">Noch keine Fabrik. Jede Fabrik stellt die Ware des Landes her, in dem sie steht.</p>';
    for (const f of facs) {
      const c = f[1], k = cs[c], w = G.WARE[k.ware], lv = h.fac[c], u = facIn(h, c);
      s += '<div class="rtGrp"><div class="rtRow" style="padding-left:0"><button class="rtWhere" type="button" data-fgo="' + (u ? u.tile : -1) + '">' +
        '<span style="display:flex;align-items:center;gap:9px">' + resSvg('fabrik', 22) + '<span>' + w[0] + ' <i>' + perSec(f[0]) + '</i>' +
        '<small' + (lv ? ' class="good"' : '') + '>' + esc(k.name) + ' · Stufe ' + Math.min(lv, R.FACTORY_CAP) + ' von ' + R.FACTORY_CAP + '</small></span></span></button>';
      if (lv >= R.FACTORY_CAP || !u) s += '<span class="rtBtn done">' + (lv >= R.FACTORY_CAP ? 'Voll' : '') + '</span>';
      else {
        const cost = game.cost(h, UT.FACTORY);
        s += '<button class="rtBtn' + (h.gold < cost ? ' poor' : '') + '" type="button" data-fup="' + u.tile + '">Stufe ' + (Math.min(lv, R.FACTORY_CAP) + 1) + ' · ' + perSec(w[1]) + '<small>' + fmt(cost) + '</small></button>';
      }
      s += '</div></div>';
    }
    if (game.lang) s += '<button class="btn ghost" data-act="goldcard" type="button">Alle Einnahmen und Ausgaben</button>';
    s += '<button class="btn" data-act="resume" type="button">Weiterspielen</button>';
    return s;
  }
  function renderRes() {
    const card = $('modalCard'), html = resHtml();
    put(card, html);
  }
  // One line under the bar: what railways and sea trade have brought in the last minute, and how
  // many stations the own network ties together. Hidden as long as there is neither.
  // «Langes Spiel» (29.11.2026): where the gold comes from and where it goes, per minute. The fixed
  // parts are worked out, trade, trains and conquest measured over the last minute (incLog).
  function showGoldCard() {
    if (game.eco && G.Welt) { G.Welt.open('fin'); return; }
    const h = game.human, L = G.LANG, T = game.ticks;
    const a = incLog[0] || [T, h.trainTotal || 0, h.shipTotal || 0, h.lootTotal || 0], span = Math.max(50, T - a[0]), k = 600 / span;
    const base = Math.round(100 * L.gold * 600), cities = Math.round(h.cityLv * L.cityGold * 600), fabs = Math.round((h.cnt[UT.FACTORY] | 0) * L.fabGold * 600);
    const trade = Math.round(((h.shipTotal || 0) - a[2]) * k), trains = Math.round(((h.trainTotal || 0) - a[1]) * k), loot = Math.round(((h.lootTotal || 0) - (a[3] || 0)) * k);
    let ships = 0, unis = 0, research = 0, rent = 0;
    for (const u of h.units) {
      if (!u.active) continue;
      if (u.type === UT.WARSHIP && !u.docked) ships += G.SHIP_CLASS[u.cls || 0].upkeep * L.shipUpkeep * 600;
      if (u.uni) { unis += game.px(L.uniUpkeep) * 600; if (h.lab && h.lab.length && h.fund) research += game.px(L.fundCost[h.fund]) * 600; }
      if (u.base && u.built) rent += game.px(L.rent) * 600;
    }
    // version «Rohstoffe»: plants and wares, or what the market pays and takes (25.12.2026)
    const dug = game.res ? (h.resRaw | 0) * 600 : 0, made = game.res ? (h.resWare | 0) * 600 : 0, sold = game.markt ? (h.mkGain | 0) * 600 : 0, bought = game.markt ? (h.mkBuy | 0) * 60 : 0;
    const inc = base + cities + fabs + trade + trains + loot + dug + made + sold, fix = Math.round(repRate(h) * 60), out = Math.round(ships + unis + research + rent + bought + fix);
    const row = function (icon, name, v, hint) { return '<div class="grow' + (v < 0 ? ' minus' : '') + '"><span>' + svg(icon, 16) + name + '</span><b>' + (v < 0 ? '−' : '+') + fmt(Math.abs(v)) + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</div>'; };
    let s = '<div id="goldCard"><h2>Gold pro Minute</h2><p class="big">' + (inc - out >= 0 ? '+' : '−') + fmt(Math.abs(inc - out)) + ' <small>pro Minute</small></p>';
    s += '<h3>Einnahmen</h3>' + row('gold', 'Grundeinkommen', base, 'für alle gleich') +
      row('city', 'Städte (' + h.cityLv + ' Stufen)', cities, 'jede Stadtstufe +' + num(L.cityGold * 600) + ' pro Minute') +
      row('factory', 'Fabriken (' + (h.cnt[UT.FACTORY] | 0) + ' Stufen)', fabs, 'jede Fabrikstufe +' + fmt(L.fabGold * 600) + ' pro Minute, auch ohne Schienen') +
      (game.res ? row('gold', 'Rohstoffe', dug, 'aus deinen fertigen Anlagen') + row('factory', 'Fabrikwaren', made, 'pro Land zählen ' + G.RES.FACTORY_CAP + ' Fabrikstufen') : '') +
      (game.markt ? row('gold', 'Weltmarkt', sold, 'Verkauf deiner Güter zum heutigen Preis') : '') +
      row('port', 'Seehandel', trade, trade ? 'Handelsschiffe zwischen deinen Häfen und denen anderer' : 'noch nichts: ein Hafen an der Küste schickt Handelsschiffe') +
      row('factory', 'Züge', trains, trains ? 'Fabrik mit Schienen zu deinen Städten und Häfen' : 'noch nichts: eine Fabrik verbindet Städte und Häfen mit Schienen') +
      row('sword', 'Eroberung', loot, 'Beute, wenn du ein Land ganz einnimmst (letzte Minute)');
    s += '<h3>Ausgaben</h3>' + row('warship', 'Kriegsschiffe auf See', -Math.round(ships), 'im Hafen kosten sie nichts') +
      row('flask', 'Unis', -unis, '') + (research ? row('flask', 'Forschungsgeld', -research, 'im Forschungsfenster einstellbar') : '') + (rent ? row('port', 'Pacht für Stützpunkte', -rent, '') : '') + (fix ? row('city', 'Reparatur beschädigter Gebäude', -fix, 'nach einem Treffer, bis die Stadt wieder ganz ist') : '') + (bought ? row('factory', 'Zutaten vom Weltmarkt', -bought, 'für deine Fabriken') : '');
    s += '<p class="hint">Seehandel, Züge und Eroberung gemessen über die letzte Minute.</p><button class="btn ghost" data-act="close" type="button">Schliessen</button></div>';
    openModal(s, 'gold');
  }
  function showIncome() {
    const h = game.human, T = game.ticks, el = $('incLine');
    if (!el) return;
    incLog.push([T, h.trainTotal || 0, h.shipTotal || 0, h.lootTotal || 0]);
    while (incLog.length > 1 && T - incLog[1][0] >= 600) incLog.shift();
    const a = incLog[0], span = Math.max(50, T - a[0]), k = 600 / span;
    const tr = ((h.trainTotal || 0) - a[1]) * k, sh = ((h.shipTotal || 0) - a[2]) * k;
    let st = 0;
    if (game.railAdj) for (const u of h.units) if (u.built && G.railStop(game, u) && game.railAdj.has(u.id)) st++;
    let s = '';
    if (st || tr > 0) s += '<span>' + svg('factory', 13) + (st ? st + ' Stationen · ' : '') + '+' + fmt(Math.round(tr)) + '/min</span>';
    if (sh > 0) s += '<span>' + svg('port', 13) + '+' + fmt(Math.round(sh)) + '/min</span>';
    put(el, s); el.hidden = !s;
  }
  // ---------- version «Pfeile» ----------
  // Arrows are planned with the right button (on a touch screen: a tap with Keil or Abschnitt),
  // drawn pale and numbered, and launched together with «Angreifen» or Enter. The share on the
  // slider is split evenly among them. A click on a planned arrow takes it away again.
  function addPlan(tile, w, s, info) {
    const h = game.human;
    if (game.thrustCount(h) + plans.length >= G.THRUST.max) { toast('Höchstens ' + G.THRUST.max + ' Pfeile gleichzeitig'); snd('deny'); return; }
    plans.push({ tile: tile, w: w, s: s, piece: info && info.piece ? info.piece : null, e: info && info.e, path: info && info.path, width: info ? info.width : game.thrustWidth(w), tid: info ? info.tid : game.owner[tile], troops: 0, band: info && info.band ? info.band : null });
    syncPlans(); snd('tap');
  }
  function planTap(tile) {
    const h = game.human, a = game.actionsAt(h, tile);
    if (!a.canAttack && a.boat) { strikeAt(tile, { sea: 1, say: 'Boot läuft aus' }); return; }   // an island of theirs: by boat
    if (!a.canAttack) { toast(a.why || 'Hier nicht möglich'); snd('deny'); return; }
    if (cfg.thrust === 3) {
      const dir = game.dirFrom(h, tile);
      if (!dir) { toast('Zu weit von deiner Grenze'); snd('deny'); return; }
      addPlan(tile, 3, -1, { band: dir, tid: a.tid, width: 0 });
      return;
    }
    const width = game.thrustWidth(cfg.thrust), r = game.thrustRoute(h, a.tid, tile, width, -1);
    if (!r) { toast('Kein Weg dorthin'); snd('deny'); return; }
    addPlan(tile, cfg.thrust, -1, { path: r.path, width: width, tid: a.tid });
  }
  let prepSent = '';
  // 25.12.2026 (Lenno: «the wedge just stays there though I have lost the land it hangs on»): a planned arrow whose own
  // land is gone gets its way anew from beside it, or goes; one whose goal is no longer that realm's goes too.
  // Looked at with the readouts (hudTick), and the way is searched for only when its start is lost
  let plansAt = 0;
  function prunePlans() {
    const now = performance.now(), h = game.human, W = game.W, own = game.owner;
    if (now - plansAt < 500 || game.phase !== 'play') return;
    plansAt = now;
    for (let i = plans.length - 1; i >= 0; i--) {
      const q = plans[i];
      if (q.piece) {   // the border has moved: the piece anew from the same two ends, or it goes
        if (now - (q.at || (q.at = now)) < 3000) continue;
        q.at = now; const g = h.alive ? game.pieceOf(h, q.tid, q.s, q.e) : null;
        if (g) { q.piece = g; if (!g.lane.has(q.tile)) q.tile = g.goal; } else { plans.splice(i, 1); toast('Angriff entfernt, dort ist keine Grenze mehr'); }
        continue;
      }
      if (q.band || !q.path || !q.path.length) continue;
      const holds = function (p) { const t = p[0], x = t % W; return own[t] === h.id || (x > 0 && own[t - 1] === h.id) || (x < W - 1 && own[t + 1] === h.id) || own[t - W] === h.id || own[t + W] === h.id; };
      let ok = h.alive && own[q.tile] === q.tid;
      if (ok && !holds(q.path)) {
        const r = game.thrustRoute(h, q.tid, q.tile, q.width, q.s === undefined ? -1 : q.s), a = q.path[0], b = r ? r.path[0] : 0;
        ok = !!r && Math.hypot(a % W - b % W, ((a / W) | 0) - ((b / W) | 0)) <= q.width + 4;
        if (ok) { q.path = r.path; view.plans = plans; }
      }
      if (!ok) { plans.splice(i, 1); toast('Pfeil entfernt, der Weg dorthin ist weg'); }
    }
  }
  function syncPlans() {
    if (view) { view.plans = plans; view.marches = marches; }
    if (G.Schlag && game && game.eco) G.Schlag.show();
    const b = $('bGo');
    if (!b) return;
    const h = game && game.human, n = plans.length + marches.length;
    if (game && game.lang && h) {
      // «Langes Spiel»: the simulation knows the planned goals, they ripen (command prep)
      const goals = plans.map(function (q) { return q.tile; }), key = goals.join(',');
      if (key !== prepSent && h.alive && game.phase === 'play') { prepSent = key; act({ k: 'prep', t: goals }); }
      for (const q of plans) q.troops = h.troops * ratio / Math.max(1, n); for (const q of marches) q.troops = h.troops * ratio / n;
      const m = salvoList.length;
      b.hidden = !n && !m;
      if (n || m) {
        let ripe = 0;
        for (const q of plans) ripe += game.prepOf(h, q.tile) / plans.length;
        for (const q of plans) if (q.piece && (q.gAt || 0) < performance.now() - 1000) { q.gAt = performance.now(); const f = game.players[q.tid], est = f && f.alive ? game.frontGuess(h, f, q.troops, q.piece.lane, q.piece.goal) : null; if (est) { q.text = guessText(est); q.col = GUESS[guessCol(est)]; } }
        const ready = plans.length ? ' · ' + (ripe >= 1 ? 'bereit' : Math.round(ripe * 100) + ' % vorbereitet') : '';
        const s = game.eco && !m ? 'Angreifen · ' + (n > 1 ? n + ' Angriffe · ' : '') + fmtT(h.troops * ratio) + ready : 'Los · ' + (n ? n + (game.eco ? n === 1 ? ' Angriff' : ' Angriffe' : n === 1 ? ' Pfeil' : ' Pfeile') + ' · ' + fmtT(h.troops * ratio) : '') + (n && m ? ' · ' : '') + (m ? m + (m === 1 ? ' Schlag' : ' Schläge') : '') + ready;
        if (b.textContent !== s) b.textContent = s;
      }
      return;
    }
    for (const q of plans) q.troops = h ? h.troops * ratio / Math.max(1, n) : 0;
    b.hidden = !n;
    if (n) b.textContent = 'Angreifen · ' + n + (n === 1 ? ' Pfeil · ' : ' Pfeile · ') + fmtT(h.troops * ratio);
  }
  function launchPlans() {
    const n = plans.length;
    if (game && game.eco && G.Schlag) { if (game.phase === 'play' && game.human.alive && (n || marches.length || salvoList.length)) act(G.Schlag.order()); return; }   // «Rework»: the plan in two steps
    if (game && game.lang && game.phase === 'play' && game.human.alive) {
      // everything planned together: the strikes land at once, then the arrows set out (command off)
      if (!n) { if (salvoList.length) fireSalvo(); return; }
      const m = salvoList.length;
      act({ k: 'off', r: ratio, list: plans.map(function (q) { return { t: q.tile, w: q.w, s: q.s, e: q.e }; }), salvo: m ? salvoList.map(function (e) { return { u: e.u, c: e.c, t: e.t, s: e.s }; }) : undefined, say: m ? 'Los! Zuerst die Raketen, die Pfeile folgen beim Einschlag' : n === 1 ? 'Angriff!' : n + (game.eco ? ' Angriffe laufen' : ' Pfeile greifen an') });
      return;
    }
    if (!n || !game || game.phase !== 'play' || !game.human.alive) return;
    const list = plans.slice();
    plans.length = 0;
    // each order takes its share of what is left: r_i = (ratio/n) / (1 - ratio*i/n), so all get the same
    for (let i = 0; i < n; i++) {
      const q = list[i], r = within(ratio / n / (1 - ratio * i / n), 0.01, 1);
      act({ k: 'strike', t: q.tile, r: r, w: q.w, s: q.s });
    }
    syncPlans();
    toast(n === 1 ? 'Angriff!' : n + ' Pfeile greifen an');
  }
  function strikeAt(tile, extra) {
    const c = { k: 'strike', t: tile, r: ratio };
    if (extra) for (const k in extra) c[k] = extra[k];
    if (c.sea) delete c.w;
    lastTile = tile;
    if (!c.sea && !c.say && c.w && planInfo && !planInfo.why) { const s = commitText(tile); if (s.indexOf('unterwegs') >= 0) c.say = s; }
    act(c);
  }
  // 16.12.2026 (plan 1): no densifying by hand in the pixel version (panel, keys N and V, double tap); the Netz rule of
  // the simulation stays as it is
  function handOk() { return !PIX; }
  function netOk() { return !!game && game.phase === 'play' && game.human.alive && !!game.human.post && !!game.netz && handOk(); }
  // q: a quick brush from the buttons (no panel, the control panel stays); without it the full mode
  function setNet(on, q) {
    on = !!on && netOk();
    const wasQuick = !!quick && quick.src === 'btn';
    if (on && q) { quick = q; setBrush(q.less); }
    else if (!on || wasQuick) { if (quick && quick.src === 'btn') quick = null; }
    syncBrushBtns();
    if (on === netOn && (!on || !q === !wasQuick)) return;
    if (on !== netOn) { netOn = on; view.net.on = on; view.net.dirty = true; view.net.brush = null; endStroke(false); }
    $('bNet').setAttribute('aria-pressed', on && !q ? 'true' : 'false');
    $('netBar').hidden = !on || !!q;
    if (q) { if (game && game.phase === 'play' && !aim) $('ctrl').hidden = false; stopAim(); setGhost(null); closeRadial(); return; }
    $('netHint').textContent = window.matchMedia && window.matchMedia('(pointer: coarse)').matches
      ? 'Mit einem Finger über dein Land ziehen. Zwei Finger verschieben die Karte.'
      : 'Mit gedrückter Maustaste über dein Land ziehen. Umschalt + ziehen verschiebt die Karte.';
    if (on) { stopAim(); setGhost(null); closeRadial(); $('ctrl').hidden = true; }
    else if (game && game.phase === 'play' && !aim) $('ctrl').hidden = false;
  }
  function setBrush(less) {
    netLess = less;
    $('netMore').classList.toggle('on', !less); $('netLess').classList.toggle('on', less);
  }
  // «?» top right: every shortcut except the build and weapon keys (those stand on the bar below),
  // and while it is open each button with a key shows it
  function keysHtml() {
    const K = function (s) { return s.split(' ').map(function (k) { const d = k.toLowerCase(); return '<kbd>' + (KEY_DEFS.indexOf(d) >= 0 ? esc(keyName(keyOf(d))) : k) + '</kbd>'; }).join(''); };
    const row = function (keys, what) { return '<div class="kr"><span>' + keys + '</span><span>' + what + '</span></div>'; };
    const net = game && game.netz && handOk(), pf = game && game.pfeile;
    let h = (game && game.markt && G.Markt ? G.Markt.helpHtml() : '') + '<h4>Angreifen</h4>' +
      row('Klick', 'Angreifen (ganze Front)') + row(K('G'), 'Angreifen unter der Maus') + row(K('B'), 'Boot losschicken') +
      (game && game.eco ? row('Rechts ziehen', 'ins Land: Keil') + row('Rechts ziehen', 'der Grenze entlang: Stück Front') + row(K('Esc'), 'Geplantes verwerfen') : row('Rechts ziehen', 'Stoss vom Start zum Ziel') + row(K('F'), 'Keil oder Abschnitt')) +
      row(K('T') + ' ' + K('Y'), 'Truppenanteil −/+ 10 %') + row(K('Shift') + ' Rad', 'Truppenanteil') +
      (pf ? row(K('Enter'), 'Geplante Pfeile losschicken') + row(K('⌫'), 'Letzten Pfeil entfernen') : '');
    if (net) h += '<h4>Aufstellung</h4>' + row(K('V') + ' halten', 'Verdichten, wo die Maus ist') + row(K('Shift') + K('V'), 'halten: ausdünnen') +
      row('+ / −', 'Rechts am Rand: einmal ziehen, lange drücken bleibt an') + row('2× tippen', 'und halten: verdichten') + row(K('N'), 'Aufstellung mit allem');
    h += '<h4>Bauen</h4>' + row(K('U'), 'Gebäude unter der Maus ausbauen') + row(K('Shift') + K('1') + '–' + K('6'), 'Nächstes dieser Art ausbauen') + (game && game.eco ? row('Klick', 'auf ein eigenes Gebäude: ausbauen') + row('Rechtsklick', 'Land, Schiff oder Gebäude: was damit geht') : row(K('Strg') + ' Klick', 'Baumenü')) +
      (game && game.lang ? row(K('R'), 'Nächste Gruppe: Gebäude, Raketen, Schiffe, Flugzeuge') + row(K('Shift') + K('R'), 'Gruppe zurück') + row(K('1') + '–' + K('0'), 'In der Gruppe wählen') +
        row(K('Shift') + ' Klick', 'Schlag planen') + row(K('Enter'), '«Los»: Pfeile und Schläge zusammen') + (PIX ? (game.eco ? row('Leertaste', 'halten: Planansicht mit Gelände, Raster, Namen und Gebäuden') : row(K('M'), 'Planansicht mit Höhenlinien')) + (game.eco ? row(K('V'), 'Gräben ziehen') : '') : '') : '') +
      '<h4>Mitspieler</h4>' + row(K('K'), 'Allianz anfragen') + row(K('L'), 'Allianz brechen') + row(K('I'), 'Spieler-Info') +
      '<h4>Karte und Spiel</h4>' + row(K('Q') + K('E'), 'Zoom −/+') + row(K('W') + K('A') + K('S') + K('D'), 'Karte schieben') + row(K('C'), 'Zum eigenen Gebiet') +
      (PIX ? row(K('Shift') + K('B'), 'Handelswege ein/aus') : '') +
      (game && game.res ? row(K(game.lang ? 'Z' : 'R'), 'Vorkommen ein/aus') : '') + (game && game.markt ? row(K(game.lang ? 'Z' : 'R'), 'Anlagen ein/aus') + row('Tipp oben', 'Preiskurve eines Guts') : '') +
      row(K('P'), game && game.eco ? 'Pause' : 'Pause (auch Leertaste)') + row(K(',') + K('.'), 'Tempo −/+') + row(K('O'), 'Ton an/aus') + row(K('Esc'), 'Schliessen') + row(K('?'), 'Diese Liste');
    return h;
  }
  function showKeys(on) {
    on = on === undefined ? $('keysPanel').hidden : !!on;
    if (on) $('keysPanel').innerHTML = keysHtml();
    $('keysPanel').hidden = !on;
    $('bKeys').setAttribute('aria-pressed', on ? 'true' : 'false');
    document.body.classList.toggle('showKeys', on);
  }
  function syncBrushBtns() {
    const b = quick && quick.src === 'btn' ? quick : null;
    $('brMore').setAttribute('aria-pressed', b && !b.less ? 'true' : 'false');
    $('brLess').setAttribute('aria-pressed', b && b.less ? 'true' : 'false');
    $('brMore').classList.toggle('sticky', !!b && !b.less && b.sticky);
    $('brLess').classList.toggle('sticky', !!b && b.less && b.sticky);
  }
  // a tap on + or -: arms one stroke (the same button again puts it away); held long: stays on
  function brushBtn(less, long) {
    if (!netOk()) return;
    if (!long && quick && quick.src === 'btn' && quick.less === less) { setNet(false); return; }
    setNet(true, { src: 'btn', less: less, sticky: !!long });
    toast(long ? (less ? 'Ausdünnen bleibt an' : 'Verdichten bleibt an') + ', nochmals tippen zum Beenden' : (less ? 'Ausdünnen' : 'Verdichten') + ': einmal über dein Land ziehen');
  }
  // the key V (Shift: thin out): while it is held, the brush paints wherever the mouse goes
  function keyBrush(on, less) {
    if (on) {
      if (stroke || netOn || !netOk() || aim) return;
      quick = { src: 'key', less: less };
      view.net.on = true; view.net.dirty = true; setGhost(null); closeRadial();
      stroke = { t0: performance.now(), started: true, touch: false, r: 38, sx: -1e9, sy: -1e9, orig: new Map(), less: less, key: true };
      netTimer = setInterval(flushNet, 200);
      if (hoverX >= 0) { stamp(hoverX, hoverY); view.net.brush = { x: hoverX, y: hoverY, r: 38, less: less }; }
    } else if (quick && quick.src === 'key') {
      quick = null;
      endStroke(true);
      view.net.on = netOn; view.net.dirty = true;
    }
  }
  function flushNet() {
    if (!netQueue.size || !game) return;
    let ids = [], vals = [];
    for (const e of netQueue) {
      ids.push(e[0]); vals.push(Math.round(e[1] * 1000) / 1000);
      if (ids.length >= 400) { act({ k: 'mesh', c: ids, v: vals }); ids = []; vals = []; }
    }
    if (ids.length) act({ k: 'mesh', c: ids, v: vals });
    netQueue.clear();
  }
  // One dab of the brush at a point of the screen: the cells under it are weighed up (or down),
  // strongest in the middle. The brush has a fixed size on the screen, so zoomed out it is coarse.
  function stamp(sx, sy) {
    const h = game.human, post = h.post, CS = G.POST.cell, c = view.cam, now = performance.now();
    const wx = (sx - view.cw / 2) / c.z + c.x, wy = (sy - view.ch / 2) / c.z + c.y, R = stroke.r / c.z;
    const cx0 = Math.max(0, Math.floor((wx - R) / CS)), cx1 = Math.min(game.CW - 1, Math.floor((wx + R) / CS));
    const cy0 = Math.max(0, Math.floor((wy - R) / CS)), cy1 = Math.min(game.CH - 1, Math.floor((wy + R) / CS));
    const reach = R + CS * 0.5;
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const id = cy * game.CW + cx, cell = post.cells.get(id);
        if (!cell) continue;
        const dx = (cx + 0.5) * CS - wx, dy = (cy + 0.5) * CS - wy, d = Math.sqrt(dx * dx + dy * dy);
        const inside = wx >= cx * CS && wx < cx * CS + CS && wy >= cy * CS && wy < cy * CS + CS;
        let f = 1 - d / reach;
        if (inside && f < 0.6) f = 0.6;
        if (f <= 0) continue;
        const e = view.net.edit.get(id), cur = e ? e.m : cell.m;
        if (!stroke.orig.has(id)) stroke.orig.set(id, cur);
        const k = 1 + 0.2 * f, m = within(stroke.less ? cur / k : cur * k, G.POST.mMin, G.POST.mMax);
        view.net.edit.set(id, { m: m, at: now });
        netQueue.set(id, m);
      }
    }
    view.net.dirty = true;
    stroke.sx = sx; stroke.sy = sy;
  }
  function endStroke(keep) {
    if (!stroke) return;
    if (!keep && stroke.started) {
      // a second finger came down: this was a pinch, not a stroke. Put everything back.
      const now = performance.now();
      for (const e of stroke.orig) { view.net.edit.set(e[0], { m: e[1], at: now }); netQueue.set(e[0], e[1]); }
      view.net.dirty = true;
    }
    const done = keep && stroke.started, tapped = stroke.tap;
    stroke = null; view.net.brush = null;
    clearInterval(netTimer); netTimer = 0;
    flushNet();
    // a quick brush ends with the stroke: lifting the finger is «Fertig»
    if (tapped) { view.net.on = netOn; view.net.dirty = true; if (quick && quick.src === 'tap') quick = null; }
    else if (done && quick && quick.src === 'btn' && !quick.sticky) setNet(false);
  }

  // Warships by hand: a click on one of your own picks it (a white ring); then a click on water
  // sends that ship there, a click on one of your own ports calls it home, where it is laid up
  // (and costs no upkeep) until it is sent out again. Anything else lets go of it.
  function shipNear(sx, sy) {
    const h = game.human, z = view.cam.z;
    let best = null, bd = Math.max(14, z * 3) * Math.max(14, z * 3);
    for (const u of h.units) {
      if (u.type !== UT.WARSHIP || !u.active || u.vx === undefined) continue;
      const p = view.screenOf(u.tile), x = (u.vx + 0.5 - (u.tile % game.W) - 0.5) * z + p.x, y = (u.vy + 0.5 - ((u.tile / game.W) | 0) - 0.5) * z + p.y;
      const d = (x - sx) * (x - sx) + (y - sy) * (y - sy);
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }
  // A group of warships (16.12.2026): a right drag that begins on water draws a frame; every own
  // warship inside it is picked (view.shipPick). Then a right click, or a left click, on water sends
  // all of them there, side by side; on an own port they go home. Where they go shows as a dashed
  // line from each ship, fading away with time (View.drawShipOrders); in «Langes Spiel» the ships lift
  // the fog where they sail, and it closes behind them after a while (View.fogScan).
  // Only the page: the game gets the same 'ship' and 'dock' orders as for one ship.
  function shipPickClear() { if (view.shipPick && view.shipPick.size) view.shipPick = new Set(); view.shipAim = null; }
  function shipPickIn(x0, y0, x1, y1) {
    const h = game.human, z = view.cam.z, c = view.cam, ox = view.cw / 2 - c.x * z, oy = view.ch / 2 - c.y * z;
    const ax = Math.min(x0, x1) - 6, bx = Math.max(x0, x1) + 6, ay = Math.min(y0, y1) - 6, by = Math.max(y0, y1) + 6;
    const set = new Set();
    for (const u of h.units) {
      if (u.type !== UT.WARSHIP || !u.active) continue;
      const vx = u.vx !== undefined ? u.vx : u.x, vy = u.vy !== undefined ? u.vy : u.y;
      const x = (vx + 0.5) * z + ox, y = (vy + 0.5) * z + oy;
      if (x >= ax && x <= bx && y >= ay && y <= by) set.add(u.id);
    }
    return set;
  }
  const FORM = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2], [4, 0], [-4, 0], [0, 4], [0, -4], [4, 2], [-4, -2], [2, 4], [-2, -4], [4, -2], [-4, 2], [-2, 4], [2, -4]];
  function shipGroupSend(tile) {
    const h = game.human, map = game.map, W = game.W, H = game.H;
    const list = h.units.filter(function (u) { return u.type === UT.WARSHIP && u.active && view.shipPick.has(u.id); });
    if (!list.length) { shipPickClear(); return false; }
    const port = game.structNear(tile, 3);
    if (port && port.type === UT.PORT && port.owner === h && port.built) {
      for (const u of list) act({ k: 'dock', s: u.id, t: port.tile });
      toast(list.length === 1 ? 'Schiff läuft in den Hafen ein' : list.length + ' Schiffe laufen in den Hafen ein');
      shipPickClear(); snd('ship');
      return true;
    }
    if (map.land[tile]) { toast('Wähle Wasser als Ziel'); snd('deny'); return true; }
    const now = performance.now(), cx = tile % W, cy = (tile / W) | 0;
    let sent = 0, k = 0;
    view.shipOrders = (view.shipOrders || []).filter(function (o) { return !view.shipPick.has(o.id); });
    for (const u of list) {
      if (u.fol && view.shipPick.has(u.fol)) { sent++; continue; }   // it follows one of them anyway
      if (map.wcomp[u.tile] !== map.wcomp[tile]) continue;   // another sea: it cannot get there
      // side by side around the goal, each on its own water of the same sea
      let t = tile;
      for (; k < FORM.length; k++) {
        const x = cx + FORM[k][0], y = cy + FORM[k][1], c = y * W + x;
        if (x >= 0 && y >= 0 && x < W && y < H && !map.land[c] && map.wcomp[c] === map.wcomp[tile]) { t = c; k++; break; }
      }
      act({ k: 'ship', s: u.id, t: t });
      view.shipOrders.push({ id: u.id, t: t, at: now });
      sent++;
    }
    if (!sent) { toast('Kein gewähltes Schiff kann dorthin'); snd('deny'); return true; }
    view.shipAim = null;   // until the mouse moves again, only the order's lines
    toast(sent === 1 ? 'Schiff nimmt Kurs' : sent + ' Schiffe nehmen Kurs');
    return true;
  }
  // «Langes Spiel» (26.12.2026): ships picked, then another own ship clicked: they go with it
  function shipFollow(ids, L) {
    const n = ids.filter(function (id) { return id !== L.id; }), name = nameShip(L);
    if (!n.length) return false;
    act({ k: 'folge', l: n, s: L.id, say: (n.length === 1 ? 'Schiff folgt' : n.length + ' Schiffe folgen') + ' jetzt: ' + name + ' (Wasser anklicken löst es wieder)' });
    shipPickClear(); view.shipSel = -1; view.shipFol = { id: L.id, at: performance.now() }; snd('ship');
    return true;
  }
  // «Rework»: picked ships and a foreign building: they fire at it (src/04f_waffen.js, fireAt)
  function fireTap(ids, tile) {
    const t = game.eco ? foeAt(tile) : null; if (!t || game.friendly(t.owner, game.human)) return false;
    act({ k: 'fire', l: ids, t: t.tile, say: 'Raketen auf ' + goalName(t) });
    return true;
  }
  function shipTap(sx, sy, tile) {
    const h = game.human, hit = shipNear(sx, sy);
    if (game.rework && hit) {
      if (view.shipPick && view.shipPick.size && shipFollow(Array.from(view.shipPick), hit)) return true;
      if (view.shipSel >= 0 && view.shipSel !== hit.id && h.units.some(function (v) { return v.id === view.shipSel && v.active; }) && shipFollow([view.shipSel], hit)) return true;
    }
    if (view.shipPick && view.shipPick.size) {
      if (hit && !view.shipPick.has(hit.id)) shipPickClear();   // another ship alone: as before
      else if (hit) { view.shipPick.delete(hit.id); snd('tap'); return true; }   // one out of the group
      else if (fireTap(Array.from(view.shipPick), tile)) return true;
      else if (!game.map.land[tile] || (game.structNear(tile, 3) || {}).type === UT.PORT) return shipGroupSend(tile);
      else { shipPickClear(); return false; }
    }
    if (hit) {
      view.shipSel = view.shipSel === hit.id ? -1 : hit.id;
      if (game.eco && G.Welt) G.Welt.ship(game, view);
      if (view.shipSel >= 0 && !game.eco) toast(nameShip(hit) + ' ausgewählt: Wasser anklicken schickt es hin, ' + (game.eco && game.fitHas(hit, 'land') ? 'ein feindliches Gebäude: es schiesst darauf, ' : '') + (game.rework ? 'ein anderes Schiff: es folgt ihm, ' : '') + 'dein Hafen ruft es zurück');
      snd('tap');
      return true;
    }
    if (!(view.shipSel >= 0)) return false;
    const id = view.shipSel, u = h.units.find(function (v) { return v.id === id && v.active; });
    if (u && fireTap([id], tile)) return true;
    view.shipSel = -1;
    if (!u) return false;
    const port = game.structNear(tile, 3);
    if (port && port.type === UT.PORT && port.owner === h && port.built) { act({ k: 'dock', s: id, t: port.tile, say: nameShip(u) + ' läuft in den Hafen ein' }); return true; }
    if (!game.map.land[tile]) { act({ k: 'ship', s: id, t: tile, say: nameShip(u) + ' nimmt Kurs' }); return true; }
    return false;
  }
  function tap(sx, sy, menu, mouse) {
    if (!game) return;
    const way = G.Kampf && !menu && !aim && !ghost ? G.Kampf.hit(sx, sy) : null;   // «Rework»: the pointer to an attack outside the picture (src/06x_kampf.js)
    if (way) { view.flyTo(way[0], way[1], Math.max(view.cam.z, 4)); snd('tap'); return; }
    const tile = view.tileAt(sx, sy);
    if (tile < 0) return;
    const h = game.human;
    view.reachKind = -1;
    if (ghost && game.eco && ghost.type === UT.FIGHTER && game.phase === 'play' && h.alive) { const pl = hovShip(tile, 22); if (pl && foeAir(pl)) { sendJet(pl); return; } }   // a jet in hand, a foreign plane clicked
    if (ghost && game.phase === 'play' && h.alive) { placeGhost(tile); return; }
    const dep = game.res && !aim && !menu && game.phase === 'play' && h.alive ? view.depAt(sx, sy, mouse ? 3 : 11) : -1;
    closeDigCard();
    if (dep >= 0 && game.owner[game.map.deposits[dep].t] === h.id) {
      const e = game.map.deposits[dep], u = game.structNear(tile, 3);   // a building of one's own closer to the finger comes first
      const du = u && u.owner === h ? Math.hypot(u.x - tile % game.W, u.y - (tile / game.W | 0)) : 1e9;
      if (du >= Math.hypot(e.x - tile % game.W, e.y - (tile / game.W | 0))) { closeThrustCard(); openDigCard(dep); snd('tap'); return; }
    }
    if (game.res && !aim) setLand(tile);   // version «Rohstoffe»: every click shows the card of the country
    if (game.markt && !aim && G.Markt) G.Markt.pick(game, tile);   // mode «Markt»: the card with its plants
    if (game.phase === 'spawn') {
      if (!game.canSpawnAt(tile) && game.owner[tile] !== h.id) { toast(game.map.land[tile] ? 'Hier ist schon jemand' : 'Wähle Land, kein Wasser'); return; }
      act({ k: 'spawn', t: tile });
      return;
    }
    if (aim) { aim.tile = tile; refreshAim(); snd('tap'); return; }
    if (game.eco && !menu && game.phase === 'play' && h.alive && !(view.shipPick && view.shipPick.size) && !(view.shipSel >= 0) && G.Enge.hit(game, tile)) { openRadial(tile, sx, sy); return; }   // a strait
    if (PIX && game.phase === 'play' && !menu) {
      const had = pinU;
      if (planeTap(tile)) return;
      if (had) { pinU = null; shipCard(); }   // a click elsewhere lets go of the pinned card
    }
    if (game.phase === 'play' && h.alive && !menu && shipTap(sx, sy, tile)) return;
    // the planes of an airfield are open: a click beside puts them away, it does not attack
    if (game.eco && !menu && G.Einsatz && G.Einsatz.field) { G.Einsatz.close(); if (!ownHere(tile)) return; }
    const pa = game.pfeile && !menu ? view.planAt(sx, sy) : null;
    if (pa !== null) { plans.splice(pa, 1); syncPlans(); toast(game.eco ? 'Angriff verworfen' : 'Pfeil entfernt'); snd('tap'); return; }
    const arrow = view.arrowAt(sx, sy);
    if (arrow !== null && !menu) { openThrustCard(arrow, sx, sy); snd('tap'); return; }
    closeThrustCard();
    // With a mouse a single left click attacks what is there, as in OpenFront: the whole front with
    // the share of the slider, a boat where there is no border; on an own building it opens its
    // card. The right button opens the circle menu, a right drag plans a wedge. Until 23.11.2026
    // a single click only looked around and a double click attacked.
    if (mouse) {
      if (menu || game.phase !== 'play' || !h.alive) return;
      { const u = ownHere(tile); if (u) { openOwn(u); return; } }
      if (game.owner[tile] === h.id) return;
      if (game.map.land[tile]) strikeAt(tile);
      return;
    }
    if (game.eco && !menu && h.alive && game.owner[tile] !== h.id) { const u = ownHere(tile); if (u) { snd('tap'); openOwn(u); return; } }
    const o = game.owner[tile], q = o ? game.players[o] : null;
    // an attack that is already running is fed with one tap, whoever it is against
    const running = !!q && h.out.some(function (at) { return at.active && at.tid === q.id; });
    if (!menu && game.pfeile && cfg.thrust && (!running || (game.eco && G.Schlag && G.Schlag.on)) && q && h.alive && o !== h.id && game.map.land[tile]) { planTap(tile); return; }
    if (!menu && (!q || q.type === PT.BOT || running) && h.alive && o !== h.id && game.map.land[tile]) {
      strikeAt(tile, cfg.thrust ? { w: cfg.thrust } : null);
      return;
    }
    snd('tap');
    // a tap on one of your own buildings goes straight to its upgrade card
    if (!menu && o === h.id && h.alive) {
      const u = ownAt(tile);
      if (u) { openOwn(u); return; }
    }
    openRadial(tile, sx, sy);
  }

  function bind() {
    const cv = $('cv'), ptr = new Map();
    if ($('hov')) $('hov').addEventListener('click', hovAct);
    let moved = false, downAt = 0, downX = 0, downY = 0, downType = '';
    const two = function () {
      const a = Array.from(ptr.values());
      return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.max(1, Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y)) };
    };
    // A pinch remembers the map point between the two fingers and the zoom it began with. Every
    // move puts that same point back between the fingers, instead of adding up small steps.
    let pinch = null;
    const startPinch = function () {
      const r = cv.getBoundingClientRect(), t = two(), c = view.cam;
      pinch = { d: t.d, z: c.z, wx: (t.x - r.left - view.cw / 2) / c.z + c.x, wy: (t.y - r.top - view.ch / 2) / c.z + c.y, sx: t.x - r.left, sy: t.y - r.top };
      view.zoomFree(true);   // (14.12.2026: on the pixel page the zoom follows the fingers freely, it snaps when they lift)
    };
    document.addEventListener('pointerdown', function () { G.Audio.resume(); }, true);
    document.addEventListener('keydown', function () { G.Audio.resume(); }, true);
    document.addEventListener('click', function (e) {
      const b = e.target.closest && e.target.closest('button');
      if (b && !b.disabled && !b.closest('#radial') && !b.closest('#sheetBody') && b.id !== 'aimGo') snd('ui');
    }, true);
    cv.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button === 2) {
        // the right button: a drag from own land into a foe's draws a thrust; a plain click opens the circle menu
        if (!game || game.phase !== 'play' || aim || ghost || netOn) return;
        const r = cv.getBoundingClientRect();
        rdrag = { x0: e.clientX - r.left, y0: e.clientY - r.top, x: e.clientX - r.left, y: e.clientY - r.top, tile: view.tileAt(e.clientX - r.left, e.clientY - r.top), started: false, menu: false };
        // begun on water (or off the map): a frame to pick own warships, not a thrust
        rdrag.box = rdrag.tile < 0 || !game.map.land[rdrag.tile];
        try { cv.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
        closeRadial(); closeThrustCard();
        return;
      }
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // a finger, «Rework»: with the switch on «Keil oder Stück Front» a stroke that begins at the own border draws the attack
      if (rdrag && rdrag.finger !== undefined) { rdrag = null; view.plan = null; planInfo = null; planKey = ''; }
      else if (e.pointerType !== 'mouse' && e.isPrimary && game && game.eco && cfg.thrust === 2 && game.phase === 'play' && game.human.alive && !aim && !ghost && !netOn) {
        const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = view.tileAt(x, y);
        if (t >= 0 && game.map.land[t] && game.strokeOf(game.human, t, t, within(32 / view.cam.z, 3, Math.max(4, G.ANGRIFF.snap * game.S)))) rdrag = { x0: x, y0: y, x: x, y: y, tile: t, started: false, menu: false, box: false, finger: e.pointerId };
      }
      closeRadial();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
      // the first finger of a new touch: a finger whose lift was never reported must not linger,
      // or the next single finger would count as a pinch against a point that is not there
      if (e.isPrimary && e.pointerType !== 'mouse') ptr.clear();
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptr.size === 2) startPinch(); else pinch = null;
      if (ptr.size === 1) { moved = false; downAt = performance.now(); downX = e.clientX; downY = e.clientY; downType = e.pointerType; }
      else moved = true;
      view.fly = null; view.zoomStop();   // a finger or the mouse on the map ends a glide of the zoom
      if (netOn) {
        // one finger draws on the net, two move the map. A touch only starts to draw after a
        // moment, so the first finger of a pinch leaves no mark.
        if (ptr.size === 1 && !e.shiftKey) {
          const touch = e.pointerType !== 'mouse';
          stroke = { t0: downAt, started: false, touch: touch, r: touch ? 46 : 38, sx: 0, sy: 0, orig: new Map(), less: netLess };
        } else endStroke(false);
      } else if (stroke && stroke.tap && ptr.size > 1) endStroke(false);
      else if (ptr.size === 1 && !stroke && netOk() && !aim && !ghost && performance.now() - lastTapAt < 350 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 32) {
        // a double tap held on own land: thicken there right away, lifting the finger ends it
        const r = cv.getBoundingClientRect(), t = view.tileAt(e.clientX - r.left, e.clientY - r.top);
        if (t >= 0 && game.owner[t] === game.human.id) {
          const touch = e.pointerType !== 'mouse';
          lastTapAt = -1e9; quick = { src: 'tap', less: false };
          view.net.on = true; view.net.dirty = true;
          stroke = { t0: downAt, started: false, touch: touch, r: touch ? 46 : 38, sx: 0, sy: 0, orig: new Map(), less: false, tap: true };
        }
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); hoverX = e.clientX - r.left; hoverY = e.clientY - r.top; if (PIX && view) view.pointAt(hoverX, hoverY); hovCX = e.clientX; hovCY = e.clientY; hoverUnit(); if (PIX) shipCard(); }
      if (rdrag && (rdrag.finger === undefined ? e.pointerType === 'mouse' : rdrag.finger === e.pointerId)) {
        if (rdrag.finger === undefined) { rdrag.x = hoverX; rdrag.y = hoverY; } else { const r = cv.getBoundingClientRect(); rdrag.x = e.clientX - r.left; rdrag.y = e.clientY - r.top; moved = moved || rdrag.started; }
        if (!rdrag.started && Math.hypot(rdrag.x - rdrag.x0, rdrag.y - rdrag.y0) > 10) rdrag.started = true;
        view.shipBox = rdrag.box && rdrag.started ? { x0: rdrag.x0, y0: rdrag.y0, x: rdrag.x, y: rdrag.y } : null;
        return;
      }
      // a group of ships picked: the mouse over water shows where they would go
      if (e.pointerType === 'mouse' && view && view.shipPick && view.shipPick.size && game) {
        const t = view.tileAt(hoverX, hoverY);
        view.shipAim = t >= 0 && !game.map.land[t] ? { x: hoverX, y: hoverY } : null;
      }
      // version «Rohstoffe»: while the start point is being chosen the card follows the mouse
      if (e.pointerType === 'mouse' && game && game.res && game.phase === 'spawn' && ptr.size === 0) {
        const t = view.tileAt(hoverX, hoverY), k = t >= 0 && game.map.land[t] ? G.countryAt(game.map, t) : null;
        if (k && k.id !== landC) setLand(t);
      }
      if (stroke && stroke.key && e.pointerType === 'mouse') {
        // the key V held: paint wherever the mouse goes, no button needed (Shift thins out)
        stroke.less = quick ? (quick.less = e.shiftKey) : stroke.less;
        if (Math.hypot(hoverX - stroke.sx, hoverY - stroke.sy) >= stroke.r * 0.4) stamp(hoverX, hoverY);
        view.net.brush = { x: hoverX, y: hoverY, r: stroke.r, less: stroke.less };
        return;
      }
      const p = ptr.get(e.pointerId);
      if (!p) return;
      if (netOn && e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); view.net.brush = { x: e.clientX - r.left, y: e.clientY - r.top, r: 38, less: netLess }; }
      if (stroke && ptr.size === 1) {
        const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
        p.x = e.clientX; p.y = e.clientY;
        if (!stroke.started) {
          if (stroke.touch && performance.now() - stroke.t0 < 70) return;
          stroke.started = true;
          netTimer = setInterval(flushNet, 200);
          stamp(sx, sy);
        } else if (Math.hypot(sx - stroke.sx, sy - stroke.sy) >= stroke.r * 0.4) stamp(sx, sy);
        view.net.brush = { x: sx, y: sy, r: stroke.r, less: stroke.less };
        return;
      }
      if (ptr.size === 1) {
        if (!moved && Math.hypot(e.clientX - downX, e.clientY - downY) > 7) moved = true;
        if (moved) view.pan(e.clientX - p.x, e.clientY - p.y);
        p.x = e.clientX; p.y = e.clientY;
      } else if (ptr.size === 2) {
        p.x = e.clientX; p.y = e.clientY;
        if (!pinch) startPinch();
        const r = cv.getBoundingClientRect(), t = two(), z = pinch.z * t.d / pinch.d;
        pinch.sx = t.x - r.left; pinch.sy = t.y - r.top;
        view.pointAt(pinch.sx, pinch.sy);
        view.zoomTo(pinch.wx, pinch.wy, pinch.sx, pinch.sy, z);
        // at the nearest or farthest zoom the fingers go on moving: measure from here, so that
        // turning back zooms at once
        // (14.12.2026, «on the phone I cannot zoom any more»: on the pixel page the camera snaps to whole
        // magnifications, so cam.z was nearly never z, and each small move of the fingers started anew from
        // the snapped zoom; one move never reached the next stage, and the zoom stood still. The zoom asked
        // for before the snap, cam.zw, differs from z only at the nearest or farthest zoom)
        const got = view.cam.zw !== undefined ? view.cam.zw : view.cam.z;
        if (Math.abs(got - z) > 1e-9 * z) { pinch.z = got; pinch.d = t.d; }
      }
    });
    const up = function (e) {
      if (rdrag && rdrag.finger === e.pointerId) { if (rdrag.started) ptr.delete(e.pointerId); else rdrag = null; }   // (a tap stays a tap)
      if (rdrag && (rdrag.finger === undefined ? e.pointerType === 'mouse' && (e.button === 2 || e.type !== 'pointerup') : rdrag.finger === e.pointerId)) {
        const d = rdrag;
        rdrag = null; rdragEnd = performance.now(); rdragDrew = d.started; view.shipBox = null;
        if (d.box && d.started) {
          // the frame: pick the own warships inside it
          if (e.type === 'pointerup') {
            view.shipPick = shipPickIn(d.x0, d.y0, d.x, d.y); view.shipSel = -1;
            const n = view.shipPick.size;
            if (n) { toast((n === 1 ? '1 Schiff' : n + ' Schiffe') + ' ausgewählt: Rechtsklick aufs Wasser schickt sie hin' + (game.rework ? ', auf ein Schiff: sie folgen ihm' : '')); snd('tap'); }
            else toast('Keine eigenen Schiffe im Rahmen');
          }
          return;
        }
        if (!d.started && e.type === 'pointerup' && view.shipPick && view.shipPick.size) {
          // a plain right click with a group picked: send it there
          const t = view.tileAt(d.x0, d.y0), sh = game.rework ? shipNear(d.x0, d.y0) : null;
          if (sh && shipFollow(Array.from(view.shipPick), sh)) { rdragDrew = true; return; }
          if (t >= 0 && (!game.map.land[t] || (game.structNear(t, 3) || {}).type === UT.PORT) && shipGroupSend(t)) { rdragDrew = true; return; }
        }
        if (d.started) {
          const t = view.tileAt(d.x, d.y), ok = planInfo && !planInfo.why && view.plan;
          if (e.type === 'pointerup' && ok && planInfo.mode === 4) addPlan(planInfo.goal, 4, planInfo.s, planInfo);
          else if (e.type === 'pointerup' && ok && t >= 0 && game.pfeile) addPlan(t, dragWidth(), d.tile, planInfo);
          else if (e.type === 'pointerup' && ok && t >= 0) strikeAt(t, { w: dragWidth(), s: d.tile });
          else if (e.type === 'pointerup' && planInfo && planInfo.boat && t >= 0) strikeAt(t, { sea: 1, say: 'Boot läuft aus' });
          else if (e.type === 'pointerup' && planInfo && planInfo.why) { toast(planInfo.why); snd('deny'); }
          view.plan = null; planInfo = null; planKey = ''; showCommit();
        } else if (e.type === 'pointerup' && game.eco && view.planAt(d.x0, d.y0) !== null) { plans.splice(view.planAt(d.x0, d.y0), 1); syncPlans(); toast('Angriff verworfen'); rdragDrew = true;
        } else if (d.menu && e.type === 'pointerup') openRadial(view.tileAt(d.x0, d.y0), d.x0, d.y0);
        return;
      }
      if (!ptr.has(e.pointerId)) return;
      ptr.delete(e.pointerId);
      if (ptr.size === 2) startPinch(); else { if (pinch) { view.zoomFree(false, pinch.sx, pinch.sy); view.pointAt(-1, -1); } pinch = null; }
      if (stroke && !stroke.key) {
        if (e.type === 'pointerup' && !stroke.started) { const r = cv.getBoundingClientRect(); stroke.started = true; stamp(e.clientX - r.left, e.clientY - r.top); }   // a tap is one dab
        endStroke(e.type === 'pointerup');
        return;
      }
      if (netOn) return;
      if (ptr.size === 0 && !moved && e.type === 'pointerup' && performance.now() - downAt < 1500) {
        const r = cv.getBoundingClientRect();
        if (performance.now() - downAt < 300) { lastTapAt = performance.now(); lastTapX = e.clientX; lastTapY = e.clientY; }
        shiftHeld = e.shiftKey;
        if ((e.ctrlKey || e.metaKey) && game && game.phase === 'play' && game.human.alive && !aim) {
          const t = view.tileAt(e.clientX - r.left, e.clientY - r.top);
          if (t >= 0 && game.eco) { const u = ownAt(t); closeRadial(); if (u) openBuild(u.tile); }
          else if (t >= 0) { closeRadial(); openBuild(t); }
          return;
        }
        tap(e.clientX - r.left, e.clientY - r.top, performance.now() - downAt > 400, e.pointerType === 'mouse');
      }
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('lostpointercapture', up);
    // Safari on the iPhone ignores «user-scalable=no»: with a finger on a panel it would zoom the
    // whole page instead of the map, and then nothing sits under the fingers any more
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) {
      document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false });
    });
    cv.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hoverX = -1; hoverY = -1; hovCX = -1; if (view) view.pointAt(-1, -1); if (view) view.hoverUnit = null; if ($('hov') && !(pinU && game && game.eco)) $('hov').hidden = true; } });
    cv.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      // the menu waits for the button to come up, so that a drag can become a thrust instead;
      // where the menu event comes only after the button is up, a drag just ended swallows it
      if (rdrag) { rdrag.menu = true; return; }
      if (rdragDrew && performance.now() - rdragEnd < 400) return;
      if (ghost) { setGhost(null); return; }
      if (!game || game.phase !== 'play' || aim) return;
      const r = cv.getBoundingClientRect(), tile = view.tileAt(e.clientX - r.left, e.clientY - r.top);
      if (tile >= 0) openRadial(tile, e.clientX - r.left, e.clientY - r.top);
    });
    const ZOOM_STEP = 1.3;   // one click of the wheel, and Q / E
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      if (e.shiftKey || (rdrag && rdrag.started && !rdrag.box)) { setRatio(ratio * 100 + (e.deltaY < 0 ? 5 : -5)); planKey = ''; return; }
      const r = cv.getBoundingClientRect();
      // The wheel in pixels (some browsers count lines or pages; a click of the wheel is about 100).
      // 10.12.2026 («zooming is too slow»): a click zooms by 30 % (ZOOM_STEP) and glides there
      // (View.zoomGlide); clicks in a row add up. Before, as OpenFront, 600 / (600 + delta), 14 % a click,
      // and 25 clicks from the whole Earth to the nearest zoom. A touchpad pinch (a wheel with Ctrl,
      // small steps) counts ten times and follows the fingers at once, without a glide.
      let d = e.deltaY || e.deltaX;
      d *= e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
      const pinchPad = e.ctrlKey && Math.abs(d) <= 10;
      if (pinchPad) d *= 10;
      else if (Math.abs(d) < 2) return;
      else if (cfg.wheelInv) d = -d;   // 16.12.2026: «Mausrad umkehren» in the settings (a mouse or driver that turns the wheel round)
      d = within(d, -300, 300);
      const f = Math.pow(ZOOM_STEP, -d / 100);
      if (pinchPad) view.zoomAt(e.clientX - r.left, e.clientY - r.top, f);
      else view.zoomGlide(e.clientX - r.left, e.clientY - r.top, f);
    }, { passive: false });
    window.addEventListener('resize', function () { view.resize(); fitHud(); });
    document.addEventListener('visibilitychange', function () { last = performance.now(); G.Audio.hush(document.hidden); });
    const held = new Set();
    document.addEventListener('keyup', function (e) { const k = keyIn(e.key.toLowerCase()); held.delete(k); if (k === 'v') keyBrush(false); if (k === ' ') planKey_(false); });
    window.addEventListener('blur', function () { held.clear(); keyBrush(false); planKey_(false); });
    G.heldKeys = held;
    document.addEventListener('keydown', function (e) {
      if (keyWait && modalKind === 'settings' && !$('modal').hidden) { takeKey(e); return; }
      const el = e.target;
      if (el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type !== 'checkbox' && el.type !== 'range'))) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = keyIn(e.key.toLowerCase());   // a key moved in the settings counts as its old key
      if (!k) return;
      if (k === 'escape') {
        if (view && view.reachKind >= 0) view.reachKind = -1;
        if (!$('modal').hidden && modalKind === 'settings') { settingsAct('setDone'); return; }
        if (game && game.eco && G.Menu && G.Menu.up()) { G.Menu.close(); return; }
        if (!$('keysPanel').hidden) showKeys(false);
        else if (game && game.eco && rdrag && rdrag.started && !rdrag.box) { rdrag = null; rdragEnd = performance.now(); rdragDrew = true; view.plan = null; planInfo = null; planKey = ''; showCommit(); }
        else if (game && game.eco && (plans.length || marches.length)) { plans.length = 0; marches.length = 0; syncPlans(); toast('Geplante Angriffe verworfen'); }
        else if (salvoList.length) { salvoList.length = 0; view.salvo = salvoList; syncPlans(); toast('Geplante Schläge verworfen'); }
        else if (ghost) setGhost(null);
        else if (game && game.eco && G.Einsatz && G.Einsatz.field) { if (view.shipSel === G.Einsatz.field) view.shipSel = -1; G.Einsatz.close(); }
        else if (netOn) setNet(false);
        else if (aim) stopAim();
        else if (view && view.shipPick && view.shipPick.size) { shipPickClear(); toast('Schiffe abgewählt'); }
        else if (!$('radial').hidden || (G.Menu && G.Menu.on)) closeRadial();
        else if (!$('sheet').hidden) closeBuild();
        else if (!$('modal').hidden && modalKind !== 'start' && modalKind !== 'starthelp' && modalKind !== 'lobby' && modalKind.indexOf('lv') !== 0) closeModal();
        return;
      }
      if (k === 'o') { const v = !(cfg.music || cfg.sfx); setSound('music', v); setSound('sfx', v); toast(v ? 'Ton an' : 'Ton aus'); return; }
      if (!game || !$('modal').hidden) return;
      // The layout follows OpenFront's default keys.
      if (k === '?') { showKeys(); return; }
      if (k === ' ' && game.eco && PIX) { e.preventDefault(); planKey_(true); return; }
      if (k === 'p' || k === ' ') { e.preventDefault(); togglePause(); return; }
      // (25.12.2026: Z in «Langes Spiel», where R goes to the next group of the build bar)
      const resKey = game.lang ? 'z' : 'r';
      if (k === resKey && game.res) { view.resSigns = !view.resSigns; toast(view.resSigns ? 'Vorkommen auf der Karte an' : 'Vorkommen auf der Karte aus'); return; }
      if (k === resKey && game.markt) { view.resSigns = !view.resSigns; toast(view.resSigns ? 'Anlagen auf der Karte an' : 'Anlagen auf der Karte aus'); return; }
      if ((k.length === 1 && 'wasd'.indexOf(k) >= 0) || k.indexOf('arrow') === 0) { held.add(k); e.preventDefault(); return; }
      // Shift with a building's number upgrades one of that kind: the nearest to the pointer that can still grow
      if (e.shiftKey && /^Digit[1-6]$/.test(e.code || '')) {
        if (e.repeat || game.phase !== 'play' || !game.human.alive) return;
        const b = BUILD.find(function (x) { return x.key === e.code.slice(5); });
        upgradeKind(b.t);
        return;
      }
      if (k === 'e' || k === '+' || k === '=') { view.zoomGlide(view.cw / 2, view.ch / 2, ZOOM_STEP); return; }   // as strong as a click of the wheel
      if (k === 'q' || k === '-' || k === '_') { view.zoomGlide(view.cw / 2, view.ch / 2, 1 / ZOOM_STEP); return; }
      if (k === 't') { setRatio(ratio * 100 - 10); return; }
      if (k === 'y') { setRatio(ratio * 100 + 10); return; }
      if (k === 'c') { $('bHome').click(); return; }
      if (k === 'n') { if (game.netz && handOk()) setNet(!(netOn && !quick)); return; }
      if (k === 'b' && e.shiftKey && G.Spur && PIX) { spurToggle(); return; }   // round 14: the trade routes view
      if (k === 'm' && game.eco) return;
      if (k === 'm') { if (!e.repeat) planToggle(); return; }
      if (k === 'v' && G.Krieg && game.eco) { if (!e.repeat) G.Krieg.tool(); return; }
      if (k === 'v') { e.preventDefault(); if (!e.repeat && game.netz && handOk()) keyBrush(true, e.shiftKey); return; }
      if (k === 'f' && game.eco && finePointer()) return;   // («Rework»: the stroke itself says which attack it is)
      if (k === 'f') {
        const ring = game.punkt ? [2, 1, 3] : [2, 1];
        if (finePointer()) { setThrust(ring[(ring.indexOf(dragWidth()) + 1) % ring.length]); toast('Rechts ziehen: ' + THRUST_NAME[dragWidth()]); }
        else { setThrust(game.eco ? (cfg.thrust ? 0 : 2) : (cfg.thrust + 1) % (game.punkt ? 4 : 3)); toast('Angriff: ' + THRUST_NAME[cfg.thrust]); }
        return;
      }
      if (k === '.' || k === ',') { setSpeed(k === '.' ? 1 : -1); return; }
      if (e.repeat || game.phase !== 'play' || !game.human.alive) return;
      if (aim) { if (k === 'enter' && !$('aimGo').disabled) fireAim(); return; }
      if (game.lang && k === 'r') { setGroup(barGroup + (e.shiftKey ? -1 : 1), true); return; }
      if (goals.length && k === 'enter') { goalsGo(); return; }
      if (goals.length && k === 'backspace') { goals.pop(); if (!goals.length) goalFrom = 0; goalsShow(); return; }
      if (game.lang && k === 'enter' && (salvoList.length || plans.length || marches.length)) { launchPlans(); return; }
      if (game.lang && k === 'backspace' && salvoList.length) { salvoList.pop(); view.salvo = salvoList; syncPlans(); if (salvoList.length) salvoLate(); toast('Letztes Ziel entfernt'); return; }
      if (k === 'enter' && game.pfeile) { launchPlans(); return; }
      if (k === 'backspace' && marches.length) { marches.pop(); syncPlans(); toast('Letzter Angriff entfernt'); return; }
      if (k === 'backspace' && game.pfeile && plans.length) { plans.pop(); syncPlans(); toast('Letzter Pfeil entfernt'); return; }
      // everything below acts on the build menu's tile, or else on the tile under the mouse pointer
      const open = !$('sheet').hidden;
      const tile = open ? buildTile : (hoverX >= 0 ? view.tileAt(hoverX, hoverY) : -1);
      const digit = /^Digit[0-9]$/.test(e.code || '') ? e.code.slice(5) : k;
      const bar = game.lang ? barItems() : null;
      const item = bar ? (bar.find(function (c) { return c.key === digit; }) || {}).b : BUILD.find(function (b) { return b.key === digit; });
      if (!item && 'bgkliu'.indexOf(k) < 0) return;
      if (tile < 0 && !item) { toast('Zeige mit der Maus auf die Karte'); return; }
      const h = game.human;
      closeRadial();
      if (item) {
        // the key only shows the building or bomb at the pointer; the click places it (same key again: put it away)
        if (open) closeBuild();
        setGhost(ghost && ghost.t === item.t ? null : item.t);
        snd('ui');
        return;
      }
      if (k === 'u') { if (open) closeBuild(); doUpgrade(tile); return; }
      if (open) return;
      const q = game.owner[tile] && game.owner[tile] !== h.id ? game.players[game.owner[tile]] : null;
      if (k === 'g') strikeAt(tile);
      else if (k === 'b') act({ k: 'strike', t: tile, r: ratio, sea: 1, say: 'Boot läuft aus' });
      else if (k === 'i') openInfo(q ? q.id : h.id);
      else if (!q) { toast('Zeige auf einen anderen Spieler'); snd('deny'); }
      else if (k === 'k') act({ k: 'ally', p: q.id, say: 'Anfrage an ' + q.name + ' gesendet' });
      else if (k === 'l') {
        if (h.allies.has(q.id)) { infoId = q.id; onModalAct('break'); } else { toast('Mit ' + q.name + ' besteht keine Allianz'); snd('deny'); }
      }
    });

    $('rC').addEventListener('click', function () { radialAct('C'); });
    $('rN').addEventListener('click', function () { radialAct('N'); });
    $('rE').addEventListener('click', function () { radialAct('E'); });
    $('rS').addEventListener('click', function () { radialAct('S'); });
    $('rW').addEventListener('click', function () { radialAct('W'); });
    $('sheetBody').addEventListener('click', onBuild); $('sheetBody').addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') upLook(e); });
    $('modalCard').addEventListener('pointerdown', function (e) {
      techPress = true;
      // 16.12.2026: with the mouse the cards of the research tree can be dragged sideways where the
      // screen is too narrow for them (a finger scrolls by itself, Shift + wheel too)
      const box = e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('button') && e.target.closest('#techCard .ncards');
      if (box && box.scrollWidth > box.clientWidth + 2) techDrag = { box: box, x: e.clientX, left: box.scrollLeft };
    });
    document.addEventListener('pointermove', function (e) { if (techDrag) techDrag.box.scrollLeft = techDrag.left - (e.clientX - techDrag.x); });
    // 16.12.2026: the info panel follows a sideways swipe and goes (a third of its width, 60 to 90 px, or a
    // quick flick); let go before, it slides back. A swipe on the tab brings it back (a tap does too).
    $('modalCard').addEventListener('pointerdown', function (e) {
      const el = modalKind === 'tech' && e.button === 0 && e.target.closest('#techCard .nside, #techCard .ntab');
      techSwipe = el ? { el: el, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, on: false, tab: el.classList.contains('ntab') } : null;
    });
    document.addEventListener('pointermove', function (e) {
      const w = techSwipe;
      if (!w) return;
      const dx = e.clientX - w.x, dy = e.clientY - w.y;
      if (!w.on) {
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { techSwipe = null; return; }   // up or down: the window scrolls
        if (Math.abs(dx) < 10) return;
        w.on = true; w.el.style.transition = 'none';
      }
      w.dx = dx;
      if (!w.tab) { w.el.style.transform = 'translateX(' + dx + 'px)'; w.el.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / (w.el.offsetWidth * 1.2))); }
    });
    const swipeEnd = function (e) {
      const w = techSwipe;
      techSwipe = null;
      if (!w || !w.on) return;
      techSwiped = performance.now();   // (the click after it is not a tap on a button under the finger)
      const far = Math.abs(w.dx), quick = performance.now() - w.t < 300 && far > 35;
      if (e.type !== 'pointercancel' && w.tab && far > 20) { techInfo(true); return; }
      if (e.type === 'pointercancel' || w.tab || !(quick || far > Math.max(60, Math.min(90, w.el.offsetWidth / 3)))) { w.el.style.transition = 'transform .15s, opacity .15s'; w.el.style.transform = ''; w.el.style.opacity = ''; return; }
      w.el.style.transition = 'transform .15s, opacity .15s'; w.el.style.transform = 'translateX(' + (w.dx > 0 ? 110 : -110) + '%)'; w.el.style.opacity = '0';
      setTimeout(function () { techInfo(false); }, 150);
    };
    document.addEventListener('pointerup', swipeEnd);
    document.addEventListener('pointercancel', swipeEnd);
    $('modalCard').addEventListener('click', function (e) { if (performance.now() - techSwiped < 80) { e.stopPropagation(); e.preventDefault(); } }, true);
    // 16.12.2026: right click on a box of the research tree, or a finger held on it: into the queue
    $('modalCard').addEventListener('contextmenu', function (e) {
      const b = modalKind === 'tech' && e.target.closest('#techCard [data-act^="tsel:"]');
      if (!b) return;
      e.preventDefault();
      techQueue(b.dataset.act.slice(5));
    });
    $('modalCard').addEventListener('pointerdown', function (e) {
      const b = modalKind === 'tech' && e.pointerType !== 'mouse' && e.target.closest('#techCard [data-act^="tsel:"]');
      if (!b) return;
      const x = e.clientX, y = e.clientY;
      techHold = { x: x, y: y, t: setTimeout(function () { techHold = null; techHeld = performance.now(); techQueue(b.dataset.act.slice(5)); }, 550) };
    });
    document.addEventListener('pointermove', function (e) { if (techHold && Math.abs(e.clientX - techHold.x) + Math.abs(e.clientY - techHold.y) > 12) { clearTimeout(techHold.t); techHold = null; } });
    document.addEventListener('pointerup', function () { if (techHold) { clearTimeout(techHold.t); techHold = null; } });
    // a double click in the research tree starts the chosen step (its second click may land beside the box, see tsel)
    $('modalCard').addEventListener('dblclick', function (e) {
      if (modalKind !== 'tech' || !techSel || performance.now() - tselGo < 600 || e.target.closest('.tfund, [data-act="close"], [data-act="unis"]')) return;
      const box = document.querySelector('[data-act="tsel:' + techSel + '"]');
      if (box && box.classList.contains('can')) { tselAt = 0; act({ k: 'research', id: techSel, say: 'Forschung gestartet' }); }
    });
    document.addEventListener('pointerup', function () { techDrag = null; setTimeout(function () { techPress = false; }, 0); });
    $('statTech').addEventListener('click', function () { if (game && game.lang) showTech(); });
    $('bTech').innerHTML = svg('flask', 20); $('bTech').addEventListener('click', function () { if (game && game.lang) showTech(); });   // stays hidden, the research is #techFab now
    $('techFab').innerHTML = svg('flask', 20) + '<span>Forschung</span>'; $('techFab').addEventListener('click', function () { if (game && game.lang) showTech(); });
    $('evac').addEventListener('click', function (e) { const b = e.target.closest('[data-evac]'); if (b && !b.disabled) act({ k: 'evac', t: +b.dataset.evac, say: 'Stadt wird evakuiert' }); });
    // Closing the card of an air defence or factory with the cross keeps the rings of all of that
    // kind on the map (25.11.2026), until the next tap on the map or Escape.
    $('sheetClose').addEventListener('click', function () {
      const u = view && view.selUnit;
      closeBuild();
      if (view && u && u.owner === (game && game.human) && G.REACH_ALL(u.type)) view.reachKind = u.type;
    });
    $('sheet').addEventListener('click', function (e) { if (e.target === this && performance.now() - sheetAt >= 350) closeBuild(); });
    // a click beside the window closes it only if it also began there (not a drag out of the research tree)
    let modalDown = null;
    $('modal').addEventListener('pointerdown', function (e) { modalDown = e.target; });
    $('modal').addEventListener('click', function (e) {
      if (e.target === this && modalDown === this && (modalKind === 'tech' || modalKind === 'info' || modalKind === 'menu' || modalKind === 'settings' || modalKind === 'help' || modalKind === 'confirm' || modalKind === 'res')) { closeModal(); return; }
      if (modalKind === 'res') {
        const dg = e.target.closest('[data-dig]');        // build or level up a plant from the table
        if (dg) { const i = +dg.dataset.dig, k = G.digOf(game.map.deposits[i].raw); act({ k: 'dig', d: i, say: k[0] + (game.dg && game.dg.lv[i] ? ' wird ausgebaut' : ' wird gebaut') }); renderRes(); return; }
        const fo = e.target.closest('[data-fold]');       // fold a raw material's list open or shut
        if (fo) { const k = fo.dataset.fold, n = game.map.deposits.filter(function (d) { return d.raw === k && game.owner[d.t] === game.human.id; }).length; resFold.set(k, !(resFold.has(k) ? resFold.get(k) : n <= 3)); renderRes(); return; }
        const da = e.target.closest('[data-digall]');     // every plant (of one raw material) one level more
        if (da && !da.disabled) { act({ k: 'digall', r: da.dataset.digall, say: da.dataset.digall ? G.RAW[da.dataset.digall][0] + ': alle Anlagen werden ausgebaut' : 'Alle Anlagen werden ausgebaut' }); renderRes(); return; }
        const fa = e.target.closest('[data-facall]');     // every factory below the cap one level more
        if (fa && !fa.disabled) {
          const h = game.human, cs = game.map.countries;
          let n = 0;
          for (let c = 1; c < cs.length; c++) if (h.fac && h.fac[c] > 0 && h.fac[c] < G.RES.FACTORY_CAP) { const u = facIn(h, c); if (u) { act({ k: 'up', t: u.tile, n: 1 }); n++; } }
          if (n) toast(n + ' Fabriken werden ausgebaut');
          renderRes(); return;
        }
        const fu = e.target.closest('[data-fup]');        // level up the weakest factory of a country
        if (fu) { act({ k: 'up', t: +fu.dataset.fup, n: 1, say: 'Fabrik wird ausgebaut' }); renderRes(); return; }
        const go = e.target.closest('[data-go]'), fg = e.target.closest('[data-fgo]');
        if (go) { const d = game.map.deposits[+go.dataset.go]; closeModal(); view.flyTo(d.x, d.y, Math.max(view.cam.z, 4)); return; }
        if (fg && +fg.dataset.fgo >= 0) { const t = +fg.dataset.fgo; closeModal(); view.flyTo(t % game.W, (t / game.W) | 0, Math.max(view.cam.z, 4)); return; }
      }
      const b = e.target.closest('[data-act]');
      if (b && !b.disabled) onModalAct(b.dataset.act);
    });
    $('ratio').addEventListener('input', function () { setRatio(+this.value); });
    $('bGo').addEventListener('click', function () { launchPlans(); });
    $('bDig').addEventListener('click', function () { if (G.Krieg) G.Krieg.tool(); });
    $('sTroops').closest('.stat').addEventListener('click', function () { if (game && game.eco && G.Welt && game.phase === 'play') G.Welt.open('krieg'); });
    $('atkBox').addEventListener('click', function () { if (game && game.eco && G.Welt) G.Welt.open('krieg'); });
    $('warBox').addEventListener('click', function () { if (game && game.eco && G.Welt) G.Welt.open('krieg'); });
    $('bPlan').addEventListener('click', function () { planToggle(); });
    $('modes').addEventListener('click', function (e) { const b = e.target.closest('button[data-w]'); if (b) { setThrust(+b.dataset.w); snd('ui'); } });
    $('thrustCard').addEventListener('click', function (e) {
      const b = e.target.closest('button[data-act]');
      if (!b || cardId < 0) return;
      if (b.dataset.act === 'feed') act({ k: 'feed', a: cardId, r: ratio, say: 'Stoss verstärkt' });
      else act({ k: 'ret', a: cardId });
      closeThrustCard();
    });
    $('statGold').addEventListener('click', function () { if (game && game.res && game.phase === 'play' && game.human.alive) showRes(); else if (game && game.lang && game.phase === 'play' && game.human.alive) showGoldCard(); });
    $('bRes').addEventListener('click', function () { if (game && game.res && game.phase === 'play' && game.human.alive) showRes(); });
    $('digCard').addEventListener('click', function (e) {
      const b = e.target.closest('[data-dig]'); if (!b) return;
      const i = +b.dataset.dig, k = G.digOf(game.map.deposits[i].raw);
      act({ k: 'dig', d: i, say: k[0] + (game.dg && game.dg.lv[i] ? ' wird ausgebaut' : ' wird gebaut') });
      drawDigCard(true);
    });
    $('land').addEventListener('click', function (e) {
      if (e.target.id === 'landX') { landC = 0; view.resSel = 0; renderLand(); return; }
      const dg = e.target.closest('[data-dig]');          // build the plant on a deposit, or make it better
      if (dg) {
        const i = +dg.dataset.dig, k = G.digOf(game.map.deposits[i].raw);
        act({ k: 'dig', d: i, say: k[0] + (game.dg && game.dg.lv[i] ? ' wird ausgebaut' : ' wird gebaut') });
        renderLand();
        return;
      }
      const b = e.target.closest('[data-dep]');           // a deposit in the list: fly to its spot
      if (b) { const d = game.map.deposits[+b.dataset.dep]; view.flyTo(d.x, d.y, Math.max(view.cam.z, 4)); }
    });
    $('bPause').addEventListener('click', togglePause);
    $('bNet').addEventListener('click', function () { setNet(!netOn); });
    $('netDone').addEventListener('click', function () { setNet(false); });
    $('bKeys').addEventListener('click', function () { showKeys(); });
    ['brMore', 'brLess'].forEach(function (id, i) {
      // a tap arms one stroke, a long press keeps the brush on
      const b = $(id);
      let at = 0, timer = 0, long = false;
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); at = performance.now(); long = false; clearTimeout(timer); timer = setTimeout(function () { long = true; brushBtn(i === 1, true); }, 450); });
      b.addEventListener('pointerup', function () { clearTimeout(timer); });
      b.addEventListener('pointerleave', function () { clearTimeout(timer); });
      b.addEventListener('click', function () { if (!long) brushBtn(i === 1, false); long = false; });
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
    $('netMore').addEventListener('click', function () { setBrush(false); });
    $('netLess').addEventListener('click', function () { setBrush(true); });
    $('netEven').addEventListener('click', function () { netQueue.clear(); view.net.edit.clear(); view.net.dirty = true; act({ k: 'even' }); toast('Aufstellung ausgeglichen'); });
    $('aimNo').addEventListener('click', stopAim);
    $('aimGo').addEventListener('click', fireAim);
    $('bSpeed').addEventListener('click', function () { setSpeed(0); });
    $('bHome').addEventListener('click', function () {
      const h = game.human;
      if (h.alive && h.nameSize) view.flyTo(h.nameX, h.nameY, within(Math.min(view.cw, view.ch) / Math.max(30, (h.x1 - h.x0) * 1.5), 1.2, 7));
      else if (h.spawnTile >= 0) view.flyTo(h.spawnTile % game.W, (h.spawnTile / game.W) | 0, 4);
    });
    $('bMenu').addEventListener('click', showMenu);
    $('bUiLess').addEventListener('click', function () { setUi(-1); });
    $('bUiMore').addEventListener('click', function () { setUi(1); });
    $('bFull').addEventListener('click', fsToggle);
    document.addEventListener('fullscreenchange', function () { fsShow(); view.resize(); });
    document.addEventListener('webkitfullscreenchange', function () { fsShow(); view.resize(); });
    $('hotbar').addEventListener('click', function (e) {
      const b = e.target.closest('.hk,.gtab');
      if (!b || !game || game.phase !== 'play' || !game.human.alive) return;
      if (b.dataset.grp !== undefined) { setGroup(+b.dataset.grp); return; }
      if (b.dataset.fleet) { showFleet(); return; }
      if (b.dataset.hangar) { G.Welt.open('hangar'); return; }
      if (b.dataset.unis) { showTech(); return; }
      const t = +b.dataset.t;
      if (aim) stopAim();
      closeRadial(); if (!$('sheet').hidden) closeBuild();
      setGhost(ghost && ghost.t === t ? null : t);
    });
    $('bSound').addEventListener('click', function () { const v = !(cfg.music || cfg.sfx); setSound('music', v); setSound('sfx', v); });
    $('lbHead').addEventListener('click', function () {
      lbOpen = !lbOpen;
      this.setAttribute('aria-expanded', lbOpen ? 'true' : 'false');
      if (game) leaderboard();
    });
    $('lbRows').addEventListener('pointerdown', function (e) {
      const b = e.target.closest('.lbrow');
      if (b && game) openInfo(+b.dataset.id);
    });
  }
  // 1x, 2x, 4x: the button cycles, the keys step up or down
  function setSpeed(dir) {
    if (mp) { if (game) mp.wish(dir > 0 || (dir === 0 && mp.fast === 1 && mp.want.indexOf(mp.me.id) < 0)); return; }
    speed = dir > 0 ? Math.min(4, speed * 2) : dir < 0 ? Math.max(1, speed / 2) : speed === 1 ? 2 : speed === 2 ? 4 : 1;
    showSpeed();
  }
  // Playing together the button is a tick box: everyone has to tick it, then the game runs at 4×; one
  // tap by anyone brings all back to 1× (`vote` in 08_net.js).
  let mpSpeed = 1;
  function showSpeed() {
    const b = $('bSpeed');
    b.classList.toggle('mp', !!mp);
    if (!mp) { b.textContent = speed + '×'; b.classList.remove('ask', 'on'); b.removeAttribute('aria-pressed'); b.setAttribute('aria-label', 'Tempo'); return; }
    const on = mp.fast > 1, mine = on || mp.want.indexOf(mp.me.id) >= 0, n = mp.want.length;
    b.innerHTML = '<i>' + (mine ? '✓' : '') + '</i>' + G.MP_FAST + '×' + (!on && n ? '<small>' + n + '/' + mp.there + '</small>' : '');
    b.classList.toggle('on', on); b.classList.toggle('ask', !mine && n > 0);
    b.setAttribute('aria-pressed', mine ? 'true' : 'false');
    b.setAttribute('aria-label', on ? 'Zurück auf 1× für alle' : mine ? 'Wunsch zurückziehen' : n ? 'Vorspulen zustimmen' : 'Zusammen vorspulen');
  }
  function fastChanged(by, yes) {
    if (!mp) return;
    const was = mpSpeed, p = mp.players[by], me = !!p && p.id === mp.me.id;
    mpSpeed = mp.fast; showSpeed();
    if (!game) return;
    if (mp.fast > was) addMsg(mp.there > 1 ? 'Alle sind einverstanden: ' + mp.fast + '×' : 'Tempo ' + mp.fast + '×', 'info');
    else if (mp.fast < was) addMsg((me ? 'Du hast' : p ? p.name + ' hat' : 'Jemand hat') + ' auf 1× gestellt, für alle', 'info');
    else if (p && yes && !me && mp.want.indexOf(mp.me.id) < 0) addMsg(p.name + ' möchte ' + G.MP_FAST + '× vorspulen. Einverstanden? Haken oben rechts setzen.', 'warn');
  }
  function togglePause() {
    if (mp) { if (mp.host) { mp.setPaused(!mp.paused); setPaused(mp.paused); } return; }
    setPaused(!paused);
  }
  function setRatio(pct) {
    pct = within(Math.round(pct), 1, 100);
    ratio = pct / 100;
    $('ratio').value = pct;
    $('ratio').style.setProperty('--p', pct + '%');
    $('ratioPct').textContent = pct + '%';
    if (game && game.human.alive) $('ratioTroops').textContent = fmtT(game.human.troops * ratio);
    if (plans.length || salvoList.length || marches.length || (G.Schlag && G.Schlag.on)) syncPlans();
  }

  // ---------- main loop ----------
  function frame(now) {
    requestAnimationFrame(frame);
    const gap = now - frameAt;
    frameAt = now;
    if (!MESS) { simulate(now); drawFrame(now); return; }
    const t0 = performance.now();
    simulate(now);
    drawFrame(now);
    messFrame(now, gap, performance.now() - t0);
  }
  // ?mess=1 (13.12.2026): a small readout in the corner, to measure on a real phone (there were no
  // numbers from one, doku/leistung.md): pictures per second, gap between pictures (median, 95 %,
  // how many of the last 300 over 33 ms), our own script time per picture, ticks per second, the
  // JS heap (Chrome only) and the landscape tiles of the pixel version. Display only, read-only.
  const MESS = (function () { try { return new URLSearchParams(location.search).get('mess') === '1'; } catch (e) { return false; } })();
  const MS = { el: null, gaps: new Float32Array(300), i: 0, n: 0, work: 0, wn: 0, at: 0, fr: 0, tk: -1, tkAt: 0, tps: 0 };
  function messFrame(now, gap, work) {
    if (gap > 0 && gap < 2000) { MS.gaps[MS.i] = gap; MS.i = (MS.i + 1) % 300; if (MS.n < 300) MS.n++; }
    MS.work += work; MS.wn++; MS.fr++;
    if (now - MS.at < 500) return;
    if (!MS.el) {
      MS.el = document.createElement('div');
      MS.el.style.cssText = 'position:fixed;left:4px;top:4px;z-index:99999;pointer-events:none;font:11px/1.3 monospace;color:#fff;background:rgba(0,0,0,.72);padding:4px 6px;border-radius:4px;white-space:pre';
      document.body.appendChild(MS.el);
    }
    const el = now - MS.at, fps = MS.at ? MS.fr * 1000 / el : 0;
    const g = Array.prototype.slice.call(MS.gaps, 0, MS.n).sort(function (a, b) { return a - b; });
    let slow = 0; for (let k = 0; k < g.length; k++) if (g[k] > 33.4) slow++;
    const med = g.length ? g[g.length >> 1] : 0, p95 = g.length ? g[Math.min(g.length - 1, Math.floor(g.length * 0.95))] : 0;
    if (game) {
      if (MS.tk >= 0 && game.ticks >= MS.tk) MS.tps = (game.ticks - MS.tk) * 1000 / (now - MS.tkAt);
      MS.tk = game.ticks; MS.tkAt = now;
    }
    const pm = performance.memory, pw = G.PixWorld && G.PixWorld.stats;
    MS.el.textContent = fps.toFixed(0) + ' Bilder/s   Abstand ' + med.toFixed(1) + ' / 95 % ' + p95.toFixed(0) + ' ms\n' +
      'über 33 ms: ' + slow + ' von ' + g.length + '   Skript ' + (MS.work / Math.max(1, MS.wn)).toFixed(1) + ' ms\n' +
      'Ticks/s ' + MS.tps.toFixed(1) + (pm ? '   Heap ' + (pm.usedJSHeapSize / 1048576).toFixed(0) + ' MB' : '') +
      (pw && pw.bytes ? '   Kacheln ' + (pw.bytes / 1048576).toFixed(0) + ' MB' : '') + '\n' +
      (view && view.glOn ? 'Grafikkarte' : '2D') + '   DPR ' + (window.devicePixelRatio || 1) + '   ' + innerWidth + '×' + innerHeight;
    MS.at = now; MS.fr = 0; MS.work = 0; MS.wn = 0;
  }
  // While the window is hidden or covered there are no pictures. When playing together the game
  // still has to keep up with the turns, otherwise the host stops sending them and everyone else
  // freezes; so a background beat steps the simulation then (drawing waits until the window is back).
  let frameAt = 0;
  // Playing together: how fast the game runs here, from the turns that wait in line. A guest keeps
  // MP_LEAD turns in reserve, so a short stall of the internet (a few hundred ms, common on real
  // lines) is bridged instead of freezing the picture; with fewer turns in line it runs a little
  // slower, with more a little faster, so it never jumps. The host gets its turns without delay
  // and only catches up, gently, when it fell behind.
  const MP_LEAD = 3;
  function mpRate(behind) {
    const f = mp.fast;   // fast forward together: f turns come at a time, the reserve is as long in seconds
    if (mp.host) return f * within(1 + (behind - f) * 0.2 / f, 1, 4);
    return f * within(1 + (behind - MP_LEAD * f) * 0.2 / f, 0.5, 4);
  }
  function bgStep(now) {
    if (mp && game && now - frameAt > 250) simulate(now);
  }
  function simulate(now) {
    const dt = Math.min(200, now - last);
    last = now;
    if (game && (mp ? mp.started : !paused && !lade.on)) {   // (the time to choose the start point does not run behind the loading screen)
      const behind = mp ? mp.buf.size : 0;
      acc += dt * (mp ? mpRate(behind) : speed);
      // a step goes out when the last one is back: a slow simulation slows the game, it never
      // holds up a picture
      if (acc >= 100 && !host.busy) {
        const ticks = [];
        while (acc >= 100 && ticks.length < 8) {
          if (mp) {
            // playing together: only as far as the host's turns allow
            if (turnLeft === 0) {
              const turn = mp.take();
              if (!turn) { acc = 100; break; }
              pending = turnOrders(turn);
              turnLeft = G.TURN;
            }
            turnLeft--;
            ticks.push(pending); pending = [];
          } else ticks.push([]);
          acc -= 100;
        }
        if (acc >= 100 && !(mp && !ticks.length)) acc = 0;
        if (ticks.length) host.step(ticks, !!mp);
      } else if (acc > 800) acc = 800;
    }
  }
  function drawFrame(now) {
    const dt = Math.min(200, now - drawAt);
    drawAt = now;
    let alpha = 1;
    if (game && !paused) alpha = Math.min(1, (now - stateAt) * (mp ? mp.fast : speed) / 100);
    refreshGhost();
    if (game) updatePlan(now);
    view.pinMark = PIX && pinU ? { u: pinU, a: chasing(), on: !!game.eco && !!mineAfter(pinU) } : null; if (pinU && PIX) pinPlace();
    const held = G.heldKeys;
    if (held && held.size && game && $('modal').hidden) {
      const d = dt * 0.75;
      view.pan(((held.has('a') || held.has('arrowleft') ? 1 : 0) - (held.has('d') || held.has('arrowright') ? 1 : 0)) * d,
        ((held.has('w') || held.has('arrowup') ? 1 : 0) - (held.has('s') || held.has('arrowdown') ? 1 : 0)) * d);
    }
    // the map picture catches up with the changed tiles: at most FLUSH_MS of painting per picture,
    // so a tick with a lot of change is spread over the next pictures instead of holding one up
    if (game) view.flush(FLUSH_MS);
    view.draw(alpha, now);
    if (digAt >= 0) drawDigCard(false);
  }
  let drawAt = 0;
  const FLUSH_MS = 4;
  // After the host has run a step: what the interface shows of it.
  function afterSteps(n, sums) {
    stateAt = performance.now();
    if (!game) return;
    if (mp) for (let i = 0; i < sums.length; i += 2) mp.sum(sums[i], sums[i + 1]);
    view.placeNames(); pump(); if (game) hudTick();
  }
  // Sounds for things that happen on the map.
  // Round 14 (tycoon, only the page): what each own station took in (the coins of src/04b_rail.js, as the
  // map shows them), for the pointer (railPeek), and «Erster Zug in …!» once per town and game
  const railLog = new Map(), firstTown = new Set();
  let railLogG = null;
  function railCoin(f) {
    if (!game || !game.structAt || !game.railAdj) return;
    if (railLogG !== game) { railLogG = game; railLog.clear(); firstTown.clear(); }
    const src = game.structAt.get(f.y * game.W + f.x);   // the building that earned it: factory, port, airfield
    const st = f.gx === undefined ? src : game.structAt.get(f.gy * game.W + f.gx);
    if (src) logGold(src, f.amt || 0);
    if (!st || !game.railAdj.has(st.id)) return;   // (a port's ship trade: not the railway)
    if (st.type === UT.CITY && st.owner === game.human && !firstTown.has(st.id)) {
      firstTown.add(st.id);
      toast('Erster Zug in ' + townName(st) + '!');
      snd('train');
    }
  }
  function logGold(st, amt) {
    let a = railLog.get(st.id);
    if (!a) railLog.set(st.id, a = []);
    a.push(game.ticks, amt);
    while (a.length > 2 && game.ticks - a[0] > 600) a.splice(0, 2);
  }
  // 26.12.2026: what one own building brought over the last minute: what it earned by trains, ships or
  // planes (railLog) and what every level of a city or factory pays by itself
  function goldOf(u) {
    const a = railLogG === game ? railLog.get(u.id) : null, L = G.LANG;
    let v = 0;
    if (a) for (let i = 0; i < a.length; i += 2) if (game.ticks - a[i] <= 600) v += a[i + 1];
    if (game.eco) return Math.round(u.type === UT.CITY ? (u.still > game.ticks ? 0 : G.WELT.city * u.level * game.ecoMul(game.human)) : u.make || 0);
    return Math.round(v + (u.type === UT.CITY ? L.cityGold : u.type === UT.FACTORY ? L.fabGold : 0) * u.level * 600);
  }
  // 26.12.2026: the card of a building says level by level what it brings and what each level costs
  function levelTable(h, u) {
    if (!game.lang) return '';
    const L = G.LANG, city = u.type === UT.CITY, pays = city || u.type === UT.FACTORY || u.type === UT.PORT || (u.type === UT.SILO && u.cls === 1);
    const top = Math.min(G.maxLevel(u.type), u.level + 5);
    if (top <= u.level) return '';
    let s = '<table class="lvtab"><tr><th>Stufe</th>' + (pays ? '<th>Gold/min' + (city ? '' : ' ca.') + '</th><th>Gold/s</th>' : '') + (city ? '<th>Truppen</th>' : '') + (u.type === UT.PORT ? '<th>Weite</th>' : '') + '<th>Preis</th></tr>';
    for (let l = u.level; l <= top; l++) {
      const g = pays ? levelGold(u.type, u.cls || 0, u.tile, l, u) : 0, txt = city ? num : fmt;
      s += '<tr' + (l === u.level ? ' class="now"' : '') + '><td>' + l + '</td>' + (pays ? '<td class="g">+' + txt(g * 60) + '</td><td class="g">+' + txt(g) + '</td>' : '') +
        (city ? '<td>+' + (game.eco ? fmtT(G.WELT.cityTroops * l) : num(L.cityTroops / 10 * l)) + '</td>' : '') + (u.type === UT.PORT ? '<td>' + (l > 1 ? '+' + portMore(l) + ' %' : 'kurz') + '</td>' : '') + '<td>' + (l === u.level ? 'jetzt' : fmt(game.upCost(h, u, l - u.level - 1))) + '</td></tr>';
    }
    s += '</table>';
    if (pays && !city && levelGold(u.type, u.cls || 0, u.tile, u.level, u) <= (u.type === UT.FACTORY && !game.eco ? L.fabGold * 10 * u.level : 0)) s += '<small class="hint">' + (u.type === UT.FACTORY ? 'Keine Stadt und kein Hafen in Reichweite: es fahren keine Züge.' : 'Kein Handelspartner in Reichweite.') + '</small>';
    return s;
  }
  // the line for the card of a building
  function goldLine(u) {
    if (!game.lang || !(u.type === UT.CITY || u.type === UT.FACTORY || u.type === UT.PORT || (u.type === UT.SILO && u.cls === 1))) return '';
    if (u.type === UT.CITY) return '<small class="earn">Bringt ' + num(goldOf(u)) + ' Gold pro Minute</small>';
    if (game.eco) return '<small class="earn">' + (u.still > game.ticks ? 'Erobert: steht noch ' + Math.ceil((u.still - game.ticks) / 10) + ' s still' : 'Macht etwa ' + fmt(goldOf(u)) + ' Gold pro Minute') + '</small>';
    return '<small class="earn">In der letzten Minute verdient: ' + fmt(goldOf(u)) + ' Gold</small>';
  }
  // a town has no name in the game: its number among the player's towns, in the order they were founded
  function townName(st) {
    let n = 0;
    for (const u of game.human.units) if (u.type === UT.CITY && u.id <= st.id) n++;
    return 'Stadt ' + n;
  }
  // over an own station or track: what it took in over the last minute and how many trains run on it
  let railTiles = null, railTilesN = -1, railTilesL = null;
  function railPeek(t) {
    if (t < 0 || !game.rails || !game.railAdj) return '';
    const h = game.human, W = game.W, x = t % W, y = (t / W) | 0;
    let st = null, best = 10;
    for (const u of h.units) if (u.built && (G.isStation(u.type) || (u.type === UT.SILO && u.cls === 1))) { const d = Math.max(Math.abs(u.x - x), Math.abs(u.y - y)); if (d < best) { best = d; st = u; } }
    let edges = [];
    if (st && best <= 3) edges = game.rails.filter(function (r) { return r.a === st || r.b === st; });
    else {
      if (!game.rails.length) return '';
      if (railTilesN !== game.rails.length || railTilesL !== game.rails[game.rails.length - 1]) {
        railTilesN = game.rails.length; railTilesL = game.rails[railTilesN - 1]; railTiles = new Map();
        for (const r of game.rails) if (r.a.owner === h) { const c = r.path.pts || r.path; for (let i = 0; i < c.length; i++) railTiles.set(c[i], r); }
      }
      const r = railTiles.get(t);
      if (!r) return '';
      edges = [r]; st = null;
    }
    if (!edges.length && !st) return '';
    const inc = st ? goldOf(st) : edges.reduce(function (v, e) { return v + (e.a.type === UT.FACTORY ? goldOf(e.a) : 0) + (e.b.type === UT.FACTORY ? goldOf(e.b) : 0); }, 0);
    let n = 0;
    for (const u of game.units) if (u.active && u.type === UT.TRAIN && edges.indexOf(u.edge) >= 0) n++;
    return '<div class="pkTop"><b>' + (st ? (st.type === UT.CITY ? townName(st) : st.type === UT.SILO ? 'Flugplatz' : G.UNAME[st.type].replace('\u00AD', '')) + ' · Stufe ' + st.level : 'Bahnstrecke') + '</b></div>' +
      '<div class="pkNum"><span class="gold">' + svg('gold', 14) + '+' + (st && st.type === UT.CITY ? (game.eco ? fmt(inc) : num(inc)) + ' pro Minute' : fmt(Math.round(inc)) + ' in der letzten Minute') + '</span><span>' + svg('factory', 14) + n + (n === 1 ? ' Zug' : ' Züge') + '</span></div>' + nextLine(st);
  }
  // under the pointer over an own building (26.12.2026): what the next level costs and brings
  function nextLine(u) {
    if (!u || !game.lang || u.level >= G.maxLevel(u.type)) return '';
    const more = (levelGold(u.type, u.cls || 0, u.tile, u.level + 1, u) - levelGold(u.type, u.cls || 0, u.tile, u.level, u)) * 60;
    return '<div class="pkNum"><span>Stufe ' + (u.level + 1) + ' kostet ' + fmt(game.upCost(game.human, u)) + ', bringt ' + (u.type === UT.CITY ? '+' + (game.eco ? fmt(more) : num(more)) : 'ca. +' + fmt(Math.round(more))) + ' pro Minute</span></div>';
  }
  G.onFx = function (f, seen) {
    if (f.k === 'boom') { if (f.big) snd('hydro', 0.3); else if (seen || !f.head) snd(f.head ? 'head' : 'boom', 0.12); }
    else if (f.k === 'shipboom') { if (seen) snd('boom', 0.15); }
    else if (f.k === 'coin') { if (f.mine) snd(f.amt && f.amt % 5000 === 0 ? 'train' : 'coin', 0.25); if (f.mine) { railCoin(f); if (PIX && f.amt) goldBump(); } }
    else if (f.k === 'flag') { if (seen) snd('flag', 0.2); }
    else if (f.k === 'launch') { if (f.mine || seen) snd('launch', 0.3); }
    else if ((f.k === 'pop' || f.k === 'crash') && seen) snd(f.k === 'crash' ? 'boom' : 'pop', 0.15);
  };

  G.boot = function (defs) {
    // «Erde (leicht)» next to the Earth: a quarter of the tiles, for computers with little memory
    const earth = defs.find(function (d) { return d.v === 2 && !d.half; });
    if (earth) defs.splice(defs.indexOf(earth) + 1, 0, G.lightEarth(earth));
    // the pixel version on a phone (G.spar('l'), src/06b_gl.js; 14.12.2026): only the light Earth, the full one
    // went over what Safari allows a tab (doku/leistung.md «Speicher genau»); ?spar=0 brings it back
    if (earth && G.VARIANT === 'pixel' && G.spar && G.spar('l')) { defs.splice(defs.indexOf(earth), 1); EARTH_TO = earth.id; }
    MAPS = defs;
    view = new G.View($('cv'));
    $('bPause').innerHTML = svg('pause', 18);
    $('bHome').innerHTML = svg('home', 18);
    $('bRes').innerHTML = svg('table', 18);
    $('bNet').innerHTML = svg('net', 18);
    // dots close together (more troops here) and far apart (fewer)
    const dots = function (pts) { return '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">' + pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.1" fill="currentColor"/>'; }).join('') + '</svg>'; };
    $('brMore').innerHTML = dots([[6, 6], [10, 6], [14, 6], [6, 10], [10, 10], [14, 10], [6, 14], [10, 14], [14, 14]]) + '<span>Verdichten</span>';
    $('brLess').innerHTML = dots([[4, 4], [16, 5], [10, 10], [4, 16], [15, 15]]) + '<span>Ausdünnen</span>';
    $('bMenu').innerHTML = svg('menu', 18);
    fsShow();
    $('icTroops').innerHTML = svg('troops', 20);
    $('icGold').innerHTML = svg('gold', 20);
    $('rN').innerHTML = '<span class="in">' + svg('hammer', 22) + '<span>Bauen</span></span>';
    $('rE').innerHTML = '<span class="in">' + svg('boat', 22) + '<span>Boot</span></span>';
    $('rS').innerHTML = '<span class="in">' + svg('info', 22) + '<span>Info</span></span>';
    $('rW').innerHTML = '<span class="in">' + svg('ally', 22) + '<span>Allianz</span></span>';
    $('aimNo').innerHTML = svg('close', 15) + 'Abbrechen';
    try { joinCode = (new URLSearchParams(location.search).get('raum') || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 6); } catch (e) { joinCode = ''; }
    $('sheetClose').innerHTML = svg('close', 16);
    bind();
    loadCfg();
    $('bSound').innerHTML = svg(cfg.music || cfg.sfx ? 'sound' : 'mute', 18);
    $('bSound').setAttribute('aria-pressed', cfg.music || cfg.sfx ? 'true' : 'false');
    setRatio(20);
    setThrust(cfg.thrust);
    showStart();
    previewMap(cfg.map);
    last = drawAt = frameAt = performance.now();
    requestAnimationFrame(frame);
    G.bgTimer(bgStep, 100);
    G.ui = {
      morph: morph, put: put, begin: begin, openModal: openModal, closeModal: closeModal, showTech: showTech, showStart: showStart, previewMap: previewMap, quitGame: quitGame,
      setUi: setUi, get uiFit() { return uiFit.slice(); }, fitHud: fitHud,
      pickTool: function (t, from, mk, still) {
        closeModal(); if (!$('sheet').hidden) closeBuild(); setGhost(t); ghostMk = mk || 0; siloSel = from; view.siloSel = from; view.siloMk = ghostMk;
        if (!still) toast(t < UT.ATOM ? 'Platz auf dem Meer wählen' : t === UT.CAS ? 'Stelle an der Front wählen' : t === UT.FIGHTER ? 'Ziel oder freie Stelle wählen' : 'Ziel wählen');
      },
      nameShip: nameShip, groundName: groundName, clock: clock, plain: plain, fmtT: fmtT, openInfo: openInfo, strikeAt: strikeAt, passOf: passOf, goalName: goalName, get ratio() { return ratio; },
      infoAct: function (id, what) { infoId = id; onModalAct(what); },
      shipTools: function () { return BUILD.filter(function (b) { return real(b.t).u === UT.WARSHIP && offered(b.t); }).map(function (b) { const r = real(b.t), h = game.human; return { t: b.t, icon: b.icon, name: plain(b.t), note: game.eco ? noteOf(b) : b.note, cost: costOf(h, b.t), why: (function (w) { return /Forschung/.test(w || '') ? w : ''; })(game.buildCheck(h, r.u, h.cap >= 0 ? h.cap : 0, r.cls).why) }; }); },
      get goals() { return game && game.eco && view ? goalInfo() : null; }, get manyGoals() { return game && manyGoals() ? game.goalMax(UT.BOMBER, goalMk()) : 0; }, goalsGo: goalsGo, goalDrop: function (i) { goals.splice(i, 1); if (!goals.length) goalFrom = 0; goalsShow(); },
      passText: passText, get strikes() { return salvoList; }, get arrows() { return plans; }, get marches() { return marches; }, planClear: function () { plans.length = 0; marches.length = 0; salvoList.length = 0; }, strikesNew: function () { view.salvo = salvoList; syncPlans(); if (salvoList.length) salvoLate(); }, strikesGo: launchPlans,
      allFields: allFields, openCard: openBuild, drop: function () { setGhost(null); }, goalsNone: function () { goals.length = 0; goalFrom = 0; goalsShow(); }, aimFrom: function (s, mk) { siloSel = s; ghostMk = mk; view.siloSel = s; view.siloMk = mk; ghostKey = ''; }, spur: spurToggle, closeSheet: closeBuild, fleetDoing: fleetDoing,
      order: act, ladeDemo: ladeDemo, pinDemo: function (u) { pinU = u; shipCard(); }, toast: toast, addMsg: addMsg, goRow: goRow, setPaused: setPaused, showKeys: showKeys, svg: svg, esc: esc, snd: snd, cfg: cfg, COLORS: COLORS,
      get game() { return game; }, get view() { return view; }, get modalKind() { return modalKind; }
    };
    if (G.Markt) G.Markt.wire();
    G.debug = { get game() { return game; }, get view() { return view; }, get mp() { return mp; }, get host() { return host; }, tap: tap, cfg: cfg, act: act };
  };
})(globalThis.G = globalThis.G || {});
