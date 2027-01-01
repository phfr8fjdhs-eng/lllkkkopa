# Plan 11: Runde vom 1.1.2027 (nur «Rework»)

Auftrag von Lenno, Branch `claude/optimistic-newton-71fjwh`, ausgehend von main (bis Szene 374). Nicht auf main, bis Lenno es sagt, kein Pull Request. Ein Paket nach dem anderen: bauen, betroffene Tests, Bilder ansehen, committen, pushen. Ganze Partien und Videos nur am Schluss.

## Stand
| Paket | Stand |
| --- | --- |
| 1 Ruckeln | gebaut |
| 2 Animationen | gebaut, Szene 375 |
| 3 Bomber, Luftabwehr, Radar | gebaut, Szene 376 |
| 4 Schiffe und Upgrades | gebaut, Szene 377 |
| 5 Interface cleaner | gebaut, Szene 378. Der Flugplatz bleibt in der Bauleiste bei den Flugzeugen: bei den Gebäuden sind alle neun Tasten belegt |
| 6 Wirtschaft | gebaut, Szene 379. Regeln und Zahlen in `welt.md`, «Lieferungen» |
| Schluss: alle Tests, wenige ganze Partien, Bilder, Datei | offen |

## Auftrag
Regeln: Alles nur im Rework-Modus, ohne den Schalter bleibt das Spiel genau wie jetzt. Kleine Fragen selber entscheiden und hier aufschreiben. Einfacher als Hearts of Iron, Vorbild ist die echte Welt.

**Paket 1: Ruckeln**
- Messen, warum es ruckelt. Die 3 grössten Ursachen auf der CPU aufschreiben, dann beheben.
- Frage: Was wirft die B-21 ab, und macht das wirklich etwas kaputt?

**Paket 2: Animationen** (sehr, sehr wichtig, auch ganz nah hineingezoomt)
- Raketen kommen immer genau aus dem Jet, Schiff, U-Boot oder der Flugabwehr und verschwinden nicht plötzlich.
- Jets teleportieren nicht, fliegen sauber und landen sauber, vor allem auf dem Träger (jetzt drehen sie dort 2 Runden).
- Schatten und Abschussort beim U-Boot stimmen nicht.
- Laser und alle Treffer passen zeitlich genau zu dem, was getroffen wird. Nur weglassen, wenn es wegen der Leistung nicht geht, dann sagen.
- Der Start der Atombombe aus dem Silo sieht nicht clean aus, neu machen.
- Fallende Bomben sehen gut aus, so lassen. Die Explosion ist schlecht, neu machen.

**Paket 3: Bomber, Luftabwehr, Radar**
- Bomben der B-21 sehen aus wie Streubomben. Es sollen fette Bomben sein: Explosion wie ein guter Marschflugkörper oder grösser, aber keine Atombombe, und sie zerstören das Ziel.
- Tarnbomber haben ein Ziel. Normale Bomber haben mehrere Ziele, direkt wenn man «bombardieren» wählt, und werfen beim Durchfliegen ab.
- Radius der Luftabwehr überall etwas kleiner. Nicht alles soll geschützt sein: Abwehr mit Cruise Missiles ausschalten, dann mit normalen Bombern Flächen und Truppen treffen. Tarnbomber braucht es nur für wichtige Ziele tief im Land.
- Was direkt über eine Abwehr fliegt, wird besser abgefangen. Die Aufteilung bleibt: tiefe Abwehr (Cruise Missiles, Warthogs), Raketenabwehr, Flugabwehr.
- Radar muss sich lohnen: Feindliche Flugzeuge sieht man nur, wenn man sie ortet, Tarnbomber noch viel schwerer. Was man nicht sieht, auch nicht zeichnen.
- Radarschiff wird jetzt sofort gefunden und zerstört: Es soll selber erst aus kleinerer Nähe sichtbar sein, sonst grösseres Radar.
- Reichweite und Grösse der Flugzeuge nochmals mit der echten Welt vergleichen, eine wirkt riesig.
- Warthog bekommt eine zweite Stufe oder neue Variante mit etwas grösserem Radius.
- Keile gehen wieder, sollen aber nur für kurze Ziele sein: Höchstlänge kürzer.

**Paket 4: Schiffe und Upgrades**
- Klick auf ein Schiff öffnet direkt sein eigenes Menü, passend zum Schiff. Beim Träger sofort alle Flugzeuge, die man aussenden kann. Beim U-Boot die Ziele und die Wahl kapern, Torpedo oder Raketen.
- Höhere Stufen bringen immer mehr: Reichweite, Radar und Radius zum Erkennen wachsen mit, auch bei Zerstörern und Kriegsschiffen. Die Stufe sieht man dem Schiff an. Die Schiffe bleiben so gross wie jetzt.
- Beim Upgraden zeigt das Shop-Fenster rechts eine Grafik oder kleine Karte mit dem Radius vorher und nachher, statt Text. Man muss sofort sehen, ob sich das Geld lohnt.

**Paket 5: Interface viel cleaner**
- Alle erklärenden Sätze raus, überall. Kurze Zahlen, Symbole und Knöpfe.
- Alle Fenster gleich gross und im gleichen Stil.
- Oben nur noch Wirtschaft. Truppen links: Draufklicken zeigt Bevölkerung und Krieg zusammen.
- Diplomatie (Frieden anbieten, Handeln, Schicken, Druck machen, Sanktionen) komplett aufräumen.
- So lassen: Hotbar, Anzeige oben links, Finanzen, Hangar. Güter, Armee und Krieg sind im Grossen okay. Der Flugplatz bei den Flugzeugen stört etwas, nur ändern, wenn es eine gute Lösung gibt.

**Paket 6: Wirtschaft**
- Öl muss so wichtig sein wie in echt. Neu Computerchips, noch wertvoller als Öl. Stahl ist das Normale: Davon macht man selber etwas, dazu etwas Gold.
- Öl und Stahl gibt es an weniger Orten, auf dem Weltmarkt sind sie viel billiger.
- Man sieht klar: was ich habe, was ich verbrauche, was fehlt und woher andere es beziehen.
- Echte Routen auf der Karte: Lieferungen kommen mit dem Schiff an, und man kann sie kapern.
- Das Finanzsystem passen wir später an, hier nur, was dafür nötig ist.

**Schluss:** Alle Tests und wenige ganze Testpartien (Ziel 80 bis 90 Minuten), Bilder, spielbare Datei. Ehrlich auflisten, was fertig ist, was wackelt und was fehlt.

**Hinweise zu Paket 2 und 3** (aus dem Code gelesen, vor dem Bauen im Spiel nachstellen)
- Runden am Träger: `homeward()` in `04m_luft.js` setzt `sx, sy, dx, dy, dist` neu, sobald der Träger fährt. `F.plane` in `06q_flug.js` plant dann den ganzen Bogen neu.
- Treffer neben dem Ziel: Kanone, Laser (fx `burst`) und `pop` nehmen die Position der Simulation, gezeigt wird das Ziel aber mit Bogen und Höhe. Vorschlag: Id des Ziels mitgeben, zuletzt gezeigte Stelle nehmen.
- Laser verzögert: Ziel verschwindet sofort, Strahl läuft 1150 ms weiter. Vorschlag: Ziel kurz weiterfliegen lassen, dann explodieren.
- Abwehrraketen verschwinden: `drawInterceptor` zielt auf den Punkt der Simulation. Ist das Ziel weg, wird die Rakete ohne Effekt entfernt (`tickSamMissile` in `04_units.js`).
- B-21: Schaden ist gross (25 Stufen, daneben die Hälfte). Nur das Bild passt nicht (`R.bombs` in `06m_real.js`).

## Nachträge von Lenno (1.1.2027, während der Arbeit)
- **Explosionen bleiben, wie sie waren.** Eine neue, gefilmte Fassung war gebaut und ist wieder ganz heraus. Auch die Grafik der Treffer der Flugabwehr bleibt.
- Komisch waren nur die **Krater der kleinen Bomben** (Bomber, Marschflugkörper, Kurzstrecken). Jetzt: kein Loch mehr, nur ein flacher Russfleck, der verblasst. Auf einem Gebäude bleibt nur die Ruine.
- **Atomrakete am Silo:** Start und Rakete selbst neu gemalt.
- **Flugabwehr:** Ort und Zeit waren falsch, die Rakete traf ihr Ziel oft gar nicht. Behoben, gemessen mit `test/trefferort.js`.

## Entscheide und Messungen
### Paket 1: die 3 grössten Ursachen auf der CPU
Erde, 118 Reiche, Startwert 5, Minute 25 (`test/land.js`), und die Seite bei Minute 45 (`test/haenger.js`, ohne Grafikkarte).
1. **Flugabwehr:** Jede Stellung prüfte in jedem Tick jede Rakete und jedes Flugzeug der Welt (21 von 67 ms). Jetzt schliesst ein Kasten um den restlichen Weg fast alle vorher aus: 2 ms, gleiches Ergebnis.
2. **Schienen und Züge:** Alle Schienen der Welt wurden in einem Tick neu gerechnet, das gab die Hänger (142 von 209 ms in den längsten Ticks). Jetzt wird nur Nötiges geprüft, ab 60 Fabriken reihum ein Viertel, und Lieferungen verteilen sich auf zehn Ticks.
3. **Zeichnen:** Die Seite ging pro Bild sechsmal durch alle 6000 Einheiten, auch durch die Gebäude, und fragte zuerst den Nebel. Jetzt gibt es eine Liste der beweglichen pro Tick, und gefragt wird nur, was im Bild liegt.

Die ersten beiden Schritte änderten keine Zahl: 24 Minuten alt gegen neu, Prüfsumme jede Minute gleich. Reihum rechnen (ab 60 Fabriken) verschiebt neue Schienen um bis zu zwei Sekunden, nur mit «Rework».

Die weichen Grenzen von weit weg (`softRun`) standen auch oben in der Messung, laufen aber nur auf Geräten ohne Grafikkarte.

### Was wirft die B-21 ab, und zerstört sie etwas?
Lenkbomben, keine Atombombe. Sie nimmt dem Ziel 25 Stufen (31 mit der letzten Forschung), im Umkreis die Hälfte. Es gab aber einen Fehler: Ein Gebäude, das **alle** Stufen verlor, war nur eine Minute ausser Betrieb und stand dann wieder voll da. Jetzt ist es weg. Städte behalten eine Stufe.

### Paket 2
- Der Laser brennt 0.36 s auf dem Ziel, eine Kanone braucht 0.4 s. So lange fliegt das Ziel sichtbar weiter, erst dann stürzt es ab. In der Simulation ist es schon weg, am Ergebnis ändert das nichts.
- Abwehrraketen zielen auf den Punkt, an dem man das Ziel sieht. Ist das Ziel vorher weg, fliegen sie kurz weiter und sprengen sich selbst.

### Paket 3
- Zahlen und Regeln: `doku/welt.md`, «Bomber und Ortung».
- **Krater** gibt es nicht mehr (Lenno, 1.1.2027: «die passen nicht rein», «ich will nicht, dass die Grafikkarte belastet wird»). Ein flacher Fleck, ein Bild für alle Einschläge. Gemessen mit `test/bombenlast.js`, 15 Einschläge pro Sekunde, ohne Grafikkarte: vorher 26 Bilder pro Sekunde, jetzt 33. Ohne die Atompilze darin 51 von 55. Die Atompilze selbst sind unverändert und bleiben das Teure.
- Kanonen treffen A-10 etwas seltener, weil ihr Kreis kleiner ist (5 statt mindestens 6 von 12 im Test). Die Testgrenze ist darum 4.


### Paket 6
- «Öl und Stahl viel billiger»: üblicher Preis die Hälfte. Damit ein Ölfeld trotzdem lohnt, bringt es 2,2-mal so viel.
- «Davon macht man selber etwas, dazu etwas Gold»: Jede Fabrik ohne Gebiet macht neben ihren Gütern 15 % Stahl. Schiffe kosten wieder Stahl, im Lager liegen am Anfang 30 Mio.
- Eine Lieferung braucht auf der Erde im Mittel 23 s, neun von zehn sind in 79 s da (93 Nationen, Minute 4).
- Was zwei andere Länder untereinander handeln, geht weiter ohne Schiff hinüber (wie seit dem 28.12.2026), ausser ein Mensch ist im Krieg mit einem davon. Sonst führen Hunderte Schiffe, die niemand braucht.
- Öl reicht jetzt auch in den Krieg an Land: Ohne Öl dauern Angriffe 30 % länger.

### Schluss
- **Länge:** Startwert 7 endet nach 79 min, mit dem Stand vor Paket 6 nach 80 min (Ziel 80 bis 90).
- **Ohne Rework gleich:** sechs Partien mit demselben Befehl, `main` gegen diesen Stand, jede Prüfsumme gleich; `test/pixgleich.js` zeigt dieselben Bilder.
- **Preise in der Partie:** Öl 0,35 bis 0,6 (vorher 1,1 bis 2), Stahl 0,3 (vorher 0,8 bis 1,1), Chips 1,5 bis 2,2.
- `test/flackern.js` meldet «Gebäude zittern», auf `main` auch: ohne Grafikkarte kommen zu wenige Bilder zusammen, gemessen ist die Bewegung 0.
- Ölwarnung: kam nur mit Schiffen oder Flugzeugen, jetzt immer.
- Nicht geprüft: echte Grafikkarte, echtes Handy.
