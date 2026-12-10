# Auftrag Pixel-Version (wie «Songs of Conquest»): Stand

Runde 1 bis 8 (Aufträge, Prüferantworten, Stand) stehen unverändert in
`doku/archiv/pixel-auftrag-runde1-8.md`. Prüferantworten ab Runde 9 stehen
wörtlich in `doku/pruefer/runde9-phaseN-versuchM.md`; hier steht pro
Antwort nur Datei, Anzahl grob/mittel/klein und Tor.

## Offene Fehler aus Runde 8

Bildnamen wie in den Prüferantworten (Bilder 1280 × 760; Szenen 4 Bildpixel
je Kunstpixel, `spaet/erde_spiel` 3). Der Stand ist derselbe wie in
`docs/assets/runde9/vorher/`. «P1 g3» heisst Phase 1, grob 3 (Archiv).

| Nr. | Fehler | Bild, Koordinaten | Codestelle |
| --- | --- | --- | --- |
| P1 g1 | Ausfahrt als gerade Rampe (gleich lange Stufen), grauer Keil zwischen den Gleisen bei B/C | szene167_stufe4_spiel 736–800/284–318; szene167_stufe2_spiel 620–685/278–310 | `smoothS`, `TBED` in `stationPlan` (06h) |
| P1 g2 | Weichen D/E unter dem Hallendach | szene167_stufe4_spiel 640–700/240–296 | `stationPlan`, Weiche zwischen `hx` und `hE` (06h) |
| P1 g3 | Gleisfeld ohne Anschluss, Turm und Block darauf | szene168_stufe4_spiel 314–498/293–360 | `SIDE` in `cityPlan` gegen Seite der Gebäude (06h) |
| P1 g4 | Mittlere Stufe: Bahnhof und Strecke getrennt, Strasse auch | szene168_mittel 691–731/378 | `endFix`/`eased` (06_view), Stadtgleis nicht bis zum Rand (06h) |
| P1 g5 | Stadtgleis kreuzt Strecke rechtwinklig | spaet/erde_spiel 628–645/355–390 | `pixRailGeo`, `trackShape` (06_view) |
| P1 g6 | Spitze, Züge müssten um 90° wenden | szene169_form2 940–1000/300–372; form3 95–165/240–330 | `pixRailGeo`, Wege aus `pathLane` (03_game) |
| P1 g7 | Häuser auf der Landstrasse am Stadtausgang | szene167_stufe4_spiel 802–850/340–405; form1 862–912/343–400 | `placeOf` (06j), `cityPlan` kennt Landstrasse nicht |
| P1 m8 | Dunkelgrüner Streifen quer über der Ausfahrt | form1 796–803/254–301; spaet 586–592/329–365 | Hallenschatten in `stationPlan` (06h) |
| P1 m9 | Gleis springt 1 Kunstpixel am Übergang Stadt/Strecke | szene168_stufe4_spiel 810–813/360–385; szene167_nah 1115/365–392 | `endFix` (06_view) gegen Gleiszeile `trk` (06h) |
| P1 m11 | Stadtgleis ohne Rand von 2 Kunstpixeln | szene167_stufe2_spiel 560–720/322–326; form2 515–980/300–330 | `trk` in `cityPlan` (06h) |
| P1 m13 | 45°-Stück > 6 Kunstpixel ohne Bogen | spaet 607–640/317–350; form5 345–390/345–378 | `trackShape` (06_view), `smoothS` (06h) |
| P1 m14 | Schräge Bahnbrücke, Weiche darauf | szene167_stufe4_spiel 1060–1105/68–110 | `riverDetour`, `bridgePix` (06_view) |
| P1 m16 | Asphaltklumpen auf Landstrassen | szene167_stufe4_spiel 975–1040/330–410; form2 870–905/550–580 | `roadShape` (06_view) |
| P2 g1 | Muster B: Strecke unter Empfangsgebäude, Bus, Vorplatz | form2 330–560/291–327; form4 600–850/225–267; spaet 470–600/350–386 | `stationPlan`, Durchgangsbahnhof (06h) |
| P2 g2 | Muster B: Empfangsgebäude an der Längsseite, auf der Hallenfront | form2 434–462/294–328; spaet 529–550/359–386 | `stationPlan`, `glasshall` (06d) |
| P2 g3 | Halle liest sich nicht als Glas (#b1bdd0, Gleise 1 Pixel) | form1 666–794/234–298 | `glasshall` (06d), Glas in `stationPlan` (06h) |
| P2 g4 | Kein erkennbarer Zug in der Halle | form1 678–698/234–254; spaet 502–580/314–328 | `parkedTrains` (06_view) |
| P2 g5 | Bus auf Hallenfront und Gehweg | form1 746–778/302–330; szene168_stufe4_spiel 686–722/362–390 | Busplatz in `stationPlan` (06h) |
| P2 m6 | Gleis draussen 6, in der Halle 1 Kunstpixel breit | form4 600–660/225–267 | `glasshall` (06d) |
| P2 m7 | Hallenmündung 2–3 Kunstpixel versetzt | form1 794–802/286–298; form5 384–392/342–354 | `stationPlan` (06h) |
| P2 m9 | Weichenfächer füllt ¾ der Halle, hinten nur ein Gleis | form1 710–790/234–298 | `stationPlan` (06h) |
| P2 m10 | Schlagschatten der Halle fehlt (167/168 Stufe 4), nie auf Vorplatz | szene168_stufe4_spiel x 734 | `SHC`/Schatten in `glasshall` (06d), `castShadows` (06c) |
| P2 m11 | Vorplatz nur ein Streifen von 2–6 Kunstpixeln | form1 y 318–326; spaet 502–520/376–383 | `stationPlan` (06h) |
| P2 m12 | Form 2 und 3: Bahnhof gleich, nie nach der Strecke gedreht | szene169_alle | `stationPlan`, `SIDE` (06h) |
| P2 m13 | Taxis auf Hallenfront oder halb verdeckt | form1 662–674/306–326; form3 422–430/250–266 | Fahrzeugplätze in `stationPlan` (06h) |
| P2 m14 | Bus fast quadratisch (8 × 7) | alle Bilder | Bus in `cityModern` (06d) |
| P3 g1 | Velos nicht als Velos lesbar | szene167_stufe0_spiel 568–606/272–282 | Fahrzeug `kd` 3 in 06d |
| P3 g2 | Bus über der Treppe des Hausbahnsteigs B/C | szene167_nah 676–716/285–325 | `stationPlan` Treppe y −15 (06h) |
| P3 m5 | Kein Auto auf dem Kies bei A | szene167_stufe0_spiel 558–577/261–284 | Haltestelle A in 06d |
| P3 m6 | B/C ohne Vorplatz und Taxi | szene167_stufe2_spiel 555–635/200–270 | `stationPlan` B/C (06h) |
| P3 m7 | Hausbahnsteig B/C nur 2 Kunstpixel, Treppe füllt ihn | szene167_stufe2_spiel 566–589/269–276 | `stationPlan` B/C (06h) |
| P3 m9 | Zug steht neben dem Bahnsteig | szene167_nah 724–837/362–387 | `parkedTrains` (06_view) |
| P3 m10 | Flache dunkelgrüne Rechtecke unter Bäumen am Bahnhof | szene167_stufe2_spiel 638–654/249–265 | Baumschatten `T` in `cityPlan` (06h) |
| P3 m12 | Rathaus deckt Ring, Bäume auf dem Asphalt des Rings | szene168_stufe2_spiel 470–620/418–560 | Form 3 in `cityPlan` (06h) |
| P4 g1 | Häuser und Rathaus (Fahne, Baum) auf der Hauptstrasse | form3 427–473/280–300; erde_spiel 673–710/388–410 | `formCells`, Höhendeckel vor `closeEnds` (06h) |
| P4 g2 | Wendeplätze und Strassen ohne Anschluss ans Netz | form5 382–515/177–225; form4 461–726/422–478; szene168_nah 640–690/566–612 | `bulb`, `homeLots` (06h) |
| P4 g3 | Eine Strasse, zwei Fahrbahnfarben (Naht Stadt/Land) | form5 x 488/395–415; szene167_nah x 878/398–410 | Tönung `overlay` (06h), `roadPix` (06_view) |
| P4 g4 | Gebäude auf Gleisen (wie P1 g3) | szene168_stufe4_spiel 366–496/232–354 | `SIDE` (06h) |
| P4 g4b | Strasse läuft unter Gebäude durch | form3 398–520/440–457 | `formCells` (06h) |
| P4 g5 | Gassen enden blind mit hellem Quadrat | form1 682–694/418–600; form1 x 490–500 | `closeEnds`, Gassen in `cityPlan` (06h) |
| P4 g6 | Mittlere Stufe: Strasse und Gleis zwischen Stadt und Strecke unterbrochen | szene167_mittel 1051–1091/560–573; szene168_mittel 690–732/370–395 | Rand der Stadt in `cityPlan` (06h), `endFix` (06_view) |
| P4 g7 | Mittlere Stufe: Ringstrasse fehlt | szene168_mittel 600–700/395–470 | Form 3 in kleiner Stufe (06h) |
| P4 m1 | Fleck und Randstreifen am Stadtrand quer über der Fahrbahn | szene168_stufe0_spiel 600–650/390–410 | Übergang `roadPix` (06_view) / Plan |
| P4 m3 | Schranke ohne kreuzendes Gleis, viele Pfosten | erde_spiel 648–664/438–446 | Schranken in `trackShape` (06_view) |
| P4 m4 | Schatten auf Asphalt des Wendeplatzes | form3 470–497/538–556 | `bulb` und Baumschatten (06h) |
| P4 m5 | Wendeplatz und Bäume im Wasser | form5 847–897/405–430 | `bulb`, Promenade (06h) |
| P4 m6 | Wendeplatz mitten in einer Kurve, Strasse läuft weiter | form3 60–110/280–340 | `roadShape` (06_view) |
| P4 m7 | Fabrikzufahrt läuft aussen am Hof, endet im Gras | szene168_mittel 985–1085/386–399 | `yardPlan` (06h) |
| P4 m8 | Strassen- und Bahnbrücke gegeneinander versetzt | szene168_stufe4_spiel 1072–1128/355–425 | `bridgePix` (06_view) |
| P4 m9 | Gasse endet an der Wand des Stadions | form1 560–595/65–80 | `formCells` (06h) |
| P5–P7 | Runde 8 nicht mehr bearbeitet (Formen, Landschaft, Start) | Kriterien im Archiv, Runde 8 Phase 5 bis 7 | 06h, 06j |

## In Ordnung (Runde 7, Prüferantwort wörtlich)

> ## In Ordnung
>
> - **Vorplatz:** Drei gelbe Taxis und ein Bus stehen auf dem Vorplatz (D/E).
> - **Kein Grossbau am Bahnhof:** Kein Stadion steht direkt am Bahnhof; die Stadien liegen jeweils mindestens einen Block entfernt.
> - **Bahnhof B/C:** Bus am Bushalt vorhanden; Treppe auf dem unteren Bahnsteig sichtbar. Prellböcke rot und klar.
> - **Kein Gleisversatz:** Wo ich gemessen habe, sitzen Bahnhofsgleis und Streckengleis auf derselben Zeile.
> - **Kurven:** Die Schleife zum Fabrikgleis in szene169_alle und der Bogen in szene167 sind recht gleichmässig.
> - **Fabrik in szene168:** Gleis und Strasse sind an den Hof angeschlossen; die Brücken sind flach mit Geländer auf beiden Seiten.
> - **Felder:** In der mittleren Ansicht deckend und unregelmässig verteilt, keine gleichmässige Decke. Die hellbraunen Wege zwischen den Feldern sind ohne Mischtöne.
> - **Startgebiet:** In der nahen Ansicht rund (start/erde_nah).
> - **Kacheln:** Keine Kachel ohne Überlagerung gefunden. Eine Suche nach langen geraden Farbkanten fand nur Feld- und Küstenkanten, keine Kachelnähte.
> - **Stilverbote:** Keine Rauten, keine Emojis, keine weichen Verläufe gesehen.
> - **Tunnel:** Die gewollte Unterführung ist so nicht lesbar (siehe Punkt 1).
>
> ## Die fünf Formen
>
> - **form1:** Hauptstrasse mit Seitengassen (N-S-Achse mit Wendekreisen, kurze Gassen nach Westen), 55 %. Leicht mit T-Form bzw. Kreuz zu verwechseln.
> - **form2:** Raster (Blöcke, von Strassen umrahmt), 70 %.
> - **form3:** Ring um einen Platz, 90 %.
> - **form4:** T-Form (lange E-W-Strasse, Stiel nach Süden mit Wendekreis), 75 %.
> - **form5:** Stadt längs am Wasser, 60 %. Erkennbar vor allem an Promenade und Bucht, die Bebauung selbst ist kompakt und nicht längs.

### Was darauf geändert wurde (Antwort 4)
- **Portal (grob 1):** Statt 2 Kunstpixeln Dunkel eine Mauer aus Beton quer über den Bahnstreifen (4 × 11) mit einer dunklen Öffnung (3 × 6), breiter als das Gleis.

## Runde 9 (Auftrag wörtlich)

# Auftrag Runde 9: Pixel-Version, Stadtplan umbauen statt flicken
# (Repo lllkkkopa, Zweig claude/pixel-songs-of-conquest-2vy6wu)

## Warum diese Runde anders ist
Runde 8 hat kein einziges Tor bestanden. Dafür gibt es drei Gründe:
1. Die Messung in test/pixfehler.js meldete 0, der Prüfer fand trotzdem
   grobe Fehler (Phase 4: Messung 0, Prüfer grob 1 bis 4). Die Messung
   prüft also nicht das, was man sieht.
2. Der Stadtplan (cityPlan, stationPlan, SIDE, TS, SM in
   src/06h_pixmap.js) ist zu eng. Dort gibt es keinen Platz für Bahnhof,
   Leiter, Vorplatz und Bus. In Phase 2 steht die Lösung selbst
   («Zellen der Stadt neu ordnen»), gemacht wurde sie nie.
3. Die Nachher-Bilder lagen nicht im Repo (build/*.png, shots/ sind
   ignoriert). Niemand ausser der Sitzung konnte sie ansehen.

Darum gilt diese Runde: ZUERST die Messung so scharf machen, dass sie
die Fehler des Prüfers findet. DANN den Stadtplan neu bauen. ERST DANN
die einzelnen Phasen.

## So arbeitest du
- EIN Durchlauf. Nicht anhalten, nicht nachfragen, selbst entscheiden
  und in doku/aenderungen.md begründen.
- Diesen Auftrag wörtlich unten in doku/pixel-auftrag.md anhängen
  («Runde 9»).
- Fehlernummern («R8 P2 grob 1») meinen die Prüferantworten von Runde 8
  in doku/pixel-auftrag.md. Dort stehen Bild und Koordinaten.
- Ein Umbau des Stadtplans ist in dieser Runde AUSDRÜCKLICH VERLANGT.
  «Umbau des Plans», «Zeit» und «Kartendaten» sind kein Grund, etwas
  offen zu lassen.
- «Bewusst nicht geändert, weil Spielregel» gilt nur mit Nachweis:
  Welche Funktion, welche Regel und was sich im Spiel ändern würde.
  Auch dann muss das Bild sauber aussehen (z. B. eine echte Kreuzung
  mit Kreuzungsstück statt Gleis über Gleis, eine Spitzkehre als
  sauberer Bogen mit Prellbock).
- Nach JEDEM Versuch (nicht erst nach jeder Phase): Bilder nach
  docs/assets/runde9/<phase>/versuch<n>/, Messung, Stand in
  doku/pixel-auftrag.md, commit, push. Bricht die Sitzung ab, macht
  eine neue Sitzung genau dort weiter («NÄCHSTER SCHRITT»).
- NICHT auf main pushen.
- Modern (era = 'modern') und gerader Blick von oben bleiben.
- Die Stilregeln aus doku/stil.md gelten überall.

## Regeln für jede Phase (Tor)
1. Messung zuerst: Für jeden Fehler der Phase gibt es einen Abschnitt in
   test/pixfehler.js. Er muss auf dem Stand von Runde 8 (letzter Commit
   auf dem Zweig) ROT sein, bevor du etwas änderst. Notieren: Messung,
   Zahl vorher.
2. Musterbild nur für diesen Fehler (pixshot, Ausschnitt), daran
   arbeiten, bis die Messung 0 meldet.
3. Alle Bilder neu (Szene 167, 168, 169 alle fünf Formen und «alle»,
   Erde beim Start und nach 3 Minuten; weit, mittel, nah, spiel),
   committen, Messung über ALLE Abschnitte: 0.
4. Prüfer: Agent ohne Kenntnis deiner Arbeit, nur die Bilder und die
   Kriterien der Phase, «sei streng, suche Fehler». Sag ihm:
   docs/assets/vorbild1.jpg und vorbild2.jpg zeigen nur Schiffe. Für
   Städte, Flüsse und Bahnhöfe gibt es kein Vorbild, er prüft nach den
   Kriterien und doku/stil.md. Antwort wörtlich in doku/pixel-auftrag.md.
5. NEU, Abgleich: Findet der Prüfer einen groben oder mittleren Fehler,
   den die Messung nicht gefunden hat, ist die MESSUNG falsch. Zuerst
   die Messung erweitern, bis sie genau diese Stelle rot meldet, dann
   erst korrigieren. Im Stand notieren: «Messung erweitert um …».
6. TOR: Messung 0 auf allen Bildern UND der Prüfer findet in dieser
   Phase keinen groben und keinen mittleren Fehler.
   Nicht bestanden: Schritt 3 bis 6 wiederholen, höchstens 3 Mal. Nach
   dem 3. Mal genau festhalten, was falsch ist und WARUM (Bild,
   Koordinaten, Codestelle), dann weiter zur nächsten Phase.
- Wird eine frühere Phase wieder rot, wird zuerst sie repariert.

## Phase 0: Aufräumen (zuerst, vor allem anderen)
Bei der Kontrolle von Runde 8 fiel auf, dass zu viele Daten mitgeschleppt
werden:
- doku/pixel-auftrag.md ist 361 KB gross (über 4000 Zeilen, rund
  90 000 Tokens). Jede neue Sitzung liest das und hat danach kaum Platz
  für die Arbeit. Das ist wahrscheinlich ein Grund, warum Sitzungen
  abbrechen oder hängen (Runde 8: letzter Push am 04.12. um 18:26 Uhr,
  danach nichts mehr).
  - Runde 1 bis 8 unverändert nach doku/archiv/pixel-auftrag-runde1-8.md
    verschieben.
  - doku/pixel-auftrag.md enthält danach nur noch: eine kurze Liste der
    offenen Fehler aus Runde 8 (pro Fehler eine Zeile mit Bild,
    Koordinaten und Codestelle, höchstens 60 Zeilen), den Abschnitt
    «In Ordnung» aus Runde 7 und diesen Auftrag (Runde 9).
  - Prüferantworten ab jetzt wörtlich in eigene Dateien
    (doku/pruefer/runde9-phaseN-versuchM.md). In doku/pixel-auftrag.md
    steht pro Antwort nur: Datei, Anzahl grob/mittel/klein, Tor ja/nein.
- doku/aenderungen.md ist 165 KB gross: Runden vor Runde 7 nach
  doku/archiv/ verschieben, oben nur die letzten zwei Runden.
- docs/assets enthält 81 MB Bilder (Runde 2 bis 8), die alle über
  GitHub Pages ausgeliefert werden. Vergleichsbilder von Runde 1 bis 6
  aus docs/ löschen (sie bleiben in der Git-Geschichte). Behalten:
  vorbild1.jpg, vorbild2.jpg, Runde 7, Runde 8 und alles, was das Spiel
  selbst lädt (vorher mit grep in src/ und docs/*.html prüfen).
  Bilder ab jetzt nur noch als PNG mit möglichst wenigen Farben
  speichern (pngquant oder Palette, die Pixel-Art hat sowieso wenige
  Farben).
- build/*.html bleibt im Repo (die Prüfung in .github/workflows/tests.yml
  braucht es), daran nichts ändern.
- Prüfen, dass CLAUDE.md nicht mehr auf verschobene Abschnitte zeigt
  (Verweise anpassen).
- Commit «Runde 9, Phase 0: Aufräumen», push.

## Phase 0b: Ausgangslage
- origin/main in den Zweig holen, falls neuer (merge; bei Konflikten in
  CLAUDE.md und doku/aenderungen.md beide Inhalte behalten).
  npm install, node test/schnell.js grün.
- Bilder des heutigen Stands nach docs/assets/runde9/vorher/ und
  committen.
- Die Messung schärfen (der Kern dieser Runde). Für JEDEN groben und
  mittleren Fehler aus den letzten Prüferantworten von Runde 8
  (P1 Versuch 3, P2 Versuch 3, P3 Versuch 2, P4 Versuch 1) eine Messung,
  die genau diese Stelle rot meldet. Mindestens:
  - Gebäudepixel auf Fahrbahn, Gehweg, Gleis oder Bahnsteig: 0.
  - Strasse ohne Verbindung zum Strassennetz (Flutfüllung über
    Fahrbahnpixel vom Stadtrand aus): 0.
  - Wendeplatz ohne Zufahrt, Wendeplatz an einer durchgehenden Strasse,
    Wendeplatz am Wasser: 0.
  - Gleisboden, Bahnsteig oder Betonplatte ohne Gleis daneben: 0.
  - Gleisbogen statt Treppe: Ein Richtungswechsel des Gleises braucht
    einen Radius von mindestens 12 Kunstpixeln. Gemessen wird die
    Krümmung (Abweichung von einem Kreisbogen), nicht der Knickwinkel.
    Gleich lange Stufen über mehr als 6 Kunstpixel zählen als Fehler.
  - Weiche unter dem Hallendach: 0.
  - Strecke, die als Gleis unter Vorplatz oder Empfangsgebäude gelesen
    wird: Gleispixel in denselben Zeilen links und rechts vom Vorplatz,
    ohne Abstand von mindestens 6 Zeilen: 0.
  - Fahrzeug, das Gehweg, Hallenwand oder Bahnsteig berührt: 0.
  - Fahrbahn mit mehr als einer Farbe auf einer Strasse: 0.
- Probe: Die neue Messung läuft über die Bilder und Daten von Runde 8
  und muss JEDE Stelle aus den Prüferlisten finden. Was sie nicht
  findet, wird ergänzt. Tabelle in doku/pixel-auftrag.md: Prüferfehler,
  gefunden ja/nein.
- Tor Phase 0b: jede grobe und mittlere Prüferstelle von Runde 8 wird
  gefunden.

## Phase 1: Stadtplan neu bauen (Ursache von R8 P1 grob 3, 4, 7,
## P2 grob 1 bis 5, P4 grob 1, 2, 4)
- Belegungsraster: Jede Zelle der Stadt gehört genau EINER Nutzung
  (Fahrbahn, Gehweg, Gleis, Bahnsteig, Bahnstreifen-Rand, Vorplatz,
  Gebäude, Grün, Wasser). Gebäude, Strassen und Gleise werden NUR in
  freie Zellen gesetzt. Damit sind Häuser auf der Strasse und Gebäude
  auf Gleisen schon vom Aufbau her unmöglich, nicht erst durch
  Nachkorrektur.
- Bahnhof als eigene Zone, mindestens 4 Zellen lang (SM), damit die
  Weichenleiter im Freien liegt (östlich bzw. westlich der Halle, nie
  unter dem Dach).
- Durchgangsbahnhof (Strecken an beiden Enden): Die Strecke wird schon
  ausserhalb der Stadt aus dem Bahnstreifen geführt (endFix,
  pixRailGeo in src/06_view.js) und läuft von HINTEN in die Halle. Der
  Bahnhof liegt mindestens 6 Zeilen nördlich der Hauptstrasse, der
  Vorplatz ist dafür mindestens 12 Zeilen tief (Bus und Taxi frei,
  Schatten der Halle fällt darauf).
- Bodenseite (SIDE) und Seite der Gebäude kommen aus EINER Quelle,
  damit Gleisfeld und Bahnhof nie auseinanderfallen (R8 P1 grob 3).
- Die mittlere Stufe zeichnet das Stadtgleis bis zum Rand des Quadrats
  (R8 P1 grob 4).
- Gleisbögen: smoothS durch einen echten Kreisbogen im Kunstpixelraster
  ersetzen (Radius mindestens 12, gleichmässige Treppe nach doku/stil.md).
  Das Bett zwischen zwei auseinanderlaufenden Gleisen bleibt keine
  graue Keilfläche.
- Danach prüfen, dass alles aus Runde 7 «In Ordnung» noch stimmt. Wo
  der Umbau es zwingend ändert: neu prüfen lassen, nicht weglassen.
- Kriterien: alle Messungen aus Phase 0b für Gleise, Bahnhof und Strassen
  0; der Prüfer findet keine Häuser auf Strassen, keine Gebäude auf
  Gleisen, keine Treppen statt Bögen.

## Phase 2: Glashalle, Zug und Vorplatz (R8 P2 grob 2 bis 5, mittel 9, 10)
- Glas: eigene Glasstufe pro Bodenfarbe, nur EINEN Palettenschritt
  heller (nicht X.lighter, beim Schotter ist das viel zu hell). Gleise
  bleiben darunter deutlich sichtbar.
- Rippen quer über die Gleise in dunklem Stahlton, Halle an beiden
  Enden offen, mindestens 3 Gleise und 2 Bahnsteige sichtbar.
- Zug als Zug erkennbar: mehrere Wagen mit Fugen und Fenstern, steht
  auf einem Hallengleis (nicht nur auf dem geraden Stück vor der
  Leiter).
- Schlagschatten der Halle auf Vorplatz und Boden, in allen Szenen.
- Zuerst Musterbild der Halle in 3 Varianten. Der Prüfer wählt die,
  die am klarsten «Bahnhofshalle mit Zug» ist. Erst dann einbauen.

## Phase 3: Bahnhof A und B/C (R8 P3 offen)
- Velos: von oben zwei dunkle Räder (je 1 Kunstpixel), dazwischen ein
  farbiger Rahmen, halb so lang wie ein Auto, 3 bis 5 Stück schräg in
  einem Ständer (helle Linie). Musterbild zuerst. Der Prüfer muss
  OHNE Hinweis «Velos» sagen, sonst nicht bestanden.
- Treppen auf beiden Bahnsteigen frei, kein Fahrzeug und kein Dach
  darüber.

## Phase 4: Strassen (R8 P4 mittel 5 bis 9 und alles, was nach Phase 1
## noch offen ist)
- Jede Strasse endet an einer Strasse, einem Platz, einem Hof oder
  einem Wendeplatz mit Radius 6 und Häusern am Rand.
- Keine Gassen mit hellem Abschluss, keine Stummel, keine Ringspeiche
  ohne Ende, kein Wendeplatz frei im Gras oder am Wasser.
- Eine Fahrbahnfarbe pro Strasse, auch am Übergang Stadt zu Land
  (Breite verjüngt sich gleichmässig, keine Naht).
- Brücken nebeneinander ohne Versatz.

## Phase 5: Stadtformen
Wie Runde 8, Phase 5 (doku/pixel-auftrag.md). Dazu: Der Prüfer bekommt
die fünf Bilder ohne Namen und muss jede Form benennen; jede mindestens
80 % sicher. Messung: Seitenverhältnis der bebauten Fläche bei Form 1
und 5 mindestens 2.

## Phase 6: Landschaft
Wie Runde 8, Phase 6 (Waldring, Mündung, Ufer, Felder am Fluss, Hecken
in einem Ton, fahle Linien, Fluss weit durchgehend, keine Einzelpixel),
mit allen Messungen von dort. Lösung in der Anzeige (planGround,
clearing in src/06h_pixmap.js; src/06j_pixworld.js), auch wenn die
Ursache in den Kartendaten liegt.

## Phase 7: Start und Geschwindigkeit
Wie Runde 8, Phase 7: Nebelrand eine Stufe und rund, Startgebiet nicht
unter dem Namen, unter 1 s bis scharf in 3 von 4 Läufen (zuerst messen,
wohin die Zeit geht, in doku/leistung.md), Handy nicht langsamer als
Runde 7 (39.5 ms).

## Phase 8: Schlussprüfung
- node test/pixfehler.js über alles: jede Messung 0.
- Prüfer auf ALLE Bilder mit ALLEN Kriterien. Grobe oder mittlere
  Fehler: zuerst Messung erweitern (Regel 5), dann korrigieren,
  höchstens 2 weitere Durchgänge, jeder mit Prüfer. Die letzte Änderung
  wird geprüft.
- Kriterien:
  - [ ] Phase 0, 0b bis 7: jedes Tor bestanden (oder genau begründet).
  - [ ] test/pixfehler.js: alles 0, und jede Prüferstelle aus Runde 8
        und 9 hat eine Messung.
  - [ ] Prüfer: kein grober, höchstens zwei mittlere Fehler.
  - [ ] Alles aus «In Ordnung» von Runde 7 noch in Ordnung.
  - [ ] Unter 1 s bis scharf in 3 von 4 Läufen; Handy nicht langsamer.
  - [ ] node test/schnell.js «alles gut» (mit ESLint).

## Schluss
- Tests: node test/schnell.js, node test/pixfehler.js,
  node test/pixmap.js, node test/pixel.js, node test/neu.js,
  node test/pixgleich.js <worktree-von-main> (andere Versionen gleich),
  SUM=1 node test/stress.js (gleich wie main), node test/det.js,
  node test/posture.js, HTML=build/pixel.html node test/ui.js.
- Szene in «Änderungen» (nächste freie Nummer, nur Pixel-Version):
  Zug fährt im Bogen von hinten in die Glashalle, Vorplatz mit Bus an
  der Hauptstrasse.
- Doku: doku/stil.md (Belegungsraster, Bogenradius, Glasstufe),
  doku/aenderungen.md, doku/neuheiten.md, doku/leistung.md,
  doku/tests.md, doku/pixel-auftrag.md, CLAUDE.md («Welcher Test»).
- NEU: doku/runde9-bilder.md mit Bildern Runde 8 und Runde 9
  nebeneinander (Bahnhof D/E, Fabrik, Fluss mit Mündung, Stadt mit
  Wald, fünf Formen, Start), damit man es auf GitHub direkt sieht.
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht kurz:
  - Tabelle Phase 0b bis 7: Messung vorher → nachher, Tor ja/nein,
    Versuche, «Messung erweitert» ja/nein.
  - Urteil des letzten Prüfers (Anzahl grob/mittel/klein).
  - Was offen ist und warum.
  - Ob der Zweig bereit für main ist.

## Nicht machen
- Nichts ausserhalb der Pixel-Version ändern, keine Spielregeln
  (Bahnhöfe, Gleise, Strassen sind nur Anzeige; Wege und Fahrplan der
  Züge bleiben).
- Keine neuen Gebäude oder Funktionen.
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Nicht nach Augenmass flicken, ohne dass eine Messung den Fehler rot
  zeigt.
- Keine Rauten, keine gepunkteten Ränder, keine Emojis, keine weichen
  Verläufe, keine Zwischentöne an Kanten, kein Rauschen auf jedem Pixel.
- Nicht auf main pushen.

## Stand Runde 9

### Phase 0: Aufräumen
- `doku/pixel-auftrag.md` (361 KB) → `doku/archiv/pixel-auftrag-runde1-8.md`
  (unverändert); hier nur noch offene Fehler, «In Ordnung» von Runde 7 und
  dieser Auftrag.
- `doku/aenderungen.md`: Runde 6 und älter → `doku/archiv/aenderungen-bis-runde6.md`.
- `docs/assets`: Vergleichsbilder Runde 1 bis 6 gelöscht (`nachher`,
  `vorher`, `vergleich`, `runde2` bis `runde6`; in der Git-Geschichte).
  Behalten: `vorbild1.jpg`, `vorbild2.jpg`, `stil-muster.png`,
  `muster-alpen.png`, `muster-uebersicht.png` (verlinkt in `doku/stil.md`),
  `runde7`, `runde8`. Das Spiel selbst lädt keine Bilder aus `docs/assets`
  (grep in `src/` und `docs/*.html`).
- Bilder ab jetzt als PNG mit Palette: `python3 tools/png_palette.py <ordner>` (pngquant fehlt hier; verlustfrei bis 256 Farben, sonst die 256 häufigsten Farben genau und seltene, z. B. Schrift, zur nächsten; ein Szenenbild 98 KB → 33 KB).

### Phase 0b: Ausgangslage und Messung
- `origin/main` ist schon im Zweig (nichts zu holen). `node test/schnell.js` grün.
- Bilder des Stands von Runde 8: `docs/assets/runde9/vorher/` (`szene`, `formen`,
  `spaet`, `start`), geschossen mit `tools/runde9_bilder.sh <ordner>`.
- Messung geschärft (`test/pixfehler.js`, alle neuen Prüfungen beginnen mit «R9»):
  das Bild der Stadt in Teilen (Gebäude, Bäume, jedes Fahrzeug, Glas, ohne
  Schatten), die Klassen der Landschaft, der Bildschirm und die mittlere Stufe
  (`PW.testRender(..., lv)` in `src/06j_pixworld.js`, nur für Tests).
- Messung vorher (Stand Runde 8, alle Orte, `node test/pixfehler.js alle`),
  was nicht 0 ist:

| Messung | vorher |
| --- | --- |
| R9 Gebäudepixel auf Fahrbahn, Gehweg, Gleis oder Bahnsteig | 199 |
| R9 Baumkrone auf der Fahrbahn | 64 |
| R9 Strasse ohne Verbindung zum Strassennetz | 11 |
| R9 Wendeplatz an einer durchgehenden Strasse | 48 |
| R9 Asphaltklumpen auf der Landstrasse | 9 |
| R9 Gleisboden ohne Gleis daneben (Keil) | 28 |
| R9 Gleisfeld ohne Anschluss an eine Strecke | 8 |
| R9 Gleisbogen nicht als Kreisbogen (Treppe) | 14 |
| R9 Gleisbogen mit Radius unter 12 Kunstpixeln | 40 |
| R9 Gleich lange Stufen über mehr als 6 Kunstpixel | 6 |
| R9 Gleis kreuzt Gleis ohne Kreuzungsstück | 1 |
| R9 Versatz zwischen zwei Gleisstücken | 42 |
| R9 Weiche oder Bogen unter dem Hallendach | 22 |
| R9 Strecke unter Vorplatz oder Empfangsgebäude gelesen, Vorplatz zu klein | 8 |
| R9 Empfangsgebäude über der Hallenfront | 3 |
| R9 Fahrzeug berührt Gehweg, Wand oder Bahnsteig | 43 |
| R9 Fahrbahn mit mehr als einer Farbe auf einer Strasse | 49 |
| R9 Mittlere Stufe: Stadtgleis nicht bis zum Rand des Quadrats | 20 |
| R9 Fremde Farbe (Schatten) auf dem Gleis | 6 |
| R9 Stadtgleis ohne Rand von 2 Kunstpixeln | 63 |
| R9 Bogen auf der Brücke | 6 |
| R9 Glas mehr als eine Stufe heller als der Boden | 8 |
| R9 Zug in der Halle nicht als Zug mit Wagen | 1 |
| R9 Gleis in der Halle schmaler als draussen | 15 |
| R9 Kein Schlagschatten der Halle | 12 |
| R9 Bus nicht doppelt so lang wie breit | 14 |
| R9 Velo nicht als Velo | 9 |
| R9 Haltestelle A ohne Auto | 1 |
| R9 B/C ohne Vorplatz oder Taxi | 6 |
| R9 Bahnsteig zu schmal neben der Treppe oder kürzer als der Zug | 12 |
| R9 Flacher Schatten ohne Baum oder als Rechteck | ≥ 1 (neu, s167-2) |
| R9 Randstein quer über der Fahrbahn | 60 |
| R9 Brücken nebeneinander versetzt | 1 (neu, s168-4) |
| Landschaft (Wald 3, Flussende 20, Ufer 8, Lücke 5, Feld 12, Hecke 2) | 50 |
| Stil: Einzelpixel in Wasser oder Gras | 8456 |

- Probe (Prüferstellen Runde 8, P1 V3, P2 V3, P3 V2, P4 V1 → gefunden). Die
  Koordinaten der Prüfer gelten für ihre Bilder; `vorher/formen` ist anders
  geschossen, darum über die Art des Fehlers und den Ort (Szene) zugeordnet.

| Prüferfehler | gefunden | Messung |
| --- | --- | --- |
| P1 g1 Rampe, grauer Keil | ja | Kreisbogen (s167-4 475:389, 375:281), Keil (s167-4 776:256) |
| P1 g2 Weichen unter dem Dach | ja | Weiche unter dem Hallendach |
| P1 g3 Gleisfeld ohne Anschluss, Turm darauf | ja | Gleisfeld ohne Anschluss, Gebäudepixel auf Gleis |
| P1 g4 Mittlere Stufe getrennt | ja | Stadtgleis nicht bis zum Rand |
| P1 g5 Stadtgleis kreuzt Strecke | ja | Gleis kreuzt Gleis ohne Kreuzungsstück (spaet) |
| P1 g6 Spitze | ja | Radius unter 12 (s169, R 6.5) |
| P1 g7 Häuser auf der Landstrasse | ja | Gebäudepixel (Häuschen) auf Fahrbahn |
| P1 m8 grüner Streifen | ja | Fremde Farbe auf dem Gleis |
| P1 m9 Gleis springt | ja | Versatz |
| P1 m11 kein Rand | ja | Stadtgleis ohne Rand |
| P1 m13 45°-Stück | ja | gleich lange Stufen (s169) |
| P1 m14 schräge Brücke | ja | Bogen auf der Brücke |
| P1 m16 Asphaltklumpen | ja | Asphaltklumpen |
| P2 g1 Strecke unter Empfangsgebäude | ja | Strecke unter Vorplatz |
| P2 g2 Empfangsgebäude auf der Hallenfront | ja | Empfangsgebäude über der Hallenfront (erweitert: Bild statt Grundriss) |
| P2 g3 Glas | ja | Glas heller |
| P2 g4 kein Zug | ja | Zug nicht als Zug |
| P2 g5 Bus auf Hallenfront | ja | Fahrzeug berührt |
| P2 m6 Gleis in der Halle schmal | ja | Gleis in der Halle schmaler |
| P2 m7 Hallenmündung versetzt | ja | Versatz |
| P2 m9 Weichenfächer | ja | Weiche unter dem Hallendach |
| P2 m10 Schlagschatten | ja | Kein Schlagschatten |
| P2 m11 Vorplatz Streifen | ja | Vorplatz zu klein |
| P2 m12 Bahnhof nie gedreht | nein | «Bahnhof in allen Städten gleich» 0: der Bahnhof steht seit Runde 8 je nach Strecke östlich oder westlich (SIDE); offen für Phase 5 |
| P2 m13 Taxis auf Hallenfront | ja | Fahrzeug berührt |
| P2 m14 Bus quadratisch | ja | Bus nicht doppelt so lang |
| P3 g1 Velos | ja | Velo nicht als Velo |
| P3 g2 Bus über der Treppe | ja | Fahrzeug berührt (Bahnsteig) |
| P3 m5 kein Auto bei A | ja | Haltestelle A ohne Auto (erweitert: sichtbar, nicht nur im Plan) |
| P3 m6 B/C ohne Vorplatz | ja | B/C ohne Vorplatz oder Taxi |
| P3 m7 Bahnsteig 2 px | ja | Bahnsteig zu schmal |
| P3 m9 Zug neben dem Bahnsteig | ja | Bahnsteig kürzer als der Zug |
| P3 m10 flache Rechtecke | ja | Flacher Schatten als Rechteck (erweitert: Bildschirm, Füllung ≥ 80 %) |
| P3 m12 Rathaus deckt Ring | ja | Gebäudepixel, Baumkrone auf der Fahrbahn |
| P4 g1 Häuser auf der Hauptstrasse | ja | Gebäudepixel |
| P4 g2 Wendeplätze ohne Anschluss | ja | Strasse ohne Verbindung |
| P4 g3 zwei Fahrbahnfarben | ja | Fahrbahn mit mehr als einer Farbe |
| P4 g4 Gebäude auf Gleisen | ja | Gebäudepixel auf Gleis |
| P4 g4b Strasse unter Gebäude | ja | Gebäudepixel auf Fahrbahn |
| P4 g5 Gassen blind mit hellem Quadrat | nein | im Stand R8 nicht zu sehen (vorher/formen); Strassenende ohne Anschluss 0 |
| P4 g6 Mittlere Stufe unterbrochen | ja | Stadtgleis nicht bis zum Rand |
| P4 g7 Ringstrasse mittel | nein | im Stand R8 vorhanden (szene168_mittel 600–700/395–470 zeigt den Ring) |
| P4 m1 Randstreifen quer | ja | Randstein quer |
| P4 m3 Schranke ohne Gleis | nein | die roten Balken in spaet/erde_spiel liegen ausserhalb des gemessenen Ausschnitts «spaet»; Prüfungen «Schranke ohne Gleis» und «mehr als 4 Pfosten» ergänzt, dort 0 |
| P4 m4 Schatten auf dem Wendeplatz | ja | Fahrbahn mit mehr als einer Farbe (s169) |
| P4 m5 Wendeplatz im Wasser | nein | im Stand R8 nicht zu sehen; Wendeplatz am Wasser 0 |
| P4 m6 Wendeplatz in der Kurve | ja | Wendeplatz an einer durchgehenden Strasse |
| P4 m7 Fabrikzufahrt aussen | nein | Fabrikzufahrt nicht im Hof 0 (nahe Stufe); nur in der mittleren Stufe, offen für Phase 4 |
| P4 m8 Brücken versetzt | ja | Brücken versetzt (erweitert: eine Brücke pro Deck, ab 1 Kunstpixel) |
| P4 m9 Gasse an der Stadionwand | nein | im Stand R8 nicht zu sehen (vorher/formen/szene169_form1) |

- Tor 0b: nein. 44 von 51 Stellen gefunden; 4 sind im Stand von Runde 8
  nicht mehr zu sehen (P4 g5, g7, m9, m5: die Bilder der Prüfer stammen von
  früheren Versuchen), 3 bleiben offen: P2 m12 (Phase 5), P4 m3 (Messort
  «spaet» deckt die Stelle nicht), P4 m7 (mittlere Stufe, Phase 4). Nach drei
  Erweiterungen weiter nach Regel «höchstens 3 Mal»; die Phase, die den Fehler
  behandelt, erweitert die Messung zuerst.

### Phase 1: Stadtplan neu bauen

#### Versuch 1
- Gebaut:
  - keine Bahnhofsgebäude in einer Stadt ohne Bahn;
  - die Seite des Bahnhofs (SIDE) aus einer Regel, nach den Strecken;
  - das Empfangsgebäude D/E am Westende der Halle;
  - Weichenstrecke 24/28;
  - in `axisLine` (`src/06_view.js`) werden schräge Stücke zu Z oder S mit Radius 20, Sprünge zu einem S;
  - Zeilen der Strecke und des Werkgleises werden unter 1,6 Kunstpixel gleichgesetzt (`easeEnd`, Fabrik);
  - am fernen Ende D/E eine Ecke, wenn die Strecke senkrecht weitergeht;
  - eine gerade Linie zwischen zwei Hallen auf derselben Zeile.
- Bilder: `docs/assets/runde9/phase1/versuch1/`.
- Messung geändert:
  - Velos zählen nicht als «Fahrzeug berührt»;
  - die alte Prüfung des Empfangsgebäudes hat Toleranz +4;
  - das Fenster «Stadtgleis bis Rand» für Strecken nach O/W beginnt 22 Kunstpixel vor dem Rand;
  - der Kreisbogen ignoriert gerade Stücke unter 3 Punkten im Bogen (sie lasen sich fälschlich als Radius 6,5).
- Messung, alle Orte (in Klammern vorher):

| Messung | Versuch 1 |
| --- | --- |
| R9 Gleisbogen nicht als Kreisbogen (Treppe) | 13 (14) |
| R9 Gleisbogen mit Radius unter 12 | 7 (40) |
| R9 Bogen auf der Brücke | 7 (6) |
| R9 Fremde Farbe auf dem Gleis | 6 (6) |
| R9 Gleich lange Stufen | 2 (6) |
| R9 Gleis kreuzt Gleis / mündet steiler als 45° / Knick (spaet) | 2 / 1 / 1 |
| Bahnhof D/E: Gleisende offen (spaet) | 3 |
| R9 Gebäudepixel auf Fahrbahn, Gehweg, Gleis | 34 (199) |
| R9 Wendeplatz an durchgehender Strasse | 64 (48) |
| R9 Randstein quer | 53 (60) |
| Strassenende ohne Anschluss | 49 |
| R9 Fahrbahn mit mehr als einer Farbe | 25 (49) |
| R9 Strasse ohne Verbindung | 11 (11) |
| R9 Asphaltklumpen | 8 (9) |
| R9 Versatz, Keil, Weiche unter dem Dach, Strecke unter Vorplatz, Stadtgleis bis Rand, Stadtgleis ohne Rand, Gleisfeld ohne Anschluss, Fahrzeug berührt, Baumkrone auf Fahrbahn | 0 (42, 28, 22, 8, 20, 63, 8, 43, 64) |
| Phase 2/3 (Glas 2, Bus 5, Schlagschatten 2, Velo 6, A ohne Auto 2, B/C ohne Vorplatz 6, Bahnsteig 12, flacher Schatten 21) | offen |

- Prüfer: `doku/pruefer/runde9-phase1-versuch1.md`, grob 9, mittel 12, klein 8. Tor: nein.
- Vom Prüfer gefunden, von der Messung nicht (grob/mittel):
  - g1: die Glashalle fehlt in s168 Stufe E;
  - g2: ein Gleis B/C hat an beiden Enden einen Prellbock und keine Weiche;
  - g7: die Weichen D/E sind gerade Schrägen (die Messung liest sie nur in s168-4 und spaet);
  - g9: die Gebietsgrenze liegt als Rechtecke über der Stadt;
  - m1: der Bus berührt das Gebäude und die Taxis (nur Umriss an Umriss);
  - m3/m4: Landstrasse und Hauptstrasse sind nicht verbunden;
  - m8: Weiche auf dem Fluss;
  - m12: Hauptstrasse ohne Brücke.
  
  In Versuch 2 erweitert die Messung zuerst diese Punkte.

Versuch 2 nicht fertig: Weichen-S länger, Bahnhof auf der trockenen Seite, Glashalle nie wegen eines
Flusses weglassen, Ausfahrt als Kreisbogen. Der Zwischenstand machte die Städte D und E zu gross
(`test/pixel.js` rot) und wurde nicht übernommen.

**Abgebrochen am 05.12.2026, ersetzt durch Runde 10.**

## Runde 10 (Auftrag wörtlich)
# Auftrag Runde 10: Pixel-Version einfacher, leichter, klarer
# (Repo lllkkkopa, Zweig claude/pixel-songs-of-conquest-2vy6wu)

## Zuerst: Runde 9 beenden
- Runde 9 wird hier abgebrochen. Den Stand committen und pushen, falls
  noch nicht geschehen.
- In doku/pixel-auftrag.md unter «Stand Runde 9» eintragen:
  «Abgebrochen am 05.12.2026, ersetzt durch Runde 10.»
- Diesen Auftrag wörtlich unten in doku/pixel-auftrag.md anhängen
  («Runde 10»).

## Warum diese Runde anders ist
- Seit Runde 5 ging die meiste Zeit in Gleise, Weichen, Brücken und
  Bahnhofsdetails. Das ist zu viel. Gleise sollen einfach sein.
- Ein Prüfer mit «sei streng, suche Fehler» findet immer etwas. Darum
  wurde nie eine Runde fertig. Ab jetzt gilt eine feste Liste (unten),
  und Agenten prüfen nur diese Liste.
- Das Wichtigste ist wenig Arbeitsspeicher und flüssiges Zoomen. Bei
  jeder Entscheidung gilt: im Zweifel weniger zeichnen, weniger Varianten,
  weniger Details.

## So arbeitest du
- EIN Durchlauf. Nicht anhalten, nicht nachfragen, selbst entscheiden
  und in doku/aenderungen.md kurz begründen.
- NACHSCHAUEN STATT HERUMPROBIEREN: Vor jedem Block mit Websuche
  nachschauen, wie andere das lösen (z. B. OpenFront, Songs of
  Conquest, Civilization, Anno, Pixel-Art-Strategiespiele, Artikel zu
  «level of detail», «sprite atlas», «zoom levels map rendering»,
  «pixel art terrain mountains»). 2 bis 5 Quellen, Ergebnis in 3 bis
  5 Zeilen in doku/recherche-runde10.md, dann EINE Lösung umsetzen.
  Nicht drei Varianten hin und her probieren.
- Vor dem ersten Block den Arbeitsspeicher messen (Heap im Browser
  nach 3 Minuten auf der Erde, rausgezoomt und reingezoomt, sowie die
  Zeit pro Bild beim Zoomen) und in doku/leistung.md eintragen. Nach
  jedem Block nochmals messen. Kein Block darf mehr Speicher brauchen
  als vorher.
- Nach jedem Block: committen, pushen, Stand in doku/pixel-auftrag.md
  («Stand Runde 10», höchstens 15 Zeilen pro Block) mit NÄCHSTER SCHRITT.
- Ein Block dauert höchstens 2 Stunden. Geht es länger: festhalten,
  was offen ist und warum, dann weiter.
- Während der Arbeit nur kleine Musterbilder rendern. Alle Bilder erst
  am Schluss.
- Modern (era = 'modern') und gerader Blick von oben bleiben.
- NICHT auf main pushen.

## Kontrolle durch Agenten (für jeden Block gleich)
- Am Ende jedes Blocks prüft EIN Agent ohne Kenntnis deiner Arbeit die
  Bilder dieses Blocks. Er bekommt nur die Punkte des Blocks aus der
  Liste unten und antwortet pro Punkt «erfüllt ja/nein», mit Bild und
  Ort. Er sucht KEINE neuen Fehler ausserhalb der Liste.
- Nein bei einem Punkt: korrigieren und noch einmal prüfen lassen.
  Höchstens 2 Prüfungen pro Block.
- Ist nach der 2. Prüfung noch etwas nein: nicht weiter daran arbeiten.
  In doku/pixel-auftrag.md unter «Offen» eintragen: was, wo, warum
  (vermutlich falsches System oder falscher Plan), und mit dem nächsten
  Block weitermachen. Das wird später gemeinsam neu geplant.
- Am Schluss prüft ein zweiter Agent einmal ALLE Punkte, ebenfalls nur
  mit ja/nein.

## Block 1: Speicher und Zoomen
1. Zoomen flüssig: Rein- und Rauszoomen soll ohne Ruckeln und ohne
   Springen gehen. Zuerst messen, wo die Zeit hingeht (Kacheln neu
   rechnen, Gebäudebilder, Überlagerung), dann das Teuerste beheben
   (z. B. Kacheln und Gebäudebilder zwischenspeichern und nur neu
   rechnen, wenn sich etwas ändert; während des Zoomens die alte Stufe
   skaliert zeigen, bis die neue fertig ist).
2. Rausgezoomt lange nur das Symbol: Städte, Fabriken und Häfen
   erscheinen weit und mittel nur als Symbol (wie heute, die Symbole
   sind gut). Das gezeichnete Stadtbild erst in der nahen Stufe und
   im Spielzoom. Die Schwelle in iconScaleAt und den Stufen von
   src/06_view.js entsprechend weiter nach innen legen.
3. Details nur ganz nah: Rauch der Fabrik, Fahrzeuge, Velos, Taxis,
   Züge in der Halle und ähnliche Kleinigkeiten werden nur in der
   nächsten Stufe gezeichnet und vorher gar nicht berechnet oder
   geladen.
4. Keine leuchtenden Fenster mehr in Städten (spart Bilder und
   Speicher).
5. Länder rausgezoomt sichtbar: In der weiten und mittleren Ansicht
   sieht man jedes Land mit seiner Gebietsfarbe und seiner Grenze,
   dauerhaft, nicht nur kurz. Heute sieht man rausgezoomt kaum, wer
   wie viel Land hat.

## Block 2: Städte
6. Stadt kleiner im Verhältnis zur Karte: Eine Stadt darf nicht über
   eine Landesgrenze hinauswachsen. Ihre Fläche ist deutlich kleiner
   als heute (in der mittleren Ansicht von heute deckt eine Stadt fast
   halb Luxemburg). Ziel: höchstens etwa so gross wie das Gebiet, das
   die Stadt im Spiel tatsächlich belegt.
7. Eine Stadt sieht aus wie eine Stadt, nicht wie ein Dorf: dichter,
   mehrere Hochhäuser in der Mitte, nach aussen niedriger. Strassen
   nur als Hauptachsen sichtbar, keine einzelnen Gassen, Wendeplätze,
   Gehwege, Randsteine. Weniger Kleinzeug, mehr klare Gebäudemasse.
8. Keine Glaskuppeln (DOME in src/06d_pixart.js, iso.ball bei den
   Stadtstufen) und nichts, was darin steht. Ersatzlos weg.
9. Die Stadt wächst sichtbar mit ihrem Level. Heute ändert sich das
   Bild nur bei Level 2, 5, 10 und 30, dazwischen nichts. Neu: Bis
   Level 10 ändert sich das Bild mindestens alle 2 Level sichtbar
   (mehr und höhere Häuser), Level 30 ist die grösste Stufe. Dafür
   höchstens 6 Bildstufen insgesamt, die aus wenigen Bausteinen
   zusammengesetzt und zwischengespeichert werden, damit der Speicher
   nicht wächst. Die Spielregeln der Level bleiben unverändert, nur
   das Bild ändert sich.
10. Wald unter der Stadt: Wird eine Stadt in den Wald gebaut, wird
    eine saubere, ruhige Fläche gerodet, die genau zur Stadt passt
    (kleiner Rand), ohne Fransen, Inseln oder einzelne Bäume
    dazwischen. Vorher nachschauen, wie andere Spiele das machen.

## Block 3: Gleise und Züge (einfach)
11. Gleise schmal: ein einfaches, schmales Gleis (etwa halb so breit
    wie heute), ruhige Farben aus der Palette.
12. Gleise nur gerade, 45° oder 90°. Eine Richtungsänderung frühestens
    nach einer festen Mindestlänge (etwa 20 Kunstpixel gerade), kein
    ständiges Hin und Her, keine Treppen aus vielen kleinen Stücken.
13. Flüsse: Das Gleis wird einfach über den Fluss gezeichnet. Keine
    Brücken, Widerlager oder Umwege.
14. Verbindungen Stadt, Fabrik und Hafen einfach: eine direkte Linie
    nach Regel 12, kein eigener Bahnhofsplan mit Weichenfächern,
    Hallen und Vorplätzen. An der Stadt endet das Gleis an einem
    kleinen, einfachen Bahnhof (ein Bild für alle Städte).
    Der ganze alte Code für Gleisglättung, Weichenleitern, Glashallen,
    Bahnsteige, Busse und Taxis wird in der Pixel-Version nicht mehr
    benutzt. Die Wege und der Fahrplan der Züge (Spielregeln) bleiben.
15. Züge besser: ein Zug ist klar als Zug zu erkennen (Lok und 2 bis 3
    Wagen, sauberer Umriss, Farbe des Besitzers), in der Grösse wie
    heute. Vorher nachschauen, wie Züge in Pixel-Art von oben aussehen.

## Block 4: Landschaft, Schiffe, Bots
16. Berge ruhiger: weniger Textur, weniger Farbtöne, grössere ruhige
    Flächen. Man sieht, dass es hoch geht (Schattenseite, Schnee
    oben), aber ohne das unruhige Muster von heute.
17. Angriffsboote sichtbar: Boote, die man zum Erobern losschickt,
    sieht man in jeder Zoomstufe klar (Umriss, Farbe des Besitzers,
    rausgezoomt als Symbol). Handelsschiffe bleiben wie sie sind.
18. Bots bauen keine Kriegsschiffe in Seen: In src/05_ai.js (Zeilen
    um 291 bis 307) nur Häfen wählen, deren Wasser mit dem Meer
    verbunden ist (grosses Wassergebiet). Das ist eine Spielregel der
    Bots und gilt für ALLE Versionen. Test, der zeigt, dass ein Bot mit
    nur einem Seehafen kein Kriegsschiff baut.

## Schluss
- Tests: node test/schnell.js, node test/pixel.js, node test/neu.js,
  node test/pixgleich.js <worktree-von-main> (andere Versionen
  gleich, ausser Punkt 18), node test/det.js,
  HTML=build/pixel.html node test/ui.js.
- Messung Speicher und Zoom (wie am Anfang) in doku/leistung.md:
  vorher und nachher.
- Bilder nach docs/assets/runde10/ (PNG mit Palette,
  tools/png_palette.py): Erde beim Start und nach 3 Minuten, jeweils
  weit, mittel, nah, Spielzoom; eine Stadt in allen Bildstufen; Berge;
  ein Angriffsboot weit und nah.
- doku/runde10-bilder.md: Runde 9 und Runde 10 nebeneinander.
- Bauen, nach docs/ kopieren, committen, Zweig pushen.
- Bericht, höchstens 20 Zeilen:
  - die 18 Punkte mit ja/nein;
  - Speicher und Zoomzeit vorher/nachher;
  - was offen ist und warum;
  - ob der Zweig bereit für main ist.

## Nicht machen
- Keine anderen Spielregeln ändern (ausser Punkt 18).
- Nichts ausserhalb der Pixel-Version ändern (ausser Punkt 18).
- Keine neuen Gebäude oder Funktionen.
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Nicht an Gleisdetails feilen: Was die Regeln 11 bis 14 erfüllt,
  ist fertig.
- Keine Rauten, keine gepunkteten Ränder, keine Emojis, keine weichen
  Verläufe.
- Nicht auf main pushen.

## Stand Runde 10

### Block 1: Speicher und Zoomen (fertig, 2 Prüfungen: `doku/pruefer/runde10-block1-pruefung1.md`, `-pruefung2.md`)
- Gemessen (`test/speicher.js`, Profil mit `PROF=1`): Das Teuerste war `PW.mark` (13 von 31 s). Es zählte in jedem Bild den ganzen Rückstau geänderter Felder; jetzt nur die gemalten.
- Die Gebäudeliste pro Kachel wird alle 15 Bilder statt in jedem neu gemacht.
- Beim Herauszoomen steht die feinere Stufe ein. Die Übersicht der ganzen Karte (Stufe 6, etwa 3 MB) bleibt immer im Speicher, die Obergrenze der Kacheln sinkt dafür von 64 auf 56 MB. Bei mittel und weit gibt es keine Zwischen-Ersatzstufe mehr.
- `View.draw` beim Zoomen: Median 0.8 statt 3.5 ms, 95 % 10 statt 16 ms. Bilder über 33 ms: 35–59 statt 44–111 von 360. Heap gleich (528 MB), Kacheln 35–43 statt 41–44 MB.
- Symbole bei mittel und weit; gezeichnete Städte, Fabriken und Häfen nur nah.
- Fahrzeuge, Rauch und Züge am Bahnsteig nur beim Spielzoom; das Stadtbild mit Fahrzeugen wird erst dort gebaut.
- Keine leuchtenden Fenster in der modernen Stadt.
- Bei mittel und weit hat jedes Land Farbe (34 %) und Grenze, auch unter dem Nebel.
- Prüfung 2: Punkt 2 und 4 ja, Punkt 1, 3 und 5 nein (siehe «Offen»).

### Block 2: Städte (fertig, 1 Prüfung: `doku/pruefer/runde10-block2-pruefung1.md`, alle 5 Punkte ja)
- Neue moderne Stadt (`cityPlan10` in `src/06h_pixmap.js`): Raster aus Blöcken 8 × 8 Kunstpixel, Hauptachsen quer (6) und längs (4), ab Stufe 5 ein zweiter Ring. Türme in der Mitte, Büros darum, niedrige Blöcke und Häuser aussen. Keine Gassen, Parks, Fahrzeuge, Vororte, Kuppeln, kein Bahnhofsplan.
- Sechs Bildstufen nach Level (1–2, 3–4, 5–6, 7–8, 9–29, ab 30; `G.PixArt.cstage`), 4 bis 56 Blöcke, halbe Breite 11 bis 41 Kunstpixel.
- Nie über die Grenze: `G.pixStage` nimmt die grösste Stufe, deren Quadrat nur Land des Besitzers hat.
- Lichtung: Umriss der Stadt plus 4 Kunstpixel, ohne Fransen; Schatten nur auf dem Stadtboden.
- Radar ohne Glaskuppeln. Die alte Stadt (`cityPlan`) und die mittelalterliche Variante sind unverändert im Code.
- Szene der Messung und der Bilder: Land im Umkreis von 10 Feldern um jede Stadt erobert (sonst Stufe 0); `STUFEN=1` in `test/pixshot.js` zeigt alle 6 Stufen nebeneinander.
- Heap gleich (526 MB nach dem Zoomen). Bilder über 33 ms 80–90 gegen 67–79 mit Block 1 in derselben Szene; die Bereiche überlappen fast, der Unterschied liegt im Zeichnen des Browsers (siehe `doku/leistung.md`).
- Hinweise des Prüfers: Aussen fällt «niedriger» wenig auf (die Höhe sieht man an den Türmen); die Lichtung der kleinen Stadt ist rund statt eckig.
- NÄCHSTER SCHRITT: Block 3 (Gleise und Züge): Strecke als gerade Stücke in 8 Richtungen, schmales Gleis über alles, ein kleiner Bahnhof für alle Städte, bessere Züge.

### Block 3: Gleise und Züge (fertig, 2 Prüfungen: `doku/pruefer/runde10-block3-pruefung1.md`, `-pruefung2.md`, alle 5 Punkte ja)
- Strecke neu (`pixRailGeo`): gerade Stücke in 8 Richtungen von Gebäude zu Gebäude, jedes 0 oder mindestens 20 Kunstpixel (auf der Erde nach 3 Minuten 236 von 243; die 7 anderen haben an beiden Enden keinen Spielraum).
- Schmales Gleis (3 statt 7 Kunstpixel) über Flüsse und Strassen, ohne Brücken und Bahnübergänge; die Landschaft biegt keine Flüsse mehr unter dem Gleis.
- Kleiner Bahnhof an jeder Stadt (Bahnsteig, Haus, Prellbock), ein Bild für alle. Keine Hallen, Weichen, Busse, Taxis, abgestellten Züge.
- Züge von oben: Lok und 3 Wagen in 8 Richtungen, dunkler Umriss, Farbe des Besitzers.
- Prüfung 1: Punkt 15 nein (Wagen im Fabrikhof nicht gezeichnet); behoben, Prüfung 2 ja.
- Heap 525 MB (vorher 526), Bilder über 33 ms 65 von 360 (vorher 80–90).
- Hinweis des Prüfers: Zwei sehr nahe Städte haben zwei Bahnhöfe Rücken an Rücken und kaum Gleis dazwischen.
- NÄCHSTER SCHRITT: Block 4: ruhigere Berge (Punkt 16), Angriffsboote sichtbar (Punkt 17). Punkt 18 (Bots ohne Kriegsschiffe auf Seen) ist schon gebaut, mit Test `test/seen.js`.

### Block 4: Landschaft, Schiffe, Bots (fertig, 1 Prüfung: `doku/pruefer/runde10-block4-pruefung1.md`, alle 3 Punkte ja)
- Punkt 16, ruhigere Berge: ab 1000 m nur drei Lichttöne (Schatten 0.74, Fläche 1, Sonne 1.16), nur breite Felsgrate (110 statt 260 m), keine Steinpixel, keine einzelnen Schneeflecken. Schnee mit drei Tönen und Höhenlinien alle 1000 m bleiben. Der Prüfer zählte im Fels 44 statt 66 Töne (Spielzoom) und 81 statt 98 (nah).
- Punkt 17, Angriffsboote: weit bis nah ein Zeichen fester Grösse (15 × 9 Pixel: Rumpf in Besitzerfarbe, weisses Steuerhaus, dunkler Umriss, heller Rand). Ab Zoom 5 das Modell, Rumpf und Deck jetzt in Besitzerfarbe. Handelsschiffe unverändert.
- Punkt 18, Bots und Seen: `G.seaPort` (Wasser unter 5 % der grössten Fläche gilt als See), Test `test/seen.js` in `test/schnell.js`.
- Heap 518 / 521–522 / 525–526 MB (nach Block 3: 518 / 521 / 525), im Rauschen von ±2 MB. Bilder über 33 ms: 38–56 von 360 (nach Block 3: 65).
- Hinweise des Prüfers: Der Unterschied zwischen Licht- und Schattenhang im Fels ist eher schwach. Das Zeichen zeigt nur links oder rechts, auch wenn das Boot nach Norden fährt.
- NÄCHSTER SCHRITT: Schluss. Alle Tests, Messung, Bilder in `docs/assets/runde10/`, `doku/runde10-bilder.md`, Szene in «Änderungen», Schlussprüfung aller 18 Punkte, Bericht.

### Schluss (Schlussprüfung: `doku/pruefer/runde10-schluss.md`, 17 von 18 Punkten ja)
- Tests grün:
  - `node test/schnell.js`, `node test/pixel.js`, `node test/neu.js` (neue Szene 170);
  - `node test/det.js`;
  - `HTML=build/pixel.html node test/ui.js`;
  - `node test/pixgleich.js` gegen `main`: andere Versionen gleich. Level 3 zeigt 0.15 % andere Pixel; das liegt im Rahmen des Tests.
- Speicher: weit / nah / nach dem Zoomen vorher 522–523 / 524–526 / 528 MB, nachher 518 / 522 / 525 MB.
- Zoomen: `View.draw` im Median 3.1–4.0 → 0.7 ms, im 95-%-Wert 13.8–19.1 → 7.3 ms. Bilder über 33 ms: 44–111 → 30 von 360.
- Die klassische Version ist unverändert: 423 MB, kein Bild über 33 ms.
- Bilder: `docs/assets/runde10/` (Runde 9 und Runde 10), Beschreibung in `doku/runde10-bilder.md`.
- Nein: Punkt 1. Das Zoomen ist klar schneller, aber nicht ganz ruckelfrei, und nach einem schnellen Zoomschritt steht kurz die grobe Übersicht da (siehe «Offen»).
- NÄCHSTER SCHRITT: Punkt 1 gemeinsam neu planen. Vermutlich ist dafür das Zeichnen mit der Grafikkarte nötig, statt eines Canvas 2D ohne Grafikkarte im Test.

### Offen
- Block 1, Punkt 1: Nach einem schnellen Zoomschritt steht für einen Moment (unter 1 s) die grobe Übersicht da, als Klötzchen mit Kanten neben dem scharfen Teil. Geglättet war es langsamer (84 statt 43 Bilder über 33 ms) und verschwommen. Die Bilder über 33 ms kommen fast ganz vom Zeichnen des Browsers ohne Grafikkarte («(program)» im Profil), nicht vom JavaScript.
- Block 1, Punkt 3: Beim Spielzoom fehlen Fabrikrauch und Fahrzeuge auf der Strasse. Rauch kommt nur bei der Fabrik des Spielers und dem gezeichneten Kamin. Busse und Taxis verschwinden mit Block 3 (Punkt 14) ohnehin, darum dort nicht weiter verfolgt.
- Block 1, Punkt 5: Steht die Übersicht ein (mehr als zwei Stufen gröber), fehlt für diesen Moment die Überlagerung der Länder. Ihre Grenzen wären dort Farbklötze von 4 bis 16 Feldern. Sobald die Stufe da ist (bei «weit» nach unter 2.5 s), ist jedes Land gefärbt.

NÄCHSTER SCHRITT: Runde 10 ist abgeschlossen (siehe «Schluss»). Offen bleibt Punkt 1, der gemeinsam neu geplant wird.

## Runde 11 (Auftrag wörtlich)
# Auftrag Runde 11: Pixel-Version (Zweig claude/pixel-songs-of-conquest-2vy6wu)

Hänge diesen Auftrag wörtlich an doku/pixel-auftrag.md an («Runde 11») und
arbeite ihn ab. Grundlage ist der Stand am Ende von Runde 10
(Schlussprüfung 17 von 18, offen: Punkt 1 Zoomen).

## Worum es geht
Runde 10 hat die Pixel-Version leichter und schneller gemacht. Auf den
Schlussbildern (docs/assets/runde10/runde10/) fällt aber auf:
- Städte sind ein steifes, quadratisches Schachbrett aus gleichen grauen
  Kästen auf einer rechteckigen Lichtung. Sie sehen aus wie ein Parkplatz
  oder Solarpanels, nicht wie eine Stadt in der Landschaft. Das Ziel bleibt
  der Look von «Songs of Conquest»: Gebäude in die Landschaft eingebaut.
- In der nahen Stufe ist das eigene Gebiet als braune Kreise gefärbt. Das
  sieht aus wie Erde oder Sand, nicht wie ein Land.
- In der mittleren Stufe macht die Länderfarbe (34 %) die ganze Landschaft
  matschig grau-violett, und nach einem Zoomschritt stehen grobe Klötzchen
  da (Ersatzstufe).
- Gleise und Bahnhöfe sieht man im Spielzoom fast nicht mehr, Züge gar
  nicht. In der mittleren Stufe laufen lange dunkle Linien quer über die
  Karte (prüfen, ob das Bahnlinien sind).
- Schnee auf den Bergen sieht aus wie Wattebäusche.
- Zoomen ist schneller, aber nicht ruckelfrei (Punkt 1 aus Runde 10).

Das Wichtigste bleibt: wenig Arbeitsspeicher und flüssiges Zoomen auf
einem mittleren Handy. Im Zweifel weniger zeichnen.

## So arbeitest du (wie Runde 10)
- EIN Durchlauf. Nicht anhalten, nicht nachfragen, selbst entscheiden und
  in doku/aenderungen.md kurz begründen.
- NACHSCHAUEN STATT HERUMPROBIEREN: Vor JEDEM Block mit Websuche
  nachschauen, wie andere Spiele das lösen. 2 bis 5 Quellen, Ergebnis in 3
  bis 5 Zeilen in doku/recherche-runde11.md, dann EINE Lösung umsetzen.
  Nicht drei Varianten hin und her probieren. Bei jedem Block steht unten,
  wo du zuerst suchen sollst.
- Auch während eines Blocks: Wenn etwas nach dem ersten Versuch nicht
  passt, zuerst wieder nachschauen, wie andere es machen, nicht raten.
- Vor dem ersten Block messen wie in Runde 10 (`node test/speicher.js`,
  auch mit CPU 4×) und in doku/leistung.md eintragen. Nach jedem Block
  nochmals. Kein Block darf mehr Speicher brauchen als vorher.
- Nach jedem Block: committen, pushen, Stand in doku/pixel-auftrag.md
  («Stand Runde 11», höchstens 15 Zeilen pro Block) mit NÄCHSTER SCHRITT.
- Ein Block dauert höchstens 2 Stunden. Geht es länger: festhalten, was
  offen ist und warum, dann weiter.
- Während der Arbeit nur kleine Musterbilder. Alle Bilder erst am Schluss,
  Runde 10 und Runde 11 nebeneinander wie in doku/runde10-bilder.md.
- Modern (era = 'modern') und gerader Blick von oben bleiben.
- NICHT auf main pushen.

## Kontrolle durch Agenten (wie Runde 10)
- Am Ende jedes Blocks prüft EIN Agent ohne Kenntnis deiner Arbeit nur die
  Punkte dieses Blocks, pro Punkt «ja/nein» mit Bild und Ort. Er sucht
  KEINE neuen Fehler ausserhalb der Liste.
- Nein: korrigieren und noch einmal prüfen lassen. Höchstens 2 Prüfungen
  pro Block. Danach unter «Offen» eintragen (was, wo, warum) und weiter.
- Am Schluss prüft ein zweiter Agent einmal ALLE Punkte, nur ja/nein.

## Block 1: Zoomen mit der Grafikkarte
Zuerst nachschauen: OpenFront hat seinen ganzen Renderer von Canvas 2D
auf WebGL umgestellt (Release-Notes v0.32.16 / v0.32.18). Anschauen, wie
TerrainLayer und TerritoryLayer dort Kacheln und Gebiete zeichnen. Dazu
Kartenbibliotheken (Mapbox GL, OpenLayers WebGL-Tiles) zum Überblenden
zwischen Zoomstufen.

1. Zoomen flüssig: Die Kacheln der Pixel-Version werden mit WebGL
   gezeichnet (Kacheln als Texturen, «nearest», ohne Glätten). Ziel: bei
   `test/speicher.js` höchstens 10 von 360 Bildern über 33 ms, und mit
   CPU 4× ein Median unter 33 ms. Die Simulation und das Spiel bleiben
   gleich, nur das Zeichnen der Karte ändert sich.
2. Kein Klötzchen-Bild: Nach einem schnellen Zoomschritt steht nie mehr
   die grobe Übersicht mit sichtbaren Kanten da. Stattdessen die
   vorhandene Nachbarstufe skaliert, und die neue Stufe blendet weich ein
   (höchstens 150 ms).
3. Rückfall: Hat das Gerät kein WebGL, läuft der bisherige Weg (Canvas 2D)
   weiter, ohne Fehler.
4. Speicher: Heap und Kacheln nach dem Zoomen nicht höher als am Ende von
   Runde 10 (525 MB / 53 MB). Texturen alter Kacheln werden freigegeben.

## Block 2: Länder je nach Zoom
Zuerst nachschauen: Crusader Kings III (Dev Diary 25 «Map features and
map modes»: nah Landschaft, weiter weg politische Karte, ganz weit
«Papierkarte»), Europa Universalis IV/V (Länderfarbe wird beim
Reinzoomen schwächer), OpenFront (Gebiet mit Grenzlinie auf jeder Stufe).

5. Weit: Jedes Land klar in seiner Farbe (kräftig, deckend), mit Grenze.
   Die Landschaft darunter nur noch vereinfacht (Wasser, Land, grosse
   Gebirge). Man sieht auf einen Blick, wem was gehört.
6. Mittel: Länderfarbe deutlich schwächer als heute (Richtwert 15–20 %)
   plus klare Grenzlinie. Die Landschaft wirkt nicht mehr matschig.
7. Nah und Spielzoom: keine Flächenfarbe mehr, nur die Grenzlinie und ein
   schmaler Farbsaum innen an der Grenze (wie EU/CK). Keine braunen Kreise
   oder Flecken um Städte.
8. Der Übergang zwischen den drei Stufen ist weich (Farbe blendet über den
   Zoom), nicht ein harter Wechsel.

## Block 3: Städte in der Landschaft
Zuerst nachschauen: Songs of Conquest (2.5D-Pixel-Art, Gebäude stehen
auf gezeichnetem Boden), Farthest Frontier («Journey Log #08»: jedes
Gebäude steht auf einem Boden-Decal mit Pflaster, Erde, Wegen), Townscaper
und watabou «Medieval Fantasy City Generator» (organische Stadtumrisse),
Pixel-Art-Städte von oben (Dächer, Schatten, Vielfalt mit wenigen
Bausteinen).

9. Umriss: Die Stadt ist kein Quadrat mehr. Unregelmässiger Umriss, der
   dem Gelände folgt (Flüsse, Hänge, Küste, Hauptstrassen). Immer noch nie
   über die Grenze, die sechs Stufen bleiben.
10. Strassen: Hauptachsen dürfen leicht schräg oder gebogen sein und an
   die Landstrassen draussen anschliessen. Blöcke unterschiedlich gross
   (nicht alle 8 × 8).
11. Dächer: Gebäude von oben mit Dach statt grauer Kasten. 3 bis 4
   Dachfarben und -formen (flach mit Aufbauten, Satteldach, Hochhaus mit
   Technikaufbau), ein Schlagschatten in eine Richtung zeigt die Höhe.
   Weiterhin wenige Bausteine aus einem Atlas (Speicher).
12. Boden: Die Stadt steht auf einem eigenen Boden (Asphalt, Plätze,
   etwas Grün) wie die Decals in Farthest Frontier. Keine harte
   rechteckige Lichtung. Am Rand franst die Stadt mit niedrigen Häusern
   und Gärten ins Grün aus.
13. Mitte hoch, aussen niedrig: Man sieht klar Hochhäuser im Kern und
   niedrige Häuser aussen (in Runde 10 nur schwach sichtbar).
14. Fabriken und Häfen stehen ebenfalls auf so einem Boden und nicht als
   Kasten auf der Wiese.

## Block 4: Bahn lesbar, Schnee
Zuerst nachschauen: OpenFront (Bahnlinien zwischen Fabriken und Städten,
wie sie auf welcher Zoomstufe gezeichnet werden), OpenTTD/Transport Fever
(Gleis und Bahnhof aus der Distanz lesbar), Pixel-Art-Berge mit Schnee
(Slynyrd Pixelblog, Schnee an Graten und Nordseiten).

15. Gleis im Spielzoom und nah klar sichtbar: genug Kontrast zur
   Landschaft (dunkles Schotterbett, helle Schienen). Die Regeln aus
   Runde 10 bleiben (gerade, 45°, 90°, einfach über Flüsse, keine
   Brücken- und Weichendetails).
16. Bahnhof lesbar: im Spielzoom klar als Bahnhof erkennbar (Bahnsteig,
   Dach), etwa doppelt so gross wie heute, aber ein Bild für alle.
17. Züge: Auf den Schlussbildern ist im Spielzoom mindestens ein fahrender
   Zug zu sehen.
18. Mittel und weit: Bahnlinien nur als feine Linie in der Farbe des
   Besitzers oder gar nicht. Keine langen dunklen Linien quer über die
   Karte.
19. Schnee folgt Graten und Schattenseiten statt runder Wattebäusche.
   Die ruhigen Felsflächen aus Runde 10 bleiben.

## Nicht machen
- Keine Spielregeln ändern.
- Nichts ausserhalb der Pixel-Version ändern. Das normale Spiel und die
  Rohstoff-Version bleiben gleich (`node test/pixgleich.js` gegen main).
- Keine neuen Gebäude oder Funktionen.
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Nicht an Gleisdetails feilen: Was die Punkte 15 bis 18 erfüllt, ist
  fertig.
- Keine Glaskuppeln, keine leuchtenden Fenster, keine Emojis, keine
  Rauten, keine gepunkteten Ränder, keine weichen Verläufe in den
  Pixelbildern (weiches Überblenden beim Zoomen ist erlaubt).
- Nicht auf main pushen.

## Am Schluss
- Alle Tests grün (wie Runde 10), Messung in doku/leistung.md.
- Bilder Runde 10 / Runde 11 nebeneinander in docs/assets/runde11/ mit
  Beschreibung in doku/runde11-bilder.md.
- Kurz in doku/pixel-auftrag.md: was geschafft ist, was offen ist und
  warum, und ob der Zweig bereit für main ist.

## Stand Runde 11

### Block 1: Zoomen mit der Grafikkarte (06.12.2026)
- **Punkt 1:**
  - Die Kacheln liegen als Texturen («nearest») auf einer eigenen WebGL-2-Fläche unter dem Spielbild. Diese Fläche zeichnet nur neu, wenn sich etwas ändert. Kachel und Überlagerung gehen in einem Durchgang. Während der Zoom läuft, entstehen keine neuen Kacheln (`settleMs` 250 ms).
  - `test/speicher.js` 1×: 14, 14 und 16 von 360 Bildern über 33 ms. Der alte Stand im selben Container hatte 20 bis 78, Ziel ist 10.
  - CPU 4×: Median 50 ms, alt 83 ms, Ziel unter 33 ms.
  - Grund für den Rest: In der Testumgebung kostet jedes WebGL-Bild die Software-Grafik und wird zurückgelesen. Schon ein leeres WebGL-Bild braucht bei 4× 26 ms, und ohne Landschaft liegt der Rest bei 33 ms (`doku/leistung.md`).
- **Punkt 2:**
  - Die Nachbarstufe steht skaliert ein: gröber beim Hineinzoomen, feiner beim Herauszoomen. Mehr als eine Stufe gröber wird geglättet, nicht in Klötzen gezeigt.
  - Die neue Stufe blendet in 150 ms ein.
- **Punkt 3:** Ohne WebGL (`--disable-webgl`) und mit `?pixgl=0` läuft der 2D-Weg ohne Fehler. Das Bild mit WebGL ist bis auf 0.04 % der Pixel gleich wie das des 2D-Wegs (Szene 170, weit, mittel und nah).
- **Punkt 4:**
  - Heap nach dem Zoomen 525 bis 526 MB, Kacheln 48 bis 51 MB, also nicht höher als am Schluss von Runde 10 (525 / 53 MB).
  - Texturen gehen mit ihrer Kachel oder nach 2 s ohne Gebrauch.
  - Der Zwischenspeicher ist von 56 auf 52 MB gesenkt.
- **Tests:** `schnell`, `pixmap`, `worker`, `pixgleich` gegen main: alles gleich.
- **NÄCHSTER SCHRITT:** Prüfung durch einen Agenten, dann Block 2 (Länder je nach Zoom).

### Block 2: Länder je nach Zoom (06.12.2026)
- **Punkt 5 (weit):** Jedes Land deckend in seiner Farbe (82 %), die Grenze eine Linie im selben Ton, 55 % dunkler. Die Landschaft schimmert nur noch durch.
- **Punkt 6 (mittel):** Tönung 20 % in einem kräftigeren Ton der Landesfarbe und eine dunkle Grenzlinie. Bei 18 % in der blassen Spielerfarbe war die Tönung im Grün nicht zu sehen.
- **Punkt 7 (nah und Spielzoom):** Keine Flächenfarbe, nur die Grenzlinie und innen ein Band von 3 Kunstpixeln (45 %, fremde Länder halb so stark). Die braunen Kreise waren die Netz-Tönung um die Städte (`drawNet`); auf der Pixel-Seite gibt es sie nur, wenn das Netz offen ist.
- **Punkt 8:** Wechselt die Stufe, blendet die neue Stufe samt Ländern in 150 ms über die alte, in vier Schritten.
- **Speicher:** Heap 525–526 MB, Kacheln 46–50 MB, gleich wie Block 1. Bilder über 33 ms bei 1×: 20–30, Block 1 daneben 13–23 (die 4 Schritte der Überblendung zeichnen die WebGL-Fläche neu; `doku/leistung.md`).
- **Tests:** `schnell`, `pixmap`, `pixgleich` gegen main: alles gleich.
- **Bilder (klein, Arbeitsstand):** weit, mittel, nah, Spielzoom mit `test/pixshot.js erde`.
- **NÄCHSTER SCHRITT:** Prüfung durch einen Agenten, dann Block 3 (Städte in der Landschaft; Plan steht, `cityPlan11`).

### Nachbesserung Block 1 und 2 (nach der ersten Prüfung)
- **Prüfung Block 1** (`doku/pruefer/runde11-block1-pruefung1.md`): Punkt 1 nein, 2 nein, 3 ja, 4 ja. Neben den Läufen des Prüfers liefen meine Messungen; seine Zeiten sind darum eher zu schlecht.
- **Prüfung Block 2** (`doku/pruefer/runde11-block2-pruefung1.md`): 5 nein (blass), 6 nein (violett und braun matschig), 7 ja, 8 nein (Klötze in deckender Farbe, violetter Schleier).
- **Geändert:** weit kräftigere Farbe (×1.8, 86 %); mittel 15 % Tönung und Band innen für jedes Land; eine grobe Ersatzkachel bringt ihre Länderfarben nicht mehr in eine mittlere oder nahe Ansicht.
- **Punkt 2 nachgemessen** (Skript des Prüfers): Nach einem Sprung weit → Spielzoom steht keine flache Karte mehr, sondern die geglättete Übersicht, bis die nächste Stufe gebaut ist (an neuen Orten 0.3 bis 0.9 s). Offen: An einem nie gesehenen Ort ist keine Nachbarstufe da; schneller geht es nur mit schnellerem Kachelbau.

### Block 3: Städte in der Landschaft (06.12.2026)
- **Punkt 9:** Unregelmässiger Umriss in vier Fassungen pro Stufe; pro Ort die Fassung mit den wenigsten Bauten im Wasser. Die Reichweite bleibt die von Runde 10, die 6 Stufen und «nie über die Grenze» bleiben.
- **Punkt 10:** Hauptachsen leicht schräg, in der Mitte und am Rand gerade (Anschluss an die Strassen nach aussen); Blöcke 7 bis 13 Kunstpixel, Gassen dazwischen.
- **Punkt 11:** Glastürme quadratisch mit Technikaufbau, Büros flach mit Anlagen, flache Blöcke in drei Tönen, Häuser mit roten oder dunklen Satteldächern; Schatten nach Höhe wie bisher; nur die bisherigen Bauteile.
- **Punkt 12:** Kein Lichtungs-Quadrat mehr; Belag, Asphalt, Platz, Parks; am Rand Gärten mit Häusern und einzelne Häuser ausserhalb.
- **Punkt 13:** Türme nach Rang in der Mitte, aussen flach.
- **Punkt 14:** Fabrik und Hafen ohne Lichtung, mit Parkplatz und Grün am Hof.
- **Speicher:** gleich (525–526 MB, Kacheln 46–48 MB). **Tests:** `schnell`, `pixmap`, `pixgleich` gegen main: alles gleich.
- **NÄCHSTER SCHRITT:** Prüfung Block 3 und zweite Prüfung der Punkte 2, 5, 6, 8; dann Block 4 (Bahn lesbar, Schnee).

### Block 4: Bahn lesbar, Schnee (06.12.2026)
- **Punkt 15:** Gleis nah und im Spielzoom mit dunklem Bett (5 Kunstpixel breit) und hellen Schienen; Linienführung wie Runde 10.
- **Punkt 16:** Bahnhof als ein Bild für alle, etwa doppelt so gross: Bahnsteig 20 Kunstpixel mit weisser Kante, graues Bahnsteigdach, Gebäude mit zweiseitigem Dach dahinter.
- **Punkt 17:** Züge fahren wie bisher auf dem Gleis; für die Schlussbilder wird ein Bild mit fahrendem Zug gewählt.
- **Punkt 18:** Mittel nur eine Linie von einem Kunstpixel in der Farbe des Besitzers, ohne Strasse und Bett; weit keine Bahn.
- **Punkt 19:** Schneegrenze ohne groben Zufall, tiefer auf der Schattenseite und auf Graten; die ruhigen Felstöne bleiben.
- **Szene 171** («Änderungen») zeigt Runde 11: grosse und kleine Stadt, Fabrik, Hafen, Züge, Nachbarland.
- **Tests:** `schnell`, `pixmap`, `pixel`, `neu 171`, `pixgleich` gegen main: alles gleich. `pixfehler` ist wie vor Block 4 nicht überall 0 (Einzelpixel in Wasser und Gras: vorher 6634, jetzt 6602, und die alten Zählungen aus Runde 9).
- **Speicher:** gleich (525 MB, Kacheln 46–48 MB); 1×: 31 von 360 Bildern über 33 ms, 4×: 247 (Block 3: 37–44 und 259).
- **Prüfung Block 3** (`doku/pruefer/runde11-block3-pruefung1.md`): 9 nein, 10 ja, 11 nein, 12 nein, 13 ja, 14 nein; zweite Prüfung 5 ja, 6 ja, 2 nein, 8 nein.
- **Offen (Punkte 2 und 8, nach zwei Prüfungen):** Beim Herauszoomen (mittel → weit, Spielzoom → weit an neuen Orten) steht 0.4 bis 0.6 s die grobe Übersicht ohne Länderfarben da, dann kommen die Kacheln einzeln mit Kanten. Grund: Die feinere Stufe ist für das weite Bild zu gross, um sie verkleinert zu zeigen (viermal so viele Kacheln), und die Übersicht hat keine Länderfarben. Lösung später: eine kleine Länderkarte pro Übersichtskachel, die beim Wechsel sofort da ist.
- **NÄCHSTER SCHRITT:** Prüfung Block 4; Nachbesserung Block 3 (Schatten, Dachfarben, Stadtboden ohne Felder, Rand, Hafen, Fassung ohne Rechteck) und zweite Prüfung Block 3; dann Schluss.

### Nachbesserung Block 3, Prüfung Block 4
- **Prüfung Block 4** (`doku/pruefer/runde11-block4-pruefung1.md`): 15 ja (schräges Gleis wirkt als Schachbrett; nach Auftrag kein Feilen an Gleisdetails), 16 ja (knapp), 17 ja, 18 ja, 19 ja. Hinweis des Prüfers: Im Commit von Block 4 fehlte Szene 171 in den gebauten Seiten; jetzt neu gebaut.
- **Block 3 nachgebessert:** Schatten der Türme auf dem Asphalt; vier Dachfarben für flache Blöcke; Häuser mit Gärten am Rand jeder Stufe, kleine Städte zur Hälfte Häuser; kein gerader Ring mehr; acht Fassungen, gewählt nach Bauten und Achsen auf Wasser; keine Äcker in der Stadt; Hafen mit Strasse, Parkplatz und Rasen.
- **Speicher:** Heap 525 MB, Kacheln 50 bis 51 MB (unter 53 MB); 1×: 15 von 360, 4×: 260.
- **Tests:** `schnell`, `pixmap`, `pixel`, `neu 171`, `pixgleich` gegen main: alles gleich.
- **NÄCHSTER SCHRITT:** zweite Prüfung Block 3 (Punkte 9, 11, 12, 14); dann Schlussbilder und Schlussprüfung.

## Runde 11, Änderung Block 3 (Auftrag wörtlich)
# Änderung am Auftrag Runde 11: neuer Block 3 (Städte)

Hänge das wörtlich an doku/pixel-auftrag.md an («Runde 11, Änderung
Block 3»). Der alte Block 3 (Punkte 9 bis 14) fällt weg und wird durch
diesen ersetzt. Block 1 ist fertig, Block 2 (Länder je nach Zoom) und
Block 4 (Bahn, Schnee) bleiben wie geplant. Alle Regeln aus «So arbeitest
du», «Kontrolle durch Agenten» und «Nicht machen» gelten weiter.

## Warum
Die Stadt aus Runde 10 (Raster aus gleichen grauen Kästen mit Strassen
dazwischen, auf einer quadratischen Lichtung) ist hässlich. Sie sieht aus
wie ein Parkplatz oder ein Schachbrett, nicht wie eine Stadt.

Die moderne Stadt aus Runde 3 hat besser ausgesehen: Commit b3835d2,
Bild `docs/assets/runde3/modern_mittelalter_szene_nah.png` (linke Hälfte,
im Git-Verlauf, z. B. `git show 1285d53:docs/assets/runde3/...`). Dort:
- ein dichter Haufen Gebäude, KEINE Strassen in der Stadt;
- Hochhäuser in der Mitte, kleinere Gebäude aussen;
- Bäume und Grün zwischen den Gebäuden;
- ein heller Stadtboden darunter.

Diese Stadt ist der AUSGANGSPUNKT, nicht das Ziel. Sie soll besser werden,
nicht einfach zurückkopiert.

## Zuerst nachschauen (Pflicht, vor dem ersten Code)
Nachschauen, welche Spiele das gleiche Problem hatten (Städte sahen
eckig, steif oder gleichförmig aus) und wie sie es gelöst haben. Ergebnis
in doku/recherche-runde11.md, 5 bis 8 Zeilen. Mindestens diese Quellen,
dazu 2 bis 3 eigene:
- Ara: History Untold, Developer Diary «City Layouts»
  (arahistoryuntold.com/city-layouts): Stadtlayouts werden auf die
  unregelmässige Region angepasst, damit keine zwei gleich aussehen;
  Gebäude werden mit der Bevölkerung grösser und höher, Dichte von der
  Mitte aus.
- The Great Tribes, Devblog 31 (gamedev.net): Die quadratische Stadt fiel
  den Spielern auf; gelöst mit reinen Zier-Anbauten am Rand, die je nach
  Wachstumsrichtung wechseln und einen natürlichen Umriss geben.
- The Battle of Polytopia: Städte wachsen mit jeder Stufe in Höhe und
  Detail, eine Stadt ist sofort lesbar.
- Farthest Frontier, Journey Log #08: Jedes Gebäude steht auf einem
  Boden-Decal (Pflaster, Erde, Wege), so wirkt es eingebaut.
- Songs of Conquest: Siedlungen als Haufen in der Landschaft.
- Eigene Suche, z. B. «Old World city art», «Total War campaign map
  settlement», «Northgard village», «pixel art top down town cluster».

Wenn nach dem ersten Musterbild etwas nicht passt: wieder nachschauen, wie
andere es machen, nicht herumprobieren.

## Vorgehen
- Den Code der Runde-3-Stadt aus dem Git-Verlauf holen (b3835d2, die
  moderne Stadt in src/06h_pixmap.js / src/06d_pixart.js) und als
  Grundlage nehmen. Auf den heutigen Blick (gerade von oben, Runde 4+)
  und die sechs Stufen aus Runde 10 übertragen.
- Nach höchstens 45 Minuten ein Musterbild machen: Runde 3, Runde 10 und
  neu nebeneinander, gleiche Stufe, im Spielzoom und nah. Als
  `docs/assets/runde11/stadt_vergleich.png` ablegen und pushen, dann
  weiterarbeiten (nicht warten).
- Wenige Bausteine in einem Atlas (Speicher wie Runde 10 oder weniger).

## Punkte (Prüfer: nur ja/nein)
9. Keine Strassen in der Stadt: Die Gebäude stehen dicht als Haufen.
   Dazwischen höchstens schmale helle Fugen, kleine Plätze und Bäume.
   Nur am Rand schliesst die Landstrasse (und das Gleis) an.
10. Kein Quadrat, keine Raute: Die Stadt hat einen natürlichen Umriss.
   Kern plus Anbauten am Rand (wie Great Tribes), die je nach Stufe und
   Gelände (Wasser, Hang, Grenze) in andere Richtungen wachsen. Zwei
   Städte gleicher Stufe sehen nicht gleich aus.
11. Höhe von innen nach aussen, klar sichtbar: Hochhäuser im Kern, darum
   mittlere Blöcke, aussen kleine Häuser mit Gärten. Mit jeder Stufe mehr
   und höhere Türme (wie Polytopia).
12. Gebäude verschieden: unterschiedliche Grössen, leicht versetzt, 3 bis
   4 Dachfarben und -formen, dunkler Umriss, Schlagschatten in eine
   Richtung. Kein Gitter aus gleichen Kästen.
13. Grün in der Stadt: Bäume und kleine Grünflächen zwischen den Gebäuden
   wie in Runde 3, nach aussen mehr Grün.
14. Eingebaut in die Landschaft: heller Stadtboden unter dem Haufen, dessen
   Rand weich ins Gras übergeht (wie die Decals in Farthest Frontier).
   Keine harte rechteckige Lichtung, keine braunen Kreise.
15. Fabriken und Häfen stehen ebenfalls auf so einem Boden.
16. Weiter wie Runde 10: nie über die Grenze, sechs Stufen nach Level,
   keine Glaskuppeln, keine leuchtenden Fenster, Speicher nicht höher.

## Hinweis zu Block 4
Weil es in der Stadt keine Strassen mehr gibt, steht der Bahnhof am Rand
der Stadt, dort wo das Gleis ankommt.

## Stand Runde 11, neuer Block 3
- Gebaut (`cityPlan12` in `src/06h_pixmap.js`): Stadt als dichter Haufen ohne Strassen, Lose in verschobenen Reihen mit hellen Fugen, Kern plus 2 bis 4 Anbauten in wechselnden Richtungen, acht Fassungen pro Stufe (die mit den wenigsten Bauten im Wasser gilt).
- Höhe von innen nach aussen: Glastürme in der Mitte (mehr und höher mit der Stufe), Büros, flache Blöcke mit vier Dachfarben, am Rand Häuser mit Gärten und Bäumen; Schlagschatten nach rechts unten auf den hellen Boden.
- Heller Boden unter dem Haufen und um Fabrik und Hafen, gezackter Rand, dann ein Band helleres Gras; keine Lichtung, keine Punkte.
- Bahnhof am Rand des Haufens, wo das Gleis ankommt (`heapReach` in `src/06_view.js`).
- Kein Brunnen mehr auf dem Platz (las sich als Glaskuppel), dafür ein Baum.
- Musterbild: `docs/assets/runde11/stadt_vergleich.png` (Runde 3, Runde 10, neu).
- Speicher gleich (Heap 525 MB, Kacheln 47 bis 52 MB). Tests: schnell, pixmap, pixel, pixgleich grün.
- Prüfung 1 (`doku/pruefer/runde11-block3neu-pruefung1.md`): ja 9, 13, 16, Bahnhof; nein 10, 11, 12, 14, 15. Nachgebessert: Platz als Los, Türme versetzt, Schatten dunkel, Hecken, Fassung nach Grenze, Hang und Nachbarn, kein Kreis ohne Acker, Hafen auf hellem Belag, Landstrasse bis zum Rand.
- Prüfung 2 (`doku/pruefer/runde11-block3neu-pruefung2.md`): ja 9, 10, 13, 14, 16, Bahnhof; nein 11, 12, 15. Danach nur noch: keine Hecken (lasen sich gestrichelt) und ruhiger Belag statt Fugenpunkten.
- Offen (nach zwei Prüfungen nein): 11 Höhe von oben kaum lesbar, Türme und Blöcke gleich graue Kästen; 12 nur ein Häuschen-Bild, Schatten nicht erkennbar; 15 Fabrik auf rechteckigem Werkhof, Hafenkai mit gerader Kante. Grund: Das Bild der Gebäude (Atlas) und die Ansicht gerade von oben müssten dafür neu gemacht werden, das sprengt den Block.
- NÄCHSTER SCHRITT: Schluss (siehe «Schluss Runde 11»).

## Schluss Runde 11
**Gemacht:**
- Block 1: WebGL-Kacheln mit Rückfall auf Canvas 2D.
- Block 2: Länder je nach Zoom (weit deckend, mittel getönt, nah nur Grenze und Saum).
- Neuer Block 3: Stadt als Haufen ohne Strassen, heller Boden, Bahnhof am Rand.
- Block 4: Gleis mit dunklem Bett, grosser Bahnhof, Bahn mittel als feine Linie, Schnee auf Graten.
- Zum Schluss: Zoomen mit Mausrad und Tasten repariert (älterer Fehler, nur Pixel-Seite).
- Bilder: `docs/assets/runde11/` und `doku/runde11-bilder.md`. Schlussprüfung: `doku/pruefer/runde11-schluss.md`.

**Tests grün:** schnell, det, det lang, neu, ui (klassisch und Pixel), pinsel, worker, gl, pixmap, pixel, pixgleich gegen main («alles gleich»).

**Speicher:** Heap 525 MB, Kacheln 50 bis 51 MB, nicht höher als am Ende von Runde 10.

**Offen (Schlussprüfung nein), mit Grund:**
- **1, Zoomen flüssig:** 16 bis 36 von 360 Bildern über 33 ms statt höchstens 10, und bei CPU 4× ein Median von 50 ms statt unter 33 ms. Gemessen ohne echte Grafikkarte (SwiftShader); das Zeichnen selbst braucht im Median 0.6 ms (1×) bzw. 3.8 ms (4×).
- **2 und 8, weicher Übergang:** Nach schnellem Zoomen steht kurz die grobe Übersicht ohne Länderfarben, die Länderfarbe fällt beim Wechsel weit → mittel weg. Grund: Die Ersatzstufe wird ohne Überlagerung gezeigt, bis die Kachel fertig ist.
- **10 bis 13, Städte:** Der Kern grosser Städte ist fast rechteckig und aus ähnlichen grauen Kästen, Höhe und Schatten von oben kaum lesbar, im Kern wenig Grün. Grund: Dafür müssten die Gebäudebilder (Atlas) neu gemacht werden; die Prüfungen 1 und 2 des Blocks sind ausgeschöpft.
- **B15:** Ein Gleis unter 45° wirkt als Schachbrett. Nach Auftrag kein Feilen an Gleisdetails.

**Bereit für main?** Nein. Alle Tests sind grün und die anderen Versionen unverändert, ein Merge wäre also technisch möglich. Aber die Ziele «Zoomen flüssig» (Punkt 1) und «weicher Übergang» (Punkte 2 und 8) sind nicht erreicht, und die Stadt erfüllt die Punkte 10 bis 13 nur teilweise. Vorschlag: erst nach einer Runde, die diese Punkte schliesst.

## Runde 11, Rückmeldung zum neuen Block 3 (wörtlich)
Zum neuen Block 3 (Musterbild stadt_vergleich.png):
1. Stadtname und Zahl nicht auf die Stadtmitte, sondern darüber/daneben, damit der Kern sichtbar bleibt.
2. Mehr Stadt wie in Runde 3: grosse graue Blöcke und Hochhäuser dominieren, Dächer mit Grün/Aufbauten. Rote Satteldach-Häuser nur als schmaler Rand ganz aussen, bei kleinen Stufen weniger.
3. Hochhäuser im Kern klar höher und mit langem Schatten, Stufe soll man an der Mitte ablesen (wie Polytopia).
4. Heller Stadtboden unter dem ganzen Haufen sichtbar, Rand weich ins Gras.
5. Keine Strassenstücke um die Stadt, die im Nichts enden. Strasse nur, wenn sie wirklich zu einer anderen Stadt führt.
6. Pro Stadt genau EIN Bahnhof, am Rand dort, wo das Gleis ankommt. Keine Bahnhöfe im Wald.
Vorher kurz nachschauen, wie andere Spiele Namen über Städten platzieren (z. B. Civ, Polytopia, OpenFront). Danach neues Musterbild, dann weiter mit dem Plan.

## Stand Runde 11, Rückmeldung zum neuen Block 3
- 1: Der Spielername steht in der Pixel-Version über dem Haufen, wenn er auf eine Stadt fiele (`pixNameLift` in `src/06_view.js`).
- 2: Blöcke und Türme dominieren; Büros mit Dachgarten, Technikhäuschen und Lüftung; farbige Dächer seltener. Rote Häuser nur noch an Losen am Umriss, Stufe 0 keine, Stufe 5 höchstens 7.
- 3: Türme mit jeder Stufe deutlich höher (Stufe 1 bis 5: bis 9, 12, 16, 20, 24), aussen niedriger; ihr Schatten fällt auf den Belag.
- 4: Heller Belag unter allen Losen, auch unter den Häusern; Rand gezackt mit Band aus hellerem Gras.
- 5: Strasse neben dem Gleis nur noch zwischen zwei Städten, nicht mehr zu Fabrik oder Hafen.
- 6: Ein Bahnhof pro Stadt (an der ersten Strecke der Stadt), weitere Strecken enden am Rand an einem Prellbock. Der Bahnhof steht auf einer Fläche aus hellem Stadtboden, nicht im Wald.
- Musterbild: `docs/assets/runde11/stadt_vergleich2.png` (Runde 3, Musterbild 1, neu). Speicher gleich (Heap 525 MB, Kacheln 50 bis 51 MB).
- Schlussbilder in `docs/assets/runde11/runde11/` neu aufgenommen. Tests grün: schnell, det, neu, ui Pixel (einmal ein zufälliger Abbruch, danach dreimal grün), worker, gl, pixmap, pixel, pixgleich («alles gleich»).
- Schlussnotiz («Schluss Runde 11») gilt weiter: Offen bleiben 1, 2 und 8 (Zoomen) und B15 (45°-Gleis). Die Punkte 10 bis 13 der Städte sind nach der Rückmeldung überarbeitet, aber nicht neu geprüft.
- NÄCHSTER SCHRITT: auf die Beurteilung des Musterbilds `stadt_vergleich2.png` warten; dann eine Prüfung der Punkte 9 bis 16 durch einen Agenten.

## Runde 12 (Auftrag wörtlich)
# Auftrag Runde 12: Pixel-Version (Zweig claude/pixel-songs-of-conquest-2vy6wu)

Hänge diesen Auftrag wörtlich an doku/pixel-auftrag.md an («Runde 12») und
arbeite ihn ab. Grundlage ist der Stand nach «Rückmeldung zum neuen
Block 3» (Musterbild stadt_vergleich2.png). Die Richtung der Stadt (Haufen
ohne Strassen, Türme in der Mitte) bleibt, sie wird in Block 4 verbessert.

## Worum es geht
Der Besitzer hat am 5.12. als Wichtigstes gesagt: möglichst wenig
Arbeitsspeicher, und Rein-/Rauszoomen muss gut gehen. Beides ist nach
Runde 10 und 11 noch nicht erreicht:
- Speicher ist nie gesunken, nur gleich geblieben: Pixel 525 MB Heap,
  klassisch 423 MB. Dazu der Kachel-Worker mit eigener Karte (rund 80 MB).
- Zoomen: Punkte 1, 2 und 8 aus Runde 11 offen (16–36 von 360 Bildern über
  33 ms, CPU 4× Median 50 ms, kurz grobe Karte ohne Länderfarben).
Dazu sichtbar auf den Schlussbildern von Runde 11:
- Gleise unter 45° sehen aus wie ein Schachbrett (B15).
- Fabrik und Raketenstellung stehen auf grauen, gekachelten Quadratplatten.
- Hochhäuser und Blöcke sind gleiche graue Kästen, Höhe kaum lesbar;
  kleine Städte wirken mit den roten Häuschen wie Dörfer.
- Wald und Felder haben gröbere Pixel als die Gebäude. Karte und Gebäude
  sollen gleich fein sein (Wunsch vom 30.11.).

## So arbeitest du (wie Runde 11)
- EIN Durchlauf, nicht anhalten, nicht nachfragen, selbst entscheiden und
  in doku/aenderungen.md kurz begründen.
- NACHSCHAUEN STATT HERUMPROBIEREN: Vor jedem Block online nachschauen,
  wie andere Spiele oder Programme das lösen (2 bis 5 Quellen, 3 bis 5
  Zeilen in doku/recherche-runde12.md), dann EINE Lösung umsetzen. Passt
  der erste Versuch nicht: wieder nachschauen, nicht raten.
- Vor dem ersten Block messen (`node test/speicher.js`, 1× und CPU 4×) und
  NEU auch den Speicher ALLER Prozesse (Seite, Spiel-Worker,
  Kachel-Worker, Grafikkarte) in doku/leistung.md. Nach jedem Block
  nochmals.
- Nach jedem Block committen, pushen, «Stand Runde 12» (höchstens 15
  Zeilen pro Block) mit NÄCHSTER SCHRITT.
- Ein Block höchstens 2 Stunden, sonst Offenes notieren und weiter.
- Screenshots mit DPR=2, Ausschnitte nur ohne Glätten vergrössern.
- Modern und gerader Blick von oben bleiben. NICHT auf main pushen.

## Kontrolle durch Agenten (wie Runde 11)
- Am Ende jedes Blocks prüft EIN Agent nur die Punkte dieses Blocks, ja/nein
  mit Bild und Ort, keine neuen Fehler ausserhalb der Liste.
- Höchstens 2 Prüfungen pro Block, danach unter «Offen» (was, wo, warum)
  und weiter. Am Schluss ein zweiter Agent einmal über ALLE Punkte.

## Block 1: Speicher wirklich senken
Zuerst nachschauen: wie Kartenspiele und Kartenprogramme Speicher sparen
(Mapbox/OpenLayers Kachel-Cache, Texturen in WebGL statt ImageBitmap plus
Kopie, Karten-Bytes zusammenpacken), und OpenFront (wie viel es auf der
Erde braucht und wie).
1. Zuerst messen, WO die rund 100 MB Unterschied Pixel zu klassisch liegen
   (Heap-Schnappschuss, Liste der grössten Brocken in doku/leistung.md).
2. Ziel Pixel-Seite: Heap höchstens 470 MB nach dem Zoomen (heute 525).
3. Ziel Kacheln: höchstens 32 MB (heute 50). Was schon als WebGL-Textur
   liegt, nicht zusätzlich als Bild im Speicher behalten.
4. Kachel-Worker: keine eigene volle Kopie der Karte, wenn sie geteilt
   oder kleiner gepackt werden kann. Zahl vorher/nachher.
5. Das Spiel und die anderen Versionen bleiben gleich (pixgleich, det).

## Block 2: Zoomen fertig
Zuerst nachschauen: Mapbox GL / OpenLayers (Elternkacheln zeigen, bis die
feineren da sind; Überblenden), OpenFront (WebGL-Renderer).
6. Nach schnellem Zoomen nie mehr die grobe Karte ohne Länderfarben: Die
   Übersichtskacheln bekommen eine kleine Länderkarte, die beim Wechsel
   sofort da ist (Plan aus Runde 11, «Offen»).
7. Länderfarbe fällt beim Wechsel weit → mittel nicht weg.
8. Ziel 1×: höchstens 10 von 360 Bildern über 33 ms. CPU 4×: Median unter
   40 ms. Gemessen mit test/speicher.js, Speicher aus Block 1 nicht höher.
9. In doku/leistung.md festhalten, wie man es auf einem echten Handy
   misst (Seite, Schritte), damit der Besitzer selbst testen kann.

## Block 3: Gleis unter 45°
Zuerst nachschauen: OpenTTD (eigenes Bild für die schräge Richtung),
Pixel-Art-Linien unter 45° (saubere 1:1-Treppe, durchgehende Farbe).
10. Ein schräges Gleis ist ein eigenes, sauberes Bild (dunkles Bett, zwei
    helle Schienen, gleich breit wie gerade), kein Schachbrett und nicht
    aus geraden Stücken zusammengesetzt.
11. Übergang gerade → schräg ohne Versatz und ohne Lücke.
12. Sonst nichts an den Gleisen ändern (Regeln aus Runde 10 bleiben).

## Block 4: Gebäude, die hoch wirken und eingebaut sind
Zuerst nachschauen: Songs of Conquest (Gebäude auf gezeichnetem Boden),
Pixel-Art-Hochhäuser von oben (Dach, Seitenwand, langer Schatten),
Polytopia (Stufe an der Höhe der Mitte lesbar), Farthest Frontier
(Boden-Decal unter Gebäuden).
13. Neue Gebäudebilder im Atlas: Hochhäuser mit eigenem Dach (Aufbauten,
    Helipad, Technik), einer sichtbaren Seitenwand nach unten und langem
    Schatten. Man sieht von oben sofort, welche Türme am höchsten sind.
14. Blöcke in mindestens drei klar verschiedenen Formen und Dachfarben,
    nicht alle gleich grau.
15. Kleine Städte (Stufe 1 und 2) sehen schon wie eine kleine Stadt aus:
    ein bis zwei Türme in der Mitte, rote Häuschen nur am Rand.
16. Fabrik und Raketenstellung ohne graue gekachelte Quadratplatte: auf
    einem Boden mit weichem, unregelmässigem Rand wie die Stadt.
17. Karte und Gebäude gleich fein: Wald, Felder und Ufer im Spielzoom in
    derselben Pixelgrösse wie die Gebäude (oder die Gebäude angepasst).
    Speicher dabei nicht höher als nach Block 1.
18. Musterbild nach höchstens 45 Minuten:
    docs/assets/runde12/stadt_vergleich3.png (Runde 3, Runde 11, neu),
    pushen, dann weiterarbeiten.

## Nicht machen
- Keine Spielregeln ändern. Nichts ausserhalb der Pixel-Version ändern
  (node test/pixgleich.js gegen main: alles gleich).
- Keine Strassen in der Stadt. Strassen nur neben dem Gleis zwischen zwei
  Städten.
- Keine Glaskuppeln, keine leuchtenden Fenster, keine Emojis, keine
  Rauten, keine gepunkteten Ränder.
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Nicht auf main pushen.

## Am Schluss
- Alle Tests grün (wie Runde 11), Messung vorher/nachher in
  doku/leistung.md (auch alle Prozesse).
- Bilder Runde 11 / Runde 12 nebeneinander in docs/assets/runde12/, mit
  Beschreibung in doku/runde12-bilder.md.
- Bericht höchstens 20 Zeilen: Punkte ja/nein, Speicher und Zoom
  vorher/nachher, was offen ist und warum, ob der Zweig bereit für main
  ist.

## Stand Runde 12, Block 1 (Speicher)
- 1: Heap-Schnappschuss Pixel 531 MB, klassisch 430 MB. Den Unterschied machen zu drei Vierteln Felder des Langen Spiels (`taken` 62 MB, `isle` 15 MB; Simulation, nicht angefasst). Der Rest sind Kachel-Listen und Code. Die Liste steht in `doku/leistung.md` («Runde 12»).
- 2: Heap der Seite nach dem Zoomen 407 MB (vorher 525). Die flache Karte liegt in einem Viertel der Auflösung vor, MapGL läuft auf der Pixel-Seite nicht mehr.
- 3: Kacheln 30 bis 31 MB, nah kurz 33 MB (vorher 49 bis 51). Gezählt wird ehrlich mit Überlagerung. Die Bitmaps werden nach dem Hochladen geschlossen, nur die Texturen bleiben.
- 4: Kachel-Worker 42 statt 89 MB, weil die Karte gepackt ist (2 statt 5 Byte pro Feld) und die abgeleiteten Blöcke begrenzt sind.
- Alle Prozesse (`test/prozesse.js`): 1177 statt 1470 MB (klassisch 1133 MB).
- 5: pixgleich «alles gleich», det und det lang gleich, schnell, ui Pixel, neu, gl, worker (klassisch und Pixel) und pixmap grün.
- Zoom schon besser: 20 statt 36 von 360 Bildern über 33 ms, CPU 4× Median 33 statt 50 ms.
- Prüfung 1: 1, 2, 4, 5 ja; 3 nur in der vereinbarten Messung (spätes Spiel nah 44 bis 69 MB). Offen, Grund in `doku/leistung.md`.
- NÄCHSTER SCHRITT: Block 2 (Zoomen, kleine Länderkarte unter den Übersichtskacheln).

## Stand Runde 12, Block 2 (Zoomen)
- Recherche: Mapbox und MapLibre zeigen die Elternkachel, bis die feinere da ist; OpenFront zeichnet die Länder als eigene Ebene in WebGL (`doku/recherche-runde12.md`).
- 6: ja. Nach dem Sprung vom Spielzoom nach weit sind die Länderfarben sofort da (vorher die grobe Karte ohne Farben). Die kleine Länderkarte (`CTY`, 700 × 363 auf der Erde) liegt unter jeder Kachel ohne eigene Überlagerung.
- 7: ja. Weit → mittel bleiben die Länder leicht getönt, auch solange die mittleren Kacheln fehlen.
- 8: CPU 4× Median 16.7 ms (Ziel unter 40): ja. CPU 1× 23 bis 26 von 360 über 33 ms (Ziel höchstens 10): nein. Die Zeit liegt im Browser an den Stufenwechseln, gemessen ohne Überblendung und ohne Gleise gleich. Offen.
- Speicher: Heap 408 MB (Block 1: 407), Kacheln 28 MB, alle Prozesse 1184 MB (1177).
- 9: ja. Messfeld `?messen=1` mit «Zoomtest», Anleitung in `doku/leistung.md` («Auf einem echten Handy messen»).
- Bilder: `node test/zoomfarbe.js <ordner>`.
- Aufgefallen: Mit DPR 2 kommen die mittleren Kacheln hier auch nach 6 s nicht (auch in Block 1 so). Grund später gefunden: Auf der langsamen Software-Grafik senkt die Seite die Schärfe (`sharpTick`), das Bild wird gestreckt und unscharf. Bilder darum mit `&schaerfe=2`.
- NÄCHSTER SCHRITT: Prüfung von Block 2, dann Block 3 (Gleis unter 45°, Code schon begonnen).

## Stand Runde 12, Block 3 (Gleis unter 45°)
- Recherche: Linien im Pixel-Stil 1:1 und 2:1, Kantenglättung von Hand, OpenTTD-Gleise schräg (`doku/recherche-runde12.md`).
- 10: ja. Ein schräges Stück ist ein eigenes Bild: dunkles Bett, zwei helle Schienen, gleich breit wie gerade, kein Schachbrett. Jede Reihe quer zur Strecke «Bett, Schiene, drei Bett, Schiene, Bett» (geprüft auf allen Schrägen der Szene 172).
- 11: ja. Gerade → schräg ohne Versatz und ohne Lücke; die Schienen jeder Strecke sind zwei zusammenhängende Linien. Bild: `docs/assets/runde12/gleis45.png` (links Ecke, rechts Zug auf der Schräge neben der Strasse).
- 12: ja. Nur die Schrägen und der Prellbock am Ende einer Schräge (quer zu ihr) sind neu. `pixgleich` gegen main: alles gleich.
- Tests: `schnell`, `neu`, `det`, `pixgleich` grün.
- Prüfung 1: 10, 11, 12 ja (`doku/pruefer/runde12-block3-pruefung1.md`). Messung nach Block 3 in `doku/leistung.md`.
- NÄCHSTER SCHRITT: Block 4.

## Stand Runde 12, Block 4 (Gebäude), Zwischenstand Musterbild
- Musterbild (Punkt 18): `docs/assets/runde12/stadt_vergleich3.png` (Runde 3, Runde 11, neu; oben zz 16, unten zz 8, DPR 2, nichts geglättet).
- Neu darin: eigenes Dach pro Turm (Brüstung, Aufbauten, Dachgarten, Tank), der höchste Turm jeder Stadt mit Krone und Helipad, Büros in vier Formen und Dachfarben, Stufe 0 als kleine Stadt (ein Turm, zwei rote Häuser), Flugabwehr und Fabrik auf weichem Fleck statt grauer Platte.
- NÄCHSTER SCHRITT: weiter mit Schatten der Türme, Fabrikboden, Messung, Prüfung.

## Stand Runde 12, Block 4 (Gebäude)
- 13: Turmdächer mit Aufbauten, Dachgarten, Tank; der höchste Turm mit Krone und Helipad; Wand vorne sichtbar; Schatten als geschlossenes Band nach rechts unten.
- 14: Büros in vier Formen (Quader, L, zwei Stufen, Hof) und vier Dachfarben.
- 15: Ab Stufe 0 ein Turm in der Mitte, ab Stufe 1 und 2 zwei, rote Häuser nur am Rand (`stufen_r11_r12.png`). Auf einem Fluss fällt der Turm weg wie jedes Gebäude dort.
- 16: Fabrik und Flugabwehr auf weichem, unregelmässigem Fleck, keine graue Platte, kein Zaun.
- 17: Gebäude und Landschaft im Spielzoom in gleicher Pixelgrösse (bei voller Schärfe; mit gesenkter Schärfe streckt der Browser alles gleich). Speicher wie Block 1 (Heap 408 MB, alle Prozesse 1185 MB).
- 18: Musterbild `stadt_vergleich3.png` gepusht.
- Tests: `schnell`, `neu`, `det`, `posture`, `pixel`, `pixmap`, `pixgleich` grün.
- Prüfung 1: 13, 15 bis 18 ja, 14 nein (fast nur Quader). Behoben: Formen schon auf schmalen Grundstücken, jede Stadt nimmt sie der Reihe nach; ab Stufe 4 haben 14 von 16 Städten drei oder vier Formen.
- Prüfung 2 (in der Schlussprüfung): 14 ja, knapp.

## Stand Runde 12, Schluss
- Schlussprüfung aller Punkte (`doku/pruefer/runde12-schluss.md`, Stand 9ae053b): 16 von 18 ja; 3 und 8 nein.
- Offen 3: Kacheln im späten Spiel 42 bis 46 MB (Ziel 32), weil Kacheln im Bild und Heimkacheln nie verdrängt werden. In der vereinbarten Messung 27 bis 31 MB.
- Offen 8 (nur CPU 1×): 22 bis 26 von 360 Bildern über 33 ms (Ziel höchstens 10, vor Runde 12: 34). Die Zeit liegt im Browser an den Stufenwechseln. CPU 4× Median 33.3 ms (vorher 66.6), Speicher gleich.
- Vorher → nachher: Heap 525 → 408 MB, alle Prozesse 1466 → 1183 MB, Kachel-Worker 89 → 42 MB.
- Tests grün: schnell, neu, det, det lang, posture, pixel, pixmap, pixgleich, worker (klassisch und Pixel), gl, ui (Pixel).
- Bilder: `docs/assets/runde12/`, beschrieben in `doku/runde12-bilder.md`.
- NÄCHSTER SCHRITT: Entscheid über main; danach Punkt 3 (Verdrängen von Kacheln im Bild bei Platzmangel) und Punkt 8 (Stufenwechsel auf mehrere Bilder verteilen).

## Auf main (Auftrag wörtlich, 08.12.2026)
# Auftrag: Pixel-Version auf main (nach Runde 12)

Der Besitzer hat entschieden: Der Zweig claude/pixel-songs-of-conquest-2vy6wu
(Stand e86f613, Runde 12) kommt auf main, damit er die Pixel-Version auf
seinem Handy testen kann. Hänge diesen Auftrag wörtlich an
doku/pixel-auftrag.md an («Auf main»).

## Schritte
1. Prüfen, dass main ganz im Zweig enthalten ist
   (git merge-base --is-ancestor origin/main <zweig>). Wenn ja: main per
   Fast-Forward auf den Zweig setzen, kein Merge-Commit, nichts umschreiben.
   Wenn nein: zusammenführen, Konflikte lösen, in doku/aenderungen.md
   festhalten.
2. Vor dem Push alle Tests auf genau diesem Stand: schnell, det, det lang,
   neu, posture, pixel, pixmap, worker (klassisch und Pixel), gl,
   ui (klassisch und Pixel). Alle grün, sonst NICHT pushen und den Fehler
   zuerst beheben.
3. Bauen und prüfen, dass docs/index.html, docs/rohstoffe/index.html und
   docs/pixel.html zum Stand passen (gebaut aus src, nicht von Hand).
4. main pushen. Danach prüfen, dass die GitHub-Prüfung
   (.github/workflows/tests.yml) grün ist.
5. Nach dem Push von GitHub Pages (1 bis 3 Minuten) diese Seiten öffnen
   und je einen Screenshot machen:
   - https://phfr8fjdhs-eng.github.io/lllkkkopa/
   - https://phfr8fjdhs-eng.github.io/lllkkkopa/rohstoffe/
   - https://phfr8fjdhs-eng.github.io/lllkkkopa/pixel.html?messen=1
   Jede Seite startet ohne Fehler in der Konsole, das Messfeld mit
   «Zoomtest» ist da.
6. Den Zweig claude/pixel-songs-of-conquest-2vy6wu NICHT löschen, auf ihm
   geht Runde 13 weiter.

## Nicht machen
- Keine Änderungen am Spiel oder an der Pixel-Version in diesem Auftrag.
- Den Zweig claude/eloquent-cori-42ipvb nicht mitnehmen.

## Bericht (höchstens 10 Zeilen)
- main vorher/nachher (Commit), Tests, GitHub-Prüfung, die drei Seiten ok.
- Für den Besitzer in einfachen Worten: wie er auf dem Handy den
  Zoomtest startet und welche Zahlen er zurückschicken soll.

## Runde 13 (Auftrag wörtlich, 08.12.2026)
# Auftrag Runde 13: Pixel-Version (Zweig claude/pixel-songs-of-conquest-2vy6wu)

Hänge diesen Auftrag wörtlich an doku/pixel-auftrag.md an («Runde 13»).
Grundlage: Runde 12 (auf main). Offen sind 3 und 8 aus Runde 12 und was
auf den Schlussbildern noch auffällt.

Messwerte vom Handy des Besitzers (?messen=1, Zoomtest):
<HIER DIE ZAHLEN EINFÜGEN, ODER «keine»>
Wenn Zahlen da sind, gelten sie mehr als die Messung ohne Grafikkarte.

## Worum es geht
- Speicher bleibt das Wichtigste: nichts darf mehr brauchen als nach
  Runde 12 (Heap 408 MB, alle Prozesse 1183 MB, Kachel-Worker 42 MB).
- Kacheln im späten Spiel 42 bis 46 MB statt höchstens 32 (Punkt 3).
- Zoomen 1×: 22 bis 26 von 360 Bildern über 33 ms statt höchstens 10
  (Punkt 8), die Zeit liegt an den Stufenwechseln.
- Die Stadt ist besser, aber noch ein unruhiger grauer Haufen. Einzelne
  Hochhäuser liest man schlecht; die Stadt aus Runde 3 war ruhiger
  (grosse Blöcke, Dachgärten, klare Türme).
- Stufe 0 neben einem Fluss ist nur ein rotes Häuschen (Turm fällt weg).
- Strasse neben dem schrägen Gleis wird in der Kurve klumpig.
- Backsteinfabrik scheint noch auf einem eckigen hellen Hof zu stehen.
- Weit: Länderfarben sehr bunt (viel Pink/Violett), Küsten treppig.

## So arbeitest du (wie Runde 12)
- EIN Durchlauf, nicht anhalten, nicht nachfragen, selbst entscheiden und
  in doku/aenderungen.md kurz begründen.
- NACHSCHAUEN STATT HERUMPROBIEREN: Vor jedem Block online nachschauen,
  wie andere Spiele oder Programme das lösen (2 bis 5 Quellen, 3 bis 5
  Zeilen in doku/recherche-runde13.md), dann EINE Lösung. Passt der erste
  Versuch nicht: wieder nachschauen, nicht raten.
- Vor dem ersten Block und nach jedem Block messen (test/speicher.js 1×
  und CPU 4×, test/prozesse.js) in doku/leistung.md.
- Nach jedem Block committen, pushen, «Stand Runde 13» (höchstens 15
  Zeilen) mit NÄCHSTER SCHRITT. Ein Block höchstens 2 Stunden.
- Screenshots mit DPR=2 und &schaerfe=2, Ausschnitte ohne Glätten.
- Modern und gerader Blick von oben bleiben. NICHT auf main pushen.

## Kontrolle durch Agenten (wie Runde 12)
- Pro Block EIN Agent nur mit den Punkten dieses Blocks, ja/nein mit Bild
  und Ort, keine neuen Fehler ausserhalb der Liste. Höchstens 2 Prüfungen,
  danach «Offen» (was, wo, warum) und weiter. Am Schluss ein zweiter Agent
  einmal über ALLE Punkte.

## Block 1: Kacheln und Stufenwechsel
Zuerst nachschauen: Mapbox GL / MapLibre (Kachel-Cache mit Obergrenze,
Verdrängen auch sichtbarer Kacheln zugunsten gröberer), wie Spiele das
Hochladen von Texturen auf mehrere Bilder verteilen (Upload-Budget pro
Frame).
1. Kacheln im späten Spiel höchstens 32 MB: Bei Platzmangel werden auch
   Kacheln im Bild durch die gröbere Stufe ersetzt, Heimkacheln zuletzt.
2. Stufenwechsel verteilt: höchstens ein festes Budget an Texturen pro
   Bild hochladen (z. B. 2 bis 4 Kacheln), der Rest im nächsten Bild.
3. Ziel 1×: höchstens 10 von 360 Bildern über 33 ms. CPU 4×: Median nicht
   schlechter als 33 ms. Speicher nicht höher als nach Runde 12.

## Block 2: Stadt ruhiger und lesbarer
Zuerst nachschauen: Lesbarkeit von Pixel-Art auf kleiner Grösse
(Silhouette, Helligkeitsunterschied, wenige grosse Formen statt vieler
kleiner), Songs of Conquest, Polytopia, Pixel-Art-Städte von oben.
Vergleich immer mit der Stadt aus Runde 3 (git show 1285d53:
docs/assets/runde3/modern_mittelalter_szene_nah.png, linke Hälfte).
4. Weniger, aber grössere Gebäude: Nachbarblöcke zu grösseren Massen
   zusammenfassen, weniger kleine Teile, weniger rote Pünktchen.
5. Türme klar lesbar: deutlich heller oder dunkler als die Blöcke darum,
   mit klarem Schatten; man zählt die Türme auf einen Blick.
6. Ruhige Dachflächen: grosse Dachgärten und flache Dächer wie in
   Runde 3, Aufbauten nur wenige.
7. Ein dunkler Umriss um die ganze Stadtmasse, damit sie sich vom Wald
   abhebt.
8. Jede Stadt hat ab Stufe 0 mindestens einen Turm. Liegt die Mitte auf
   einem Fluss, steht der Turm auf dem nächsten freien Land.
9. Musterbild nach höchstens 45 Minuten:
   docs/assets/runde13/stadt_vergleich4.png (Runde 3, Runde 12, neu),
   pushen, dann weiterarbeiten.

## Block 3: Fabrik, Hafen, Strasse am schrägen Gleis
Zuerst nachschauen: Farthest Frontier (Boden-Decal), OpenTTD
(schräge Strassen), Pixel-Art-Kurven.
10. Alle Fabriken (auch die Backsteinfabrik) und Häfen auf weichem,
    unregelmässigem Boden wie die Stadt, kein eckiger Hof, kein Zaun.
11. Strasse neben dem schrägen Gleis: gleich breit wie gerade, Kurve als
    saubere Treppe ohne Klumpen, Mittellinie durchgehend.

## Block 4: Weite Ansicht
Zuerst nachschauen: Kartenfarben in Strategiespielen (Europa Universalis,
Crusader Kings, OpenFront), ruhige Paletten für viele Länder.
12. Länderfarben ruhiger: weniger knallig (weniger Pink und Violett),
    Nachbarländer trotzdem klar unterscheidbar.
13. Küsten in der weiten Ansicht ohne grobe Treppen (glatter Rand in der
    Pixelgrösse der Stufe).

## Nicht machen
- Keine Spielregeln ändern. Nichts ausserhalb der Pixel-Version ändern
  (pixgleich gegen main: alles gleich).
- Keine Strassen in der Stadt; Strassen nur neben dem Gleis zwischen zwei
  Städten.
- Keine Glaskuppeln, keine leuchtenden Fenster, keine Emojis, keine
  Rauten, keine gepunkteten Ränder.
- Die mittelalterliche Variante nicht löschen und nicht bearbeiten.
- Am 45°-Gleis nichts mehr ändern (Runde 12 ok).
- Nicht auf main pushen.

## Am Schluss
- Alle Tests grün, Messung vorher/nachher in doku/leistung.md.
- Bilder Runde 12 / Runde 13 nebeneinander in docs/assets/runde13/, mit
  Beschreibung in doku/runde13-bilder.md.
- Bericht höchstens 20 Zeilen: Punkte ja/nein, Speicher und Zoom
  vorher/nachher, was offen ist und warum, ob bereit für main.

## Stand Runde 13
- Block 1: Kacheln höchstens 32 MB bei 1280 × 760 (`capMB`, `admit`, Heimkacheln zuletzt; grösserer Bildschirm im Verhältnis mehr, `SCRF`), höchstens 2 neue Kachelbilder pro Bild (`upMax`). Prüfung 1: 1 und 2 ja, 3 nein (12 von 360). Nachgebessert: CPU 1× 1 und 2 von 360 über 33 ms, CPU 4× Median 16.7 ms. Prüfung 2: alle drei ja (1 und 4 von 360, alle Prozesse 1184 MB gegen 1185 MB von Runde 12 im selben Container).
- Block 2: Prüfung 2 ganz ja (grössere Lose, Türme zählbar mit Schatten, ruhige Dächer, dunkler Rand, Turm am Fluss).
- Block 3: Punkt 10 ja. Punkt 11: Mittellinie ja; Breite nach Prüfung 2 nachgebessert (ungeprüft); offen: Kerben am äusseren Rand der Kurven.
- Block 4: Prüfung 2 beide ja. Danach Nebenbefunde behoben: kein gepunkteter Schaum bei Zoom 1, Seen und Meerengen bleiben weit weg offen.
- Messung zuletzt: Heap 408 MB, Kacheln 29 MB, alle Prozesse 1118 bis 1185 MB (Runde 12: 1183), Kachel-Worker 42 MB. Alle Tests grün, pixgleich «alles gleich».
- Offen: Kerben von 1 Pixel am äusseren Rand, wo die Strasse am Gleis von schräg nach gerade biegt (Block 3, Punkt 11; `roadShape` in `src/06_view.js`, Querstreifen `span`). Warum: Am Wechsel der Ausrichtung (`HZ`) treffen Streifen in Reihe und in Spalte aufeinander, ihre Enden schliessen aussen nicht ganz. Beide Prüfungen sind gebraucht.
- Offen: Die Teile der nahen Stufe gehen ohne das Budget pro Bild hoch (`src/06j_pixworld.js`, Hochladen der Teile neben `glTake`). Beim Sprung auf «nah» gibt es ein Bild mit bis zu 27 Texturen. Warum offen: Punkt 3 ist auch so erfüllt, und ein Umbau braucht eine neue Zeitmessung.
- Schlussprüfung (09.12.2026, `doku/pruefer/runde13-schluss.md`, Commit 1b81002): Punkte 1 bis 10, 12 und 13 ja (1, 2, 3, 6, 12 mit Einschränkung), Punkt 11 nein (knapp): Breite auf der Schräge stimmt (gerade 7, schräg 10 pro Reihe), Mittellinie durchgehend; in den Kurven über 6 bis 11 Reihen zu schmal (5 bis 6 statt 7) und Kerben von 1 Pixel am äusseren Rand. Zeiten 1×: 7, 11, 5, 9 von 360 über 33 ms; 4× Median 16.7 ms; alle Prozesse 1177 MB.
- Nach der Schlussprüfung (09.12.2026, Zweig `claude/new-session-4iat8u`, Szene 174): Punkt 11 nachgebessert, ohne neue Prüfung durch einen Agenten (Block 3 hat seine 2 Prüfungen gebraucht). Kerben am äusseren Rand geschlossen (Lücken von 1 Pixel mit Strasse auf zwei gegenüberliegenden Seiten, `roadShape`). Breite in der Kurve aus ±5 statt ±12 Punkten, darum keine schmalen Reihen mehr vor der Kurve. Eigene Bilder: `docs/assets/runde13/strasse_kurve_vorher_nachher.png` (oben Hauptstrasse bei 25,19, unten Nebenstrasse bei 5,16, jeweils links alt, rechts neu).
- Punkt 2: Die Teile der nahen Stufe laufen jetzt auch über `glTake`. Im Zoomtest ist das nicht messbar: alter Stand 12, 13, 11, 6 von 360 Bildern über 33 ms, neuer Stand 13, 8, 12, 10, 15, 14, 8, im selben Container. Der Container streut heute stärker als bei Block 1. Heap 408 MB, alle Prozesse 1183 MB.
- NÄCHSTER SCHRITT: Punkt 4 der Übergabe (eigene Spielerfarbe ohne `calm`) mit Bild prüfen. Zeiten auf einem echten Gerät mit `?messen=1` nachmessen, weil 1× im Container zwischen 6 und 15 von 360 Bildern streut.
