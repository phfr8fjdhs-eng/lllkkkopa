# Plan: Sachen für später (Stand 15.12.2026)

Inhalt: Punkt 1 Links zu Discord, YouTube, Instagram, TikTok; Punkt 2 Seite für Modding; Phase 2 genauere Version auf Steam.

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
