"""Vehicles in 3D (front at +x): cars, trucks, tanks, launchers, radars, guns, the machines of the works and yards."""
import math
from kern import teil, tone, OWN
from formen import *
PI = math.pi; GRUEN, GRUEND, GRUENH = 0x59633a, 0x414a2b, 0x6d7848
def lack(k, c): return stoff(k, c, rough=.35, var=.05, schmutz=.18)
def matt(k, c): return stoff(k, c, rough=.75, var=.12, schmutz=.4)
def reif(k): return stoff(k, 0x17181a, rough=.95, var=.1, schmutz=.2)
def eigen(k): return stoff(k, OWN + 128, rough=.5, var=.06, schmutz=.2)
def raeder(k, X, w, r=.5, b=.45):
    for x in X:
        for s in (-1, 1): k.rohr([(x, s * (w - b), r), (x, s * w, r)], r, reif(k))
def pkw(k, c):                     # 5 long
    m = lack(k, c); g = glas(k); raeder(k, (-1.5, 1.55), 1.18, .42, .3)
    P = [(2.45, -.75), (2.1, -1.1), (-2.1, -1.12), (-2.45, -.8), (-2.45, .8), (-2.1, 1.12), (2.1, 1.1), (2.45, .75)]; schraeg(k, P, [(x * .97, y * .93) for x, y in P], .3, 1.05, m, .12)
    a = [(1.05, -.98), (-1.7, -.98), (-1.7, .98), (1.05, .98)]; b = [(.35, -.76), (-1.2, -.78), (-1.2, .78), (.35, .76)]; schraeg(k, a, b, 1.02, 1.55, g, .04); k.prisma(b, 1.54, 1.62, m, .05)
    [kasten(k, 2.42, s * .75, .12, .4, .6, .8, stoff(k, 0xf2efe0, schmutz=0), 0) for s in (-1, 1)]; [kasten(k, -2.42, s * .75, .12, .4, .6, .85, stoff(k, 0xa01c14, schmutz=0), 0) for s in (-1, 1)]
def fuehrerhaus(k, x0, x1, w, c, h=2.9):
    m = lack(k, c); block(k, x0, x1, w, .7, h * .72, m, .25, .1, .05, bev=.08); a = [(x1 - .05, -w + .08), (x0 + .1, -w + .08), (x0 + .1, w - .08), (x1 - .05, w - .08)]; b = [(x1 - .5, -w + .22), (x0 + .18, -w + .18), (x0 + .18, w - .18), (x1 - .5, w - .22)]; schraeg(k, a, b, h * .72, h, glas(k), 0); k.prisma(b, h - .01, h + .1, m, .05); [kasten(k, x1 - .3, s * (w + .12), .2, .3, h * .6, h * .8, dunkel(k), 0) for s in (-1, 1)]
def fahrgestell(k, l, w=1.75, achsen=None): k.box(-l / 2, -w * .5, l * .96, w, .6, 1, dunkel(k, 0x25282b), .05); raeder(k, achsen or (-l * .36, -l * .23, l * .32), w, .62, .55)
def lkw(k, l=10, c=0x59633a, haus_=None, plane=False, last=None):
    fahrgestell(k, l); x1 = l / 2; x0 = x1 - 2.4; fuehrerhaus(k, x0, x1, 1.72, haus_ or c)
    if last: last(-l / 2, x0 - .3); return
    m = stoff(k, c, rough=.8, var=.1, schmutz=.35, rillen=.9 if not plane else 0, bump=0); a = -l / 2; b = x0 - .3
    if plane:                      # a canvas over hoops
        n = 9; R = [[(x, math.cos(PI * i / n) * 1.78, 1.1 + math.sin(PI * i / n) ** .6 * 2.1) for i in range(n + 1)] for x in (a, a + .05, b - .05, b)]; netz(k, R, matt(k, c), zu=False, kappen=(True, True)); [k.rohr([(a + (b - a) * j / 4, math.cos(PI * i / n) * 1.8, 1.1 + math.sin(PI * i / n) ** .6 * 2.13) for i in range(n + 1)], .08, matt(k, tone(c, -.2))) for j in range(5)]
    else: k.box(a, -1.78, b - a, 3.56, 1, 3.4, m, .1)
def feuerwehr(k): lkw(k, 13, 0xa8241a, None, last=lambda a, b: (k.box(a, -1.75, b - a, 3.5, .9, 2.9, lack(k, 0xa8241a), .12), [k.rohr([(a + .3, s * .45, 3.3), (b + 1.6, s * .45, 3.6)], .13, stoff(k, 0xc9ced2, metal=.6)) for s in (-1, 1)], [stab(k, (a + .6 + i * .8, -.45, 3.3), (a + .6 + i * .8, .45, 3.3), .09, stoff(k, 0xc9ced2, metal=.6)) for i in range(12)], zyl(k, a + 1, 0, .8, 2.9, 3.3, stoff(k, 0xc9ced2), 16), [kasten(k, b + 1.5, s * .8, .4, .6, 2.95, 3.2, stoff(k, 0x3a8cff, emit=1.5, schmutz=0), 0) for s in (-1, 1)]))
def ambulanz(k): lkw(k, 10, 0xe6e7e4, None, last=lambda a, b: (k.box(a, -1.7, b - a, 3.4, .8, 3.3, lack(k, 0xe6e7e4), .15), [k.box(a + .3, s * 1.15 - .28, b - a - 1, .56, 3.28, 3.36, stoff(k, 0xe8651a, schmutz=.1), 0) for s in (-1, 1)], k.box(a + 1.2, -.5, 1.6, 1, 3.28, 3.6, lack(k, 0xbfc4c6), .1), k.box(b - .5, -1.3, .4, 2.6, 3.28, 3.5, stoff(k, 0x3a8cff, emit=1.5, schmutz=0), 0)))
def tankwagen(k, l, c, h): lkw(k, l, h, None, last=lambda a, b: (leib(k, [(a, 1.1, 2.1, .9), (a + .3, 1.6, 2.1, 1.3), (b - .3, 1.6, 2.1, 1.3), (b, 1.1, 2.1, .9)], stoff(k, c, rough=.3, metal=.4, schmutz=.2), 22), [zyl(k, a + (b - a) * q, 0, .45, 3.3, 3.6, dunkel(k), 14) for q in (.25, .5, .75)], k.box(a + .6, -.75, b - a - 1.2, .2, 3.36, 3.45, stoff(k, 0x8a9096), 0), k.box(a + (b - a) * .5 - .35, -1.62, .7, 3.24, 1.6, 2.1, eigen(k), 0)))
def panzer(k, c=GRUEN, turm=False): # 16 long as the painter's; the turret by itself: turmpz
    m = matt(k, c); d = matt(k, tone(c, -.25))
    for s in (-1, 1):
        k.prisma([(7.4, s * 2.8), (7.4, s * 4.3), (-7.2, s * 4.3), (-7.2, s * 2.8)], .6, 1.9, reif(k), .3); [k.box(-7.1 + i * .62, min(s * 2.75, s * 4.35), .3, 1.6, 1.88, 2, dunkel(k, 0x2b2c2d), 0) for i in range(23)]; k.prisma([(6.2, s * 2.9), (6.2, s * 4.4), (-6.4, s * 4.4), (-6.4, s * 2.9)], 2, 2.5, m, .1); [kasten(k, -4.6 + i * 3.1, s * 4.1, 2.6, .5, 2.4, 2.9, d, .1) for i in range(3)]
    schraeg(k, [(7.2, -2.9), (-7, -2.9), (-7, 2.9), (7.2, 2.9)], [(4.6, -2.8), (-6.8, -2.8), (-6.8, 2.8), (4.6, 2.8)], 1, 3, m, .1); kasten(k, -5.2, 0, 2.8, 4.8, 2.9, 3.15, d); [k.box(-6.4 + i * .42, -2.1, .2, 4.2, 3.14, 3.24, dunkel(k), 0) for i in range(6)]; [zyl(k, 4, s * 1.6, .5, 2.9, 3.2, d, 12) for s in (-1, 1)]; [k.rohr([(-7, s * 2, 2), (-7.6, s * 2, 2)], .35, dunkel(k)) for s in (-1, 1)]
    if turm: turmpz(k, c)
def turmpz(k, c=GRUENH):
    m = matt(k, c); d = matt(k, tone(c, -.25)); P = [(3, -1.5), (.8, -2.7), (-3.4, -2.4), (-4.4, -1.8), (-4.4, 1.8), (-3.4, 2.4), (.8, 2.7), (3, 1.5)]; schraeg(k, P, [(x * .82 - .3, y * .82) for x, y in P], 3, 5, m, .14); k.rohr([(2, 0, 4), (3.6, 0, 4.1)], .7, d); k.rohr([(3.4, 0, 4.1), (11, 0, 4.4)], .36, matt(k, 0x3f4538)); k.rohr([(6.4, 0, 4.2), (7.4, 0, 4.25)], .52, d); k.rohr([(10.5, 0, 4.38), (11.2, 0, 4.4)], .46, dunkel(k))
    zyl(k, -1.2, 1.1, .85, 5, 5.5, d, 18); zyl(k, -1.2, 1.1, .5, 5.5, 5.6, dunkel(k), 14); zyl(k, -1, -1.1, .65, 5, 5.3, d, 16); kasten(k, -3.8, 0, .9, 3.4, 4.2, 5, d); marke(k, [(-3.3, -1.7), (-2.15, -1.9), (-2.15, 1.9), (-3.3, 1.7)], eigen(k)); k.rohr([(-1, 1.4, 5.9), (1, 1.4, 5.9)], .12, dunkel(k)); [zyl(k, 1.2, s * 1.5, .3, 4.6, 5.2, dunkel(k), 10) for s in (-1, 1)]; stab(k, (-3.4, -1.6, 5), (-4.2, -1.6, 9), .06, dunkel(k))
def werfer(k, n, s, c=GRUEN):      # a flak launcher on its trailer, 20 long
    def f():
        m = matt(k, c); d = matt(k, tone(c, -.3)); [stab(k, (e, 0, 1), (e + (-2 if e < 0 else 2), q * 6, .4), .5, d) for q in (-1, 1) for e in (-6, 5)]; [zyl(k, e + (-2 if e < 0 else 2), q * 6, .9, 0, .4, d, 14) for q in (-1, 1) for e in (-6, 5)]
        k.box(-9, -2.2, 18, 4.4, 1, 2, d, .15); raeder(k, (-7.4, -5.8), 2.8, .8, .7); zyl(k, 0, 0, 3, 2, 2.8, m, 26); w = 1.9; kasten(k, -6.8, 0, 2.2, 3, 2, 4, m)
        for i in range(n * 2):
            v = (i - n + .5) * w; q = stoff(k, tone(c, .16 if i % 2 else .1), rough=.6, var=.08, schmutz=.3); k.mesh('kan', [(x, v + y * w * .46, z + (x + 6) * .22) for x in (-6, 6) for y, z in ((-1, 3), (1, 3), (1, 4.7), (-1, 4.7))], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], q, bev=.12)
            for x in (-5, -1, 3): k.mesh('r', [(x + a, v + y * w * .48, 4.74 + (x + a + 6) * .22) for a, y in ((0, -1), (.4, -1), (.4, 1), (0, 1))], [(0, 1, 2, 3)], d)
            k.mesh('kopf', [(x, v + y * w * .47, 4.76 + (x + 6) * .22) for x, y in ((4.6, -1), (6, -1), (6, 1), (4.6, 1))], [(0, 1, 2, 3)], eigen(k))
    mass(k, s / 20, f)
def flachradar(k, s=20, c=GRUEN):
    def f():
        m = matt(k, c); d = matt(k, tone(c, -.25)); k.box(-10, -2.6, 18, 5.2, 1, 2, d, .15); raeder(k, (-7.6, -5.6, 4.6, 6.6), 3, .8, .7); k.box(-9.4, -2.3, 7, 4.6, 2, 4.8, m, .15); klima = kasten(k, -7.6, 0, 2, 2.4, 4.8, 5.3, d); [stab(k, (.4, s_ * 3, 2), (2.6, s_ * 3, 7), .25, d) for s_ in (-1, 1)]
        k.mesh('fl', [(x, y, z) for x, z in ((3.6, 2.4), (1.2, 9.4), (.5, 9.2), (2.9, 2.2)) for y in (-5, 5)], [(0, 1, 3, 2), (4, 5, 7, 6), (2, 3, 5, 4), (0, 1, 7, 6), (0, 2, 4, 6), (1, 3, 5, 7)], m, bev=.1); k.mesh('g', [(x + .1, y, z) for x, z in ((3.45, 3), (1.45, 8.9)) for y in (-4.5, 4.5)], [(0, 1, 3, 2)], stoff(k, 0x20262c, rough=.4, platten=(.6, .6), fuge=.3)); k.mesh('o', [(x, y, z) for x, z in ((1.2, 9.46), (.5, 9.26)) for y in (-5, 5)], [(0, 1, 3, 2)], eigen(k))
    mass(k, s / 20, f)
def schuessel(k, r, z, lat=True):  # a dish turning about its mast: curved, its lattice behind, the feed before it
    W = stoff(k, 0xd4d8da, rough=.45, var=.04, schmutz=.15, platten=(r * .2, r * .2), fuge=.2); g = stoff(k, 0x59636c, rough=.5); n, m = 20, 6; f = lambda u, v: (-3 * r / 19 + (u * u + v * v * .35) * r * .37 - v * r * .1, u * r, z + v * r * .42)
    netz(k, [[f(-1 + 2 * i / n, -1 + 2 * j / m) for i in range(n + 1)] for j in range(m + 1)], W, zu=False, kappen=(False, False)); netz(k, [[(x - .5 * r / 19 - .3, y, q) for x, y, q in (f(-1 + 2 * i / n, v) for i in range(n + 1))] for v in (.9, 1.08)], eigen(k), zu=False, kappen=(False, False)); k.rohr([f(-1 + 2 * i / n, 1) for i in range(n + 1)], r * .022 + .06, g)
    for i in range(0, n + 1, 2): a = f(-1 + 2 * i / n, 1); stab(k, a, (-r * .3, a[1] * .55, z), .07 + r * .008, g)
    k.rohr([(-r * .32, -r * .6, z), (-r * .32, r * .6, z)], .1 + r * .012, g); [stab(k, (f(s * .5, -.8)), (r * .46, 0, z), .06 + r * .008, g) for s in (-1, 1)]; stab(k, (-r * .1, 0, z - r * .3), (r * .46, 0, z), .1 + r * .012, g); kasten(k, r * .5, 0, r * .13, r * .15, z - r * .06, z + r * .08, stoff(k, 0xa3301f)); zyl(k, -r * .2, 0, r * .16, z - r * .8, z - r * .1, g, 20); kasten(k, -r * .5, 0, r * .16, r * .3, z - r * .3, z, g)
def haubitze(k):
    m = matt(k, GRUEN); d = matt(k, GRUEND); [stab(k, (-1, s, 1), (-9, s * 4, .6), .55, d) for s in (-1, 1)]; [kasten(k, -9, s * 4, .5, 1.8, 0, 1.4, d) for s in (-1, 1)]; [k.rohr([(0, s * 2.7, 1.5), (0, s * 3.7, 1.5)], 1.5, reif(k)) for s in (-1, 1)]; [k.rohr([(0, s * 3.7, 1.5), (0, s * 3.8, 1.5)], .8, m) for s in (-1, 1)]; block(k, -3, 2, 1.7, 1.4, 2.8, m, .5); k.mesh('sch', [(1.4, -2.9, 1), (1.4, 2.9, 1), (.7, 2.6, 4.4), (.7, -2.6, 4.4), (1.8, -2.9, 1), (1.8, 2.9, 1), (1.1, 2.6, 4.4), (1.1, -2.6, 4.4)], [(0, 1, 2, 3), (4, 5, 6, 7), (2, 3, 7, 6), (0, 1, 5, 4), (0, 3, 7, 4), (1, 2, 6, 5)], matt(k, GRUENH)); k.rohr([(-3, 0, 2.8), (4, 0, 3.4)], .75, d); k.rohr([(3, 0, 3.3), (13, 0, 4.2)], .42, matt(k, 0x3b4036)); k.rohr([(12, 0, 4.1), (13.6, 0, 4.25)], .75, dunkel(k)); k.rohr([(-1, .7, 3.6), (5, .7, 4.1)], .3, m); marke(k, [(-2.4, -1.2), (-1.2, -1.2), (-1.2, 1.2), (-2.4, 1.2)], eigen(k))
def mlrs(k):
    def l(a, b):
        m = matt(k, GRUENH); k.box(-9, -3.2, 12, 6.4, 2.4, 5, m, .15); [k.rohr([(-9.05, -2.6 + i * 1.04, z), (3.3, -2.6 + i * 1.04, z)], .47, matt(k, GRUEND)) for i in range(6) for z in (4.7,)]; [zyl(k, 0, 0, .01, 0, .01, m, 4)]; k.box(2.4, -3.25, .8, 6.5, 4.2, 5.3, eigen(k), .05)
    lkw(k, 19, GRUEN, last=l)
def tel(k, up):                    # a launcher truck, up 0..1: how far its container is raised at the tail; 24 long
    def f():
        m = matt(k, GRUEN); d = matt(k, GRUEND); k.box(-12, -2.7, 24, 5.4, 1.2, 2.4, d, .2); raeder(k, (-9, -4.5, 3, 7.5), 3.5, 1.2, 1.1); [k.box(x - 1.7, min(s * 2.3, s * 3.5), 3.4, 1.2, 2.3, 2.6, m, .1) for s in (-1, 1) for x in (-9, -4.5, 3, 7.5)]; block(k, 7.4, 12, 2.8, 2.4, 4.4, m, .5); schraeg(k, [(11.8, -2.6), (8.6, -2.6), (8.6, 2.6), (11.8, 2.6)], [(10.8, -2.2), (9, -2.2), (9, 2.2), (10.8, 2.2)], 4.4, 5.6, glas(k), 0); k.prisma([(10.8, -2.2), (8, -2.2), (8, 2.2), (10.8, 2.2)], 5.55, 5.8, m, .08); [k.rohr([(6.2, s * 1.6, 2.4), (6.2, s * 1.6, 4)], .5, d) for s in (-1, 1)]
        a = max(0, min(1, up)) * PI / 2 * .97; W = stoff(k, 0xc3c8c6, rough=.5, schmutz=.2); K = k.M; from mathutils import Matrix
        k.M = K @ Matrix.Translation((-11.4, 0, 3.4)) @ Matrix.Rotation(-a, 4, 'Y') @ Matrix.Translation((11.4, 0, 0))
        try: leib(k, [(-11.4, 1.6, .9, 1.6), (4, 1.6, .9, 1.6)], W, 24); leib(k, [(4, 1.6, .9, 1.6), (5.4, 1.2, .9, 1.2), (6.8, .5, .9, .5), (7.2, .05, .9, .05)], stoff(k, 0x8f2a1e, rough=.5), 24); leib(k, [(-7, 1.68, .9, 1.68), (-5.4, 1.68, .9, 1.68)], eigen(k), 24); [leib(k, [(x, 1.7, .9, 1.7), (x + .4, 1.7, .9, 1.7)], d, 24) for x in (-10.6, -2, 3)]
        finally: k.M = K
        if a > .05: stab(k, (-3, 0, 2.4), (-11.4 + 6 * math.cos(a), 0, 3.4 + 6 * math.sin(a)), .4, d)
    mass(k, 25 / 24, f)
def ausleger(k):                   # the jib of a tower crane, from above
    g = stoff(k, 0xc9962c, rough=.6, schmutz=.3); Z = 15
    for y in (-1.3, 1.3): stab(k, (-9, y, Z), (31, y * .7, Z), .3, g)
    stab(k, (-7, 0, Z + 2.4), (30, 0, Z + 1.8), .3, g)
    for i in range(19): x = -8 + i * 2; [stab(k, (x, s * 1.3 * (1 - (x + 9) * .0075), Z), (x + 1, 0, Z + 2.2), .15, g) for s in (-1, 1)]; [stab(k, (x + 1, 0, Z + 2.2), (x + 2, s * 1.2, Z), .15, g) for s in (-1, 1)]; stab(k, (x, -1.2, Z), (x, 1.2, Z), .13, g)
    kasten(k, -10.4, 0, 3.8, 5, Z - 2, Z + .8, stoff(k, 0x8d8f8c, rough=.9), .2); kasten(k, 0, 0, 4, 4, Z - 1, Z + 1, g); kasten(k, 1.6, 2.6, 2.6, 2, Z - 1.4, Z + .8, stoff(k, 0xd9dcda)); kasten(k, 2.4, 2.6, 1, 1.7, Z + .8, Z + .9, glas(k)); kasten(k, 22, 0, 2.6, 2.8, Z - .8, Z - .1, stoff(k, 0x3d444a)); stab(k, (0, 0, Z + 6), (0, 0, Z), .5, g); [stab(k, (0, 0, Z + 6), (x, 0, Z + 1.6), .09, dunkel(k)) for x in (18, 29, -9)]; marke(k, [(-1.4, -1.4), (1.4, -1.4), (1.4, 1.4), (-1.4, 1.4)], eigen(k))
def himmel(k):                     # the flak gun Skyranger's turret: one long barrel, its radar, a sensor
    m = matt(k, GRUEN); P = [(5, -3.4), (-4.4, -3.8), (-6, -2.4), (-6, 2.4), (-4.4, 3.8), (5, 3.4)]; schraeg(k, P, [(x * .9, y * .84) for x, y in P], 1, 4.4, m, .2); k.rohr([(3, 0, 3), (6, 0, 3.1)], 1, m); k.rohr([(5.6, 0, 3.1), (14, 0, 3.6)], .5, dunkel(k, 0x2d3338)); k.rohr([(12.8, 0, 3.5), (14.9, 0, 3.65)], .85, dunkel(k)); kasten(k, -.6, 3.4, 6, 2.2, 2, 5, stoff(k, 0xb9bfc2, rough=.5)); [zyl(k, -2.6 + i * 1.7, 3.4, .5, 5, 5.05, dunkel(k), 12) for i in range(3)]; zyl(k, -3, -1, 1.7, 4.4, 5.4, stoff(k, 0xc9cfd2), 22); zyl(k, 2.4, -1.4, .8, 4.2, 5.6, stoff(k, 0x59636c), 16); marke(k, [(-1, -.8), (1.2, -.8), (1.2, 1.4), (-1, 1.4)], eigen(k))
def stapler(k, voll):
    g = stoff(k, 0xc9962c, rough=.5); raeder(k, (-2, .6), 1.4, .5, .4); k.box(-3, -1.2, 4, 2.4, .5, 1.6, g, .15); [stab(k, (x, s, 1.4), (x, s, 3), .1, dunkel(k)) for x in (-1.8, .6) for s in (-1, 1)]; k.box(-1.9, -1.05, 2.6, 2.1, 3, 3.1, dunkel(k, 0x2d3338), .03); [k.box(1.1, s * .8 - .2, 2.7, .4, .2, .35, dunkel(k), 0) for s in (-1, 1)]; [stab(k, (1.1, s * .8, .3), (1.1, s * .8, 3.6), .13, dunkel(k)) for s in (-1, 1)]
    if voll: k.box(1.5, -2, 2.8, 4, .4, 3, stoff(k, 0x8c5f35, rough=.8, rillen=.6), .08)
def maehdrescher(k): g = lack(k, 0x3b7a34); raeder(k, (-3.8, 1.8), 2.6, 1, .8); k.box(-5, -2.2, 8, 4.4, 1.4, 4.4, g, .25); k.box(-1, -1.8, 2.8, 3.6, 4.4, 5.6, glas(k), .15); k.box(-4.6, -1.7, 3.2, 3.4, 4.3, 4.7, stoff(k, 0xc99b3c, rough=.95, bump=.6), .1); k.box(3.4, -6, 1.2, 12, .6, 1.8, stoff(k, 0xc9962c), .1); k.rohr([(5.2, -5.8, 1.6), (5.2, 5.8, 1.6)], .25, dunkel(k)); [stab(k, (4.6, y, 2.2), (5.8, y, 1), .13, stoff(k, 0xa3301f)) for y in range(-5, 6)]
def kipper(k): g = stoff(k, 0xc9962c, rough=.55, schmutz=.4); raeder(k, (-3.4, 3.2), 2.8, 1.2, 1); k.box(-5, -1.6, 10, 3.2, 1.2, 2, dunkel(k, 0x2c2f31), .1); schraeg(k, [(2, -2.2), (-4.6, -2.2), (-4.6, 2.2), (2, 2.2)], [(3, -2.8), (-5.4, -2.8), (-5.4, 2.8), (3, 2.8)], 2, 4.2, g, .1); schraeg(k, [(2.4, -2.3), (-4.8, -2.3), (-4.8, 2.3), (2.4, 2.3)], [(.8, -.8), (-3, -.8), (-3, .8), (.8, .8)], 4.21, 5.3, stoff(k, 0x7c5a34, rough=.98, var=.3, bump=1), .3); k.box(3.2, -2.4, 2, 4.8, 2, 3.8, g, .15); k.box(3.6, -2.1, 1.2, 1.8, 3.8, 4.7, glas(k), .06); k.box(2.2, -2.7, 1.4, 5.4, 4.6, 4.8, g, .05)
def ballon(k):
    n = 12
    for i in range(n): a0, a1 = TAU * i / n, TAU * (i + 1) / n; w = eigen(k) if i % 2 else stoff(k, 0xe2e2dc, rough=.6, schmutz=.08); netz(k, [[(math.cos(a0 + (a1 - a0) * j / 4) * r, math.sin(a0 + (a1 - a0) * j / 4) * r, z) for j in range(5)] for r, z in ((3, 6), (6.8, 10), (8.6, 14), (8, 18), (5.6, 21), (2.6, 22.6), (.01, 23))], w, zu=False, kappen=(False, False))
    zyl(k, 0, 0, 1.7, 22.7, 23.1, stoff(k, 0xd8b23c), 18)
def rad(k, r):                     # a big wheel seen from above? no: a carousel's tent
    n = 12
    for i in range(n): a0, a1 = TAU * i / n, TAU * (i + 1) / n; k.mesh('z', [(math.cos(a0) * r, math.sin(a0) * r, 5), (math.cos((a0 + a1) / 2) * r * 1.04, math.sin((a0 + a1) / 2) * r * 1.04, 4.7), (math.cos(a1) * r, math.sin(a1) * r, 5), (0, 0, 5 + r * .55)], [(0, 1, 3), (1, 2, 3)], eigen(k) if i % 2 else stoff(k, 0xe2e2dc, rough=.7, schmutz=.1))
    zyl(k, 0, 0, 1.2, 4 + r * .55, 6 + r * .55, stoff(k, 0xd8b23c, metal=.5), 16)
    for i in range(n): a = TAU * i / n; k.rohr([(math.cos(a) * r * 1.01, math.sin(a) * r * 1.01, 5.1), (0, 0, 5.1 + r * .55)], .16, stoff(k, 0xd8b23c, metal=.4)); zyl(k, math.cos(a) * r, math.sin(a) * r, .5, 4.6, 5.7, stoff(k, 0xffd98a, emit=.6, schmutz=0), 8)
    k.dreh(0, 0, [(r * .45, 5 + r * .55 * .55), (r * .45, 5.35 + r * .55 * .55), (r * .41, 5.35 + r * .59 * .55), (r * .41, 5 + r * .59 * .55)], stoff(k, 0xd8b23c, metal=.4), 48, False)

EINHEITEN = {}
def dazu(name, fn, l, **o): EINHEITEN[name] = dict(fn=fn, l=l, **o)
W, ROT, GELB = 0xdcdedb, 0xa8241a, 0xd09c2a
for n, c in (('car0', W), ('car1', ROT), ('car2', OWN + 128), ('car3', GELB)): dazu(n, (lambda c: lambda k: pkw(k, c))(c), 9, n=16)
dazu('police', lambda k: (pkw(k, 0x20407c), kasten(k, -.4, 0, .5, 1.5, 1.6, 1.85, stoff(k, 0x3a8cff, emit=1.5, schmutz=0), 0), k.box(-2.3, -.9, .7, 1.8, 1.05, 1.1, lack(k, W), 0)), 10, n=16)
dazu('bus', lambda k: (raeder(k, (-3, 3), 1.75, .6, .5), k.box(-5, -1.75, 10, 3.5, .5, 3.2, stoff(k, OWN + 128, rough=.35), .25), k.box(4.5, -1.55, .55, 3.1, 1.6, 2.9, glas(k), .05), k.box(-4.2, -.9, 2.6, 1.8, 3.2, 3.6, lack(k, W), .15), k.box(1, -.8, 1.8, 1.6, 3.2, 3.4, lack(k, W), .1), [k.box(-4.6, s * 1.52 - .1, 9, .2, 3.2, 3.26, lack(k, W), 0) for s in (-1, 1)], [k.box(-4.4, s * 1.72 - .06, 8.6, .12, 1.7, 2.8, glas(k), 0) for s in (-1, 1)]), 13, n=16)
dazu('truck', lambda k: lkw(k, 12, GRUEN, plane=True), 16, n=16); dazu('fuel', lambda k: tankwagen(k, 10, 0xd8b23c, GELB), 14, n=16); dazu('van', lambda k: lkw(k, 9, W), 12, n=16); dazu('fire', feuerwehr, 17, n=16); dazu('ambul', ambulanz, 14, n=16)
dazu('plough', lambda k: (lkw(k, 12, 0xc4561f), k.mesh('pf', [(6.4, -3, .3), (7.6, 2.4, .3), (7.1, 2.5, 1.9), (5.9, -2.9, 1.9)], [(0, 1, 2, 3)], stoff(k, GELB))), 18, n=16)
dazu('tanker', lambda k: tankwagen(k, 14, 0xb9c1c8, 0x4b545c), 18, n=16); dazu('steel', lambda k: lkw(k, 16, 0x24344c, last=lambda a, b: (k.box(a, -1.7, b - a, 3.4, 1, 1.3, dunkel(k), 0), [k.box(a + .2, -1.5 + i * .62, b - a - .4, .5, 1.3, 2.1, stoff(k, 0x8d979f, metal=.6, rough=.35), .06) for i in range(5)], [k.box(a + (b - a) * q, -1.75, .3, 3.5, 1.2, 2.25, dunkel(k), 0) for q in (.2, .75)])), 20, n=16)
dazu('corn', lambda k: lkw(k, 13, 0x6d4a2c, last=lambda a, b: (k.box(a, -1.75, b - a, 3.5, 1, 3, matt(k, 0x6d4a2c), .08), k.box(a + .3, -1.45, b - a - .6, 2.9, 2.6, 3.2, stoff(k, 0xc99b3c, rough=.98, var=.25, bump=1), .25))), 17, n=16)
dazu('mixer', lambda k: lkw(k, 13, 0x8d9296, last=lambda a, b: (leib(k, [(a, 1, 3.6, 1), (a + 2.4, 1.9, 3, 1.8), (b - 2, 1.8, 2.7, 1.7), (b, .8, 2.4, .8)], stoff(k, 0xc4561f, rough=.5, platten=(1.6, 9), fuge=.4), 24), k.box(a - .3, -.7, 1, 1.4, 3.6, 4.4, stoff(k, W), .05))), 17, n=16)
dazu('ctruck', lambda k: lkw(k, 17, 0x4b545c, last=lambda a, b: (k.box(a, -1.6, b - a, 3.2, 1, 1.3, dunkel(k, 0x3a4046), 0), [k.bei(a + 3 + i * 5.8, 0, 0, lambda: pkw(k, (ROT, GELB)[i]), 1.3) for i in (0, 1)])), 21, n=16)
def reload_(k): lkw(k, 19, GRUEND, last=lambda a, b: (k.box(a, -1.8, b - a, 3.6, 1, 1.5, matt(k, GRUEND), 0), [leib(k, [(a + .5, .55, 2.2, .55), (b - 2, .55, 2.2, .55), (b - .4, .05, 2.2, .05)], stoff(k, 0xe2e4e0, rough=.4), 14, y) for y in (-1.25, 0, 1.25)], [k.box(a + (b - a) * q, -1.85, .4, 3.7, 1.4, 2.5, matt(k, GRUEN), 0) for q in (.2, .6)]))
dazu('reload', reload_, 24); dazu('mlrs', mlrs, 26, n=16); dazu('reaper', maehdrescher, 18, n=16); dazu('ore', kipper, 14, n=16); dazu('fork/0', lambda k: stapler(k, 0), 10, n=16); dazu('fork/1', lambda k: stapler(k, 1), 10, n=16)
dazu('tankh', lambda k: mass(k, 13 / 16, lambda: panzer(k)), 18); dazu('tankt', lambda k: k.bei(.4, 0, 0, lambda: mass(k, 13 / 16, lambda: turmpz(k))), 28); dazu('tank', lambda k: mass(k, 13 / 16, lambda: panzer(k, turm=True)), 18)
dazu('launch2', lambda k: werfer(k, 2, 19), 26); dazu('launch3', lambda k: werfer(k, 3, 20), 26); dazu('launch4', lambda k: werfer(k, 4, 25, 0x666d47), 32); dazu('flatr', lambda k: flachradar(k, 20), 26); dazu('dish', lambda k: schuessel(k, 19, 17), 48); dazu('dishS', lambda k: schuessel(k, 8, 9), 22); dazu('how', haubitze, 30); dazu('sky', himmel, 34); dazu('jib', ausleger, 76, hoch=.5)
dazu('box', lambda k: kasten(k, 0, 0, 8, 3.6, 0, 4, stoff(k, 0x8c3324, rough=.6, rillen=.8, schmutz=.3)), 12, n=16); dazu('balloon', ballon, 22, n=1, flug=True)
for i in range(11): dazu(f'tel/{i / 10:g}', (lambda u: lambda k: tel(k, u))(i / 10), 34, n=8)

# the silo of an ICBM while it is open (src/06z_steam_einheiten.js `silo`): the shaft with the rocket in it or burnt out, and
# its lid, which slides over the closed one of the building's picture (teile/militaer.py `silo`, r = 13.5)
def stahl(k, c=0x7c858c): return stoff(k, c, rough=.45, metal=.5)
def siloloch(k, leer=False):
    r = 13.5; ru = 0x3b3835 if leer else 0x8b8980; k.dreh(0, 0, [(r * .62, 0), (r * .62, .7), (r * .56, 1.6), (r * .5, 1.6), (r * .47, .1), (.01, .1)], stoff(k, ru, rough=.95, var=.3, schmutz=.6), 64)
    zyl(k, 0, 0, r * .475, .05, .16, stoff(k, 0x050608, rough=1, var=0, schmutz=0), 48)
    for i in range(8): a = i * TAU / 8 + .39; k.rohr([(r * .52 * math.cos(a), r * .52 * math.sin(a), 1.65), (r * .4 * math.cos(a), r * .4 * math.sin(a), .5)], .22, stahl(k, 0x4a3d33 if leer else 0x6f7a82))
    k.dreh(0, 0, [(r * .455, .2), (r * .455, .75), (r * .42, .75), (r * .42, .2)], stahl(k, 0x2b2622 if leer else 0x5b646b), 48, False)
    if leer:
        k.prisma([((.7 + .035 * math.sin(i * 2.9) + .03 * math.sin(i * 5.3 + 1)) * r * math.cos(i * TAU / 60), (.7 + .035 * math.sin(i * 2.9) + .03 * math.sin(i * 5.3 + 1)) * r * math.sin(i * TAU / 60)) for i in range(60)], 0, .06, stoff(k, 0x2b2826, rough=1, var=.4, schmutz=.8), 0)
        return
    w = stoff(k, 0xe4e4de, rough=.45); k.dreh(0, 0, [(4, .2), (4, .7), (3.2, 1.2), (3.1, 1.35)], w, 40); k.dreh(0, 0, [(3.1, 1.35), (2.9, 1.5), (1.9, 2.3), (1.7, 2.45)], stoff(k, 0xa8241a, rough=.45), 40); k.dreh(0, 0, [(1.7, 2.45), (.8, 3), (.02, 3.3)], dunkel(k, 0x2a2d31), 32); [k.bei(0, 0, a, lambda: k.box(4, -.35, 1.6, .7, .3, .8, stahl(k), .05)) for a in (.4, 1.97, 3.54, 5.11)]
def silodeckel(k):
    r = 13.5; R_ = r * .5; n = 12; e = stoff(k, 0x59636b, rough=.5, metal=.45, var=.18); e2 = stoff(k, 0x6f7a82, rough=.45, metal=.5, var=.15); P = [(R_ * math.cos(i * TAU / n + .2618), R_ * math.sin(i * TAU / n + .2618)) for i in range(n)]
    [k.box(-R_ * .7, s * r * .33 - .5, R_ * 1.4, 1, .8, 1.4, dunkel(k), .05) for s in (-1, 1)]; k.prisma(P, 1.3, 3.1, e, .35); k.prisma([(u * .8, v * .8) for u, v in P], 3, 3.4, e2, .12)
    for i in range(6): k.bei(0, 0, i * TAU / 6, lambda: k.box(R_ * .28, -.22, R_ * .46, .44, 3.3, 3.65, e, .05))
    for i in range(n): a = i * TAU / n + .1309; zyl(k, R_ * .88 * math.cos(a), R_ * .88 * math.sin(a), .24, 3, 3.35, stahl(k), 8)
    k.dreh(0, 0, [(R_ * .27, 3.3), (R_ * .27, 3.7), (R_ * .22, 3.8)], stahl(k), 24); k.box(-1.1, -1.1, 2.2, 2.2, 3.7, 4.05, stoff(k, OWN + 128), .1)
dazu('siloloch', siloloch, 20, n=1); dazu('siloleer', lambda k: siloloch(k, True), 26, n=1); dazu('silodeckel', silodeckel, 18, n=1); dazu('wheel', lambda k: rad(k, 16), 38)

# ---------------------------------------------------------------- the same as parts of places
@teil('car')
def t_car(k, x, y, ang, c): anfang(k); k.bei(x, y, ang, lambda: pkw(k, c))
@teil('truck')
def t_truck(k, x, y, ang, c, len=None, *a): anfang(k); k.bei(x, y, ang, lambda: lkw(k, len or 10, tone(c, -.12) if c < OWN else c, 0xd4d6d2, plane=(c in (0x7f8d4a, 0x5b6838, 0x9dab63))))
