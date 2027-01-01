"""Planes and helicopters in 3D (nose at +x): the models of fighters, bombers and stealth bombers, scouts, transports, the
A-10, missiles and bombs. Outlines after src/06n_oben.js (UNIT), whose lengths the game uses. Every one also as a parked
plane of the airfields (jet, prop, wing, heli)."""
import math
from kern import teil, tone, OWN
from formen import *
PI = math.pi
def haut(k, c, pl=(3.6, 1.9), **o): return stoff(k, c, **{**dict(rough=.42, metal=.15, var=.1, schmutz=.3, platten=(pl[0] * 1.6, pl[1] * 1.6), fuge=.36, streif=.3, ton=.07), **o})
def eigen(k, t=0): return stoff(k, OWN + 128 + t, rough=.45, var=.1, schmutz=.25, platten=(5.8, 3), fuge=.28, streif=.2, ton=.05)
def kuppel(k, x0, x1, w, z, h, c=0x0d1a24, spanten=2, rahmen=0x5d666e):   # a canopy: dark glass, its frames
    g = stoff(k, c, rough=.04, metal=.55, var=.02, schmutz=0); l = x1 - x0; P = [(0, .08, .05), (.08, .5, .42), (.25, .9, .88), (.45, 1, 1), (.65, .88, .86), (.85, .5, .45), (1, .06, .04)]
    leib(k, [(x0 + l * t, w * a, z, h * b) for t, a, b in P], g, 18)
    m = stoff(k, rahmen, rough=.5, schmutz=0)
    for i in range(spanten):
        t = .3 + .36 * i / max(1, spanten - 1) if spanten > 1 else .62; a = .93 if t < .6 else .86; k.rohr([(x0 + l * t, w * a * 1.02 * math.cos(q * PI / 10), z + h * a * 1.02 * math.sin(q * PI / 10)) for q in range(11)], .11, m)
def duese(k, x, y, z, r, l=2.4, c=0x3f4347):    # a jet pipe: the ring of petals, the hot black inside
    punkt(k, 'duese', x, y, z); n = 20; R = lambda x, q: [(x, y + math.cos(TAU * i / n) * q, z + math.sin(TAU * i / n) * q) for i in range(n)]
    netz(k, [R(x + l, r), R(x + l * .4, r * 1.02), R(x, r * .82), R(x + .1, r * .7), R(x + l * .7, r * .6)], stoff(k, c, rough=.35, metal=.8, var=.12, schmutz=.2), kappen=(False, True)); 
    for i in range(10): a = PI * i / 9; stab(k, (x + l * .42, y + math.cos(a) * r * 1.02, z + math.sin(a) * r * 1.02), (x + .05, y + math.cos(a) * r * .85, z + math.sin(a) * r * .85), .06, dunkel(k))
def rakete(k, x, y, z, l=5.4, r=.3, c=0xe6e8e6):
    leib(k, [(x, r, z, r), (x + l * .85, r, z, r), (x + l * .95, r * .6, z, r * .6), (x + l, .03, z, .03)], stoff(k, c, rough=.4, schmutz=.05), 10); m = stoff(k, 0x8a9096, rough=.5)
    for q in (x + .5, x + l * .62): kasten(k, q, y, .9, r * 5, z - .04, z + .06, m, 0) if False else None
    k.bei(0, 0, 0, lambda: None)
def raketen(k, st, r=.3):                        # [(x of the tail, y, z, length)] on both sides
    for x, y, z, l in st:
        for s in (-1, 1):
            leib(k, [(x, r, z, r), (x + l * .84, r, z, r), (x + l * .94, r * .6, z, r * .6), (x + l, .03, z, .03)], stoff(k, 0xe6e8e6, rough=.4, schmutz=.05), 10, s * y); m = stoff(k, 0x767c82, rough=.5)
            for q in (x + .55, x + l * .6): kasten(k, q, s * y, .8, r * 5.5, z - .05, z + .07, m, 0)
def klappen(k, pts, w=.2, c=0x23282d):          # seams of flaps and rudders on both sides: lists of points (one side)
    for P in pts: [strich(k, [(x, s * y) for x, y in P], w, dunkel(k, c), .7) for s in (-1, 1)]
def band(k, P, t=0):                             # the owner's patch on both sides, with a fine white edge at its inner side
    y = min(q[1] for q in P); X = [q[0] for q in P if q[1] == y]; w = stoff(k, 0xd9dcda, rough=.5, schmutz=.2)
    for s in (-1, 1): marke(k, [(x, s * y) for x, y in P], eigen(k, t)); strich(k, [(max(X), s * y), (min(X), s * y)], .36, w, .5, hoch=.13)
def lichter(k, x, y, z):
    for s, c in ((-1, 0xff3a2a), (1, 0x2aff6a)): zyl(k, x, s * y, .28, z, z + .3, stoff(k, c, emit=2, schmutz=0), 8)
def nase(k, x0, x1, w, m, y=0): marke(k, [(x0, -w), (x1, -w), (x1, w), (x0, w)], m, .35, hoch=.1)

# ---------------------------------------------------------------- fighters
def fighter1(k):                   # F-4 Phantom
    m = haut(k, 0x606a45, schmutz=.3, tarn=((0x3f4a2c, .11, .46, 1), (0x857a56, .12, .3, 5))); Z = 3.4
    leib(k, [(-23, .9, Z + .4, .8), (-17, 2.6, Z + .2, 1.5, .8), (-13, 4.9, Z, 1.8, .6), (4, 5.1, Z, 2, .6), (8, 4.5, Z, 1.9, .65), (9, 2.7, Z + .1, 1.9, .9), (12, 2.5, Z + .1, 2), (17, 1.8, Z, 1.6), (21, .7, Z - .1, .7), (22.4, .05, Z - .1, .05)], m, 26)
    fluegel(k, [(3, 8, -13, Z - .7, .7), (12, -3.6, -13.8, Z - .5, .4), (12.2, -2.6, -14, Z - .3, .4), (16, -7, -14.2, Z + .8, .2)], m); fluegel(k, [(1.4, -15.6, -22, Z + .2, .35), (9, -20.6, -24, Z - .7, .15)], m); finne(k, 0, [(-9.5, Z + 1.6), (-21, Z + 7), (-24, Z + 7), (-22.4, Z + .6)], m)
    for s in (-1, 1): block(k, 7.2, 9.6, .22, Z - .6, Z + 1.9, m, .1, y=s * 3.1); kasten(k, 9, s * 4.1, .5, 1.9, Z - 1.4, Z + 1.5, dunkel(k)); duese(k, -17.6, s * 2.5, Z - .2, 1.55, 3)
    kuppel(k, 5.6, 15.4, 1.5, Z + 1.5, 1.5, spanten=3, rahmen=0x39402a); 
    klappen(k, [[(-10.6, 5.2), (-11, 12)], [(-11.4, 12.4), (-12, 15.8)], [(-22, 1.8), (-22.6, 8.6)]]); band(k, [(-4.2, 13), (-7, 16), (-14.2, 16), (-14, 13)]); nase(k, 17.8, 23, 2, dunkel(k, 0x1a1c1c)); raketen(k, [(-3, 8.4, Z - 1.6, 9)]); marke(k, [(-21, -.5), (-16, -.5), (-16, .5), (-21, .5)], eigen(k))
def fighter2(k):                   # F-16
    m = haut(k, 0x828e99, tarn=((0x5b6772, .1, .45, 2),)); d = 0x59646f; Z = 3.2
    leib(k, [(-17.6, 1.7, Z, 1.7), (-10, 2.5, Z, 1.9), (0, 2.6, Z, 2), (6, 2.1, Z + .2, 2), (12, 1.5, Z + .2, 1.6), (17, .8, Z, .85), (19.6, .04, Z - .1, .04)], m, 24); leib(k, [(-2, 2.2, Z - 1, 1.3), (5, 1.9, Z - 1.3, 1.1), (7.6, 1.7, Z - 1.3, 1)], m, 16); fluegel(k, [(1.4, 12.6, -10.4, Z + .4, .25), (3, 5, -10.4, Z + .3, .5), (13.8, -5.6, -10, Z + .3, .18)], m)
    fluegel(k, [(1.6, -12, -18.6, Z, .35), (8.2, -17, -20, Z - .2, .12)], m); finne(k, 0, [(-6, Z + 1.6), (-13.6, Z + 8), (-17.6, Z + 8), (-16.6, Z + 1)], m); duese(k, -20, 0, Z, 1.75, 3)
    kuppel(k, 3.8, 13, 1.45, Z + 1.3, 1.7, c=0x2b2415, spanten=1, rahmen=0x3b3222); klappen(k, [[(-7.4, 3.2), (-8, 13)], [(3.6, 3.4), (-4.4, 13.4)], [(-15.8, 2), (-18.4, 7.8)]]); band(k, [(-2.6, 10.9), (-5.6, 13.9), (-10.1, 13.9), (-10.2, 10.9)]); nase(k, 14.6, 20, 1.6, stoff(k, 0x5a636c, rough=.5)); 
    raketen(k, [(-11, 14.4, Z + .3, 8), (-8, 8.4, Z - .7, 8.4)]); marke(k, [(-15.6, -.45), (-11, -.45), (-11, .45), (-15.6, .45)], eigen(k)); strich(k, [(12.6, 0), (14.4, 0)], .3, dunkel(k))
def fighter3(k):                   # F-15 Eagle
    m = haut(k, 0x6f7b88, tarn=((0x4a5561, .1, .46, 3),)); Z = 3.4
    leib(k, [(-15, 2.4, Z + .3, 1.2), (-4, 2.4, Z + .5, 1.6), (6, 2.1, Z + .6, 1.9), (12, 1.9, Z + .5, 1.9), (17, 1.3, Z + .2, 1.4), (21, .6, Z, .65), (23.4, .04, Z, .04)], m, 24)
    for s in (-1, 1): leib(k, [(-18.6, 1.8, Z, 1.8), (-12, 2.1, Z, 1.9, .7), (0, 1.9, Z, 1.9, .45), (8, 1.7, Z - .1, 1.9, .3), (10.6, 1.6, Z + .3, 1.6, .3)], m, 20, s * 4.1); kasten(k, 10.5, s * 4.1, .5, 2.9, Z - 1.1, Z + 1.7, dunkel(k)); duese(k, -21, s * 2.7, Z, 1.8, 3.2)
    fluegel(k, [(4.6, 7.6, -14, Z + .9, .65), (16.6, -5.4, -14.2, Z + .7, .28), (19.4, -9.6, -12.2, Z + .7, .1)], m); fluegel(k, [(4.6, -14, -22.6, Z, .35), (9, -16.4, -23.4, Z, .2), (12.2, -19.6, -23.6, Z, .1)], m); [finne(k, s * 5.6, [(-10.4, Z + 1.2), (-17, Z + 8.4), (-20.6, Z + 8.4), (-20, Z + 1)], m, s * .06) for s in (-1, 1)]
    kuppel(k, 6.6, 16.2, 1.5, Z + 1.7, 1.7, spanten=2, rahmen=0x59636d); klappen(k, [[(-10.4, 6), (-10.8, 11.4)], [(-10.6, 11.8), (-11, 16.4)], [(4.4, 6), (4.4, 2.6)], [(0, 6), (0, 2.6)]]); band(k, [(-4.4, 15.8), (-9.2, 19.8), (-12.6, 19.8), (-14.2, 15.8)]); nase(k, 18.6, 24, 1.6, stoff(k, 0x4a525b, rough=.5))
    marke(k, [(-3, -1.5), (4.6, -1.5), (3.6, 1.5), (-3, 1.5)], stoff(k, 0x626d79, rough=.5)); raketen(k, [(-6, 10.4, Z - .4, 9), (-4, 6.2, Z - 1.4, 9)]); marke(k, [(-14, -.6), (-7, -.6), (-7, .6), (-14, .6)], eigen(k))
def fighter4(k):                   # F-22 Raptor
    m = haut(k, 0x7c868f, tarn=((0x626c76, .09, .45, 7),), pl=(4.4, 2.6), metal=.35, rough=.36, streif=.08); kante = stoff(k, 0xa9b1b8, rough=.4, schmutz=0); Z = 3.2
    leib(k, [(-17, 5, Z, .9, .6), (-12, 6, Z + .1, 1.4, .7), (2, 5.9, Z + .1, 1.7, .75), (9.6, 5.2, Z, 1.5, .8), (14, 3, Z + .1, 1.3, .9), (18, 1.7, Z, .9), (21, .7, Z, .4), (22.6, .04, Z, .04)], m, 28); leib(k, [(-15, 1.6, Z + 1, .6), (-4, 2.2, Z + 1.3, 1), (7, 2, Z + 1.1, 1.3), (14, 1.3, Z + .7, .9), (18, .3, Z + .4, .3)], m, 20)
    fluegel(k, [(4.8, 9, -13.6, Z + .2, .55), (15.8, -4.9, -11.7, Z + .1, .18), (17.8, -7.6, -10.9, Z + .1, .07)], m); fluegel(k, [(5, -11.4, -20.2, Z - .2, .3), (8.6, -13, -23.4, Z - .2, .24), (13, -16.6, -20.4, Z - .2, .08)], m)
    for s in (-1, 1): punkt(k, 'duese', -20.2, s * 1.8); finne(k, s * 5.8, [(-6.6, Z + 1), (-12, Z + 6.4), (-15.4, Z + 6.4), (-15.8, Z + .8)], m, s * .55, .45); k.mesh('ein', [(13.2, s * 2.9, Z - .6), (9, s * 5.7, Z - .6), (8.8, s * 5.6, Z + 1.2), (12.6, s * 2.6, Z + 1.3)], [(0, 1, 2, 3)], dunkel(k)); block(k, -20.2, -15, 1.5, Z - .7, Z + .7, stoff(k, 0x4c5157, rough=.35, metal=.7, platten=(1.1, 9), fuge=.5), .1, .1, .2, y=s * 1.8); marke(k, [(-20, s * .5), (-18.8, s * .5), (-18.8, s * 3.1), (-20, s * 3.1)], dunkel(k))
    kuppel(k, 6.4, 16.2, 1.6, Z + 1.3, 1.6, c=0x3a2a10, spanten=0); klappen(k, [[(-9, 6.4), (-9.6, 12)], [(-9.6, 12.4), (-9.4, 16.2)], [(6.2, 6.4), (-7, 17)], [(4, 3), (1.6, 4.4), (4, 5.6)], [(-1, 2.4), (-9, 2.4), (-9, 5)]], .13, 0x3a4046); band(k, [(-4.2, 14.4), (-7.6, 17.8), (-10.9, 17.8), (-11.9, 14.4)]); marke(k, [(-10, -.7), (-3, -.7), (-2, 0), (-3, .7), (-10, .7)], eigen(k)); strich(k, [(17.6, -1.9), (19, 0), (17.6, 1.9)], .2, kante)
def fighter5(k):                   # F-47: no tail
    m = haut(k, 0x4b5563, pl=(4.6, 3), metal=.4, rough=.34, streif=.06); hell = stoff(k, 0x76828f, rough=.4, metal=.3, schmutz=0); Z = 3
    leib(k, [(-17.6, 3, Z, .5, .8), (-12, 5, Z + .1, 1.2, .9), (-5, 6.2, Z + .2, 1.9), (4, 5.8, Z + .2, 2), (11, 4.6, Z + .1, 1.6), (17, 2.8, Z, 1), (20.6, 1.5, Z, .5), (22.4, .2, Z, .12)], m, 28)
    fluegel(k, [(3, 8, -17, Z + .1, .8), (10, -1.6, -13.6, Z + .2, .4), (20, -13, -17.4, Z + .4, .08)], m); fluegel(k, [(2.6, 14.4, 6, Z + .1, .3), (10, 8, 4.8, Z + .3, .08)], m)
    kuppel(k, 5.6, 17, 1.8, Z + 1.2, 1.7, c=0x3a2a10, spanten=0)
    for s in (-1, 1): marke(k, [(1, s * 2.4), (-3, s * 4.4), (-5, s * 4.4), (-3.4, s * 2.2)], dunkel(k)); punkt(k, 'duese', -17.4, s * 2.2); block(k, -17.4, -13, 1.2, Z - .3, Z + .8, stoff(k, 0x3a3e43, rough=.35, metal=.7, platten=(1, 9), fuge=.5), .1, .1, .2, y=s * 2.2); strich(k, [(5.4, s * 5.4), (-12.4, s * 19)], .32, hell)
    klappen(k, [[(-10.4, 6.6), (-14, 16)], [(-11.6, 7), (-14, 8.6)], [(-12.6, 12.4), (-14.8, 12)], [(-4, 1), (-13, 1)]], .13, 0x20262c); band(k, [(-9.4, 15.6), (-13, 20), (-17.4, 20), (-15.6, 15.6)]); marke(k, [(-9, -.8), (-1, -.8), (0, 0), (-1, .8), (-9, .8)], eigen(k)); marke(k, [(9.4, 7.2), (8, 10), (4.9, 10), (5.4, 7.2)], eigen(k)); marke(k, [(9.4, -7.2), (8, -10), (4.9, -10), (5.4, -7.2)], eigen(k))
def fighter(k):                    # F-35
    m = haut(k, 0x656f79, pl=(4, 2.4), metal=.3, rough=.38, streif=.06); Z = 3.2
    leib(k, [(-18, 2.4, Z, 1.6), (-12, 4.6, Z, 1.8, .8), (2, 4.8, Z, 2, .8), (8, 4, Z, 1.8, .85), (13, 2.4, Z, 1.5), (18, 1.4, Z - .1, .9), (22.4, .04, Z - .2, .04)], m, 26); leib(k, [(-15, 1.2, Z + 1.2, .8), (-2, 1.8, Z + 1.7, 1), (6, 1.6, Z + 1.5, 1.1), (12, .4, Z + 1, .5)], m, 18)
    fluegel(k, [(3.8, 8.4, -13, Z + .3, .6), (14.4, -6, -13.4, Z + .2, .2), (16.2, -8.4, -13.8, Z + .2, .08)], m); fluegel(k, [(2.6, -14, -21.4, Z, .35), (9.6, -19.6, -23.4, Z, .1)], m); [finne(k, s * 4.4, [(-9.6, Z + 1.2), (-15, Z + 6.6), (-18.6, Z + 6.6), (-18.4, Z + .8)], m, s * .42, .4) for s in (-1, 1)]
    duese(k, -21.6, 0, Z, 1.9, 3.8); kuppel(k, 5.6, 15, 1.5, Z + 1.2, 1.7, c=0x33260f, spanten=1, rahmen=0x3b3222); [k.mesh('ein', [(12, s * 2.6, Z - 1), (8.4, s * 4.4, Z - 1), (8.2, s * 4.2, Z + 1), (11.4, s * 2.3, Z + 1.2)], [(0, 1, 2, 3)], dunkel(k)) for s in (-1, 1)]
    klappen(k, [[(-9.4, 5), (-10.2, 13.6)], [(5, 5), (-7.6, 15.6)], [(3, 2.6), (-9, 2.6)]], .13, 0x2c3238); band(k, [(-4.6, 13), (-8.4, 16.2), (-13.8, 16.2), (-13.6, 13)]); marke(k, [(-10, -.6), (-3, -.6), (-3, .6), (-10, .6)], eigen(k))
def cas(k):                        # A-10
    m = haut(k, 0x66717a, tarn=((0x434d54, .11, .46, 4),)); Z = 3.4
    leib(k, [(-22, .6, Z + .8, .6), (-17, 1.6, Z + .6, 1.2), (-8, 2.4, Z, 1.8), (4, 2.6, Z, 2), (13, 2.4, Z, 1.9), (18, 1.8, Z - .2, 1.5), (21.6, .8, Z - .4, .8), (22.4, .2, Z - .4, .2)], m, 24); fluegel(k, [(2.2, 4.2, -5, Z - .8, .75), (9, 3.9, -4.8, Z - .8, .7), (23, 2.8, -3.4, Z + .4, .4), (24.6, .8, -3, Z + .5, .1)], m); fluegel(k, [(.6, -17, -21.6, Z + .8, .4), (9.6, -17.6, -21.6, Z + .8, .3)], m)
    [finne(k, s * 9.6, [(-16.6, Z - .4), (-17.8, Z + 5.4), (-21, Z + 5.4), (-22.4, Z - .4)], m, 0, .5) for s in (-1, 1)]
    for s in (-1, 1):
        leib(k, [(-14.6, 1.4, Z + 3, 1.4), (-12, 1.9, Z + 3, 1.9), (-7, 2.1, Z + 3, 2.1), (-5.6, 1.9, Z + 3, 1.9)], m, 24, s * 4.4); duese(k, -16.4, s * 4.4, Z + 3, 1.35, 2.4); leib(k, [(-5.62, 1.65, Z + 3, 1.65), (-5.5, 1.65, Z + 3, 1.65)], dunkel(k), 20, s * 4.4); kasten(k, -9.5, s * 2.2, 4, 2.4, Z + 1.4, Z + 2.4, m); leib(k, [(-5.4, .5, Z - 1, .5), (-4, 1.1, Z - 1.1, 1.1), (4, 1.1, Z - 1.1, 1.1), (7, .3, Z - 1, .3)], m, 14, s * 9)
        for y in (6.2, 12, 14.6, 17): waag(k, -3.4, 5 - (y > 13) * 1.5, s * y, Z - 1.9, .5, stoff(k, 0x4f5a3a, rough=.6), 10, 1.4)
    k.rohr([(20, .5, Z - .8), (24.6, .5, Z - .9)], .42, dunkel(k)); [k.rohr([(21, .5 + .22 * math.cos(q), Z - .85 + .22 * math.sin(q)), (25, .5 + .22 * math.cos(q), Z - .9 + .22 * math.sin(q))], .12, dunkel(k, 0x2b2f33)) for q in (0, 2.1, 4.2)]
    kuppel(k, 9.4, 16.6, 1.5, Z + 1.4, 1.5, spanten=2, rahmen=0x555f67); klappen(k, [[(-3, 3), (-2.8, 14)], [(-2.6, 14.4), (-1.9, 22.6)], [(-20.2, 1.4), (-20.2, 9)]]); band(k, [(3.4, 19.6), (3, 24.7), (-3.6, 24.7), (-4, 19.6)]); marke(k, [(-7, -.6), (4, -.6), (4, .6), (-7, .6)], eigen(k)); nase(k, 21, 23, 1.2, dunkel(k))
def recon(k):                      # MQ-9
    m = haut(k, 0x939ba2, pl=(4, 3)); Z = 4
    leib(k, [(-22, .7, Z, .8), (-14, 1.6, Z, 1.6), (-2, 1.9, Z, 1.9), (9, 2, Z, 2), (14, 2.7, Z + .5, 2.4), (18.6, 2.6, Z + .5, 2.2), (21.6, 1.5, Z, 1.2), (23, .2, Z - .2, .2)], m, 26); fluegel(k, [(1.6, 3.4, -4.4, Z - .3, .6), (12, 2.4, -4.2, Z - .1, .45), (43, -.6, -3.6, Z + 1, .15), (44, -2, -3.6, Z + 1, .06)], m); [fluegel(k, [(.6, -16, -21, Z + .4, .35), (10, -20.6, -24, Z + 4, .12)], m)]
    k.dreh(18, 0, [(1.1, Z - 2.8), (1.1, Z - 1)], dunkel(k), 16); zyl(k, -22.6, 0, .6, Z - .3, Z + .3, dunkel(k)); d = dunkel(k, 0x2a2e32); [k.mesh('pr', [(-23, 0, Z - .25), (-23.6, 0, Z + .25), (-23.6, 4 * math.cos(a) - .3, Z + 4 * math.sin(a)), (-23, 4 * math.cos(a) + .3, Z + 4 * math.sin(a))], [(0, 1, 2, 3)], d) for a in (.25, .25 + PI)]
    klappen(k, [[(-2.9, 3), (-2.6, 24)], [(-2.6, 24.4), (-2.6, 41)], [(1.4, 14), (.4, 14)]]); band(k, [(1, 35), (-1, 44), (-3.8, 44), (-4, 35)]); [marke(k, [(-7, y - .5), (2, y - .5), (2, y + .5), (-7, y + .5)], eigen(k)) for y in (0,)]
    raketen(k, [(-3.4, 6.4, Z - 1.4, 6), (-3, 9.4, Z - 1.4, 6)], .34); marke(k, [(10, -1.2), (12.6, -1.4), (12.6, 1.4), (10, 1.2)], stoff(k, 0x8a9299, schmutz=0)); zyl(k, 5, 0, .5, Z + 1.8, Z + 2.5, dunkel(k), 10)

# ---------------------------------------------------------------- large ones
def triebwerk(k, x, y, l, r, z, m, stiel=None):   # an engine under the wing, its lip and black mouth
    for s in (-1, 1):
        punkt(k, 'duese', x - l - 1, s * y, z); leib(k, [(x - l, r * .62, z, r * .62), (x - l * .5, r * .95, z, r * .95), (x - l * .1, r, z, r), (x, r * .9, z, r * .9)], m, 20, s * y); leib(k, [(x + .02, r * .74, z, r * .74), (x + .1, r * .74, z, r * .74)], dunkel(k), 18, s * y); n = 18
        netz(k, [[(x + dx, s * y + math.cos(TAU * i / n) * r * q, z + math.sin(TAU * i / n) * r * q) for i in range(n)] for dx, q in ((-.5, 1.02), (.25, .95), (0, .74))], stahl_(k), kappen=(False, False)); leib(k, [(x - l - 1, r * .3, z, r * .3), (x - l + 1, r * .52, z, r * .52)], dunkel(k, 0x2a2c2f), 14, s * y)
        if stiel: k.mesh('st', [(x - l * .15, s * y - .3, z + r * .8), (x - l * .15, s * y + .3, z + r * .8), (stiel[0], s * stiel[1] + .3, stiel[2]), (stiel[0], s * stiel[1] - .3, stiel[2]), (x - l * .8, s * y - .3, z + r * .4), (x - l * .8, s * y + .3, z + r * .4), (stiel[0] - 5, s * stiel[1] + .3, stiel[2]), (stiel[0] - 5, s * stiel[1] - .3, stiel[2])], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 3, 7, 4), (1, 2, 6, 5)], m)
def stahl_(k): return stoff(k, 0xb9bfc4, rough=.25, metal=.8, var=.05, schmutz=.08)
def bug(k, x, w, z, h, dx=2.4):    # the windows of the flight deck round the nose
    g = glas(k); [marke(k, [(x, s * .25), (x + dx * .8, s * .25), (x + dx * .55, s * w * .62), (x - dx * .15, s * w * .62)], g, .6) for s in (-1, 1)]; [marke(k, [(x - dx * .35, s * w * .7), (x + dx * .35, s * w * .7), (x - dx * .1, s * w * .97), (x - dx * .7, s * w * .97)], g, .6) for s in (-1, 1)]
def bomber1(k):                    # B-47
    m = haut(k, 0x9fa9b2, pl=(5.4, 2.4), metal=.65, rough=.32); Z = 5
    leib(k, [(-47, .5, Z + .6, .7), (-36, 1.9, Z + .4, 2), (-14, 3.1, Z, 3), (20, 3.2, Z, 3.1), (36, 3, Z, 2.9), (42, 2.2, Z - .2, 2.1), (46, 1, Z - .5, 1), (47.4, .1, Z - .6, .1)], m, 28); fluegel(k, [(2.4, 17.4, 2.6, Z + 1.6, 1), (17, 6.8, -5, Z + 1.3, .7), (46, -14.4, -19.8, Z + .6, .2)], m); fluegel(k, [(1, -32.6, -41.6, Z + 1.2, .5), (14, -42, -46.8, Z + 1.6, .15)], m); finne(k, 0, [(-27, Z + 2), (-39, Z + 10), (-45, Z + 10), (-45.6, Z + 1)], m)
    for y in (15.5, 18.7): triebwerk(k, 14, y, 11, 1.6, Z - 1.5, m, (8, 17, Z + 1) if y < 17 else None)
    triebwerk(k, -4, 35, 8.4, 1.5, Z - .7, m); kuppel(k, 32, 43, 1.5, Z + 2.2, 1.7, spanten=3, rahmen=0x7d868d); klappen(k, [[(-.6, 4), (-7, 17)], [(-8, 20), (-17.8, 45)], [(-40, 1.6), (-45, 13.6)], [(12.6, 5.4), (-14, 45.4)]]); band(k, [(-9, 39), (-14.4, 46.2), (-20, 46.2), (-16.6, 39)]); marke(k, [(-20, -1), (-8, -1), (-8, 1), (-20, 1)], eigen(k)); nase(k, 44.6, 48, 1.8, dunkel(k, 0x222426)); lichter(k, -17.6, 45.8, Z + .7)
def bomber2(k):                    # B-52
    m = haut(k, 0x545f46, tarn=((0x38432f, .075, .47, 6), (0x74734f, .08, .26, 9)), pl=(5.6, 2.6)); Z = 6
    leib(k, [(-47, 1, Z + .8, 1.4), (-38, 2.8, Z + .5, 2.8, .8), (-18, 4, Z, 3.8, .7), (30, 4.1, Z, 3.9, .7), (42, 4, Z, 3.7, .75), (46, 2.8, Z - .5, 2.6, .9), (48, .8, Z - 1, .8)], m, 28); fluegel(k, [(3.2, 21.6, .6, Z + 2.4, 1.3), (18, 11, -6, Z + 1.8, .9), (50, -11.6, -18.4, Z + .4, .3), (51, -13.6, -18.6, Z + .4, .1)], m); fluegel(k, [(1.6, -30.6, -43, Z + 1.6, .6), (19, -41, -47, Z + 1.6, .2)], m); finne(k, 0, [(-26, Z + 3), (-38, Z + 13), (-46, Z + 13), (-46.6, Z + 1.6)], m, 0, .6)
    for y in (16.4, 19.8): triebwerk(k, 17, y, 11, 1.75, Z - 1.6, m, (12, 18, Z + 1.4) if y < 18 else None)
    for y in (32.3, 35.7): triebwerk(k, 5, y, 11, 1.75, Z - 2, m, (1, 34, Z + .6) if y < 34 else None)
    bug(k, 40.4, 4, Z, 3); 
    klappen(k, [[(-1.4, 5), (-6.6, 17)], [(-7.4, 20), (-13, 33)], [(-13.6, 34), (-17, 49)], [(-41.6, 2.6), (-45.6, 18)]]); band(k, [(-6.4, 43.6), (-13, 51.2), (-18.8, 51.2), (-15.8, 43.6)]); marke(k, [(-24, -1.2), (-12, -1.2), (-12, 1.2), (-24, 1.2)], eigen(k)); nase(k, 46.2, 49, 2.4, dunkel(k, 0x202320)); [triebwerk(k, -5.6, 46, 7, .8, Z - .6, m)]
def bomber3(k):                    # B-1B
    m = haut(k, 0x515b67, pl=(5.4, 2.4)); Z = 5
    leib(k, [(-47, .5, Z + .6, .6), (-36, 2.2, Z + .3, 2), (-18, 4.4, Z, 2.8, .9), (8, 5, Z, 3.2, .9), (24, 4, Z, 3.2), (36, 2.8, Z + .2, 2.8), (43, 1.6, Z - .2, 1.7), (48, .05, Z - .8, .05)], m, 28); fluegel(k, [(2.6, 28, -19, Z - .2, 1), (6, 18, -18, Z - .1, 1), (11, 7.6, -15.6, Z, .8)], m); fluegel(k, [(6, 8.6, -12.6, Z + .4, .8), (11, 4.6, -14, Z + .4, .7), (40, -15, -21.6, Z + .3, .18)], m); fluegel(k, [(1, -34.6, -45.4, Z + 3.4, .5), (14, -43.6, -48, Z + 3.4, .12)], m); finne(k, 0, [(-27, Z + 2), (-38, Z + 11), (-45, Z + 11), (-46, Z + 1)], m, 0, .55); fluegel(k, [(1.6, 41.4, 37, Z, .3), (4.8, 38, 36, Z - .3, .08)], m)
    for s in (-1, 1): block(k, -25.6, -6, 3.1, Z - 2.6, Z + .8, m, .5, .3, .3, y=s * 8); kasten(k, -5.9, s * 8, .5, 5.4, Z - 2.2, Z + .3, dunkel(k)); [duese(k, -28.4, s * 8 + q * 1.5, Z - .8, 1.45, 3.4) for q in (-1, 1)]
    bug(k, 35.6, 2.7, Z, 2.6); klappen(k, [[(-10.6, 13), (-18.6, 39)], [(8, 9), (-13.6, 38)], [(-42.6, 1.8), (-47, 13)], [(24, 1.6), (12, 1.8), (12, 3.2)], [(8, 1.8), (-6, 1.8)]]); band(k, [(-10.4, 33), (-15.4, 40.2), (-21.8, 40.2), (-20, 33)]); marke(k, [(-26, -1), (-12, -1), (-12, 1), (-26, 1)], eigen(k)); marke(k, [(14, -.5), (22, -.5), (22, .5), (14, .5)], stoff(k, 0x3b434c, schmutz=0)); lichter(k, -18, 39.6, Z + .4)
def bomber4(k):                    # Tu-160
    m = haut(k, 0x9aa3ab, pl=(5.6, 2.6), metal=0); Z = 5
    leib(k, [(-48, .4, Z + .6, .5), (-36, 2.2, Z + .3, 2), (-18, 4.2, Z, 2.8, .9), (10, 4.8, Z, 3.1, .9), (28, 3.6, Z, 3), (40, 2.3, Z, 2.3), (48, 1, Z - .6, 1.1), (52.4, .05, Z - 1, .05)], m, 28); fluegel(k, [(2.2, 33, -23.6, Z - .2, 1), (6, 19, -21, Z - .1, 1), (13, 6.6, -17.6, Z, .8)], m); fluegel(k, [(8, 6.6, -16.6, Z + .4, .8), (13, 2.4, -18, Z + .4, .7), (45, -22, -28.6, Z + .3, .18)], m); fluegel(k, [(1, -34.6, -45.6, Z + 3.6, .5), (16, -44.6, -49, Z + 3.6, .12)], m); finne(k, 0, [(-27, Z + 2), (-39, Z + 11), (-46, Z + 11), (-46.6, Z + 1)], m, 0, .55)
    g = haut(k, 0x757f88)
    for s in (-1, 1): block(k, -30, -4, 3.5, Z - 2.8, Z + .8, g, .5, .3, .3, y=s * 8.2); kasten(k, -3.9, s * 8.2, .5, 6, Z - 2.4, Z + .3, dunkel(k)); [duese(k, -33.6, s * 8.2 + q * 1.7, Z - .8, 1.6, 4) for q in (-1, 1)]
    bug(k, 37.4, 2.6, Z, 2.4); klappen(k, [[(-13.6, 16), (-25.4, 44)], [(6, 12), (-20.6, 43)], [(-42.8, 1.8), (-48, 15)], [(24, 1.6), (12, 1.8), (12, 3.2)]], .16, 0x6d757b); band(k, [(-16.6, 37), (-22.4, 45.2), (-28.8, 45.2), (-26, 37)]); marke(k, [(-28, -1), (-14, -1), (-14, 1), (-28, 1)], eigen(k)); nase(k, 48.4, 53, 1.8, stoff(k, 0x4b5157, schmutz=0)); lichter(k, -25, 44.6, Z + .4)
def stealth1(k):                   # F-117
    m = stoff(k, 0x23262d, rough=.5, metal=.25, var=.08, schmutz=.1, platten=(4.4, 3), fuge=.25); Z = 2.4
    v = [(27, 0, Z), (-23, 24, Z + .1), (-29, 22, Z + .1), (-13, 7, Z), (-20, 0, Z)]
    for s in (-1, 1):
        k.mesh('u', [(x, s * y, z) for x, y, z in v] + [(6, s * 4.6, Z + 1.5), (-10, s * 6.4, Z + 1.3), (-24.4, s * 21.4, Z + .5), (9.6, 0, Z + 4.4), (4, s * 1.6, Z + 4.8), (-13, s * 2.6, Z + 1.8), (-13, 0, Z + 2)], [(0, 1, 7, 6, 5), (1, 2, 7), (2, 3, 6, 7), (3, 4, 11, 10, 6), (0, 5, 8), (5, 9, 8), (5, 6, 10, 9), (9, 10, 11, 8)], m)
        punkt(k, 'duese', -18.6, s * 3.4); finne(k, s * 1.4, [(-12, Z + 1.6), (-20.6, Z + 6), (-27, Z + 6), (-20, Z + 1.6)], m, s * 1.05, .4); k.mesh('e', [(2.4, s * 5.3, Z + 1.66), (-.6, s * 7.4, Z + 1.3), (-3.6, s * 7, Z + 1.5), (-1.4, s * 5, Z + 1.95)], [(0, 1, 2, 3)], stoff(k, 0x0c0d0f, rough=.7, platten=(.7, .7), fuge=0)); marke(k, [(-14, s * 1), (-19, s * .4), (-13.6, s * 6.4), (-12, s * 6)], stoff(k, 0x4a3c33, rough=.6))
    g = stoff(k, 0x6b4c1c, rough=.12, metal=.5, schmutz=0); [marke(k, [(17.4, s * .3), (13, s * 2), (11, s * 1.8), (12.4, s * .3)], g, .7) for s in (-1, 1)]; [marke(k, [(12, s * .3), (10.6, s * 1.8), (7.4, s * 2.2), (9.8, s * .3)], g, .7) for s in (-1, 1)]
    klappen(k, [[(-17.6, 12.6), (-21.4, 17)], [(16, .2), (4, 5.6)], [(-2, 1), (-11, 1.6)]], .13, 0x0b0c0e); band(k, [(-16.4, 18.6), (-22.8, 24), (-29, 22), (-24.4, 17.4)], -10); marke(k, [(-10, -.7), (-2, -.7), (-2, .7), (-10, .7)], eigen(k, -10))
def stealth2(k):                   # B-2
    m = stoff(k, 0x343a45, rough=.42, metal=.3, var=.06, schmutz=.12, platten=(6, 4), fuge=.2); Z = 3
    fluegel(k, [(0, 21, -13.6, Z, 2.6), (7, 16.3, -9, Z, 2.2), (14, 11.6, -14, Z + .1, 1.4), (27, 2.8, -5.2, Z + .2, .7), (48, -11.3, -19.4, Z + .3, .25), (52, -14, -14.6, Z + .3, .06)], m); leib(k, [(-12, 1.6, Z + 1, .5), (-4, 3.6, Z + 1.6, 1.6), (6, 4, Z + 1.8, 2.2), (13, 2.8, Z + 1.4, 1.8), (18, 1, Z + .6, .7)], m, 24)
    for s in (-1, 1): punkt(k, 'duese', -11.8, s * 11); leib(k, [(-9, 1, Z + .8, .2), (-4, 2.4, Z + 1.3, .8), (3, 2.6, Z + 1.7, 1.1), (6, 2, Z + 1.6, .8), (8.6, .6, Z + 1.3, .3)], m, 18, s * 10); marke(k, [(8.8, s * 8), (7, s * 9.2), (8, s * 10.2), (6.2, s * 12), (5, s * 11.8), (6, s * 10.2), (5, s * 9.2), (6.8, s * 8)], dunkel(k, 0x07080a), .6); marke(k, [(-7, s * 8), (-11.8, s * 10.6), (-13.6, s * 14), (-8, s * 13), (-6, s * 11)], stoff(k, 0x4a4440, rough=.5, schmutz=.2))
    g = glas(k, 0x0e1a24); [marke(k, [(14.4, s * .3), (11.8, s * 2.9), (9.8, s * 2.8), (11.8, s * .3)], g, .6) for s in (-1, 1)]; [marke(k, [(11.2, s * 3), (8.4, s * 3.8), (7.4, s * 3.6), (9.2, s * 2.8)], g, .6) for s in (-1, 1)]
    klappen(k, [[(-5.4, 14.4), (.6, 26)], [(-3.6, 28), (-14, 45)], [(-14.6, 47.6), (-10.6, 45)], [(19.4, 0), (-13.4, 51)], [(-8.6, 14), (-4, 23.4)], [(4, 1.4), (-8, 1.4)]], .15, 0x14181e); band(k, [(-7.4, 42.6), (-14, 52), (-19.4, 48), (-13.6, 40.4)], -5); marke(k, [(-9, -.9), (3, -.9), (3, .9), (-9, .9)], eigen(k, -5))
def stealth3(k):                   # B-21
    m = stoff(k, 0x656e78, rough=.42, metal=.15, var=.08, schmutz=.12, platten=(6, 4), fuge=.18); Z = 3
    fluegel(k, [(0, 20, -14.6, Z, 2.6), (6, 15.8, -8.4, Z, 2.2), (17, 8.1, -1.4, Z + .2, 1), (41, -8.8, -17, Z + .3, .25), (45, -11.6, -12.4, Z + .3, .06)], m); leib(k, [(-13, 1.4, Z + .8, .5), (-4, 3.6, Z + 1.6, 1.6), (6, 4.2, Z + 1.7, 2), (13, 2.8, Z + 1.2, 1.6), (17.4, 1, Z + .5, .6)], m, 24)
    for s in (-1, 1): punkt(k, 'duese', -7, s * 7.2); leib(k, [(-6, 1.6, Z + 1, .4), (0, 2.2, Z + 1.5, .9), (6, 2, Z + 1.4, .7), (9, 1.2, Z + 1.1, .3)], m, 18, s * 7.2); marke(k, [(9.4, s * 5.8), (6.6, s * 8), (5, s * 7.6), (6.8, s * 5.4)], dunkel(k)); g = glas(k, 0x0e1a24); marke(k, [(13.4, s * .3), (11.2, s * 2.7), (9.2, s * 2.6), (11, s * .3)], g, .6); marke(k, [(10.4, s * 3), (8, s * 3.6), (7.2, s * 3.4), (8.8, s * 2.8)], g, .6)
    klappen(k, [[(-1.4, 15), (-12.6, 38.6)], [(-6, 7.4), (.4, 16)], [(18.4, 0), (-11.2, 44)], [(4, 1.6), (-9, 1.6)]], .15, 0x4a5157); band(k, [(-6.6, 37.6), (-11.8, 45), (-17, 41), (-12.6, 34.6)]); marke(k, [(-9, -.9), (3, -.9), (3, .9), (-9, .9)], eigen(k))
def cargo(k):                      # C-17
    m = haut(k, 0x7d8892, pl=(6, 3), metal=0); Z = 6
    leib(k, [(-44, 1.4, Z + 2.4, 1), (-34, 3.4, Z + 1.4, 2.8), (-20, 5.4, Z, 4.8), (30, 5.6, Z, 5), (38, 5, Z - .2, 4.6), (43, 3.2, Z - .6, 3), (45.4, .8, Z - 1, .8)], m, 30); leib(k, [(-12, 3.4, Z + 4, 1.4), (4, 4.4, Z + 4, 2), (14, 3, Z + 4, 1.4), (18, .6, Z + 3.6, .5)], m, 22); fluegel(k, [(2.4, 13.4, -7, Z + 5, 1.4), (18, 5, -9, Z + 4.4, .9), (44, -9, -15, Z + 3.4, .3)], m); fluegel(k, [(.4, -36, -45, Z + 12, .6), (15, -43, -47, Z + 11.6, .18)], m); finne(k, 0, [(-28, Z + 4), (-37, Z + 12), (-45, Z + 12), (-43, Z + 3)], m, 0, .9); [finne(k, s * 44, [(-10, Z + 3.4), (-13, Z + 6.4), (-15.6, Z + 6.4), (-15, Z + 3.4)], m, s * .3) for s in (-1, 1)]
    g = haut(k, 0x69737c); triebwerk(k, 17.6, 15, 11, 2.35, Z + 1, g, (9, 15, Z + 4)); triebwerk(k, 11.6, 27, 11, 2.35, Z + .8, g, (2, 27, Z + 3.6)); bug(k, 38.8, 4.7, Z, 4)
    klappen(k, [[(-5, 6), (-6.4, 18), (-10.4, 30)], [(-11, 31), (-13.6, 43)], [(-43.4, 1), (-46.4, 14)], [(-22, 0), (-22, 5)]], .16, 0x5b6368); band(k, [(-6.2, 38), (-9.4, 44.4), (-15.4, 44.4), (-13, 38)]); marke(k, [(-26, -6), (-20, -6), (-20, 6), (-26, 6)], eigen(k)); marke(k, [(-46, -15), (-43, -15), (-43.4, 15), (-46.6, 15)], eigen(k)); lichter(k, -12, 43.4, Z + 3.8)
def heli(k, blatt=False, c=0x5a6542, t=0x3e482d):          # a helicopter without its rotor (that turns by itself), 17 long as the painter's
    def f():
        m = haut(k, c, tarn=((t, .12, .45, 8),)); leib(k, [(-20, .4, 5, .5), (-19, .7, 5, .8), (-9, 1, 4.6, 1.1), (-4, 2.2, 3.6, 2.2), (2, 2.8, 3.2, 2.6), (7, 2.6, 3, 2.4), (10.4, 1.6, 2.6, 1.6), (12, .3, 2.2, .4)], m, 22); leib(k, [(-6, .8, 6, .8), (-1, 1.7, 6, 1.2), (4, 1.3, 6, 1)], m, 14); zyl(k, 0, 0, .5, 6, 8, dunkel(k)); g = glas(k)
        [marke(k, [(10.6, s * .25), (10, s * 1.7), (6.8, s * 2.2), (7.4, s * .25)], g, .6) for s in (-1, 1)]; fluegel(k, [(.4, -17, -19.4, 5, .25), (4, -17.4, -19, 5, .15)], m); finne(k, 0, [(-17, 5), (-19.4, 9), (-21, 9), (-20, 5)], m); [k.rohr([(-4, s * 3, .4), (6, s * 3, .4), (7.4, s * 3, 1)], .22, dunkel(k)) for s in (-1, 1)]; [stab(k, (x, s * 3, .4), (x, s * 1.6, 2.4), .16, dunkel(k)) for s in (-1, 1) for x in (-2, 4)]
        [leib(k, [(-4.4, .5, 6.2, .5), (-4, .7, 6.2, .7), (1, .8, 6.2, .8)], dunkel(k, 0x33383c), 12, s * 1.5) for s in (-1, 1)]; [waag(k, -1, 4, s * 4, 2.6, .55, dunkel(k, 0x3a4030), 10) for s in (-1, 1)]; [kasten(k, 1.4, s * 3.2, 1.2, 2, 2.9, 3.1, m) for s in (-1, 1)]; marke(k, [(-13, -2), (-9.6, -2), (-9.6, 2), (-13, 2)], eigen(k), .3); k.rohr([(-19.4, -.8, 5.6), (-19.4, -1, 5.6)], 1.9, dunkel(k, 0x2b2e30)) if False else stab(k, (-21.2, -.7, 4.4), (-17.8, -.7, 6.6), .14, dunkel(k))
    mass(k, 17 / 32, f)
def rotor(k):
    d = stoff(k, 0x24272a, rough=.6, schmutz=0); g = stoff(k, 0xd8b23c, rough=.6, schmutz=0)
    for i in range(4): k.bei(0, 0, i * PI / 2 + .3, lambda: (k.box(.6, -.42, 9.6, .84, 6, 6.15, d, .04), k.box(9.3, -.42, .8, .84, 6.02, 6.18, g, 0)))
    zyl(k, 0, 0, .9, 5.6, 6.6, stoff(k, 0x6b7278, metal=.5), 16)

# ---------------------------------------------------------------- missiles and bombs as they lie on places, nose at +x, all 40 long (those in flight: tools/steam/waffen.py)
def lenk(k, r, c, spitze, fl=None, heck=None, streifen=(-6, 3), l=40, stumpf=False, brand=True):
    m = stoff(k, c, rough=.4, var=.04, schmutz=.1, platten=(9, 30), fuge=.35); s = stoff(k, spitze, rough=.45, schmutz=.05); h = l / 2; Z = 6
    leib(k, [(-h + 1, r * .92, Z, r * .92), (-h + 2, r, Z, r), (h - r * 4.4, r, Z, r)], m, 26); leib(k, [(h - r * 4.4, r, Z, r), (h - r * 2.6, r * .86, Z, r * .86), (h - r * 1.2, r * .54, Z, r * .54), (h - r * .3, r * .2, Z, r * .2), (h, .04, Z, .04)] if not stumpf else [(h - r * 4.4, r, Z, r), (h - r, r * .92, Z, r * .92), (h - r * .3, r * .6, Z, r * .6), (h, r * .1, Z, r * .1)], s, 26)
    if brand: duese(k, -h, 0, Z, r * .62, 1.6)
    g = stoff(k, 0x646b72, rough=.45, metal=.2, schmutz=.05)
    if fl: fluegel(k, [(r * .7, fl[0], fl[1], Z, .3), (r + fl[4], fl[2], fl[3], Z, .12)], g)
    if heck: fluegel(k, [(r * .7, heck[0], heck[1], Z, .3), (r + heck[4], heck[2], heck[3], Z, .12)], g); finne(k, 0, [(heck[0], Z + r * .8), (heck[2], Z + r + heck[4]), (heck[3], Z + r + heck[4]), (heck[1], Z + r * .8)], g)
    marke(k, [(streifen[0], -r * 1.2), (streifen[0] + streifen[1], -r * 1.2), (streifen[0] + streifen[1], r * 1.2), (streifen[0], r * 1.2)], eigen(k))
FL = {
    'cruise': lambda k: lenk(k, 2.1, 0xcdd2d4, 0x7b838a, (3, -1.4, -3, -5.6, 11), (-14.4, -18.4, -16.4, -19, 4), (8, 3), stumpf=True), 'tact': lambda k: lenk(k, 2.7, 0x7d8559, 0x59603e, None, (-13.4, -19, -17, -19.4, 4.4), (-1, 3.4)), 'icbm': lambda k: lenk(k, 2.8, 0xdfe2e0, 0x23272b, None, (-14, -19.4, -18, -20.6, 3), (-9, 3.4)),
    'icbh': lambda k: lenk(k, 3.6, 0xd2d6d6, 0x8d2f22, None, (-13, -19.4, -17.6, -20.6, 3.6), (-8, 4)), 'icbm3': lambda k: lenk(k, 3.4, 0x5a6552, 0x202428, None, (-14, -19.4, -18, -20.6, 3), (-6, 4), stumpf=True), 'warhead': lambda k: lenk(k, 5, 0x3a3e42, 0x1d1f21, None, None, (-12, 4), brand=False),
    'samm': lambda k: lenk(k, 1.7, 0xe4e6e3, 0x8a9096, (4, -5, -2, -5, 2.4), (-12.4, -18, -16, -18.6, 4), (-10, 2.6)), 'ashm': lambda k: lenk(k, 2.6, 0xc4cacd, 0xe6e6e0, (3, -4, -2, -4.6, 5.4), (-13, -18, -16.6, -18.6, 4.4), (6, 3), stumpf=True), 'jdam': lambda k: lenk(k, 3.6, 0x5b6552, 0x4a5343, (5, -8, 0, -8, 1.4), (-13, -19, -14, -19, 4), (2, 3), brand=False), 'jassm': lambda k: lenk(k, 2.9, 0x5a636c, 0x474f57, (4, 0, -5, -8, 12), (-14, -18.6, -16.4, -19, 3.4), (8, 3), stumpf=True)}

EINHEITEN = {}
def dazu(name, fn, l, **o): EINHEITEN[name] = dict(fn=fn, l=l, flug=True, **o)
for n, f, l in (('fighter', fighter, 45), ('fighter1', fighter1, 45), ('fighter2', fighter2, 45), ('fighter3', fighter3, 45), ('fighter4', fighter4, 45), ('fighter5', fighter5, 45), ('bomber', bomber3, 96), ('bomber1', bomber1, 96), ('bomber2', bomber2, 96), ('bomber3', bomber3, 96), ('bomber4', bomber4, 96), ('stealth', stealth2, 55), ('stealth1', stealth1, 55), ('stealth2', stealth2, 55), ('stealth3', stealth3, 55), ('recon', recon, 46), ('cargo', cargo, 91), ('cas', cas, 48)): dazu(n, f, l, bild=24)
EINHEITEN['bomber']['wie'], EINHEITEN['stealth']['wie'] = 'bomber3', 'stealth2'     # (the same picture)
EINHEITEN['heli'] = dict(fn=lambda k: heli(k, c=0xa3ad92, t=0x7c8870), l=26)   # (lighter than a parked one: it must stand out from grass and sea)
dazu('rotor', rotor, 26, n=16)

# ---------------------------------------------------------------- parked, as parts of places (x, y, direction, length, colour)
def _da(l0, fn, z0=0):
    def f(k, x, y, ang, s, *a): anfang(k); k.bei(x, y, ang, lambda: mass(k, s / l0, lambda: fn(k)))
    return f
teil('jet')(_da(45, fighter)); teil('prop')(_da(91, cargo)); teil('wing')(_da(62, stealth2))
@teil('heli')
def t_heli(k, x, y, ang, s, col=None, blatt=None, z=None, *a): anfang(k); k.bei(x, y, ang, lambda: mass(k, s / 17, lambda: (heli(k), rotor(k) if blatt is not False else None)))
EINHEITEN['jet'] = dict(fn=lambda k: mass(k, 17 / 45, lambda: fighter(k)), l=22)

# the bombs a bomber lets go one at a time (src/04m_luft.js): a round atom bomb with its box tail, a long hydrogen bomb
def bombe(k, art):
    P = lambda pts, m, n=28: leib(k, pts, m, n)
    if art == 'a':
        m = stoff(k, 0x8f8a4a, rough=.5, platten=(3, 2.2), fuge=.5); P([(-6, 1.3, 5, 1.3), (-3.4, 2.7, 5, 2.7), (0, 3.6, 5, 3.6), (3, 3.55, 5, 3.55), (5.4, 2.7, 5, 2.7), (6.8, 1.4, 5, 1.4), (7.2, .2, 5, .2)], m)
        for x in (-1, 2.6): P([(x, 3.72, 5, 3.72), (x + .5, 3.72, 5, 3.72)], stoff(k, 0x3a3d30, rough=.7))
        P([(5.35, 2.76, 5, 2.76), (5.9, 2.4, 5, 2.4)], stoff(k, 0xb23526)); t = stoff(k, 0x6f6c3c, rough=.55)
        for s in (-1, 1): k.box(-9.4, s * 3 - .12, 4.2, .24, 2, 8, t, 0); k.mesh('f', [(-4.6, s * 1.6, 5.3), (-9.2, s * 3, 5.3), (-5.2, s * 3, 5.3)], [(0, 1, 2)], t)
        for z in (2, 7.9): k.box(-9.4, -3, 4.2, 6, z, z + .2, t, 0) if z < 5 else [k.box(-9.4, -3, .5, 6, z, z + .2, t, 0), k.box(-5.7, -3, .5, 6, z, z + .2, t, 0)]
        return
    m = stoff(k, 0xd7d9d6, rough=.4, platten=(4, 2), fuge=.45); P([(-10, 1.2, 5, 1.2), (-7, 2.3, 5, 2.3), (6, 2.4, 5, 2.4), (8.4, 1.9, 5, 1.9), (10, .9, 5, .9), (10.5, .1, 5, .1)], m)
    P([(8.38, 1.96, 5, 1.96), (10, .96, 5, .96), (10.55, .12, 5, .12)], stoff(k, 0xb23526)); [P([(x, 2.5, 5, 2.5), (x + .7, 2.5, 5, 2.5)], stoff(k, c)) for x, c in ((3.4, 0xd8a51f), (4.8, 0x26292c), (-5.4, 0x26292c))]
    f = stoff(k, 0x6b737a, rough=.5)
    for a in (.785, 2.356, 3.927, 5.498): c, s = math.cos(a), math.sin(a); k.mesh('f', [(-6.6, 2 * c, 5 + 2 * s), (-11.4, 1.1 * c, 5 + 1.1 * s), (-12, 4.6 * c, 5 + 4.6 * s), (-10.2, 4.6 * c, 5 + 4.6 * s)], [(0, 1, 2, 3)], f)
EINHEITEN['bombea'] = dict(fn=lambda k: bombe(k, 'a'), l=17, n=16, flug=True); EINHEITEN['bombeh'] = dict(fn=lambda k: bombe(k, 'h'), l=23, n=16, flug=True)
