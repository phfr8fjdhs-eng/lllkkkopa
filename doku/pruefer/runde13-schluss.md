# Runde 13: Schlussprüfung (alle 13 Punkte)

Geprüft: Commit `1b81002` (Worktree, frisch gebaut mit `python3 tools/build.py`). Nichts in `src/` geändert, nichts committet.

Methode:
- Zeiten und Speicher: `node test/speicher.js 1` (viermal), `node test/speicher.js 4` (einmal), `node test/prozesse.js` (einmal), nacheinander, ohne andere Browser im Hintergrund (4 Kerne, SwiftShader). Kacheln im späten Spiel zusätzlich mit `PHASE=spaet WAIT=25000 node test/pixshot.js erde … 0.5,1,3,8,16` bei 1280 × 760, DPR 1.
- Bilder: `test/pixshot.js` mit DPR=2, `Q='&schaerfe=2'`, `HIDE=1`; Szene 173 (ganz bei zz 8 und 16, bei Feld 25,19 und 5,16 je zz 16, WAIT 9000), spätes Spiel `PHASE=spaet WAIT=25000` bei zz 0.25, 0.5, 1, 8, 16, 32, dazu `STUFEN=1 PHASE=spaet` bei zz 16. Ausschnitte mit PIL NEAREST, ohne Glätten.
- Strasse: Kunstpixel-Raster bestimmt (Szene 4 Bildpixel je Kunstpixel, Versatz 2,2; spätes Spiel zz 16: 5, Versatz 0,0), dann je Reihe Rand, Belag und Linie ausgezählt.
- Code für Punkt 2: `src/06j_pixworld.js` (`admit`, `glTake`, `PW.glFrame`), `src/06c_pixel.js` (`upMax`).
- Vergleich: Runde 3 (`git show 1285d53:docs/assets/runde3/modern_mittelalter_szene_nah.png`, linke Hälfte), Musterbild `docs/assets/runde13/stadt_vergleich4.png`, Runde 12 nach den Zahlen im Auftrag (Heap 408 MB, alle Prozesse 1183 MB, Kachel-Worker 42 MB).

| Punkt | Inhalt | Urteil | Beleg | Ort |
| --- | --- | --- | --- | --- |
| 1 | Kacheln spätes Spiel ≤ 32 MB, Kacheln im Bild weichen, Heimkacheln zuletzt | ja, mit Einschränkung | 32 / 32 / 31 / 32 / 32 MB (DPR 1); `speicher.js` höchstens 30 MB; abgelehnt 0 | spätes Spiel zz 0.5–16, `admit`, `rankOf` in `src/06j_pixworld.js` |
| 2 | höchstens festes Budget an Texturen pro Bild | ja, mit Einschränkung | `upMax: 2`, `glTake` zählt `GLX.upLeft` pro Bild; Teile der nahen Stufe ohne Budget | `src/06c_pixel.js` Z. 244, `src/06j_pixworld.js` Z. 1154, 1287, 1418, 1471, Teile Z. 1186–1197 |
| 3 | 1× ≤ 10 von 360 über 33 ms, 4× Median ≤ 33 ms, Speicher nicht über Runde 12 | ja, mit Einschränkung | 1×: 7, 11, 5, 9 von 360; 4×: Median 16.7 ms; Heap 408 MB; alle Prozesse 1177 MB; Kachel-Worker 41 / 41 MB | `test/speicher.js`, `test/prozesse.js` |
| 4 | weniger, grössere Gebäude | ja | `s_stadt_vergleich.png` | Startstadt spätes Spiel zz 32, Szene 173 zz 16 |
| 5 | Türme lesbar, zählbar, mit Schatten | ja | `s_stadt_vergleich.png`; Glas Helligkeit 141 gegen Blockdächer 170–188, Schatten `#3d4552` (68) | Startstadt zz 32 (5 Türme) |
| 6 | ruhige Dächer, Dachgärten, wenige Aufbauten | ja, mit Einschränkung | `s_stadt_vergleich.png` | Startstadt zz 32, Szene 173 zz 16 |
| 7 | dunkler Umriss um die ganze Stadt | ja | `s_stadt_vergleich.png`, `s_stufen.png` | alle Städte |
| 8 | Turm ab Stufe 0, am Fluss auf freiem Land | ja | `s_stufe0_fluss.png`, `s_stufen.png` | `STUFEN=1 PHASE=spaet` zz 16 |
| 9 | Musterbild `stadt_vergleich4.png` | ja | Datei vorhanden (Runde 3, Runde 12, Runde 13; nah und weiter) | `docs/assets/runde13/stadt_vergleich4.png` |
| 10 | Fabrik (auch Backstein) und Hafen auf weichem Boden, kein Hof, kein Zaun | ja | `s_fabrik_hafen.png` | Szene 173 zz 16; spätes Spiel zz 16 |
| 11 | Strasse am schrägen Gleis: gleich breit, Kurve saubere Treppe, Mittellinie durchgehend | nein (knapp) | `s_strasse_breite.png`, `s_strasse_kurven.png`; Zählung unten | Szene 173 bei 25,19 und 5,16 zz 16; spätes Spiel zz 16 westlich der Startstadt |
| 12 | Länderfarben ruhiger, Nachbarn unterscheidbar | ja, mit Einschränkung | 0 % grelle Pink/Violett-Pixel (HSV-Sättigung > 0.5) bei zz 0.25, 0.5, 1; ein Nachbarpaar ΔE 8 | `s_europa_z05.png`, `s_europa_z1.png`, `s_nachbarn_z1.png` |
| 13 | Küsten weit ohne grobe Treppen | ja | `s_kueste.png` | Südnorwegen zz 1, Nordrussland zz 0.25 |

## Begründung je Punkt

**1 (ja, mit Einschränkung).** Bei der vereinbarten Messung (1280 × 760, DPR 1) liegen die Kacheln im späten Spiel bei 32 / 32 / 31 / 32 / 32 MB (zz 0.5, 1, 3, 8, 16), in `speicher.js` höchstens 30 MB, `prozesse.js` 32 MB, nie darüber. `admit` nimmt auch Kacheln im Bild als Opfer (ausser gröbster Stufe), Heimkacheln nur für wichtigere Heimkacheln, `evict` nie. Einschränkung: Die Grenze wächst mit der Bildfläche (`SCRF`, bis 4 ×); bei DPR 2 und `&schaerfe=2` kamen die Kacheln im späten Spiel auf 100 / 128 / 120 / 108 MB (zz 1, 8, 16, 32). Das ist so gebaut, aber «höchstens 32 MB» gilt nur bei DPR 1.

**2 (ja, mit Einschränkung).** `G.PIX_STYLE.upMax = 2`; `PW.glFrame` setzt `GLX.upLeft` jedes Bild neu, `glTake` gibt eine neue Textur nur frei, solange Budget übrig ist, sonst zeichnet `coarser` die gröbere Stufe (Kacheln im Bild und Stellvertreter in `coarser`). Bekannte Einschränkung, im Code bestätigt: Die Teile der nahen Stufe (`PARTS`, `partsOf`, `ctx.drawImage(pt.cv, …)`) laufen nicht über `glTake`, ebenso Nebel und Überlagerung. Beim Sprung auf «nah» können deshalb in einem Bild viel mehr Texturen hochgehen (Block 1, Prüfung 2: 27).

**3 (ja, mit Einschränkung).** 1×: 7, 11, 5 und 9 von 360 Bildern über 33 ms (Mittel 8); ein Lauf von vier liegt mit 11 knapp über dem Ziel. Die Werte streuen stark (Block 1, Prüfung 2: 1 und 4). CPU 4×: Median 16.7 ms (Ziel ≤ 33), 95 % 66.6 ms, 68 von 360 über 33 ms. Heap nach dem Zoom 408 MB in allen fünf Läufen (Runde 12: 408). Alle Prozesse 1177 MB (Runde 12: 1183), Kachel-Worker 41 und 41 MB (Runde 12: 42).

**4 (ja).** Die Startstadt besteht aus etwa 12 grossen Teilen (Türme, breite Blöcke, 4 grosse rote Häuser am Rand) statt des feinen Haufens von Runde 12; kaum noch rote Pünktchen. Gegen Runde 3 noch kleinteiliger (dort grosse Rautenblöcke), aber deutlich ruhiger als Runde 12 (`stadt_vergleich4.png`).

**5 (ja).** In der Startstadt zählt man 5 blaue Glastürme mit heller Kante und eigenem Dach, einer mit Landeplatz. Glas (Helligkeit 141) ist klar dunkler als die hellen Blockdächer (170–188), der Umriss (36) trennt sie. Schattenton `#3d4552` (68) liegt neben den Türmen auf dem Pflaster (rund 12 000 Bildpixel im Ausschnitt). Die Türme heben sich mehr über Farbton und Höhe als über Helligkeit ab, sind aber auf einen Blick zählbar.

**6 (ja, mit Einschränkung).** Dächer sind flach und hell, kaum Aufbauten. Einschränkung: Pro Stadt nur ein grösserer Dachgarten (oben links in der Startstadt), weniger als in Runde 3, und einzelne Blockdächer haben ein körniges Muster (Kies, dunkle Einzelpixel), das unruhiger ist als die glatten Flächen von Runde 3.

**7 (ja).** Ein durchgehender dunkler Rand (`#16273b`) läuft um die ganze Stadtmasse samt Häusern und Gärten, in Szene 173, im späten Spiel und bei allen Stufen 0 bis 5; die Stadt hebt sich vom Wald ab.

**8 (ja).** Alle sechs Städte der Stufen 0 bis 5 haben mindestens einen Turm. Stufe 0 liegt am Fluss: Der Fluss läuft durch den Stadtboden, der Turm steht links davon auf trockenem Land.

**9 (ja).** `docs/assets/runde13/stadt_vergleich4.png` ist da: Runde 3 (linke Hälfte), Runde 12 und Runde 13, je nah (zz 16) und weiter (zz 8), DPR 2, ohne Glätten.

**10 (ja).** Backsteinfabrik in Szene 173 und im späten Spiel sowie der Hafen stehen auf einem hellen Fleck mit unregelmässigem, weichem Rand, ohne Quadrat und ohne Zaun. Gerade Kanten gibt es nur an den Gebäuden selbst, am Werkgleis und an der Kaimauer zum Wasser.

**11 (nein, knapp).** Breite auf der geraden Schräge ja: Hauptstrasse gerade 7 (Rand-Belag-Linie-Belag-Rand 1-2-1-2-1), schräg 10 pro Reihe (1-4-1-3-1, quer 7.07), Nebenstrasse gerade 5 (1-1-1-1-1), schräg 7 (1-2-1-2-1, quer 4.95), Gleis 5 / 7. Mittellinie überall durchgehend, auch durch die Kurven. Kurve nein: (a) am Übergang wird die Breite über 6 bis 11 Reihen von 5 auf 7 hochgefahren; dort ist die schon schräge Nebenstrasse 5 bzw. 6 pro Reihe (quer 3.5 bzw. 4.2 statt 5), im späten Spiel zz 16 westlich der Startstadt 5 Reihen mit 5 und 6 Reihen mit 6, mit Linie aus der Mitte (1-1-1-2-1); (b) am äusseren Rand bleiben Kerben bzw. Buckel von 1 Kunstpixel: Hauptstrasse Szene 173 bei 25,19 (ein Belagpixel in der Randreihe, darunter ein Randpixel eine Reihe tiefer), Nebenstrasse bei 5,16 (äusserer Rand 21 → 22 → 21). Keine grossen Klumpen mehr, aber keine saubere Treppe.

**12 (ja, mit Einschränkung).** Grell Pink/Violett (Farbton 265–345°, HSV-Sättigung > 0.5) kommt in Europa/Nahost bei zz 0.25, 0.5 und 1 auf 0 % der Bildpixel (Block 4, Prüfung 2: Runde 12 3.2 % bei zz 0.5). Einschränkung: Gedämpfte Rosa- und Violetttöne bedecken bei zz 1 noch rund 16 % des Ausschnitts (Ostmitteleuropa, Ukraine, Georgien, Irak), «weniger Pink» heisst hier vor allem «weniger grell». Nachbarn sind meist klar getrennt (Belarus/Ukraine ΔE 29, Ungarn/Ukraine 18), das Paar Ungarn/Land darüber (Litauen) aber nur ΔE 8, dort trennt vor allem die Grenzlinie.

**13 (ja).** Bei zz 1 (Südnorwegen) und zz 0.25 (Nordrussland) läuft die Küste mit feinen Stufen in der Pixelgrösse der Stufe, ohne grobe Treppen und ohne gepunkteten Schaum; Fjorde, Seen und Inseln bleiben offen.

## Messtabelle

| Messung | Ergebnis | Ziel bzw. Runde 12 | erfüllt |
| --- | --- | --- | --- |
| `speicher.js 1`, Lauf 1 | Median 16.7 ms, 95 % 33.3, max 66.7, über 33 ms: 7 | ≤ 10 von 360 | ja |
| `speicher.js 1`, Lauf 2 | Median 16.7 ms, 95 % 33.3, max 66.7, über 33 ms: 11 | ≤ 10 von 360 | nein (knapp) |
| `speicher.js 1`, Lauf 3 | Median 16.7 ms, 95 % 16.8, max 50.0, über 33 ms: 5 | ≤ 10 von 360 | ja |
| `speicher.js 1`, Lauf 4 | Median 16.7 ms, 95 % 33.3, max 66.7, über 33 ms: 9 | ≤ 10 von 360 | ja |
| `speicher.js 4` | Median 16.7 ms, 95 % 66.6, max 133.3, über 33 ms: 68; `View.draw` Median 3.3 ms | Median ≤ 33 ms | ja |
| Heap nach dem Zoom (5 Läufe) | 408 MB | 408 MB | ja |
| Kacheln `speicher.js` (weit/mittel/nah/spiel/nach Zoom) | 8/24/27/29/28; 8/24/28/29/27; 5/17/25/29/29 (4×) MB | ≤ 32 MB | ja |
| hochgeladen · zurückgehalten · abgelehnt | 310 · 1905 · 0; 297 · 1917 · 0; 435 · 1382 · 0 (4×) | – | – |
| `prozesse.js` | alle Prozesse 1177 MB (Renderer 954, GPU 111), Kachel-Worker 41 / 41 MB, Kacheln 32 MB, Texturen 92 / 15 MB | 1183 MB, 42 MB | ja |
| spätes Spiel DPR 1, Kacheln zz 0.5 / 1 / 3 / 8 / 16 | 32 / 32 / 31 / 32 / 32 MB | ≤ 32 MB | ja |
| spätes Spiel DPR 2, Kacheln zz 0.25 / 0.5 / 1 / 8 / 16 / 32 | 40 / 63 / 100 / 128 / 120 / 108 MB | (Grenze 32 × `SCRF`) | siehe Punkt 1 |

## Tests

- `node test/schnell.js`: alles gut (Linter nach `npm install` mit), 4 ausgelassen (posture, pfeile, kampf, sim brauchen `sharp` unter `/opt/npm-tools`, hier nicht vorhanden).
- `node test/pixel.js`: alles in Ordnung. `node test/pixmap.js`: alles in Ordnung. `node test/neu.js`: all scenes fine.
- Alle Tests liefen nach den Zeitmessungen, nicht gleichzeitig.

## Bilder

`docs/assets/runde13/pruefung/`: `s_stadt_vergleich.png`, `s_stufen.png`, `s_stufe0_fluss.png`, `s_fabrik_hafen.png`, `s_strasse_breite.png`, `s_strasse_kurven.png`, `s_europa_z05.png`, `s_europa_z1.png`, `s_nachbarn_z1.png`, `s_kueste.png`. Die älteren `s_kueste_zz1.png`, `s_stadt_zz32.png`, `s_strasse_zz16.png` stammen aus der abgebrochenen Schlussprüfung und gehören nicht zu diesem Bericht.

## Nebenbei

- Stufe 0 am Fluss: Der Fluss läuft sichtbar quer über den hellen Stadtboden (`s_stufe0_fluss.png`).
- Im späten Spiel liegt beim östlichen Nachbarbahnhof eine grosse graue Fläche unter dem Bahnhof (zz 16, östlich der Startstadt), wirkt wie ein Platz ohne Bezug.
