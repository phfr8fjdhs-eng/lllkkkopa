# Steam-Version: Stand und Arbeitsregeln

Neu hier? Zuerst `uebergabe.md` (was fertig ist, was als Nächstes kommt).

Auftrag: `../plan-steam.md` und `../plan-12-3d-steam.md`. Zielbild: rechte Hälfte von `vergleich.jpg` und `probe-nah.jpg`. Blackout, 30.12.2026: «Mach alles richtig krass», auch die Kampfkarte und Effekte.

## So hängt es zusammen
| Teil | Wo |
| --- | --- |
| Aufnahme der Bauteile eines Gebäudes | `tools/steam/aufnahme.js` |
| Blender-Kern: Rahmen, Materialien, Formen, Licht, Ebenen | `tools/steam/kern.py` |
| Bauteile in 3D, eine Funktion pro Teil mit `@teil('name')` | `tools/steam/teile/*.py`; ohne eigene Funktion gilt der einfache Körper in `_grund.py` |
| Ein Gebäude ansehen | `node tools/steam/aufnahme.js factory 5 3 > x.json`, dann `BLAU=1 python3 tools/steam/bauen.py x.json x 4 24` → `x.blau.jpg` |
| Liste aller Bilder, ganzes Paket | `tools/steam/liste.py`, `python3 tools/steam/alles.py [namen]` → `app/spiel/paket/` (überspringt Fertiges) |
| Landschaft: Boden, Meer, Flüsse, Bäume, Grenzen, Nebel | `src/06z_steam_boden.js`, `tools/steam/boden.py`, `tools/steam/baeume.py`; Aufbau in `boden.md` |
| Effekte; Waffen im Flug und Kielwasser | `src/06z_steam_fx.js`, `06z_steam_krater.js`, `06z_steam_ruine.js` (`effekte.md`); `src/06z_steam_fahrt.js` (`fahrt.md`) |
| Züge, Gleise, Gräben | `src/06z_steam_front.js`, `tools/steam/bahn.py` |
| Bildpaket in Git, gepackt | `tools/steam/paket.sh einpacken`, `auspacken` (`steam-paket/`) |
| Seite bauen | `python3 tools/build.py steam` → `app/spiel/steam.html` (nicht in Git) |
| Bilder laden, Spielerfarbe einsetzen | `src/06z_steam.js` (`G.Steam`), eingehängt in `place` (`src/06p_rework.js`) |
| Im Spiel ansehen | `node test/steambild.js <ordner> stadt,fabrik,hafen 2,6,16` |
| Titel, Menü, Ladebild, Endbild, Einstellungen «Steam-Grafik», Erfolge melden | `src/06z_steam_titel.js`; Bild dahinter `src/06z_steam_szene.js` (`G.Steam.Szene`) |
| Look der ganzen Bedienung | `src/06z_steam_stil.css`, alles unter `html.steam`; setzt `tools/build.py` in die Seite |
| Einstellungen für alle Module | `G.Steam.guete` (`low`, `medium`, `high`, `auto`), `G.Steam.fxStaerke` (0 bis 1.5), `G.Steam.wackeln` (0 bis 1); Änderung als Ereignis `steam:grafik` am Fenster; Adresse `?guete=low&fx=0.5&wackeln=0&titelbild=0` |
| Programm für Steam | `app/steam-main.js`, `npm run steam` (`app/LIESMICH.md`, «Die Steam-Version») |
| Test Titel und Bedienung | `node test/steamapp.js [ordner]` |

Zoom: 16 Bildpunkte pro Kunstpixel ist ganz nah (Browser: 8). Ein Bild hat 4 Bildpunkte pro Bild-Einheit, das ist genau diese Nähe.

## Regeln für alle
- Neues nur in der Steam-Seite: eigene Dateien `src/06z_steam*.js` (in `tools/build.py` unter `STEAM_PAGE` eintragen), sonst hinter `if (G.Steam)` oder `G.STEAM`. Browser und Handy bleiben Bild für Bild gleich. Die Simulation wird nie angefasst.
- Licht von oben links, Schatten nach rechts unten, genau von oben. Echt und satt wie das Zielbild, nicht bunt, kein Spielzeug-Look.
- Fehlt ein Bild, zeigt das Spiel das heutige.
- Keine fremden Modelle, Bilder oder Logos. Oberflächen erzeugen wir im Skript.
- `build/` und `docs/` baut nur, wer zusammenführt. Einzelne Bilder kommen nicht in Git, nur gepackt in `steam-paket/` und kleine Vorschauen in `doku/steam/` (unter 300 KB).
- Rechnen teilen: Rendern und Browser-Tests immer über `tools/steam/schwer.sh <befehl>`.

## Bahn, Züge, Gräben, Schilder (`tools/steam/bahn.py`, `src/06z_steam_front.js`)
- Bilder: `python3 tools/steam/bahn.py <name …>` (Namen in `ALLES`), Ausgabe `paket/bahn/`, Liste `paket/bahn/stand.json`. Danach `alles.schreiben(…)` und `tools/build.py steam`. Achtung: jede Änderung an `bahn.py` macht für `alles.py bahn` alles neu (etwa 30 Bilder, je rund 100 s).
- Streifen (`gleis`, `bruecke`, `brueckeG`, `kopf`, `graben`, `grabenK`): 16 Lichtrichtungen, als Text in `paket.js`, Pixel für Pixel der Linie entlang gelegt (`lay`). Züge, `nest`, `unterstand`, `trichter`: 32 Richtungen, 8 × 4 Zellen, eigener Schatten `.sch`.
- Einfahrt in die Stadt: überall eine offene Bucht (`einschnitt` in `bahn.py`: `kurz`, `halt`, `bahnhof1` bis `bahnhof3`) mit Stützmauern, Bahnsteigen und Treppen; das Gleis sinkt ab, der Zug wird dunkler und verschwindet Wagen um Wagen unter einer Strasse. Fabrik und Hafen: `gueter`, `guek` (Tor mit Kran). Wo wenig Platz ist, die kurzen (`NEED`, `Z.station`). Ebene `.u` unter, `.o` über den Zügen.
- Wo die Bucht liegt: `S.leaves2` (`06s_schiene.js`) geht das Gleis entlang bis hinter das letzte Quartier des Stadtbilds (`townRim(u).fein`, gleicher Startwert wie das Bild: `Z.townOf`). Von beiden Enden des Decks führt eine Strasse in die Strassen der Stadt (`S.lanes`, Bild `gasse`), dazwischen liegt ein gepflasterter Bahnhofsplatz mit Bäumen und parkierten Autos (`forecourt`, `pave`, `Z.squares`: nach den Städten gezeichnet, an ihren Blöcken und Strassen ausgeschnitten, `cut`). Landstrassen (`Z.boden.roads`) enden vor einer Bucht; wo sie ein Gleis kreuzen, liegt ein Bahnübergang (`uebergang`, `CROSS`).
- Welcher Zug: `LOAD` nach der Nummer des Zugs; Länge `G.Schiene.CARS`. Sehr kurze Gleise macht `short` in `06s_schiene.js` gerade.
- Test: `tools/steam/schwer.sh node test/steambahn.js <ordner> gleis:<strecke>:<art 0-6>:<ort> <zoom>`; Gräben mit `SZENE=308 … graben 4,8,14`.

## Einheiten (Stand 31.12.2026)
- Alle Einheiten sind in voller Auflösung gerendert (`python3 tools/steam/alles.py einheiten [namen]`, 4 Punkte pro Bildpunkt, Träger 3,5). Alles neu zu rechnen dauert mit zwei Plätzen etwa eineinhalb Stunden.
- Radar, Nahabwehr und Starter stehen pro Modell an Ankerpunkten (`punkte` in `EINHEITEN`, `tools/steam/teile/schiff.py`), gelesen mit `G.Steam.unitAt`.
- Alle Schiffe, Flugzeuge oder kleinen Dinge auf einem Blatt, gezeichnet wie im Spiel: `node test/steameinheiten.js <bild.png> [schiffe|flug|klein] [zoom] [grad]` (`ZIEL=1` mit Gegner, `FIT=luft` Flugabwehr-Zerstörer).

## Runde vom 1.1.2027: Einheiten und Oberfläche
- Beim Laden steht zuerst ein kleines weiches Bild (`STEAM_PAKET.klein`, 48 Pixel, aus `alles.py`, `klein`), das scharfe blendet darüber ein (`Z.klein` in `src/06z_steam.js`, `W.building`). Fehlt `klein` im Paket, erscheinen wie früher die runden Zeichen: einmal `python3 tools/steam/alles.py` mit beliebigem Namen laufen lassen.
- Einheiten, die sich drehen, mischen zwei Richtungen (`Z.soft`): kein Sprung von Licht und Schatten mehr. Leuchtspur `Z.stream`, Rotor und Staub `Z.rotor`, `Z.dust`, Schaum am Rumpf `Z.rim`.
- Namen weichen den eigenen Gebäuden aus oder werden blass (`Z.nameFree`).
- Bilder in den Fenstern: `Z.orderPic` (was ein Knopf bestellt), `Z.linePic` (Forschung).
- Szenen von «Änderungen» samt Fenstern prüfen: `node test/steamszene.js <ordner> <nummer> <schritte.js>`.
- Szenen von «Änderungen» Takt für Takt, für Effekte: `node test/steamtakt.js <ordner> <szene> <x:y> <zoom,...> <tick,...>`.
