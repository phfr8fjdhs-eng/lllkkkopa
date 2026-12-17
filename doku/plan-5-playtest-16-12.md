# Plan 5: Playtest vom 16.12.2026 (Langes Spiel, Pixel-Version)

Einer von drei Plänen vom 17.12.2026: **5 Playtest 16.12.**, 6 Atomwaffen ins Endspiel (`plan-6-endspiel.md`), 7 offene Reste (`plan-7-reste.md`). Reihenfolge 5, 6, 7. Plan 5 und 6 ändern beide Zahlen in `G.LANG`: nicht gleichzeitig in zwei Sitzungen.

Regeln: `CLAUDE.md`. Jeder Schritt ein eigener Commit, Szene in «Änderungen», Eintrag in `doku/aenderungen.md`. Nach `main` erst nach OK von Blackout. Vor jedem Commit `git fetch` und den neuen `main` holen, es arbeiten andere Sitzungen mit.

## Was Blackout gesagt hat (gesprochen, zusammengefasst)
1. Über der Stadt fehlt die Stufe. «Bei der Stadt sieht man es nicht, bei allem anderen schon», weit weg. Nah in der Pixel-Version sieht man sie gar nicht richtig. Dazu am Anfang: «Häfen, Flughäfen und so, ausser Raketensilos, alles, wo man übernehmen muss. Vielleicht ist es ja nur die Stadt.»
2. Man macht zu wenig Gold, weniger als im echten Spiel (OpenFront). «Man sollte überall ein bisschen mehr Geld machen.»
3. Der Ablauf: Zuerst ist man klein und für sich und schaut, dass man forschen kann. Dann nimmt man wieder Sachen ein. «Das war ein bisschen lame.»
4. Wie viele Truppen man beim Angriff verliert, ist okay.
5. Wer einen Raum verlässt oder hinausfliegt, soll wieder beitreten können.
6. Man soll mehr Gold verlieren, wenn man einen anderen angreift.

## Schon gebaut, nicht auf `main`: Zweig `playtest-gold-stufe` (Commit 625328e)
Punkte 1, 2, 5 und 6 als erste Fassung, Szenen 234 und 235, Einzelheiten in `doku/aenderungen.md` auf dem Zweig:
- Stadt zeigt ihre Stufe in der Pixel-Version immer (`pixTag` in `drawStructuresPix`), der Landesname rückt darüber (`pixNameLift`, `p.nmLiftU`). Andere Gebäude nah weiter nur unter der Maus.
- `G.LANG.gold` 1.5 → 2.25, `cityGold` 3 → 4.5, `fabGold` 4 → 6 (+50 %).
- `warGold` 5 → 8, `warBot` 0.5 → 0.3.
- Spieler-Kennung in `localStorage` statt `sessionStorage` (`myId`), Startseite bietet den Raum wieder an (`quitGame`, `mpGone`), schneller nachholen (`mpRate` bis 25×).
- `schnell.js` war grün. **Nicht geprüft:** kein Bild, kein Test im Browser, kein Spiel zu zweit.

## Schritt 1: Zweig auf den neuen `main` bringen
- `playtest-gold-stufe` mit dem aktuellen `main` zusammenführen. Sind die Szenennummern 234 oder 235 inzwischen vergeben, neue Nummern geben (auch in `test/neu.js` und `doku/neuheiten.md`).
- Hat eine andere Sitzung inzwischen dieselben Zahlen in `G.LANG` geändert (`gold`, `cityGold`, `fabGold`, `warGold`, `warBot`), nicht einfach überschreiben: beide Stände in einem Satz an Blackout melden und fragen.
- `build/` und `docs/` neu bauen, nicht von Hand mischen. `schnell.js`, `neu.js`, `lang.js`, `det.js lang`.

**Fertig, wenn:** der Zweig ohne Konflikt auf `main` passt und alles grün ist. Noch nicht pushen, zuerst Schritt 2 und 3.

## Schritt 2: Stufen-Anzeige mit Bild prüfen, alle Gebäude
Blackouts Satz «alles, wo man übernehmen muss» ist nicht ganz klar. Darum zuerst nachsehen, nicht raten:
- Bilder der Pixel-Version auf der Erde, Langes Spiel, weit, mittel und nah (`test/pixshot.js`), am PC (1920 × 1080) und auf dem Handy (430 × 932). Darauf je eine eigene und eine fremde Stadt, Hafen, Flugplatz, Fabrik, Verteidigungsposten, Flugabwehr, Radar, Silo, alle über Stufe 1.
- Tabelle: Gebäude × Zoomstufe, «Stufe sichtbar ja/nein», dazu ob der Landesname oder ein anderes Gebäude die Zahl zudeckt.
- Ziel: Jedes Gebäude, das man übernehmen kann (alle ausser dem Silo), zeigt seine Stufe auf jeder Zoomstufe so wie die Stadt, sobald es über Stufe 1 ist. Weit weg dürfen niedrige Stufen weiter wegfallen (`levelSeenAt`), aber dann bei allen gleich, auch bei der Stadt. Wenn nah alle Zahlen zu unruhig werden: Bild an Blackout, er entscheidet zwischen «alle immer» und «nur Städte immer, Rest unter der Maus».
- Die Stufe steht über dem Bild, nicht im Bild, und der Name des Landes steht nie darauf.

**Fertig, wenn:** auf allen Bildern jede Stufe lesbar ist und nichts sie zudeckt. Bilder an Blackout schicken (Pfeile auf die Zahlen).

## Schritt 3: Wieder beitreten im Browser testen
Mit zwei Browserfenstern (Playwright, zwei getrennte Kontexte), Gastgeber und Gast im selben Raum, Pixel-Version, Erde.
1. Gast schliesst das Fenster nach 2 Minuten und öffnet den Raum-Link nach 1 Minute im selben Kontext wieder: Er ist wieder derselbe Spieler, hat sein Land, holt auf, die Prüfsummen bleiben gleich (keine Meldung «Spielstände weichen ab»).
2. Gast drückt «Spiel verlassen», die Startseite bietet «Beitreten» an, das klappt.
3. Gast verliert die Verbindung 30 Sekunden (Netz im Kontext aus und wieder an): Er läuft weiter, ohne neu beizutreten.
4. Wie lange das Nachholen nach 5, 15 und 30 Minuten Spiel dauert. Ziel: unter 30 Sekunden nach 30 Minuten. Ruckelt der Gastgeber dabei (er schickt alle Züge nochmals)?
5. Gastgeber lädt neu: Was passiert heute? Erwartet: Das Spiel ist weg, weil nur der Gastgeber die Züge hat. Dann mindestens eine klare Meldung beim Gast («Der Gastgeber hat das Spiel verlassen») statt Stillstand. Gastgeber wieder herstellen nur als Vorschlag an Blackout, nicht bauen.

**Offen (braucht Blackout):** Beitreten von einem anderen Gerät (zum Beispiel PC statt Handy) geht nicht, weil die Kennung am Gerät hängt. Soll man im Raum einen freien Platz eines Spielers übernehmen können, der weg ist (Knopf «Als Matzko weiterspielen»)? Erst nach Antwort bauen.

**Fertig, wenn:** Fälle 1 bis 4 klappen, Fall 5 eine Meldung gibt, und `doku/mehrspieler.md` beschreibt, wie man wieder beitritt.

## Schritt 4: Der Anfang ist zu lahm
Nicht gleich Zahlen drehen, zuerst messen, was ein Spieler in den ersten 15 Minuten tun kann.
- Testspieler auf der Erde wie ein echter Spieler (Ausbreiten, Stadt bauen, erste Uni, Fabrik, Hafen), mit dem neuen Gold aus Schritt 1. Pro Minute: Gold, Einkommen, was er gekauft hat, wie lange er auf Gold gewartet hat, wann er wieder angreift. Drei Startwerte.
- Dasselbe mit den Zahlen von OpenFront (`doku/openfront-abgleich.md`, Quellcode): Gold nach 5, 10 und 15 Minuten. Blackout sagt, dort macht man mehr.
- Die «lahme» Phase finden: zwischen Ende des Ausbreitens und erstem Krieg. Wie lange ist sie, und was kann man in ihr tun?
- Höchstens drei Vorschläge an Blackout, zum Beispiel: Einkommen am Anfang höher und später normal; etwas Sinnvolles für die Wartezeit (eigene Inseln, Handel, Bauaufträge); Nationen greifen etwas früher an. Er wählt, erst dann bauen. Andere Spiele nachschauen, wie sie diese Phase füllen (OpenFront, Civilization, Hearts of Iron, Rise of Nations), und es im Vorschlag nennen.

**Fertig, wenn:** die Messung in diesem Plan steht und Blackout einen Vorschlag gewählt hat. Bauen als eigener Schritt 4b.

## Schritt 5: Krieg teurer, Nationen noch dabei?
Mit `warGold` 8 zahlen auch die Nationen mehr. Messen (Weltkarte, nur Nationen, 3 Startwerte, wie in `plan-4-wirtschaft.md`): Greifen sie noch an, wie lange dauert eine Runde, wie viel Gold geht in Kriege? Runde soll nicht länger als 60 Minuten werden. Ändert sich viel: Zahlen an Blackout, nicht selbst nachregeln.

## Startnachricht (zum Kopieren)
```
Lies CLAUDE.md und doku/plan-5-playtest-16-12.md (Zweig plaene-17-12, mit git fetch holen). Arbeite Plan 5 Schritt für Schritt ab, ein Commit pro Schritt, auf einem eigenen Zweig. Beginne mit Schritt 1 (Zweig playtest-gold-stufe auf den neuen main bringen). Bei Schritt 2 und 3 schick mir Bilder, bei Schritt 4 zuerst die Messung und höchstens drei Vorschläge, dann warten, bis ich wähle. Nicht auf main pushen, bis ich es sage.
```
