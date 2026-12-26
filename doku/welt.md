# «Rework»: Wirtschaft und Krieg (`src/04d_welt.js`)

Stand 26.12.2026. Gilt nur in der Pixel-Version mit dem Schalter «Rework» (`game.eco`). Ohne den Schalter läuft nichts davon, und in der Version «Rohstoffe» auch nicht. Alle Zahlen stehen in `G.WELT` (kurz `W_`), die der Nationen in `G.AI_WELT` (`src/05c_weltai.js`), das Fenster in `src/07e_welt.js`. Grundlage: `plan-6-wirtschaft.md`; was anders wurde, steht am Schluss.

## Die Idee
1. Der Start ist langsam, aber es gibt immer etwas zu bauen. Danach geht es immer schneller.
2. Städte, Fabriken und Häfen machen reich, nicht das blosse Land. So holt auch ein kleines Reich auf.
3. Gute Gebiete lohnen sich zu erobern: Öl, Stahl und Elektronik braucht jeder.
4. Kleine Angriffe bringen nichts. Ein richtiger Krieg hat ein Ende.
5. Nationen zahlen dieselben Preise wie du.

## Geld
Jede Stufe einer Stadt, einer Fabrik oder eines Hafens zählt gleich. Der Preis der nächsten Stufe, mit $n$ eigenen Stufen und $L$ Prozent der Welt:

$$P = 220\,000\cdot\left(1+\frac{n}{4+6{,}5\sqrt{L}}\right)$$

| Was | Pro Stufe und Minute | Dazu |
| --- | --- | --- |
| Grundeinkommen | 150K für jedes Reich | |
| Stadt | 100K | Platz für Truppen |
| Fabrik | 120K, in einem Gebiet das 1,6- bis 2-Fache | Verkauft mit Zügen; ohne Station in Reichweite nur die Hälfte |
| Hafen | 130K, je weiter der Weg, desto mehr | Kriegsschiffe können die Schiffe kapern |
| Flugplatz | 60K | Frachtflüge; der Preis ist eine eigene Leiter |

- Züge, Schiffe und Frachtflugzeuge tragen, was sich im Gebäude angesammelt hat (`ecoLoad`). Mehr Fahrten bringen also nicht mehr Geld, aber ein gekapertes Schiff kostet eine ganze Ladung.
- **Eroberte Gebäude** behalten ein Drittel ihrer Stufen und stehen 3 Minuten still.
- **Land** gibt nur noch 35 % des alten Platzes für Truppen. Eine Stadtstufe gibt 90 000, eine Fabrikstufe in einem Nahrungsgebiet 40 000.

## Gebiete und Güter
Auf der ganzen Erde liegen Gebiete (`map.sites`, aus den echten Vorkommen der Länder; auf anderen Karten zufällig, immer gleich pro Karte). Jedes hat ein Gut und 1 bis 3 Sterne. Eine Fabrik im Kreis arbeitet an diesem Gut. Voll zählen 5 Fabrikstufen pro Stern, weitere halb.

| Gut | Wofür |
| --- | --- |
| Öl | Schiffe, Panzer und Flugzeuge verbrauchen es. Ohne Öl und ohne Gold bleiben Flugzeuge und Panzer stehen, Schiffe fahren halb so schnell |
| Stahl | 35 % des Preises von Schiffen und Panzern |
| Elektronik | 35 % des Preises von Flugzeugen, Raketen und Abwehr |
| Nahrung | Platz für Truppen und etwas Geld |
| Luxus | 15 % mehr Geld |

- **Lager:** Öl, Stahl und Elektronik gehen ins Lager. Was nicht hineinpasst, wird zu 80 % des Weltpreises verkauft. Was fehlt, wird von selbst zu 125 % gekauft.
- **Weltpreis** (`ecoMarket`, alle 10 s): steigt, wenn mehr gebraucht als gemacht wird, zwischen 0,6 und 2,5. Auch die Städte der Welt brauchen jedes Gut ein wenig (`civil`).
- **Vertrag** (`makeDeal`): Zwei Reiche handeln ein Gut direkt zum Weltpreis, ohne Auf- und Abschlag. Er läuft 10 Minuten und verlängert sich von selbst. Bei Krieg oder Embargo platzt er. Nationen fragen von sich aus an.

## Krieg
- **Kosten:** $0{,}6\cdot\text{Einkommen}\cdot\dfrac{\text{Truppen im Angriff}}{\text{Platz für Truppen}}$ pro Minute, gegen Bots die Hälfte.
- **Heimatabwehr** (`guardOf`): Hat der Verteidiger mehr als 5-mal so viele Truppen wie alle Angriffe auf ihn zusammen, schmilzt der Angriff: 5 % pro Sekunde für jedes Mal darüber. Ein einzelner kleiner Mitläufer schmilzt ab dem 10-Fachen. Es gibt keinen Alarm, nur eine Zeile. Beim Zielen steht, wie viele Truppen es mindestens braucht.
- **Kriegswille** (`ecoWill`, 0 bis 100): sinkt mit verlorenem Land (bis 90), verlorenen Stadtstufen (bis 30) und der gefallenen Hauptstadt (15). Je tiefer, desto schwächer die Verteidigung. Bei 0 kapituliert eine Nation, und ihr Land geht an das Reich, das am meisten von ihr erobert hat. Ein Mensch kapituliert nie. Nach 2 Minuten ohne Angriff ist der Wille wieder voll.
- **Panzer** (`buyTanks`, 1,2 Mio, 3 Plätze pro Fabrikstufe): fahren bei Angriffen von selbst mit, einer für 60 000 Truppen. Voll begleitet: 35 % weniger Verluste, 40 % schneller. Sie helfen auch in der Verteidigung und gehen im Kampf kaputt.
- **Luftherrschaft:** Wer mehr Jäger in Reichweite der Front hat, verliert bis zu 25 % weniger und ist bis zu 20 % schneller.

Woher das kommt: In echten Kriegen entscheiden vor allem die Kräfte im Verhältnis zum Gegner, dazu Nachschub, Hauptstadt und Wille (Quellen unten).

## Luft
- **Flugzeuge kaufen** (`buyPlane`): Jäger 1,5 Mio, Bomber 3, Tarnbomber 15, Aufklärer 0,6. Zwei Plätze pro Flugplatzstufe, vier auf einem Träger. Verlegen, zum halben Preis verkaufen oder einem Verbündeten schenken. Ein Einsatz kostet nur noch Öl.
- **Langsamer, weniger weit** (von Lenno erlaubt): Reichweite `airR` 330, Tempo siehe `speed`. Ein Jäger braucht 3 Sekunden bis zum Abheben, dafür trifft seine Rakete auf 18 Felder (`aam`, vorher 5).
- **Flugabwehr:** holt jeden Marschflugkörper herunter, der durch ihren Kreis fliegt, solange sie Schüsse hat: 4 pro Stufe, nachladen 6 Sekunden. Dazu Bomber, Aufklärer und Kurzstreckenraketen. Tarnbomber sieht sie erst ab einem Viertel ihrer Reichweite. Gegen Atomraketen hilft die Raketenabwehr.

## Fähigkeiten und Ausrüstung
- **Forschung** in der Uni: dauerhafte Fähigkeiten für das ganze Reich (neuer Zweig «Wirtschaft»). Jede kostet einmal Gold, von 0,3 bis 45 Mio je nach Stufe, und wird billiger, wenn andere sie schon haben (8 % pro Reich, höchstens 60 %).
- **Ausrüstung** (`G.EQUIP`): Verbesserungen für eine Art Einheit, sofort für Gold, ohne Uni. So wählt man seine Spezialisierung.

## Nationen (`src/05c_weltai.js`)
- Zuerst Stadt, dann Fabriken in Gebiete, dann Häfen. Ein Teil des Einkommens geht in Waffen: 10 % am Anfang, 25 % ab Minute 20, 45 % ab Minute 45, im Krieg 60 %.
- Bis Minute 9 greift keine Nation ein anderes Reich an. Danach beginnt jede nur einen Krieg aufs Mal, mit Pause dazwischen (6 Minuten, spät 1 bis 2) und nur gegen Schwächere.
- Besitzt ein Reich mehr als 10 % der Welt, gehen die Nachbarn gemeinsam gegen es los (`giant`).

## Bedienung
Leiste oben: Einkommen, Vorräte, Panzer, Flugzeuge, Verträge. Ein Klick öffnet das Fenster mit fünf Seiten: Finanzen, Güter, Handel, Armee, Ausrüstung. Shift + B zeigt, welches Gut auf Zügen, Schiffen und Flugzeugen unterwegs ist. Beim Bauen einer Fabrik sieht man die Kreise der Gebiete.

## Gemessen
Siehe `aenderungen.md` (Eintrag vom 26.12.2026), mit `node --max-old-space-size=4096 test/land.js 60 <startwert>`. Regeln: `node test/welt.js`.

## Anders als im Plan 6
- Bohrtürme und Minen gibt es nicht als eigene Gebäude: Eine Fabrik im Gebiet genügt. Weniger zu lernen.
- Elektronik, Nahrung und Luxus sind dazugekommen, Meerengen sperren und Kredite nicht.
- Eroberte Gebäude behalten ein Drittel statt die Hälfte, weil sonst der Sieger davonläuft.

## Quellen
- Wer Kriege gewinnt: [Penn State, militärische Stärke im Verhältnis](https://pure.psu.edu/en/publications/wallets-ballots-or-bullets-does-wealth-democracy-or-military-capa/)
- Kapitulation: [Hearts of Iron IV](https://raiderking.com/hoi4-hearts-of-iron-iv-how-to-win-wars/)
- Güter und Preise: [Victoria 3](https://www.gamedeveloper.com/design/deep-dive-modeling-the-global-economy-in-victoria-3)
- Wer vorne ist, läuft davon: [Game Developer](https://www.gamedeveloper.com/design/the-balance-of-power-progression-and-equilibrium-in-real-time-strategy-games), [PCGamesN](https://pcgamesn.com/civilization-vi/strategy-game-endgame-design)
