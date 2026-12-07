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
