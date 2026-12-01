# Gebäude und Schiffe von Hand (Pixel-Version)

Liegt hier ein PNG, nimmt die Pixel-Version dieses Bild statt des Bilds aus dem Code. Ohne PNG bleibt das Bild aus dem Code. `python3 tools/build.py` nimmt alle PNG dieses Ordners als Data-URL in `build/pixel.html` auf (`G.PIX_SPRITES`), `src/06f_pixdraw.js` lädt sie beim Start.

Wie man so ein Bild zeichnet (Grösse, Farben, Licht, Name): `doku/stil.md`, Abschnitt «Grafiken von Hand».
