# Plan 4: Wirtschaft und Gleichgewicht (Langes Spiel)
Entwurf vom 16.12.2026, nach dem Gespräch über das Tempo am Anfang. Noch nichts gebaut. Gilt nur für das Lange Spiel (auch Pixel-Version), alle Zahlen in `G.LANG`. Wie bei Plan 3: **ein Schritt, dann spielen, dann der nächste.**

## Der Wunsch (aus dem Gespräch, zusammengefasst)
- Am Anfang breitet man sich aus. Danach greifen sich Nationen und Bots kaum noch an, ausser jemand greift sie an: dann schlagen sie zurück.
- Dann forscht man, baut auf, handelt und versucht die anderen mit Strategie zu schwächen: U-Boote, Bomber, Spione, Raketen. Heute nimmt man ein Land einfach mit Truppen ein und kommt gar nicht auf diese Sachen.
- **Das grösste Problem:** Truppen entstehen von selbst und kosten nichts. Die Produktion oder der Krieg selbst soll Gold kosten, mit einer Anzeige, wie viel Gold ein Angriff kostet.
- Zum Ausgleich verdient man allgemein mehr Gold, am Anfang vor allem.
- Atombomben sollen sich lohnen, aber nicht zu stark sein. Man setzt sie erst gegen Ende ein, vorher U-Boote und die anderen Waffen.

## Gemessen heute (Stand `main` 16.12.2026 mittags)
Simulation `node test/wirtschaft.js grenzland 40 5 welt` (Weltkarte, Langes Spiel, Grenzland, Startwert 5, 150 Bots, nur Nationen). Gold pro Minute der grössten Länder:

| Minute | Land | Anteil | Grund + Städte | Bahn | Handel | Beute | ausgegeben | Truppen (Limit) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | Russland | 4.7 % | 91K | 0 | 0 | 322K | 250K | 0.86 (0.97) Mio |
| 8 | Antarktis | 18.9 % | 101K | 213K | 0 | 1031K | 1009K | 1.7 (1.7) Mio |
| 16 | Russland | 16.9 % | 142K | 2300K | 247K | 0 | 2976K | 1.6 (5.1) Mio |
| 24 | Algerien | 32.7 % | 279K | 7805K | 1441K | 0 | 9376K | 6.8 (17.1) Mio |

Sieger Algerien nach **25,2 Minuten**, von 20 % auf 33 % in zwei Minuten. Keine Atomwaffe, denn die erste ist erst ab Minute 30 erlaubt. Eine Messung, nur ein Startwert; die Richtung deckt sich mit den Runden im Browser (`doku/aenderungen.md`).

Was daraus folgt:
1. **Krieg ist gratis, Erobern bringt sogar Gold.** Truppen wachsen von selbst bis zum Limit nach. Ein Angriff kostet nur Truppen, die wieder nachwachsen. Dazu zahlt jedes eroberte Reich Beute (`G.LAND_GOLD` 60 pro Feld, `G.BOT_BOUNTY`); am Anfang ist das bis 1 Mio. pro Minute, zehnmal das Grundeinkommen.
2. **Land bringt kein Gold.** Das Grundeinkommen ist fest (150 pro Tick, also 90K pro Minute, `goldRate`), egal wie gross das Reich ist. Dazu 3 pro Tick und Stadtstufe und 4 pro Fabrik. Später kommt fast alles über die Bahn (bis 7,8 Mio. pro Minute). Wer sich ausbreitet, verdient dadurch direkt nichts. Darum ist ein Spieler am Anfang arm (eine Uni für 250K kostet fast 3 Minuten Einkommen).
3. **Truppen kosten schon heute indirekt Gold:** Das Limit wächst vor allem mit den Stadtstufen (300 000 pro Stufe, `G.LANG.cityTroops`), und Stadtstufen kosten Gold. Aber eine volle Armee hat keinen Unterhalt.
4. **Die Runde ist zu Ende, bevor es Atomwaffen gibt.** Ab Minute 30 wären sie billig: Eine Atombombe kostet 6 Mio. (`nukeCost` 8 × 750K), das sind 38 Sekunden Einkommen des stärksten Landes bei Minute 24 (9,5 Mio. pro Minute). Wasserstoffbombe 40 Mio. (gut 4 Minuten), MIRV ab 100 Mio.
5. **Nationen greifen spätestens nach 8 Minuten an** (`G.LANG.warAt`, Plan 3 Schritt 4), auch wenn ihnen niemand etwas getan hat.

## Wie es andere Spiele machen
| Spiel | Was Krieg kostet | Atomwaffen |
| --- | --- | --- |
| Territorial.io | Truppen und Geld sind dasselbe: ein Angriff gibt einen Teil des Kontostands aus; der Kontostand bringt Zinsen | keine |
| OpenFront (Vorlage) | Regler Arbeiter gegen Truppen: Arbeiter bringen Gold, Truppen kämpfen; wer viele Truppen hält, verdient weniger | Atombombe 750K, Wasserstoffbombe 5 Mio., MIRV 25 Mio., Silo nötig |
| Warcraft III | Unterhalt: mit grosser Armee bekommt man nur noch einen Teil des Goldes; Spieler gehen nur vor einem Angriff hoch | keine |
| Company of Heroes | Unterhalt zieht gleichmässig vom Einkommen ab, je grösser die Armee | keine |
| Supremacy 1914, Call of War | Jede Einheit kostet in der Herstellung und jeden Tag Unterhalt (Nahrung, Treibstoff); ohne Unterhalt sinkt die Stärke oder die Moral | |
| Hearts of Iron IV | Verluste zehren an Arbeitskräften und Ausrüstung; Abnutzung hält Armeen nach Kriegsbeginn klein | |
| Civilization VI | | Erst Forschung, dann Manhattan-Projekt, dann pro Bombe Uran und Gold; jede Bombe kostet Unterhalt pro Runde; der Einsatz ist Kriegserklärung an alle im Umkreis und der grösste Grund für Kriegsmüdigkeit |
| Rise of Nations | | Armageddon-Uhr: nach einer festen Zahl Atombomben verlieren alle. Spieler klagen trotzdem über ein «Wettrennen zu den Atombomben» |

Was wir daraus nehmen: Krieg soll **laufend** kosten (wie Unterhalt), nicht einmalig, damit Frieden billig ist und ein Krieg eine Entscheidung wird. Atombomben bremst man am besten nicht nur über den Preis, sondern über das, was nach dem Einsatz kommt (alle werden Feinde, Unterhalt, eine Grenze für alle). Ein fester Preis allein reicht nicht, weil das Einkommen im Lauf des Spiels um das Hundertfache wächst.

Quellen (Fan-Seiten und Foren, keine offiziellen Zahlen; nur zur Richtung): [Territorial.io Tutorial](https://kavya78.itch.io/territorialio/devlog/702590/the-territorial-tutorial), [OpenFront Missile Silo](https://openfrontpro.pages.dev/buildings/missile-silo), [OpenFront Angreifen](https://openfrontpro.pages.dev/mechanics/attacking), [Warcraft III Upkeep](https://classic.battle.net/war3/basics/upkeep.shtml), [Anti-Snowball-Design](https://waywardstrategy.com/2020/07/06/anti-snowball-design/), [Supremacy 1914 Economy](https://www.magicgameworld.com/supremacy-1914-economy/), [Hearts of Iron IV Abnutzung](https://thomas-slade.squarespace.com/development-blog/2020/5/11/the-first-world-war-mod-factory-balancing), [Civilization VI Atomwaffen](https://civilization.fandom.com/wiki/Nuclear_weapons_(Civ6)), [Rise of Nations](https://steamcommunity.com/app/287450/discussions/0/627456486576770568).

## Vorschlag in Schritten
### Schritt 1: Krieg kostet Gold, dafür mehr Einkommen vom Land
**Gebaut am 16.12.2026 (Szene 226), mit diesen Zahlen** (der Vorschlag darunter ist der Entwurf von vorher):
- Ein laufender Angriff auf ein Reich kostet `G.LANG.warGold` = 10 Gold pro 1000 Truppen und Sekunde (bis 25.12.2026: 8, bis 17.12.2026: 5), gezählt wie im Spiel innen; auf dem Bildschirm sind Truppen durch 10 geteilt, also **100 Gold pro 1000 angezeigte Truppen und Sekunde**. Gegen Bots die Hälfte (`warBot`), freies Land gratis (`G.warCost`, `Game.warPay` in `src/04c_lang.js`, jeden Tick in `tickAttack`). Ohne Gold verliert der Angriff 5 % seiner Truppen pro Sekunde (`warStarve`), anteilig, wenn nur ein Teil bezahlt ist. Mit «Unendlich Gold» kostet nichts.
- ~~Gold vom Land: 0,09 · Felder^0,75 pro Tick.~~ **Entscheid 16.12.2026: kein Gold vom Land, und Beute nur noch das Gold, das der Eroberte noch hat (keine Prämie pro Feld, Szene 232)**, wieder entfernt (Szene 230). Wer angreift, soll dafür zahlen; Gold pro Feld würde das nur wieder ausgleichen. Auch in den nächsten Schritten nicht wieder einbauen.
- Beute nur noch ein Drittel (`G.LANG.lootShare`, in `bounty`), `G.LAND_GOLD` selbst bleibt für die anderen Modi.
- Nationen schicken nur so viel, wie sie 30 Sekunden lang bezahlen können (`G.AI_WAR_SECS` in `src/05_ai.js`).
- **Anzeige:** Oben links über der Rangliste (`#warBox`): «Krieg −X · −Y/s» ist, was die Angriffe gerade kosten. Wer innert 20 Sekunden (`warReset`, 200 Ticks) nach der letzten Zahlung wieder angreift, zählt weiter, nach einer längeren Pause beginnt die Zahl neu (`p.warNow`, `p.warLast`). Darunter «Kriegskosten gesamt» (`p.warSum`), auch im Endfenster. Ohne Gold steht dort «Kein Gold: der Angriff schrumpft» (`p.warDry`). Die Zahl unter dem Gold zieht den Krieg ab. Über fremdem Land zeigt der Streifen oben, was ein Angriff mit dem gewählten Anteil kostet («kostet X Gold/s»). In Levels und Szenen steht nur der Zähler ohne die Rangliste.
- **Gemessen** (Weltkarte, Grenzland, Startwert 5, nur Nationen, `test/wirtschaft.js`): Sieger nach 31,0 statt 25,2 Minuten. Am Anfang 150–250K pro Minute aus Grund, Städten und Land (vorher 90–100K), dafür weniger Beute. Bei Minute 30 hat der Sieger etwa 16 Mio. pro Minute, vor allem aus der Bahn (12,7 Mio.); Atombomben wurden noch keine geworfen. Das Ziel 45 bis 60 Minuten ist damit noch nicht erreicht, das soll Schritt 2 bringen.

Beides zusammen, sonst ist man nach Schritt 1 nur ärmer.
- **Ein laufender Angriff auf ein Reich kostet Gold pro Sekunde,** nach den Truppen, die in ihm stecken: `G.LANG.warGold` Gold pro 1000 Truppen und Sekunde, Vorschlag **5**. Ein Angriff mit 2 Mio. Truppen kostet dann 10 000 pro Sekunde (600K pro Minute), etwa ein Fünftel des Einkommens eines grossen Landes bei Minute 16 (Russland 2,7 Mio. pro Minute). Freies Land bleibt gratis (Ausbreiten soll leicht sein). Angriffe auf Bots: die Hälfte.
- **Ohne Gold kein Nachschub:** Ist die Kasse leer, verliert der Angriff jede Sekunde einen Teil seiner Truppen (Vorschlag 5 %), er läuft also aus. Zurückschlagen kostet gleich viel.
- **Anzeige:** Bei jedem eigenen Angriff «−10K Gold/s», im Truppenfeld die Summe «Krieg: −25K/s». Beim Start eines Angriffs eine Schätzung «kostet etwa 10K pro Sekunde».
- **Beute kleiner:** `G.LAND_GOLD` 60 → 20, damit Erobern sich nicht von selbst bezahlt.
- **Gold vom Land:** pro Feld `G.LANG.landGold` Gold pro Minute, Vorschlag **5** (also 0,0083 pro Tick). Ein Spieler mit 20 000 Feldern bei Minute 5 verdient dann 190K statt 90K pro Minute; die erste Uni (250K) kostet gut eine Minute statt drei. Ein Land mit 30 % der Weltkarte (329 000 Felder Land) bekommt so etwa 0,5 Mio. pro Minute dazu, weniger als die Bahn. Auf der Erde (etwa 15-mal so viel Land) wären es bis 7,5 Mio.; dort beim Bauen messen und wenn nötig mit der Wurzel der Felder dämpfen.
- Nationen müssen es auch tragen: Sie greifen nur an, wenn sie den Angriff bezahlen können (`AI.send`), und nehmen weniger Truppen mit.
- **Messen:** Wann hat ein Spieler die erste Forschung (Ziel Minute 6 bis 8, mit viel Land früher)? Wie lang dauert eine Runde (heute 25 Minuten auf der Weltkarte, Ziel 45 bis 60)? Wie viel Gold geht in Kriege?

### Schritt 2: Nach dem Ausbreiten Ruhe
**Stand 16.12.2026:** Die Ruhephase (Nationen haben in den ersten 15 Minuten weniger Lust anzugreifen) baut eine andere Sitzung. Gebaut ist der Teil «zuerst aus der Ferne» und «Bots nur zurück» (Szene 231):
- Bevor eine Nation ein Reich (keinen Bot) mit Truppen angreift, schwächt sie es: einen Spion (wenn sie es noch nicht kennt), Bomber auf Städte, Häfen und Fabriken (ab Forschung «Bomber», Stufe 4, also ab Minute 30), sonst Marschflugkörper auf die Flugabwehr oder ein Gebäude. Höchstens ein Schlag alle 15 bis 30 s (`G.AI_STRIKE`), nur mit dem anderthalbfachen Preis in der Kasse. Die Truppen folgen `G.AI_PREP` = 20 s, nachdem sie das Reich zum ersten Mal gewählt hat; ohne Silo oder Flugplatz gleich wie bisher (`AI.armed`, `AI.langStrike` in `src/05_ai.js`). Wer eine Nation angreift, bekommt die Antwort auch aus der Ferne.
- Nationen bauen im Langen Spiel früh ein Raketensilo (nach den ersten zwei Städten, mit Forschung «Marschflugkörper»), danach einen Flugplatz (mit «Abfangjäger»). Vorher hatten sie bis etwa Minute 16 keines: im Median 0,1 bis 1,7 Mio. Gold.
- Bots greifen im Langen Spiel nur noch an, wer sie gerade angreift.
- **Gemessen** (Weltkarte, nur Nationen, `krieg`-Messung mit Startwerten 5, 7, 11): Spione ab Minute 12, Marschflugkörper ab Minute 16 bis 22, U-Boote, ab Minute 30 Bomber, eine Atombombe um Minute 31. Runden 33, 20 und 39 Minuten, gleich lang wie vorher (31 und 29); jede Änderung lässt den Zufall anders laufen, ein Startwert allein sagt wenig.

- Nationen und Bots greifen Spieler und Nationen **nur noch an, wenn sie angegriffen wurden** (sie merken sich, wer: `relation`), oder ab einer späten Phase. Vorschlag: von sich aus erst ab Minute 20 (`G.LANG.warAt` 8 → 20 Minuten), Stufe 3 der Forschung ist ab Minute 15 offen.
- Bots greifen nie mehr von sich aus an, nur zurück.
- Bevor eine Nation mit Truppen angreift, schwächt sie zuerst: U-Boote gegen Handel, Marschflugkörper und Bomber gegen Städte, Spione. Truppen kommen erst danach.
- Damit die Runde trotzdem endet: In der späten Phase wird eine Nation, die viel stärker ist als ihr Nachbar, wieder angriffslustig.

### Schritt 3: Atomwaffen ins Endspiel
Erst nach Schritt 1 und 2, wenn man weiss, wie lang eine Runde jetzt dauert und wie viel Gold man dann hat.
- Atombomben bleiben ab Forschungsstufe 4 und Minute 30, Wasserstoffbombe ab 45, MIRV ab 60.
- **Preis nach Einkommen statt fest:** Vorschlag: eine Atombombe kostet so viel, wie das reichste Land in drei Minuten verdient, mindestens die heutigen 6 Mio. So bleibt sie auch spät teuer.
- **Folgen:** Wer eine Atombombe wirft, wird für alle anderen zum Feind (Beziehung stark ins Minus, Bündnisse wackeln), und jede volle Silo-Ladung kostet Unterhalt.
- U-Boote, Bomber und Marschflugkörper werden davor wichtiger, weil sie billiger sind und schon ab Stufe 2 bis 4 gehen.

## Zu entscheiden
1. Was kostet: der **laufende Angriff** (Vorschlag, wie Unterhalt im Krieg) oder das **Nachwachsen** der Truppen (jede neue Truppe kostet Gold, auch im Frieden)?
2. Angriffe auf Bots: halb so teuer (Vorschlag) oder gratis?
3. Ruhe nach dem Ausbreiten: Nationen von sich aus erst ab Minute 20 (Vorschlag) oder gar nie, nur zurück?
4. Atombomben: Preis nach Einkommen (Vorschlag) oder einfach fest teurer?
