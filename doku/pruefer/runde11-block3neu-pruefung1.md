# Runde 11, neuer Block 3 «Stadt als Haufen»: Prüfung 1

Geprüft: Stand `b37a136` («Runde 11, neuer Block 3: Stadt als Haufen, heller Boden mit weichem Rand, Bahnhof am Stadtrand»), Seite `docs/pixel.html` (gleich wie `build/pixel.html`). Nichts am Code geändert, nichts committet.

## Vorgehen

- `PHASE=spaet NAMES=nah,spiel node test/pixshot.js erde <ordner> 8,16` (Erde, spätes Spiel), dasselbe mit `STUFEN=1` (Städte der Level 1, 3, 5, 7, 9, 30 in einer Reihe), `node test/pixshot.js szene 171 <ordner>`.
- Eine Kopie von `test/pixshot.js` im Arbeitsordner, die die Kamera auf jede Stadt einzeln setzt (grösster Zoom, 6 s Wartezeit) und die Leisten ausblendet. Damit jede Stufe der Reihe einzeln, die Städte der Partie (Level 40, 15, 7), Fabrik, Hafen und die Städte der Szene 171 (Level 30, Level 9, Ostland).
- Mit derselben Kopie habe ich ausgelesen, welchen Plan die Seite pro Stadt zeichnet (`G.pixPlanOf`, `G.pixStage`, `G.pixCityVar`). Das brauchte ich nur, um zwei auffällige Bilder zu erklären.
- Ausschnitte mit PIL vergrössert (NEAREST), Farben einzelner Pixel gemessen. Vergleichsbild Runde 3: `git show 1285d53:docs/assets/runde3/modern_mittelalter_szene_nah.png`.
- `node test/speicher.js`.
- Bilder: `doku/pruefer/bilder-r11b3neu/` (unten kurz `B/`). Wo nichts anderes steht, sind die Koordinaten Pixel im genannten Bild.

## Ergebnis

| Punkt | Erfüllt |
| --- | --- |
| 9 Keine Strassen, dichter Haufen, Strasse und Gleis nur am Rand | **ja** (mit Mängeln) |
| 10 Natürlicher Umriss, zwei Städte gleicher Stufe verschieden | **nein** |
| 11 Höhe von innen nach aussen, klar sichtbar | **nein** (knapp) |
| 12 Gebäude verschieden, Umriss, Schlagschatten, kein Gitter | **nein** |
| 13 Grün in der Stadt, aussen mehr | **ja** (knapp) |
| 14 Heller Boden mit weichem Rand, keine Lichtung, keine Kreise | **nein** |
| 15 Fabriken und Häfen auf so einem Boden | **nein** (Fabrik ja, Hafen nein) |
| 16 Grenze, sechs Stufen, keine Kuppeln, keine Leuchtfenster, Speicher | **ja** |
| Zusatz: Bahnhof am Stadtrand, wo das Gleis ankommt | **ja** |
| Allgemeine Regeln | **ja** (kleiner Hinweis zu Punktmustern) |

### 9. Keine Strassen in der Stadt: ja (mit Mängeln)

- Bild: `B/stadt40_spiel_gross.png` (Stadt Level 40 im Spielzoom, dreifach vergrössert), `B/szene171_stadt30_gross.png`, `B/stufen_1_3_5_7_9_30.png`.
- In keiner Stadt gibt es eine Strasse oder Gasse. Zwischen den Gebäuden sieht man nur schmale helle Fugen, einen kleinen Platz mit einem Baum in der Mitte (`B/stadt40_spiel_gross.png` bei (470, 390)) und einzelne Bäume. Die Landstrassen und das Gleis enden am Rand: Stadt Level 40 in `B/erde_stadt40_bahnhoefe.png`, Strasse von der Fabrik bei (380–480, 400–420), Strasse nach Osten ab (790, 390).
- Mangel 1: Die Stadt Level 7 der Partie ist kein Haufen. Sie besteht aus 4 Türmen am linken Rand ihres Bodens, die rechte Hälfte ist leerer Belag (`B/stadt7_halb_leer.png`, x 380–560, y 280–700). Ausgelesen: Der Plan dieser Fassung (Stufe 3, Fassung 3) hat nur 4 Gebäude, die Stadt Level 7 der Reihe (andere Fassung) etwa 12.
- Mangel 2: In Szene 171 endet die Landstrasse von Südwesten mit einem runden Ende in der Wiese, etwa 25 Pixel vor Bahnhof und Stadt (`B/szene171_strasse_endet.png`, Strassenende bei (150–230, 280–320)). Sie schliesst nicht an.

### 10. Kein Quadrat, keine Raute, zwei Städte verschieden: nein

- Bild: `B/gleich_stufe30_szene_links_erde_rechts.png` (links Szene 171, Stadt Level 30 bei (20, 13); rechts Erde, Stadt Level 30 der Reihe bei (2815, 572); beide gleich gross gezogen), `B/stufen_1_3_5_7_9_30.png`, `B/stadt15_raster.png`.
- Erfüllt: Kein Quadrat und keine Raute. Die Umrisse sind rundlich mit vorstehenden Teilen. Bei Level 40 und 30 stehen oben, rechts und unten Häuser vor, links eine Baumgruppe.
- Nicht erfüllt: Die beiden Städte Level 30 sind Gebäude für Gebäude gleich: rotes Haus oben, zwei ockerfarbene Häuser rechts, rotbraunes Haus rechts unten, untere Reihe aus vier Kästen, rotes Haus unten, drei Bäume links. Dabei steht die eine auf einer Wiese nahe einem Fluss und die andere zwischen Äckern an der Grenze. Ausgelesen: Beide bekommen dieselbe Fassung (5 von 8), weil die Lage diese zufällig gleich wählt. Hang und Grenze ändern die Fassung nicht, nur Wasser.
- Hinweis: Die Stadt Level 15 wirkt im Kern wie ein Raster. Zwei Reihen gleich breiter Türme stehen genau untereinander (`B/stadt15_raster.png`, x 110–470, y 150–580).

### 11. Höhe von innen nach aussen: nein (knapp)

- Bild: `B/stadt40_nah.png`, `B/stufen_1_3_5_7_9_30.png` (oben Level 1, 3, 5, unten 7, 9, 30), `B/stadt7_halb_leer.png`.
- Erfüllt: Bei Level 30 und 40 stehen in der Mitte Türme mit blauen Fensterbändern und Antennen, am Rand rote und ockerfarbene Häuser mit Satteldach (`B/stadt40_nah.png`: Häuser oben bei y 20–180 und unten bei y 620–870). Die Zahl der Türme steigt mit der Stufe: Level 1 ein flacher Kasten, Level 5 ein Turm, Level 30 etwa acht.
- Nicht erfüllt: Die Höhe ist von oben kaum zu lesen. Türme und flache Blöcke unterscheiden sich nur durch die Länge der Fassade, ein langer Turmschatten fehlt (siehe 12). Einen Ring mittlerer Blöcke gibt es nicht: Die flachen Blöcke stehen bei Level 30 ganz aussen in der unteren Reihe (`B/szene171_stadt30_gross.png`, y 600–730). Gärten sieht man nicht, die Häuser stehen direkt im Gras. Level 9 hat nur zwei Häuser (`B/stufen_1_3_5_7_9_30.png`, Mitte unten), die Stadt Level 7 der Partie gar keine, dort stehen am Rand Türme (`B/stadt7_halb_leer.png`).

### 12. Gebäude verschieden: nein

- Bild: `B/stadt40_nah.png`, `B/stadt40_schatten_maske.png` (Magenta: alle Pixel im Ton `#5b626e`; Gelb: heller Stadtboden), `B/szene171_stadt30_gross.png`, `B/stadt15_raster.png`.
- Erfüllt: Es gibt verschiedene Grössen (Türme, flache Blöcke, kleine Häuser) und vier Dachfarben (Grau in mehreren Tönen, Rot, Ocker, Rotbraun). Die Dachformen sind verschieden: Satteldach, Flachdach mit Aufbauten, Turm mit Antenne. Jedes Gebäude hat einen dunklen Umriss (Häuser dunkelbraun, Blöcke dunkelblau). Die oberen Reihen sind leicht versetzt.
- Nicht erfüllt: Der Schlagschatten ist nicht als Schatten zu erkennen. Auf dem Belag rechts unter den Türmen liegt zwar ein dunkler Ton (Maske: um den Baum in der Mitte, x 140–460, y 390–520, und rechts neben den Turmspalten). Es ist aber derselbe Ton wie die Fassaden (`#5b626e`), darum liest er sich als Teil der Gebäude oder als Asphalt. Auf dem Gras fällt kein Schatten: Rund um das rote Haus oben in `B/szene171_stadt30_gross.png` (570–700, 50–200) ist nur Gras.
- Der Kern besteht aus fast nur grauen Kästen desselben Turmbilds. Bei Level 15 und in der unteren Reihe von Level 30 stehen gleich breite Kästen auf einer Linie (`B/stadt15_raster.png`; `B/szene171_stadt30_gross.png`, y 600–735). In Runde 3 zeigten lange Schatten und grüne Dächer die Türme deutlich verschiedener.

### 13. Grün in der Stadt: ja (knapp)

- Bild: `B/stufen_1_3_5_7_9_30.png`, `B/stadt40_nah.png`, `B/szene171_stadt30_gross.png`.
- Erfüllt: In jeder Stadt ab Level 5 stehen Bäume in Lücken: Bei Level 7 sind es 4 bis 5 zwischen den Gebäuden, bei Level 30 einer auf dem Platz in der Mitte, eine Gruppe aus drei Bäumen am linken Rand und einer unten. Aussen stehen die Häuser im Gras, es gibt also nach aussen mehr Grün.
- Schwach: Kleine Grünflächen zwischen den Gebäuden (Rasenstücke) sieht man im Kern der grossen Städte nicht, nur den einen Baum (`B/stadt40_nah.png`, (290–360, 410–490)). In Runde 3 war es deutlich mehr: Baumgruppen und eine runde Grünfläche.

### 14. Eingebaut in die Landschaft: nein

- Bild: `B/kreise_um_staedte.png` (Ausschnitt aus dem Spielzoom der Reihe: links Level 9, rechts Level 30), `B/stadt40_spiel_gross.png`, `B/stadt7_halb_leer.png`.
- Erfüllt: Unter jedem Haufen liegt heller Boden (`#a49d99` / `#b4ada6`). Sein Rand ist ausgefranst, und zum Gras gibt es eine Zwischenstufe (gemessen bei Level 9: Gras `#6b8648` → `#9a8e88` → Boden `#a49d99`). Eine rechteckige Lichtung und braune Kreise gibt es nicht.
- Nicht erfüllt: Um die Städte Level 9 und 30 liegt je eine kreisrunde hellgrüne Wiese. An ihr enden die Ackerstreifen in einem sauberen Bogen (`B/kreise_um_staedte.png`: linker Kreis mit Rand bei x ≈ 240, y 60–300; rechter Kreis mit Rand bei x ≈ 530–600). Im Kreis liegt noch ein hellerer zweiter Ring. Das ist dieselbe geometrische Lichtung, nur grün statt braun, und auf jedem Bild im Spielzoom zu sehen.
- Die Stadt Level 7 der Partie zeigt viel leeren Boden mit Reihen heller Punkte (`B/stadt7_halb_leer.png`, x 380–560). Das wirkt wie ein Parkplatz, nicht wie ein Decal unter einem Haufen.

### 15. Fabriken und Häfen auf hellem Boden: nein

- Fabrik: ja. Bild `B/fabrik_erde.png`: Die Fabrik steht auf einem hellen khakifarbenen Boden mit gestuftem Rand. Gemessen: Gras `#83a854` → `#799751` → `#8e9071` → Boden. In Szene 171 sieht sie gleich aus. Der Boden ist khaki statt hellgrau wie bei den Städten, und am Rand liegen einzelne graue Punkte (z. B. (590, 520), (640, 665)).
- Hafen: nein. Bild `B/hafen_szene171.png`: Die Kaimauer ist eine harte graue Fläche mit Fugenraster. Die Container und das Lagerhaus stehen auf hellgrünem Gras (x 220–540, y 290–620). Links läuft ein dunkler Asphaltstreifen (x 100–190). Einen gemeinsamen hellen Boden mit weichem Rand gibt es nicht. Ausserdem läuft die rote Grenzlinie mitten durch den Hof des Hafens (y 600–660, x 0–370), der Hafen reicht also über die Grenze.

### 16. Weiter wie Runde 10: ja

- Grenze: Alle Städte liegen innerhalb ihrer Grenzlinie (`B/kreise_um_staedte.png`: die Stadt Level 30 nahe der Linie oben und unten; Szene 171: die Städte von Spieler und Ostland). Nur der Hafen reicht darüber (siehe 15).
- Sechs Stufen: Level 1, 3, 5, 7, 9, 30 sind sechs klar verschieden grosse Bilder (`B/stufen_1_3_5_7_9_30.png`: 1, 3, 4, etwa 12, etwa 18 und etwa 30 Gebäude).
- Keine Glaskuppeln, keine leuchtenden Fenster: Die Fenster sind graublaue Bänder ohne Gelb, eine Kuppel gibt es nirgends.
- Speicher (`node test/speicher.js`): nach dem Zoomen Heap 525 MB, Kacheln 50 MB (419 Kacheln). Das liegt im Bereich vorher (525–526 MB, 46–51 MB) und unter der Grenze von 53 MB. Bild beim Zoomen: Median 0,8 ms, 95 % 9,4 ms, höchstens 34,4 ms.

### Zusatz: Bahnhof am Stadtrand: ja

- Bild: `B/erde_stadt40_bahnhoefe.png`: Die Stadt Level 40 hat drei Bahnhöfe, jeder dort, wo sein Gleis ankommt: West (390–470, 335–390), Ost (757–835, 320–370), Süd (595–660, 520–660). Sie stehen direkt am Haufen. Bei der Stadt Level 7 (960–1080, 340–500) steht der Bahnhof am Westrand (880–960, 400–440). Szene 171: Bei Level 9 steht er am Ostrand, bei Level 30 an West- und Ostrand (`B/szene171_stadt30.png`, (440–515, 355–395) und (795–870, 325–365)).
- Hinweis: Der Westbahnhof der Szene steht etwa 3 Kunstpixel neben der Stadt, getrennt durch eine Baumgruppe. Die Strasse daneben schliesst nicht an (siehe 9).

### Allgemeine Regeln: ja

- Keine Emojis, keine Rauten, keine weichen Verläufe in den Gebäudebildern. Die Übergänge des Bodens sind Stufen aus der Palette.
- Hinweis: Reihen und Streuungen heller oder grauer Einzelpunkte auf leerem Belag (`B/stadt7_halb_leer.png`) und am Rand des Fabrikbodens (`B/fabrik_erde.png`) kommen einem gepunkteten Muster nahe.

## Wichtigste Mängel

1. **Gleiche Städte:** Zwei Städte Level 30 an ganz verschiedenen Orten sind Gebäude für Gebäude gleich (`B/gleich_stufe30_szene_links_erde_rechts.png`). Es gibt 8 Fassungen pro Stufe, und nur Wasser beeinflusst die Wahl, Hang und Grenze nicht.
2. **Kreise:** Grössere Städte liegen in einer kreisrunden hellgrünen Wiese, an der die Äcker in einem Bogen enden (`B/kreise_um_staedte.png`).
3. **Hafen:** kein heller Boden, Container auf Gras, harte Kaimauer mit Raster, reicht über die Grenzlinie (`B/hafen_szene171.png`).
4. **Schatten:** Kein lesbarer Schlagschatten. Der dunkle Ton auf dem Belag ist gleich wie die Fassaden, auf Gras fällt keiner. Darum ist die Höhe kaum zu sehen (`B/stadt40_schatten_maske.png`).
5. **Leere Fassung:** Stufe 3, Fassung 3 hat nur 4 Türme auf halb leerem, gepunktetem Belag, ohne Häuser und Gärten (`B/stadt7_halb_leer.png`).
6. **Übergang nach aussen:** Ein Ring mittlerer Blöcke fehlt, Gärten sind nicht zu sehen, und der Kern besteht fast nur aus grauen Kästen, bei Level 15 wie ein Raster (`B/stadt15_raster.png`).
7. In Szene 171 endet eine Landstrasse in der Wiese vor der Stadt (`B/szene171_strasse_endet.png`).
