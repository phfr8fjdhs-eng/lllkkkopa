# Spielmodus «Langes Spiel» (seit 26.11.2026)
Ein eigener Modus neben «Klassisch», auf dem Startbildschirm unter «Spielmodus». Option `opts.lang`, im Spiel `game.lang`. Das klassische Spiel bleibt unverändert: Jede Regel des Modus steht im Code hinter `this.lang`, die Zahlen in `G.LANG` (`src/03_game.js`). Code der eigenen Regeln: `src/04c_lang.js`. Test: `node test/lang.js`, Gleichlauf `node test/det.js lang`, Eingraben `node test/kampf.js lang`.

## Ziel
Ruhiger, mehr Zeit zum Planen, taktischer. Runden von höchstens **60 Minuten** (28.11.2026, vorher etwa 70). Bündnisse, Infrastruktur im eigenen Land und Abschreckung mit Atomwaffen sollen wichtig werden, und Heer, Marine und Luftwaffe sollen gleich gut möglich sein. Das späte Spiel soll nicht aus Stapeln bestehen (Flugabwehr, Truppen), und wer einmal nicht aufpasst, soll nicht sofort verloren haben.

Die Regel aus `doku/vision.md` (Runden höchstens etwa 40 bis 45 Minuten) gilt für das klassische Spiel; dieser Modus ist bewusst länger.

## Pakete
1. Tempo, Vorbereitung, Verteidigung, Abwehr (gebaut 26.11.2026, Teile 1a bis 1f unten)
2. Bomben, Raketen, Bedienung (gebaut 26.11.2026, unten)
3. Nebel, Aufklärung, Bündnisse (gebaut 26.11.2026, unten)
4. Forschung (gebaut 26.11.2026, unten)
5. Luftwaffe (gebaut 26.11.2026, unten)
6. Marine
7. Im eigenen Land
8. Inseln als Stützpunkte

Nach jedem Paket werden ein paar Runden gespielt und die Zahlen abgestimmt. Alle Zahlen hier sind Startwerte.

## Entscheidungen für spätere Pakete (26.11.2026)
- **Nebel (Paket 3):** Namen der Länder sind immer sichtbar. Truppen nur als grobe Schätzung (zum Beispiel beim Darüberfahren); genauer durch Spione (laufend oder als wiederholte Meldungen), gute Bündnisse und Forschung.
- **Tarnbomber (Paket 5):** trägt eine normale Atom- oder Wasserstoffbombe (wirkt auf Truppen und Gebäude). Er darf nicht von einer Flugabwehr der Stufe 2 sofort abgeschossen werden: Regel noch auszuarbeiten (etwa ein toter Winkel direkt über der Flugabwehr, Erfassen braucht Zeit, oder er wirft viele kleine Bomben).
- **Rüstungsindustrie (Paket 7):** ja.
- **Inseln (Paket 8):** Liste vom 26.11.2026 gilt: Malta, Zypern, Kreta, Korsika, Sardinien, Azoren, Kanaren, Kapverden, Bermuda, Ascension, St. Helena, Falklandinseln, Island, Färöer, Diego Garcia, Seychellen, Mauritius, Sri Lanka, Andamanen, Okinawa, Guam, Midway, Hawaii, Wake, Tahiti.

## Paket 9: Masse allein gewinnt nicht (28.11.2026)
Problem: Im langen Spiel gewann, wer am meisten Truppen produzierte. Erobertes Land und Städte zählten sofort voll ins Truppen-Limit, und so wuchs der Grösste immer schneller. Die anderen Funktionen lohnten sich nicht. Code: `src/04c_lang.js` (Abschnitt «Paket 9»), Zahlen in `G.LANG`.

- **3. Fassung (28.11.2026, gilt):** Es gibt kein Zeitlimit, Blackout wollte keines. Besetzt ist Land nur noch 2 Minuten (`occTicks` 1200) und zählt dabei zu 70 % (`occShare`). Kriegsmüdigkeit 0.5, höchstens 25 %. Die Limit-Formel für die Fläche ist wieder die klassische (Felder^0.6 · 1000), Städte zählen 300K statt 250K. Sieg ab 60 % der Welt (`winShare`; seit 29.11.2026 40 %, siehe «Zweites Testspiel»). **Spätes Spiel** (`langLate`): Ab Minute 35 (`lateFrom`) laufen die Bremsen über 10 Minuten aus (`lateSpan`). Ab Minute 45 zählt besetztes Land voll, es gibt keine Kriegsmüdigkeit mehr, und das Eingraben wirkt nur noch halb (`lateDig`). **Totaler Krieg** (Forschung, Heer Stufe 5): seit 28.11.2026 wie jede Forschung mit Punkten in einer Uni (900 Punkte, seit 29.11.2026 500, `tierCost`), kein Gold mehr (vorher 300 Millionen Gold). Danach gehören erobertes Land und Städte einem sofort, ohne Kriegsmüdigkeit. Nationen kaufen ihn, wenn sie das 1.5-Fache haben. Gemessen auf der Erde (60 Minuten): Startwert 3 Sieger Kolumbien nach 44 Minuten, Startwert 7 Spitze 56 %, Startwert 5 Spitze 45 %.
- **2. Fassung (ersetzt)**, weil die erste zu stark bremste: besetzt 3 statt 5 Minuten, zählt zu 50 % statt 10 %, Kriegsmüdigkeit halb so stark (höchstens 40 %), Limit Felder^0.55 · 1585. **Mehr Gold:** Grundgold × 1.5, dazu 3 Gold pro Tick und Stadtstufe (`gold`, `cityGold`, `goldRate`). **Höchstens 60 Minuten:** Sieg schon ab 60 % der Welt (`winShare`, klassisch 80 %). Nach 60 Minuten Spielzeit gewinnt das grösste Land, kein Bot (`endTicks` 36000), und 10 Minuten vorher kommt eine Warnung. Gilt nicht im Feldzug. Die Zahlen unten sind die erste Fassung.
- **Besetztes Land** (`langTake`, `langOcc`, `game.taken`): Land, das man einem Menschen oder einer Nation abnimmt, ist 5 Minuten besetzt (`occTicks` 3000) und zählt nur zu 10 % ins Limit (`occShare`). Land ohne Besitzer und Land von Bots zählt sofort voll. Nimmt der alte Besitzer noch besetztes Land zurück, zählt es für ihn sofort.
- **Eroberte Stadt:** zählt 5 Minuten gar nicht ins Limit (`u.taken`, `p.occLv`). Auf der Karte ist sie ausgegraut, ein weisser Kreis füllt sich (`occRing` in `src/06_view.js`).
- **Kriegsmüdigkeit** (`p.weary`): Wachstum × (1 − 2 · besetzte Felder / alle Felder), höchstens 60 % weniger (`weary`, `wearyMax`).
- **Limit** (erste Fassung; heute siehe «Land bringt kaum Truppen»): 2 · (Felder^0.5 · 2500 + 50000) + Stadtstufen · 300000 (klassisch Felder^0.6 · 1000 und 250000). Bei 10 000 Feldern gleich wie klassisch, darüber weniger, Städte zählen mehr (`langMax`).
- **Forschung gibt Truppen:** jede erforschte Stufe + 1 % Limit, höchstens + 25 % (`techTroops`, `techTroopsMax`, `p.techN`).
- **Forschungsgeld** (Befehl `{k:'fund', v}`, `p.fund`): im Forschungsfenster Aus oder Stufe 1 bis 4. Jede Uni, die forscht, kostet zusätzlich 100 / 300 / 700 / 1500 Gold pro Tick und forscht 1.5 / 2 / 2.5 / 3-mal so schnell (`fundCost`, `fundMul`). Ohne genug Gold forscht sie im normalen Tempo. Bewusst gegen den Entwurf in `doku/forschung-entwurf.md` («Gold ist keine Quelle»): Blackout wollte Gold als Antrieb. Der Ertrag nimmt ab, Stufe 4 kostet 15-mal so viel wie Stufe 1 für das Doppelte.
- Gilt auch in der Version «Rohstoffe», wenn dort «Langes Spiel» gewählt ist (derselbe Code).
- **Gemessen** (`LANG_SPIEL=1 node test/spieler.js grenzland 40 3`, Erde): vorher nach 40 Minuten Russland 73 % der Welt, 6 Länder übrig. Nachher Spitze 13 %, 16 Länder übrig. **Beobachten:** Möglicherweise bremst es jetzt zu stark, um in etwa 70 Minuten zu gewinnen. Dann `occShare`, `weary` oder `tileExp` lockern.
- Szene 149, Test `node test/lang.js`.

## 1a. Die Welt wirkt grösser (26.11.2026)
Alles auf dem Meer und in der Luft ist langsamer und reicht weniger weit, der Bodenkampf bleibt im Tempo (seit 15.12.2026 nicht mehr gegen Reiche, siehe «Angriffe auf Länder langsamer» unten). So wirken Meer und Entfernungen im Verhältnis zum Land grösser, ohne dass die Karte mehr Felder bekommt.

| Was | Faktor | Erde (Massstab S = 1) |
| --- | --- | --- |
| Schiffe: Handel, Transportboote, Kriegsschiffe (`game.pace`) | `G.LANG.world` = 0.5 | 0.5 statt 1 Feld pro Tick, Atlantik etwa 160 s statt 80 s |
| Atombombe, Wasserstoffbombe, Marschflugkörper, MIRV-Sprengköpfe (`R.nukeSpeed`) | `G.LANG.air` = 0.4 | 2.4 statt 6 Felder pro Tick, Atlantik etwa 33 s statt 13 s |
| Abwehrrakete der Flugabwehr (`sammSpeed`) | 0.4 | wie die Bomben, damit das Abfangen gleich aufgeht |
| Reichweite der Flugabwehr (`samRange`) | 0.5 | 35 bis 75 statt 70 bis 150 Felder |
| Kriegsschiffe: Schussweite, Patrouille, Reparatur in Hafennähe | 0.5 | |
| Reichweite der Häfen (Frachter, Massengut, Container) | 0.5 | 175 / 350 / 700 statt 350 / 700 / 1400 |
| Züge, Granaten, Bodenkampf, Gebäudeabstand, Sprengradien | 1 | unverändert |

- Züge und Granaten haben dafür ein eigenes Tempo (`game.pace0`). Sonst würde das Bahngold halbiert, und Granaten wären langsamer als die Schiffe, die sie treffen sollen.
- Silos haben noch keine Reichweite; die kommt mit Paket 2.
- **Beobachten:** Mit der halben Hafenreichweite gibt es weniger Handelswege und damit weniger Seegold. Fehlt das spürbar, wird das Gold pro Fahrt erhöht, nicht die Reichweite (Paket 6 macht Seehandel ohnehin wertvoller).
- Szene «Änderungen» 121.

## 1b. Marsch und Grenze (26.11.2026)
- **Marsch langsamer:** 4 s statt 2 s pro Zelle offenes Land (`G.LANG.march` = 40 Ticks). Schienen helfen weiter, aber weniger: in der Zelle der Schiene 0.3, eine daneben 0.5, zwei daneben 0.8 (klassisch 0.2 / 0.45 / 0.75, `G.LANG.rail`). Grosse Länder brauchen damit von selbst länger, um Truppen über weite Wege zu verlegen.
- **Dichte des Nachbarn nur an der Grenze:** Die dunklere Schattierung dichter Truppen zeigt ein fremdes Reich nur bis 2 Zellen (32 Felder) hinter der eigenen Grenze (`G.LANG.seeCells`), ebenso die Angabe «Truppen … × so dicht» beim Darüberfahren. Verbündete ganz. Nur Anzeige (`shadeScan` in `src/06_view.js`, `shadeNear`); tiefer sieht man mit Aufklärung (Paket 3).
- **Meldung «Truppen sammeln sich an deiner Grenze (X)»** (`langMass` in `src/04c_lang.js`): Alle 5 s misst die Simulation, wie dicht ein Nachbar entlang der gemeinsamen Grenze steht (1 = sein Schnitt). Gemeldet wird, wenn diese Dichte gegenüber dem dünnsten Moment der letzten Minute um mindestens 50 % steigt, über dem 1.5-Fachen seines Schnitts liegt und dort mindestens 3 % der eigenen Armee dazugekommen sind; dann 90 s Ruhe für diesen Nachbarn. Wachstum des ganzen Reichs zählt nicht, es hebt alle Zellen gleich. Nationen stehen gleichmässig und lösen sie darum nicht aus.
- Szene 122.

## 1c. Abnutzung bei Überdichte (26.11.2026)
- `langWear` in `src/04c_lang.js`, alle 5 s je Reich mit Netz. **Front** sind die eigenen Zellen, die an das Land eines Menschen oder einer Nation grenzen, mit der man nicht verbündet ist.
- Ab Minute 20 (`G.LANG.wearFrom`) verliert eine Frontzelle, die mehr als doppelt so dicht steht wie der Schnitt der eigenen Front (`wearOver`), 1 % des Überschusses pro Minute (`wear`):

  Verlust pro Minute = 0.01 · (1 − Versorgung) · (Truppen der Zelle − 2 · Frontschnitt).
- **Versorgung** 0 bis 1 (`langSupply`): Schiene in der Zelle 1, daneben 0.7, zwei daneben 0.3; eigene Stadt in derselben oder der Nachbarzelle 0.4 + 0.15 · Stufe (ab Stufe 4 voll), zwei Zellen weg die Hälfte; Hafen 0.6. Volle Versorgung heisst keine Abnutzung.
- Eine Meldung sagt es, höchstens alle 5 Minuten.
- Gleichmässige Dichte kostet nie etwas, ebenso alles bis zum Doppelten. Ein eigenes Versorgungsdepot kommt mit der Forschung (Ausbau «Infrastruktur», Paket 4).
- Szene 123 (dort gilt die Abnutzung sofort).

## 1d. Eingraben und Verteidigungsposten (26.11.2026)
- **Eingraben** (`digOf`, `digLose`): Jede Zelle eines Reichs mit Netz gräbt sich in 2 Minuten ein (`digTicks`), neues Land beginnt bei 0. Ganz eingegraben verliert ein Angreifer dort 3-mal so viele Truppen (1 + `digLoss` 2) und braucht 1.75-mal so lange (1 + `digTime` 0.75). Jedes verlorene Feld nimmt der Zelle 0.4 % davon (`digDrop`): Ein Durchbruch gräbt die Verteidigung auf.
- **Verteidigungsposten:** Radius 1.5-mal so gross (`postR`), Verluste des Angreifers × (5 + 3 · Stufe) statt × (3 + 2 · Stufe), Zeit × (1 + 3 · Stufe) statt × (1 + 2 · Stufe); ein Feld in seinem Umkreis zählt mindestens doppelt so dicht (`postDens`), auch wenn dort kaum Truppen stehen. Kosten wie bisher in Gold.
- Beim Darüberfahren über eigenes Land steht «eingegraben X %».
- **Gemessen** (`node test/kampf.js lang`, ganze Front mit allen Truppen gegen eine Nation mit 80K auf 3000 Feldern):

| Angreifer | frisch | eingegraben |
| --- | --- | --- |
| 1.5-fach | erobert | steckt bei 23 % |
| 2-fach | erobert | steckt bei 43 % |
| 2.5-fach | erobert | steckt bei 71 % |
| 3-fach | erobert | erobert |

  Erste Fassung (Verluste × 2, Zeit × 1.5, 2 % pro verlorenem Feld): eingegraben reichte schon das Doppelte, weil die breite Front jede Zelle schnell aufgrub.

## 1e. Zwei Flugabwehren (26.11.2026)
Im klassischen Spiel gibt jede Stufe einer Flugabwehr einen Abfangschuss mehr: Eine einzelne der Stufe 10 hält alles auf, verteilte der Stufe 1 bringen nichts. Im Modus gibt es darum zwei Arten (`samCan`, `samShotsOf`, `samReload` in `src/04c_lang.js`; im Spiel Flugabwehr mit `u.cls` 0 oder 1, auf der Seite die Nummer 4.5 für die Raketenabwehr wie 7.5 für das Schlachtschiff):

| | kleine Flugabwehr (Taste `6`) | Raketenabwehr (Taste `J`) |
| --- | --- | --- |
| trifft | Marschflugkörper, Kurzstreckenrakete und die anderen konventionellen Waffen aus dem Silo, keine Flugzeuge (seit 27.11.2026, A3) | Atombombe, Wasserstoffbombe, MIRV-Sprengköpfe; ab Stufe 3 Bomber und Aufklärer, ab Stufe 5 mit «Gegen Tarnbomber» auch Tarnbomber |
| Schüsse pro Salve | 2 pro Stufe (`samShots`) | 1 + ⌊Stufe / 4⌋: Stufe 1: 1, 4: 2, 8: 3, 10: 3 |
| Nachladen | 9 s | 9 s · 8 / (Stufe + 7): Stufe 1: 9 s, 10: 4.2 s |
| Reichweite | wie bisher mit der Stufe, × 0.5 (1a) | ebenso |
| Preis | wie bisher | × 1.5 (`abmCost`), teilt die Preisleiter mit der kleinen |

- **Abnehmender Schutz:** Steht eine eigene Flugabwehr derselben Art schon in Reichweite, lädt die neuere halb so schnell nach, bei zwei älteren ein Viertel so schnell und so weiter (`abmStack` 0.5). Gerechnet nur, wenn eine gebaut, zerstört oder erobert wird (`samSig`).
- Bauleiste: Die Zahl auf der Flugabwehr zeigt die Abwehrschüsse dieser Art zusammen. Auf der Karte ist die Raketenabwehr ein Sechseck mit zwei Raketen, die kleine bleibt die Raute.
- Nationen bauen im Modus zuerst eine Raketenabwehr, dann eine kleine.
- Szene 124.

## 1f. Bomben auf Städte, Evakuieren, Schutzräume (26.11.2026)
Eine Stadt trägt die Bevölkerung: Truppen-Limit und Wachstum. Ihre **Bevölkerung** ist ihr Anteil am Truppen-Limit, so voll gefüllt wie das ganze Land: 250K · Stufe · Truppen / Limit (`cityPeople`).
- **Treffer** (`cityHit` in `src/04c_lang.js`, aus `detonate`): Eine Stadt im inneren Sprengring verliert einen Anteil ihrer Stufen (`G.LANG.cityHit`), im äusseren Ring die Hälfte davon, immer mindestens eine. Ihre Bevölkerung stirbt (im äusseren Ring die Hälfte). Das Feld der Stadt bleibt beim Besitzer, solange sie steht.

| Bombe | Stufen weg (innen) |
| --- | --- |
| Sprengkopf (MIRV) | ¼ |
| Atombombe | ½ |
| Wasserstoffbombe | alle (Stadt weg) |

- **Reparatur** (seit 25.12.2026, `cityHurt`, `langRepair`, Szene 278): Steht die Stadt nach einem Treffer noch (Bombe, Marschflugkörper, Kurzstreckenrakete, Bomber), repariert sie sich von selbst. Die verlorenen Stufen kommen eine nach der anderen zurück, in 45 s + 15 s pro Stufe, höchstens 3 Minuten (`repBase`, `repLv`, `repMax`). Preis: pro Stufe 5 % ihres Kaufpreises, mindestens 10K, zusammen höchstens 45 s Grundeinkommen (`repShare`, `repMin`, `repCap`), laufend abgezogen und in den Kriegskosten gezählt. Bis alles fertig ist, trägt die Stadt halb so viel zum Wachstum der Truppen bei (`repGrow`, `p.repW`). Ohne Gold wartet die Reparatur. Wird die Stadt erobert, bleibt sie, wie sie ist. Gilt für alle, auch Nationen und Bots.
- **Evakuieren:** Fliegt eine feindliche Atombombe, Wasserstoffbombe, ein MIRV oder Sprengkopf auf eine eigene Stadt, erscheint oben eine Zeile mit «Evakuieren» und den Sekunden bis zum Einschlag (`cityThreat`, Befehl `{k:'evac', t}`). Evakuiert sterben nur 33 % der Bevölkerung der Stufe nach dem Treffer (`evacDie`). Dafür trägt die Stadt 60 s nichts zum Wachstum bei (`evacStop`) und kommt danach über 3 Minuten langsam zurück (`evacBack`); gerechnet alle 5 s als Anteil am Wachstum (`langEvacW`, `p.evacW`). Ein Befehl gilt 90 s (`evacHold`).
- **Schutzräume:** ein Ausbau der Stadt in ihrer Ausbaukarte, einmalig 250K (`shelterCost`, Befehl `{k:'shelter', t}`), kein eigenes Gebäude. Halbieren verlorene Stufen und Tote.
- Beispiel (Szene 125, Stadt Stufe 10, Atombombe genau darauf): evakuiert Stufe 10 → 5 und 4.6K Tote; mit Schutzräumen, nicht evakuiert, Stufe 10 → 7 und 15.5K Tote.
- Zivilschutz (automatisches Evakuieren) kommt mit der Forschung (Paket 4). Der **Zweitschlag** kommt mit Paket 2, weil es erst dort eine Vorbereitungszeit für Atomwaffen gibt.
- Marschflugkörper zerstören eine Stadt noch wie bisher; der Marschflugkörper nimmt mit Paket 2 einen Anteil der Stufen.
- Szene 125.

## Paket 2: Bomben, Raketen, Bedienung (26.11.2026)
Code: `src/04c_lang.js` (Abschnitt «weapons»), Haken in `buildCheck`, `build`, `launch`, `detonate` (`src/04_units.js`), Zahlen in `G.LANG`.

### 2a. Atomwaffen als Abschreckung
- **Preis:** Atombombe und Wasserstoffbombe 8-mal so teuer (6M, 40M), MIRV 4-mal (100M, jeder weitere 60M mehr) (`nukeCost`).
- **Erst spät:** Atombombe ab Minute 30, Wasserstoffbombe ab 45, MIRV ab 60 (`nukeFrom`, `weaponWhy`).
- **Scharfmachen** (`armSilo`, `langArmTick`): Eine Atomwaffe startet nicht sofort. Das Silo macht sie 30 s (Wasserstoffbombe 45 s, MIRV 60 s) scharf (`arm`), solange kann es nichts anderes. Alle sehen das: ein pulsierender roter Ring mit «☢ X s» am Silo und die Meldung «Raketensilo von X macht eine Atombombe scharf». Mit dem Nebel (Paket 3) sieht es nur, wer das Silo sieht.
- **Zweitschlag** (`langNukeHit`): Wer von einer Atomwaffe getroffen wird, dessen Silos, die gerade eine Atomwaffe scharfmachen, feuern sofort.
- **Ächtung** (`langLaunch`): Wer eine Atomwaffe startet, verliert alle Bündnisse, 10 Minuten keinen Handel (`canTrade`), und jeder Angriff auf ihn verliert so lange nur 1 / 1.25 so viele Truppen (`outlawHit`). Hinter seinem Namen steht «✖».
- **Atommacht** (`nuclearPower`): Ab Minute 30 trägt jeder mit einem Silo «☢» hinter dem Namen, für alle sichtbar.
- Atomwaffen werden nicht verbessert (keine Forschung dafür).

### 2b. Konventionelle Waffen
| Waffe | Preis | Reichweite (Erde) | Wirkung | Abfangen |
| --- | --- | --- | --- | --- |
| Marschflugkörper | 350K, +25 % für jeden in den letzten 30 s | 300 | nimmt Gebäuden im Umkreis ¼ ihrer Stufen (mindestens 1, Stufe 1 fällt; Schutzräume halbieren) | kleine Flugabwehr, halbe Reichweite |
| Kurzstreckenrakete | 500K | 150 | wie der Marschflugkörper, 4-mal so schnell wie eine Atombombe | kleine Flugabwehr, nur ein Viertel der Reichweite |
| Streubombe | 400K | 300 | tötet Truppen in einem grossen Gebiet, nimmt kein Land, lässt Gebäude stehen | kleine Flugabwehr, halbe Reichweite |
| Bunkerbrecher | 600K | 300 | zerstört Gebäude in einem kleinen Kreis ganz, auch mit Schutzräumen | ebenso |
| Thermobare Bombe | 1.5M | 300 | mittleres Gebiet, Truppen und Gebäude, Städte verlieren gut ein Drittel ihrer Stufen; keine Verstrahlung, keine Ächtung | ebenso |
| Atombombe | 6M | 800 | wie bisher, Städte siehe 1f | Raketenabwehr |
| Wasserstoffbombe | 40M | 1500 | wie bisher | Raketenabwehr |
| MIRV | 100M | ganze Welt | wie bisher | Sprengköpfe: Raketenabwehr |

- Keine Verstrahlung bei allen konventionellen Waffen. Bunkerbrecher und thermobare Bombe sind in Paket 4 eine «ODER»-Wahl der Forschung; bis dahin gibt es beide.

### 2c. Reichweite ab dem Silo
- Jede Waffe reicht nur so weit vom Silo (`range`, in Feldern der 5600 Felder breiten Erde, umgerechnet auf die Breite der Karte, aber mindestens wie auf einer 2400 breiten Karte, `rangeW`, sonst reicht auf kleinen Karten kaum etwas). Auf einer 320 breiten Karte: Kurzstrecke 64, Marschflugkörper 129, Atombombe 343, Wasserstoffbombe 643 Felder.
- Gewählt wird das nächste geladene Silo in Reichweite; sonst «Kein Silo in Reichweite». Beim Zielen zeigen gestrichelte weisse Kreise die Reichweite jedes eigenen Silos.
- **Silo wählen:** Mit einer Waffe am Mauszeiger ein eigenes Silo (seit 27.11.2026 auch ein U-Boot, A7) antippen wählt es für die nächsten Schüsse (weisser Ring), nochmals antippen nimmt die Wahl zurück. Befehl `build` mit `s` (Silo).
- Ein Silo, das feuert, verrät seinen Standort: gilt mit dem Nebel (Paket 3).

### 2d. Bedienung
- **Waffenleiste** (bis 27.11.2026, seither vier Gruppen, B1): Taste `R` (oder der erste Knopf der Leiste, «Waffen» / «Bauen») schaltet die Bauleiste auf die Waffen um: `1` Marschflugkörper, `2` Streubombe, `3` Bunkerbrecher, `4` thermobare Bombe, `5` Kurzstreckenrakete, `6` Atombombe, `7` Wasserstoffbombe, `8` MIRV. In der Bauleiste stehen dann nur Gebäude und Schiffe (wie bisher `1` bis `8`, dazu `J` Raketenabwehr).
- **Schläge planen:** Shift + Klick mit einer Waffe setzt ein Ziel (gelbes Fadenkreuz mit Nummer und Linie zum Silo), bis 12. `Enter` feuert alle zusammen, `Backspace` nimmt das letzte weg, `Esc` verwirft alle. Die Simulation (`salvo`, `langSalvoTick`) startet jede Waffe so, dass alle gleichzeitig einschlagen (Scharfmachen eingerechnet); jede wird beim Start geprüft und bezahlt. Das ist die Antwort auf starke Flugabwehr, die pro Salve nur wenige abschiesst.
- Szenen 126 (Abschreckung) und 127 (konventionelle Waffen).

## Paket 3: Nebel, Aufklärung, Bündnisse (26.11.2026)
### 3a. Nebel (nur Anzeige)
- Code: `fogScan`, `fogHides`, `drawFog`, `G.troopsSeen` in `src/06_view.js`. Das Raster ist das der Aufstellung (Zellen 16 × 16 Felder, statt der besprochenen 8 × 8: es ist schon da, und auf der Erde sind es so etwa 60 000 Zellen).
- **In Sicht** ist, was höchstens 3 Zellen (etwa 50 Felder) vom eigenen Land entfernt liegt, in Schritten gezählt, nicht im Kreis (`G.LANG.fogSee`); dazu das Land von Verbündeten nach 3 Minuten samt Rand, der Kreis der eigenen Radare (und derer von Verbündeten nach 6 Minuten) und das ganze Land eines Reichs, in dem ein eigener Spion ist.
- **Im Nebel** sieht man nur, wem das Land gehört, den Namen und (seit 30.11.2026) die zivilen Gebäude: Städte, Fabriken und Häfen. Keine militärischen Gebäude (Verteidigungsposten, Silos, Flugplätze, Flugabwehr, Radar, Tarntürme), keine Schiffe, Bomben, keine Dichte. In der Version «Rohstoffe» liegen die Vorkommen und Anlagen immer über dem Nebel (dazu weiterhin nur 2 Zellen hinter der Grenze, 1b). Über dem Nebel liegt ein dunkler Schleier. **Pixel-Version (15.12.2026, Plan 2, Schritt 3):** Dort sind auch Städte, Fabriken, Häfen und Frachtflugzeuge im Nebel versteckt (Handelsschiffe waren es schon), bis man sie sieht, damit niemand gezielt tief ins Land bombt. Bomben in den Nebel bleiben erlaubt, aber blind: Vorschau, Abwehr auf dem Weg, Info-Karten und Listen zeigen nichts Verstecktes. Der Nebel lässt sich auf dem Startbildschirm mit der Option «Nebel» ausschalten (`cfg.fog`, `opts.fog`, an; im Mehrspieler gilt die Wahl des Gastgebers): dann kein Schleier, nichts versteckt, genaue Truppenzahlen. Die anderen Versionen bleiben wie am 30.11. entschieden.
- **Truppen** (Namen auf der Karte, Rangliste, Info, Karte beim Darüberfahren, Urteil beim Angriff): genau für sich selbst, Verbündete nach 3 Minuten und Reiche unter Spionage; mit zwei Ziffern («~35K»), wenn der Name des Reichs in Sicht ist; sonst mit einer Ziffer («~40K»), eine grobe Schätzung.
- **Ausnahmen:** Eine Bombe, die auf das eigene Land zielt, erscheint spätestens 10 s vor dem Einschlag. Ein Silo, das feuert, ist eine Minute lang für alle sichtbar (`firedAt`). Ein Boot, das zu einem fährt, ist immer zu sehen.
- **Schiffe decken auf** (16.12.2026): Eigene Kriegsschiffe sehen 40 · S Felder um sich herum, auch im Nebel. Wo sie gefahren sind, bleibt der Nebel 5 Minuten offen, dann zieht er wieder zu (`SHIP_SEE`, `SHIP_WAKE` in `src/06_view.js`).
- Neu gerechnet höchstens einmal pro Sekunde, und nur wenn sich das eigene Land, das eines Verbündeten oder etwa alle 10 s etwas anderes geändert hat. Auf der Seite gerechnet, die Simulation ändert sich dadurch nicht. Bots und Nationen sehen weiter alles (Nebel als Regel in der Simulation erst, wo nötig). Ein Server könnte später jedem Spieler nur seine Sicht schicken.

### 3b. Aufklärung
- **Radar** (Taste `X` in der Bauleiste, 1M, `G.LANG.radarCost`): im Spiel eine Flugabwehr der Klasse 2 (`u.cls` = 2, auf der Seite die Nummer 4.7), schiesst nicht. Sieht im Kreis von (180 + 30 · (Stufe − 1)) · S Feldern alles (bis 29.11.2026 (140 + 40 · √Stufe) · S; eine Stufe kostet 500K), auch im Nebel und über die Grenze hinaus (`radarRange`). Gezeichnet als Zehneck mit Schüssel.
- **Spion:** in der Info eines anderen Reichs «Spion schicken (500K)» (Befehl `{k:'spy', p}`, `sendSpy`). 5 Minuten lang sieht man dort Truppen genau, die Dichte und alle Gebäude (`spying`). Die Forschung (Paket 4) zeigt er dann auch.
- Satellit, Frühwarnradar und Tarnung erkennen kommen mit der Forschung (Paket 4).

### 3c. Bündnisse werden wertvoller
- Ein Bündnis merkt sich, seit wann es besteht (`al.since`, `allyAge`). Ein Bündnis dauert im Modus 8 Minuten (`G.LANG.allyTicks`, klassisch 5), Verlängern behält das Alter. Sofort: die Grenzen wie bei jedem. Nach 3 Minuten: die Sicht des Partners (`allySees`) und seine Truppen genau. Nach 6 Minuten: auch sein Radar, und man darf Stützpunkte bauen (`allyRadar`). Bis 27.11.2026 waren es 5 und 15 Minuten, das Bündnis lief aber nach 5 Minuten ab: Ohne zweimaliges Verlängern kam man nie zu Stützpunkten (siehe unten, A1). Die Info des Partners sagt, wie weit das Bündnis ist.
- Wer bricht, verliert alles; ein neues Bündnis beginnt bei null.

### 3d. Stützpunkte
- Hafen, Silo oder Flugabwehr (auch Raketenabwehr und Radar) im Land eines Verbündeten, mit dem man seit 6 Minuten verbündet ist (`baseHost`, `buildCheck`). Ein Mensch muss es erlauben («Stützpunkte erlauben» in der Info des Verbündeten, Befehl `{k:'host', p, on}`), eine Nation erlaubt es immer.
- Der Stützpunkt gehört dem Bauenden (`u.base` = Gastland). Er zahlt dem Gastland 100 Gold pro Tick (60K pro Minute, `rent`), auch wenn ihm das Gold ausgeht, bis zu dem, was er hat.
- Endet das Bündnis, geht der Stützpunkt nach 30 s an das Gastland (`baseLeave`, `langBases`). Erobert ein anderer das Feld, nimmt er ihn wie jedes Gebäude.
- Der Flugplatz als Stützpunkt kommt mit Paket 5.
- **Technik weitergeben** kommt mit der Forschung (Paket 4).
- Szenen 128 (Nebel und Radar) und 129 (Bündnis, Stützpunkt, Spion).

## Paket 4: Forschung (26.11.2026)
Code: `G.TECH`, `research`, `langResearch`, `techWhy`, `techOffer` in `src/04c_lang.js`; das Fenster `showTech` in `src/07_ui.js` (Knopf mit dem Kolben oben).

### Unis
- Ein **Ausbau der Stadt** (`u.uni`), kein eigenes Gebäude: Für Gebäude ist im Spielkern keine Nummer mehr frei, und «nur in Städten ab einer bestimmten Grösse» passt dazu. Ab Stadtstufe 5 (`uniLevel`), höchstens 3 (`uniMax`), Bau 1M (`uniCost`); die erste schon ab Stufe 3 für 250K (seit 16.12.2026, `firstUniLevel`, `firstUniCost`), Unterhalt 50 Gold pro Tick (30K pro Minute, `uniUpkeep`). Ohne Gold steht sie still.
- Jede Uni bringt 1.2 Punkte pro Sekunde (`uniRp` 0.12 pro Tick), egal wie gross ihre Stadt ist (seit 16.12.2026: «wie gross die Stadt ist, macht keinen Unterschied»). Vorher 1.2 · (1 + Stufe der Stadt / 10), bis 29.11.2026 0.8 · (1 + Stufe / 10). Stufen kosten Punkte, kein Gold: 80, 150, 250, 350, 500 je Stufe 1 bis 5 (`tierCost`, bis 29.11.2026 120, 240, 420, 600, 900), mal das Gewicht `w` des Schritts (seit 29.11.2026, `techCost`): kleine Verbesserungen 0.6 bis 0.8, grosse neue Waffen 1.2 bis 1.5 (Atombombe 525, MIRV 750).
- **Eine Uni, eine Sache (seit 16.12.2026):** Jede Uni forscht an genau einer Sache (`p.lab`, `labCap`, Befehle `research` und `resstop`): so viele gleichzeitig wie Unis, jede mit den Punkten ihrer eigenen Uni, die grösste Stadt auf der ersten (`labUnis`, `labRates`). Eine Uni ohne Arbeit bringt nichts. Geht eine Uni verloren, kommt ihre Sache vorne in die Warteschlange. Vom 29.11. bis 16.12.2026 liefen bis 4 zugleich, auch mit einer Uni, die Punkte aller Unis teilten sich auf (`labMax`, entfernt). Stoppen behält die Punkte (`techPts`). Eine Uni braucht es trotzdem.
- Fällt die Stadt, ist die Uni weg und die Forschung wird langsamer; Gesammeltes und Erforschtes bleiben.
- **Bauen (seit 15.12.2026, Plan 1 Schritt 4):** Der Knopf «Uni» (Bauleiste, Baumenü) öffnet den Forschungsbaum. Ohne Uni steht oben «Uni bauen»: Er baut sie in der grössten eigenen Stadt, die eine nehmen kann (`uniPick` in `src/07_ui.js`), oder nennt den Grund (keine Stadt, «Stadt zuerst auf Stufe 5 ausbauen (jetzt 3)», zu wenig Gold, schon 3 Unis). Die Tabelle der Städte gibt es nur noch über «Unis verwalten» im Baum. Bauen in einer bestimmten Stadt geht weiter über deren Ausbau-Karte.
- Stufe 1 und 2 ab dem Start, 3 ab Minute 15, 4 ab 30, 5 ab 45 (`tierFrom`).
- Bei **«oder»** schliesst die Wahl die andere für das ganze Spiel aus (`techDone`).
- **Sichtbar:** In der Info eines Nachbarn, Verbündeten oder Reichs unter Spionage steht «Forscht an: …».
- **Technik weitergeben:** In der Info eines Verbündeten Stufe und Preis wählen («schenken», 500K, 1M, 3M). Geschenktes gilt sofort; ein Verkauf ist 2 Minuten lang ein Angebot, das der Käufer im Forschungsfenster annimmt. Nationen kaufen, wenn sie das Doppelte an Gold haben.
- **Nationen** erhalten jede Stufe, sobald ihre Zeit da ist (bei «oder» die erste), damit sie weiter Flugabwehr und Waffen haben. Sie wählen nicht klug.
- In den Szenen von «Änderungen» ist alles erforscht, ausser in der Szene zur Forschung (`research: true`).

### Was die Forschung freischaltet oder verbessert
**Seit 29.11.2026 ein Baum** (`G.TECH`, `G.techParent`): Jeder Schritt steht unter dem ersten Schritt seines Zweigs, den er braucht; was er freischaltet, folgt darunter. Die Stufe (1 bis 5) sagt nur noch, ab wann er geht (`tierFrom`). Das Fenster zeigt einen Reiter pro Zweig und den Baum von oben nach unten mit Linien (`techTree` in `src/07_ui.js`). Verbesserungen gelten für eine Einheit, nicht für alle Waffen zugleich; die allgemeinen «Reichweite» und «Tempo» der Raketen sind aufgeteilt:

| Neu (29.11.2026) | Zweig, unter | Wirkung | Code |
| --- | --- | --- | --- |
| Radar: billiger ausbauen | Aufklärung, Radarstation | Radarstufe 40 % billiger | `radB`, `upCost` |
| Schnelle Abfangraketen | Abwehr, Flugabwehr | Abfangraketen × 1.3 schneller | `samS`, `sammSpeed(p)` |
| Raketenabwehr: Reichweite | Abwehr, gegen Atombomben | Raketenabwehr × 1.25 weiter | `abmR`, `samRange` |
| Marschflugkörper: Reichweite / Tempo | Raketen, Marschflugkörper | × 1.25 weiter / × 1.3 schneller (vorher «Reichweite» und «Tempo» für alle Raketen) | `cruR`, `cruS` |
| Kurzstrecke: Reichweite | Raketen, Kurzstreckenrakete | × 1.25 weiter | `srbR` |
| Schneller scharf | Atomwaffen, Atombombe | Atomwaffen im Silo 40 % schneller scharf | `atomA`, `armMul` |
| Schnellere Jäger / Bomber | Luftwaffe, Abfangjäger / Bomber | × 1.3 schneller | `jagdS`, `bombS`, `planeMul` |
| Schwere Bomben | Luftwaffe, Bomber | Gebäude verlieren 40 % statt 25 % der Stufen | `bombH`, `bombHit` |
| Zerstörer: Panzerung | Marine, Werften | Zerstörer × 1.3 Leben | `zPanz`, `shipFull` |
| Schlachtschiff: schneller | Marine, Schlachtschiff-Panzerung | × 1.25 schneller | `bsS`, `shipSpeed` |
| U-Boot: schneller | Marine, U-Boot | × 1.25 schneller | `ubS`, `shipSpeed` |
| Träger: Panzerung | Marine, Flugzeugträger | × 1.4 Leben | `tPanz`, `shipFull` |

«Schnelle Zerstörer» steht jetzt unter «Werften». Die Tabelle darunter zeigt die Stufen wie vor dem Baum.

Ohne Forschung baut man im Modus kein Radar (die Flugabwehr seit 28.11.2026 schon), feuert keinen Marschflugkörper und keine Atomwaffe und hat keine Schutzräume.

| Zweig | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| Doktrin | Blitzkrieg ODER Tiefenverteidigung | | | | |
| Aufklärung | Radarstation | Grösserer Radarkreis (×1.5); Bessere Spione (doppelt so lange, halber Preis) | Tarnung erkennen (wirkt ab Paket 5, Tarnbomber) | Frühwarnradar (Bomben im dreifachen Radarkreis sichtbar) | Satellit (jeder Start sichtbar) |
| Abwehr | (bis 28.11.2026: Flugabwehr und Raketenabwehr; seither ohne Forschung) | Mehr Schüsse (3 pro Stufe); Schutzräume | Noch mehr Schüsse ODER Mehr Reichweite (×1.3); Raketenabwehr gegen Atombomben; Stärkere Schutzräume (30 % statt 50 %) | Schneller nachladen (×0.7); Raketenabwehr gegen Wasserstoffbomben; Zivilschutz (Städte evakuieren selbst) | Raketenabwehr gegen MIRV-Sprengköpfe |
| Raketen | Marschflugkörper | Streubombe; Reichweite (×1.25) | Bunkerbrecher ODER Thermobare Bombe; Sprengkraft (35 % der Stufen) | Kurzstreckenrakete; Mehr Sprengkraft (50 %); Tempo (×1.3) | Hyperschall (×1.25 schneller, Flugabwehr erfasst ihn auf 80 % ihrer Weite; bis 29.11.2026 ×1.5 und halbe Weite) |
| Atomwaffen | | | | Atombombe | Wasserstoffbombe, MIRV |
| Heer | Eingraben (Angreifer bis × 4 Verluste) | Infrastruktur (Städte versorgen im doppelten Umkreis); Schienen (Marsch auf Schienen × 0.7) | Warthog (Keile 15 % billiger) ODER Apache (Feind hinter der Front × 1.3 langsamer); Stärkere Posten (× 1.3) | Panzerkeil (Schwung sinkt 30 % langsamer, braucht Blitzkrieg) | Stärkstes Eingraben (bis × 5, braucht Tiefenverteidigung); Pioniere (Gelände bremst den eigenen Angriff weniger) |

- **Blitzkrieg:** Marsch × 0.8 der Zeit, Stösse starten mit 10 % mehr Schwung. **Tiefenverteidigung:** Eingraben in 72 statt 120 s, Verteidigungsposten × 1.2, halbe Abnutzung bei Überdichte.
- Das «Infrastruktur» ist der besprochene Ausbau für Versorgung; die Schutzräume bleiben ein eigener Ausbau der Stadt.
- Zu jeder Angriffsforschung gibt es eine Gegenforschung: Raketen gegen Abwehr, Hyperschall gegen Frühwarnradar, Eingraben gegen Pioniere und Panzerkeil.
- Keine Forschung bringt mehr Gold.
- Die Zweige **Marine** und **Luftwaffe** kommen mit Paket 5 und 6 (sie brauchen deren Einheiten).
- **Gemessen** (`node test/kampf.js lang`): Nationen haben ab dem Start «Eingraben»; gegen eine ganz eingegrabene Nation braucht der Angreifer darum jetzt das 4-Fache (3-fach: steckt bei 65 %). Ohne diese Forschung bleibt es beim 3-Fachen (1d).
- Szene 130.

## Paket 5: Luftwaffe (26.11.2026)
Code: Abschnitt «the air force» in `src/04c_lang.js` (`planeCheck`, `launchPlane`, `tickPlane`, `tickField`, `tickFighter`, `stealthLocked`), Zeichnen `drawPlane` in `src/06_view.js`. Zahlen in `G.LANG` (`fieldCost`, `airR`, `planeSpeed`, `planeCost`, `stealth*`, `recon*`).

- **Flugplatz** (Taste `9` in der Bauleiste, 2M, seit 25.12.2026 ohne Forschung): im Spiel ein Silo der Klasse 1 (`u.cls` = 1, auf der Seite 3.5), weil im Spielkern keine Gebäudenummer mehr frei ist; gezeichnet als Quadrat mit Flugzeug. Er schickt so viele Flüge gleichzeitig, wie er Stufen hat. Reichweite 500 Felder der Erde (bis 29.11.2026 250), wie die Waffen auf die Karte umgerechnet, +5 % pro Stufe, mit «Luftbetankung» × 1.5 (`airRange`). Kann als Stützpunkt bei einem Verbündeten stehen (3d).
- **Flugzeuge fliegen selbst** hin und zurück (`tickPlane`); niemand steuert sie. Nach der Landung braucht der Flugplatz den Hin- und Rückflug plus 20 s, bis derselbe Platz wieder startet. Fällt der Flugplatz, ist das Flugzeug bei der Rückkehr weg.
- **Bomber** (Waffenleiste `9`, 600K, Forschung «Bomber»): wirft am Ziel eine Streubombe (Truppen, kein Land, keine Gebäude), oder Sprengbomben gegen Gebäude (seit 27.11.2026, A4). Auf ihn schiesst nur die Raketenabwehr ab Stufe 3, sobald sie ihn in Reichweite hat, dazu Abwehrschiffe und Abfangjäger (seit 27.11.2026; vorher die kleine Flugabwehr).
- **Tarnbomber** (Waffenleiste `0`, 2M plus der Preis der Bombe, Forschung «Tarnbomber», erst ab Minute 30): trägt eine Atombombe, mit der Forschung «Wasserstoffbombe» eine Wasserstoffbombe (feste Nutzlast). Wirkt wie die Bombe aus dem Silo, auf Truppen und Gebäude, mit Ächtung. Reicht doppelt so weit wie der Flugplatz. **Schutz gegen das Abschiessen** (deine Vorgabe: nicht von einer Flugabwehr der Stufe 2 sofort weg):
  - Nur die Raketenabwehr ab Stufe 5 mit der Forschung «Gegen Tarnbomber» (Abwehr 5) kann überhaupt auf ihn schiessen (bis 27.11.2026 die kleine Flugabwehr).
  - Sie sieht ihn erst in einem Viertel ihrer Reichweite (`stealthSeen`) und muss ihn dort 3 s halten, bevor sie schiesst (`stealthLock`).
  - Er hält 2 Treffer aus (`stealthHp`).
  - So überfliegt er Mauern aus Flugabwehr; nur eine Flugabwehr direkt beim Ziel trifft ihn noch, meist auf dem Rückweg.
  - Auf der Karte sehen ihn andere nur im Kreis eines eigenen Radars mit «Tarnung erkennen» (Aufklärung 3).
- **Aufklärungsflugzeug** (Waffenleiste, ohne Taste, 200K, Forschung Aufklärung 2): deckt um sein Ziel 40 Felder eine Minute lang auf (`recon`).
- **Abfangjäger** (seit 25.12.2026 ohne Forschung: ab Stufe 3 des Flugplatzes, `jagdFrom`; ab Stufe 5 auch gegen Kurzstreckenraketen, `srbmFrom`, wenn der Jäger sie vor dem Einschlag trifft, `canStop`; ein Träger zählt wie Stufe 3): Ein Flugplatz schickt von selbst einen Jäger gegen feindliche Bomber und Marschflugkörper (und die anderen tief fliegenden Waffen) in seiner Reichweite; der Jäger holt sie ein, schiesst sie ab und fliegt zurück, dann 15 s Pause für diesen Platz.
  - **Gegen Bomber** (wieder seit 26.12.2026): nur, wenn der Bomber nahe vorbeifliegt. Der Umkreis ist 0.35 der Reichweite des Flugplatzes (`fighterR`), der gelbe Ring um den ausgewählten Flugplatz. Der Jäger startet, wenn er den Bomber mit seiner Geschwindigkeit innerhalb dieses Umkreises treffen kann (`canCatch`), hin oder auf dem Heimweg. Er fliegt zum Treffpunkt und schiesst aus 5 Feldern (`fighterShot`); der Bomber stürzt ab. Ein Jäger pro Bomber. Tarnbomber und Aufklärer lässt er in Ruhe.
- **Luftbrücke** (Luftwaffe 3): Ein Kessel in Reichweite eines eigenen Flugplatzes hungert nicht.
- **Warthog** (Heer 3) gilt jetzt im Umkreis eines eigenen Flugplatzes: Angriffe dort verlieren 15 % weniger.
- Forschung Luftwaffe: 3 Luftbetankung und Luftbrücke, 4 Bomber, 5 Tarnbomber (braucht die Atombombe). Flugplatz und Abfangjäger brauchen seit 25.12.2026 keine Forschung mehr. Dazu Aufklärung 2 Aufklärungsflugzeug und Abwehr 5 «Gegen Tarnbomber» (für die Raketenabwehr ab Stufe 5).
- Szenen 131 (Luftwaffe) und 132 (Tarnbomber).

## Paket 6: Marine (26.11.2026)
Code: Abschnitt «the navy» in `src/04c_lang.js` (`shipFull`, `shipSpeed`, `langShip`, `subSeen`, `sonarNear`, `mineWhy`, `tickMine`, `shipFlak`, `escort`), Schiffsklassen in `G.SHIP_CLASS` (`src/04_units.js`), Zeichnen `war2`, `war3`, `drawMine`, `subShown` in `src/06_view.js`. Zahlen in `G.LANG` (`shipHp`, `shipUpkeep`, `tradeGold`, `sonarR`, `subShow`, `subQuiet`, `mine*`, `carrierSlots`).

- **Schwerere Schiffe:** Kriegsschiffe halten im Modus 1.5-mal so viel aus und kosten 1.5-mal so viel Unterhalt; langsamer sind sie schon seit Paket 1a (halbes Tempo auf See).
- **Mehr Gold zur See:** Handelsschiffe bringen 1.5-mal so viel (`tradeGold`; seit 29.11.2026 3.75-mal, dafür höchstens 100 und seltener; seit 16.12.2026 1.25-mal, siehe «Was sich lohnt»). Das gleicht die halbe Reichweite der Häfen aus Paket 1a aus (nicht gemessen).
- **Ruhige Schiffe** (27.12.2026): Träger, U-Boote und Führer eines Verbands bleiben, wo man sie hinschickt; die anderen fahren langsame Runden um ihren Platz. Kommt ein Gegner im Krieg in die Nähe (halbes Patrouillengebiet plus Schussweite), fahren sie ihm entgegen und danach zurück, U-Boote ohne Sonar nur zu Handelsschiffen, Träger nie. Folger halten einen festen Platz im Ring. Das Schlachtschiff schiesst halb so oft und doppelt so stark, ohne überzählige Raketen auf ein Ziel, das schon versenkt wird. Reichweiten unverändert (`test/schiffe.js`).
- **Klare Rollen:** Der Zerstörer jagt Boote und, mit Sonar, U-Boote und Minen. Das Schlachtschiff versenkt Kriegsschiffe und schiesst nicht auf Land. Das U-Boot versenkt Kriegs- und Handelsschiffe. Der Flugzeugträger trägt die Luftwaffe übers Meer.
- **U-Boot** (Schiffsklasse 2, auf der Seite 7.2, ohne Taste, Preis × 2 (seit 27.11.2026 × 4), Forschung «U-Boot», seit 28.11.2026 Marine 2; Ziele siehe Nachträge):
  - Auf andere Spieler wirkt es unsichtbar: Kein Schiff zielt darauf, und die Karte zeigt es nicht.
  - Feuert es einen Torpedo, sehen es alle für 30 s (`subShow`).
  - Sonst findet es nur ein feindlicher Zerstörer mit der Forschung «Sonar» in 60 Feldern der Erde (`sonarR`, mal Reichweite des Modus); mit «Leise U-Boote» erst in 60 % davon.
  - Ein Torpedo versenkt ein Handelsschiff samt Ladung.
- **Seeminen** (auf der Seite 7.9, 150K, Forschung «Seeminen», höchstens 30):
  - Man legt sie auf Wasser in 120 Feldern um einen eigenen Hafen am selben Gewässer.
  - Andere sehen sie nicht.
  - Fährt ein feindliches Schiff auf eine Mine, versenkt sie Boote und Handelsschiffe und nimmt Kriegsschiffen 1500 Punkte; dabei geht die Mine hoch.
  - Ein feindlicher Zerstörer mit Sonar räumt sie aus 25 Feldern.
  - So lassen sich Häfen und Meerengen sperren.
- **Flugzeugträger** (Schiffsklasse 3, auf der Seite 7.7, Preis × 5 (seit 27.11.2026 × 10), Forschung «Flugzeugträger»):
  - Er ist ein Flugplatz auf See: Bomber, Tarnbomber und Aufklärer starten von ihm, Abfangjäger von selbst.
  - Er hat 2 Startplätze und 0.6 der Reichweite eines Flugplatzes.
  - Er hat keine eigenen Geschütze.
  - Er zählt für Luftbrücke und Warthog wie ein Flugplatz.
  - Mit «Geleitschutz» fährt zu jedem neuen Träger ein Zerstörer mit. Er folgt ihm.
- **Schiffe folgen einem Schiff** (26.12.2026): Schiffe auswählen, dann ein anderes eigenes Schiff anklicken (Rechtsklick geht auch). Sie halten einen Platz rund um das Schiff, passen das Tempo an und holen auf. Unterwegs schiessen sie auf Feinde in Reichweite, jagen aber keine Handelsschiffe. Schwer beschädigte fahren zur Reparatur und kommen zurück. Ein eigener Befehl löst ein Schiff. Folgt der Führer selbst einem Schiff, folgen alle diesem. Sinkt der Führer, patrouillieren sie dort weiter. Feld `u.fol`, Befehl `folge`, `followShip` und `keepWith` in `src/04c_lang.js`, Test `verband.js`.
- **Forschung Marine:**
  - Zerstörer: 2 Schnelle Zerstörer (× 1.25), 3 Sonar, 4 Flugabwehr an Bord (schiesst Bomber und Marschflugkörper in Geschützweite ab).
  - Schlachtschiff: 2 Panzerung (× 1.3), 3 Weitreichende Geschütze (× 1.3), 4 Schwere Granaten (× 1.3).
  - U-Boot: 1 U-Boot, 2 Seeminen, 3 Leise U-Boote, 4 Stärkere Torpedos (× 1.5).
  - 4 Flugzeugträger (braucht Schnelle Zerstörer), 5 Geleitschutz.
- Szene 133 (Marine).

### 6b. Flotte (27.11.2026)
- **Raketen-U-Boot** (Marine 4, `ub3`): Es gibt nur ein U-Boot, und es kommt wie jedes Kriegsschiff aus dem Hafen. Mit dieser Forschung feuert es selbst Marschflugkörper, ohne Silo (`subCan`); ist die Atombombe oder Wasserstoffbombe erforscht, auch diese. Die Reichweite zählt ab dem U-Boot, ein Schuss nach dem anderen (ein Rohr, Nachladen wie im Silo). Wer feuert, ist 30 s sichtbar. Atombomben macht es scharf, ohne dass es jemand sieht; trifft eine Atomwaffe das eigene Land, startet die Bombe sofort (Zweitschlag).
- **Abwehrschiff** (Schiffsklasse 4, auf der Seite 7.3, Preis × 2.5, Marine 3):
  - Es hat keine Geschütze.
  - Alle 1.5 s schiesst es einen Marschflugkörper, eine Kurzstreckenrakete, einen Bomber oder ein Aufklärungsflugzeug in 60 Feldern ab (`flakR`, mal Reichweite des Modus).
  - Gegen Atomwaffen hilft es nicht.
- **Radarschiff** (Schiffsklasse 5, auf der Seite 7.4, Preis × 2, Marine 2, braucht «Radarstation»):
  - Es hat keine Geschütze.
  - Es hebt den Nebel in 80 Feldern um sich auf (`shipRadar`) und zeigt dort Tarnbomber.
- **Marineinfanterie** (Marine 3, `marinf`): Eigene Boote landen mit 1.25-mal so vielen Truppen (`marines`).
- **Nationen** bauen ab «U-Boot» mit einer Flotte ab und zu ein U-Boot und legen mit «Seeminen» bis zu 6 Minen vor ihre Häfen.
- Szene 135 (Flotte).

## Paket 7: Im eigenen Land (26.11.2026)
Code: `momentumStart` in `src/03_game.js`, `armFactory`, `armSilo`, `langArmTick` in `src/04c_lang.js`, `armHaul` in `src/06_view.js`. Zahlen in `G.LANG` (`pushCity`, `pushMass`, `armNoFab`, `armFab`, `armFabMin`, `armLost`).

- **Städte stützen den Stoss:** Ein Stoss bekommt mehr Schwung, wenn er aus Land startet, das eine Stadt versorgt.
  - Es zählt dieselbe Versorgung wie bei der Abnutzung (`langSupply`: Stadt, Hafen oder Schiene in der Nähe, grosse Städte mehr). Bei voller Versorgung sind es + 0.15 (`pushCity`).
  - Eine Kaserne gibt es nicht: Die Stadt ist die Kaserne.
  - Dichte Truppen geben ihren Schwung nur in versorgtem Land ganz, ohne Versorgung 60 % davon (`pushMass`).
  - Gilt nur mit dem Schalter «Schwung», der im Kampfsystem «Grenzland» an ist.
- **Rüstungsindustrie** (Atomwaffen, die im Silo scharfgemacht werden):
  - Die Waffe baut die eigene Fabrik, die dem Silo am nächsten liegt.
  - Eine gestrichelte Spur mit einem roten Punkt zeigt den Weg von der Fabrik zum Silo.
  - Jede Fabrikstufe über der ersten macht es 10 % schneller, bis zur halben Zeit. Ohne Fabrik dauert es doppelt so lange.
  - Fällt die Fabrik während der Arbeit, kommt die Waffe die halbe Zeit später. So werden Fabriken zu Zielen.
  - Vereinfachung: Der Weg folgt nicht den Schienen, und ein Zug fährt nicht wirklich.
  - Konventionelle Waffen starten wie bisher sofort.
- Szene 134 (Rüstungsindustrie).

## Paket 8: Inseln als Stützpunkte (26.11.2026)
Code: `G.ISLES`, `G.ISLE_R` und `buildWorld(def, cls, cost, hgt, { isles: true })` in `src/01_map.js`, `map.isle`, `freeLandNear` in `src/03_game.js`, `loadMap(id, seed, lang)` in `src/07_ui.js`. Test: `test/inseln.js`.

- Nur auf der Erde und nur in diesem Modus. Die Seite baut dafür eine eigene Erde (`erde+lang`) und hält immer nur eine der beiden im Speicher. Die klassische Erde bleibt gleich.
- **Die Liste (deine):** Malta, Zypern, Kreta, Korsika, Sardinien, Azoren, Kanaren, Kapverden, Bermuda, Ascension, St. Helena, Falklandinseln, Island, Färöer, Diego Garcia, Seychellen, Mauritius, Sri Lanka, Andamanen, Okinawa, Guam, Midway, Hawaii, Wake, Tahiti.
- **Bleiben, wie klein sie auch sind:** Sonst fällt jede Insel unter 100 Feldern weg (`G.MIN_ISLAND`). Jede Insel der Liste bekommt mindestens eine Scheibe mit Halbmesser 4 Feldern Land (rund 50 Felder, genug für Hafen und Flugplatz). Wo schon Land ist, ändert sich nichts.
- **Nationen starten nicht dort:** Nationen starten nicht auf den Inseln unter 1000 Feldern (`map.isle`), sondern auf freiem Land in der Nähe. Island und Sri Lanka sind grösser und bleiben offen.
- Keine Szene: Die Szenen laufen auf kleinen eigenen Karten, die Inseln gibt es nur auf der Erde. Geprüft mit `test/inseln.js`.

## Rückmeldungen aus dem ersten Test (27.11.2026)
### A1. Bündnis und Stützpunkte
- **Fehler:** Ein Bündnis lief nach 5 Minuten ab (`ALLIANCE_TICKS`), Stützpunkte gab es erst nach 15 Minuten Bündnis. Ohne zweimaliges Verlängern kam man nie dazu. Im Test bestätigt (Bündnis weg nach 3009 Ticks).
- **Neu:** Ein Bündnis dauert im Modus 8 Minuten (`G.LANG.allyTicks` = 4800, `allyTicks()`), im klassischen Spiel bleiben es 5. Sicht nach 3 Minuten (`allySight` = 1800), Radar und Stützpunkte nach 6 Minuten (`allyRadar` = 3600). Beim Verlängern bleibt `al.since`.
- Geprüft mit zwei Menschen: vor 6 Minuten «Stützpunkte erst nach 6 Minuten Bündnis», danach «B erlaubt keine Stützpunkte», nach «Stützpunkte erlauben» baut A das Silo im Land von B, Pacht fliesst, nach dem Bruch geht es nach 30 s an B. «Stützpunkte erlauben» funktionierte schon; eine Anfrage vom Bauenden an den Gastgeber gibt es nicht, der Gastgeber muss es von sich aus erlauben.
- Szene 136.

### A2. Kriegszustand
Code: Abschnitt «war» in `src/04c_lang.js` (`atWar`, `hostile`, `declareWar`, `offerPeace`, `makePeace`, `truce`, `warsOf`), Zahlen `peaceAsk`, `peaceWait`, `truce` in `G.LANG`. Befehl `{k:'peace', p}`.
- **Krieg beginnt**, sobald einer den anderen angreift: Bodenangriff (`attack`), Boot (`sendBoat`), Bombe oder Rakete auf sein Land (`launch`, alle Reiche im Sprengkreis, auch beim Planen mit Shift), Bomber oder Tarnbomber (`launchPlane`). Beide Seiten sind dann gegenseitig im Krieg (`p.war[q.id]` = Tick des letzten Schlags). Ein Torpedo setzt Krieg schon voraus, weil U-Boote nur im Krieg feuern.
- **Kein Krieg:** Spion (der Ausspionierte bekommt nur «X spioniert dich aus»), Aufklärungsflugzeug (zählt wie ein Spion; meine Entscheidung, da nicht vorgegeben), Handel stoppen, Bündnis brechen.
- **Nur im Krieg** greifen von selbst an (`hostile` statt `friendly`): Kriegsschiffe und U-Boote (Ziele, auch Handelsschiffe kapern), Seeminen, Abfangjäger, Flugabwehr und Abwehrschiffe gegen Flugzeuge. Gegen Bomben und Raketen schiesst die Flugabwehr weiter auf alle, die nicht verbündet sind (ein Start ist ohnehin Krieg). Bots: wie bisher, gegen sie braucht es keinen Krieg.
- **Verbündete** sind nie im Krieg: Ein Bündnis beendet den Krieg.
- **Frieden:** Knopf «Frieden anbieten» in der Info des Gegners. Ein Mensch bekommt oben die Frage «X bietet dir Frieden an» (2 Minuten, `peaceAsk`) oder drückt in der Info «Frieden annehmen». Eine Nation nimmt an, wenn seit dem letzten Schlag 3 Minuten vergangen sind (`peaceWait`), und greift danach 5 Minuten nicht an (`truce`, auch keine Bomben). Frieden beendet laufende Angriffe zwischen beiden.
- **Nationen** sind im Krieg mit dem, den sie angreifen oder der sie angreift (dieselben Befehle).
- **Anzeige:** In der Info eines Spielers «⚔ Im Krieg mit dir» und «Im Krieg mit …» (seine Kriege), auf der Rangliste ⚔ hinter dem Namen.
- In Szenen und Levels des Modus sind die Gegner von Anfang an im Krieg mit dem Spieler (`levelSetup`); ein Bündnis im Drehbuch beendet das.
- Szene 137.

### A3. Flugabwehr gegen Flugzeuge
Code: `samCan` in `src/04c_lang.js`, Zahlen `abmPlane` (3), `abmStealth` (5) in `G.LANG`.
- Die **kleine Flugabwehr** trifft keine Flugzeuge mehr, nur Marschflugkörper, Kurzstreckenraketen und die anderen konventionellen Waffen aus dem Silo (Streubombe, Bunkerbrecher, thermobare Bombe; die stehen nicht in der Vorgabe, ich habe sie als Raketen gezählt). Grund: Sonst sind Flugzeuge nutzlos.
- **Bomber und Aufklärer** trifft die Raketenabwehr ab Stufe 3 (`abmPlane`), mit voller Reichweite, dazu weiterhin Abwehrschiffe und Abfangjäger (und Zerstörer mit «Flugabwehr an Bord»).
- **Tarnbomber** trifft nur die Raketenabwehr ab Stufe 5 (`abmStealth`) mit «Gegen Tarnbomber» (Abwehr 5, umgehängt von der kleinen Flugabwehr). Erfassen in einem Viertel der Reichweite, 3 s Zielzeit, 2 Treffer bleiben.
- Gegen Flugzeuge schiesst jede Abwehr nur im Krieg (A2).
- Szene 138.

### A4. Bomber mit Sprengbomben
Code: `bombHit` und `launchPlane(…, cls)` in `src/04c_lang.js`, `structHitBy(v, by, share)`, Zahl `bombShare` in `G.LANG`. In der Bedienung die Nummer 23.5 («Sprengbomber», wie 4.5 für die Raketenabwehr), im Spiel der Bomber mit `cls` 1 (`u.load` = 1).
- In der Waffenleiste stehen zwei Bomber: `9` Streubombe (Truppen, wie bisher) und gleich daneben ohne Taste Sprengbomben. Gleicher Preis (600K).
- **Sprengbomben:** Jedes fremde Gebäude im Gebiet der Streubombe (`R.clusterOut`) verliert 25 % seiner Stufen (mindestens 1, Stufe 1 fällt), Schutzräume halbieren wie beim Marschflugkörper. Keine Truppen tot, kein Land. Die Forschung «Sprengkraft» gilt nur für Marschflugkörper.
- Geht auch beim Schläge planen (Shift + Klick, `salvo` merkt sich die Last).
- Szenen des Modus erlauben jetzt alles zum Bauen und Feuern (`levelAllows`), wie es `doku/neuheiten.md` verspricht.
- Szene 139.

### A5 und A6. Flugzeugträger stärker, Schiffe teurer
Code: `shipFull` in `src/04c_lang.js`, Preis in `buildCheck` (`src/04_units.js`) und `costOf` (`src/07_ui.js`), Zahlen `carrierHp`, `shipCost` in `G.LANG`.
- **Flugzeugträger:** doppelt so viel Leben (`carrierHp` = 2): 3000 · 1.5 · 2 = 9000 Punkte.
- **Preise** im Modus, auf den Preis der Klasse (Kriegsschiff-Preisleiter × Klasse) mal `shipCost`:

| Schiff | Klasse | vorher | jetzt |
| --- | --- | --- | --- |
| Zerstörer | × 1 | × 1 | × 1.3 |
| Schlachtschiff | × 2.5 | × 2.5 | × 3.25 |
| U-Boot | × 2 | × 2 | × 4 |
| Flugzeugträger | × 5 | × 5 | × 10 |
| Abwehrschiff | × 2.5 | × 2.5 | × 3.25 |
| Radarschiff | × 2 | × 2 | × 2.6 |

- Schiffe aus dem Lager eines Hafens bleiben gratis. Unterhalt unverändert.
- Szene 140.

### A7. Abschussort wählen (Silo oder U-Boot)
Code: `salvoPlan`, `salvo`, `launcherFree`, `langSalvoTick` in `src/04c_lang.js`; `subAt`, `salvoLate`, `placeGhost` in `src/07_ui.js`; `drawSalvo` in `src/06_view.js`.
- **Geprüft:** Das Feuern vom U-Boot ging schon (mit «Raketen-U-Boot»; `readySilo` zählt es als Abschussort). Nur antippen liess es sich nicht, und die Kreise zeigten nur Silos.
- **Antippen:** Mit einer Waffe am Mauszeiger ein eigenes Silo oder U-Boot (in 4 Feldern) antippen wählt es als Abschussort (weisser Ring), nochmals antippen nimmt die Wahl zurück. Es gilt immer nur einer. Bei Flugzeugen wählt man so einen Flugplatz.
- **Kreise:** Beim Zielen zeigen gestrichelte Kreise die Reichweite aller eigenen Silos und U-Boote, die diese Waffe feuern können.
- **Schläge planen:** Jedes Ziel merkt sich seinen Abschussort (den gewählten, sonst den nächsten geeigneten in Reichweite); die Linie startet dort.
- **Ein Rohr:** Jeder Abschussort hat so viele Plätze wie Stufen, ein U-Boot einen. `salvoPlan` rechnet die Starts wie bisher auf gleichzeitiges Einschlagen und gibt dabei jedem Abschussort seine Plätze: Wer nicht rechtzeitig starten kann, weil der Platz nachlädt (27 s, bei Atomwaffen dazu das Scharfmachen), startet, sobald er frei ist, und schlägt später ein. Das ist bei einem Rohr fast immer so, denn alle Starts hängen am gemeinsamen Einschlag. Beim Planen ist so ein Ziel orange mit «+X s», und die Meldung sagt, wie viele später kommen.
- Ein geplanter Schlag wartet auf seinen Abschussort (höchstens 60 s), statt von einem anderen zu starten. Ist der Abschussort weg, startet er vom nächsten.
- Nach `Enter` bleiben die Fadenkreuze stehen, bis die Waffe startet (die Warteschlange `salvoQ` geht dafür jetzt auch zur Seite).
- Szene 141.

### A8. Flugzeuge decken auf
Code: `fogScan` in `src/06_view.js`, Zahl `planeSee` in `G.LANG`.
- Jedes eigene Flugzeug in der Luft (Bomber, Tarnbomber, Jäger, Aufklärer) hebt den Nebel im Kreis von 15 · S Feldern um sich auf (`planeSee`), mindestens eine Nebelzelle rundum (auf kleinen Karten wäre der Kreis sonst kleiner als eine Zelle). Nur Anzeige, wie der übrige Nebel.
- Solange eigene Flugzeuge fliegen, rechnet der Nebel einmal pro Sekunde neu, wenn eines in eine andere Zelle kommt (ihre Zellen stehen in der Signatur). Kosten: höchstens ein Neurechnen pro Sekunde, wie bei jeder anderen Änderung.
- Szene 142.

### A9. Sichtbar machen, wer schiesst
Code: `shotDown` in `src/04c_lang.js` (aus `tickSamMissile`, `tickFighter`, `shipFlak`), Spur `fx` `tracer` in `drawFx` (`src/06_view.js`).
- **Spur:** Jeder Schuss auf ein Flugzeug oder eine Rakete zeigt kurz (0.8 s) eine helle Linie vom Schützen zum Ziel: beim Start der Abwehrrakete und beim Treffer (Flugabwehr, Raketenabwehr), beim Abschuss durch ein Abwehrschiff oder einen Zerstörer mit «Flugabwehr an Bord». Steigt ein Abfangjäger auf, zeigt eine gestrichelte Linie (1.4 s) vom Flugplatz zum gejagten Ziel.
- **Meldung** beim Besitzer: «Dein Bomber wurde von der Raketenabwehr von X abgeschossen» (Flugzeuge «abgeschossen», Raketen und Bomben «abgefangen»; Schützen: Flugabwehr, Raketenabwehr, Abwehrschiff, Zerstörer, Abfangjäger). Beim Schützen: «Deine Raketenabwehr hat einen Bomber von X abgeschossen».
- Nur im Modus; das klassische Spiel behält seine Meldungen.
- Szene 143.

## Teil B: Bedienung (27.11.2026)
### B1. Bauleiste in vier Gruppen
Code: `GROUPS`, `groupItems`, `setGroup`, `groupTabs` in `src/07_ui.js`, Stil `.gtab`, `.stab` in `src/template.html`.
- Statt «Bauen» / «Waffen» hat die Bauleiste oben vier Reiter: **Gebäude** (Stadt, Fabrik, Hafen, Posten, Silo, Flugabwehr, Raketenabwehr, Radar), **Bomben und Raketen** (Marschflugkörper, Streubombe, Bunkerbrecher, thermobare Bombe, Kurzstreckenrakete, Atombombe, Wasserstoffbombe, MIRV), **Schiffe** (Zerstörer, Schlachtschiff, U-Boot, Flugzeugträger, Abwehrschiff, Radarschiff, Seemine), **Flugzeuge** (Flugplatz, Bomber, Sprengbomber, Tarnbomber, Aufklärer).
- **Tasten:** `R` nächste Gruppe, Shift + `R` zurück; in der Gruppe `1`, `2`, `3` … `0` der Reihe nach (die Zahl steht auf jedem Knopf). Die festen Buchstaben `J` und `X` gibt es im Modus nicht mehr. Hilfe-Fenster («?») und `doku/spielregeln.md` nachgeführt.
- **Handy:** Das Baumenü hat dieselben vier Reiter, gross genug für einen Finger (48 Pixel hoch), und zeigt nur die gewählte Gruppe. Ein Tipp auf einen Reiter lässt das Menü offen.
- Flugzeuge aus dem Baumenü prüfen jetzt den Flugplatz statt eines Silos.
- Szene 144.

### B2. Forschungsfenster neu
Code: `showTech`, `techState`, `TSHORT` in `src/07_ui.js`, Stil `#techCard` in `src/template.html`.
- Breiter (bis 900 Pixel), oben Forschungspunkte pro Sekunde, Unis (davon frei) und wann die nächste Stufe aufgeht.
- **Eine Zeile pro Zweig**, fünf Spalten für die Stufen; jede Forschung ein Kästchen mit kurzem Namen und Zeichen (`TSHORT`). «oder» steht zwischen den beiden Wahlen.
- **Zustände:** erforscht (grün, ✓), möglich (gelber Rand), möglich aber keine Uni frei (blasser gelber Rand), läuft (blau, Balken unten), gesperrt bis Minute X (grau, «15′»), braucht zuerst etwas (gestrichelt), ausgeschlossen (durchgestrichen, sehr blass). Eine Legende steht unten.
- **Seit 15.12.2026 (Plan 1, Schritt 5, Baum wie bei Nordhold):** vier Zustände statt sieben: erforscht (gefüllt, ✓), möglich (Rand in der Farbe der Karte; ohne freie Uni etwas blasser), läuft (blau, Prozent unter dem Namen), gesperrt (dunkel, Schloss). Unter jedem Kästchen der Name (`TSHORT`), unter einem gesperrten der Grund: «in 12 min» (bis seine Stufe öffnet, vorher «15′», gelesen als «Level 15»), «zuerst Flugplatz» (was fehlt) oder «ausgeschlossen». Die drei echten «oder»-Paare (`doktrin`, `heer3`, `abw3`) stehen in einem gestrichelten Rahmen mit «oder»; beim Antippen steht, was man damit ausschliesst. Bäume eines Zweigs, die nicht zusammengehören, stehen mit Abstand (`RG`), so wirken «Infrastruktur» und «Totaler Krieg» nicht mehr wie ein Paar. Die Karten brechen um (eine pro Zeile, wo zwei nicht nebeneinander passen).
- **Seit 16.12.2026 (Wunsch nach den Bildern zu Plan 1, Schritt 6):** Die vier Bereiche Land, Schutz, Luft und Meer sind vier gleich grosse Karten im Querformat (800 × 438 auf 1920 × 1080), zwei oben, zwei unten; auf 1920 × 1080 sind alle vier ohne Scrollen zu sehen. Die Bäume einer Karte brechen in Reihen um (`TW` in `techCardTree`), der Kopf ist schmal («Uni bauen» auf einer Zeile, Forschungsgeld als kleine Knöpfe). Ein kleinerer Bildschirm schiebt die Karten zur Seite (Maus ziehen, Shift + Mausrad), das Handy zeigt sie untereinander. Szene 209, Test `test/forschung.js`.
- **Erklärung erst beim Antippen** (oben im Fenster: Name, Zweig, was es tut, Zustand, Knopf «Erforschen») oder beim Darüberfahren (Titel). Nochmals antippen schliesst die Erklärung.
- Auf dem Handy ohne Zeichen, Minute klein in der Ecke, Namen umbrechen.
- Szene 145.

### B3. Liste der eigenen Schiffe und Flugzeuge
Code: `showFleet`, `fleetWhere`, `fleetDoing` in `src/07_ui.js`, Stil `#fleetCard`.
- Knopf «Liste» am Ende der Gruppen «Schiffe» und «Flugzeuge» der Bauleiste, im Baumenü (Handy) in denselben Gruppen und in der Ausbaukarte jedes eigenen Hafens.
- Eine Zeile pro Schiff und pro Flugzeug in der Luft: Art, Leben als Balken (grün, gelb, rot; beim Tarnbomber die Treffer), wo («auf See vor Varnholm», «über eigenem Land»), was es tut (Patrouille, kämpft gegen …, jagt ein Handelsschiff, fährt zum Hafen, liegt im Hafen, fliegt zum Ziel, fliegt zurück, jagt ein Ziel).
- Antippen schliesst die Liste und fliegt die Karte zum Schiff. Die Liste rechnet nur, solange sie offen ist (jede Sekunde neu).
- Szene 146.

## Teil C: Grafik (Vorschau, 27.11.2026)
Alles in `src/06_view.js`, nur Anzeige, nur im Langen Spiel (die Schiffsbilder werden je nach Modus umgeschaltet, `shipLook`), vorerst **nur mit `?grafik=neu`** (`NEWLOOK`), damit vorher und nachher verglichen werden können. Ohne den Schalter bleibt alles wie bisher. Umgestellt wird erst nach dem Vergleichsbild.
- **C1 Nebel:** heller (Deckkraft 62 statt 92 von 255, etwas blauer), weicher Rand: die Zellen werden bei jedem Neurechnen (höchstens einmal pro Sekunde) auf das Vierfache vergrössert und einmal weichgezeichnet (`fogSoft`), danach nur gestreckt.
- **C2 Schiffe:** alle in einem Stil, 7 Bildpunkte hoch: dunkler Rand, Rumpf in der Farbe des Besitzers, spitzer Bug, ein Zeichen pro Art an Deck (Zerstörer ein Geschütz und Brücke, Schlachtschiff drei Türme, U-Boot dunkler flacher Rumpf mit Turm, Träger graues Flugdeck mit Markierung, Abwehrschiff rote Startzellen, Radarschiff weisse Schüssel; Handelsschiffe und Boote passend). Weiter einmal pro Besitzer und Art vorgezeichnet (`shipSprite`). **Gebäude:** Raketenabwehr als grosses Quadrat mit zweitem Rand wie die Flugabwehr (vorher ein Sechseck wie die Fabrik), Flugplatz als Landebahn (Rechteck mit runden Ecken).
- **C3 Flugzeuge:** Draufsicht, nach Flugrichtung gedreht, mit Schatten, einmal pro Besitzer und Art vorgezeichnet (`planeSprite`): Bomber gerade Flügel und vier Triebwerke, Tarnbomber Nurflügler mit Sägezahn-Hinterkante, Jäger kleines Delta, Aufklärer lange schmale Flügel.
- **C4 Waffen:** eigenes Bild im Flug (`weaponHead`): Kurzstreckenrakete schlank mit roter Spitze, Streubombe Behälter mit kreisenden Bomblets, Bunkerbrecher langer dunkler Pfeil, thermobare Bombe runder glühender Körper. Einschläge (`drawWeaponBoom`, die Simulation gibt dem Effekt `t` = Waffe mit): Marschflugkörper und Kurzstrecke kleiner scharfer Blitz mit Funken, Streubombe viele kleine Blitze über das Gebiet, Bunkerbrecher Staubsäule, thermobare Bombe orange Welle, Sprengbomben eine Reihe Blitze. Kein weisser Blitz und kein grosser Feuerball wie bei der Atombombe.

## Nachträge (28.11.2026)
- **Flugabwehr ohne Forschung:** Kleine Flugabwehr und Raketenabwehr baut man im Modus ab dem Start (`techFor` gibt für sie nichts mehr zurück). Die Forschung «Flugabwehr» (Abwehr 1) bleibt als Anfang des Zweigs (deine Vorgabe vom 28.11.2026): Sie schaltet nichts mehr frei, sondern baut beide Flugabwehren in der halben Zeit; «Mehr Schüsse» und «Raketenabwehr gegen Atombomben» brauchen sie weiter. Das Radar braucht weiter «Radarstation». Szene 147.
- **Forschungsfenster ohne Ruckeln:** Es rechnete sich nur einmal 150 ms nach einem Klick neu; im Worker war die Änderung dann oft noch nicht auf der Seite, danach blieb es stehen. Jetzt rechnet es sich alle 0.3 s neu, schreibt aber nur, was sich geändert hat, behält die Stelle beim Scrollen und wartet, solange ein Finger oder eine Maustaste unten ist (sonst ginge der Klick verloren).
- **U-Boot neu geordnet (28.11.2026):** Marine 1 sind jetzt die **Werften** (Kriegsschiffe 15 % billiger), das **U-Boot** kommt auf Marine 2. Am Anfang greift es nur Handelsschiffe an und **kapert** sie wie ein Zerstörer (braucht einen eigenen Hafen am selben Gewässer; wer kapert, ist 30 s sichtbar). **U-Boot-Sonar** (Marine 3, `ubsonar`): erst damit torpediert es Kriegsschiffe, und eigene U-Boote finden feindliche U-Boote (`sonarNear`). Danach **Stärkere Torpedos** und **Raketen-U-Boot** (beide Marine 4, brauchen U-Boot-Sonar). Leise U-Boote und Seeminen brauchen weiter nur «U-Boot». Transportboote greift ein U-Boot nie an. Szene 152.
- **Forschungsfenster, Knopf gleich darunter (28.11.2026):** Die Erklärung eines Kästchens samt Knopf «Erforschen» steht direkt unter der Zeile seines Zweigs (vorher ganz oben, man musste hochscrollen). Das Fenster bleibt beim Antippen stehen und rückt nur nach, wenn die Erklärung sonst nicht zu sehen wäre. Ist keine Uni frei, steht der Knopf ausgegraut mit Grund da. Erforschtes ist kräftig grün mit hellem Zeichen und Häkchen, alles noch nicht Erforschte hat ein blasses Zeichen. Szene 154.
- **Maus zeigt den Besitzer (28.11.2026):** Fährt die Maus über ein fremdes Schiff, Boot, Flugzeug oder eine Waffe in der Luft (auch über dem Meer oder über eigenem Land), zeigt die Karte oben das Land des Besitzers (Name, Farbe, Truppen, Gold, Land, Gebäude) und darunter, was es ist und tut: «Zerstörer · Leben 67 % · fährt zum Hafen», «Boot mit 12K Truppen · auf dem Weg zu X», «Bomber · fliegt zum Ziel (X)», «Marschflugkörper im Anflug auf X». Was im Nebel liegt, unsichtbare U-Boote und Minen bleiben verborgen. Im Krieg steht «Im Krieg» statt «Nation». Code: `peekUnit`, `peekUnitLine`, `showPeek` in `src/07_ui.js`. Szene 155.

## Plan Schritt 0 und 1 (29.11.2026)
Nach dem ersten langen Testspiel (Plan in `doku/vision.md`).

### Schritt 0: Ruckeln gemessen
- **Simulation** (Welt, 150 Bots, Testspieler, bis Minute 50, `test/spieler.js` mit Zeitmessung): Tick im Schnitt 1.1 bis 2.9 ms, Spitzen bis 22 ms, auch bei über 1000 Einheiten ab Minute 35. Die Simulation ist nicht die Ursache.
- **Browser** (Erde, 600 Bots, Nationen, Mensch ohne Befehle, vierfaches Tempo, Chrome ohne Grafikkarte auf dem Server): bis Spielminute 45.7 immer 59 bis 60 Bilder pro Sekunde, Bild im Median 17 ms, 95 % unter 17 ms, längstes 67 ms (Minute 30); das Spieltempo hält mit (3.8 bis 4.0 statt 4, der tiefste Wert am Schluss, als nebenher die Tests liefen). Einheiten: 400 bei Minute 2, 3000 bei Minute 26, 3400 bei Minute 45. Was beim Testspieler ab Minute 40 ruckelt, lässt sich so nicht nachstellen: Möglich sind das eigene Gerät (Handy oder schwacher Rechner), viele eigene Einheiten nah herangezoomt oder ein offenes Fenster (Forschung, Liste). Nächster Schritt: auf dem Gerät des Spielers messen.

### Schritt 0: Kampf
- **Warum Überzahl nicht half:** Ein Angriff wurde nur schneller, bis er etwa 1.2-mal so viele Truppen hatte wie das **ganze** Heer des Gegners (OpenFront). Dazu multiplizierten sich die Bremsen: Eingraben (Angreifer bis 3- oder 4-mal so viele Verluste, 1.75-mal so langsam), Verteidigungsposten (Stufe 3: 14-mal so viele Verluste, 10-mal so langsam), Dichte und Gelände.
- **Neu, nur im Modus** (`G.LANG`):
  - **Überzahl zählt:** Verluste und Zeit pro Feld fallen weiter bis zur 2.5-fachen Übermacht (`rFloor`: 0.45 und 0.4 statt 0.6 und 0.82 in `tileLoss`, `tileTime`).
  - **Eingraben schwächer:** höchstens 1.8-mal so viele Verluste (`digLoss` 0.8), mit «Eingraben» 2.2, mit «Stärkstes Eingraben» 2.6 (`digLossR` 0.4); 1.4-mal so langsam (`digTime` 0.4).
  - **Verteidigungsposten schwächer als klassisch:** Verluste × (2.5 + 0.5 · Stufe) (`postLoss`), Zeit × (1 + 0.3 · Stufe) (`postTime`), ein Feld im Umkreis zählt mindestens 1.3-fach dicht (`postDens`, vorher 2).
  - **Obergrenze:** Posten und Eingraben zusammen höchstens 4-mal so viele Verluste und 4-mal so langsam wie das Gelände allein (`defCap`). Bis zum 01.12.2026 wirkte sie im echten Kampf nicht (die Zeile stand aus Versehen in der Vorschau `thrustEstimate` statt in `tickAttack`, siehe `archiv/aenderungen-bis-runde6.md`). Die Messungen unten ohne Posten sind davon nicht betroffen: Eingraben allein bleibt unter dem Vierfachen.
- **Gemessen** (`node test/kampf.js lang`, ganze Front gegen eine Nation mit 80K auf 3000 Feldern; mit Nachwachsen der Truppen wie im echten Spiel, eigene Messung):

| eingegraben | vorher | nachher |
| --- | --- | --- |
| 1.5-fach | 15 % | 29 % |
| 2-fach | 25 % | 62 % |
| 3-fach | 50 % | erobert |
| 4-fach | 84 % | erobert |

  Ohne Nachwachsen (die Messbank, wie bisher): eingegraben erobert jetzt schon das Doppelte, die 1.5-fache Übermacht kommt auf 35 %. Frisch erobert wie bisher alles ab dem Doppelten.

### Schritt 1: weniger Dinge
- **Vorerst gestrichen** (`G.langCut`, `G.LANG_CUT_TECH` in `src/04c_lang.js`; der Code bleibt, alles kann einzeln zurückkommen): Streubombe, Bunkerbrecher, thermobare Bombe, Tarnbomber, Sprengbomber (eigene Wahl), Seeminen, Abwehrschiff, Radarschiff und ihre Forschung (Streubombe, Bunkerbrecher, Thermobar, Tarnbomber, Seeminen, Radarschiff, Abwehrschiff, Gegen Tarnbomber). Die Kurzstreckenrakete braucht jetzt nur den Marschflugkörper. `buildCheck` lehnt Gestrichenes für alle ab («Im Langen Spiel vorerst nicht dabei»), die Bauleiste zeigt es nicht.
- **Ein Bomber:** trifft im Zielgebiet Truppen (wie die Streubombe) und Gebäude (wie die Sprengbomben), und **vorerst schiesst ihn nichts ab** (keine Flugabwehr, keine Jäger, keine Schiffe). Der Aufklärer bleibt.
- **Bauleiste:** Raketen (Marschflugkörper, Kurzstrecke, Atom, Wasserstoff, MIRV), Schiffe (Zerstörer, Schlachtschiff, U-Boot, Träger), Flugzeuge (Flugplatz, Bomber, Aufklärer).
- **Szenen** zu Gestrichenem sind weg (132 Tarnbomber, 138 Flugabwehr gegen Flugzeuge, 139 Sprengbomber), andere angepasst (127, 131, 133, 135, 143, 155).

### Schritt 1: Gold verständlich
- **Antippen des Golds** öffnet «Gold pro Minute» (`showGoldCard` in `src/07_ui.js`): Einnahmen (Grundeinkommen, Städte mit ihren Stufen, Seehandel, Züge, Eroberung) und Ausgaben (Kriegsschiffe auf See, Unis, Forschungsgeld, Pacht), jeweils mit einem Satz, was man dafür tut. Handel, Züge und Eroberung sind über die letzte Minute gemessen; die Simulation zählt dafür die Beute mit (`p.lootTotal`, bei jedem Spieler gleich).
- Szene 156.

## Zweites Testspiel (29.11.2026, Nachmittag)
Rückmeldung des Besitzers nach zwei Runden (vier Sprachnachrichten). Hier steht nur, was zum Langen Spiel gehört. Der Wunsch nach einer Karte, die das ganze Spiel in 2D mit 3D-Look zeigt (Zoom, Grösse der Schiffe), gehört zur Pixel-Version und ist ein eigener, späterer Schritt (siehe «Feste Regeln» in `CLAUDE.md`). Das klassische Spiel bleibt beim Abgleich mit OpenFront.

**Gemessen vorher** (Erde mit Inseln, 400 Bots, Nationen, kein Mensch, Startwert 3, eigenes Messskript): ab Minute 30 immer die vollen 300 Handelsschiffe auf See. Gold der grössten Nationen: Züge 50 bis 90 %, Seehandel 5 bis 40 %, Inselstaaten bis 70 %. Nach 60 Minuten **kein Sieger**: Moldau 39 %, Ägypten 31 %, keiner kam an die 60 %. Die Handelsschiffe kosten nur einen kleinen Teil der Rechenzeit (mit 60 statt 300 Schiffen etwa 10 % weniger pro Tick); der grösste Teil geht in Kampf, Aufstellung und Grenzen.

| Rückmeldung | Geändert (`G.LANG`) |
| --- | --- |
| Handelsschiffe zu stark, es geht nur um Handel; lieber wenige grosse | Höchstens 100 statt 300 auf See (`tradeMax`), Häfen schicken 3-mal seltener (`tradeSlow`), jedes bringt 2.5-mal so viel (`tradeGold` 3.75 statt 1.5). Unter der Grenze etwa 17 % weniger Seegold, an der Grenze ebenso |
| Fabriken bringen nichts | Jede Fabrikstufe bringt 4 Gold pro Tick (`fabGold`, 2.4K pro Minute), auch ohne Schienen; steht in «Gold pro Minute» als eigene Zeile. Züge bleiben dazu |
| Forschung zu lang: in einer Runde nicht alles | Punkte pro Stufe 80 / 150 / 250 / 350 / 500 statt 120 / 240 / 420 / 600 / 900 (`tierCost`, zusammen 41 % weniger), Unis 1.5-mal so schnell (`uniRp` 0.12). Die Stufen öffnen wie bisher ab Minute 15, 30, 45 |
| Bomber, Flugplatz, Träger: viel zu kurze Reichweite | Flugplatz 500 statt 250 Felder der Erde (`airR`), der Träger gleich weit wie ein Flugplatz statt 60 % (`carrierAir`). Der Bomber fliegt so weit wie sein Flugplatz |
| Hyperschall: danach bringt die Flugabwehr nichts mehr, man schaltet alles aus | Nur noch 1.25-mal so schnell (`hyperSpeed`, vorher 1.5), die Flugabwehr erfasst ihn auf 80 % ihrer Reichweite (`hyperSeen`, vorher 50 %) |
| Radar: Ausbau bringt kaum mehr Sicht | Jede Stufe gleich viel weiter: (180 + 30 · (Stufe − 1)) · S (`radarR`, `radarUpR`; vorher 140 + 40 · √Stufe, Stufe 4 brachte +22 %). Eine Stufe kostet immer 500K (`radarUp`, `upCost`); vorher die Preisleiter der Flugabwehr, die mit jeder Flugabwehr teurer wurde |
| Es macht keinen Sinn, dass einer die ganze Welt nimmt (auch die USA haben nicht die ganze Welt) | Sieg ab 40 % statt 60 % der Welt (`winShare`) |
| Grosse Reiche sind nicht zu knacken (40 Wasserstoffbomben), Riesenfronten sind ein dummes Spielprinzip; lieber gezielt und strategisch | Zuerst «Mit der Stadt fällt ihr Umland» gebaut, am selben Tag wieder entfernt (Wunsch: fehlerhaft, ganz raus). Offen |

**Gemessen nachher** (gleiche Messung): höchstens 100 Handelsschiffe, Seehandel 7 bis 20 % bei den Grossen, Züge weiter 65 bis 85 %. **Sieger Ungarn nach 53 Minuten** mit 40.5 % (Minute 50 noch 24.6 %, dann fielen Marokko und Südkorea). Gemessen noch mit fallendem Umland; ohne es nicht neu gemessen. Tick bei Minute 50 rund 10 % kürzer (weniger Einheiten).

**Bedenken:** Bei vierfachem Tempo braucht die Erde ab Minute 40 im Worker 15 bis 20 ms pro Tick (auf dem Server), also 600 bis 800 ms Rechnen pro Sekunde. Auf einem schwachen Gerät reicht das nicht mehr, dann hält das Spieltempo nicht mit. Weniger Handelsschiffe helfen dabei nur wenig.

Szene 158 (Reichweite der Flugzeuge, Hyperschall, Forschung, Radar).

## Handel in der Luft (30.11.2026)
- **Frachtflugzeuge:** Jeder Flugplatz schickt etwa alle 45 s (`cargoEvery` 450 Ticks, im Mittel) ein Frachtflugzeug zu einem fremden Flugplatz oder einer fremden Stadt in Reichweite (`cargoR` 900 Felder der Erde, wie `airR` mitskaliert; nicht näher als 20 Felder). Nur zu Reichen, mit denen man handeln darf (`canTrade`) und nicht im Krieg ist. Flugplätze werden doppelt so oft gewählt wie Städte.
- **Gold:** OpenFronts Formel für ein Handelsschiff auf dieser Strecke × `cargoGold` 4.2 × √(Stufe des Flugplatzes) (bis 16.12.2026 × `tradeGold` 3.75 × 0.8 = 3). Bei der Landung bekommen beide Seiten das Gold, wie beim Seehandel. Ist das Ziel weg, im Krieg oder gesperrt, verfällt die Ladung.
- **Wenige:** Höchstens 24 Frachtflugzeuge gleichzeitig auf der ganzen Welt (`cargoMax`), damit sie kaum Speicher und Rechenzeit kosten. Ein Frachtflugzeug ist keine Waffe: nicht in `g.nukes`, keine Flugabwehr schiesst darauf. Es ist auch im Nebel zu sehen (Handel, kein Militär; in der Pixel-Version seit 15.12.2026 nicht mehr, siehe 3a).
- **Bild** (dritter Entwurf, 30.11.2026: pixelig, aber fein; die zwei Entwürfe davor wirkten kindlich und dann zu glatt): ein Grossraum-Frachter von oben als Pixelbild, 44 Pixel breit, in flachen Farben mit Licht- und Schattenseite, dunkler Umriss von einem Pixel, Cockpit, rote und grüne Lichter. Die Landfarbe an Seitenleitwerk und Rumpfstreifen, dazu (seit 1.12.2026) eine zweite Farbe pro Land an Winglets, Triebwerksringen, Leitwerkspitze und als feiner Zierstreifen (eine von acht Fluggesellschaftsfarben, nach der Nummer des Landes gewählt, nicht zu nah an der Landfarbe; `livery`, beim Zeichnen ausgerechnet, nichts gespeichert). Für jede der 16 Flugrichtungen wird das Bild schon gedreht gezeichnet (so bleiben die Pixel gerade) und ohne Glätten in ganzen Vielfachen gezeigt. Dazu ein Schatten, zwei Kondensstreifen aus Pixeln und ab und zu ein Blitz am Heck. **Speicher:** nur eine Grösse (anders als bei den Schiffen, die pro Grösse, Farbe und Richtung ein Bild haben) und nur die Richtungen, die wirklich geflogen werden: je 8.5 KB, höchstens 400 gemerkt (unter 3.5 MB). (`cargoPaint`, `cargoSprite`, `cargoShadow`, `drawCargo` in `src/06_view.js`.) Code der Simulation: `tickCargoField`, `tickCargo` in `src/04c_lang.js`, Typ `UT.CARGO` (28).


## Option «Alle Forschung» (13.12.2026)
Kästchen auf dem Startbildschirm (`opts.allTech`): Alle menschlichen Spieler haben vom ersten Tick an jeden Schritt des Forschungsbaums erforscht, auch beide Seiten eines «oder». Zum Ausprobieren, wie «Unendlich Gold».

## Pixel-Version: Schiffe langsamer (15.12.2026)
Nur in der Version «Langes Spiel – Pixel» (`opts.pixel`): Truppenboote und Kriegsschiffe fahren mit `G.LANG.pixSea` = 0,6 des Tempos. Mit dem Schalter «Rework» (`opts.rework`, zuerst aus) sind es `G.LANG.reSea` = 0,45 und für Handelsschiffe `G.LANG.reTrade` = 0,75. Dafür dürfen dann mehr Handelsschiffe zugleich fahren (`tradeMax`), damit das Einkommen etwa gleich bleibt.

## Angriffe auf Länder langsamer (15.12.2026, Plan 3 Schritt 1)
Aus dem Playtest vom 14.12.2026 (`doku/plan-3-spielregeln.md`): Am Anfang breitet man sich aus, danach soll Land nicht mehr in Sekunden den Besitzer wechseln.
- Ein Angriff auf ein Reich (Spieler, Nation, Bot) läuft mit `G.LANG.attackPace` = 0.6 des Tempos des klassischen Spiels (`game.paceOf`). Neutrales Land gleich schnell wie klassisch.
- Ein einzelner Angriff nimmt einem Reich ab `G.LANG.capFrom` = 3000 Feldern höchstens `G.LANG.capShare` = 3 % seines Landes pro Sekunde (`game.capOf`), auch mit grosser Übermacht. Mehrere Angreifer haben je ihre eigene Grenze. Dazu verliert ein Reich, egal wie gross, an alle Angriffe zusammen höchstens `G.LANG.lossMax` = 20 % seines Landes pro Sekunde, mindestens ein Feld pro Tick (`game.realmRoom`, seit 17.12.2026, Szene 240).
- Messung und Begründung in `doku/aenderungen.md`. Szene «Änderungen» 203.

## Andere Länder erst nach der ersten Forschung (16.12.2026, Plan 3 Schritt 4)
- **Sperre** (`mayWar`, `warLock`, `langWarOpen` in `src/04c_lang.js`): Ein Reich greift andere Spieler und Nationen erst an, wenn es frei ist (`p.warOk`). Freies Land und Bots gehen immer. Gilt für Angriffe und Stösse (`attack`), Boote (`sendBoat`, `landBoat`: kommt das Boot an eine Küste, die es nicht angreifen darf, kehrt es heim) und Waffen und Bomber (`buildCheck`; Aufklärer und Jäger nicht).
- **Frei:** ein Mensch, sobald die erste Forschung fertig ist, egal welche (auch eine gekaufte). Eine Nation, sobald ihre Städte zusammen `G.LANG.warCity` = 3 Stufen haben, spätestens `warAt` = 8 Minuten nach dem Start. Nationen bauen viele kleine Städte und keine aus, darum zählen die Stufen zusammen.
- **Zurückschlagen:** Wer mit einem Reich im Krieg ist (`atWar`, ab dem ersten Angriff, siehe «Krieg»), darf es angreifen. Wer angegriffen wird, schlägt also immer zurück. Nach einem Frieden gilt die Sperre wieder.
- **Nicht gesperrt** mit der Option «Alle Forschung», im Feldzug und in den Szenen (ausser mit `lock: true`, Szene 217). Bots sind nie gesperrt.
- **Anzeige:** Tippen auf ein gesperrtes Land zeigt «Gesperrt: zuerst eine Uni bauen und etwas erforschen» mit dem Knopf «Zur Forschung» (`toastLock` in `src/07_ui.js`); im Kreismenü steht statt «Angreifen» der Knopf «Forschung». Sobald es offen ist: «Angriffe auf andere Länder sind jetzt möglich».
- **Erste Uni** (`uniNeed`): schon ab Stadtstufe 3 (`firstUniLevel`) für 250 000 (`firstUniCost`), jede weitere wie bisher ab Stufe 5 für 1 Mio.
- **Nationen wählen** gesperrte Ziele nicht (`choose`, `nukeTarget` in `src/05_ai.js`).
- Messung in `doku/plan-3-spielregeln.md` (Schritt 4) und `doku/aenderungen.md`. Szene «Änderungen» 217.

## Warteschlange für die Forschung (16.12.2026)
- Wunsch aus dem Gespräch: Läuft eine Forschung, stellt man weitere in eine Warteschlange (`p.queue`, höchstens `G.LANG.queueMax` = 8; Befehle `queue` und `unqueue`; `enqueue`, `queueWhy`, `langQueue` in `src/04c_lang.js`).
- Ist eine Forschung fertig, beginnt die erste aus der Liste, die gehen kann. Läuft nichts, beginnt sie gleich. Eine Sache darf auf das warten, was sie braucht, wenn das erforscht ist, läuft oder weiter vorne steht, und auf ihre Stufe. Was ausgeschlossen wird (die andere Wahl eines «oder»), fällt heraus. Hat eine Uni nichts zu tun, nimmt sie die erste aus der Liste, die gehen kann.
- **Bedienung:** Rechtsklick auf ein Kästchen im Forschungsbaum, am Handy lange drücken, oder in der Beschreibung «In die Warteschlange». Die Liste steht im Forschungsfenster unter dem, was läuft, nummeriert, mit einem Kreuz zum Herausnehmen; die Kästchen zeigen «Platz 1», «Platz 2» mit gestricheltem Rand. Szene «Änderungen» 218.

## Land bringt kaum Truppen (16.12.2026, Plan 3 Schritt 3)
- **Limit** (`langMax`): 2 · (Felder^0.6 · `tileK` + `troopBase`) + Stadtstufen · `cityTroops`, mal Forschung (+1 % pro Stufe, höchstens +25 %). Neu `tileK` 250 statt 1000 und `troopBase` 150 000 statt 50 000 (vorher fest im Code). Bei etwa 3500 Feldern gleich wie vorher, darunter etwas mehr, darüber weniger: 20 000 Felder bringen noch 190K statt 761K, 60 000 Felder 368K statt 1.47 Mio. Eine Stadtstufe bringt weiter 300K.
- **Nachwachsen** (`troopGrowth`): (10 + Truppen^0.73 / 4) · (1 − Truppen / Limit). Es hängt nur über das Limit am Land, darum ändert sich daran nichts.
- Messung in `doku/aenderungen.md`. Szene «Änderungen» 213.

## Kessel fallen nach und nach, an wer angrenzt (16.12.2026, Plan 3 Schritt 2)
- Bisher fiel ein abgeschnittenes Stück auf einen Schlag (`capturePocket`), an den Nachbarn mit dem grössten laufenden Angriff auf das Reich, auch wenn dieser Angriff anderswo lief. In «Feste Grenzen» sofort, auf «Grenzland» nach 30 s (`G.KESSEL`).
- Jetzt im Langen Spiel (`fallPocket`, `tickFall` in `src/03_game.js`): Das Stück fällt vom Rand nach innen, in Schichten. Jedes Feld geht an den Nachbarn mit den meisten Seiten daran; ein Feld ohne fremden Nachbarn (nur Wasser oder freies Land) an den mit dem längsten Rand am Kessel. Wer den Kessel geschlossen hat, bekommt ihn, geteilt nach Rand.
- Tempo (seit 16.12.2026, Szene 214): Bis `G.LANG.pocketAll` = 200 Felder fällt ein Kessel auf einmal. Ein grösserer fällt mit `G.LANG.pocketShare` = 5 % seiner eigenen Grösse pro Sekunde, mindestens 200 Felder pro Sekunde, also in höchstens 20 s, egal wie gross das Reich ist. Vorher waren es 3 % des Reichs pro Sekunde (mindestens 8 Felder pro Tick); in einem grossen Reich war ein Kessel damit fast sofort weg.
- Wird der Kessel befreit (ein Feld grenzt wieder an eigenes Land ausserhalb), hält der Rest. Bleiben weniger als 100 Felder vom ganzen Reich, nimmt sie der letzte Nehmer samt Gold (wie bei einem Angriff).
- Das Halten für 30 s auf «Grenzland» und das sofortige Fallen in «Feste Grenzen» bleiben. Klassisch unverändert. Szene «Änderungen» 212.

## Heimatabwehr und Kriegskosten nach Einkommen (25.12.2026, Plan 6 Schritt 1)
- **Heimatabwehr** (`guardOf`, `homeGuard` in `src/04c_lang.js`): Hat der Verteidiger mehr als 5-mal (`G.LANG.guard`) so viele Truppen wie alle Angriffe auf ihn zusammen, verliert jeder Angriff zusätzlich 5 % pro Sekunde (`guardRate`) für jedes Mal darüber. Geplante Pfeile halten bis 8-mal aus (`guardPrep`, je nach Reife). Was allein kleiner ist als ein Zehntel (`guardSolo`), stirbt auch dann, wenn daneben ein ernster Angriff läuft.
- Ein Angriff zählt so gross, wie er losgeschickt wurde, bis er auf ein Viertel geschrumpft ist (`guardKeep`). Sonst würde ein ernster Keil unterwegs plötzlich zerrieben.
- **Alarm** (roter Rand, Ton, Meldung, Ring auf der Karte) nur noch für Angriffe, die die Heimatabwehr nicht erledigt. Die kleinen stehen in einer Zeile unten («3 kleine Angriffe · die Heimatabwehr erledigt das»). Wächst ein kleiner Angriff zu einem ernsten, kommt der Alarm dann.
- Wer mit viel zu wenig Truppen angreifen will, sieht das vorher im Streifen oben.
- **Kriegskosten:** mindestens 80 % (`warShare`) des eigenen Einkommens × Truppen in Angriffen / Platz für Truppen, gegen Bots die Hälfte. Einkommen (`p.income`, `langIncome`): Durchschnitt über 3 Minuten aus Grund, Städten, Handel und Bahn, ohne Beute und Geschenke. Ist der Ansatz pro Truppe (nächster Abschnitt) höher, gilt der.
- **Zurückholen** kostet die Hälfte (`warBack`), solange der andere den Krieg angefangen hat (`p.warBy`) und einem in den letzten 3 Minuten Land genommen hat (`p.lostTo`).
- **Nationen** schicken nichts mehr los, was die Heimatabwehr zerreiben würde (`AI.tooFew`), und suchen sich niemanden aus, der mehr als doppelt so stark ist (`AI.tooStrong`). Auf Angriffe antworten sie weiterhin.

## Krieg kostet Gold (16.12.2026, Plan 4 Schritt 1)
Wunsch aus dem Gespräch: Truppen wachsen gratis nach, darum ist Angreifen immer die einfachste Lösung. Jetzt kostet der Krieg selbst.
- Ein laufender Angriff auf ein Reich kostet 100 Gold pro 1000 Truppen (wie angezeigt) und Sekunde (bis 25.12.2026: 80, bis 17.12.2026: 50), gegen Bots die Hälfte, freies Land nichts (`G.LANG.warGold`, `warBot`, `G.warCost`, `warPay`). Ohne Gold schrumpft der Angriff um 5 % pro Sekunde (`warStarve`).
- Beute: Wer ein Reich ganz erobert, bekommt nur das Gold, das es noch hat (bei Bots und Spielern die Hälfte), keine Prämie pro Feld mehr (`bounty` gibt 0; zuerst ein Drittel davon, seit 16.12.2026 Szene 232 nichts). Land bringt kein Gold: Am 16.12.2026 brachte es zuerst 0,09 · Felder^0,75 pro Tick; am selben Tag wieder entfernt (Szene 230), weil es die Kosten des Kriegs nur ausgleichen würde.
- Nationen schicken nur, was sie 30 Sekunden lang bezahlen können (`G.AI_WAR_SECS`).
- Oben links über der Rangliste: was die Angriffe gerade kosten (zählt weiter, wenn man innert 20 s wieder angreift, sonst beginnt es neu) und «Kriegskosten gesamt»; dieselbe Summe im Endfenster.
- Zahlen, Messung und die nächsten Schritte: `doku/plan-4-wirtschaft.md`. Szene «Änderungen» 226. Prüfung in `test/lang.js`.

## Was sich lohnt (16.12.2026, Szene 228)
Gemessen mit `node test/lohnt.js`: eine flache Karte in der Grösse der Erde, jedes Gebäude allein, 10 Minuten, 3 Startwerte. Dazu ein friedliches Nachbarland mit Hafen und Städten als Partner und ein fernes Land mit 60 Häfen, damit die Schiffe so oft fahren wie in einer vollen Runde. Gezählt ist nur, was das Gebäude selbst verdient; was andere zu einem schicken, kommt im Spiel dazu.

Vorher bezahlte sich ein Hafen auf Stufe 3 mit einem Partner 330 Felder weit weg in gut einer Minute, ein Flugplatz erst in 8 Minuten. Wunsch: Fabriken bringen mehr, Häfen weniger, Flugplätze etwas mehr. Fabriken können sonst nichts, Hafen und Flugplatz bringen dazu Schiffe, Flieger und Reichweite.
- **Bahn:** eine Lieferung bringt `G.LANG.railGold` 1.5-mal `G.BAHN` (`deliveryPay`).
- **Schiffe:** `tradeGold` 3.75 → 1.25.
- **Flüge:** `cargoGold` 4.2, nicht mehr mal `tradeGold` (vorher 0.8 × 3.75 = 3, also +40 %).

| Was | Kostet | Gold/s vorher | Gold/s jetzt | bezahlt sich jetzt in |
| --- | --- | --- | --- | --- |
| Stadt Stufe 1 / 5 / 10 allein | 125K / 2,9 Mio. / 7,9 Mio. | 30 / 150 / 300 | gleich | 69 / 320 / 440 min |
| Fabrik allein | 125K | 40 | gleich | 52 min |
| Fabrik + Stadt 1 | 250K | 1 730 | 2 560 | 1,6 min |
| Fabrik + Stadt 5 | 3 Mio. | 3 900 | 5 760 | 8,7 min |
| 2 Fabriken + Stadt 1 | 500K | 4 460 | 6 630 | 1,3 min |
| Hafen 1, Partner 150 Felder | 125K | 450 | 150 | 14 min |
| Hafen 3, Partner 330 Felder | 875K | 13 300 | 4 430 | 3,3 min |
| Hafen 8, Partner 650 Felder | 5,9 Mio. | 39 600 | 13 200 | 7,4 min |
| Flugplatz 1 / 3 | 2 / 8 Mio. | 4 300 / 7 500 | 6 070 / 10 500 | 5,5 / 12,7 min |
| Land, egal wie viel | – | 0 | 0 (kurz 160 bis 3 430, wieder entfernt, Szene 230) | – |

Was gilt: Städte sind für Truppen da (300 000 Limit pro Stufe), Gold bringen sie erst mit einer Fabrik, die ihnen liefert. Die Fabrik ist der Engpass: Sie schickt etwa alle 20 s einen Zug, abwechselnd zu ihren Städten; drei Städte bringen darum kaum mehr als eine, eine zweite Fabrik fast das Doppelte, ein längerer Weg bis doppelt so viel. Ein Hafen lohnt sich nur mit einem Partner weit weg (ab Stufe 3 fahren grössere Schiffe weiter), ein Flugplatz fliegt mit jeder Stufe nicht öfter, nur jeder Flug zahlt √Stufe mehr. Häfen und Fabriken teilen sich eine Preisleiter (125K, 250K, 500K, dann 1 Mio.).

## Nationen schlagen zuerst aus der Ferne (16.12.2026, Plan 4 Schritt 2)
- Bevor eine Nation ein Reich mit Truppen angreift, schickt sie einen Spion, Marschflugkörper und (ab Stufe 4) Bomber; die Truppen kommen 20 s später (`G.AI_PREP`, `AI.langStrike`). Dafür baut sie früh ein Silo und danach einen Flugplatz.
- Bots greifen nur noch an, wer sie angreift.
- Szene «Änderungen» 231; Zahlen und Messung in `doku/plan-4-wirtschaft.md`.

**17.12.2026, Szene 235:** alles × 1,5 (Wunsch: Fabriken, Häfen und Flugplätze sollen mehr bringen). `railGold` 2.25, `tradeGold` 1.875, `cargoGold` 6.3, `fabGold` 6 statt 4. Gemessen mit `test/lohnt.js`: Fabrik + Stadt 3 830 Gold/s (1,1 min), 2 Fabriken + Stadt 9 930 (0,8 min), Fabrik + Stadt 5 8 570 (5,8 min), Hafen 3 mit Partner 330 Felder weg 6 650 (2,2 min), Hafen 8 mit Partner 650 Felder weg 19 800 (4,9 min), Flugplatz 1 9 100 (3,7 min), Flugplatz 3 15 800 (8,5 min).

**25.12.2026, Szene 275:** Handel × 1,25: `railGold` 2.8, `tradeGold` 2.35, `cargoGold` 7.9, `fabGold` bleibt 6. Gemessen: Fabrik + Stadt 4 740 Gold/s (0,9 min), 2 Fabriken + Stadt 12 320 (0,7 min), Hafen 3 mit Partner 330 Felder weg 8 340 (1,7 min), Hafen 8 mit Partner 650 Felder weg 24 800 (3,9 min), Flugplatz 1 11 400 (2,9 min), Flugplatz 3 19 800 (6,7 min).

## Umbau 24.12.2026: teurer, langsamer, mehr Plan
Wunsch Lenno: weniger truppenlastig, alles teurer und nach oben steigend, kleinere Reiche, Kriege nur früh oder lange geplant. Ideen aus anderen Spielen: steigende Preise pro Stadt (Civilization, Stellaris), Vorbereitung eines Angriffs (Hearts of Iron). Zahlen in `G.LANG` (`src/03_game.js`), Rechnung in `src/04c_lang.js` (`langRamp`, `langGross`, `warMul`, `warCost`).

| Was | vorher | jetzt |
| --- | --- | --- |
| Truppen pro Stadtstufe (`cityTroops`) | 30K | 6K |
| Preis der nächsten Stadt | bis 1M, dann gleich | über 1M hinaus x 1.12 pro Stufe (`cityUp`) |
| Ausbau | gleich teuer | x 1.2 pro Stufe, die das Gebäude schon hat (`lvUp`) |
| Silo, Flugabwehr | gleich teuer | x 1.25, x 1.15 pro Stück (`siloUp`, `samUp`) |
| Atombombe, Wasserstoffbombe | | 9M, 60M, jede weitere eigene x 1.25, x 1.35 (`bombUp`) |
| übrige Raketen | | doppelt (`arsUp`, `price`) |
| dritte Uni | 1M | 3M (`uniUp`) |
| Gold für einen Angriff | | steigt von Minute 8 bis 24 auf das Vierfache (`warRamp`) |
| ganze Front gegen ein Land | | in derselben Zeit bis doppelte Verluste, 40 % langsamer (`frontLoss`, `frontPace`) |
| grosses Reich | | mehr Verluste, langsamer, teurer; halbes Tempo bei 12 % der Welt (`gross`) |
| Tempo gegen ein Land | 0.6 | 0.5 (`attackPace`) |
| Marsch zur Front (`march`) | 40 | 55 (höher ist langsamer) |
| Sieg | 40 % | 30 % (`winShare`) |

- **Vorbereiten:** Ein geplanter Pfeil reift eine Minute (`prepTicks`). Voll gereift: 35 % weniger Verluste, 25 % schneller, 40 % mehr Schwung. Wer ihn wegnimmt, beginnt von vorn.
- **«Los»** (Befehl `off`, `offensive`): Die Raketen werden so gestartet, dass sie zusammen einschlagen. Die Pfeile starten in diesem Moment (`game.offQ`).
- **Durchbruch:** siehe `aenderungen.md`, «Pfeile lohnen sich»; Test `node test/planwert.js`.
- **Waffen für Verbündete** (Befehl `arms`, `G.GIFT`): Der Schenkende zahlt seinen eigenen Preis, der Verbündete feuert sie gratis ab (`q.gifts`).
- **Forschung:** Der Baum ist gleich geblieben, nur die Unis kosten mehr. Ein grösserer Umbau steht weiter als Entwurf in `forschung-entwurf.md`.
