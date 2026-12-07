# Runde 12, Block 3 (Gleis unter 45°): Prüfung 1

Geprüft: Commit `8d176c3` (Branch `claude/pixel-songs-of-conquest-2vy6wu`) in einem eigenen Worktree, neu gebaut mit `python3 tools/build.py`, `build/pixel.html`. Vergleich: `8d176c3^` (= `d7188c5`, gleich `a564a89^^`), ebenfalls neu gebaut. Der Build von `8d176c3` stimmt mit dem eingecheckten `docs/pixel.html` überein.

Vorgehen:
- Szene 172 (`?worker=0&schaerfe=2`, `G.pixTest = true`, `G.Neuheiten.start(172)`), DPR 2.
- Erde wie `PHASE=spaet node test/pixshot.js erde` (gleicher Startwert, gleicher Startpunkt, Bauten, Tick 1860), in beiden Builds, mit `G.pixTest = true`, DPR 2, `&schaerfe=2`. 102 Strecken, davon 95 Schrägen und 137 Übergänge gerade ↔ schräg.
- Für jede Strecke `G.pixDbg.track(e, g)` und `G.pixDbg.tsets(e)`: Mengen `rail`, `bed`, `sleep` (dazu `plat`, `roof`) und die Eckpunkte `PX`, `PY` ausgewertet (Skripte in `/tmp`, danach gelöscht).
- Bilder vergrössert nur mit nearest. Stufe nah: z = 30 (Szene, 4 Gerätepixel pro Kunstpixel) bzw. z = 12 und 6 (Erde, K = 6).

## Punkt 10: schräges Gleis als eigenes, sauberes Bild: **ja**

- Code: `src/06_view.js:2440` legt Schrägen (nur Stufe nah, nur modern) beiseite, statt sie Reihe für Reihe zu stempeln. `src/06_view.js:2464–2492` setzt jedes Pixel nach seinem Abstand d zur Mittellinie: d < 0.85 Bett (Mitte), 0.85 ≤ d ≤ 1.77 Schiene, bis 2.5 Bett (`:2491`). Damit ist die Schräge ein eigenes Bild und nicht aus geraden Stücken zusammengesetzt.
- Messung, Erde: alle 95 Schrägen genau 45°. In jeder Reihe quer durch eine Schräge (Inneres, 9614 Reihen) steht dasselbe Muster `.bRbbbRb.` (Bett, Schiene, drei Bett, Schiene, Bett). Die Schienen sind zwei Treppen von einem Pixel. Kein Schienenpixel hat mehr als zwei Nachbarn (vorher 20 775). Vorher wechselten `..bRsRb..` und `..bRbRb..` Reihe für Reihe, das ergab das Schachbrett. Szene 172: 2 Schrägen, 300 Reihen, alle `.bRbbbRb.`. Das Muster entspricht genau der Abstandsregel: 0 Abweichungen auf allen Schrägen ausser den 11 unten genannten Enden.
- Breite: Quer zur Strecke gemessen ist das Band 7 Diagonalen × 0.707 = 4.95 Kunstpixel breit, das gerade Gleis 5. Die Schienen liegen 1.41 von der Mitte (gerade: 1). Im Bild wirken beide gleich breit.
- Farben: Bett `#2c303d`, Schienen `#cbd0d3`, wie beim geraden Gleis. Die Schräge hat keine Schwellen (`sleep`). Das gerade Gleis hat sie, aber fast in derselben Farbe (`#20283a`).
- Bilder: `bilder-r12b3/szene172_ecke_a_x5.png`, `szene172_ecke_b_x5.png` (Ecken, 5-fach), `szene172_strecke.png` (Strecke z = 15), `szene172_ecke_a_zug.png` (Zug auf der Schräge). Vorher/nachher auf der Erde: `erde_ecke1_vorher_nachher_x2.png`, `erde_ecke2_vorher_nachher_x2.png`, `erde_fabrik_vorher_nachher_x3.png` (jeweils links vorher mit Schachbrett, rechts nachher), Spielzoom `erde_spielzoom_z6_vorher.png` / `_nachher.png`.
- Nebenbefund, kein Fehler von Block 3: Bei 11 Strecken endet eine kurze Schräge an einer Stadt. Dort legt der Bahnhof (wie vorher entlang der Reihe, `src/06_view.js:2501`) Bahnsteig und Haus über das Ende der Schräge. Daher kommen die 11 × 232 Abweichungen vom Muster und die 4 statt 2 Schienenstücke auf diesen Strecken. Vorher war es genauso, siehe `erde_unterschied_spieler.png` (rechte Stadt).

## Punkt 11: Übergang gerade → schräg ohne Versatz und ohne Lücke: **ja**

- Code: `src/06_view.js:2478–2479` rundet die Ecke ab (Abstand zum Eckpunkt). `:2482–2484` sorgt dafür, dass ein Pixel nur dann zur Schräge gehört, wenn es näher an ihr liegt als am geraden Stück daneben.
- Messung: An allen 137 Übergängen der Erde und allen 3 der Szene 172 liegen im Fenster von 15 × 15 Kunstpixeln um die Ecke genau zwei zusammenhängende Schienen (8er-Nachbarschaft). Vorher war an allen 137 Übergängen alles zu einem Klumpen verschmolzen. Auf den 91 Strecken ohne Bahnhof über der Schräge bildet jede Schiene über die ganze Strecke ein Stück, insgesamt also 2 Stücke.
- Versatz: Die innere Schiene knickt eine Reihe vor dem Eckpunkt ab, die äussere eine Reihe danach. Das entspricht genau dem geometrischen Schnitt der versetzten Linien (Abstand 1 gerade, 1.41 schräg). Auszug aus Szene 172, Ecke (502, 180) im Bildraum, Mitte mit `S` markiert:

```
.....bRbRb.....
.....bRsRb.....
....bRbSRb.....
...bRbbbRb.....
..bRbbbRb......
.bRbbbRb.......
```

- Lücken: Kein Pixel innerhalb von 2 Kunstpixeln der Mittellinie ist leer. Ausnahmen sind nur die weisse Bahnsteigkante (`platE`, nicht in `tsets`) und die 11 Bahnhöfe über einer Schräge (siehe Punkt 10).
- Bilder: `szene172_ecke_a_x5.png`, `szene172_ecke_b_x5.png`, `erde_ecke2_vorher_nachher_x2.png` (oben und unten je ein Übergang), `erde_ecke1_vorher_nachher_x2.png` (Übergang am Bahnsteig).

## Punkt 12: sonst an den Gleisen nichts geändert: **ja**

- Code: Die Änderung betrifft nur `trackShape` (`src/06_view.js:2434–2525`). Der neue Weg gilt nur für `diag && !lv && MOD` (`:2440`). Stufe mittel/weit (`lv > 0`) und die Zeit «mittelalter» laufen unverändert über das alte Stempeln. Der Schwellenzähler zählt eine Schräge wie vorher (`step += n + 1`), also bleiben die Schwellen auf den folgenden geraden Stücken gleich. `pixRailGeo` (Streckenführung), Bahnhof, Züge und `trackPix` (Farben) sind nicht geändert. Neu ist nur der Prellbock an einem schrägen Ende: 3 Pixel quer zur Schräge statt 5 quer zur Reihe (`:2500`, `bufAt`). Bei geraden Enden setzt `bufAt` dieselben 5 Pixel wie vorher.
- Messung der Pixelmengen, vorher (`8d176c3^`) gegen nachher, gleiche Spiele:
  - Erde: alle 102 Strecken haben dieselben Eckpunkte `PX`/`PY`. Die 7 Strecken ohne Schräge sind Pixel für Pixel gleich. Bei den übrigen liegen alle 66 946 geänderten Pixel höchstens 2.6 Kunstpixel von einer Schräge entfernt, 0 weiter weg.
  - Szene 171 (in beiden Builds vorhanden): 3 Strecken, die 2 ohne Schräge gleich, alle 690 Unterschiede an der Schräge.
- Messung der Bilder (Bildschirmfotos, Erde, nah z = 12 und 6): Die Unterschiede liegen auf den Schrägen und ihren Ecken (`erde_unterschied_ecke2.png`, `erde_unterschied_spieler.png`, magenta = anderes Pixel). Was ausserhalb liegt, gehört nicht zu den Gleisen: Fabrikrauch (bewegt sich) und an einer Stelle eine noch einblendende Überlagerung. Stufe mittel (z = 1.5): 0 Pixel Unterschied.

## Bilder (`doku/pruefer/bilder-r12b3/`)
| Datei | Inhalt |
| --- | --- |
| `szene172_ecke_a_x5.png` | Szene 172, Übergang gerade → schräg bei der Fabrik, 5-fach |
| `szene172_ecke_b_x5.png` | Szene 172, Übergang schräg → gerade vor dem Bahnhof, 5-fach |
| `szene172_ecke_a_zug.png` | Szene 172, Schräge mit Zug, z = 30 |
| `szene172_strecke.png` | Szene 172, ganze Strecke, z = 15 |
| `erde_ecke1_vorher_nachher_x2.png` | Erde, Schräge in einen Bahnhof, links vorher, rechts nachher |
| `erde_ecke2_vorher_nachher_x2.png` | Erde, Schräge mit zwei Übergängen, vorher/nachher |
| `erde_fabrik_vorher_nachher_x3.png` | Erde, Schräge von der Fabrik zur Stadt, vorher/nachher |
| `erde_spielzoom_z6_vorher.png`, `erde_spielzoom_z6_nachher.png` | Erde im Spielzoom (z = 6) |
| `erde_unterschied_ecke2.png`, `erde_unterschied_spieler.png` | Unterschiede vorher/nachher magenta |

## Ergebnis
10: ja, 11: ja, 12: ja.
