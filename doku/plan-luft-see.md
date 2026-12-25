# Plan: Luft und See (Lennos Ideen vom 26.12.2026)
Aufgeschrieben, noch nicht gebaut. Schon gebaut sind Abfangjäger gegen Bomber und Schiffe, die einem Schiff folgen (`doku/langes-spiel.md`, Szene 261).

## Leitgedanke
- **Lokaler Krieg:** Kurzstreckenraketen hinter die Front. Sie schwächen Städte, töten Truppen, schalten eine Flugabwehr aus. Sie werden oft abgewehrt und machen keinen riesigen Schaden. Das gefällt so und bleibt.
- **Krieg zwischen Grossmächten:** Sie liegen selten nebeneinander. Man fährt mit einem Flugzeugträger hin und braucht Flugzeuge mit Reichweite. Interkontinentalraketen kommen erst spät.
- **Alles Teure soll man beschützen wollen.** Heute ist es viel zu billig.

## Was dazukommt
1. **Flugzeuge kaufen und platzieren.** Forschen, dann das Modell kaufen, dann hat man genau eines davon. Man stellt es auf einen Flugplatz oder Träger. Wird es abgeschossen, ist es weg und das Geld auch. Modelle zum Aufsteigen: Bomber, Nighthawk, B-21.
2. **Bomber aus der Entfernung.** Moderne Bomber lösen die Waffe vor dem Ziel aus und müssen nicht über das Land fliegen. Teurer als der einfache Bomber.
3. **Flugabwehr schiesst auf Bomber,** die über das Land fliegen. Heute tut sie das nicht (`samCan` in `src/04c_lang.js`). Erst zusammen mit Punkt 2, sonst kommt kein Bomber mehr durch.
4. **Was im Hafen liegt, geht mit dem Hafen kaputt.** Darum muss man ihn schützen.
5. **Kampfflugzeuge,** die nahe heranfliegen und Bomben auf Häfen und Ähnliches werfen.
6. **Preise:** Forschung kostet, Waffen und Flugzeuge werden viel teurer. Zuerst messen, siehe `plan-4-wirtschaft.md`.
7. **Forschungsbaum mit Stufen,** Interkontinentalraketen ganz hinten. Zusammen mit `forschung-entwurf.md`.

## Vorschlag für die Schiffe (27.12.2026, nicht gebaut)
- **Zerstörer mit Raketen:** eine Forschung in der Marine. Danach schiesst er wie das Schlachtschiff einzelne Raketen, schwächer und seltener, mit etwas mehr Reichweite als sein Geschütz.
- **Bordkanone mit Wirkung:** Heute sieht man sie nur. Sie könnte nahe Boote schneller versenken und mit etwas Glück eine Schiffsrakete abschiessen. Reichweite kurz, etwa sechs Schiffslängen.
- **Vorrat:** Raketen an Bord sind begrenzt, im Hafen wird nachgeladen. Dann muss ein Verband zurück, und Häfen werden wichtiger.

## Vorschlag für die Reihenfolge
4 (klein, sofort spürbar), 1 (Grundlage für alles Weitere), 2 und 3 zusammen, 5, dann 6 und 7.

## Offen, muss Lenno entscheiden
- Was heisst «im Hafen gelagert»: nur Schiffe, die gerade angelegt haben, oder ein eigenes Lager?
- Geht ein Flugzeug auch kaputt, wenn sein Flugplatz oder Träger fällt?
- Wie viele Flugzeuge passen auf einen Flugplatz und einen Träger, nach Stufe?
