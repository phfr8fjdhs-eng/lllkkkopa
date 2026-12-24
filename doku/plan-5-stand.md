# Tafel Plan 5: wer macht was

Kurze Tafel zu `doku/plan-5-leistung.md` (Abschnitt 3). **Vor jeder Arbeit lesen, vor jedem Push neu holen und nachführen.** Status ist genau eines von: `frei`, `reserviert`, `in Arbeit`, `zur Prüfung`, `auf main`, `gestoppt`.

Bis Schwanasa zustimmt, liegt diese Tafel auf dem Branch `plan5/tafel`, und alle pushen dorthin.

**Zurückbauen:** Jeder Schritt liegt auf einem eigenen Branch `plan5/<schritt>-<wort>`. Bis Schritt 1.7 liegt jede Änderung am Spiel hinter dem Schalter `opts.zellen` (aus = bitgenau wie vorher, Prüfsumme). Ein Schritt auf `main` wird mit `git revert` des Merge-Commits wieder entfernt.

**Sammel-Branch `plan5/zellen`** (seit 17.12.2026): Hier entsteht der ganze Umbau, neben `main`. Auf `main` wird normal weitergespielt und weiterentwickelt. `main` wird regelmässig (mindestens einmal am Tag) in `plan5/zellen` geholt (`git merge origin/main`), damit neue Änderungen am Spiel sofort auch im Umbau sind. Einzelne Schritte können weiter eigene Branches haben, die in `plan5/zellen` landen. Nach `main` geht `plan5/zellen` erst mit OK von Schwanasa, und auch dann nur hinter dem Schalter `opts.zellen`.

## Schritte

| Schritt | Status | Wer (Mensch / Sitzung) | Branch | Gesperrte Stellen | Seit | Notiz |
| --- | --- | --- | --- | --- | --- | --- |
| 0.1 Plan + Tafel | zur Prüfung | Blackout / Sitzung 17.12. | `plan5/tafel` | nur `doku/plan-5-*.md`, Zeile in `CLAUDE.md` | 17.12. | Lenno und Blackout einverstanden, Schwanasa fehlt |
| 0.2 Budget-Test | zur Prüfung | Blackout / Sitzung 17.12. | `plan5/0-2-budget` | nur neue Dateien `test/budget.js`, `test/budget-grenzen.json`, Eintrag in `test/schnell.js` | 17.12. | fertig: 3 Läufe, Streuung bekannt, in `schnell.js`; Zahlen in `leistung.md`. Teil B (Browser) = Messplan 0.3 |
| 0.3 GPU-Messung | in Arbeit | Lenno (PC) | – | nichts (nur Messen) | 16.12. | Mac Studio gemessen (siehe Messwerte). Minute 30 (17.12., Container, `test/minute30.js`): das Fenster «Niederlage» ist es nicht (Pixel-Version ohne Unschärfe, mit und ohne Fenster gleich), Profil in `leistung.md`. Nachmessen auf Lennos PC: Blackout verzichtet (17.12.) |
| 1.0 Neu aufsetzen | zur Prüfung | Blackout / Sitzung 17.12. (Claude) | `plan5/1-0-basis` → `plan5/zellen` | – | 17.12. | fertig, in `plan5/zellen` gemergt: Schalter `opts.zellen` (auch Pixel, `?zellen=1`), `G.CELL`, `cellExtra` auf `paceOf`/`capOf` (`cap -= kc`), `markDirty` in `conquer`, weiche Anzeige in `06b_gl.js` (Konstanten aus `G.CELL`), Szene 300. Ohne Schalter gleich: `stress` (4 Prüfsummen), `det`, `det lang`, `det arsenal`, `posture`. Grün: `schnell.js`, `neu.js 300`, `gl.js`, `worker.js welt` (normal, Pixel, `MODUS=lang ZELLEN=1`, Pixel `ZELLEN=1`), `pixel.js`, `pixmap.js`, `pixgleich.js`. Schon vorher rot (auch auf dem Stand vor 1.0): `HTML=build/pixel.html ui.js` («Bot erobert, Gold 6825»), `pixleistung.js` (hängt beim Laden der Erde mit `?worker=0`, über 15 min). Bild Pixel-Version Szene 300: Land wird erobert und erscheint |
| 1.1 Zellschicht | zur Prüfung | Blackout / Sitzung 17.12. (Claude) | `plan5/1-1-zellschicht` → `plan5/zellen` | neu `G.cellLayer` in `src/01_map.js`, neue Zahlen `G.LANG.cellRiver`, `cellDefMax`; neu `test/zellen.js` | 17.12. | Entscheid: Raster heisst `map.cW` × `map.cH` (`game.CW` ist schon das Raster der Aufstellung, 16 × 16). Gerechnet nur, wenn der Schalter an ist (im Spiel beim Start, im Worker selbst), nicht bei jedem Laden: Klassisch und Rohstoffe laden gleich schnell, `G.mapPack` bleibt gleich. Fertig, in `plan5/zellen` gemergt (mit `main` vom 17.12., Szenen 236/237). `test/zellen.js` grün: Erde 1.0 s, 7.8 MB, 5 von 5 Pässen offen; in `schnell.js`. Prüfsummen ohne Schalter gleich wie `main` |
| 1.2 Besitz pro Zelle | zur Prüfung | Blackout / Sitzung 17.12. (Claude) | `plan5/1-2-besitz` → `plan5/zellen` | – | 17.12. | fertig, gemergt. `takeCell`, `cOwner`, `checkCells`; alle Aufrufer von `conquer`/`relinquish` gehen mit Schalter über die Zelle. Tempo (`kampf.js zellen`): freies Land −3.0 / +1.7 %, gegen Reich −3.8 / +0.4 %. Entscheide: (1) auf freiem Land war die Front aus Zellen 8 bis 13 % länger und damit schneller; neue Zahl `G.LANG.cellFront = 0.9` (Umrechnung, keine Spielregel). (2) `cOwner` schon jetzt in `SKIP_GAME` (sonst ginge jeder Tick 0.5 MB hinüber). (3) `cellsHeld` liest die Felder statt `cOwner`, damit die Seite fragen kann. (4) Inselgrösse mit einer Suche bis 400 Felder statt einer Tabelle (die kostete 45 MB). (5) Eine Stadt, die eine Bombe übersteht, behält ihre Zelle. `isleMass` 400 bleibt vorläufig, Lenno entscheidet. Grün: schnell.js (mit `det zellen`, `kampf zellen`), Prüfsummen ohne Schalter gleich, mit Schalter lang/pfeile/posture/fuzz/neu, worker.js Pixel und lang mit `ZELLEN=1`, pixel/pixmap/pixgleich |
| 1.3 Eroberung, Grenzen, Kessel | zur Prüfung | Blackout / Sitzung 17.12. (Claude) | `plan5/1-3-front` → `plan5/zellen` | – | 17.12. | Stopp-Punkt 2 nicht erreicht: Tick mit Zellen −21 % statt mindestens −30 % (`budget.js` voll, zwei Läufe: 9.01 → 7.16 ms, 9.91 → 7.79 ms). Eroberung halbiert (2.8 → 1.3 ms, Ziel aus dem Plan erfüllt), aber Dichte (≈3 ms) und Bots (≈2 ms) sind unverändert, die kommen erst in 1.4. Gebaut: Gelände pro Zelle (`cSpd`, `cDef`, `cRiv`), abgeschnittene Teile und Kessel über Zellen; Tempo in 5 %; alle Tests grün ausser `pingpong.js` mit Zellen: 1 Fall in 16 Spielen (Serbien knapp über `capFrom`, kein Ping-Pong), ohne Zellen 0 in 16. Entscheid offen für die Menschen: 1.4 trotzdem machen (der Plan schätzt dort 3 bis 5 ms), oder Plan 5 hier lassen. Ausprobiert und verworfen: ein Feld pro Zelle in der Warteschlange (kein Gewinn) Nachtrag 17.12.: Blackout lässt weitermachen («danach mach weiter, wenn nichts mehr offen ist»). Ping-Pong gelöst mit neuer Regel `G.LANG.lossMax` = 20 % pro Sekunde für alle Angriffe zusammen (Wunsch Blackout, eigener PR #51 auf `main`, Szene 238), hier mitgemergt: `pingpong.js` mit Zellen 0 Fälle in 16 Spielen pro Kampfsystem. Prüfsummen ohne Schalter gleich wie der PR-Stand. In `plan5/zellen` gemergt |
| 1.4 Bots, Dichte | zur Prüfung | Blackout / Sitzung 17.12. (Claude) | `plan5/1-4-bots` → `plan5/zellen` | – | 17.12. | gemergt. Bots: `boatPlan` über Zellen (`boatDst`), Bots 1.6–2.2 → 0.8–1.0 ms. Dichte nicht umgebaut: rechnet auf dem Raster der Aufstellung (16 × 16), mit Zellen nicht billiger; ein Umbau wäre eine Regeländerung. Tick gepaart −32 % / −29 % (11.31 → 7.68, 12.18 → 8.64 ms, Rechner langsamer als vorhin). Schätzung 3–5 ms widerlegt. `worker.js` mit Zellen einmal wackelig (Reich bleibt bei 30 Feldern; kam auch ohne Zellen schon vor), beim zweiten Lauf grün. Szene der Ping-Pong-Regel ist jetzt 239 (238 auf `main` vergeben) |
| 1.5 Anzeige | zur Prüfung | Blackout / Sitzung 17.12. (Claude) | `plan5/1-5-anzeige` → `plan5/zellen` | – | 17.12. | gemergt. Pixel: Überlagerung rundet über Zellen (`m.cell`), nah runde Bögen statt Treppen, mittel und weit wie ohne Schalter (Bilder nah/mittel/weit gemacht). Normal: Welle 0.2 bis 1 s nach Tempo der Front. Ohne Schalter bitgenau gleich, Überlagerung dabei 40 → 28 ms pro Kachel; mit Schalter 54 ms (im Worker der Kacheln). Schübe (`test/schuebe.js`): Ziel 0.3 nicht erreicht, mit jeder Welle 0.7 bis 0.95; die Schübe macht die Simulation (Stücke im Takt der Ticks, Angriffe laufen an und aus), nicht die Anzeige. **Offen für die Menschen:** Lenno spielt es und sagt, ob es gleichmässig wirkt; Plan 2 (Sicht) weiss, dass `overlay` jetzt `m.cell` kennt (nur mit Schalter). Budget nach 1.5: 13.54 → 8.50 ms (−37 %, Rechner gerade langsam). Ping-Pong-Szene jetzt 240 (239 auf `main` vergeben) |
| 1.6 Spiegel | zur Prüfung | Blackout / Sitzung 17.12. (Claude) | `plan5/1-6-spiegel` → `plan5/zellen` | – | 17.12. | gemergt. Geänderte Zellen gehen als Zelle und Besitzer (`msg.cells`), Spiegel gleich (`worker.js` ohne und mit Schalter, Pixel und Lang; `budget.js` mit `TEILE=1`: 0 Felder anders). **«Fertig, wenn» nicht erreicht:** Felder 4.5 → 0.3 kB (15-mal kleiner), aber die Nachricht nur 53.1 → 46.1 kB. Den Grossteil macht die Aufstellung der anderen Reiche (`players.post`, 26–28 kB); auch ohne jedes Feld wäre 5-mal kleiner unmöglich. Kein zweiter Versuch, weil er rechnerisch nicht reichen kann: Entscheid für die Menschen, siehe Schlussbericht |
| 1.7 Alten Besitz weg | frei | | | | | braucht 1.6, eine Woche Test |
| 2.1 Pixel messen | frei | | | | | braucht 0.3. Phase 2: nicht nötig, gemessen am 17.12. (Minute 30 im Container: kein Hinweis, dass die Pixel-Version an Grafikkarte oder Kachel-Workern hängt; Lennos Nachmessung entfällt) |
| 2.2 Landschaft backen | frei | | | | | braucht 2.1 |
| 2.3 Überlagerung als Shader | frei | | | | | braucht 1.2 und 2.2 |
| 2.4 Atlas | frei | | | | | braucht 2.3 |

**Nachtrag 17.12. (Anzeige, ausserhalb der Schritte):** Mit Schalter zeigt jetzt auch die Pixel-Version weit weg runde Grenzen statt Treppen, mit Grafikkarte (`softSetup` in `src/06b_gl.js`, vorher dort ausgeschaltet) und ohne (Handy: `View.shown`, `softRun` in `src/06_view.js`). Szene 241, Messungen in `aenderungen.md`.

## Reservierte Szenennummern (300 bis 329)

| Nummer | Schritt | Inhalt |
| --- | --- | --- |
| 300 | 1.0 | «Land fällt in Stücken» (Blackout / Claude, 17.12.) |

## Gesperrte Stellen gerade

- keine (Sitzung 17.12. beendet, nach 1.6 gestoppt wie im Auftrag)

## Letzte Messwerte

| Wann | Was | Wert |
| --- | --- | --- |
| 16.12. | Lennos PC, Pixel, Minute 5 | 180 Bilder/s, 99 % unter 5.8 ms |
| 16.12. | Lennos PC, Pixel, Minute 30 | 81 Bilder/s auf allen Stufen (vermutlich nach der Niederlage gemessen, offen) |
| 17.12. | Blackouts Mac Studio, Pixel bis Minute 12, Tempo 4× | 60 Bilder/s (Bildschirm-Grenze), 1 von 5400 Bildern über 25 ms |
| 17.12. | Mac, `phasen.js erde 600 150` (klassisch) | Tick 4.6 ms Mittel, 99 % unter 10.3 ms, Eroberung 78 % |
| 17.12. | `budget.js` voll (Langes Spiel, Erde, Minute 2 bis 5, Container) | Tick 8.6 bis 9.0 ms, 99 % 18 bis 20 ms; Eroberung 2.7, Dichte 2.8, Bots 1.8 ms; Nachricht 52 kB |
| 17.12. | `budget.js` kurz (Sekunde 30 bis 60) | Tick 13 bis 14 ms, davon Eroberung 10 ms; Nachricht 63 kB |
| 17.12. | nach 1.0, `budget.js` voll ohne / mit `ZELLEN=1` | Tick 9.32 / 9.13 ms, 95 % 15.9 / 15.9, 99 % 20.4 / 20.4; Eroberung 2.79 / 1.84 ms, Dichte 3.07 / 3.27, Bots 2.00 / 2.49; Nachricht 52.2 / 49.4 kB; Arrays 345 / 354 MB |
| 17.12. | nach 1.1, `budget.js` voll ohne / mit `ZELLEN=1` | Tick 11.06 / 8.69 ms (ohne: Rauschen im Container), 95 % 19.2 / 15.1, 99 % 27.7 / 20.3; Eroberung mit Schalter 1.78 ms; Nachricht 52.2 / 49.4 kB; Arrays mit Schalter 356 MB; Zellschicht Erde 1.0 s, 7.8 MB |
| 17.12. | nach 1.2, `budget.js` voll ohne / mit `ZELLEN=1` | Tick 9.39 / 8.51 ms, 95 % 15.3 / 15.1, 99 % 19.2 / 19.8; Eroberung 2.79 / 1.73 ms, Dichte 3.09 / 2.91, Bots 2.05 / 2.42; Nachricht 52.2 / 49.7 kB; Arrays 344 / 356 MB |
| 17.12. | nach 1.3 (Stopp-Punkt), `budget.js` voll ohne / mit `ZELLEN=1`, zwei Läufe | Tick 9.01 / 7.16 und 9.91 / 7.79 ms (−21 %), 95 % 15.0 / 12.4 und 17.1 / 12.9, 99 % 19.0 / 16.7 und 22.0 / 18.7; Eroberung 2.66 / 1.28 und 2.95 / 1.38 ms; Dichte 2.94 / 2.90 und 3.22 / 3.17; Bots 1.94 / 1.63 und 2.17 / 1.77; Nachricht 52.2 / 49.7 kB; Arrays 343 / 358 MB |
| 17.12. | nach 1.4, `budget.js` voll ohne / mit `ZELLEN=1`, zwei Läufe gepaart | Tick 11.31 / 7.68 und 12.18 / 8.64 ms (−32 / −29 %); Eroberung 3.12 / 1.54 und 3.36 / 1.73; Dichte 3.73 / 3.64 und 3.98 / 4.11; Bots 2.80 / 0.90 und 3.01 / 1.01; Nachricht 53.1 / 50.1 kB; Arrays 343 / 367 MB |
| 17.12. | nach 1.5, `budget.js` voll ohne / mit `ZELLEN=1` | Tick 13.54 / 8.50 ms (−37 %), 99 % 28.0 / 19.9; Eroberung 3.76 / 1.74; Dichte 4.28 / 3.97; Bots 3.42 / 1.00; Nachricht 53.1 / 50.1 kB; Arrays 349 / 376 MB |
| 17.12. | nach 1.6, `budget.js` voll ohne / mit `ZELLEN=1`, `TEILE=1` | Tick 10.74 / 7.31 ms (−32 %), 99 % 24.6 / 19.1; Eroberung 3.05 / 1.48; Dichte 3.48 / 3.47; Bots 2.52 / 0.82; Nachricht 53.1 / 46.1 kB (davon Felder 4.5 / 0.3, Aufstellung der anderen 28.3 / 26.2); Heap 44 / 44 MB; Arrays 343 / 371 MB |

## Schlussbericht Sitzung 17.12. (Schritte 1.0 bis 1.6, Claude für Blackout)

Gemessen mit `budget.js` voll (Erde, Langes Spiel, 150 Bots und Nationen, im Worker wie im Browser), ohne / mit Schalter, gleicher Stand (nach 1.6). Tempo mit `kampf.js zellen`.

| Was | ohne Zellen | mit Zellen | Änderung |
| --- | --- | --- | --- |
| Tick Mittel | 10.74 ms | 7.31 ms | −32 % |
| Tick 99 % | 24.6 ms | 19.1 ms | −22 % |
| davon Eroberung / Dichte / Bots | 3.05 / 3.48 / 2.52 ms | 1.48 / 3.47 / 0.82 ms | Eroberung −51 %, Bots −67 %, Dichte gleich |
| Nachricht Worker → Seite | 53.1 kB | 46.1 kB | −13 % (Felder 4.5 → 0.3 kB) |
| Speicher | Heap 44 MB, Arrays 343 MB | Heap 44 MB, Arrays 371 MB | +28 MB (Zellschicht, Besitz pro Zelle) |
| Tempo der Eroberung | – | 4 Szenarien | −3.0 % bis +1.7 % (Grenze 5 %) |

Der Rechner streut stark (derselbe Stand mass ohne Zellen 9.0 bis 13.5 ms). Darum sind immer Läufe direkt hintereinander gepaart. Über alle Paare seit 1.4 liegt der Gewinn bei −29 bis −37 %.

Bilder der Pixel-Version mit Schalter (Erde, nah / mittel / weit): `doku/plan-5-bilder/pixel-zellen-nah.png`, `-mittel.png`, `-weit.png`. Nah ist die Grenze rund, mittel und weit sieht man keinen Unterschied zu ohne Schalter.

**Was nicht erreicht ist und was die Menschen entscheiden:**
- 1.5: Schübe auf dem Bildschirm (Ziel Streuung 0.3) nicht erreicht. Die Schübe kommen aus der Simulation (Angriffe laufen an und aus), die Anzeige glättet sie nicht. Lenno soll spielen und sagen, ob es sich gleichmässig anfühlt.
- 1.6: Nachrichten 5-mal kleiner ist mit Zellen nicht möglich, weil die Felder nur noch etwa 8 % der Nachricht sind. Ein möglicher nächster Schritt, nicht gebaut: die Aufstellung der anderen Reiche nur als Änderung schicken (bis 26 kB weniger, geschätzt).
- Die Dichte (Aufstellung, etwa 3.5 ms) ist jetzt der grösste Teil des Ticks. Mit Zellen wird sie nicht billiger. Ein Umbau wäre eine Regeländerung und ist nicht Teil von Plan 5.
- 1.7 (alten Weg löschen) und Phase 3 sind nicht gemacht, wie im Auftrag. Phase 2 ist nicht nötig (gemessen am 17.12.).
- Neue Regel ausserhalb des Plans, auf Wunsch von Blackout: `G.LANG.lossMax` = 20 % pro Sekunde gegen Ping-Pong (PR #51 auf `main`, Szene 240; in `plan5/zellen` schon drin).
- **Nachtrag 24.12.:** «Stücke 4×4» ist Standard (Lenno), auch im Mehrspieler. Von Schritt 1.7 ist damit nur der Schalter gemacht, der alte Weg bleibt im Code.
- **Nachtrag 17.12.:** Auf Wunsch von Blackout ist `plan5/zellen` (Schritte 1.0 bis 1.6) in `main` gemergt. Damit steht das Häkchen «Stücke 4×4 (Test, Langes Spiel)» auch im öffentlichen Spiel, Standard aus. Ohne Häkchen ist das Spiel gleich wie vorher. Lenno kann so direkt testen: `pixel.html?zellen=1` auf `grenzland`. Wer auf `main` an Eroberung (`tickAttack`, `conquer`, Kessel), Spiegel (`src/05b_sync.js`) oder Pixel-Überlagerung (`overlay`) arbeitet, prüft auch mit Zellen: `node test/det.js zellen`, `node test/kampf.js zellen`. Herausnehmen geht weiterhin: Alles hängt an `game.zell`.

