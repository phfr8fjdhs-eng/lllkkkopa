#!/usr/bin/env python3
"""Assemble the single-file game pages from the sources and the map data.

build/index.html      the classic game
build/rohstoffe.html  the game version «Rohstoffe»: the same game, plus src/03c_res.js and the
                      countries of the Earth (build/laender.json, made by tools/build_countries.py)
build/pixel.html      the game version «Langes Spiel – Pixel»: the same game, with the pixel style
                      (doku/stil.md) in «Langes Spiel»; copied to docs/pixel.html. Only this page
                      and rohstoffe-pixel.html have the pixel style: index.html and rohstoffe.html draw as before
build/rohstoffe-pixel.html  «Rohstoffe» in the pixel version: pixel.html plus the raw materials;
                      copied to docs/rohstoffe/pixel.html
build/pixel-test.html the test page of the pixel style (src/pixel-test.html, plan «Pixel-Stil»,
                      doku/stil.md, and the map, plan «Karte mit Höhenkurven»); copied to
                      docs/pixel-test.html, next to docs/assets/
app/spiel/steam.html  only with `python3 tools/build.py steam`: the Steam version (doku/plan-12-3d-steam.md): the
                      pixel version plus STEAM_PAGE and the pack of pictures beside it (app/spiel/paket/,
                      made by tools/steam/alles.py). Not in Git, not on the web page
"""
import base64, json, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
# The simulation (up to 05b_sync.js) goes into a script block of its own, «sim»: the page runs it,
# and starts the same text again as the worker the game runs in (src/08b_host.js). The rest is
# the page: drawing, sound, network, controls.
SIM = ["00_util.js", "01_map.js", "02_path.js", "03_game.js", "03b_posture.js", "03d_level.js", "03e_neu.js", "04_units.js", "04b_rail.js", "04c_lang.js", "05_ai.js", "05b_sync.js"]
PAGE = ["06a_audio.js", "06a_front.js", "06b_gl.js", "06_view.js", "08_net.js", "08b_host.js", "07_ui.js", "07b_level.js", "07c_neu.js"]
# only in the version «Rohstoffe»: the page part of its mode «Markt» (src/03f_markt.js is its simulation)
RES_PAGE = ["07d_markt.js"]
FILES = SIM + PAGE
# The pixel style (doku/stil.md): palette, shapes, pictures, and 06f_pixdraw.js that puts them on
# the map. Only in the version «Langes Spiel – Pixel» (pixel.html), before 06_view.js. The ship
# sheet goes in as a data URL.
PIX_PAGE = ["assets/palette.js", "06c_pixel.js", "06d_pixart.js", "06e_pixfx.js", "06i_pixships.js", "06f_pixdraw.js", "06g_pixarms.js", "06h_pixmap.js", "06j_pixworld.js", "06k_spur.js", "06l_plan.js", "06m_real.js", "06n_oben.js", "06o_orte.js", "06w_einheiten.js", "06p_rework.js", "06q_flug.js", "06r_fahrt.js", "06s_schiene.js", "06t_treffer.js", "06t_krater.js", "06x_kampf.js", "06y_leben.js", "06u_zeichen.js", "06v_flaggen.js", "06w_anlagen.js"]
# only in the Steam version, after everything else of the page
STEAM_PAGE = [
    "06z_steam.js",
    "06z_steam_boden.js",
    "06z_steam_einheiten.js",
    "06z_steam_front.js",
    "06z_steam_ruine.js",
    "06z_steam_fx.js",
    "06z_steam_krater.js",
    "06z_steam_fahrt.js",
    "06z_steam_titel.js",
    "06z_steam_szene.js",
]
ECO_PAGE = ["07e_welt.js", "07f_baum.js", "07g_krieg.js", "07h_handel.js", "07i_kurve.js", "07k_menu.js", "07l_hangar.js", "07m_pacht.js"]
PAGE_ALL = PAGE + PIX_PAGE + RES_PAGE + ECO_PAGE + STEAM_PAGE
PIXEL = ["assets/palette.js", "06c_pixel.js", "06d_pixart.js", "06e_pixfx.js", "06i_pixships.js", "06g_pixarms.js"]
# The map picture (plan «Karte mit Höhenkurven», src/06h_pixmap.js) reads the climate of
# 01_map.js; the test page shows it on cuts of the real maps (tools/karte_ausschnitte.js).
PIXMAP = ["00_util.js", "01_map.js", "06h_pixmap.js"]
def sheet_url():
    return "data:image/png;base64," + base64.b64encode((root / "src" / "assets" / "schiffe-sheet.png").read_bytes()).decode()
def pixel_js():
    js = "\n".join((root / "src" / f).read_text() for f in PIXEL + PIXMAP)
    js += "\nG.PIX_CUTS = " + (root / "src" / "assets" / "karte-ausschnitte.json").read_text() + ";\n"
    assert '"/*__PIX_SHEET__*/"' in js
    return js.replace('"/*__PIX_SHEET__*/"', json.dumps(sheet_url()))
STEAM = "steam" in sys.argv[1:]
def page(name, files, head="", title=None, ctry=None, pre_js="", out=None):
    if STEAM and not out: return
    sim = head + "\n".join((root / "src" / f).read_text() for f in files if f not in PAGE_ALL)
    js = pre_js + "\n".join((root / "src" / f).read_text() for f in files if f in PAGE_ALL)
    js = js.replace('"/*__PIX_SHEET__*/"', json.dumps(sheet_url()))      # the ship sheet of the pixel style
    maps = json.loads((root / "build" / "maps.json").read_text())
    erde = root / "build" / "erde.json"
    if erde.exists():                                               # the Earth, built by tools/build_world.py
        e = json.loads(erde.read_text())
        if ctry: e["ctry"] = ctry
        if "raw" in e:                                              # 13.12.2026: the page reads the raw bytes (tools/erde_roh.py)
            for k in ("png", "mag", "hgt"): e.pop(k, None)
        maps.insert(0, e)
    html = (root / "src" / "template.html").read_text()
    if title: html = html.replace("<title>Grenzland</title>", "<title>" + title + "</title>")
    assert "</script" not in sim and "</script" not in js
    html = html.replace("/*__SIM__*/", sim).replace("/*__JS__*/", js).replace("/*__MAPS__*/", json.dumps(maps, ensure_ascii=False, separators=(",", ":")))
    out = out or root / "build" / name
    if STEAM:                                                       # its look (src/06z_steam_stil.css) stands from the first picture on
        html = html.replace('<html lang="de">', '<html lang="de" class="steam">', 1).replace("</head>", "<style>\n" + (root / "src" / "06z_steam_stil.css").read_text() + "</style>\n</head>", 1); assert 'class="steam"' in html
    if STEAM: html = html.replace("<head>", "<head>\n<script src=\"paket/paket.js\"></script>\n<script src=\"paket/boden.js\"></script>", 1); assert "paket/paket.js" in html; out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html)
    print("wrote", out, len(html.encode()), "bytes")
page("index.html", FILES)
laender = root / "build" / "laender.json"
if laender.exists():
    i = FILES.index("03_game.js") + 1
    page("rohstoffe.html", FILES[:i] + ["03c_res.js", "03f_markt.js"] + FILES[i:] + RES_PAGE, head="globalThis.G = { VARIANT: 'rohstoffe', ROH: true };\n",
         title="Grenzland · Rohstoffe", ctry=json.loads(laender.read_text()))
i = FILES.index("06_view.js")
# the landscape's workers (src/06j_pixworld.js) get the code of the map picture as text
pixmap_src = json.dumps((root / "src" / "06h_pixmap.js").read_text())
# buildings and ships drawn by hand (src/assets/sprites/*.png, doku/stil.md «Grafiken von Hand»): as data URLs
font = root / "src" / "assets" / "pixelschrift.ttf"   # the numbers in pixels (tools/pixelschrift.py)
font_url = "data:font/ttf;base64," + base64.b64encode(font.read_bytes()).decode() if font.exists() else ""
sprites = {p.stem: "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode() for p in sorted((root / "src" / "assets" / "sprites").glob("*.png"))}
pix_files = FILES[:i] + PIX_PAGE + FILES[i:]
# «Rework»: economy and war of the pixel version (src/04d_welt.js, doku/welt.md) and the areas' raw materials
j = pix_files.index("04c_lang.js") + 1
pix_files = pix_files[:j] + ["04d_welt.js", "04e_stufen.js", "04f_waffen.js", "04g_front.js", "04h_handel.js", "04j_abwehr.js", "04k_vorrat.js", "04l_angriff.js", "04m_luft.js", "04n_bomben.js", "04o_flotte.js", "04p_wege.js", "04q_oel.js", "04r_pacht.js", "05_ai.js", "05c_weltai.js"] + pix_files[j + 1:]
pix_files += ECO_PAGE
pix_js = "G.PIXMAP_SRC = " + pixmap_src + ";\nG.PIX_SPRITES = " + json.dumps(sprites) + ";\nG.PIX_FONT = " + json.dumps(font_url) + ";\n"
i = pix_files.index("03_game.js") + 1
page("pixel.html", pix_files[:i] + ["03c_res.js"] + pix_files[i:], head="globalThis.G = { VARIANT: 'pixel' };\n", title="Grenzland · Langes Spiel – Pixel", pre_js=pix_js,
     ctry=json.loads(laender.read_text()) if laender.exists() else None)
if STEAM:
    page("steam.html", pix_files[:i] + ["03c_res.js"] + pix_files[i:] + STEAM_PAGE, head="globalThis.G = { VARIANT: 'pixel', STEAM: true };\n", title="Grenzland", pre_js=pix_js,
         ctry=json.loads(laender.read_text()) if laender.exists() else None, out=root / "app" / "spiel" / "steam.html")
    sys.exit()
# 25.12.2026: the pixel version with the raw materials of «Rohstoffe» (G.ROH). Everything new in the
# pixel version is here too, from the same sources, so «Rohstoffe» no longer falls behind.
if laender.exists():
    i = pix_files.index("03_game.js") + 1
    page("rohstoffe-pixel.html", pix_files[:i] + ["03c_res.js", "03f_markt.js"] + pix_files[i:] + RES_PAGE, head="globalThis.G = { VARIANT: 'pixel', ROH: true };\n",
         title="Grenzland · Rohstoffe – Pixel", ctry=json.loads(laender.read_text()), pre_js=pix_js)
test = (root / "src" / "pixel-test.html").read_text().replace("/*__JS__*/", pixel_js())
(root / "build" / "pixel-test.html").write_text(test)
print("wrote", root / "build" / "pixel-test.html", len(test.encode()), "bytes")
