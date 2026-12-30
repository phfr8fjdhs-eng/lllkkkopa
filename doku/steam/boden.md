# Steam-Version: die Landschaft

`src/06z_steam_boden.js` (`G.Steam.boden`), nur in der Steam-Seite. Statt der Kacheln der Pixel-Version zeichnet die Grafikkarte das ganze Bild pro Bildpunkt neu, auf einer eigenen Fläche unter der Karte. Geht das nicht (kein WebGL 2, Bilder fehlen, Adresse `?boden=0`), steht die heutige Landschaft da.

## Aufbau
| Schritt | Was |
| --- | --- |
| Vorbereiten (Worker, `prepare`) | Aus der Karte werden glatte Texturen: Abstand zur Küste (`uC`, pro Feld), Wald, Wüste, Äcker, Eis (`uT1`), Sumpf, Temperatur, Höhe, Schroffheit (`uT2`), Neigung, Mulden, Bergschatten (`uT3`). Flüsse werden zu Bändern mit Breite. Grosse Karten (Erde) rechnen die drei letzten Texturen auf 2 × 2 Felder |
| 1. Maske | Flüsse, Höfe der Gebäude, Gleise, Hafenbecken im Bildausschnitt. Rot: Fluss, Grün: Hof, Blau: Fliessrichtung als Winkel |
| 2. Boden | Acht Materialien (Wiese, Steppe, Sand, Erde, Kronen, Fels, Geröll, Schnee), nach Höhe ineinander gemischt, dazu Licht von oben links. Darauf Bäume, Büsche und Steine, jeder nur aus seiner Nummer berechnet. Bleibt stehen, bis sich Kamera oder Gebäude ändern |
| 3. Länder | Besitzer pro Schritt und der Weg zur nächsten Grenze. Bei «Stücke 4×4» aus der laufenden Front (`G.Front`) |
| 4. Bild | Wasser mit Dünung, Glanz und Schaum, Wolkenschatten, Farbe und Grenze der Länder, Nebel |

## Bilder
- `tools/steam/baeume.py` rendert in Blender 64 Bäume, Büsche und Steine. `python3 tools/steam/boden.py` rechnet die Materialien und schreibt alles nach `app/spiel/paket/boden.js` (nicht in Git). Bilder nur als Daten im Skript, denn Dateien von `file://` sperren die Grafikkarte.
- Ansehen ohne zu schreiben: `python3 tools/steam/boden.py schau <ordner>`, einzelne mit `NUR=wiese,fels`.

## Einstellen
- `G.Steam.guete` (`low`, `medium`, `high`, `auto`): `LEVELS`. Bei `auto` geht es eine Stufe zurück, wenn die Bilder beim Schieben weiter als 23 ms auseinander liegen. Ohne Grafikkarte steht das Wasser still.
- Farbe der Länder: nah 10 % und ein Band an der Grenze, weit weg 56 %. Die Linie läuft als Kurve durch die Stufen der Felder (gewichtete Umgebung von 3 Feldern) und endet an der Küste.
- Prüfbilder auf der Erde: `node test/steamland.js <ordner> "alpen@1,4;nil@1"`, mit Nebel `NEBEL=1`. Am Schluss steht, wie viel ein Bild auf der Seite kostet.
- `G.Steam.boden.info(x, y)`: Wasser, Fluss und Tiefe an einem Feld. Für Tests: `boden.zeit` hält das Wasser an, `boden.film = true` lässt es ohne Grafikkarte laufen.

In der Steam-Seite malen die Orte (`06o_orte.js`) keinen eigenen Rasen, Wald, Strand und kein Wasser mehr; das kommt alles von hier.
