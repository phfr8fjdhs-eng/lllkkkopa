# Plan: Grenzland für Steam (28.12.2026)
Auftrag von Blackout: eine eigene Version zum Herunterladen, keine Webseite. Alle vorhandenen Grafiken bleiben, werden aber genauer und viel krasser; Speicher spielt keine Rolle; gerechnet wird 1×1 statt 4×4. Es darf nicht halbpatzig wirken. Ergänzt «Phase 2» in `plan-zukunft.md`. **Stand: Plan und eine Probe, im Spiel ist noch nichts geändert.**

## Entscheid
Die Gebäude werden in **Blender als echte 3D-Modelle** gebaut, genau von oben gerendert und als fertige Bilder mitgeliefert. So arbeitet auch Factorio. Kein neuer Motor, kein fertiges Grafikpaket als Ersatz.

![Heute und Probe](steam/vergleich.jpg)

Die Probe ist unsere Fabrik (Bild 6 von 10) mit demselben Grundriss, achtmal so fein: 2048 statt 256 Pixel breit. Ausschnitt: `steam/probe-nah.jpg`. Gebaut mit `tools/steam/fabrik_probe.py`, ohne fremde Modelle oder Texturen. Rechenzeit ohne Grafikkarte: 54 s bei 1024 Pixeln, 3,5 min bei 2048.

**Was an der Probe noch fehlt:** Panzer und Autos sind zu klein, der Rand des Hofs ist zu gerade, der Boden ist gross und leer, der eigene Boden der Karte passt noch nicht dazu. Sie wurde noch nicht im Spiel gezeigt.

## Warum nicht einfach fertige Sachen von GitHub
Fertige Pakete haben je einen eigenen Stil, Massstab und Detailgrad. Gemischt sieht es genau so aus, wie Blackout es nicht will. Darum: Werkzeuge und Oberflächen von aussen, Formen von uns.

| Was | Wofür | Lizenz | Urteil |
| --- | --- | --- | --- |
| Blender 5.3 (`pip install bpy`) | alle Modelle und Bilder, per Skript | GPL, gerenderte Bilder gehören uns | **nehmen**, läuft schon |
| [Poly Haven](https://polyhaven.com/license), [ambientCG](https://ambientcg.com) | Beton, Asphalt, Metall, Erde in hoher Auflösung | CC0, auch zum Verkaufen | **nehmen** |
| [Buildify](https://paveloliva.gumroad.com/l/buildify) | viele verschiedene Häuser für Städte | kostenlos, auch kommerziell; das Werkzeug selbst nicht weiterverkaufen | **testen** bei der Stadt |
| [steamworks-ffi-node](https://github.com/ArtyProf/steamworks-ffi-node) | Erfolge, Freunde, Workshop, Cloud, Overlay | MIT, zuletzt im Dezember 2026 erneuert | **nehmen**; Overlay zuerst prüfen |
| [steamworks.js](https://github.com/ceifa/steamworks.js) | dasselbe, älter | MIT | nur als Ersatz |
| [sargasso](https://codeberg.org/reidrun/sargasso) | Wellen von oben auf der Grafikkarte | MIT | **Vorlage** für das Meer |
| [blender-mcp](https://github.com/ahujasid/blender-mcp) | Claude steuert Blender auf dem PC | vor dem Einbau prüfen | später, zum Nachbessern von Hand; für die Serie sind Skripte besser |
| [Kenney](https://opengameart.org/content/city-kit-industrial), KayKit | einfache 3D-Gebäude | CC0 | **nicht nehmen**: wenige Flächen, Spielzeug-Look |
| PixiJS, Three.js | fertige Grafikmotoren | MIT | **nicht nehmen**: Karte und Front laufen schon eigen auf der Grafikkarte |
| Militärmodelle aus Shops | Schiffe, Jets | je Modell verschieden | nur einzeln, mit Beleg der Lizenz |

Geprüft sind die Seiten und Angaben, nicht jeder Code. GitHub ist zu gross, um es vollständig zu durchsuchen.

## Agenten
[Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) (MIT, 49 Agenten) ist die grösste Sammlung für Spiele. Ganz einbauen lohnt sich nicht: Sie ist für neue Spiele gedacht und käme unseren Regeln in `CLAUDE.md` in die Quere. Wir nehmen die Idee der Rollen, zugeschnitten auf Grenzland:

1. **Modellbauer:** baut ein Gebäude als Blender-Skript aus gemeinsamen Teilen.
2. **Art Director:** sieht nur die Bilder, nicht den Code, und lehnt ab, was nicht zum Musterbild passt.
3. **Einbauer:** bringt die Bilder ins Spiel, mit Ankerpunkten, Spielerfarbe und Bewegung.
4. **Prüfer:** misst Bildrate, Speicher, Ladezeit und ob die Handy-Version gleich bleibt.

## Aufbau
- **Ein Spiel, zwei Pakete.** Regeln und Bedienung bleiben im selben Repo. Neu ist ein eigener Build `steam` mit eigenem Bildpaket. Browser und Handy behalten ihre Bilder und ihre Grösse.
- **Programm:** `app/` (Electron) gibt es schon und baut eine Windows-Version. Darauf aufbauen, nicht auf Tauri wechseln.
- **Pro Gebäude mehrere Ebenen:** Bild, Schatten, Spielerfarbe, Leuchten (Fenster, Feuer) und Oberfläche für das Licht. Damit funktionieren jede Spielerfarbe und später auch Nacht.
- **Bewegtes bleibt eigen:** Kräne, Geschütze, Radar und Fahnen drehen sich weiter, liegen also nicht fest im Bild.
- **Einbau:** heute liefert `place` in `src/06p_rework.js` die gemalten Bilder; die Steam-Version lädt dort die fertigen. Fehlt eines, kommt das heutige. So ist das Spiel immer spielbar.

## 1×1 statt 4×4
Der Schalter `opts.zellen` ist schon da, 1×1 läuft mit `?zellen=0`. Zu tun:
- Messen: Mit 4×4 war ein Rechenschritt 29 bis 32 % schneller (`plan-5-stand.md`). 1×1 kostet also entsprechend mehr.
- Balance nachprüfen. Tempo und Kosten wurden zuletzt mit 4×4 eingestellt.

**Zusammen spielen (Blackout, 28.12.2026):** Es gibt zwei Apps, Apple App Store und Steam, und beide müssen immer zusammen spielen können. Daraus folgt:
- 1×1 oder 4×4 ist eine **Regel der Partie**, keine Eigenschaft der App. Jedes Gerät rechnet das ganze Spiel selbst mit, es gehen nur Befehle hin und her (`mehrspieler.md`). Rechnet eines anders, laufen die Partien auseinander.
- **Ziel: 1×1 fest in beiden Apps, ohne Knopf für Spieler.** Nur die Grafik ist verschieden. Die Webseite kann bei 4×4 bleiben, spielt dann aber nicht mit den Apps.
- **Zuerst auf einem echten iPhone messen.** Pro Rechenschritt sind 100 ms Zeit. Für ein mittleres Handy auf der ganzen Erde sind 65 bis 125 ms geschätzt (`leistung.md`, nicht gemessen, vor den Zellen). Das langsamste Gerät bremst alle.
- Reicht es nicht: Erde (leicht) für gemischte Partien, Rechenkern schneller machen (WebAssembly, muss auf jedem Gerät dieselben Zahlen geben), oder 4×4 für alle in beiden Apps.

## Was es für zwei Apps braucht
| Baustein | Stand |
| --- | --- |
| Gemeinsamer Spielkern | gibt es |
| Windows-App | gibt es (`app/`), Steam-Anbindung fehlt |
| iPhone- und iPad-App | fehlt. Vorschlag Capacitor: dasselbe Spiel als App, alles liegt auf dem Gerät. Braucht das Entwicklerkonto von Apple (99 USD pro Jahr) und einen Mac mit Xcode oder einen Mac-Dienst in der Cloud |
| Eigener Server | fehlt. Heute laufen Partien über fremde, öffentliche Vermittler. Für zwei gekaufte Apps zu unsicher |
| Gleiche Version | fehlt. Beim Beitritt prüfen, ob beide denselben Spielkern haben, sonst «Bitte aktualisieren». Apple prüft Updates, darum erscheinen sie nicht überall gleichzeitig |
| Freunde einladen | Raumcode für alle, weil iPhone-Spieler keine Steam-Freunde haben |
| Test iPhone gegen PC | fehlt, laut `mehrspieler.md` nie geprüft |

## Umfang
| Teil | Bilder |
| --- | --- |
| Gebäude: 10 Arten in je 10 Stufen | 100, dazu der Hafen in 4 Richtungen |
| Städte: 14 Stufen, 3 Landschaften, 3 Formen | 126 |
| Danach | Schiffe, Flugzeuge, Züge, Anlagen der Rohstoffe, Boden, Meer, Wald, Explosionen |

Ein Modell pro Art mit Teilen, die je Stufe dazukommen, spart viel: 10 Gebäudemodelle statt 100.

## Schritte
1. **Musterstück:** Fabrik fertig machen, mit echten Oberflächen, und im Spiel neben Boden, Strasse und Stadt zeigen. **Halt:** Blackout und Lenno sagen Ja oder Nein zum Stil. Vorher nichts in Serie.
2. **1×1 auf einem echten iPhone messen** und eine Partie iPhone gegen PC spielen. Kann gleichzeitig mit Schritt 1 laufen. Danach steht fest, womit beide Apps rechnen.
3. **Eigener Build `steam`** mit Bildpaket und 1×1; dazu die Apple-App.
4. **Boden, Meer, Wald, Berge.** Vor den übrigen Gebäuden, weil sie den grössten Teil des Bildes ausmachen.
5. **Teile-Bibliothek und alle Gebäude,** Art für Art, jede einzeln abgenommen.
6. **Städte.**
7. **Schiffe, Flugzeuge, Züge, Effekte.**
8. **Steam:** Konto, Seite im Shop, Erfolge, Freunde, Testrunde, Veröffentlichung.

Abgenommen ist ein Bild nur, wenn es nah und weit gut aussieht, zum Musterstück passt, die Spielerfarbe klar zeigt und das Spiel flüssig bleibt.

## Vor dem Verkauf klären
- **OpenFront:** Der Quellcode steht unter AGPL v3 mit Pflicht zur Nennung im Hauptmenü, die Bilder unter CC BY-SA 4.0. Unsere Zahlen stammen aus diesem Code (`openfront-abgleich.md`), unser Repo steht unter MIT. Ob das für einen Verkauf so geht, muss jemand mit Fachwissen prüfen. **Das ist der wichtigste offene Punkt.**
- **KI-Angabe:** Steam verlangt eine Angabe, wenn Spieler KI-erzeugte Inhalte sehen. Sie steht öffentlich auf der Shop-Seite.
- **Kosten und Zeit:** 100 USD pro Spiel, für die ersten Spiele rund 30 Tage Wartezeit ab Zahlung, Shop-Seite mindestens 2 Wochen vorher sichtbar.
- **Kein Duell um echtes Geld** in der Steam-Version (`plan-zukunft.md`).
- Echte Namen und Formen von Jets (F-22, B-2) vor dem Verkauf prüfen.

## Offen
- Steam nur für Windows oder auch für Mac? Vorschlag: zuerst Windows.
- Gratis oder mit Preis?
