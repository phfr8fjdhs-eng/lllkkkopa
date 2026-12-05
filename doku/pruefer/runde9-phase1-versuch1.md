# Prüfer Runde 9, Phase 1, Versuch 1 (wörtlich)

Bilder: `docs/assets/runde9/phase1/versuch1/`

## Grobe Fehler
1. **Glashalle fehlt ganz.** In der Szene 168 der Stufe E sieht man Bahnsteige, Weichen und Prellböcke, aber kein Hallendach, keine Bögen und keinen Hallenschatten auf dem Vorplatz. Bild: szene/szene168_stufe4_spiel.png, x 670–770 / y 225–310. Kriterium 4.
2. **Isoliertes Gleis im kleinen Bahnhof (B/C).** Das obere Gleis hat an beiden Enden einen roten Prellbock und weder eine Weiche noch eine Verbindung zur Strecke.
   - szene167_nah.png, x 685–820 / y 330–350
   - szene167_stufe2_spiel.png, x 565–700 / y 268–290
   - szene167_mittel.png, x 663–730 / y 355–365
   - szene168_stufe2_spiel.png, x 565–700 / y 330–352
   - Kriterium 2; die früher verlangte Weiche über 20 Pixel fehlt (Kriterium 6).
3. **Gleis beginnt im Gras ohne Anschluss.** Das Gleis beginnt ohne Prellbock und läuft schräg hinunter in das Stadtgleis. Nach Norden setzt es sich als senkrechtes Gleis fort und endet stumpf. Bild: spaet/erde_spiel.png, x 588–612 / y 317–332, Fortsetzung bis x 650 / y 380. Kriterium 2.
4. **Hochhaus steht auf der Strasse.** Der obere Teil des Turms ragt auf den Asphalt der Ost-Gasse am runden Platz. Bild: szene168_stufe4_spiel.png, x 639–662 / y 486–500. Kriterium 1.
5. **Hochhaus steht auf der Querstrasse zwischen den Blockreihen.** Der Kopf des Turms liegt auf dem Asphalt. Bild: szene167_stufe4_spiel.png, x 446–466 / y 425–440. Kriterium 1.
6. **Fabrikbauten liegen auf der Gleisschleife.** Das Gleis um die Fabrik verschwindet auf der Westseite unter dem grauen Bau und dem Backsteinbau. Bild: spaet/erde_spiel.png, x 225–260 / y 388–445. Kriterien 1 und 2.
7. **Weichen als gerade Schrägen mit gleich langen Stufen** statt S-Bögen. Die Schienen auf der Schräge sind zerrissen, zwischen den auseinanderlaufenden Gleisen liegt eine graue Keilfläche. Betroffen sind alle Glashallen:
   - szene167_stufe4_spiel.png: West x 597–673 / y 173–207, Ost x 760–840 / y 207–240
   - szene169_form1.png: x 620–735 / y 170–215 und x 820–900 / y 205–245
   - szene169_form2/3/4/5.png: jeweils die gleichen Weichen links und rechts der Halle
   - szene168_stufe4_spiel.png: x 600–680 / y 240–275 und x 775–840 / y 270–305
   - erde_spiel.png: x 395–480 / y 290–320 und x 540–610 / y 315–380
   - Kriterium 3.
8. **Strecke als lange gerade Treppe.** Die Ausfahrt aus dem Bahnhof ist kein Bogen; die Landstrasse daneben ist genauso gezeichnet. Bild: szene168_stufe4_spiel.png, x 893–1003 / y 300–377 (ebenso szene168_mittel). Kriterium 3.
9. **Rote, deckende Rechtecke über dem Stadtplan** (Farbe #d05c54, vermutlich die Gebietsgrenze in Feldblöcken). Sie liegen über dem Wendeplatz, den Strassen, den Gehwegen und Bauten, eckig und nicht rund. Bild: spaet/erde_spiel.png, x 580–600 / y 370–410, x 613–662 / y 310–323, x 662–676 / y 323–340, x 660–675 / y 430–445, x 697–710 / y 395–410. Das ist ausserhalb der Liste, macht den Stadtplan aber unlesbar.

## Mittlere Fehler
1. **Bus berührt Empfangsgebäude und Taxis.** Der Umriss des Busses stösst bei x 792 diagonal an den Gebäuderand und an dessen Schatten, bei x 832/836 direkt an das erste Taxi. Die Taxis teilen sich ihre Umrisse.
   - szene169_form1.png, x 788–898 / y 290–318
   - gleich in szene167_stufe4_spiel.png, x 728–836 / y 292–318, in form2 bis form5 und in szene168_stufe4_spiel.png, x 727–860 / y 345–375
   - Kriterium 4.
2. **Bus am kleinen Bahnhof steht nicht frei.** Er steht auf dem Gehwegring des Wendeplatzes, klebt am Bahnhofsgebäude, und es gibt kein Bushaltdach.
   - szene167_nah.png, x 678–710 / y 286–310
   - szene167_stufe2_spiel.png, x 557–590 / y 228–248
   - szene168_stufe2_spiel.png, x 558–590 / y 288–310
   - Kriterium 6.
3. **Hauptstrasse schliesst nicht an die Landstrasse an.** Die Hauptstrasse endet mit einem dünnen grauen Gehwegstummel. Die Landstrasse mündet stattdessen in die Ostseite des Vorplatzes.
   - szene167_stufe4_spiel.png: Stummel x 878–918 / y 340–346, Einmündung x 860–900 / y 265–290
   - szene167_mittel.png: x 1180–1200 / y 568
   - szene168_stufe4_spiel.png: x 878–918 / y 398–405
   - Kriterium 5.
4. **Landstrasse zwischen den Städten als loses Stück.** Sie hat Anschluss an keine Hauptstrasse, beide Hauptstrassen enden in Gehwegstummeln, und das Stück stösst oben an den Gleisrand.
   - szene169_form1.png: x 918–1082 / y 258–292, Stummel x 938–978 und x 1046–1086 / y 338–347
   - form2: x 80–240 / y 265–290
   - form4: x 918–1082 / y 205–230
   - form5: x 80–240 / y 265–290
   - Kriterium 5.
5. **Formlose Asphaltflecken neben der Gleiskurve.** Es sind Strassenreste ohne Anschluss. Bild: szene169_form2.png, x 920–970 / y 335–385, x 1015–1062 / y 268–350 und x 905–950 / y 595–640; gleich in form3, x 80–130 / y 280–325 und x 175–240 / y 210–290. Kriterium 5.
6. **Zu enger, unrunder Gleisbogen.** Der Bogen von waagrecht nach senkrecht hat etwa 8 bis 9 Kunstpixel Radius, ist unsymmetrisch und hat eine 45°-Treppe im Bogen.
   - szene169_form2.png, x 947–985 / y 305–350
   - szene167_stufe4_spiel.png, x 990–1030 / y 185–250 (Radius etwa 9 Kunstpixel)
   - Kriterium 3.
7. **Versatz und gequetschte Doppelgleise.** Zwei parallele Gleise im Bogen stossen aneinander und bilden ein graues Band. Das rechte Gleis springt bei y ≈ 190–215 um 1 Kunstpixel. Die Gleise laufen auf der Flussbrücke zu einem Knäuel zusammen, dazu kommt ein dunkler Klotz auf dem Wasser.
   - Gleise im Bogen: szene167_stufe4_spiel.png, x 1010–1065 / y 75–250
   - Knäuel und Klotz: x 1050–1100 / y 65–115
   - Gleiche Lage in szene167_stufe2/stufe0
   - Kriterium 3.
8. **Weiche auf dem Fluss.** Am Westende des grossen Bahnhofs gabelt sich die Strecke genau über dem Fluss. Bild: erde_spiel.png, x 340–395 / y 310–345. Kriterium 3.
9. **Bauten auf dem Gehweg statt dahinter.** In szene168_stufe4_spiel.png steht der Anbau des Turms auf dem Gehwegring des Wendeplatzes (x 390–412 / y 300–350), und das Haus rechts davon beginnt direkt am Asphalt (x 442–448 / y 298–353). In szene167_stufe4_spiel.png liegt das Dachteil über dem oberen Gehweg (x 390–403 / y 354–365). Kriterium 1.
10. **Antenne des Turms über der Querstrasse.** Bild: szene167_stufe4_spiel.png, x 653–665 / y 420–440. Kriterium 1 («auch nicht das Dach»).
11. **Fabrikbau sitzt auf dem oberen Gleisrand.** Der untere Mauerrand liegt auf dem Gleisbett des Werkgleises. Bild: szene168_mittel.png, x 1003–1048 / y 370–378; gleich in szene168_stufe4_spiel.png, x 1245–1280 / y 370–380. Kriterium 1.
12. **Hauptstrasse quert den Fluss ohne Brücke.** Es fehlen Geländer und Widerlager, und der Fluss läuft durch die linke Ecke des Vorplatzes. Bild: erde_spiel.png, x 400–418 / y 340–405. Kriterium 6.

## Kleine Fehler
1. **Lose graue Gehwegstriche und gestrichelte Linien im Gras.**
   - szene168_stufe0_spiel.png: x 590–598 / y 442–470
   - szene167_stufe0_spiel.png: x 493–500 / y 358–405
   - szene169_form4.png: x 940–985 und x 1040–1085 / y 345 und y 370
   - szene169_form5.png: x 100–145 und x 200–245 / y 395 und y 430
2. **Schatten des Baums als grüne Blöcke auf Gleisrand und Kies.** Bild: szene167_nah.png, x 742–755 / y 326–330 und x 762–774 / y 354–358; szene168_stufe2_spiel.png, x 643–653 / y 347–352.
3. **Bahnhofsgebäude B/C ersetzt den Hausbahnsteig.** Seine unterste Reihe liegt auf der Zeile des Bahnsteigs, direkt an der Gleiskante. Die Bahnsteige sind nur 1 Kunstpixel tief, und die Treppen sind kaum zu erkennen. Bild: szene167_nah.png, x 718–746 / y 320–326. Kriterien 1 und 6.
4. **Dach des Bahnsteigs (A) überdeckt die Ecke des Häuschens.** Bild: szene168_stufe0_spiel.png, x 602–610 / y 338–347. Kriterium 1.
5. **Prellbock ragt über die Dachkante der Glashalle.** Der rote Pfosten sitzt am Ostende des oberen Hallengleises auf der Hallenkante. Bild: szene169_form1.png, x 818–822 / y 162–190; ebenso in szene167_stufe4_spiel.png. Kriterium 4.
6. **Zwei Gleise kreuzen sich ohne Weiche.** Bild: erde_spiel.png, x 625–650 / y 405–435.
7. **Unruhige Strassenecke.** Die Ecke ist ein eckiger Klotz statt eines Bogens, und Strichreste der Mittellinie ragen hinein. Bild: szene167_stufe4_spiel.png, x 975–1040 / y 260–310.
8. **Sichtbare Kante im Grün** (verschiedene Tönung links und rechts der Kachelgrenze). Bild: szene169_form5.png, x 490 / y 0–430.

## In Ordnung
- Glashalle (167, form1 bis form5, erde_spiel): eigene Zone auf Beton. Die Weichen liegen draussen neben der Halle, nicht unter dem Dach. Die Strecke läuft nicht unter Vorplatz oder Empfangsgebäude durch.
- Der Bahnhof liegt nördlich der Hauptstrasse: 167 und form1 etwa 17 Kunstpixel zwischen Hallenunterkante und Strasse, 168 etwa 22 zwischen dem untersten Gleis und der Strasse.
- Vorplatz etwa 16 bis 17 Kunstpixel tief. Der Hallenschatten fällt auf den Vorplatz (167, form1). Bus und drei Taxis stehen auf dem Vorplatz.
- Kein Stadion direkt am Bahnhof; das Stadion in form3 steht weit weg.
- Rote Prellböcke an den Gleisenden. Bahnhofsgleis und Streckengleis liegen auf derselben Zeile in 167 (stufe0 und stufe2) und in 168 (stufe0 und stufe2).
- Fabrik an Gleis und Strasse angeschlossen (168 mittel). Die Gleisschleife der Fabrik in erde_spiel ist auf der Nord- und Westseite einigermassen gleichmässig gerundet.
- Strassenbrücke flach mit weissem Geländer und Widerlagern (168, 167 mittel); die Bahnbrücke ist gerade.
- Felder in erde_nah und erde_mittel deckend und unregelmässig.
- Keine Rauten, keine Emojis, keine weichen Verläufe gefunden. Wendeplätze rund mit Gehweg.
- Die Startbilder (start/*) zeigen noch keine Stadt; dazu gibt es nichts zu beanstanden.

Zählung: grob 9, mittel 12, klein 8
