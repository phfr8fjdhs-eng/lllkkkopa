(function (G) {
  'use strict';
  // «Rework»: research in lines, models of units, products of factories (26.12.2026, doku/welt.md, «Forschung und Modelle»).
  // Only with game.eco, as src/04d_welt.js, which it builds on.
  //   lines     G.LINES: every subject is one line of up to five levels, one after the other (no tree)
  //   models    fighters, bombers, ships and tanks have a model (u.mk, 1 to 5). Research opens the next model; what is
  //             built from then on has it, what is there already is refitted for gold at its airfield, port or factory
  //   products  a factory makes what its owner picks (u.prod), out of the material he has; practice makes a brand
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, within = G.within;
  const S_ = G.STUFEN = {
    gold: [250000, 1e6, 4e6, 12e6, 35e6],          // the price of a level by its tier, times the line's w
    cost: 0.35, refit: 1.1,                        // a model costs so much more than the one before; refitting: that difference x refit
    fab: 0.1, sea: 0.1, city: 0.08, room: 0.06, rail: 0.08, mat: 0.08, arms: 0.05,   // what a level of a passive line gives
    loss: 0.05, wall: 0.05,                        // attack and defence: own losses, losses of the attacker
    hp: 0.2, dmg: 0.15, speed: 0.06, reach: 0.08, aam: 0.12, bomb: 0.15, tank: 0.12,   // what a model has over the one before
    need: 0.6, out: 1.9, brand: [3e6, 12e6, 40e6, 120e6, 300e6], brandUp: 0.06,
    prodLv: 2, fine: [6, 10], fineUp: 0.15,        // from which level a factory makes products; from which the finer ones, and what they add
    opt: 4, band: 0.25, spar: 0.45,                // from which level a factory can be set up: more output, or less material
    yard: 30                                       // how near a port (tiles x S) a ship is refitted
  };
  // [id, group, name, sign, first tier, owned from the start, weight of the price, [[name, what it does, what it opens], …]]
  const L_ = [
    ['indu', 'Wirtschaft', 'Industrie', 'factory', 1, 0, 1, [['Dampf', 'Fabriken bringen 10 % mehr'], ['Fliessband', 'Fabriken bringen nochmals 10 % mehr'], ['Rüstungswerke', 'Fabriken 10 % mehr, Waffen brauchen 25 % weniger Material', ['indu']], ['Roboter', 'Fabriken bringen nochmals 10 % mehr'], ['Künstliche Intelligenz', 'Fabriken bringen nochmals 10 % mehr']]],
    ['bahn', 'Wirtschaft', 'Eisenbahn', 'net', 1, 0, 0.8, [['Stahlschienen', 'Züge bringen 8 % mehr'], ['Diesellok', 'Züge 8 % mehr, Truppen fahren auf Schienen schneller', ['heer2']], ['Güterzentrum', 'Züge bringen nochmals 8 % mehr'], ['Elektrolok', 'Züge bringen nochmals 8 % mehr'], ['Hochleistungsnetz', 'Züge bringen nochmals 8 % mehr']]],
    ['handel', 'Wirtschaft', 'Handel', 'port', 1, 0, 1, [['Handelsflotte', 'Häfen und Frachtflüge bringen 10 % mehr'], ['Container', 'Häfen und Frachtflüge nochmals 10 % mehr'], ['Freihandel', 'Häfen und Frachtflüge nochmals 10 % mehr'], ['Megafrachter', 'Häfen und Frachtflüge nochmals 10 % mehr'], ['Weltkonzern', 'Häfen und Frachtflüge nochmals 10 % mehr']]],
    ['stadt', 'Wirtschaft', 'Städte', 'city', 1, 0, 1, [['Strassennetz', 'Städte: 8 % mehr Steuern, 6 % mehr Platz für Truppen'], ['Infrastruktur', 'Dazu versorgen Städte im doppelten Umkreis', ['infra']], ['Hochhäuser', 'Nochmals 8 % mehr Steuern, 6 % mehr Platz'], ['Metropole', 'Nochmals 8 % mehr Steuern, 6 % mehr Platz'], ['Megacity', 'Nochmals 8 % mehr Steuern, 6 % mehr Platz']]],
    ['stoff', 'Wirtschaft', 'Rohstoffe', 'gold', 1, 0, 0.7, [['Grosse Lager', 'Doppelt so viel Platz für Öl, Stahl und Elektronik', ['lager']], ['Tiefbohrung', 'Fabriken in Gebieten bringen 8 % mehr'], ['Sparsame Motoren', 'Schiffe und Panzer brauchen 25 % weniger Öl', ['sprit']], ['Recycling', 'Produkte brauchen 25 % weniger Material'], ['Tiefseebergbau', 'Fabriken in Gebieten bringen nochmals 15 % mehr']]],
    ['angriff', 'Land', 'Angriff', 'sword', 1, 0, 1, [['Blitzkrieg', 'Truppen marschieren schneller, Stösse starten mit mehr Schwung', ['blitz']], ['Sturmtruppen', 'Deine Angriffe verlieren 5 % weniger Truppen'], ['Luftunterstützung', 'Nochmals 5 % weniger Verluste, nahe eigener Flugplätze 15 %', ['heer3a']], ['Panzerkeil', 'Nochmals 5 % weniger Verluste, Schwung hält 30 % länger', ['heer4']], ['Pioniere', 'Nochmals 5 %, Berge, Wald und Flüsse bremsen weniger', ['pionier']]]],
    ['wehr', 'Land', 'Verteidigung', 'defense', 1, 0, 1, [['Schützengräben', 'Eingegrabene Truppen halten viel besser', ['heer1']], ['Starke Grenzen', 'Angreifer verlieren 5 % mehr, Verteidigungsposten sind stärker', ['posten', 'tief']], ['Durchhaltewille', 'Dein Reich gibt später auf, Angreifer verlieren nochmals 5 % mehr', ['moral']], ['Kampfhubschrauber', 'Feinde kommen hinter deiner Front langsamer voran', ['heer3b']], ['Bunkerlinie', 'Eingegrabene Truppen halten am besten', ['heer5']]]],
    ['panzer', 'Land', 'Panzer', 'troops', 1, 1, 1, [['Sherman', 'Der Panzer vom Start'], ['Patton', 'Wirkt 12 % stärker, hält länger'], ['M60', 'Nochmals 12 % stärker, hält länger'], ['Abrams', 'Nochmals 12 % stärker, hält länger'], ['Abrams X', 'Nochmals 12 % stärker, hält länger']]],
    ['schutz', 'Land', 'Zivilschutz', 'bunker', 2, 0, 0.8, [['Schutzräume', 'Städte: halber Schaden durch Bomben (Ausbau der Stadt)', ['schutz']], ['Tiefbunker', 'Schutzräume lassen nur 30 % des Schadens durch', ['schutz2']], ['Sirenen', 'Bedrohte Städte evakuieren von selbst', ['zivil']]]],
    ['jaeger', 'Luft', 'Jäger', 'recon', 1, 1, 1, [['F-4 Phantom', 'Der Jäger vom Start'], ['F-16', 'Schneller, Raketen 12 % weiter'], ['F-15 Eagle', 'Nochmals schneller, Raketen nochmals weiter'], ['F-22 Raptor', 'Nochmals schneller, Raketen nochmals weiter'], ['F-47', 'Der beste Jäger der Welt']]],
    ['bomber', 'Luft', 'Bomber', 'bomber', 2, 0, 1.1, [['B-47', 'Bomber kaufen: Bomben auf Truppen und Gebäude', ['luft4']], ['B-52', 'Trifft 15 % härter, schneller'], ['B-1B Lancer', 'Nochmals härter und schneller'], ['Tu-160', 'Mit Störsender: die Flugabwehr sieht ihn später']]],
    ['tarnb', 'Luft', 'Tarnbomber', 'stealth', 4, 0, 1.3, [['F-117 Nighthawk', 'Tarnbomber kaufen: die Flugabwehr sieht ihn kaum', ['tarnb']], ['B-2 Spirit', 'Trifft 15 % härter, schneller'], ['B-21 Raider', 'Trägt eine Atombombe, sobald du sie erforscht hast']]],
    ['platz', 'Luft', 'Flugplätze', 'airfield', 2, 0, 0.8, [['Aufklärer', 'Aufklärungsflugzeuge kaufen', ['reco']], ['Luftbrücke', 'Eingekesselte Truppen nahe am Flugplatz hungern nicht', ['luftbr']], ['Luftbetankung', 'Flugplätze reichen 1.5-mal so weit', ['luft3']]]],
    ['zerst', 'See', 'Zerstörer', 'warship', 1, 1, 1, [['Fletcher', 'Der Zerstörer vom Start'], ['Forrest Sherman', 'Mit Sonar: findet U-Boote. Stärker und schneller'], ['Spruance', 'Mit Flugabwehr an Bord. Stärker und schneller'], ['Arleigh Burke', 'Nochmals stärker und schneller'], ['Zumwalt', 'Der beste Zerstörer der Welt']]],
    ['schlacht', 'See', 'Schlachtschiff', 'battleship', 1, 1, 1.1, [['Dreadnought', 'Das Schlachtschiff vom Start'], ['Bismarck', 'Mehr Panzer, härtere Granaten, schiesst weiter'], ['Yamato', 'Nochmals mehr Panzer, Kraft und Reichweite'], ['Iowa', 'Nochmals mehr Panzer, Kraft und Reichweite'], ['Arsenalschiff', 'Das stärkste Schiff der Welt']]],
    ['uboot', 'See', 'U-Boot', 'sub', 2, 0, 1, [['Typ VII', 'U-Boote bauen: unsichtbar, kapern Handelsschiffe', ['ub1']], ['Nautilus', 'Leiser: Sonar findet es erst ganz nah'], ['Los Angeles', 'Greift auch Kriegsschiffe an'], ['Ohio', 'Feuert selbst Marschflugkörper und Atomraketen', ['ub3']]]],
    ['traeger', 'See', 'Flugzeugträger', 'carrier', 3, 0, 1.3, [['Midway', 'Flugzeugträger bauen: ein Flugplatz auf See', ['traeger']], ['Nimitz', 'Hält mehr aus, Platz für ein Flugzeug mehr'], ['Gerald Ford', 'Hält nochmals mehr aus, nochmals ein Platz mehr']]],
    ['werft', 'See', 'Werften', 'port', 1, 0, 0.8, [['Trockendock', 'Kriegsschiffe kosten 15 % weniger', ['werft']], ['Landungsboote', 'Boote landen mit 1.25-mal so vielen Truppen', ['marinf']], ['Serienbau', 'Schiffe umrüsten kostet nur die Hälfte']]],
    ['cruise', 'Raketen', 'Marschflugkörper', 'cruise', 1, 0, 1, [['Tomahawk', 'Marschflugkörper abfeuern', ['rak1']], ['Tomahawk II', 'Fliegt 1.25-mal so weit', ['cruR']], ['Storm Shadow', 'Nimmt 35 % der Stufen, fliegt schneller', ['rakA1', 'cruS']], ['Taurus', 'Nimmt 50 % der Stufen', ['rakA2']], ['Hyperschall', 'Kaum abzufangen, nochmals schneller', ['hyper']]]],
    ['srbm', 'Raketen', 'Kurzstreckenrakete', 'srbm', 3, 0, 1, [['Iskander', 'Schnell, schwer abzufangen, kurze Reichweite', ['rak4']], ['Iskander-M', 'Fliegt 1.25-mal so weit', ['srbR']]]],
    ['atom', 'Raketen', 'Atomwaffen', 'atom', 4, 0, 1.3, [['Atombombe', 'Atombomben bauen', ['atom']], ['Schneller scharf', 'Atomwaffen sind 40 % schneller scharf', ['atomA']], ['Wasserstoffbombe', 'Wasserstoffbomben bauen', ['hydro']], ['MIRV', 'Viele Sprengköpfe auf einmal (ab Minute 60)', ['mirv']]]],
    ['flak', 'Raketen', 'Flugabwehr', 'sam', 1, 0, 1, [['Schneller Aufbau', 'Flugabwehr in der halben Zeit gebaut', ['abw1']], ['Doppelwerfer', 'Ein Schuss mehr pro Stufe', ['abw2']], ['Schnelle Raketen', 'Abfangraketen fliegen 1.3-mal so schnell', ['samS']], ['Weitreichend', 'Reicht 1.3-mal so weit', ['abw3b']], ['Iron Dome', 'Lädt 30 % schneller nach, nochmals ein Schuss mehr', ['abw4', 'abw3a']]]],
    ['abm', 'Raketen', 'Raketenabwehr', 'abm', 3, 0, 1.2, [['Patriot', 'Reicht 1.25-mal so weit', ['abmR']], ['THAAD', 'Fängt auch Wasserstoffbomben ab', ['abm4']], ['Arrow', 'Fängt einzelne MIRV-Sprengköpfe ab', ['abm5']]]],
    ['radar', 'Raketen', 'Aufklärung', 'radar', 1, 0, 0.8, [['Radar', 'Radarstationen bauen', ['auf1']], ['Grosser Schirm', 'Radare sehen 1.5-mal so weit, Spione bleiben doppelt so lange', ['auf2', 'radB', 'spy2']], ['Enttarnung', 'Radare zeigen getarnte Gebäude', ['auf3']], ['Frühwarnung', 'Raketen siehst du im dreifachen Radarkreis', ['auf4']], ['Satellit', 'Jeder Raketenstart auf der Welt ist zu sehen', ['auf5']]]]
  ];
  G.LINE_GROUPS = ['Wirtschaft', 'Land', 'Luft', 'See', 'Raketen'];
  const LINE = G.LINE = Object.create(null), OLD = Object.create(null), TECH = G.TECH_BY;
  G.TECH_ECO = [];                                 // every level that can be researched, as one entry (src/04c_lang.js)
  G.LINES = L_.map(function (e) {
    const l = LINE[e[0]] = { id: e[0], br: e[1], name: e[2], icon: e[3], free: e[5], steps: [] };
    e[7].forEach(function (s, i) {
      const t = { id: 'L' + e[0] + (i + 1), br: e[1], tier: Math.min(5, e[4] + i), name: s[0], what: s[1], needs: i > e[5] ? ['L' + e[0] + i] : [], or: '', w: e[6], re: 1, line: e[0], lv: i + 1, gives: s[2] || [] };
      l.steps.push(t);
      for (const k of t.gives) OLD[k] = t.id;
      if (i < e[5]) return;                        // owned from the start
      TECH[t.id] = t; G.TECH_ECO.push(t);
    });
    return l;
  });
  G.ecoNeeds = function (t) { return t.needs; };
  // what p has to research for a step of the old tree (the game asks for those), as text
  G.needName = function (g, id) { const t = g.eco && OLD[id] ? TECH[OLD[id]] : TECH[id]; return t.line ? t.name + ' (' + LINE[t.line].name + ' Stufe ' + t.lv + ')' : t.name; };
  // the level of a line p has
  Game.prototype.lineLv = function (p, id) {
    const l = LINE[id]; let n = l.free;
    if (p.tech) while (n < l.steps.length && p.tech['L' + id + (n + 1)] === 1) n++;
    return n;
  };
  const why0 = Game.prototype.techWhy, done0 = Game.prototype.techDone, cost0 = Game.prototype.techCost;
  Game.prototype.techWhy = function (p, id) {
    if (!this.eco) return why0.call(this, p, id);
    const t = TECH[OLD[id] || id];
    if (!t || !t.line) return 'Gibt es nicht';
    return why0.call(this, p, t.id);
  };
  // an order under the old name of a technology means the level that opens it: no way around the lines
  const res0 = Game.prototype.research, enq0 = Game.prototype.enqueue;
  Game.prototype.research = function (p, id, tile) { return res0.call(this, p, this.eco && OLD[id] || id, tile); };
  Game.prototype.enqueue = function (p, id) { return enq0.call(this, p, this.eco && OLD[id] || id); };
  Game.prototype.techCost = function (id) { return cost0.call(this, this.eco && OLD[id] ? OLD[id] : id); };
  Game.prototype.techDone = function (p, id) {
    const t = TECH[id];
    if (!this.eco || !t || !t.line) return done0.call(this, p, id);
    const tech = p.tech || (p.tech = {});
    tech[id] = 1; for (const k of t.gives) tech[k] = 1;
    if (p.lab) for (let i = p.lab.length - 1; i >= 0; i--) if (p.lab[i].id === id) p.lab.splice(i, 1);
    if (p === this.human) this.say('Erforscht: ' + t.name + (MODEL[t.line] && t.lv > 1 ? '. Neue baust du schon so, alte rüstest du um' : ''), 'good');
    if (t.line === 'flak') for (const u of p.units) if (u.type === UT.SAM) this.samSlots(u);
  };
  // everything researched (the option «Alle Forschung», tests)
  G.allLines = function (tech) { for (const t of G.TECH_ECO) { tech[t.id] = 1; for (const k of t.gives) tech[k] = 1; } return tech; };
  Game.prototype.techGold = function (p, id) {
    const t = TECH[id]; let n = 0;
    for (const q of this.players) if (q && q !== p && q.alive && q.type !== PT.BOT && this.has(q, id)) n++;
    return Math.round(S_.gold[t.tier - 1] * t.w * Math.max(W_.techMin, 1 - W_.techLess * n) / 10000) * 10000;
  };

  // ---------- what the passive lines give ----------
  Game.prototype.fabMul = function (p) { return 1 + S_.fab * this.lineLv(p, 'indu'); };
  Game.prototype.railMul = function (p) { return 1 + S_.rail * this.lineLv(p, 'bahn'); };
  Game.prototype.siteMul = function (p) { const n = this.lineLv(p, 'stoff'); return 1 + (n > 1 ? 0.08 : 0) + (n > 4 ? 0.15 : 0); };
  Game.prototype.seaMul = function (p) { return 1 + S_.sea * this.lineLv(p, 'handel'); };
  Game.prototype.ecoMul = function (p) { return 1 + S_.city * this.lineLv(p, 'stadt'); };           // taxes of the cities
  Game.prototype.roomMul = function (p) { return 1 + S_.room * this.lineLv(p, 'stadt'); };
  Game.prototype.strike = function (a, t) { return (1 - S_.loss * Math.max(0, this.lineLv(a, 'angriff') - 1)) * (1 + S_.wall * Math.max(0, Math.min(2, this.lineLv(t, 'wehr') - 1))); };

  // ---------- models ----------
  const SHIPS = ['zerst', 'schlacht', 'uboot', 'traeger'], AIR = { 23: 'bomber', 24: 'tarnb', 26: 'jaeger' }, MODEL = { panzer: 1, jaeger: 1, bomber: 1, tarnb: 1, zerst: 1, schlacht: 1, uboot: 1, traeger: 1 };
  G.isModel = function (line) { return !!MODEL[line]; };
  G.modelLine = function (type, cls) { return type === UT.WARSHIP ? SHIPS[cls || 0] || '' : type === 'tank' ? 'panzer' : AIR[type] || ''; };
  G.modelName = function (line, mk) { const l = LINE[line]; return l ? l.steps[within((mk || 1) - 1, 0, l.steps.length - 1)].name : ''; };
  Game.prototype.bestMk = function (p, type, cls) { const l = G.modelLine(type, cls); return l ? Math.max(1, this.lineLv(p, l)) : 1; };
  G.mkCost = function (mk) { return 1 + S_.cost * ((mk || 1) - 1); };
  // The model of a kind of plane on a field: one per kind. A field without such planes takes the newest.
  Game.prototype.fieldMk = function (u, type) {
    const have = (u.air && u.air[type] | 0) + (u.airOut | 0);
    return have && u.amk && u.amk[type] || this.bestMk(u.owner, type);
  };
  Game.prototype.tankMk = function (p) { return (p.tank || 0) >= 0.5 && p.tmk || this.bestMk(p, 'tank'); };
  // n planes of model mk join those on u: the model of the lot is the mean, rounded down
  Game.prototype.joinMk = function (u, type, mk, n) {
    const a = u.amk || (u.amk = {}), have = u.air[type] | 0;
    a[type] = have ? Math.floor(((a[type] || 1) * have + mk * n) / (have + n)) : mk;
  };
  const ABLE = { sonar: 2, mar4: 3, ub2: 2, ubsonar: 3, ub3: 4, bombT: 4, tarnA: 3 };
  // can unit u do that: by its model with the new economy, else by the research of its owner
  Game.prototype.can = function (u, id) { return this.eco ? (u.mk || 1) >= ABLE[id] : this.has(u.owner, id); };
  const full0 = Game.prototype.shipFull, pace0 = Game.prototype.shipSpeed, sub0 = Game.prototype.subCan;
  Game.prototype.shipFull = function (u) { return full0.call(this, u) * (this.eco ? 1 + S_.hp * ((u.mk || 1) - 1) : 1); };
  Game.prototype.shipSpeed = function (u) { return pace0.call(this, u) * (this.eco ? 1 + S_.speed * ((u.mk || 1) - 1) : 1); };
  Game.prototype.subCan = function (p, type, u) { return sub0.call(this, p, type) && (!this.eco || !u || this.can(u, 'ub3')); };
  Game.prototype.mkMul = function (u, k) { return this.eco ? 1 + S_[k] * ((u.mk || 1) - 1) : 1; };
  Game.prototype.modelBase = function (type, cls) { return type === 'tank' ? W_.tank : type === UT.WARSHIP ? W_.ship[cls || 0] : W_.plane[type]; };
  // Refit: what it costs to bring all of one kind on a field (or a ship, or all tanks) to the newest model: {n, from, to, cost}
  Game.prototype.refitAsk = function (p, u, type) {
    let n = 1, from, cls = 0;
    if (type === 'tank') { n = Math.ceil(p.tank || 0); from = p.tmk || 1; }
    else if (!u) return null;
    else if (u.type === UT.WARSHIP && !type) { cls = u.cls || 0; type = UT.WARSHIP; from = u.mk || 1; }
    else { n = u.air ? u.air[type] | 0 : 0; from = u.amk && u.amk[type] || 1; }
    const to = this.bestMk(p, type, cls);
    if (!(n > 0) || to <= from) return null;
    const base = this.modelBase(type, cls) * S_.cost * (to - from) * n * S_.refit * (type === UT.WARSHIP && this.lineLv(p, 'werft') > 2 ? 0.5 : 1), mat = G.matOf(type, cls);
    return { n: n, from: from, to: to, base: base, mat: mat, cost: this.ecoPrice(p, base, mat), line: G.modelLine(type, cls) };
  };
  Game.prototype.nearYard = function (p, u) { const r = S_.yard * this.S * (this.reach || 1); for (const v of p.units) if (v.type === UT.PORT && v.built && (v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y) <= r * r) return true; return false; };
  Game.prototype.refit = function (p, id, type) {
    let u = null; if (type !== 'tank') { for (const v of p.units) if (v.id === id) u = v; if (!u) return 'Nicht möglich'; }
    if (type && type !== 'tank' && (!G.isField(u) || !AIR[type])) return 'Nicht möglich';
    if (!type && u.type !== UT.WARSHIP) return 'Nicht möglich';
    const a = this.refitAsk(p, u, type);
    if (!a) return 'Schon das neuste Modell';
    if (!type && !this.nearYard(p, u)) return 'Zum Umrüsten muss das Schiff bei einem eigenen Hafen sein';
    if (p.gold < a.cost) return 'Zu wenig Gold';
    this.ecoPrice(p, a.base, a.mat, true); this.spend(p, 'arms', a.cost);
    if (type === 'tank') p.tmk = a.to;
    else if (type) (u.amk || (u.amk = {}))[type] = a.to;
    else { const k = u.hp / this.shipFull(u); u.mk = a.to; u.hp = this.shipFull(u) * k; }
    return '';
  };

  // ---------- products ----------
  // mat: the material it is made of ('' none); names: the finer ones a higher factory makes
  const PROD = G.PROD = {
    ware: { mat: '', names: ['Einfache Waren', 'Gute Waren', 'Markenwaren'], what: 'Braucht nichts, bringt wenig' },
    auto: { mat: 'stahl', names: ['Autos', 'Sportwagen', 'Elektroautos'], what: 'Aus Stahl' },
    geraet: { mat: 'elek', names: ['Radios', 'Fernseher', 'Handys'], what: 'Aus Elektronik' },
    plast: { mat: 'oel', names: ['Kunststoff', 'Medikamente', 'Hightech-Stoffe'], what: 'Aus Öl' },
    panzer: { mat: 'stahl', names: ['Panzer', 'Panzer', 'Panzer'], what: 'Baut von selbst Panzer, 20 % billiger als gekauft' }
  };
  G.PRODS = ['ware', 'auto', 'geraet', 'plast', 'panzer'];
  const SOLD = ['auto', 'geraet', 'plast'];
  const LOOK = { auto: ['Autos', '#c94f3d'], geraet: ['Geräte', '#3f7fd0'], plast: ['Kunststoff', '#3a9a6a'], panzer: ['Panzer', '#6b7443'], ware: ['Waren', '#b98a4a'] };
  for (const k in LOOK) G.GOOD[k] = { name: LOOK[k][0], col: LOOK[k][1], what: PROD[k].what, icon: k };
  const init0 = Game.prototype.ecoInit;
  Game.prototype.ecoInit = function () { init0.call(this); this.prP = { auto: 1, geraet: 1, plast: 1 }; this.prS = { auto: 0, geraet: 0, plast: 0 }; };
  // 0 to 5: how known the brand of p is; every realm grows better at what it makes a lot of
  Game.prototype.brandOf = function (p, k) { const b = p.brand && p.brand[k] || 0; let n = 0; while (n < 5 && b >= S_.brand[n]) n++; return n; };
  G.prodName = function (k, lv) { const n = PROD[k].names; return n[lv >= S_.fine[1] ? 2 : lv >= S_.fine[0] ? 1 : 0]; };
  // what the factory works on: 'raw' (the good of its area) or a product
  Game.prototype.prodOf = function (u) { const k = u.prod || 'raw'; return k === 'raw' ? (u.site >= 0 ? 'raw' : 'ware') : k; };
  // One factory: value of what it makes a minute, and the material it takes (value at the usual price). f: from prodPlan
  const PL = { out: 0, need: 0, mat: '' };
  Game.prototype.prodPlan = function (p, k, lv, opt, base) {
    const d = PROD[k], fine = 1 + S_.fineUp * (lv >= S_.fine[1] ? 2 : lv >= S_.fine[0] ? 1 : 0), o = lv >= S_.opt ? opt : '';
    let v = lv * W_.fab * base * fine * (o === 'band' ? 1 + S_.band : 1);
    PL.mat = d.mat; PL.need = d.mat ? v * S_.need * (o === 'spar' ? 1 - S_.spar : 1) * (this.lineLv(p, 'stoff') > 3 ? 0.75 : 1) : 0;
    if (d.mat) v *= k === 'panzer' ? 1.6 : S_.out * this.prP[k] * (1 + S_.brandUp * this.brandOf(p, k));
    PL.out = v;
    return PL;
  };
  // the gold a minute that product k would leave p in factory u, material taken off at what it is worth
  Game.prototype.prodNet = function (p, k, lv, opt) {
    const q = this.prodPlan(p, k, lv, opt, this.fabMul(p) * this.railMul(p)); if (!q.mat) return q.out;
    const f = p.fl, own = f && f[q.mat] > f['u' + q.mat];
    return q.out - q.need * this.mkP[q.mat] * (own ? W_.sell : W_.buy);
  };
  Game.prototype.setProd = function (p, id, k, opt) {
    let u = null; for (const v of p.units) if (v.id === id && v.type === UT.FACTORY) u = v;
    if (!u || !u.built) return 'Keine eigene Fabrik';
    if (opt !== undefined) {
      if (opt !== '' && opt !== 'band' && opt !== 'spar') return 'Nicht möglich';
      if (u.level < S_.opt) return 'Erst ab Fabrikstufe ' + S_.opt;
      u.opt = opt; return '';
    }
    if (k !== 'raw' && G.PRODS.indexOf(k) < 0) return 'Nicht möglich';
    if (k === 'raw' && !(u.site >= 0)) return 'Diese Fabrik steht in keinem Gebiet';
    if (k !== 'raw' && k !== 'ware' && u.level < S_.prodLv) return 'Erst ab Fabrikstufe ' + S_.prodLv;
    if (this.prodOf(u) !== k) u.acc = 0;
    u.prod = k;
    return '';
  };
  // One second of a factory that makes a product (from ecoSecond, src/04d_welt.js): the value made, material paid
  Game.prototype.prodMake = function (p, u, k, base, per) {
    const q = this.prodPlan(p, k, u.level, u.opt, base); let v = q.out * per, need = q.need * per;
    if (need > 0) {
      const st = p.st, own = Math.min(need, st[q.mat]), rest = (need - own) * this.mkP[q.mat] * W_.buy;
      if (rest > 0 && p.gold < rest) { v = u.level * W_.fab * base * per * 0.5; need = 0; }        // no material, no money: it crawls
      else { st[q.mat] -= own; this.mkD[q.mat] += need; p.fl['u' + q.mat] += need * 0.6; if (rest > 0) this.spend(p, 'buy', rest); }
    }
    if (k === 'panzer') {
      u.tk = (u.tk || 0) + v; u.make = v / per; u.acc = 0;
      const c = W_.tank * G.mkCost(this.tankMk(p)) * 0.8;
      if (u.tk >= c) { if ((p.tank || 0) + 1 <= this.tankRoom(p)) { if (!(p.tank >= 0.5)) p.tmk = this.bestMk(p, 'tank'); u.tk -= c; p.tank = (p.tank || 0) + 1; } else { u.tk = c; this.earn(p, 'prod', v * 0.5); } }
      return 0;
    }
    if (SOLD.indexOf(k) >= 0) { this.prS[k] += v; const b = p.brand || (p.brand = {}); b[k] = (b[k] || 0) + v; }
    return v;
  };
  // the price of a product falls when the whole world makes the same one
  const market0 = Game.prototype.ecoMarket;
  Game.prototype.ecoMarket = function () {
    market0.call(this);
    let all = 3e7; for (const k of SOLD) all += this.prS[k];
    for (const k of SOLD) { const goal = within(1.5 - 1.5 * (this.prS[k] + 1e7) / all, 0.7, 1.4); this.prP[k] = Math.round((this.prP[k] + (goal - this.prP[k]) * 0.08) * 1000) / 1000; this.prS[k] *= 0.9; }
  };

  // ---------- nations ----------
  const NAT = [['Wirtschaft', 'Land', 'Raketen', 'Luft', 'See'], ['Wirtschaft', 'Raketen', 'Luft', 'Land', 'See'], ['Wirtschaft', 'See', 'Luft', 'Raketen', 'Land']];
  // Every 10 s a step, if they can pay it: the lowest open level first, among them what fits the kind of nation and
  // what the units it has can use
  Game.prototype.ecoNationTech = function (p) {
    if ((((this.ticks / 10) | 0) + p.id) % 10) return;
    const order = NAT[this.natKind(p)], sea = p.cnt[UT.PORT] > 0; let best = null, bs = -1e9;
    for (const l of G.LINES) {
      if (l.br === 'See' && !sea) continue;
      const n = this.lineLv(p, l.id); if (n >= l.steps.length) continue;
      const t = l.steps[n]; if (this.techWhy(p, t.id)) continue;
      const s = -10 * t.tier - 2.5 * order.indexOf(l.br) - ((p.id * 7 + l.steps.length * 3 + l.name.length) % 9) - 3 * t.w;
      if (s > bs) { bs = s; best = t; }
    }
    if (!best || p.gold < this.techGold(p, best.id) * 1.6) return;
    this.techPay(p, best.id); this.techDone(p, best.id);
  };
  // the best product for each factory, looked at now and then; a change has to be worth it
  Game.prototype.aiProds = function (p) {
    for (const u of p.units) {
      if (u.type !== UT.FACTORY || !u.built || u.level < S_.prodLv) continue;
      const now = this.prodOf(u); if (now === 'raw') continue;
      if (u.level >= S_.opt && !u.opt) u.opt = u.id % 2 ? 'band' : 'spar';
      let b = 'ware', bn = this.prodNet(p, 'ware', u.level, u.opt);
      for (const k of SOLD) { const n = this.prodNet(p, k, u.level, u.opt) * (k === now ? 1.2 : 1); if (n > bn) { bn = n; b = k; } }
      if (b !== now) this.setProd(p, u.id, b);
    }
  };
  // the refit that brings most for its price, up to `gold`
  Game.prototype.aiRefit = function (p, gold) {
    const t = (p.tank || 0) >= 1 ? this.refitAsk(p, null, 'tank') : null;
    if (t && t.cost <= gold) return this.refit(p, 0, 'tank') === '';
    for (const u of p.units) {
      if (u.type === UT.WARSHIP && u.cls < 4) { const a = this.refitAsk(p, u); if (a && a.cost <= gold && this.nearYard(p, u)) return this.refit(p, u.id) === ''; }
      if (u.air && G.isField(u)) for (const k in AIR) { const a = this.refitAsk(p, u, +k); if (a && a.cost <= gold) return this.refit(p, u.id, +k) === ''; }
    }
    return false;
  };
})(globalThis.G = globalThis.G || {});
