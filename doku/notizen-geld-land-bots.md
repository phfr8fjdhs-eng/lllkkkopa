# Notizen: Geld, Land und Bots im Langen Spiel (25.12.2026)
Auftrag von Lenno: eine ganze Partie mit Rework durchspielen, selber nach Problemen suchen, vor allem bei Geld und Landanteil. «Man sollte nicht zu schnell zu viel Land haben, vielleicht mehr Bots.» **Nur gemessen und aufgeschrieben, nichts davon ist gebaut.**

## Wie gemessen
- Ganze Partien ohne Bild: `test/land.js` (Erde, Langes Spiel, Rework an, 600 Bots, 169 Nationen, «Mittel»). «Starker Spieler» heisst `SPIELER=stark FREI=1`: ein Programm, das einen freien Start sucht, Bots frisst und alles Gold ausgibt. Es spielt ordentlich, aber nicht wie ein guter Mensch.
- Zwei ganze Partien im Browser mit Rework (70 Minuten, Worker, 4×, `test/durchspielen.js` mit `?rework=1`).
- Meist drei Startwerte (7, 11, 23). Der Startplatz macht viel aus, einzelne Zahlen sind ungenau, die Richtung ist in allen Läufen gleich.

## Rework: keine Fehler gefunden
- Browser: 2 × 70 Minuten, kein Fehler der Seite, kein kaputter Text, kein Stillstand. In der zweiten Partie lebte der Spieler bis Minute 47 (12 Städte, Häfen, Bahn, Krieg).
- Schiffe: bis zu 318 Kriegsschiffe zugleich, 38 Minuten lang jeder Tick geprüft: kein Sprung, keines auf Land.
- Nicht geprüft: eine grosse Seeschlacht mit eigenen Schiffen von Hand, Tempo auf einem echten Gerät.

## Befund
### 1. Bots sind zu schnell weg
Von 600 Bots leben nach 6 Minuten noch 260 bis 300, nach 10 Minuten 170 bis 190, nach 24 Minuten 55 bis 75. Freies Land ist nach 6 Minuten fast weg (8 bis 10 %).

### 2. Am Anfang kommt das Geld aus der Beute
Das feste Einkommen ist 0,09 Mio. pro Minute (`goldRate`), egal wie gross das Reich ist. Ein Bot spart die ganze Zeit (0,045 Mio. pro Minute), wer ihn erobert, bekommt die Hälfte. Wer Bots frisst, hat so 0,5 bis 1,5 Mio. pro Minute, wer keine erreicht, 0,1. Bots geben also Land **und** Geld, der Vorsprung wächst doppelt.

### 3. Nationen hören auf zu bauen
Das mittlere Konto liegt von Minute 16 bis 68 immer bei etwa 1,5 Mio., es passiert nichts damit. Grund in `AI.construct` (`src/05_ai.js`): höchstens 4 Stadtstufen und 2 Fabriken auf «Mittel» (8 und 3 auf «Schwer»), ein Ausbau erst ab 2,5 Mio. auf dem Konto. Auf «Schwer» ist es gleich.

### 4. Spät gewinnt, wer Gebäude erobert
Ab Minute 50 gibt es ein bis zwei Riesen. Beispiel (Startwert 11, Minute 68): Mauretanien mit 530 Stufen an Städten, Fabriken und Häfen, davon 2 selber gebaut, der Rest erobert. Davon etwa 40 Mio. Gold pro Minute, fast alles Bahn. Kanada mit fast so viel Land wie der Zweite: 1 bis 2 Mio.
Selber bauen lohnt sich im Vergleich kaum. Der Riese kommt oft aus dem Nichts (klein bis Minute 50, dann in 15 Minuten vorne).

### 5. Die Mitte der Partie steht still
Von Minute 20 bis 50 ändert sich fast nichts (die fünf Grössten 30 bis 35 %). Nach 60 bis 70 Minuten hatte keine Partie einen Sieger (8 bis 16 %, nötig sind 30 %).

### 6. Start in Mitteleuropa
Der einfache Testspieler war dort nach 1 bis 6 Minuten weg: kein Platz, sofort umringt. Mit freiem Start lebte der starke Spieler meist über 40 Minuten.

### 7. Nationen bekommen die Forschung geschenkt
Sie haben alle zur gleichen Zeit gleich viel (21 Forschungen am Anfang, 41 ab Minute 15, 68 am Schluss). Der Spieler hatte nach 28 Minuten 10.

## Mehr Bots: was es bringt
Starker Spieler, 24 Minuten, je drei Startwerte. «Spieler 5 %»: wann er 5 % der Erde hatte.

| Versuch | Bots übrig Min 10 | Top 5 Min 10 | Top 5 Min 24 | Spieler 5 % |
| --- | --- | --- | --- | --- |
| Heute, 600 Bots | 169–188 | 21–22 % | 30–31 % | einmal, Min 11 |
| 1000 Bots | 281–323 | 15–18 % | 23–25 % | zweimal, Min 8 |
| 1500 Bots | 462–602 | 12–17 % | 23–26 % | zweimal, Min 7 bis 8 |
| 1000 Bots, nur 40 % Gold | 257–327 | 15–18 % | 24–25 % | zweimal, Min 8 |
| **1000 Bots, 40 % Gold, doppelte Truppen** | 340–375 | 13–15 % | 23–24 % | zweimal, Min 10 bis 12 |
| dazu Angriffe auf Länder langsamer (0,35 statt 0,5) | 404–444 | 11–15 % | 21–26 % | einmal, Min 10 |

- Mehr Bots allein bremsen die Nationen, aber ein guter Spieler wächst sogar schneller: mehr Futter. Sie müssen auch zäher und ärmer sein.
- 1500 bringt kaum mehr als 1000.
- Langsamere Angriffe bringen wenig dazu und machen alles zäher.
- 1000 Bots kosten über die ganze Partie nicht mehr Rechenzeit als 600 (gleich lange Läufe, mit den anderen Änderungen zusammen).
- Erobertes nur noch mit halber Stufe (ein Startwert, 68 Minuten): grösster 328 statt 530 Stufen, aber immer noch ein Riese mit über 20 Mio. pro Minute. Allein zu wenig.

## Vorschlag, in dieser Reihenfolge
1. **Bots:** auf der Erde 1000 statt 600, doppelte Truppen, 40 % des Golds (`defaultBots`, Regler bis 1000, `maxTroops`, `troopGrowth`, `goldRate`). Gemessen.
2. **Nationen geben ihr Gold aus:** mehr Städte und Fabriken nach Landgrösse, Ausbau schon ab etwa 1,2 Mio. Noch nicht gemessen. Gefahr: stärkere Nationen, für Anfänger schwerer.
3. **Bahn und Erobertes bremsen:** Eroberte Gebäude verlieren die halbe Stufe, dazu bringt die Bahn pro Station weniger, je mehr Stationen ein Reich hat. Der zweite Teil ist noch nicht gemessen.
4. **Danach** neu messen, ob Partien ein Ende finden; dann erst über die 30 % reden.

Gegen Vorschlag 1 spricht nur: Die ersten Minuten werden für schwache Spieler härter, weil Bots nicht mehr so leicht fallen. Einer von drei Testspielern schied dort nach 17 Minuten aus.

## Zu entscheiden
1. Vorschlag 1 so bauen, für alle oder zuerst hinter einem Schalter?
2. Soll ein kleiner Spieler am Anfang mehr festes Einkommen haben (heute 0,09 Mio. pro Minute), wenn die Beute kleiner wird?
3. Wie lange soll eine Partie auf der Erde dauern?
