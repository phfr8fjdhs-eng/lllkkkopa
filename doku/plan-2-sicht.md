# Plan 2: Sicht und Karte (15.12.2026)

Einer von drei Plänen aus dem Playtest vom 14.12.2026 (Übersicht in `plan-1-bedienung.md`). Beginnt erst, wenn Plan 1, Schritt 1 (Zweige zusammenführen) erledigt ist. Nur Pixel-Version, nur Anzeige: `det.js` bleibt gleich, die anderen Versionen bleiben Pixel für Pixel gleich (`pixgleich.js`).

## Schritt 1: Eigene Inseln einfärben
**Heute, mit Bild geprüft:** Gehört dir eine ganze Insel, hat sie von nah **gar keine Farbe**, nur eine weisse Küstenlinie. Der breite rote Streifen aus Szene 189 kommt nur an Landgrenzen zu anderen, nicht an der Küste. Fremde Inseln sind getönt.
- Der eigene Streifen läuft auch der Küste entlang, etwas schmaler als an einer Landgrenze (`overlay` in `src/06h_pixmap.js`).
- Kleine eigene Stücke (Startwert: unter 400 Feldern) werden zusätzlich ganz leicht getönt. Grosses eigenes Land bleibt ohne Tönung, wie am 14.12. entschieden.
- Was im Worker der Überlagerung dafür nötig ist, darf nicht die ganze Karte pro Bild absuchen: Grösse der Stücke nur bei Änderungen neu zählen.

**Fertig, wenn:** man auf einem Bild von nah und mittel sofort sagen kann, welche von fünf Inseln einem gehören.

## Schritt 2: Landesgrenzen von nah
**Heute:** Die eigene Grenze ist gut (Szene 189). Grenzen zwischen fremden Ländern sind von nah nur dünne graue Linien.
- Grenzen zwischen fremden Ländern kräftiger, mit einem schmalen Streifen in der Farbe beider Länder. Die eigene bleibt am stärksten.

## Schritt 3: Nebel
**Heute, mit Bild geprüft:** Der Nebel läuft (auf der Europa-Karte waren 2212 von 2256 Zellen im Nebel), man bemerkt ihn aber nicht:
- Weit draussen fehlt er ganz: `src/06_view.js` ruft `drawFog` nur ohne `G.PixWorld` auf, und dort steht keine Kachel, die ihn zeichnen könnte.
- Von nah hat der Schleier nur 12 % Deckkraft (`fa = 32`).
- Städte, Fabriken, Häfen und Handelsschiffe sieht man immer (`fogHides`, seit 30.11.).
- Eine Auswahl an/aus gibt es nicht.

**Auftrag:**
1. Nebel auch ganz weit draussen und überall dort, wo noch keine Kachel da ist. Gleicher Look wie nah, kein Sprung beim Zoomen.
2. Schleier klar sichtbar machen. Wert mit Bildern weit/mittel/nah festlegen.
3. Auswahl **«Nebel»** auf dem Startbildschirm (`cfg.fog`, `opts.fog`), Standard an. Im Mehrspieler gilt die Wahl des Gastgebers. Aus heisst: kein Schleier, nichts versteckt, genaue Truppenzahlen.
4. Bei Nebel an sind auch **Städte, Fabriken, Häfen und Handelsschiffe** versteckt, bis man sie sieht (eigene Grenze, Radar, Aufklärer, Spion, Verbündete). Das ändert den Entscheid vom 30.11., nur in der Pixel-Version. Grund aus dem Playtest: Man soll nicht gezielt tief ins Land bombardiert werden.
5. Bomben in den Nebel bleiben erlaubt, aber blind: Beim Zielen darf die Vorschau nichts Verstecktes verraten, auch nicht über Trefferlisten, Namen oder das Antippen.

**Fertig, wenn:** man bei Nebel an auf keiner Zoomstufe ein verstecktes Gebäude findet, weder im Bild noch über Antippen, Maus oder Zielvorschau.

## Schritt 4: Zoom und Laden fertig machen
`zoom-vorladen` löst das meiste. Es bleibt: Das erste Hineinzoomen nach dem Start dauert am längsten.
- **Ladebildschirm beim Spielstart** im Pixel-Stil, mit echtem Fortschritt. Dahinter wärmen sich die Worker auf. Höchstens etwa 5 Sekunden, dann geht es auf jeden Fall los.
- Nach der Wahl des Startpunkts wird das eigene Gebiet zuerst geladen, ohne zweiten Ladebildschirm.
- Beim Zoomen selbst nie ein Ladebildschirm.
- Messen: erstes Hineinzoomen vorher und nachher, Speicher (Ziel Handy unter 1 GB).

## Schritt 5: Test auf dem iPhone
Macht Schwanasa, weil hier niemand auf einem echten Gerät messen kann: `pixel.html?mess=1` öffnen, platzieren, nah hinein und wieder heraus, zwei Minuten ausbreiten. Melden: Bricht es ab? Ruckelt es? Stören noch einzelne Felder?
