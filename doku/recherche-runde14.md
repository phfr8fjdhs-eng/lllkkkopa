# Recherche Runde 14

Feste Regel ab Runde 14: Vor jedem Fehler und jeder neuen Funktion nachschauen, wie 2 bis 3 bekannte Spiele dasselbe Problem lösen. Pro Punkt: Spiel, wie es dort gelöst ist, Link, was wir übernehmen. Nur die Idee übernehmen, keine Bilder, Namen oder Logos.

## Zug und Bahnhof (Varianten `?zug=0` bis `?zug=6`)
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
