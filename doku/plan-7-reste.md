# Plan 7: Offene Reste aufräumen

Einer von drei Plänen vom 17.12.2026 (Übersicht in `plan-5-playtest-16-12.md`). Kleine Punkte aus den älteren Plänen, die noch offen sind. Ändert keine Spielzahlen in `G.LANG`, kann darum neben Plan 5 laufen. Jeder Punkt ein eigener Commit.

## Stand der älteren Pläne (17.12.2026)
| Plan | Stand |
| --- | --- |
| `plan-1-bedienung.md` | fertig (Szenen 206 bis 211, 215) |
| `plan-2-sicht.md` | Schritt 1 bis 4 fertig (Szenen 197 bis 202). Schritt 5 (Test auf dem iPhone) macht Blackout selbst |
| `plan-3-spielregeln.md` | Schritt 1 bis 4 fertig. Schritt 5 (Luftabwehr näher an Gebäuden) wartet auf einen Entscheid |
| `plan-4-wirtschaft.md` | Schritt 1 und 2 fertig, Schritt 3 ist jetzt `plan-6-endspiel.md` |
| `plan-playtest-14-12.md` | erledigt, aufgeteilt in Plan 1 bis 3 |
| `plan-zukunft.md` | nichts gebaut, mehrere Punkte brauchen Angaben von Blackout |

## Punkt 1: Veraltete Zahlen in alten Szenen
Szenentexte nennen Zahlen, die nicht mehr stimmen, zum Beispiel Szene 230 «Grundeinkommen 1 500 pro Sekunde» (nach Plan 5: 2 250). Nur in alten Szenen, deren Text als heutiger Stand gelesen wird:
- Alle Texte in `G.NEUES` nach Zahlen absuchen, die aus `G.LANG`, `G.COMBAT` oder anderen Konstanten kommen, und mit den heutigen Werten vergleichen.
- Liste an Blackout: Szene, alter Wert, heutiger Wert. Vorschlag: den Text nicht umschreiben, sondern einen kurzen Zusatz «(heute: 2 250)» anhängen, damit man sieht, was damals galt. Erst nach OK ändern.
- Erst nach Plan 5, Schritt 1, weil sich dort Zahlen ändern.

## Punkt 2: Alte Pull Requests #43 und #45
Mit `gh api repos/phfr8fjdhs-eng/lllkkkopa/pulls/43` (und `/45`) nachsehen: Was ist drin, was davon ist schon auf `main`? Ein Satz pro PR an Blackout, mit Vorschlag «schliessen» oder «Teil X übernehmen». Nichts schliessen ohne OK.

## Punkt 3: Alte Zweige
Liste der Zweige, die ganz in `main` enthalten sind (`gh api repos/.../compare/main...ZWEIG`, `ahead_by` = 0), und der Zweige mit Arbeit, die nicht auf `main` ist (mit einem Satz, was drin ist). Löschen geht aus der Sitzung nicht: den fertigen Befehl `git push origin --delete ...` für Blackout zum Kopieren hinschreiben. Zweige, an denen gerade jemand arbeitet (letzter Commit heute), nicht in die Liste.

## Punkt 4: Plan 3, Schritt 5 zum Entscheid vorlegen
Luftabwehr vom Abstand zu anderen Gebäuden ausnehmen: zwei Bilder (kleines Land mit und ohne Ausnahme) und ein Satz, was es spielerisch ändert. Blackout entscheidet. Ohne Entscheid nichts bauen.

## Punkt 5: Was aus `plan-zukunft.md` jetzt geht
Für jeden Punkt dort ein Satz: Was fehlt, damit man anfangen kann (zum Beispiel bei den Links: die vier Adressen)? Fragen gesammelt in einer Nachricht an Blackout. Nichts davon bauen, bis er antwortet.

## Punkt 6: Doku-Übersicht
`CLAUDE.md`, Tabelle «Welche Datei in `doku/`»: erledigte Pläne als erledigt kennzeichnen, damit eine neue Sitzung nicht alte Pläne abarbeitet.

## Startnachricht (zum Kopieren)
```
Lies CLAUDE.md und doku/plan-7-reste.md (Zweig plaene-17-12, mit git fetch holen). Mach Punkt 2, 3, 5 und 6 gleich, Punkt 1 erst, wenn Plan 5 Schritt 1 auf main ist, Punkt 4 mit Bildern. Ändere keine Zahlen in G.LANG. Schick mir am Schluss eine Nachricht mit allen Fragen, je mit deinem Vorschlag. Eigener Zweig, nicht auf main pushen, bis ich es sage.
```
