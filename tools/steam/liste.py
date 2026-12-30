"""All pictures of the pack: name, what the painter is asked for (tools/steam/aufnahme.js), how fine.
The name is the one src/06z_steam.js looks for: kind/stage/land[/d<side of the sea>][/m<product>]#<variant>."""
CITYR = None
SAAT = [3, 8, 21, 34]                 # the seeds of the variants (each turned over, laid out differently)
def bilder(varianten=2):
    L = []
    def dazu(name, art, s, saat, typ=0, o=None, fein=4): L.append(dict(name=name, art=art, s=s, saat=saat, typ=typ, o=o or {}, fein=fein))
    for art in ('factory', 'silo', 'airfield', 'sam0', 'sam1', 'radar', 'defense', 'gun'):
        for s in range(10):
            for v in range(varianten): dazu(f'{art}/{s}/0#{v}', art, s, SAAT[v])
    # factories by what they make (o.made, WORKS in src/06o_orte.js), those the game has now; the stages between them take the next one below (nameOf)
    for m in ('oel', 'stahl', 'elek', 'food', 'gold', 'lux', 'panzer'):
        for s in (0, 2, 4, 6, 8): dazu(f'factory/{s}/0/m{m}#0', 'factory', s, SAAT[(s // 2) % 2], 0, dict(made=m))
    for s in range(10):
        for d in range(4): dazu(f'port/{s}/0/d{d}#0', 'port', s, SAAT[0], 0, dict(dir=d, reach=160))
    for s in range(4): dazu(f'site/{s}/0#0', 'site', s, SAAT[0])
    dazu('cloak/0/0#0', 'cloak', 0, SAAT[0])
    for t in range(3):
        for s in range(14):
            for v in range(3): dazu(f'city/{s}/{t}#{v}', 'city', s, SAAT[v], t, dict(R=stadt_r(s)))
    return L
def stadt_r(s):                       # G.PixMap.cityR (src/06h_pixmap.js), written down by tools/steam/masse.js
    import json, pathlib
    global CITYR
    if CITYR is None: CITYR = json.loads((pathlib.Path(__file__).parent / 'masse.json').read_text())['cityR']
    return CITYR[s]
