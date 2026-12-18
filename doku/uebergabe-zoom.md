# Übergabe: Zoom der Pixel-Version (für einen neuen Chat)

Im neuen Chat diesen Text einfügen und die drei Bilder (weit, mittel, nah) wieder anhängen.

---

Repo `phfr8fjdhs-eng/lllkkkopa`, Spiel «Grenzland», Pixel-Version (`build/pixel.html`, `G.VARIANT === 'pixel'`).
Arbeite auf dem Branch `claude/affectionate-hopper-ihsw2r` weiter: Er ist gepusht, der letzte Commit ist `2d98401`. Er ist noch nicht in `main`. Mergen nur mit meinem OK.
Mein PC (`lennos-pc`, RTX 3070 Ti, Chrome) ist angehängt. Dort liegt der Ordner `C:\Users\lennh\Desktop\Grenzland-messung` mit den Messskripten: `zoomfilm.js` (Zoom filmen), `analyse3.js` (Sprünge zwischen Bildern finden), `zoomprofil5.js` und `zoomtrace.js` (Browser-Spur). Im Repo auf dem PC (`C:\Users\lennh\Desktop\Grenzland`) nur `git fetch` und `git show`, kein Checkout.
Wie das Grenzen-*Aussehen* gestaltet ist, macht mein Kollege Blackout, nicht neu entwerfen. Dass es über alle Zoomstufen **gleich bleibt**, ist aber deine Aufgabe.

## Ziel
Zoomen wie ein Fall auf die Erde: stufenlos, keine Zoomstufen, die man sieht. Nichts friert ein, nichts kommt verspätet nach, nachdem ich aufgehört habe zu zoomen. Nichts flackert: weder Namen noch Grenzen, Farben oder Schiffe.

## Das eigentliche Problem (siehe die 3 Bilder)
Heute gibt es drei verschiedene Karten, die gegeneinander ausgetauscht werden:
1. **Weit** (`plainLv`, normale Karte `View.color` auf der Grafikkarte): eckige Treppengrenzen, starke Reichsfarbe, keine Landschaft.
2. **Mittel** (Stufe 1, Kacheln mit K/2): **runde, geglättete Grenzen mit anderer Form**, dunkle Tönung, wenig Landschaft.
3. **Nah** (Stufe 0, Kacheln mit K): volle Landschaft mit Äckern und Wald, fast keine Reichsfarbe, Grenzen kaum sichtbar.

Grenzform, Stärke der Tönung und Landschaft passen zwischen den Stufen nicht zusammen. Darum sieht jeder Wechsel wie ein Sprung aus, auch mit Überblenden.

## Richtung (mein Wunsch)
- Eine grobe Landschaft liegt **immer schon fertig** unter allem, über die ganze Karte. Sie hat dieselben Farben wie die feinen Stufen, nur ohne Details. Etwa eine Kunstpixel-Stufe pro Feld oder gröber, als Textur auf der Grafikkarte, im Worker im Voraus gemacht.
- Feinere Stufen blenden nur noch **stufenlos nach dem Zoom** darüber ein (wie Mipmaps), statt dass ausgetauscht wird.
- **Eine** Regel für Reichsfarbe und Grenze, deren Stärke stetig vom Zoom abhängt. Gleiche Grenzform auf allen Stufen (nicht eckig weit und rund mittel).
- Wenn es hilft: mehr auf die Grafikkarte legen. Erst messen, dann entscheiden.

## Schon gemacht auf dem Branch (Dateien `src/06j_pixworld.js`, `src/06_view.js`, `src/06c_pixel.js`)
- `zoomBlend`: Stufe 0 blendet nach dem Zoom über Stufe 1 ein, nicht mehr nach der Zeit.
- `plainZoom` und `G.PIX_STYLE.plainBand`: die weite Karte blendet nach dem Zoom aus.
- Wegzoomen: die alte Stufe bleibt stehen, bis die neue da ist (`LOST`).
- Shader «sharp bilinear»: weiche Kanten beim Skalieren, trotzdem scharf.
- Namen gleiten an ihren Platz und blenden weich ein und aus (`drawNames`).
- Modelle und Zeichen (Schiffe, Gebäude) blenden nach dem Zoom über (`lodZoom`).
- Truppenboot weich zwischen Zeichen und Modell.
- `palOf` und `ctyCanvas`: Ruckler von 40 bis 360 ms beseitigt.

## Offen
- Ein Ruckler von etwa 45 ms beim Reinzoomen um Zoom 5. Laut Browser-Spur ist es kein JavaScript, sondern ein 47 ms langer `RasterDecoderImpl::DoEndRasterCHROMIUM`-Flush auf der Grafikkarte (2D-Canvas). Vermutung: Viele Gebäude- und Schiffsbilder werden zum ersten Mal hochgeladen, wenn die Modelle erscheinen. Noch nicht bestätigt.
- Noch nicht gelaufen: `node test/schnell.js`, `node test/neu.js`, `node test/zoom_schnell.js`, `node test/flackern.js`, `node test/zoomladen.js`, `node test/kachelnaht.js`, `node test/gl.js`, `node test/pixgleich.js`.
- Die Szene in `src/03e_neu.js` (Nummer nach `doku/plan-5-stand.md`) und der Eintrag in `doku/aenderungen.md` fehlen noch.

Bitte zuerst einen kurzen Plan für die «eine stufenlose Karte» vorschlagen, dann bauen und mit meiner Grafikkarte filmen und messen. Mehrmals, auch wenn es gut aussieht.

## Stand 18.12.2026 (nach dem neuen Chat)
Auf dem Branch dazugekommen (Commits `a503519`, `d3a9c66`, `a4ad6cf`, Szene `3bacc46`), Einzelheiten in `doku/aenderungen.md`, Abschnitt «Zoomen wie ein Fall auf die Erde»:
- Die weite Karte zeichnet Reiche und Grenzen nach der Regel der Kacheln (gleiche runde Form, gleiche Farben, Stärke stetig nach dem Zoom, `G.PixWorld.realmLook`, `G.PIX_STYLE.farZ`).
- Eine Kachel erscheint auf der Grafikkarte erst mit ihrer Überlagerung; keine Teilstücke ohne Grenzen mehr.
- Szene 242, Eintrag in `aenderungen.md`, Tests grün (Liste dort).
- Noch offen: das einzelne lange Bild (39 bis 59 ms) um Zoom 3.5 bis 5, Ursache nicht gefunden (was ausgeschlossen ist, steht in `aenderungen.md`); die grobe Landschaft etwas heller als die Kacheln.
- Nachtrag gleicher Tag: ganz aussen wieder die alte Karte (bis Zoom etwa 0.9 nur sie), dann stetiger Übergang zur Regel der Landschaft bis Zoom 2.1, dann die Kacheln (`aenderungen.md`, «ganz aussen wieder die alte Karte»).
