# Plan 5: Leistung und Tiefe, das Lange Spiel rechnet in Zellen

Ausführliche Fassung vom 16.12.2026. Besprochen mit Lenno vom 14. bis 16.12.2026. Diese Datei ist für **Menschen und für Claude-Sitzungen** geschrieben: Wer daran arbeitet, liest sie ganz, bevor er etwas tut.

**Status: Entwurf.** Lenno hat zugestimmt. Blackout und Schwanasa haben noch nicht zugestimmt. Bis dahin wird nichts davon auf `main` gebaut. Ausgenommen sind Messungen, die nichts am Spiel ändern. Der Plan steht in der Reihe von Plan 1 bis 4 (`plan-1-bedienung.md` bis `plan-4-wirtschaft.md`). Allgemeine Regeln: `CLAUDE.md`.

---

## 0. Kurz, für Eilige

- **Was:** Das Lange Spiel (und die Pixel-Version, die zur Hauptansicht wird) rechnet nicht mehr Feld für Feld, sondern in **Zellen von 4 × 4 Feldern**. Gelände bleibt spielbar über ein **Tempo pro Richtung** für jede Zelle. Danach wird die Pixel-Version auf die Grafikkarte umgebaut. Erst dann kommt neue Tiefe für Runden von etwa 90 Minuten im Mehrspieler.
- **Warum:** Die Rechnung pro Tick sinkt grob um das 3- bis 5-Fache, die Nachrichten vom Worker zur Seite ebenfalls. Platz entsteht für grosse Karten, viele Spieler und Mehrspieler.
- **Fokus ist die Pixel-Version** (Entscheid Lenno, 16.12.2026). Alles in diesem Plan (Zellen 4 × 4, Tempo pro Richtung, neue Grenzen, Bau-Abstand, Inseln) gilt für **beide**: die Pixel-Version und das normale Lange Spiel. Jeder Schritt wird **zuerst in der Pixel-Version** geprüft und gemessen, dann im normalen Langen Spiel. Ein Schritt ist erst fertig, wenn er in beiden läuft.
- **Wie wir sicher bleiben:** Jeder Schritt liegt hinter einem Schalter. Ohne Schalter bleibt das Spiel **bitgenau** wie vorher (Prüfsumme). Ein Schritt nach dem anderen, jeder mit Tests und einem «Fertig, wenn».
- **Wie wir uns nicht in die Quere kommen:** Es gibt eine Tafel `doku/plan-5-stand.md` (Abschnitt 3). Jeder trägt dort ein, woran er arbeitet, **bevor** er anfängt. Jede Claude-Sitzung liest die Tafel am Anfang und vor jedem Push.

---

## 1. Ziel und Rahmen

- Das Lange Spiel wird ein tiefes Strategiespiel über die ganze Welt: **etwa 90 Minuten pro Runde, vor allem im Mehrspieler**, Planung statt Klicken. Es liegt zwischen OpenFront (zu arcadig) und Hearts of Iron (zu tief).
- **Die Pixel-Version wird die Hauptansicht** (`build/pixel.html`, `G.VARIANT === 'pixel'`).
- **Die Rechenlast bleibt gleich oder sinkt.** Jede Änderung muss messbar Vorteile bringen («Erst messen, dann ändern», `CLAUDE.md`).
- **Speicher darf gross sein:** Windows-App, später Steam. Das Handy im Browser muss die lange Version nicht können. Das klassische Spiel bleibt fürs Handy.
- **Gelände muss spielbar bleiben:** gezielt durch einen Pass, langsam durch Wald, Wüste, Sumpf, Gebirge, Flüsse als Hindernis.
- Die 90 Minuten ersetzen die 60 Minuten aus `langes-spiel.md` erst mit Phase 3 und mit Blackouts Zustimmung.
- **Unverändert bleiben:** das klassische Spiel, die Version «Rohstoffe» und der Feldzug. Sie rechnen weiter Feld für Feld. `node test/pixgleich.js` und die Prüfsummen müssen für sie gleich bleiben.

---

## 2. Ausgangslage (gemessen, nicht geschätzt)

| Was | Wert | Quelle |
| --- | --- | --- |
| Tick Langes Spiel, Erde, mit Bots | 10 bis 16 ms | `test/phasen.js`, `doku/leistung.md` |
| Tick mit Zellen nur im Angriff (Prototyp) | 16.1 → 9.6 ms | `doku/aenderungen.md` |
| Nachricht Worker → Seite | 39 bis 138 kB pro Tick | `test/skala.js`, `doku/leistung.md` |
| Pixel-Version, Speicher aller Prozesse | etwa 1.1 bis 1.2 GB | `doku/uebergabe.md`, Runde 13 |
| Prototyp Stücke 4 × 4: Tempo auf freiem Land | rund 50 % schneller als Feld für Feld (15.7 gegen 10.5 Felder/Tick) | Branch `claude/affectionate-hopper-ihsw2r` |
| dito gegen einen Spieler | rund 10 % schneller (36.3 gegen 32.6) | dito |
| dito: Schübe bei kleiner Front | 16 Felder alle 2 bis 4 Ticks, 39 leere Ticks von 200 | dito |

**Erste Messung mit echter Grafikkarte** (16.12.2026, Lennos PC: RTX 3070 Ti, Chrome, 1600 × 900, Erde, `main` 76de60b, Worker an):

| Szene | Bilder/s ruhig | Bilder/s beim Schwenken | Abstand 95 % / 99 % beim Schwenken | Heap |
| --- | --- | --- | --- | --- |
| Klassisch | 180 (Grenze des Bildschirms) | 179 | 5.7 / 5.8 ms | 240 MB |
| Langes Spiel | 180 | 155 | 12.1 / 20.7 ms | 364 MB |
| Pixel-Version | 180 | 172 | 5.7 / 11.2 ms (längstes 28 ms) | 259 MB, Kacheln 86 MB |

Alle Szenen nach etwa 55 s Spielzeit, Zoom 6, eigenes Land noch klein (31 Felder in der Pixel-Szene). Kein Bild über 33 ms.

**Spätes Spiel, Pixel-Version** (16.12.2026, derselbe PC, Erde, Spieler in Mitteleuropa, zwischen den Messpunkten auf 4× vorgespult, gemessen auf 1×; je 6 s ruhig und 6 s schwenken; ein Lauf, ein Startwert):

| Spielminute | Vorspulen 4×: Ticks/s | weit (Zoom 1.5) | Spiel (Zoom 6) | nah (Zoom 18) | schnell zoomen 1 ↔ 20 | Bilder über 33 ms | Heap / Kacheln |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 5 | 40 (voll) | 180 Bilder/s, 99 % unter 5.8 ms | 180 | 180 | 180 | 0 | 250–275 / 70–89 MB |
| 15 | 40 (voll), ein Hänger 322 ms | 178 | 176–179, längstes 50 ms | 178 | 179 | 4 (beim Schwenken, Zoom 6) | 257–285 / 82–90 MB |
| 30 | 40 (voll) | **81** | **81** | **81** | **82** | 0, aber jedes Bild 12 bis 21 ms | 252–280 / 81–90 MB |

Was das heisst:
- **Die Rechnung kommt mit:** Auch bei Minute 30 schafft der Worker auf 4× 40 Ticks pro Sekunde, also unter 25 ms pro Tick. Auf diesem PC ist die Simulation nicht der Engpass.
- **Ab Minute 30 sinken die Bilder auf 81 pro Sekunde, auf jeder Zoomstufe gleich**, ob ruhig oder beim Schwenken. Vorsicht beim Lesen: Der Bildschirm läuft mit 180 Hz (ein Takt alle 5.6 ms), die Abstände sind genau 2 und knapp 4 Takte (11.6 und 20.6 ms). Ein Bild braucht also nur **knapp mehr als 5.6 ms** und verpasst den Takt. Die echte Arbeit pro Bild ist geschätzt von unter 5.6 auf 6 bis 10 ms gestiegen, nicht auf 12 bis 21 ms. Weil es nicht vom Zoom abhängt, kommt es nicht von der Landschaft.
- **Wahrscheinliche Ursache, nicht bestätigt:** Der Spieler blieb klein (31 Felder). Im Nachlauf im Container (17.12.) wurde er zwischen Minute 15 und 30 erobert, und das Fenster «Niederlage» ging auf. Liegt das Fenster über dem Spiel, rechnet der Browser bei jedem Bild die Unschärfe (`backdrop-filter: blur(8px)` an `.panel`) über die ganze Karte neu. Dazu kommt, dass ein Besiegter ohne Nebel alles sieht, mehr Namen und Einheiten. Vermutlich hat die Messung bei Minute 30 also das Spiel **nach der Niederlage** gemessen. Im Container lässt sich das nicht prüfen (dort ist die Bildrate auf 60 begrenzt, kein Unterschied sichtbar). Nachmessen auf Lennos PC: festhalten, ob der Spieler lebt und ob ein Fenster offen ist; den Spieler mit «Unendlich Truppen» am Leben halten; ein Chrome-Profil mit echter Grafikkarte.
- JavaScript pro Sekunde bei Minute 15 (Container-Profil, ohne Grafikkarte, nur als Richtung): Spiegel anwenden (`WorkerHost.onmessage`, `In.patch`, `In.apply`) zusammen etwa 25 ms/s, `View.draw` 7.5, Namen (`drawNames`, `placeName`) etwa 12, Gebäude 4.6, Schienen 3.6. Nichts davon ist allein gross. Spielstand: 231 Spieler leben, 1689 Einheiten.
- Bei Minute 30 beginnt im Langen Spiel die Zeit der Atomwaffen; ob das den Sprung auslöst, ist offen.
- Speicher bleibt ruhig (Heap um 270 MB, Kacheln um 90 MB).
- **Nicht gemessen:** grosses eigenes Land (der Spieler blieb klein), der Spielstand zu den Messpunkten (Spieler, Einheiten), mehrere Startwerte, ein schwächeres Gerät.
- **Nächster Schritt (0.3):** Chrome-Profil bei Minute 30, um die 12 bis 21 ms pro Bild einer Funktion zuzuordnen. Das ist wahrscheinlich ein schneller Gewinn, unabhängig von den Zellen.

**Folgerung bis jetzt:** Am Anfang einer Runde läuft auf diesem PC alles flüssig, auch die Pixel-Version. Die Ruckler, die Lenno spürt, kommen also eher später: im späten Spiel mit vielen Städten, Fronten und Einheiten, beim Zoomen (neue Kacheln) oder auf schwächeren Geräten. Das muss Schritt 0.3 als Nächstes messen: Pixel nach 5, 15 und 30 Minuten, alle Zoomstufen, grosses eigenes Land, dazu die Tick-Zeit. `G.tickMs` gibt es auf `main` nicht; dafür `?mess=1` oder `phasen.js`.

---

## 3. Zusammenarbeit: wer macht was (bitte genau so)

Es arbeiten mehrere Menschen mit je eigenen Claude-Sitzungen gleichzeitig. Bisher gab es dabei Zusammenstösse: dieselbe Szenennummer zweimal (190), Konflikte in `tickAttack` und Zweige, die 115 Commits hinter `main` lagen. Dagegen hilft die **Tafel**.

### 3.0 Wer macht was (festgelegt 17.12.2026)
| Wer | Teil | Dateien | Branches |
| --- | --- | --- | --- |
| **Lenno** (mit seiner Claude-Sitzung) | Phase 0.2 (Budget-Test), dann **Phase 1** (Rechnen in Zellen, Schritte 1.0 bis 1.7) | `src/01*`, `src/03*`, `src/04*`, `src/05*`, `test/` | `plan5/0-2-…`, `plan5/1-…` |
| **Kollege** (mit seiner Claude-Sitzung) | **Phase 2** (Pixel-Version auf der Grafikkarte, Schritte 2.1 bis 2.4) | `src/06*` der Pixel-Version (`PIX_PAGE` in `tools/build.py`) | `plan5/2-…` |

- Beide arbeiten **gleichzeitig**, aber nie in denselben Dateien. Wer doch in eine Datei des anderen muss, fragt zuerst.
- **Treffpunkte:** Schritt 1.5 (die Pixel-Überlagerung liest Zellen) und Schritt 2.3 (Besitz pro Zelle als Textur). Dort wird nur einer bauen. Wer, wird in der Tafel abgesprochen, bevor einer der beiden Schritte beginnt. Vorschlag: 1.5 macht Lenno, 2.3 der Kollege, auf der Grundlage von 1.2.
- Phase 2 braucht zum Messen einen PC mit echter Grafikkarte. Hat der Kollege keinen, tauschen die beiden die Teile.
- Kurz im Chat sagen: «Ich fange Schritt X an» und «Schritt X ist gepusht». Die Tafel bleibt trotzdem die Quelle.

### 3.1 Die Tafel `doku/plan-5-stand.md`
Eine einzige kurze Datei auf `main`. Sie enthält:

1. **Tabelle der Schritte:**

| Schritt | Status | Wer (Mensch / Sitzung) | Branch | Gesperrte Stellen | Seit | Notiz |
| --- | --- | --- | --- | --- | --- | --- |
| 0.2 | in Arbeit | Lenno / Sitzung vom 17.12. | `plan5/0-2-budget` | nur neue Datei `test/budget.js` | 17.12. | erste Zahlen da |

   Status ist genau eines von: `frei`, `reserviert`, `in Arbeit`, `zur Prüfung`, `auf main`, `gestoppt`.
2. **Reservierte Szenennummern:** Plan 5 nimmt die Nummern **300 bis 329**. Jede Nummer wird in der Tafel eingetragen, bevor sie benutzt wird. So gibt es keinen Zusammenstoss mit den laufenden Szenen der anderen Pläne (heute bis 233).
3. **Gesperrte Stellen:** welche Funktionen oder Dateien gerade jemand umbaut (siehe 3.4).
4. **Letzte Messwerte** («vorher» und «nachher» je Schritt, kurz).

Für die Tafel gilt eine **Ausnahme**: Commits, die **nur** `doku/plan-5-stand.md` ändern, dürfen ohne OK direkt auf `main`. Schwanasa muss dem einmal zustimmen. Bis dahin liegt die Tafel auf dem Branch `plan5/tafel`, und alle pushen dorthin.

### 3.2 Ablauf für jede Claude-Sitzung (Checkliste)
**Am Anfang:**
1. `git fetch origin main` und `CLAUDE.md` lesen, dann diese Datei ganz, dann die Tafel.
2. Einen Schritt wählen, der `frei` ist und dessen Voraussetzungen (Abschnitt 4) `auf main` sind. Gibt es keinen, nichts anfangen, sondern den Menschen fragen.
3. **Reservieren:** In der Tafel Status `reserviert`, Name, Branch, gesperrte Stellen und Datum eintragen. Den Commit `Tafel: Schritt X reserviert (Name)` sofort pushen. Wird der Push abgelehnt: `git fetch`, Tafel neu lesen. Hat jemand anders den Schritt schon, einen anderen wählen.
4. Den Branch **vom aktuellen `main`** anlegen: `plan5/<schritt>-<wort>`, zum Beispiel `plan5/1-1-zellschicht`. Ein Schritt pro Branch.

**Während der Arbeit:**
5. Mindestens einmal am Tag `main` in den Branch holen (`git merge origin/main`). Konflikte sofort lösen, nicht sammeln.
6. Nichts anfassen, was in der Tafel ein anderer gesperrt hat. Ist es nötig: anhalten und die Menschen fragen.
7. Am Ende jeder Sitzung, auch unfertig: Notiz in der Tafel («was geht, was fehlt, wo weitermachen») und pushen.

**Vor dem Zusammenführen nach `main`:**
8. Alle Tests aus Abschnitt 6 laufen lassen, die Prüfsumme vergleichen und die Ergebnisse in die Notiz schreiben.
9. Tafel auf `zur Prüfung` setzen und Schwanasa um ein OK bitten (Regel aus Plan 1).
10. Nach dem Zusammenführen: Tafel auf `auf main`, Sperren löschen, Messwerte eintragen.

### 3.3 Zwischen den Menschen
- Wer einen Schritt nach `main` bringt, sagt es den anderen kurz (Chat). Die anderen holen dann `main` in ihre Branches.
- Will jemand eine Zahl in `G.LANG` ändern, die ein Schritt von Plan 5 gerade umrechnet (Abschnitt 7), spricht er sich vorher mit dem ab, der den Schritt hat.
- Läuft ein Schritt zweimal nicht durch sein «Fertig, wenn»: stoppen (Status `gestoppt`) und gemeinsam entscheiden.

### 3.4 Was während Phase 1 gesperrt ist
Diese Stellen ändert nur, wer den passenden Schritt hat. Andere dürfen dort keinen Code ändern, Zahlen in `G.LANG` schon (nach Absprache, siehe 3.3):

- **Eroberung:** `attack`, `tickAttack`, `conquer`, `fixAround`, `markDirty`, `addFront`, `paceOf`, `capOf` (`src/03_game.js`).
- **Kessel:** `pocketReady`, `fallPocket`, `capturePocket` (`src/03_game.js`).
- **Dichte und Aufstellung:** `src/03b_posture.js`.
- **Bots und Nationen:** wie sie Grenzen absuchen und Ziele wählen (`src/05_ai.js`).
- **Besetztes Land:** `langTake`, `langOcc` (`src/04c_lang.js`).
- **Spiegel:** `SyncOut`, `SyncIn`, `SKIP_GAME` (`src/05b_sync.js`).
- **Karte auf der Grafikkarte:** `src/06b_gl.js`, ausser in Schritt 1.0 und 1.5.
- Allgemein: keine neuen Regeln, die jeden Tick über alle Felder laufen.

**Weiter frei:** Plan 1 (Bedienung), Plan 4 als Zahlen, Bilder, Gebäude, Einheiten, Ton, App (`app/`), neue Szenen mit eigenen Nummern. Plan 2 (Sicht) ändert die Pixel-Überlagerung und muss sich mit Schritt 1.5 absprechen.

---

## 4. Reihenfolge und Abhängigkeiten

```
0.1 Plan + Tafel ──┬── 0.2 Budget-Test ──┬── 1.0 Neu aufsetzen ── 1.1 Zellschicht ── 1.2 Besitz pro Zelle
                   │                     │                                                │
                   └── 0.3 GPU-Messung ──┤                        1.3 Eroberung, Grenzen, Kessel
                                         │                                                │
                                         │                        1.4 Bots, Dichte ── 1.5 Anzeige ── 1.6 Spiegel ── 1.7 Alten Besitz weg
                                         │
                                         └── 2.1 Pixel messen ── 2.2 Landschaft backen ── 2.3 Überlagerung als Shader ── 2.4 Atlas
                                                                   (parallel zu Phase 1 möglich)      (braucht 1.2)
Phase 3 (Tiefe) erst nach 1.7 und 2.3.
```

**Zu zweit parallel (so festgelegt, Abschnitt 3.0):** Lenno macht Phase 1 (Simulation, `src/03*`, `05*`), der Kollege Phase 2 (Pixel, `src/06*`). Das sind verschiedene Dateien. Erst ab 2.3 treffen sie sich (Besitz pro Zelle als Textur).

**Grobe Dauer** (Claude-Sitzungen von einigen Stunden, ehrlich geschätzt): Phase 0 eine bis zwei, Phase 1 sechs bis zehn, Phase 2 vier bis acht. Phase 3 lässt sich noch nicht schätzen. Kein Schritt in «4 Stunden durchballern».

---

## 5. Die Schritte im Einzelnen

Jeder Schritt hat: **Ziel**, **Heute**, **Was genau**, **Wo im Code**, **Tests**, **Fertig, wenn**, **Risiken**.

### Phase 0: Messen und Grenzen ziehen

#### 0.1 Plan absprechen, Tafel anlegen
- **Ziel:** Alle kennen den Plan und sind einverstanden.
- **Was genau:**
  - Lenno schickt diese Datei an Blackout, Schwanasa und den Kollegen.
  - Offene Entscheide klären (Abschnitt 10).
  - Danach `doku/plan-5-stand.md` mit allen Schritten auf `frei` anlegen.
  - Diese Datei auf `main` bringen.
  - In `CLAUDE.md` in die Tabelle «Welche Datei in doku/» eine Zeile für Plan 5 und die Tafel eintragen.
- **Fertig, wenn:** Plan und Tafel auf `main` sind und jeder weiss, welche Schritte er nimmt.

#### 0.2 Budget-Test `test/budget.js`
- **Ziel:** Ein Wächter mit festen Grenzen. Er meldet, wenn eine Änderung das Spiel langsamer oder speicherhungriger macht. Zuerst nimmt er die heutigen Zahlen als «vorher» auf.
- **Heute:** Es gibt einzelne Messungen (`phasen.js`, `stress.js`, `skala.js`, `speicher.js`), aber keine festen Grenzen und nichts, was bei jedem Push mitläuft.
- **Was genau:**
  - **Teil A, ohne Browser (Node):**
    - Szene: Erde, Langes Spiel, Grenzland, Startwert fest, 150 Bots plus Nationen.
    - Zuerst 2 Minuten Spielzeit vorlaufen, dann 3 Minuten messen.
    - Gemessen wird pro Tick die Zeit (Mittel, 95 %, schlimmster Tick) und die Aufteilung auf Eroberung, Dichte, Bots und Rest, wie in `phasen.js`.
    - Dazu die Grösse der Nachricht Worker → Seite über `G.SyncOut` (Mittel, grösste) und der Heap.
    - Später gleich mit `zellen: true`. Der Schalter gibt es auch in der Adresse (`?zellen=1`), damit Browser-Tests der Pixel-Version ihn ohne Klick setzen.
  - **Teil B, mit Browser** (nur von Hand, nicht bei jedem Push): Bilder pro Sekunde und Abstand 95 % / 99 % für klassisch, lang und Pixel, ruhig und beim Schwenken, dazu der Speicher aller Prozesse (wie `test/prozesse.js`).
  - **Grenzen** in `test/budget-grenzen.json`: heutiger Wert plus 15 %. Wer eine Grenze verschiebt, schreibt den Grund in `doku/leistung.md`.
  - Teil A in kurzer Form (unter einer Minute) in `test/schnell.js` aufnehmen. Auf GitHub streut die Zeit stark, darum dort nur grobe Grenzen (doppelter Wert) und die Nachrichtengrösse (die streut nicht).
- **Wo:** neue Datei `test/budget.js`. Sie nutzt `G.SyncOut` aus `src/05b_sync.js` nur zum Messen.
- **Tests:** `node test/budget.js` dreimal hintereinander; die Streuung notieren.
- **Fertig, wenn:** die «vorher»-Zahlen in `doku/leistung.md` und in der Tafel stehen, die Streuung bekannt ist und der Test in `schnell.js` läuft.
- **Risiko:** Zeiten im Container streuen stark (`uebergabe.md`, Punkt 2). Darum mehrere Läufe und Grenzen mit Abstand.

#### 0.3 Messung mit echter Grafikkarte (Lennos PC)
- **Ziel:** wissen, ob die Pixel-Version an der Grafikkarte oder an der CPU hängt.
- **Heute:**
  - Auf Lennos PC (Ordner `Desktop\Grenzland`, Stand `main`) liegt in `Desktop\Grenzland-messung\messen.js` ein Messskript. Es startet den installierten Chrome mit Grafikkarte und misst klassisch, lang und Pixel.
  - Klassisch und lang sind gemessen (Abschnitt 2), Pixel noch nicht: Die Pixel-Seite braucht länger zum Laden, und das Skript wartete zu kurz.
- **Was genau:**
  1. Im Skript auf `window.G && G.debug` warten statt fest 1.5 s, dann die Pixel-Szene messen.
  2. Zusätzlich: Zoom weit, mittel und nah, Schwenken, eine Stadt bauen. Pro Bild die eigene Skriptzeit (`?mess=1` zeigt sie) gegen den Abstand der Bilder: Ist der Abstand viel grösser als die Skriptzeit, bremst die Grafikkarte oder das Zusammensetzen im Browser.
  3. Chrome-Profil (Performance-Aufnahme) von 10 s Pixel beim Schwenken: wie viel Zeit geht in die Kachel-Worker, in `View.draw` und in die Grafikkarte.
  4. Später dieselbe Messung auf einem schwächeren Laptop.
  5. Das Skript als `test/gpu.js` ins Repo übernehmen (mit `channel: 'chrome'`, sichtbares Fenster), damit jeder auf seinem PC messen kann.
- **Fertig, wenn:** für die Pixel-Version klar ist, welcher Teil wie viele Millisekunden pro Bild kostet. Die Zahlen stehen in `doku/leistung.md` und in der Tafel.

### Phase 1: Rechnen in Zellen (das grösste Update)

Gilt für die **Pixel-Version und das normale Lange Spiel**, beide von Anfang an (die Pixel-Version startet immer im Langen Spiel, `cfg.mode = 'pixel'`). Geprüft wird zuerst in der Pixel-Version. Klassisch, «Rohstoffe» und Feldzug bleiben Feld für Feld. **Alles hinter dem Schalter** `opts.zellen` (Menü: «Stücke 4×4 (Test, Langes Spiel)»). Ohne Schalter läuft das Spiel bitgenau wie vorher. Erst in Schritt 1.7 wird der Schalter Standard.

Die Zellgrösse ist eine Konstante `G.CELL = 4`, nirgends eine feste 4 im Code. Grössere Karten können später 8 nehmen.

#### 1.0 Neu aufsetzen vom aktuellen `main`
- **Ziel:** Der Prototyp vom Branch `claude/affectionate-hopper-ihsw2r` kommt sauber auf den heutigen Stand von `main`.
- **Heute:** Der Branch liegt 115 Commits hinter `main`. Es gibt Konflikte in `tickAttack` (dort `cap--` aus Plan 3, bei uns `kc`), in `src/07_ui.js` und in `src/07c_neu.js`.
- **Was genau:** Neuer Branch `plan5/1-0-basis` vom aktuellen `main`. Vom alten Branch **von Hand übernehmen**, nicht mischen:
  1. Schalter `opts.zellen` (Standard `false`) in `src/03_game.js`. Dazu `cfg.zellen`, das Kästchen `fZellen` in `src/07_ui.js` **auch in der Pixel-Version** (im Prototyp war es dort ausgeblendet und `zellen` mit `G.VARIANT !== 'pixel'` abgeschaltet; das fällt weg) und `zellen` in `src/07c_neu.js`. Die Pixel-Überlagerung liest weiter den Besitz pro Feld; das geht, weil er abgeleitet bleibt. Bis 1.5 sieht man dort die Stücke kantig, die weiche Anzeige kommt in 1.5.
  2. Behebung im Spiegel: In `conquer` kommt `markDirty(t)` vor `dirtyFlag.set(t, 2)`, auch mit `noFix`. Sonst erscheint das Land nicht auf der Seite.
  3. Weiche Anzeige auf der Grafikkarte: `SOFT_FN`, `FS_SHOWN`, `softSetup`, `softMark`, `softFrame` in `src/06b_gl.js`.
  4. Eroberung in Stücken nur im Angriff (`cellExtra`): neu schreiben, **auf** `paceOf` und `capOf` von Plan 3, nicht daneben.
  5. Die Umgebungsvariablen `MODUS=lang` und `ZELLEN=1` in `test/worker.js`.
  6. Szene mit Nummer aus der Tafel (300).
  7. Den «Testmodus» **nicht** übernehmen: `main` hat dafür «Alle Forschung» (`allTech`) und `?mess=1`.
- **Tests:** `node test/schnell.js`, `node test/det.js`, `node test/det.js lang`, `node test/posture.js`, `node test/neu.js 300`, `node test/gl.js`, `node test/worker.js welt`, `MODUS=lang ZELLEN=1 node test/worker.js welt 15`, und für die Pixel-Version zuerst: `HTML=build/pixel.html ZELLEN=1 node test/worker.js welt 15`, `node test/pixel.js`, `node test/pixgleich.js`. Dazu `?zellen=1` in der Adresse einbauen (für Browser-Tests).
- **Fertig, wenn:** in der Pixel-Version mit Schalter Land erobert wird und auf der Karte erscheint (Bild), alle Tests grün sind und ohne Schalter die Prüfsummen gleich sind wie auf `main`: `SUM=1 node test/stress.js` und `det.js` vorher und nachher.

#### 1.1 Zellen-Schicht (einmal beim Laden)
- **Ziel:** Jede Zelle weiss, wie viel Land sie hat und wie schnell man sie in jede Richtung durchquert. So bleiben Pässe, Täler und Waldstreifen spielbar, obwohl in Zellen gerechnet wird.
- **Heute:** Das Tempo kommt pro Feld aus `G.groundSpeed(map, t)` und `G.TERRAIN` (Höhe und Bedeckung: Wald, Wüste, Tundra, Eis, Sumpf).
- **Was genau:**
  - Zellraster: `CW = ceil(W / 4)`, `CH = ceil(H / 4)`. Die Erde hat 5600 × 2902, das gibt 1400 × 726 = 1.02 Mio. Zellen.
  - Pro Zelle, alles typisierte Felder in `map`:
    - `cLand` (Uint8, 0 bis 16): Landfelder.
    - `cSpd` (Uint8 × 4, Nord, Ost, Süd, West): Tempo, um die Zelle in diese Richtung zu durchqueren.
    - `cDef` (Uint8): Verteidigung nach dem höchsten Gelände.
    - `cRiv` (4 Bits): Fluss an der Kante zur Nachbarzelle.
    - `cCover` (Uint8): Bedeckung, die am meisten vorkommt (für Anzeige und Bots).
  - **Tempo pro Richtung:** der günstigste Weg durch die echten Felder. Rechnung: Dijkstra über die 16 Felder der Zelle plus die 16 der Nachbarzelle, von der Eingangs- zur Ausgangsseite, mit den Kosten aus `G.groundSpeed`. Ergebnis in 0 bis 255 skaliert. Ein einziger flacher Talweg durchs Gebirge macht die Zelle in seiner Richtung schnell, quer dazu bleibt sie langsam.
  - Ein Fluss liegt **auf der Kante** zwischen zwei Zellen. Er kostet beim Überqueren, nicht beim Durchqueren.
  - Rechnen in `src/01_map.js` beim Bauen der Karte, deterministisch, ohne `Math.random`. Die Felder gehen mit der Karte in den Worker (`G.mapPack`).
  - Speicher auf der Erde: etwa 8 MB. Zeit beim Laden: Ziel unter 1 s, sonst einmal rechnen und mit der Karte speichern.
- **Wo:** `src/01_map.js` (neu: `G.cellLayer(map)`), Zahlen in `G.LANG` (`cellRiver` für die Kosten am Fluss, `cellDefMax`).
- **Tests:** neuer Test `test/zellen.js`:
  - Kleine Kunstkarte mit einem Pass (ein Feld breites Tal), einem Waldstreifen und einem Fluss. Prüft: Der Pass ist in seiner Richtung schnell und quer langsam; der Wald ist langsam; der Fluss kostet nur an der Kante.
  - Auf der Erde: drei bekannte Pässe in den Alpen und im Himalaya als Zellen mit hohem Tempo in Passrichtung.
  - Das gleiche Ergebnis beim zweiten Mal.
- **Fertig, wenn:** der Test grün ist und die Ladezeit plus Speicher in der Tafel stehen. Am Spiel ändert sich noch nichts.
- **Risiko:** Gebiete, die feiner als 4 Felder sind und keinen Weg bilden, verschwinden (bewusst, Abschnitt 9).

#### 1.2 Besitz pro Zelle
- **Ziel:** Mit dem Schalter gehört Land zellweise. Der Besitz pro Feld bleibt vorerst als Ableitung bestehen, damit der Rest des Codes weiterläuft.
- **Heute:**
  - `this.owner = new Uint16Array(N)` pro Feld.
  - Wer den Besitz ändert, geht über `conquer(p, t)`. Aufrufer auf `main`:
    - `src/03_game.js` (Zeilen etwa 654, 1495, 1562, 1712, 1761);
    - `src/04_units.js` (556, Landung);
    - `src/03d_level.js` (315, 321, nur Feldzug).
  - Vor dem Umbau mit `grep` alle Stellen neu zählen, die `owner` schreiben.
- **Was genau:**
  1. `this.cOwner = new Uint16Array(CW * CH)`. Nur mit Schalter.
  2. **Eine einzige Funktion** `takeCell(p, c)` setzt den Besitz einer Zelle. Sie setzt `owner` für alle Landfelder der Zelle und meldet sie mit `markDirty` an den Spiegel. Mit Schalter gehen **alle** Aufrufer von `conquer` darüber. Ein Boot, das landet, nimmt die ganze Zelle.
  3. **Schuld zwischen Ticks:** Was eine Zelle mehr kostet, als der Angriff in diesem Tick hat, wird gespeichert (`a.debt`) und im nächsten Tick abgezogen. Damit wird Eroberung in Zellen gleich schnell wie Feld für Feld. Heute ist sie 50 % schneller auf freiem Land und 10 % schneller gegen Spieler.
  4. **Kein Bauen eine Zelle vor der Grenze:** Gebäude nur, wenn alle 8 Nachbarzellen eigene oder Wasser sind (`G.LANG.buildGap = 1`, in Zellen).
  5. **Inseln:** Zellen mit wenig Land (`cLand` unter 16) zählen nur ihre echten Landfelder, für Truppen, Gold und Grösse. Gebäude brauchen auf Inseln weniger Abstand (`structDist` mal `G.LANG.isleStruct`, Startwert 0.5, wenn die Landmasse unter 400 Feldern hat). Die Grenze von 400 entscheidet Lenno.
  6. **Regeln aus Plan 3 und 4 mitnehmen:**
     - `paceOf` und `capOf` rechnen in Feldern; Zellen zählen mit `cLand`.
     - `G.LAND_GOLD` zählt pro echtem Landfeld.
     - Gold für Krieg (Plan 4, Schritt 1) bleibt pro Feld gerechnet.
     - Die Truppen (`tileK`, `troopBase`) bleiben gleich, weil `p.tiles` weiter echte Felder zählt.
  7. **Unveränderlich (Invariante), mit Schalter:** Für jedes Landfeld gilt `owner[t] === cOwner[zelle von t]`. Ein Prüfaufruf `checkCells()` nur in Tests.
- **Wo:** `src/03_game.js` (`takeCell`, `conquer`, `canBuild`), `src/04_units.js` (Landung), `src/04c_lang.js` (`langTake`, `langOcc`).
- **Tests:**
  - `node test/kampf.js zellen` (neu: dieselbe Messbank mit und ohne Schalter): Felder pro Sekunde auf freiem Land und gegen einen Spieler, Abweichung höchstens 5 %.
  - `det.js lang` mit und ohne Schalter.
  - `posture.js`, `lang.js`, `pfeile.js`, `fuzz.js` mit Schalter.
  - Die Invariante über ein ganzes Spiel.
- **Fertig, wenn:**
  - das Tempo höchstens 5 % von Feld für Feld abweicht;
  - alle Tests grün sind, mit und ohne Schalter;
  - ohne Schalter die Prüfsumme gleich ist wie vorher;
  - die Tick-Zeit mit Schalter nicht steigt (`budget.js`).
- **Risiko:** Ein vergessener Aufrufer setzt nur ein Feld. Die Invariante findet das.

#### 1.3 Eroberung, Grenzen, Kessel auf Zellen
- **Ziel:** Die teure Arbeit pro Tick läuft über Zellen statt über Felder.
- **Heute:** Grenzen, Fronten und `tickAttack` arbeiten Feld für Feld. Kessel suchen Feld für Feld (`pocketReady`, `fallPocket`, `capturePocket`; Plan 3, Schritt 2, gebaut).
- **Was genau:**
  - Grenzliste pro Spieler in Zellen.
  - `addFront` und `tickAttack` wählen die nächste Zelle nach Kosten aus `cSpd` in Angriffsrichtung, `cDef` und `cRiv`. Das ersetzt die Kosten pro Feld.
  - Kessel suchen per Flutfüllung über Zellen (16-mal weniger Schritte). Das Tempo aus Szene 214 (5 % pro Sekunde, höchstens 20 s, bis 200 Felder auf einmal) wird in Zellen umgerechnet.
  - Zahlen bleiben in `G.LANG`, `G.KESSEL` gilt weiter.
- **Tests:** alle aus 1.2, dazu `node test/pingpong.js` (Fälle müssen 0 bleiben).
- **Fertig, wenn:** alles grün ist und die Tick-Zeit mit Schalter **sinkt**. Ziel: Eroberung im Tick mindestens halbiert (`phasen.js`).

#### 1.4 Bots, Nationen und Dichte auf Zellen
- **Ziel:** Bots, Nationen und die Aufstellung arbeiten mit Zellen.
- **Heute:**
  - `src/05_ai.js` sucht Grenzen Feld für Feld.
  - `src/03b_posture.js` hat schon ein eigenes Raster von **16 × 16 Feldern**, das nie neu aufgeteilt wird. Es muss nur aus Zellen gefüttert werden: 4 × 4 Zellen ergeben eine Zelle der Aufstellung.
- **Was genau:** Die Bots suchen in der Grenzliste aus Zellen. Ziele und Dichte zählen über Zellen.
- **Tests:** wie 1.3, dazu `node test/aufstellung.js` und `node test/posture.js`. Ganze Spiele (`fuzz.js`) mit Schalter.
- **Fertig, wenn:** die Tick-Zeit insgesamt auf der Erde mit Schalter etwa 3 bis 5 ms beträgt, statt heute 10 bis 16 ms. Das ist eine Schätzung, die 1.4 bestätigen oder widerlegen muss.

#### 1.5 Anzeige
- **Ziel:** Es sieht nicht nach Klötzen aus, und Angriffe laufen gleichmässig statt in Schüben.
- **Heute:**
  - Die weiche Anzeige (aus 1.0) läuft mit einer festen Welle von 0.35 s. Bei kleinen Fronten gibt es darum Schübe.
  - Die Pixel-Version hat keine weiche Anzeige: Ihre Überlagerung (`overlay` in `src/06j_pixworld.js` und `src/06h_pixmap.js`) liest den Besitz pro Feld.
- **Was genau:**
  - Die Dauer der Welle hängt vom Tempo der Front ab (Zellen pro Sekunde), mit Werten zwischen 0.2 und 1.0 s.
  - **Zuerst die Pixel-Version:** Die Pixel-Überlagerung liest Zellen und zeichnet weiche Kanten. **Absprechen mit Plan 2** (Sicht): Dort ändert jemand dieselbe Überlagerung. Danach das normale Lange Spiel (`src/06b_gl.js`).
- **Tests:** `node test/gl.js`, `node test/pixel.js`, `node test/pixmap.js`, `node test/pixgleich.js` (die anderen Versionen bleiben gleich).
  - Bilder von nah, mittel und weit mit dem Schalter.
  - Schübe messen: Felder pro Bild an einer kleinen Front. Ziel: Streuung höchstens 0.3, gemessen wie am Prototyp (dort 0.24 auf der Anzeige).
  - Lenno spielt es auf seinem PC.
- **Fertig, wenn:** Lenno sagt, es fühlt sich gleichmässig an, und die Bilder zeigen keine Klötze.

#### 1.6 Spiegel in Zellen
- **Ziel:** kleinere Nachrichten vom Worker zur Seite. Das ist die Grundlage für späteres Streaming im Mehrspieler.
- **Heute:** Jedes geänderte Feld geht einzeln hinüber (`dirty`-Liste, `dirtyFlag`). Das sind 39 bis 138 kB pro Tick.
- **Was genau:** Mit Schalter gehen geänderte **Zellen** hinüber (Zelle und Besitzer). Die Seite setzt daraus die Felder. Neue Felder wie `cOwner` und die Schulden kommen in `SKIP_GAME`, wo sie nur Arbeitsspeicher sind.
- **Tests:** `node test/worker.js` mit und ohne Schalter (der Spiegel bleibt gleich), `budget.js` (Nachrichtengrösse).
- **Fertig, wenn:** die Nachrichten mit Schalter mindestens 5-mal kleiner sind und der Spiegel gleich bleibt.

#### 1.7 Alten Besitz pro Feld entfernen, Schalter wird Standard
- **Ziel:** Speicher sparen, ein Weg im Code statt zwei.
- **Was genau:**
  - Im Langen Spiel wird der Besitz pro Feld nicht mehr in der Simulation geführt. Wer ihn braucht, liest `cOwner[zelle]`, über eine Hilfsfunktion `ownerAt(t)`.
  - Die Seite behält für die Anzeige eine Kopie pro Feld, falls nötig.
  - Der Schalter wird im Langen Spiel Standard. Eine Woche lang bleibt «Feld für Feld (alt)» als Testschalter, dann fliegt er raus.
  - `doku/openfront-abgleich.md` und `doku/langes-spiel.md` nachführen.
- **Tests:** alles aus Abschnitt 6.
- **Fertig, wenn:** der Speicher der Simulation messbar sinkt (`skala.js`, Speicher pro Feld) und eine Woche lang niemand einen Fehler meldet.

### Phase 2: Pixel-Version neu aufteilen (braucht die echte Grafikkarte)

Nur `src/06*` der Pixel-Version, in `PIX_PAGE`. Das normale Spiel bleibt gleich (`pixgleich.js`). Phase 2 kann **parallel** zu Phase 1 laufen, bis Schritt 2.3. Die Reihenfolge innerhalb von Phase 2 hängt vom Ergebnis von 0.3 ab.

#### 2.1 Pixel genau messen
Das ist 0.3 für die Pixel-Version, mit Chrome-Profil: Kachel-Worker, `View.draw`, Grafikkarte, Speicher je Prozess. Ergebnis: eine Liste der drei grössten Kosten.

#### 2.2 Landschaft einmal fertig backen
- **Heute:** Kacheln von 64 × 64 Feldern werden laufend in eigenen Workern gezeichnet und zwischengespeichert (`src/06j_pixworld.js`, `G.PIXMAP_SRC`, `cacheMB`).
- **Was genau:**
  - Die Landschaft ohne Besitz (Relief, Wasser, Wald, Schnee, Flüsse) einmal pro Karte und Stufe backen. Ablage im Speicher; bei der App auf der Festplatte (später auch IndexedDB im Browser).
  - Danach nur noch Teile laden, nicht mehr zeichnen. Besitz, Städte und Nebel liegen darüber und ändern die Kacheln nicht (wie bei der Stadt in Runde 15, `townsOwn`).
- **Fertig, wenn:** beim Schwenken keine Kachel mehr gezeichnet wird, nur geladen, und der Abstand 99 % beim Schwenken unter 16.7 ms liegt (auf Lennos PC).

#### 2.3 Grenzen, Färbung, Nebel als Shader
- **Voraussetzung:** 1.2 (Besitz pro Zelle).
- **Was genau:** Der Besitz pro Zelle wird eine kleine Textur (Erde: 1400 × 726). Ein Shader zeichnet Tönung, Grenzen und Nebel über die gebackene Landschaft, wie `src/06b_gl.js` im normalen Spiel. Die CPU-Überlagerung im Worker (`ovWorker`) fällt weg.
- **Fertig, wenn:** die Überlagerung keine CPU-Zeit mehr pro Bild kostet und das Bild gleich aussieht. Bildvergleich nah, mittel, weit, mit dem Prüfer wie in `stil.md`.

#### 2.4 Bildatlas für Gebäude und Einheiten
- **Was genau:** Alle Bilder (`G.PixArt`, `G.PixShips`, `G.PixFx`) in einen Atlas, gezeichnet in wenigen Aufrufen auf der Grafikkarte, statt einzeln mit `drawImage`.
- **Fertig, wenn:** der Budget-Test für Pixel grün ist, mit 1000 Gebäuden und 500 Einheiten im Bild.

### Phase 3: Tiefe (für 90-Minuten-Runden)
Erst nach 1.7 und 2.3. Jeder Punkt wird ein eigener Plan mit Testrunden, der Budget-Test passt auf. «Ein Schritt, dann spielen, dann der nächste» wie in Plan 3.
1. **Front und Nachschub:** Häfen, Bahn und Städte als Ziele; Truppen ohne Nachschub werden schwächer.
2. **Landungen:** mit Vorbereitung und Kontrolle des Meeres.
3. **Wirtschaft mit Richtung:** Flotte oder Heer, verbunden mit Plan 4.
4. **Tempo:** Schiffe und Flugzeuge langsamer. Drei Phasen pro Runde: 0 bis 20 Minuten Aufbau, 20 bis 60 die grossen Kriege, 60 bis 90 die Entscheidung.
5. **Vereinfachen:** Vorhandenes eher vereinfachen und mit diesen Systemen verbinden. Pause und Tempo nur als Testhilfe.

### Später (Optionen, nicht beschlossen)
- **Einer rechnet, die anderen bekommen es gestreamt:** zuerst der stärkste Rechner, später ein Server, über den Spiegel. Nach 1.6 geschätzt 0.5 bis 1 Mbit/s.
- **Feinere Karte:** zum Beispiel doppelt so fein mit Zellen 8 × 8. Das Gelände wird feiner bei gleicher Rechnung, braucht aber mehr Speicher.

---

## 6. Nichts kaputt machen: Prüfungen für jeden Schritt

**Vor dem Schritt** (auf dem Stand, von dem der Branch abzweigt):
```
node test/schnell.js
SUM=1 node test/stress.js          # Prüfsumme notieren
node test/det.js && node test/det.js lang && node test/det.js arsenal && node test/posture.js
node test/budget.js                # ab 0.2
```
**Nach dem Schritt, ohne Schalter:** dieselben Befehle. Die Prüfsumme und `det.js` müssen **genau gleich** sein. Sonst hat der Schritt das Spiel ohne Schalter verändert: zurück und Fehler suchen.

**Nach dem Schritt, mit Schalter:** dazu `ZELLEN=1` beziehungsweise `zellen: true`:
- `node test/lang.js`, `node test/fuzz.js`, `node test/pingpong.js`
- `node test/worker.js welt`, `MODUS=lang ZELLEN=1 node test/worker.js welt 15`
- `node test/gl.js`, `node test/neu.js`
- `node test/kampf.js zellen` (ab 1.2), `node test/zellen.js` (ab 1.1)

**Pixel-Version, bei jedem Schritt und immer zuerst:**
- `HTML=build/pixel.html node test/worker.js welt` und `HTML=build/pixel.html ZELLEN=1 node test/worker.js welt 15` (die Pixel-Seite startet von selbst im Langen Spiel, `MODUS` ist dort nicht nötig);
- `HTML=build/pixel.html node test/ui.js`;
- `node test/pixel.js`, `node test/pixmap.js`, `node test/pixleistung.js` (mit und ohne `Q='&zellen=1'`, sobald es den Schalter in der Adresse gibt);
- `node test/pixgleich.js <worktree von main>` (klassisch und «Rohstoffe» bleiben gleich);
- `budget.js` misst Pixel mit und ohne Schalter;
- auf Lennos PC das Messskript (später `test/gpu.js`) mit der Pixel-Szene.

**Normales Langes Spiel danach:** dieselben Prüfungen mit `build/index.html` und `MODUS=lang`.

**Nach dem Build:** `python3 tools/build.py`, die vier Ausgaben nach `docs/` kopieren (`CLAUDE.md`, Arbeitsablauf 2) und mitcommitten.

**Sichtbare Änderungen:** Szene mit Nummer aus der Tafel, Eintrag in `doku/aenderungen.md`.

**Rückweg:** Weil alles hinter dem Schalter liegt, reicht «Schalter aus», wenn mit Zellen etwas schiefgeht. Erst 1.7 nimmt den alten Weg weg.

---

## 7. Zahlen, die Plan 5 umrechnet (nicht ohne Absprache ändern)
`G.LANG.attackPace`, `capFrom`, `capShare` (Plan 3, Schritt 1), das Kesseltempo aus Szene 214, `tileK` und `troopBase` (Plan 3, Schritt 3), Krieg kostet Gold (Plan 4, Schritt 1), `G.LAND_GOLD`, `G.BOT_BOUNTY`, `structDist`. Diese Zahlen dürfen sich ändern, aber der, der den Schritt von Plan 5 hat, muss es wissen.

---

## 8. Erwartet (geschätzt, nicht gemessen)
- **Gewinne:**
  - Tick auf der Erde etwa 3 bis 5 ms statt 10 bis 16 ms.
  - Nachrichten zur Seite 5- bis 10-mal kleiner.
  - Speicher der Simulation kleiner.
  - Platz für grössere Karten oder mehr Spieler.
  - Gelände wird **spielbarer** als heute, weil Pässe und Wälder in den Zellen ein eigenes Tempo pro Richtung bekommen.
  - Kein Bauen an der Front.
  - Inseln mit kleineren Gebäuden.
- **Kosten:** mehrere Wochen Umbau ohne neue Inhalte, Fehlergefahr im Kern (darum der Schalter und die kleinen Schritte) und zwei Wege im Code bis 1.7.
- **Grenzen:** Phase 1 allein macht die Pixel-Version nicht flüssig, wenn sie an der Grafikkarte oder an den Kachel-Workern hängt. Das zeigt 0.3, das löst Phase 2.

## 9. Bewusst verloren
- Das einzelne Feld als Spielzug.
- Gelände unter 4 Feldern, das keinen Weg bildet.
- Die Nähe zu den Zahlen von OpenFront: Die Balance wird neu abgestimmt (`openfront-abgleich.md` nachführen).

## 10. Offene Entscheide (für die Menschen)
1. Darf die Tafel direkt auf `main` (nur `doku/plan-5-stand.md`)? Das entscheidet Schwanasa.
2. ~~Wer übernimmt welche Schritte?~~ Entschieden am 17.12.2026: Lenno Phase 0.2 und 1, der Kollege Phase 2 (Abschnitt 3.0).
3. Gebäude auf Inseln: Ab welcher Grösse gilt eine Landmasse als kleine Insel (Startwert 400 Felder), und um wie viel wird der Abstand kleiner (0.5)?
4. 90 Minuten statt 60: Das entscheidet Blackout, mit Phase 3.
5. Kommt die lange Version aufs Handy (nur gekürzt) oder gar nicht?

---

## 11. Startnachricht für eine neue Claude-Sitzung (zum Kopieren)
> Fokus ist die Pixel-Version: alles gilt für sie und das normale Lange Spiel, geprüft wird immer zuerst in der Pixel-Version. Lies `CLAUDE.md`, dann `doku/plan-5-leistung.md` ganz, dann die Tafel `doku/plan-5-stand.md` (falls es sie noch nicht auf `main` gibt: auf dem Branch `plan5/tafel` oder `claude/affectionate-hopper-ihsw2r`). Sag mir, welche Schritte frei sind und welche Voraussetzungen fehlen, und schlag einen vor. Nichts bauen, bevor ich es ausdrücklich sage. Wenn ich zustimme: den Schritt in der Tafel reservieren und pushen, dann einen Branch `plan5/<schritt>-<wort>` vom aktuellen `main` anlegen und genau nach Abschnitt 3.2 und 6 arbeiten. Am Ende der Sitzung die Notiz in der Tafel nachführen.

---

## 12. Stand heute (16.12.2026)
- **Branch `claude/affectionate-hopper-ihsw2r`** (nicht auf `main`):
  - Prototyp mit Schalter «Stücke 4×4 (Test, Langes Spiel)» (`opts.zellen`, aus) und Szene 191 «Land fällt in Stücken»;
  - Eroberung in Stücken nur im Angriff (`cellExtra`), Spiegelfehler behoben;
  - weiche Anzeige auf der Grafikkarte;
  - «Testmodus» mit Leistungsanzeige.
  - Dient nur als Vorlage für 1.0, nicht zum Zusammenführen.
- **Lennos PC:** Git, Node und der installierte Chrome reichen für Messungen mit RTX 3070 Ti. Das Spiel liegt in `Desktop\Grenzland` (Stand `main`), das Messskript in `Desktop\Grenzland-messung`. Erste Zahlen in Abschnitt 2.
- **Erledigt:** Phase 0.1 als Entwurf (diese Datei).
- **Offen:** Absprache, Tafel, 0.2, Rest von 0.3.
