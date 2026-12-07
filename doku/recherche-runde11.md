# Recherche Runde 11

## Block 1: Zoomen mit der Grafikkarte
- OpenFront hat mit v0.32 den ganzen Renderer von Canvas 2D und Pixi auf WebGL umgestellt; er ist jetzt der einzige Renderer, die Patches danach brachten vor allem Leistung (Release-Notes v0.32.0-beta6, v0.32.10, v0.32.16/18 auf newreleases.io). Gelände und Gebiete sind dort eigene Schichten (TerrainLayer, TerritoryLayer); den Code der Schichten habe ich nicht im Detail gefunden.
- Mapbox GL zeichnet Rasterkacheln als Texturen. Fehlt eine Kachel, steht eine vorhandene Nachbarstufe vergrössert («overscaled parent») an ihrem Platz; eine neue Kachel blendet über `raster-fade-duration` ein (Standard 300 ms).
- OpenLayers (WebGLTile) hält dafür einen Texturspeicher, der «zwei Zoomstufen» Kacheln fassen muss, und lädt auf Wunsch gröbere Stufen vor (`preload`); die Zwischenkacheln werden dort gerade durch «vorhandene Kacheln aus dem Speicher» ersetzt.
- Gewählt: Die Kacheln der Pixel-Landschaft und ihre Überlagerung werden als Texturen (NEAREST) auf die schon vorhandene WebGL-Fläche unter dem Spielbild gezeichnet, je ein Viereck pro Kachel. Fehlt eine Kachel, steht die nächste vorhandene Stufe skaliert da (feinere zuerst, sonst gröbere, nie mehr als zwei Stufen gröber); eine neue Stufe blendet in 150 ms ein. Texturen leben nur so lange wie ihre Kachel im Zwischenspeicher. Ohne WebGL bleibt der bisherige Weg.

### Block 1, zweiter Versuch (nach der ersten Messung)
- Erster Versuch: Kacheln als Texturen, aber pro Bild die ganze Fläche neu gezeichnet. Das war langsamer (Median 50 ms statt 16.7 ms). Ein Kleinversuch zeigt den Grund: Die Testumgebung startet Chromium mit `--disable-gpu-compositing` und Software-Grafik (SwiftShader). Ein WebGL-Bild wird darum zurückgelesen. Das kostet etwa 4 bis 10 ms pro bildschirmfüllende Schicht, bei CPU 4× auch ohne Inhalt etwa 26 ms. Ein echtes Handy setzt das Bild auf der Grafikkarte zusammen.
- Leaflet (`GridLayer`): `updateWhenZooming` lädt beim weichen Zoomen nur bei ganzen Stufen nach, ausgeschaltet erst am Ende der Animation. `updateWhenIdle` lädt erst, wenn das Verschieben aufhört. `updateInterval` (200 ms) begrenzt, wie oft nachgeladen wird.
- OpenLayers: `updateWhileAnimating` und `updateWhileInteracting` sind standardmässig aus. Vektorschichten werden erst nach der Bewegung neu gemacht.
- Gewählt:
  - Die WebGL-Fläche zeichnet nur neu, wenn sich etwas geändert hat.
  - Kachel und Überlagerung gehen in einem Durchgang.
  - Solange der Zoom sich in den letzten 250 ms bewegt hat (`settleMs`), werden keine neuen Kacheln begonnen und vorhandene Überlagerungen nicht neu gemacht (wie `updateWhenIdle`). So nehmen die Kachel-Worker dem Bild keine Kerne weg.
- Quellen:
  - Leaflet-Referenz: https://leafletjs.com/reference.html
  - Leaflet-Quellcode `GridLayer.js`: https://app.unpkg.com/leaflet@2.0.0-beta.1/files/src/layer/tile/GridLayer.js
  - OpenLayers `TileLayer`: https://openlayers.org/en/latest/apidoc/module-ol_layer_Tile-TileLayer.html
  - OpenLayers, Fehlermeldung zu `updateWhileInteracting`: https://lightrun.com/answers/openlayers-openlayers-updatewhileinteracting-not-working-in-vectorimagelayer

## Block 2: Länder je nach Zoom
- HOI4-Mods (z. B. «Better Political Map», catalogue.smods.ru/archives/265125, gamepressure) blenden die Länderfarben je nach Zoom: nah Gelände, weit die politische Karte mit deckender Farbe.
- TripleA legt die politische Ebene halb durchsichtig (etwa 75 %) über das Relief (forums.triplea-game.org/post/56609); bei schwacher Deckkraft verschwinden blasse Farben im Gelände.
- Humankind: Spieler fanden die Grenzen schwer lesbar und wünschten dunklere, breitere Linien (community.amplitude-studios.com, Thread 38070).
- Imperator-Modder stellen Deckkraft und Breite der Grenze getrennt ein (forum.paradoxplaza.com).
- Umgesetzt: drei Stufen im Overlay der Kachel (weit 82 % deckend mit dunkler Linie, mittel 20 % Tönung in kräftigerem Ton plus dunkle Linie, nah nur Linie und Band); der Wechsel über das Überblenden der Stufe aus Block 1.

## Block 3: Städte in der Landschaft
- Zu Farthest Frontier selbst fand ich nichts über den Boden unter Gebäuden. Allgemein (Wildfire Games, 0 A.D.; Age of Empires «Splats und Decals»; X-Plane): Ein Gebäude bekommt einen eigenen Boden («Decal»), der über die Grundfläche hinausreicht und es so in das Gelände einbindet; ein «Splat» wird Teil des Geländes.
- Watabou (Stadtgeneratoren): Strassen werden einzeln erzeugt und biegen um Hügel und zum Wasser; Wunsch der Nutzer: ein freier Umriss der Stadt mit Hauptstrassen hindurch. ProbableTrain: drei Strassenklassen (Haupt-, Neben-, kleine Strassen). Ein Aufsatz von 2022 erzeugt nacheinander Zonen, Strassennetz, Parzellen, Gebäude; Parzellen verschiedener Grösse ergeben Blöcke verschiedener Grösse.
- Pixel-Kachelsätze für Dächer von oben (Seliel the Shaper, Jarp.pix, HumanIsRed): Dächer aus wenigen Teilen (flach, Sattel), die Schatten als eigene Ebene in eine Richtung.
- Umgesetzt: Plan in vier Fassungen pro Stufe mit unregelmässigem Umriss, leicht schrägen Hauptachsen, Blöcken verschiedener Grösse und Häusern am Rand; pro Ort die Fassung mit den wenigsten Bauten im Wasser. Boden nur unter dem Plan (Belag, Asphalt, Rasen), keine eigene Lichtung. Dieselben wenigen Bauteile wie bisher.
- Quellen: wildfiregames.com/forum/topic/14530-terrain-decals, support.ageofempires.com (Splats and Decals), developer.x-plane.com (decals), watabou.itch.io (devlog «experimenting»), probabletrain.itch.io/city-generator, seliel-the-shaper.itch.io/timber-roof-home, jarppix.itch.io/top-down-buildings-rooftops.

## Block 4: Bahn lesbar, Schnee
- OpenFront (`RailroadLayer.ts`, PR 2565 auf github.com/openfrontio/OpenFrontIO): Die Bahn ist eine eigene Schicht auf einer doppelt feinen Fläche, nur im Bildausschnitt gezeichnet, und die Farbe folgt dem Besitzer; aus der Ferne bleibt nur die farbige Linie.
- OpenTTD (wiki.openttd.org, Stations Tracks; Quellcode `station_land.h`): Gleis und Bahnhof sind Bilder für die nahe Stufe, die beim Herauszoomen verkleinert werden; das Bahnhofsdach ist eine eigene Ebene über dem Bahnsteig. Lesbar bleibt, was grosse helle und dunkle Flächen hat (Dach, Bahnsteig), nicht die Kleinteile.
- Licht und Schnee in Pixel-Art (opengameart.org «chapter 4 shadow and light», finearttutorials.com Berge): eine Lichtrichtung; die Kante zwischen Licht und Schatten ist an kantigen Formen (Graten) scharf; Schnee liegt auf den Graten und den Hängen weg von der Sonne, die Sonnenseite zeigt mehr Fels.
- Umgesetzt: Gleis mit dunklem Bett und hellen Schienen nur in der nahen Stufe und im Spielzoom, mittel und weit eine feine Linie in der Farbe des Besitzers; der Bahnhof als ein grösseres Bild mit Bahnsteig und Dach; Schnee nach Höhe, Steilheit und Lichtseite statt nach runden Flecken.

## Neuer Block 3: Stadt als Haufen (Änderung am Auftrag)
- Ara: History Untold, Dev Diary «City Layouts» (arahistoryuntold.com/city-layouts, civfanatics.com): Die ersten Städte wirkten gleichförmig «wie Pizzen». Gelöst mit einer kleinen Zahl Grundlayouts, die auf die unregelmässige Region gelegt werden. Dichte und Höhe wachsen von der Mitte aus und mit der Bevölkerung.
- The Great Tribes (gamedev.net, Devblogs 1 und 32): Eine Stadt besteht aus mehreren «urbanisierten» Feldern. Laut Auftrag (Devblog 31) fiel die quadratische Stadt auf; gelöst mit reinen Zier-Anbauten am Rand, die je nach Wachstumsrichtung wechseln.
- The Battle of Polytopia: Jede Stufe macht die Stadt höher und reicher an Einzelheiten. Die Stufe liest man an der Höhe der Mitte.
- Farthest Frontier (Journey Log #08) und Age of Empires («Splats und Decals»): Ein Gebäude steht auf einem eigenen Boden, der weich ins Gelände übergeht.
- Songs of Conquest und Northgard: Siedlungen sind Haufen von Gebäuden im Gebiet, ohne Strassennetz; Wege entstehen nur nach aussen.
- Gewählt: Die Stadt aus Runde 3 (dichter Haufen ohne Strassen, Türme in der Mitte, Bäume dazwischen, heller Boden) als Grundlage. Kern als Ring um die Mitte, dazu Anbauten am Rand in Richtungen, die nach Ort und Stufe wechseln und Wasser meiden. Höhe nach Abstand zur Mitte, mit jeder Stufe mehr und höhere Türme. Ein heller Boden, der am Rand in Stufen ins Gras ausläuft.

## Rückmeldung zum neuen Block 3: Namen über Städten
- Civilization (IV bis VI): Das Stadtbanner mit Name, Grösse und Bau schwebt über dem Stadtfeld, nicht auf der Stadt. Spieler bemängeln, wenn es Einheiten in der Stadt verdeckt (Foren von civfanatics.com).
- Polytopia: Name und Stufenbalken stehen unter der Stadt, die Stadt selbst bleibt frei; die Stufe liest man an der Grösse der Bauten.
- OpenFront: Der Spielername steht in der Mitte des Gebiets (NameLayer, `src/client/render/gl/passes/name-pass/`), darum liegt er oft auf der Hauptstadt.
- Gewählt: Der Name bleibt der Name des Spielers wie bei OpenFront, steht aber in der Pixel-Version über dem Haufen, wenn er auf eine Stadt fiele (wie das Banner bei Civilization). So bleibt der Kern sichtbar.
