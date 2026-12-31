# Plan 9: Angriff, Verteidigung, Luft (nur «Rework»)

Vorschlag vom 28.12.2026. Was davon gebaut ist, steht unter «Stand». Zu den drei Angriffsarten (ganze Front, Stück Front, Keil, mit Vorschau und Versorgung) sagte Lenno um 19:57: «ja das finde ich nicht schlecht, wie würdest du die steuerung machen für den abschnitt so». Die Bedienung von «Stück Front» ist noch offen, zu Luftabwehr, Panzern und A-10 gibt es noch kein Ja. Seine Worte stehen am Schluss.

## Stand (28.12.2026, abends)
**Boden: gebaut** (Szenen 340 und 341, `src/04l_angriff.js`, Regeln in `welt.md`, «Die drei Angriffe»). **Luft: gebaut am 28.12. abends** nach Lennos Worten von 21:00 und 21:03 (unten; Szene 343, Regeln in `welt.md`, «Luft ohne Abfangjäger»). Panzer und A-10 sind noch nicht besprochen. Was vom Vorschlag unten anders kam:
- **Versorgung mild und ohne Bauen** (Lenno: «Mach das mal so wie vorhin mit den Schienen»): keine Grenze bei 40 Feldern, keine Fläche auf der Karte, kein Depot. Ein Angriff lebt eine Minute vom eigenen Vorrat, dann zählt die Nähe zu Gleisen, Städten, etwas zu Fabriken und Häfen. Fehlt sie, bis 25 % mehr Verluste und 30 % langsamer. Wer 4:1 überlegen ist, merkt nichts davon. Inseln und Exklaven: keine Schwächung.
- **Steuerung ohne Knopf:** rechts ziehen. Der Grenze entlang ist «Stück Front», ins Land ein Keil, in eine Exklave die ganze Exklave. Danach «Angreifen». «Abschnitt» ist weg.
- **Kein Sammeln von Hand** («keine Truppen anhäufen»).
- **Forschungsbaum:** siehe `aenderungen.md`, Szene 342.

Gemessen danach: ganze Front gegen ein gleich grosses Reich 1:1 fast 10 Minuten (vorher 97 s), 2:1 147 s (68 s), 4:1 74 s. Drei Reiche nacheinander 237, 315 und 372 s (vorher 52, 114, 169). Versorgung 90 s lang getroffen: 1:1 und 2:1 etwa 20 % weniger Land, 4:1 nichts. Auf der Erde (Startwert 5) leben nach 60 Minuten noch 93 Länder statt 54. Ein Land mit 5,5 % von Europa, das ab Minute 15 nur mit der ganzen Front immer den schwächsten Nachbarn angreift, hat nach 10 Minuten 25 %, nach 17,5 Minuten 50 %; ab Minute 8 gestartet ging es dabei unter.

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

> (18:56, 18:57) was ist ein vorschlag für angriffe es gibt ganze front keil und ganze front aber halt nicht überral ? […] ja das finde ich nicht schlecht, wie würdest du die steuertugn machen für den abschnitt so

> (19:01, Auszug) okay ja kannst du machen dann haben wir die steuerung aber die zahlen fehlen noch […] wen nich vielmehr truppen habe sollte ich ihn cookedn können, also versorung sind städte und schienen oder? […] wenn ich einfach überrenne, dann kann es auch schnell gehen, dann braucht es keine Versorgung […] eine Stadt ist eine Festung. Rundherum soll es aber schon weitergehen. Und es soll nicht zu krass sein. […] man muss irgendwie gleich gegenschlagen können

> (19:03, Auszug) dann kannst du beim Keil das rausnehmen mit Abschnitt. […] dann haben wir einfach rechts ziehen, so in einer Linie das, ein Feld so das. Also musst du schauen, dass das geil aufgeht

> (19:08, Auszug) Mach das mal so wie vorhin mit den Schienen und so. Es muss ja nicht so krass sein, einfach man muss ihn irgendwie ein bisschen schwächen können. […] also Städte, Schiene vor allem, Fabrik ein bisschen. […] Der Flughafen und der Handel […] der soll auch Öl und so transportieren, ein Flugzeug. […] wenn ein Flugzeug das erreichen kann, kann man Verträge machen.

> (19:12) nein das mit inseln lass mal sein den rest kannst du machen

> (19:48) buggt kein keil hier, harpoon rausm, lrasm raus, tiefendings ist einfach beim sattelit upgrade drin das wird tezurer, getarnte gebözde raus und das upgrade vom radar dazu auch, grenspäher ist einfach im radar drinn, streubomben zu den bomben, und dann gehen wir die luftangfriffe und luftabwehr an

> (21:00) Ich will mal die Abfangjäger rausnehmen. Also die gehen nicht mehr in die Verteidigung. Ich probiere es mal, auch wenn es weh tut, vielleicht bringe ich es irgendwann wieder rein. Ich will es mal rausnehmen. Dann, man kann mit denen, also man kann jetzt Folgendes, es gibt Bomber, die sind gut für Fläche oder Tarnbomber tief im Land, krasse geschützte Ziele. Dann kann man auch mit Kampfjet diese Marschflugkörper so dorthin bombardieren. Diese sind einfach ja nicht so gut vielleicht oder so. Oder ja, einfach so wie sie sind halt. Und ja, die haben noch eine Range. Also die Jets schießt die von der Ferne ab und kehren dann um sozusagen. Es braucht aber Luftabwehr, dass die abgefangen wird. Oder Schiffe mit Luftabwehr auf dem Weg. Es gibt keine gegnerische Kampfjets mehr. […] was sicherlich rauskommt, ist das Automatische. […] Ich habe das Gefühl, es ist zwar mega geil zum Zuzusehen, so, aber es bringt mega viel Lags dazu.

> (21:03) Nein, macht das nicht, das sind 2 einzelne Waffen. Aber das mit den Lasern müssen wir schauen, wie gut wir das hinkriegen, mit den Lasern. Sonst ist das einfach das letzte Upgrade. Laserkanonen von den Schiffen auch weg. Es gibt einfach diese Luftabwehr, die klassische. Die Chats können auch, ich kann auch Schiffe auswählen, dann greifen die an. Das ist mir sehr wichtig, dann bringen die auch was wieder. Im Gegensatz zur Bombe, weil es ist da schwierig vorherzusehen, wo ein Schiff hingeht, checkst du? Kampfjets haben auch ein Radar, so. Ich kann einen Kampfjet aussenden. Ein Kampfjet aussenden kann ich das? Ich weiß nicht. Ja, der fliegt da so rum ein bisschen dann und dann braucht er aber Geld, kommt zurück, aber es hat auch ein Radar. Dann kann er andere Kampfjets so sehen oder vielleicht ist er auch besser. Kann es auch so machen. Okay, ja, das ist schon mal gut so. Dann Tarn-Dings, also gib jedem einen Radarwert, okay? Und das ist einfach eine Nähe und ein Level oder ein Upgrader im Game. Also zum Beispiel ein F-47 käme vielleicht ein B-21 näher, so. Genau, dann bringt es das. […] Ja, die wehrt einfach Kampfjets ab. Auch mit Level-Tarnung. Es gibt jedem einen Tarnwert, das kannst du auch als in Statistik anzeigen zum Beispiel. Und das gibt eine Nähe. […] Die hat einfach einen kleinen Radius für Marschflugkörper und die sind Kurzstreckenbomben. Das ist geil. Ja genau, dann hat man noch U-Boote, weil die können unbemerkt schießen und haben eine größere Reichweite als Kampfjets von dort aus, wo sie abschießen. Und sie können Atombomben, hat alles einen Nutzen. Geil. Und sie sind billiger im Unterhalt, weil sie einfach dort sind. Vielleicht teuer zu bauen. […] Ja, mach das mal.

> (28.12.2026, 21:35) die preise für die jets einfahc von ölpreisen udn so abhögnig machen so meine ich teuer nicht sleber kosten einfach der unterhalt ist teuer alles sollte pber kaufpreis und ölpreis genacht werden und halt forschung / warthogs sichtbar ja auch wie sie abgeschossen werden das kannst du machen gibt ja diese kanonen mit kleiner reichweite die werren das ab musst einfach üpberelgen wie die deployed werden das kannst ja so machen wie die jets vorhin so ähnlich mit so kreis / panzer nicht sichtbar / bring das alles auf main, warthogs sind aber recht teuer und erst erforschen und dann nciht mehr levels einfach so lassen

> (21:36) allgemein soltle alles über das laufen das ist so oder also öl und herstellungs preis abhägbng von stahl und so alels das ist so oder wie der weltpreis sit etc etc / das sollte das finanzsystem sein

> (21:39, diktiert, Auszug) nein lass das erstmal so raketen kosten schon geld das ist wie ein jet lass das […] der Unterhalt soll Öl kosten, die Herstellung soll Stahl kosten. Aber so einzelne Dinge kaufen, wie Jets kaufen und so, oder Raketen kaufen, das ist kein Stahl. […] Das ist einfach Geld. […] Dann vielleicht mach mehr Gold, dass Gold häufiger wird und Öl und Stahl, vor allem Öl ein bisschen seltener vielleicht. Nicht viel […] es soll wirklich nur ein bisschen mehr Geld machen. Man hat ja schon genug Vorteil mit den Verträgen und so. […] Man soll so Sanktionen machen, eben Handelsrouten blockieren. […] die Verträge, das sind Öl, die gehen wirklich über die Schiffe […] Flugzeuge bringen Elektronik, kein Gold, kein Öl. […] Überleg bis zum selber, wie das ist in Real Life ist und mach das clean.

Gebaut am 28.12. (Szenen 344 und 345). Selber entschieden: Stahl fährt wie Öl nur mit Schiff oder Bahn; Technik braucht es für Flugabwehr, Radar, Silo und Flugplatz.

## Forschungsbaum: was noch raus könnte (28.12.2026, Liste für Lenno, nichts entfernt)
Von 139 Schritten blieben 113.
| Was | Schritte | Warum |
| --- | --- | --- |
| «Weg der …» (Wirtschaft, Heer, Luftwaffe, Marine, Raketen), je zwei zur Wahl | 10 | Reine Prozente, man bekommt nichts Neues |
| Öl, Stahl, Technik (Raffinerie, Hochofen, Chipwerk …) | 6 | Macht Rohstoffe wieder zu stark, «Rohstoffe» hat schon dasselbe |
| Bautrupps, Schnellgleise | 2 | In «Infrastruktur» stecken |
| Torpedos | 2 | In die besseren U-Boot-Modelle stecken |
| Trägerdeck | 2 | Nimitz und Ford bringen schon mehr Plätze |
| AWACS | 1 | Das Radar steckt im Modell des Jets |
| Trägerverband | 1 | In «Aegis» stecken |
| Luftbrücke | 1 | Nachschub aus der Luft wollte er nicht |
| Luftunterstützung | 1 | Unsichtbarer Bonus, dafür gibt es jetzt den Warthog |

Offen, beim Messen aufgefallen: Im Duell (`test/staerker.js`) bremsen Gräben einen 1,6-mal so starken Angreifer über einen ganzen Krieg nicht messbar, und Haubitzen helfen dort nicht. Beim einzelnen Keil (`test/graben.js`) wirken beide.
