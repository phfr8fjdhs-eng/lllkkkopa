# Änderungsprotokoll
Was seit dem 13.11.2026 geändert wurde und warum. Den heutigen Stand der Regeln beschreiben die anderen Dateien in `doku/`.

Ältere Einträge (Runde 6 und alles davor, bis 13.11.2026): `doku/archiv/aenderungen-bis-runde6.md`.

## Runde 13: Pixel-Version, Kacheln, Stadt ruhiger, Fabrik und Hafen, weite Ansicht (ab 08.12.2026)
Auftrag wörtlich und Stand: `doku/pixel-auftrag.md` («Runde 13»), Recherche: `doku/recherche-runde13.md`, Messung: `doku/leistung.md` («Runde 13»).
- **Block 1, Kacheln und Stufenwechsel** (nur `src/06j_pixworld.js`, `src/06c_pixel.js`):
  - Harte Grenze `G.PIX_STYLE.capMB` 32 MB für Kacheln, Teile und Kacheln im Bau (`admit`). Vor jedem Auftrag wird Platz gemacht. Zuerst gehen feine Kacheln, die in diesem Bild niemand will, dann grobe, dann Kacheln im Bild weiter weg von der Mitte. Heimkacheln gehen zuletzt (`HOMEK`, `rankOf`). Reicht der Platz nicht, wird die Kachel nicht gebaut, und die gröbere Stufe steht ein. Grund: Wie Mapbox und MapLibre ein festes Budget, statt Kacheln im Bild nie zu verdrängen (Runde 12: im späten Spiel 48 MB).
  - Höchstens `upMax` 3 neue Kachelbilder pro Bild auf die Grafikkarte (`glTake`). Eine fertige Kachel wartet ein Bild unter ihrem gröberen Ersatz. Grund: Babylon.js und 3DTilesRenderer laden pro Bild nur wenige Texturen, sonst ruckelt es.
  - Die Sperre nach dem Zoomen hängt am gewünschten Zoom vor dem Rastern (`cam.zw`), nicht mehr am gerasterten. Grund: Der gerasterte Zoom stand während des Zoomens bis zu 15 Bilder still, und die Worker bauten Zwischenstufen. Das kostete auf 4 Kernen die Rechenzeit der Grafik (Chrome-Aufzeichnung, `doku/leistung.md`).
  - Grobe Kacheln (Stufe 2 und höher) verdrängt nur noch die harte Grenze, nicht die weiche `cacheMB`. Grund: Sie wurden bei jedem Zoom zurück neu gebaut.
  - Ergebnis: Kacheln im späten Spiel 32 statt 48 MB. Über 33 ms bei CPU 1×: 6 und 9 statt 36 von 360. CPU 4×: Median 33.2 statt 33.3 ms, 107 statt 158 über 33 ms. Heap 408 MB wie vorher, alle Prozesse 1136 statt 1182 MB.
  - `test/speicher.js` zeigt zusätzlich die Grafikkarte (Uploads, zurückgehaltene Kachelbilder, abgelehnte Kacheln) und nimmt `Q=` für Schalter in der Adresse.

## Runde 12: Pixel-Version, Speicher, Zoomen, Gleis unter 45°, Gebäude (ab 07.12.2026)
Auftrag wörtlich und Stand: `doku/pixel-auftrag.md` («Runde 12»), Recherche: `doku/recherche-runde12.md`, Messung: `doku/leistung.md` («Runde 12»).
- **Block 1, Speicher senken** (nur die Pixel-Version; `pixgleich` gegen main «alles gleich»):
  - Die Kachel-Worker bekommen die Karte gepackt: ein Uint16 pro Feld mit Land, Bedeckung, Flüssen, Schneekappe und `mag` (`G.PixMap.packMsg`, `Source.pk` in `src/06h_pixmap.js`). Grund: Jeder Worker hielt fünf Bytes pro Feld, auf der Erde 78 MB. Teilen geht ohne `SharedArrayBuffer` nicht, und GitHub Pages erlaubt es nicht. Alle Lesestellen lesen jetzt die gepackten Bits. Die Bilder sind gegen den alten Code Pixel für Pixel gleich (Erde und Welt, je 28 Ausschnitte).
  - Die abgeleiteten Blöcke eines Workers sind begrenzt: höchstens 640 Blöcke zu 16 kB, die ältesten gehen zuerst (`BMAX`). Vorher wuchsen sie mit jedem gesehenen Stück Erde.
  - Eine Kachel liegt nach dem Hochladen nur noch als Textur vor (`glKeep` in `src/06j_pixworld.js`). Ein Platzhalter mit ihrer Grösse ersetzt das Bitmap, das geschlossen wird. Ihre Textur geht mit der Kachel. Grund: Bild und Textur lagen doppelt vor, so wie es Mapbox und OpenLayers vermeiden. Die Überlagerung behält ihr Bild nur auf Kacheln mit Bahn, weil sie dort in 2D über die Strassen gelegt wird (`PW.reOverlay`).
  - Der Kachelspeicher zählt jetzt, was wirklich daliegt, auch die Überlagerung. Die Grenze `cacheMB` sinkt von 52 auf 30.
  - Weil die Kacheln nur noch Texturen sind, zeichnet die Pixel-Seite mit WebGL immer über die eigene Fläche (`pgl`), auch die flache Karte, wo die Landschaft fehlt.
  - Die flache Karte der Pixel-Seite liegt in einem Viertel der Auflösung vor (`View.lf`, `lowOf`, `repOf`, `worldColors(map, F)` in `src/06_view.js`). Jedes Pixel zeigt das mittlere Feld seiner 4 × 4 Felder samt Land. Grund: Die Landschaft deckt sie fast immer. Die volle Grösse kostete Grundfarben, Bild und Canvas, je 62 MB. Karten bis 1.5 Millionen Felder bleiben in voller Grösse.
  - MapGL läuft auf der Pixel-Seite nicht mehr (`glOn`). Grund: Die flache Karte ist dort nur Ersatz. Ihre Texturen in voller Grösse kosteten auf einem Gerät mit Grafikkarte Speicher, den man nie sah.
  - Ergebnis: Heap der Seite 407 statt 525 MB, Kacheln 30 bis 31 statt 49 bis 51 MB, Kachel-Worker 42 statt 89 MB, alle Prozesse 1177 statt 1470 MB.
  - Neue Messungen: `test/prozesse.js` (alle Prozesse), `test/heapbrocken.js` (grösste Brocken eines Schnappschusses, `SNAP=` in `test/speicher.js`).
  - Prüfung 1 (`doku/pruefer/runde12-block1-pruefung1.md`): Punkte 1, 2, 4, 5 ja. Punkt 3 nur in der vereinbarten Messung; im späten Spiel nah 44 bis 69 MB, weil Kacheln im Bild nie verdrängt werden. Offen, siehe `doku/leistung.md`.
- **Block 2, Zoomen fertig:**
  - Eine kleine Länderkarte (`CTY` in `src/06j_pixworld.js`, ein Pixel pro 8 × 8 Felder auf der Erde) liegt unter jeder Kachel und jedem Ersatz ohne eigene Überlagerung: weit kräftig (`fillFar`), mittel leicht (`G.PIX_STYLE.ctyMid` 0.2), nah nicht. Grund: Nach schnellem Zoomen stand die grobe Übersicht ohne Länderfarben da, und beim Wechsel weit → mittel fielen sie weg, weil eine ferne Überlagerung über der mittleren Stufe ausgeschlossen ist (Runde 11). Wie OpenFront eine eigene Ebene, die immer da ist, statt die Elternkachel mit ihrer Überlagerung zu strecken (Mapbox), weil diese die falschen Farben der Stufe trägt.
  - Ein Pixel pro 8 × 8 statt 4 × 4 Felder: 1 statt 4 MB, sonst lag der Speicher über Block 1. Die Grenzen sind etwas breiter, sie gelten nur, bis die Überlagerung da ist.
  - Messfeld für echte Handys: `?messen=1` (Bilder pro Sekunde, Abstände, Kacheln, Heap, Knopf «Zoomtest» wie `test/speicher.js`). Anleitung in `doku/leistung.md`.
  - Neuer Test `test/zoomfarbe.js` (Bilder sofort nach dem Wechsel und nach 6 s, Zoom nach Stufe gewählt).
  - Ziel CPU 1× (höchstens 10 von 360 Bildern über 33 ms) nicht erreicht: 23 bis 26. Die Zeit liegt im Browser selbst an den Stufenwechseln, nicht im eigenen Code; Überblendung und Gleise sind es nicht (gemessen). Offen.
- **Block 3, Gleis unter 45°** (`trackShape` in `src/06_view.js`, nur nah):
  - Ein schräges Stück wird nicht mehr aus geraden Stempeln zusammengesetzt, sondern als eigenes Bild gesetzt: Jedes Kunstpixel im Streifen des Stücks bekommt nach seinem Abstand zur Mittellinie Bett oder Schiene (Schiene bei 0.85 bis 1.77 Pixel). Damit hat jede Reihe quer zur Strecke dasselbe Muster «Bett, Schiene, drei Bett, Schiene, Bett», dieselbe Breite wie gerade und kein Schachbrett. Grund: Die Recherche (Pixel-Linien 1:1, OpenTTD) zeigt eine schräge Linie als saubere Treppe, nicht als versetzte Kästchen.
  - An den Ecken gerade → schräg hat das nähere Stück Vorrang (Abstand zu den Nachbarstücken), innen ein runder Stoss. So laufen die Schienen ohne Versatz und ohne Lücke weiter (geprüft: Schienen pro Strecke zwei zusammenhängende Linien).
  - Der Prellbock am Ende eines schrägen Stücks steht quer zur Schräge (`bufAt`), sonst stand eine Spitze unter ihm.
  - Sonst an den Gleisen nichts geändert (gerade Stücke, Schwellen, Brücken, Bahnhöfe wie vorher). Bild: `docs/assets/runde12/gleis45.png`.
  - Prüfung von Block 2 (`doku/pruefer/runde12-block2-pruefung1.md`): 6, 7, 9 ja; 8 nur Speicher und CPU 4× (Median 33.3 ms in Ruhe), CPU 1× nein. Zweite Prüfung nicht gemacht, der Rest steht unter «Offen» (`doku/leistung.md`).
  - Prüfung 1 (`doku/pruefer/runde12-block3-pruefung1.md`): Punkte 10, 11, 12 ja (auf der Erde 95 Schrägen, alle 9614 Querreihen im Muster, alle 137 Übergänge zwei saubere Schienen, sonst Pixel für Pixel gleich).
  - Szene 172 in «Änderungen» (Länderfarben beim Zoomen, schräges Gleis, Speicher).
- **Block 4, Gebäude** (`src/06d_pixart.js`, `src/06h_pixmap.js`, `src/06c_pixel.js`; nur Pixel-Version):
  - Jeder Turm bekommt sein eigenes Dach Pixel für Pixel (`roofTop`): eine helle Brüstung um ein mittelgraues Dach, darauf je nach Art Treppenhaus und Lüftung, ein Dachgarten mit Baum oder ein Wassertank mit Mast. Grund: Ein Flachdach liest sich von oben erst durch das, was darauf steht (Recherche Block 4).
  - Der höchste Turm jeder Stadt ist breiter als sein Grundstück (8 oder 9), um 3 höher und hat eine abgesetzte Krone mit Helipad (`gtower` Art 3). Die Grundstücke unter seinem Fuss bleiben Belag. Das «H» erscheint nur, wo es Platz hat; im halbierten Bild des Spielzooms wurde es zu einem «C», darum dort ein helles Kreuz.
  - Büros in vier Formen nach dem Ort (`office`): Quader, L mit niedrigem Flügel, zwei Stufen, Ring um einen Hof. Dachfarben: Grau nur noch etwa 30 %, Terrakotta, Sand und Schiefer je etwa ein Fünftel.
  - Stufe 0 und 1 sind schon eine kleine Stadt: ein Turm in der Mitte (Stufe 1 und 2 zwei), rote Häuser am Rand; Stufe 0 hat mehr Platz (Radius 15) und einen grösseren Kern.
  - Schatten: Auf der Stadt füllt jeder Strahl alle leeren Pixel, über die er läuft (`castShadows(…, fill)`). So liegt der Schatten eines Turms als geschlossenes Band bis zur Spitze auf Belag und Gras, statt als Reihe von Punkten. Grund: Vorher lag er nur auf dem eigenen Belag und brach an jedem Nachbarn ab.
  - Fabrik und Militär liegen auf einem Fleck mit unregelmässigem, weichem Rand (`blob` in `yardPlan`, `organic`) statt auf der grauen Platte mit Zaun, wie die Stadt.
  - Speicher unverändert (alle Prozesse 1185 MB, Block 1 1177). Bilder: `doku/runde12-bilder.md`.
  - Prüfung 1 (`doku/pruefer/runde12-block4-pruefung1.md`): 13, 15, 16, 17, 18 ja; 14 nein (76 von 85 Büros Quader, weil die Formen breite Grundstücke brauchten). Danach: L und zwei Stufen ab 1.6 × 1.6 Weltschritten, Hof ab 2, und jeder Block nimmt die Form, die seine Stadt bisher am wenigsten hat und die auf sein Grundstück passt (`pick` in `cityModern`); auch Wohnblöcke und flache Bauten. In allen 48 Stadtbildern jetzt 50 Quader, 40 L, 25 zwei Stufen, 31 Höfe; ab Stufe 4 haben 14 von 16 Städten drei oder vier Formen. Stufe 3 und kleiner hat nur 0 bis 2 Blöcke (der Rest sind Türme und Häuser), dort sind drei Blockformen nicht möglich.
  - Beschriftung des Musterbilds berichtigt: zz 16 ist näher, zz 8 weiter weg.
- **Schlussprüfung** (`doku/pruefer/runde12-schluss.md`): 16 von 18 Punkten ja, offen 3 (Kacheln im späten Spiel) und 8 (CPU 1×).

## Runde 11: Pixel-Version, Grafikkarte, Länder, Städte, Bahn (ab 06.12.2026)
Auftrag wörtlich und Stand: `doku/pixel-auftrag.md` («Runde 11»), Recherche: `doku/recherche-runde11.md`, Messung: `doku/leistung.md`.
- **Block 1, Zoomen mit der Grafikkarte:**
  - Die Kacheln der Pixel-Landschaft werden als Texturen auf eine eigene WebGL-2-Fläche unter dem Spielbild gezeichnet (`PW.glInit`, `glFrame`, `glEnd` in `src/06j_pixworld.js`), «nearest» wie bisher.
    - `PW.draw` behält alle Entscheidungen und zeichnet über einen Ersatz-Kontext (`GLCTX`), der jedes `drawImage` als Viereck notiert.
    - Grund: Mit einer eigenen Fläche bleibt der 2D-Weg Zeile für Zeile derselbe. Er ist der Rückfall ohne WebGL oder mit `?pixgl=0`.
    - Das Bild in einem Zug ins Spielbild zu kopieren wurde versucht und verworfen: Die Grafik wurde dabei jedes Mal zurückgelesen, 63 statt 27 Bilder über 33 ms.
  - Die WebGL-Fläche zeichnet nur neu, wenn sich etwas geändert hat. Kachel und Überlagerung gehen in einem Durchgang. Grund: In der Testumgebung kostet jedes neu gezeichnete WebGL-Bild die Software-Grafik etwa eine Bildschirmfüllung; auf dem Handy spart es Strom, wenn die Kamera still steht.
  - Solange der Zoom sich in den letzten 250 ms bewegt hat, werden keine neuen Kacheln begonnen und vorhandene Überlagerungen nicht neu gemacht (`settleMs`, wie `updateWhenIdle` bei Leaflet).
    - Grund: Auf 4 Kernen entstanden in einem Zoom-Durchgang über 200 Kacheln für Zwischenstufen, und die Kachel-Worker nahmen dem Bild die Kerne.
    - Bewegt sich der Zoom und deckt noch keine Stufe die Ansicht, wird wie bisher sofort gearbeitet.
  - Zuerst steht die Nachbarstufe ein: eine gröbere beim Hineinzoomen, eine feinere beim Herauszoomen. Erst danach kommt die Übersicht. Wer mehr als eine Stufe gröber einsteht, wird geglättet statt in Klötzen gezeigt. Eine neue Stufe blendet in 150 ms über die alte ein (`fadeMs`).
  - Texturen gehen mit ihrer Kachel, oder nach zwei Sekunden ohne Gebrauch. Eine ersetzte Kachel gibt ihr altes Bild sofort frei, und eine verdrängte Kachel auch ihre Überlagerung. Der Zwischenspeicher der Kacheln ist von 56 auf 52 MB gesenkt, weil die Texturen dazukommen.
  - `View.flush` (nur auf der Pixel-Seite):
    - Es legt geänderte Felder erst ins flache 2D-Kartenbild, wenn dieses wirklich gezeigt wird; die Landschaft deckt es fast immer.
    - Es arbeitet den Rückstau vom Ende her ab, damit der Rest nicht jedes Bild verschoben werden muss.
    - Beides zusammen kostete bei CPU 4× ein Fünftel des Hauptthreads.
  - `test/pixfehler.js` liest Pixel aus dem Spielbild und öffnet die Seite darum mit `?pixgl=0`.
- **Block 2, Länder je nach Zoom** (Überlagerung pro Kachel, `overlay` in `src/06h_pixmap.js`, Zahlen in `G.PIX_STYLE`):
  - Weit (Stufe 2 und gröber): jedes Land deckend in seiner Farbe (82 %, `fillFar`), die Grenze eine Linie im selben Ton zu 55 % dunkler. Grund: Weit weg zählt nur, wem was gehört; die Landschaft schimmert nur noch durch.
  - Mittel (Stufe 1): Tönung 20 % (`tintMid`) und eine dunkle Grenzlinie. Die Tönung nimmt die Landesfarbe mit doppeltem Abstand zum Grau. Grund: Die blassen Spielerfarben verschwanden bei 18 % im Grün und Braun; mehr Deckkraft hätte die Landschaft matschig gemacht.
  - Nah und Spielzoom (Stufe 0): keine Flächenfarbe mehr (`tint` 0), nur die Grenzlinie und innen ein Band von 3 Kunstpixeln (`bandA` 45 %, fremde Länder halb so stark).
  - Die «braunen Kreise» waren die Netz-Tönung (`drawNet`) um die Städte; auf der Pixel-Seite gibt es sie nur noch, wenn das Netz eingeschaltet ist.
  - Wechselt die Stufe, blendet die neue Stufe samt Ländern in 150 ms über die alte.
  - Jede Überblendung (neue Kachel oder neue Stufe) geht in vier Schritten zu einem Viertel statt in jedem Bild. Grund (gemessen): Die Grafikkarten-Fläche zeichnet nur neu, wenn sich etwas ändert; eine Überblendung änderte jedes Bild, und `test/speicher.js` hatte darum 34 bis 44 statt 17 Bilder über 33 ms. Mit vier Schritten sind es 20 bis 30. Verworfen: keine Überblendung, solange der Zoom läuft (41, kein Gewinn, weil der Zoom auf ganze Vergrösserungen springt und darum selten zweimal kurz nacheinander wechselt).
- **Nachbesserung nach den Prüfungen von Block 1 und 2** (`doku/pruefer/runde11-block1-pruefung1.md`, `runde11-block2-pruefung1.md`):
  - Weit: Die Füllfarbe ist ein kräftigerer Ton der Spielerfarbe (Abstand zum Grau ×1.8), Deckkraft 86 %. Grund: Die Spielerfarben sind blass, die Prüfung fand graues Beige und graues Rosa.
  - Mittel: Tönung 15 % (×1.6 kräftiger) und innen ein Band von 2 Kunstpixeln für jedes Land. Grund: Violette und braune Länder machten das Grün bei 20 % graubraun; die Länder lesen sich jetzt am Rand, die Fläche bleibt sauber.
  - Eine grobe Kachel (Stufe 2 und gröber), die für eine mittlere oder nahe Ansicht einsteht, zeigt ihre deckenden Länderfarben nicht mehr. Grund: Sie standen als Klötze neben der leichten Tönung und als violetter Schleier über dem nahen Bild.
- **Block 3, Städte in der Landschaft** (`cityPlan11` in `src/06h_pixmap.js`, `G.pixCityVar` in `src/06j_pixworld.js`):
  - Der Plan der modernen Stadt hat vier Fassungen pro Stufe mit unregelmässigem Umriss (zwei langsame Wellen um die Mitte). Für jeden Ort gilt die Fassung mit den wenigsten Bauten auf Wasser oder Fluss. So folgt die Stadt der Küste. Die Reichweite bleibt die von Runde 10, darum gilt die Regel «nie über die Grenze» (`G.pixStage`) unverändert.
  - Die Hauptachsen sind leicht schräg (ein Schritt alle 5 oder 6 Kunstpixel, jede Hälfte für sich) und gerade in der Mitte und am Rand, wo die Strassen nach aussen anschliessen. Blöcke sind 7 bis 13 Kunstpixel gross, zwischen ihnen liegen Gassen aus Asphalt; wo eine Achse durch einen Block läuft, bleibt seine grössere Hälfte.
  - Die Bauten werden nach Rang vergeben: Die Lose nächst der Mitte bekommen die Glastürme (2 bis 8, quadratisch, mit Technikaufbau, höchstens etwa 15 hoch), dann Büros mit Anlagen auf dem Dach, dann flache Blöcke, am Rand Häuser mit Satteldach in Gärten und einzelne Häuser ausserhalb des Umrisses. In der Mitte liegt ein Platz mit Brunnen, hier und da ein Park.
  - Keine Lichtung mehr: Wald und Wiese weichen nur 1 bis 3 Kunstpixel vom Boden der Stadt zurück. Unter allen Blöcken liegt Belag, damit kein Gras bleibt, wo ein Block an einer schrägen Achse gekürzt ist.
  - Fabrik und Hafen stehen auch auf eigenem Boden ohne Lichtung: Hof mit einer grünen Ecke, Parkplatz und Rasenstreifen an der Seite, beim Hafen eine Strasse hinter dem Kai und ein Parkplatz.
- **Block 4, Bahn lesbar und Schnee** (`trackShape`, `trackPix`, `drawRails` in `src/06_view.js`, Schnee in `src/06h_pixmap.js`):
  - Gleis nah und im Spielzoom: Schotterbett dunkel und auf jeder Seite ein Kunstpixel breiter, Schienen hell. Grund: Das graue Bett mit grauen Schienen verschwand im Grün. Die Linienführung aus Runde 10 bleibt.
  - Bahnhof: ein Bild für alle Städte, etwa doppelt so gross wie in Runde 10. Er hat einen Bahnsteig von 20 Kunstpixeln mit weisser Kante, ein graues Dach über der Mitte des Bahnsteigs und dahinter das Bahnhofsgebäude mit zweiseitigem Dach. Grund: Ein kleines rotes Dach am Gleis las sich wie ein Wohnhaus; der lange Bahnsteig mit Dach ist das Zeichen für einen Bahnhof.
  - Mittlere Stufe: keine Strasse und kein Schotterbett mehr, nur eine Linie von einem Kunstpixel in der Farbe des Besitzers. Weit gibt es wie bisher keine Bahn.
  - Schnee: Der grobe Zufall im Verlauf der Schneegrenze fällt weg, er machte die runden Flecken. Die Grenze liegt jetzt tiefer auf der Schattenseite (aus dem Licht des Reliefs, bis 260 m) und auf Graten (wo der Boden nach allen Seiten abfällt, bis 220 m). Ein feiner Zufall bleibt nur für den Rand. Mulden bekommen keinen Schnee mehr extra. Die drei ruhigen Felstöne aus Runde 10 bleiben.
  - Die mittelalterliche Fassung behält ihr Gleis und ihren Bahnhof (`MOD11`).
- **Nachbesserung Block 3 nach der Prüfung** (`doku/pruefer/runde11-block3-pruefung1.md`):
  - Schatten: Der Asphalt der neuen Stadt nimmt den Schlagschatten der Türme (einen Ton dunkler). Grund: In der alten Stadt lag im Strassenraster die Bahn, darum fiel dort kein Schatten; die neue Stadt hat dort kein Gleis.
  - Dachfarben: Flache Blöcke haben nach Ort eines von vier Dächern: den Ton der Wand, Terrakotta, Sand oder dunklen Schiefer. Grund: Die grossen Städte waren fast nur grau.
  - Rand: Die äusseren Blöcke jeder Stufe sind Reihen von Häusern mit Gärten, ohne Gasse ringsum, hier und da ein Garten ohne Haus. Kleine Städte haben etwa die Hälfte ihrer Blöcke als Häuser. Grund: Die grosse Stadt endete mit einer Reihe grauer Blöcke, und eine kleine Stadt war ein Rahmen aus Gassen.
  - Der gerade Ring aus Hauptachsen der grössten Stufe fällt weg, er zeichnete ein Quadrat.
  - Acht statt vier Fassungen; gezählt werden Bauten auf Wasser oder Fluss (doppelt) und Hauptachsen darauf. Grund: Mehr Auswahl, damit eine Stadt am Fluss eine Fassung findet, die ihm ausweicht.
  - Kein Acker innerhalb der Fläche einer Stadt, einer Fabrik oder eines Hafens (Wiese statt Feld). Grund: Ackerstreifen liefen bis zwischen die Häuser.
  - Hafen: Beton nur unter dem Bild, auf der Landseite eine Strasse, ein Parkplatz und Rasenstreifen, auch abseits vom Wasser. Grund: Der Boden wurde abseits des Wassers abgeschnitten, übrig blieb die Platte.

- **Neuer Block 3, Stadt als Haufen** (Auftrag geändert: ersetzt Block 3 mit den Punkten 9 bis 14; `cityPlan12` in `src/06h_pixmap.js`, `heapReach` in `src/06_view.js`):
  - Grundlage ist die Stadt aus Runde 3: ein dichter Haufen ohne Strassen. Die Lose liegen in Reihen von 5 bis 8 Kunstpixeln Höhe, jede Reihe verschoben, dazwischen helle Fugen von 2 Kunstpixeln. Grund: Ohne Strassennetz gibt es kein Raster mehr, das als Quadrat liest.
  - Umriss: ein welliger Kern und 2 bis 4 Anbauten (Scheiben) am Rand in Richtungen, die nach Fassung und Stufe wechseln (Great Tribes). Für jeden Ort gilt die Fassung mit den wenigsten Bauten im Wasser, darum sehen zwei Städte derselben Stufe verschieden aus.
  - Höhe: die Lose nächst der Mitte Glastürme (Stufe 1 bis 5: 1, 2, 4, 6, 9 Türme, bis 13 hoch, aussen niedriger), dann Büros, dann flache Blöcke mit Dächern in vier Farben, am Rand Häuser mit Gärten und Bäumen. Ab Stufe 2 ein kleiner Platz in der Mitte mit einem Baum. Grund für den Baum statt eines Brunnens: Die hellblaue Scheibe las sich als Glaskuppel.
  - Boden: Unter dem Haufen und um den Hof von Fabrik und Hafen liegt heller Boden, sein Rand nach einem langsamen Rauschen gezackt, dann ein Band aus hellerem, abgetretenem Gras. Grund: kein harter Rand und keine Lichtung, aber auch kein gerasterter Übergang (keine gepunkteten Ränder).
  - Bahnhof: Er steht am Rand des Haufens, dort wo das Gleis ankommt. Der Prellbock liegt 2 Kunstpixel vor dem äussersten Bau im Band des Bahnhofs (`heapReach`). Grund: Der Plan ist grösser als der Haufen, der Bahnhof stand vorher abseits im Gras.
  - `test/pixmap.js` prüft bei den Städten den Boden des Plans statt Asphalt, weil die Stadt keine Strassen mehr hat.

- **Nachbesserung neuer Block 3 nach der Prüfung** (`doku/pruefer/runde11-block3neu-pruefung1.md`):
  - Platz: Er ist das Los nächst der Mitte statt eines eigenen Quadrats. Grund: Das Quadrat schnitt jedes Los weg, das es berührte; eine Fassung bestand aus 4 Türmen auf leerem Belag.
  - Türme sind Quadrate von 5 bis 7 Kunstpixeln an wechselnder Stelle in ihrem Los, die anderen Blöcke geben nach Ort auf einer Seite einen Pixel ab. Grund: Der Kern las sich als Gitter gleicher Kästen.
  - Schatten auf Belag und Platz in dunklem Blaugrau statt im Ton der Fassaden. Grund: Er las sich nicht als Schatten.
  - Häuser am Rand in Gärten mit Hecke; im Kern etwas mehr Lücken mit Baum.
  - Fassung pro Ort: Neben Wasser zählen jetzt auch Bauten über der Grenze und Türme am Hang; eine Stadt gleicher Stufe in der Nähe mit derselben Fassung zählt dagegen. Grund: Zwei Städte gleicher Stufe waren gleich.
  - Kein Acker nur noch nahe am Boden der Stadt (nach Abstand, gezackt), nicht mehr in einer Kreisscheibe. Grund: «grüne Kreise» um die Städte.
  - Hafen: Der ganze Hof ist heller Belag wie unter der Stadt, auch abseits vom Wasser; die Container stehen darauf. Grund: harte Kaimauer mit Fugenraster, Container auf Gras.
  - Die Landstrasse neben dem Gleis läuft bis an den Rand des Haufens. Grund: Sie endete am Quadrat des Plans in der Wiese.

- **Nach Prüfung 2 des neuen Blocks 3:** Gärten ohne Hecke (die zwei Töne der Hecke lasen sich als gestrichelte Linie) und Belag unter dem Haufen und im Hafen als ruhige versetzte Steine statt Platten mit Fugenpunkten. Grund: keine gepunkteten Ränder. Offen bleiben die Punkte 11, 12 und 15 (siehe `doku/pixel-auftrag.md`).

- **Nach der Schlussprüfung** (`doku/pruefer/runde11-schluss.md`):
  - Zoomen mit Mausrad und Tasten: `View.zoomAt` begrenzt die Kamera zweimal, und der zweite Aufruf nahm den gerundeten Zoom als den gewünschten. Ein kleiner Schritt rastete darum auf dieselbe Stufe zurück. Jetzt bleibt der gewünschte Zoom erhalten, solange die Kamera auf ihrem eigenen gerundeten Wert steht. Nur Pixel-Seite (`G.PixWorld`), der Fehler war älter als Runde 11.
  - Schlussbilder mit 7 statt 2.5 Sekunden Wartezeit neu aufgenommen. Zwei Bilder (`spaet/erde_mittel.png`, `spaet/erde_nah.png`) zeigten noch die Ersatzstufe vor der fertigen Kachel.

- **Rückmeldung zum neuen Block 3** (Auftrag wörtlich in `doku/pixel-auftrag.md`):
  - Spielername über dem Haufen statt auf dem Kern (`pixNameLift`, nur Pixel-Seite). Grund: Wie das Stadtbanner in Civilization; der Kern bleibt sichtbar. Der Name gehört wie bei OpenFront zum Spieler, darum bleibt er an seinem Gebiet und rückt nur über die Stadt.
  - Stadt: Lose im Kern breiter (6 bis 10), Büros bis 0.6 des Radius, Dachgärten auf etwa der Hälfte der Büros, farbige Dächer auf 55 % statt 75 % der flachen Blöcke. Häuser mit rotem Dach nur an Losen am Umriss (ausserhalb liegt keine Stadt), Stufe 0 keine, dann 1, 2, 3, 5, 7.
  - Türme bis 9, 12, 16, 20, 24 hoch (vorher bis 13), aussen 10 je Radius niedriger.
  - Belag unter allen Losen, auch unter den Häusern; ein Streifen Garten nur neben dem Haus.
  - Strasse neben dem Gleis nur zwischen zwei Städten. Grund: Stücke zu Fabrik oder Hafen endeten im Nichts.
  - Ein Bahnhof pro Stadt an der ersten Strecke der Stadt in der Liste des Spiels, die anderen Strecken enden am Rand mit Prellbock (`stationRoute`). Unter dem Bahnhof eine Fläche aus hellem Stadtboden. Grund: Städte mit drei Strecken hatten drei Bahnhöfe, einige davon im Wald.
  - Musterbild `docs/assets/runde11/stadt_vergleich2.png`.

## Runde 10: Pixel-Version einfacher, leichter, klarer (ab 05.12.2026)
Auftrag wörtlich und Stand: `doku/pixel-auftrag.md` («Runde 10»), Recherche: `doku/recherche-runde10.md`, Messung: `doku/leistung.md`.
- **Block 1, Speicher und Zoomen:**
  - `PW.mark` zählt nur noch die gemalten Felder statt des ganzen Rückstaus; das war der teuerste Teil beim Zoomen.
  - Die Gebäudelisten pro Kachel werden alle 15 Bilder neu gemacht statt in jedem. Grund: Ein neues Gebäude erscheint so höchstens eine Viertelsekunde später, der Gewinn ist 2 ms pro Bild.
  - Beim Herauszoomen steht die feinere Stufe ein, wie bei Kartenansichten im Netz.
  - Gezeichnete Städte, Fabriken und Häfen gibt es nur noch in der nahen Stufe; bei mittel und weit stehen die Symbole des Spiels.
  - Autos, Busse, Taxis, Velos, Fabrikrauch und Züge am Bahnsteig erscheinen nur beim Spielzoom (2 Bildpunkte oder mehr pro Kunstpixel). Erst dort wird das Stadtbild mit Fahrzeugen gebaut.
  - Keine leuchtenden Fenster mehr in der modernen Stadt, darum auch kein zweites Bild zum Umschalten. Die mittelalterliche Variante ist unverändert.
  - Bei mittel und weit hat jedes Gebiet seine Farbe (34 %) und eine Grenzlinie, auch unter dem Nebel. Entscheid: Der Auftrag verlangt «dauerhaft»; vorher lag die Farbe fremder Länder bei 3,5 % und war damit unsichtbar.

- **Block 2, Städte:**
  - Neue moderne Stadt aus einem Raster: Blöcke von 8 × 8 Kunstpixeln (ein Gebäude 6 × 6 auf Beton), Hauptachsen dazwischen (quer 6, längs 4 breit), Türme in der Mitte, Büros darum, niedrige Blöcke und Häuser aussen. Keine Gassen, Wendeplätze, Gehwege, Parks, Fahrzeuge, Kuppeln, Vororte und kein Bahnhofsplan mehr. Der alte Plan (`cityPlan`) und die mittelalterliche Stadt bleiben unverändert im Code.
  - Sechs Bildstufen nach Level: 1–2, 3–4, 5–6, 7–8, 9–29, ab 30 (`G.PixArt.cstage`). Bis Level 10 also alle 2 Level ein neues Bild. Grösse 4, 12, 16, 36, 48, 56 Blöcke, halbe Breite 11 bis 41 Kunstpixel (vorher bis über 60).
  - Nie über die Grenze: Die Seite nimmt die grösste Stufe, deren Quadrat nur Land des Besitzers enthält (`G.pixStage`, alle 10 Ticks oder bei neuem Level oder Besitzer neu). Entscheid: lieber eine kleinere Stufe als ein abgeschnittenes Bild; die Spielregeln der Level bleiben gleich.
  - Türme höchstens etwa 12 + 2.5 × Stufe hoch, Büros 4 bis 6, aussen 2. Grund: Bei hohen Häusern überall verdeckt die Front jeder Reihe die nächste; die Stadt sah aus wie ein Balkendiagramm.
  - Glaskuppeln weg: Die moderne Stadt hat keine mehr, und die drei Kuppeln des Radars (Stufen C bis E, `DOME`) sind ersatzlos gestrichen; Masten und Halle bleiben.
  - Lichtung: die Umrisslinie der Stadt plus 4 Kunstpixel, ohne Fransen, Zungen und einzelne Bäume. Der Boden wird darum herum sanft eingeebnet. Schatten fallen nur auf den eigenen Boden der Stadt.

- **Block 3, Gleise und Züge:**
  - Neue Strecke (`pixRailGeo` in `src/06_view.js`): von Gebäude zu Gebäude gerade Stücke in 8 Richtungen, entlang, 45° quer, entlang. Jedes Stück 0 oder mindestens 20 Kunstpixel lang. Dafür darf der Bahnhof einer Stadt am Rand entlang rutschen und das Gleis an einer Fabrik oder einem Hafen bis zur Mitte in den Hof laufen. Entscheid: Wo beide Enden keinen Spielraum haben (7 von 243 Stücken auf der Erde nach 3 Minuten), bleibt ein kürzeres Stück; laut Auftrag nicht an Gleisdetails feilen.
  - Schmales Gleis, 3 Kunstpixel statt 7: zwei Schienen, dazwischen Schotter mit Schwellen. Es liegt über Flüssen und Strassen; keine Brücken, Widerlager, Bahnübergänge, Umwege, und die Landschaft biegt keine Flüsse mehr unter dem Gleis zurecht.
  - An jeder Stadt endet das Gleis an einem kleinen Bahnhof: Bahnsteig, Haus mit rotem Dach, Prellbock. Ein Bild für alle Städte. Keine Hallen, Weichen, Vorplätze, Busse, Taxis und abgestellten Züge mehr. Der alte Code bleibt unbenutzt im Code (`pixRailGeoOld`, `trackShapeOld`).
  - Züge von oben: Lok und 3 Wagen, je ein Kasten mit dunklem Umriss in 8 Richtungen; die Wagen in der Farbe des Besitzers mit hellem Dachstreifen, die Lok dunkel mit hellem Fensterband vorne. Wagen, die noch im Hof stehen, fahren gerade aus dem Ende heraus statt zu verschwinden. Fahrplan und Wege der Züge sind unverändert.
- **Block 4, Punkt 18, Bots und Seen (alle Versionen):** Bots bauen Kriegsschiffe nur an Häfen, deren Wasserfläche mindestens 5 % der grössten der Karte hat (`G.seaPort` in `src/05_ai.js`). Entscheid: Ein fester Anteil statt «die grösste Fläche», weil eine Karte mehrere getrennte Meere haben kann; das Kaspische Meer gilt damit als See. Test: `node test/seen.js`.
- **Block 4, Punkt 16, ruhigere Berge (nur Pixel-Version, `src/06h_pixmap.js`):**
  - Ab 1000 m hat das Licht nur noch drei Töne: Schattenseite (0.74), Fläche (1) und Sonnenseite (1.16). Vorher waren es Siebtelstufen von 0.6 bis 1.28.
  - Von den Felsgraten (`crag`) bleibt nur der breite Teil, mit 110 statt 260 m. Der feine Teil hat den Fels körnig gemacht.
  - Keine Steinpixel und keine einzelnen Schneeflecken mehr unter der Schneegrenze.
  - Schnee, seine drei Töne und die Höhenlinien alle 1000 m bleiben.
  - Entscheid: drei feste Töne statt nur einer schwächeren Schattierung. So entstehen grosse, ruhige Flächen, und die Schattenseite bleibt klar (Recherche: wenige Töne pro Fläche, eine Lichtrichtung).
- **Block 4, Punkt 17, Angriffsboote (nur Pixel-Version):**
  - Weit, mittel und nah zeigt ein Truppenboot ein Zeichen fester Grösse (15 × 9 Bildschirmpixel, `boatBadge` in `src/06_view.js`): Rumpf mit Bug in der Farbe des Besitzers, weisses Steuerhaus, dunkler Umriss, heller Rand. Es zeigt nach links oder rechts, je nach Fahrtrichtung.
  - Ab etwa Zoom 5 (Rumpf mindestens 24 Pixel lang, `BADGE_MIN`) erscheint das Modell. Rumpf und Deck sind jetzt in der Farbe des Besitzers (vorher olivgrün, die Farbe nur als Streifen), mit hellem Deckrand.
  - Handelsschiffe und Kriegsschiffe sind unverändert.
  - Entscheid: ein Zeichen fester Grösse statt eines grösseren Modells. Ein Modell, das weit weg wächst, verdeckt Küste und Häfen. Das Zeichen bleibt überall gleich gut lesbar (Recherche: Form und Teamfarbe mit dunklem Umriss).
- **Schluss:**
  - Neue Szene 170 in «Änderungen» (nur Pixel-Seite): Eine Stadt wächst alle 6 s eine der sechs Stufen weiter, die Bahn fährt von der Fabrik zum kleinen Bahnhof, alle 12 s läuft ein Truppenboot nach Ostland aus. Die Berge stehen oben links.
  - `test/seen.js` prüft zusätzlich einen Bot, der nur einen Hafen am See hat: Er baut kein einziges Kriegsschiff.

## Runde 9: Pixel-Version, Stadtplan umbauen statt flicken (ab 05.12.2026)

- **Phase 0, Aufräumen:** `doku/pixel-auftrag.md` war 361 KB gross und füllte jede neue Sitzung. Runde 1 bis 8 liegen unverändert in `doku/archiv/pixel-auftrag-runde1-8.md`; die neue Datei hat nur noch die offenen Fehler von Runde 8 (eine Zeile pro Fehler), «In Ordnung» von Runde 7 und den Auftrag von Runde 9. Prüferantworten kommen in `doku/pruefer/`. Dieses Protokoll ab Runde 6 rückwärts liegt in `doku/archiv/aenderungen-bis-runde6.md`; Entscheid: auch die älteren Einträge zum Spiel (vor den Runden) mitverschieben, weil sie alle älter als Runde 7 sind und die Verweise darauf (Datumsangaben in `erde.md`, `langes-spiel.md`, `testschalter.md`, `leistung.md`, `neuheiten.md`, `stil.md`) auf das Archiv angepasst wurden. Vergleichsbilder von Runde 1 bis 6 aus `docs/assets` gelöscht (in der Git-Geschichte); das Spiel lädt keine davon.
- **Phase 0b, Messung geschärft:** `test/pixfehler.js` misst jetzt, was man sieht: das Bild jeder Stadt in Teilen (Gebäude, Bäume, jedes Fahrzeug, Glas, ohne ihre Schatten) gegen die Klassen der Landschaft (Fahrbahn, Gehweg, Gleis, Bahnsteig), den Bildschirm (Farben einer Fahrbahn, Schatten) und die mittlere Stufe (`PW.testRender` mit Stufe, nur für Tests). Bögen werden mit einem Kreisbogen zwischen den zwei Geraden verglichen (S zwischen parallelen Gleisen: zwei Bögen mit Radius (L² + h²) / 4h; Abweichung über 1.2 Kunstpixel ist eine Treppe), dazu der Radius selbst (unter 12) und gerade Schrägen über 6 Kunstpixel. Entscheid: Prüferstellen, die im letzten Stand von Runde 8 nicht mehr zu sehen sind (die Prüfer sahen frühere Versuche), gelten als «nicht mehr vorhanden», nicht als Lücke der Messung; drei bleiben offen und werden in ihrer Phase zuerst gemessen. Neue Hilfen: `tools/runde9_bilder.sh` (alle Bilder einer Runde), `tools/png_palette.py`.
- **Phase 1, Versuch 1, Stadtplan:**
  - Eine Stadt ohne Bahn bekommt kein Bahnhofsgebäude. Ein Gleisfeld ohne Anschluss sah aus wie ein Fehler; der Platz geht an den Park oder an Häuser.
  - Die Seite des Bahnhofs kommt aus einer einzigen Regel, wie im Auftrag verlangt. Läuft eine Strecke nach Osten und keine nach Westen, liegt der Bahnhof östlich, sonst westlich. So kreuzt kein Streifengleis die Spalte der Strecke.
  - Das Empfangsgebäude D/E steht am Westende der Halle, über deren Breite, damit der Vorplatz mit Bus und Taxis daneben Platz hat.
  - Weichenstrecken 24 und 28 Kunstpixel lang. Kürzer gibt es keinen Bogen mit Radius 12 oder mehr.
  - Schräge Stücke der Strecke werden ausserhalb der Flüsse zu einem Z oder zu einem S mit Radius 20 (`axisLine`), ein kurzer Sprung zu einem S. Grund: Eine Schräge im Pixelraster ist immer eine Treppe. Am Fluss bleibt die Querung, wie sie war.
  - Zeilen, die weniger als 1,6 Kunstpixel auseinander liegen, werden gleichgesetzt. Grund: Ein Sprung von 1 Pixel liest sich immer als Bogen mit Radius 6,5.
  - Geht die Strecke hinter einer Halle senkrecht weiter, biegt sie in einer Ecke statt in einem S. Liegen zwei Hallen auf derselben Zeile, verbindet sie eine gerade Linie.
  - Häuschen meiden auch das gezeichnete Gleis, nicht nur den Weg der Bahn: auf der Seite und im Worker der Landschaft mit denselben Feldern (`PW.railTiles`).


## Runde 8: Pixel-Version, Fehler aus Runde 7 nach Phasen (ab 04.12.2026)
Auftrag wörtlich, Prüferantworten, Messungen und Stand: `doku/pixel-auftrag.md` («Runde 8»). Jede Phase hat eine Messung in `test/pixfehler.js`, die auf dem Stand von Runde 7 rot war und jetzt 0 zeigt. Alles nur in der Pixel-Version und nur Anzeige. Entscheide:
- **Phase 1, Gleise:** Bögen ohne Knick (Ende eines Bogens nicht mehr kürzer als das andere), Werkgleis der Fabrik auf der trockenen Seite, gerade Ausfahrt ohne S, wo die Zeile schon stimmt, Strassen am Gleis mit Bahnübergang oder Wendeplatz statt stumpf.
- **Phase 2, Bahnhof D/E:** Das Portal unter dem Vorplatz las sich nicht als Tunnel (Prüfer Phase 0). Darum läuft das Gleis jetzt von hinten in die Halle; Vorplatz und Empfangsgebäude liegen an der Hauptstrasse, ohne Gleis dazwischen. Der Bahnhof steht östlich oder westlich der Strasse nach Süden, nach den Strecken und der Stadtform. Bei einer Strecke nach Norden oder Süden steht er immer im Westen: Die Bahnspalte liegt westlich dieser Strasse, ein Bahnhof im Osten musste genau auf der Kreuzung in sie einbiegen.
- **Glashalle:** Der Prüfer wählte aus drei Mustern Variante A (Rippen in Feldern von etwa 5 Kunstpixeln). Das Glas zeigt den Boden des Plans darunter eine Palettenstufe heller, die Gleise laufen ohne Versatz durch (die Halle steht um ihre Höhe zurückgesetzt), die Enden sind offen, die Kante wirft Schatten. An beiden Enden ein Gleisvorfeld aus Schotter, die Stummel verschieden lang, damit die Prellböcke keinen Rahmen bilden.
- **Empfangsgebäude** niedrig und flach vor der Halle, ohne Turm (er stand mitten im Gleisfeld).
- **Nahe Nachbarstädte:** Überlappen sich die Quadrate zweier Städte, bleiben die Punkte der Hallenausfahrt der einen; zwischen zwei Bahnspalten ein S 1:3 statt eines Rücksprungs.
- **Phase 2, Versuch 2 (Prüfer: Hallengleise ohne Anschluss, kein Vorplatz, Bahnsteige als Linie, keine Taxis, Gebäude längs):**
  - Jedes Hallengleis hat eine Weiche: Am Ende, an dem die Strecke hinausgeht, läuft das mittlere Gleis ins Streckengleis, am anderen Ende das nördliche ins mittlere. Beide Weichen liegen unter dem Glas (S-Bogen über 14 Pixel); der Bahnsteig zwischen den zwei Gleisen ist dort kürzer. Ausserhalb der Halle ist kein Platz: Der Bahnhof hat drei Zellen (56 Pixel), davon brauchen die S-Bögen der Strecken an den Enden je 12. Eine vierte Zelle liegt ausserhalb der Stadt.
  - Das S der Strecke aus der Halle zum Bahnstreifen ist 12 statt 16 Pixel lang (6 Zeilen, 1:2), damit die Halle bei Strecken an beiden Enden 32 Pixel lang bleibt.
  - Empfangsgebäude quer am Kopf: An einem Ende ohne Strecke steht es quer zu den Gleisen in den Zeilen der Halle, die Gleise enden davor an Prellböcken; davor ein Platz bis zur Hauptstrasse. Mit Strecken an beiden Enden gibt es keinen Kopf; dann steht es niedrig auf dem Vorplatz an einem Ende.
  - Bus und Taxis in einer Reihe auf dem Vorplatz, das Pflaster sichtbar darum. Der Bus hat ein blaues Dach mit hellem Streifen und dunklen Scheiben an beiden Enden (vorher grau wie das Gebäude).
  - Bahnsteige drei Zeilen hell ohne dunklen Rand (der Rand und das Gleis daneben liessen nur eine helle Linie übrig). Der Zug steht auf dem nördlichen Gleis, nur wo es gerade ist.
  - Halle niedriger (Wand eineinhalb statt zwei Zeilen über dem Vorplatz).
- **Phase 2, Versuch 3 (Prüfer: Bahnsteige versetzt statt nebeneinander, Hallenende durch eine Betonplatte zu, blindes Gleisende an der Hallenkante, kein Empfangsgebäude im Durchgangsbahnhof):**
  - Statt je einer Weiche an beiden Enden eine Leiter am Ende der Strecke: Vom Streckengleis zweigen das nördliche Gleis (Bogen über 12 Zeilen, 22 Pixel) und das mittlere (6 Zeilen, 14 Pixel) ab und enden in derselben Spalte. Ab dort liegen beide Bahnsteige nebeneinander bis zum anderen Ende. Die Weichen bleiben unter dem Glas: Der Bahnhof hat drei Zellen, und die Leiter im Freien hätte die Halle auf 7 Pixel gekürzt.
  - Am anderen Ende laufen alle Stummel gleich weit hinaus (2 Pixel) zu Prellböcken in einer Reihe. Die Schotterflächen um die Stummel (die «Betonplatte») sind weg; Schotter liegt nur noch unter den Gleisen.
  - Das Empfangsgebäude am Kopf steht 3 Pixel näher an der Halle, durch eine Zeile Schotter von den Prellböcken getrennt. Die Halle wird dadurch 2 Pixel länger.
  - Durchgangsbahnhof (Strecken an beiden Enden): Das Empfangsgebäude steht quer auf dem Vorplatz, so hoch wie am Kopf, der Bus auf der einen, die Taxis auf der anderen Seite.
  - Bus und Taxis eine Zeile näher an der Hauptstrasse, damit die Wand der Halle über ihnen sichtbar bleibt.
  - Messung «Weniger als 3 Gleise unter der Halle»: zählt jetzt pro Spalte die getrennten Schwellenreihen, Bogen mitgezählt; mehr als die Hälfte der Spalten muss drei haben (die Leiter nimmt den Rest).
- **Phase 3, Haltestelle A:** Drei Velos statt vier, je zwei dunkle Räder und ein farbiger Rahmen, unter einem hellen Ständer, auf Pflaster statt Schotter (der Prüfer des Musterbilds las die Stege als Kies). Unterstand einen Pixel kürzer, damit zwischen Unterstand, Velos und Häuschen je ein Pixel frei bleibt. Der Prüfer des Musterbilds nannte die Velos ohne Hinweis («vier Velos im Veloständer, von oben gesehen», wahrscheinlich).
- **Phase 3, Bahnhof B/C:** Der Bus an der Haltestelle steht eine Zeile weiter nördlich; seine Kante lag über der Treppe des Hausbahnsteigs.
- **Phase 3, Versuch 2 (Prüfer: Dach von A nicht als Dach lesbar, Häuschen und Dach wie Autos, Weiche von B/C eine Treppe, Bahnsteige im Ton des Kiesrands):**
  - A: Das Dach liegt lang und flach über dem Bahnsteig, auf Stützen, hell ohne Streifen, mit einer hellen Kante an der Nordseite; sein Schatten fällt aufs Gleis. Das Häuschen ist 4 statt 3 Pixel breit. Die Velos stehen zwei Zeilen weiter nördlich, damit das Dach sie nicht verdeckt.
  - Bahnsteige hellgrau-blau (#b1bdd0) mit weisser Kante statt im Ton des Betons, der neben dem Gleis wie Kies aussah.
  - B/C behält immer seine zweite Zelle, auch ohne Strecke nach Osten: Die Weiche ist ein Bogen über 20 Pixel statt einer Treppe 1:1 über 8. Unter dem Bogen werden die Schwellen des Streckengleises wieder gelegt (sie fehlten, die Weiche «zerfiel»).
  - Bus und Unterstand einen Pixel weg vom Empfangsgebäude.
- **Phase 4, eine Fahrbahnfarbe:** Die Strassen der Pläne liegen unter der Tönung des Gebiets, die Strassen der Strecken wurden danach ungetönt gezeichnet; darum wechselte eine Strasse fleckweise zwischen Grau und getöntem Grau. Jetzt wird die Überlagerung (Tönung, Grenzen, Nebel) nach allen Strassen der Strecken noch einmal gezeichnet, nur innerhalb dieser Strassen (`PW.reOverlay`). Kosten: die Kacheln im Bild noch einmal, mit einem Pfad beschnitten, einmal pro Bild.
- **Phase 1, Versuch 3: Halbschranken.** Jeder Bahnübergang las sich als Kasten aus zwei Balken und vier Pfosten. Jetzt auf jeder Seite des Gleises eine Schranke über die Hälfte der Strasse, über Kreuz, mit einem Pfosten an ihrer Wurzel.
- **Phase 4, Strassen ohne blindes Ende:**
  - Jeder Stadtplan schliesst am Schluss seine offenen Enden selbst (`closeEnds` in `cityPlan`): erst geradeaus an eine Strasse innerhalb von 32 Pixeln anschliessen, sonst ein Wendeplatz (Radius 6 oder 5, frei von Häusern und Gleisen, Häuser am Rand), sonst den Stummel bis zur Kreuzung zurücknehmen. Eine Zufahrt, die an einem Haus endet, bleibt.
  - Wendeplätze an Allee und Strasse nach Süden auch ohne Strecke; Gassen ins Land nur, wo eine Strecke hinausgeht; die Hintergassen der Form «Hauptstrasse» enden an der Allee statt darüber (heller Fleck auf der Fahrbahn).
  - Die Strasse neben einer Strecke endet, wo ein anderes Gleis sie verdrängt, in einem Wendeplatz neben der Fahrbahn; hat er dort keinen Platz, endet die Strasse weiter hinten, wo er Platz hat. Kurze Reste (unter 16 Pixeln) zwischen zwei verdrängten Stücken und Nasen am Rand eines Hofs fallen weg.
  - Zufahrt der Fabrik beginnt im Hof (vorher am Rand im Gras, am Kamin).
  - Asphalt der Pläne ohne Licht vom Hang: eine Fahrbahnfarbe, gleich wie die Strassen der Strecken.
  - Eine Strasse der Stadt, die an der Küste ein paar Pixel ins Meer reicht, liegt auf aufgeschüttetem Land (Kai) statt abgeschnitten.
  - Ein Stück Strasse, das an beiden Enden von Gleisen verdrängt wird und so von Wendeplatz zu Wendeplatz nirgends hin führt, fällt bis 128 Pixel Länge weg (vorher nur unter 16).
  - Eine Zufahrt, die an einem Gleis endet, ohne es zu queren, wird bis zur Kreuzung zurückgenommen (`closeEnds`).
  - Der Gehsteigring eines Wendeplatzes liegt nicht über einem Platz, Parkplatz oder einer Strasse daneben (ein Bus am Bahnhof stand sonst halb auf dem Gehsteig).
  - Die Verbreiterung der Strasse vor der Allee (`tw`) gilt nur vor einer Stadt, nicht vor einem Fabrikhof: dort blieb eine Nase von einem Pixel am Ende.
- **Phase 4, Flüsse unter geraden Gleisen rechtwinklig:** Unter einem geraden Stück Gleis (ein Feld oder länger) läuft ein Fluss 14 Pixel beidseits der Linie quer, und biegt danach über 12 Pixel in seinen Lauf zurück. Damit queren Bahn und Strasse daneben auf zwei Brücken übereinander statt versetzt unter 45°. Die Kacheln bekommen die geraden Stücke als eigene Einträge (`railLegs`, Art 98). Liegt ein zweites paralleles Gleis nahe, bleibt der Fluss bis zu dessen Linie gerade. Nicht über Pflaster und Gebäude eines Plans (4 Pixel Abstand, bis 8 Pixel verschoben, sonst bleibt der Fluss). Der gerade Fluss liegt dort, wo er die Linie heute quert (die Brücke bleibt am Ort); Reihen, in denen der Fluss schon so liegt, bleiben, was auch daneben liegt (so geht es zwischen Fabrikhof und Stadt); ein paralleles Gleis zählt nur, wenn der Fluss auch dieses quert. Das Werkgleis der Fabrik fragt den Fluss vor der Verschiebung (`riverPx(…, true)`, Maske 4 und 5), sonst schaukelten sich Gleis und Fluss gegenseitig auf. Die Brücken der Seite rechnen neu, sobald eine Kachel neu kommt (`stamp` in `riverKey`).
- **Messung «strassen» genauer:** Enden unter einem Haus, am Bildrand und eine Zufahrt im Fabrikhof zählen nicht als offen; ein Strassenende neben einem Hof bis 6 Pixel seitlich zählt als am Hof. In «gleise» zählt der Rand einer Strasse, die ein Gleis im Bogen schräg quert (die Strasse läuft längs des Halts über mehr als 12 Pixel weiter), nicht als Ende am Gleis.
- **Messung «spät» reproduzierbar:** Das Spiel auf der Erde startet mit einem Zufallswert, und die Wartezeit lief nach der Uhr. Die Tests setzen jetzt einen festen Startwert und rechnen eine feste Zahl Ticks (`test/pixfehler.js`, `test/pixshot.js`). Nur Tests, das Spiel bleibt.
- **Phase 4, Versuch 2, Bahnhofsboden doppelt (Prüfer grob 4):** Wächst eine Stadt in die nächste Stufe, ist sie einen Tick lang eine neue Einheit, die Strecke nennt noch die alte. `railDirs` suchte die Richtung über die `id` und fand keine; die Kachel wurde mit dem Bahnhof auf der anderen Seite gerechnet und blieb so, während die Seite die Gebäude richtig zeichnete (Hochhaus auf Gleisen). Jetzt nach dem Feld der Stadt. Dazu forderten die mittlere Stufe als Ersatz ohne Gebäude und das Vorwärmen mit Gebäuden dieselbe Kachel im selben Bild an; sie wurde ohne Ende neu gerechnet (400 Aufträge in 40 s). Ein Ersatz ohne Gebäude nimmt jetzt jedes Bild der Kachel.
- **Phase 4, Versuch 2, Wendeplätze ohne Zufahrt (grob 2):** Der Gehwegring eines Wendeplatzes am Ende der Achse lief quer über die Mündung seiner eigenen Strasse, ebenso der äussere Gehweg des Rings über die Strasse nach Süden; beide sind jetzt Fahrbahn. Querstrassen westlich der Strasse nach unten endeten vor dem Grünstreifen der Gleisspalte (x −6 bis 1) und gehen jetzt bis zur Strasse. Strassen, die vom Kreuz der Hauptachsen aus nicht erreichbar sind (ihr Weg lag unter einem Häuserblock, Form 5 nördlich des Bahnhofs), werden Rasen, bevor Enden geschlossen werden (`unlinked` in `closeEnds`).
- **Phase 4, Versuch 2, Häuser auf der Hauptstrasse (grob 1):** Das Bild eines Hauses reicht etwa 9 Kunstpixel über seinen Grundriss. Die Häuser am Stadtausgang stehen jetzt ab 18 (statt 11) südlich der Achse, die Häuschen der Vorstadt 22 (statt 13) südlich einer Strasse quer und 17 östlich einer Strasse nach unten. Dazu kannten die Häuschen nur die Eckpunkte der Strecken (ein Weg speichert nur seine Ecken): jetzt jedes Feld dazwischen (`PW.railCells`), und kein Gleisfeld unter dem ganzen Bild des Häuschens (`railBox`), auch nicht in der Kurve gleich nach der Stadt.
- **Phase 4, Versuch 2, eine Fahrbahnfarbe (grob 3):** Die Kachel tönte den Boden der Stadt nicht (Maske 2), die Strassen der Strecken werden seit Versuch 1 getönt; am Stadtrand sprang die Farbe von Grau zu Mauve. Jetzt liegt die Fahrbahn der Stadt (Asphalt, Mittellinie) unter der Tönung wie die Strasse draussen; Gehweg und Plätze bleiben ungetönt.
- **Messung «strassen» erweitert:** «Strasse oder Wendeplatz ohne Zufahrt» (ein Stück Fahrbahn von 60 bis 800 Pixeln ohne Verbindung, Wege unter Gebäuden zählen nicht, ein Bahnübergang verbindet) und «Gebäude auf der Fahrbahn» (deckende Pixel eines Häuschens über einer Strasse, oder ein Haus des Plans, dessen Bild zusammenhängend bis auf die Mittellinie oder eine Strasse von draussen reicht; Busse und Taxis zählen nicht).
- **Phase 3, Versuch 3 (Velos, Auto, Treppen):** Velos 2 breit und 3 lang (halb so lang wie ein Auto), ein Auto auf dem Kies von A, die Treppen von B/C eine Reihe tief an der Längskante der Bahnsteige. Phase 3 ist nach drei Versuchen abgeschlossen; was offen bleibt und warum steht in `doku/pixel-auftrag.md`.
- **Phase 4, Versuch 3, Gebäude über der Hauptstrasse (Prüfer grob 3):** Das Bild eines Gebäudes steigt 0.75 seiner Höhe über den Grundriss. Die vorderste Reihe südlich der Achse quer (Mittellinie y 5 bis 6) bleibt jetzt mit Dach, Umriss und Fahne des Rathauses unter der Mittellinie und ist so niedrig wie nötig; Hohes (Stadion, Türme, Bürohäuser) steht nicht mehr in dieser Reihe. Bäume der vordersten Reihe stehen ab 15 (ihre Krone zeigt sich etwa 7 über dem Fuss), die Bäume des Rathausplatzes neben dem Brunnen statt am Rand zur Achse. Die Messung zählt jetzt jedes Gebäude des Plans, nicht nur Häuser.
- **Phase 4, Versuch 3, Bus über der Treppe (Phase 3 grob 2):** Der Umriss des Busses lag eine Reihe weiter als gerechnet auf der Treppe des Hausbahnsteigs; die Treppe liegt eine Reihe tiefer, die Messung rechnet den Umriss mit.
- **Phase 5, Form 1 immer quer:** Der Bahnhof steht immer quer an der Strecke und belegt drei Zellen. Bei einer Hauptstrasse nach unten stand er drei Zellen quer ab; doppelt so lang wie breit ginge nur mit über 200 Kunstpixeln Länge, Städte liegen aber nur etwa 90 auseinander. Die Hauptstrasse läuft darum immer quer, dem Bahnhof entlang (`townForm`, Szene 169). Statt eines Wendekreises endet sie an einem Platz mit Baum und Gehweg rundum.
- **Phase 5, nahe Städte:** Liegen zwei Städte so nah, dass sich ihre Pläne überdecken (eine lange Stadt neben einer anderen), gehört ein Pixel des Bodens und ein Gebäude nur der Stadt, deren Mitte näher liegt (`G.PixMap` Boden, `PW.placeOf` lässt das Gebäude aus). Vorher lag die Gasse der einen unter dem Haus der anderen.

## 05.12.2026, Runde 7: Pixel-Version, Aufräumen nach Runde 6
Auftrag wörtlich, Prüferantworten, Messungen und Stand: `doku/pixel-auftrag.md` («Runde 7»). Alles nur in der Pixel-Version und nur Anzeige; Spielregeln, Wege und Fahrplan der Züge, die anderen Versionen und die mittelalterliche Variante bleiben (`det.js`, `posture.js`, `SUM=1 stress.js` gleich wie main, `pixgleich.js` gleich). Entscheide:
- **Bahnhof D/E umgebaut statt verschoben:** Der Bahnstreifen liegt in jeder Stadt direkt nördlich der Hauptstrasse, darum lag das Gleis zwischen Empfangsgebäude und Strasse. Jetzt stehen Vorplatz und Empfangsgebäude bis an die Hauptstrasse, die Halle liegt dahinter. Eine Strecke von Westen läuft unter Vorplatz und Gebäude durch (Portal an der Strasse nach Norden, der Zug wird dort nicht gezeichnet). Der andere Weg, die Gleise nach Norden hinter das Gebäude zu führen, hätte vor dem Bahnhof Platz für Rampen gebraucht, den die Nachbarzelle und die Strasse nach Norden nicht haben.
- **Glashalle über zwei Gleisen statt drei:** Die Weichen lagen unter dem Dach und lasen sich als Striche. Mit zwei Gleisen passt die eine Weiche als Bogen östlich der Halle ins Freie; dafür zwei Bahnsteige und ein Dach mit First und heller Nordhälfte. D und E haben immer drei Zellen (vorher ohne Stadtform zwei, die Halle wäre zu kurz geworden).
- **Weichen als S-Bogen** (`smoothS`) statt einer geraden Schräge 1:2, die die Prüfer als 45°-Treppe lasen; B/C über 20 statt 16 Pixel.
- **Bögen teilen ihr Stück** (`roundLine`): Zwei Ecken nahmen zusammen bis 120 % eines Stücks, das Gleis lief zurück und der Bogen wurde eng (Einmündung in Szene 167). Jetzt höchstens 100 %.
- **Werkgleis** mit Radius 16 Kunstpixeln an der Ecke zur Hofseite.
- **Strassen:** Welle neben dem Gleis entfernt (Stufen); Verjüngung am Stadtrand; Rand der Landstrasse nicht über der Allee; Bahnübergang auch bei einer Strasse auf nur einer Seite des Gleises; Wendeplatz an Enden ohne weiterführende Strecke (vorher stumpf im Gras); Gassen nördlich des Bahnstreifens bis zur Hauptstrasse, wo kein Gleis liegt; keine Strassen an den Seiten und hinter dem Bahnhof.
- **Keine Schatten auf Fahrbahn und Bahnstreifen:** Der Schatten der Hochhäuser lag als dunkler Block auf Schienen und Asphalt. `castShadows` kennt jetzt «kein Schatten» (−1) für einen Boden.
- **Taxistand:** drei Taxis nebeneinander statt untereinander (las sich als gestreifter Pfosten).
- **See der Szene 169** aus sieben Kreisen (vorher drei, ein Achteck).
- **Start:** Kachel behält ihre alte Überlagerung beim Neurechnen (die Allee war kurz getönt, weil die gröbere Vorlage galt); grobe Vorlage der nahen Ansicht Stufe 3; nahe Stufe in Stücken von 32 × 32 Feldern.
- **Nach der Schlussprüfung (Antwort 3):**
  - **Portal bei einer Strecke von Westen:** Die Bedingung war vertauscht (`west` heisst im Plan «keine Strecke von Westen»), darum lag in Städten mit Strecke von Westen das Gleis vor dem Bahnhof. Jetzt Portal und Abdeckung genau dort.
  - **Keine Lücke in der Allee:** Die Wendeplätze zählen nicht mehr zur Grösse des Plans, an der die Landstrasse abgeschnitten wird; die Allee läuft auf den Seiten mit Strecke bis zu diesem Rand (`toR`).
  - **Keine Häuser auf Wendeplatz und Allee:** Die Häuschen am Stadtrand beginnen 16 statt 8 Kunstpixel nach dem Rand des Plans.
  - **Form «Hauptstrasse»:** Häuser so niedrig, dass die Gassen nördlich der Allee sichtbar bleiben.
  - **Fabrik neben dem Fluss:** Das Werkgleis eines verschobenen Hofs endet nicht mehr an einem Prellbock vor dem Hof.
  - **Bahnhof:** Bus frei vom Empfangsgebäude; Hausbahnsteig von B/C endet mit dem Gleis statt im Gras.
- **Nach der zweiten Schlussprüfung (Antwort 4):**
  - Das Portal der Einfahrt unter dem Vorplatz ist eine Mauer mit dunkler Öffnung, breiter als das Gleis; vorher las es sich als zwei dunkle Pixel neben einem Bus auf dem Gleis.
  - Bus und Wartehäuschen der Stufen D/E stehen auf dem Vorplatz nördlich des Bahnstreifens, nicht mehr über dem verdeckten Gleis.
  - Die Strasse nach Norden, die am Bahnhof endet, läuft in den Vorplatz statt stumpf daneben zu enden.
- **Bewusst nicht geändert:** keine Spielregel betroffen; offen geblieben sind Punkte, für die die Zeit nicht reichte (Liste in `doku/pixel-auftrag.md`, «Stand Runde 7»).
- **Leistung:** bis scharf gleich wie Runde 6 (1.48 s gegen 1.41 s), Ziel unter 1 s nicht erreicht; Handy nicht langsamer (39.5 ms gegen 41.3 ms). Zahlen in `doku/leistung.md`.
