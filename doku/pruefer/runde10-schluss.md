# Runde 10, Schlussprüfung aller 18 Punkte

Ein zweiter Agent ohne Wissen über die Arbeit hat die Punkte 1 bis 18 geprüft, nur mit ja oder nein. Grundlage waren:
- die Bilder in `docs/assets/runde10/` (Runde 9 und Runde 10);
- die Messung in `doku/leistung.md`;
- für Punkte, die man nicht im Bild sieht, der Code und `test/seen.js`.

| Punkt | Ergebnis | Quelle, Grund |
| --- | --- | --- |
| 1 Zoomen flüssig | nein | `doku/leistung.md`: klar besser (`View.draw` im Median 3.1–4.0 → 0.7 ms, Bilder über 33 ms 44–111 → 30 von 360), aber nicht ruckelfrei. Nach einem schnellen Zoomschritt steht kurz die grobe Übersicht da (siehe «Offen»). |
| 2 Weit und mittel nur Symbole | ja | `spaet/erde_weit.png`, `erde_mittel.png`, `stufen/erde_stufen_mittel.png` |
| 3 Details nur ganz nah | ja | Code: Rauch und Fahrzeuge nur bei `PIX_NEAR`, `parkedTrains` nicht mehr aufgerufen |
| 4 Keine leuchtenden Fenster | ja | `D.building` (`frame = 0`), `spaet/erde_spiel.png` |
| 5 Länder rausgezoomt sichtbar | ja | `start/` und `spaet/`, weit und mittel |
| 6 Stadt kleiner, nie über die Grenze | ja | `spaet/erde_nah.png`, `stufen/erde_stufen_nah.png` |
| 7 Stadt wie eine Stadt | ja | `spaet/erde_spiel.png`. Dass es nach aussen niedriger wird, sieht man nur schwach. |
| 8 Keine Glaskuppeln | ja | kein `DOME` mehr, keine Kuppeln in den Bildern |
| 9 Stadt wächst mit dem Level | ja | `stufen/erde_stufen_nah.png`, Level 1, 3, 5, 7, 9, 30 |
| 10 Saubere Lichtung im Wald | ja | `stufen/erde_stufen_spiel.png`. Die Lichtung der kleinen Stadt ist rund. |
| 11 Gleise schmal | ja | `spaet/erde_spiel.png` gegen Runde 9 |
| 12 Gleise gerade, 45° oder 90° | ja | `spaet/erde_nah.png`. Das kürzeste sichtbare Schrägstück hat etwa 18 Kunstpixel. |
| 13 Gleis einfach über den Fluss | ja | `spaet/erde_spiel.png`, bei der Fabrik |
| 14 Direkte Linien, kleiner Bahnhof | ja | Bilder und Code (`pixRailGeo`, `trackShape`). Zwei nahe Städte haben zwei Bahnhöfe Rücken an Rücken. |
| 15 Züge besser | ja | `spaet/erde_nah.png` und Code. Im Spielzoom ist auf den Schlussbildern kein Zug zu sehen. |
| 16 Berge ruhiger | ja | `berge/`. Die Schattenseite ist zu erkennen, aber schwach. |
| 17 Angriffsboote sichtbar | ja | `boot/*_ausschnitt.png` |
| 18 Bots ohne Kriegsschiffe auf Seen | ja | `src/05_ai.js` (`G.seaPort`), `node test/seen.js` |
