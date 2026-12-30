"""What lies about in a place that is lived in: lamps along the roads, crates, drums, pallets, tents, generators, spare
wheels, skips, parked cars, tracks in the ground. Set where the painter left room (Boden.leer), never where the game draws
something that moves (`meta`, src/06p_rework.js) or where things drive."""
import math, random
from kern import OWN, TEILE
from teile import _stoff as st
from teile.boden import boden, P4, kreis
from teile.industrie import lampe, mast, container, TAU
from teile import militaer as mi, dach
def fass(k, x, y, c): st.vorlage(k, ('fass', c), x, y, lambda: k.dreh(0, 0, [(.74, 0), (.78, .15), (.74, .3), (.74, 1), (.78, 1.08), (.74, 1.16), (.74, 1.95), (.78, 2.05), (.68, 2.08), (.66, 1.98), (.01, 1.98)], [st.rostig(k), mi.oliv(k), st.lack(k, 0x24508c), st.gelb(k), st.lack(k, 0x8c2f22)][c], 18))
def faesser(k, x, y, R): c = R.randrange(5); [fass(k, x + (i % 3) * 1.65 - 1.6, y + (i // 3) * 1.6 - .8, c if R.random() < .75 else R.randrange(5)) for i in range(R.randint(3, 6))]
def palette(k, x, y, R):
    def bau(): h = st.holz(k, 0x8f7046); [k.box(-1.5 + i * .62, -1.3, .48, 2.6, .35, .5, h, 0) for i in range(5)]; [k.box(-1.5, v, 3, .3, 0, .35, h, 0) for v in (-1.2, -.15, .9)]
    n = R.randint(1, 3)
    for i in range(n):
        X, Y = x + (i % 2) * 3.6 - 1.6, y + (i // 2) * 3.2 - 1; st.vorlage(k, 'palette', X, Y, bau, R.gauss(0, .07)); q = R.random()
        if q < .35: k.box(X - 1.35, Y - 1.15, 2.7, 2.3, .5, 2.3, st.plane(k, R.choice((0x5a6a76, 0x4d5533, 0x8b8676))), .3)
        elif q < .75: [k.box(X - 1.3 + (e % 2) * 1.32, Y - 1.1 + (e // 2) * .75, 1.25, .68, .5, 1.1 + .6 * R.randint(0, 2), st.lack(k, 0x8d7a5c), .05) for e in range(6 // 2 * 2)]
def rolle(k, x, y, R):                # cable drums
    def bau(): h = st.holz(k, 0x8a6a43); [k.rohr([(0, s * 1, 1.4), (0, s * 1.15, 1.4)], 1.4, h) for s in (-1, 1)]; k.rohr([(0, -1, 1.4), (0, 1, 1.4)], 1.05, st.dunkel(k)); k.rohr([(0, -1.3, 1.4), (0, 1.3, 1.4)], .25, st.stahl(k))
    [st.vorlage(k, 'rolle', x + i * 3.2 - 1.6, y + R.uniform(-.4, .4), bau, R.gauss(0, .12)) for i in range(2)]
def generator(k, x, y, R):
    def bau():
        m = st.lack(k, 0x9a7a1c); d = st.dunkel(k); k.box(-2.6, -1.3, 5.2, 2.6, .4, 2.8, m, .2); [k.box(-2.3 + i * .35, -.9, .2, 1.8, 2.8, 2.88, d, 0) for i in range(6)]; k.dreh(1.6, 0, [(.7, 2.8), (.7, 3), (.1, 2.95)], d, 14); k.dreh(.4, .8, [(.16, 2.8), (.16, 4), (.1, 4)], d, 8); k.box(-2.7, -1.4, 5.4, 2.8, 0, .4, d, 0)
    a = R.choice((0, 1.571)); st.vorlage(k, 'generator', x, y, bau, a); k.rohr([(x, y, .1), (x + 2, y + 2.6, .1), (x + 1, y + 5, .1), (x + 3.5, y + 6.5, .1)], .11, st.dunkel(k))
def mulde(k, x, y, R):                # a skip full of scrap
    c = R.choice((0x2d5a7a, 0xa06a1c, 0x3f6b45)); m = st.blech(k, c, 'x', .6)
    def alles():
        k.mesh('mulde', [(-3, -1.6, 0), (3, -1.6, 0), (3, 1.6, 0), (-3, 1.6, 0), (-3.8, -1.8, 2.3), (3.8, -1.8, 2.3), (3.8, 1.8, 2.3), (-3.8, 1.8, 2.3)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (0, 1, 2, 3)], m); k.rohr([(-3.8, -1.8, 2.3), (3.8, -1.8, 2.3), (3.8, 1.8, 2.3), (-3.8, 1.8, 2.3)], .14, m, True); k.flach(P4(-3.5, -1.7, 7, 3.4), 1.5, st.dunkel(k))
        for _ in range(26): X, Y = R.uniform(-3.1, 3.1), R.uniform(-1.3, 1.3); k.bei(X, Y, R.uniform(0, 3), lambda: k.box(-.6, -.15, R.uniform(.5, 1.6), R.uniform(.2, .7), 1.4, R.uniform(1.6, 2.3), R.choice((st.rostig(k), st.stahl(k), st.holz(k), st.dunkel(k))), 0))
    k.bei(x, y, R.choice((0, 1.571)) + R.gauss(0, .05), alles)
def reifen(k, x, y, R):
    d = k.mat('reifen', 0x17181a, rough=.95, dirt=0x5c5340, dirtk=.4); [k.dreh(x + dx, y + dy, [(.5, z), (.55, z + .55), (.9, z + .6), (1.05, z + .3), (.9, z)], d, 20, False) for dx, dy, n in ((0, 0, 3), (2.1, .5, 2), (.7, 2, 1)) for z in [i * .6 for i in range(n)]]
def sand(k, x, y, R):
    from teile.industrie import haufen
    haufen(k, x, y, 2.6, R.choice((0xa99a70, 0x8f8a80, 0x8a7a66)), 1.7)
def kisten(k, x, y, R): [mi.kiste(k, x + dx, y + dy, R.choice((0x9b6a42, 0x9b6a42, 0x5b6838))) for dx, dy in ((-2, -2), (2, -2), (-2, 2))[:R.randint(1, 3)]]
def zelt(k, x, y, R): dach.zelt(k, x, y, 9, 6.5, 3.4, R.choice((mi.OL, 0x6b6a45)))
def kabine(k, x, y, R): mi.kabine(k, x - 4.5, y - 2.4, 9, 4.8, 3.6)
def lichtmast(k, x, y, R):
    k.rohr([(x, y, 0), (x, y, 11)], .22, st.stahl(k)); k.box(x - .7, y - .7, 1.4, 1.4, 0, .5, st.beton(k), .05); [k.bei(x, y, i * 1.571 + .785, lambda: (k.box(.3, -.5, .9, 1, 10.7, 11.2, st.hellgrau(k), .06), k.box(.45, -.4, .6, .8, 11.2, 11.26, st.glas(k), 0))) for i in range(4)]
def cont(k, x, y, R): a = R.choice((0, 1.571)); [container(k, x + (0 if a == 0 else i * 3.4), y + (i * 3.4 if a == 0 else 0), 0, R.choice((0x3e6fc4, 0x4f9a45, 0xc94b36, 0xd99a35, 0x8c93a3)), a) for i in range(R.randint(1, 2))]; boden(k).fuss(kreis(x, y, 4, 8), 2.8)
def busch(k, x, y, R):                # a low shrub: leaves on a ball
    def bau():
        v, f = [], []; q = random.Random(3)
        for _ in range(170):
            a, t = q.uniform(0, TAU), q.uniform(-.1, 1); s = math.sqrt(max(0, 1 - t * t)) * q.uniform(.75, 1.05); p = (s * math.cos(a), s * math.sin(a), max(.05, t * .9)); o = len(v); v += [(p[0] + q.gauss(0, .13), p[1] + q.gauss(0, .13), p[2] + q.gauss(0, .1)) for _ in range(3)]; f.append((o, o + 1, o + 2))
        k.mesh('busch', v, f, k.mat('buschlaub', 0x43552a, rough=.9, var=.35, scale=.9, dirt=0x6f7040, dirtk=.4))
    for _ in range(R.randint(1, 3)): st.vorlage(k, 'busch', x + R.uniform(-1.6, 1.6), y + R.uniform(-1.6, 1.6), bau, R.uniform(0, 6), R.uniform(.7, 1.6))
def autos(k, x, y, R, n=5):           # a row of parking places
    b = boden(k); C = (0x3e6fc4, 0xf4f3ec, 0xd84a34, 0x3a4157, 0x8c93a3, 0x5f7a3d, 0xecbb3c); f = TEILE.get('car') or __import__('teile._grund', fromlist=['g_car']).g_car
    for i in range(n + 1): b.flaeche(P4(x - n * 2 + i * 4 - .14, y - 3.4, .28, 6.6), 0xf4f3ec, 'farbe')
    for i in range(n):
        if R.random() < .75: f(k, x - n * 2 + i * 4 + 2, y + R.uniform(-.3, .3), R.choice((-1, 1)) * 1.5708, R.choice(C))
#        what, how much room it needs; per kind: on hard ground, on soil and grass
DINGE = dict(fass=(faesser, 2.8), pal=(palette, 3.6), rolle=(rolle, 3.6), gen=(generator, 3.4), mulde=(mulde, 4.4), reifen=(reifen, 2.8), sand=(sand, 3.4), kiste=(kisten, 3.8), zelt=(zelt, 6), kab=(kabine, 5.6), licht=(lichtmast, 1.6), cont=(cont, 5.2), busch=(busch, 2.6))
WAS = dict(factory='pal fass mulde rolle cont pal reifen gen sand licht kiste', silo='zelt fass kab kiste gen busch busch licht', airfield='fass pal gen kab kiste licht busch reifen', sam0='zelt kiste fass gen reifen kab busch busch', sam1='kab gen fass kiste licht pal busch', gun='kiste fass busch reifen', radar='gen kab rolle fass licht busch busch', defense='kiste fass zelt sand reifen busch', port='pal rolle fass cont kiste reifen mulde licht', site='pal sand rolle fass', cloak='gen kiste fass busch busch')
def rahmen(k):                        # the frame of the whole place
    m = k.meta; w, h = k.w, k.h; a = (m.get('dir') or 0) * math.pi / 2 + (m.get('rot') or 0); k.rahmen(dict(a=math.cos(a), b=math.sin(a), tx=w >> 1, ty=h >> 1, mx=m.get('mx', 1), my=m.get('my', 1)))
def sperren(k):                       # room for all that the game draws here itself
    M = k.meta; b = boden(k); S = lambda q, r: b.sperre(b.pkt([(q[0], q[1])]), r)
    for n, r in dict(launch=15, dishes=8, guns=13, tanks=9, tels=14, sky=16, silos=M.get('r', 13) + 8, cranes=7, pads=11, smoke=2, valve=2, weld=3).items(): [S(q, r) for q in M.get(n) or []]
    for n, r in dict(radar=13, flat=13, dish=8, tel=14, light=4, tower=4, freight=17, flare=2, aerial=4, pad=20).items():
        if M.get(n): S(M[n], r)
    if M.get('big'): S(M['big'], M['big'][2] + 3)
    for q in M.get('stand') or []: S(q, 18 if q[2] else 10)
    if M.get('crane'): S(M['crane'], 5)
    if M.get('line'): x, y = M['line'][:2]; b.sperre(b.pkt([(x - 6, y), (x + 74, y)]), 10)
    if M.get('gantry'): x, y, w, h = M['gantry']; b.sperre(b.pkt([(x - 2, y + 5), (x + w + 2, y + 5)]), 16)
    if M.get('apron') and M.get('s', 0) > 0: x0, y0, x1, y1 = M['apron']; b.sperre(b.pkt([(x0, (y0 + y1) / 2), (x1, (y0 + y1) / 2)]), y1 - y0)
    if M.get('gate'): b.sperre(b.pkt([(M['gate'][0], M['gate'][1] - 9), (M['gate'][0], M['gate'][1] + 5)]), 12)
def streue(k):
    if not k.rec or k.rec['kind'] not in WAS: return
    kind, s, M = k.rec['kind'], k.rec['s'], k.meta; b = boden(k); rahmen(k); sperren(k); R = random.Random(k.rec.get('seed') or 0 * 7 + s * 13 + len(kind)); w, h = k.w / 2, k.h / 2
    r = M.get('road'); L = [r] if r and isinstance(r[0], (int, float)) else r or []                    # lamps along the roads
    for q in L:
        l = math.hypot(q[2] - q[0], q[3] - q[1]); n = int(l / 26)
        for i in range(n): x = q[0] + (q[2] - q[0]) * (i + .5) / n; y = q[1] + (q[3] - q[1]) * (i + .5) / n - (6.2 if kind == 'factory' else 5); p = b.pkt([(x, y)])[0]; lampe(k, x, y, 7.5, 1.571) if b.frei(*p, .8) else None
    if kind in ('factory', 'port') and s >= 2:                                                         # cars of those who work there
        for _ in range(90):
            x, y = R.uniform(-w + 26, w - 26), R.uniform(-h + 20, h - 20); n = 6 if s > 4 else 4; q = [b.pkt([(x + u * n * 2, y + v * 3.4)])[0] for u in (-1, -.5, 0, .5, 1) for v in (-1, 0, 1)]
            if all(b.leer(*p, 1.3) and b.art(*p) == 1 for p in q): autos(k, x, y, R, n); [b.fuss(P4(x - n * 2, y - 3.4, n * 4, 6.8), .5)]; break
    if kind == 'factory' and s >= 3 and not M.get('look'): trasse(k, s)
    if kind in ('sam0', 'defense', 'gun', 'cloak'): spuren(k, M, R, s)
    ziel = dict(gun=2 + s * .5, site=4, cloak=6).get(kind, 5 + s * (3.4 if kind in ('factory', 'silo', 'port', 'airfield') else 1.7)); W = WAS[kind].split(); n = 0; platz = []
    for i in range(700):
        if n >= ziel: break
        x, y = R.uniform(-w + 8, w - 8), R.uniform(-h + 8, h - 8); name = W[(n + i // 60) % len(W)]; f, q = DINGE[name]; p = b.pkt([(x, y)])[0]; a = b.art(*p); d = min([math.dist(p, e) for e in platz] or [99]); t = near(b, p, q)
        if not b.leer(*p, q) or d < 9 or (name != 'busch' and (a == 0 if kind != 'silo' else False)) or (name == 'busch' and a in (1, 2)) or (not t and R.random() < .8 and name != 'busch'): continue
        if name == 'busch' and kind != 'silo' and a == 0 and R.random() < .5: continue
        n += 1; platz.append(p)
        if a in (0, 4) and name != 'busch': b.getrampelt(kreis(x, y, q + 1), .9)
        f(k, x, y, R); b.fuss(kreis(x, y, q * .6, 10), 1)
def near(b, p, q):                    # things stand along walls and beside other things, seldom in the middle of nothing
    i, j, r = round(p[0] * 2), round(p[1] * 2), round((q + 5) * 2); v = b.Z[max(0, j - r):j + r, max(0, i - r):i + r]; return v.size and v.max() > 2.5
def spuren(k, M, R, s):               # wheel tracks from the middle to every gun and launcher
    b = boden(k); Z = M.get('launch') or M.get('guns') or [[q[0], q[1] + 8] for q in M.get('sky') or []]; c = M.get('radar') or (0, 8)
    if k.rec['kind'] == 'defense' and s >= 4: c = (0, 14)
    for q in Z: d = math.dist(q[:2], c) or 1; mx, my = (q[0] + c[0]) / 2 + R.uniform(-4, 4), (q[1] + c[1]) / 2 + R.uniform(-4, 4); P = [((1 - t) ** 2 * c[0] + 2 * t * (1 - t) * mx + t * t * q[0], (1 - t) ** 2 * c[1] + 2 * t * (1 - t) * my + t * t * q[1]) for t in [i / 8 for i in range(9)]]; [b.pfad([(x + e * (P[-1][1] - P[0][1]) / d, y - e * (P[-1][0] - P[0][0]) / d) for x, y in P], .95, 0x574a33, .62) for e in (-1.05, 1.05)]
def trasse(k, s):                      # a rack of pipes from the tanks up to the first hall
    import json, pathlib
    from teile.industrie import pipes
    W, U, D = json.loads((pathlib.Path(__file__).parent.parent / 'masse.json').read_text())['SIZE']['factory'][s]; hw, U, D = W - 5, U - 5, D - 5; b = boden(k); yb = D - 16.6; best = None
    for i in range(int(hw * .8 / 3)):
        x = hw - 28 - i * 3; y = yb - 2; q = 0
        while y > -U + 6:
            p = [b.pkt([(x + e, y)])[0] for e in (-3, 0, 3)]; z = max(b.Z[int(u[1] * 2), int(u[0] * 2)] for u in p)
            if z > 6.5 or any(b.V[int(u[1] * 2), int(u[0] * 2)] for u in p): break
            y -= 1; q += z > .5
        l = yb - y
        if z > 6.5 and l > 34 and (best is None or l - q * 2 - i * 3 > best[0]): best = (l - q * 2 - i * 3, x, y)
    if not best: return
    _, x, y = best; pipes(k, x, y - .5, x, yb, 4); pipes(k, x - 2.7, yb, hw - 13, yb, 3); b.sperre(b.pkt([(x, y), (x, yb)]), 8); b.sperre(b.pkt([(x, yb), (hw - 13, yb)]), 6)
