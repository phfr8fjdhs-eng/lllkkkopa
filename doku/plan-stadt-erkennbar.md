# Plan: Städte besser erkennbar, eine Stadt pro Biom (Stand 14.12.2026: nur Teil A gebaut, «Eine Variante statt acht»; Teil B und C von Blackout verworfen, die Stadt bleibt, wie sie ist; siehe `doku/aenderungen.md`)

Nur Pixel-Version, nur das Bild. Wunsch von Blackout (14.12.2026): «mach einen plan wo man die städte besser erkennbar macht und nur eine stadt für jeweilige biom und nicht 3 verschiedene für jede biom aber die lvl grössen der städte lassen».

## Heute (gemessen im Code am 14.12.2026)
- Drei Biome mit eigenem Stadtbild (Runde 15, `typedLot`, `G.PixMap.townSite`): normal, Sand, Schnee. Musterbild: `docs/assets/stadttypen/typen.png`.
- **Pro Stufe 8 Varianten des Stadtplans** (`CITY11V = 8` in `src/06h_pixmap.js`, Auswahl `G.pixCityVar` in `src/06j_pixworld.js`). Die Variante richtet sich nach Ort, Küste, Fluss, Hang und Grenze. Zwei Nachbarstädte derselben Stufe bekommen absichtlich verschiedene Varianten (Runde 11, «Nachbarn verschieden»). Darum sieht jede Stadt anders aus.
- Die normale Stadt mischt drei Hausarten durcheinander: Glastürme, rote Giebelhäuser und beige Blöcke. Von weitem ergibt das einen bunten Haufen ohne klare Form.
- Die Stufen (Grösse der Stadt nach Level, `cstage`, sechs Bilder von Dorf bis Metropole) passen und **bleiben, wie sie sind**.

## Ziel
1. **Pro Biom genau ein Stadtbild pro Stufe.** Jede normale Stadt der Stufe 3 sieht gleich aus, jede Sandstadt der Stufe 3 auch, und so weiter. Man erkennt eine Stadt sofort wieder, wie in Heroes III oder Civilization, wo jede Stadt eines Volks gleich aussieht.
2. **Grössen nach Stufe bleiben:** gleiche sechs Stufen, gleiche Fläche der Platte (`groundR`, `cityR`), gleiche Grenzen zwischen den Stufen.
3. **Von weitem und nah klar als Stadt zu erkennen**, auch neben Fabrik, Hafen und Militär.

## Was sich ändert

### A. Eine Variante statt acht
- `CITY11V` auf 1, `G.pixCityVar` gibt immer 0 zurück. Die Regel «Nachbarn verschieden» fällt weg.
- Problem: Die acht Varianten waren dazu da, Wasser und Fluss auszuweichen. Seit Runde 15 fällt aber jedes Grundstück weg, das die Wassermaske berührt. Das reicht als Schutz. Prüfen mit Bildern an der Küste, in einem Fjord und am Fluss: Es darf kein Haus im Wasser stehen, und die Stadt darf nicht «angefressen» aussehen. Wenn mehr als ein Viertel der Grundstücke wegfällt, wird das ganze Bild ein Stück vom Wasser weg geschoben (`townShifts`). Es wird nicht wieder eine andere Variante genommen.
- Drehen oder Spiegeln gibt es nicht (Licht von links oben muss stimmen, `doku/stil.md`).

### B. Ein fester Aufbau pro Biom, der mit der Stufe wächst
Jede höhere Stufe enthält die kleinere und legt einen Ring darum. So bleibt die Stadt beim Ausbauen dieselbe und wird nur grösser.

| Biom | Mitte (Wahrzeichen, ab Stufe 1) | Ring darum | Rand |
| --- | --- | --- | --- |
| normal | ein Rathaus mit Turm und Fahne in Spielerfarbe, ab Stufe 4 ein Hochhaus daneben, ab Stufe 6 zwei Hochhäuser | nur eine Hausart: helle Häuser mit Dach in Spielerfarbe | Laubbäume, Wiese |
| Sand | Moschee- oder Palastkuppel mit Fahne | Lehmhäuser mit flachem Dach und Brüstung, Dachkante in Spielerfarbe | Palmen, Dünen |
| Schnee | Holzkirche mit spitzem Turm und Fahne | Holzhäuser mit verschneitem Dach, Kamin mit Rauch | Nadelbäume, Schneewehen |

- **Eine Hausart pro Biom.** Bei der normalen Stadt fällt das Gemisch aus Glas, Ziegel und Beton weg. Glastürme gibt es nur noch als Wahrzeichen ab Stufe 4.
- **Spielerfarbe überall gleich:** Dächer (oder Dachkanten) und eine Fahne auf dem Wahrzeichen. So sieht man von weitem, wem die Stadt gehört.

### C. Besser erkennbar
- **Klare Form:** Die Stadt ist ein runder, geschlossener Haufen auf ihrer Platte, die Häuser stehen dicht an der Mitte, das Wahrzeichen ist das höchste Gebäude und steht in der Mitte. Kein loser Rand mit einzelnen Häusern.
- **Kontrast zur Landschaft:** Die Platte bekommt einen dunklen Rand von einem Kunstpixel (wie Gebäude und Schiffe), damit sie sich von Wiese, Sand und Schnee abhebt. Die Schneestadt bekommt dunklere Holzwände, damit sie auf Schnee nicht verschwindet.
- **Mittlerer Zoom:** Auf der mittleren Stufe nur das Wahrzeichen und die Umrisse der Dächer, keine Kleinteile (Autos, Velos, Rauch). Das macht die Stadt ruhiger und lesbarer.
- **Weit:** wie heute das Zeichen der Stadt. Nur prüfen, dass das Zeichen pro Biom zum Bild passt (gleiche Farbe der Platte).
- **Name und Stufe** bleiben, wie sie sind.

## Was gleich bleibt
- Stufen, Grösse der Platte, Wassermaske, Typ aus der Karte (`townSite`, Regel aus `doku/plan-stadt-typen.md`).
- Bahnhof, Gleise und Züge. Der Bahnhof steht am Rand der Platte, die Seite kommt wie heute von `mainSide`.
- Fabrik, Hafen, Militär. Die mittelalterliche Variante wird nicht angefasst.
- Die Simulation (`det.js`, `posture.js`, `worker.js` gleich), andere Versionen gleich.

## Ablauf (Blöcke, je mit Bild prüfen)
1. **Vorher-Bilder:** Musterbild aller Stufen und Biome (`tools/stil_muster.js`), dazu fünf normale Städte gleicher Stufe nebeneinander, um zu zeigen, dass sie heute verschieden sind.
2. **Eine Variante** (Teil A) und Bilder an Küste, Fjord und Fluss.
3. **Fester Aufbau pro Biom** (Teil B), Stufe 1 bis 6 je Biom. Musterbild: 3 Reihen × 6 Stufen, darunter dieselbe Stadt in Spielerfarbe Rot und Blau.
4. **Erkennbar** (Teil C): Bilder nah, mittel, weit, Stadt im Wald, in der Wüste, im Schnee, neben Fabrik und Hafen.
5. **Messen**, ob das Bauen einer Stufe schneller geworden ist (eine Variante statt acht) (`test/stadtruckeln.js`). Es darf nicht langsamer werden.
6. **Abschluss:** Szene in `src/03e_neu.js`, `doku/aenderungen.md`, `doku/stil.md` (Stadt-Typen), Tests (`test/pixel.js`, `test/stadttypen.js`, `test/neu.js`, `node test/schnell.js`).

## Offene Fragen an Blackout
- Sollen Städte von verschiedenen Spielern auch gleich aussehen (nur andere Farbe)? Vorschlag: ja.
- Wahrzeichen wie oben, oder lieber etwas anderes (zum Beispiel Burg oder Schloss)?

## Startnachricht (zum Kopieren)
```
Lies CLAUDE.md und doku/plan-stadt-erkennbar.md. Nur Pixel-Version, nur das Bild. Bau den Plan Block für Block.
Ziel: Pro Biom (normal, Sand, Schnee) genau ein Stadtbild pro Stufe statt 8 Varianten (CITY11V, G.pixCityVar). Die Grössen der Stufen bleiben genau gleich. Eine Hausart pro Biom, ein Wahrzeichen mit Fahne in Spielerfarbe in der Mitte, jede Stufe enthält die kleinere. Städte von nah, mittel und weit besser erkennbar (geschlossene Form, dunkler Rand der Platte, mittel ohne Kleinteile).
Kein Haus im Wasser (Küste, Fjord, Fluss prüfen). Bilder vorher und nachher, Musterbild 3 Biome × 6 Stufen. Szene, Doku, Tests. Nicht auf main ohne mein OK.
```
