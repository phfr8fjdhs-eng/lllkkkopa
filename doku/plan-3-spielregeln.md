# Plan 3: Spielregeln (15.12.2026)

Einer von drei Plänen aus dem Playtest vom 14.12.2026 (Übersicht in `plan-1-bedienung.md`). Kommt zuletzt, weil er das Spiel am stärksten ändert. **Ein Schritt, dann spielen, dann der nächste.** Sonst weiss man nicht, welche Änderung etwas kaputt gemacht hat.

Gilt für das Lange Spiel, also auch für die Pixel-Version. Klassisch und «Rohstoffe» bleiben gleich. Jede Zahl steht in `G.LANG`, damit man sie leicht ändern kann. Immer grün: `det.js` (beide Kampfsysteme), `posture.js`, `pingpong.js szene`. Abweichungen in `doku/openfront-abgleich.md`.

## Ziel
Am Anfang breitet man sich aus, um Platz zum Bauen zu haben. Danach soll **Forschen** wichtiger sein als immer mehr Land.

## Schon erledigt
Ping-Pong-Bug (Szene 195): Mit 1000 Truppen fällt kein grosses Reich mehr. Am 15.12. nachgeprüft: 0 von 6 Fällen.

## Schritt 1: Angriffe langsamer
**Heute:** unverändert, `G.PACE.attack` ist 1. Offen aus dem Bug: In ganzen Spielen verlieren grosse Reiche in seltenen Fällen noch 40 % in einer Sekunde, immer gegen grosse Übermacht.
- Eigenes Tempo nur für das Lange Spiel, z. B. `G.LANG.attackPace`, nicht `G.PACE` (das gilt für alle Versionen). Startwert 0.6.
- Neutrales Land darf schneller bleiben als Land von Spielern.
- Dazu eine Obergrenze, welchen Anteil eines grossen Reichs (ab 3000 Feldern) ein Angriff pro Sekunde nehmen kann. Startwert 3 %.

**Fertig, wenn:** in `node test/pingpong.js` kein Reich ab 3000 Feldern mehr 40 % in einer Sekunde verliert. Zahlen vorher und nachher melden.

**Stand 15.12.2026: gebaut** (Szene 203, Einzelheiten in `doku/aenderungen.md`). `G.LANG.attackPace` = 0.6 (gilt für Reiche, auch Bots; neutrales Land gleich), `G.LANG.capFrom` = 3000, `G.LANG.capShare` = 0.03 pro Angriff. Fälle in `pingpong.js`: Grenzland 3 → 0, Feste Grenzen 4 → 2. Die zwei übrigen fallen fast ganz über Kessel (11 492 von 11 817 Feldern), das löst erst Schritt 2. **Jetzt spielen**, dann Schritt 2.

## Schritt 2: Abgeschnittene Gebiete (Kessel)
**Heute:** In «Feste Grenzen» fällt ein abgeschnittenes Stück auf einen Schlag, und zwar an den mit dem grössten Angriff, nicht an den, der es eingekesselt hat. Auf «Grenzland» (Standard) hält es 30 Sekunden.
- Nur wer angrenzt, bekommt das Stück.
- Grosse Stücke fallen nach und nach statt auf einmal.

**Stand 16.12.2026: gebaut** (Szene 212, Einzelheiten in `doku/aenderungen.md`). Fälle in `pingpong.js` 2 → 0. Tempo seit 16.12.2026 (Szene 214): 5 % des Kessels pro Sekunde, höchstens 20 s, bis 200 Felder auf einmal (vorher 3 % des Reichs).

## Schritt 3: Land bringt kaum Truppen
**Heute** (`langMax` in `src/04c_lang.js`, ohne Forschung): Sockel 100K, pro Stadtstufe 300K, dazu vom Land:

| Felder | Truppen vom Land |
| --- | --- |
| 1 000 | 126K |
| 5 000 | 331K |
| 20 000 | 761K |
| 60 000 | 1.47 Mio. |

- Anteil des Landes auf etwa ein Viertel senken (`tileK` 1000 → 250). Den Sockel so anheben, dass der Start gleich schnell bleibt.
- Prüfen, ob auch das Nachwachsen der Truppen zu stark am Land hängt.
- Eine 40-Minuten-Runde vorher und nachher vergleichen (`test/sim.js`): Truppen, Land und Städte der grössten fünf.

**Seit 25.12.2026 zählt Land gar nicht mehr (Szene 287).** Stand 16.12.2026: gebaut (Szene 213, Einzelheiten in `doku/aenderungen.md`). `G.LANG.tileK` 1000 → 250, Sockel `G.LANG.troopBase` 50 000 → 150 000 (gleiches Limit wie vorher bei etwa 3500 Feldern). Nachwachsen hängt nur über das Limit am Land. Befund (Europa, 3 Spiele à 40 min): Bis Minute 20 leben mehr Nationen. Das Ende bleibt: Eine Nation nimmt bis Minute 30 bis 40 fast ganz Europa, ihr Limit kommt jetzt fast nur aus eroberten Städten. **Jetzt spielen**, dann Schritt 4.

## Schritt 4: Andere Spieler erst nach Forschung angreifen
**Heute:** gibt es nicht, `attack` prüft nur Schutzzeit und Bündnis.
- Bis die **erste Forschung fertig** ist (egal welche), kann man nur neutrales Land und Bots angreifen, keine Spieler und Nationen. Das gilt auch für Boote, Stösse und Bomben.
- Wer angegriffen wird, darf gegen diesen Angreifer immer zurückschlagen.
- Im Spiel klar anzeigen: «Gesperrt: zuerst eine Uni bauen und etwas erforschen», mit Knopf zum Forschungsbaum. Dazu eine Meldung, sobald es offen ist.
- **Achtung Nationen:** Sie forschen nicht mit Unis, sondern bekommen die Schritte einer Stufe von selbst. Sie wären also sofort frei. Sie brauchen eine eigene Regel: frei, sobald sie eine Stadt auf Stufe 5 haben.
- **Zuerst messen,** wann ein normaler Spieler die erste Forschung hat (Stadt Stufe 5, dann 1 Mio. Gold für die Uni, dann 80 Punkte). Ziel: Minute 6 bis 8. Dauert es länger, den Preis der ersten Uni senken.
- Mit der Option «Alle Forschung» ist nichts gesperrt.

**Stand 16.12.2026: gebaut** (Szene 217, Einzelheiten in `doku/aenderungen.md`).
- **Gemessen vorher** (Testspieler, der nur auf die Forschung hinarbeitet, Erde): bis Minute 6 verdient er 1,1 bis 1,5 Mio. Gold. Stufe 5 plus Uni (3,75 Mio.) schafft er in keinem von 4 Spielen innert 16 Minuten.
- **Entscheid:** Nur die erste Uni geht schon ab Stadtstufe 3 (`G.LANG.firstUniLevel`) und kostet 250 000 (`firstUniCost`). Weitere wie bisher.
- **Nachher:** erste Forschung nach 7,3 / 8,1 / 8,7 / 9,8 / 10,2 / 10,2 Minuten. Wer früh viel Land oder eine Stadt erobert, nach 2,1 Minuten. Ohne Wachstum bringt das Land nur etwa 90 000 Gold pro Minute; die 250 000 für die Uni kosten fast 3 Minuten. Mit einer Gratis-Uni wären es 4,7 bis 7,6 Minuten (gemessen, nicht gebaut). Entscheid 16.12.2026: Die erste Uni bleibt bei 250 000, nicht gratis. Seit jede Uni gleich schnell forscht (Szene 220), kommt die erste etwa 15 Sekunden später.
- **Nationen** bauen viele kleine Städte und bauen keine aus; eine Stadt auf Stufe 5 hatte nach 20 Minuten keine. Darum frei ab 3 Stadtstufen zusammen (`G.LANG.warCity`), spätestens nach 8 Minuten (`warAt`). Gemessen in Europa: frei zwischen Minute 3,5 und 8.
- **Dazu**, ein Wunsch aus dem Gespräch: eine Warteschlange für die Forschung (Szene 218).
- **Jetzt spielen.**

## Schritt 5: Luftabwehr näher an Gebäuden (Entscheid offen)
Im Gespräch war das zuerst ein Wunsch: Die Luftabwehr soll vom Abstand zu anderen Gebäuden ausgenommen sein, weil es mit einem kleinen Land mühsam ist. Am Schluss hiess es, der Abstand könne bleiben. **Ohne neuen Entscheid nichts ändern.**

## Bleibt, wie es ist
- Verteidigungsposten gehen bei einer Übernahme kaputt.
- Der Abstand zwischen Gebäuden.
- Die Luftabwehr startet mit kleinem Kreis und wächst mit Stufe und Forschung.

## Andere offene Wünsche (nicht Teil dieser drei Pläne)
- Links zu Discord, YouTube, Instagram und TikTok, Seite für Modding, Steam-Version: Zweig `plan-zukunft`, `doku/plan-zukunft.md`.
- Forschung mit Punkten statt Unis: `doku/forschung-entwurf.md`.
- Levels 12 bis 21: `doku/feldzug.md`.
- Alte Pull Requests #43 und #45: prüfen, ob sie noch etwas enthalten, sonst schliessen.
