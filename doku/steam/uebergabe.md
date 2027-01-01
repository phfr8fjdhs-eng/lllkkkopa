# Steam-Version: Übergabe an den nächsten Chat (Stand 1.1.2027)

Zuerst dieses Blatt lesen, dann `stand.md` (Aufbau und Arbeitsregeln). Branch: `claude/gifted-brown-4cbgeq`, `main` vom 31.12. (bis Szene 373) ist drin. Auf `main` kommt nichts ohne ausdrückliches Ja von Blackout.

## Auftrag (Blackout, 30.12.2026)
- Die Steam-Version soll «richtig krass» aussehen: Kampfkarte, Effekte, alles. Zielbild: rechte Hälfte von `vergleich.jpg`. Stand im Spiel: `stand-01-01.jpg`. Zeit spielt keine Rolle, mit mehreren Agenten arbeiten, alles mehrmals kontrollieren, alles sauber.
- **Schiffe:** Beim Fahren soll Schaum aus den Schrauben kommen (Düsenstrahl), gut sichtbar.
- **Züge:** richtig krass. Sie sollen nicht einfach an der Stadt in einem Tunnel verschwinden: Das Gleis geht in eine Einbuchtung hinein, dann ist der Zug weg, sauber.
- **Gräben:** richtig krass.
- **Explosionen:** Jede hinterlässt einen Krater.
- **Waffen:** Atombomben, jede Waffe, jede Rakete viel stärker.

## In fünf Minuten loslegen
1. `git checkout claude/gifted-brown-4cbgeq`, `npm install`, `pip install bpy==5.3.1 OpenEXR Pillow numpy` (Blender als Python-Paket, nur zum Rendern).
2. Bildpaket auspacken: `tools/steam/paket.sh auspacken` (die gerechneten Bilder liegen gepackt in `steam-paket/`).
3. `python3 tools/build.py steam`, dann `app/spiel/steam.html` öffnen (mit echter Grafikkarte in Chrome) oder Prüfbilder: `node test/steambild.js <ordner> stadt,fabrik,hafen,see 2,6,12`.
4. Nur nach Änderungen an Gebäuden nötig, Bilder neu rechnen: `FEIN=4 STRAHLEN=20 JOBS=1 tools/steam/schwer.sh python3 tools/steam/alles.py` (überspringt Fertiges). Danach `tools/steam/paket.sh einpacken` und committen.

## Was fertig ist
| Bereich | Dateien | Stand |
| --- | --- | --- |
| Landschaft, Meer, Flüsse, Wald, Berge, Grenzen, Nebel | `src/06z_steam_boden.js`, `tools/steam/boden.py`, `baeume.py`, `boden.md` | fertig, im Spiel angeschaut (Zoom 0,05 bis 16) |
| Gebäude: Fabrik (7 Produkte), Hafen, Silo, Flugplatz, Flugabwehr, Kanone, Radar, Posten, Tarnturm, Baustelle | `tools/steam/teile/boden.py`, `dach.py`, `industrie.py`, `militaer.py`, `streu.py` | fertig, alle 366 Bilder (Gebäude und Städte) mit dem letzten Code gerechnet |
| Städte: normal, Wüste, Schnee, 14 Bildstufen, je 3 Varianten | `tools/steam/teile/stadt.py`, `natur.py`, `_netz.py` | fertig |
| Effekte: alle Explosionen, Atom- und Wasserstoffbombe, Krater, Front | `src/06z_steam_fx.js`, `effekte.md`, `test/steamfx.js` | fertig; dazu Ruinen (`06z_steam_ruine.js`) und verseuchtes Land |
| Einheiten: Schiffe, Flugzeuge, Panzer, Autos | `tools/steam/einheiten.py`, `teile/schiff.py`, `flug.py`, `fahrzeug.py`, `src/06z_steam_einheiten.js` | fertig, alle Bilder gerechnet; auch Neues aus `main` |
| Waffen im Flug, Kielwasser, Triebwerke | `src/06z_steam_fahrt.js`, `tools/steam/waffen.py`, `test/steamfahrt.js` | fertig, im Spiel angeschaut; Aufbau und offene Punkte in `fahrt.md` |
| Gleise, Züge, Bahnhöfe, Einschnitt, Gräben, Pfeile | `src/06z_steam_front.js`, `tools/steam/bahn.py`, `test/steambahn.js` | fertig, Einfahrten hängen an den Strassen der Stadt |
| Startbildschirm, Bedienung, Programm (Electron, Steam-Brücke) | `src/06z_steam_titel.js`, `06z_steam_szene.js`, `06z_steam_stil.css`, `app/steam*.js` | fertig für den Browser-Test, App noch ohne Steam-Nummer |

## Plan: was als Nächstes kommt, in dieser Reihenfolge
1. **Echter PC mit Grafikkarte** (geht nicht im Cloud-Chat, das Wichtigste): Seite bauen, öffnen und spielen. Läuft es mit 60 Bildern pro Sekunde bei 1440p? Wellen, Schaum, Züge und Schiffe in Bewegung, Zoomen, Qualitätsstufen, Speicher nach einer Stunde, Ton. Bisher lief alles nur mit Software-Grafik.
2. **App:** `npm run steam` in `app/`, Steam-Nummer eintragen, Erfolge, Kartenseite im Laden. «Spiel verlassen» in der App prüfen.
3. **Vor dem Verkauf:** Jemand mit Fachwissen muss die Lizenz von OpenFront prüfen, weil unsere Zahlen aus deren Code stammen.
4. **Bilder für den Laden** in 1920 × 1080: Silo nah, Gräben mit Einschlägen, Wasserstoffbombe, Hafen, Wüstenstadt.
5. **Neues aus `main`** jeweils nachziehen: `git merge origin/main`, dann in `test/steamszene.js` die neuen Szenen anschauen. Ändert sich `06o_orte.js`, rechnet `alles.py` nur die betroffenen Bilder neu.
6. **Kleine Mängel:**
   - Der am Stadtrand vorbei geführte Fluss ist nur Anzeige; das Spiel rechnet mit dem alten Lauf (`boden.md`).
   - Am Nordrand der Erde sieht man eine gerade Linie zum Packeis.
   - Zwei Länder können fast gleiche Farben haben (kommt aus dem Spiel, nicht aus der Grafik).
   - Das Atom-U-Boot hat kein eigenes Modell; Fähnchen an Schiffen sind kleine Pixelbilder.
   - Fabriken und Militärgebäude in Wüste und Schnee werden nur umgefärbt, sie haben keine eigenen Modelle.
   - Pfeil und Schild eines Keils (Szene 363) sind nicht angeschaut; Pfeile wirken über hellem Gras noch etwas aufgesetzt.
   - Der Absturz mit dem noch nie gezeichneten Träger (`ground` in `src/06q_flug.js`) ist nur hinter `G.Steam` behoben, in der Browser-Version steht er noch.
   - Nur auf Probebildern oder gar nicht gesehen: Torpedo unterwegs, Bombe beim Fallen, Leuchtspur der Nahkanonen im Gefecht, Ton.
   - Dauerlauf: In 14 Spielminuten stieg der Speicher von 341 auf 382 MB, während viel mehr Einheiten dazukamen. Ein kleines Leck ist nicht ganz ausgeschlossen (`test/steamdauer.js`).

## Was geprüft ist (1.1.2027, mit `main` bis Szene 373)
- `node test/schnell.js`: alles gut, auch der Zeit-Test.
- `node test/pixgleich.js` gegen `main`: fünf Szenen der normalen und der Rohstoff-Version und die Szenen 163 und 184 der Pixel-Version mit «Rework» gleich (höchstens 0,12 % bewegte Pixel).
- Ein strenger Prüfer hat nur Bilder beurteilt und 27 Mängel notiert; fast alle sind behoben, der Rest steht oben bei den kleinen Mängeln.
- Alles nur mit Software-Grafik, nie auf einem echten PC.

## Arbeiten mit Agenten
- Bewährt: ein Agent pro Bereich in eigenem Worktree, oft committen, einer führt zusammen. Zusammen mehr als sechs Agenten brauchten das 5-Stunden-Limit in etwa einer Stunde auf; vier sind besser.
- Rendern und Browser-Tests immer über `tools/steam/schwer.sh`, sonst blockieren sie sich gegenseitig.
- Zusammenführen: Neue Seiten-Dateien unter `STEAM_PAGE` in `tools/build.py`. Danach `python3 tools/build.py`, nach `docs/` kopieren und `node test/pixgleich.js <worktree-von-main>`: Browser und Handy müssen gleich bleiben.
