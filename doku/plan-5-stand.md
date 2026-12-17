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
| 1.0 Neu aufsetzen | in Arbeit | Blackout / Sitzung 17.12. (Claude) | `plan5/1-0-basis` → `plan5/zellen` | `conquer`, `tickAttack` (nur hinter `zell`), `opts` in `src/03_game.js`; `src/06b_gl.js` (weiche Anzeige); Kästchen `fZellen` in `src/07_ui.js`; `src/07c_neu.js`; `test/worker.js`, `test/neu.js` | 17.12. | Prototyp von Hand übernehmen, Szene 300 |
| 1.1 Zellschicht | frei | | | | | braucht 1.0 |
| 1.2 Besitz pro Zelle | frei | | | | | braucht 1.1 |
| 1.3 Eroberung, Grenzen, Kessel | frei | | | | | braucht 1.2 |
| 1.4 Bots, Dichte | frei | | | | | braucht 1.3 |
| 1.5 Anzeige | frei | | | | | braucht 1.4, mit Plan 2 absprechen |
| 1.6 Spiegel | frei | | | | | braucht 1.5 |
| 1.7 Alten Besitz weg | frei | | | | | braucht 1.6, eine Woche Test |
| 2.1 Pixel messen | frei | | | | | braucht 0.3. Phase 2: nicht nötig, gemessen am 17.12. (Minute 30 im Container: kein Hinweis, dass die Pixel-Version an Grafikkarte oder Kachel-Workern hängt; Lennos Nachmessung entfällt) |
| 2.2 Landschaft backen | frei | | | | | braucht 2.1 |
| 2.3 Überlagerung als Shader | frei | | | | | braucht 1.2 und 2.2 |
| 2.4 Atlas | frei | | | | | braucht 2.3 |

## Reservierte Szenennummern (300 bis 329)

| Nummer | Schritt | Inhalt |
| --- | --- | --- |
| 300 | 1.0 | «Land fällt in Stücken» (Blackout / Claude, 17.12.) |

## Gesperrte Stellen gerade

- Schritt 1.0 (bis fertig): siehe Zeile 1.0 oben

## Letzte Messwerte

| Wann | Was | Wert |
| --- | --- | --- |
| 16.12. | Lennos PC, Pixel, Minute 5 | 180 Bilder/s, 99 % unter 5.8 ms |
| 16.12. | Lennos PC, Pixel, Minute 30 | 81 Bilder/s auf allen Stufen (vermutlich nach der Niederlage gemessen, offen) |
| 17.12. | Blackouts Mac Studio, Pixel bis Minute 12, Tempo 4× | 60 Bilder/s (Bildschirm-Grenze), 1 von 5400 Bildern über 25 ms |
| 17.12. | Mac, `phasen.js erde 600 150` (klassisch) | Tick 4.6 ms Mittel, 99 % unter 10.3 ms, Eroberung 78 % |
| 17.12. | `budget.js` voll (Langes Spiel, Erde, Minute 2 bis 5, Container) | Tick 8.6 bis 9.0 ms, 99 % 18 bis 20 ms; Eroberung 2.7, Dichte 2.8, Bots 1.8 ms; Nachricht 52 kB |
| 17.12. | `budget.js` kurz (Sekunde 30 bis 60) | Tick 13 bis 14 ms, davon Eroberung 10 ms; Nachricht 63 kB |
