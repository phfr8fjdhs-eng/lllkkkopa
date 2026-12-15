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
