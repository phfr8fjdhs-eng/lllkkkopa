# Grenzland als Programm für Windows

Dasselbe Spiel wie `docs/pixel.html`, verpackt mit Electron als eigenes Programm (Phase 2, `doku/plan-zukunft.md`).

## Herunterladen (für Spieler)
- Installieren: https://github.com/phfr8fjdhs-eng/grenzland/releases/latest/download/Grenzland-Setup.exe
- Ohne Installation (einfach starten): https://github.com/phfr8fjdhs-eng/grenzland/releases/latest/download/Grenzland-Portable.exe

Windows zeigt beim ersten Start vielleicht «Der Computer wurde durch Windows geschützt», weil das Programm noch nicht signiert ist. Dann auf «Weitere Informationen» und «Trotzdem ausführen» klicken.

## Wie es gebaut wird
GitHub baut die zwei `.exe` automatisch (`.github/workflows/app.yml`), wenn sich auf `main` die Pixel-Version (`docs/pixel.html`) oder dieser Ordner ändert. Sie liegen dann im öffentlichen Repo `grenzland` unter «Releases» bei «Grenzland zum Herunterladen» (braucht das Secret `GRENZLAND_TOKEN`).

## Selbst starten (auf dem eigenen PC, mit Node.js)
```
cd app
npm install
npm start
```
Eine `.exe` selbst bauen: `npm run dist` (liegt danach in `app/dist/`).

## Die Steam-Version
Ein eigenes Programm neben der Windows-Version oben: die Seite `spiel/steam.html` mit dem Bildpaket `spiel/paket/` (beides nicht in Git, `doku/steam/stand.md`). Die Windows-Version und ihr Ablauf auf GitHub bleiben, wie sie sind.

```
cd app
npm install
npm run steam            # baut die Seite, prüft das Bildpaket und startet
npm run steam:packen     # fertiger Ordner für Windows in app/dist/steam/win-unpacked/
```
Braucht Python 3. Das Bildpaket entsteht mit `python3 tools/steam/alles.py`; ohne Paket startet das Spiel mit den Bildern der Pixel-Version, packen geht dann nicht.

| Datei | Was |
| --- | --- |
| `steam-main.js` | Fenster (zuerst Vollbild, danach wie zuletzt; F11 oder Alt + Enter), schnelle Grafikkarte, kein Wegklicken aus dem Spiel, eigene Adresse `grenzland://` statt `file://` |
| `preload.js` | die Brücke `window.grenzland` für die Seite: beenden, Vollbild, Ereignis melden, Auskunft; kein Node auf der Seite |
| `steam.js` | Verbindung zu Steam, nur wenn alles da ist; sonst geschieht nichts |
| `erfolge.json` | Ereignis der Seite → API-Name des Erfolgs, mit Titel und Text |
| `steam-holen.js`, `steam-bau.json` | bauen und prüfen, Einstellungen zum Packen |

Zum Prüfen: `GRENZLAND_FENSTER=1` startet im Fenster, `GRENZLAND_BILD=x.png` macht nach 6 Sekunden ein Bild und beendet, `GRENZLAND_FRAGE=?guete=low` hängt etwas an die Adresse.

### Was für Steam noch fehlt
Das alles braucht ein Konto bei Steamworks und macht darum ein Mensch:
1. **App-Nummer.** Es gibt noch keine. Ist sie da: als einzige Zeile in `app/steam_appid.txt` oder in die Umgebungsvariable `GRENZLAND_STEAM_APPID`. Keine erfundene Nummer eintragen.
2. **Paket für die Verbindung:** `npm install --no-save steamworks-ffi-node` (MIT). Es steht nicht in `package.json`, damit die Windows-Version es nicht mitnimmt.
3. **SDK von Valve:** den Ordner `redistributable_bin` aus dem Steamworks SDK nach `app/steamworks_sdk/redistributable_bin/` legen (nicht in Git, Lizenz von Valve).
4. **Erfolge anlegen:** dieselben API-Namen wie in `erfolge.json`, dazu die Bilder. Ohne Steam erreichte Erfolge merkt sich das Programm und meldet sie nach.
5. **Overlay:** mit App-Nummer schaltet `steam-main.js` die Grafik in den Hauptprozess, damit das Overlay zeichnen kann. Nicht geprüft; aus mit `GRENZLAND_OVERLAY=0`.
6. **Hochladen** mit SteamPipe und den Programm-Eintrag `Grenzland.exe`.
