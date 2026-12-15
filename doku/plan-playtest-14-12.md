# Plan: Playtest-Rückmeldung 14.12.2026 (Langes Spiel / Pixel-Version)

Abgeglichen mit `main` (Stand Commit 7e6a5f9, 14.12.2026, 19:13).

Regeln aus `CLAUDE.md` gelten:
- Nur `src/` ändern, dann `python3 tools/build.py` laufen lassen.
- Jede sichtbare Änderung bekommt eine Szene in `G.NEUES`.
- `node test/schnell.js` muss durchlaufen.
- Bei Änderungen an der Simulation müssen `det.js` und `posture.js` weiter laufen.
- Bewusste Abweichungen von OpenFront in `doku/openfront-abgleich.md` eintragen, Änderungen in `doku/aenderungen.md`.

**Pro Phase eine Sitzung.** Nach jeder Phase wird gespielt, erst dann geht es weiter.

---

## Phase 1: Ping-Pong-Bug (ganzes Reich fällt in unter einer Sekunde)

**Beobachtung (mehrfach):**
- A hat «halb Europa» und mehrere Millionen Truppen.
- B greift mit ca. 90 bis 1000 Truppen an und hat in unter einer Sekunde **alles** von A.
- Kurz danach greift C an, der vorher nichts damit zu tun hatte, und hat wieder **alles**.

**Verdacht aus dem Code** (`src/03_game.js`, Abschnitt «cut-off pockets»):
- `removeClusters` → `capturePocket` übergibt einen abgeschnittenen Teil (oder mit `enclosed` den ganzen Hauptkörper) **auf einen Schlag** per Flutfüllung. Ist das der ganze Rest des Reichs, gibt es auch noch `loot`.
- Wer das Stück bekommt, entscheidet **der aktive Angriff mit den meisten Truppen** auf diesen Spieler. Es zählt nicht, wer das Stück eingekesselt hat. So kann ein Unbeteiligter C alles bekommen, nur weil er gerade angreift.
- In «Feste Grenzen» ist `kessel` aus: Kessel fallen sofort, und der Hauptkörper wird bei `enclosed` ebenfalls verschenkt. In «Grenzland» halten Kessel 30 s (`G.KESSEL`).
- Entscheid vom 24.11.: Frisch erobertes, leeres Land bleibt leicht einnehmbar, ohne Untergrenze bei der Dichte. Zusammen mit «Truppen eines Angriffs aus dem ganzen Land» kann das ein riesiges, dünnes Reich sehr schnell kippen lassen.

**Auftrag:**
1. Zuerst nur **reproduzieren und belegen**, noch nichts ändern. Ein Szenario in `test/kampf.js` oder einen neuen Test bauen: grosses Reich, kleiner Angreifer, dann ein Dritter. Herausfinden, ob es `capturePocket` / `enclosed` ist, die Eroberung in `tickAttack` oder etwas anderes. Mit welchem Kampfsystem wurde gespielt?
2. Ursache melden und mit mir den Fix wählen. Mögliche Fixes:
   - Beim Kessel bekommt nur, wer **angrenzt und einkesselt**, das Stück, nicht der grösste Angreifer.
   - Grosse Kessel fallen nicht auf einmal, sondern Stück für Stück.
   - Der Hauptkörper wird nie verschenkt, auch nicht in «Feste Grenzen».
3. Fertig, wenn das Szenario kein Ping-Pong mehr zeigt und `det.js` (beide Systeme) und `posture.js` grün sind.

### Befund (15.12.2026)

Test: `node test/pingpong.js` (ganze Spiele) und `node test/pingpong.js szene` (der Fall von Hand). `src/` ist unverändert.

**Ursache: leere Zellen kosten nichts.** Es liegt weder an `capturePocket` noch an `enclosed`, sondern an der Eroberung in `tickAttack`. Zeit und Preis eines Felds wachsen mit der Dichte der Zelle: `tileTime` mit `dk^0.7`, `tileLoss` mit `dk^0.3`. Dabei ist `dk` die Dichte im Verhältnis zum Schnitt des Reichs (`postDens`). In einer leeren Zelle ist `dk = 0`. Dann kostet das Feld **keine Zeit und keine Truppen**, und der Verteidiger verliert dort auch nichts (`postTake` mit `dk^0.5`). Ein Angriff mit beliebig wenigen Truppen läuft so in **einem Tick** durch alles zusammenhängende leere Land. Bremsen kann ihn nur die Sicherung `guard` mit 100 000 Feldern.

Leere Zellen gibt es viele:
- Jede neu eroberte Zelle beginnt leer (`postGain`, «new ground starts empty»).
- Sie bleiben leer, wenn ein Mensch die Truppen mit dem Netz an eine Front zieht.

Ein grosses, schnell gewachsenes Reich besteht darum grösstenteils aus leeren Zellen. Das erklärt auch den Ping-Pong: Was B gerade genommen hat, ist wieder leer, und C nimmt es mit ebenso wenig.

**Szenario** (`szene`, Welt, Langes Spiel): A hat 20 000 Felder und 2 Mio. Truppen, B und C haben je 200K Truppen daheim, angegriffen wird mit je 1000.

| Stand von A | B nimmt von A in 1 s | vom Angriff übrig | C nimmt von B in 1 s |
| --- | --- | --- | --- |
| gleichmässig | 2 | 863 | 0 |
| West-Hälfte frisch erobert (leer) | 5 648 | 666 | 0 (grenzt nicht an) |
| alle Truppen an einer Front | **14 110** | 572 | **3 228** |

Beide Kampfsysteme zeigen genau dasselbe. Dazu kommen in «Feste Grenzen» noch Kessel (213 Felder).

**Ganze Spiele** (Europa, Langes Spiel, 60 Bots, nur Nationen, je 3 Seeds, 25 min). Gezählt sind die Fälle, in denen ein Reich ab 3000 Feldern in 1 s mindestens 40 % verliert:

| Kampfsystem | Fälle | Felder per Angriff | davon in leeren Zellen (`dk < 0.01`) | per Kessel |
| --- | --- | --- | --- | --- |
| Grenzland | 14 | 47 529 | 26 861 | 0 |
| Feste Grenzen | 8 | 8 305 | 688 | 7 008 |

- Beispiel Grenzland, Seed 103: Grossbritannien hat 26 294 Felder und 905K Truppen und verliert in 1 s **10 524 Felder** an einen Angriff von Lettland mit 173K. 10 102 davon lagen in leeren Zellen.
- Dass ein unbeteiligter Dritter einen Kessel bekommt, nur weil er gerade am meisten Truppen im Angriff hat, kam in den Läufen nicht vor. Der Kessel ging immer an den, der auch angriff.
- Dass der Hauptkörper verschenkt wird (`enclosed`), kam ebenfalls nicht vor.

**Kampfsystem beim Playtest:** Das lässt sich aus dem Code nicht sagen. Standard ist «Grenzland». Die Ursache wirkt aber in beiden Systemen gleich.

**Versuch, nur im Test** (Untergrenze `dk` ≥ x in `tileTime` und `tileLoss`, eingehängt von aussen):
- Szene: Schon bei x = 0.1 gibt es keinen Ping-Pong mehr (0 von 6). B nimmt in 10 s 30 statt 14 116 Felder. Bei 0.25 sind es 22, bei 0.5 sind es 16.
- Ganze Spiele, x = 0.1, Grenzland: 3 statt 14 Fälle (5 062 statt 47 529 Felder). Feste Grenzen: 9 Fälle, alle mit 4- bis 25-facher Übermacht. Das ist Tempo (Phase 2), kein Ping-Pong.
- `kampf.js`: Eine Prüfung schlägt an. Bei «Dichte: 60K gegen 30K, alles an der Grenze» verliert der Verteidiger 82 % statt 100 % («der dichte Verteidiger verliert nicht mehr»). Das leere Hinterland ist dann nicht mehr gratis. Alle anderen Szenarien bleiben wie erwartet.

**Mögliche Fixes:**
1. **Untergrenze für die Dichte im Kampf**, z. B. `dk` mindestens 0.1 bis 0.25 in `tileTime` und `tileLoss`. Leeres Land bleibt deutlich leichter (bei 0.1: 5-mal schneller, halber Preis), ist aber nicht mehr gratis. Das ändert den Entscheid vom 24.11. («ohne Untergrenze»). Offen: in beiden Kampfsystemen oder nur im Langen Spiel?
2. **Tempogrenze statt Preis:** Ein Angriff nimmt leeres Land eines Reichs nie schneller als neutrales Land. Das wurde noch nicht gemessen.
3. **Neues Land nicht ganz leer** (`postGain`): Davon rate ich ab, denn damit stünden Truppen sofort an Orten, an die sie nicht marschiert sind.
4. **Kessel** (die Vorschläge oben): Sie beheben den Ping-Pong nicht. Sie betreffen nur «Feste Grenzen», dort aber einen grossen Teil der Felder, und könnten getrennt folgen.

### Umgesetzt (15.12.2026, Szene 195)
Fix 1 mit **0.05 statt 0.1** (`G.COMBAT.densMin`), in beiden Kampfsystemen und allen Modi. Gegen den Ping-Pong wirken beide Werte gleich: Szene 0 von 6, ganze Spiele Grenzland 14 → 3, Feste Grenzen 8 → 4. Mit 0.1 behielte aber ein Verteidiger, der alles an die Grenze stellt, ein Drittel mehr Truppen als einer, der gleichmässig steht. Dann gäbe die Dichte Stärke, und `kampf.js` schlägt an. Mit 0.05 bleibt alles grün. Leeres Land ist etwa 8-mal schneller und 2.5-mal billiger zu nehmen als ein Feld mit Durchschnitt. Auch mit Angriffen von 10K und 100K gibt es in der Szene keinen Ping-Pong. Einzelheiten in `doku/aenderungen.md`.

Geprüft in allen Modi (Langes Spiel und klassisch, Europa und Welt, beide Kampfsysteme): Ping-Pong im Sinn von «der Sieger verliert das Stück innert 1 s wieder an einen Dritten» noch 2 statt 9 Fälle, beide mit Angriffen von über einer Million.

Offen: die Kessel (Fix 4) und, ob die Fälle mit grosser Übermacht zu schnell sind. Das gehört zu Phase 2.

## Phase 2: Balancing

- **Angriffe langsamer:** Über `G.PACE` bzw. `G.groundSpeed` im Langen Spiel. Vorher und nachher mit `node test/kampf.js` messen und die Zahlen melden.
- **Land bringt kaum Truppen:** Das Lange Spiel rechnet mit `langMax` (`src/04c_lang.js`): `tiles^tileExp × tileK`. Besetztes Land zählt schon weniger (`occShare`). Ziel: Den Anteil der Fläche an den maximalen Truppen deutlich senken, Städte und Forschung zählen mehr. Die 40-Minuten-Runde aus `test/sim.js` vorher und nachher vergleichen.
- **Spieler angreifen erst nach erster Forschung:** neu. Vorher darf man nur neutrales Land, Bots und Wildnis nehmen. Gesperrt in `attack` mit einer klaren Meldung im UI, z. B. «Zuerst eine Uni bauen und X erforschen». Achtung: Eine Uni gibt es erst in einer Stadt ab Stufe 5 (`uniLevel`). Prüfen, ob das zu spät kommt. Auch Nationen (`05_ai.js`) müssen sich daran halten.
- **Bleibt:** Verteidigungsposten werden bei einer Übernahme zerstört. Der Abstand zwischen Gebäuden bleibt. Der Radius der Flugabwehr ist am Anfang klein und wächst über Forschung und Upgrades.

## Phase 3: Auswahl «Nebel an / aus» in der Pixel-Version

**Entscheid (15.12.2026):** In «Langes Spiel – Pixel» kann man vor dem Spiel wählen, ob mit Nebel oder ohne.

**Stand im Code:**
- Der Nebel ist in der Pixel-Version eigentlich schon drin. `fogScan` läuft, weil `isLang()` auch für `pixel` gilt, und `overlay` in `src/06h_pixmap.js` zeichnet ihn.
- Der Schleier hat aber nur etwa **12 %** Deckkraft (`fa = 32`). Darum sieht man ihn im Spiel praktisch nicht.
- Seit dem 30.11. liegen Städte, Fabriken und Häfen ausserdem immer über dem Nebel. Darum wirkt es, als gäbe es keinen Nebel.
- Zuerst kurz prüfen, ob `fogHides` und `G.troopsSeen` in der Pixel-Version wirklich greifen. Sonst ist es ein Fehler, und der wird zuerst behoben.

**Fehler zuerst beheben: Rausgezoomt ist der Nebel weg** (Meldung vom 15.12.2026)
- Ursache im Code: Ab der Stufe «weit» (`plainLv: 2` in `G.PIX_STYLE`, `src/06c_pixel.js`) zeigt die Pixel-Version die Karte des normalen Spiels (`floorOf` und `FAR` in `src/06j_pixworld.js`).
- Den Nebel zeichnen in der Pixel-Version aber nur die Kacheln der Landschaft (`overlay`). Die normale Karte bekommt keinen, denn `src/06_view.js` (um Zeile 1052) ruft `drawFog` nur auf, wenn `!G.PixWorld`. Darum ist rausgezoomt alles offen.
- Ausserdem: Auch in einem Loch, solange eine Kachel noch lädt, steht die normale Karte ohne Nebel.
- Fix: Wo die normale Karte steht (Stufe weit und darüber, Löcher, Überblendung), den Nebel darüber zeichnen, mit `drawFog` oder `fogCv`. Er soll gleich aussehen wie der Schleier der Kacheln, damit beim Zoomen nichts springt.
- Prüfen mit `node test/pixshot.js` (weit/mittel/nah) und `node test/zoom_schnell.js`.

**Auftrag:**
1. **Neue Option «Nebel»** auf dem Startbildschirm, nur wenn «Langes Spiel – Pixel» gewählt ist (`src/07_ui.js`). Sie wird im Browser gespeichert (`cfg.fog`) und als `opts.fog` ins Spiel gegeben. Im Mehrspieler gilt die Wahl des Hosts.
2. **Nebel aus:**
   - `fogScan` setzt `FOG = null` und `fogGrid = null`. Damit gibt es keinen Schleier, `fogHides` gibt `false`, und man sieht die Truppen genau.
   - Der Nebel ist nur Anzeige. Darum bleibt die Simulation gleich, und `det.js` muss unverändert bleiben.
3. **Nebel an:**
   - Den Schleier so stark machen, dass man ihn klar sieht. Den Wert mit Bildern weit/mittel/nah festlegen (`node test/pixshot.js`) und die Stilregeln in `doku/stil.md` einhalten.
   - Offen für Schwanasa: Sollen zivile Gebäude (Städte, Fabriken, Häfen) im Nebel versteckt sein? Und darf man Bomben auf Ziele im Nebel schicken?
4. Das normale Lange Spiel, die Rohstoff-Version und das klassische Spiel bleiben unverändert (`node test/pixgleich.js`).
5. Eine Szene in «Änderungen» anlegen und `doku/langes-spiel.md` und `doku/aenderungen.md` nachführen.

## Phase 4: HUD und Bedienung

**Stand:** Die Hotbar (`#hotbar`) gibt es schon, aber links (`left: 448px`). In der Pixel-Version ist die Bedienung absichtlich auf `zoom: 0.8` verkleinert (`src/template.html`, früherer Wunsch «Bedienung kleiner»).

**Auftrag:**
- Die UI-Grösse einstellbar machen: Plus und Minus im Spiel, im Browser gespeichert (`cfg`). Den Standard wieder auf 1.0 setzen.
- Die Hotbar mit den Gebäuden, Flugzeugen usw. gross unten in die Mitte setzen. Die Reihenfolge aus dem Wunsch vom 24.11. bleibt: Zahlen zuerst, Spezielles rechts.
- Jedes Symbol mit Namen anschreiben, z. B. «Flugplatz» oder «Bomber». Mit `node test/ui.js` und `node test/pinsel.js` prüfen.

## Phase 5: Uni und Forschung

**Stand:** Der Uni-Knopf öffnet zuerst die Liste «Unis» (`showUnis`, die Tabelle) und nicht den Baum. Das «Level 45» ist in Wahrheit **«ab Minute 45»** (Stufe 5, `tierFrom`). Bei Entweder-oder-Paaren (`or`) kann eine Seite in einer früheren Stufe liegen als die andere.

**Auftrag:**
- Ein Klick auf «Uni» öffnet direkt den Forschungsbaum. Die Uni-Liste wird nur ein Knopf darin.
- Gesperrte Felder anschreiben, z. B. «öffnet in 12:30 (Minute 45)» statt einer Zahl, die nach Level aussieht.
- Bei Entweder-oder-Paaren klar zeigen: «Du wählst eins von beiden, B kommt erst ab Minute X».
- Hinweis: `doku/forschung-entwurf.md` (Punkte statt Unis) ist noch offen. Nicht hier mischen.

## Phase 6: Grafik (nur Pixel-Version)

**Stand:**
- Nah ist keine Flächenfarbe da, nur die Grenzlinie und ein Band von 3 Kunstpixeln.
- Seit heute wird das **eigene Land nie eingefärbt** (Szene 189). Darum erkennt man eigene Inseln nicht.
- Der Zoom von grob zu fein ist seit heute neu (Szene 190).

**Auftrag:**
- **Eigene Inseln** und kleine eigene Stücke klar markieren, z. B. mit kräftigem Rand oder Tönung nur bei kleinen Stücken. Mit Szene 189 abstimmen, weil dort das eigene Land bewusst nicht eingefärbt wird.
- **Grenzen nah** kräftiger machen (`overlay` in `src/06h_pixmap.js`, `bandA`).
- **Zoom-Übergang:** Nach Szene 190 noch einmal auf dem iPhone testen. Was dann noch springt, mit `node test/zoom_schnell.js` und `test/pixshot.js` (weit/mittel/nah) belegen und weich überblenden.

---

**Reihenfolge:**
1. Bug
2. Balancing
3. Nebel
4. HUD
5. Forschung
6. Grafik

Phase 3 und Phase 6 brauchen zuerst einen Entscheid von mir.
