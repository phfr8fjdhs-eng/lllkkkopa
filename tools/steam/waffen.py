"""Every weapon in flight, in 3D (nose at +x, 40 units long, src/06z_steam_fahrt.js: G.Steam.arm says which goes with which):
cruise missiles, ballistic missiles, warheads, bombs, interceptors, missiles of ships and jets, torpedo, shell. All shapes and
markings are made up here: panel lines, seams of the stages, cable ducts, fins, nozzles, the owner's bands; no real insignia."""
import math
from kern import OWN, tone
from formen import *
PI = math.pi
WEISS, HELL, GRAU, DUNKEL, OLIV, SAND, STAHL, SCHWARZ = 0xe4e6e3, 0xc4cacd, 0x8a9298, 0x3a4046, 0x5d6844, 0xa5966c, 0x9aa1a6, 0x191b1d
def lack(k, c, **o): return stoff(k, c, **{**dict(rough=.38, metal=.12, var=.08, schmutz=.22, platten=(4.6, 2.1), fuge=.5, streif=.3, ton=.09), **o})
def ich(k, t=0): return stoff(k, OWN + 128 + t, rough=.4, var=.08, schmutz=.18, platten=(4.6, 2.1), fuge=.4, streif=.2)
def rumpf(k, r, m, x0=-19, x1=19, spitz=7, heck=.92, stumpf=0):    # a body: tail x0, tip x1, the nose spitz long
    st = [(x0, r * heck, 0, r * heck), (x0 + 1.4, r, 0, r), (x1 - spitz, r, 0, r)]
    if stumpf: st += [(x1 - spitz * .5, r * .93, 0, r * .93), (x1 - spitz * .18, r * .7, 0, r * .7), (x1, r * .28, 0, r * .28)]
    else: st += [(x1 - spitz * .6, r * .86, 0, r * .86), (x1 - spitz * .3, r * .55, 0, r * .55), (x1 - spitz * .08, r * .2, 0, r * .2), (x1, .03, 0, .03)]
    leib(k, st, m, 28)
def ring(k, x0, x1, r, m, d=.05): leib(k, [(x0, r + d, 0, r + d), (x1, r + d, 0, r + d)], m, 28)
def naht(k, r, *xs): [ring(k, x - .09, x + .09, r, dunkel(k, 0x23282c), .035) for x in xs]
def spitze(k, x0, x1, r, m, stumpf=0):                               # a nose cone of its own colour over the end of the body
    l = x1 - x0; S = [(0, 1), (.4, .86), (.7, .55), (.92, .2), (1, .02)] if not stumpf else [(0, 1), (.5, .93), (.82, .7), (1, .3)]
    leib(k, [(x0 + l * a, r * b + .06, 0, r * b + .06) for a, b in S], m, 28)
def kreuz(k, r, x, l, w, m, pfeil=1.6, sp=.5, dick=.16, dreh=PI / 4, n=4):    # n fins round the body: root from x (front) back l, reaching w
    for i in range(n):
        a = dreh + TAU * i / n; c, s = math.cos(a), math.sin(a); R = []
        for q, xa, xb in ((r * .9, x, x - l), (r + w, x - pfeil, x - pfeil - l * sp if pfeil + l * sp > 0 else x - l * sp)):
            ring_ = []
            for u, v in ((0, 0), (.15, 1), (.6, 1), (1, .1), (.6, -1), (.15, -1)): X = xa + (xb - xa) * u; ring_.append((X, c * q - s * v * dick, s * q + c * v * dick))
            R.append(ring_)
        netz(k, R, m, glatt=False)
def duese(k, x, r, l=2.2, c=0x4b4740, y=0, z=0):                      # a bell with its black throat
    leib(k, [(x, r, z, r), (x + l * .35, r * .84, z, r * .84), (x + l * .75, r * .56, z, r * .56), (x + l, r * .5, z, r * .5)], stoff(k, c, rough=.35, metal=.85, var=.15, schmutz=.3), 22, y)
    leib(k, [(x - .05, r * .78, z, r * .78), (x + .1, r * .7, z, r * .7)], stoff(k, 0x080808, rough=1, schmutz=0), 22, y)
def kanal(k, x0, x1, r, m, a=.9): k.rohr([(x, r * math.cos(a), r * math.sin(a)) for x in (x0, x0 + .5, x1 - .5, x1)], .22, m); k.rohr([(x, -r * math.cos(a), r * math.sin(a)) for x in (x0, x1)], .13, m)
def warn(k, x, r, c=0xd2a024, w=.7): ring(k, x, x + w, r, stoff(k, c, rough=.5, schmutz=.2), .045)
def schrift(k, x, y, l, n=5):                                         # stencilled lines, not to be read
    m = stoff(k, 0x2a2e30, rough=.6, schmutz=0)
    for i in range(n): marke(k, [(x + i * l / n, y), (x + (i + .62) * l / n, y), (x + (i + .62) * l / n, y + .34), (x + i * l / n, y + .34)], m, 2, hoch=.03)
def klappe(k, x0, x1, w): [strich(k, P, .14, dunkel(k, 0x22272b), 1.4, hoch=.03) for P in ([(x0, -w), (x1, -w), (x1, w), (x0, w), (x0, -w)],)]

def marsch(k, r=1.9, f=HELL, sp=12.4, slbm=False):                    # a cruise missile: straight wings folded out, an air intake, a small jet
    m = lack(k, f); rumpf(k, r, m, -18, 19.4, 6.4, .74, 1); spitze(k, 14.6, 19.5, r * .96, stoff(k, 0x6c757c, rough=.5), 1); naht(k, r, 13.4, 7, -3.4, -11)
    fluegel(k, [(r * .7, 2.4, -1.8, .3, .3), (sp, -1.6, -4.2, .3, .12)], lack(k, tone(f, -.08), platten=(2.6, 3.4)))
    kreuz(k, r * .8, -12.6, 4.6, 4.2, lack(k, tone(f, -.2)), 2.4, .52)
    block(k, -9.6, -4.4, .95, r * .7, r + .75, lack(k, tone(f, -.15)), .9, .3); kasten(k, -4.55, 0, .25, 1.3, r * .75, r + .55, dunkel(k))
    ring(k, 8, 11.4, r, ich(k)); warn(k, 12, r, 0xb8321f, .5); [marke(k, [(-1.7, s * 8.2), (-3.4, s * sp), (-4.3, s * sp), (-2.8, s * 8.2)], ich(k), 1) for s in (-1, 1)]
    duese(k, -19.6, r * .62, 2); klappe(k, -1.4, 5.4, .95); schrift(k, .4, .1, 4)
    if slbm: ring(k, -18, -13.6, r, stoff(k, 0x2b3035, rough=.6), .12)
def srbm(k):                                                          # short range: one fat stage, big fins at the tail
    m = lack(k, OLIV); r = 2.5; rumpf(k, r, m, -17, 20, 10); spitze(k, 13.4, 20.1, r * .92, lack(k, WEISS)); naht(k, r, 9.6, 2, -8.6); ring(k, 4.6, 8.4, r, ich(k)); warn(k, 10, r); warn(k, 9.1, r, 0x20242a, .35)
    kreuz(k, r, -9.4, 7.6, 4.8, lack(k, 0x4c5638), 3.6, .5, .24); kreuz(k, r, 1.2, 2.2, 1.2, lack(k, 0x4c5638), 1, .5, .14); duese(k, -19.8, r * .82, 3.4); kanal(k, -9, 9, r, stoff(k, 0x454e33, rough=.6)); schrift(k, -6, .1, 6)
def icbm(k):                                                          # the atom bomb's rocket: three stages, chequered for its roll
    m = lack(k, 0xdadcd8, platten=(3.4, 2)); s = stoff(k, SCHWARZ, rough=.5); r = 2.5; rumpf(k, r, m, -17.4, 20, 8.6); leib(k, [(-17.4, r + .28, 0, r + .28), (-4.6, r + .28, 0, r + .28), (-3.7, r + .02, 0, r + .02)], m, 28)
    spitze(k, 13.6, 20.1, r * .87, stoff(k, 0x2a2d30, rough=.55, var=.1)); ring(k, -3.8, -2.6, r, s); ring(k, 5.4, 6.4, r, s); naht(k, r, 1.4, 11.2, -11); ring(k, 7, 10.6, r, ich(k)); warn(k, 11.6, r); warn(k, 12.7, r, 0xb8321f, .35)
    for i, a in enumerate((-2.7, -1.6, -.5, .6, 1.7)):
        if i % 2 == 0: marke(k, [(-10.6, a), (-6.2, a), (-6.2, a + 1.1), (-10.6, a + 1.1)], s, 1)
        else: marke(k, [(-15.2, a), (-10.8, a), (-10.8, a + 1.1), (-15.2, a + 1.1)], s, 1)
    kreuz(k, r, -13, 4.2, 2.3, lack(k, 0x3d4247), 2.2, .55, .2); duese(k, -20, 1.6, 2.8, y=0); kanal(k, -3, 6, r, stoff(k, 0xb9bcb8)); schrift(k, -1.8, .2, 6)
def wasserstoff(k):                                                   # the hydrogen bomb's: wider, strapped boosters, a red nose
    m = lack(k, 0xc9cecf); r = 2.7; rumpf(k, r, m, -17, 20, 9.4, .95); leib(k, [(3.4, r, 0, r), (5, r + .62, 0, r + .62), (12, r + .62, 0, r + .62), (13.2, r * .97, 0, r * .97)], m, 28); spitze(k, 13.2, 20.1, r * .93, stoff(k, 0x9c2a1c, rough=.42, var=.1))
    for s in (-1, 1):
        for x0, x1 in ((-17.6, -1),): leib(k, [(x0, 1.35, 0, 1.35), (x1 - 4, 1.35, 0, 1.35), (x1 - 1.6, .85, 0, .85), (x1, .05, 0, .05)], lack(k, WEISS), 20, s * 3.9); duese(k, x0 - 2, 1.1, 2.4, y=s * 3.9); [kasten(k, q, s * 2.7, .6, 1, -.4, .5, stoff(k, 0x5a6268, metal=.5), .05) for q in (-15, -5)]; marke(k, [(-8, s * 3.9 - 1.4), (-5.8, s * 3.9 - 1.4), (-5.8, s * 3.9 + 1.4), (-8, s * 3.9 + 1.4)], ich(k), .8)
    ring(k, 6.2, 10.2, r + .62, ich(k)); warn(k, 11, r + .62); warn(k, 5.3, r + .62); naht(k, r, -8, 1.6); ring(k, -1.4, .2, r, stoff(k, SCHWARZ)); kreuz(k, r, -12, 4.6, 2.2, lack(k, 0x43494e), 2.4, .5, .2, 0, 2); duese(k, -20.4, 2, 3.6); kanal(k, -7, 3, r, stoff(k, 0xa7adb0)); schrift(k, -6.8, .2, 6)
def mirv(k):                                                          # the bus with its many warheads: a wide blunt fairing in two halves
    m = lack(k, 0x59645a); r = 2.4; rumpf(k, r, m, -17.4, 10, 5, .95); leib(k, [(5, r, 0, r), (7, 3.5, 0, 3.5), (13, 3.5, 0, 3.5), (16.4, 2.9, 0, 2.9), (18.8, 1.7, 0, 1.7), (20, .5, 0, .5)], lack(k, 0xd4d6d0), 30)
    strich(k, [(6, 0), (19.6, 0)], .2, dunkel(k), 1); ring(k, 9, 11.6, 3.5, ich(k)); warn(k, 7.4, 3.5); naht(k, r, 1, -7); ring(k, -7.6, -6.2, r, stoff(k, SCHWARZ)); ring(k, 1.4, 3.8, r, ich(k)); kreuz(k, r, -12.4, 4.8, 2.8, lack(k, 0x3c443d), 2.4, .5, .2); [duese(k, -19.8, 1.05, 2.6, y=s * 1.15) for s in (-1, 1)]; kanal(k, -13, 4, r, stoff(k, 0x434c44)); schrift(k, -4.6, .2, 5)
def kopf(k):                                                          # one warhead: a scorched cone with a glowing tip
    m = stoff(k, 0x3a3a3c, rough=.75, var=.25, schmutz=.55, streif=.55, platten=(5, 3), fuge=.3); leib(k, [(-16, 5.6, 0, 5.6), (-15, 6.4, 0, 6.4), (-11, 6.1, 0, 6.1), (12, 1.8, 0, 1.8), (17, .9, 0, .9), (18.4, .1, 0, .1)], m, 36); leib(k, [(11.6, 1.95, 0, 1.95), (17, .98, 0, .98), (18.6, .1, 0, .1)], stoff(k, 0xff7a30, emit=2.4, schmutz=0), 24)
    leib(k, [(-9.4, 5.86, 0, 5.86), (-6, 5.24, 0, 5.24)], ich(k), 36); leib(k, [(-16.2, 4.4, 0, 4.4), (-15.7, 4.8, 0, 4.8)], stoff(k, 0x15161a), 30)
def streu(k):                                                         # cluster bomb: its shell opens in four long petals, the bomblets inside
    m = lack(k, SAND); r = 2.7; rumpf(k, r, m, -17, 19.4, 8, .9, 0); naht(k, r, 11.2, -9); [strich(k, [(-9, y), (11, y)], .2, dunkel(k), 1) for y in (-1.5, 1.5)]; [strich(k, [(x, -2.4), (x, 2.4)], .16, dunkel(k), 1) for x in (-5, -1, 3, 7)]
    ring(k, 11.4, 13.6, r - .1, ich(k)); warn(k, 10, r); spitze(k, 14.6, 19.5, r * .82, stoff(k, 0x454b50)); kreuz(k, r, -10, 6.6, 4.2, lack(k, 0x7c7050), 2.6, .6, .2); duese(k, -19.4, r * .72, 2.8); ring(k, -8.4, -6, r, ich(k)); schrift(k, -4.4, .2, 5)
def bomblet(k): leib(k, [(-8, 4, 0, 4), (6, 4, 0, 4), (10, 2.6, 0, 2.6), (11.4, .3, 0, .3)], stoff(k, 0xb98a32, rough=.45, schmutz=.3), 20); [k.box(-17, s * 5 - 1.2, 9, 2.4, -.3, .3, stoff(k, 0xc9b98d, rough=.9), 0) for s in (-1, 1)]; ring(k, -3, 1, 4, ich(k))
def bunker(k):                                                        # bunker buster: a long hard steel body, small wings, a guided tail
    m = stoff(k, 0x565d63, rough=.32, metal=.65, var=.1, schmutz=.25, platten=(9, 3), fuge=.3, streif=.35); r = 1.95; rumpf(k, r, m, -15, 20, 8); spitze(k, 14.6, 20.1, r * .88, stoff(k, 0x8f979d, rough=.22, metal=.9, var=.05)); leib(k, [(-19, r * .8, 0, r * .8), (-16.4, r + .45, 0, r + .45), (-8, r + .45, 0, r + .45), (-6.6, r, 0, r)], lack(k, OLIV), 26)
    fluegel(k, [(r * .8, 1.6, -3.4, 0, .25), (6, -3.6, -5.8, 0, .1)], lack(k, 0x6d757b)); kreuz(k, r + .4, -13, 5.2, 3.6, lack(k, 0x4c5638), 2, .62, .2); ring(k, 3.4, 6.4, r, ich(k)); warn(k, 8, r); warn(k, 9.2, r); duese(k, -20.4, r * .72, 2); schrift(k, -4.6, .1, 6)
def thermo(k):                                                        # thermobaric: a fat tank of fuel with red bands
    m = lack(k, 0x6b7450, platten=(6.4, 3)); r = 3.5; rumpf(k, r, m, -15.4, 18.6, 7, .8, 1); naht(k, r, 9, 2, -6); [ring(k, x, x + 1.1, r, stoff(k, 0xa92a1b, rough=.5, schmutz=.25)) for x in (10, 6.8)]; ring(k, 2.6, 5.4, r, ich(k)); kreuz(k, r, -9, 6.8, 3.4, lack(k, 0x4d5638), 2.4, .66, .26); k.rohr([(18, 0, 0), (21, 0, 0)], .32, stoff(k, STAHL, metal=.7)); duese(k, -18.6, r * .6, 3); [kasten(k, x, 0, 1.4, .9, r, r + .6, stoff(k, 0x3a4046), .1) for x in (-1, -4)]; schrift(k, -.6, 1.2, 5); kanal(k, -6, 8, r, stoff(k, 0x4c553a))
def bombe(k):                                                         # dropped from a bomber: a drop with a box tail
    m = stoff(k, 0x4e5836, rough=.55, var=.12, schmutz=.35, platten=(8, 4), fuge=.3); leib(k, [(-12, 1.4, 0, 1.4), (-4, 4.4, 0, 4.4), (6, 5, 0, 5), (13, 3.6, 0, 3.6), (17, 1.4, 0, 1.4), (18, .2, 0, .2)], m, 26); kreuz(k, 1.2, -9, 9, 4.6, stoff(k, 0x3f472c, rough=.6), .8, .95, .25); leib(k, [(-18.6, 5, 0, 5), (-14.6, 5.2, 0, 5.2)], stoff(k, 0x3f472c, rough=.6), 4); leib(k, [(9, 4.85, 0, 4.85), (11, 4.35, 0, 4.35)], stoff(k, 0xd2a024), 26); ring(k, -1, 2.6, 5, ich(k), -.05)
def luft(k):                                                          # air to air: a thin needle, wings in the middle
    m = lack(k, WEISS); r = 1.15; rumpf(k, r, m, -18.6, 20, 7); spitze(k, 15, 20.1, r * .86, stoff(k, 0x39424a, rough=.2, metal=.4)); kreuz(k, r, 2.6, 6, 3.4, lack(k, 0xc3c8ca), 4.4, .22, .14); kreuz(k, r, -13.4, 4.6, 3.2, lack(k, 0xc3c8ca), 2, .55, .14); ring(k, 5.4, 9, r, ich(k)); warn(k, 10.4, r); warn(k, -8, r, 0x8a4a24); naht(k, r, 12.6, -11); duese(k, -20, r * .8, 1.6)
def abfang(k, r, f, art):                                             # interceptors: 0 short range, 1 long range (a fat booster), 2 against ballistic missiles
    m = lack(k, f)
    if art == 0: rumpf(k, r, m, -18.6, 20, 7.6); kreuz(k, r, 4, 9.6, 2.8, lack(k, tone(f, -.12)), 2.2, .68, .15); kreuz(k, r, -12.6, 5, 4, lack(k, tone(f, -.2)), 1.8, .6, .16)
    if art == 1: rumpf(k, r, m, -6, 20, 8); rumpf(k, r + .75, lack(k, 0x9aa28a), -18.6, -4.6, 1.8, .95, 1); kreuz(k, r + .7, -11.6, 6, 4.2, lack(k, 0x6a735c), 2.8, .55, .2); kreuz(k, r, -1, 3.6, 2, lack(k, tone(f, -.2)), 1.4, .5, .14); naht(k, r + .75, -12)
    if art == 2: rumpf(k, r + .55, lack(k, 0xb9b28e), -18.6, 1, 1.6, .95, 1); rumpf(k, r, lack(k, 0x3c4247), -.6, 9, 1.5, 1, 1); leib(k, [(7, r * .9, 0, r * .9), (12, r * .62, 0, r * .62), (18.6, .4, 0, .4), (20, .05, 0, .05)], lack(k, WEISS), 24); kreuz(k, r + .5, -14.6, 3.6, 1.6, lack(k, 0x5d5a48), 1.6, .5, .16); ring(k, -8, -4.4, r + .55, ich(k)); warn(k, -2.6, r + .55)
    if art < 2: spitze(k, 14.4, 20.1, r * .86, stoff(k, 0x2d3439, rough=.4)); ring(k, 6.8, 10.6, r, ich(k)); warn(k, 12, r)
    duese(k, -20.2, r * .85, 2); schrift(k, -2, .05, 4, 4)
def schiffs(k):                                                       # against ships: wings and an intake below, a booster behind
    m = lack(k, 0xb9c2c8); r = 2.4; rumpf(k, r, m, -11.6, 19.6, 6, .95, 1); spitze(k, 14.4, 19.7, r * .95, stoff(k, 0x4a545c, rough=.45), 1); rumpf(k, r - .3, lack(k, 0x7e878d), -18.6, -10.4, 1.4, .95, 1); kreuz(k, r, 3.6, 7, 4.6, lack(k, 0x9aa4aa), 4.4, .32, .2); kreuz(k, r - .3, -13, 4.6, 3.4, lack(k, 0x6c757b), 2, .55, .2); ring(k, 6.4, 10, r, ich(k)); warn(k, 11.6, r, 0xb8321f, .5); naht(k, r, 5, -6); duese(k, -20.2, 1.6, 2); schrift(k, -4, .1, 5)
def gleit(k):                                                         # a guided bomb from afar: a square body, long narrow wings
    m = lack(k, 0x7c868d); block(k, -15, 15.6, 2.3, -2, 2, m, 3.4, 1.2, .5); leib(k, [(13, 1.7, 0, 1.7), (17, 1.1, 0, 1.1), (19.6, .2, 0, .2)], stoff(k, 0x3b444b, rough=.4), 20); fluegel(k, [(1.8, 4, .4, 2, .3), (15, -4.4, -6.8, 2, .12)], lack(k, 0x8f999f, platten=(2.6, 4))); [marke(k, [(-1.7, s * 10), (-4, s * 14.8), (-6, s * 14.8), (-3.6, s * 10)], ich(k), 1) for s in (-1, 1)]; kreuz(k, 1.6, -10.6, 4.4, 3.4, lack(k, 0x626b71), 2.2, .55, .2); marke(k, [(6, -2.2), (9, -2.2), (9, 2.2), (6, 2.2)], ich(k), 1); warn(k, 0, 0) if False else None; duese(k, -17.4, 1.3, 2.4)
def praezis(k):                                                       # a guided bomb: olive body, strakes, grey tail kit
    m = lack(k, OLIV); leib(k, [(-11, 3, 0, 3), (-4, 3.7, 0, 3.7), (8, 3.7, 0, 3.7), (14, 2.7, 0, 2.7), (18.6, 1, 0, 1), (19.4, .1, 0, .1)], m, 26); leib(k, [(-19, 2.2, 0, 2.2), (-11, 3.1, 0, 3.1), (-9.6, 3.3, 0, 3.3)], lack(k, 0x757e84), 26); kreuz(k, 2.4, -13, 6, 4.4, lack(k, 0x666f75), 1.4, .7, .26); fluegel(k, [(3, 5, -7, 0, .25), (5, 3.4, -7, 0, .12)], lack(k, 0x757e84)); ring(k, 1, 4.4, 3.7, ich(k), .08); leib(k, [(8.6, 3.72, 0, 3.72), (9.6, 3.6, 0, 3.6)], stoff(k, 0xd2a024), 26)
def torpedo(k):
    m = stoff(k, 0x27313a, rough=.35, metal=.3, var=.1, schmutz=.25, platten=(7, 3), fuge=.35); r = 2.1; rumpf(k, r, m, -15.4, 19.4, 3.4, .55, 1); spitze(k, 15.4, 19.5, r * .95, stoff(k, 0x8c2a1e, rough=.5), 1); ring(k, 7, 10.4, r, ich(k)); naht(k, r, 12, 1, -8); kreuz(k, r * .6, -12.4, 4.4, 2.6, stoff(k, 0x59636b, metal=.4), 1.4, .7, .25, 0); [k.bei(-17.6 - i, 0, 0, lambda: [k.box(-.3, -2.1, .6, 4.2, -.15 + s, .15 + s, stoff(k, 0xb08a4a, metal=.8, rough=.3), .05) for s in (-.8, .8)]) for i in (0, 1.4)]; zyl(k, -17, 0, .5, -.5, .5, m)
def granate(k): leib(k, [(-14, 3.2, 0, 3.2), (-12, 4, 0, 4), (2, 4.1, 0, 4.1), (10, 3, 0, 3), (16.6, 1, 0, 1), (18, .1, 0, .1)], stoff(k, 0x8a7440, rough=.35, metal=.6, schmutz=.2), 24); leib(k, [(-9.6, 4.25, 0, 4.25), (-7.8, 4.25, 0, 4.25)], stoff(k, 0xb5703a, metal=.8, rough=.3), 24); leib(k, [(-15.2, 2.6, 0, 2.6), (-13.8, 3, 0, 3)], stoff(k, 0xffb050, emit=3, schmutz=0), 20)

ART = dict(marsch=marsch, slbm=lambda k: marsch(k, 2.1, 0x5c666d, 10.6, True), srbm=srbm, atom=icbm, wasserstoff=wasserstoff, mirv=mirv, kopf=kopf, streu=streu, bomblet=bomblet, bunker=bunker, thermo=thermo, bombe=bombe, luft=luft,
           sam0=lambda k: abfang(k, 1.5, WEISS, 0), sam1=lambda k: abfang(k, 1.7, 0xdfe2df, 1), sam2=lambda k: abfang(k, 1.8, WEISS, 2), schiffs=schiffs, gleit=gleit, praezis=praezis, torpedo=torpedo, granate=granate)
EINHEITEN = {'waffe-' + n: dict(fn=f, l=40, flug=True, bild=28) for n, f in ART.items()}
