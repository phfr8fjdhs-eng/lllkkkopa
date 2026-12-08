# Runde 13, Block 3, Prüfung 1

Geprüft: Commit 5f73487 im eigenen Worktree (`build/pixel.html` von dort). Bilder mit `test/pixshot.js`, DPR=2, `&schaerfe=2`, Ausschnitte ohne Glätten vergrössert (NEAREST). Szene 173 bei 20,15 (Zoom 14), 33,8 und 34,26 (Zoom 16); Szene 172 bei 20,15 (Zoom 14); spätes Spiel `PHASE=spaet` (Zoom 16 und 8, dazu derselbe Lauf bei Feld 2814,619 mit Zoom 16 für die Strecke östlich der Stadt). Vergleich Runde 12: `docs/assets/runde12/gleis45.png`. Bilder in `docs/assets/runde13/pruefung/`.

## Punkt 10: Fabriken und Häfen auf weichem, unregelmässigem Boden: **ja**

- Bilder: `p3_10_szene173_fabrik_hafen.png` (links Fabrik 33,8, rechts Hafen 34,26), `p3_10_szene172_fabrik.png`, `p3_10_spaet_backstein_fabriken.png` (links die kleine Backsteinfabrik an der Strecke im Norden, rechts die grosse Fabrik westlich der Stadt).
- Alle Fabriken stehen auf einem hellen Fleck mit welligem Rand, der weich in die Wiese übergeht. Es gibt keine gerade Seite, keine Ecke und keinen Zaun. Die kleine Backsteinfabrik im späten Spiel steht nicht mehr auf einem eckigen Hof. Die gerade Zufahrt quer über den Hof ist weg.
- Der Hafen steht auf einem Fleck in eigener Form. Strasse, Parkplatz und Rasenstreifen sind weg. Gerade ist nur die Kaikante zum Wasser (so gewollt).

## Punkt 11: Strasse neben dem schrägen Gleis: **nein**

- Was jetzt gut ist (`p3_11_runde12_runde13.png`, `p3_11_szene172_kreuzung.png`): Auf der Hauptstrasse zwischen 9,5, 20,13 und 27,21 ist die Mittellinie durchgehend statt gestrichelt. Die Ränder sind gleichmässige 1-1-Treppen. Das S, mit dem die Strasse das Gleis kreuzt, ist sauber. Der Übergang von schräg zu waagrecht vor 27,21 ist eine saubere Treppe ohne Klumpen (`p3_11_szene173_breite_schraeg_gerade.png`).
- Die Breite stimmt nicht (`p3_11_szene173_breite_schraeg_gerade.png`, Szene 173 vor der Stadt 27,21; dasselbe in `p3_11_szene172_kreuzung.png`):
  - Gerade misst die Strasse 7 Kunstpixel (Rand 1, Belag 2, Linie 1, Belag 2, Rand 1). Auf der Schräge misst sie 13 Kunstpixel pro Reihe (2 + 4 + 1 + 4 + 2), quer gemessen also etwa 9.
  - Die Strasse ist auf der Schräge damit rund 30 % breiter als gerade, und das sieht man direkt neben dem geraden Stück.
  - Zum Vergleich das Gleis: gerade 5, schräg 7 pro Reihe, also quer gleich breit. Die Doku behauptet «pro Reihe so viele Pixel wie gerade», das trifft nicht zu.
- Klumpen in der Kurve (`p3_11_szene173_kurve_klumpen.png`, `p3_11_szene172_kurve_klumpen.png`): Das betrifft die Strasse neben dem Gleis von 9,5 nach 4,22, in der Kurve von schräg nach senkrecht bei etwa 5,16. Die Strasse beult nach links aus, und die Mittellinie gabelt sich zu einem Y: In mehreren Reihen liegen zwei Stücke Mittellinie nebeneinander.
- Mittellinie nicht durchgehend (`p3_11_spaet_mittellinie_fehlt.png`, Übersicht `p3_uebersicht_spaet_ost.png`): Das ist im späten Spiel an der Strasse neben dem schrägen Gleis östlich der Spielerstadt. Das schräge Stück zwischen der Kurve und der Brücke hat gar keine Mittellinie. Am Ende des waagrechten Stücks hat die Mittellinie einen Haken (Z) und keine saubere Treppe.
- Nebenbei: Am Wendeplatz bei 9,5 hat die Mittellinie eine kleine Gabel (`p3_11_szene173_ende_gabel.png`). Das ist kein Kurvenfehler, nur zur Kenntnis.

## Verbote (Emojis, Rauten, gepunktete Ränder)

In den geprüften Ausschnitten gibt es keine Verstösse. Die Ränder der Flecken unter Fabrik und Hafen sind weich und nicht gepunktet.
