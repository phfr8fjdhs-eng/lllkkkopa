# Runde 11, Block 4 «Bahn lesbar, Schnee»: Prüfung 1

Geprüft: Stand `4b7dbc4` («Runde 11, Block 4: Bahn lesbar, Schnee auf Graten»), Seite `docs/pixel.html` aus einem eigenen Worktree. Nichts am Code geändert.

## Vorgehen

- Worktree `scratchpad/pruef4wt` auf `4b7dbc4`, nach der Prüfung wieder entfernt.
- Bilder alle unter `/tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/pruef4bilder/` (im Folgenden `B/`):
  - `HTML=docs/pixel.html WAIT=12000 PHASE=spaet NAMES=weit,mittel,nah,spiel node test/pixshot.js erde B/spaet 1.5,3,8,16` → `B/spaet/erde_{weit,mittel,nah,spiel}.png`
  - Züge: Kopie von `pixshot.js` (Partie wie «spaet», Spielzoom zz 16 über der Stadt des Spielers), danach 16 Proben im Abstand von 2.5 s, je Bild und Liste der aktiven Züge (`UT.TRAIN`) im Bildausschnitt → `B/zug/probe0.png` … `probe15.png`
  - Szene 171: `node test/pixshot.js szene 171 B/s171 '' 1.5,3,8,16` → `B/s171/szene171_*.png`. **Achtung:** Mit `docs/pixel.html` startet Szene 171 nicht (siehe «Nebenbefund 1»). Die Bilder der Szene stammen darum aus einer Seite, die ich in einem Kratzordner aus `src/` desselben Stands neu gebaut habe; sie unterscheidet sich von `docs/pixel.html` nur um die 13 Zeilen der Szene.
  - Berge (Alpen, Wallis/Berner Oberland): `scratchpad/berg.js` mit `LAT=50.6`, einmal 640 × 400 (`B/berge/`) und einmal 1280 × 760 wie die Vergleichsbilder (`B/berge_gross/berg_{mittel,nah,spiel}.png`, zz 3, 8, 16).
  - Vergleich: `docs/assets/runde10/runde10/spaet/` und `.../berge/`.
  - Ausschnitte vergrössert (PIL, «nearest») in `B/aus/`.
- Headless mit Software-Grafik (SwiftShader). Keine Zeitmessungen gelaufen.

## Ergebnis

| Punkt | Erfüllt |
| --- | --- |
| 15 Gleis im Spielzoom und nah klar sichtbar, dunkles Bett, helle Schienen, Regeln aus Runde 10 | **ja** (Hinweis: Schräge wirkt als Schachbrett) |
| 16 Bahnhof lesbar (Bahnsteig, Dach), etwa doppelt so gross, ein Bild für alle | **ja** (knapp) |
| 17 Im Spielzoom mindestens ein fahrender Zug | **ja** |
| 18 Mittel und weit: nur feine Linie in Besitzerfarbe oder nichts | **ja** |
| 19 Schnee auf Graten und Schattenseiten, ruhige Felsflächen bleiben | **ja** |

## Begründung

### 15 Gleis: ja
- Spielzoom: `B/spaet/erde_spiel.png`, rechter Rand (x ≈ 1210–1250, y 0–700), senkrechte Strecke des Nachbarn; vergrössert `B/aus/spiel_rechts.png`. Bett dunkel (Bettfarbe rgb 44,48,61), zwei helle Schienen (203,208,211), auf Gras und Wald gut abgesetzt. Kurzes Gleis Fabrik–Bahnhof links (x 385–510, y 425–470), quert den Fluss ohne Brückendetail: `B/aus/spiel_bhf1.png`.
- Szene 171 Spielzoom: `B/s171/szene171_spiel.png`, waagrechte Strecke x 770–1165, y 330–340, gerade über den Fluss (x ≈ 1050), ohne Brücke: `B/aus/s171_bhf.png`. 45°-Strecke unten links (x 420–510, y 440–530): `B/aus/s171_diag.png`.
- Nah: `B/spaet/erde_nah.png`, Strecke des Nachbarn x ≈ 835, y 60–480 mit 45°-Knick oben (x 840–950, y 60–160) und 90°-Ecke unten; vergrössert `B/aus/nah_gleis.png`. Schmal, aber klar als helle Doppellinie auf dunklem Grund zu sehen.
- Regeln aus Runde 10 eingehalten: nur gerade, 45° und 90°, keine Brücken- und Weichendetails.
- Hinweis: Auf der 45°-Strecke (`B/aus/s171_diag.png`) ergeben Bett und Schienen ein schwarz-weisses Schachbrettband. Gut sichtbar, liest sich aber eher als Zielflagge denn als zwei Schienen.
- Hinweis (schon in Runde 10 so): Der Zug des Spielers fährt mitten durch die eigene Stadt, wo kein Gleis gezeichnet ist (`B/zug/probe0.png`, x ≈ 640, y 420–520; vergrössert `B/aus/zug_probe0.png`; dieselbe Stelle ohne Zug `B/aus/zug_probe1.png`).

### 16 Bahnhof: ja (knapp)
- `B/spaet/erde_spiel.png`, drei Bahnhöfe: links x 385–510 / y 400–445, Mitte rechts x 770–845 / y 380–425, unten x 605–650 / y 500–560 (senkrecht). Vergrössert `B/aus/spiel_bhf1.png`, `spiel_bhf2.png`, `spiel_bhf3.png`. Zu sehen: grauer Bahnsteig mit weisser Kante am Gleis, darüber ein dunkleres graues Bahnsteigdach, dahinter ein Gebäude mit rotem Satteldach, Gleis endet am roten Prellbock. Das liest sich als Bahnhof.
- Grösse: Runde 10 (`docs/assets/runde10/runde10/spaet/erde_spiel.png`, gleicher Ausschnitt `B/aus/r10_spiel_bahnhoefe.png`) etwa 33 × 20 Bildpunkte, jetzt etwa 60 × 30. Länge knapp doppelt, Fläche fast dreifach: «etwa doppelt so gross» erfüllt.
- Ein Bild für alle: alle Bahnhöfe im Spaet-Bild und in Szene 171 gleich (nur gedreht).
- Warum knapp: Das Bahnsteigdach ist nur ein dunkler Streifen im Bahnsteig, ohne Stützen und Schatten. Bei einer schrägen Einfahrt steht der Bahnhof waagrecht neben dem Gleisende statt am Gleis (`B/aus/s171_diag.png`, oben). Der Bahnhof zwischen Hauptstadt und Oststadt (`B/aus/spiel_bhf2.png`) ist ein Gleisstummel mit Prellböcken an beiden Enden, ohne Strecke hinaus.

### 17 Züge: ja
- `B/spaet/erde_spiel.png`, rechter Rand x ≈ 1213, y 380–490: Zug des Nachbarn (Lok und drei Wagen, lila, dunkler Rand, helles Fenster an der Lok) auf der Strecke unter der Fabrik; vergrössert `B/aus/spiel_rechts.png`.
- Es sind fahrende Züge: Im einfachen Gleis zeichnet die Seite nur aktive Einheiten `UT.TRAIN` (abgestellte Züge gibt es dort nicht). Die Proben bestätigen es: In 7 von 16 Proben (je 2.5 s Abstand) war ein Zug im Bild, mit wechselnder Lage, z. B. `B/zug/probe0.png` (eigener roter Zug, x ≈ 640, y 420–520), `B/zug/probe4.png` (eigener Zug auf dem Gleis Fabrik–Bahnhof über dem Fluss, `B/aus/zug_probe4.png`), `B/zug/probe8.png` (Zug «Deutschland», rechter Rand, `B/aus/zug_probe8.png`).
- In 9 von 16 Proben war kein Zug im Bild. Ein Schlussbild muss also gezielt gewählt werden (so steht es auch im Stand).

### 18 Mittel und weit: ja
- Mittel: `B/spaet/erde_mittel.png`, Strecke vom Hafen bei Dänemark x ≈ 815, y 95–365 (`B/aus/mittel_linie.png`, Vergleich Runde 10 `B/aus/r10_mittel_linie.png`): eine Linie von etwa 2 Bildpunkten, ohne Strasse und Bett. Südosten (x 1060–1280, y 320–640, `B/aus/mittel_so.png`): Linien lila bzw. graugrün, je wie das Zeichen des Besitzers. Keine dunklen Bänder.
- Weit: `B/spaet/erde_weit.png`, nur sehr schwache, 1 Bildpunkt breite Spur in der Landfarbe (z. B. x ≈ 728, y 240–370; `B/aus/weit_linie.png`). Keine langen dunklen Linien quer über die Karte.

### 19 Schnee: ja
- Nah: `B/berge_gross/berg_nah.png`, Vergleich mit Runde 10 nebeneinander `B/aus/schnee_nah_r10_links_r11_rechts.png`. Runde 10 hatte runde weisse Bäusche. Jetzt liegt der Schnee als Band auf dem Hauptgrat (x 540–1170, y 150–300), mit Zungen talwärts und bläulicher Schattenseite.
- Spielzoom: `B/berge_gross/berg_spiel.png`, Vergleich `B/aus/schnee_spiel_r10_links_r11_rechts.png`: grosse Schneefläche entlang der Grate (x 270–720, y 0–420) und schmale Zungen auf Rippen (x 330–420, y 480–730), Höhenlinien auf dem Schnee.
- Ruhige Felsflächen bleiben: grosse braune Flächen ohne Unruhe links und unten (`berg_spiel.png` x 60–330, y 300–740; `berg_nah.png` x 450–620, y 380–520). Sie sind etwas kleiner als in Runde 10, weil mehr Schnee liegt.
- Mittel (`B/berge_gross/berg_mittel.png`) ist praktisch wie Runde 10: grobe weisse Flecken auf der Alpenkette. Das gehört zur Übersichtsstufe und war nicht verlangt.

## Nebenbefunde

1. **Gebaute Seiten passen nicht zu `src/`.** `src/03e_neu.js` enthält Szene 171, aber `build/*.html` und `docs/*.html` (auch `docs/pixel.html`) haben sie nicht. Ein Neubau aus `src/` desselben Stands unterscheidet sich von `docs/pixel.html` genau um diese 13 Zeilen. In der veröffentlichten Seite ist Szene 171 also nicht vorhanden: `G.Neuheiten.start(171)` tut nichts, und `test/pixshot.js szene 171` läuft in eine Zeitüberschreitung. Die Prüfung auf GitHub sollte das melden. Neu bauen und mitcommitten.
2. 45°-Gleis als Schachbrett (Punkt 15) und Bahnhof quer am schrägen Gleisende (Punkt 16), siehe oben.
3. Zug fährt durch die Stadt ohne gezeichnetes Gleis (aus Runde 10, Punkt 15).
