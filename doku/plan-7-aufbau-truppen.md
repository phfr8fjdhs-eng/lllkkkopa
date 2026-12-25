# Plan 7: Erst aufbauen, dann Krieg; Truppen, die man versteht (Langes Spiel)

Stand 26.12.2026, aus dem Gespräch mit Blackout. **Nichts davon ist gebaut.** Zahlen gemessen auf dem Zweig `claude/kein-stillstand`.

## Was Blackout will
1. Am Anfang hat man sein Land, baut Städte, forscht, baut Kampfjets. Es soll nie das Bedürfnis geben, sich auszubreiten. Später zeigt sich, wie gut die Vorbereitung war, und man greift gezielt an.
2. Man soll verstehen, woher Truppen kommen. «Dänemark hatte viel zu viele Truppen und keiner wusste wieso, der hatte nicht mal viele Städte.»
3. Städte werden schnell teuer. Danach will man nur noch andere einnehmen statt selber bauen.

## Gemessen
**Dänemark** (Karte Europa, Startwert 7, Minute 5): 1732 Felder, 2 Stadtstufen, 41 300 Truppen, Limit 41 400. Davon Sockel 22 500 (54 %), Forschung 6600 (16 %, Nationen bekommen sie gratis), Städte 9000 (22 %), Land 3300 (8 %). 70 % kommen also von nichts, was man auf der Karte sieht.

**Städte bringen fast kein Gold:** 1800 pro Minute und Stufe, das Grundeinkommen ist 90 000. Eine Stadt der Stufe 1 ist nach 69 Minuten bezahlt, Fabrik mit Stadt nach 1 Minute, Hafen 3 mit fernem Partner nach 1,4 (`test/lohnt.js`, 5 Minuten, ein Startwert).

**Krieg ist heute früh billig und spät teuer** (`warRamp` 3, `rampFrom` 8 min, `rampSpan` 16 min). Das ist das Gegenteil von Wunsch 1.

## Vorsicht
- `claude/zuschauen-alles` hebt den Sockel `troopBase` von 150 000 auf 200 000 und nimmt das Land heraus. Für kleine Länder wie Dänemark wird das Limit dadurch noch höher (Nationen: Sockel 30 000 statt 22 500). Vor dem Zusammenführen mit Schritt 1 abstimmen.
- `claude/festive-newton-ucdtri` (`plan-6-wirtschaft.md`, Schritt 2) legt neue Preise und Einkommen fest. Schritt 2 hier nur dort machen, nicht doppelt.

## Schritte
1. **Truppen verständlich.** Nationen: Sockel 10 000 (angezeigt) statt 22 500, kein Truppenbonus für geschenkte Forschung. Stadtstufe bleibt 6000. In der Karte eines Landes eine Zeile «Truppen: Grundstock, Städte, Forschung». Messen: Leben kleine Nationen nach 10 Minuten noch (Europa und Erde, 3 Startwerte, vorher und nachher)?
2. **Städte lohnen sich:** Gold pro Stadtstufe rauf (Vorschlag 20 000 pro Minute, dann ist Stufe 1 nach 6 Minuten bezahlt), Bahn dafür weniger. Zusammen mit Plan 6 Schritt 2.
3. **Aufbauphase:** Die ersten 12 Minuten greifen Nationen keine Spieler an, und Angriffe auf Länder kosten in dieser Zeit das Dreifache. Danach wird Krieg nicht mehr teurer mit der Zeit (`warRamp` 0). Freies Land und Bots bleiben offen. Messen: wann fällt die erste Nation, wie lang dauert die Partie?
4. **Vorbereitung zahlt sich aus:** nichts Neues bauen, bevor 1 bis 3 gespielt sind. Danach prüfen, ob Flugplatz, Radar und Forschung im ersten Krieg wirklich zählen.

## Startnachricht (zum Kopieren)
```
Lies CLAUDE.md und doku/plan-7-aufbau-truppen.md (Zweig claude/kein-stillstand, mit git fetch holen). Mach zuerst nur Schritt 1, miss vorher und nachher, und schick mir die Tabelle. Schritt 2 nur zusammen mit Plan 6 auf claude/festive-newton-ucdtri. Schritt 3 erst, wenn ich Schritt 1 gespielt habe. Eigener Zweig, nicht auf main pushen, bis ich es sage.
```
