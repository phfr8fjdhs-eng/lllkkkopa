# Plan 6: Atomwaffen ins Endspiel (Langes Spiel)

Einer von drei Plänen vom 17.12.2026 (Übersicht in `plan-5-playtest-16-12.md`). Erst nach Plan 5, Schritt 4 und 5: Man muss wissen, wie lang eine Runde jetzt dauert und wie viel Gold man spät hat. Das ist Schritt 3 aus `plan-4-wirtschaft.md`; Schritt 1 und 2 von Plan 4 sind gebaut (Szenen 226 bis 233).

Regeln: `CLAUDE.md`. Jeder Schritt ein eigener Commit, Szene in «Änderungen». Nach `main` erst nach OK von Blackout.

## Zuerst entscheiden (Blackout)
Aus `plan-4-wirtschaft.md`, «Zu entscheiden». Punkt 1 bis 3 sind durch das Gebaute erledigt (der laufende Angriff kostet, Bots billiger, Nationen warten am Anfang). Offen ist nur:
- **Preis der Atombombe:** nach Einkommen (Vorschlag: so viel, wie das reichste Land in drei Minuten verdient, mindestens die heutigen 6 Mio.) oder einfach fest teurer (zum Beispiel 15 Mio.)?
- **Folgen eines Abwurfs:** Wer eine wirft, wird für alle zum Feind (Beziehung stark ins Minus, Bündnisse können brechen). Ja oder nein?
- **Unterhalt:** Kostet ein geladenes Silo Gold pro Minute? Ja oder nein?

Ohne Antworten nur Schritt 1 machen.

## Schritt 1: Messen, wie es heute ist
- Weltkarte und Erde, nur Nationen, 3 Startwerte, mit den Zahlen von `main` nach Plan 5: Wann fällt die erste Atombombe, die erste Wasserstoffbombe, wie viele gibt es pro Runde, wer wirft sie (der Stärkste oder der Verlierer)? Wie viel Gold hat das reichste Land bei Minute 30, 45 und 60?
- Ergebnis als Tabelle in diesen Plan, mit einem Satz, was auffällt.

## Schritt 2: Preis
Nach Blackouts Wahl. Bei «nach Einkommen»: Preis pro Spieler gleich für alle (das reichste Land zählt), in der Simulation berechnet (`G.M`, kein `Math`), im Baumenü und in der Bauleiste sichtbar, mit einem Satz, warum er steigt. Gilt auch für Wasserstoffbombe und MIRV im selben Verhältnis wie heute.

## Schritt 3: Folgen und Unterhalt
Nach Blackouts Wahl. Folgen über die Beziehungen der Nationen (`relation`) und die Bündnisse. Im Spiel eine klare Meldung, was passiert ist («Alle Länder sind jetzt gegen Varnholm»). Unterhalt in der Karte «Gold pro Minute» als eigene Zeile.

## Schritt 4: Billigere Waffen wichtiger
U-Boote, Bomber und Marschflugkörper sollen vor den Atombomben zählen. Messen, wie oft die Nationen sie heute einsetzen (`krieg`-Messung, wie in Plan 4). Wenn kaum: höchstens drei Vorschläge an Blackout.

**Fertig, wenn:** eine Runde auf der Weltkarte 45 bis 60 Minuten dauert, Atombomben erst gegen Ende fallen, und `det.js lang`, `lang.js`, `neu.js` grün sind.

## Startnachricht (zum Kopieren)
```
Lies CLAUDE.md und doku/plan-6-endspiel.md (Zweig plaene-17-12, mit git fetch holen). Beginne erst, wenn Plan 5 Schritt 4 und 5 auf main sind; sonst sag es mir und hör auf. Mach Schritt 1 (messen) und frag mich dann die drei Fragen aus «Zuerst entscheiden», je mit deinem Vorschlag. Eigener Zweig, nicht auf main pushen, bis ich es sage.
```
