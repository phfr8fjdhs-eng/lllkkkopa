# Steam-Version: Übergabe an den nächsten Chat (Stand 30.12.2026, abends)

Zuerst dieses Blatt lesen, dann `stand.md` (Aufbau und Arbeitsregeln). Branch: `claude/gifted-brown-4cbgeq`, `main` vom 30.12. ist drin. Auf `main` kommt nichts ohne ausdrückliches Ja von Blackout.

## Auftrag (Blackout, 30.12.2026)
- Die Steam-Version soll «richtig krass» aussehen: Kampfkarte, Effekte, alles. Zielbild: rechte Hälfte von `vergleich.jpg`. Zeit spielt keine Rolle, mit mehreren Agenten arbeiten, alles mehrmals kontrollieren, alles sauber.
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
| Gebäude: Fabrik (7 Produkte), Hafen, Silo, Flugplatz, Flugabwehr, Kanone, Radar, Posten, Tarnturm, Baustelle | `tools/steam/teile/boden.py`, `dach.py`, `industrie.py`, `militaer.py`, `streu.py` | modelliert, @GEB@ |
| Städte: normal, Wüste, Schnee, 14 Bildstufen, je 3 Varianten | `tools/steam/teile/stadt.py`, `natur.py`, `_netz.py` | modelliert, Bilder siehe oben |
| Effekte: alle Explosionen, Atom- und Wasserstoffbombe, Krater, Front | `src/06z_steam_fx.js`, `effekte.md`, `test/steamfx.js` | fertig, Lücken unten |
| Einheiten: Schiffe, Flugzeuge, Panzer, Autos | `tools/steam/einheiten.py`, `teile/schiff.py`, `flug.py`, `fahrzeug.py`, `src/06z_steam_einheiten.js` | erste gute Fassung, 101 von 127 Bildern gerechnet |
| Waffen im Flug, Kielwasser, Triebwerke | `src/06z_steam_fahrt.js`, `tools/steam/waffen.py`, `test/steamfahrt.js` | @FAHRT@ |
| Gleise, Züge, Bahnhöfe, Einschnitt, Gräben, Pfeile | `src/06z_steam_front.js`, `tools/steam/bahn.py`, `test/steambahn.js` | @BAHN@ |
| Startbildschirm, Bedienung, Programm (Electron, Steam-Brücke) | `src/06z_steam_titel.js`, `06z_steam_szene.js`, `06z_steam_stil.css`, `app/steam*.js` | gute Fassung, letzte Runde nicht abgeschlossen |

## Plan: was als Nächstes kommt, in dieser Reihenfolge
1. **Bildpaket fertig rechnen** (Punkt 4 oben). Danach einmal `boden`, `bahn` und alle Einheiten (`alles.py einheiten`) prüfen; in der Konsole darf kein «Steam: Bild fehlt» mehr stehen.
2. **Züge und Stadteinfahrt** im Spiel anschauen (Zoom 3, 8, 14): Der Zug fährt in den offenen Einschnitt, wird dunkler und verschwindet Wagen für Wagen unter dem Portal. Bahnhöfe sahen zuletzt noch wie Klötze neben der Stadt aus.
3. **Schiffe von nah:** Schraubenwasser breit und kräftig, Bugwelle, Spur in der Kurve.
4. **Raketenstart aus dem Silo:** Die Szene `start` in `test/steamfx.js` zeigte nichts. Klären, ob die Szene falsch ist oder der Start fehlt.
5. **Gräben** von nah prüfen. Achtung: `main` hat seit 30.12. eigene gemalte Gräben (`painted`, `dug` in `src/07g_krieg.js`); in der Steam-Seite gelten die 3D-Gräben (`dug3`).
6. **Neues aus `main`** in 3D nachziehen (Szenen 345 bis 357): zwei Versionen des Zerstörers, Trägerflugzeuge, Flugabwehr mit Munition, Inseln. Prüfen, was in der Steam-Seite noch altes Bild zeigt.
7. **Kleine Mängel:**
   - Fahrende Autos in Städten sind von nah unscharf (`car*` in `einheiten.py`, 26 Bilder fehlen noch).
   - Strassen enden am Stadtrand als runde Stummel.
   - Die Lichtung um den Tarnturm ist viel zu gross (`yards` in `06z_steam_boden.js`), brauner Saum um das Silo.
   - Keine eigenen Fabriken und Militärgebäude für Wüste und Schnee.
   - Kleine Einschläge an der Front wirken teils wie runde Punkte; Staubwand der Atombombe in der ersten Sekunde flach.
   - Südseiten grosser Gebirge flächig dunkel.
   - Nicht im Bild geprüft: MIRV, Aerosolbombe, Kurzstreckenrakete.
8. **Strenger Prüfer:** ein Agent, der nur Bilder beurteilt (jeder Ort bei Zoom 1, 4, 8, 14), dann eine Runde Verbesserungen.
9. **Echter PC mit Grafikkarte** (geht nicht im Cloud-Chat): 60 Bilder pro Sekunde bei 1440p, Wellen und Schaum in Bewegung, Zoom, Qualitätsstufen, Ton. Bisher lief alles nur mit Software-Grafik.
10. **App:** `npm run steam` in `app/`, Steam-Nummer eintragen, Erfolge, Kartenseite im Laden.
11. **Vor dem Verkauf:** Jemand mit Fachwissen muss die Lizenz von OpenFront prüfen, weil unsere Zahlen aus deren Code stammen.

## Was geprüft ist
@TEST@

## Arbeiten mit Agenten
- Bewährt: ein Agent pro Bereich in eigenem Worktree, oft committen, einer führt zusammen. Zusammen mehr als sechs Agenten brauchten das 5-Stunden-Limit in etwa einer Stunde auf; vier sind besser.
- Rendern und Browser-Tests immer über `tools/steam/schwer.sh`, sonst blockieren sie sich gegenseitig.
- Zusammenführen: Neue Seiten-Dateien unter `STEAM_PAGE` in `tools/build.py`. Danach `python3 tools/build.py`, nach `docs/` kopieren und `node test/pixgleich.js <worktree-von-main>`: Browser und Handy müssen gleich bleiben.
