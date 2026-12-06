# Runde 11, Block 1: Prüfung 1

Geprüft: Branch `claude/pixel-songs-of-conquest-2vy6wu`, Commit `9a5c597`, `build/pixel.html` wie gebaut. Nichts am Code geändert.
Bilder: `/tmp/claude-0/-home-user-lllkkkopa/cbf5852f-aa7b-5a4e-ae26-ab6627054a78/scratchpad/pruef1/` (unten kurz `pruef1/`).

**Vorbehalt zu den Messungen:** Während fast aller meiner Läufe lief auf der Maschine gleichzeitig ein fremder Browser-Test (`node test/speicher.js … nox.html`, `test/pixshot.js`). Ich habe das jede Sekunde geprüft: in allen Proben lief er mit (siehe «fremd»). Die Zeiten sind darum eher zu schlecht. Die Abstände liegen aber so weit über dem Ziel, dass ich das Ergebnis trotzdem für klar halte.

## 1. Zoomen flüssig: **nein**

- Code: ja, die Kacheln laufen über WebGL. `PW.glInit` legt die Fläche `#cvPix` an (`getContext('webgl2', {antialias:false})`, `src/06j_pixworld.js` ab Z. 1127). Kacheln werden als Texturen geladen (`bindTex`), der Filter ist `gl.NEAREST`, wo der 2D-Weg nicht glättet (Stufen 0–2), und `LINEAR` nur in der Übersicht, Stufe > 2 (Z. 1237). Gezeichnet wird in `PW.glEnd`, und zwar nur, wenn sich etwas geändert hat. Im Browser meldet `glStats().on` den Wert `true`.
- `node test/det.js`: grün (`identical map: true checksum differences: 0`). Kein SIM-File im Commit geändert.
- `node test/speicher.js` (1×), Bilder über 33 ms von 360:

| Lauf | über 33 ms | Abstand Median / 95 % / max | fremder Test |
| --- | --- | --- | --- |
| 1 (20:42) | **16** | 16,7 / 33,4 / 100 | nicht geprüft |
| 2 | 35 | 16,7 / 49,9 / 117 | ja |
| 3 | 32 | 16,7 / 50,0 / 133 | ja |
| 4 | 51 | 16,7 / 66,7 / 267 | ja |
| 5 | 48 | 16,7 / 66,6 / 183 | ja |
| 6 | 52 | 16,7 / 50,1 / 133 | ja |

  Ziel ≤ 10. Kein einziger Lauf erreicht es, auch der beste mit 16 nicht.
- `node test/speicher.js 4` (CPU 4×): Abstand Median **66,7 ms** und **66,5 ms**, Ziel unter 33. Dazu 95 % bei 150 bzw. 117 ms, 268 bzw. 259 Bilder über 33 ms. View.draw selbst braucht im Median nur 6,2 bzw. 4,3 ms. Die Zeit geht also ausserhalb von View.draw verloren (Compositing, GPU-Prozess, Kachel-Worker), ab beiden Läufen mit fremdem Test daneben.

## 2. Kein grober Klotz-Überblick nach schnellem Zoomschritt: **nein**

Methode: Screencast über CDP, jedes Bild mit Zeitstempel. Gezeigt wird das Bild, das 16, 60, 120, 250, 500, 1000, 2000 und 3500 ms nach dem Sprung auf dem Schirm war. Skript: `pruef1/../zoomshot2.js`, Einzelbilder in `pruef1/gl2/`, Streifen aus der Bildmitte (Reihenfolge wie die Zeiten) in `pruef1/reihe2_*.png`.

- **weit → Spielzoom am Startpunkt** (`reihe2_a1_weit_zu_spiel.png`, `gl2/a1_weit_zu_spiel_0250ms.png`): Von 120 bis 1000 ms sieht man nur die flache Karte ohne Landschaft, mit harten Feldblöcken von 16 px (Waldränder als Treppen, die Stadt als roter Fleck in der Bildmitte). Die Landschaft erscheint erst bei 2000 ms. Eine skalierte Nachbarstufe kommt nicht zum Zug. Im ersten Lauf zeigt `gl/a1_weit_zu_spiel_0016…0120ms.png` bis 120 ms noch das alte Weitbild, das erste neue Bild kam erst nach etwa 250 ms.
- **weit → Spielzoom an einem noch nie gezeigten Ort** (Nordamerika `reihe2_b1_…`, Ostasien `reihe2_c1_…`, z. B. `gl2/b1_neu_weit_zu_spiel_0120ms.png`): Von 120 bis 1000 ms ist das ganze Bild flach und einfarbig grün-braun, ohne Relief, Wald oder Felder. Die Landschaft kommt erst bei 2000 ms.
- **Spielzoom → mittel** (`gl2/d1_spiel_zu_mittel_0250ms.png`): Von 120 bis 1000 ms zeigt das ganze Bild **grobe Klötze von etwa 40 px**, mit einer harten Kante zwischen zwei Stufen links (x ≈ 130) und unten (y ≈ 575). Das ist genau der Klotz-Überblick, der nicht mehr vorkommen soll.
- **Spielzoom → weit, neuer Ort** (`gl2/b2_neu_spiel_zu_weit_0120ms.png`): Bei 120 ms liegt ein hart abgegrenztes Rechteck aus Nah-Landschaft (x 560–755, y 225–510) mitten im Weitbild, ohne Überblendung.
- In Ordnung waren Spielzoom → weit am Startpunkt (`reihe2_a2_…`: sofort Weitbild mit Landschaft) und mittel → nah (`reihe2_d2_…`: ab 120 ms Landschaft).
- Ein weiches Einblenden in höchstens 150 ms habe ich nicht gesehen. Zwischen 1000 und 2000 ms wechselt das Bild jeweils hart von der flachen Karte bzw. den Klötzen zur Landschaft. (Die Bilder entstanden unter Fremdlast; das verlängert vielleicht das Laden, erklärt aber nicht, warum flache Karte oder Klötze statt der Nachbarstufe erscheinen.)

## 3. Rückfall ohne WebGL: **ja**

- Mit `--disable-webgl --disable-webgl2`: `glStats().on=false`, keine Fläche `#cvPix`, **0 pageerror** und keine Konsolenfehler über 7 Zoomsprünge. Die Landschaft ist sichtbar: `pruef1/ohnegl_uebersicht.png` (oben rechts Spielzoom mit Wald, Fluss und Feldern, unten links nah mit Relief und Schnee). Einzelbilder in `pruef1/ohnegl/`.
- Mit `&pixgl=0`: genauso, `on=false`, 0 pageerror, Landschaft sichtbar in `pruef1/pixgl0_uebersicht.png` und `pruef1/pixgl0/`.

## 4. Speicher: **ja** (knapp, im Rahmen der Streuung)

- Zeile «nachZoom» aus 8 Läufen: Heap 525, 526, 526, 525, 525, 526, 526, 525 MB. Kacheln 49, 51, 47, 48, 47, 51, 51, 48 MB. Ziel 525 / 53 MB: Die Kacheln liegen immer darunter. Der Heap liegt in 4 von 8 Läufen 1 MB darüber, das ist Messstreuung.
- Code: Beim Verdrängen gibt `evict()` mit `glDrop(t.cv)` und `glDrop(t.ov)` die Texturen frei (`gl.deleteTexture`, Z. 83–84, `glDrop` Z. 1122). Das gilt auch, wenn eine Kachel neu gebaut wird (Z. 121) und wenn eine Überlagerung ersetzt wird (Z. 349). Zusätzlich räumt `glFrame` alle 60 Bilder Texturen weg, die 120 Bilder lang nicht benutzt wurden (Z. 1179). Hinweis: `PW.clear()` gibt keine Texturen frei; das übernimmt erst dieses Aufräumen.
