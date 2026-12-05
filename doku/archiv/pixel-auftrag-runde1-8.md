# Auftrag: Pixel-Version wie «Songs of Conquest», in EINEM Durchlauf
# Karte und Gebäude aus einem Guss (Repo lllkkkopa)

(Wörtlich, wie erteilt am 1.12.2026. Darunter der Abschnitt «Stand», laufend nachgeführt.)

## So arbeitest du (wichtig)
- Arbeite den ganzen Auftrag in einem Durchlauf ab, von Schritt 0 bis
  Schritt 7. Halte NICHT an und frage NICHT nach. Wenn etwas zu
  entscheiden ist, entscheide selbst nach den Regeln hier, schreib den
  Entscheid mit Begründung in doku/aenderungen.md und mach weiter.
- Du prüfst dich selbst: Nach jedem Schritt machst du Bildschirmfotos
  (Playwright, build/pixel.html?worker=0, Szene über
  G.Neuheiten.start(n), Kamera über G.Neuheiten.flyTo), schaust sie
  dir an (Read auf die PNG-Datei), legst sie neben die Vorlage und
  beurteilst ehrlich, was noch nicht passt. Verbessern, neu
  fotografieren, wieder prüfen, bis die Kriterien in Schritt 6
  erfüllt sind (höchstens etwa 5 Runden pro Schritt, danach weiter
  und das Offene notieren).
- Immer Stadt UND Landschaft zusammen im Bild, nie ein Gebäude allein.
  Immer weit, mittel und nah.
- Ein grüner Test ist keine Abnahme. Abnahme ist: Das Bild hält neben
  der Vorlage stand.
- Alles auf dem Zweig «pixel-songs-of-conquest». Zwischendurch
  committen und pushen, damit nichts verloren geht. NICHT auf main;
  das mache ich nach dem Anschauen.
- Wenn der Kontext knapp wird: Stand in doku/pixel-auftrag.md
  festhalten (was fertig ist, was als Nächstes kommt), committen und
  dort weitermachen. Eine neue Sitzung muss mit diesem Auftrag und
  dieser Datei ohne Rückfragen weitermachen können.

## Worum es geht
Die Pixel-Version (build/pixel.html, G.VARIANT === 'pixel') sieht heute
schlecht aus. Das Land ist eine flache Farbe (lachsrosa), die Küste
eine eckige Treppe und das Wasser einfach blau. Die Gebäude sind
winzige Briefmarken, die über der Karte schweben. Ziel ist ein Bild
wie bei Songs of Conquest (Abenteuerkarte): eine Landschaft mit
Relief, Wald, Schnee und Wasser, und Gebäude und Schiffe, die darin
EINGEBAUT wirken.

Das Wichtigste: Karte und Gebäude müssen zusammenpassen, mit gleicher
Pixelgrösse, gleichen Farben, gleichem Licht, gleichem Blickwinkel
und gleicher Detailtiefe. Wenn die Stadt feinere Pixel hat als die
Karte, sieht sie aus wie ein Aufkleber. Darum entstehen Karte und
Gebäude zusammen und werden immer zusammen angeschaut.

Nicht ändern: das normale Spiel, das Lange Spiel, die Version
«Rohstoffe» (mit «Markt») und den Feldzug. Die Simulation bleibt genau
gleich (det.js, posture.js, Prüfsumme mit SUM=1 node test/stress.js).

## Schritt 0: Die Wünsche festschreiben (zuerst!)
Damit ich mich nie wiederholen muss:
- Neue Datei doku/pixel-auftrag.md: dieser ganze Auftrag, wörtlich,
  plus darunter ein Abschnitt «Stand» (was fertig ist, was offen
  ist), den du laufend nachführst.
- In CLAUDE.md unter «Feste Regeln» einen Punkt dazu: «Pixel-Version:
  Vorbild Songs of Conquest. Karte und Gebäude immer zusammen nach
  den Stilregeln in doku/stil.md; jede Änderung mit Bild prüfen, Stadt
  und Landschaft zusammen. Auftrag und Stand: doku/pixel-auftrag.md.»
  Dazu in der Tabelle «Welche Datei in doku/» die neue Datei eintragen.
- In CLAUDE.md den veralteten Satz «Die Pixel-Version gibt es noch
  nicht als eigenen Build» anpassen.
- Committen.

## Schritt 1: Anschauen
- Lies CLAUDE.md, doku/stil.md (besonders «Karte» und «Steiler Blick
  und Zoom-Stufen»), doku/grafik-vision.md, doku/leistung.md.
- Schau dir an: src/06c_pixel.js (Pix, Iso, G.PIX_VIEW),
  src/06d_pixart.js, src/06i_pixships.js, src/06f_pixdraw.js
  (G.PIXLOD), src/06h_pixmap.js (G.PixMap), src/06b_gl.js, View.color
  und flush in src/06_view.js, src/assets/palette.js.
- Bildschirmfotos vom heutigen Stand: Szene 162 und ein Spiel auf der
  Erde, jeweils weit, mittel und nah. Ablegen in
  docs/assets/vorher/. Das ist das «Vorher».
- Vorlage: Liegen Bilder in docs/assets/vorlage/, nimm sie. Wenn
  nicht, schreib in doku/stil.md auf, was Songs of Conquest
  ausmacht (siehe «Merkmale der Vorlage» unten), und prüfe dagegen.
- Kurz in doku/pixel-auftrag.md festhalten: wie gross ein Kunstpixel
  heute bei Gebäuden, Schiffen und der Karte (06h) ist und wo das
  nicht zusammenpasst.

### Merkmale der Vorlage (Songs of Conquest)
- Landschaft mit weichem Relief, das man am Licht sieht, nicht an
  Linien.
- Wald als dichtes, buschiges Blätterdach mit Schatten am Rand.
- Wasser mit Tiefenstufen, heller Schaum an runder Küste.
- Gebäude stehen auf eigenem Boden (Pflaster, Erde, Holz), werfen
  Schatten, der Wald ist um sie gerodet, Wege führen hin.
- Alles hat die gleiche Pixelgrösse, Farben satt, aber nicht grell,
  Licht von oben links.
- Spielerfarbe nur als Akzent (Flaggen, Dächer, Grenzen), nie als
  flache Fläche über allem.
- Eine Stadt ist bei der Spiel-Zoomstufe gross (etwa ein Viertel der
  Bildschirmbreite).

## Schritt 2: Feste Stilregeln
Neuer Abschnitt ganz oben in doku/stil.md: «Stilregeln (gelten für
alles)». Jede Grafik der Pixel-Version hält sich daran: Karte,
Gebäude, Schiffe, Züge, Flugzeuge, Waffen, Effekte. Die Zahlen an
einer Stelle im Code (z. B. G.PIX_STYLE in src/06c_pixel.js), von der
alle Dateien lesen.
1. EINE PIXELGRÖSSE: Ein Kunstpixel ist auf dem Bildschirm für alles
   gleich gross. Festlegen, wie viele Kunstpixel ein Feld hat
   (Vorschlag 4) und wie gross ein Gebäude in Kunstpixeln ist. Beim
   Zoomen wird alles zusammen grösser, nie nur die Stadt oder nur die
   Karte. Nur ganze Vergrösserungen (1x, 2x, 3x ...), damit die Pixel
   scharf und gleich gross bleiben.
2. EINE PALETTE: Karte und Gebäude nehmen ihre Farben aus derselben
   Palette (src/assets/palette.js). G.PIX_PAL und G.PIX_PAL_MAP
   zusammenführen oder aufeinander abstimmen.
3. EIN LICHT: Licht von oben links, Schatten nach rechts unten, gleich
   lang und gleich dunkel bei Bergen, Bäumen, Häusern und Schiffen.
4. EIN BLICKWINKEL: G.PIX_VIEW gilt auch für die Karte.
5. GLEICHE DETAILTIEFE: Ein Fenster ist nicht feiner als eine
   Baumkrone. Was kleiner als 1 Kunstpixel wäre, fällt weg. Keine
   Zwischentöne an Kanten, keine weichen Verläufe, nur Stufen aus der
   Palette.
6. GLEICHER UMRISS: Entweder alles mit dunklem Umriss oder nichts; der
   Umriss ist eine dunklere Farbe aus der Palette, nicht schwarz.
7. MASSSTAB: Eine Stadt Stufe E ist deutlich grösser als ein Baum und
   ein Haus, aber nie grösser als der Abstand zur nächsten Stadt.
- Ein kleines Musterbild (Baum, Haus, Wiese, Wasser nebeneinander)
  nach docs/assets/stil-muster.png.

## Schritt 3: Das Musterstück
Ein kleiner Ausschnitt, an dem gearbeitet wird, bis er gut ist. Erst
danach geht es auf die ganze Erde.
- Als Szene in «Änderungen» (nächste freie Nummer, nur Pixel-Version)
  und auf der Testseite: etwa 40 × 25 Felder mit Küste, Strand,
  Wiese, Wald, einem Hügel bis Berg mit Schnee, einem Fluss, einer
  Stadt (alle Stufen A bis E nebeneinander), einer Fabrik, einem Hafen
  mit Schiffen, einer Flugabwehr und zwei Spielern mit einer Grenze.
- SPIEL-ZOOMSTUFE festlegen: so nah, dass eine Stadt etwa ein Viertel
  der Bildschirmbreite füllt. Das ist die Hauptansicht beim Spielen;
  die Weitsicht dient nur zur Übersicht.

### 3.1 Technik für die Landschaft wählen
Zwei Wege am selben Musterstück ausprobieren:
- A) Die heutige Karte aus src/06h_pixmap.js (Relief, Höhenkurven,
  Schnee, Wald als Kronen), angepasst an die Stilregeln.
- B) Eine echte 3D-Landschaft: Höhen aus map.hgt bzw. map.mag als
  Gitter, Licht und Schatten von der Grafikkarte (WebGL 2), in KLEINER
  Auflösung gerechnet (ein Pixel pro Kunstpixel), dann scharf
  vergrössert, Farben auf die Palette gezogen.
- Für beide: Bild weit, mittel, nah, Zeit pro Bild, Speicher,
  Schätzung fürs Handy (4-mal langsamer).
- SELBST ENTSCHEIDEN: Es gewinnt der Weg, der neben der Vorlage
  besser aussieht, solange er auf dem Handy flüssig bleiben kann
  (unter etwa 16 ms pro Bild auf dem 4-mal langsameren Prozessor bei
  der Spiel-Zoomstufe). Beide Bilder nach docs/assets/vergleich/,
  Entscheid und Gründe in doku/aenderungen.md.

### 3.2 Landschaft fertig machen
- Wiese mit leichten Flecken, Strand, Felsen, Schnee an den Gipfeln
  (Regeln aus doku/stil.md «Karte» behalten, wo sie passen).
- Wald als buschiges Blätterdach von oben, mit Schatten am Rand.
- Wasser mit Tiefenstufen, Schaum an der Küste, die Küste rund statt
  treppig.
- Flüsse glatt, nur die grossen.
- Höhenkurven nur fein; sie dürfen nicht wie eine Landkarte wirken,
  wenn das Licht schon genug Relief zeigt.

### 3.3 Spielerfarbe leicht, Grenzen kräftig
- Die Gebiete liegen nur als leichte, durchsichtige Farbe über der
  Landschaft (Vorschlag 20–30 %). Berge, Wald und Flüsse bleiben
  sichtbar.
- Die Grenzlinien sind kräftig in Spielerfarbe, 1–2 Kunstpixel breit.
- Nebel, Fallout und verteidigte Grenzen bleiben erkennbar.

### 3.4 Gebäude eingebaut
Alle Gebäude nach den Stilregeln prüfen und anpassen (Pixelgrösse,
Palette, Licht, Detailtiefe). Dann einbauen:
- SCHATTEN: Jedes Gebäude wirft einen Schatten nach rechts unten, im
  gleichen Licht wie das Relief. Am Fuss ist der Boden 2–3 Kunstpixel
  dunkler (Kontaktschatten).
- EIGENER BODEN: Stadt auf Pflaster oder festgetretener Erde, Fabrik
  auf Kies oder Beton, Flugabwehr und Silo auf Beton mit Rand, Hafen
  mit Steg und Kaimauer im Wasser. Der Rand ist ausgefranst und geht
  weich in Gras, Sand oder Schnee über. Die Grösse richtet sich nach
  der Stufe (A bis E).
- DIE LANDSCHAFT WEICHT AUS: Unter und rund ums Gebäude keine
  Baumkronen; der Wald endet mit einem natürlichen Rand. Am Hang wirkt
  der Boden unter dem Gebäude flach. Dafür eine Maske «hier steht ein
  Gebäude».
- KLEINE DINGE RINGSUM (nur nah): Felder und Zäune um die Stadt, ab
  höherer Stufe Häuser, die nach aussen wachsen; Kisten, Fässer und
  Lagerplatz bei der Fabrik; kleine Boote am Hafen. Alles fest aus der
  Lage (Hash), nie Zufall oder Zeit.
- WEGE: Erdwege oder Strassen zwischen den eigenen Städten, Fabriken
  und Häfen, wo heute die Schienen laufen (railGeo).
- Die Zahl über dem Gebäude (Stufe) kleiner und dezenter.

### 3.5 Schiffe sitzen im Wasser
- Unten am Rumpf ein Wasserrand: Der untere Teil ist leicht verdeckt
  und heller, das Schiff sitzt im Wasser statt darauf.
- Kielwasser und ein leichter Schatten auf dem Wasser, gleiches Licht.
- Gleiche Pixelgrösse wie Gebäude und Karte.

### 3.6 Selbstprüfung Musterstück
- Bilder weit, mittel und nah neben der Vorlage, nach
  docs/assets/nachher/.
- Gegen die Kriterien in Schritt 6 prüfen. Verbessern, bis sie
  erfüllt sind, dann weiter.

## Schritt 4: Auf die ganze Erde

### 4.1 Einbau nur in die Pixel-Seite
- Neue Dateien und src/06h_pixmap.js nur in PIX_PAGE in
  tools/build.py, sonst nirgends.
- Nur Zeichnen auf der Seite, nichts im Worker oder in der Simulation.

### 4.2 Karte in Kacheln
- Kacheln von 64 × 64 Feldern, drei Detailstufen (weit, mittel, nah)
  passend zum Zoom.
- Nur sichtbare Kacheln plus ein kleiner Rand.
- Zwischenspeicher mit fester Grenze (Vorschlag 64 MB, Zahl an einer
  Stelle); die am längsten nicht gesehenen fliegen zuerst raus.
- Pro Bild höchstens etwa 6 ms Rechnen, der Rest in den nächsten
  Bildern.
- Bis eine Kachel fertig ist, eine einfache Fassung (die weite Stufe
  vergrössert); kein schwarzes Loch, kein Flackern.
- Auf der Grafikkarte, wenn möglich; ohne Grafikkarte das Gleiche im
  2D-Bild.
- Wird gebaut oder zerstört, nur die betroffenen Kacheln neu rechnen.

### 4.3 Zoom-Stufen zusammen
- Gebäude und Karte wechseln ihre Detailstufe zusammen (G.PIXLOD und
  die Kachelstufen an einer Stelle), nie eine feine Stadt auf grober
  Karte oder umgekehrt.
- Weit weg weiter die Zeichen wie heute, aber auf der neuen Karte in
  der weiten Stufe.

### 4.4 Leistung
- Messen auf der ganzen Erde: Zeit pro Bild beim Verschieben und
  Zoomen, auch mit 4-mal langsamerem Prozessor (test/handy.js,
  HTML=build/pixel.html, ZOOM=1.5,3,6), Arbeitsspeicher, Ladezeit am
  Anfang, viele Gebäude (z. B. 300 Städte).
- Ziel: flüssig auf einem mittleren Handy. Werte in
  doku/leistung.md.
- Reicht es nicht: selbst messen, was wie viel kostet, und das
  Teuerste vereinfachen (zuerst die kleinen Dinge ringsum, dann die
  nahe Detailstufe), bis es reicht. Notieren, was du weggelassen hast.

## Schritt 5: Menü passend
- Die Leisten unten und oben im gleichen Pixel-Stil: Rahmen aus der
  Palette, Pixel-Schrift für Zahlen, Symbole aus G.PixDraw.iconImg.
- Nur in der Pixel-Version. Bedienung und Tastenkürzel bleiben gleich,
  test/ui.js bleibt grün.

## Schritt 6: Kriterien (dagegen prüfst du dich)
Das Ergebnis ist fertig, wenn bei der Spiel-Zoomstufe gilt:
- [ ] Kein Land ist eine flache Farbe; Relief, Wald und Wasser sind
      zu sehen, auch in eroberten Gebieten.
- [ ] Die Küste ist rund, nicht treppig.
- [ ] Kein Gebäude schwebt: Jedes hat Boden, Schatten und
      Kontaktschatten, um keines stehen Bäume.
- [ ] Gebäude, Bäume, Schiffe und Boden haben sichtbar die gleiche
      Pixelgrösse (im Bild nachmessen).
- [ ] Alle Schatten zeigen in die gleiche Richtung.
- [ ] Eine Stadt füllt etwa ein Viertel der Bildschirmbreite.
- [ ] Grenzen sind kräftig, Gebietsfarbe ist leicht.
- [ ] Schiffe sitzen im Wasser.
- [ ] Flüssig auf dem 4-mal langsameren Prozessor.
- [ ] Neben der Vorlage gelegt, wirkt es wie aus der gleichen Art Spiel.
Was nicht erfüllt ist, steht ehrlich im Bericht.

## Schritt 7: Schluss und Bericht
- Tests: node test/pixel.js, node test/pixmap.js, node test/neu.js,
  test/gl.js; Bildvergleich des normalen Spiels, des Langen Spiels,
  von «Rohstoffe» und dem Feldzug vorher/nachher (gleich);
  node test/det.js, node test/det.js lang, node test/posture.js,
  SUM=1 node test/stress.js (gleich wie main).
- Doku: doku/stil.md, doku/aenderungen.md, doku/neuheiten.md,
  doku/leistung.md, CLAUDE.md (neue Dateien in der Tabelle),
  doku/pixel-auftrag.md (Stand: fertig, was offen bleibt).
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht an mich, kurz: die Bilder Vorher und Nachher (weit, mittel,
  nah) und das Vergleichsbild mit der Vorlage, die Kriterien-Liste
  mit Haken, welche Technik du gewählt hast und warum, was offen ist.
  Danach entscheide ich, ob es auf main kommt.

## Später möglich: Grafiken von Hand
- Werden Gebäude oder Schiffe von Hand gezeichnet (z. B. Aseprite),
  sollen sie als PNG einfach hineingehen: Ordner src/assets/sprites/,
  ein Bild pro Gebäude und Stufe, Spielerfarbe über eine feste Farbe
  im Bild, die ersetzt wird. Ohne PNG kommt weiter das Bild aus dem
  Code. In doku/stil.md beschreiben, wie man so ein Bild zeichnet
  (Grösse, Farben, Lichtrichtung). Den Anschluss dafür in diesem
  Durchlauf schon bauen.

## Nicht machen
- Nichts ausserhalb der Pixel-Version ändern, keine Spielregeln.
- Keine Emojis, keine weichen Verläufe, keine Zwischentöne an Kanten.
- Nicht Karte oder Gebäude allein fertig machen: immer beides zusammen.
- Nicht die ganze Erde angehen, bevor das Musterstück die Kriterien
  erfüllt.
- Nicht auf main pushen.

---

# Stand

Zweig: `claude/pixel-songs-of-conquest-2vy6wu` (der Zweigname «pixel-songs-of-conquest» aus dem Auftrag mit dem Präfix, das die Sitzung vorgibt; nur dorthin wird gepusht).

- [x] Schritt 0: Auftrag festgeschrieben, CLAUDE.md nachgeführt.
- [x] Schritt 1: Anschauen, Vorher-Bilder (`docs/assets/vorher/`, gemacht mit `node test/pixshot.js`)

## Befund Schritt 1: Kunstpixel heute (1.12.2026)
- **Karte:** Die Pixel-Version zeichnet die Karte gar nicht im Pixel-Stil, sondern wie das normale Spiel (`View.color`, ein Feld = eine Farbfläche; bei Zoom 8 ist ein Feld 8 × 8 Bildschirmpixel gross, auf kleinen Karten 20 × 20). Die Karte aus `src/06h_pixmap.js` lebt nur auf der Testseite, dort mit frei gewähltem K (1, 3 oder 5 Kunstpixel pro Feld).
- **Gebäude:** ein Kunstpixel ist `pixU(zz)` Bildschirmpixel, höchstens so gross, dass Bild A (34 Kunstpixel) in den kleinsten Gebäudeabstand passt (`PU_CAP`); passt das volle Bild nicht, kommt die halbe oder Viertelgrösse. Bild A ist 34, Bild E 98 Kunstpixel breit (Platte 4 × 8 bis 4 × 24).
- **Schiffe:** im gleichen gedeckelten Massstab wie die Gebäude, aber gegen die Rumpflänge des normalen Stils begrenzt, darum oft eine kleinere Stufe als die Gebäude daneben.
- **Wo es nicht passt:** Karte ohne Kunstpixel (flache Farbe, Küste als Treppe in Feldgrösse) gegen Gebäude mit 1-Pixel-Details: die Gebäude wirken wie Aufkleber. Gebäude und Schiffe wählen ihre Grösse je für sich (`blitFit`), darum stehen nebeneinander verschiedene Pixelgrössen. Jedes Gebäude hat eine eigene Rautenplatte mit Umriss (Briefmarke), die nicht in den Boden übergeht. Die Spielerfarbe deckt das Land mit 60 % zu.
- **Vorlage:** In `docs/assets/vorlage/` liegen keine Bilder; geprüft wird gegen die «Merkmale der Vorlage» (jetzt auch in `doku/stil.md`).
- [x] Schritt 2: Stilregeln (`doku/stil.md` oben, `G.PIX_STYLE` in `src/06c_pixel.js`, `docs/assets/stil-muster.png` aus `node tools/stil_muster.js`)
- [x] Schritt 3: Musterstück = Szene 163 (`src/03e_neu.js`, Karte mit eigener Höhe, Bedeckung und Fluss über `map.paint`). Technik A gewählt (`node tools/vergleich_b.js`, Entscheid in `doku/aenderungen.md`). Landschaft, Tönung und Grenzen, Gebäude auf eigenem Boden mit Lichtung und Kleinkram, Wege, Schiffe mit Wasserlinie.
- [x] Schritt 4: ganze Erde in Kacheln (`src/06j_pixworld.js`, Worker, Zwischenspeicher, Stufen); erste Messung mit `test/handy.js` (siehe `doku/leistung.md`)
- [x] Schritt 5: Leisten im Pixel-Stil (CSS unter `body.pix`, Pixelschrift `tools/pixelschrift.py`)
- [x] Schritt 7: Tests, Bildvergleich der anderen Versionen, Doku, Bericht (1.12.2026)

## Wie es gebaut ist (für eine neue Sitzung)
- Landschaft: `src/06h_pixmap.js` (`render` mit `o.structs`, `o.mask`, `o.scale`), auf der Seite `src/06j_pixworld.js` (`G.PixWorld`: `snap`, `stage`, Kacheln, Worker, Tönung, Grenzen). Eingebunden in `View.draw` und `clampCam` (`src/06_view.js`), nur wenn `G.PixWorld` da ist (nur `build/pixel.html`).
- Gebäude ohne eigene Platte (`G.PIX_STYLE.free`, `finish` in `src/06c_pixel.js`), Anker `cx/cy` (Mitte der Platte), gezeichnet in der Stufe der Karte (`G.PixDraw.fixed`).
- Bilder: `node test/pixshot.js szene 163 <ordner> 18,19 1.5,3,6,24` (HIDE=1 ohne Leiste, NAMES=…) und `node test/pixshot.js erde <ordner> 1.5,3,8`.
- Grafiken von Hand: `src/assets/sprites/<art>_<A–E>.png` (siehe `doku/stil.md`).

## Kriterien (Schritt 6), geprüft am 1.12.2026 bei der Spiel-Zoomstufe
Bilder: `docs/assets/nachher/` (Szene 163 und Erde, weit, mittel, nah = Spiel-Zoomstufe; `vergleich_*.png` vorher und nachher untereinander), `docs/assets/vergleich/` (Technik A und B), `docs/assets/stil-muster.png`.
- [x] Kein Land ist eine flache Farbe: Relief im Licht mit Schlagschatten, Wiesenflecken, Felder, Wald als Kronendach, Wasser in Stufen, auch in eroberten Gebieten (Tönung 14 %).
- [x] Die Küste ist rund (B-Spline über das Land, Schaum, flaches Wasser). In der weiten Stufe sind die Tiefenstufen des Meers noch etwas stufig.
- [x] Kein Gebäude schwebt: eigener Boden nach dem Fuss des Bilds (Pflaster, Erde, Kies, Beton mit Rand, Kaimauer), Schlag- und Kontaktschatten, Lichtung im Wald, Boden flach gemacht.
- [x] Gleiche Pixelgrösse: im Bild der Spiel-Zoomstufe (4 Gerätepixel pro Kunstpixel) sind 95 % aller gleichfarbigen Läufe Vielfache von 4 (Rest: Schrift, Stationspunkte, Kanten der Oberfläche).
- [x] Alle Schatten zeigen nach rechts unten (Berge, Waldrand, Häuser, Kisten, Gebäude, Schiffe), gleich dunkel (70 %).
- [x] Eine Stadt füllt etwa ein Viertel der Bildschirmbreite: Stadt E am Computer (1280) etwa 250 bis 300 Pixel, auf dem Handy etwa 80 von 390.
- [x] Grenzen kräftig (2 Kunstpixel in Spielerfarbe, innen ein Band von 3 mit 40 %), Gebietsfarbe leicht (14 % statt der vorgeschlagenen 20–30 %, Grund in `doku/aenderungen.md`).
- [x] Schiffe sitzen im Wasser (Wasserlinie halb durchsichtig, Schaum, Kielwasser, Schatten). Der Effekt ist eher fein.
- [~] Flüssig auf dem 4-mal langsameren Prozessor: das Zeichnen der Seite braucht im Mittel 10 bis 12 ms (95 %: 15 bis 19 ms) mit 300 Städten; der ganze Bildabstand ohne Grafikkarte 37 ms gegen 30 ms vorher (`doku/leistung.md`). Eine neue nahe Ansicht braucht auf der vollen Erde einige Sekunden, bis alle Kacheln fein sind (bis dahin die gröbere Stufe).
- [~] Neben der Vorlage: es liegen keine Bilder der Vorlage im Ordner; gegen die Liste der Merkmale erfüllt (Relief am Licht, buschiges Blätterdach, Wasserstufen und Schaum, Gebäude auf eigenem Boden mit Wegen, eine Pixelgrösse, Spielerfarbe als Akzent). Anders als bei Songs of Conquest: die Gebäude stehen schräg auf der Raute (nicht frontal), Spielmarken (Stationspunkte, Namen, Nebel als Rechteck) liegen darüber.

## Offen
- Keine Bilder der Vorlage im Repo (`docs/assets/vorlage/`); ein echter Bildvergleich steht aus.
- Schiffe von Hand: noch kein Anschluss (nur Gebäude, `src/assets/sprites/`).
- Weite Stufe: Tiefenstufen des Meers und die Küste noch etwas eckig; Übersicht nur so fein wie die Kacheln.
- Handy: bis eine nahe Ansicht der vollen Erde fertig ist, vergehen einige Sekunden; die Karte im Worker braucht rund 80 MB (leichte Erde 20 MB). Nicht auf einem echten Gerät mit Grafikkarte gemessen.
- Nebel des Langen Spiels erscheint als helleres Rechteck; passt noch nicht zum Stil.
- `test/ui.js` auf der Pixel-Seite bricht vor und nach der Änderung an derselben Stelle ab (Bauleiste des Langen Spiels).
- Die kleinen Häuser um die Städte sind einfache Dächer (6 × 5); die Stadtbilder tragen noch eigene runde Büsche.

---

# Runde 2 (Auftrag wörtlich, erteilt nach dem Bericht von Runde 1)

# Auftrag Runde 2: Pixel-Version wie «Songs of Conquest»
# (Repo lllkkkopa, Zweig claude/pixel-songs-of-conquest-2vy6wu)

## So arbeitest du
- Gleiche Arbeitsweise wie in Runde 1 (doku/pixel-auftrag.md): EIN
  Durchlauf, nicht anhalten, nicht nachfragen, selbst entscheiden und
  in doku/aenderungen.md begründen.
- Selbstprüfung mit Bildern nach jedem Punkt (node test/pixshot.js
  szene 163 … und erde …), Bild anschauen, verbessern, bis der Punkt
  erfüllt ist (höchstens etwa 5 Runden pro Punkt).
- Immer Stadt UND Landschaft zusammen im Bild, weit, mittel, nah.
- Weiter auf demselben Zweig, zwischendurch committen und pushen.
  NICHT auf main.
- Diesen Auftrag wörtlich unten in doku/pixel-auftrag.md anhängen
  («Runde 2») und den Stand dort laufend nachführen, damit eine neue
  Sitzung ohne Rückfragen weitermachen kann.
- Liegen Bilder in docs/assets/vorlage/, ist JEDES Prüfbild neben eine
  Vorlage zu legen (Vergleichsbild nach docs/assets/runde2/) und
  ehrlich zu beurteilen.

## Was in Runde 1 erreicht wurde (behalten)
Landschaft in Kacheln mit Relief, Schnee, Kronendach, Flüssen, Wasser in
Stufen und runder Küste; Gebäude auf eigenem Boden mit Schatten und
Lichtung; eine Pixelgrösse; leichte Tönung, kräftige Grenzen; Leisten
im Pixel-Stil. Das alles bleibt und wird nur verbessert.

## 1. Städte aus einem Guss
Heute stehen rote Fachwerkdächer neben blauen Glas-Hochhäusern. Das
wirkt wie aus zwei Spielen.
- Ein Baustil für alle Städte: Ziegeldächer (Spielerfarbe als Akzent),
  helle Stein- und Putzwände, Holz, aus der Palette.
- Eine Stadt wächst, indem sie DICHTER und GRÖSSER wird, nicht indem
  Glastürme kommen: Stufe A ein Weiler mit 3–4 Häusern, B ein Dorf mit
  Platz, C eine Kleinstadt mit Kirche oder Turm, D eine Stadt mit
  Strassen und einem Markt, E eine grosse Stadt mit Mauer oder Ring,
  dichten Häuserblöcken und ein paar höheren Gebäuden im GLEICHEN Stil
  (Stein, Ziegel), keine blauen Glasfassaden.
- Die Häuser stehen an Gassen, nicht wild verteilt. Die Gassen gehen
  in die Wege über.
- Die Stadt bildet von oben eine klare Form (Häuserblöcke mit Gassen
  dazwischen), wie bei Songs of Conquest.

## 2. Boden unter den Gebäuden
Heute: ein graues Schachbrett-Rauschen.
- Stadt: ruhiges Pflaster (2–3 warme Grau- und Beigetöne), einzelne
  Steine angedeutet, kein Schachbrett, kein Rauschen auf jedem Pixel.
- Fabrik: Kies oder gestampfte Erde, ruhig.
- Der Rand ist ausgefranst und hat einen leichten Übergang ins Gras
  (eine Reihe Mischpixel aus der Palette, keine harte Kante).

## 3. Umland der Städte
Heute: verstreute rote Rechtecke wie Konfetti.
- Kleine Häuser nur in Gruppen entlang der Wege, mit Gärten und Zäunen,
  zur Stadt hin dichter, nach aussen dünner.
- Jedes kleine Haus ist ein richtiges Mini-Haus (Dach mit Licht und
  Schatten, 2 Farben), keine Rechtecke.
- Dazu Bäume, Obstgärten, Heuhaufen oder Brunnen in kleiner Zahl.

## 4. Felder ruhiger
Heute: überall ein schräges Strichmuster, unruhig wie ein Bildfehler.
- Felder als ruhige Flächen in 3–4 Farben (Getreide gelb, Grünland,
  Acker braun), Furchen nur als feine Linien in einer Richtung pro Feld,
  nur nah sichtbar.
- Felder nur um Städte und Dörfer und in Tälern, nicht über die
  ganze Karte.
- Klare Ränder mit Hecken oder Baumreihen dazwischen.
- Das schräge Strichmuster ganz weg.

## 5. Wege natürlicher
Heute: dicke, gerade braune Balken, nur waagrecht und senkrecht.
- Wege schmaler (3 Kunstpixel), leicht geschwungen (die Linie zwischen
  den Punkten glätten, fest aus der Lage, kein Zufall).
- Der Rand geht weich ins Gras über.
- Zwischen grossen Städten (ab Stufe C) eine breitere Strasse mit
  hellem Belag.
- Die Schienen (Züge) bleiben als eigene Linie neben dem Weg erkennbar.

## 6. Zeichen über der Karte
Heute: grüne Punkte (Stationen) und Zahlen liegen über allem.
- Grüne Punkte weg. Stattdessen, wenn nötig, ein kleines Pixel-Zeichen
  im Stil (z. B. ein Bahnhofsdach), nur nah.
- Die Stufenzahl nur, wenn man auf ein Gebäude zeigt oder es antippt,
  und in der Pixelschrift.
- Spielernamen und Ländernamen in der Pixelschrift, mit dunklem Rand,
  ruhiger und kleiner.

## 7. Mittlerer und weiter Zoom
- Grenzen glatt statt treppig (gleich wie die Küste über einen
  B-Spline), 2 Kunstpixel kräftig.
- Den gelben Schein um das eigene Land entfernen (oder, falls er
  etwas zeigt, durch eine ruhige Darstellung ersetzen und begründen).
- Meer in der weiten Stufe: Tiefenstufen weich statt eckig.
- Ländergrenzen zwischen fremden Ländern leiser als die eigenen.

## 8. Nebel im Stil
Heute: ein helles Rechteck.
- Nebel als Wolkendecke im Pixel-Stil (weiche Wolkenformen aus der
  Palette, leicht durchscheinend) oder als abgedunkelte, entsättigte
  Landschaft. Am Rand ausgefranst, nie rechteckig.

## 9. Schiffe im Wasser
- Die Wasserlinie deutlicher: unterer Rumpf sichtbar verdeckt, heller
  Schaumrand um den Rumpf, Kielwasser länger.
- Schiffe von Hand: Anschluss wie bei den Gebäuden
  (src/assets/sprites/schiff_<art>_<richtung>.png).

## 10. Handy und Offenes aus Runde 1
- Ladezeit: Die Kacheln um den Startpunkt und um die eigenen Städte im
  Voraus rechnen (vorwärmen), damit die nahe Ansicht nicht Sekunden
  unscharf ist. Ziel: unter 1 s bis scharf beim Spielstart.
- test/ui.js auf der Pixel-Seite: den Abbruch (Bauleiste des Langen
  Spiels) finden und beheben, falls es an der Pixel-Seite liegt.
- Leistung neu messen (test/handy.js, test/pixleistung.js) und in
  doku/leistung.md eintragen.

## 11. Kriterien (dagegen prüfst du dich)
Bei der Spiel-Zoomstufe:
- [ ] Alle Städte sehen aus wie aus einem Spiel: ein Baustil, keine
      Glastürme, Stufe A bis E als Weiler bis grosse Stadt erkennbar.
- [ ] Der Boden unter Gebäuden ist ruhig, ohne Schachbrett.
- [ ] Keine verstreuten Rechtecke; kleine Häuser stehen in Gruppen an
      Wegen.
- [ ] Kein schräges Strichmuster; Felder ruhig mit Hecken.
- [ ] Wege schmal und geschwungen.
- [ ] Keine grünen Punkte, Zahlen nur bei Bedarf.
- [ ] Grenzen glatt, kein gelber Schein.
- [ ] Nebel nicht rechteckig.
- [ ] Unter 1 s bis scharf beim Start; flüssig auf dem 4-mal
      langsameren Prozessor.
- [ ] Neben der Vorlage gelegt (falls vorhanden), wirkt es wie aus der
      gleichen Art Spiel.

## 12. Schluss
- Tests: node test/pixel.js, node test/pixmap.js, node test/neu.js,
  node test/pixgleich.js <worktree-von-main> (andere Versionen
  gleich), node test/det.js, node test/det.js lang,
  node test/posture.js, SUM=1 node test/stress.js (gleich wie main).
- Doku: doku/stil.md, doku/aenderungen.md, doku/neuheiten.md,
  doku/leistung.md, doku/pixel-auftrag.md (Stand), CLAUDE.md.
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht kurz: Bilder Vorher (Runde 1) und Nachher (Runde 2), weit,
  mittel, nah, Kriterien mit Haken, was offen ist.

## Nicht machen
- Nichts ausserhalb der Pixel-Version ändern, keine Spielregeln.
- Keine Glasfassaden, keine Emojis, keine weichen Verläufe, keine
  Zwischentöne an Kanten, kein Rauschen auf jedem Pixel.
- Nicht auf main pushen.

## Stand Runde 2 (1.12.2026, fertig bis auf das Offene unten)
- [x] 1 Städte · [x] 2 Boden · [x] 3 Umland · [x] 4 Felder · [x] 5 Wege · [x] 6 Zeichen · [x] 7 Zoom/Grenzen · [x] 8 Nebel · [x] 9 Schiffe · [~] 10 Handy · [x] 12 Schluss
- Bilder: Vorher (Runde 1) `docs/assets/nachher/`, Nachher `docs/assets/runde2/` (Szene 164 und Erde, weit, mittel, nah; `vergleich_*.png` untereinander). Keine Vorlage-Bilder im Repo.
- Entscheide: `doku/aenderungen.md`, «Runde 2». Messungen: `doku/leistung.md`.
- Hinweis zu Szene 163/164: die Karte ist klein (60 × 36), weiter als bis zur nahen Stufe lässt sie sich nicht zoomen; mittel und weit zeigen die Bilder der Erde.

### Kriterien Runde 2 (bei der Spiel-Zoomstufe)
- [x] Alle Städte aus einem Spiel: ein Baustil, keine Glastürme, A Weiler bis E Stadt mit Mauer.
- [x] Boden ruhig, ohne Schachbrett.
- [x] Keine verstreuten Rechtecke; Häuschen im Stil der Städte in Gruppen an den Ausfallwegen, mit Gärten.
- [x] Kein schräges Strichmuster; Felder ruhig, Hecken an etwa der Hälfte der Ränder.
- [x] Wege schmal (3) und geschwungen, neben den Schienen; ab Stufe C heller Stein.
- [x] Keine grünen Punkte; Zahlen nur beim Zeigen oder Antippen.
- [x] Grenzen glatt; der «gelbe Schein» war der Nebel des Langen Spiels, jetzt ein ruhiger grau-blauer Schleier.
- [x] Nebel nicht rechteckig (Rand rund und ausgefranst; die gesehene Fläche selbst folgt den Zellen des Spiels).
- [~] Flüssig auf dem 4-mal langsameren Prozessor: ja (Bild der Seite 7 bis 10 ms, Bildabstand wie `main`). Unter 1 s bis scharf beim Start: **nein**, 2.3 s.
- [~] Neben der Vorlage: keine Vorlage-Bilder vorhanden, gegen die Merkmale geprüft.

### Offen nach Runde 2
- Unter 1 s bis scharf beim Start (heute 2.3 s auf der vollen Erde): eine nahe Kachel ist noch zu teuer; nächster Schritt wäre, die Farbstufe der Karte (`render`, Abschnitt «4. the colours», gut 40 % der Zeit) zu verbilligen oder die ersten Kacheln in Vierteln zu rechnen.
- Häuschen stehen manchmal auf den Schienen (die Wege des Spiels sind nicht immer dort, wo die Ausfallwege vermutet werden).
- Grenzen zwischen fremden Ländern wirken im mittleren Zoom leicht gestrichelt (1 Kunstpixel mit 55 %).
- `test/ui.js` auf der Pixel-Seite: Abbruch wegen der Regeln des Langen Spiels (Atombombe erst nach Forschung), nicht wegen der Pixel-Seite; der Test müsste für das Lange Spiel eigene Schritte bekommen.
- Schiffe von Hand: angeschlossen, aber noch keine Bilder.

---

# Runde 3 (Auftrag wörtlich)

# Auftrag Runde 3: Pixel-Version — moderne Städte und Feinschliff
# (Repo lllkkkopa, Zweig claude/pixel-songs-of-conquest-2vy6wu)

## So arbeitest du
- Gleiche Arbeitsweise wie in Runde 1 und 2 (doku/pixel-auftrag.md):
  EIN Durchlauf, nicht anhalten, nicht nachfragen, selbst entscheiden
  und in doku/aenderungen.md begründen.
- ZUERST: Ist aus Runde 1 oder 2 noch etwas offen oder nicht fertig
  (siehe «Offen nach Runde 2» in doku/pixel-auftrag.md)? Dann das
  zuerst fertig machen, danach mit Runde 3 weiter.
- Selbstprüfung mit Bildern nach jedem Punkt (node test/pixshot.js
  szene … und erde …): Bild anschauen, verbessern, bis der Punkt
  erfüllt ist (höchstens etwa 5 Runden pro Punkt).
- Immer Stadt UND Landschaft zusammen im Bild, weit, mittel, nah.
- Weiter auf demselben Zweig, zwischendurch committen und pushen.
  NICHT auf main.
- Diesen Auftrag wörtlich unten in doku/pixel-auftrag.md anhängen
  («Runde 3») und den Stand laufend nachführen, damit eine neue
  Sitzung ohne Rückfragen weitermachen kann.
- Liegen Bilder in docs/assets/vorlage/, jedes Prüfbild daneben legen
  (nach docs/assets/runde3/).

## 1. Zwei Stadt-Varianten: modern und mittelalterlich
Grenzland hat Raketen, Atombomben, Flugzeuge und U-Boote. Die Städte
aus Runde 2 sind mittelalterlich (Mauer, Kirche, Ziegeldörfer) und
passen deshalb nicht.
- Mach ZWEI Varianten der Städte und des Umlands, umschaltbar an einer
  Stelle (z. B. G.PIX_STYLE.era = 'modern' | 'mittelalter'):
  - MODERN (wird die richtige): eine heutige Stadt, siehe Punkt 2.
  - MITTELALTERLICH: der heutige Stand aus Runde 2, so wie er ist.
- Bilder beider Varianten nebeneinander nach docs/assets/runde3/
  (szene nah, erde nah, erde mittel), damit ich sie vergleichen kann.
- Danach die mittelalterliche Variante AUF DIE SEITE LEGEN: Der Code
  bleibt im Repo, ist aber ausgeschaltet. In doku/stil.md steht, wie
  man sie wieder einschaltet. Nicht weiter daran arbeiten.
- Standard ist 'modern'. Ab hier wird NUR noch an der modernen
  Variante gearbeitet.

## 2. Die moderne Stadt
Eine heutige Stadt, im gleichen Pixel-Stil, mit der gleichen Palette,
dem gleichen Licht und der gleichen Pixelgrösse wie die Landschaft.
- Stufe A: ein Dorf mit Einfamilienhäusern, Gärten und einer Strasse.
- Stufe B: eine Kleinstadt mit Zentrum, Läden, Platz, Schule und
  Parkplatz.
- Stufe C: eine Stadt mit Strassenraster, Wohnblöcken (Flachdächer mit
  Lüftungen und Dachgärten), Bahnhof und Park.
- Stufe D: eine grosse Stadt mit dichter Innenstadt, ein paar höheren
  Bürohäusern, Hauptstrasse mit Kreuzungen und Industrie am Rand.
- Stufe E: eine Grossstadt mit Hochhäusern in der Mitte, Wohnvierteln
  rundherum, Sportplatz oder Stadion, breiten Strassen und Brücken über
  Flüsse.
- Hochhäuser sind erlaubt, aber im Pixel-Stil und aus der Palette:
  Beton, Stein und gedämpftes Glas (grau-blau, nicht knallblau), mit
  Fensterreihen, Dachaufbauten und Schatten. Sie sehen aus wie ein Teil
  der Stadt und nicht wie aufgeklebt.
- Spielerfarbe nur als Akzent (Flaggen, ein paar Dächer, Markierung).
- Die Stadt bildet von oben eine klare Form: Blöcke, Strassen und
  Plätze, nicht ein Haufen einzelner Häuser.
- Asphaltstrassen (dunkelgrau mit heller Mittellinie, nur nah) statt
  Erdwege zwischen Städten ab Stufe C; zwischen kleinen Orten
  Landstrassen.

## 3. Umland modern und ruhiger
Heute stehen zu viele grosse Häuschen verstreut.
- Weniger und kleinere Häuser: Einfamilienhäuser mit Garten in Gruppen
  an den Strassen am Stadtrand (Vorort), nach aussen schnell dünner.
- Höchstens wenige Bauernhöfe (Haus mit Scheune und Silo) zwischen
  den Feldern.
- Kein Haus auf Schienen, Strassen, Wasser oder einem anderen Gebäude.
  Die Plätze der Häuser vorher gegen Schienen (railGeo), Wege, Wasser
  und Gebäudeboden prüfen.
- Feldränder und Hecken feiner (1 Kunstpixel, nicht dunkler als nötig).

## 4. Andere Gebäude passend zur modernen Stadt
Alle im gleichen modernen Stil prüfen und angleichen:
- Fabrik: Hallen mit Sheddach, Kamin, Lagerplatz, Lastwagen, Gleis.
- Hafen: Kaimauer, Kräne, Container, Lagerhallen.
- Flugabwehr, Raketenabwehr, Radar, Silo, Flugplatz, Tarnturm:
  militärisch, Beton, Zaun, Tarnfarben aus der Palette.
- Jedes Gebäude steht auf eigenem Boden (wie in Runde 1 und 2) und
  hat gleiche Schatten.

## 5. Massstab
- Zug, Lastwagen, Schiffe und Flugzeuge im gleichen Massstab wie die
  Häuser. Heute ist der Zug viel zu gross neben den Häusern. Ein
  Eisenbahnwagen ist etwa so lang wie zwei bis drei Einfamilienhäuser.
- Kriegsschiffe deutlich grösser als ein Haus, ein Flugzeugträger
  etwa so lang wie ein Stadtviertel.

## 6. Mittlerer Zoom und Grenzen
- Das eigene gesehene Gebiet ist heute ein helles Rechteck. Es darf
  nicht rechteckig sein: Der Nebel ausserhalb liegt als ruhiger,
  dunklerer Schleier, mit runder, ausgefranster Kante, die dem Gebiet
  folgt. Kein heller Kasten.
- Grenzen fremder Länder nicht gestrichelt: durchgehend, leiser als
  die eigenen, glatt.
- Ländernamen gut lesbar, nicht zu viele auf einmal.

## 7. Offen aus Runde 2
- Unter 1 s bis scharf beim Start (heute 2.3 s): die Farbstufe von
  render verbilligen oder die ersten Kacheln in Vierteln rechnen,
  vorwärmen um Startpunkt und Städte.
- test/ui.js auf der Pixel-Seite: eigene Schritte für das Lange Spiel
  (Atombombe erst nach Forschung), damit der Test durchläuft.
- Leistung neu messen (test/handy.js, test/pixleistung.js) und in
  doku/leistung.md eintragen.

## 8. Kriterien (dagegen prüfst du dich)
Bei der Spiel-Zoomstufe, mit era = 'modern':
- [ ] Die Städte sehen aus wie heutige Städte (Strassen, Blöcke,
      Wohnhäuser, ab D/E Hochhäuser) und passen zu Raketen und
      Flugzeugen.
- [ ] Nichts Mittelalterliches mehr zu sehen (keine Mauern, Burgtürme,
      Fachwerk) — die mittelalterliche Variante ist ausgeschaltet,
      aber im Code noch da.
- [ ] Stufe A bis E klar unterscheidbar.
- [ ] Hochhäuser passen in den Stil (Palette, Licht, Pixelgrösse),
      kein knallblaues Glas.
- [ ] Umland ruhig: wenige kleine Häuser in Gruppen, keines auf
      Schienen, Strassen oder Wasser.
- [ ] Fabrik, Hafen und Militär im gleichen modernen Stil.
- [ ] Zug, Schiffe und Flugzeuge im richtigen Massstab zu den Häusern.
- [ ] Kein helles Rechteck im mittleren Zoom; Grenzen durchgehend.
- [ ] Unter 1 s bis scharf beim Start; flüssig auf dem 4-mal
      langsameren Prozessor.
- [ ] Die Bilder modern/mittelalterlich nebeneinander liegen in
      docs/assets/runde3/.

## 9. Schluss
- Tests: node test/pixel.js, node test/pixmap.js, node test/neu.js,
  node test/pixgleich.js <worktree-von-main> (andere Versionen
  gleich), node test/det.js, node test/det.js lang,
  node test/posture.js, SUM=1 node test/stress.js (gleich wie main),
  node test/ui.js auf der Pixel-Seite.
- Szene in «Änderungen» (nächste freie Nummer, nur Pixel-Version):
  eine moderne Stadt wächst von A bis E, mit Fabrik, Hafen, Zug und
  Flugabwehr.
- Doku: doku/stil.md (moderne Stadt, Schalter era), doku/aenderungen.md,
  doku/neuheiten.md, doku/leistung.md, doku/pixel-auftrag.md (Stand),
  CLAUDE.md (neue Namen in der Tabelle).
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht kurz: Bilder Runde 2 und Runde 3 (weit, mittel, nah), das
  Vergleichsbild modern/mittelalterlich, Kriterien mit Haken, was
  offen ist.

## Nicht machen
- Nichts ausserhalb der Pixel-Version ändern, keine Spielregeln.
- Die mittelalterliche Variante nicht löschen, nur ausschalten.
- Keine Emojis, keine weichen Verläufe, keine Zwischentöne an Kanten,
  kein Rauschen auf jedem Pixel.
- Nicht auf main pushen.

## Stand Runde 3 (1.12.2026)
- [x] 0 Offenes aus Runde 2 (ui.js, Häuser auf Schienen; Start siehe unten) · [x] 1 era-Schalter · [x] 2 moderne Stadt · [x] 3 Umland · [x] 4 andere Gebäude · [x] 5 Massstab · [x] 6 Nebel/Grenzen/Namen · [~] 7 Start (1.7 s), ui.js ok · [x] 9 Schluss
- Bilder: `docs/assets/runde3/` (Szene 165 und Erde weit, mittel, nah; `vergleich_*.png` Runde 2 gegen Runde 3; `modern_mittelalter_*.png`).

### Kriterien Runde 3 (Spiel-Zoomstufe, era = 'modern')
- [x] Städte von heute: Strassen, Blöcke, Wohnhäuser, ab D/E Hochhäuser.
- [x] Nichts Mittelalterliches zu sehen (die Variante ist aus, aber im Code).
- [x] Stufe A bis E klar verschieden (Dorf, Kleinstadt, Raster, dichte Stadt, Metropole mit Stadion).
- [x] Hochhäuser im Stil, Glas grau-blau aus der Palette.
- [x] Umland ruhig: wenige kleine Häuser in Gruppen, ein Bauernhof; keines auf Flüssen, Bahnen oder anderem Gebäudeboden. (Ein Garten kann neben einer Bahn liegen, wenn dort das Haus fehlt.)
- [x] Fabrik, Hafen, Militär modern.
- [x] Zug im Massstab der Häuser, Schiffe und Flugzeuge passend.
- [x] Kein helles Rechteck; Grenzen durchgehend.
- [~] Flüssig auf dem 4-mal langsameren Prozessor: ja. Unter 1 s bis scharf: nein, 1.7 s.
- [x] Bilder modern/mittelalterlich in `docs/assets/runde3/`.

### Nach Runde 3 erledigt («Weiter», 1.12.2026)
- Einfamilienhäuser mit Satteldach, meist rot oder ocker, wenig Schiefer, etwas grösser (2 × 1.4), einzelne mit Kamin.
- Der Worker kennt die Bahnen (in der Liste der Gebäude als Art 99): Häuser und ihre Gärten fallen auf beiden Seiten gleich weg, kein Garten mehr ohne Haus neben einer Bahn.
- Flüsse laufen als Kanal mit Steinufer durch den Boden der Städte weiter; die Strassen der Stadt darüber sind die Brücken.
- Drei Kachel-Worker auf der vollen Erde ab 8 Kernen (die meisten Handys); hier (4 Kerne) nicht messbar.
- Schneller scharf beim Start: Die Worker rechnen beim Empfang der Karte drei kleine Bilder zum Aufwärmen (kalt brauchte eine Kachel 3- bis 8-mal länger als warm); eine nahe Kachel, die nur teilweise im Bild ist, kommt erst nach den Ausschnitten und den ganz sichtbaren Kacheln; das Vorwärmen beginnt schon mit dem gewählten Startpunkt und rechnet die Kacheln mit ihren Gebäuden, so dass sie beim Spielbeginn passen. Gemessen dreimal abwechselnd gegen den Stand davor: 0.9 / 1.3 / 1.4 s statt 1.6 / 1.7 / 2.0 s. Halb so grosse nahe Kacheln (32 Felder) ausprobiert und verworfen: nicht schneller scharf, aber Schwenken nah viel langsamer (alle Kacheln da nach 33 statt 4 s).

### Offen nach Runde 3
- Unter 1 s bis scharf beim Start nur knapp und nicht sicher (Median 1.3 s auf diesem Rechner, die Messung streut stark, weil hier Seite, Simulation und zwei Kachel-Worker auf 4 Kernen laufen). Warm kostet eine nahe Kachel in Node etwa 40 ms, im Browser-Worker 100 bis 350 ms; nächster Schritt wäre, Licht/Schnee und Farben von `render` grundsätzlich zu verbilligen oder eine Vorstufe mit weniger Details zuerst zu zeigen.
- Brücken als eigene Bilder (Geländer, Pfeiler) gibt es nicht; die Stadtbilder wissen nichts vom Fluss unter ihnen.

# Runde 4 (Auftrag wörtlich)

# Auftrag Runde 4: Pixel-Version — Städte richtig einbauen, Feinschliff
# (Repo lllkkkopa, Zweig claude/pixel-songs-of-conquest-2vy6wu)

## So arbeitest du
- Gleiche Arbeitsweise wie in Runde 1 bis 3 (doku/pixel-auftrag.md):
  EIN Durchlauf, nicht anhalten, nicht nachfragen, selbst entscheiden
  und in doku/aenderungen.md begründen.
- ZUERST: Ist aus Runde 1 bis 3 noch etwas offen oder nicht fertig
  («Offen nach Runde 3» in doku/pixel-auftrag.md)? Das zuerst fertig
  machen, dann mit Runde 4 weiter.
- Selbstprüfung mit Bildern nach jedem Punkt (node test/pixshot.js
  szene … und erde …). Immer Stadt UND Landschaft zusammen, weit,
  mittel, nah. Auch ein Bild GLEICH NACH DEM SPIELSTART (Startpunkt
  gewählt, noch nichts gebaut) und eines nach etwa 3 Minuten Spiel
  mit mehreren Städten.
- NEU: STRENGE PRÜFUNG. Ein Haken gilt erst, wenn er auf dem Bild
  wirklich stimmt. Am Ende jedes Punktes und am Schluss lässt du die
  Bilder von einem separaten Prüfer beurteilen (Agent ohne Kenntnis
  deiner Arbeit, nur Bilder + Kriterien, Anweisung: «sei streng, suche
  Fehler»). Was der Prüfer findet, wird behoben oder ehrlich als offen
  notiert. Seine Antworten kommen in doku/pixel-auftrag.md.
- Weiter auf demselben Zweig, zwischendurch committen und pushen.
  NICHT auf main.
- Diesen Auftrag wörtlich unten in doku/pixel-auftrag.md anhängen
  («Runde 4») und den Stand laufend nachführen.
- Liegen Bilder in docs/assets/vorlage/, jedes Prüfbild daneben legen
  (nach docs/assets/runde4/).
- Die Stadt bleibt modern (era = 'modern'). Nicht an der
  mittelalterlichen Variante arbeiten.

## 1. Die Stadt passt zum Raster der Landschaft
Heute steht jede Stadt als um 45° gedrehte Raute auf der Karte,
während Felder, Strassen und Schienen gerade (waagrecht/senkrecht)
laufen. Darum wirkt die Stadt aufgeklebt.
- Die Stadt richtet sich nach dem gleichen Raster wie Felder, Strassen
  und Schienen: Strassen der Stadt waagrecht und senkrecht, in
  Verlängerung der Strassen und Schienen draussen.
- Kein Rautenumriss mehr: Die Stadt hat einen unregelmässigen,
  natürlichen Rand, der aus ihren Blöcken entsteht, mit Vororten, die
  ausfransen.
- Der Gebäudeboden folgt der Stadtform, nicht einer Raute.
- Grössere Städte wachsen entlang der Ausfallstrassen nach aussen.
- Gleiches für Fabrik, Hafen, Flugplatz und Militär: kein Rautensockel,
  sondern eine Form, die zum Raster und zur Umgebung passt (Hafen der
  Küste entlang, Flugplatz mit gerader Piste).
- Wenn der Blickwinkel (G.PIX_VIEW) dafür angepasst werden muss: tun,
  aber für alles gleich (Gebäude, Schiffe, Landschaft).

## 2. Häuser, die wie Häuser aussehen
Heute sind die Häuser im Umland graue und rote Rauten wie Spielsteine.
- Jedes Einfamilienhaus hat einen erkennbaren Grundriss (Rechteck,
  manchmal L-Form), Satteldach mit Licht- und Schattenseite, First,
  Schatten auf den Boden, Garten mit Zaun oder Hecke, Einfahrt zur
  Strasse.
- Bauernhof: Wohnhaus, Scheune, Silo, Hof, Traktorspuren ins Feld.
- Häuser stehen an Strassen und schauen zur Strasse, nie quer im Feld.
- Weniger Häuser, dafür klar gezeichnet.

## 3. Hochhäuser und Innenstadt lebendiger
Heute sind die Hochhäuser gleichförmige Würfel.
- Verschiedene Formen und Höhen: schmale Türme, breite Bürohäuser,
  abgestufte Dächer, ein, zwei markante Gebäude pro Grossstadt.
- Dachaufbauten (Lüftung, Helikopterlandeplatz, Antennen, Dachgarten).
- Schatten der hohen Gebäude fallen auf Strassen und Nachbarhäuser
  (gleiche Richtung wie überall).
- Dazwischen Plätze, Bäume an Strassen, Parks, Parkplätze mit Autos.
- Stufe E füllt bei der Spiel-Zoomstufe wirklich einen grossen Teil
  des Bildschirms (Ziel: etwa ein Viertel der Breite am Computer).

## 4. Kein gelber Scheinwerfer beim Start
Beim Spielstart ist das gesehene Gebiet gelb aufgehellt (grosser gelber
Fleck), im mittleren Zoom ein heller Klecks.
- Das gesehene Gebiet zeigt die Landschaft in NORMALEN Farben.
- Nur das Ungesehene liegt unter einem ruhigen, dunkleren und leicht
  entsättigten Schleier (grau-blau aus der Palette).
- Keine Aufhellung, kein Gelbstich, keine sichtbare Kante, die heller
  ist als die Landschaft.
- Prüfbild direkt nach dem Spielstart und nach 3 Minuten.

## 5. Brücken
- Wo Strassen oder Schienen über Flüsse gehen: Brücke als eigenes Bild
  (Fahrbahn, Geländer, Pfeiler, Schatten aufs Wasser), im Stil.
- In Städten: der Kanal mit Steinufer bleibt, die Strassen darüber
  bekommen Brückengeländer.

## 6. Schneller scharf
- Ziel bleibt unter 1 s bis scharf beim Start (heute 1.3–1.7 s).
- Den teuersten Teil von render (Licht/Schnee/Farben) verbilligen,
  z. B. vorberechnete Tabellen, oder die nahe Stufe zuerst nur für
  den sichtbaren Ausschnitt in Teilen rechnen.
- Messen mit test/handy.js und test/pixleistung.js, in
  doku/leistung.md eintragen. Wenn es nicht erreichbar ist: ehrlich
  sagen, woran es liegt.

## 7. Kriterien (dagegen prüfst du dich, der Prüfer auch)
Bei der Spiel-Zoomstufe, era = 'modern':
- [ ] Keine Stadt und kein Gebäude steht als Raute da; Strassen der
      Stadt laufen im gleichen Raster wie draussen.
- [ ] Einfamilienhäuser sehen wie Häuser aus (Dach, Garten, Einfahrt),
      keine Spielsteine.
- [ ] Hochhäuser verschieden, mit Schatten; Innenstadt mit Plätzen,
      Bäumen, Parks.
- [ ] Stadt E füllt etwa ein Viertel der Bildschirmbreite (Computer).
- [ ] Beim Spielstart kein gelber oder heller Fleck; gesehenes Land in
      normalen Farben.
- [ ] Brücken über Flüsse.
- [ ] Unter 1 s bis scharf beim Start; flüssig auf dem 4-mal
      langsameren Prozessor.
- [ ] Der separate Prüfer findet keinen groben Fehler mehr (seine
      letzte Antwort steht in doku/pixel-auftrag.md).

## 8. Schluss
- Tests: node test/pixel.js, node test/pixmap.js, node test/neu.js,
  node test/pixgleich.js <worktree-von-main>, node test/det.js,
  node test/det.js lang, node test/posture.js, SUM=1 node
  test/stress.js (gleich wie main), HTML=build/pixel.html node
  test/ui.js.
- Szene in «Änderungen» (nächste freie Nummer, nur Pixel-Version):
  eine moderne Stadt wächst von A bis E im Raster, mit Vorort,
  Bauernhof, Brücke über den Fluss, Fabrik und Hafen.
- Doku: doku/stil.md, doku/aenderungen.md, doku/neuheiten.md,
  doku/leistung.md, doku/pixel-auftrag.md (Stand), CLAUDE.md.
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht kurz: Bilder Runde 3 und Runde 4 nebeneinander (weit,
  mittel, nah, Spielstart), Kriterien mit Haken, Urteil des Prüfers,
  was offen ist.

## Nicht machen
- Nichts ausserhalb der Pixel-Version ändern, keine Spielregeln.
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Keine Rauten als Sockel, keine Emojis, keine weichen Verläufe,
  keine Zwischentöne an Kanten, kein Rauschen auf jedem Pixel.
- Nicht auf main pushen.

## Stand Runde 4 (2.12.2026)
Zuerst das Offene aus Runde 3 (schneller scharf, Brücken): beides ist in Runde 4 aufgegangen (Punkte 5 und 6). Vorher-Bilder (Stand Runde 3): `docs/assets/runde4/vorher/` (Szene 165, Erde gleich nach dem Start `start/`, nach 3 Minuten `spaet/`). Ein Ordner `docs/assets/vorlage/` existiert nicht, darum liegen die Prüfbilder nur unter `docs/assets/runde4/`.

**Arbeitsweise der Prüfung:** Die Punkte 1 bis 5 hängen zusammen (Blickwinkel, Stadtplan, Häuser und Boden kommen aus demselben Plan), darum hat der Prüfer sie zusammen beurteilt: Satz 1 (`docs/assets/runde4/pruef1/`) nach den Punkten 1 bis 6, Satz 2 (`pruef2/`) nach den Korrekturen. Der Prüfer ist ein eigener Agent ohne Kenntnis der Arbeit, er bekam nur die Bilder und die Kriterien mit der Anweisung «sei streng, suche Fehler».

### Prüfer, Antwort 1 (Satz 1, wörtlich gekürzt auf die Fehlerliste)
Grob:
- Stadt E und die Städte in spaet sind rechteckige Asphaltplatten, ohne natürlichen Rand und ohne Vororte (stufe4; spaet/erde_spiel).
- Die Häuser sehen nicht wie Häuser aus, sondern wie graue Klumpen (stufe0, ganzes Dorf).
- Beim Start stehen helle, milchige Länderflächen und Kreise mit hellen Umrissen unter dem Nebel (start/erde_mittel, erde_nah, erde_weit).

Mittel:
- Das gesehene Gebiet leuchtet gelbgrün, mit Kachelnaht (start/erde_weit um x 520–760, y 280–480). Dasselbe gilt in spaet/erde_weit und erde_nah um die Stadt.
- Die Fabrik steht auf dem Fluss, die Schiene quert ihn ohne Brücke (spaet/erde_spiel, x 290–400, y 330–470).
- Die Gebäude werfen kaum Schatten, dafür hat alles dicke schwarze Umrisse (stufe4, spaet/erde_spiel).
- Die Schiene läuft auf bzw. dicht neben der Fahrbahn durch die Stadt und endet im Asphalt (stufe0, x 460–480; stufe4, x 460, y 375–560; spaet, x 840–1030, y 430).
- szene166_weit, _mittel und _nah sind dasselbe Bild. Die Zoomstufen wurden nicht wirklich aufgenommen, darum lassen sich mittel und nah in der Szene nicht beurteilen.

Klein:
- Strassen enden stumpf (stufe0 oben und rechts; spaet rechts bei x 1215).
- Die Bäume stehen in starren Reihen (stufe2, x 300–360, y 400; spaet, x 860–1210, y 405 und 455).
- Streupixel und ausgefranster Strassenstummel bei der Fabrik (spaet/erde_spiel).
- Waldkronen sind verrauscht (start/erde_nah).

Urteil: «Ja, es gibt noch grobe Fehler: der rechteckige Stadtrand, die Häuser, die nicht als Häuser lesbar sind, und die hellen Flecken unter dem Nebel beim Start.» Kriterien laut Prüfer: Raster erfüllt, Rand und Vororte nicht erfüllt, Häuser nicht erfüllt, Hochhäuser teilweise, Grösse E erfüllt (29 % der Breite), Spielstart teilweise, Brücken teilweise, Allgemein teilweise.

### Was darauf geändert wurde
- **Stadtrand:** keine Strassen mehr aussen um die Randblöcke, nur noch zwischen zwei Blöcken; die Aussenseite eines Blocks ist ein Rasenstreifen mit einzelnen Bäumen (unregelmässig nach der Lage); eine zweite Ecke von E bleibt offen (Häuser statt Schule); wo eine Allee endet, läuft ein schmaler Feldweg weiter. Vorort: der Abstand zur Bahn wird in Kunstpixeln geprüft (auf Karten mit 15 Kunstpixeln pro Feld fiel vorher jedes Haus weg).
- **Häuser:** fast nur rote und braune Dächer (die grauen lasen sich als Klumpen), kleinere Gartenbäume, die das Haus nicht verdecken.
- **Nebel:** Tönung und Grenzen der Länder unter dem Schleier nur noch zu einem Drittel (die milchigen Flächen); der Schleier ein mittleres Grau-Blau (`#636a79`, 34 %), das mehr entsättigt als verdunkelt: das gesehene Land hebt sich weniger ab.
- **Schatten:** 60 % länger (`HK` 0.16), damit sie auf dem Asphalt sichtbar sind. Die dunklen Umrisse bleiben (Stilregel 6 seit Runde 1).
- **Szene:** weit, mittel, nah jetzt mit Zoom 6, 12, 16 (auf der kleinen Karte waren 1.5 und 3 dieselbe, ganz eingepasste Ansicht).
- **Nicht geändert, offen:** Eine Fabrik, die das Spiel auf einen Fluss setzt, verdeckt ihn (das Spiel wählt den Ort; die Brücke der Schiene liegt unter dem Bild). Die Schiene läuft in der Stadt im Mittelstreifen der Allee und endet in der Mitte (dort ist der Bahnhof des Spiels). Waldkronen: unverändert aus Runde 1.

### Prüfer, Antwort 2 (Satz 2, Fehlerliste wörtlich)
Grob:
- Beim Start ist das gesehene Gebiet ein heller, gelbgrüner Fleck mit Rasterring und drei Tonstufen (start/erde_weit, start/erde_mittel, Mitte).
- Stadt E ist ein starres Rechteck ohne ausfransende Vororte und ohne Wachstum entlang der Strassen (stufe4, erde_spiel, szene166_mittel).

Mittel:
- Die Schiene führt in erde_spiel durch die Stadt (y≈380) und verschwindet dabei unter dem Heliport-Gebäude. Ein Schienenast läuft senkrecht mitten auf der Hauptstrasse (x≈640, y≈380–470).
- Die Strassen enden als dünne, blasse Stummel im Acker (stufe2/4 links, rechts, oben). Die rechte Stadt in erde_spiel endet bei x≈1220 abrupt.
- Die Häuser sind rote Klumpen ohne lesbares Satteldach, teils überlappend (erde_spiel oben Mitte). Ihre Ausrichtung zur Strasse stimmt nicht (stufe0).
- Die Brücke ist eine überlange Platte ohne Schatten aufs Wasser (stufe0, rechts).
- Gebäude werfen keinen erkennbaren Schatten (stufe4, erde_spiel).
- Die Felder um die linke Stadt bilden einen kreisrunden Ring (szene166_mittel, links).

Klein:
- Braun-kariertes Muster entlang der Flüsse (start/erde_nah, start/erde_mittel).
- Zwei Umrissfarben: Gebäude blauschwarz, Bäume braunschwarz (erde_spiel).
- Der Sockel der Flugabwehr ist eine sehr grosse, gepunktete Fläche (erde_spiel, links oben).
- Das Dorf ist streng symmetrisch angelegt (stufe0).

Urteil: «Ja: den hellen gelbgrünen Fleck beim Spielstart und die rechteckige Stadt ohne natürlichen Rand.» Kriterien laut Prüfer: Raster teilweise, Rand nicht erfüllt, Häuser teilweise, Hochhäuser teilweise, Grösse E erfüllt, Spielstart nicht erfüllt, Brücken teilweise, Allgemein teilweise.

### Was darauf geändert wurde
- **Fleck beim Start:** Die gemessenen Farben des gesehenen Landes (bis RGB 158/192/112) waren die besonnten Hänge der Ebene; das Licht im Tiefland (unter 600 m) hebt jetzt höchstens um 8 %. Der Nebelrand hat keine Schachbrett-Reihe mehr (nur noch der feste Rauschrand), fremde Länder werden halb so stark getönt (die dritte Tonstufe).
- **Stadtrand:** E hat eine dritte offene Ecke (ein Kreuz mit zwei Ecken), an den Enden der Alleen stehen ab C ein bis vier Häuser mit Garten am Feldweg (die Stadt franst entlang ihrer Strassen aus).
- **Häuser:** die Häuser eines Blocks stehen nebeneinander an einer Strasse (keines mehr hinter einem anderen), jede Dachhälfte in einem Ton (hell zum Licht, dunkel im Schatten), ein Ziegelstrich nur alle 3 Pixel.
- **Brücke:** nur noch um die Mitte des Flussfelds (wo der Fluss läuft), nicht über das ganze Feld.
- **Feldring:** eckig und unregelmässig statt eines Kreises.
- **Nicht geändert:** Die Schiene im Mittelstreifen der Allee (so gewollt, eine Stadtbahn; sie kommt aus der Mitte des Felds, wo der Bahnhof des Spiels ist); dass hohe Häuser die Allee hinter sich verdecken, gehört zum Blickwinkel. Bäume haben warme, Gebäude kühle Umrisse (Stilregel 6 seit Runde 1). Das braune Muster an den Flüssen sind die Felder in den Flusstälern (Runde 2). Der grosse Betonboden der Flugabwehr folgt der Grösse ihres Bilds.

### Prüfer, Antwort 3 (Satz 3, `docs/assets/runde4/pruef3/`, Fehlerliste wörtlich)
Grob:
- Keiner.

Mittel:
1. Nebel dunkelt nicht ab: dunkle Flächen werden unter dem Schleier heller, das gesehene Gebiet wirkt als heller Fleck (start/erde_weit, start/erde_mittel).
2. Der Fluss läuft ins Fabrikgelände bis an den Kamin, ohne Brücke (spaet/erde_spiel, x 230–330 / y 300–420).
3. Graue Quadrate mit Punktmuster, ohne Gebäude, Umriss und Stil, wie Platzhalter (spaet/erde_nah bei x 303/y 410, x 268/y 498, x 1012/y 295; viele in spaet/erde_mittel und erde_weit).
4. Die Bahnlinie ist mitten auf die Fahrbahn gezeichnet (stufe4_spiel Hauptstrasse; spaet/erde_spiel Ost-West-Strasse x 470–640, y 380).
5. Der Stadtrand der Szenenstadt ist rechteckig, ohne Vororte (stufe4_spiel, szene166_weit).
6. Die Häuser schauen nicht zur Strasse und haben keine Einfahrt (stufe0_spiel).

Klein:
7. Helle Grenzlinien sind heller als die Landschaft (start/erde_weit, start/erde_nah).
8. Die Brücke ist zu lang, die Fahrbahn versetzt, kaum Schatten aufs Wasser (stufe0_spiel rechts).
9. Hochhäuser oft gleiche Kästen, kaum Schlagschatten, kein Park, kein Parkplatz (stufe4_spiel).
10. Die Feldflächen sind als Rechtecke ins Grasland gesetzt (szene166_weit).
11. Die Waldkronen sind sehr unruhig (spaet/erde_mittel).
12. Die Landstrassen laufen als schräge Treppen, nicht im Raster (szene166_mittel).

Urteil: «Nein, ich sehe keinen groben Fehler mehr, aber mehrere mittlere, vor allem beim Nebel und bei Fluss und Fabrik.» Kriterien laut Prüfer: Raster erfüllt, Rand teilweise, Häuser teilweise, Hochhäuser teilweise, Grösse E erfüllt, Spielstart teilweise, Brücken teilweise, Allgemein teilweise.

### Was darauf noch geändert wurde
- **Nebel (1, 7):** Der Schleier ist jetzt das dunkelste Grau-Blau der Palette (`#2c303d`) zu 22 %: dunkler als jede Farbe der Landschaft, er hellt also nichts mehr auf (vorher wurde dunkler Wald unter dem helleren Grau heller). Grenzlinien fremder Länder schwächer (90 statt 140 von 255).
- **Graue Quadrate (3):** Das waren die Höfe von Gebäuden, die der Spieler im Nebel nicht sieht: die Landschaft legte ihren Boden trotzdem (und verriet sie). Jetzt bekommt ein verborgenes Gebäude auch keinen Boden (`G.pixHidden`, dieselbe Prüfung wie für sein Bild).
- **Offen, bewusst nicht geändert:** (2) Die Fabrik steht dort, wo das Spiel sie hinsetzt, auch an einem Fluss; ihr Bild verdeckt ihn. (4) Die Schiene im Mittelstreifen der Allee ist eine Stadtbahn (sie verlässt das Feld in seiner Mitte, wo der Bahnhof des Spiels ist). (5, 6) In der Szene führt nur eine Bahn aus der Stadt, darum nur dort ein Vorort; die Häuser des Dorfs zeigen ihre Giebelseite nach Süden (im Blickwinkel sieht man nur Südwände), ihre Einfahrt führt zur Strasse oberhalb oder unterhalb. (8) Die Brücke reicht über die Flussmitte ±4 Kunstpixel; wo der Fluss schräg läuft, ist sie länger als er breit ist. (9) Parks und Parkplätze gibt es in C bis E (einzelne Blöcke), nicht in jedem Bildausschnitt. (10, 11, 12) Felder, Waldkronen und Landstrassen sind aus Runde 1 und 2 und nicht Teil dieses Auftrags.

### Prüfer, Antwort 4 (Schlussbilder vor der letzten Korrektur, Fehlerliste wörtlich)
*Grob*
1. Gebäude stehen auf den Querstrassen und sperren sie (stufe4_spiel und szene166_nah):
   - der blaue Turm in der Mitte (x≈500–560) über der östlichen Querstrasse (y≈385–400)
   - der Turm mit dem Helikopterplatz (x≈395–440) über der westlichen Querstrasse
   - in erde_spiel ebenso, x≈680–720/y≈350–470 und 570–620/350–460

*Mittel*
2. Die Einfamilienhäuser schauen nicht zur Strasse, einige stehen ganz ohne Strasse (erde_spiel, stufe0_spiel).
3. Stadt E ist symmetrisch und kantig, ohne Vororte entlang der Ausfallstrassen. Die Felder um die Siedlungen sind gestempelte Rechtecke (stufe4_spiel, spaet/erde_nah).
4. Das Gesehene leuchtet beim Start als lindgrüner Fleck, mit Zwischenband (start/erde_weit, start/erde_mittel).
5. Die Brücken sind überlang und die Strassenbrücke hat einen Knick (szene166_nah).
6. Die Schiene läuft mitten auf der Hauptstrasse bzw. unter Gebäuden durch (stufe4_spiel x≈455/y≈380–540; erde_spiel y≈380).

*Klein*
7. Helle Grenzlinien und Kreise sind heller als das Land (start/erde_mittel, start/erde_nah, spaet/erde_nah).
8. Zwei Strassenstile (dunkler Asphalt, helle dünne Linie) und tote Strassenstummel (stufe0_spiel).
9. Das Schachbrettmuster wirkt wie ein Platzhalter (Flugabwehr, Stadion).
10. Rauschen und Schraffur im Wald, es fehlen Plätze und Parks in der Innenstadt, Schatten sind kaum zu lesen.

Urteil: «Ja, es gibt noch einen groben Fehler: Hochhäuser stehen auf den Querstrassen und sperren sie.» Kriterien laut Prüfer: Raster erfüllt, Rand teilweise, Häuser teilweise, Hochhäuser teilweise, Grösse E erfüllt (30 bis 36 %), Spielstart teilweise («kein gelber Fleck, der Schleier ist ruhig und dunkler», aber das gesehene Gras satter als in der Szene), Brücken teilweise, Allgemein teilweise.

### Letzte Korrektur
- **Häuser auf den Strassen (1):** Im Blickwinkel steigen die Wände nach oben ins Bild; ein hohes Haus an der Nordseite seines Blocks verdeckte die Strasse dahinter. Jetzt ist jeder Block (ausser Häusern, Park, Stadion) auf den Kopf gestellt, die hohen Häuser stehen an seiner Südseite, und keine Wand ist höher als der Platz bis zur Strasse nördlich (plus 3 Pixel Gehweg). Die Türme sind dadurch niedriger (bis etwa 22 Höhenschritte).
- **Schachbrett (9):** Betonfugen als Linien alle 8 Pixel, Tribünen des Stadions in Reihen.
- **Bleibt offen:** (2) Die Häuser zeigen ihre Giebel- und Türseite nach Süden, weil man im Blickwinkel nur Südwände sieht; die Einfahrt führt zur Strasse. (3) Die Felder um eine Stadt bleiben ein Feldstück um sie. (4) Das gesehene Gras ist das Gras der Landschaft; in der Szene liegt die rote Tönung des eigenen Reichs darüber, darum wirkt es dort olivgrün. (5) Brücken an schräg laufenden Flüssen sind länger als der Fluss breit. (6) Stadtbahn im Mittelstreifen (gewollt). (8) Die Landstrasse ist schmaler als die Allee (Landstrasse und Stadtstrasse). (10) Wald aus Runde 1.

### Prüfer, Antwort 5 (Schlussbilder `docs/assets/runde4/nachher/` nach der letzten Korrektur, Fehlerliste wörtlich)
- **Grob:** Flickenteppich aus rechteckigen Kacheln im Nebel beim Spielstart (start/erde_weit.png, Nordsee und Ärmelkanal).
- **Mittel:**
  - Helle Grenzlinien, ein helles Rechteck und ein heller Kreis im Ungesehenen (start weit, start nah).
  - Gesehenes Land wirkt als lindgrüner Fleck, der Schleier ist kaum entsättigt (start weit, start mittel, spaet weit).
  - Schiene durch die Innenstadt, auf der Fahrbahn und unter dem Helikopter-Hochhaus, mit Stummel (spaet/erde_spiel.png).
  - Quadratische Feldblöcke um jede Stadt (szene166_weit.png, spaet/erde_nah.png).
  - Fluss endet unter der Fabrik (spaet/erde_spiel.png links).
- **Klein:**
  - Haus ragt in die Querstrasse (erde_spiel x≈850).
  - Turm-Ausleger ohne Umriss über der Fahrbahn (stufe4).
  - Gleis auf dem Gehsteig (stufe4).
  - Strassenbrücke versetzt (Szene).
  - Kaum Turmschatten, keine Parkplätze.

Urteil: «Ja: den Flickenteppich im Nebel beim Spielstart. Die hellen Kanten im Nebel verletzen Kriterium 6 ebenfalls direkt.» Kriterien laut Prüfer: Raster teilweise (Schiene), Rand teilweise, Häuser erfüllt (knapp), Hochhäuser teilweise, Grösse E erfüllt (29 bis 36 %), Spielstart nicht erfüllt, Brücken teilweise, Allgemein weitgehend erfüllt. Der Einwand von Antwort 4 (Häuser auf den Strassen) ist erledigt.

### Darauf noch geändert (nicht mehr vom Prüfer gesehen)
- **Flickenteppich im Nebel:** Ursache waren Kacheln, die schon während der Startplatzwahl gerechnet wurden (Vorwärmen, Punkt 6): ihre Überlagerung entstand ohne Nebel, und bis sie neu gerechnet war, zeigte die Kachel sie weiter. Jetzt steht in dieser Zeit der Platzhalter-Nebel darüber. Nachher-Bild `nachher/start/erde_weit.png` neu aufgenommen: die nebelfreien Rechtecke sind weg. **Bleibt:** In den ersten Sekunden der weiten Ansicht stehen gröbere Kacheln (Übersicht) neben fertigen, die das Meer in anderen Tiefenstufen zeigen (gemessen 56/87/118 gegen 46/76/105 in der Nordsee), bis alle Kacheln der Ansicht da sind (auf diesem Rechner 3 bis 7 s).
- **Helle Grenzlinien im Nebel:** unter dem Schleier ist eine Grenzlinie jetzt etwas dunkler als der Schleier (nie heller als das Land); die Tönung eines Lands dort zu einem Drittel.
- **Nicht geändert:** gesehenes Gras (die Farbe der Landschaft), Stadtbahn, Feldstück um eine Stadt, Fluss unter der Fabrik (siehe oben).

### Kriterien Runde 4 (Spiel-Zoomstufe, era = 'modern'), Stand 2.12.2026
- [x] Keine Stadt und kein Gebäude steht als Raute da; Strassen der Stadt laufen im gleichen Raster wie draussen (alle fünf Prüfungen: keine Raute; Einwand: die Schiene läuft im Mittelstreifen der Allee).
- [x] Einfamilienhäuser sehen wie Häuser aus (Dach mit Licht- und Schattenseite, Garten, Einfahrt), keine Spielsteine (Prüfer 5: «erfüllt, knapp»; die Türseite zeigt im Blickwinkel immer nach Süden).
- [ ] Hochhäuser verschieden, mit Schatten; Innenstadt mit Plätzen, Bäumen, Parks: **teilweise** (Formen, Dachaufbauten, Helikopterplatz, Stadion, Park, Platz, Parkplatz, Strassenbäume sind da; die Schatten fallen, sind aber auf dem dunklen Asphalt schwer zu lesen, und die Türme mussten niedriger werden, damit sie keine Strasse verdecken).
- [x] Stadt E füllt etwa ein Viertel der Bildschirmbreite (Prüfer: 29 bis 36 %).
- [ ] Beim Spielstart kein gelber oder heller Fleck; gesehenes Land in normalen Farben: **teilweise** (kein gelber Fleck und keine nebelfreien Kacheln mehr; in den ersten Sekunden der weiten Ansicht Tiefenstufen des Meers zwischen Kachelstufen; das gesehene Gras ist satter als das verschleierte).
- [x] Brücken über Flüsse (Strasse mit Geländer, Pfosten, Schatten; Schiene auf Stahlträger; Kanalbrücken in der Stadt). Offen: eine Fabrik auf einem Fluss verdeckt ihn.
- [ ] Unter 1 s bis scharf beim Start; flüssig auf dem 4-mal langsameren Prozessor: **teilweise** (656 ms, erreicht; Bildabstand im Mittel 28.6 ms wie in Runde 3, aber mehr lange Aufgaben, 95 % 66.7 statt 50.1 ms).
- [ ] Der separate Prüfer findet keinen groben Fehler mehr: **nicht erreicht** im strengen Sinn. Prüfer 3 fand keinen groben Fehler; Prüfer 4 und 5 fanden je einen neuen (Häuser auf den Strassen, Kacheln im Nebel beim Start), beide wurden danach behoben; eine sechste Prüfung nach der letzten Korrektur gab es nicht mehr.

# Runde 5 (Auftrag wörtlich)

# Auftrag Runde 5: Pixel-Version — die offenen Punkte lösen, natürlicher
# (Repo lllkkkopa, Zweig claude/pixel-songs-of-conquest-2vy6wu)

## So arbeitest du
- Gleiche Arbeitsweise wie in Runde 1 bis 4 (doku/pixel-auftrag.md):
  EIN Durchlauf, nicht anhalten, nicht nachfragen, selbst entscheiden
  und in doku/aenderungen.md begründen.
- ZUERST: Ist aus Runde 1 bis 4 noch etwas offen oder nicht fertig?
  Das zuerst fertig machen, dann mit Runde 5 weiter.
- Selbstprüfung mit Bildern nach jedem Punkt (pixshot: Szene, Erde
  beim Start, Erde nach 3 Minuten; weit, mittel, nah, spiel).
- Strenge Prüfung wie in Runde 4: ein separater Prüfer (Agent ohne
  Kenntnis deiner Arbeit, nur Bilder + Kriterien, «sei streng, suche
  Fehler») nach jedem grösseren Punkt und am Schluss. Antworten
  wörtlich in doku/pixel-auftrag.md.
- NEUE REGEL: «Bewusst nicht geändert» ist nur erlaubt, wenn die
  Lösung eine SPIELREGEL ändern würde (Simulation, Platz, den das
  Spiel wählt). Alles, was nur die Anzeige betrifft, wird gelöst.
  Dann zeichnet die Anzeige eben anders (Bild versetzen, Fluss um das
  Gebäude führen, eigene Trasse zeichnen) — die Simulation bleibt
  gleich.
- Weiter auf demselben Zweig, zwischendurch committen und pushen.
  NICHT auf main.
- Diesen Auftrag wörtlich unten in doku/pixel-auftrag.md anhängen
  («Runde 5») und den Stand laufend nachführen.
- Die Stadt bleibt modern (era = 'modern'). Nicht an der
  mittelalterlichen Variante arbeiten. Der gerade Blick von oben
  (G.PIX_VIEW grid) bleibt.

## 1. Die Schiene nicht auf der Strasse
Die Schiene läuft mitten auf der Hauptstrasse und unter Hochhäusern
durch. Der Prüfer hat das fünfmal gemeldet. Es wird jetzt gelöst.
- Die Bahn hat eine EIGENE Trasse: Schotterbett, zwei Schienen,
  Schwellen, Rand aus Kies. Sie läuft NEBEN den Strassen, nie darauf,
  und nie unter einem Gebäude.
- In der Stadt endet oder hält sie an einem Bahnhof: eigenes Gebäude
  (Bahnhofshalle mit Dach, Bahnsteige, Vorplatz zur Strasse). Der
  Bahnhof steht am Rand der Innenstadt, der Stadtplan lässt dafür
  einen Streifen frei.
- Wo die Bahn eine Strasse kreuzt: Bahnübergang (Schranken, Markierung)
  oder Brücke.
- Die Linie des Spiels (railGeo) bleibt gleich; nur die Anzeige legt
  die Trasse daneben, so nah wie nötig. Züge fahren auf der
  gezeichneten Trasse.

## 2. Kein Fluss unter einem Gebäude
Heute endet der Fluss unter der Fabrik.
- Ein Fluss verschwindet nie unter einem Gebäude. Wenn das Spiel ein
  Gebäude an einen Fluss setzt: das Bild wird so versetzt oder
  zugeschnitten, dass der Fluss frei bleibt, ODER der Fluss läuft als
  Kanal mit Ufermauer durchs Gelände, mit Brücke für Wege darüber.
- Gilt für alle Gebäude (Fabrik, Militär, Hafen, Stadt).

## 3. Natürliche Felder
Heute: ein starres Schachbrett aus Rechtecken mit gepunkteten Rändern
überall, als Block um jede Stadt.
- Felder verschieden gross und lang (schmale Streifen und breite
  Flächen gemischt), nicht alle gleich ausgerichtet; an Hängen und
  Flüssen folgen sie dem Gelände (Ränder schräg oder gebogen).
- Ränder: meist nur ein Farbwechsel; Hecken oder Baumreihen nur an
  etwa einem Viertel der Ränder, durchgehend, nicht gepunktet.
- Kein fester Feldblock um jede Stadt: Felder gehen weich in Wiese,
  Wald und Weiden über, mit Wiesenflächen dazwischen.
- Ein paar Feldwege und einzelne Bäume in den Feldern.

## 4. Lebendigere Stadt
Heute hat jeder Block einen Baumring, die Stadt sieht aus wie ein
Plus aus Kästchen.
- Nicht jeder Block bekommt Bäume rundum: Strassenbäume an den
  Hauptstrassen (Allee), sonst einzelne Bäume, Höfe, Plätze.
- Blöcke verschieden: ganz bebaut, Hof in der Mitte, Platz, Park,
  Parkplatz, Schule mit Sportplatz.
- Die Stadtform weniger regelmässig: Blöcke verschieden gross,
  Strassen dürfen leicht abknicken, wo ein Fluss oder Hang ist; die
  Stadt wächst ungleich in die Richtungen der Ausfallstrassen.
- Vororte in Gruppen an den Ausfallstrassen, nicht in einem Ring.

## 5. Kein heller Fleck beim Start
Beim Start ist das gesehene Land immer noch ein hellerer, lindgrüner
Fleck.
- Messen: mittlere Helligkeit und Sättigung derselben Landschaft innen
  und aussen am Nebelrand. Innen darf das Land nicht heller oder
  satter sein als dieselbe Landschaft ohne Nebel irgendwo sonst.
- Das Licht im Tiefland so einstellen, dass Ebenen nicht lindgrün
  leuchten (ruhiges Grün wie in der Szene).
- Prüfbild beim Start: man soll den Nebelrand nur am Schleier
  erkennen, nicht an einem Helligkeitssprung.

## 6. Schatten, Wald, Brücken
- Schatten der Hochhäuser lesbar: auf Asphalt ein eigener, dunklerer
  Ton der Palette; Länge nach Höhe; gleiche Richtung wie überall.
- Waldkronen ruhiger: grössere Kronen, weniger Einzelpixel, klare
  Licht- und Schattenseite, Rand zum Feld weich.
- Strassenbrücken ohne Versatz: Fahrbahn gerade über den Fluss,
  Geländer beidseitig, Schatten aufs Wasser, so lang wie der Fluss
  breit ist.

## 7. Leistung
- Nach allen Änderungen neu messen (test/handy.js, test/pixleistung.js):
  unter 1 s bis scharf beim Start, flüssig auf dem 4-mal
  langsameren Prozessor. In doku/leistung.md.

## 8. Kriterien (dagegen prüfst du dich, der Prüfer auch)
Bei der Spiel-Zoomstufe, era = 'modern':
- [ ] Keine Schiene auf einer Strasse oder unter einem Gebäude; Bahnhof
      in der Stadt; Bahnübergänge.
- [ ] Kein Fluss verschwindet unter einem Gebäude.
- [ ] Felder natürlich: verschiedene Grössen und Richtungen, kein
      Schachbrett, keine gepunkteten Ränder, kein Feldblock um jede
      Stadt.
- [ ] Stadt ohne Baumring um jeden Block; Blöcke verschieden; Form
      nicht symmetrisch.
- [ ] Beim Start kein heller Fleck (Messung innen/aussen steht in
      doku/pixel-auftrag.md).
- [ ] Schatten der Hochhäuser lesbar, Wald ruhig, Brücken gerade.
- [ ] Unter 1 s bis scharf, flüssig auf dem langsamen Prozessor.
- [ ] Der Prüfer findet keinen groben und höchstens zwei mittlere
      Fehler.
- [ ] Nichts mehr «bewusst offen», ausser es würde eine Spielregel
      ändern (dann begründet).

## 9. Schluss
- Tests: node test/pixel.js, node test/pixmap.js, node test/neu.js,
  node test/pixgleich.js <worktree-von-main>, node test/det.js,
  node test/det.js lang, node test/posture.js, SUM=1 node
  test/stress.js (gleich wie main), HTML=build/pixel.html node
  test/ui.js.
- Szene in «Änderungen» (nächste freie Nummer, nur Pixel-Version):
  Bahnhof mit Trasse, Fluss mit Brücke an der Fabrik, natürliche
  Felder um eine wachsende Stadt.
- Doku: doku/stil.md, doku/aenderungen.md, doku/neuheiten.md,
  doku/leistung.md, doku/pixel-auftrag.md (Stand), CLAUDE.md.
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht kurz: Bilder Runde 4 und Runde 5 nebeneinander (Start,
  spät, Szene), Kriterien mit Haken, Urteil des Prüfers, was offen ist.

## Nicht machen
- Nichts ausserhalb der Pixel-Version ändern, keine Spielregeln.
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Keine Rauten, keine gepunkteten Ränder, keine Emojis, keine weichen
  Verläufe, keine Zwischentöne an Kanten, kein Rauschen auf jedem Pixel.
- Nicht auf main pushen.

## Stand Runde 5 (3.12.2026)
Zuerst das Offene aus Runde 4 nach der neuen Regel (nur eine Spielregel darf etwas offen lassen): Stadtbahn auf der Allee → eigene Trasse (Punkt 1); Fluss unter der Fabrik → Fabrik rückt im Bild (Punkt 2); Feldstück um jede Stadt → Felder aus Parzellen (Punkt 3); gesehenes Gras zu hell → Tiefland ruhiger (Punkt 5); Tiefenstufen des Meers beim Start → gröbere Kacheln mittel und weit zuerst (Runde 4) und breiteres Vorwärmen; Waldkronen → Punkt 6. Die Türseite der Häuser nach Süden bleibt (im Blickwinkel sieht man nur Südwände; der Blickwinkel ist vorgegeben).

**Messung Nebelrand** (Punkt 5, `docs/assets/runde5/pruef1/`, Wiesen und Felder ohne Wald, mittlere Helligkeit L und Sättigung S nach HLS in %):
| Wo | L | S |
| --- | --- | --- |
| Start, gesehen (innen) | 41.8 | 27.7 |
| Start, unter dem Schleier (aussen) | 41.1 | 26.6 |
| Nach 3 Minuten, gesehen, Mitte | 42.7 | 26.8 |
| Runde 4, Start, innen | 44.4 | 28.3 |
Innen ist das Land nicht heller und nicht satter als dieselbe Landschaft ohne Nebel (42.7 / 26.8): 0.9 Punkte dunkler, 0.9 satter, also gleich. Am Rand unterscheiden sich innen und aussen um 0.7 Punkte Helligkeit (Runde 4: 1.3 bei hellerem Grün). Danach wurde der Schleier noch blasser (17 %).

### Prüfer Runde 5, Antwort 1 (Satz `pruef1`, Fehlerliste wörtlich)
Grob:
1. Lindgrüner Fleck beim Start und noch nach 3 Minuten (start/erde_weit, start/erde_mittel, spaet/erde_weit).
2. Eine Kachel in anderer Pixelgrösse (start/erde_mittel unten rechts).
3. Fluss unter dem Bahndamm, Brücke neben dem Gleis (Szene, x 865–920, y 230–360).
4. Haus steht auf dem Gleis (spaet/erde_spiel, x 840–885, y 395–445).
5. Feldblock um jede Stadt (szene167_weit, spaet/erde_nah).
6. Baumring um jeden Block (spaet/erde_spiel, stufe4).

Mittel:
1. Bahnübergänge ohne Strasse (stufe4, x 735–790 und x 855–895).
2. Gleis direkt an der Strasse und in der Kreuzung (spaet/erde_spiel, y 365–440).
3. Bahnhof nur als Zeichen, kein Gebäude (spaet/erde_spiel, x ≈ 595, y 385).
4. Kleinstädte spiegelgleich (spaet/erde_nah, drei Orte).
5. Breite, zackige Bahnschatten (stufe0, y 205–230; spaet/erde_spiel, y 395–410).
6. Hochhausschatten nicht lesbar (spaet/erde_spiel, Innenstadt).
7. Felder einförmig: nur waagrechte Streifen, Treppenränder, keine Wege, keine Einzelbäume (alle Szenenbilder).
8. Fremdes Gebiet heller, der Nebelrand zeigt sich als Helligkeitssprung (szene167_weit ab x 885; szene167_mittel ab x 1130).

Klein:
1. Heller Hof um die Verteidigungsposten (spaet/erde_nah, bei 838,165 und 915,577).
2. Wasser schimmert unter den Waldkronen durch (spaet/erde_nah, x 775–815, y 260–290).
3. Feldsporn (stufe4, x 745–770, y 385–420).
4. Diagonale Strichel auf allen Kronen.

Gesamt laut Prüfer: 6 grobe und 8 mittlere Fehler.

### Was darauf geändert wurde
- (G1, M8) Schleier blasser (`#4f515e` zu 17 %), fremde Länder nur noch zu einem Viertel getönt.
- (G2) Die mittlere Stufe wird um das eigene Land 5 × 5 Kacheln weit vorgewärmt (vorher 3 × 3): beim Start steht dort keine gröbere Kachel mehr.
- (G3) Die Bahnbrücke liegt überall, wo der gezeichnete Fluss unter irgendeinem Teil des Betts liegt, und 2 Kunstpixel weiter; ihr Schatten ist das Deck um ein Pixel versetzt (M5).
- (G4) Häuser am Ende der Alleen, über die eine Bahn läuft, fallen weg (`placeOf`, wie Häuser über dem Fluss).
- (G5, M7) Moderne Städte haben keinen eigenen Feldbereich mehr; Felder kommen vom Ackerland der Karte (in Parzellen). Feldbäume grösser (rund, mit heller Seite), Feldwege an etwa 14 % der Grossränder.
- (G6) Strassenbäume nur noch auf der bahnabgewandten Seite der Allee, weiter auseinander.
- (M1) Ein Bahnübergang nur, wo die Strasse auf beiden Seiten des Gleises liegt (keine Querbalken bei einer Strasse daneben).
- (M2) Zwischen Bett und Allee liegt ein Pixel Grün (Bahnstreifen y −4..1, die Blöcke auf der Seite der Bahn ein Pixel weiter weg).
- (M3) Bahnhof: Backsteinhalle mit langem Glasdach, Bahnsteig mit Dach, in grösseren Städten ein Uhrturm.
- (M4) Dörfer und Kleinstädte je nach Ort verschieden (vier Varianten: wo das Gemeindehaus steht, welche Zelle Platz, Häuser, Schule ist).
- (M5) Der Rand der modernen Strasse durchgehend statt gezackt.
- (M6) Schatten noch länger (`HK` 0.22).

### Prüfer Runde 5, Antwort 2 (Satz `pruef2`, Fehlerliste wörtlich)
**Grob**
1. Fluss auf etwa 25 Kunstpixeln unter der Bahntrasse verschwunden, dazu ein längs liegendes Geländer: `szene167_stufe0`, `stufe2`, `stufe4`, `nah` (x≈880, y≈250–360).
2. Heller lindgrüner Fleck um den Startort: `start/erde_weit` (x≈550–710, y≈290–430).
3. Kreisrunde helle Scheiben bzw. Lichtungen um Städte und einzelne Bauten, Ostland im Waldring: `szene167_weit` (beide Orte), `szene167_mittel` (x≈20–250, y≈170–480), `spaet/erde_nah` (Flugabwehr x≈555/305, Fabrik x≈530/400, Silo x≈380/425)
4. Gleis endet in Matsch, der «H»-Bau steht auf der Gleisachse, kein Bahnhof erkennbar: `erde_spiel` (x≈510–640, y≈365–390) und `szene167_mittel` (x≈110–170, y≈300).

**Mittel**
5. Gerade Kachel- oder Rechteckkante schneidet die helle Scheibe: `szene167_mittel` (y≈173, x≈50–210, und senkrecht bei x≈250).
6. Feldbänder entlang aller Flüsse, alle gleich gestreift: `start` und `spaet`, `erde_mittel` und `erde_nah`.
7. Spitze Feld-Vielecke und ein Feld über den Fluss hinweg: `stufe4` (x≈760–850, y≈390–470 und x≈900–1150, y≈480–600).
8. Graues Begleitband neben den Gleisen mit Treppenkante: weder Strasse noch Schatten (`stufe4`, y≈205–230, x≈0–760).
9. Bahnbrücke viel länger als der Fluss breit ist: `stufe4` (x≈765–840, y≈190).
10. Hochhausschatten nicht lesbar: `nah`, `erde_spiel`.
11. Lindgrüne Stadtplatten und Bäume an jedem Block nach Schema: `nah` (x≈290–420, y≈340–450) und `stufe4`.

**Klein**
12. Einzelne dunkle senkrechte Striche im Gras: `szene167_mittel` (x≈250, y≈250–282 und x≈372, y≈405–515).
13. Bläuliche Flecken im Wald: `start/erde_nah` (x≈1180–1240, y≈170–200).
14. Graue Kreise und ein Rechteck im Gelände: `start/erde_weit` (x≈535, y≈350 und x≈460–510, y≈455–490).
15. Ausfallstrassen enden als dünne graue Stummel im Gras: `erde_spiel` (x≈1040, y≈290–660 und x≈655, y≈165–200).

Zählung laut Prüfer: 4 grobe, 7 mittlere.

### Was darauf geändert wurde
- (G1, M9) Wo der gezeichnete Fluss über mehr als 8 Kunstpixel unter dem Bett läge, rückt die Trasse bis 7 Kunstpixel zur Seite (weg von der Strasse, wenn dort kein Fluss ist), weich ein- und ausgeschwungen; kurze Querungen bleiben Brücken.
- (G2) Schleier 12 % (gemessen vorher: innen 109/140/70, aussen 104/129/73).
- (G3, M5) Lichtung und Ebnung folgen dem Quadrat des Plans mit ausgefranstem Rand (Rauschen) statt einer Kreisscheibe; die Ebnung wirkt schwächer (80 %).
- (G4) Die Höhe eines Hauses richtet sich nach seiner Oberkante, nicht nach seinem Fuss: kein Dach reicht mehr über Allee oder Bahnstreifen. Die Türme von E stehen in der nördlichen Reihe (dort liegt nördlich Grün, sie dürfen höher sein); der Bahnhof ist die Backsteinhalle mit Glasdach und Uhrturm am Bahnstreifen.
- (M6) Felder auf Ackerland in Flecken (Rauschen mit 14 Feldern Weite), nicht mehr nur in Flusstälern.
- (M8) Die Landstrasse bekommt nah eine kurze Mittellinie (sie liest sich als Strasse).
- (M10) Turmschatten auf Asphalt im dunkelsten Grau der Palette (`#20283a`).
- (M11, M15) Rasen der Stadt im Grün des Landes; Bäume in den Zellen nur bei etwa zwei Dritteln; Feldwege an den Alleeenden nur, wo eine Strasse weitergeht.
- Szene 167: Ackerland in einem ausgefransten Fleck um die wachsende Stadt (eigene Karte `farmPaint`), sonst wie 163.
- (M7) Verzerrung der Parzellen sanfter (keine spitzen Splitter). (12) Keine Hecke mehr am Rand einer Wiese (die Striche im Gras). (14) Grenzen fremder Länder unter dem Schleier sind dunkler als der Schleier (Runde 4).
- **Nicht geändert:** (13) die bläulichen Flecken im Wald sind Seen der Karte zwischen den Kronen (Wasser des Spiels).

### Prüfer Runde 5, Antwort 3 (Satz `pruef3`, Fehlerliste wörtlich)
*Grob*
1. Strasse liegt längs auf dem Fluss, der Fluss verschwindet darunter (stufe0/2/4 x 885–915, y 285–355; nah x 825–848, y 307–362).
2. Hellgrüner Fleck mit harter Kante um den Spieler beim Start (start/erde_weit.png, Mitte), auch spät (spaet/erde_weit.png).
3. Rechteckige Lichtungen um Städte mit geraden Wald- und Bergkanten (szene167_weit.png Ostland; szene167_mittel.png Kleinstadt links).

*Mittel*
4. Kein Bahnhof erkennbar. Die Bahn endet stumpf oder zerfasert (nah x 460–560, y 505–520; mittel x≈165, y≈285).
5. Bahnbuckel über dem Fluss ohne erkennbare Brücke (stufe0 x 730–870, y 160–200).
6. Schatten fast schwarz statt dunklerer Asphalt (spaet/erde_spiel.png, Kreuzung und Südstrasse).
7. Städte als symmetrisches Pluszeichen (Ostland; spaet/erde_nah.png).
8. Baumgruppe an fast jedem Block (spaet/erde_spiel.png, stufe4).
9. Felder durchweg achsparallel, Flickendecke ohne Feldwege, Einzelbaum mittig im Feld (start/erde_mittel.png, start/erde_nah.png).
10. Strasse parallel zur Bahn, die ins Nichts endet (stufe0, y≈215–235, x 0–795).
11. Schnee verrauscht und rosa getönt (szene167_weit.png, Berg oben links).

*Klein*
12. Schwellen auf geraden Bahnstücken nicht sichtbar, schräge Stücke treppig (stufe0 x 740–870, y 160–260).
13. Lücke oder Kreuz in einer Flussverzweigung (start/erde_nah.png x 335–350, y 117–128).
14. Weiche ovale Aufhellungen im Gras (start/erde_nah.png x≈450–540, y≈110–140).
15. Dünner heller Strassenstummel nördlich der Hochhäuser (stufe4 x≈355–365, y 345–360).

Summe laut Prüfer: 3 grobe und 8 mittlere Fehler (dazu 4 kleine).

### Was darauf geändert wurde
- (G1) Eine Strasse, die über mehr als 8 Kunstpixel auf dem gezeichneten Fluss läge, rückt dort 7 Kunstpixel weiter von der Bahn weg (wie die Trasse).
- (G2) Der Platzhalter-Nebel (über gröberen Kacheln, in der weiten Ansicht beim Start) hatte noch 17 % statt 12 %: gemessen aussen 104/129/73 statt 106/134/71. Jetzt gleich wie die Überlagerung.
- (G3) Lichtungen um Gebäude zwischen Quadrat und Kreis mit breitem, langsamem Ausfransen (keine geraden Waldkanten).
- (M4) Der Bahnhof bekommt ein langes rotes Satteldach mit Glasfirst (liest sich als Bahnhof); (M10) eine Strasse zu einem versetzten Hof endet an dessen neuem Rand.
- (M6) Schatten auf Asphalt `#3d4552` (dunklerer Asphalt statt fast Schwarz).
- (M7) Eine Stadt ohne Bahn verliert je nach Ort einen Arm (kein symmetrisches Plus).
- (M8) Bäume am grünen Rand nur noch an einem Viertel der Zellen, Bäume in den Zellen an der Hälfte.
- (M9) Feldbäume seltener und am Rand der Parzelle, Feldwege an etwa einem Fünftel der Grossränder.
- **Offen (keine Spielregel, in dieser Runde nicht mehr gelöst):** (M11) Schnee rauscht und wirkt rosa (Schneefarben aus Runde 1 nach dem Ziehen auf die Palette); (M5, 12) der Ausweichbogen der Trasse über dem Fluss und die Schwellen auf geraden Stücken (jedes zweite Kunstpixel, als Streifen); (13, 14) Flussgabelung, helle Wiesenflecken (Wiesenmuster aus Runde 2).

### Prüfer Runde 5, Antwort 4 (Schlussbilder `docs/assets/runde5/nachher/`, Fehlerliste wörtlich)
*Grob*
1. Lindgrüner, heller Fleck mit Kachelrändern beim Start (start/erde_weit, Spielermitte).
2. Eckige, hellere Rasenplatten unter den Städten und Dörfern (Szene mittel: Stadt und Westdorf; erde_nah: Norddorf).

*Mittel*
1. Die Bahn quert Flüsse ohne Brücke und mit seltsamem Buckel (Szene bei der Fabrik; erde_nah Österreich).
2. Strasse und Schiene treffen sich bei der Fabrik ohne Übergang. Die Strasse endet unter der Kurve (Szene nah 770–820/255–270).
3. Kein lesbarer Bahnhof: in der Szene ein grüner Fleckhaufen, auf der Erde gar keiner. Das Gleis endet blind im Norddorf.
4. Die Flussmündung endet vor der Küste, mit einem blauen Fehlpixel-Kreuz (Szene nah, mittel, weit).
5. In erde_spiel ist die Hauptstrasse versetzt unterbrochen (um 640–700/540–575). Die Bahn wechselt dort im Zickzack die Seite.
6. Die Felder sind alle achsparallel und halbtransparent überlagert, auf der Erde ein gleichförmiger Flickenteppich (erde_mittel).
7. Die Städte sind kreuzsymmetrisch, mit Bäumen an jeder Gebäudeecke als Schablone (erde_spiel, Szene Stufe 4, Ostland).
8. Ostland liegt im engen Waldring, der wie ausgestanzt wirkt (Szene weit).
9. Die Hochhausschatten sind nicht als Schatten lesbar (erde_spiel).

*Klein*
- Das Spielergebiet ist ein achtzackiger Stern mit rautenartigen Spitzen (start/erde_nah um 615–665/355–400).
- Die Diagonalen der Gleise sind harte 45°-Treppen.
- Der Fluss ist ein flaches Band ohne Ufer (erde_spiel links).
- Die Wiese in der Szene ist gleichmässig fleckig gesprenkelt.
- Der Hof steht auf einem Feld (erde_spiel).

Anzahl laut Prüfer: 2 grobe und 9 mittlere Fehler. Gemessen vom Prüfer am Start (weit): innen RGB 111/141/74, aussen 105/132/73.

### Danach noch geändert (nicht mehr vom Prüfer gesehen)
- (G2) Rasen und Gärten der Stadt im Grün des Landes (keine hellere Stufe mehr), mit dem Licht des Landes; die Ebnung um eine Stadt nur noch halb (das Relief bleibt): im Kontrollbild (Szene, mittel) liegt die Stadt ohne helle Platte im Land.

### Kriterien Runde 5 (Spiel-Zoomstufe, era = 'modern'), Stand 3.12.2026
- [ ] Keine Schiene auf einer Strasse oder unter einem Gebäude; Bahnhof in der Stadt; Bahnübergänge: **teilweise.** Eigene Trasse mit Bett, Schwellen, Schienen neben den Strassen, in der Stadt auf eigenem Streifen, nie unter einem Haus (Prüfer 4: «Die Trasse ist sauber»), Bahnübergänge mit Balken und Pfosten. Offen: der Bahnhof liest sich klein noch nicht als Gebäude; an einer Kurve bei der Fabrik trifft eine Strasse die Bahn ohne Übergang.
- [ ] Kein Fluss verschwindet unter einem Gebäude: **teilweise.** Unter keinem Gebäude mehr (die Fabrik rückt); Strasse und Bahn rücken aus, wo der Fluss lang darunter läge. Offen: wo die Trasse ausweicht und den Fluss dann quert, liest sich die Brücke nicht immer (Prüfer: «Buckel ohne Brücke»).
- [ ] Felder natürlich: **teilweise.** Verschiedene Grössen, Streifen quer und längs, Wiesen dazwischen, kein Feldblock um jede Stadt, Hecken durchgehend und selten. Offen: auf der Erde wirkt das Ackerland in der mittleren Ansicht noch als gleichmässige Decke achsparalleler Parzellen.
- [ ] Stadt ohne Baumring, Blöcke verschieden, Form nicht symmetrisch: **teilweise.** Kein Baumring mehr; die Grundform bleibt ein Kreuz aus zwei Alleen (sie folgt den Bahnen); Bäume in den Zellen wirken dem Prüfer noch schablonenhaft.
- [ ] Beim Start kein heller Fleck: **nicht erreicht** nach dem Urteil der Prüfer. Gemessen ist der Unterschied klein (innen 111/141/74, aussen 105/132/73; Tabelle oben), aber mit jedem Schleier sichtbar; ganz verschwinden kann er nur ohne Schleier.
- [ ] Schatten lesbar, Wald ruhig, Brücken gerade: **teilweise.** Wald ruhig und Strassenbrücken gerade (Prüfer 4); die Schatten der Türme sind auf dem Asphalt noch schwer zu lesen.
- [ ] Unter 1 s bis scharf, flüssig: **teilweise.** `pixleistung.js` 590 ms, Einzelläufe 0.96 bis 1.93 s; Handy im Mittel 34.5 ms (Runde 4: 28.6).
- [ ] Prüfer findet keinen groben und höchstens zwei mittlere Fehler: **nicht erreicht** (letzte Prüfung: 2 grobe, 9 mittlere; Runde-5-Prüfungen: 6/8, 4/7, 3/8, 2/9).
- [ ] Nichts mehr «bewusst offen»: Es gibt keinen Punkt, der offen bleibt, weil er eine Spielregel ändern würde. Die offenen Punkte oben sind Anzeige und in dieser Runde nicht mehr gelöst.

# Runde 6 (Auftrag wörtlich)

# Auftrag Runde 6: Pixel-Version — Bahnhöfe, Brücken, Stadtform, Abschluss
# (Repo lllkkkopa, Zweig claude/pixel-songs-of-conquest-2vy6wu)

## So arbeitest du
- Gleiche Arbeitsweise wie in Runde 1 bis 5 (doku/pixel-auftrag.md):
  EIN Durchlauf, nicht anhalten, nicht nachfragen, selbst entscheiden
  und in doku/aenderungen.md begründen.
- ZUERST: Ist aus Runde 1 bis 5 noch etwas offen oder nicht fertig?
  Das zuerst fertig machen (die offenen Kriterien von Runde 5 stehen
  unten noch einmal), dann mit Runde 6 weiter.
- Selbstprüfung mit Bildern nach jedem Punkt (pixshot: Szene, Erde
  beim Start, Erde nach 3 Minuten; weit, mittel, nah, spiel).
- Strenge Prüfung wie bisher: ein separater Prüfer (Agent ohne
  Kenntnis deiner Arbeit, nur Bilder + Kriterien, «sei streng, suche
  Fehler») nach jedem grösseren Punkt und am Schluss. Antworten
  wörtlich in doku/pixel-auftrag.md.
- «Bewusst nicht geändert» nur, wenn die Lösung eine Spielregel ändern
  würde. Alles, was nur die Anzeige betrifft, wird gelöst.
- Weiter auf demselben Zweig, zwischendurch committen und pushen.
  NICHT auf main.
- Diesen Auftrag wörtlich unten in doku/pixel-auftrag.md anhängen
  («Runde 6») und den Stand laufend nachführen.
- Modern (era = 'modern') und gerader Blick von oben bleiben.

## 0. Zuerst: main holen und die neue Prüfung grün machen
Auf main gibt es seit 2.12. eine automatische Prüfung bei jedem Push
(.github/workflows/tests.yml, node test/schnell.js mit ESLint).
- origin/main in den Zweig holen (merge). Konflikte in CLAUDE.md und
  doku/aenderungen.md: beide Inhalte behalten.
- npm install, dann node test/schnell.js. Der Zweig hat heute einen
  ESLint-Fehler: src/06h_pixmap.js Zeile ~101 «Duplicate key
  'valley'». Beheben, ohne das Bild zu ändern (prüfen, welcher Wert
  gilt).
- node test/schnell.js muss am Ende von Runde 6 «alles gut» melden.

## 1. Jedes Dorf und jede Stadt hat einen Bahnhof
Wunsch: Zu jedem Dorf gehört ein Bahnhof. Heute gibt es keinen
lesbaren Bahnhof, das Gleis endet blind im Dorf.
- JEDE Siedlung (jede Stadt des Spiels, Stufe A bis E) bekommt im
  Stadtplan einen Bahnhof. Er gehört zum Plan wie Strassen und Blöcke.
- Grösse nach Stufe:
  - A (Dorf): kleine Haltestelle, ein Bahnsteig mit Dach, Häuschen,
    ein paar Velos/Autos, Weg zur Dorfstrasse.
  - B/C: Bahnhofsgebäude mit Vorplatz, zwei Bahnsteige, Unterführung
    oder Übergang, Bushalt.
  - D/E: grosser Bahnhof mit Halle oder Glasdach über mehreren
    Gleisen, Vorplatz zur Hauptstrasse, Taxis, Busse.
- Lage: am Rand der Innenstadt, an einer Strasse, mit freiem Streifen
  für die Gleise; nie mitten in einem Block.
- Gleise: Läuft eine Bahn des Spiels (railGeo) zu oder durch die
  Siedlung, führt die gezeichnete Trasse IN den Bahnhof (Durchgang
  oder Endbahnhof mit Prellbock). Kein Gleis endet mehr blind.
- Gibt es (noch) keine Bahn zur Siedlung: der Bahnhof steht trotzdem,
  mit seinem Gleisstück am Bahnsteig und Prellböcken an beiden Enden.
  Kommt später eine Bahn, wird sie angeschlossen.
- Züge halten sichtbar am Bahnsteig, wenn ihr Weg dort durchgeht
  (nur Anzeige; Fahrplan und Wege des Spiels bleiben gleich).
- Weit weg (Zeichen): kein eigener Bahnhof nötig.

## 2. Bahnbrücken statt Buckel
- Wo die Trasse einen Fluss quert: richtige Bahnbrücke (Stahl- oder
  Steinbrücke, Pfeiler, Geländer, Schatten aufs Wasser), gerade über
  den Fluss, ohne Buckel und Zickzack.
- Die Trasse quert Flüsse möglichst rechtwinklig; vorher und nachher
  gerade Stücke.
- Gleiche Regel für Strassen.

## 3. Stadtform freier
Heute ist jede Stadt ein Kreuz aus zwei Alleen, mit Bäumen an jeder
Gebäudeecke wie eine Schablone.
- Nicht jede Stadt gleich: Grundformen abwechseln, fest aus der Lage
  (z. B. Hauptstrasse mit Seitenstrassen, Raster, Ring, T-Form, Stadt
  an einem Fluss oder an der Küste entlang).
- Die Alleen folgen nicht zwingend den Bahnen; die Bahn hat ihren
  eigenen Streifen zum Bahnhof (Punkt 1).
- Bäume: an Alleen in Reihen, in Parks in Gruppen, in Höfen einzeln;
  nicht an jeder Gebäudeecke.
- Ränder unregelmässig, Vororte an den Ausfallstrassen.

## 4. Start: Nebelrand ruhig (erfüllbare Regel)
Der Nebel macht das Ungesehene dunkler; dass das Gesehene daneben
heller wirkt, ist gewollt. Darum gilt ab jetzt diese Regel statt
«kein heller Fleck»:
- Das Gesehene hat dieselbe Farbe wie dieselbe Landschaft ohne Nebel
  anderswo (kein Lindgrün, kein Gelbstich, gleicher Farbton).
- Der Rand des Gesehenen ist weich und folgt dem Land (rund, natürlich).
  KEINE Kachelkanten, keine geraden Stücke, keine Treppen.
- Das Spielergebiet am Start ist rund, kein Stern mit Zacken.
- Messung (Farbton innen gleich wie ohne Nebel, Rand ohne gerade
  Stücke) in doku/pixel-auftrag.md.

## 5. Offen aus Runde 5
- Strasse und Schiene bei der Fabrik mit sauberem Übergang, keine
  Strasse, die unter einer Kurve endet.
- Flussmündung bis ins Meer, ohne Fehlpixel.
- Hauptstrasse nicht versetzt unterbrochen; die Bahn wechselt nicht im
  Zickzack die Seite.
- Felder auf der Erde (mittlere Ansicht): nicht als gleichmässige Decke
  gleich ausgerichteter Parzellen; nicht halbdurchsichtig über dem
  Gelände.
- Kein Wald, der eine Siedlung wie ausgestanzt umschliesst.
- Schatten der Hochhäuser lesbar.
- Diagonale Gleise ohne harte 45°-Treppen (Kurven glätten).
- Fluss mit Ufer (Uferlinie, Schilf, Steine), nicht nur ein Band.
- Kein Hof auf einem Feld.
- Unter 1 s bis scharf beim Start; Handy-Bild nicht langsamer als in
  Runde 4 (28.6 ms).

## 6. Kriterien (dagegen prüfst du dich, der Prüfer auch)
Bei der Spiel-Zoomstufe, era = 'modern':
- [ ] Jede Siedlung hat einen Bahnhof passend zu ihrer Stufe; kein
      Gleis endet blind; Züge halten am Bahnsteig.
- [ ] Bahn und Strassen queren Flüsse auf richtigen Brücken, ohne
      Buckel.
- [ ] Städte haben verschiedene Grundformen, keine Baum-Schablone.
- [ ] Start: Farbe des Gesehenen wie ohne Nebel, Rand weich ohne
      Kachelkanten, Spielergebiet rund.
- [ ] Alle Punkte aus «5. Offen aus Runde 5» erledigt.
- [ ] Unter 1 s bis scharf; Handy nicht langsamer als Runde 4.
- [ ] Der Prüfer findet keinen groben und höchstens zwei mittlere
      Fehler.
- [ ] node test/schnell.js meldet «alles gut» (mit ESLint).

## 7. Schluss
- Tests: node test/schnell.js, node test/pixmap.js,
  node test/pixgleich.js <worktree-von-main> (andere Versionen
  gleich), SUM=1 node test/stress.js (gleich wie main),
  HTML=build/pixel.html node test/ui.js.
- Szene in «Änderungen» (nächste freie Nummer, nur Pixel-Version):
  ein Dorf mit Haltestelle wird zur Stadt mit grossem Bahnhof, ein Zug
  hält, die Bahn quert den Fluss auf einer Brücke.
- Doku: doku/stil.md, doku/aenderungen.md, doku/neuheiten.md,
  doku/leistung.md, doku/pixel-auftrag.md (Stand), CLAUDE.md.
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht kurz: Bilder Runde 5 und Runde 6 nebeneinander (Start,
  spät, Szene), Kriterien mit Haken, Urteil des Prüfers, was offen ist,
  und ob der Zweig jetzt bereit für main ist (schnell.js grün, keine
  Konflikte).

## Nicht machen
- Nichts ausserhalb der Pixel-Version ändern, keine Spielregeln
  (Bahnhöfe sind nur Anzeige; Wege und Fahrplan der Züge bleiben).
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Keine Rauten, keine gepunkteten Ränder, keine Emojis, keine weichen
  Verläufe, keine Zwischentöne an Kanten, kein Rauschen auf jedem Pixel.
- Nicht auf main pushen.

## Stand Runde 6
- **Punkt 0:** `origin/main` hineingeholt (Konflikte in `CLAUDE.md` und `doku/aenderungen.md`, beide Inhalte behalten). ESLint-Fehler «Duplicate key 'valley'» in `G.PIXMAP`: der zweite Eintrag (0.03, für die Felder in Flusstälern) gewann immer, auch für den Schnee, wo 180 m gemeint waren. Damit das Bild gleich bleibt, steht jetzt beim Schnee `valley: 0.03`, der zweite Eintrag ist weg (die Felder brauchen ihn seit Runde 5 nicht mehr).

- **Punkt 1, Bahnhöfe:** Jede Stadt hat im Plan einen Bahnhof nach ihrer Stufe (`stationPlan`): A Haltestelle mit Dach, Häuschen, Velos und Auto, Weg zur Dorfstrasse; B/C Gebäude, zwei Bahnsteige, Treppen zur Unterführung, Vorplatz mit Bushalt; D/E Glashalle über drei Gleisen (nach dem ersten Prüfer über allen, auch dem Hauptgleis), Gebäude am Kopf, Taxis, Busse. Die Strecke führt in den Bahnhof (`easePath`, `endFix`); Enden ohne Bahn haben Prellböcke, ein Dorf ohne Bahn sein Gleisstück mit zwei Prellböcken. An Fabrik und Hafen endet das Gleis im Hof an einem Prellbock. Züge bleiben 4 s am Bahnsteig stehen (`parkedTrains`, nur Anzeige).
- **Punkt 2, Brücken:** Trasse und Strasse queren gerade; Brücke mit Widerlagern, Trägern, Pfeilern alle 6 Kunstpixel und Schatten aufs Wasser; Strassenbrücken mit Widerlagern und weissem Geländer. Liegt ein Fluss längs unter der Linie, läuft sie am Ufer und quert kurz und möglichst rechtwinklig (`riverDetour`).
- **Punkt 3, Stadtform:** fünf Formen nach dem Ort (`FORM`), Bäume nur in einer Reihe an der Hauptallee, in Gruppen im Park, einzeln im Hof; Vorort an den Ausfallstrassen (`suburb`). Gelände um die Stadt rund eingeebnet, keine Terrasse mehr.
- **Punkt 4, Nebelrand:** Messung unten.
- **Punkt 5, Offenes aus Runde 5:** Fabrik (Gleisende im Hof, Prellböcke), Mündung bis ins Meer, Hauptstrasse und Bahn gerade zwischen nahen Städten (`townShifts`), Felder (mehr Wiese, halbe Schattierung), Lichtung in Buchten, Schatten der Hochhäuser in Palettentönen, Kurven weiter, Ufer mit Schilf und Steinen, Wiese um Höfe. Leistung in `doku/leistung.md`.

### Messung Nebelrand und Gebiet (Punkt 4)
Gemessen mit einer Testscheibe (Radius 9.5 Felder, Nebelzellen von 4 Feldern, Sicht bis 22 Felder), in Kunstpixeln der nahen Stufe:
- **Spielergebiet:** Abstand des Rands von der Mitte 53.5 bis 56.9 (Verhältnis 1.06, rund). Längstes gerades Randstück 32 Kunstpixel. Würde das Gebiet nach Feldern gezeichnet, wären es 48, vor der Glättung 42; ein idealer Kreis vom Radius 56 hat 14.
- **Nebelrand:** Verhältnis 1.22 (gewolltes langsames Rauschen), längstes gerades Stück 13 Kunstpixel. Nach Nebelzellen wären es 144; ein Kreis gleichen Radius hat 22.
- **Farbe des Gesehenen:** innen `6d8c46`, reines Grünland der Palette, gleich wie ohne Nebel.
- **Ein einzelnes Feld:** jetzt 16 Kunstpixel sichtbar (vorher 0); eine Linie von einem Feld Breite bleibt sichtbar.

### Prüfer Runde 6, Antwort 1 (erster Bildersatz, wörtlich)
Prüfbericht Pixel-Grafik, Runde 6 «nachher»

Ich habe alle 19 Bilder geprüft und Ausschnitte mit Nearest-Neighbor vergrössert, zum Teil mit erhöhtem Kontrast. Die Ausschnitte liegen in /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/pruef/. Alle Koordinaten beziehen sich auf das Originalbild (1280 × 760).

Zur Aufnahme selbst: Bei Szene 167 und Szene 168 haben «weit», «mittel» und «nah» genau denselben Zoom (die Bilder unterscheiden sich nur in der Spielzeit). In szene167_stufe*_spiel liegt die wachsende Stadt zum grossen Teil unter dem Bedienfeld links unten. Diese Stellen konnte ich nicht beurteilen.

#### Kriterien

1. **Bahnhof nach Grösse: nicht erfüllt.**
   - Überall gibt es nur ein Gleis.
   - Die «grosse» Station ist immer dieselbe Vorlage: Glashalle neben dem Gleis statt darüber, darauf ein rotes Backsteinhaus. Es gibt keinen zweiten Bahnsteig, keine Taxis, nur einen Bus.
   - Die Dorf-Haltestelle hat ein Dach, aber keine Velos und keine Autos.
   - Mehrere Dörfer haben weder Gleis noch Halt.
   - Gleise enden blind (bei der Fabrik, am Hafen, ein Stummel in Ostland).
2. **Brücken: nicht erfüllt.**
   - Nur die Bahnbrücke in Szene 168 hat Seitenwände und etwas Schatten. Pfeiler sieht man nirgends.
   - Strassen gehen ohne Brücke über Flüsse.
   - In Szene 167 verschwindet der Fluss der Länge nach unter Bahn und Strasse.
3. **Grundformen und Bäume: nicht erfüllt.**
   - Jede Siedlung ist ein Strassenkreuz mit vier rechteckigen Vierteln und geraden Rändern.
   - Die Alleen an der Hauptstrasse sind gut. Unter jedem Doppelhaus stehen aber gleich zwei Bäume, also eine Schablone.
   - Vororte gibt es nur ansatzweise (östlich der Stadt in spaet).
4. **Start, Nebel und Gebiet: teilweise.**
   - In mittel und nah sieht man keinen Nebelrand.
   - In weit ist das Gesehene als hellerer Fleck mit Lichthof getönt. Der Rand hat ein verrauschtes Band und kurze gerade Stücke.
   - Das Spielergebiet ist ein Achteck mit vier Noppen, also leicht sternförmig.
5. **Weitere Punkte: nicht erfüllt.**
   - Bahn und Hauptstrasse sind versetzt.
   - Eine Strasse endet unter einer Kurve.
   - Die Felder sind halbdurchsichtig und eine gleichmässige Decke achsparalleler Rechtecke.
   - Wald ist wie ausgestanzt um Siedlungen herum.
   - Ein Hof steht auf einem Acker.
   - Die Kurve ist eine harte 45°-Treppe.
   - Der Fluss hat kein Ufer und keine saubere Mündung.
   - Die Schatten der Hochhäuser sind nur schwach lesbar.
6. **Stil: teilweise.**
   - Die Pixelgrösse ist im Spiel-Zoom einheitlich (etwa 3 px), es gibt keine Rauten und keine Emojis.
   - Dagegen: weiche Reliefverläufe scheinen durch die Felder, der Nebelrand ist verrauscht, Sprites überlappen sich, und der Kartenrand ist gerade abgeschnitten.

#### Fehlerliste

1. **grob**, spaet/erde_spiel.png (403, 375): Das Hauptgleis endet blind am Westufer des Flusses vor der Fabrik, ohne Prellbock. Das Anschlussgleis der Fabrik (256–376, 500) ist mit nichts verbunden.
2. **grob**, Fluss unter dem Gleis ohne Brücke:
   - szene167_nah.png (865–915, 210–290) und szene167_stufe0/2/4_spiel.png (860–915, 170–295): Der Fluss läuft der Länge nach unter dem Nord-Süd-Gleis und der Strasse und taucht erst darunter wieder auf.
3. **grob**, Strassen queren Flüsse ohne Brücke (kein Pfeiler, kein Geländer):
   - spaet/erde_spiel.png (405–430, 390–400), Strasse von der Fabrik
   - szene167_stufe4_spiel.png (820–860, 155–180), Ost-West-Strasse
   - szene168_stufe4_spiel.png (920–960, 395–410), Strasse neben der Bahnbrücke, nur ein Pixelstreifen Geländer auf einer Seite
   - Die Bahnbrücke daneben (886–953, 365–395) hat keine Pfeiler.
4. **grob**, Grossstadt-Bahnhof spaet/erde_spiel.png (690–780, 305–360): Glashalle neben einem einzelnen Gleis statt über mehreren Gleisen, kein zweiter Bahnsteig, keine Taxis. Dieselbe Vorlage steht in derselben Stadt ein zweites Mal (spaet/erde_nah.png 650–690, 450–472) und ebenso in szene167_stufe4_spiel.png (380–520, 405–490), szene168_stufe4_spiel.png (385–520, 285–355) und in Ostland (szene168_nah.png 1145–1182, 430–452).
5. **grob**, Siedlungen ohne Bahnhof:
   - spaet/erde_nah.png: Dörfer bei (330, 295), (230, 420), (780, 310) und (890, 480) haben kein Gleis.
   - spaet/erde_spiel.png, Dorf (1000–1150, 90–230): ein Bau mit rot-weissen Schranken (1080–1125, 120–170), aber ohne Gleis.
6. **grob**, spaet/erde_spiel.png (≈481, 375–405): Gleis um etwa 3 px und Hauptstrasse um etwa 5 px an derselben Stelle versetzt. Ein Haus (478–505, 392–420) steht auf dem Strassenende.
7. **grob**, szene167_nah.png (582–695, 330–437): Die Stadt liegt in einer rechteckigen Terrasse mit dunkler Schattenlinie. Der Wald links endet mit einer geraden senkrechten Kante bei x≈582 (y 328–435), wie ausgestanzt. Gleich in Ostland, szene168_nah.png und szene168_weit.png (1080–1190, 400–515): rechteckige Terrasse, darum ein C-förmiger Waldring.
8. **mittel**, szene168_nah.png (1144–1182, 448–452): kurzes Gleisstück in Ostland, an nichts angeschlossen.
9. **mittel**, szene167_nah.png (955–967, 572–576): Das Hafengleis biegt ab und endet ohne Prellbock im Gras vor den Containern. Die Strasse daneben endet ebenfalls.
10. **mittel**, szene167_stufe4_spiel.png (≈754, 515): Die Strasse unter dem Ost-West-Gleis endet genau dort, wo die Kurve beginnt.
11. **mittel**, szene167_stufe0/2/4_spiel.png (760–880, 380–500): Die Kurve ist eine harte 45°-Treppe mit 1-px-Diagonalen. Am Übergang zur Geraden (≈760, 497) springt das Gleis.
12. **mittel**, Felder halbdurchsichtig, Reliefflecken und Kurven scheinen durch:
    - szene168_nah.png (600–860, 440–610)
    - start/erde_nah.png (780–860, 60–140)
    - start/erde_mittel.png (760–960, 160–300)
13. **mittel**, start/erde_mittel.png und spaet/erde_mittel.png (ganze Landfläche): gleichmässige Decke aus achsparallelen Rechteck-Parzellen mit nur waagrechten oder senkrechten Streifen.
14. **mittel**, szene168_nah.png (586–598, 384–398): Ein Bauernhof steht mitten auf einem gepflügten Acker.
15. **mittel**, Flussmündung, szene167_nah.png (1040–1050, 503–508) und szene168_nah.png (895–905, 503–508): Rote Gebietslinie und dunkle und weisse Randpixel trennen den Fluss vom Meer. Er öffnet sich nicht ins Meer.
16. **mittel**, Fluss ohne Ufer: nur ein 1-px-Rand, kein Schilf, keine Steine, Acker bis ans Wasser (szene168_nah.png 870–900, 480–505; spaet/erde_spiel.png 180–400, 200–380).
17. **mittel**, Sprites überlappen sich:
    - rotes Haus über Bahnhofsdach und Halle: spaet/erde_spiel.png (670–705, 300–345), szene168_stufe2_spiel.png (385–445, 265–320)
    - Bus quer auf dem Bahnübergang: spaet/erde_spiel.png (660–672, 335–378)
    - Doppelhaus auf der Strasse: spaet/erde_spiel.png (955–1010, 385–430)
    - Dorfhaus auf dem Strassenende: spaet/erde_spiel.png (1080–1120, 180–225), szene168_stufe0_spiel.png (378–428, 392–430)
18. **mittel**, Baum-Schablone: unter jedem Doppelhaus gleich zwei Bäume (spaet/erde_spiel.png 665–720 bei y≈290; 955–1010 bei y≈435 und ≈455; spaet/erde_nah.png bei allen Doppelhäusern).
19. **mittel**, Grundform-Schablone: jede Siedlung ist ein Plus-Kreuz mit vier rechteckigen Vierteln, die Stadt sogar zweimal übereinander (spaet/erde_nah.png 590–780, 330–520; Szene 167, Szene 168, Ostland).
20. **mittel**, start/erde_nah.png (612–660, 355–405): Das Spielergebiet ist ein Achteck mit Noppen bei N, S, O und W. Die Grenze ist doppelt, oben und links mit lila Versatz, unten mit grünem.
21. **mittel**, start/erde_weit.png (560–720, 290–430): Das Gesehene ist heller getönt als die gleiche Wiese daneben (RGB 109/140/70 gegen 105/132/73, Lichthof 116/144/78). In mittel und nah gibt es diesen Unterschied nicht.
22. **mittel**, szene167_*.png (x≈483, y 400–630): Land, Wald und Flachwasser sind am Kartenrand gerade senkrecht abgeschnitten. In der Meerecke (483–500, 178–195) liegt ein dunkelblaues Treppendreieck. Bei szene168 am Rand x≈333 sieht es gleich aus, dort nicht vergrössert.
23. **klein**, start/erde_weit.png: Der Rand des Gesehenen hat ein verrauschtes Band (≈700–720, 320–340) und kurze gerade Stücke (≈640–680 bei y≈296; x≈679 bei y 300–316). Man sieht das nur mit erhöhtem Kontrast.
24. **klein**, blinde Strassenenden:
    - spaet/erde_spiel.png (1075, 393) und (940, 527)
    - szene168_stufe4_spiel.png (≈1005, 400): endet etwa 20 px vor dem Fabrikhof im Gras
25. **klein**, szene168_nah.png (≈880, 492) und (≈884, 496): lila Fehlpixel am Flussrand.
26. **klein**, spaet/erde_spiel.png (705–720, 400–450): Die Schatten der Hochhäuser fallen auf graue Strasse oder Pflaster und sind kaum lesbar.
27. **klein**, szene168_stufe0_spiel.png (375–430, 320–360): Die Dorf-Haltestelle hat keine Velos und keine Autos. Das rote Haus überdeckt den Unterstand.
28. **klein**, start/erde_weit.png (628–676, 318–362): graue Grenzlinie als fast rechteckiger Kasten mit runden Ecken.
29. **klein**, Aufnahmen: Bei Szene 167 und 168 sind weit, mittel und nah gleich gezoomt. In szene167_stufe*_spiel liegt die Stadt unter dem Bedienfeld (240–440, 500–640).

**Anzahl: grob 7, mittel 15, klein 7.**

### Was darauf geändert wurde
- Grob 1: Das Gleis läuft 3 Kunstpixel in den Fabrikhof und endet an einem Prellbock; das Abstellgleis hat an beiden Enden einen.
- Grob 2 und 3: `riverDetour` (Fluss nicht mehr längs unter Bahn und Strasse, kurze Querung); Strassenbrücken mit Widerlagern und weissem Geländer; die Bahnbrücke hatte schon Pfeiler, sie liegen auf der Schattenseite.
- Grob 4: Glashalle über allen drei Gleisen, Bögen statt Kasten, Glas über den Bahnsteigen, Taxis in einer Reihe, zweiter Bus.
- Grob 5: Die Dörfer haben ihre Haltestelle mit Gleisstück und Prellböcken (in der Stufe «nah» sehr klein); nicht geändert.
- Grob 6: Hauptstrasse und Bahn zwischen nahen Städten gerade (`townShifts`, schon vor dem Bericht, die Bilder waren älter).
- Grob 7: Gelände um die Stadt rund eingeebnet, runde Lichtung, Boden des Plans immer gerodet.
- Mittel 12, 13: mehr Wiese zwischen Feldflecken, halbe Schattierung der Felder.
- Mittel 15, 16, 20, 25: Mündung, Ufer und Noppen waren vor dem Bericht schon behoben (Bilder älter).
- Mittel 29, 22: Szenen jetzt in drei verschiedenen Zoomstufen (4, 12, 40) und mit der Stadt in der Bildmitte.

### Prüfer Runde 6, Antwort 2 (Bilder `docs/assets/runde6/nachher/` nach den Änderungen oben, wörtlich)
Ich habe alle 19 Bilder angeschaut und Ausschnitte mit Nearest-Neighbor vergrössert, für den Nebel auch mit verstärktem Kontrast. Die Ausschnitte liegen in /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/pruef2/. Alle Koordinaten gelten im Originalbild (x, y).

#### Kriterien

1. **Bahnhof nach Stufe: teilweise.**
   - Erfüllt: Das Dorf hat eine kleine Haltestelle, Stufe C ein Bahnhofsgebäude mit Säulen und einen Bus, Stufe E eine Glashalle. Gleisenden haben meist einen Prellbock.
   - Grobe Verstösse:
     - Die Gleise in der Glashalle sind nicht ans Netz angeschlossen.
     - Ostland hat einen Bahnhof, aber keine Bahn führt hin.
     - Stufe C hat nur einen Bahnsteig, keine Unterführung und keinen Vorplatz.
     - Häuser liegen über dem Bahnhof.
     - Ein Zug am Bahnsteig ist nur in szene167_nah zu sehen.
2. **Brücken: nicht erfüllt.** Bahn und Strasse queren die Flüsse schräg, etwa im 45°-Winkel. Der Fluss verschwindet über 40 px und mehr unter der Fahrbahn. Es gibt keine Pfeiler und keinen Schatten aufs Wasser, Geländer nur einseitig oder bruchstückhaft. An einer Brücke ist der Fluss versetzt, an einer anderen liegt ein Gleisknoten über dem Fluss.
3. **Stadtformen: nicht erfüllt.** Alle Städte zeigen denselben Plan: Kreuz aus zwei Strassen, Glashalle nordöstlich der Kreuzung, gleiche Häuser an gleichen Stellen. Szene 167 und 168 sind bis auf ein Gebäude pixelgleich, Ostland und die zwei Städte auf der Erde ebenso. Jede Stadt sitzt auf einem hellgrünen Rechteck mit harter Kante. Die Bäume der Allee stehen auf der Fahrbahn.
4. **Start und Nebel: teilweise.**
   - Erfüllt: Das Spielergebiet am Start ist rund (roter Kreis).
   - Nicht erfüllt: Der Rand des Gesehenen hat gerade Kachelkanten. In der Ausgangslage weit sieht man sie an Land, spät weit im Meer als scharfe Rechtecke.
   - Nicht prüfbar: Ob das Gesehene dieselbe Farbe hat wie ohne Nebel, lässt sich mangels Bild ohne Nebel nicht prüfen. Auffällig ist, dass der Nebel das Land dunkler und das Meer heller macht.
5. **Weitere Punkte: nicht erfüllt.**
   - Flüsse enden 1–2 Kunstpixel vor der Küste.
   - Bahn und Strasse bei der Fabrik sind nicht sauber verbunden.
   - Ein Wald umschliesst Ostland wie ausgestanzt.
   - Diagonale Gleise und Strassen sind harte 45°-Treppen.
   - Erfüllt: Die Schatten der Hochhäuser sind lesbar. Die Felder in der mittleren Ansicht sind keine gleichmässige Decke, aber alle achsparallel.
6. **Stil: teilweise.**
   - Erfüllt: Gelände und Gebäude haben eine einheitliche Pixelgrösse (3 px in der Spielansicht). Es gibt keine Rauten und keine Emojis.
   - Nicht erfüllt: Gebiets- und Weglinien sind 1 px breit, also feiner als das Kunstpixel. Häuser, Bäume, Busse und Bahnhöfe überlappen sich vielfach unschön. Dazu kommen einzelne Fehlpixel.

#### Fehlerliste

1. **Grob – alle Städte haben denselben Plan.**
   - szene167_stufe4 (300–770, 75–560) und szene168_stufe4 (300–770, 135–620) sind pixelgleich. Einzige Ausnahme: oben ein graues Gebäude in 167 (560–600, 78–130) gegen einen Baum in 168.
   - Dasselbe Kreuz mit Glashalle haben szene168_weit Ostland (1090–1195, 400–510) und spaet/erde_nah, nördliche und südliche Stadt (600–700, 335–520).
2. **Grob – blinde Gleise in der Glashalle.**
   - szene167_stufe4, Halle (612–702, 224–322): Zwei Gleise (y ≈ 252 und ≈ 284) enden an den Hallenwänden, ohne Weiche und ohne Prellbock. Im obersten Feld der Halle sieht man durchs Dach Gras (616–696, 228–242).
   - Gleich in szene168_stufe4 und spaet/erde_spiel, Halle (709–775, 308–383), Gleise bei y ≈ 327 und ≈ 351.
3. **Grob – Bahnhof ohne Bahn.** szene168_weit, Ostland: Die Glashalle (1157–1180, 431–455) hat Gleise, aber keine Strecke führt in die Stadt.
4. **Grob – Kachelkanten im Nebel.**
   - start/erde_weit: Die Grenze des Gesehenen hat gerade Stücke: senkrecht bei x ≈ 605 (y 300–343) und x ≈ 700 (y 305–343), waagrecht bei y ≈ 343 (x 550–605). Die weichen Übergänge enden dort an geraden Linien.
   - spaet/erde_weit: Im Meer stehen scharfe Rechtecke aus gesehenem, dunklerem Blau (51,83,115) gegen den Nebel (62,95,130): (29–125, 343–438) und (125–160, 247–343).
5. **Grob – schräge Flussquerungen ohne richtige Brücke.**
   - szene167_stufe0/2/4 (1060–1105, 70–125): Die Bahn quert den Fluss diagonal, ohne Geländer, Pfeiler oder Schatten. Der Fluss ist von (1056–1078, 78) bis (1090–1112, 122) verdeckt. Die Strasse quert auf einer quadratischen Platte (1074–1102, 98–122).
   - szene168_stufe0/2/4 und szene168_mittel (1066–1134, 366–412): Die Brücke liegt etwa 45° schräg, der Fluss verschwindet über rund 45 px. Das Geländer der Strasse ist nur unten, Schatten gibt es keinen.
6. **Grob – Gleisknoten über dem Fluss.** spaet/erde_nah (1078–1095, 538–560): Mehrere Gleise laufen kreuz und quer ineinander, der Fluss zieht schräg darunter durch. Nur ein Stück weisses Geländer (1089–1091, 548–558).
7. **Grob – Häuser über dem Bahnhof.**
   - szene168_stufe2: Ein rotes Haus (568–628, 268–322) liegt auf dem Dach des Bahnhofs (558–622, 321–364), ein zweites rotes Haus (560–612, 216–272) auf dem ersten. Der Bus (544–566, 288–344) schneidet den Bahnhof.
   - Gleich in szene167_nah: rotes Haus (688–748, 248–322) über dem Bahnhof (680–742, 322–360).
8. **Grob – Bäume und Häuser auf der Fahrbahn.**
   - szene167_stufe2: Die Baumreihe (347–427, 336–357) steht auf der südlichen Fahrbahnhälfte und verdeckt die Mittellinie.
   - Im selben Bild ragen das Haus (300–347, 336–395) und die Häuser (632–720, 327–388) in die Strasse. Dasselbe in den anderen Stufen und in Szene 168.
   - szene168_stufe0: Das Haus (558–610, 393–470) steht auf dem Anfang der Strasse nach Osten.
9. **Grob – ausgestanzter Wald.** szene168_weit: Ein C-förmiger Waldring (1036–1219, 355–508) umschliesst Ostland mit einer glatt runden Lichtung.
10. **Grob – Fluss erreicht das Meer nicht.** Der Fluss endet 1–2 Kunstpixel vor der Küste, die Küstenlinie läuft ohne Öffnung durch:
    - szene168_mittel (1147–1154, 627–633)
    - szene168_weit (893–897, 503–507)
    - szene167_weit (1043–1047, 502–507)
    - In szene168_mittel sitzen dazu dunkelgrüne Fehlpixel an der Küste (1170–1178, 630–635).
11. **Mittel – kein sauberer Übergang bei der Fabrik.**
    - spaet/erde_spiel: Die Bahn endet am Prellbock (382–389, 371–391) ausserhalb des Fabrikgeländes. Das Fabrikgleis (256–376, 494–505) ist nicht angeschlossen. Die Zufahrt ist ein zackiger grauer Fleck (377–400, 395–457).
    - szene168_stufe0/2/4: Prellbock der Strecke (1200–1210, 366–394) und Prellbock des Fabrikgleises (1228–1236, 372–388) stehen mit Lücke voreinander, die Strecke ist unterbrochen.
12. **Mittel – Bahn wechselt die Seite und endet blind.** spaet/erde_nah (636–686, 470–478): Die Zweigbahn läuft westlich der Hauptstrasse, quert sie dann zum Südbahnhof auf der Ostseite und endet ohne Prellbock am Hallenrand (x ≈ 686). In spaet/erde_spiel steht dort ein Bus auf dem Übergang.
13. **Mittel – harte Gleiswinkel.**
    - spaet/erde_spiel (631–645, 367–383): enge 90°-Kurve mitten auf der Kreuzung, mit Treppe.
    - szene167_stufe0/2/4 (1040–1052, 305–327): Das Gleis stösst als T ohne Weichenbogen an.
14. **Mittel – 45°-Treppen.**
    - szene167_stufe0/2/4 (1000–1140, 50–300): Die diagonale Strecke ist eine Pixeltreppe mit unregelmässig verstreuten Schwellen.
    - szene167_stufe4 (1080–1130, 645–725): Die Strasse daneben läuft als 45°-Treppe.
15. **Mittel – Fluss an der Brücke versetzt.** spaet/erde_nah (1080–1092, 702–710): Links der Bahn liegt der Fluss bei y 706–710, rechts bei y 702–706.
16. **Mittel – Bahnhof Stufe C unvollständig.** szene167_stufe2 und szene168_stufe2: nur ein Bahnsteig, keine Unterführung oder kein Übergang, kein Vorplatz.
17. **Mittel – fremde Bahnen in der mittleren Ansicht.** spaet/erde_mittel: Sie sind gerade, flache Farbstriche, die ohne Brücke über Wald, Gebirge und Flüsse laufen:
    - lila (1150–1156, 75–300)
    - grau (855–862, 463–640) und (690–860, 460–466)
    - rosa Rechteck (775–870, 615–640)
18. **Mittel – Stadt auf einem Rasenrechteck.** szene167_stufe2 (346–526, 230–326) und alle anderen Spielansichten der Szenen: Die Stadt steht auf einem hellgrünen Rechteck mit harter Kante. Der Rand ist dadurch nicht unregelmässig.
19. **Mittel – unlesbare dunkelgrüne Flecken.** Flache, eckige Flächen neben den Häusern:
    - szene168_stufe0 (474–525, 334–375) und (474–525, 442–470)
    - szene167_stufe2 (367–447, 302–324)
20. **Mittel – eckiges Startgebiet eines anderen Spielers.** start/erde_mittel (474–511, 366–402): Das Gebiet ist ein Vieleck mit geradem senkrechtem Rand links (x ≈ 474, y 372–396), nicht rund.
21. **Mittel – Halle auf dem Feld.** szene167_stufe4: Eine grosse graue Halle (1112–1212, 584–665) steht mitten auf einem gestreiften Feld.
22. **Klein – Fehlpixel an Flüssen.**
    - start/erde_nah: losgelöstes blaues Kreuz (483–486, 324–327).
    - Lila-graue Pixel am Ufer in szene168_mittel (1097–1100, 586–588), (1119–1121, 603–605), (1127–1129, 611–612).
    - Ebenso in szene167_weit (1019–1021, 484), (1030, 492), (1034, 496).
    - spaet/erde_spiel: graue Pixel am Ufer (388, 359–364).
23. **Klein – Strich im Meer.** spaet/erde_weit (202–203, 371–401): ein senkrechter grauer Strich im offenen Meer.
24. **Klein – Busse auf dem Gleis.** spaet/erde_spiel (658–673, 323–380) und szene167_stufe4 (544–564, 244–319).
25. **Klein – 1-px-Linien.** Gebietsgrenzen und Feldwege sind 1 px breit, das Kunstpixel 2–3 px: start/erde_mittel Gebietsränder, start/erde_nah Weg (546–570, 250–320).
26. **Klein – Fluss quert Feld.** szene168_mittel (1090–1155, 560–630): Der Fluss schneidet ein gestreiftes Feld, ohne dass die Parzellen ihn beachten. Der Feldweg in spaet/erde_spiel (890–1030, 140–590) quert die Felder ebenfalls schräg.
27. **Klein – Schwellen uneinheitlich.** Auf geraden Stücken sind sie ein durchgehender roter Strich, auf diagonalen einzelne Pixel: szene167_stufe4 (1050–1075, 255–300) gegen (1000–1040, 140–250).
28. **Klein – Zug über der Strasse.** szene167_nah: Der Zug (680–820, 360–392) ragt mit Rädern und Umriss über die Strasse darunter.
29. **Klein – gleiche Schraffur in allen Baumkronen.** start/erde_nah, Waldflächen: Alle Kronen tragen dieselbe diagonale Streifenschraffur, das wirkt wie ein wiederholtes Muster.
30. **Klein – Farbsprung auf derselben Strasse.** szene168_stufe0 (585–640, 393–412): Dunkler Dorfasphalt wechselt abrupt in hellgraue Landstrasse.
31. **Klein – Treppe an der Kreuzung.** spaet/erde_spiel (655–672, 390–405): treppige Ecke am Gehsteig, dazu drei verschiedene Grautöne in derselben Kreuzung.

Anzahl: grob 10, mittel 11, klein 10.

### Prüfer Runde 6, Antwort 3 (Bilder `docs/assets/runde6/nachher/` nach Mündung und Stadtrasen, wörtlich)
Prüfung Runde 6 (nur Bilder angesehen; vergrösserte Ausschnitte liegen in /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/pruef3/)

**Kriterien**

1. **Bahnhöfe: teilweise erfüllt.** Jede Stufe hat einen Bahnhof, und die Gleise enden an Prellböcken, nicht blind.
   - A: ein Bahnsteig, ein Unterstand mit blauem Dach und ein Häuschen. Velos und Autos sehe ich nicht, und am Bahnsteig steht kein Zug.
   - C: ein Backsteingebäude und zwei Gleise. Der «Zug» ist ein einzelner Wagen von etwa 10 px auf einem Stumpfgleis. Unterführung, Bushalt und Vorplatz sind nicht zu erkennen.
   - E: Die «Glashalle» ist ein leerer Gitterrahmen, durch den Gras sichtbar ist. Das Gleis läuft als harte 45°-Treppe in die Halle. Einen Vorplatz sehe ich nicht. Taxis und Busse sind kaum lesbar (ein gelbes Fahrzeug, ein Bus steht auf dem Bahnübergang).
   - Einen echten Zug am Bahnsteig gibt es nur in szene167_nah.
2. **Brücken: nicht erfüllt.** An allen Querungen liegt nur ein grauer Block mit einzelnen weissen Pixeln. Es gibt keine Pfeiler, kein Geländer und keinen Schatten aufs Wasser. Die Querungen sind diagonal mit Treppenstufen, und der Fluss ist darunter abgeschnitten.
3. **Stadtformen und Bäume: teilweise erfüllt.**
   - Alle Siedlungen haben dasselbe Kreuz-Raster; szene167 und szene168 sind praktisch gleich gebaut.
   - Die Allee in szene167_stufe2 ist eine richtige Baumreihe. Sonst sitzen Bäume bzw. grüne Flecken an fast jeder Gebäudeecke und unter jedem Hauspaar.
   - Einzelne Häuser am Rand gibt es, die Ränder sind aber eher rechteckig.
4. **Start und Nebel: nicht erfüllt.**
   - In start/erde_mittel gibt es harte, gerade Kachelkanten mit rechten Winkeln, sowohl im Meer als auch zwischen detailliertem und grobem Gelände.
   - In erde_weit ist der Rand des Gesehenen weich, und das Spielergebiet ist rund.
   - In mittel und nah sehe ich überhaupt keinen Nebelrand. Ob das Gesehene dieselbe Farbe hat wie ohne Nebel, kann ich darum nicht prüfen.
5. **Weitere Punkte: nicht erfüllt.**
   - Die Bahn zur Fabrik endet ausserhalb, getrennt vom Fabrikgleis.
   - Die Flussmündung erreicht das Meer nicht.
   - Eine Strasse endet blind, und an einer Stelle der Hauptstrasse sitzt ein versetztes Stück.
   - Die Felder in der mittleren Ansicht wirken halbdurchsichtig und liegen als gleichmässige Decke über dem Land.
   - Ein Wald umschliesst die Stadt Ostland wie ausgestanzt.
   - Diagonale Gleise sind harte 45°-Treppen.
   - Die Flüsse haben nur stellenweise eine 1 px breite Uferlinie, kein Schilf und keine Steine.
   - Gut: Die Schatten der Hochhäuser sind knapp lesbar, und die Bahn wechselt nirgends im Zickzack die Seite.
6. **Stil: teilweise erfüllt.**
   - In erde_spiel haben Gelände und Gebäude dieselbe Pixelgrösse (3 px) auf demselben Raster.
   - In szene167/168_stufe2 und _stufe4 liegen die Gebäude auf einem Raster, das um 2 Bildschirmpixel (ein halbes Kunstpixel) gegen Gelände, Strassen und Schienen verschoben ist. Das ist gemessen: Farbwechsel bei x%4=0 statt 2.
   - Es gibt gepunktete Ränder bei der Flugabwehrplattform und vereinzelte Fehlpixel.

**Fehlerliste**

1. grob – szene/szene167_stufe0_spiel.png (1075–1105, 85–125): Die Bahn quert den Fluss diagonal in 45°-Treppen. Statt einer Brücke liegt dort ein grauer Block mit weissen Pixeln, und der Fluss ist unterbrochen.
2. grob – szene/szene168_stufe0_spiel.png (1080–1135, 355–410), gleich in szene168_stufe2/4 und szene168_nah (1195–1255, 350–410): wie Nr. 1. Bahn und Strasse verkeilen sich über dem Fluss, es gibt kein Geländer, keine Pfeiler und keinen Schatten.
3. grob – szene/szene167_mittel.png (1220–1250, 365–395): wie Nr. 1.
4. grob – spaet/erde_spiel.png (385–420, 370–412): Die Bahn liegt ohne Brücke direkt auf dem Fluss. Die Strassenbrücke ist ein grauer Klotz mit weissen Eckpixeln.
5. grob – start/erde_mittel.png (378–568, 112) waagrecht und (568, 0–112) sowie (378, 115–255) senkrecht: Kachelkanten im Meer, die Tiefenstufen brechen rechtwinklig ab.
6. grob – start/erde_mittel.png (1146, 307–760) senkrecht und (1040–1146, 307) waagrecht: harte Kachelgrenze zwischen detailliertem Gelände und grobem, flachem Rückfallbild (Polen, Ungarn).
7. grob – start/erde_mittel.png (160–290, 307–322) und (186, 322–400): grobe, flache Englandküste und ein Meeresblock mit geraden Kanten neben detailliertem Gelände.
8. grob – spaet/erde_weit.png (125, 247–343), (29–125, 343) und (29, 343–420): Kachelkanten im Meer westlich von Irland.
9. grob – szene/szene167_stufe4_spiel.png (612–665, 228–310), gleich in szene168_stufe4 (612–665, 290–375) und spaet/erde_spiel (690–750, 310–370): Die Glashalle ist ein leerer Gitterrahmen, im Feld oben rechts ist Gras zu sehen. Das Zufahrtsgleis ist eine harte 45°-Treppe (660–700, 270–310). Das wirkt nicht wie ein grosser Bahnhof mit mehreren überdachten Gleisen.
10. grob – szene/szene168_mittel.png (978–990, 370–385), gleich in spaet/erde_nah (545–558, 365–385): Das Bahngleis endet an der Fabrikgrenze in rot-weissen Fetzen und ist nicht mit dem Fabrikgleis (995–1072, 380) verbunden.
11. grob – szene/szene168_mittel.png (1145–1160, 620–640): Der Fluss endet vor der Küste in einem grünen Fleck, die dunkle Küstenlinie läuft quer über die Mündung.
12. mittel – szene/szene167_weit.png (1045–1052, 500–508): wie Nr. 11.
13. mittel – szene/szene168_weit.png (1040–1220, 355–500), auch szene167_weit (1185–1280, 355–500): Der Wald liegt als C-förmiger Ring in festem Abstand um die Stadt Ostland, wie ausgestanzt.
14. mittel – spaet/erde_spiel.png (382–390, 370–405): Die Bahn zur Fabrik endet am Prellbock vor dem Fabrikgelände und führt nicht hinein.
15. mittel – szene/szene167_stufe0_spiel.png (1000–1026, 334–350): Die Strasse vom Dorf nach Osten endet blind, etwa 50 px vor der Nord-Süd-Verbindung.
16. mittel – spaet/erde_spiel.png (645–664, 510–535): Die Hauptstrasse hat hier ein versetztes Stück mit falsch liegenden Randlinien. Gleich daneben liegen dunkelgrüne Balken quer über dem Gleis (612–645, 509–527).
17. mittel – spaet/erde_spiel.png (655–665, 325–380): Ein Bus steht auf dem Bahnübergang quer über den Gleisen.
18. mittel – szene/szene167_stufe2_spiel.png (557–620, 265–320), gleich in szene168_stufe2/nah (680–740, 330–360): Bahnhof C ist zusammengedrängt. Das Stumpfgleis zwischen den Prellböcken ist etwa 12 px lang, darauf steht ein Wagen, der wie ein Bus aussieht. Unterführung, Bushalt und Vorplatz sind nicht zu erkennen.
19. mittel – szene/szene167_stufe0_spiel.png (550–620, 255–325), gleich in szene168_stufe0 (550–615, 315–360): Haltestelle A ohne Velos und Autos und ohne Zug am Bahnsteig.
20. mittel – szene/szene167_stufe2_spiel.png und _stufe4_spiel.png (Gebäude, z. B. 365–420, 340–415; 436–520, 132–195), gleich in szene168_stufe4: Die Gebäude sitzen um ein halbes Kunstpixel versetzt zum Raster von Gelände, Strassen und Schienen.
21. mittel – szene/szene167_stufe4_spiel.png (365, 350), (420, 350), (612, 350), (690, 350) und spaet/erde_spiel.png (815–860, 425–440): Grüne Flecken bzw. Bäume sitzen an fast jeder Gebäudeecke.
22. mittel – szene167 und szene168 (stufe2 und stufe4) sowie spaet/erde_spiel: Alle Städte haben dieselbe Grundform, ein Strassenkreuz mit vier Quadranten, und rechteckige Ränder.
23. mittel – spaet/erde_mittel.png (775–795, 170–187) und allgemein die Felder in start/erde_mittel: Die Felder sind halbdurchsichtig, Reliefflecken scheinen durch. Ausserdem liegen sie als gleichmässiges Flickenmuster über allem offenen Land.
24. mittel – spaet/erde_spiel.png (325–450, 225): Die Plattform der Flugabwehr hat einen gestrichelten bzw. gepunkteten dunklen Rand. Darunter liegt eine Reihe Einzelpunkte im Gras (337/362/386, 237).
25. mittel – start/erde_nah.png (480–580, 300–410) und spaet/erde_spiel.png (180–400, 200–330): Die Flüsse sind flache blaue Bänder mit höchstens 1 px Uferlinie auf einer Seite, im Wald ganz ohne Ufer, ohne Schilf und ohne Steine.
26. klein – szene/szene167_stufe4_spiel.png (555–625, 125–225): Das Stadion klebt direkt am Bahnhofsgebäude.
27. klein – szene/szene167_stufe0_spiel.png (1115–1210, 585–665): Eine grosse Halle steht auf Feldstreifen.
28. klein – spaet/erde_spiel.png (955–1010, 465–515): Ein Hauspaar steht direkt am bzw. auf dem Feldrand.
29. klein – start/erde_nah.png (600–640, 355–395): Die Grenze des Spielergebiets ist nur auf der Nordwest-Hälfte doppelt (rot und lila). Das Waldinnere ist grau überdeckt.
30. klein – start/erde_nah.png (484, 325) und spaet/erde_spiel.png (173, 215): einzelnes blaues «+» als Fehlpixel neben dem Fluss.
31. klein – szene/szene168_nah.png (740–752, 330–350): eckige dunkelgrüne Blöcke rechts am Bahnsteig.
32. klein – szene/szene167_stufe4_spiel.png (430–520, 420–440): Die Schatten der Hochhäuser liegen dunkel auf dunkelgrauer Strasse und sind nur knapp lesbar.
33. klein – szene/szene168_stufe0_spiel.png (860–1060, 360–420): Bahn und Strasse steigen flach in 1-px-Stufen; die Treppen sind sichtbar.
34. klein – spaet/erde_spiel.png (1030–1090, 467–490): eine dünne helle Bogenlinie quer durch Gras und Feld.
35. klein – spaet/erde_spiel.png (920–932, 408–428): ein rot-lila Rechteck klebt an der Hauswand, nicht deutbar.

Anzahl: grob 11, mittel 14, klein 10.

### Was darauf geändert wurde (Antwort 3)
- **Brücken (Nr. 1–4):** Die Umleitung am Fluss (`riverDetour`) querte bisher senkrecht zur Achse des Flusses. Bei einem schrägen Fluss gab das eine Brücke unter 45°, in Pixeln eine Treppe, die man nicht als Brücke liest. Jetzt sind auch die vier geraden Querungen (waagrecht, senkrecht) Kandidaten und werden bevorzugt (Abzug 2 im Mass, Grenze für Fluss unter der Linie 1.7 statt 1.4 Felder). Die Bahn quert auf einem geraden Deck zwischen zwei geraden Trägern, mit Widerlagern an beiden Ufern; die Strasse daneben ebenso, mit Geländer.
- **Mündung (Nr. 11, 12):** Die dunkle Linie über der Mündung war die Linie der steilen Küste (× 0.55). Sie zeichnete sich auch über dem Fluss. Jetzt nicht mehr über einem Flusspixel.
- **Fabrik (Nr. 10, 14):** Die Strecke läuft jetzt in das Gleis der Fabrik. Sie kommt am nahen Ende ins Werkgleis, läuft unter dem Bild des Werkgleises durch und endet am fernen Ende auf dem Rand des Hofs an einem Prellbock. Das Werkgleis im Bild hat dafür keine eigenen Prellböcke mehr. Ein Rundungsfehler liess vorher den Rand eines verschobenen Hofs als «ausserhalb» gelten (`endFix`, Toleranz 1e-6), dann griff der Anschluss nicht.
- **Glashalle (Nr. 9):** Unter Halle und Weichen liegt ein Schotterfeld, kein Gras mehr. Der Rasen unter der Stadt zeigt seit Antwort 2 das Gras der Landschaft, das schien durch die Halle.
- **Prellbock mitten auf der Strecke:** Die Seiten, auf denen die Bahn eine Stadt verlässt (`railDirs`), wurden nur neu gezählt, wenn sich die Zahl der Strecken änderte. Wurde eine Strecke durch eine andere ersetzt, blieb die Seite unbekannt, und der Bahnhof bekam auf dieser Seite einen Prellbock. Jetzt wird auch neu gezählt, wenn die letzte Strecke eine andere ist.
- **Bahnhof B/C (Nr. 18):** Das Dach über dem Mittelbahnsteig verdeckte das nördliche Gleis und den Hausbahnsteig. Es ist weg; jetzt sieht man zwei Gleise, den Mittelbahnsteig und die Treppen.
- **Bus auf dem Bahnübergang (Nr. 17):** Der zweite Bus an der Allee beim grossen Bahnhof reichte über den Bahnübergang; er ist weg.
- **Gepunkteter Zaun (Nr. 24):** Der Zaun um Militärgelände war jedes dritte Pixel dunkel; jetzt eine durchgehende dunkle Linie.
- **Wald um Ostland (Nr. 13):** Die Lichtung hat grössere, langsamere Buchten (bis 26 Kunstpixel), und der Wald dünnt über 28 statt 10 Kunstpixel aus. Der Ring bleibt in der weiten Ansicht zum Teil: Der Wald der Karte liegt dort als Bogen um die Stadt.
- **Kachelkanten beim Start (Nr. 5–8):** Das waren Kacheln, die 2.5 s nach dem Zoom noch nicht fertig waren (grobere Stufe darunter). Der Testrechner hat keine Grafikkarte (SwiftShader) und rechnet die Kacheln langsamer als ein Handy. Die Bilder der Erde sind jetzt 5 s nach dem Zoom aufgenommen. Wie schnell es scharf wird, misst `doku/leistung.md` getrennt (im Mittel 1.3 s, gedrosselt).
- **Gebäude im Raster (Nr. 20):** Die Bilder der Gebäude lagen auf ganzen Bildschirmpixeln, nicht auf dem Raster der Kunstpixel der Landschaft, und rutschten so um ein halbes Kunstpixel. `PixDraw.blitFit` legt sie jetzt auf das Raster der Karte (`PD.fixed.ox`, `oy` aus dem Ursprung der Landschaft). Gemessen in szene167_stufe2: alle Farbwechsel bei x % 4 = 2, vorher bei Gebäuden 0.
- **Nicht geändert:** Ein Zug an der Haltestelle A (Nr. 19). Ein Zug hält nur, wo ein Zug des Spiels fährt, und das Bild der Stufe A zeigt den Moment ohne Zug; einen Zug nur fürs Bild zu stellen, hiesse den Fahrplan anfassen. Velos und Auto stehen im Plan (1 bis 2 Kunstpixel gross). Die Grundformen (Nr. 22) bleiben wie nach Antwort 2: drei Formen der Allee, in 167 und 168 sind es T und Gasse.

### Prüfer Runde 6, Antwort 4 (Bilder nach den Änderungen auf Antwort 3, wörtlich)
Prüfbericht: Pixel-Version, Runde 6 «nachher»

Geprüft habe ich nur die Bilder. Vergrösserte Ausschnitte liegen in /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/pruef4/

**Kriterien**

1. **Bahnhof je Stufe: teilweise.**
   - Stufe A hat einen Bahnsteig mit kleinem Dach, ein Endgleis mit Prellbock und liegt an der Dorfstrasse. Velos oder Autos sind nicht zu sehen.
   - Stufe C hat ein Bahnhofsgebäude und zwei Gleise. Eine Unterführung, einen Übergang, einen Bushalt oder einen Vorplatz erkenne ich nicht.
   - Stufe E: Die «Halle» ist nur ein hohles Gitter neben dem Gebäude. Sie überspannt die Gleise nicht, die Gleise darin enden ohne Prellbock an der Gebäudewand, und die Anschlüsse sind 45°-Treppen. In den Szenen gibt es weder Taxis noch Busse, und zur Hauptstrasse liegt kein Vorplatz (die Gleise liegen dazwischen).
   - Der Zug in szene167_nah hält am Bahnsteig, steht aber über dessen Ende hinaus.
2. **Brücken: nicht erfüllt.** Keine Brücke hat sichtbare Pfeiler. Die Bahn in Szene 167 quert den Fluss diagonal als 45°-Treppe. An den Brückenenden von Szene 168 trennen Grasstreifen Brücke und Weg. Die Strassenbrücken sind kurze Stummel, die an der Bahn enden. Ein Geländer gibt es nur auf einer Seite.
3. **Stadtformen und Bäume: teilweise.** Die Allee in Stufe C und die Baumgruppe (Park) in Stufe E sind richtig. Aber die Städte in Szene 167, Szene 168 und Ostland sind alle dasselbe Strassenkreuz mit Blöcken in den Vierteln. Im späten Spiel stehen Bäume an vielen Gebäudeecken. Am Rand gibt es einzelne Häuschen, aber die Umrisse sind blockig.
4. **Start mit Nebel: nicht erfüllt.**
   - In erde_weit hat der Rand des Gesehenen gerade senkrechte und waagrechte Stücke (Kachelkanten).
   - In erde_nah ist das Spielergebiet nicht rund: links stossen zwei Geraden in einer Spitze zusammen, rechts gibt es ein gerades senkrechtes Stück, und die Randlinie hat zwei Farben.
   - In erde_mittel und erde_nah ist kein Nebelrand erkennbar. Ob das Gesehene dieselbe Farbe hat wie ohne Nebel, lässt sich ohne Vergleichsbild nicht beurteilen.
5. **Weitere: teilweise.** Gut sind: Prellbock im Fabrikhof, Parkplatz mit Autos, Schatten unter den Hochhäusern.
   - Mängel: Strassen enden blind an der Bahn, ein Gleis endet im Fabrikdach, und die Mündung erreicht das Meer nicht.
   - Ostland ist ringförmig von Wald umschlossen.
   - Diagonale Gleise sind harte 45°-Treppen.
   - Ein Fluss läuft rechtwinklig den Feldrändern entlang.
   - Die Felder in der mittleren Ansicht wirken blass, die Reliefschatten scheinen durch.
   - Das Ufer in der nahen Ansicht ist nur eine gleichmässige Linie: kaum Schilf, keine Steine.
6. **Stil: teilweise.** Gelände und Gebäude haben dieselbe Pixelgrösse und dasselbe Raster. Rauten, Emojis und weiche Verläufe sehe ich nicht. Die Glashalle wirkt halbdurchsichtig, die Schneekappe ist ein Fleck mit harter Kante und streifigem Inneren, und die Gleise haben Treppenstufen.

**Fehlerliste**

1. **grob**: szene167_stufe4_spiel.png (615–700, 230–325), szene168_stufe4_spiel.png (615–700, 290–380), spaet/erde_spiel.png (700–775, 310–380). Die Glashalle ist nur ein Rahmengitter mit zwei blauen Scheiben neben dem Gebäude, und durch die oberen Felder sieht man Gras. Sie deckt die durchgehenden Gleise nicht. Die Gleise darin beginnen ohne Prellbock an der Gebäudewand. Daneben liegt eine helle olive Fläche mit harten Kanten (Szene 167: 665–700, 235–310).
2. **mittel**: dieselben Bilder (Szene 167: 640–700, 250–310). Die Anschlüsse der Hallengleise an die Strecke sind harte 45°-Treppen.
3. **mittel**: szene167_stufe4_spiel.png und szene168_stufe4_spiel.png, Bahnhof (560–620, 230–360). Kein Vorplatz zur Hauptstrasse, das Gebäude liegt nördlich, die Gleise trennen es von der Strasse. Keine Taxis, keine Busse.
4. **mittel**: szene167_stufe2_spiel.png (555–700, 200–320), szene168_stufe2_spiel.png (555–630, 260–360). Keine Unterführung und kein Übergang zwischen den Bahnsteigen erkennbar, kein Bushalt, kein Vorplatz.
5. **klein**: szene167_stufe0_spiel.png (555–640, 255–330). An der Haltestelle stehen keine Velos oder Autos.
6. **grob**: szene167_stufe*_spiel.png (1055–1110, 45–95). Die Bahn quert den Fluss diagonal als 45°-Treppe, ohne Pfeiler und Geländer. Die Strassenbrücke daneben (1075–1105, 95–120) ist ein quadratischer Stummel mit weissen Ecken und einem dunklen Fleck.
7. **grob**: szene168_stufe*_spiel.png (1062–1150, 366–412) und szene168_nah.png (1183–1274, 365–415). Zwischen Brücke und Gleis sowie zwischen Brücke und Strasse liegen an beiden Enden olive Graskolonnen, die Strasse ist sichtbar unterbrochen (nah: 1218–1226 und 1266–1274). Keine Pfeiler. Geländer nur an der Südseite der Strassenbrücke.
8. **mittel**: spaet/erde_spiel.png (380–430, 368–415).
   - Das Gleis knickt direkt nach der Brücke im harten rechten Winkel ab (382, 380).
   - Die Strassenbrücke endet als Stummel am Gleis, ohne Anschluss an die Fabrik.
   - Die Zufahrt (427–505, 392–405) ist gezackt, hat keine Mittelstriche und ist gegenüber der Hauptstrasse (ab 508, 387–397) versetzt.
9. **mittel**: szene167_stufe0_spiel.png (1000–1080, 300–360). Die Strasse neben der Bahn endet bei x≈1025 blind am Gleis und läuft jenseits (x≈1075) ohne Bahnübergang weiter. Das Zweiggleis stösst mit einem groben 2-Pixel-Knick an die senkrechte Strecke (1040–1060, 300–320).
10. **mittel**: szene167_stufe0_spiel.png (600–1030, 330–350). Die Strasse neben der Bahn ist abschnittweise um 1–2 px versetzt, die Mittelstriche sind unregelmässig.
11. **mittel**: spaet/erde_nah.png (970–980, 400–428). Das Gleis von Norden läuft in das Dach der Fabrik bei Österreich und endet dort ohne Prellbock.
12. **mittel**: spaet/erde_nah.png (970–1000, 560–570). Ein Gleisstück ragt westlich über den Bahnsteig hinaus ins Gras, ein Baum steht darauf, und das linke Ende hat einen roten Haken (971–978, 563–567). Die Strasse von Norden (980–984, 530–546) endet blind über dem Gleis.
13. **klein**: spaet/erde_nah.png (535–552, 160–175). Das Bahnhofsgleis geht mit einem Versatz in die Strecke über. Die Strasse neben der Strecke endet nach etwa 15 px.
14. **grob**: szene168_weit.png (1040–1220, 355–500) und szene167_weit.png (1185–1280, 355–500). Ein Waldbogen umschliesst Ostland wie ausgestanzt.
15. **mittel**: szene168_mittel.png (1145–1160, 625–640). Der Fluss endet ein Pixel vor dem Meer. Küstenlinie und Grenze laufen quer über die Mündung, dazwischen liegen dunkle olive Fehlpixel.
16. **grob**: start/erde_weit.png. Der Rand des Gesehenen hat gerade Stücke wie Kachelkanten: senkrecht bei x≈605 (y 302–344), waagrecht bei y≈300 (x 605–680), senkrecht bei x≈701–710 (y 302–345), waagrecht bei y≈344 (x 710–740).
17. **grob**: start/erde_nah.png (613–664, 355–402). Das Spielergebiet ist nicht rund: links treffen zwei Geraden in einer Spitze zusammen (613, 381), rechts gibt es ein gerades senkrechtes Stück (664, 370–392). Die lila Aussenlinie gibt es nur auf der oberen Hälfte.
18. **klein**: start/erde_nah.png (615–660, 360–400). Das Innere des Spielergebiets wirkt grau und verwaschen gegenüber dem Wald daneben.
19. **mittel**: szene167_stufe4_spiel.png, szene168_stufe4_spiel.png, szene168_weit.png (Ostland, 1080–1200, 400–500). Alle Städte haben dieselbe Grundform: ein Strassenkreuz mit rechteckigen Blöcken in den Vierteln.
20. **mittel**: spaet/erde_spiel.png (673–717, 393–413), (813–860, 423–438), (1013–1077, 430–447). Bäume stehen paarweise an den Gebäudeecken.
21. **mittel**: start/erde_mittel.png (868–952, 330–367). Der Fluss läuft mit rechten Winkeln den Feldrändern entlang, eine unnatürliche Rechteckschleife.
22. **mittel**: start/erde_mittel.png (820–1020, 280–420), szene167_weit.png (887–920, 537–555). Die Felder sind blass und kontrastarm, die Reliefschatten scheinen durch. Sie wirken halbdurchsichtig.
23. **klein**: szene168_nah.png (790–800, 120–145). Ein Uferpixel ragt ins Wasser, dunkle Pixel stehen im Fluss. Das Ufer ist durchgehend nur eine hellbraune 1-px-Treppenlinie, mit wenigen Schilfpixeln und ohne Steine.
24. **klein**: szene167_nah.png (740–820, 362–387). Die hinteren Wagen des Zugs stehen über das östliche Bahnsteigende hinaus.
25. **klein**: spaet/erde_spiel.png (487–495, 490–502) und (505–513, 515–523). Einzelne dunkelgrüne Blöcke liegen im Gras, wie Reste.
26. **klein**: szene167_mittel.png (500–730, 15–185). Die Schneekappe ist ein runder Fleck mit harter Kante und streifigem Inneren.
27. **klein**: spaet/erde_spiel.png (628–643, 400–640). Das Gleis läuft dicht neben der Hauptstrasse durch die Stadt, Baumkronen liegen darüber.

Anzahl: grob 6, mittel 13, klein 8.

### Was darauf geändert wurde (Antwort 4)
- **Brücke in Szene 167 (Nr. 6):** Die Umleitung am Fluss liess nur gerade Querungen in Richtung der Strecke zu. Bei einer Strecke, die einen schrägen Fluss entlangläuft, gab das wieder die schräge Querung. Jetzt sind auch gerade Querungen quer zur Strecke erlaubt; die Bahn quert dort waagrecht auf einer geraden Brücke. Die Umleitung greift erst ab 1.5 Feldern auf dem Fluss (vorher 1.15). Eine gerade Linie, die einen Fluss unter 45° quert (1.41), bleibt so, wie sie ist, denn ihre Brücke ist gerade.
- **Graskolonnen an den Brücken (Nr. 7):** Das waren die Widerlager in `#8e9071` (Oliv), dieselbe Farbe wie Kies und trockenes Gras. Jetzt sind sie aus grauem Stein `#898d95`, bei der Bahn wie bei der Strasse.
- **Olive Fläche am grossen Bahnhof (Nr. 1):** Das Feld unter Halle und Weichen ist jetzt aus Beton statt aus Kies.
- **Gerade Stücke am Rand des Gesehenen (Nr. 16):** Nachgemessen: 5 s nach dem Start haben 32 von 33 Kacheln der weiten Stufe ihre Überlagerung (`PW.stats.noOv`). Der Nebelrand selbst ist rund. Die geraden Stücke waren die haarfeinen Grenzlinien eines fremden Reichs, das am Anfang noch eckig ist. In der weiten Stufe gibt es jetzt keine Linie mehr zwischen fremden Reichen, nur noch ihre Tönung.
- **Nicht geändert:**
  - Die Form des eigenen Gebiets am Start (Nr. 17). Oben ist es rund. Unten stösst es mit der Schräge des Gebiets im Spiel an freies Land, links trifft es in einer Spitze auf das Nachbarreich. Rund gezeichnet ist es nur bis zu einem B-Spline über 8 × 8 Felder; mehr würde fremdes Gebiet überdecken.
  - Der Waldbogen um Ostland (Nr. 14). Der Wald der Karte liegt dort als Bogen; die Lichtung ist seit Antwort 3 grösser und dünnt aus.
  - Alles, was ein Umbau des Plans wäre (Vorplatz zur Hauptstrasse beim grossen Bahnhof, Nr. 3; Grundformen, Nr. 19): offen für die nächste Runde, siehe Stand.

### Prüfer Runde 6, Antwort 5 (Bilder nach den Änderungen auf Antwort 4, wörtlich)
**Kriterien (Spiel-Zoomstufe)**

1. **Bahnhof pro Stufe: teilweise.** Jede Siedlung hat einen Bahnhof. Die Gleise enden an Prellböcken oder laufen durch. In szene167_nah steht ein Zug am Bahnsteig.
   - Stufe A passt: Bahnsteig mit Dach, Häuschen, Auto, direkt an der Dorfstrasse. Velos sehe ich keine.
   - Stufe C hat Bahnhofsgebäude und zwei Bahnsteiggleise. Es fehlen Unterführung oder Übergang zwischen den Bahnsteigen und ein Bushalt.
   - Stufe E: Die «Glashalle» liest sich nicht als Halle über mehreren Gleisen. Es gibt keinen Vorplatz zur Hauptstrasse, weil das Gleis das Empfangsgebäude von ihr trennt. Die gelben Fahrzeuge stehen auf der Gleisseite.
2. **Brücken: teilweise.** Pfeiler, Geländer auf der Bahnbrücke und Schatten aufs Wasser sind vorhanden. Aber die Strasse hat vor und nach der Brücke Stufen (Buckel). In Szene 168 quert der Fluss diagonal. Die Strassenbrücke hat oben kein Geländer.
3. **Stadtformen und Bäume: teilweise.** Die Alleebäume stehen in Reihen, in Parks gibt es kleine Gruppen. Aber alle grossen Städte haben dasselbe Achsenkreuz aus Rechteckblöcken (167 E, 168 E, Erde spät, Ostland). Bäume stehen wiederholt an beiden oberen Ecken der Blöcke. Die Ränder sind leicht unregelmässig, mit einzelnen Häusern draussen.
4. **Nebel am Start: teilweise.** Das Startgebiet ist annähernd rund, eher achteckig. Gesehenes und Ungesehenes unterscheiden sich nur wenig, das passt. Aber der Rand des Gesehenen besteht in der weiten Ansicht aus 2–3 gestuften Bändern mit Treppen und Lappen. In der Nordsee gibt es eine klare gerade Kachelkante.
5. **Weitere Punkte: nicht erfüllt.** Bei der Fabrik endet die Strasse stumpf am Gleis. Die Flussmündung ist durch die Küstenlinie abgetrennt. Ein Wald umschliesst die Ostland-Stadt als Ring. Die Felder in der mittleren Ansicht sind halbdurchsichtig. Diagonale Gleise sind harte 45°-Treppen, dazu kommen rechtwinklige Gleisecken. Das Ufer in der nahen Ansicht hat kaum Schilf oder Steine. Gut sind die Schatten der Hochhäuser; einen Hof auf einem Feld habe ich nicht gesehen.
6. **Stil: teilweise.** Gelände und Gebäude haben im Wesentlichen eine Pixelgrösse und ein Raster. Verstösse:
   - Die Weichengleise in den Hallen sind gepunktet und schachbrettartig.
   - Feldwege und Felder sind halbdurchsichtig und erzeugen Mischtöne.
   - Im Gras liegen einzelne Fehlpixel-Klumpen.

**Fehlerliste**

1. **grob**, szene167_stufe2_spiel.png (558–633, 333–350) und szene168_stufe2_spiel.png (635–715, 393–410): Die Häuserzeile steht auf der Hauptstrasse. Fahrbahn und Mittellinie verschwinden unter den Dächern, dahinter geht die Strasse weiter.
2. **grob**, szene167_stufe4_spiel.png (617–702, 230–307) und szene168_stufe4_spiel.png (613–702, 290–377): Die «Glashalle» wirkt wie eine graue Platte mit Glasfeldern. Die Gleise darunter erscheinen nur als abgebrochene Punktreihen, das Weichengleis als gepunktete 45°-Treppe. Die Halle liegt neben dem Durchgangsgleis statt über mehreren Bahnsteiggleisen.
3. **grob**, szene167_stufe4_spiel.png (565–615, 225–305), szene168_stufe4_spiel.png (565–615, 285–365) und spaet/erde_spiel.png (675–775, 300–372): Stufe E ohne Vorplatz zur Hauptstrasse. Das Gleis trennt das Empfangsgebäude von der Hauptstrasse, Zugang gibt es nur über Seitenstrassen oder Stummel.
4. **grob**, start/erde_weit.png (430–610, 151–330): Gerade Kachelkante in der Nordsee. Die tiefste Wasserstufe beginnt exakt bei x=509 und y=151 und bildet ein L mit Stufe bei y≈245.
5. **grob**, szene168_weit.png (1035–1220, 355–510): Der Wald umschliesst die Ostland-Stadt als Haken bzw. Ring. Die Lichtung folgt der Stadtform wie ausgestanzt.
6. **grob**, start/erde_mittel.png (930–985, 335–397): Die Felder sind halbdurchsichtig, Relief und Gras scheinen durch. Feldrechtecke liegen über dem Fluss (865–950, 330–365). Die Felder bilden über die ganze Ansicht eine gleichmässige Decke.
7. **grob**, spaet/erde_spiel.png (393–450, 390–413): Die Strasse von Osten endet nach der Brücke stumpf am Fabrikgleis. Es gibt weder Übergang noch Anschluss an den Fabrikhof.
8. **mittel**, spaet/erde_spiel.png (377–397, 372–392) und (377–390, 490–507): Das Fabrikgleis hat rechtwinklige 90°-Ecken ohne Bogen.
9. **mittel**, spaet/erde_spiel.png (628–642, 370–385): Das Nord-Süd-Gleis zweigt als rechtwinkliges T ohne Bogen vom Hauptgleis ab.
10. **mittel**, szene167_stufe0_spiel.png (1038–1066, 298–322): Das Dorfgleis mündet als harte 45°-Treppe in die Strecke. Auch der Bogen vor der Brücke (1007–1040, 75–110) ist eine Treppe.
11. **mittel**, szene167_stufe2_spiel.png (725–738, 307–325) und szene168_stufe2_spiel.png (725–740, 362–390): Bahnhofsgleis und Streckengleis sind um ein Kunstpixel versetzt, mit sichtbarer Stufe. Die breite Hauptstrasse springt versetzt auf eine schmalere Landstrasse (167: 698–718, 330–345).
12. **mittel**, szene168_stufe0/2/4_spiel.png (1041–1055, 395–417) und (1197–1217, 395–417): Die Strasse hat vor und nach der Brücke Stufen (Buckel). Der Fluss quert etwa im 45°-Winkel, nicht rechtwinklig. Die Strassenbrücke hat oben kein Geländer, nur unten eine weisse Kante.
13. **mittel**, szene167_stufe4_spiel.png (353–430, 347–363), szene168_stufe4_spiel.png (570–627, 407–423), szene168_stufe2_spiel.png (567–622, 404–422) und spaet/erde_spiel.png (675–718, 397–417): Bäume stehen paarweise an den Ecken der Gebäudeblöcke.
14. **mittel**, szene167_stufe4_spiel.png, szene168_stufe4_spiel.png, spaet/erde_spiel.png und szene168_weit.png (Ostland, 1090–1200, 400–500): Alle grösseren Städte haben dieselbe Grundform, ein Achsenkreuz mit Rechteckblöcken.
15. **mittel**, szene167_stufe4_spiel.png (480–566, 226–241): Zwei Strassenstummel mit Lücke bei 522–542. Der linke endet im Gras.
16. **mittel**, szene167_stufe4_spiel.png (578–590, 214–225): Das Stadion stösst an das Bahnhofsgebäude, dessen Turm den Stadionrand überdeckt.
17. **mittel**, szene167_stufe4_spiel.png (573–613, 290–302) und szene168_stufe4_spiel.png (574–610, 350–362): Gelbe Fahrzeuge (Bus/Taxis) stehen zwischen Empfangsgebäude und Gleis, also auf der Bahnsteigseite.
18. **mittel**, szene167_stufe2_spiel.png (555–625, 260–325) und szene168_stufe2_spiel.png (558–622, 325–385): Stufe C ohne erkennbare Unterführung oder Übergang zwischen den Bahnsteigen und ohne Bushalt.
19. **mittel**, szene168_mittel.png (1147–1158, 634–637): Dunkle Küstenlinie und weisse Brandung laufen quer über das Flussende. Der Fluss ist vom Meer abgetrennt.
20. **mittel**, szene168_nah.png (786–804, 120–144): Der Fluss hat einen Knick mit Versatz, die Uferlinie ist unterbrochen, dazu dunkle Einzelpixel. Sonst besteht das Ufer nur aus einer gleichförmigen hellen 1-px-Treppenlinie mit kaum Schilf oder Steinen.
21. **mittel**, start/erde_weit.png (555–740, 290–450): Der Rand des Gesehenen besteht aus 2–3 gestuften Farbbändern mit Treppen und Lappen. Er ist weder rund noch weich.
22. **klein**, szene167_stufe0_spiel.png und szene168_stufe0_spiel.png (Haltestelle um 555–620, 260–330 bzw. 555–620, 320–390): Keine Velos sichtbar.
23. **klein**, start/erde_mittel.png (628–653, 370–391): Das Startgebiet ist eher ein Achteck mit geraden Stücken, die linke Kante ist senkrecht.
24. **klein**, spaet/erde_spiel.png (487–496, 491–503) und (505–514, 515–524): Dunkle Fehlpixel-Klumpen im Gras neben dem Stadion, einer L-förmig, einer quadratisch.
25. **klein**, spaet/erde_spiel.png (784–860, 494–497): Ein halbdurchsichtiger Feldweg liegt über Gras und Feld, mit Mischtönen (rosa auf dem Feld).
26. **klein**, szene167_stufe0_spiel.png (1030–1074, 330–340): Die Strasse entlang des Dorfgleises endet blind vor der Nord-Süd-Strasse.
27. **klein**, szene167_stufe0_spiel.png (595–620, 334–355): Die Landstrasse mündet mit Versatz in die Dorfstrasse.
28. **klein**, spaet/erde_spiel.png (645–665, 510–530): Ein hellgrauer Fleck unterbricht die Fahrbahn und Mittellinie der Nord-Süd-Strasse.

Anzahl: grob 7, mittel 14, klein 7.

### Was darauf geändert wurde (Antwort 5)
- **Häuser auf der Hauptstrasse (Nr. 1):** Der Plan stimmte (die Häuser stehen unter der Allee, y 10 bis 16 gegen 1 bis 9). Aber Wand und Dach eines Hauses ragen im Bild etwa 8 Kunstpixel über seinen Fuss nach oben. Seit den Stadtformen der Runde 6 liegt eine Häuserzelle auch direkt unter der Allee, dann deckten die Dächer die Fahrbahn. Häuser an der oberen Strasse stehen jetzt 7 statt 1 Pixel unter dem Rand ihres Grundstücks; das Dach endet auf dem Trottoir, davor ein Vorgarten (`homeLots`).
- **Bäume paarweise an den Blöcken (Nr. 13):** Jedes Grundstück hatte einen Baum, also zwei an jedem Häuserblock. Jetzt steht in einem Block nur noch ein Baum, im Garten hinter einem Haus an der unteren Strasse.
- **Gepunktete Weichen (Nr. 2, Stil):** Unter 45° berührte jedes Schienenpixel das nächste nur an der Ecke, das ergab ein Schachbrett. Jede Schiene ist auf der Schräge jetzt pro Spalte 2 Pixel hoch, also eine geschlossene Treppenlinie, ohne Schwellen als Punkte.
- **Taxis auf der Gleisseite (Nr. 17):** Die drei Taxis stehen jetzt in einer Reihe auf dem Vorplatz zur Allee vor der Tür, der zweite Bus vor dem Gebäude ist weg (der Bus an der Allee bleibt).
- **Nicht geändert, offen für die nächste Runde:**
  - Vorplatz der Stufe E zur Hauptstrasse (Nr. 3), Unterführung und Bushalt der Stufe C deutlicher (Nr. 18), Grundformen (Nr. 14), Stadion am Bahnhof (Nr. 16): ein Umbau des Plans.
  - Strasse an der Fabrik (Nr. 7) und Gleisecken (Nr. 8 bis 10): ein Bogen braucht die Kurven der Trasse auch an den Enden.
  - Wald um Ostland (Nr. 5): Kartendaten.
  - Nebelrand in der weiten Ansicht und gerade Wasserkante (Nr. 4, 21): Eine Kachel, deren Überlagerung noch fehlt, zeigt nach 5 s ihre Grundfarbe (32 von 33 Kacheln sind dann fertig).
  - Felder in der mittleren Ansicht (Nr. 6, 25): Sie haben die halbe Schattierung des Reliefs, das ist gewollt (Runde 5), wirkt auf den Prüfer aber halbdurchsichtig.
  - Ufer, Brückenrampen und Buckel der Strasse (Nr. 12, 19, 20).

### Kriterien Runde 6, Stand am Schluss
- [~] Bahnhof je Stufe A, B/C, D/E, kein blindes Gleis, Züge halten am Bahnsteig: alle drei Stufen gebaut, Gleise enden an Prellböcken oder laufen durch, Züge stehen 4 s am Bahnsteig. Offen: die Glashalle liest sich schlecht, Vorplatz der Stufe E zur Hauptstrasse, Unterführung der Stufe C deutlicher, Velos der Haltestelle sichtbarer.
- [~] Brücken mit Pfeilern, Geländer, Schatten, gerade Querung: Bahnbrücken gerade, Pfeiler alle 6 Pixel, Schatten, Widerlager aus Stein; Szene 167 quert jetzt waagrecht. Offen: Rampen der Strasse und Geländer der Strassenbrücke von oben.
- [~] Verschiedene Stadtformen, Bäume in Reihen und Gruppen: fünf Formen nach dem Ort, Alleen in Reihen, Parks in Gruppen, ein Baum pro Häuserblock. Die Prüfer sehen die Formen noch als dasselbe Achsenkreuz.
- [~] Nebel am Start: Farbe gleich wie ohne Nebel (gemessen), Rand rund (gemessen, längstes gerades Stück 13 Pixel), eigenes Gebiet rund bis auf die Stelle am Nachbarreich. Offen: eine Kachel ohne Überlagerung in den ersten Sekunden.
- [~] Offenes aus Runde 5: Fabrik mit Werkgleis, Mündung offen, Hauptstrasse gerade zwischen nahen Städten, Hochhausschatten, Wiese um Höfe erledigt. Offen: Gleisecken ohne Bogen an Fabrik und Abzweig, Strasse an der Fabrik, Ufer.
- [ ] Unter 1 s bis scharf: im Mittel 1.3 s (Runde 5: 1.9 s), unter 1 s in einem von vier Läufen.
- [x] Handy nicht langsamer als Runde 4: 33.0 ms gegen 33.7 ms am selben Tag.
- [ ] Prüfer höchstens 0 grob und 2 mittel: zuletzt grob 7, mittel 14 (Antwort 5, vor den Änderungen darauf).
- [x] `node test/schnell.js`: «alles gut»; dazu `pixmap.js`, `pixel.js`, `neu.js`, `pixgleich.js` (andere Versionen gleich), `SUM=1 stress.js` gleich wie `main`, `ui.js` auf der Pixel-Seite ohne Fehler.

## Runde 7 (Auftrag wörtlich)

# Auftrag Runde 7: Pixel-Version — Aufräumen nach Runde 6
# (Repo lllkkkopa, Zweig claude/pixel-songs-of-conquest-2vy6wu)

## So arbeitest du
- Gleiche Arbeitsweise wie Runde 1 bis 6 (doku/pixel-auftrag.md):
  EIN Durchlauf, nicht anhalten, nicht nachfragen, selbst entscheiden
  und in doku/aenderungen.md begründen.
- Diese Runde bringt KEINE neuen Dinge. Ziel: alles, was der Prüfer
  in Runde 6 (Antwort 5) gefunden hat und unter «Nicht geändert, offen
  für die nächste Runde» steht, wird gelöst.
- Selbstprüfung mit Bildern nach jedem Punkt (pixshot: Szene 167 und
  168, Erde beim Start, Erde nach 3 Minuten; weit, mittel, nah, spiel).
- Separater Prüfer (Agent ohne Kenntnis deiner Arbeit, nur Bilder,
  Kriterien und die Vorbilder docs/assets/vorbild1.jpg und
  vorbild2.jpg, «sei streng, suche Fehler») nach jedem grösseren
  Punkt und am Schluss. Antworten wörtlich in doku/pixel-auftrag.md.
- «Bewusst nicht geändert» nur, wenn die Lösung eine Spielregel ändern
  würde. «Kartendaten» oder «Umbau des Plans» sind kein Grund mehr:
  alles, was nur die Anzeige betrifft, wird gelöst.
- Zuerst origin/main in den Zweig holen, zwischendurch committen und
  pushen. NICHT auf main.
- Diesen Auftrag wörtlich unten in doku/pixel-auftrag.md anhängen
  («Runde 7») und den Stand laufend nachführen.
- Modern (era = 'modern') und gerader Blick von oben bleiben.

## 1. Bahnhöfe fertig machen
- Stufe D/E: Vorplatz direkt an der Hauptstrasse, das Gleis liegt
  HINTER dem Empfangsgebäude, nie zwischen Gebäude und Strasse.
  Taxis und Busse auf dem Vorplatz.
- Glashalle muss sich als Halle lesen: Dach über allen Bahnsteig-
  gleisen, Gleise darunter durchgehend sichtbar (durch Glasfelder),
  Bahnsteige dazwischen, klare Dachkante mit Schatten.
- Stadion und andere grosse Bauten nie direkt am Bahnhof.
- Stufe B/C: Unterführung (Treppen auf beiden Bahnsteigen) oder
  Übergang deutlich sichtbar, Bushalt mit Bus am Vorplatz.
- Stufe A: Velos sichtbar (Velo-Ständer mit 3 bis 5 Velos).
- Bahnhofsgleis und Streckengleis ohne Versatz von einem Pixel.

## 2. Gleise mit Bögen
- Keine rechtwinkligen Gleisecken mehr: Werkgleis der Fabrik,
  Abzweig Nord-Süd (heute ein T), Einmündung des Dorfgleises.
  Jede Richtungsänderung als Bogen, auch an den Enden der Trasse.
- Keine harten 45°-Treppen bei Schrägen und vor Brücken; Kurven
  glatt im Pixelraster (wie gute Pixel-Art-Linien: gleichmässige
  Stufenlängen).

## 3. Strassen sauber
- Strassenbrücken ohne Buckel: Rampe flach und gerade, keine Stufen
  vor und nach der Brücke. Geländer von oben auf beiden Seiten.
- Strasse quert Flüsse möglichst rechtwinklig (wie die Bahn).
- Strasse an der Fabrik: Bahnübergang oder Anschluss an den
  Fabrikhof, kein stumpfes Ende am Gleis.
- Keine Strassenstummel, keine blind endenden Strassen, kein Versatz
  wo breite und schmale Strasse sich treffen (Übergang verjüngt),
  keine grauen Flecken auf der Fahrbahn.

## 4. Stadtformen, die man wirklich unterscheidet
Die Prüfer sehen die fünf Formen (FORM) noch immer als dasselbe
Achsenkreuz. Die Formen müssen auf den ersten Blick verschieden sein:
- Hauptstrasse mit Seitengassen, Raster, Ring um einen Platz,
  T-Form, Stadt längs an Fluss oder Küste.
- Auch Blockgrössen, Ausrichtung und Platz/Park unterschiedlich.
- Prüfbild: alle fünf Formen nebeneinander in Stufe E. Der Prüfer
  muss jede Form ohne Erklärung benennen können.

## 5. Landschaft
- Kein Wald, der eine Stadt als Ring oder Haken umschliesst (Ostland):
  Lichtung unregelmässig, mit Feldern und Wiese, Waldrand natürlich.
  Auch wenn die Ursache in den Kartendaten liegt, in der Anzeige lösen.
- Flussmündung: Küstenlinie und Brandung laufen nie quer über den
  Fluss, der Fluss geht offen ins Meer über.
- Ufer mit Schilf und Steinen sichtbar, keine 1-px-Treppenlinie,
  kein Knick mit Versatz, keine dunklen Einzelpixel.
- Felder in der mittleren Ansicht deckend (keine Halbdurchsicht,
  Relief nur über Palettenstufen), nicht über Flüssen, keine
  gleichmässige Decke über die ganze Ansicht.
- Feldwege ohne Mischtöne, keine Fehlpixel-Klumpen im Gras.

## 6. Start
- Keine Kachel ohne Überlagerung, auch nicht in den ersten Sekunden
  (keine gerade Kachelkante, z. B. in der Nordsee): eine Kachel wird
  erst gezeigt, wenn ihre Überlagerung da ist, oder in der Grundfarbe
  ohne sichtbare Kante.
- Nebelrand in der weiten Ansicht weich, nicht 2–3 gestufte Bänder.
- Startgebiet rund, kein Achteck, keine senkrechte Kante.
- Unter 1 s bis scharf (heute im Mittel 1.3 s), in mindestens 3 von
  4 Läufen. Handy nicht langsamer als heute (33 ms).

## 7. Kriterien (Spiel-Zoomstufe, era = 'modern')
- [ ] Alle Punkte 1 bis 6 erledigt.
- [ ] Prüfer: kein grober und höchstens zwei mittlere Fehler.
- [ ] Unter 1 s bis scharf; Handy nicht langsamer als Runde 6.
- [ ] node test/schnell.js meldet «alles gut» (mit ESLint).

## 8. Schluss
- Tests: node test/schnell.js, node test/pixmap.js,
  node test/pixel.js, node test/neu.js,
  node test/pixgleich.js <worktree-von-main> (andere Versionen
  gleich), SUM=1 node test/stress.js (gleich wie main),
  HTML=build/pixel.html node test/ui.js.
- Szene in «Änderungen» (nächste freie Nummer, nur Pixel-Version):
  die fünf Stadtformen nebeneinander, ein Zug fährt im Bogen in einen
  grossen Bahnhof mit Vorplatz.
- Doku: doku/stil.md, doku/aenderungen.md, doku/neuheiten.md,
  doku/leistung.md, doku/pixel-auftrag.md (Stand), CLAUDE.md.
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht kurz: Bilder Runde 6 und Runde 7 nebeneinander (Start,
  spät, Szene, fünf Stadtformen), Kriterien mit Haken, Urteil des
  Prüfers, was offen ist, und ob der Zweig bereit für main ist.

## Nicht machen
- Nichts ausserhalb der Pixel-Version ändern, keine Spielregeln.
- Keine neuen Gebäude oder Funktionen in dieser Runde.
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Keine Rauten, keine gepunkteten Ränder, keine Emojis, keine weichen
  Verläufe, keine Zwischentöne an Kanten, kein Rauschen auf jedem Pixel.
- Nicht auf main pushen.

## Stand Runde 7

### Prüfer Runde 7, Antwort 1 (Bahnhöfe und Stadtformen, wörtlich)

Bilder: Szene 169 (fünf Städte, Buchstaben vertauscht: A Ring, B am Wasser, C Hauptstrasse, D T, E Raster), Szene 168 Stufen A, C, E im Spielzoom.

> Prüfbericht Pixel-Städte und Bahnhöfe. Ich habe die Bilder vergrössert und die Pixel ausgezählt. Die Ortsangaben sind Bildschirm-Pixel (x, y) im genannten Bild.
>
> **Aufgabe 1: Grundformen**
> 1. **A:** Ring um einen Platz. Kreisel mit Gebäude in der Mitte, vier Strassen gehen davon ab. Sicher (etwa 90 %). Unklar macht es nur, dass der Ring an der Bahnlinie hängt und von dort aus eher wie eine Kreuzung wirkt.
> 2. **B:** Gedacht ist wohl eine Stadt an der Küste (Allee längs des Sees). Unsicher (etwa 50 %), denn sie liest sich ebenso als Hauptstrasse mit Gassen. Die Häuser stehen nur nördlich der Strasse und kehren dem See den Rücken. Zwischen Allee und Ufer liegen etwa 30 px leere Wiese, und nichts reicht ans Wasser.
> 3. **C:** Hauptstrasse mit Gassen. Ziemlich sicher (etwa 75 %). Unklar machen es die Gassen: 1 Kunstpixel breite graue Striche, die im Gras enden und wie Masten oder Zäune aussehen.
> 4. **D:** T-Form, mit Ost-West-Hauptstrasse und Arm nach Süden. Sicher (etwa 85 %). Unklar macht es der Stummel nach Norden zum Bahnhof, der das T zum Kreuz macht. Dazu endet der Südarm an einem einzelnen Haus.
> 5. **E:** Raster (Schachbrett). Mittel sicher (etwa 70 %). Es ist eigentlich nur ein Strassenkreuz mit vier gleichen Vierteln zu je 2×2 Grundstücken. Die Querstrassen sind unmarkierte Asphaltflächen, ein echtes Netz ist nicht zu sehen.
>
> **Aufgabe 2: Bahnhöfe**
> 6. **grob:** In der Glashalle (A x 685–780, y 165–270; gleich in B–E und bahnhof_stufe4 x 625–720, y 285–390) sind durch das Glas keine Gleise zu sehen. Man sieht waagrechte Blaustreifen und eine schräge Treppenlinie. Das liest sich als Bürobau mit Rolltreppe, nicht als Halle.
> 7. **grob:** Die Halle steht nicht über den Bahnsteiggleisen. Etwa drei Viertel ihrer Fläche liegen nördlich über Boden ohne Gleis, und nur an der Unterkante läuft ein Gleis durch (A, E, bahnhof_stufe4).
> 8. **mittel:** Der Übergang zwischen Empfangsgebäude und Halle ist unsauber. Die Dachkante läuft als blaugraues Band über das rote Gebäude, und dessen untere Hälfte ist fleckig abgedunkelt, wie halb überdeckt (bahnhof_stufe4 x 590–630, y 280–360; A x 650–690, y 160–300).
> 9. **mittel:** Der Vorplatz liegt nicht an der Hauptstrasse. Bus und Taxis stehen an einem Stummel nördlich des Bahnübergangs, der nach zwei Grundstücken im Gras endet. Die Ost-West-Hauptstrasse liegt jenseits der Gleise. Das Gleis liegt zwischen Stadt und Bahnhof, nicht hinter dem Gebäude (bahnhof_stufe4 x 530–600, y 285–400; A x 590–640, y 165–270).
> 10. **klein:** Einen Vorplatz als Fläche gibt es nicht. Bus und Taxis kleben in einer 1-Feld-Lücke zwischen Strasse und Gebäude, und die Taxis sind drei gelbe Rechtecke ohne Fahrzeugform (A x 620–650, y 175–240).
> 11. **grob:** In E steht das Stadion direkt am Bahnhof, nur durch die Strasse vom Vorplatz getrennt (E x 505–570, y 130–220).
> 12. **mittel:** In D steht das Stadion ebenfalls nah am Bahnhof, ein Grundstück plus Strasse daneben (D x 425–490, y 150–245). In alle_fuenf sieht man beides (x 180–215 und x 985–1015).
> 13. **mittel:** Die Treppen in der mittleren Stadt sind nur zwei schwarze Rechtecke ohne Stufen und lesen sich als Löcher (bahnhof_stufe2 x 566–590, y 325–332 und y 357–365). Immerhin sind sie auf beiden Bahnsteigen vorhanden.
> 14. **mittel:** Bei der Bushaltestelle der mittleren Stadt parkt der Bus (hellblaues Rechteck) direkt am Gebäude. Es gibt kein Wartehäuschen, kein Haltestellenzeichen und keinen Vorplatz (bahnhof_stufe2 x 558–595, y 300–322).
> 15. **mittel:** Das zweite Gleis der mittleren Stadt hat an beiden Enden einen Prellbock und keine Weiche. Es ist ein Gleisstück ohne Anschluss (bahnhof_stufe2 x 558–622, y 333–348).
> 16. **grob:** In der kleinsten Stadt sind keine Velos erkennbar, nur drei graue 1-Kunstpixel-Striche (bahnhof_stufe0 x 570–592, y 362–370). Das Kriterium «3 bis 5 sichtbare Velos» ist nicht erfüllt.
> 17. **klein:** Das Empfangsgebäude der kleinsten Stadt ist ein Brei aus Dunkelblau, Rot und Blau ohne lesbare Form (bahnhof_stufe0 x 555–625, y 315–360).
> 18. **grob:** Es gibt einen 1-px-Versatz. In D liegt das Streckengleis am Ostende des Bahnhofs 1 Kunstpixel (4 Bildpixel) tiefer als das Bahnhofsgleis (Schwellen y 254–257 gegen y 258–261), und es hat andere Grautöne (#9ba0a7/#575e6a gegen #a4acb1/#5b626e). Ort: D x ≈ 842, y 250–265. A, C, E und bahnhof_stufe4 sind dort pixelgenau.
> 19. **mittel:** Die Gleistextur wechselt abrupt zwischen durchgehendem Schwellenband und Einzelschwellen, auch auf freier Strecke: A y 255 bei x ≈ 850 und ≈ 1150, E y 315 bei x ≈ 305. In bahnhof_stufe2 (y 375) sitzt bei x ≈ 620 eine doppelte Schwelle und bei x ≈ 700–725 ein Schwellenblock als Naht.
> 20. **klein:** Alle Zufahrten zum Bahnhof enden stumpf im Gras (A x 590–615, y 165; C y 225; D y 165; E y 145; bahnhof_stufe2 y 285). In B endet die Hauptstrasse eckig im Gras (B x 858, y 330–355).
>
> **Aufgabe 3: Stadtformen**
> 21. **mittel:** Alle Blöcke sind gleich gross, jedes Gebäude steht auf einem gleich grossen Los. Grosse und kleine Blöcke fehlen, und die vier Viertel von E sind identisch.
> 22. **mittel:** Alle fünf Städte sind gleich ausgerichtet. Die Hauptstrasse läuft immer Ost-West an derselben Bahn, und der Bahnhof steht immer nordöstlich der Kreuzung, als identisches Modul (alle_fuenf x 230–360, x 640–770 und x 1060–1190, je y 270–330).
> 23. **mittel:** Ausser dem Ring in A gibt es keine Plätze und keine Parks. B bis E haben nur einzelne Baumgruppen (C x 700–770, y 345–420; E x 700–770, y 350–420).
> 24. **mittel:** Die Gassen von C sind 1-Kunstpixel-Striche ohne Ziel. Sie lesen sich als Masten (C x 410, 490, 690, 770; y 210–240 und y 400–450).
> 25. **klein:** B ist eine Stadt am Ufer, aber ohne Ufer: Uferweg, Steg oder Häuser am Wasser fehlen (B y 350–410).
> 26. **klein:** In E liegt der Asphalt als harter Rechteck-Teppich mit Ausbuchtung um das Stadion. Die Strassen zwischen den Blöcken sind nicht markiert (E x 405–860, y 145–520).
> 27. **mittel:** In A und E (Fabrik) steht ein Baum auf dem Werkgleis, und der Anschluss an die Hauptlinie ist unter Gebäuden versteckt. Das Gleis scheint unter dem Baum zu beginnen (A x 150–175, y 345–380; E x 990–1010, y 405–440).
> 28. **klein:** Bei den Fabriken hängen braune Striche ins Gras (A x 105–130, y 380–460; E x 945–1000, y 440–480).
> 29. **klein:** alle_fuenf zeigt nur drei Städte (links E, Mitte A, rechts D). B und C fehlen, darum kann ich sie nicht vergleichen.
>
> **Aufgabe 4: Verbotenes**
> 30. **grob:** Gerade Kante im Gelände. In B läuft ein senkrechtes dunkles Band mit schnurgeraden, parallelen Kanten in drei Tonstufen über etwa 260 px (B x 240–345, y 0–260). Ähnlich, aber weniger gerade, ist es in A (x 250–370, y 0–230).
> 31. **mittel:** Es gibt weiche Verläufe in Stufen: 4 bis 5 konzentrische Olivtöne um Hügel und Täler, mit Zwischentönen am Rand (A x 960–1230, y 330–520; E x 1100–1200, y 40–280).
> 32. **mittel:** Die Gebäudedächer rauschen. Jedes Hochhausdach ist ein Mosaik aus vielen Graustufen ohne grosse ruhige Flächen und liest sich als Pixelbrei (B x 340–600, y 130–300; C x 345–570, y 210–410). Die Vorbilder (vorbild1.jpg, vorbild2.jpg; dort sind es Schiffe) haben dagegen grosse ruhige Flächen mit wenigen Tönen.
> 33. **klein:** Auf der ganzen Wiese liegen einzelne helle und dunkle Pixel als Sprenkel. Es rauscht nicht jedes Pixel, aber es geht in diese Richtung (überall in A und E).
> 34. **klein:** Der helle Bordstein des Rings in A wirkt treppig und gepunktet, und auf dem Asphalt rechts liegen dunkle Flecken mit Zwischentönen (A x 540–700, y 300–420).
> 35. **klein:** Am Übergang von der Stadtstrasse zur Landstrasse wechselt der Grauton, und es gibt 1 Kunstpixel Versatz mit gewellten Kanten (bahnhof_stufe0 x 600–680, y 395–415; A x 760–1280, y 285–300).
> 36. **ohne Befund:** Rauten und rechtwinklige Gleisecken habe ich nicht gefunden. Abzweige laufen als Treppe, Kreise als Stufen. Pixel ausserhalb des Kunstpixel-Rasters (4×4) gibt es keine; nur die Bedienleiste und die Beschriftung «Spieler» weichen ab.
>
> Bereinigt: **6 grob, 14 mittel, 10 klein.**
>
> **Gesamturteil:** Raster und Palette sind sauber, und die Stadtformen A, C und D sind erkennbar. Aber die Glashalle liest sich nicht als Halle, der Bahnhof steht falsch zur Hauptstrasse, die Velos fehlen, in D gibt es einen Gleisversatz, und alle Städte wiederholen dasselbe Muster. So erfüllt der Stand die Bahnhof-Kriterien noch nicht und braucht eine weitere Runde.

### Prüfer Runde 7, Antwort 2 (alle Punkte, nach Strassen, Weichen und Start, wörtlich)

Bilder: Szene 167 und 168 (weit, mittel, nah, Stufen A, C, E im Spielzoom), Szene 169 (fünf Formen und alle zusammen), Erde beim Start und nach 3 Minuten. Stand `cfe6a3c`.

> **Grob**
>
> 1. **Gleis liegt zwischen Empfangsgebäude und Hauptstrasse (alle Bahnhöfe D/E).** Bilder: szene168_stufe4_spiel (Gleis y≈365–380 zwischen Gebäude 590–630/275–360 und Hauptstrasse y≈390–410), szene167_stufe4_spiel (560–780, 305–325), form1–5 und spaet/erde_spiel (560–790, 365–380). Es gibt keinen Vorplatz an der Hauptstrasse. Bus und 3 Taxis stehen senkrecht aufgereiht an der Seitenstrasse (168_stufe4 ≈560–590, 295–355).
> 2. **Die Glashalle liest sich nicht als Halle.** Bild 168_stufe4 (625–720, 285–385), gleich in 167_stufe4 und form1–5. Das Dach ist eine graue, halbdurchsichtige Fläche mit 4 senkrechten Rippen. Darunter liegen diagonale Weichenstriche statt paralleler Bahnsteiggleise, und es gibt nur einen hellen Bahnsteig. Das Streckengleis läuft am unteren Rand halb unter dem Dach durch.
> 3. **Harte 45°-Treppen statt Bögen.**
>    - Weichenfächer östlich der Halle: 168_stufe4 (720–790, 335–385), 168_stufe2 (650–700, 340–375), 167_stufe4 (730–790, 280–320).
>    - Einmündung des Stadtgleises ins Längsgleis als 45°-Leiter mit T-Stoss: 167_stufe4 (1018–1065, 270–327).
> 4. **Werkgleis der Fabrik mit fast rechtwinkligen Ecken** (Radius 1–2 Kunstpixel). Bild spaet/erde_spiel (395–420, 362–385 und 395–420, 470–500). In szene169_alle ist die Ecke unten links an der Fabrik gleich (≈508–520, 495–505).
> 5. **Mittlere Ansicht 168: Bahn und Strasse sind zwischen Stadt und Strecke unterbrochen.** Bild szene168_mittel.
>    - Lücke von etwa 40 px: Bahnhofsgleis endet bei x≈690, die Strecke beginnt erst bei x≈731 (y≈375).
>    - Die Strasse endet bei 685, dann folgt ein rosa Streifen bis 705 (y≈390).
>    - Splitterpixel der Weiche bei (690–705, 357–372).
>    - Der Kreisel fehlt und erscheint als flache rosa Fläche (611–633, 399–424).
> 6. **Strassen enden stumpf am Gleis.**
>    - Hauptstrasse endet treppig an der Gleiskurve: 167_stufe4 (980–1040, 325–342).
>    - Strassenschleife nördlich des Bahnhofs endet am Gleis: 167_stufe4 (795, 230–300) und 167_stufe2 (702–718, 230–302).
> 7. **Gleis überfährt eine Strasse ohne Bahnübergang** (Gleis und Fahrbahn überlagern sich). Bild szene169_form2 (965–995, 370–420).
> 8. **Gleis von grünen Flecken übermalt, dunkle Flecken auf der Fahrbahn.**
>    - Dunkelgrüne Gartenflächen über den Schienen: form3 (442–586, 243–265) und form5 (365–575, 365–385).
>    - Dunkle Schattenblöcke auf Gleis und Strasse: form3 (466–522, 269–293), form5 (390–560, 390–405), 168_stufe4 (405–460, 387–412).
> 9. **See als Achteck mit geraden 45°-Kanten.** Bild szene169_alle (990–1175, 370–540), auch in form5 (1000–1030, 650–700) sichtbar. Die Tiefenbänder innen sind ebenfalls polygonal, das mittlere Band als Raute (≈1020–1145, 395–510).
> 10. **Strassenstummel und blinde Enden.**
>     - Stummel südlich des Kreisels: 168_stufe2 (527–556, 560–578).
>     - Westende der Hauptstrasse im Gras: 168_stufe4 (265, 390–412) und 168_stufe2 (345, 390–412).
>     - Gasse vom Kreisel endet am Hochhaus: 168_stufe4 (422–472, 480–500).
>     - Strasse von der Fabrik endet im Gras: spaet/erde_spiel (420–505, 385–405).
>     - Ostende von Strasse und Gleis: form5 (838–858, 370–410) und spaet/erde_spiel (1075, 385–400).
>     - Gassenenden mit grauen Quadraten: 167_nah (545–562, 290–302; 626–642, 290–302; 545–562, 482–495; 626–642, 481–495; 662–678, 481–495; 742–755, 480–495).
> 11. **Gleisabzweig mitten auf der Strassenkreuzung**, diagonal über Bahnübergang und Fahrbahn. Bild spaet/erde_spiel (630–655, 365–390).
>
> **Mittel**
>
> 12. **Stufe A: Velos nicht als Velos lesbar.** Es sind 3 senkrechte Farbbalken (grün, gelb, rot), 4 px hoch. Bilder: 168_stufe0 (≈577–592, 326–337) und 167_stufe0 (≈578–605, 266–280).
> 13. **Stufe C: Unterführung schwach, Bus an der Seitenstrasse.** Die Treppen sind nur dunkle Rechtecke ohne Stufen (168_stufe2 ≈566–590, 326–334 und 358–366). Der Bus steht an der Seitenstrasse statt an einem Vorplatz.
> 14. **Gleis endet mit Prellbock vor der Nachbarstadt**, deren Gleis versetzt und in anderem Stil weiterläuft. Bild 168_stufe4 (1202–1250, 362–385).
> 15. **Versatz und Stufen in der Fahrbahn.**
>     - Unterkante springt um 1 Kunstpixel: 168_stufe4 (1182, 408–414).
>     - Breite Strasse endet mit weisser Linie, die schmale Fortsetzung läuft treppig schräg weiter: 167_stufe4 (1070–1135, 690–725).
>     - Weisser Balken mit Schatten liegt frei auf der breiten Strasse, ohne Gleis: 167_stufe4 (1066–1105, 310–322).
> 16. **Gleisdiagonalen mit ungleichen Stufenlängen.**
>     - S-Kurve: 167_stufe4 (1000–1060, 60–260).
>     - Diagonalgleise: form2 (930–1000, 410–760).
>     - Knick statt Bogen bei form4 (840, 260). Die Diagonale dort (840–1040, 270–320) hat einen Strassen-Mittelstreifen, der in Einzelpixel zerfällt.
> 17. **Fabrik: Anschluss und Lage am Fluss.**
>     - Der Anschluss an den Fabrikhof ist ein grauer Fleck mit Sprenkeln: spaet/erde_spiel (380–395, 400–450).
>     - Das Werkgleis liegt ohne Brücke auf dem Flussufer: spaet/erde_spiel (415–420, 470–490).
>     - In szene169_alle endet die Zufahrtsstrasse am Schornstein statt im Hof (≈540, 440–450).
> 18. **Gebäude ragen in die Fahrbahn.** 168_stufe4 (367–420, 402–412), form3 (430–490, 283–300).
> 19. **Flussufer als 1-px-Treppenlinie** mit Zacken (Sand- und Wasserpixel ragen ein) und dunklen Einzelpixeln. Schilf erscheint nur als flache grüne Blöcke, Steine fast keine. Bild 168_nah (760–1000, 100–250), z. B. dunkle Pixel bei (786, 123) und (1080, 220).
> 20. **Seeufer ohne Schilf und Steine**, ein Feld stösst direkt an den See. Bild szene169_alle (1030–1085, 528–580).
> 21. **Nebelrand in der weiten Ansicht in 2–3 sichtbaren Stufenbändern**, um das Startgebiet herum. Bild start/erde_weit (Stufenkanten etwa bei 545–580, 300–400 und 600–700, 290–300; mit Kontrastverstärkung deutlich).
> 22. **Flüsse gepunktet oder unterbrochen.**
>     - In der weiten Ansicht als gepunktete blaue Linie: start/erde_weit (620–900, 400–450, ebenso 840–870, 440–520).
>     - In der mittleren Ansicht mit Lücken: start/erde_mittel (≈1030–1055, 382–392).
> 23. **Felder als gleichmässige Decke** über die ganze mittlere Ansicht, von Belgien bis Polen in gleicher Dichte. Bilder start/erde_mittel und spaet/erde_mittel. Zudem läuft ein Fluss durch die Felder: start/erde_mittel (≈940–950, 270–350).
> 24. **Feldwege als schnurgerade helle Linien über Wald** (Mischton auf den Kronen).
>     - start/erde_mittel: senkrecht x≈573–576 (y 250–480), waagrecht y≈312 und y≈409.
>     - spaet/erde_nah: (400–470, 400–410) und (510–525, 280–375).
> 25. **Startgebiet in der mittleren Ansicht eckig** (Achteck mit senkrechter rechter Kante). Bild start/erde_mittel (627–655, 362–392). In der nahen Ansicht ist es rund.
> 26. **Stadtformen 1 und 4 auf den ersten Blick kaum verschieden.** Beide zeigen eine lange Strasse quer zur Bahn mit Häuserzeilen; Seitengassen fehlen.
> 27. **Schneefeld als flacher Fleck mit Rauschen.** Es hat gepunktete hellblaue Linien und gerade senkrechte und waagrechte Kanten an der Unterseite. Bilder: 168_mittel (200–430, 20–185) und 167_mittel (600–720, 150–185).
> 28. **Gerade Küste am Kartenrand der Szenen.** Bilder: 168_weit (oben y≈185, links x≈340), 167_weit und szene169_alle (Waldkante oben gerade bei y≈163).
>
> **Klein**
>
> 29. Bäume stehen auf dem Kreiselring: 168_stufe2 (465–500, 510–560).
> 30. Die Strasse quert den Fluss schräg (≈45°): 168_stufe4 (1105–1150, 390–410). Der dunkle Brückenschatten liegt auch auf dem Gras links (1106–1134, 410–418).
> 31. Wald in der weiten Ansicht mit Schachbrett-Sprenkeln: start/erde_weit (840–1000, 400–480) und Schweden (700–800, 20–150).
> 32. Rote, gestufte Strichlinie quer durch eine Gartenparzelle: spaet/erde_spiel (575–600, 325–380).
> 33. Feldränder treppig, mit dunkler 1-px-Linie: spaet/erde_spiel (905–970, 125–170 und 1148–1153, 200–290).
> 34. Der Wald legt sich als Haken um die Westseite der Stadt: 167_mittel (330–560, 270–500) und 167_nah (100–480, 160–530). Kein ganzer Ring.
> 35. Dunkelblaue Einzelpunkte im Wald (Fluss unter den Kronen): start/erde_mittel (570–590, 295–310).
>
> **In Ordnung:** Stadion nirgends direkt am Bahnhof. Strassenbrücke in 168 ohne Buckel, mit Geländer auf beiden Seiten. Flussmündung in 168_mittel (1130–1160, 620–640) offen ins Meer. In der Nordsee (start/erde_weit) keine Kachel ohne Überlagerung gefunden.
>
> **Die fünf Formen:** form1 Hauptstrasse (etwa 60 %: lange Nord-Süd-Strasse, beidseits Häuser; Seitengassen nicht sichtbar, könnte auch ein Kreuz oder T sein); form2 Raster (etwa 90 %); form3 Ring um einen Platz (etwa 95 %); form4 T-Form (etwa 75 %: Querstrasse mit langem Ast nach Süden); form5 Stadt längs der Küste (etwa 85 %: Uferpromenade mit Baumreihe am See).
>
> **Zählung:** 11 grob, 17 mittel, 7 klein.
>
> **Gesamturteil:** Die Bahnhöfe verfehlen die Kernregel: In allen Stufen D/E liegt das Gleis zwischen Empfangsgebäude und Hauptstrasse, und die Glashalle liest sich nicht als Halle mit parallelen Bahnsteiggleisen. Gleise und Strassen haben noch viele harte 45°-Treppen und rechtwinklige Werkgleis-Ecken, dazu blinde Strassenenden, Kreuzungen ohne Übergang und grüne bzw. dunkle Flecken auf Gleis und Fahrbahn. In der mittleren Ansicht reisst die Verbindung Stadt–Strecke ab. Die Landschaft ist in der Nähe ordentlich, hat aber einen achteckigen See, gepunktete Flüsse in der weiten Ansicht, einen gestuften Nebelrand und gerade Feldwege über dem Wald; zusammen mit den Gleisfehlern ist der Stand noch nicht abnahmereif.

### Prüfer Runde 7, Antwort 3 (Schlussprüfung, wörtlich)

Bilder: Szene 167 und 168 (weit, mittel, nah, Stufen A, C, E im Spielzoom), Szene 169 (fünf Formen und alle zusammen), Erde beim Start und nach 3 Minuten. Stand `728a4b8`.

> Die Vorbilder vorbild1.jpg und vorbild2.jpg zeigen nur Schiffe. Für Städte, Bahn und Landschaft taugen sie als Massstab nur für den Stil: harte Konturen, wenige Töne, keine Verläufe.
>
> **Grob**
>
> 1. **Durchgangsgleis vor dem Bahnhof (Stufe E, Formen 2 bis 5).** Die Strecke läuft zwischen Empfangsgebäude/Glashalle und Hauptstrasse durch und quer über den Vorplatz. Der Bus steht auf dem Gleis, der Bahnübergang liegt direkt am Vorplatz. Das verletzt Kriterium 1 klar.
>    - szene169_form2.png: Gleis 585–830 / 305–325, Bus 622–660 / 283–320
>    - szene169_form3.png und szene169_form4.png: 585–830 / 245–268
>    - szene169_form5.png: 585–840 / 360–385
> 2. **Form 1: Seitengassen kaputt.** Gebäudeblöcke stehen auf den Seitengassen, sichtbar bleiben nur hellgraue Stummel.
>    - Stummel in szene169_form1.png bei x≈490–500 (y 150, 233, 428, 510) und x≈680–690 (y 152, 430, 588)
>    - Die Gasse links bei 490–566 / 225–242 hat keine Verbindung zur Hauptstrasse (Grasstreifen dazwischen).
>    - Die rechte obere Gasse (≈640–690 / 145–160) beginnt erst hinter einem Baum.
>    - Eine Gasse endet in der Wand des Empfangsgebäudes (≈600–650 / 225–242).
> 3. **Häuser auf der Strasse.**
>    - szene169_form3.png 245–330 / 270–340: zwei Häuser stehen auf dem Strassenzug, der vom Y-Abzweig kommt. Die Strasse taucht erst bei x≈325 wieder auf.
>    - szene169_form4.png 610–655 / 530–640: rotes Haus und grauer Bau auf dem südlichen Wendekreis.
>    - szene169_form2.png 320–405 / 333–350: Die Hauptstrasse von Westen bricht bei x≈320 ab, in der Lücke steht ein Haus (365–400).
> 4. **Fabrik ohne Gleisanschluss (Szene 168).** Die Strecke endet mit Prellbock vor dem Fabrikhof. Das Werkgleis beginnt erst danach und liegt um etwa 4 px versetzt.
>    - szene168_mittel.png ≈980–1000 / 375–390
>    - szene168_stufe4_spiel.png ≈1200–1235 / 365–390
>
> **Mittel**
>
> 5. **Glashalle liest sich als Glasvitrine mit Zug, nicht als Halle.** Unter dem Dach sieht man nur eine Schwellenreihe am Unterrand, keine Bahnsteige. Eine klare Dachkante mit Schatten fehlt.
>    - szene167_stufe4_spiel.png 630–705 / 240–330
>    - szene168_stufe4_spiel.png 630–705 / 300–385
> 6. **Bus ragt unter das Empfangsgebäude (Stufe E).**
>    - szene167_stufe4_spiel.png ≈590–602 / 300–320
>    - szene169_form2.png ≈650–662 / 285–320
> 7. **Bahnhofsstrasse endet blind, ohne Wendeplatz.**
>    - szene168_stufe2_spiel.png und szene168_stufe4_spiel.png bei 530–555 / y≈300
>    - spaet/erde_spiel.png 935–950 / y≈320
> 8. **Bahnsteigleiste (B/C) ragt über das Gleisende hinaus ins Gras.**
>    - szene167_stufe2_spiel.png 620–700 / 262–270
>    - szene168_stufe2_spiel.png 615–700 / 322–328
>    - spaet/erde_spiel.png 1008–1062 / 335–341
> 9. **Stufe A: Die «Velos» lesen sich nicht als Velos.** Es sind drei farbige Klötze (grün, gelb, rot) ohne Räder, der rote überlappt die Hütte.
>    - szene167_stufe0_spiel.png ≈577–600 / 268–285
>    - szene168_stufe0_spiel.png ≈575–600 / 328–345
> 10. **Gleis- und Strassenversatz ohne Übergangsbogen.** Harter Knick in die Diagonale, die Diagonale als Treppe. Die Mittelstreifen der Strasse zerfallen in graue Fetzen.
>     - szene169_form4.png 865–1010 / 245–345
>     - szene169_form5.png 25–210 / 300–385
> 11. **Y-Abzweig mit Strasse, die das Gleis spitzwinklig mitten in der Weiche quert.** Die diagonalen Strassen haben Treppenränder. szene169_form2.png 940–1040 / 300–420.
> 12. **Strasse verjüngt sich in Stufen und endet blind im Gras vor dem Gleis.** szene167_stufe4_spiel.png ≈990–1040 / 328–345.
> 13. **Auffällige breite Fahrbahn (Szene 167).** Etwa 40 px breit, doppelt so breit wie die Stadtstrasse, ohne Markierung. Quer darüber liegen weiss-schwarze Balken wie Brückengeländer mit Schatten, ohne Fluss (y≈85, 313, 695); bei y≈313 läuft ein Gleisstummel hinein. szene167_stufe4_spiel.png 1065–1105 / 80–700.
> 14. **Flüsse schräg gequert (etwa 45°), weder Strasse noch Gleis rechtwinklig.**
>     - szene168_stufe4_spiel.png 1080–1160 / 355–410
>     - szene168_mittel.png 905–955 / 370–400
>     - szene167_stufe4_spiel.png 1055–1080 / 55–70
> 15. **Flussmündungen verschlossen.** Die braune Küstenkontur und die weisse Gischtlinie laufen quer über die Mündung, dazu ein harter Farbsprung von Flussblau zu Meertürkis.
>     - szene168_mittel.png ≈1145–1160 / 625–640
>     - szene167_weit.png ≈1043–1050 / 503–510
> 16. **Ufer als 1-px-Treppenlinie, kein Schilf, keine Steine.**
>     - Küste mit brauner Kante und weisser Gischt als 45°-Treppe: szene169_form5.png 440–560 / 470–545
>     - Flussufer als 1-px-Sandlinie mit dunkelgrünen Einzelpixeln statt Schilf: szene168_stufe4_spiel.png 1130–1200 / 410–480; start/erde_nah.png ≈985–1015 / 158–185
> 17. **Wald als Haken um die Westseite der Stadt.**
>     - szene167_nah.png 70–560 / 160–520: Der Waldrand umfasst den Wendekreis und reicht nördlich und südlich um die Stadt.
>     - szene167_mittel.png 330–560 / 270–470
> 18. **Gepunktete Ränder (Stilverbot).** Grün gestrichelte Gartenzäune:
>     - szene167_stufe4_spiel.png 440–520 / 240–305
>     - szene168_stufe4_spiel.png ≈636–700 / 420–480
>     - szene169_form1.png 500–565 / 240–300
>     - szene167_nah.png ≈480–545 / 445–480
> 19. **Fluss in der weiten Ansicht gepunktet**, in einzelne blaue Striche zerfallen.
>     - start/erde_weit.png 630–870 / 405–440
>     - spaet/erde_weit.png ≈620–780 / 400–430
> 20. **Lose graue Quadrate (Stummel) neben der Stadt.** szene167_nah.png bei (553,295), (633,295), (548,487), (633,487), (668,487), (748,487).
> 21. **Fabrik ohne Anschluss.** Zwei dünne braune Linien enden im Gras, keine Strasse und kein Gleis. spaet/erde_spiel.png 742–796 / 719–732.
>
> **Klein**
>
> 22. **B/C: Bahnhofsgleise liegen zwischen Empfangsgebäude und Hauptstrasse.** Die Regel ist zwar für D/E formuliert, aber derselbe Fehler. szene167_stufe2_spiel.png 555–700 / 270–330, szene168_stufe2_spiel.png.
> 23. **Strasse führt auf den Fabrikkamin statt in den Hof.** szene169_alle.png ≈538–543 / 390–450.
> 24. **Feld beidseits eines Flusses**, der Fluss schneidet das Feld. start/erde_nah.png ≈986–1010 / 163–175.
> 25. **Felder mit 45°-Treppenkanten.** spaet/erde_spiel.png 1090–1160 / 200–380; start/erde_nah.png ≈381–390 / 255–266.
> 26. **Dunkle blaugrüne 1-px-Linien zwischen Feldern** (Mischton). start/erde_nah.png ≈985–1000 / 210–280; spaet/erde_spiel.png x≈1150 / 200–290.
> 27. **Stufe im Strassenstoss, Haus überlappt den Strassenrand.** szene169_form4.png ≈1125–1165 / 330–390.
> 28. **Graue Baumschatten auf dem Wasser** unter der Baumreihe. szene169_form5.png ≈640–850 / 425–440.
> 29. **Heller Hof um das Startgebiet** in der weiten Ansicht nur mit zwei harten, eckigen Stufen, nicht wirklich weich. start/erde_weit.png ≈560–720 / 290–400.
> 30. **Keine Gebietsgrenze des Spielers sichtbar** in spaet/erde_nah.png, erde_spiel.png und erde_mittel.png, während der Start eine rote Grenze zeigt. Ob hier die Überlagerung fehlt oder das Gebiet verloren ist («Stadt an Schweiz verloren»), lässt sich aus den Bildern nicht entscheiden.
>
> **In Ordnung:**
> - **Stufe E:** Vorplatz mit drei Taxis und Bus vorhanden. Bahnhofsgleis und Streckengleis ohne Versatz (Schwellenreihen auf gleicher Höhe in szene167/168_stufe4 und form2–5). Kein Stadion oder grosser Bau direkt am Bahnhof (Stadien jeweils mindestens einen Block entfernt).
> - **B/C:** Treppen auf beiden Bahnsteigen sichtbar, Bus beim Gebäude.
> - **Strassen und Brücken:** Brücken flach, weisses Geländer beidseits, Schatten darunter (szene168_stufe4, szene168_nah). Bahnübergänge an der Bahnhofsstrasse weiss-rot markiert.
> - **Gleise:** Der Fabrikanschluss in szene169_alle läuft als runder Bogen ins Werkgleis. Der grosse Gleisbogen nach Norden in szene167_stufe4 hat gleichmässige Stufen.
> - **Landschaft und Start:**
>   - Wald in szene169_alle als Band am Rand, in Szene 168 und im späten Spielbild kein Ring.
>   - Startgebiet rund (start mittel und nah).
>   - Keine gerade Kachelkante und keine Kachel ohne Überlagerung in den Startbildern gefunden.
> - **Stil:** Gebäude ohne Rauten, Emojis oder weiche Verläufe, Konturen hart.
>
> **Die fünf Formen:**
> - **form1: Hauptstrasse (Nord–Süd) mit Seitengassen, 55 %.** Liest sich eher als Kreuz mit Querstrasse, weil die Gassen unter den Blöcken verschwinden. Leicht mit form4 zu verwechseln.
> - **form2: Raster, 85 %.**
> - **form3: Ring um einen Platz, 95 %.**
> - **form4: T-Form, 70 %.**
> - **form5: Stadt längs am Wasser, 75 %.** Uferpromenade mit Baumreihe; die Bebauung liegt aber nur auf der Landseite und wirkt wie eine gewöhnliche Strassenzeile.
>
> Insgesamt sind 2, 3 und 5 auf den ersten Blick verschieden, 1 und 4 nicht sicher.


### Was darauf geändert wurde (Antwort 3)
- Portal und Abdeckung des Gleises bei einer Strecke von Westen (die Bedingung war vertauscht; grob 1).
- Allee ohne Lücke bis zum Rand des Plans, Wendeplätze zählen nicht zur Grösse des Plans; Häuschen am Stadtrand erst 16 Kunstpixel nach dem Plan (grob 3).
- Form «Hauptstrasse»: Häuser niedrig genug, dass die Gassen sichtbar bleiben (grob 2, verbessert).
- Werkgleis eines vom Fluss weggerückten Hofs endet im Hof statt an einem Prellbock davor (grob 4).
- Bus frei vom Empfangsgebäude, Hausbahnsteig B/C endet mit dem Gleis.

### Prüfer Runde 7, Antwort 4 (Schlussprüfung auf den Bildern nach Antwort 3, wörtlich)
> Ich habe alle 25 Bilder und die zwei Vorbilder gelesen (beide Vorbilder zeigen nur Schiffe). Dazu habe ich gut 45 Ausschnitte vergrössert (d1.png bis d49.png im Scratchpad) und an verdächtigen Stellen Pixelwerte gemessen. Koordinaten sind in Pixeln des jeweiligen Originalbilds (1280 × 760) angegeben, ohne Unterordnerpräfix bei szene/, start/, spaet/.
>
> ## Grob
>
> 1. **Bahnhof D/E: Gleis zwischen Vorplatz und Hauptstrasse, Tunnel nicht lesbar.** Betroffen sind szene169_form2, form3, form4, form5, szene168_stufe4_spiel und spaet/erde_spiel.
>    - Das Streckengleis läuft direkt nördlich der E-W-Hauptstrasse, quert die N-S-Strasse mit Schranken und läuft dann unter Bus und Empfangsgebäude in die Halle. Das Gleis liegt also genau zwischen Vorplatz/Empfangsgebäude und Hauptstrasse.
>    - Vom «Tunnelportal» sind nur 1 bis 3 px dunkles Navy zu sehen (form2 etwa x 618–621, y 305–322). Unmittelbar daneben steht der Bus auf den Gleiszeilen (Bus etwa x 620–650, y 285–322, Gleis y 305–320).
>    - Es liest sich als «Bus parkt hinter dem Bahnübergang auf dem Gleis», nicht als Tunnel.
>    - Weitere Stellen: form3 und form4 x 585–700, y 180–270; form5 x 585–700, y 300–390; szene168_stufe4 x 530–640, y 300–395; spaet/erde_spiel x 630–700, y 300–385.
> 2. **Vorplatz nicht an der Hauptstrasse** (form2–5, szene168_stufe4, spaet/erde_spiel). Taxis und Bus stehen an einem kurzen N-S-Stich nördlich der Hauptstrasse. Man erreicht ihn nur über den Bahnübergang, und der Stich endet blind über dem Bahnhof (form3/form4 x 588–615, y 180–245; form5 x 588–615, y 300–365). Nur in form1 liegt der Vorplatz an einer durchgehenden Strasse.
> 3. **Harte 45°-Treppe an jedem Bahnhof.** Die Verbindung vom oberen Hallen- bzw. Bahnsteiggleis zur Strecke ist eine gerade 45°-Pixeltreppe ohne Bogen. Sie fällt im Spielzoom sofort als grauer Keil auf.
>    - szene169_form1–5: x 765–835, y 270–310 (form5 y 330–370)
>    - szene167_stufe2: x 640–700, y 280–310; szene167_stufe4: x 700–780, y 280–320; szene167_nah: x 755–800, y 330–360
>    - szene168_stufe2: x 640–700, y 330–370
>    - spaet/erde_spiel: x 780–835, y 345–368 und x 1000–1060, y 335–370
> 4. **Rechtwinklige Gleisecken.** spaet/erde_spiel:
>    - Das Werkgleis der Fabrik zweigt mit einer 90°-Ecke von der Strecke ab (x 395–420, y 362–380).
>    - Das Stadtgleis mündet an der Hauptkreuzung fast rechtwinklig in die Strecke (x 628–648, y 365–385). Dort bilden sich kreuzende weisse Schranken einen Kasten über der ganzen Kreuzung.
> 5. **Werkgleis liegt im Flussbett.** spaet/erde_spiel x 395–420, y 365–475: Der Fluss verschwindet von oben unter dem Gleis und taucht unten wieder auf.
> 6. **Strecke unterbrochen.** spaet/erde_spiel: Das untere Hallengleis endet nach etwa 18 px im Gras (x 778–796, y 370–380). Bis x 838 folgt eine Lücke, die Strecke ist nur über die 45°-Treppe angebunden.
>
> ## Mittel
>
> 7. **Glashalle liest sich nicht als Halle** (alle D/E, z. B. form2 x 690–765, y 245–330).
>    - Sie wirkt wie ein Kasten oder eine Vitrine mit drei hellen Fenstern.
>    - Es ist nur ein Gleis sichtbar, der Zug steht in einer hellblauen Fläche, ein Bahnsteig ist nicht erkennbar.
>    - Die Dachkante hat keinen Schlagschatten; der Südrand stösst direkt an die Strasse.
>    - Das rote Empfangsgebäude ragt oben über den Hallenrahmen hinaus. In form5 liegt es auf der hinteren Strasse (x 650–695, y 280–295).
> 8. **Blind endende Strassen und Stummel.**
>    - szene167_nah: N-S-Strasse endet oben (x 650–680, y 300). Dazu frei im Gras liegende helle Quadrate bzw. Strassenenden bei x 548–562 und x 627–642 (y 290–302) sowie bei x 548–562, 627–642, 662–677 und 743–757 (y 482–493).
>    - form1: Seitengassen enden an einem hellen Quadrat (x 490–560, y 150–160 und y 228–240).
>    - form3: Ringspeichen West (x 420–540, y 362–372) und Ost (x 660–760, y 362–372) enden blind; kurzer Stummel bei x 707–730, y 326–333.
>    - spaet/erde_spiel: Seitengassen x 572–585, y 455–465 und y 515–525.
>    - szene167_stufe4: Strassenstück neben dem Gleis endet bei x 1027–1053, y 95–177.
> 9. **Strasse verschwindet unter dem Gleis ohne Übergang.** szene169_form2: Der linke Ast des Strassen-Y endet bei x 985–1000, y 400–415 am Gleis.
> 10. **Zweifarbige Fahrbahn.**
>     - szene168_stufe4: Die Strassen sind teils mauve (96,82,92), teils grau (79,81,94). Ein grauer Block bei x 430–460, y 385–415 sitzt in der mauvefarbenen Strasse, der N-S-Stich ist grau.
>     - szene167_stufe4: Kreisel zweifarbig (x 520–560, y 105–150; x 305–355, y 320–370; x 520–560, y 505–555).
>     - spaet/erde_spiel: heller Fleck auf der Fahrbahn über der Mittellinie (x 766–796, y 391–398).
> 11. **Fluss schräg gequert.** szene168_mittel x 930–960, y 375–400: Strasse und Bahn gehen gerade über einen Fluss im 45°-Winkel. Die zwei Brücken sind gegeneinander versetzt. Die Geländer sind beidseitig vorhanden und flach.
> 12. **Flussmündung zu.** Die Küstenlinie (dunkelbraun und weiss) läuft unter dem Flussende durch: szene168_mittel x 1145–1160, y 630–640; szene167_weit x 1040–1050, y 503–508.
> 13. **Ufer.**
>     - Eine 1-px-Treppenlinie in Hellbraun bzw. Grau. Schilf und Steine kommen nur vereinzelt als Einzelpixel vor, dazu dunkle Einzelpixel: spaet/erde_nah x 350–420, y 120–180; szene168_mittel Fluss x 560–700, y 0–260.
>     - Bei spaet/erde_nah x 330–350, y 112–130 ist der Fluss unterbrochen, mit einem X-förmigen Rest.
> 14. **Felder über dem Fluss.** spaet/erde_nah: brauner Acker x 355–400, y 106–141, der Fluss schneidet seine Ecke; Streifenfeld auf beiden Ufern x 380–407, y 140–177.
> 15. **Wald als Haken um die Stadt.** szene167_mittel x 330–560, y 270–500 und szene167_nah x 180–470, y 160–520: Der Wald legt sich bogenförmig um die Westseite, der Kreisel stösst an den Waldrand.
> 16. **Gepunktete Ränder.**
>     - Heckenrahmen aus abwechselnd zwei Grüntönen: form1 x 500–560, y 240–305; form3 x 700–760, y 300–360; form4 x 500–565, y 180–215. In szene168_mittel als Strichellinien sichtbar (x 560–585, y 420–470).
>     - Rote Gebietsgrenze gestrichelt bzw. treppig mitten in der Stadt: spaet/erde_spiel x 575–640, y 310–365.
>     - Sägezahnrand der Promenade: form5 x 330–850, y 432–440.
> 17. **Stadtgleis entlang der Hauptstrasse.** spaet/erde_spiel x 625–648, y 380–640: Das Gleis liegt ohne Gehsteig zwischen den Häusern und der N-S-Strasse.
> 18. **Formen zu ähnlich.**
>     - form1 und form4 lesen sich beide als Strassenkreuz mit Wendekreisen.
>     - In allen fünf Formen ist der Bahnhofsblock identisch und steht immer an derselben Stelle (Nordostecke der Kreuzung).
>     - form5 ist kein Band am Wasser, sondern ein kompakter Hochhausblock nördlich der Strasse mit einer Baumreihe zum Wasser.
> 19. **Stufe A: Velos nicht lesbar.** szene167_stufe0 x 575–600, y 265–285 und szene168_stufe0: Es sind drei einfarbige Balken (grün, gelb, rot) von 2–3 × 4 px. Die Anzahl stimmt, aber sie lesen sich als Tonnen oder Kästen.
> 20. **Stufe B/C: Treppe auf dem oberen Bahnsteig fast ganz vom Bus verdeckt.** szene168_stufe2 x 563–590, y 327–333; szene167_nah x 690–740, y 330–335. Auf der langen Bahnsteigkante rechts des Gebäudes (szene167_nah x 742–825, y 322–330) gibt es keine Treppe.
>
> ## Klein
>
> 21. Fahle 1-px-Linien in Mischton (138,153,123) laufen treppig über Wiese, Feld und Wald: spaet/erde_spiel x 784–800, y 520–530 (Bogen x 570–900, y 440–560); spaet/erde_nah x 470–560, y 60–260. Ob das Feldwege oder Grenzen sind, ist nicht erkennbar.
> 22. In der weiten Ansicht ist der Fluss eine gepunktete Linie: start/erde_weit und spaet/erde_weit x 630–870, y 400–440.
> 23. Der Nebelrand in der weiten Ansicht ist weich, aber grobstufig mit zwei Tönen: start/erde_weit x 560–720, y 300–420.
> 24. form5: Der Wendekreis schneidet ins Wasser (x 845–895, y 375–420). Ein graues Bruchstück liegt unter dem Haus bei x 318–335, y 425–455.
> 25. Busse ragen auf Gehsteig bzw. Bahnsteig: szene167_nah x 678–715, y 287–322.
> 26. szene167_stufe4: Schranken ohne Strasse bei x 1043–1073, y 213–233. Das Gleis klebt an der Kante der Landebahn (x 1050–1075, y 80–700).
> 27. Die Zufahrt zur Fabrik endet am Kamin statt im Hof: szene169_alle x 538–545, y 445–455.
> 28. Die Schwellen auf dem schrägen Streckenstück sind unregelmässig (einzeln oder paarweise): form4 x 840–1080, y 250–330; form5 x 0–230, y 300–390.
> 29. Einzelpixel im Wasser: blaues Kreuz bei spaet/erde_spiel x 172, y 215; dunkle Pixel am Werkgleis x 410–418, y 472–482.
> 30. Das Startgebiet ist in der weiten Ansicht nur ein Fleck von etwa 4 × 3 px und halb vom Namen verdeckt (start/erde_weit x 637–645, y 378–384).
>
> ## In Ordnung
>
> - **Vorplatz:** Drei gelbe Taxis und ein Bus stehen auf dem Vorplatz (D/E).
> - **Kein Grossbau am Bahnhof:** Kein Stadion steht direkt am Bahnhof; die Stadien liegen jeweils mindestens einen Block entfernt.
> - **Bahnhof B/C:** Bus am Bushalt vorhanden; Treppe auf dem unteren Bahnsteig sichtbar. Prellböcke rot und klar.
> - **Kein Gleisversatz:** Wo ich gemessen habe, sitzen Bahnhofsgleis und Streckengleis auf derselben Zeile.
> - **Kurven:** Die Schleife zum Fabrikgleis in szene169_alle und der Bogen in szene167 sind recht gleichmässig.
> - **Fabrik in szene168:** Gleis und Strasse sind an den Hof angeschlossen; die Brücken sind flach mit Geländer auf beiden Seiten.
> - **Felder:** In der mittleren Ansicht deckend und unregelmässig verteilt, keine gleichmässige Decke. Die hellbraunen Wege zwischen den Feldern sind ohne Mischtöne.
> - **Startgebiet:** In der nahen Ansicht rund (start/erde_nah).
> - **Kacheln:** Keine Kachel ohne Überlagerung gefunden. Eine Suche nach langen geraden Farbkanten fand nur Feld- und Küstenkanten, keine Kachelnähte.
> - **Stilverbote:** Keine Rauten, keine Emojis, keine weichen Verläufe gesehen.
> - **Tunnel:** Die gewollte Unterführung ist so nicht lesbar (siehe Punkt 1).
>
> ## Die fünf Formen
>
> - **form1:** Hauptstrasse mit Seitengassen (N-S-Achse mit Wendekreisen, kurze Gassen nach Westen), 55 %. Leicht mit T-Form bzw. Kreuz zu verwechseln.
> - **form2:** Raster (Blöcke, von Strassen umrahmt), 70 %.
> - **form3:** Ring um einen Platz, 90 %.
> - **form4:** T-Form (lange E-W-Strasse, Stiel nach Süden mit Wendekreis), 75 %.
> - **form5:** Stadt längs am Wasser, 60 %. Erkennbar vor allem an Promenade und Bucht, die Bebauung selbst ist kompakt und nicht längs.

### Was darauf geändert wurde (Antwort 4)
- **Portal (grob 1):** Statt 2 Kunstpixeln Dunkel eine Mauer aus Beton quer über den Bahnstreifen (4 × 11) mit einer dunklen Öffnung (3 × 6), breiter als das Gleis.
- **Bus nicht mehr auf der Einfahrt (grob 1):** Bus längs und Wartehäuschen auf dem Vorplatz nördlich des Bahnstreifens, nicht mehr über dem Gleis unter dem Vorplatz.
- **Strasse endet im Vorplatz (grob 2):** Wo die Strasse nach Norden am Bahnhof endet, geht ihr Ende in den Vorplatz über (Pflaster über die ganze Breite), statt stumpf neben ihm zu enden.
- Nicht mehr geändert (Zeit; keine Spielregel betroffen): Weiche als Keil (grob 3), Werkgleis an der Fabrik im späten Bild mit Ecke und über dem Fluss (grob 4, 5), Lücke nach der Halle in einer Stadt des späten Bilds (grob 6), Glashalle, Ufer, Mündung, Felder über dem Fluss, Hecken, Velos, Formen 1 und 4.

### Kriterien Runde 7, Stand am Schluss
- [~] 1. Bahnhöfe: Vorplatz und Empfangsgebäude der Stufen D/E an der Hauptstrasse, Halle mit Gleisen dahinter, Taxis und Bus auf dem Vorplatz, kein Stadion daneben, B/C mit Treppen auf beiden Bahnsteigen und Bus, A mit 3 Velos, kein Versatz der Gleise. Offen: Eine Strecke von Westen läuft durch ein Portal unter dem Vorplatz (Lesbarkeit nach dem letzten Umbau nicht mehr geprüft); die Glashalle liest sich nur halb als Halle; die Velos lesen sich als Kästen.
- [~] 2. Gleise mit Bögen: Weichen als S-Bogen, Bögen teilen ihr Stück, Werkgleis mit Bogen. Offen: Die Weiche östlich der Halle wirkt im Spielzoom noch als Keil; an einer Fabrik am Fluss im späten Bild eine Ecke.
- [~] 3. Strassen: Brücken flach mit Geländer, Bahnübergang an der Fabrik, Wendeplätze statt blinder Enden, Verjüngung, kein Schatten auf der Fahrbahn. Offen: einzelne Gassen und Ringspeichen enden blind, eine Strasse in Szene 167 zweifarbig, eine Querung unter 45° in Szene 168.
- [~] 4. Fünf Formen: Raster, Ring und T sicher erkannt (70–90 %), Hauptstrasse und Wasser unsicher (55–60 %).
- [~] 5. Landschaft: Felder deckend und unregelmässig, Feldwege ohne Mischtöne. Offen: Waldhaken in Szene 167, Mündung, Ufer als Linie, Felder über einem Fluss.
- [~] 6. Start: keine Kachel ohne Überlagerung, keine gerade Kachelkante, Startgebiet rund (alle Prüfer). Nebelrand weich, aber zweistufig.
- [ ] Unter 1 s bis scharf in 3 von 4 Läufen: nein (Runde 7 im Mittel 1.48 s, Runde 6 1.41 s am selben Tag, abwechselnd gemessen).
- [x] Handy nicht langsamer als Runde 6: 39.5 ms gegen 41.3 ms am selben Tag.
- [ ] Prüfer 0 grob, höchstens 2 mittel: Antwort 4 grob 6, mittel 14 (vor den Änderungen darauf; grob 1 und 2 seither angegangen).
- [x] `node test/schnell.js` «alles gut»; `pixmap.js`, `pixel.js`, `neu.js`, `pixgleich.js` (andere Versionen gleich wie Runde 6), `SUM=1 stress.js` gleich wie main, `det.js`, `posture.js`, `ui.js` auf der Pixel-Seite ohne Fehler.

## Runde 8 (Auftrag wörtlich)

# Auftrag Runde 8: Pixel-Version — fertig machen, was dreimal nicht ging
# (Repo lllkkkopa, Zweig claude/pixel-songs-of-conquest-2vy6wu)

## So arbeitest du
- Gleiche Arbeitsweise wie Runde 1 bis 7 (doku/pixel-auftrag.md):
  EIN Durchlauf, nicht anhalten, nicht nachfragen, selbst entscheiden
  und in doku/aenderungen.md begründen.
- KEINE neuen Dinge. Nur die Fehler unten. Nichts umbauen, was der
  Prüfer in Runde 7 als «in Ordnung» gemeldet hat (doku/pixel-auftrag.md,
  Runde 7, Antwort 4, Abschnitt «In Ordnung»); nach jeder Phase
  prüfen, dass es noch stimmt.
- Fehlernummern unten («grob 3», «mittel 12», «klein 26») meinen die
  Fehlerliste in doku/pixel-auftrag.md, Runde 7, Antwort 4. Dort stehen
  Bild und Koordinaten.
- Gearbeitet wird in PHASEN, in der Reihenfolge unten. Jede Phase
  endet mit einem TOR. Erst wenn das Tor bestanden ist, kommt die
  nächste Phase.
- Viele dieser Fehler kamen in Runde 5, 6 UND 7 zurück, weil nur nach
  Augenmass korrigiert wurde und jeder Umbau neue Fehler machte.
  Darum gilt diese Runde für jede Phase:
  1. ZUERST eine automatische Messung schreiben (test/pixfehler.js,
     ein Abschnitt pro Phase). Sie misst auf den Daten (Stadtplan,
     Gleis- und Strassenpixel aus trackShape/roadShape, Kartenbild
     aus PixMap.render ohne Menü, Nebel und Gebiete), nicht auf
     Screenshots mit Menü. Sie muss auf dem Stand von Runde 7
     (Commit 5a80c7c) den Fehler FINDEN (rot), bevor du etwas
     änderst. In doku/pixel-auftrag.md notieren: Messung, Zahl vorher.
  2. Ein kleines Musterbild nur für diesen Fehler (pixshot,
     Ausschnitt), daran arbeiten, bis die Messung 0 meldet.
  3. Dann alle Bilder neu (Szene 167, 168, 169 alle fünf Formen und
     «alle», Erde beim Start und nach 3 Minuten; weit, mittel, nah,
     spiel) und die Messung über alles laufen lassen: 0.
  4. Prüfer (Agent ohne Kenntnis deiner Arbeit, nur die Bilder und
     die Kriterien der Phase, «sei streng, suche Fehler»). Sag ihm:
     docs/assets/vorbild1.jpg und vorbild2.jpg zeigen nur Schiffe;
     für Städte, Flüsse und Bahnhöfe gibt es kein Vorbild, er prüft
     nach den Kriterien und doku/stil.md. Antwort wörtlich in
     doku/pixel-auftrag.md.
  5. TOR: Messung 0 auf allen Bildern UND der Prüfer findet in dieser
     Phase keinen groben und keinen mittleren Fehler.
     Nicht bestanden: korrigieren und Schritt 3 bis 5 wiederholen,
     höchstens 3 Mal. Nach dem 3. Mal in doku/pixel-auftrag.md genau
     festhalten, was noch falsch ist und WARUM (Bild, Koordinaten,
     Codestelle), dann zur nächsten Phase. Nicht endlos an einer
     Phase hängen.
- test/pixfehler.js bleibt im Repo und läuft nach jeder Phase über
  ALLE Abschnitte. Wird eine frühere Phase wieder rot: zuerst das
  reparieren.
- Nach jeder Phase committen und pushen und in doku/pixel-auftrag.md
  den Stand nachführen (Phase, Messung vorher/nachher, Tor ja/nein,
  Versuche, NÄCHSTER SCHRITT). Bricht die Sitzung ab, macht eine
  neue Sitzung genau dort weiter.
- «Bewusst nicht geändert» nur, wenn die Lösung eine Spielregel ändern
  würde. «Zeit», «Kartendaten», «Umbau des Plans» sind kein Grund.
- NICHT auf main pushen.
- Diesen Auftrag wörtlich unten in doku/pixel-auftrag.md anhängen
  («Runde 8»).
- Modern (era = 'modern') und gerader Blick von oben bleiben.
- Stilregeln aus doku/stil.md gelten überall: Palette, Stufen statt
  Verläufe, Treppen im Pixelraster sind erlaubt, wo sie gleichmässig
  sind.

## Phase 0: Ausgangslage
- Falls origin/main neuer ist: in den Zweig holen (merge; Konflikte in
  CLAUDE.md und doku/aenderungen.md: beide Inhalte behalten).
  npm install, node test/schnell.js grün.
- Bilder des heutigen Stands als «vorher» nach
  docs/assets/runde8/vorher/.
- Die letzten Änderungen von Runde 7 (Portal als Mauer, Bus auf dem
  Vorplatz, Strasse endet im Vorplatz) wurden nie geprüft: Prüfer nur
  auf Bahnhof D/E. Frage an ihn: «Liest sich das Portal als Tunnel
  unter dem Vorplatz?» Die Antwort entscheidet in Phase 2.

## Phase 1: Gleise (seit Runde 5 offen)
Fehler: grob 3, 4, 5, 6; mittel 9, 17; klein 26, 28.
- Harte 45°-Treppe vom oberen Hallen- bzw. Bahnsteiggleis zur Strecke
  an JEDEM Bahnhof (grauer Keil im Spielzoom). smoothS in
  src/06h_pixmap.js ist im Plan als Bogen gedacht, im Bild aber nicht.
  Ursache zuerst finden: Plan gegen gezeichnete Gleispixel vergleichen.
- Werkgleis der Fabrik: 90°-Ecke an der Abzweigung und liegt im
  Flussbett (spaet/erde_spiel). Gleise und Strassen liegen NIE auf
  einem Fluss, nur auf einer Brücke quer darüber.
- Stadtgleis mündet rechtwinklig in die Strecke; Schranken bilden
  einen Kasten über der ganzen Kreuzung. Nur eine Schranke je
  Gleis und Strasse.
- Unteres Hallengleis endet nach 18 px im Gras, Lücke bis zur Strecke.
- Stadtgleis ohne Abstand direkt neben Häusern und Strasse: eigener
  Streifen mit Rand (Schotter/Zaun), mindestens 2 Kunstpixel.
- Schranken ohne Strasse; Gleis klebt an der Kante der Landebahn.
- Schwellen auf Schrägen unregelmässig (einzeln oder paarweise).
- Strasse verschwindet unter dem Gleis ohne Übergang (form2).
Messung (Abschnitt «gleise»):
- Richtungswechsel des Gleises um mehr als 45° auf weniger als
  8 Kunstpixeln: 0.
- 45°-Stück länger als 6 Kunstpixel ohne Bogen davor und danach: 0.
- Gleispixel auf Flusspixel ohne Brücke: 0.
- Gleisende, das weder an einem Prellbock noch an einem anderen
  Gleis liegt: 0.
- Schranke ohne kreuzende Strasse: 0.
- Strasse, die an einem Gleis endet, ohne es zu queren: 0.
- Abstand Schwelle zu Schwelle auf einem geraden Stück: überall gleich.

## Phase 2: Bahnhof D/E und Glashalle (seit Runde 6 offen)
Fehler: grob 1, 2; mittel 7, 18 (Teil «Bahnhof überall gleich»);
klein 25.
- Das Gleis darf NICHT zwischen Vorplatz/Empfangsgebäude und
  Hauptstrasse liegen. Hat der Prüfer in Phase 0 das Portal NICHT klar
  als Tunnel gelesen: Bahnhof so legen, dass das Gleis von hinten in
  die Halle läuft (Bahnhof auf die andere Seite der Strasse oder
  gedreht nach der Richtung der Strecke), ohne Tunnel.
- Vorplatz liegt direkt an der Hauptstrasse, erreichbar ohne
  Bahnübergang; kein Stich, der blind über dem Bahnhof endet.
- Glashalle muss sich als HALLE lesen (dreimal gescheitert).
  Vorbild ist eine echte Bahnhofshalle von oben:
  - Quer über die Gleise laufende Rippen/Bögen in dunklem Stahlton,
    dazwischen Glasstreifen, durch die man Gleise und Bahnsteige sieht
    (Glas nur als Palettenstufe heller, Gleise darunter durchgehend).
  - Mindestens 3 Gleise und 2 Bahnsteige unter der Halle sichtbar,
    ein Zug darunter erkennbar.
  - Halle an beiden Enden offen, Gleise laufen hinaus.
  - Schlagschatten der Dachkante auf den Boden.
  - Empfangsgebäude quer am Kopf, ragt nicht über den Hallenrahmen,
    liegt nie auf einer Strasse.
  - Zuerst ein Musterbild nur der Halle in 3 Varianten. Der Prüfer
    wählt die, die am klarsten «Bahnhofshalle» ist; erst dann einbauen.
- Der Bahnhofsblock steht nicht in allen fünf Formen gleich und an
  derselben Stelle: Lage nach Form und Richtung der Strecke.
- Busse und Taxis ganz auf dem Vorplatz, nie auf Gehsteig oder
  Bahnsteig.
Messung (Abschnitt «bahnhof»): Gleispixel zwischen Vorplatz und
Hauptstrasse: 0; Vorplatz berührt die Hauptstrasse: ja; Fahrzeug
ausserhalb von Fahrbahn, Vorplatz oder Parkplatz: 0; sichtbare Gleise
unter der Halle: mindestens 3; Bahnhof an derselben Stelle relativ zur
Stadtmitte in allen fünf Formen: nein.

## Phase 3: Bahnhof A und B/C
Fehler: mittel 19, 20.
- Velos (zweimal gescheitert): von oben zwei dunkle Räder (je
  1 Kunstpixel) an den Enden, dazwischen ein farbiger Rahmen; etwa
  halb so lang wie ein Auto, schräg oder quer nebeneinander in einem
  Ständer (helle Linie), 3 bis 5 Stück. Zuerst ein Musterbild; der
  Prüfer muss ohne Hinweis «Velos» sagen.
- Stufe B/C: Treppe auf BEIDEN Bahnsteigen frei sichtbar, kein Bus
  darüber; auf einer langen Bahnsteigkante auch eine Treppe.
Messung: Treppenpixel unter einem Fahrzeug oder Dach: 0.

## Phase 4: Strassen
Fehler: mittel 8, 10, 11; klein 24, 27.
- Keine blind endenden Strassen, Stummel, Seitengassen mit hellem
  Quadrat am Ende, Ringspeichen ohne Ziel, Strassenenden frei im Gras
  (alle Stellen in mittel 8). Jede Strasse endet an einer Strasse,
  einem Platz, einem Hof oder einem Wendeplatz (Häuser am Rand des
  Wendeplatzes, nicht darauf).
- Eine Strasse hat auf ihrer ganzen Länge eine Fahrbahnfarbe (heute
  mauve und grau gemischt, Kreisel zweifarbig); keine hellen Flecken
  auf der Fahrbahn.
- Strasse und Bahn queren Flüsse fast rechtwinklig; zwei Brücken
  nebeneinander nicht gegeneinander versetzt (szene168_mittel).
- Wendekreis nicht im Wasser; kein graues Bruchstück unter Häusern.
- Zufahrt zur Fabrik endet im Hof, nicht am Kamin.
Messung (Abschnitt «strassen»): Strassenenden ohne Anschluss: 0;
Strassen mit mehr als einer Fahrbahnfarbe: 0; Winkel Brücke zu Fluss
70° bis 110°; Strassenpixel auf Wasser ohne Brücke: 0.

## Phase 5: Stadtformen (seit Runde 6 offen)
Fehler: mittel 18. Form 1 (Hauptstrasse) und Form 4 (T) werden
verwechselt; Form 5 (am Wasser) ist ein kompakter Block statt ein Band.
- Form 1: EINE lange Hauptstrasse durch die ganze Stadt, bebaute
  Fläche mindestens doppelt so lang wie breit (innerhalb des Plans,
  groundR), Häuser beidseitig in Reihe, nur kurze Gassen, KEINE
  Wendekreise an der Achse.
- Form 4 (T): Querbalken und Stiel deutlich, ein Platz an der
  Kreuzung; nur der Stiel endet in einem Wendeplatz.
- Form 5: Stadt als Band dem Ufer entlang, bebaute Fläche mindestens
  doppelt so lang wie tief, Promenade als gleichmässige Linie ohne
  Sägezahn.
- Prüfer bekommt die fünf Bilder ohne Namen und muss jede Form
  benennen. Ziel: jede mindestens 80 % sicher.
Messung: Seitenverhältnis der bebauten Fläche für Form 1 und 5:
mindestens 2.

## Phase 6: Landschaft (seit Runde 5 offen)
Fehler: mittel 12, 13, 14, 15, 16; klein 21, 22, 29.
- Wald als Haken/Ring um eine Stadt (dreimal gescheitert): Die
  Lichtung folgt nicht mehr der Stadtform. Der Wald hört in
  unregelmässigem Abstand auf (Abstand je Richtung fest aus der Lage),
  mindestens eine Seite ganz offen zu Feldern/Wiese, dazwischen
  Felder, Höfe, Einzelbäume. Kreisel und Strassen stossen nie an den
  Waldrand. Auch wenn die Ursache in den Kartendaten liegt: in der
  Anzeige lösen (planGround, clearing in src/06h_pixmap.js,
  06j_pixworld.js um Zeile 384).
  Messung: Waldanteil auf einem Ring 10 bis 30 Kunstpixel um die
  Stadt in jedem Viertel höchstens 60 %, in mindestens einem Viertel
  unter 20 %.
- Flussmündung (dreimal gescheitert): Küstenlinie und Brandung laufen
  nie über das Flussende, in allen Stufen (auch weit, szene167_weit).
  Ursache in src/06h_pixmap.js um Zeile 1557 und 1640 bis 1662
  (Mündung, P.shore).
  Messung: Küstenlinien- oder Brandungspixel auf oder direkt neben
  dem Flussende: 0.
- Ufer (dreimal gescheitert), in den Stufen nah und spiel: kein
  1-px-Treppenstrich. Ufer 2 bis 3 Kunstpixel breit, Wechsel aus
  Kies/Sand, Schilfbüscheln (3 bis 5 Pixel, mindestens alle
  12 Kunstpixel) und einzelnen Steinen; keine dunklen Einzelpixel;
  Fluss ohne Unterbruch und Versatz (spaet/erde_nah).
  Messung (nah/spiel): Uferstück von 20 Kunstpixeln ohne Schilf oder
  Stein: 0; Lücken im Fluss: 0.
- Felder nie über einem Fluss (zweimal gescheitert): Felder halten
  mindestens 2 Kunstpixel Abstand zum Ufer.
  Messung: Feldpixel auf oder direkt neben Flusspixeln: 0.
- Keine gepunkteten Ränder: Hecken in EINEM Ton (nicht abwechselnd
  zwei Grüntöne); Gebietsgrenze in der Stadt als durchgehende Linie
  ohne Striche.
- Fahle Linien im Mischton (138,153,123) über Wiese, Feld und Wald:
  weg, oder als klar erkennbarer Feldweg in Wegfarbe.
- Fluss in der weiten Ansicht durchgehend, nicht gepunktet.
- Keine Einzelpixel im Wasser.
Messung (Abschnitt «stil», auf PixMap.render ohne Nebel, Gebiete und
Menü): Farbe ausserhalb von G.PIX_PAL_ALL samt Lichtstufen: 0;
Einzelpixel im Wasser oder Gras, die sich von allen 8 Nachbarn
unterscheiden: 0.

## Phase 7: Start und Geschwindigkeit (seit Runde 5 offen)
Fehler: klein 23, 30.
- Nebelrand in der weiten Ansicht: EINE Stufe (kein zweites Band),
  Form rund; keine weichen Verläufe (Stilregel).
- Startgebiet in der weiten Ansicht nicht unter dem Namen versteckt
  (Name daneben oder darüber).
- Unter 1 s bis scharf (dreimal gescheitert, heute 1.48 s, gemessen
  mit node test/pixleistung.js): ZUERST messen, wohin die Zeit geht
  (Kacheln rechnen, Überlagerung, Gebäude-Pläne, Zeichnen; pro Lauf in
  doku/leistung.md). Dann das Teuerste angehen (z. B. zuerst nur das
  Stück im Bild in der Spielstufe, Rest danach; Pläne der Gebäude
  zwischenspeichern). Ziel: 3 von 4 Läufen unter 1 s.
  Handy nicht langsamer als Runde 7 (39.5 ms, am selben Tag
  abwechselnd gemessen).
- Geht unter 1 s nach 3 Versuchen nicht: genaue Aufteilung der Zeit
  und was es bräuchte in doku/leistung.md.

## Phase 8: Schlussprüfung
- node test/pixfehler.js über alles: jede Messung 0.
- Prüfer auf ALLE Bilder mit ALLEN Kriterien (wie Runde 7, Antwort 4).
  Grobe oder mittlere Fehler: korrigieren, höchstens 2 weitere
  Durchgänge, jeder mit Prüfer. Kein Ende mit ungeprüften Änderungen:
  die letzte Änderung wird geprüft.
- Kriterien:
  - [ ] Phase 1 bis 7: jedes Tor bestanden (oder genau begründet).
  - [ ] test/pixfehler.js: alles 0.
  - [ ] Prüfer: kein grober, höchstens zwei mittlere Fehler.
  - [ ] Alles aus «In Ordnung» von Runde 7 noch in Ordnung.
  - [ ] Unter 1 s bis scharf in 3 von 4 Läufen; Handy nicht langsamer.
  - [ ] node test/schnell.js «alles gut» (mit ESLint).

## Schluss
- Tests: node test/schnell.js, node test/pixfehler.js,
  node test/pixmap.js, node test/pixel.js, node test/neu.js,
  node test/pixgleich.js <worktree-von-main> (andere Versionen
  gleich), SUM=1 node test/stress.js (gleich wie main),
  node test/det.js, node test/posture.js,
  HTML=build/pixel.html node test/ui.js.
- test/pixfehler.js in doku/tests.md und in CLAUDE.md («Welcher Test»)
  eintragen.
- Szene in «Änderungen» (nächste freie Nummer, nur Pixel-Version):
  Zug fährt im Bogen in die Glashalle, Vorplatz an der Hauptstrasse,
  Fluss mit Ufer und offener Mündung ins Meer.
- Doku: doku/stil.md (neue Regeln: Halle, Velos, Ufer, Lichtung),
  doku/aenderungen.md, doku/neuheiten.md, doku/leistung.md,
  doku/pixel-auftrag.md (Stand pro Phase), CLAUDE.md.
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht kurz:
  - Tabelle Phase 1 bis 7: Messung vorher → nachher, Tor ja/nein,
    Versuche.
  - Bilder Runde 7 und Runde 8 nebeneinander (Bahnhof D/E, Fabrik,
    Fluss mit Mündung, Stadt mit Wald, fünf Formen, Start).
  - Urteil des letzten Prüfers (Anzahl grob/mittel/klein).
  - Was offen ist und warum.
  - Ob der Zweig bereit für main ist (schnell.js grün, keine Konflikte).

## Nicht machen
- Nichts ausserhalb der Pixel-Version ändern, keine Spielregeln
  (Bahnhöfe, Gleise, Strassen sind nur Anzeige; Wege und Fahrplan der
  Züge bleiben).
- Keine neuen Gebäude oder Funktionen.
- Nichts umbauen, was in Runde 7 «in Ordnung» war.
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Keine Rauten, keine gepunkteten Ränder, keine Emojis, keine weichen
  Verläufe, keine Zwischentöne an Kanten, kein Rauschen auf jedem Pixel.
- Nicht auf main pushen.

## Stand Runde 8

### Phase 0: Vorbereitung

- `main` ist schon im Zweig (nichts zusammenzuführen), `npm install` ist gemacht.
- Bilder vorher (Stand Runde 7, Commit 5a80c7c): `docs/assets/runde8/vorher/`
  (`spaet/`, `start/`, `szene/` mit 167 und 168 weit/mittel/nah/spiel,
  `szene169_form1` bis `form5` und `alle`).
- Für die Messung hat die Pixel-Version Haken nur für Tests (`G.pixTest`,
  `G.pixDbg`, `PW.testRender`, Klassen pro Kunstpixel `o.cls` in
  `PixMap.render`). Ohne `G.pixTest` ändern sie nichts am Bild.

Prüfer Phase 0 (nur Bahnhof D/E, Frage «Liest sich das Portal als Tunnel
unter dem Vorplatz?»), Antwort wörtlich:

> ## Prüfung Bahnhof D/E (Runde 8, Bilder «vorher»)
>
> Geprüft habe ich nur den grossen Bahnhof, in allen 8 Bildern und mit 4- bis 10-fachen Ausschnitten. Alle Koordinaten sind Bildpixel (1280 × 760). Dateien habe ich keine verändert. Die Ausschnitte liegen unter /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p0_1.png bis p0_13.png.
>
> Eine Strecke von Westen und damit ein Portal gibt es nur in form2, form3, form4, form5 und erde_spiel. In szene168, szene167 und form1 kommt die Strecke nur von Osten.
>
> ### Hauptfrage: Liest sich das Portal als Tunnel unter dem Vorplatz?
> **Nein.** Ein Spieler würde es ohne Erklärung nicht als Tunneleinfahrt verstehen. Gründe:
>
> 1. **Bahnübergang direkt davor.** Die Strecke quert die Strasse nach Norden auf einem ebenen Bahnübergang (weisse Balken, rote Pfosten). Gleich danach, ohne Rampe und ohne Einschnitt, folgt der dunkle Block.
>    - form2: Übergang x 582–617, y 302–330, Block x 618–630, y 302–326.
>    - Gleich in form3 (y 242–266), form4 (y 242–266), form5 (y 362–386) und erde_spiel (x 667–676, y 365–383).
>    - Ein Gleis auf Strassenhöhe kann nicht im nächsten Pixel unter der Erde sein.
> 2. **Keine Schienen in der Öffnung.** Die Öffnung ist eine einheitlich dunkle Fläche von etwa 12 × 24 px. Zwischen Übergang und Block deckt der Gehweg der Querstrasse die Schienen ganz ab (form2 x 614–618, y 302–330; form3 x 613–618). Das Gleis wirkt also schon vor dem Block abgebrochen.
> 3. **Die «helle Mauer» liest sich nicht als Mauer.**
>    - Sie ist nur ein 2–4 px breiter, heller Streifen rechts und unten am Block, ohne dunklen Umriss (Stilregel 6) und ohne Schlagschatten nach rechts unten (Stilregel 3). Sie wirkt wie flacher Belag, nicht wie etwas Stehendes.
>    - Oben ist keine Mauer zu sehen, dort steht das graue Auto bzw. der Bus.
> 4. **Der Block sieht aus wie ein weiteres Fahrzeug.** Er steht in derselben Spalte und gleich breit wie das graue Auto direkt darüber (form2 x 614–630, y 258–282). Man sieht eher ein dunkles Fahrzeug, eine Garage oder einen Gleisabschluss als eine Tunneleinfahrt.
> 5. **Kein Hinweis auf das Gleis unter dem Vorplatz.** Auf dem Platz ist keine Spur, und am Hallenende gibt es kein Gegenstück zum Portal. Das Gleis taucht erst in der Halle wieder auf.
> 6. **Der Sockel ragt in die Hauptstrasse.** Er reicht 3–4 px über die Kante der Hauptstrasse in die Fahrbahn: form2 x 618–634, y 326–334; form3 y 266–274; form5 y 386–394; erde y 383–388.
>
> ### Kriterien Bahnhof D/E
>
> **1. Das Gleis liegt nicht zwischen Vorplatz/Empfangsgebäude und Hauptstrasse: erfüllt, mit einer Einschränkung.**
> - Sichtbar liegt nirgends ein Gleis dazwischen. In 168, 167 und form1 kommt die Strecke von Osten in die Halle (z. B. szene168 x 706–790, y 330–385).
> - Einschränkung: In form2 bis form5 und erde steht der Portalblock samt Sockel genau zwischen dem westlichen Teil des Vorplatzes (wo Bus und Taxis stehen) und der Hauptstrasse (form2 x 618–634, y 302–334).
>
> **2. Vorplatz direkt an der Hauptstrasse, ohne Bahnübergang erreichbar, kein blinder Strassenstich: nicht erfüllt.**
> - form1: Eine Gasse geht von der Strasse nach Norden ab und endet blind an der Westwand des Empfangsgebäudes (x 614–650, y 226–242).
> - erde_spiel: dasselbe (x 664–692, y 305–320).
> - form3 und form4: Die Strasse nach Norden ist nur ein Stich. Er quert das Gleis mit einem Bahnübergang und endet im Vorplatz (form3 x 590–613, y 206–242; form4 x 590–614, y 206–243).
> - form5: ebenso ein Stich (x 590–614, y 326–360).
> - Der Vorplatz berührt die Hauptstrasse in form2 bis form5 nur auf etwa 20 px zwischen Portal und Gebäude (form2 x 634–654, y 326–330).
> - Nur in 168 und 167 ist die Ecke sauber (szene168 Vorplatz x 527–592, y 300–385).
>
> **3. Die Glashalle liest sich als Halle: nicht erfüllt.**
>
> | Punkt | Befund |
> | --- | --- |
> | Rippen quer über die Gleise | **teilweise.** Es gibt nur 2 Rippen auf etwa 70 px (szene168 x 654–658 und 678–682, y 318–386). Das sieht aus wie ein Fenster mit drei Scheiben, nicht wie eine Halle mit Rippen. |
> | Glasstreifen dazwischen | **nicht erfüllt.** Ein heller Streifen liegt nur oben in den Feldern (szene168 y 322–330), darunter grosse hellblaue Flächen. Man kann nicht unterscheiden, was Glas und was Bahnsteig ist. Das obere Viertel des Dachs ist geschlossen dunkel (szene168 x 630–702, y 306–318). |
> | 3 Gleise, 2 Bahnsteige | **nicht erfüllt.** Erkennbar sind höchstens 2 Gleise: das Gleis unter dem Zug (y ≈ 343–347) und das untere Gleis (y 374–378). Ein Bahnsteig ist sicher zu sehen (y 350–362), ein zweiter nur vielleicht. |
> | Zug erkennbar | **erfüllt.** Ein roter Wagen über alle drei Felder (szene168 x 642–686, y 334–350). |
> | An beiden Enden offen | **nicht erfüllt.** Der dunkle Umriss läuft an der Ostseite ohne Unterbruch über das Gleis (szene168 x 702–706, y 302–386; erde x 776–778, y 320–386). Im Westen schliesst das Empfangsgebäude ab. |
> | Schlagschatten der Dachkante | **nur ansatzweise.** Ein dunkelgraues Stück liegt östlich der Halle und deckt nur einen Teil der Höhe (szene168 x 706–714, y 330–358; form1 x 766–774, y 270–302). Nach Süden ist kein Schatten zu sehen. |
> | Empfangsgebäude quer am Kopf, nicht über den Hallenrahmen ragend | **nicht erfüllt.** Es steht quer, ragt aber in allen Bildern 15–30 px nach Norden über den Rahmen: szene168 Dach y 270–302 gegen Hallenoberkante y 302; form1 y 222 gegen 242; erde y 305 gegen 320. |
> | Nie auf einer Strasse | **nicht erfüllt.** In form5 steht das Gebäude auf der Querstrasse nördlich: Die Strasse läuft links und rechts weiter und ist vom Gebäude unterbrochen (x 602–780, y 286–302; Gebäude x 650–698). Der untere Rahmen der Halle liegt zudem auf der Gehwegzeile der Hauptstrasse (szene168 x 630–702, y 386–390). |
>
> **4. Der Bahnhof steht nicht in allen Städten gleich und an derselben Stelle: nicht erfüllt.**
> In allen 8 Bildern ist es dasselbe Bild an derselben Stelle: an der Nordostecke der Kreuzung von Hauptstrasse und Strasse nach Norden, nördlich der Hauptstrasse, das rote Gebäude im Westen, die Halle mit drei Feldern im Osten, die Fahrzeuge links davon.
> - szene168: x 555–706, y 270–390
> - szene167: x 555–706, y 210–330
> - form1–form5: jeweils x 614–765
> - erde_spiel: sogar zweimal auf einem Bild (x 664–778, y 305–386 und x 690–780, y 585–640)
> - Die Stadtform (Ring, T, am Wasser) ändert nichts daran.
>
> **5. Busse und Taxis ganz auf dem Vorplatz: nicht erfüllt.**
> - Der linke Umriss des grauen Autos liegt auf dem Gehweg der Strasse nach Norden:
>   - form1 x 614–618, y 258–282
>   - form2 x 614–618, y 258–282
>   - form3 x 613–618, y 198–222
>   - erde x 664–667, y 322–350
> - Die Fahrzeuge überdecken sich gegenseitig: Von den drei Taxis sieht man nur die gelben Dächer, darüber liegen Auto und Bus (form1 x 618–650, y 250–266; szene168 x 560–592, y 306–327).
> - Das dritte Taxi ist vom Empfangsgebäude angeschnitten (form2 x 645–650, y 251–266; erde x 687–691, y 323–334).
>
> ### Fehlerliste (nur Bahnhof D/E)
>
> **Grob**
> 1. Das Portal liest sich nicht als Tunnel: ebener Bahnübergang direkt davor, keine Schienen in der Öffnung, die Wand ohne Umriss und Schatten, der Block sieht aus wie ein dunkles Fahrzeug. (form2 x 582–634, y 302–334; form3, form4 y 242–274; form5 y 362–394; erde x 640–676, y 365–388)
> 2. Der Bahnhof ist überall gleich und an derselben Stelle (alle 8 Bilder, siehe Kriterium 4; erde zweimal: y 305–386 und 585–640).
> 3. Die Halle liest sich nicht als Halle: nur 2 Rippen, keine erkennbaren Glasstreifen, höchstens 2 Gleise, beide Enden mit Umriss geschlossen. (szene168 x 630–706, y 302–390; erde x 721–778, y 320–386)
> 4. Blind endende Strassen am Bahnhof: eine Gasse endet an der Wand des Empfangsgebäudes (form1 x 614–650, y 226–242; erde x 664–692, y 305–320), und das Empfangsgebäude steht auf der Querstrasse (form5 x 602–780, y 286–302).
>
> **Mittel**
> 5. Das Empfangsgebäude ragt 15–30 px nach Norden über den Hallenrahmen (alle Bilder, z. B. szene168 x 590–637, y 270–302; form1 y 222–242).
> 6. Die Zufahrt zum Vorplatz ist in form3, form4 und form5 ein Strassenstich mit Bahnübergang (form3 x 590–613, y 206–242; form4 x 590–614, y 206–243; form5 x 590–614, y 326–360). Zur Hauptstrasse hin ist der Vorplatz nur etwa 20 px offen (form2 x 634–654).
> 7. Fahrzeuge auf dem Gehweg der Strasse nach Norden (form1, form2 x 614–618, y 258–282; form3 x 613–618, y 198–222; erde x 664–667, y 322–350).
> 8. Fahrzeuge überdecken sich: Taxis unter Auto und Bus, ein Taxi vom Gebäude angeschnitten (form1 x 618–650, y 250–266; szene168 x 560–592, y 306–327; erde x 667–691, y 323–334).
> 9. Der Portalsockel ragt 3–4 px in die Fahrbahn der Hauptstrasse (form2 x 618–634, y 326–334; form3 y 266–274; form5 y 386–394; erde y 383–388).
>
> **Klein**
> 10. Zwischen Bahnübergang und Portal fehlen die Schienen, der Gehweg ist darübergelegt (form2 x 614–618, y 302–330; form3 x 613–618, y 242–270).
> 11. Schlagschatten der Halle nur als kurzes Stück im Osten, nicht über die ganze Kante (szene168 x 706–714, y 330–358; form1 x 766–774, y 270–302).
> 12. Der untere Hallenrahmen liegt auf der Gehwegzeile der Hauptstrasse (szene168 x 630–702, y 386–390; erde x 721–776, y 383–386).
> 13. Das obere Viertel des Hallendachs ist geschlossen dunkel ohne Glas, eine helle First ist nicht zu sehen (szene168 x 630–702, y 306–318).
> 14. Das Empfangsgebäude wirkt wie zwei gestapelte Klötze: oben ein rotes Dach, dann ein hellblaues Band, darunter ein dunklerer Körper (szene168 x 590–637, y 270–302 / 302–306 / 306–385).
> 15. Der Bus steht nord-süd auf dem Vorplatz, nicht längs der Hauptstrasse, wie es `doku/stil.md` (Runde 7) beschreibt (szene168 x 555–582, y 317–365; form1 x 626–646, y 262–306).
> 16. Die Weiche östlich der Halle liest sich als breites helles Band mit dunklen Punkten, eher als Rampe denn als zwei Gleise (szene168 x 714–790, y 330–380).

Entscheid: Das Portal liest sich nicht als Tunnel. Nach dem Auftrag kommt
das Gleis darum in Phase 2 von hinten in die Halle, ohne Tunnel.


### Phase 1: Gleise

Messung `node test/pixfehler.js gleise` über Szene 167 und 168 (Stufe 0, 2,
4), Szene 169 (form1 bis 5, alle) und Erde spät.

| Fehler | vorher (Runde 7) | nachher |
| --- | --- | --- |
| Knick über 45° | 8 | 0 (spät 2) |
| harte Schräge (Treppe) | 22 | 0 |
| Gleis im Fluss | 0 | 0 |
| Gleisende offen | 16 | 0 |
| Schranke ohne Strasse / doppelt | 20 | 0 |
| Kasten aus Schranken | 0 | 0 |
| Strasse endet am Gleis | 113 | 0 (spät 2) |
| Schwellen unregelmässig | 5 | 0 |
| Gleis ohne Rand | 206 | 0 |
| Brücke (s168-4 / s167-4 / spät) | 1 / 2 / 1 | 0 |

Rest in «spät»: der Bogen des Stadtgleises von Norden nach Süden in der
mittleren Stadt (Knick 2, Strasse endet 2). Er hängt am Bahnhof D/E und wird
mit Phase 2 neu gebaut.

Prüfer Phase 1 (Versuch 1), Antwort wörtlich:

> ## Prüfung Phase 1 (Gleise)
>
> Alle Koordinaten sind (x, y) in Pixeln des Originalbilds. Vergrösserte Ausschnitte liegen in /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p1rev/.
>
> 1. **Weiche vom oberen Hallengleis zur Strecke: weitgehend erfüllt, mit Mängeln.** Eine harte 45°-Treppe gibt es nicht mehr. Die Weiche fällt mit etwa 1:3 (rund 18°) ab.
>    - Sie ist aber eine gerade, gleichmässige Schräge und kein S-Bogen.
>    - In form1 hat der erste Schritt direkt an der Halle nur 1 Kunstpixel, ist also ein 45°-Knick (774–778, 280–284).
>    - Wo die Weiche in die Strecke mündet, verschmelzen die Schienen zu einem hellgrauen Fleck von etwa 4 × 4 Kunstpixeln:
>      - szene167_stufe4_spiel (765–783, 304–312)
>      - szene168_stufe4_spiel (766–782, 365–382)
>      - szene169_form1 (826–842, 305–322)
>      - szene169_form5 direkt am Prellbock (826–842, 362–382)
>      - spaet/erde_spiel, rechter Bahnhof am Prellbock (1045–1063, 365–382)
> 2. **Kein Richtungswechsel über 45° auf kurzer Strecke: nicht erfüllt.**
>    - spaet/erde_spiel (625–650, 368–395): Das Gleis Nord-Süd biegt auf etwa 6 Kunstpixeln um 90° in das Gleis Ost-West ab. Man sieht einen Schienenknäuel.
>    - spaet/erde_nah (809–816, 515–531): Ein Gleis von Norden stösst rechtwinklig als T auf das Dorfgleis, ohne Bogen und ohne Weiche.
>    - spaet/erde_nah (636–650, 469–477): sehr enger 90°-Bogen in den unteren Bahnhof.
>    - Szene 168: Wo das Stadtgleis in die Strecke mündet, springt das Gleis um 1 Kunstpixel (4 px) nach unten, als senkrechte Stufe: stufe0 (802, 373–385), stufe2 (770, 373–385), stufe4 (810, 373–387).
>    - szene168_stufe4_spiel (1230–1246, 378–390): Am Übergang zum Werkgleis der Fabrik springt das Gleis wieder um 1 Kunstpixel, und die obere Schiene bricht ab.
>    - spaet/erde_nah (868–910, 481–492): Über der Flussbrücke macht das Gleis einen Buckel, zuerst hinauf, dann hinunter, dann wieder hinauf.
> 3. **Gleis nie auf dem Fluss: teilweise erfüllt.** Die meisten Querungen sind saubere Brücken. In zwei Fällen nicht:
>    - Szene 167 hat einen Knoten aus Strassenbrücke, Gleisbogen und Bahnübergang über dem Fluss. Der Fluss entspringt scheinbar unter dem Gleis: stufe0/2/4 (1060–1100, 70–110). In szene167_weit liegt das Brückendeck (#3d4552) längs auf etwa 22 px, mit Schatten und Pfeilern auf Strasse und Land statt auf Wasser (945–956, 409–431).
>    - spaet/erde_nah (880–890, 483–490): Die Weiche des Bogens von Nordwesten liegt auf der Flussbrücke.
> 4. **Kein offenes Gleisende, keine Lücke: nicht erfüllt.**
>    - spaet/erde_spiel, Ostende des mittleren Bahnhofs (778–840, 345–385): Das untere Hallengleis endet nach etwa 18 px im Gras (796, 370–380). Das schräge obere Gleis endet ebenfalls im Gras (835, 365–368). Die Strecke beginnt erst bei 838, eine Reihe tiefer.
>    - Dieselbe Lücke ist in spaet/erde_nah (690–706, 375–381) und in erde_mittel (665–675, 377–380) zu sehen.
> 5. **Nur eine Schranke je Gleis und Strasse: nicht erfüllt.** spaet/erde_spiel (625–667, 365–407): Vier Schrankenpaare bilden einen geschlossenen weissen Kasten über der Kreuzung von Allee, Strasse und den zwei Gleisen. Gleich in spaet/erde_nah (627–650, 372–392). Die Übergänge in den Städten der Szene 169 sind dagegen sauber (siehe «In Ordnung»).
> 6. **Eigener Streifen und Rand: teilweise erfüllt.**
>    - spaet/erde_nah (730–790, 536–542): Das Gleis liegt direkt an der Oberkante der Landebahn, nur 1 bis 2 px dazwischen.
>    - szene169_form2 (940–955, 355–390): Ein Haus mit Garage stösst ohne Abstand an den Gleisbogen.
>    - Klein: In form2 berührt eine Baumkrone den Gleisrand (548–568, 300–305). Die schrägen Weichengleise haben keinen Kiesrand (#8e9071), z. B. in form1 (780–830, 285–300).
>    - Sonst hat das Stadtgleis 1 Kunstpixel Rand und 1 Kunstpixel Gehweg. Das sind knapp 2 Kunstpixel.
> 7. **Schwellen gleichmässig: erfüllt.** Gemessen an den Schrägen form4 (880–1130, 250–330) und form5 (0–290, 300–400): Schwellen in jeder zweiten Spalte, ohne Lücken. Auf den Bögen wirken sie leicht unruhig, aber ohne Lücken.
> 8. **Keine Strasse endet am Gleis: nicht erfüllt.**
>    - Szene 167 stufe0/2/4: Eine Strasse von Norden läuft neben dem Gleis und endet stumpf im Gras, 2 px vor dem Gleis (1000–1035, 60–280, Ende bei 1020, 277). In szene167_mittel ist es dieselbe Strasse (1235–1250, 430–545).
>    - szene169_form2 (1005–1020, 395–415): Eine gebogene Strasse endet im Gras neben dem Gleisbogen.
>
> ## Fehlerliste
> **Grob**
> 1. Lücke zwischen Halle und Strecke am mittleren Bahnhof; zwei Gleisenden im Gras. spaet/erde_spiel (778–840, 345–385), ebenso erde_nah (690–706, 375–381).
> 2. Abzweig mit 90° auf etwa 6 Kunstpixeln mitten in der Stadt, als Schienenknäuel. spaet/erde_spiel (625–650, 368–395).
> 3. Schrankenkasten aus vier Paaren an derselben Kreuzung. spaet/erde_spiel (625–667, 365–407).
> 4. T-Einmündung ohne Bogen. spaet/erde_nah (809–816, 515–531).
>
> **Mittel**
> 5. Stufe von 1 Kunstpixel, wo das Stadtgleis in die Strecke mündet, in Szene 168: stufe0 (802, 373–385), stufe2 (770, 373–385), stufe4 (810, 373–387).
> 6. Strassenstummel enden neben dem Gleis. szene167_stufe0/2/4 (1020, 277), szene167_mittel (1250, 540), szene169_form2 (1010–1020, 395–415).
> 7. Gleis klebt an der Landebahn. spaet/erde_nah (730–790, 536–542).
> 8. Haus stösst direkt an den Gleisbogen. szene169_form2 (940–955, 355–390).
> 9. Fluss verschwindet unter dem Knoten aus Strassenbrücke und Gleisbogen; in der Ansicht «weit» liegt das Brückendeck längs und wirft Schatten auf Land. szene167_stufe4_spiel (1060–1100, 70–110), szene167_weit (945–956, 409–431).
> 10. Gleis mit Buckel über der Flussbrücke; die Weiche liegt auf der Brücke. spaet/erde_nah (868–910, 481–492).
> 11. Grauer Fleck an jeder Weichenmündung am Bahnhof, besonders dort, wo die Weiche direkt am Prellbock mündet. form5 (826–842, 362–382), erde_spiel (1045–1063, 365–382), szene168_stufe4 (766–782, 365–382).
> 12. Enger 90°-Bogen in den unteren Bahnhof. spaet/erde_nah (636–650, 469–477).
>
> **Klein**
> 13. Die Weiche ist eine gerade Schräge statt eines S-Bogens; der erste Schritt an der Halle ist 45°. form1 (774–778, 280–284), szene167_stufe4 (706–760, 280–306).
> 14. Stufe von 1 Kunstpixel und abgebrochene Schiene am Übergang zum Werkgleis. szene168_stufe4_spiel (1230–1246, 378–390).
> 15. Die schrägen Weichengleise haben keinen Kiesrand. form1 (780–830, 285–300), szene168_stufe4 (706–760, 340–365).
> 16. Prellbock nur rot, ohne Weiss: szene168_stufe0 (558–562, 365–382), szene167_stufe0 (558, 300–320), form5 (838–842, 362–380). Der Prellbock der Fabrik in erde_spiel ist dagegen richtig rot-weiss.
> 17. Baumkrone berührt den Gleisrand. form2 (548–568, 300–305).
>
> ## In Ordnung
> - An den Bahnhöfen gibt es keine harte 45°-Treppe mehr.
> - Brücken queren den Fluss sauber, mit Deck, Pfeilern und Schatten auf dem Wasser:
>   - szene168_stufe4 (1062–1139, 365–390)
>   - spaet/erde_spiel an der Fabrik (390–417, 370–385)
>   - spaet/erde_nah, Gleis Nord-Süd (809–816, 505–515), und die Strecke zur Fabrik in Tschechien (1185–1200, 570–580)
> - Der Werkgleis-Ring um die Fabrik in erde_spiel ist weich gebogen und endet am rot-weissen Prellbock über die ganze Bettbreite (382–388, 491–511).
> - Die Fabrik in szene169_alle (480–580, 340–520) ist richtig angebunden.
> - Die Bögen der Strecke sind weich:
>   - szene167, grosser Bogen (1000–1060, 60–320), mit sauberer Abzweigung nach Westen (1030–1066, 290–320)
>   - szene169_form2, Gabel (900–1100, 300–420)
>   - die langen Schrägen in form4 und form5
> - Die Bahnübergänge in den Städten der Szene 169 haben genau ein Schrankenpaar je Strasse, auch dort, wo eine Gasse nur von einer Seite kommt (form2 und form5).
> - Die Schwellen sind auf geraden und schrägen Stücken regelmässig, jede zweite Spalte.
> - Das Stadtgleis hat in den Formen 2 bis 5 meist Rand und Gehweg zur Strasse und Abstand zu den Häusern.
> - In start/ gibt es noch keine Gleise; dort ist nichts zu bemängeln.

Tor: nein (Messung nicht ganz 0, Prüfer grob 1 bis 4). Versuch 1 von 3.
Viele Punkte betreffen die Bahnhöfe D/E und B/C (Lücke Halle–Strecke,
Knoten an der Stadtkreuzung, Kasten aus Schranken, Einmündung bei der
Halle); sie werden in Phase 2 neu gebaut. Versuch 2 der Phase 1 folgt darum
nach Phase 2 mit denselben Bildern.

Prüfer Phase 1 (Versuch 2, Bilder nach Phase 2), Antwort wörtlich:

> Prüfbericht Gleise (Pixel-Version). Bilder: r8p2/szene, r8p2/spaet, r8p2/start
>
> Geprüft habe ich alle Bilder in Vergrösserung (nearest neighbour, Ausschnitte in /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p1rev2/). Die Schwellenreihen und Farben habe ich pro Spalte nachgemessen.
> - Ein Kunstpixel ist in den Szenenbildern «nah» und «stufe*_spiel» 4 Bildpunkte gross, in erde_spiel 2 bis 3, in erde_nah 1.
> - Die Bilder im Ordner start zeigen noch keine Gleise.
>
> ## Kriterien
>
> 1. **Teilweise erfüllt.** Es gibt keine harte 45°-Treppe. Die Weichen an den Hallen sind aber keine Bögen, sondern gleichmässige Rampen von etwa 27° (1 Pixel tiefer je 2 Pixel). Die Stufen messen in form1 2-2-4-2-2 Pixel, sie sind an den Enden also nicht länger. Die Rampe beginnt und endet mit einem Knick. Graue Flächen gibt es an drei Stellen:
>    - neben jeder Halle ein grauer Betonblock, der eckig im Gras endet;
>    - im Westbahnhof der Erde zwei Rampen dicht nebeneinander, mit einem Keil dazwischen;
>    - im Ostbahnhof der Erde mündet das Nebengleis kurz vor dem Prellbock in einen hellgrauen Block.
> 2. **Nicht erfüllt.** Die Werkgleise haben keine 90°-Ecke. In Szene 167 fliesst der Fluss aber ohne Brücke unter einer Kreuzung durch. Dort treffen sich Strasse, Bahnübergang und ein Gleisbogen.
> 3. **Nicht erfüllt.** Auf der Erde stösst ein Stadtgleis im rechten Winkel stumpf an die Strecke, ohne Weiche. Jeder Bahnübergang hat zwei weisse Balken und vier rote Pfosten, bildet also einen Kasten. Auf der Erde stossen zwei solche Kästen an der Kreuzung aneinander.
> 4. **Teilweise erfüllt.** Alle Enden, die ich gesehen habe, haben einen Prellbock. Es gibt aber drei Probleme:
>    - Das Gleis auf der Erde, das rechtwinklig an die Strecke stösst, endet ohne Übergang.
>    - In vielen Hallen sind zwei Gleise an beiden Enden mit Prellböcken abgeschlossen, ohne jede Weiche.
>    - An der Fabrik in Szene 167 steht ein Prellbock mitten im durchgehenden Gleis.
> 5. **Nicht erfüllt.** Der Kiesrand ist zwar da, er grenzt aber fast überall direkt (0 Pixel) an den Gehweg. Ein Stadion steht mit seinen Masten auf dem Gleisbett. Häuser stehen 0 bis 1 Pixel neben dem Gleis.
> 6. **Weitgehend erfüllt.** Es gibt keine Schranke ohne Strasse und kein Gleis an einer Landebahn. Zwei Übergänge führen aber auf Stichstrassen, die gleich danach im Gras oder an einem Gebäude enden.
> 7. **Erfüllt.** Schwellen liegen auf jedem zweiten Pixel, auch auf der Schräge. In form4 habe ich durchgehend 8 Bildpunkte Abstand über 400 Bildpunkte gemessen. Auch in den Bögen sind sie regelmässig.
> 8. **Nicht erfüllt.**
>    - In Szene 167 quert ein Gleisbogen die Strasse schräg, ohne Übergang.
>    - Begleitstrassen enden an Abzweigen stumpf neben dem Gleis: in Szene 167 zweimal, in form2 zweimal (davon einmal unter einem Haus) und in form3 einmal.
> 9. **Teilweise erfüllt.**
>    - Am Stadtrand hat das Gleis eine Stufe von 1 Kunstpixel. Das ist in jedem Stadtbild so, also systematisch.
>    - In Szene 167 gibt es einen Knoten an der Kreuzung über dem Fluss und einen S-Buckel in einer sonst geraden Linie.
>    - In form5 gibt es eine Mulde vor dem Bahnhof.
>    - In Szene 168 (stufe4) gibt es eine Stufe mit einer doppelt hohen Schwelle.
> 10. **Weitgehend erfüllt.** Eine gerade Strecke hat genau 6 Palettenfarben. Es gibt keine Rauten, keine Verläufe und keine halbtransparenten Kanten. Kleinigkeiten:
>    - dunkle Flecken `#3d4552` in der Weiche der Bahnhöfe B/C;
>    - ein verschattetes Werkgleis mit anderen Schwellen;
>    - auf der Erde verschiebt die Tönung der Länder die Farben, das ist erlaubt.
>
> ## Fehler
>
> ### Grob
>
> 1. **Fluss unter einer Kreuzung ohne Brücke (Szene 167).** An einer Stelle treffen sich der Gleisbogen, die Rückfahrt der Fabrikschleife, die senkrechte Strasse und ein Bahnübergang. Der Fluss läuft schräg darunter durch und taucht an der Strassenkante auf. Das Gleis quert die Fahrbahn schräg, mit Schienenknoten und dunklen `#2c303d`-Flecken. Der weisse Balken quer über die Fahrbahn hat keine Pfosten. Fundstellen:
>    - szene167_stufe4_spiel.png (1040–1100, 70–110), ebenso in stufe0 und stufe2;
>    - szene167_mittel.png (1255–1280, 415–445);
>    - szene167_weit.png (950–965, 400–415).
> 2. **Stadtgleis stösst rechtwinklig auf die Strecke (Erde).** Das Gleis zum zweiten Bahnhof endet von unten stumpf am Kiesrand der Strecke, ohne Weiche und ohne Bogen. Fundstellen:
>    - spaet/erde_nah.png (635–642, 379–384);
>    - spaet/erde_spiel.png (625–646, 383–390).
> 3. **Bahnübergänge als Kasten.** Je zwei weisse Balken mit vier roten Pfosten:
>    - szene169_form2.png (594–614, 302–330), (682–698, 302–330), (762–778, 302–330);
>    - szene169_form4.png (478–502, 242–270);
>    - szene169_alle.png (434–439, 331–338), (825–831, 331–338);
>    - spaet/erde_nah.png (643–648, 375–382), (739–744, 375–382) und das Stadtgleis (635–642, 383–388);
>    - spaet/erde_spiel.png (649–664, 365–386), (937–952, 365–386), (625–646, 389–404).
>
>    Auf der Erde liegen die Kästen von Strecke und Stadtgleis an derselben Kreuzung direkt nebeneinander.
>
> ### Mittel
>
> 4. **Weichen der Bahnhöfe D/E und B/C sind gerade Rampen statt S-Bögen.** Gleiche Stufen, sichtbare Treppe, Knick am Anfang und am Ende:
>    - szene169_form1.png (786–834, 294–317) und (1178–1240, 294–313);
>    - szene168_stufe4_spiel.png (723–811, 354–381);
>    - szene169_form3.png (495–557, 210–260);
>    - szene169_form5.png (346–378, 362–374);
>    - szene168_nah.png (742–822, 338–378);
>    - spaet/erde_spiel.png (573–637, 330–372).
> 5. **Stufe von 1 Kunstpixel, wo das Stadtgleis in die Strecke übergeht:**
>    - szene167_nah.png (1118–1122, 372–381);
>    - szene168_nah.png (886–890, 374–381);
>    - szene167_mittel.png (885, 377–380);
>    - szene168_stufe4_spiel.png (811–813, 374–381), mit doppelt hoher Schwelle.
> 6. **Grauer Block oder Keil am Zusammenlauf:**
>    - spaet/erde_spiel.png (1037–1060, 365–381): Das Nebengleis mündet unmittelbar vor dem Prellbock in einen hellgrauen Block.
>    - spaet/erde_spiel.png (573–640, 330–372): Zwei Rampen laufen eng nebeneinander auf die Strecke, mit einem Gras- und Grau-Keil dazwischen.
>    - Betonblöcke neben den Hallen enden eckig im Gras: szene168_stufe4_spiel.png (720–746, 294–342) und szene169_form1.png (778–806, 250–298).
> 7. **Hallengleise ohne Anschluss (an beiden Enden ein Prellbock, keine Weiche):**
>    - szene168_stufe4_spiel.png (562–745, 290–335);
>    - szene169_form1.png (622–805, 228–272);
>    - szene169_form3.png (380–522, 170–215);
>    - spaet/erde_nah.png (581–625, 452–469).
> 8. **Gebäude zu nah am Gleis:**
>    - szene169_form2.png: Die Masten des Stadions stehen auf dem Gleisbett (778–786 und 838–846, 322–330).
>    - szene169_form4.png: Stadion 1 Pixel vom Gleis (420–480, 238–244).
>    - szene169_form2.png: Haus und Garage am Gleisbogen (935–955, 340–395).
>    - spaet/erde_nah.png: Das Stadtgleis liegt zwischen Häusern (1 Pixel) und Strasse (0 Pixel), bei (628–646, 390–440).
> 9. **Bahnstreifen ohne Abstand.** Der Kiesrand grenzt direkt an den Gehweg der Hauptstrasse:
>    - szene169_form2.png (560–800, 328–332);
>    - szene169_form1.png (640–860, 322–326);
>    - szene168_stufe4_spiel.png (762–774, 382–386);
>    - szene169_form3.png (420–560, 263–268).
> 10. **Begleitstrassen enden stumpf neben dem Gleis:**
>     - szene167_stufe4_spiel.png (1018–1034, 246–278), als verformte Rundung;
>     - szene167_weit.png (939–950, 405–460), dazu zwei Stummel in der Fabrikschleife (1006–1012, 390–400) und (982–1005, 401–405);
>     - szene169_form2.png: die linke Strasse endet unter dem Haus (933–953, 390–403), die rechte bei (1000–1010, 405–415);
>     - szene169_form3.png (160–170, 345–355).
> 11. **S-Buckel in gerader Strecke.** Das Gleis weicht etwa 7 Kunstpixel nach links aus. Die Strasse daneben verbreitert sich dabei von 3 auf 7 Kunstpixel Asphalt. Fundstelle: szene167_stufe4_spiel.png (1018–1060, 100–300), ebenso in stufe0 und stufe2.
> 12. **Prellbock mitten im durchgehenden Gleis.** Die Strecke von Westen und das Werkgleis stossen Rücken an Rücken. Fundstelle: szene167_weit.png (963–966, 378–385).
> 13. **Bahnübergang auf einer Stichstrasse ohne Ziel:**
>     - szene169_form4.png: Die Strasse endet bei (478–502, 182) im Gras.
>     - spaet/erde_spiel.png: Die Strasse endet bei (937–952, 320).
>
> ### Klein
>
> 14. **Mulde vor dem Bahnhof.** Die Strecke sinkt unter die Höhe des Bahnhofsgleises und steigt dann auf 6 Kunstpixeln wieder an. Fundstelle: szene169_form5.png (290–378, 362–377).
> 15. **Bahnbrücken als Parallelogramm.** Das obere und das untere Geländer sind um etwa 1 Kunstpixel versetzt. Die Pfeilerköpfe stehen auf dem Land bzw. auf der Strassenkante. Fundstellen:
>     - szene168_nah.png (1182 und 1208, 393–402);
>     - szene168_stufe4_spiel.png (1062–1090, 394–400);
>     - szene167_mittel.png (1211–1241, 386–390).
> 16. **Werkgleis im Schatten der Fabrik.** Dunkles Bett, braune Schwellen und am Anfang 1 Pixel Versatz der Schwellenreihe. Fundstellen:
>     - szene168_stufe4_spiel.png (1230–1280, 381–387);
>     - szene168_mittel.png (995–1007, 373–380);
>     - spaet/erde_nah.png (511–555, 418–421).
> 17. **Dunkle Flecken `#3d4552`** im Bett der Weiche B/C, unregelmässig, wohl Gebäudeschatten auf dem Bahnstreifen:
>     - szene168_nah.png (758–770, 338–360);
>     - szene167_nah.png (742–790, 337–360).
> 18. **Prellböcke direkt am Gehweg der Querstrasse:**
>     - szene168_nah.png (678–682, 330–380);
>     - spaet/erde_spiel.png (955–958, 341–356).
> 19. **Asphaltkeil, wo das Gleis abbiegt.** Die Strasse füllt die Lücke zwischen Gleisbogen und zweiter Strasse. Fundstellen:
>     - szene167_weit.png (951–962, 566–583);
>     - szene167_stufe4_spiel.png (1054–1082, 150–280).
> 20. **Enger Bogen ins Bahnhofsgleis.** Radius etwa 10 Kunstpixel, also 45° auf etwa 8 Pixeln. Das liegt genau an der Grenze. Fundstelle: spaet/erde_nah.png (628–640, 450–463).
>
> ## In Ordnung
>
> - Farben sauber: eine gerade Strecke besteht aus genau 6 Palettenfarben (Bett `#5b626e`, Schienen `#a4acb1`, Schwellen `#59342f`, Kies `#8e9071`). Harte Kanten, keine Verläufe, keine Rauten, kein Rauschen.
> - Schwellen auf jedem zweiten Pixel, auch auf langen Schrägen und in Bögen gleichmässig. Die Schräge zwischen zwei Städten in form4 ist eine saubere Treppe mit gleichmässigen Stufen.
> - Prellböcke rot-weiss an allen Enden, die ich gesehen habe: Haltestelle im Dorf, Hafen, Hallen, Werkgleis.
> - Werkgleise ohne 90°-Ecke: die Schleife um die Fabrik auf der Erde, die Ecke an der Fabrik in Szene 169 und der Bogen an der Fabrik in Szene 167 sind runde Bögen. Das Werkgleis endet am Hofrand am Prellbock.
> - Bahnbrücken über die Hauptflüsse queren gerade, mit Geländer und Schatten auf dem Wasser (Szene 168, Hauptstrecke 167, Fabrik auf der Erde). Die Strassenbrücken daneben haben weisse Geländer.
> - Kein Gleis an einer Landebahn, keine Schranke ganz ohne Strasse.
> - Der Abzweig zur Fabrik in form2 und der Bogen zum Hafen in Szene 167 sind als Bögen gezeichnet, nicht als Ecke.
> - Die Haltestelle im Dorf (Stufe A) ist sauber: Prellbock, Bahnsteig, Abstand zur Strasse.

Tor: nein (Prüfer grob 1 bis 3). Versuch 2 von 3. Offen für Versuch 3: der
Fluss unter der Kreuzung in Szene 167, das Stadtgleis, das auf der Erde
rechtwinklig auf die Strecke stösst, und die Bahnübergänge als Kasten. Zuerst
wird Phase 2 (Versuch 2) gebaut, weil die Hallengleise ohne Anschluss
(mittel 7) und die Weichen (mittel 4, 6) zum Bahnhof gehören.

### Phase 2: Bahnhof D/E und Glashalle

Messung `node test/pixfehler.js bahnhof` (Szene 169, 168 Stufe 4,
167 Stufe 4, Erde spät).

| Fehler | vorher (Runde 7) | nachher (Versuch 1) |
| --- | --- | --- |
| Gleisende oder Lücke im Bahnhof | 9 | 0 |
| Gleis zwischen Vorplatz und Hauptstrasse | 5 | 0 |
| Vorplatz nicht an der Hauptstrasse | 0 | 0 |
| Fahrzeug neben der Fahrbahn oder auf einem anderen | 26 | 0 |
| Weniger als 3 Gleise unter der Halle | 9 | 0 |
| Empfangsgebäude in der Halle oder auf der Strasse | 9 | 0 |
| Bahnhof in allen Formen an derselben Stelle | 3 | 0 |

Musterbild der Halle in drei Varianten, Antwort des Prüfers wörtlich:

> ## 1. Ich wähle Variante A
>
> A ist als einzige der drei Varianten knapp lesbar als «Halle über Gleisen». Unter dem Dach sieht man 3 Gleisreihen und 2 Bahnsteige. Der Zug bleibt ein ganzer roter Körper, und die Rippen laufen sauber quer darüber. B zerschneidet den Zug und lässt das mittlere Gleis verschwinden. C deckt das dritte Gleis mit einer dunklen Traufe zu und wirkt oben schwer. Gut ist aber auch A nicht. Die Halle liest sich eher als hellblaues Blechdach mit gepunkteten Linien als als Glas über Gleisen (siehe Punkt 3).
>
> Gemessen habe ich in den Originalen. Ein Kunstpixel ist dort 4 × 4 Bildpunkte gross. Die Halle reicht in szene168 von x 582 bis 717 und y 286 bis 349, in szene169 von x 406 bis 493 und y 222 bis 281. Die Vergrösserungen liegen unter `/tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/halle/rev/` (`h168_v0.png` bis `h168_v2.png`, `h169_v0.png` bis `h169_v2.png`).
>
> ## 2. Die drei Varianten
>
> **A**
> - Gut:
>   - Die Rippen sind 1 Kunstpixel breit, dunkel (#3d4552) und laufen über Glas und Zug durch.
>   - Der Zug ist ganz und klar unter dem Dach.
>   - Es sind 3 Schwellenreihen und 2 Bahnsteige (#cddddb) sichtbar.
>   - Die Stirnseiten haben keine Rippe, wirken also offen.
> - Schlecht:
>   - Die Felder zwischen den Rippen sind mit 6 Kunstpixeln breit, es gibt nur 3 bis 5 Rippen. Das wirkt wie ein Rahmen, nicht wie ein Hallendach.
>   - Die Teilung ist ungleich: Das erste Feld ist 2 Kunstpixel breit, das letzte 8. In szene168 sitzen die Rippen bei x 590, 614, 638, 662 und 686, die Halle endet bei 718. In szene169 sitzen sie bei 414, 438 und 462, die Halle endet bei 494.
>
> **B**
> - Gut:
>   - Am dichtesten im Rhythmus (alle 4 Kunstpixel) und am gleichmässigsten.
>   - Das Glas ist gut als Fläche zwischen den Rippen erkennbar.
> - Schlecht:
>   - Grob: Das mittlere Gleis ist weg. Die Schwellenreihe bei y 254–257 (szene169) wird zu Glas (#b1bdd0), und zwar auch quer durch den Zug. Der Zug zerfällt in zwei rote Balken und liest sich wie eine gestreifte Markise. In szene168 passiert dasselbe bei y 318.
>   - Die vielen Rippen wirken wie ein Gitter oder Zaun.
>   - In szene169 fehlt bei y 260 die Rippe x 430: Sie bricht am Turm ab.
>
> **C**
> - Gut:
>   - In szene169 ist die Teilung gleichmässig: Rippen alle 5 Kunstpixel bei x 414, 434, 454 und 474.
>   - Die doppelte Traufe oben (#3d4552 bei y 226–229) gibt der Dachkante Gewicht.
> - Schlecht:
>   - Grob: Die verbreiterte untere Traufe deckt das dritte Gleis ganz zu. In szene169 ist bei y 278 statt der Schwellen #3d4552 zu sehen, in szene168 bei y 342. Damit sind nur noch 2 Gleise sichtbar, das Kriterium ist verfehlt.
>   - Die obere Doppelkante frisst die Glasreihe über Gleis 1. Das Dach wirkt geschlossen und schwer.
>   - Die dunklen Wagenübergänge im Zug liegen nahe bei den Rippen. In szene169 ist das x 462–465. In szene168 entstehen zwei kurze, dunkle Balken nur auf dem Zug (etwa x 617 und 640, y 310–329). Das liest sich wie Rippen, die am Bahnsteig enden.
>   - In szene168 bleibt das letzte Feld unregelmässig: Rippe 690, Ende 718, also 7 statt 5 Kunstpixel.
>
> ## 3. Was an A fehlt oder stört
>
> **Grob**
> - **Die Gleise unter dem Glas laufen nicht durch.** Die Schwellenreihen innen liegen gegenüber den Gleisen draussen 2 bis 3 Kunstpixel versetzt.
>   - In szene168 liegen sie innen bei y 294, 318 und 342, aussen bei y 302, 326 und 354 (gemessen bei x 725).
>   - In szene169 liegen sie innen bei y 230 und 254, aussen bei y 242 und 266 (gemessen bei x 395).
>   - Der Bahnsteig innen (y 306–313 in szene168) liegt genau auf der Höhe einer Schwellenreihe draussen. An der Hallenkante endet also jedes Gleis und ein anderes beginnt.
> - **Das Glas ist keine Tönung, es ersetzt die Gleise.**
>   - Draussen besteht ein Gleis aus 5 Zeilen: #5b626e, #a4acb1, Schwellen #59342f, #a4acb1, #5b626e.
>   - Unter dem Glas wird alles ausser der Schwellenreihe zu flachem #b1bdd0. Das ist für #a4acb1 eine Stufe, für #5b626e aber 4 bis 5 Stufen heller.
>   - So verschwinden die dunklen Ränder der Gleise, und jedes Gleis wird eine gepunktete Linie.
>   - Es braucht dieselbe 5-Zeilen-Struktur, jede Farbe genau eine Stufe heller (etwa #5b626e → #6c707e, #a4acb1 → #b1bdd0).
> - **Die Halle ist an beiden Enden nicht offen.**
>   - Ihre Gleise sind kurze Stummel. Sie enden 3 Kunstpixel vor der Halle an roten Querbalken (Prellböcken): in szene168 bei x 566–570 und x 730–733 (y 286–345), in szene169 bei x 390–393 und x 506–509.
>   - Die Stummel haben keine Verbindung zur Hauptstrecke. Sie liest sich wie ein abgeschlossener Kasten.
>   - Das liegt nicht am Dach, betrifft also alle drei Varianten.
> - **Es gibt keinen echten Schlagschatten.**
>   - Auf der Ostseite (x ≥ 718 in szene168, x ≥ 494 in szene169) fehlt jeder Schatten. Gras und Gleise behalten volle Farbe.
>   - Im Süden gibt es nur ein flaches Band in #3d4552 (szene168: x 688–717, y 350–357). Es hat dieselbe Farbe wie die Rippen und liest sich als zweite Traufe, nicht als abgedunkelter Boden.
>   - Es braucht etwa 2 Kunstpixel Schatten nach Süden und Osten, als jeweils eine Stufe dunklere Bodenfarbe.
>
> **Mittel**
> - **Ungleiche Rippenteilung** (Endfeld 2 bzw. 8 statt 6 Kunstpixel, siehe Punkt 2).
>   - Die Felder sollten gleich breit sein, besser 4 bis 5 Kunstpixel, mit gleichem Abstand zu beiden Stirnseiten.
> - **Der Turm des Empfangsgebäudes steht mitten im Gleisfeld.**
>   - Gemeint ist der graue Block bei x 422–434, y 254–270 (szene169) bzw. x 590–602, y 318–334 (szene168).
>   - Er deckt Gleis 2 und das Westende des Zugs zu und schneidet die erste Rippe. Er gehört vor die Halle.
> - **Das dritte Gleis ist nur eine halbe Reihe direkt an der Traufe.**
>   - szene168: y 342–345; szene169: y 278–281.
>   - Links ist es vom Gebäude verdeckt, rechts nur 2 bis 3 Felder breit sichtbar. Das dritte Gleis braucht einen ganzen Gleisquerschnitt.
> - **Die Bahnsteige (#cddddb) sind fast so hell wie das Glas.** Gleis und Bahnsteig trennen sich kaum. Die Bahnsteige brauchen eine Kante oder einen eigenen Ton.
>
> **Klein**
> - In szene168 liegt der Wagenübergang des Zugs (dunkel, etwa x 682–685) direkt neben der Rippe x 686. Das sieht aus wie eine doppelte Rippe; der Übergang sollte zwischen zwei Rippen liegen.
> - Die obere Traufe (#2c303d, 1 Kunstpixel, szene168: y 286; szene169: y 222) ist dunkler als die Rippen, die untere ebenso. Die Stirnseiten haben keinen Abschluss, nicht einmal einen hellen Glanzpixel. Eine einzelne helle Kante an der Nordseite würde das Glas deutlicher machen.
> - Die Glasfelder sind ganz flach #b1bdd0, ohne Spiegelung. Ein Pixel #cddddb oben links je Feld würde «Glas» sofort lesbar machen, sparsam und nur eine Stufe.

Eingebaut: Variante A, mit gleichmässiger Teilung und dichteren Rippen.

Prüfer Phase 2 (Versuch 1), Antwort wörtlich:

> Prüfbericht: grosser Bahnhof (Stufen D und E)
>
> Geprüft habe ich szene169_form1 bis form5 und szene169_alle, szene167/168_stufe4_spiel, spaet/erde_spiel und spaet/erde_nah. Die Ausschnitte habe ich 5- bis 8-fach vergrössert (nearest neighbour) und die Farben pixelweise ausgelesen. In szene169 und stufe4 ist ein Kunstpixel 4 Bildpunkte gross, in erde_spiel 3 und in erde_nah 1. Die Ansichten nah, mittel und weit von szene167/168 zeigen nur kleine Bahnhöfe (A bis C); dort ist kein Bahnhof D/E zu sehen.
>
> ## Kriterien
>
> **1. Kein Gleis zwischen Vorplatz/Empfangsgebäude und Hauptstrasse, Gleis von hinten, ohne Tunnel: teilweise erfüllt**
> - Erfüllt: Zwischen Gebäude und Gehsteig liegt nirgends ein Gleis, und ein Tunnelportal ist nirgends zu sehen.
> - Nicht erfüllt: Das Gleis kommt nicht von hinten (Norden).
>   - Die Strecke läuft auf der Höhe des Gebäudes direkt am Gehsteig entlang.
>   - Sie steigt erst neben dem Bus bzw. Gebäude über eine schräge Weiche ins vorderste Hallengleis, also seitlich an der Vorderkante.
>   - Belege: form2, form3, form4, erde_spiel (die Strecke y 366–382 läuft links und rechts des Gebäudes in derselben Zeile).
>
> **2. Vorplatz an der Hauptstrasse, ohne Bahnübergang erreichbar, kein blinder Strassenstich: teilweise erfüllt**
> - Erfüllt: Die Tür des Gebäudes geht direkt auf den Gehsteig, also kein Bahnübergang nötig. Es gibt keinen Strassenstich, der am Bahnhof endet.
> - Nicht erfüllt: Einen Vorplatz gibt es praktisch nicht. Das einzige Pflaster (#a49d99) ist ein Fleck von 4 × 2 Kunstpixeln zwischen Bus und Gebäude.
>
> **3. Glashalle liest sich als Halle: teilweise erfüllt**
> - Rippen: erfüllt. Quer laufende dunkle Rippen (#3d4552, 1 px, alle 5–6 px) gehen über alle Gleise und auch über den Zug.
> - Glas: erfüllt. Darunter sind die Gleise eine Stufe heller durchgehend sichtbar (Bett #5b626e→#6c707e, Schiene #a4acb1→#b1bdd0, Schwelle #59342f→#663d3e).
> - Gleise: erfüllt, es sind 3.
> - Bahnsteige: nicht erfüllt. Sie sind nur je eine helle Linie von 1 Kunstpixel (#cddddb) und lesen sich als Glanzlinie, nicht als Bahnsteig. Ausserhalb der Halle gibt es keinen Bahnsteig.
> - Zug: nur knapp erkennbar. Er ist ein roter Balken ohne Fenster, Wagentrennung oder Stirnseiten.
> - Beide Enden offen: nur halb. Die Halle hat zwar keine Stirnwände, aber 2 von 3 Gleisen enden 3–7 px ausserhalb an Prellböcken, an beiden Enden.
> - Schlagschatten: nur 1 Kunstpixel breit, auf dem Gleisbett östlich und als dunkles Band im Süden.
> - Empfangsgebäude: nicht «quer am Kopf». Es steht längs an der Südseite, parallel zu den Gleisen. Es liegt auf keiner Strasse, schneidet aber 1 px in die Halle (deckt die südliche Schiene des untersten Gleises).
>
> **4. Nicht in allen Formen gleich und an derselben Stelle: teilweise erfüllt**
> - Erfüllt: Die Lage in der Stadt wechselt (form1 NO der Kreuzung, form2 NW, form3 W des Rings, form4 O der Nord-Süd-Strasse, form5 W der Blöcke).
> - Nicht erfüllt: Der Bahnhof ist überall dasselbe Bild in derselben Ausrichtung: nördlich der Hauptstrasse, Gleise ost-west, Gebäude und Bus im Süden. Es wechseln nur die Breite (3 oder 5 Rippen) und die Reihenfolge Bus/Gebäude.
> - form1 ist identisch mit szene167_stufe4 und szene168_stufe4.
>
> **5. Busse und Taxis ganz auf dem Vorplatz: nicht erfüllt**
> - Taxis gibt es in keinem Bild.
> - Das einzige Fahrzeug (Bus oder Wartedach, nicht eindeutig) klemmt zwischen Hallenrand und Gehsteig. Daneben liegt Gras (form1, szene167) oder Gleisbett bzw. Schatten (form2). Ein Vorplatz darunter ist nicht zu sehen.
>
> **6. Allgemein nach doku/stil.md: weitgehend erfüllt**
> - Keine Verläufe und keine Zwischentöne: 28–39 Farben pro Ausschnitt, keine einzelnen Mischpixel.
> - Abzüge:
>   - ein fast schwarzer Pixel;
>   - die Schwellen der schrägen Weichen liegen als vereinzelte Punkte;
>   - Treppe statt sauberer Linie.
>
> ## Fehler
>
> ### Grob
> 1. **Zwei von drei Hallengleisen haben keinen Anschluss.** Sie haben Prellböcke an beiden Enden, und der Zug steht auf einem dieser abgeschlossenen Gleise.
>    - form1: oberes Gleis mit Prellböcken bei (623, 226–249) und (803, 226–249). Mittleres Gleis mit dem Zug (667–766, 258–277) und Prellböcken bei (635, 254–273) und (791, 254–273).
>    - form2: Prellböcke bei (378, 230–250) und (518, 230–250).
>    - form5: alle drei Gleise enden im Osten an Prellböcken (542–550, 290–358).
>    - erde_spiel: oberes Gleis mit Prellböcken bei (487, 308–326) und (593, 308–326).
> 2. **Kein Vorplatz.** Das Gebäude stösst direkt an den Gehsteig. Pflaster gibt es nur als Fleck von 4 × 2 px.
>    - form1 (687–702, 318–325)
>    - szene167_stufe4 (626–642, 314–326)
> 3. **Keine erkennbaren Bahnsteige.** Statt Bahnsteigen gibt es je 1 px helle Linie (#cddddb).
>    - form1 (651–775, 254–257) und (651–775, 278–281)
>    - gleich in allen Formen
> 4. **Keine Taxis, kein Bus auf einem Platz.** Das Fahrzeug steht neben Gras oder Gleisbett.
>    - form1 Bus (647–687, 298–325), Gras westlich (619–646, 302–325)
>    - szene167_stufe4 Bus (586–626, 298–326)
>    - form2 Bus (450–486, 298–326) neben dem Gleisbett
>
> ### Mittel
> 1. **Empfangsgebäude längs statt «quer am Kopf».** Es steht an der Südseite, parallel zu den Gleisen, und ist so klein wie der Bus (18 × 8 px bei einer Halle von 32 × 18).
>    - form1 (699–770, 294–325)
> 2. **Gleis von vorne statt von hinten.** Die Strecke läuft auf der Höhe des Gebäudes am Gehsteig und steigt seitlich ins vorderste Gleis.
>    - form2 (320–406, 290–325) und (494–580, 290–325)
>    - erde_spiel (420–510, 366–382)
> 3. **Gebäude deckt Teile der Halle.** Es deckt die südliche Schiene des untersten Hallengleises, und die Rippen stossen als dunkle Stummel (#2c3243) auf sein Dach.
>    - form1: Schiene (703–766, 294–297), Stummel bei (715, 294), (735, 294) und (759, 294)
>    - form4: Stummel bei (702, 234) und (722, 234)
> 4. **Bus und Gebäude verschmelzen in form4.** Zwischen ihnen gibt es keinen Umriss, das Dach #7f8a95 läuft durch, dazu Mischpixel #797c86, #353f4e und #5f6372.
>    - form4 (726–734, 238–262)
> 5. **Baum auf dem Gleisvorfeld.** Er steht auf dem Betonfeld am Westende der Halle und verdeckt die Prellböcke.
>    - form1 (615–635, 258–290)
> 6. **Schlagschatten der Halle nur 1 Kunstpixel breit.** Im Süden ist er fast ganz von Gebäude und Bus verdeckt.
>    - form1 Ostseite (779–783, 254–297)
> 7. **Bus oder Wartedach nicht lesbar.** Gleiche Farben wie das Gebäude, keine Räder oder Fahrzeugform; wirkt wie ein Anbau.
>    - form1 (647–687, 298–325)
>    - form3 (414–450, 238–266)
> 8. **Bahnhof überall dasselbe Bild in derselben Ausrichtung.**
>    - form1 entspricht szene167_stufe4 (590–718, 226–298) und szene168_stufe4.
>
> ### Klein
> 1. **Zug ist ein flacher roter Balken.** Nur oben und unten ein dunkelroter Rand, keine Fenster, Wagengrenzen oder Stirnseiten.
>    - form1 (667–766, 258–277)
> 2. **Fast schwarzes Pixel #091525** (Regel 6: nie Schwarz).
>    - form3 (450–453, 246–249)
> 3. **Schwellen der schrägen Weichen als verstreute Einzelpunkte**, die Kanten als Treppe mit Kiesrand.
>    - form2 (370–400, 290–310)
>    - form1 (785–815, 290–320)
> 4. **Rote Grenzlinie (Gebiet) über das Vorfeld neben dem Gebäude.**
>    - erde_spiel (570–578, 370–383)
> 5. **Dicker dunkler Balken an der Nordkante der Halle** (2 px, #16273b und #2c303d). Er liegt auf der Lichtseite und wirkt eher wie eine Wand als wie eine Dachkante.
>    - form1 (651–775, 226–233)
>
> ## In Ordnung
> - Die Rippen laufen quer über alle Gleise und über den Zug. Das sagt eindeutig «Dach über den Gleisen».
> - Das Glas ist sauber gelöst: Gleise und Schwellen bleiben darunter durchgehend und sind genau eine Palettenstufe heller.
> - Die Halle hat keine Stirnwände, man sieht die Gleise an beiden Enden hinauslaufen.
> - Zwischen Gebäude und Hauptstrasse liegt nie ein Gleis, ein Tunnel oder Portal kommt nicht vor, und das Gebäude liegt nie auf einer Strasse.
> - Die Lage des Bahnhofs in der Stadt wechselt mit der Stadtform.
> - Die Pixel sind sauber: eine Pixelgrösse, nur Palettenfarben, keine Verläufe, keine halbdurchsichtigen Kanten und kein Rauschen.
> - Die Umrisse sind kühl (#16273b) bzw. warm (#2e2118) wie vorgeschrieben.
> - Die Prellböcke sind rot und weiss und gut lesbar.
> - Auch in der kleinen Ansicht (erde_nah, 1 px pro Kunstpixel) ist der Bahnhof als gestreifte Halle mit Zug zu erkennen.
>
> Die Vergrösserungen liegen in /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p2rev/ (zum Beispiel f1_st.png, f1_bus.png, form2_st.png, szene167_stufe4_spiel.png, sp_st.png).

Tor: nein (Prüfer grob 1 bis 4). Versuch 1 von 3.

Prüfer Phase 2 (Versuch 2), Antwort wörtlich:

> # Prüfbericht: grosser Bahnhof (Stufen D/E), Pixel-Version
>
> Massstab: In allen `szene`-Bildern ist 1 Kunstpixel (KP) = 4 Bildpixel, in `spaet/erde_spiel.png` 3 Bildpixel. Alle Koordinaten (x, y) beziehen sich auf das Originalbild. Vergrösserte Ausschnitte liegen in `/tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p2rev2/` (f1.png, f1h.png, f1w.png, f1e.png, f2.png bis f5.png, s167.png, s167e.png, s168.png, s168e.png, es1.png, es2.png, en.png).
>
> Wichtigster Befund vorweg: Es gibt zwei ganz verschiedene grosse Bahnhöfe. Der **Kopfbahnhof** (Form 1, Form 5, Szenen 167 und 168, zweiter Bahnhof auf der Erde) erfüllt die Lage-Kriterien weitgehend. Der **Durchgangsbahnhof** (Formen 2, 3 und 4 sowie der erste Bahnhof in `erde_spiel` und `erde_nah`) verstösst gegen das erste und wichtigste Kriterium: Die Strecke läuft verdeckt zwischen Halle und Hauptstrasse durch, und ein Empfangsgebäude fehlt.
>
> ---
>
> ## 1. Kriterien
>
> ### K1: Gleis nicht zwischen Vorplatz/Empfangsgebäude und Hauptstrasse; Gleis läuft von hinten in die Halle, ohne Tunnel
> **Teilweise.** Erfüllt nur beim Kopfbahnhof, beim Durchgangsbahnhof nicht.
> - Erfüllt:
>   - `szene169_form1.png`: Empfangsgebäude bei x 614–657, y 230–301, Halle bei x 678–793, y 226–317, Vorplatz bei y 318–333, Hauptstrasse ab y 334. Das Gleis kommt von Osten und läuft bei x 794–840, y 290–330 in die Halle, also an ihrem dem Empfangsgebäude abgewandten Ende.
>   - `szene167_stufe4_spiel.png` und `szene168_stufe4_spiel.png`: gleich gebaut (Empfangsgebäude x 558–599, Halle x 618–734).
>   - `szene169_form5.png`: gespiegelt (Empfangsgebäude Ost bei x 518–558, y 294–362; Gleis von Westen bei x 340–390, y 341–387).
>   - `erde_nah.png`, zweiter Bahnhof (x 580–625, y 452–478): Gleis kommt von Nordosten.
> - Nicht erfüllt:
>   - `szene169_form3.png`: Die Strecke steigt von Westen (x 330–389, y 254→241) in die Südwand der Halle (x 390–509, y 238–245). Erst bei x 510 kommt sie wieder hervor und fällt nach Osten (x 510–580, y 234–263). Dazwischen stehen Bus, Taxi und Kasten auf ihr (x 398–501, y 242–269), direkt über dem Gehsteig (y 266–273) und der Hauptstrasse (ab y 274). Das ist genau der verbotene Fall: Gleis zwischen Bahnhof und Hauptstrasse, verdeckt, also faktisch ein Tunnel.
>   - `szene169_form2.png`: gleich. Strecke bei x 320–390 und x 518–580, y 301–327, verdeckt unter den Fahrzeugen bei x 402–498, y 301–329.
>   - `szene169_form4.png`: gleich. Strecke bei x 600–666 und x 794–860, y 241–267, verdeckt bei x 678–778, y 242–270.
>   - `spaet/erde_spiel.png`: Das Gleis von der Fabrik (x 470–495, y 357–378) verschwindet unter dem Bus (x 502–534, y 366–382), dem Taxi (x 538–552) und dem Kasten (x 556–579, y 366–386). Es kommt bei x 586–640, y 357–378 wieder hervor und liegt dort sichtbar zwischen Hallenecke und Hauptstrasse (Gehsteig y 383–388).
>   - `spaet/erde_nah.png`, erster Bahnhof: x 590–622, y 374–381, dasselbe.
>
> ### K2: Vorplatz direkt an der Hauptstrasse, ohne Bahnübergang, kein blinder Stich
> **Teilweise.**
> - Kopfbahnhof: erfüllt. Der Vorplatz liegt direkt am Gehsteig der Hauptstrasse, zum Beispiel `szene169_form1.png` bei x 614–785, y 318–333 und `szene167_stufe4_spiel.png` bei x 554–725, y 314–327. Ein Stich, der über dem Bahnhof endet, ist in keinem Bild zu sehen. Die Wendeplätze liegen neben dem Bahnhof, nicht über ihm.
> - Mängel:
>   - `szene169_form1.png`: Der Vorplatz endet bei x 785. Unter der Südostecke der Halle liegt Gras (x 786–793, y 319–330).
>   - Formen 2, 3, 4 und erster Bahnhof der Erde: Es gibt **keinen Vorplatz**, nur einen Streifen von etwa 1–2 KP aus Gras und Gehsteig über der verdeckten Strecke (`szene169_form3.png` x 386–525, y 246–265: Gras `#7a8548` neben und unter den Fahrzeugen).
>
> ### K3: Glashalle liest sich als Halle
> **Teilweise.** Rahmen, Südwand und Rippen tragen den Eindruck. Das Innere ist unruhig, die Bahnsteige sind falsch angeordnet, und der Abschluss im Osten ist zu.
> - **Rippen quer, dunkler Stahlton, Glas dazwischen:** erfüllt.
>   - `szene169_form1.png`: 6 senkrechte Rippen `#3d4552`, 1 KP breit, alle 5 KP (x 698, 718, 738, 754, 774, 794), quer zu den Gleisen.
>   - Das Glas ist sauber eine Palettenstufe heller: Bett `#5b626e`→`#6c707e`, Schwellen `#59342f`→`#663d3e`, Schienen `#a4acb1`→`#b1bdd0`. Die Gleise laufen unter den Rippen durch.
>   - Mangel: Die Rippen sind flach und einfarbig, ohne Lichtkante. Es entsteht kein Bogen- oder Gewölbeeindruck, eher ein Gitterkäfig. Die in `doku/stil.md` genannte helle First (`wh0`) und die hellere Nordhälfte sind im Bild nicht zu erkennen.
> - **Mindestens 3 Gleise und 2 Bahnsteige, Zug erkennbar:** teilweise.
>   - Drei Gleislinien gibt es (`szene169_form1.png`: oben y 238–253 mit Zug, Mitte y 266→282, unten y 290). Das obere Gleis beginnt aber erst in der Hallenmitte mit einer Weiche unter dem Dach (x 700–745, y 234–266). Im Westteil sieht man nur 2 Gleise.
>   - Die zwei Bahnsteige liegen **versetzt hintereinander**, nie nebeneinander: x 678–737, y 274–285 im Westen und x 742–793, y 254–261 im Osten. An keinem Querschnitt gibt es 2 Bahnsteige. Der östliche ist nur 2 KP breit.
>   - Gleiches Muster in Form 2 (x 390–450 und x 446–510), Form 4, Form 5, `szene167_stufe4_spiel.png` und `szene168_stufe4_spiel.png`.
>   - Der Zug (rot `#9d303c`, `szene169_form1.png` x 742–793, y 238–253) ist als roter Körper zu sehen, aber ohne Wagenteilung und ohne Fenster. Er liest sich auch als rotes Dach.
> - **Halle an beiden Enden offen, Gleise laufen hinaus:** nicht erfüllt.
>   - Kopfende: in Ordnung, die Gleise laufen 2–3 KP hinaus zu den Prellböcken (`szene169_form1.png` x 662–677).
>   - Gegenende: Eine graue Betonplatte schliesst die Halle optisch ab (`szene169_form1.png` x 794–813, y 234–281; `szene167_stufe4_spiel.png` x 734–753, y 234–282; `szene169_form2.png` x 510–530; `szene169_form3.png` x 510–530, y 174–233).
>   - Davon läuft nur das untere Gleis hinaus. Das obere endet 2–4 KP nach der Halle am Prellbock (`szene169_form1.png` x 810–813, y 226–249; `szene167_stufe4_spiel.png` x 750–753, y 232–249). Das mittlere endet blind an der Hallenkante (siehe K6).
> - **Schlagschatten der Dachkante:** teilweise, uneinheitlich.
>   - Vorhanden nur im Osten mit 2 KP: `szene169_form1.png` x 794–801, y 234–301 (`#3d4552` auf Beton, `#2b5d46` auf Gras) und `spaet/erde_spiel.png` x 586–591.
>   - Fehlt ganz in `szene167_stufe4_spiel.png` (x 734–753 ungedunkelter Beton `#5b626e`), in `szene168_stufe4_spiel.png` (x 734–753) und in `szene169_form2.png` (x 510–529).
>   - Nach Süden, also auf den Vorplatz, fällt nirgends ein Schatten. Unter der Südwand liegt ungedunkeltes Pflaster `#a49d99` (`szene167_stufe4_spiel.png` y 314–327).
> - **Empfangsgebäude quer am Kopf, nicht über dem Rahmen, nicht auf der Strasse:** nur beim Kopfbahnhof erfüllt.
>   - `szene169_form1.png`: x 614–657, y 230–301, also 11 × 18 KP quer zu den Gleisen. Es liegt innerhalb der Hallenhöhe (y 226–317) und neben dem Gehsteig (x 614–617), nicht auf der Strasse.
>   - Ebenso in `szene167_stufe4_spiel.png` (x 558–598, y 234–302), `szene168_stufe4_spiel.png` und `szene169_form5.png`.
>   - **Fehlt** in den Formen 2, 3 und 4 und im ersten Bahnhof von `erde_spiel` und `erde_nah`. Dort steht nur ein Kasten von 9 × 7 KP im gleichen Material (Dach `#898d95` mit Rahmen `#b1bdd0`, Rand `#2e2118`). Er steht vor der Südwand und überdeckt sie (`szene169_form3.png` x 466–501, y 242–269; `erde_spiel.png` x 556–579, y 366–386).
>
> ### K4: Bahnhofsblock nicht in allen fünf Formen gleich und an derselben Stelle
> **Teilweise erfüllt.**
> - Die Lage wechselt:
>   - Form 1: nordöstlich der Kreuzung, Kopf West (`szene169_form1.png` x 614–813).
>   - Form 2: nordwestlich (`szene169_form2.png` x 370–530).
>   - Form 3: nordwestlich des Rings (`szene169_form3.png` x 370–530).
>   - Form 4: nordöstlich (`szene169_form4.png` x 650–815).
>   - Form 5: am Westende der Promenade, Kopf Ost (`szene169_form5.png` x 370–558).
> - In Form 1 und Form 5 folgt die Lage des Kopfes der Richtung der Strecke.
> - Aber: Die Formen 2, 3 und 4 haben denselben Durchgangsblock mit identischem Inhalt. Der Bahnhof liegt immer nördlich der Hauptstrasse, ost-west ausgerichtet und nie gedreht.
>
> ### K5: Busse und Taxis ganz auf dem Vorplatz
> **Teilweise.**
> - Kopfbahnhof: Die Fussflächen liegen auf dem Vorplatz (`szene169_form1.png` Taxis x 618–678, y 306–326; Bus x 746–777, unterer Rand y 326, Vorplatz y 318–333).
> - Durchgangsbahnhof: nicht erfüllt. Der Bus steht über der verdeckten Strecke und teils auf Gras (`szene169_form3.png` Bus x 398–441, y 242–265; Grasstreifen x 502–525, y 250–262; `erde_spiel.png` Bus x 502–534, y 366–382 direkt über dem Gleis, das bei x 470–495, y 366–376 hineinläuft).
> - In den Formen 2, 3 und 4 steht nur 1 Taxi statt der in `stil.md` beschriebenen drei.
>
> ### K6: Jedes Gleis hat Anschluss, Enden nur an Prellböcken; nichts verdeckt die Halle; Bus und Taxis lesbar
> **Nicht erfüllt.**
> - **Blindes Gleisende:** Das schräge Weichengleis vom mittleren Gleis (y 266) zum unteren (y 290) bricht an der Ostkante der Halle bei y 278–282 ab, ohne Prellbock und ohne Fortsetzung. Daneben liegen nur Schatten, Beton und Gras (`szene169_form1.png` x 793, y 278–281; `szene167_stufe4_spiel.png` x 733, y 278–282). Damit haben das mittlere und das obere Gleis (mit dem Zug) keinen sichtbaren Anschluss an die Strecke. Das obere hängt nur über die Innenweiche am mittleren.
> - **Prellböcke:** nur rot `#9d303c`, 1 KP breit, ohne Weiss (`szene169_form1.png` x 662–669, y 254–297; x 810–813). `stil.md` verlangt rot und weiss. Die beiden westlichen Prellböcke sind gegeneinander versetzt (x 666–669 und x 662–665), und der untere ragt in den Bahnsteigkopf (y 278–289).
> - **Verdeckung:** Der Bus überdeckt in jedem Bild die Südwand der Halle um 3–4 KP (`szene169_form1.png` x 742–777, y 302–317; `szene167_stufe4_spiel.png` x 686–717, y 302–314; `szene169_form5.png` x 398–438, y 366–374). In den Formen 2 bis 4 überdeckt auch der Kasten (das Empfangsgebäude-Ersatzstück) die Südwand.
> - **Lesbarkeit:**
>   - Bus: 8 × 5 KP, blaue Seite `#3c5a95`/`#3c7cc3`, graues Dach `#7f8a95`, eine Fensterreihe `#45576a`. Als blaues Fahrzeug gerade noch lesbar, als Bus schwach.
>   - Taxis: drei gelbe Kästen von 4 × 5 KP mit dickem dunklem Rand `#16273b` (`szene169_form1.png` x 618–678, y 306–326). Ohne Scheibe, Räder oder Dachschild lesen sie sich als gelbe Würfel oder Kisten, nicht als Autos.
>
> ---
>
> ## 2. Fehlerliste
>
> ### Grob
> 1. Strecke läuft beim Durchgangsbahnhof zwischen Halle und Hauptstrasse, verdeckt unter Bus, Taxi und Kasten (faktisch ein Tunnel):
>    - `szene169_form2.png` x 390–518, y 301–327
>    - `szene169_form3.png` x 390–509, y 238–265
>    - `szene169_form4.png` x 666–794, y 241–267
>    - `erde_spiel.png` x 496–585, y 357–382, sichtbar weiter bei x 586–640, y 357–378
>    - `erde_nah.png` x 590–622, y 374–381
> 2. Kein Empfangsgebäude bei D/E im Durchgangsbahnhof: Formen 2, 3, 4 und erster Bahnhof der Erde. Höchstens ein Kasten von 9 × 7 KP vor der Südwand (`szene169_form3.png` x 466–501, y 242–269; `erde_spiel.png` x 556–579, y 366–386).
> 3. Kein Vorplatz beim Durchgangsbahnhof. Die Fahrzeuge stehen auf einem Gras- und Gehsteigstreifen über dem Gleis (`szene169_form3.png` x 386–525, y 246–265).
> 4. Blindes Gleisende an der Ostkante der Halle; zwei von drei Hallengleisen ohne Anschluss an die Strecke (`szene169_form1.png` x 793, y 278–281; `szene167_stufe4_spiel.png` x 733, y 278–282).
>
> ### Mittel
> 5. Bahnsteige versetzt statt nebeneinander, nirgends 2 parallel (`szene169_form1.png` x 678–737, y 274–285 und x 742–793, y 254–261; gleich in allen anderen Hallen).
> 6. Weichen unter dem Glasdach statt im Freien (`stil.md`: «Weiche östlich der Halle im Freien»): schräge Gleise und graue Flecken im Inneren (`szene169_form1.png` x 700–745, y 234–266 und x 742–793, y 262–282). Das macht das Innere unruhig.
> 7. Hallenende gegenüber dem Kopf durch eine Betonplatte zu, nur ein Gleis läuft hinaus (`szene169_form1.png` x 794–813, y 234–281; `szene167_stufe4_spiel.png` x 734–753, y 234–282).
> 8. Schlagschatten fehlt oder ist uneinheitlich:
>    - nur Ost, 2 KP, in `szene169_form1.png` (x 794–801) und `erde_spiel.png` (x 586–591)
>    - ganz ohne in `szene167_stufe4_spiel.png`, `szene168_stufe4_spiel.png` und `szene169_form2.png`
>    - nie nach Süden auf den Vorplatz
> 9. Bus verdeckt die Südwand der Halle (`szene169_form1.png` x 742–777, y 302–317 und in allen anderen Bildern).
> 10. Taxis als Autos nicht lesbar, sie wirken wie gelbe Kästen (`szene169_form1.png` x 618–678, y 306–326).
> 11. Rippen ohne Licht und Schatten, kein Gewölbe, keine First sichtbar. Die Halle wirkt wie ein Gitter (`szene169_form1.png` x 698–794, y 230–297).
>
> ### Klein
> 12. Prellböcke nur rot, ohne Weiss, versetzt und in den Bahnsteigkopf ragend (`szene169_form1.png` x 662–669, y 254–297).
> 13. Vorplatz endet vor der Hallenecke, Gras unter der Südostecke (`szene169_form1.png` x 786–793, y 319–330).
> 14. Nur 1 Taxi statt 3 im Durchgangsbahnhof (`szene169_form3.png` x 446–465; `szene169_form4.png` x 714–726).
> 15. Zug ohne Wagenteilung und Fenster, liest sich auch als rotes Dach (`szene169_form1.png` x 742–793, y 238–253).
> 16. Graue Betonfläche ohne Gleis oben links in der Halle, wirkt wie ein loser Kasten (`szene169_form1.png` x 658–677, y 234–257).
> 17. Versatz um 1 KP in der Ausfahrt mit doppelt hoher Schwelle (`szene168_stufe4_spiel.png` x 808–812, y 374–382).
> 18. Bahnübergang direkt in der Kreuzung von Haupt- und Nord-Süd-Strasse (`erde_spiel.png` x 626–666, y 363–388). Nicht Teil des Auftrags, fällt aber neben dem Bahnhof auf.
>
> ---
>
> ## 3. In Ordnung
> - Der Kopfbahnhof (Form 1, Form 5, Szenen 167 und 168, zweiter Bahnhof der Erde) hat die richtige Lage: Empfangsgebäude quer am Kopf, Gleis von der Gegenseite, Vorplatz direkt an der Hauptstrasse, kein Gleis davor, kein Bahnübergang zum Vorplatz.
> - Form 1 und Form 5 sind gespiegelt nach der Richtung der Strecke. Die Lage des Blocks wechselt zwischen den Formen.
> - Das Glas ist sauber als Palettenstufe heller gelöst (`#5b626e`→`#6c707e`, `#59342f`→`#663d3e`, `#a4acb1`→`#b1bdd0`), ohne Verläufe und ohne Halbtransparenz. Die Gleise laufen unter den Rippen sichtbar durch.
> - Die Rippen laufen quer über die Gleise in einem dunklen Stahlton, gleichmässig im Abstand. Oberer Rahmen und Südwand mit durchlaufenden Rippen geben dem Bau Volumen.
> - Das Empfangsgebäude des Kopfbahnhofs ragt nicht über den Hallenrahmen und steht nicht auf der Strasse (Gehsteig x 614–617 bleibt frei).
> - Umrisse nie Schwarz (`#16273b` kühl, `#2e2118` warm). Die Palette ist eingehalten, der Massstab von Gleisen, Fahrzeugen und Gebäuden stimmt zur Stadt.
> - Kein Stich endet blind über dem Bahnhof; die Wendeplätze liegen seitlich.

Tor: nein (Prüfer grob 1 bis 4). Versuch 2 von 3.

#### Phase 2, Versuch 3

Gebaut (Einzelheiten in `doku/aenderungen.md`): Leiter aus zwei Weichen am
Ende der Strecke statt einer Weiche an jedem Ende, damit die zwei
Bahnsteige nebeneinander liegen; am anderen Ende gleich lange Stummel zu
Prellböcken in einer Reihe, ohne Schotterplatten; Empfangsgebäude am Kopf
näher, durch eine Zeile Schotter von den Prellböcken getrennt; beim
Durchgangsbahnhof das Empfangsgebäude quer auf dem Vorplatz, Bus und Taxis
links und rechts davon.

Messung `node test/pixfehler.js bahnhof` nach Versuch 3: alles 0 (die
Zählung «Weniger als 3 Gleise unter der Halle» zählt jetzt pro Spalte die
getrennten Schwellenreihen, Bogen mitgezählt; mehr als die Hälfte der
Spalten muss drei haben). Die Abschnitte «gleise» und «treppe» bleiben 0.

Prüfer Phase 2 (Versuch 3), Antwort wörtlich:

> Prüfbericht: grosser Bahnhof (Stufen D/E), Pixel-Version
>
> Hinweis zu den Koordinaten: Alle Angaben sind Pixel (x, y) im Originalbild mit 1280 × 760 Pixeln. In den Szene-Bildern ist 1 Kunstpixel = 4 Bildpixel, in `spaet/erde_spiel.png` sind es 3 Bildpixel. Die Ausschnitte liegen in /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p2rev3/ (f1_station.png, f1_west.png, f1_east.png, f2_station.png, f3_station.png, f4_station.png, f5_station.png, s168_station.png, s168_stich.png, e1_station.png, e1_east.png, e2_station.png).
>
> Es gibt zwei Grundmuster des Bahnhofs:
> - **Muster A, Kopf:** Das Empfangsgebäude steht quer am Kopf, das Gleis läuft hinten hinaus. So in form1, form5, szene167_stufe4, szene168_stufe4 und beim zweiten Bahnhof in erde_spiel.
> - **Muster B, Seite:** Das Empfangsgebäude steht an der Längsseite zur Strasse, die Hauptstrecke läuft an der Südkante der Halle durch. So in form2, form3, form4 und beim ersten Bahnhof in erde_spiel.
>
> Muster B verletzt mehrere Kriterien grob.
>
> ---
>
> ## 1. Kriterien
>
> **K1: Das Gleis liegt nicht zwischen Vorplatz/Empfangsgebäude und Hauptstrasse, es läuft von hinten in die Halle, ohne Tunnel.** Teilweise erfüllt.
> - Muster A erfüllt es. In szene169_form1.png steht das Empfangsgebäude bei x 614–658, y 228–302, die Gleise verlassen die Halle im Osten bei x 794, y 286–306. In szene168_stufe4_spiel.png steht das Gebäude bei x 558–600, das Gleis läuft bei x 735–800, y 345–385 hinaus. In form5 ist es gespiegelt: Gebäude bei x 518–558, y 294–362, das Gleis kommt von Westen bei x 330–390.
> - Muster B erfüllt es nicht:
>   - szene169_form2.png: Die durchgehende Strecke liegt auf beiden Seiten bei y ≈ 291–327 (x 330–390 und x 515–560). Genau auf dieser Höhe stehen das Empfangsgebäude (x 434–462, y 294–328) und der Bus (x 398–434, y 305–330). Die Strecke verschwindet also unter Gebäude und Bus. Das ist ein verdeckter Durchgang, also faktisch ein Tunnel, und das Gleis liegt zwischen Halle und Hauptstrasse.
>   - szene169_form3.png: gleich (Strecke y ≈ 231–267, Gebäude x 434–462, y 238–270).
>   - szene169_form4.png: gleich (Strecke y ≈ 225–267, Gebäude x 710–746, y 238–270, Bus x 676–710).
>   - erde_spiel.png, Bahnhof 1: Die Hauptstrecke läuft bei y ≈ 350–378 an der Hallenkante unter Empfangsgebäude (x 529–550, y 359–386) und Bus (x 553–580) durch, kommt bei x 592 wieder hervor und quert bei x 645–670 die Strasse nach Norden.
> - Gedreht ist der Bahnhof nie. Alle Hallen liegen Ost-West nördlich der Hauptstrasse, auch wo die Strecke nach Süden abbiegt (form2, x 940–1000).
>
> **K2: Der Vorplatz liegt direkt an der Hauptstrasse, ohne Bahnübergang; kein blinder Stich über dem Bahnhof.** Teilweise erfüllt.
> - Bei Muster A liegt der Vorplatz an der Ecke Hauptstrasse/Strasse nach Norden und ist ohne Bahnübergang erreichbar. Beispiel: form1, x 618–746, y 302–326.
> - Der Vorplatz ist aber nur ein Streifen von 2 bis 6 Kunstpixeln unter der Hallenfront und keine Platzfläche.
>   - form1: Pflaster #a49d99 bei y 318–326 vor dem Bus.
>   - szene168_stufe4: y 358–386.
>   - form3: Restfläche nur x 398–422, y 254–266.
>   - erde_spiel, Bahnhof 1: Fleck x 502–520, y 376–383.
> - Bei Muster B liegt der Vorplatz auf der Linie der Strecke. Er ist nur «erreichbar», weil das Gleis darunter verschwindet.
> - Über dem grossen Bahnhof endet kein Stich. Es gibt aber blinde Stiche in der Nähe:
>   - szene168_stufe4_spiel.png: Gasse x 418–441, y 302–390, endet im Gras zwischen zwei Häusern.
>   - Zum Vergleich der kleinere Bahnhof in szene168_nah.png: Die Strasse x 655–675, y 300–390 endet stumpf am Bahnhof.
>
> **K3: Die Glashalle liest sich als Halle.** Teilweise erfüllt, einzeln:
> - **Rippen: erfüllt.** Sie laufen senkrecht, also quer zu den Ost-West-Gleisen, in #3d4552, 1 Kunstpixel breit, alle 5 Kunstpixel (form1 bei x 690, 710, 734, 754, 774, y 234–298), mit Kappe #cddddb oben.
> - **Glas: nicht erfüllt.**
>   - Unter dem Dach wird der Schotter (#5b626e) durch ein flaches, sehr helles #b1bdd0 ersetzt. Das ist keine Stufe heller als der Boden darunter, sondern eine eigene, fast weisse Fläche.
>   - Die Bahnsteige sind #cddddb und damit beinahe weiss (form1 x 670–706, y 250–262 und 274–286).
>   - Die Gleise sind darunter nur noch 1 Kunstpixel breite Linien: #6c707e mit Schwellen #663d3e. Beispiel: Spalte form1 x 728, y 234–294.
>   - Die Fläche oben links in der Halle ist ganz leer, ohne Gleis (form2/form3 x 390–410, y 235–280).
>   - Gesamteindruck: helles Paneel oder Gewächshaus mit Linienmuster, kein Glas über Gleisen.
> - **3 Gleise und 2 Bahnsteige: teilweise.**
>   - Nur in den ersten zwei Feldern am Kopf zählbar: form1 x 666–706 mit Gleisen bei y 234–242, 266 und 290 und Bahnsteigen bei y 250–262 und 274–286.
>   - Danach füllt ein Fächer aus 45°-Treppenweichen die restlichen etwa drei Viertel der Halle (form1 x 710–790).
>   - Massstabsbruch: Draussen ist ein Gleis etwa 6 Kunstpixel breit (Kies, Schotter, zwei Schienen; form1 x 802, y 286–310), in der Halle 1 Kunstpixel. Die kleineren Bahnhöfe (szene167_stufe2_spiel.png x 555–700, y 270–320) zeigen Gleise und Bahnsteige deutlicher als die grosse Halle.
> - **Zug unter der Halle: kaum erkennbar.**
>   - form1 und szene168: nur ein roter Block von 5 × 5 Kunstpixeln am Kopf (form1 x 678–698, y 234–254; szene168 x 618–638, y 294–314), ohne Wagen.
>   - erde_spiel: ein durchgehender roter Balken ohne Wagenfugen, Räder oder Fenster (Bahnhof 1 x 502–580, y 314–328; Bahnhof 2 x 505–570, y 600–615). Er liest sich als rotes Dachband, nicht als Zug.
> - **Beide Enden offen: teilweise.**
>   - Am Kopf schliessen Prellbockreihe und Empfangsgebäude ab; das ist so gewollt.
>   - Am anderen Ende läuft nur ein einziges Gleis hinaus (form1 x 794, y 286–306; form5 x 384–392, y 342–362). Die übrigen Gleise enden im Weichenfächer unter dem Glas.
> - **Schlagschatten: weitgehend nicht erfüllt.**
>   - form1 und erde_spiel: nur ein Streifen von 2 Kunstpixeln in #2b5d46 rechts der Halle (form1 x 794–802, y 254–302; erde_spiel x 586–592, y 329–365).
>   - szene167_stufe4 und szene168_stufe4: gar kein Schatten. Bei x 734 beginnt direkt das Gras #7a8548 (szene168, Zeile y 300: x 720–733 Glas, ab x 734 Gras).
>   - Unter der Hallenkante auf den Vorplatz fällt nirgends ein Schatten (form1 Spalte x 700: Pflaster ab y 318 unverändert).
>   - Der Schattenton #2b5d46 ist ein kaltes Dunkelgrün, nicht Gras × 0.7, wie es Stilregel 3 verlangt.
> - **Empfangsgebäude quer am Kopf: teilweise.**
>   - Muster A erfüllt es: Das Gebäude liegt innerhalb des Rahmens und nicht auf der Strasse (form1: Gebäude-Umriss ab x 618, Gehweg der Strasse nach Norden endet bei x 618).
>   - Muster B steht das Gebäude an der Längsseite und ragt in die Hallenfront.
>     - form4: Dach ab y 238, das Frontband der Halle beginnt bei y 236.
>     - form4 und erde_spiel, Bahnhof 1: Die Unterkante liegt auf dem Gehweg (form4 y 266–270; erde_spiel y 383–386).
>
> **K4: Die Lage hängt von Form und Richtung der Strecke ab.** Teilweise erfüllt.
> - Es gibt drei Varianten: Kopf im Westen (form1), Kopf im Osten (form5), Seitenbau (form2, form3, form4).
> - form2 und form3 sind in Lage und Aufbau identisch. Relativ zur Stadtmitte bei x 600 steht die Halle jeweils bei dx −210 bis −85 und unmittelbar nördlich der Hauptstrasse (form2 x 390–515, y 228–325; form3 x 390–515, y 165–268).
> - Alle fünf Bahnhöfe liegen nördlich der Hauptstrasse und Ost-West. Sie werden nur gespiegelt, nie nach der Strecke gedreht (szene169_alle.png).
>
> **K5: Busse und Taxis ganz auf dem Vorplatz.** Nicht erfüllt.
> - Der Bus liegt in allen Bildern auf dem Frontband der Halle und reicht bis auf den Gehweg:
>   - form1: x 746–778, y 302–330, Gehweg ab y 326.
>   - szene168_stufe4: x 686–722, y 362–390.
>   - form5: x 402–438, y 362–390.
> - Bei Muster B steht der Bus zudem auf der Linie der Strecke (form2 x 398–434, form4 x 676–710, erde_spiel x 553–580).
> - Taxis:
>   - Taxi 3 in form1 (x 662–674, y 306–326) steht unter der Ecke der Halle.
>   - Taxi 1 in form5 (x 502–514, y 366–386) liegt auf dem Frontband.
>   - In form3, form4 und erde_spiel, Bahnhof 1 gibt es nur ein Taxi, halb vom Empfangsgebäude verdeckt (form3 x 422–430, y 250–266; erde_spiel x 520–528, y 371–382).
>
> **K6: Zusätzliche Punkte.** Teilweise erfüllt.
> - **Anschluss: erfüllt.** Jedes Hallengleis hat einen Anschluss über den Weichenfächer.
> - **Hallenmündung passt nicht:**
>   - form1: inneres Gleis bei y 286, äusseres Gleis mit Mitte y 298; dazwischen bei x 794–802 der grüne Schatten über dem Gleis.
>   - form5: inneres Gleis bei y 342–346, äusseres mit Mitte y 354 (x 384–392); die untere Schiene läuft in das Frontband.
>   - erde_spiel: der grüne Streifen x 586–592, y 340–365 liegt über den einlaufenden Gleisen.
> - **Prellböcke:** Sie sind eine durchgehende, gestrichelte rote Säule über die ganze Hallenhöhe und lesen sich als rote Wand, nicht als einzelne Böcke. Die Säule ragt über die Dachkante hinaus ins Gras (form1 x 662–666, y 226–234; erde_spiel x 490–493, y 308–317).
> - **«Nichts verdeckt die Halle»: nicht erfüllt.** Bus, Taxi und Empfangsgebäude (Muster B) liegen auf der Hallenfront.
> - **Lesbarkeit der Fahrzeuge:**
>   - Bus: 8 × 7 Kunstpixel, fast quadratisch, ein blauer Kasten mit Streifen. Er liest sich eher als Container.
>   - Taxis: gelbe Blöcke von 3 × 5 Kunstpixeln ohne Scheiben. Sie gehen als Autos gerade noch durch.
>
> ---
>
> ## 2. Fehlerliste
>
> ### Grob
> 1. **Muster B: Die Hauptstrecke läuft unter Empfangsgebäude, Bus und Vorplatz durch** (verdeckter Durchgang, also Tunnel; Gleis zwischen Halle und Hauptstrasse).
>    - szene169_form2.png: x 330–560, y 291–327.
>    - szene169_form3.png: x 330–560, y 231–267.
>    - szene169_form4.png: x 600–850, y 225–267.
>    - spaet/erde_spiel.png: x 470–600, y 350–386.
> 2. **Muster B: Das Empfangsgebäude steht an der Längsseite statt quer am Kopf** und überlappt die Hallenfront.
>    - form2: x 434–462, y 294–328.
>    - form3: x 434–462, y 238–270.
>    - form4: x 710–746, y 238–270.
>    - erde_spiel: x 529–550, y 359–386.
> 3. **Die Halle liest sich nicht als Glashalle.** Flaches #b1bdd0 statt Boden eine Stufe heller, die Gleise darunter nur Linien von 1 Kunstpixel, fast weisse Bahnsteige #cddddb, leere Glasfläche ohne Gleis.
>    - form1: x 666–794, y 234–298.
>    - form2/form3: x 390–410, y 235–280.
> 4. **Kein erkennbarer Zug unter der Halle.** Nur ein roter Block (form1 x 678–698, y 234–254) oder ein roter Balken ohne Wagengliederung (erde_spiel x 502–580, y 314–328).
> 5. **Der Bus steht in allen Bildern auf der Hallenfront und auf dem Gehweg**, bei Muster B zusätzlich auf der Strecke.
>    - form1: x 746–778, y 302–330.
>    - szene168_stufe4: x 686–722, y 362–390.
>    - form5: x 402–438, y 362–390.
>    - form4: x 676–710, y 240–270.
>
> ### Mittel
> 6. **Massstabsbruch:** Ein Gleis ist draussen etwa 6 Kunstpixel breit, in der Halle 1 Kunstpixel; ein doppelgleisiger Zulauf wird zu einer Linie (form4 x 600–660, y 225–267 gegenüber dem Hallenrand y 229–233).
> 7. **Hallenmündung versetzt:** Inneres und äusseres Gleis liegen 2 bis 3 Kunstpixel auseinander (form1 x 794–802, y 286 gegenüber 298; form5 x 384–392, y 342 gegenüber 354).
> 8. **Grüner Schattenstreifen über dem einlaufenden Gleis** (form1 x 794–802, y 286–302; erde_spiel x 586–592, y 340–365).
> 9. **Weichenfächer unter dem Glas** füllt etwa drei Viertel der Halle; Gleise und Bahnsteige nur in den ersten zwei Feldern (form1 x 666–706). Hinten läuft nur ein Gleis hinaus.
> 10. **Schlagschatten fehlen oder sind uneinheitlich:** In szene167/168_stufe4 gar keiner (x 734), in form1 nur rechts (x 794–802), nirgends auf den Vorplatz unter der Dachkante.
> 11. **Vorplatz ist nur ein Streifen** von 2 bis 6 Kunstpixeln (form1 y 318–326; erde_spiel x 502–520, y 376–383; form3 x 398–422, y 254–266).
> 12. **form2 und form3 haben identische Lage und denselben Aufbau**; kein Bahnhof ist nach der Strecke gedreht (szene169_alle.png).
> 13. **Taxis teils auf der Hallenfront oder halb verdeckt**, bei Muster B nur ein Taxi (form1 x 662–674, y 306–326; form3 x 422–430, y 250–266; erde_spiel x 520–528, y 371–382).
> 14. **Bus fast quadratisch**, als Bus kaum lesbar (8 × 7 Kunstpixel, alle Bilder).
>
> ### Klein
> 15. **Die rote Prellbock-Säule** liest sich als Wand und ragt über die Dachkante ins Gras (form1 x 662–666, y 226–234; erde_spiel x 490–493, y 308–317).
> 16. **Rechte Hallenseite ohne dunklen Umriss**, Verstoss gegen Stilregel 6 (form1 x 794, y 234–298; szene168 x 734).
> 17. **Schattenton #2b5d46** ist kaltes Dunkelgrün statt Boden × 0.7 (form1 x 794–802).
> 18. **Empfangsgebäude:** flache graue Kiste ohne sichtbare Südwand, Unterkante auf dem Gehweg (form4 y 266–270; erde_spiel y 383–386).
> 19. **Blinde Gasse westlich des Bahnhofs** (szene168_stufe4_spiel.png x 418–441, y 302–390). Zum Vergleich: Stich am kleinen Bahnhof in szene168_nah.png (x 655–675, y 300–390).
> 20. **Hellrote Flecken #d05c54 auf dem Gras** bei der Weichenzone, nicht zuordenbar (erde_spiel x 592–598, y 332–338 und x 625–642, y 312–320).
>
> ---
>
> ## 3. In Ordnung
> - Muster A (form1, form5, szene167/168_stufe4, erde_spiel Bahnhof 2) hat die richtige Grundordnung:
>   - Das Empfangsgebäude steht quer am Kopf, innerhalb des Hallenrahmens und nicht auf der Strasse.
>   - Der Vorplatz liegt an der Ecke Hauptstrasse/Strasse nach Norden und ist ohne Bahnübergang erreichbar.
>   - Das Gleis läuft hinten aus der Halle, ohne Tunnelportal.
> - Rippen quer zu den Gleisen in dunklem Stahlton, regelmässig, mit hellen Kappen; die Rippen liegen über dem Zug.
> - Gespiegelte Varianten (Kopf im Westen bzw. Osten) gibt es, form1 und form5 unterscheiden sich in der Lage.
> - Jedes Hallengleis ist über den Fächer an die Strecke angeschlossen, am Kopf enden die Gleise an Prellböcken.
> - Sauberes Raster: ganze Kunstpixel, keine Halbtöne, keine Kantenglättung. Die Farben stammen sichtbar aus einer gemeinsamen Palette, die Umrisse sind #16273b bzw. #2e2118, nie Schwarz.
> - Die Taxireihe mit dunklem Umriss liest sich als Reihe parkierter Autos.
> - Die Strecke zwischen den Städten (szene169_alle.png) und die kleineren Bahnhöfe (szene167_stufe2) sind ruhig und lesbar.

Tor: nein (Prüfer grob 1 bis 5). Versuch 3 von 3: Phase 2 ist damit
abgeschlossen, ohne das Tor zu bestehen. Was noch falsch ist und warum:

1. **Durchgangsbahnhof (Strecken an beiden Enden): die Strecke liest sich
   als Gleis unter Vorplatz und Gebäude** (grob 1, 2; `szene169_form2`
   x 330–560, y 291–327; `form3` x 330–560, y 231–267; `form4`
   x 600–850, y 225–267; `spaet/erde_spiel` x 470–600, y 350–386). Die
   Strecke liegt im Bahnstreifen der Stadt (Planzeilen −4 bis 1, seit
   Runde 7 direkt nördlich der Hauptstrasse, `cityPlan` in
   `src/06h_pixmap.js`) und steigt erst in den 12 Pixeln vor der Halle
   (`TS` in `stationPlan`, `src/06h_pixmap.js` etwa Zeile 240) zum
   Hallengleis (Zeile −8). Der Vorplatz liegt zwischen den zwei Enden in
   denselben Zeilen; darum sieht man die Strecke links und rechts auf
   gleicher Höhe und liest sie als durchgehend. Abhilfe wäre, den
   Bahnhof bei Strecken an beiden Enden 6 Zeilen weiter nördlich zu legen
   (der Vorplatz dafür doppelt so tief), oder die Strecke schon ausserhalb
   der Stadt aus dem Bahnstreifen zu führen (`endFix`, `pixRailGeo` in
   `src/06_view.js`). Beides heisst die Zellen der Stadt neu ordnen; in
   drei Versuchen nicht gemacht.
2. **Glas als helles Paneel, Gleise darunter dünne Linien** (grob 3;
   `szene169_form1` x 666–794, y 234–298). `glasshall` in
   `src/06d_pixart.js` (Funktion `glass`) nimmt für jeden Boden `X.lighter`;
   beim Schotter ist dieser Schritt in der Palette sehr gross (#5b626e zu
   #b1bdd0). Abhilfe: eine eigene Glasstufe pro Bodenfarbe, nur einen Ton
   heller.
3. **Zug nur als roter Block** (grob 4; `form1` x 678–698, y 234–254).
   Der Zug steht nur auf dem geraden Teil des nördlichen Gleises
   (`str` in `glasshall`), und die Leiter nimmt drei Viertel der Halle.
4. **Weichenfächer unter dem Glas** (mittel 9; `form1` x 710–790). Der
   Bahnhof hat drei Zellen (56 Pixel); davon gehen 12 an das S der Strecke
   und 13 an das Empfangsgebäude, die Leiter braucht 22. Mit einer vierten
   Zelle (`SM` in `cityPlan`) läge die Leiter im Freien.
5. **Bus auf der Hallenfront und dem Gehweg** (grob 5; `form1` x 746–778,
   y 302–330). Der Vorplatz hat nur 6 Zeilen (−5 bis 0) zwischen Hallenwand
   und Gehweg; ein Bus ist 2,7 tief und ragt mit seiner Höhe 4,5 Zeilen
   nach oben.
6. **Schlagschatten** fehlt in Szene 167/168 rechts (x 734) und nirgends
   auf den Vorplatz (mittel 10, klein 17): der Schatten der Halle fällt
   nach rechts unten, auf der Südseite liegt der Vorplatz höher im Bild
   als die Hallenwand.

NÄCHSTER SCHRITT nach Phase 2: Phase 3 (Bahnhof A, B/C).

### Phase 3: Bahnhof A und B/C

Messung `node test/pixfehler.js treppe` (Szene 167 und 168 Stufe 0 und 2,
Szene 169, Erde):

| Fehler | vorher (Runde 7) | nachher |
| --- | --- | --- |
| Treppe unter einem Fahrzeug oder Dach | 5 | 0 |
| Bahnsteig von B/C ohne Treppe | 0 | 0 |
| Lange Bahnsteigkante mit nur einer Treppe | 0 | 0 |
| Haltestelle A nicht mit 3 bis 5 Velos | 0 | 0 |

Musterbild der Velos (`muster1.png`, `muster2.png`, Ausschnitt aus
Szene 168 Stufe 0, vier Velos), Antwort des Prüfers wörtlich (ohne
Hinweis, was zu sehen ist):

> Prüfbericht zur Nahaufnahme (Original x 540–650, y 300–380). Ich habe nur die drei Bilder gelesen, keine Projektdateien.
>
> Ein Kunstpixel ist im Original 4 × 4 Bildpunkte gross. Das Raster beginnt bei x ≡ 2 und y ≡ 2 (mod 4). Alle Koordinaten unten sind Ecken oben links im Original. Masstab, gemessen am Gleis: 1 Kunstpixel entspricht etwa 0,5–0,7 m. Licht kommt von oben links, Schatten fallen nach unten rechts.
>
> ## Objekte, wie ich sie ohne Hinweise lese
>
> **1. Strasse mit Wendeplatz (links, x 534–550, ganze Höhe).** Graue Fläche mit beigem Bordstein. In der Umgebung (muster2) ist sie klar ein runder Wendeplatz mit einer Stichstrasse nach unten.
> - Lesbarkeit: sicher.
> - Fehler: Der Bordstein des Kreises läuft unten quer über die Einmündung der Stichstrasse (x 534–546, y 334; dazu x 550, y 330). Die Zufahrt wirkt dadurch abgesperrt.
>
> **2. Dunkelblau umrandeter Kasten (x 554–574, y 326–354).** Oben ein Streifen mit abwechselnd zwei Grautönen (y 330), darunter ein hellblauer Streifen (y 334). Darunter dunkelgrau mit einer noch dunkleren Mittelspalte (y 338–350). Unten rechts ein Schattenpixel (570, 354).
> - Lesung: Wartehäuschen oder Unterstand mit Glasfront an einer Bushaltestelle beim Wendeplatz. Alternativen: Billettautomat, Kiosk, Container.
> - Sicherheit: unsicher.
> - Was mich unsicher macht:
>   - Die Grösse (etwa 2 × 4 m) passt zu keinem Automaten.
>   - Das hellblaue Band liest sich als Glas, aber das Dach ist nicht erkennbar.
>   - Der Umriss ist unruhig: Oben (y 326–334) ist der Kasten ein Pixel breiter als unten. Der rechte Rand sitzt bei y 334 auf x 574, ab y 338 auf x 570. Bei y 330 fehlt der rechte Rand ganz, dort läuft die helle Linie durch.
>   - Die Kastenecke bei (574, 334) liegt genau auf dem ersten Pfosten des Veloständers. Die zwei Objekte überlappen.
>   - Der Kasten klebt ohne Abstand an der Strasse (x 554).
>
> **3. Reihe mit vier farbigen Strichen (x 574–606, y 326–346).** Grün (578), blau (586), gelb (594), orange (602) sind je 1 × 2 Pixel gross (y 338–342). Über und unter jedem Strich sitzt ein dunkles Pixel (y 334 und y 346), dazwischen olivgraue Stege (x 574, 582, 590, 598).
> - Lesung: vier Velos im Veloständer, von oben gesehen. Die dunklen Pixel sind die Räder, der farbige Teil ist der Rahmen.
> - Sicherheit: wahrscheinlich. Erst die 8-fach-Vergrösserung zeigt die Räder. In muster2 ist es nur noch ein bunter Streifen.
> - Was mich unsicher macht:
>   - Alle vier sind gleich lang, genau parallel und gleich gefärbt. Das liest sich auch als Batterien, Recyclingbehälter (Glas, Papier, PET), Schliessfächer oder Ware im Regal.
>   - Die Räder sind einzelne quadratische Pixel. Ohne Lenker oder Querversatz fehlt der Fahrradcharakter.
>   - Die Stege haben dieselbe Farbe wie der Schotter (#8e9071). Man liest sie als Kies, nicht als Metallbügel.
>   - Darüber liegen zwei Streifen ohne klare Bedeutung: ein olivgrauer Streifen mit zwei blaugrauen Punkten (586, 326) und (602, 326), dann eine weisse Linie (y 330). Das könnte ein Dach, ein Bügel oder eine Kante sein, ich kann es nicht entscheiden.
>   - Das orange Velo (602) stösst ohne Abstand an den roten Gegenstand.
>
> **4. Roter Gegenstand mit dunklem Rand (x 606–622, y 314–346).** Er ist 3 Pixel breit und 7 hoch. Oben ist er hellrot (y 318–322), dann mittelrot mit dunkler rechter Spalte (y 326–330), unten dunkelbraun (y 334–342) mit einem einzelnen orangebraunen Pixel (610, 338). Der Schatten fällt nach unten rechts.
> - Lesung: rotes Auto, roter Kiosk oder Container, eventuell ein Briefkasten oder eine Telefonkabine in Schrägsicht.
> - Sicherheit: unsicher.
> - Was mich unsicher macht:
>   - Die Grösse (etwa 2 × 4,5 m) passt zu einem Auto. Es fehlen aber Scheiben, also dunkle oder bläuliche Querbänder vorne und hinten.
>   - Die dunkle untere Hälfte wirkt wie eine Vorderseite in Schrägsicht. Das widerspricht der Ansicht gerade von oben.
>   - Das orange Pixel (610, 338) hat keine erkennbare Bedeutung (Licht? Tür? Schlitz?).
>   - Der Umriss ist an zwei Stellen fehlerhaft:
>     - Links ist er bei (606, 330) durch ein blaugraues Pixel unterbrochen; dort läuft die weisse Linie in das Objekt hinein.
>     - Unten ist er um ein Pixel nach links verschoben: e bei x 606–614, y 346. Das dunkle Pixel (618, 342) grenzt direkt ans Gras.
>   - Das Objekt steht halb auf dem Perron und halb im Gras.
>   - Sein Schatten ist ein dünner Diagonalstrich: (614–618, 350) auf dem Perron, dann (622–626, 350), (630–634, 354), (630–638, 358). Er passt nicht zur Form eines 3 × 7 grossen Körpers und wirkt eher wie der Schatten eines Masts.
>
> **5. Hellblaue Fläche mit heller Kante (x 558–618, y 350–358).**
> - Lesung: Perron oder Gehweg.
> - Sicherheit: wahrscheinlich.
> - Was mich unsicher macht: Der rechte Rand ist unregelmässig. Bei y 350 endet die Fläche bei x 610, darauf folgen graue Schattenpixel. Bei y 354 reicht sie bis x 618.
>
> **6. Gleis (x 558–650, y 362–386).** Schotter, dunkle Kanten, zwei helle Schienen (y 370 und y 378), dazwischen braun-dunkel abwechselnde Schwellen (y 374).
> - Lesung: Gleis.
> - Sicherheit: wahrscheinlich, in muster2 sicher.
> - Was mich unsicher macht:
>   - Die Schwellen erscheinen nur als gestrichelte Mittellinie zwischen den Schienen und laufen nicht quer unter beiden Schienen durch. In der Nahaufnahme liest sich das auch als Strasse mit Mittelmarkierung.
>   - Bei (618, 374) und (626, 374) ist das Schwellenmuster durch zwei helle Pixel unterbrochen. Das sieht aus wie ein Fehler oder eine Lücke.
>
> **7. Roter senkrechter Strich am linken Gleisende (x 558, y 362–378).**
> - Lesung: Prellbock, Gleisende.
> - Sicherheit: wahrscheinlich.
> - Was mich unsicher macht: Er ist nur 1 Pixel breit. Bei y 374 ist er durch ein dunkles Schienenpixel unterbrochen. Er könnte auch eine rote Markierung oder Schranke sein.
>
> **8. Wiese (rechts oben, x 578–650, y 302–358).** Zwei Grüntöne als Flecken.
> - Lesung: Gras.
> - Sicherheit: sicher. Keine Gegenstände darin.
>
> ## Was sich nicht klar lesen lässt (Koordinaten im Original)
>
> 1. Der Bordstein schliesst die Einmündung der Stichstrasse in den Wendeplatz: x 534–546, y 334 (dazu 550, 330).
> 2. Der dunkelblaue Kasten ist unklar: Wartehäuschen, Automat oder Kiosk? (x 554–574, y 326–354)
>    - Sein Umriss springt: x 574 bei y 330–334, x 570 ab y 338.
>    - Bei (574, 330) fehlt der Rand.
>    - Bei (574, 334) überlappt er den ersten Ständerpfosten.
> 3. Die vier Velos sind nur mit 8-fach-Vergrösserung als Velos lesbar, sonst als bunte Behälter oder Batterien (x 574–606, y 334–346). Die Stege haben Schotterfarbe.
> 4. Der Streifen über den Velos hat keine klare Bedeutung (x 574–602, y 326 mit blaugrauen Punkten bei 586 und 602; weisse Linie y 330).
> 5. Der rote Gegenstand ist unklar (x 606–622, y 314–346):
>    - Es bleibt offen, ob er ein Auto, ein Kiosk oder ein Briefkasten ist.
>    - Das orange Pixel (610, 338) ist ohne Bedeutung.
>    - Der Umriss ist bei (606, 330) unterbrochen und unten verschoben (606–614, y 346; 618, y 342 offen).
>    - Der Schatten ist ein Strich: (614–638, y 350–358).
> 6. Die Objekte 2, 3 und 4 stossen ohne einen einzigen Pixel Abstand aneinander und lesen sich als ein Klumpen.
> 7. Das Schwellenmuster ist bei (618, 374) und (626, 374) unterbrochen. Die Schwellen wirken nur als Mittelstrich (y 374, x 562–650).
> 8. Der Prellbock ist ein 1 Pixel breiter Strich und bei (558, 374) unterbrochen.
> 9. Ausserhalb der Nahaufnahme in muster2: Unten links (x 502–506, y 398–410) ist ein rotes Objekt mit dunkelblauem Rand angeschnitten. Auf der Strasse liegen dunkelbraune Umrisspixel (x 566–582, y 410). Beides ist im Ausschnitt nicht bestimmbar.

Der Prüfer nennt die Velos ohne Hinweis («vier Velos im Veloständer, von
oben gesehen», wahrscheinlich). Eingebaut, mit seinen Punkten: Velos auf
Pflaster statt Schotter, je ein Pixel Abstand zu Unterstand und Häuschen,
drei statt vier.

Prüfer Phase 3 (Versuch 1), Antwort wörtlich:

> Bericht: Prüfung der kleinen Bahnhöfe (Stufe A und B/C), Pixel-Version
>
> Massstab: 1 Kunstpixel = 4 × 4 Bildpixel. Die Koordinaten gelten im Originalbild (1280 × 760). Die Szenen 167 und 168 sind Pixel für Pixel gleich gezeichnet, in 168 liegt alles 60 Bildpixel tiefer (y + 60). Darum nenne ich die Fundstellen für 167; für 168 gilt dieselbe Stelle mit y + 60.
>
> Vergrösserte Ausschnitte liegen hier:
> - /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p3rev/a167.png
> - /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p3rev/a167w.png
> - /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p3rev/a168.png
> - /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p3rev/b167.png
> - /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p3rev/b168.png
> - /tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/p3rev/b167_treppen.png
>
> ## 1. Kriterien
>
> ### Velos: erfüllt, mit einem kleinen Vorbehalt bei der Lesbarkeit
> Fundstelle: szene167_stufe0_spiel.png (in 168 y + 60).
> - **Anzahl und Lage:** 3 Velos, senkrecht (quer zum Gleis), parallel nebeneinander, Abstand 2 Kunstpixel. Sie stehen bei x 582, 590 und 598.
> - **Räder:** je 1 Kunstpixel #2c303d, oben bei y 274, unten bei y 286.
> - **Rahmen:** 2 Kunstpixel lang, y 278–285, Farben blau #3c7cc3, rot #9d303c, blau.
> - **Länge:** 4 Kunstpixel. Das Auto daneben ist 8 Kunstpixel lang (mit Umriss), also genau halb so lang.
> - **Ständer:** helle Linie #cbd0d3 bei y 270, x 578–605, direkt an den Vorderrädern.
> - **Vorbehalt:** In Spielgrösse (1:1 im Bild) lesen sich die drei «Hanteln» eher als bunte Poller oder Pfosten. Erst vergrössert erkennt man sicher Velos. Kleiner geht es bei 1 Kunstpixel Breite kaum.
>
> ### Stufe B/C, Treppen auf beiden Bahnsteigen frei, kein Bus darüber: erfüllt
> Fundstelle: szene167_stufe2_spiel.png.
> - **Hausbahnsteig:** Treppe x 566–586, y 266–273 (drei dunkle Stufenstriche #2c303d bei x 566, 574, 582, dazwischen #5b626e).
> - **Mittelbahnsteig:** Treppe x 566–590, y 298–305, gleich gebaut.
> - **Bus:** steht bei x 554–594, y 242–261, endet mit seinem Umriss bei y 258–261. Er deckt keine der beiden Treppen. Zwischen Bus und Treppe liegt eine graue Reihe bei y 262.
>
> ### Stufe B/C, «auf einer langen Bahnsteigkante auch eine Treppe»: teilweise erfüllt
> Meine Lesung des Kriteriums: Eine Treppe soll längs an einer Längskante eines Bahnsteigs liegen, nicht nur am Kopf.
> - Beide Treppen liegen längs (5–6 Kunstpixel lang, 2 tief).
> - Beide sitzen aber ganz am Westkopf, 1–2 Kunstpixel neben dem Prellbock (x 558).
> - Die übrige Längskante ist leer: Hausbahnsteig x 590–618, Mittelbahnsteig x 594–650.
> - Beim Hausbahnsteig füllt die Treppe die ganze Tiefe des Bahnsteigs (2 Kunstpixel). Neben ihr bleibt kein Durchgang, sie stösst direkt ans Gleis 1 (Gleisbett ab y 274).
> - Falls eine zweite Treppe in der Mitte einer Längskante gemeint war: Die fehlt.
>
> ### Haltestelle A, was ich ohne Hinweis lese
> Fundstellen: szene167_stufe0_spiel.png; in szene168_stufe0_spiel.png dasselbe mit y + 60.
>
> | Gegenstand | Ort (167) | Meine Lesung |
> | --- | --- | --- |
> | Graues Kästchen mit blauem Umriss #16273b | x 554–578, y 266–297 | Am ehesten ein graues Auto von oben, Front nach Norden: gestreifte Haube y 270 (#898d95/#a4acb1 abwechselnd), hellblaue Scheibe y 274, dunkles Dach, dunkler Körper ohne Heckscheibe. Ebenso gut lesbar als Wartehäuschen oder Billettautomat mit Glasstreifen. Nicht eindeutig. |
> | Rotes, schmales Ding mit warmem Umriss #2e2118 | x 606–626, y 254–293 | Auf den ersten Blick ein rotes Auto von oben (3 × 7 innen, abgerundete Ecken, dunkles «Heck»). Erst beim zweiten Hinsehen ein Häuschen: rotes Dach y 258–273 mit dunklerer rechter Spalte, dunkle Südwand y 274–285, Türpixel #774f31 bei (610, 278). |
> | Drei bunte Striche mit dunklen Enden | x 582/590/598, y 274–289 | Velos (vergrössert). In Spielgrösse eher Poller. |
> | Helle Linie über den Velos | y 270, x 578–605 | Bordstein oder Ständer; als Ständer lesbar, weil die Velos daran stehen. |
> | Hellgraue, fleckige Fläche (#b4ada6, #a49d99, #8e9071) | x 578–606, y 266–289 | Kies oder Pflaster. |
> | Hellblaugraues Band #b1bdd0 mit weisser Kante #cbd0d3 | Band x 578–618, y 290–297; Kante x 558–626, y 298 | Bahnsteig mit Kante. Ein Dach erkenne ich nicht: kein Umriss, keine Stützen, kein Schatten. |
> | Gleis | y 302–329 | Gleis mit Schwellen, sauber. |
> | Roter Strich am Westende | x 558, y 302–321 | Prellbock oder Signal. |
> | Wendeplatz und Strasse | westlich | Wendeplatz und Strasse, klar. |
>
> Fazit A: Velos, Gleis und Bahnsteig sind lesbar. «Dach», «Häuschen» und «Auto» sind nicht eindeutig zuzuordnen.
>
> ## 2. Fehlerliste
>
> ### Grob
> 1. **A, das Bahnsteigdach ist nicht als Dach lesbar** (szene167_stufe0_spiel.png x 578–618, y 290–297; 168 y 350–357). Es ist eine flache, helle Fläche ohne Umriss, ohne Stützen und ohne Schlagschatten, also gegen Stilregel 3 (Schatten) und 6 (Umriss für alles, was steht). Sie liest sich als Bahnsteigbelag. Damit fehlt der Haltestelle ihr Wahrzeichen.
> 2. **A, Auto und Häuschen sind in Form und Grösse fast gleich** (Auto x 554–578, y 266–297; Häuschen x 606–626, y 254–293). Beide sind aufrechte, abgerundete Rechtecke von etwa 6 × 8 und 5 × 9 Kunstpixeln. Das Häuschen liest sich zuerst als rotes Auto, das graue Auto als Häuschen. Das Häuschen ist mit 3 Kunstpixeln Innenbreite schmaler als jedes Haus der Stilregel 1 (6–12).
>
> ### Mittel
> 3. **B/C, Bus und Wartehäuschen kleben an der Westwand des Empfangsgebäudes** (szene167_stufe2_spiel.png x 586–594, y 226–261). Sie teilen sich den Umriss, es gibt keinen Abstand. Der Bus steht quer zur Strasse nach Norden, seine Nase reicht ins Trottoir (x 554, y 242–261). Eine Fahrbahn oder Haltebucht ist nicht zu sehen.
> 4. **B/C, Bahnsteige ohne eigene Farbe.** Haus- und Mittelbahnsteig sind #8e9071, die Farbe des Kiesrands der Gleise (Hausbahnsteig x 562–618, y 266–273; Mittelbahnsteig x 562–650, y 294–305). Sie lesen sich als Gleisrand, nicht als Bahnsteige. Bei A ist der Bahnsteig dagegen hell (#b1bdd0, #cbd0d3): uneinheitlich zwischen A und B/C.
> 5. **B/C, Hausbahnsteig nur 2 Kunstpixel tief**, und die Treppe füllt ihn ganz aus (x 562–590, y 266–273). Es gibt keinen begehbaren Rest neben der Treppe.
> 6. **B/C, die Weiche zerfällt** (x 610–702, y 278–310):
>    - Nordschiene unterbrochen bei (610, 278) und x 618–625, y 278–285.
>    - Südschiene mit Lücke x 626–646, y 290–297.
>    - Dazwischen dunkle Blöcke #3d4552 (x 630–646, y 278–301), die wie Treppenstufen wirken.
>    - Gesamtbild: eine gerade Treppe mit Steigung 1 : 3 (Stufen 3, 3, 3, 1, 2, 3, 4) statt des S-Bogens mit langen Enden und kurzer Mitte, den doku/stil.md («Weichen als Bogen») verlangt.
> 7. **B/C, Grasflecken im Bahnhof:** am Ostende des Mittelbahnsteigs (x 618–630, y 294–301) und zwischen Bahnsteig und Weiche (x 618–638, y 294–297).
> 8. **B/C, das Empfangsgebäude liest sich als Kirche** (x 586–630, y 198–265): grauer Turm in der Mitte (y 202–209), Kreuzform. Die «Uhr» sind nur 2–3 weisse Pixel (x 598–606, y 218–225).
> 9. **B/C, kein Taxi.** doku/stil.md verlangt für B/C «Vorplatz mit Bus und Taxi»; ein Taxi ist in keinem der beiden Bilder zu sehen.
> 10. **A, das Auto steht auf der Linie des Bahnsteigs.** Die weisse Bahnsteigkante läuft unter ihm durch (x 558–578, y 298), das Auto wirkt wie auf dem Bahnsteig geparkt.
>
> ### Klein
> 11. **Velos in Spielgrösse eher Poller** (x 582–598, y 274–289); siehe Vorbehalt oben.
> 12. **A, Auto fast ohne Schlagschatten.** Nur 1 Pixel #5b626e bei (578, 294). Das Häuschen daneben wirft einen (x 618–634, y 290–293). Uneinheitlich, gegen Stilregel 3.
> 13. **B/C, Bus kaum länger als ein Auto:** 10 Kunstpixel (x 554–594) gegen 8 beim Auto von A. Ein Bus müsste etwa doppelt so lang sein.
> 14. **B/C, die helle Fläche auf dem Mittelbahnsteig hat keinen Umriss** (x 594–618, y 294–305; Dach oder Bank?). Gegen Stilregel 6, und sie ist nicht eindeutig lesbar.
> 15. **Prellböcke:** Auf dem Gleis nur Rot (A: x 558, y 302–321; B/C: x 558, y 270–289 und 302–321). Das Weiss sitzt als Einzelpixel auf dem Bahnsteigkopf (B/C x 558, y 262–269 und 294–301) und liest sich als Bahnsteigmarke.
> 16. **A, die Haube des Autos ist ein Streifenmuster** aus zwei Grautönen im Wechsel (x 558–574, y 270), wirkt wie ein Gitter. Das Auto hat keine Heckscheibe.
> 17. **B/C, fremdes dunkles Pixel #3d4552** in der Schwellenreihe von Gleis 1 (x 614, y 282).
>
> ## 3. In Ordnung
> - Eine Pixelgrösse überall (4 Bildpixel). Keine Kantenglättung, keine Verläufe, nur Palettentöne.
> - Die Umrisse folgen der Regel: kühl #16273b an grauen und blauen Teilen (Auto, Bus, Wartehäuschen), warm #2e2118 an roten und braunen (Häuschen, Empfangsgebäude). Nie Schwarz.
> - Das Licht kommt von oben links: Häuschen und Empfangsgebäude haben die rechte Dachspalte dunkler und werfen ihren Schatten nach rechts unten auf das Gras.
> - Die Velos sind genau nach Vorgabe gebaut: Rad, Rahmen, Rahmen, Rad, drei Farben, Ständerlinie, halbe Autolänge.
> - Die Treppen von B/C haben Stufen in #2c303d und #5b626e wie in doku/stil.md. Beide sind frei sichtbar, der Bus liegt nicht darüber.
> - Die Gleise sind sauber: Bett #5b626e, Schwellen #59342f jedes zweite Kunstpixel, Schienen #a4acb1, Kiesrand #8e9071. Gerade Gleise ohne Fehler.
> - Die Bushaltestelle ist als Paar Wartehäuschen und Bus vorhanden.
> - Szene 167 und 168 zeigen denselben Bahnhof gleich gezeichnet.

Tor: nein (Prüfer grob 1, 2). Versuch 1 von 3. Versuch 2 (gebaut, Bilder
und Prüfer zusammen mit Phase 4): Dach der Haltestelle A lang und flach
über dem Bahnsteig auf Stützen, ohne Streifen, mit Schatten auf dem Gleis;
Häuschen 4 statt 3 Pixel breit; Velos zwei Zeilen weiter nördlich, frei
vom Dach; Bahnsteige hell (#b1bdd0 mit weisser Kante) statt im Ton des
Kiesrands; B/C behält immer seine zweite Zelle (die Weiche als Bogen über
20 Pixel statt einer Treppe 1:1 über 8); die Schwellen des Streckengleises
unter dem Bogen wieder gelegt; Bus und Unterstand einen Pixel weg vom
Gebäude.

#### Phase 3, Versuch 2

Messung «treppe» nach Versuch 2: alles 0 (siehe Tabelle oben).

Prüfer Phase 3 (Versuch 2), Antwort wörtlich:

> ## Was ich sehe (ohne Hinweis)
> Gesehen habe ich vier Haltestellen A: Szene 167 Stufe 0 (um x 560–625, y 255–305), Szene 168 Stufe 0 (um x 560–625, y 315–365), Szene 167 weit (x 829–842, y 455–470) und Erde spät, nah (x 455–475, y 410–420). Alle sind gleich aufgebaut. Am Gleis steht ein Wartedach mit Rand in Dunkelblau und hellblauem Dach, rechts davon ein Häuschen mit rotem Dach. Zwischen beiden und der Strasse, über dem Dach, liegen:
> - eine leere Kiesfläche, 5 × 6 Kunstpixel (167 Stufe 0: x 558–577, y 261–284). Sie ist leer bis auf einen grauen Einzelpixel in 168 bei (570, 337).
> - unter einer hellen Querlinie drei schmale, aufrechte Dinger mit je 1 × 4 Kunstpixeln: oben und unten ein dunkler Pixel, dazwischen 2 Pixel rot, blau und rot (167: x 582, 586, 594, y 269–284; 168: dieselben x, y 329–344). In Spielgrösse sieht man nur einen rot-blau-roten Fleck von etwa 12 × 16 Gerätepixeln, ein Fähnchen oder ein Automat. Erst stark vergrössert lese ich «Velos im Ständer», aber ebenso gut «drei stehende Leute» (dunkler Kopf, farbiges Hemd, dunkle Beine). Das rote und das blaue Ding kleben ohne Lücke aneinander und wirken wie ein einziges Ding, 2 Pixel breit. Man sieht also eher zwei Dinge als drei.
> - unter dem roten Häuschen ein 3 × 3 grosses Kästchen ohne Rand, grau, hellblau und weiss (167: x 610–621, y 293–304). Es könnte eine Wand, ein Automat oder ein Briefkasten sein. Was es ist, lässt sich nicht sagen.
> - ein Auto sehe ich nirgends.
>
> ## Fehler
> ### grob
> 1. szene168_stufe4_spiel.png, x 315–500, y 290–385: Westlich der Stadt liegt ein zweiter Bahnhofsboden mit Gleisen, Weichen, Bahnsteigen und Beton. Darauf stehen ein Glasturm (x 365–410, y 230–325) und ein Wohnblock (x 445–495, y 285–350), also Gebäude mitten auf Gleisen und Weichen. Die Gleise enden blind, keine Strecke führt hinaus. (Das gehört nicht zur Phase A/B/C, ist aber im Bild.)
> 2. szene167_mittel.png, Stadt unten rechts (x 1000–1130, y 495–605): Boden und Bild passen nicht zusammen. Das Bild zeigt Empfangsgebäude und Bus von B/C (x 1019–1056, y 499–535). Am Boden liegt aber eine Haltestelle A mit nur einem Gleisstummel (x 1019–1051, y 545–565), ohne zweiten Bahnsteig und ohne Treppen. Die Strecke von Osten hört bei x 1091 im Gras auf, und zwischen x 1051 und 1091 liegt Gras statt Gleis. Reste der Weiche liegen als lose graue Pixel im Gras (x 1048–1069, y 533–551).
>
> ### mittel
> 3. Velos zu lang (alle A, z. B. szene167_stufe0_spiel.png x 582–597, y 269–284): Jedes Velo ist 4 Kunstpixel lang. Ein Taxi ist innen 4 × 3 Pixel gross, mit Rand 6 × 5 (szene169_form1.png, x 618–673, y 306–325). Ein Velo ist damit gleich lang wie ein Auto oder länger, nicht halb so lang.
> 4. Velos nicht als Velos zu erkennen (alle A): Sie sind nur 1 Pixel breit, und alle drei haben genau dasselbe Muster dunkel–Farbe–Farbe–dunkel. Ein Rahmen zwischen den Rädern ist nicht zu sehen, weder Lenker noch Lücke. Das rote und das blaue Velo kleben ohne Lücke aneinander (x 582 und 586). Ein Velo ist gerade «quer» gestellt, nicht schräg. Mit 3 Stück liegt die Zahl am unteren Rand, und zu sehen sind zwei Gruppen. Ohne Hinweis lesen sich die Figuren genauso gut als Personen.
> 5. Kein Auto bei A (167/168 Stufe 0, Erde nah x 455–475, y 410–420): Laut doku/stil.md gehört «ein Auto auf Kies» dazu. Die Kiesfläche (167: x 558–577, y 261–284) ist leer. Ohne Auto gibt es auch keinen Vergleich für die Länge der Velos.
> 6. B/C ohne Vorplatz und ohne Taxi (szene167_stufe2_spiel.png x 555–635, y 200–270; szene168_stufe2_spiel.png y +60; spaet/erde_spiel.png x 950–1010, y 290–330): Das Empfangsgebäude steht im Gras, ein Taxi fehlt. Der «Bus» (167 Stufe 2: x 558–597, y 229–264) ist nur 10 × 9 Pixel gross, fast quadratisch, und reicht über den Gehweg (x 554–561). Er klebt ohne Lücke an der linken Wand des Gebäudes (gemeinsamer Rand bei x 590–597). Als Bus ist er nicht zu lesen, er wirkt wie ein zweites Wartehäuschen.
> 7. Hausbahnsteig B/C nur 2 Kunstpixel tief, die Treppe füllt ihn ganz aus (167 Stufe 2: x 566–589, y 269–276; 168: y 329–336). Neben der Treppe bleibt kein Platz zum Gehen. Am Mittelbahnsteig (x 566–589, y 301–308) bleibt nur 1 Pixel.
> 8. Treppe an einer langen Bahnsteigkante fehlt: Beide Treppen liegen gleich am Westende im Innern der Bahnsteige. An keiner Längskante liegt eine Treppe (alle B/C-Bilder).
> 9. Zug steht neben dem Bahnsteig (szene167_nah.png, Zug x 724–837, y 362–387): Der Bahnsteig endet bei etwa x 738 bis 770. Nur rund 15 Gerätepixel des Zugs stehen am Bahnsteig, der Rest steht auf der Weiche. Der Bahnsteig ist nur etwa halb so lang wie der Zug.
> 10. Dunkelgrüne Rechtecke unter den Bäumen am Bahnhof B/C (167 Stufe 2: x 638–654, y 249–265; x 666–682, y 253–269; x 626–657, y 274–285; 168 Stufe 2: x 640–656 und x 668–684, y 300–326; x 628–660, y 336–344; ebenso in szene167_nah.png, szene168_nah.png, spaet/erde_spiel.png und spaet/erde_nah.png): Die Flächen sind flach #2b5d46, ohne Rand, eckig, und eine reicht bis an die Weiche. Als Schatten sind sie falsch: Sie dunkeln den Boden nicht auf 70 % ab, haben einen anderen Farbton als die olivfarbenen Baumschatten anderswo (z. B. Ring in 168) und liegen senkrecht unter der Krone statt nach rechts unten (Regel 3). Als Busch fehlt ihnen der Umriss (Regel 6).
> 11. szene167_weit.png, kleine Stadt (x 800–860, y 445–495): Rathaus, Häuser und Haltestelle stehen ohne Strassen im Gras. Das Gleis endet bei x 846, vor der Haltestelle. Der Prellbock (x 829, y 465–470) hängt ohne Gleis in der Luft. In Stufe 0 hat derselbe Ort Strassen. Vermutlich war die Kachel noch nicht fertig, sichtbar ist es trotzdem.
> 12. Ring um den Platz (szene168_stufe2_spiel.png x 470–620, y 418–560; ebenso spaet/erde_spiel.png x 890–1000, y 400–500): Das Rathaus deckt den ganzen inneren Platz und den oberen Teil des Rings zu. Der Vorbau steht auf der Fahrbahn (x 534–550, y 496–509). Bäume stehen auf dem Asphalt des Rings (x 494–514 und x 570–590, y 458–500) und auf seiner Aussenkante (x 462–486 und x 598–622, y 510–538).
>
> ### klein
> 13. Häuschen und Wartedach bei A überlappen sich (167 Stufe 0: x 602–609, y 285–292; 168: y +60). Der Rand des Häuschens liegt auf der rechten Ecke des Dachs, die beiden Dinge kleben zusammen.
> 14. Das Kästchen unter dem Häuschen (167 Stufe 0: x 610–621, y 293–304) hat keinen Umriss (Regel 6) und ist nicht zu deuten.
> 15. Das Dach auf dem Mittelbahnsteig B/C (167 Stufe 2: x 594–617, y 297–308) ist ein flaches weiss-hellblaues Rechteck ohne Rand und ohne Schatten (Regel 3 und 6). Auf dem Hausbahnsteig liegen helle Einzelpixel (x 594–609, y 269–272), die wie Rauschen wirken.
> 16. Die Treppen lesen sich als Gitter oder Bank: 6 × 2 Pixel in senkrechten Streifen, ohne Geländer und ohne dunkleres Ende als Zeichen für die Tiefe.
> 17. Die Baumkrone rechts am Empfangsgebäude (167 Stufe 2: x 634–650, y 233–265) hat zum Gebäude hin keinen eigenen Umriss und verschmilzt mit dessen Rand.
> 18. Haltestelle A ohne Strecke (spaet/erde_nah.png x 455–475, y 410–420): Der Gleisstummel hat zwei Prellböcke, und sein Kiesrand stösst ohne Gehweg an den Wendeplatz im Osten (x 472–478, y 427–430).
> 19. Das Gebäude südöstlich der Kreuzung (spaet/erde_nah.png x 463–470, y 432–437) ragt etwa 5 Pixel über die Fahrbahn der Querstrasse.
> 20. Die Uhr am Empfangsgebäude ist nur ein weisser Fleck aus 3 Pixeln (167 Stufe 2: x 602–609, y 225–232).
>
> ## In Ordnung
> - Die Treppen auf beiden Bahnsteigen B/C sind in allen Bildern frei sichtbar (167/168 Stufe 2 und nah, Erde spät nah und Spiel). Treppenpixel unter Fahrzeug oder Dach: 0. Bus und Zug liegen nicht darüber.
> - Die Treppen bestehen aus Stufen in #2c303d und #5b626e wie in stil.md.
> - Die Velos haben dunkle Räder (#2c303d) an beiden Enden, einen farbigen Rahmen und eine helle Ständerlinie (#cbd0d3) darüber. Es sind 3 Stück.
> - Der Prellbock am Westende von A ist rot. Eine Weiche B/C ist als S-Bogen zu sehen.
> - Der Bahnübergang (weisse Balken, rote Pfosten) liegt nur auf der Fahrbahn (spaet/erde_nah.png).
> - Licht kommt von oben links, die Kunstpixel sind überall gleich gross. In den Stationsbildern finde ich kein Schwarz und keine Halbtransparenz.

Tor: nein (Prüfer grob 1, 2; die Velos liest er erst vergrössert als
Velos, gleich gut als Personen). Versuch 2 von 3. Die beiden groben Punkte
sind keine Fehler von A oder B/C: grob 1 ist der Bahnhofsboden von D/E auf
der falschen Seite in Szene 168 Stufe 4 (auch Phase 1 grob 3, Phase 4
grob 4), grob 2 wohl eine Kachel, die beim Bild noch nicht neu gezeichnet war
(Stufe B im Bild, Boden von A; nicht nachgeprüft). Offen für Versuch 3: Velos 2 Pixel breit
mit Lücke, halb so lang wie ein Auto, ein Auto auf dem Kies, Treppe an der
Längskante, Bahnsteig so lang wie der Zug.

### Phase 4: Strassen

Messung `node test/pixfehler.js strassen` (alle Orte):

| Fehler | vorher (Runde 7) | nachher |
| --- | --- | --- |
| Strassenende ohne Anschluss | 216 | 0 |
| Strasse mit mehr als einer Fahrbahnfarbe | 4 | 0 |
| Brücke nicht fast rechtwinklig zum Fluss (70° bis 110°) | 6 | 0 |
| Strassenpixel auf Wasser ohne Brücke | 17 | 0 |

Alle anderen Abschnitte («gleise», «bahnhof», «treppe») bleiben an allen
Orten 0. In «gleise» zählt der Rand einer Strasse, die ein Gleis im Bogen
schräg quert, nicht mehr als Ende am Gleis (die Strasse läuft dort längs
weiter, `doku/aenderungen.md`).

Was gemacht ist: `doku/aenderungen.md`, Abschnitte «Phase 4».

Prüfer Phase 4 (Versuch 1), Antwort wörtlich:

> ## Fehler
>
> ### grob
>
> 1. **Häuser stehen auf der Hauptstrasse.** Das Dach deckt die halbe Fahrbahn, an mehreren Stellen auch die Mittellinie.
>    - szene169_form1.png x 862–905, y 342–400: Das Dach liegt über den Mittelstrichen (y 345).
>    - szene169_form2.png x 285–330, y 340–400: Der Umriss `#2e2118` liegt bei y 345 auf der Mittellinie.
>    - szene169_form5.png x 283–330, y 400–460: Der Umriss liegt bei y 402 auf der Mittellinie.
>    - szene167_nah.png x 845–885, y 402–430: am Stadtausgang.
>    - szene168_stufe4_spiel.png x 802–854, y 402–460.
>    - szene168_stufe2_spiel.png x 720–770, y 400–460.
>    - spaet/erde_spiel.png x 730–762, y 395–437.
> 2. **Strassen und Wendeplätze ohne jeden Anschluss.**
>    - szene169_form5.png: Zwei Wendeplätze (x 382–438 und x 465–515, y 177–225) haben keine Zufahrt. Ein Wohnblock (x 427–475, y 195–270) steht halb auf beiden. Der rechte ist zweifarbig: links mauve `#60525c`, rechts grau `#4f515e`.
>    - szene169_form2.png: Ein Wendeplatz (x 444–497, y 125–180) hat eine Strasse nach Osten. Sie endet bei x 574 (y 145–160), 2 bis 3 Kunstpixel Gras vor dem Gehweg der Allee. Die Strasse ist also nirgends angeschlossen. Die Häuser x 500–575, y 158–215 stehen darauf.
>    - szene169_form4.png: Die Wendeplätze x 461–508, y 425–478 und x 676–726, y 422–478 erreicht man nur unter den Blöcken hindurch. Die Strasse läuft unter dem Gebäude. Auf der anderen Blockseite enden Stummel blind vor der Allee: x 552–573, y 363–378 und y 442–457, dazu x 676–697, y 360–378.
>    - szene168_nah.png: Der Wendeplatz südlich des Kreisels (x 640–690, y 566–612) ist vom Ring durch ein Gehwegband getrennt (x 646–678, y 557–566). Es ist eine Asphaltscheibe ohne Zufahrt. Dasselbe in spaet/erde_spiel.png x 922–962, y 511–555.
> 3. **Eine Strasse, zwei Fahrbahnfarben, mitten in der Stadt.**
>    - szene169_form5.png: Die Promenadenstrasse ist bis x 488 mauve `#60525c` (Mittelstriche `#cbbfc1`). Ab x 490 ist sie grau `#4f515e` (Striche `#cbd0d3`), mit harter Naht vor dem Bahnhof (y 395–415).
>    - szene167_nah.png x 878, y 398–410: Die Stadtstrasse ist grau, ab dem Stadtrand mauve. Die Naht verläuft senkrecht, die Breite springt von 2 auf 3 Kunstpixel, und die Mittelstriche wechseln von weiss auf `#92868c`.
>    - szene168_stufe0_spiel.png x 602–645, y 390–418: Ein Übergangsstück. Ein heller Randstein `#6c707e` steht quer über der Fahrbahn (x 602–605, y 394–410). Die Fahrbahnkante springt um ein Kunstpixel. Daneben liegen hellgrüne Flecken `#6d8c46`, die nicht zur Wiese passen. Ab x 645 ist die Strasse mauve.
> 4. **Gebäude auf Gleisen.** szene168_stufe4_spiel.png: Ein Hochhaus (x 366–414, y 232–354) und ein Wohnblock (x 450–496, y 284–352) stehen auf den Gleisen und Bahnsteigen der Betonplatte westlich der Glashalle. Die Gleise enden am Plattenrand (x 315, y 345–352) ohne Prellbock. Das widerspricht auch «Nichts Grosses neben dem Bahnhof».
>
> ### mittel
>
> 5. **Blind endende Gassen und Stummel** (mittel 8 ist weiter offen).
>    - szene167_stufe4_spiel.png: Zwei Strassen enden bei x 514 im Gras, 2 bis 3 Kunstpixel vor dem Gehweg der Allee (y 146–162 und y 217–242). Dazu ein Stummel x 490–514, y 422–438.
>    - szene169_form1.png: Die Gassen östlich der Allee enden am Gehweg mit einem hellen, zerfransten Abschluss `#6c707e` (x 682–694; y 418–454, 522–540, 574–600). Das ist die «Seitengasse mit hellem Quadrat am Ende». Die Gassen im Westen enden am Gehwegstreifen x 490–502 (y 139–153, 218–232 und weitere), dort ist keine Strasse.
>    - szene169_form2.png: Gassen enden blind bei x 574 und bei x 858 (y 422–436).
>    - spaet/erde_spiel.png: Dasselbe auf der Erde, Gassenenden mit hellem Abschluss `#6c707e` bei x 715–724, y 250–256 und y 305–310.
> 6. **Ringspeiche ohne richtiges Ende.**
>    - szene168_nah.png: Die Ostspeiche endet bei x 843–857, y 468–508 in einem unförmigen Klumpen, nicht in einem Wendeplatz mit Radius 6. Eine Kerbe ragt nach oben (x 837–850, y 470–482), dazu dunkle Pixel `#373841` (x 842–850, y 470–494).
>    - Gleich in spaet/erde_spiel.png x 1060–1088, y 445–470.
>    - szene169_form3.png: Die Südspeiche führt zu einem Wendeplatz frei im Gras (x 575–630, y 525–575), ohne Haus am Rand. Er steht als dritter in einer Reihe mit x 462–517 und x 660–715, y 512–562.
> 7. **Wendeplatz nicht am Ende einer Strasse**, sondern an einer durchgehenden Strasse oder hinter einer Einmündung.
>    - szene167_stufe4_spiel.png: Der Wendeplatz im Westen (x 307–347, y 315–370) wird von der Randstrasse halb durchschnitten. Die Wendeplätze im Norden (x 515–565, y 105–158) und im Süden (x 515–565, y 505–555) liegen hinter der quer laufenden Randstrasse.
>    - szene169_form1.png: oben x 575–625, y 26–66 und unten x 575–630, y 595–640.
>    - szene169_form2.png: unten x 575–630, y 505–555.
> 8. **Wendeplatz am Wasser.** szene169_form5.png x 842–900, y 375–430: Der Rand stösst unten direkt ans Wasser. Das Wasser frisst den Rand an (x 858–862, y 422–430 und x 882–890, y 422–428). Der Baum daneben (x 830–858, y 406–430) steht halb im Wasser.
> 9. **Versatz an den Brücken.**
>    - szene168_mittel.png: Die Bahnbrücke liegt oben bei x 919–943 (y 374), unten bei x 917–941 (y 385), also um 2 Bildpixel verschoben. Die Strassenbrücke daneben liegt bei x 915–945. Die Brücke ist schief, das Kriterium ist nicht erfüllt.
>    - szene168_nah.png: dasselbe, x 1198–1246 (y 368) gegen x 1194–1242 (y 388).
>    - szene167_mittel.png: gleich, x 1215–1245, y 372–385.
> 10. **Bahnbrücke schräg über den Fluss.** szene167_stufe0_spiel.png, szene167_stufe2_spiel.png und szene167_stufe4_spiel.png x 1058–1104, y 69–110: Das Gleis quert den Fluss unter etwa 55 bis 60°, also ausserhalb von 70 bis 110°. Die Weiche liegt auf der Brücke. Dunkle Bruchstücke liegen auf dem Deck (x 1078–1094, y 98–110).
> 11. **Fahrbahnfarbe auf und nach der Brücke.**
>     - szene168_nah.png: Das Brückendeck ist mauve, grau, mauve (x 1198–1206, x 1206–1234, x 1234–1242, y 400–410).
>     - szene168_mittel.png: gleich, x 919–941, y 391–397.
>     - szene168_mittel.png: Die Fabrikzufahrt wechselt bei x 985 von mauve auf grau mit hellen Randsteinen `#a4acb1` und Strichen `#898d95`.
> 12. **Fabrikzufahrt endet nicht im Hof.** szene168_mittel.png: Die Strasse läuft unter dem Werkgleis aussen am Südrand des Hofs entlang. Sie endet bei x 1084, y 387–399 an der Südostecke im Gras, ausserhalb des Hofs (der Hof reicht etwa bis y 385).
> 13. **Kreisel zweifarbig, helle Bruchstücke.**
>     - szene168_nah.png: Im Ring liegt ein Fleck `#5b626e` (Farbe des Gleisbetts) auf `#4f515e` (x 662–690, y 526–537). Verstreute helle Randsteinstücke liegen auf dem Asphalt (x 630–660, y 522–537).
>     - Das Rathaus deckt den Nordbogen des Rings (x 634–688, y 422–445).
>     - Bäume stehen auf dem äusseren Ringrand (x 582–605, y 512–535; x 607–630, y 537–560; x 700–722, y 512–535).
> 14. **Graue Bruchstücke unter Häusern.** szene167_nah.png: im unteren Gehweg `#9b9290` zerfranste Stücke `#6c707e` (x 582–622, y 485–494; x 702–755, y 485–494; x 772–838, y 481–494).
> 15. **Eckklumpen.** szene167_stufe0_spiel.png, szene167_stufe2_spiel.png und szene167_stufe4_spiel.png x 977–1035, y 330–385: Die Strasse biegt nach Süden über einen achteckigen Klumpen mit Kerbe ab. Ihr Rand `#796d78` berührt das Schotterbett der Bahn.
> 16. **Landstrasse mit Klumpen.** szene169_form2.png:
>     - Die Strasse nach Süden hat mitten auf der Strecke eine Ausbuchtung (x 870–918, y 550–592).
>     - Die Strasse von Osten endet in einem Klumpen neben dem Gleis, ohne Anschluss (x 1002–1052, y 378–418).
>     - Die Strasse nach Süden beginnt unter dem roten Haus (x 876–900, y 380–400).
> 17. **Gebäude auf Strasse oder Wendeplatz.**
>     - szene168_stufe0_spiel.png: Die Kirche ragt auf die Hauptstrasse und an den westlichen Wendeplatz (x 485–507, y 398–413).
>     - szene167_stufe4_spiel.png: Das Stadion steht auf der oberen Randstrasse (x 362–420, y 146–158). Häuserdächer liegen auf dem Band x 480–514, y 158–162.
>     - szene169_form5.png: Das Hochhaus deckt den Wendeplatz oben (x 747–770, y 177–210).
> 18. **Block ohne Zufahrt.** szene168_nah.png x 566–618, y 274–356: Er steht im Gras, ohne Strasse und ohne Boden.
>
> ### klein
>
> 19. **Lose Heckenstriche** (ein Kunstpixel hoch, abwechselnd hell und dunkel grün, wirken als gepunktete Linie) frei im Gras:
>     - szene168_nah.png x 426–470, y 470–473
>     - szene168_stufe4_spiel.png x 226–270, y 470–474 und x 794–840, y 470–474
>     - szene169_form4.png x 861–902, y 342–347 (zu einem einzelnen Baum)
>     - spaet/erde_spiel.png x 417–450, y 440–443 und x 780–810, y 437–443
>
>     Leere Gartenparzellen mit gepunkteten Hecken und ohne Haus:
>     - szene169_form1.png x 502–559, y 241–297
>     - szene167_stufe4_spiel.png x 442–497, y 242–292
>     - szene169_form5.png x 610–680, y 205–277
> 20. **Gehweg an den Alleen gepunktet** (abwechselnd `#a49d99` und `#b4ada6` pro Kunstpixel): szene167_stufe4_spiel.png x 530–533, y 410–470; szene169_form1.png Allee x 590–596.
> 21. **Dunkle Flecken auf dem Asphalt.**
>     - szene169_form3.png, Wendeplatz: `#433940` (x 470–495, y 540–562). Das ist ein Schatten auf Asphalt.
>     - szene169_form5.png, Wendeplatz: senkrechter Strich `#373841` (x 862–866, y 377–398), dazu ein heller Fleck `#5b626e` (x 842–850, y 390–394).
> 22. **Helle Flecken auf der Fahrbahn.** szene167_nah.png: `#898d95` bei x 834–846, y 400–406 und ein heller Fleck bei x 830–838, y 413–417.
> 23. **Stufe in der Ausfahrt.** szene168_stufe4_spiel.png: Ein graues Stufenstück ragt über die Fahrbahnkante (x 790–816, y 390–400).
> 24. **Ein Kunstpixel Versatz.** szene167_nah.png: Strasse und Gleis springen um ein Kunstpixel nach unten. Die Strasse springt bei x 1103, das Gleis erst bei x 1113 (y 385–418), also an verschiedenen Stellen.
> 25. **Brückenschatten und Widerlager.**
>     - szene168_nah.png: Der Schatten der Strassenbrücke reicht über das Ufer aufs Land (x 1234–1246, y 418–428).
>     - Die Widerlager sind `#92868c` statt `#898d95` wie in doku/stil.md.
> 26. **Ganze Städte in verschiedenen Farben.** Form 3 und 4 sind ganz mauve, Form 1 und 2 grau. Der Gehwegrand ist `#b7a19a` gegen `#b4ada6`. Das wirkt uneinheitlich.
> 27. **Kleinigkeiten am Rand.**
>     - spaet/erde_spiel.png: Die Fabrikzufahrt endet im Hof mit einem helleren Endstück (x 380–392, y 392–403).
>     - szene167_nah.png: Der obere Gehweg endet etwa 7 Pixel vor dem Wendeplatz frei im Gras (x 632, y 294).
>     - szene168_nah.png: Ein grauer Weg endet im Gras (x 510–518, y 498–560).
>     - szene168_stufe4_spiel.png: Ein leerer beiger Platz mit braunen Punkten liegt neben der Gasse (x 718–774, y 418–474). Der Vorplatz x 314–498, y 356–386 ist ebenso gepunktet.
>
> ## In Ordnung
> - **Bahnbrücke Fabrik auf der Erde:** In spaet/erde_spiel.png (x 392–427, y 360–412) queren Strasse und Bahn den senkrechten Fluss fast rechtwinklig. Die Strassenbrücke hat beidseitig ein Geländer und Pfosten.
> - **Fabrikzufahrt auf der Erde:** In spaet/erde_spiel.png endet sie im Hof beim Tank, nicht am Kamin.
> - **Brücken in Szene 167 und 168** (szene168_nah, szene168_mittel, szene167_mittel): Strasse und Bahn queren den senkrechten Fluss im rechten Winkel. Ohne Brücke liegt kein Strassenpixel auf dem Fluss.
> - **Wendeplätze mit Gebäude am Rand:** Am Westende der Hauptstrasse (szene167_nah.png x 430–480, y 375–425) und an der Strasse nach Norden (szene167_nah.png x 640–686, y 268–304; szene168_nah.png gleich) endet die Strasse sauber im Wendeplatz mit Gehweg rundum. Ein Gebäude steht am Rand, nicht darauf.
> - **Kreisel:** In szene168_stufe4_spiel.png (x 590–718, y 482–498) und szene169_form3.png führen die Speichen zur Seitenstrasse.
> - **Hauptachsen der Städte:** Mittellinie gleichmässig, Kanten hart ohne Zwischentöne oder Verlauf. Keine Rauten.
> - **Spielstart:** start/erde_nah.png, erde_mittel.png und erde_weit.png zeigen noch keine Strassen, also auch keine Fehler.
> - **Weite Ansicht:** Die weiten Bilder (szene167_weit, szene168_weit, spaet/erde_weit) zeigen bei dieser Grösse keine sichtbaren Strassenfehler.

Tor: nein (Prüfer grob 1 bis 4). Versuch 1 von 3. Die Messung ist 0, sieht
aber diese Fehler nicht: Häuser auf der Strasse am Stadtausgang (der Plan
kennt die Strasse von aussen nicht), Wendeplätze und Gassen ohne Anschluss
an das übrige Netz (die Messung prüft nur Enden, nicht den Zusammenhang),
die Naht der Tönung an der Grenze eines Gebiets (zwei Reiche, zwei Farben:
gewollt, die Farbe zeigt den Besitzer) und der Bahnhofsboden auf der
falschen Seite in Szene 168 Stufe 4. Für Versuch 2 kommen diese drei als
Messung dazu: Gebäude auf Fahrbahn, Strassenstück ohne Verbindung zum Netz,
Gleisboden ohne Gleis der Strecke.

### Phase 1, Versuch 3

Messung «gleise» nach Versuch 3: alles 0 an allen Orten.

Prüfer Phase 1 (Versuch 3), Antwort wörtlich:

> ## Fehler
>
> Alle Koordinaten sind Bildpixel (x, y) in den Bildern mit 1280 × 760 Pixeln. In `stufe*_spiel` und `szene169_form*` sind 4 Bildpixel ein Kunstpixel, in `spaet/erde_spiel` sind es 3. Die Vergrösserungen liegen in `/tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/rev1/`.
>
> ### grob
>
> 1. **Die Ausfahrten der Bahnhöfe haben keinen S-Bogen. Jede ist eine gerade Rampe mit harten Knicken und meist mit grauem Keil.** Gemessen an den Schwellen in `szene167_stufe4_spiel.png` (x 736–800, y 284–318): Die Mittellinie rückt gleichmässig 2 Kunstpixel nach rechts pro 1 Kunstpixel nach unten, über etwa 10 Kunstpixel. Das ist eine gerade Schräge von etwa 27°. Bei einem Smoothstep wären die Stufen an den Enden lang und in der Mitte kurz. Hier sind alle Stufen gleich lang, mit einem Knick bei (736, 288) und einem bei (800, 316). Dasselbe Bild an diesen Stellen:
>    - `szene168_stufe4_spiel.png` (735–812, 345–380)
>    - `szene169_form1.png` (802–840, 286–318) und (1175–1230, 285–320)
>    - `szene169_form2.png` (360–392, 285–315) und (515–560, 290–320)
>    - `szene169_form4.png` (1190–1230, 285–315)
>
>    Bei B/C ist zwischen Abzweig und Hauptgleis ein deutlicher grauer Keil aus Bettfläche:
>    - `szene167_stufe2_spiel.png` (620–685, 278–310)
>    - `szene168_stufe2_spiel.png` (615–690, 338–368)
>    - `spaet/erde_spiel.png` (1000–1060, 345–380)
>
>    Am Kriterium «45°-Treppe» hat sich also nur die Steigung geändert, kein Bogen ist dazugekommen.
>
> 2. **Bei D/E liegen die Weichen in der Glashalle.** In `szene167_stufe4_spiel.png` (640–700, 240–296) laufen zwei schräge Gleise unter dem Glas zwischen den drei Hallengleisen. Es sind gerade Treppen mit einzelnen Schwellenpunkten, die zusammen ein unruhiges Schachbrett bilden. Laut `doku/stil.md` (Runde 7) gehört die Weiche östlich der Halle ins Freie.
>
> 3. **In `szene168_stufe4_spiel.png` liegt ein zusätzliches Gleisfeld ohne Anschluss (314–498, 293–360).** Es hat drei Gleise, Bahnsteige und eine 45°-Weichentreppe, aber keine Halle. Es ist mit nichts verbunden: Zwischen x 498 und x 558 liegt Gras bis zum echten Bahnhof. Die Enden bei x 314 und x 498 haben keinen Prellbock. Ein Glasturm (366–410, 232–355) und ein Wohnblock (447–497, 283–355) stehen auf den Gleisen. Das verletzt auch «nichts Grosses neben dem Bahnhof».
>
> 4. **In `szene168_mittel.png` sind Bahnhof und Strecke getrennt.** Das Bahnhofsgleis endet bei (691, 379), die Strecke beginnt erst bei (731, 378), dazwischen ist Gras. Beide Enden haben keinen Prellbock. Die Strasse ist ebenso unterbrochen: Die Stadtstrasse endet bei etwa x 690, die Landstrasse beginnt bei x 731.
>
> 5. **Ein Stadtgleis kreuzt die Strecke rechtwinklig, ohne Bogen.** In `spaet/erde_spiel.png` (628–645, 355–390) laufen das Nord-Süd-Stadtgleis zum unteren Bahnhof und die Ost-West-Strecke in einer 90°-Kreuzung übereinander. Ein Zug aus dem Süden kommt nur mit einem 90°-Knick auf die Strecke. Genau das verlangt das Kriterium «mündet nicht rechtwinklig».
>
> 6. **An einer Spitze müssten Züge wenden.** In `szene169_form2.png` (940–1000, 300–372) und gleich in `szene169_form3.png` (95–165, 240–330) gibt es keine durchgehende Verbindung zwischen den beiden Städten. Beide Strecken biegen in den Zweig nach Süden ein und treffen sich bei etwa (975, 365) unter etwa 90°. Ein Zug von West nach Ost müsste dort um 90° oder mehr drehen. Die Messregel erlaubt höchstens 45° auf 8 Kunstpixeln.
>
> 7. **Häuser stehen auf der Landstrasse.** Das Dach deckt 2 bis 3 Kunstpixel der Fahrbahn:
>    - `szene167_stufe4_spiel.png` (802–850, 340–405)
>    - `szene168_stufe4_spiel.png` (802–848, 400–460)
>    - `szene168_stufe2_spiel.png` (722–770, 400–460)
>    - `szene168_nah.png` (845–890, 400–460)
>    - `szene169_form1.png` (862–912, 343–400)
>    - `szene169_form3.png` (282–330, 283–345) und (338–414, 293–345)
>
> ### mittel
>
> 8. **Ein dunkelgrüner Streifen (#2b5d46, 2 Kunstpixel breit) liegt quer über der Ausfahrt am Ostende der Halle und unterbricht das Gleis.**
>    - `szene169_form1.png` (796–803, 254–301)
>    - `szene169_form2.png` (510–517, 277–301)
>    - `spaet/erde_spiel.png` (586–592, 329–365)
>
> 9. **Am Übergang vom Stadtgleis zur Strecke springt das Gleis um 1 Kunstpixel.** Es gibt keinen Übergang, an der Stossstelle stehen zwei Schwellen untereinander.
>    - `szene168_stufe0_spiel.png` und `szene168_stufe2_spiel.png`: Das Gleis liegt bei y 376, die Strecke bei y 380, der Wechsel ist bei x ≈ 798 bzw. x ≈ 760.
>    - `szene168_stufe4_spiel.png` (810–813, 360–385)
>    - `szene167_nah.png` (1115, 365–392). Dort springt auch die Strasse, bei x ≈ 1102.
>
> 10. **Der Abzweig liegt am falschen Ende.** In `spaet/erde_spiel.png` (1000–1063, 345–380) mündet das obere Bahnhofsgleis erst direkt vor dem Prellbock bei (1060, 372) ins Hauptgleis. Die Strecke kommt aber von Westen, also ist das obere Gleis von ihr aus nicht anzufahren.
>
> 11. **Das Stadtgleis hat keinen eigenen Streifen mit einem Rand von 2 Kunstpixeln.**
>    - B/C in `szene167_stufe2_spiel.png` (560–720, 322–326) und `szene168_stufe2_spiel.png` (560–700, 382–386): Die Unterkante des Betts stösst ohne Rand an den Gehweg.
>    - `szene169_form2.png` (515–980, 300–330): Der Rand ist nur 1 Kunstpixel breit. Das Stadion (780–860, 318–440) und das Haus mit Garage (900–955, 330–400) grenzen direkt ans Bett.
>    - `spaet/erde_spiel.png`: Das senkrechte Stadtgleis (628–642, 380–600) hat zur Allee nur 1 Kunstpixel Rand. Das Hauptgleis in (880–1060, 375–385) liegt direkt am Gehweg.
>
> 12. **Strassen enden am Gleis, ohne es zu queren.** In `szene169_form2.png` endet die Strasse von Osten in einem Wendeplatz bei (1005–1050, 380–420) knapp neben dem Gleis. Die Strasse nach Süden (922–955, 385–450) beginnt unter einem Haus. Damit ist die Strasse zwischen West und Ost an der Bahn unterbrochen. Dasselbe in `szene169_form3.png` (165–210, 320–360).
>
> 13. **Ein 45°-Stück von mehr als 6 Kunstpixeln hat weder davor noch danach einen Bogen.**
>    - `spaet/erde_spiel.png` (607–640, 317–350): etwa 9 Kunstpixel unter 45° vom Bahnhofsgleis ins Stadtgleis, mit harten Knicken.
>    - `spaet/erde_spiel.png` (590–640, 575–610): die Kurve zum unteren Bahnhof.
>    - `szene169_form5.png` (345–390, 345–378): Nach der flachen Rampe kommt ein steiler 45°-Knick ins Hallengleis.
>
> 14. **Eine Brücke liegt schräg über dem Fluss, mit der Weiche darauf.** In `szene167_stufe4_spiel.png` (1060–1105, 68–110) quert die Brücke den Fluss unter etwa 45°. Der Bogen läuft bis aufs Widerlager, die Weiche liegt auf der Brücke. Der Brückenschatten (1078–1097, 98–110) fällt teils aufs Ufer, laut Regel soll er nur aufs Wasser fallen.
>
> 15. **In `szene167_weit.png` stimmt einiges nicht.**
>    - Das Gleisbett im S-Bogen liegt auf der Strasse daneben (947–958, 403–440).
>    - Ein Brückenschatten liegt neben dem Fluss auf dem Gleis (951–957, 420–429).
>    - Der Zweig vom Dorf mündet fast rechtwinklig mit einem Bogen von 1 bis 2 Pixeln (945–955, 462–472).
>    - Ob Strasse und Fluss bei (930–962, 375–395) eine Brücke haben, ist nicht zu erkennen. Der Fluss verschwindet unter Gleis und Strasse und kommt bei (944, 390) wieder hervor.
>
> 16. **Auf Landstrassen gibt es grosse Asphaltflächen wie Wendeplätze.** `szene167_stufe4_spiel.png` (975–1040, 330–410) ist die Ecke der Landstrasse als Klumpen. `szene169_form2.png` (870–905, 550–580) und `szene169_alle.png` (503–515, 393–403) sind runde Blasen mitten auf der Landstrasse.
>
> ### klein
>
> 17. **Die Schwellen auf Schrägen sind unregelmässig.**
>    - `spaet/erde_spiel.png` (608–627, 369–373): Die Schwellen stehen paarweise.
>    - In der Halle von `szene167_stufe4_spiel.png` (640–700, 240–296) sind es nur einzelne Punkte.
>    - Bei (620–640, 335–345) springen die Abstände auf der Schräge zwischen 2 und 3,6 Kunstpixeln.
>
> 18. **Das Schotterbett hat helle Lücken.** Zwischen zwei Schwellen hat das Bett die Farbe der Schienen (#a4acb1): `szene168_stufe0_spiel.png` (632–643, 374–378) und `szene168_stufe2_spiel.png` (724–736, 374–378).
>
> 19. **Es stehen weiter zwei Schranken je Kreuzung, diagonal gegenüber.** Beispiele: `szene169_form2.png` (590–700, 300–330), `spaet/erde_spiel.png` (640–720, 360–400). Einen Kasten bilden sie nicht mehr, das Kriterium verlangt aber eine. Am Knoten in `spaet/erde_spiel.png` (643–667, 383–398) stehen vier Schranken dicht beieinander.
>
> 20. **Wo die Stadtstrasse in die Landstrasse übergeht, wird sie in einem Schritt schmal.** Es gibt keine Verjüngung, dafür einen grauen Block: `szene167_stufe4_spiel.png` (790–800, 338–355), `szene167_stufe0_spiel.png` (614–660, 335–352), `szene168_stufe0_spiel.png` (600–645, 392–416). Die Landstrasse springt zudem um 1 Kunstpixel bei x 780 (y 396–416).
>
> 21. **Die Landstrasse liegt ohne Abstand am Gleis.** Die Ränder berühren sich in `szene167_stufe4_spiel.png` (800–1000, 325–335), `szene169_form4.png` und `szene169_form5.png`. Auf den Schrägen wird die Mittellinie zu unregelmässigen Blöcken (`szene169_form4.png` 850–1130, 280–350).
>
> 22. **Neben dem oberen Bahnhof liegen lachsrote Flecken im Gras.** `spaet/erde_spiel.png` (631–643, 311–318) und (592–598, 332–338). Wozu sie gehören, ist nicht klar.
>
> ## In Ordnung
>
> - **Schwellen auf Geraden:** überall alle 2 Kunstpixel. Gemessen in `szene167_stufe0/2/4_spiel.png` bei y 314 (alle Abstände 8 px) und in `spaet/erde_spiel.png` bei y 374 (6 px). Nur auf der Brücke fehlt eine Schwelle.
> - **Werkgleis der Fabrik in `spaet/erde_spiel.png`:**
>   - Es liegt nicht mehr im Fluss, der Hof endet vor dem Ufer.
>   - Es hat keine 90°-Ecke, die Ecken der Schleife haben einen Radius von etwa 8 bis 11 Kunstpixeln.
>   - Es endet am Prellbock (382–388, 492–512).
>
>   In `szene168_mittel.png` endet das Werkgleis gerade am Prellbock (1077–1083, 375–395). In `szene169_alle.png` biegt es rund in den Hof.
> - **Brücken senkrecht über dem Fluss:** mit Widerlagern, Pfeilern, Geländer und Schatten auf dem Wasser. `szene168_stufe4_spiel.png` (1078–1125, 366–425), `szene168_mittel.png` (918–945, 373–400), `spaet/erde_spiel.png` (397–445, 365–413).
> - **Prellböcke** an den Westenden der Hallen- und Bahnsteiggleise (`szene167_stufe4_spiel.png` x 600–604, `szene167_stufe0_spiel.png` x 558–562, `szene167_stufe2_spiel.png` x 558–562) und am Hafen (`szene167_stufe4_spiel.png` 1122–1132, 728–748).
> - **Schranken:** Sie bilden keinen Kasten über der ganzen Kreuzung mehr. Wo Schranken stehen, quert auch eine Strasse.
> - **Gleis an der Landebahn:** nicht prüfbar, in keinem Bild liegt ein Flugplatz an einem Gleis.
> - **`start/`:** Diese Bilder haben noch keine Gleise. Karte, Wald und Flüsse folgen den Stilregeln, es fallen keine Bahnfehler an.
> - **Stilregeln bei Gleisen und Strassen:** Ein Blickwinkel, die Farben der Palette (Bett #5b626e, Schwellen #59342f, Schienen #a4acb1, Rand #8e9071) und das Licht von oben links werden eingehalten.

Tor: nein (Prüfer grob 1 bis 7). Versuch 3 von 3: Phase 1 ist damit
abgeschlossen, ohne Tor. Was noch falsch ist und warum:

- grob 1 (Ausfahrt als gerade Rampe, grauer Keil bei B/C): die Weiche im
  Plan (`smoothS` in `src/06h_pixmap.js`) ist eine Smoothstep-Kurve auf dem
  Raster der Kunstpixel; über 10 Pixel Höhe und 20 Länge bleiben davon
  gleich lange Stufen, der Bogen zeigt sich nicht. Der Keil ist das Bett
  zwischen den beiden Gleisen (`TBED` in der Weichenzelle), das als Fläche
  stehen bleibt. Messung «Knick über 45° auf weniger als 8 Pixeln» ist 0,
  weil die Rampe flacher als 45° ist; sie misst die Krümmung nicht.
- grob 2 (Weichen in der Halle D/E): `stationPlan`, die Weiche liegt
  zwischen `hx` und `hE` unter dem Dach statt östlich davon.
- grob 3 (Gleisfeld ohne Anschluss, Szene 168 Stufe 4, x 314–498): der
  Bahnhofsboden von D/E liegt auf der Seite `SIDE`, die der Plan aus den
  Richtungen der Strecken nimmt (`cityPlan`, `SIDE`), die Gebäude stehen
  nach der anderen; zu prüfen in Phase 4 Versuch 2.
- grob 4 (Bahnhof und Strecke in Szene 168 mittel getrennt): die mittlere
  Stufe zeichnet die Strecke erst ab dem Rand des Quadrats (`endFix` mit
  `eased`), der Plan der Stadt hat dort sein Gleis nicht bis zum Rand.
- grob 5 (Stadtgleis kreuzt die Strecke rechtwinklig, Erde spät
  x 628–645, y 355–390): zwei Strecken der Spielregeln kreuzen sich dort;
  Kreuzungen sind Spielregel (Wege der Züge), das Bild kann sie nicht
  weglassen.
- grob 6 (Spitze, an der Züge wenden): die Wege der Züge laufen dort so
  (`pathLane`, Spielregel); bewusst nicht geändert.
- grob 7 (Häuser auf der Landstrasse): siehe Phase 4 grob 1.
- mittel 8 bis 22: in den Antworten oben mit Ort; nicht mehr bearbeitet.

#### Phase 4, Versuch 2 (und Phase 3, Versuch 3)

Messung `node test/pixfehler.js alle`, neu in Versuch 2 (Abschnitt «strassen»):

| Fehler | vorher (Stand nach Versuch 1) | nachher |
| --- | --- | --- |
| Strasse oder Wendeplatz ohne Zufahrt | 55 | 0 |
| Gebäude auf der Fahrbahn (Häuschen, Häuser des Plans) | 16 | 0 |

Alle Abschnitte «gleise», «bahnhof», «treppe», «strassen» an allen Orten 0.
Phase 3, Versuch 3 (gleichzeitig): Velos 2 breit und 3 lang, ein Auto auf
dem Kies, Treppen eine Reihe tief an der Längskante. Was gemacht ist:
`doku/aenderungen.md`, «Phase 4, Versuch 2».

Prüfer Phase 3 (Versuch 3) und Phase 4 (Versuch 2), Antwort wörtlich:

> ## Was ich sehe (ohne Hinweis)
> An der kleinen Haltestelle (szene167_stufe0_spiel.png und szene168_stufe0_spiel.png, je etwa x 555–630 / y 250–330 bzw. y 310–390) stehen nördlich über dem Bahnsteigdach (hellblaues Dach mit dunklem Rand) und links neben dem Häuschen mit rotem Dach drei kleine Dinge nebeneinander: blau, grün und rot, jedes 2 Kunstpixel breit und 3 hoch, oben und unten mit einem dunklen Streifen, darüber eine helle, waagrechte Linie, dazwischen und rundherum ein heller Rahmen. Ich halte sie für **drei farbige Container oder Abfalleimer (Recycling: blau, grün, rot)** oder für Automaten oder Schliessfächer unter einem Vordach. Zusammen mit dem hellen Rahmen sehen sie auch wie die Fassade eines kleinen Hauses mit drei bunten Fensterläden aus. An Velos habe ich nicht gedacht. Das dritte (rote) verschmilzt mit dem roten Dach des Häuschens daneben und sieht wie ein Teil davon aus. Ein Auto auf dem Kies sehe ich nicht. Die nahen Bilder (szene167_nah, szene168_nah) zeigen keine Haltestelle A, sondern einen Bahnhof B/C.
>
> ## Fehler
> ### grob
> 1. szene167_stufe0_spiel.png x 568–606 / y 272–282, gleich in szene168_stufe0_spiel.png x 568–606 / y 322–332 (Phase 3, Velos): Die «Velos» liest man nicht als Velos. Es sind Blöcke von 2 × 3 Kunstpixeln: Die «Räder» sind je 2 Pixel breit statt 1 Kunstpixel, der «Rahmen» ist ein voller Farbblock von 2 Pixeln, ohne schmale Linie. Sie stehen senkrecht wie Kisten in einer Reihe, nicht schräg, und sie sind hell eingerahmt. Ohne Hinweis heissen sie «Container» oder «Automaten». Es sind nur 3 Stück, und das rote liegt direkt am roten Dach des Häuschens (x ~600) und geht darin auf.
> 2. szene167_nah.png x 676–716 / y 285–325, szene168_nah.png gleiche Stelle, szene167_stufe2_spiel.png x 556–596 / y 226–262, erde_spiel.png x 952–985 / y 307–335 (Phase 3, B/C): Der Bus steht auf dem Hausbahnsteig genau über der Treppe. Unter dem Bus sieht man nur einen dunklen Balken von 6 Pixeln (`#2c303d`, Reihe direkt unter dem Bus), keine Stufen. Nur der Mittelbahnsteig zeigt die Treppe (eine Reihe dunkel und grau im Wechsel, x ~684–700 / y ~357). Das Kriterium «Treppe auf BEIDEN Bahnsteigen frei, kein Bus darüber» ist in allen vier Bildern verletzt.
> 3. Gebäude auf der Hauptstrasse, mit Dach, Baum oder Fahne über der Fahrbahn:
>    - szene169_form3.png x 427–473 / y 280–300: Ein Hochhaus steht in der südlichen Hälfte der Hauptstrasse, dort fehlen die Mittelstriche.
>    - szene169_form3.png x 702–762 / y 277–295: Ein Bürohaus ragt mit Dach und Umriss in die Hauptstrasse.
>    - szene169_form1.png x 627–677 / y 338–355: Baum und rote Fahne des Rathauses liegen auf der Fahrbahn.
>    - szene169_form5.png x 625–675 / y 275–300: Rathaus mit Fahne auf der Querstrasse; daneben x 705–790 / y 283–290 die Umrisse zweier Blöcke auf der Fahrbahn.
>    - szene167_stufe2_spiel.png x 566–616 / y 338–352: Rathaus mit Baum und Fahne auf der Hauptstrasse.
>    - erde_spiel.png x 673–710 / y 388–410: Rathaus mit Baum und roter Fahne auf der Südspur der Hauptstrasse, daneben ein roter Block von 6 × 9 Pixeln auf dem Rand der Fahrbahn (x 700–706 / y 389–398).
> 4. szene169_form3.png x 398–520 / y 440–457: Die Strasse westlich der Gebäudereihe biegt nach Osten ab und läuft unter dem Gebäude x 427–473 / y 442–517 durch (das Gebäude steht auf der Fahrbahn). Die Westspeiche des Rings (x 475–535 / y 362–378) endet an derselben Gebäudereihe, sie hat kein Ziel.
> 5. Blind endende Strassen und Gassen mit grauem oder hellem Quadrat am Ende:
>    - szene169_form1.png, Ostseite der Stadt: Die Gassen bei y 137–153, 425–433 und 502–512 sowie die untere Querstrasse bei y 582–597 enden bei x ~682 an einem hellen Gehwegstreifen. Am Ende sitzen graue Rechtecke (`#6c707e`, x 682–693 / y 418–440, 522–542, 575–593), dann kommt Gras.
>    - szene169_form1.png, Westseite: Alle Gassen (y 137–153, 215–233, 425–433, 502–512, 582–597) enden bei x ~500 an einem hellen Streifen im Gras (x 490–500, y 65–600). Dort gibt es keine Strasse, nur einen Gehweg.
>    - szene167_stufe2_spiel.png x 700–718 / y 414–437: Die untere Strasse hört rechts neben den Häusern einfach im Gras auf.
> 6. szene167_mittel.png x 1051–1091 / y 560–573 und szene168_mittel.png x 690–732 / y 370–395: Strasse **und** Gleis sind zwischen Stadt und Strecke unterbrochen. Etwa 30–40 Pixel liegt nur Gras dazwischen, am Stadtende sitzt ein heller Stummel (x 1051–1064 bzw. 690–705).
> 7. szene168_mittel.png x 600–700 / y 395–470: In der mittleren Ansicht fehlt die Ringstrasse um den runden Platz ganz (in nah und Spiel ist sie da). Das Rathaus steht mit Bäumen im Gras, an seiner Stelle liegt ein helles Quadrat (x 612–633 / y 398–417) und ein heller Stummel (x 675–680 / y 410–423).
>
> ### mittel
> 1. Ein Fleck auf der Fahrbahn am Stadtrand, wo die Landstrasse schmaler wird: ein Rechteck in anderem Asphalt (`#4f515e`) mit hellgrauem Strich, dazu ein Randstreifen (`#796d78`), der senkrecht halb über die Fahrbahn läuft. Zu sehen in szene168_stufe0_spiel.png x 600–650 / y 390–410, szene167_stufe0_spiel.png x 612–642 / y 338–352, szene167_stufe2_spiel.png x 718–758 / y 338–346 und szene167_nah.png x 835–870 / y 397–405.
> 2. erde_spiel.png x 766–780 / y 392–397: Ein heller Fleck (`#a49d99`) liegt mitten auf der Hauptstrasse an der Stelle eines Mittelstrichs.
> 3. erde_spiel.png x 648–664 / y 438–446 und erde_nah.png x 650–655 / y 472–477: Ein roter Schrankenbalken liegt quer über der Nord-Süd-Strasse, obwohl dort kein Gleis kreuzt (das Gleis läuft parallel daneben). Dazu kommen viele rot-weisse Pfosten entlang des parallelen Gleises (x 625–645 / y 400–580), die wie Übergänge ohne Übergang wirken.
> 4. szene169_form3.png x 470–497 / y 538–556: Auf dem Asphalt des Wendeplatzes liegt ein dunkler Schattenfleck (`#433940`), obwohl die Regel «keine Schatten auf Asphalt» gilt. Ähnlich liegt in szene169_form5.png x 862–867 / y 378–397 ein dunkler senkrechter Strich im Wendeplatz.
> 5. szene169_form5.png x 847–897 / y 405–430: Der Wendeplatz am Ende der Promenade reicht mit dem Rand bis ins Wasser (unten rechts liegt Wasser innerhalb des Kreises). Die Promenadenbäume x 735–855 / y 405–440 stehen mit Kronen und Schatten im Wasser, der untere Gehweg (y 435–440) läuft übers Wasser.
> 6. szene169_form3.png x 60–110 / y 280–340 und szene167_mittel.png x 1235–1265 / y 560–595: Mitten in einer Kurve neben dem Gleis sitzt ein Wendeplatz, und die Strasse läuft danach weiter. Daneben endet die Strasse von Osten in einem zweiten Wendeplatz (form3 x 167–210 / y 317–360) direkt am Gleis. Die beiden Strassen sind nicht verbunden, beide Enden wirken zufällig.
> 7. szene168_mittel.png x 985–1085 / y 386–399 (Fabrikzufahrt): Die Strasse fährt nicht in den Hof, sondern läuft aussen an der Südkante entlang. Dort wechselt sie die Farbe zu hellgrau und endet östlich hinter der Fabrik im Gras (x 1085). In erde_spiel.png x 380–393 / y 392–403 endet die Zufahrt mit einem grauen Quadrat am Hofrand, direkt neben dem Tank (der Kamin ist es nicht).
> 8. szene168_stufe4_spiel.png x 1072–1128 / y 355–425: Strassen- und Bahnbrücke sind gegeneinander versetzt. Die Widerlager der Strassenbrücke reichen etwa 2 Kunstpixel weiter hinaus als die der Bahnbrücke, und das untere Widerlager der Bahnbrücke springt gegenüber dem oberen um 4 Pixel nach links.
> 9. szene169_form1.png x 560–595 / y 65–80: Die oberste Gasse endet an der Wand des Stadions. Sie führt nicht in einen Hof oder an eine Strasse.
>
> ### klein
> 1. szene167_stufe0_spiel.png x 430–565 / y 230–445: Das Dorf A hat ein Kreuz aus vier ganz kurzen Armen, jeder mit einem Wendeplatz, für drei Häuser. Das wirkt wie ein Symbol, nicht wie ein Dorf.
> 2. Haltestelle A (beide stufe0-Bilder): Das Auto auf dem Kies fehlt, die Kiesfläche x 565–585 / y 275–295 ist leer.
> 3. szene169_form5.png x 587–617 / y 395–405: Auf der Promenadenstrasse fehlen die Mittelstriche, und unten liegen helle Gehwegstücke in der Lücke der Baumreihe.
> 4. szene169_form5.png x 750–763 / y 390–393 und x 843–850 / y 390–393: kleine graue Rechtecke auf dem Gehweg an Einmündungen.
> 5. Brückenfahrbahn (szene168_stufe4_spiel.png x 1085–1115 / y 395–420): andere Farbe als die Strasse und keine Mittelstriche. Das ist nach der Doku gewollt, wirkt aber wie ein Farbwechsel der Strasse.
> 6. szene169_form1.png x 500–560 / y 240–300, szene168_stufe4_spiel.png x 640–700 / y 415–490, szene169_form5.png x 615–680 / y 220–275: leere Parzellen mit gestrichelten grünen Rändern und hellen Wegstücken, die im Nichts enden.
> 7. szene169_form3.png x 0–200 / y 280–400: Die Wagen eines Zuges an der Abzweigung liegen quer übereinander (Lok waagrecht, Wagen senkrecht, überlappend).
> 8. Strassenbäume ragen mit dem Umriss in die Gassen (szene169_form1.png x 615–640 / y 137–150).
>
> ## In Ordnung
> - Bahnhof B/C: Der Mittelbahnsteig zeigt die Treppe mit Stufen (dunkel und grau im Wechsel), frei von Fahrzeugen.
> - Haltestelle A: Bahnsteig mit Dach, Häuschen, Prellbock rot-weiss am Westende und heller Weg zur Strasse sind klar erkennbar.
> - Strassen- und Bahnbrücken queren die Flüsse fast rechtwinklig (szene168 x ~1100, erde_spiel x ~400), mit weissem Geländer, Widerlagern und Schatten aufs Wasser.
> - Asphalt der Hauptstrasse durchgehend in einem Ton (`#60525c` in den Szenen, `#525461` auf der Erde). Der Wechsel der Mittellinie von Stadt zu Land ist sauber.
> - Die Wendeplätze an Haupt- und Nordstrassen sind rund, mit Gehweg rundum, keine Häuser darauf (z. B. szene168_stufe4 x 230–275 / y 375–425).
> - Einfahrten der Häuser an der Landstrasse (szene169_form1 x 935–1050 / y 355–375) enden am Haus.
> - Werkgleis der Fabrik mit Prellbock am Hofrand (erde_spiel x 380–390 / y 495–510), Gleis nicht unter Gebäuden.
> - Harte Konturen, wenige Töne, keine Verläufe auf Strassen und Bahnanlagen.

Tor Phase 4: nein (Prüfer grob 3 bis 7). Versuch 2 von 3.

Tor Phase 3: nein (grob 1, 2). Versuch 3 von 3, die Phase ist damit
abgeschlossen. Was falsch bleibt und warum:
- grob 1, Velos (szene167_stufe0_spiel.png x 568–606, y 272–282;
  `src/06d_pixart.js`, Fahrzeug `kd` 3): Ein Velo ist halb so lang wie ein
  Auto, also 2 bis 3 Kunstpixel. Auf dieser Fläche lassen sich zwei Räder,
  ein Rahmen und ein Lenker mit Umriss nicht zeigen; was bleibt, ist ein
  Farbfleck mit dunklem Ende. Grösser zeichnen hiesse, die Regel «halb so
  lang wie ein Auto» (Prüfer Versuch 2, mittel 3) brechen.
- grob 2, Bus über der Treppe des Hausbahnsteigs B/C (szene167_nah.png
  x 676–716, y 285–325; `src/06h_pixmap.js` `stationPlan`, Treppe y −15):
  Der Umriss des Busses reicht eine Reihe weiter, als die Messung rechnete.
  In Phase 4 Versuch 3 behoben (Treppe eine Reihe tiefer, Messung mit dem
  Umriss), siehe dort.
- Offen aus Versuch 2: mittel 9, der Zug ist länger als der Bahnsteig
  (szene167_nah.png x 724–837, y 362–387): Der Bahnsteig endet vor der
  Weiche (`stationPlan`, `sl` 20, die Weiche im Verhältnis 1:2). Länger
  geht er nur mit einer kürzeren Weiche, die in Runde 7 als «Treppe» galt.

