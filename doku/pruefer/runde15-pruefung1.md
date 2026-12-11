# Runde 15, Prüfung 1 (unabhängiger Prüfer, 11.12.2026)

Geprüft: Stand `d2c236b`. Bilder in `docs/assets/stadttypen/nachher/` (alle 17 Orte, nah und mittel), `docs/assets/stadttypen/typen.png`, Szene 180 (`scratchpad/s180/szene180_nah.png`, `_mittel.png`). Selbst gemessen: `node test/stadtruckeln.js 4 spiel`, `node test/stadtruckeln.js 1 nah`, dazu «vorher» mit dem Worktree von `main` (`HTML=…/main/build/pixel.html node test/stadtruckeln.js 4 spiel`). Dazu `node test/stadttypen.js` (ohne Ordner).

## Punkte

**1. Zuerst messen (vorher, CPU 1× und 4×): ja.** Tabelle in `doku/leistung.md`, Abschnitt «Runde 15», mit 1× und 4×, Zoom «Spiel» und «nah», Kacheln pro Aktion. Meine Wiederholung von «vorher, 4×, Spiel»: 13 / 894 Bilder über 33 ms, grösstes 50.1 ms, 2 Kacheln pro Aktion. Passt zu den 10 bis 22 der Doku.

**2. Städte nicht mehr in den Kacheln: ja.** Meine Messung «nachher»: «Kacheln gebaut 0» bei jeder Aktion (Setzen, Stufe 3, 5, 7, 9, 30), bei 4× Spiel und 1× nah. Vorher bei jeder Aktion 2. Fabrik, Hafen, Militär habe ich nicht eigens geprüft.

**3. Drei Stadt-Bilder mit Bodenplatte: teilweise.**
- Typen gut unterscheidbar (`typen.png`): Sand mit Lehmwürfeln, flachen Dächern, Palmen; Schnee mit Holzfronten, verschneiten Dächern, Tannen; wächst mit der Stufe.
- Platte: unregelmässiger, gestufter Rand, deckt den Wald (`wald_nah.png`, `taiga_nah.png`, `kueste_nah.png`) und wirkt dort wie eine Lichtung. Gut.
- **Nicht über Wasser: verletzt.** Die Platte wird am Wasser abgeschnitten, die Häuser und Bäume aber nicht (`src/06d_pixart.js`, `wetAt` nur in `cityPlate`). Häuser und Bäume stehen auf dem Wasser in `groenland_kueste_nah.png` (Hochhäuser, Bäume im Meer), `kueste_nah.png`/`_mittel.png` (Genua, zwei Häuser und zwei Bäume im Meer), `spitzbergen_nah.png` (die Stadt steht quer über dem Fjord, Häuser mitten auf dem Wasser), `tibet_nah.png` (obere Häuserreihe über dem See).
- **Nicht über Fluss: verletzt.** Der Fluss läuft mitten durch die Platte und unter Häusern/Platz durch: `fluss_nah.png` (Fluss quer über den grauen Platz, Hochhaus direkt am/auf dem Fluss), `nil_nah.png` (Fluss senkrecht durch die Sandplatte), `sahel_nah.png` (Fluss diagonal durch die Platte, Palme auf dem Fluss).
- Baumstümpfe: in keinem Bild zu erkennen (auch nicht vergrössert). Der Code setzt 2 × 2 Pixel mit Wahrscheinlichkeit 7 % auf einem 4er-Raster, praktisch unsichtbar.
- Rauch: in keinem Bild sichtbar. Laut Code nur bei eigener, gebauter Stadt in Zoom «Spiel» (`06_view.js` Z. 3393); alle Ortsbilder sind vor dem Start (ohne Besitzer) aufgenommen, die Szene 180 zeigt die Schneestadt nicht. Also nicht belegt.
- Schneestadt: die steilen Dächer sind als grosse weisse Blöcke mit Streifen gezeichnet, ab Stufe 3 ein dichtes Gewirr, Holzwände nur in der untersten Reihe sichtbar (`typen.png`, `tibet_nah.png`). Als «Holzhäuser mit steilem Dach» nur mit Mühe lesbar.
- Verbote: keine Glaskuppeln, keine Emojis, keine Rauten, keine gepunkteten Ränder gefunden. In `fluss_nah.png` und `alpen2_nah.png` grauer gepflasterter Platz mit dünnen hellgrauen Linien (Zäune/Wege) in der normalen Stadt; wirkt wie Wege, Grenzfall zu «keine Strassen in der Stadt».

**4. Typ aus der Karte: ja, mit Abweichung von der wörtlichen Regel.** `node test/stadttypen.js`: alle erwarteten Orte richtig («alles in Ordnung»); Sahara Sand, Grönland Schnee, Alpen normal, Wald/Küste/Fluss normal. Ganze Erde: 67 % normal, 12 % Sand, 21 % Schnee, Schnee nur nördlich 60° und in Antarktis/Hochgebirge. Abweichung: Alpen hat im Kreis 6 **63 % Schnee** und wird trotzdem normal, weil zusätzlich ein Kreis 18 («Schnee weit» 29 %) zählt. Das erfüllt «Gipfel geben keine Schneestadt», ist aber nicht die Regel «≥ 50 % im Radius 6» wie bestellt; muss in der Doku klar stehen. Sichtbar: keine Schneestadt auf Grün, keine Sandstadt auf Gras gefunden. Umgekehrt steht eine **grüne Platte** mitten in Schnee bzw. kahlem Fels: `alpen_nah.png`, `alpen2_nah.png` (grüne Insel im Schnee), `tibet_hoch_nah.png` (hellgrüne Insel in grau-braunem Fels, 11 % Schnee). Regelkonform, sieht aber fremd aus.

**5. Test über die ganze Erde und Bilder: ja.** `test/stadttypen.js` mit 17 Orten (alle verlangten: Sahara, Grönland, Alpen, Himalaya, Wald, Wüstenrand, Küste, Fluss) plus Verteilung über die Erde; Bilder nah und mittel vorhanden. Mangel: «nah» und «mittel» unterscheiden sich kaum im Massstab (z. B. `sahara_nah.png` und `_mittel.png`), «mittel» zeigt die Stadt also nicht wirklich aus mittlerer Distanz.

**6. Nochmals messen, vorher/nachher in der Doku: ja, aber das längste Bild ist geschönt.** Meine Läufe «nachher»:
- CPU 4×, Spiel: **2 / 894** über 33 ms (Doku: 3 bzw. 1), aber **grösstes Bild 116.7 ms** (bei Stufe 3, `View.draw` 41.5 ms; Stufe 7: `View.draw` 54.2 ms). Doku nennt als längstes 50.0 ms.
- CPU 1×, nah: 0 / 894, grösstes 16.8 ms (Doku: 0, 33.3 ms). Passt.
- Vorher (main), 4×, Spiel: 13 / 894, grösstes 50.1 ms.
Die Anzahl Ruckler sinkt klar (13 → 2), das Ruckeln durch Kacheln ist weg. Aber das einmalige Bauen des Stadtbildes in `View.draw` (bis 54 ms bei 4×) gibt nun einzelne Bilder, die **länger** sind als vorher. Die Doku erwähnt den Effekt nur für Stufe 30 und «nah»; bei mir trat er bei Stufe 3 und 7 auf Zoom «Spiel» auf.

## Mängel, nach Wichtigkeit
1. **Häuser und Bäume stehen auf Wasser** (Meer, Fjord, See): `spitzbergen_nah.png`, `groenland_kueste_nah.png`, `kueste_nah.png`, `tibet_nah.png`. Nur die Platte meidet das Wasser, die Gebäude nicht. Auftrag «nicht über Wasser» verletzt.
2. **Fluss läuft durch die Stadt** unter Platz und Häusern: `fluss_nah.png`, `nil_nah.png`, `sahel_nah.png`.
3. **Einzelbild bis 116.7 ms** beim Ausbau (CPU 4×, Spiel), weil das Stadtbild synchron in `View.draw` gebaut wird (bis 54 ms). Doku nennt 50 ms und nur Stufe 30; nachführen und das Bauen im Voraus oder verteilt erledigen (z. B. nächste Stufe vorwärmen).
4. **Baumstümpfe nicht sichtbar** in keinem Bild.
5. **Rauch nicht belegt**: kein Bild zeigt eine eigene Schneestadt im Spiel-Zoom mit Rauch.
6. Schneestadt ab Stufe 3 schwer lesbar (Dachblöcke überdecken die Holzhäuser).
7. Grüne Platte der normalen Stadt in Schnee oder kahlem Fels (Alpen, Tibet hoch) wirkt wie eine fremde Insel; Platte könnte sich dem Boden angleichen (Erde/Fels statt Gras).
8. Typregel weicht von der Bestellung ab (zusätzlich Kreis 18; Alpen 63 % Schnee im Radius 6 bleibt normal) – vertretbar, aber in `doku/stil.md` und `doku/leistung.md` ausdrücklich nennen.
9. Graue Linien/Platz in normalen Städten (`fluss_nah.png`) wirken wie Wege; prüfen gegen «keine Strassen in der Stadt».
10. Bilder «nah» und «mittel» fast gleicher Massstab.
