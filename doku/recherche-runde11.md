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
