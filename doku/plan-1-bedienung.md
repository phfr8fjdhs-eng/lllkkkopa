# Plan 1: Bedienung und Forschung (15.12.2026)

Einer von drei Plänen aus dem Playtest vom 14.12.2026: **1 Bedienung**, 2 Sicht und Karte (`plan-2-sicht.md`), 3 Spielregeln (`plan-3-spielregeln.md`). Reihenfolge 1, 2, 3. Sie enthalten alles aus `plan-playtest-14-12.md`, was auf `main` (43ece1b) noch fehlt oder nicht gut genug ist, dazu die Punkte aus dem Gespräch, die dort fehlten.

Regeln: `CLAUDE.md`. Gilt für die Pixel-Version; wo ein Punkt auch das normale Lange Spiel ändert, steht es dabei. Jeder Schritt ein eigener Commit, nach `main` erst nach OK von Schwanasa.

## Schritt 1: Fertige Zweige zusammenführen
Beide sind fertig, aber nicht auf `main`. Zuerst erledigen, weil Plan 2 an denselben Dateien arbeitet.
1. `zoom-vorladen` (Szenen 196 und 197, enthält `claude/zoom-sanft`): lässt sich ohne Konflikt holen.
2. `ausbreitung-weich` (dort auch Szene 196): neue Nummer **198** geben. Konflikte von Hand lösen in `src/03e_neu.js`, `src/06c_pixel.js`, `test/neu.js`, `doku/aenderungen.md`. `build/` und `docs/` neu bauen, nicht von Hand mischen.
3. Beides zusammen prüfen, weil beide ändern, wann Kacheln erscheinen: `schnell.js`, `neu.js`, `gl.js`, `zoomladen.js`, `ausbreitung.js`, `speicher.js`.

**Fertig, wenn:** beide Änderungen zusammen laufen und der Speicher nicht über den Werten in `doku/leistung.md` liegt.

## Schritt 2: HUD grösser und einstellbar
**Heute:** `src/template.html` verkleinert ab 700 px Breite Rangliste, Truppenfeld und Bauleiste auf `zoom: 0.8` und die Knöpfe oben auf 0.85. Einstellen kann man nichts.
- Standard wieder 1.0.
- Plus und Minus direkt im Spiel, in der Leiste oben rechts, dazu im Menü. Stufen 80, 90, 100, 115, 130, 150 %. Wirkt sofort, gespeichert in `cfg.ui`.
- Gilt auch für das Handy. Dort darf nichts aus dem Bild ragen; passt eine Stufe nicht, die grösste passende nehmen.

**Fertig, wenn:** bei jeder Stufe auf 1280×760, 1920×1080 und 430×932 nichts überlappt oder abgeschnitten ist (Bilder).

## Schritt 3: Hotbar gross in der Mitte, mit Namen
**Heute:** `#hotbar` steht links (`left: 448px`), zeigt unter den Bildern nur den Preis, der Name kommt erst mit der Maus. Unter 1160 px Breite und auf dem Handy gibt es sie nicht.
- Unten in die Mitte des Bildschirms, Bilder grösser.
- Unter jedem Bild **Name** und Preis: «Stadt», «Flugplatz», «Bomber». Lange Namen kürzen, nie abschneiden.
- Reihenfolge bleibt (Wunsch vom 24.11.): Zahlen zuerst, Spezielles rechts. Tasten und Gruppen bleiben.
- Das Truppenfeld bleibt links. Ist zu wenig Platz, rückt die Hotbar darüber.
- Handy: prüfen, ob das Baumenü dort überall Namen zeigt, sonst ergänzen. Keine zweite Leiste.

**Fertig, wenn:** man jedes Element ohne Maus erkennt, `ui.js` und `pinsel.js` grün.

## Schritt 4: Uni öffnet direkt den Forschungsbaum
**Heute:** Der Knopf «Uni» (`data-unis`) öffnet mit `showUnis` zuerst die Tabelle der Städte. Auch «Uni bauen» im Forschungsbaum führt dorthin.
- «Uni» öffnet `showTech`.
- Ohne Uni steht im Baum oben ein Knopf «Uni bauen», der sie direkt in der grössten passenden Stadt baut (ab Stufe `uniLevel` 5, 1 Mio. Gold). Geht es nicht, steht dort der Grund, z. B. «Stadt zuerst auf Stufe 5 ausbauen (jetzt 3)».
- Die Tabelle bleibt nur als kleiner Knopf «Unis verwalten» im Baum.
- Gilt auch im normalen Langen Spiel.

## Schritt 5: Forschungsbaum verständlich machen
**Heute:** An gesperrten Kästchen steht nur «15′», «30′», «45′». Das heisst **ab Minute 45**, wurde aber als «Level 45» gelesen. Die Kästchen haben keine Namen.

**Fehler im alten Plan:** Dort stand, bei «entweder/oder» könne eine Seite später öffnen. Das stimmt nicht: Alle drei Paare (`doktrin`, `heer3`, `abw3`) liegen in derselben Stufe. Verwirrend war wahrscheinlich, dass «Infrastruktur» (sofort) und «Totaler Krieg» (45′) ohne Linie direkt nebeneinander stehen und wie ein Paar aussehen.

- Statt «45′» ein Schloss mit der Restzeit: «in 32 min».
- **Name** unter jedes Kästchen (`TSHORT` gibt es schon).
- Echte Paare mit einem Rahmen und «oder» dazwischen zeigen. Beim Antippen steht, was man damit ausschliesst.
- Was nicht zusammengehört, mit Abstand trennen, zuerst «Infrastruktur» und «Totaler Krieg».
- Vier klar verschiedene Zustände: erforscht, möglich, läuft, gesperrt. Bei gesperrt steht der Grund: Zeit oder fehlende Forschung.
- `doku/forschung-entwurf.md` (Punkte statt Unis) ist ein eigenes Thema und gehört nicht hierher.

## Schritt 6: Allgemein übersichtlicher
Stand im Gespräch, fehlte im Plan im Repo.
- Nach Schritt 2 bis 5 Bilder vom Spielanfang, von Minute 20 und einem späten Spiel machen, am PC und auf dem Handy.
- Höchstens fünf konkrete Vorschläge, was weg, kleiner oder zusammengelegt werden kann. Schwanasa wählt, erst dann bauen.

### Befund Schritt 6 (15.12.2026)
Bilder der Pixel-Version, Langes Spiel, Karte «Welt», Bedienung 100 %: Spielanfang, Minute 20 und Minute 45 (Sieg), am PC (1920 × 1080) und auf dem Handy (430 × 932), dazu der Forschungsbaum in Minute 20. Für die Bilder bekam der Testspieler Gold und Truppen und wurde nicht angegriffen, damit er bis Minute 45 lebt. Die Bilder liegen nicht im Repo. Ein Skript, das sie neu macht, gibt es noch nicht (vorhanden: `test/bedienung.js`, `test/forschung.js`).

Was auffällt:
- Forschung steht dreimal da: in der Bauleiste («Uni / Forschung»), im Truppenfeld («keine Uni · 0 Punkte/s») und als eigener Knopf «Forschung» unten rechts.
- Alle paar Sekunden kommen «Seehandel bringt … Gold» und «Züge bringen … Gold». Auf dem Handy decken sie die Rangliste zu. Dasselbe steht schon im Truppenfeld («51 Stationen · +361K/min · ⚓ +97.8K/min»).
- Die obere Leiste hat 13 Knöpfe und ist auf dem Handy so breit wie der Bildschirm.
- Über dem Truppenfeld liegen die Angriffe (eine Zeile pro Angriff) und darüber «Verdichten / Ausdünnen». Im Feld steht noch einmal eine Reihe für die Truppen («Rechts ziehen: Keil / Abschnitt»).
- Im Forschungsbaum steht seit Schritt 5 auch bei 1920 nur ein Zweig pro Reihe. Der Baum ist doppelt so lang wie vorher. Das Forschungsgeld nimmt eine ganze Reihe mit fünf grossen Knöpfen ein.

**Vorschläge (Schwanasa wählt, noch nichts gebaut):**
1. **Forschung nur noch zweimal** (geändert 16.12. nach Rückmeldung: der direkte Weg vom Hauptbildschirm zum Baum ist wichtig): Der Knopf «Forschung» unten rechts bleibt. Wegfallen kann der Platz «Uni / Forschung» in der Bauleiste, er macht seit Schritt 4 dasselbe. Damit wird die Bauleiste um einen Platz kürzer. Oder es bleibt alles, wie es ist.
2. **Keine Meldungen für den Handel:** «Seehandel bringt» und «Züge bringen» fallen weg; die Zahl steht schon im Truppenfeld. Als Meldung bleibt nur, was selten ist und etwas verlangt, z. B. «Iran hat ein Handelsschiff von dir gekapert». Damit ist auch die Rangliste auf dem Handy nicht mehr zugedeckt.
3. **Obere Leiste kürzer:** Die Leiste oben rechts (Zeit, Pause, Tempo, Aufstellung, B, L, Haus, Ton, Vollbild, ?, −, +, Menü). Vier Knöpfe, die man selten braucht, kommen als Zeilen ins Menü (☰): «Handelswege» (B), «Länder einfärben» (L), Ton und Vollbild. Die Tasten ⇧B und ⇧L gehen weiter. Damit sind es 9 Knöpfe statt 13, und auf dem Handy hat die Leiste Luft.
4. **Truppen in einem Block:** «Verdichten / Ausdünnen» kommt als Reihe ins Truppenfeld, zu «Keil / Abschnitt». Die Angriffe stehen dann direkt über dem Feld. Ab drei Angriffen sind sie eine Zeile («3 Angriffe · 74K»), die beim Antippen aufgeht.
5. **Forschungsbaum kürzer:** Ab 1600 Pixeln Breite stehen zwei Zweige nebeneinander («Land» neben «Schutz»). Das Forschungsgeld wird eine kleine Auswahl in der Kopfzeile neben «Punkte/s».

**Gewählt am 16.12.2026:** Vorschlag 3 ist gebaut (Szene 211), dazu: «L» ist kein Schalter mehr, fremde Länder sind immer eingefärbt. Ausserdem sind «Verdichten / Ausdünnen» und der Knopf «Aufstellung» (Raster) in der Pixel-Version weg (Szene 210), das ist ein Teil von Vorschlag 4. Vorschlag 2: so lassen, wie es ist. Vorschlag 1: Der Knopf «Forschung» bleibt. Vorschlag 5 anders gebaut als vorgeschlagen (Wunsch: alle vier Bereiche auf einmal, kein Hochformat): vier gleich grosse Karten im Querformat, zwei oben, zwei unten, auf 1920 × 1080 ganz zu sehen; kleinere Bildschirme schieben seitlich, das Handy scrollt nach unten (Szene 209, `doku/aenderungen.md`). Offen sind 1 (Platz in der Bauleiste) und der Rest von 4.

**Fertig am 16.12.2026 (Szene 215):** Vorschlag 1 gebaut (kein Platz «Uni» in der Bauleiste), der Rest von 4 gebaut (ab drei eigenen Angriffen eine Zeile). Dazu der Wunsch, die Verdichtung herauszunehmen: Von Hand verdichten gibt es in der Pixel-Version vorerst gar nicht mehr (zuerst als Häkchen gebaut, dann auf Wunsch ganz heraus). Damit ist Plan 1 abgeschlossen.
