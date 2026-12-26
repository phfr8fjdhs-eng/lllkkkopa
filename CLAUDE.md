# Grenzland (lllkkkopa): Projektkarte

Echtzeit-Eroberungsspiel im Browser, Nachbau von OpenFront, als eine einzige HTML-Datei. Doku und Spieltexte deutsch (Schweizer Schreibweise: «ss», «Grösse»), Code-Kommentare englisch, Commit-Texte deutsch.

## Zuerst lesen, wenig lesen
- Nicht lesen und nicht durchsuchen: `build/index.html`, `docs/index.html`, `build/*.json` (riesige Ausgabedateien). Bei Grep `src/`, `tools/`, `test/` angeben.
- Die grossen Dateien (`03_game`, `04_units`, `06_view`, `07_ui`) nie ganz lesen: erst Grep nach dem Suchbegriff aus der Tabelle, dann nur die Stelle mit `offset`/`limit`.
- Regeln, Zahlen und Begründungen stehen in `doku/`. Nur die eine passende Datei öffnen (Tabelle unten).

## Arbeitsablauf
1. Nur `src/` ändern, nie `build/index.html` oder `docs/index.html` von Hand.
2. `python3 tools/build.py` schreibt `build/index.html` (klassisch), `build/rohstoffe.html` (Version «Rohstoffe», mit dem Modus «Markt»), `build/pixel.html` (Version «Langes Spiel – Pixel»), `build/rohstoffe-pixel.html` («Rohstoffe» in der Pixel-Version) und `build/pixel-test.html`; danach nach `docs/index.html`, `docs/rohstoffe/index.html`, `docs/pixel.html`, `docs/rohstoffe/pixel.html` und `docs/pixel-test.html` kopieren (GitHub Pages liefert `/docs` auf `main`). Alle mitcommitten. Die Prüfung auf GitHub (`.github/workflows/tests.yml`) meldet, wenn `build/` oder `docs/` nicht zu `src/` passen.
3. Jede Änderung, die man im Spiel sieht, bekommt eine Szene in «Änderungen» (`src/03e_neu.js`, zuoberst in `G.NEUES`; Anleitung in `doku/neuheiten.md`), geprüft mit `node test/neu.js`.
4. Passenden Test laufen lassen, dann pushen. Es arbeiten mehrere Leute: vor dem Push den aktuellen `main` holen. Schnelle Prüfung von allem ohne Browser: `node test/schnell.js` (Linter und 27 Tests, etwa eine Minute; für den Linter einmal `npm install`). Dieselbe Prüfung läuft auf GitHub bei jedem Push.

## Öffentliches Repo `grenzland` (seit 15.12.2026)
- Dieses Repo (`lllkkkopa`) wird privat: Code, Doku, Tests. Gespielt wird aus dem öffentlichen Repo `phfr8fjdhs-eng/grenzland`: https://phfr8fjdhs-eng.github.io/grenzland/pixel.html
- `.github/workflows/veroeffentlichen.yml` kopiert bei jedem Push auf `main` die Dateien aus `docs/` dorthin. `.github/workflows/app.yml` baut die Windows-Version (`app/`, Electron) einmal am Tag (nur wenn sich `docs/pixel.html` oder `app/` geändert hat, sonst von Hand unter Actions, «Run workflow») und legt sie in `grenzland` unter «Releases». Weil `lllkkkopa` privat ist, kostet jeder Lauf GitHub-Minuten; keine neuen Abläufe auf jeden Push dazubauen. Beides braucht das Secret `GRENZLAND_TOKEN` (Schlüssel nur für `grenzland`, läuft am 14.1.2027 ab, dann neu machen).
- In `grenzland` nie von Hand etwas ändern, es wird überschrieben. Links für Spieler immer auf `grenzland` zeigen lassen, nicht auf `lllkkkopa`.

## Feste Regeln
- Die Simulation muss auf jedem Gerät dieselben Zahlen liefern (Mehrspieler schickt nur Befehle). Darum `const Math = G.M`, Zufall nur über den RNG mit Startwert (`src/00_util.js`), kein `Math.random` oder `Date.now` in der Simulation. `node test/det.js` und `node test/posture.js` prüfen das.
- Die Zahlen stammen aus dem OpenFront-Quellcode. Bewusste Abweichungen stehen in `doku/openfront-abgleich.md`; dort nachführen, wenn eine dazukommt.
- Die Quellenangabe der Kartendaten auf dem Startbildschirm muss bleiben (`doku/erde.md`).
- Die 3D-Karte (Höhenkurven, Relief, Schnee, Wald als Baumkronen; `src/06h_pixmap.js`, `doku/grafik-vision.md`, Plan «Karte mit Höhenkurven») gehört nur in die Pixel-Version. Das normale Spiel, das Lange Spiel, die Version «Rohstoffe» und der Feldzug (Levels) behalten die heutige Karte (`View.color`, `src/06b_gl.js`). Nicht dort einbauen, auch nicht hinter `game.lang` oder einem Schalter. Die Pixel-Version ist ein eigener Build (`build/pixel.html`, `docs/pixel.html`, `G.VARIANT === 'pixel'`); nur ihre Seiten (`PIX_PAGE` in `tools/build.py`; seit 25.12.2026 auch `docs/rohstoffe/pixel.html`, dieselbe Pixel-Version mit Rohstoffen, `G.ROH`) enthalten die Karte, dazu die Testseite `docs/pixel-test.html`.
- Schalter «Rework» (Startbildschirm der Pixel-Version, zuerst aus): Anzeige `G.Rework.on` (in `06_view.js` `RL`), Simulation `game.rework`. Aus muss alles bleiben wie vor dem 25.12.2026; Neues am Rework immer dahinter.
- Pixel-Version: Vorbild Songs of Conquest. Karte und Gebäude immer zusammen nach den Stilregeln in doku/stil.md; jede Änderung mit Bild prüfen, Stadt und Landschaft zusammen. Auftrag und Stand: doku/pixel-auftrag.md.
- Die Reihenfolge der Dateien steht in `tools/build.py`; eine neue `src`-Datei dort eintragen (`SIM` für die Simulation, die auch im Worker läuft, `PAGE` für die Seite).
- Das Spiel läuft im Browser in einem Web Worker, die Seite liest eine Kopie, den Spiegel (`src/05b_sync.js`, `src/08b_host.js`). Die Anzeige verändert das Spiel nie, auch nicht nebenbei (siehe `postDensSeen`). Neue Felder der Simulation gehen von selbst hinüber. Reiner Arbeitsspeicher der Simulation (Heaps, Raster, Listen zum Wiederverwenden) kommt in `SKIP_GAME` und Co. `node test/worker.js` prüft, dass der Spiegel gleich bleibt.

## Leistung und Aufbau (Richtlinien, Kurzfassung)
Ziel: grosse Karten, viele Spieler und Einheiten, später Mehrspieler über einen Server, und das Spiel bleibt flüssig, auch auf dem Handy. Messungen, Engpässe und Plan: `doku/leistung.md`.
- Bei jeder neuen Funktion fragen: Was kostet sie pro Tick und pro Bild, und wie wächst das mit Feldern, Spielern und Einheiten (100, 1000, 10 000)? Was quadratisch wächst (jeder gegen jeden), braucht eine Suche über ein Raster wie `seaNear` (`src/04_units.js`).
- Simulation und Zeichnen bleiben getrennt. Die Simulation kennt kein DOM. Sie läuft im Worker und könnte so auch auf einen Server umziehen. Die Karte färbt die Grafikkarte (`src/06b_gl.js`), ohne sie das 2D-Bild. Beide folgen denselben Regeln (`View.color`), das prüft `test/gl.js`.
- Teure Arbeit nicht öfter als nötig: nur bei Änderungen (`markDirty`, `lastChange`), über Ticks verteilt (`(T + id) % n`), nur Sichtbares zeichnen.
- Im Hot Path keine unnötigen Objekte und Strings pro Einheit und Bild (Müllabfuhr).
- Erst messen, dann ändern (`test/phasen.js`, `test/stress.js`, `test/stress_view.js`, `test/prof.js`). Melden, was echt ist, was wahrscheinlich kommt und was nur theoretisch ist. Kein Umbau ohne messbaren Nutzen, keine Mikro-Optimierung.
- Optimieren darf keine Spielregel ändern: `det.js` und `posture.js` müssen gleich bleiben, und bei Simulationsänderungen eine Prüfsumme vorher und nachher vergleichen (`SUM=1 node test/stress.js`).
- Bedenken früh ansprechen, solange sie billig zu beheben sind.

## Karte von `src/` (Reihenfolge wie im Build, Zeilen ungefähr)
| Datei | Zeilen | Inhalt, Suchbegriffe |
| --- | --- | --- |
| `00_util.js` | 130 | RNG mit Startwert, `G.M` (Math, überall gleich), `G.fmt`, `G.within` |
| `01_map.js` | 460 | Karten laden und erzeugen, `G.COVER`, Gelände, Klima (`G.CLIMATE`, `G.addClimate`, `G.rowLats`, `map.elevOf`, `map.tempOf`, `map.coldOf`), Plan 5: Zellschicht `G.cellLayer` (`map.cW`, `cLand`, `cSpd`, `cDef`, `cRiv`, `cCover`; Zellgrösse `G.CELL` in `00_util.js`) |
| `02_path.js` | 270 | Seerouten (A*), `G.SeaGraph` |
| `03_game.js` | 1940 | Spielkern `G.Game`, Spielertypen `PT`, Einheiten `UT` (Gebäude zuerst, `G.isStruct`), Eroberung und Angriff (`conquer`, `attack`, `tickAttack`), Konstanten `G.COMBAT` (Bodenkampf), `G.MOMENTUM` (Schwung), `G.KESSEL`, `G.TERRAIN`, `G.groundSpeed`, `G.groundLoss`, `G.PACE`, `G.LANG` (Modus «Langes Spiel»), `G.START_GOLD`, `G.BOT_BOUNTY`, `G.LAND_GOLD`, `G.NUKE_PEACE`, `pathLane` |
| `03c_res.js` | 290 | nur Version «Rohstoffe» (`G.ROH`, beide Seiten; muss jede Neuerung mitbekommen): `G.RAW`, `G.WARE`, `G.RES_ICON`, Ländertabelle, Vorkommen (`attachCountries`, `map.deposits`), Anlagen auf Vorkommen (`G.DIG`, `G.DIG_OF`, `digCheck`, `dig`, `digGold`, `digAuto`, Zustand `game.dg`), `resTick`, `wareOf`; im klassischen Build nicht enthalten |
| `03f_markt.js` | 340 | nur Version «Rohstoffe», Modus «Markt» (`game.markt`, `doku/markt.md`): Güter `G.MK_GOODS`, Zahlen `G.MK`, Ländertabelle, Anlagen (`G.attachMarket`, `map.plants`, `G.marktFake` für Szenen), Übernahme (`marktCap`, `marktProg`), Weltmarkt (`marktTick`, Zustand `game.mk`), Grund einer Preisbewegung (`G.marktWhy`, `G.marktDir`, `G.marktHist`) |
| `03b_posture.js` | 440 | Aufstellung (Truppen-Netz): `postEffect`, `HAND` |
| `03d_level.js` | 530 | Feldzug: Levels als Daten `G.LEVELS`, `G.levelMap`, `levelSetup`, `levelTick`, `levelAllows`, Zustand `game.lv` |
| `03e_neu.js` | 720 | «Änderungen»: jede Änderung als Szene `G.NEUES` (Nummern ab 101), `G.levelDef` steht in `03d_level.js` |
| `04_units.js` | 1470 | Gebäude und Ausbau (`G.MAX_LEVEL`, `G.BUILD_TICKS`), Bomben, Flugabwehr (`G.CRUISE_RANGE`), Häfen nach Stufe (`G.HAFEN`, `tickPort`, `shipKind`), Kriegsschiffe (`tickWarship`, `patrolPoint`, `shipboom`, `G.WARSHIP_CAPTURE`) |
| `04b_rail.js` | 360 | Fabrik, Schienen, Züge: `railPath` (nur waagrecht und senkrecht), `rebuildRails`; Lieferungen `G.BAHN`, `tickDeliveries`, `railGuess` |
| `04c_lang.js` | 1210 | Modus «Langes Spiel» (`game.lang`): Front, Meldung «Truppen sammeln sich» (`langMass`), Abnutzung (`langWear`, `langSupply`), Eingraben (`digOf`), Verteidigungsposten (`postMag`, `postSpd`), Flugabwehr-Klassen (`samCan`), Städte unter Bomben (`cityHit`, `evacuate`), Waffen (`armSilo`, `weaponReach`, `salvo`, `structHit`), Aufklärung und Bündnisse (`radarRange`, `sendSpy`, `knows`, `allyAge`, `baseHost`, `langBases`), Forschung (`G.TECH`, `has`, `research`, `langResearch`, `techOffer`), Luftwaffe (`planeCheck`, `tickPlane`, `G.isField`), Marine (`subSeen`, `tickMine`, `langShip`; Schiffe folgen einem Schiff `followShip`, `keepWith`, Feld `fol`; ruhig auf Posten `standBy`, `preyOf`, `berth`, `giveWay`), Rüstungsindustrie (`armFactory`); Zahlen in `G.LANG`. Stützpunkt-Inseln: `G.ISLES` in `01_map.js` (`buildWorld(..., { isles })`, `map.isle`). Der Nebel ist nur Anzeige: `fogScan`, `fogHides`, `G.troopsSeen` in `06_view.js` |
| `04d_welt.js` | 790 | «Rework», Wirtschaft und Krieg (`game.eco`, Zahlen `G.WELT`, `doku/welt.md`): Gebiete `G.attachSites` (`map.sites`), Güter `G.GOOD`, Preise `ecoLevel`, `ecoBase`, Geld `earn`, `spend` (`p.finM`), «Alter» einer Wirtschaft `G.eraOf` statt der Uhr, Markt `ecoMarket`, Verträge `makeDeal`, Heimatabwehr `guardOf`, Panzer `buyTanks`, Wille `ecoWill`, eigene Flugzeuge `buyPlane`, Jäger `ecoField`, Befehle `ecoExec` |
| `04e_stufen.js` | 330 | «Rework»: Forschung in Linien `G.LINES` (Stufe `lineLv`, Zahlen `G.STUFEN`), Modelle der Einheiten (`u.mk`, `bestMk`, `fieldMk`, `can`, Umrüsten `refit`), Produkte der Fabriken `G.PROD` (`setProd`, `prodNet`, `brandOf`), dazu Nationen `ecoNationTech`, `aiProds`, `aiRefit` |
| `04f_waffen.js` | 450 | «Rework», Plan 8: Waffen und Antworten (`G.WAFFEN`): Ausrüstung der Schiffe `G.FIT` (`setFit`, `u.fit`), Bordabwehr `shipFlak`, Jäger greifen an `raid`, `autoStrike`, `duelOdds`, Tarnung `spots`, Flugabwehrkanone (Klasse 3, `takeGun`), A-10 `buyCas` |
| `04g_front.js` | 300 | «Rework», Plan 8: Krieg an Land (`G.FRONT`): Gräben `p.gr` (`trench`, `trenchAt`, `trenchLine`, `trenchHit`), Boden `groundFor`, Form des Angriffs `warMul`, Statistik `p.wst`, Sammeln `gather` |
| `04h_handel.js` | 310 | «Rework», Plan 8: Handel und Druck (`G.HANDEL`): `send`, Blockade `blockTick` (`u.shut`, `p.shutK`), `pressOf`, `demand`, Kriegsmüdigkeit `p.tireN`, Kriegswirtschaft `p.kw`, Reparieren `fix`, Gleise `cutRails`, Ende `winAt` (25 % des Landes) |
| `05_ai.js` | 520 | Bots und Nationen: `AI.nukeTarget`; mit «Rework» Plan der Ausgaben (`G.AI_PLAN`, `plan`, `fleet`, `blows`) |
| `05c_weltai.js` | 260 | «Rework»: wie Nationen mit der neuen Wirtschaft umgehen (`G.AI_WELT`): wen sie angreifen (`choose`, `giant`), Ausgaben `plan`, Schläge `blows`, Verträge `deals`, Antworten auf den Gegner `threat`, `needLine`, `fitOut`, Druck `press`, Blockade `fleet` |
| `05b_sync.js` | 550 | Simulation im Worker: Änderungen pro Tick (`G.SyncOut`), Spiegel auf der Seite (`G.SyncIn`), Felder, die nicht hinüber gehen (`SKIP_GAME`, `SKIP_PLAYER`, `SKIP_ATTACK`), Karte kopieren (`G.mapPack`), Worker-Schleife (`G.simWorker`), Vergleich für Tests (`G.syncDump`) |
| `06a_audio.js` | 190 | Ton und Musik aus dem Browser: `G.Audio` |
| `06a_front.js` | 290 | «Stücke 4×4»: die Front Feld für Feld, laufend (`Front.BEAT`; Zahl der Schritte nach Gerät: `liveFrame` in `06j_pixworld.js`), Kanten genau den Feldern entlang (1×1), auf der Grafikkarte, für die weite Karte und die Landschaft: `G.Front` (`mark`, `step`, `render`, `Front.GLSL` mit `frontAt`); Überlagerung der Kacheln daraus in `06j_pixworld.js` (`LIVE`, `liveOv`, `FS_OVER`, gleiche Regeln wie `G.PixMap.overlay`: immer beide ändern), `?live=0` alter Weg |
| `06b_gl.js` | 560 | Karte auf der Grafikkarte (WebGL 2): `G.MapGL`, Shader `FS_TILE` (Regeln wie `View.color`), Stücke (`chunks`), Schattierung pro Zelle (`shade`), Rückfall ohne Grafikkarte (`MapGL.wanted`, `?gl=0`, `?gl=1`) |
| `06c_pixel.js` | 520 | Pixel-Stil, nur in der Version «Langes Spiel – Pixel» (`build/pixel.html`, `G.VARIANT === 'pixel'`; `doku/stil.md`; die Dateien `06c` bis `06g` stehen in `PIX_PAGE` in `tools/build.py`): Pixelpuffer `Pix`, isometrische Formen (`Iso`), Blickwinkel `G.PIX_VIEW` (Runde 4: `grid`, gerade zum Raster der Karte; `Iso.world`, `Iso.facing`), Schatten nach Höhe `castShadows`, Stilregeln `G.PIX_STYLE` (eine Pixelgrösse, Licht, Schatten, Tönung, Kacheln, `era` modern oder mittelalter, `?era=`), Spielerfarbe (`G.Pixel.canvas`), die 8 Schiffe aus dem Sheet (`SHIPS`); Palette `src/assets/palette.js` (`G.PIX_PAL`). Testseite `docs/pixel-test.html` (`src/pixel-test.html`) |
| `06d_pixart.js` | 1340 | Bilder im Pixel-Stil: Gebäude A bis E und Zustände, Truppenboot: `G.PixArt` (`city` nach `G.PIX_STYLE.era`: `cityModern` auf dem Plan (`onPlan`, `home2`, `gtower`, `stepTower`, `stadium2`; Runde 6: Bahnhof `glasshall`, `shelter`, `hut`, `buffer`, Busse und Taxis, Turmschatten `SHC`; Runde 15: Stadt-Typen `typedLot`, `clayHouse`, `woodHouse`, `palm`, `fir`, Bodenplatte `cityPlate`), `block`, `tower`, oder ausgeschaltet `cityMedieval` mit `th`, `row`, `church`, `wall`; `cottage` (`cottageModern`, `cottageMedieval`), `factory`, `port`, `defense`, `sam0`, `sam1`, `radar`, `airfield`, `cloak`, `building`, `boat`, `stage`) |
| `06e_pixfx.js` | 500 | Pixel-Stil, Teil 2: `G.PixFx` (Abwehrschiff `war4`, `mine`, `target`, Züge `car` (Dach und Wand zum Betrachter, 4 Richtungen), `rail`, Flugzeuge `plane` in 8 Richtungen, Effekte `explosion`, `splash`, `sink`, `gold`) |
| `06i_pixships.js` | 310 | Pixel-Stil, Schiffe von oben in 8 Richtungen: `G.PixShips` (`ship(kind, dir)`, `DESIGNS` pro Klasse, `frame`); steht in `PIX_PAGE` vor `06f` |
| `06f_pixdraw.js` | 270 | Pixel-Stil auf der Karte, nur in der Pixel-Version (`PIXEL` in `06_view.js`): `G.PixDraw` (Zoom-Stufen `G.PIXLOD`: Zeichen weit weg, Modelle nah, Überblendung und Bau-Budget; Bilder einmal bauen, 3 Grössen, Canvas pro Spielerfarbe, `blit`, `blitFit` auf dem Raster der Karte (`fixed.ox`, `fixed.oy`), `kindOf`, `building`, `ship`, `iconImg` für Bauleiste und Menü) |
| `06g_pixarms.js` | 80 | Pixel-Stil, Teil 4: Waffen im Flug (`G.PixArms`, `arm(type, dir)`), gezeichnet mit `G.PixFx.plane`; das Silo steht in `06d_pixart.js` (`silo`) |
| `06h_pixmap.js` | 1660 | Pixel-Stil, Karte (Plan «Karte mit Höhenkurven» und «Songs of Conquest», `doku/stil.md`, Abschnitte «Stilregeln» und «Karte»): Zahlen `G.PIXMAP`, Gebäudeboden, Lichtung, Gärten (`o.structs`), Plan der Gebäude (Runde 4: `plan`, `cityPlan`; Runde 6: Bahnhof `stationPlan`, Gleiszone `trk`, Stadtform `FORM`; Runde 7: Weiche als Bogen `smoothS`, Bahnhof D/E mit Vorplatz an der Hauptstrasse und Portal `trk.cov`, Wendeplatz `bulb`, Bahnhofszellen `STN`, Formen `formCells`; `homeLots`, `yardPlan`, Materialien `G.PM_MAT`, `planGround`), Häuschen-Plätze `townHouses` (modern: `suburb`), Felder `fieldAt` (Runde 5: Parzellen in Streifen, `FA`; Runde 6: Wiese um Höfe `NOF`), Ufer und Mündung (Runde 6: `RVA`, `rvOf`, `rawOf`), Überlagerung `overlay` (Gebiete, Grenzen, Nebel), Strand, Schlagschatten, Palettenstufen (`snapTable`), `G.PixMap` (`Source`: weiche Höhe `elev`, `massOf`, lange Flüsse `long`, Schichten pro Block `block`/`layer` (Bedeckung, Wald, Flüsse); `render`: ein Bild in Kunstpixeln mit Relief, Kurven, Schnee, Kronen, Wasser, Flüssen, Vorlage für den Shader, `o.kinds`; `fromCut`; Runde 15: Typ der Stadt `townSite`). Ausschnitte der echten Karten für die Testseite: `tools/karte_ausschnitte.js` → `src/assets/karte-ausschnitte.json`. Nur für die Pixel-Version, nie ins normale Spiel (siehe «Feste Regeln») |
| `06j_pixworld.js` | 720 | Pixel-Version: die Landschaft auf der ganzen Karte (`G.PixWorld`): Kunstpixel pro Feld (`K`, `G.pixK`), Stufen nah/mittel/weit und Übersicht (`stage`), Zoom auf ganze Vergrösserungen (`snap`, in `clampCam`), Kacheln von 64 × 64 Feldern im eigenen Worker (`G.PIXMAP_SRC`), Zwischenspeicher (`G.PIX_STYLE.cacheMB`), Gebäude pro Kachel (`buckets`, `foot`), Überlagerung pro Kachel im eigenen Worker (`overlay`, `ovWorker`, `mark` aus `View.flush`), Vorwärmen (`prewarm`), Teile im Bild zuerst (`PARTS`, `sharp`; Runde 7: Stücke von 32 × 32 Feldern `partsOf`, `partsDone`), Runde 15: Stadt nicht in den Kacheln `townsOwn`, Typ der Stadt aus dem Worker `G.pixCityType`, `cityWet`; Gebäude weg vom Fluss (Runde 5: `placeOf`; Runde 6: nahe Nachbarstädte gerückt `townShifts`), gezeichneter Fluss (`riverPx`, `riverVer`); nur in `PIX_PAGE` |
| `06k_spur.js` | 162 | Pixel-Version, Option «Blaue Spur»: die Ansicht «Handelswege» mit Shift + B (`doku/stil.md`): `G.Spur` (`scan`, `fx`, `routes`, `show`); nur Anzeige, in `PIX_PAGE` |
| `06l_plan.js` | 110 | Pixel-Version, Planansicht (Taste M): Höhenlinien, Schattierung und Flüsse über der Karte: `G.PlanView` (`show`, `draw`, Stücke werden einmal gemalt); nur Anzeige, in `PIX_PAGE` |
| `06m_real.js` | 750 | Pixel-Version, gemalte Bilder statt Pixelbilder (`doku/stil.md`, «Gemalte Bilder»): `G.Real`: Einheiten `ART`, Gebäude `B` (`R.building`), Züge `R.car`, Gleise `R.track`, Bahnhöfe `R.station` und `R.stationTop`, Schiffe `R.ship`, Flugzeuge `R.plane`, Raketen `R.weapon`, Explosionen `R.blast`, `R.nuke`; in `PIX_PAGE` |
| `06n_oben.js` | 330 | Pixel-Version, «Rework» (`doku/stil.md`, «Rework»): Malen genau von oben, `G.Oben` (`O`): Maler `O.P` (Farbe und Höhe, `finish` mit Schatten), Farben `O.K`, Häuser, Fahrzeuge, Schiffe, Flugzeuge, `O.unit`, `O.small`, `O.shrink`; kein DOM, läuft auch im Worker (`G.OBEN_FNS`) |
| `06o_orte.js` | 430 | «Rework», die Orte: `O.build(kind, Stufe, …)` (Flugplatz, Hafen, Silo, Flugabwehr, Radar, Posten, Fabrik, Tarnturm, Baustelle, Stadt `city`), `O.stage`, `O.SIZE`, `O.rim`, `O.still`; in der Landschaft `terraces`, `woodside`, `waterfront`, `roads`; `meta` sagt, was sich wo bewegt |
| `06p_rework.js` | 330 | «Rework» auf der Seite: Schalter `G.Rework.set`, Worker und Zwischenspeicher der Bilder (`place`, `sprite`), Gebäude (`W.building`, `moving`), Schiffe (`W.ship`, `deckOps`, Ausrüstung `fitted`, Bordkanone `closeGuns`), Fahne `banner`, Bahnhofsrand `townRim`; steht in `06_view.js` als `RL` an der Stelle von `G.Real`; weit weg Zeichen statt Schiffe `sign`, `farOf`; Rohr oder Fahrzeug einer Rakete `W.hole`, `W.samMouth` |
| `06q_flug.js` | 125 | «Rework», gezeigte Flugwege: `G.Flug` (`plane`: Katapult oder Bahn, Kurven `dubins`, Anflug, Landung; `rocket`, `rise`: Start aus dem Silo); nur Anzeige |
| `06r_fahrt.js` | 95 | «Rework», gezeigte Fahrt der Schiffe: `G.Fahrt` (`even` glättet den Weg, `pose` Lage und Bug, `behind` für das Kielwasser, `spread` schiebt Schiffe auseinander, die übereinander lägen); nur Anzeige |
| `06s_schiene.js` | 215 | «Rework», Schienen: `G.Schiene` (`geo` Linie aus dem Weg des Spiels, `bridges`, `tracks`, `station`, `stationTop`, `plan` und `trace` für die Vorschau); nur Anzeige |
| `06t_treffer.js` | 130 | «Rework», Einschläge pro Gebäudeart: `G.Treffer` (`see`, `boom`, `draw`, `KIND`), Trümmer und Rauch; nur Anzeige |
| `06u_zeichen.js` | 190 | Pixel-Version, Zeichen der Gebäude in Bauleiste und Menü, schwarz-weiss (auf der Karte die alten): `G.Zeichen` (`layers`, `svg`, `draw`, `groundOf`) |
| `06v_flaggen.js` | 100 | Pixel-Version, Flaggen: `G.Flaggen` (`MADE` Rezepte der Länder, `PATTERNS`, `SIGNS`, `pic`, `html`); Kürzel im Feld `flag`, geprüft mit `G.flagOk` (`00_util.js`); Auswahl beim Namen: `flagField` in `07_ui.js` |
| `06w_einheiten.js` | 80 | Pixel-Version, Zeichen der Flugzeuge, Raketen und Schiffe weit weg: `G.UnitSign` (`HALF` Umrisse, `MARK` Merkmale), mit und ohne «Rework» |
| `06w_anlagen.js` | 210 | Rohstoffe – Pixel: Bilder der Anlagen auf den Vorkommen und im Modus «Markt», `G.Anlagen` (`build`, `draw`, `size`); Teile aus `06n_oben.js` |
| `06_view.js` | 4480 | Zeichnen: `View.color` (Farbe eines Felds), `flush`, Ersatzbild der Pixel-Version ohne Grafikkarte (`View.lf`, Einstellung «Kartenschärfe» `G.lowF`, `pickOf`, `resharp`; runde Grenzen mit «Stücke 4×4»: `shown`, `softAt`, `softPiece`, `softRun`), `shadeScan`, `View.pose`, Strassen und Brücken der Pixel-Version (`roadShape`, `roadPix`, `bridgePix`), eigene Bahntrasse der Pixel-Version (Runde 5: `pixRailGeo`, `endFix`, `trackShape`, `trackPix`, `railDirs`; Züge fahren darauf; Runde 6: Ausfahrt aus der Stadt `easePath`, um einen Fluss längs herum `riverDetour` (bevorzugt gerade Querungen), Anschluss ans Werkgleis der Fabrik in `endFix` (`fac`), Brücken und Prellbock im Hof in `trackShape`, Bahnhofszone `inStation`, Züge am Bahnsteig `parkedTrains`; Runde 7: Zug unter dem Vorplatz verdeckt `geo.cov`, Plan eines Gebäudes für Tests `G.pixPlanOf`; Runde 14: Gleisenden `endsOf`, Kopfbahnhof an jedem Gleis `stationOf`, Zug auf dem Gleis festhalten in `drawTrainPix`), `drawReach`, `drawRaids`, `drawFronts`, `drawNet`, `railGeo`, `worldColors`, `placeName`, `G.ICON` |
| `07_ui.js` | 3100 | Bedienung: Tasten, Menüs, Touch, `#hotbar`, `view.ghost`, `showPeek` |
| `08_net.js` | 340 | Mehrspieler über MQTT: `G.RELAYS` |
| `08b_host.js` | 110 | Wo das Spiel läuft: `G.Host` (Worker oder mit `?worker=0` auf der Seite), `exec`, `order`, `step`, `ready` |
| `07b_level.js` | 240 | Feldzug auf dem Bildschirm: `G.Feldzug` (Levelseite, Quest-Leiste `#lvBar`, Tipps `#lvTip`, Endfenster); nutzt `G.ui` aus `07_ui.js` |
| `07c_neu.js` | 150 | «Änderungen» auf dem Bildschirm: `G.Neuheiten` (Liste, Leiste `#nwBar`, Bildausschnitt `frame`) |
| `07e_welt.js` | 300 | «Rework», Fenster «Wirtschaft» (`G.Welt`): Leiste `#weBar`, Seiten Finanzen, Güter, Handel, Armee, Karte einer Fabrik `works`, eines Hafens `dock`, eines Flugplatzes `field`, Gebiete auf der Karte `draw`, Güterzeichen `cargo` |
| `07f_baum.js` | 330 | «Rework»: Forschung als Baum auf dem ganzen Bildschirm (`G.Baum`, `html`, `act`, `strong`) |
| `07g_krieg.js` | 330 | «Rework»: Gräben zeichnen und zeigen, A-10 über der Front, Zeichen «Truppen sammeln sich», Fenster «Krieg» (`G.Krieg`: `tool`, `ground`, `above`, `page`, `tip`) |
| `07h_handel.js` | 210 | «Rework»: Seite «Handel» (`G.Handel`: `page`, `deal`, `send`, `press`), Kasten «Zu Hause», Zeichen für Blockade und zerbombte Gleise |
| `07d_markt.js` | 230 | nur Version «Rohstoffe», Modus «Markt» auf dem Bildschirm: `G.Markt` (Marktleiste `#mkBar`, Kurve `#mkPop`, Länderkarte in `#land`, Anlagen auf der Karte `draw`, Zeilen für «?» `helpHtml`); in `tools/build.py` unter `RES_PAGE` |
| `template.html` | | Seitengerüst (HTML und CSS) |

Weitere Ordner: `tools/` (Bauen und Kartenerzeugung, Python; dazu `stil_muster.js`, `vergleich_b.js`, `pixelschrift.py` der Pixel-Version), `test/` (Tests, Node), `build/` und `docs/` (Ausgabe).

## Welche Datei in `doku/`
| Frage | Datei |
| --- | --- |
| Tasten, Bots, Ausbau, Flugabwehr, Schienen, Bomben-Anzeige | `spielregeln.md` |
| Netz, Marsch, Dichte und ihre Wirkung | `aufstellung.md` |
| Schalter «Truppenkonzentration», «Netz», «Richtungsangriff», «Angriffspfeile planen» | `pfeile.md` |
| Kampfsysteme «Grenzland» und «Feste Grenzen» | `kampfsysteme.md` |
| Kessel, Schwung, «Bahn: Lieferungen», «Häfen nach Stufe», Gebäude nach Stufe | `testschalter.md` |
| Erdkarte, Daten, Lizenzen der Daten, Gelände | `erde.md` |
| Mehrspieler, Vermittler | `mehrspieler.md` |
| «Rework»: Wirtschaft (Gebiete, Güter, Verträge) und Krieg (Heimatabwehr, Panzer, Kapitulation, Flugzeuge) | `welt.md` |
| Version «Rohstoffe»: Länder, Preise, Länderkarte | `rohstoffe.md` |
| Modus «Markt» der Rohstoff-Version: Anlagen, Übernahme, Weltpreise | `markt.md` |
| Herkunft der Zahlen, Abweichungen von OpenFront | `openfront-abgleich.md` |
| Welcher Test wofür | `tests.md` |
| Feldzug: Levels, Quests, Sterne, wie man ein Level anlegt | `feldzug.md` |
| Was wann und warum geändert wurde | `aenderungen.md` (Runde 7 und neuer; älter in `archiv/aenderungen-bis-runde6.md`) |
| Bereich «Änderungen»: Szenen, wie man eine neue einträgt | `neuheiten.md` |
| Wohin das Spiel geht, Reihenfolge der nächsten Schritte | `vision.md` |
| Leistung: Messungen, Engpässe, Plan | `leistung.md` |
| Pixel-Stil des Langen Spiels: Regeln, Spielerfarbe, Aufbau | `stil.md` |
| Grafik-Vision (2D mit 3D-Look von oben) und Vorgabe für Einheitenbilder von aussen | `grafik-vision.md` |
| Auftrag Pixel-Version wie «Songs of Conquest» (wörtlich) und Stand der Arbeit | `pixel-auftrag.md` (Runde 9: offene Fehler, Auftrag, Stand; Runde 1 bis 8 in `archiv/pixel-auftrag-runde1-8.md`, Prüferantworten in `pruefer/`) |
| Spielmodus «Langes Spiel»: Pakete, Regeln, Zahlen (`G.LANG`, `opts.lang`) | `langes-spiel.md` |
| Plan Runde 15: drei Stadt-Typen (normal, Sand, Schnee) statt Stadt in den Kacheln (gebaut, Abweichungen in `aenderungen.md`; Recherche `recherche-runde15.md`) | `plan-stadt-typen.md` |
| Forschung mit Punkten statt Unis (Entwurf, noch nicht gebaut) | `forschung-entwurf.md` |
| Sachen für später (Links zu Discord, YouTube, Instagram, TikTok; Seite für Modding mit eigener Karte und Waffen; eroberte Städte kaputt; Züge; Flackern beim Zoomen; Nebel bei Schienen und Flügen; Phase 2: genauere Version auf Steam), noch nicht gebaut | `plan-zukunft.md` |
| Plan 3 aus dem Playtest: Spielregeln (Angriffe langsamer, Kessel, Land bringt kaum Truppen, Angriff auf Spieler erst nach Forschung), Stand pro Schritt | `plan-3-spielregeln.md` |
| Plan 4: Wirtschaft und Gleichgewicht (Krieg kostet Gold, mehr Einkommen vom Land, Ruhe nach dem Ausbreiten, Atomwaffen ins Endspiel), Messung und Vergleich mit anderen Spielen; Entwurf, nicht gebaut | `plan-4-wirtschaft.md` |
| Messung vom 25.12.2026: wer wie viel Land und Gold hat, mehr Bots, was die Partie kippt; Vorschläge, nichts gebaut (`test/land.js`) | `notizen-geld-land-bots.md` |
| Plan Luft und See (Lennos Ideen vom 26.12.2026): Flugzeuge kaufen (Nighthawk, B-21), Bomber aus der Entfernung, Schiffe im Hafen gehen mit kaputt, Preise; noch nicht gebaut | `plan-luft-see.md` |
| Plan 5: Leistung, das Lange Spiel rechnet in Zellen von 4 × 4 Feldern (Schalter `opts.zellen`), Pixel-Version auf die Grafikkarte, Messungen; Entwurf. Wer macht was: Tafel `plan-5-stand.md` (vor jeder Arbeit lesen) | `plan-5-leistung.md` |
| Plan 7: erst aufbauen, dann Krieg; woher Truppen kommen (Messung Dänemark), Städte sollen sich lohnen; Entwurf, nicht gebaut | `plan-7-aufbau-truppen.md` |
| Plan 8 (Auftrag vom 26.12.2026, nur «Rework»): Forschung auf dem ganzen Bildschirm, neue Waffen mit Gegenmitteln, Verteidigungslinien, Handel; Schritte und Stand (Abschnitt «Stand») | `plan-8-eskalation.md` |
| Playtest 14.12.2026: Plan in 6 Phasen (Ping-Pong, Balancing, Nebel, HUD, Forschung, Grafik), Befund zu Phase 1 | `plan-playtest-14-12.md` |

## Welcher Test
- Alles Schnelle auf einmal: `node test/schnell.js` (Linter `npx eslint src` für unbekannte Namen und Ähnliches, dazu alle Tests ohne Browser)
- Robustheit: `node test/fuzz.js` (jeder Modus ein ganzes Spiel mit zufälligen und unsinnigen Befehlen und allen Fragen der Bedienung; nichts darf abstürzen oder NaN werden)
- Regeln und Zahlen: `node test/sim.js`, `node test/all.js`
- Plan 5, Zellen: `node test/zellen.js` (Zellschicht `G.cellLayer`, `klein` ohne die Erde), `node test/kampf.js zellen` (Tempo mit und ohne Zellen), `node test/det.js zellen` (Gleichlauf und `checkCells`); jeden Test mit Zellen: `node -r ./test/zellen-an.js test/<test>.js`
- Zoom mit dem Mausrad (Feder: weich, kein Überschwingen, gleich bei jeder Bildrate): `node test/zoomfeder.js` (nach dem Build)
- Keil und Abschnitt im Langen Spiel (kommt an, steht nicht still, Breite, endet ohne Anschlussland, mit und ohne Stücke): `node test/keil.js`
- Angriff planen («Los», reifen, Planansicht, Hilfe für Verbündete) im Browser: `node test/planen.js [ordner]` (nach dem Build); lohnt sich ein geplanter Pfeil gegen die ganze Front: `node test/planwert.js`
- Spät im Spiel: `node --max-old-space-size=6144 test/spaet.js [minute] [startwert]` (Simulation, `PROF=1` mit Profil), `node test/haenger.js [minute]` (was die Seite aufhält, etwa 8 Minuten, nach dem Build)
- Bodenkampf: `node test/kampf.js` (Messbank; `systeme` vergleicht die zwei Kampfsysteme), Gleichlauf je System: `node test/det.js grenzland`, `node test/det.js grenzen`
- Ping-Pong (grosses Reich fällt in unter 1 s): `node test/pingpong.js` (ganze Spiele, Weg und Dichte jedes verlorenen Felds), `node test/pingpong.js szene` (der Fall von Hand); Kessel im Langen Spiel (wer ihn bekommt, wie schnell er fällt): `node test/kessel.js`
- Gleichlauf auf allen Geräten: `node test/det.js`, `node test/posture.js`
- Schalter (Truppenkonzentration, Netz, Richtung, Pfeile): `node test/pfeile.js`
- Version «Rohstoffe»: `node --max-old-space-size=4096 test/res.js`; Modus «Markt»: `node --max-old-space-size=4096 test/markt.js`, Browser `node test/markt_ui.js [desktop] [worker]`
- Feldzug (jedes Level baut sich, bleibt gleich, ist zu gewinnen): `node test/level.js`
- «Änderungen» (jede Szene baut sich, bleibt gleich, zeigt ihre Änderung): `node test/neu.js`
- Eine ganze Runde im Browser wie ein Spieler (Pixel-Seite, Worker, Erde, 4×; Fehler, kaputter Text, Endfenster): `node test/durchspielen.js` (nach dem Build, etwa 15 Minuten)
- Bedienung im Browser: `node test/ui.js` (braucht Playwright und Chrome), schnelles Verdichten, Kürzel, Bauleiste: `node test/pinsel.js`; Grösse der Bedienung und Bauleiste der Pixel-Version: `node test/bedienung.js [ordner]`; Forschungsbaum und «Uni bauen»: `node test/forschung.js [ordner]`
- Pixel-Version, Flackern beim Zoomen: `node test/flackern.js [html] [cpu] [szene]`; Linien zwischen den Kacheln beim Zoomen: `node test/kachelnaht.js [html] [n] [szene]`; Info-Kästchen der Forschung wischen: `node test/forschung_wisch.js [ordner]` (beide nach dem Build)
- Kreise der Flugabwehr gegen echtes Abfangen: `node test/abwehr.js`; Flaggen (jede Nation, eigene, Mehrspieler): `node test/flaggen.js` (nach dem Build)
- «Rework», Wirtschaft und Krieg: `node test/welt.js`, Gleichlauf `node test/det.js welt`, Unsinn `node test/fuzz.js welt`, ganze Partien `node --max-old-space-size=4096 test/land.js 60 <startwert>`
- «Rework», Waffen und Antworten: `node test/waffen.js`; Krieg an Land (Gräben, Keile, Städte): `node test/graben.js`; Handel, Blockade, Druck, Reparieren: `node test/handel.js`
- «Rework», Nationen geben ihr Gold klug aus: `node test/nationen.js`; ganze Partie `node --max-old-space-size=4096 test/land.js`
- Abfangjäger gegen Bomber, Schiffe folgen einem Schiff: `node test/verband.js`; wie Schiffe fahren: `node test/schiffe.js`
- Spielmodus «Langes Spiel»: `node test/lang.js`, Gleichlauf `node test/det.js lang`, Inseln auf der Erde `node --max-old-space-size=6144 test/inseln.js`
- Pixel-Version, «Stücke 4×4»: rückt die Grenze laufend Feld für Feld vor, ohne Sprung: `node test/front.js [zoom] [bilder] [ordner]` (nach dem Build, ohne Grafikkarte einige Minuten)
- Pixel-Version, «Stücke 4×4»: zeigt jede Kachel denselben Stand: `node test/frontstand.js [karte] [runden] [ordner]` (nach dem Build)
- Pixel-Version, Nebel (weich, gesammelt, kostet in Ruhe nichts): `node test/nebel.js [karte]` (nach dem Build)
- Pixel-Version, Ausbreitung (Grenze im Takt, gleitet): `node test/ausbreitung.js [karte] [sekunden] [zoom]` (nach dem Build, `PHONE=1` wie ein Handy)
- Schalter «Rework» (aus wie bisher, an neu): `node test/schalter.js`, Gleichlauf `node test/det.js rework`, Bild aus wie ein alter Stand: `PIXEL=191,184 node test/pixgleich.js <worktree>`; Browser-Tests mit Rework: Seite mit `?rework=1`
- «Rework», Bilder von oben (jede Stufe, Art, Richtung): `node test/oben.js`; Anlagen der Rohstoffe: `node test/anlagen.js`; Flugwege (keine Sprünge, ruhige Landung): `node test/flug.js`; Schiffswege: `node test/fahrt.js`; Schienen (Vorschau gleich gebaut, Brücken): `node test/schiene.js [ordner]` (nach dem Build)
- Pixel-Stil (Palette, Grössen, gleich beim zweiten Mal): `node test/pixel.js`; Bilder weit/mittel/nah `node test/pixshot.js szene 163 <ordner>` bzw. `erde <ordner>`; Leistung der Landschaft `node test/pixleistung.js`; Stadt gründen und ausbauen `node test/stadtruckeln.js [cpu] [zoom]`; Stadt-Typen auf der Erde `node test/stadttypen.js [ordner]`; andere Versionen unverändert `node test/pixgleich.js <worktree-von-main>`; Karte (Ausschnitt gleich wie ganze Karte, gleich beim zweiten Mal): `node test/pixmap.js`; Testseite `docs/pixel-test.html` (nach dem Build)
- Leistung: `node test/phasen.js` (wohin ein Tick geht: Eroberung, Dichte, Bots, mit Spitzen), `node test/stress.js` (Simulation mit 100 bis 10 000 Schiffen), `node test/stress_view.js` (Bild, nach dem Build), `node test/zoom_schnell.js` (schnell zoomen mit dem Mausrad: Bildabstand, Punkt unter der Maus; nach dem Build), `node test/zoomladen.js` (Pixel-Version: wie lange bis scharf, ob Felder einzeln laden; nach dem Build), `node test/startladen.js` (Pixel-Version: Ladebild beim Start, erstes Hineinzoomen, Speicher; nach dem Build), `node test/minute30.js` (Pixel-Version bei Minute 30, lebend oder besiegt, mit und ohne Fenster «Niederlage»; `CHROME=1` mit echter Grafikkarte; nach dem Build), `node --max-old-space-size=6144 test/skala.js` (womit was wächst: Felder, Grenze, Spieler, Einheiten, Speicher pro Feld, Nachricht Worker an Seite)
- Echte Partie nachstellen und messen, woher ein Lag kommt (auf einem PC mit Grafikkarte): `test/partie.mjs` (Aufruf im Kopf der Datei, Ergebnisse in `doku/leistung.md`)
- Worker und Spiegel: `node test/worker.js [karte] [sekunden]`, Karte auf der Grafikkarte: `node test/gl.js` (beide nach dem Build). Browser-Tests, die direkt ins Spiel greifen, öffnen die Seite mit `?worker=0`.
