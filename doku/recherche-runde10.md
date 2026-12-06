# Recherche Runde 10 der Pixel-Version
Vor jedem Block: wie andere es lösen (2 bis 5 Quellen), dann eine Lösung (Auftrag Runde 10, `doku/pixel-auftrag.md`).

## Block 1: Speicher und Zoomen
- Kartenansichten (OpenLayers, Leaflet/flutter_map, Mapbox GL, Issue 2826 «use parent/child tiles while loading») zeichnen beim Zoomen die schon geladenen Kacheln der Nachbarstufe vergrössert oder verkleinert, bis die neuen da sind. Es gibt nie ein Loch und keinen Wechsel auf eine andere Darstellung.
- Strategiespiele mit grossen Karten (Sins of a Solar Empire, Age of Empires, Supreme Commander) ersetzen weit weg Modelle durch Symbole und laden Kleinkram (Fahrzeuge, Rauch, Effekte) erst in der Nähe.
- OpenFront zeichnet die Gebiete auf jeder Zoomstufe in Farbe mit Grenzlinie; weit weg zeigt es Gebäude nur als Symbole.
- Gewählt: Die feinere Stufe steht beim Herauszoomen verkleinert ein (die gröbere gab es schon). Modelle nur in der nahen Stufe, Kleinkram nur beim Spielzoom. Bei weit und mittel jedes Gebiet in seiner Farbe mit Grenze. Und das Teuerste zuerst: die Zählung der geänderten Felder (`PW.mark`), dann die Gebäudelisten pro Bild.

## Block 2: Städte
- Asset-Sammlungen für Städte von oben (itch.io «Tiny City Tycoon», «BuildingForge», «Minifantasy Towns») bauen Städte aus wenigen gleich grossen Bausteinen auf einem Raster. Die Strassen sind Achsen, die Blöcke dazwischen voll bebaut.
- Songs of Conquest: Siedlungen haben 2, 3 oder 5 Ausbaustufen, jede Stufe ist ein eigenes fertiges Bild (GamePressure, «Building and developing settlements»). Spieler vermissen, dass die Stadt mit jedem Ausbau sichtbar wächst (Steam-Diskussion).
- Stadtmodell (Bodenrente, Burgess): Die Höhe nimmt von der Mitte nach aussen ab, Hochhäuser im Kern, aussen niedrige Häuser.
- Lichtung im Wald: Strategiespiele räumen beim Bauen einen festen Kreis um das Gebäude. Kartenzeichner raten, den Rand eng um die Siedlung zu legen, mit wenigen Bäumen am Rand (ProFantasy-Forum, Steam «Banished»).
- Gewählt: ein Bild pro Stufe (höchstens 6), gebaut aus wenigen Bausteinen (Turm, Block, Haus), auf einem Raster mit Hauptachsen. Die Höhe hängt am Abstand zur Mitte. Die Lichtung ist ein Kreis um die Stadt mit kleinem Rand und ohne einzelne Bäume darin.

## Block 3: Gleise und Züge
- Kachelsätze für Gleise von oben (OpenGameArt «train tracks 16x16», «Top down rail track mega pack», Forum des LPC-Projekts «Tracks and trains»): Die meisten kennen nur gerade und rechtwinklige Stücke; im LPC-Forum wird empfohlen, Schrägen ganz wegzulassen, das spare den grössten Teil der Arbeit.
- OpenTTD und ähnliche Bahnspiele: Strecken in 8 Richtungen, eine Kurve dreht höchstens um 45°, und zwischen zwei Kurven liegt mindestens ein gerades Stück. So entsteht keine Treppe.
- Züge von oben («2D cars and road» von biscuitlocker mit Zügen, «tiny trains» von kaawan, CC0-Satz «railway locomotive and wagons»): Lok und Wagen als einzelne Rechtecke mit 1 Pixel Umriss, Lücke zwischen den Wagen, die Lok an einem dunkleren Dach oder einer Kabine erkennbar.
- Gewählt: Die Strecke ist eine Folge gerader Stücke in 8 Richtungen (0°, 45°, 90° …), jedes mindestens 20 Kunstpixel lang. Gezeichnet wird sie als schmales Gleis (2 Schienen, Schwellen in ruhigen Tönen) über alles, auch über Flüsse. Der Zug ist eine Lok und 2 bis 3 Wagen, je ein Rechteck mit dunklem Umriss, Dach in der Farbe des Besitzers, Lücke zwischen den Wagen.
