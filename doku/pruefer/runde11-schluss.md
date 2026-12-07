# Runde 11, Schlussprüfung (Pixel-Version)

Geprüft am 7.12.2026, Stand `c950dca`, Seite `build/pixel.html` (gleich wie `docs/pixel.html`, `cmp` ohne Unterschied; `python3 tools/build.py` ändert nichts). Umgebung: 4 Kerne, Chromium headless, WebGL über SwiftShader (ohne echte Grafikkarte). Bilder: `doku/pruefer/bilder-r11schluss/`. Eigene Rohbilder und Skripte im Arbeitsordner (`scratchpad/schluss`, Skripte in `skript/`).

Zur Messung der Zoomstufen habe ich auf der Seite `PixWorld.glFrame` und `View.draw` umwickelt (nur lesend): Für jedes Bild halte ich fest, aus welcher Stufe jede Kachel stammt. Das ergibt sich aus dem Massstab des Vierecks: L0 nah, L1 mittel, L2 weit, L3 und höher Übersicht, «s» geglättet. Dazu kommt alle 60 ms eine Aufnahme der Grafikkarten-Ebene zusammen mit der Seite. Bei K = 6 gilt: Zoom 1.5 ist Stufe weit, 3 ist mittel, 6 bis 18 ist nah (8 rastet auf 6 ein, 16 auf 18).

## Übersicht

| Punkt | Ergebnis |
| --- | --- |
| 1 Zoomen flüssig (WebGL, Ziel ≤ 10/360 über 33 ms, CPU 4× Median < 33 ms) | **nein** |
| 2 Kein Klötzchen-Bild nach schnellem Zoomschritt | **nein** |
| 3 Rückfall ohne WebGL (`?pixgl=0`) | **ja** |
| 4 Speicher ≤ 525 MB / 53 MB | **ja** (knapp) |
| 5 Weit: Land kräftig, Grenze, Landschaft vereinfacht | **ja** |
| 6 Mittel: schwache Tönung, klare Grenze, Landschaft nicht matschig | **ja** (fertige Stufe; Einschränkung siehe unten) |
| 7 Nah und Spielzoom: keine Flächenfarbe, keine braunen Flecken | **nein** |
| 8 Übergang zwischen den Stufen weich | **nein** |
| 9 Keine Strassen in der Stadt | **ja** |
| 10 Kein Quadrat, natürlicher Umriss, Städte verschieden | **nein** (knapp) |
| 11 Höhe von innen nach aussen klar sichtbar | **nein** |
| 12 Gebäude verschieden (Grössen, 3–4 Dachfarben, Umriss, Schatten) | **nein** |
| 13 Grün in der Stadt, nach aussen mehr | **nein** (knapp) |
| 14 Heller Stadtboden, weicher Rand, keine Lichtung, keine braunen Kreise | **ja** |
| 15 Fabriken und Häfen auf hellem Boden | **ja** |
| 16 Grenze, sechs Stufen, keine Kuppeln, kein Leuchten, Speicher, Bahnhof am Rand | **ja** |
| B15 Gleis klar sichtbar (gerade, 45°, 90°, Flüsse) | **ja** (45° mit Mangel, siehe «Allgemein») |
| B16 Bahnhof erkennbar, ein Bild | **ja** |
| B17 Fahrender Zug auf den Schlussbildern | **ja** |
| B18 Mittel und weit: Bahn nur feine Linie oder gar nicht | **ja** |
| B19 Schnee auf Graten und Schattenseiten, ruhiger Fels | **ja** |
| Allgemein: keine Kuppeln, kein Leuchten, keine Emojis, keine Rauten, `era` modern, gerade Ansicht | **ja** |
| Allgemein: keine gepunkteten Ränder, keine weichen Verläufe | **nein** (Gleis 45° als Schachbrett; weichgezeichnete Ersatzstufe beim Zoomen) |
| Andere Versionen unverändert (`test/pixgleich.js`) | **ja**, «alles gleich» |

## Block 1: Zoomen mit der Grafikkarte

**1. Zoomen flüssig: nein.**
- `node test/speicher.js`, dreimal: 31, 36 und 35 von 360 Bildern über 33 ms. Ziel ist höchstens 10.
- `View.draw` braucht im Median 0.7 ms (95 %: 6.8 bis 8.0 ms). Der Abstand zwischen den Bildern liegt im Median bei 16.7 ms, beim 95-%-Wert bei 33 bis 50 ms, höchstens bei 83 ms.
- `node test/speicher.js 4`: `View.draw` im Median 3.6 ms, der **Abstand zwischen den Bildern im Median 50 ms** (95 %: 117 ms), 213 von 360 über 33 ms. Als «flüssig» zählt der Abstand, nicht die Zeit von `View.draw`. Ziel verfehlt.
- WebGL ist aktiv (`PixWorld.glOn() === true`, Texturen mit `NEAREST`, `src/06j_pixworld.js` Z. 1285–1298).
- Die Simulation bleibt gleich (`node test/det.js lang`: «checksum differences: 0»).
- **Schwerer Fehler beim Bedienen:** In der Pixel-Version zoomen das Mausrad (Schritt 100) und die Tasten E/Q bzw. +/− fast nicht. Gemessen mit `page.mouse.wheel` und `keyboard.press('e')`, Skript `skript/wtest2.js`:

  | Start | Taste E (3×) | Rad −100 (3×) | Rad +100 (3×) | Rad −300 |
  | --- | --- | --- | --- | --- |
  | 1.5 | 1.5, 1.5, 1.5 | 1.5, 1.5, 1.5 | 1.29, 1.10, 0.95 | 3, 6, 12 |
  | 3 | 3, 3, 3 | 3, 3, 3 | 3, 3, 3 | 6, 12, 24 |
  | 6 | 6, 6, 6 | 6, 6, 6 | 6, 6, 6 | 12, 24, 24 |

  Ursache: `View.zoomAt` (`src/06_view.js` Z. 836–841) ruft `clampCam` zweimal auf. Beim zweiten Aufruf setzt Z. 827 `c.zw = c.z`, also den eingerasteten Wert. Damit geht der gewünschte Zoom verloren, und ein Schritt von ×1.2 oder ×1.25 rastet immer wieder auf dieselbe Stufe zurück. Nur grosse Radschritte (ab etwa 250) und Pinch-Gesten (`zoomTo`) kommen weiter. Der Fehler stammt aus `3256789` (1.12.2026), ist also nicht neu in Runde 11. Er betrifft aber genau das «Zoomen».

**2. Kein Klötzchen-Bild: nein.** Bilder: `p2_zoom_raus_kloetzchen.png`, `p2_zoom_rein_unscharf.png`.
- *Im echten Aufbau* (Simulation im Worker, Skript `skript/dwellw.js`, Pinch über 600 ms von 18 nach 1.5): Nach dem Zoom heraus steht **etwa 0.5 bis 0.6 s lang die grobe Übersicht L6**. Sie ist weichgezeichnet, mit grossen Blöcken und ohne Länder. Danach folgen 1.8 bis 3.4 s die Übersicht L4, erst dann die Stufe weit (Frames: «9528 z1.50 L6s», «10119 L4s», «12110 L2»). Die Regel «stattdessen die Nachbarstufe» greift beim Herauszoomen über mehrere Stufen nicht (`floorOf`, Z. 904–912: eine feinere Stufe nur, wenn sie die ganze Sicht deckt).
- *Schnelle Sprünge mit laufendem Spiel* (`?worker=0` wie `test/pixshot.js`, Skript `skript/zoomseq2.js`, Schritte 1.5→3→6→12→18 im Abstand von 120 ms): Im Spielzoom steht etwa 0.95 s lang die Stufe weit, zwölffach vergrössert und geglättet. Das ist zwei Stufen gröber, keine Nachbarstufe. Danach wechselt das Bild auf die Stufe nah **ohne Überblendung**: Das erste Bild mit L0 hat Alpha 1, ein harter Sprung von unscharf zu scharf.
- Wo die Nachbarstufe da ist, blendet sie sauber ein: vier Schritte zu je einem Viertel, 150 bis 250 ms pro Kachel (Frames «19055 L0 a0.25 … 19206 L0 a1»). Das erfüllt die Vorgabe von höchstens 150 ms nur knapp oder gar nicht.

**3. Rückfall: ja.** Mit `?pixgl=0` gibt es kein `cvPix`, und `glOn()` liefert false. Zwei Runden mit Zoomsprüngen (1.5 bis 18) und dazu 120 Bilder mit Zoom liefen ohne Fehler auf der Seite und ohne Fehler auf der Konsole (`View.draw` im Median 1.3 ms). Der Spielzoom sieht gleich aus wie mit WebGL (`p3_ohne_webgl.png`). Ebenso `PHASE=spaet test/pixshot.js` mit `Q=&pixgl=0`: keine Fehler.

**4. Speicher: ja (knapp).** Nach dem Zoom in drei Läufen: Heap 525 / 525 / 525 MB, Kacheln 51 / 48 / 49 MB. Bei CPU 4× ebenfalls 525 MB und 51 MB. Der Heap liegt genau auf der Grenze.

## Block 2: Länder je nach Zoom

**5. Weit: ja.** `p5_weit.png`, eigene Aufnahme `spaet/erde_weit.png`: Jedes Land ist kräftig und deckend gefärbt, mit dunklerer Grenzlinie, darunter eine vereinfachte Landschaft. Im laufenden Spiel ist das oft noch die Übersicht L4 statt der Stufe weit (siehe Punkt 2). Sie trägt aber dieselben Farben.

**6. Mittel: ja, mit Einschränkung.** `p6_mittel_fertig.png`: Die fertige Stufe mittel hat eine leichte Tönung je Land, eine klare, dünne Grenzlinie und Felder und Wälder in ihren eigenen Farben, also nicht matschig (`src/06h_pixmap.js` Z. 2601–2606, `tintMid` 0.15).
- Einschränkung: Bis die Stufe fertig ist, steht die Stufe weit als Ersatz da, ohne Länderfarbe und ohne Grenze (`p6_mittel_ersatz.png`). Im echten Aufbau dauert das 0.8 s, mit `?worker=0` und laufendem Spiel 9.5 s.
- Das Schlussbild `docs/assets/runde11/runde11/spaet/erde_mittel.png` zeigt genau diesen Ersatz: keine Länder, keine Grenzen. Es belegt Punkt 6 also nicht.

**7. Nah und Spielzoom: nein.**
- Fertig (Stufe nah, `p7_nah_fertig.png`) stimmt es: keine Fläche, nur die Linie und ein Saum.
- Nach dem Hineinzoomen steht aber 3 bis 4 s lang (im Worker gemessen: «16067 L1 … 19206 L0») die Stufe mittel als Ersatz da, doppelt vergrössert. Sie trägt ihre Tönung in der verstärkten Spielerfarbe. Beim eigenen Gebiet ergibt das **ockerbraune Flächen in Kreisform um die Städte**: Gras (116, 136, 93) wird zu (131, 129, 68). Bild: `p7_nah_ockerflaeche.png`.
- Das Schlussbild `docs/assets/runde11/runde11/spaet/erde_nah.png` zeigt genau diese braunen Kreise.

**8. Übergang weich: nein.** `p8_harter_wechsel.png`: Beim Schritt von weit (1.5, kräftige Länder) nach mittel (3) fallen die Länderfarben **im nächsten Bild ganz weg**. Die Ersatzstufe weit wird ohne ihre Überlagerung gezeichnet. Danach kommen sie als leichte Tönung zurück. Zwischen Ersatz und Ziel blendet nur die Landschaft, die Länderfarbe macht einen harten Sprung (kräftig, keine, leicht). Dasselbe gilt beim Zoom heraus über L6 (keine Länder) nach L4 (kräftig).

## Block 3: Städte

Bilder aus `PHASE=spaet … erde` (Level 40, 15, 7, Fabrik), `STUFEN=1` (Level 1, 3, 5, 7, 9, 30) und Szene 171.

**9. Keine Strassen in der Stadt: ja.** In allen Städten stehen die Bauten dicht beieinander, ohne Fahrbahn. Dazwischen liegen nur helle Fugen und einzelne Bäume. Landstrasse und Gleis enden am Rand bzw. am Bahnhof (`cspaet_stadt`, `p10_szene171_stadt.png`).

**10. Kein Quadrat, natürlicher Umriss: nein (knapp).** Die Städte der Stufenreihe haben verschiedene Umrisse (`p10_11_stufen_spiel.png`, `p16_stufen_nah.png`), ebenso Level 40 und 7 in «spaet». In Szene 171 aber ist der Kern ein **fast rechteckiger Block** aus Türmen (etwa 1 : 1.4), an dessen Ecken Häuser kleben (`p10_szene171_stadt.png`). Das ist kein Kern mit Anbauten, die in verschiedene Richtungen wachsen. Zwei Städte gleicher Stufe konnte ich nicht nebeneinander vergleichen.

**11. Höhe von innen nach aussen: nein.**
- Bei Level 40 sieht man zwei Ränge: Türme im Kern, Häuser mit Satteldach am Südrand (`p11_12_staedte_spaet.png`, links). Mittlere Blöcke als eigener Ring sind nicht zu erkennen.
- Die Stadt mit **Level 7 in «spaet» besteht nur aus gleichen grauen Blöcken**, ohne Häuser oder Gärten aussen (rechts).
- Höhe ist in der geraden Ansicht kaum lesbar: Ein Schlagschatten, der mit der Höhe wächst, ist nicht klar zu sehen. Dass es mit jeder Stufe mehr Türme gibt, ist sichtbar, dass sie höher werden, nicht.

**12. Gebäude verschieden: nein.**
- Dunkler Umriss: ja.
- Dachfarben: Grau, Rot, Sand, dazu Dunkelrot, aber nur bei den Häusern am Rand. Der Kern besteht aus fast gleichen blaugrauen Turmkästen mit Fensterstreifen.
- Level 7 in «spaet»: ein Haufen gleicher grauer Kästen mit einer einzigen Dachfarbe (`p11_12_staedte_spaet.png`).
- Ein Schlagschatten in eine Richtung ist nicht deutlich.

**13. Grün in der Stadt: nein (knapp).** Bei Level 40 stehen Bäume zwischen den Häusern am Rand, im Kern einer. Szene 171: ein Baum im Kern, wenige am Rand. Level 7: zwei Bäume. «Nach aussen mehr Grün» ist nur bei der grossen Stadt angedeutet.

**14. Heller Stadtboden: ja.** Unter jedem Haufen liegt heller grau-beiger Boden mit gezacktem, rundem Rand. Es gibt keine rechteckige Lichtung (`p10_11_stufen_spiel.png`, `p11_12_staedte_spaet.png`). Die braunen Kreise aus Punkt 7 stammen von der Gebietstönung und nicht vom Stadtboden.

**15. Fabriken und Häfen: ja.** Die Fabrik steht auf hellem beigem Boden mit gezacktem Rand links. Unten hat sie eine gerade, helle Plattform, also eher rechteckig. Der Hafen steht auf einem grauen Kai mit runder Ecke (`p15_fabrik_hafen.png`).

**16. Grenze, Stufen, Kuppeln, Leuchten, Speicher, Bahnhof: ja.**
- Alle Städte in «spaet» liegen innerhalb der roten Grenze.
- Sechs Bilder nach Level: `cstage` in `src/06d_pixart.js` Z. 154 (1–2, 3–4, 5–6, 7–8, 9–29, 30+); in der Stufenreihe sichtbar verschieden (`p16_stufen_nah.png`).
- Keine Kuppeln. Fenster blaugrau, kein Leuchten.
- Speicher siehe Punkt 4.
- Der Bahnhof (rotes Dach, Bahnsteig) steht am Stadtrand, wo das Gleis ankommt (Szene 171, «spaet»).

## Block 4: Bahn und Schnee

**B15. Gleis: ja.** Bei 90° und gerade sieht man im Spielzoom und nah ein dunkles Bett mit hellen Schienen (`b15_gleis.png` rechts, `zug_spiel.png`). Über den Fluss führt es einfach, mit kurzen hellen Querstrichen, ohne Brücken- und Weichendetails. **Bei 45° wird das Gleis aber zu einem schwarz-weissen Schachbrett** (`b15_gleis.png` links). Man sieht weder Schienen noch Bett, sondern eine gepunktete Linie.

**B16. Bahnhof: ja.** Rotes Dach, langer grauer Bahnsteig mit weisser Kante, überall dasselbe Bild. Im Spielzoom erkennbar.

**B17. Fahrender Zug: ja.** `docs/assets/runde11/runde11/zug/zug_spiel.png`: Lok und Wagen in Rot fahren auf dem senkrechten Gleis über den Fluss (`b17_zug_schlussbild.png`). Auch in meinem eigenen Bild steht ein Zug am Bahnsteig (`b15_gleis.png` rechts).

**B18. Bahn mittel und weit: ja.** Mittel nur dünne violett-graue Linien. Weit keine langen dunklen Linien (`spaet/erde_mittel.png`, `erde_weit.png`).

**B19. Schnee: ja.** Der Schnee liegt als Band auf den Graten, mit Zungen talwärts. Der Fels ist in ruhigen Brauntönen gehalten, ohne runde Flecken (`b19_schnee.png`, aus dem Schlussbild `berge/berg_nah.png`).

## Allgemein

- **Ja:** keine Glaskuppeln, keine leuchtenden Fenster, keine Emojis (die Krone vor «Spieler» in Szene 171 ist ein Zeichen der Pixelschrift), keine Rauten, `G.PIX_STYLE.era = 'modern'`, gerade Ansicht von oben.
- **Nein:** gepunktete Ränder (das 45°-Gleis als Schachbrett). Weiche Verläufe zeigen sich beim Zoomen: Die Ersatzstufen werden geglättet hochskaliert (L2s, L4s, L6s) und wirken verschwommen, bis zu 1 s im Spielzoom und 0.5 s weit als L6.
- `node test/pixgleich.js <main>`: Szene 160, 150 und 140 sowie Rohstoffe 161 mit 0 Pixeln Unterschied, Level 3 mit 960 Pixeln (0.15 %, innerhalb der Toleranz). Ergebnis **«alles gleich»**.
- `node test/pixel.js`: «alles in Ordnung».

## Wichtigste Mängel

1. **Mausrad und Tasten zoomen in der Pixel-Version nicht** (Punkt 1). Ein Schritt von ×1.2 bzw. ×1.25 rastet immer auf dieselbe Stufe zurück. Ursache: `View.zoomAt` mit doppeltem `clampCam`, das `c.zw` überschreibt (`src/06_view.js` Z. 827 und 838–840).
2. **Bildabstand beim Zoomen zu hoch:** 31 bis 36 von 360 Bildern über 33 ms (Ziel 10), bei CPU 4× im Median 50 ms.
3. **Klötzchen beim Zoom heraus:** 0.5 s die grobe Übersicht L6 ohne Länder, danach Sekunden lang L4. Beim schnellen Hineinzoomen etwa 1 s die Stufe weit, weichgezeichnet und um zwei Stufen zu grob, dann ein Wechsel ohne Überblendung.
4. **Ersatzstufen ohne bzw. mit falscher Länderfarbe:** Mittel fehlen Farben und Grenzen, bis die Stufe fertig ist. Nah zeigt die Stufe mittel als Ersatz ockerbraune Kreise um die Städte. Die Schlussbilder `spaet/erde_mittel.png` und `spaet/erde_nah.png` zeigen genau diese Zwischenzustände.
5. **Städte:** Der Kern besteht aus gleichen blaugrauen Kästen, die Stadt mit Level 7 in «spaet» ist ein Haufen gleicher grauer Blöcke ohne Häuser, Gärten und Dachfarben. Der Kern von Szene 171 ist fast rechteckig. Höhe und Schatten sind kaum lesbar.
6. **Gleis bei 45°** als schwarz-weisses Schachbrett statt Bett und Schienen.
