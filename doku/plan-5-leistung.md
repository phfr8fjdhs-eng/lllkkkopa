# Plan 5: Leistung, das Lange Spiel rechnet in Zellen (Entwurf, 16.12.2026)

Besprochen mit Lenno am 14. bis 16.12.2026. **Noch nicht abgesprochen** mit Blackout und Schwanasa; vorher wird nichts davon auf `main` gebaut. Passt in die Reihe der Pläne 1 bis 4 (`plan-1-bedienung.md` ...). Regeln: `CLAUDE.md`.

## Ziel
Das Lange Spiel, mit der Pixel-Version als Hauptansicht, wird ein tiefes Strategiespiel über die ganze Welt: etwa **90 Minuten pro Runde, vor allem im Mehrspieler**, Planung statt Klicken; zwischen OpenFront (zu arcadig) und Hearts of Iron (zu tief). Es soll flüssig laufen.
- Die Rechenlast bleibt gleich oder sinkt. Jede Änderung muss Vorteile bringen.
- Speicher darf gross sein (Windows-App, später Steam). Wird es eng, läuft die lange Version auf dem Handy nicht im Browser, oder es wird gekürzt.
- 90 Minuten ersetzen die 60 Minuten aus `langes-spiel.md` erst, wenn Phase 3 beginnt und Blackout zustimmt.

## Phase 0: Messen und Grenzen ziehen
1. Dieser Plan, abgesprochen mit allen auf `main`.
2. **Budget-Test** `test/budget.js`: Erde, Langes Spiel und Pixel mit Bots; Tick-Zeit, Ruckler (schlimmste Ticks und Bilder), Speicher aller Prozesse, Grösse der Nachricht Worker → Seite. Feste Grenzen, läuft bei jedem Push mit. Zuerst die heutigen Zahlen als «vorher».
3. **Messung mit echter Grafikkarte** auf Lennos PC (Remote Control oder Sitzung auf dem PC; Stand 16.12.: Ordner «Grenzland» auf «Lennos-PC» noch nicht für Cloud-Sitzungen freigegeben). Ohne das: Testmodus oder `?messen=1` öffnen und ein Bildschirmfoto der Anzeige.

## Phase 1: Rechnen in Zellen (das grösste Update)
Im Langen Spiel rechnet alles in **4 × 4-Zellen**: Besitz, Grenzen, Eroberung, Kessel, Bots, Dichte. Die Zellgrösse ist eine Zahl (grössere Karten später 8 × 8). Das klassische Spiel und «Rohstoffe» bleiben Feld für Feld. Alles zuerst hinter dem Schalter «Stücke 4×4 (Test)»; ohne Schalter läuft das Lange Spiel wie heute. Erst am Ende wird er Standard.

4. **Zellen-Schicht** (einmal beim Laden): Landfelder pro Zelle; **Tempo pro Richtung** (Nord, Ost, Süd, West) über den günstigsten Weg durch die echten Felder, aus Höhe, Bedeckung (`G.TERRAIN`: Wald, Wüste, Tundra, Eis, Sumpf, dazu Taiga, Regenwald) und Flüssen. So bleiben Pässe, Täler und Waldstreifen spielbar. Flüsse als Kante zwischen Zellen, Verteidigung nach dem höchsten Gelände. *Fertig, wenn* ein Test Pässe und Wälder richtig erkennt.
5. **Besitz pro Zelle**, der alte Besitz pro Feld vorerst daraus abgeleitet. Dazu: was ein Stück zu viel kostet, als Schuld in den nächsten Tick (heute sind Stücke auf freiem Land rund 50 % schneller als Feld für Feld, gegen Spieler rund 10 %); **kein Bauen eine Zelle vor der Grenze**; Inseln zählen nach echten Landfeldern, Gebäude brauchen dort weniger Platz. Die Regeln aus Plan 3 und 4 (`attackPace`, Obergrenze pro Angriff, Gold) gehen mit, umgerechnet auf Zellen. *Fertig, wenn* gleich schnell erobert wird wie Feld für Feld.
6. **Eroberung, Grenzen, Kessel** auf Zellen.
7. **Bots und Dichte** auf Zellen. *Fertig (6, 7), wenn* `det.js`, `posture.js`, `worker.js` (`MODUS=lang ZELLEN=1`) und der Budget-Test grün sind und die Tick-Zeit sinkt.
8. **Anzeige:** Welle nach dem Tempo der Front (heute fest 0.35 s, darum Schübe bei kleinen Fronten), die Pixel-Überlagerung liest Zellen.
9. **Alten Besitz pro Feld entfernen.** *Fertig, wenn* der Speicher sinkt.

Erwartet (geschätzt): Tick auf der Erde etwa 3 bis 5 ms statt 10 bis 16 ms; Nachrichten und Speicher der Rechnung deutlich kleiner. Gemessen ist nur der erste Schritt (Zellen nur im Angriff): Tick 16.1 → 9.6 ms, `doku/aenderungen.md`.

## Phase 2: Pixel-Version neu aufteilen (braucht die echte Grafikkarte)
10. Landschaft einmal fertig backen statt Kachel für Kachel in den Workern.
11. Grenzen, Färbung, Nebel als Shader auf der Grafikkarte, mit den Zellen.
12. Bildatlas für Gebäude und Einheiten. *Fertig, wenn* der Budget-Test für Pixel grün ist.

## Phase 3: Tiefe (mit Testrunden, Budget-Test als Wächter)
13. Front und Nachschub (Häfen, Bahn, Städte als Ziele). 14. Landungen mit Vorbereitung und Kontrolle des Meeres. 15. Wirtschaft mit Richtung (Flotte oder Heer). 16. Schiffe und Flugzeuge langsamer; drei Phasen pro Runde (0–20 Minuten Aufbau, 20–60 die grossen Kriege, 60–90 die Entscheidung). Vorhandenes eher vereinfachen und mit diesen Systemen verbinden. Pause und Tempo nur als Testhilfe.

## Später (Option)
- **Einer rechnet, alle anderen bekommen es gestreamt** (zuerst der stärkste Spieler, dann ein Server), über den Spiegel (`src/05b_sync.js`). Heute 39 bis 138 kB pro Tick (`doku/leistung.md`), zu viel fürs Netz; mit Zellen und Packen geschätzt 0.5 bis 1 Mbit/s.
- **Feinere Karte** (zum Beispiel doppelt so fein mit Zellen 8 × 8): feineres Gelände bei gleicher Rechnung, mehr Speicher.

## Was in der Zeit niemand anders ändert (Phase 1)
Sonst Konflikte im Kern. Code nicht ändern, Zahlen in `G.LANG` schon:
- Eroberung: `attack`, `tickAttack`, `conquer`, `addFront`, Obergrenze pro Angriff, `attackPace`.
- Kessel (Plan 3, Schritt 2): erst danach, dann gleich auf Zellen.
- Dichte und Aufstellung (`src/03b_posture.js`).
- Wie Bots und Nationen Grenzen absuchen und Ziele wählen (`src/05_ai.js`).
- Besetztes Land (`langTake`, `langOcc` in `src/04c_lang.js`), Besitz zur Seite (`src/05b_sync.js`).
- Keine neuen Regeln, die jeden Tick über alle Felder laufen.

Weiter erlaubt: Plan 1 (Bedienung), Plan 4 als Zahlen, Bilder, Gebäude, Einheiten, Ton, App, Links, Modding, neue Szenen. Plan 2 (Sicht) ändert die Pixel-Überlagerung; gegen Schritt 8 absprechen.

## Bewusst verloren
Das einzelne Feld als Spielzug; Gelände unter 4 Feldern, das keinen Weg bildet; die Nähe zu den Zahlen von OpenFront (Balance neu abstimmen, `openfront-abgleich.md`). Preis: mehrere Sitzungen Umbau ohne neue Inhalte, Fehlerrisiko im Kern (darum kleine Schritte und Tests), zwei Wege im Code (Klassisch und Langes Spiel).

## Stand auf dem Branch `claude/affectionate-hopper-ihsw2r` (16.12.2026, noch nicht auf `main`)
- Schalter «Stücke 4×4 (Test, Langes Spiel)» (`opts.zellen`, aus), Szene «Land fällt in Stücken» (dort 191).
- Eroberung in Stücken nur im Angriff (`cellExtra`), Fehler mit dem Spiegel behoben (`markDirty` vor der Marke 2).
- Weiche Anzeige auf der Grafikkarte (`SOFT_FN`, `FS_SHOWN`, `softMark` in `src/06b_gl.js`).
- «Testmodus» mit Leistungsanzeige; auf `main` gibt es inzwischen «Alle Forschung» (`allTech`). Beim Zusammenführen eins von beiden wählen.
- Der Branch ist 115 Commits hinter `main`; Konflikte in `tickAttack` (`cap--` aus Plan 3 gegen `kc`), `src/07_ui.js`, `src/07c_neu.js`. Für Phase 1 neu vom aktuellen `main` aufbauen und das Gebaute übernehmen, nicht den alten Stand mischen.
