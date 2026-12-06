# Runde 10, Block 4, Prüfung 1

Ein Agent ohne Wissen über die Arbeit hat die Bilder geprüft: Alpen bei mittel, nah und Spielzoom, vorher und nachher; ein Truppenboot bei weit, mittel, nah und Spielzoom, vorher und nachher. Dazu die Ausgabe von `test/seen.js` und den Diff. Antwort zusammengefasst:

- **Punkt 16: erfüllt ja** (`berg_nachher_nah.png` Gebirgszug, `berg_nachher_spiel.png` linke Hälfte)
  - Das feine Pixelrauschen im Fels ist weg. Es gibt grosse, flach gefüllte Flächen.
  - Weniger Töne: 44 statt 66 beim Spielzoom, 81 statt 98 bei nah.
  - Die Schattenseite und der Schnee mit bläulich-grauen Schattenteilen bleiben.
  - Anmerkung: Der Unterschied zwischen Licht- und Schattenhang ist eher schwach.
- **Punkt 17: erfüllt ja** (`boot_nachher_weit/mittel/nah.png` Mitte, `boot_nachher_spiel.png` Mitte oben)
  - Weit bis nah steht ein Zeichen fester Grösse da: roter Rumpf mit Bug, weisses Steuerhaus, dunkler Umriss, heller Rand. Es ist auf dunklem und auf hellem Wasser klar zu sehen.
  - Beim Spielzoom sind Rumpf und Deck rot statt olivgrün.
  - Laut Diff ist nur das Truppenboot geändert, die Handelsschiffe nicht.
  - Anmerkungen: Das Zeichen zeigt nur nach links oder rechts. Es sitzt leicht neben dem Ende der Spur.
- **Punkt 18: erfüllt ja**
  - `G.seaPort` in `src/05_ai.js` gilt an allen drei Stellen, an denen Bots Kriegsschiffe bauen. Die Regel steht in der Simulation und gilt damit in allen Versionen.
  - `test/seen.js` steht in `test/schnell.js`. Alle 3 Seeds sind ok: kein Kriegsschiff auf dem See.
  - Anmerkung: Der Kopfkommentar nannte eine Prüfung des Kaspischen Meers, die es nicht gibt. Der Kommentar ist berichtigt.
