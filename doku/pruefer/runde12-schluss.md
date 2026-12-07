# Runde 12: Schlussprüfung aller Punkte 1 bis 18

Geprüft wurde Commit `9ae053b` (Branch `claude/pixel-songs-of-conquest-2vy6wu`) in einem eigenen Worktree, neu gebaut mit `python3 tools/build.py`. `build/pixel.html` ist byte-gleich mit dem eingecheckten `docs/pixel.html`.

Vergleichsstände:
- «vor Runde 12»: `docs/pixel.html` aus `b393865`, dem letzten Commit vor `89e954b` (Runde 12, Block 1).
- «B4P1»: `docs/pixel.html` aus `99d0fa6`, dem Stand der Prüfung 1 von Block 4.
- main für Punkt 5: Worktree von `origin/main` (`e74386f`), dort gebaut.

Umgebung: headless Chrome, SwiftShader, 4 Kerne. Bilder mit DPR 2 und `&schaerfe=2`. Vergrössert wurde nur ohne Glätten (nearest). Die Bilder liegen in `doku/pruefer/bilder-r12s/`. Am Code ist nichts geändert.

| Punkt | Urteil | Beleg kurz |
| --- | --- | --- |
| 1 Wo die 100 MB liegen | ja | Liste in `doku/leistung.md`; Spiel-Worker 323 MB vorher und nachher |
| 2 Heap ≤ 470 MB | ja | 408 MB (vorher 525) |
| 3 Kacheln ≤ 32 MB, nur Textur | nein | Messbank 27–30 MB ja; spätes Spiel nah 42–46 MB |
| 4 Kachel-Worker ohne volle Kopie | ja | je 42 statt 89 MB |
| 5 Spiel und andere Versionen gleich | ja | pixgleich «alles gleich», det 0, det lang 0 |
| 6 Nie grobe Karte ohne Länderfarben | ja | Bild `p67_spiel_weit_sofort` |
| 7 Länderfarbe weit → mittel bleibt | ja | Bild `p67_weit_mittel_sofort` |
| 8 Zoom: 1× ≤ 10 von 360 über 33 ms; 4× Median < 40 ms; Speicher nicht höher | nein | 1×: 26 und 22 (Ziel ≤ 10) nein; 4× Median 33.3 ja; Speicher ja |
| 9 Messen auf dem Handy | ja | `?messen=1`, Zoomtest läuft, Anleitung in `doku/leistung.md` |
| 10 Schräges Gleis eigenes, sauberes Bild | ja | 372 von 372 Querreihen `.bRbbbRb.` |
| 11 Übergang gerade → schräg ohne Versatz und Lücke | ja | 5 von 5 Ecken mit genau 2 Schienen |
| 12 Sonst nichts an den Gleisen geändert | ja | Strecken ohne Schräge Pixel für Pixel gleich |
| 13 Hochhäuser mit Dach, Wand, langem Schatten | ja | Bilder `p13_*` |
| 14 Blöcke in ≥ 3 Formen und Dachfarben | ja (knapp) | 146 Blöcke: 50 Quader, 40 L, 25 Stufen, 31 Hof |
| 15 Kleine Städte wie kleine Stadt | ja | Bild `p15_stufen…` |
| 16 Fabrik und Raketenstellung ohne graue Platte | ja | Bilder `p16_*` |
| 17 Karte und Gebäude gleich fein | ja | gleiche Pixelgrösse (5 bei DPR 2, 3 bei DPR 1) |
| 18 Musterbild | ja | `docs/assets/runde12/stadt_vergleich3.png`, `a564a89` |

## Zahlen

### `node test/speicher.js`
Die Last (1-Minuten-Mittel) lag beim Start jedes Laufs unter 2. Die gezählten Läufe starteten nach Warten auf eine Last unter 1.2 bzw. 1.62. Während der Messungen lief sonst nichts.

| Stand | CPU | Heap nach Zoom | Kacheln nach Zoom | Abstand Median / 95 % | über 33 ms (von 360) |
| --- | --- | --- | --- | --- | --- |
| 9ae053b, Lauf 1 | 1× | 408 MB | 27 MB | 16.7 / 33.4 ms | 26 |
| 9ae053b, Lauf 2 | 1× | 408 MB | 28 MB | 16.7 / 33.4 ms | 22 |
| 9ae053b, Lauf 3 | 4× | 408 MB | 28 MB | 33.3 / 100 ms | 139 |
| 9ae053b, Lauf 4 | 4× | 408 MB | 27 MB | 33.3 / 100 ms | 126 |
| vor Runde 12 (b393865) | 1× | 525 MB | 48 MB | 16.7 / 50 ms | 34 |
| vor Runde 12 (b393865) | 4× | – | – | 66.6 / 116.7 ms | 267 |

Zwei frühere 4×-Läufe starteten bei Last 2.4 und 2.9, weil die Last vom eigenen Lauf davor noch hoch war. Sie sind darum nicht gezählt. Ihr Median lag ebenfalls bei 33.4 bzw. 33.3 ms.

### `node test/prozesse.js <html> 40` (Spiel im Worker, PSS)

| | vor Runde 12 | 9ae053b |
| --- | --- | --- |
| Seite (JS) | 361 MB | 244 MB |
| Spiel-Worker | 322 MB | 323 MB |
| Kachel-Worker 2 und 3 | je 89 MB | je 42 MB |
| Kacheln (gezählt) | 50 MB | 31 MB |
| renderer | 1249 MB | 955 MB |
| gpu-process | 104 MB | 115 MB |
| alle Prozesse | 1466 MB | 1183 MB |

## Punkt für Punkt

**1 – ja.** Die Liste der Brocken steht in `doku/leistung.md`, Abschnitt «Block 1, Punkt 1». Den grössten Teil machen `taken` (62 MB) und `isle` (15.5 MB) aus, dazu die flache Karte. Das passt zur eigenen Messung: Der Spiel-Worker braucht vorher und nachher 322–323 MB. Der Unterschied liegt also nicht in der Anzeige.

**2 – ja.** Der Heap nach dem Zoomen liegt bei 408 MB in allen vier Läufen (vorher 525). Code: `View.lf` in `src/06_view.js` (um Zeile 368–427).

**3 – nein.** In der Messung des Auftrags ist es erfüllt, im späten Spiel nicht:
- `speicher.js`: 27–30 MB. `prozesse.js`: 31 MB.
- Die Bitmaps werden nach dem Hochladen geschlossen (`glKeep`, `src/06j_pixworld.js:1317`, `:1378`). Die Texturen im Spiel-Worker-Lauf: 110 Stück, 17 MB.
- Im späten Spiel geht es über die Grenze: `PHASE=spaet DPR=2 Q='&schaerfe=2' node test/pixshot.js erde` zeigt bei mittel (zz 8) 46 MB und nah (zz 16) 42 MB. Erst bei zz 32 sind es 29 MB.
- Ursache: Kacheln im Bild und Heimkacheln werden nie verdrängt, und Kacheln mit Bahn behalten ihr Bild der Überlagerung. Das steht schon als «Offen» in `doku/leistung.md`.
- «Höchstens 32 MB» gilt also nicht im normalen späten Spiel.

**4 – ja.** Die Kachel-Worker brauchen je 42 statt 89 MB. Die Karte geht gepackt hinüber (`packMsg`, `src/06h_pixmap.js:1368`, Blöcke begrenzt mit `BMAX = 640`, `:1510`).

**5 – ja.** `node test/pixgleich.js <origin/main gebaut>`: «alles gleich». Szenen 160, 150, 161 und 140 haben 0 Pixel Unterschied. Level 3 weicht bei 658 Pixeln ab (0.10 %, Bewegung, unter der Schwelle). `node test/det.js`: «checksum differences: 0». `node test/det.js lang`: 0. `node test/schnell.js`: «alles gut».

**6 – ja.** `node test/zoomfarbe.js`, Sprung vom Spielzoom nach weit, sofort:
- Vor Runde 12: grobe Karte ohne Länderfarben (Farbigkeit 53.9).
- 9ae053b: alle Länder in Farbe mit Rand (Farbigkeit 60.6, Abstand zum ruhigen Bild 15.9 statt 31.4).
- Bilder: `p67_spiel_weit_sofort_alt_neu.png` (links vorher, rechts neu), dazu `p67_sweep_sofort_alt_neu.png` (schnell hinein und hinaus: Länder getönt).
- Code: `CTY` und `ctyDraw` in `src/06j_pixworld.js:295`, `:346`.

**7 – ja.** Von weit nach mittel, sofort: Vorher gibt es keine Länderfarbe. Neu ist das eigene Land (orange) und jedes andere Land getönt (`ctyMid`, `src/06j_pixworld.js:349`). Abstand zum ruhigen Bild 0.0, Farbigkeit 100 %. Bild: `p67_weit_mittel_sofort_alt_neu.png`.

**8 – nein.**
- CPU 1×: 26 und 22 von 360 Bildern über 33 ms. Ziel höchstens 10, also nein. Vorher waren es 34.
- CPU 4×: Median 33.3 ms in beiden gezählten Läufen. Ziel unter 40 ms, also ja (vorher 66.6). Der Median springt auf ganze Bilder (16.7 oder 33.3), darum ist das knapp.
- Speicher nicht höher als Block 1 (407 MB): 408 MB, im Rauschen, also ja.
- Hinweis: Der Zoomtest im Messfeld (Szene 172, kleine Karte) ergab einmal 10 von 357. Das ist nicht die vereinbarte Messung auf der Erde.

**9 – ja.**
- Anleitung: `doku/leistung.md`, «Block 2, Punkt 9: Auf einem echten Handy messen», Schritte 1 bis 6.
- Geprüft mit `build/pixel.html?messen=1`: Das Messfeld zeigt Bilder/s, Abstand, Kacheln, Texturen und JS-Heap.
- «Zoomtest» liefert «Zoomtest (3 × 120 Bilder): Abstand Median 16.7 ms, 95 % 33.3, max 67, über 33 ms 10 von 357». Keine Seitenfehler.
- Bild: `p9_messfeld.png`.

**10 – ja.** Szene 172 mit `G.pixTest = true`, alle Strecken über `G.pixDbg.track` und `tsets` ausgewertet:
- Jede Querreihe im Inneren der Schrägen hat das Muster `.bRbbbRb.` (372 von 372). Das ist ein dunkles Bett mit zwei hellen Schienen.
- Kein Schienenpixel hat mehr als 2 Schienen-Nachbarn (max 2), also kein Schachbrett.
- Szene 171: neu 99 Reihen `.bRbbbRb.`. Vorher wechselten `..bRbRb..` und `..bRsRb..` Reihe um Reihe, mit bis zu 3 Nachbarn (Schachbrett).
- Bilder: `p10_p11_szene172_ecke_fabrik_x4.png`, `p10_p11_szene172_ecke_wald_x4.png`, `p10_szene172_zug_x2.png` (Zug auf der Schräge, Brücke über den Fluss).
- Code: `src/06_view.js`, `trackShape`, Teil «a slope near is its own picture» (Abstandsregel 0.85 bis 1.77 Schiene, bis 2.5 Bett).

**11 – ja.**
- An allen 5 Übergängen gerade ↔ schräg der Szene 172 liegen im Fenster von 15 × 15 genau 2 zusammenhängende Schienen.
- Jede Strecke hat insgesamt 2 Schienenstücke.
- In den 4-fach-Bildern ist kein Versatz und keine Lücke zu sehen.

**12 – ja.**
- `src/06_view.js` ist seit Block 3 (`8d176c3`) unverändert. Die Gleisänderungen in Runde 12 betreffen nur die Schrägen und den Prellbock an einem schrägen Ende.
- Szene 171, vor Runde 12 gegen neu: Die 2 Strecken ohne Schräge sind Pixel für Pixel gleich (Schiene, Bett, Schwellen).
- Bei der dritten Strecke sitzt der Endpunkt an der Stadt der Stufe 0 um 1 bis 2 Kunstpixel anders: (278,205)→(163,320) wird (278,206)→(165,319). Das kam mit `a564a89` (Block 4).
- Grund: Die Stadt der Stufe 0 hat jetzt einen grösseren Plan (`RM` mindestens 15, Punkt 15). Das Gleis endet nach derselben Regel am Rand der Stadt. Die Regel ist also nicht geändert, nur die Stadt ist grösser.

**13 – ja.**
- Jeder Turm hat ein eigenes Dach mit Brüstung, Technik mit rotem Punkt, Dachgarten oder Tank.
- Der höchste Turm jeder Stadt trägt eine Krone mit Helipad und ist sofort zu erkennen.
- Unter dem Dach ist die blaugraue Fensterwand zu sehen. Der Schatten liegt als Band nach rechts unten.
- Bilder: `p13_stadt_z32_alt_neu.png` (links vor Runde 12 mit grauen Dächern, rechts neu), `p13_p15_stufe1_2_neu_x2.png` (Wand und Schatten deutlich), `p14_stadtbild_13_b4p1_neu_x7.png` (Schattenband).
- Code: `roofTop`, `gtower` (`src/06d_pixart.js:485`, `:516`).
- Einschränkung wie in Prüfung 1: In der grossen Stadt liest man die Rangfolge der übrigen Türme kaum, sicher aber den höchsten.

**14 – ja (knapp).**
- Gezählt in einer Kopie der Seite (Zähler in `pick` und `ROOF11`), alle 48 Stadtbilder (Stufe 0–5 × 8 Varianten):
  - 146 Blöcke: 50 Quader, 40 L, 25 zwei Stufen, 31 Hof (in Prüfung 1 noch 76 von 85 Quader).
  - Dachfarben: 41 grau, 32 Terrakotta, 27 Sand, 46 Schiefer.
- Stufe 4 und 5 (16 Städte):
  - 14 haben mindestens 3 Formen.
  - 11 haben mindestens 3 Formen und zugleich mindestens 3 Dachfarben.
  - Variante 1, Stufe 4 und Variante 4, Stufe 5 haben nur 2 Formen.
- Im Bild: Im einzeln gerenderten Stadtbild der Stufe 5 (`p14_stadtbild_13_b4p1_neu_x7.png`, links B4P1, rechts neu) sieht man links ein L, unten links zwei Stufen auf Terrakotta und Sand- und Schieferdächer.
- Aber: Im Spielzoom sind die Blöcke klein und zwischen den Türmen eingeklemmt. In der Stadt der Stufe 4 (`p14_stadtbild_12_b4p1_neu_x7.png`) sind kaum Blöcke zu sehen. Stufe 0–3 haben nur 0 bis 2 Blöcke.
- Die Dachfarben liest man klar, die Formen erst von nah. Darum knapp ja.
- Code: `shapeOk`, `office`, `pick` (`src/06d_pixart.js:536–601`).

**15 – ja.** Stufe 1 und 2 haben je zwei Türme in der Mitte, einer davon mit Helipad, das rote Haus am Rand. Vor Runde 12 hatte Stufe 1 keinen Turm. Bilder: `p15_stufen_z16_alt_oben_neu_unten.png` (2. und 3. Stadt) und `p13_p15_stufe1_2_neu_x2.png`. Die Stufe 0 der Erde liegt auf einem Fluss. Dort fällt der Turm weg (alte Regel aus Runde 5).

**16 – ja.**
- Die Raketenstellung (Flugabwehr) stand auf einer grauen, gekachelten Platte mit Rand. Jetzt steht sie auf hellem Belag mit unregelmässigem, weichem Rand, ohne Zaun (`p16_flugabwehr_z16_alt_neu.png`).
- Die Fabrik hat keine graue Schürze und keinen Kiesplatz mehr (`p16_fabrik_z16_alt_neu.png`, `p16_fabrik2_z16_alt_neu.png`).
- Code: `blob` in `yardPlan` (`src/06h_pixmap.js:977`). Alle Militärbauten (auch das Silo) bekommen den Fleck, nur der Flugplatz nicht.

**17 – ja.**
- Gemessen über die Längen gleichfarbiger Läufe in Spielzoom zz 16:
  - DPR 2 mit `&schaerfe=2`: Stadt, Wald, Felder und Ufer sind zu 100 % Vielfache von 5 Bildpunkten. Der kleinste häufige Lauf ist überall 5.
  - DPR 1 ohne Schalter (Standard): überall 3.
- Gebäude und Landschaft haben also dieselbe Pixelgrösse.
- Speicher wie Block 1 (siehe Punkt 8).

**18 – ja.** `docs/assets/runde12/stadt_vergleich3.png` zeigt Runde 3, Runde 11 und neu, oben zz 16, unten zz 8. Es kam mit Commit `a564a89` um 19:17:56 auf den Branch (`origin` enthält ihn). Das war 19 Minuten nach dem Ende von Block 2 (18:58:47), also innerhalb von 45 Minuten. Die Beschriftung lautet jetzt richtig «oben: näher (zz 16), unten: weiter weg (zz 8)».

## Ergebnis
Ja: 1, 2, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14 (knapp), 15, 16, 17, 18.
Nein: 3 (Kacheln im späten Spiel 42–46 MB statt höchstens 32) und 8 (CPU 1×: 22–26 statt höchstens 10 von 360; CPU 4× und Speicher erfüllt).

Bereit für main aus Sicht des Prüfers: ja, mit den zwei offenen Punkten.
- Alles ist besser als vor Runde 12: Heap 525 → 408 MB, alle Prozesse 1466 → 1183 MB, über 33 ms 34 → 22–26, CPU 4× Median 66.6 → 33.3 ms.
- `schnell`, `det`, `det lang` und `pixgleich` sind grün.
- 3 und 8 stehen in `doku/leistung.md` als offen.
