# Plan 12: Gründe zeigen, Orte, die alle wollen, und Länder, die einander brauchen (2.1.2027, nur «Rework»)

## Auftrag (Lenno)
- «Irgendwie finde ich, man checkt nicht, warum es gut oder schlecht läuft, es kommt einfach weniger Geld … das grösste Problem.»
- «Es soll mehr Dinge geben, die sich so ergeben, ich will nicht Knöpfe für Sperren, wie in OpenFront.»
- «Man muss über das Rechtsklick-Menü Krieg erklären, damit das schneller geht mit dem Kapern; ich muss sehen, welche Schiffe, und dann dort Krieg erklären können.»
- «Jeder kann auf dem Weltmarkt, man soll seine Fabrik auch upgraden können, und dann hat vielleicht jemand das zweite in der Runde.»
- Ziel für die Länge einer Partie: 60 bis 70 Minuten. Das Geld insgesamt wird später zusammen angepasst.

Regel für alles Neue: Man sieht es auf der Karte und kann es in einem Satz erklären.

## Schritte
| Schritt | Inhalt | Stand |
| --- | --- | --- |
| 1 | Gründe neben dem Gold, am gekaperten Schiff, nach einem Angriff | gebaut, Szene 400 |
| 2 | Meerengen, grosse Ölfelder, Krieg per Rechtsklick | gebaut, Szene 401 |
| 3 | Bitten, Hilferuf, Verrat | gebaut, Szene 402 |
| 4 | Spitzen-Chipwerk | gebaut, Szene 403 |

Regeln und Zahlen: `welt.md`, die letzten vier Abschnitte. Test: `node test/warum.js`.

## Selbst entschieden
- Keine Koalition als eigene Sache: Ein Hilferuf an alle Verbündeten tut dasselbe und ist ein Klick.
- Die Enge hält, wer allein dort ist. Ein U-Boot hält nichts, man sieht es ja nicht.
- Kriegserklärung in der Karte einer Enge braucht zwei Klicks auf dasselbe Land, damit es nicht aus Versehen passiert.
- Eine angegriffene Nation ruft nur einen Verbündeten, sonst ist nach wenigen Minuten die halbe Welt im Krieg (gemessen, siehe unten).
- Kein Verkauf «exklusiv» als Vertrag: Der Besitzer sagt bei jeder Bitte Ja oder Nein.

## Gemessen
Ganze Partien auf der Erde, nur Nationen (Startwerte 3 und 11):
- **Spitzen-Chipwerk:** zuerst stand das erste erst in Minute 51. Seit Nationen mit grosser Fabrik Chips früher erforschen: das erste in Minute 22 in beiden Partien, das zweite in Minute 32 und 33, danach kaufen andere Länder dort ein. Das passt zu 60 bis 70 Minuten.
- **Meerengen:** in der Regel sind zwei bis vier gehalten, der Besitzer wechselt oft.
- **Öl:** Preis meist 110 bis 130 % des üblichen, gegen Ende bis 180 %; höchstens drei Länder sitzen ganz ohne da. Früh gibt es mehr Kriege um die Felder (Minute 8: 56 statt 25 Länder im Krieg, mit einer alten Partie verglichen), ab Minute 12 etwa gleich viele. An den Hilferufen liegt das nicht, ohne sie ist es gleich.
- **Hilferufe:** zuerst sagte fast niemand Ja, weil fast jedes Land irgendeinen kleinen Krieg hat. Jetzt zählt der eigene Krieg nur, wenn er ernst ist. In Minute 10 sagt etwa jeder sechste Verbündete Ja, ab Minute 15 etwa jeder fünfzehnte; häufigste Gründe: ernster eigener Krieg, kommt nicht hin, Fragender hat jemanden verraten.

## Offen
- Das Geld insgesamt für 60 bis 70 Minuten anpassen (mit Lenno zusammen).
- Verrat zwischen Nationen ist häufig (170 bis 200 Mal in 40 Minuten); ob das so bleiben soll, zeigt das Spielen.
