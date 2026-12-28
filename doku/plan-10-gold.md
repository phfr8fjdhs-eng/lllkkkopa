# Plan 10: dreimal so viel Gold, teure Truppen, ohne Panzer und Technik (nur «Rework»)

Auftrag von Blackout, 29.12.2026. **Nichts davon ist gebaut.** Zahlen gemessen mit `test/land.js` auf `37cf160`, Erde, 45 Minuten.

## Seine Worte
- «Vergleich das mit dem früherigen Gold … ob das nur raufskaliert wurde … oder ob da verschiedene Preise durch entstehen.»
- «Man sollte jetzt sicher doppelt, wenn nicht dreimal so viel Gold verdienen mit allem … mach sie gerade 3-mal so viel, dass man richtig viel kaufen kann am Anfang auch.» Die grossen Zahlen («3 Millionen, für das 50») gefallen ihm und bleiben.
- «Viel mehr Truppen kosten viel mehr.»
- «Nimm den Panzer raus. Der Panzer ist unnötig.»
- «Dann nimmst du die Technik raus … dass du das einfach bauen kannst und nicht irgendwie da kaufen musst.»

## Befund: Es wurde nicht nur hochskaliert
Einnahmen sind 33- bis 36-mal so hoch wie im alten System (`?rework=0`), die Preise aber 6- bis 3000-mal.

| Was | Alt | Neu | Mal |
| --- | --- | --- | --- |
| Grundeinkommen pro Minute | 90 000 | 3 Mio. | 33 |
| Stadtstufe pro Minute | 50 000 | 1,8 Mio. | 36 |
| 1. Stufe Stadt, Fabrik, Hafen | 125 000 | 4,5 Mio. | 36 |
| 20. Stufe | 2,5 Mio. | 15 Mio. | 6 |
| Startgold | 250 000 | 5 Mio. | 20 |
| Flugabwehr | 1,2 Mio. | 40 Mio. | 33 |
| Flugplatz | 1,5 Mio. | 60 Mio. | 40 |
| Raketensilo | 3 Mio. | 200 Mio. | 67 |
| Atombombe | 9 Mio. | 2 Mrd. | 222 |
| Zerstörer | 325 000 | 100 Mio. | 308 |
| Raketenabwehr | 1,8 Mio. | 800 Mio. | 444 |
| Flugzeugträger | 500 000 | 1,5 Mrd. | 3000 |

So lange spart ein Land mit 10 Stadtstufen (nur Grundeinkommen und Städte):

| Ziel | Alt | Heute | Mit diesem Plan |
| --- | --- | --- | --- |
| Zerstörer | 0,6 min | 4,8 min | 1,6 min |
| Flugplatz | 2,5 min | 2,9 min | 1,0 min |
| Flugabwehr | 2,0 min | 1,9 min | 0,6 min |
| Raketensilo | 5 min | 10 min | 3,2 min |
| Raketenabwehr | 3 min | 38 min | 4 min (neuer Preis) |
| Flugzeugträger | 0,8 min | 71 min | 8 min (neuer Preis) |
| Atombombe | 15 min | 95 min | 16 min (neuer Preis) |

## Schritt 1: dreimal so viel Gold
**Nicht einfach die Einnahmen mal 3.** Gemessen: Das mehr verdiente Gold kauft mehr Fabriken, die wieder mehr bringen. In Minute 10 sind es 13-mal so viel, in Minute 20 38-mal. Die Partie läuft davon.

**Darum steigen auch die Preise mit, die das Wachstum treiben, und nur sie.** Gemessen mit Startwert 5 und 7:

| Minute | Heute, mittleres Land | Mit dem Plan | Mal |
| --- | --- | --- | --- |
| 5 | 6,1 Mio. | 20 Mio. | 3,3 |
| 10 | 16 Mio. | 45 Mio. | 2,8 |
| 20 | 56 Mio. | 172 Mio. | 3,1 |
| 30 | 105 Mio. | 437 Mio. | 4,2 |
| 40 | 226 Mio. | 765 Mio. | 3,4 |

Die Zahlen, wie sie gemessen wurden (`src/04d_welt.js`, `G.WELT`):
- mal 3: `base`, `city`, `fab`, `port`, `field`, `step`, die Einkommen in `era`, `ready`
- mal 3: `G.STUFEN.gold` (Forschung), alle Preise in `G.INVEST`
- Startgold: 30 statt 5 Mio. (das reicht für zwei Gebäude sofort). `G.START_GOLD` gilt auch für das alte Spiel, darum im Rework eine eigene Zahl.
- Waffen, Schiffe, Flugzeuge und Abwehr bleiben gleich teuer, werden also im Verhältnis dreimal so billig.

Alle anderen festen Goldbeträge durchgehen (Spion, Öl, Reparieren, Uni, Verträge, `W_.unit`, `W_.big`, Beute, Bots) und bei jedem entscheiden: treibt es das Wachstum, dann mal 3, sonst gleich. Liste ins Protokoll.

## Schritt 2: Preise, die aus der Reihe fallen (Vorschlag, nicht gemessen)
Raketenabwehr 250 statt 800 Mio. (jede weitere Stufe 50), Flugzeugträger 500 Mio. statt 1,5 Mrd., Atombombe 1 statt 2 Mrd. Bessere Modelle (`S_.mk`) im gleichen Verhältnis senken. Wasserstoffbombe und MIRV bleiben.

## Schritt 3: Truppen kosten viel mehr
`warShare` 0,6 → 2,4 und `warMin` 200 → 2400. Ein Angriff mit der halben Armee kostet dann 120 % statt 30 % des Einkommens. `warBot` 0,5 → 0,125, damit Bots gleich viel kosten wie heute.
- **Wer angegriffen wird,** zahlt für den Gegenangriff auf den Angreifer den alten Preis (`warShare` 0,6). Noch nicht gemessen.
- Vor dem Klick steht, was der Angriff pro Minute kostet und wie lange das Gold reicht (es gibt die Anzeige schon, `07_ui.js`).
- Die Nationen müssen damit umgehen (`05c_weltai.js`, `warKeep`, Zeile mit `ecoWarCost`): nicht pleitegehen, nicht ganz aufhören. Gemessen: In Minute 30 sind 31 Länder im Angriff, heute 24 bis 28.

## Schritt 4: Panzer raus
Alles hinter einen Schalter `G.PANZER = false` (so wie `G.JAGD` bei den Abfangjägern), damit man es zurückholen kann. Suchen mit `grep -nE "tank|panzer" src/`:
- Kaufen (`buyTanks`), Wirkung im Kampf (`vsOf`, `ecoFront`: ohne Panzer sind `ka`, `kt` null), Ölverbrauch, Umrüsten
- Forschungslinie `panzer` samt Lücke im Baum (`07f_baum.js`), Fabrikprodukt `panzer`, Schenken (`04h_handel.js`)
- Leiste «0 Panzer», Fenster «Armee», Hinweise in `07g_krieg.js`, Nationen (`05c_weltai.js`)
- Alte Szenen, die Panzer zeigen, setzen den Schalter und sagen es im Text.
- Bilder von Panzern auf Fabriken und Booten dürfen bleiben, sie sind nur Schmuck.

## Schritt 5: Technik raus, Bauen kostet nur Gold
- `matOf` gibt überall `''` zurück: kein Gebäude, Schiff, Flugzeug und keine Rakete braucht noch Material. Man zahlt den ganzen Preis in Gold (`share: 0`, so gemessen).
- Das Gut «Technik» (`elek`) verschwindet: Produkt der Fabrik, Lager, Markt, Verträge, Leiste, Forschung «Elektronik» (`chip`).
- **Stahl** braucht danach niemand mehr. Vorschlag: Fabriken im Stahlgebiet bringen sofort Gold wie im Goldgebiet, das Lager und der Kauf fallen weg.
- **Öl bleibt**, es hält Schiffe und Flugzeuge am Laufen. Auch das braucht keinen Kauf von Hand: `autoB` für alle von Anfang an ein.
- Der Name «Technik» bei den Investitionen bleibt oder heisst neu «Wissenschaft».

**Achtung:** Lenno hat Stahl und Technik als Material erst am 28.12. so gewünscht (`welt.md`, «Vorrat»). Vor `main` muss er davon wissen.

## Schritt 6: nur wenn Lenno Ja sagt
Drohnen (Blackout, 28.12.): neue Forschung mit drei Stufen, erst ab Minute 40. Jede Stufe macht Truppen billiger: `warShare` 2,4 → 1,2 → 0,6 → 0,3. Drohnen fliegen vor den Truppen her und schwächen Gräben, dagegen helfen Flugabwehrkanone und Laser. «Ab Minute 40» ist eine Zeitsperre, und die hat Lenno am 26.12. alle entfernt.

## Fertig, wenn
- Je drei Partien mit 60 Minuten (Startwert 5, 7, 11): Das mittlere Land verdient in Minute 5 bis 40 zwischen 2,5- und 4,5-mal so viel wie heute. Kein Land kippt ins Unendliche (Minute 20 unter 400 Mio.).
- Die Partie findet ein Ende (`winEra`, `era` neu einstellen, falls nötig; `test/geldkurve.js`).
- In der Bedienung steht nirgends mehr Panzer, Technik oder «Es fehlen … Stahl».
- `node test/schnell.js`, `test/welt.js`, `test/det.js welt`, `test/fuzz.js welt`, `test/nationen.js`, `test/handel.js`, `test/neu.js` sind grün. Neue Szenen, `welt.md` und `aenderungen.md` sind nachgeführt.
