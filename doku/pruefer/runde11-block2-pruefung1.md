# Runde 11, Block 2 «Länder je nach Zoom»: Prüfung 1

Geprüft: Stand `262379a` («Runde 11, Block 2: Länder je nach Zoom»), Seite `docs/pixel.html` aus einem eigenen Worktree. Nichts am Code geändert.

## Vorgehen

- Der vorgegebene Ordner `scratchpad/pruef2` gab es schon, er enthielt aber nur alte Bilder und keinen Worktree. Darum lag der Worktree in `scratchpad/pruef2wt` (Commit `262379a`).
- Bilder: `WAIT=8000 PHASE=spaet NAMES=weit,mittel,nah,spiel node test/pixshot.js erde <ordner> 1.5,3,8,16` mit `HTML=<worktree>/docs/pixel.html`. Das Bild «mittel» zeigte grobe Klötze, also wie verlangt mit `WAIT=12000` wiederholt (Ordner `w12/`). Die Punkte 5 bis 7 beurteile ich am Durchgang mit 12000.
- `clampCam` rastet den Zoom ein: 1.5 ist Stufe 2 (weit), 3 ist Stufe 1 (mittel), 8 wird zu 6 und 16 zu 18 (beides Stufe 0, nah).
- Für Punkt 8 liefen zwei eigene Playwright-Skripte (`?worker=0`, Zoom über `G.debug.view`). Das erste macht Bildschirmfotos im Abstand von etwa 30 ms. Ein Foto braucht aber 100 bis 200 ms, die Überblendung dauert nur 150 ms. Darum nimmt das zweite Skript die Bilder über den CDP-Screencast auf: jedes gezeichnete Bild mit Zeitstempel, dazu pro Bild das `fadeA` der Kacheln.
- Es lief headless mit Software-Grafik (SwiftShader). Ladezeiten sind darum Obergrenzen. Die harten Kanten und das Verschwinden der Länderfarben kommen aber aus dem Aufbau, nicht aus der Geschwindigkeit.

Bilder (alle unter `/tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/pruef2bilder/`, im Folgenden `B/`):
- `B/w12/erde_weit.png`, `B/w12/erde_mittel.png`, `B/w12/erde_nah.png`, `B/w12/erde_spiel.png` (WAIT=12000)
- `B/erde_weit.png`, `B/erde_mittel.png`, `B/erde_nah.png`, `B/erde_spiel.png` (WAIT=8000)
- Ausschnitte: `B/c_weit12.png`, `B/c_weit8.png`, `B/c_mittel_ost.png`, `B/c_mittel_kreis.png`, `B/c_nah_kreis.png`, `B/c_band.png`, `B/c_fremd.png`
- Übergänge: `B/p8/` (Fotos), `B/p8sc/` (Screencast, Dateiname `<übergang>_<nr>_<ms nach dem ersten Überblendbild>ms.png`), Übersichten `B/sheet_p8_a.png`, `B/sheet_p8_b.png`, `B/sheet_weit_mittel.png`, `B/sheet_mw_s.png`, `B/sheet_nm_s.png`, `B/sheet_mn_crop_s.png`

## Ergebnis

| Punkt | Erfüllt |
| --- | --- |
| 5 Weit: kräftige, deckende Farbe mit Grenze, Landschaft vereinfacht | **nein** (deckend, mit Grenze und vereinfacht: ja; kräftig: nein) |
| 6 Mittel: Tönung etwa 15–20 %, klare Grenzlinie, nicht matschig | **nein** (Tönung und Linie: ja; in violetten und braunen Ländern matschig) |
| 7 Nah und Spielzoom: keine Flächenfarbe, nur Linie und schmales Band innen, keine braunen Kreise | **ja** (im fertigen Bild) |
| 8 Weicher Übergang zwischen den drei Stufen | **nein** |

### 5. Weit: nein

Bild: `B/w12/erde_weit.png`, Ausschnitt `B/c_weit12.png` (Bereich x 560–880, y 240–480, dreifach vergrössert).

Erfüllt:
- Jedes Land ist deckend gefüllt, die Landschaft schimmert nur schwach durch. Das ist vereinfacht.
- Jedes Land hat eine dunkle Grenzlinie in einer dunkleren Stufe seiner Farbe, z. B. zwischen Frankreich und Italien bei etwa (560, 470) oder zwischen Ungarn und Slowakei bei etwa (800, 380).

Nicht erfüllt: Die Farben sind nicht **kräftig**. Es sind blasse Pastell- und Grautöne. Gemessen als Mittel über einen Fleck von 13 × 13 Pixeln (HSV-Sättigung S):
- Frankreich bei (470, 440): RGB (167, 155, 137), S = 0.18, ein graues Beige
- Italien bei (700, 520): RGB (172, 147, 150), S = 0.15, ein graues Rosa
- Slowakei S = 0.22, Grossbritannien S = 0.21, Litauen S = 0.23
- Die kräftigsten Länder: Ungarn S = 0.28, Griechenland S = 0.29, Rumänien S = 0.32

Grund im Code: `fillFar: 0.82` deckt mit der unveränderten, blassen Spielerfarbe aus der Palette. Für die mittlere Stufe wird die Farbe verstärkt («×2.2 vom Grau weg»), für die weite nicht. Es fehlen kräftige, gesättigte Länderfarben wie auf einer politischen Karte.

Nebenbefund: Beim Durchgang mit 8000 ms (`B/erde_weit.png`, `B/c_weit8.png`) stand noch eine grobe Vorstufe. Sie hat breite, treppige dunkle Grenzen. Erst nach mehr als 8 s kommt das feine Bild mit dünner Linie (siehe Punkt 8).

### 6. Mittel: nein

Bild: `B/w12/erde_mittel.png`, Ausschnitte `B/c_mittel_ost.png` (x 640–1280, y 60–520) und `B/c_mittel_kreis.png` (x 780–1060, y 200–500).

Erfüllt:
- Die Tönung beträgt laut Code 20 % (`tintMid: 0.2`, in einer auf das 2.2-fache gesättigten Farbe). Im Bild sieht man sie als leichten Schleier.
- Die Grenzlinie ist klar: eine dunkle, durchgehende Linie zwischen allen Ländern, z. B. senkrecht bei x ≈ 815 (y 60–360) oder um Tschechien herum (x 835–1000, y 230–470).

Nicht erfüllt: Das Bild ist **matschig** in den Ländern mit violetter, brauner oder grauer Farbe (Tschechien, Polen, Ungarn, rechte Bildhälfte ab x ≈ 830). Dort mischt sich die verstärkte Violett- oder Braun-Tönung mit dem Grün der Landschaft zu Graubraun:
- Wälder werden schiefergrau-blau statt grün, z. B. bei (905, 320): RGB (91, 107, 111).
- Wiesen werden graubraun, z. B. bei (880, 380): RGB (87, 103, 106). Gleich daneben, ausserhalb der Linie, ist die Wiese grün: (1000, 350): RGB (79, 129, 105).

Dass die Tönung diese Farben macht und nicht die Landschaft selbst, zeigt der Screencast `B/p8sc/mittel_nah_10_-69ms.png` (rechte Bildhälfte): Dort steht noch das mittlere Bild. Innerhalb der dunklen Linie ist der Wald grau-blau, ausserhalb derselbe Wald grün. Im fertigen nahen Bild (`B/c_nah_kreis.png`, rechte Hälfte) ist dieselbe Gegend grün.

Zusätzlich wirkt die kleine, runde Fläche um die graue Stadt bei (918, 413) wie ein dunkelbrauner Kreis (`B/c_mittel_kreis.png`).

Im westlichen Teil (Deutschland, Belgien, Österreich) ist das Bild sauber.

### 7. Nah und Spielzoom: ja

Bilder: `B/w12/erde_nah.png`, `B/w12/erde_spiel.png`, Ausschnitte `B/c_band.png` (links Spielzoom x 940–1140, y 330–530; rechts nah x 300–560, y 60–320) und `B/c_fremd.png` (Spielzoom x 740–940, y 0–200 und x 0–200, y 340–540).

- Keine Flächenfarbe: Land, Wald und Felder haben innerhalb und ausserhalb der Grenzen ihre eigenen Farben. Beispiel nah: Tschechien rechts (x 960–1280, y 180–500) ist grün wie das übrige Land.
- Eigenes Reich: rote Grenzlinie mit einem schmalen Band innen. Im Spielzoom ist das Band etwa 6 bis 8 Bildpixel breit; über dem Gras wirkt es rotbraun (z. B. bei x ≈ 1080–1100, y 330–530).
- Fremde Reiche: dünne Linie in ihrer blassen Farbe (lila oder rosa), z. B. bei (830–860, 0–200) und (0–190, 380–420), mit einem schwachen, hellen Band daneben.
- Keine braunen Kreise um die Städte: Um die Stadt des Spielers (x 500–1010, y 250–640) gibt es keine Tönung, nur die rote Linie.

Einschränkung (gehört zu Punkt 8): Solange die nahe Stufe lädt, steht das mittlere Bild als Ersatz. Dann sieht man auch beim nahen Zoom Flächenfarbe. Im Durchgang mit 8000 ms (`B/erde_nah.png`, Ausschnitt `B/c_nah_kreis.png` links) zeigt Tschechien noch 8 s nach dem Zoom eine graubraun getönte Fläche mit dunkler Linie. Sie hat oben eine gerade, waagrechte Kachelkante.

### 8. Weicher Übergang: nein

Laut Code gibt es eine Überblendung von 150 ms in vier Schritten (`fadeMs: 150`, Alpha 0.25, 0.5, 0.75, 1). Die Aufnahme bestätigt diese Schritte: `fadeA` = 0.25, 0.5 und 0.75 innerhalb von etwa 120 ms. Sie wirkt aber nur pro Kachel und erst, wenn die Kacheln der neuen Stufe fertig sind. Davor und dazwischen gibt es harte Sprünge:

1. **Mittel → weit (Zoom 3 → 1.5):** Die Länderfarben verschwinden ganz. 4 bis 600 ms nach dem Zoom steht die grobe Übersicht: grosse Pixelklötze, grünes Land, keine Länder, keine Grenzen. Dazu kommt eine senkrechte Kante bei x ≈ 1085 (`B/p8/mittel_weit_00.png` bis `_04.png`; Screencast `B/p8sc/mittel_weit_07_103ms.png` bis `_19_436ms.png`; Übersicht `B/sheet_p8_b.png`).

   Dann springen die Länder herein, erst mit groben, treppigen Grenzen (`B/p8/mittel_weit_13.png`, bei 1.9 s). Später, nach etwa 8 s, folgt ein zweiter Sprung zum feinen Bild mit dünnen Linien (`B/p8/mittel_weit_nach.png`). Für diesen Wechsel wurde kein einziges Überblendbild aufgezeichnet.

2. **Weit → mittel (Zoom 1.5 → 3):** Die Kacheln der mittleren Stufe erscheinen einzeln. Daneben bleiben Kacheln der weiten Stufe mit voller Länderfarbe stehen. So entsteht ein Flickenteppich aus rechteckigen Klötzen mit harten Kanten: deckendes Rosa oder Mint neben getönter Landschaft (`B/sheet_weit_mittel.png`, Bilder 118 bis 268 ms; ganzes Bild `B/p8sc/weit_mittel_27_418ms.png`, z. B. die rosa Rechtecke x 955–1280, y 115–300 und x 1060–1280, y 500–620, das helle Rechteck x 0–185, y 115–305 und das hellbraune Rechteck x 0–380, y 500–690).

   Im Durchgang `pixshot` mit 8000 ms ist das selbst 8 s nach dem Zoom noch sichtbar (`B/erde_mittel.png`: rosa Rechteck x 955–1280, y 115–640; helles Rechteck x 0–185, y 195–305; heller Block x 1145–1280, y 370–500).

3. **Nah → mittel (Zoom 6 → 3):** Dasselbe Bild: Links stehen rechteckige Klötze der weiten Stufe in Mint und Rosa (x 0–185, y 130–400), noch 450 ms nach dem Wechsel (`B/sheet_nm_s.png`, `B/p8sc/nah_mittel_*`).

4. **Mittel → nah (Zoom 3 → 6):** Etwa 3.6 s lang steht das mittlere Bild vergrössert da, mit Tönung beim nahen Zoom. Beim Wechsel gibt es zuerst ein Bild mit einem starken violetten Schleier über dem ganzen Ausschnitt (`B/p8sc/mittel_nah_12_48ms.png`, Übersicht `B/sheet_mn_crop_s.png`, drittes Bild oben). Danach kommen die nahen Kacheln einzeln. Dabei trennt eine senkrechte, harte Kante das Bild: links nah ohne Tönung, rechts noch die graubraune Tönung der mittleren Stufe (`B/p8sc/mittel_nah_15_231ms.png` bis `_21_448ms.png`).

Was fehlt:
- Beim Wechsel der Stufe dürfen die Länderfarben nicht verschwinden, wie beim Herauszoomen zur groben Übersicht ohne Länder.
- Kacheln verschiedener Stufen dürfen nicht mit harten, rechteckigen Kanten nebeneinander stehen. Dann sieht man deckende Länderfarbe neben getönter Landschaft, oder getönte Fläche neben untönter.
- Der violette Aufblitz beim Hineinzoomen darf nicht sein.
- Die Überblendung von 150 ms pro Kachel reicht nicht, weil sie nicht über das ganze Bild auf einmal wirkt.

## Aufräumen

Den Worktree `scratchpad/pruef2wt` habe ich nach der Prüfung entfernt. Die Bilder liegen weiter unter `B/`.
