# Runde 13, Block 2 (Städte): Prüfung 2

Geprüft: Commit `304d698` (eigener Worktree, `build/pixel.html` wie gebaut). Erneut geprüft: nur Punkt 5 (wörtlich: «5. Türme klar lesbar, mit Schatten, zählbar»). Vergleich: Prüfung 1 (`doku/pruefer/runde13-block2-pruefung1.md`, Commit `5f73487`).

Bilder (`docs/assets/runde13/pruefung/`, alle ohne Glätten vergrössert):
- `p2b_stufe5_vorher_nachher.png`: Startstadt (Stufe 5, Variante 7) aus `PHASE=spaet … erde 32`, Ausschnitt 1010–1520 × 410–1030, 2×; links das Bild von Prüfung 1, rechts jetzt.
- `p2b_stufen.png`: je eine Stadt der Stufen 0 bis 5 aus `STUFEN=1 PHASE=spaet … erde 16` (zwei Aufnahmen, Kamera 24 Felder links und rechts der Mitte, damit alle sechs Städte ganz drauf sind), 2×.
- `p2b_szene173.png`: Szene 173 bei zz 16, die drei Städte (Mitte Stufe 5 Var. 7, oben links Stufe 4 Var. 5, unten Stufe 4 Var. 4), 2×.
- `p2b_varianten.png`: Stadtbilder direkt aus `G.PixArt.city` (6×): Stufe 5 Var. 2, Stufe 4 Var. 6, Stufe 5 Var. 7, Stufe 5 Var. 3. Var. 2 und Stufe 4 Var. 6 sind die Fälle mit dem kleinsten Abstand zweier Türme in derselben Spalte.

## Zählung: Bild gegen Plan

Türme im Plan (`G.PixMap.plan(1, st + 8*v)`, Einträge `glass`), je Variante 0 bis 7:

| Stufe | Türme je Variante | Mittel | Gebäude (Mittel) |
| --- | --- | --- | --- |
| 0 | 1 1 1 1 1 1 1 1 | 1 | 3.1 |
| 1 | 1 1 1 1 1 1 1 1 | 1 | 3.9 |
| 2 | 2 1 1 1 1 1 1 1 | 1.13 | 2.6 |
| 3 | 2 2 2 2 3 1 2 2 | 2 | 6.4 |
| 4 | 4 3 4 3 2 3 4 3 | 3.25 | 10.9 |
| 5 | 5 4 5 5 3 5 5 5 | 4.63 | 16.6 |

Gezeigte Städte (Stufe und Variante im Browser über `G.PixWorld.stCode` abgefragt) und im Bild gezählt:

| Bild | Stadt | Plan | im Bild gezählt |
| --- | --- | --- | --- |
| Startstadt, zz 32 | Stufe 5, Var. 7 | 5 | 5 (oben links, Mitte mit Landeplatz, rechts daneben, ganz rechts, unten) |
| Stufenreihe | Stufe 0 / 1 / 2, Var. 7 | 1 / 1 / 1 | 1 / 1 / 1 |
| Stufenreihe | Stufe 3, Var. 0 | 2 | 2 |
| Stufenreihe | Stufe 4, Var. 3 | 3 | 3 |
| Stufenreihe | Stufe 5, Var. 7 | 5 | 5 |
| Szene 173 | Stufe 5 Var. 7 / Stufe 4 Var. 5 / Stufe 4 Var. 4 | 5 / 3 / 2 | 5 / 3 / 2 |

Überall stimmt die Zahl. In Prüfung 1 kam ich bei der Startstadt auf 4 bis 6, jetzt ohne Zögern auf 5.

## 5. Türme klar lesbar, mit Schatten, zählbar: ja
Bild: `p2b_stufe5_vorher_nachher.png` (rechts), `p2b_stufen.png` (Stufe 4 und 5), `p2b_szene173.png`.
- Die dunkle Säule aus Prüfung 1 (Mitte, drei Türme übereinander) gibt es nicht mehr. In der Startstadt steht unter dem Turm mit Landeplatz ein heller Block mit rotem Dach, der nächste Turm (unten) beginnt erst rund 10 Kunstpixel tiefer. Jeder Turm ist eine eigene Front mit eigenem hellem Dach.
- Glas gemessen (Stufe 5, zz 16): Front `#7692ac` (Helligkeit 142), helle Kante `#b1bdd0` (188), Umriss und Fugen `#16273b` (37), Stockwerkbänder `#33465b` (67). Das Glas ist also klar heller als Umriss und Fugen, die Türme heben sich als blaue Säulen mit heller Kante ab und nicht mehr als dunkle Flecken.
- Schatten: Auf dem Pflaster liegt neben den Türmen ein eigener Schattenton `#3d4552` (68), deutlich heller als der Umriss (37), z. B. rechts neben dem rechten Turm der Startstadt und unter dem Sockel oben links. Auf der Wiese fällt der lange Schatten der Stadt nach rechts unten (`p2b_szene173.png` Mitte, `p2b_varianten.png`). Der Schatten ist damit von den Fugen zu unterscheiden.
- Nebeneinander stehende Türme (Mitte und rechts daneben in der Startstadt) trennt eine dunkle Fuge; sie bleiben trotzdem zwei, weil Dach, Glaston und helle Kante je Turm eigen sind.

Hinweis (kein Fehler in den geprüften Bildern): Die Regel `stacked` lässt genau 24 Kunstpixel Abstand der Mitten noch zu. In Stufe 5 Var. 2 und Stufe 4 Var. 6 stehen deshalb doch zwei Türme in derselben Spalte, mit nur etwa 7 bis 9 Kunstpixeln hellem Sockel dazwischen (`p2b_varianten.png`, Var. 2 linke Spalte, Stufe 4 Var. 6 Mitte). Weil jeder ein eigenes helles Dach hat und das Glas hell ist, lesen sie sich noch als zwei Türme. Soll das ganz weg, braucht es `<= 24` oder einen Abstand von etwa 28.

## Punkte 4, 6, 7, 8: nicht schlechter
- 4: Gebäudezahl, Grundfläche und Kleinteile pro Stufe sind gleich wie in Prüfung 1 (Tabelle oben); nur die Türme sind etwas weniger (Stufe 5: 4.6 statt 5), aus den Losen werden helle Blöcke, die Stadt wirkt eher ruhiger.
- 6: Dächer unverändert flach und hell, ohne Geräte; der Garten oben in der Startstadt ist noch da (`p2b_stufe5_vorher_nachher.png`).
- 7: Der dunkle Rand um die ganze Stadtmasse ist in allen Bildern durchgehend (`p2b_stufen.png`).
- 8: Jede Stufe hat mindestens einen Turm (Plan und Bild); Stufe 0 am Fluss hat ihren Turm auf trockenem Boden neben dem Fluss (`p2b_stufen.png`, Stufe 0).

## Verbote
Keine Glaskuppeln (das Zeichen auf dem höchsten Turm ist ein Kreis mit Kreuz, das graue gerundete Dach oben in der Startstadt ist ein Haus), keine leuchtenden Fenster (Stockwerkbänder dunkelblau, kein Gelb), keine Emojis, keine Rauten, keine gepunkteten Ränder in den Städten. Die Krone vor «Spieler» in Szene 173 stammt wie in Prüfung 1 vermerkt aus Runde 12 und gehört nicht zu Block 2.

## Ergebnis
Punkt 5: ja. Mit Prüfung 1 sind damit alle Punkte von Block 2 (4, 5, 6, 7, 8) ja.
