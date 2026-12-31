# Plan: Sachen für später (Stand 16.12.2026)

Inhalt: Punkt 1 Links zu Discord, YouTube, Instagram, TikTok; Punkt 2 Seite für Modding; Punkt 3 eroberte Städte sehen kaputt aus; Punkt 4 Züge überarbeiten; Punkt 5 Flackern beim Zoomen; Punkt 6 Nebel bei Schienen, Flugplätzen und Flügen; Punkt 7 Spione finden Atomsilos, Atombomben über eine Kernfabrik; Punkt 8 Boss, der reden kann; Phase 2 genauere Version auf Steam.

Sammlung von Wünschen von Blackout, die noch nicht gebaut sind. Neue Punkte kommen unten dazu. Ist ein Punkt gebaut, wird er hier abgehakt und in `doku/aenderungen.md` beschrieben.

## 1. Links zu Discord, YouTube, Instagram und TikTok (noch nicht gebaut)
Wunsch von Blackout (15.12.2026): «ein Link für Discord und YouTube und Instagram und TikTok».

**Wo die Links hinkommen**
- **Startbildschirm:** eine Reihe mit vier kleinen Knöpfen (Bild und Name) unten, über der Quellenangabe der Kartendaten. Die Quellenangabe muss bleiben (`doku/erde.md`).
- **Menü im Spiel** (Knopf ☰ oben rechts): ein Eintrag «Community» mit denselben vier Links.
- **Endfenster** nach einem Sieg oder einer Niederlage: ein Knopf «Discord beitreten». Nach einer Runde hat man am ehesten Lust, mitzureden.

**Wie**
- Alle vier Adressen an einer Stelle im Code, zum Beispiel `G.LINKS = { discord, youtube, instagram, tiktok }` in einer Datei für die Seite (`PAGE` in `tools/build.py`). Ein leerer Eintrag zeigt keinen Knopf. So kann man einen Link später nachtragen, ohne etwas anderes anzufassen.
- Jeder Link öffnet in einem neuen Tab (`target="_blank" rel="noopener"`). Das Spiel läuft im alten Tab weiter.
- Bilder: kleine Pixel-Symbole im Stil des Spiels (`doku/stil.md`), keine kopierten Firmenlogos in Originalgrösse. Die Namen stehen als Text daneben.
- Gilt für alle Versionen (klassisch, Rohstoffe, Pixel), weil es nur die Seite betrifft und nicht die Simulation (`det.js` bleibt gleich).
- Auf dem Handy: Knöpfe gross genug zum Tippen (mindestens 44 Pixel).
- Szene in «Änderungen» und Eintrag in `doku/aenderungen.md`, wenn gebaut.

**Offen (braucht Blackout)**
- Die vier Adressen: Discord-Einladungslink, YouTube-Kanal, Instagram- und TikTok-Konto. Gibt es die Konten schon?
- Soll der Discord-Link auch in der Mehrspieler-Lobby stehen (Mitspieler finden)?

## 2. Seite für Modding: eigene Karte und eigene Waffen (noch nicht gebaut)
Wunsch von Blackout (15.12.2026): «danach gibt es eine Seite für Modding und Erstellen von einer eigenen Map und Waffen».

**Eigene Seite** `docs/modding.html` (eigener Build wie `pixel.html`), erreichbar vom Startbildschirm («Modding»). Zwei Teile:

**a) Karten-Editor**
- Malen mit Pinsel: Land, Wasser, Berg, Wald, Wüste, Schnee (dieselben Geländearten wie `G.TERRAIN` und das Klima der Karte). Pinselgrösse, Füllen, Rückgängig.
- Startpunkte der Spieler setzen (2 bis 8), dazu Namen und Farben der Nationen.
- Grösse wählen (klein, mittel, gross). Die Grösse ist begrenzt, damit das Spiel auf dem Handy flüssig bleibt.
- Speichern als Datei (`.json`) und als kurzer Code zum Teilen. Laden im Startbildschirm unter «Eigene Karte».
- Probespielen direkt aus dem Editor gegen Bots.

**b) Waffen-Editor**
- Eine Waffe ist eine Zeile mit Zahlen: Name, Preis, Bauzeit, Reichweite, Schaden (Radius), Flugzeit, ob die Flugabwehr sie abfangen kann. Dazu ein Bild aus einer Auswahl im Pixel-Stil.
- Neue Waffen bauen auf einer bestehenden auf (Atombombe, Wasserstoffbombe, Rakete). So bleibt die Logik dieselbe, nur die Zahlen ändern.
- Grenzen für jede Zahl, damit keine Waffe das Spiel kaputt macht (zum Beispiel ein Radius über die ganze Karte).

**Wichtig**
- **Gleichlauf:** Im Mehrspieler müssen alle dieselbe Karte und dieselben Waffen haben. Darum bekommt jeder Mod eine Prüfsumme. Wer beitritt, lädt den Mod vom Gastgeber; passt die Prüfsumme nicht, startet das Spiel nicht. `det.js` muss mit Mod gleich bleiben.
- **Spiele um Geld:** Eigene Karten und Waffen nur in freien Spielen, nie in den 1-gegen-1-Duellen mit Startgeld. Dort gelten immer die offiziellen Regeln, sonst wäre es nicht fair.
- Ein Mod ist nur Daten (Zahlen und Karte), kein eigener Code. So kann niemand über einen Mod Schadcode verteilen.
- Später möglich: eine Liste mit Mods von anderen Spielern (braucht einen Server).

**Offen (braucht Blackout)**
- Zuerst nur den Karten-Editor bauen, und die Waffen später?
- Sollen auch Gebäude (Preis, Stufen) und Einheiten änderbar sein, oder nur Waffen?

## 3. Eroberte Städte sehen kaputt aus (noch nicht gebaut)
Wunsch von Blackout (16.12.2026): Wenn man eine Stadt erobert, sieht sie danach kaputt aus, im Pixel-Stil. Nur Pixel-Version, nur Anzeige.

**Heute:** Eine eroberte Stadt gilt im Langen Spiel als besetzt (`u.taken`, `G.LANG.occTicks` = 2 Minuten). Man sieht das nur daran, dass sie grau ist und einen Balken hat. Ein Bild «beschädigt» (verkohlte Stellen, Rauch) gibt es schon: `damaged` in `src/06d_pixart.js`.

**Vorschlag**
- Direkt nach der Eroberung: verkohlte Häuser, fehlende Dächer, Rauch. Das Stadtbild der Stufe bleibt gleich, damit man das Level weiter erkennt.
- Während der 2 Minuten repariert sich die Stadt in 2 bis 3 sichtbaren Schritten. Ist der Balken voll, sieht sie wieder normal aus.
- Weit weg ein kleines Zeichen für «kaputt» statt Rauch. Rauch nur ganz nah (Speicher, Handy).
- Bilder erst bauen, wenn eine kaputte Stadt zu sehen ist. Speicher vorher und nachher messen.
- Im Nebel bleibt auch eine kaputte Stadt versteckt.

**Offen (braucht Blackout)**
- Nur Städte, oder auch Fabriken und Häfen?
- Nur Aussehen, oder soll die Stadt auch eine Stufe verlieren? Vorschlag: nur Aussehen.

## 4. Züge anschauen und überarbeiten (noch nicht gebaut)
Wunsch von Blackout (16.12.2026): «die Züge müssen bearbeitet werden, angeschaut werden».

- Zuerst anschauen, dann ändern: Bilder und kurze Filme auf jeder Zoomstufe (Fahrt, Kurve, Brücke, Bahnhof, Wenden), daraus eine feste Liste der Fehler. Blackout wählt aus, was gemacht wird.
- Dann die Liste abarbeiten, ohne endlose Prüfrunden (höchstens 2 Kontrollen, Rest notieren).
- Frühere Entscheide gelten weiter: ein Bahnhof pro Stadt, ein Gleis, einfache schmale Gleise (gerade, 45°, 90°).

**Offen (braucht Blackout)**
- Was stört am meisten: Aussehen, Grösse, Tempo, Halt am Bahnhof oder der Weg der Gleise? Ein Bildschirmfoto hilft.

## 5. Flackern beim Rein- und Rauszoomen (behoben am 16.12.2026, Szene 221, Einzelheiten in `aenderungen.md`)
Meldung von Blackout (16.12.2026): Beim Rein- und Rauszoomen flackern Dörfer, Fabriken, Boote und so weiter.

**Verdacht aus dem Code, noch nicht nachgestellt**
- Beim Wechsel vom Zeichen zum Modell (`lodStep`, `drawStructures` in `src/06_view.js`, `G.PIXLOD`) wird das eine durchsichtig, während das andere erscheint. In der Mitte sind beide halb durchsichtig, das Gebäude wird also kurz blasser.
- Neue Bilder haben ein Zeitbudget pro Bild (`buildMs`). Ist ein Modell noch nicht fertig, könnte es kurz fehlen.
- Boden und Gebäude wechseln die Stufe vielleicht nicht im selben Moment.

**Wie**
1. Nachstellen: langsam und schnell zoomen, Bild für Bild aufnehmen, am Computer und mit Handy-Einstellung. Messen, wie oft ein Gebäude oder Schiff blasser wird oder fehlt.
2. Regel: Das alte Bild bleibt voll stehen, bis das neue fertig ist, dann blendet das neue darüber. Nie beide gleichzeitig durchsichtig.
3. Gleich für Dörfer, Städte, Fabriken, Häfen, Schiffe, Boote, Züge und Flugzeuge.

Nachtrag 17.12.2026: «die Städte vibrieren wieder» war etwas anderes, die Gebäude rutschten beim Gleiten des Zooms gegen die Landschaft (Szene 238, `aenderungen.md`).

**Fertig, wenn:** in der Aufnahme auf keinem Bild etwas fehlt oder blasser wird, und das Zoomen nicht langsamer ist als vorher (`test/zoom_schnell.js`, `test/zoomladen.js`).

## 6. Nebel: Schienen, Flugplätze und Flüge (noch nicht gebaut)
Wunsch von Blackout (16.12.2026). Nur Pixel-Version, nur Anzeige (`det.js` bleibt gleich).

**a) Schienen: zuerst Nebel aufdecken oder direkt verbinden?**
- **Heute:** Das Spiel verbindet schon direkt, der Nebel spielt keine Rolle. Eine Fabrik schliesst eigene Stationen und die von Verbündeten in Reichweite an (`src/04b_rail.js`). Das eigene Land liegt nie im Nebel.
- **Empfehlung: so lassen.** Müsste man zuerst aufdecken, wären Fabriken am Anfang schwächer, und neue Verbündete könnte man erst später anschliessen. Dazu müsste der Nebel in die Simulation, heute ist er nur Anzeige.
- Fremde Schienen bleiben im Nebel versteckt, sonst verraten sie die Städte.

**Entscheid von Blackout (16.12.2026):** Städte und Fabriken bleiben im Nebel versteckt (wie seit dem 15.12.2026, Häfen ebenso). Von den Gebäuden werden nur die Flugplätze immer sichtbar.

**b) Flugplätze immer sichtbar**
- Wo ein Flugplatz gebaut wird, wissen alle, auch im Nebel (heute versteckt, `fogHides`). Er erscheint schon, während er gebaut wird.
- Sichtbar sind Ort und Besitzer. Stufe und Flugzeuge darauf sieht man erst ohne Nebel.
- Folge: Man kann Flugplätze im Nebel gezielt bombardieren.

**c) Transportflüge immer sichtbar**
- Frachtflugzeuge (`UT.CARGO`) sieht man immer, auch im Nebel, mit der Richtung, in die sie fliegen. Das ändert den Entscheid vom 15.12.2026 (dort wurden sie versteckt).
- Das genaue Ziel wird nicht angezeigt, auch nicht beim Antippen. Landet ein Flugzeug im Nebel bei einer versteckten Stadt, blendet es vorher aus, sonst verrät es die Stadt.

**Offen (braucht Blackout)**
- Gilt «Flüge immer sichtbar» auch für Bomber, Jäger und Aufklärer? Vorschlag: nein, sonst bringen Radar und Tarnbomber kaum noch etwas.

## 7. Spione finden Atomsilos, Atombomben über eine Kernfabrik (nur Idee, noch nicht gebaut)
Idee von Blackout (28.12.2026). Nur für das Spiel, wie es heute ist (Pixel-Version, «Rework»).

**a) Spion findet die Atomsilos**
- Man schickt einen Spion in ein Land und weiss danach **ungefähr**, wo dessen Atomsilos stehen.
- **Heute:** Es gibt schon einen Spion (`sendSpy` in `src/04c_lang.js`). Er kostet 10 Mio, bleibt 5 Minuten und zeigt Truppen, Dichte und alle Gebäude, also auch die Silos genau.
- **Vorschlag:** Den Spion behalten, aber bei Silos nur einen Kreis zeigen, in dem sie stehen. Genau sieht man sie erst mit einem Aufklärer oder einem zweiten Spion.

**b) Atombomben früher, aber mit Kernfabrik**
- Atombomben kann man schon **ab Minute 30** erforschen.
- Dafür braucht man zuerst eine **Kernfabrik** (Kernreaktor). Erst wenn sie steht, kann man Atomsilos bauen.
- **Heute:** Atombomben brauchen nur Forschung, ein Silo und 2 Mrd Gold. Eine Uhr gibt es dafür nicht.
- **Einfachere Variante, auch von Blackout:** Kein neues Gebäude, weil das Raketensilo eigentlich schon so etwas wie das Atomkraftwerk ist. Zum Beispiel könnte man ein Silo zum Atomsilo ausbauen.
- «Kernkraftwerk» gibt es schon als Investition (Linie Energie, 4 Mrd, `src/04i_invest.js`). Die Kernfabrik braucht darum einen anderen Namen oder hängt daran.

**Offen**
- Eigenes Gebäude «Kernfabrik» oder das Silo ausbauen?
- «Ab Minute 30» wäre eine Zeitsperre. Lenno hat am 26.12.2026 alle entfernt (`welt.md`, «Keine Zeitsperren»), das muss man absprechen.
- Sieht man die Kernfabrik eines Gegners, damit man sie rechtzeitig bombardieren kann?

## 8. Boss, der reden kann (nur Idee, noch nicht gebaut)
Idee von Blackout (31.12.2026): Falls es im Spiel einmal einen Boss gibt, der reden kann, dieses Video als Vorbild nehmen.

**Vorbild:** https://www.instagram.com/reel/Dep9XlXtCbg/ (22 Sekunden, Englisch, vom Synchronsprecher-Konto «Frankie Drummond-Lowery»). Eine Person spricht am Mikrofon einen Bösewicht, der zu «Optimus» redet (wohl Transformers).

**Was gesagt wird** (automatisch abgeschrieben, falls das Video einmal weg ist):
- «You cannot save yourself from me.» (Du kannst dich nicht vor mir retten.)
- «I am as inevitable as destiny.» (Ich bin so unausweichlich wie das Schicksal.)
- «Your minions may think they are wearing me down, Optimus, but with every attack, they are feeding me.» (Deine Diener glauben vielleicht, sie zermürben mich, aber mit jedem Angriff füttern sie mich.)

**Wichtig:** Nur als Vorbild. Die Aufnahme und die Sätze nicht ins Spiel übernehmen, sie gehören anderen. Für das Spiel eigene Sätze und eine eigene Stimme, oder die Person im Video anfragen.

## Phase 2: genauere Version auf Steam (noch nicht gebaut, nach Phase 1)
Wunsch von Blackout (15.12.2026): «Phase zwei: das Game ist komplett genauer und braucht mehr Speicher, das laden wir auf Steam rauf. Die Map wird genauer und wird schon vorher runtergeladen, und somit alles auch, und alles ist dort 100 Prozent flüssiger.»

**Stand 15.12.2026:** Das fertige Spiel wird automatisch ins öffentliche Repo `phfr8fjdhs-eng/grenzland` kopiert (`.github/workflows/veroeffentlichen.yml`) und dort gespielt: https://phfr8fjdhs-eng.github.io/grenzland/pixel.html. Die Windows-Version (`app/`, Electron) liegt dort unter «Releases». Beides braucht das Secret `GRENZLAND_TOKEN` in diesem Repo. Danach kann `lllkkkopa` privat werden.

**Phase 1** ist das heutige Spiel im Browser. Es bleibt leicht (wenig Speicher, auch auf dem Handy) und läuft weiter. **Phase 2** ist eine eigene, schwerere Version für den PC, die man über Steam installiert.

**Was in Phase 2 anders ist**
- **Genauere Karte:** mehr Felder (zum Beispiel die Erde in doppelter oder vierfacher Auflösung), mehr Höhenstufen, Flüsse und Küsten feiner.
- **Alles vorher heruntergeladen:** Karte, Landschaft im Pixel-Stil, Gebäude und Töne kommen fertig mit der Installation. Im Spiel wird nichts mehr erzeugt oder nachgeladen. Darum gibt es kein Warten und kein Ruckeln beim Zoomen.
- **Mehr Speicher und mehr Kerne:** Die Steam-Version darf zum Beispiel 4 bis 8 GB Arbeitsspeicher nutzen und mehrere Prozessorkerne gleichzeitig (mehrere Worker). Die Grafik läuft ganz auf der Grafikkarte.
- **Derselbe Code:** Die Steam-Version ist dasselbe Spiel, nur mit genaueren Daten. Es wird als Programm für Windows verpackt (mit Electron oder Tauri), dazu kommt die Anbindung an Steam. So muss man nicht zwei Spiele pflegen.

**Was Steam dazu bringt**
- Freunde einladen und Mehrspieler über Steam.
- Erfolge (Achievements) und Ranglisten.
- **Steam Workshop für Mods:** Die eigenen Karten und Waffen aus Punkt 2 kann man dort teilen und herunterladen.
- Spielstände in der Cloud.

**Wichtig: Spiele um Geld**
- Steam ist bei echtem Geld sehr streng. Spiele mit Kryptowährung oder NFTs sind verboten, weil Dinge darin echten Geldwert haben. Dazu darf kein Inhalt gegen die Regeln der Zahlungsanbieter verstossen.
- Darum vorher bei Valve nachfragen. Bis dahin gilt: Die Steam-Version hat **keine Duelle um echtes Geld**. Die Duelle mit Startgeld bleiben auf der eigenen Webseite.

**Mehrspieler zwischen Browser und Steam**
- Nur möglich, wenn beide dieselbe Karte und dieselben Regeln haben (Gleichlauf, `det.js`). Mit der genaueren Karte spielen Steam-Spieler darum unter sich. Auf den normalen Karten könnten beide zusammen spielen.

**Ablauf (grob)**
1. Phase 1 im Browser fertig und gut getestet (Playtest-Plan, Stadt, Grafik).
2. Spiel als Windows-Programm verpacken, ohne Steam. Messen, wie viel schneller es ist.
3. Genauere Karte und vorher berechnete Landschaft erzeugen (Werkzeuge in `tools/`).
4. Steam-Konto für Entwickler (Steamworks), Shop-Seite, Anbindung (Freunde, Erfolge, Workshop).
5. Testen mit ein paar Leuten (Steam Playtest), dann veröffentlichen.

**Offen (braucht Blackout)**
- Nur Windows oder auch Mac und Linux?
- Kostet das Spiel auf Steam etwas, oder ist es gratis?
- Wann soll Phase 2 starten: nach welchem Punkt von Phase 1?

## Startnachricht Punkt 1 (zum Kopieren, wenn die Adressen feststehen)
```
Lies CLAUDE.md und doku/plan-zukunft.md, Punkt 1. Bau die Links zu Discord, YouTube, Instagram und TikTok: Startbildschirm, Menü «Community», Knopf im Endfenster. Alle Adressen in G.LINKS, leerer Eintrag = kein Knopf. Neue Tabs, Pixel-Symbole, gross genug fürs Handy. Adressen: Discord <...>, YouTube <...>, Instagram <...>, TikTok <...>. Szene, Doku, Tests. Nicht auf main ohne mein OK.
```

## Startnachricht Punkt 2 (zum Kopieren)
```
Lies CLAUDE.md und doku/plan-zukunft.md, Punkt 2. Bau zuerst den Karten-Editor auf einer eigenen Seite docs/modding.html: Gelände malen, Startpunkte setzen, Grösse begrenzt, speichern als .json und Code, im Startbildschirm unter «Eigene Karte» laden, Probespielen gegen Bots. Ein Mod ist nur Daten, mit Prüfsumme für den Mehrspieler; nie in Spielen um Geld. det.js muss gleich bleiben. Szene, Doku, Tests. Nicht auf main ohne mein OK.
```

## Startnachricht Punkt 3 bis 6 (zum Kopieren)
```
Lies CLAUDE.md und doku/plan-zukunft.md, Punkt 3 bis 6. Nur Pixel-Version. Reihenfolge: zuerst Punkt 5 (Flackern beim Zoomen: nachstellen, messen, beheben), dann Punkt 6 (Flugplätze und Transportflüge im Nebel sichtbar, Schienen bleiben wie heute), dann Punkt 3 (eroberte Städte kaputt), zuletzt Punkt 4 (Züge: erst Bilder und Fehlerliste zeigen, dann auf meine Auswahl warten). Offene Fragen: den Vorschlag im Plan nehmen. det.js muss gleich bleiben. Pro Punkt ein Commit, Szene, Doku, Tests, Bilder. Nicht auf main ohne mein OK.
```
