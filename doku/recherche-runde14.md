# Recherche Runde 14

Feste Regel ab Runde 14: Vor jedem Fehler und jeder neuen Funktion nachschauen, wie 2 bis 3 bekannte Spiele dasselbe Problem lösen. Pro Punkt: Spiel, wie es dort gelöst ist, Link, was wir übernehmen. Nur die Idee übernehmen, keine Bilder, Namen oder Logos.

## Zug und Bahnhof (Varianten `?zug=0` bis `?zug=6`; gewählt am 11.12.2026: 1, Kopfbahnhof)
| Spiel | Wie es dort gelöst ist | Was wir übernehmen |
| --- | --- | --- |
| OpenTTD | Eine Bahnhofskachel hat mindestens drei Bilder: Gleis mit Boden, Hintergrund und Vordergrund. Der Zug fährt zwischen Hinter- und Vordergrund. Was über die ganze Kachel reicht, kommt in den Hintergrund, der Rest in den Vordergrund, so fährt der Zug «darunter». | Variante 2 (Hallendach) und 4 (Portal): das Dach und das Portal in einem zweiten Durchgang nach den Zügen zeichnen (`topPix`). |
| Transport Fever | Kopfbahnhof: Das Bahnhofsgebäude steht am Ende des Gleises, der Zug endet am Prellbock. Ohne «Bahnsteigkopf» hält der Zug in der Mitte des Bahnsteigs, mit ihm am Ende. | Variante 1 und 3: der Zug hält mit der Lok am Prellbock (Zug festhalten), bei 3 vor dem Gebäude quer über dem Gleis. |
| Satisfactory | Ein Bahnhof besteht aus Teilen in einer geraden Linie: ein Teil für die Lok, dann ein Bahnsteig pro Wagen. Die Lok hält am Lok-Teil, jeder Bahnsteig bedient nur den Wagen daneben. Leere Teile am Ende sind nicht nötig. | Variante 6: Lok-Teil (10 Pixel, Haus und Dach) und drei Bahnsteig-Teile (je 8 Pixel, Kran oder Dach), mit derselben Lücke wie zwischen den Wagen. Bei einem kurzen geraden Stück fallen hinten Teile weg. |

Quellen:
- OpenTTD, Bahnhof zeichnen (tt-wiki): https://www.tt-wiki.net/wiki/StationDrawingTutorial
- OpenTTD, Quellcode `station_land.h`: https://docs.openttd.org/source/db/d6e/station__land_8h_source.html
- Transport Fever, Kopf- und Durchgangsbahnhof (Steam-Forum): https://steamcommunity.com/app/1066780/discussions/0/2639605659786578504
- Transport Fever, Haltepunkt am Bahnsteig (Steam-Forum): https://steamcommunity.com/app/446800/discussions/0/1744483505461173962
- Satisfactory, Güterbahnsteig (Wiki): https://satisfactory.wiki.gg/wiki/Fluid_Freight_Platform
- Satisfactory, Anleitung Züge (Wiki): https://satisfactory.fandom.com/wiki/Tutorial:Trains?diff=31431

## Gelände ohne «Würmer»
| Quelle | Was dort steht | Was wir übernehmen |
| --- | --- | --- |
| Slynyrd, Pixelblog 43 «Top Down Tiles Part 2» | Zu viele verbundene, wellige Linien sehen aus wie Ramen-Nudeln (dort zu Felswänden gesagt). Ziel ist eine glaubhafte Fläche, auf der man das Muster nicht erkennt. | Keine zweite, feine Stufe des Rauschens mehr, die die Ränder zackig und lang macht. |
| Grobes Hell/Dunkel plus kleine Büschel (CropCraft, Gelände-Bepflanzung in Godot) | Ein langsames Rauschen bestimmt, wo es dicht oder leer ist. Einzelne Büschel werden mit Abstand gesetzt, nicht durch Abschneiden des Rauschens. | Hell: nur eine langsame Stufe (`noise(/16)`), grosse runde Flächen. Dunkel: kleine runde Büschel. |
| Poisson Disk statt reinem Zufall (Red Blob Games, GameDev.net) | Reiner Zufall gibt Haufen und leere Stellen. Ein Raster mit Zufall ist schnell, Poisson Disk am gleichmässigsten. | Ein Raster mit Zufall: Zelle 14·sc, in etwa jeder zweiten Zelle ein Büschel, die Mitte 3.3·sc vom Rand, damit jedes Pixel nur die eigene Zelle prüft (schnell genug für den Kachel-Worker). |

Quellen:
- Slynyrd, Pixelblog 43: https://www.slynyrd.com/blog/2023/3/26/pixelblog-43-top-down-tiles-part-2
- CropCraft (arXiv): https://arxiv.org/pdf/2511.02417
- Gelände bepflanzen (Godot): https://jorisar.github.io/portfolio/posts/population
- Red Blob Games, Raster mit Zufall gegen Poisson: https://redblobgames.com/x/1830-jittered-grid
- GameDev.net, Poisson Disk zum Platzieren: https://gamedev.net/blogs/entry/2270025-poisson-disk-sampling-for-random-entities-placement

## Tycoon-Gefühl und «Nur noch eine Runde» (Auftrag vom 10.12.2026; Bahn gebaut, Rest offen)
| Spiel | Wie es dort gelöst ist | Was wir übernehmen |
| --- | --- | --- |
| OpenTTD | Einnahmen erscheinen als Text, der über dem Fahrzeug langsam aufsteigt; ganz weit weg wird er nicht gezeichnet. | Gebaut: der vorhandene Betrag (`coin`) steigt in der Pixel-Version in Gold auf, nur nah und mittel, höchstens 30 auf einmal. |
| OpenTTD | Beim Beladen zeigt das Fahrzeug die Ladung; eine Meldung kommt, wenn der erste Zug an einem Bahnhof ankommt (in der Suche nicht belegt, aus dem Auftrag). | Gebaut: Container auf den Wagen, am Bahnsteig ausgeladen; Meldung «Erster Zug in Stadt N!» mit Ton, einmal pro Stadt. |
| Anno 1800 | Wohnhäuser steigen in Stufen auf; jede Stufe zeigt eine andere Klasse. Mit «The High Life» werden volle Wohnhäuser zu Hochhäusern mit eigenen Stufen, die sichtbarste Form von Wachstum (Devblog «Residential Tiers», Wiki «Skyscrapers»). Für Cities: Skylines nichts Belastbares gefunden. | Gebaut: Bahnhof ab Stufe 3 mit Lastwagen, ab Stufe 5 mit Abstellgleis und wartendem Zug. |
| Civilization | Viele mehrstufige Ziele gleichzeitig, immer ist etwas kurz vor dem Abschluss. | 2 bis 4 halb fertige Ziele mit Balken in der Leiste. |
| Factorio | Ein Problem lösen, dabei das nächste sehen. | Nach einem Ausbau dezent zeigen, was als Nächstes eng wird. |
| Balatro | «Juice»: Zahlen zählen hoch, Töne steigen bei einer Serie. | Ruhig dosiert: hochzählen, Ton etwas höher bei Serie, kein Flackern. |

Nicht belegt: Factorio «Problem lösen, das nächste sehen» (keine Quelle gefunden, aus dem Auftrag übernommen).
Grenze (Geldspielgesetz, Echtgeld-Duelle): keine Zufallsbelohnungen, keine Kisten oder Glücksräder, nichts mit echtem Geld kaufbar, keine drängenden Countdowns.

Quellen:
- OpenTTD, Text auf der Karte (`texteff.cpp`): https://docs.openttd.org/source/d8/d84/texteff_8cpp_source.html
- Anno 1800, Devblog Wohnstufen: https://www.anno-union.com/en/devblog-residential-tiers/
- Anno 1800, Hochhäuser (Wiki): https://anno1800.fandom.com/wiki/Skyscrapers
- Civilization, «one more turn» aus dem Verstehen der Systeme (GameSpot): https://www.gamespot.com/articles/how-civilization-6-aims-to-leave-its-own-legacy/1100-6442279/
- Balatro, Zahlen zählen hoch, Ton steigt (AV Club): https://www.avclub.com/balatro-hones-the-art-of-making-numbers-go-up
- Balatro, gestaffelte Rückmeldung (GMTK): https://gmtk.substack.com/p/balatros-cursed-design-problem

## Option «Blaue Spur»: wie andere Spiele Wege und Spuren zeigen
- **Anno 1800, Routenmenü:** Rechts im Menü liegt eine Karte der Region mit den Inseln, den Schiffen und den Handelsrouten. Schiffe unterscheidet man an Form und Farbe des Zeichens, ein Filter blendet Schiffe aus. Fährt man mit der Maus über eine Route in der Liste, erscheint sie sofort auf der Karte. Die Routen sind eine eigene Ansicht, nicht dauernd über dem Spiel.
- **Cities: Skylines, Ansicht «Verkehrswege»:** Eine Datenansicht, die man ein- und ausschaltet. Man klickt einen Bürger, ein Fahrzeug, ein Gebäude oder ein Strassenstück an, dann malt das Spiel die Fahrten der letzten Zeit über die Karte, Fussgänger und Fahrzeuge in verschiedenen Farben, filterbar in der Legende. In Teil 2 zeigt die Verkehrsansicht, wo und wann es am meisten Verkehr gibt.
- **SimCity (2013), Datenkarten:** Eine Reihe von Datenansichten über der Stadt, mit Kürzeln durchzuschalten. Die Stadt wird dabei blass, die Daten liegen farbig darüber. Schon das erste SimCity hatte eine Ebene «Verkehrsdichte».
- **Mini Metro:** Kräftige Farben und einfache Formen wie auf einem echten Netzplan, gerade Linien. Rezensionen loben, dass man auch ein volles Netz mit vielen fahrenden Zügen lesen kann. Es gibt einen Nacht- und einen Farbenblind-Modus. Eine Fehlerbehebung betraf Fahrgäste, die man auf der gelben Linie schlecht sah: Kontrast zur Linie ist wichtig.

### Gewählt (Blaue Spur; zum Vergleichen, am 11.12.2026 blieb nur B)
- **A Leuchtspur:** kurz (etwa die Länge des Fahrzeugs), läuft nach hinten aus, 2.5 Kunstpixel breit, halb durchsichtig. Nur nah und mittel, damit die Karte weit weg ruhig bleibt. Höchstens 40 Spuren pro Bild.
- **B Handelswege:** wie die Datenansichten von SimCity und Cities: Skylines eine eigene Ansicht, die man ein- und ausschaltet (Shift + B oder Knopf «B»). Die Karte wird etwas dunkler, die Routen liegen hell darüber, dicker je mehr Gold sie in der letzten Minute gebracht haben (Wurzel, damit kleine Routen sichtbar bleiben). Lichtpunkte laufen in Fahrtrichtung, wie die Fahrzeuge in der Verkehrsansicht.
- **C Vorschau:** wie das Hervorheben einer Route in Anno beim Darüberfahren: das kommende Gleis gestrichelt, die Städte mit einem Ring, die Einnahmen an der Linie.
- **D Puls:** ein kurzes Licht vom Bahnhof zur Fabrik, passend zum «+ Gold».
- **Farbe:** helles Türkis (128, 240, 236) mit dunklem Rand (9, 38, 46). Heller und grüner als Meer (dunkles Blau) und Flüsse (mittleres Blau), und der dunkle Rand trennt die Linie von hellen Schienen (Lehre aus Mini Metro: Kontrast zur Linie).

### Quellen (Blaue Spur)
- Anno 1800, Routenmenü (Anno Union, Devblog «Your own trading empire»): https://anno-union.com/devblog-your-own-trading-empire/
- Anno 1800, Route auf der Karte beim Darüberfahren (Spiel-Update): https://www.anno-union.com/?p=10292
- Cities: Skylines, Entwicklertagebuch Mass Transit (Ansicht «Verkehrswege»): https://forum.paradoxplaza.com/forum/threads/cities-skylines-mass-transit-dev-diary-1-more-than-just-new-public-transport-types.1005446/
- TM:PE-Wiki, «Traffic Routes Info View»: https://github.com/krzychu124/Cities-Skylines-Traffic-Manager-President-Edition/wiki/Traffic-Routes-Info-View
- Cities: Skylines 2, Verkehrsansicht: https://dotesports.com/general/news/best-ways-to-manage-traffic-in-cities-skylines-2
- SimCity (2013), Datenkarten: https://simcityversity.blogspot.com/2013/01
- SimCity (1989), Ebene «Traffic Density»: https://smalltalkzoo.computerhistory.org/users/Dan/uploads/SimCityReverseDiagrams.pdf
- Mini Metro, Gestaltung: https://mechanicsofmagic.com/2023/04/22/visual-design-of-games-mini-metro/
- Mini Metro, Rezension (Lesbarkeit): https://gamingtrend.com/feature/reviews/metro-mania-mini-metro-review
- Mini Metro im App Store (Fehlerbehebung gelbe Linie): https://apps.apple.com/ca/app/mini-metro/id837860959?uo=2

## Teil A (11.12.2026): weite Ansicht, Bedienung, Gleise
Nachgeholt nach dem Bau (die Regel verlangt die Recherche vorher; die Ergebnisse stützen die gebauten Punkte).
| Spiel | Wie es dort gelöst ist | Was wir übernehmen |
| --- | --- | --- |
| Europa Universalis IV | Weit weg schaltet die Karte auf ein Modell mit weniger Einzelheiten um (laut einem Entwickler im Forum, damit es nicht ruckelt), Angaben zu Besitztümern zeigt sie nur nah. | Punkt 3: weit weg von fremden Spielern nur die Städte, Häfen und Fabriken erst ab zz 2. |
| OpenTTD | Leiste «Transparenz» (Strg + 4): Arten von Objekten durchsichtig oder unsichtbar schalten, damit die Karte lesbar bleibt, wenn viel gebaut ist. | Punkt 5: die Gleise selbst leiser zeichnen, die Bahnhöfe bleiben hell (keine Schaltfläche, die Grundfarbe ist ruhiger). |
| Civilization VI | Einstellung «Grösse der Oberfläche» (100, 150, 200 %) und eine eigene Schriftgrösse. | Punkt 4: die Bedienung der Pixel-Version auf grossen Bildschirmen ein Fünftel kleiner, alle Teile im selben Verhältnis. |

Quellen:
- Europa Universalis IV, Forum «panning lag in zoom level 2»: https://admin-forum.paradoxplaza.com/forum/threads/panning-lag-in-zoom-level-2.1714320
- OpenTTD, Handbuch «Transparency options»: https://wiki.openttd.org/en/Manual/Transparency options
- Civilization VI, Steam-Diskussion zur Grösse der Oberfläche: https://steamcommunity.com/app/289070/discussions/0/1471966894871373681
