# Runde 12, Block 2: Prüfung 1 (Commit d7188c5, sauberer Worktree, `python3 tools/build.py`)

Vergleich: Block 1 = `git show 89e954b:docs/pixel.html`. Bilder DPR 2, links Block 1, rechts Block 2, nur NEAREST verkleinert. Während einiger Messungen liefen parallel Browser-Tests einer anderen Sitzung (Last 3 bis 5).

| Punkt | ja/nein | Beleg |
| --- | --- | --- |
| 6 Nach schnellem Zoomen nie die grobe Karte ohne Länderfarben | ja | `bilder-r12b2/p6_spiel_weit_sofort_b1_b2.png`: Sprung Spielzoom → weit, sofort: Block 1 grobe Übersicht ohne Länder, Block 2 alle Länder kräftig mit Rand. `p6_zoom_raus_grobstufe_b1_b2.png`: eigener Lauf, Spielzoom → weit in 12 Bildern, je ein Bild: auch Block 2 zeigt für ein Bild noch die grobe Stufe, aber mit getönten Ländern (Spieler orange); Block 1 dort ohne Farbe. Hin und her (20+20 und 10+10 Bilder), Ende weit: Block 2 Länder sofort da (Farbigkeit 68.6 / 68.8 gegen 53.0 in Block 1). Code: `src/06j_pixworld.js:295` (`CTY`), `:346` (`ctyDraw`), Aufrufe `:1144`, `:1175`, `:1210`. |
| 7 Länderfarbe fällt weit → mittel nicht weg | ja | `bilder-r12b2/p7_weit_mittel_sofort_b1_b2.png`: Block 1 mittel ohne jede Länderfarbe, Block 2 Länder getönt (Stärke `ctyMid` 0.2, `src/06j_pixworld.js:349`). Hinweis: deutlich schwächer als weit, Grenzlinien bei mittel kaum lesbar; mit DPR 2 kommen die mittleren Kacheln auch nach 6 s nicht (sofort = ruhig, gleiche Datei), Block 1 ebenso. |
| 8a CPU 1×: höchstens 10 von 360 über 33 ms | nein | `node test/speicher.js 1`: Block 2: 39, 39, 37 von 360 (Block 1 im Wechsel: 20, 37, 29). Ziel klar verfehlt; Block 2 nicht besser als Block 1. |
| 8b CPU 4×: Median unter 40 ms | knapp, nicht sicher | `node test/speicher.js 4`: Block 2 Median 50.0, 33.3, 33.3 ms (über 33 ms: 220, 143, 133); Block 1 33.4, 33.3 (193, 145). Die 16.7 ms aus `doku/leistung.md` liessen sich nicht nachstellen; 2 von 3 Läufen unter 40. |
| 8c Speicher nicht höher als Block 1 | ja | Heap nach Zoom Block 2: 408, 408, 407, 408, 408 MB; Block 1: 407, 407, 406, 407, 407 MB (+1 MB = Länderkarte, laut Doku 1 MB). Kacheln Block 2 27 bis 30 MB, Block 1 27 bis 30 MB. |
| 9 Messfeld ?messen=1 und Zoomtest | ja | `bilder-r12b2/p9_messfeld_zoomtest.png`: `build/pixel.html?worker=0&karte=erde&messen=1`, Spiel gestartet wie `speicher.js`: Feld unten links (Bilder/s, Abstand, Kacheln, Texturen, JS-Heap), «Zoomtest» liefert nach 10 s «Abstand Median 16.7 ms, 95 % 83.3, max 167, über 33 ms 32 von 357». Auch ohne `worker=0` (wie auf dem Handy): Ergebnis nach 9.7 s, «38 von 357». Keine Seitenfehler. Anleitung: `doku/leistung.md`, Abschnitt «Block 2, Punkt 9» (Seite, Schritte 1 bis 6, Hinweis, dass Pages erst nach dem Zusammenführen auf `main` das Feld hat). Code `src/06j_pixworld.js:1431`. |

Kleinigkeit zu 9: Der Zoomtest misst 357 statt 360 Abstände (je Durchgang das erste Bild ohne Vorgänger). Für den Vergleich unerheblich.

Fazit: 6, 7, 8c und 9 erfüllt. 8a nicht erfüllt (wie im Stand angegeben). 8b nur knapp und schwankend, die gemeldeten 16.7 ms sind nicht bestätigt.
