# Steam-Version: Stand und Arbeitsregeln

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
- `build/` und `docs/` baut nur, wer zusammenführt. Bilder kommen nicht in Git, ausser kleinen Vorschauen in `doku/steam/` (unter 300 KB).
- Rechnen teilen: Rendern und Browser-Tests immer über `tools/steam/schwer.sh <befehl>`.
