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

## Block 3: Gleis unter 45°
- Pixel-Art: Eine Linie unter 45° ist eine Treppe aus Einzelschritten (1-1-1) und braucht keine Glättung; sie ist neben waagrecht und senkrecht die sauberste Linie. Glättung an 45° macht sie nur unscharf.
- Zwei 45°-Linien direkt nebeneinander (ein Pixel Versatz) berühren sich über Eck und lesen sich als Schachbrett. Darum braucht jede Schiene ihre eigene Treppe mit Abstand: zwei Pixel in der Reihe, drei Pixel Schotter dazwischen.
- OpenTTD zeichnet die schrägen Gleisstücke als eigene Sprites (eigene Gruppe von Gleisbildern, nicht aus geraden zusammengesetzt). Gleissätze wie «timberwolfs tracks» zeichnen sie mit derselben Breite des Betts wie die geraden.
- Gewählt: Das schräge Gleis wird nach dem Abstand zur Mittellinie gelegt, mit derselben Regel wie das gerade (Mitte bis 0.85, Schiene bis 1.77, Bett bis 2.5 Kunstpixel). Unter 45° ergibt das «Bett, Schiene, 3 × Schotter, Schiene, Bett», 4.9 Pixel quer wie die 5 des geraden. Am Übergang gehört ein Pixel dem Stück, dem es näher ist: die Schienen laufen ohne Versatz weiter.
- Quellen:
  - Adobe, Pixel Art (Stufenmuster 1-1-1 für 45°): https://www.adobe.com/uk/products/firefly/discover/how-to-make-pixel-art.html
  - Pixel Grimoire, «How to start making pixel art #5» (keine Glättung an 45°): https://medium.com/pixel-grimoire/how-to-start-making-pixel-art-4-ff4bfcd2d085
  - OpenGameArt, Kapitel 6 Anti-Aliasing: https://opengameart.org/content/chapter-6-anti-aliasing
  - OpenTTD, Gleis-Sprites: https://docs.openttd.org/source/d6/d18/group__rail__sprites
  - timberwolfs tracks (Gleissatz für OpenTTD): https://github.com/mattkimber/timberwolfs_tracks

## Block 4: Gebäude, die hoch wirken und eingebaut sind
- Songs of Conquest: Boden und Felsen sind 3D, Bäume und Gebäude 2D-Bilder darauf, Licht aus einer eigenen Lichtkarte. Die Gebäude stehen also auf dem Boden der Karte, ohne eigene Platte; der Boden läuft weich in sie hinein.
- Pixel-Gebäude von oben (slynyrd, Pixelblog 3 und 51; Aseprite-Forum «top-down combi building»): Das Dach zuerst zeichnen, Licht von oben links, eine helle Kante oben und links, eine dunkle unten und rechts. Ein flaches Dach liest sich erst durch das, was darauf steht (Aufbauten, Lüftung, Grün). Zusammengesetzte Formen (L, abgesetzte Stufe, Hof) statt lauter Quader.
- Polytopia: Die Stufe einer Stadt liest man an der Mitte, schon die erste Stufe ist eine kleine Gruppe von Häusern um einen Kern, nicht ein einzelnes Haus.
- Farthest Frontier (Update ohne Raster): Gebäude auf einem Fleck mit unregelmässigem Rand, der Boden um sie abgetreten statt einer Platte.
- Gewählt: Jeder Turm bekommt sein eigenes Dach Pixel für Pixel (helle Brüstung, Aufbauten, Dachgarten oder Wassertank), der höchste Turm jeder Stadt eine abgesetzte Krone mit Helipad; Büros in vier Formen (Quader, L, zwei Stufen, Hof) und vier Dachfarben; schon Stufe 0 mit einem Turm in der Mitte und roten Häusern am Rand; Fabrik und Flugabwehr auf einem unregelmässigen Fleck wie die Stadt.
- Quellen:
  - 80.lv, 2D-Bilder auf 3D-Boden (Songs of Conquest): https://80.lv/articles/mixing-2d-billboards-and-3d-environments-in-a-game/
  - slynyrd, Pixelblog 51 City Builder: https://slynyrd.com/blog/2024/7/25/pixelblog-51-city-builder
  - slynyrd, Pixelblog 3 Graphical Projection: https://www.slynyrd.com/blog/2018/3/14/pixelblog-3-graphical-projections-1
  - Aseprite-Forum, top-down combi building: https://community.aseprite.org/t/wip-top-down-combi-building/19056
  - Polytopia Wiki, Buildings: https://polytopia.fandom.com/wiki/Buildings
