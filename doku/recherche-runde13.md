# Recherche Runde 13

## Block 1: Kacheln und Stufenwechsel
- Mapbox (Android `tileCacheBudget`) und MapLibre/MapTiler (`maxTileCacheSize`, `TileCache`) begrenzen den Kachelspeicher mit einem festen Budget. Werfen sie über dem Budget Kacheln hinaus, gehen die am längsten unbenutzten zuerst (LRU). Ohne feste Angabe wird das Budget nach der Grösse des Bildschirms bemessen.
- Babylon.js (Forum «Limit texture uploads per frame») und 3DTilesRendererJS (Issue 490) laden pro Bild nur wenige Texturen hoch, etwa eine Textur oder rund 0.5 Megapixel. Der Rest kommt im nächsten Bild, weil viele Uploads im selben Bild einen Ruckler geben.
- Firefox-Fehler 1676909: Werden alle Texturen erst im Bild hochgeladen, in dem man sie braucht, gibt es Ruckler. Zu knapper Speicher führt zu ständigem Hinauswerfen und Neubauen.
- Gewählt:
  - Eine harte Grenze `capMB` von 32 MB. Bevor eine Kachel gebaut wird, wird Platz gemacht. Zuerst gehen Kacheln, die in diesem Bild nicht gebraucht werden, dann Kacheln im Bild, die weiter von der Mitte liegen als die neue. Heimkacheln gehen zuletzt.
  - Findet sich kein Platz, wird die Kachel nicht gebaut, und die gröbere Stufe steht für sie ein.
  - Höchstens 3 neue Kachelbilder pro Bild auf die Grafikkarte (`upMax`).
  - Grobe Kacheln (Stufe 2 und höher, wenige kB) bleiben, damit sie nicht bei jedem Zoom neu gebaut werden (Firefox-Fehler oben).
- Quellen:
  - Mapbox `tileCacheBudget`: https://docs.mapbox.com/android/maps/api/latest/mapbox-maps-android/com.mapbox.maps.extension.style.sources.generated/-vector-source/tile-cache-budget.html
  - MapTiler SDK `TileCache`: https://docs.maptiler.com/sdk-js/api-reference/classes/Externals.TileCache/
  - Babylon.js-Forum, Uploads pro Bild: https://forum.babylonjs.com/t/limit-texture-uploads-per-frame/13617
  - 3DTilesRendererJS Issue 490: https://www.github.com/NASA-AMMOS/3DTilesRendererJS/issues/490
  - Mozilla-Fehler 1676909: https://bugzilla.mozilla.org/show_bug.cgi?id=1676909

## Block 2: Stadt ruhiger und lesbarer
- Kleine Pixelbilder lesen sich zuerst an der Silhouette und am Kontrast der Helligkeit, nicht an Details. Details machen kleine Bilder unruhig, und wenn alles gleich laut ist, wirkt das Bild flach (bugnet «pixel art that reads clearly», gamineai «composition rules»).
- Flache Dächer sollen sich vom Boden abheben. Ein dunkler Umriss lässt Dinge auf einem Boden von ähnlichem Ton herausstehen. Der Umriss soll einheitlich sein, nicht einmal ja und einmal nein (Diskussion zu Stadt-Kacheln auf itch.io, LPC-Stilregeln, Kritik auf PixelJoint).
- Polytopia zeigt eine Stadt mit wenigen grossen, einfachen Formen. Rezensionen nennen das gut lesbar, solange es nicht zu voll wird. Die Stufe einer Stadt liest man an der Mitte. Songs of Conquest stellt wenige grosse Gebäude auf feste Plätze, und Testberichte loben die Lesbarkeit nah, bemängeln sie aber weit weg.
- Gewählt:
  - Grössere Grundstücke (Reihen 7 bis 10, Breite 9 bis 14 statt 5 bis 8 und 6 bis 10) und weniger Türme.
  - Die Türme sind dunkles Glas mit hellem Deckel, die Blöcke darum hell. Wenige Dinge auf den Dächern, grosse Dachgärten.
  - Ein dunkler Umriss um den Boden der ganzen Stadt.
- Quellen:
  - bugnet, «how to make pixel art that reads clearly»: https://bugnet.io/blog/how-to-make-pixel-art-that-reads-clearly
  - gamineai, Regeln für lesbare Pixelbilder: https://gamineai.com/blog/10-pixel-art-composition-rules-readability-in-game-2026
  - LPC-Stilregeln (Umriss): https://lpc.opengameart.org/static/LPC-Style-Guide/build/styleguide.html
  - itch.io, Umriss auf Kacheln: https://itch.io/post/5555416
  - Polytopia, Lesbarkeit: https://cogconnected.com/review/battle-polytopia-review/
  - Songs of Conquest, Lesbarkeit: https://www.gamepressure.com/songs-of-conquest/can-the-pixel-art-style-be-turned-off/za1142b

## Block 3: Fabrik, Hafen, Strasse am schrägen Gleis

Quellen:
- Age of Empires (Hilfe zum Editor, «Splats and Decals»), Wildfire Games (Forum «terrain decals»), Polycount (Gebäude in Sand und Beton einbetten). Zu Farthest Frontier selbst fand ich nichts Genaues; diese Spiele lösen dieselbe Frage.
- OpenTTD (Quelltext `road_cmd.cpp`, TT-Forums «Diagonal level crossings», «Trails»).
- Lospec «Pixel art outlines», Pixeljoint-Forum, Adobe «How to make pixel art» (Stufenlängen).

Was ich daraus nehme:
- Ein Gebäude steht auf einem Boden, der über seinen Fuss hinausgeht und weich ins Gelände ausläuft («Splat»). Es gibt kein eigenes Rechteck, und der Rand ist unregelmässig. Darum bekommen Hafen und Fabrik einen Fleck in eigener Form statt eines Quadrats mit Strasse und Rasenstreifen.
- OpenTTD zeichnet die schräge Strasse aus halben Feldern mit derselben Breite wie die gerade, denn die Breite wird quer zur Richtung gemessen, nicht waagrecht. Darum soll unser Abstand und Radius quer zur Linie gelten, ohne Zuschlag für die Schräge.
- Saubere Pixelkurven haben gleich lange oder gleichmässig wachsende Stufen (1-1-1, 2-2-2, 3-2-1), keinen Ausreisser wie 3-1-4. Eine Kurve aus vielen überlappenden Scheiben ergibt solche Ausreisser (Klumpen). Darum wird die Strasse als Band mit festem Abstand von einer geglätteten Mittellinie gerastert und nicht aus Scheiben zusammengesetzt; die Mittellinie wird durchgehend gezogen.

Quellen: https://support.ageofempires.com/hc/en-us/articles/4417275201044-Splats-and-Decals · https://wildfiregames.com/forum/topic/14530-terrain-decals · https://polycount.com/discussion/comment/2743561 · https://docs.openttd.org/source/d1/da5/road__cmd_8cpp_source.html · https://www.tt-forums.net/viewtopic.php?p=475675 · https://lospec.com/articles/pixel-art-outlines · https://www.adobe.com/uk/products/firefly/discover/how-to-make-pixel-art.html

## Block 4: Weite Ansicht (Länderfarben, Küsten)

Quellen:
- Europa Universalis V, «Ultimate Visual Mod» (Länderfarben halb durchsichtig auf hellem Grund, weiche Pastelltöne wie ein Atlas), Paradox-Forum zu den Farbskalen der politischen Karte.
- OpenFront (`src/core/configuration/Colors.ts`, Gebiete in eigener Ebene).
- Farbpaletten für viele Kategorien: colorcet (Glasbey), R `colorspace` (HCL-Paletten), seaborn («muted»), EU-Leitfaden «colour for categories».

Was ich daraus nehme:
- Politische Karten wie EU und CK zeigen Länder in mittelhellen, mässig gesättigten Tönen. Die Länder unterscheiden sich durch den Farbton, nicht durch grelle Sättigung, und die Landschaft bleibt darunter lesbar.
- Viele Kategorien bleiben unterscheidbar, wenn Helligkeit und Sättigung ähnlich sind und nur der Farbton wandert (HCL, «husl»). Grelle Magenta- und Violetttöne fallen dabei aus der Reihe.
- Darum: Die Farbe eines Landes auf der Pixel-Karte wird beruhigt (`G.PixMap.calm`). Die Sättigung ist begrenzt, die Helligkeit liegt in der Mitte, Pink wird zu Rosé und Backstein, Violett zu Schieferblau. Die anderen Farbtöne bleiben, und die dunkle Grenzlinie trennt die Nachbarn weiter. Die Verstärkung weit weg sinkt von ×1.8 auf ×1.25.

Quellen: https://catalogue.smods.ru/?p=438100 · https://admin-forum.paradoxplaza.com/forum/threads/updated-political-map-colorscales-with-new-colours.696635 · https://github.com/openfrontio/OpenFrontIO · https://colorcet.holoviz.org/user_guide/Categorical.html · https://colorspace.r-forge.r-project.org/articles/hcl_palettes.html · https://seaborn.pydata.org/tutorial/color_palettes.html · https://data.europa.eu/apps/data-visualisation-guide/colour-for-categories

### Block 4, Küsten weit weg

Quellen:
- ArcGIS «Majority Filter» und «Boundary Clean»: Rasterkanten werden geglättet, indem eine Zelle die Mehrheit ihrer Nachbarn annimmt. Kleine Zacken verschwinden, die grobe Form bleibt.
- Red Blob Games, «Making maps with noise» und «Polygonal map generation»: Küsten werden aus einem weichen Feld mit einer Schwelle geschnitten, nicht aus einzelnen Zellen.
- Lospec und Pixeljoint zu «jaggies»: Eine Treppe mit ungleichen Stufen und einzelne helle Punkte auf einer Kante lesen sich als Fehler.

Was ich daraus nehme: Weit weg (ein Kunstpixel pro Feld oder weniger) entscheidet über Land das Mittel von vier Punkten um das Feld, mit einer Schwelle, die vom Land des Felds selbst abhängt (`coastFar`). Einzelne Zacken fallen so weg, und ganze Inseln bleiben erhalten. Der gepunktete Schaum fällt weit weg ganz weg. Die kleine Länderkarte deckt nach dem Landanteil ihres Pixels (`ctyCov`), damit ihre groben Treppen nicht über das Meer laufen.

### Block 2, Prüfung 1, Punkt 5 (Türme verschmelzen)

Quellen: Songs of Conquest (Türme mit hellem Rand gegen das Licht), SimCity 4 und Cities: Skylines von oben (Glastürme in mittleren Blautönen, dunkel nur die Fugen), Polytopia (jede Einheit freigestellt, nie zwei gleich hohe Formen hintereinander).

Was ich daraus nehme: Der Turm darf nicht so dunkel sein wie die Umrisslinie und die Fugen, sonst fliessen Turm und Fuge zusammen. Darum Glas in mittlerem Blau mit heller Kante an der Lichtseite, Fugen eine Stufe dunkler. Ausserdem steht kein Turm direkt unter einem anderen (gleiche Spalte, weniger als 24 Kunstpixel Abstand), denn die Front eines Turms fällt auf dem Bild nach unten.

### Block 3, Prüfung 1, Punkt 11 (Breite auf der Schräge, Y in der Kurve)

Quellen: Bresenham und «thick lines» (Murphy 1991: eine dicke Linie als Folge von Querstreifen senkrecht zur Hauptrichtung, Länge Breite / cos), Clipper und die Literatur zu Offset-Kurven (an der Innenseite einer Ecke schneidet sich die versetzte Linie selbst, die Schleife wird entfernt), OpenTTD (Strasse und Gleis quer gleich breit).

Was ich daraus nehme: Die Strasse wird nicht mit Quadraten gestempelt, die auf der Schräge 2·W − 1 Pixel pro Reihe ergeben, sondern mit einem Querstreifen pro Pixel der Mittellinie (Murphy). Die versetzte Mittellinie verliert ihre Schleifen an der Innenseite der Kurven.

### Block 4, Prüfung 1 (Farben, Küsten, Grenze bei Schärfe 2)

Quellen: colorcet und HCL-Paletten (Kategorien unterscheiden sich am besten durch den Farbton bei gleicher Helligkeit; Zusammendrücken der Farbtöne macht Nachbarn gleich), ArcGIS «Majority Filter» und Gauss- oder Binomialfilter vor der Schwelle (glatte Kontur eines Rasters), Mapbox GL und MapLibre (`maxTileCacheSize` wächst mit der Grösse der Ansicht, sonst fehlen Kacheln im Bild).

Was ich daraus nehme: Farbtöne nicht verschieben, nur Sättigung und Helligkeit begrenzen. Die Küste aus einem breiteren Filter mit Schwelle 0.5 schneiden, kleine Inseln eigens schützen. Die harte Grenze des Kachelspeichers auf die Fläche des Bildschirms in Gerätepixeln beziehen.
