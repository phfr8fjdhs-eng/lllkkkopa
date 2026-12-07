# Recherche Runde 12

## Block 1: Speicher wirklich senken
- Mapbox GL und OpenLayers halten Rasterkacheln als Texturen auf der Grafikkarte; der Zwischenspeicher zählt Kacheln (OpenLayers `WebGLTile` `cacheSize`, Standard 512, «gross genug für zwei Zoomstufen»; Mapbox `maxTileCacheSize`, sonst nach dem Bildschirm bemessen) und wirft die am längsten ungebrauchten zuerst hinaus. Mapbox hat Texturspeicher gespart, indem Kacheln beim Entladen ihre Texturen freigeben (Commit «Improve texture memory usage»).
- WebGL gibt Speicher nur mit `deleteTexture` sofort frei, nicht über die Müllabfuhr. Ein `ImageBitmap` gibt seine Pixel mit `close()` sofort frei; erst nach dem Hochladen in die Textur schliessen (MDN, three.js-Forum).
- OpenFront packt jedes Feld der Karte in ein Byte mit Bits für Land, Küste, Ozean und 5 Bits Höhe (Kartengenerator, Format `map.bin`).
- Gewählt:
  - Die Kachel-Worker bekommen die Karte gepackt, 2 Byte pro Feld statt 5.
  - Eine Kachel liegt nach dem Hochladen nur noch als Textur vor; das Bitmap wird geschlossen.
  - Die flache Karte der Pixel-Seite, unter der Landschaft nur noch Ersatz, liegt in einem Viertel der Auflösung vor.
- Quellen:
  - OpenLayers `WebGLTile`: https://openlayers.org/en/latest/apidoc/module-ol_layer_WebGLTile.html
  - Mapbox GL Commit «Improve texture memory usage»: https://www.github.com/mapbox/mapbox-gl-js/commit/94b900735ce681b8095df2c46296c6f5a7d0af42
  - MDN `ImageBitmap.close()`: https://developer.mozilla.org/docs/Web/API/ImageBitmap/close
  - three.js-Forum zu `ImageBitmap.close`: https://discourse.threejs.org/t/how-to-use-imagebitmaploaders-close-method/58418
  - OpenFront Kartengenerator: https://www.mintlify.com/openfrontio/OpenFrontIO/map-generator/overview

## Block 2: Zoomen fertig
- Mapbox GL und MapLibre zeichnen eine Kachel, die noch lädt, durch ihre nächste geladene Elternkachel (`findLoadedParent`, eine Stufe gröber deckt vier Kinder); der Platz bleibt nie leer. Neue Rasterkacheln blenden über `raster-fade-duration` (Standard 300 ms) ein.
- OpenFront hat ab v0.32.4 die ganze Karte auf WebGL umgestellt (PR #4054, Gebiete auf der Grafikkarte). Die Länderfarben sind dort eine eigene Ebene über dem Gelände, unabhängig vom Zoom immer da. v0.32.13 begrenzt das Verhältnis der Gerätepixel für Handys auf 2.
- Unser Fehler: Die Eltern-Kachel steht ein, aber ihre Länderfarben nicht (mehr als zwei Stufen gröber, oder eine ferne Stufe über der mittleren). Es fehlt die Ebene, die immer da ist.
- Gewählt: wie OpenFront eine eigene, kleine Länderkarte (ein Pixel pro 4 × 4 Felder auf der Erde), aus den geänderten Feldern laufend nachgeführt. Wo eine Kachel oder ihr Ersatz noch kein eigenes Overlay hat, liegt sie darunter, weit in der vollen, mittel in einer leichten Stärke. Die Überblendung bleibt.
- Quellen:
  - Mapbox GL zur Elternkachel beim Zoomen: https://github.com/mapbox/mapbox-gl-js/issues/2826
  - Mapbox GL PR 12063 (Kacheln beim Zoomen): https://www.github.com/mapbox/mapbox-gl-js/pull/12063
  - Mapbox `raster-fade-duration`: https://docs.mapbox.com/android/maps/api/latest/mapbox-maps-android/com.mapbox.maps.extension.style.layers.generated/-raster-layer/raster-fade-duration.html
  - OpenFront v0.32.4 (WebGL): https://newreleases.io/project/github/openfrontio/OpenFrontIO/release/v0.32.4
  - OpenFront v0.32.13 (DPR 2): https://newreleases.io/project/github/openfrontio/OpenFrontIO/release/v0.32.13
