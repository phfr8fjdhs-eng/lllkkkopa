"""Ships in 3D (bow at +x): the warships by model, merchants and tankers, the landing craft, submarines, carriers, and what
stands and turns on their decks. Outlines, lengths and the places of guns, tubes and launchers are those of
src/06n_oben.js (O.UNITS, O.TURRETS, O.TUBES, O.BOX), because the game puts its moving turrets there."""
import math, random
from kern import teil, tone, OWN
from formen import *
PI = math.pi
# ---------------------------------------------------------------- paint
RUMPF, HAUS, HELL, DECK, WEISS, ROST = 0x59646e, 0x707b85, 0x87929b, 0x3a434b, 0xdfe2e0, 0x7c4535
def rumpfstoff(k, c=RUMPF): return stoff(k, c, rough=.5, metal=.1, var=.1, schmutz=.3, streif=.25)
def haus(k, c=HAUS): return stoff(k, c, rough=.5, metal=.05, var=.07, schmutz=.22, platten=(2.6, 1.5), fuge=.38, streif=.2)
def deck(k, c=DECK): return stoff(k, c, rough=.85, var=.14, schmutz=.35, platten=(5.5, 2.6), fuge=.3, streif=.2)
def holz(k, c=0x9a7f5b): return stoff(k, c, rough=.8, var=.1, schmutz=.25, planken=.62, fuge=.42, streif=.25)
def eigen(k, t=0): return stoff(k, OWN + 128 + t, rough=.55, var=.08, schmutz=.25)
def weiss(k): return stoff(k, WEISS, rough=.5, var=.05, schmutz=.12)
def stahl(k, c=0x9aa3aa): return stoff(k, c, rough=.4, metal=.5, var=.06, schmutz=.1)

# ---------------------------------------------------------------- outlines: [part of the length from the bow, half the breadth]
F_BURKE = [[0, 0], [.05, .16], [.12, .38], [.2, .6], [.3, .82], [.4, .95], [.5, 1], [.8, 1], [.93, .93], [1, .86]]
F_OLD = [[0, 0], [.05, .17], [.12, .37], [.22, .62], [.33, .85], [.45, 1], [.66, 1], [.82, .88], [.92, .68], [.975, .45], [1, .2]]
F_IOWA = [[0, 0], [.03, .12], [.08, .22], [.15, .34], [.22, .5], [.29, .72], [.36, .9], [.44, 1], [.66, 1], [.78, .9], [.88, .68], [.95, .46], [.985, .28], [1, .1]]
F_DREAD = [[0, 0], [.03, .13], [.09, .38], [.17, .64], [.26, .85], [.36, .98], [.44, 1], [.66, 1], [.8, .86], [.9, .62], [.96, .38], [1, .08]]
F_BIS = [[0, 0], [.03, .14], [.09, .36], [.17, .62], [.26, .85], [.36, .98], [.45, 1], [.64, 1], [.78, .92], [.88, .74], [.95, .52], [.985, .32], [1, .12]]
F_YAM = [[0, 0], [.03, .12], [.09, .28], [.16, .44], [.25, .68], [.34, .88], [.43, 1], [.62, 1], [.76, .88], [.87, .64], [.95, .4], [.985, .24], [1, .08]]
F_FRACHT = [[0, 0], [.012, .3], [.035, .58], [.07, .8], [.11, .93], [.16, 1], [.8, 1], [.92, .95], [.98, .84], [1, .74]]
F_ZUM = [[0, 0], [.17, .3], [.32, .62], [.47, .9], [.67, 1], [.96, .93], [1, .7]]
def breite(F, t):                  # half the breadth at t, along a smooth curve through the points
    i = 0
    while i < len(F) - 2 and F[i + 1][0] < t: i += 1
    p = [F[max(0, i - 1)], F[i], F[i + 1], F[min(len(F) - 1, i + 2)]]; d = p[2][0] - p[1][0]; u = (t - p[1][0]) / d
    s = lambda a, b: (b[1] - a[1]) / max(1e-6, b[0] - a[0])
    m1, m2 = (s(p[0], p[1]) + s(p[1], p[2])) / 2 if i else s(p[1], p[2]) * 1.15, (s(p[1], p[2]) + s(p[2], p[3])) / 2
    if s(p[1], p[2]) == 0 or i and s(p[0], p[1]) * s(p[1], p[2]) <= 0: m1 = 0
    if s(p[1], p[2]) == 0 or s(p[1], p[2]) * s(p[2], p[3]) <= 0: m2 = 0
    h00, h10, h01, h11 = 2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u
    return h00 * p[1][1] + h10 * d * m1 + h01 * p[2][1] + h11 * d * m2
def form(l, b, F, less=0, n=40):   # the outline, less: moved inwards
    h = l / 2 - less; T = [(i / n) ** 1.5 * .5 if i < n * .6 else 0 for i in range(n)]; T = sorted({0, *[round((i / 22) ** 1.6 * .45, 5) for i in range(1, 23)], *[round(.45 + .55 * i / 16, 5) for i in range(1, 17)]})
    H = [(h - t * 2 * h, max(0, breite(F, t) * b - less)) for t in T]; return [(x, -y) for x, y in H] + [(x, y) for x, y in reversed(H[1:])]
def rumpf(k, l, b, F, h=3.4, dk=None, seite=None, rand=True, boot=None):
    """The hull: the owner's band above the water, the grey side drawn in a little, a rim, the deck."""
    s = seite or rumpfstoff(k); dk = dk or deck(k); z = .35 * h
    def ring(a, za, c, zc, m): P, Q = form(l, b, F, a), form(l, b, F, c); n = len(P); k.mesh('rumpf', [(x, y, za) for x, y in P] + [(x, y, zc) for x, y in Q], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)
    ring(0, 0, .45, z, boot or eigen(k)); ring(.45, z, .72 + .3, h, s)
    if rand: ring(1.02, h, 1.02, h + .35, s); ring(1.02, h + .35, 1.24, h + .35, stoff(k, 0x8b959d, rough=.5, schmutz=.1)); ring(1.24, h + .35, 1.24, h, s)
    k.flach(form(l, b, F, 1), h, dk)
def bugheck(k, l, b, F, a=.1, e=.045, m=None):   # bow and stern in the owner's colour, set off by a white edge
    m = m or eigen(k, 10); w = weiss(k); P = lambda t0, t1, q: [(l / 2 - t * l, -max(0, breite(F, t) * b - 1.3)) for t in [t0 + (t1 - t0) * i / 8 for i in range(9)]]
    for t0, t1, mm in ((.022, a, m), (a, a + .55 / l, w), (1 - e, .99, m), (1 - e - .5 / l, 1 - e, w)):
        o = P(t0, t1, 0); marke(k, o + [(x, -y) for x, y in reversed(o)], mm)

# ---------------------------------------------------------------- fittings
def stufe(k, x0, x1, w, z0, z1, m, c=.8, ch=None, eng=.25, y=0, bev=.12):   # a storey whose roof is a dark deck with a light edge
    block(k, x0, x1, w, z0, z1, m, c, ch, eng, y, bev)
    if x1 - x0 > 4 and w > 1.7: d = eng + .45; k.prisma([(p, q + y) for p, q in ecken(x0 + d, x1 - d, w - d, max(.05, c - d * .3), (c * .5 if ch is None else ch))], z1 - .05, z1 + .05, deck(k, 0x4a545d), 0)
def poller(k, x, y, z): zyl(k, x, y, .28, z, z + .7, dunkel(k, 0x2a2f34), 8)
def anker(k, l, z, b=1.0):         # chains, capstans, a breakwater
    d = dunkel(k, 0x23282d)
    for s in (-1, 1): k.rohr([(l * .37, s * b * .8, z + .15), (l * .42, s * b * .75, z + .15), (l * .455, s * b * .5, z + .15)], .16, d); zyl(k, l * .37, s * b * .8, .5, z, z + .8, stahl(k), 14); poller(k, l * .4, s * b * 1.9, z)
def wellenbrecher(k, x, w, z):
    for s in (-1, 1): k.mesh('wb', [(x + 1.8, 0, z), (x, s * w, z), (x, s * w, z + 1), (x + 1.8, 0, z + 1.2), (x + 1.5, 0, z), (x - .3, s * w, z), (x - .3, s * w, z + 1), (x + 1.5, 0, z + 1.2)], [(0, 1, 2, 3), (4, 5, 6, 7), (3, 2, 6, 7), (1, 2, 6, 5)], haus(k))
def rhib(k, x, y, z, l=4.2, a=0):
    def f(): W = l * .24; o = stoff(k, 0x20262c, rough=.8); P = [(l / 2, 0), (l * .3, -W * .8), (l * .1, -W), (-l / 2, -W), (-l / 2, W), (l * .1, W), (l * .3, W * .8)]; k.rohr([(p, q, z + .6) for p, q in P], .32, stoff(k, 0x30363c, rough=.8), True); k.prisma(P, z, z + .55, stoff(k, 0xa8481c, rough=.7), .05); kasten(k, -l * .1, 0, .9, .9, z + .5, z + 1.2, stahl(k)); kasten(k, -l * .4, 0, .6, .8, z + .5, z + 1.2, dunkel(k))
    k.bei(x, y, a, f)
def inseln(k, x, y, z, n, dx=.95): # white life raft canisters in a row
    for i in range(n): k.bei(x + i * dx, y, 0, lambda: k.rohr([(0, -.5, z + .45), (0, .5, z + .45)], .33, weiss(k)))
def kram(k, x0, x1, y0, y1, z, n, seed=1):   # what stands about on a roof: hatches, vents, boxes, pipes, ladders
    R = random.Random(seed); m = [haus(k, 0x646e77), haus(k, 0x9099a1), stahl(k, 0x59626a)]; P = []
    for _ in range(n * 6):
        if len(P) >= n: break
        x, y, l, b = R.uniform(x0, x1), R.uniform(y0, y1), R.uniform(.5, 1.5), R.uniform(.45, 1)
        if any(abs(x - p[0]) < (l + p[2]) / 2 + .25 and abs(y - p[1]) < (b + p[3]) / 2 + .25 for p in P): continue
        P.append((x, y, l, b)); t = R.random()
        if t < .3: lufter(k, x, y, z, .38)
        elif t < .45: zyl(k, x, y, .45, z, z + .2, m[1], 14); zyl(k, x, y, .28, z + .2, z + .28, dunkel(k), 10)
        elif t < .7: kasten(k, x, y, l, b, z, z + R.uniform(.3, .9), R.choice(m), .08)
        elif t < .85: k.rohr([(x - l, y, z + .15), (x + l * .6, y, z + .15), (x + l * .6, y + b, z + .15)], .13, m[1])
        else: klima(k, x, y, z, 1.2, .9)
def lufter(k, x, y, z, r=.45): zyl(k, x, y, r, z, z + .6, haus(k), 12); k.scheibe(x, y, r * .7, z + .62, dunkel(k))
def klima(k, x, y, z, l=1.6, b=1.1): kasten(k, x, y, l, b, z, z + .6, haus(k, 0x7b858d)); k.scheibe(x, y, min(l, b) * .36, z + .62, dunkel(k))
def dom(k, x, y, r, z, m=None, fuss=.6): zyl(k, x, y, r * .55, z, z + fuss, haus(k), 14); k.dreh(x, y, [(r * .72, z + fuss * .7), (r * .97, z + fuss + r * .35), (r, z + fuss + r * .7), (r * .86, z + fuss + r * 1.2), (r * .5, z + fuss + r * 1.56), (.02, z + fuss + r * 1.7)], m or weiss(k), 24, False)
def bruecke(k, x0, x1, w, z0, z1, c=1.6, m=None, dach=None, schirm=True, nock=0):
    """A bridge: the house, a slanting row of windows round the front, the roof set back over it."""
    m = m or haus(k, HELL); g = glas(k); e = .75; h = z1 - z0; a = ecken(x0, x1, w, c, .5); b = ecken(x0 + .2, x1 - .3, w - .3, c * .9, .5); d = ecken(x0 + .3, x1 - .3 - e, w - .3 - e * .6, c * .8, .5)
    schraeg(k, a, b, z0, z1 - h * .3, m, .08); schraeg(k, b, d, z1 - h * .3, z1 - .15, g, 0); k.prisma(d, z1 - .15, z1 + .1, dach or haus(k, HELL), .06)
    n = max(5, int(w * 2.2))       # the frames between the panes
    for i in range(n + 1): t = -1 + 2 * i / n; y0, y1 = t * (w - .3 - c * .9), t * (w - .3 - e * .6 - c * .8); stab(k, (x1 - .28, y0, z1 - h * .3), (x1 - .28 - e, y1, z1 - .1), .09, m)
    if nock:
        for s in (-1, 1): kasten(k, x1 - c - 1, s * (w + nock / 2 - .3), 1.7, nock, z1 - h * .42, z1 - h * .3, m); kasten(k, x1 - c - .25, s * (w + nock / 2 - .3), .16, nock, z1 - h * .42, z1 - h * .05, m)
def mast(k, x, z0, z1, w=3, gitter=True):  # a raked tripod with its yards, a small radar and the light at the top
    m = stahl(k, 0x7d868d); t = (x - .8, 0, z1); punkt(k, 'radar', x - .8, 0, z1)
    for a, b in ((1.4, 0), (-1.6, -1.3), (-1.6, 1.3)): stab(k, (x + a, b, z0), t, .26, m)
    for f, q in ((.62, 1), (.82, .72)):
        z = z0 + (z1 - z0) * f; xx = x - .6 * f; stab(k, (xx, -w * q, z), (xx, w * q, z), .17, m)
        for s in (-1, 1): zyl(k, xx, s * w * q, .28, z - .1, z + .7, weiss(k), 8); zyl(k, xx, s * w * q * .55, .22, z, z + .5, m, 8)
    kasten(k, x, 0, 1.7, 1.5, z0 + (z1 - z0) * .45, z0 + (z1 - z0) * .5, haus(k)); zyl(k, t[0], 0, .42, z1 - .2, z1 + .5, weiss(k), 12)
def schlot(k, x, w, z0, z1, l=3, y=0, rohre=4, band=True):
    """A modern funnel: slanted casing, the owner's band, a dark well with the pipes of the turbines."""
    punkt(k, 'schlot', x, y, z1); a = ecken(x - l, x + l, w, 1, 1); b = ecken(x - l * .82, x + l * .72, w * .72, .8, .8); mv = lambda P: [(p, q + y) for p, q in P]
    schraeg(k, mv(a), mv(b), z0, z1, haus(k, 0x7f8991), .1); zm = z0 + (z1 - z0) * .62; f = lambda t, o: [(p + (r - p) * t, q * (1 + o) + (s * (1 + o) - q * (1 + o)) * t + y) for (p, q), (r, s) in zip(a, b)]
    if band: schraeg(k, f(.55, .035), f(.84, .035), z0 + (z1 - z0) * .55, z0 + (z1 - z0) * .84, eigen(k), 0)
    c = ecken(x - l * .66, x + l * .56, w * .54, .5, .5); k.prisma(mv(c), z1 - .1, z1 + .03, dunkel(k, 0x101214), 0)
    for i in range(rohre):
        px = x - l * .05 + (i % 2 - .5) * l * .56; py = y + (i // 2 - (rohre > 2) * .5) * w * .5; k.dreh(px, py, [(w * .19, z1 - .1), (w * .19, z1 + .55), (w * .13, z1 + .55), (w * .12, z1)], stahl(k, 0x4a4f54), 14, False); k.scheibe(px, py, w * .13, z1 + .1, dunkel(k, 0x050505))
def grossschlot(k, x, r, z0, z1, kappe=True, l=1.25):   # a round old one with its cap and grating
    punkt(k, 'schlot', x, 0, z1); n = 28; R = lambda q, z: [(x + math.cos(TAU * i / n) * q * l, math.sin(TAU * i / n) * q, z) for i in range(n)]
    netz(k, [R(r, z0), R(r, z1)], haus(k, 0x77818a), kappen=(False, False)); netz(k, [R(r * 1.04, z0 + (z1 - z0) * .66), R(r * 1.04, z0 + (z1 - z0) * .86)], eigen(k), kappen=(False, False))
    netz(k, [R(r * 1.08, z1 - .5), R(r * 1.08, z1), R(r * .82, z1), R(r * .8, z1 - 2.2)], stoff(k, 0x24272a, rough=.8), kappen=(False, False)); k.flach([(a, b) for a, b, _ in R(r * .82, 0)], z1 - 1.6, dunkel(k, 0x040404))
    for i in range(-2, 3): stab(k, (x + i * r * l * .3, -r * .75 * math.cos(i * .45), z1 - .2), (x + i * r * l * .3, r * .75 * math.cos(i * .45), z1 - .2), .09, stahl(k, 0x5a6065))
    stab(k, (x - r * l * .8, 0, z1 - .15), (x + r * l * .8, 0, z1 - .15), .09, stahl(k, 0x5a6065))
    for s in (-1, 1): stab(k, (x + r * l * 1.05, s * r * .3, z0), (x + r * l * 1.05, s * r * .3, z1 + .6), .14, stahl(k))
def zellen(k, x, y, nx, ny, z, d=1.22):   # launch cells: the grid of lids, every eighth pair its exhaust hatch
    w, h = nx * d, ny * d; kasten(k, x, y, w + .5, h + .5, z, z + .32, stoff(k, 0x353c43, rough=.8), .08); m = stoff(k, 0x8f989f, rough=.5, var=.05, schmutz=.1); q = stoff(k, 0x6d767d, rough=.5, var=.05)
    for i in range(nx):
        for j in range(ny): kasten(k, x - w / 2 + (i + .5) * d, y - h / 2 + (j + .5) * d, d * .78, d * .78, z + .3, z + .52, q if (i % 4 == 2 and ny > 2 and 0 < j < ny - 1) else m, .1)
def landeplatz(k, x, l, w, z, farbe=True):  # a helicopter deck: dark, white lines and ring, nets along the edge
    marke(k, [(x - l / 2, -w), (x + l / 2, -w), (x + l / 2, w), (x - l / 2, w)], stoff(k, 0x2f363c, rough=.9, var=.12, schmutz=.2)); W = weiss(k); r = min(w - 1, l * .33)
    if farbe: scheibe(k, x, 0, r - .4, eigen(k, -20), 28)
    reifen(k, x, 0, r - .42, r, W); strich(k, [(x - l / 2 + .3, 0), (x + l / 2 - .3, 0)], .3, W); 
    for s in (-1, 1): strich(k, [(x - l / 2 + .2, s * (w - .3)), (x + l / 2 - .2, s * (w - .3))], .3, W); strich(k, [(x - 1.1, s * .95), (x + 1.1, s * .95)], .42, W)
    strich(k, [(x, -.9), (x, .9)], .42, W); strich(k, [(x - l / 2 + .3, -w + .3), (x - l / 2 + .3, w - .3)], .3, W)
def turm(k, x, y, ang, s, n, neu=True, offen=False):
    """A gun turret, barrels at +x. s as in the painter (.8 a destroyer's, 1.15 a battleship's), n barrels."""
    def f():
        g = stahl(k, 0x4b535a); m = haus(k, 0xa3acb3)
        if n > 1 or not neu:       # an armoured house: slanting face, range finders standing out behind
            zyl(k, 0, 0, 3, 0, .7, haus(k, 0x6f7982), 32); a = [(3.5, -2), (2.6, -2.9), (-3, -2.9), (-4, -1.7), (-4, 1.7), (-3, 2.9), (2.6, 2.9), (3.5, 2)]; b = [(2, -1.7), (1.4, -2.5), (-2.9, -2.6), (-3.8, -1.5), (-3.8, 1.5), (-2.9, 2.6), (1.4, 2.5), (2, 1.7)]
            schraeg(k, a, b, .7, 2.9, m, .14)
            for i in range(n):
                v = (i - (n - 1) / 2) * (1.75 if n > 2 else 2); k.rohr([(2.6, v, 2), (4, v, 2.05)], .56, stoff(k, 0xb7ad97, rough=.9)); k.rohr([(3.6, v, 2.05), (6.4, v, 2.15)], .42, g); k.rohr([(6.2, v, 2.14), (10, v, 2.3)], .3, g); k.rohr([(9.7, v, 2.29), (10.15, v, 2.3)], .38, dunkel(k))
            if n > 2 or s > .6: k.rohr([(-2.6, -3.5, 2.5), (-2.6, 3.5, 2.5)], .42, m); [kasten(k, -2.6, q * 3.5, 1, .5, 2, 3, g) for q in (-1, 1)]
            marke(k, [(-3.4, -1.2), (-1.4, -1.9), (.9, -1.5), (.9, 1.5), (-1.4, 1.9), (-3.4, 1.2)], eigen(k)); [zyl(k, -1.6, q * 1.9, .3, 2.9, 3.3, g, 10) for q in (-1, 1)]; kasten(k, .2, -2.1, .7, .4, 2.8, 3.1, dunkel(k))
        else:                      # a light automatic gun in a faceted shield
            zyl(k, 0, 0, 2.7, 0, .5, haus(k, 0x6f7982), 28); a = [(3.2, -.9), (1.6, -2.4), (-2.6, -2.3), (-3.4, -1.3), (-3.4, 1.3), (-2.6, 2.3), (1.6, 2.4), (3.2, .9)]; b = [(1.2, -.5), (.2, -1.35), (-1.8, -1.4), (-2.5, -.8), (-2.5, .8), (-1.8, 1.4), (.2, 1.35), (1.2, .5)]
            schraeg(k, a, b, .5, 3, m, .1); k.rohr([(1.6, 0, 1.9), (4.6, 0, 2.05)], .5, m); k.rohr([(4.2, 0, 2.05), (9.6, 0, 2.3)], .27, g); k.rohr([(9.1, 0, 2.28), (9.9, 0, 2.32)], .4, dunkel(k)); marke(k, [(-2.3, -.8), (.6, -.7), (.6, .7), (-2.3, .8)], eigen(k)); kasten(k, -.6, -1.5, .7, .5, 2.2, 3, dunkel(k))
    k.bei(x, y, ang, lambda: mass(k, s, f))
def flak(k, x, y, z, ang, s=1, n=2, wanne=True):    # a light gun in its tub
    def f():
        m = haus(k); g = dunkel(k, 0x2a3036)
        if wanne: k.dreh(0, 0, [(1.55, 0), (1.55, 1.1), (1.35, 1.1), (1.35, .15)], m, 18, False); k.scheibe(0, 0, 1.4, .16, deck(k))
        kasten(k, -.2, 0, 1.3, 1.5, .1, 1.3, stahl(k, 0x7a848c)); [k.rohr([(.2, (i - (n - 1) / 2) * .5, 1.1), (2.6, (i - (n - 1) / 2) * .5, 1.45)], .12, g) for i in range(n)]
    k.bei(x, y, ang, lambda: mass(k, s, f), z)
def mittel(k, x, y, z, ang, s=1, n=2):             # a turret of the secondary guns
    def f():
        zyl(k, 0, 0, 1.7, 0, .4, haus(k, 0x6f7982), 18); block(k, -1.9, 1.5, 1.45, .4, 1.9, haus(k, HELL), .7, .4, .3, bev=.1); [k.rohr([(1, (i - (n - 1) / 2) * .9, 1.2), (4.4, (i - (n - 1) / 2) * .9, 1.5)], .17, stahl(k, 0x4b535a)) for i in range(n)]
    k.bei(x, y, ang, lambda: mass(k, s, f), z)
def ciws(k, x=0, y=0, z=0, ang=0):                 # a close-in gun: the white dome over six barrels
    def f():
        zyl(k, 0, 0, 2.1, 0, .6, haus(k, 0x6f7982), 20); kasten(k, 0, 0, 2.6, 2.6, .6, 2.2, haus(k, HELL)); zyl(k, -.5, 0, 1.15, 2, 4.2, weiss(k), 20); k.dreh(-.5, 0, [(1.15, 4.2), (1, 4.8), (.6, 5.2), (.02, 5.35)], weiss(k), 20, False)
        zyl(k, 0, 0, .001, 0, .01, dunkel(k), 4); k.rohr([(.8, 0, 2.2), (2.4, 0, 2.2)], .62, stahl(k, 0x5c656d)); [k.rohr([(2.2, .3 * math.cos(q), 2.2 + .3 * math.sin(q)), (6.4, .3 * math.cos(q), 2.2 + .3 * math.sin(q))], .15, dunkel(k, 0x22272c)) for q in [i * PI / 3 for i in range(6)]]; k.rohr([(5.2, 0, 2.2), (5.5, 0, 2.2)], .5, stahl(k, 0x5c656d))
        marke(k, [(-1.4, -.35), (.4, -.35), (.4, .35), (-1.4, .35)], eigen(k))
    k.bei(x, y, ang, f, z)
def torpedos(k, x, y, z, a, n=3, l=5.5):
    def f(): zyl(k, 0, 0, 1.3, 0, .5, haus(k), 16); [k.rohr([(-l / 2, (i - (n - 1) / 2) * .72, .95), (l / 2, (i - (n - 1) / 2) * .72, .95)], .33, stahl(k, 0x8a949c)) for i in range(n)]; kasten(k, -l * .1, 0, 1, n * .75, .9, 1.5, haus(k))
    k.bei(x, y, a, f, z)
def flachradar(k, x, y, a, z):     # a face of a phased array on the slope of the bridge house
    k.bei(x, y, a, lambda: k.mesh('spy', [(0, -1.3, 0), (0, 1.3, 0), (-1.1, 1.3, 2.4), (-1.1, -1.3, 2.4)], [(0, 1, 2, 3)], stoff(k, 0x4d575f, rough=.4, schmutz=0)), z)

# ---------------------------------------------------------------- destroyers
def war0(k):                       # Arleigh Burke
    H = 3.4; rumpf(k, 79, 5.9, F_BURKE, H); anker(k, 79, H); wellenbrecher(k, 24.2, 3.6, H); zellen(k, 19.8, 0, 5, 4, H, 1.2)
    a = [(3.4, -4.7), (12.6, -4.7), (16.8, -1.9), (16.8, 1.9), (12.6, 4.7), (3.4, 4.7), (2.4, 3.6), (2.4, -3.6)]; b = [(4.4, -3.6), (11.6, -3.6), (14.7, -1.4), (14.7, 1.4), (11.6, 3.6), (4.4, 3.6), (3.6, 2.8), (3.6, -2.8)]
    schraeg(k, a, b, H, 9.6, haus(k, HELL)); bruecke(k, 6.4, 14.6, 3.7, 9.6, 12.4, 1.7, nock=1.1)
    for s in (-1, 1): flachradar(k, 15.1, s * 3.25, s * .76, 6.6); flachradar(k, 3.1, s * 4.05, PI - s * .8, 6.4); dom(k, 5.5, s * 2.5, .8, 12.4); inseln(k, 5, s * 4.25, 9.4, 3); klima(k, 8.4, s * 1.8, 12.5)
    stufe(k, 7, 10.6, 1.8, 12.4, 13.8, haus(k), .5); mast(k, 6.6, 12.5, 19.5, 3.6); dom(k, 9.4, 0, .6, 13.7)
    stufe(k, -13.4, 3, 3.3, H, 6.2, haus(k), .5); schlot(k, 0, 2.7, 6.2, 10.6); schlot(k, -9.6, 2.7, 6.2, 10.2)
    for s in (-1, 1): rhib(k, -4.6, s * 3.9, H + .3, 3.8); inseln(k, -11.8, s * 4.1, H, 4); inseln(k, 1.2, s * 4.6, H, 1); dom(k, -5.4, s * 1.5, .75, 6.2); torpedos(k, -13.2, s * 4.25, H, s * .06, 3, 2.6)
    klima(k, -4, 0, 6.2, 2, 1.4); klima(k, -13, 0, 6.2)
    block(k, -23.6, -14, 4.8, H, 7.2, haus(k, HELL), .7); zellen(k, -17.6, 0, 5, 4, 7.2, 1.2); [kasten(k, -23.7, s * 2.2, .3, 3.2, H, 6.6, stoff(k, 0x59636b, rillen=.0)) for s in (-1, 1)]; [klima(k, -22, s * 3.2, 7.2) for s in (-1, 1)]
    kram(k, -13, -4.8, -2.8, 2.8, 6.2, 9, 3); kram(k, -4.6, 2.6, -2.8, 2.8, 6.2, 6, 5); kram(k, 3.8, 6, -3.4, 3.4, 9.6, 6, 7); kram(k, -23, -21, -4.2, 4.2, 7.2, 6, 2); [stab(k, (-14, s * 2, 6.3), (3, s * 2.9, 6.5), .12, stahl(k)) for s in (-1, 1)]
    landeplatz(k, -30.6, 12.6, 4.5, H); bugheck(k, 79, 5.9, F_BURKE, .1, .04)
def war0m1(k):                     # Fletcher
    H = 2.8; rumpf(k, 79, 4.9, F_OLD, H, deck(k, 0x46505a)); anker(k, 79, H, .8); stufe(k, -23, 17.6, 2.5, H, 5.4, haus(k), .6)
    block(k, 9.8, 17.4, 2.9, 5.4, 9, haus(k, HELL), 1.3); bruecke(k, 10.8, 16, 2.3, 9, 11.6, 1.1, nock=1.2); kasten(k, 13, 0, 1.6, 2.6, 11.6, 13.2, haus(k)); k.rohr([(13, -2, 13), (13, 2, 13)], .4, haus(k)); mast(k, 9.4, 9, 17.5, 3)
    for x in (5.2, -6): grossschlot(k, x, 1.85, 5.2, 11, l=1.15)
    for x in (-.3, -12.6): torpedos(k, x, 0, 5.4, 1.15 if x > -5 else -1.1, 5, 7.6)
    block(k, -21.4, -16.6, 2, 5.4, 8, haus(k, HELL), .6); flak(k, -19, 0, 8, PI, .8)
    for x, y, s in ((8.2, 3.5, .8), (2.4, 3.6, .75), (-9.2, 3.4, .75), (-18.6, 3.2, .75)): [flak(k, x, q * y, H + 1.4, q * 1.2, s) for q in (-1, 1)]
    for s in (-1, 1):
        k.box(-37.5, s * 1.3 - .5, 4, 1, H, H + .4, stahl(k)); [k.bei(-37 + i * .8, s * 1.3, 0, lambda: k.rohr([(0, -.45, H + .75), (0, .45, H + .75)], .34, dunkel(k, 0x30363b))) for i in range(5)]; rhib(k, -2.6, s * 3.35, H + .6, 3.4); inseln(k, -14.8, s * 3.7, H, 4, .9)
    kram(k, -22, 16.4, -2.2, 2.2, 5.4, 26, 4); bugheck(k, 79, 4.9, F_OLD, .12, .05)
def war0m2(k):                     # Forrest Sherman
    H = 3; rumpf(k, 79, 5.2, F_OLD, H, deck(k, 0x4a555f)); anker(k, 79, H, .9); wellenbrecher(k, 23.4, 3.2, H); stufe(k, -21.8, 16, 3.3, H, 5.8, haus(k), .8); block(k, 7.4, 15.8, 3.7, 5.8, 9.2, haus(k, HELL), 1.8); bruecke(k, 9, 14.6, 2.9, 9.2, 12, 1.4, nock=1.1); mast(k, 6.6, 9, 19.5, 4); dom(k, 11, 0, .9, 12)
    for x in (1.8, -9.6): grossschlot(k, x, 2.05, 5.8, 11, l=1.35)
    zyl(k, -15.2, 0, .9, 5.8, 11, haus(k)); k.bei(-15.2, 0, .5, lambda: netz(k, [[(-1.6 + q * .4 + abs(t) ** 2 * 1.5, t * 3.4, 12 + (q - .5) * 2.4) for t in [i / 5 - 1 for i in range(11)]] for q in (0, .5, 1)], stahl(k, 0xb9c1c7), zu=False, kappen=(False, False)))
    for s in (-1, 1): rhib(k, -4, s * 3.7, H + .4, 3.6); dom(k, -18.6, s * 2.2, .8, 5.8); torpedos(k, 5, s * 3.9, H, s * .1, 3, 2.8); flak(k, -12.6, s * 2.6, 5.8, s * 1.4, .7); inseln(k, -1, s * 4.2, H, 3)
    zellen(k, -25, 0, 3, 3, H, 1.15); klima(k, -20.4, 0, 5.8); kram(k, -21, 7, -2.8, 2.8, 5.8, 24, 6); bugheck(k, 79, 5.2, F_OLD, .12, .05)
def war0m3(k):                     # Spruance
    H = 3.4; rumpf(k, 79, 5.6, F_BURKE, H, deck(k, 0x47525c)); anker(k, 79, H); wellenbrecher(k, 24.4, 3.5, H); zellen(k, 20.4, 0, 5, 4, H, 1.15); stufe(k, -23.2, 15.8, 4.6, H, 7.4, haus(k), 1); block(k, 7.2, 15, 3.9, 7.4, 9.4, haus(k, HELL), 1.4); bruecke(k, 8.6, 14.8, 3.4, 9.4, 12, 1.5, nock=1)
    schlot(k, 1.6, 1.8, 7.4, 11.4, 2.9, -2.2); schlot(k, -12.4, 1.8, 7.4, 11.4, 2.9, 2.2); mast(k, 6.4, 9.4, 19, 3.8); mast(k, -7, 7.4, 16.5, 3); dom(k, -3.4, 1.8, 1, 7.4); dom(k, 10.6, 0, .9, 12); klima(k, -2, -2.4, 7.4); klima(k, -16.6, 1.6, 7.4, 2, 1.3); klima(k, 3.4, 2.4, 7.4, 2, 1.3); klima(k, -8.6, -2.8, 7.4)
    for s in (-1, 1): rhib(k, 3, s * 3.7, 7.5, 3.6); inseln(k, -11, s * 4, 7.4, 4); inseln(k, -4, s * 4.1, 7.4, 3); kasten(k, -23.3, s * 2.1, .3, 3, H, 6.8, stoff(k, 0x59636b))
    kram(k, -18, 6, -3.6, 3.6, 7.4, 30, 8); zellen(k, -20.6, 0, 3, 3, 7.4, 1.1); landeplatz(k, -30.2, 12.6, 4.5, H); bugheck(k, 79, 5.6, F_BURKE, .1, .04)
def war0m5(k):                     # Zumwalt
    c = 0x7c868f; m = stoff(k, c, rough=.42, metal=.1, var=.05, schmutz=.12, platten=(7, 3.4), fuge=.16); hell = stoff(k, 0x99a3ab, rough=.42, metal=.1, var=.05, schmutz=.1, platten=(4.2, 2.6), fuge=.16)
    P = lambda less: form(79, 6, F_ZUM, less); n = len(P(0))
    def ring(a, za, b, zb, mm): k.mesh('z', [(x, y, za) for x, y in P(a)] + [(x, y, zb) for x, y in P(b)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mm)
    ring(0, 0, .6, 1, eigen(k)); ring(.6, 1, 1.75, 4, m); k.flach(P(1.72), 4, deck(k, 0x3c454d)); 
    for s in (-1, 1): [k.prisma([(-21 + i * 4.3, s * (y - .5)), (-17.4 + i * 4.3, s * (y - .5)), (-17.4 + i * 4.3, s * (y + .45)), (-21 + i * 4.3, s * (y + .45))], 3.9, 4.25, m, .06) for i, y in enumerate((3.75, 3.8, 3.75, 3.6, 3.35, 3.0, 2.6))]
    schraeg(k, [(10.4, 0), (7, -2.7), (-14.6, -3.5), (-18.6, -2.9), (-18.6, 2.9), (-14.6, 3.5), (7, 2.7)], [(6.4, 0), (4.2, -1.55), (-11.6, -1.9), (-14.6, -1.6), (-14.6, 1.6), (-11.6, 1.9), (4.2, 1.55)], 4, 12.6, hell, .08)
    schraeg(k, [(9, 0), (6.35, -2.28), (4.4, -2.45), (4.4, 2.45), (6.35, 2.28)], [(8.0, 0), (5.7, -2.0), (4.2, -2.15), (4.2, 2.15), (5.7, 2.0)], 7.2, 9.3, glas(k), 0)
    k.prisma([(3.4, -1.1), (3.4, 1.1), (-1.5, 1.35), (-1.5, -1.35)], 12.6, 13.2, m, .1); kasten(k, -8.4, 0, 4.2, 2, 12.5, 12.75, dunkel(k)); [kasten(k, -9.8 + i * 1.4, 0, .95, 1.5, 12.7, 13, stahl(k, 0x50575d)) for i in range(3)]; [stab(k, (x, y, 12.6), (x, y, 14.5), .1, stahl(k)) for x, y in ((1, .9), (1, -.9), (-3, 0))]
    kasten(k, -18.75, 0, .3, 4.6, 4.2, 8.6, stoff(k, 0x59636b)); punkt(k, 'schlot', -8.4, 0, 13); landeplatz(k, -28, 14, 3.9, 4); k.prisma([(-37.2, -3.4), (-35.8, -3.6), (-35.8, 3.6), (-37.2, 3.4)], 4, 4.1, eigen(k, 10), 0); k.prisma([(33, 0), (27, -.5), (24, -.9), (24, .9), (27, .5)], 4, 4.1, eigen(k, 10), 0); marke(k, [(-13.4, -1.5), (-11.8, -1.6), (-11.8, 1.6), (-13.4, 1.5)], eigen(k))
    for x in (27.6, 26): kasten(k, x, 0, 1, 1, 4, 4.2, m)

# ---------------------------------------------------------------- battleships
def feuerleit(k, x, z, s=1):       # a director with its range finder
    zyl(k, x, 0, 1.2 * s, z, z + 1.2, haus(k), 18); kasten(k, x, 0, 2 * s, 2.2 * s, z + 1, z + 2.2, haus(k, HELL)); k.rohr([(x, -3 * s, z + 1.7), (x, 3 * s, z + 1.7)], .38 * s, haus(k, HELL))
def holzdeck(k, l, b, F, x0, x1, h, c=0x9a7f5b):   # planks between x0 and x1, steel ahead and behind
    P = [(x, y) for x, y in form(l, b, F, 1.5) if x0 <= x <= x1]; o = [(x, y) for x, y in P if y < 0]; o.sort(); q = [(x, -y) for x, y in reversed(o)]; k.prisma(o + q, h - .2, h + .05, holz(k, c), 0)
def barbette(k, x, r, z0, z1): zyl(k, x, 0, r, z0, z1, haus(k, 0x626d76), 36)
def boote(k, x, y, z, n=3, l=4.4):  # ship's boats of old: clinker built, thwarts, in their chocks
    F = [[0, 0], [.08, .4], [.25, .85], [.5, 1], [.8, .85], [.95, .5], [1, .2]]
    def f():
        w = l * .19; A, B = form(l, w, F, 0), form(l, w, F, .22); n_ = len(A); k.mesh('bo', [(a, b, z + .3) for a, b in A] + [(a, b, z + 1.2) for a, b in A] + [(a, b, z + 1.2) for a, b in B] + [(a, b, z + .7) for a, b in B], [(j * n_ + i, j * n_ + (i + 1) % n_, (j + 1) * n_ + (i + 1) % n_, (j + 1) * n_ + i) for j in range(3) for i in range(n_)], stoff(k, 0xb9bcb8, rough=.6)); k.flach(form(l, w, F, .2), z + .75, holz(k, 0x6e5235)); [kasten(k, l * q, 0, .3, w * 1.5, z + .9, z + 1.05, holz(k, 0xa58356), 0) for q in (-.28, -.08, .12, .3)]
    for i in range(n): k.bei(x - i * (l + .8), y, 0, f)
def ankerketten(k, x0, x1, z, b=1):
    for s in (-1, 1): k.rohr([(x0, s * b, z + .2), (x1, s * b * .6, z + .2)], .2, dunkel(k, 0x1e2226)); zyl(k, x0, s * b, .75, z, z + 1, stahl(k), 16); zyl(k, x0 - 2, s * b * 1.6, .4, z, z + .6, stahl(k), 12)
def war1(k):                       # Iowa
    H = 4; L, B, F = 122, 8.4, F_IOWA; rumpf(k, L, B, F, H); holzdeck(k, L, B, F, -46, 46, H); ankerketten(k, 47, 56, H); wellenbrecher(k, 44, 1.9, H); landeplatz(k, -52.6, 9.4, 3.6, H)
    barbette(k, 25.6, 3.6, H, 6.6); barbette(k, 36, 2.7, H, 4.4); barbette(k, -36, 3.6, H, 4.4); stufe(k, -27.4, 20.4, 6.6, H, 6.6, haus(k), 2.4, 2); block(k, -21.6, 18, 5, 6.6, 9.4, haus(k, HELL), 2, 1.4)
    for s in (-1, 1):
        for x in (-17, -9.6, 3, 10.6): mittel(k, x, s * 6.3, 6.6 if abs(x) > 5 else 6.6, s * 1.35, .85)
        for x, y in ((-23.6, 5), (-31, 5.6), (18.6, 3.6), (31.4, 2.9), (-42, 4.2), (-5.6, 6.6), (6.8, 6.6)): flak(k, x, s * y, H if abs(x) > 28 else 6.6, s * 1.2, .8)
        boote(k, -24, s * 2.6, 9.4 if False else 6.6, 1, 3.6); inseln(k, -1.6, s * 5.9, 6.6, 4); inseln(k, 12.8, s * 5.6, 6.6, 3); inseln(k, -31, s * 6.3, H, 3)
    block(k, 8.4, 17.8, 3.6, 9.4, 13, haus(k, HELL), 1.8); bruecke(k, 10.6, 17.2, 2.9, 13, 16, 1.5, nock=1.4); zyl(k, 12.4, 0, 1.7, 13, 21, haus(k), 24); feuerleit(k, 12.4, 21); mast(k, 8.6, 13, 27, 4); feuerleit(k, 18.6, 9.2, .8) if False else None
    grossschlot(k, 4.2, 2.4, 9.4, 17, l=1.35); grossschlot(k, -13.6, 2.4, 9.4, 17, l=1.35); stufe(k, -21.4, -17.6, 2.4, 9.4, 13, haus(k), 1); feuerleit(k, -19.4, 13); kram(k, -21, 17, -4.6, 4.6, 9.4, 34, 3); kram(k, -26, 19, -6.2, 6.2, 6.6, 26, 9)
    for x, y in ((-6.4, -3.2), (-6.4, 3.2)): kasten(k, x, y, 5.4, 3.2, 9.4, 11.4, haus(k, 0x99a3ab)); [kasten(k, x + a * 1.3, y + b * .78, 2.3, 1.35, 11.3, 11.65, haus(k, 0x7f8a93), .1) for a in (-1, 1) for b in (-1, 1)]
    for s in (-1, 1): [k.bei(-1.6, s * 3.6, s * .7, lambda: k.rohr([(-1.6 + i * .85, -1.4, 10.4), (-1.6 + i * .85, 1.4, 10.9)], .32, weiss(k))) for i in range(4)]
    kram(k, -44, -42, -4, 4, H, 6, 5); kram(k, -32, -29, -4, 4, H, 6, 6); kram(k, 42, 45, -3, 3, H, 5, 5); bugheck(k, L, B, F, .09, .035)
def war1m1(k):                     # Dreadnought
    H = 4; L, B, F = 122, 9.2, F_DREAD; rumpf(k, L, B, F, H, seite=rumpfstoff(k, 0x545d63)); holzdeck(k, L, B, F, -57, 55, H, 0xa58a62); ankerketten(k, 46, 56, H, 1.2); stufe(k, -25.6, 21, 4.4, H, 6.4, haus(k), 2, 1.6)
    for x in (37, 26.4, -37): barbette(k, x, 3.5, H, 4.3)
    block(k, 12.8, 20.4, 3.4, 6.4, 9.4, haus(k, HELL), 1.6); bruecke(k, 14, 20, 2.8, 9.4, 11.6, 1.2, nock=2.6); grossschlot(k, 5, 2.6, 6.4, 15, l=1.2); grossschlot(k, -9.6, 2.8, 6.4, 15, l=1.2)
    for x in (11, -18.4):          # tripod masts with their tops
        for a, b in ((3.6, 0), (-4.4, -3), (-4.4, 3)): stab(k, (x + a, b, H), (x, 0, 20), .36, stahl(k, 0x6b757d))
        k.dreh(x, 0, [(1.9, 19.6), (1.9, 21), (1.6, 21), (1.6, 20)], haus(k, HELL), 20, False); k.scheibe(x, 0, 1.7, 20.1, holz(k)); stab(k, (x, -5, 23), (x, 5, 23), .14, stahl(k)); stab(k, (x, 0, 20), (x - 1, 0, 28), .2, stahl(k))
    for s in (-1, 1):
        k.bei(8, s * 6.6, s * .35, lambda: mass(k, .8, lambda: turm(k, 0, 0, 0, .95, 2)), H)
        for x, y in ((-28, 6.6), (-22, 6.6), (-14, 6.8), (-3, 6.8), (16, 5.4), (22, 4), (-47, 4), (43.6, 3)): flak(k, x, s * y, H, s * 1.4, .8, 1)
        boote(k, -1.6, s * 3.2, 6.6, 2, 4); boote(k, -15.6, s * 2.6, 6.6, 1, 4.4); inseln(k, -31.6, s * 5, H, 3)
    for i in (-1, 1): boote(k, -23, i * 2, 6.6, 1, 3.6)
    kram(k, -24, 12, -3.8, 3.8, 6.4, 26, 3); kram(k, -54, -44, -3, 3, H, 12, 8); kram(k, 41, 45, -3, 3, H, 5, 4); bugheck(k, L, B, F, .08, .035)
def war1m2(k):                     # Bismarck
    H = 4; L, B, F = 122, 9.6, F_BIS; rumpf(k, L, B, F, H, seite=rumpfstoff(k, 0x555f66)); holzdeck(k, L, B, F, -49, 44, H, 0x957a57); ankerketten(k, 46, 56, H, 1.2); wellenbrecher(k, 43.6, 5, H)
    barbette(k, 26.4, 3.8, H, 6.4); [barbette(k, x, 3.8, H, 4.3) for x in (37, -37)]; stufe(k, -26, 21.6, 7.4, H, 6.4, haus(k), 3, 3); block(k, -19.4, 19.4, 5.2, 6.4, 9, haus(k, HELL), 2.2, 2)
    for s in (-1, 1):
        for x in (13.6, 5, -14): mittel(k, x, s * 7, 6.4, s * .6, 1.05)
        for x in (9.4, .6, -9.2, -18.4): mittel(k, x, s * 5.6, 7.6, s * 1.4, .72)
        for x, y in ((-29, 6.4), (18.4, 5.6), (-23, 6), (31.6, 5.2), (-44, 4.8)): flak(k, x, s * y, H if abs(x) > 27 else 6.4, s * 1.2, .8)
        k.rohr([(-1.6, s * 4.2, 9), (-1.6, s * 4.2, 13), (-9, s * 6.8, 13.6)], .28, stahl(k, 0x868f96)); boote(k, -1, s * 3.6, 9, 1, 4); boote(k, 4, s * 3.8, 9.2, 1, 3.6); inseln(k, 21.6, s * 5, H, 3); inseln(k, -41, s * 5.6, H, 4)
    block(k, 9.8, 19.4, 3.8, 9, 12.6, haus(k, HELL), 2); bruecke(k, 12, 19, 3, 12.6, 15.4, 1.5, nock=2.4); zyl(k, 14.4, 0, 1.9, 12.6, 21, haus(k), 24); feuerleit(k, 14.4, 21, 1.35); mast(k, 10.4, 12.6, 27, 3.4)
    grossschlot(k, 2.2, 2.9, 9, 17.4, l=1.45); kasten(k, -5.3, 0, 2, 17.4, 8.6, 9.6, haus(k, 0x4b555d)); kasten(k, -5.3, 0, .5, 17.4, 9.6, 9.8, stahl(k, 0x9aa3aa)); stufe(k, -21, -15.6, 2.9, 9, 13, haus(k), 1.2); feuerleit(k, -18.4, 13, 1.2); mast(k, -14, 9, 20, 3)
    for y in (-3.2, 3.2): kasten(k, -10.2, y, 4.4, 2.8, 9, 11, haus(k, 0x8f9aa2)); [stab(k, (-12.2 + i * .9, y - 1.3, 11.05), (-12.2 + i * .9, y + 1.3, 11.05), .1, haus(k, 0x5f6a72)) for i in range(5)]
    kram(k, -19, 18, -4.8, 4.8, 9, 36, 3); kram(k, -25, 20, -7, 7, 6.4, 24, 4); kram(k, -48, -42, -3.4, 3.4, H, 8, 8); bugheck(k, L, B, F, .085, .035)
def flugboot(k, z):                # a seaplane on its catapult
    kasten(k, 0, 0, 10.6, 1.5, z, z + .5, stahl(k, 0x5c666e)); [stab(k, (-5, s * .5, z + .55), (5, s * .5, z + .55), .1, stahl(k)) for s in (-1, 1)]; m = stoff(k, 0x5e6e56, rough=.5); leib(k, [(-3.8, .2, z + 1.8, .3), (0, .6, z + 1.8, .7), (3, .65, z + 1.8, .7), (3.6, .3, z + 1.8, .3)], m, 14); fluegel(k, [(0, 1.7, -.4, z + 2.4, .2), (4.4, 1.3, -.2, z + 2.5, .1)], m); fluegel(k, [(0, -2.9, -3.9, z + 2, .1), (1.5, -3.1, -3.9, z + 2, .06)], m)
    for s in (-1, 1): leib(k, [(-2, .1, z + .9, .15), (0, .35, z + .9, .35), (3, .25, z + .9, .25)], m, 10, s * 1.2); marke(k, [(1.2, s * 2.9), (.1, s * 2.9), (.1, s * 3.9), (1.2, s * 3.9)], eigen(k), .5)
def war1m3(k):                     # Yamato
    H = 4; L, B, F = 122, 10.6, F_YAM; rumpf(k, L, B, F, H, seite=rumpfstoff(k, 0x4e585f)); holzdeck(k, L, B, F, -43, 51, H, 0xa3875c); ankerketten(k, 50, 57, H, 1); wellenbrecher(k, 45, 4.4, H)
    barbette(k, 26, 4.2, H, 6.4); [barbette(k, x, 4.2, H, 4.3) for x in (37, -36)]; stufe(k, -25.4, 21.4, 8.2, H, 6.4, haus(k), 3.4, 3); block(k, -20, 18, 5.8, 6.4, 9, haus(k, HELL), 2.6, 2)
    for s in (-1, 1):
        for x in (14.4, 9.6, 4.8, 0, -4.8, -9.6, -14.4, -19): flak(k, x, s * 7.4, 6.4, s * 1.45, .95, 3)
        for x in (6.6, -2, -11): mittel(k, x, s * 5.2, 9, s * 1.4, .7)
        for x, y in ((-28.6, 6.6), (22, 5.8), (31.6, 5.2), (-42, 5.2)): flak(k, x, s * y, H, s, .8, 3)
    k.bei(16.4, 0, 0, lambda: mittel(k, 3.4, 0, 9, 0, 1, 3)); mittel(k, -22.6, 0, 9, PI, 1, 3)
    block(k, 7.4, 16.8, 3.6, 9, 13, haus(k, HELL), 1.8); bruecke(k, 9.4, 16.4, 3, 13, 16, 1.5, nock=1.6)     # the tower, storey over storey
    for r, z in ((2.9, 16), (2.5, 19), (2.1, 22)): zyl(k, 12, 0, r, z, z + 2.4, haus(k), 26); k.dreh(12, 0, [(r + .5, z + 2.4), (r + .5, z + 3), (r + .3, z + 3), (r + .3, z + 2.6)], haus(k, HELL), 26, False)
    feuerleit(k, 12, 25, 1.7); mast(k, 9, 16, 30, 3)
    punkt(k, 'schlot', -2, 0, 17); n = 28; R = lambda dx, q, z: [(-1.4 + dx + math.cos(TAU * i / n) * q * 1.45, math.sin(TAU * i / n) * q, z) for i in range(n)]
    netz(k, [R(1.6, 2.7, 9), R(-.6, 2.7, 17)], haus(k, 0x5f6972), kappen=(False, False)); netz(k, [R(.24, 2.8, 14), R(-.24, 2.8, 15.7)], eigen(k), kappen=(False, False)); netz(k, [R(-.5, 2.85, 16.6), R(-.6, 2.85, 17.2), R(-.6, 2.25, 17.2), R(-.4, 2.2, 15)], stoff(k, 0x1e2124, rough=.8), kappen=(False, True)); [stab(k, (-2 + i * 1.1, -2.1, 17), (-2 + i * 1.1, 2.1, 17), .1, stahl(k, 0x5a6065)) for i in range(-2, 3)]
    mast(k, -9.6, 9, 22, 3.4); stufe(k, -20, -15.4, 2.6, 9, 13, haus(k), 1); feuerleit(k, -17.8, 13, 1.3)
    for s in (-1, 1): k.bei(-51, s * 4.6, s * .12, lambda: flugboot(k, H)); kasten(k, -10, s * 3, 3.8, 2, 9, 10.6, haus(k, 0x8f9aa2))
    k.rohr([(-58, 0, H), (-58, 0, H + 3), (-53, 0, H + 5)], .3, stahl(k)); kram(k, -19, 17, -5.4, 5.4, 9, 34, 3); kram(k, -25, 20, -7.8, 7.8, 6.4, 20, 4); strich(k, [(-57, 0), (-45, 0)], .3, stahl(k)); bugheck(k, L, B, F, .085, .02)
def war1m5(k):                     # an arsenal ship
    H = 4; L, B, F = 122, 8.8, F_BURKE; m = haus(k, 0x68737c); rumpf(k, L, B, F, H); anker(k, L, H, 1.2); k.prisma([(45, -.6), (45, .6), (34, 3.6), (18, 5.4), (0, 6.8), (-20, 6.9), (-20, -6.9), (0, -6.8), (18, -5.4), (34, -3.6)], H, H + .8, deck(k, 0x4c565f), .2)
    for x in (33, 23.6, 14.2, 4.8, -4.6, -14):
        for s in ([0] if x > 30 else [-1, 1]): zellen(k, x, s * (2.2 if x > 20 else 2.9 if x > 0 else 3.3), 6, 3 if x > 20 or x > 10 else 4, H + .8, 1.16)
    for x in (28.4, 18.9, 9.5, .1, -9.3): strich(k, [(x, -4.4), (x, 4.4)], .3, stoff(k, 0xc9a23a)) if False else kasten(k, x, 0, .5, 6, H + .8, H + 1.3, m)
    block(k, -44.4, -21.6, 6.6, H, 8.6, haus(k, HELL), 2.4, 1.6, .8); block(k, -40.4, -25.6, 4.6, 8.6, 13.4, haus(k, HELL), 2, 1.4, .9); bruecke(k, -37, -28, 3, 13.4, 16.4, 1.8); zyl(k, -33, 0, 1.4, 16.4, 20, haus(k), 8, .8); dom(k, -33, 0, .9, 19.6); schlot(k, -40, 1.9, 13, 15, 2.2) if False else None
    punkt(k, 'schlot', -39, 0, 14); k.prisma(ecken(-40.6, -37.4, 2, .5), 12.8, 13.6, dunkel(k)); [zyl(k, -39 + a * .8, b * .9, .5, 13.4, 14, stahl(k, 0x4a4f54), 14) for a in (-1, 1) for b in (-1, 1)]
    for s in (-1, 1): k.prisma([(-24.6, s * 1.2), (-23, s * 1.2), (-23, s * 5.4), (-24.6, s * 5.4)], 8.4, 8.75, eigen(k), .05); dom(k, -42.4, s * 3.8, .9, 8.6); flachradar(k, -26.4, s * 3, s * .5, 9.6); inseln(k, -36, s * 5.5, 8.4, 5); ciws(k, -45.6, s * 5, H, PI) if False else None; k.bei(-30, s * 5.6, 0, lambda: klima(k, 0, 0, 8.5))
    kram(k, -43.6, -41, -3, 3, 8.6, 5, 5); kasten(k, -44.6, 0, .4, 7, H, 7.6, stoff(k, 0x4b555d)); landeplatz(k, -52, 13, 6, H); bugheck(k, L, B, F, .1, .035)
    for y in (-3.2, 3.2): pass
# ---------------------------------------------------------------- submarines
def ubootstoff(k, c=0x262c33, p=(2.4, 1.5)): return stoff(k, c, rough=.55, metal=.1, var=.1, schmutz=.35, platten=p, fuge=.3, streif=.35, ton=.12)
def uboot(k, st, m, streif=True):
    leib(k, st, m, 26)
def turmflosse(k, x0, x1, w, z0, z1, m):   # the sail: a drop from above
    P = [(x1, 0), (x1 - .9, -w * .62), (x1 - 2.4, -w), ((x0 + x1) / 2, -w), (x0 + 2, -w * .55), (x0, 0)]; a = P + [(x, -y) for x, y in reversed(P[1:-1])]; b = [(x0 + .3 + (x - x0) * .95, y * .82) for x, y in a]; schraeg(k, a, b, z0, z1, m, .15)
def ruder(k, x, m, w=8, own=True):
    fluegel(k, [(.6, x + 2.2, x - 1.8, 1.6, .5), (w, x + 1, x - 2.2, 1.6, .25)], m); finne(k, 0, [(x + 2, 2), (x + 1, 6), (x - 1.8, 6), (x - 2, 1)], m, 0, .7)
    if own: [marke(k, [(x + 1.4, s * (w - 1.8)), (x - 2.4, s * (w - 1.8)), (x - 2.4, s * (w + .2)), (x + 1.4, s * (w + .2))], eigen(k)) for s in (-1, 1)]
def eigenrand(k, st, t=.86):       # the owner's band along both flanks
    for s in (-1, 1):
        P = [(x, s * w * t) for x, w, *_ in st if w > 1.2]; Q = [(x, s * (w - .2)) for x, w, *_ in st if w > 1.2]; marke(k, P + Q[::-1], eigen(k, -10), 1.5)
def war2(k):                       # Ohio
    m = ubootstoff(k); st = [(-40.4, .3, 1, .4), (-34, 2, 1.2, 1.7), (-20, 5.4, 1.4, 3), (28, 5.6, 1.4, 3), (35, 4.4, 1.4, 2.6), (39, 2.2, 1.4, 1.6), (40.4, .3, 1.4, .4)]; uboot(k, st, m); d = ubootstoff(k, 0x343b43)
    block(k, -23.4, 7, 3.4, 3.4, 4.7, d, 1.6, 2.4, .3); turmflosse(k, 8, 19.6, 2.1, 4, 9.4, d); fluegel(k, [(1.4, 16, 12.8, 7.4, .4), (6, 15, 12.6, 7.4, .2)], d)
    for i in range(7):
        for s in (-1, 1): x, y = 3 - i * 3.4, s * 2; zyl(k, x, y, 1.42, 4.6, 4.78, ubootstoff(k, 0x4c555e), 26); zyl(k, x, y, 1.16, 4.75, 4.86, ubootstoff(k, 0x3a424a), 26); kasten(k, x - 1.25, y, .5, .5, 4.7, 5, stahl(k))
    [zyl(k, x, y, .24, 9.3, 11.5, stahl(k)) for x, y in ((14.6, 0), (13.2, .5), (12, -.4))]; marke(k, [(9.6, -1.2), (11.4, -1.6), (11.4, 1.6), (9.6, 1.2)], eigen(k)); ruder(k, -35, m, 8); zyl(k, 26, 0, .8, 4.2, 4.5, d, 18); zyl(k, -27, 0, .8, 3.6, 3.95, d, 18); eigenrand(k, st); marke(k, [(33, -3), (35, -2.8), (35, 2.8), (33, 3)], eigen(k))
def war2m1(k):                     # Type VII
    m = ubootstoff(k, 0x434d55, (3, 1)); st = [(-40.4, .1, 2, .8), (-34, 1.4, 1.8, 1.4), (-18, 3, 1.6, 2), (18, 3.1, 1.6, 2), (32, 2, 2, 1.8), (40.4, .1, 2.6, 1)]; uboot(k, st, m); [leib(k, [(-16, .3, 1, .4), (-10, 1.8, 1.2, 1.4), (8, 1.9, 1.2, 1.4), (17, .3, 1, .4)], m, 18, s * 3.2) for s in (-1, 1)]
    P = [(38.6, 0), (30, -1.3), (8, -1.9), (-14, -1.8), (-32, -1.1), (-37, 0)]; k.prisma(P + [(x, -y) for x, y in reversed(P[1:-1])], 3.2, 4.2, holz(k, 0x5d5142), .1); d = ubootstoff(k, 0x59646c, (2, 1.4))
    P = [(6, 0), (4.6, -1.7), (2, -2.2), (-3.6, -2), (-7.4, -1.4), (-7.4, 1.4), (-3.6, 2), (2, 2.2), (4.6, 1.7)]; schraeg(k, P, [(x * .97, y * .92) for x, y in P], 3.6, 7.4, d, .1); k.prisma([(x * .84, y * .76) for x, y in P], 7.3, 7.45, dunkel(k, 0x23282d), 0); [zyl(k, x, y, .28, 7.4, 10, stahl(k)) for x, y in ((1.6, 0), (.2, .3))]; zyl(k, 3.2, .2, .5, 7.4, 8.4, stahl(k), 12); flak(k, -5.4, 0, 7.1, PI, .7, 2, False)
    k.bei(12, 0, 0, lambda: (zyl(k, 0, 0, 1, 4.2, 4.8, stahl(k), 16), kasten(k, 0, 0, 1.6, 1.1, 4.8, 5.8, stahl(k)), k.rohr([(.4, 0, 5.4), (6, 0, 5.8)], .28, dunkel(k, 0x33393f)))); stab(k, (38, 0, 4), (4, 0, 9), .07, dunkel(k)); stab(k, (-36, 0, 4), (-7, 0, 8), .07, dunkel(k)); [zyl(k, x, 0, .55, 4.2, 4.5, d, 14) for x in (22, -20, 28)]; ruder(k, -35.6, m, 4, False); eigenrand(k, st, .72)
    marke(k, [(-3.4, -1.5), (-1.4, -1.5), (-1.4, 1.5), (-3.4, 1.5)], eigen(k)); marke(k, [(30, -1.4), (34, -.9), (34, .9), (30, 1.4)], eigen(k))
def war2m2(k):                     # Nautilus
    m = ubootstoff(k, 0x2f363e); st = [(-40.4, .2, 1, .4), (-32, 2.6, 1.4, 2), (-20, 4.7, 1.4, 2.8), (26, 4.8, 1.4, 2.8), (36, 3.8, 1.6, 2.4), (39.4, 2, 1.6, 1.6), (40.4, .3, 1.6, .5)]; uboot(k, st, m); d = ubootstoff(k, 0x434c55, (5.8, 1.1))
    P = [(36.6, 0), (32, -2.2), (-26, -2.2), (-31, 0)]; k.prisma(P + [(x, -y) for x, y in reversed(P[1:-1])], 3.4, 4.8, d, .15); turmflosse(k, 7, 19, 1.9, 4.6, 9.6, ubootstoff(k, 0x3d464e)); [zyl(k, x, y, .24, 9.5, 12, stahl(k)) for x, y in ((15, 0), (13.4, .4), (12, -.3))]
    for x in (26, 2, -8, -18): zyl(k, x, 0, .8, 4.8, 5, stahl(k, 0x4b545c), 18)
    [k.box(x - .3, -2.1, .3, 4.2, 4.75, 4.9, dunkel(k), 0) for x in range(-24, 34, 6)]; fluegel(k, [(3, 32, 28.8, 2, .4), (7.6, 31, 28.6, 2, .2)], m); ruder(k, -34.6, m, 6.8); marke(k, [(9, -1.1), (11, -1.5), (11, 1.5), (9, 1.1)], eigen(k)); eigenrand(k, st); marke(k, [(33.6, -1.7), (35.4, -.9), (35.4, .9), (33.6, 1.7)], eigen(k))
def war2m3(k):                     # Los Angeles
    m = ubootstoff(k, 0x1f242a); st = [(-40.4, .2, 1, .4), (-36, 1.4, 1.2, 1.3), (-24, 4.4, 1.4, 2.8), (30, 4.6, 1.4, 2.8), (37, 3.4, 1.4, 2.2), (39.6, 1.6, 1.4, 1.3), (40.4, .2, 1.4, .3)]; uboot(k, st, m); d = ubootstoff(k, 0x2d343b); turmflosse(k, 6, 17, 1.45, 3.6, 9, d); fluegel(k, [(1, 13.8, 11, 7.2, .35), (5, 13, 10.8, 7.2, .18)], d); [zyl(k, x, y, .22, 8.9, 11, stahl(k)) for x, y in ((13.4, 0), (12.2, .3), (11, -.3))]
    for i in range(6):
        for s in (-1, 1): zyl(k, 35 - i * 2.3, s * 1.7, .8, 2.4, 4.42 - (.55 if i == 0 else .12 if i == 1 else 0), ubootstoff(k, 0x49525b), 20)
    zyl(k, 0, 0, .8, 4, 4.4, d, 18); zyl(k, -16, 0, .8, 4, 4.4, d, 18); ruder(k, -34.6, m, 7); marke(k, [(7.6, -.8), (9.8, -1.2), (9.8, 1.2), (7.6, .8)], eigen(k)); eigenrand(k, st); marke(k, [(18.6, -2.8), (20.2, -2.8), (20.2, 2.8), (18.6, 2.8)], eigen(k))
# ---------------------------------------------------------------- carriers
def schlepper(k, x, y, a, z, c=0xd9a42c): k.bei(x, y, a, lambda: (kasten(k, 0, 0, 1.9, 1.05, z, z + .7, stoff(k, c, rough=.6)), kasten(k, .4, 0, .6, .8, z + .7, z + .95, dunkel(k))))
def traeger(k, m):                 # m: 0 Midway, 1 Nimitz, 2 Ford
    c = (0x5a4f42, 0x33383d, 0x2c3138)[m]; Z = 9; W = weiss(k); gelb = stoff(k, 0xc99a2c, rough=.7, schmutz=.3); dk = stoff(k, 0x17191b, rough=.95, schmutz=0); s_ = rumpfstoff(k)
    F = [[0, 0], [.02, .22], [.08, .62], [.18, .9], [.24, 1], [.94, 1], [.985, .86], [1, .8]]; rumpf(k, 142, 8.6, F, 5, seite=s_, rand=False)
    D = [(68, -6.6), (69, -5.4), (69, 5.4), (68, 6.6), (50, 9.2), (40, 13.2), (-40, 14), (-60, 13), (-69, 11), (-70, 9.6), (-70, -9), (-68, -10.6), (-52, -13.4), (-42, -17.6), (14, -17.8), (22, -15.4), (30, -10.2), (44, -8.6)]
    def rein(P, d):                # the outline moved in
        n = len(P); o = []
        for i in range(n):
            (ax, ay), (bx, by), (cx, cy) = P[i - 1], P[i], P[(i + 1) % n]; u, v = (bx - ax, by - ay), (cx - bx, cy - by); lu, lv = math.hypot(*u), math.hypot(*v); nx, ny = -(u[1] / lu + v[1] / lv), u[0] / lu + v[0] / lv; q = math.hypot(nx, ny); f = d / max(.5, q / 2) / q; o.append((bx + nx * f, by + ny * f))
        return o
    P = form(142, 8.6, F, 1); 
    for s in (-1, 1): k.prisma([(66, s * 5), (48, s * 8.4), (38, s * 12), (-38, s * 12.6), (-60, s * 11), (-68, s * 8), (-68, 0), (66, 0)], 4.6, Z - 1.6, s_, .1)   # the hull widens under the deck
    innen = rein(D, .75); k.prisma(D, Z - 1, Z - .12, eigen(k), .1); fl = stoff(k, c, rough=.92, var=.14, schmutz=.4, platten=(10, 5) if m else None, planken=0 if m else 1.1, fuge=.35, streif=.35, ton=.1); k.prisma(innen, Z - .3, Z, fl, .06)
    for x, y in ((60, -8.9), (-65, -12.3), (-63, 13.6), (54, 9.9)): k.prisma([(x - 4.4, y * .82), (x + 4.4, y * .82), (x + 2.4, y + math.copysign(1.9, y)), (x - 2.4, y + math.copysign(1.9, y))], Z - 4, Z - 1.3, s_, .1); kasten(k, x, y, 4.6, 3.4, Z - 2.4, Z - 1.2, haus(k)); k.bei(x, y + (-.7 if y < 0 else .7), 0, lambda: mass(k, .7, lambda: ciws(k, 0, 0, 0, 1.6 if y > 0 else -1.6)), Z - 1.2)
    lifts = (((27, 1), (-34, 1), (-30, -1)), ((33, 1), (15, 1), (-39, 1), (-43, -1)), ((24, 1), (2, 1), (-46, -1)))[m]; hub = stoff(k, tone(c, .13), rough=.9, var=.1, schmutz=.35, platten=(5, 3.2), fuge=.3)
    for x, s in lifts: y0, y1 = (8.8, 15.6) if s > 0 else (-20.4, -13.4); kasten(k, x, (y0 + y1) / 2, 10.6, y1 - y0, Z - 1, Z + .04, hub, .06); [k.box(a, y0, .28, y1 - y0, Z, Z + .07, gelb, 0) for a in (x - 5.3, x + 5.02)]; [k.box(x - 5.3, b, 10.6, .28, Z, Z + .07, gelb, 0) for b in (y0, y1 - .28)]
    def T(x, y): a = -.158; return (-27 + x * math.cos(a) - y * math.sin(a), -6.2 + x * math.sin(a) + y * math.cos(a))
    R = lambda x, y, w, h: [T(x, y), T(x + w, y), T(x + w, y + h), T(x, y + h)]; f2 = dict(fein=30)
    marke(k, R(-41, -4.9, 76, 9.8), stoff(k, tone(c, -.14), rough=.95, var=.16, schmutz=.4, streif=.6), **f2); r = random.Random(4)
    gummi = stoff(k, tone(c, -.42), rough=.95, var=.2, schmutz=0, streif=0)
    for i in range(34): x, y, l = r.uniform(-26, 6), r.choice((-1.6, 1.4, 0)) + r.gauss(0, .5), r.uniform(4, 13); marke(k, R(x, y, l, r.uniform(.12, .34)), gummi, **f2)   # the tyres of the landings
    for y in (-4.9, 4.4): marke(k, R(-41, y, 84 if y > 0 else 76, .5), W, **f2)
    for i in range(12): marke(k, R(-39 + i * 6.5, -.32, 4, .64), W if m == 0 else gelb, **f2)
    for i in range(24): marke(k, R(-41 + i * 3.45, 5.5, 2, .42), stoff(k, 0xb23526, rough=.7), **f2)
    for i in range(3 if m == 2 else 4): a, b = T(-24 + i * 4.6, -4.6), T(-24 + i * 4.6, 4.6); stab(k, (*a, Z + .22), (*b, Z + .22), .13, stahl(k, 0xaab0b5)); [zyl(k, *T(-24 + i * 4.6, q), .42, Z, Z + .4, gelb, 10) for q in (-4.9, 4.9)]
    for i in range(-2, 3): marke(k, R(-40.4, i * 1.7 - .45, 3, .9), W, **f2)
    def katapult(a, b, c_, d):     # the slot with its bright edges, the shield behind it
        strich(k, [(a, b), (c_, d)], 1.1, stoff(k, tone(c, .2), rough=.8, var=.2), 30); strich(k, [(a, b), (c_, d)], .3, dk, 30); l = math.hypot(c_ - a, d - b); nx, ny = -(d - b) / l * .75, (c_ - a) / l * .75; [strichel(k, a + q * nx, b + q * ny, c_ + q * nx, d + q * ny, .22, 2, 1.4, W) for q in (-1, 1)]
        k.bei(a - 2.4, b, math.atan2(d - b, c_ - a), lambda: (kasten(k, 0, 0, 1.5, 4.4, Z, Z + .1, haus(k, 0x6f7a83)), [kasten(k, 0, q * 1.45, 1.2, 1.3, Z + .08, Z + .16, haus(k, 0x8d979f)) for q in (-1, 0, 1)]))
    for s in (-1, 1): katapult(26, s * 4.6 + .4, 67, s * 3.4)
    if m:
        for y in (-3, 2): katapult(*T(12, y), *T(38, y - .8))
    # the number on the bow, foul lines, a crosswise band in the owner's colour before the island
    n = ('41', '68', '78')[m]; Z7 = {'4': [(0, 0, 0, 1), (0, 1, 1, 1), (1, 0, 1, 2)], '1': [(.5, 0, .5, 2)], '6': [(0, 0, 1, 0), (0, 0, 0, 2), (0, 2, 1, 2), (1, 1, 1, 2), (0, 1, 1, 1)], '8': [(0, 0, 1, 0), (0, 0, 0, 2), (0, 2, 1, 2), (1, 0, 1, 2), (0, 1, 1, 1)], '7': [(0, 0, 1, 0), (1, 0, 1, 2)]}
    for i, z in enumerate(n):
        for a, b, c_, d in Z7[z]: u = lambda x, y: (62.4 - y * 2.1, -2 + i * 2.7 + x * 1.5); strich(k, [u(a, b), u(c_, d)], .5, W, 30)
    strich(k, [(22, 7), (47, 6.2)], .3, gelb, 30); strich(k, [(-62, 5.2), (14, 5.2)], .3, W, 30); strichel(k, -62, 5.8, 14, 5.8, .3, 1.5, 1.5, stoff(k, 0xb23526, rough=.7)); marke(k, [(-69, -8.4), (-66.6, -8.7), (-66.6, 10.4), (-69, 9.8)], eigen(k), 30); marke(k, [(67.9, -5.2), (68.2, -5), (68.2, 5), (67.9, 5.2), (65.8, 5.6), (65.8, -5.6)], eigen(k), 30)
    for x, y in [(r.uniform(-60, 60), r.uniform(-6, 8)) for _ in range(46)]: k.scheibe(x, y, .16, Z + .1, dk, 6)
    # the island
    x, l = ((-6, 17), (-13, 14), (-27, 9))[m]; h = haus(k, 0x88939b)
    def insel():
        block(k, -l / 2, l / 2, 2.5, Z, Z + 5, haus(k, HELL), .8, .8, .2); bruecke(k, -l / 2 + 2, l / 2 - .3, 2.2, Z + 5, Z + 8.4, .8, nock=.8); bruecke(k, -l / 2 + 3, l / 2 - 1.8, 1.6, Z + 8.4, Z + 11, .7); g = glas(k); kasten(k, 0, 2.3, l * .7, .25, Z + 6.6, Z + 7.6, g)
        zyl(k, -.6, 0, .75, Z + 11, Z + 17, stahl(k, 0x7d868d), 12); [stab(k, (-.6 - q, -3 + q, Z + 13 + q * 2), (-.6 - q, 3 - q, Z + 13 + q * 2), .17, stahl(k)) for q in (0, .7, 1.4)]; [zyl(k, -.6 - q, s * (3 - q), .26, Z + 13 + q * 2, Z + 14 + q * 2, W, 8) for q in (0, .7, 1.4) for s in (-1, 1)]; dom(k, l / 2 - 3.2, 0, .95, Z + 11); dom(k, -l / 2 + 1.1, 1, .8, Z + 5); dom(k, -l / 2 + 1.1, -1, .6, Z + 5)
        if m == 0: grossschlot(k, -4.4, 1.35, Z + 5, Z + 12, l=1.7)
        punkt(k, 'radar', -l / 2 + 4.2, 0, Z + 13); zyl(k, -l / 2 + 4.2, 0, .4, Z + 10, Z + 12.6, stahl(k), 10); marke(k, [(1.4, -1.5), (3, -1.5), (3, 1.5), (1.4, 1.5)], eigen(k)); kram(k, -l / 2 + .6, l / 2 - .8, -2.2, 2.2, Z + 5, 10, 3)
        if m == 2: [flachradar(k, *q, Z + 5) for q in ((l / 2 - .4, 1.6, .5), (-l / 2 + .4, -1.6, PI + .5))]
    k.bei(x, 10.8, 0, insel)
    if m: k.bei(x - l / 2 - 4.8, 10.4, .1, lambda: (kasten(k, 0, 0, 4.4, 1.7, Z + .3, Z + 1.6, gelb), k.rohr([(-1, 0, Z + 1.8), (4.6, 0, Z + 4)], .24, gelb), [kasten(k, a, b, .8, .5, Z, Z + .6, dk) for a in (-1.4, 1.4) for b in (-.9, .9)]))
    for a in ((8.6, 10.6, .2), (6.4, 11.8, 1.3), (-50, 9, 0), (-48, 10.4, .4), (45, 6.8, 2.2), (-2, 7.4, 3)): schlepper(k, *a, Z)
    schlepper(k, -52.6, 9, 0, Z, 0xb23526)
    for i in range(18):            # catwalks and life rafts along the edge
        xx = -58 + i * 5.6
        if not any(abs(xx - a) < 7 and s > 0 for a, s in lifts) and xx < 38: kasten(k, xx, 13.9 + .2 * (xx > -40), 4.6, .9, Z - 1.6, Z - 1.3, haus(k, 0x59636b), 0); inseln(k, xx - 1, 14.3, Z - 1.4, 3)
# ---------------------------------------------------------------- cruiser and radar ship
def war4(k):                       # Ticonderoga
    H = 3.8; F = F_BURKE; rumpf(k, 86, 7.4, F, H); anker(k, 86, H, 1.1); wellenbrecher(k, 27.6, 4.4, H); zellen(k, 20.4, 0, 8, 6, H, 1.22); stufe(k, -16, 13, 5.6, H, 7, haus(k), 1.4, 1)
    block(k, -1.6, 12.6, 4.9, 7, 11.4, haus(k, HELL), 2.2, 1.4); bruecke(k, 2, 12, 4, 11.4, 14.4, 1.8, nock=1.2); block(k, -15.4, -7.4, 4.4, 7, 11, haus(k, HELL), 1.6, 1.6); schlot(k, -4.4, 2.6, 7, 13.4, 2.6); schlot(k, -11, 2.4, 11, 14, 2.6); mast(k, 3.6, 14.4, 22, 4); mast(k, -7.6, 11, 19, 3)
    for s in (-1, 1): flachradar(k, 11.6, s * 3.8, s * .8, 8.4); flachradar(k, -15.2, s * 3.6, PI - s * .8, 8); rhib(k, -4, s * 5, 7.2, 3.8); inseln(k, 5, s * 5.2, 7, 5); inseln(k, -14, s * 5, 7, 5); dom(k, 1, s * 2.6, .9, 11.4); dom(k, -13.6, s * 2.6, .8, 11)
    k.prisma(ecken(-1.4, .6, 4.4, .4), 11.3, 11.6, eigen(k), .05); kram(k, -15, -8, -3.8, 3.8, 11, 9, 3); kram(k, 3, 10, -3, 3, 14.4, 9, 5); kram(k, -15, 12, -5.2, 5.2, 7, 14, 6); zellen(k, -23, 0, 8, 6, H, 1.22); landeplatz(k, -35, 12.6, 5.6, H); bugheck(k, 86, 7.4, F, .1, .035)
def war5(k):                       # a radar ship
    H = 4; F = [[0, 0], [.04, .3], [.12, .66], [.22, .9], [.32, 1], [.9, 1], [.98, .92], [1, .84]]; hell = haus(k, 0xa3acb2); rumpf(k, 81, 7.6, F, H, seite=rumpfstoff(k, 0x8a949b)); anker(k, 81, H, 1.1); block(k, -25.6, 19, 6, H, 7, hell, 2.4, 1); m = stoff(k, 0xe9ebea, rough=.45, var=.04, schmutz=.12, platten=(3, 2), fuge=.25)
    for x, r in ((-6, 6.8), (-20, 4.4), (24, 2.6)): dom(k, x, 0, r, 7 if x < 20 else H, m, .8); reifen(k, x, 0, r * .82, r * .9, eigen(k)) if False else None
    bruecke(k, 6, 17.4, 5, 7, 12, 2.4, hell, nock=1.8); block(k, 7, 12.4, 3.4, 12, 14, hell, 1); k.prisma(ecken(8, 10.6, 2.8, .3), 13.9, 14.2, eigen(k), .05); mast(k, 13.6, 12, 22, 4); [dom(k, 2.8, s * 4.2, 1.3, 7) for s in (-1, 1)]; [schlot(k, -13.4, 1.3, 7, 10.4, 1.6, s * 4, 2) for s in (-1, 1)]
    for s in (-1, 1): rhib(k, -1.6 + 3, s * 7 - s * 1.6, 7.2, 3.6) if False else None; inseln(k, -24, s * 5, 7, 5); [flachradar(k, 18.6, s * 3, s * .5, 8)]
    kram(k, -25, 5, -5.4, 5.4, 7, 16, 4); landeplatz(k, -32.8, 12, 5.8, H); bugheck(k, 81, 7.6, F, .09, .035)

# ---------------------------------------------------------------- merchants
KISTEN = [0x7a2f25, 0x8c3b2b, 0x274a70, 0x33618f, 0x6c7277, 0x8f9498, 0x9c7230, 0x3f6243, 0xa9a69c, 0x55302c, 0x1f5a63]
def kiste(k, x, y, z, l, b, h, c):  # a container: ribs, corner posts, doors
    m = stoff(k, c, rough=.6, var=.1, schmutz=.35, rillen=.62, streif=.2); kasten(k, x, y, l, b, z, z + h, m, .05); r = stoff(k, tone(c, -.25), rough=.6, schmutz=.2)
    for s in (-1, 1): k.box(x + s * (l / 2 - .14) - .14, y - b / 2, .28, b, z + h - .02, z + h + .05, r, 0); k.box(x - l / 2, y + s * (b / 2 - .08) - .08, l, .16, z + h - .02, z + h + .05, r, 0)
def stapel(k, bays, b, z, seed, l=9.4):
    R = random.Random(seed); n = round((2 * b - 1.6) / 2.05); w = (2 * b - 1.6) / n
    for x in bays:
        hb = R.randint(2, 4); k.box(x - l / 2 - .4, -b + .7, l + .8, 2 * b - 1.4, z, z + .5, stoff(k, 0x3a3f44, rough=.8), .1)
        for j in range(n):
            t = max(1, hb + R.choice((-1, 0, 0, 0, 1))); y = -b + .8 + (j + .5) * w; own = R.random() < .22; c = O if own else R.choice(KISTEN); kz = R.random() < .3
            for i in range(t - 1): k.box(x - l / 2, y - w / 2 + .06, l, w - .12, z + .5 + i * 1.9, z + .5 + (i + 1) * 1.85, stoff(k, R.choice(KISTEN), rough=.6, rillen=.62), .04)
            zz = z + .5 + (t - 1) * 1.9
            if kz: [kiste(k, x + s * l / 4, y, zz, l / 2 - .12, w - .14, 1.85, R.choice(KISTEN)) for s in (-1, 1)]
            else: kiste(k, x, y, zz, l, w - .14, 1.85, c)
def frachtrumpf(k, l, b, seite, dk, H=5): rumpf(k, l, b, F_FRACHT, H, stoff(k, dk, rough=.8, var=.16, schmutz=.4, platten=(6, 3), fuge=.3, streif=.35), stoff(k, seite, rough=.5, var=.12, schmutz=.3, streif=.4)); bugheck(k, l, b, F_FRACHT, .045, .02)
def wohnhaus(k, x, l, w, z, schorn=True, h=9):   # the white house: decks, bridge with its wings, funnel, lifeboats
    m = stoff(k, 0xc9ccca, rough=.5, var=.05, schmutz=.2, streif=.25, platten=(2.6, 1.6), fuge=.2); block(k, x - l / 2, x + l / 2, w / 2 - .6, z, z + h * .55, m, .4, .3, .1); bruecke(k, x - l / 2 + .6, x + l / 2 + .2, w / 2 - 1.2, z + h * .55, z + h, .7, m, m); zf = z + h * .68
    for s in (-1, 1): kasten(k, x + l * .22, s * (w / 2 - .6), l * .38, 2, zf, zf + .4, m); kasten(k, x + l * .4, s * (w / 2 - .4), .25, 2.2, zf + .2, zf + 1.3, m)
    zyl(k, x - .4, 0, .3, z + h, z + h + 4.6, m, 10); [stab(k, (x - .4, -2.2 + q, z + h + 2.4 + q), (x - .4, 2.2 - q, z + h + 2.4 + q), .14, m) for q in (0, .9)]; dom(k, x - l * .3, 1.7, .62, z + h, fuss=.4); dom(k, x - l * .3, -1.7, .45, z + h, fuss=.4); kram(k, x - l / 2 + 1, x + l / 2 - 1.6, -w / 2 + 2, w / 2 - 2, z + h, 7, round(w * 10))
    if schorn: schornstein(k, x - l / 2 - 2.2, z, z + h * .95)
    for s in (-1, 1):
        if schorn: k.bei(x - l / 2 - 2, s * (w / 2 - 1), 0, lambda: leib(k, [(-1.9, .1, z + 3, .1), (-1.2, .72, z + 3, .7), (1.2, .72, z + 3, .7), (2, .1, z + 3, .1)], stoff(k, 0xd0611f, rough=.5), 14))
def schornstein(k, x, z0, z1): punkt(k, 'schlot', x, 0, z1); block(k, x - 1.7, x + 1.7, 1.9, z0, z1, eigen(k), .7, .7, .15); k.prisma(ecken(x - 1.3, x + 1.3, 1.45, .5, .5), z1 - .1, z1 + .15, dunkel(k), 0); [zyl(k, x - .5 + a * .5, b * .7, .32, z1, z1 + .8, stahl(k, 0x6a7076), 12) for a in (0, 2) for b in (-1, 1)]; k.prisma([(x - 1.75, -1.95), (x - .9, -1.95), (x - .9, 1.95), (x - 1.75, 1.95)], z1 - 1.4, z1 - .7, weiss(k), 0) if False else None
def winde(k, x, z, b=2.6):
    for s in (-1, 1): k.bei(x, s * b * .55, 0, lambda: (kasten(k, 0, 0, 1.6, 1, z, z + .5, stahl(k)), k.rohr([(0, -.8, z + .8), (0, .8, z + .8)], .5, stoff(k, 0x5d4a34)))); poller(k, x - 2.4, s * b, z); poller(k, x + 2, s * b * .7, z); k.rohr([(x + .6, s * b * .55, z + .3), (x + 5, s * b * .3, z + .3)], .15, dunkel(k))
    zyl(k, x - 4, 0, .28, z, z + 9, weiss(k), 10); stab(k, (x - 4, -1.2, z + 7), (x - 4, 1.2, z + 7), .14, weiss(k))
def trade0(k):                     # a coaster
    H = 5; frachtrumpf(k, 65, 6.6, 0x20433a, 0x5b3328); k.box(-16.4, -4.7, 42, 9.4, H, H + 1.4, stoff(k, 0x4a5256, rough=.8), .15); R = random.Random(2)
    for i, x in enumerate((-15.8, -2, 11.8)):
        for j in range(5): kasten(k, x + 1.3 + j * 2.6, 0, 2.4, 8.6, H + 1.4, H + 2.1, stoff(k, 0x7e8a86 if (i + j) % 2 else 0x89958f, rough=.6, schmutz=.45, rillen=.8), .14)
    for x, s in ((-2.6, 1), (11.2, -1)):
        zyl(k, x, 0, 1.3, H, H + 9, stoff(k, 0xb98a27, rough=.6), 18); kasten(k, x, 0, 2.6, 2.8, H + 8, H + 9.6, stoff(k, 0xcf9d2f, rough=.6)); g = stoff(k, 0xcf9d2f, rough=.6, schmutz=.35)
        for q in (-.5, .5): stab(k, (x, q, H + 9), (x + 11, s * 1.6 + q * .4, H + 9.4), .2, g)
        [stab(k, (x + i * 1.5, s * i * .22 - .5, H + 9.05), (x + (i + 1) * 1.5, s * (i + 1) * .22 + .45, H + 9.1), .11, g) for i in range(7)]; kasten(k, x + .9, s * -1.2, 1, .9, H + 8.6, H + 10, glas(k))
    wohnhaus(k, -23.4, 8.4, 11.6, H); winde(k, 27, H, 2.4); kram(k, -31, -29.4, -3.6, 3.6, H, 5, 3)
def trade1(k): H = 5; frachtrumpf(k, 84, 7.4, 0x16304c, 0x4d2f29); stapel(k, (-19, -8.4, 2.2, 12.8, 23.4), 7.4, H, 5); wohnhaus(k, -29.6, 7.4, 13.6, H, h=11); winde(k, 34, H, 2.8); kram(k, -40, -37, -4, 4, H, 6, 2)
def trade2(k):
    H = 5; frachtrumpf(k, 112, 9, 0x23282e, 0x4d2f29); stapel(k, (-49, -29, -18.4, -7.8, 2.8, 26, 36.4), 9, H, 9); wohnhaus(k, 15.6, 6.4, 18, H, False, h=12); block(k, -42.6, -35.4, 5, H, H + 6, haus(k, 0x9aa3a8), .5); schornstein(k, -39, H + 6, H + 13); [kasten(k, -39, s * 6.6, 5, 2, H, H + 2, haus(k)) for s in (-1, 1)]; winde(k, 47, H, 3.2)
    m = haus(k, 0x59636b); [kasten(k, x, 0, .5, 16, H, H + 4.6, m) for x in (-23.7, -13.1, -2.5, 8.1, 31.2, 41.8, -34.6)]
def tanker(l, b, seite, n):
    def f(k):
        H = 5; h = l / 2; x0, x1 = -h + l * .24, h - 8; frachtrumpf(k, l, b, seite, 0x6e2f22); rot = stoff(k, 0x5c261b, rough=.7); r_ = stoff(k, 0xb9a48f, rough=.5, schmutz=.35); gr = stoff(k, 0x8d9488, rough=.5)
        for i in range(n): kasten(k, x0 + (x1 - x0) * i / n, 0, .5, 2 * b - 3.4, H, H + .4, rot, 0)
        for y, m, z in ((-1.7, r_, .9), (-.9, gr, .9), (0, r_, 1.1), (.9, stoff(k, 0xa9782e, rough=.5), .9), (1.7, r_, .9)): k.rohr([(x0 - 2, y, H + z), (x1, y, H + z)], .3, m)
        for i in range(round((x1 - x0) / 4)): kasten(k, x0 + 2 + i * 4, 0, .4, 4.6, H, H + .8, rot, 0)
        k.box(x0, 2.5, x1 - x0, 1, H + 1.4, H + 1.6, stoff(k, 0x757c80, rillen=.5), 0); xm = x0 + (x1 - x0) * .48     # the catwalk, the manifold across
        for i in range(5): xx = xm - 2 + i; k.rohr([(xx, -b + 1.6, H + 1.4), (xx, b - 1.6, H + 1.4)], .25, (r_, gr)[i % 2]); [k.rohr([(xx, s * (b - 1.5), H + 1.4), (xx, s * (b - 1), H + 1.4)], .42, stahl(k)) for s in (-1, 1)]
        for i in range(n):
            xx = x0 + (x1 - x0) * (i + .5) / n
            for s in (-1, 1): zyl(k, xx, s * b * .56, .8, H, H + .7, stoff(k, 0x9a8f80), 18); zyl(k, xx - 1.6, s * b * .56, .3, H, H + 2, weiss(k), 8); k.rohr([(xx, s * 1.8, H + .7), (xx, s * b * .5, H + .7)], .2, r_)
        for s in (-1, 1): g = stoff(k, 0xc9962c, rough=.6); zyl(k, xm - 4, s * b * .34, .9, H, H + 5, g, 16); stab(k, (xm - 4, s * b * .34, H + 5), (xm - 4 + l * .1, s * b * .42, H + 5.8), .34, g)
        wohnhaus(k, -h + l * .155, l * .1, 2 * b - 1.6, H, h=10); winde(k, h - 9.4, H, 3); kram(k, -h + 2.4, -h + 5, -b * .5, b * .5, H, 5, 3)
    return f
def boot(k):                       # the landing craft with its load
    H = 3.2; A = [(23, -6.4), (21.4, -8.2), (-19, -8.6), (-22.4, -7), (-23, -4), (-23, 4), (-22.4, 7), (-19, 8.6), (21.4, 8.2), (23, 6.4)]; f = lambda d: [(x - d if x > 0 else x + d, y - math.copysign(d, y)) for x, y in A]; s_ = rumpfstoff(k, 0x66717a)
    schraeg(k, A, f(.45), 0, 1.1, eigen(k), 0); schraeg(k, f(.45), f(1), 1.1, 2, s_, 0); m = haus(k, 0x59646c)
    for s in (-1, 1): k.prisma([(20.6, s * 5.7), (20.6, s * 7.1), (-19, s * 7.5), (-19, s * 5.7)], 1, 4.6, haus(k, 0x737e87), .12); [kasten(k, -14 + i * 4.4, s * 6.6, 1.4, .7, 4.6, 5.1, haus(k), .06) for i in range(8)]; strich(k, [(-18, s * 7.1), (20, s * 6.7)], .22, stoff(k, 0xb9912f)) if False else None; poller(k, 18.6, s * 6.4, 4.6); k.prisma([(-20.8, s * 3), (-20.8, s * 6.6), (-19, s * 7.4), (-19, s * 3)], 1, 4, m, .1)
    k.box(-11, -5.8, 31, 11.6, 1.6, 1.9, deck(k, 0x363d43), 0); schraeg(k, [(20, -5.7), (22, -5.4), (22, 5.4), (20, 5.7)], [(19.6, -5.7), (20.4, -5.4), (20.4, 5.4), (19.6, 5.7)], 1.6, 4.4, m, .08); [stab(k, (20 + i * .5, -5, 4.2 - i * .55), (20 + i * .5, 5, 4.2 - i * .55), .12, stahl(k)) for i in range(5)]
    punkt(k, 'schlot', -17, 3.8, 6); k.box(-20.4, -6.6, 9.2, 13.2, 1, 4.4, haus(k), .15); bruecke(k, -18.8, -12.6, 2.9, 4.4, 9, 1, m=haus(k, HELL)) if False else k.bei(0, -2.8, 0, lambda: bruecke(k, -18.8, -12.6, 2.7, 4.4, 8.6, 1)); mast(k, -17, 8.4, 13, 1.8); zyl(k, -17, 3.8, 1.2, 4.4, 6.6, dunkel(k, 0x33383d), 18); flak(k, -13.6, 4.6, 4.4, .6, .9); rhib(k, -17.6, 6.4 - .4, 4.6, 3) if False else None; k.box(-21.6, -4, 1.4, 8, 2, 3.2, eigen(k), .1)
    import teile.fahrzeug as F
    for x, y, g in ((13, -2.9, 0), (13, 2.9, 0)): k.bei(x, y, g, lambda: mass(k, .62, lambda: F.panzer(k, turm=True)), 1.9)
    for x, y in ((1.4, -2.9), (1.4, 2.9), (-7.6, 2.9), (-7.6, -2.9)): k.bei(x, y, 0, lambda: mass(k, .9, lambda: F.lkw(k, 9, 0x4c5634, plane=True)), 1.9)
# ---------------------------------------------------------------- what is mounted on a deck
def fitluft(k): zyl(k, 0, 0, 4.4, 0, .8, haus(k), 28); kasten(k, -.6, 0, 3.6, 2.6, .8, 3.4, haus(k, HELL)); [(k.bei(.6, s * 3.2, 0, lambda: (kasten(k, 0, 0, 8.8, 3.2, 2, 5, weiss(k), .2), [kasten(k, 4.5, q * .75, .2, 1.3, 2.3, 4.7, stoff(k, 0xb23526)) for q in (-1, 1)], kasten(k, -.5, 0, .5, 3.3, 2, 5.06, haus(k)), k.box(-3.6, -.5, 1.6, 1, 5, 5.06, eigen(k), 0)))) for s in (-1, 1)]; dom(k, -2.4, 0, 1, 3.4)
def fitjagd(k):
    import teile.flug as L
    zyl(k, 0, 0, 8.8, 0, .4, deck(k), 48); reifen(k, 0, 0, 7.6, 8.2, weiss(k)); scheibe(k, 0, 0, 7.2, eigen(k, -20), 40); L.heli(k)
def fitland(k):
    for s in (-1, 1): k.bei(0, s * 4.1, 0, lambda: (kasten(k, 0, 0, 14, 6, 0, 3, haus(k, 0x59654a)), [kasten(k, -.4, q, 12, 2.2, 3, 4.6, stoff(k, 0x6d7a56, rough=.6, rillen=2.4), .3) for q in (-1.45, 1.45)], [zyl(k, 5.9, q, .8, 3, 4.4, dunkel(k), 16) for q in (-1.45, 1.45)], k.box(-5, -2.9, 1.2, 5.8, 4.58, 4.66, eigen(k), 0)))
def fitlaser(k): zyl(k, 0, 0, 5.2, 0, .8, haus(k), 32); zyl(k, 0, 0, 3.6, .8, 3, haus(k, HELL), 28); dom(k, 0, 0, 3.4, 2.4, haus(k, 0xaab2b8), .2); k.rohr([(1.4, 0, 6), (6, 0, 6)], 1.5, haus(k, 0x48515a)); k.rohr([(6, 0, 6), (6.3, 0, 6)], 1.1, stoff(k, 0xff5030, emit=3, schmutz=0)); marke(k, [(-5, -1.5), (-3.8, -2), (-3.8, 2), (-5, 1.5)], eigen(k))
def balken(k): m = weiss(k); k.box(-.7, -5, 1.4, 10, 5, 5.7, m, .15); k.box(-1.3, -4.8, .6, 9.6, 5.1, 5.6, stahl(k, 0x4f585f), .05); zyl(k, -.6, 0, .9, 4.4, 5.2, stahl(k), 16)
def antenne(k):                    # a search radar as it turns: a shallow curved lattice, its feed on an arm before it, the drive below
    g = stahl(k, 0xa9b1b7); d = stahl(k, 0x59626a); n = 12; P = [(-5.6 + 11.2 * i / n) for i in range(n + 1)]; f = lambda x: -1.5 + 1.1 * (x / 5.6) ** 2
    zyl(k, 0, 0, .75, 0, 2, d, 16); kasten(k, 0, -.9, 1.5, 2, 1.8, 2.6, haus(k))
    for o, z in ((0, 2.2), (.35, 4.4)): k.rohr([(x, f(x) + o, z) for x in P], .17, g)
    k.rohr([(x, f(x) - .55, 3) for x in P], .13, d)
    for i, x in enumerate(P): k.rohr([(x, f(x), 2.2), (x, f(x) + .35, 4.4)], .09, g); k.rohr([(x, f(x), 3), (x, f(x) - .55, 3)], .08, d)
    k.mesh('netz', [(x, f(x) + .02 + o, z) for o, z in ((0, 2.25), (.33, 4.35)) for x in P], [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)], stoff(k, 0xc4cbd0, rough=.6))
    k.rohr([(0, -1, 2.6), (0, 1.7, 3.1)], .14, d); kasten(k, 0, 1.8, 1.6, .5, 2.8, 3.5, weiss(k))
def schlepp(k):                    # a harbour tug
    H = 2; F = [[0, 0], [.05, .45], [.15, .8], [.3, 1], [.8, 1], [.95, .85], [1, .7]]; rumpf(k, 16, 3.2, F, H, stoff(k, 0x6e3022, rough=.8), stoff(k, 0x1f2429)); k.rohr([(x, y, H) for x, y in form(16, 3.1, F, 0)], .3, dunkel(k), True); bruecke(k, -1.6, 4.4, 1.9, H, H + 3.6, .9, weiss(k), weiss(k)); schornstein(k, -3, H, H + 2.4) if False else k.bei(-2.6, 0, 0, lambda: [zyl(k, 0, s * 1.2, .5, H, H + 3, eigen(k), 12) for s in (-1, 1)]); zyl(k, -5, 0, .8, H, H + .9, stahl(k), 14); mast(k, 1, H + 3.4, H + 7, 1)
# ---------------------------------------------------------------- the same as parts of places (docks, piers)
def teilschiff(l0, fn):
    def f(k, x, y, ang, l, *a): anfang(k); k.bei(x, y, ang, lambda: mass(k, l / l0, lambda: fn(k)))
    return f
def zerst(k): war0(k); [turm(k, *t) for t in TUERME['war0']]
teil('destroyer')(teilschiff(79, zerst)); teil('submarine')(teilschiff(81, war2)); teil('carrier')(teilschiff(140, lambda k: traeger(k, 1)))
@teil('freighter')
def t_freighter(k, x, y, ang, l, col=0x26405e, seed=1, rows=None, *a):
    anfang(k); n = 5 if rows is None else rows
    def f(): frachtrumpf(k, 80, 7.5, tone(col, -.25) if col < OWN else col, 0x4d2f29); stapel(k, [-20 + i * 10.4 for i in range(n)], 7.5, 5, seed or 1); wohnhaus(k, -31.4, 7, 13.6, 5, h=9); winde(k, 33, 5, 2.6)
    k.bei(x, y, ang, lambda: mass(k, l / 80, f))
@teil('boat')
def t_boat(k, x, y, ang, l, col=0x3e6fc4, sail=None, *a):
    anfang(k); F = [[0, 0], [.08, .34], [.2, .68], [.34, .92], [.5, 1], [.85, .95], [1, .8]]
    def f():
        rumpf(k, 16, 3.2, F, 1.6, holz(k, 0x8a6a45), weiss(k), True, stoff(k, col, rough=.4)); bruecke(k, -4, 2, 1.7, 1.6, 3.4, 1, weiss(k), stoff(k, col, rough=.4)); kasten(k, -5.6, 0, 1.6, 2.6, 1.6, 2, stoff(k, 0xc9b48c, rough=.9))
        if sail: zyl(k, 2.6, 0, .18, 1.6, 17, weiss(k), 8); k.mesh('s', [(2.4, 0, 3.4), (-5, 1.4, 3.4), (2.4, 0, 16)], [(0, 1, 2)], eigen(k, 60)); k.mesh('s', [(7.6, 0, 2), (2.6, .9, 3), (2.6, 0, 14)], [(0, 1, 2)], stoff(k, 0xe4e2da, schmutz=0))
    k.bei(x, y, ang, lambda: mass(k, l / 16, f))
TUERME = {'war0m1': [[30.4, 0, .7, 1], [22, 0, .7, 1], [-32, PI, .7, 1]], 'war0m2': [[29, 0, .8, 1], [-31, PI, .8, 1]], 'war0m5': [[21, 0, .7, 1]], 'war1m5': [], 'war1m1': [[37, 0, 1, 2], [26.4, 0, 1, 2], [-37, PI, 1, 2]], 'war1m2': [[37, 0, 1.05, 2], [26.4, 0, 1.05, 2], [-37, PI, 1.05, 2]], 'war1m3': [[37, 0, 1.12, 3], [26, 0, 1.12, 3], [-36, PI, 1.12, 3]], 'war0': [[29, 0, .8, 1]], 'war1': [[36, 0, 1.05, 3], [25.6, 0, 1.05, 3], [-36, PI, 1.05, 3]], 'war4': [[32, 0, .8, 1]]}
EINHEITEN = {}
def dazu(name, fn, l, **o): EINHEITEN[name] = dict(fn=fn, l=l, **o)
for n, f in (('war0', war0), ('war0m1', war0m1), ('war0m2', war0m2), ('war0m3', war0m3), ('war0m5', war0m5)): dazu(n, f, 79, bild=29, hoch=.62)
dazu('turret1', lambda k: turm(k, 0, 0, 0, .8, 1), 22); dazu('turret3', lambda k: turm(k, 0, 0, 0, 1.15, 3), 30); dazu('ciws', ciws, 16)

for n, f in (('war1', war1), ('war1m1', war1m1), ('war1m2', war1m2), ('war1m3', war1m3), ('war1m5', war1m5)): dazu(n, f, 122, bild=29, hoch=.6)
for n, f in (('war2', war2), ('war2m1', war2m1), ('war2m2', war2m2), ('war2m3', war2m3)): dazu(n, f, 81, bild=29, hoch=.8)
for n, m in (('war3', 1), ('war3m1', 0), ('war3m3', 2)): dazu(n, (lambda m: lambda k: traeger(k, m))(m), 144, bild=29, hoch=.75, fein=3.5)
dazu('war4', war4, 86, bild=29, hoch=.62); dazu('war5', war5, 81, bild=29, hoch=.7); dazu('boat', boot, 46, hoch=.8)
for n, f, l in (('trade0', trade0, 65), ('trade1', trade1, 84), ('trade2', trade2, 112), ('tank0', tanker(65, 6.8, 0x1c2430, 5), 65), ('tank1', tanker(84, 8, 0x182430, 7), 84), ('tank2', tanker(112, 10.4, 0x1d2126, 9), 112)): dazu(n, f, l, hoch=.65)
for n, f, l in (('fitluft', fitluft, 22), ('fitjagd', fitjagd, 26), ('fitland', fitland, 26), ('fitlaser', fitlaser, 20), ('bar', balken, 14), ('antenne', antenne, 14), ('tug', schlepp, 20)): dazu(n, f, l)
dazu('sub', lambda k: mass(k, .5, lambda: war2(k)), 50)

# where the propellers turn: [x, y] from the middle, for the wash behind a ship; the bow is half the length
for n, P in (('war0', [(-37, -2.6), (-37, 2.6)]), ('war1', [(-54, -4.4), (-54, -1.6), (-54, 1.6), (-54, 4.4)]), ('war2', [(-40, 0)]), ('war3', [(-68, -5), (-68, -2), (-68, 2), (-68, 5)]), ('war4', [(-41, -3), (-41, 3)]), ('war5', [(-38.5, -3), (-38.5, 3)]), ('trade', None), ('tank', None), ('boat', [(-22, -4), (-22, 4)]), ('tug', [(-7.6, 0)])):
    for m in EINHEITEN:
        if m.startswith(n): EINHEITEN[m]['schraube'] = [list(q) for q in P] if P else [[round(-EINHEITEN[m]['l'] / 2 + 1.5, 1), 0]]

# where the turning close-in guns stand (in the game, src/06p_rework.js) and what an air defence destroyer has mounted aft
for n, C, A in (('war0', [(-21.8, 0), (11.6, 0)], (-30.6, 0)), ('war0m1', [], (-32, 0)), ('war0m2', [], (-31, 0)), ('war0m3', [(-18, -2)], (-30.2, 0)), ('war0m5', [], (-28, 0)), ('war1', [(-27, -5), (-27, 5)], None), ('war1m5', [(-23.8, 0)], None), ('war4', [(-17, 0), (14.2, 0)], None)): EINHEITEN[n]['punkte'] = {'ciws': [list(q) for q in C], **({'aus': [list(A)]} if A else {})}
