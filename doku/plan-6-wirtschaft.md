# Plan 6: Geld, Rohstoffe, teure Waffen (Langes Spiel)

Stand 25.12.2026. **Schritt 1 ist gebaut** (Heimatabwehr, Alarm, Kriegskosten; Szenen 287 und 288, `langes-spiel.md`), der Rest ist noch Plan. Er baut auf `plan-4-wirtschaft.md`, `plan-luft-see.md`, `forschung-entwurf.md` und `markt.md` auf. Die Messungen der Sitzung `claude/confident-gates-cqh517` (`doku/notizen-geld-land-bots.md` dort) sind eingerechnet.

## Das Ziel in fünf Sätzen
1. Am Anfang ist alles billig und man kann viel davon haben. Später verdient man viel mehr, und jede grosse Anschaffung ist ein Entscheid.
2. Krieg ist teuer. Wer nur aufbaut und gut handelt, kann mithalten.
3. Kleine Angriffe auf ein starkes Reich sterben von selbst. Man klickt nur noch, wenn es wirklich gefährlich ist.
4. Öl und Stahl machen abhängig. Wer eine Meerenge sperrt, trifft den Gegner ohne einen Soldaten.
5. Verteidigen ist billiger als angreifen, solange man es vorbereitet hat.

## Was heute falsch läuft (gemessen)
| Problem | Messung |
| --- | --- |
| Land ist nichts wert | Erde, Minute 28: Das grösste Reich (8,9 % der Welt) verdient 1,7 Mio pro Minute, davon 1,4 Mio Beute. Der Testspieler mit 0,4 % verdient 2,0 Mio. |
| Städte lohnen sich nie, die Bahn sofort | Eine Stadt braucht 69 bis 438 Minuten, bis sie bezahlt ist. Fabrik mit Stadt: 1 bis 5 Minuten (`test/lohnt.js`). |
| Nationen bleiben arm | Mittleres Konto von Minute 20 bis 28 unverändert etwa 1,5 Mio. Die grossen haben 4 bis 7 Stadtstufen. |
| Mini-Angriffe nerven | 5000 gegen 100 000: läuft 17 Sekunden und nimmt 248 Felder. |
| Bomber kommen immer durch | Die Flugabwehr schiesst nicht auf sie (`samCan`, seit 29.11. so eingestellt). |
| Raketenabwehr hält kaum Salven | Stufe 5 (24,7 Mio) hält 4 von 8 Atombomben auf, Stufe 1 nur eine. Gegen Marschflugkörper ist die Flugabwehr schon gut: Stufe 3 hält 12 von 16 auf. |
| Zu viele Schiffe | Auf der Erde bis 318 Kriegsschiffe gleichzeitig (andere Sitzung). |

## 1. Woher das Geld kommt
**Land gibt Platz, nicht Gold.** Der Entscheid vom 16.12.2026 (kein Gold pro Feld) bleibt. Trotzdem wird Gebiet wertvoll: Je mehr Land, desto mehr Wirtschaft hat Platz, bevor sie teuer wird. Dazu kommen die Rohstoffe, die auf dem Land liegen.

Alle Wirtschaftsgebäude (Stadt, Fabrik, Hafen, Bohrturm, Mine) zählen zusammen als Stufen:

- Eine Stufe bringt **0,1 Mio pro Minute** (mit Forschung bis 0,15).
- Preis der nächsten Stufe, mit $n$ eigenen Stufen und $L$ Prozent der Welt:

$$P = 0{,}25\ \text{Mio}\cdot\left(1+\frac{n}{4+8\sqrt{L}}\right)$$

Die Wurzel sorgt dafür, dass ein grosses Reich reicher ist, aber nicht uneinholbar. Durchgerechnet, wenn die Hälfte des Einkommens in die Wirtschaft geht (Mio pro Minute; einfache Rechnung ohne Kriege und Verluste, das Land wächst bis Minute 45):

| Land am Ende | Min 10 | Min 20 | Min 30 | Min 45 | Min 60 |
| --- | --- | --- | --- | --- | --- |
| 0,5 % | 0,7 | 2,0 | 4,0 | 9,5 | 15 |
| 2 % | 0,7 | 2,5 | 5,3 | 14 | 23 |
| 10 % | 0,8 | 3,3 | 8,2 | 23 | 41 |
| 25 % | 0,9 | 4,1 | 11 | 33 | 58 |

50-mal so viel Land gibt also knapp 4-mal so viel Geld. Eine Stufe ist am Anfang nach 3 bis 4 Minuten bezahlt, am Ende nach 16 bis 19.

- **Stadt:** sicheres Geld (Steuern), dazu Truppen wie heute.
- **Fabrik und Bahn:** bringt mehr als eine Stadt, aber nur, solange die Strecke ganz ist. Jede weitere Station im gleichen Netz bringt weniger. Eine Stufe bringt im Schnitt etwa 30 % mehr als eine Stadt statt heute das Vielfache.
- **Hafen und Seehandel:** bringt am meisten, vor allem über weite Wege, ist aber am leichtesten zu stören.
- **Eroberte Gebäude** verlieren die Hälfte ihrer Stufen und bringen 5 Minuten lang nichts. Sonst gewinnt spät immer, wer Gebäude erobert.
- **Nationen zahlen für alles gleich viel** wie Spieler, auch für Forschung (heute gratis), und geben ihr Geld auch aus.

## 2. Krieg kostet richtig
$$\text{Kosten pro Minute} = 0{,}8\cdot\text{Einkommen}\cdot\frac{\text{Truppen im Angriff}}{\text{Platz für Truppen}}$$

- Mindestens so viel wie heute, gegen Bots die Hälfte, gegen freies Land nichts.
- Mit der halben Armee anzugreifen kostet 40 % des Einkommens. Zum Vergleich: Die USA geben 3,1 % ihrer Wirtschaftsleistung fürs Militär aus, die Ukraine im Krieg 40 %.
- Der Preis wächst von selbst mit. Ein kleines Reich kann sich weiter wehren, ein reiches spürt jeden Krieg.
- Zurückdrängen, was der Gegner einem eben genommen hat, kostet 3 Minuten lang die Hälfte.

## 3. Heimatabwehr: kleine Angriffe sterben von selbst
Sind die Truppen des Verteidigers mehr als **5-mal** so gross wie alle Angriffe auf ihn zusammen, verliert der Angriff zusätzlich Truppen. Pro Sekunde sind es 5 % für jedes Mal darüber. Ausprobiert mit der echten Simulation (Verteidiger 100 000, tut nichts):

| Angriff | heute | mit Heimatabwehr |
| --- | --- | --- |
| 5000 | 17 s, 248 Felder | **3 s, 40 Felder** |
| 10 000 | 20 s, 488 Felder | **4 s, 88 Felder** |
| 20 000 | 34 s, 973 Felder | 9 s, 344 Felder |
| 50 000 | 53 s, 2797 Felder | 25 s, 1996 Felder |
| 100 000 | 62 s, 7827 Felder | 44 s, 7302 Felder |

- **Gebaut etwas anders** (genaue Zahlen in `aenderungen.md`): Ein Angriff zählt so gross, wie er losging. Darum bleiben grosse Angriffe und Keile noch näher bei heute als in der Tabelle.
- Ernste Angriffe bleiben fast gleich stark. Mit einer Grenze von 3-mal wären auch grössere Keile zu schwach, darum 5-mal.
- **Kleine Keile leiden mit:** Ein Keil mit 20 000 gegen 100 000 holt noch ein Drittel. Beim Bauen mit `test/keil.js` und `test/planwert.js` nachstellen, wenn nötig für geplante Pfeile die Grenze höher setzen.
- **Alarm nur noch, wenn es zählt:** ab einem Fünftel der eigenen Truppen oder wenn eine Stadt bedroht ist. Alles andere steht klein in der Liste.
- Nationen greifen niemanden mehr an, der mehr als doppelt so stark ist.

## 4. Preise aus echten Verhältnissen
Alle Waffen folgen einer Formel aus dem echten Preis in Mio Dollar:

$$\text{Spielpreis} = 0{,}108\cdot(\text{echter Preis})^{0{,}75}\ \text{Mio}$$

Die Reihenfolge stimmt so wie in echt, der Abstand ist aber kleiner. Echt kostet ein Träger 3300 Abfangraketen, im Spiel rund 440.

| Sache | echt | heute | neu |
| --- | --- | --- | --- |
| Marschflugkörper | etwa 2,5 Mio* | 0,7 Mio | 0,7 Mio (bleibt) |
| Schuss Flugabwehr (PAC-3) | 3,9 Mio | gratis | **0,3 Mio** |
| Schuss Raketenabwehr (THAAD) | 15,5 Mio | gratis | **0,8 Mio** |
| Patrouillenboot (neu, klein) | etwa 20 Mio* | – | **1 Mio** |
| Jäger (F-35) | 92 Mio | gratis zum Flugplatz | **3 Mio** |
| Bomber (Nighthawk) | etwa 111 Mio* | 1,2 Mio pro Flug | **4 Mio, gehört einem** |
| Tarnbomber (B-21) | etwa 750 Mio | 4 Mio pro Flug | **15 Mio, gehört einem** |
| Korvette (neues Grundschiff) | etwa 400 Mio* | 0,3 bis 6,5 Mio (Zerstörer) | **10 Mio** |
| Volle Flugabwehr (Patriot-Batterie) | 1100 Mio | 16,5 Mio (Stufe 5) | **20 Mio** |
| Zerstörer | 2500 Mio | 0,3 bis 6,5 Mio | **38 Mio** |
| U-Boot | 5000 Mio | 1 bis 20 Mio | **60 Mio** |
| Flugzeugträger | etwa 13 000 Mio | 2,5 bis 50 Mio | **130 Mio** |
| Atombombe | – | 9 Mio | **40 Mio** (ein Entscheid, keine Umrechnung) |

\* Grössenordnung aus dem Gedächtnis, nicht nachgeschlagen. Der Trägerpreis stammt aus einer Zeitschrift, nicht aus einem amtlichen Bericht.

**Passt das zum Einkommen?** So viele Minuten muss ein Reich sparen, das die Hälfte ins Militär steckt:

| | 2 % Land, Min 30 | 2 %, Min 60 | 10 % Land, Min 30 | 10 %, Min 45 | 10 %, Min 60 |
| --- | --- | --- | --- | --- | --- |
| Bomber | 1,5 | 0,3 | 1,0 | 0,3 | 0,2 |
| Korvette | 4 | 0,9 | 2,4 | 0,9 | 0,5 |
| Tarnbomber | 6 | 1,3 | 4 | 1,3 | 0,7 |
| Zerstörer | 14 | 3,3 | 9 | 3,3 | 1,9 |
| Träger | 49 | 11 | 32 | 11 | 6 |

Damit auch spät niemand 20 Bomber stapelt, gilt für alles Unterhalt: **1 % des Kaufpreises pro Minute**, dazu begrenzte Stellplätze. Eine Flotte aus einem Träger, 6 Zerstörern und 10 Korvetten (rund 460 Mio) kostet 4,6 Mio pro Minute, ein Fünftel des Einkommens eines 10-%-Reichs bei Minute 45.

## 5. Flugzeuge: kaufen, besitzen, verkaufen
- Einmal kaufen, dann gehört es einem. Abgeschossen heisst weg. Jeder Einsatz kostet nur Munition und Öl.
- Plätze: Flugplatz 2 pro Stufe, Träger 4. Fällt der Flugplatz oder der Träger, sind die Flugzeuge darauf verloren.
- **Verkaufen** an andere: Preis selbst wählen, der andere nimmt an oder nicht. Verschenken geht nicht. Nur Flugzeuge und Abwehrschüsse, keine Atomwaffen.
- Gegen Missbrauch: Mindestpreis die Hälfte des Neupreises, und ein verkauftes Flugzeug steht 1 Minute still.

## 6. Flugabwehr, durch die man nicht einfach durchfliegt
- **Schiesst auf Bomber,** die in ihren Kreis kommen. Tarnbomber sieht sie erst ab einem Viertel der Reichweite. Gleichzeitig kommen Bomber, die von weitem schiessen (aus `plan-luft-see.md`), sonst wären sie wertlos.
- **Vorrat statt nur Nachladezeit:** Jede Stufe hat 4 Schüsse am Lager, die von selbst nachgekauft werden. Ein Schuss kostet weniger als die Rakete, die er trifft (0,3 gegen 0,7 Mio; 0,8 gegen 40 Mio). Verteidigen lohnt sich also. Mit sehr vielen Raketen kommt man weiterhin durch, aber das ist teuer.
- **Raketenabwehr:** ein Schuss pro Stufe und Salve statt einer pro vier Stufen. Stufe 5 hielte dann 5 Atombomben gleichzeitig auf, heute sind es 2.
- **Standort zählt:** Auf Bergen 25 % mehr Reichweite, an der Küste 25 % mehr gegen alles, was vom Meer kommt. Beim Bauen sieht man den Kreis schon grösser.
- **Schutz für eine Stadt:** Man kann eine Abwehr einer Stadt zuteilen. Dann spart sie ihre Schüsse für diese Stadt.

## 7. Bomben tun weh
- Eine zerstörte Stufe wieder aufzubauen kostet die Hälfte des Neupreises und dauert so lange wie ein Neubau.
- **Schienen:** Ein Treffer trennt die Strecke. Bis sie geflickt ist (30 s, 0,2 Mio, von selbst), verdient alles dahinter nichts.
- Hafen getroffen: Schiffe, die dort liegen, werden mit beschädigt.
- Bohrturm oder Mine getroffen: Es fehlt Öl oder Stahl, nicht nur Geld.

## 8. Öl, Stahl und Edelsteine
Nur drei Rohstoffe, damit man es ohne Tabelle versteht. Die Vorkommen und die Ländertabelle gibt es schon in der Version «Rohstoffe» (`src/03c_res.js`), der Marktpreis nach Angebot und Nachfrage steht im Modus «Markt» (`src/03f_markt.js`).

| | Wofür | Wenn es fehlt |
| --- | --- | --- |
| **Öl** | Unterhalt von Schiffen und Flugzeugen | Schiffe fahren halb so schnell, Flugzeuge bleiben am Boden. Nichts geht verloren. |
| **Stahl** | Kauf von Schiffen, Flugzeugen, Abwehr und Silos | Kauf kostet das Doppelte (Schwarzmarkt) |
| **Edelsteine** | nur Geld, 1,5-mal so viel wie eine Stadtstufe | nichts |

- **Bestand:** Ein Reich lagert Öl und Stahl für 5 Minuten, mit einem Lager für 10. Eine Blockade wirkt also nicht sofort, aber sicher.
- **Partner:** Man schliesst einen Vertrag («Öl für 10 Minuten zu diesem Preis»). Beide verdienen daran, lange Partnerschaft gibt bis 20 % mehr. Wer den Partner angreift, verliert den Vertrag und Vertrauen bei allen.
- Wer keinen Vertrag hat, kauft am Weltmarkt, teurer und schwankend.
- **Wenig Klicks:** «Automatisch einkaufen» ist zuerst an. Man greift nur ein, wenn man will.

## 9. Handelswege und Meerengen
Gemessen auf der Erdkarte des Spiels. Die Strassen wirken fast wie in echt:

| Gesperrt | Folge |
| --- | --- |
| **Hormus** | Aus dem Persischen Golf kommt kein Schiff mehr heraus |
| **Suez, Bab el-Mandeb oder Gibraltar** | Golf nach Rotterdam 71 % länger, Schanghai nach Rotterdam 37 % länger |
| **Panama** | New York nach Los Angeles 157 % länger |
| **Bosporus** | Schwarzes Meer ganz zu |
| **Öresund** | Ostsee ganz zu |
| **Malakka** | Golf nach Schanghai nur 11 % länger |

In echt fuhren 2025 durch Malakka 23,2 und durch Hormus 20,9 Mio Fass Öl pro Tag.

- **Sperren:** Kriegsschiffe auf eine Meerenge schicken und «Sperren» wählen, gegen einzelne oder alle. Handelsschiffe fahren aussen herum oder kommen nicht an. Der längere Weg kostet den Händler Geld.
- **Zoll:** Wem beide Ufer gehören, der kann 10 % verlangen.
- **Kapern statt versenken:** Die halbe Ladung gehört dem, der das Schiff nimmt.
- **Geleit:** Eigene Kriegsschiffe an einer Route schützen sie. Dafür ist das billige Patrouillenboot da.
- **Ansicht «Handelswege»** (Shift + B, gibt es schon) zeigt neu Öl, Stahl und Geld in drei Farben und jede Meerenge mit der Menge, die durchfährt.
- **Achtung «Erde (leicht)»:** Dort ist Gibraltar zu, und Suez und Panama gibt es nicht. Das Mittelmeer ist ein See. Das muss vorher behoben werden.

## 10. Weniger, kleinere, klügere Schiffe
- Durch Preis und Unterhalt werden es von selbst weniger. Dazu eine feste Grenze: 2 Liegeplätze pro Hafenstufe. Ziel: höchstens etwa 80 Kriegsschiffe auf der ganzen Erde statt 318.
- Handelsschiffe: höchstens 40 statt 100, jedes trägt dafür 2,5-mal so viel.
- Im Bild etwa ein Drittel kleiner, Reichweite der Geschütze etwa ein Drittel kürzer.
- **Ausbau statt neue Schiffe,** jede Stufe ein Entscheid: Zerstörer auf Reichweite, Schlachtschiff auf Panzerung, beide auf mehr Raketen. Das Schlachtschiff kann später auch ballistische Raketen laden, gegen Geld.
- **KI:** Schiffe haben einen Auftrag (Route schützen, Meerenge sperren, Küste schützen, Träger begleiten), statt einzeln herumzufahren. Bei halber Panzerung fahren sie heim.

## 11. Forschung ist eine Investition
| Ab etwa | Kosten pro Forschung | Beispiel |
| --- | --- | --- |
| Min 8 | 1 Mio | Flugabwehr, Patrouillenboot |
| Min 20 | 5 Mio | Bomber, Korvette |
| Min 30 | 20 Mio | Zerstörer, Raketenabwehr |
| Min 45 | 80 Mio | Tarnbomber, Träger |
| Min 60 | 300 Mio | eine einzige Spitzentechnik pro Reich («Königsmörder») |

- 300 Mio sind für ein 10-%-Reich bei Minute 60 etwa 15 Minuten Sparen, für ein 2-%-Reich 26 Minuten. Mehrere Verbündete können zusammenlegen, um den Ersten zu stürzen.
- Vor dem Kauf steht dabei, was es gegen den gewählten Gegner bringt («Gegner hat 3 Flugabwehren, der Bomber käme an 1 vorbei»).
- Was andere schon haben, wird billiger: 10 % pro Reich, höchstens die Hälfte. So bleibt niemand hoffnungslos zurück.
- Der Entwurf mit Forschungspunkten (`forschung-entwurf.md`) würde damit durch Gold ersetzt.

## Wie andere Spiele es machen
| Spiel | Was wir übernehmen |
| --- | --- |
| Hearts of Iron IV | Öl und Stahl kommen über den Handel. Übersee braucht Schiffe, und Krieg trifft die Routen. |
| Victoria 3 | Die Blockade eines Seegebiets schneidet den Weltmarkt ab, braucht aber klare Überlegenheit. |
| Conflict of Nations | Seltene Rohstoffe bremsen die stärksten Einheiten. |
| Civilization VI | Öl geht laufend für Einheiten weg, vor einem langen Krieg legt man Vorrat an. |
| Warcraft III | Unterhalt bremst, wer schon vorne ist. |

Was wir nicht übernehmen: viele Rohstoffe, Lagertabellen und Klicks pro Lieferung.

## Leistung
- Meerengen: 12 feste Punkte. Welche Route durch welche Enge führt, wird einmal beim Anlegen gerechnet und erst bei einer Sperre neu.
- Rohstoffe: eine Rechnung pro Reich und Sekunde. Der Modus «Markt» braucht heute 0,02 bis 0,04 ms pro Tick.
- Heimatabwehr: eine Summe pro Verteidiger und Tick.
- Weniger Schiffe entlasten Simulation und Bild.

## Reihenfolge
Nach jedem Schritt ganze Partien messen (Erde, mehrere Startwerte) und die Zahlen nachstellen. Jeder Schritt ist für sich spielbar.

1. **Heimatabwehr, Alarm, Kriegskosten.** Klein und sofort spürbar. Die Heimatabwehr ist schon ausprobiert.
2. **Einkommen und Preise der Gebäude,** dazu Nationen, die ihr Geld ausgeben. Das Fundament für alles danach.
   Fertig, wenn das Einkommen in der Messung höchstens 30 % neben der Tabelle in Abschnitt 1 liegt.
3. **Flugzeuge kaufen, Flugabwehr gegen Bomber, Vorrat, Wiederaufbau.** Zusammen, sonst kippt das Gleichgewicht.
4. **Schiffe:** Preise, Grenze, Grösse, Ausbau, Aufträge.
5. **Öl, Stahl, Edelsteine, Verträge, Meerengen.** Vorher «Erde (leicht)» öffnen.
6. **Forschung als Investition, Verkauf an andere.**

## Was unsicher ist
- Die Einkommenstabelle ist gerechnet, nicht gespielt. Kriege, Bomben und Eroberungen fehlen darin.
- Wie gut Nationen mit Öl und Sperren umgehen, weiss man erst nach dem Bauen. Es ist der grösste Aufwand im Plan.
- Teurer Krieg kann Runden zäh machen. Darum nach Schritt 1 und 2 zuerst die Rundenlänge messen.
- Die Zahlen gelten für die Erde. Auf kleinen Karten hat ein Reich schnell 30 % des Landes, dort muss $L$ anders gezählt werden.

## Zu entscheiden
1. **Land:** gibt Platz und Rohstoffe, aber kein Gold pro Feld (Vorschlag), oder doch Gold pro Feld?
2. **Länge einer Runde auf der Erde:** etwa 60 Minuten (Vorschlag, so sind die Preise gerechnet) oder länger?
3. **Kein Öl:** Schiffe langsam, Flugzeuge am Boden (Vorschlag), oder härter?
4. **Wo gilt das:** im ganzen Langen Spiel (Vorschlag) oder zuerst hinter einem Schalter?

## Quellen
- Flugabwehr: [CSIS, Patriot](https://www.csis.org/analysis/patriot-ukraine-what-does-it-mean), [Small Wars Journal, Munition](https://smallwarsjournal.com/2026/05/13/part-3-the-u-s-munitions-problem/)
- Flugzeuge: [Breaking Defense, F-35](https://breakingdefense.com/2026/09/f-35-costs-jump-in-latest-production-lots/), [19FortyFive, B-21](https://www.19fortyfive.com/2026/09/the-us-air-force-built-only-21-b-2-spirits-and-they-cost-about-2000000000-each-it-wants-at-least-100-b-21-raiders-at-roughly-750000000-apiece/)
- Schiffe: [The War Zone, Zerstörer](https://www.twz.com/news-features/cost-of-navys-newest-flight-iii-arleigh-burke-destroyers-is-ballooning), [CRS, U-Boote](https://www.everycrsreport.com/files/2026-01-26_RL32418_ae855911e85998ae7296946894eb72f5ca82193a.html), [National Interest, Träger](https://nationalinterest.org/node/212691)
- Meerengen: [EIA](https://www.eia.gov/international/content/analysis/special_topics/World_Oil_Transit_Chokepoints). Militärausgaben: [SIPRI](https://www.sipri.org/sites/default/files/2026-04/2604_milex_2025.pdf)
- Spiele: [Hearts of Iron IV](https://www.gamepressure.com/heartsofiron4/trade/z88fa9), [Victoria 3](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-39-shipping-lanes), [Blockaden](https://admin-forum.paradoxplaza.com/forum/developer-diary/victoria-3-dev-diary-149-other-changes.1766202), [Conflict of Nations](https://conflictofnations.wiki.gg/wiki/Fuel), [Civilization VI](https://www.gamepressure.com/sidmeierscivilization6/strategic-resources-gs/zfbf52), [Unterhalt und Vorsprung](https://waywardstrategy.com/2020/07/06/anti-snowball-design/)
