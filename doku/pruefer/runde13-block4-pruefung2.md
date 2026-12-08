# Runde 13, Block 4 (Weite Ansicht): Prüfung 2

Geprüft: Commit `c6d093b` (eigener Worktree, `build/pixel.html` wie gebaut). Vergleich: Runde 12 (`1560d46`, gebaut, nicht verändert). Geprüft wurden nur die Punkte 12 und 13.

Bilder: Erde, `PHASE=spaet`, DPR 2, `&schaerfe=2`, `HIDE=1`, wie `test/pixshot.js erde`, danach angehalten und an mehrere Stellen geflogen (Werkzeug von Prüfung 1, `WAIT=10000`). Neu: Nach den 10 s wartet das Skript zusätzlich, bis die Warteschlange der Kacheln leer ist (0 bis 15 s), dann noch 2 s. Grund: Im ersten Durchgang zeigte Runde 13 bei Europa zz 0.5 nach 8 s noch die Ersatzstufe 5. Die Kacheln der Stufe 3 waren nach 16 s fertig, `denied` blieb 0. Im Hintergrund liefen andere Browser-Tests. Runde 12 brauchte an derselben Stelle ebenfalls 3 s länger. Beide Versionen liefen nacheinander mit demselben Spiel (gleicher Startwert, gleiche Ticks; Besitzkarte und Rohfarben sind gleich). `G.PixWorld.stats.denied` war in Runde 13 an allen Stellen 0, jede Aufnahme zeigt die passende Stufe. Alle Ausschnitte sind ohne Glätten vergrössert (PIL NEAREST), links Runde 12, rechts Runde 13.

- `docs/assets/runde13/pruefung/p4b_farben_weit.png`: Europa, Nordafrika, Nahost, Indien bei zz 0.5 (Kamera Feld 3028, 988, Stufe 3), ganzes Bild auf halbe Grösse.
- `p4b_nachbarn_europa.png`: Mittel- und Osteuropa bei zz 0.5 (Kamera 2943, 681; Bildpixel 1000–1660 × 470–870), 1.5×. Deutschland, Polen, Tschechien, Ungarn, Belarus, Ukraine.
- `p4b_kueste_zz1.png`: Südnorwegen bei zz 1 (rastet auf 0.75 ein, Stufe 2, 1.5 Kunstpixel pro Feld; Kamera 2733, 417; Bildpixel 1160–1400 × 560–800), 3×.
- `p4b_kueste_zz05.png`: Südnorwegen bei zz 0.5 (Stufe 3, 0.75 Kunstpixel pro Feld; Bildpixel 1180–1420 × 580–820), 3×.
- `p4b_kueste_inseln.png`: Borneo, Sulawesi, Java und die Kleinen Sundainseln bei zz 0.5 (Stufe 3; Kamera 4529, 1869; Bildpixel 1040–1340 × 300–520), 3×.
- `p4b_kueste_zz025.png`: Kleine Sundainseln und Nordaustralien bei zz 0.25 (Stufe 4, 0.375 Kunstpixel pro Feld; Bildpixel 1100–1400 × 560–760), 3×.

## 12. Ruhigere Länderfarben (weniger Pink und Violett), Nachbarn unterscheidbar: ja

Code geprüft: `palOf` (`src/06j_pixworld.js`, Zeile 467) gibt jeder Nation `G.PixMap.calm(Farbe)`. Die weite Überlagerung (`overlay`, `src/06h_pixmap.js`, Zeile 2678) verstärkt sie bei Stufe 2 und höher um ×1.25 von ihrem Grau aus (mittel ×1.3). In Runde 12 war es die Rohfarbe ×1.8. `calm` (Zeile 2742) behält jetzt den Farbton und begrenzt nur Sättigung (265–345° höchstens 0.45, sonst 0.62) und Helligkeit (0.36–0.70). Gemessen habe ich wie in Prüfung 1 die angezeigte Farbe weit weg (Runde 13 mit der echten `G.PixMap.calm` der Seite) der 151 Nationen. Die 350 Bots sind in beiden Versionen gleich grau.

**Pink und Violett: erfüllt.**

| | Runde 12 | Runde 13 |
| --- | --- | --- |
| Nationen mit Farbton 265–345° und Sättigung (HSL) > 0.5 | 23 | 7 |
| dasselbe mit HSV-Sättigung > 0.5 (grell) | 17 | 3 (je 0.52) |
| höchste Sättigung (HSL) einer pinken/violetten Nation | 0.85 | 0.55 |
| Bildpixel grell Pink/Violett (265–345°, HSV-Sättigung > 0.5), Europa zz 0.5 | 3.2 % | 0 % |
| dasselbe, Ägäis/Mittelmeer zz 1 | 8.5 % | 0 % |
| dasselbe, Indonesien zz 1 / Welt zz 0.25 | 1.8 % / 0.6 % | 0 % / 0 % |

Die 7 Nationen mit HSL-Sättigung über 0.5 (Island, Mali, Sri Lanka, Osttimor, Madagaskar, Lesotho, Antarktis) sind helle Pastelltöne (Helligkeit 0.68–0.70, HSV-Sättigung 0.38–0.40), zum Beispiel Lesotho (241,119,225) → (219,133,208). Erst der Faktor ×1.25 hebt sie knapp über 0.5. Grell ist keine. Die drei mit HSV-Sättigung 0.52 (Litauen, Georgien, Bosnien) sind dunkle, gedämpfte Töne, zum Beispiel Litauen (181,55,164) → (166,79,155). Bild `p4b_farben_weit.png`: In Runde 12 leuchten Magenta und Violett (Polen, Ungarn, Litauen, Irak, Mali, Madagaskar). In Runde 13 sind dieselben Länder noch als Rosa und Violett zu erkennen, aber gedämpft. Die Landschaft bleibt darunter lesbar.

**Nachbarn unterscheidbar: erfüllt.** Für alle 281 Paare benachbarter Nationen (mindestens 10 gemeinsame Kanten) habe ich den Farbabstand ΔE (CIE76, Lab) der angezeigten Farben gemessen:

| | Runde 12 | Runde 13 (Prüfung 1, `304d698`) | Runde 13 (jetzt, `c6d093b`) |
| --- | --- | --- | --- |
| Median ΔE | 62 | 47 | 47 |
| Paare mit ΔE < 10 | 8 | 11 | 8 |
| Paare mit ΔE < 15 | 15 | 25 | 22 |
| Paare mit ΔE < 20 | 24 | 51 | 41 |
| neu unter ΔE 10 (in Runde 12 darüber) | – | 5 | **0** |

Paare unter ΔE 10, Runde 12 → Runde 13 (alle schon in Runde 12 unter 10, die Rohfarben aus OpenFront sind fast gleich):

| Paar | Runde 12 | Runde 13 |
| --- | --- | --- |
| Griechenland/Serbien | 2.6 | 2.2 |
| Thailand/Singapur | 4.8 | 3.8 |
| Sudan/Südsudan | 4.6 | 4.7 |
| Polen/Tschechien | 4.7 | 5.0 |
| Argentinien/Bolivien | 4.6 | 5.9 |
| Niederlande/Dänemark | 9.3 | 8.0 |
| VAE/Katar | 9.2 | 9.5 |
| Ungarn/Litauen | 9.0 | 9.7 |

Die Paare, die Prüfung 1 neu unter 10 fand, liegen jetzt wieder darüber: Deutschland/Belgien 21.8 → 19.3, Polen/Litauen 19.1 → 12.8, Polen/Ungarn 20.1 → 14.2, Tansania/Kenia 22.1 → 16.7, Äthiopien/Kenia 46.6 → 33.6. Neu unter ΔE 15 sind 8 Paare, sie liegen alle zwischen 11 und 15: Senegal/Mauretanien 20.8 → 11.0, Frankreich/Spanien 16.4 → 12.3, Elfenbeinküste/Mali 16.3 → 12.4, Polen/Litauen 19.1 → 12.8, Bolivien/Paraguay 17.5 → 13.0, Polen/Ungarn 20.1 → 14.2, Uganda/Ruanda 20.3 → 14.6 und Simbabwe/Lesotho 28.0 → 14.9.

Bild `p4b_nachbarn_europa.png`, rechts: Litauen (Magenta, oben), Polen (Violett), Belarus (Blauviolett), Ungarn (Rosa), Tschechien und die Ukraine (Altrosa) sind am Farbton zu trennen, dazu kommt die dunkle Grenzlinie. Das graue Schieferviolett aus Prüfung 1 ist weg.

Grenzfall, kein Fehler: Ruhigere Farben liegen näher beieinander. Der Median sinkt von 62 auf 47, und die Paare zwischen 10 und 20 nehmen zu (24 → 41 unter 20). Am engsten ist Polen/Litauen mit 12.8. Das Kriterium (kein Paar neu unter 10) ist erfüllt.

## 13. Küsten in der weiten Ansicht ohne grobe Treppen: ja

`coastFar` (`src/06h_pixmap.js`, Zeilen 1771–1778, gilt bei K ≤ 1.01, also Stufe 3 und gröber) wirkt jetzt. Gemessen habe ich mit `G.PixMap.render` wie in Prüfung 1 (Landmaske aus `cls`; Wasser 10, Schaum 11). Zacken sind Landpixel mit höchstens einem Landnachbarn oder Wasserpixel mit mindestens drei, gezählt pro 100 Küstenpixel, Runde 12 → Runde 13:

| Stelle | 0.75 Kunstpixel/Feld (zz 0.5, Stufe 3) | 0.375 (zz 0.25, Stufe 4) |
| --- | --- | --- |
| Norwegen | 11.8 → 5.2 | 18.6 → 5.8 |
| Ägäis | 9.1 → 3.9 | 11.7 → 7.6 |
| Indonesien | 7.2 → 3.5 | 12.8 → 5.2 |
| Karibik | 6.3 → 1.5 | 11.7 → 2.5 |
| ganze Erde | 8.6 → 4.2 | 14.0 → 5.0 |

Schaumpixel auf der ganzen Erde: 67 698 → 0 (0.75) und 29 312 → 0 (0.375). Zum Vergleich hat Stufe 2 (1.5 Kunstpixel pro Feld, zz 1), die `coastFar` nicht betrifft, 1.5 bis 3.6 Zacken pro 100. Die weiten Stufen kommen jetzt nahe an diesen Wert.

**Inseln: keine verloren.** Die Erdkarte hat 159 Landstücke (das kleinste mit über 100 Feldern). Alle 159 sind in Runde 12 und in Runde 13 auf beiden Stufen sichtbar. Was in der Maske von Runde 12 als eigenes Stück erscheint und in Runde 13 fehlt (64 Stücke bei 0.75, 97 bei 0.375, fast alle 1–3 Pixel), sind abgetrennte Zacken: Spitzen von Halbinseln und Pixel neben grösseren Inseln, keine eigenen Inseln. Kleine Inseln werden bei 0.375 aber kleiner: Von den 71 Inseln mit höchstens 300 Feldern schrumpfen drei auf die Hälfte oder weniger (114 Felder 15 → 5 Pixel, 117 Felder 18 → 8, 155 Felder 19 → 10). Bei 0.75 verliert keine mehr als 15 %.

Meerengen: Bei 0.75 sind die geprüften alle offen (Bosporus und Dardanellen, Kertsch, Öresund und Belte, Åland, Bab al-Mandab, Hormus, Tyrrhenisches–Ionisches Meer, Weisses Meer–Barentssee). Bei 0.375 sind Ägäis–Marmarameer und Ägäis–Schwarzes Meer (Dardanellen) zu, in Runde 12 waren sie offen.

Bilder:
- `p4b_kueste_zz05.png` (Stufe 3): In Runde 12 läuft die Westküste Norwegens in unregelmässigen Zacken mit weissen Punkten und Splittern. In Runde 13 ist der Rand glatt und in gleichmässigen Stufen von einem Kunstpixel. Kein Schaum. Das Flachwasser ist türkis. Die Fjorde im Süden bleiben offen.
- `p4b_kueste_inseln.png` (Stufe 3): Java, Bali, Lombok, Sumbawa, Flores und Sumba sind alle noch da, ihre Ränder ohne Splitter. Sulawesi behält seine Arme.
- `p4b_kueste_zz025.png` (Stufe 4): Die Kette der Sundainseln bleibt getrennt und vollständig. Die Küste Nordaustraliens ist ruhig. Die weissen Splitter (kleine Seen und Zacken) sind weg.
- `p4b_kueste_zz1.png` (Stufe 2): Links und rechts gleich, siehe unten.

**Nebenbefunde, nicht Teil von Punkt 13 (nach Auftrag kein Grund für «nein»):**
1. **zz 1 (Stufe 2) unverändert, mit gepunktetem Schaum.** Prüfung 1 hatte bei zz 1 «Schaum weg» gemeldet. Das kam aber von der gestreckten Ersatzstufe 3 (`denied`). Jetzt erscheint die richtige Stufe 2. Dort ist Runde 13 Pixel für Pixel gleich wie Runde 12 (Zacken 3.6 / 2.2 / 2.2 / 1.5 pro 100, Schaum gleich). Der weisse Schaum hat dort Lücken (`hash(...) < 0.85`, `src/06h_pixmap.js`, Zeile 2355). Er läuft als unterbrochene helle Linie der Küste entlang, siehe `p4b_kueste_zz1.png`. Die Treppen sind auf dieser Stufe fein (1.5 Kunstpixel pro Feld), aber die Punkte widersprechen dem Verbot «keine gepunkteten Ränder». Vorschlag: Bei Stufe 2 (K ≤ 1.6) den Schaum ohne Lücken zeichnen (ohne die `hash`-Bedingung) oder weglassen wie bei K ≤ 1.01.
2. **Kleine Seen verschwinden weit weg.** `coastFar` schützt kleine Inseln (`c > 0.5 && mx < 0.5`), aber keine kleinen Gewässer. Von den 1 112 Seen der Karte sind bei 0.75 155 kleine Seen (unter 20 Feldern) und einer mit 20–49 Feldern nicht mehr zu sehen. Bei 0.375 sind es 612: 473 unter 20 Feldern, 132 mit 20–49 und 7 mit 50–199. Dazu schliessen sich dort die Dardanellen. Vorschlag: In `coastFar` die Regel spiegeln. Ein Wasserpixel bleibt Wasser, wenn `c < 0.5` und alle acht Nachbarn über 0.5 liegen (Minimum `mn`). Für Meerengen gilt dasselbe, wenn das Wasser auf zwei gegenüberliegenden Seiten weitergeht.

## Verbote (in den geprüften Bildern)
- Keine Glaskuppeln, keine leuchtenden Fenster, keine Emojis, keine Rauten.
- Gepunktete Ränder: weit weg (Stufe 3 und 4) keine mehr. Bei zz 1 (Stufe 2) bleibt der unterbrochene Schaum aus Runde 12, siehe Nebenbefund 1.

## Ergebnis
2 von 2 Punkten ja.
- **Punkt 12 ja:** Grelles Pink und Violett sind weg (HSV-Sättigung > 0.5: 17 → 3 Nationen, je 0.52, gedämpft; Bildpixel 3.2 % → 0 %). Kein Nachbarpaar fällt neu unter ΔE 10 (8 → 8, alle 8 schon in Runde 12 so). Die Paare aus Prüfung 1 sind wieder getrennt (Polen/Litauen 12.8, Deutschland/Belgien 19.3).
- **Punkt 13 ja:** Die Zacken pro 100 Küstenpixel halbieren sich (Erde 8.6 → 4.2 bei zz 0.5, 14.0 → 5.0 bei zz 0.25). Die Küste ist sichtbar glatter, ohne Splitter und ohne Schaum, und keine der 159 Inseln der Karte geht verloren. Offen bleiben als Nebenbefunde der gepunktete Schaum bei zz 1 (unverändert seit Runde 12) und kleine Seen, die weit weg zuwachsen.
