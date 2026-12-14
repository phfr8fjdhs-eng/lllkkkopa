# Runde 13: Schlussprüfung über alle Punkte

Geprüft: Commit `ac6e29b` (gebaut, `build/pixel.html`); `src/` ist bis `1b81002` unverändert (`git diff ac6e29b 1b81002 -- src` leer), seit `61675cc` ebenfalls. Vergleich: Runde 12 (`1560d46`, gebaut, nicht verändert). Eigene Bilder mit `test/pixshot.js`, DPR 2, `&schaerfe=2`; spätes Spiel `PHASE=spaet`, bei Zoom 32, 1 und 0.5 `WAIT=25000`. Ausschnitte ohne Glätten vergrössert (PIL NEAREST). Links steht jeweils Runde 12, rechts Runde 13. Runde 12 hat keine Szene 173; die Bilder von Strasse, Fabrik und Hafen zeigen deshalb nur Runde 13. Nichts in `src/` geändert, nichts committet.

Bilder (`docs/assets/runde13/pruefung/`):
- `s_stadt_zz32.png`: Startstadt im späten Spiel, Zoom 32, Bildpixel 700–1900 × 300–1060.
- `s_strasse_zz16.png`: Szene 173, Zoom 16, 4 Bildpixel pro Kunstpixel. Links: Hauptstrasse schräg neben dem Gleis (Bildpixel 820–1000 × 420–600). Mitte: Kurve der Nebenstrasse von schräg nach senkrecht (140–320 × 740–920). Rechts: Kurve der Hauptstrasse von schräg nach waagrecht vor der unteren Stadt (1290–1470 × 920–1100). Rot gerahmt sind die Kerben.
- `s_fabrik_hafen.png`: Szene 173, Zoom 16. Links die Fabrik oben rechts, rechts der Hafen (Kamera 34,24).
- `s_europa_z1.png`, `s_europa_z05.png`: Europa im späten Spiel bei Zoom 1 und 0.5, Bildpixel 760–2000 × 280–1080.
- `s_kueste_zz1.png`: Südnorwegen und Skagerrak bei Zoom 1, Bildpixel 1180–1420 × 330–570, 3×.

| Punkt | ja/nein | Beleg | Ort |
| --- | --- | --- | --- |
| 1 Kacheln spät ≤ 32 MB, auch Kacheln im Bild weichen, Heimkacheln zuletzt | ja | eigene Messung `speicher.js 1`: Kacheln 13 / 29 / 29 / 30 / 31 MB; Prüfung 2: spätes Spiel 32 / 32 / 32 / 29 MB, 0 von 291 verdrängten Kacheln waren Heimkacheln | `src/06j_pixworld.js` `admit`, `rankOf`, `HOMEK`, `capMB` |
| 2 Budget für Texturen pro Bild (2 bis 4) | ja | Prüfung 2: höchstens 2 neue Kachelbilder pro Bild in 4099 Bildern; Teile der nahen Stufe ausserhalb des Budgets (siehe Offen) | `upMax: 2` in `src/06c_pixel.js`, `glTake` in `06j_pixworld.js` |
| 3 CPU 1× ≤ 10/360 über 33 ms, CPU 4× Median ≤ 33 ms, Speicher ≤ Runde 12 | ja | eigene Messung: **2 von 360**, Heap **408 MB**; Prüfung 2: CPU 4× Median 16.7 ms, alle Prozesse 1184 MB (Runde 12 im selben Container 1185), Kachel-Worker 42 / 41 MB | `test/speicher.js 1`, `test/prozesse.js` |
| 4 weniger, grössere Gebäude | ja | `s_stadt_zz32.png`; Plan Stufe 5: 24.3 → 16.6 Gebäude, Grundfläche 37 → 71 | `cityPlan12` in `src/06h_pixmap.js` |
| 5 Türme lesbar, mit Schatten, zählbar | ja | `s_stadt_zz32.png`: 5 blaue Glastürme mit hellem Dach, wie im Plan (5) | `tower` (`o.dark`) in `src/06d_pixart.js` |
| 6 ruhige Dächer, grosse Dachgärten | ja | `s_stadt_zz32.png`: flache helle Dächer, grosser Garten oben links, kleine Gärten auf Türmen | `block` (`o.green`) in `06d_pixart.js` |
| 7 dunkler Rand um die Stadtmasse | ja | `s_stadt_zz32.png`: Rand um den ganzen Stadtboden durchgehend, nur bei Gleis und Strasse offen | `townL` in `06h_pixmap.js` |
| 8 Turm ab Stufe 0, am Fluss auf freiem Land | ja | Plan: jede Stufe und Variante ≥ 1 Turm; Prüfung 2 `p2b_stufen.png` (Stufe 0 am Fluss) | «round 13, point 8» in `06d_pixart.js` |
| 9 Musterbild | ja | `docs/assets/runde13/stadt_vergleich4.png`: Runde 3, Runde 12, neu; zz 16 und zz 8 | Commit `70451d1` |
| 10 Fabriken (auch Backstein) und Häfen auf weichem Boden | ja | `s_fabrik_hafen.png`: welliger Fleck, kein Hof, kein Zaun; Backsteinfabrik im späten Spiel: Prüfung 1 `p3_10_spaet_backstein_fabriken.png` | `yardPlan`, `blob` in `06h_pixmap.js` |
| 11 Strasse am schrägen Gleis: Breite, Kurve, Mittellinie | **nein** | Breite ja (Hauptstrasse 7 → 10 pro Reihe, Nebenstrasse 5 → 7, quer 101 % und 99 %), Mittellinie ja, Kurve nein (Kerben, Doppellinie) | `s_strasse_zz16.png`; `roadShape` in `src/06_view.js` |
| 12 ruhigere Länderfarben, Nachbarn unterscheidbar | ja | `s_europa_z05.png`, `s_europa_z1.png`; Prüfung 2: grelle Pink/Violett 17 → 3 Nationen, Bildpixel 3.2 % → 0 %, Paare unter ΔE 10: 8 → 8 | `G.PixMap.calm` in `06h_pixmap.js` |
| 13 Küsten weit weg ohne grobe Treppen | ja | `s_kueste_zz1.png`: helle Saumpixel Südnorwegen **194 → 0**; Zacken pro 100 Küstenpixel auf der Erde 8.6 → 4.9 (zz 0.5) und 14.0 → 8.3 (zz 0.25) | `coastFar` in `06h_pixmap.js` |

## Block 1
**1, ja.** Meine Messung mit `node test/speicher.js 1` (ohne andere Läufe daneben) ergab Kacheln weit / mittel / nah / spiel / nach dem Zoom von 13 / 29 / 29 / 30 / 31 MB. Den Rest übernehme ich aus Prüfung 2, weil der Code seither gleich ist: Im späten Spiel bleiben die Kacheln bei 32 MB. Weichen müssen auch Kacheln im Bild (24 bis 26 Fälle), Heimkacheln nie (0 von 291). Bei DPR 2 wächst die Grenze mit der Bildfläche (`SCRF`, höchstens ×4). Mein spätes Spiel bei DPR 2 brauchte 29 / 54 / 79 MB bei einer Grenze von 128 MB.

**2, ja.** `upMax` steht auf 2, `glTake` gilt pro Bild. Prüfung 2 zählte 0 Bilder über dem Budget. Die Teile der nahen Stufe laufen nicht über `glTake` (siehe Offen). Der Auftrag nennt das Budget in Kacheln, und dieses Budget hält.

**3, ja.** Bei CPU 1× lagen eigene **2 von 360** Bildern über 33 ms (Median 16.7, 95 % 16.8, max 66.7). Hochgeladen wurden 265 Kachelbilder, 1429 zurückgehalten, 0 abgelehnt. Der Heap kam auf 408 MB. Aus Prüfung 2: CPU 4× Median 16.7 ms, alle Prozesse 1184 MB (Runde 12 im selben Container 1185 MB), Kachel-Worker 42 / 41 MB.

## Block 2
**4, ja.** In `s_stadt_zz32.png` bilden wenige grosse helle Blöcke die Stadt, wo Runde 12 einen grauen Haufen aus vielen Kleinteilen und vielen roten Dächern zeigt. Rote Dächer gibt es nur noch an 4 Häusern am Rand.

**5, ja.** In der Startstadt zähle ich 5 Türme: oben links, Mitte mit Landeplatz, rechts daneben, ganz rechts, unten. Das stimmt mit dem Plan (Stufe 5, Variante 7) und mit Prüfung 2 überein. Das Glas ist mittelblau und klar heller als Umriss und Fugen. Neben den Türmen liegt ein eigener grauer Schatten auf dem Pflaster.

**6, ja.** Die Dächer sind flach, hell und ohne Geräte. Oben links liegt ein grosser Dachgarten, auf dem rechten Turm und an weiteren Stellen kleine. Hinweis wie in Prüfung 1: Nicht jeder grosse Block hat einen Garten.

**7, ja.** Um den ganzen Stadtboden läuft eine dunkle Linie (#232b30). Unterbrochen ist sie nur an Gleis und Strasse. Die Stadt hebt sich so vom Wald ab (`s_stadt_zz32.png` rechts, auch `stadt_vergleich4.png` bei zz 8).

**8, ja.** Laut Plan hat jede Stufe und jede Variante mindestens einen Turm. Prüfung 2 zeigt die Stufe 0 am Fluss mit ihrem Turm auf trockenem Boden. Der Code ist seither gleich.

**9, ja.** `docs/assets/runde13/stadt_vergleich4.png` zeigt drei Spalten (Runde 3, Runde 12, Runde 13) bei zz 16 und zz 8. Es ist committet und gepusht.

## Block 3
**10, ja.** Fabrik und Hafen in Szene 173 stehen auf einem hellen Fleck mit welligem Rand, der weich in die Wiese übergeht (`s_fabrik_hafen.png`). Es gibt keine gerade Seite, keinen quadratischen Hof und keinen Zaun. Gerade ist am Hafen nur die Kaikante. Die Backsteinfabrik im späten Spiel steht ebenfalls auf unregelmässigem Boden (`s_stadt_zz32.png`, links unten teils unter der Bedienleiste; ganz in Prüfung 1).

**11, nein.** Die Breite ist seit Prüfung 2 behoben, die Kurve nicht. Gezählt habe ich Kunstpixel pro Reihe, aus Bildpixeln zurückgerechnet (R Rand, B Belag, L Linie):
- **Breite: ja.** Die Hauptstrasse misst gerade 7 (R1 B2 L1 B2 R1) und schräg 10 (R1 B3 L1 B4 R1). Quer ergibt das 7.07, also 101 %. In 93 Reihen der Schrägen waren es 93 Mal 10. Die Nebenstrasse misst gerade 5 und schräg 7 (R1 B2 L1 B2 R1), quer 4.95 oder 99 %, die Linie liegt in der Mitte. Zum Vergleich das Gleis: 5 und 7.
- **Mittellinie: ja.** Auf allen schrägen Stücken hat jede Reihe genau ein Linienpixel (77 + 39 + 50 Reihen).
- **Kurve: nein.** An der Nebenstrasse beim Wechsel von schräg nach senkrecht fehlt in einer Reihe der linke Rand. In der Reihe darunter liegen zwei Linienstücke (L B L), darunter noch LL. An der Hauptstrasse beim Wechsel von schräg nach waagrecht steht am äusseren Rand ein Belagpixel, und darunter hängt ein einzelnes Randpixel. Das sind dieselben Kerben, die Prüfung 2 beschrieb. Sie sind klein, aber keine saubere Treppe.

## Block 4
**12, ja.** In `s_europa_z05.png` und `s_europa_z1.png` sind Polen, Ungarn, Belarus und die Ukraine gedämpftes Rosé und Violett statt grelles Magenta. Die Länder bleiben durch Farbton und dunkle Grenze getrennt. Die Zahlen stammen aus Prüfung 2, der Code von `calm` ist seither gleich: grelle Nationen 17 → 3, kein Nachbarpaar fällt neu unter ΔE 10.

**13, ja.** Bei Zoom 1 gibt es keinen gepunkteten hellen Saum mehr. In Südnorwegen und am Skagerrak zählte ich 194 helle Pixel in Runde 12 und **0** in Runde 13 (`s_kueste_zz1.png`). Die Küste läuft in feinen, gleichmässigen Stufen, die Seen in Finnland bleiben blau. Aus `aenderungen.md`: Zacken auf der ganzen Erde 8.6 → 4.9 (0.75 Kunstpixel pro Feld) und 14.0 → 8.3 (0.375), Seen ab 50 Feldern und die geprüften Meerengen bleiben offen.

## Verbote
- **Keine Strassen in der Stadt: eingehalten.** Gleis und Strasse enden am Stadtrand (`s_stadt_zz32.png`).
- **Keine Glaskuppeln, leuchtenden Fenster, Rauten oder gepunkteten Ränder: eingehalten.** Auf dem höchsten Turm sitzt ein Landeplatz (Kreis mit Kreuz), die Stockwerkbänder sind dunkelblau, der Schaum bei Zoom 1 ist weg.
- **Keine Emojis: eingehalten.** Die Krone vor «Spieler» in Szene 173 ist ein Schriftzeichen der Beschriftung, das es schon in Runde 12 gab, kein neues Bild dieser Runde.
- **Mittelalter unverändert: eingehalten.** `git diff 1560d46 ac6e29b -- src/06d_pixart.js` hat keinen Abschnitt in `cityMedieval` (Zeilen 348–414). `cityMedieval` ruft weder `tower` noch `block` auf, also keine der geänderten Funktionen.
- **45°-Gleis unverändert: eingehalten.** In `src/06_view.js` liegen alle Änderungen bei Zeile 2686 bis 2930 (`roadShape`, Strasse neben dem Gleis). Das Gleis misst wie in Runde 12 gerade 5 und schräg 7.
- **Nichts ausserhalb der Pixel-Version: eingehalten.** Geändert sind `03e_neu.js` (Szene 173, Pflicht nach Projektregel), `06_view.js` (nur `roadShape` der Pixel-Version), `06c_pixel.js`, `06d_pixart.js`, `06h_pixmap.js` und `06j_pixworld.js`. Laut `doku/leistung.md` und «Stand Runde 13» meldete `test/pixgleich.js` «alles gleich».

## Offen
1. **Punkt 11, Kurve:** In beiden Kurven der Strasse neben dem schrägen Gleis bleiben Kerben von 1 Pixel. Sie liegen dort, wo die Querstreifen von Reihe auf Spalte wechseln: ein fehlendes oder überzähliges Randpixel und eine Reihe mit doppelter Mittellinie (`s_strasse_zz16.png`, rot gerahmt; `roadShape` in `src/06_view.js`, Wechsel `HZ`). Es gab schon zwei Prüfungen, deshalb ist nur der Fehler notiert.
2. **Punkt 2, ausserhalb des Wortlauts:** Die Teile der nahen Stufe (`PARTS`, `partsOf`) gehen ohne `glTake` auf die Grafikkarte. Beim Sprung auf «nah» kommt ein Bild auf 27 Texturen. Die Kachelbilder bleiben im Budget, und Punkt 3 hält auch so.
3. **Hinweis zu Punkt 11:** Die schräge Hauptstrasse hat 10 Pixel pro Reihe. Dadurch liegt die Linie um ein halbes Pixel neben der Mitte (B3 / B4). Das folgt aus der geraden Zahl und ist kein Fehler.
