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

Flugplatz: 5,6, der Preis steigt nicht mit den Städten. Gerechnet aus den Grundzahlen (`G.WELT`); weite Seewege, Schienen und Kaperer ändern es.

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
