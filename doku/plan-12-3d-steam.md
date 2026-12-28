# Plan 12: alle Bilder in 3D für die Steam-Version

Auftrag von Blackout, 28. und 29.12.2026: eine eigene Version zum Herunterladen, alle vorhandenen Grafiken bleiben, werden aber genauer und viel krasser, «wie ein professionelles Ding», nicht «halbpatzig». Der Speicher ist dort egal. Der Auftrag darf viele Stunden dauern.

Grundlage ist `plan-steam.md` (Entscheid für Blender, Lizenzen, Apple-App, Verkauf). Dieser Plan sagt, **wie die Bilder entstehen**. Stand: eine Probe der Fabrik, im Spiel ist noch nichts.

![Heute und Probe](steam/vergleich.jpg)

## Die Idee: aufnehmen statt nachbauen
Jedes Gebäude und jede Stadt ist im Code schon aus Bauteilen zusammengesetzt: `O.build` (`src/06o_orte.js`) ruft den Maler `O.P` (`src/06n_oben.js`) mit Teil, Ort, Drehung, Grösse und **Höhe** auf, zum Beispiel `gable` (Giebeldach), `tank`, `chimney`, `hangar`, `truck`, `tree`, `road`.

`tools/steam/aufnahme.js` schreibt diese Aufrufe als Liste heraus. Ausprobiert mit Fabrik 5 (79 Teile), Stadt 13 (290), Flugplatz 9 (152) und Hafen 6 (234). Ein Blender-Skript setzt die gleichen Teile in 3D an die gleiche Stelle. Das bringt:
- **Nicht über 200 Bilder von Hand, sondern etwa 50 gute Bauteile.** Wird ein Bauteil besser, werden alle Gebäude besser.
- Alles bleibt am gleichen Ort. Kräne, Geschütze, Züge, Autos, Schiffe am Steg und die Fahne passen weiter (`meta`).
- Ein Stil, weil alles aus denselben Teilen kommt.

**Grenzen, die man kennen muss:** Einige Teile sind nur als freie Fläche gemalt (`rect`, `poly`, `disc`, `line`, oft mit einer Farbe als Funktion). Flach auf dem Boden werden daraus Beläge und Markierungen. Mit Höhe braucht es eine Regel pro Fall oder ein neues, benanntes Bauteil. Damit rechnen, dass das der mühsamste Teil ist.

## Regeln
- Arbeiten auf dem Branch `steam/bilder`. Nie auf `main` ohne ein ausdrückliches Ja von Blackout.
- Browser und Handy bleiben Bild für Bild gleich. Alles Neue liegt hinter dem Build `steam`.
- Fehlt ein 3D-Bild, zeigt das Spiel das heutige. So ist es immer spielbar.
- Licht von oben links, Schatten nach rechts unten, genau von oben (senkrechte Kamera ohne Perspektive), wie in `stil.md`.
- Keine fertigen Gebäude aus dem Netz. Oberflächen nur CC0 (Poly Haven, ambientCG), jede mit Quelle in `doku/steam/quellen.md`. Kommt man in der Cloud nicht an die Seiten, werden die Oberflächen im Skript erzeugt wie in der Probe.
- Keine Zeichen oder Logos echter Firmen und Armeen.
- Bilder nicht in Git, das Repo würde riesig. In Git kommen Skripte, Listen und kleine Vorschauen (höchstens 300 KB). Das fertige Paket kommt als Datei an ein Release.
- Nach jeder Etappe committen, pushen und `doku/steam/stand.md` nachführen: was fertig ist, was als Nächstes kommt, welcher Befehl weitermacht. Bricht die Sitzung ab, geht es dort weiter.

## Rechenzeit
Gemessen ohne Grafikkarte: 54 s für ein Bild mit 1024 Pixeln, 3,5 min mit 2048. Für etwa 250 Bilder sind das rund 4 Stunden in 1024 oder 15 Stunden in 2048. Darum:
- Zum Entwerfen klein rendern (512 Pixel, wenige Strahlen, mit Entrauschen).
- In der Cloud nur Vorschauen und das Musterstück in voller Grösse.
- Die ganze Serie auf Blackouts PC mit Grafikkarte. Dafür ein Befehl, der alles rendert, Fertiges überspringt und nach einem Abbruch weitermacht.

## Etappe 0: vorbereiten
1. `pip install bpy --break-system-packages`, die Probe `tools/steam/fabrik_probe.py` nachrendern.
2. **Messen, wie gross die Bilder sein müssen:** Wie viele Bildpunkte hat eine Fabrik der Stufe 10 beim nächsten Zoom, auf einem normalen und einem 4K-Bildschirm? Daraus folgt die Grösse. Nicht raten.
3. Liste aller Bilder in `tools/steam/liste.json`: Art, Stufe, Varianten, Grösse, Stand.

**Fertig, wenn:** Liste und gemessene Grösse stehen in `stand.md`.

## Etappe 1: Aufnahme und Übersetzer
1. `aufnahme.js` für alle Arten und Stufen laufen lassen. Zählen, welche Teile wie oft vorkommen, die häufigsten zuerst bauen.
2. `tools/steam/bauen.py`: liest die Liste, setzt für jedes Teil einen einfachen Körper mit der richtigen Höhe, Kamera und Licht.
3. **Prüfen durch Übereinanderlegen:** Umriss des 3D-Bilds gegen das heutige Bild. Abweichung am Rand höchstens 2 Bildpunkte der heutigen Auflösung.

**Fertig, wenn:** Alle 10 Arten in den Stufen 1, 5 und 10 und drei Städte als graue Klötze am richtigen Ort stehen. Bild mit allen nebeneinander.

## Etappe 2: die Bauteile
Ein Bauteil nach dem anderen in `tools/steam/teile/`, in dieser Reihenfolge:
1. **Dächer und Hallen:** `gable`, `hip`, `flat`, `hall`, `hangar`, `house`, `clay`, `sky`, `tower`. Mit Dachrinnen, Lüftern, Fenstern, Türen, Vordächern, Rohren.
2. **Boden:** `road`, `arcRoad`, `conc`, `line`, `dash`, `pad`. Asphalt mit Rissen, Flicken, Reifenspuren; Beton mit Fugen und Flecken; Ränder, die ausfransen.
3. **Industrie:** `tank`, `chimney`, `cone`, `dome`, `silo`, `crane`, `boxes`, `fence`, `guard`, `sandbags`.
4. **Natur:** `tree`, `trees`. Mindestens sechs Bäume pro Landschaft (normal, Wüste, Schnee).
5. **Fahrzeuge und Waffen:** `car`, `truck`, `heli`, `jet`, `prop`, `launcher`, `tel`, `flatRadar`, `turret`, `missile`.
6. **Schiffe:** `boat`, `destroyer`, `submarine`, `carrier`, `freighter`.

Jedes Teil bekommt drei bis fünf Varianten, die der Startwert wählt, damit nichts kopiert aussieht. Kanten leicht gerundet, Schmutz in den Ecken, Rost nur, wo Wasser läuft. Das Dach des Besitzers ist ein eigenes Material, damit jede Spielerfarbe geht.

**Fertig, wenn:** ein Musterblatt mit allen Teilen und ihren Varianten da ist und jedes Teil die Prüfung unten besteht.

## Etappe 3: das Musterstück
Fabrik Stufe 5 in voller Grösse, daneben eine Stadt der Stufe 8 und ein Hafen der Stufe 6. Fehler der ersten Probe beheben: Panzer und Autos sind zu klein, der Rand des Hofs ist zu gerade, der Boden ist gross und leer, der Boden passt nicht zur Karte.

**Halt:** Die drei Bilder an Blackout schicken, heute gegen neu, nah und weit. Bis er Ja oder Nein sagt, darf an den Etappen 4 und 5 weitergearbeitet werden, aber nichts in Serie gerendert.

## Etappe 4: ins Spiel
1. Aus einem Rendern mehrere Ebenen: Farbe, Schatten (allein, weich), Maske der Spielerfarbe, Leuchten (Fenster, Feuer), Höhe.
2. Neuer Build `steam` in `tools/build.py` und eigener Ordner für die Bilder. Die Windows-App (`app/`) lädt sie von der Festplatte. `app/holen.js` kopiert sie mit.
3. Einbau an einer Stelle: `place` in `src/06p_rework.js` liefert heute die gemalten Bilder. Im Build `steam` schaut es zuerst ins Paket. `meta` kommt weiter von `O.build`, damit alles Bewegte stimmt.
4. **Spiegeln und Drehen beachten:** `O.build` spiegelt und dreht Gebäude nach dem Startwert (`own`, `TURN`). Ein fertiges Bild darf man nicht einfach spiegeln, sonst fällt der Schatten falsch. Also pro Gebäude vier feste Varianten rendern und den Startwert darauf abbilden, oder den Schatten getrennt zeichnen. Beides ausprobieren und messen.
5. Der Boden rundum (`settle`, `P.land`) franst in die Landschaft aus. Dafür braucht das Bild einen weichen, durchsichtigen Rand.
6. Bilder in drei Grössen, damit weit weg nichts flimmert. Nur laden, was zu sehen ist.

**Fertig, wenn:** Fabrik, Stadt und Hafen im Spiel stehen, mit zwei Spielerfarben, im Nebel, im Bau und zerstört, und `node test/pixgleich.js` für die anderen Versionen gleich bleibt.

## Etappe 5: alle Gebäude
Reihenfolge: Fabrik (mit den Arten aus `WORKS`), Hafen, Flugplatz, Raketensilo, Flugabwehr, Raketenabwehr, Radar, Verteidigungsposten, Flugabwehrkanone, Baustelle. Zehn Stufen pro Art. Nach jeder Art ein Blatt mit allen zehn Stufen nebeneinander: Man muss die Stufe von weitem erkennen.

## Etappe 6: Städte
14 Stufen in drei Landschaften (normal, Wüste, Schnee) und drei Formen, zusammen 126 Bilder. Hochhäuser brauchen am meisten Arbeit: gestaffelte Dächer, Technik auf dem Dach, Landeplätze, Pools, Gärten. Autos, Züge und Bahnhof bleiben beweglich und liegen nicht im Bild.

## Etappe 7: Schiffe, Flugzeuge, Züge, Raketen
Jedes einmal in 3D, dann in 32 Richtungen gerendert, weil das Licht stehen bleibt, wenn sich das Schiff dreht. Türme und Radare als eigene Teile. 17 Schiffsmodelle gibt es schon (`O.model`), sie geben Rumpf und Masse vor.

## Etappe 8: die Landschaft
Sie füllt den grössten Teil des Bildschirms. Passt sie nicht zu den Gebäuden, wirkt alles aufgeklebt. Heute kommt sie aus `src/06h_pixmap.js` in Kunstpixeln.
1. Mehr Kunstpixel pro Feld im Build `steam` und messen, was das kostet.
2. Oberflächen für Wiese, Acker, Wald, Sand, Fels und Schnee, weich gemischt nach denselben Regeln wie heute.
3. Baumkronen aus den Bäumen von Etappe 2.
4. Meer mit Wellen, Tiefe und Schaum an der Küste.

## Etappe 9: Effekte und Ton des Bilds
Explosionen, Rauch, Feuer, Kielwasser, Mündungsfeuer als gerenderte Bildfolgen. Danach die Farben des ganzen Bilds abstimmen, Tag für Tag gleich, kein Filter, der die Spielerfarben verfälscht.

## Prüfung für jedes Bild
Ein eigener Prüfer schaut nur das Bild an, nicht den Code. Er sagt zu jedem Punkt Ja oder Nein, bei einem Nein geht es zurück. Höchstens drei Runden pro Bild, dann aufschreiben, was fehlt, und weitermachen.
1. Erkennt man auf einen Blick, was es ist, auch bei halber Grösse?
2. Sieht man die Stufe im Vergleich zur Stufe davor und danach?
3. Stimmen die Grössenverhältnisse (Mensch, Auto, Tür, Haus)?
4. Kommt das Licht von oben links, und sitzt der Schatten am Gebäude?
5. Ist die Spielerfarbe klar, auch bei Rot, Gelb und Dunkelblau?
6. Passt es zum Musterstück, und wiederholt sich nichts sichtbar?
7. Franst der Rand in die Landschaft aus, ohne Viereck?

Dazu misst ein Test: Umriss am richtigen Ort, keine leeren Bilder, Bildrate im Spiel mindestens 60 auf Blackouts PC, Laden ohne Ruckler, Grösse des Pakets.

## Was zuerst liefern, wenn die Zeit nicht reicht
Etappe 0 bis 4 mit Fabrik, Stadt und Hafen im Spiel ist mehr wert als hundert Bilder, die niemand im Spiel sieht.

## Offen
- Gefällt Blackout der Stil der Probe? Er hat noch nicht geantwortet.
- Welche Grafikkarte hat sein PC? Davon hängt die Rechenzeit ab.
- Lizenz von OpenFront vor dem Verkauf klären (`plan-steam.md`, «Vor dem Verkauf klären»).
