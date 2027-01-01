# Leistung: Messungen, Engpässe, Plan (27.11.2026)

## Was die Flugabwehr kostet (2.1.2027, nur gemessen)
Zwei Partien auf der Erde (Startwert 7 und 5), ms pro Tick, mit Messuhr (die selbst etwas kostet), Minute 30: `tickSam` 6.3 bis 7.2, Bordabwehr der Schiffe 3.7 bis 4.1, Ortung `eyes` 2.0, Patrouillen 1.5 bis 2.0, bei einem Tick von 49 bis 52. Dabei fliegen 240 bis 270 Dinge, 780 Stellungen passen auf.
- **Raster lohnt sich nicht:** Das Durchschauen der Liste (200 000 Paare) kostet nur 0.8 bis 0.9 ms. Mehr kann ein Raster nicht sparen. Erst das Rechnen an den rund 1000 bis 1400 Paaren, die übrig bleiben, und die Arbeit pro Stellung kosten den Rest.
- **Grösser sind** (Profil Minute 28): Kriegsschiffe 3.0, Seerouten 2.3 + 0.9.

## Hänger, Kriegsschiffe, Schienen (2.1.2027, nur «Rework»)
`test/land.js 30 7` (Erde, 600 Bots) im Cloud-Container, alt (a34c047) und neu gleichzeitig. Zeit pro Tick, Mittel / längster:

| Minute | alt | neu |
| --- | --- | --- |
| 16 | 31.1 / 250 ms | 22.7 / 75 ms |
| 20 | 41.5 / 192 ms | 29.5 / 83 ms |
| 24 | 55.8 / 194 ms | 36.8 / 85 ms |
| 26 | 53.6 / 211 ms | 40.7 / 110 ms |
| 30 | 62.5 / 269 ms (früherer Lauf) | 49.0 / 158 ms |

- **Echt:** Der Gewinn kommt aus der Wegsuche der Keile (Minute 24: 2822 auf 265 ms pro Minute), der Bordabwehr der Schiffe, `lineLv` und den Schienen. Schiffe, Forschung und Schienen ändern das Ergebnis nicht (gleiche Prüfsumme bis Minute 19 bzw. 22, Startwert 5 und 7).
- **Die Partien sind nicht gleich**, weil Keile etwas anders verlaufen. Darum im selben Spielstand verglichen, 692 Wegsuchen: Nie fehlte ein Weg, den die alte Suche fand, die geschätzte Zeit ist etwa 5 % kürzer. Die Zahl der Angriffe der Nationen schwankt zwischen den Partien (Minute 18 bis 22: +11 % und −28 %).
- **Offen:** Flugabwehr, Seerouten, Front. Ein Tick dauert bei 4× Tempo höchstens 25 ms, ab etwa Minute 18 reicht es dafür in diesem Container nicht.

## Der Lag spät im Spiel, nachgestellt (25.12.2026)
`test/partie.mjs` auf Lennos PC (RTX 3070 Ti, i9-10900F, 2560 × 1440, 180 Hz), 4× Tempo, bis Minute 36 vorgespult, dann laufend gezeichnet mit Zoomen, Ziehen, Bauen, Angreifen. Werte pro Runde von etwa 20 s.

| | alt (791f993), Minute 37 bis 50 | neu (9777de3), Minute 37 bis 59 |
| --- | --- | --- |
| Hänger über 50 ms | 33 bis 42 | 1 bis 2 |
| längster Hänger | 322 bis 450 ms | 56 bis 150 ms |
| Bilder/s | 99 bis 109 | 158 bis 165 |
| Hauptfaden (ein Kern) | 93 bis 95 % | 78 bis 84 % |
| Grafikkarte | 1 bis 65 % | 32 bis 41 % |

- **Echt:** Es bremst der Hauptfaden, nicht die Grafikkarte und nicht der Speicher (Heap und Texturen bleiben gleich).
- **Einschränkung:** Die Partien sind nicht gleich: alt hatte das eigene Reich rund 175 000 Felder, neu 72 000 (neue Regeln). Ein Teil des Gewinns kann daher kommen.
- **Von Anfang an, neu, 4×:** Hauptfaden 45 % bei Minute 3, 92 % bei Minute 34. Grösster Rest: Hineinzoomen und nah (Zoomen 8 bis 12 Bilder über 20 ms pro Mal).
- **Wahrscheinlich:** Auf einem Gerät mit langsamerem Kern ist der Hauptfaden viel früher voll. Nicht gemessen.

## Minute 40 auf der Erde, 24.12.2026
Lennos PC (RTX 3070 Ti, Vollbild), eine ganze Partie auf der Erde bis Minute 40 vorgespult, dann je etwa 5 s pro Zoomstufe. Die Wirtschaft ist in beiden Ständen verschieden, die Zahl der Einheiten aber ähnlich (rund 2500 und 2170).

| | vorher (791f993) | nachher |
| --- | --- | --- |
| Tick, Median / 95 % | 31 / 45 ms | 20 / 39 ms |
| Bilder pro Sekunde | 144 bis 166 | 132 bis 150 (Median pro Bild 6.5 ms, vermutlich am Takt des Bildschirms) |
| 99 % der Bilder unter | 27 bis 39 ms | 13 bis 26 ms |
| Bilder über 20 ms, pro Stufe | 11 bis 14 | 1 bis 5 |
| längstes Bild | 67 bis 122 ms | 39 bis 117 ms, meist beim Sprung der Kamera |

In Node, Welt-Erde bei Minute 20 (`PROF=1 node test/spaet.js 20 7`), ein ganzer Schritt mit Packen: 43.6 auf 28.1 ms, davon der Abgleich 22.5 auf 11.3 ms, Nachricht 106 auf 64 kB.
- **Offen:** einzelne lange Bilder bleiben. Handy und Mac sind mit diesem Stand nicht gemessen.
- **Tests:** `test/spaet.js` (Simulation spät im Spiel), `test/haenger.js` (welche Funktion die Seite aufhält).

Die Richtlinien des Projekts zu Leistung und Aufbau (Kurzfassung in `CLAUDE.md`) und was sie für das heutige Spiel heissen. Alle Zahlen sind gemessen, nicht geschätzt. Node 22 auf einem Server, Browser = Chrome ohne Grafikkarte (headless). Auf einem Handy ist alles etwa 3- bis 5-mal langsamer. Die Zahlen sind darum zum Vergleichen da, nicht als Versprechen.

## Budget-Test für Plan 5, 17.12.2026

Neu: `test/budget.js` (Plan 5, Schritt 0.2) misst das **Lange Spiel** auf der Erde so, wie es im Browser läuft (im Worker, Nachrichten geklont und auf einen Spiegel angewendet), und schlägt fehl, wenn eine Grenze aus `test/budget-grenzen.json` überschritten wird. Die kurze Form läuft in `test/schnell.js` mit, also auch auf GitHub. Grenzen: voll höchster von 3 Läufen + 15 %, kurz Zeiten doppelt (die Uhr streut auf geteilten Rechnern), Nachricht und Speicher + 15 % (die streuen nicht).

«Vorher»-Zahlen, Cloud-Container mit 2 Kernen, `main` aec84f1, je 3 Läufe:

| | voll (Minute 2 bis 5) | kurz (Sekunde 30 bis 60) |
| --- | --- | --- |
| Tick Mittel | 8.6 / 9.0 / 8.8 ms | 14.2 / 13.9 / 13.0 ms |
| Tick 99 % | 18.0 / 20.2 / 20.2 ms | 23.4 / 22.9 / 20.9 ms |
| längster Tick | 38 / 31 / 48 ms (streut stark, keine Grenze) | 29 / 39 / 25 ms |
| Anteile (Mittel) | Eroberung 2.7, Dichte 2.8, Bots 1.8, Einheiten 0.3, Rest 1.0 ms | Eroberung 10.2, Dichte 1.6, Bots 1.5, Rest 0.9 ms |
| Nachricht Worker → Seite | 52.2 kB, grösste 335.4 kB | 63.0 kB, grösste 379.6 kB |
| Heap nach GC / Arrays | 44 MB / 345 MB | 32 MB / 328 MB |
| Spielstand am Ende | 231 Reiche, 510 Einheiten | 310 Reiche, 14 Einheiten |

Streuung zwischen den Läufen: Tick Mittel 5 bis 9 %, 99 % 12 %, längster Tick über 50 %; Nachrichtengrösse 0 %.

Was das für Plan 5 heisst (gemessen, nicht geschätzt): **Am Anfang einer Runde ist die Eroberung der Engpass** (10 von 14 ms, alle breiten sich aus). **Ab Minute 2 ist sie nur noch ein Drittel** (2.7 von 8.6 ms); dann kosten Dichte und Bots gleich viel. Die Zellen (Schritt 1.3) helfen also vor allem am Anfang und bei grossen Kriegen. Für die 3 bis 5 ms aus dem Plan muss Schritt 1.4 (Dichte und Bots auf Zellen) mitziehen. Die Nachricht zur Seite (52 bis 63 kB im Mittel) ist das Ziel von Schritt 1.6.

## Pixel-Version bei Minute 30, 17.12.2026 (Plan 5, Teil A)

Frage: Auf Lennos PC (180 Hz) fiel die Pixel-Version bei Minute 30 auf 81 Bilder/s, auf jeder Zoomstufe gleich. Vermutet war das Fenster «Niederlage» mit `backdrop-filter: blur(8px)` (`.panel`) über der Karte.

**Ergebnis: Das Fenster ist es nicht.**
- In der Pixel-Version hat kein Fenster eine Unschärfe: `body.pix .panel` setzt seit dem 14.12.2026 (`5d4b6c3`) `backdrop-filter: none`, auch auf `main` 76de60b, mit dem Lenno gemessen hat. Der Browser meldet für `#modalCard` und `#modal` `backdropFilter = none`.
- Gemessen mit `node test/minute30.js` (neu): Pixel-Version, Erde, 600 Bots, Tempo 4×, bis Minute 30, Zoom 6. Container mit 4 Kernen, Chrome ohne Grafikkarte (SwiftShader), 1600 × 900. Je 6 bis 10 s. Skript- und Taskzeit pro Bild aus den Zählern von Chrome:

| Fall (Minute 30 bis 33) | Bilder/s | Abstand 50 / 95 / 99 % | Skript pro Bild | ganze Arbeit pro Bild |
| --- | ---: | --- | ---: | ---: |
| lebend, «Unendlich Truppen», 740 000 Felder, ohne Fenster | 17.6 | 50 / 150 / 183 ms | 21.2 ms | 57 ms |
| dito, mit Fenster «Niederlage» | 20.5 | 50 / 117 / 167 ms | 18.4 ms | 49 ms |
| besiegt (bei Minute 9), mit Fenster, 3 Läufe im Wechsel | 21.7 bis 25.5 | 33–50 / 50–83 / 67–117 ms | 8.6 bis 9.8 ms | 37 bis 47 ms |
| besiegt, ohne Fenster, 3 Läufe im Wechsel | 19.8 bis 23.8 | 50 / 67 / 67–83 ms | 8.2 bis 10.5 ms | 43 bis 51 ms |

  Mit und ohne Fenster gleich (Streuung zwischen zwei Messungen grösser als der Unterschied). In einem früheren Lauf stand «besiegt ohne Fenster» einmal auf 60 Bilder/s; im Wechsel gemessen verschwand das. Die Bildrate im Container schwankt von Minute 5 an zwischen 20 und 35 Bildern/s, ohne Sprung bei Minute 30 (`?mess=1` jede Minute).
- **Profil 10 s, Minute 33, besiegt, ohne Fenster** (Hauptfaden der Seite, 1014 ms/s): 801 ms/s zeichnet der Browser selbst (im Container in Software, sagt nichts über eine echte Grafikkarte). Unser Skript zusammen etwa 140 ms/s, die drei grössten Posten:
  1. `View.draw` 118 ms/s, davon Einheiten (`drawUnits`, `drawUnitList`, `drawWakes`) 44, Landschaft auf der Grafikkarte (`PW.glEnd`, `glQuad`, `bindTex`, `texImage2D`) 23, Schienen 10, Gebäude 7, Namen 7;
  2. Spiegel anwenden (`WorkerHost.onmessage`, `In.apply`, `In.patch`, `markDirty`) 37 ms/s;
  3. Kachel-Worker der Landschaft auf der Seite (`w.onmessage`, `pump`, `done`, `admit`, `overlay`) 22 ms/s.
  Bei 2350 Einheiten und 112 Reichen sind das rund 6 ms Skript pro Bild im Container, auf Lennos PC geschätzt 2 bis 3 ms. Nichts davon ist allein gross, keine kleine sichere Behebung; darum nichts geändert.
- **Was bleibt offen:** Was bei Lenno die Bilder knapp über 5.6 ms (ein Takt bei 180 Hz) schiebt, zeigt nur seine Grafikkarte. Vorschlag: auf seinem PC `CHROME=1 PROF=1 node test/minute30.js build/pixel.html 0` (besiegt) und `... 1` (lebend). Ist dort die Skriptzeit pro Bild klein und der Abstand trotzdem 11 bis 21 ms, hängt es an der Grafikkarte oder am Zusammensetzen im Browser. Dann ist Phase 2 von Plan 5 dran (`doku/plan-5-leistung.md`).

## Zoomen ohne einzelne Felder, 15.12.2026
`node test/zoomladen.js` (Erde, Mausrad neben der Bildmitte, 1280 × 760, 2 Kerne, Grafikkarte in Software), je mehrere Läufe. «Fleckig»: Zeit, in der scharfe und unscharfe Kacheln nebeneinander standen oder einzeln einblendeten. «Scharf»: ab dem letzten Klick, mit Überblendung.

| Mittel zu nah | fleckig vorher | fleckig jetzt | scharf vorher | scharf jetzt |
| --- | ---: | ---: | ---: | ---: |
| PC, daheim (gleich nach dem Start) | 2,8–3,3 s | 0–0,2 s | 5,5–5,7 s | 3,2–4,9 s |
| PC, anderer Ort | 1,7–1,8 s | 0 s | 3,4–4,6 s | 1,2–2,0 s |
| Handy-Einstellung, daheim | 3,0–6,6 s | 0 s | 4,2–8,2 s | 1,5–3,2 s |
| Handy-Einstellung, anderer Ort | 0,9–1,6 s | 0 s | 1,5–2,6 s | 0,8–1,2 s |

Nah verschieben, 900 Pixel pro Sekunde, 3 s: Fläche mit der einfachen Karte in Klötzen vorher 86 %, jetzt 1,4 %. `speicher.js`: Heap 332 MB (vorher 333), Kacheln 28 MB (29), Bilder über 33 ms 1 bis 10 von 360 (8 und 9). Ein echtes Handy ist nicht gemessen.

Zusammen mit «Ausbreitung gleitet» (Szene 198, Plan 1 Schritt 1): `speicher.js` gleich (Heap 332 MB, Kacheln 28 MB, über 33 ms 16 von 360). Speicher der Grafikkarte in `test/ausbreitung.js` (Karte «welt», je zwei Läufe): `zoom-vorladen` allein 24,0 und 24,6 MB, `ausbreitung-weich` allein 23,1 und 24,0 MB, beide zusammen 26,6 und 26,6 MB. Die 2,5 MB mehr sind die alten Überlagerungen, die beim Gleiten stehen bleiben (`t.ovOld`), dazu die vorgeladenen Kacheln; unter der Grenze von 32 MB.

## Speicher genau, 14.12.2026
Nachgestelltes iPhone (`iphone.js`, WebKit, 430 × 739, 6 Kerne vorgetäuscht), Pixel-Version, Erde. Die Nachbildung erkennt sich nicht als Handy (Linux meldet keinen groben Zeiger), darum der Sparmodus von Hand (`?spar=kgw`); ein echtes iPhone nimmt ihn von selbst. Je drei Läufe, PSS aller Prozesse:

| | Startbildschirm | platziert | Spitze |
| --- | ---: | ---: | ---: |
| leerer Tab (about:blank) | 349 | | |
| ohne Sparmodus | 850–980 | 1450–1500 | 1780–1900 |
| Sparmodus `kgw` | 705–718 | 1020–1083 | 1202–1250 |
| Sparmodus, Ringe und Inseln (heute) | 703–712 | 1038–1076 | 1193–1247 |
| Sparmodus, ohne jeden Worker | 706–713 | 1003–1019 | 1162–1168 |
| Sparmodus, ohne WebGL der Landschaft (`pixgl=0`) | 678–688 | 1009–1035 | 1174–1225 |
| Sparmodus, Karte «Erde (leicht)» | 650–724 | 911–912 | 1013–1076 |
| Sparmodus mit «Erde (leicht)» von selbst (`kgwl`, 14.12.2026 Nachmittag Standard auf dem Handy) | 570–658 | 830–855 | 966–1015 |

**14.12.2026, Abend: Spiel auf dem Handy wieder im Worker** (`kgl` statt `kgwl`). Gemessen mit `test/prozesse.js` (Chrome, alle Prozesse, 40 s gespielt und gezoomt, nicht das nachgestellte iPhone oben): Erde (leicht) mit Spiel auf der Seite 590 MB, mit Spiel im Worker 648 MB; Welt 480 gegen 516 MB. Zum Vergleich grosse Erde ohne Sparen 1031 MB, klassisch 946 MB. Die zweite Kopie der Karte kostet mit der leichten Erde nur noch etwa 60 MB; auf der Seite hielt dafür jeder Tick das Bild an. Darum läuft das Spiel auf dem Handy wieder im Worker.

JS der Seite (Chrome, `Runtime.getHeapUsage` mit Puffern, Sparmodus): Startbildschirm 180 MB, platziert 298 MB, gezoomt 310 MB. Davon Karte (6 Schichten zu 15.5 MB, `wcomp` 31 MB, `hgt` 4 MB), Spiel (`owner`, `stamp`, `taken` je 31 MB, `dirtyFlag`, `fallout` je 15.5 MB), Seewege 10 MB, Bild 8 MB.

**Was das heisst:** Die Spieldaten sind etwa 310 MB auf der Seite und etwa 50 MB in den Workern. Der grösste Rest (500 MB und mehr in der Nachbildung) ist die Browser-Engine selbst: Code, Seite, Verwaltung des Speichers. Wie viel davon auf einem echten iPhone anfällt, zeigt nur das Gerät (Safari meldet keinen Speicher). Gewinne, die ohne Spieländerung noch gehen: Kartenschichten packen wie OpenFront (`cover`, `feat`, `snow` in ein Byte: −31 MB; `land`, `shore`, `mag` in ein Byte: −31 MB), `stamp` als Uint8 mit Rückstellen alle 255 Durchläufe (−15.5 MB), `dirtyFlag` in 2 Bit (−11.6 MB, **gebaut am 14.12.2026, Abend**, `G.Flags2`): zusammen etwa 90 MB. Mit Spieländerung: «Erde (leicht)» auf dem Handy, etwa −180 MB an der Spitze.

## Fehlersuche und Ideen (13.12.2026, Abend)
**Gesucht und nichts gefunden:** `fuzz.js` in allen vier Modi mit 12 Startwerten und 6000 Ticks (48 Spiele): alles robust. `ui.js` und `pinsel.js`: keine Fehler. Lange Spiele mit zufälligem Zoomen, Ziehen, Tippen, Tasten und Bauen (`/home/claude/scripts/soak.js`, nicht im Repo): Pixel-Version Erde in WebKit als iPhone (5 min), klassisch Welt in WebKit, Pixel-Version Erde in Chrome, Rohstoffe Erde in Chrome: keine Fehler und keine Abstürze. Die Warnung «GPU stall due to ReadPixels» kommt von Chrome ohne Grafikkarte (SwiftShader), nicht vom Spiel.

**Geändert:**
- `taken` (Langes Spiel, nur im Spiel-Worker) als Uint16 statt Int32: −31 MB auf der Erde. Der Zeitstempel wird auf 16 Bit gefaltet (`occStamp` in `src/04c_lang.js`), `occQ` behält den ganzen Tick. Prüfsumme (Welt, 120 Bots, Nationen, 6000 Ticks, `p.tiles`, `p.occ`, Truppen, Besitzer) vorher und nachher gleich, auch über den Überlauf (Tick 62 000 bis 68 000).
- Landschaft (`freeImg`, `dropPart` in `src/06j_pixworld.js`): Weggeworfene Teile, Kacheln und Überlagerungen geben ihren Speicher sofort ab (Textur löschen, `ImageBitmap.close`, Canvas auf 0 × 0). Grund: WebKit-Fehler 195325, Safari hält den Speicher einer Canvas sonst bis zur nächsten Müllabfuhr und rechnet ihn dem Tab an. Im nachgestellten iPhone nicht messbar (im Rauschen), es schadet aber nicht.

**Was Safari auf dem iPhone erlaubt** (WebKit-Bugzilla und Apple-Forum): Der Prozess einer Seite darf etwa 1,5 GB (weiche Grenze, ab da kann iOS ihn beenden) und höchstens 2 GB (harte Grenze, auch auf Geräten mit 12 GB) brauchen. Unsere Spitze im nachgestellten iPhone lag bei 1,9 bis 2,0 GB. Ziel also: deutlich unter 1,5 GB.

**Wie OpenFront die Karte hält** (Quellcode `GameMapImpl.ts`): 1 Byte Gelände pro Feld (Land-, Ufer- und Meer-Bit, 5 Bit Höhe) und 1 Uint16 Zustand (12 Bit Besitzer, Bit für Verstrahlung, Bit für Verteidigung): 3 Bytes pro Feld. Bei uns im Spiel-Worker etwa 19, auf der Seite etwa 13 Bytes pro Feld. Unsere Werte (gemessen auf der Erde): `land` 0/1, `shore` 0 bis 2, `mag` 0 bis 30, `cover` 0 bis 7, `feat` 0 bis 12, `snow` 0/1, `isle` 0/1, `wcomp` bis 1113.

**Ideen, nach Nutzen** (nicht gebaut, wartet auf Entscheid):
1. **Gebaut am 14.12.2026:** A + B + C auf Handys von selbst (Touch, grober Zeiger, `navigator.deviceMemory` fehlt oder höchstens 4), `G.spar` in `src/06b_gl.js`, `?spar=0` schaltet aus. Noch offen: auf dem echten iPhone nachmessen (`docs/handy.html`, `?mess=1`).
2. Karte gepackt wie bei OpenFront: `land`, `shore`, `mag` in ein Byte, `cover`, `feat`, `snow` in ein zweites, `isle` als Liste. 7 Bytes → 2 pro Feld, auf der Erde −77 MB je Kopie (Seite und Spiel-Worker: −155 MB). Rund 100 Lesestellen, viele in heissen Schleifen; Prüfsumme vorher und nachher.
3. Besitzer und Verstrahlung in einem Uint16 (wie OpenFront): −15.5 MB je Kopie.
4. Die Karte nur einmal im Speicher: `SharedArrayBuffer` für Seite, Spiel-Worker und Kachel-Worker. GitHub Pages setzt die nötigen Kopfzeilen nicht, ein Service-Worker kann sie aber nachreichen (Projekt «coi-serviceworker»). Grösster Gewinn (−300 MB und mehr), aber neu und auf Safari zu prüfen.
5. Spielstand sichern: Das Spiel ist deterministisch, also genügen Startwert und Befehle, um nach einem Abbruch weiterzuspielen (wie die Wiederholungen bei OpenFront). Auf der Erde dauert das Nachrechnen von 10 Minuten aber etwa so lange wie das Spiel; besser alle paar Minuten ein Abbild des Spiegels.
6. Pixel-Version auf Handys mit halber Kunstpixel-Dichte: die Landschaft braucht ein Viertel des Speichers, sieht aber gröber aus.

## iPhone: Abbruch beim Platzieren und Reinzoomen (13.12.2026)
Meldung von Blackout: Auf dem iPhone 16 Pro Max bricht die Pixel-Version zweimal ab, sobald er platziert und hineinzoomt. Safari beendet einen Tab ohne Meldung, wenn er zu viel Speicher braucht.

**Nachgestellt** (`/home/claude/scripts/iphone.js`, nicht im Repo; so gebaut: Playwright WebKit, Gerät «iPhone 15 Pro Max», 430 × 739, `hardwareConcurrency` 6, Erde, Startbildschirm, platzieren in den Alpen, Zoom 2 bis 24, zweimal hin und her; gemessen wird die PSS aller Prozesse des Browsers alle 250 ms). Ein Lauf schwankt um etwa ±150 MB.

| Stand | Spitze aller Prozesse | grösster Prozess |
| --- | ---: | ---: |
| `main` vorher | 1929, 1989 MB | 1830, 1887 MB |
| Karte als Rohdaten (unten), sonst gleich | 1869 MB | 1764 MB |
| A `?spar=k` Landschaft sparsam | 1825 MB | 1719 MB |
| B `?spar=g` ohne Karte auf der Grafikkarte | 1673, 1844 MB | 1567, 1739 MB |
| A + B | 1623 MB (ein Lauf brach ab) | 1517 MB |
| C `?worker=0` Spiel auf der Seite | 1617, 1638 MB | 1512, 1533 MB |
| A + B + C | 1212, 1232 MB | 1107, 1127 MB |
| klassisch (`index.html`), zum Vergleich | 1537 MB | 1435 MB |

**Wohin der Speicher geht** (Chrome, Heap-Schnappschüsse und `/proc`):
- Spiel-Worker (Node, Erde, Langes Spiel, 1500 Ticks): 316 MB Arrays. Am grössten: `taken` 62 MB (Int32), `wcomp`, `owner`, `stamp` je 31 MB, `dirty` 16 MB, sieben Kartenschichten zu je 15.5 MB, `fallout` und `dirtyFlag` je 15.5 MB.
- Seite im Spiel: 240 MB, fast alles die zweite Kopie der Karte (`land`, `mag`, `shore`, `cover`, `feat`, `snow`, `isle`, `wcomp`) und der Spiegel (`owner`, `fallout`, `dirtyFlag`).
- **Der Nebel ist es nicht:** `fogCh`, `fogQ`, `fogDist`, `fogRound` zusammen unter 1 MB.
- Startbildschirm vorher: Die drei Bilder der Erde (5600 × 2902) gingen je durch `<img>`, Canvas und `getImageData` (RGBA, 65 MB pro Kopie). In WebKit 880 MB eine Sekunde nach dem Laden, danach 610 MB.

**Die Karte als Rohdaten** (für alle Versionen, `tools/erde_roh.py`, `raw` in `loadMap`, `src/07_ui.js`): Die drei Bilder liegen zusätzlich als Rohbytes mit zlib gepackt in `build/erde.json` (pro Bild der kleinste Filter: keiner, minus links oder minus oben). Die Seite entpackt sie mit `DecompressionStream` direkt in ein Byte pro Feld; die PNGs kommen nicht mehr in die Seite (die Seite wird 70 kB grösser). Die Karte ist Feld für Feld gleich: Prüfsummen aller Schichten wie aus den PNGs in Node, in Chrome und in WebKit, auch mit Inseln (Langes Spiel). In WebKit eine Sekunde nach dem Laden 606 statt 879 MB.

**Varianten zum Ausprobieren** (`docs/handy.html`, alle mit `?mess=1`; die Spielregeln sind in allen gleich, nur Anzeige und wo das Spiel läuft):
- A `?spar=k` (`SPARK` in `src/06j_pixworld.js`): ein Kachel-Worker und ein Überlagerungs-Worker, kein Vorwärmen der Heimat, kein Vorladen der nächsten Stufe, `SCRF` bleibt 1.
- B `?spar=g` (`MapGL.wanted` in `src/06b_gl.js`): die Pixel-Seite ohne die flache Karte auf der Grafikkarte, weit weg die kleine 2D-Karte wie in Runde 12. Seit 17.12.2026 ist diese Karte so gross, wie die Einstellung «Kartenschärfe» erlaubt (`G.lowF`): auf «Erde (leicht)» jedes Feld, etwa 46 statt 12 MB (`doku/aenderungen.md`).
- C `?worker=0` (gab es schon): Die Karte liegt nur einmal im Speicher. Die Simulation läuft im Hauptfaden, das Bild kann darum mehr ruckeln.
- **Echt:** A + B + C senken die Spitze im nachgestellten iPhone um etwa 700 MB. **Nicht bekannt:** Ab wie viel Speicher Safari auf dem iPhone 16 Pro Max abbricht, und ob WebGL dort im Prozess der Seite zählt. Das zeigt der Test auf dem Gerät.

## 13.12.2026: Messanzeige und Fehler aus PR #45
- Auf einem echten Gerät messen: Seite mit `?mess=1` öffnen (z. B. `pixel.html?mess=1`). Die Werte oben links: Bilder/s, Abstand Median und 95 %, Bilder über 33 ms von den letzten 300, Skriptzeit pro Bild, Ticks/s, Heap, Kacheln.
- `node test/speicher.js 4` (CPU 4×), vorher (`main` 6c346e3) und nachher, je ein Lauf: Heap 408 und 408 MB, Kacheln 28 MB, `View.draw` Median 1.8 und 1.2 ms (95 % 11.4 und 9.7, längstes 102 und 56 ms), Abstand Median 16.7 ms, 95 % 50 ms, über 33 ms 49 und 50 von 360, längstes Bild 867 und 117 ms. Die Speicherlecks in `MapGL` misst dieser Test nicht (ohne Grafikkarte); laut PR #45 31 MB und bis 64 MB auf der Erde. Das längste Bild nur aus einem Lauf, darum **wahrscheinlich**, nicht sicher.

## Runde 14: Option «Blaue Spur» (10.12.2026)
Nur Anzeige (`src/06k_spur.js`). Kosten pro Bild: für jedes Fahrzeug im Bild höchstens 13 Punkte auf dem Gleis und 20 Striche (Rand und Kern in je 5 Stufen); höchstens 40 Spuren und 12 Pulse; alles in festen Puffern, keine neuen Objekte pro Bild. Einmal pro Bild ein Blick auf jede Einheit (`scan`), nur wenn eine Variante gewählt ist.
- `node test/spurlast.js 4 60` (Szene 173 mit 60 zusätzlichen eigenen Zügen, Handy 390 × 844, Schärfe 2, CPU 4× langsamer, mittlere Stufe; Zeit von `View.draw`): aus 2.42 ms (95 %: 3.5), A 3.22 ms (6.0) bei 36 Spuren, B 3.16 ms (5.5), D 3.54 ms (6.4) bei 12 Pulsen. Also rund 1 ms mehr pro Bild an der Grenze, gut unter 16 ms.
- `FABRIKEN=1 node test/pixleistung.js 4 300` ohne und mit `Q=&spur=a`: kein messbarer Unterschied (Bild Mittel 8.9 bis 12.2 ms ohne, 9.7 bis 11.8 ms mit; die Streuung ist grösser). Auf der Erde fuhren dort fast keine eigenen Züge, darum zeigt `spurlast.js` den schlimmsten Fall.

## Was «viele Objekte» in diesem Spiel heisst
Grenzland zählt Truppen als Zahl pro Land, nicht als einzelne Soldaten (siehe `vision.md`: «keine einzelnen Einheiten, die man von Hand schiebt»). Was mit dem Spiel wächst, sind darum:
- **Felder der Karte:** Weltkarte 0.9 Mio., Erde 16.3 Mio. (5600 x 2902). Das ist die grösste Zahl im Spiel.
- **Spieler:** auf der Erde bis 569 (Bots und Nationen).
- **Einheiten:** Gebäude, Schiffe, Züge, Bomben. In echten Runden heute 100 bis 300, im Stresstest bis 10 000.

Kommen einmal einzelne Soldaten, Panzer oder Flugzeuge als eigene Objekte dazu, braucht es ein anderes Datenmodell (Felder statt Objekte, siehe Plan Punkt 6). Das ist eine Entscheidung zum Spiel, nicht zur Technik.

## Aufbau seit dem 24.11.2026: drei Teile, jeder für sich
```
Worker (eigener Thread)                Seite (Haupt-Thread)                 Grafikkarte
  G.Game: die Simulation   --- Änderungen pro Tick --->  Spiegel (G.SyncIn)  --- Zahlen der Felder --->  Farben der Felder
  (src/00 bis 05b)         <--- Befehle -------------  Bedienung, Zeichnen            (src/06b_gl.js)
```
- **Simulation im Worker** (`src/05b_sync.js`, `src/08b_host.js`): Ein Tick blockiert kein Bild mehr. Der Worker schickt nach jedem Schritt nur, was sich geändert hat: Besitzer und Verstrahlung der geänderten Felder, die geänderten Werte von Spiel, Spielern, Einheiten, Schienen und den eigenen Angriffen, neue Meldungen und Effekte. Ein einfacher Wert wird direkt verglichen, eine Liste, Map oder ein Objekt über eine Prüfsumme des Inhalts.
- **Der Spiegel** ist ein Spielobjekt mit demselben Prototyp wie `G.Game`, aber ohne Simulation. Zeichnen und Bedienung lesen ihn wie vorher das Spiel, und Fragen wie `buildCheck`, `cost` oder `structNear` beantwortet er aus dem Stand des letzten Ticks. Befehle gehen als Nachrichten an den Worker und werden dort mit `game.exec` zwischen den Ticks ausgeführt, in der Reihenfolge, in der sie kommen. Mehrspieler schickt die Züge des Raums genauso.
- **Was nicht hinüber geht:** die Arbeitsspeicher der Simulation (Wegsuche, Heaps, KI, Raster) und die Angriffe anderer Reiche. Die Grenze anderer Reiche rechnet der Spiegel bei Bedarf aus den Feldern aus. Von der Aufstellung anderer Reiche kommt nur, was die Schattierung braucht (Zelle, Felder, Truppen), alle 10 Ticks.
- **Karte auf der Grafikkarte** (`src/06b_gl.js`): Die Farbe jedes Felds rechnet ein Shader, aus denselben Zahlen und nach denselben Regeln wie `View.color`. Pro Tick gehen nur die Zahlen der geänderten Felder hin, und nur diese Felder werden neu gefärbt (als Punkte). Karten, die grösser sind als die grösste Textur des Geräts, werden in Stücke mit einem Rand von einem Feld geschnitten.
- **Rückfälle:** `?worker=0` oder ein Browser ohne Worker: das Spiel läuft auf der Seite. Ohne Grafikkarte (WebGL nur in Software) oder nach Verlust der Grafikkarte: das 2D-Bild wie bisher. `?gl=1` erzwingt WebGL auch in Software (für die Tests auf einem Server ohne Grafikkarte).

## Was gut ist (bleibt so)
- **Simulation getrennt vom Zeichnen:** fester Takt von 10 Ticks pro Sekunde, das Bild zeichnet dazwischen weich (`alpha`, ab der Ankunft des letzten Ticks). Die Simulation läuft ohne Browser in Node (alle Tests tun das) und im Browser in einem Worker.
- **Gleichlauf:** gleiche Zahlen auf jedem Gerät (`G.M`, RNG mit Startwert). Damit ist Mehrspieler mit Befehlen allein möglich, und die Simulation könnte später auf einen Server oder in einen Worker umziehen.
- **Felder in typisierten Arrays** (`Uint16Array` für Besitzer usw.), nur geänderte Felder werden neu gemalt (`markDirty`, `flush`).
- **Arbeit verteilt:** Seerouten Stück für Stück (`pathStep`), Inseln und Kessel nur alle 20 Ticks und nur bei Änderung, Hafen alle 10 Ticks.
- **Schiffsbilder** einmal je Besitzer und Art gezeichnet und dann nur kopiert.

## Messungen
`node test/stress.js` (Simulation) und `node test/stress_view.js` (Bild, nach `python3 tools/build.py`). Beide spielen zuerst 1500 Ticks auf der Weltkarte mit 150 Bots und setzen dann N Schiffe dazu.

### Simulation, Zeit pro Tick (Budget: 100 ms, besser unter 20 ms)
| Schiffe dazu | vorher | nachher |
| --- | --- | --- |
| 0 | 1.7 ms | 1.6 ms |
| 1 000 | 9.4 ms | 6.6 ms |
| 5 000 | 106 ms (schlimmster Tick 569 ms) | 15.5 ms (55 ms) |
| 10 000 | 421 ms (1 793 ms) | 48 ms (404 ms) |

Ursache vorher: Jedes Kriegsschiff ging für die Zielsuche durch alle Einheiten (Kriegsschiffe mal Einheiten).

### Erde (Standardkarte), pro Tick im Browser
| | vorher | nachher |
| --- | --- | --- |
| Simulation | 14 bis 19 ms | gleich |
| Karte nachmalen (`flush`) | 16 ms | 2.7 bis 5.5 ms |

Ursache vorher: Kopiert wurde ein Rechteck um alle geänderten Felder. Bei Fronten auf der ganzen Welt war das 95 % der Karte, also 16 Mio. Pixel pro Tick für etwa 10 000 geänderte Felder.

### Bild mit vielen Schiffen (ein Bild, Chrome ohne Grafikkarte)
| Schiffe | ganze Karte | nah (Zoom 12) |
| --- | --- | --- |
| 1 000 | 13 bis 19 ms | vorher 3 bis 5 ms, nachher 0.6 ms |
| 5 000 | 54 bis 66 ms | vorher 10 bis 12 ms, nachher 4 bis 5 ms |

Nah gezoomt hilft das Weglassen unsichtbarer Schiffe viel. Auf der ganzen Karte sind alle Schiffe sichtbar. Dort kostet jedes gedrehte Bild in Canvas 2D etwa 10 µs, ohne Grafikkarte (Messung: 5000 gedrehte Bilder 42 bis 52 ms, ungedreht 21 ms, einfache Rechtecke 3 ms).

### Erde: Speicher und Kosten der Simulation
- 410 MB in Arrays (`node --max-old-space-size=4096 test/erde.js`), das Kartenbild dazu etwa 65 MB.
- Die Zeit der Simulation verteilt sich auf den Kern des Spiels, ohne einzelne heisse Stelle: Angriffe (`tickAttack`) 15 %, Kessel (`removeClusters`) 13 %, Fronten (`addFront`) 12 %, Grenzen (`fixBorder`) 11 %, Aufstellung (`postDijkstra`, `postPockets`, `postFlow`) 15 %.

## Geändert am 24.11.2026, Mittag: Kriegsschiffe, Nachmalen
1. **Zielsuche der Kriegsschiffe über ein Raster** (`seaGrid`, `seaNear` in `src/04_units.js`). Die Schiffe werden einmal pro Tick in Zellen von 32 Feldern sortiert. Ein Kriegsschiff schaut nur die Zellen in seiner Reichweite an, in derselben Reihenfolge wie vorher. Ergebnis geprüft: Prüfsumme über alle Spieler und Einheiten (Ort, Leben, Besitzer, Ziel) vorher und nachher gleich, `det.js` (alle Varianten) und `posture.js` gleich.
2. **Karte blockweise nachmalen** (`flush` in `src/06_view.js`): nur Blöcke von 32 x 32 Feldern mit einer Änderung, nebeneinanderliegende in einem Zug. Geprüft: nach 800 Ticks stimmt jedes Pixel des Kartenbilds mit den Daten.
3. **Schiffe ausserhalb des Bildschirms** bekommen keine weiche Lage mehr berechnet und keine Spur gemalt. Ausnahme: eigene Transportboote und solche, die zu dir fahren, weil ihre ganze Linie gezeigt wird. Die Spur eines Boots ist ein Pfad mit einer Füllung statt vieler Rechtecke. Schiffe werden mit `setTransform` statt `save`/`restore` gesetzt. Im Bild sieht man keinen Unterschied (Bildschirmfoto geprüft).
4. **Zwei neue Messbänke:** `test/stress.js` und `test/stress_view.js`.

## Geändert am 24.11.2026, Nachmittag: Spitzen, Worker, Grafikkarte
Gemessen auf der Erde (Standardkarte, 770 Reiche), 40 Sekunden in Echtzeit, Chrome ohne Grafikkarte auf einem Server. Ein Bild braucht höchstens 16.7 ms, damit es 60 Bilder pro Sekunde werden.

| | vorher | 1. Spitzen verteilt | 2. mit Worker |
| --- | --- | --- | --- |
| Abstand zwischen zwei Bildern, Mittel | 19.6 ms | 17.6 ms | 16.7 ms |
| Abstand, 95 % darunter | 33.4 ms | 33.3 ms | 16.7 ms |
| längster Abstand | 117 ms | 67 ms | 50 ms |
| Simulation im Haupt-Thread pro Tick | 19 ms (bis 59) | 18 ms (bis 45) | 0 (im Worker) |
| Karte nachmalen, längster Fall | 88 ms | 11 ms | 12 ms |
| längstes Bild (`draw`) | 109 ms | 6 ms | 8 ms |
| Tick übernehmen (Spiegel) | | | 0.5 ms auspacken, Rest wie vorher Anzeige |

1. **Dichte-Schattierung verteilt** (`shadeScan`): Sie rechnete einmal pro Sekunde alle Reiche auf einmal und malte sofort, im Bild selbst. Jetzt höchstens 1.5 ms pro Bild, gemalt wird mit dem nächsten `flush`. **Kartenmalen mit Budget** (`flush(4)`): höchstens 4 ms pro Bild, der Rest folgt im nächsten.
2. **Simulation im Worker**, siehe Aufbau oben. Die Simulation hält das Tempo: 403 Ticks in 40 Sekunden.
3. **WebGL:** Hier ohne Grafikkarte nur in Software messbar, darum keine Bildzahlen in der Tabelle. Gemessen im Haupt-Thread: Nachmalen 1.1 statt 3.0 ms im Mittel, Bild 0.5 statt 1.7 ms. Die Arbeit der Grafikkarte, selbst in Software und auf das Ende gewartet: 2.4 ms pro Tick für rund 21 000 geänderte Felder, 0.1 ms pro Bild. Mit einer echten Grafikkarte ist das ein Bruchteil davon. In Software ist das Zusammensetzen der Bilder durch den Browser aber teurer als das 2D-Bild (Bildabstand im Mittel 24 statt 17 ms). Darum nimmt das Spiel dort das 2D-Bild.

**Speicher** (Erde, alle Chrome-Prozesse nach 30 s): vorher 1.6 GB, jetzt 1.9 GB. Der Haupt-Thread braucht weniger (JS-Speicher 386 statt 588 MB), aber Karte und Felder liegen nun zweimal vor, im Worker und im Spiegel. Das ist der Preis der Trennung. Auf dem Handy bleibt die Erde darum knapp (siehe Plan Punkt 1).

**Geprüft:**
- `test/worker.js`: Der Spiegel stimmt nach dem Spielen Feld für Feld und Wert für Wert mit dem Worker überein. Geprüft auf Welt, Erde und in der Version «Rohstoffe», mit Gebäuden, Schienen und Schiffen.
- `test/gl.js`: Die Grafikkarte färbt jedes der 16.25 Millionen Felder der Erde gleich wie `View.color`, auch in Stücke geschnitten.
- `test/net.js`: Ein Gerät mit Worker und eines ohne rechnen im Mehrspieler dasselbe Spiel (Prüfsummen über 400 Ticks gleich).
- `det.js` und `posture.js` sind unverändert.

**Gefunden:** Die Schattierung rief `postDens` auf, das ein Reich ohne Einheiten nebenbei ausgleicht. Das geschah nach der Uhr, auf jedem Gerät zu einer anderen Zeit, und konnte zwei Geräte im Mehrspieler auseinanderbringen. Gemerkt hat das erst der Mehrspieler-Test mit einem Gerät mit und einem ohne Worker. Die Anzeige nutzt jetzt `postDensSeen`, das nur liest. Im Worker kann die Anzeige das Spiel ohnehin nicht mehr verändern.

## Geändert am 24.11.2026, Abend: Wohin ein Tick geht, Dichte, Bots, Speicher
Abgleich mit dem Auftrag «Leistung» (Prüfung des ganzen Spiels, Dichte als wichtigster Punkt). Neue Messbank `test/phasen.js`: Zeit pro Tick je Teil der Simulation, dazu wie viele Ticks schneller sind als ... (95 %, 99 %), damit Spitzen sichtbar werden und nicht nur der Mittelwert.

**Wohin ein Tick geht** (`node --max-old-space-size=4096 test/phasen.js erde 1500 400`, Node, Server):
| | Erde, 400 Bots | Welt, 150 Bots |
| --- | --- | --- |
| Tick im Mittel | 16.8 ms | 1.7 ms |
| 95 % / 99 % der Ticks unter | 24 / 33 ms | 3.2 / 6.6 ms |
| längster Tick | 54 ms | 11 ms |
| Eroberung (`tickAttack`, `removeClusters`, `shrinkBox`) | 77 % | 70 % |
| Dichte (`postTick`: Marsch, Taschen) | 14 % | 13 % |
| Bots und Nationen (`AI.tick`) | 7 % | 10 % |
| Einheiten, Seerouten, Bahn | 2 % | 6 % |

Ein CPU-Profil (`node --cpu-prof test/erde.js 1500`) zeigt dasselbe ohne Messaufschlag: in der Eroberung `tickAttack`, `fixBorder`, `addFront`, `removeClusters` je 11 bis 16 %, in der Dichte `postDijkstra` 5 %, `postPockets` 4 %, `postFlow` 3 %. Müllabfuhr 1.4 %.

**Truppendichte, Urteil: bleibt, ist kein Engpass.**
- Gerechnet wird nicht pro Feld, sondern pro Zelle von 16 x 16 Feldern (auf der Erde etwa 63 000 Zellen statt 16 Mio. Felder). Jedes Reich kommt nur alle `FLOW` Ticks dran, versetzt (`(T + id) % FLOW`); Feldwechsel ändern nur einen Zähler der Zelle (`postGain`, `postLose`).
- Die Anzeige rechnet einmal pro Sekunde, höchstens 1.5 ms pro Bild (`shadeScan`), und ändert nur Felder, deren Stufe wechselt. Seit dem ruhigeren Schatten (drei Stufen, geglättet) wechseln kaum noch Stufen, also wird auch kaum nachgemalt.
- Mit 14 % kostet die Dichte gut ein Sechstel dessen, was die Eroberung kostet. Sie zu entfernen brächte auf der Erde rund 2 ms pro Tick, im Worker, ohne sichtbaren Gewinn beim Bild. Darum kein Grund, sie zu vereinfachen.
- Verbessert: Die Suche nach abgeschnittenen Taschen (`postPockets`) lief bei jedem Marschschritt über alle Zellen. Die Gruppen ändern sich aber nur, wenn eine Zelle dazukommt oder wegfällt (Zähler `post.cv`). Jetzt werden sie bis dahin behalten: 0.40 statt 0.77 ms pro Tick auf der Erde, gleiches Ergebnis (Prüfsumme über Besitzer, Truppen, Gold und jede Zelle mit Truppen, Tasche und Gruppe auf Welt und Erde gleich, `det.js` in allen Varianten, `posture.js`, `SUM=1 stress.js` gleich).
- Noch möglich, falls nötig: `postDijkstra` (5 %) nur neu rechnen, wenn sich Zellen, Schienen oder Mangel geändert haben. Lohnt sich heute nicht.

**Bots, Urteil: billig.** 7 bis 10 % eines Ticks. Jeder Bot entscheidet nur alle 28 bis 52 Ticks, versetzt (`AI.rate`, `AI.off`). Einzelne Ticks mit 22 ms auf der Erde, wenn ein Bot einen Angriff startet oder ein Boot plant. Im Worker stört das kein Bild. Nichts geändert.

**Speicher:** Die Liste der geänderten Felder (`game.dirty`) hatte einen Platz für jedes Feld, auf der Erde 65 MB, gebraucht werden pro Tick etwa 10 000. Sie wächst jetzt bei Bedarf wie die des Spiegels: Arrays der Simulation auf der Erde 346 statt 410 MB, also 64 MB weniger im Worker (und ohne Worker auf der Seite). Grössere Brocken bleiben: `stamp` und `q` (je 65 MB, Arbeitsspeicher der Suchen über die Karte) und die Karte selbst.

**Was der Auftrag sonst verlangt und wie es steht:**
| Punkt | Stand |
| --- | --- |
| Prüfung des ganzen Spiels, Engpässe nach Wirkung | gemacht: diese Datei, oben die Tabellen |
| Dichte | geprüft, bleibt, Taschen-Suche schneller (oben) |
| Zeichnen: WebGL 2, wenig Zeichenaufrufe, nur Sichtbares | Karte auf der Grafikkarte, unsichtbare Schiffe weggelassen, Schiffsbilder vorgezeichnet. Einheiten bleiben Canvas 2D, bis es über 1000 gleichzeitig sichtbare werden (Plan Punkt 4) |
| Animationen | Schiffe gleiten mit dem Tempo der Simulation, Effekte nur im Bild. Nicht gemessen als eigener Posten; bei unter 300 Einheiten klein |
| Simulation: Raster statt jeder gegen jeden, Arbeit verteilt | Kriegsschiffe über Raster, Seerouten Stück für Stück, Kessel und Grenzen nur bei Änderung |
| Bots | geprüft, billig (oben) |
| Getrennte Takte | Simulation 10 Ticks/s im Worker, Bild mit der Bildrate, Dichte-Anzeige 1/s, Bots alle 3 bis 5 s, Hafen alle 10 Ticks, Kessel alle 20 |
| Speicher, Müllabfuhr | Müllabfuhr 1.4 %, `dirty` 64 MB kleiner (oben); Doppelung Worker/Spiegel bleibt der Preis der Trennung |
| Lasttests 100 bis 10 000 | `stress.js` (Schiffe), `stress_view.js` (Bild), neu `phasen.js` (Teile und Spitzen) |
| Einzelne Soldaten, Flugzeuge als eigene Objekte | gibt es im Spiel nicht (Truppen sind eine Zahl pro Zelle). Plan Punkt 6, eine Entscheidung zum Spiel |

## Messbank Wachstum (27.11.2026): womit wächst was?
Neue Messbank `test/skala.js`. Sie spielt dieselbe Runde (Startwert 7, eine Person ohne Befehle, Bots, Nationen, wo die Karte welche hat) und misst ab Tick 300 bis Tick 1200 jeden Teil des Ticks. Das Spiel läuft dabei wie im Browser in `G.simWorker`. Was der Worker schickt, wird wie von `postMessage` kopiert (`v8.serialize`) und in einen Spiegel (`G.SyncIn`) geschrieben. So sieht man auch, was der Gleichlauf zwischen Worker und Seite kostet. Jeder Lauf ist ein eigener Prozess. Node 22, Server mit 2 Kernen. Ein Handy ist 3- bis 5-mal langsamer.

Vier Reihen, jede ändert nur eine Grösse:
- **Felder:** eine Zufallskarte gleicher Form in 0.5, 2, 8 und 16 Mio. Feldern, immer 150 Bots, keine Nationen.
- **Spieler:** Zufallskarte mit 2 Mio. Feldern, 50, 150, 400 und 1000 Bots.
- **Einheiten:** Weltkarte, 150 Bots, dazu 0, 2000 und 8000 Schiffe (wie `stress.js`; viele gehen im Kampf unter, gezählt sind die, die schwimmen).
- **Erde:** die echte Karte mit 400 und 100 Bots und allen Nationen.

### Ergebnis kurz
- **Die Grösse der Karte kostet fast keine Rechenzeit, nur Speicher.** Von 0.5 auf 16 Mio. Felder wird der Tick 2-mal langsamer (1.2 auf 2.4 ms), bei 32-mal mehr Feldern. Kein Teil des Ticks geht jeden Tick über die ganze Karte. Die Rechenzeit folgt der Länge der Grenzen und Fronten und dem, was erobert wird.
- **Die Erde ist teuer wegen ihrer Fronten, nicht wegen ihrer Fläche.** Eine Zufallskarte mit 16 Mio. Feldern und 150 Bots braucht 2.4 ms pro Tick. Die Erde mit 517 Reichen braucht 15.4 ms. Sie hat 4-mal so viel Grenze (184 000 Felder), 2.5-mal so viel Front und 3-mal so viel Eroberung pro Tick (3144 Felder).
- **Mit den Spielern wächst nichts quadratisch.** Von 62 auf 1000 Reiche wächst jeder Teil höchstens linear (Exponent 0.1 bis 0.8).
- **Mit den Einheiten wächst die Simulation fast quadratisch, aber nur dort, wo viele Schiffe dicht beieinander sind.** Kriegsschiffe auf der Weltkarte: 283 auf 788 Schiffe, `tickUnit` von 1.2 auf 12.9 ms (Exponent 1.9).
- **Neu gefunden: Der Gleichlauf Worker → Seite kostet auf der Erde 25 % zusätzlich zum Tick** (3.8 ms im Worker, 1.4 ms auf der Seite, 138 kB pro Tick). Mit vielen Schiffen wird er teurer als die Schiffe selbst: Erde mit 2065 Einheiten 12.5 ms packen, `tickUnit` nur 7 ms.

### Wohin ein Tick der Erde geht und womit es wächst
Erde, 400 Bots, 517 Reiche am Leben, Mittel über 800 Ticks. «Wächst mit» ist der Exponent aus den Reihen. 1 heisst im gleichen Schritt, 2 heisst mit dem Quadrat, 0 heisst gar nicht.

| Teil | ms pro Tick | Anteil | wächst mit | Einordnung |
| --- | ---: | ---: | --- | --- |
| **Tick, Mittel** (99 % unter, längster) | **15.4** (31.8, 50.7) | 100 % | Felder hoch 0.2, Grenze hoch 0.6 bis 1.2 | echt |
| Eroberung `tickAttack` (mit `addFront`, `conquer`, `fixBorder`) | 8.9 | 58 % | eroberte Felder und Front; Felder hoch 0.4, Spieler hoch 0.1 | echt: etwa 2.8 µs pro erobertem Feld |
| darin `refreshFront` | 0.5 | 3 % | Grenze des Angreifers (liest 2242 Grenzfelder pro Tick) | echt |
| Inseln und Kessel `removeClusters` | 2.3 | 15 % | Grenze hoch 0.8 bis 0.9 | echt: liest 6900 Grenzfelder pro Tick, **98.7 % der Aufrufe finden nichts** |
| Dichte `postTick` (`postFlow`) | 2.1 | 14 % | Zahl der Reiche mit Aufstellung (165 Nationen), nicht mit Bots oder Feldern | echt; 0.4 ms bei Feldern 0.5 → 16 Mio. gleich |
| darin `postDijkstra` | 1.1 | 7 % | gleich | echt |
| darin `postPockets` | 0.4 | 3 % | gleich | echt |
| Bots und Nationen `AI.tick` | 1.2 | 8 % | Spieler hoch 0.6 (`neighbors` liest die Grenze) | echt |
| Rest (Truppen und Gold aller Reiche) | 0.5 | 3 % | Spieler hoch 0.8 | echt |
| Einheiten, Seerouten, Bahn | 0.2 | 1 % | Einheiten (siehe unten) | heute klein |
| **Worker: Änderungen packen** (`Out.step`) | **3.8** | +25 % | Spieler hoch 0.7, Einheiten hoch 0.4 | **echt, bisher nicht gemessen** |
| Kopieren (wie `postMessage`) | 0.6 | | Grösse der Nachricht | echt |
| **Seite: Spiegel nachführen** (`In.apply`) | **1.4** | Haupt-Thread | Grenze hoch 0.7 | echt |

CPU-Profil der Erde (`node --cpu-prof test/erde.js 1200`), Anteil an der ganzen Laufzeit ohne Kartenbau: `tickAttack` selbst 17 %, `addFront` 14 %, `fixBorder` 13 %, `removeClusters` 11 %, `postDijkstra` 4 %, `postFlow` 3 %, Müllabfuhr 1.6 %. In `fixBorder` sind die Kosten fast nur `Set.add` und `Set.delete` auf der Grenze. 37 % dieser Aufrufe ändern nichts (Feld war schon drin oder schon draussen).

### Die vier Reihen
| Reihe | Tick | Eroberung | Kessel | Dichte | Bots | Worker packen | Seite | Nachricht |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Felder 0.5 Mio. | 1.16 ms | 0.40 | 0.27 | 0.15 | 0.15 | 0.88 | 0.12 | 15 kB |
| Felder 2 Mio. | 2.06 | 1.03 | 0.42 | 0.22 | 0.24 | 0.82 | 0.22 | 28 kB |
| Felder 8 Mio. | 2.61 | 1.55 | 0.45 | 0.20 | 0.25 | 0.72 | 0.30 | 39 kB |
| Felder 16 Mio. | 2.38 | 1.37 | 0.45 | 0.20 | 0.22 | 0.72 | 0.29 | 39 kB |
| Spieler 62 | 1.67 | 0.98 | 0.26 | 0.22 | 0.13 | 0.47 | 0.18 | 22 kB |
| Spieler 159 | 2.37 | 1.22 | 0.46 | 0.23 | 0.27 | 0.83 | 0.25 | 28 kB |
| Spieler 403 | 2.97 | 1.29 | 0.67 | 0.24 | 0.39 | 1.70 | 0.26 | 36 kB |
| Spieler 1000 | 3.78 | 1.31 | 0.86 | 0.22 | 0.70 | 3.18 | 0.35 | 52 kB |
| Welt, 40 Einheiten | 2.14 | 0.85 | 0.47 | 0.26 | 0.23 | 1.36 | 0.20 | 22 kB |
| Welt, 283 Einheiten | 4.75 | 0.85 | 0.35 | 0.21 | 0.21 | 2.11 | 0.36 | 38 kB |
| Welt, 788 Einheiten | 15.07 (99 %: 255) | 0.85 | 0.39 | 0.21 | 0.21 | 4.02 | 0.60 | 57 kB |
| Erde 252 Reiche | 12.00 | 6.90 | 1.66 | 2.06 | 0.86 | 2.40 | 1.09 | 110 kB |
| Erde 517 Reiche | 15.39 | 8.93 | 2.33 | 2.10 | 1.24 | 3.81 | 1.41 | 138 kB |
| Erde 517 Reiche, 854 Einheiten | 21.15 | | | | | 7.69 | | 204 kB |
| Erde 517 Reiche, 2065 Einheiten | 27.15 (99 %: 93) | | | | | 12.52 | | 255 kB |

Bei den Feldern ab 8 Mio. bleibt alles gleich, weil 150 Bots in 1200 Ticks nur einen Teil des Landes einnehmen (gleiches Tempo der Eroberung ab 2 Mio. Feldern, `map.S` höchstens 1).

**Schiffe im Einzelnen** (`stress.js welt 2000,8000 200` mit Zählern): Ein Kriegsschiff sucht alle 5 Ticks ein Ziel. `seaNear` gibt im Mittel 212 Schiffe aus den Zellen um es zurück, nur 22 % davon sind in Reichweite. Die Liste wird jedes Mal sortiert. `seaNear` allein ist 35 % der Zeit der Kriegsschiffe. Quadratisch wird es mit der **Dichte**: Doppelt so viele Schiffe im selben Meer heisst doppelt so viele Kandidaten pro Schiff. Auf der Erde (grösseres Meer) sind 2065 Einheiten 7 ms, auf der Welt 788 schon 13 ms.

**Was die Nachricht ausmacht** (Erde, 400 Bots, 152 kB pro Tick im Mittel): Felder 97 kB (64 %), Spieler 52 kB (davon Aufstellung der anderen 20 kB, Truppen 6 kB, Gold 3 kB, Rest kleine Werte), Spiel 2 kB, Einheiten 1 kB. Pro Tick gehen etwa 13 900 Felder hinüber, erobert werden aber nur 3144. Der Rest sind Nachbarn, die `fixBorder` zum Nachmalen markiert, weil sich ihre Grenzfarbe ändern kann. Ihr Besitzer ist unverändert. 10 Ticks pro Sekunde machen 1.4 MB/s. Im Browser ist das nur Kopieren im Speicher, über ein Netz wäre es zu viel.

### Speicher pro Feld (Erde, 16.25 Mio. Felder)
Gezählt mit `skala.js erde`: jedes typisierte Array ab 64 kB, das an Karte, Spiel und Spiegel hängt. Dazu die Arrays des Bilds und der Grafikkarte aus dem Code (`src/06_view.js`, `src/06b_gl.js`). Im Browser liegt die Karte zweimal vor, im Worker und auf der Seite.

| Wo | Array | Byte pro Feld | MB | Braucht es jedes Feld? |
| --- | --- | ---: | ---: | --- |
| Karte (×2) | `land`, `mag`, `shore`, `cover`, `feat`, `snow` | 6 × 1 | 6 × 16 | Nur Landfelder haben Gelände. `snow` liest nur das Bild, die Simulation nie. `land`, `shore` und `mag` zusammen brauchen 7 Bit |
| Karte (×2) | `wcomp` (Gewässer) | 2 | 33 | nur Wasserfelder; die Seite liest es über `buildCheck` und Co. |
| Karte (×2) | `hgt` (Höhe, ein Viertel der Auflösung) | 0.25 | 4 | |
| Simulation | `owner` | 2 | 33 | ja (Wasser bleibt 0) |
| Simulation | `stamp` (Marke der Suchen) | 4 | 65 | Arbeitsspeicher. Eine Marke mit 16 Bit und Neubeginn beim Überlauf ergibt dasselbe |
| Simulation | `q` (Warteschlange der Suchen) | 4 | 65 | Arbeitsspeicher. Gebraucht wird höchstens so viel, wie das grösste Reich Felder hat. Auf der Erde sind das wenige 100 000 |
| Simulation | `fallout`, `dirtyFlag` | 2 × 1 | 2 × 16 | `dirtyFlag` ist ein Bit |
| Simulation | Grenzen als `Set` (222 000 Einträge, etwa 26 Byte) | 0.4 | 6 | nur Grenzfelder |
| Spiegel | `owner`, `fallout`, `dirtyFlag` | 4 | 65 | ja |
| Spiegel | `dirty` | klein | | In `skala.js` wuchs es auf 4 Mio., weil dort niemand malt und die Liste nie geleert wird. Im Browser leert das Bild sie jedes Mal (Korrektur vom 27.11., Abend) |
| Bild | `View.base` (Grundfarbe) | 4 | 65 | mit WebGL nur beim Hochladen nötig |
| Bild | `MapGL.word` | 2 | 33 | ja (vergleicht, was neu gefärbt werden muss) |
| Bild | beim Start von WebGL: `rgba` der ganzen Karte | 4 | 65 | nur kurz, aber eine Spitze. Ein Stück nach dem anderen reicht |
| Bild ohne WebGL | Bilddaten und Canvas | 8 | 130 | nur im Rückfall |
| Grafikkarte | Besitzer R16UI, Grund RGBA, Farbe RGBA | 10 | 162 | |
| **Zusammen** | Worker 329 MB, Seite 313 MB (ohne Rückfall), Grafikkarte 162 MB | | | dazu JS-Speicher (Worker in Node 164 MB) |

Das passt zur Messung im Browser vom 24.11. (alle Chrome-Prozesse 1.9 GB).

### Bild mit vielen Schiffen
`node test/stress_view.js 0,1000,5000,10000` (Weltkarte, Chrome ohne Grafikkarte, 2D-Bild, ein Bild):

| Schiffe | ganze Karte | mittel (Zoom 3) | nah (Zoom 12) |
| --- | ---: | ---: | ---: |
| 0 | 0.7 ms | 0.4 ms | 0.1 ms |
| 1 000 | 13.4 ms | 9.2 ms | 0.4 ms |
| 5 000 | 41.6 ms | 23.7 ms | 7.8 ms |
| 10 000 | 90.2 ms | 51.8 ms | 18.4 ms |

Etwa 9 µs pro sichtbares Schiff. Ab rund 1000 sichtbaren Schiffen reicht ein Bild nicht mehr für 60 Bilder pro Sekunde, auf dem Handy schon früher.

### Echt, wahrscheinlich, theoretisch
| | Befund | Einordnung |
| --- | --- | --- |
| Erde: 15.4 ms Simulation + 3.8 ms packen = 19 ms im Worker pro Tick | auf dem Handy 60 bis 95 ms von 100 ms. Im Mehrspieler bremst das langsamste Gerät alle | **echt** |
| Erde: rund 640 MB Arrays (Worker und Seite) + 160 MB Grafikkarte, 1.9 GB im Browser | ein Handy-Tab kann daran sterben | **echt** (auf einem echten Handy noch nicht gemessen) |
| Gleichlauf: 138 kB pro Tick, 1.4 ms Haupt-Thread | wächst mit Einheiten schneller als die Simulation | **echt** |
| Kessel-Prüfung liest jede 20 Ticks die ganze Grenze, fast immer ohne Ergebnis | 15 % des Ticks | **echt** |
| Kriegsschiffe bei Dichte fast quadratisch | heute unter 300 Schiffe in echten Runden; mit langsameren Schiffen und mehr Einheiten | **wahrscheinlich** |
| Bild: 9 µs pro sichtbares Schiff in Canvas 2D | ab 1000 sichtbaren Schiffen | **wahrscheinlich** |
| quadratisch mit Spielern | nicht gefunden (Exponenten bis 0.8). Schleifen über alle Spieler gibt es nur im Zug einer Nation (alle 28 bis 52 Ticks) und alle 10 Ticks in `tickDiplomacy` | **theoretisch** |
| Karte grösser als die Erde | nur Speicher (rund 40 Byte pro Feld im Arbeitsspeicher, 10 auf der Grafikkarte), kaum Rechenzeit | **theoretisch** |

## Geändert am 27.11.2026: Punkt 1, Gleichlauf Worker → Seite schlanker
1. **Nur Felder, die sich ändern:** Die Simulation merkt sich in `dirtyFlag`, warum ein Feld neu gemalt wird: 1 = Nachbar eines geänderten Felds (`fixAround`), 2 = Besitzer oder Verstrahlung gewechselt (`conquer`, `relinquish`, Bombe), 3 = nur malen (`dirtyDisc`). Die Simulation liest diese Marke nie. Hinüber gehen nur Felder mit 2 (mit Besitzer, die Verstrahlung nur, wenn eines der Felder welche hat) und mit 3 (nur als Liste). Die Seite malt die Nachbarn der geänderten Felder selbst nach, wie `fixAround` sie im Worker markiert.
2. **Vergleich nach Platz statt nach Namen** (`Out.diff`): Was zuletzt geschickt wurde, steht pro Objekt in zwei Listen in der Reihenfolge der Felder. Bisher war es eine Map mit Nachschlagen pro Feld. Felder, die nie hinüber gehen, werden an ihrem Platz übersprungen. Kommt ein Feld dazu oder fällt eines weg, wird ab dort nach Namen verglichen. Die Nachricht ist dieselbe.

Gemessen mit `skala.js` (Erde, 400 Bots, Ticks 400 bis 1200; vorher und nachher nacheinander auf derselben Maschine):

| | vorher | nachher |
| --- | ---: | ---: |
| Nachricht pro Tick | 133 kB | **74 kB** (−45 %) |
| grösste Nachricht | 480 kB | 394 kB |
| Worker: Änderungen packen | 4.9 ms | **3.6 ms** (−27 %) |
| Kopieren (wie `postMessage`) | 0.66 ms | 0.60 ms |
| Seite: Spiegel nachführen | 1.41 ms | 1.25 ms (−11 %) |
| mit 2000 Schiffen dazu (854 schwimmen): Nachricht / packen | 205 kB / 8.4 ms | 131 kB / 7.1 bis 7.6 ms |

Weniger als im Plan geschätzt (packen etwa 1.5 ms). Was bleibt: Jeder Spieler kostet beim Vergleich etwa 5 µs, jede Einheit etwa 3 µs (Erde: 570 Spieler, 889 Einheiten). Das sind die Prüfsummen der Listen und Maps eines Objekts (`units`, `cnt`, `allies`, `path`, Verweise) und das Durchgehen der Felder. Schneller ginge das nur, wenn die Simulation selbst sagt, was sich geändert hat (eine Nummer pro Änderung). Das wäre ein Eingriff an vielen Stellen, darum nicht jetzt. Bei vielen Einheiten bleibt der Gleichlauf ein Posten (Punkt 5 und der Server, unten).

Geprüft: Prüfsumme `SUM=1 stress.js welt 0,2000,8000` gleich, `det.js` (alle fünf Varianten) und `posture.js` Zeichen für Zeichen gleich. `worker.js` auf Welt, Erde und «Rohstoffe»: Spiegel = Worker in jedem Feld und Wert, Kartenbild Feld für Feld richtig. `gl.js` grün. In beiden Tests schlägt hier nur «keine Fehler auf der Seite» fehl, weil der Server ohne Internet eine Quelle nicht laden kann (`ERR_TUNNEL_CONNECTION_FAILED`). Das tut auch der Stand vor der Änderung.

## Geändert am 27.11.2026: Punkt 2, Grenze auch als Bit pro Feld
`game.edge` hat ein Bit pro Feld: Das Feld steht in der Grenze seines Besitzers. Es ist immer gleich wie `players[owner[t]].border.has(t)`. Nachgeführt wird es überall, wo eine Grenze sich ändert (`fixBorder`, `conquer`, `relinquish`, `kill`). Die Sets behalten Inhalt und Reihenfolge. `fixBorder` ruft `Set.add`/`delete` nur noch, wenn sich etwas ändert. `removeClusters` fragt das Bit statt `border.has`. Speicher: 2 MB auf der Erde. Arbeitsspeicher des Workers, geht nicht hinüber (`SKIP_GAME`).

Gemessen mit `skala.js` (Erde, 400 Bots), fünfmal abwechselnd vorher und nachher, weil der Server stark schwankt:

| | vorher (5 Läufe) | nachher (5 Läufe) |
| --- | --- | --- |
| `removeClusters` | 2.44 bis 2.75 ms | **1.45 bis 1.57 ms** (−41 %, in jedem Paar etwa −1 ms) |
| `tickAttack` | 8.44 bis 9.73 ms | 8.20 bis 9.05 ms (im Rauschen) |
| Tick, Mittel | 15.1 bis 17.2 ms | 13.9 bis 15.1 ms (Median der Paare −1.3 ms, −8 %) |

Weniger als geschätzt (2 bis 3 ms). Das Überspringen der leeren Set-Operationen in `fixBorder` bringt kaum etwas, der Gewinn kommt aus `removeClusters`.

Geprüft: Prüfsumme `SUM=1 stress.js` gleich, `det.js` (alle fünf Varianten) und `posture.js` Zeichen für Zeichen gleich, `sim.js`, `all.js`, `level.js`, `neu.js` grün, `worker.js` (Welt, Erde) und `gl.js` grün bis auf die fehlende Internetquelle.

## Geändert am 27.11.2026: Punkt 3, weniger Speicher pro Feld
1. **Marken der Suchen mit 16 Bit** (`stamp`): `nextSid` beginnt nach 65 000 Suchen neu und löscht dabei alle Marken. Keine Suche läuft in einer anderen, darum ergibt das dieselben Antworten. Geprüft mit Neubeginn schon nach 300 Suchen: Prüfsummen über 8000 Ticks Welt und 3000 Ticks Erde gleich.
2. **Warteschlange der Suchen wächst bei Bedarf** (`qFor`). Jede Suche sagt, wie viel sie höchstens braucht: `capturePocket` die Felder des Reichs, `tnTouches` und `portSite` die Raute ihres Radius, `boatPlan` 4 × 6000 + 1.
3. **Karte im Worker ohne `snow`** (`G.mapPack(map, true)`): nur das Bild liest es.
4. **Grundfarben mit WebGL nur auf der Grafikkarte** (`View.ground`): Die Kopie auf der Seite wird nach dem Hochladen freigegeben. Das 2D-Bild (auch nach Verlust der Grafikkarte) und `View.color` machen sie bei Bedarf neu.
5. **WebGL-Start in Streifen von 256 Zeilen** statt mit einer Kopie der ganzen Karte.

Nicht gemacht: `dirtyFlag` als Bits. Es trägt seit Punkt 1 den Grund (0 bis 3). Die 4 Mio. von `dirty` im Spiegel waren ein Fehler der Messbank (siehe Tabelle oben).

Gemessen im Browser (Chrome ohne Grafikkarte, Erde, 25 Sekunden gespielt, Summe des Speichers aller Chrome-Prozesse, je zwei Läufe):

| | vorher | nachher |
| --- | ---: | ---: |
| mit WebGL (`?gl=1`, wie auf dem Handy mit Grafikkarte) | 2264 bis 2274 MB | **2045 bis 2077 MB** (−190 bis −230 MB) |
| mit WebGL, Spitze | 2403 bis 2417 MB | **2055 bis 2181 MB** (−240 bis −350 MB) |
| mit WebGL, JS-Speicher der Seite | 372 MB | 285 bis 303 MB |
| 2D-Bild | 1911 bis 1913 MB | 1873 bis 1902 MB (−10 bis −40 MB) |
| 2D-Bild, Spitze | 2155 MB | 2059 bis 2101 MB |

Weniger als die 220 MB aus der Liste der Arrays, und mit 2D-Bild fast nichts. Der Grund: Ein Array, in das nie geschrieben wird, belegt beim Betriebssystem keinen Speicher. Die alte Warteschlange `q` mit 65 MB war fast leer und kostete darum kaum echten Speicher. Echt gespart haben die Grundfarben auf der Seite und die Kopie beim WebGL-Start. In Software rechnet hier auch die Grafikkarte im Arbeitsspeicher; die Zahlen enthalten sie.

Geprüft: Prüfsumme `SUM=1 stress.js`, `det.js` (alle Varianten), `posture.js` gleich; lange Runden (oben) gleich; `gl.js` (WebGL wie `View.color`, in Stücke geschnitten, Verlust der Grafikkarte) und `worker.js` (Welt, Erde) grün bis auf die fehlende Internetquelle.

## Geändert am 27.11.2026: Punkt 4, Zielsuche der Kriegsschiffe genauer
`seaNear` gibt nur noch die Schiffe zurück, die an ihrer jetzigen Lage in Reichweite sind. Die Zellen um das Schiff (mit einer Zelle Rand für die Bewegung im Tick) bleiben dieselben, die Reihenfolge auch (nach Platz in `units`). Jeder Aufrufer (`tickWarship`, die Seeminen im «Langen Spiel») überspringt ein Schiff ausserhalb dieser Reichweite ohnehin. Die Prüfungen davor lesen nur. Es wird also nur weniger sortiert und weniger durchgegangen.

`node test/stress.js welt N 200`, vorher und nachher abwechselnd:

| Schiffe dazu (schwimmen danach) | `tickWarship` vorher | nachher | Tick vorher | nachher | längster Tick vorher | nachher |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 000 (490) | 1.22 ms | 0.90 ms | 5.8 ms | 6.4 ms | 19 ms | 23 ms |
| 5 000 (1704) | 12.9 ms | **5.8 ms** | 19.7 ms | **11.6 ms** | 88 ms | **45 ms** |
| 10 000 (2856) | 37.5 bis 40.2 ms | **19.4 bis 20.5 ms** | 44.7 bis 47.8 ms | **26.7 bis 28.8 ms** | 214 bis 236 ms | **123 bis 125 ms** |

Bei wenigen Schiffen im Rauschen. Bei vielen Schiffen dicht beieinander halb so teuer. Quadratisch mit der Dichte bleibt es: mehr Schiffe im selben Meer heisst mehr Schiffe in Reichweite.

Geprüft: Prüfsumme `SUM=1 stress.js` (Welt mit 0, 2000, 8000 Schiffen; Erde mit 3000) gleich, `det.js` (alle Varianten, `lang` mit Seeminen) und `posture.js` gleich, `lang.js`, `sea.js`, `worker.js` grün.

### Nachtrag (27.11.2026, Abend): Langes Spiel und was das fürs Handy heisst
Gemessen auf dem Stand nach Punkt 4, nur die Simulation (ohne Packen), V8-Profil, 900 Ticks nach 300 Ticks Anlauf, wie auf dem Startbildschirm (Kampf «Grenzland», eine Person, die angreift):

| | Welt, 150 Bots | Welt, Langes Spiel | Erde (600 Bots, Nationen) | Erde, Langes Spiel |
| --- | ---: | ---: | ---: | ---: |
| Tick Mittel | 0.64 ms | 0.64 ms | 20.1 ms | 21.4 ms (+7 %) |
| 99 % der Ticks unter | 2.3 ms | 1.9 ms | 36.3 ms | 42.5 ms |
| Eroberung / Dichte / Kessel | 0.32 / 0.02 / 0.09 | 0.34 / 0.01 / 0.09 | 12.3 / 3.1 / 1.5 | 12.7 / 3.2 / 1.5 |
| eigene Teile des Modus (`langTick`, `langFront`, `langResearch`) | – | 0.00 | – | 0.56 ms |

Das Lange Spiel kostet auf der Erde gut 1 ms mehr pro Tick (`langFront` 0.33, `tickAttack` 0.39 mehr), auf der Welt nichts Messbares. Einschränkung: Die Messung deckt die ersten zwei Minuten ab, mit unter 100 Einheiten. Flugzeuge, U-Boote und Bomben kommen erst später in der Runde dazu. Das misst man mit vielen Einheiten (`stress.js`, `stress_view.js`), sobald sie im Spiel häufig werden. Für die Einheiten des Langen Spiels gilt dasselbe wie für Schiffe (Plan Punkt 5).

**Fürs Handy (Schätzung, nicht gemessen):** Der Worker braucht auf dem Server nach Punkt 4 21 bis 24 ms pro Tick, im Langen Spiel gut 1 ms mehr. Ein mittleres Handy ist 3- bis 5-mal langsamer: 65 bis 125 ms von 100 ms. Das reicht knapp oder gar nicht für 10 Ticks pro Sekunde. Die Ticks über 99 % (40 ms auf dem Server) werden auf dem Handy sicher zu lang. Im Worker bremst das kein Bild, aber das Spiel läuft dann langsamer als die Uhr. Der grösste Block bleibt die Eroberung (12 ms), die echte Arbeit pro erobertem Feld ist. Mit dem Server (Abschnitt unten) rechnet das Handy später gar nicht mehr mit. Bis dahin entscheidet die Messung auf einem echten Gerät, ob die Erde auf dem Handy etwas anderes braucht.

## Gebaut am 27.11.2026, vorerst ausgeschaltet: Punkt 5, Schiffe über die Grafikkarte
`G.ShipGL` (`src/06b_gl.js`) zeichnet die Rümpfe aller Schiffe in einem Zeichenaufruf. Die Pixelbilder (`ART` in `06_view.js`) liegen als Textur aus Rollen vor: Besitzerfarbe, ihre zwei Schattierungen, die festen Farben und die Containerfarben. Jedes Schiff ist ein Viereck, gedreht und gesetzt wie in `drawShip`, die Farben wie in `shipSprite`. Das Bild entsteht auf einer eigenen Leinwand. `View.hullsGL` kopiert es in einem Zug ins 2D-Bild, nach den Spuren und vor allem anderen, was `drawUnitList` zeichnet. Läuft nur, wenn die Karte auf der Grafikkarte ist, und **nur mit `?schiffe=gl`**.

**Aussehen** (`test/gl.js`: dasselbe Bild mit 1500 Schiffen aller Arten einmal in 2D, einmal so, über das Meer gelegt verglichen): Zoom 2 und 6 bis auf 64 beziehungsweise 1 Pixel gleich (die Ränder gedrehter Bilder werden in 2D geglättet, auf der Grafikkarte mehrfach abgetastet). Ganz weit weg (Zoom 0.6, ein Bildpixel = 1.4 Bildschirmpixel) liegen 2 % der Schiffspixel einen Pixel anders. Von Auge sieht man keinen Unterschied (Bildvergleich vergrössert angeschaut). Ein kleiner Unterschied in der Reihenfolge: Alle Rümpfe liegen jetzt unter den Balken, Ringen, Granaten und Bomben aller Einheiten, bisher nur unter denen späterer Einheiten.

**Warum ausgeschaltet:** Der Nutzen lässt sich hier nicht messen. Ohne Grafikkarte rechnet WebGL in Software, und das Kopieren der Leinwand ins 2D-Bild liest sie dabei zurück. `stress_view.js` mit `GL=1`:

| Schiffe | Karte WebGL, Schiffe 2D (`SHIPS2D=1`) | Karte und Schiffe WebGL |
| --- | ---: | ---: |
| 0 | 0.9 ms | 14.4 ms |
| 1 000 | 3.6 ms | 20.3 ms |
| 5 000 | 49.9 ms | 50.7 ms |
| 10 000 | 95.7 ms | 88.9 ms |

(ein Bild, ganze Karte, Chrome ohne Grafikkarte). Hier sind es rund 14 ms für das Zurücklesen, und erst ab etwa 5000 Schiffen holt der Weg über die Grafikkarte auf. Mit einer echten Grafikkarte ist das Kopieren eine Sache der Karte selbst und die Rümpfe ein Bruchteil einer Millisekunde. Das ist aber eine Erwartung, keine Messung. Auch die 9 µs pro Schiff in 2D sind ohne Grafikkarte gemessen; in einem Browser mit Grafikkarte ist `drawImage` billiger.

**Nächster Schritt:** auf einem Handy vergleichen, mit vielen Schiffen, `?karte=erde&schiffe=gl` gegen `?karte=erde`. Erst wenn es dort messbar hilft, wird es eingeschaltet.

## Geändert am 28.11.2026: Pixel-Stil im Langen Spiel (doku/stil.md)
Gemessen mit `node test/stress_view.js 0,100,1000` (headless Chrome ohne Grafikkarte, 1280 × 760, Erde), Zeit für ein Bild in ms, ganze Karte / mittel / nah. Mit `OWN=1` gehören die zusätzlichen Schiffe dem eigenen Spieler, so verdeckt der Nebel des Langen Spiels keines.

| Fall | vorher | nachher |
| --- | --- | --- |
| klassisch, +1000 Schiffe | 13.5 / 7.5 / 0.4 | 10.0 / 5.6 / 0.4 (gleicher Code, Streuung) |
| Langes Spiel, +1000 fremde Schiffe (meist im Nebel) | 1.3 / 1.4 / 0.3 | 1.0 / 1.3 / 0.3 |
| Langes Spiel, +100 eigene Schiffe | 5.8 / 0.7 / 0.6 | 4.8 / 0.5 / 0.3 |
| Langes Spiel, +1000 eigene Schiffe | 21.8 / 18.4 / 14.7 | 15.3 / 15.1 / 2.0 |

- **Echt:** Das Bild wird nicht langsamer, mit vielen Schiffen eher schneller: Jedes Bild ist einmal als Canvas pro Grösse und Spielerfarbe vorbereitet und wird nur noch ungedreht kopiert (vorher drehte jedes Schiff den Canvas). Die Liste der Gebäude und Schiffe auf dem Bildschirm wird pro Bild nach y sortiert (wiederverwendete Listen, kein neues Objekt pro Einheit).
- **Einmalig:** Ein Bild zu bauen kostet beim ersten Gebrauch 1 bis 13 ms (Stadt E am meisten), alle 40 Gebäudebilder zusammen 25 ms (Node, Laptop). Auf dem Handy wohl drei- bis fünfmal so viel; erscheinen viele neue Bilder im selben Moment, kann das einmal ruckeln. Falls es stört: beim Start des Langen Spiels über mehrere Bilder verteilt vorbauen.
- **Speicher:** pro Bild 3 Grössen, Canvas pro Spielerfarbe und Richtung, nur für Gesehenes. Die Seite wird 170 kB grösser (Bildercode und das Schiffs-Sheet als Data-URL).
- `G.ShipGL` (`?schiffe=gl`) ist im Langen Spiel aus; klassisch unverändert.

## Geändert am 29.11.2026: Pixel-Version mit Zoom-Stufen und Bau-Budget (doku/stil.md, «Zoom-Stufen»)
Die Pixel-Version (`build/pixel.html`) zeichnet rausgezoomt die Zeichen des normalen Spiels, nah die Pixel-Modelle (`G.PIXLOD`). Rausgezoomt läuft also derselbe Code wie im normalen Langen Spiel, und es wird kein Pixelbild gebaut.

Neu: Ein Bild das erste Mal zu bauen kostet höchstens `G.PIXLOD.buildMs` (6 ms) pro Bild der Karte; was darüber geht, kommt in den nächsten Bildern, bis dahin steht ein Punkt in Spielerfarbe. Das gilt nur für die Karte; Bauleiste, Menüs und Testseite bekommen ihr Bild immer sofort (`soon` in `PixDraw.building` und `PixDraw.ship`).

**Gemessen** (headless Chrome ohne Grafikkarte, Prozessor 4-mal langsamer, Erde, eigenes Land mit allen Gebäudearten und Schiffsklassen; erstes Reinzoomen von zz 1.2 auf zz 6, Zeit pro Bild):
| | erstes Bild mit Modellen | danach | Bilder gebaut |
| --- | --- | --- | --- |
| ohne Budget | 360 bis 470 ms (sichtbarer Hänger) | 2 bis 15 ms | alle im selben Bild |
| mit Budget 6 ms | 20 bis 55 ms pro Bild, etwa 23 Bilder lang (0.4 s, während der Überblendung) | 2 bis 15 ms | verteilt |

Einzelne grosse Bilder lassen sich nicht teilen: der Flugzeugträger kostet auf dem gedrosselten Prozessor etwa 40 ms, Stadt E etwa 24 ms. Das passiert einmal pro Bildart und Spiel.

`test/handy.js` mit Zoom-Wechsel (`ZOOM=1,3,6,2.2,9`, jede Sekunde ein anderer Zoom über dem eigenen Land, Welt, 25 s, Prozessor 4-mal langsamer, neu: `MODE=lang` für das normale Lange Spiel):
| | Bild im Mittel | 95 % unter | über 50 ms | längster |
| --- | --- | --- | --- | --- |
| Langes Spiel normal | 26.6 ms | 50 ms | 53 bis 55 | 83 bis 100 ms |
| Pixel-Version | 25.7 bis 26.5 ms | 50 ms | 37 bis 40 | 83 ms |

`test/stress_view.js` mit `OWN=1` (zusätzliche eigene Schiffe, ganze Karte / mittel / nah, ms): +1000 Schiffe Pixel 32.7 / 27.1 / 6.2, Langes Spiel normal 26.6 / 23.0 / 10.3; +5000 Schiffe Pixel 131.8 / 96.0 / 38.4, normal 112.6 / 85.9 / 50.9. Rausgezoomt gleich wie normal (gleicher Code, Streuung), nah schneller (vorbereitete Bilder statt gedrehter Zeichnungen).

- **Echt:** Die Pixel-Version ist auf dem gedrosselten Prozessor so schnell wie das normale Lange Spiel. Der Hänger beim ersten Reinzoomen ist weg.
- **Wahrscheinlich:** Auf einem echten Handy mit Grafikkarte ist die Karte schneller als hier; die Pixelbilder sind fertige Canvas und werden nur kopiert.
- **Noch offen:** Wer will, kann die Bilder der eigenen Gebäudearten in ruhigen Momenten vorbauen (`requestIdleCallback`), dann gäbe es auch die 40-ms-Bilder nicht mehr. Auf einem echten Handy messen.

## Geändert am 01.12.2026: Pixel-Landschaft in Kacheln (Auftrag «Songs of Conquest», `doku/archiv/pixel-auftrag-runde1-8.md`)
Nur `build/pixel.html`. Die Landschaft (`src/06h_pixmap.js`) wird in Kacheln von 64 × 64 Feldern in einem eigenen Worker gerechnet (`src/06j_pixworld.js`, einer bis zwei je nach Kernen), als `ImageBitmap` zurückgegeben und behalten (höchstens `G.PIX_STYLE.cacheMB` = 64 MB, die am längsten nicht gesehenen zuerst weg). Pro Bild zeichnet die Seite nur die fertigen Kacheln, die Tönung (Inland: die 64 × 64-Kachel der Besitzer vergrössert; an der Küste pro Kunstpixel, höchstens `budgetMs / 3` pro Bild) und die Grenzen als Rechtecke. Wo alles von Kacheln bedeckt ist, wird die normale Karte darunter nicht gezeichnet.
- **Eine Kachel im Worker** (Node, Erde, ohne Drosselung): weit (1.5 Kunstpixel pro Feld) 40 ms, mittel (3) 80 ms, nah (6) 210–300 ms; die erste Kachel einer Gegend dazu 150 ms für die Schichten des Blocks (Wald, Flüsse). Auf dem Handy etwa 4-mal so lange, aber im Worker: das Bild wartet nicht.
- **Handy, ganze Erde** (`HTML=build/pixel.html ZOOM=1.5,3,6 node test/handy.js erde 20 4`, Chrome ohne Grafikkarte, Seite 4-mal gedrosselt, Simulation im Worker): Bildabstand Mittel 37 ms, 95 % 67 ms; vorher (`main`, gleiche Messung) 30 ms und 67 ms. Ohne Grafikkarte malt Chrome jede Kachel in Software; das ist hier der grösste Teil (`(program)`, `drawImage`). Auf einem Gerät mit Grafikkarte ist das Kopieren fertiger Bilder billig.
- **Zeit für ein Bild der Seite** (`node test/pixleistung.js 4 300`: Erde, 300 eigene Städte A bis E, 4-mal gedrosselt, `View.draw` gemessen): weit 10.4 ms (95 %: 14.7), mittel 12.0 (19.0), nah 10.6 (15.6), Spiel-Zoom 9.6 (16.4). Davon die Landschaft mit Tönung und Grenzen 3 bis 5 ms. Bis alle Kacheln eines neuen Blicks da sind: mittel 0.3 s, weit 3.8 s, nah 11.7 s (ein Worker auf diesem Rechner; bis dahin steht die gröbere Stufe vergrössert, nie ein Loch). Kacheln im Speicher: 215 bis 224 Stück, 21 bis 58 MB. Heap der Seite 530 bis 640 MB (mit der Simulation der Erde auf der Seite, `?worker=0`).
- **Was zuerst gemessen teuer war und geändert ist:** (1) die Tönung über einen bildschirmgrossen Zwischenlayer mit Masken (drei volle Bildflächen pro Bild, über 40 ms ohne Grafikkarte) → Tönung pro Kachel, inland ohne Maske; (2) das Umwandeln jeder fertigen Kachel auf der Seite (`putImageData`) → `ImageBitmap` aus dem Worker; (3) alte Aufträge für Kacheln, die nicht mehr im Bild sind, blieben in der Warteschlange → pro Bild nur, was dieses Bild verlangt; (4) die Markierung geänderter Felder über eine Map → ein Bit-Feld pro Kachel.
- **Weggelassen, um das Ziel zu halten:** keine. Die kleinen Dinge ringsum (Felder, Zäune, Häuser, Kisten, Boote) gibt es nur in der nahen Stufe, im Worker. Offen: auf dem Handy dauert es bei der vollen Erde einige Sekunden, bis die nahe Stufe eines neuen Blicks fertig ist (Speicher der Karte im Worker: rund 80 MB für die volle Erde, 20 MB für die leichte).

## Runde 10 der Pixel-Version: Speicher und Zoomen (`node test/speicher.js [cpu] [html]`)
Erde «spät» wie `test/pixshot.js` (fester Startwert, etwa 3 Minuten nach Ticks, Städte um die Alpen),
Bildschirm 1280 × 760, Simulation auf der Seite (`?worker=0`, darum zählt das Spiel im Heap mit),
pausiert. Heap der Seite nach einer Müllabfuhr; Zoom: 60 Bilder von weit (1.5) zum Spielzoom (16) und
60 zurück, ein Schritt pro Bild.

| Stand | Heap weit / nah / nach Zoom | Kacheln | View.draw Median / 95 % | Abstand Median / 95 % / über 33 ms |
| --- | --- | --- | --- | --- |
| vorher, klassisch (`build/index.html`) | 424 / 423 / 423 MB | – | 1.6 / 2.7 ms | 16.7 / 16.7 ms / 0 |
| vorher, Pixel | 524 / 527 / 528 MB | 427 / 34 MB | 2.5 / 10.7 ms | 16.7 / 50 ms / 17 |
| vorher, Pixel, CPU 4× | – / 525 / 528 MB | 427 / 38 MB | 12.4 / 41.9 ms | 167 / 250 ms / 119 |
| vorher, Pixel, Zoom dreimal (`test/speicher.js` ab Block 1) | 522–523 / 524–526 / 528 MB | 427 / 41–44 MB | 3.1–4.0 / 13.8–19.1 ms | 16.7–33 / 50–67 ms / 44–111 von 360 |
| nach Block 1, Pixel, Zoom dreimal | 521–523 / 524–526 / 528–530 MB | 427 / 35–43 MB (Obergrenze 56 statt 64 MB) | 0.7–0.9 / 7.9–12.2 ms | 16.7 / 50 ms / 35–59 von 360 |
| nach Block 1, Pixel, CPU 4×, Zoom dreimal | – / 526 / 530 MB | 427 / 41 MB | 3.8–5.2 / 26–31 ms | 83–100 / 183 ms / 344–349 von 360 |
| Block 1, Szene ab Block 2 (Land um die Städte erobert) | 519 / 522 / 526–529 MB | 427 / 38 MB | 0.9–1.0 / 9.8–12.8 ms | 16.7 / 50–67 ms / 67–79 von 360 |
| nach Block 2, Pixel, Zoom dreimal | 519 / 522 / 526 MB | 427 / 47–54 MB | 1.1–1.2 / 8.8–12.9 ms | 16.7 / 50–67 ms / 80–90 von 360 |
| nach Block 3, Pixel, Zoom dreimal | 518 / 521 / 525 MB | 418 / 53 MB | 1.0 / 10.8 ms | 16.7 / 50 ms / 65 von 360 |
| nach Block 4, Pixel, Zoom dreimal (3 Läufe) | 518 / 521–522 / 525–526 MB | 413 / 50–54 MB | 0.7–0.9 / 7.6–9.8 ms | 16.7 / 33–50 ms / 38–56 von 360 |
| Schluss Runde 10, Pixel, Zoom dreimal | 518 / 522 / 525 MB | 413 / 53 MB | 0.7 / 7.3 ms | 16.7 / 50 ms / 30 von 360 |
| Schluss Runde 10, klassisch | 423 / 423 / 423 MB | – | 2.6 / 5.2 ms | 16.7 / 16.7 ms / 0 von 360 |
| Runde 11 vorher, Pixel, Zoom dreimal | 518 / 523 / 526 MB | 413 / 55 MB | 0.7 / 7.3 ms | 16.7 / 33 ms / 21 von 360 |
| Runde 11 vorher, Pixel, CPU 4×, Zoom dreimal | 518 / 523 / 526 MB | 413 / 54 MB | 3.8 / 17.5 ms | 83 / 133 ms / 352 von 360 |
| Runde 11 Block 1, alt auf neuer Maschine (4 Kerne), zweimal | 518–519 / 524 / 526 MB | 406–408 / 51 MB | 0.6–1.0 / 7.1–9.1 ms | 16.7 / 33–50 ms / 20, 45, 57, 78 von 360 |
| Runde 11 Block 1, Pixel mit WebGL, dreimal | 518 / 523 / 525–526 MB | 417–418 / 49–51 MB | 0.6–0.7 / 5.0–7.1 ms | 16.7 / 33 ms / 14, 14, 16 von 360 |
| Runde 11 Block 1, Pixel mit WebGL, CPU 4× | 518 / 521 / 525 MB | 409 / 48 MB | 3.7 / 25.1 ms | 50 / 117 ms / 250 von 360 |
| Runde 11 Block 2, Block 1 daneben gemessen (abwechselnd, je dreimal) | 518–519 / 523 / 525–526 MB | 406–413 / 46–50 MB | 0.6–0.8 / 5–8 ms | 16.7 / 33–50 ms / Block 2: 20, 24, 30; Block 1: 13, 23, 16 von 360 |
| Runde 11 Block 2, CPU 4× (Block 1 daneben) | 519 / 523 / 526 MB (Block 1: 526) | 406 / 46 MB (Block 1: 46) | 4.8 / 25.8 ms | 50 / 117 ms / 259 (Block 1: 300) von 360 |
| Runde 11 Block 3 (mit Nachbesserung 1/2), zweimal | 518–519 / 523 / 525–526 MB | 418 / 47–48 MB | 1.0–1.1 / 7–10 ms | 16.7 / 50–67 ms / 37, 44 von 360 |
| Runde 11 Block 3, abwechselnd: neu / alter Stadtplan / Block 1 | – | – | 0.6 / 0.8 / 0.7 ms | 21, 35 / 28, 29 / 23, 19 von 360 |
| Runde 11 Block 3, CPU 4× | 518 / 523 / 526 MB | 410 / 46 MB | 5.0 / 27.8 ms | 67 / 117 ms / 259 von 360 |
| Runde 11 neuer Block 3 (Haufen), zweimal | 519 / 523 / 525 MB | 418–419 / 50–52 MB | 0.8 / 8.7–8.9 ms | 16.7 / 50 ms / 46, 53 von 360 |
| Runde 11 neuer Block 3, CPU 4× | 518 / 522 / 525 MB | 413 / 47 MB | 5.7 / 29.6 ms | 67 / 150 ms / 266 von 360 |
| Runde 11 neuer Block 3, Nachbesserung | – / – / 525 MB | 422 / 51 MB | 0.8 / 7.9 ms | 16.7 / 50 ms / 54 von 360 |
| Runde 11 neuer Block 3, Nachbesserung, CPU 4× | – / – / 525 MB | 413 / 47 MB | 4.4 / 26.1 ms | 67 / 133 ms / 255 von 360 |
| Runde 11 Schluss | – / – / 525 MB | 418 / 50 MB | 0.6 / 5.7 ms | 16.7 / 33 ms / 16 von 360 |
| Runde 11 Schluss, CPU 4× | – / – / 525 MB | 418 / 51 MB | 3.8 / 19.5 ms | 50 / 100 ms / 214 von 360 |
| Runde 11 Block 4 | 519 / 523 / 525 MB | 413 / 46 MB | 0.8 / 6.4 ms | 16.7 / 49.9 ms / 31 von 360 |
| Runde 11 Block 4, CPU 4× | 519 / 523 / 525 MB | 412 / 48 MB | 4.1 / 19.0 ms | 50.1 / 116.6 ms / 247 von 360 |
| Runde 11 Nachbesserung Block 3 | – / – / 525 MB | 416 / 50 MB | 0.7 / 5.8 ms | 16.7 / 33.4 ms / 15 von 360 |
| Runde 11 Nachbesserung Block 3, CPU 4× | – / – / 525 MB | 412 / 51 MB | 4.5 / 24.0 ms | 50.1 / 116.7 ms / 260 von 360 |

Runde 10, vorher und nachher (Pixel, gleiche Messung mit drei Zoomläufen):
- Heap weit / nah / nach dem Zoomen: vorher 522–523 / 524–526 / 528 MB, nachher 518 / 521–522 / 525–526 MB, also 3 bis 5 MB weniger.
- `View.draw` beim Zoomen: vorher Median 3.1–4.0 ms und 95 % 13.8–19.1 ms, nachher 0.7–0.9 ms und 7.3–9.8 ms.
- Bilder über 33 ms: vorher 44 bis 111 von 360, nachher 30 bis 56 von 360. Diese Zahl schwankt von Lauf zu Lauf stark. Sie kommt fast ganz vom Zeichnen des Browsers ohne Grafikkarte («(program)» im Profil).
- Die klassische Version ist unverändert: 423 MB und kein Bild über 33 ms.

Ab Block 1 läuft der Zoom dreimal, und vor jeder Heap-Messung gibt es drei Müllabfuhren. Grund: Einzelne Läufe schwankten um 2 MB und um den Faktor 2 bei den Bildern über 33 ms.

Block 1 (Profil mit `PROF=1 node test/speicher.js 4`, Eigenzeit über die 120 Bilder):
- Vorher gingen 13 von 31 s in `PW.mark`: `View.flush` malt mit Budget (4 ms) nur einen Teil des Rückstaus, aber `PW.mark` zählte in jedem Bild den ganzen Rückstau (nach 30 Minuten Spiel über eine Million Felder) für die Versionen der Überlagerung. Jetzt zählt es nur die gemalten Felder. Das war der teuerste Teil.
- `buckets` (Gebäude pro Kachel) und die Signatur jeder Kachel als Text liefen in jedem Bild: 2 ms pro Bild und viel Müll. Jetzt nur bei neuer Kachelgrösse oder alle 15 Bilder; die Müllabfuhr fiel bei CPU 1× von 446 auf 30 ms.
- Beim Herauszoomen steht die feinere Stufe verkleinert, bis die neue fertig ist (vorher kurz die schlichte Karte).
- Die Übersicht der ganzen Karte (Stufe 6, 18 Kacheln auf der Erde, etwa 3 MB) wird gemacht, wenn die Worker nichts anderes zu tun haben, und bleibt im Speicher. Sie steht überall ein, wo noch nichts Feineres da ist, also nie mehr die schlichte Karte. Die Obergrenze der Kacheln sinkt dafür von 64 auf 56 MB. Versucht und verworfen:
  - Stufe 7: ein Kunstpixel für 8 Felder, nah nur ein Brei;
  - Stufe 5: 11 MB mehr;
  - der Ersatz geglättet gezeichnet: 84 statt 43 Bilder über 33 ms, weil der Browser ohne Grafikkarte glätten muss.
- Nach Prüfung 1: Bei mittel und weit wird nur noch die Ersatzstufe zwei Stufen höher verlangt, nicht auch die eine dazwischen. Vorher musste der Worker auf der Erde 36 Ersatzkacheln rechnen, bevor die Ansicht selbst drankam. Bei «weit» war die Ansicht nach 2.5 s darum noch nicht gefärbt.
- Die Überlagerung (Länder, Grenzen) einer Ersatzkachel kommt nur mit, wenn diese höchstens zwei Stufen gröber ist. Bei grösserem Abstand wären die Grenzen dicke Farbklötze; für diesen Moment steht nur die Landschaft da.
- Was bleibt: Der Abstand zwischen Bildern geht fast ganz in «(program)» (2.4 von 3.5 s bei CPU 1×). Das ist das Zeichnen der Kacheln durch den Browser selbst. Headless läuft das ohne Grafikkarte, und vier Kachel-Worker teilen sich mit der Seite vier Kerne. JavaScript braucht pro Bild im Median noch 0.8 ms. Der Abstand schwankt von Lauf zu Lauf stark (16 bis 30 Bilder über 33 ms), darum stehen Bereiche in der Tabelle.

Block 2 (Städte):
- Die Szene von `test/speicher.js` und `test/pixshot.js` erobert jetzt das Land im Umkreis von 10 Feldern um jede Stadt, wie im Spiel. Vorher gehörte nur das eine Feld der Stadt dem Spieler; mit der neuen Regel «nie über die Grenze» wären alle Städte auf Stufe 0 geblieben. Darum steht Block 1 mit der neuen Szene als eigene Zeile da.
- Heap gleich oder 3 MB kleiner. Bilder über 33 ms: 80–90 gegen 67–79 mit Block 1 in derselben Szene, die Bereiche liegen nahe beieinander (ein dritter Lauf mit Block 1 gab 79, mit Block 2 80). Das Profil zeigt dieselbe Verteilung; der Unterschied liegt in «(program)», dem Zeichnen des Browsers. Die Worker rechnen eine Kachel mit Stadt jetzt etwa 20 % schneller (1.1 statt 1.35 s für 8 Kacheln), darum werden während des Zooms mehr Kacheln fertig (124 statt 117) und hochgeladen; die Kacheln belegen danach mehr vom erlaubten Platz (47–54 von 56 MB).

## Gemessen am 05.12.2026, Runde 7 der Pixel-Version
Neu sind:
- Die nahe Stufe rechnet die sichtbaren Teile einer Kachel in Stücken von 32 × 32 Feldern (`partsOf`, `partsDone` in `src/06j_pixworld.js`), das Bild zuerst; die grobe Vorlage der nahen Ansicht ist Stufe 3 statt 2.
- Eine Kachel behält beim Neurechnen ihre alte Überlagerung (keine Kachel ohne Gebiet und Nebel).
- Bahnhof D/E über drei Zellen auch ohne Stadtform; Wendeplätze, S-Weichen, Plan der Stadt einmal pro Stufe und Form gemerkt wie bisher.

Messungen (dieser Rechner, ohne Grafikkarte; alles abwechselnd mit dem Stand von Runde 6, `origin/main` e74386f):
- **Bis scharf nach dem Start** (Ablauf wie `pixleistung.js`, Handy-Grösse, 4-mal gedrosselt). Die Stücke machen eine nahe Kachel im Worker kürzer (im Mittel 150 bis 190 ms pro Stück gegen 450 bis 590 ms pro Kachel), bis scharf ist es gleich schnell wie Runde 6. **Ziel unter 1 s nicht erreicht**, auch Runde 6 erreicht es am selben Tag nur in einem von vier Läufen.

  | Stand | Lauf 1 | Lauf 2 | Lauf 3 | Lauf 4 | Mittel |
  | --- | --- | --- | --- | --- | --- |
  | Runde 7 | 1226 ms | 2070 ms | 1435 ms | 1204 ms | 1.48 s |
  | Runde 6 | 1934 ms | 925 ms | 1718 ms | 1072 ms | 1.41 s |
- **Handy** (`HTML=… ZOOM=1.5,3,6 node test/handy.js erde 20 4`), abwechselnd mit Runde 6 am selben Tag: Runde 7 39.5 ms (95 %: 83.2, lange Aufgaben 33), Runde 6 41.3 ms (95 %: 83.3, lange Aufgaben 39). **Nicht langsamer als Runde 6.** Die 33 ms von Runde 6 kamen an einem anderen Tag mit weniger Last.

## Gemessen am 04.12.2026, Runde 6 der Pixel-Version
Neu sind:
- Bahnhöfe im Plan (Boden in der Landschaftskachel).
- Ufer der Flüsse: Fluss einmal pro Pixel der Kachel vorgerechnet, `RVA`.
- Wiese um Höfe (`NOF`).
- Gebiet über einen B-Spline der Felder, Nebelrand über einen B-Spline der Zellen (Überlagerung im eigenen Worker).
- Ausfahrt aus der Stadt (`easePath`, einmal pro Strecke und Stufe der Städte gemerkt).
- Gerückte Nachbarstädte (`townShifts`, höchstens einmal pro Sekunde neu).

Messungen:
- **Bis scharf nach dem Start**, abwechselnd mit dem Stand von Runde 5 (gleicher Ablauf wie `pixleistung.js`, 4-mal gedrosselt, allein auf dem Rechner). Mittel 1.0 s gegen 1.7 s; die Kacheln der nahen Stufe brauchen im Worker im Mittel 280 bis 490 ms gegen 350 bis 660 ms. Ziel unter 1 s: in zwei von vier Läufen erreicht, im Mittel knapp. Ein Lauf von `pixleistung.js` allein streut von 0.9 bis 2.8 s (mit einem zweiten Browser daneben gemessen: 2.8 s). Darum zählen nur abwechselnde Vergleiche.

  | Stand | Lauf 1 | Lauf 2 | Lauf 3 | Lauf 4 |
  | --- | --- | --- | --- | --- |
  | Runde 6 | 1213 ms | 944 ms | 870 ms | 996 ms |
  | Runde 5 | 2009 ms | 762 ms | 2264 ms | 1782 ms |
- **Handy** (`HTML=… ZOOM=1.5,3,6 node test/handy.js erde 20 4`), abwechselnd mit dem Stand von Runde 4 am selben Tag. **Nicht langsamer als Runde 4.** Die 28.6 ms von Runde 4 kamen an einem anderen Tag; derselbe Stand misst heute 32.8 bis 34.5 ms.

  | Stand | Bildabstand Mittel | 95 % | lange Aufgaben |
  | --- | --- | --- | --- |
  | Runde 6 | 33.0 / 31.2 / 35.2 / 32.6 ms | 66.6 bis 66.7 ms | 10 bis 17 |
  | Runde 4 | 34.5 / 32.8 ms | 66.7 ms | 20 bis 22 |
- **Zeit für ein Bild der Seite** (`node test/pixleistung.js`): weit 12.6 ms (95 %: 26.2), mittel 9.1 (16.8), nah 14.6 (28.0), Spiel-Zoom 10.7 (23.4). Das ist im Rahmen von Runde 5; der Lauf hatte einen zweiten Browser daneben.

- **Nach dem zweiten Prüfer** (Umleitung am Fluss, Weichen, Stadtformen, bis zu zwei Worker für die Überlagerung), wieder abwechselnd mit Runde 5: bis scharf 2303 / 1271 / 636 / 1074 ms gegen 2097 / 2241 / 2142 / 1030 ms, im Mittel 1.3 s gegen 1.9 s. Nicht langsamer als Runde 5, das Ziel unter 1 s aber nur in einem von vier Läufen. Die Umleitung am Fluss (`riverDetour`) rechnet einmal pro Strecke und Stufe der Städte mit (wie `easePath`). Der zweite Worker der Überlagerung läuft nur mit mehr als 4 Kernen, ein Handy mit 4 Kernen behält einen.

## Gemessen am 03.12.2026, Runde 5 der Pixel-Version
Neu: eigene Bahntrasse (Linie, Bett, Übergänge, Brücken; Formen pro Strecke und Stufe gemerkt, neu nur wenn über der Strecke eine nahe Kachel ankommt), Fluss aus der Maske der Kacheln (`riverPx`), Felder in Parzellen, grössere Kronen, mittlere Stufe 5 × 5 Kacheln vorgewärmt (der äussere Ring zuletzt).
- **Kachel:** warm 44 ms in Node (Runde 4: 41 ms), also kaum teurer.
- **Bis scharf nach dem Start** (`node test/pixleistung.js 4 300`): 590 ms. Einzelläufe mit gleichem Ablauf streuen stark: 1.71, 0.96, 1.93 s. Ein Zwischenstand, bei dem jede ankommende Kachel alle Strassen- und Gleisformen neu rechnen liess, kam auf 1.46 und 1.93 s (behoben). Ziel unter 1 s: im Messlauf erreicht, aber nicht sicher.
- **Zeit für ein Bild der Seite:** weit 8.5 ms (95 %: 13.9), mittel 10.4 (19.2), nah 13.5 (34.7), Spiel-Zoom 9.0 (15.5).
- **Handy** (`test/handy.js erde 20 4`): Bildabstand Mittel 34.5 ms, 95 % 66.7 ms, 26 lange Aufgaben, längste 114 ms (Runde 4: 28.6 / 66.7 / 29). **Mittel schlechter:** das Zeichnen der Trassen und Strassen und die Stadtbilder nach Bahnrichtung. Nächster Schritt: Gleis- und Strassenformen als Bild pro Kachel zeichnen statt als Pixelpfade pro Bild.

## Gemessen am 02.12.2026, Runde 4 der Pixel-Version
Neu: gerader Blickwinkel, Städte auf einem Plan (Boden in der Landschaftskachel, Gebäude als Bild), Schatten nach Höhe, Vorort, Brücken; Kachel-Worker rechnen während der Startplatzwahl schon nahe Kacheln (warmer Compiler), Ausschnitte im Bild vor ganzen Kacheln am Rand, gröbere Kacheln bei mittlerem und weitem Zoom zuerst.
- **Woran es lag:** In Chrome braucht ein Kachel-Worker für seine ersten Bilder 4- bis 6-mal länger als warm (gemessen auf der Seite ohne Drosselung: die ersten vier nahen Kacheln 420 bis 670 ms, danach 100 bis 290 ms; in Node warm etwa 40 ms). Der Rechenweg selbst wurde nicht verbilligt; die Zeit kam vom kalten Start und von der Reihenfolge.
- **Bis scharf nach dem Start** (`node test/pixleistung.js 4 300`, Handy, volle Erde): **656 ms** (Runde 3: 1.3 bis 1.7 s). Mit dem Ablauf von `pixleistung.js` dreimal einzeln gemessen: 995, 752, 878 ms. Ziel unter 1 s erreicht, auf diesem Rechner (4 Kerne, Seite viermal gedrosselt, Simulation auf der Seite).
- **Zeit für ein Bild der Seite:** weit 7.7 ms (95 %: 13.6), mittel 9.3 (14.6), nah 10.1 (20.9), Spiel-Zoom 7.7 (12.8); Landschaft davon 1.4 bis 5.4 ms. Alle Kacheln eines neuen Blicks: mittel 0.2 s, Spiel-Zoom 1.1 s, nah 5.7 s, weit 7.1 s (300 Städte, bis dahin stehen gröbere Kacheln darunter).
- **Handy** (`HTML=build/pixel.html ZOOM=1.5,3,6 node test/handy.js erde 20 4`): Bildabstand Mittel 28.6 ms, 95 % 66.7 ms, 29 lange Aufgaben, längste 122 ms (Runde 3: 28.3 / 50.1, 11 lange Aufgaben). **Etwas schlechter** bei den Spitzen: die Stadtbilder sind grösser (bis 124 × 130 statt 90 × 93) und werden mit Schatten nach Höhe gebaut, das Bauen fällt in einzelne Bilder (`G.PIXLOD`, Bau-Budget). Nächster Schritt wäre, die Stadtbilder in einem Worker oder über mehrere Bilder verteilt zu bauen.
- **Speicher:** Kacheln bis 65 MB (Grenze 64 MB, kurz darüber), Heap der Seite 516 bis 599 MB mit der Simulation auf der Seite, mit Worker 368 MB.

## Gemessen am 01.12.2026, Runde 3 der Pixel-Version
Neu: Teile im Bild zuerst (eine nahe Kachel, die nur zum Teil im Bild ist, wird zuerst nur für diesen Teil gerechnet, `PARTS`), schnellere Kacheln (gleiche Bedeckung ringsum ohne Rauschen, Schnee-Rauschen nur nahe der Schneegrenze, Mittelhöhe pro Feld statt pro Pixel), Züge halb so gross, moderne Städte.
- **Bis scharf nach dem Start** (`node test/pixleistung.js 4 300`, Handy, volle Erde, der Spieler sucht 3 s einen Startpunkt, `PICK=3000`): 1.7 s (Runde 2: 2.3 s, ohne Suchzeit gemessen; ohne Suchzeit jetzt 2.1 s). Ziel unter 1 s **nicht erreicht**: Die Worker rechnen auf diesem Rechner (4 Kerne, Simulation im eigenen Worker) eine nahe Kachel in 200 bis 350 ms; der grösste Teil sind Licht und Schnee (Schritt 2) und die Farben (Schritt 4) von `render`.
- **Zeit für ein Bild der Seite:** weit 9.3 ms (95 %: 15.8), mittel 10.1 (17.3), nah 10.9 (18.4), Spiel-Zoom 7.6 (12.1); Landschaft davon 2 bis 4 ms.
- **Nachgebessert («Weiter»):** Aufwärmen der Kachel-Worker, Ausschnitte zuerst, Vorwärmen ab dem Startpunkt. Bis scharf, dreimal abwechselnd mit dem Stand davor gemessen (Ablauf wie `pixleistung.js`): 0.9 / 1.3 / 1.4 s gegen 1.6 / 1.7 / 2.0 s. Einzelne Läufe von `pixleistung.js` streuen von 1.3 bis 3.2 s für denselben Stand, darum nur abwechselnde Vergleiche werten. Verworfen: nahe Kacheln mit 32 statt 64 Feldern (alle Kacheln der nahen Ansicht da nach 33 s statt 4 s beim Schwenken, weil viermal so viele Aufträge mit festem Anteil und der 64-MB-Speicher wechselt).
- **Handy** (`test/handy.js erde 20 4`, Pixel): Bildabstand Mittel 28.3 ms, 95 % 50.1 ms, 11 lange Aufgaben (Runde 2: 33.2 / 66.7, `main` 36.1 / 66.7).

## Gemessen am 01.12.2026, Runde 2 der Pixel-Version
Was dazukam: Überlagerung pro Kunstpixel (Gebiete, glatte Grenzen, Nebel) in einem eigenen Worker (`G.PixMap.overlay`, höchstens 4 Aufträge, Kacheln ohne Überlagerung zuerst, eine Kachel höchstens alle 300 ms neu), Häuschen und Wege als Bilder der Seite (Wege einmal pro Weg und Stufe als `Path2D`), Vorwärmen der nahen Kacheln um das eigene Land und die ersten drei Städte, schnellere Kacheln (gleichförmige Umgebung ohne B-Spline, Baumkronen einmal pro Zelle, Mittelhöhe pro Feld): eine Kachel nah etwa 15 % schneller.
- **Handy, ganze Erde** (`HTML=build/pixel.html ZOOM=1.5,3,6 node test/handy.js erde 20 4`, ohne Grafikkarte, Seite 4-mal gedrosselt): Bildabstand Mittel 33.2 ms, 95 % 66.7 ms, 19 lange Aufgaben; `main` am selben Tag 36.1 ms und 66.7 ms. Runde 1 war 37 ms.
- **Zeit für ein Bild der Seite** (`node test/pixleistung.js 4 300`, 300 Städte): weit 9.9 ms (95 %: 15.5), mittel 7.8 (12.3), nah 7.8 (11.6), Spiel-Zoom 6.9 (10.4); die Landschaft davon 2 bis 4 ms. Vor der Verlegung der Überlagerung in den Worker waren es nah 85 ms (die Grenzen pro Kunstpixel auf der Seite), darum der eigene Worker.
- **Bis scharf nach dem Start:** 2.3 s (nahe Ansicht des eigenen Landes auf dem Handy, volle Erde, zwei Worker auf diesem Rechner). Ziel unter 1 s **nicht erreicht**: Im Spiel allein beginnt das Spiel im Moment der Wahl des Startpunkts, es bleibt kein Vorlauf; eine nahe Kachel kostet im Worker 250 bis 350 ms, sichtbar sind auf dem Handy 6 bis 9. Bis dahin steht die gröbere Stufe vergrössert. Auf der leichten Erde und kleineren Karten arbeiten drei Worker.
- **Speicher:** Kacheln bis 60 MB (Grenze 64 MB), Heap der Seite 520 bis 590 MB mit der Simulation auf der Seite (`?worker=0`), mit Worker 372 MB wie `main`.

## Plan (27.11.2026), nach Nutzen. Wartet auf OK
Ersetzt den Plan vom 24.11. Dessen Punkt 2 (Worker) ist gebaut, die übrigen Punkte gehen hier auf. Ziel: die Erde auf einem mittleren Handy, mit Platz für mehr Einheiten. Heute braucht der Worker 19 ms pro Tick, im Speicher liegen rund 640 MB Arrays.

Bei jedem Punkt steht, ob die Simulation berührt wird. Wenn ja, müssen die Prüfsumme (`SUM=1 node test/stress.js`), `det.js` (alle Varianten) und `posture.js` vorher und nachher gleich sein. Immer müssen `worker.js` und `gl.js` grün bleiben. Ein Punkt, der in der Messung weniger bringt als erwartet, wird verworfen und nicht committet.

| # | Was | Erwarteter Gewinn (aus den Messungen oben) | Aufwand | Risiko |
| --- | --- | --- | --- | --- |
| 1 ✓ | **Gleichlauf schlanker** (gebaut 27.11., Ergebnis oben: Nachricht −45 %, packen −27 %) (`src/05b_sync.js`): Felder nur schicken, wenn der Besitzer oder die Verstrahlung wechselt (die Seite markiert die Nachbarn selbst zum Nachmalen), Verstrahlung nur wenn nicht 0. Die Zahlen, die sich jeden Tick ändern (Truppen, Gold, Felder der Spieler, Lage der fahrenden Einheiten), gehen gepackt in einem Array statt Feld für Feld mit Prüfsumme | Nachricht 138 → etwa 45 kB (Felder 97 → etwa 25 kB). Packen im Worker 3.8 → etwa 1.5 ms. Spiegel auf der Seite 1.4 → etwa 0.6 ms. Mit 2000 Einheiten packen 12.5 → etwa 3 ms. Ist zugleich das Format für den Server (unten) | mittel | Spiel unberührt. Gefahr: Spiegel weicht ab (`worker.js`), Rand falsch gemalt (`gl.js`, Pixelvergleich) |
| 2 ✓ | **Grenze auch als Bit pro Feld** (gebaut 27.11.: Kessel-Prüfung −41 %, Tick etwa −8 %) (ein Bit «gehört zur Grenze seines Besitzers»): `removeClusters` fragt das Bit statt `Set.has`, `fixBorder` überspringt `Set.add`/`delete`, die nichts ändern (37 %) | `removeClusters` 2.3 → etwa 1 ms, `fixBorder` etwa ein Drittel weniger. Zusammen etwa 2 bis 3 ms von 15.4 (15 bis 20 %). Schätzung aus dem Profil, zuerst messen | klein | Simulation: Die Sets behalten Inhalt und Reihenfolge, das Ergebnis ist darum dasselbe. Jede Stelle, die eine Grenze ändert (`conquer`, `relinquish`, `fixBorder`, `kill`), muss das Bit mitführen. Prüfsumme |
| 3 ✓ | **Weniger Speicher pro Feld** (gebaut 27.11.: im Browser mit WebGL −0.2 GB, Spitze −0.3 GB): `stamp` mit 16 Bit und Neubeginn beim Überlauf (−32 MB), `q` wächst bei Bedarf (−65 MB), Karte im Worker ohne `snow` (−16 MB), `View.base` mit WebGL nach dem Hochladen freigeben (−65 MB), WebGL-Start Stück für Stück statt ganze Karte auf einmal (−65 MB Spitze), `dirty` des Spiegels ohne Sprung auf 4 Mio. (−15 MB), `dirtyFlag` als Bits auf beiden Seiten (−28 MB) | Erde: −220 MB von 640 (−35 %), dazu −65 MB Spitze beim Start | mittel | `stamp` und `q` sind Arbeitsspeicher der Simulation: Prüfsumme. Die Teile auf der Seite: `gl.js`, `worker.js` und der Rückfall ohne Grafikkarte |
| 4 ✓ | **Zielsuche der Kriegsschiffe genauer** (gebaut 27.11.: bei 1700 bis 2900 Schiffen halb so teuer): `seaNear` filtert schon nach Abstand (mit Rand für die Bewegung im Tick) und sortiert nicht mehr. Das beste Ziel wird nach (Wert, Platz in `units`) gewählt, also wie heute | Bei dichten Schiffen etwa die halbe Zeit für Kriegsschiffe (heute 212 Kandidaten pro Suche, nur 22 % in Reichweite, `seaNear` 35 % der Zeit). Welt 788 Einheiten `tickUnit` 13 → etwa 6 ms, Erde 2065 Einheiten 7 → etwa 3.5 ms | klein | Simulation: Prüfsumme von `stress.js` mit 1000 bis 10 000 Schiffen |
| 5 (gebaut, aus) | **Einheiten über die Grafikkarte** (27.11.: gebaut, nur mit `?schiffe=gl`, wartet auf eine Messung mit echter Grafikkarte) (`src/06b_gl.js`): die schon vorgezeichneten Schiffsbilder als Textur, alle Schiffe einer Art in einem Zeichenaufruf, gedreht im Shader. Spuren, Linien und Effekte bleiben 2D. Ohne WebGL bleibt alles wie heute | 1000 Schiffe auf der ganzen Karte 13.4 → unter 2 ms pro Bild, 5000: 42 → wenige ms (Schätzung; ohne Grafikkarte hier nicht messbar, nur in Software) | gross | Bild: muss gleich aussehen. Neuer Pixelvergleich 2D gegen WebGL in `gl.js`. Lohnt sich, sobald echte Runden 1000 sichtbare Einheiten haben (langsamere Schiffe, Flugzeuge). Darum nach 1 bis 4 |
| — | Quadratisch mit Spielern | nichts zu tun (gemessen: höchstens linear) | — | — |
| — | Nicht vorgeschlagen: Kern der Eroberung (58 %). `addFront` zieht Zufall in der Reihenfolge der Grenze; jede andere Ordnung ändert das Spiel. Kessel-Prüfung nur bei Änderung: Das Ergebnis hängt an der Reihenfolge und am grössten Stück, «gleich» lässt sich nicht sicher zeigen, darum Punkt 2. `postDijkstra` nur bei Änderung: 7 %, betrifft heute nur Nationen | | | |

**Stand nach 1 bis 4 (27.11.2026, Abend)**, `skala.js` Erde mit 400 Bots, alter und neuer Stand abwechselnd (der Server war dabei langsamer als am Morgen, darum zählt der Vergleich innerhalb einer Zeile):

| | vor Punkt 1 | nach Punkt 4 |
| --- | ---: | ---: |
| Worker pro Tick (Simulation + packen) | 24.3 ms | 21.2 bis 23.5 ms (−3 bis −13 %) |
| davon packen | 5.6 ms | 4.6 bis 5.3 ms |
| Nachricht pro Tick | 133 kB | 74 kB |
| mit 1306 Einheiten: Worker / packen / Nachricht | 37.7 ms / 12.2 ms / 224 kB | 32.4 ms / 9.8 ms / 153 kB |
| Browser mit WebGL (alle Prozesse) | 2.26 GB | 2.05 bis 2.08 GB |

Das ist weniger als die Schätzung unten. Die Rechenzeit des Workers ist um etwa ein Zehntel gesunken, der Kern der Eroberung bleibt. Der nächste grosse Schritt für das Handy ist die Messung auf einem echten Gerät.

Ursprüngliche Schätzung: Wenn 1 bis 4 halten, was die Messung verspricht: Worker auf der Erde 19 → etwa 14 ms pro Tick, Speicher 640 → etwa 420 MB, Nachricht 138 → etwa 45 kB. Danach auf einem echten Handy messen (alter Plan Punkt 1). Erst dann entscheiden, ob es mehr braucht, zum Beispiel die Bytes der Karte zusammenpacken (`land`, `shore`, `mag`, `cover`, `feat` in 2 statt 5 Byte, −97 MB). Das berührt rund 100 Lesestellen, viele in heissen Schleifen.

### Nur beschrieben: die Simulation auf einem Server, jeder sieht nur, was er sieht
**Heute:** Jedes Gerät rechnet das ganze Spiel. Der Mehrspieler über MQTT schickt nur Befehle (Gleichlauf). Im Browser rechnet ein Worker, die Seite liest einen Spiegel, den der Worker mit Änderungen nachführt (`G.SyncOut`/`G.SyncIn`).

**Später:** Der Server rechnet `G.Game` in Node (das tun alle Tests schon heute). Jedes Gerät hat nur noch den Spiegel. Was heute `postMessage` zwischen Worker und Seite ist, wird eine WebSocket-Verbindung zwischen Server und Gerät. Die Befehle gehen wie heute als `exec` hin. Ein Gerät kann so nichts mehr sehen oder rechnen, was es nicht bekommt. Der Nebel wird dann echt und nicht nur Anzeige.

**Was dafür heute schon richtig aufgebaut sein muss:**
1. **Die Nachricht ist das Protokoll.** Sie muss klein und in Zahlen gepackt sein (Punkt 1). Heute sind es 1.4 MB/s pro Gerät, über ein Netz sollten es höchstens einige 10 kB/s sein. Dazu eine Versionsnummer und eine ganze Erstnachricht für den Einstieg und nach einem Abbruch (`first` gibt es schon).
2. **Für wen eine Nachricht ist, steht schon heute im Code:** `SKIP_OTHER` und «Angriffe nur der eigenen Person». Daraus wird eine Regel «was sieht Spieler X», vor dem Packen angewandt. Die Felder kommen nur im Sichtbereich, fremde Einheiten nur in Sichtweite, fremde Zahlen nur so genau, wie man sie sehen darf.
3. **Die Sicht muss Regel der Simulation sein, nicht der Anzeige.** Heute rechnet die Seite den Nebel (`fogScan`, `fogHides` in `06_view.js`). Er gehört in eine reine Funktion des Spielstands, ohne DOM, damit der Server sie anwenden kann. Und er muss über Zellen gerechnet werden (zum Beispiel die 16 x 16 Felder der Aufstellung), nicht Feld für Feld für jeden Spieler. Sonst wird es Spieler mal Felder.
4. **Das Gerät darf nichts brauchen, was es nicht sieht.** Die Fragen der Bedienung (`buildCheck`, `cost`, `structNear`) laufen auf dem Spiegel. Sie dürfen nur eigene und sichtbare Daten brauchen. Was mehr braucht, entscheidet der Server beim Befehl, wie heute schon `exec`.
5. **Nichts auf der Seite schreibt ins Spiel** (gilt schon: `postDensSeen`). Die Seite rechnet keine Spielregeln nach, die vom Spielstand anderer abhängen.
6. **Gleiche Zahlen auf jedem Gerät** bleiben nützlich: für Wiederholungen, Tests und einen Server, der neu starten kann. Für die Geräte braucht es sie dann nicht mehr.
7. **Kosten auf dem Server:** ein Spiel auf der Erde braucht heute etwa 19 ms pro Tick, also 19 % eines Kerns. Punkt 1 bis 4 senken das. Die Sicht pro Spieler kommt dazu.

## Wie man misst
- Womit was wächst (Felder, Grenze, Spieler, Einheiten), Speicher pro Feld, Nachricht Worker → Seite: `node --max-old-space-size=6144 test/skala.js [felder|spieler|einheiten|erde|alle] [ticks]` (alle Reihen etwa 10 Minuten).
- Wohin ein Tick geht, je Teil und mit Spitzen: `node test/phasen.js [karte] [ticks] [bots]`.
- Simulation: `node test/stress.js [karte] [N,N] [ticks]`, mit `SUM=1` zusätzlich eine Prüfsumme über Spieler und Einheiten, um vorher und nachher zu vergleichen.
- Bild: `python3 tools/build.py`, dann `node test/stress_view.js [N,N]`. Mit `HTML=/pfad/zur/datei.html` lässt sich ein älterer Stand vergleichen.
- Woher langsame Ticks kommen: `node test/prof.js` (Weltkarte) oder `node --cpu-prof test/erde.js 2000`.
- Headless-Chrome schwankt von Lauf zu Lauf um etwa 20 %. Darum vorher und nachher abwechselnd mehrmals laufen lassen.
- Seit dem Worker misst `prof.js` im Browser nur noch den Haupt-Thread. Die Simulation misst man in Node (`erde.js`, `stress.js`). Die Browser-Tests, die direkt ins Spiel greifen (`ui.js`, `stress_view.js` usw.), öffnen die Seite mit `?worker=0`.
- WebGL lässt sich hier nur in Software messen (`?gl=1`). Echte Zahlen gibt es nur auf einem Gerät mit Grafikkarte, im Browser über die Entwicklerwerkzeuge (Leistung, GPU).

## Nachgemessen am 26.11.2026: Handy
Neue Messbank `test/handy.js`: Chrome wie ein Handy (Bildschirm 390 x 844, Touch, Schärfe `DPR`), der Prozessor der Seite 4-mal langsamer. Der Worker wird dabei nicht gebremst, die Simulation ist auf einem echten Handy also langsamer als hier. Ohne Grafikkarte (Server), darum zeichnet die Karte das 2D-Bild. Die Zahlen schwanken von Lauf zu Lauf um etwa 20 %, der Server hat nur 2 Kerne.

**Simulation** (`phasen.js`, Node, 400 Bots, seit den schnelleren Bots vom 25.11.2026):
| | Welt | Erde |
| --- | --- | --- |
| Tick im Mittel | 2.8 ms (vorher 1.7) | 17.0 ms (vorher 16.8) |
| längster Tick | 17 ms | 64 ms |
| Bots | 15 % (vorher 10) | 7 % |
| längste Spitzen | `tickAttack` 11 ms | `tickAttack` 28, `tickRail` 29, `AI.tick` 22, `removeClusters` 22 ms |

Auf einem Handy (3- bis 5-mal langsamer) braucht ein Tick auf der Erde 50 bis 85 ms von 100 ms, die Spitzen 200 bis 300 ms. Das Spiel läuft dann langsamer als 10 Ticks pro Sekunde, Befehle kommen verzögert an.

**Bild auf der Seite** (`test/handy.js`, 20 bis 25 s, Bilder pro Sekunde = 1000 / Mittel):
| | Abstand Mittel | 95 % unter | längster | Speicher der Seite |
| --- | --- | --- | --- | --- |
| Welt, Schärfe 1 | 20 ms (49 Bilder/s) | 33 ms | 83 ms | 32 MB |
| Welt, Schärfe 2 (wie ein Handy, `dpr` ist auf 2 begrenzt) | 28 bis 38 ms | 67 bis 83 ms | 117 ms | 32 MB |
| Erde, Schärfe 2 | 52 ms (19 Bilder/s) | 100 ms | 267 ms | 356 MB, dazu der Worker |
| Laden der Erde | 7.8 s | | | |

**Wohin die Zeit der Seite geht** (`PROF=1`):
- Welt: zwei Drittel macht der Browser selbst (Bild zusammensetzen, Pixel). Das hängt an der Zahl der Pixel: mit Schärfe 1 statt 2 fast doppelt so viele Bilder pro Sekunde. Danach Namen auf der Karte (`drawNames`, `placeName`) 5 %, `View.color` 3 %, Spiegel (`markDirty`, `patch`, `apply`) 4 %.
- Erde: Karte nachmalen 2D (`putImageData` 13 %, `View.color` 8 %, das verzögerte Kopieren der Karte, das sich in `setTransform` zeigt, 14 %), Spiegel 8 %, Namen 6 %.
- Mit `?gl=1` (Grafikkarte in Software) ist es hier viel langsamer (7 Bilder/s). Das sagt nichts über ein echtes Handy mit Grafikkarte; dort fällt das Nachmalen der Karte fast ganz weg.

**Speicher auf dem Handy:** Die Erde liegt zweimal vor (Worker und Spiegel), dazu das Kartenbild: hier 356 MB nur für die Seite, am 24.11.2026 gemessen 1.9 GB für alle Chrome-Prozesse. Wie viel ein iPhone einem Tab erlaubt, ist nicht veröffentlicht; Berichte nennen etwa 1 bis 1.5 GB. Hier nicht gemessen, darum Punkt 6. Die Erde ist auch auf dem Handy die Standardkarte (`cfg.map` in `src/07_ui.js`), das Spiel erkennt das Handy dafür nicht.

## Liste vom 26.11.2026: was das Handy flüssiger macht, nach Wirkung
| Nr. | Was | Wirkung | Art | Risiko |
| --- | --- | --- | --- | --- |
| 1 | Erde auf dem Handy: kleinere Standardkarte oder Erde in halber Auflösung, sobald `pointer: coarse` oder wenig Speicher (`navigator.deviceMemory`) | Absturz durch Speicher weg, Laden 4-mal schneller, Tick 4-mal billiger | echt | klein (nur Startwahl) bis mittel (halbe Erde: neue Kartendaten) |
| 2 | Schärfe anpassen: Bild mit Schärfe 1 bis 1.5 zeichnen, wenn die Bilder langsam kommen (gemessen über die letzten Sekunden), Schrift scharf lassen | bis fast doppelt so viele Bilder pro Sekunde | echt (hier gemessen) | klein, Bild etwas weicher |
| 3 | Namen platzieren verteilen: `placeNames` rechnet heute alle Reiche im selben Tick neu (alle 12 Ticks), neu versetzt über `(T + id) % 12`; Breite der Namen merken statt jedes Bild `measureText` | Spitzen alle 1.2 s weg, Namen 5 % auf 2 % | echt | klein |
| 4 | Spitzen der Simulation verteilen: `tickRail` (29 ms), `AI.tick` (22 ms, Bots starten Angriffe im selben Tick), `removeClusters` (22 ms) | Erde: längster Tick 64 auf etwa 35 ms | echt | mittel, `det.js` muss gleich bleiben |
| 5 | Kern der Eroberung (`tickAttack` 57 % der Erde) | grösster Hebel der Simulation | wahrscheinlich | gross, Gleichlauf und `kampf.js` |
| 6 | Auf einem echten Handy messen (iPhone und Android, Safari-Entwicklermenü, Chrome Remote Debugging), vor allem mit Grafikkarte | zeigt, ob 1 bis 4 reichen | echt | keines |

## Umgesetzt am 26.11.2026, Abend: Handy flüssiger, ohne Spieländerung
Regel dabei: Das Spiel rechnet genau gleich. Geprüft mit `det.js` (alle vier Arten), `SUM=1 stress.js`, `posture.js` und einem Fingerabdruck echter Spiele (Welt 2500 Ticks, Welt «Feste Grenzen», Erde 700 Ticks, 400 Bots): alle Prüfsummen vorher und nachher gleich. Dazu `worker.js` (beide Versionen), `gl.js`, `neu.js`, `level.js`, `pfeile.js`, `tarn.js`.

| Was | Wo | Wirkung |
| --- | --- | --- |
| Schärfe: Touch-Geräte zeichnen mit höchstens 1.5 (Computer weiter 2) und gehen in Schritten von 0.25 bis 1 hinunter, solange ein Bild über 30 ms braucht (2 s lang), wieder hinauf unter 18 ms (8 s lang). `?schaerfe=1` setzt sie fest. Die Bedienung (HTML) bleibt scharf, nur das Kartenbild wird weicher. | `View.sharpCap`, `sharpTick`, `resize` | siehe Tabelle unten |
| Namen: jedes Reich wird an seinem eigenen Tick neu platziert (`(T + id) % 12`), nicht alle im selben Bild; die Breite eines Namens wird nur gemessen, wenn sich Text oder Grösse ändern (`nmW`). | `placeNames`, `drawNames` | Hänger alle 1.2 s weg |
| Warteliste der Suchen (`game.q`) wächst bei Bedarf (`qGrow`) statt einem Platz pro Feld. Nach 700 Ticks Erde: 0.25 MB statt 62 MB. Weil das System unberührten Speicher nicht belegt, war der echte Gewinn kleiner. | `03_game.js`, `04_units.js`, Spiegel | wenig |
| Bodenfarben auf der Seite (`View.base`, 65 MB auf der Erde) nur ohne Grafikkarte; mit Grafikkarte stecken sie in deren Bild und werden bei Bedarf neu gerechnet (Grafikkarte verloren, `test/gl.js`). | `View.ground`, Getter `base` | 65 MB auf Geräten mit Grafikkarte (hier ohne Grafikkarte nicht messbar) |

**Vorher und nachher** (`test/handy.js`, Prozessor 4-mal langsamer, Bildschirm mit Schärfe 3 wie ein iPhone):
| | Bild im Mittel | 95 % unter | Hänger über 50 ms | längster | Schärfe am Ende |
| --- | --- | --- | --- | --- | --- |
| Welt vorher | 28 bis 38 ms | 67 bis 83 ms | 73 bis 134 | 117 ms | 2 |
| Welt nachher | 21 ms (47 Bilder/s) | 33 ms | 8 bis 11 | 67 bis 83 ms | 1.5 |
| Erde vorher | 53 ms (19 Bilder/s) | 100 ms | 179 von 470 | 300 ms | 2 |
| Erde nachher | 30 ms (34 Bilder/s) | 50 ms | 90 von 1346 | 100 ms | 1 |

**Noch offen:**
- Speicher der Erde: weiter etwa 1.1 GB für den Tab (hier gemessen ohne Grafikkarte, 1.3 bis 1.5 GB für alle Chrome-Prozesse). Grösster Teil: die Felder liegen im Worker und im Spiegel. Gemeinsamer Speicher (`SharedArrayBuffer`) braucht Kopfzeilen, die GitHub Pages nicht setzen kann. Weiter möglich ohne Spieländerung: die Seite bekommt nur die Kartenfelder, die sie liest (`mapPack`), und `dirtyFlag` als Bits. Beides gründlich prüfen, weil Fragen der Bedienung (`buildCheck`, `actionsAt`) auf dem Spiegel rechnen.
- Spitzen der Simulation (`tickRail`, `AI.tick`, `removeClusters`) verteilen ändert, wann etwas geschieht, also das Spiel. Nur nach Rücksprache.
- PC und iPhone zusammen: Die Simulation nutzt nur Rechnungen, die überall gleich herauskommen (alle heiklen über `G.M`, Sortieren mit festen Vergleichen). `test/geraete.js` vergleicht Chrome und WebKit, braucht aber WebKit (`npx playwright install webkit`), hier nicht vorhanden. Restrisiko: Safari liest das Kartenbild im privaten Modus mit Rauschen (Schutz vor Fingerabdrücken). Dann wäre die Karte auf dem iPhone anders; die Prüfsumme jedes 100. Ticks meldet das.
- Auf einem echten Handy mit Grafikkarte messen.


## Gemessen am 29. und 30.11.2026: laggt es am PC?
Headless Chrome ohne Grafikkarte, 1600 × 900, Erde, Runde 10 bis 25 Minuten vorgespult (`FF`), danach echte Zeit mit Zoomen und Schieben. Werkzeug: Chrome-Trace (Zeit des Haupt-Threads pro Art) und Zeitmessung jeder `View`-Methode.

- **Kein Rückschritt seit dem 24.11.:** Simulation `phasen.js` Erde, 600 Bots, Nationen, 3000 Ticks: 24.11. 17.3 ms/Tick, heute 15.6 ms. Bild klassisch mit WebGL (Software): zwei Läufe 28.5/29.8 ms (24.11.) gegen 35.7/28.8 ms (heute), also Streuung.
- **Es wird mit der Rundenlänge schwerer:** klassisch, Schärfe 1, nach 25 Minuten 1700 Einheiten (477 Städte, 299 Handelsschiffe, 230 Züge, 194 Häfen, 116 Kriegsschiffe): Bilder über 25 ms 24 → 118 pro 30 s, freie Zeit 47 → 24 %. Teuerste Teile: Karte neu malen ohne WebGL (`flush`, `paint`, `dense`) 4 ms im Mittel (Budget `FLUSH_MS`), Einheiten 2 ms.
- **Schärfe 2 kostet am meisten:** klassisch 17 → 26 ms pro Bild, Langes Spiel 17 → 48 bis 74 ms. Im Langen Spiel ist der Nebel (`drawFog`, ein über die ganze Karte gestrecktes, geglättetes Bild) der grösste Teil: ohne ihn 48 → 20 ms (hier ohne Grafikkarte; mit Grafikkarte ist das Strecken wohl billig, nicht gemessen). Den Nebel nur im sichtbaren Ausschnitt zu zeichnen (Quell-Rechteck) war hier **dreimal langsamer** (47 → 144 ms), wohl ein anderer Weg in Chrome für Bildausschnitte. Verworfen.
- **Umgesetzt:** automatische Schärfe auch am Computer (`sharpTick`, `src/06_view.js`). Langes Spiel, Schärfe 2: 74 ms → 30 ms pro Bild (Schärfe am Ende 1). Klassisch bei 20 ms: bleibt bei 2, weil schnell genug.
- **Offen:** auf einem PC mit Grafikkarte messen (Entwicklerwerkzeuge, Leistung); `?schiffe=gl` dort gegen ohne vergleichen; Nebel billiger, falls er mit Grafikkarte noch zählt (zum Beispiel nur bei Kamera- oder Nebeländerung in eine Leinwand in Bildschirmgrösse rechnen).

## Geändert am 30.11.2026: Rausgezoomt in langen Runden
`node test/zoom_lang.js welt 6000` mit `MODE=lang` (Chrome ohne Grafikkarte, 1600 x 900), Abstand zwischen zwei Bildern im Mittel:
| Zoom (zz) | vorher | nachher |
| --- | --- | --- |
| 0.76 (ganze Karte) | 187 ms | 16.7 ms |
| 1.51 | 185 ms | 16.7 ms |
| 3.78 | 86 ms | 16.7 ms |
| 11.3 (nah) | 16.6 ms | 16.7 ms |

- **Echt:** Die Zeit lag nicht im JavaScript (ein Bild 1 bis 3 ms), sondern im Malen des Browsers: `ctx.filter = 'grayscale(1)'` für frisch eroberte Städte. Jeder Filter ist eine eigene Ebene. Ersetzt durch grau gerechnete Farben.
- **Bleibt:** Auf der leichten Erde nach 9000 Ticks (737 Gebäude, WebGL in Software) ganze Karte 42 statt 19 ms nah; davon Nebel und Gebäude je etwa 8 bis 10 ms Malen in Software. Mit echter Grafikkarte wahrscheinlich kein Thema, noch nicht auf einem echten PC gemessen.

### Runde 11, Block 1: Zoomen mit der Grafikkarte (06.12.2026)
Messung mit `node test/speicher.js` (1× und 4×). Die Zeilen sind in der Tabelle oben.

Der Container hatte ab hier 4 Kerne statt vorher mehr. Darum wurde der alte Stand (Runde 10) im selben Container noch einmal gemessen.
- Die Zahl der Bilder über 33 ms schwankt stark: beim alten Stand 20 bis 78 in vier Läufen.
- Neu: 14 bis 16.

Was die Testumgebung misst:
- Playwright startet Chromium mit Software-Grafik (SwiftShader) und `--disable-gpu-compositing`. Ein WebGL-Bild wird darum zurückgelesen und in Software zusammengesetzt.
- Kleinversuch (eigene Seite mit einer WebGL- und einer 2D-Fläche, nicht eingecheckt): Bei CPU 4× kostet schon ein leeres WebGL-Bild 26 ms (Median), 40 Texturvierecke 32 ms, das gleiche in Canvas 2D 19 ms.
- Ganz ohne Landschaft (`PW.draw` abgeschaltet) liegt der Median bei CPU 4× bei 33 ms. Der Rest des Spielbilds allein erreicht das Ziel «unter 33 ms» also nicht.
- Auf einem Gerät mit Grafikkarte entfallen das Zurücklesen und die Füllarbeit auf dem Hauptthread.

Wohin die Zeit ging (gemessen, dann behoben):
1. Kachel-Worker während des Zoomens. Über 200 Kacheln für Zwischenstufen nahmen dem Bild die Kerne. Ganz zurückgehalten: 9 Bilder über 33 ms. Darum `settleMs`.
2. Jedes Bild hat die WebGL-Fläche neu gezeichnet. Jetzt geschieht das nur bei Änderungen.
3. `View.flush` hat das unsichtbare 2D-Kartenbild hochgeladen (`putImageData`, ein Fünftel des Hauptthreads bei 4×) und einen Rückstau von 3.2 Millionen Feldern jedes Bild verschoben. Beides gilt jetzt nur auf der Pixel-Seite und ist dort aufgeschoben bzw. ohne Verschieben.

Bis scharf nach dem Start (`node test/pixleistung.js`): alt 2.3 s, neu 3.9, 2.4 und 1.6 s. Das liegt im bekannten Streubereich desselben Stands (0.9 bis 3.2 s).

Offen: Das Ziel «Median unter 33 ms bei CPU 4×» ist in dieser Umgebung nicht erreicht (50 ms, vorher 83 ms).


### Runde 11, Block 2
- Speicher: Heap nach dem Zoomen 525 bis 526 MB, Kacheln 46 bis 50 MB, gleich wie Block 1. Die Überlagerung ist pro Kachel gleich gross wie vorher; nah sucht sie die Grenze 5 statt 2 Kunstpixel weit (im Kachel-Worker, nicht auf der Seite).
- Bilder über 33 ms bei 1×: Mit Überblendung in jedem Bild 34 bis 44 (Block 1 daneben 17 bis 19). Grund: Die WebGL-Fläche wird in jedem Bild einer Überblendung neu gezeichnet und in der Testumgebung zurückgelesen. Mit vier Schritten pro Überblendung 20 bis 30, Block 1 daneben 13 bis 23. Bei CPU 4× war Block 2 im selben Lauf besser (259 gegen 300); das liegt im Rauschen.
- Echt: Der Rest kommt von den 4 neuen Bildern pro Überblendung. Auf einem Gerät mit Grafikkarte kostet ein neu gezeichnetes Bild kaum etwas; das ist **wahrscheinlich**, aber hier nicht messbar.
- Achtung beim Messen: Während ein Prüfer-Agent im selben Container Browser startete, stiegen die Werte auf 55 bis 68. Messungen nur bei ruhiger Maschine und abwechselnd mit dem Vergleichsstand.

### Runde 11, Block 3
- Speicher: Heap nach dem Zoomen 525 bis 526 MB, Kacheln 46 bis 48 MB, gleich wie Block 1 und 2. Die vier Fassungen des Stadtplans liegen als kleine Listen im Speicher; gebaut wird nur das Bild der Fassung, die ein Ort braucht.
- Bilder über 33 ms: Der Unterschied zwischen neuem und altem Stadtplan liegt im Rauschen (abwechselnd gemessen 21 und 35 gegen 28 und 29; Block 1 daneben 23 und 19).
- `G.pixCityVar` prüft pro Stadt und Stufe einmal vier Pläne gegen das Wasser (bis 40 Lose × wenige Felder), danach aus dem Zwischenspeicher.

### Runde 11, Block 4
- Speicher gleich (Heap 525 MB, Kacheln 46 bis 48 MB). Das Gleis hat pro Strecke zwei Mengen mehr (Bahnsteigdach), der Bahnhof ist ein Pfad wie bisher; in der mittleren Stufe fällt die Strasse neben dem Gleis weg.
- Der Schnee braucht pro Kunstpixel eine Lichtrechnung mehr, aber nur nahe der Schneegrenze (sonst wie bisher die frühe Abkürzung `low`); der grobe Zufall fällt weg.

### Runde 11, Nachbesserung Block 3
- Heap gleich (525 MB). Kacheln 50 bis 51 MB statt 46 bis 48 MB: Der Hafen hat einen breiteren Hof und die Städte acht statt vier Fassungen, darum sind einige Gebäudebilder mehr im Speicher. Unter der Grenze aus Runde 10 (53 MB).
- Bilder über 33 ms: 15 von 360 (1×), 260 (4×); im Rauschen der früheren Messungen.


### Runde 11, neuer Block 3 (Stadt als Haufen)
- Heap gleich (525 MB). Kacheln 50 bis 52 MB (1×) und 47 MB (4×), gleich wie bei der Nachbesserung von Block 3 (50 bis 51 MB) und unter der Grenze aus Runde 10 (53 MB). Der Plan hat weniger Teile als vorher (keine Strassen, keine Autos).
- Neu pro Kachel und Stadt: eine Abstandsrechnung (zwei Durchgänge) über das Quadrat der Stadt für den hellen Boden, ein Float32Array von höchstens etwa 130 × 130, das danach wegfällt. Nur im Kachel-Worker.
- `heapReach` läuft einmal pro Strecke und Stufe (in `pixRailGeo` zwischengespeichert), über die Bauten des Plans.
- Bilder über 33 ms: 46 und 53 von 360 bei 1×, 266 bei 4×. Etwas mehr als bei der letzten Messung (15) und im Bereich von Block 3 (37 bis 44); das Rauschen dieser Umgebung ist gross, die Arbeit pro Bild hat sich nicht geändert (`View.draw` Median 0.8 ms).
- Nachbesserung: Heap 525 MB, Kacheln 51 MB (1×) und 47 MB (4×), gleich. Neu ist eine zweite Abstandsrechnung pro Stadt und Kachel (für «kein Acker»), gleich gross wie die erste, im Kachel-Worker. `G.pixCityVar` prüft pro Stadt und Stufe einmal zusätzlich Grenze und Hang und die Städte in der Nähe.

### Runde 11, Schluss
- Speicher am Ende von Runde 11: Heap 525 MB, Kacheln 50 bis 51 MB, gleich wie am Ende von Runde 10 (525 MB / 53 MB).
- Bilder über 33 ms: 16 von 360 (1×), Ziel höchstens 10 nicht erreicht; die Schlussprüfung mass 31 bis 36 (Streuung dieser Umgebung mit SwiftShader und 4 Kernen). CPU 4×: Median 50 ms, Ziel unter 33 ms nicht erreicht (vor Runde 11: 83 ms).
- Nach der Rückmeldung zum neuen Block 3: Heap 525 MB, Kacheln 50 MB (1×) und 51 MB (4×); 36 von 360 Bildern über 33 ms (1×), CPU 4× Median 50 ms. Neu pro Bild nur `pixNameLift` (einmal pro Namensposition, sonst aus dem Zwischenspeicher) und pro Strecke `stationRoute` (eine Tabelle pro Stand der Strecken).

## Runde 12 der Pixel-Version: Speicher und Zoomen (ab 07.12.2026)
Gemessen wie in Runde 10 und 11 (`node test/speicher.js [cpu]`: Erde, Simulation auf der Seite mit `?worker=0`, Heap nach drei Müllabfuhren). Neu:
- `node test/prozesse.js [html] [sekunden]` misst alle Prozesse eines echten Spiels, mit dem Spiel im Worker (Erde, 40 s gespielt, gezoomt).
  - Pro JS-Umgebung: Seite und jeder Worker, je mit den Bytes ihrer Typed Arrays (DevTools `Runtime.getHeapUsage`).
  - Pro Chrome-Prozess: PSS aus `/proc/<pid>/smaps_rollup`, also geteilte Seiten anteilig. Der Prozess «renderer» enthält Seite, Worker und Bilder. «gpu-process» ist die Grafikkarte; hier rechnet SwiftShader sie im Arbeitsspeicher.
- `SNAP=datei node test/speicher.js` macht nach dem Zoomen einen Heap-Schnappschuss. `node --max-old-space-size=12000 test/heapbrocken.js datei` listet die grössten Brocken mit ihrem Weg.

### Block 1, Punkt 1: Wo die rund 100 MB Unterschied liegen (Heap-Schnappschuss, vorher)
Seite mit `?worker=0`, Pixel 531 MB gegen klassisch 430 MB:

| Brocken | Pixel | klassisch | Bemerkung |
| --- | --- | --- | --- |
| Flache Karte: Grundfarben `View.base` und Bild `View.px` | 62 + 62 MB | 62 + 62 MB | beide gleich; auf der Pixel-Seite fast nie zu sehen, weil die Landschaft sie deckt |
| `Game.taken` (Int32 pro Feld) | 62 MB | – | Langes Spiel, also Simulation: nicht angefasst |
| `map.isle` | 15.5 MB | – | Langes Spiel (Stützpunkt-Inseln), Simulation |
| Karte (`land`, `mag`, `shore`, `cover`, `feat`, `snow`, `wcomp`) und übrige Felder des Spiels | gleich | gleich | |
| Kachel-Masken, Kachel-Listen, Code der Kachel-Worker (`G.PIXMAP_SRC`) | etwa 8 + 13 MB | – | |

Der Unterschied kommt also zu drei Vierteln vom Spielmodus «Langes Spiel» (`taken`, `isle`, 77 MB). Der Rest sind Kachel-Verwaltung und Code. Sparen liess sich darum vor allem bei dem, was beide Versionen haben, die Pixel-Seite aber nicht braucht: die flache Karte in voller Grösse (124 MB).

### Block 1: Ergebnis
| Stand | Heap weit / nah / nach Zoom | Kacheln | View.draw Median / 95 % | Abstand Median / 95 % / über 33 ms |
| --- | --- | --- | --- | --- |
| Runde 12 vorher, Pixel | 519 / 522 / 525 MB | 418 / 49 MB | 0.8 / 7.4 ms | 16.7 / 50 ms / 36 von 360 |
| Runde 12 vorher, Pixel, CPU 4× | 518 / 521 / 525 MB | 413 / 51 MB | 4.1 / 23.6 ms | 50 / 133 ms / 247 von 360 |
| Runde 12 vorher, klassisch | – / – / 423 MB | – | 3.5 / 6.0 ms | 16.7 / 16.8 ms / 0 von 360 |
| nach Block 1, Pixel | 403 / 406 / 407 MB | 417 / 30 MB (nah kurz 33) | 0.7 / 5.2 ms | 16.7 / 33 ms / 20 von 360 |
| nach Block 1, Pixel, CPU 4× | 402 / 405 / 407 MB | 419 / 31 MB | 4.1 / 22.0 ms | 33 / 100 ms / 153 von 360 |

Alle Prozesse (`test/prozesse.js`, Spiel im Worker, PSS):

| | Pixel vorher | Pixel nach Block 1 | klassisch |
| --- | --- | --- | --- |
| Seite (JS mit Typed Arrays) | 361 MB | 243 MB | 337 MB |
| Spiel-Worker | 323 MB | 323 MB | 244 MB |
| Kachel-Worker (2 Stück) | je 89 MB | je 42 MB | – |
| Überlagerungs-Worker | 4–6 MB | 6 MB | – |
| Prozess «renderer» (Seite, Worker, Bilder) | 1254 MB | 952 MB | 971 MB |
| Prozess «gpu-process» (Grafikkarte, SwiftShader) | 103 MB | 113 MB | 49 MB |
| alle Prozesse zusammen | 1470 MB | 1177 MB | 1133 MB |

- **Punkt 2 (Heap der Seite höchstens 470 MB):** 407 statt 525 MB. Die flache Karte der Pixel-Seite ist nur noch Ersatz, wo die Landschaft fehlt. Darum liegt sie in einem Viertel der Auflösung vor (`View.lf`, auf der Erde 1400 × 726 statt 5600 × 2902). Das spart Grundfarben, Bild und Canvas, je 58 MB. Jedes Pixel zeigt das mittlere Feld seiner 4 × 4 Felder samt Land. Sie ist zugleich die «kleine Länderkarte» für Block 2. MapGL (die flache Karte auf der Grafikkarte) läuft auf der Pixel-Seite nicht mehr. Hier ist das nicht messbar, weil die Testumgebung ohne Grafikkarte läuft. Auf einem Gerät mit Grafikkarte spart es deren Texturen der vollen Karte (**wahrscheinlich** etwa 100 MB).
- **Punkt 3 (Kacheln höchstens 32 MB):** 30 bis 31 MB nach dem Zoomen, nah kurz 33. Gezählt wird jetzt, was wirklich im Speicher liegt (Textur 4, Maske 1, Textur der Überlagerung 4 Byte pro Kunstpixel, auf Kacheln mit Bahn dazu deren Bild 4). Vorher waren Bild und Textur gezählt, die Überlagerung gar nicht; echt waren es vorher etwa 17 Byte pro Kunstpixel. Eine Kachel liegt nach dem Hochladen nur noch als Textur vor (`glKeep`), ihr Bitmap wird geschlossen. Die Grenze `cacheMB` ist 30 statt 52. Eine Kachel im Bild wird nie verdrängt, darum geht es kurz über die Grenze, mit DPR 2 nah bis 38 MB (`test/pixshot.js`).
- **Punkt 4 (Kachel-Worker ohne volle Kopie):** Jeder Kachel-Worker bekam bisher `land`, `mag`, `cover`, `feat` und `snow` je ein Byte pro Feld (78 MB auf der Erde). Jetzt bekommt er ein Uint16 pro Feld mit allem (31 MB, `G.PixMap.packMsg`), dazu höchstens 640 abgeleitete Blöcke (10 MB) statt unbegrenzt. Gemessen: 42 statt 89 MB pro Worker. Teilen (`SharedArrayBuffer`) geht nicht, weil GitHub Pages die nötigen Kopfzeilen nicht setzt. Die Bilder sind Pixel für Pixel gleich (28 Ausschnitte der Erde und der Welt auf drei Stufen gegen den alten Code verglichen).
- **Punkt 5:** `pixgleich` gegen main «alles gleich», `det` und `det lang` ohne Prüfsummenunterschied.
- Nicht gesenkt: der Spiel-Worker (323 MB) mit den Feldern des Langen Spiels (`taken` 62 MB, `isle` 15 MB). Das ist Simulation und gilt auch im klassischen Langen Spiel. Die Grafikkarte braucht 10 MB mehr, weil die Kacheln mit Bahn ihr Bild der Überlagerung behalten und mehr Texturen gleichzeitig liegen. Zusammen sind es trotzdem 293 MB weniger.
- Zoom (Block 2 kommt noch): 20 statt 36 von 360 Bildern über 33 ms; bei CPU 4× ein Median von 33 statt 50 ms. Warum, ist nicht gemessen. **Wahrscheinlich** muss der Browser weniger Bitmaps verwalten und weniger Speicher aufräumen.

**Offen aus Block 1, Punkt 3 (Prüfung 1):** Im späten Spiel liegen die Kacheln nah bei 44 bis 69 MB (`PHASE=spaet test/pixshot.js`, DPR 1), mittel bei 35 bis 40 MB. `speicher.js` misst 28 bis 30 MB, `prozesse.js` 31 MB. Grund: Eine Kachel im Bild wird nie verdrängt. Nah sind 35 Kacheln im Bild, 22 davon mit Bahn, die ihr Bild der Überlagerung behalten (13 statt 9 Byte pro Kunstpixel). Dazu kommen die Heimkacheln aus `prewarm`. Die Grenze `cacheMB` hält also nur, solange Ansicht und Heimkacheln zusammen darunter bleiben. Beheben liesse es sich nur, wenn `PW.reOverlay` die Überlagerung ohne Bild zeichnet (Strassen in WebGL). Das ist ein Umbau und nicht in dieser Runde.

### Block 2: Zoomen fertig
Neu: eine kleine Länderkarte (`CTY` in `src/06j_pixworld.js`), ein Pixel pro 8 × 8 Felder auf der Erde (700 × 363, 1 MB). Jedes Land hat darin seine kräftige ferne Farbe, mit einer dunkleren Linie am Rand. Sie wird aus den geänderten Feldern nachgeführt (`PW.mark`). Wo eine Kachel oder ihr Ersatz noch keine eigene Überlagerung hat, liegt sie darunter: weit in der Stärke `fillFar`, mittel in `ctyMid` (0.2), nah gar nicht.

`node test/zoomfarbe.js [ordner]` (neu) spielt die Erde wie `speicher.js`, gibt dem Spieler ein grosses Land und macht Bilder mit DPR 2:
- weit → mittel, sofort und nach 6 s,
- Spielzoom → weit in einem Sprung,
- schnell hinein und hinaus (je 20 Bilder).

| Bild | Block 1 | Block 2 |
| --- | --- | --- |
| Spielzoom → weit, sofort | grobe Übersicht ohne Länderfarben | alle Länder in Farbe |
| weit → mittel, nach 6 s (mittlere Kacheln noch nicht da) | keine Länderfarbe | Länder leicht getönt |

| Stand | Heap nach Zoom | Kacheln | Abstand Median / 95 % / über 33 ms, CPU 1× | CPU 4× |
| --- | --- | --- | --- | --- |
| nach Block 1 (heute nochmals) | 407 MB | 29 MB | 16.7 / 33 ms / 18, 20, 20 | 33.3 / 100 ms / 153 |
| nach Block 2 | 408 MB | 28 MB | 16.7 / 33 bis 50 ms / 23, 25, 26 | 16.7 / 83 ms / 108 |

Alle Prozesse nach Block 2 (`prozesse.js`): Seite 244 MB, Spiel-Worker 322, Kachel-Worker je 42, renderer 952, gpu-process 120, zusammen 1184 MB (nach Block 1: 1177).

- **Punkt 6 und 7:** erfüllt, siehe Bilder. Die Länderkarte kostet 1 MB auf der Seite (mit einem Pixel pro 4 × 4 Felder waren es 4 MB, also mehr als nach Block 1).
- **Punkt 8, CPU 4×:** Median 16.7 ms, Ziel unter 40 ms: erfüllt.
- **Punkt 8, CPU 1×: nicht erfüllt.** 23 bis 26 von 360 Bildern über 33 ms, Ziel höchstens 10. Gemessen:
  - Die langen Bilder liegen an den Stufenwechseln (um Bild 10, 25, 45 hinein, 77, 94, 111 hinaus).
  - Ohne Überblendung (`fadeMs` 0) und ohne Gleise und Strassen bleibt es gleich (23 und 31).
  - Im Profil sind 3.0 von 6.6 s Leerlauf und 2.5 s «(program)», also Arbeit des Browsers selbst (Canvas zeichnen, Bilder übergeben), nicht unser Code (`View.draw` im Median 0.8 ms).
  - **Wahrscheinlich** ist es die Grafikkarte in Software (SwiftShader), die sich die 4 Kerne mit den Kachel-Workern teilt. Auf einem Gerät mit echter Grafikkarte nicht gemessen.
  - Der Unterschied zu Block 1 (18 bis 20 gegen 23 bis 26) liegt nahe an der Streuung. Die Länderkarte wird beim Zoomen öfter gezeichnet, ein Quad mehr pro Kachel ohne Überlagerung.

### Block 2, Punkt 9: Auf einem echten Handy messen
1. Die Pixel-Version mit `?messen=1` öffnen: https://phfr8fjdhs-eng.github.io/lllkkkopa/pixel.html?messen=1. GitHub Pages zeigt erst den Stand auf `main`. Vor dem Zusammenführen gibt es das Messfeld dort noch nicht.
2. «Erde» starten, einen Startpunkt wählen und etwa eine Minute spielen.
3. Unten links steht ein Messfeld, jede Sekunde neu:
   - Bilder pro Sekunde,
   - Abstand zwischen zwei Bildern (Median, und wie viele der letzten 600 Bilder über 33 ms lagen),
   - Kacheln und Texturen der Landschaft in MB,
   - der JS-Heap der Seite (nur Chrome und Android, Safari zeigt ihn nicht).
4. «Zoomtest» drücken und nichts berühren. Die Seite zoomt dreimal von weit bis zum Spielzoom und zurück, je 120 Bilder, genau wie `test/speicher.js`. Danach steht das Ergebnis im Feld: Abstand Median, 95 %, längster Abstand, Bilder über 33 ms. Davon ein Bildschirmfoto machen.
5. Speicher aller Prozesse genauer:
   - Android: Handy per USB an einen PC, dort in Chrome `chrome://inspect` öffnen und die Seite «inspect» wählen. Im «Performance monitor» stehen Heap und Bilder pro Sekunde; der Tab «Memory» zeigt den Heap pro Worker.
   - iPhone: Safari am Mac, Menü «Entwickler», das iPhone, die Seite. Die Zeitleiste «Speicher» zeigt den Speicher des Tabs.
6. Zum Vergleich hier (Testumgebung, 4 Kerne, Grafik in Software): Abstand Median 16.7 ms, 23 bis 26 von 360 über 33 ms; JS-Heap 408 MB mit `?worker=0`, sonst 244 MB.

### Block 2: Ergebnis der Prüfung, Messung nachgeholt
Prüfung 1 (`doku/pruefer/runde12-block2-pruefung1.md`): Punkte 6, 7 und 9 ja, Speicher ja. CPU 1× nein (37 bis 39 von 360, Block 1 im Wechsel 20 bis 37). CPU 4× Median 33 bis 50 ms statt der 16.7 ms oben, bei Last 3 bis 5 durch andere Browser-Tests. In Ruhe nachgemessen (Stand Block 3, Last unter 1.5): CPU 4× Median 33.3 ms, also unter 40 ms, aber knapp. Die 16.7 ms oben waren ein günstiger Lauf; der Median springt zwischen 16.7 und 33.3, weil er auf ganze Bilder fällt.

Grund für «mittlere Kacheln kommen mit DPR 2 nicht»: Auf der langsamen Software-Grafik senkt die Seite die Schärfe (`sharpTick` in `src/06_view.js`). Das Bild wird gestreckt und unscharf, und die Stufe der Landschaft liegt anders, als der Test erwartet. Für Bilder darum `&schaerfe=2`. Auf einem schnellen Gerät tritt das nicht auf.

### Block 3 und Block 4: Messung
| Stand | Heap nach Zoom | Kacheln | Abstand Median / 95 % / über 33 ms, CPU 1× | CPU 4× | alle Prozesse |
| --- | --- | --- | --- | --- | --- |
| nach Block 1 | 407 MB | 29 MB | 16.7 / 33 ms / 18 bis 20 | 33.3 / 100 ms / 153 | 1177 MB |
| nach Block 3 (8d176c3) | 408 MB | 28 MB | 16.7 / 50 ms / 26 | 33.3 / 100 ms / 149 | 1181 MB |
| Block 4 (Gebäude) | 408 MB | 28 bis 29 MB | 16.7 / 50 ms / 33 | 33.3 / 117 ms / 150 | 1185 MB |

Alle Prozesse Block 4: renderer 956, gpu-process 117, Kachel-Worker je 43 MB. Block 3 ändert nur das Bild der schrägen Gleise nah, Block 4 nur die Bilder der Gebäude (einmal gebaut); der Speicher bleibt im Rauschen von Block 1 (Punkt 17). Die Zahl über 33 ms bei CPU 1× schwankt zwischen Läufen um ±8 (Block 1 allein 18 bis 37 in der Prüfung).

## Runde 13 der Pixel-Version (ab 08.12.2026)
Auftrag: `doku/pixel-auftrag.md` («Runde 13»). Messung wie Runde 12: `test/speicher.js` (CPU 1× und 4×), `test/prozesse.js`, spätes Spiel mit `PHASE=spaet DPR=2 WAIT=10000 Q='&schaerfe=2' NAMES=mittel,spiel,nah node test/pixshot.js erde <ordner> 3,8,16`. Telefonzahlen: keine.

| Stand | Heap nach Zoom | Kacheln (speicher.js) | spätes Spiel mittel / spiel / nah | Abstand Median / 95 % / über 33 ms, CPU 1× | CPU 4× | alle Prozesse | Kachel-Worker |
| --- | --- | --- | --- | --- | --- | --- | --- |
| vorher (Runde 12, 1560d46) | 408 MB | 30 MB | 4 / 48 / 41 MB | 16.7 / 50 ms / 36 | 33.3 / 117 ms / 158 | 1182 MB | 42 MB |
| nach Block 1 | 408 MB | 28 bis 29 MB | 24 / 32 / 26 MB | 16.7 / 33 ms / 6 und 9 (zwei Läufe) | 33.2 / 67 ms / 107 | 1136 MB | 41 MB |
| Prüfer Block 1 (eigene Worktrees) | 408 MB | – | 23 / 32 / 31 MB | 12 und 12 (Runde 12 dort: 32) | Median 16.8 ms | 1187 und 1075 MB (Runde 12 dort: 1105) | 42 MB |
| nach Block 2 und 3 | 408 MB | 27 bis 29 MB | – / 26 / 32 MB | 16.7 / 33 ms / 9 | 33.3 / 83 ms / 110 | 1139 MB | 41 MB |
| nach Block 4 und `upMax` 2 | 408 MB | 29 MB | – / 29 / 29 MB | 16.7 / 17 und 33 ms / 1 und 6 | 16.7 / 67 ms / 69 | 1175 MB | 42 MB |
| nach Nachbesserung Strasse (304d698) | 408 MB | 29 bis 30 MB | – / 30 / 29 MB | 16.7 / 17 ms / 7 und 3 | 16.7 / 50 ms / 39 | 1118 MB | 42 MB |
| nach Nachbesserung Block 4 (c6d093b, `SCRF`) | 408 MB | 29 MB | – / 29 / 30 MB | 16.7 / 17 ms / 1 und 2 | 16.7 / 50 ms / 26 | 1185 MB | 42 MB |
| Versuch: Teile nah über `glTake` (e19b986, verworfen) | 408 MB | 29 bis 32 MB | – / 30 / 29 MB | 16.7 / 17 und 33 ms / 4 und 12 | 16.7 / 67 ms / 74 | – | – |

- Zur Zeile «nach Nachbesserung Strasse»: «abgelehnte Kacheln» in `test/speicher.js` zählt jeden abgewiesenen Auftrag pro Durchlauf. Dieselbe Kachel kann also in vielen Bildern nacheinander zählen (zwischen 0 und 620 je nach Lauf). Abgewiesen wird, wenn die harte Grenze von 32 MB nur durch Kacheln frei würde, die nicht klar schlechter stehen; dann steht die gröbere Stufe ein (so gewollt, Block 1).
- Zur Zeile «nach Nachbesserung Block 4»: Seit `SCRF` wächst die harte Grenze mit der Bildschirmfläche (1280 × 760 bei DPR 1 = 32 MB, höchstens das Vierfache). Bei der Messung (DPR 1) ändert das nichts: abgelehnte Kacheln 0, Kacheln höchstens 29 MB, gezählt in `prozesse.js` 32 MB. Alle Prozesse 1185 MB liegen 2 MB über Runde 12 (1183 MB); das ist im Rauschen dieser Messung (dieselbe Fassung gab 1118 bis 1185 MB).

### Block 1: Wohin die langsamen Bilder gingen
- Gemessen mit einer Aufzeichnung von Chrome (Tracing) über den Zoomtest. Die Hauptseite war in den langsamen Bildern vor allem am Warten auf die Grafik (`GLES2::ReadPixels`, im Test zeichnet SwiftShader in Software). Die eigenen Skripte brauchten im Mittel 4 ms pro Bild.
- Ein reines Neuzeichnen ohne neue Kacheln ist schnell: bei zz 3, 8 und 16 fast alle Bilder unter 17 ms.
- Langsam wurde es, weil die zwei Kachel-Worker während des Zoomens rechneten: 4.9 und 3.3 s von 7.7 s, auf 4 Kernen neben Seite, Grafik und Compositor. Dafür gab es zwei Gründe:
  - Die Sperre nach einem Zoom (`settleMs`, Runde 11) hing am gerasterten Zoom. Dieser steht auf einer ganzen Vergrösserung bis zu 15 Bilder lang still, auch wenn weiter gezoomt wird. Nach 250 ms begannen die Worker die Zwischenstufe. Jetzt zählt der gewünschte Zoom vor dem Rastern (`cam.zw`).
  - Die kleinen groben Ersatzkacheln (Stufe 2 bis 4) flogen als älteste zuerst hinaus und wurden bei jedem Zoom zurück neu gebaut. Jetzt gehen sie erst nach den feinen.
- Mit beidem baut der Zoomtest keine einzige Kachel mehr, solange gezoomt wird. Erst 250 ms nach dem letzten Zoom geht es weiter.

### Block 1: Kacheln im späten Spiel höchstens 32 MB
- Die harte Grenze `capMB` liegt bei 32 MB, Teile und Kacheln im Bau eingerechnet (`admit` in `src/06j_pixworld.js`). Im späten Spiel bei DPR 2 bleibt sie bei 32 MB statt 48 (zz 8).
- Kacheln am Rand des Bilds zeigen dann die gröbere Stufe. Bei zz 8 und DPR 2 sieht man das im Bild nicht, weil die mittlere Stufe genügt.
- Der Zähler `Kacheln` zählt die Teile jetzt mit (vorher nicht).

### Block 2 und 3: Stadt, Hafen, Strasse
- Die Stadt hat weniger, grössere Gebäude und Bilder. Speicher und Zoom bleiben wie nach Block 1 (Tabelle). Die Strasse neben dem Gleis entsteht jetzt aus einer Linie von Mittelpixeln, die verbreitert wird. Das ist nicht teurer als die Scheiben vorher und wird nur gebaut, wenn sich eine Strecke ändert (`ROADS`).

### Nach Runde 13: Teile der nahen Stufe im Budget pro Bild (09.12.2026)
Gemessen im selben Container, nacheinander, ohne andere Browser. `test/speicher.js 1` mit dem alten Stand (`1b81002`) als Argument zum Vergleich.

| | Runde 13 (`1b81002`) | neu |
| --- | --- | --- |
| CPU 1×, über 33 ms von 360 | 12, 13, 11, 6 (Mittel 10.5) | 13, 8, 12, 10, 15, 14, 8 (Mittel 11.4) |
| CPU 1×, längstes Bild | 50 bis 67 ms | 50 bis 67 ms |
| CPU 4×, Median | 16.7 ms (Schlussprüfung) | 16.7 ms, 95 % 66.7, 70 über 33 ms |
| Heap nach dem Zoom | 408 MB | 408 MB |
| Kacheln | höchstens 32 MB | 26 bis 29 MB |
| Alle Prozesse | 1177 MB (Schlussprüfung) | 1183 MB |

Ergebnis: kein messbarer Unterschied, die Streuung ist grösser als der Effekt. Der Container streut heute stärker als bei Block 1 (dort 1 und 4 von 360). Das Ziel von höchstens 10 von 360 Bildern erfüllt in diesem Container weder der alte noch der neue Stand sicher.

## Zoomen schneller und flüssiger (10.12.2026)
Klage: Zoomen ruckelt und geht zu langsam. Umbau in `doku/aenderungen.md` («Zoomen schneller und flüssiger»).

### Die 91.7 ms bei mittlerem Zoom: nicht echt
`MODE=lang CPU=4 node test/zoom_lang.js welt 4000` zeigte bei einer Zoomstufe 90 bis 100 ms pro Bild «in `drawStructures`», bei jedem Lauf auf einer anderen Stufe (einmal zz 3.78, einmal zz 1.51). Nachgeprüft mit einem Bild nach dem anderen, jedes mit `getImageData` fertig gemalt:
- JavaScript von `View.draw`: 2 bis 5 ms bei CPU 4× auf allen Stufen (2D und `&gl=1`). `drawStructuresSym` allein 0.2 bis 2.7 ms.
- Malen ohne Grafikkarte (Chrome malt das 2D-Bild headless auf dem Prozessor): 25 bis 49 ms pro Bild, einzelne Stapel bis 230 ms.
- Ursache der Spitze: Der Test zeichnete 30 Bilder hintereinander, ohne sie zu zeigen. Chrome sammelt die Zeichenbefehle und malt den ganzen Stapel, sobald er zu gross wird, in der Funktion, die gerade zeichnet. Im Browser wird jedes Bild gezeigt, der Stapel bleibt klein, und mit Grafikkarte malt sie. `test/zoom_lang.js` malt jetzt jedes Bild fertig und zeigt «malen» getrennt.
- Echt ist: Ohne WebGL (`?gl=0` oder ein Gerät ohne) kostet die grosse Karte der Erde als 2D-Bild beim Zoomen 10 bis 12 ms JavaScript pro Bild bei CPU 4× (`drawImage` der ganzen Karte, verkleinert und geglättet). Mit Grafikkarte entfällt das. Nicht geändert: Ohne Glätten flimmerte die Karte beim Hinauszoomen.

### Vorher und nachher: `node test/zoom_schnell.js` (Erde, 1000 Ticks, ohne Worker, Chrome headless)
Ein Klick = deltaY 100, alle Klicks für den ganzen Weg in 1 s hinein, 0.3 s Pause, 1 s hinaus. Vorher derselbe Test gegen `main` vom 10.12.2026. Bildabstand in ms (Mittel / 95 % / max), `View.draw` in ms (Mittel / 95 %). Der Punkt unter der Maus wandert in allen Läufen 0 px.

| Fall | vorher Bild | vorher draw | vorher erreicht | nachher Bild | nachher draw | nachher erreicht |
| --- | --- | --- | --- | --- | --- | --- |
| klassisch, CPU 1× | 16.7 / 16.7 / 16.8 | 5.5 / 11.0 | ×26.6 von ×98 | 16.7 / 16.7 / 16.8 | 4.3 / 9.5 | ×98 |
| klassisch, CPU 4× | 29.9 / 50.1 / 66.8 | 18.4 / 44.2 | ×26.6 | 23.5 / 50.0 / 66.7 | 12.5 / 34.7 | ×98 |
| Langes Spiel, CPU 1× | 16.7 / 16.8 / 16.8 | 5.2 / 10.2 | ×26.6 | 16.7 / 16.8 / 16.8 | 4.0 / 9.0 | ×98 |
| Langes Spiel, CPU 4× | 52.1 / 83.3 / 83.4 | 22.7 / 46.0 | ×26.6 | 40.4 / 66.7 / 83.3 | 15.3 / 36.2 | ×98 |
| Langes Spiel, CPU 4×, `&gl=1` | 62.3 / 83.3 / 83.4 | 6.4 / 13.2 | ×26.6 | 59.7 / 66.8 / 66.8 | 3.9 / 7.6 | ×98 |
| Pixel-Version, CPU 4× | 31.0 / 66.7 / 83.4 | 6.9 / 16.4 | ×26.6 | 35.9 / 83.4 / 116.6 | 7.9 / 27.1 | ×98 |

- Mit denselben 18 Klicks kam man vorher nur auf ×26.6 (zz 7.6), jetzt ganz nah (×98, zz 28) und ganz hinaus.
- `View.draw` braucht beim Zoomen 20 bis 40 % weniger, vor allem durch das leichte Bild (Namen, Ringe, Stufenzahlen). Wahrscheinlich, nicht einzeln gemessen: Schrift in jedem Bild in neuer Grösse muss der Browser jedes Mal neu rastern, das fällt weg.
- Bildabstand headless ohne Grafikkarte: vor allem das Malen auf dem Prozessor (siehe oben), mit `&gl=1` SwiftShader (Grafikkarte in Software). Mit echter Grafikkarte wahrscheinlich nahe 16.7 ms, nicht gemessen.
- Pixel-Version: Nachher geht derselbe Weg bis zu den nahen Stufen, die vorher gar nicht erreicht wurden. Dort entstehen neue Kacheln, daher die Spitze von 117 ms. Kein Vergleich auf gleicher Strecke; die Sperre nach dem Zoomen (`settleMs` am gewünschten Zoom, Runde 13) gilt während des Gleitens weiter.

## Runde 15: Stadt gründen und ausbauen ohne Ruckeln (11.12.2026)
Messung mit `node test/stadtruckeln.js [cpu] [zoom]` (Erde, Pixel-Version, Spiel angehalten, eine eigene Stadt auf freiem Land, Chrome headless). Pro Fall sechs Aktionen (Stadt setzen, Ausbau auf Stufe 3, 5, 7, 9 und 30), nach jeder Aktion 149 Bilder, zusammen 894 Bilder. Zoom «Spiel» (cam.z 12) und «nah» (cam.z 60). Vorher = `main` vor der Runde (Worktree, gleich gebaut), nachher = dieser Stand nach der Nachbesserung (Code vorgewärmt, siehe unten). Mehrere Läufe getrennt durch «;».

| Fall | vorher über 33 ms | vorher längstes Bild | vorher Kacheln neu pro Aktion | nachher über 33 ms | nachher längstes Bild | nachher Kacheln neu | Stadtbild bauen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CPU 1×, Spiel | 0 | 33.3 ms | 2 | 0 | 16.8 ms | 0 | 2 bis 6 ms |
| CPU 1×, nah | 1 | 33.4 ms | 2 | 0 | 16.8 ms | 0 | 2 bis 19 ms |
| CPU 4×, Spiel | 10; 22; 13 (Prüfer) | 50.1 ms | 2 | 0; 1 | 33.4 ms | 0 | 10 bis 29 ms |
| CPU 4×, nah | 7 | 50.1 ms | 2 | 0; 1 | 33.4 ms | 0 | 11 bis 31 ms |

- Echt: Gründen und Ausbauen bauen keine Kachel mehr neu (vorher 2 pro Aktion, auf jeder Zoomstufe, im Kachel-Worker und danach Hochladen auf die Grafikkarte). Bei CPU 4× gehen die Bilder über 33 ms von 7 bis 22 auf 0 bis 1 von 894 zurück, das längste Bild von 50 auf 33 ms.
- Erster Stand (vor der Prüfung): CPU 4×, Spiel 1 bis 3 von 894, aber einzelne Bilder bis 117 ms (Prüfer) und `View.draw` bis 92 ms, immer beim ersten Bild einer neuen Stufe. Ursache: Das Stadtbild kostet mit warmem Code 1 bis 4 ms (Node), beim ersten Mal ein Vielfaches (JIT, kalter Code, Müllabfuhr). Nachbesserung: Die Seite baut nach dem Laden in ruhigen Momenten (`requestIdleCallback`) neun Stadtbilder aller Typen und wirft sie weg (`src/06f_pixdraw.js`). Danach kostet das Bauen bei CPU 4× noch 10 bis 31 ms (Spalte «Stadtbild bauen», gemessen in `stadtruckeln.js` um `G.PixArt.city`).
- Was bleibt: Ein neues Stadtbild kostet bei CPU 4× bis etwa 30 ms in einem Bild, einmal pro Stadt und Stufe. Wahrscheinlich gut genug. Möglich wäre, es in einem Worker zu bauen.
- Den Typ der Stadt (Kreis mit Radius 6 und 18 Feldern über das gemalte Bild) rechnet der Kachel-Worker. Auf der Seite hätte das 40 bis 100 ms gekostet, also selbst geruckelt.
- Ohne Aktion (Ruhe) 0 Bilder über 33 ms in allen Fällen; die Streuung des Containers bleibt (siehe «Runde 13»).
