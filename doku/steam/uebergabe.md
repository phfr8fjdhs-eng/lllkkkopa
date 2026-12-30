# Steam-Version: Übergabe an den nächsten Chat (Stand 30.12.2026, abends)

Zuerst dieses Blatt lesen, dann `stand.md` (Aufbau und Arbeitsregeln). Branch: `claude/gifted-brown-4cbgeq`, `main` vom 30.12. ist drin. Auf `main` kommt nichts ohne ausdrückliches Ja von Blackout.

## Auftrag (Blackout, 30.12.2026)
- Die Steam-Version soll «richtig krass» aussehen: Kampfkarte, Effekte, alles. Zielbild: rechte Hälfte von `vergleich.jpg`. Heutiger Stand im Spiel: `stand-30-12.jpg`. Zeit spielt keine Rolle, mit mehreren Agenten arbeiten, alles mehrmals kontrollieren, alles sauber.
- **Schiffe:** Beim Fahren soll Schaum aus den Schrauben kommen (Düsenstrahl), gut sichtbar.
- **Züge:** richtig krass. Sie sollen nicht einfach an der Stadt in einem Tunnel verschwinden: Das Gleis geht in eine Einbuchtung hinein, dann ist der Zug weg, sauber.
- **Gräben:** richtig krass.
- **Explosionen:** Jede hinterlässt einen Krater.
- **Waffen:** Atombomben, jede Waffe, jede Rakete viel stärker.

## In fünf Minuten loslegen
1. `git checkout claude/gifted-brown-4cbgeq`, `npm install`, `pip install bpy==5.3.1 OpenEXR Pillow numpy` (Blender als Python-Paket, nur zum Rendern).
2. Bildpaket auspacken: `tools/steam/paket.sh auspacken` (die gerechneten Bilder liegen gepackt in `steam-paket/`).
3. `python3 tools/build.py steam`, dann `app/spiel/steam.html` öffnen (mit echter Grafikkarte in Chrome) oder Prüfbilder: `node test/steambild.js <ordner> stadt,fabrik,hafen,see 2,6,12`.
4. Fehlende Gebäudebilder rechnen: `FEIN=4 STRAHLEN=20 JOBS=1 tools/steam/schwer.sh python3 tools/steam/alles.py` (überspringt Fertiges). Danach `tools/steam/paket.sh einpacken` und committen.

## Was fertig ist
| Bereich | Dateien | Stand |
| --- | --- | --- |
| Landschaft, Meer, Flüsse, Wald, Berge, Grenzen, Nebel | `src/06z_steam_boden.js`, `tools/steam/boden.py`, `baeume.py`, `boden.md` | fertig, im Spiel angeschaut (Zoom 0,05 bis 16) |
| Gebäude: Fabrik (7 Produkte), Hafen, Silo, Flugplatz, Flugabwehr, Kanone, Radar, Posten, Tarnturm, Baustelle | `tools/steam/teile/boden.py`, `dach.py`, `industrie.py`, `militaer.py`, `streu.py` | modelliert, Bilder erst teilweise da: 80 von 366, davon 38 mit dem letzten Code. Was fehlt, zeigt das alte Pixelbild |
| Städte: normal, Wüste, Schnee, 14 Bildstufen, je 3 Varianten | `tools/steam/teile/stadt.py`, `natur.py`, `_netz.py` | modelliert, Bilder siehe oben |
| Effekte: alle Explosionen, Atom- und Wasserstoffbombe, Krater, Front | `src/06z_steam_fx.js`, `effekte.md`, `test/steamfx.js` | fertig, Lücken unten |
| Einheiten: Schiffe, Flugzeuge, Panzer, Autos | `tools/steam/einheiten.py`, `teile/schiff.py`, `flug.py`, `fahrzeug.py`, `src/06z_steam_einheiten.js` | erste gute Fassung, 101 von 127 Bildern gerechnet |
| Waffen im Flug, Kielwasser, Triebwerke | `src/06z_steam_fahrt.js`, `tools/steam/waffen.py`, `test/steamfahrt.js` | fertig, im Spiel angeschaut; Aufbau und offene Punkte in `fahrt.md` |
| Gleise, Züge, Bahnhöfe, Einschnitt, Gräben, Pfeile | `src/06z_steam_front.js`, `tools/steam/bahn.py`, `test/steambahn.js` | Züge, Kurven, Einschnitte und Gräben im Spiel angeschaut und gut; Bahnhöfe grosser Städte noch nicht |
| Startbildschirm, Bedienung, Programm (Electron, Steam-Brücke) | `src/06z_steam_titel.js`, `06z_steam_szene.js`, `06z_steam_stil.css`, `app/steam*.js` | gute Fassung, letzte Runde nicht abgeschlossen |

## Plan: was als Nächstes kommt, in dieser Reihenfolge
1. **Bildpaket fertig rechnen** (Punkt 4 oben). Danach einmal `boden`, `bahn` und alle Einheiten (`alles.py einheiten`) prüfen; in der Konsole darf kein «Steam: Bild fehlt» mehr stehen.
2. **Stadteinfahrt** (`tools/steam/bahn.py` `bahnhof`, `station`; `src/06z_steam_front.js`): Bei Dörfern fährt der Zug in einen offenen Einschnitt und unter ein Portal. Bei grösseren Städten steht noch eine Halle wie ein Klotz auf dem Feld neben der Stadt, und bei zwei nahen Städten schweben zwei Portale ohne Anschluss (Szene 163, Zoom 7, rechts von der mittleren Stadt). Ziel: Einschnitt an den Stadtrand anschliessen, der Zug verschwindet Wagen für Wagen im Schatten. Die Häuser der Stadt müssen den Korridor frei lassen.
3. **Schiffe:** Schraubenstrahl, Bugwelle und Spur sind da. In Bewegung auf einem echten PC anschauen, Geschütztürme und Bordflugzeuge von ganz nah prüfen.
4. **Raketenstart:** geht und sieht gut aus. Offen sind braune Rauchballen am Start (`plume` in `06z_steam_fx.js`) und eine blasse Scheibe über dem U-Boot; der Rest steht in `fahrt.md`.
5. **Züge in Bewegung** ansehen: Bisher sind alle Bilder stehend. Eine Bildfolge über Kurve und Einfahrt machen (`farCars`, `trainFar` in `src/06_view.js`), kein Wagen darf springen. Weit weg (Zoom 1) sind Züge noch Kästchen (`drawTrain`).
6. **Angriffspfeile und Schilder** (`Z.arrow`, `Z.plate`, `Z.sign` in `06z_steam_front.js`): nur erste Fassung, nie in einem echten Angriff angeschaut (`node test/steambahn.js <ordner> angriff`).
7. **Gräben:** gut, aber die Trichter daneben sind flach mit hartem Rand (`trichter()` in `tools/steam/bahn.py`), der zerschossene Graben (`grabenK`) ist ungeprüft. Achtung: `main` hat seit 30.12. eigene gemalte Gräben (`painted`, `dug` in `src/07g_krieg.js`); in der Steam-Seite gelten die 3D-Gräben (`dug3`).
8. **Neues aus `main`** in 3D nachziehen (Szenen 345 bis 357): zwei Versionen des Zerstörers, Trägerflugzeuge, Flugabwehr mit Munition, Inseln. Prüfen, was in der Steam-Seite noch altes Bild zeigt.
9. **Kleine Mängel:**
   - Fahrende Autos in Städten sind von nah unscharf (`car*` in `einheiten.py`).
   - Strassen enden am Stadtrand als runde Stummel.
   - Die Lichtung um den Tarnturm ist viel zu gross (`yards` in `06z_steam_boden.js`), brauner Saum um das Silo.
   - Keine eigenen Fabriken und Militärgebäude für Wüste und Schnee.
   - Kleine Einschläge an der Front wirken teils wie runde Punkte; Staubwand der Atombombe in der ersten Sekunde flach.
   - Südseiten grosser Gebirge flächig dunkel.
   - Nicht im Bild geprüft: MIRV, Aerosolbombe, Kurzstreckenrakete.
10. **Strenger Prüfer:** ein Agent, der nur Bilder beurteilt (jeder Ort bei Zoom 1, 4, 8, 14), dann eine Runde Verbesserungen.
11. **Echter PC mit Grafikkarte** (geht nicht im Cloud-Chat): 60 Bilder pro Sekunde bei 1440p, Wellen und Schaum in Bewegung, Zoom, Qualitätsstufen, Ton. Bisher lief alles nur mit Software-Grafik.
12. **App:** `npm run steam` in `app/`, Steam-Nummer eintragen, Erfolge, Kartenseite im Laden.
13. **Vor dem Verkauf:** Jemand mit Fachwissen muss die Lizenz von OpenFront prüfen, weil unsere Zahlen aus deren Code stammen.

## Was geprüft ist
- 30.12.2026, nach dem Holen von `main`: `node test/schnell.js` alle 37 Tests gut (mit `sharp` unter `/opt/npm-tools`). Danach kamen nur noch Dateien der Steam-Seite (Züge, Waffen) dazu.
- `node test/pixgleich.js` gegen `main`: fünf Szenen der normalen und der Rohstoff-Version und zwei Szenen der Pixel-Version mit «Rework» gleich (höchstens 0,12 % bewegte Pixel).
- `test/steambild.js`, `test/steamfx.js`, `test/steamfahrt.js` liefen ohne Fehler. Alles nur mit Software-Grafik.

## Arbeiten mit Agenten
- Bewährt: ein Agent pro Bereich in eigenem Worktree, oft committen, einer führt zusammen. Zusammen mehr als sechs Agenten brauchten das 5-Stunden-Limit in etwa einer Stunde auf; vier sind besser.
- Rendern und Browser-Tests immer über `tools/steam/schwer.sh`, sonst blockieren sie sich gegenseitig.
- Zusammenführen: Neue Seiten-Dateien unter `STEAM_PAGE` in `tools/build.py`. Danach `python3 tools/build.py`, nach `docs/` kopieren und `node test/pixgleich.js <worktree-von-main>`: Browser und Handy müssen gleich bleiben.
