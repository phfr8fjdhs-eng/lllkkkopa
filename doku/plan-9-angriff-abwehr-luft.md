# Plan 9: Angriff, Verteidigung, Luft (nur «Rework»)

Vorschlag vom 28.12.2026. **Nichts davon ist gebaut.** Zu den drei Angriffsarten (ganze Front, Stück Front, Keil, mit Vorschau und Versorgung) sagte Lenno um 19:57: «ja das finde ich nicht schlecht, wie würdest du die steuerung machen für den abschnitt so». Die Bedienung von «Stück Front» ist noch offen, zu Luftabwehr, Panzern und A-10 gibt es noch kein Ja. Seine Worte stehen am Schluss.

## Gemessen (Testfeld, zwei Reiche nebeneinander, Stücke 4×4, je 900 000 Truppen, wenn nichts anderes steht)
- **Keil stockt:** Die Spitze springt alle 2,4 bis 3,2 s um ein Stück von 4 Feldern (im Schnitt 1,25 bis 1,65 Felder pro Sekunde), dazwischen steht sie. Mit 10 % der Armee fast gleich schnell wie mit 50 % und auch mit doppelt so vielen Truppen. Ursache: Tempogrenze der Spitze `G.THRUST.speed` (`headOn` in `src/03_game.js`).
- **Ganze Front ohne Tempogrenze dieser Art:** 100 % bei 2:1 kommt in 30 s 70 Felder tief, ein Keil 50. Darum ist der Keil langsamer.
- **Lawine:** Bei 2:1 ist ein Reich in 68 s zu 90 % weg, bei 1:1 in 97 s. Die Armee ist danach grösser als vorher (138 % bei 2:1), weil das neue Land sofort Truppen gibt. Drei gleich starke Reiche hintereinander (1,2 Mio. gegen je 0,9 Mio.): 169 s. Nichts bremst mit der Entfernung.
- **A-10:** Mit Graben ändern 30 A-10 nichts, 112 A-10 nach 60 s 42 statt 40 % des Landes. Schnell machen die Panzer: mit 15 Panzern nach 60 s 76 statt 58 %.
- **Graben gegen Keil:** hält kaum auf (gleiche Tempogrenze).
- Nicht gemessen: die echte Partie mit den Kollegen.

## Luftabwehr heute
| Was | Wehrt ab | Vorschlag |
| --- | --- | --- |
| Flugabwehr | Flugzeuge, A-10, Marschflugkörper, Kurzstrecken-Raketen | bleibt |
| Flugabwehrkanone | fast dasselbe auf kurze Strecke, Kurzstrecken-Raketen erst ab Stufe 3 der Forschung | in die Flugabwehr als Stufe 1 |
| Raketenabwehr | Atombombe, Wasserstoffbombe und Mehrfachsprengköpfe je nach Forschung | bleibt, alles Atomare von Anfang an |
| Radar | nichts; sieht weiter, macht Abwehr in seinem Kreis weiter | bleibt, nur sehen und warnen |
| Jäger | nur Flugzeuge | bleiben |
| Schiffe | Ausrüstung Flugabwehr, Aegis, Laser, Abwehrschiff, Träger, Bordkanone | eine Ausrüstung «Flugabwehr» mit Stufen; Abwehrschiff raus |

## Vorschlag
1. **Angriff.** Ganze Front bleibt. Neu «Stück Front»: der Grenze entlang ziehen oder eine Exklave antippen, nur dort wird angegriffen (ersetzt «Abschnitt»). Keil nur auf Städte und zum Einkesseln: gleitet statt springt, mehr Truppen helfen, ein Graben hält ihn auf. Vor dem Klick stehen Dauer und Verluste da.
2. **Versorgung.** Truppen gehen etwa 40 Felder weit über die letzte eigene Stadt mit Bahn oder Strasse nach Hause hinaus, dann steht der Angriff. Eine eroberte Stadt versorgt erst nach etwa 60 s. Die Grenze liegt als Linie auf der Karte, für beide sichtbar. Wer Bahn, Brücke oder Stadt dahinter trifft, bremst den Angriff etwa 30 s. Ein abgeschnittenes Stück bekommt nichts. Ersetzt die Kiste (`at.dep`).
3. **Zeit.** Ziel: Gleich grosses Reich bei 2:1 in etwa 4 Minuten statt gut einer. Grosse Angriffe sammeln sich 10 s sichtbar; mit Radar sieht der Gegner Ort und Stärke.
4. **Luft.** Drei Abwehren (Tabelle). A-10 als Staffel, die man an eine Stelle der Front schickt: kommt nach etwa 10 s, wirkt dort 30 s stark gegen Truppen und Panzer, stirbt an Flugabwehr und Jägern.
5. **Panzer** helfen nur auf offenem Land und nur mit Versorgung, nicht in Städten und Gräben.

Raus: Kiste, «Abschnitt», Flugabwehrkanone als eigenes Gebäude, Abwehrschiff, Laser und Aegis als eigene Wahl, unsichtbare Boni der A-10. Gräben und Verteidigungsposten: nichts dazu. Die Zahlen 40 Felder, 60 s, 30 s, 4 Minuten sind Startwerte und müssen gemessen werden.

Reihenfolge: Versorgung und Tempo, dann Stück Front und Keil, dann Luft.

## Recherche
- OpenFront: Verteidigungsposten 30 Felder weit, Angreifer verliert dort ein Mehrfaches, mehrere zählen nicht zusammen ([Guide, nicht offiziell](https://openfrontpro.pages.dev/mechanics/defending)). Die gelesene Seite nennt keine Versorgung.
- Unity of Command 2: Versorgung über Bahn und Depots; ist sie gekappt, wird die Einheit jede Runde schwächer ([Magic Game World](https://magicgameworld.com/?p=42919)). Das ist das Vorbild für Punkt 2, nur viel einfacher.
- Hearts of Iron 4: Zu viele Truppen an einem Depot verlieren ihre Kampfkraft ([Gamer Empire](https://gamerempire.net/hearts-of-iron-4-supply-guide/)).
- Into the Breach: Die Entwickler strichen Waffen, die schwer zu erklären waren ([Game Developer](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)).
- Echte Welt: In 116 Gefechten an der Westfront 1944 kamen Angreifer ab 2,7:1 immer voran, bei 1,2 bis 1,9:1 in 79 % ([Dupuy Institute](https://dupuyinstitute.org/2019/10/22/the-u-s-army-three-to-one-rule/)). Überzahl darf also gewinnen, nur nicht in einer Minute. Flugzeuge der Bodenunterstützung haben gegen moderne Flugabwehr ein viel höheres Risiko ([RAND](https://www.rand.org/pubs/research_reports/RR1724z1.html)).

## Lennos Text, wörtlich
> (28.12.2026, 18:38) also das problem ist irg wie das mit ganze front udn keiel vorhin mit kollege der hat ganz europa einfach eingenommen immer nur mit ganz front, manchmal geht manchmals nicht man checkt nicht so wir müssen viele dingea uc noch rausnehmen; was schlägst du vores soll halt immernoch predictable sein also schützengräben gut städte auc h gut verteidugnspostten auch gut, / keile und das angreifen mit verlusten und das mit panzer und so das üssen wir noch überarbeiten auch mit versorugnslinien udn so überleg dir mal ein konzept udn das mit panzer und luft hmm schwer es soll immernoch überscihclithcer sein also man soll immer chekcn was ein erwartet so überleg dir was

> (19:21, diktiert, Auszug) Bodenangriff und Luftangriff müssen wir nochmals überarbeiten. […] ein Kollege hat einfach so irgendwie ganz Europa mit einfach Frontangriffen angegriffen. Und irgendwie man kann nicht so viel machen. […] Schützengräben und diese Abwehrstellung, das ist geil, mehr würde ich nicht machen. […] Wenn jetzt jemand angreift und ich mich vorbereitet habe, was kann ich noch machen? Ich muss irgendwie können seinen Angriff schaden. […] die Keile sehen Arsch aus und funktionieren nämlich, die stocken manchmal, die gehen langsamer vorwärts wie Ganzfront […] die sollten eigentlich wie so ein Zusatz sein, man sollte gezielt zuerst Städte und dann einkesseln und so, für das sollten die Keile sein. Vielleicht sollte der andere, wenn er Radar hat, auch eine Warnung bekommen, wenn jemand da gruppiert. […] Ganzfront, ich bleibe dabei, ist trotzdem okay […] Aber man soll einfach so, wenn man zum Beispiel nur rechts will […] manchmal hat man so Exklaven, dann soll das irgendwie möglich sein. Entweder machen wir das mit Keilen oder mit diesem, mit einem Feld auswählen. […] Es braucht eine Versorgung, die ich bombardieren kann oder kaputt machen kann. […] es gibt so viel Luftabwehr. Die einen können das, die anderen können das, bla bla bla, das ist Arsch. Auch die Warfogs und die Jäger, das müssen wir auch nochmals komplett überarbeiten […] es wird einfach alles überrannt. Es soll wie sein, es geht nicht schnell, es geht einfach clean. […] Dass man immer noch Zeit hat zu reagieren, das ist vor allem wichtig. Logisch Blitzkrieg und so, aber trotzdem. Ich habe Angst, dass du jetzt einfach Änderungen machst. Du sollst selber auch noch Recherche machen. […] erstmal machen wir jetzt erstmal nur das, okay? Angriff, Verteidigung mit Luftabwehr und diesen Dingen. Was schlägst du vor?
