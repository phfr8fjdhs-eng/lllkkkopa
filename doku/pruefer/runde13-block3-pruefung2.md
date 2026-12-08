# Runde 13, Block 3, Prüfung 2

Geprüft wurde nur Punkt 11 («Die Strasse neben dem schrägen Gleis so breit wie eine gerade, die Kurve eine saubere Treppe ohne Klumpen, die Mittellinie durchgehend»), und zwar auf Commit 304d698 im eigenen Worktree (`build/pixel.html` von dort).

Die Bilder stammen aus `test/pixshot.js` mit DPR=2, `&schaerfe=2`, HIDE=1 und WAIT=9000:
- Szene 173 bei 5,16 und 25,19 (Zoom 16; die Szene lässt nicht näher zu, Zoom 24 gibt dasselbe Bild),
- Szene 172 bei 20,15 (Zoom 14) und 5,16 (Zoom 16),
- spätes Spiel mit `PHASE=spaet` bei Feld 2814,619 (Zoom 16, `pixshot_at.js`).

Die Ausschnitte sind auf ein Pixel pro Kunstpixel zurückgerechnet: 4 Bildpixel pro Kunstpixel in den Szenen, 5 im späten Spiel, das Raster ist ohne Rest getroffen. Danach wurden die Pixel pro Reihe ausgezählt.

## Ergebnis Punkt 11: **nein**

| Teil | Urteil | Kurz |
| --- | --- | --- |
| Breite | nein (knapp) | jetzt 1 Pixel pro Reihe zu schmal statt 4 zu breit |
| Kurve | nein | statt des grossen Klumpens mit Y bleibt eine kleine Kerbe mit einer Reihe doppelter Mittellinie |
| Mittellinie | ja | überall durchgehend, auch auf dem schrägen Stück im späten Spiel, kein Haken mehr |

## Breite: nein (knapp)

Bild: `p3b_breite_hauptstrasse.png` (Szene 173 vor der Stadt bei 25,19, Gleis und Hauptstrasse schräg und gerade).

Ausgezählt (R = Rand, B = Belag, L = Mittellinie):

| | gerade | schräg pro Reihe | schräg quer (÷ 1.414) | Verhältnis quer |
| --- | --- | --- | --- | --- |
| Gleis (Massstab) | 5 | 7 | 4.95 | 99 % |
| Hauptstrasse (Szene 173 und 172) | 7 (R 1, B 2, L 1, B 2, R 1) | 9 (R 1, B 3, L 1, B 3, R 1) | 6.36 | 91 % |
| Nebenstrasse (Szene 173 und 172 bei 5,16, spätes Spiel bei 2814,619) | 5 (R 1, B 1, L 1, B 1, R 1) | 6 (R 1, B 1, L 1, B 2, R 1) | 4.24 | 85 % |

- Der Mangel aus Prüfung 1 ist behoben: 9 statt 13 Pixel pro Reihe. Die Strasse ist auf der Schräge nicht mehr breiter als gerade.
- Nach dem verlangten Massstab (wie beim Gleis 5 → 7, also ein Verhältnis von etwa 1.4) müsste die Hauptstrasse aber 10 Pixel pro Reihe haben (quer 7.07) und die Nebenstrasse 7 (quer 4.95). Beide haben genau ein Pixel zu wenig. Quer gemessen ist die Hauptstrasse 9 % schmaler als gerade, die Nebenstrasse 15 %.
- Ursache: Nur der Belag wird mit 1/|cos| verbreitert (5 → 7, 3 → 4). Der Rand bleibt 1 Pixel pro Reihe, quer also nur 0.71 statt 1.
- Bei der Nebenstrasse liegt die Mittellinie dazu auf der Schräge nicht in der Mitte: links 1 Belag, rechts 2. Das zeigen Szene 173, Szene 172 und das späte Spiel gleich.
- Neben der geraden Hauptstrasse fällt der Unterschied kaum auf. Bei der Nebenstrasse sieht man ihn, weil die Linie aus der Mitte rückt.
- Vorschlag: den Rand ebenfalls schräg verbreitern, oder die ganze Breite (Belag und Ränder) mit 1/|cos| rechnen. Dann ergibt sich 7 → 10 und 5 → 7. Die Linie gehört in die Mitte (bei 7: 1, 2, 1, 2, 1).

## Kurve: nein

Bilder:
- `p3b_kurve_nebenstrasse_vorher_nachher.png`: links das Bild aus Prüfung 1, rechts jetzt, beide 16 Bildpixel pro Kunstpixel. Gezeigt ist Szene 173, die Kurve der Strasse von 9,5 nach 4,22 bei etwa 5,16. Szene 172 ist an derselben Stelle Pixel für Pixel gleich.
- `p3b_kurve_hauptstrasse_kerbe.png`: Szene 173, Kurve der Hauptstrasse von schräg nach waagrecht vor der Stadt 27,21.

Befund:
- Der grosse Klumpen ist weg. Die Strasse beult nicht mehr aus, und das Y über mehrere Reihen gibt es nicht mehr.
- Was bleibt, liegt im roten Rahmen. In Spalten und Reihen des Ausschnitts:
  - Eine Reihe hat zwei getrennte Stücke Mittellinie (Linie, Belag, Linie). Die senkrechte Linie läuft eine Reihe zu weit nach oben, und die schräge kommt noch eine Reihe herunter, ein kleines Y über eine bis zwei Reihen.
  - Am äusseren Rand steht darüber ein einzelnes Randpixel mit einem Loch aus Gras daneben. In der Reihe darunter liegt ein Belagpixel ausserhalb des Rands.
  - Der äussere Rand springt dort um 2 bis 3 Spalten pro Reihe statt in einer 1-1-Treppe.
- Hauptstrasse vor 27,21: Die Mittellinie läuft als saubere Treppe ins Waagrechte. Am äusseren Rand unten links steht aber ein Randpixel im Belag, und darunter ist eine Kerbe aus Gras (rot gerahmt). Das ist klein, aber keine saubere Treppe.
- Die Kreuzung mit dem Gleis (Szene 172 bei 20,15) ist sauber. Der Übergang von 9 auf 7 Pixel läuft über 8, mit einem Randsprung von 2 an einer Stelle.

## Mittellinie: ja

Bild: `p3b_spaet_mittellinie.png` (spätes Spiel, Strasse neben dem schrägen Gleis östlich der Spielerstadt bei Feld 2814,619).

- Das schräge Stück zwischen dem waagrechten Stück und der Brücke hat jetzt eine durchgehende Mittellinie, eine saubere Diagonale von 9 Pixeln bis an die Brücke. In Prüfung 1 fehlte sie dort ganz.
- Am Ende des waagrechten Stücks (Übergang zur Schräge) geht die Linie mit einer einzelnen Stufe in die Diagonale über. Der Haken (Z) ist weg.
- Über dem Fluss läuft die Linie getönt weiter.
- Auf der Brücke liegt die Brücke über der Strasse, so wie es beschrieben ist.
- Unter der Brücke kommt die Linie als zwei Stufen nach rechts unten heraus und läuft dann gerade weiter. Sie kehrt nirgends um.
- In den Szenen 173 und 172 ist die Linie auf Haupt- und Nebenstrasse überall durchgehend. Die kleine Gabel in der Kurve der Nebenstrasse steht oben unter «Kurve».

## Nebenbedingungen

- Am 45°-Gleis hat sich nichts geändert. Geprüft habe ich das mit Szene 173 bei 25,19 und 5,16, gebaut aus dem Commit davor (562d97f) und aus 304d698. Verglichen wurden die Pixel in den drei Gleisfarben. Unterschiede gibt es nur am fahrenden Zug und an Umrissen der Städte, die sich mit der Spielzeit ändern. Das Gleis selbst ist gleich (7 pro Reihe schräg, 5 gerade). Im Quellcode wurde nur die Strasse geändert (`src/06_view.js`, Mittellinie und Querstreifen).
- Strassen in der Stadt, Emojis, Rauten und gepunktete Ränder kommen in den geprüften Ausschnitten nicht vor.
