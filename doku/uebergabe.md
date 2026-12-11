# Übergabe: hier weitermachen (Stand 11.12.2026, nach Runde 14 Teil A)

Diese Datei ist für eine neue Sitzung, die ohne den alten Chatverlauf weiterarbeitet. Zuerst lesen: `CLAUDE.md` (Projektkarte, Regeln, Tests), dann `doku/pixel-auftrag.md`, Abschnitte «Runde 13 (Auftrag wörtlich)» und «Stand Runde 13», dann unten «Stand Runde 14».

## Worum es geht
- «Grenzland»: Echtzeit-Eroberungsspiel im Browser als eine HTML-Datei. Seit Runde 1 wird die **Pixel-Version** (`build/pixel.html`, `docs/pixel.html`) im Stil von «Songs of Conquest» gebaut: moderner Stil, gerade Ansicht von oben.
- Jede Runde ist ein wörtlicher Auftrag in `doku/pixel-auftrag.md` mit nummerierten Punkten in Blöcken. Pro Block prüft ein unabhängiger Prüfer-Agent mit Bildern und Zahlen (höchstens 2 Prüfungen pro Block). Die Berichte liegen in `doku/pruefer/`, die Bilder in `docs/assets/rundeNN/pruefung/`.
- Runde 13 ist auf `main` (Zweig `claude/pixel-songs-of-conquest-2vy6wu`, Stand `ac6e29b` und diese Übergabe).

## Stand Runde 13 (Punkte des Auftrags)
| Punkt | Ergebnis | Beleg |
| --- | --- | --- |
| 1 Kacheln ≤ 32 MB, Kacheln im Bild weichen, Heimkacheln zuletzt | ja | `pruefer/runde13-block1-pruefung2.md` |
| 2 Budget Texturen pro Bild (2) | ja, mit Einschränkung (siehe Offen) | dito |
| 3 CPU 1× ≤ 10/360 über 33 ms, CPU 4× Median ≤ 33 ms, Speicher | ja: 1 und 4 von 360, Median 16.7 ms, alle Prozesse 1184 MB | dito |
| 4–9 Stadt (grössere Gebäude, Türme, Dächer, Rand, Turm ab Stufe 0, Musterbild) | ja | `pruefer/runde13-block2-pruefung2.md` |
| 10 Fabrik und Hafen auf unregelmässigem Boden | ja | `pruefer/runde13-block3-pruefung1.md` |
| 11 Strasse am schrägen Gleis | teilweise: Mittellinie ja, Breite nachgebessert (ungeprüft), Kurve mit kleinen Kerben | `pruefer/runde13-block3-pruefung2.md` |
| 12 Länderfarben ruhiger, Nachbarn unterscheidbar | ja | `pruefer/runde13-block4-pruefung2.md` |
| 13 Küsten weit ohne grobe Treppen | ja (danach noch verbessert: Seen, Meerengen, Zoom 1) | dito, `aenderungen.md` |

Messung (Runde 12 → Runde 13): Heap 408 → 408 MB. Kacheln im späten Spiel 48 → 29 bis 32 MB. Über 33 ms bei CPU 1×: 32 → 1 bis 4 von 360. CPU 4× Median 33.3 → 16.7 ms. Alle Prozesse 1183 → 1118 bis 1185 MB (Rauschen; im selben Container 1185 gegen 1184). Kachel-Worker 42 → 42 MB. Alle Tests grün, `test/pixgleich.js` «alles gleich» (nichts ausserhalb der Pixel-Version geändert). Tabelle: `doku/leistung.md`, «Runde 13».

## Stand Runde 14 (11.12.2026, auf `main`)
- **Zusammengeführt:** `zug-bahnhof` (PR #39) und die Blaue Spur (PR #41). Von den Varianten blieb je eine: Bahnhof 1 (Kopfbahnhof an jedem Gleis), Blaue Spur B (Handelswege, Shift + B). `G.ZUG`, `?zug=`, Shift + Z, `cfg.spur` und `?spur=` sind entfernt. Szenen 176 bis 178.
- **Teil A** des Auftrags vom 09.12.2026 (Wortlaut nicht im Repo, gebaut nach den Stichworten; Szene 179; `doku/aenderungen.md`, «Runde 14, Teil A»):

| Punkt | Ergebnis |
| --- | --- |
| 11 Strasse in der Kurve (Nachprüfung) | **nein** in allen drei Teilen: Breite (Hauptstrasse auf 45° 9 und 10 im Wechsel), Kurve (Kerbe der Nebenstrasse noch da, auf der Schräge alle 6 Reihen ein Belagpixel ohne Rand), Mittellinie (eine Reihe doppelt). Nicht nachgebessert. Bericht und Vorschläge: `doku/pruefer/runde14-punkt11.md` |
| 2 Länderfarben | gebaut: Nachbarn mit ΔE unter 14 unterscheiden sich in der Helligkeit (`apart` in `06j_pixworld.js`). Nicht von einem Agenten geprüft, ΔE nicht nachgemessen |
| 3 weite Ansicht ausdünnen | gebaut: unter zz 2 von fremden Spielern nur Städte (`drawStructuresSym`) |
| 4 Bedienung kleiner | gebaut: ab 700 px CSS `zoom` 0.8 (Rangliste, Truppenfeld, Bauleiste), 0.85 (Knöpfe) |
| 5 Gleise ruhiger als Städte | gebaut: Schienen mittelgrau auf ruhigem Bett, Bahnhöfe hell (`trackPix`) |
| 6 kleine Fehler | Ungarn siehe 2; Fluss über dem Stadtboden der Stufe 0 offen |
| 7 kleine Spieler hervorheben | gebaut: Punkt in der Landesfarbe, wenn Name zu klein und Land unter 14 Pixel (`drawNames`) |

Bilder vorher und nachher (weit, mittel, nah, spätes Spiel auf der Erde): `docs/assets/runde14/vorher/`, `docs/assets/runde14/nachher/`. Tests: `schnell.js` (4 ausgelassen, `sharp`), `pixel.js`, `neu.js` grün, `pixgleich.js` «alles gleich».

## Bahnhof und Zoom (11.12.2026, Zweig `zug-zoom`)
- **Bahnhof: Halt nur nah, weit verschwindet der Zug in der Stadt (Wunsch Blackout, nicht mehr ändern ohne Rückfrage).** Nah (2 CSS-Pixel pro Kunstpixel und mehr) Kopfbahnhof und 6 s Halt, weiter weg kein Bahnhof, der Zug wird am Stadtrand abgeschnitten. Szene 180, `doku/aenderungen.md` («Zug-Zoom»), Prüfung `doku/pruefer/zug-zoom.md`, Bilder `docs/assets/zug-zoom/`.

## Nächste Runde
Runde 15 «Stadt-Typen» ist geplant, noch nicht gebaut: `doku/plan-stadt-typen.md` (mit Startnachricht).

## Offen (hier weitermachen)
Erledigt am 09.12.2026 (Zweig `claude/new-session-4iat8u`, PR #38):
- Schlussprüfung Runde 13: `doku/pruefer/runde13-schluss.md`. Alle Punkte ja ausser 11 (knapp nein, auf Commit 1b81002).
- Punkt 11 nachgebessert, aber nicht von einem Agenten nachgeprüft: Kerben in der Kurve geschlossen, Breite vor der Kurve stimmt (`roadShape`, ±5 statt ±12). Bilder: `docs/assets/runde13/strasse_kurve_vorher_nachher.png`.
- Teile der nahen Stufe gehen über `glTake`. Im Zoomtest nicht messbar, weil der Container stark streut (siehe `doku/leistung.md`, «Nach Runde 13»).

Noch offen:
0. **Teil B des Auftrags vom 09.12.2026: nicht anfangen, zuerst Blackout fragen.**
1. Punkt 11 (Strasse in der Kurve) nachbessern nach `doku/pruefer/runde14-punkt11.md`, «Was zu tun wäre»: Richtung nur über die behaltenen Punkte messen, den Rand als Rand um den fertigen Belag ziehen (8 Nachbarn), doppelte Linie in einer Reihe auf eine zurücknehmen. Danach Prüfer-Agent.
1b. Teil A prüfen lassen (Punkte 2 bis 7, ein Prüfer-Agent mit Bildern); ΔE der Nachbarn auf der Erde nachmessen (Ungarn und Nachbar). Die eigene Spielerfarbe läuft weiter nicht durch `calm` (Absicht).
2. Zeiten bei CPU 1× streuen im Container zwischen 6 und 15 von 360 Bildern über 33 ms, mit dem alten und dem neuen Stand gleich. Auf einem echten Gerät mit `?messen=1` nachmessen.
3. Nebenbei aus der Schlussprüfung: Bei der Stadt der Stufe 0 läuft der Fluss über den hellen Stadtboden. Unter den Bahnhöfen östlich der Startstadt (spätes Spiel) liegen grosse graue Flächen (Vorplätze der Kopfbahnhöfe, `stationOf`).
4. Die Tests posture, pfeile, kampf und sim brauchen `sharp`. Lokal: `npm install sharp` in einem eigenen Ordner, dann `SHARP=<ordner>/node_modules/sharp` (gilt so für `test/pixgleich.js`).
5. Zwei Sitzungen liefen parallel (PR #38 am 10.12.2026 auf main zusammengeführt). Die andere Sitzung hat die Teile der nahen Stufe ebenfalls über `glTake` versucht und wieder verworfen, weil ihre Messung schlechter war (CPU 1× 12 von 360 über 33 ms, CPU 4× 74 statt 26 ms). PR #38 misst keinen Unterschied. Auf einem echten Gerät mit `?messen=1` klären; wenn es ruckelt, die Teile eines Sprungs auf «nah» erst zeigen, wenn alle da sind, oder ein eigenes Budget nur für Teile. Ihr Prüfbericht: `doku/pruefer/runde13-schluss-b.md`.

## So arbeiten (kurz; Einzelheiten in `CLAUDE.md`)
- Nur `src/` ändern. Danach `python3 tools/build.py` und die vier Ausgaben nach `docs/` kopieren (`CLAUDE.md`, Arbeitsablauf 2). Alles mitcommitten.
- Prüfen: `node test/schnell.js`, `node test/pixel.js`, `node test/pixmap.js`, `HTML=build/pixel.html node test/worker.js`, `HTML=build/pixel.html node test/ui.js`, `node test/neu.js`, `node test/pixgleich.js <worktree von main>`. Speicher und Zeiten: `node test/speicher.js 1`, `node test/speicher.js 4`, `node test/prozesse.js`. Zeiten nie messen, während andere Browser-Tests laufen.
- Bilder: `test/pixshot.js` mit `DPR=2 Q='&schaerfe=2'`. Im späten Spiel (`PHASE=spaet`) bei Zoom 1 und weiter `WAIT=25000`, sonst stehen noch gröbere Kacheln. Ausschnitte ohne Glätten vergrössern.
- Sichtbare Änderungen brauchen eine Szene in `src/03e_neu.js` (zuletzt Szene 180).
- Doku in Schweizer Schreibweise, Code-Kommentare englisch, Commit-Texte deutsch. Jede Änderung in `doku/aenderungen.md` begründen, Recherche in `doku/recherche-runde14.md`; ab Runde 14 vor jeder Änderung nachschauen, wie 2 bis 3 bekannte Spiele es lösen.
- Verbote, die weiter gelten: keine Strassen in der Stadt, keine Glaskuppeln, leuchtenden Fenster, Emojis, Rauten oder gepunkteten Ränder; mittelalterliche Variante nicht anfassen; 45°-Gleis nicht ändern; Pixel-Karte nur in der Pixel-Version.

## Startnachricht für die neue Sitzung (zum Kopieren)
> Lies `CLAUDE.md` und `doku/uebergabe.md` («Stand Runde 14» und «Offen»). Arbeite allein. 1. Lass Teil A der Runde 14 (Punkte 2 bis 7, Szene 179, Bilder in `docs/assets/runde14/`) von einem Prüfer-Agenten prüfen, Bericht nach `doku/pruefer/runde14-teilA.md`, bessere nach, was «nein» ist (höchstens 2 Prüfungen). 2. Bessere Punkt 11 (Strasse in der Kurve) nach `doku/pruefer/runde14-punkt11.md` nach und lass ihn nochmals prüfen. 3. Bilder weit, mittel, nah vorher und nachher, `doku/uebergabe.md` nachführen. Teil B nicht anfangen, zuerst mich fragen. Bauen, nach `docs/` kopieren, `node test/schnell.js`, `node test/pixel.js`, `node test/neu.js`, `node test/pixgleich.js <worktree von main>`, auf `main` pushen.
