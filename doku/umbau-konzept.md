# Umbau des Langen Spiels: Konzept (Entwurf, 09.12.2026)

Entwurf zum Besprechen, noch nichts gebaut. Ziel: eine Mischung aus OpenFront (Anfang, Karte, Bedienung, Truppen als Zahl, Städte, die einfach aufploppen) und Hearts of Iron (Fronten, Angriffspläne, Versorgung, Seegebiete, Weltspannung, Fraktionen). Das kurze Spiel bleibt, wie es ist. Grafik und Handy sind vorerst egal, es geht nur um das Spiel.

## 1. Befund: Warum das Lange Spiel heute nicht trägt
| Was man erlebt | Ursache |
| --- | --- |
| Gewonnen mit «Städte bauen, Doppelklick, ganze Front» | Es gibt einen Weg, der immer funktioniert. Truppen kommen aus Städten, Städte aus Gold, und mehr Truppen gewinnen. Nichts zwingt zu einer anderen Entscheidung. |
| Ein Land fällt in 3 Sekunden | Der Angriff frisst Felder pro Tick. Nichts bremst ihn auf Dauer (keine Versorgung, keine Erschöpfung). |
| Komische, verstreute Gebiete | Land wird Feld für Feld genommen, wo gerade Truppen sind. Zipfel, Inseln und Löcher bleiben, und keine Regel räumt sie auf. |
| Bots nerven und schicken dauernd Boote | Die KI würfelt (`src/05_ai.js`: `chance(18)` → `boat()`, ohne Grund und ohne Folgen). Wer angreift, zahlt nichts dafür. |
| Mexiko greift die USA an | Krieg braucht keinen Grund. Klein gegen Gross wird nicht bestraft, und es gibt keine Weltlage. |
| Häfen, Flughäfen, Forschung: «keine Ahnung, was man macht» | Ein Baukasten ohne System: Jedes Teil ist ein eigenes Extra, keines wird gebraucht. |
| Schiffe bringen nichts (vorher zu stark) | Schiffe wirken nur dort, wo sie gerade sind. Ohne Seegebiete, Handel und Landungen gibt es nichts, wofür sich eine Flotte lohnt. |
| Flugabwehr unnötig und zu teuer | Die Luftwaffe bedroht nichts, was man braucht. Also braucht es auch keine Abwehr. |

Kern: Es fehlen **Einschränkungen**, die Entscheidungen erzwingen: Versorgung, Zeit, Grund für Krieg, Geografie. Hearts of Iron ist gut, weil fast alles davon abhängt: Wo ist die Bahn? Wer hat die Seeherrschaft? Habe ich Öl? Wer ist mit wem verbündet?

## 2. Leitidee: drei Phasen, eine Runde von 90 bis 120 Minuten
1. **Landnahme (0 bis etwa 10 Min.), wie OpenFront heute:** spawnen, freies Land einnehmen, ganze Front, schnell. Bots gibt es nur in dieser Phase als freies Land, das sich wehrt.
2. **Aufbau und Spannung (etwa 10 bis 30 Min.):** Grenzen festigen sich, Regionen entstehen, Wirtschaft, Handel, Bündnisse. Grosse Mächte rüsten auf, die Weltspannung steigt. Krieg geht nur mit Kriegsgrund.
3. **Krieg (ab etwa 30 Min.):** Fronten, Angriffspläne, Versorgung, See- und Luftherrschaft. Langsam, planbar, mit grossen Momenten wie Kesseln, Landungen oder der Abschaltung des Handels.

Übergang 1 → 2: Wenn alles freie Land vergeben ist oder nach 10 Minuten. Dann gilt «Feste Front» (Abschnitt 3).

## 3. Land und Front: keine komischen Gebiete mehr
**Regionen.** Die Karte bekommt eine zweite Ebene: etwa 300 bis 600 Regionen auf der Erde, mit Flüssen, Gebirgen und Küsten als Grenzen, erzeugt aus den Karten-Daten. Felder bleiben, wie sie sind (OpenFront-Look), aber ab Phase 2 gilt:
- **Eine Region gehört dem, der ihren Kern (die grösste Stadt oder die Mitte) hält.** Nimmt man den Kern, fällt die ganze Region nach kurzer Zeit (30 s) an einen. Das gibt saubere Grenzen statt Zipfeln.
- **Abgeschnittene Stücke** ohne Landweg und ohne Hafen zum eigenen Kern verlieren die Versorgung. Nach 60 s fallen sie an den, der sie umschliesst. Kleine Krümel (unter 50 Feldern) fallen sofort.
- **Regionen sind die Einheit für alles Weitere:** Rohstoffe, Siege, Kriegsziele, Luft- und Seegebiete.

**Front.** Zwischen zwei Ländern im Krieg gibt es eine Frontlinie. Truppen bleiben eine Zahl, werden aber auf **Fronten verteilt**. Jede Front zeigt ihre Truppen und ihre Stärke (Truppen × Ausrüstung × Versorgung × Organisation). Wo man nichts tut, verteilt das Spiel die Truppen von selbst nach Bedrohung.

## 4. Angriffe: Pfeile statt Doppelklick
**Angriffsplan (Pfeil).** Man zieht von einer Front einen Pfeil zu einem Ziel (Region, Stadt, Küste) und gibt ihm einen Anteil der Truppen dieser Front.
- **Planung:** Ein Pfeil, der vor dem Start wartet, sammelt einen Planungsbonus, bis +50 % nach 60 s. Beim Vorrücken baut sich der Bonus wieder ab. Vorbereitung lohnt sich, ist aber keine Pflicht (Leitsatz in `vision.md`).
- **Tempo:** Eine Region braucht 30 bis 120 s, je nach Gelände und Widerstand. Ein ganzes Land fällt in Minuten, nicht in Sekunden.
- **Organisation:** Angreifen verbraucht Organisation. Ist sie leer, bleibt der Pfeil stehen und muss sich erholen. So entsteht ein Rhythmus aus Stoss, Halt und neuem Stoss, und die Verteidigung hat Zeit zu reagieren.
- **Gelände:** Fluss ×2, Gebirge ×3, Wald und Stadt ×1.5 Verlust für den Angreifer. Am Pfeil sieht man vor dem Start: überlegen / ausgeglichen / zu schwach, mit Grund («Fluss», «keine Versorgung», «keine Lufthoheit»).
- **Zange und Kessel:** Treffen sich zwei Pfeile hinter feindlichen Truppen, ist das eingeschlossene Stück ein Kessel. Seine Truppen sind ohne Versorgung, kämpfen schwach und ergeben sich nach einer Zeit. Das ist der grosse Moment, auf den man hinplant.

**Ganze Front.** Bleibt erhalten, wird aber ab Phase 2 teuer: Jeder Abschnitt greift mit dem an, was dort steht, ohne Planungsbonus und mit doppeltem Verlust an Organisation. Gegen eine intakte Front läuft man sich fest. Gegen einen Gegner, dessen Organisation und Versorgung zusammenbrechen, reicht es zum Abschliessen.

## 5. Versorgung: der Ort entscheidet
- **Versorgung kommt aus der Hauptstadt** und fliesst über Bahnlinien zu **Versorgungsknoten** (eigenes Gebäude oder jede Stadt ab Stufe 2). Häfen versorgen über See, aber nur bei Seeherrschaft (Abschnitt 8).
- Jeder Knoten versorgt einen Umkreis. Eine Front ausserhalb davon kämpft mit −50 %, ganz abgeschnitten mit −90 %.
- Der Angreifer läuft sich so von selbst fest, wenn er zu weit vorstösst. Er muss Knoten und Bahn nachziehen. Eroberte Bahnhöfe und Häfen des Gegners sind darum wichtige Ziele.
- Die bestehende Bahn (`src/04b_rail.js`) wird damit endlich gebraucht.

## 6. Wirtschaft: einfach, aber nach Geografie
Weiter OpenFront-einfach: keine 30 Fabrikarten, keine Konzerne.
- **Stadt:** Bevölkerung, daraus Truppen und Gold, wie heute.
- **Fabrik:** Industriepunkte. Sie gehen in eine kleine Produktionsliste: Ausrüstung fürs Heer, Panzer, Flugzeuge, Schiffe, Raketen. Man entscheidet, wohin die Industrie geht. Mehr Truppen ohne Ausrüstung sind schwach.
- **Drei Rohstoffe an echten Orten:** Öl (Nahost, Kaukasus, Texas, Venezuela, Rumänien …), Stahl (Ruhr, Ural, Appalachen, Mandschurei …) und Seltene Metalle (Afrika, Südamerika). Gelagert in Regionen. Panzer und Flugzeuge brauchen Öl, Schiffe und Panzer brauchen Stahl, Raketen brauchen Seltene Metalle. Fehlt ein Rohstoff, wird langsamer und schlechter gebaut.
- **Handel:** Man wählt Handelspartner, zum Beispiel «Öl gegen Gold». Die Handelsroute läuft sichtbar über See oder Bahn. Sie kann gekappt werden: Seeblockade, Krieg, Sanktion. Ein Inselstaat lebt vom Handel und braucht dafür eine Flotte. Ein Land ohne Öl muss handeln oder erobern. Daraus entstehen Kriegsgründe.

## 7. Diplomatie: Krieg braucht einen Grund
- **Weltspannung (0 bis 100)** für die ganze Welt. Sie steigt, wenn jemand aufrüstet, Kriegsgründe erstellt, Kriege führt oder Atomwaffen baut.
- **Kriegsgrund:** Krieg gegen ein Land braucht einen gerechtfertigten Kriegsgrund. Das dauert (etwa 2 Minuten), kostet Einfluss und erhöht die Spannung. Der Gegner sieht es kommen. Ohne Grund geht nur ein Überfall: sofortiger Krieg, aber viel Spannung, und alle anderen dürfen gegen einen vorgehen.
- **Grossmächte:** USA, Russland, China, Deutschland, Grossbritannien, Frankreich, Japan, Indien … starten stärker, mit echten Stärken, etwa die Seemacht Grossbritannien und Japan oder die Landmacht Russland. Kleine starten schwächer, können aber:
  - sich garantieren lassen (eine Grossmacht tritt in den Krieg ein),
  - **Koalitionen** bilden (gemeinsame Sicht, Militärzugang, gemeinsame Kriegsziele, geteilte Rohstoffe),
  - Stützpunkte vergeben (die Grossmacht darf dort Flugplatz und Hafen haben, man bekommt Gold oder Schutz).
- **Bedrohung:** Wer viel erobert, macht anderen Angst. Ab einer Schwelle bilden die Nachbarn eine Koalition gegen ihn (wie in Europa Universalis). So haben die Kleinen eine Chance, und der Grösste läuft nicht einfach davon.
- **Sanktionen, Handel abbrechen, Embargo** als Druckmittel ohne Krieg.

## 8. Marine: Seegebiete, eigene Schiffe, Handel
- **Seegebiete** (etwa 60 auf der Erde: Nordsee, Mittelmeer Ost, Karibik …). Jedes zeigt, wer dort wie stark ist (**Seeherrschaft**).
- **Flotten** bekommen einen Auftrag für ein Seegebiet: Patrouille, Konvoischutz, Handelskrieg, Blockade, Landung unterstützen. Keine Schiffe, die man einzeln schiebt.
- **Schiffsbau, nah herangezoomt im Hafen:** Rumpf wählen (klein, mittel, gross, Träger, U-Boot), dazu 2 bis 3 Module (Geschütze, Torpedos, Flak, Sonar, Panzerung, Hangar). Je nach Lage baut man anders: U-Boote gegen den Handel eines Inselstaats, Zerstörer mit Sonar gegen U-Boote, Träger für Fernkrieg. Das ist eine vereinfachte Fassung des Schiffsdesigners aus Hearts of Iron.
- **Wozu man sie braucht:** Seeherrschaft hält den eigenen Handel und die Versorgung über See offen und kappt die des Gegners. Landungen gehen nur bei Seeherrschaft. Seeblockaden machen Inselstaaten verwundbar. Damit ist die Flotte nie nutzlos und nie allmächtig.
- **Flugzeugträger** = beweglicher Flugplatz in einem Seegebiet. Er kann Küsten bombardieren und Landungen decken (Abschnitt 9).

## 9. Luftwaffe: Luftzonen statt einzelner Flüge
- Luftzonen = Gruppen von Regionen. Flugplätze und Träger haben eine Reichweite.
- Aufträge pro Zone: **Lufthoheit** (Jäger), **Bodenunterstützung** (+ Stärke für Pfeile in der Zone), **strategische Bomben** (Fabriken, Bahn und Knoten treffen: Versorgung und Industrie des Gegners sinken), **Seeangriff**.
- **Lufthoheit** gibt Pfeilen und Flotten in der Zone einen Bonus, dem Gegner einen Malus.
- **Flugabwehr** wird billig und örtlich und schützt Fabriken, Städte und Knoten. Weil Bomben jetzt Versorgung und Industrie treffen, braucht man sie auch.

## 10. Raketen und Atomwaffen
- Raketenstützpunkte stehen an bestimmten Orten, und ihre Reichweite zählt (wie heute `armSilo`, `weaponReach`). Sie treffen Fabriken, Knoten und Häfen.
- Atomwaffen spät, teuer, mit grossem Sprung der Weltspannung. Ein Einsatz macht einen zum Ziel aller (Bedrohung). Das wirkt als Abschreckung, nicht als Siegknopf.

## 11. Forschung
Etwa 25 Kästchen in 5 Ästen: Heer, Marine, Luft, Industrie, Raketen. Bezahlt wird mit Forschungspunkten statt mit Unis (`doku/forschung-entwurf.md`). Jedes Kästchen schaltet etwas Sichtbares frei, etwa einen neuen Schiffsrumpf, ein Modul oder schnellere Versorgung, statt +3 %.

## 12. Bots und Nationen
- **Bots** gibt es nur in der Landnahme. Danach werden sie zu neutralem Land, das man einfach nehmen kann (ohne Kriegsgrund), oder sie lösen sich auf. Keine Boote ohne Grund mehr.
- **Nationen** haben Ziele und einen Charakter: Rohstoff haben wollen, Nachbarn mit Grund, Seemacht oder Landmacht. Sie halten sich an dieselben Regeln (Kriegsgrund, Versorgung). Ein Angriff kommt angekündigt (Kriegsgrund sichtbar) und aus einem Grund.

## 13. Bedienung
Zoom bedeutet Ebene:
- **Weit:** Fronten, Pfeile, Seegebiete, Luftzonen, Handelsrouten, Diplomatie.
- **Nah:** Städte, Fabriken, Knoten, Häfen, Schiffsbau im Hafen.

Wenige Fenster: Produktion, Handel, Diplomatie und Forschung, je eines.

## 14. Was wegfällt oder anders wird
Aus dem heutigen Langen Spiel: 8 Bombenarten → 3 (Marschflugkörper, Rakete, Atombombe). Spione → durch Sicht über Bündnisse und Radar ersetzt. Tarnturm, Minen, Radarschiff → zu Modulen im Schiffsbau. Kriegsmüdigkeit nach Feldern → ersetzt durch Bedrohung und Versorgung. Verteidigungsposten → Teil von Gelände und Eingraben an der Front. Was davon später zurückkommt, entscheidet eine Testrunde.

## 15. Technik und Leistung
- Das klassische Spiel bleibt unberührt. Das neue Lange Spiel kommt in eigene Dateien, statt weiter überall `if (this.lang)` einzustreuen. Die heutigen `this.lang`-Stellen werden schrittweise abgebaut.
- Regionen, Fronten, Seegebiete und Luftzonen sind wenige hundert Objekte. Das ist billig, auch mit 500 Spielern. Langsamere Angriffe heissen auch weniger geänderte Felder pro Tick, also weniger Arbeit für Simulation und Bild.
- Gleichlauf bleibt Pflicht (`det.js`): Regionen werden beim Laden aus der Karte berechnet, immer gleich.
- Zu klären: Ist die Erde mit 16 Mio. Feldern die richtige Karte, oder eine kleinere Erde (etwa 4 Mio.)? Erst messen (`test/skala.js`).

## 16. Reihenfolge (nach jedem Schritt eine Testrunde)
| Schritt | Was | Frage an die Testrunde |
| --- | --- | --- |
| 1 | Regionen, saubere Grenzen, Front, Pfeile mit Planung, Organisation und langsamerem Tempo, ganze Front teuer, Bots nur in der Landnahme | Macht Angreifen Spass? Fühlt es sich geplant an? |
| 2 | Versorgung (Knoten, Bahn), Gelände am Pfeil, Kessel | Muss man jetzt überlegen, wo man angreift? |
| 3 | Wirtschaft: Fabrik und Produktion, 3 Rohstoffe, Handel | Weiss man, was man bauen soll und warum? |
| 4 | Diplomatie: Weltspannung, Kriegsgrund, Grossmächte, Koalitionen, Bedrohung | Haben Kleine eine Chance? Kommen Kriege aus Gründen? |
| 5 | Marine: Seegebiete, Aufträge, Schiffsbau, Handel kappen, Landungen | Lohnt sich eine Flotte, und welche? |
| 6 | Luftwaffe und Träger, Flugabwehr | Lohnt sich Lufthoheit? |
| 7 | Raketen, Atomwaffen, Forschung neu | Entscheidet man sich, statt alles zu stapeln? |

## Quellen (Recherche 09.12.2026)
- Hearts of Iron IV, Versorgung und Knoten: guildorder.com/games/hoi4/wiki/supply-and-logistics
- Hearts of Iron IV, Angriffspläne: forum.paradoxplaza.com (Development Diary 45)
- Hearts of Iron IV, Weltspannung und Fraktionen: guildorder.com/games/hoi4/wiki/diplomacy-and-faction-mechanics; Developer Diary 16 «World Tension»
- Hearts of Iron IV, Schiffsdesigner und Marineaufträge: thegamer.com/hearts-of-iron-4-design-ships-guide; Paradox «Dev Corner: Hydrodynamics»
- Supremacy 1914 und Call of War, Moral, Provinzen, Koalitionen: levelwinner.com (Anleitung Supremacy 1914), Steam-Seite Call of War
