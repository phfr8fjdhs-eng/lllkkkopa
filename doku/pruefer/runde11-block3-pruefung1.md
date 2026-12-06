# Runde 11, Block 3 «Städte in der Landschaft»: Prüfung 1, dazu zweite Prüfung der Punkte 2, 5, 6, 8

Geprüft: Stand `b0b128f` («Runde 11, Block 3: Städte in der Landschaft; Nachbesserung Block 1 und 2»), Seite `docs/pixel.html` aus einem eigenen Worktree. Nichts am Code geändert.

## Vorgehen

- Worktree `scratchpad/pruef3wt` auf `b0b128f`, nach der Prüfung wieder entfernt.
- Bilder (alle unter `/tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/pruef3bilder/`, im Folgenden `B/`):
  - `WAIT=12000 PHASE=spaet NAMES=weit,mittel,nah,spiel node test/pixshot.js erde B 1.5,3,8,16` → `B/erde_*.png`
  - dasselbe mit `STUFEN=1` (eine Stadt je Bildstufe in einer Reihe) → `B/stufen/`
  - eigenes Skript (`?worker=0`, Spiel wie `pixshot` «spaet»): Städte der Stufen 3, 8, 12, 20 und 40 im Binnenland, an einem Fluss und an der Küste, eine Fabrik am Fluss; je Spielzoom (z 18) und nah (z 24, grösster Zoom), 12 s Wartezeit → `B/staedte/`
  - eigenes Skript: dieselbe Partie 4000 Ticks weiter, Häfen, Küsten- und Flussstädte und Fabriken der Bots → `B/bots/`
  - Ausschnitte vergrössert (PIL, «nearest»): Dateien `c_*.png` in den Ordnern.
  - Zoomsprünge (Punkte 2 und 8): CDP-Screencast, jedes gezeichnete Bild mit Zeitstempel nach dem Sprung, `B/zoom/<sprung>_<ms>ms.png`, Übersichten `B/sheet_<sprung>.png` und `B/sheet_c_detail.png`, `B/sheet_d_detail.png`, `B/sheet_h_detail.png`. Vor jedem Sprung 8 bis 12 s Ruhe.
- Headless mit Software-Grafik (SwiftShader): Bauzeiten sind Obergrenzen. Beurteilt habe ich, *was* in der Wartezeit zu sehen ist (Art des Ersatzbilds, Kanten, Länderfarben), nicht wie lange.
- Keine Zeitmessungen gelaufen.

## Ergebnis

| Punkt | Erfüllt |
| --- | --- |
| 9 Umriss unregelmässig, folgt dem Gelände, nie über die Grenze, sechs Stufen | **nein** |
| 10 Hauptachsen leicht schräg, Blöcke verschieden gross | **ja** (Hinweis: Anschluss an die Landstrassen fehlt) |
| 11 Dächer, 3–4 Farben/Formen, Schlagschatten, wenige Bausteine | **nein** |
| 12 Eigener Boden, keine rechteckige Lichtung, Rand franst aus | **nein** |
| 13 Mitte hoch, aussen niedrig | **ja** (knapp) |
| 14 Fabriken und Häfen auf eigenem Boden | **nein** (Fabrik ja, Hafen nein) |
| 2 Kein Klötzchen-Bild nach schnellem Zoomschritt (2. Prüfung) | **nein** |
| 5 Weit: kräftig, deckend, mit Grenze (2. Prüfung) | **ja** |
| 6 Mittel: schwache Tönung, klare Linie, nicht matschig (2. Prüfung) | **ja** |
| 8 Weicher Übergang zwischen den Stufen (2. Prüfung) | **nein** |

## Block 3

### 9. Umriss: nein

Erfüllt:
- Die grossen Städte sind kein Quadrat mehr wie in Runde 10 (Vergleich `docs/assets/runde10/runde10/spaet/erde_spiel.png`). Stufe 40: `B/staedte/c_gross_nah.png`, der Umriss hat fehlende Ecken und Stufen, links und unten stehen Blöcke vor.
- An der Küste endet die Stadt vor dem Strand (`B/staedte/c_kueste_nah.png`, Nordrand bei y ≈ 220).
- Nie über die Grenze: In allen Bildern liegt jede Stadt innerhalb der roten Grenzlinie (`B/staedte/gross_spiel.png`, `B/staedte/kueste_spiel.png`).
- Die Stufen sind verschieden gross (`B/stufen/c_stufen_spiel.png`, von links Stufe 1 bis zur grossen Stadt).

Nicht erfüllt:
- Eine Stadt der Stufe 3 ist noch ein Quadrat: ein rechteckiger Rahmen aus Gassen mit Rasenfeldern, x 470–730, y 345–660 in `B/staedte/c_klein_nah.png` (ganzes Bild `B/staedte/klein_nah.png`, Mitte). Eine andere Stadt derselben Stufe (`B/stufen/c_stufen_spiel.png`, zweite von links) hat nur ein Strassenkreuz. Das Quadrat hängt also an der Fassung, kommt aber vor.
- Der Umriss folgt dem Gelände nur über die Wahl unter vier Fassungen (laut Code: die mit den wenigsten Bauten im Wasser). Hänge und Hauptstrassen spielen keine Rolle. Am Fluss (`B/staedte/c_fluss_nah.png`) läuft der Fluss quer durch die Stadt: zwischen der oberen Blockreihe und der Querachse (y ≈ 470–500), und unter der Längsachse durch (x ≈ 600, y ≈ 500), ohne Brücke. Die Stadt richtet sich nicht nach dem Fluss, sie liegt darüber.

Was fehlt: Keine Fassung darf ein Rechteck aus Gassen sein. Der Umriss soll sich nach Fluss und Hang richten, nicht nur die Fassung mit dem wenigsten Wasser nehmen. Ein Fluss durch die Stadt braucht ein Ufer und eine Querung.

### 10. Strassen: ja

- Schräge Achsen: In `B/stufen/c_stufe4_spiel.png` steigt die Querachse links und rechts der Mitte in Stufen leicht an. Die Längsachse knickt unten nach rechts ab (x 330–400, y 380–640).
- Blöcke verschieden gross: In `B/staedte/c_gross_nah.png` stehen schmale Blöcke (z. B. links x 230–300) neben breiten (x 470–560, x 640–750). Kein gleichmässiges 8 × 8 wie in Runde 10.
- Hinweis (der Auftrag sagt «dürfen»): Die Achsen schliessen nicht an die Landstrassen an. Bei der Stadt der Stufe 40 endet die Landstrasse links an der Reichsgrenze, die Querachse beginnt erst etwa 30 Kunstpixel weiter, dazwischen liegen Wald und Wiese (`B/staedte/c_gross_strasse_links.png`). Rechts ist es gleich (`B/staedte/c_gross_strasse_rechts.png`). Auch die Strassen zu den Bahnhöfen beginnen am Bahnhof neben der Stadt und nicht an einer Achse (`B/staedte/gross_nah.png`, oben rechts bei (840, 250) und unten links bei (440, 480)).

### 11. Dächer: nein

Erfüllt:
- Formen: flache Dächer mit Aufbauten (Büros mit Lüftung, rote Punkte), Häuser mit Satteldach in Rot, Dunkelrot und Ocker (`B/staedte/c_mittel_haeuser.png`), Glastürme mit blauen Fensterbändern (`B/staedte/c_gross_turm.png`).
- Laut Code nur die bisherigen Bauteile aus `cityModern` (`glass`, `office`, `slab`, `low`, `home`), also wenige Bausteine.

Nicht erfüllt:
- **Kein Schlagschatten sichtbar.** Rund um die Türme der Stadt der Stufe 40 hat die Strasse überall denselben Ton `#4f515e`. Ich habe ihn in einem Raster über x 625–700, y 230–380 von `B/staedte/gross_nah.png` gemessen, es gibt keinen dunkleren Ton daneben. In der Vergrösserung `B/staedte/c_gross_turm.png` und `B/staedte/c_gross_platz.png` gibt es nur die dunkelblaue Umrisslinie um jedes Gebäude, gleich breit auf allen Seiten. Grund im Code: In `src/06d_pixart.js` Z. 628 steht `SHC = { 1: -1, ... }`. Auf Asphalt fällt also kein Schatten, und in `cityPlan11` stehen die Türme an Asphaltgassen. Nur bei den Häuschen auf Gartenboden ist unten ein dunkler grüner Streifen zu ahnen (`B/staedte/c_mittel_haeuser.png`). Gerade bei den Hochhäusern zeigt also kein Schatten die Höhe.
- Im Spielzoom lesen sich die Gebäude weiterhin als graue Kästen mit dunklem Rand. Fast alle Dächer der grösseren Städte sind hellgrau bis mittelgrau. Farbe bringen nur die wenigen roten Häuser am Rand (`B/c_spiel_stadt.png`, `B/staedte/kueste_spiel.png`: die ganze Stadt grau).

Was fehlt: Ein Schlagschatten in eine Richtung, der auch auf Asphalt und Platz fällt und bei Türmen länger ist. Dazu deutlich verschiedene Dachfarben bei den grösseren Gebäuden, nicht nur Grautöne.

### 12. Boden: nein

Erfüllt:
- Keine rechteckige Lichtung mehr. Der Wald reicht bis an die Stadt (`B/staedte/gross_nah.png`, links und oben; `B/stufen/c_stufen_spiel.png`, Stadt ganz links mitten im Wald).
- In der grossen Stadt gibt es Asphaltgassen, in der Mitte einen Platz mit Brunnen und ein paar Rasenstreifen (`B/staedte/c_gross_nah.png`, `B/staedte/c_gross_platz.png`). Bei der Flussstadt liegt hellgrauer Belag unter den Blöcken (`B/staedte/c_fluss_nah.png`, x 360–820, y 330–480).

Nicht erfüllt:
- Bei mittleren Städten fehlt der eigene Boden. Die Gebäude stehen direkt auf Wiese oder Acker, und Ackerstreifen laufen bis zwischen die Häuser (`B/stufen/c_stufe4_spiel.png`: ockerfarbene Ackerstreifen x 380–660, y 90–640 unmittelbar an den Gebäuden; `B/staedte/c_kueste_nah.png`: links unten Acker bis an die Gebäude, sonst Wiese).
- Kleine Städte der Bots (Stufe 1) sind ein kurzes Stück Asphalt mit zwei grauen Kästen auf der Wiese (`B/bots/kstadt1_nah.png` und `B/bots/fstadt1_nah.png`, Mitte; `B/bots/c_fabrik_kstadt.png`, rechte zwei Bilder).
- Der Rand franst bei grösseren Städten nicht aus. Bei Stufe 40 steht ein einziges Haus mit Garten ausserhalb (`B/staedte/c_gross_nah.png` oben rechts), bei Stufe 12 an der Küste auch nur eines (`B/staedte/c_kueste_nah.png`, links bei (380, 330)). Sonst endet die Stadt mit einer Reihe grauer Blöcke direkt an Wald oder Wiese. Nur bei den kleinen Stufen stehen Häuser mit Gärten (`B/stufen/c_stufen_spiel.png`, die ersten drei Städte).

Was fehlt: Ein durchgehender Stadtboden (Belag, Plätze, Grün) bei allen Stufen, statt Acker oder Wiese zwischen den Bauten. Bei den grösseren Städten ein Rand aus niedrigen Häusern und Gärten, der ins Grün übergeht.

### 13. Mitte hoch, aussen niedrig: ja (knapp)

- In der Mitte stehen Glastürme. Sie sind länger gezeichnet (hohe Front mit blauen Fensterbändern) als die Blöcke darum: `B/c_spiel_stadt.png` (zwei lange Türme bei x 210–350, y 60–260) und `B/staedte/c_gross_nah.png` (x 470–700, y 100–500). Aussen stehen flachere graue Blöcke.
- Bei kleineren Städten stehen aussen Häuser mit Satteldach (`B/stufen/c_stufen_spiel.png`, `B/staedte/c_mittel_nah.png`).
- Einschränkung: Ohne Schatten (Punkt 11) und weil auch die äusseren Blöcke grau sind, ist der Unterschied im Spielzoom nur an den blauen Fronten zu sehen. Bei der grössten Stadt fehlen niedrige Häuser am Rand fast ganz.

### 14. Fabriken und Häfen auf eigenem Boden: nein

- Fabrik: ja. Sie steht auf einem Kieshof mit Vorplatz aus Beton (`B/staedte/c_flussfabrik_nah.png`, x 400–800, y 380–700; Bots: `B/bots/c_fabrik_kstadt.png`, linke zwei Bilder). Der Hof ist noch eine fast rechteckige Fläche, aber kein Kasten auf der Wiese.
- Hafen: nein. Jeder Hafen, den ich gesehen habe (Stufe 1, Bots), ist eine quadratische graue Betonplatte mit Fugenraster direkt auf der Wiese. Es gibt keinen Asphalt, keinen Parkplatz und kein Grün (`B/bots/c_hafen1_nah.png`: Platte x 210–640, y 160–590; `B/bots/c_hafen2_nah.png`; `B/bots/hafen3_spiel.png` bei (600–680, 340–415)). Die Strasse hinter dem Kai und der Parkplatz aus dem Code sind nicht zu sehen.

Was fehlt: Der Hafen braucht einen Boden wie die Stadt (Kai, Strasse, Lagerplatz, etwas Grün), keine quadratische Betonplatte.

## Zweite Prüfung Block 1 und 2

### 2. Kein Klötzchen-Bild: nein

Besser als in Prüfung 1:
- Weit → Spielzoom an einem bekannten Ort: Bei 65 und 132 ms steht eine weich skalierte gröbere Stufe mit Landschaft da, ohne Klötze, ab 198 ms das nahe Bild (`B/zoom/a_weit_spiel_0065ms.png`, `_0132ms.png`, Übersicht `B/sheet_a_weit_spiel.png`).
- Nah → mittel und mittel → nah: Die Nachbarstufe steht skaliert ein (`B/sheet_f_nah_mittel.png`, 116 ms; `B/sheet_e_mittel_nah.png`).
- Weit → mittel: Bis etwa 550 ms steht die weite Landschaft, doppelt vergrössert. Das ist die Nachbarstufe, ohne Klötze (`B/zoom/d_weit_mittel_0039ms.png`).

Nicht erfüllt:
- **Mittel → weit** (am Startpunkt, an dem die weite Stufe 12 s vorher schon stand): Von 63 bis 413 ms steht die grobe Übersicht da. Man sieht Klötze von etwa 10 px, und bei x ≈ 1085 trennt eine harte senkrechte Kante zwei Stufen (`B/zoom/c_mittel_weit_0129ms.png`, Übersicht `B/sheet_c_mittel_weit.png`, `B/sheet_c_detail.png` oben links). Die mittlere Stufe stand gerade noch da, wird aber nicht verkleinert gezeigt.
- **Spielzoom → weit an einem neuen Ort**: Von 60 bis 577 ms dasselbe grobe Klötzchenbild (`B/sheet_i_spiel_weit_neu.png`, Bilder 60 bis 577 ms).
- **Weit → Spielzoom an neuen Orten**: Bis etwa 300 bis 430 ms steht die weite Stufe zehnfach vergrössert da, mit treppigen Waldrändern in Stufen von etwa 10 px (`B/zoom/h_weit_spiel_neu2_0132ms.png`). Danach kommen die Kacheln einzeln, jeweils mit einer harten senkrechten oder waagrechten Kachelkante, z. B. x ≈ 1008 und y ≈ 530 (`B/zoom/g_weit_spiel_neu_0463ms.png`, `_0613ms.png`).

Was fehlt: Beim Herauszoomen soll die eben gezeigte feinere Stufe verkleinert stehen bleiben, nicht die grobe Übersicht. Kacheln einer neuen Stufe dürfen nicht einzeln mit Kanten erscheinen.

### 5. Weit: ja

Bild: `B/erde_weit.png`.
- Jedes Land ist deckend in seiner Farbe, die Landschaft ist darunter nur noch angedeutet. Die Grenzlinien sind deutlich, z. B. zwischen Frankreich und Deutschland oder rund um Ungarn.
- Die Farben sind jetzt kräftig. HSV-Sättigung, Mittel über 13 × 13 px: Ungarn bei (900, 330) S = 0.51, Litauen (990, 250) 0.58, Grossbritannien (330, 250) 0.51, Slowakei 0.35, Frankreich (470, 440) 0.30 statt 0.18, Italien (700, 520) 0.28 statt 0.15. Die blassesten sind Rumänien (0.24) sowie Belarus und Deutschland (0.28). Man sieht auf einen Blick, wem was gehört.

### 6. Mittel: ja

Bild: `B/erde_mittel.png`, Ausschnitte `B/c_mittel_ost.png` und `B/c_mittel_mitte.png`.
- Die Tönung ist schwach. Die Landschaft behält ihre Farben, und Wald und Wiese in Tschechien und Ungarn sind nicht mehr graubraun wie in Prüfung 1.
- Jedes Land hat eine durchgehende Linie in seiner Farbe, mit einem schmalen Band innen, z. B. um Tschechien und Ungarn in `B/c_mittel_ost.png`. Die Linie ist dünn, aber überall zu verfolgen.

### 8. Weicher Übergang: nein

- **Weit → mittel:** Die Länderfarben verschwinden in einem einzigen Bild. Bei 22 ms ist alles kräftig gefärbt, bei 39 ms gibt es keine Farbe und keine Grenze mehr (`B/sheet_d_detail.png`, oben). Bis etwa 550 ms steht dann eine Landschaft ganz ohne Länder. Erst danach blendet die mittlere Stufe weich ein (589–672 ms).
- **Mittel → weit:** Etwa 400 ms lang steht eine Übersicht ohne Länder. Dann kommen die Farben Kachel für Kachel: Bei 479 ms sind oben gefärbte Kacheln mit einer harten waagrechten Kante neben ungefärbter Landschaft, bei 513 ms ist rechts unten noch ein grünes Rechteck (`B/sheet_c_detail.png`).
- **Spielzoom → weit an einem neuen Ort:** Dasselbe Flickwerk. Bei 760 ms stehen gefärbte und ungefärbte Rechtecke nebeneinander (`B/sheet_i_spiel_weit_neu.png`, Bild «760 ms»).
- **Spielzoom → mittel:** Etwa 1.2 bis 1.9 s lang steht die weite Landschaft ohne jede Grenzlinie (`B/zoom/b_spiel_mittel_0445ms.png`, `B/sheet_b_spiel_mittel.png`).
- In Ordnung: mittel → nah und nah → mittel (`B/sheet_e_mittel_nah.png`, `B/sheet_f_nah_mittel.png`). Auch der violette Schleier aus Prüfung 1 kam nicht mehr vor.

Was fehlt: Die Länderfarbe muss über den Zoom von deckend zu schwach überblenden. Sie darf nicht in einem Bild verschwinden, für einige hundert Millisekunden ganz fehlen und dann kachelweise mit Kanten zurückkommen.

## Aufräumen

Den Worktree `scratchpad/pruef3wt` habe ich nach der Prüfung entfernt. Die Bilder liegen weiter unter `B/`.
