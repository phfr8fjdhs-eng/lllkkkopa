# Runde 13, Block 1: Prüfung 2

Geprüft: Commit 61675cc (Worktree, schon gebaut, `build/pixel.html`). Seit Prüfung 1 (5d66226) geändert: `upMax` 2 statt 3, harte Grenze `S.capMB * SCRF` (Bildschirmfläche in Gerätepixeln / (1280 × 760), 1 bis 4), Küste weit weg (`coastFar`). Alle Browser-Läufe nacheinander, nie zwei Browser gleichzeitig, 4 Kerne, SwiftShader, sonst nichts im Hintergrund (vorher mit `ps` geprüft). Zum Vergleich Runde 12 (1560d46, eigener gebauter Worktree) in derselben Umgebung. Nichts in `src/` geändert, nichts committet.

## Messungen

| Messung | Ergebnis | Ziel bzw. Runde 12 | erfüllt |
| --- | --- | --- | --- |
| `node test/speicher.js 1`, Lauf 1 | Abstand Median 16.7 ms, 95 % 16.8, max 33.4, **über 33 ms: 1** | höchstens 10 von 360 | ja |
| `node test/speicher.js 1`, Lauf 2 | Abstand Median 16.7 ms, 95 % 16.8, max 33.4, **über 33 ms: 4** | höchstens 10 von 360 | ja |
| `node test/speicher.js 4` | **Abstand Median 16.7 ms**, 95 % 33.4, max 66.7, über 33 ms: 16 | Median höchstens 33 ms | ja |
| Heap nach dem Zoom (alle drei Läufe) | 408 MB | 408 MB | ja |
| Kacheln in `speicher.js` (weit / mittel / nah / spiel / nach Zoom) | 13 / 29 / 29 / 30 / 29 MB; 13 / 29 / 32 / 32 / 30 MB; 7 / 23 / 29 / 31 / 30 MB (4×) | höchstens 32 MB | ja |
| hochgeladen · zurückgehalten · abgelehnte Kacheln (`speicher.js`) | 255 · 1939 · 0; 270 · 2923 · 1681; 372 · 1476 · 0 (4×) | – | – |
| `node test/prozesse.js` (DPR 1) | **alle Prozesse 1184 MB**, Kachel-Worker 42 und 41 MB, Kacheln 32 MB | 1183 MB, 42 MB | ja (Runde 12 im selben Container: 1185 MB, 43 / 43 MB) |
| `prozesse.js` bei DPR 2 (`deviceScaleFactor 2`, `&schaerfe=2`) | alle Prozesse 1306 MB, Kachel-Worker 41 / 40 MB, Kacheln 42 MB, abgelehnt 0 | Runde 12 bei DPR 2: 1305 MB, 40 / 40 MB, Kacheln 35 MB | ja |
| spätes Spiel (`PHASE=spaet test/pixshot.js`, DPR 1), Kacheln weit / mittel / spiel / nah | 32 / 32 / 32 / 29 MB | höchstens 32 MB | ja |
| spätes Spiel, DPR 2, `&schaerfe=2`, Kacheln weit / mittel / spiel / nah | 38 / 70 / 52 / 45 MB (Grenze dort 128 MB) | – | siehe Punkt 1 |
| spätes Spiel, DPR 2, alle Prozesse (eigenes Skript, 7 Zoomschritte), höchster Wert, 2 Läufe | Runde 13: 1262 und 1242 MB; Runde 12: 1232 und 1295 MB | nicht über Runde 12 | ja (im Rauschen) |
| Zählung Uploads (eigenes Skript, 4139 und 4099 Bilder, DPR 1) | höchstens **2** neue Kachelbilder pro Bild, 0 Bilder über `upMax` | `upMax` 2 | ja |

Skripte im Scratchpad (nicht eingecheckt), Ordner `/tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p2/`:
- `prozesse_dpr.js`: `test/prozesse.js` mit `DPR=` und `Q=`, gibt dazu `denied`, `dpr`, `cw`, `ch` aus.
- `spaet_pss.js`: spätes Spiel wie `test/speicher.js` (`?worker=0`, nach Ticks, Städte um die Alpen), Zoom 1.5, 3, 8, 16, 3, 1.5, 16 je 8 s, nach jedem Schritt PSS aller Prozesse und Kacheln.
- `upbudget2.js`: das Zählskript aus Prüfung 1 (fängt `WebGL2RenderingContext.prototype.texImage2D` ab, zählt pro Aufruf von `PW.glFrame`), dazu ein Abschnitt «pan» (12 Sprünge weg von der Heimat bei Zoom 8 und 16, je 2.5 s, dann zurück) und alle Texturen pro Bild.
- `pixel_inst.html`: Kopie von `build/pixel.html` mit Zählern in `admit` (verdrängte Kacheln nach Art, abgelehnte Aufträge, grösste Belegung nach einem Auftrag). Sonst unverändert.

## 1. Kacheln im späten Spiel höchstens 32 MB, Kacheln im Bild weichen der gröberen Stufe, Heimkacheln zuletzt: ja

Zahlen (DPR 1, 1280 × 760, also `SCRF` = 1):
- Spätes Spiel (`pixshot.js`): 32 / 32 / 32 / 29 MB. `speicher.js`: höchstens 32 MB. `prozesse.js`: 32 MB.
- Lauf mit Zählern (`pixel_inst.html`, 2 Läufe): Grenze `cap` = 32.0 MB, grösste Belegung nach einem Auftrag 31.996 MB, `PW.stats.bytes` pro Bild höchstens 32.0 MB. Es wurde eng: 284 bzw. 291 Kacheln verdrängt, davon 24 bzw. 26 Kacheln im Bild und 225 bzw. 231 grobe (Stufe 2 und mehr). 37 824 bzw. 38 612 Aufträge abgelehnt; dort steht die gröbere Stufe ein. **Keine Heimkachel verdrängt** (0 von 291), auch nicht in den 12 Sprüngen weg von der Heimat. Jede Kachel im Bild wich nur einem Auftrag, der selbst im Bild lag und näher an der Mitte war (0 Fälle «im Bild für einen Auftrag ausserhalb»).

Code (`src/06j_pixworld.js`):
- `rankOf` (Zeile 86): Kachel im Bild = Abstand zur Mitte (`t.pr`), grobe nicht gebrauchte 200+, feine nicht gebrauchte 1000+; Heimkachel `r - 1e6`.
- `admit` (Zeile 100 bis 123): Grenze `S.capMB * SCRF * 1048576` (Zeile 103). Opfer aus allen Kacheln ausser der gröbsten Stufe `TOP` und laufenden Aufträgen (Zeile 109), also auch Kacheln im Bild, schlechtester Rang zuerst. Abbruch bei `v[0] <= jr + 1.5` (Zeile 115): eine Heimkachel weicht nur einer wichtigeren Heimkachel. Reicht der Platz nicht: `denied`, Auftrag nicht gestartet (Zeile 116), im Bild zeichnet `coarser` die gröbere Stufe.
- `evict` (Zeile 137 bis 148): nimmt nie Heimkacheln (`!HOMEK.has(key)`, Zeile 143).
- `SCRF` (Zeile 99, gesetzt in `PW.draw` Zeile 1103): `max(1, min(4, cw · ch · dpr² / (1280 · 760)))`. Bei der vereinbarten Messung 1280 × 760, DPR 1 ist das genau 1, die Grenze bleibt 32 MB (im Lauf mit Zählern bestätigt: `capMB` 32).

Zu DPR 2 (`SCRF` = 4, Grenze 128 MB): Die Kacheln steigen im späten Spiel bis 70 MB (`pixshot.js`) bzw. 104 MB (`spaet_pss.js`, zweites Mal mittel), wie in Runde 12 (dort ohne harte Grenze 102 MB im selben Schritt). Abgelehnt: 0. Der Speicher aller Prozesse liegt nicht über Runde 12: `prozesse.js` 1306 gegen 1305 MB; im späten Spiel höchster Wert 1262 und 1242 MB gegen 1232 und 1295 MB, am Schluss 1190 und 1209 gegen 1213 und 1214 MB. Die Läufe derselben Version schwanken um bis 60 MB. Das ist mit Punkt 1 vereinbar: Bei der vereinbarten Messung bleibt es bei 32 MB, und bei DPR 2 steigt der Speicher aller Prozesse nicht. Bei DPR 2 greift die Grenze praktisch nicht mehr (104 von 128 MB); sie verhindert dort nur ein Wachsen über Runde 12 hinaus.

## 2. Festes Budget für Texturen pro Bild (2 bis 4): ja

Code:
- `upMax: 2` in `G.PIX_STYLE` (`src/06c_pixel.js` Zeile 244).
- `PW.glFrame` setzt `GLX.upLeft = S.upMax` einmal pro Bild (`src/06j_pixworld.js` Zeile 1418).
- `glTake` (Zeile 1471 bis 1478): Eine Textur, die schon da ist, ist frei. Eine neue nur, solange `GLX.upLeft > 0`, sonst `held++` und false.
- Verwendet für jede Kachel im Bild (Zeile 1154 bis 1155; ohne Freigabe zeichnet `coarser` die gröbere Stufe) und für die Stellvertreter in `coarser` (Zeile 1287, ausser der gröbsten Stufe `TOP`).

Zählung (`upbudget2.js`, DPR 1, Grafikkarte an):

| Abschnitt | Bilder | neue Kachelbilder pro Bild, max | Bilder mit 0 / 1 / 2 | zurückgehalten |
| --- | --- | --- | --- | --- |
| weit | 162 | 1 | 150 / 12 / 0 | 780 |
| mittel | 213 | 2 | 195 / 1 / 17 | 304 |
| nah | 180 | 2 | 167 / 4 / 9 | 51 |
| spiel | 238 | 0 | 238 / 0 / 0 | 0 |
| Sprung weit | 223 | 1 | 211 / 12 / 0 | 780 |
| Sprung spiel | 237 | 0 | 237 / 0 / 0 | 0 |
| pan (12 Sprünge weg von der Heimat) | 1685 | 2 | 1625 / 46 / 14 | 20 |
| Zoom 1 bis 3 | 720 | 2 | 701 / 2 / 17 | 289 |

Gesamt 4099 Bilder (Lauf 1: 4139): höchstens 2 neue Kachelbilder pro Bild, auch mit der gröbsten Stufe. 0 Bilder über `upMax`, 203 Kachelbilder hochgeladen, 3004 Mal auf das nächste Bild verschoben.

**Einschränkung:** Die Teile der nahen Stufe (`PARTS`, Stücke bis 32 × 32 Felder, Zeile 1187 bis 1197) gehen mit `drawImage` ohne `glTake` auf die Grafikkarte. Dasselbe gilt für Überlagerungen und Nebel. In beiden Läufen gab es beim Sprung auf «nah» ein Bild mit **24 Teilen** (zusammen 0.5 Mpx, dazu 2 Kachelbilder und 1 Überlagerung, also 27 Texturen). Der Abstand zum nächsten Bild war 50 ms. Sonst lagen höchstens 9 Texturen in einem Bild. 4054 von 4099 Bildern hatten höchstens 2 Texturen, 9 Bilder mehr als 4. Der Auftrag nennt das Budget in Kacheln («z. B. 2 bis 4 Kacheln»), und das hält. Wer es auf alle Texturen ausdehnen will: die Teile in Zeile 1189 ebenfalls über `glTake` führen (ein Teil ohne Freigabe zeigt die gröbere Stufe wie eine Kachel), oder Teile nach Pixeln anrechnen. Für Punkt 3 war das nicht nötig: Der Sprung liegt nicht im Zoom der 360 Bilder.

## 3. 1× höchstens 10 von 360 über 33 ms, CPU 4× Median nicht schlechter als 33 ms, Speicher nicht über Runde 12: ja

- 1×: **1 und 4** von 360 Bildern über 33 ms (Ziel höchstens 10; Prüfung 1: 12 und 12).
- CPU 4×: Median **16.7 ms** (Ziel höchstens 33 ms), 95 % 33.4 ms, 16 von 360 über 33 ms.
- Heap nach dem Zoom **408 MB** in allen drei Läufen (Runde 12: 408).
- Alle Prozesse **1184 MB** (Runde 12: 1183; Runde 12 im selben Container in diesem Lauf: 1185), Kachel-Worker **42 und 41 MB** (Runde 12: 42). Die Abweichung von 1 MB liegt weit im Rauschen (Prüfung 1: dieselbe Version 1075 bis 1187 MB).
- Bei DPR 2 ebenfalls nicht höher als Runde 12 (siehe Punkt 1).

Die Küste weit weg (`coastFar`) kostet im Kachel-Worker etwas mehr Zeit. In den Zahlen sieht man das nicht: Die Bilder über 33 ms gingen gegenüber Prüfung 1 zurück, und der Speicher der Kachel-Worker blieb gleich.
