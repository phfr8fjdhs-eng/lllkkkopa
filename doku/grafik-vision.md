# Grafik: Vision und Vorgabe für die Einheiten (28.11.2026)
Diese Datei steht für sich: Wer die Bilder macht, braucht keinen Zugang zum Code. Er liefert PNG-Dateien im Format unten, eingebaut werden sie danach im Spiel.

## Das Spiel in einem Satz
Grenzland ist ein Echtzeit-Eroberungsspiel im Browser (wie OpenFront): eine Weltkarte, auf der Länder wachsen, mit Städten, Häfen, Schiffen, Flugzeugen und Raketen. Es läuft auf dem Computer und auf dem Handy, mit Hunderten bis Tausenden Einheiten gleichzeitig. Gemeint ist der Modus «Langes Spiel».

## Die Vision
- **2D mit 3D-Look, von oben.** Die Karte bleibt eine Karte von oben (wie ein Satellitenbild, aber gezeichnet). Die Einheiten sehen aus wie kleine 3D-Modelle, ebenfalls **von oben gesehen**, mit etwas Höhe: Aufbauten und Türme oben heller, mit kurzem Schatten. Vorbilder: *Factorio* (Einheiten und Gebäude von oben, aus 3D vorgerendert, mit Schatten), *StarCraft* und *Age of Empires II* (vorgerenderte Einheiten in vielen Richtungen), *Into the Breach* (Lesbarkeit), *Supreme Commander* (weit weg Symbole).
- **Später auch die Karte (nur in der Pixel-Version):** weiterhin 2D von oben, aber mit Details, die wie 3D wirken: Relief mit Schatten an Bergen, Wälder als Baumkronen mit Schatten, Brandung an der Küste, Wasser nach Tiefe, nah herangezoomt Felder und Strassen. Wie eine Mischung aus *Hearts of Iron IV* (Gelände) und *Anno* (Details von oben).
- **Wo die 3D-Karte hingehört:** nur in die Pixel-Version. Das normale Spiel, das Lange Spiel, die Version «Rohstoffe» und der Feldzug (Levels) behalten die heutige Karte. Die Karte mit Höhenkurven, Relief, Schnee und Wald (Plan «Karte mit Höhenkurven», `src/06h_pixmap.js`, `doku/stil.md`, Abschnitt «Karte») wird darum nicht in diese Modi eingebaut, auch nicht hinter einem Schalter. Die Pixel-Version gibt es noch nicht als eigenen Build; bis dahin ist die Karte nur auf der Testseite `docs/pixel-test.html` zu sehen.
- **Weit draussen gilt die normale Karte (seit 11.12.2026):** Auch in der Pixel-Version zeigt die Karte weit draussen die normale Karte des Spiels: scharf, mit Länderfarben, Grenzen, Namen und den gewohnten Zeichen für Städte, Einheiten und Schiffe. Die Pixel-Landschaft beginnt erst bei `G.PIX_STYLE.pixFrom` Gerätepixeln pro Kunstpixel (0.5) und hat nur zwei Stufen, mittel und nah. Landschaft, Städte, Gebäude und Schiffe wechseln an derselben Stelle (hinein bei `pixFrom`, hinaus beim 0.85-Fachen), in einer Überblendung von etwa 200 ms und erst, wenn die mittlere Stufe das ganze Bild deckt. Keine verschwommene Übersicht in groben Kacheln mehr (`src/06j_pixworld.js`, `doku/stil.md`, «Spiel-Zoomstufe»).
- **Die Einheit zeigt immer in Fahrtrichtung.** Darum braucht jede Einheit Bilder in vielen Richtungen (unten). Ein Bild wird im Spiel nie gedreht, nur das passende gezeigt.
- **Stimmige Grösse.** Schiffe sind grösser als in echt, aber untereinander richtig (Träger grösser als Zerstörer) und immer kleiner als eine Bucht: Sie dürfen nie wirken, als führen sie über Land.
- **Je weiter weg, desto einfacher.** Nah: das ganze Modell. Mittel: dasselbe kleiner. Weit: nur ein Symbol in Spielerfarbe (das macht das Spiel selbst).
- **Realistischer als heute**, aber gut lesbar: klare Umrisse, wenige Farben pro Material, Licht immer von oben links.

## Was heute nicht passt (zur Orientierung)
Die heutigen Pixel-Bilder sind schräg von der Seite gezeichnet (isometrisch) und liegen in einer festen Schräglage. Auf der Karte von oben wirken sie, als führen sie seitwärts, und sie sind viel zu gross. Bilder (Bildschirmfotos) davon können mitgeschickt werden.

## Was geliefert werden soll
### Ansicht und Licht
- Kamera senkrecht von oben (orthografisch), keine Perspektive.
- Licht von oben links (Nordwesten), etwa 45° hoch. Schatten fällt nach rechts unten.
- Der Schatten gehört ins Bild: Schwarz mit 35 % Deckkraft, so weit versetzt, wie die Einheit hoch ist (Schiffe 2 bis 4 Pixel, Flugzeuge 6 Pixel, Raketen 4 Pixel).
- Schiffe mit etwas Schaum direkt am Rumpf und einem kurzen Kielwasser hinter dem Heck (hellblau, halb durchsichtig). Kein Wasser drumherum: der Hintergrund ist durchsichtig.

### Spielerfarbe
Jede Einheit gehört einem Spieler und trägt seine Farbe (Streifen am Rumpf, Flagge, Abzeichen, Deckel). Dafür bitte **genau diese drei Platzhalterfarben** verwenden, sonst nirgends:
- `#FF00FF` hell
- `#C000C0` mittel
- `#800080` dunkel

Das Spiel ersetzt sie durch die Farbe des Spielers in derselben Helligkeit. Alles andere bleibt so, wie es gezeichnet ist.

### Richtungen und Anordnung
- **32 Richtungen** pro Einheit (16 gehen notfalls auch, dann bitte sagen).
- Richtung 0 zeigt **nach rechts (Osten)**, dann im Uhrzeigersinn: Richtung 8 nach unten (Süden), 16 nach links, 24 nach oben.
- Alle Richtungen einer Einheit in **einer PNG-Datei, nebeneinander in einer Reihe**, jedes Bild gleich gross (quadratisch, siehe Tabelle), die Einheit **genau in der Mitte** des Quadrats.
- Durchsichtiger Hintergrund, keine Kantenglättung gegen eine Hintergrundfarbe (sonst gibt es helle Ränder).

### Grösse (nah, volle Auflösung)
Länge der Einheit in Pixeln, Quadrat für ein einzelnes Bild. Das Spiel verkleinert für weitere Zoomstufen selbst.

| Einheit | Datei | Länge | Quadrat |
| --- | --- | --- | --- |
| Truppenboot | `boot.png` | 20 | 32 |
| Frachter (klein) | `frachter.png` | 36 | 48 |
| Massengutfrachter | `massengut.png` | 44 | 56 |
| Containerschiff | `container.png` | 56 | 72 |
| Zerstörer | `zerstoerer.png` | 48 | 64 |
| Schlachtschiff | `schlachtschiff.png` | 72 | 88 |
| U-Boot (aufgetaucht) | `uboot.png` | 44 | 56 |
| Flugzeugträger | `traeger.png` | 96 | 112 |
| Abwehrschiff (Zerstörer mit Startkästen und Radarkuppel) | `abwehrschiff.png` | 48 | 64 |
| Radarschiff (grosse Radarschüssel) | `radarschiff.png` | 44 | 56 |
| Bomber | `bomber.png` | 40 | 56 |
| Tarnbomber (Nurflügler) | `tarnbomber.png` | 36 | 56 |
| Abfangjäger | `jaeger.png` | 26 | 40 |
| Aufklärungsflugzeug (lange schmale Flügel) | `aufklaerer.png` | 30 | 48 |
| Marschflugkörper | `marschflugkoerper.png` | 18 | 24 |
| Kurzstreckenrakete | `kurzstrecke.png` | 18 | 24 |
| Atombombe | `atombombe.png` | 20 | 28 |
| Wasserstoffbombe | `wasserstoffbombe.png` | 24 | 32 |
| MIRV | `mirv.png` | 24 | 32 |
| Abwehrrakete | `abwehrrakete.png` | 12 | 16 |

Raketen und Bomben brauchen nur 16 Richtungen. Wichtig ist vor allem, dass man sie auf einen Blick unterscheidet (Atombombe nie verwechselbar mit einem Marschflugkörper).

### Optional, zweiter Schritt: Gebäude
Gebäude drehen sich nicht, darum je **ein Bild pro Ausbaustufe** (5 Bilder: Stufe 1, 2–4, 5–9, 10–29, 30+), von oben mit etwas Höhe, Licht und Schatten wie oben, Spielerfarbe als Platzhalter (Dachkante, Flagge). Quadrat 64 (Stufe 1) bis 128 (Stufe 30+). Gebäude: Stadt, Fabrik, Hafen, Verteidigungsposten, Raketensilo, Flugabwehr, Raketenabwehr, Radar, Flugplatz. Datei je Gebäude, die 5 Bilder nebeneinander.

### Optional, dritter Schritt: die Karte
Kacheln (256 × 256, nahtlos) für: Meer tief, Meer flach, Küste/Strand, Grasland, Wald, Wüste, Hügel, Gebirge, Schnee. Von oben, gleiches Licht. Sie werden zur Färbung der Spielerländer darübergelegt, darum eher hell und ruhig, ohne starke Muster.

## Was zurückkommt und wie
- Die PNG-Dateien mit den Namen aus der Tabelle, am einfachsten zusammen in einer ZIP-Datei.
- Dazu eine kurze Textdatei `liste.txt`: pro Datei Anzahl Richtungen und Quadratgrösse, falls etwas von der Tabelle abweicht.
- Zum Ausprobieren reicht anfangs **eine einzige Einheit** (der Zerstörer). Dann sehen wir im Spiel, ob Grösse und Stil stimmen, bevor alles gemacht wird.

## Für den Einbau (nur intern)
- Ladet die Bilder als Sprite-Sheets (Data-URL beim Bauen wie `G.PIX_SHEET`), ersetzt die Platzhalterfarben pro Spieler einmal und merkt sich das Bild (wie `G.Pixel.canvas`), wählt die Richtung aus dem Fahrtwinkel und zeichnet nur das passende Bild (`src/06f_pixdraw.js`, `blit`). Weit weg bleibt der Punkt in Spielerfarbe.
- Grösse auf der Karte nach der Länge in Feldern statt nach der Gebäudegrösse (`pixU`): etwa Boot 3, Zerstörer 6, Schlachtschiff 9, Träger 12 Felder.
- Heutige Pixel-Bilder, Regeln und Code: `doku/stil.md`, `src/06c_pixel.js` bis `src/06g_pixarms.js`.
