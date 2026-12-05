# Änderungsprotokoll
Was seit dem 13.11.2026 geändert wurde und warum. Den heutigen Stand der Regeln beschreiben die anderen Dateien in `doku/`.

## Runde 8: Pixel-Version, Fehler aus Runde 7 nach Phasen (ab 04.12.2026)
Auftrag wörtlich, Prüferantworten, Messungen und Stand: `doku/pixel-auftrag.md` («Runde 8»). Jede Phase hat eine Messung in `test/pixfehler.js`, die auf dem Stand von Runde 7 rot war und jetzt 0 zeigt. Alles nur in der Pixel-Version und nur Anzeige. Entscheide:
- **Phase 1, Gleise:** Bögen ohne Knick (Ende eines Bogens nicht mehr kürzer als das andere), Werkgleis der Fabrik auf der trockenen Seite, gerade Ausfahrt ohne S, wo die Zeile schon stimmt, Strassen am Gleis mit Bahnübergang oder Wendeplatz statt stumpf.
- **Phase 2, Bahnhof D/E:** Das Portal unter dem Vorplatz las sich nicht als Tunnel (Prüfer Phase 0). Darum läuft das Gleis jetzt von hinten in die Halle; Vorplatz und Empfangsgebäude liegen an der Hauptstrasse, ohne Gleis dazwischen. Der Bahnhof steht östlich oder westlich der Strasse nach Süden, nach den Strecken und der Stadtform. Bei einer Strecke nach Norden oder Süden steht er immer im Westen: Die Bahnspalte liegt westlich dieser Strasse, ein Bahnhof im Osten musste genau auf der Kreuzung in sie einbiegen.
- **Glashalle:** Der Prüfer wählte aus drei Mustern Variante A (Rippen in Feldern von etwa 5 Kunstpixeln). Das Glas zeigt den Boden des Plans darunter eine Palettenstufe heller, die Gleise laufen ohne Versatz durch (die Halle steht um ihre Höhe zurückgesetzt), die Enden sind offen, die Kante wirft Schatten. An beiden Enden ein Gleisvorfeld aus Schotter, die Stummel verschieden lang, damit die Prellböcke keinen Rahmen bilden.
- **Empfangsgebäude** niedrig und flach vor der Halle, ohne Turm (er stand mitten im Gleisfeld).
- **Nahe Nachbarstädte:** Überlappen sich die Quadrate zweier Städte, bleiben die Punkte der Hallenausfahrt der einen; zwischen zwei Bahnspalten ein S 1:3 statt eines Rücksprungs.
- **Phase 2, Versuch 2 (Prüfer: Hallengleise ohne Anschluss, kein Vorplatz, Bahnsteige als Linie, keine Taxis, Gebäude längs):**
  - Jedes Hallengleis hat eine Weiche: Am Ende, an dem die Strecke hinausgeht, läuft das mittlere Gleis ins Streckengleis, am anderen Ende das nördliche ins mittlere. Beide Weichen liegen unter dem Glas (S-Bogen über 14 Pixel); der Bahnsteig zwischen den zwei Gleisen ist dort kürzer. Ausserhalb der Halle ist kein Platz: Der Bahnhof hat drei Zellen (56 Pixel), davon brauchen die S-Bögen der Strecken an den Enden je 12. Eine vierte Zelle liegt ausserhalb der Stadt.
  - Das S der Strecke aus der Halle zum Bahnstreifen ist 12 statt 16 Pixel lang (6 Zeilen, 1:2), damit die Halle bei Strecken an beiden Enden 32 Pixel lang bleibt.
  - Empfangsgebäude quer am Kopf: An einem Ende ohne Strecke steht es quer zu den Gleisen in den Zeilen der Halle, die Gleise enden davor an Prellböcken; davor ein Platz bis zur Hauptstrasse. Mit Strecken an beiden Enden gibt es keinen Kopf; dann steht es niedrig auf dem Vorplatz an einem Ende.
  - Bus und Taxis in einer Reihe auf dem Vorplatz, das Pflaster sichtbar darum. Der Bus hat ein blaues Dach mit hellem Streifen und dunklen Scheiben an beiden Enden (vorher grau wie das Gebäude).
  - Bahnsteige drei Zeilen hell ohne dunklen Rand (der Rand und das Gleis daneben liessen nur eine helle Linie übrig). Der Zug steht auf dem nördlichen Gleis, nur wo es gerade ist.
  - Halle niedriger (Wand eineinhalb statt zwei Zeilen über dem Vorplatz).
- **Phase 2, Versuch 3 (Prüfer: Bahnsteige versetzt statt nebeneinander, Hallenende durch eine Betonplatte zu, blindes Gleisende an der Hallenkante, kein Empfangsgebäude im Durchgangsbahnhof):**
  - Statt je einer Weiche an beiden Enden eine Leiter am Ende der Strecke: Vom Streckengleis zweigen das nördliche Gleis (Bogen über 12 Zeilen, 22 Pixel) und das mittlere (6 Zeilen, 14 Pixel) ab und enden in derselben Spalte. Ab dort liegen beide Bahnsteige nebeneinander bis zum anderen Ende. Die Weichen bleiben unter dem Glas: Der Bahnhof hat drei Zellen, und die Leiter im Freien hätte die Halle auf 7 Pixel gekürzt.
  - Am anderen Ende laufen alle Stummel gleich weit hinaus (2 Pixel) zu Prellböcken in einer Reihe. Die Schotterflächen um die Stummel (die «Betonplatte») sind weg; Schotter liegt nur noch unter den Gleisen.
  - Das Empfangsgebäude am Kopf steht 3 Pixel näher an der Halle, durch eine Zeile Schotter von den Prellböcken getrennt. Die Halle wird dadurch 2 Pixel länger.
  - Durchgangsbahnhof (Strecken an beiden Enden): Das Empfangsgebäude steht quer auf dem Vorplatz, so hoch wie am Kopf, der Bus auf der einen, die Taxis auf der anderen Seite.
  - Bus und Taxis eine Zeile näher an der Hauptstrasse, damit die Wand der Halle über ihnen sichtbar bleibt.
  - Messung «Weniger als 3 Gleise unter der Halle»: zählt jetzt pro Spalte die getrennten Schwellenreihen, Bogen mitgezählt; mehr als die Hälfte der Spalten muss drei haben (die Leiter nimmt den Rest).
- **Phase 3, Haltestelle A:** Drei Velos statt vier, je zwei dunkle Räder und ein farbiger Rahmen, unter einem hellen Ständer, auf Pflaster statt Schotter (der Prüfer des Musterbilds las die Stege als Kies). Unterstand einen Pixel kürzer, damit zwischen Unterstand, Velos und Häuschen je ein Pixel frei bleibt. Der Prüfer des Musterbilds nannte die Velos ohne Hinweis («vier Velos im Veloständer, von oben gesehen», wahrscheinlich).
- **Phase 3, Bahnhof B/C:** Der Bus an der Haltestelle steht eine Zeile weiter nördlich; seine Kante lag über der Treppe des Hausbahnsteigs.
- **Phase 3, Versuch 2 (Prüfer: Dach von A nicht als Dach lesbar, Häuschen und Dach wie Autos, Weiche von B/C eine Treppe, Bahnsteige im Ton des Kiesrands):**
  - A: Das Dach liegt lang und flach über dem Bahnsteig, auf Stützen, hell ohne Streifen, mit einer hellen Kante an der Nordseite; sein Schatten fällt aufs Gleis. Das Häuschen ist 4 statt 3 Pixel breit. Die Velos stehen zwei Zeilen weiter nördlich, damit das Dach sie nicht verdeckt.
  - Bahnsteige hellgrau-blau (#b1bdd0) mit weisser Kante statt im Ton des Betons, der neben dem Gleis wie Kies aussah.
  - B/C behält immer seine zweite Zelle, auch ohne Strecke nach Osten: Die Weiche ist ein Bogen über 20 Pixel statt einer Treppe 1:1 über 8. Unter dem Bogen werden die Schwellen des Streckengleises wieder gelegt (sie fehlten, die Weiche «zerfiel»).
  - Bus und Unterstand einen Pixel weg vom Empfangsgebäude.
- **Phase 4, eine Fahrbahnfarbe:** Die Strassen der Pläne liegen unter der Tönung des Gebiets, die Strassen der Strecken wurden danach ungetönt gezeichnet; darum wechselte eine Strasse fleckweise zwischen Grau und getöntem Grau. Jetzt wird die Überlagerung (Tönung, Grenzen, Nebel) nach allen Strassen der Strecken noch einmal gezeichnet, nur innerhalb dieser Strassen (`PW.reOverlay`). Kosten: die Kacheln im Bild noch einmal, mit einem Pfad beschnitten, einmal pro Bild.
- **Phase 1, Versuch 3: Halbschranken.** Jeder Bahnübergang las sich als Kasten aus zwei Balken und vier Pfosten. Jetzt auf jeder Seite des Gleises eine Schranke über die Hälfte der Strasse, über Kreuz, mit einem Pfosten an ihrer Wurzel.
- **Phase 4, Strassen ohne blindes Ende:**
  - Jeder Stadtplan schliesst am Schluss seine offenen Enden selbst (`closeEnds` in `cityPlan`): erst geradeaus an eine Strasse innerhalb von 32 Pixeln anschliessen, sonst ein Wendeplatz (Radius 6 oder 5, frei von Häusern und Gleisen, Häuser am Rand), sonst den Stummel bis zur Kreuzung zurücknehmen. Eine Zufahrt, die an einem Haus endet, bleibt.
  - Wendeplätze an Allee und Strasse nach Süden auch ohne Strecke; Gassen ins Land nur, wo eine Strecke hinausgeht; die Hintergassen der Form «Hauptstrasse» enden an der Allee statt darüber (heller Fleck auf der Fahrbahn).
  - Die Strasse neben einer Strecke endet, wo ein anderes Gleis sie verdrängt, in einem Wendeplatz neben der Fahrbahn; hat er dort keinen Platz, endet die Strasse weiter hinten, wo er Platz hat. Kurze Reste (unter 16 Pixeln) zwischen zwei verdrängten Stücken und Nasen am Rand eines Hofs fallen weg.
  - Zufahrt der Fabrik beginnt im Hof (vorher am Rand im Gras, am Kamin).
  - Asphalt der Pläne ohne Licht vom Hang: eine Fahrbahnfarbe, gleich wie die Strassen der Strecken.
  - Eine Strasse der Stadt, die an der Küste ein paar Pixel ins Meer reicht, liegt auf aufgeschüttetem Land (Kai) statt abgeschnitten.
  - Ein Stück Strasse, das an beiden Enden von Gleisen verdrängt wird und so von Wendeplatz zu Wendeplatz nirgends hin führt, fällt bis 128 Pixel Länge weg (vorher nur unter 16).
  - Eine Zufahrt, die an einem Gleis endet, ohne es zu queren, wird bis zur Kreuzung zurückgenommen (`closeEnds`).
  - Der Gehsteigring eines Wendeplatzes liegt nicht über einem Platz, Parkplatz oder einer Strasse daneben (ein Bus am Bahnhof stand sonst halb auf dem Gehsteig).
  - Die Verbreiterung der Strasse vor der Allee (`tw`) gilt nur vor einer Stadt, nicht vor einem Fabrikhof: dort blieb eine Nase von einem Pixel am Ende.
- **Phase 4, Flüsse unter geraden Gleisen rechtwinklig:** Unter einem geraden Stück Gleis (ein Feld oder länger) läuft ein Fluss 14 Pixel beidseits der Linie quer, und biegt danach über 12 Pixel in seinen Lauf zurück. Damit queren Bahn und Strasse daneben auf zwei Brücken übereinander statt versetzt unter 45°. Die Kacheln bekommen die geraden Stücke als eigene Einträge (`railLegs`, Art 98). Liegt ein zweites paralleles Gleis nahe, bleibt der Fluss bis zu dessen Linie gerade. Nicht über Pflaster und Gebäude eines Plans (4 Pixel Abstand, bis 8 Pixel verschoben, sonst bleibt der Fluss). Der gerade Fluss liegt dort, wo er die Linie heute quert (die Brücke bleibt am Ort); Reihen, in denen der Fluss schon so liegt, bleiben, was auch daneben liegt (so geht es zwischen Fabrikhof und Stadt); ein paralleles Gleis zählt nur, wenn der Fluss auch dieses quert. Das Werkgleis der Fabrik fragt den Fluss vor der Verschiebung (`riverPx(…, true)`, Maske 4 und 5), sonst schaukelten sich Gleis und Fluss gegenseitig auf. Die Brücken der Seite rechnen neu, sobald eine Kachel neu kommt (`stamp` in `riverKey`).
- **Messung «strassen» genauer:** Enden unter einem Haus, am Bildrand und eine Zufahrt im Fabrikhof zählen nicht als offen; ein Strassenende neben einem Hof bis 6 Pixel seitlich zählt als am Hof. In «gleise» zählt der Rand einer Strasse, die ein Gleis im Bogen schräg quert (die Strasse läuft längs des Halts über mehr als 12 Pixel weiter), nicht als Ende am Gleis.
- **Messung «spät» reproduzierbar:** Das Spiel auf der Erde startet mit einem Zufallswert, und die Wartezeit lief nach der Uhr. Die Tests setzen jetzt einen festen Startwert und rechnen eine feste Zahl Ticks (`test/pixfehler.js`, `test/pixshot.js`). Nur Tests, das Spiel bleibt.
- **Phase 4, Versuch 2, Bahnhofsboden doppelt (Prüfer grob 4):** Wächst eine Stadt in die nächste Stufe, ist sie einen Tick lang eine neue Einheit, die Strecke nennt noch die alte. `railDirs` suchte die Richtung über die `id` und fand keine; die Kachel wurde mit dem Bahnhof auf der anderen Seite gerechnet und blieb so, während die Seite die Gebäude richtig zeichnete (Hochhaus auf Gleisen). Jetzt nach dem Feld der Stadt. Dazu forderten die mittlere Stufe als Ersatz ohne Gebäude und das Vorwärmen mit Gebäuden dieselbe Kachel im selben Bild an; sie wurde ohne Ende neu gerechnet (400 Aufträge in 40 s). Ein Ersatz ohne Gebäude nimmt jetzt jedes Bild der Kachel.
- **Phase 4, Versuch 2, Wendeplätze ohne Zufahrt (grob 2):** Der Gehwegring eines Wendeplatzes am Ende der Achse lief quer über die Mündung seiner eigenen Strasse, ebenso der äussere Gehweg des Rings über die Strasse nach Süden; beide sind jetzt Fahrbahn. Querstrassen westlich der Strasse nach unten endeten vor dem Grünstreifen der Gleisspalte (x −6 bis 1) und gehen jetzt bis zur Strasse. Strassen, die vom Kreuz der Hauptachsen aus nicht erreichbar sind (ihr Weg lag unter einem Häuserblock, Form 5 nördlich des Bahnhofs), werden Rasen, bevor Enden geschlossen werden (`unlinked` in `closeEnds`).
- **Phase 4, Versuch 2, Häuser auf der Hauptstrasse (grob 1):** Das Bild eines Hauses reicht etwa 9 Kunstpixel über seinen Grundriss. Die Häuser am Stadtausgang stehen jetzt ab 18 (statt 11) südlich der Achse, die Häuschen der Vorstadt 22 (statt 13) südlich einer Strasse quer und 17 östlich einer Strasse nach unten. Dazu kannten die Häuschen nur die Eckpunkte der Strecken (ein Weg speichert nur seine Ecken): jetzt jedes Feld dazwischen (`PW.railCells`), und kein Gleisfeld unter dem ganzen Bild des Häuschens (`railBox`), auch nicht in der Kurve gleich nach der Stadt.
- **Phase 4, Versuch 2, eine Fahrbahnfarbe (grob 3):** Die Kachel tönte den Boden der Stadt nicht (Maske 2), die Strassen der Strecken werden seit Versuch 1 getönt; am Stadtrand sprang die Farbe von Grau zu Mauve. Jetzt liegt die Fahrbahn der Stadt (Asphalt, Mittellinie) unter der Tönung wie die Strasse draussen; Gehweg und Plätze bleiben ungetönt.
- **Messung «strassen» erweitert:** «Strasse oder Wendeplatz ohne Zufahrt» (ein Stück Fahrbahn von 60 bis 800 Pixeln ohne Verbindung, Wege unter Gebäuden zählen nicht, ein Bahnübergang verbindet) und «Gebäude auf der Fahrbahn» (deckende Pixel eines Häuschens über einer Strasse, oder ein Haus des Plans, dessen Bild zusammenhängend bis auf die Mittellinie oder eine Strasse von draussen reicht; Busse und Taxis zählen nicht).
- **Phase 3, Versuch 3 (Velos, Auto, Treppen):** Velos 2 breit und 3 lang (halb so lang wie ein Auto), ein Auto auf dem Kies von A, die Treppen von B/C eine Reihe tief an der Längskante der Bahnsteige. Phase 3 ist nach drei Versuchen abgeschlossen; was offen bleibt und warum steht in `doku/pixel-auftrag.md`.
- **Phase 4, Versuch 3, Gebäude über der Hauptstrasse (Prüfer grob 3):** Das Bild eines Gebäudes steigt 0.75 seiner Höhe über den Grundriss. Die vorderste Reihe südlich der Achse quer (Mittellinie y 5 bis 6) bleibt jetzt mit Dach, Umriss und Fahne des Rathauses unter der Mittellinie und ist so niedrig wie nötig; Hohes (Stadion, Türme, Bürohäuser) steht nicht mehr in dieser Reihe. Bäume der vordersten Reihe stehen ab 15 (ihre Krone zeigt sich etwa 7 über dem Fuss), die Bäume des Rathausplatzes neben dem Brunnen statt am Rand zur Achse. Die Messung zählt jetzt jedes Gebäude des Plans, nicht nur Häuser.
- **Phase 4, Versuch 3, Bus über der Treppe (Phase 3 grob 2):** Der Umriss des Busses lag eine Reihe weiter als gerechnet auf der Treppe des Hausbahnsteigs; die Treppe liegt eine Reihe tiefer, die Messung rechnet den Umriss mit.
- **Phase 5, Form 1 immer quer:** Der Bahnhof steht immer quer an der Strecke und belegt drei Zellen. Bei einer Hauptstrasse nach unten stand er drei Zellen quer ab; doppelt so lang wie breit ginge nur mit über 200 Kunstpixeln Länge, Städte liegen aber nur etwa 90 auseinander. Die Hauptstrasse läuft darum immer quer, dem Bahnhof entlang (`townForm`, Szene 169). Statt eines Wendekreises endet sie an einem Platz mit Baum und Gehweg rundum.
- **Phase 5, nahe Städte:** Liegen zwei Städte so nah, dass sich ihre Pläne überdecken (eine lange Stadt neben einer anderen), gehört ein Pixel des Bodens und ein Gebäude nur der Stadt, deren Mitte näher liegt (`G.PixMap` Boden, `PW.placeOf` lässt das Gebäude aus). Vorher lag die Gasse der einen unter dem Haus der anderen.

## 05.12.2026, Runde 7: Pixel-Version, Aufräumen nach Runde 6
Auftrag wörtlich, Prüferantworten, Messungen und Stand: `doku/pixel-auftrag.md` («Runde 7»). Alles nur in der Pixel-Version und nur Anzeige; Spielregeln, Wege und Fahrplan der Züge, die anderen Versionen und die mittelalterliche Variante bleiben (`det.js`, `posture.js`, `SUM=1 stress.js` gleich wie main, `pixgleich.js` gleich). Entscheide:
- **Bahnhof D/E umgebaut statt verschoben:** Der Bahnstreifen liegt in jeder Stadt direkt nördlich der Hauptstrasse, darum lag das Gleis zwischen Empfangsgebäude und Strasse. Jetzt stehen Vorplatz und Empfangsgebäude bis an die Hauptstrasse, die Halle liegt dahinter. Eine Strecke von Westen läuft unter Vorplatz und Gebäude durch (Portal an der Strasse nach Norden, der Zug wird dort nicht gezeichnet). Der andere Weg, die Gleise nach Norden hinter das Gebäude zu führen, hätte vor dem Bahnhof Platz für Rampen gebraucht, den die Nachbarzelle und die Strasse nach Norden nicht haben.
- **Glashalle über zwei Gleisen statt drei:** Die Weichen lagen unter dem Dach und lasen sich als Striche. Mit zwei Gleisen passt die eine Weiche als Bogen östlich der Halle ins Freie; dafür zwei Bahnsteige und ein Dach mit First und heller Nordhälfte. D und E haben immer drei Zellen (vorher ohne Stadtform zwei, die Halle wäre zu kurz geworden).
- **Weichen als S-Bogen** (`smoothS`) statt einer geraden Schräge 1:2, die die Prüfer als 45°-Treppe lasen; B/C über 20 statt 16 Pixel.
- **Bögen teilen ihr Stück** (`roundLine`): Zwei Ecken nahmen zusammen bis 120 % eines Stücks, das Gleis lief zurück und der Bogen wurde eng (Einmündung in Szene 167). Jetzt höchstens 100 %.
- **Werkgleis** mit Radius 16 Kunstpixeln an der Ecke zur Hofseite.
- **Strassen:** Welle neben dem Gleis entfernt (Stufen); Verjüngung am Stadtrand; Rand der Landstrasse nicht über der Allee; Bahnübergang auch bei einer Strasse auf nur einer Seite des Gleises; Wendeplatz an Enden ohne weiterführende Strecke (vorher stumpf im Gras); Gassen nördlich des Bahnstreifens bis zur Hauptstrasse, wo kein Gleis liegt; keine Strassen an den Seiten und hinter dem Bahnhof.
- **Keine Schatten auf Fahrbahn und Bahnstreifen:** Der Schatten der Hochhäuser lag als dunkler Block auf Schienen und Asphalt. `castShadows` kennt jetzt «kein Schatten» (−1) für einen Boden.
- **Taxistand:** drei Taxis nebeneinander statt untereinander (las sich als gestreifter Pfosten).
- **See der Szene 169** aus sieben Kreisen (vorher drei, ein Achteck).
- **Start:** Kachel behält ihre alte Überlagerung beim Neurechnen (die Allee war kurz getönt, weil die gröbere Vorlage galt); grobe Vorlage der nahen Ansicht Stufe 3; nahe Stufe in Stücken von 32 × 32 Feldern.
- **Nach der Schlussprüfung (Antwort 3):**
  - **Portal bei einer Strecke von Westen:** Die Bedingung war vertauscht (`west` heisst im Plan «keine Strecke von Westen»), darum lag in Städten mit Strecke von Westen das Gleis vor dem Bahnhof. Jetzt Portal und Abdeckung genau dort.
  - **Keine Lücke in der Allee:** Die Wendeplätze zählen nicht mehr zur Grösse des Plans, an der die Landstrasse abgeschnitten wird; die Allee läuft auf den Seiten mit Strecke bis zu diesem Rand (`toR`).
  - **Keine Häuser auf Wendeplatz und Allee:** Die Häuschen am Stadtrand beginnen 16 statt 8 Kunstpixel nach dem Rand des Plans.
  - **Form «Hauptstrasse»:** Häuser so niedrig, dass die Gassen nördlich der Allee sichtbar bleiben.
  - **Fabrik neben dem Fluss:** Das Werkgleis eines verschobenen Hofs endet nicht mehr an einem Prellbock vor dem Hof.
  - **Bahnhof:** Bus frei vom Empfangsgebäude; Hausbahnsteig von B/C endet mit dem Gleis statt im Gras.
- **Nach der zweiten Schlussprüfung (Antwort 4):**
  - Das Portal der Einfahrt unter dem Vorplatz ist eine Mauer mit dunkler Öffnung, breiter als das Gleis; vorher las es sich als zwei dunkle Pixel neben einem Bus auf dem Gleis.
  - Bus und Wartehäuschen der Stufen D/E stehen auf dem Vorplatz nördlich des Bahnstreifens, nicht mehr über dem verdeckten Gleis.
  - Die Strasse nach Norden, die am Bahnhof endet, läuft in den Vorplatz statt stumpf daneben zu enden.
- **Bewusst nicht geändert:** keine Spielregel betroffen; offen geblieben sind Punkte, für die die Zeit nicht reichte (Liste in `doku/pixel-auftrag.md`, «Stand Runde 7»).
- **Leistung:** bis scharf gleich wie Runde 6 (1.48 s gegen 1.41 s), Ziel unter 1 s nicht erreicht; Handy nicht langsamer (39.5 ms gegen 41.3 ms). Zahlen in `doku/leistung.md`.

## 04.12.2026, Runde 6: Pixel-Version, Bahnhöfe, Brücken, Stadtformen, Nebelrand
Auftrag wörtlich, Prüferantworten, Messungen und Stand: `doku/pixel-auftrag.md` («Runde 6»). Alles nur in der Pixel-Version und nur Anzeige; Wege und Fahrplan der Züge, Spielregeln, die anderen Versionen und die mittelalterliche Variante bleiben (`det.js`, `posture.js`, `SUM=1 stress.js` und `pixgleich.js` gleich wie `main`). Entscheide:
- **Bahnhof im Plan jeder Stadt** (`stationPlan` in `src/06h_pixmap.js`): Haltestelle (A), Bahnhof mit zwei Bahnsteigen (B/C), Bahnhof mit Glashalle über drei Gleisen (D/E). Die Gleise des Bahnhofs malt die Landschaft wie den übrigen Plan, mit den Farben der Trasse der Seite; in der Zone des Bahnhofs zeichnet die Seite die Strecke nicht nochmals (`inStation`). Prellböcke stehen an den Enden, an denen keine Bahn hinausgeht; ohne Bahn an beiden.
- **Züge halten am Bahnsteig** (`parkedTrains`, `View.tPark`): Nur Anzeige. Ein Zug, den das Spiel am Ende seines Wegs nicht mehr zeichnet, bleibt 4 s am Halt des Bahnhofs stehen. Der Fahrplan des Spiels wird nicht angefasst, darum keine echte Haltezeit.
- **Brücken statt Ausweichen:** Trasse und Strasse weichen dem Fluss nicht mehr aus (das machte die Buckel), sie queren gerade. Wo der gezeichnete Fluss darunter liegt, steht eine Brücke: Widerlager aus Stein, Träger, Pfeiler alle 6 Kunstpixel, Schatten nur auf dem Wasser; Lücken unter 6 Kunstpixeln bleiben eine Brücke.
- **Ausfahrt auf der eigenen Zeile** (`easePath` in `src/06_view.js`): Biegt der Weg des Spiels noch in der Stadt ab, zeichnet die Seite Gleis und Strasse bis zum Stadtrand auf der Zeile von Bahnhof und Hauptstrasse und schwenkt erst draussen in einem S-Bogen (mindestens 2.5 Felder längs pro Feld quer). Liegen zwei Städte dafür zu nah, rückt das Bild der kleineren um 1 bis 3 Felder auf die Linie der grösseren (`townShifts` in `G.PixWorld.placeOf`, wie ein Hof neben einem Fluss). Vorher sprang die Hauptstrasse am Stadtrand um zwei Felder und die Bahn wechselte im Zickzack. Die Seite des Bahnhofs (`railDirs`) zählt jetzt nach der Seite, auf der die Strecke die Stadt verlässt.
- **Stadtformen** nach dem Ort (`FORM` in `cityPlan`): Kreuz, Hauptstrasse quer, Hauptstrasse längs, T, Raster; der Bahnhof behält seinen Platz. Bäume nur in einer Reihe an der Hauptallee, als Gruppen im Park, einzeln im Hof; keine Bäume mehr an jeder Gebäudeecke.
- **Gebiet und Nebel rund:** Wem ein Kunstpixel gehört, entscheidet ein B-Spline über 4 × 4 Felder (an Ecken über 8 × 8 mit doppelter Breite und kleinem Vorrang des nahen Felds); der Nebelrand ist ein B-Spline über 4 × 4 Nebelzellen mit langsamem Rauschen. Unter dem Nebel keine Grenzlinien mehr (sie zeigten die geraden Felder). Ein einzelnes Feld oder eine Linie von einem Feld Breite behält einen Kern (sonst verschwand sie in der Glättung). Messung in `doku/pixel-auftrag.md`.
- **Offenes aus Runde 5:**
  - Fluss mit Ufer (Erde, Schilf in Büscheln, ab und zu ein Stein), auch zwischen Feldern.
  - Die Flussmündung läuft bis ins Meer: ein Meerfeld neben einem Flussfeld zählt für die Linie mit. Vorher endete sie ein Feld vor der Küste, mit einem Rest daneben.
  - Wiese statt Feld um Bauernhöfe (`NOF`).
  - Parzellen je Gegend anders ausgerichtet.
  - Lichtung um Städte mit langsamen Buchten statt eines runden Lochs im Wald.
  - Schatten der Hochhäuser in Palettentönen auf jedem Boden.
  - Kurven der Trasse weiter (Radius bis 3.2 Felder).
- **Nach dem ersten Prüfer** (Antwort wörtlich in `doku/pixel-auftrag.md`):
  - **Gleisende im Hof:** Die Strecke lief am Hof 4 Kunstpixel über dessen Rand hinaus und endete blind, vor der Fabrik über dem Fluss. Jetzt läuft sie 3 Kunstpixel in den Hof und endet an einem Prellbock (rot und weiss, `bufR`, `bufW` in `trackShape`). Das Abstellgleis der Fabrik hat an beiden Enden einen Prellbock (`siding`).
  - **Fluss nicht mehr längs unter Bahn und Strasse** (`riverDetour` in `easePath`): Wo die gezeichnete Linie mehr als 1.4 Felder auf der Linie eines Flusses liegt, läuft sie am einen Ufer, quert kurz und möglichst rechtwinklig auf einer Brücke und kehrt am anderen Ufer zum Weg zurück. Die Linie des Flusses kommt aus den Flussfeldern des Spiels (Hauptachse der Felder in der Nähe), nicht aus der Maske der Kacheln: so steht die Umleitung sofort und ist auf jedem Gerät gleich. Von mehreren Kandidaten (Querungsstelle, Winkel, Länge) gewinnt der mit dem wenigsten Fluss unter der Linie und dem kleinsten Umweg. Gleis, Strasse und Züge folgen ihr, der Weg des Spiels bleibt. Ein Hof neben dem Fluss hängt dafür sein Anschlussstück schon hier an (wie `endFix`).
  - **Grosser Bahnhof (D, E):** Die Glashalle stand als undurchsichtiger Kasten neben dem Hauptgleis. Jetzt steht sie über allen drei Gleisen, auch über dem Hauptgleis: Stahlbögen auf Stützen an beiden Seiten, Glas nur über den beiden Bahnsteigen, ohne Umriss zwischen den Teilen. So sieht man Gleise und Züge zwischen den Bögen. Weil das Dach hoch liegt, rücken die Glasstreifen um ihre Höhe nach Süden, damit sie im Bild über den Bahnsteigen liegen. Davor Taxis in einer Reihe und ein zweiter Bus.
  - **Strassenbrücken:** Widerlager aus Stein an beiden Ufern und ein weisses Geländer auf beiden Seiten (nur modern).
  - **Keine Terrasse um die Stadt:** Das Gelände wurde im Quadrat des Plans eingeebnet, mit 5 Kunstpixeln Übergang. Am Hang gab das ein eckiges Podest mit gebündelten Höhenlinien. Jetzt rund, ab 0.7 der halben Grösse über 18 Kunstpixel und mit langsamen Buchten. Die Lichtung ist runder; der Boden des Plans ist immer gerodet. So endet der Wald nicht mehr gerade entlang des Quadrats.
  - **Felder:** Mehr Wiese zwischen den Feldflecken (Schwelle des Rauschens −0.1 statt −0.45), damit die mittlere Ansicht keine Decke aus Parzellen ist; das Relief schattiert die Felder nur noch halb (0.95 bis 1.05), sie wirkten durchsichtig.
- **Nach dem zweiten Prüfer** (Antwort wörtlich in `doku/pixel-auftrag.md`):
  - **Städte verschieden:** Die Variante einer Stadt kam aus einer Streuung, die auf der Karte für fast alle Orte dieselbe Zahl gab, und die Form verschob nur Zellen. Jetzt mischt eine bessere Streuung die Lage, und die Hauptallee hat drei Formen: ganz durch, nur nach Süden (T) oder als schmale Gasse durch einen Grünstreifen. Busse halten nur an einer Allee.
  - **Weichen in der Glashalle:** Die zwei Nebengleise enden nicht mehr an der Hallenwand. Sie laufen über Weichen schräg aufs Hauptgleis, und Prellböcke stehen nur am westlichen Ende im Hof.
  - **Umleitung am Fluss schon ab 1.15 Feldern** auf der Linie eines Flusses (vorher 1.4). Kürzere Stücke unter Bahn und Strasse waren noch zu sehen.
  - **Mündung:** Nahe der Küste wird der Fluss an Land und im ersten Meerpixel um bis zu zwei Kunstpixel breiter, so dass er die Küstenlinie durchbricht. Vorher endete er 1–2 Kunstpixel davor.
  - **Kein Rasenrechteck unter der Stadt:** Rasen, Gärten und der Rand eines Dorfs zeigen das Gras der Landschaft selbst, mit der Tönung des Gebiets wie das Land daneben. Vorher stand jede Stadt auf einem hellgrünen Rechteck ohne Tönung, mit harter Kante.
  - **Nebel weit:** Kacheln ohne fertige Überlagerung zeigten kurz den groben Nebel des Spiels als Rechtecke. Die Überlagerung rechnen jetzt bis zu zwei Worker (je nach Kernen), damit diese Zeit kurz bleibt.
- **Nach dem dritten Prüfer:**
  - **Gerade Brücken:** Ein schräger Fluss wurde bisher senkrecht zu seiner Achse gequert, also unter 45°. In Pixeln ist das eine Treppe, die man nicht als Brücke liest. Die Umleitung nimmt jetzt bevorzugt eine waagrechte oder senkrechte Querung: ein gerades Deck zwischen geraden Trägern, Widerlager an beiden Ufern.
  - **Anschluss an die Fabrik:** Die Strecke läuft ins Werkgleis der Fabrik und endet am anderen Ende auf dem Rand des Hofs an einem Prellbock. Das Werkgleis im Bild hat dafür keine eigenen Prellböcke mehr. Ein Rundungsfehler beim Rand eines verschobenen Hofs verhinderte das vorher.
  - **Mündung:** Die dunkle Linie der steilen Küste zeichnet sich nicht mehr über dem Fluss.
  - **Prellbock auf der Strecke:** Die Seiten der Bahn einer Stadt werden auch neu gezählt, wenn eine Strecke durch eine andere ersetzt wurde.
  - **Bahnhöfe:** Unter Glashalle und Weichen der grossen Bahnhöfe liegt Schotter statt Gras. B/C ohne Dach über dem Mittelbahnsteig, es verdeckte ein Gleis. Kein zweiter Bus über dem Bahnübergang.
  - **Gebäude auf dem Raster der Karte:** Die Bilder lagen auf ganzen Bildschirmpixeln und rutschten um ein halbes Kunstpixel gegen Strassen und Felder. Jetzt liegen sie auf dem Raster der Landschaft.
  - **Zaun als Linie:** Der Zaun um Militärgelände ist eine durchgehende Linie statt jedes dritten Pixels.
  - **Lichtung:** grössere Buchten, der Wald dünnt über 28 statt 10 Kunstpixel aus.
  - **Bilder der Erde 5 s nach dem Zoom:** Der Testrechner ohne Grafikkarte zeigte nach 2.5 s noch grobe Kacheln, die der Prüfer als Kachelkanten las. Die Zeit bis scharf ist getrennt gemessen.
- **Nach dem vierten Prüfer:**
  - Die Umleitung am Fluss erlaubt auch gerade Querungen quer zur Strecke und greift erst ab 1.5 Feldern auf dem Fluss. Eine gerade Querung unter 45° bleibt gerade.
  - Die Widerlager der Brücken sind aus grauem Stein `#898d95` statt Oliv, das wie Gras wirkte.
  - Das Feld unter Glashalle und Weichen ist aus Beton.
  - In der weiten Stufe gibt es keine Linie mehr zwischen fremden Reichen (sie zeigte deren eckige junge Gebiete als gerade Stücke).
- **Nach dem fünften Prüfer** (grob 7, mittel 14, klein 7):
  - Häuser an der oberen Strasse eines Blocks stehen 7 Pixel unter dem Rand ihres Grundstücks. Wand und Dach ragen im Bild etwa 8 Pixel über den Fuss, und seit den Stadtformen liegt ein Häuserblock auch direkt unter der Allee: Die Dächer deckten dort die Fahrbahn.
  - Ein Baum pro Häuserblock statt einer pro Grundstück (die Prüfer sahen Paare an jedem Block).
  - Weichen unter 45°: jede Schiene 2 Pixel hoch pro Spalte, eine geschlossene Treppenlinie statt Punkten im Schachbrett (Stilverbot «gepunktet»).
  - Taxis des grossen Bahnhofs auf dem Vorplatz zur Allee statt zwischen Gebäude und Gleis.
  - Nicht geändert (ein Umbau des Plans oder der Trassenenden): Vorplatz der Stufe E zur Hauptstrasse, Grundformen, Gleisecken an der Fabrik, Strasse an der Fabrik; offen für Runde 7, siehe `doku/pixel-auftrag.md`.
- **Leistung:** Bis scharf, abwechselnd mit Runde 5 gemessen, nicht langsamer (Mittel 1.0 s gegen 1.7 s); Handy abwechselnd mit Runde 4 am selben Tag gleich (33.0 ms gegen 33.7 ms). Die 28.6 ms aus Runde 4 waren ein anderer Tag mit anderer Last; Zahlen in `doku/leistung.md`.

## 03.12.2026, Runde 5: Pixel-Version, Bahntrasse, Fluss frei, natürliche Felder
Auftrag wörtlich, Prüferantworten und Stand: `doku/pixel-auftrag.md` («Runde 5»). Entscheide:
- **Trasse nur in der Anzeige:** Die Strecke des Spiels bleibt (Züge zählen ihre Schritte darauf); die Seite zeichnet eine eigene Linie, deren Punkte die Schritte der Strecke kennen, darum fahren die Züge auf der gezeichneten Trasse. In der Stadt hat die Bahn im Plan einen eigenen Streifen, nicht die Allee: so liegt sie nie auf der Strasse und nie unter einem Haus, und der Bahnhof steht am Streifen.
- **Fluss frei durch Versetzen:** Ein Hof rückt im Bild bis 60 Kunstpixel vom Fluss weg (Boden und Gleis gehen mit). In einer Stadt fallen stattdessen die Häuser auf dem Fluss weg (eine ganze Stadt zu versetzen wäre zu weit von ihrem Feld).
- **Brücken am gezeichneten Fluss:** Der Fluss der Landschaft ist geglättet und liegt nicht genau auf den Flussfeldern des Spiels; darum gibt jede nahe Kachel ihre Flusspixel zurück (Maske 3), und Brücken stehen dort. Liegt ein Fluss lang unter Bett oder Strasse, rückt die Trasse oder Strasse aus.
- **Felder:** Parzellen in Kunstpixeln der vollen Grösse (gleich auf allen Stufen), verzerrt; die moderne Stadt hat keinen eigenen Feldring mehr (die Prüfer sahen ihn als Block), Felder kommen vom Ackerland der Karte in Flecken.
- **Nebel und Tiefland:** Grünland ruhiger (`#6d8c46`), Licht in der Ebene höchstens +5 %, Schleier 12 %: Innen und aussen unterscheiden sich gemessen um weniger als 1 Punkt Helligkeit.
- **Stadtform nach Bahnen:** Die Stufe einer Stadt trägt die Richtungen ihrer Bahnen und eine Variante nach dem Ort (`railDirs`); Arme ohne Bahn verlieren Zellen, Dörfer und Kleinstädte unterscheiden sich.

## 02.12.2026, Runde 4: Pixel-Version, Städte im Raster der Landschaft
Auftrag wörtlich, Prüferantworten und Stand: `doku/pixel-auftrag.md` («Runde 4»). Entscheide:
- **Blickwinkel gerade statt 45°** (`G.PIX_VIEW.grid`): Die Raute kam nicht von den Bildern, sondern vom Blickwinkel; jedes Gebäude stand gedreht auf dem geraden Raster der Felder, Strassen und Schienen. Neu: Grundriss achsparallel, 3 Pixel pro Schritt, Südwände sichtbar (0.75 Pixel pro Höhenschritt). Gilt für alles (Gebäude, Häuser, Schiffe, Züge, Flugzeuge); die Landschaft war schon gerade von oben. Die mittelalterliche Variante steht unverändert im neuen Blickwinkel.
- **Ein Plan für Boden und Bild** (`G.PixMap.plan`): Strassen, Gehwege, Plätze, Rasen, Gärten, Parkplätze liegen als Boden in der Landschaftskachel (Worker), die Gebäude als Bild darüber (Seite), aus derselben Liste. So passen sie auf das Kunstpixel und der Boden folgt der Stadtform statt einer Raute. Die Alleen liegen auf der Mittelzeile und -spalte des Felds, weil die Bahnen des Spiels dort aus einem Feld laufen; die Strasse draussen wurde auf eine feste Seite der Bahn gelegt (unten bzw. rechts), damit Allee, Strasse und die Häuser des Vororts zusammenpassen.
- **Grösse:** Stadt E bis 98 Kunstpixel (bei der Spiel-Zoomstufe knapp ein Drittel der Breite eines Computerbildschirms). Grösser nicht, weil zwei Gebäude im kleinsten Abstand nur 90 Kunstpixel auseinanderliegen; der Vorort reicht darüber hinaus, weicht aber anderen Gebäuden aus.
- **Höhen gesenkt** nach dem ersten Bild: Türme bis 32 Höhenschritte (24 Pixel), sonst verdecken sie die Strasse hinter sich ganz.
- **Schatten nach Höhe** (`castShadows`) statt eines festen Versatzes von 2 Pixeln: die Türme werfen lange Schatten auf Strassen und tiefere Häuser.
- **Vorort nur an Strassen:** Häuser stehen nur dort, wo eine Bahn (und damit eine Strasse) aus der Stadt führt, auf der Seite der Strasse, mit Einfahrt zu ihr. Ohne Bahn kein Vorort (vorher standen Häuser an allen vier Seiten, auch quer im Feld).
- **Brücken aus dem Spiel:** Ob eine Strasse oder Schiene einen Fluss kreuzt, liest die Seite aus den Flussfeldern der Karte (`feat & 3`); die Brücke reicht über diese Felder und 2 Kunstpixel weiter. In der Stadt wird die Strasse über dem Kanal zur Brücke (Landschaft).
- **Nebel:** Das gesehene Land hatte immer seine Farben; es wirkte gelb, weil der Schleier daneben stark verdunkelte, Ackerland gelbgrün war und beim Start eine einzelne fertige Kachel in der klassischen Karte stand. Jetzt: Ackerland grün, ein blasser Schleier (mehr entsättigt als dunkler), Länder darunter gedämpft, derselbe Schleier über Platzhalterkacheln und schon im ersten Bild, gröbere Kacheln bei mittlerem und weitem Zoom zuerst (keine klassische Karte mehr dazwischen).
- **Schneller scharf:** Die Zeit lag nicht am Rechnen allein: Chrome braucht für die ersten Bilder eines Workers 4- bis 6-mal länger (Compiler). Die Kachel-Worker rechnen darum schon während der Startplatzwahl nahe Kacheln um die Kamera (wenn sonst nichts zu tun ist), und Ausschnitte im Bild kommen vor ganzen Kacheln am Rand.

## 01.12.2026, Runde 3: Pixel-Version mit modernen Städten
Auftrag wörtlich und Stand: `doku/pixel-auftrag.md` («Runde 3»). Entscheide:
- **Zwei Varianten, ein Schalter:** `G.PIX_STYLE.era` (`src/06c_pixel.js`), Standard `'modern'`; `'mittelalter'` bringt Städte, Häuschen, Festung und Erdwege aus Runde 2 zurück (Code bleibt, `cityMedieval`, `cottageMedieval`), zum Anschauen auch `?era=mittelalter`. Vergleichsbilder: `docs/assets/runde3/modern_mittelalter_*.png`.
- **Moderne Stadt:** Dorf, Kleinstadt (Zentrum, Schule, Parkplatz), Stadt (Raster, Wohnblöcke mit Dachgärten, Bahnhof, Park), Grossstadt (Bürohaus aus gedämpftem Glas, Hauptstrasse, Industriehalle), Metropole (Hochhäuser, Stadion, Park). Glas nur grau-blau aus der Palette; Wände in drei Tönen nach der Lage, damit nicht alles weiss ist. **Nicht gebaut:** Brücken über Flüsse (eine Stadt E bekommt ihr Bild unabhängig vom Gelände; eine Brücke müsste aus der Karte kommen).
- **Umland:** viel weniger, kleinere Häuser, nur nahe am Stadtrand an den Ausfallwegen, höchstens ein Bauernhof pro Stadt. Geprüft werden Flüsse, der Boden anderer Gebäude (Seite und Worker rechnen dieselbe Liste) und die Felder der Bahnen (nur die Seite kennt sie: dort fehlt dann das Haus, der Garten bleibt).
- **Strassen:** Asphalt; ab Stufe C zwischen Städten breit mit gestrichelter Mittellinie, sonst schmale Landstrasse.
- **Fabrik und Militär:** Lastwagen und Gleis bei der Fabrik; der Verteidigungsposten E ohne Festungsmauer und Türme (Sandsäcke, Bunker); Zaun um militärischen Boden. Hafen, Flugabwehr, Radar, Flugplatz, Silo waren schon modern und bleiben.
- **Massstab:** Die Züge werden in der halben vorbereiteten Grösse gezeichnet (gleiche Pixelgrösse): ein Wagen ist so etwa zwei bis drei Häuser lang. Schiffe und Flugzeuge bleiben (ein Zerstörer etwa 5 Häuser, ein Träger so lang wie ein Stadtviertel).
- **Nebel ohne Kasten:** Das gesehene Gebiet war ein Rechteck, weil das Spiel die Sicht in Zellen-Schritten mit Diagonalen als 1 zählt. Nur fürs Bild (Pixel-Seite) zählt der Abstand jetzt rund (3 / 4), der Schleier folgt dem Land; was das Spiel zeigt (`FOG`, `fogHides`), bleibt gleich. Schleier etwas dunkler.
- **«Gestrichelte» Grenzen:** Es waren die Hecken der Talfelder in der mittleren Stufe; Hecken gibt es jetzt nur nah. Fremde Grenzen sind durchgehend (1 Kunstpixel, 55 %).
- **`test/ui.js` auf der Pixel-Seite:** `HTML=pixel.html node test/ui.js` mit eigenen Schritten für das Lange Spiel (die Atombombe ist ohne Forschung nicht bereit; der Waffenteil des klassischen Spiels wird dort übersprungen). Läuft durch.
- **Start:** Teile im Bild zuerst und schnellere Kacheln; 1.7 s statt 2.3 s bis scharf, Ziel 1 s nicht erreicht.
- **Szene 165:** eine moderne Stadt wächst von A bis E, mit Fabrik und Zug, Hafen, Flugabwehr.
- **Nachgebessert (Weiter):** Häuser im Umland mit Satteldach und meist roten Dächern (die grauen Walmdächer lasen sich als Rauten); die Bahnen gehen als Art 99 mit den Gebäuden in die Kachel, so dass Worker und Seite dieselben Häuser weglassen; Flüsse laufen als Kanal durch Städte (die Strassen der Stadtbilder darüber wirken als Brücken); drei Kachel-Worker ab 8 Kernen. Schneller scharf beim Start (Median 1.3 statt 1.7 s): Kachel-Worker rechnen beim Kartenempfang drei kleine Bilder zum Aufwärmen, Ausschnitte im Bild vor ganzen Kacheln am Rand, Vorwärmen ab dem gewählten Startpunkt mit den Gebäuden. Halb so grosse nahe Kacheln ausprobiert und verworfen (Schwenken nah viel langsamer).

## 01.12.2026, Runde 2: Pixel-Version, Städte aus einem Guss, Umland, Wege, Zeichen, Nebel
Auftrag wörtlich und Stand: `doku/pixel-auftrag.md` («Runde 2»). Entscheide:
- **Städte (Punkt 1):** ein Baustil für alle Stufen (`city` in `src/06d_pixart.js`, Teile `th`, `row`, `church`, `steeple`, `spire`, `well`, `stall`, `wall`, `cornerTower`): Ziegeldächer in drei Tönen (rot, ocker, Schiefer, damit die Dächer sich voneinander abheben), helle Putz- und Steinwände, das Dach des Rathauses in Spielerfarbe, Fahnen. A Weiler (3 Häuser, Baum), B Dorf um einen Platz mit Brunnen, C Kleinstadt mit Häuserzeile, Rathaus und Kirche, D Stadt mit zwei Gassen, Häuserzeilen und Markt mit Ständen, E Stadt in einer Ringmauer mit Ecktürmen, 3 × 3 Häuserblöcken, hohen Steinhäusern und Münster. Die Gassen sind der Boden der Karte, der zwischen den Häusern sichtbar bleibt. Keine Glastürme und Flachdachblöcke mehr in der Stadt.
- **Boden (Punkt 2):** Pflaster in einem Ton mit einzelnen Steinen (versetzte Reihen, 2 Pixel), Erde mit grossen hellen Flecken, Kies mit wenigen Steinchen; der Rand eine Reihe Mischpixel (jedes zweite Pixel Boden). Kein Schachbrett, kein Rauschen auf jedem Pixel.
- **Umland (Punkt 3):** Die Häuschen sind keine Pixel der Karte mehr, sondern Bilder im Stil der Städte (`cottage`), die die Seite zeichnet. Wo sie stehen, rechnet eine Funktion für Seite und Worker gleich (`G.PixMap.townHouses`): an den vier Ausfallwegen (die Bahnen des Spiels laufen waagrecht und senkrecht), auf beiden Seiten, nah an der Stadt dichter, nicht auf Flüssen. Die Karte gibt ihnen Hof und Garten (Gemüsebeete im Zaun), manchmal einen Baum oder Heuhaufen. Nur in der nahen Stufe.
- **Felder (Punkt 4):** Parzellen achsparallel in versetzten Reihen (16 × 11 Kunstpixel), vier ruhige Farben (Getreide, Grünland, Acker, junges Grün), Furchen nur nah und in einer Richtung pro Feld, Hecken an etwa der Hälfte der Ränder mit einzelnen Bäumen. Nur im Ring um die Städte und auf Ackerland in Flusstälern (bis etwa 2 Felder neben einem Fluss); übriges Ackerland erscheint als Wiese. Das schräge Strichmuster ist weg.
- **Wege (Punkt 5):** neben den Schienen (nicht an ihrer Stelle): 3 Kunstpixel Erde, die Ecken gerundet (Chaikin), eine langsame Welle fest aus der Lage, der Rand Mischpixel; zwischen zwei Städten ab Stufe C 5 Kunstpixel heller Stein. Die Schienen bleiben eine eigene dünne Linie (Schwellen, Schiene) auf der Mitte der Felder, auf ihr fahren die Züge. Die Form wird pro Weg und Stufe einmal gerechnet.
- **Zeichen (Punkt 6):** Statt der grünen Punkte ein kleines Bahnsteigdach im Stil, nur nah. Die Stufenzahl nur beim Zeigen oder Antippen (`hoverUnit`, `selUnit`). Namen in der Pixelschrift (jetzt mit Buchstaben und Umlauten, proportional), hell mit dunklem Rand, 10 oder 20 Pixel hoch.
- **Grenzen (Punkt 7):** Jedes Kunstpixel bekommt den Besitzer der vier Felder um es, gewichtet nach Abstand: die Grenze läuft gerade oder rund statt in Treppen. Eigene Grenzen 2 Kunstpixel kräftig mit Band, zwischen zwei fremden Ländern 1 Kunstpixel mit 55 %. Weil das pro Kunstpixel teuer ist, rechnet das ein eigener Worker (`G.PixMap.overlay`), höchstens 4 Aufträge gleichzeitig, Kacheln ohne Überlagerung zuerst, eine Kachel höchstens alle 300 ms neu (die Front ändert sich jeden Tick).
- **«Gelber Schein» (Punkt 7) = Nebel des Langen Spiels.** Er zeigt, was man sieht (eigenes Land, Radar, Flugzeuge); das Ungesehene war bisher stark abgedunkelt, das Gesehene wirkte dagegen wie ein gelb leuchtendes Rechteck. Er bleibt, weil er etwas zeigt, aber ruhig (Punkt 8): ein grau-blauer Schleier über Land und Wasser (38 %), sein Rand rund zwischen den Zellen und fest verrauscht, mit einer Reihe Mischpixel, nie rechteckig. Bis die Überlagerung einer Kachel da ist, liegt der alte Nebel weich darüber (nie ein helles Quadrat).
- **Schiffe (Punkt 9):** Wasserlinie höher (die unterste Reihe und mehr der Bordwand halb durchsichtig), voller und heller Schaumrand, Kielwasser doppelt so lang mit aufgewühltem Wasser direkt hinter dem Heck. Schiffe von Hand: `src/assets/sprites/schiff_<art>_<richtung>.png`.
- **Handy (Punkt 10):** Die nahen Kacheln um das eigene Land (3 × 3) und die ersten drei Städte (je eine) werden vorgewärmt, auch wenn sie nicht im Bild sind, und bleiben im Speicher. `test/ui.js` auf der Pixel-Seite: Der Abbruch liegt nicht an der Pixel-Seite, sondern an den Regeln des Langen Spiels: der Test sucht im Baumenü eine Atombombe (`data-t="13"`), die im Langen Spiel erst erforscht werden muss und unter «Raketen» steht. Mit `index.html` (klassisch) ist der Test grün.
- **Szene 164** zeigt Runde 2 (gleiche Karte wie 163, die Kamera bei der Stadt mit Mauer).

## 01.12.2026: Pixel-Version wie «Songs of Conquest»: Landschaft und Gebäude aus einem Guss
Auftrag wörtlich und Stand: `doku/pixel-auftrag.md`. Hier die Entscheide, die dabei zu treffen waren.

- **Zweig:** `claude/pixel-songs-of-conquest-2vy6wu` (der Name aus dem Auftrag mit dem Präfix, das die Sitzung vorgibt).
- **Technik für die Landschaft (Schritt 3.1): Weg A.** Am Musterstück (Szene 163, gleicher Ausschnitt, gleiches Kunstpixel) verglichen (`node tools/vergleich_b.js`, Bilder in `docs/assets/vergleich/`): A ist die Karte aus `src/06h_pixmap.js`, angepasst an die Stilregeln; B eine echte 3D-Landschaft auf der Grafikkarte (Höhen als Textur, B-Spline im Shader, Licht und Schlagschatten per Kunstpixel, Farben auf die Palette gezogen). **Gründe:** (1) Neben der Vorlage sieht A klar besser aus: Wald als Kronendach, Fluss, Strand, Wiesenflecken, Gebäudeboden, Felder; B zeigt flache Farbflächen, und der Schlagschatten über das Höhenraster legt grosse dunkle Flecken (die Daten sind zu grob, 14 km pro Höhenwert auf der Erde). Alles, was A hat, in den Shader zu bringen, wäre ein zweites Programm mit denselben Regeln. (2) Leistung: A rechnet eine Kachel einmal und behält sie; pro Bild kostet es nur das Kopieren der fertigen Kacheln. B müsste bei jeder Kamerabewegung das ganze Bild neu rechnen (bei 1 Gerätepixel pro Kunstpixel bis 1 Mio. Fragmente mit je rund 100 Texturzugriffen und 24 Schritten Schattensuche); das ist auf einem mittleren Handy nicht sicher unter 16 ms. Gemessen (Chrome ohne echte Grafikkarte, nur als Grössenordnung): nah 600 × 450 Kunstpixel A 511 ms (einmal pro Kachel), B 502 ms (pro Bild). Handy (4-mal langsamer): A etwa 2 s pro Kachel, in einem eigenen Worker, das Bild ruckelt dabei nicht. (3) Speicher: A braucht pro Kachel nah 64 × 64 Felder × 6² Kunstpixel × 8 Byte (Bild und Landmaske) ≈ 1.2 MB, gedeckelt (`G.PIX_STYLE.cacheMB`); B eine Textur der Karte (Erde 5600 × 2902 × 8 Byte ≈ 130 MB, zu viel fürs Handy). **Von B übernommen:** der Schlagschatten des Geländes (in A über einen kurzen Weg zum Licht, innerhalb des Rands der Kachel), damit die Berge ihre Plastizität bekommen.
- **Kunstpixel pro Feld: 6 auf der Erde statt der vorgeschlagenen 4.** Regel 7 (Stadt E nie grösser als der Abstand zur nächsten Stadt) und Regel 1 (eine Pixelgrösse) zusammen: der kleinste Gebäudeabstand ist auf der Erde 15 Felder. Mit 4 Kunstpixeln wären das 60, die heutigen Gebäude (Bild E 80 breit) hätten alle neu und kleiner gezeichnet werden müssen. Mit 6 sind es 90, die Gebäude bleiben, und eine Baumkrone (5 bis 9) bleibt deutlich kleiner als ein Haus. Allgemein `K = 90 / structDist` (`G.pixK`), auf kleinen Karten (Abstand 6) 15.
- **Zoom in Stufen.** «Nur ganze Vergrösserungen» heisst: die Kamera steht nah nur auf 1, 2, 3, 4 Gerätepixeln pro Kunstpixel, mittel und weit auf genau 1 (`G.PixWorld.snap`). Das Mausrad und das Zusammenziehen merken sich den gewünschten Zoom (`cam.zw`) und springen zur nächsten Stufe; die Bedienung bleibt gleich. Darunter (Übersicht) frei und weich gezeichnet.
- **Gebäude ohne eigene Platte.** Die Rautenplatte mit Umriss machte jedes Gebäude zur Briefmarke. Jetzt zeichnet die Karte den Boden (Pflaster, festgetretene Erde, Kies, Beton mit Rand, am Hafen eine Kaimauer), nach dem Fuss des Bilds ausgerichtet (`foot` in `src/06j_pixworld.js`), mit ausgefranstem Rand; vom Bild bleiben Schlag- und Kontaktschatten (durchsichtiges Schwarz in der einen Schattenstärke). Die Testseite und die Bauleiste zeigen die Gebäude darum auch ohne Platte.
- **Tönung 14 % statt 20–30 %.** Ausprobiert: mit 20 % färbt eine kräftige Spielerfarbe (Lachsrot) die Wiesen olivbraun und den Schnee lila; die Landschaft verliert ihre Farben. Mit 14 % bleibt die Wiese grün; damit das Land trotzdem lesbar ist, liegt innen an der kräftigen Grenze (2 Kunstpixel) ein Band von 3 Kunstpixeln mit 40 % (`G.PIX_STYLE.band`). Die Tönung liegt nur auf dem Land (die Küste ist rund, die Felder des Spiels eckig); Grenzen nur zwischen Land, die Küste ist die Kante der Landschaft selbst.
- **Höhenkurven nur noch die kräftigen** (alle 1000 m, fein und dunkel, ohne helle Kante): das Licht und der Schlagschatten zeigen das Relief. Dazu Fels im Gebirge (eine fest verrauschte Höhe nur für das Licht, `crag`).
- **Eine Palette.** Die Karte zieht jedes Pixel auf die nächste Farbe aus `G.PIX_PAL_ALL` und den Lichtstufen der Kartenfarben (`ramp`). Neu in der Palette: Erde, Pflaster, Sand, flaches Wasser, dunkle Wiese (8 Farben).
- **Schiffe im Wasser:** die unterste Reihe der Bordwand und der Umriss darunter sind halb durchsichtiges Wasserblau (Wasserlinie); der Schatten auf dem Wasser hat die eine Schattenstärke.
- **Wege:** wo die Schienen laufen (`railGeo`), zeichnet die Pixel-Version einen Erdweg (5 Kunstpixel, dunkler Rand, zwei helle Spuren), die Züge fahren darauf.
- **Leisten:** eckige Rahmen in Farben der Palette, Ziffern in einer eigenen Pixelschrift (`tools/pixelschrift.py`, nur für Ziffern und Zeichen, Buchstaben bleiben); nur auf der Pixel-Seite (CSS unter `body.pix`).
- **Tests:** `test/posture.js`, `test/stress.js` und weitere laden `sharp` von einem festen Pfad, den es in dieser Umgebung nicht gibt; `test/load.js` nimmt jetzt auch `SHARP=<pfad>`. `test/ui.js` auf der Pixel-Seite bricht vor und nach der Änderung an derselben Stelle ab (die Bauleiste des Langen Spiels hat andere Knöpfe); auf `index.html` grün.

## 01.12.2026: Prüfung des ganzen Repos, Pfeile im Langen Spiel wieder sichtbar, automatische Prüfung
- **Wunsch:** Das ganze Repo nach Fehlern und Verbesserungen durchsuchen.
- **Fehler gefunden und behoben (nur Langes Spiel):** Am 29.11. rutschte die Zeile mit der Obergrenze für Posten und Eingraben (`defCap`) in die falsche Funktion: in die Vorschau `thrustEstimate` statt in den Kampf `tickAttack` (`src/03_game.js`). Zwei Folgen:
  - **Pfeile planen ging nicht:** Die Vorschau brach mit `mag0 is not defined` ab. Wer mit der rechten Maustaste einen Pfeil gegen ein Reich zog, sah keinen Pfeil (im Browser gemessen: 0 von 14 Pfeilen, 42 Fehler auf der Seite; jetzt erscheinen sie, 0 Fehler).
  - **Die Obergrenze wirkte im echten Kampf nie.** Jetzt schon. Gemessen gegen eine eingegrabene Nation (80K auf 3000 Feldern) mit vier Verteidigungsposten an der Front, Angriff über die ganze Front: mit doppelter Übermacht vorher 24 % (Posten Stufe 1), 23 % (Stufe 3) und 11 % (Stufe 5) des Landes, jetzt 52 %, 55 % und 59 %. Ab dreifacher Übermacht wie vorher alles erobert. Ohne Posten unverändert (Eingraben allein bleibt unter dem Vierfachen, `node test/kampf.js lang` gleich).
- **Ebenfalls gefunden:** `docs/pixel-test.html` war seit dem 30.11. nicht mehr neu kopiert worden (`CLAUDE.md` nannte sie beim Kopieren nicht). Jetzt kopiert und in `CLAUDE.md` nachgetragen.
- **Geprüft, ohne Fehler:** Zufallsbefehle mit Unsinn in allen Modi (klassisch, Arsenal, Feste Grenzen, Langes Spiel) über je 5000 bis 8000 Ticks; zufällige Klicks, Tasten, Ziehen mit rechts und Zoom im Browser in 13 Durchläufen (alle Versionen und Modi, PC und Handy, mit und ohne Worker); alle Tests ohne Browser und `ui.js`, `worker.js`, `pinsel.js`. Der Linter fand sonst nur ungenutzte Variablen (harmlos).
- **Gemessen, nichts geändert:** Simulation auf «Erde (leicht)» mit 200 Bots im Mittel 5.7 ms pro Tick (`test/phasen.js`), im Worker; die Seite wie auf einem Handy (`test/handy.js erde-leicht`): die Zeit geht vor allem ins Zeichnen des Browsers, die grössten eigenen Posten (Namen der Länder, Felder nachmalen) liegen je unter 6 %. Im Worker fehlt der Vorschau eines Stosses, wie tief ein fremdes Reich eingegraben ist: Nachgerechnet ändert das bei 3 % der Vorschauen die Farbe, im Mittel um 1 Prozentpunkt, darum bleibt es so.
- **Neu, damit so etwas sofort auffällt:** `node test/schnell.js` (Linter und 15 Tests ohne Browser, etwa eine Minute), `test/fuzz.js` (Robustheit), `eslint.config.mjs` mit `package.json` (`npm install`, `npm run lint`), und auf GitHub `.github/workflows/tests.yml`: bei jedem Push auf `main` und jedem Pull Request dieselbe Prüfung, dazu ob `build/` und `docs/` zu `src/` passen. `test/lang.js` prüft die Vorschau und die Obergrenze. Details in `tests.md`.
- **Keine Szene in «Änderungen»:** eine Fehlerbehebung, die Regel stand schon so in `langes-spiel.md`.
- **Offen:** Im Mehrspieler kann, wer mitliest, Befehle im Namen anderer schicken (`mehrspieler.md`, Abschnitt «Sicherheit»). Vor Spielen um Geld zu lösen.

## 30.11.2026: Am PC flüssiger mit scharfem Bildschirm
- **Wunsch:** Das Spiel laggt auch am PC.
- **Geändert:** Die Schärfe der Karte sinkt jetzt auch am Computer automatisch in Schritten bis 1, wenn ein Bild länger als 30 ms braucht, und steigt wieder, wenn es unter 18 ms geht (bisher nur auf Touch-Geräten). Wirkt nur auf Bildschirmen mit Schärfe über 1 (scharfe Laptops, 4K, Windows-Skalierung 125 % und mehr). Knöpfe und Menüs bleiben scharf. `?schaerfe=2` setzt sie fest. Zahlen in `doku/leistung.md`.
- **Nicht geändert:** Spielregeln, Simulation. Darum keine Szene in «Änderungen».

## 30.11.2026: Rausgezoomt kein Ruckeln mehr in langen Runden
- **Wunsch:** Wer weit rauszoomt, hatte vor allem in langen Runden starkes Ruckeln.
- **Ursache:** Eine frisch eroberte Stadt im Langen Spiel wird grau gezeichnet. Das machte `ctx.filter = 'grayscale(1)'`, und für jeden solchen Filter malt der Browser eine eigene Ebene. In langen Runden gibt es viele solche Städte (Erde leicht nach 15 Minuten: 56), und rausgezoomt sind alle im Bild. Gemessen (`node test/zoom_lang.js`, Welt, Langes Spiel, 6000 Ticks, Chrome ohne Grafikkarte): Abstand zwischen zwei Bildern ganze Karte 175 bis 220 ms, nah 17 ms.
- **Geändert (nur Anzeige):** Die Farben des Zeichens werden einmal pro Spieler grau gerechnet (gleiche Gewichte wie der Filter), ohne Filter (`structIcon`, `greyOf` in `src/06_view.js`). Sieht gleich aus (nur Randpixel weichen um Rundung ab). Jetzt ganze Karte 16.7 ms, also 60 Bilder pro Sekunde auf jeder Zoomstufe.
- **Neue Messbank:** `test/zoom_lang.js` spielt eine lange Runde schnell vor und misst Bild und Bildabstand auf sechs Zoomstufen.

## 30.11.2026: Langes Spiel, Handel mit Frachtflugzeugen
- **Wunsch:** Flugplätze sollen auch Flieger schicken, die handeln, schön gezeichnet, aber nicht zu viele.
- **Neu:** Flugplätze schicken Frachtflugzeuge zu fremden Flugplätzen und Städten; bei der Landung bekommen beide Seiten Gold. Höchstens 24 gleichzeitig auf der Welt. Regeln und Zahlen: `doku/langes-spiel.md`, Abschnitt «Handel in der Luft». `test/lang.js` prüft, dass sie fliegen, zahlen, die Grenze einhalten und keine Waffe sind.

## 30.11.2026: Antarktis als Land, Bots schneller und ärmer, Häfen mit reicheren Schiffen
- **Antarktis** ist auf der Erde, der leichten Erde und der kleinen Weltkarte eine eigene Nation («Antarktis», Flagge AQ, Stärke 2), mit Start im Osten der Antarktis (`G.earthNations` in `src/01_map.js`; die Kartendaten kennen dort kein Land).
- **Bots breiten sich schneller aus:** Sie entscheiden alle 12 bis 22 Ticks statt alle 21 bis 39 und schicken 60 % statt 40 % ihrer freien Truppen, höchstens 7000 statt 4800 (`src/05_ai.js`). Auf der kleinen Weltkarte ist nach 50 s rund 75 % des Landes vergeben (vorher rund 70 %).
- **Bots geben weniger Gold:** Beute aus einem eroberten Bot (sein Gold und die Prämie) mal 0.5 statt 0.8 (`G.BOT_LOOT`).
- **Häfen, in jedem Spiel:** Ein Hafen schickt unabhängig von seiner Stufe gleich oft ein Handelsschiff, jedes bringt dafür √Stufe mal so viel Gold (`tickPort`, `spawnTrade` in `src/04_units.js`). Gleiches Gold, weniger Schiffe auf dem Meer.

## 30.11.2026: Spieluhr wieder ohne lange Kommazahl
- **Fehler:** Oben stand die Spielzeit als «7:20.100000000000023». Seit dem 29.11. gab es in `src/07_ui.js` eine zweite Funktion `clock` (für die Forschung), die die erste für die ganze Seite ersetzte und nicht rundete. Die zweite ist weg, alle nutzen wieder die erste, die auf ganze Sekunden rundet.

## 30.11.2026: Reichweiten als eine Fläche, nur die gewählte gefüllt
- **Wunsch:** Nur die Reichweite des angeklickten Gebäudes soll eingefärbt sein, und die Ringe der anderen sollen sich nicht überschneiden, sondern zu einer Fläche verbinden.
- **Geändert (nur Anzeige):** Bei Fabriken, Flugabwehr, Radar, Häfen, Tarntürmen und Verteidigungsposten ist nur noch die Reichweite des gewählten Gebäudes (oder des Gebäudes unter der Maus) gefüllt, und zwar ruhig: Füllung 6 % (vorher 10 %), Linie 70 % deckend (vorher 90 %). Die Linien der anderen Ringe etwas dicker (1.9 statt 1.6 Pixel). Das gewählte Gebäude zeigt seinen Ring ganz. Die Ringe aller anderen Gebäude einer Art bilden zusammen einen einzigen gestrichelten Umriss: Wo sich zwei Ringe überschneiden, fehlen die Bogen im Innern (`drawReach` in `src/06_view.js`: die Schnittpunkte zweier Ringe werden genau berechnet, damit sich der Umriss sauber trifft; nur gegen die Ringe in der Nähe geprüft, kein zusätzlicher Speicher, kein Bild im Hintergrund). Fremde Verteidigungsposten im Krieg bleiben wie vorher.

## 30.11.2026: Städte, Fabriken und Häfen auch im Nebel sichtbar
- **Wunsch:** Im Langen Spiel soll man trotz Nebel die zivilen Orte sehen, nur das Militär nicht.
- **Geändert (nur Anzeige):** Fremde Städte, Fabriken und Häfen sind auch im Nebel zu sehen (`fogHides` in `src/06_view.js`). Verteidigungsposten, Silos, Flugplätze, Flugabwehr, Radar, Tarntürme, Schiffe, Flugzeuge und Bomben bleiben im Nebel verborgen. Ein Tarnturm versteckt weiterhin auch Städte. Die Vorkommen der Version «Rohstoffe» lagen schon immer über dem Nebel.

## 30.11.2026: Landfarben auf der Erde wieder ruhig wie in OpenFront
- **Wunsch:** Die Farben der Länder waren zu markant. Auf der Erde lag die Besitzerfarbe fast deckend (88 %, nur ein Hauch Gelände) über dem Land; seit es nur noch Erdkarten gibt, sah man das in jedem Spiel.
- **Geändert:** Auch auf der Erde gilt jetzt OpenFronts Regel wie früher auf den anderen Karten: die Besitzerfarbe mit 85 % Sättigung zu 59 % über dem Gelände. Wald, Wüste, Schnee und Gebirge schimmern durch. Flüsse bleiben etwas kräftiger (53 %). Grenzen unverändert. `View.color` in `src/06_view.js` und gleich im Shader `FS_TILE` (`src/06b_gl.js`), `test/gl.js` prüft, dass beide gleich zeichnen.

## 29.11.2026: Raketenstarts wie echt, Abfangraketen früher
- **Wunsch:** Der Strich der Abfangrakete zeigte in die falsche Richtung, die Wolke am Werfer sah aus wie ein Furz, die Abwehr startete zu spät. Starts sollen episch und realistisch sein (erst hoch, dann hinüber), auch beim eigenen Abschuss, aber die Leistung geht vor.
- **Geändert (nur Langes Spiel):** Die Abfangrakete fliegt gerade auf den Treffpunkt, den die Abwehr beim Start ausrechnet (`m.ax`, `m.ay`, `m.ap`), statt der Bombe nachzujagen. Ihr Tempo richtet sich nach dem Ziel: 1.25-mal so schnell wie eine ballistische Bombe oder Kurzstreckenrakete, 2-mal so schnell wie ein Marschflugkörper oder Flugzeug (`G.SAMM_VS`, `weaponBase`, ohne die Forschung des Gegners). Darum startet sie gegen Atombomben früher und steigt rund 3 Sekunden lang; sie trifft gleich oft und am selben Ort wie vorher (gemessen in den Szenen 124, 147, 159).
- **Anzeige (nur Langes Spiel ohne Pixel-Stil):** Abfangraketen steigen fast senkrecht auf und biegen dann auf die Bombe ein. Bomben aus dem Silo steigen steil und kommen über einen längeren Weg herunter (`arcShape`, sin(π p^0.7)); Marschflugkörper steigen kurz, fliegen flach und stossen am Ende herab. Am Werfer und am Silo ein Blitz und eine Rauchsäule statt der runden Wolke (`launchPlume`); die Rauchspur ist am Start dick und bleibt dort am längsten.
- **Leistung:** Mit 60 Waffen und 30 Abfangraketen zugleich braucht das Zeichnen der Raketen rund 20 % weniger Zeit als vorher, weil die Farben nur einmal gebaut werden (`TRAIL_SMOKE`, `trailGlow`); die Rauchspuren kosten unter 1 ms pro Bild (Chrome ohne Grafikkarte).

## 29.11.2026: Forschungsbaum, vier Forschungen gleichzeitig, Flugabwehr-Ausbau
- **Wunsch:** Forschung als Baum von oben nach unten (was man freischaltet, bringt darunter seine Verbesserungen, zum Beispiel beim U-Boot), darf gross sein; an vier Sachen gleichzeitig forschen; nicht jede Stufe gleich lang. Neue Verbesserungen für einzelne Einheiten, nicht «alle Raketen schneller». Dazu: Der Ausbau der Flugabwehr ist fehlerhaft, und ihre Reichweite am Anfang zu klein.
- **Geändert (nur Langes Spiel):** Baum mit Reitern pro Zweig (`techTree`); bis 4 Forschungen zugleich, die Punkte aller Unis teilen sich auf (`p.lab`, `labMax`), Stoppen behält die Punkte; jeder Schritt hat ein eigenes Gewicht (`w`). 13 neue Verbesserungen (Tabelle in `doku/langes-spiel.md`), «Reichweite» und «Tempo» der Raketen gelten nur noch für den Marschflugkörper beziehungsweise die Kurzstreckenrakete. Flugabwehr: Stufe 1 reicht 90 statt 70 Felder der Erde (`150 − 360 / (Stufe + 5)` statt `480`).
- **Fehler behoben (alle Modi):** Beim Ausbauen durch Ziehen auf ein Gebäude prüfte das Spiel nur den Typ, nicht die Art: Die kleine Flugabwehr baute so auch Radar und Raketenabwehr aus, Radar und Raketenabwehr liessen sich nicht auf sich selbst ziehen. Ebenso bei Shift und Zahl (`sameKind` in `src/07_ui.js`).
- **Szenen:** neu 160; 145 und 154 (altes Forschungsfenster) entfernt.

## 29.11.2026: «Mit der Stadt fällt ihr Umland» wieder entfernt
- **Wunsch:** Das mit der Stadt (beim Einnehmen fällt das Umland mit) wieder ganz raus, es ist fehlerhaft.
- **Geändert:** `langFallStart`, `langFalls`, `fallQ`, `fallTiles`, `game.falls`, der Ring an der Stadt und die Zahlen `fallR`, `fallTicks`, `fallMax` sind weg, dazu Szene 157 und ihr Test. Eine eroberte Stadt zählt weiter als besetzt (`u.taken`, `langOcc`). Handel, Fabriken, Forschung, Reichweiten und Sieg ab 40 % aus demselben Schritt bleiben.
- **Offen:** Die Messung «Sieger nach 53 Minuten» war mit fallendem Umland; ohne es nicht neu gemessen.

## 29.11.2026: Abfangraketen mit richtigem Start
- **Wunsch:** Die Flugabwehr soll nicht nur einen Punkt schiessen, sondern einen richtigen Raketenstart zeigen; nur im Langen Spiel, nicht in der Pixel-Version. Gegen Atombomben grösser.
- **Geändert (nur Anzeige, nur Langes Spiel ohne Pixel-Stil):** Blitz und Staubwolke am Werfer; die Rakete mit Flamme und Spitze in der Spielerfarbe; eine Rauchspur, die 1.7 s (gegen Atom-, Wasserstoffbombe und Sprengkopf 2.8 s und breiter) am Himmel stehen bleibt, abtreibt und verblasst; der helle Strich vom Werfer zum Ziel fällt weg. Treffer mit Splittern, gegen ballistische Bomben fast doppelt so gross, mit zweitem Ring und dunkler Wolke. Die Spur lebt nur auf der Seite (`SAM_TRAIL` in `src/06_view.js`); die Simulation gibt dem Effekt nur mit, was abgefangen wird (`sam`, `t`). Szene 159.
- **Kosten:** höchstens eine Abfangrakete pro Bombe, je bis 40 Punkte Rauch aus einem Vorrat, Farben einmal gebaut.

## 29.11.2026: Langes Spiel nach dem zweiten Testspiel
- **Wunsch** (vier Sprachnachrichten): Handelsschiffe zu stark und zu viele, Fabriken nutzlos, Forschung zu lang, Flugzeuge mit zu kurzer Reichweite, Hyperschall macht die Flugabwehr nutzlos, Radar-Ausbau bringt nichts, niemand soll die ganze Welt nehmen müssen, grosse Reiche gezielt statt mit Riesenfronten knacken. Nichts grundsätzlich vereinfachen.
- **Geändert (nur im Langen Spiel):** höchstens 100 Handelsschiffe, seltener, dafür reicher; Fabriken bringen Gold pro Stufe; Forschung 41 % billiger, Unis schneller; Flugplatz und Träger reichen doppelt so weit; Hyperschall schwächer; Radar mit festem Preis und gleich viel Sicht pro Stufe; Sieg ab 40 %; **mit einer eroberten Stadt fällt ihr Umland**. Zahlen, Messung vorher und nachher: `doku/langes-spiel.md`, Abschnitt «Zweites Testspiel».
- **Nicht gemacht:** die Karte in 2D mit 3D-Look für das ganze Spiel (gehört zur Pixel-Version, eigener Schritt).

## 29.11.2026: Rohstoffe, Modus «Markt»
- **Wunsch:** Ein eigener Modus in der Rohstoff-Version, übersichtlich: Anlagen als eroberbare Punkte mit Übernahme (20/40/60 s), wenige Güter (Öl, Gold, Eisen, Getreide; Elektronik, Medikamente, Nahrung), ein Weltmarkt mit Preisen aus Angebot und Nachfrage, Marktleiste mit Kurve und Grund, Länderkarte, «?»; Markt nur jede Sekunde, wenig Speicher, Logik getrennt von der Anzeige. Normales Spiel und alte Rohstoff-Version unverändert.
- **Geändert:** Neue Dateien `src/03f_markt.js` (Regeln, im Worker) und `src/07d_markt.js` (Anzeige), nur im Rohstoff-Build. Kleine Haken: `src/03_game.js` (`game.markt`, Einkommen, Tick), `src/06_view.js` (eine Zeile zum Zeichnen), `src/07_ui.js` (Wahl «Wirtschaft» auf dem Startbildschirm, Klick aufs Land, «?», Taste R, Gold pro Sekunde abzüglich Einkauf), `src/template.html` (Leiste und Kurve), `src/03d_level.js` und `src/07c_neu.js` (Szenen mit Ländern). Szene 161. Regeln: `doku/markt.md`.
- **Entscheide:** Anlagen auf freiem Land liefern an den Weltmarkt (sonst stünden alle Preise am Anfang beim Vierfachen). Selbst gebaute Fabriken stellen die Ware ihres Landes her.
- **Geprüft:** `test/markt.js` und `test/markt_ui.js` (neu), Prüfsumme der Simulation im klassischen Spiel vorher und nachher gleich (`SUM=1 node test/stress.js`), `det.js`, `posture.js`, `res.js`, `neu.js`, `level.js`, `worker.js` (klassisch, «Vorkommen» und «Markt»).

## 29.11.2026: Pixel-Version steiler von oben, mit Zoom-Stufen
- **Wunsch:** Nur in der Version «Langes Spiel – Pixel»: Kamera steiler (etwa 60 bis 70 Grad), gleicher Pixel-Stil; Gebäude und Schiffe mit mehr Dach und Deck; Karte passend. Weit weg die bekannten Zeichen, nah die 3D-Modelle, dazwischen kurz überblenden, Schwellen mit Hysterese an einer Stelle. Flüssig auf einem Mittelklasse-Handy, auch auf der Erde.
- **Geändert:** `G.PIX_VIEW` (Blickwinkel), alle Gebäude angepasst, Schiffe neu von oben in 8 Richtungen (`src/06i_pixships.js`), Karte der Testseite angepasst; Zoom-Stufen `G.PIXLOD` (rein ab zz 2.4, raus unter 2.0, 250 ms Überblendung); erstes Bauen der Bilder auf mehrere Bilder verteilt. Szene 162 (beim Zusammenführen von 156 umbenannt). Einzelheiten in `doku/stil.md`, Messungen in `doku/leistung.md`.
- **Unverändert:** das normale Spiel, das normale Lange Spiel, «Rohstoffe», der Feldzug (Bildvergleich vorher und nachher: gleich) und die Simulation.

## 29.11.2026: Zufallskarte entfernt
- **Wunsch:** Die Zufallskarte auch noch raus.
- **Geändert:** Auf dem Startbildschirm gibt es nur noch die Erdkarten (Karte, Laden und Vorschaubild der Zufallskarte aus `src/07_ui.js`). Wer die Zufallskarte gespeichert hatte, bekommt beim nächsten Öffnen die erste Erdkarte. Der Kartengenerator `G.randomClassMap` (`src/01_map.js`) bleibt, weil die Tests ihn brauchen. Keine Szene in «Änderungen», weil es nichts Neues zu zeigen gibt.

## 29.11.2026: Spezialkarten entfernt
- **Wunsch:** Alle Spezialkarten raus.
- **Geändert:** Inselreich, Pangäa, Ringwelt, Zwei Welten und Seenplatte sind weg (`G.SPECIAL_MAPS` und `G.specialMap` aus `src/01_map.js`, Auswahl und Vorschaubilder aus `src/07_ui.js`). Auf dem Startbildschirm bleiben die Erdkarten und die Zufallskarte. Wer eine Spezialkarte gespeichert hatte, bekommt beim nächsten Öffnen die erste Erdkarte. Keine Szene in «Änderungen», weil es nichts Neues zu zeigen gibt.

## «Langes Spiel – Pixel» als eigene Version (28.11.2026, abends)
- **Wunsch:** Der Pixel-Stil nicht im normalen Langen Spiel, sondern als eigene Version wie «Rohstoffe», mit eigener Wahl auf dem Startbildschirm; das normale Lange Spiel und alle anderen Modi wie vorher. Dazu: Schiffe und Gebäude waren viel zu gross und lagen übereinander.
- **Geändert:** Eigene Seite `pixel.html` (`docs/pixel.html`), Modus «Langes Spiel – Pixel» auf dem Startbildschirm (wechselt die Seite); nur diese Seite enthält den Pixel-Code, `index.html` und `rohstoffe.html` zeichnen wie vor Runde 3. Szenen 153 und 155 nur dort. Grösse: Gebäude höchstens so breit wie der kleinste Gebäudeabstand, Schiffe höchstens so lang wie im normalen Stil, beides mittig auf ihrem Feld (doku/stil.md).
- **Geprüft:** Beim Start stehen keine Flugzeugträger, Schlachtschiffe oder Festungen; die Bilder von Runde 3 zeigten Einheiten, die ein Testskript für die Screenshots hingestellt hatte (die Uhr stand auf 0:00).

## Pixel-Stil im Langen Spiel (28.11.2026)
- **Wunsch:** Im Langen Spiel soll alles auf der Karte aussehen wie im Vorbild: Pixelbilder schräg von oben, gedämpfte Farben, Spielerfarbe nur als Akzent; klassisches Spiel, «Rohstoffe» und Feldzug bleiben wie sie sind.
- **Geändert (nur im Modus, `PIXEL = !!game.lang`):** Gebäude in fünf Bildern nach Stufe, alle Schiffe (8 aus dem Vorbild, Truppenboot und Abwehrschiff dazu), Seeminen, Züge und Schienen, Flugzeuge in 8 Richtungen, Granaten, Einschläge, Gold; Bauleiste, Baumenü und Ausbaukarte zeigen die Bilder. Raketen, Bomben und das Raketen-Silo folgen später. Regeln in `doku/stil.md`, Testseite `docs/pixel-test.html`. Szene 153. Klassisches Spiel Pixel für Pixel gleich (Screenshot vorher/nachher).

## 28.11.2026: Forschung mit Doppelklick starten
- Im Forschungsbaum startet ein Doppelklick auf ein Kästchen (oder ein zweites Antippen des gewählten Kästchens) die Forschung, ohne den Knopf «Erforschen» oben. Weil das erste Antippen die Erklärung über den Kästchen öffnet und sie nach unten rutschen, zählt der zweite Klick innerhalb von 450 ms für das zuerst gewählte Kästchen (`tselAt`, Ereignis `dblclick` auf `#modalCard` in `src/07_ui.js`).

## 28.11.2026: Stufen tiefer Gebäude von weitem nicht mehr sichtbar
- Herausgezoomt standen die Stufen-Zahlen auch bei tiefen Gebäuden (ab Stufe 3) und waren zu auffällig. Jetzt zeigt sich die Zahl herausgezoomt erst ab Stufe 6, und je höher die Stufe, desto früher: Stufe 10 ab Zoom 0.85, Stufe 30 ab 0.49, Stufe 100 ab 0.27 (`levelSeenAt` in `src/06_view.js`, vorher Stufe 3 ab 0.98). Etwas kleinere Schrift. Hineingezoomt (mit den vollen Zeichen) bleibt alles wie vorher.

## 28.11.2026: Gebäude-Symbole etwas kleiner
- Die Symbole der Gebäude auf der Karte (Städte, Türme, Häfen und so weiter) sind 12 % kleiner. Weit hineingezoomt (ab Zoom 7) wachsen sie nur noch langsam mit der Karte mit (hoch 0.6), statt gleich schnell (`iconScaleAt` in `src/06_view.js`). Schiffe nutzen dieselbe Grösse und sind darum auch etwas kleiner.

## 28.11.2026: Verdichten unten links, Forschung unten rechts
- Die Knöpfe + und − für das schnelle Verdichten standen rechts in der Mitte und sahen aus wie Zoom-Knöpfe. Jetzt sind sie unten links über dem Truppenfeld, als zwei runde Knöpfe mit Bild und Text: «Verdichten» (Punkte eng) und «Ausdünnen» (Punkte weit). Bedienung gleich wie vorher (antippen: einmal ziehen, lange drücken: bleibt an).
- Die Forschung («Langes Spiel») ist nicht mehr der Kolben oben in der Leiste, sondern ein blauer Knopf «Forschung» unten rechts. Auf dem Handy steht er in derselben Reihe wie die Verdichten-Knöpfe, auf dem Computer in der Ecke, die Meldungen rücken darüber.
- `#fabs` in `src/template.html`, Knöpfe in `src/07_ui.js` (`techFab`, `brMore`, `brLess`).

## 28.11.2026: Totaler Krieg nur noch mit Forschungspunkten
- «Totaler Krieg» (Heer, Stufe 5) kostet kein Gold mehr (vorher 300 Millionen), sondern wie jede Forschung Punkte: 900 Punkte in einer Uni (`src/04c_lang.js`, Feld `gold` am Eintrag weg). Nationen forschen ihn wie die anderen Schritte ihrer Stufe.
- Text der Szene «Langes Spiel» angepasst, `test/lang.js` prüft das.

## 28.11.2026: Eingenommene Stadt nicht mehr grau, wenn der Balken voll ist
- Fehler: Im «Langen Spiel» blieb eine eingenommene Stadt auf dem Bildschirm für immer grau, auch nachdem der weisse Ring (Balken) voll war. Grund: Die Simulation löscht `u.taken`, aber der Spiegel auf der Seite bekam das Löschen nie mit (`src/05b_sync.js` schickte nur Felder, die da sind).
- Neu: Ein gelöschtes Feld geht als `{ $X: 1 }` hinüber, der Spiegel löscht es auch. Das gilt für alle Felder, nicht nur für Städte.
- Die Stadt ist nur noch grau, solange der Balken läuft (`T - u.taken < G.LANG.occTicks` in `src/06_view.js`), und wird nicht erst beim nächsten 5-Sekunden-Schritt wieder farbig. Die Spielregeln bleiben gleich.

## 28.11.2026: Karte «Erde (leicht)» für Computer mit wenig Arbeitsspeicher
- Wunsch: Auf dem PC des Besitzers war der Arbeitsspeicher voll und die Erde hing immer wieder kurz, auch allein. Lieber länger laden und weniger Speicher.
- Gemessen: Die Erde braucht in Chrome rund 2.1 GB (vor dem Worker vom 24.11. 1.7 GB, weil die Karte seither zweimal vorliegt). Der Speicher wächst im Spiel nicht weiter.
- Neu: Neben «Erde» steht die Karte «Erde (leicht)»: dieselbe Welt mit halber Breite und Höhe (2800 x 1451, ein Viertel der Felder). Sie entsteht beim Laden aus denselben drei Bildern (`G.lightEarth`, `G.halveEarth` in `src/01_map.js`): Ein Block aus 2 x 2 Feldern wird Land, wenn mindestens zwei Land sind, mit dem häufigsten Gelände, allen Flüssen, Schnee nach Mehrheit, mittleren Kosten und mittlerer Höhe. Pfützen aus 1 bis 3 Wasserfeldern werden Land (die Erde hat keinen See unter 6 Feldern), Inseln zählen ab 25 Feldern. Gleiche 176 Nationen, gleich viele Bots.
- Ergebnis: Chrome im Spiel 1.6 statt 2.1 GB, Tick 5.9 statt 12.8 ms, Laden etwa halb so lang. Nur eine Erde liegt im Speicher, die andere wird beim Wechsel verworfen. Nicht in der Version «Rohstoffe» (ihr Länderraster passt nur zur ganzen Erde).
- Preis: gröbere Küsten, Entfernungen in Feldern halb so lang (Reichweiten und Bomben decken mehr Welt ab).
- Tests: `node test/sea.js erde-leicht` (300 Seerouten, alle gefunden), `test/load.js` lädt auch `erde-leicht`.

## 28.11.2026: Mehrspieler ohne Hänger, wenn das Internet kurz stockt
- Problem: Der Gast spielte jeden Zug, sobald er da war, und hatte keine Reserve. Stockte die Leitung kurz (im echten Internet oft 0.2 bis 0.7 s), blieb sein Spiel stehen und sprang danach mit 2- bis 8-fachem Tempo nach. Gemessen mit nachgestellten Aussetzern: 10 Hänger über 250 ms pro Minute, der längste 0.7 s.
- Lösung (`mpRate` in `src/07_ui.js`): Der Gast hält 3 Züge (0.6 s) in Reserve. Sind weniger da, läuft er etwas langsamer (bis halbes Tempo), sind mehr da, etwas schneller (bis 4-fach), in kleinen Schritten statt Sprüngen. Der Gastgeber holt nur noch sanft auf (höchstens 4-fach statt 8-fach). Danach: 0 Hänger, der längste 0.18 s. Spielregeln unverändert.
- Preis: Beim Gast kommt die eigene Bewegung rund 0.4 s später auf dem Bildschirm an.

## 28.11.2026: Kein Standbild mehr, wenn der Gastgeber ein anderes Fenster offen hat
- Problem: Lag das Spielfenster des Gastgebers im Hintergrund (anderes Programm davor, minimiert), hielt der Browser die Bildschleife an. Dann lief beim Gastgeber das Spiel nicht weiter, nach 12 Zügen schickte er keine Züge mehr, und bei den Gästen fror das Bild ein.
- Lösung: Ein kleiner Worker gibt den Takt (`G.bgTimer` in `src/08_net.js`), denn Timer im Worker bremst der Browser im Hintergrund nicht. Daran hängen die Züge des Gastgebers (nach der Uhr, alle 200 ms, mit Aufholen), das Lebenszeichen zum Vermittler und im Mehrspieler das Weiterrechnen ohne Bild (`bgStep` in `src/07_ui.js`). Gezeichnet wird erst wieder, wenn das Fenster vorne ist. Spielregeln unverändert.
- Test: `node test/net.js` prüft neu, dass der Gast weiterspielt, während der Gastgeber im Hintergrund ist.
- Grenze: Auf iPhone und iPad hält Safari eine Seite im Hintergrund ganz an, dagegen hilft das nicht.

## 28.11.2026: Unis gut sichtbar, Punkte im Forschungsbaum
- Man merkte im Spiel nicht, dass man für die Forschung eine Uni braucht. Neu:
  - Bauleiste, Gruppe «Gebäude» (und Baumenü): Knopf «Uni». Er öffnet die Liste aller eigenen Städte mit dem Knopf «Uni bauen» (`showUnis` in `src/07_ui.js`, Aktion `unib:<Feld>`).
  - Im Forschungsfenster ohne Uni ein deutlicher Hinweis mit Knopf, mit Uni der Knopf «Unis (n von 3)».
  - Auf der Karte trägt eine Stadt mit Uni einen blauen Kolben, auch weit herausgezoomt (`src/06_view.js`).
- Jedes Kästchen im Forschungsbaum zeigt die Punkte: Preis («120 P»), laufend den Stand («45/120»), beim Totalen Krieg das Gold.
- Szene 151.

## 28.11.2026: Eigenes Symbol für den Sprengbomber
- Streubomber und Sprengbomber hatten in der Bauleiste dasselbe Symbol. Der Sprengbomber hat jetzt ein eigenes (`G.ICON.heavy`, schwerer Bomber mit vier Triebwerken), auch in der Flottenliste.

## 28.11.2026: Forschungspunkte immer sichtbar (Langes Spiel)
- Neben dem Gold steht die Forschung (`#statTech`, `showTechStat` in `src/07_ui.js`): Punkte der laufenden Forschung / Preis, Prozent, Punkte pro Sekunde (mit Forschungsgeld), «+N», wenn mehrere Unis forschen. Antippen öffnet das Forschungsfenster.
- Im Baum und in der Stadtkarte stehen neben den Prozent die Punkte. Szene 150.
- Ein angetipptes Kästchen zeigt einen Balken und «Du hast / Braucht / Fehlt» (Punkte, beim Totalen Krieg Gold) und wie lange es mit der Uni etwa dauert (`techNeed`). Die Knöpfe fürs Forschungsgeld brechen auf dem Handy um.

## 28.11.2026: Nationen setzen Verteidigungsposten weiter innen
- Vorher stand der Posten direkt auf der Grenze zum Angreifer und fiel meist sofort. Jetzt steht er etwa zwei Radien weiter innen, Richtung Mitte des Landes (`AI.inland` in `src/05_ai.js`).
- Gemessen (3 Karten, 60 Bots, 20 Nationen, 15 Minuten): in den ersten 30 Sekunden verloren vorher 83 %, nachher 57 %.

## 28.11.2026: Langes Spiel, Masse allein gewinnt nicht (Paket 9)
- Besetztes Land und eroberte Städte zählen 5 Minuten kaum oder gar nicht ins Truppen-Limit. Die Stadt ist ausgegraut, mit einem Kreis, der sich füllt.
- Kriegsmüdigkeit, ein Limit mit mehr Gewicht auf Städten, + 1 % Limit pro Forschung (höchstens 25 %).
- Forschungsgeld im Forschungsfenster: Gold macht die Unis bis 3-mal so schnell.
- 3. Fassung: kein Zeitlimit, besetzt nur 2 Minuten, Bremsen laufen ab Minute 35 bis 45 aus, neu «Totaler Krieg» für 300 Millionen Gold (Land und Städte sofort deins).
- 2. Fassung: Die Bremsen sind gelockert, es gibt mehr Gold (× 1.5, dazu Gold pro Stadtstufe), Sieg ab 60 % der Welt, und nach 60 Minuten gewinnt das grösste Land.
- Ganz beschrieben in `doku/langes-spiel.md` (Paket 9). Szene 149.

## 28.11.2026: Einstellungen mit Ton und Tasten
- Neues Fenster «Einstellungen», erreichbar im Menü während des Spiels und auf dem Startbildschirm.
- Ton: Musik und Töne ein/aus, dazu drei Regler (Gesamt, Musik, Töne) von 0 bis 100 % (`G.Audio.vol`, `cfg.vol`).
- Tastenkürzel neu belegen: Taste anklicken, neue Taste drücken; schon vergebene Tasten tauschen. Fest bleiben R, Enter, Rücktaste, Esc, Leertaste, Zahlen und + / −. Gespeichert in `cfg.keys` (alte Taste -> neue Taste), umgerechnet in `keyIn` in `src/07_ui.js`. Die Liste der Tasten (?) zeigt die eigene Belegung.
- Szene 148 in «Änderungen».
- Menüs und Fenster lassen sich bis ganz nach unten scrollen, auch auf dem Handy (Höhe nach `100dvh`, Platz unten).

## Spielmodus «Langes Spiel», Paket 6b: Flotte (27.11.2026)
- **Wunsch:** Das U-Boot mit Raketen fehlte noch, dazu der Rest der Marine.
- **Geändert (nur im Modus):** U-Boot feuert mit «Raketen-U-Boot» selbst Marschflugkörper und, wenn erforscht, Atombomben (Zweitschlag; am 27.11. aus zwei Stufen eine gemacht, es gibt nur ein U-Boot), Abwehrschiff, Radarschiff, Marineinfanterie; Nationen bauen U-Boote und Minen. Szene 135.

## Spielmodus «Langes Spiel», Paket 8: Inseln als Stützpunkte (26.11.2026)
- **Wunsch:** Wichtige kleine Inseln (deine Liste von 25) bleiben auf der Erde, mindestens so gross, dass Hafen und Flugplatz Platz haben; Nationen starten nicht dort.
- **Geändert (nur im Modus, nur auf der Erde):** eigene Erde mit den Inseln, Scheibe von 4 Feldern Halbmesser, Nationen weichen aus. Klassische Erde unverändert.

## Spielmodus «Langes Spiel», Paket 7: Im eigenen Land (26.11.2026)
- **Wunsch:** Stösse nahe grosser Städte stärker, dichte versorgte Abschnitte mit mehr Schwung; Waffen in Fabriken bauen, Fabriken werden Ziele.
- **Geändert (nur im Modus):** Schwung + 0.15 aus versorgtem Land, Dichte zählt ohne Versorgung nur zu 60 %; Atomwaffen baut die nächste Fabrik (ohne doppelt so lange, Verlust kostet die halbe Zeit). Szene 134.

## Spielmodus «Langes Spiel», Paket 6: Marine (26.11.2026)
- **Wunsch:** U-Boot, das man erst sieht, wenn es feuert; Sonar und Zerstörer dagegen; schwerere Kriegsschiffe mit klaren Rollen; mehr Gold aus dem Seehandel; Seeminen; Flugzeugträger; Forschungszweig Marine.
- **Geändert (nur im Modus):** U-Boot (Schiffsklasse 2), Flugzeugträger (Klasse 3, ein Flugplatz auf See), Seeminen (`UT.MINE`), Sonar; Kriegsschiffe × 1.5 Punkte und Unterhalt, Handelsschiffe × 1.5 Gold; Forschungszweig Marine. Szene 133. Klassisches Spiel unverändert (Prüfsumme gleich).

## Spielmodus «Langes Spiel», Paket 5: Luftwaffe (26.11.2026)
- **Wunsch:** Flugplatz mit Reichweite, Bomber auf die Front, Abfangjäger, Tarnbomber gegen Mauern aus Flugabwehr, ohne dass ihn eine Flugabwehr der Stufe 2 sofort abschiesst.
- **Geändert (nur im Modus):** Flugplatz (Taste 9), Flugzeuge fliegen selbst hin und zurück; Bomber mit Streubombe, Tarnbomber mit Atom- oder Wasserstoffbombe (nur mit Forschung, Viertel der Reichweite, 3 s Erfassen, 2 Treffer), Aufklärungsflugzeug, Abfangjäger, Luftbrücke; Warthog im Umkreis eines Flugplatzes. Szenen 131, 132.

## Spielmodus «Langes Spiel», Paket 4: Forschung (26.11.2026)
- **Wunsch:** Forschung mit Unis statt Gold, Stufen nach Spielzeit gegen das Davonrollen, Entweder-oder statt alles, Doktrin als erste Wahl, Technik an Verbündete weitergeben.
- **Geändert (nur im Modus):** Uni als Ausbau der Stadt (ab Stufe 5, höchstens 3); Forschungsbaum mit Doktrin, Aufklärung, Abwehr, Raketen, Atomwaffen, Heer (`G.TECH`); Flugabwehr, Radar, Waffen und Schutzräume brauchen Forschung; Forschung der Nachbarn sichtbar; schenken und verkaufen an Verbündete; Nationen bekommen die Stufen nach Zeit. Szene 130.

## Spielmodus «Langes Spiel», Paket 3: Nebel, Aufklärung, Bündnisse (26.11.2026)
- **Wunsch:** Wissen ist eine Ressource: Nebel, Radar, Spione; Bündnisse sollen mit der Zeit wertvoller werden; Stützpunkte beim Partner.
- **Geändert (nur im Modus):** Nebel ab etwa 50 Feldern vom eigenen Land (nur Anzeige), Truppen dort als Schätzung; Radar (Taste X); Spion für 500K; Bündnis teilt nach 5 Minuten die Sicht, nach 15 Minuten Radar und Stützpunkte; Stützpunkte zahlen Pacht und gehen nach dem Bruch an das Gastland. Szenen 128, 129.

## Spielmodus «Langes Spiel», Paket 2: Bomben, Raketen, Bedienung (26.11.2026)
- **Wunsch:** Atomwaffen als Abschreckung statt als normale Bombe; den Krieg tragen konventionelle Waffen; Reichweite ab dem Silo; Waffenleiste und geplante Schläge, die gleichzeitig einschlagen.
- **Geändert (nur im Modus):** Atomwaffen teurer, später erlaubt, im Silo scharfzumachen (für alle sichtbar), Ächtung nach dem Einsatz, Zweitschlag, ☢ für Atommächte; Streubombe, Bunkerbrecher, thermobare Bombe, Kurzstreckenrakete; Marschflugkörper nimmt ein Viertel der Stufen; Reichweite je Waffe ab dem Silo, Silo antippen wählt es; Taste R für die Waffenleiste, Shift + Klick plant Schläge, Enter feuert sie zusammen. Szenen 126, 127; die Szenen 121, 124 und 125 erlauben Atomwaffen sofort.

## Spielmodus «Langes Spiel», Paket 1f: Bomben auf Städte, Evakuieren, Schutzräume (26.11.2026)
- **Wunsch:** Man sieht die Bombe kommen und soll etwas tun können; eine Stadt hat Bevölkerung, ein Treffer nimmt Stufen und Leute, evakuiert sterben weniger, das Wachstum kommt danach langsam zurück.
- **Geändert (nur im Modus):** Treffer nehmen Stufen (Sprengkopf ¼, Atombombe ½, Wasserstoffbombe alle) und töten die Bevölkerung; Knopf «Evakuieren» bei einer anfliegenden Bombe (33 % Tote, 60 s kein Wachstum, dann 3 Minuten Erholung); Schutzräume als Ausbau der Stadt (250K, halber Schaden). Szene 125.

## Spielmodus «Langes Spiel», Paket 1e: zwei Flugabwehren (26.11.2026)
- **Wunsch:** Nicht mehr eine Flugabwehr auf Stufe 10 stapeln, die alles aufhält.
- **Geändert (nur im Modus):** kleine Flugabwehr (Taste 6) nur gegen Marschflugkörper, 2 Schüsse pro Stufe; Raketenabwehr (Taste J) nur gegen Atom- und Wasserstoffbomben und Sprengköpfe, 1 + ⌊Stufe / 4⌋ Schüsse, schnelleres Nachladen mit der Stufe; mehrere nahe beieinander laden langsamer nach. Szene 124.

## Spielmodus «Langes Spiel», Paket 1b bis 1d: Marsch, Grenze, Abnutzung, Eingraben (26.11.2026)
- **Wunsch:** Ein grosser Angriff braucht Vorbereitung, die der Gegner sieht; Drohen soll nicht gratis sein; Verteidigen billiger als Angreifen.
- **Geändert (nur im Modus):** Marsch halb so schnell, Schienen etwas weniger stark; fremde Dichte nur nahe der eigenen Grenze sichtbar; Meldung «Truppen sammeln sich an deiner Grenze»; Abnutzung überdichter Frontzellen ab Minute 20, gemildert durch Versorgung; Eingraben in 2 Minuten (Angreifer braucht etwa das Dreifache); Verteidigungsposten grösser und stärker. Neue Datei `src/04c_lang.js`, Szenen 122 und 123, `node test/kampf.js lang`. Klassisches Spiel gleich (Prüfsumme 1139506161).

## Spielmodus «Langes Spiel», Paket 1a: die Welt wirkt grösser (26.11.2026)
- **Wunsch:** Ein ruhigerer, taktischer Modus mit Runden von etwa 70 Minuten; das Meer und die Entfernungen sollen im Verhältnis zum Land grösser wirken.
- **Geändert:** Dritter Spielmodus «Langes Spiel» (`opts.lang`). Darin Schiffe ×0.5, Bomben und Abwehrraketen ×0.4, Reichweiten von Flugabwehr, Kriegsschiffen und Häfen ×0.5 (`G.LANG`). Züge und Granaten haben ein eigenes Tempo (`pace0`), damit sie gleich bleiben. Das klassische Spiel bleibt gleich (Prüfsumme von `SUM=1 node test/stress.js welt 100` vorher und nachher 1139506161). Szene 121, Test `node test/lang.js`, Regeln in `doku/langes-spiel.md`.


## Handy flüssiger, Spiel unverändert (26.11.2026)
- **Wunsch:** Alles durchgehen, damit nichts laggt, auch auf dem Handy; das Spiel soll sich nicht verändern; die Handy-Version darf etwas weniger schön, aber nicht schlecht aussehen; PC und Handy sollen weiter zusammen spielen können.
- **Geändert:** Schärfe auf Touch-Geräten höchstens 1.5 und automatisch tiefer bei Ruckeln; Namen auf der Karte verteilt platziert und ihre Breite gemerkt; Warteliste der Suchen wächst bei Bedarf (beim Zusammenführen am 29.11. weggelassen: `main` löste das am 27.11. schon mit `qFor`, ebenso die Bodenfarben); Bodenfarben auf der Seite nur ohne Grafikkarte. Neue Tests `test/handy.js` und `test/geraete.js`. Zahlen in `doku/leistung.md`.
- **Nicht geändert:** Spielregeln und Ablauf, alle Prüfsummen gleich. Darum keine Szene in «Änderungen».
## Unbenutzte Namen entfernt (26.11.2026)
- **Wunsch:** Reste aus der Code-Prüfung entfernen.
- **Geändert:** `G.CITY_MAX_LEVEL` (`src/04_units.js`), `G.TRAIN_GOLD` (`src/04b_rail.js`), `G.hidFromMe` und `G.shipArt` (`src/06_view.js`) sowie `G.SyncOut` (`src/05b_sync.js`) gelöscht. Kein Code und kein Test hat sie benutzt.
- **Nicht geändert:** `G.FEAT` bleibt, es beschreibt die Bits von `map.feat`. Die Rohstoffe-Bedienung in der klassischen Version bleibt vorerst drin, weil beide Versionen denselben Code teilen.
## Prüfung: Test zum Richtungsangriff, Seite «Rohstoffe» (26.11.2026)
- **Wunsch:** Den ganzen Code nach Fehlern und nach Zeug durchsuchen, das geladen wird, obwohl es im Spiel nicht vorkommt.
- **Geändert:** `test/pfeile.js` prüfte beim Richtungsangriff einen geraden Streifen, der Angriff öffnet sich aber absichtlich als Fächer (`G.THRUST.fan`). Seit die Bots schneller wachsen, kam der Angriff weiter und der Test schlug fehl. Der Test rechnet jetzt mit dem Fächer. `docs/rohstoffe/index.html` war nicht neu gebaut (Bombenzeichen ohne Nieten fehlte) und ist jetzt aktuell.
- **Nicht geändert:** Spielregeln.
## Neue Zeichen für Atom- und Wasserstoffbombe (25.11.2026)
- **Wunsch:** Die Atombombe sah schlecht aus (runde Kugel), die Wasserstoffbombe als Stern komisch. Vorlage war ein Bild des Besitzers mit zwei historischen Bomben: oben die eiförmige für die Atombombe, unten die lange für die Wasserstoffbombe.
- **Geändert:** Atombombe: dicker, eiförmiger Körper (wie Fat Man) mit vollem Kastenleitwerk, einer Naht in der Mitte und einer Kante an der Nase. Wasserstoffbombe: langer, massiver Körper mit runder Nase, zwei Ringen und einem Schwanzkegel mit zwei schräg nach hinten gezogenen Flossen; die dritte Flosse ragt hinten als Kante heraus (wie bei der Mk-17). Beide schräg im Fallen. Drei Entwürfe vom selben Tag (Zar-Bombe, beide als Little Boy, beide mit offenem Kastenleitwerk) sind damit ersetzt. Nieten auf beiden waren am 25.11.2026 kurz drin und sind auf Wunsch am 26.11. wieder weg. Gilt überall, wo die Zeichen vorkommen (Bauleiste, Baumenü, Zielen). Szene 116 in «Änderungen».
- **Nicht geändert:** Spielregeln, das Bild der fliegenden Bombe auf der Karte.


## Schiffe in den ersten 10 Levels grösser (25.11.2026)
- **Wunsch:** Die Schiffe sollen besonders in den ersten 10 Levels grösser sein.
- **Geändert:** In den Levels 1 bis 10 werden alle Schiffe 1.6-mal so gross gezeichnet (`SHIP_BOOST` in `src/06_view.js`, wirkt über `shipPx`). Nur das Bild ändert sich, nicht die Spielregeln. Im freien Spiel und ab Level 11 bleibt alles wie vorher.
- **Keine Szene** in «Änderungen»: Die Szenen laufen als eigene Levels (ab 101), dort würde die Änderung nicht greifen.
## Bots breiten sich etwas schneller aus (25.11.2026)
- **Wunsch:** Die Bots sollen sich ein bisschen schneller ausbreiten.
- **Geändert:** Ein Bot handelt jetzt alle 21 bis 39 Ticks (vorher 28 bis 52) und schickt pro Zug 40 % statt 30 % seiner freien Truppen auf freies Land (`src/05_ai.js`, `bot`). Grösse des Bot-Reichs (`cap`) und Reserve sind gleich geblieben, sie wachsen nur früher dorthin.
- **Nicht geändert:** Nationen, Angriffe der Bots auf Nachbarn, alle anderen Regeln.
## Leistung: Abgleich mit dem Auftrag, Dichte geprüft, Speicher (24.11.2026, Abend)
- **Wunsch:** Den Auftrag «Leistung» mit dem heutigen Stand vergleichen und ergänzen, was fehlt; die Dichte besonders prüfen, ohne sie wegzunehmen.
- **Gemessen:** Neue Messbank `test/phasen.js`. Auf der Erde geht ein Tick zu 77 % in die Eroberung, 14 % in die Dichte, 7 % in die Bots. Die Dichte bleibt (Urteil und Zahlen in `doku/leistung.md`).
- **Geändert:** Taschen-Suche der Dichte nur, wenn Zellen kommen oder gehen (0.40 statt 0.77 ms pro Tick auf der Erde). Liste der geänderten Felder wächst bei Bedarf (64 MB weniger auf der Erde). Kleine Aufräumung im Dichte-Schatten (keine Kopie pro Reich und Sekunde). Datum «25.11.2026» in Doku und Kommentaren auf 24.11.2026 berichtigt.
- **Nicht geändert:** Spielregeln. Prüfsummen gleich, `det.js` (alle Varianten), `posture.js`.
## Schüsse bereit auf der Bauleiste (25.11.2026)
- **Wunsch:** Auf den Bomben-Symbolen soll stehen, wie viele man abschiessen kann; bei der Flugabwehr nicht die Anzahl Türme, sondern die gesamte Anzahl.
- **Geändert:** Bomben zeigen die geladenen Silo-Schüsse (gold, rot 0 beim Nachladen), Flugabwehr die Summe der Stufen (`ownBadge`). Szene 120.

## Hohe Stufen von weitem (25.11.2026)
- **Wunsch:** Je höher die Stufe eines Gebäudes, desto weniger muss man hineinzoomen, um sie zu sehen; Stufe 30 schon viel früher.
- **Geändert:** Die Zahl erscheint ab Zoom 1.2 · √(2 / Stufe) statt für alle erst ab 1.2 (`levelSeenAt` in `06_view.js`). Szene 119.

## Silo zeigt das Nachladen (25.11.2026)
- **Wunsch:** Nach einem Abschuss soll beim Raketensilo stehen, wie lange es noch bis zum Nachladen dauert, ähnlich wie beim Bauen, aber unterscheidbar.
- **Geändert:** Dunkler Ring mit einem Teil pro Schuss, rot füllend, Sekunden darunter; nur beim eigenen Silo und nur solange es nachlädt (`reloadRing`). Szene 118.

## Reichweiten aller Flugabwehren, Fabriken und Häfen (25.11.2026)
- **Wunsch:** Fährt man mit der Maus über eine Flugabwehr, sollen die Kreise aller eigenen Flugabwehren erscheinen, ebenso beim Antippen und beim Wählen zum Bauen. Fabriken genauso, aber getrennt. Ganz herausgezoomt nicht, weit herausgezoomt schon.
- **Geändert:** `View.drawReach` zeigt bei Flugabwehr und Fabrik alle der gleichen Art, ab dem 1.4-Fachen der Gesamtansicht (`REACH_ALL_ZOOM`). Die Maus sucht nur unter den eigenen Gebäuden und nur, wenn sie sich bewegt (`hoverUnit`). Neue Szene 117 in «Änderungen». Schliesst man die Karte einer Flugabwehr oder Fabrik mit dem Kreuz, bleiben die Kreise stehen, bis zum nächsten Tipp auf die Karte. Später am selben Tag kamen die Häfen dazu (Kreis: wie weit ihre Handelsschiffe fahren).

## Bereich «Änderungen» und ruhige Dichte (24.11.2026)
- **Wunsch:** Jede Änderung im Spiel selbst ansehen können, wie Levels aufgelistet: antippen, und die Änderung läuft gleich vor einem ab (das Boot fährt, die Schienen sind da), mit einem kurzen Text unten, was geändert wurde, und man kann mitspielen.
- **Geändert:** Neuer Bereich «Änderungen» auf dem Startbildschirm mit 15 Szenen von 17. bis 24.11. (`neuheiten.md`). Ab jetzt bekommt jede sichtbare Änderung eine Szene (`CLAUDE.md`, Arbeitsablauf).
- **Dichte-Schatten:** Die dunklen Flecken bei den Nationen sprangen jede Sekunde und wirkten wie Ruckeln. Jetzt über etwa 6 s geglättet, nur 3 Stufen ab 1.4-fach, eine Stufe wechselt erst mit Abstand (`aufstellung.md`).

## Pfeile planen, Bahn-Lieferungen und Häfen nach Stufe immer an (24.11.2026)
- **Wunsch:** Die drei Schalter auf dem Startbildschirm sollen weg, alles immer an.
- **Geändert:** Die Schalter «Angriffe planen», «Bahn: Lieferungen» und «Häfen nach Stufe» sind vom Startbildschirm entfernt. `playOpts` gibt immer `pfeile`, `bahn` und `hafen` an; auch Mehrspieler und Levels. Die Optionen in `G.Game` bleiben für Tests.
- **Nicht geändert:** Spielregeln, darum `det.js` und `posture.js` gleich.

## Schnell verdichten, neue Bau-Tasten, Knopf «?» (24.11.2026)
- **Wunsch:** Verdichten und Ausdünnen ging nur über den Knopf oben rechts, Pinsel wählen und unten links «Fertig». Es soll mit einem Zug gehen, einmal am Bildschirm und einmal mit einer Taste. Die Bauleiste soll zuerst die Zahlen haben, Spezielles rechts. Oben rechts ein Knopf mit allen Kürzeln.
- **Geändert:** `V` halten verdichtet, Shift + `V` dünnt aus, Loslassen beendet. Knöpfe + und − rechts am Rand (ein Strich, lange drücken bleibt an), Doppeltippen und halten verdichtet. Bau-Tasten: `8` Schlachtschiff, `9` Marschflugkörper, `0` Atombombe, `H` Wasserstoffbombe, `M` MIRV, `Z` und `X` ganz rechts; Ton neu `O`. Knopf **?** (auch Taste `?`) zeigt alle übrigen Kürzel und blendet sie an den Knöpfen ein.
- **Nicht geändert:** Spielregeln und Befehle (`mesh` wie bisher), darum `det.js` und `posture.js` gleich.

## Leistung: Simulation im Worker, Karte auf der Grafikkarte, keine Spitzen mehr (24.11.2026)
- **Wunsch:** Das Spiel laggt, OpenFront läuft auf gleich grossen Karten flüssiger. Den Code sauber machen.
- **Ursache, gemessen:** Simulation, Nachmalen der Karte und Bild liefen im selben Thread. Ein Tick (auf der Erde 18 bis 45 ms) und das Nachmalen (bis 88 ms) hielten zehnmal pro Sekunde das Bild an. Dazu rechnete die Dichte-Schattierung einmal pro Sekunde alles neu (bis 100 ms). OpenFront rechnet seine Simulation in einem Worker.
- **Geändert** (Einzelheiten in `leistung.md`):
  1. Dichte-Schattierung über die Bilder verteilt, Kartenmalen mit einem Zeitbudget pro Bild.
  2. Die Simulation läuft in einem Web Worker. Die Seite liest einen Spiegel mit demselben Prototyp (`src/05b_sync.js`, `src/08b_host.js`). `?worker=0` lässt sie auf der Seite.
  3. Die Karte färbt die Grafikkarte (WebGL 2, `src/06b_gl.js`). Ohne Grafikkarte bleibt das 2D-Bild.
- **Ergebnis auf der Erde:** 95 % der Bildabstände 16.7 statt 33 ms, der längste 50 statt 117 ms. Die Simulation hält das Tempo.
- **Nebenbei behoben:** Die Anzeige konnte über `postDens` das Spiel verändern (siehe `mehrspieler.md`). Dichte-Stufen von Zellen, die ein Reich verlassen hat, blieben stehen. Ein Allianzwechsel malte die Grenzen aller Reiche neu statt nur der betroffenen. Die Meldung «Seehandel bringt …» setzte einen Zähler im Spiel zurück, jetzt zählt die Anzeige selbst (`shipTotal`).
- **Neu:** `test/worker.js`, `test/gl.js`. `test/net.js` spielt jetzt ein Gerät mit Worker gegen eines ohne. Die Browser-Tests, die ins Spiel greifen, öffnen die Seite mit `?worker=0`.

## Schlachtschiff fährt flüssig (24.11.2026)
- **Wunsch:** Das Schlachtschiff ruckelt beim Fahren.
- **Ursache:** Zwischen zwei Ticks schätzte das Bild die Fahrt mit vollem Tempo, die Simulation fährt das Schlachtschiff aber mit 60 % (auf Patrouille 36 %). Es lief jedes Bild voraus und sprang beim nächsten Tick bis 0.23 Felder zurück, fast bei jedem Tick.
- **Geändert:** `stride` merkt sich das Tempo des Ticks (`u.sr`), das Bild gleitet genau damit. Gemessen: 0 statt 198 Rückwärtssprünge auf 200 Ticks. Hilft auch Massengut- und Containerschiffen und Schiffen auf der Rückfahrt.

## Aufgeräumt: weniger Meldungen, weniger Kreise, Schiffe einheitlich (24.11.2026)
- **Wunsch:** zu viel Text unten rechts (z. B. nach dem Einnehmen einer Stadt), zu viele Reichweiten-Kreise (alle Häfen, alle Fabriken, alle Verteidigungen), Grössen der Bilder passen nicht zueinander, vor allem Schiffe.
- **Meldungen:** Was man selbst einnimmt (Gebäude erobert, Verteidigungsposten zerstört, Gegner erobert oder eingekreist) gibt keine Meldung mehr; das Gold zeigt die Karte. Verluste und Warnungen bleiben.
- **Kreise:** nur noch die Reichweite des angetippten Gebäudes (Karte offen) und beim Platzieren der Kreis des neuen Gebäudes plus das eigene Gebäude derselben Art mit der grössten Reichweite. Häfen nur noch ein Kreis (der äusserste). Beim Platzieren einer Stadt oder eines Hafens nur die nächste Fabrik markiert. Eigene Verteidigungsposten und Flugabwehr zeigen ihren Kreis nicht mehr dauernd; fremde Verteidigungsposten weiter während eines Kampfs mit dem Besitzer.
- **Schiffe:** alle mit derselben Pixelgrösse (vorher 0.5 bis 0.85 je Art, das Schlachtschiff war kleiner als der Zerstörer). Längen: Boot 6, Frachter 11 und 12, Zerstörer 14, Containerschiff 16 (schlanker als vorher), Schlachtschiff 20. Beim Reinzoomen wachsen Schiffe nicht mehr über die Gebäudesymbole hinaus.

## Leistung: Zielsuche der Kriegsschiffe, Karte blockweise nachmalen, unsichtbare Schiffe (24.11.2026)
- **Wunsch:** Richtlinien zu Leistung und Aufbau (Kurzfassung in `CLAUDE.md`), Engpässe messen und die wichtigsten beheben.
- **Gemessen und geändert** (Einzelheiten in `leistung.md`): Kriegsschiffe suchen ihr Ziel über ein Raster der See statt über alle Einheiten. Mit 5000 Schiffen 15 statt 106 ms pro Tick, Ergebnis Zahl für Zahl gleich. Die Karte wird in Blöcken von 32 x 32 Feldern nachgemalt statt in einem Rechteck um alle Änderungen. Auf der Erde 3 bis 5 statt 16 ms pro Tick. Schiffe ausserhalb des Bildschirms werden nicht mehr gerechnet und ihre Spur nicht gemalt.
- **Neu:** `test/stress.js`, `test/stress_view.js`, `doku/leistung.md`.

## Schiffe als Pixelbilder, Bootsspur aus Kacheln (23.11.2026)
- Wunsch: Schiffe sahen fein und unruhig aus, nicht wie OpenFront; Containerschiffe zu klein; die Linie des Transportboots zu glatt.
- Alle Schiffe sind jetzt eigene kleine Pixelbilder auf dem Kachelraster (Besitzerfarbe, dunkler Rand, Schatten auf einer Seite), je Besitzer und Art einmal gezeichnet und gecacht. Das Containerschiff ist 22 Bildpunkte lang, doppelt so lang wie der Frachter.
- Die Spur des Transportboots ist eine Reihe von Kacheln in der Besitzerfarbe, an schrägen Schritten mit einer Treppenkachel geschlossen.
- Nachgebessert nach Rückmeldung: wieder das kurze Boot und die Bilder ohne Schattenreihe, Containerschiff 20 statt 18 Bildpunkte, alle Schiffe etwas kleiner, Schlachtschiff, Zerstörer und Massengutfrachter noch etwas mehr.
- Zweite Nachbesserung: Schlachtschiff kleiner (0.5), Transportboot als schlichte Kapsel, Bootsspur ruhiger: blasse Gebietsfarbe, 60 % deckend, gröbere Zellen auf dem Kartenraster, geschlossene Stufen.
- Granaten, Raketen, Mündungsfeuer und Treffer als Quadrate statt weicher Verläufe: weniger Rechenaufwand. Im Browser geprüft: Schüsse gehen vom vorderen Geschütz aus und treffen das Ziel auf 1 bis 2 Kacheln.

## Kriegsschiffe zurückrufen und lagern, Unterhalt, tiefes Wasser (23.11.2026)
**Wunsch des Besitzers:** Containerschiffe grösser; Schlachtschiffe auf Patrouille langsamer, weichere Drehungen; Schiffe zurückrufen können (Schiff anklicken, Hafen anklicken), im Lager halten und von dort wieder aussenden, statt sie herumfahren zu lassen; Unterhalt auf See; Schlachtschiffe nur in tiefem Wasser patrouillieren lassen.
**Geändert:** Auswählen, Senden und Zurückrufen per Klick (`shipTap` in `src/07_ui.js`, Befehle `ship` mit `s` und `dock`), Lager je Hafen (`port.store`, `storeOf`, `stored`), Auslaufen aus dem Lager gratis (Baumenü: «Neu bauen» für ein neues), Unterhalt (`G.SHIP_CLASS.upkeep`: 20 bzw. 60 Gold pro Tick), Patrouille des Schlachtschiffs nur in tiefem Wasser (`deep`, `deepNear`, `patrolPoint`) und mit 60 % Tempo (`patrol`), weiche Drehung (Zerstörer 0.07, Schlachtschiff 0.035 pro Bild), Containerschiff 1.9-mal, Massengutfrachter 1.35-mal so lang wie ein Frachter. Fremde Transportboote zeigen nur noch eine kurze Spur, die volle Linie nur bei eigenen und bei Booten, die zu dir fahren.
**Geprüft:** in der Simulation Bau, Unterhalt (12K in 60 s für den Zerstörer), Zurückrufen (im Lager nach 2 s), Auslaufen aus dem Lager (gratis) und Neubau (500K); Schlachtschiff: 40 Patrouillenpunkte, keiner zu flach. Im Browser: Schiff anklicken (Ring), Hafen anklicken, Schiff liegt danach im Lager.

## Zerstörer und Schlachtschiff, Handelsklasse nach Strecke, Transportboot, Schienen (23.11.2026)
**Rückmeldung des Besitzers:** Schienen springen herum; Containerschiffe sollen nicht immer kommen, kurze Strecken mit normalen Schiffen, und besser aussehen; Zerstörer mit kleinen Geschossen, kurzer Reichweite und nur in Sicht; dazu Schlachtschiffe: grösser, langsamer, mehr Leben, Raketen, sehen über Inseln und dünne Küsten, versenken vor allem Schiffe, kapern nicht. Transportboot: klare Linie dahinter, Fadenkreuz am Ziel, und es sah aus «wie ein Tampon».
**Schienen:** Im Browser nachgestellt (Züge Bild für Bild, Vorschau beim Bewegen, Schienen über 15 Minuten): kein Springen gefunden. Gefunden aber: Eine Fabrik verband jeden Bahnhof in Reichweite, auch den fremder, nicht verbündeter Länder; diese Strecken liefen quer durch andere Reiche und trugen keinen Zug des Besitzers. Jetzt nur eigene und verbündete Bahnhöfe (auch in der Vorschau).
**Handel:** Die Klasse folgt der Strecke (`shipFor`): kurze Fahrten immer mit dem Frachter, mittlere mit dem Massengutfrachter, weite mit dem Containerschiff, sofern der Hafen hoch genug ist. Neue Grafik: Frachter mit einer Ladung, Massengutfrachter mit drei Luken, Containerschiff mit bunten Containerreihen; Brücke hinten.
**Kriegsschiffe:** zwei Klassen (`G.SHIP_CLASS`, `u.cls`): Zerstörer und Schlachtschiff, Werte in `doku/spielregeln.md`. Sicht über Wasser (`seaSight`). Neue Grafik: Zerstörer schlank mit einem Geschütz, Schlachtschiff breit mit drei Türmen und Raketenzellen; Granaten als kleine helle Punkte, Raketen als kleine Rakete mit Schweif. Das Schlachtschiff hat Taste J; die Oberfläche führt es als eigenen Eintrag (Wert 7.5) und schickt «Kriegsschiff, Klasse 1».
**Transportboot:** Landungsboot von oben (Rampe vorn, Laderaum, Steuerhaus hinten), eine klare Linie über den ganzen bisherigen Weg, ein Fadenkreuz am Landeplatz.
**Nationen** bauen Häfen und Städte erst ab 2.5M Gold aus (ab 1M fehlte ihnen das Gold für Silos, dann auch für Tarntürme).
**Tests:** `test/pfeile.js` zählt für «nur im Band» keine Felder mehr mit, die als eingeschlossenes Stück an den Angreifer fallen (`capturePocket`).

## Neue Zeichen, Schienen-Vorschau beim Bauen, Landfarbe wie OpenFront (23.11.2026)
**Rückmeldung des Besitzers:** Fabrik und Hafen gefallen, die übrigen Zeichen nicht; Rakete wie eine Interkontinentalrakete, Flugabwehr wie eine Abfangrakete. Beim Platzieren sollen die Gleise grün leuchten, damit man sieht, zu welcher Fabrik eine Stadt gehört (wie OpenFront). Der Hintergrund scheint bei OpenFront schöner durch. Transportboot: Route, Aussehen und Zielkreis gefallen nicht.
**Geändert** (`src/06_view.js`, `src/07_ui.js`):
- Zeichen neu: Stadt (Haus mit Giebel und Hochhaus mit Fenstern), Verteidigungsposten (Schild), Silo (aufrechte Interkontinentalrakete mit Flossen), Flugabwehr (schlanke Abfangrakete schräg auf der Rampe), Tarnturm (Gespenst). Fabrik und Hafen bleiben. Ein Zeichen je Art, die Stufe nur als Zahl. Fenster und Türen als Löcher (Füllregel evenodd, auch in der Hotbar).
- Beim Platzieren einer Stadt oder eines Hafens leuchtet das Netz der nächsten Fabrik in Reichweite grün, und die neue Strecke zu ihrem nächsten Bahnhof ist hell vorgezeichnet; bei einer Fabrik die Strecken zu den Bahnhöfen um sie (`railPreview`).
- Landfarbe wie OpenFront: die Besitzerfarbe mit 85 % Sättigung zu 59 % über dem Gelände (vorher 67 %, volle Farbe, Hoch- und Gebirge zusätzlich aufgehellt).
- Transportboot: dunkler Rand, heller Aufbau, kürzere und dünnere Spur (16 Felder), kein Zielkreis mehr.

## Handel in drei Klassen, Kriegsschiffe zurückhaltender (23.11.2026)
**Wunsch des Besitzers:** Handelsschiff klein, wenig Gold, kurze Reichweite; dann grössere mit mehr Reichweite; Containerschiffe im späten Spiel mit grosser, aber begrenzter Reichweite, langsam, schwer zu kapern, viel Gold. Kriegsschiffe zu stark: sie sollen vor allem kapern und Transportboote abwehren, kleinerer Radius, und nur auf Boote schiessen, die einen selbst oder einen Verbündeten angreifen.
**Geändert:**
- `G.HAFEN.ships`: Frachter (ab Stufe 1, 350 Felder, ×1), Massengutfrachter (ab Stufe 3, 700, Tempo 0.8, ×1.6, 5 Treffer), Containerschiff (ab Stufe 8, 1400 als Obergrenze, Tempo 0.6, ×2.5, 12 Treffer). Die Grösseren fahren bevorzugt weit. Einzelheiten in `doku/testschalter.md`.
- Nationen bauen Häfen (und Städte) aus; vorher blieben ihre Häfen auf Stufe 1.
- Kriegsschiffe: Zielradius 70 statt 130 Felder (× Massstab); Transportboote nur, wenn sie zu einem selbst oder einem Verbündeten unterwegs sind.
**Gemessen** (Weltkarte, nur Computer-Spieler): nach 20 Minuten 1464 Frachter (Ø 52K), 120 Massengutfrachter (Ø 164K), 2 Containerschiffe (Ø 298K). In dieser Runde hatte eine Nation um Minute 25 die Welt erobert, danach gab es keinen Handel mehr (das bekannte Schneeball-Problem).

## OpenFronts Grössen im richtigen Massstab, Transportboot neu (23.11.2026)
**Rückmeldung des Besitzers:** Transportschiffe sehen schlecht aus, ihre Linien und Bewegung wirken verbuggt; nach dem Bau einer Fabrik gehen die Linien nicht zu den Städten.
**Gefunden:**
- Unsere Kachel ist grösser als OpenFronts (auf der Weltkarte S = 0.59). OpenFronts Zoom-Grenzen und Grössen waren ohne Umrechnung übernommen, also beim gleichen Ausschnitt fast doppelt so gross; Gebäude im Mindestabstand deckten sich und die kurzen Schienen dazwischen zu.
- Die Schienen werden gebaut (nachgestellt: zwei Städte und eine Fabrik, beide verbunden, grüner Punkt an der Stadt).
- Der Kurs eines Transportboots ist sauber (Kachel für Kachel, nie über Land, im Browser Bild für Bild gleichmässig). Aber der ganze, oft 300 bis 900 Kacheln lange Kurs blieb als dicke Linie stehen, voraus gestrichelt, bei allen Booten; das Boot selbst war ein kleiner Punkt.
**Geändert:** Zoom für Symbole, Schienen und Schiffe in OpenFronts Kacheln (`zz` = Zoom × S). Schiffe in OpenFronts Länge (Transportboot und Handelsschiff 5, Kriegsschiff 11 ihrer Kacheln). Transportboot: kurzes, rundes Boot in der Besitzerfarbe mit weissem Rand; dahinter nur eine kurze, auslaufende Spur (24 Kacheln); bei eigenen Booten ein kleiner Ring am Landeplatz.

## Symbole, Schienen und Zoom nach OpenFronts Regeln (23.11.2026)
**Wunsch des Besitzers:** Schienen und Symbole sollen sich im Aussehen noch mehr wie OpenFront verhalten; der Zoom mit dem Touchpad war viel zu langsam.
**Nachgesehen im OpenFront-Code** (Shader und Einstellungen, nur Regeln übernommen; die Zeichen sind unsere eigenen): Gebäude haben je Art eine Form (Kreis, Fünfeck, Sechseck, Achteck, Quadrat, Dreieck), gefüllt mit der Besitzerfarbe auf 65 %, Rand fast schwarz, weisses Zeichen; Grösse 60 px × Zoomfaktor (bis Zoom 1.2 30 % ohne Zeichen, bis Zoom 3 wachsend, bis 7 gleich, darüber mit der Karte), Flugabwehr 1.4×, Silo 1.55×, Hafen und Fabrik 1.08×. Schienen ab Zoom 1 eingeblendet, ab 3 ganz, eine Kachel breit; ab Zoom 6 zwei Schienen und eine Schwelle pro Kachel; fremde in einer dunklen Variante der Besitzerfarbe, eigene grau. Zoom: jeder Schritt × 600 / (600 + delta), ein Zusammenziehen auf dem Touchpad (Rad mit Strg) zählt zehnfach.
**Geändert:** so umgesetzt (`structIcon`, `iconScaleAt`, `drawRails` in `src/06_view.js`, Rad in `src/07_ui.js`). Damit sind auch die Formen je Art zurück, die ich am Mittag fälschlich durch gleiche Kreise ersetzt hatte. Zusätzlich zu OpenFront: Rad-Werte in Zeilen oder Seiten werden in Pixel umgerechnet.
**Im Browser angesehen** bei Zoom 1.1, 2, 3.5 und 8.

## Optik übersichtlicher, nach OpenFronts Regeln (23.11.2026)
**Wunsch des Besitzers:** optisch näher an OpenFront und viel übersichtlicher; Handels-, Kriegs- und Transportschiffe gefallen nicht, zu viele Meldungen, nicht zu sehen, wer angreift und wer verbündet ist, Schienen und Symbole nicht wie bei OpenFront.
**Nachgesehen im OpenFront-Code** (Regeln, keine Grafik übernommen; die Zeichen sind unsere eigenen): Gebäude als gefüllter Kreis in der Besitzerfarbe mit weissem Zeichen, weit draussen nur Punkte, Stufe als Zahl ab 2; Schiffe als kleine Formen in der Besitzerfarbe; Schienen erst nah, in der Besitzerfarbe; Meldungen kurz (etwa 8 s) und getrennt von einer Liste der Angriffe mit Gegenangriff-Knopf.
**Geändert** (`src/06_view.js`, `src/07_ui.js`, `src/template.html`):
- Gebäude: ein Kreis in einer tiefen Variante der Besitzerfarbe mit weissem Zeichen, gleich für alle Arten; eigene mit dünnem weissem Ring; Stufe als kleine Zahl darüber. Bis Zoom 1.2 nur ein Punkt. Vorher eigene Umrisse je Art, Zeichen und Ringe nach Stufe, grosse dunkle Abzeichen schon weit draussen.
- Schiffe: Kriegsschiff lang und spitz mit einem Geschütz, Handelsschiff kurz und rund mit hellem Ladestreifen, Transportboot klein mit weissem Rand; alle in der Besitzerfarbe, mit der Karte wachsend.
- Schienen: erst ab Zoom 2.5 eingeblendet, ganz ab 4, dünn, in einer hellen Variante der Besitzerfarbe (die eigenen hellgrau).
- Meldungen unten rechts, höchstens 3, 6 s; die gleiche Meldung nochmals zählt hoch («×2»). Links nur noch die Angriffe und Bündnis-Anfragen; ein Angriff auf dich hat einen Knopf für den Gegenangriff.
- Auf der Karte: Wer dich angreift, steht rot mit ⚔, immer sichtbar; Verbündete grün mit ✓ und Restzeit.
- Gelände unter der Landfarbe ruhiger: Hochland nur leicht, Gebirge deutlich heller.
**Im Browser angesehen** bei Zoom 1.15, 2.6 und 5.

## Dichte als milder Puffer, Gelände sichtbar, Kälte weg, Hotbar (23.11.2026)
**Wunsch des Besitzers:** Die ganze Front OpenFront-ähnlich, die Dichte ein sauberer, erkennbarer Puffer: nicht krass, vor allem gegen Überrennen, wer viel mehr hat, kommt trotzdem durch (verstärken später über den Skill-Tree). Gelände wie in OpenFront langsamer und teurer, aber man soll klar sehen, wo es riskant ist, keine unsichtbaren Flecken. Hotbar: 2 und 3 vertauscht.
**Vorher geprüft:** Auch am echten OpenFront-Code (aktueller Stand auf GitHub): Kampfformel und Konstanten, ein Klick = 1/5 der Truppen, Gegenangriff hebt Truppe gegen Truppe auf, Rückzug 25 % sind gleich. OpenFronts Nationen schlagen sogar härter zurück als unsere (Angriff plus die Heimarmee des Angreifers). Eine Kostenkarte der Weltkarte zeigte: Fast die Hälfte des Landes war doppelt bis achtmal so teuer wie Flachland, vor allem wegen der Kälte (zwei Drittel des Landes, bis 2× langsamer und 1.5× teurer, auf der Karte nicht zu sehen); Hochland (ein Viertel der Welt) war unter der Farbe eines Reichs kaum zu erkennen.
**Geändert:**
- Kälte zählt im Kampf und beim Marsch nicht mehr. Hochland und Gebirge (OpenFront) sind unter jeder Farbe heller gezeichnet, genau nach der Stufe, mit der gerechnet wird.
- Beim Darüberfahren über ein Reich: «Hier: Gebirge · Angriff 1.5× Verluste, 1.5× langsamer», und wo Truppen dicht stehen, wie dicht.
- Dichte mild: Zeit × Dichte^0.7, Preis × Dichte^0.3, es fallen √Dichte mal der Schnitt; dichtes Land etwas kräftiger dunkel. Neue Prüfung in `node test/kampf.js dicht`: bei gleicher Stärke schützt die dichte Grenze (15 % statt 19 % Land verloren), bei doppelter Übermacht kommt man gleich weit (88 %), nur langsamer (8 statt 6 s).
- Hotbar in der Reihenfolge der Tasten: 1 Stadt, 2 Fabrik, 3 Hafen.
**Im Browser nachgesehen:** Gebirge und Hochland bei einer Nation gut zu erkennen, die Zeile beim Darüberfahren stimmt, Hotbar 1 2 3 4. Fall «100K gegen eine Nation mit 60K, ein Klick»: Der Klick schickt 20K; die nehmen 137 Felder, bis sie nach 9 s aufgebraucht sind (gegen eine Armee von 60K kostet jedes Feld das Doppelte, wie in OpenFront).
**Testspieler:** überlebt vier von fünf Runden; mit Startwert 4 sitzt er in Europa zwischen starken Nationen, greift nach einer Minute selbst an und wird mit 70K von Polen mit 179K überrollt.

## Nationen schlagen nicht mehr sofort mit allem zurück (23.11.2026)
**Rückmeldung des Besitzers:** Ich greife an, er greift zurück, das Land springt hin und her, dann sind alle Truppen tot.
**Nachgestellt** (echtes Spiel, nach 4 Minuten alle 3 s ein Klick zu 20 % auf die Nachbarnation): kein Fehler beim Umdrehen der Felder (nur normale Angriffe, keines innerhalb von 5 s zurück). Aber die Nation antwortete auf jeden Angriff im selben Augenblick mit allem über ihrer Reserve (30 bis 40 % der Obergrenze). Der Gegenangriff hob den eigenen Angriff Truppe gegen Truppe auf, der Rest lief ins eigene Land, der nächste Klick wurde wieder abgefangen: 900 Felder wechselten dreimal oder öfter den Besitzer, auf beiden Seiten starben die Truppen.
**Geändert** (`strikeBack`, `G.AI_REACT`): Eine Nation schlägt frühestens 4 s nach Beginn eines Angriffs zurück und mit etwa dem Anderthalbfachen des Angriffs.
**Jetzt:** im selben Spiel kein Feld mehr, das dreimal den Besitzer wechselt; der Angriff kommt stetig voran. Testspieler (20 Minuten, fünf Runden): überlebt alle, 104 bis 185 Felder pro 10K Verluste. Nebenbei: Die führende Nation hat nach 10 Minuten in drei von fünf Runden nur noch 18 bis 29 % statt gut 40 %.

## Ganze Front genau wie OpenFront (23.11.2026)
**Rückmeldung des Besitzers:** Manchmal schwankt das Land hin und her (er hat viel, dann ich, dann er). Die Dichte an der Grenze soll nur ein Bonus sein, sonst alles wie OpenFront. Erst die ganze Front und die Verteidigung, Keil später einzeln.
**Was noch von OpenFront abwich:** Der Preis verglich die Armee des Verteidigers mit dem ganzen Reich des Angreifers (seit dem Mittag), dadurch war jeder Angriff billig, auch jeder Gegenangriff. Und Nationen standen an bedrohten Grenzen bis doppelt so dicht, die ganze Front traf also fast nie auf «normal».
**Geändert:** Die Armee des Verteidigers zählt wieder gegen den Angriff (OpenFront), für alle Angriffe. Nationen stehen gleichmässig. Die Warnung in der Leiste vergleicht wieder Angriff und Armee («schicke mehr»). Die Dichte wirkt nur noch, wo jemand mit dem Netz bewusst verstärkt (dunkleres Land).
**Gemessen:** `node test/kampf.js echt` jetzt wie OpenFront: 254 / 254 Felder mit 50 %, mit 100 % 1146 / 1147 («Feste Grenzen») und 1098 («Grenzland», eingeschlossene Teile halten 30 s); auch die gefallenen Verteidiger gleich. Im echten Spiel (80 s, alle 3 s ein Klick zu 20 %) wechselt das Land 3-mal die Richtung, mit OpenFront pur 5-mal. Testspieler (20 Minuten, Startwerte 4 bis 7, und «Feste Grenzen»): überlebt alle Runden, 61 bis 249 Felder pro 10K Verluste. Messbank: Der Fall «Nation 5K gegen Mensch 30K mit dünner Grenze, 3000 Felder» darf 8 % nehmen wie der mit 1000 Feldern (eine dünne Front fällt schneller, so gewollt).
**Noch offen:** Keil und Abschnitt einzeln ansehen; die Runde ist zu früh entschieden.

## Ein Kampf wie OpenFront, die Dichte nur obendrauf, Linksklick greift an (23.11.2026)
**Wunsch des Besitzers:** Das Netz soll heissen «wo gewichte ich meine Verteidigung», nicht zu stark: Wer viel mehr Truppen hat, soll trotzdem gewinnen. Dichte bremst, aber dort fallen auch mehr. Man soll sehen, wo eine Front dünn ist. Eingraben weg. Der Angriff soll sich so sauber anfühlen wie in OpenFront, auch das Klicken.
**Verglichen mit OpenFront:** Truppenwachstum und Obergrenze sind dieselbe Formel. Der Klick nahm die Truppen wie dort sofort ab. Anders war die Rechnung danach: ein eigener örtlicher Kampf (Grundpreis, Überzahl am Ort, Gelände nach Überzahl, Eingraben, Reserven) und Nationen, die an der Grenze bis viermal so dicht standen wie im Hinterland. Mit der Maus griff erst ein Doppelklick an.
**Geändert:**
- Jeder Angriff (ganze Front, Keil, Abschnitt, Richtung) rechnet mit OpenFronts Formel. Obendrauf nur die Dichte der Zelle: Zeit × Dichte, Preis × √Dichte, höchstens dreimal der Schnitt; wer dort steht, fällt mit. Hinter jedem Angriff steht das ganze Reich. Vorschau und Kampf rechnen mit denselben Funktionen (`tileLoss`, `tileTime`).
- Eingraben und Reserven entfernt. Ebenso die Regel «höchstens 2 Angreifer pro Verteidiger» in «Feste Grenzen»: Mit der neuen Formel machte sie den Keil doppelt so teuer und langsam (Level 5 nicht mehr zu schaffen).
- Nationen stehen an bedrohten Grenzen höchstens doppelt so dicht, an Verbündeten und Bots wie im Hinterland. So lohnen sich Bündnisse.
- Dichtes Land ist auf der Karte dunkler, weich verlaufend; eine dünne Front bleibt hell.
- Mit der Maus greift ein Linksklick an (ganze Front, Anteil vom Regler; ohne Grenze per Boot), ein Klick auf ein eigenes Gebäude öffnet seine Karte. Bisher schaute ein Klick nur, ein Doppelklick griff an.
**Gemessen:** `node test/kampf.js echt`: mit 100 % gegen eine Nation, die seit 2 Minuten steht, 1062 bis 1116 Felder (OpenFront 1147, vorher 733). Neuer Teil `dicht`: 60K gegen 30K nehmen gegen gleichmässige Verteidiger 83 %, gegen alles an der Grenze 68 % in 10 statt 6 s, und dem Verteidiger bleiben 3.4K statt 5.1K. Der Keil kommt überall tiefer als die ganze Front. Testspieler (20 Minuten, Startwerte 4 bis 7, und «Feste Grenzen»): Angriffe auf Nationen 133 bis 210 Felder pro 10K Verluste (vorher 109 bis 130), überlebt alle Runden.
**Messbank angepasst:** Eingraben und Reserven nicht mehr gemessen; «Schwung» gegen 250K statt 100K (sonst erreichte der Keil das Ziel mit und ohne Schwung); «der Abschnitt tiefer als die ganze Front» und in «Feste Grenzen» «die ganze Front nimmt mehr Land als der Keil» nur noch zur Anzeige (die Grenze der Messbank ist kaum breiter als ein Abschnitt; nach dem Durchbruch nimmt ein Keil ohne Schwung im dünnen Hinterland viel). `test/posture.js` prüft «mehrfach so dicht» über die Dichte statt über den Anteil.
**Noch offen:** Eine Runde ist zu früh entschieden (die stärkste Nation hat nach 10 Minuten gut 40 %).

## Ganze Front wieder brauchbar: Preis nach der ganzen Stärke (23.11.2026)
**Rückmeldung des Besitzers:** Mit der ganzen Front sterben die Truppen extrem schnell; im frühen Spiel soll die ganze Front der Normalfall sein, ohne gezielt angreifen zu müssen.
**Nachgestellt** in einem echten frühen Spiel (Weltkarte, Nationen auf «Mittel», Optionen wie auf dem Startbildschirm, nach 4 Minuten ein Klick mit 20 % auf die erste Nation):
- Mit 196K von 980K gegen eine Nation mit 475K verlor der Angriff sechs Truppen pro gefallenem Verteidiger. Grund: Wie OpenFront verglich der Preis die Armee des Verteidigers nur mit dem Angriff, also galt mit 20 % fast immer der Höchstpreis, obwohl man doppelt so stark war.
- Nach 6 bis 8 s griff die Nation zurück, und ihr Gegenangriff hob den eigenen Angriff Truppe gegen Truppe auf (wie OpenFront), ohne jede Meldung. Für den Spieler: Angriff weg, Truppen weg.
**Geändert:**
- Der Preis pro Feld der ganzen Front vergleicht die Armee des Verteidigers mit allem, was der Angreifer hat (Angriffe plus Truppen zu Hause). Das stärkere Reich kämpft billiger, egal ob es 20 % oder 100 % schickt. Hinter Keil, Abschnitt und Richtung stehen nur 15 % der Truppen zu Hause (`G.COMBAT.back`); mit allen brach ein Keil in «Feste Grenzen» überall durch und nahm mehr Land als die ganze Front, ohne sie kam er kaum tiefer als die ganze Front. Vorschau und Warnung in der Leiste («der Gegner ist stärker») rechnen gleich.
- Messbank: «Eingraben» schickt weiter 45K, aber aus einem Reich von 60K statt 150K (sonst fegte die ganze Front 91 % weg, eingegraben oder nicht).
- Meldung, wenn ein Gegenangriff den eigenen Angriff abfängt.
- `test/spieler.js`: Der Testspieler hielt Wasser für freies Land (Wasser hat auch keinen Besitzer) und griff darum nie eine Nation an; behoben.
**Gemessen** mit dem Testspieler (20 Minuten, Grenzland, Startwerte 4 bis 7): Angriffe auf Nationen nehmen 109 bis 130 Felder pro 10K Verluste statt 36 bis 73. Er überlebt alle vier Runden (zweimal Platz 1, zweimal Platz 2, wenn sein Kontinent voll ist); vorher schied er in zwei der vier aus. `node test/kampf.js echt`: 50K gegen eine eingesessene Nation mit 30K, halb geschickt, 370 von 2000 Feldern (OpenFront 254).
**Noch offen, gemessen:** Ohne Schwung auf der ganzen Front (seit dem Eintrag davor) schneeballt eine Runde: Die stärkste Nation hat nach 10 bis 15 Minuten gut 40 % der Welt und überrennt dann alles (Testspieler mit Startwert 4: 1.4M Truppen, von 5.9M in 5 s überrannt). Das war mit dem alten Preis gleich. Nächster Schritt: Angriffe grosser Reiche im späten Spiel bremsen.

## Angriff blieb stehen, Truppen kamen zurück (23.11.2026)
**Rückmeldung des Besitzers:** mit 80K gegen eine Nation mit 10K angegriffen, der Angriff geht nicht vorwärts, die Truppen sind wieder in der Reserve.
**Nachgestellt** (80K gegen 10K, alle 3 s ein Klick auf die ganze Front): Jeder Klick speiste denselben Angriff, und der hatte Schwung. Mehrere Klicks hintereinander von denselben Abschnitten liessen ihn müde starten (28 bis 32 %), er blieb nach wenigen Feldern stehen («keinen Schwung mehr») und die Truppen kamen zurück. Ein zweiter Keil von derselben Stelle fror ein: Schwung knapp über 25 %, jedes Feld dadurch viermal langsamer, an verteidigtem Boden ein Feld alle paar Minuten, 51K Truppen gebunden, ohne Meldung; ein weiterer Klick hängte sich an diesen eingefrorenen Angriff.
**Geändert:**
- Schwung nur noch für schmale Angriffe (Keil, Abschnitt, Richtung). Die ganze Front ist der breite, sichere Weg ohne Schwung.
- Wenig Schwung macht höchstens halb so schnell (`G.MOMENTUM.slow` 0.5, vorher bis ein Viertel).
- Ein schmaler Angriff, der 20 s kein Feld nimmt, steckt fest und hält an (`G.MOMENTUM.stall`, Meldung «steckt fest und hält an»); seine Truppen bleiben als Verteidiger stehen.
- Mindest-Schwung nach einem Angriff 55 % statt 32 %.
**Jetzt:** 80K gegen 10K mit wiederholten Klicks erobert die Nation in gut 2 Minuten. Zweiter Keil sofort von derselben Stelle 82 Felder (vorher 1), der erste 233.

## Testspieler, Tempo unterlegener Angriffe, Hauptland bei Grenzland (23.11.2026)
**Neu: Testspieler** (`node test/spieler.js [grenzland|grenzen] [Minuten] [Startwert]`): ein Computer, der wie ein Mensch spielt (erst freies Land und Bots, Nationen nur wenn stärker und mit genug Truppen, schlägt zurück, baut Städte, Hafen, Fabriken), in einer ganzen Runde auf der Weltkarte. Er misst Land und Platz alle 10 Minuten und wie viel seiner Angriffe auf Nationen verpufft.
**Damit gefunden:**
- **Unterlegene Angriffe rasten durch.** Kanada griff mit gut 100K einen Spieler mit 750K an und nahm in 15 s 700 Felder und 270K Truppen. OpenFront lässt einen Angriff, der der ganzen Armee des Verteidigers unterlegen ist, kriechen (bei acht zu eins etwa neunmal langsamer); das fehlte seit der Formel vom 23.11. Jetzt übernommen (`used *= within(R, 0.82, 7.5) × within(R / 20, 1, 50) / 0.82`).
- **Ganzes Reich übergeben, wenn es eingeschlossen ist.** Wie in OpenFront fiel ein Reich, das nur noch von einer Nation umgeben war, als Ganzes an diese, auch mit 1.2 Millionen Truppen. Bei «Grenzland» (mit Kessel) wird das Hauptland nicht mehr übergeben, es muss erobert werden; abgeschnittene Teile werden weiter zum Kessel. «Feste Grenzen» bleibt wie OpenFront.
**Was der Testspieler noch zeigt:** Auf der Weltkarte mit Nationen auf «Mittel» und 150 Bots liegt er nach 10 Minuten bei 0.4 bis 1.6 % der Welt (die besten Nationen bei 10 bis 30 %) und scheidet in den meisten Läufen bis Minute 30 aus. Ob das Spiel zu schwer ist oder das Skript zu schwach spielt, ist noch offen; darum sind die Nationen noch nicht klüger gemacht.
`test/posture.js` beendet vor «in Ruhe lassen» auch die Angriffe auf den Spieler (die jetzt langsameren liefen sonst weiter und riefen Reserven).

## Kampf unspielbar: Angriffe starben sofort (23.11.2026)
**Rückmeldung des Besitzers:** mit 50K gegen eine Nation mit 30K die ganze Front angegriffen, alle Truppen sofort tot.
**Gemessen** (Nation steht seit 2 Minuten, ganze Front): mit 20 % (10K) nach 1 s noch 2.9K übrig, 61 von 2000 Feldern; mit 100 % 818 Felder, und der Angreifer verlor fast viermal so viel wie der Verteidiger (OpenFront: gut doppelt, 1147 Felder).
**Warum die Messbank das nicht zeigte:** Ihr Verteidiger stand frisch und gleichmässig. Im Spiel steht eine Nation seit Minuten an ihrer Grenze; dort multiplizierten sich 16 Truppen Grundpreis pro Feld, die dichte Grenze, Eingraben (+43 % nach 2 Minuten) und die Regel, dass dichter Boden weniger eigene Truppen verliert.
**Geändert:** Ein Feld kostet OpenFronts Preis für die Truppen, die darauf stehen, und die fallen mit ihm; mindestens so viel wie freies Land. Bei gleichmässigen, frischen Verteidigern genau OpenFront (gemessen 1142 statt 1147 Felder). Eingraben höchstens +25 % und halb so schnell. Schwung doppelt so stark abnehmend (er hängt am Preis pro Feld), Mindest-Schwung nach einem Angriff 32 % statt 40 %. Warnung in der Leiste, wenn man mit wenig gegen eine grosse Armee angreift. Keine Schwung-Abnahme in Levels.
**Jetzt** (gleiche Lage): mit 100 % Grenzland 617, Feste Grenzen 745 Felder (OpenFront 1147); mit 20 % 55 Felder (OpenFront 89). Mit wenig gegen eine grosse Armee bleibt es teuer, wie in OpenFront.
**Messbank:** neuer Teil `node test/kampf.js echt` prüft genau diese Lage gegen die OpenFront-Formel; der Fall «Nation 5K gegen Mensch 30K, dünne Grenze, 1000 Felder» darf jetzt 8 % nehmen statt 6 % (dünner Boden fällt schneller). `test/level.js` spielt mit dem Kampfsystem wie das echte Spiel (Vorgabe Grenzland, `KAMPF=grenzen` für das andere).

## Zwei Kampfsysteme: Grenzland und Feste Grenzen (22.11.2026)
Wunsch des Besitzers: das eigene System und das des Kollegen nebeneinander, statt alles zu mischen. Auf dem Startbildschirm «Kampfsystem» statt der Schalter Truppenkonzentration, Netz, Richtungsangriff, Kessel und Schwung. Grenzland: Netz als passive Verteidigung, Kessel 30 s, Schwung, keine Grenze von 2 Angreifern pro Verteidiger. Feste Grenzen: kein Netz, die Grenze von 2 pro Verteidiger, Richtungsangriff, Kessel fallen sofort, kein Schwung. «Angriffe planen» in beiden. Vorher waren beide Bremsen gleichzeitig an. Einzelheiten und Messwerte: `doku/kampfsysteme.md`.
Dabei gefunden: «Feste Grenzen» ganz ohne Aufstellung (auch für Nationen) liess einen Keil mit 15 % von 400K gegen 100K 1757 Felder nehmen und das Ziel erreichen; so hatte es der Kollege nie gespielt. Jetzt wie zuletzt abgestimmt: nur das Netz zum Malen ist aus, Nationen stellen sich weiter selbst auf (Keil 460 Felder, 67 % des Wegs).

## Kessel, Schwung, Bahn mit Lieferungen, Häfen nach Stufe, Gebäude nach Stufe (22.11.2026)
Vier neue Testschalter (Vorgabe an) und eine neue Grafik. Wunsch des Besitzers: Angriffe im späten Spiel schwächer, aber mit Vorbereitung stärker; Kessel und abgeschnittene Versorgung wichtig; grössere Städte bringen mehr Gold; Häfen mit Stufe wichtiger; man sieht die Stufe eines Gebäudes. Alles mit Messwerten in `doku/testschalter.md`.
- **Kessel:** Eingeschlossenes Land von Menschen und Nationen hält 30 s. Dabei gefunden: In einen Kessel ohne Küste sickerten Truppen aus dem Hauptland «per Boot»; behoben.
- **Schwung:** Angriffe verlieren mit jedem Feld Schwung (je teurer das Feld, je schmaler die Front), bleiben unter 25 % stehen. Vorbereitung (Aufmarsch, Erholung, Schiene) gibt mehr. Ohne Schwung war eine Runde nur mit Computer-Spielern nach 10 bis 20 Minuten entschieden (Spitzenreiter 59 % nach 20 Minuten), jetzt nach 40 Minuten etwa 45 bis 50 %.
- **Bahn:** Lieferungen von der Fabrik in Städte und Häfen, 30K × √Stufe der Stadt, Fabriken weiter auseinander, Netz als Baum, grüne Anzeige für «verbunden». Bahn-Gold etwa wie bisher.
- **Häfen:** √Stufe öfter, Reichweite mit Stufe, Grossfrachter und Containerschiffe, Kapern bringt die Hälfte. Bei Häfen auf Stufe 1 etwa zwei Drittel des bisherigen Handels.
- **Gebäude nach Stufe:** Dorf, Stadt, Grossstadt; Hafen mit Kran; Fabrik mit zwei Kaminen; Ringe ab Stufe 10 und 25.
- **Bots:** einer je 850 Landfelder.
- **Tests:** `test/kampf.js` neu mit `schwung` und Kessel-Schalter; `test/tarn.js` wartet 20 statt 10 Minuten, weil Nationen mit Schwung später aufrüsten. Der Fall «Reserven» in `kampf.js abwehr` war schon vorher rot (seit die Stösse am 17./18.11. langsamer wurden) und ist jetzt nur Anzeige. `test/vollbild.js` scheitert auf `main` genauso.

## Startbildschirm und Levelseite aufgeräumt (20.11.2026)
- Die Knöpfe «Spiel starten», «Levels» und «Mit Freunden spielen» sind jetzt Zeilen mit Symbol, Titel und einer Zeile darunter (Karte und Schwierigkeit, das nächste Level mit Sternen, «Raum öffnen und Link teilen»). «So wird gespielt» ist ein schlichter Textknopf. Wunsch des Besitzers: die alten Knöpfe sahen nicht professionell aus.
- «Feldzug · Levels» heisst nur noch «Levels». Die Levelseite ist eine Seite: oben die Levels zum Auswählen, darunter das gewählte Level, unten «Spiel starten» und «Zurück». Die eigene Karte pro Level fällt weg.

Neuer Modus «Feldzug · Levels» auf dem Startbildschirm, getrennt vom normalen Spiel. Levelkarte mit 20 Stationen, die ersten 10 sind gebaut: jedes mit eigener Karte, Quest, Sternen und Tipps und erklärt eine Sache (Land nehmen, Bots, Städte und Fabriken, Stoss, Verteidigung, Boote, Kriegsschiffe, Atombombe, Flugabwehr, Marschflugkörper). Die Skill-Levels 11–20 folgen. Wunsch des Besitzers: ein Levelaufbau, in dem man die Waffen kennenlernt. Siehe `doku/feldzug.md`.

## MIRV mit etwas mehr Sprengköpfen (19.11.2026)
Die Sprengköpfe decken rund ein Drittel statt ein Viertel des Ziellandes ab, und es sind mindestens 6 statt 4. Erde: Land mit 13 000 Feldern 6 statt 5, mit 50 000 Feldern 23 statt 18, mit 140 000 Feldern 63 statt 48 Sprengköpfe. Wunsch des Besitzers: die MIRV warf zu wenige.
- Die Nationen werfen jetzt ganz selten eine MIRV, nur spät im Spiel (ab 30 Minuten, höchstens eine alle 10 Minuten für alle zusammen), auf eine der drei grössten Nationen. Vorher warfen sie gar keine. Siehe `doku/openfront-abgleich.md`.

## Bomben kosten etwas weniger Truppen (18.11.2026)
Ein getroffenes Feld kostet 3 statt 5 Felder an Durchschnittstruppen. Atombombe auf Angola: 33 % statt 49 % der Truppen. Siehe `doku/openfront-abgleich.md`.

## Richtungsangriff statt Punktangriff, kein Blitzkrieg (18.11.2026)
- Der Punktangriff (Ring) war komisch. Jetzt greift statt der ganzen Front nur der Teil an, der in die gezogene Richtung schaut, und sieht aus wie die ganze Front.
- Schmale Angriffe setzen höchstens 2 Angreifer pro gegenüberstehenden Verteidiger ein; der Rest ist Nachschub. So überrennt man niemanden mehr an einer Stelle. Messwerte in `doku/pfeile.md`.

## Rohstoffe: alles auf einmal ausbauen (18.11.2026)
Knöpfe «Alles eine Stufe höher», «Alle +1» pro Rohstoff und «Alle Fabriken eine Stufe höher» in der Tabelle; grosse Listen eingeklappt. Wunsch des Besitzers: einzeln leveln war mit einem grossen Land zu mühsam. Siehe `doku/rohstoffe.md`.

## Erde: keine Inseln unter 100 Feldern mehr (18.11.2026)
`G.MIN_ISLAND` 100 statt 80, und die Ausnahme für Inseln mit einer Nation fällt weg (Wunsch des Besitzers: alle Inseln unter 100 raus). 30 Landmassen weniger; Mauritius, Komoren, Salomonen, Kap Verde, Malediven, Malta und Bahamas spielen nicht mehr mit.
## Schalter «Truppenkonzentration» (18.11.2026)
Neuer Schalter auf dem Startbildschirm. Aus: wie früher und wie OpenFront, keine Truppenverteilung, alle Truppen ein Topf, Bodenkampf nach der Formel aus dem OpenFront-Quellcode. Wunsch des Besitzers.

## Tarnturm: Ring nur beim Bauen oder nach einem Klick (18.11.2026)
Eigene Tarntürme zeigen ihren Bereich (gestrichelter türkiser Ring) und die Gebäude, die sie verstecken (gestrichelter Kreis), nur solange man baut (Baukarte offen oder ein Gebäude am Mauszeiger) oder nachdem man auf den Turm geklickt hat. Sonst ist nichts zu sehen. `drawReach` in `src/06_view.js`, `view.showCloak`, `view.cloakTap`.

## Tarnturm im Arsenal-Modus (17.11.2026)
- **Wunsch des Besitzers:** ein Gebäude, das andere Gebäude unsichtbar macht; die anderen sehen sie erst, wenn sie nahe herankommen. Nicht zu teuer, Radius ganz klein (ein Turm soll etwa zwei, drei Gebäude decken), nur im Modus «Arsenal».
- **Geändert:** neuer Gebäudetyp `UT.CLOAK` (Regeln in `doku/spielregeln.md`). Damit Gebäude weiterhin die kleinsten Nummern haben, stehen alle Typen ab Kriegsschiff eine Nummer weiter hinten (`G.isStruct`). Erst war die Grenze nur der Umkreis; dicht gebaut hätte ein Turm so 11 Gebäude versteckt, darum höchstens die 3 nächsten.
- Neuer Test `node test/tarn.js`; `node test/det.js arsenal` prüft den Gleichlauf mit Tarntürmen.

## MIRV schwächer (17.11.2026)
- **Warum:** Der Besitzer fand den MIRV viel zu stark: zu viele Sprengköpfe, und die ganze Armee des Ziels ist danach weg.
- **Gemessen vorher:** Ein MIRV nahm 62–74 % des Landes und 99–100 % der Truppen (Welt, Nationen nach 4000 Ticks), mit 22–110 Sprengköpfen.
- **Geändert:** Die Anzahl Sprengköpfe richtet sich nach der Grösse des Ziels, sodass sie rund 25 % seines Landes abdecken (`G.MIRV_COVER`), höchstens 120·S² (vorher 350·S²), mindestens 4; sie liegen weiter auseinander. Ein getroffenes Feld kostet 1,5 statt 5 Felder an Truppen (`G.WARHEAD_KILL`); Atom- und Wasserstoffbombe bleiben wie in OpenFront.
- **Gemessen nachher:** 7–22 % des Landes und meist 20–35 % der Truppen (bis rund 50 %, wenn das Ziel gleichzeitig im Krieg steht), mit 7–34 Sprengköpfen.
## Inseln mit dem Boot, auch während eines Landangriffs (17.11.2026)
Ein Tipp auf eine Insel eines Gegners, die man nicht übers Land berührt, schickt jetzt ein Boot statt den Landangriff zu verstärken (Regel in `doku/spielregeln.md`). Wunsch des Besitzers. Test: `node test/insel.js`.

## Erde: weniger kleine Inseln (17.11.2026)
Inseln unter 80 Feldern werden beim Laden zu Meer, ausser eine Nation startet darauf (`G.MIN_ISLAND`, siehe `doku/erde.md`). Rund 910 von 1100 Inseln fallen weg. Zuerst 100 Feldern, auf Wunsch des Besitzers 80. Wunsch des Besitzers: viel zu viele zu kleine Inseln.

## Kleine Angriffe gegen grosse Armeen schwächer, Anzeige der Angriffsstärke (17.11.2026)
- **Warum:** Der Besitzer hatte den Eindruck, dass ein Angriff mit 5K gegen seine 30K locker durchkommt und viel Land nimmt.
- **Gemessen:** Ein einzelner Angriff mit 5K gegen 30K nahm vorher 4–9 % des Landes (mehr bei dünn besetzter Grenze), nicht ein Drittel. Was täuschte: Die Zahl bei «… greift an» ist, was vom Angriff noch übrig ist. In einem Testspiel griff die Türkei mit 158K an; angezeigt waren im Schnitt nur 68K.
- **Geändert:** Wie in OpenFront kostet ein Angriff, der viel kleiner ist als die ganze Armee des Verteidigers, mehr pro Feld (`G.COMBAT.army`, siehe `doku/openfront-abgleich.md`). Jetzt nehmen 5K gegen 30K 2–5 %. Alle anderen Kampf-Szenarien bleiben wie vorher.
- **Anzeige:** Beim Angriff auf dich steht jetzt auch, wie viele Truppen insgesamt geschickt wurden, z. B. «Türkei greift an · 68K (von 158K)».
- Neue Szenarien «schwach» in `test/kampf.js` (auch Nation gegen Mensch und mit dünner Grenze).

## Restdauer der Allianz beim Namen (17.11.2026)
Bei verbündeten Ländern steht hinter dem Namen auf der Karte, wie lange die Allianz noch läuft (z. B. «✓ 4:32»). Wunsch des Besitzers.

## Raketensilo teurer und langsamer (17.11.2026)
Ein Raketensilo kostet 3M statt 1M, jede Stufe ebenso. Nach jedem Abschuss lädt der Platz 27 s statt 9 s nach (`G.SILO_RELOAD`). Wunsch des Besitzers: beides dreimal so viel.
## Bomben der Nationen nicht mehr immer auf die Flugabwehr (17.11.2026)
Marschflugkörper auf die Flugabwehr seltener (1 von 5 statt 1 von 2), und jede dritte Bombe fällt irgendwo aufs Land. Siehe `doku/openfront-abgleich.md`.
## Punktangriff als dritter Schalter, Pfeile weniger stark (17.11.2026)
- Neuer Schalter «Punktangriff»: greift nur rund um eine Stelle an, ohne Weg wie beim Pfeil. Alle drei Schalter (Netz, Punktangriff, Pfeile planen) frei kombinierbar.
- Keil und Abschnitt langsamer und an den Flanken teurer: sie nahmen mit denselben Truppen mehr Land als die ganze Front und überrannten in Sekunden. Messwerte in `doku/pfeile.md`.

## Schiffe in der Farbe des Landes, weniger Atombomben (17.11.2026)
- Handelsschiffe haben den Rumpf in der Farbe des Besitzers (vorher weiss) und die Ladung in einem dunklen Ton davon; Kriegsschiffe das Deck im dunklen Ton (vorher grau). So erkennt man, wem ein Schiff gehört.
- Nationen werfen etwa halb so viele Atombomben (`G.NUKE_PAUSE`, `G.NUKE_VOLLEY`, siehe `doku/openfront-abgleich.md`).

## Schalter «Netz» und «Angriffspfeile planen», Fahne entfernt (17.11.2026)
Statt «Kampf: Bisher / Pfeile» zwei Schalter auf dem Startbildschirm. Die Sammelpunkte mit Fahne sind wieder entfernt (Wunsch des Besitzers: wirkte komisch). Netz aus heisst ganz ohne: Truppen gleichmässig, nichts einzustellen. So gibt es alle Kombinationen; Regeln in `doku/pfeile.md`.

## Pfeile: keine Truppenzahlen auf der Karte (16.11.2026)
Die Zahlen an den Grenzzellen waren zu viele. Wo die Truppen stehen, zeigt nur noch die Färbung des eigenen Landes.

## Zwei Versionen statt fünf: Bisher und Pfeile (16.11.2026)
- **Warum:** Die fünf Kampfsysteme zum Ausprobieren (Klassisch, Auto, Fahnen, Pfeile, Netz) sind wieder entfernt. Wunsch des Besitzers: nur noch das bisherige Spiel und eine neue Pfeil-Version; die Verteidigung soll einfacher sein und man soll immer sehen, wo die Truppen stehen.
- **Startbildschirm «Kampf»:** Bisher (Pfeil greift sofort an, Netz von Hand) oder Pfeile (Pfeile planen und mit «Angreifen» gemeinsam starten, Klick auf laufenden Pfeil verstärkt; Verteidigung mit bis zu drei Sammelpunkten per Doppelklick, Truppen immer sichtbar). Regeln in `doku/pfeile.md`, Test `node test/pfeile.js`.

## Alle Bots im selben hellen Grau (16.11.2026)
Bot-Land hatte verschiedene Grautöne; jetzt haben alle Bots dasselbe helle Grau (196, 196, 196). Nationen und Menschen behalten ihre Farben. Die Grenze trennt weiterhin zwei Bots.

## Ziehen mit rechts, neuer Pfeil, Verteidigung nach echtem Vorbild (16.11.2026)
**Bedienung am PC.** Ein Stoss wird mit der rechten Maustaste gezogen: Start im eigenen Land (dort bricht er ein), Ziel im Feindesland. Vorschau beim Ziehen mit Urteil an der Spitze, Mausrad ändert den Anteil. `F` wählt Keil oder Abschnitt, Doppelklick bleibt die ganze Front, Rechtsklick ohne Ziehen das Kreismenü. Ein Klick auf einen Pfeil: verstärken oder zurückziehen. Auf dem Handy bleibt der Schalter mit drei Arten.
**Pfeil.** Statt einer gestrichelten Linie mit Kettenmuster ein gefülltes Band, das zur Spitze breiter wird, mit dunklem Rand und breiter Spitze; dick nach Truppenanteil (drei Stufen).
**Verteidigung.** Nationen haben ein Netz und setzen es selbst (dicht an bedrohten Grenzen). Eingraben bis +50 %, Reserven für angegriffene Abschnitte, Kessel ohne Küste verhungern in etwa 30 s. Marsch 2 s statt 3 s pro Zelle, Schienen beschleunigen auch zwei Zellen daneben. Einzelheiten und Messwerte: `doku/aufstellung.md`.
**Dabei gefunden.** Das Verhältnis am Ort konnte mehr Verteidiger zählen, als es gibt (die Obergrenze kam vor dem Dichtefaktor); behoben. Reserven halfen zuerst dem Angreifer, weil sie aus der Zelle kamen, in die der Keil als Nächstes stiess; jetzt schlägt der ganze Abschnitt Alarm.
**Tempo.** Erde mit 600 Bots: 14.7 ms pro Tick nach 5000 Ticks (vorher 10.2 nach 1500), höchstens 50 ms.

## Stösse, mehr Bots, ruhigere Leiste (15.11.2026)
**Gezielt angreifen.** Ein Schalter unter dem Regler (Taste `F`): ganze Front, Abschnitt oder Keil. Abschnitt und Keil stossen auf die angeklickte Stelle vor, auf dem billigsten Weg (um Gebirge und Wald herum, durch Täler), nur in ihrem Korridor; am Ziel weiten sie sich aus. Vorschau mit Weg, Breite und Urteil, Pfeil in der eigenen Farbe unterwegs, bis 4 Stösse gleichzeitig. Regeln: `doku/spielregeln.md`.
**Abgestimmt mit der Messbank** (`node test/kampf.js stoss`, 150K gegen 40K): Mit 10 % der Armee schafft die ganze Front 6 % des Wegs zum tiefsten Punkt, ein Abschnitt und ein Keil erreichen das Ziel nach etwa 6 s. Zwei Fehler dabei gefunden und behoben: Ohne Tempo-Grenze schoss der Keil in 1 s 50 Felder tief wie ein Speer; mit einer Grenze pro Tick blieb er stehen, sobald ein Feld mehr kostete als ein Tick erlaubt (jetzt summiert sich die Grenze über die Ticks). Ohne Flanken nahm der Keil fast doppelt so viele Felder wie die Front und wäre immer die beste Wahl gewesen; mit Flanken zahlt er pro Feld fast gleich viel, und sein Vorteil ist die Tiefe. Ein Gebirgszug mit einer Lücke: Der Keil quert in der Lücke.
**Ganze Front aus dem ganzen Land.** Die ganze Front nimmt ihre Truppen wieder überall gleichmässig und sofort (wie OpenFront); nur ein Stoss nimmt, was an seiner Einbruchstelle steht.
**Mehr Bots.** Ein Bot je 630 Landfelder statt je 950, höchstens 600; auf der Erde 600 statt 400 (Simulation 10.2 statt 8.9 ms pro Tick). Eine früher gespeicherte Bot-Zahl wird einmal auf die neue Vorgabe zurückgesetzt.
**Leiste unten links.** Ruhiger: Symbole in Kacheln, grössere Zahlen, schmaler flacher Armee-Balken mit der Zahl darüber statt des dicken Balkens mit Glanz, eigener schlanker Regler, Schalter für die Angriffsart.

## Kampf am Ort, Messbank, Vision (15.11.2026)
**Problem.** Mit 150K gegen 40K konnte man niemanden einnehmen: Die Truppen eines Klicks kamen gestaffelt aus der Aufstellung, und die Kampfformel von OpenFront verglich jede kleine Portion mit der ganzen Armee des Verteidigers. Jede Portion zahlte den schlechtesten Kurs und starb, bevor die nächste kam.
**Lösung.** Gekämpft wird am Ort: gegen die Verteidiger an der Front, nicht gegen die ganze Armee (`G.COMBAT`, Einzelheiten in `doku/aufstellung.md`). Die Dichte bleibt und wirkt jetzt sauber: Wo mehr Verteidiger stehen, ist ein Feld teurer und langsamer.
**Gemessen** (`node test/kampf.js`, alle Werte gleich mit Aufstellung und mit einem Topf): 150K gegen 40K mit fünf Klicks zu 20 % erobert in 8 s für 59K Verluste (vorher: steckt bei 66 % des Landes, 100K verloren); ein Klick 50 % in 7 s für 48K; 400K gegen 100K in 11 s für 138K (vorher 160K); gleich starke Gegner bleiben stecken. Simulation mit Bots und Nationen läuft normal, Gleichlauf geprüft.
**Rohstoffe eingefroren.** Die Version bleibt spielbar, wird aber nicht weiterentwickelt, bis der Kampf steht.
**Vision.** Wohin das Spiel geht und in welcher Reihenfolge: `doku/vision.md`.

## Gebäude- und Schiffszeichen neu (15.11.2026)
**Gebäude.** Wie in OpenFront: grösser (nah bis 40 px, weit hineingezoomt wachsen sie mit der Karte bis 64 px, vorher höchstens 32 px), Füllung in einem tiefen Ton der Spielerfarbe, fast schwarzer Rand, eigene Gebäude zusätzlich mit weissem Ring. Die Zeichen sind neu und fett gezeichnet (Hochhäuser, geteiltes Wappen, Anker, Rakete, Abschussrampe mit zwei Raketen, Fabrik mit Kamin) und füllen zwei Drittel der Form. Das Zeichen erscheint schon ab mittlerer Nähe (`z` ab 1.1). Die Stufe steht wie in OpenFront gross in weissen Ziffern mit dunklem Rand oben auf dem Gebäude statt in einem kleinen Kreis unten rechts. Im Bau: grau mit orangem Fortschrittsring. Zeichnen: `structIcon`, `levelTag` in `src/06_view.js`.
**Handelsschiffe.** Weisser Rumpf mit geradem Heck und kantigem Bug, Brücke hinten, Ladung in Spielerfarbe (nah drei Container, gelb bei gekaperten Schiffen). Grösser als vorher und auch ganz herausgezoomt sichtbar, fremde ab mittlerer Nähe statt erst ab `z` 1.7, weit draussen klein statt gar nicht (`merchant`, `tradeSize`).
**Kriegsschiffe.** Sahen aus wie Yachten (breiter, runder Rumpf, Deck in Spielerfarbe). Jetzt als Zerstörer: Rumpf fünfmal so lang wie breit, gerader spitzer Bug, gerades Heck, Rumpf in Spielerfarbe, graues Deck mit Geschützturm vorne, Raketenzellen, gestuftem Aufbau mit Brücke, Mast und Schornstein, zweitem Turm und Hubschrauberdeck hinten. Weit draussen ein schmaler Rumpf statt eines Punkts (`warship`, `warSize`). Nachgebessert: Bug stumpfer (gerade abgeschnitten statt spitz), Stahl in dunklem Marinegrau (`WAR`), damit die Landfarbe am Rumpf heraussticht. Granate und Mündungsfeuer kommen aus dem Rohr des Geschützes, das zum Ziel zeigt (vorderer Turm für Ziele voraus, hinterer für Ziele achteraus, `gunTip`); die Simulation feuert weiter aus der Mitte des Felds, nur das Bild führt die Granate auf der ersten Hälfte des Wegs vom Rohr in die Flugbahn.

## Version «Rohstoffe» (13.11.2026)
Eine zweite Seite neben dem klassischen Spiel (`docs/rohstoffe/`): Auf der Erde hat jedes der 239 Länder eigene Rohstoffe und eine Fabrikware. Rohstoffe liegen als Vorkommen an festen Stellen (wem das Feld gehört, der verdient daran), Fabriken stellen die Ware ihres Landes her. Höchstens zwei Rohstoffe pro Land, eigene gezeichnete Zeichen statt Emojis, sichtbar erst beim Hineinzoomen. Ein Klick aufs Land zeigt Besitzer, Vorkommen und Fabrikware, ein Klick aufs Gold die Einnahmen. Das klassische Spiel ist unverändert (`game.res` aus). Einzelheiten: `doku/rohstoffe.md`.
**Abbau und Ernte (13.11.2026, abends).** Ein Vorkommen allein bringt kein Gold mehr: Wem das Feld gehört, muss dort eine Anlage bauen (Mine, Bohrturm, Staudamm, Holzfällerei, Farm, Plantage, Viehhof oder Fischerei, je nach Rohstoff), mit Preis, Bauzeit und fünf Stufen. Erst die fertige Anlage zahlt. Die Anlage wechselt mit dem Feld den Besitzer. Nationen bauen selbst, Bots nicht. Gebaut wird im Länderfenster, auf der Karte zeigt ein Schild die Stufe. Wunsch des Besitzers: «jeden Rohstoff muss man abbauen oder ernten können».

## Tempo, Kriegsschiffe, Warnungen (13.11.2026)
**Tempo.** Die Formeln sind die von OpenFront (Truppenzuwachs, Truppen-Limit, Kosten pro Feld). OpenFronts Karten haben aber zwei Millionen Felder, unsere sind kleiner (`map.S` ist der Massstab einer Seite, Weltkarte 0.61). Mit denselben Feldern pro Tick war deshalb alles hektisch: Ein Schiff war in 0.6 der Zeit über den Atlantik, eine Front in 0.6 der Zeit durch ein Land. Alles, was sich über Felder bewegt, läuft jetzt mit dem Massstab der Karte: Schiffe, Züge, Granaten (`game.pace`, Felder pro Tick) und der Vormarsch einer Front (`game.attackPace`). Ein Feld, das mehr kostet als im Tick übrig ist, wird über die nächsten Ticks abbezahlt (`at.carry`); vorher nahm jeder Angriff mindestens ein Feld pro Tick, egal wie schwach. Zum Nachstellen nach Gefühl: `G.PACE = { move, attack, growth }` in `src/03_game.js`, alle drei stehen auf 1. Der Truppenzuwachs ist unverändert der von OpenFront; `growth` unter 1 macht ihn langsamer.
**Schiffe im Bild.** Eine Route ist eine Kette von Feldern in acht Richtungen. Feld für Feld gezeichnet fuhr ein Schiff im Zickzack und der Bug sprang bei jedem Schritt um 45 Grad. Das Bild gleitet jetzt über die Route (`View.pose`): Position ist der Mittelwert eines kurzen Stücks der Route, Kurs die Richtung dieses Stücks, von Bild zu Bild geglättet. Gemessen: höchstens 2 Grad Kursänderung pro Bild.
**Kriegsschiffe.** Grauer Rumpf mit spitzem Bug, Deck in Spielerfarbe, Brücke, zwei Geschütztürme, die sich zum Ziel drehen; am Heck zwei kurze Schaumlinien statt des langen weissen Streifens. Granaten sind ein kurzer Leuchtstreifen mit Mündungsfeuer und Einschlag.
Patrouille (`tickWarship`, `patrolPoint`, nach `WarshipExecution.ts` in OpenFront): Das Schiff fährt einen Kurs rund um den Punkt, an den es geschickt wurde, jede Etappe etwa ein Drittel um einen Ring mit halber Patrouillen-Reichweite, in wechselndem Abstand zur Mitte. Ziele nahe der Küste werden übergangen (Abstand zum Land mindestens 7 Felder mal Massstab), und die Routensuche für Kriegsschiffe verteuert Felder näher als vier am Land. Die nächste Etappe wird ein paar Felder vor dem Ende der laufenden angefragt und an die alte Route angesetzt, das Schiff bleibt also nie liegen. Kurze Etappen haben eine eigene Spur in der Routensuche (`pathLane`), damit sie nicht hinter der Ozeanroute eines Handelsschiffs warten; das war der Grund fürs Stillstehen. Handelsschiffe werden nur im Patrouillengebiet gejagt, mit doppelter Fahrt und auf Abfangkurs (das Schiff zielt auf den Punkt der Handelsroute, den es rechtzeitig erreicht). Am Kai liegt ein Schiff ausserhalb des Gefechts: Es schiesst nicht und wird nicht beschossen. Gemessen auf der Weltkarte über 3000 Ticks: an der Küste 33 % -> 1 % der Zeit, ausserhalb des Gebiets 34 % -> 5 %, Stillstand nur noch zur Reparatur.
**Angriffswarnung.** Bei einem neuen Angriff auf dich blinkt der Bildschirmrand dreimal rot (`#alarm`), dazu ein Alarmton. Solange der Angriff läuft, pulsiert an der Stelle der Grenze ein roter Kreis mit Ausrufezeichen (`View.drawRaids`).
**Schienen.** Eine Strecke hat so wenige Knicke, wie das Land erlaubt (`straighten` sucht vom fernen Ende her), jeder Knick ist zu einem Bogen gerundet (`railGeo`), und Züge fahren genau auf der gezeichneten Schiene. Zwei Strecken verlassen einen Bahnhof nicht mehr fast nebeneinander: Liegt ein schon angeschlossener Bahnhof in fast derselben Richtung (unter etwa 28 Grad) und näher am neuen, zweigt die neue Strecke dort ab.
**Flugkörper.** Marschflugkörper, Atom- und Wasserstoffbombe sind gezeichnete Flugkörper mit Flügeln oder Leitwerk und Triebwerksflamme, die Nase zeigt entlang der Flugbahn.
**Farben.** Keine Nation hat einen Farbton näher als 32 Grad an der Farbe eines menschlichen Spielers; zwei Menschen mit derselben Farbe werden auseinandergerückt.

## Änderungen vom 13.11.2026
**Reichweiten.** Verteidigungsposten zeigen ihren Wirkungsradius immer auf dem Land (gestrichelter Ring, `View.drawReach`), ebenso eigene Flugabwehr. Fremde Posten schwächer.
**Stufe 100.** Alle Gebäude lassen sich bis Stufe 100 ausbauen.
**Nationen und Bomben.** Vorher feuerten Nationen nur auf Nachbarn, und die wählten sie meist unter den Bots (die nie beschossen werden); auf «Leicht» bauten sie gar kein Silo. Jetzt hat jede Nation ein Silo (reiche bauen aus), wählt ihr Ziel über `AI.nukeTarget` (Abneigung, Grösse, Mensch) unabhängig von der Nachbarschaft und feuert bis zu vier Raketen pro Zug, so viele wie die Silos laden. «Leicht» feuert seltener.
**Namen.** Jeder Name wird gegen die echten Felder geprüft (`placeName`): alle Felder unter beiden Textzeilen müssen dem Spieler gehören, sonst wird er verkleinert oder verschoben. Er liegt also immer im Land.

## Liste vom 13.11.2026 abends
- **Tempo am Anfang wie vor der Aufstellung:** ein Befehl hat jetzt alles «zur Hand», was im Umkreis von 4 Zellen um den Ort steht (`HAND` in `03b_posture.js`), nicht nur die eine Grenzzelle. Ein kleines Land ist damit ganz sofort verfügbar; erst grosse Länder spüren die Entfernung. Marsch 3 s pro Zelle (`BASE = 30`). Gemessen (Europa, 3 Startplätze, 3 Minuten Landnahme): gleich viele Felder wie im Stand vor der Aufstellung.
- **Gelände zählt nur so viel, wie es verteidigt ist** (`tickAttack`): freies Land nimmt 15 % des Gelände-Zuschlags (`G.TERRAIN.free`); gegen ein Reich `hold = 1.15 − 0.33 · Angreifer/Verteidiger`, begrenzt auf 0.15–1, bei Menschen zusätzlich × örtliche Dichte, wenn sie unter 1 liegt. Leeres Gebirge fällt also fast wie Ebene, und Übermacht überrollt auch Wald.
- **Maus:** einfacher Klick schaut nur (Karte ziehen), Doppelklick greift an (über Land, sonst per Boot) oder öffnet die Ausbaukarte eines eigenen Gebäudes, Rechtsklick öffnet das Kreismenü. Setzen von Gebäuden, Zielen und Startpunkt bleiben ein Klick. Handy unverändert.
- **Gegner unter der Maus:** Leiste oben mit Name, Stand (Bot, Nation, verbündet, im Krieg), Truppen, Gold, Landanteil und Zahl der Gebäude und Kriegsschiffe (`showPeek`).
- **Front-Schilder:** an der Grenze steht pro eigenem Angriff die Zahl der Truppen im Kampf und «+ unterwegs», Angriffe auf einen selbst in Rot (`drawFronts`). Ohne Schwert-Zeichen davor (am 13.11.2026 entfernt, Emoji sehen auf jedem Gerät anders aus).
- **Truppenboote:** gefahrene Route kräftig mit dunklem Rand, der Rest gestrichelt bis zum Landepunkt mit Ring.
- **Gebäude-Icons:** (überholt, siehe «Übersichtlichkeit») mindestens 15 px, auch ganz herausgezoomt.
- **Raketen:** schlanker Metallkörper ohne Umriss, glühender Abgasstrahl, blinkendes Positionslicht, Rauchspur, die nach hinten verblasst, Schatten am Boden, wächst zum Scheitel der Bahn.
- **Fabrik-Vorschau:** Schienenradius als Kreis, dazu Linien zu den Stationen in Reichweite (bei Stadt und Hafen: zur Fabrik in Reichweite).
- **Kriegsschiffe:** unter 75 % Rumpf wird die Jagd sofort abgebrochen und der Hafen angelaufen (vorher erst beim nächsten 2-Sekunden-Takt); ein Schiff in Reparatur wird als letztes für einen Marschbefehl genommen.
- **Geld am Anfang:** Menschen starten mit 250K Gold (`G.START_GOLD`), ein eroberter Bot bringt 60K statt 25K (`G.BOT_BOUNTY`), Nationen feuern in den ersten 10 Minuten keine Bomben (`G.NUKE_PEACE`).

## Übersichtlichkeit (13.11.2026, spät)
Ziel: die Karte so ruhig wie in OpenFront. Alles in `06_view.js`, die Palette in `03_game.js`.
- **Palette:** Nationen nehmen ihre Farbe aus einer festen, matten Liste (`G.PALETTE`, 48 Farben: 16 Farbtöne in drei Tönungen, Sättigung 0.28–0.36). Erst wenn alle vergeben sind, kommen dieselben Farben eine Stufe heller, dann dunkler. Bots sind blasses Grau. Die sechs Spielerfarben sind ebenfalls matt, eine Spur kräftiger.
- **Gelände und Wasser:** eine ruhige Wasserfarbe mit wenig Tiefenverlauf, Landfarben ein Viertel Richtung Grau und Richtung mittlere Helligkeit (`calm`), Relief halbiert. Besetztes Land zeigt das Gelände nur noch als Hauch.
- **Grenzen:** Landfarbe × 0.72; die eigene Grenze ist fast weiss.
- **Namen:** keine Flaggen (`G.flagOf` liefert nichts), Menschen schwarz, Nationen dunkelgrau, Bots heller grau. Gezeichnet wird nur, was auf dem Bildschirm gross genug ist (Nation 10.5 px, Bot 13 px), die Grössten zuerst, höchstens 60, und keiner über einen schon gezeichneten.
- **Gebäude:** jede Art hat eine eigene Form (`shape`): Stadt Sechseck, Hafen Fünfeck, Fabrik Quadrat, Verteidigungsposten Schild, Flugabwehr Kreis, Silo Dreieck. Nah (Zoom ≥ 2.2) mit Zeichen und Stufe, mittel nur die Form, fern (< 1.1) kleine Formen, wobei Gebäude desselben Besitzers im selben 15-px-Feld zu einer Form mit Zahl werden. Eigene haben einen weissen Rand, fremde einen hellen in ihrer Farbe. Neues Stadt-Zeichen (Hochhaus mit Fenstern statt Balken).
- **Aus der Ferne weggelassen:** fremde Züge und Handelsschiffe; fremde Kriegsschiffe und Boote sind ein Punkt; Schienen eine dünne Linie; Bootsrouten voll nur für die eigenen; Reichweite fremder Verteidigungsposten nur, solange man mit dem Besitzer kämpft.
- **Gold:** Einkommen und Gold-Meldungen auf der Karte weiss statt gelb.

## Erkennbarkeit (14.11.2026)
- **Gebäude:** Körper in einem tiefen Ton der Spielerfarbe (× 0.46), Rand weiss (eigene dicker), Zeichen weiss. Vorher war der Körper × 0.72 auf Land von × 0.95, also nur ein Viertel dunkler als der Untergrund: darum wirkten die Zeichen durchsichtig. Ein Gebäude steht immer auf dem Land seines Besitzers, also sagt das Land, wem es gehört; das Zeichen muss nur gesehen werden. Grössen: nah 18–30 (Zeichen ab Zoom 1.6 statt 2.2), mittel 14, fern 9.
- **Schiffe:** Rumpf in der Spielerfarbe mit tiefem Rand derselben Farbe, kein weisser Rumpf mehr. Beim Handelsschiff sitzt die Ladung als heller Punkt mittschiffs. Vorher war der Rumpf cremeweiss mit einer 1.6-px-Linie in der Spielerfarbe: die Linie verschwand und alle Handelsschiffe sahen gleich aus. OpenFront macht es umgekehrt, dort ersetzt der Zeichner vier Graustufen des Sprites durch Land- und Grenzfarbe des Besitzers.
- **Verbündete:** deren Grenze wird zu 45 % mit Grün gemischt (`View.borderColors`), neu berechnet, sobald eine Allianz entsteht oder zerbricht (`checkAllies`, einmal pro Bild).
- **Bevölkerungsbalken:** unter den Zahlen, Truppen durch Höchststand, zweiter Abschnitt für die Truppen in Angriffen und auf Booten, Beschriftung «X + Y / Max».
- **Schienen:** aus der Nähe gedämpfter, damit sie nicht über der Landschaft liegen.

## Antarktis und Klima (14.11.2026)
- **Antarktis auf beiden Weltkarten:** «Erde» reicht bis 80° Süd (5600 x 2902, vorher bis 57.5°), aus echten Küsten- und Höhendaten; die kleine Weltkarte ebenfalls bis 80° Süd (1126 x 800). Einzelheiten und Neubau: `doku/erde.md`. `tools/build_maps.py <geo> build welt` baut nur die genannten kleinen Karten neu; jede trägt jetzt `lat`/`lon` ihres Ausschnitts.
- **Klima auf allen Karten:** Höhe in Metern, Temperatur aus Breite und Höhe, Kälte bremst Angriff und Marsch (bis doppelt so langsam bei −45 °C, zusätzlich zur Bedeckung). Formeln und Beispiele in `doku/erde.md`, Abschnitt «Klima».
- **Hilfetext:** «alle Gebäude bis Stufe 100» (stand noch auf Stufe 5).

## Schienen wie ein Plan, Fabrik lesbar (14.11.2026, Nachmittag)
- **Gleise nur waagrecht und senkrecht** (`railPath` in `04b_rail.js`): Suche über vier Nachbarn statt acht, jeder Richtungswechsel kostet 3 Felder, Uferfelder 2 extra (Dijkstra über Feld und Fahrtrichtung). Das sind OpenFronts Regeln (`AStar.Rail.ts`: vier Nachbarn, `directionChangePenalty = 3`). `straighten` und `landLine` gibt es nicht mehr: vorher zog `straighten` Geraden in beliebigem Winkel, daher die treppigen Schrägen. Eine Strecke ist höchstens 2 × Reichweite lang, sonst wird sie nicht gebaut.
- **Zeichnen:** Schienen erscheinen erst ab Zoom 1.7 und sind ab 2.6 voll da (OpenFront: `railMinZoom 3`). Eigene und verbündete Strecken dunkel mit hellem Kern, fremde eine dünne graue Linie. Schwellen erst ab Zoom 5. Züge nur, wo Schienen zu sehen sind; Lok im tiefen Ton, Wagen in der Spielerfarbe, keine weissen Kästen mehr.
- **Handelsschiffe:** fremde erst ab Zoom 1.7 und kleiner; die Goldzahl nur über den eigenen.
- **Geld getrennt:** «Seehandel bringt …» und «Züge bringen …» sind zwei Meldungen (`h.shipTotal`, `h.trainTotal` laufen in der Simulation mit). Unter dem Balken steht eine Zeile: Stationen im eigenen Netz und was Züge und Schiffe in der letzten Minute gebracht haben.
- **Fabrik-Vorschau:** neben dem Preis steht, wie viele Stationen in Reichweite liegen und was das ungefähr pro Minute bringt (ein Zug alle 23 s, 10K an bis zu vier Halten).
- **Gebäude:** OpenFronts Umrisse (Stadt Kreis, Hafen Fünfeck, Fabrik Sechseck, Posten Achteck, Flugabwehr Quadrat, Silo Dreieck), Körper im satten tiefen Ton der Spielerfarbe statt in grauem Dunkel, weisser Rand, etwas grösser (nah 20–32, mittel 15, fern 10).

## Zoom mit zwei Fingern (15.11.2026)
- **Der Punkt zwischen den Fingern bleibt dort:** beim Aufsetzen des zweiten Fingers merkt sich die Bedienung den Kartenpunkt zwischen den Fingern und den Zoom; jede Bewegung legt genau diesen Punkt wieder zwischen die Finger (`View.zoomTo`, `startPinch` in `07_ui.js`). Vorher wurden viele kleine Schritte aufaddiert.
- **Hängengebliebener Finger:** meldete das Handy das Abheben eines Fingers nicht, blieb er in der Liste, und der nächste einzelne Finger galt als Zoom gegen einen Punkt, an dem nichts war. Der erste Finger einer neuen Berührung räumt die Liste jetzt auf; `lostpointercapture` zählt als Abheben.
- **Seite zoomt nicht mehr mit:** Safari auf dem iPhone beachtet «user-scalable=no» nicht. Lag ein Finger auf einer Leiste, zoomte die ganze Seite statt der Karte. Jetzt `touch-action: pan-x pan-y` auf der Seite und die `gesture`-Ereignisse sind abgestellt.
- **Am Anschlag:** am nächsten und am fernsten Zoom wird neu gemessen, Umkehren zoomt sofort.
- Test: `node test/pinch.js`.

## Vollbild (16.11.2026)
- **Knopf in der Leiste oben rechts** (`#bFull`, vor dem Menü): schaltet Vollbild ein und aus, das Symbol wechselt. Die Karte nimmt danach die neue Grösse an (`fullscreenchange` ruft `view.resize`).
- **Handy:** ein Tippen auf «Start» schaltet gleich auf Vollbild (nur bei Touch, `pointer: coarse`); am Desktop bleibt das Fenster, wie es ist.
- **iPhone:** Safari kann eine Seite auf dem iPhone nicht ins Vollbild schalten. Der Knopf erklärt dort «Teilen → Zum Home-Bildschirm»; dank `apple-mobile-web-app-capable` startet das Spiel von dort ohne Leisten. Läuft es so schon, ist der Knopf ausgeblendet.
- Keine eigene Taste (am Desktop gibt es F11; `N` ist die Aufstellung).
- Test: `node test/vollbild.js`.

## Abfang, Schiffe, Stoss (16.11.2026)
- **Flugabwehr trifft sichtbar:** Die Bombe fliegt im Bild auf einem Bogen (bis 70 Felder hoch), die Abwehrrakete flog im Bild aber am Boden zum Punkt unter der Bombe und «traf» den Schatten. Jetzt steigt die Rakete mit Rauchspur vom Werfer zur Bombe auf ihren Bogen (`drawInterceptor`), und der Abschuss ist ein Blitz mit Ring und Rauch dort oben (`fx` mit `air`). Die Simulation ist unverändert.
- **Gekaperte Handelsschiffe:** Die Ladung trägt immer die Farbe des jetzigen Besitzers (vorher blieb sie nach dem Kapern goldgelb); ein kleiner goldener Punkt auf der Brücke zeigt, dass es gekapert ist.
- **Kein Schaum mehr hinter Schiffen:** Kriegs- und Handelsschiffe ziehen keine Spur mehr. Der Kurs der Truppenboote bleibt.
- **Dichte nur für die Verteidigung:** Ein Stoss nimmt seine Truppen wie die ganze Front sofort aus dem ganzen Land (`attack`), nichts marschiert mehr nach. Grund: Die Idee des Netzes ist die Verteidigung; ein Stoss aus einer dünnen Ecke blieb sonst stecken, bevor die Truppen da waren.
- **Weg des Stosses in acht Richtungen** (`thrustRoute`): Mit vier Richtungen kosten alle Treppen gleich viel, und der Weg kam als L heraus (erst quer, dann gerade hoch). Jetzt mit Schrägschritten (Kosten √2, nicht über eine fremde Ecke).
- **Vorschau ehrlich** (`thrustEstimate`): Vorher rechnete sie mit den vollen Truppen bis zum Ziel und ohne Flanken: «reicht etwa 60 %», im Spiel kam der Keil 10 % weit. Jetzt spielt sie den Kampf auf einer Schattenkopie des Korridors Tick für Tick durch, mit derselben Reihenfolge der Felder (eigener Würfel, damit der Spielwürfel unberührt bleibt), dem Tempo der Spitze, der Front-Länge, schrumpfenden Truppen beim Angreifer und beim Verteidiger, dünner werdenden Zellen und grob den Reserven. Gemessen (`node test/kampf.js stoss`): Vorschau und echt treffen in fünf von sechs Fällen auf 10 % genau (z. B. Keil 10 %: 64 % / 67 %). Grün heisst jetzt: kommt an und hat noch ein Viertel übrig.

## Handelsschiffe nach dem Kapern (16.11.2026, Abend)
- **Kein Sprung mehr beim Kapern:** `captureTrade` löschte die Route; das Bild fiel auf die rohe Kachel zurück, und die neue Route begann meist in Gegenrichtung. Gemessen 37 Sprünge im Moment der Kaperung und 38 beim Anhängen der neuen Route in 32 s. Jetzt behält das Schiff seine Route, und die neue wird 6 Felder voraus angehängt (`tradeHome`, wie `sail` bei Kriegsschiffen). 6 statt 3 Felder, weil das Bild die Lage über 3.5 Felder vor und zurück mittelt (`View.pose`); bei 3 sprang der Mittelwert, sobald die neue Route dran war. Danach: 1 Sprung bei gekaperten Schiffen, 0 Auffälligkeiten bei den übrigen.
- **Neues Ziel, wenn der Hafen fällt:** Ein gekapertes Schiff fuhr weiter auf seinen Zielhafen zu, auch wenn dieser zerstört war oder einem anderen gehörte (gemessen 479 Schiff-Ticks), und verschwand dann samt Gold. Jetzt wendet es zum nächsten Hafen seines Besitzers (`portNear`); gibt es keinen mehr, wird das Gold gutgeschrieben.
- **Kapern nur mit Hafen:** Ein Kriegsschiff jagt Handelsschiffe nur, wenn sein Besitzer im selben Gewässer einen Hafen hat. Vorher wurde auch ohne Hafen gekapert (22 Fälle), und das Schiff verschwand auf offener See.
- Test: `node test/handel.js`.

## Tabelle «Rohstoffe» (17.11.2026)
- **Neu in der Version «Rohstoffe»:** eine Tabelle mit allem, was man an Rohstoffen und Fabrikwaren hat, und Knöpfen zum Leveln direkt dort (Anlagen auf Vorkommen und die Fabriken pro Land). Einzelheiten in `doku/rohstoffe.md`. Nur Bedienung, keine neuen Regeln; `03c_res.js` ist unverändert.
- **Behoben:** `showIncome` gab es zweimal in `07_ui.js`, die zweite (Zeile unter dem Balken) überschrieb die erste, darum öffnete ein Klick aufs Gold nichts. Und «Weiterspielen» in der Hilfe schloss das Fenster nicht (`act === 'resume'` statt `what === 'resume'`).
- Test: `node test/rohstofftabelle.js [desktop]`.

## Bots breiten sich früh aus und nicht mehr rund (20.11.2026)
Gemessen (Erde, 150 Bots): Die Bots hielten am Anfang so viel Reserve zurück, dass sie in den ersten Sekunden fast nichts nahmen, und wuchsen dann als Kreis (Füllung des umschliessenden Rechtecks 0.68). Jetzt behält ein kleiner Bot nur halb so viel zurück (bis 30 % seiner Zielgrösse) und greift mit einem Richtungsangriff (`AI.stretch`) in eine eigene Richtung an, die sich bei jedem Zug etwas dreht. Ergebnis: nach 10 s 77 statt 49 Felder (Mittelwert), Füllung 0.52, also Arme und Ausbuchtungen. Nach 60 s etwa gleich gross wie vorher.

## Bots schneller, weniger Gold (20.11.2026, Abend)
Wunsch des Besitzers: Bots sollen sich etwas schneller ausbreiten, und Bots bringen zu viel Gold.
- **Schneller:** Ein Bot zieht alle 28–52 Ticks statt 42–78 (`AI`, `05_ai.js`), und sein Angriff auf freies Land kommt pro Tick mit 1.9 statt 1.4 Feldern je Frontfeld voran (Menschen und Nationen 2). Gemessen (Welt, 150 Bots, Mittelwert Felder pro Bot): 10 s 75 statt 62, 30 s 323 statt 228, 60 s 748 statt 616, 120 s 1003 statt 875. Die Zielgrösse ist gleich geblieben.
- **20 % weniger Gold:** Wer einen Bot erobert, bekommt sein Gold, die Prämie und das Landgold nur noch zu 80 % (`G.BOT_LOOT`, `Game.lootValue`). Die Anzeige in der Spieler-Info rechnet mit derselben Funktion.

## Feldzug: zeigen statt erklären (20.11.2026)
Die Lern-Levels erklären nicht mehr mit langen Texten. Tipps haben nur noch ein paar Worte; goldene Kartennadeln (mit Pfeil am Rand, wenn das Ziel nicht im Bild ist) zeigen, wo man tippen soll, und ein goldenes Dreieck am Truppenbalken zeigt, wo die Truppen am schnellsten wachsen (42 %). Neues Level 2 «Kornkammer»: mehr Land und Städte bringen mehr Truppen, wer weniger losschickt, wächst schneller (Quest: 40K Truppen). Die übrigen Levels rücken um eins nach (jetzt 11 Lern-Levels); gespeicherte Sterne werden mitverschoben. Im Level keine Startmeldungen mehr im Nachrichtenfeld. Details: `doku/feldzug.md`.

## Feldzug: schneller ausbreiten (21.11.2026)
Wunsch des Besitzers: Im Tutorial breitet man sich zu langsam aus. Grund: Das Tempo jeder Front hängt an der Kartengrösse (`S`), und die kleinen Level-Karten (rund 280 × 200) liegen an der Untergrenze 0.4; die Weltkarte hat 0.67. Jetzt läuft jedes Level mindestens mit dem Tempo der Weltkarte (`G.LEVEL_PACE` = 0.67, in `levelSetup`). Gemessen (Level 1, Start in der Mitte, immer 30 % losschicken): nach 20 s 2541 statt 1175 Felder, nach 30 s 5285 statt 2215, die halbe Insel nach 40 s statt 56 s. Gilt für alle in einem Level, auch für Bots und Nationen. `node test/level.js`: alle Levels weiterhin zu gewinnen.

## Rohstoffe: alles aus dem normalen Spiel (29.11.2026)
Wunsch des Besitzers: Was das normale Spiel hat, soll auch die Version «Rohstoffe» haben. Die Regeln waren schon gleich (gleiche Quellen); gefehlt haben auf dem Startbildschirm «Levels», «Änderungen» und die Karte «Erde (leicht)». Diese sind jetzt da (`src/07_ui.js`). Levels und Szenen zeigen keine Meldung «ohne Rohstoffe» mehr; «Erde (leicht)» läuft ohne Rohstoffe. Kein Eintrag in «Änderungen», weil sich im Spiel selbst nichts ändert.
