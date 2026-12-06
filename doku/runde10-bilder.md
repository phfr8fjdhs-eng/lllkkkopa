# Runde 10: Bilder, Runde 9 und Runde 10 im Vergleich

Alle Bilder liegen in `docs/assets/runde10/`, als PNG mit Palette (`tools/png_palette.py`). Für jedes Bild gibt es zwei Fassungen:
- `runde9/…` mit dem Stand am Ende von Runde 9;
- `runde10/…` mit dem Stand am Ende von Runde 10.

Beide Fassungen zeigen dasselbe Spiel mit festem Startwert, aufgenommen mit 1280 × 760 Pixeln.

Zoomstufen (in Feldern von OpenFront): weit 1.5, mittel 3, nah 8, Spielzoom 16.

Erzeugt mit:
- `test/pixshot.js erde`: `PHASE=start`, `PHASE=spaet`, und `PHASE=spaet STUFEN=1` für die Stadtstufen;
- einem Hilfsskript für Berge und Boot (Alpen bei 50.6° in der Kartenprojektion; ein Truppenboot des Spielers kurz nach dem Auslaufen).

## Erde beim Start (`start/erde_weit|mittel|nah|spiel.png`)
- **Weit und mittel:**
  - Runde 9: nur Landschaft, man sieht nicht, wem welches Land gehört.
  - Runde 10: jedes Land hat seine Gebietsfarbe und Grenze (Punkt 5).
- **Nah und Spielzoom:** Die Landschaft ist fast gleich. Die Berge sind ruhiger (siehe unten).

## Erde nach 3 Minuten (`spaet/…`)
- **Weit und mittel:**
  - Runde 9: Städte, Fabrik und Hafen als gezeichnete Bilder, klein und kaum zu lesen.
  - Runde 10: Symbole in Spielerfarbe und dazu die Länderfarben (Punkte 2 und 5).
- **Nah:**
  - Runde 9: die alte Stadt mit Gassen und Bahnhofsplan.
  - Runde 10: die Städte als Raster aus Blöcken auf einer sauberen Lichtung (Punkte 6, 7, 10).
- **Spielzoom:**
  - Runde 9: Hauptstrasse, Gassen, Wendeplätze, Häuschen, Glashalle, Busse.
  - Runde 10: Blöcke mit Türmen in der Mitte, Hauptachsen als einzige Strassen, keine Kuppeln, keine Fahrzeuge, keine leuchtenden Fenster (Punkte 3, 4, 7, 8). Das Gleis ist schmal und gerade und endet an einem kleinen Bahnhof (Punkte 11 bis 14).

## Eine Stadt in allen Bildstufen (`stufen/erde_stufen_mittel|nah|spiel.png`)
Sechs Städte in einer Reihe, mit Level 1, 3, 5, 7, 9 und 30.

- **Runde 9:** Die Bilder unterscheiden sich kaum. Bei mittel und nah liegt eine lange Kette aus Strassen über allen sechs Städten, beim Spielzoom ein Netz aus Strassen mit Wendeplätzen.
- **Runde 10:**
  - Mittel: Symbole mit der Levelzahl.
  - Nah und Spielzoom: Die Städte wachsen von 4 bis zu über 50 Blöcken. Ab Stufe 3 stehen mehr und höhere Türme in der Mitte (Punkt 9).
  - Jede Stadt bleibt in ihrem Gebiet (Punkt 6).

## Berge (`berge/berg_mittel|nah|spiel.png`, Alpen)
- **Runde 9:** Beim selben Zoom zeigt Runde 9 eine gröbere Kartenstufe. Wo Fels zu sehen ist, ist er körnig, mit vielen Tönen und Steinpixeln, und der Schnee ist voller Flecken.
- **Runde 10:**
  - Grosse ruhige Felsflächen in drei Lichttönen: Schattenseite, Fläche, Sonnenseite.
  - Schnee mit Schattenseite, ohne einzelne Flecken darunter.
  - Höhenlinien alle 1000 m (Punkt 16).

## Angriffsboot (`boot/boot_weit|mittel|nah|spiel.png`, dazu `…_ausschnitt.png` vierfach vergrössert)
- **Runde 9:**
  - Weit bis nah: ein dunkelgraues Bootsbild, das weit weg nur noch ein paar Pixel gross ist.
  - Spielzoom: ein olivgrün-graues Boot, die Spielerfarbe nur als Fahne.
- **Runde 10:**
  - Weit bis nah: ein Zeichen fester Grösse (15 × 9 Pixel), Rumpf in Spielerfarbe, weisses Steuerhaus, dunkler Umriss, heller Rand.
  - Spielzoom: Rumpf und Deck in Spielerfarbe (Punkt 17).
- Handelsschiffe sind unverändert.

## Nicht als Bild
- **Punkt 1 (Zoomen):** Messung in `doku/leistung.md`, Zeilen «vorher» und «Schluss Runde 10».
- **Punkt 18 (Bots und Seen):** Test `node test/seen.js`.
