// «Rework», 2.1.2027 (the players: «when I press a research there should be an info that says exactly what it does, for
// everybody, also for those who do not see the logic; do I pay once or again and again, is it an upgrade or something to buy»):
// the box «Info» in the research (src/07f_baum.js).
//   G.Info.html(g, h, t)     what the thing is, what to do after the research, what it costs from then on, when it is worth it
//   G.Info.tag(t)            the kind of the step in two words
//   G.Info.gain(g, h, t)     economy: how much more gold a minute this step would bring this very player now; null: none of it
//   G.Info.best(g, h)        the step of the economy that pays itself back first, of those that can be researched now
// Reads the game only. Every line of G.LINES needs an entry here (test/info.js).
(function (G) {
  'use strict';
  const I = G.Info = {}, UT = G.UT, esc = function (s) { return G.ui.esc(s); };
  // the kinds: [sign, what it means]
  const KIND = {
    self: ['Wirkt von selbst', 'Du musst nichts bauen und nichts kaufen. Sobald es erforscht ist, gilt es überall in deinem Reich.'],
    up: ['Aufrüstung', 'Alles, was du davon schon hast, kann es sofort. Du musst nichts neu kaufen.'],
    neu: ['Neu zum Kaufen', 'Die Forschung schaltet es nur frei. Danach musst du es noch kaufen oder bauen.'],
    model: ['Neues Modell', 'Die Forschung schaltet das Modell nur frei. Was du schon hast, bleibt alt, bis du es gegen Gold umrüstest.'],
    extra: ['Neue Version', 'Ein eigenes Schiff, das du zusätzlich kaufst. Deine alten Schiffe werden nicht umgebaut.'],
    both: ['Aufrüstung für Neue', 'Neu gekaufte haben es gleich an Bord. Alte rüstest du im Hafen gegen Gold nach.']
  };
  const ONCE = 'Du zahlst nur einmal die Forschung, danach nichts mehr.';
  // a line: k the kind (one, or one per step), o what it is, in plain words, d what to do afterwards, c what it costs from
  // then on, w when it is worth it. o, d, c, w: one text, or one per step
  const INFO = {
    indu: { k: 'self', o: 'Deine Fabriken stellen mehr Waren her. Züge bringen die Waren in Städte und Häfen, und das gibt Gold.', c: ONCE, w: 'Wenn du schon einige Fabriken mit Schienen hast. Jede neue Fabrik profitiert auch.' },
    handel: { k: 'self', o: 'Deine Handelsschiffe und Frachtflugzeuge bringen von jeder Fahrt mehr Gold heim.', c: ONCE, w: 'Wenn du Häfen oder Flugplätze hast und das Meer sicher ist. Gekaperte Frachter bringen dir nichts.' },
    stadt: { k: 'self', o: 'Die Menschen in deinen Städten zahlen mehr Steuern, und es haben mehr Soldaten Platz.', c: ONCE, w: 'Fast immer: Steuern kommen ohne Schienen, und niemand kann sie kapern.' },
    bahn: { k: 'self', o: 'Jeder Zug bringt etwas mehr Gold.', c: ONCE, w: 'Erst mit vielen Fabriken. «Industrie» hebt dieselben Fabriken viel stärker, nimm die zuerst.' },
    stoff: { k: 'self', o: ['In deine Lager passt doppelt so viel Öl, Stahl und Chips. Was nicht hineinpasst, wird sonst billig verkauft.', 'Fabriken, die auf einem Rohstoff stehen, fördern mehr.', 'Schiffe verbrauchen Öl, solange du sie hast. Jetzt brauchen sie ein Viertel weniger.', 'Fabriken, die Waren oder Chips machen, brauchen weniger Material.', 'Fabriken, die auf einem Rohstoff stehen, fördern nochmals mehr.'], c: ONCE, w: ['Wenn dein Lager oft voll ist.', 'Wenn du Fabriken auf Öl, Stahl oder Gold hast.', 'Wenn du eine grosse Flotte hast.', 'Wenn deine Fabriken Chips herstellen.', 'Wenn du viele Fabriken auf Rohstoffen hast.'] },
    raff: { k: 'self', o: 'Fabriken auf Ölfeldern fördern mehr Öl. Öl brauchst du für Schiffe und Flugzeuge, den Rest kannst du verkaufen.', c: ONCE, w: 'Nur, wenn du selber Fabriken auf Öl hast.' },
    huette: { k: 'self', o: 'Fabriken auf Stahl bringen mehr Stahl. Stahl brauchst du für jedes Schiff.', c: ONCE, w: 'Nur, wenn du selber Fabriken auf Stahl hast und Schiffe bauen willst.' },
    chip: { k: 'self', o: 'Deine Chipfabriken machen mehr Chips. Chips stecken in Flugzeugen, Raketen und Flugabwehr.', c: ONCE, w: 'Nur, wenn mindestens eine deiner Fabriken Chips herstellt.' },
    repar: { k: 'self', o: ['Bombardierte Städte zu reparieren kostet dich nur noch die Hälfte.', 'Getroffene Gleise fahren dreimal so schnell wieder.'], c: 'Die Forschung zahlst du einmal. Jede Reparatur kostet weiterhin Gold, nur weniger.', w: 'Wenn du oft bombardiert wirst.' },
    angriff: { k: 'self', o: ['Deine Truppen laufen schneller, und ein Angriff startet mit mehr Schwung.', 'Bei jedem Angriff an Land sterben weniger deiner Soldaten.', 'Weniger Verluste, und nahe bei deinen Flugplätzen noch weniger.', 'Weniger Verluste, und der Schwung hält länger.', 'Weniger Verluste, und Berge, Wald und Flüsse halten dich weniger auf.'], c: 'Die Forschung zahlst du einmal. Der Krieg selber kostet weiterhin Gold.', w: 'Bevor du ein Land eroberst. Schwäche es vorher mit Schiffen und Flugzeugen, dann verlierst du noch weniger.' },
    wehr: { k: 'self', o: ['Ein Graben ist eine Linie, die du an deine Grenze zeichnest. Feinde kommen dort schlechter durch.', 'Wer dich angreift, verliert mehr Soldaten.', 'Dein Reich hält länger durch, und Angreifer verlieren mehr.', 'Feinde, die schon durchgebrochen sind, kommen langsamer voran.', 'Gräben halten mehr aus, und Bomben schaden ihnen nur halb.'], d: 'Gräben zeichnest du selber mit dem Knopf «Graben». Der Rest wirkt von selbst.', c: ONCE, w: 'Wenn ein starker Nachbar an deiner Grenze steht.' },
    artil: { k: 'self', o: ['In deinen Gräben stehen Kanonen. Angreifer verlieren dort mehr Soldaten.', 'Dein Angriff schiesst mit Kanonen auf feindliche Gräben, sie halten weniger aus.', 'Feindliche Gräben halten nur noch halb so viel aus.'], c: ONCE, w: ['Wenn du Gräben gezeichnet hast.', 'Wenn dein Gegner Gräben hat.', 'Wenn dein Gegner viele Gräben hat.'] },
    schutz: { k: ['neu', 'up', 'self'], o: ['Schutzräume unter einer Stadt: Bomben richten dort nur halb so viel Schaden an.', 'Die Schutzräume werden tiefer und halten noch mehr aus.', 'Kommt eine Rakete, bringen sich die Menschen von selbst in Sicherheit.'], d: ['Klicke auf eine Stadt und baue dort Schutzräume ein. Jede Stadt einzeln.', 'Nichts. Es gilt für jede Stadt, die schon Schutzräume hat.', ''], c: ['Die Forschung zahlst du einmal, dazu die Schutzräume einmal pro Stadt.', ONCE, ONCE], w: 'Wenn dein Gegner Bomber oder Raketen hat.' },
    jaeger: { k: 'model', o: 'Ein Jet kämpft gegen andere Flugzeuge, schiesst auf Schiffe und bewacht ein Gebiet. Ein neueres Modell gewinnt Luftkämpfe öfter.', w: 'Wenn du den Himmel willst: zuerst die Jets des Gegners, dann kommen deine Bomber durch. Gegen Gebäude trifft ein neuer Jet nur wenig härter als ein alter.' },
    bomber: { k: 'model', o: 'Ein Bomber fliegt über mehrere Ziele und nimmt den Gebäuden dort Stufen weg. Bei null ist das Gebäude zerstört.', w: 'Gegen Ziele mit wenig Flugabwehr. Steht dort viel Abwehr, schalte sie zuerst aus.' },
    tarnb: { k: 'model', o: 'Ein Tarnflugzeug wird von der Flugabwehr selten getroffen. Es zerstört ein einzelnes, gut bewachtes Ziel.', w: 'Gegen Ziele mit starker Flugabwehr, und um genau diese Abwehr auszuschalten.' },
    platz: { k: 'self', o: 'Deine Flugzeuge tanken in der Luft und fliegen darum viel weiter.', c: 'Die Forschung zahlst du einmal. Weite Flüge brauchen mehr Öl.', w: 'Wenn dein Ziel knapp zu weit weg ist.' },
    aam: { k: 'up', o: 'Deine Jets schiessen aus grösserer Entfernung und gewinnen Luftkämpfe öfter.', c: ONCE, w: 'Wenn der Gegner viele Jets hat.' },
    agm: { k: 'up', o: 'Jets schiessen eine Rakete auf ein Gebäude und kehren um, bevor die Flugabwehr direkt am Ziel sie erreicht.', d: 'Jet wählen und ein feindliches Gebäude anklicken.', c: 'Die Forschung zahlst du einmal, dazu jeden Schuss. Je besser die Rakete, desto teurer der Schuss.', w: 'Wenn du schon Jets hast und Gebäude schwächen willst, ohne Bomber zu kaufen.' },
    asm: { k: 'up', o: 'Deine Jets treffen Schiffe härter und aus grösserer Entfernung.', d: 'Jet wählen und ein feindliches Schiff anklicken.', c: 'Die Forschung zahlst du einmal. Jeder Flug braucht Öl.', w: 'Wenn du das Meer willst und der Gegner mehr Schiffe hat als du.' },
    erdk: { k: ['neu', 'up'], o: 'Die A-10 ist ein Flugzeug, das über der Front kreist und dort Soldaten trifft.', d: ['Am Flugplatz kaufen, dann auf die Front klicken.', 'Nichts. Alle deine A-10 treffen einen grösseren Kreis.'], c: 'Die Forschung zahlst du einmal, dazu jede A-10 beim Kauf. Danach braucht sie Öl.', w: 'Wenn ein Angriff an Land festsitzt oder du überrannt wirst.' },
    awacs: { k: 'up', o: 'Deine Flugzeuge sehen weiter und entdecken Gegner früher.', c: ONCE, w: 'Wenn du Jets auf Patrouille hast.' },
    zerst: { k: 'model', o: 'Der Zerstörer ist das Schiff für alles: Er schützt deine Frachter, fängt Truppenboote ab und kapert fremde Handelsschiffe. Jedes neue Modell kostet mehr, hält dafür mehr aus, trifft härter und zerstört mit «Angriff aufs Land» auch mehr Gebäude.', w: 'Schon früh: Wer das Meer hat, kann den Gegner schwächen, ohne Truppen zu verlieren.' },
    schlacht: { k: 'model', o: 'Das Schlachtschiff hält viel aus und schiesst weiter als jedes andere Schiff, fährt aber langsam. Jedes neue Modell kostet mehr, hält dafür mehr aus, trifft härter und zerstört mit «Angriff aufs Land» auch mehr Gebäude.', w: 'Um feindliche Kriegsschiffe zu versenken. Für U-Boote und Flugzeuge brauchst du andere Schiffe daneben.' },
    uboot: { k: ['neu', 'model', 'model', 'model'], o: 'Ein U-Boot ist unsichtbar, bis es schiesst. Es versenkt Kriegsschiffe und kapert Handelsschiffe. Neuere sind leiser.', w: 'Wenn der Gegner viel über das Meer handelt oder eine grosse Flotte hat.' },
    traeger: { k: ['neu', 'model', 'model'], o: 'Ein Flugzeugträger ist ein Flugplatz, der fährt. Deine Jets starten damit überall auf dem Meer.', d: ['Im Hafen kaufen, danach Jets dafür kaufen oder dorthin verlegen. Lass Zerstörer mitfahren, allein ist er leicht zu treffen.'], w: 'Wenn dein Gegner auf der anderen Seite des Meeres liegt.' },
    aegis: { k: ['extra', 'up'], o: ['Der Flugabwehr-Zerstörer schiesst Flugzeuge und Raketen ab, die deiner Flotte nahe kommen. Gegen Schiffe schiesst er schwächer als ein normaler Zerstörer.', 'Die Abwehr auf deinen Flugabwehr-Zerstörern reicht weiter und lädt schneller.'], d: ['Im Hafen oder in der Bauleiste unter «Schiffe» den Flugabwehr-Zerstörer kaufen. Ein normaler Zerstörer lässt sich nicht umbauen.', 'Nichts. Es gilt für jeden Flugabwehr-Zerstörer, den du hast oder noch kaufst.'], c: 'Die Forschung zahlst du einmal, dazu jedes Schiff beim Kauf. Danach kosten Öl und jede Abwehrrakete.', w: 'Wenn der Gegner deine Schiffe mit Jets oder Raketen angreift. Einer neben jedem Träger hilft viel.' },
    ujagd: { k: 'up', o: 'Deine normalen Zerstörer hören U-Boote viel weiter und treffen sie doppelt so hart.', c: ONCE, w: 'Wenn deine Frachter oder Schiffe plötzlich verschwinden: Dann hat der Gegner U-Boote.' },
    seel: { k: 'up', o: 'Deine normalen Zerstörer und Schlachtschiffe schiessen Raketen auf Gebäude an der Küste. Neuere Schiffe nehmen pro Schuss mehr Stufen weg, der Schuss kostet dann auch mehr.', d: 'Nahe an die Küste fahren, Schiff wählen, feindliches Gebäude anklicken.', c: 'Die Forschung zahlst du einmal, dazu jeden Schuss: 4 Mio beim ersten Modell, bei jedem neueren 1 Mio mehr.', w: 'Sobald du das Meer hast: So schwächst du ein Land, bevor deine Truppen kommen.' },
    ubk: { k: 'both', o: 'Deine U-Boote tragen Marschflugkörper und schiessen damit vom Meer aus auf Gebäude.', d: 'Neues U-Boot kaufen, oder ein altes zum Hafen fahren und nachrüsten.', c: 'Die Forschung zahlst du einmal. U-Boote kosten danach mehr, und jeder Marschflugkörper kostet Gold.', w: 'Wenn deine Silos zu weit weg sind.' },
    ubatom: { k: 'both', o: 'Deine U-Boote tragen Atomraketen. Der Gegner sieht nicht, woher sie kommen werden.', d: 'Neues U-Boot kaufen, oder ein altes zum Hafen fahren und nachrüsten.', c: 'Die Forschung zahlst du einmal. U-Boote kosten danach deutlich mehr, und jede Atombombe kostet Gold.', w: 'Ganz am Schluss, wenn du dir Atombomben leisten kannst.' },
    torp: { k: 'up', o: ['Die Torpedos deiner U-Boote treffen härter.', 'Ein U-Boot verrät sich, wenn es schiesst. Jetzt ist es danach nur halb so lange zu sehen.'], c: 'Die Forschung zahlst du einmal. Jeder Torpedo kostet weiterhin Gold.', w: 'Wenn du mehrere U-Boote hast.' },
    deck: { k: 'up', o: ['Auf jeden Träger passen zwei Flugzeuge mehr, und auch Bomber können dort starten.', 'Auf jeden Träger passen nochmals zwei Flugzeuge mehr.'], d: 'Flugzeuge für die neuen Plätze kaufen oder auf den Träger verlegen.', c: 'Die Forschung zahlst du einmal, dazu die Flugzeuge.', w: 'Wenn du Träger hast und ihre Plätze voll sind.' },
    verb: { k: 'up', o: 'Fahren Schiffe zusammen mit einem Träger, schiessen sie mehr Raketen ab. Der Träger wehrt sich auch selber.', d: 'Gib deinen Schiffen den Befehl, dem Träger zu folgen.', c: 'Die Forschung zahlst du einmal. Jede Abwehrrakete kostet weiterhin Gold.', w: 'Wenn dein Träger angegriffen wird.' },
    werft: { k: 'self', o: ['Jedes Kriegsschiff kostet dich weniger.', 'In jedem Truppenboot kommen mehr Soldaten an.', 'Alte Schiffe auf ein neues Modell umzurüsten kostet nur noch die Hälfte.'], c: ONCE, w: ['Immer, bevor du eine Flotte kaufst: Es ist billig und spart bei jedem Schiff.', 'Wenn du über das Meer angreifen willst.', 'Wenn du viele alte Schiffe hast.'] },
    cruise: { k: ['neu', 'up', 'up', 'up', 'up'], o: 'Ein Marschflugkörper fliegt aus dem Silo auf ein Gebäude und nimmt ihm Stufen weg.', d: ['Ein Raketensilo bauen, die Waffe in der Bauleiste wählen, Ziel anklicken.', 'Nichts. Du schiesst ab jetzt immer die neuste Stufe.'], c: 'Die Forschung zahlst du einmal, dazu jeden Schuss. Jede höhere Stufe macht den Schuss teurer, aber auch stärker.', w: 'Um einen Gegner zu schwächen, bevor du angreifst: zuerst seine Flugabwehr, dann Fabriken und Häfen.' },
    srbm: { k: ['neu', 'up', 'up', 'up'], o: 'Die Frontrakete trifft Soldaten an der Front. Gebäude bleiben stehen.', d: ['Ein Raketensilo bauen, die Waffe wählen, auf die Front klicken.', 'Nichts. Du schiesst ab jetzt immer die neuste Stufe.'], c: 'Die Forschung zahlst du einmal, dazu jeden Schuss.', w: 'Um einen Angriff zu stoppen oder deinem eigenen den Weg zu öffnen.' },
    atom: { k: ['neu', 'up', 'neu', 'neu'], o: ['Eine Atombombe löscht alles in einem Kreis aus, auch Städte.', 'Vor dem Start muss eine Atomwaffe scharf gemacht werden. Das geht jetzt schneller.', 'Viel grösser als die Atombombe: Ein ganzes Gebiet ist weg.', 'Eine Rakete mit vielen Sprengköpfen, die auf viele Orte fallen.'], d: ['Ein Raketensilo bauen, Bombe wählen, Ziel anklicken.', '', 'Aus dem Silo starten, Ziel anklicken.', 'Aus dem Silo starten, Ziel anklicken. Geht nur aus dem Silo.'], c: ['Die Forschung zahlst du einmal, dazu jede Bombe. Sie ist sehr teuer.', ONCE, 'Die Forschung zahlst du einmal, dazu jede Bombe. Sie kostet noch mehr als eine Atombombe.', 'Die Forschung zahlst du einmal, dazu jede Rakete. Es ist die teuerste Waffe im Spiel.'], w: 'Am Schluss des Spiels. Der Gegner kann sie mit Raketenabwehr abfangen.' },
    flak: { k: 'up', o: ['Die Flugabwehr schiesst Flugzeuge und Raketen über deinem Land ab. Neue Stellungen sind jetzt doppelt so schnell gebaut.', 'Jede Stellung hat mehr Raketen und ist nicht so schnell leer.', 'Die Abfangraketen fliegen schneller zum Ziel.', 'Jede Stellung schützt einen grösseren Kreis.', 'Jede Stellung lädt schneller nach und hat nochmals mehr Raketen.'], d: 'Die Stellungen selber baust du in der Bauleiste unter «Gebäude». Dafür brauchst du keine Forschung.', c: 'Die Forschung zahlst du einmal. Jede Abfangrakete kostet etwas Gold.', w: 'Wenn der Gegner mit Bombern oder Raketen kommt. Schütze zuerst, was dir am wichtigsten ist.' },
    abm: { k: 'up', o: ['Die Raketenabwehr ist ein Gebäude, das Atombomben abschiesst. Sie reicht jetzt weiter.', 'Deine Raketenabwehr kann jetzt auch Wasserstoffbomben treffen.', 'Deine Raketenabwehr kann jetzt auch einzelne Sprengköpfe einer MIRV treffen.'], d: 'Die Raketenabwehr selber baust du in der Bauleiste unter «Gebäude». Dafür brauchst du keine Forschung.', c: 'Die Forschung zahlst du einmal. Jede Abfangrakete kostet Gold.', w: 'Sobald jemand Atomwaffen hat.' },
    kanone: { k: ['neu', 'up', 'up', 'up'], o: 'Die Flugabwehrkanone schützt einen kleinen Kreis vor Marschflugkörpern und tiefen Flugzeugen. Gegen Bomber weit oben hilft sie nicht.', d: ['In der Bauleiste unter «Gebäude» bauen.', 'Nichts. Alle deine Kanonen können es sofort.'], c: ['Die Forschung zahlst du einmal, dazu jede Kanone. Ein Schuss ist billig.', 'Die Forschung zahlst du einmal. Ein Schuss ist billig.', 'Die Forschung zahlst du einmal. Ein Schuss ist billig.', 'Du zahlst nur einmal die Forschung. Jeder Schuss ist danach gratis.'], w: 'Um einzelne wichtige Gebäude gegen viele billige Raketen zu schützen.' },
    radar: { k: 'up', o: ['Ein Radar zeigt dir live, was sich beim Gegner bewegt: Truppen, Flugzeuge, Raketen. Dazu alle Gebäude in seinem Kreis, für immer. Ein Spion zeigt nur die Gebäude, und nur für ein paar Minuten.', 'Radare sehen weiter. Dazu gibt es das Radarschiff.', 'Anfliegende Raketen siehst du viel früher.', 'Du siehst jeden Raketenstart auf der Welt, und deine Abwehr trifft Tarnflugzeuge besser.'], d: 'Das Radar selber baust du in der Bauleiste unter «Gebäude».', c: ONCE, w: 'Bevor du angreifst, oder wenn der Gegner Tarnflugzeuge hat.' }
  };
  I.lines = INFO; I.kinds = KIND;
  // the entry of a step: one text for all, or the one of its level (the last, when there are fewer)
  const of = function (v, lv) { return Array.isArray(v) ? v[Math.min(v.length, lv) - 1] : v; };
  const kindOf = function (t) { const e = INFO[t.line]; return e ? of(e.k, t.lv) : ''; };
  I.tag = function (t) { const k = KIND[kindOf(t)]; return k ? k[0] : ''; };
  const AIR = { jaeger: UT.FIGHTER, bomber: UT.BOMBER, tarnb: UT.STEALTH }, SHIP = { zerst: 0, schlacht: 1, uboot: 2, traeger: 3 };
  const two = function (v) { const k = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.round(v / k) * k; };   // (two digits: it is a guess, and the page is not drawn anew all the time)

  // ---------- economy: what it brings this player ----------
  // gold a minute of each source a line lifts (factories: the worth of what they make, as on their own card)
  const sums = function (g, h) {
    const f = h.finM || {}, S = { city: Math.max(0, f.city || 0), sea: Math.max(0, f.sea || 0) + Math.max(0, f.air || 0), fab: 0, site: 0, oel: 0, stahl: 0, elek: 0 };
    for (const u of h.units) {
      if (u.type !== UT.FACTORY || !u.built || !(u.make > 0) || u.still > g.ticks) continue;
      const j = g.prodOf(u); S.fab += u.make;
      if (j === 'elek') S.elek += u.make; else if (j === 'raw' && u.site >= 0) { S.site += u.make; const k = g.map.sites[u.site].good; if (k === 'oel' || k === 'stahl') S[k] += u.make; }
    }
    return S;
  };
  const SRC = { indu: 'fab', bahn: 'fab', stadt: 'city', handel: 'sea', raff: 'oel', huette: 'stahl', chip: 'elek' }, NONE = { fab: 'keine Fabrik, die läuft', city: 'keine Stadt', sea: 'keinen Hafen und keinen Flugplatz mit Handel', oel: 'keine Fabrik auf Öl', stahl: 'keine Fabrik auf Stahl', elek: 'keine Fabrik, die Chips macht', site: 'keine Fabrik auf einem Rohstoff' };
  const srcOf = function (t) { return t.line === 'stoff' ? t.lv === 2 || t.lv === 5 ? 'site' : '' : SRC[t.line] || ''; };
  // the yield with k steps of its line
  const mul = function (line, k) {
    const S = G.STUFEN; let m = 1;
    if (line === 'bahn') return 1 + (k ? S.rail[k - 1] : 0); if (line === 'raff' || line === 'huette' || line === 'chip') return 1 + 0.25 * k;
    if (line === 'stoff') return 1 + (k > 1 ? 0.08 : 0) + (k > 4 ? 0.15 : 0);
    for (let i = 0; i < k; i++) m *= 1 + S.grow[i]; return m;
  };
  I.gain = function (g, h, t, S) { const s = srcOf(t); if (!s) return null; return (S || sums(g, h))[s] * (mul(t.line, t.lv) / mul(t.line, t.lv - 1) - 1); };
  // (only the next step of a line: of what one has now)
  I.best = function (g, h) {
    const S = sums(g, h); let b = null, bm = 20;   // what takes longer than that is no advice
    for (const id of Object.keys(SRC).concat('stoff')) {
      const l = G.LINE[id], n = l ? g.lineLv(h, id) : 0, t = l && l.steps[n]; if (!t || !srcOf(t) || t.needs.some(function (k) { return !g.has(h, k); })) continue;
      const v = I.gain(g, h, t, S), m = v > 0 ? g.techGold(h, t.id) / v : Infinity; if (m < bm) { bm = m; b = t.id; }
    }
    return b;
  };
  const money = function (g, h, t, done) {
    const s = srcOf(t); if (!s || done) return '';
    if (g.lineLv(h, t.line) !== t.lv - 1) return '';
    const v = two(I.gain(g, h, t)), c = g.techGold(h, t.id), paid = g.opts.infiniteGold || (h.techPaid && h.techPaid[t.id]);
    if (!(v >= 1000)) return '<div class="inG no"><b>Bringt dir jetzt nichts</b><small>Du hast noch ' + NONE[s] + '.</small></div>';
    const m = c / v, M = m < 1 ? 'weniger als einer Minute' : m < 1.5 ? 'etwa einer Minute' : 'etwa ' + Math.round(m) + ' Minuten';
    return '<div class="inG' + (m > 20 ? ' no' : '') + '"><b>Bringt dir etwa +' + G.fmt(v) + (s === 'oel' || s === 'stahl' || s === 'elek' || s === 'site' ? ' an Wert' : ' Gold') + ' pro Minute</b><small>' + (paid ? '' : 'Nach ' + M + ' hat es sich bezahlt gemacht, danach ist es Gewinn.' + (m > 20 ? ' Das dauert lange: Zuerst mehr davon bauen.' : '')) + '</small></div>';
  };

  // ---------- models: what is there already ----------
  const old = function (g, h, t) {
    const c = SHIP[t.line], ty = AIR[t.line], S = G.STUFEN; if (c === undefined && !ty) return '';
    const type = ty || UT.WARSHIP, cls = c || 0, of1 = function (m) { return G.mkCost(m, type, cls, g.late()); }; let n = 0, v = 0;
    for (const u of h.units) {
      if (!ty) { if (u.type === UT.WARSHIP && (u.cls || 0) === cls && (u.mk || 1) < t.lv) { n++; v += of1(t.lv) - of1(u.mk || 1); } }
      else if (u.air && u.air[ty] > 0) { const l = g.planesAt(u, ty); for (let i = 1; i < t.lv; i++) if (l[i]) { n += l[i]; v += l[i] * (of1(t.lv) - of1(i)); } }
    }
    if (!n) return '';
    return 'Du hast ' + n + (n === 1 ? ' älteres. Es' : ' ältere. Alle') + ' umrüsten kostet etwa ' + G.fmt(two(g.modelBase(type, cls) * v * S.refit * (!ty && g.lineLv(h, 'werft') > 2 ? 0.5 : 1))) + ' Gold.';
  };

  // ---------- the box ----------
  let open = true;
  I.toggle = function () { open = !open; };
  I.html = function (g, h, t, done) {
    const e = INFO[t.line]; if (!e) return ''; css();
    const k = kindOf(t), K = KIND[k], model = k === 'model' || (k === 'neu' && G.isModel(t.line)), ship = SHIP[t.line] !== undefined, line = function (n, s) { return s ? '<dt>' + n + '</dt><dd>' + s + '</dd>' : ''; };
    const first = t.lv <= G.LINE[t.line].free;   // (owned from the start)
    const todo = of(e.d, t.lv) || (model ? (ship ? 'Im Hafen kaufen.' : 'Am Flugplatz kaufen.') + (t.lv > 1 ? ' Alte rüstest du ' + (ship ? 'bei einem eigenen Hafen' : 'am Flugplatz') + ' um.' : '') : 'Nichts.');
    const cost = of(e.c, t.lv) || (model ? (first ? 'Jedes ' : 'Die Forschung zahlst du einmal, dazu jedes ') + (ship ? 'Schiff' : 'Flugzeug') + ' beim Kauf. Danach ' + (ship ? 'braucht es' : 'brauchen Besitz und Flüge') + ' laufend Öl.' : '');
    return money(g, h, t, done) + '<div class="inB"><button type="button" class="inH" data-act="bm:i" aria-expanded="' + open + '"><i>i</i><b>Info: einfach erklärt</b><u>' + (open ? '−' : '+') + '</u></button>' +
      (open ? '<dl>' + line('Was ist das?', esc(of(e.o, t.lv))) + line(K[0], esc(K[1]) + (model && !first ? ' ' + esc(old(g, h, t)) : '')) + line('Was muss ich danach tun?', esc(todo)) + line('Zahle ich immer wieder?', esc(cost)) + line('Wann lohnt es sich?', esc(of(e.w, t.lv))) + '</dl>' : '') + '</div>';
  };
  function css() {
    if (document.getElementById('inCss')) return; const e = document.createElement('style'); e.id = 'inCss';
    e.textContent = '.inT{justify-self:start;padding:3px 9px;border-radius:7px;background:color-mix(in srgb,var(--ac) 28%,#15222f);font:600 13px var(--display)}.inG{display:grid;gap:2px;padding:8px 10px;border-radius:9px;background:rgba(126,231,135,.13)}.inG b{font:700 16px/1.2 var(--display);color:#7ee787}.inG.no{background:rgba(255,176,138,.1)}.inG.no b{color:#ffb08a}.bmBox .inG small{font:500 13.5px/1.3 var(--body);color:var(--ink)}' +
      '.inB{border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.03)}.inH{display:flex;align-items:center;gap:8px;width:100%;min-height:40px;padding:0 10px;border:0;background:none;color:var(--ink);cursor:pointer;text-align:left}.inH b{flex:1;font:700 15.5px var(--display)}.inH i{width:20px;height:20px;border-radius:50%;background:var(--ac);color:#0b1520;font:700 14px/20px var(--display);text-align:center}.inH u{text-decoration:none;font:600 20px var(--display);color:var(--muted)}' +
      '.inB dl{margin:0;padding:0 10px 10px}.inB dt{margin-top:8px;font:600 13px var(--display);color:var(--ac)}.inB dt:first-child{margin-top:0}.inB dd{margin:1px 0 0;font:500 14.5px/1.38 var(--body)}' +
      '.bmT small .inP{color:#7ee787}.bmN .inS{position:absolute;left:-6px;top:-8px;padding:0 7px;border-radius:7px;background:#7ee787;color:#06260c;font:700 11.5px/17px var(--display)}';
    document.head.appendChild(e);
  }
  I.css = css;
})(globalThis.G = globalThis.G || {});
