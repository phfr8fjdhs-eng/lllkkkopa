# Steam-Version: Effekte (`src/06z_steam_fx.js`)

Stand 30.12.2026. Alle Effekte des Kriegs laufen in der Steam-Version auf der Grafikkarte: eine eigene WebGL-2-Fläche (`#cvFx`) genau über der Karte und unter der Bedienung. Browser und Handy sind unverändert.

## So geht es
- Ein Teilchen wird einmal geschrieben (Ort in Feldern, Tempo, Grösse, Alter, Farbe). Alles Weitere rechnet der Vertex-Shader aus der Zeit. Darum kostet ein Bild die Seite fast nichts, auch mit 5000 Teilchen, und alles bleibt beim Schieben und Zoomen an seinem Ort.
- Vier Schichten mit festem Vorrat (`CAP`): Boden (Schatten, Staub, Gischt), Feuer und Rauch, Atomwolken, Licht. Ist eine Schicht voll, verschwindet das Älteste.
- Rauch und Feuer sind keine Bilder: Beulen aus einer einmal gerechneten Rauschfläche, Licht von oben links, Glut in den Ritzen, die Ränder zerfallen. Gezeichnet wird in halben Kommazahlen (HDR), daraus kommt das Leuchten (Bloom).
- `at(x, y, r, min)` setzt, wozu die nächsten Teilchen gehören: Mitte, Reichweite in Feldern, kleinste gezeigte Grösse in Bildpunkten. Weit weg wird der ganze Effekt zusammen grösser gezeigt, nicht jedes Teilchen für sich.
- Krater (`scar`, Shader `FCRATER`): Mulde mit Wall, Licht von oben links, Auswurf, Risse; fünf Formen, zwei für Atombomben (verglast, mit Ringen der Zerstörung), zwei nur verbrannt. Einmal beim Start gerechnet, gezeichnet auf der Fläche des Spiels unter den Gebäuden; wie lange sie bleiben, sagen die Regeln von `src/06t_krater.js`, in Ticks (eine Pause hält sie an): kleine knapp eine Minute, die der Atombomben eine Viertelstunde. Höchstens 240, die kleinsten gehen zuerst. Steht im Loch noch ein Gebäude, ist der Boden nur verbrannt, und neben dem Gebäude liegen kleinere. Hat das Spiel ein Gleis zerbombt (`cutUntil`), liegt es unter dem Krater, bis es geflickt ist (`F.cut`). Nie auf Wasser. Weit weg (unter etwa 4 Bildpunkten pro Kunstpixel) sind sie kleiner und liegen in einem Brandfleck, sonst sehen sie aus wie Kegelberge.
- Schilder und Namen liegen über den Effekten: solange es welche gibt, auf einer eigenen Fläche (`above`). `G.Steam.keep(x, y, w, h)` nimmt die Effekte an einer Stelle zurück.
- Was erst Sekunden später kommt, mit `later` machen und nicht mit langer Verzögerung schreiben: sonst schieben die Brände es vorher aus dem Vorrat.
- Für andere Dateien: die Funktionen stehen zuoberst in `src/06z_steam_fx.js` und bleiben so.
- Ist nichts los, wird nichts gerechnet und die Fläche ist versteckt.

- Verseuchtes Land, Zielkreis (`src/06z_steam_krater.js`): die vergifteten Felder (`game.fallout`) als ein Bild pro Einschlag, Asche und gelbgrüne Krusten, neu nur bei einer Änderung (höchstens alle 1,5 Sekunden eins), dazu Dämpfe; von weit das Zeichen. Der Zielkreis einer Atomwaffe zeigt die Sekunden als Zahl und als Ring (eine Runde sind 20 Sekunden), unter 4 Sekunden rot. Eine Salve auf denselben Ort zeigt einen Kreis (`G.Steam.twice`). Sind die Effekte aus, zeichnet alles `src/06t_krater.js`.
- Ruinen (`src/06z_steam_ruine.js`, `G.Steam.ruinOf`): ein getroffenes Gebäude zeigt 10 Sekunden lang sein eigenes 3D-Bild, eingestürzt: Löcher mit Schutt, stehende Mauern, Platten der Dächer, Russ, Glut; drei Grade. Einmal gerechnet und mit den anderen Bildern behalten, das Paket braucht keine eigenen.

## Was es gibt
| Effekt | Funktion (`G.Steam.FX`) |
| --- | --- |
| Rakete, schwere Bombe (Land und Wasser) | `boom` |
| Granate, eine von vielen | `small` |
| Streubomben, Bombenteppich | `cluster`, `carpet` |
| Atombombe, Wasserstoffbombe, Sprengkopf | `nuke` (Wolke: `CLOUD` im Shader) |
| Bunkerbombe (Erde bricht von unten auf), Aerosolbombe (Wolke, dann Feuer), Torpedo (Wassersäule), Laser | `bunker`, `thermo`, `torpedo`, `laser` |
| Schiff getroffen, Schiff sinkt | `strike`, `shipDown` |
| In der Luft abgeschossen, Absturz | `air`, Hülle um `wreck` |
| Flak, Leuchtspur, Mündungsfeuer | `flak`, `tracers`, `gun` |
| Start am Silo, Rauch hinter Raketen | `plume`, `trail` |
| Brände mit Rauchsäule, je Gebäudeart | `fire`, `hitOf` (ersetzt den weichen Teil von `06t_treffer.js`) |
| Kampf an der Front | `fronts`: Stücke der Front im Bild, dort Geschütze, Einschläge, Leuchtspur, Rauch; mehr bei grossen Angriffen |

Die alten Zeichenfunktionen werden mit `swap` ersetzt, solange die Effekte an sind; `R.mute` (`src/06m_real.js`) lässt nur die weichen Wolken weg, Schiffsteile, Bomben und Trümmer zeichnet weiter das Spiel.

## Einstellen
- `G.Steam.fxStaerke` 0 bis 1 (`?fx=0.5`): wie viel. Bei 0 oder ohne WebGL 2 zeichnet das Spiel die Effekte wie bisher.
- `G.Steam.wackeln` (`?wackeln=0`): Kamera wackelt bei grossen Einschlägen. Aus, wenn das System «weniger Bewegung» wünscht.
- Der Blitz einer Atombombe: höchstens einer in 1,2 Sekunden, höchstens 60 % hell, klingt weich aus; bei «weniger Bewegung» ein Drittel davon.

## Prüfen

Szenen aus «Änderungen» Bild für Bild: `tools/steam/schwer.sh node test/steamszene.js <ordner> 373 178:66 16,4 255,480` (Ort, Zoom, Ticks; weitere Schalter im Kopf der Datei).
`python3 tools/build.py steam`, dann `tools/steam/schwer.sh node test/steamfx.js <ordner> boom,atom,front 4 100,900,2000,5000`: gleiche Bilder bei jedem Lauf (eigene Uhr `F.clock`), dazu Kosten mit 5000 Teilchen (unter 2 ms), Ruhe ohne Effekte und Rückfall.

Reihenfolge der Schichten: 0 Boden, 1 Brände, Rauch und Feuerbälle, 2 Pilz und stehender Rauch der Atombombe (verdeckt die Brände darunter), 3 Licht, Funken und Asche. Glut der Brände gehört in 1, sonst leuchtet sie durch den Rauch.
