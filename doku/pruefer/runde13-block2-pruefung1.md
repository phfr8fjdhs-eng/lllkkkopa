# Runde 13, Block 2 (Städte): Prüfung 1

Geprüft: Commit `5f73487` (eigener Worktree, `build/pixel.html` wie gebaut). Vergleich: Runde 12 (`1560d46`), Runde 3 (`1285d53`, `docs/assets/runde3/modern_mittelalter_szene_nah.png`, linke Hälfte), Musterbild `docs/assets/runde13/stadt_vergleich4.png`.

Bilder (`docs/assets/runde13/pruefung/`, alle ohne Glätten vergrössert):
- `p2_stufen.png`: je eine Stadt der Stufen 0 bis 4 aus `STUFEN=1 PHASE=spaet … erde 16`, Stufe 5 = Startstadt aus `PHASE=spaet … erde 16`, 2×.
- `p2_stufe5_nah.png`: Startstadt (Stufe 5) aus `… erde 32`, Ausschnitt 1010–1520 × 410–1030, 2×.
- `p2_vergleich_runde3.png`: links Runde 3 modern, rechts die Startstadt von Runde 13.
- `p2_mittel_zz8.png`: drei Städte um den Start bei zz 8, 2×.
- `p2_szene173.png`: Szene 173, zz 16.

Zählung aus `G.PixMap.plan(1, …)`, Mittel über die 8 Varianten (Runde 12 → Runde 13):

| Stufe | Gebäude | Türme | Häuser mit rotem Dach | Kleinteile (< 40 Kunstpixel²) | mittlere Grundfläche |
| --- | --- | --- | --- | --- | --- |
| 0 | 4.0 → 3.1 | 1 → 1 | 1.9 → 1 | 2.0 → 1 | 45 → 57 |
| 1 | 4.0 → 3.9 | 2 → 1 | 1.4 → 1 | 2.4 → 1 | 43 → 61 |
| 2 | 4.1 → 2.6 | 2 → 1.1 | 1.3 → 1.5 | 2.4 → 1.5 | 40 → 44 |
| 3 | 8.5 → 6.4 | 4 → 3 | 2.6 → 2 | 5.9 → 2 | 40 → 70 |
| 4 | 16.3 → 10.9 | 6 → 4 | 5.0 → 3 | 11.4 → 3 | 38 → 69 |
| 5 | 24.3 → 16.6 | 9 → 5 | 6.8 → 4 | 18.0 → 4 | 37 → 71 |

## 4. Weniger, aber grössere Gebäude: ja
Bild: `p2_stufen.png`, `p2_vergleich_runde3.png`. Gebäude pro Stadt um ein Drittel weniger, mittlere Grundfläche ab Stufe 3 fast doppelt so gross, Kleinteile 18 → 4 (Stufe 5), weniger rote Dächer (6.8 → 4; im Musterbild rote Pixel im Kern 2335 → 1490, Zug eingerechnet). Im Bild deutlich ruhiger als Runde 12.
Hinweis: Stufe 2 hat im Mittel weniger Gebäude als Stufe 1 (2.6 gegen 3.9) und meist nur 1 statt der geplanten 2 Türme.

## 5. Türme klar lesbar und zählbar: nein
Bild: `p2_stufe5_nah.png` (Mitte, x 400–560 und 600–790), `p2_stufen.png` (Stufe 4 und 5). Bei Stufe 0 bis 3 heben sich die dunklen Glastürme gut von den hellen Blöcken ab. Bei Stufe 4 und 5 stehen die Türme in einer Reihe übereinander: Ihre dunklen Fassaden und die gleich dunklen Fugen und Ränder verschmelzen zu einer durchgehenden dunklen Säule. Die Dächer der Türme sind so hell wie die Blöcke, ein eigener Schatten ist von den dunklen Fugen nicht zu unterscheiden. Die 5 Türme der Startstadt lassen sich nicht auf einen Blick zählen (ich komme auf 4 bis 6).

## 6. Ruhige Dächer, grosse Dachgärten, Flachdächer wie Runde 3: ja
Bild: `p2_vergleich_runde3.png`, `p2_stufen.png` (Stufe 4 unten rechts, Stufe 1 oben). Flache, helle Betondächer ohne Klimageräte, Hütten, Masten und rote Lichter. Gärten füllen das Dach des Blocks. Hinweis: In der Startstadt haben nur 3 von etwa 8 Blöcken einen Garten, die zwei grössten Dächer (links, unten) sind kahl mit einzelnen dunklen und hellen Pixeln.

## 7. Dunkler Rand um die ganze Stadtmasse: ja
Bild: `p2_stufe5_nah.png` (links x 20–40, unten y 1180–1200, rechts x 850–960), `p2_mittel_zz8.png`. Eine durchgehende dunkle Linie um den hellen Stadtboden, unterbrochen nur bei Gleis, Strasse und Fluss. Bei zz 8 noch als dünne Linie sichtbar, die Stadt hebt sich vom Wald ab.

## 8. Ab Stufe 0 mindestens ein Turm, am Fluss auf dem nächsten freien Land: ja
Bild: `p2_stufen.png`, Stufe 0 (Stadt am Fluss): der Turm steht links vom Fluss auf trockenem Boden, der Fluss läuft durch den Stadtboden. Jede Stufe zeigt mindestens einen Turm (Zählung oben). Code: `src/06d_pixart.js`, «round 13, point 8» (Turm rückt auf das nächste trockene Los, notfalls auf das eines Hauses).

## Verbote
Keine Glaskuppeln, leuchtenden Fenster, Rauten oder gepunkteten Ränder in den Städten. Das Zeichen auf dem höchsten Turm ist ein Kreis mit Kreuz (Landeplatz), keine Raute. Die Krone vor «Spieler» in Szene 173 gab es schon in Runde 12, sie gehört nicht zu Block 2.

## Ergebnis
4 von 5 Punkten ja. Nein: Punkt 5 (Türme bei Stufe 4 und 5 nicht einzeln zählbar).
