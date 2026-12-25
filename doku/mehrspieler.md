# Zusammen spielen
Alle Geräte rechnen dasselbe Spiel aus demselben Startwert. Übertragen werden nur die Befehle der Spieler: der Gastgeber sammelt sie, nummeriert sie in Zügen und schickt sie an alle (`src/08_net.js`). Die Nachrichten laufen über einen öffentlichen MQTT-Vermittler (Liste `G.RELAYS`), weil die Seite keinen eigenen Server hat. Die Simulation rechnet mit `G.M` statt `Math`, damit jedes Gerät auf dieselben Zahlen kommt. Noch nicht geprüft: die echten öffentlichen Vermittler und gemischte Geräte (iPhone mit Android oder Computer).

## Simulation im Worker (24.11.2026)
Jedes Gerät rechnet das Spiel in einem Web Worker (`src/08b_host.js`). Die Züge des Raums gehen als Befehle an den Worker, die Prüfsumme jedes 100. Ticks kommt von dort zurück (`mp.sum`). Ein Gerät mit Worker und eines ohne (`?worker=0`) rechnen dasselbe Spiel, das prüft `test/net.js`.

Gefunden dabei: Die Dichte-Schattierung der Karte rief `postDens` auf. Diese Funktion gleicht ein Reich ohne Einheiten nebenbei aus und verändert damit das Spiel. Das geschah nach der Uhr, also auf jedem Gerät zu einer anderen Zeit, und konnte zwei Geräte auseinanderbringen. Die Anzeige nutzt jetzt `postDensSeen`, das nur liest. Allgemein gilt: Die Anzeige darf das Spiel nie verändern. Im Worker kann sie es auch nicht mehr, sie liest nur den Spiegel.

## Fenster im Hintergrund (28.11.2026)
Liegt ein Spielfenster im Hintergrund, stoppt der Browser die Bilder und bremst Timer. Darum geben die Züge des Gastgebers, das MQTT-Lebenszeichen und das Weiterrechnen ohne Bild ihren Takt aus einem kleinen Worker (`G.bgTimer`). Sonst friert bei allen das Bild ein, sobald der Gastgeber ein anderes Fenster öffnet. Safari auf iPhone und iPad hält Seiten im Hintergrund ganz an.

## Reserve beim Gast (28.11.2026)
Der Gast hält 3 Züge in Reserve (`MP_LEAD`, `mpRate` in `src/07_ui.js`) und passt sein Tempo sanft an (halbes bis 4-faches Tempo), damit kurze Aussetzer der Leitung kein Standbild geben. Der Gastgeber holt nur auf, wenn er zurückliegt.

## Gemeinsam vorspulen (25.12.2026)
Der Gastgeber zählt die Haken (`vote`, `tally` in `src/08_net.js`) und gibt das Tempo vor (`fast`, 1 oder `G.MP_FAST` = 4). Es steht in jedem Lebenszeichen (`hb`: `f` Tempo, `w` wer will, `o` wie viele da sind), eine verlorene Nachricht heilt also nach 2 Sekunden.
- **Nicht mehr Nachrichten:** Bei 4× gehen vier Züge in einer Nachricht hinaus, der Takt bleibt 200 ms.
- **Wer weg ist, zählt nicht:** Jeder Gast meldet sich alle 2 Sekunden (`here`). Wer das Spiel verlässt oder 30 Sekunden schweigt, blockiert das Vorspulen nicht. Ausgeschiedene, die noch zuschauen, zählen mit.
- **Langsame Geräte:** Hat ein Gast mehr als 40 Züge Rückstand, meldet er das, und der Gastgeber rechnet mit 1× weiter, bis der Gast aufgeholt hat. Der Haken bleibt gesetzt.

## Sicherheit: noch offen (Prüfung 01.12.2026)
Die Nachrichten laufen offen über einen öffentlichen Vermittler, ohne Unterschrift. Wer den Raumcode kennt oder alle Räume auf dem Vermittler mitliest (`grenzland1/#`), sieht die Kennungen der Spieler in der Lobby und kann Befehle in ihrem Namen schicken (`t: 'cmd'` mit fremder `id`): der Gastgeber nimmt sie an, und alle Geräte führen sie gleich aus. Gefälschte Züge an die Gäste (`t: 'turn'`) bringen die Geräte nur auseinander, das meldet die Prüfsumme. Für Spiele unter Freunden reicht das. Bevor um Geld gespielt wird, braucht es einen eigenen Server, der weiss, wer wer ist (oder mindestens unterschriebene Befehle, `crypto.subtle`, mit einer Nummer gegen Wiederholen).
