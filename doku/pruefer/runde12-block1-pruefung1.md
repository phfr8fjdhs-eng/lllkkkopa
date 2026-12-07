# Runde 12, Block 1 «Speicher wirklich senken»: Prüfung 1
Geprüft: Commit `89e954b`, sauber exportiert und neu gebaut (gleich wie `build/pixel.html` im Commit). Während der Prüfung baute die Hauptsitzung schon an Block 2 (`build/` ab 18:09 geändert); alle Zahlen unten stammen vom Stand `89e954b`. Vorher: `build/pixel.html` aus `b393865`. Headless, SwiftShader, 4 Kerne. Nichts am Code geändert.

| Punkt | Erfüllt |
| --- | --- |
| 1 Wo die 100 MB liegen | ja |
| 2 Heap ≤ 470 MB | ja |
| 3 Kacheln ≤ 32 MB, nur Textur | ja in der vereinbarten Messung, nein im späten Spiel |
| 4 Kachel-Worker ohne volle Kopie | ja |
| 5 Spiel und andere Versionen gleich | ja |

**1 – ja.** Liste in `doku/leistung.md` («Runde 12», Block 1, Punkt 1). Plausibel, nachgerechnet: Erde 5600 × 2902 = 16.25 Mio. Felder. `taken` Int32 = 62 MiB, `isle` Uint8 = 15.5 MiB, `View.base`/`View.px` Uint32 je 62 MiB. Selbst gemessen mit `test/prozesse.js` (Spiel im Worker): Spiel-Worker Pixel 323 MB, klassisch 243 MB. Die 80 MB Unterschied passen zu `taken` + `isle`. Die Seite sank von 361 auf 243 MB. Das passt zur verkleinerten flachen Karte (2 × 58 MB). Den Schnappschuss selbst habe ich nicht wiederholt.

**2 – ja.** `node test/speicher.js 1`: `nachZoom Heap 406 MB` (weit 403, mittel 405, nah 406). Ziel 470, vorher 525. Ort: `View.lf`, `lowOf` in `src/06_view.js`.

**3 – ja in der vereinbarten Messung, nein im späten Spiel.**
- `speicher.js`: Kacheln 11 / 30 / 29 / 28 / 28 MB (weit … nachZoom). `prozesse.js`: 31 MB.
- Im Code ja: `src/06j_pixworld.js:1317–1325` (`glKeep`). Nach `texImage2D` tritt ein Platzhalter an die Stelle des Bitmaps, dann folgt `img.close()`. `store` merkt nur ImageBitmaps vor (`:122`). Die Überlagerung behält ihr Bild nur auf Kacheln mit Bahn (`:358`). Gezählt werden 9 bzw. 13 Byte pro Kunstpixel (`:121`), also Textur, Maske und Überlagerung.
- Aber: Im späten Spiel (`PHASE=spaet node test/pixshot.js erde`, DPR 1) zeigt `PW.stats.bytes` 35–40 MB bei mittel und 44, 56 und 69 MB bei nah (drei Läufe). Die Doku nennt «nah bis 38 MB mit DPR 2».
- Grund, mit Auszählung des Caches: Nach dem Zoom gelten alle Kacheln als «im letzten Bild gesehen». `evict` (`:78`) verdrängt darum keine. Bei nah sind es 35 Kacheln der Stufe 0 (22 davon mit Bahn, zu 13 Byte; 40 + 17 MB). Dazu kommen die Heimkacheln aus `prewarm` (`:836–854`: 3 × 3 nah, 5 × 5 mittel, je eine pro Stadt), die jedes Bild als gesehen gelten.
- Die Grenze 30 MB hält also nur, solange Ansicht und Heimkacheln zusammen darunter liegen.

**4 – ja.** `node test/prozesse.js build/pixel.html 40`: Worker 2 und 3 je **42 MB**, vorher (`b393865`, gleiche Messung) je **88 MB**. Ort: `G.PixMap.packMsg` und `Source.pk` (`src/06h_pixmap.js:1339–1357`): ein Uint16 pro Feld statt 5 Byte. `BMAX = 640` begrenzt die Blöcke (`:1490`, `:1622`). Alle Prozesse: 1173 MB, vorher 1476, klassisch 1123.

**5 – ja.** `node test/det.js`: «checksum differences: 0». `node test/det.js lang`: 0. `node test/pixgleich.js <main>`: «alles gleich». Szenen 160, 150, 161 und 140 sind gleich bis aufs Pixel. Level 3 weicht bei 650 bzw. 714 Pixeln ab (0.1 %, unter der Schwelle von 0.2 %). Das kommt von der Bewegung: Der Wert wechselt von Lauf zu Lauf.

**Bild – Landschaft gleich.** `PHASE=spaet WAIT=7000 node test/pixshot.js erde` gegen `docs/assets/runde11/runde11/spaet/erde_mittel.png` (Spielzeit 3:24):
- 74 % der Pixel sind gleich, nur 0.9 % weichen um mehr als 16 ab.
- Wald, Felder, Flüsse, Relief und Schnee sind gleich. Unterschiede gibt es nur bei Länderfarben und Kreisen (Spielstand). Bild: `doku/pruefer/bilder-r12b1/erde_mittel_r11_links_b1_rechts.png` (links Runde 11, rechts Block 1).
- Hinweis: Einer von drei Läufen zeigte nach 7 s bei mittel noch die grobe Übersicht. Mit dem alten Stand `b393865` zeigte ein Lauf sogar die flache Karte. Das liegt an der Zeit in dieser Umgebung, nicht an Block 1.
