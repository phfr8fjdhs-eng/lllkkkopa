# Runde 12: Bilder

Alle Bilder mit DPR 2 und `&schaerfe=2` (sonst senkt die Seite auf der langsamen Software-Grafik die Schärfe und streckt das Bild unscharf). Vergrössert nur ohne Glätten. Ordner: `docs/assets/runde12/`. Das Spiel ist das von `test/pixshot.js erde` mit `PHASE=spaet` (Erde, Alpen, fester Startwert).

## Stadt, Runde 11 und Runde 12 (`stadt_r11_r12.png`)
Links Runde 11, rechts Runde 12, oben zz 16, unten zz 8. Neu:
- Jeder Turm hat ein eigenes Dach: helle Brüstung, Aufbauten, Dachgarten oder Wassertank.
- Der höchste Turm hat eine abgesetzte Krone mit Helipad (dunkle Scheibe, heller Ring).
- Die Büros haben vier Formen und mehr Dachfarben.
- Die Türme werfen einen geschlossenen Schatten nach rechts unten.
- Unten links steht die Flugabwehr auf einem weichen Fleck statt auf der grauen Platte, ebenso die Fabrik.

## Stadtstufen (`stufen_r11_r12.png`)
Eine Stadt pro Bildstufe (Level 1, 3, 5, 7, 9, 30), oben Runde 11, unten Runde 12:
- Ab Stufe 1 steht ein Turm mit Helipad in der Mitte, rote Häuser liegen am Rand.
- Stufe 0 links liegt hier auf einem Fluss. Ihr Turm fällt weg, wie alles, was auf einem Fluss stünde (`skip`, Runde 5). Auf freiem Land hat auch Stufe 0 einen Turm, zwei rote Häuser und einen flachen Block (Szene 172, unten links).

## Musterbild nach 45 Minuten (`stadt_vergleich3.png`)
Runde 3 (schräg, Vorbild, zweifach ohne Glätten), Runde 11 und der erste Stand von Block 4.

## Gleis unter 45° (`gleis45.png`)
Szene 172, nah, dreifach ohne Glätten:
- Links die Ecke vom geraden zum schrägen Gleis vor dem Bahnhof.
- Rechts ein Zug auf der Schräge neben der Strasse.

Bett und Schienen sind gleich breit wie gerade, ohne Schachbrett und ohne Versatz.

## Zoomen (Block 2)
Die Bilder liegen in `doku/pruefer/bilder-r12b2/`:
- Spielzoom → weit sofort, Block 1 und Block 2;
- weit → mittel;
- das Messfeld `?messen=1`.

Neu aufnehmen mit `node test/zoomfarbe.js <ordner>`.

## Nicht als Bild
Speicher und Zeiten: `doku/leistung.md`, Abschnitte «Runde 12».
