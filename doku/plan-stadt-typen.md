# Plan Runde 15: Stadt-Typen (Stand 11.12.2026, gebaut; Abweichungen in `doku/aenderungen.md`, «Runde 15»)

Nur Pixel-Version. Dieser Plan ersetzt das Einbauen der Stadt in die Landschaft durch drei fertige Stadt-Bilder mit eigener Bodenplatte. Die Startnachricht für die Sitzung, die ihn baut, steht ganz unten.

## Warum
Heute malt die Landschaft die Stadt in die Kacheln (`src/06h_pixmap.js`: Lichtung `CL`, flacher Boden `Rf`, Plan der Stadt `cityPlan`, Bodenmaterial `planGround`). Die Kacheln wissen über `buckets` (`src/06j_pixworld.js`) und eine Signatur pro Kachel, welche Gebäude in ihnen stehen. Ändert sich die Signatur (neue Stadt, neue Stufe), wird jede Kachel im Umkreis neu gebaut (Umkreis `structDist + RC`, also oft 4 bis 9 Kacheln, auf jeder Zoomstufe). Das ist das Ruckeln beim Platzieren und Ausbauen.

Neu: Die Stadt steht wie Fabrik, Hafen und Militär als Bild über der Karte. Die Kachel weiss nichts mehr von ihr und muss nie mehr neu gebaut werden, wenn eine Stadt kommt oder wächst. Damit sie trotzdem in die Landschaft passt, gibt es drei Bilder: normal, Sand, Schnee.

## Was die Karte hergibt (gemessen am 11.12.2026)
Erde (5600 × 2902 Felder), Schnee so gezählt, wie die Pixel-Version ihn malt (Eis, oder höher als die Schneelinie aus `G.PIXMAP.snowT` und zugleich 500 m über dem Mittel der Umgebung `massOf`, oder Schneekappen-Bit dort, wo der Boden heraussticht). Die Zahlen sind eine Näherung pro Feld (ohne das feine Rauschen der Kunstpixel); `test/stadttyp.js` rechnet sie in der Runde genau nach.

| Mass | Wert |
| --- | --- |
| Land nach Bedeckung | Grasland 24 %, Wald 24 %, Eis 20 %, Ackerland 12 %, Wüste 12 %, Tundra 9 %, Sumpf 1 % |
| Schnee wie gemalt | 20.1 % des Landes (fast alles Eis), Schneekappen-Bit allein nur 1 % |
| Probe alle 6 Felder, Kreis mit Radius 6, Schwelle 50 % | normal 69 %, Sand 12 %, Schnee 19 % |
| davon Schnee ohne Antarktis | Grönland 4051, Kanada Nord 644, Himalaya/Tibet 350, Anden 42, Alpen 4, Skandinavien 5, Sibirien 3 |
| Sand | Sahara 5191 (191 normal), Arabien 1523, Australien 1237, Anden 487, Tibet 39 |
| Grauzone (30 bis 70 % im Kreis) | Wüste 2 % der Proben, Schnee 1.5 % |

Was das heisst:
- Die Verteilung ist fast schwarz-weiss: Ein Ort ist entweder ganz Wüste oder gar nicht, ganz Schnee oder gar nicht. Die Schwelle 50 % im Kreis trifft deshalb fast immer das, was man sieht. Ein einzelnes «Korn Sand» oder ein einzelner Gipfel ändert nichts: In einem Kreis mit Radius 6 liegen etwa 113 Felder, für eine Sandstadt braucht es also mindestens etwa 57 Wüstenfelder.
- Die Alpen geben schon fast keine Schneestadt (4 von 302 Proben). Diese 4 sind wohl Gletscher (Bedeckung Eis). Dafür eine zweite Regel (unten, «Mindestfläche»).
- Sibirien, Skandinavien und Nordkanada sind in der Pixel-Version grün (Tundra, Taiga), nicht weiss. Dort gibt es nach dieser Regel keine Schneestadt. Das ist richtig, weil die Stadt zum Boden passen muss, den man sieht. Wer dort Holzhäuser möchte: siehe «Später».

## Regel für den Typ
1. Kreis mit Radius 6 Feldern um die Stadt, nur Land zählt.
2. Mindestens 50 % Wüste → Sandstadt. Sonst mindestens 50 % Schnee wie gemalt → Schneestadt. Sonst normal. Tundra, Sumpf, Wald, Gras, Acker zählen als normal.
3. Mindestfläche gegen einzelne Gipfel und Gletscher: Schneestadt nur, wenn auch im Kreis mit Radius 12 mindestens 40 % Schnee liegt. Gleiches für Sand (Oasenrand, Flusstäler in der Wüste bleiben so normal, wenn das Tal breit ist).
4. Grauzone 40 bis 60 %: Hat eine Stadt im Umkreis von 15 Feldern schon einen Typ, gilt deren Typ. So entsteht am Wüstenrand kein Flickenteppich (eine Sandstadt neben einer normalen im Abstand von 5 Feldern). Die Reihenfolge ist die der Einheiten-Nummer, also auf allen Geräten gleich.
5. «Schnee wie gemalt» in eine eigene Funktion pro Feld ziehen (`G.PixMap.snowTile(src, x, y)`), die dieselben Zahlen wie `render` nimmt (`snowT`, `snowRelief`, `massOf`, Eis, Kappen-Bit), ohne das feine Rauschen. Test: Für jede Probe stimmt `snowTile` mit dem gerenderten Bild (`S` in `render`) in mindestens 90 % der Kunstpixel des Felds überein.

Wo gerechnet wird: auf der Seite, nicht in der Simulation. Der Typ hängt nur von der Karte und vom Ort ab, ist also auf allen Geräten gleich, ohne dass die Simulation ein neues Feld bekommt (`det.js`, `posture.js`, `worker.js` bleiben unberührt, die anderen Versionen auch). Einmal pro Stadt rechnen und nach Einheiten-Nummer merken (etwa 450 Felder lesen, einmal). Wird die Stadt erobert, bleibt der Typ (er gehört zum Ort).

## Die drei Bilder
Alle wachsen mit der Stufe wie heute (`G.PixArt.city(st)`), dieselben Stilregeln (`doku/stil.md`: eine Pixelgrösse, Licht von links oben, Palette, Schatten nach Höhe). Die Spielerfarbe bleibt wie heute an Dächern und Fahnen.

| Typ | Häuser | Boden der Platte | Rand | Extra |
| --- | --- | --- | --- | --- |
| normal | wie heute `cityModern` | Erde, Gras, Plätze wie heute `planGround` | weich in Gras, ein paar Baumstümpfe und Büsche | – |
| Sand | Lehmhäuser, flache Dächer mit Brüstung, Innenhöfe, Sonnensegel | heller Sand, Wege dunkler gestampft | Dünen-Wellen nach aussen, einzelne Steine | 2 bis 5 Palmen je nach Stufe, ein Brunnen ab Stufe 2 |
| Schnee | Holzhäuser, steile Dächer, Schnee auf den Dächern, dunkle Holzwände | festgetretener Schnee mit grauen Spuren | Schneewehen, einzelne Nadelbäume am Rand | Rauch aus 1 bis 3 Kaminen (2 bis 4 Bilder, langsam, `frame`) |

Bodenplatte:
- Unregelmässiger, weicher Rand: Umriss aus `G.PixMap.noise` mit festem Startwert pro Stadt (Einheiten-Nummer), Übergang über 2 bis 3 Kunstpixel mit Rastermuster in Palettenfarben, kein Weichzeichnen (Pixel-Stil).
- Deckt den Wald darunter zu und sieht wie eine Lichtung aus. Damit der Rand zum Wald nicht hart aussieht: Baumstümpfe auf dem Rand, und einzelne Kronen im Bild der Platte, die über den Rand ragen (wie Kronen in der Kachel, gleiche Farben `crownTone`).
- Nicht über Wasser: Beim ersten Zeichnen eine Maske aus der Karte (Wasser und Fluss mit 1 Feld Abstand) und die Platte dort ausschneiden. Die Stadt steht schon heute weg vom Fluss (`placeOf`, `townShifts`). Prüfen, dass der gezeichnete Fluss (`riverPx`) nicht unter der Platte verschwindet.
- Grösse je Stufe wie heute der Stadtboden (`groundR`), auf allen drei Zoomstufen dieselbe Form, nur verkleinert.
- Verbote wie bisher: keine Strassen in der Stadt, keine Glaskuppeln, leuchtenden Fenster, Emojis, Rauten, gepunkteten Ränder; mittelalterliche Variante nicht anfassen.

## Risiko, zuerst klären: der Bahnhof
Der Bahnhof ist heute Teil des Stadtplans in der Kachel (`stationPlan` in `src/06h_pixmap.js`, `stationOf`, `topPix`, `G.ZUG` in `src/06_view.js`). Die Gleise und Züge richten sich nach diesem Plan. Vorschlag:
- Die Häuser, der Stadtboden und die Lichtung kommen aus der Kachel.
- Der Bahnhof bleibt, wie er ist. Seine Kachel ändert sich nur, wenn eine Bahnlinie dazukommt (selten, das ruckelt heute auch nicht stark).
- Prüfen, ob der Plan der Stadt ohne Häuser dieselben Gleisenden liefert (`endsOf`, `G.pixPlanOf`). Falls nicht: die Geometrie des Plans weiter rechnen, nur nicht mehr malen.

Gleich behandeln: Häuschen und Höfe um die Stadt (`townHouses`, beim modernen Stil seit Runde 10 leer), Felder (`fieldAt`) und Gärten (`o.structs`). Was von der Stadtstufe abhängt, muss aus der Kachel oder in die Platte, sonst bleibt das Neubauen.

## Wie es andere Spiele machen (aus dem Gedächtnis; in der Runde nachprüfen und mit Link in `doku/recherche-runde15.md`)
| Spiel | Wie dort gelöst | Was wir übernehmen |
| --- | --- | --- |
| Heroes of Might and Magic III | Jede Stadt auf der Abenteuerkarte ist ein fertiges Bild mit eigenem Boden. Es gibt eine Schneestadt (Turm) und Städte, die zum Gelände passen. Das Gelände darunter wird nicht verändert. | Fertiges Bild mit Boden, Typ passend zum Gelände. |
| Anno 1800 | Jede Region hat eigene Gebäude: Arktis mit Holzhäusern, Schnee und Rauch, Afrika (Enbesa) mit Lehmbauten. Der Typ hängt an der Region, nicht am einzelnen Feld. | Typ aus einem grossen Gebiet, nicht aus einem Feld; Rauch bei Schnee. |
| Songs of Conquest | Gebäude stehen auf einer eigenen Bodenplatte mit weichem Rand, ein paar Steine und Büsche darauf verdecken die Kante. | Platte mit unregelmässigem Rand, Stümpfe und Kronen über der Kante. |
| Age of Empires II | Gebäude bringen ihren Boden als Abziehbild mit, die Karte bleibt gleich; Bäume unter einem Gebäude werden beim Bauen entfernt. | Boden als Bild, Wald einfach zudecken statt herausrechnen. |
| Civilization VI | Stadtbilder nach Kultur und Zeit, Bezirke auf eigener Platte; das Gelände unter der Platte bleibt. | Platte wächst mit der Stufe. |

## Ablauf (Blöcke, je ein Prüfer-Agent mit Bildern und Zahlen)
Block 1, Messen vorher
1. Zeit pro Bild beim Platzieren und Ausbauen einer Stadt, CPU 1× und 4×, Anzahl Bilder über 33 ms und längstes Bild, Zoom nah und mittel, frühes und spätes Spiel. Dazu wie viele Kacheln neu gebaut werden. Neues Messskript (`test/stadtruck.js`, Grundlage `test/speicher.js`, `?messen=1`). Ergebnis in `doku/leistung.md`, Abschnitt «Runde 15».

Block 2, Typ aus der Karte
2. `snowTile` und die Regel oben, `test/stadttyp.js`: ganze Erde (wie viele Städte welchen Typ, mit den Nationen und mit Proben wie oben), feste Fälle (Sahara Sand, Grönland Schnee, Alpen 0 Schnee, Himalaya höchstens die Hochebene mit Eis, Wüstenrand ohne Flickenteppich, Sibirien normal).

Block 3, Stadt aus der Kachel, drei Bilder
3. Stadt nicht mehr in die Kacheln malen (Bahnhof siehe Risiko). Fabrik, Hafen und Militär bleiben.
4. Drei Bilder mit Platte, wachsend mit der Stufe. Musterbild aller Stufen und Typen nebeneinander (wie Runde 13, `tools/stil_muster.js`).
5. Bilder nah und mittel: Sahara, Grönland, Alpen, Himalaya, Stadt im Wald, Wüstenrand, Küste, Fluss (`test/pixshot.js`, `DPR=2`).

Block 4, Messen nachher und Abschluss
6. Messung wie Block 1, Tabelle vorher/nachher in `doku/leistung.md`. Ziel: beim Platzieren und Ausbauen keine neu gebaute Kachel mehr (ausser Bahnhof) und kein Bild über 33 ms mehr als im Ruhezustand.
7. Szene in `src/03e_neu.js` (nächste freie Nummer prüfen, zuletzt 178), `doku/aenderungen.md`, `doku/stil.md` (Stadt-Typen), `doku/uebergabe.md` mit Startnachricht. Alle Tests grün, `test/pixgleich.js` «alles gleich».

## Später, nicht in dieser Runde
- Nordstadt für Tundra und Taiga (Holzhäuser ohne Schnee), Tropenstadt für Regenwald (`FEAT.JUNGLE`): derselbe Weg, ein weiteres Bild, Regel über `cover`/`feat`.
- Stadt wechselt nicht mit dem Besitzer. Falls gewünscht: Stil des Besitzers (Kultur) als zweite Achse, wie Civilization.
- Fabrik und Hafen ebenfalls als fertige Bilder, falls ihr Einbauen auch ruckelt (in Block 1 mitmessen).

## Startnachricht (zum Kopieren)
```
Lies CLAUDE.md, doku/uebergabe.md und doku/plan-stadt-typen.md. Nur Pixel-Version. Neue Runde 15 «Stadt-Typen», bau den Plan Block für Block.

Ziel: Das Einbauen der Stadt in die Landschaft (Lichtung, flach machen, eigener Boden in den Kacheln, src/06h_pixmap.js) verursacht Ruckeln beim Platzieren und Ausbauen, weil Kacheln neu gebaut werden. Das soll weg.

1. Zuerst messen: Zeit pro Bild beim Platzieren und beim Ausbauen einer Stadt (Bilder über 33 ms, CPU 1× und 4×, Anzahl neu gebauter Kacheln). Ergebnis in doku/leistung.md.
2. Städte nicht mehr in die Kacheln malen. Fabrik, Hafen und Militär bleiben wie sie sind. Den Bahnhof zuerst klären (Plan, Abschnitt «Risiko»).
3. Drei Stadt-Bilder mit eigener Bodenplatte, wachsend mit der Stufe wie heute: normal, Sandstadt (Lehmhäuser, flache Dächer, Palmen), Schneestadt (Holzhäuser, steile Dächer mit Schnee, Rauch). Bodenplatte mit unregelmässigem, weichem Rand passend zum Typ (Erde/Gras, Dünen, Schnee), deckt den Wald darunter zu und sieht wie eine Lichtung aus, ein paar Baumstümpfe und Kronen am Rand. Nicht über Wasser oder Fluss. Bisherige Verbote gelten.
4. Typ aus der Karte, auf der Seite gerechnet (nicht in der Simulation), gleich auf allen Geräten: Kreis mit Radius 6 Feldern, mindestens 50 % Wüste = Sandstadt, mindestens 50 % Schnee oder Eis = Schneestadt, sonst normal; zusätzlich mindestens 40 % im Radius 12; Grauzone 40–60 % übernimmt den Typ der nächsten Stadt im Umkreis 15. Tundra und Sumpf = normal. Schnee so zählen, wie die Pixel-Version ihn wirklich malt (eigene Funktion snowTile mit denselben Zahlen wie render), nicht nur das Schneekappen-Bit. Einzelne Berggipfel und Gletscher (Alpen) dürfen keine Schneestadt geben.
5. Test über die ganze Erde (test/stadttyp.js: wie viele Städte welchen Typ, feste Fälle) und Bilder nah und mittel: Sahara, Grönland, Alpen, Himalaya, Stadt im Wald, Wüstenrand, Küste, Fluss. Musterbild aller Typen und Stufen.
6. Nochmals messen wie in Schritt 1, vorher und nachher in doku/leistung.md.
7. Szene in src/03e_neu.js (nächste freie Nummer prüfen), doku/aenderungen.md, doku/stil.md, doku/uebergabe.md mit Startnachricht, dann auf main.
Vorher wie immer nachschauen, wie 2–3 Spiele es lösen (doku/recherche-runde15.md). Prüfer-Agent für die Bilder und die Messung pro Block, bevor es auf main geht.
```
