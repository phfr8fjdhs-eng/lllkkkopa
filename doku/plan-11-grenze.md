# Plan 11: Grenzen, die schön aussehen (nur Pixel-Version, nur Anzeige)

Auftrag von Blackout, 27. und 29.12.2026: «Die Grenzen gefallen mir momentan irgendwie nicht so … Manchmal buggt es.» **Nichts davon ist gebaut.**

## Was gilt
- Lenno, 24. und 27.12.: Die Grenze läuft kantig den Feldern entlang, in Stufen von einem Feld, wie in OpenFront. Nicht rund, keine Klumpen, keine leeren Vierecke (`stil.md`, «Front und Angriffe»).
- Blackout: kein Fliessen wie eine Flüssigkeit, kein Ruckeln, keine sichtbaren Vierecke.
- Die Simulation wird nicht angefasst, `det.js` bleibt gleich.

## Befund
Drei Prüfer haben am 27.12. alles durchgesehen. **Danach wurde die Front umgebaut** (Szenen 327, 328 und 339). Darum zuerst jeden Punkt auf dem heutigen `main` nachstellen und abhaken, was schon weg ist.

| Nr. | Was man sieht | Stand 29.12. |
| --- | --- | --- |
| 1 | Nach dem Zoomen kommt zuerst ein grobes Ersatzbild, nach 2 bis 3,5 s die feine Karte (ohne Grafikkarte gemessen) | nachprüfen |
| 2 | Jede Grenze sieht anders aus: eigene dünn und hell, im Nebel dick und grau, zwischen fremden Ländern oft gar keine Linie | nachprüfen |
| 3 | Treppen von 4 × 4 Feldern | in Szene 327 weg, die Linie läuft in kleinen Stufen |
| 4 | Weit weg zeichnet ein anderes System, die Grenze springt beim Zoomen | nachprüfen |
| 5 | Wird das Spiel einmal länger langsam, bleibt die ganze Partie der alte Weg an (`LIVE.bad`, `lazy` in `liveFrame`, `src/06j_pixworld.js`) | steht noch so im Code |
| 6 | Manchmal ist ein Rechteck heller oder grob, die Linien brechen dort ab | nachprüfen |
| 7 | Die Grenze rückt etwa dreimal pro Sekunde in Schüben vor | nachprüfen |
| 8 | Seen im eigenen Land haben einen hellen Rand | nachprüfen |

## Schritte
1. **Nachstellen.** Szene 327 und eine Partie auf der Erde (Minute 3, 10 und 25), Zoom 3, 8 und 16, am Computer und im Handy-Format, mit und ohne Nebel. Bilder nebeneinander, dazu die Tabelle oben mit «weg» oder «noch da».
2. **Eine Linie für alle.** Gleiche Dicke in Bildpunkten auf jeder Zoomstufe. Eigene Grenze: helle Kante in der eigenen Farbe und dunkle Linie. Fremd gegen fremd: dunkle Linie, immer sichtbar. Im Nebel dieselbe Linie, nur blasser. Drei Vorschläge als Bild, Blackout wählt.
3. **Zurückschalten nach einem Ruckler.** Läuft es 10 s lang wieder flüssig, kommt der schnelle Weg zurück, höchstens dreimal pro Partie.
4. **Kein Umspringen beim Zoomen.** Das alte Bild bleibt stehen, bis das neue fertig ist. Weite und nahe Karte benutzen dieselbe Linie (`06b_gl.js`, `06j_pixworld.js`, `Front.GLSL`).
5. **Rechtecke, Schübe, Seen,** soweit in Schritt 1 noch da.

Überlagerung und Shader folgen denselben Regeln (`G.PixMap.overlay` und `FS_OVER`): immer beide ändern.

## Fertig, wenn
- Vorher-nachher-Bilder von jedem Punkt.
- `test/front.js`, `test/frontstand.js`, `test/ausbreitung.js`, `test/nebel.js`, `test/kachelnaht.js`, `test/flackern.js` und `test/zoom_schnell.js` laufen, und kein Bild dauert länger als vorher.
- Auf einem PC mit Grafikkarte angeschaut. In der Cloud gibt es keine, das muss im Bericht stehen.
