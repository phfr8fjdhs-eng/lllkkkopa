# «Rework»: Wirtschaft und Krieg (`src/04d_welt.js`)

Stand 26.12.2026. Gilt nur in der Pixel-Version mit dem Schalter «Rework» (`game.eco`). Ohne den Schalter läuft nichts davon, und in der Version «Rohstoffe» auch nicht. Alle Zahlen stehen in `G.WELT` (kurz `W_`), die der Nationen in `G.AI_WELT` (`src/05c_weltai.js`), das Fenster in `src/07e_welt.js`. Grundlage: `plan-6-wirtschaft.md`; was anders wurde, steht am Schluss.


## Keine Zeitsperren (26.12.2026)
Lenno: «alle Hardcaps raus, kein Zeitlimit mehr», die Wirtschaft soll das Tempo machen. Im Rework hängt nichts mehr an der Uhr:
- **Forschung:** jede Stufe ist offen, sobald die davor fertig ist und man sie bezahlen kann. Ab der dritten Stufe zahlt der Erste das 1,6-Fache (`techLead`); jedes Reich, das sie schon hat, macht sie billiger, bis auf 40 %. So kommt niemand von selbst weit voraus, und wer hinten ist, holt auf.
- **Atomwaffen** brauchen nur Forschung, Silo und Gold.
- **Nationen** richten sich nach ihrer eigenen Wirtschaft (`G.eraOf`, `W_.era`: Einkommen pro Minute als «Alter»), nicht nach der Spielzeit.
- **Bündnis:** Sicht, Radar und Stützpunkte gelten sofort. **Kriegswirtschaft:** Umstellen kostet eine Minute Einkommen statt Wartezeit.
- **Weg sind auch:** Schonfrist am Anfang, Ruhe bis Minute 9, Endphase ab Minute 75.
- **Was noch dauert** (Bauzeit, keine Sperre): Bauen, Forschen, Raketen scharf machen, 5 Minuten Waffenruhe nach einem Friedensschluss.

## Die Idee
1. Der Start ist langsam, aber es gibt immer etwas zu bauen. Danach geht es immer schneller.
2. Städte, Fabriken und Häfen machen reich, nicht das blosse Land. So holt auch ein kleines Reich auf.
3. Gute Gebiete lohnen sich zu erobern: Öl, Stahl und Technik braucht jeder.
4. Kleine Angriffe bringen nichts. Ein richtiger Krieg hat ein Ende.
5. Nationen zahlen dieselben Preise wie du.

## Geld
**Seit dem 26.12.2026 (Lenno): Preise wie in echt.** Alles Geld ist 20-mal grösser als vorher (`G.WELT.unit`; `G.fmt` schreibt ab einer Milliarde «Mrd»), und Waffen kosten etwa das, was sie wirklich kosten. Jede Stufe einer Stadt, einer Fabrik oder eines Hafens zählt gleich, der Preis der nächsten steigt nicht nur gerade, sondern immer schneller. Mit $x = n/(4+6{,}5\sqrt{L})$, $n$ eigenen Stufen und $L$ Prozent der Welt:

$$P = 4{,}5\,\text{Mio}\cdot\left(1+x+0{,}25\,x^2\right)$$

**Seit dem 29.12.2026 dreimal so viel** (`G.WELT.gain`): Die Zahlen der Tabelle sind die vom 26.12., im Spiel gelten sie ×3. Truppen im Krieg kosten zehnmal so viel Gold wie vorher (`G.WELT.warX`). Optionen der Startseite: «Technik als Material» (`opts.mat`) (zuerst aus) und «Nachschub über Schienen» (`opts.supply`, seit 2.1.2027 an).

| Was | Pro Stufe und Minute | Dazu |
| --- | --- | --- |
| *(Auf dem Bildschirm steht ein Zehntel: 100 Mio sind 10 Mio Gold, `G.WELT.show`)* | | |
| Grundeinkommen | 3 Mio für jedes Reich | |
| Stadt | 1,8 Mio | Platz für Truppen |
| Fabrik | 2,4 Mio, in einem Gebiet das 1,6- bis 2-Fache | Verkauft mit Zügen; ohne Station in Reichweite nur die Hälfte |
| Hafen | 2,6 Mio, je weiter der Weg, desto mehr | Kriegsschiffe können die Schiffe kapern |
| Flugplatz | 1,2 Mio | Frachtflüge; der Preis ist eine eigene Leiter |

- Züge, Schiffe und Frachtflugzeuge tragen, was sich im Gebäude angesammelt hat (`ecoLoad`). Mehr Fahrten bringen also nicht mehr Geld, aber ein gekapertes Schiff kostet eine ganze Ladung.
- **Eroberte Gebäude** behalten ein Drittel ihrer Stufen und stehen 3 Minuten still.
- **Land** gibt nur noch 35 % des alten Platzes für Truppen. Eine Stadtstufe gibt 90 000, eine Fabrikstufe in einem Nahrungsgebiet 40 000.

## Investitionen: seit dem 30.12.2026 weg
Was die zwanzig Projekte brachten, steckt jetzt in den Forschungslinien der Wirtschaft (`S_.grow`, `growOf`, `fabMul`, `seaMul`, `ecoMul` in `src/04e_stufen.js`). Es gibt keinen eigenen Topf und keine eigene Seite mehr.

### Preise und echte Vorbilder
| Im Spiel | Preis | In echt |
| --- | --- | --- |
| Jäger, fünf Modelle | 20, 38, 60, 140, 300 Mio | F-16 29 bis 38, F-15 56 bis 62, F-22 156 Mio [1] |
| Bomber | 40, 120, 200, 500 Mio | B-52 120, B-1B 425 Mio [1] |
| Tarnbomber | 120, 350, 800 Mio | B-21 rund 797 Mio, B-2 mit Entwicklung 2,3 Mrd [1] |
| A-10 | 20 Mio | 19,7 Mio [1] |
| Zerstörer | 100 Mio bis 4,5 Mrd | ein Schiff der US-Marine im Schnitt 2,5 bis 3 Mrd [4] |
| Flugabwehr | 60 Mio, jede eigene Stufe im Land 10 Mio mehr (seit 2.1.2027, vorher 40 und 10) | Iron Dome 50 bis 100, NASAMS 250 bis 350 Mio [3] |
| Raketenabwehr | 800 Mio, ein Schuss 14 Mio | THAAD 1,5 bis 2 Mrd, ein Schuss 12 bis 15 Mio [3] |
| Flugzeugträger | 1,5, 6, 13 Mrd | aus dem Kopf, nicht nachgeschlagen |
| Panzer, Schlachtschiffe, U-Boote, Raketen | siehe `S_.mk`, `G.WELT.arms` | aus dem Kopf, der Grössenordnung nach |

[1] [247wallst, teuerste Flugzeuge](https://247wallst.com/military/2025/10/11/the-most-expensive-aircraft-in-the-us-air-force-2/), [2] [F-35, Air & Space Forces](https://www.airandspaceforces.com/what-an-f-35-costs-right-now-variants-2026/), [3] [Kosten der Flugabwehr](https://norskluftvern.com/2026/01/03/air-defense-systems-cost-database-acquisition-interceptor-and-lifecycle-costs/), [4] [CBO, Schiffbau 2025](https://www.cbo.gov/system/files/2025-01/60873-shipbuilding-outlook.pdf). Aus Victoria 3 übernommen: keine Obergrenzen, sondern Lohnt-es-sich als Bremse.

## Gebiete und Güter
Auf der ganzen Erde liegen Gebiete (`map.sites`, aus den echten Vorkommen der Länder; auf anderen Karten zufällig, immer gleich pro Karte). Jedes hat ein Gut und 1 bis 3 Sterne. Eine Fabrik im Kreis arbeitet an diesem Gut. Voll zählen 5 Fabrikstufen pro Stern, weitere halb.

Seit dem 27.12.2026 gibt es nur noch vier Dinge (Lenno: «es soll stahl öl gold geben mehr nicht», «technik finde ich mega»):

| Gut | Woher | Wofür |
| --- | --- | --- |
| Öl | Ölfeld | Unterhalt von Schiffen, Flugzeugen und Panzern |
| Stahl | Stahlwerk | Schiffe, Panzer, dazu als Zutat für Technik |
| Gold | Mine | ist sofort Geld |
| Chips (bis 29.12.2026 «Technik») | Chipwerk, das Stahl und Gold an der Bahn oder nah dabei hat | Flugzeuge, Raketen, Flugabwehr |
| Güter | jede Fabrik ohne Gebiet | nur zum Verkaufen |

**Chips (30.12.2026):** gezählt in Stück, eines ist 5 Mio wert. Was x Millionen kostet, braucht etwa 0,4 · x^0,6 Stück, höchstens die Hälfte des Preises. Am Anfang liegen 10 da, das Lager fasst 200. Alles dazu steht nur auf der Seite «Chips», und nur wenn der Schalter «Chips» der Startseite an ist. Gute Orte: Stahl und Gold nah beieinander (`chipSpots`). Öl ist seit demselben Tag seltener, und Öl und Chips können auf dem Weltmarkt drei- und viermal so teuer werden (`G.WELT.range`).

### Vorrat: Öl ist Unterhalt, Stahl und Technik sind Material (28.12.2026, `src/04k_vorrat.js`, Szene 336)
Lenno: «man sollte überhaupt Öl brauchen, damit man unterhalten kann, man hat so Minimum-Bedarf, aber mehr Schiffe, Flugzeuge, dann braucht man, immer wenn die fliegen; wenn man kein Öl mehr hat, bleiben Schiffe liegen; Stahl braucht man einfach für die Herstellung, nicht so ein komischer Buff». Die Boni und Abzüge der ersten Fassung (schneller, langsamer, billiger) sind darum weg.

**Öl** (`oilNeed`, Zahlen `oil…` in `G.WELT`), pro Minute:

| Wofür | Wie viel |
| --- | --- |
| Land (Grundbedarf) | 6 % des Einkommens |
| Schiff auf See | 1,5 % seines Grundpreises (Zerstörer 1,5 Mio, Träger 22,5 Mio) |
| Schiff im Hafen | 0,3 % |
| Flugzeug | 1,5 % des Preises seines Modells, auch am Boden (`oilAir`) |
| Panzer | 0,9 %, im Angriff 6 % |
| ein Flug | Bomber und Aufklärer 1,5 Mio, Jäger 0,75 Mio, Abfangjäger 0,4 Mio (vorher Gold) |

Leer (`dry`): Schiffe liegen still, Flugzeuge bleiben am Boden, Panzer bleiben zurück. Es geht weiter, wenn wieder Öl für 15 Sekunden da ist. Truppenboote, Handelsschiffe und normale Angriffe brauchen kein Öl. Eine Minute vorher kommt eine Warnung. Jeder fängt mit 5 Mio Öl an.

**Stahl und Technik:** 20 % des Grundpreises von Schiffen und Panzern sind Stahl (`G.matOf`; Schiffe wieder seit dem 1.1.2027, ihre Ausrüstung kostet nur Gold), von Flugzeugen, Raketen, Flugabwehr, Silo und Flugplatz Technik (`matNeed`). Es muss im Lager liegen (`matWhy`), sonst kann ein Mensch nicht bauen. Städte, Fabriken, Häfen und Posten brauchen nur Gold.

- Mit dem Haken «Was fehlt, von selbst kaufen» (`p.autoB`) wird Fehlendes zum Weltpreis dazugekauft. Nationen machen das immer. Bei Menschen ist er seit dem 1.1.2027 am Anfang an. In Szenen ist er an, ausser mit `hand: true`.
- Zu sehen: unter dem Goldpreis in der Bauleiste das Material, rot wenn es nicht reicht; unter «Güter» der Verbrauch nach Land, Schiffen, Flugzeugen und Panzern, wie lange das Öl reicht, und wie viel Stahl und Technik in einem Stück steckt.
- **Einsätze** kosten kein Gold. Der Hangar zeigt, wie viel Öl ein Flugzeug pro Minute braucht und was das zum heutigen Weltpreis kostet (`keepOf`, `oilGold`). Sperren, Sanktionen und hohe Ölpreise treffen darum jede Luftwaffe.
- **Gebiete auf der Erde:** 101 Gold, 33 Öl, 54 Stahl (1.1.2027). Ein Gebiet bringt etwas mehr als eine normale Fabrik (`siteMul` 1,1), nicht ein Vielfaches.
- **Ohne Öl und Stahl** (`OHNE=0|1 test/land.js`, jedes zweite Land bekommt aus solchen Gebieten nichts): Vorher hatten diese Länder nach 24 Minuten 24 bis 35 % weniger Einkommen, weil die andern rund 30 % ihres Geldes mit Öl- und Stahlverträgen machten. Jetzt sind es nach 20 bis 40 Minuten 10 bis 22 %, nach 80 Minuten leben von beiden Gruppen gleich viele. Der gespielte Spieler (`OHNE=ich`, Startwerte 7, 8, 9) kam mit und ohne gleich weit; wo er früh unterging, dann in beiden Fällen. Dazu kosten Verträge 80 statt 100 % des Weltpreises, und die Städte der Welt brauchen weniger Öl und Stahl (`civil`), damit der Preis im Frieden nahe bei 1 bleibt und eine Sperre ihn spürbar hebt.
- `p.vorr` (1 viel, 0 etwas, −1 fehlt) ist nur Anzeige. `p.sup` gehört den Jägern in der Luft (`04f_waffen.js`).

### Was Verträge bringen (2.1.2027, Szene 396)
Frage: «Mit fünf Leuten Verträge, dann geben die mir nonstop Geld: voll OP?» Nachgerechnet und gemessen: nein.
- **Verkaufen:** voller Weltpreis statt 80 % (`sell`), also ein Viertel mehr, mit den Jahren bis 15 % dazu (`dealPay`). Man verkauft nie mehr, als man herstellt und im Lager hat. Gemessen mit einer Fabrik Stufe 10 auf Öl, 10 Minuten: ein Käufer 73, fünf Käufer 92 Mio pro Minute, nicht das Fünffache; ohne Vertrag 29 Mio, der Rest liegt dann im Lager.
- **Kaufen:** Weltpreis statt 125 % (`buy`). Es kostet Gold und fliesst, bis das Lager voll ist, auch wenn man viel weniger braucht. Höchstens ein Zehntel des Goldes pro Sekunde. Das kann mehr kosten, als man verdient.
- Kaufen und weiterverkaufen lohnt sich nicht (Einkauf 100 %, Weltmarkt 80 %). Ausnahme: Öl zum halben Preis nach einer Hilfe im Ölkrieg (`04q_oel.js`).
- Anzeige: `infoBox`, `guess` in `src/07h_handel.js`, Zahlen `dealGold`, `dealGuess` in `src/04h_handel.js` (ändern nichts am Spiel). Linien: `G.Fahrt.ahead`, gezeichnet vor den Schiffen (`G.Welt.lines`).

### Handel nur mit Verbindung
Ein Vertrag geht nur mit Ländern, zu denen ein Hafen, ein Flugplatz oder die Bahn reicht. Der **Flugplatz** (Szene 334) schickt Frachtflugzeuge zu fremden Flugplätzen und Städten in seinem blauen Kreis. Hängt er an der Bahn, bringt ihm die Fabrik mehr Fracht. **Öl und Stahl kommen nur mit Schiff oder Bahn, Flugzeuge bringen nur Technik** (wie in echt: Öl ist schwer, Elektronik leicht und teuer). Mit einem Menschen fährt die Ware wirklich auf einem Frachter (`dealSail`), zählt erst bei der Ankunft und gehört dem, der das Schiff kapert (`dealLand`). Für einen Vertrag per Flugzeug genügt **ein** Flugplatz, der einen Flugplatz oder eine Stadt des andern erreicht; die Ware fliegt sichtbar und zählt erst mit der Landung (Szene 344, `dealFly`).

- **Lager:** Platz für 40 Mio und 5 Minuten von dem, was man macht oder braucht (das Grössere), bei Menschen dazu 3 Minuten Einkommen, damit auch das Material für einen Träger hineinpasst. Was nicht hineinpasst, wird zu 80 % des Weltpreises verkauft. Automatisch gekauft wird zu 125 %.
- **Weltpreis** (`ecoMarket`, alle 10 s): steigt, wenn mehr gebraucht als gemacht wird, zwischen 0,6 und 2,5. Auch die Städte der Welt brauchen jedes Gut ein wenig (`civil`).
- **Vertrag** (`makeDeal`): Zwei Reiche handeln ein Gut direkt für 80 % des Weltpreises (`deal`), mit der Dauer des Vertrags bis 95 %. Er läuft 10 Minuten und verlängert sich von selbst. Bei Krieg oder Embargo platzt er. Nationen fragen von sich aus an.

## Krieg
- **Kosten:** $0{,}6\cdot\text{Einkommen}\cdot\dfrac{\text{Truppen im Angriff}}{\text{Platz für Truppen}}$ pro Minute, gegen Bots die Hälfte.
- **Heimatabwehr** (`guardOf`): Hat der Verteidiger mehr als 8-mal so viele Truppen wie alle Angriffe auf ihn zusammen, schmilzt der Angriff: 5 % pro Sekunde für jedes Mal darüber. Ein einzelner kleiner Mitläufer schmilzt ab dem 10-Fachen. Es gibt keinen Alarm, nur eine Zeile. Beim Zielen steht, wie viele Truppen es mindestens braucht.
- **Kriegswille** (`ecoWill`, 0 bis 100): sinkt mit verlorenem Land (1,1 pro Prozent), verlorenen Stadtstufen (bis 40) und der gefallenen Hauptstadt (15). Je tiefer, desto schwächer die Verteidigung. Bei 0 gibt eine Nation auf (`giveUp`, `p.white`, 28.12.2026): weisse Flagge vor dem Namen, 30 % ihrer Truppen bleiben, sie wächst, baut, handelt, greift und schiesst nicht mehr. Niemand bekommt ihr Land geschenkt, wer es will, nimmt es; auch kleine Angriffe gehen dann. Ein Mensch gibt nie von selbst auf. Nach 2 Minuten ohne Angriff ist der Wille wieder voll.
- **Panzer** (`buyTanks`, 1,2 Mio, 3 Plätze pro Fabrikstufe): fahren bei Angriffen von selbst mit, einer für 60 000 Truppen. Voll begleitet: 35 % weniger Verluste, 40 % schneller. Sie helfen auch in der Verteidigung und gehen im Kampf kaputt. **Seit dem 30.12.2026 gibt es keine Panzer mehr** (Wunsch Blackout, `G.WELT.tanks` = false): nicht zu kaufen (`buyTanks`), keine Panzerwerke (`G.PRODS`), Nationen kaufen keine, kein Platz (`tankRoom` 0). Der Code bleibt hinter dem Schalter, alte Szenen setzen `p.tank` selbst. Vorher schon: keine Forschung mehr (Wunsch Blackout): Die Linie «Panzer» steht nicht mehr im Baum (`NO_RES` in `src/04e_stufen.js`), alle Panzer sind das erste Modell (Sherman), Umrüsten fällt weg.
- **Luftherrschaft:** Wer mehr Jäger in Reichweite der Front hat, verliert bis zu 25 % weniger und ist bis zu 20 % schneller.

Woher das kommt: In echten Kriegen entscheiden vor allem die Kräfte im Verhältnis zum Gegner, dazu Nachschub, Hauptstadt und Wille (Quellen unten).

## Luft
- **Hangar** (Fenster «Wirtschaft», Seite «Hangar», `hangar` in `src/07e_welt.js`; Szenen 323 und 325): jeder Flugplatz und jeder Träger mit seinen Flugzeugen, getrennt nach Modell (`u.mix`, `planesAt`). «Losschicken» nimmt genau dieses Modell, «Verlegen» bringt es auf einen anderen Flugplatz oder Träger, die Reichweite zählt ab dort.
- **Kaufen** (`buyPlane`): jedes erforschte Modell, nicht nur das neuste. Ein alter Jet kostet weniger, auch im **Unterhalt**: 1 % des Preises pro Minute (`keep`, `keepOf`). Zwei Plätze pro Flugplatzstufe. Auf Träger passen nur Jäger und Aufklärer (`deckWhy`).
- **Wer wofür:** F-4 billig, F-16 wendig, F-15 Jagdbomber (trägt am meisten, trifft auch tief im Land), F-22 für den Luftkampf. F-117 für einzelne Ziele an der Flugabwehr vorbei, B-2 für die tiefsten. Bomber sind die billige Wahl gegen Ziele ohne Abwehr. Reichweite und Ladung pro Modell: `deep`, `load`, `far`, `bombs`. Die Tabelle «Was hilft gegen was» steht unten im Hangar.
- **Langsamer, weniger weit** (von Lenno erlaubt): Reichweite `airR` 330, Tempo siehe `speed`. Ein Jäger braucht 3 Sekunden bis zum Abheben, dafür trifft seine Rakete auf 18 Felder (`aam`, vorher 5).
- **Flugabwehr:** siehe «Flugabwehr, Radar und Tarnung».

## Forschung und Modelle (`src/04e_stufen.js`)
Lenno zum ersten Versuch (Baum und eigene Seite «Ausrüstung»): «der Skill-Tree gefällt mir gar nicht». Er wollte mehr Stufen, die Wahl direkt am Gebäude und weniger Aufwand als in Hearts of Iron. Beides ist ersetzt:

- **Linien statt Baum** (`G.LINES`): 24 Linien mit zusammen 102 Stufen in fünf Gruppen (Wirtschaft, Land, Luft, See, Raketen und Abwehr). Eine Linie hat 2 bis 5 Stufen, eine nach der anderen. Es gibt keine Verbindungen quer und kein «entweder oder». Spezialisiert wird, weil Zeit und Gold nicht für alles reichen.
- **Preis** pro Stufe nach Zeitabschnitt: 6 / 30 / 100 / 300 / 900 Mio (`S_.gold`), mal das Gewicht der Linie. 8 % billiger pro Reich, das sie schon hat, höchstens 60 %.
- **Modelle:** Panzer, Jäger, Bomber, Tarnbomber und die vier Schiffsarten haben Namen (F-4, F-16, F-15, F-22, F-47). Die Forschung schaltet ein Modell nur frei. Neu Gekauftes ist gleich das neuste Modell und kostet 35 % mehr pro Stufe.
- **Umrüsten** (`refit`): Alte Flugzeuge am Flugplatz, Schiffe in der Nähe eines eigenen Hafens, Panzer in der Fabrik oder unter «Armee». Preis: der Unterschied mal 1,1. Auf einem Flugplatz stehen verschiedene Modelle nebeneinander.
- **Was ein Modell bringt**, pro Stufe: Schiffe je 1,65-mal so viel Rumpf und Schaden wie die Stufe davor (2.1.2027), 6 % schneller, Schlachtschiffe 8 % weiter. Jäger 12 % weitere Raketen, Bomber 15 % härter, Panzer 12 % stärker. Dazu kommt Neues an festen Stufen (`ABLE`): Sonar, Flugabwehr an Bord, Raketen-U-Boot, Störsender.

## Der Baum auf dem ganzen Bildschirm (`src/07f_baum.js`, Plan 8, Schritt 1)
`G.Baum`: fünf Bereiche (Land, Luft, See, Raketen und Abwehr, Wirtschaft), Spalten sind Zeit (links früh, rechts spät). Eine Linie steht in einer Zeile, eine Verbindung zeigt, was sie voraussetzt (`n`). Zwei Wege pro Bereich (`or`): Wer einen beginnt, kann den anderen nicht mehr. Rechts steht zum gewählten Kästchen: was es tut, Preis, wogegen es hilft (`vs`) und wo man es kauft (`buy`). «Dein Gegner» vergleicht mit einem Land, mit dem man im Krieg ist, und zeigt Kästchen, die dagegen helfen. Immer gleich: erforschen, dann mit Gold und Rohstoffen kaufen, dann einsetzen.

**Werte** (`src/07q_werte.js`, 2.1.2027, Szene 390): Unter dem Preis steht, was die Stufe bringt, als Balken vorher und nachher, mit dem Kreis auf der Karte. Modelle stehen nebeneinander (bester Wert grün), bei Jets dazu die Chance gegen jeden anderen. «Abgeschossen» meint eine Flugabwehr der Stufe 8 ohne Forschung. Die Zahlen kommen aus den Regeln, gefragt mit einem Spieler, der genau diese Stufen hat.

**Info** (`src/07r_info.js`, 2.1.2027, Szene 394): Unter dem Knopf steht für jede Stufe in einfachen Worten: was es ist, ob es von selbst wirkt, eine Aufrüstung ist oder gekauft werden muss (`KIND`), was danach zu tun ist, ob man weiter zahlt, wann es sich lohnt. Bei der Wirtschaft dazu, was die Stufe diesem Spieler jetzt pro Minute bringt (`gain`: Ertrag der Quelle mal der Zuwachs) und nach wie vielen Minuten sie bezahlt ist. «Lohnt sich jetzt» (`best`) trägt die Stufe, die sich am schnellsten bezahlt macht, höchstens 20 Minuten. Eine neue Linie in `G.LINES` braucht einen Eintrag in `INFO`, sonst meldet sich `node test/info.js`.

Recherche dazu (nur Zusammenfassungen gelesen): Talentbäume, in denen man auf einen Blick sieht, was offen ist, mit wenigen echten Entscheidungen statt vieler kleiner Prozente ([Tuts+](https://code.tutsplus.com/lets-spec-into-talent-trees-a-primer-for-game-designers--gamedev-6691a)); Doktrinen als Entweder-oder in [Conflict of Nations](https://conflictofnations.wiki.gg/wiki/Doctrine).

## Waffen und Antworten (`src/04f_waffen.js`, Zahlen `G.WAFFEN`, Plan 8, Schritt 2)
- **Ausrüstung der Schiffe** (`G.FIT`, `u.fit`, `setFit`, was ein Schiff kann: `fitHas`): im Hafen, für jedes Schiff oder für alle neuen. Seit dem 29.12.2026 (Lenno: «beim Zerstörer gibt es zwei Versionen, Luftabwehr und normal», «beim U-Boot auswählen muss man rausnehmen, die haben einfach alles»): Zerstörer «Normal» (Geschütze, dazu U-Jagd und Landziel-Raketen, sobald erforscht) oder «Luftabwehr» (Forschung «Flak-Zerstörer»). Schlachtschiff: Geschütze oder Landziel-Raketen. U-Boot ohne Wahl: Torpedos, dazu Marschflugkörper und Atomraketen, sobald erforscht. Nationen wählen nur noch zwischen normal und Luftabwehr (`fitOut`). Folge: Ein normaler Zerstörer einer Nation mit «Landziel-Raketen» beschiesst im Krieg von selbst Gebäude an der Küste (`shipLand`), vorher nur einer mit dieser Ausrüstung.
- **Jäger greifen an** (`raid`): Schiffe und Gebäude aus der Ferne. Auf Befehl; von selbst nur zur Abwehr (siehe «Jäger, Patrouillen, Luftkämpfe»). Zwei Jäger, die sich treffen, kämpfen (`duelOdds`): jedes Modell schlägt das vorherige etwa 1,5 zu 1, der Verteidiger ist leicht im Vorteil.
- **Schiffe gegen Land** (`fireAt`, `land`): Mit Landziel-Raketen treffen Zerstörer und Schlachtschiff Städte und Gebäude bis 90 Felder weit. Schiff wählen, Ziel antippen; sie schiessen alle 15 s, bis das Ziel weg ist. Heranfahren muss man selber, sonst sagt das Spiel «Zu weit weg». Eine Rakete kostet 120 000 Gold, die Flugabwehr kann sie abfangen. Nur Nationen wählen ihr Ziel von selbst.
- **Verband:** Ein Träger mit Begleitern ist viel stärker als allein, weil die Schiffe fremde Raketen mit abfangen (`shipFlak`, `guarded`).
- **Tarnung gegen Radar:** Tarnbomber und Tarnjäger sieht nur, wer den Satelliten und ein Radar hat oder AWACS in der Nähe (bis 28.12.; seither gelten die Werte für Radar und Tarnung, siehe unten).
- **Flugabwehrkanone** (Flugabwehr-Klasse 3, Vorbild Skyranger und Skynex von Rheinmetall): reicht nicht weit, steht in 6 Sekunden, lässt sich einsammeln. Mit «Iron Beam» schiesst sie mit Laser und holt auch Hyperschall.
- **A-10 Warthog** (`UT.CAS`, Zahlen `cas` in `G.WAFFEN`, Szene 345): am Flugplatz kaufen (90 Mio), auf eine Stelle der Front klicken. Zwei fliegen hin, kreisen 45 s und schiessen alle 4 s auf Truppen, Panzer und Gräben im Kreis (`casR`, `casFire`). Gezeigt: eine Runde lang kreisen sie nur, dann schiessen sie einmal pro Runde, aber nur, wenn im Kreis ein Gegner im Krieg ist (`G.Krieg.prey`); Gräben trifft die Kanone nur bei Gegnern. Sie sind langsam und tief: Kanonen in der Nähe holen sie herunter, Flugabwehr auch. Eine Forschung, keine Stufen. Panzer bleiben unsichtbar; man sieht nur die Zahl.

| Gemessen (`test/waffen.js`) | Ergebnis |
| --- | --- |
| 4 Jäger gegen einen Zerstörer | 54 % Schaden, gegen Ausrüstung Flugabwehr 36 %, gegen Aegis 10 %, (Laser auf Schiffen gibt es seit 28.12. nicht mehr) |
| 8 Jäger gegen einen Träger | allein 24 % Schaden, mit Begleitern 9 % |
| Tarnbomber gegen Flugabwehr | kommt immer durch, mit Satellit und Radar nie |
| Marschflugkörper gegen zwei Kanonen | 67 % kommen durch, mit Airburst 25 %; Hyperschall immer, gegen Laser nie |

### Luft ohne Abfangjäger, Radar und Tarnung (28.12.2026, Szene 343)
Lenno nahm die Abfangjäger testweise raus. Zurückholen: `G.JAGD = true` (`src/04d_welt.js`), im Spiel `game.jagd`; alte Szenen mit Luftkampf setzen `jagd: true`. Der nächste Abschnitt («Jäger, Patrouillen, Luftkämpfe») gilt beim Verteidigen, beim Luftkampf und bei den Paaren nur mit diesem Schalter.
- **Nichts startet von selbst**, kein Jäger trifft einen Jäger. Abwehr: Flugabwehr, Kanone, Schiffe mit Flugabwehr.
- **Jets** schiessen Marschflugkörper aus der Ferne und kehren um: SLAM-ER, JASSM, JASSM-ER (`agmR` 60, 85, 115, auf der Erde mal S und `reach`; vorher 12, 26, 42). Sie nehmen 14, 18 und 23 % der Stufen, ein Marschflugkörper aus dem Silo 35 bis 50 %. **Schiffe** trifft jeder Jet ohne Forschung aus der Ferne (`asmR` 60, vorher 22), die Rakete folgt dem fahrenden Schiff.
- **Patrouille:** freie Stelle anklicken. Ein Jet fliegt hin, kreist 60 s (`cap.once`), braucht nur Öl und kommt zurück. Er hilft der Front dort und sieht mit dem Radar (blauer Kreis). Über fremdem Land nur im Krieg.
- **Radar und Tarnung** (`eye`, je 0 bis 10), sichtbar im Hangar und in der Forschung:

| Modell | Radar | Tarnung |
| --- | --- | --- |
| F-4, F-16, F-15 | 2, 4, 6 | 1, 2, 1 |
| F-22, F-47 | 8, 10 | 7, 8 |
| B-47, B-52, B-1B, Tu-160 | 1, 2, 4, 4 | 0, 0, 3, 4 |
| F-117, B-2, B-21 | 2, 5, 7 | 7, 8, 9 |
| Aufklärer | 7 | 4 |

- Die Flugabwehr trifft ein Flugzeug 10 % seltener pro Punkt Tarnung (`hitOdds`). Ein Flugzeug in der Luft findet fremde bis 12 × Radar (mal S und `reach`), pro Punkt Tarnung 5 % weniger (`radarOf`, `eyes`, zweimal pro Sekunde, `n.lit`). **Geortet** (`located`: so gefunden, oder Satellit mit einem Radar, `p.sat`) zählt die Tarnung für die eigene Abwehr nur noch ein Viertel. AWACS: 3 Punkte mehr Radar. Die Forschung «Tarnjäger» ist weg, das steckt im Modell. Die Werte sind für das Spiel gewählt, nicht gemessen.
- **Laser** auf Schiffen ist weg. An Land ist «Iron Beam» die vierte und letzte Stufe der Kanone. Die Kanone holt Kurzstreckenraketen von Anfang an.
- **U-Boote:** Wer einen Marschflugkörper oder eine Atomrakete abschiesst, wird dadurch nicht mehr gesehen (nur nach einem Torpedo). Von dort, wo sie schiessen, reichen sie etwa zehnmal so weit wie die Rakete eines Jets. Preis 200 statt 150 Mio, Öl auf See nur 30 % (`oilSub`).
- **Gemessen** (`test/waffen.js`): Tarnbomber gegen eine Flugabwehr kommt zu 100 % durch, mit Satellit und Radar zu 0 %, mit einem F-47 auf Patrouille zu 0 %.

### Jets und Schiffe (31.12.2026, `src/04o_flotte.js`, Zahlen `G.FLOTTE`, Szene 367)
Gilt vor älteren Zahlen weiter oben. Alle Weiten in Feldern mal S mal `reach`.
| Schiff | sieht | Geschütze | aufs Land |
| --- | --- | --- | --- |
| Zerstörer | 190 | 91 | 180 |
| Schlachtschiff | 150 | 140 (bis 31.12., Abend: 224) | 207 |
| U-Boot | 170 | 60 (Torpedos) | |
| Träger | 150 | | |

- **U-Boot gehört:** 46 mal Modell (1, 0.6, 0.55, 0.5), still die Hälfte, mal Ohr des Zuhörers (Zerstörer 0.7, mit Sonar 1.3, U-Jäger 2.2, U-Boot 1). Nach einem Torpedo ist es wie bisher eine Weile sichtbar.
- **Ziele** (`G.PREY`): siehe «Schiffe im Krieg» unten. Nationen beschiessen die Küste immer. U-Boote greifen Kriegsschiffe erst ab «Los Angeles» an.
- **Patrouille:** Radius 10 + 17 pro Punkt Radar. Treffer 0.45 + 0.06 pro Modell, mal (1 − 0.1 × Rest der Tarnung), der eigene Radar nimmt 0.4 Punkte pro Punkt weg. 5 bis 9 Raketen, jede kostet 1 Mio. Gegen Jets entscheidet `duelOdds`.

### Massstab, Schiffe im Krieg, Schläge planen (31.12.2026, Abend, `src/04s_weite.js`, Zahlen `G.WEITE`, Szene 374)
Gilt vor älteren Zahlen weiter oben. Auf der Erde ist 1 Feld etwa 7,2 km.
- **Flugzeuge nach Massstab:** Jedes Modell hat einen Radius in km (`modelReach`), die Stufe des Flugplatzes macht ihn nicht mehr grösser, «Luftbetankung» gibt 1,5-mal. Bomber wie in echt (B-21: 5000 km, etwa 700 Felder; vorher bis 2050 Felder), Jets, F-117 und A-10 etwa 1,4-mal so weit wie in echt, weil sie sonst kaum über eine Grenze kommen.
- **Tankflugzeug** (`tankers`, `flies`): Steht ein zweiter eigener Flugplatz im Radius (auch im Stützpunkt), reicht das Flugzeug auch 0,6 Radien rund um diesen. Es braucht keinen Knopf.
- **Verlegen** geht doppelt so weit wie der Radius, weil es nur ein Weg ist.
- **Öl nach Strecke** (`oilFlight`): wird beim Start still abgezogen, doppelt so weit kostet doppelt so viel.
- **Platz** (`crowded`): Zwischen zwei Städten oder Fabriken bleibt der Abstand. Steht ein kleiner Bau dabei (Silo, Flugplatz, Flugabwehr, Radar, Posten), sind es 80 %, zwischen zwei kleinen 60 %.
- **Schiffe im Krieg:** Zerstörer und Schlachtschiff schiessen auf alles in Reichweite, zuerst auf den, der sie angreift. Sie fahren nicht mehr von selbst auf Jagd, nur einem Angreifer nach. Die Schalter dafür gibt es nur noch beim U-Boot. Nationen spielen wie vorher.
- **U-Boot:** greift Händler nur auf Wunsch an und schiesst nicht, wenn zwei feindliche Kriegsschiffe es erreichen könnten. Ein Torpedo kostet 3 Mio., ein U-Boot 320 Mio. (vorher 240).
- **Schläge** (`src/07n_schlag.js`): «Normal» schiesst mit dem nächsten. «Planen» zeigt jedes Silo, Schiff, U-Boot und jeden Flugplatz, der hinreicht (`launchers`), mit der Chance; höchstens 12 Schläge, «Los» lässt alle zusammen einschlagen (Befehl `salvo`).
- **Marschflugkörper** reichen 350 statt 420.

### Schiffe nach Stufe (1.1.2027, `G.FLOTTE.grow`, Szene 377)
- Jede Stufe über der ersten: Geschütz und Torpedo 8 % weiter, Sicht 12 %, Gehör gegen U-Boote 10 %, Flugabwehr 10 %, Raketen aufs Land 8 %. Beim Schlachtschiff gilt für das Geschütz der bisherige Wert (`reach` in `G.STUFEN`). Das Radarschiff hat keine Stufen.
- Befehl `jag` (`u.jag`): Ein Schiff verfolgt ein feindliches, solange man weiss, wo es ist. Ein neuer Kurs beendet das.

### Bomber und Ortung (1.1.2027, `src/04t_bomber.js`, Zahlen `G.BOMBER`, Szene 376)
- **Ziele:** B-47 3, B-52 5, B-1B 4, Tu-160 6. Bei n Zielen bekommt jedes (1 + 0.3 · (n − 1)) / n der Wirkung. Der Weg geht immer zum nächsten Ziel, seine ganze Länge zählt für Reichweite und Öl.
- **Tarnbomber:** ein Ziel. Die B-21 nimmt 31 Stufen.
- **Ortung:** Ein fremdes Flugzeug sieht man erst, wenn Radar, Flugabwehr, Schiff (0.6 seiner Sicht), eigener Jet oder Satellit es findet, dazu in den letzten 3 Sekunden vor dem Abwurf über eigenem Land. Jeder Punkt Tarnung kürzt den Abstand um 10 %. Was niemand findet, wird weder gezeichnet noch gemeldet.
- **Radarschiff:** Kriegsschiffe finden es erst ab 55 Feldern (mal S), Gebäude an der Küste ab 30.
- **Mitten darüber oder am Rand:** Die Trefferchance der Flugabwehr geht von mal 1.3 (genau darüber) bis mal 0.6 (Rand des Kreises).
- **A-10C:** zweite Stufe der Linie, der Kreis ist 1.4-mal so gross.
- **Keil:** höchstens 60 Felder (mal S), ein weiteres Ziel wird dort gekürzt. Seit dem 2.1.2027 wird ein zu weites Ziel zuerst auf Stücken von 4 × 4 Feldern gesucht (`thrustFar`), genau nur der Teil, den der Keil geht.
- **Vergleich mit der Wirklichkeit:** Die Radien der Bomber stimmen mit den echten überein, die der Jets sind bewusst 1.4-mal so gross, sonst kämen sie kaum über eine Grenze. Im Bild war der B-2 breiter als ein B-52, jetzt stimmen die Verhältnisse.

### Flugabwehr, Radar und Tarnung (31.12.2026, `src/04m_luft.js`, Zahlen `G.LUFT`, Szene 365)
**Eine Regel:** Was in den Kreis einer Stellung oder eines Schiffs fliegt, bekommt genau einen Versuch. Die gezeigte Zahl ist der Würfel (`hitOdds`): Stärke der Stufe (0.26 + 0.034 · L, dazu 3 % pro Stufe Forschung) mal Art (Marschflugkörper 1, Bomber 1.2, Jet 0.8, Frontrakete 0.6, Atombombe 1.4) mal (1 − 0.1 × Tarnung). Durch kommt das Produkt aus (1 − Treffer) aller Stellungen auf dem Weg (`passOdds`).
- **Skalierung** (2.1.2027, Lenno: «Man soll auswählen, was man schützen will»; Vorbild für das Gefühl: OpenFront): kleiner Kreis, jede Stufe eine Rakete mehr. Ab Stufe 10 (`top`) bringt eine Stufe nur noch Leben.
- **Kreis:** 30 + 2 · L Felder (mal S und `reach`, also Stufe 1 32, Stufe 10 50, vorher 53 bis 68). Raketenabwehr 66 + 3 · L (vorher etwa 80 bis 102): Sie muss eine Atombombe weit draussen treffen. Forschung «Weitreichend» 1.2-mal, mit Radar 15 % weiter, auf Bergen bis 25 %.
- **Gegen Tarnung:** Jede Stufe nimmt 0.3 Punkte weg. Eine B-21 wird mitten über dem Ziel so getroffen (ohne den Zuschlag von 1.3): Stufe 1 ohne Radar 4 %, Stufe 5 mit Radar 30 bis 40 %, Stufe 10 mit Radar und voller Forschung 63 %. Das ist die Antwort auf sie.
- **Jets** drehen dort um, wo ihre Rakete losfliegt (`raid`). Nur Kreise bis dorthin gefährden den Jet, auch in der Anzeige (`passOdds`). Seine Rakete trifft die Abwehr halb so oft (`agm` 0.5).
- **Tarnung:** Radar daneben 1 Punkt weniger, jede Stufe «Aufklärung» nochmals 1. Von einem Flugzeug oder Satelliten geortet zählt sie halb.
- **Front:** Bomber über Land, neben dem feindliche Truppen stehen, treffen Soldaten zu 25 %, Tarnung zählt nicht (`frontOdds`).
- **Kanone:** nur Marschflugkörper, Jets, A-10 und Frontraketen.
- **Magazin:** Flugabwehr 1 + 1 pro Stufe (mit Forschung bis 1.56-mal), Raketenabwehr 1 + 0.5, Kanone 4 + 1. Leer schiesst sie erst wieder, wenn ein Drittel da ist. Wer abgeworfen hat, wird nicht mehr beschossen.

### Bomben, Frontrakete und Silo (31.12.2026, `src/04n_bomben.js`, Zahlen `G.BOMBEN`, Szene 366)
| Waffe | Stufen pro Treffer |
| --- | --- |
| Marschflugkörper, nach Forschung | 4, 6, 8, 10, 13 |
| Jet nach Stufe «Fernangriff» (1 bis 3), jedes Modell gleich | 5, 8, 12 |
| B-47, B-52, B-1B, Tu-160 | 8, 11, 15, 26 |
| F-117, B-2, B-21 | 10, 18, 31 |
| Zerstörer, Schlachtschiff (mit «Zielerkennung» 1.6-mal) | 4, 6 |
| Atombombe, Wasserstoffbombe, MIRV | alles im Kreis |

**Zerbombt ist zerbombt** (2.1.2027, Szene 385): Verlorene Stufen kommen nicht von selbst zurück, bei null Stufen ist das Gebäude weg. «Ausser Betrieb» gibt es nicht mehr. Nur Städte und Gleise reparieren sich selbst. Eine Stadt behält bei gewöhnlichen Bomben immer eine Stufe, Schutzräume halbieren. Nichts zerstört auf einen Schlag, auch kein Bomber: Wie viele Stufen weggehen, macht die Stufe der Waffe aus. Was neben dem Ziel eines Bombers steht, verliert die Hälfte. Mehrere Ziele in einem Flug teilen sich die Stufen. **Frontrakete:** Umkreis, Wirkung und Reichweite wachsen in vier Stufen, höchstens 60 % eines Angriffs. **Silo:** Jedes Rohr macht seine eigene Atomwaffe scharf (31.12.2026). 1 Rohr, alle 3 Stufen eines mehr bis 8, lädt 5 % schneller und reicht 2 % weiter pro Stufe.

### Jäger, Patrouillen, Luftkämpfe (26.12.2026, Szenen 315 und 317)
Lenno: «viele Fighter mit unterschiedlicher Reichweite, das alles Sinn macht». Zahlen in `G.WAFFEN.jet`, `dog`, `cap`.

| Modell | Reichweite | Wendigkeit | Vorbild |
| --- | --- | --- | --- |
| F-4 | 1 | 0,9 | alter Allrounder |
| F-16 | 0,9 | 1,15 | klein und wendig |
| F-15 | 1,35 | 0,95 | gross, fliegt weit |
| F-22 | 1,25 | 1,1 | Tarnung 7 |
| F-47 | 1,6 | 1 | laut US-Luftwaffe rund 1000 Seemeilen Einsatzradius ([TWZ](https://www.twz.com/air/f-47-now-has-an-officially-stated-combat-radius-of-1000-nautical-miles)) |

- Die Reichweite gilt beim Abfangen, Angreifen und auf Patrouille, die Kreise am Flugplatz zeigen sie. Die Verhältnisse sind gerundet und fürs Spiel gewählt.
- **Angreifen:** Jäger wählen, Ziel antippen (oder das Schiff antippen und «Jäger schicken»). Schiffe trifft jeder, auch Truppenboote und Händler. Gebäude erst mit der Forschung «JDAM» und je nach Modell bis 70 bis 100 % der Reichweite (`deep`), am weitesten der F-15. Bomber fliegen 1,7-mal so weit (`bomb`).
- **Kreisen** (`setPost`, `f.post`): Auf eine freie Stelle getippt, kreist dort immer ein Paar, solange Krieg ist. Bis 45 Felder darum herum (`cap.sup`) halten feindliche Gräben 30 % weniger, der eigene Angriff geht 12 % schneller, der des Gegners 12 % langsamer (`air`, `airOver`). Das Paar bekämpft Flugzeuge und sieht dort auch Tarnflugzeuge.
- **Verteidigen, von selbst:** Höchstens zwei Jäger steigen auf (`guard`), wenn etwas auf eigenes Land, ein Schiff oder einen Flugplatz zufliegt, dazu ein Paar gegen ein Kriegsschiff näher als 45 Felder oder ein Truppenboot, das zu uns will (`autoStrike`). Am Flugplatz abschaltbar. Sonst startet nie etwas ohne Befehl.
- **Luftkampf:** 30 % entscheidet die erste Rakete von weitem, sonst fliegen die beiden 20 bis 30 s gegeneinander (begrenzte Kurven, Schräglage, Leuchtfackeln, lenkende Raketen), dann trifft der Sieger von hinten mit Rakete oder Kanone. Wer gewinnt, steht am Anfang fest (`duelOdds`).
- **Schiffe wehren sich** gegen anfliegende Raketen: ohne Ausrüstung mit der Kanone, mit «luft» mit eigenen Raketen, mit «laser» mit dem Laser. Die Abwehrrakete braucht Flugzeit, erst dann ist die andere weg. Vorbilder: [Phalanx](https://en.wikipedia.org/wiki/Phalanx_CIWS) und [SeaRAM](https://www.navy.mil/resources/fact-files/display-factfiles/article/2167555/searam-close-in-weapon-system-ciws-anti-ship-missile-defense-system/).
- **Bomben und Raketen der Jäger** (27.12.2026, Szene 324): Der Jet lässt sie mindestens 12, 16 oder 20 Zehntelsekunden Flug vor dem Ziel los (`drop`), und sie fliegen etwa so schnell weiter wie er. Vorher liess er sie fast über dem Ziel los und sie hingen in der Luft.
- **Tempo der Jäger** 0,56 statt 0,7 (`speed`), damit das Abfangen ruhig aussieht.
- Schiffe auf Posten liegen still, Begleiter fahren keine Runden mehr.

## Der Krieg an Land (`src/04g_front.js`, Zahlen `G.FRONT`, Plan 8, Schritt 3)
Langsam ist es nur dort, wo jemand verteidigt. Das Eingraben von selbst (`digOf`) und die Dichte zählen hier nicht mehr.
- **Gräben** (`p.gr`, Taste V, «Graben ziehen»): gezeichnet auf eigenem Land, 4 × 4 Felder pro Stück, 20 Sekunden bis fertig. Ein fertiger Graben kostet den Angreifer 1,6-mal mehr Verluste dazu und bremst ihn auf etwa ein Fünftel, das Feld daneben etwas weniger. Erlaubt sind 80 plus 2 pro Stadtstufe (seit 2.1.2027, vorher 30 plus 0,8) (`trenchRoom`), das Stück kostet 12 000 Gold und wird mit der Zahl teurer. «Grenze zu … sichern» zieht die Linie selber, zuerst bei den Städten (`trenchLine`). Wer den Boden erobert, ebnet den Graben ein.
- **Gegen Gräben** helfen Haubitzen und Raketenwerfer (Forschung «Geschütze»), A-10, Panzer und Bomben (`trenchHit`; ein getroffener Graben flickt sich in etwa vier Minuten).
- **Städte** ab Stufe 5 bremsen in einem Kreis um sich: je höher, desto länger (`townR`). Eine bombardierte Stadt hat weniger Stufen und fällt schneller.
- **Form des Angriffs** (`warMul`): Keil und Stück Front sind normal. Die ganze Front kostet bis 90 % mehr Verluste und Zeit, ausser über die Hälfte der Armee geht mit. Ein Keil unterwegs bleibt nicht mehr stehen, solange er Truppen hat.
- **Weniger Tote:** auf beiden Seiten 45 % von vorher, dafür dauert der Angriff auf der ganzen Front länger.
- **A-10**: helfen einem eigenen Angriff nur dort, wo man sie hinschickt (`casOver`).
- **Truppen sammeln** (`gather`): Eine Nation wartet 25 bis 45 Sekunden, bevor sie einen neuen Krieg oder Angriff beginnt. Liegt die Stelle im Kreis eines eigenen Radars, sieht man wo (`sees`).
- **Spion und Radar** (2.1.2027): Ein Spion zeigt für ein paar Minuten alle Gebäude, auch Flugabwehr und Silos, dazu Gold und Forschung. Was sich bewegt (Truppen, Flugzeuge, Schiffe), zeigt nur ein Radar (live im Kreis, für immer), ein Aufklärer oder ein Jet. Höchstens 2 Spione zugleich, Preis 0,3 Minuten vom Einkommen des Ziels, mindestens 3 Mio (`spyPrice`, `spyWhy`). Die Flugabwehr funktioniert ohne Radar.
- **Statistik** (`p.wst`, Fenster «Krieg»): Verluste beider Seiten mit Verlauf, Gold, Land, Wille, und ein Satz, was fehlt (`G.Krieg.tip`).

| Gemessen (`test/graben.js`, zwei gleich starke Reiche, Keil mit halber Armee, 73 Felder weit) | Zeit bis ans Ziel |
| --- | --- |
| offenes Land | 50 s |
| Graben | 75 s |
| Graben mit Haubitzen / mit A-10 / vorher bombardiert | 65 s / 64 s / 52 s |

Vorbild: In der Ukraine kamen Angriffe gegen vorbereitete Stellungen nur 15 bis 70 Meter am Tag voran ([CSIS](https://www.csis.org/analysis/russias-battlefield-woes-ukraine), nur die Zusammenfassung gelesen), im offenen Land viel schneller. Im Spiel ist der Unterschied kleiner, damit ein Reich zu besiegen bleibt.

### Abwehr am Boden (27.12.2026, `src/04j_abwehr.js`, Zahlen `G.ABWEHR`, Szene 330)
- **Streubomben** gibt es seit dem 31.12.2026 nicht mehr, dafür die Frontrakete (unten).
- **Bomber** legen über Truppen eine Reihe von fünf Bomben.
- **Versorgung treffen:** siehe «Die drei Angriffe».
- **Keile:** ein Gegenangriff nimmt höchstens die Hälfte eines Keils.
- **Aufgeben:** siehe «Kriegswille»: weisse Flagge, kein geschenktes Land (28.12.2026; vorher ging das Land Stück für Stück an den Sieger).
- **Truppenboot** (`boatWait`, 28.12.2026, Szene 339): lädt 1 s, fährt, liegt 1,5 s am Strand, dann erst wechselt das Land.
- **Landung** (`at.land`, `beach`, `beachMore`, 28.12.2026, Szene 338): Die Zeit pro Feld teilt sich über die Front, am Strand sind das am Anfang nur ein bis zwei Stücke, darum stand eine Landung 2 bis 5 Sekunden still. Jetzt zählt sie am Anfang wie eine Front von 110 Feldern, das klingt in 30 Sekunden ab. Sie gilt als schmaler Angriff wie ein Keil: keine Strafe für die ganze Front, Heimatabwehr erst ab dem 20-Fachen. Truppen, die man mit einem Klick nachschickt, stoppen sie nicht.

### Was ein Krieg kostet (27.12.2026, Szene 325)
Lenno: «Man überlegt sich, ob man einen Krieg macht, weil alles extrem teuer ist.» Alles steht auf der Seite «Finanzen».
- **Bereitschaft** (`warKeep`, `mob`): 8 % des Einkommens beim ersten Gegner, 4 % für jeden weiteren, höchstens 20 %. Dazu wie bisher Truppen im Angriff, Öl, Kriegsmüdigkeit und jede Waffe.
- **Jeder Schuss der Abwehr kostet** (`shotCost`), auch wenn das Gebäude längst steht: Abfangrakete einer Flugabwehr oder eines Schiffs am meisten, das Geschütz am wenigsten, der Laser nichts (`seaShot`).
- **Geschütz:** kleiner Kreis, billig. Holt langsame und einfache Raketen, trifft aber nicht immer, die neusten Marschflugkörper nur halb so oft, Hyperschall nie.
- **Berge:** Auf Hügeln reichen Flugabwehr und Radar 12 % weiter, auf Bergen 25 % (`high`, `highMul`). Der Hinweis steht beim Bauen.

## Handel, Druck und Preis des Krieges (`src/04h_handel.js`, Zahlen `G.HANDEL`, Plan 8, Schritt 4)
Seite «Handel»: zuerst das Land wählen, dann «Handeln», «Schicken» oder «Druck machen» (`src/07h_handel.js`).
- **Schicken** (Befehl `send`): Gold, Öl, Stahl, Technik, Panzer, A-10 an jeden, mit dem kein Krieg und kein Handelsstopp ist; Jäger und Bomber über «Verlegen». Wer etwas bekommt, mag dich lieber (10 bis 60 Punkte, je nach Wert), seine Feinde nicht.
- **Blockade eines Hafens:** seit dem 30.12.2026 weg (fühlte sich fehlerhaft an). Es bleibt «Seewege sperren».
- **Anfragen** (`askDeal`, Befehl `deal`): Man fragt ein Land selbst, kaufen oder verkaufen, auf Wunsch ein Viertel mehr. `dealHard` sagt, was gar nicht geht (Krieg, kein Weg), `dealMind`, ob es will. Die Antwort kommt nach 2 bis 4 Sekunden (`askTick`), ein Mensch entscheidet per Klick (`dealans`).
- **Fracht** fährt in echten Frachtern oder Flugzeugen; wer sie kapert, hat die Ladung.
- **Seewege sperren** (`hunt`, nur im Krieg): freie Zerstörer und U-Boote legen sich dorthin, wo die meisten Frachter von und zu seinen Häfen durchfahren, und kapern sie. Fährt gerade keiner, warten sie vor den Häfen. Nationen machen das, wenn ihre Flotte für eine Blockade zu klein ist.
- **Sanktionen** (`sanction`, Zahlen `H_.sank`): Man ruft die Welt auf, nicht mehr mit einem Land zu handeln, höchstens alle 3 Minuten. Es machen mit: Verbündete, seine Feinde, wer dich deutlich lieber mag als ihn, und gegen ein sehr grosses Reich alle, die nicht seine Freunde sind. Sie halten sich 8 Minuten daran. Es zählt nicht, wie viele es sind, sondern welchen Anteil der Weltwirtschaft sie haben (`q.sanK`): machen alle mit, kauft das Land 80 % teurer ein, verkauft 40 % billiger und hat 45 mehr Druck.
- **Druck** (`pressOf`, 0 bis 100): verlorener Wille (halb), Bomben (Anteil der zerstörten Stufen, höchstens 45, alle 10 s 3 % weniger), versenkte und gekaperte Frachter, grössere Armee (höchstens 20). Ab 30 verkauft das Land wieder Öl, Stahl oder Technik, ab 55 liefert es zehn Minuten lang umsonst oder zahlt 15 % seiner Einnahmen. Damit ist der Krieg zwischen beiden vorbei. Einen Menschen kann man nur fragen.
- **Krieg kostet zu Hause:** Tote machen kriegsmüde (`p.tireN`, bis 30 % weniger Steuern, erholt sich in etwa 11 Minuten). Angriffe kosten nur Gold, keinen Stahl (seit 28.12.2026). «Kriegswirtschaft» (`p.kw`): Waffen 20 % und Angriffe 25 % billiger, dafür 25 % weniger aus Städten und Fabriken; umstellen höchstens alle 2 Minuten.
- **Reparieren:** von selbst für Gold (40 % des Preises einer Stufe, mit «Bautrupps» die Hälfte); wer es ausschaltet (`p.autoRep` 0), klickt (`u.repWait`). Jede Bombe nimmt auch einer Stadt fix ihre Stufen ab; sind keine mehr da, ist sie weg (seit 2.1.2027, vorher blieb eine Stufe). Atomwaffen löschen jede Stadt. Jede verlorene Stufe kostet Menschen (`cityDead`, 29.12.2026). Gleise unter Bomben stehen 60 s still (`cutRails`, mit «Schnellgleise» 20 s). Wird ein Flugplatz oder Hafen getroffen, gehen Flugzeuge ohne Platz und Schiffe im Hafen mit.
- **Preise der Raketen:** Kurzstrecke 30 bis 60 Mio, Atombombe 2 Mrd, Wasserstoffbombe 6 Mrd, MIRV 25 Mrd (`G.WELT.arms`). In der Schlussphase 1,5, 4 und 12 Mrd (`armsLate`), dann sind auch neue Modelle und Träger billiger (`G.STUFEN.mkLate`).
- **Was eine Abwehr kostet und was ihr Knacken** (2.1.2027, Lenno: «Verteidigung ist meistens teurer, aber mit mehr Einsatz muss man durchkommen»). Im Schnitt, in Mio Gold, alles in einem Zug, mit Radar und mittlerer Forschung auf beiden Seiten; in Klammern die Zahl der Salven oder Flüge:

  | Abwehr | kostet | Marschflugkörper | Jets mit JASSM | B-52 | B-21 |
  | --- | --- | --- | --- | --- | --- |
  | 1 × Stufe 1 | 120 | 90 (2) | 24 (1) | 120 (2) | 70 (1) |
  | 1 × Stufe 4 | 360 | 110 (2) | 27 (2) | 260 (3) | 230 (1) |
  | 1 × Stufe 10 | 1110 | 540 (12) | 105 (7) | 1190 (11) | 1630 (3) |
  | 3 × Stufe 4 | 1440 | 610 (14) | 150 (9) | 1500 (15) | 1910 (5) |
  | 3 × Stufe 10 | 6210 | 2100 (47) | 555 (35) | 4780 (43) | 16250 (23) |

  Marschflugkörper und Jets mit «Fernangriff» sind der billige Weg, eine Abwehr Stufe um Stufe abzubauen, brauchen aber viele auf einmal, bevor sie nachlädt. Dann kommt der teure Bomber. Ein teurer Bomber direkt in eine volle Abwehr ist ein schlechtes Geschäft. Eine Abwehr der Stufe 1 schreckt eine B-21 nicht ab.
- **Ende:** Wer 25 % des Landes hat, gewinnt. Ist die Wirtschaft der Welt gross (`eraN` 40, gemessen am Reich in der Mitte, höchstens 4 Minuten hinter der Uhr: `eraLag`), beginnt die Schlussphase (`game.endAt`), und der Anteil sinkt in 30 Minuten bis 8 % (`winAt`, `G.HANDEL.win`, `winEra`, `winLast`). Die Zahl steht über der Rangliste. Auf ein grosses Reich gehen alle los, zuerst ab 11 %, mit grosser Wirtschaft erst ab 24 % (`G.AI_WELT.top`, `topEra`).
- **Vorbilder:** Konvois und Blockade aus Victoria 3 und Hearts of Iron, dort mit vielen Zahlen; hier ein Schiff vor dem Hafen und ein Balken. Kriegswirtschaft ist in Hearts of Iron ein Gesetz mit sechs Stufen, hier ein Schalter.

## Was eine Fabrik herstellt (`G.PROD`)
Klick auf die Fabrik: Man wählt ein Produkt. Daneben steht, was es pro Minute bringt, nach Abzug des Materials.

Seit dem 27.12.2026 nur noch drei (vorher sechs):

| Produkt | Braucht |
| --- | --- |
| Rohstoff des Gebiets (Öl, Stahl, Gold) | – |
| Güter | nichts, bringen Geld |
| Technik | Stahlwerk und Goldmine auf derselben Bahnlinie (`railMates`) |
| Panzer | Stahl, baut von selbst Panzer, 20 % billiger |

- **Marke:** Je mehr man von einem Produkt gemacht hat, desto mehr bringt es (5 Sterne, je 6 %).
- **Preis:** Macht die ganze Welt dasselbe, fällt er (0,7 bis 1,4).
- **Ausrichten** ab Stufe 4: Fliessband (25 % mehr, auch mehr Material) oder sparsam (45 % weniger Material).
- Nationen wählen nach denselben Zahlen (`aiProds`) und rüsten auch um (`aiRefit`).

### Woher die Ideen kommen
- **Victoria 3:** Die Herstellungsart stellt man direkt am Gebäude ein, die Forschung schaltet nur bessere frei ([Tagebuch der Entwickler](https://forum.paradoxplaza.com/forum/threads/victoria-3-dev-diary-5-production-methods.1480760)).
- **Conflict of Nations:** Einheiten haben Stufen von alt bis ultramodern, der Flugplatz ist nötig, um sie zu bauen ([Air Base](https://conflictnations.fandom.com/wiki/Air_Base)).
- **StarCraft und Age of Empires:** Mehrere Stufen am Gebäude; kleine Verbesserungen für alle, grosse nur für eine Einheit ([PC Gamer](https://pcgamer.com/age-of-empires-online-interview-tech-trees-and-civ-customization/2)).
- **Anno 1800:** Welche Rohstoffe die Insel hat, bestimmt, was man herstellt ([PC Gamer](https://pcgamer.com/anno-1800-tips-guide)).
- **Hearts of Iron IV** nur als Grenze: Die Baukästen für Flugzeuge sind zu viel für dieses Spiel.

Gelesen wurden Suchergebnisse mit Auszügen, nicht die ganzen Seiten.

## Nationen (`src/05c_weltai.js`)
- Zuerst Stadt, dann Fabriken in Gebiete, dann Häfen. Ein Teil des Einkommens geht in Waffen: 10 % am Anfang, mit wachsender Wirtschaft bis 45 %, im Krieg 60 %.
- Eine Nation greift andere Reiche erst an, wenn ihre Wirtschaft einen Krieg trägt (600 000 Gold pro Minute und 3 Stadtstufen). Danach beginnt jede nur einen Krieg aufs Mal, mit Pause dazwischen (4 Minuten, mit grosser Wirtschaft eine Dreiviertelminute) und nur gegen Reiche bis zum 1,3-Fachen der eigenen Truppen, mit grosser Wirtschaft bis zum 1,8-Fachen.
- **Antworten** (`threat`, `needLine`, `fitOut` in `src/05c_weltai.js`): Was der Gegner hat, bestimmt Forschung und Ausrüstung. Gegen Flugzeuge Flugabwehr und Kanonen, gegen Tarnbomber Tiefenradar, gegen U-Boote U-Jagd, gegen Gräben Haubitzen und A-10.
- **Druck:** Ihre Flotte blockiert die Häfen des Gegners, wenn sie stark genug ist. Jäger greifen Gebäude aus der Ferne an. Frieden gegen Tribut nehmen sie nur, wenn sie müde sind oder selber angegriffen werden. Frisst der Krieg viel vom Einkommen, stellen sie auf Kriegswirtschaft um. Wer gegen einen Riesen kämpft, bekommt Gold geschickt.
- Besitzt ein Reich mehr als 10 % der Welt, gehen die Nachbarn gemeinsam gegen es los (`giant`).

## Bedienung
Leiste oben: Einkommen, Vorräte, Panzer, Flugzeuge, Verträge. Ein Klick öffnet das Fenster mit den Seiten Finanzen, Güter, Chips, Handel, Armee, Hangar und Krieg. Ein Klick auf Fabrik, Flugplatz oder Hafen zeigt, was man dort wählen, kaufen und umrüsten kann. Shift + B zeigt, welches Gut auf Zügen, Schiffen und Flugzeugen unterwegs ist. Beim Bauen einer Fabrik sieht man die Kreise der Gebiete.

## Gemessen
Siehe `aenderungen.md` (Eintrag vom 26.12.2026), mit `node --max-old-space-size=4096 test/land.js 60 <startwert>`. Regeln: `node test/welt.js`.

## Anders als im Plan 6
- Bohrtürme und Minen gibt es nicht als eigene Gebäude: Eine Fabrik im Gebiet genügt. Weniger zu lernen.
- Elektronik, Nahrung und Luxus sind dazugekommen, Meerengen sperren und Kredite nicht.
- Eroberte Gebäude behalten ein Drittel statt die Hälfte, weil sonst der Sieger davonläuft.

## Quellen
- Wer Kriege gewinnt: [Penn State, militärische Stärke im Verhältnis](https://pure.psu.edu/en/publications/wallets-ballots-or-bullets-does-wealth-democracy-or-military-capa/)
- Kapitulation: [Hearts of Iron IV](https://raiderking.com/hoi4-hearts-of-iron-iv-how-to-win-wars/)
- Güter und Preise: [Victoria 3](https://www.gamedeveloper.com/design/deep-dive-modeling-the-global-economy-in-victoria-3)
- Wer vorne ist, läuft davon: [Game Developer](https://www.gamedeveloper.com/design/the-balance-of-power-progression-and-equilibrium-in-real-time-strategy-games), [PCGamesN](https://pcgamesn.com/civilization-vi/strategy-game-endgame-design)

## Die drei Angriffe (28.12.2026, `src/04l_angriff.js`, Zahlen `G.ANGRIFF`)
- **Ganze Front:** Knopf «Angreifen» wie immer.
- **Stück Front:** mit rechts der Grenze entlangziehen. Nur das leuchtende Land davor wird genommen, etwa so tief, wie das Stück lang ist. Eine Exklave geht immer als Ganzes: mit rechts hineinziehen.
- **Keil:** mit rechts ins Land ziehen. Doppelt so viele Truppen machen ihn fast doppelt so schnell, ein Graben hält ihn etwa doppelt so lange auf.
- Alles wird zuerst geplant (Dauer und Verluste stehen dran) und mit «Angreifen» gestartet. Esc verwirft.
- **Tempo** nach Kräfteverhältnis (`paceAt`): bei 1:1 dauert ein Feld 4,2-mal so lange wie nach den alten Zahlen, bei 2:1 3-mal, ab 4:1 1,1-mal.
- **Nachschub über Schienen** (`supplyTick`, `supplyAt`, seit 2.1.2027): Der Vorrat reicht 60 Sekunden, danach zählen die eigenen Gleise im Umkreis von 110 Feldern (mal Massstab der Karte). Das Land wird in Quadrate von 7 Feldern geteilt: 10 Quadrate mit einem fahrenden Gleis sind alles, was ein Angriff brauchen kann. Mehrere Gleise im selben Quadrat zählen einmal. Nur Stadt, Hafen oder Fabrik ohne Gleis: 0,3. Ganz ohne: 35 % mehr Verluste, 35 % langsamer. Eroberte Gebäude helfen erst nach 60 Sekunden. Ab 2,5:1 zählt es weniger, ab 4:1 gar nicht. Inseln und Exklaven werden nicht geschwächt. Am Schild des Angriffs stehen fünf Striche dafür.
- **Nachschub treffen:** Zerbombte Gleise fahren nicht und zählen so lange nicht. Ein Treffer nimmt dazu den mitgebrachten Vorrat für 40 Sekunden. Beim Angriff eines Gegners zeigt ein roter Ring das Gleis, das sich lohnt.
- **Stadt auf einem Gleis** (`railInto`): Ein Bahnhof auf oder dicht an einem eigenen Gleis wird in die Strecke eingefügt.
- **Städte** halten etwas weniger als vorher (`tLoss`, `tTime` in `G.FRONT`).

## Plan-Modus (2.1.2027, `src/04v_plan.js`, Zahlen `G.PLAN`, Szene 382)
- Schalter «Angriff planen» links, in der Leiste `#schlag` und in der Karte beim Rechtsklick. Ist er an, geht jeder Angriff in den Plan (`G.Schlag.take`, gefragt von `act` in `07_ui.js`). Schiffe verlegen, Patrouille eines Flugplatzes und Abfangen laufen sofort.
- Zwei Schritte: «Zuerst» (am Anfang die Schläge) und «Dann» (Truppen, Boote, A-10). Ein Klick schiebt einen Eintrag in den anderen Schritt. «Dann» startet beim Einschlag der Schläge aus «Zuerst»; sind dort nur Truppen, nach 15 Sekunden; ist «Zuerst» leer, sofort. Ein Schlag, dessen Silo nachladen muss, hält den zweiten Schritt nicht auf.
- Die Truppen vom Regler verteilen sich gleich auf alle Angriffe beider Schritte. Höchstens 12 Schläge, 4 Keile oder Stücke Front, 6 Fronten und Boote. Nur Keile und Stücke Front bereiten sich vor (35 % weniger Verluste nach einer Minute).
- Bezahlt wird beim Start. Was im zweiten Schritt nicht mehr geht, wird gemeldet, der Rest läuft.

## Lieferungen (1.1.2027, `src/04u_liefern.js`, Zahlen `G.LIEFER`, Szene 379)
- Kauft ein Mensch auf dem Weltmarkt (`mkt`), liegt die Ware nicht sofort im Lager: `p.ord`, dann ein Handelsschiff (`u.ord`, `u.tid` der Käufer) vom nächsten Hafen eines Landes, mit dem kein Krieg und kein Handelsstopp ist. Wer das Gut macht, zählt als doppelt so nah. Ohne Hafen oder ohne Weg: 15 Sekunden über Land.
- Mit dem Haken «von selbst kaufen» kommt Öl für eine Minute per Schiff, sobald weniger als eine halbe Minute da ist. Was dann noch fehlt, und Stahl und Chips beim Bauen, wird sofort gekauft.
- Nationen kaufen sofort. Ist ein Mensch mit Kriegsschiffen ihr Gegner (`watched`), kommt ihr Öl ebenfalls per Schiff. Wird eines gekapert, bekommen sie 90 Sekunden nichts vom Weltmarkt (`q.cutT`).
- Ein Schiff, dessen Weg zugeht (Krieg, Hafen weg), wird neu geschickt. Ein versenktes oder gekapertes ist verloren.
- Üblicher Preis (`G.WELT.level`): Öl 0,5, Stahl 0,5, Chips 1,3. Gebiete bringen dafür mehr (`yield`). Auf der Seite ist 100 % der übliche Preis.

## Öl und Weltmarkt (31.12.2026)
Zahlen in `G.OEL` (`src/04q_oel.js`). Öl gibt es an wenigen Orten, dafür viel davon. Wer keines mehr hat, dessen Schiffe und Flugzeuge stehen still und dessen Gebäude bringen die Hälfte, seine Angriffe dauern 30 % länger (`G.OEL.dry`, `slow`).
- **Ereignisse** (`game.mkE`): ab dem Alter 8 der Weltwirtschaft, frühestens alle 6 Minuten, sie wirken 4 Minuten auf den Preis von Öl oder Stahl.
- **Stellvertreterkriege** (`game.pxw`): höchstens drei auf einmal, jede Minute schickt jeder Helfer 8 % seines Einkommens einer Minute.
- **Hilfe des Spielers:** Gold im Wert von 1,2 Minuten Einkommen des Landes, dann liefert es sein Öl zum halben Weltpreis. Es braucht eine Verbindung (Grenze, Hafen, Bahn oder Flugplatz).

## Was man ganz ausbaut (31.12.2026)
Zahlen in `G.WEGE` (`src/04p_wege.js`). Die letzte Stufe jeder Art ist viel stärker (Schiffe: 60 % mehr Rumpf und Schaden; Jets: fast doppelt so gut im Luftkampf; Bomber: 6 Stufen mehr pro Treffer). Hat man schon eine Art fertig, kostet die letzte Stufe jeder weiteren das Dreifache, dann das Fünffache.

## Stützpunkte (31.12.2026)
Zahlen in `G.PACHT` (`src/04r_pacht.js`). Ein Stützpunkt ist ein Kreis im Land eines Verbündeten, höchstens 20 % seines Landes (alle zusammen), nicht um seine Hauptstadt.
- **Fairer Preis:** 5 % vom Einkommen des Gastgebers einer Minute, dazu 60 % davon mal der Anteil am Land. Mag er dich, geht es bis zur Hälfte billiger, mag er dich nicht, bis zur Hälfte teurer.
- **Bauen:** Hafen, Flugplatz, Silo, Flugabwehr, Radar. Keine Stadt, keine Fabrik.
- **Truppen:** nur die des Gastgebers. Wird sein Land erobert, fallen auch deine Gebäude dort.

## Warum (2.1.2027, `src/04w_warum.js`, `src/07s_warum.js`, Zahlen `G.WARUM`, Szene 400)
- Die Zahl neben dem Gold ist, was pro Minute übrig bleibt, ohne das, was man selbst baut, kauft, forscht und verschenkt.
- Alle zehn Sekunden merkt sich die Seite, woher das Geld kommt. Sie vergleicht jetzt mit vor zweieinhalb Minuten und zeigt höchstens drei Gründe, der grösste zuerst. Bei kleinen Änderungen (unter 8 %) bleibt die Zeile weg; auf der Seite «Finanzen» steht sie immer.
- Die Simulation merkt sich pro Gegenüber, was Seehandel und Verträge bringen und was gekapert wurde (`p.wy`: Betrag pro Minute und Ort). Das ändert keine Regel.
- Ein gescheiterter Angriff sagt, woran es lag: mehr Truppen beim Gegner, Gräben, fehlender Nachschub, kein Öl, Jäger über der Front (`verdict`).

## Abfangen (2.1.2027, `src/04za_abfang.js`, Zahlen `G.ABFANG`, Szene 404)
- **Befehl:** fremden Jet, Bomber oder Aufklärer anklicken, «Abfangen» (`{ k: 'abf' }`). Es startet ein Jäger vom Platz oder Träger, der ihn am besten erwischt (`catchAsk`): zuerst einer, der vor dem Angriff da ist, sonst der schnellste. Mit einem Jäger in der Hand reicht ein Klick auf das Ziel.
- **Mission zuerst:** Kann das Ziel noch abwerfen, bevor die Rakete bei ihm wäre (`dropIn`, `shotT`), wirft es ab. Erst danach wird gekämpft, und für den Heimweg neu gerechnet. Bei mehreren Zielen gilt das vor jedem Ziel.
- **Treffpunkt:** Der Jäger fliegt dorthin, wo er das Ziel trifft (`catchAt`), nicht hinterher. Er trägt keine Bomben und fliegt darum 1,1-mal so schnell wie ein gleicher Jet auf Mission, auch auf Patrouille. Ein alter Jet holt einen neuen so nie von hinten ein, ein gleich guter nur, wenn der andere nicht weit weg ist.
- **Kampf:** Raketen reichen je nach Modell 7, 9, 12, 15 und 20 Felder (F-4 bis F-47, `far`). Wer weiter reicht, schiesst zuerst (`firstShot`) und trifft zu 60 % × (1 − kürzere / weitere Reichweite), also F-47 gegen F-4 zu 38 %. Verfehlt er, gilt `duelOdds`: 30 % entscheidet eine Rakete, sobald beide einander erreichen, sonst der Luftkampf. Wer auf dem Heimweg erwischt wird, dreht um und kämpft (`u.turn`). Beides zusammen ist die gezeigte Chance (`fightOdds`). Für gleiches Geld gewinnt das neuere Modell zu 56 bis 77 % (F-47 gegen F-22 62 %). Bomber, Tarnjets und A-10 kämpfen nicht, auf sie wird zweimal geschossen (Chance 1 − (1 − h)²). Gezeigt ist gewürfelt.
- **Grenzen:** sehen muss man das Ziel (`planeFound`: Radar, Schiff, Flugabwehr, Jet, Satellit; Tarnung zählt). 6 s ohne Sicht, zu wenig Sprit für den Heimweg oder entkommen: Er kehrt um. Höchstens zwei Jäger auf ein Ziel.
- **Patrouille:** sucht sich ihre Gegner selbst, neu auch auf deren Heimweg, mit derselben Regel für die Mission.
- **Nationen** gehen gegen 30 von 100 Angreifern, nur ab 45 % Chance und wenn ein Jäger zu Hause bleibt.

## Meerengen (2.1.2027, `src/04x_enge.js`, `src/07t_enge.js`, Zahlen `G.ENGE`, Szene 401)
- Suezkanal, Gibraltar, Panamakanal, Strasse von Hormus, Strasse von Malakka, Bosporus (`G.STRAITS`). Auf anderen Karten gibt es keine.
- Wer dort ein Kriegsschiff auf Posten hat, und kein Feind von ihm hat eines dort, hält die Enge. Jeder Frachter eines Landes, mit dem er im Krieg ist, wird dort gekapert. U-Boote zählen nicht. Im Frieden fährt jeder durch.
- Es gibt keinen Knopf zum Sperren: Es ergibt sich aus Schiffen und Krieg. Aufmachen heisst Schiffe versenken oder eigene schicken.
- Ein Klick auf die Enge zeigt, wer pro Minute durchfährt. Ein Klick auf ein Land fragt nach, der zweite erklärt den Krieg. Dasselbe per Rechtsklick auf ein Land oder einen Frachter (Befehl `krieg`).
- Nationen im Krieg schicken einen freien Zerstörer an die Enge, durch die am meisten Frachter des Gegners fahren (`src/05d_planai.js`).
- **Grosse Ölfelder** (`G.OILFIELDS`): 13 Orte der echten Welt, andere Länder haben kein Öl und kaufen es auf dem Weltmarkt oder über Verträge. Ertrag 1,5-mal (`W_.bigOil`).

## Bitten (2.1.2027, `src/04y_bitte.js`, `src/07u_bitte.js`, Zahlen `G.BITTE`, Szene 402)
- Drei Bitten: «Hilf mir gegen X» (nur im Krieg mit X), «Greif mit mir X an» (danach sind beide im Krieg), «Verkauf X nichts mehr» (Embargo, 8 Minuten). Die Antwort kommt nach zwei bis fünf Sekunden mit Grund. Vor der Frage steht, was sie wohl sein wird.
- Ja sagt ein Land, das den Fragenden genug mag (Bündnis zählt viel, Freundschaft mit X dagegen), selbst keinen ernsten Krieg hat (seine Gegner zusammen höchstens 80 % seiner Truppen), X erreicht und X nicht zu stark findet. Nach einem Ja hilft es demselben fünf Minuten lang nicht nochmals.
- «Verbündete rufen» fragt alle Verbündeten auf einmal. Eine angegriffene Nation ruft einen ihrer Verbündeten. Wer so in den Krieg kommt, löst keinen weiteren Hilferuf aus.
- Menschen werden mit Ja und Nein gefragt, mit einem Satz zur Folge. Ein Nein kostet etwas Ansehen.
- Wer ein Bündnis bricht, gilt 10 Minuten als Verräter: keine Hilfe, keine neuen Verträge, laufende mit Nationen enden.

## Spitzen-Chipwerk (2.1.2027, `src/04z_chipwerk.js`, Zahlen `G.TOP`, Szene 403)
- Normale Chips kauft und verkauft weiterhin jeder. Spitzen-Chips (ganze Stücke, `p.tc`) kommen nur aus einem Spitzen-Chipwerk: eine Chipfabrik ab Stufe 15, dazu die Forschung «Nanochips» und 1,2 Mrd Gold. Höchstens zwei auf der Welt, das zweite frühestens 10 Minuten nach dem ersten.
- Ein Werk macht zwei pro Minute, das Lager fasst 12. Ein B-21 braucht zwei, Stufe 10 der Flugabwehr einen. Ohne sie bleiben B-2 und Stufe 9.
- Wer keines hat, fragt den Besitzer: zwei Stück für 240 Mio. Er sagt Nein bei Krieg, schlechtem Ruf, leerem Lager oder wenn der Käufer viel grösser und nicht verbündet ist.
- Erobert arbeitet es für den Eroberer, unter Stufe 8 zerbombt ist es für alle weg. Ohne die Option «Chips» gibt es das alles nicht.
