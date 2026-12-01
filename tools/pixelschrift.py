#!/usr/bin/env python3
"""The pixel font for the numbers of the pixel version (plan «Songs of Conquest», step 5, doku/stil.md).

Digits and the few signs the bars show (0-9 + , - . / : % K M k), 5 x 7 pixels each, drawn here as
text and turned into a TrueType font (each pixel a square) with fontTools. Writes
src/assets/pixelschrift.ttf; tools/build.py puts it into build/pixel.html as a data URL (G.PIX_FONT),
src/07_ui.js uses it only on the pixel page, for these characters only (unicode-range), letters stay
in the font of the game.   pip install fonttools && python3 tools/pixelschrift.py
"""
import pathlib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

G = {
    "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
    "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
    "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
    "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
    ",": [".....", ".....", ".....", ".....", ".....", "..#..", ".#..."],
    "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
    ".": [".....", ".....", ".....", ".....", ".....", ".....", "..#.."],
    "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
    ":": [".....", "..#..", ".....", ".....", ".....", "..#..", "....."],
    "%": ["##..#", "##..#", "...#.", "..#..", ".#...", "#..##", "#..##"],
    "K": ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
    "k": ["#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."],
    "M": ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
}
PX, ASC = 100, 800            # one pixel = 100 units, the line 1000 units
def glyph(rows):
    pen = TTGlyphPen(None)
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != "#":
                continue
            x0, y0 = x * PX + 50, (6 - y) * PX     # baseline under the 7th row
            pen.moveTo((x0, y0)); pen.lineTo((x0, y0 + PX)); pen.lineTo((x0 + PX, y0 + PX)); pen.lineTo((x0 + PX, y0)); pen.closePath()
    return pen.glyph()

names = [".notdef", "space"] + ["g%d" % i for i in range(len(G))]
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(names)
cmap = {32: "space"}
glyphs = {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph()}
for i, (ch, rows) in enumerate(G.items()):
    cmap[ord(ch)] = "g%d" % i
    glyphs["g%d" % i] = glyph(rows)
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (600, 0) for n in names})
fb.setupHorizontalHeader(ascent=ASC, descent=-200)
fb.setupNameTable({"familyName": "GrenzlandPixel", "styleName": "Regular"})
fb.setupOS2(sTypoAscender=ASC, usWinAscent=ASC, usWinDescent=200)
fb.setupPost()
out = pathlib.Path(__file__).resolve().parent.parent / "src" / "assets" / "pixelschrift.ttf"
fb.save(str(out))
print("wrote", out, out.stat().st_size, "bytes")
