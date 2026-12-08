# Runde 13, Block 1: Prüfung 1

Geprüft: Stand 5d66226 (Zweig claude/pixel-songs-of-conquest-2vy6wu), in einem eigenen Worktree neu gebaut. Der Bau stimmt mit dem eingecheckten `build/pixel.html` überein (`git status` leer nach `python3 tools/build.py`). Alle Browser-Tests liefen nacheinander, 4 Kerne, SwiftShader, kein anderer Browser-Test lief gleichzeitig (Prozessliste während CPU 4× alle 5 s geprüft).

| Punkt | Ergebnis | wichtigste Zahl |
| --- | --- | --- |
| 1. Kacheln im späten Spiel höchstens 32 MB, Heimkacheln zuletzt | ja | 23 / 32 / 31 MB (mittel / spiel / nah) |
| 2. Upload-Budget pro Bild | ja | höchstens 3 neue Kachelbilder pro Bild bei `upMax` 3, in 2148 Bildern nie mehr |
| 3. Zoom 1× höchstens 10 von 360 über 33 ms, CPU 4×, Speicher | nein | 12 und 12 von 360 über 33 ms (Ziel höchstens 10) |

## Punkt 1: ja

Messung: `PHASE=spaet DPR=2 WAIT=10000 Q='&schaerfe=2' NAMES=mittel,spiel,nah node test/pixshot.js erde <ordner> 3,8,16`

```
erde mittel zz 3 Bild 5.9 ms 468 MB, Kacheln 711 / 23 MB
erde spiel zz 8 Bild 2.6 ms 468 MB, Kacheln 703 / 32 MB
erde nah zz 16 Bild 2.6 ms 468 MB, Kacheln 703 / 31 MB
```

Vorher (Runde 12): 4 / 48 / 41 MB. Jetzt bleibt jede Stufe bei höchstens 32 MB.

Bilder (DPR 2, schaerfe 2): alle drei sind brauchbar. Es gibt keinen leeren Fleck und keine durchscheinende flache Karte. Stadt, Fabrik, Gleise, Felder und Wald sind bei spiel und nah scharf.
- `docs/assets/runde13/pruefung/p1_spaet_mittel.png`
- `docs/assets/runde13/pruefung/p1_spaet_spiel.png`
- `docs/assets/runde13/pruefung/p1_spaet_nah.png`

Code (`src/06j_pixworld.js`):
- `admit` (Zeile 94 bis 117): Vor jedem Auftrag wird `usedBytes()` (Kacheln, Teile, laufende Aufträge) gegen `S.capMB` (32, `src/06c_pixel.js` Zeile 244) geprüft. Wird die Grenze überschritten, kommen Opfer aus `VICT` in Frage, schlechtester Rang zuerst. Das gilt auch für Kacheln im Bild (Rang `t.pr` = Abstand zur Mitte). Ist nicht genug Platz frei, wird der Auftrag abgelehnt (`denied`), und die gröbere Stufe steht an seiner Stelle (`coarser`, Zeile 1153).
- `rankOf` (Zeile 86): Eine Heimkachel bekommt `r - 1e6`. In `admit` bricht die Opferliste bei `v[0] <= jr + 1.5` ab. Deshalb weicht eine Heimkachel nie für einen Auftrag ausserhalb von `HOMEK`, sondern nur für eine wichtigere Heimkachel. Heimkacheln weichen also zuletzt.
- `evict` (Zeile 131 bis 143) schliesst `HOMEK` ganz aus (`!HOMEK.has(key)`), ebenso Kacheln im Bild (`t.seen < FRAME`) und grobe Stufen (`t.lv < 2`).
- Die gröbste Stufe (`TOP` = 6) weicht nie (`c.lv !== TOP`). Damit bleibt immer ein Ersatz.

## Punkt 2: ja

Eigenes Playwright-Skript (Aufbau wie `test/speicher.js`: gleiches spätes Spiel, gleiche Kamerasprünge weit, mittel, nah und spiel, je 4 s, dazu Sprünge weit und spiel, danach 3 Zooms × 120 Bilder von 1.5 bis 16 und zurück, jeweils 1.5 s Pause danach). Es umhüllt `WebGL2RenderingContext.prototype.texImage2D` und ordnet jeden Upload nach seiner Quelle ein: `__f === 'cv'` ist ein Kachelbild, aufgeteilt nach Stufe 0 bis 5 und Stufe 6, `__f === 'ov'` ist eine Überlagerung, eine `ImageBitmap` ohne `__f` ist ein Teil oder eine Überlagerung mit Strassen. Gezählt wird pro Bild, getrennt bei jedem Aufruf von `G.PixWorld.glFrame`. Skript: `/tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/skript/upbudget.js` (nicht eingecheckt).

Ergebnis (2148 Bilder, Grafikkarte an, `upMax` 3):

| Abschnitt | Bilder | neue Kachelbilder pro Bild, max | Bilder mit 0 / 1 / 2 / 3 Kachelbildern | zurückgehalten (`held`) | alle Texturen pro Bild, max |
| --- | --- | --- | --- | --- | --- |
| weit | 96 | 1 (+1 Stufe 6) | 84 / 12 / 0 / 0 | 768 | 6 |
| mittel | 212 | 2 | 206 / 0 / 6 / 0 | 116 | 2 |
| nah | 188 | 3 | 183 / 0 / 0 / 5 | 60 | 5 |
| spiel | 220 | 1 | 218 / 2 / 0 / 0 | 0 | 4 |
| Sprung weit | 214 | 1 | 206 / 8 / 0 / 0 | 294 | 4 |
| Sprung spiel | 234 | 0 | 234 / 0 / 0 / 0 | 0 | 3 |
| Zoom 1 | 240 | 3 | 236 / 1 / 0 / 3 | 4 | 4 |
| Zoom 2 | 241 | 3 | 229 / 0 / 1 / 11 | 187 | 4 |
| Zoom 3 | 240 | 0 | 240 / 0 / 0 / 0 | 0 | 4 |
| nach den Zooms | 262 | 1 | 259 / 3 / 0 / 0 | 75 | 2 |

Gesamt: höchstens 3 neue Kachelbilder pro Bild, kein Bild über `upMax`, 97 Kachelbilder hochgeladen, 1504 Mal eine Kachel auf das nächste Bild verschoben. Auch mit der gröbsten Stufe 6 (sie läuft nicht durch `glTake`, `coarser` Zeile 1258) waren es höchstens 3. Das Budget greift also, und der Rest kommt in den folgenden Bildern.

Nicht im Budget sind Überlagerungen, Teile und Nebel. Mit ihnen kamen höchstens 6 Texturen in einem Bild, beim ersten Sprung auf weit (1 Kachel, 1 Stufe 6, 4 Überlagerungen). Der Auftrag verlangt das Budget für Kacheln, das ist erfüllt.

Code: `glTake` (`src/06j_pixworld.js` Zeile 1442 bis 1448) gibt eine neue Textur nur frei, solange `GLX.upLeft > 0`. Sonst zählt es `held` und meldet false, und die Kachel zeigt die gröbere Stufe (Zeile 1125 bis 1126). `GLX.upLeft = S.upMax` wird einmal pro Bild in `PW.glFrame` gesetzt (Zeile 1389). `upMax: 3` steht in `G.PIX_STYLE` (`src/06c_pixel.js` Zeile 244).

## Punkt 3: nein

| Messung | Ergebnis | Ziel bzw. Runde 12 | erfüllt |
| --- | --- | --- | --- |
| `node test/speicher.js`, Lauf 1 | Abstand Median 16.7 ms, 95 % 33.3 ms, **über 33 ms: 12** | höchstens 10 | nein |
| `node test/speicher.js`, Lauf 2 | Abstand Median 16.7 ms, 95 % 33.3 ms, **über 33 ms: 12** | höchstens 10 | nein |
| `node test/speicher.js 4` | Abstand Median 16.8 ms, 95 % 66.7 ms, über 33 ms: 90 | Median höchstens 33 ms | ja |
| Heap nach Zoom (alle drei Läufe) | 408 MB | 408 MB | ja |
| Kacheln (speicher.js, nach Zoom) | 27 bis 29 MB | 30 MB | ja |
| `node test/prozesse.js`, alle Prozesse | 1187 MB (Kachel-Worker 42 und 41 MB) | 1183 MB, 42 MB | knapp nicht, im Rauschen (siehe unten) |

Zum Vergleich habe ich in derselben Umgebung zusätzlich gemessen:
- `test/speicher.js` auf dem Stand von Runde 12 (1560d46): 32 von 360 über 33 ms (Runde 12 gab 36 an). Block 1 bringt hier eine deutliche Verbesserung (32 auf 12), aber nicht auf höchstens 10. Der Entwickler hat 6 und 9 gemessen; ich habe in zwei Läufen zweimal 12 gemessen.
- `test/prozesse.js` ein zweites Mal auf 5d66226: 1075 MB (Kachel-Worker 42 / 42 MB). Auf 1560d46: 1105 MB (41 / 41 MB). Dieselbe Version schwankt also um über 100 MB. Die 1187 MB des vorgeschriebenen Laufs liegen 4 MB über 1183, das ist kein echter Anstieg. Gegen Runde 12 in derselben Umgebung (1105) ist der Speicher nicht höher. Der Teil «Speicher» von Punkt 3 gilt darum als erfüllt.

Punkt 3 ist nicht erfüllt, weil der Zoom bei 1× in beiden vorgeschriebenen Läufen 12 statt höchstens 10 Bilder über 33 ms hatte. CPU 4× und Speicher sind in Ordnung.
