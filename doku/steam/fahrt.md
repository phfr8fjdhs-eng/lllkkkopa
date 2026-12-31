# Steam-Version: Antrieb, Spuren und Waffen im Flug

Code `src/06z_steam_fahrt.js` (`G.Steam.Fahrt`), Modelle `tools/steam/waffen.py`, Test `test/steamfahrt.js`. Nur Anzeige, nur auf der Steam-Seite.

- **Wasser der Schiffe** (`water`): ein Band entlang des gezeigten Wegs (bis 72 Punkte pro Schiff, `WAY`), gezeichnet auf einer eigenen WebGL-Fläche unter den Schiffen. Schraubenstrahl, aufgehelltes Wasser, Schaumnetz, Bugwelle, Schaum am Rumpf, im Stand ein dünner Saum. Der Schaum liegt fest in der Welt und biegt sich mit dem Kurs. Länge `LONG` (Schiffslängen), Dauer `LIFE` (ms). Das alte Kielwasser ist dann aus (`F.draws`).
- **Triebwerke** (`jet`): ersetzt `flame` in `06m_real.js`; Teilchenart `JET` in `06z_steam_fx.js` mit Stossdiamanten. Rauchspur: `trail` dort.
- **Start** (`launch`): Druckring und Staub an Land, Wasserdom beim U-Boot. **Fall** (`glow`): glühende Spitze. **Schatten** (`shade`): Umriss der Waffe am Boden, kleiner und weiter weg mit der Höhe.
- **Flugzeuge** (`vapour`, `air`): Nachbrenner, Kondensstreifen in der Höhe, Wirbel an den Flügelspitzen in Kurven.
- **Torpedo**, Mündungsdruck auf dem Wasser (`pressed`), fallende Bomben (`bomb`).
- **Modelle**: `G.Steam.arm` wählt zum Namen im Code und zu `R.arm` das Modell (`waffe-*`). Fehlt es im Paket, bleibt das alte Bild. Rendern: `tools/steam/schwer.sh python3 tools/steam/alles.py einheiten 'waffe-*'` (rund 5 Minuten).

Kosten: Rechnen rund 0,1 bis 0,2 ms pro Bild bei 6 Schiffen (`stats.js`). `stats.all` enthält die Übergabe an die Grafikkarte; ohne Grafikkarte (Testumgebung) 12 bis 75 ms, auf einem echten Gerät noch nicht gemessen.

Test (nach `python3 tools/build.py steam`): `tools/steam/schwer.sh node test/steamfahrt.js <ordner> schiffe,kurve,halt,feuer,start,tauch,raketen,steil,fall,jets,jaeger,arsenal 60 2200`; `AUGE=1,-2,0` lässt die Kamera mitfahren (Nummer, Felder nach rechts, nach unten). Eine Waffe von Hand muss in `g.nukes` und in `g.units` stehen, sonst wird sie nicht gezeichnet.

- **Streubombe**: öffnet sich auf den letzten 16 % des Wegs, 22 Bomblets (`waffe-bomblet`) fächern sich auf (`shade`). Die Granate (`waffe-granate`) bleibt ungezeichnet: im Massstab des Spiels wäre sie kleiner als ein Bildpunkt, man sieht ihre Leuchtspur.
- **Uboot**: beim Auf- und Abtauchen Gischt am Rumpf (`froth`), die alte helle Scheibe (`R.ship`) ist dann aus.
- **Ungültige Richtung** (`t.ha` in `drawSamRocket`): entsteht nur, wenn das Ziel keinen eigenen Weg (`dist`) hat, also bei von Hand gebauten Einheiten in Testszenen; im Spiel ist `dist` immer gesetzt. `samTrack` nimmt solche Punkte auf der Steam-Seite nicht mehr an, `test/steamfahrt.js` und `test/steamdauer.js` melden sie mit `NAN`.

Dauerlauf mit Worker auf der Erde: `tools/steam/schwer.sh node test/steamdauer.js 10 <ordner>` (Fehler, Speicher, Zahl der Teilchen, Brände und Krater).

## Offen
- Kosten auf einer echten Grafikkarte messen (`G.Steam.Fahrt.stats.all`).
- Hubschrauber: kein Staub unter dem Rotor.
