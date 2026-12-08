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
