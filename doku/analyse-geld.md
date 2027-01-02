# Analyse: Was ist sein Geld wert? (2.1.2027, nur «Rework»)
Auftrag: für alle Waffen und die ganze Wirtschaft klären, was Sinn macht. **Stand:** Die Zahlen hier sind die vor der Änderung. Gebaut ist, was in `aenderungen.md` unter «Acht Punkte» steht.

**Leitidee (Wunsch):** zuerst das Meer oder die Luft holen, den Gegner mit Schiffen, Jets, Bombern und Raketen schwächen, erst dann das Land nehmen. Erste Zerstörer sollen früh bezahlbar sein.

## Schiffe
Gefecht bei gleichem Geld, 12 Startwerte: Die neuere Stufe gewinnt nie (nur 2 Arsenalschiffe gegen 4 Iowa: 50 %). Preis pro Stufe rund × 2, Kampfkraft (Wurzel aus Rumpf mal Schaden) rund × 1,15, letzte Stufe × 1,8.

| Schlachtschiff | Preis (Mio) | Kraft in Dreadnoughts | gleiches Geld kauft |
| --- | --- | --- | --- |
| Bismarck | 320 | 1,2 | 2 |
| Yamato | 700 | 1,4 | 4 |
| Iowa | 1500 | 1,5 | 9 |
| Arsenalschiff | 3200 | 2,7 | 20 |

Zerstörer gleich (Zumwalt: Preis von 22 Fletcher, Kraft von 3 bis 4). An Land trifft jede Stufe gleich hart. Nimitz: dreifacher Preis, ein Platz mehr. U-Boote nicht gemessen (sie sehen einander nicht). Grenze für die Masse: 3 Liegeplätze pro Hafenstufe.

Versuch: Preis × 1,6 und Rumpf und Schaden je × 1,7 pro Stufe. Die neuere Stufe gewann bei ungefähr gleichem Geld (ganze Schiffe, abgerundet) immer. Braucht Feinschliff.

## Flugzeuge
- Luftkampf fair: F-16, F-22, F-47. F-15 nur wegen der Reichweite. Gegen Gebäude zählt das Modell nicht.
- Gut: B-47, F-117, Tu-160, B-21. Schlecht: B-1B (3,5 × B-52, 15 statt 11 Stufen), B-2 (6 × F-117, 18 statt 10 Stufen; B-21 kostet 11 % mehr und nimmt 31).

## Wirtschaft: Gebäude
Minuten, bis eine weitere Stufe bezahlt ist (ohne Forschung, Stufen zusammen / Anteil am Land):

| Stufen, Land | Preis (Mio) | Stadt | Fabrik | Hafen |
| --- | --- | --- | --- | --- |
| 10, 0,5 % | 10 | 1,9 | 1,4 | 1,3 |
| 30, 1 % | 20 | 3,6 | 2,7 | 2,5 |
| 60, 2 % | 31 | 5,7 | 4,2 | 3,9 |
| 100, 3 % | 46 | 8,4 | 6,3 | 5,8 |

Flugplatz: hier stand 5,6, das war falsch. Sein Preis steigt mit jeder Stufe (60, 80, 100 … Mio, dazu Chips), siehe «Nachgerechnet». Gerechnet aus den Grundzahlen (`G.WELT`); weite Seewege, Schienen und Kaperer ändern es.

## Wirtschaft: Forschung (Preis des Ersten)
Ab welchem Ertrag aus der Quelle sie in 10 Minuten bezahlt ist, Mio pro Minute:

| Stufe | Industrie, Städte, Handel | Eisenbahn |
| --- | --- | --- |
| 1 | 9 Mio, ab 4 | 4,8 Mio, ab 6 |
| 2 | 60 Mio, ab 15 | 32 Mio, ab 43 |
| 3 | 480 Mio, ab 80 | 256 Mio, ab 371 |
| 4 | 1,8 Mrd, ab 225 | 960 Mio, ab 1488 |
| 5 | 6 Mrd, ab 545 | 3,2 Mrd, ab 5280 |

Eisenbahn 3 bis 5 lohnt sich praktisch nie. Öl und Stahl nur mit eigenen Gebieten. Schwach auch «Schneller scharf» (9,4 Mrd) und «Iron Dome» (7,2 Mrd).

## Passt das zur Leitidee?
Zwei Partien auf der Erde bis Minute 8 (`test/land.js`, Startwerte 5 und 7), Einkommen der mittleren Nation: Minute 5 rund 60, Minute 8 rund 150 Mio pro Minute.
- Ein Fletcher (60 Mio) kostet bei Minute 5 rund eine Minute Einkommen: früh bezahlbar, so lassen.
- Die Nationen nutzen das Meer früh kaum: bei Minute 8 15 Zerstörer auf 170 Reiche.
- Landziel-Raketen kosten in der Forschung 352 Mio, dazu Forrest Sherman und Tomahawk: vom Meer aus schwächt man erst deutlich später.

## Nachgerechnet nach den acht Punkten (2.1.2027)
### Waffen
Preis in Mio. Schaden = Gebäudestufen pro Treffer, ohne Abwehr.

| Art | Modelle, Preis | Urteil |
| --- | --- | --- |
| Zerstörer | 60, 95, 155, 250, 500 | neuer lohnt sich: 5 neue schlagen 8 alte für gleiches Geld (letztes Modell: 10 alte). Forschung für Spruance teuer (1,6 Mrd, Yamato 387 Mio), mit Absicht so gesetzt am 31.12.2026 |
| Schlachtschiff | 160, 260, 410, 650, 1300 | gleich |
| Träger | 1100 / 2000 / 3500 für 4 / 7 / 12 Plätze | pro Platz 275, 286, 292: gleich teuer |
| Schuss vom Schiff aufs Land | 4 bis 8 Mio | rund 1 Mio pro Stufe, die billigste Art zu schwächen, aber das Schiff muss nahe heran |
| Marschflugkörper | 30, 37, 45, 60, 75 (mit Chips) | rund 6 bis 7 Mio pro Stufe |
| Bomber | 40, 120, 200, 500 | Flugzeugpreis pro Stufe Schaden 5, 11, 13, 19; er kommt wieder heim |
| Tarnbomber | 120, 350, 800 | 12, 19, 26 |

U-Boote sind nicht im Gefecht gemessen.

### Gebäude, gemessen
Zwei ganze Partien auf der Erde (`test/land.js`, Startwerte 5 und 7), mittlere Nation: Minuten, bis eine Stufe bezahlt ist.

| Minute | Preis einer Stufe (Mio) | Stadt | Fabrik ohne Gebiet, mit Gleis | Hafen, was wirklich ankommt |
| --- | --- | --- | --- | --- |
| 5 | 13 | 2,0 | 1,4 | 2,4 |
| 8 | 23 | 2,5 | 2,0 | die Hälfte schickt in 3 Minuten kein Schiff |
| 11 | 34 | 3,6 | 2,3 | 65 bis 71 % ohne Schiff |
| 14 | 47 | 5,0 | 3,0 | 76 % ohne Schiff |
| 17 | 60 | 6,3 | 3,1 | 73 bis 78 % ohne Schiff |
| 20 | 70 | 4,5 | 3,0 | 74 bis 76 % ohne Schiff |

- Flugplatz bei Minute 14 (Ertrag rund 12 Mio pro Stufe): erste Stufe 6 Minuten, fünfte 14, zehnte 23. Also einer für das Geld, mehr nur für Flugzeuge.
- Neubau kostet ab dem fünften Gebäude je 15 % mehr (höchstens das Vierfache), eine höhere Stufe bringt je 1,25 % mehr: nach 4 bis 5 Gebäuden ausbauen.
- Gebiete, im Vergleich zu einer Fabrik ohne Gebiet (1,0), ein Stern: Gold 1,16. Öl spät im Spiel 0,97 verkauft, 1,5 selbst gebraucht. Stahl spät 0,71 verkauft, 1,1 selbst gebraucht: wer keinen Stahl braucht, stellt auf «Güter» um. Voll zählen 5 Stufen pro Stern.
- Ohne Gleis bringt eine Fabrik nur die Hälfte.
- Forschung: Stufe 1 ab 4, 2 ab 15, 3 ab 80, 4 ab 225, 5 ab 545 Mio pro Minute aus der Quelle. Eisenbahn neu: ab 6, 43, 148, 450, 1173 (vorher 6, 43, 371, 1488, 5280).

### Problem: Häfen warten auf einen freien Platz auf dem Meer
Weltweit fahren höchstens 118 Handelsschiffe (`tradeMax`), bei Minute 14 gibt es rund 300 Häfen. Die Ladung wartet (Mitte 4 Minuten) und ist weg, wenn der Hafen vorher fällt. Von dem, was die Häfen machen, kommt an: Minute 5 45 %, Minute 8 31 %, Minute 11 30 %, Minute 14 25 %. Das Spiel zeigt beim Bauen trotzdem den vollen Ertrag.

Versuch (nicht gebaut): so viele Schiffe wie Häfen. Dann kommen 48 bis 54 % an, das Einkommen der Mitte steigt bei Minute 14 von 455 auf 474 Mio, ein Tick kostet 20,6 statt 19,7 ms. Ein Startwert; das Bild mit mehr Schiffen ist nicht gemessen.
