"""Towns of the Steam version (doku/steam/stand.md): high-rises, houses, and what fills a block (squares, parks, the
stadium, schools, works ...). @teil('plan:city') lays out the whole town: tools/steam/aufnahme.js tells its streets and
what each block is, the houses and towers stand where the painter put them. Nearly everything goes into the collected
faces of teile/_netz.py. Lands: k.typ 0 temperate, 1 desert, 2 snow. Heights are the length of the shadows."""
import math, random
import numpy as np
from mathutils import Vector as V3
from kern import teil, tone, OWN
from teile import natur
from teile._netz import netz, kreis, ein, TAU
EIGEN = OWN + 128
STEIN, WEISS, DUNKEL, STAHL = 0x8f8a7e, 0xc6c4bc, 0x24262a, 0x8b9299
AUTO = [0xb9bcbf, 0xd2d2cc, 0x22252a, 0x7a1f1a, 0x1f3a66, 0x4b5056, 0x8a8f94, 0x9c7a22, 0x2c4a3a, 0xa34a1c]
LAND = [(0x56642f, 0x4a5a2c, 0x767045), (0xb8955c, 0xab8850, 0xc4a570), (0xccd5df, 0xc0cbd8, 0xd6dee6)]   # the ground of the three lands
BODEN = ['gras', 'sand', 'schneeland']
PFLASTER = [0x9d978a, 0xb59c72, 0xa7a9ac]
def hsh(*a):
    h = 17
    for v in a: h = (h * 31 + int(v * 8) * 2654435761) & 0xffffffff
    return ((h ^ h >> 15) * 2246822519 & 0xffffffff) / 0xffffffff
def satt(c, f=.74):                # the painter's colours are pastel: deeper, as real roofs are
    if c >= OWN: return c
    r, g, b = c >> 16 & 255, c >> 8 & 255, c & 255; m = (r + g + b) / 3; q = [max(0, min(255, round((m + (v - m) * .95) * f))) for v in (r, g, b)]; return q[0] << 16 | q[1] << 8 | q[2]
def bilin(p, q, r, s, u, v): return tuple((p[i] * (1 - u) + q[i] * u) * (1 - v) + (s[i] * (1 - u) + r[i] * u) * v for i in range(len(p)))
def rund(w, h, r, x=0, y=0, m=5):  # a rectangle with round corners (m 1: cut off), middle x, y
    r = min(r, w / 2 - .01, h / 2 - .01); P = []
    for i, (a, b) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for j in range(m + 1): t = TAU / 4 * (i + j / m); P.append((x + a * (w / 2 - r) + r * math.cos(t), y + b * (h / 2 - r) + r * math.sin(t)))
    return P
def eck(x, y, w, h): return [(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)]
def oval(a, b, m, x=0, y=0): return [(x + a * math.cos(TAU * i / m), y + b * math.sin(TAU * i / m)) for i in range(m)]
def dreh2(P, a, x=0, y=0, f=1): c, s = math.cos(a) * f, math.sin(a) * f; return [(x + u * c - v * s, y + u * s + v * c) for u, v in P]

# ---------------------------------------------------------------- small things
def auto(N, x, y, a, c, z=.4, lang=4.3):
    k = N.k
    def f():
        l, b = lang / 2, .95; P = [(-l, -b * .8), (-l * .8, -b), (l * .7, -b), (l, -b * .7), (l, b * .7), (l * .7, b), (-l * .8, b), (-l, b * .8)]
        N.saeule('lack', c, P, z + .25, z + .85, .16); q = [(-l * .72, -b * .8), (l * .34, -b * .8), (l * .34, b * .8), (-l * .72, b * .8)]; e = [(-l * .5, -b * .62), (l * .06, -b * .62), (l * .06, b * .62), (-l * .5, b * .62)]
        N.ring('lack', 0x10161c, q, e, z + .85, z + 1.35); N.deck('lack', c, e, z + 1.36)
    k.bei(x, y, a, f)
def klima(N, x, y, z, a=0):        # an air conditioner with its fan
    N.mbox('glatt', 0xb4b7b8, x, y, 1.7, 1.5, z, z + 1, .1); N.deck('matt', 0x1b1e22, kreis(x, y, .56, 10), z + 1.02); N.zyl('glatt', 0x8b9092, x, y, .18, z + 1, z + 1.08, 0, 6)
def solar(N, x0, y0, w, h, z, a=0):   # rows of panels, tilted
    y = y0
    while y + 1.3 <= y0 + h + .01:
        n = max(1, int(w / 2)); q = w / n
        for i in range(n): x = x0 + i * q; N.fl('lack', 0x14264a if (i + int(y)) % 3 else 0x1a3158, [(x + .08, y, z + .85), (x + q - .08, y, z + .85), (x + q - .08, y + 1.15, z + .3), (x + .08, y + 1.15, z + .3)])
        N.linie('glatt', 0x9aa2a8, x0, y, x0 + w, y, .12, z + .8, z + .9); y += 1.75
def kanal(N, x0, y0, x1, y1, z, d=.7): N.linie('glatt', 0x9da2a5, x0, y0, x1, y1, d, z, z + d)
def technik(N, R, x, y, w, h, z, voll=1., zentrale=True, snow=False):   # what stands on a flat roof, w × h round x, y
    F = []
    def frei(a, b, c, d):
        if a - c / 2 < x - w / 2 or a + c / 2 > x + w / 2 or b - d / 2 < y - h / 2 or b + d / 2 > y + h / 2: return False
        return all(abs(a - e) > (c + g) / 2 + .35 or abs(b - f) > (d + i) / 2 + .35 for e, f, g, i in F)
    def platz(c, d, n=14):
        for _ in range(n):
            a, b = x + R.uniform(-.5, .5) * (w - c), y + R.uniform(-.5, .5) * (h - d)
            if frei(a, b, c, d): F.append((a, b, c, d)); return a, b
    if zentrale and w > 6 and h > 6:
        c, d = w * R.uniform(.28, .46), h * R.uniform(.24, .4); a, b = x + R.uniform(-.16, .16) * w, y + R.uniform(-.16, .16) * h; F.append((a, b, c, d)); t = z + R.uniform(2.2, 3.8); g = R.choice((0x8d9194, 0xa7a59d, 0x5b6065, 0x74706a))
        N.mbox('glatt', g, a, b, c, d, z, t, .16, 'schnee' if snow else 'kies', 0xccd6e1 if snow else tone(g, -.2))
        if c > 4 and d > 3.4:
            for i in range(int(c / 2.4)): klima(N, a - c / 2 + 1.4 + i * 2.3, b - d / 2 + 1.2, t)
            if R.random() < .5: N.zyl('glatt', STAHL, a + c * .3, b + d * .2, .6, t, t + .9, .1, 12)
    A = w * h; n = lambda q, m: min(m, int(A / q * voll + R.random()))
    if A > 130 and R.random() < .55:
        c, d = min(w * .42, 9), min(h * .4, 7); q = platz(c, d)
        if q: solar(N, q[0] - c / 2, q[1] - d / 2, c, d, z)
    for _ in range(n(260, 2)):
        q = platz(w * .4, 1)
        if q: kanal(N, q[0] - w * .2, q[1], q[0] + w * .2, q[1], z + .15); kanal(N, q[0] + w * .1, q[1], q[0] + w * .1, q[1] + 1.3, z + .15)
    for _ in range(n(70, 6)):
        m = R.randint(1, 3); q = platz(m * 2, 1.8)
        if q: [klima(N, q[0] - m + 1 + i * 2, q[1], z) for i in range(m)]
    for _ in range(n(120, 3)):
        q = platz(1.9, 1.9)
        if q: N.mbox('glatt', 0xb9bcbc, *q, 1.8, 1.8, z, z + .5, .1, 'lack', 0x2b4654)
    for _ in range(n(60, 6)):
        q = platz(.8, .8)
        if q: N.zyl('glatt', 0x7c8184, *q, .32, z, z + .8, .08, 8)
    if R.random() < .4 * voll:
        q = platz(1, 1)
        if q: N.mast(0xb5b8ba, *q, .16, z, z + R.uniform(5, 10)); [N.linie('glatt', 0xa4a8ab, q[0] - .7, q[1] + i * .5, q[0] + .7, q[1] + i * .5, .1, z + 3.4, z + 3.5) for i in (-1, 0, 1)]
def flachdach(N, R, P, z, wand, dach, fam='kies', h=.95, dick=.4, snow=False):   # parapet, its coping, the roof behind it
    Q = ein(P, dick); r = tone(wand, .12) if wand < OWN else wand
    N.ring('putz', r, P, Q, z, z + .04); N.ring('putz', tone(r, -.2), Q, Q, z, z - h); N.deck('schnee' if snow else fam, 0xcfd9e4 if snow else dach, Q, z - h + .02); return z - h + .02
DACHF = [0x55565a, 0x6b6963, 0x3b3d42, 0x86837a, 0x9d9a90, 0x4a4440, 0x5c5f58]
def grenze(k, x, y, m):            # how high something here may be: its shadow must stay on the sheet
    q = k.M @ V3((x, y, 0)); return max(8, (min(k.w - q.x, k.h + q.y) - m / 2 - 5) * 1.35)

# ---------------------------------------------------------------- high-rises
def helipad(N, x, y, r, z):
    N.zyl('glatt', 0x6d7276, x, y, r + .35, z, z + .5, .1, 32); N.deck('asphalt', 0x2e3338, kreis(x, y, r, 32), z + .52); O, I = kreis(x, y, r * .86, 32), kreis(x, y, r * .76, 32); N.ring('matt', 0xc9981f, O, I, z + .55, z + .55)
    q = r * .34; [N.mbox('matt', 0xd8d8d2, x + a, y, .22 * r * .8, 2 * q, z + .5, z + .56, 0) for a in (-q, q)]; N.mbox('matt', 0xd8d8d2, x, y, 2 * q, .2 * r * .8, z + .5, z + .565, 0)
    for i in range(8): a = TAU * i / 8; N.zyl('licht', 0xffd890, x + math.cos(a) * r, y + math.sin(a) * r, .16, z + .5, z + .7, 0, 6)
def dachgarten(N, R, x, y, w, h, z, T, pool=True):
    k = N.k; N.deck('gras' if T == 0 else BODEN[T], [0x435a28, 0x4a5a2a, 0xccd6e1][T] , eck(x, y, w, h), z + .12) if T != 1 else N.deck('gras', 0x4a5a2a, eck(x, y, w, h), z + .12)
    N.linie('matt', 0x8a6a48, x - w / 2, y, x + w / 2, y, 1.1, z + .2); N.linie('matt', 0x8a6a48, x + w * .1, y - h / 2, x + w * .1, y + h / 2, 1.1, z + .21)
    if pool and T != 2: N.mbox('putz', 0xc9c4b6, x - w * .22, y + h * .26, w * .4, h * .26, z, z + .4, .05, 'wasser', 0x2f97a8)
    for _ in range(max(2, int(w * h / 16))):
        a, b = x + R.uniform(-.45, .45) * w, y + R.uniform(-.45, .1) * h; natur.busch(k, a, b, R.uniform(.5, 1.1), 0, R, z + .1) if R.random() < .6 else natur.baum(k, a, b, R.uniform(.9, 1.4), T, R, z + .1)
def sockel(N, R, x, y, w, h, z, T, c): # a plinth of shops with a planted terrace
    P = rund(w, h, 1.2, x, y, 2); N.ring('fassade', tone(c, -.1), P, P, 0, z); t = flachdach(N, R, P, z, 0xa7a294, DACHF[R.randrange(5)], snow=T == 2)
    for q in range(int((w + h) / 5)):
        s = R.randrange(4); a = R.uniform(-.44, .44); X, Y = [(x + a * w, y - h * .44), (x + a * w, y + h * .44), (x - w * .44, y + a * h), (x + w * .44, y + a * h)][s]; natur.busch(N.k, X, Y, R.uniform(.6, 1), 0, R, t)
def turm(N, c, A, B, z0, z1): N.ring('fassade', c, A, B, z0, z1, True)
@teil('sky')
def sky(k, x, y, w, h, z, col, q=0, snow=None):
    N = netz(k); R = k.R; T = k.typ; s = getattr(k, 'stufe', 8); m = min(w, h); z = min(z * (1.12 + .035 * s), grenze(k, x, y, m)); snow = T == 2 and (bool(snow) or R.random() < .5)
    c = satt(col, .62); dach = R.choice(DACHF + [0x6e4a3e, 0x59654b]); t = min(2.9, .8 + m * .1); K = lambda W, H, f=0: rund(W, H, ecke, x, y, em); ecke, em = R.choice(((.05, 1), (.05, 1), (1.6, 1), (m * .2, 5), (m * .12, 1)))
    wand = R.choice((0x8a867c, 0xa39d90, 0x5c6368, 0x3d454c, 0x7a6a56, 0x7d4e3a)) if T != 1 else R.choice((0xc2a97e, 0xb3966a, 0x9a9184))
    dk = lambda P, zz, cc=None, fam='kies': flachdach(N, R, P, zz, wand, dach if cc is None else cc, fam, snow=snow)
    if s >= 10 and k.meta.get('beacon') and math.dist((k.meta['beacon'][0] + k.w // 2, -k.meta['beacon'][1] - k.h // 2), tuple(k.M @ V3((x, y, 0)))[:2]) < 2:
        wahrzeichen(k, N, R, x, y, w, h, grenze(k, x, y, m), T, s); return
    if q == 1:
        r = m / 2; A, B = kreis(x, y, r, 36), kreis(x, y, r - t, 36); turm(N, c, A, B, 0, z); d = dk(B, z); [N.zyl('glatt', wand, x + math.cos(a) * (r - t - .2), y + math.sin(a) * (r - t - .2), .22, z - 1, z + .5, 0, 6) for a in (TAU * i / 18 for i in range(18))]
        if m > 13 and R.random() < .45: helipad(N, x, y, r * .5, d + 1.2)
        else: N.zyl('glatt', 0x9b9e9c, x, y, r * .42, d, d + 3, .2, 28, None, 'glas', 0x31505f); N.zyl('glatt', 0x72777a, x, y, r * .14, d + 3, d + 4.4, .1, 12); [klima(N, x + math.cos(a) * r * .6, y + math.sin(a) * r * .6, d) for a in (R.uniform(0, 1) + i * 1.05 for i in range(6))]
        return
    if q == 2:                     # setbacks up to a crown with its mast, planted terraces
        st = [(1, .46), (.8, .68), (.6, .86), (.4, 1)]; u = 0; W, H = w, h
        for i, (f, g) in enumerate(st):
            A = K(w * f, h * f); B = K(w * f - t * .9, h * f - t * .9); turm(N, tone(c, i * .06), A, B, u, z * g); d = flachdach(N, R, B, z * g, wand, dach, dick=.4, snow=snow); u = d
            if i < 3 and T != 2:
                for _ in range(int(m * f / 2.4)): sd = R.randrange(4); e = R.uniform(-.42, .42); b = f * .445; X, Y = [(e * w * f, -b * h), (e * w * f, b * h), (-b * w, e * h * f), (b * w, e * h * f)][sd]; natur.busch(k, x + X, y + Y, R.uniform(.5, .8), 0, R, d)
        W, H = w * .3, h * .3; N.mbox('glatt', 0xb0aa98, x, y, W, H, u, u + 3, .3); N.kegel('blech', R.choice((0x3f7765, 0x8a6b2e, 0x596066)), x, y, min(W, H) * .6, u + 3, u + 8); N.mast(0xd0d2d2, x, y, .4, u + 7, u + 9 + z * .22); return
    if q == 3:                     # a tower that turns as it climbs, on a plinth
        N.ring('fassade', tone(c, -.15), K(w, h), K(w, h), 0, z * .14); e = flachdach(N, R, K(w, h), z * .14, wand, dach, snow=snow); a0 = m * .9; n = 9; P0 = rund(a0, a0, a0 * .16, 0, 0, 2); dr = R.choice((-1, 1)) * R.uniform(.55, .95); last = dreh2(P0, 0, x, y)
        for i in range(1, n + 1): P = dreh2(P0, dr * i / n, x, y, 1 - .22 * i / n); turm(N, tone(c, .05 * (i % 2)), last, P, z * (.14 + .86 * (i - 1) / n), z * (.14 + .86 * i / n)); last = P
        d = dk(last, z, 0x31505f, 'glas'); N.zyl('glatt', 0xa2a6a6, x, y, m * .13, d, d + 2.4, .2, 16); N.mast(0xc8cbcc, x, y, .25, d + 2, d + 10); return
    if q == 4:
        al = w >= h; a, b = (w * .42, h * .86) if al else (w * .86, h * .42); d = (w if al else h) * .28
        N.ring('fassade', tone(c, -.2), K(w, h), K(w, h), 0, 4.5); flachdach(N, R, K(w, h), 4.5, wand, dach, snow=snow)
        for g in (-1, 1):
            X, Y = (x + g * d, y) if al else (x, y + g * d); zz = z * (1 if g > 0 else .86); A, B = rund(a, b, ecke, X, Y, em), rund(a - t * 1.3, b - t * 1.3, ecke, X, Y, em); turm(N, c, A, B, 3, zz); e = flachdach(N, R, B, zz, wand, dach, dick=.4, snow=snow); technik(N, R, X, Y, a - t * 1.3 - 1.4, b - t * 1.3 - 1.4, e, 1, True, snow)
            N.mast(0xc8cbcc, X, Y, .22, e, e + z * .16)
        N.linie('glas', 0x34586a, x - d if al else x, y if al else y - d, x + d if al else x, y if al else y + d, 2.6, z * .6, z * .6 + 2.6); return
    if q in (5, 8):                # a cross, an H
        a, b, e, f = w / 2, h / 2, w * .2, h * .2
        P = [(-e, -b), (e, -b), (e, -f), (a, -f), (a, f), (e, f), (e, b), (-e, b), (-e, f), (-a, f), (-a, -f), (-e, -f)] if q == 5 else [(-a, -b), (-a * .28, -b), (-a * .28, -f), (a * .28, -f), (a * .28, -b), (a, -b), (a, b), (a * .28, b), (a * .28, f), (-a * .28, f), (-a * .28, b), (-a, b)]
        A = [(x + u, y + v) for u, v in P]; B = ein(A, t * .6); turm(N, c, A, B, 0, z); d = dk(B, z)
        if q == 5:
            N.zyl('glatt', 0x8d9194, x, y, m * .15, d, d + 3, .2, 8, None, 'kies', 0x55565a)
            for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)): klima(N, x + sx * a * .62, y + sy * b * .62, d); klima(N, x + sx * a * .62 + sy * 2 * .9, y + sy * b * .62 + sx * 1.7, d)
        else: [technik(N, R, x + g * a * .64, y, a * .5, h * .8, d, .9, True, snow) for g in (-1, 1)]; N.mbox('lack', 0x2b4654, x, y, a * .4, f * 1.2, d, d + .6)
        return
    W, H = w - t * 1.5, h - t * 1.5; A, B = K(w, h), K(W, H)
    if q == 0 and z > 24 and R.random() < .5:   # a slab in two steps
        g = R.choice((-1, 1)); turm(N, c, A, K(w - t, h - t), 0, z * .72); d = dk(K(w - t, h - t), z * .72); X = x + g * w * .14; A, B = rund(w * .62, h * .8, ecke, X, y, em), rund(w * .62 - t, h * .8 - t, ecke, X, y, em); turm(N, tone(c, .06), A, B, d, z); technik(N, R, x - g * w * .32, y, w * .17, h * .7, d, 2, False, snow); d = dk(B, z); technik(N, R, X, y, w * .62 - t - 1.6, h * .8 - t - 1.6, d, 1, True, snow); return
    if q == 9: turm(N, c, A, B, 0, z); Q = ein(B, .5); N.ring('glatt', EIGEN + 40, B, Q, z, z + .05); N.ring('glatt', EIGEN - 30, Q, Q, z, z - .8); N.deck('blech', EIGEN, Q, z - .78); technik(N, R, x, y, W - 2, H - 2, z - .77, .8, True, False); return
    turm(N, c, A, B, 0, z)
    if q == 6: d = dk(B, z); dachgarten(N, R, x, y, W - 1.6, H - 1.6, d, T); N.mbox('glatt', 0x8d9194, x + W * .28, y + H * .26, W * .26, H * .26, d, d + 2.8, .15); return
    if q == 7 and m > 9: d = dk(B, z); helipad(N, x, y, (m - t * 1.5) * .37, d + 1.4); [klima(N, x + a * (W / 2 - 1.8), y + b * (H / 2 - 1.8), d) for a, b in ((1, 1), (-1, 1), (-1, -1))]; N.mbox('glatt', 0x8d9194, x + W * .36, y - H * .36, W * .18, H * .18, d, d + 2.4); return
    if R.random() < .3: d = dk(B, z, tone(c, -.05), 'glas'); N.mbox('glatt', 0x9da1a2, x, y, W * .4, H * .34, d, d + 2.6, .2, 'kies', 0x55585a); [klima(N, x + a * W * .33, y + b * H * .34, d) for a in (-1, 1) for b in (-1, 1)]; return
    technik(N, R, x, y, W - 1.8, H - 1.8, dk(B, z), 1.2, True, snow)
def wahrzeichen(k, N, R, x, y, w, h, zm, T, s):   # the town's own tower: glass, star-shaped, turning as it narrows, a gold crown and a needle
    m = min(w, h); z = min(zm * .84, 66 + (s - 10) * 11); c = [0x3f7f92, 0xa8874a, 0x4f7f9f][T]; g = [0xb08a3a, 0xc9a040, 0xc8ced2][T]; st = lambda r, a: [(x + r * (1 if i % 2 else .8) * math.cos(a + TAU * i / 16), y + r * (1 if i % 2 else .8) * math.sin(a + TAU * i / 16)) for i in range(16)]
    n = 7; L = st(m * .52, 0); N.ring('fassade', c, L, L, 0, 4)
    for i in range(1, n + 1):
        q = i / n; P = st(m * (.52 - .3 * q ** 1.4), .7 * q); N.ring('fassade', tone(c, .1 * (i % 2)), L, P, 4 + (z - 4) * (i - 1) / n, 4 + (z - 4) * q, True)
        if i < n: Q = ein(P, .5); N.ring('glatt', g, P, Q, 4 + (z - 4) * q, 4 + (z - 4) * q); L = Q; T != 2 and i % 2 and [natur.busch(k, *P[j], .45, 0, R, 4 + (z - 4) * q) for j in range(0, 16, 2)]
        else: L = P
    N.ring('glatt', g, L, ein(L, .5), z, z + 1.5); N.deck('glas', c, ein(L, .5), z + .4); r = m * .1; N.zyl('glatt', g, x, y, r, z, z + 3, .1, 16, r * .7); N.zyl('glatt', 0xd0d4d6, x, y, r * .6, z + 3, z + 6, 0, 12, .3); N.mast(0xe0e2e2, x, y, .35, z + 5, z + 5 + m * .7)
def fernsehturm(k, N, x, y, T, s):   # a television tower: a needle with its pulpit, from above mostly a long shadow
    z = min(grenze(k, x, y, 12) * .8, 58 + 8 * (s - 9)); c = 0xa5a49c; N.zyl('pflaster', PFLASTER[T], x, y, 6.5, .3, .8, .1, 32); N.zyl('glatt', 0x7d8488, x, y, 4.4, .5, 3.4, .3, 28, None, 'glas', 0x31505f); N.zyl('putz', c, x, y, 1.8, 0, z * .74, 0, 16, 1.1)
    N.zyl('putz', c, x, y, 1.2, z * .7, z * .74, 0, 28, 4.2); N.zyl('fassade', 0x3f6f8e, x, y, 4.2, z * .74, z * .79, .2, 28); N.zyl('glatt', EIGEN, x, y, 4, z * .79, z * .8, .1, 28, 3.2); N.zyl('glatt', 0xb5b9b8, x, y, 2.6, z * .8, z * .84, .2, 24, 1.8)
    N.zyl('putz', 0xb5b9b8, x, y, .8, z * .84, z * .9, 0, 10, .6); [N.zyl('putz', 0xa3221a if i % 2 else 0xd0d0ca, x, y, .5 - i * .06, z * (.9 + i * .03), z * (.93 + i * .03), 0, 8, .45 - i * .06) for i in range(5)]
@teil('tower')
def tower(k, x, y, w, h, z, c, q=0): sky(k, x, y, w, h, z, c, {0: 0, 1: 0, 2: 7, 3: 6, 4: 2, 5: 9}.get(q or 0, 0))
def altbau(k, x, y, w, h, z, c):   # an older block of flats: cornice, a roof that is lived on
    N = netz(k); R = k.R; T = k.typ; c = satt(c, .74); snow = T == 2
    if R.random() < .45 and T != 1: mansarde(N, R, x, y, w, h, z, T); return
    P = eck(x, y, w, h); N.ring('fassade', c, ein(P, .3), ein(P, .3), 0, z - .8, True); N.ring('putz', tone(c, .1), ein(P, .3), P, z - .8, z - .2); N.ring('putz', tone(c, .1), P, P, z - .2, z); d = flachdach(N, R, P, z, c, R.choice(DACHF), snow=snow and R.random() < .8)
    f = R.random()
    if f < .25 and w > 9: dachgarten(N, R, x, y, w * .8, h * .8, d, T, False)
    elif f < .45 and T != 2: N.deck('matt', 0x7d5b3c, eck(x - w * .16, y, w * .5, h * .7), d + .05); N.mbox('glatt', 0x9a9d9c, x + w * .28, y, w * .26, h * .4, d, d + 2.4); [natur.busch(k, x - w * .38 + i * 1.6, y - h * .36, .6, 0, R, d) for i in range(4)]
    else: technik(N, R, x, y, w - 1.8, h - 1.8, d, 1.3, True, snow)

# ---------------------------------------------------------------- roofs and houses
def flaeche(N, fam, c, a, b, d, e, l=None):   # a slope: eaves a → b, ridge e ← d; uv along and up it
    w = math.dist(a, b); h = math.dist(a, e) if l is None else l; o = (w - math.dist(d, e)) / 2; N.fl(fam, c, [a, b, d, e], [(0, h), (w, h), (w - o, 0), (o, 0)])
def schneedecke(N, R, a, b, d, e, auf=.22):   # snow lies on it, its lower edge uneven, here and there gone
    n = 7; v = [R.uniform(.02, .3) for _ in range(n + 1)]
    if R.random() < .25: v = [min(1, q + .45) for q in v]
    L = [bilin(a, b, d, e, i / n, v[i]) for i in range(n + 1)]; h = lambda p, z=auf: (p[0], p[1], p[2] + z)
    for i in range(n): N.fl('schnee', 0xd0dae5, [h(L[i]), h(L[i + 1]), h(bilin(a, b, d, e, (i + 1) / n, 1)), h(bilin(a, b, d, e, i / n, 1))]); N.fl('schnee', 0xd5dfea, [L[i], L[i + 1], h(L[i + 1]), h(L[i])])
def satteldach(N, R, x, y, w, h, z, c, T=0, neig=.62, fam='ziegel', wand=0xb8b0a0, walm=0, ue=.45, quer=False, details=True):
    """A saddle roof (walm > 0: hipped, so far in), its ridge along x (quer: along y), on its walls."""
    k = N.k
    if quer: k.bei(x, y, TAU / 4, lambda: satteldach(N, R, 0, 0, h, w, z, c, T, neig, fam, wand, walm, ue, False, details)); return
    A, B, D, E = x - w / 2, x + w / 2, y - h / 2, y + h / 2; t = z + h / 2 * neig; g = walm; zu = z - ue * neig * .6
    N.mbox('putz', wand, x, y, w - .3, h - .3, 0, z, 0)
    if not g: [N.fl('putz', wand, [(X, D + .15, z), (X, E - .15, z), (X, y, t - .1)]) for X in (A + .15, B - .15)]
    a, b, d, e = (A - ue, D - ue, zu), (B + ue, D - ue, zu), (B + ue, E + ue, zu), (A - ue, E + ue, zu); r0, r1 = (A - ue + (g + ue if g else 0), y, t), (B + ue - (g + ue if g else 0), y, t)
    S = [(a, b, r1, r0), (d, e, r0, r1)]
    for q in S: flaeche(N, fam, c, *q)
    if g:
        for p, q, r in ((b, d, r1), (e, a, r0)): l = math.dist(p, q); f = math.dist(p, r) * .8; N.fl(fam, c, [p, q, r], [(0, f), (l, f), (l / 2, 0)])
    if T == 2: [schneedecke(N, R, *q) for q in S]; g and [N.fl('schnee', 0xcdd7e2, [(v[0], v[1], v[2] + .2) for v in q]) for q in ((b, d, r1), (e, a, r0))]
    N.linie('matt', tone(c, -.12) if T != 2 else 0xd2dbe5, r0[0], y, r1[0], y, .42, t - .1, t + .22)
    if not details: return
    for q in (D - ue, E + ue): N.linie('glatt', 0x7e7f7c, A - ue, q, B + ue, q, .22, zu - .1, zu + .12)
    hoehe = lambda v: t - abs(v - y) * (t - zu) / (h / 2 + ue)
    if R.random() < .85: X = x + R.uniform(-.32, .32) * w; Y = y + R.choice((-1, 1)) * h * R.uniform(.06, .2); N.mbox('matt', R.choice((0x7a4630, 0x8f8a80, 0x6b5a50)), X, Y, 1, .8, hoehe(Y) - 1, t + 1.1, .1); N.deck('matt', 0x121212, kreis(X, Y, .24, 8), t + 1.13)
    f = R.random(); sd = R.choice((-1, 1))
    if f < .3 and w > 7 and h > 6:   # dormers
        for i in range(2 if w > 9 else 1):
            X = x + ((i - .5) * w * .42 if w > 9 else R.uniform(-.2, .2) * w); Y0, Y1 = y + sd * h * .14, y + sd * h * .4; za = hoehe(Y0); N.box('putz', wand, X - .8, min(Y0, Y1), 1.6, abs(Y1 - Y0), hoehe(Y1) - .3, za - .3, 0)
            for u in (-1, 1): N.fl(fam if T != 2 else 'schnee', c if T != 2 else 0xd0dae5, [(X + u * 1.05, Y0, za - .45), (X + u * 1.05, Y1 + sd * .2, za - .45), (X, Y1 + sd * .2, za + .15), (X, Y0, za + .15)], [(0, 1.2), (2, 1.2), (2, 0), (0, 0)])
    elif f < .55:                  # windows in the slope
        for i in range(R.randint(1, 3)):
            X = x + (i - .8) * 2.3; Y = y + sd * h * .24; e = .5 * (t - zu) / (h / 2 + ue); q = [(X + u * .5, Y + v * .62, hoehe(Y + v * .62) + .1) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; abs(X - x) < w / 2 - .7 and N.fl('lack', 0x1d3340, q)
    elif f < .72 and T != 2 and w > 6:   # solar panels on the roof
        n = int(w * .55 / 1.3)
        for i in range(n):
            for j in range(2): X = x - w * .28 + i * 1.35; Y = y + h * (.12 + j * .17); N.fl('lack', 0x14264a, [(X + u, Y + v, hoehe(Y + v) + .16) for u, v in ((0, 0), (1.25, 0), (1.25, h * .155), (0, h * .155))])
def mansarde(N, R, x, y, w, h, z, T, c=None):   # a steep slated edge with dormers, zinc on top, chimneys (Paris, Vienna)
    P = eck(x, y, w, h); d = min(1.9, w * .2, h * .2); c = c or R.choice((0x474c57, 0x50535c, 0x3f434b, 0x6b4438)); Q = ein(P, d); wand = R.choice((0xb5a88e, 0xa89c86, 0xc0b49c, 0xa4806a)); hh = 3.4; k = N.k
    N.ring('putz', wand, ein(P, .3), ein(P, .3), 0, z - .4); N.ring('putz', tone(wand, .15), ein(P, .3), P, z - .4, z); N.ring('ziegel', c, P, Q, z, z + hh, True); top = R.choice((0x6f777c, 0x7f8688, 0x5d666b, 0x4c7a6a)); I = ein(Q, min(w, h) * .3 - d * .4)
    N.ring('blech', top, Q, I, z + hh, z + hh + .7); N.deck('schnee' if T == 2 else 'kies', 0xcfd9e4 if T == 2 else 0x5d5f62, I, z + hh + .72)
    if T == 2: E = ein(Q, .5); N.ring('schnee', 0xcfd9e4, E, I, z + hh + .3, z + hh + .95)
    for sx, sy, L in ((0, -1, w), (0, 1, w), (-1, 0, h), (1, 0, h)):
        n = int((L - 2.2) / 2.7)
        for i in range(n):
            u = (i + .5) / n * (L - 2.6) - (L - 2.6) / 2; X, Y = (x + u, y + sy * (h / 2 - d * .55)) if sy else (x + sx * (w / 2 - d * .55), y + u); a, b = (.95, d * .8) if sy else (d * .8, .95); N.mbox('putz', tone(wand, -.25), X, Y, a, b, z + .3, z + 2.1, .1, 'matt', tone(c, .12))
    for i in range(R.randint(1, 3)): a = R.uniform(-.3, .3) * w; N.mbox('matt', 0x87503a, x + a, y + R.choice((-1, 1)) * h * .27, 2.2, .75, z + hh, z + hh + 2.4, .08); [N.zyl('matt', 0x9a4a2e, x + a + j * .55, y + h * .27 * 0, .001, 0, .001, 0, 3) for j in ()]
def flachhaus(N, R, x, y, w, h, z, T, c):   # a modern flat house, partly a terrace
    P = eck(x, y, w, h); N.ring('putz', c, P, P, 0, z); d = flachdach(N, R, P, z, c, R.choice(DACHF), h=.6, dick=.35, snow=T == 2)
    if R.random() < .5: N.mbox('putz', tone(c, .08), x - w * .16, y, w * .5, h * .72, d, d + 2.6, .1, 'schnee' if T == 2 else 'kies', 0xcdd7e2 if T == 2 else 0x5f6163); T != 2 and N.deck('matt', 0x7d5b3c, eck(x + w * .28, y, w * .3, h * .7), d + .05)
    else: technik(N, R, x, y, w - 1.3, h - 1.3, d, 1.5, False, T == 2)
@teil('house')
def house(k, x, y, w, h, ang, c, z=None):
    N = netz(k); R = k.R; T = k.typ; s = getattr(k, 'stufe', 3); art = getattr(k, 'blk', ''); z = (z or 3.6) * R.uniform(1.05, 1.35)
    if T == 2 and c < OWN: c = R.choice((0x8a3f2a, 0x4a4f5a, 0x6e3d2e, 0x3f4a52, 0x7a4a30))
    else: c = satt(c, .8)
    wand = R.choice((0xc0b59e, 0xb3a68c, 0xc9c2b2, 0xa8927a, 0xb08a6a)); own = c >= OWN; fam = 'blech' if own else 'ziegel'
    def f():
        if art == 'court' and not own:
            u = hsh(k.blkn, 5) + R.uniform(-.25, .25)
            if s >= 9 or (s >= 6 and u > .55): zz = z * (1.25 + .05 * s) * R.uniform(.92, 1.12); (mansarde if R.random() < .62 else lambda N, R, x, y, w, h, z, T: altflach(N, R, x, y, w, h, z + 2, T))(N, R, 0, 0, w, h, zz, T); return
            satteldach(N, R, 0, 0, w, h, z * (1 + .05 * s), c, T, .6, fam, wand, 0, .12); return
        if s >= 6 and R.random() < .22 and not own: flachhaus(N, R, 0, 0, w, h, z + .6, T, R.choice((0xc9c6bc, 0xa9a59a, 0x8c8478))); return
        q = R.random(); walm = h * .42 if q < .34 else h * .18 if q < .44 else 0; satteldach(N, R, 0, 0, w, h, z, c, T, R.uniform(.55, .75), fam, wand, walm)
        if q > .7 and w > 8: X = w * R.choice((-.22, .22)); sd = R.choice((-1, 1)); satteldach(N, R, X, sd * h * .42, w * .42, h * .62, z * .92, c, T, .62, fam, wand, 0, .35, True, False)
    k.bei(x, y, ang, f)
def altflach(N, R, x, y, w, h, z, T):
    c = R.choice((0xa59a86, 0x9c7f68, 0xb3ab9b, 0x8f5f4a, 0x9a9da0)); P = eck(x, y, w, h); N.ring('putz', c, P, P, 0, z); d = flachdach(N, R, P, z, c, R.choice(DACHF), snow=T == 2); technik(N, R, x, y, w - 1.6, h - 1.6, d, 1.7, R.random() < .4, T == 2)
@teil('clay')
def clay(k, x, y, w, h, ang, c, q=0):   # a house of clay: thick walls round a roof that is lived on, seldom two alike
    N = netz(k); R = k.R; c = satt(c, R.uniform(.68, .86)); s = getattr(k, 'stufe', 3); hell = tone(c, .22); z = R.uniform(3.6, 5.6) + (s * .35 if getattr(k, 'blk', '') == 'court' else 0)
    def f():
        def koerper(a, b, u, v, z0, z1):
            P = eck(a, b, u, v); N.ring('putz', c, P, ein(P, .15), z0, z1); P = ein(P, .15); Q = ein(P, .5); N.ring('putz', hell, P, Q, z1, z1 + .05); N.ring('putz', tone(c, -.1), Q, Q, z1, z1 - .9); N.deck('putz', tone(c, -.04), Q, z1 - .88); return z1 - .88
        d = koerper(0, 0, w, h, 0, z); g = R.choice((-1, 1))
        if q < .2: N.zyl('putz', hell, -w * .12, 0, min(w, h) * .3, d, d + 1, .1, 20); N.kuppel('glatt' if R.random() < .5 else 'putz', R.choice((0x2a7f7c, 0xc9b088, 0xd8cbb0)), -w * .12, 0, min(w, h) * .28, d + 1, 20)
        elif q < .62: e = koerper(g * w * .22, -h * .12, w * .48, h * .66, d, d + 2.7); R.random() < .5 and N.mbox('glatt', 0xb9b6ac, g * w * .22, -h * .1, 1.4, 1.1, e, e + .8)
        X = -g * w * .24
        if R.random() < .5 and w > 7:   # an awning
            F = R.choice((0xa33a24, 0xb8892c, 0x2c6a72, 0xc4b89a, 0x7a2f3a)); n = 5; a, b = w * .34, h * .46
            for i in range(n): u0, u1 = X - a / 2 + a * i / n, X - a / 2 + a * (i + 1) / n; N.fl('putz', F if i % 2 else 0xc9bfa6, [(u0, -b / 2 + .6, d + 2.2), (u1, -b / 2 + .6, d + 2.2), (u1, b / 2 + .6, d + 1.7), (u0, b / 2 + .6, d + 1.7)])
        elif R.random() < .5: N.deck('matt', R.choice((0x8a2f22, 0x9a5a2a, 0x2f4f66)), eck(X, h * .12, w * .2, h * .4), d + .04)
        if R.random() < .5: N.zyl('glatt', R.choice((0x9a9d9a, 0x23272b, 0xb9b6ac)), X + 1, -h * .3, .6, d, d + 1.3, .1, 12)
        if R.random() < .4: klima(N, X - .6, h * .3, d)
        [N.zyl('matt', 0x6d4c30, X + i * .9, h * .38, .18, d, d + .5, 0, 6) for i in range(R.randint(0, 3))]
    k.bei(x, y, ang, f)

# ---------------------------------------------------------------- the blocks. b: x0, y0, x1, y1, w, h, x, y; R its chance
def platte(N, b, c=None, z=.4): N.box('pflaster', PFLASTER[N.k.typ] if c is None else c, b.x0, b.y0, b.w, b.h, 0, z, .12)
def rasen(N, b, rnd=1.5, c=None, z=.46, streifen=0):   # lawn inside its pavement
    platte(N, b); T = N.k.typ; c = LAND[T][0] if c is None else c; x0, y0, w, h = b.x0 + rnd, b.y0 + rnd, b.w - 2 * rnd, b.h - 2 * rnd; N.box('putz', tone(PFLASTER[T], .1), x0 - .25, y0 - .25, w + .5, h + .5, .3, .62, .08)
    n = max(1, int(w / streifen)) if streifen else 1
    for i in range(n): N.deck(BODEN[T], tone(c, .07 * (i % 2)), eck(x0 + w * (i + .5) / n, y0 + h / 2, w / n, h), z + .18)
    return z + .18
def baeume(N, R, b, n, r=(2.2, 3.4), rnd=2.5, frei=lambda x, y: True):
    G = []
    for _ in range(n * 5):
        x, y, q = R.uniform(b.x0 + rnd, b.x1 - rnd), R.uniform(b.y0 + rnd, b.y1 - rnd), R.uniform(*r)
        if len(G) < n and frei(x, y) and all(math.hypot(x - a, y - c) > (q + e) * .72 for a, c, e in G): G.append((x, y, q)); natur.baum(N.k, x, y, q, N.k.typ, R)
def bank(N, x, y, a): N.k.bei(x, y, a, lambda: N.mbox('matt', 0x6d4a30, 0, 0, 1.8, .55, .7, .95, .05))
def schirm(N, x, y, c, r=1.3, z=2.4): N.kegel('putz', c, x, y, r, z, z + .5, 8)
def beet(N, R, x, y, r):
    N.zyl('putz', 0x8f887a, x, y, r, .3, .9, .1, 18, None, 'gras', 0x3f5a28); c = R.choice((0xa8324a, 0xc9a02c, 0xb8b4d0, 0xc4602c, 0x7a3a8a))
    for _ in range(int(r * r * 9)): a, d = R.uniform(0, TAU), r * .82 * math.sqrt(R.random()); N.zyl('putz', c, x + math.cos(a) * d, y + math.sin(a) * d, .17, .9, 1.15, 0, 5)
def brunnen(N, x, y, r=3.2):
    N.zyl('putz', 0xa8a294, x, y, r, .3, 1.2, .15, 28, None, 'putz', 0x8f897b); eis = N.k.typ == 2; N.deck('schnee' if eis else 'wasser', 0xc4dbe6 if eis else 0x2a7f8c, kreis(x, y, r - .45, 28), 1.24); N.zyl('putz', 0xb5afa0, x, y, r * .36, 1, 2.2, .15, 18, None, 'wasser', 0x3f95a0); N.zyl('putz', 0xb5afa0, x, y, r * .1, 2, 3.4, .05, 8)
def gotteshaus(k, x, y, q, gross):   # the painter's church: nave along x, towers at its left end
    N = netz(k); R = random.Random(7 + int(q * 40)); T = k.typ
    if T == 1:                     # a mosque: court with arcades, the great dome, half domes round it, minarets
        b = 11 * q; w = 0xc9b48e; hell = 0xd9cbab; bl = 0x24706e; N.mbox('putz', w, x, y, 2 * b, 2 * b, 0, 5, .2); N.mbox('pflaster', 0xb9a27a, x, y, 2 * b - 3, 2 * b - 3, 4.8, 5.05, 0); N.mbox('putz', hell, x, y, b * 1.5, b * 1.5, 5, 7.4, .25); N.mbox('putz', w, x, y, b * 1.16, b * 1.16, 7.4, 9, .25)
        for a, c in ((1, 0), (-1, 0), (0, 1), (0, -1)): N.kuppel('blech', bl, x + a * b * .56, y + c * b * .56, b * .24, 7.4, 18)
        for i in range(-3, 4):
            for a, c in ((i * b * .29, -b * .88), (i * b * .29, b * .88), (-b * .88, i * b * .29), (b * .88, i * b * .29)): N.kuppel('putz', hell, x + a, y + c, b * .105, 5, 10, .8, 4)
        N.zyl('putz', hell, x, y, b * .47, 9, 11, .15, 28); N.kuppel('glatt', 0xb98a24, x, y, b * .45, 11, 32, .95, 9); N.mast(0xe0b040, x, y, .3, 11 + b * .42, 14 + b * .5)
        if gross:
            for a in (-1, 1):
                for c in (-1, 1): X, Y = x + a * b, y + c * b; N.zyl('putz', hell, X, Y, 1.5, 0, 14, .1, 12); N.zyl('putz', w, X, Y, 1.9, 14, 15, .15, 12); N.zyl('putz', hell, X, Y, 1.1, 15, 24, .1, 12); N.zyl('putz', w, X, Y, 1.45, 21, 21.8, .1, 12); N.kegel('blech', bl, X, Y, 1.25, 24, 28, 12)
        return
    c = (0x3f7765 if gross else 0x474c57) if T == 0 else (0x35686c if gross else 0x474c57); fam = 'blech' if gross else 'ziegel'; w = 0xb5aa92 if gross else 0xc6bda8; z = 8 if gross else 5.5; z *= .7 + q * .45
    satteldach(N, R, x, y, 27 * q, 9 * q, z, c, T, .95, fam, w, 0, .3, False, False); satteldach(N, R, x + 3 * q, y, 8 * q, 19 * q, z + .4, c, T, .95, fam, w, 0, .3, True, False)
    for i in range(6):
        X = x - 10 * q + i * 4 * q
        if abs(X - x - 3 * q) > 4.4 * q: [N.mbox('putz', w, X, y + a * 5.6 * q, .9 * q, 2.6 * q, 0, z * .72, .15) for a in (-1, 1)]
    if gross: N.zyl('putz', w, x + 13.5 * q, y, 3.9 * q, 0, z, .1, 16); N.kegel(fam, c, x + 13.5 * q, y, 4.1 * q, z, z + 3.4 * q, 16); N.zyl('putz', w, x + 3 * q, y, 2.2 * q, z, z + 6 * q, .1, 8); N.kegel('blech', c, x + 3 * q, y, 2.4 * q, z + 6 * q, z + 13 * q, 8)
    for a in ((-1, 1) if gross else (0,)):
        X, Y = x - 13.5 * q, y + a * 3.6 * q; e = 5.6 * q; t = z + (10 if gross else 6) * q; N.mbox('putz', tone(w, .06), X, Y, e, e, 0, t, .15); N.mbox('putz', w, X, Y, e + .5, e + .5, t - .5, t, .1); N.kegel(fam, c, X, Y, e * .72, t, t + (13 if gross else 9) * q, 4 if gross else 8); [N.kegel('putz', w, X + i * e * .42, Y + j * e * .42, .7 * q, t, t + 2.6 * q, 4) for i in (-1, 1) for j in (-1, 1)]; N.mast(0xc9a040, X, Y, .16, t + 8 * q, t + (13 if gross else 9) * q + 2)
def b_square(k, N, b, R, s):
    platte(N, b, tone(PFLASTER[k.typ], .06)); T = k.typ; q = min(1.35, (min(b.w, b.h) - 8) / 24, .75 + s * .06); n = 5
    for i in range(1, int(b.w / n) + 1): N.linie('pflaster', tone(PFLASTER[T], -.2), b.x0 + i * n - 1, b.y0 + 1, b.x0 + i * n - 1, b.y1 - 1, .5, .42)
    for i in range(1, int(b.h / n) + 1): N.linie('pflaster', tone(PFLASTER[T], -.2), b.x0 + 1, b.y0 + i * n - 1, b.x1 - 1, b.y0 + i * n - 1, .5, .43)
    cx, cy = b.x - 1, b.y - b.h * .08; gotteshaus(k, cx, cy, q, s >= 4 if T != 1 else s > 1)
    if s >= 4: brunnen(N, b.x1 - 6, b.y1 - 6)
    zu = lambda x, y: (abs(x - cx) < 18 * q and abs(y - cy) < 11 * q) or (s >= 4 and math.hypot(x - b.x1 + 6, y - b.y1 + 6) < 5.5)
    alt = zu
    if b.w > 48:                   # a wide square: a second middle, an ice rink with its market in snow, else a monument in its water
        mx = b.x0 + b.w * .2 if cx - b.x0 > b.w * .35 else b.x1 - b.w * .2; a, c = min(12, b.w * .15), min(9, b.h * .28); zu = lambda x, y: alt(x, y) or (abs(x - mx) < a + 4 and abs(y - b.y) < c + 5)
        if T == 2:
            N.saeule('matt', 0x7a5a3c, rund(2 * a + 1, 2 * c + 1, c, mx, b.y, 8), .3, 1.1, .1); N.deck('wasser', 0x9fbccb, rund(2 * a, 2 * c, c, mx, b.y, 8), 1.13)
            for i in range(26): t, d = R.uniform(0, TAU), math.sqrt(R.random()) * .85; N.zyl('putz', R.choice((0xa33a24, 0x23272b, 0x2f4f72, 0xb8892c)), mx + math.cos(t) * a * d, b.y + math.sin(t) * c * d, .34, 1.1, 2.2, 0, 6)
        else: N.saeule('putz', 0xa8a294, rund(2 * a, 2 * c * .62, 2, mx, b.y), .3, 1, .1); N.deck('wasser', 0x2a7f8c, rund(2 * a - 1, 2 * c * .62 - 1, 1.6, mx, b.y), 1.04); N.mbox('putz', 0xb5ad9c, mx, b.y, 3.4, 3.4, .5, 3, .3); N.kegel('glatt', 0xb08a3a, mx, b.y, 1.3, 3, 20)
        for i in range(int(2 * a / 3.6) + 1): [markise(N, mx - a + 1 + i * 3.6, b.y + g * (c + 2.8), 2.9, 2.2, 2.3, R.choice((0xa33a24, EIGEN, 0x3f6a38, 0xb8892c))) for g in (-1, 1)]
    X = b.x0 + 3.2
    while X < b.x1 - 2:
        for Y in (b.y0 + 3, b.y1 - 3):
            if not zu(X, Y): N.zyl('putz', 0x857f72, X, Y, 1.25, .3, .75, .1, 12, None, 'gras' if T != 2 else 'schnee', 0x4d6230 if T != 2 else 0xcfd9e4); natur.baum(k, X, Y, 1.9, T, R)
        X += 6
    if s >= 3:
        F = [R.choice((0xa33a24, 0xc9c1ae, 0x2c5a6a, 0xb8892c)), 0xc9c1ae]
        for _ in range(26):
            x, y = R.uniform(b.x0 + 3, b.x1 - 3), R.uniform(b.y1 - b.h * .3, b.y1 - 5)
            if not zu(x, y) and T != 2: schirm(N, x, y, F[R.randrange(2)] if R.random() < .85 else EIGEN)
def pfad(N, b, q, w, z, T, i=0):
    z += i * .015; N.streifen('pflaster', [0xa8987a, 0xc4a878, 0x8f9296][T], q, w + .5, z + .03); N.streifen('sand' if T < 2 else 'pflaster', [0xa89268, 0xcfb688, 0x9a9da0][T], q, w, z + .06)
def b_park(k, N, b, R, s):
    T = k.typ; z = rasen(N, b, 1.4, [0x46602a, 0x55622c, None][T]); w, h = b.w, b.h; bg = lambda p, q, n=16: [v for i in range(n + 1) for v in (p[0] + (q[0] - p[0]) * i / n + math.sin(i / n * TAU) * w * .03, p[1] + (q[1] - p[1]) * i / n + math.sin(i / n * TAU + 1) * h * .05)]
    G = [bg((b.x0 + 1, b.y0 + h * .2), (b.x1 - 1, b.y1 - h * .3)), bg((b.x0 + w * .72, b.y0 + 1), (b.x0 + w * .28, b.y1 - 1))]; [pfad(N, b, q, 1.9, z, T, i) for i, q in enumerate(G)]
    tx, ty = b.x + w * .14, b.y + h * .14; a, c = w * .2, h * .2; ph = R.uniform(0, 6); see = [(tx + math.cos(t) * a * (1 + .16 * math.sin(3 * t + ph)), ty + math.sin(t) * c * (1 + .14 * math.sin(2 * t + ph))) for t in (TAU * i / 40 for i in range(40))]
    N.deck('putz', 0x8d8672, ein(see, -.7), z + .1); N.deck('sand', [0x6f6a44, 0xb09a66, 0xd5dde6][T], ein(see, -.35), z + .14); N.deck('schnee' if T == 2 else 'wasser', [0x23585c, 0x2a8088, 0xb4d0de][T], see, z + .18)
    q = 11; Q = kreis(b.x0 + w * .28, b.y1 - h * .27, min(4.4, h * .14), 24); N.deck('pflaster', [0xa8987a, 0xc4a878, 0x8f9296][T], Q, z + .09); beet(N, R, b.x0 + w * .28, b.y1 - h * .27, min(2.4, h * .08))
    turm = s >= 9 and not getattr(k, 'fern', False) and w > 34 and h > 24 and grenze(k, b.x0 + w * .28, b.y0 + h * .6, 12) > 60
    if turm: k.fern = True; fernsehturm(k, N, b.x0 + w * .28, b.y0 + h * .62, T, s)
    elif w > 30: N.zyl('putz', 0xb5ad9c, b.x0 + w * .2, b.y0 + h * .55, 2, z, z + 2.6, 0, 8); N.kegel('blech', 0x3f7765, b.x0 + w * .2, b.y0 + h * .55, 2.6, z + 2.6, z + 4.4, 8)
    weg = [(p[i], p[i + 1]) for p in G for i in range(0, len(p), 2)]
    ok = lambda x, y: math.hypot((x - tx) / (a + 2.4), (y - ty) / (c + 2.4)) > 1 and min(math.hypot(x - u, y - v) for u, v in weg) > 2.4 and math.hypot(x - b.x0 - w * .28, y - b.y1 + h * .27) > 5 and not (turm and math.hypot(x - b.x0 - w * .28, y - b.y0 - h * .62) < 8)
    baeume(N, R, b, int(w * h / (30 if T != 1 else 46)), (1.7, 3.6), 2.6, ok)
    for _ in range(int(w * h / 40)):
        x, y = R.uniform(b.x0 + 2, b.x1 - 2), R.uniform(b.y0 + 2, b.y1 - 2); ok(x, y) and natur.busch(k, x, y, R.uniform(.5, 1), 1 if T == 1 else 0, R, z)
    if T != 2 and w > 20: [natur.hecke(k, *q, R=R) for q in ((b.x0 + 2.2, b.y0 + 2.2, b.x0 + w * .6, b.y0 + 2.2), (b.x0 + w * .4, b.y1 - 2.2, b.x1 - 2.2, b.y1 - 2.2))]
    if T == 0: [beet(N, R, *p, .95) for p in ((b.x0 + w * .5, b.y0 + h * .2), (b.x1 - 4, b.y0 + 4)) if ok(*p)]
def spielfeld(N, x, y, w, h, z, T, n=10):   # a pitch, mown in stripes, its lines
    g = 0x40682a; [N.deck('gras', tone(g, .13 * (i % 2)), eck(x - w / 2 + w * (i + .5) / n, y, w / n, h), z) for i in range(n)]; q = .28; L = lambda *a: N.linie('matt', 0xd5d5cc, *a, q, z + .06)
    a, c, d, e = x - w / 2 + .7, x + w / 2 - .7, y - h / 2 + .7, y + h / 2 - .7; L(a, d, c, d); L(a, e, c, e); L(a, d, a, e); L(c, d, c, e); L(x, d, x, e); N.ring('matt', 0xd5d5cc, kreis(x, y, h * .15, 24), kreis(x, y, h * .15 - q, 24), z + .06, z + .06)
    for g, X in ((1, a), (-1, c)): L(X, y - h * .26, X + g * w * .13, y - h * .26); L(X, y + h * .26, X + g * w * .13, y + h * .26); L(X + g * w * .13, y - h * .26, X + g * w * .13, y + h * .26); N.mbox('glatt', 0xd5d5cc, X - g * .4, y, .8, h * .16, z, z + 1.2, 0)
def b_stadium(k, N, b, R, s):
    platte(N, b); T = k.typ; a, c = min(b.w / 2 - 1.5, 25), min(b.h / 2 - 1.5, 19); x, y = b.x, b.y; m = 64; O = lambda f, g=None: oval(a * f if g is None else a - g, c * f if g is None else c - g, m, x, y); H = 11 + s * .3
    N.ring('fassade', 0x8f979c, O(.97), O(1), 0, H, True); N.deck('matt', 0x3a3c40, O(.8), .5)
    st = 9; di = min(a, c) * .52
    for i in range(st):            # the stands: rows of seats in the owner's colour, stairs between the sectors
        g0, g1 = 2 + (di - 2) * i / st, 2 + (di - 2) * (i + 1) / st; z = H - 1.4 - (H - 3) * i / st; A, B = O(1, g0), O(1, g1)
        for j in range(m): e = j % 8 == 0; col = 0x8c8a84 if e else EIGEN + (35 if (j // 8 + (i > 4)) % 2 else -18); q = (j + 1) % m; N.fl('putz', col, [(*A[j], z), (*A[q], z), (*B[q], z), (*B[j], z)]); N.fl('putz', col if e else EIGEN - 60, [(*B[j], z), (*B[q], z), (*B[q], z - H / st), (*B[j], z - H / st)])
    sx, sy = a - di - .6, c - di - .6; N.deck('gras', 0x40682a, O(1, di + .2), 1.0); spielfeld(N, x, y, sx * 1.62, sy * 1.5, 1.15, T)
    A, B = O(1, -.4), O(1, di * .5)   # the roof: a ring of white membrane on ribs, open in the middle
    for j in range(m): q = (j + 1) % m; col = 0xc4c6c4 if T != 2 else 0xcfd9e4; zz = H + 1.6 - (j % 2) * .5; za = H + 1.6 - (q % 2) * .5; N.fl('glatt' if T != 2 else 'schnee', col, [(*A[j], zz), (*A[q], za), (*B[q], za + 1), (*B[j], zz + 1)])
    for j in range(0, m, 4): N.linie('glatt', 0x6f777c, *A[j], *B[j], .3, H + 1.6, H + 2.9)
    N.ring('glatt', EIGEN, O(1, -.5), O(1, .3), H + 1.75, H + 1.8)
    for u in (-1, 1):
        for v in (-1, 1): X, Y = x + u * a * .78, y + v * c * .78; N.mast(0xb5b9bb, X, Y, .45, 0, H + 11); N.mbox('licht', 0xf4efdf, X, Y, 2.4, 1, H + 10.5, H + 11.5)
    [natur.baum(k, b.x + u * (b.w / 2 - 2.6), b.y + v * (b.h / 2 - 2.6), 2.2, T, R) for u in (-1, 1) for v in (-1, 1)]
def zelt(N, x, y, r, z, c, m=12): P = kreis(x, y, r, m); N.ring('putz', 0xc9c1ae, P, P, 0, z); [N.fl('putz', c if i % 2 else 0xcfc8b6, [(*P[i], z), (*P[(i + 1) % m], z), (x, y, z + r * .75)]) for i in range(m)]; N.mast(0xc9a040, x, y, .12, z + r * .7, z + r * .75 + 2)
def b_fair(k, N, b, R, s):
    T = k.typ; z = rasen(N, b, 1.4); r = min(b.w, b.h) * .4; N.deck('pflaster', PFLASTER[T], kreis(b.x, b.y, r, 36), z + .05); F = [0xa33a24, EIGEN, 0xb8892c, 0x2c6a72]; P = []
    for i, (u, v, q) in enumerate(((-1, -1, 4.2), (1, 1, 3.8), (1, -1, 3.2), (-1, 1, 3.2))): X, Y = b.x + u * (b.w / 2 - 6), b.y + v * (b.h / 2 - 6); zelt(N, X, Y, q, 2.8, F[i], 16 if q > 4 else 12); P.append((X, Y))
    for i in range(14):
        a = TAU * i / 14; X, Y = b.x + math.cos(a) * (r - 1), b.y + math.sin(a) * (r - 1)
        if min(math.hypot(X - p[0], Y - p[1]) for p in P) > 5.5: k.bei(X, Y, a, lambda: markise(N, 0, 0, 2.2, 2.6, 2.2, F[i % 4]))
    baeume(N, R, b, int(b.w * b.h / 90), (1.8, 2.6), 2.6, lambda x, y: math.hypot(x - b.x, y - b.y) > r + 2 and min(math.hypot(x - p[0], y - p[1]) for p in P) > 6)
def markise(N, x, y, w, h, z, c, n=5):   # a stall: striped cloth in two slopes
    for i in range(n):
        u0, u1 = x - w / 2 + w * i / n, x - w / 2 + w * (i + 1) / n; q = c if i % 2 == 0 else 0xcfc8b6
        N.fl('putz', q, [(u0, y - h / 2, z), (u1, y - h / 2, z), (u1, y, z + .8), (u0, y, z + .8)]); N.fl('putz', q, [(u0, y, z + .8), (u1, y, z + .8), (u1, y + h / 2, z), (u0, y + h / 2, z)])
def b_market(k, N, b, R, s):
    platte(N, b, 0x8d8576 if k.typ != 1 else 0xb59c72); F = [0xa33a24, EIGEN, 0xb8892c, 0x2c6a72, 0x3f6a38]; nx = max(1, int((b.w - 4) / 6.6)); ny = max(1, int((b.h - 4) / 6)); hx, hy = (nx // 2, ny // 2)
    for j in range(ny):
        for i in range(nx):
            x, y = b.x0 + 2 + (b.w - 4) * (i + .5) / nx, b.y0 + 2 + (b.h - 4) * (j + .5) / ny
            if R.random() < .1: natur.baum(k, x, y, 2, k.typ, R); continue
            c = R.choice(F); markise(N, x, y, 5, 3.6, 2.5, c)
            for _ in range(5): N.mbox('matt', R.choice((0x7a5a38, 0xa8622a, 0x5f7a30, 0x9a3a2a, 0xc09a3a)), x + R.uniform(-2.6, 2.6), y + R.choice((-1, 1)) * R.uniform(2.1, 2.6), .7, .6, .4, .9, .05)
def halle(N, R, x, y, w, h, z, c, T, saege=False):   # a hall: standing seams, a ridge vent, skylights
    k = N.k
    if saege:
        n = max(2, round(w / 6)); q = w / n; N.mbox('putz', 0x8c8a82, x, y, w, h, 0, z, .1)
        for i in range(n): a = x - w / 2 + i * q; N.fl('blech', c, [(a, y - h / 2, z + 2), (a + q, y - h / 2, z), (a + q, y + h / 2, z), (a, y + h / 2, z + 2)], [(0, 0), (0, q), (h, q), (h, 0)]); N.fl('glas', 0x35586a, [(a + .02, y - h / 2, z), (a + .9, y - h / 2, z + 1.72), (a + .9, y + h / 2, z + 1.72), (a + .02, y + h / 2, z)], [(0, 0), (0, 1), (h, 1), (h, 0)])
        return
    satteldach(N, R, x, y, w, h, z, c, 0, .22, 'blech', 0x8c8a82, 0, .3, False, False); t = z + h * .11
    if T == 2: [N.linie('schnee', 0xcfd9e4, x - w / 2 + 1, y + v * h * .3, x + w / 2 - 1, y + v * h * .3, h * .3, z + h * .05, z + h * .05 + .5) for v in (-1, 1)]
    for i in range(int(w / 5.5)): X = x - w / 2 + 2.8 + i * 5.5; [N.fl('lack', 0x2b4654, [(X + u * .8, y + v * h * g, t - h * g * .22 + .2) for u, g in ((-1, .12), (1, .12), (1, .36), (-1, .36))]) for v in (-1, 1)]; N.zyl('glatt', 0xa5a9aa, X + 2.6, y, .7, t, t + 1.2, .2, 12)
def b_works(k, N, b, R, s):
    T = k.typ; N.box('asphalt', 0x77736b, b.x0, b.y0, b.w, b.h, 0, .4, .1); n = 2 if b.h > 34 else 1; hh = (b.h - 5) / n
    for i in range(n): halle(N, R, b.x0 + 2 + (b.w - 15) / 2, b.y0 + 2 + hh * (i + .5), b.w - 15, hh - 3, 8, EIGEN if i == 0 else R.choice((0x77807f, 0x6b5f50, 0x57646b)), T, saege=i == 1)
    X, Y = b.x1 - 6, b.y0 + 7; N.zyl('putz', 0x7a4630, X, Y, 2.6, 0, 26, 0, 20, 1.9); N.zyl('matt', 0xb5afa4, X, Y, 2.1, 24.5, 27, .1, 20); N.deck('matt', 0x101010, kreis(X, Y, 1.5, 20), 27.05)
    if b.h > 26: [(N.zyl('glatt', 0xb0b3b0, X, b.y0 + 16 + i * 7.4, 3.2, .4, 7, .4, 28), N.zyl('glatt', 0x8b9092, X, b.y0 + 16 + i * 7.4, .6, 7, 7.6, .1, 10)) for i in range(2 if b.h > 38 else 1)]; N.linie('matt', 0x7a4a30, X, b.y0 + 12, b.x1 - 13, b.y0 + 12, .7, 4, 4.7)
    for i in range(3): N.mbox('blech', R.choice((0x8a3a24, 0x2f4f72, 0x3f6a48, EIGEN)), b.x1 - 6, b.y1 - 9 + i * 3, 7, 2.6, .4, 3.1 + 2.6 * (R.random() < .4), .08)
    technik(N, R, b.x0 + 2 + (b.w - 15) / 2, b.y1 - 1.9, b.w - 18, 2.2, .4, .8, False)
def b_clinic(k, N, b, R, s):
    T = k.typ; z = rasen(N, b, 1.4); x, y = b.x, b.y; W = min(b.w - 6, 46); c = 0xb9bcb8
    P = [(-W / 2, -5.5), (-5.5, -5.5), (-5.5, -b.h / 2 + 3), (5.5, -b.h / 2 + 3), (5.5, -5.5), (W / 2, -5.5), (W / 2, 5.5), (5.5, 5.5), (5.5, b.h / 2 - 3), (-5.5, b.h / 2 - 3), (-5.5, 5.5), (-W / 2, 5.5)]; P = [(x + u, y + v) for u, v in P]; H = 11 + s * .4
    N.ring('fassade', c, P, ein(P, .3), 0, H, True); d = flachdach(N, R, ein(P, .3), H, 0xc2c2ba, 0x8f918c, snow=T == 2); helipad(N, x, y, 4.4, d + 1)
    for g in (-1, 1): technik(N, R, x + g * (W / 4 + 2.6), y, W / 2 - 8, 8, d, 1.2, True, T == 2); q = y + g * (b.h / 2 - 6.4); N.mbox('matt', 0xb9b6ae, x, q, 3.6, 3.6, d, d + .3, .05); N.mbox('matt', 0xa3221a, x, q, 2.8, .9, d + .3, d + .36, 0); N.mbox('matt', 0xa3221a, x, q, .9, 2.8, d + .3, d + .37, 0)
    N.deck('asphalt', 0x3a3b3e, eck(b.x1 - 6, b.y1 - 5, 9, 6), z + .04); auto(N, b.x1 - 8, b.y1 - 5, 0, 0xcfd0cb, z); auto(N, b.x1 - 3.6, b.y1 - 5, 0, 0xcfd0cb, z)
    baeume(N, R, b, int(b.w * b.h / 60), (1.8, 3), 2.6, lambda X, Y: (abs(X - x) > 8 and abs(Y - y) > 8) and not (X > b.x1 - 13 and Y > b.y1 - 10) or abs(X - x) > W / 2 + 3)
def b_school(k, N, b, R, s):
    T = k.typ; z = rasen(N, b, 1.4); v = R.choice((-1, 1)); c = 0xb89a6a if T == 1 else R.choice((0x9a5a3c, 0xa89c86, 0x8f959a)); a, e = b.w / 2 - 2.6, b.h / 2 - 2.6
    P = [(-a, -e), (a, -e), (a, -e + 9), (-a + 9, -e + 9), (-a + 9, e), (-a, e)]; P = [(b.x + u * v, b.y + q * v) for u, q in P]; H = 8.5; N.ring('putz', c, P, P, 0, H); d = flachdach(N, R, P, H, c, 0x77746c, snow=T == 2)
    y = b.y + v * (-e + 4.5); technik(N, R, b.x + v * 5, y, 2 * a - 14, 6.6, d, 1, False, T == 2); solar(N, b.x + v * (-a + 4.5) - 3, b.y - e * .6, 6, e * 1.2, d) if T != 2 else 0
    ox, oy = b.x + v * 5, b.y + v * 5; w, h = 2 * a - 14, 2 * e - 14
    if w > 13 and h > 9:
        m = 48; r = h / 2; bahn = lambda q: rund(w - 2 * q, h - 2 * q, r, ox, oy, 11); N.deck('matt', 0x9a4a34, bahn(0), z + .06); [N.ring('matt', 0xc4bdb0, bahn(q), bahn(q + .12), z + .09, z + .09) for q in (.3, 1, 1.7)]; N.deck(BODEN[T], [0x40682a, 0x64742f, 0xcfd9e4][T], bahn(2.3), z + .1); T != 2 and spielfeld(N, ox, oy, w - h * .75, h - 5.4, z + .14, T, 6)
    ok = lambda X, Y: abs(X - ox) > w / 2 + 2 or abs(Y - oy) > h / 2 + 2
    baeume(N, R, b, int(b.w * b.h / 90), (1.8, 2.8), 2.8, lambda X, Y: ok(X, Y) and (X - b.x) * v > -a + 11 and (Y - b.y) * v > -e + 11)
def parkplatz(N, R, x0, y0, w, h, z=.46):   # rows of bays with cars
    N.box('asphalt', 0x37383c, x0, y0, w, h, 0, z, .06); n = int(w / 2.7); m = max(1, int((h + 2) / 13))
    for j in range(2 * m if h > 11 else 1):
        y = y0 + (h * (j // 2 * 2 + 1) / (2 * m) + (-1 if j % 2 else 1) * (h / m / 2 - 2.8) if h > 11 else h - 2.8)
        for i in range(n + 1):
            x = x0 + (w - n * 2.7) / 2 + i * 2.7; N.mbox('matt', 0xc9c8c0, x, y, .18, 4.8, z, z + .03, 0)
            if i < n and R.random() < .72: auto(N, x + 1.35, y, TAU / 4 * R.choice((1, -1)), R.choice(AUTO), z)
def b_mall(k, N, b, R, s):
    T = k.typ; platte(N, b); hh = b.h * .56; y = b.y0 + hh / 2 + 2; W = b.w - 4; c = R.choice((0xa7a49a, 0x959b9e, 0xa09684)); P = rund(W, hh, 2.2, b.x, y, 2); H = 9.5; N.ring('putz', c, P, P, 0, H); d = flachdach(N, R, P, H, c, 0xa09e96, snow=T == 2)
    n = 9                          # a glazed street through the middle
    for i in range(n): a0, a1 = math.pi * i / n, math.pi * (i + 1) / n; r = hh * .13; y0, y1 = y - r * math.cos(a0), y - r * math.cos(a1); z0, z1 = d + .4 + r * .8 * math.sin(a0), d + .4 + r * .8 * math.sin(a1); N.fl('glas', 0x35606e, [(b.x - W * .44, y0, z0), (b.x + W * .44, y0, z0), (b.x + W * .44, y1, z1), (b.x - W * .44, y1, z1)], [(0, r * a0), (W * .88, r * a0), (W * .88, r * a1), (0, r * a1)])
    N.mbox('glatt', EIGEN, b.x, b.y0 + hh + 1, 11, 3.2, 0, H + 1.4, .15); [technik(N, R, b.x, y + g * hh * .31, W - 4, hh * .24, d, 1.4, False, T == 2) for g in (-1, 1)]
    parkplatz(N, R, b.x0 + 2, b.y0 + hh + 4, b.w - 4, b.h - hh - 6)
def b_graves(k, N, b, R, s):
    z = rasen(N, b, 1.3); T = k.typ; q = [0xa8987a, 0xc4a878, 0x8f9296][T]; N.linie('sand' if T < 2 else 'pflaster', q, b.x, b.y0, b.x, b.y1, 2, z + .04); N.linie('sand' if T < 2 else 'pflaster', q, b.x0, b.y, b.x1, b.y, 2, z + .05); y = b.y0 + 4
    while y < b.y1 - 3:
        x = b.x0 + 4
        while x < b.x1 - 3:
            if abs(x - b.x) > 2.4 and abs(y - b.y) > 2.4 and R.random() < .75 and not (x < b.x0 + 15 and y < b.y0 + 12): N.mbox('putz', R.choice((0x8f8f8a, 0x6d6d6a, 0xa5a39b)), x, y, 1.1, .4, z, z + 1.2, .05); N.deck('gras', 0x4a5f2c if R.random() < .7 else 0x6d5a3a, eck(x, y + 1.1, 1, 1.6), z + .1)
            x += 2.4
        y += 3.6
    satteldach(N, R, b.x0 + 8, b.y0 + 7, 10, 6.5, 4.4, 0x474c57, T, .9, 'ziegel', 0xb5aa92, 0, .3, False, False); N.mbox('putz', 0xb5aa92, b.x0 + 3.4, b.y0 + 7, 3, 3, 0, 8); N.kegel('ziegel', 0x474c57, b.x0 + 3.4, b.y0 + 7, 2.3, 8, 14); baeume(N, R, b, int(b.w * b.h / 110), (2.4, 3.6), 3, lambda X, Y: abs(X - b.x) > 3 and abs(Y - b.y) > 3 and not (X < b.x0 + 16 and Y < b.y0 + 13)); T != 2 and [natur.hecke(k, *q, R=R) for q in ((b.x0 + 1.6, b.y0 + 1.6, b.x1 - 1.6, b.y0 + 1.6), (b.x0 + 1.6, b.y1 - 1.6, b.x1 - 1.6, b.y1 - 1.6), (b.x1 - 1.6, b.y0 + 2, b.x1 - 1.6, b.y1 - 2))]
def beete(N, R, x, y, w, h, z, T=0):   # a kitchen garden: rows of different plants
    n = max(2, int(h / .95)); N.deck('matt', 0x5d4630, eck(x, y, w, h), z + .03)
    for i in range(n): Y = y - h / 2 + h * (i + .5) / n; c = R.choice((0x4f7030, 0x6d8a38, 0x3f5f2a, 0x8a8a3a, 0x7a4a5a)) if i % 3 == 0 or 'c' not in locals() else c; N.linie('gras', c, x - w / 2 + .3, Y, x + w / 2 - .3, Y, .55, z, z + R.uniform(.3, .6))
def b_plots(k, N, b, R, s):
    T = k.typ; z = rasen(N, b, 1.2); n = max(2, round(b.w / 11)); cw = (b.w - 3) / n
    for j in range(2):
        for i in range(n):
            X, Y = b.x0 + 1.5 + cw * (i + .5), b.y0 + b.h * (.27 + .46 * j); beete(N, R, X, Y - (3 if j else -3) * .5, cw * .74, b.h * .27, z)
            satteldach(N, R, X + R.uniform(-.2, .2) * cw, b.y1 - 4.4 if j else b.y0 + 4.4, 4, 3, 2.4, satt(R.choice((0xa04a2c, 0x5a6470, 0x7a5a3a))), T, .6, 'ziegel', 0x8a6a48, 0, .3, False, False); natur.baum(k, X + cw * .36, Y + b.h * .1 * (1 if j else -1), 1.6, T, R); natur.busch(k, X - cw * .38, Y, .8, 0, R)
            i and T != 2 and natur.hecke(k, X - cw / 2, Y - b.h * .2, X - cw / 2, Y + b.h * .2, .6, 1.1, R)
def b_castle(k, N, b, R, s):       # the old citadel fills its block: curtain walls with a walk, towers, the keep with the owner's roof
    T = k.typ; platte(N, b, tone(PFLASTER[T], -.05)); c = 0xb5976a if T == 1 else 0x958c7c; w, h = min(b.w - 7, 52), b.h - 7; x, y = b.x, b.y; H = 9
    A, B, C = eck(x, y, w, h), eck(x, y, w - 1.1, h - 1.1), eck(x, y, w - 4.6, h - 4.6); N.ring('putz', c, A, A, 0, H); N.ring('putz', tone(c, .15), A, B, H, H + .02); N.ring('putz', c, B, B, H, H - 1); N.ring('pflaster', tone(c, .05), B, C, H - 1, H - 1); N.ring('putz', tone(c, -.1), C, C, H - 1, 0); N.deck('pflaster' if T != 0 else 'gras', [0x5b6f33, 0xb59c72, 0xa7a9ac][T], C, .5)
    for i in range(int((w + h) / 1.1)):   # battlements
        t = i * 2.2; t < w and [N.mbox('putz', tone(c, .15), x - w / 2 + t + .6, y + g * (h / 2 - .28), 1.1, .56, H, H + 1, 0) for g in (-1, 1)]; t < h and [N.mbox('putz', tone(c, .15), x + g * (w / 2 - .28), y - h / 2 + t + .6, .56, 1.1, H, H + 1, 0) for g in (-1, 1)]
    for u in (-1, 1):
        for v in (-1, 1): X, Y = x + u * w / 2, y + v * h / 2; N.zyl('putz', tone(c, .05), X, Y, 3.3, 0, 14, .1, 20); N.zyl('putz', tone(c, .15), X, Y, 3.7, 13, 14.2, .1, 20); N.kegel('ziegel', c if T == 1 else 0x474c57, X, Y, 3.5, 14.2, 21, 18); N.mast(EIGEN, X, Y, .2, 21, 24)
    a = min(w, h) * .42; satteldach(N, R, x - w * .12, y - h * .08, a * 1.25, a, 15, EIGEN, T if T == 2 else 0, .8, 'blech', c, a * .4, .4, False, False); N.mbox('putz', tone(c, .08), x - w * .12 - a * .62, y - h * .08, 5, 5, 0, 23, .15); N.kegel('ziegel' if T != 1 else 'putz', 0x474c57 if T != 1 else c, x - w * .12 - a * .62, y - h * .08, 3.7, 23, 31)
    satteldach(N, R, x + w * .3, y + h * .24, w * .28, 6, 6, 0x7a3f2a, T, .8, 'ziegel', c, 0, .3, False); satteldach(N, R, x + w * .34, y - h * .22, 6.5, h * .32, 6, 0x7a3f2a, T, .8, 'ziegel', c, 0, .3, True)
    N.mbox('putz', tone(c, .1), x - w * .12, y + h / 2, 8, 5, 0, 12, .15); N.mbox('matt', 0x3a2a1c, x - w * .12, y + h / 2 + 2.7, 3.2, 2.2, .3, .7, 0); baeume(N, R, b, 3, (1.8, 2.6), 9, lambda X, Y: abs(Y - y - h * .3) < 3 and X < x)
    for X in np.arange(b.x0 + 4, b.x1 - 2, 6.4): [natur.baum(k, X, Y, 1.8, T, R) for Y in (b.y0 + 1.9,)]
def b_sun(k, N, b, R, s):
    N.box('sand' if k.typ == 1 else 'gras', LAND[k.typ][0], b.x0, b.y0, b.w, b.h, 0, .3, .1); y = b.y0 + 3
    while y < b.y1 - 4:
        x = b.x0 + 2
        while x < b.x1 - 6:
            N.fl('glas', 0x1c3566, [(x, y, 3), (x + 6.4, y, 3), (x + 6.4, y + 3.2, 1.2), (x, y + 3.2, 1.2)], [(0, 0), (6.4, 0), (6.4, 3.4), (0, 3.4)]); N.linie('glatt', 0xa5a9aa, x, y, x + 6.4, y, .2, 2.95, 3.1); x += 7
        y += 5.6
    N.mbox('putz', 0xb5a88e, b.x1 - 4, b.y1 - 3, 4, 2.6, 0, 3, .1, 'kies', 0x77746c)
def b_high(k, N, b, R, s): platte(N, b, tone(PFLASTER[k.typ], -.06))
def b_court(k, N, b, R, s):
    platte(N, b, tone(PFLASTER[k.typ], -.1)); T = k.typ
    if b.w > 26 and b.h > 26:
        w, h = b.w - 21, b.h - 21; gr = R.random() < .75; N.mbox('gras' if gr and T == 0 else BODEN[T] if gr else 'pflaster', LAND[T][1] if gr else 0x8f897c, b.x, b.y, w, h, .3, .55, .05); gr and N.linie('pflaster', 0x9d978a, b.x - w / 2, b.y, b.x + w / 2, b.y, 1, .6)
        for _ in range(int(w * h / 42)): x, y = b.x + R.uniform(-.42, .42) * w, b.y + R.uniform(-.42, .42) * h; natur.baum(k, x, y, R.uniform(1.4, 2.6), T, R) if R.random() < .7 else natur.busch(k, x, y, .9, 0, R)
def garten(k, N, R, x, y, w, h, T, haus=None, zaun=True):   # a garden round a house: lawn, hedge, beds, a pool, a car on its drive
    z = .16 + k.lage() * .5; c = R.choice([(0x55702c, 0x5f7434, 0x4a6428, 0x6b7a3a), (0xb08e56, 0xbc9a62, 0x7a7a3a), (0xe0e7ef, 0xd8e1eb)][T]); N.deck('gras' if T == 0 or c == 0x7a7a3a else BODEN[T], c, eck(x, y, w, h), z)
    if zaun and T != 2 and R.random() < .75:
        S = [(x - w / 2, y - h / 2, x + w / 2, y - h / 2), (x + w / 2, y - h / 2, x + w / 2, y + h / 2), (x + w / 2, y + h / 2, x - w / 2, y + h / 2), (x - w / 2, y + h / 2, x - w / 2, y - h / 2)]
        for q in S:
            if R.random() < .72: natur.hecke(k, *q, w=.55, h=R.uniform(.9, 1.4), R=R) if T == 0 else N.linie('putz', 0xb3966a, *q, .5, 0, 1.3)
    elif T == 2: [N.linie('matt', 0x5a4636, x - w / 2, y + g * h / 2, x + w / 2, y + g * h / 2, .2, 0, 1) for g in (-1, 1)]
    f = R.random(); ecken = [(x + u * w * .34, y + v * h * .36) for u in (-1, 1) for v in (-1, 1)]; R.shuffle(ecken); hs = haus or (x, y, 0, 0); ecken = [q for q in ecken if abs(q[0] - hs[0]) > hs[2] / 2 + 1 or abs(q[1] - hs[1]) > hs[3] / 2 + 1]
    for i, (X, Y) in enumerate(ecken):
        g = R.random()
        if g < .22 and T != 2 and i == 0: N.k.bei(X, Y, 0, lambda: (N.mbox('pflaster', 0xb0a48c, 0, 0, 5, 3.4, z, z + .12, 0), N.deck('wasser', 0x2f97a8, rund(3.8, 2.3, .8), z + .15)))
        elif g < .4: natur.baum(k, X, Y, R.uniform(1.5, 2.6), T, R)
        elif g < .55 and T == 0: beete(N, R, X, Y, 3.4, 2.6, z)
        elif g < .7: auto(N, X, Y, R.choice((0, TAU / 4)), R.choice(AUTO), z)
        elif g < .85: natur.busch(k, X, Y, R.uniform(.6, 1.1), 1 if T == 1 else 0, R)
def b_gardens(k, N, b, R, s): rasen(N, b, 1.1)

class Block:
    def __init__(b, o): b.k, b.x0, b.y0, b.x1, b.y1 = o['k'], o['x0'], o['y0'], o['x1'], o['y1']; b.mass()
    def mass(b): b.w, b.h, b.x, b.y = b.x1 - b.x0, b.y1 - b.y0, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2
    def teil(b, x0, x1, k=None): q = Block(dict(k=k or b.k, x0=x0, y0=b.y0, x1=x1, y1=b.y1)); return q
def zeile(k, N, R, b, s):          # houses round a block of our own (where the painter left one nearly empty)
    T = k.typ; k.blk = 'court'; b_court(k, N, b, R, s); dp = 9; F = [0x9a4a2e, 0x8a3f2a, 0x4a4f5a, 0x6e3d2e, 0xa8572f]
    def reihe(L, x, y, a):
        def f():
            u = -L / 2
            while u < L / 2 - 4: w = R.uniform(8, 12.5); w = L / 2 - u if L / 2 - u - w < 6 else w; k.R = random.Random(R.random()); (clay(k, u + w / 2, 0, w - .4, dp, 0, R.choice((0xe3bf90, 0xd9ac7a, 0xeedbb8)), R.random()) if T == 1 else house(k, u + w / 2, 0, w - .3, dp, 0, R.choice(F), 4 + R.random() * 1.5)); u += w
        k.bei(x, y, a, f)
    reihe(b.w - 1, b.x, b.y0 + dp / 2 + .5, 0); reihe(b.w - 1, b.x, b.y1 - dp / 2 - .5, 0)
    if b.h > 2 * dp + 7: [reihe(b.h - 2 * dp - 2, b.x + g * (b.w / 2 - dp / 2 - .5), b.y, TAU / 4) for g in (-1, 1)]

# ---------------------------------------------------------------- the town
def rausch(R, w, h, sc):           # soft noise 0 … 1 on a grid
    a, b = int(w / sc) + 3, int(h / sc) + 3; g = np.array([[R.random() for _ in range(a)] for _ in range(b)]); y, x = np.arange(h) / sc, np.arange(w) / sc; i, j = y.astype(int), x.astype(int); v, u = (y - i)[:, None], (x - j)[None]; v, u = v * v * (3 - 2 * v), u * u * (3 - 2 * u)
    return (g[i][:, j] * (1 - u) + g[i][:, j + 1] * u) * (1 - v) + (g[i + 1][:, j] * (1 - u) + g[i + 1][:, j + 1] * u) * v
def land(k, F, R, weit, dicht=1.):  # the ground: full round the blocks, frays into tufts, nothing at the edge of the sheet. F: [(x, y, half w, half h, cos, sin)]
    T = k.typ; st = 2; W, H = k.w // st + 1, k.h // st + 1; Y, X = np.mgrid[0:H, 0:W] * float(st); D = np.full((H, W), 1e9)
    for x, y, a, b, c, s in F: u, v = X - x, Y - y; p, q = np.abs(u * c + v * s) - a, np.abs(v * c - u * s) - b; D = np.minimum(D, np.hypot(np.maximum(p, 0), np.maximum(q, 0)))
    n = rausch(R, W, H, 9) * .65 + rausch(R, W, H, 4) * .35; r = np.hypot(X - k.w / 2, Y - k.h / 2) / (k.w / 2); A = np.clip(1.12 - (D - 1.5) / (weit * (.35 + 1.5 * n)), 0, 1) * np.clip((.985 - r) / .09, 0, 1) * dicht * (.8 + .2 * np.clip(1 - D / 5, 0, 1))
    lin = lambda c: np.array([((v / 255 + .055) / 1.055) ** 2.4 for v in (c >> 16 & 255, c >> 8 & 255, c & 255)]); m = rausch(R, W, H, 7)[..., None]; c0, c1, c2 = map(lin, LAND[T]); C = c0 * (1 - m) + c1 * m; t = np.clip(D / weit, 0, 1)[..., None] * .7; C = C * (1 - t) + c2 * t
    v = np.stack([X.ravel(), -Y.ravel(), np.full(X.size, .015)], 1); i = (np.arange(H - 1)[:, None] * W + np.arange(W - 1)[None]).ravel(); q = np.stack([i, i + W, i + W + 1, i + 1], 1); a = np.concatenate([C, A[..., None]], 2).reshape(-1, 4); q = q[a[q, 3].max(1) > .02]
    from teile._netz import stoff
    k.flaechen('land', v, q.ravel().astype(np.int32), np.arange(0, q.size, 4, dtype=np.int32), stoff(k, BODEN[T]), a[q.ravel()], np.zeros((q.size, 2))); return D, A
def feld(k, N, R, x, y, w, h):     # a field in rows
    T = k.typ; art = R.randrange(4) if T == 0 else R.choice((0, 2, 3)); c = [(0xa88d44, 0x9a7f3a), (0x475a2a, 0x3d4d25), (0x5f4a34, 0x523f2c), (0x566630, 0x6a5c42)][art]; k0 = k.lage() * .4; n = int(h / (1.05 if art != 3 else 1.9)); e = [(R.uniform(-1, .3), R.uniform(-.3, 1)) for _ in range(n)]
    N.deck('gras', c[1], eck(x, y, w + .6, h + .6), .12 + k0)
    for i in range(n): Y = y - h / 2 + h * (i + .5) / n; N.linie('gras', c[0], x - w / 2 + e[i][0], Y, x + w / 2 + e[i][1], Y, h / n * .62, .1, [.75, .4, .3, 1][art] + k0)
    R.random() < .5 and T == 0 and natur.hecke(k, x - w / 2, y - h / 2 - .8, x + w / 2, y - h / 2 - .8, .7, 1.6, R)
def strassen(k, N, o, s, R):
    T = k.typ; gross = s >= 4; asp = 0x4a4b4d; ha = asp if gross else (0x9a7c50 if T == 1 else 0x57554f if T == 0 else 0x4a4a4b); ne = (0xa08258 if T == 1 and s < 9 else asp if s >= 5 else 0x7d705c if T == 0 else 0x5a5856); (WU, wu, WV, wv), L = o['haupt'], o['neben']
    bord = [0x8d887c, 0xb39a70, 0x9a9da2][T]; fr = 'pflaster'; lagen = [(q, w) for q, w, _ in L]
    HA = ((WU, wu), (WV, wv)); E = []; S = []   # two blocks tell of the same street; and each layer lies above the last: faces in one plane would shade each other black
    for q, w in lagen:
        a, b = (q[0], q[1]), (q[-2], q[-1])
        if any(min(max(math.dist(a, c), math.dist(b, d)), max(math.dist(a, d), math.dist(b, c))) < 2.5 for c, d, _, _, _ in S): continue
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); l = math.dist(a, b) / 2; zu = {e[4] for e in S if math.dist(m, ((e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2)) < l + math.dist(e[0], e[1]) / 2 + 9}
        S.append((a, b, q, w, next(i for i in range(99) if i not in zu)))
        for c in (a, b):
            f = next((e for e in E if math.dist(e[0], c) < 3), None)
            if f: f[1] = max(f[1], w)
            else: E.append([c, w])
    lagen = [(q, w) for _, _, q, w, _ in S]
    for _, _, q, w, i in S: N.streifen(fr, bord, q, w + 2.4, .07 + i * .005); N.streifen('asphalt', ne, q, w, .166 + i * .004)
    for j, ((X, Y), w) in enumerate(E): N.deck(fr, bord, kreis(X, Y, w / 2 + 1.2, 16), .13 + j % 7 * .003); N.deck('asphalt', ne, kreis(X, Y, w / 2, 16), .204 + j % 7 * .003)
    for i, (q, w) in enumerate(HA): N.streifen(fr, bord, q, w + 2.6, .15 + i * .006); N.streifen('asphalt', ha, q, w, .225 + i * .006)
    if T == 2: # snow ploughed to the kerbs, wheel tracks left in the slush
        for q, w in lagen + [(WU, wu), (WV, wv)]:
            for g in (-1, 1): wall(N, R, q, w, g, [e[0] for e in E] + ([mitte(WU, WV)] if gross else []))
    kz = [(x, y, a) for x, y, a in o['kreuz'] if any(min(math.hypot(q[0] - x, q[1] - y), math.hypot(q[-2] - x, q[-1] - y)) < 2.5 for q, _, _ in L)] + [(*mitte(WU, WV), 0), (*mitte(WU, WV), 1)]
    nah = lambda x, y, d: any(math.hypot(x - a, y - b) < d for a, b, _ in kz)
    def entlang(q, st, fn, t0=0):
        i, t = 0, t0
        while i + 3 < len(q):
            l = math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1])
            if t >= l: t -= l; i += 2; continue
            u, v = (q[i + 2] - q[i]) / l, (q[i + 3] - q[i + 1]) / l; fn(q[i] + u * t, q[i + 1] + v * t, u, v); t += st
    if gross:
        W = 0xb9b7ae
        for q, w in ((WU, wu), (WV, wv)): entlang(q, 5, lambda x, y, u, v: nah(x, y, 7) or N.linie('matt', W, x - u * 1.2, y - v * 1.2, x + u * 1.2, y + v * 1.2, .34, .26)); s >= 7 and [entlang(q, 2, lambda x, y, u, v: nah(x, y, 7) or N.linie('matt', W, x - u - v * g, y - v + u * g, x + u - v * g, y + v + u * g, .16, .26)) for g in (-w / 2 + .5, w / 2 - .5)]
        if s >= 6 and T != 2 or s >= 9:
            for x, y, a in kz:
                q, w = ((WV, wv) if a else (WU, wu)); j = min(range(0, len(q) - 3, 2), key=lambda i: math.hypot((q[i] + q[i + 2]) / 2 - x, (q[i + 1] + q[i + 3]) / 2 - y)); l = math.hypot(q[j + 2] - q[j], q[j + 3] - q[j + 1]); u, v = (q[j + 2] - q[j]) / l, (q[j + 3] - q[j + 1]) / l
                for g in (-1, 1): X, Y = x + u * 5.6 * g, y + v * 5.6 * g; [N.linie('matt', W, X - v * d - u, Y + u * d - v, X - v * d + u, Y + u * d + v, .5, .27) for d in np.arange(-w / 2 + .7, w / 2 - .3, 1.05)]
        lampe = lambda w: lambda x, y, u, v: [None if nah(x, y, 6) else (N.mast(0x4a4e52, x - v * g * (w / 2 + .8), y + u * g * (w / 2 + .8), .13, 0, 7), N.linie('glatt', 0x4a4e52, x - v * g * (w / 2 + .8), y + u * g * (w / 2 + .8), x - v * g * (w / 2 - 1), y + u * g * (w / 2 - 1), .14, 6.9, 7.1), N.linie('licht', 0xf0e6c8, x - v * g * (w / 2 - .3), y + u * g * (w / 2 - .3), x - v * g * (w / 2 - 1.3), y + u * g * (w / 2 - 1.3), .4, 6.8, 7.15)) for g in ((1, -1)[int(x + y) & 1],)]
        entlang(WU, 11, lampe(wu), 4); entlang(WV, 11, lampe(wv), 5)
    if s >= 3:                     # cars at the kerbs of the side streets
        for q, w in lagen:
            g = R.choice((-1, 1)); n = len(q); E = [(q[0], q[1]), (q[-2], q[-1])]
            w <= 5 and entlang(q, 5, lambda x, y, u, v: R.random() < (.2 + .035 * s) and min(math.hypot(x - a, y - b) for a, b in E) > 8 and auto(N, x - v * g * (w / 2 - 1.1), y + u * g * (w / 2 - 1.1), math.atan2(v, u), R.choice(AUTO), .16), 2)
def wall(N, R, q, w, g, frei, luecke=6.5):   # a bank of ploughed snow along one kerb, open at the crossings
    alt = None
    for i in range(0, len(q) - 3, 2):
        l = math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]) or 1; u, v = (q[i + 2] - q[i]) / l, (q[i + 3] - q[i + 1]) / l; n = max(1, round(l / 1.3))
        for j in range(n):
            t = l * j / n; X, Y = q[i] + u * t, q[i + 1] + v * t
            if min((math.hypot(X - a, Y - b) for a, b in frei), default=99) < luecke or R.random() < .03: alt = None; continue
            d = [w / 2 - R.uniform(-.1, .75), w / 2 + R.uniform(.15, .5), w / 2 + R.uniform(.9, 1.5)]; P = [(X - v * g * e, Y + u * g * e, z) for e, z in zip(d, (.2, R.uniform(.55, 1.1), .35))]
            if alt: [N.fl('schnee', 0xcdd6e1, [alt[m], P[m], P[m + 1], alt[m + 1]]) for m in (0, 1)]
            alt = P
def mitte(A, B): return min(((A[i], A[i + 1]) for i in range(0, len(A), 2)), key=lambda p: min(math.hypot(p[0] - B[j], p[1] - B[j + 1]) for j in range(0, len(B), 2)))
ROH = {'rect', 'disc', 'poly', 'line', 'ring', 'dash', 'conc', 'gable', 'hip', 'cone', 'chimney', 'truck', 'tank', 'pad', 'dome', 'road', 'flat'}
def sparsam(k):                    # measured on stage 8: less than half the time of the usual settings, the difference is not to be seen
    C = k.S.cycles; C.adaptive_threshold = .08; C.adaptive_min_samples = 8; C.max_bounces = 2; C.diffuse_bounces = 1; C.denoising_prefilter = 'FAST'; C.denoising_quality = 'BALANCED'
@teil('plan:city')
def stadt(k, rec):
    from kern import TEILE
    N = netz(k); s = k.stufe = rec['s']; T = k.typ; P = rec['parts']; R = random.Random(rec.get('seed') or 0 + s * 101 + T); BL = {}; F = []; k.blk = ''; k.blkn = 0
    welt = lambda p, x, y: (p['tx'] + p['a'] * x - p['b'] * y, p['ty'] + p['b'] * x + p['a'] * y)
    for p in P:
        if p['part'] == 'block': b = Block(p['args'][0]); BL[p['blk']] = (b, p); F.append((*welt(p, b.x, b.y), b.w / 2, b.h / 2, p['a'], p['b']))
        elif p.get('blk') is None and p['part'] in ('house', 'clay'): x, y, w, h, a = p['args'][:5]; t = math.atan2(p['b'], p['a']) + a; F.append((*welt(p, x, y), w / 2 + 4, h / 2 + 4, math.cos(t), math.sin(t)))
        elif p['part'] == 'road': q = p['args'][0]; F += [(*welt(p, q[i], q[i + 1]), 3, 3, 1, 0) for i in range(0, len(q), 2)]
    for p in P:
        if p.get('blk') is None and p['part'] == 'rect' and isinstance(p['args'][4], dict) and p['args'][2] in (19, 21): a = p['args']; F.append((*welt(p, a[0] + a[2] / 2, a[1] + a[3] / 2), a[2] / 2 - 2, a[3] / 2 - 2, p['a'], p['b']))
    D, A = land(k, F, R, 13 if s < 2 else 19)
    k.himmel = .62 + .055 * s; k.vorher = lambda: sparsam(k)
    # ---- blocks and what stands in them
    for i, (b, p) in BL.items():
        k.rahmen(p); k.blk, k.blkn = b.k, hsh(round(b.x / 9), round(b.y / 9), 3); q = random.Random(int(k.blkn * 1e6)); teile = [b]
        if b.w > 54 and b.k in ('castle', 'school', 'clinic', 'park', 'works', 'market'):   # too wide for it: a lane, houses beside it
            m = b.x0 + b.w * q.uniform(.42, .48); teile = [b.teil(m + 2.2, b.x1), b.teil(b.x0, m - 2.2, 'court+' if s >= 3 and b.k != 'park' else 'park')]; N.box('asphalt', 0x3c3d40, m - 2.2, b.y0, 4.4, b.h, 0, .2, 0)
        for t in teile:
            k.R = q; k.blk = t.k
            if t.k == 'court+': zeile(k, N, q, t, s)
            else: globals()['b_' + t.k](k, N, t, q, s)
    for i, p in enumerate(P):
        n = p['part']; bk = p.get('blk'); a = [v for v in p['args']]
        while a and a[-1] is None: a.pop()
        k.R = random.Random(i * 7919 + k.w); k.rahmen(p)
        if n == 'strassen': strassen(k, N, a[0], s, R); continue
        if n in ('block', 'land') or (bk is not None and bk < 0): continue
        art = BL[bk][0].k if bk in BL else ''; k.blk = art; k.blkn = hsh(round(BL[bk][0].x / 9), round(BL[bk][0].y / 9), 3) if art else 0
        if art in ('high', 'court', 'gardens'):
            if n == 'flat':
                x, y, w, h, z, c = a[:6]
                if art == 'high': sockel(N, k.R, x, y, w, h, z + 1.5, T, 0x6f7a80) if z == 5 else altbau(k, x, y, w, h, z * (1 + .03 * s), c)
                elif z > 4: blockrand(k, N, k.R, x, y, w, h, z + 3 + s * .3, c)
            elif n == 'rect' and art == 'high' and a[4] == rec_grund(P, 1): x, y, w, h = a[0] + a[2] / 2, a[1] + a[3] / 2, a[2], a[3]; N.mbox('putz', 0x8f887a, x, y, w, h, .3, .8, .1, BODEN[T], LAND[T][0]); T != 2 and natur.hecke(k, x - w / 2 + .6, y + h / 2 - .7, x + w / 2 - .6, y + h / 2 - .7, .7, 1.2, k.R); [natur.baum(k, x + k.R.uniform(-.38, .38) * w, y + k.R.uniform(-.36, .3) * h, k.R.uniform(1.5, 2.6), T, k.R) for _ in range(int(w * h / 38))]
            elif n == 'house' and art == 'gardens': haus_im_garten(k, N, k.R, a, T, BL[bk][0])
            elif n == 'clay' and art == 'gardens': garten(k, N, k.R, a[0], a[1], min(14, a[2] + 5), 12, T, (a[0], a[1], a[2], a[3])); clay(k, *a)
            elif n not in ROH and n in TEILE: TEILE[n](k, *a)
            continue
        if art: continue           # (its block has laid it out itself)
        if n == 'road': weg(k, N, a[0], a[1], T, s)
        elif n == 'rect' and a[2] in (19, 21) and isinstance(a[4], dict): feld(k, N, k.R, a[0] + a[2] / 2, a[1] + a[3] / 2, a[2], a[3])
        elif n in ('gable', 'flat') and s < 2 and not getattr(k, 'kirche', False): k.kirche = True; gotteshaus(k, a[0], a[1], (a[2] / 27 if n == 'gable' else a[2] / 22) * 1.15, False)
        elif n in ('house', 'clay'):
            r = k.R; w, h = a[2] + r.uniform(6, 10), a[3] + r.uniform(6, 9); q = list(a); k.bei(a[0], a[1], a[4], lambda: garten(k, N, r, 0, 0, w, h, T, (0, 0, a[2], a[3]), a[2] > 7)); (house if n == 'house' else clay)(k, *a)
        elif n == 'tree': gleis(k, a[0] + p['tx'], a[1] + p['ty']) or natur.baum(k, *a)   # (a tree out here is never turned)
    # ---- bushes and young trees where town turns into land
    from mathutils import Matrix
    k.M = Matrix(((1, 0, 0, 0), (0, -1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))); n = 0
    for _ in range(900):
        x, y = R.uniform(8, k.w - 9), R.uniform(8, k.h - 9); d, al = D[int(y / 2), int(x / 2)], A[int(y / 2), int(x / 2)]
        if d < 2.5 or al < .04 or gleis(k, x, y) or n > 40 + s * 9 or R.random() > .25 + al * .5: continue
        n += 1; f = R.random(); r = R.uniform(.5, 1.3)
        if T == 2: natur.setz(k, 'schneetanne', x, y, r * 1.5, 1.2, R) if f < .5 else N.zyl('schnee', 0xcdd7e2, x, y, r, 0, r * .5, 0, 9, r * .4)
        elif T == 1: natur.busch(k, x, y, r * .8, 1, R) if f < .7 else N.zyl('matt', 0x8a7048, x, y, r * .6, 0, r * .5, 0, 6, r * .3)
        else: natur.busch(k, x, y, r, 0, R)
def gleis(k, x, y): return abs(x - k.w / 2) < 15 or abs(y - k.h / 2) < 15   # the railway comes in along the middle row and column (src/06s_schiene.js): nothing stands there outside the blocks
def rec_grund(P, i): return next((p['args'][0]['grund'][i] for p in P if p['part'] == 'land'), -1)
def weg(k, N, q, w, T, s):         # a village road: packed earth or worn asphalt, its edges in the grass
    c = [0x7d6f58, 0xa08258, 0x6b6a6c][T]; N.streifen('sand', tone(c, -.08), q, w + 1.6, .06 + k.lage() * .1); N.streifen('sand' if T else 'asphalt', c, q, w, .1 + k.lage() * .1)
    for g in (-1, 1): [N.linie('asphalt', tone(c, -.22), q[i] + g * 1, q[i + 1] + g * .4, q[i + 2] + g * 1, q[i + 3] + g * .4, .5, .16) for i in range(0, len(q) - 3, 2)] if T != 0 else None
    if T == 2:
        for g in (-1, 1): wall(N, k.R, q, w, g, [])
def haus_im_garten(k, N, R, a, T, b):
    x, y, w, h, an = a[:5]; n = max(1, round(b.w / 15)); cw = b.w / n - 1; hh = (b.h / 2 if b.h > 27 else b.h) - 2.4; Y = b.y0 + 1.2 + hh / 2 if y < b.y or b.h <= 27 else b.y1 - 1.2 - hh / 2; garten(k, N, R, x, Y, cw, hh, T, (x, y, w, h)); N.linie('pflaster', PFLASTER[T], x + w * .3, y, x + w * .3, b.y0 if y < b.y else b.y1, 1.2, .66); house(k, *a)
def blockrand(k, N, R, x, y, w, h, z, c):   # one modern block round its own court
    T = k.typ; c = satt(c, .78); P, Q = eck(x, y, w, h), eck(x, y, w - 20, h - 20)
    if w < 26 or h < 26: altbau(k, x, y, w, h, z, c); return
    N.ring('fassade', c, P, P, 0, z, True); a, b = ein(P, .5), ein(Q, -.5); d = z - .9; r = R.choice(DACHF); N.ring('putz', tone(c, .12), P, a, z, z + .03); N.ring('putz', tone(c, -.1), a, a, z, d); N.ring('schnee' if T == 2 else 'kies', 0xcfd9e4 if T == 2 else r, a, b, d, d); N.ring('putz', tone(c, -.1), b, b, d, z); N.ring('putz', tone(c, .12), b, Q, z, z + .03); N.ring('fassade', c, Q, Q, z, 0, True)
    N.deck('gras' if T == 0 else BODEN[T], LAND[T][1], Q, .6); [natur.baum(k, x + R.uniform(-.3, .3) * (w - 20), y + R.uniform(-.3, .3) * (h - 20), 2, T, R) for _ in range(3)]
    for g in (-1, 1): technik(N, R, x, y + g * (h / 2 - 5), w - 5, 7, d, 1.2, False, T == 2); technik(N, R, x + g * (w / 2 - 5), y, 7, h - 22, d, 1.2, False, T == 2)
