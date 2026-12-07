# Runde 11, neuer Block 3: Prüfung 2 (Städte in der Pixel-Version)

Geprüft: `build/pixel.html` auf Stand `8302916` («Nachbesserung nach Prüfung 1»). Frühere Prüfberichte habe ich nicht gelesen.

Aufnahmen (Chromium, Playwright, 1280 × 760):
- `PHASE=spaet NAMES=nah,spiel node test/pixshot.js erde … 8,16`
- `PHASE=spaet STUFEN=1 … erde … 8,16`, dazu eine angepasste Kopie von `test/pixshot.js`, die die Kamera auf jede Stadt, Fabrik und jeden Hafen einzeln setzt (Zoom 16, `WAIT=4000`)
- `WAIT=5000 NAMES=nah,spiel node test/pixshot.js szene 171 … "" 8,16`, ebenfalls je Gebäude einzeln
- Zusatz in Szene 171: Stadt Level 30 bei (41,8), drei Tiles vor der Grenze zu Ostland, und drei Städte mit Level 9 bei (12,5), (28,5) und (41,19), um gleiche Stufen zu vergleichen
- Besitz der Felder in Szene 171 aus `g.owner` ausgelesen (Hafen bei (34,26))
- `node test/speicher.js`

Die Bilder liegen in `doku/pruefer/bilder-r11b3neu2/` und sind mit NEAREST vergrössert (Faktor im Text). Koordinaten gelten im gespeicherten Bild.

Vorbild Runde 3: `bilder-r11b3neu2/00_runde3_vorbild.png`

---

## 9. Keine Strassen in der Stadt: **ja**

Bilder: `02_szene171_stadt30.png` (3×), `03_erde_stadt40_bahnhoefe.png` (3×), `12_erde_stadt15_bahnhof.png` (3×)

Keine Stadt hat innen eine Strasse. Die Landstrasse endet am Stadtrand neben dem Bahnhof: in `03` links bei x 0–300, y 420–470 und rechts bei x 860–1050, y 380–420; in `12` kommt sie von oben bis y ≈ 390. Zwischen den Gebäuden liegen aber fast nur dunkle, blauschwarze Fugen aus Umriss und Schatten. Helle Fugen und kleine Plätze gibt es nur wenige: in `02` ein heller Fleck mit Baum in der Mitte bei x 340–400, y 520–580 und einen hellen senkrechten Streifen bei x 455–470, y 470–560. Am Rand von zwei Städten liegt eine schmale helle Linie, die wie ein Fussweg aussieht (siehe Punkt 14).

## 10. Kein Quadrat, keine Raute, natürlicher Umriss: **ja**

Bilder: `01_stufen_1_3_5_7_9_30.png` (2×), `04_vier_staedte_stufe9.png` (3×), `10_stadt30_an_grenze.png` (3×), `13_stufe3_reihe.png` (6×)

Keine Stadt ist ein Quadrat oder eine Raute. Die vier Städte mit Level 9 in `04` haben deutlich verschiedene Umrisse: ein Kreuz im Schnee, eine breite Form am Waldrand, eine kompakte Form am Wasser und einen Block mit einer Häuserreihe. Ab Stufe 5 entsteht aus Kern und Anbauten ein unregelmässiger Haufen (`01`, untere Reihe). Einschränkungen: Stufe 3 (`13`, und `01` oben Mitte) ist eine gerade Reihe aus drei Gebäuden auf einem fast rechteckigen Boden. Der Kern der Stadt Level 30 in Szene 171 (`02`, x 170–660, y 210–720) ist ein ziemlich gerades, hochkantes Rechteck, an das aussen Häuser angesetzt sind. An der Grenze wächst die Stadt nicht in eine andere Richtung, sie wird stattdessen auf eine kleinere Stufe gesetzt (`10`, siehe Punkt 16).

## 11. Höhe von innen nach aussen, klar sichtbar: **nein**

Bilder: `01_stufen_1_3_5_7_9_30.png`, `02_szene171_stadt30.png`, `03_erde_stadt40_bahnhoefe.png`, zum Vergleich `00_runde3_vorbild.png`

Aussen stehen kleine Häuser mit Satteldach und Garten, innen graue Gebäude. Diese Abstufung ist sichtbar, besonders in `01` unten rechts (Level 30) mit dem Ring roter Häuser. Die Höhe selbst liest man aber kaum. Fast von oben gesehen sind Türme und mittlere Blöcke gleich graue Kästen mit blauen Fensterbändern. Man erkennt die Höhe nur an etwas längeren Fassaden, zum Beispiel in `03` bei x 560–610, y 480–570. Im Vorbild Runde 3 (`00`) ragen die Hochhäuser in der Mitte klar über die Blöcke hinaus. Mit jeder Stufe kommen mehr Gebäude dazu (Level 1: 2, Level 3: 3, Level 5: etwa 6, Level 30: über 30), sichtbar höhere Türme aber nicht.

## 12. Gebäude verschieden: **nein**

Bilder: `02_szene171_stadt30.png`, `05_gleiche_haeuschen_hecken.png` (8×), `03_erde_stadt40_bahnhoefe.png`, `06_erde_stadt7_bodenring.png` (4×)

Vorhanden sind verschiedene Grundflächen, leicht versetzte Gebäude und ein dunkler Umriss. Die Dächer haben drei Farben (Grau flach, Rot und Ocker als Satteldach), aber nur zwei Formen. Die Häuschen am Rand sind immer dasselbe Bild. In `05` stehen bei x 20–950, y 260–590 drei gleiche ockerfarbene Häuschen in einer Reihe, in `03` unten (x 300–480 und x 640–840, y 430–630) Reihen gleicher Ockerhäuser. Der Kern wirkt wie Spalten aus ähnlichen grauen Kästen (`02`, x 180–650), und die Stadt Level 7 auf der Erde (`06`) besteht nur aus grauen Kästen, ohne Haus, Garten oder andere Dachfarbe. Einen Schlagschatten in eine Richtung sieht man nicht: Der dunkle Rand liegt gleich breit auf allen Seiten.

## 13. Grün in der Stadt: **ja**

Bilder: `01_stufen_1_3_5_7_9_30.png`, `02_szene171_stadt30.png`, `07_ostland_weg_ring.png` (5×)

Zwischen den Gebäuden stehen einzelne Bäume, zum Beispiel in `02` in der Mitte bei x 345–395, y 520–580, und unten bei x 240–300, y 700–750 und x 560–620, y 710–760. Am Rand gibt es Gärten mit Hecke und mehr Bäume, aussen also mehr Grün als innen. Das ist aber weniger als in Runde 3 (`00`, Baumgruppen und ein runder Park). Im Kern grosser Städte stehen nur ein bis zwei Bäume.

## 14. Eingebaut in die Landschaft (heller Boden, weicher Rand): **ja**

Bilder: `01_stufen_1_3_5_7_9_30.png`, `12_erde_stadt15_bahnhof.png`, `06_erde_stadt7_bodenring.png`, `07_ostland_weg_ring.png`, `13_stufe3_reihe.png`

Unter jedem Haufen liegt ein heller, grau-beiger Boden mit unregelmässigem, abgetrepptem Rand. Darum liegt ein Band aus hellerem Gras. Gemessen in `erde_4_stadt15`: Gras (109,140,70), dann etwa 8 Bildpunkte (120,154,77), dann der Boden (164,157,153). Eine harte rechteckige Lichtung gibt es bei Städten nicht. Mängel:
- Der Übergang hat nur diese eine Stufe und ist damit weniger weich als ein Decal.
- Bei Stufe 3 (`13`) ist der Boden fast ein Rechteck mit gerundeten Ecken.
- Im Boden sind Löcher, die als helle Ringe oder Wege wirken: `06` bei x 265–640, y 190–560 (heller C-Bogen um eine Grasinsel) und `07` bei x 380–720, y 490–640 (heller L-förmiger Pfad um Bäume).
- Bäume mit dunkelbraunem Umriss wirken vor Wald wie braune Kreise (`07` bei x 70–170, y 460–550; `03` bei x 310–400, y 340–400).

## 15. Fabriken und Häfen auf so einem Boden: **nein**

Bilder: `08_fabrik_boden.png` (4×), `08b_fabrik_gesamt.png` (2×), `09_hafen_grenze.png` (3×)

Die Fabrik steht auf einem eigenen, olivgrauen und gesprenkelten Werkhof. Er ist im Kern rechteckig (`08`, linke Kante gerade bei x ≈ 50, unten ein Betonstreifen mit Fugen bei y 570–660), mit einem schmalen hellen Grasband. Das ist ein anderer Boden als bei den Städten. Der Hafen steht auf einem gepflasterten Kai mit einem regelmässigen Punktmuster. Zur Landseite hat er eine harte, gerade, dunkle Kante (`09`, x 180–215, y 180–650). Nur oben links liegt ein kleines Stück hellen Bodens (x 130–200, y 160–280).

## 16. Weiter wie Runde 10: **ja**

Bilder: `10_stadt30_an_grenze.png`, `01_stufen_1_3_5_7_9_30.png`, `09_hafen_grenze.png`

- **Grenze:** Die Stadt Level 30 drei Tiles vor der Grenze zu Ostland (`10`, Grenzlinie bei x ≈ 545–590) wird auf eine kleine Stufe gesetzt und bleibt diesseits der Linie. Laut `G.pixStage` in `src/06j_pixworld.js` wird die Stufe gesenkt, bis die Form nur auf eigenem Land steht. Keine Stadt in den Bildern reicht über eine Grenze. Nebenbefund: Der Kai des Hafens in Szene 171 reicht etwa 40 Bildpunkte unter die Grenzlinie (`09`, Linie endet bei x 210, y 530–560; der Kai reicht bis y ≈ 650). Laut `g.owner` ist Zeile 27 dort Land ohne Besitzer.
- **Sechs Stufen:** Level 1, 3, 5, 7, 9 und 30 ergeben sechs verschiedene Bilder (`01`; `cstage` hat die Stufen 0 bis 5).
- **Glaskuppeln, leuchtende Fenster:** keine gesehen. Die Fenster sind blaugrau. Auf einigen Dächern sitzen einzelne rote Punkte (Antennenlichter, z. B. `02` bei x 360–400, y 270–290). Sie leuchten nicht.
- **Speicher:** `node test/speicher.js` ergibt nach dem Zoomen Heap 525 MB und Kacheln 50 MB. Das liegt im Vergleichswert (525 bis 526 MB, 46 bis 51 MB) und unter der Grenze von 53 MB.

## Zusatz: Bahnhof am Stadtrand, wo das Gleis ankommt: **ja**

Bilder: `03_erde_stadt40_bahnhoefe.png`, `12_erde_stadt15_bahnhof.png`, `04_vier_staedte_stufe9.png`

In `03` stehen links (x 110–290, y 280–400) und rechts (x 870–1050, y 240–360) Bahnhöfe direkt am Rand, das Gleis endet jeweils dort. In `12` liegt der Bahnhof am Nordrand (x 150–290, y 30–410), wo Gleis und Strasse ankommen. Bei den Städten mit Level 9 (`04`) steht er unten, am Wasser links bzw. rechts am Rand.

## Allgemeine Regeln der Grafik

- **Emojis, Rauten:** keine gesehen.
- **Weiche Verläufe:** keine in den Gebäudebildern.
- **Gepunktete Ränder:** Grenzfälle.
  - Die Gartenhecken bestehen aus einer Linie mit abwechselnd hellen und dunklen Bildpunkten und wirken gestrichelt (`05`, rechts bei x 940–1060, y 180–400).
  - Der Hafenkai hat ein Punkteraster (`09`).
  - Das diagonale Gleis erscheint als Schachbrettmuster (`11_erde_spiel_uebersicht.png`, x 150–230, y 310–440, und x 570–620, y 300–350).
- Nebenbefund ausserhalb der Städte:
  - Die Flugabwehr steht auf einem harten, quadratischen Betonraster (`11`, x 95–220, y 40–165).
  - In `erde_nah` (Zoom 8) war die Landschaft nach 2,5 s noch grob und unscharf, die Städte dagegen scharf.

---

## Wichtigste Mängel

1. **Höhe nicht lesbar (11):** Türme und Blöcke sind gleich graue Kästen von oben. Höhere Türme pro Stufe sieht man nicht, anders als im Vorbild Runde 3.
2. **Gleiche Häuschen (12):** Die Randhäuser sind immer dasselbe Bild (rot oder ocker) und stehen oft in Reihen. Die Stadt Level 7 auf der Erde hat nur graue Kästen. Ein Schlagschatten in eine Richtung ist nicht zu erkennen.
3. **Fabrik und Hafen (15):** Sie stehen nicht auf dem Stadtboden. Die Fabrik hat einen rechteckigen Werkhof, der Hafen einen Kai mit harter Landkante und Punkteraster.
4. **Löcher im Stadtboden (14):** Sie wirken als helle Wege oder Ringe (Erde Level 7, Ostland Level 12). Baumkronen mit braunem Umriss wirken vor Wald wie braune Kreise.
5. **Rand des Bodens (14):** Er hat nur eine Stufe helleres Gras. Bei Stufe 3 ist der Boden fast ein Rechteck.
6. **Hafen über der Grenze (16):** Der Kai in Szene 171 reicht unter die Grenzlinie.
7. **Wenig helle Fugen (9) und wenig Grün im Kern (13):** Zwischen den Gebäuden liegen fast nur dunkle Fugen, im Kern grosser Städte stehen ein bis zwei Bäume.
