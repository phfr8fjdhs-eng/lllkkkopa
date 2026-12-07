# Runde 12, Block 4 (Gebäude): Prüfung 1

Geprüft: Commit `99d0fa6` in einem eigenen Worktree, neu gebaut (`build/pixel.html` gleich wie `docs/pixel.html`). Vergleich: `docs/pixel.html` aus `8d176c3` (Block 3, Gebäude wie Runde 11), im Folgenden «alt».
Bilder: `node test/pixshot.js erde` mit `PHASE=spaet DPR=2 WAIT=10000 Q='&schaerfe=2'`, zz 8, 16, 32, dazu `STUFEN=1`; Szene 172 mit `HIDE=1` (20,13 und 6,20). Vergrössert nur ohne Glätten (nearest). Bilder in `doku/pruefer/bilder-r12b4/`.
Zusätzlich habe ich in einer Kopie der Seite in `/tmp` mitgezählt, welche Bürobauten (`office`) und Dachfarben (`ROOF11`) beim Bau jedes Stadtbilds wirklich entstehen. Gezählt wurde für alle 6 Stufen und alle 8 Varianten (`cs = st + 8 · dirs`, `src/06f_pixdraw.js:228`).

## Ergebnis
| Punkt | Urteil | kurz |
| --- | --- | --- |
| 13 Hochhäuser mit Dach, Wand, langem Schatten, höchster Turm sofort erkennbar | ja | Dach mit Aufbauten, Garten, Tank; der höchste Turm mit Helipad; Wand und Schattenband sichtbar |
| 14 Blöcke in mindestens drei klar verschiedenen Formen und Dachfarben | nein | Dachfarben ja (vier); Formen nein: im Spiel fast nur Quader |
| 15 kleine Städte: ein bis zwei Türme in der Mitte, rote Häuser am Rand | ja | Stufe 0 (freies Land), 1 und 2 |
| 16 Fabrik und Flugabwehr ohne graue Platte, weicher Rand | ja | |
| 17 Karte und Gebäude gleich fein, Speicher nicht höher als nach Block 1 | ja | gleiche Pixelgrösse bei zz 8/16/32; Speicher im Rauschen |
| 18 Musterbild nach höchstens 45 Minuten, gepusht | ja | Kleinigkeit in der Beschriftung, siehe unten |

## 13: ja
- Jeder Turm hat ein eigenes Dach (`roofTop`, `src/06d_pixart.js:485`): eine helle Brüstung, darauf Technik (Treppenhaus und Lüftung mit rotem Punkt), ein Dachgarten oder ein Wassertank. Alt waren die Dächer fast gleich grau mit Antennen. Bild `p13_stadt_z16_alt_neu_x2.png` (links alt, rechts neu) und `p13_p14_stadt_z32_neu_x3.png`.
- Der höchste Turm hat eine abgesetzte Krone mit Helipad (`gtower` Art 3, `src/06d_pixart.js:516`; Plan `src/06h_pixmap.js:1138`). Er ist in jeder Stadt das erste, was man sieht: im Spielzoom ein dunkler Kreis mit hellem Ring und hellem Kreuz (`p13_helipad_z16_x10.png`), bei zz 32 ein lesbares «H» (`p13_p14_stadt_z32_neu_x3.png`, Mitte oben). Gezählt ist er pro Stufe 3 höher als der nächste Turm (Stufe 5: 27 gegen höchstens 21).
- Die Seitenwand nach unten ist zu sehen: Unter jedem Dach liegt die blaugraue Fensterwand, beim Helipad-Turm am längsten. Am klarsten ist das in kleinen und mittleren Städten (`p13_p15_stufen_z16_alt_oben_neu_unten_x2.png`, untere Reihe, 2. und 3. Stadt) und in Szene 172 auf dem Schnee (`p13_szene172_stadt12_alt_neu_x3.png`, rechts der Turm mit Helipad).
- Langer Schatten (`castShadows(…, fill)`, `src/06c_pixel.js:177`, Aufruf `src/06d_pixart.js:710`): Er liegt als geschlossenes Band nach rechts unten, auf dem Belag dunkel blaugrau und auf dem Gras als dunkleres Grün. Zu sehen ist das in `p13_p15_stufen…png` unten, 3. Stadt rechts des Turms, und in `p13_p14_stadt_z32_neu_x3.png` unten rechts. Im Spielzoom wirkt der Schatten auf Gras schwach (Stärke 0.3), aber er ist da.
- Einschränkung: In der grossen Stadt (Stufe 5) stehen die übrigen Türme dicht und sind 18 bis 21 hoch. Ihre Reihenfolge liest man nicht. Klar ist nur, welcher Turm der höchste ist. Der Punkt verlangt «welche Türme am höchsten», darum knapp ja.

## 14: nein (Dachfarben ja, Formen nein)
- Dachfarben: ja. `ROOF11` (`src/06d_pixart.js:576`) gibt Grau, Terrakotta, Sand und Schiefer. Gezählt über alle Varianten der Stufe 5: 22 grau, 16 terrakotta, 11 sand, 19 schiefer; Stufe 4: 9 / 9 / 10 / 14. Im Bild sieht man Terrakotta oben, Schiefer rechts und Sand oben links (`p13_p14_stadt_z32_neu_x3.png`). Nicht mehr alles grau.
- Formen: nein. `office` (`src/06d_pixart.js:532`) kennt vier Formen. Die Form fällt aber auf den Quader zurück, wenn das Grundstück schmaler ist als 2.2 (L, Stufen) oder 2.6 (Hof) Einheiten (`:534`, `:537`, `:541`). Die Grundstücke der Stadt sind meist so schmal. Gezählt in allen 48 Stadtbildern des Spiels (6 Stufen × 8 Varianten):
  - 85 Bürobauten, davon 76 Quader, 4 L, 3 «zwei Stufen» und 1 Hof;
  - 0 Bürobauten in Stufe 0 und 1;
  - in Stufe 5 nur 3 bis 7 pro Stadt; die übrigen Blöcke (`slab`, `low`) sind immer Quader;
  - Variante 0 (Erde, Alpen): Stufe 4 hat 2 Quader und 2 L, Stufe 5 nur 3 Quader.

  Eine Stadt zeigt also meistens nur Quader, höchstens eine zweite Form. Drei klar verschiedene Formen sieht man in keiner Stadt (keine Variante hat drei Formen). Im Spielzoom heben sich auch die wenigen L kaum ab, weil die Blöcke zwischen Türmen und Häusern eingeklemmt sind (`p13_stadt_z16_alt_neu_x2.png`).

## 15: ja
- Stufe 0 auf freiem Land (Szene 172, Stadt Level 1 bei 4,22): ein Turm mit Helipad in der Mitte, ein rotes Haus am linken Rand, ein flacher Block. Alt gab es diese Stadt in der Szene noch nicht. Bild `p15_szene172_stufe0_alt_neu_x4.png`. Plan: `src/06h_pixmap.js:1070` (Platz), `:1115` (`nG` 1, 2, 2 …, `nH` ab Stufe 0).
- Stufe 1 und 2 (Erde, `STUFEN=1`, untere Reihe in `p13_p15_stufen…png`, 2. und 3. Stadt): zwei Türme (einer mit Helipad, einer mit Dachgarten), das rote Haus am linken Rand. Alt (obere Reihe): Stufe 1 ohne Turm, nur Blöcke und ein Haus.
- Die Zählung bestätigt es: Stufe 0 hat 1 Turm und 2 Häuser, Stufe 1 hat 2 Türme und 2 Häuser, Stufe 2 hat 2 Türme und 1 Haus.
- Hinweis (wie im Stand vermerkt): Die Stufe 0 der Erde liegt auf einem Fluss. Ihr Turm fällt dort weg, und es bleibt ein rotes Haus mit Baum (1. Stadt unten). Das ist die alte Regel aus Runde 5, kein Fehler dieses Blocks.

## 16: ja
- Flugabwehr: Alt stand sie auf einer grauen Quadratplatte mit Fugen und Rand. Neu liegt ein heller Belag mit unregelmässigem, weichem Rand im Gras, ohne Zaun (`p16_flugabwehr_z16_alt_neu.png`). Code: `blob` in `src/06h_pixmap.js:977`, kein Zaun mehr bei `organic` (`:1882`).
- Fabrik: Die graue, gekachelte Betonschürze vorne und der Kiesplatz sind weg. Die Fabrik steht auf einem Fleck mit weichem Rand wie die Stadt (`p16_fabrik_z16_alt_neu.png`, `p16_szene172_fabrik_alt_neu_x2.png`). Das Werkgleis hinten bleibt.

## 17: ja
- Pixelgrösse gemessen: Ich habe in den Bildern die Längen gleichfarbiger Läufe gezählt. Sie sind in Stadt und Wald Vielfache derselben Zahl:
  - zz 8: 3 Bildpunkte in Stadt und Wald (`p17_stadt_wald_z8_x3.png`);
  - zz 16 (Spielzoom): 5 in Stadt, Wald und Feldern;
  - zz 32: 9 in Stadt und Wald.

  Gebäude und Landschaft sind also gleich fein, auch der Helipad (`p13_helipad_z16_x10.png`). Das war im Stand von Block 3 schon so (alt zz 16: auch 5 und 5); Block 4 hält es.
- Speicher (`test/speicher.js 1`, `test/prozesse.js`, gleiche Maschine; nebenher lief die Prüfung von Block 3):

| Stand | Heap nach Zoom | alle Prozesse |
| --- | --- | --- |
| nach Block 1 (`doku/leistung.md`) | 407 MB | 1177 MB |
| alt (8d176c3), hier gemessen | 408 MB | 1174 MB |
| neu (99d0fa6), Lauf 1 | 408 MB | 1187 MB |
| neu (99d0fa6), Lauf 2 | – | 1178 MB |

  Der Heap liegt 1 MB über Block 1. Alle Prozesse liegen im Mittel bei 1182 MB (+5 MB), die zwei Läufe streuen um 9 MB. Das ist im Rauschen, also nicht höher als nach Block 1. Renderer 954 MB, GPU 120 MB, Kachel-Worker je 42 bis 43 MB.

## 18: ja
- `docs/assets/runde12/stadt_vergleich3.png` ist da, mit Runde 3, Runde 11 und neu nebeneinander, oben und unten je ein Zoom. Es kam im Commit `a564a89` (19:17:56) und ist auf `origin/claude/pixel-songs-of-conquest-2vy6wu`.
- Zeit: Der Commit von Block 2 kam um 18:58:47, der von Block 3 um 19:16:49 («Block 4 läuft, Musterbild als Nächstes»). Das Musterbild kam also höchstens 19 Minuten nach dem Ende von Block 2. Den genauen Beginn von Block 4 hält das Repo nicht fest, aber 45 Minuten sind sicher eingehalten.
- Kleinigkeit: Im Musterbild steht «oben: Spielzoom (zz 16), unten: nah (zz 8)». zz 8 ist aber weiter weg als zz 16, das untere Bild zeigt mehr Fläche. «nah» müsste «weiter» heissen.
