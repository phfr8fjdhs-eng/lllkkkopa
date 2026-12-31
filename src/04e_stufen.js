(function (G) {
  'use strict';
  // «Rework»: research in lines, models of units, products of factories (26.12.2026, doku/welt.md, «Forschung und Modelle»).
  // Only with game.eco, as src/04d_welt.js, which it builds on.
  //   lines     G.LINES: every subject is one line of up to five levels, one after the other (no tree)
  //   models    fighters, bombers, ships and tanks have a model (u.mk, 1 to 5). Research opens the next model; what is
  //             built from then on has it, what is there already is refitted for gold at its airfield, port or factory
  //   products  a factory makes what its owner picks (u.prod), goods, Technik out of steel and gold, or tanks
  const Math = G.M, Game = G.Game, UT = G.UT, PT = G.PT, W_ = G.WELT, within = G.within;
  const S_ = G.STUFEN = {
    gold: [6e6, 40e6, 200e6, 750e6, 2.5e9],      // the price of a level by its tier, times the line's w
    time: [80, 130, 190, 240, 300],                // points a level takes by its tier, times w (G.LANG.tierCost without «Rework»)
    refit: 1.1,                                    // refitting costs the difference between the two models x refit
    // the three lines every income hangs on (30.12.2026, the great investments are gone, what they gave is here now): what
    // each level adds, times the one before
    grow: [0.25, 0.4, 0.6, 0.8, 1.1],
    room: 0.06, rail: 0.08, mat: 0.08, arms: 0.05,   // what a level of a passive line gives
    loss: 0.05, wall: 0.05,                        // attack and defence: own losses, losses of the attacker
    hp: 0.2, dmg: 0.15, speed: 0.06, reach: 0.08, aam: 0.12, bomb: 0.15, tank: 0.12,   // what a model has over the one before
    // Chips from a factory (30.12.2026: few, and not everywhere alike): the steel and gold it takes of its work, what comes
    // out: anywhere, with steel or gold at hand, with both (on its line, or an own area of each within `near` tiles x S).
    // Larger factories and richer economies make more, but less and less (lvUp; the root of what research gives)
    need: 0.4, goldIn: 0.2, out: [0.6, 1.2, 2.6], near: 95, lvUp: 0.7,
    prodLv: 2, fine: [6, 10], fineUp: 0.25,        // from which level a factory makes products; from which it works better, and how much
    nat: 0.33,                                     // a nation's share of the income for research
    opt: 4, band: 0.25, spar: 0.45,                // from which level a factory can be set up: more output, or less material
    yard: 30                                       // how near a port (tiles x S) a ship is refitted
  };
  // [id, area, name, sign, first tier, owned from the start, weight of the price, [[name, what it does, what it opens], …],
  //  {n: what the first level needs besides, or: only one of these, vs: what the line helps against, buy: where it is bought}]
  // Plan 8 (26.12.2026): the lines are the branches of one big tree now, five areas, each a screen of its own (src/07f_baum.js).
  const L_ = [
    ['indu', 'Wirtschaft', 'Industrie', 'factory', 1, 0, 1.5, [['Dampf', 'Fabriken bringen 25 % mehr'], ['Fliessband', 'Fabriken bringen nochmals 40 % mehr'], ['Rüstungswerke', 'Fabriken nochmals 60 % mehr, Waffen brauchen 25 % weniger Material', ['indu']], ['Roboter', 'Fabriken bringen nochmals 80 % mehr'], ['Künstliche Intelligenz', 'Fabriken bringen nochmals 110 % mehr']]],
    ['bahn', 'Wirtschaft', 'Eisenbahn', 'net', 1, 0, 0.8, [['Stahlschienen', 'Züge bringen 8 % mehr'], ['Diesellok', 'Züge 8 % mehr, Truppen fahren auf Schienen schneller', ['heer2']], ['Güterzentrum', 'Züge bringen nochmals 8 % mehr'], ['Elektrolok', 'Züge bringen nochmals 8 % mehr'], ['Hochleistungsnetz', 'Züge bringen nochmals 8 % mehr']]],
    ['handel', 'Wirtschaft', 'Handel', 'port', 1, 0, 1.5, [['Handelsflotte', 'Häfen und Frachtflüge bringen 25 % mehr'], ['Container', 'Häfen und Frachtflüge nochmals 40 % mehr'], ['Freihandel', 'Häfen und Frachtflüge nochmals 60 % mehr'], ['Megafrachter', 'Häfen und Frachtflüge nochmals 80 % mehr'], ['Weltkonzern', 'Häfen und Frachtflüge nochmals 110 % mehr']]],
    ['stadt', 'Wirtschaft', 'Städte', 'city', 1, 0, 1.5, [['Strassennetz', 'Städte: 25 % mehr Steuern, 6 % mehr Platz für Truppen'], ['Infrastruktur', 'Nochmals 40 % mehr Steuern, 6 % mehr Platz, Städte versorgen im doppelten Umkreis', ['infra']], ['Hochhäuser', 'Nochmals 60 % mehr Steuern, 6 % mehr Platz'], ['Metropole', 'Nochmals 80 % mehr Steuern, 6 % mehr Platz'], ['Megacity', 'Nochmals 110 % mehr Steuern, 6 % mehr Platz']]],
    ['stoff', 'Wirtschaft', 'Rohstoffe', 'gold', 1, 0, 0.7, [['Grosse Lager', 'Doppelt so viel Platz in allen Lagern', ['lager']], ['Tiefbohrung', 'Fabriken in Gebieten bringen 8 % mehr'], ['Sparsame Motoren', 'Schiffe brauchen 25 % weniger Öl', ['sprit']], ['Recycling', 'Fabriken brauchen 25 % weniger Material'], ['Tiefseebergbau', 'Fabriken in Gebieten bringen nochmals 15 % mehr']]],
    ['angriff', 'Land', 'Angriff', 'sword', 1, 0, 1, [['Blitzkrieg', 'Truppen marschieren schneller, Stösse starten mit mehr Schwung', ['blitz']], ['Sturmtruppen', 'Deine Angriffe verlieren 5 % weniger Truppen'], ['Luftunterstützung', 'Nochmals 5 % weniger Verluste, nahe eigener Flugplätze 15 %', ['heer3a']], ['Panzerkeil', 'Nochmals 5 % weniger Verluste, Schwung hält 30 % länger', ['heer4']], ['Pioniere', 'Nochmals 5 %, Berge, Wald und Flüsse bremsen weniger', ['pionier']]]],
    ['wehr', 'Land', 'Verteidigung', 'defense', 1, 0, 1, [['Stacheldraht', 'Gezeichnete Gräben halten 15 % besser', ['heer1']], ['Minenfelder', 'Angreifer verlieren 5 % mehr, Verteidigungsposten sind stärker', ['posten', 'tief']], ['Durchhaltewille', 'Dein Reich gibt später auf, Angreifer verlieren nochmals 5 % mehr', ['moral']], ['Kampfhub\u00ADschrauber', 'Feinde kommen hinter deiner Front langsamer voran', ['heer3b']], ['Bunkerlinie', 'Gräben halten nochmals 15 % besser, Bomben schaden ihnen nur halb', ['heer5']]], { vs: 'Angriffe an Land', buy: 'Verteidigung zeichnen (Knopf «Graben»)' }],
    ['panzer', 'Land', 'Panzer', 'troops', 1, 1, 1, [['Sherman', 'Der Panzer vom Start'], ['Patton', 'Wirkt 12 % stärker, hält länger'], ['M60', 'Nochmals 12 % stärker, hält länger'], ['Abrams', 'Nochmals 12 % stärker, hält länger'], ['Abrams X', 'Nochmals 12 % stärker, hält länger']]],
    ['schutz', 'Land', 'Zivilschutz', 'bunker', 2, 0, 0.8, [['Schutzräume', 'Städte: halber Schaden durch Bomben (Ausbau der Stadt)', ['schutz']], ['Tiefbunker', 'Schutzräume lassen nur 30 % des Schadens durch', ['schutz2']], ['Sirenen', 'Bedrohte Städte evakuieren von selbst', ['zivil']]]],
    ['jaeger', 'Luft', 'Jäger', 'recon', 1, 1, 1, [['F-4 Phantom', G.JAGD ? 'Der Jäger vom Start: schnell, aber träge in Kurven' : 'Der Jet vom Start: greift Schiffe an, Gebäude mit «Fernangriff»'], ['F-16', G.JAGD ? 'Der wendigste im Luftkampf, fliegt aber 10 % weniger weit' : 'Fliegt 10 % weiter und schneller'], ['F-15 Eagle', G.JAGD ? 'Fliegt 50 % weiter als der F-16, Raketen reichen weiter' : 'Trägt am meisten und trifft auch tief im Land'], ['F-22 Raptor', 'Schnell und wendig, reicht fast so weit wie der F-15'], ['F-47', G.JAGD ? 'Fliegt am weitesten von allen und gewinnt fast jeden Luftkampf' : 'Fliegt am weitesten von allen']]],
    ['bomber', 'Luft', 'Bomber', 'bomber', 2, 0, 1.1, [['B-47', 'Bomber kaufen: Bomben auf Truppen und Gebäude. Dazu Streubomben gegen Truppen an der Front', ['luft4']], ['B-52', 'Fliegt weiter als jeder andere Bomber und trägt auch Atombomben'], ['B-1B Lancer', 'Trägt mehr Bomben, schneller'], ['Tu-160', 'Trägt am meisten, auch Wasserstoffbomben. Mit Störsender: die Flugabwehr sieht ihn später']]],
    ['tarnb', 'Luft', 'Tarnflugzeuge', 'stealth', 3, 0, 1.3, [['F-117 Nighthawk', 'Tarnjet für Bodenziele kaufen: wenige Bomben, aber die Flugabwehr sieht ihn kaum', ['tarnb']], ['B-2 Spirit', 'Grosser Tarnbomber: fliegt doppelt so weit, trägt doppelt so viel'], ['B-21 Raider', 'Trägt auch Atom- und Wasserstoffbomben. Alte Radare sehen ihn gar nicht']]],
    ['platz', 'Luft', 'Flugplätze', 'airfield', 2, 0, 0.8, [['Aufklärer', 'Aufklärungsflugzeuge kaufen', ['reco']], ['Luftbrücke', 'Eingekesselte Truppen nahe am Flugplatz hungern nicht', ['luftbr']], ['Luftbetankung', 'Flugplätze reichen 1.5-mal so weit', ['luft3']]]],
    ['zerst', 'See', 'Zerstörer', 'warship', 1, 1, 1, [['Fletcher', 'Der Zerstörer vom Start'], ['Forrest Sherman', 'Mit Sonar: findet U-Boote. Stärker und schneller'], ['Spruance', 'Nochmals stärker und schneller'], ['Arleigh Burke', 'Nochmals stärker und schneller'], ['Zumwalt', 'Der beste Zerstörer der Welt']]],
    ['schlacht', 'See', 'Schlachtschiff', 'battleship', 1, 1, 1.1, [['Dreadnought', 'Das Schlachtschiff vom Start'], ['Bismarck', 'Mehr Panzer, härtere Granaten, schiesst weiter'], ['Yamato', 'Nochmals mehr Panzer, Kraft und Reichweite'], ['Iowa', 'Nochmals mehr Panzer, Kraft und Reichweite'], ['Arsenalschiff', 'Das stärkste Schiff der Welt']]],
    ['uboot', 'See', 'U-Boot', 'sub', 2, 0, 1, [['Typ VII', 'U-Boote bauen: unsichtbar, kapern Handelsschiffe', ['ub1']], ['Nautilus', 'Leiser: Sonar findet es erst ganz nah'], ['Los Angeles', 'Greift auch Kriegsschiffe an'], ['Ohio', 'Hält mehr aus, noch leiser und schneller']]],
    ['traeger', 'See', 'Flugzeugträger', 'carrier', 3, 0, 1.3, [['Midway', 'Flugzeugträger bauen: ein Flugplatz auf See', ['traeger']], ['Nimitz', 'Hält mehr aus, Platz für ein Flugzeug mehr'], ['Gerald Ford', 'Hält nochmals mehr aus, nochmals ein Platz mehr']]],
    ['werft', 'See', 'Werften', 'port', 1, 0, 0.8, [['Trockendock', 'Kriegsschiffe kosten 15 % weniger', ['werft']], ['Landungsboote', 'Boote landen mit 1.25-mal so vielen Truppen', ['marinf']], ['Serienbau', 'Schiffe umrüsten kostet nur die Hälfte']]],
    ['cruise', 'Raketen', 'Marschflugkörper', 'cruise', 1, 0, 1, [['Tomahawk', 'Marschflugkörper abfeuern', ['rak1']], ['Tomahawk II', 'Fliegt 1.25-mal so weit', ['cruR']], ['Storm Shadow', 'Nimmt 35 % der Stufen, fliegt schneller', ['rakA1', 'cruS']], ['Taurus', 'Nimmt 50 % der Stufen', ['rakA2']], ['Hyperschall', 'Kaum abzufangen, nochmals schneller', ['hyper']]]],
    ['srbm', 'Raketen', 'Kurzstreckenrakete', 'srbm', 3, 0, 1, [['Iskander', 'Schnell, schwer abzufangen, kurze Reichweite', ['rak4']], ['Iskander-M', 'Fliegt 1.25-mal so weit', ['srbR']]]],
    ['atom', 'Raketen', 'Atomwaffen', 'atom', 4, 0, 1.3, [['Atombombe', 'Atombomben bauen', ['atom']], ['Schneller scharf', 'Atomwaffen sind 40 % schneller scharf', ['atomA']], ['Wasserstoffbombe', 'Wasserstoffbomben bauen', ['hydro']], ['MIRV', 'Viele Sprengköpfe auf einmal', ['mirv']]]],
    ['flak', 'Raketen', 'Flugabwehr', 'sam', 1, 0, 1, [['Schneller Aufbau', 'Flugabwehr in der halben Zeit gebaut', ['abw1']], ['Doppelwerfer', '25 % mehr Raketen im Magazin, führt eine mehr zugleich', ['abw2']], ['Schnelle Raketen', 'Abfangraketen fliegen 1.3-mal so schnell', ['samS']], ['Weitreichend', 'Reicht 1.3-mal so weit', ['abw3b']], ['Iron Dome', 'Lädt 30 % schneller nach, nochmals 25 % mehr Raketen', ['abw4', 'abw3a']]]],
    ['abm', 'Raketen', 'Raketenabwehr', 'abm', 3, 0, 1.2, [['Patriot', 'Reicht 1.25-mal so weit', ['abmR']], ['THAAD', 'Fängt auch Wasserstoffbomben ab', ['abm4']], ['Arrow', 'Fängt einzelne MIRV-Sprengköpfe ab', ['abm5']]]],
    ['radar', 'Raketen', 'Aufklärung', 'radar', 1, 0, 0.8, [['Radar', 'Radar bauen: sieht weit, übers Meer fast doppelt, und die Flugabwehr darin reicht 25 % weiter. Meldet auch, wenn ein Nachbar Truppen gegen dich sammelt', ['auf1']], ['Grosser Schirm', 'Radare sehen 1.5-mal so weit. Neu: das Radarschiff, es schaut vom Meer ins Land. Spione bleiben doppelt so lange', ['auf2', 'radB', 'spy2']], ['Frühwarnung', 'Raketen siehst du im dreifachen Radarkreis', ['auf4']], ['Satellit', 'Du siehst jeden Raketenstart auf der Welt. Dein Radar sieht auch Tarnflugzeuge: die Abwehr trifft sie wieder', ['auf5', 'auf3'], 2]]],
    // ---------- plan 8: the side branches ----------
    ['raff', 'Wirtschaft', 'Öl', 'gold', 2, 0, 0.7, [['Raffinerie', 'Fabriken in Ölgebieten bringen 25 % mehr'], ['Fracking', 'Nochmals 25 % mehr Öl']], { n: ['Lstoff1'], vs: 'Ölmangel im Krieg' }],
    ['huette', 'Wirtschaft', 'Stahl', 'gold', 2, 0, 0.7, [['Hochofen', 'Fabriken in Stahlgebieten bringen 25 % mehr'], ['Elektrostahl', 'Nochmals 25 % mehr Stahl']], { n: ['Lindu1'], vs: 'teure Schiffe' }],
    ['chip', 'Wirtschaft', 'Chips', 'gold', 3, 0, 0.8, [['Chipwerk', 'Fabriken machen 25 % mehr Chips'], ['Nanochips', 'Nochmals 25 % mehr Chips']], { n: ['Lindu2'], vs: 'teure Flugzeuge und Raketen' }],
    ['repar', 'Wirtschaft', 'Aufbau', 'hammer', 2, 0, 0.6, [['Bautrupps', 'Städte reparieren kostet nur die Hälfte'], ['Schnellgleise', 'Zerbombte Gleise fahren nach einem Drittel der Zeit wieder']], { n: ['Lstadt1'], vs: 'Bomben auf Städte und Gleise', buy: 'Reparieren: auf die Stadt klicken' }],
    ['wdoka', 'Wirtschaft', 'Weg der Wirtschaft', 'port', 3, 0, 1, [['Handelsmacht', 'Häfen, Frachtflüge und Verträge bringen 25 % mehr']], { n: ['Lhandel2'], or: 'wdok' }],
    ['wdokb', 'Wirtschaft', 'Weg der Wirtschaft', 'cruise', 3, 0, 1, [['Kriegswirtschaft', 'Waffen, Schiffe und Flugzeuge 15 % billiger, ein Angriff kostet 30 % weniger']], { n: ['Lindu2'], or: 'wdok' }],
    ['artil', 'Land', 'Geschütze', 'cruise', 2, 0, 1, [['Feldgeschütze', 'In deinen Gräben stehen Geschütze: Angreifer verlieren 15 % mehr'], ['Haubitzen', 'Auch dein Angriff schiesst: feindliche Gräben halten 25 % weniger'], ['Raketenwerfer', 'Feindliche Gräben halten nochmals 25 % weniger']], { n: ['Lwehr1'], vs: 'Gräben und Posten' }],
    ['ldoka', 'Land', 'Weg des Heeres', 'sword', 2, 0, 1, [['Bewegungskrieg', 'Keile kommen 25 % schneller voran']], { n: ['Langriff1'], or: 'ldok' }],
    ['ldokb', 'Land', 'Weg des Heeres', 'defense', 2, 0, 1, [['Tiefe Stellungen', 'Du kannst 50 % mehr Gräben ziehen, zum halben Preis']], { n: ['Lwehr1'], or: 'ldok' }],
    ['aam', 'Luft', 'Luftkampf', 'recon', 2, 0, 1, [['AMRAAM', 'Jäger treffen 25 % weiter und gewinnen Luftkämpfe öfter'], ['Meteor', 'Nochmals 25 % weiter, noch besser im Luftkampf']], { vs: 'feindliche Jäger und Bomber' }],
    ['agm', 'Luft', 'Fernangriff', 'cruise', 2, 0, 1, [['SLAM-ER', 'Jäger schiessen Marschflugkörper auf Gebäude und kehren um: Ziel an Land anklicken'], ['JASSM', 'Schiessen aus 1.6-mal so grosser Entfernung, 30 % mehr Schaden'], ['JASSM-ER', 'Aus mehr als doppelter Entfernung, nochmals 30 % mehr Schaden']], { vs: 'Gebäude hinter der Front, schwächer als aus dem Silo', buy: 'Jäger am Flugplatz oder Träger' }],
    ['erdk', 'Luft', 'Erdkampf', 'bomber', 2, 0, 1.6, [['A-10 Warthog', 'A-10 kaufen: kreist über der Front, trifft Truppen und Panzer', ['erdk1']]], { vs: 'Truppen und Panzer an der Front', buy: 'Flugplatz' }],
    ['asm', 'Luft', 'Seezielraketen', 'recon', 2, 0, 0.9, [['Exocet', 'Jets treffen Schiffe 40 % härter und aus 1.25-mal so grosser Entfernung'], ['Harpoon', 'Fliegt dicht über dem Wasser: die Bordabwehr trifft sie kaum. Fast doppelt so viel Schaden'], ['LRASM', 'Aus doppelter Entfernung, 2.5-mal so viel Schaden: auch für Träger gefährlich']], { vs: 'Schiffe, auch Träger', buy: 'Jets am Flugplatz oder Träger' }],
    ['awacs', 'Luft', 'Fliegendes Radar', 'radar', 3, 0, 0.9, [['AWACS', 'Alle deine Flugzeuge haben 3 Punkte mehr Radar: Jets auf Patrouille finden Tarnflugzeuge früher']], { n: ['Lradar1'], vs: 'Tarnflugzeuge' }],
    ['tarnj', 'Luft', 'Tarnjäger', 'stealth', 4, 0, 1.2, [['Tarnkappe', 'Jäger ab der F-22 werden kaum gesehen']], { n: ['Ljaeger4'], vs: G.JAGD ? 'Flugabwehr und Jäger' : 'Flugabwehr' }],
    ['lwega', 'Luft', 'Weg der Luftwaffe', 'recon', 3, 0, 1, [['Lufthoheit', G.JAGD ? 'Jäger kosten 25 % weniger und gewinnen öfter' : 'Jäger kosten 25 % weniger']], { n: [G.JAGD ? 'Laam1' : 'Ljaeger2'], or: 'lweg' }],
    ['lwegb', 'Luft', 'Weg der Luftwaffe', 'stealth', 3, 0, 1, [['Schwarze Projekte', 'Tarnbomber und Jäger ab der F-22 kosten 20 % weniger']], { n: ['Lagm1'], or: 'lweg' }],
    ['aegis', 'See', 'Flugabwehr zur See', 'sam', 2, 0, 1, [['Flak-Zerstörer', 'Der Flugabwehr-Zerstörer: holt Flugzeuge und Raketen herunter und hat Maschinengewehre'], ['Aegis', 'Flugabwehr auf Schiffen reicht 40 % weiter und lädt schneller']], { n: ['Lzerst2'], vs: 'Flugzeuge und Raketen gegen deine Flotte', buy: 'Hafen oder Bauleiste, Gruppe «Schiffe»' }],
    ['ujagd', 'See', 'U-Jagd', 'sub', 2, 0, 0.8, [['U-Jäger', 'Jeder normale Zerstörer jagt U-Boote: findet sie doppelt so weit, trifft doppelt']], { n: ['Lzerst2'], vs: 'U-Boote', buy: 'Hafen oder Bauleiste, Gruppe «Schiffe»' }],
    ['seel', 'See', 'Angriff aufs Land', 'cruise', 3, 0, 1, [['Landziel-Raketen', 'Normale Zerstörer und Schlachtschiffe beschiessen Gebäude an der Küste'], ['Zielerkennung', 'Reichen 40 % weiter, 30 % mehr Schaden']], { n: ['Lcruise1'], vs: 'Häfen, Flugplätze und Abwehr an der Küste', buy: 'Hafen oder Bauleiste, Gruppe «Schiffe»' }],
    ['ubk', 'See', 'Raketen-U-Boot', 'cruise', 3, 0, 1, [['Tomahawk-U-Boot', 'Neue U-Boote tragen Marschflugkörper. Alte rüstest du im Hafen nach']], { n: ['Luboot2', 'Lcruise1'], vs: 'Gebäude nahe am Meer, überraschend', buy: 'Hafen oder Bauleiste, Gruppe «Schiffe»' }],
    ['ubatom', 'See', 'Atom-U-Boot', 'atom', 4, 0, 1.2, [['Trident', 'Neue U-Boote tragen Atomraketen und kosten mehr. Alte rüstest du im Hafen nach']], { n: ['Lubk1', 'Latom1'], vs: 'Erstschlag: es schlägt von See zurück', buy: 'Hafen oder Bauleiste, Gruppe «Schiffe»' }],
    ['torp', 'See', 'Torpedos', 'sub', 3, 0, 0.9, [['Schwere Torpedos', 'U-Boote machen 30 % mehr Schaden'], ['Leisefahrt', 'Nach einem Schuss nur halb so lange zu sehen']], { n: ['Luboot2'], vs: 'Schlachtschiffe und Träger' }],
    ['deck', 'See', 'Trägerdeck', 'carrier', 4, 0, 1.1, [['Katapult', 'Zwei Plätze mehr auf jedem Träger'], ['Doppeldeck', 'Nochmals zwei Plätze']], { n: ['Ltraeger1'], vs: 'Küsten ohne eigenen Flugplatz' }],
    ['verb', 'See', 'Trägerverband', 'warship', 4, 0, 1, [['Schutzschirm', 'Schiffe im Verband fangen 25 % mehr Raketen ab, der Träger hat eigene Flugabwehr']], { n: ['Ltraeger1', 'Laegis1'], vs: 'Seezielraketen gegen den Träger' }],
    ['laser', 'See', 'Bordlaser', 'warship', 5, 0, 1.2, [['Laser', 'Zerstörer mit Laser: schiesst Flugzeuge und Raketen ohne Pause ab']], { n: ['Laegis2'], vs: 'viele Raketen auf einmal', buy: 'Hafen oder Bauleiste, Gruppe «Schiffe»' }],
    ['swega', 'See', 'Weg der Marine', 'carrier', 3, 0, 1, [['Trägerflotte', 'Träger kosten 25 % weniger und halten 25 % mehr aus']], { n: ['Lwerft1'], or: 'sweg' }],
    ['swegb', 'See', 'Weg der Marine', 'sub', 3, 0, 1, [['Wolfsrudel', 'U-Boote kosten 30 % weniger und sind schwerer zu finden']], { n: ['Luboot1'], or: 'sweg' }],
    ['kanone', 'Raketen', 'Flugabwehrkanone', 'sam', 2, 0, 1, [['Skyranger', 'Kanone gegen nahe Ziele bauen: schnell aufgestellt, wieder einzusammeln', ['kanone']], ['Skynex', 'Reicht 30 % weiter und schiesst öfter'], ['Airburst', 'Trifft doppelt so oft'], ['Iron Beam', 'Schiesst mit Laser: kostet nichts, trifft fast immer, holt auch Hyperschall', [], 1.6]], { vs: 'Jets, Marschflugkörper, Kurzstreckenraketen und A-10 an der Front, bei Häfen und Basen', buy: 'Bauleiste: Gebäude' }],
    ['strahl', 'Raketen', 'Laserabwehr', 'sam', 5, 0, 1.2, [['Iron Beam', 'Kanonen schiessen mit Laser: kostet nichts, holt auch Hyperschall']], { n: ['Lkanone2'], vs: 'Hyperschall und viele Raketen auf einmal' }],
    ['rwega', 'Raketen', 'Weg der Raketen', 'cruise', 3, 0, 1, [['Erstschlag', 'Raketen kosten 20 % weniger, Silos laden 25 % schneller']], { n: ['Lcruise2'], or: 'rweg' }],
    ['rwegb', 'Raketen', 'Weg der Raketen', 'sam', 3, 0, 1, [['Schutzschild', 'Jede Abwehr reicht 15 % weiter und kostet 20 % weniger']], { n: ['Lflak2'], or: 'rweg' }]
  ];
  G.LINE_GROUPS = ['Wirtschaft', 'Land', 'Luft', 'See', 'Raketen'];
  const LINE = G.LINE = Object.create(null), OLD = Object.create(null), TECH = G.TECH_BY;
  // what each main line helps against, and where its things are bought
  const VS = { angriff: 'verteidigte Fronten', panzer: 'Gräben, auch in der Abwehr', schutz: 'Bomben auf Städte', jaeger: G.JAGD ? 'Bomber, Jäger, Schiffe' : 'Schiffe, Gebäude, Fronten', bomber: 'Truppen, Gräben und Gebäude, solange keine Flugabwehr steht', tarnb: 'Länder mit starker Flugabwehr', platz: 'ferne Ziele', zerst: 'Boote, Handelsschiffe, U-Boote', schlacht: 'Kriegsschiffe', uboot: 'Handelsschiffe, später auch Kriegsschiffe', traeger: 'ferne Länder ohne eigenen Flugplatz', cruise: 'Gebäude ohne Flugabwehr', srbm: 'Gebäude mit wenig Flugabwehr', atom: 'grosse Reiche', flak: 'Bomber und Marschflugkörper', abm: 'Atomraketen', radar: 'Überraschungen aus der Luft', bahn: '', stadt: '' };
  const BUY = { panzer: 'Fenster «Armee» oder Fabrik', jaeger: 'Flugplatz oder Träger', bomber: 'Flugplatz', tarnb: 'Flugplatz', zerst: 'Hafen', schlacht: 'Hafen', uboot: 'Hafen', traeger: 'Hafen', cruise: 'Raketensilo', srbm: 'Raketensilo', atom: 'Raketensilo', flak: 'Bauleiste: Gebäude', abm: 'Bauleiste: Gebäude', radar: 'Bauleiste: Gebäude' };
  // 30.12.2026 (Blackout): no research for tanks any more. The line stays for the name of the model, every tank is the first
  // one (Sherman), there is nothing to refit
  const NO_RES = { panzer: 1 };
  G.TECH_ECO = [];                                 // every level that can be researched, as one entry (src/04c_lang.js)
  // (28.12.2026: a stealth jet is a matter of the model now, G.WAFFEN.eye; lasers are gone from ships, on land the last step of the gun)
  for (const id of ['tarnj', 'laser', 'strahl']) L_.splice(L_.findIndex(function (e) { return e[0] === id; }), 1);
  if (!G.JAGD) L_.splice(L_.findIndex(function (e) { return e[0] === 'aam'; }), 1);   // no dogfights (G.JAGD, src/04d_welt.js)
  G.LINES = L_.map(function (e) {
    const x = e[8] || {}, l = LINE[e[0]] = { id: e[0], br: e[1], name: e[2], icon: e[3], free: e[5], steps: [], n: x.n || [], or: x.or || '', vs: x.vs || VS[e[0]] || '', buy: x.buy || BUY[e[0]] || '' };
    e[7].forEach(function (s, i) {
      const t = { id: 'L' + e[0] + (i + 1), br: e[1], tier: Math.min(5, e[4] + i), name: s[0], what: s[1], needs: i > e[5] ? ['L' + e[0] + i] : i === e[5] ? l.n.slice() : [], or: i ? '' : l.or, w: e[6] * (s[3] || 1), re: 1, line: e[0], lv: i + 1, gives: s[2] || [] };
      l.steps.push(t);
      for (const k of t.gives) OLD[k] = t.id;
      if (i < e[5] || NO_RES[e[0]]) return;        // owned from the start, or not to be researched (NO_RES)
      TECH[t.id] = t; G.TECH_ECO.push(t);
    });
    return l;
  });
  G.ecoNeeds = function (t) { return t.needs; };
  // what p has to research for a step of the old tree (the game asks for those), as text
  G.needName = function (g, id) { const t = g.eco && OLD[id] ? TECH[OLD[id]] : TECH[id]; return t.line ? t.name + ' (' + LINE[t.line].name + ' Stufe ' + t.lv + ')' : t.name; };
  // the level of a line p has
  Game.prototype.lineLv = function (p, id) {
    const l = LINE[id]; if (!l) return 0; let n = l.free;
    if (p.tech) while (n < l.steps.length && p.tech['L' + id + (n + 1)] === 1) n++;
    return n;
  };
  const why0 = Game.prototype.techWhy, done0 = Game.prototype.techDone, cost0 = Game.prototype.techCost;
  Game.prototype.techWhy = function (p, id) {
    if (!this.eco) return why0.call(this, p, id);
    const t = TECH[OLD[id] || id];
    if (!t || !t.line) return 'Gibt es nicht';
    if (t.line === 'chip' && !this.chips()) return 'Chips sind ausgeschaltet';
    return why0.call(this, p, t.id);
  };
  // an order under the old name of a technology means the level that opens it: no way around the lines
  const res0 = Game.prototype.research, enq0 = Game.prototype.enqueue;
  Game.prototype.research = function (p, id, tile) { return res0.call(this, p, this.eco && OLD[id] || id, tile); };
  Game.prototype.enqueue = function (p, id) { return enq0.call(this, p, this.eco && OLD[id] || id); };
  Game.prototype.techCost = function (id) { const t = this.eco ? TECH[OLD[id] || id] : null; return t && t.line ? Math.round(S_.time[t.tier - 1] * t.w) : cost0.call(this, id); };
  Game.prototype.techDone = function (p, id) {
    const t = TECH[id];
    if (!this.eco || !t || !t.line) return done0.call(this, p, id);
    const tech = p.tech || (p.tech = {});
    tech[id] = 1; for (const k of t.gives) tech[k] = 1;
    if (t.or) for (const o of G.TECH_ECO) if (o.or === t.or && o.id !== id && tech[o.id] !== 1) tech[o.id] = -1;   // one way of two
    if (p.lab) for (let i = p.lab.length - 1; i >= 0; i--) if (p.lab[i].id === id) p.lab.splice(i, 1);
    if (p === this.human) this.say('Erforscht: ' + t.name + (MODEL[t.line] && t.lv > 1 ? '. Neue baust du schon so, alte rüstest du um' : ''), 'good');
    if (t.line === 'flak') for (const u of p.units) if (u.type === UT.SAM) this.samSlots(u);
  };
  // everything researched (the option «Alle Forschung», tests)
  G.allLines = function (tech) { for (const t of G.TECH_ECO) { tech[t.id] = 1; for (const k of t.gives) tech[k] = 1; } return tech; };
  Game.prototype.techGold = function (p, id) {
    const t = TECH[id]; let n = 0;
    for (const q of this.players) if (q && q !== p && q.alive && q.type !== PT.BOT && this.has(q, id)) n++;
    return Math.round(S_.gold[t.tier - 1] * t.w * Math.max(W_.techMin, (t.tier > 2 ? W_.techLead : 1) - W_.techLess * n) / 1e5) * 1e5;
  };

  // ---------- what the passive lines give ----------
  Game.prototype.growOf = function (p, id) { let m = 1; for (let i = this.lineLv(p, id); i-- > 0;) m *= 1 + S_.grow[i]; return m; };
  Game.prototype.fabMul = function (p) { return this.growOf(p, 'indu'); };
  Game.prototype.railMul = function (p) { return 1 + S_.rail * this.lineLv(p, 'bahn'); };
  Game.prototype.siteMul = function (p) { const n = this.lineLv(p, 'stoff'); return 1 + (n > 1 ? 0.08 : 0) + (n > 4 ? 0.15 : 0); };
  Game.prototype.seaMul = function (p) { return this.growOf(p, 'handel'); };
  Game.prototype.ecoMul = function (p) { return this.growOf(p, 'stadt'); };           // taxes of the cities
  Game.prototype.roomMul = function (p) { return 1 + S_.room * this.lineLv(p, 'stadt'); };
  Game.prototype.strike = function (a, t) { return (1 - S_.loss * Math.max(0, this.lineLv(a, 'angriff') - 1)) * (1 + S_.wall * Math.max(0, Math.min(2, this.lineLv(t, 'wehr') - 1))); };

  // ---------- models ----------
  const SHIPS = ['zerst', 'schlacht', 'uboot', 'traeger'], AIR = { 23: 'bomber', 24: 'tarnb', 26: 'jaeger' }, MODEL = { panzer: 1, jaeger: 1, bomber: 1, tarnb: 1, zerst: 1, schlacht: 1, uboot: 1, traeger: 1 };
  G.isModel = function (line) { return !!MODEL[line]; };
  G.modelLine = function (type, cls) { return type === UT.WARSHIP ? SHIPS[cls || 0] || '' : type === 'tank' ? 'panzer' : AIR[type] || ''; };
  G.modelName = function (line, mk) { const l = LINE[line]; return l ? l.steps[within((mk || 1) - 1, 0, l.steps.length - 1)].name : ''; };
  Game.prototype.bestMk = function (p, type, cls) { const l = G.modelLine(type, cls); return l ? Math.max(1, this.lineLv(p, l)) : 1; };
  // What a model costs in millions, as in reality (doku/welt.md, «Preise»): F-4 20, F-16 38, F-15 60, F-22 140, F-47 300;
  // B-52 120, B-1B 425; Arleigh Burke 2200, Ford 13 000. A ship by its class.
  S_.mk = {
    23: [40, 120, 425, 500], 24: [120, 720, 800], 26: [20, 38, 60, 140, 300], tank: [20, 30, 50, 100, 170],
    ship: [[60, 120, 270, 650, 1300], [160, 320, 700, 1500, 3200], [240, 600, 1400, 2600], [1100, 3500, 7500]]
  };
  // In the last phase of a match (game.late, 30.12.2026) the large things are cheaper, so that it can escalate
  S_.mkLate = {
    23: [40, 90, 180, 250], 24: [120, 300, 400], 26: [20, 35, 55, 90, 150], tank: [20, 28, 40, 60, 90],
    ship: [[60, 120, 240, 480, 840], [160, 300, 600, 1100, 1800], [240, 400, 700, 1100], [1000, 2000, 3500]]
  };
  // times the first model as it costs early on; late: in the last phase
  G.mkCost = function (mk, type, cls, late) { const of = function (m) { return type === UT.WARSHIP ? m.ship[cls || 0] : m[type]; }, l = of(S_.mk); return l ? of(late ? S_.mkLate : S_.mk)[Math.min(l.length, mk || 1) - 1] / l[0] : 1; };
  // Every plane keeps its model (27.12.2026; before, a field had one per kind, the mean of all). u.mix counts the planes that
  // stand on a field, by kind and model (type * 10 + model); their sum is u.air[type]. Where a count was set from outside
  // (a scene, a test), the ones missing in it are of the model u.amk[type].
  // planesAt: how many of each model stand there, [0, F-4, F-16, …]
  let want = 0;   // the model an order asks for, only while it is carried out (G.withModel)
  G.wantModel = function () { return want; };
  G.withModel = function (mk, f) { want = mk | 0; try { return f(); } finally { want = 0; } };
  Game.prototype.planesAt = function (u, type) {
    const out = [0, 0, 0, 0, 0, 0], n = u.air ? u.air[type] | 0 : 0, m = u.mix; let k = 0;
    if (m) for (let i = 1; i < 6; i++) { out[i] = m[type * 10 + i] | 0; k += out[i]; }
    for (let i = 5; k > n && i > 0; i--) { const d = Math.min(out[i], k - n); out[i] -= d; k -= d; }
    if (k < n) out[within(u.amk && u.amk[type] || this.bestMk(u.owner, type), 1, 5)] += n - k;
    return out;
  };
  // The model that starts next from a field: the one asked for if it stands there, else the newest there; an empty field: the
  // last one that stood there while its planes are in the air, else the newest that can be bought
  Game.prototype.fieldMk = function (u, type) {
    if (u.air && u.air[type] > 0) {
      const l = this.planesAt(u, type); if (want && l[want]) return want;
      for (let i = 5; i > 0; i--) if (l[i]) return i;
    }
    return !want && u.airOut && u.amk && u.amk[type] || this.buyMk(u.owner, type);
  };
  // the model that is bought: the one asked for, if it is researched, else the newest
  Game.prototype.buyMk = function (p, type) { const b = this.bestMk(p, type); return want ? Math.min(want, b) : b; };
  // What a plane of model mk burns a minute, in oil (28.12.2026, Lenno: «the upkeep is dear, by the oil price»; before, gold and
  // oil): no gold for a flight nor for a plane that stands there. What that costs today: x the price of oil (oilGold)
  Game.prototype.keepOf = function (type, mk) { return W_.plane[type] * G.mkCost(mk, type, 0, this.late()) * W_.oilAir; };
  Game.prototype.oilGold = function (p, n) { return n * this.mkP.oel * this.buyAt(p); };
  Game.prototype.airKeep = function (p) {
    let s = 0;
    for (const u of p.units) if (u.air && G.isField(u)) for (const k of G.AIR_KINDS) if (u.air[k] > 0) { const l = this.planesAt(u, k); for (let i = 1; i < 6; i++) if (l[i]) s += l[i] * this.keepOf(k, i); }
    return s;
  };
  Game.prototype.tankMk = function (p) { return (p.tank || 0) >= 0.5 && p.tmk || this.bestMk(p, 'tank'); };
  const setMix = function (u, type, l) { const m = u.mix || (u.mix = {}); for (let i = 1; i < 6; i++) { if (l[i]) m[type * 10 + i] = l[i]; else delete m[type * 10 + i]; } };
  // one plane of model mk comes to stand on u, or leaves it (mk 0: the one that starts next; low: the oldest); says which model
  Game.prototype.putPlane = function (u, type, mk) {
    const l = this.planesAt(u, type); mk = within(mk || 1, 1, 5); l[mk]++; this.hangar(u)[type]++; setMix(u, type, l); (u.amk || (u.amk = {}))[type] = mk;
  };
  Game.prototype.takePlane = function (u, type, mk, low) {
    if (!(u.air && u.air[type] > 0)) return 0;
    const l = this.planesAt(u, type); if (!mk || !l[mk]) { mk = this.fieldMk(u, type); if (low) for (let i = 5; i > 0; i--) if (l[i]) mk = i; }
    l[mk]--; u.air[type]--; setMix(u, type, l); (u.amk || (u.amk = {}))[type] = mk; return mk;
  };
  const ABLE = { sonar: 2, mar4: 3, ub2: 2, ubsonar: 3, bombT: 4, tarnA: 3 };
  // can unit u do that: by its model with the new economy, else by the research of its owner
  Game.prototype.can = function (u, id) { return this.eco ? (u.mk || 1) >= ABLE[id] : this.has(u.owner, id); };
  const full0 = Game.prototype.shipFull, pace0 = Game.prototype.shipSpeed;
  Game.prototype.shipFull = function (u) { return full0.call(this, u) * (this.eco ? 1 + S_.hp * ((u.mk || 1) - 1) : 1); };
  Game.prototype.shipSpeed = function (u) { return pace0.call(this, u) * (this.eco ? 1 + S_.speed * ((u.mk || 1) - 1) : 1); };
  Game.prototype.mkMul = function (u, k) { return this.eco ? 1 + S_[k] * ((u.mk || 1) - 1) : 1; };
  Game.prototype.modelBase = function (type, cls) { return type === 'tank' ? W_.tank : type === UT.WARSHIP ? W_.ship[cls || 0] : W_.plane[type]; };
  // Refit: what it costs to bring all of one kind on a field (or a ship, or all tanks) to the newest model: {n, from, to, cost}
  // (planes: all that are older; only those of one model with `only`)
  Game.prototype.refitAsk = function (p, u, type, only) {
    let n = 1, from, cls = 0;
    if (type === 'tank') { n = Math.ceil(p.tank || 0); from = p.tmk || 1; }
    else if (!u) return null;
    else if (u.type === UT.WARSHIP && !type) { cls = u.cls || 0; type = UT.WARSHIP; from = u.mk || 1; }
    else {
      const l = this.planesAt(u, type), to = this.bestMk(p, type); let v = 0; n = 0; from = 0;
      for (let i = 1; i < to; i++) if (l[i] && (!only || only === i)) { from = from || i; n += l[i]; v += l[i] * (G.mkCost(to, type, 0, this.late()) - G.mkCost(i, type, 0, this.late())); }
      if (!n) return null;
      const base = this.modelBase(type) * v * S_.refit, mat = this.matOf(type);
      return { n: n, from: from, to: to, base: base, mat: mat, cost: this.ecoPrice(p, base, mat), line: G.modelLine(type) };
    }
    const to = Math.max(from, this.bestMk(p, type, cls)), arms = type === UT.WARSHIP && cls === 2 ? this.subArms(p) : 0, old = arms ? (u.wp | 0) & arms : 0;   // (a submarine: new missiles as well)
    if (!(n > 0) || (to <= from && arms === old)) return null;
    const base = this.modelBase(type, cls) * (arms ? G.mkCost(to, type, cls, this.late()) * G.subPrice(arms) - G.mkCost(from, type, cls, this.late()) * G.subPrice(old) : G.mkCost(to, type, cls, this.late()) - G.mkCost(from, type, cls, this.late())) * n * S_.refit * (type === UT.WARSHIP && this.lineLv(p, 'werft') > 2 ? 0.5 : 1), mat = this.matOf(type, cls);
    return { n: n, from: from, to: to, wp: arms & ~old, base: base, mat: mat, cost: this.ecoPrice(p, base, mat), line: G.modelLine(type, cls) };
  };
  // what a refit gives, in words
  G.refitName = function (a) { const w = a.wp ? 'mit ' + (a.wp & 2 ? 'Atomraketen' : '') + (a.wp === 3 ? ' und ' : '') + (a.wp & 1 ? 'Marschflugkörpern' : '') : ''; return a.to > a.from ? 'Zu ' + G.modelName(a.line, a.to) + (w ? ' ' + w : '') + ' machen' : w.charAt(0).toUpperCase() + w.slice(1) + ' nachrüsten'; };
  Game.prototype.nearYard = function (p, u) { const r = S_.yard * this.S * (this.reach || 1); for (const v of p.units) if (v.type === UT.PORT && v.built && (v.x - u.x) * (v.x - u.x) + (v.y - u.y) * (v.y - u.y) <= r * r) return true; return false; };
  Game.prototype.refit = function (p, id, type, only) {
    let u = null; if (type !== 'tank') { for (const v of p.units) if (v.id === id) u = v; if (!u) return 'Nicht möglich'; }
    if (type && type !== 'tank' && (!G.isField(u) || !AIR[type])) return 'Nicht möglich';
    if (!type && u.type !== UT.WARSHIP) return 'Nicht möglich';
    const a = this.refitAsk(p, u, type, only);
    if (!a) return 'Schon das neuste Modell';
    if (!type && !this.nearYard(p, u)) return 'Zum Umrüsten muss das Schiff bei einem eigenen Hafen sein';
    if (p.gold < a.cost) return 'Zu wenig Gold';
    { const w = this.matWhy(p, a.base, a.mat); if (w) return w; }
    this.ecoPrice(p, a.base, a.mat, true); this.spend(p, 'arms', a.cost);
    if (type === 'tank') p.tmk = a.to;
    else if (type) { const l = this.planesAt(u, type); for (let i = 1; i < a.to; i++) if (!only || only === i) { l[a.to] += l[i]; l[i] = 0; } setMix(u, type, l); (u.amk || (u.amk = {}))[type] = a.to; }
    else { const k = u.hp / this.shipFull(u); u.mk = a.to; if (u.cls === 2) u.wp = this.subArms(p); u.hp = this.shipFull(u) * k; }
    return '';
  };

  // ---------- products ----------
  // 27.12.2026 (Lenno: phones and the like out): goods («Güter») need nothing, Technik is made of steel and gold, and a
  // factory on one line with a steel works and a gold mine of its own («verknüpft») makes much more of it.
  // mat: the material it is made of ('' none)
  const PROD = G.PROD = {
    ware: { mat: '', what: 'Braucht nichts, bringt Geld' },
    elek: { mat: 'stahl', what: 'Aus Stahl und Gold' },
    panzer: { mat: 'stahl', what: 'Baut von selbst Panzer, 20 % billiger als gekauft' }
  };
  G.PRODS = G.WELT.tanks ? ['ware', 'elek', 'panzer'] : ['ware', 'elek'];   // (30.12.2026: no tank works without tanks)
  G.GOOD.ware = { name: 'Güter', col: '#b98a4a', what: PROD.ware.what, icon: 'ware' };
  G.GOOD.panzer = { name: 'Panzer', col: '#6b7443', what: PROD.panzer.what, icon: 'panzer' };
  // which own works hang on the same line as factory f: 1 a steel works, 2 a gold mine, 3 both
  Game.prototype.railMates = function (f) {
    const p = f.owner, seen = new Set([f.id]), todo = [f]; let k = 0;
    while (todo.length && k < 3) {
      const st = todo.pop();
      for (const e of this.railAdj.get(st.id) || []) {
        const o = e.a === st ? e.b : e.a; if (seen.has(o.id) || !o.active || !o.built || !this.railOpen(p, e)) continue;
        seen.add(o.id); todo.push(o);
        if (o.type === UT.FACTORY && o.owner === p && !(o.still > this.ticks) && this.prodOf(o) === 'raw') { const g = this.map.sites[o.site].good; k |= g === 'stahl' ? 1 : g === 'lux' ? 2 : 0; }
      }
    }
    return k;
  };
  // How good factory f lies for chips: as railMates, and an own steel or gold area near by counts as well
  Game.prototype.chipPlace = function (f) { return this.railMates(f) | this.chipNear(f.owner, f.x, f.y); };
  Game.prototype.chipNear = function (p, x, y) {
    const r = S_.near * this.S, r2 = r * r; let k = 0;
    for (const s of this.map.sites) if (s.good !== 'oel' && (!p || this.owner[s.t] === p.id) && (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y) <= r2) k |= s.good === 'stahl' ? 1 : 2;
    return k;
  };
  // The best places for chips on the map, whoever owns them: between a steel and a gold area that lie close together.
  // Worked out once: [{ x, y, t }]
  Game.prototype.chipSpots = function () {
    const map = this.map; if (map.chipL) return map.chipL;
    const l = map.chipL = [], r = S_.near * 1.7 * map.S;
    for (const a of map.sites) if (a.good === 'stahl') for (const b of map.sites) {
      if (b.good !== 'lux' || (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y) > r * r) continue;
      const x = (a.x + b.x) >> 1, y = (a.y + b.y) >> 1, t = y * map.W + x;
      if (map.land[t] && !l.some(function (o) { return (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < r * r / 4; })) l.push({ x: x, y: y, t: t });
    }
    return l;
  };
  // what the factory works on: 'raw' (the good of its area) or a product
  Game.prototype.prodOf = function (u) { const k = u.prod || 'raw'; return k === 'raw' ? (u.site >= 0 ? 'raw' : 'ware') : k; };
  // One factory: value of what it makes a minute, the material it takes (value at the usual price) and the gold it puts
  // in. lk: what hangs on its line (railMates). f: from prodPlan
  const PL = { out: 0, need: 0, mat: '', gold: 0 };
  Game.prototype.prodPlan = function (p, k, lv, opt, base, lk) {
    const d = PROD[k], fine = 1 + S_.fineUp * (lv >= S_.fine[1] ? 2 : lv >= S_.fine[0] ? 1 : 0), o = lv >= S_.opt ? opt : '';
    const v = lv * W_.fab * base * fine * (o === 'band' ? 1 + S_.band : 1), save = (o === 'spar' ? 1 - S_.spar : 1) * (this.lineLv(p, 'stoff') > 3 ? 0.75 : 1);
    if (k === 'elek') {
      const w = Math.pow(lv, S_.lvUp) * W_.fab * Math.sqrt(Math.max(0, base)) * fine * (o === 'band' ? 1 + S_.band : 1);
      PL.mat = d.mat; PL.need = w * S_.need * save; PL.gold = lk & 2 ? 0 : w * S_.goldIn * save; PL.out = w * S_.out[lk === 3 ? 2 : lk ? 1 : 0] * this.goodMul(p, 'elek');
      return PL;
    }
    PL.mat = d.mat; PL.need = d.mat ? v * S_.need * save : 0;
    PL.gold = 0;
    PL.out = k === 'panzer' ? v * 1.6 : v;
    return PL;
  };
  // the gold a minute that product k would leave p in factory u, material taken off at what it is worth
  Game.prototype.prodNet = function (p, k, lv, opt, lk) {
    const q = this.prodPlan(p, k, lv, opt, this.fabMul(p) * this.railMul(p), lk); if (!q.mat) return q.out;
    const f = p.fl, own = f && f[q.mat] > f['u' + q.mat], less = f && f.elek < f.uelek;   // what one needs oneself is worth its buying price
    return (k === 'elek' ? q.out * this.mkP.elek * (less ? W_.buy : W_.sell) : q.out) - q.gold - q.need * this.mkP[q.mat] * (own ? W_.sell : W_.buy);
  };
  Game.prototype.setProd = function (p, id, k, opt) {
    let u = null; for (const v of p.units) if (v.id === id && v.type === UT.FACTORY) u = v;
    if (!u || !u.built) return 'Keine eigene Fabrik';
    if (opt !== undefined) {
      if (opt !== '' && opt !== 'band' && opt !== 'spar') return 'Nicht möglich';
      if (u.level < S_.opt) return 'Erst ab Fabrikstufe ' + S_.opt;
      u.opt = opt; return '';
    }
    if (k !== 'raw' && (G.PRODS.indexOf(k) < 0 || (k === 'elek' && !this.chips()))) return 'Nicht möglich';
    if (k === 'raw' && !(u.site >= 0)) return 'Diese Fabrik steht in keinem Gebiet';
    if (k !== 'raw' && k !== 'ware' && u.level < S_.prodLv) return 'Erst ab Fabrikstufe ' + S_.prodLv;
    if (this.prodOf(u) !== k) u.acc = 0;
    u.prod = k;
    return '';
  };
  // One second of a factory that makes a product (from ecoSecond, src/04d_welt.js): the value made, material paid
  Game.prototype.prodMake = function (p, u, k, base, per) {
    const q = this.prodPlan(p, k, u.level, u.opt, base, u.lk); let v = q.out * per, need = q.need * per; const gold = q.gold * per;
    if (need > 0) {
      const st = p.st, own = Math.min(need, st[q.mat]), rest = (need - own) * this.mkP[q.mat] * this.buyAt(p);
      if ((rest > 0 && !this.autoBuys(p)) || (rest + gold > 0 && p.gold < rest + gold)) { v = u.level * W_.fab * base * per * 0.5; need = 0; }        // no material, no money: it crawls
      else { st[q.mat] -= own; this.mkD[q.mat] += need; p.fl['u' + q.mat] += need * 0.6; if (rest + gold > 0) this.spend(p, 'buy', rest + gold); }
    }
    if (k === 'panzer') {
      u.tk = (u.tk || 0) + v; u.make = v / per; u.acc = 0;
      const c = W_.tank * G.mkCost(this.tankMk(p), 'tank', 0, this.late()) * 0.8;
      if (u.tk >= c) { if ((p.tank || 0) + 1 <= this.tankRoom(p)) { if (!(p.tank >= 0.5)) p.tmk = this.bestMk(p, 'tank'); u.tk -= c; p.tank = (p.tank || 0) + 1; } else { u.tk = c; this.earn(p, 'prod', v * 0.5); } }
      return 0;
    }
    return v;
  };
  // ---------- nations ----------
  const NAT = [['Wirtschaft', 'Land', 'Raketen', 'Luft', 'See'], ['Wirtschaft', 'Raketen', 'Luft', 'Land', 'See'], ['Wirtschaft', 'See', 'Luft', 'Raketen', 'Land']];
  // Every 10 s a step, if they can pay it: the lowest open level first, among them what fits the kind of nation and
  // what the units it has can use
  Game.prototype.ecoNationTech = function (p) {
    if ((((this.ticks / 10) | 0) + p.id) % 10) return;
    p.techG = Math.min(Math.max(0, p.gold), (p.techG || 0) + (p.income || 0) * 10 * S_.nat);   // its budget for research: this much of the income, saved up
    const order = NAT[this.natKind(p)], sea = p.cnt[UT.PORT] > 0, need = this.needLine ? this.needLine(p) : {}; let best = null, bs = -1e9;
    for (const l of G.LINES) {
      if ((l.br === 'See' && !sea) || (l.id === 'chip' && !this.chips())) continue;
      const n = this.lineLv(p, l.id); if (n >= l.steps.length) continue;
      const t = l.steps[n]; if (this.techWhy(p, t.id)) continue;
      const s = -10 * t.tier - 2.5 * order.indexOf(l.br) - ((p.id * 7 + l.steps.length * 3 + l.name.length) % 9) - 3 * t.w + (l.id === 'indu' || l.id === 'stadt' || (l.id === 'handel' && sea) ? 9 : 0) + (need[l.id] || 0);
      if (s > bs) { bs = s; best = t; }
    }
    const c = best ? this.techGold(p, best.id) : 0; if (!best || p.techG < c || p.gold < c * 1.2) return;
    p.techG -= c; this.techPay(p, best.id); this.techDone(p, best.id);
  };
  // the best product for each factory, looked at now and then; a change has to be worth it
  Game.prototype.aiProds = function (p) {
    for (const u of p.units) {
      if (u.type !== UT.FACTORY || !u.built || u.level < S_.prodLv) continue;
      const now = this.prodOf(u); if (now === 'raw') continue;
      if (u.level >= S_.opt && !u.opt) u.opt = u.id % 2 ? 'band' : 'spar';
      let b = 'ware', bn = this.prodNet(p, 'ware', u.level, u.opt);
      if (this.chips()) for (const k of ['elek']) { const n = this.prodNet(p, k, u.level, u.opt, this.chipPlace(u)) * (k === now ? 1.2 : 1); if (n > bn) { bn = n; b = k; } }
      if (b !== now) this.setProd(p, u.id, b);
    }
  };
  // the refit that brings most for its price, up to `gold`
  Game.prototype.aiRefit = function (p, gold) {
    const t = (p.tank || 0) >= 1 ? this.refitAsk(p, null, 'tank') : null;
    if (t && t.cost <= gold) return this.refit(p, 0, 'tank') === '';
    for (const u of p.units) {
      if (u.type === UT.WARSHIP && u.cls < 4) { const a = this.refitAsk(p, u); if (a && a.cost <= gold && u.toFit === undefined && (this.nearYard(p, u) || !this.inWar(p))) return this.refit(p, u.id) === ''; }
      if (u.air && G.isField(u)) for (const k in AIR) { const a = this.refitAsk(p, u, +k); if (a && a.cost <= gold) return this.refit(p, u.id, +k) === ''; }
    }
    return false;
  };
})(globalThis.G = globalThis.G || {});
