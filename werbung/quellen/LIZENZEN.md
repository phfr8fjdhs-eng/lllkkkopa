# Lizenzen und Aufbau der Werbevideos

Alles hier darf für Werbung benutzt werden, und im Text zum Video muss niemand genannt werden.

| Teil | Woher | Lizenz |
| --- | --- | --- |
| Spielbilder | aus Grenzland selbst aufgenommen | eigenes Spiel |
| Stimme | Orpheus 3B (canopylabs/orpheus-3b-0.1-ft), Stimme `leo` (künstlich) | Apache 2.0 laut Modellseite, Grundlage ist ein Llama-Modell |
| Stimme, Umwandlung in Ton | SNAC 24 kHz | MIT |
| Figur in Video 1 | `HairSample_Male.vrm`, github.com/madjin/vrm-samples (vroid/beta) | CC0 laut Datei |
| Headset, Tisch, Zimmer | selbst gemacht (Code) | eigen |
| Musik | selbst komponiert, Instrumente zum Teil aus MuseScore_General | eigen, MIT |
| Töne | selbst gemacht oder CC0, Liste in `ton/LICENSES.md` | eigen, CC0 |
| Schrift | Barlow Condensed | SIL Open Font License |
| 3D-Programm | three.js, @pixiv/three-vrm | MIT |

In `ton/LICENSES.md` stehen auch drei Musikstücke, bei denen man jemanden nennen müsste. Sie kommen in keinem Video vor.

## Ordner
- `schnitt/`: `make.py` legt Bild, Text und Ton fest, `compose.py` macht daraus das Video, `cover.py` die Titelbilder.
- `aufnahme/`: nimmt das Spiel Bild für Bild auf (`node capture.js <shots.js> <id>`).
- `stimme/`: Sprecher-Sätze und Sprechprogramm. `revoice.py` ersetzt die Stimme einer eigenen Aufnahme durch die KI-Stimme, am selben Zeitpunkt.
- `ton/`: mischt Stimme, Musik und Töne auf -14 LUFS.
- `figur/`: der Streamer.

Die Rohaufnahmen, Sprachmodelle und Musikdateien sind zu gross und liegen nicht hier.
