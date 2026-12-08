# Runde 13, Block 4 (Weite Ansicht): Prüfung 1

Geprüft: Commit `304d698` (eigener Worktree, `build/pixel.html` wie gebaut). Vergleich: Runde 12 (`1560d46`, ebenfalls gebaut).

Bilder: Erde, `PHASE=spaet`, DPR 2, `&schaerfe=2`, `HIDE=1`, wie `test/pixshot.js erde`, danach angehalten und an mehrere Stellen geflogen (Wartezeit 10 s pro Stelle; eine Abwandlung von `pixshot.js` mit Liste von Orten). Zoom zz 0.25, 0.5 und 1 (zz 1 rastet auf 0.75 ein, Stufe 2, 1.5 Kunstpixel pro Feld; zz 0.5 ist Stufe 3, 0.75 Kunstpixel pro Feld; K = 6). Beide Versionen nacheinander mit demselben Spiel (gleicher Startwert, gleiche Ticks). Alle Ausschnitte ohne Glätten vergrössert (PIL NEAREST), links Runde 12, rechts Runde 13.

- `docs/assets/runde13/pruefung/p4_farben_weit.png`: Europa, Nordafrika, Nahost bei zz 0.5, ganzes Bild auf halbe Grösse.
- `p4_nachbarn_europa.png`: Mittel- und Osteuropa bei zz 0.5 (Bildpixel 1240–1900 × 240–640), 1.5×. Polen, Litauen, Ungarn, Belarus, Ukraine.
- `p4_nachbarn_ostafrika.png`: Ostafrika und Madagaskar bei zz 0.5 (Bildpixel 1250–1800 × 550–1050), 1.5×.
- `p4_kueste_zz1.png`: Westküste Norwegens bei zz 1 (Bildpixel 1160–1400 × 560–800), 3×.
- `p4_kueste_zz05.png`: Südnorwegen bei zz 0.5 (Bildpixel 1180–1420 × 580–820), 3×.
- `p4_kueste_inseln.png`: Kleine Sundainseln und Neuguinea bei zz 1 (Bildpixel 1640–1880 × 440–680), 3×.

## 12. Ruhigere Länderfarben (weniger Pink und Violett), Nachbarn unterscheidbar: nein

Der erste Teil ist erfüllt, der zweite nicht.

**Pink und Violett: erfüllt.** Gezählt habe ich die angezeigte Farbe weit weg (Runde 12: Farbe ×1.8 von ihrem Grau; Runde 13: `G.PixMap.calm`, dann ×1.25) der 151 Nationen. Die 350 Bots sind in beiden Versionen gleich grau und zählen nicht mit.

| | Runde 12 | Runde 13 |
| --- | --- | --- |
| Nationen mit Farbton 265–345° und Sättigung (HSL) > 0.5 | 23 | 0 |
| dasselbe mit Sättigung > 0.35 | 29 | 0 |
| höchste Sättigung einer Nation | 1.00 | 0.65 |
| Bildpixel grell Pink/Violett (Farbton 265–345°, HSV-Sättigung > 0.5), Mittelmeer zz 1 | 2.8 % | 0 % |
| dasselbe, Afrika zz 0.5 / Welt zz 0.25 | 1.1 % / 0.9 % | 0 % / 0 % |

Bild `p4_farben_weit.png`: In Runde 12 stechen Magenta und Violett heraus (Polen, Ungarn, Italien, Irak, Mali, Madagaskar). In Runde 13 wirkt die Karte wie ein Atlas in mittleren Tönen, und die Landschaft bleibt darunter lesbar.

**Nachbarn unterscheidbar: nicht erfüllt.** Für alle 281 Paare benachbarter Nationen (mindestens 10 gemeinsame Kanten) habe ich den Farbabstand ΔE (CIE76, Lab) der angezeigten Farben gemessen:

| | Runde 12 | Runde 13 |
| --- | --- | --- |
| Median ΔE | 62 | 47 |
| Paare mit ΔE < 10 (kaum zu unterscheiden) | 8 | 11 |
| Paare mit ΔE < 15 | 15 | 25 |
| Paare mit ΔE < 20 | 24 | 51 |

Neu unter ΔE 10 sind Deutschland/Belgien 22 → 6, Polen/Litauen 19 → 6, Polen/Ungarn 20 → 7, Tansania/Kenia 22 → 6 und Äthiopien/Kenia 47 → 9. Neu unter ΔE 15 sind dazu Irak/Israel 32 → 10, Ungarn/Bosnien 22 → 12, Kenia/Uganda 17 → 12, Bolivien/Paraguay 17 → 12, Frankreich/Spanien 16 → 14 und Uganda/Ruanda 20 → 14. Die 3 Paare unter ΔE 10, die aus Runde 12 bleiben (Griechenland/Serbien, Thailand/Singapur, Sudan/Südsudan), haben schon in OpenFront fast dieselbe Farbe.

Bild `p4_nachbarn_europa.png`, rechts: Polen (115,109,170), Litauen (114,95,156), Ungarn (140,121,182) und Tschechien (128,122,183) sind alle dasselbe graue Schieferviolett. Belarus (131,108,196) und die Ukraine (160,147,190) liegen im gleichen Ton. Diese Länder trennt nur noch die dunkle Grenzlinie. In Runde 12 waren es Violett, Magenta und Rosa. `p4_nachbarn_ostafrika.png`, rechts oben: Zwei lavendelfarbene Nachbarn um Kenia stossen fast ohne Unterschied aneinander.

Ursache (`calm` in `src/06h_pixmap.js`): Violett 265–310° wird auf 238–260° (Blau) gedrückt, Pink 310–345° auf 345–2.5° (Rot), beide mit Sättigung ×0.7. Was vorher über 80° Farbton verteilt war, liegt jetzt in zwei schmalen Bändern. Dazu kommen Helligkeit 0.42–0.66 und Sättigung höchstens 0.5. Benachbarte violette Länder fallen so auf denselben Ton. Vorschlag: Die beiden Bänder nicht zusammendrücken, sondern verschieben (Farbtöne gleichmässig auf freie Plätze verteilen) oder die Helligkeit nach dem Farbton staffeln. Danach mit ΔE der Nachbarn prüfen: kein Paar soll unter 10 fallen, das in Runde 12 darüber lag.

## 13. Küsten in der weiten Ansicht ohne grobe Treppen: nein

**Gepunkteter heller Saum: weg.** Bilder `p4_kueste_zz1.png`, `p4_kueste_inseln.png`: In Runde 12 läuft eine weisse, unterbrochene Linie (Schaum) jeder Stufe der Küste entlang. In Runde 13 gibt es sie nicht mehr, Land geht über ein türkisfarbenes Flachwasser ins Meer über. Im Bild der Karte (`G.PixMap.render` über die ganze Erde, Stufe 3) fallen 67 698 Schaumpixel auf 0.

**Grobe, ungleiche Treppen: unverändert.** Die neue Regel `coastFar` ändert nichts. Ich habe sie über die ganze Erde nachgerechnet (jeder Kunstpixel mit weichem Land zwischen 0.02 und 0.98): Bei 0.75 Kunstpixeln pro Feld sind es 168 025 Küstenpixel, bei 0.375 sind es 41 886. Kein einziger davon kippt gegenüber der alten Schwelle 0.5. Grund: `soft` ist schon ein kubischer B-Spline. Das Mittel aus vier Punkten ±0.5 daneben ist noch weicher und liegt fast immer auf derselben Seite wie die Mitte. Mit den vorsichtigen Schwellen 0.3 und 0.7 kippt es nie. Die Landmaske im Bild ist darum Pixel für Pixel gleich wie in Runde 12. Zähne (Landpixel mit höchstens einem Landnachbarn oder Wasserpixel mit mindestens drei) pro 100 Küstenpixel, Runde 12 → Runde 13:

| Stelle | 0.75 Kunstpixel/Feld (zz 0.5) | 0.375 (zz 0.25) |
| --- | --- | --- |
| Norwegen | 11.8 → 11.8 | 18.6 → 18.6 |
| Ägäis | 9.1 → 9.1 | 11.7 → 11.7 |
| Indonesien | 7.2 → 7.2 | 12.8 → 12.8 |
| Karibik | 6.3 → 6.3 | 11.7 → 11.7 |
| ganze Erde | 8.6 → 8.6 | 14.0 → 14.0 |

Die Treppen sind ohne den Schaum weniger auffällig, aber sie sind noch da. In `p4_kueste_zz1.png` rechts zeigt die Westküste Norwegens Zacken und Stufen von ungleicher Länge.

**Dazu: Weit weg erscheint oft die gröbere Stufe, gestreckt.** Bei DPR 2 zeigte Runde 13 an fast jeder Stelle auch nach 10 s nicht die passende Stufe, sondern die nächstgröbere, doppelt so gross und weichgezeichnet. Bilder `p4_kueste_zz05.png`, `p4_kueste_zz1.png`, `p4_kueste_inseln.png`, `p4_nachbarn_ostafrika.png`, je rechts: Die Küste ist unscharf, und ihre Stufen sind doppelt so gross. Die Grenzen laufen in Treppen von mehreren Feldern. Runde 12 zeigt an denselben Stellen die scharfe Stufe. `G.PixWorld.stats` meldet `denied` 161 schon beim ersten Bild (Europa, zz 1.5, frisch gestartet), 8 307 bei Afrika zz 0.5 (ebenfalls frisch) und 59 163 nach einigen Orten. Die Kacheln belegen dabei 33.5 MB. Bei DPR 1 an derselben Stelle ist `denied` 0, und das Bild ist scharf. Die harte Grenze `capMB` 32 aus Block 1 reicht bei DPR 2 für die weite und mittlere Ansicht nicht aus. Bei zz 1.5 (Europa) fehlen dann sogar die Landesgrenzen ganz. Das kommt nicht aus Block 4, bestimmt aber, wie die Küsten weit weg wirklich aussehen.

Kleinere Beobachtungen, schon in Runde 12: An Kachelkanten ist die Landschaft sichtbar versetzt. In `p4_kueste_inseln.png` endet eine Insel an einer senkrechten Kante. In `p4_nachbarn_europa.png` ändert die Länderfarbe über Belarus an einer waagrechten Kante ihre Stärke.

## Verbote
- Keine Glaskuppeln und keine leuchtenden Fenster in den geprüften Bildern.
- Keine Emojis: Auf der Karte stehen nur gezeichnete Zeichen (Kreis, Fünfeck, Sechseck).
- Keine Rauten.
- Keine gepunkteten Ränder: Der gepunktete Schaum weit weg ist entfernt, und die Grenzen sind durchgezogene dunkle Linien.

## Ergebnis
0 von 2 Punkten ja.
- **Punkt 12 nein:** Pink und Violett sind weg (23 → 0 Nationen), aber benachbarte Länder sind schlechter zu unterscheiden. Neu unter ΔE 10: Deutschland/Belgien, Polen/Litauen, Polen/Ungarn, Tansania/Kenia, Äthiopien/Kenia. Ursache ist das Zusammendrücken von Violett und Pink auf zwei schmale Farbtöne.
- **Punkt 13 nein:** Der helle, gepunktete Saum ist weg. Die Treppen sind aber gleich wie in Runde 12, denn `coastFar` ändert auf der ganzen Erde keinen Pixel. Bei DPR 2 erscheint zudem weit weg meist die gröbere Stufe gestreckt und unscharf, weil die Kacheln an `capMB` abgelehnt werden.
