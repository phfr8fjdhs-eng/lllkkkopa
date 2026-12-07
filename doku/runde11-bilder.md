# Runde 11: Bilder, Runde 10 und Runde 11 im Vergleich

Alle Bilder liegen in `docs/assets/runde11/`, als PNG mit Palette (`tools/png_palette.py`). Für jedes Bild gibt es zwei Fassungen:
- `runde10/…` mit dem Stand am Ende von Runde 10 (dieselben Bilder wie in `docs/assets/runde10/runde10/`);
- `runde11/…` mit dem Stand am Ende von Runde 11.

Beide zeigen dasselbe Spiel mit festem Startwert, aufgenommen mit 1280 × 760 Pixeln. Die Berge sind 640 × 400 Pixel gross.

Zoomstufen (in Feldern von OpenFront): weit 1.5, mittel 3, nah 8, Spielzoom 16.

Erzeugt mit:
- `test/pixshot.js erde`, mit `PHASE=start`, mit `PHASE=spaet` und mit `PHASE=spaet STUFEN=1`;
- einem Hilfsskript für die Berge (Alpen bei 50.6° in der Kartenprojektion);
- einem Hilfsskript für den Zug: Szene 170 aus «Änderungen», die Kamera im Spielzoom auf einem fahrenden Zug.

Die Zeit im Spiel kann zwischen den Fassungen um einige Sekunden abweichen, weil die Kacheln verschieden schnell fertig sind.

## Erde beim Start (`start/erde_weit|mittel|nah|spiel.png`)
- **Weit:**
  - Runde 10: Die Länderfarben sind blass, das Relief scheint stark durch.
  - Runde 11: Jedes Land ist kräftig und deckend in seiner Farbe, mit dunkler Grenze. Darunter liegt nur noch eine vereinfachte Landschaft (Punkt 5).
- **Mittel:**
  - Runde 10: Die Länderfarbe (34 %) macht die ganze Landschaft trüb.
  - Runde 11: nur eine leichte Tönung, eine klare Grenzlinie und ein schmales Band innen. Die Landschaft behält ihre Farben (Punkt 6).
- **Nah und Spielzoom:**
  - Runde 10: Das Gebiet ist flächig gefärbt.
  - Runde 11: Es gibt keine Flächenfarbe mehr, nur die Grenzlinie und einen schmalen Saum (Punkt 7).

## Erde nach 3 Minuten (`spaet/…`)
- **Weit und mittel:** wie beim Start. Die Bahn ist mittel eine feine Linie in der Farbe des Besitzers statt einer dunklen Strasse mit Gleis (Punkt 18).
- **Nah und Spielzoom:**
  - Runde 10: Die Städte sind Quadrate aus gleichen grauen Blöcken auf einer rechteckigen Lichtung.
  - Runde 11 (neuer Block 3, «Stadt als Haufen»):
    - Die Städte sind ein dichter Haufen ohne Strassen, mit eigenem Umriss aus Kern und Anbauten.
    - In der Mitte stehen Glastürme, darum Büros und flache Blöcke mit Dächern in Grau, Terrakotta, Sand und Schiefer, am Rand Häuser mit Gärten und Bäumen (Punkte 9 bis 13).
    - Unter dem Haufen liegt heller Boden mit gezacktem Rand und einem Band helleren Grases, ohne Lichtung (Punkt 14).
    - Bahnhof und Landstrasse enden am Rand des Haufens, wo das Gleis ankommt.
  - Das Gleis hat ein dunkles Bett und helle Schienen. Der Bahnhof ist etwa doppelt so gross, mit Bahnsteig, weisser Kante und Bahnsteigdach (Punkte 15 und 16).
  - Fabrik und Hafen stehen auf hellem Boden mit weichem Rand (Punkt 15; nach der Prüfung offen, siehe `doku/pixel-auftrag.md`).

## Eine Stadt in allen Bildstufen (`stufen/erde_stufen_mittel|nah|spiel.png`)
Sechs Städte stehen in einer Reihe, mit Level 1, 3, 5, 7, 9 und 30.

- **Runde 10:** Raster aus 4 bis über 50 gleichen Blöcken. Jede Stadt ist ein Quadrat.
- **Runde 11:**
  - Die kleinen Städte sind wenige Bauten mit Häusern und Bäumen, ab der mittleren Stufe gibt es Türme in der Mitte und Häuser am Rand; mit jeder Stufe mehr und höhere Türme.
  - Jede Stadt hat einen anderen Umriss. Für jeden Ort gilt eine von acht Fassungen: die mit den wenigsten Bauten im Wasser, über der Grenze und mit Türmen am Hang; eine Nachbarstadt gleicher Stufe mit derselben Fassung zählt dagegen.
  - Jede Stadt bleibt in ihrem Gebiet. Äcker reichen bis nahe an den Stadtboden, ohne Kreis darum.

## Berge (`berge/berg_mittel|nah|spiel.png`, Alpen)
- **Runde 10:** Der Schnee liegt in runden Flecken («Wattebäusche») auf ruhigem Fels.
- **Runde 11:** Der Schnee liegt als Band auf den Graten, mit Zungen talwärts und auf der Schattenseite. Der Fels in drei ruhigen Tönen bleibt (Punkt 19).

## Zug (`zug/zug_spiel.png`, Szene 170, Spielzoom)
- **Runde 10:** Das Gleis ist schmal und grau, kaum vom Gras zu unterscheiden. Die Stadt ist ein Quadrat.
- **Runde 11:** Ein fahrender Zug (Lok und Wagen in der Farbe des Besitzers) auf dem dunklen Gleis. Die Stadt ist ein Haufen mit Häusern am Rand, der Bahnhof steht an ihrem Rand (Punkt 17).

## Stadt im Vergleich (`stadt_vergleich.png`)
Runde 3 (schräg, Vorbild), Runde 10 und der erste Stand des neuen Blocks 3 nebeneinander, Spielzoom und nah. Aufgenommen während der Arbeit (Musterbild nach 45 Minuten).

## Stadt nach der Rückmeldung (`stadt_vergleich2.png`)
Runde 3, Musterbild 1 und der Stand nach der Rückmeldung: Name über der Stadt, Blöcke und höhere Türme, rote Häuser nur am Umriss, Belag unter allem, ein Bahnhof pro Stadt auf hellem Boden, Strasse nur zwischen Städten. Die Schlussbilder unter `runde11/` zeigen diesen Stand.

## Nicht als Bild
- **Punkte 1 bis 4 (Zoomen mit der Grafikkarte, Speicher):** Messung in `doku/leistung.md`, Abschnitte «Runde 11».
- **Punkt 8 (weicher Übergang):** Er ist nur beim Zoomen zu sehen. Siehe die Prüfberichte in `doku/pruefer/runde11-*.md` mit Bildfolgen.
