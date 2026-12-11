# Runde 14: Nachprüfung Punkt 11 der Runde 13 (Strasse am schrägen Gleis)

Geprüft: Stand `c9949bf`, `build/pixel.html` (enthält die Nachbesserung: Lücken schliessen in `roadShape`, Breite über ±5 Punkte `RW = 5`). Nichts in `src/` geändert, nichts committet.

Vorgehen: Szene 173 mit `?worker=0`, `G.pixTest = true`, Tour aus, Pause. Formen direkt aus `G.pixDbg.road` / `rsets` gelesen (Belag, Rand, Linie in Kunstpixeln, K = 15 pro Feld) und mit den Bildschirmbildern verglichen: Kamera `cam.z = 60` (4 Bildpixel pro Kunstpixel), Farbe jedes Kunstpixels aus dem Bild zurückgelesen. Bild und Formen stimmen Pixel für Pixel überein. Übersicht bei zz 16 (`cam.z` 16/S, eingerastet auf 45). Spätes Spiel auf der Erde wie `PHASE=spaet test/pixshot.js erde`.

Bilder (`docs/assets/runde14/pruefung11/`):
- `p11_szene173_kerben.png`: vier Ausschnitte, 8 Bildpixel pro Kunstpixel; rot = Belag ohne Rand (Kerbe), gelb/orange = Mittellinie doppelt bzw. unsaubere Stufe.
- `roh_A.png`, `roh_B.png`, `roh_C.png`, `roh_E.png`: dazu die ganzen Bilder (Mitte = Fehlerstelle).
- `s173_25_19_zz16.png`, `s173_5_16_zz16.png`: Übersicht zz 16.
- `erde_z16.png`: spätes Spiel, Startstadt.

## Urteil

| Teil | Urteil | Kurz |
| --- | --- | --- |
| Breite | **nein** | Nebenstrasse gut (gerade 5, schräg 7, auch vor der Kurve). Hauptstrasse auf der geraden 45°-Schräge jetzt **9 und 10 im Wechsel** (je 3 Reihen), Schlussprüfung: 93 von 93 Reihen 10 |
| Kurve | **nein** | Die Kerbe der Nebenstrasse ist unverändert da; neu auf der Schräge der Hauptstrasse alle 6 Reihen ein Belagpixel ohne Rand |
| Mittellinie | **nein (knapp)** | Durchgehend (1 Stück pro Strasse, keine Lücke), aber in der Kurve der Nebenstrasse weiter eine Reihe mit zwei Linienstücken (L b L) |

## Belege

Koordinaten: Kunstpixel (x, y) der Szene 173, Feld = Kunstpixel / 15.

**A, Nebenstrasse, Kurve schräg → senkrecht (Feld 4.9, 16.9), `roh_A.png` Mitte, Bildpixel um 640, 380.** Reihen gezählt (R Rand, b Belag, L Linie):
```
252  RRbbLbbR     x 74–81
253  bbbLbbR      x 74–80   Rand links fehlt: (74,253) Belag direkt auf Wiese, (73,253) leer
254 RbLbLbbR      x 72–79   zwei Linienstücke: (74,254) und (76,254)
255 RbLLbbR       x 72–78
256 RbLbbR
```
Das ist genau der Befund der Schlussprüfung. Das neue Schliessen füllt nur Lücken mit Strasse auf zwei **gegenüberliegenden** Seiten; die Kerbe bei (73,253) hat Strasse nur rechts und unten (schräg), darum bleibt sie.

**B, Hauptstrasse, gerade Schräge 45° (Feld 22–24, 17.9–19.1), `roh_B.png`.** Die Mittellinie läuft genau 1 Pixel pro Reihe, trotzdem wechselt die Breite:
```
273  RbbbLbbbR     9
274  RbbbLbbbR     9
275  bbbbLbbbR     9, Rand links fehlt: Belag (339,275) auf Wiese
276  RbbbbLbbbR   10
277  RbbbbLbbbR   10
278 RRbbbLbbbR    10 (Doppelrand)
279  RbbbLbbbR     9 ...
```
Der linke Rand macht Stufen 1, 1, 2, 1, 1, 0 statt gleichmässig 1. Belag ohne Rand bei (333,269), (339,275), (345,281), (351,287). Strasse 3 (obere Stadt → 9,5) gleich: 47 Reihen 10, 27 Reihen 9, 4 Reihen 8; Belag ohne Rand bei (209,113), (215,119), (221,125), (231,157), (236,162), (242,168), (248,174), (254,180) (`roh_E.png`, Feld 13.9, 7.5). Ursache vermutlich `RW = 5`: über ±5 Punkte der Liste `L` (die gestrichenen Eckpunkte zählen mit) schwankt die gemessene Richtung, die Breite springt über die Schwelle 0.75.

**C, Hauptstrasse, Kurve schräg → waagrecht vor der unteren Stadt (Feld 24.5, 19.7), `roh_C.png`.** Am äusseren Rand keine Kerbe mehr, aber die Treppe ist nicht sauber: Aussenkante 1, 1, 2 (Reihe 300 «RR»), 1, 1, 1, 1, 3 (Reihe 305 «RRR»), dann waagrecht. Mittellinie Stufen 1, 1, 3, 2, waagrecht (Reihe 301 «LLL» bei x 369–371, Reihe 302 «LL» bei 372–373), also nicht wachsend. Innen fehlt in Reihe 296 der Rand: Belag (367,296), daneben (368,296) leer.

**Erde, spätes Spiel (`erde_z16.png`).** Nahe der Startstadt gibt es keine sichtbare Strasse neben einem schrägen Gleis: Die Strasse zur Fabrik wird nicht gezeichnet, die Strassen zwischen den Städten liegen unter den Bahnhöfen der Runde 14. In den Formen (nicht sichtbar) dasselbe Muster: Strasse nach Osten, Reihen 3611 und 3614 Belag ohne Rand (16709,3611), (16711,3614), Breiten 9 bis 12 in der Kurve.

## Was zu tun wäre
1. Breite: die Richtung nur über die behaltenen Punkte (`keep`) messen oder wieder über ein längeres Fenster, aber mit der Breite schon vor der Kurve (z. B. Fenster ±12 nur auf der Geraden). Ziel wie vorher: 45° jede Reihe 10.
2. Kerben: auch schräge Lücken schliessen (leeres Pixel mit Rand oder Belag 4-benachbart auf zwei angrenzenden Seiten und Belag diagonal dazwischen), oder den Rand als Rand um den fertigen Belag ziehen (jedes Nicht-Strassenpixel mit einem Belagnachbarn in 8 Richtungen wird Rand) statt aus den Querstreifen.
3. Mittellinie in der Kurve: Linienpixel derselben Reihe, die nur durch 1 Belagpixel getrennt sind, auf eines zurücknehmen (A, Reihe 254).
