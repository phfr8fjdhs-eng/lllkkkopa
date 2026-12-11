# Übergabe: hier weitermachen (Stand 09.12.2026, nach Runde 13)

Diese Datei ist für eine neue Sitzung, die ohne den alten Chatverlauf weiterarbeitet. Zuerst lesen: `CLAUDE.md` (Projektkarte, Regeln, Tests), dann `doku/pixel-auftrag.md`, Abschnitte «Runde 13 (Auftrag wörtlich)» und «Stand Runde 13».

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

## Nächste Runde
Runde 15 «Stadt-Typen» ist geplant, noch nicht gebaut: `doku/plan-stadt-typen.md` (mit Startnachricht).

## Offen (hier weitermachen)
Erledigt am 09.12.2026 (Zweig `claude/new-session-4iat8u`, PR #38):
- Schlussprüfung Runde 13: `doku/pruefer/runde13-schluss.md`. Alle Punkte ja ausser 11 (knapp nein, auf Commit 1b81002).
- Punkt 11 nachgebessert, aber nicht von einem Agenten nachgeprüft: Kerben in der Kurve geschlossen, Breite vor der Kurve stimmt (`roadShape`, ±5 statt ±12). Bilder: `docs/assets/runde13/strasse_kurve_vorher_nachher.png`.
- Teile der nahen Stufe gehen über `glTake`. Im Zoomtest nicht messbar, weil der Container stark streut (siehe `doku/leistung.md`, «Nach Runde 13»).

Noch offen:
1. Länderfarben: Die eigene Spielerfarbe (lila) läuft nicht durch `calm`. Das ist Absicht, aber nicht geprüft. Dazu aus der Schlussprüfung: Ungarn und sein nördlicher Nachbar liegen nur ΔE 8 auseinander.
2. Zeiten bei CPU 1× streuen im Container zwischen 6 und 15 von 360 Bildern über 33 ms, mit dem alten und dem neuen Stand gleich. Auf einem echten Gerät mit `?messen=1` nachmessen.
3. Nebenbei aus der Schlussprüfung: Bei der Stadt der Stufe 0 läuft der Fluss über den hellen Stadtboden. Unter dem Bahnhof östlich der Startstadt (spätes Spiel) liegt eine grosse graue Fläche.
4. Die Tests posture, pfeile, kampf und sim brauchen `sharp`. Lokal: `npm install sharp` in einem eigenen Ordner, dann `SHARP=<ordner>/node_modules/sharp` (gilt so für `test/pixgleich.js`).
5. Zwei Sitzungen liefen parallel (PR #38 am 10.12.2026 auf main zusammengeführt). Die andere Sitzung hat die Teile der nahen Stufe ebenfalls über `glTake` versucht und wieder verworfen, weil ihre Messung schlechter war (CPU 1× 12 von 360 über 33 ms, CPU 4× 74 statt 26 ms). PR #38 misst keinen Unterschied. Auf einem echten Gerät mit `?messen=1` klären; wenn es ruckelt, die Teile eines Sprungs auf «nah» erst zeigen, wenn alle da sind, oder ein eigenes Budget nur für Teile. Ihr Prüfbericht: `doku/pruefer/runde13-schluss-b.md`.

## So arbeiten (kurz; Einzelheiten in `CLAUDE.md`)
- Nur `src/` ändern. Danach `python3 tools/build.py` und die vier Ausgaben nach `docs/` kopieren (`CLAUDE.md`, Arbeitsablauf 2). Alles mitcommitten.
- Prüfen: `node test/schnell.js`, `node test/pixel.js`, `node test/pixmap.js`, `HTML=build/pixel.html node test/worker.js`, `HTML=build/pixel.html node test/ui.js`, `node test/neu.js`, `node test/pixgleich.js <worktree von main>`. Speicher und Zeiten: `node test/speicher.js 1`, `node test/speicher.js 4`, `node test/prozesse.js`. Zeiten nie messen, während andere Browser-Tests laufen.
- Bilder: `test/pixshot.js` mit `DPR=2 Q='&schaerfe=2'`. Im späten Spiel (`PHASE=spaet`) bei Zoom 1 und weiter `WAIT=25000`, sonst stehen noch gröbere Kacheln. Ausschnitte ohne Glätten vergrössern.
- Sichtbare Änderungen brauchen eine Szene in `src/03e_neu.js` (zuletzt Szene 178).
- Doku in Schweizer Schreibweise, Code-Kommentare englisch, Commit-Texte deutsch. Jede Änderung in `doku/aenderungen.md` begründen, Recherche in `doku/recherche-runde14.md`; ab Runde 14 vor jeder Änderung nachschauen, wie 2 bis 3 bekannte Spiele es lösen.
- Verbote, die weiter gelten: keine Strassen in der Stadt, keine Glaskuppeln, leuchtenden Fenster, Emojis, Rauten oder gepunkteten Ränder; mittelalterliche Variante nicht anfassen; 45°-Gleis nicht ändern; Pixel-Karte nur in der Pixel-Version.

## Startnachricht für die neue Sitzung (zum Kopieren)
> Lies `CLAUDE.md` und `doku/uebergabe.md`. Mach dort weiter, wo «Offen» steht: zuerst die Schlussprüfung von Runde 13 mit einem Prüfer-Agenten (alle 13 Punkte, Bericht nach `doku/pruefer/runde13-schluss.md`), dann Punkt 2 und 3 unter «Offen». Arbeite auf einem eigenen Zweig, committe und pushe nach jedem Schritt, führe «Stand» in `doku/pixel-auftrag.md` nach.
