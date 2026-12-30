"""Works: tanks, chimneys, cooling towers, columns, pipes, containers, cranes, and `sonder`: what the raw shapes of the
painter mean (told by the first words of their colour function in src/06o_orte.js, or by their numbers)."""
import math, random, numpy as np
from kern import teil, OWN, TEILE
from teile import _stoff as st
from teile.boden import boden, P4, kreis, glatt, rgb, RES
from teile.dach import saegedach, klima, lueftung, blechbahn, wand, tor, satteldach, flat
TAU = 6.2831853
def gelaender(k, x, y, r, z, m, n=16, h=1.1):      # a railing round a platform
    for q in (.55, 1): k.rohr([(x + r * math.cos(i * TAU / n), y + r * math.sin(i * TAU / n), z + h * q) for i in range(n)], .06, m, True)
    for i in range(0, n, 2): a = i * TAU / n; k.rohr([(x + r * math.cos(a), y + r * math.sin(a), z), (x + r * math.cos(a), y + r * math.sin(a), z + h)], .06, m)
@teil('tank')
def tank(k, x, y, r, z, c):
    e = st.echt(c); q = round(r * 4) / 4
    def bau():
        m = st.blech(k, e, 'x', .38, .42, .15, 'tankblech'); s, g = st.stahl(k), st.gelb(k); H = z; n = 56 if r > 8 else 40
        k.dreh(0, 0, [(q + .5, 0), (q + .5, .35), (q, .4)], st.beton(k), n, False)
        if r > 8:                    # a great tank: the roof floats a little below the rim
            k.dreh(0, 0, [(q, 0), (q, H), (q - .35, H), (q - .35, H - 1.3)], m, n, False); k.dreh(0, 0, [(q - .35, H - 1.3), (q - 1.6, H - 1.1), (q - 1.9, H - 1.5), (.6, H - 1.3), (.01, H - 1.25)], m, n, False)
            for i in range(12): a = i * TAU / 12; k.rohr([(math.cos(a) * 1.5, math.sin(a) * 1.5, H - 1.28), (math.cos(a) * (q - 2), math.sin(a) * (q - 2), H - 1.42)], .09, m)
            k.dreh(0, 0, [(1.3, H - 1.4), (1.3, H - .7), (.1, H - .6)], s, 20); k.rohr([(q - .2, 0, H + .2), (q * .3, .4, H - 1)], .3, s); gelaender(k, 0, 0, q + .05, H, g, 28)
        else:
            k.dreh(0, 0, [(q, 0), (q, H), (q * .96, H + .3), (q * .5, H + q * .17), (.3, H + q * .22)], m, n); k.dreh(0, 0, [(q + .1, H * .97), (q + .14, H + .06), (q * .95, H + .34)], s, n, False)
            for i in range(8 if r > 3 else 6): a = i * TAU / (8 if r > 3 else 6); k.rohr([(math.cos(a) * q * .95, math.sin(a) * q * .95, H + .32), (math.cos(a) * q * .5, math.sin(a) * q * .5, H + q * .175), (math.cos(a) * .5, math.sin(a) * .5, H + q * .215)], .07, m)
            k.dreh(0, 0, [(.7, H + q * .16), (.7, H + q * .3), (.5, H + q * .36)], s, 16); k.box(q * .1, -.35, q * .86, .7, H + q * .22, H + q * .26, k.mat('laufsteg', 0x6a6d70, metal=.4, rough=.6), 0)
            if r > 3.4: gelaender(k, 0, 0, q * .97, H + .3, g, 24)
            k.dreh(-q * .45, q * .3, [(.45, H), (.45, H + q * .22), (.35, H + q * .25)], st.dunkel(k), 14)
        t = [(q + .55) * v for v in (1,)][0]; a0 = 2.4                                     # the stair winds round the shell
        for i in range(18): a = a0 + i * .085; k.bei(math.cos(a) * t, math.sin(a) * t, a, lambda: k.box(-.55, -.24, 1.1, .4, H * i / 18, H * i / 18 + .15, s, 0))
        k.rohr([(math.cos(a0 + i * .085) * (t + .5), math.sin(a0 + i * .085) * (t + .5), H * i / 18 + 1.1) for i in range(18)], .06, g)
        k.rohr([(q * .7, q * .7, .7), (q * .7 + 1.6, q * .7 + 1.6, .7), (q * .7 + 1.6, q * .7 + 1.6, .1)], .28, s)
    st.vorlage(k, ('tank', q, round(z), c), x, y, bau); b = boden(k); b.fuss(kreis(x, y, r + .4, 20), z)
@teil('chimney')
def chimney(k, x, y, r, z, c):
    boden(k).fuss(kreis(x, y, r + .4, 16), z)
    if c == 0xd84a34:                # a flare: a thin stack in a lattice, its burner black
        s = st.stahl(k); w = st.lack(k, 0xa83222); k.dreh(x, y, [(r * .4, 0), (r * .38, z), (r * .62, z + .3), (r * .55, z + 1.6), (r * .35, z + 1.6), (r * .3, z)], st.dunkel(k), 18, False)
        for i in range(3):
            a = i * TAU / 3 + .5; b = a + TAU / 3; f = lambda q, t: (x + math.cos(q) * r * (1.25 - .75 * t), y + math.sin(q) * r * (1.25 - .75 * t), z * .92 * t); k.rohr([f(a, 0), f(a, 1)], .16, w)
            for j in range(8): k.rohr([f(a, j / 8), f(b, (j + 1) / 8)], .07, w if j % 2 else s)
        return
    hell = c in (0xd8d6cf, 0xf4f3ec); q = round(r * 4) / 4
    def bau():
        m = st.beton(k, 0xa09c91, 'kamin') if hell else k.mat('ziegel', 0x84503e, rough=.95, var=.22, scale=.9, dirt=0x2e2824, dirtk=.6, bump=.6, bscale=2.4); rot = k.mat('kaminrot', 0xa2331f, rough=.6, var=.15, dirt=0x2a211d, dirtk=.5); we = k.mat('kaminweiss', 0xbfbdb3, rough=.6, var=.12, dirt=0x3a3029, dirtk=.5); s = st.stahl(k)
        k.dreh(0, 0, [(q * 1.35, 0), (q * 1.35, 1), (q * 1.15, 1.1)], st.beton(k), 32, False); f = lambda t: q * (1.12 - .22 * t); k.dreh(0, 0, [(f(0), 0), (f(1), z - .6)], m, 40, False)
        for i, a in enumerate((.72, .8, .88)): k.dreh(0, 0, [(f(a) + .05, z * a), (f(a + .08) + .05, z * (a + .08))], rot if i % 2 == 0 else we, 40, False)
        o = q * .9; k.dreh(0, 0, [(o + .08, z - 1.2), (o + .28, z - .9), (o + .28, z), (o - .45, z), (o - .55, z - 7)], rot if not hell else we, 40, False); k.dreh(0, 0, [(o - .5, z - 5), (.01, z - 5)], k.mat('russ', 0x0b0a0a, rough=1, dirtk=0), 24)
        k.dreh(0, 0, [(o - .1, z + .02), (o - .42, z + .03)], k.mat('russrand', 0x1c1816, rough=1, dirtk=0), 40, False)
        for h in (z * .68,): k.dreh(0, 0, [(f(.7), h), (f(.7) + 1.1, h + .1), (f(.7) + 1.1, h + .22), (f(.7), h + .25)], s, 28, False); gelaender(k, 0, 0, f(.7) + 1.05, h + .2, st.gelb(k), 20)
        k.box(-f(.4) - .55, -.3, .5, .6, 1, z - .4, s, 0)
    st.vorlage(k, ('kamin', q, round(z), hell), x, y, bau)
def kuehlturm(k, x, y, r):
    f = r / 12.5; boden(k).fuss(kreis(x, y, r, 28), 22); t = st.beton(k, 0xa39f94, 'turm'); R = random.Random(int(x) + 5)
    k.dreh(x, y, [(12.8 * f, 1.8), (11 * f, 8), (9.9 * f, 15), (9.8 * f, 19), (10.5 * f, 23.4), (9.8 * f, 23.4), (9.1 * f, 18), (9.2 * f, 14), (9.8 * f, 7)], t, 72, False)
    for i in range(36): a = i * TAU / 36; k.rohr([(x + 13.2 * f * math.cos(a), y + 13.2 * f * math.sin(a), 0), (x + 12.7 * f * math.cos(a + .08), y + 12.7 * f * math.sin(a + .08), 2)], .18, t)
    for h in (10.3, 9.95): pass
    k.dreh(x, y, [(9.8 * f, 8.2), (.1, 8.4)], k.mat('nass', 0x2c383b, rough=.3, var=.3, scale=.8), 48); s = st.stahl(k)
    for i in range(12): a = i * TAU / 12; k.rohr([(x, y, 9.6), (x + 9.3 * f * math.cos(a), y + 9.3 * f * math.sin(a), 9.2)], .2, s)
    for q in (3.2, 6.2): k.rohr([(x + q * f * math.cos(i * TAU / 32), y + q * f * math.sin(i * TAU / 32), 9.4) for i in range(32)], .13, s, True)
    k.dreh(x, y, [(1.3, 9), (1.3, 10.2), (.2, 10.6)], s, 20); k.dreh(x, y, [(10.55 * f, 22.9), (10.75 * f, 23), (10.75 * f, 23.5), (10.5 * f, 23.5)], k.mat('turmrand', 0x8a867c, rough=.9), 72, False)
    for i in range(24): a = i * TAU / 24; k.rohr([(x + 10.15 * f * math.cos(a), y + 10.15 * f * math.sin(a), 23.4), (x + 10.15 * f * math.cos(a), y + 10.15 * f * math.sin(a), 24.3)], .06, s)
    k.rohr([(x + 10.15 * f * math.cos(i * TAU / 40), y + 10.15 * f * math.sin(i * TAU / 40), 24.3) for i in range(40)], .07, st.gelb(k), True)
    b = boden(k); b.flaeche(kreis(x, y, r + 1.6), 0x9fa4a6, 'beton', 99)
@teil('cone')
def cone(k, x, y, r, z, c):          # a grain silo: ribbed steel, a cone of sheet with its seams, the hatch on top
    e = st.echt(c); q = round(r * 4) / 4
    def bau():
        m = st.blech(k, e, 'y', .3, .4, .5 if c < OWN else .3, 'silo'); s = st.stahl(k); H = z; p = []
        for i in range(12): p += [(q, H * i / 12), (q + .12, H * (i + .5) / 12)]
        k.dreh(0, 0, p + [(q, H), (q + .25, H + .05)], m, 36, False); T = H + q * .55; n = 28
        for i in range(n): a, b_ = i * TAU / n, (i + 1) * TAU / n; k.mesh('kegel', [((q + .25) * math.cos(a), (q + .25) * math.sin(a), H), ((q + .25) * math.cos(b_), (q + .25) * math.sin(b_), H), (.7 * math.cos(b_), .7 * math.sin(b_), T), (.7 * math.cos(a), .7 * math.sin(a), T)], [(0, 1, 2, 3)], m) if 0 else None
        v = [(R_ * math.cos(i * TAU / (2 * n)), R_ * math.sin(i * TAU / (2 * n)), h + (.14 if i % 2 else 0)) for R_, h in ((q + .25, H), (.75, T)) for i in range(2 * n)]; k.mesh('kegel', v, [(i, (i + 1) % (2 * n), 2 * n + (i + 1) % (2 * n), 2 * n + i) for i in range(2 * n)], m)
        k.dreh(0, 0, [(.95, T - .1), (.95, T + .6), (.6, T + .9)], s, 18); k.rohr([(q + .3, 0, 0), (q + .3, 0, H), (.9, 0, T + .4)], .13, s); gelaender(k, 0, 0, q + .1, H, st.gelb(k), 20, .9)
        k.box(q * .35, -.6, 1.1, 1.2, H + q * .3, H + q * .42, s, .05)
    st.vorlage(k, ('cone', q, round(z), c), x, y, bau); boden(k).fuss(kreis(x, y, r, 20), z + 3)
@teil('dome')
def dome(k, x, y, r, z, c):
    e = st.echt(c); weiss = c in (0xf2f3f2, 0xf4f5f4, 0xf4f3ec, 0xd4dae0); z0 = boden(k).unter(kreis(x, y, r * .8, 16))[1]; z0 = z0 if z0 < z else 0
    if weiss:                        # a radome: panels of a geodesic ball, their seams a little darker
        def bau():
            import bmesh, bpy
            m = k.mat('radom', 0xb9bbb6, rough=.5, var=.08, scale=.2, dirt=0x777264, dirtk=.4); s = k.mat('radomnaht', 0x84877f, rough=.7); q = round(r * 4) / 4
            for mat, sub, dr in ((m, 2, 0),):
                bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=q); [bm.faces.remove(f) for f in list(bm.faces) if f.calc_center_median().z < -q * .35]; me = bpy.data.meshes.new('radom'); bm.to_mesh(me); bm.free(); me.materials.append(mat); [setattr(p, 'use_smooth', True) for p in me.polygons]; k.setze(me)
            bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2 if q > 3 else 1, radius=q * 1.004)
            for g in bm.edges:
                a, b_ = g.verts[0].co, g.verts[1].co
                if a.z > -.1 and b_.z > -.1: p = [a.lerp(b_, t / 4).normalized() * q * 1.002 for t in range(5)]; k.rohr([tuple(v) for v in p], .07, s)
            bm.free(); k.dreh(0, 0, [(.3, q), (.3, q + .7), (.05, q + .9)], st.stahl(k), 10)
        q = round(r * 4) / 4; k.dreh(x, y, [(r * .98, z0), (r * .98, z + r * .3), (r * .8, z + r * .32)], st.beton(k), 40); k.dreh(x, y, [(r * 1.06, z + r * .2), (r * 1.06, z + r * .3), (r * .8, z + r * .34)], st.stahl(k), 40, False); st.vorlage(k, ('radom', q), x, y, bau, 0, 1, z + r * .42)
    else:
        m = st.blech(k, e, 'x', .25, .35, .2, 'kugel') if c != 0x2f9c97 else k.mat('kupfer', 0x3f7f72, rough=.5, metal=.3); k.dreh(x, y, [(r, z0), (r, z)] + [(r * math.cos(a / 10 * 1.5708), z + r * .8 * math.sin(a / 10 * 1.5708)) for a in range(1, 10)] + [(.05, z + r * .8)], m, 44)
        for i in range(8): a = i * TAU / 8; k.rohr([(x + r * 1.005 * math.cos(q / 8 * 1.5) * math.cos(a), y + r * 1.005 * math.cos(q / 8 * 1.5) * math.sin(a), z + r * .806 * math.sin(q / 8 * 1.5)) for q in range(9)], .08, m)
        k.dreh(x, y, [(r + .06, z - .3), (r + .2, z), (r + .06, z + .3)], st.stahl(k), 40, False); k.dreh(x, y, [(.6, z + r * .78), (.6, z + r * .8 + .8), (.4, z + r * .8 + .9)], st.stahl(k), 14)
    boden(k).fuss(kreis(x, y, r, 20), z + r * .8)
def container(k, x, y, z, c, ang=0):  # 7.2 × 3 with ribs in the roof and doors
    e = st.echt(c) if c not in CONT else CONT[c]
    def bau():
        m = st.blech(k, e, 'y', .5, .55, .2, 'container'); d = st.blech(k, st.hell(e, -.25), 'y', .4, .6, .2, 'containerd'); k.box(-3.6, -1.5, 7.2, 3, .05, 2.62, d, 0)
        blechbahn(k, (-3.35, -1.32, 2.64), (3.35, -1.32, 2.64), (3.35, 1.32, 2.64), (-3.35, 1.32, 2.64), m, .56, .12)
        for s in (-1, 1): k.box(-3.62, s * 1.41 - .11, 7.24, .22, 2.5, 2.84, m, .03); k.box(s * 3.5 - .12, -1.5, .24, 3, 2.5, 2.84, m, .03)
        for sx in (-1, 1):
            for sy in (-1, 1): k.box(sx * 3.45 - .19, sy * 1.36 - .16, .38, .32, 0, 2.9, d, 0)
    st.vorlage(k, ('cont', c), x, y, bau, ang, 1, z)
CONT = {0x3e6fc4: 0x24508c, 0x4f9a45: 0x33683c, 0xc94b36: 0x9b3325, 0xd99a35: 0xb97620, 0x8c93a3: 0x7d8488}
@teil('boxes')
def boxes(k, x, y, nx, ny, seed=0, cols=None, z=None):
    C = cols or [0x3e6fc4, 0x4f9a45, 0xc94b36, 0xd99a35, 0x8c93a3, OWN + 128]; R = random.Random((seed or 0) * 7 + 5); b = boden(k)
    for j in range(ny):
        for i in range(nx):
            n = R.choice((1, 1, 2, 2, 3)); X, Y = x + i * 8 + 3.6 + R.uniform(-.12, .12), y + j * 4 + 1.65; b.fuss(P4(X - 3.6, Y - 1.5, 7.2, 3), n * 2.9)
            for q in range(n): container(k, X, Y, (z or 0) + q * 2.9, R.choice(C), R.choice((0, math.pi)))
def mast(k, x, y, h, rot=False):      # a lattice mast, three legs; rot: red and white
    s, r, w = st.stahl(k), st.lack(k, 0xa83222), st.hellgrau(k); a0 = .52; n = max(4, round(h / 2)); q0, q1 = min(1.1, .35 + h * .035), .22; f = lambda i, t: (x + math.cos(a0 + i * TAU / 3) * (q0 + (q1 - q0) * t), y + math.sin(a0 + i * TAU / 3) * (q0 + (q1 - q0) * t), h * t)
    for j in range(n):
        m = (r if j % 2 else w) if rot else s
        for i in range(3): k.rohr([f(i, j / n), f(i, (j + 1) / n)], .1, m); k.rohr([f(i, j / n), f(i + 1, (j + 1) / n)], .06, m); k.rohr([f(i, j / n), f(i + 1, j / n)], .06, m)
    k.rohr([(x, y, h), (x, y, h * 1.12)], .08, s); k.dreh(x, y, [(.25, h * 1.12), (.25, h * 1.12 + .4)], k.mat('rotlicht', 0xff4030, emit=2), 10); k.box(x - .9, y - .9, 1.8, 1.8, 0, .5, st.beton(k), .08); boden(k).fuss(P4(x - .8, y - .8, 1.6, 1.6), h)
def haufen(k, x, y, r, c, h=None):    # a heap of bulk goods
    h = h or r * .72; R = random.Random(int(x * 3 + y * 5)); m = k.mat('haufen', st.echt(c), rough=1, var=.38, scale=1.2, dirtk=.25, bump=1, bscale=2.2); nr, na = 8, 26; w = [R.uniform(.86, 1.1) for _ in range(na)]; w = [(w[i - 1] + w[i] + w[(i + 1) % na]) / 3 for i in range(na)]; px, py = R.uniform(-.2, .2) * r, R.uniform(-.2, .2) * r
    v = [(x + px, y + py, h)] + [(x + px * (1 - q / nr) + math.cos(i * TAU / na) * r * w[i] * q / nr, y + py * (1 - q / nr) + math.sin(i * TAU / na) * r * w[i] * q / nr, max(0, h * (1 - (q / nr) ** .92) * (.9 + .2 * R.random()))) for q in range(1, nr + 1) for i in range(na)]
    k.mesh('haufen', v, [(0, 1 + i, 1 + (i + 1) % na) for i in range(na)] + [(1 + q * na + i, 1 + q * na + (i + 1) % na, 1 + (q + 1) * na + (i + 1) % na, 1 + (q + 1) * na + i) for q in range(nr - 1) for i in range(na)], m, smooth=True)
    boden(k).fuss(kreis(x, y, r, 16), h * .5); boden(k).flaeche(kreis(x, y, r * 1.3), c, 'erde')
def kolonne(k, x, y, r, z, c):        # a column of a refinery: platforms, pipes down its side
    e = st.echt(c); q = round(r * 4) / 4
    def bau():
        m = st.blech(k, e, 'x', .35, .35, .5 if c < OWN else .25, 'kolonne'); s, g = st.stahl(k), st.gelb(k); k.dreh(0, 0, [(q + 1, 0), (q + 1, .8), (q + .2, 1)], st.beton(k), 32, False); k.dreh(0, 0, [(q, 0), (q, z), (q * .86, z + q * .3), (q * .5, z + q * .52), (.05, z + q * .58)], m, 40)
        for i, h in enumerate((.42, .68, .93)): a = i * 2.1; k.dreh(0, 0, [(q, z * h), (q + 1.25, z * h), (q + 1.25, z * h + .15), (q, z * h + .15)], k.mat('laufsteg', 0x6a6d70, metal=.4, rough=.6), 32, False); gelaender(k, 0, 0, q + 1.2, z * h + .1, g, 24)
        k.rohr([(q * .3, 0, z + q * .5), (q * .3, 0, z + q * .5 + 1), (q + .7, 0, z + q * .5 + 1), (q + .7, 0, 2), (q + 2.6, 0, 2)], .42, s); k.rohr([(-q - .5, -.4, 1), (-q - .5, -.4, z * .9), (-q * .8, -.3, z * .92)], .28, st.rostig(k)); k.dreh(0, 0, [(.55, z + q * .5), (.55, z + q * .8)], s, 12)
    st.vorlage(k, ('kol', q, round(z), c), x, y, bau); boden(k).fuss(kreis(x, y, r + 1, 16), z)
@teil('pipes')
def pipes(k, x0, y0, x1, y1, n):
    from teile._grund import leitung
    v = abs(x1 - x0) < abs(y1 - y0)
    for i in range(n): o = (i - (n - 1) / 2) * 1.8; leitung(k, x0 + (o if v else 0), y0 + (0 if v else o), x1 + (o if v else 0), y1 + (0 if v else o), 1.4, [0xd9dee4, 0xecbb3c, 0x9aa6b4, 0x84483a][i % 4], None, 6)
@teil('crane')
def crane(k, x, y, l):                # a gantry crane on the quay: four legs on rails, the boom over the water, the driver's cab
    g = st.lack(k, 0xc98f12); d = st.dunkel(k); s = st.stahl(k); w = st.hellgrau(k); b = boden(k); H = 17; b.fuss(P4(x - 5, y - 5, 10, 10), 4)
    for sy in (-4.6, 4.6): b.flaeche(P4(x - 9, y + sy - .25, 18, .5), 0x67748a, 'farbe', alt=.2)
    for sx in (-4.2, 4.2):
        for sy in (-4.6, 4.6): k.rohr([(x + sx, y + sy, 1), (x + sx * .72, y + sy, H)], .42, g); k.box(x + sx - 1.1, y + sy - .5, 2.2, 1, .1, 1.2, d, .1)
        k.rohr([(x + sx * .95, y - 4.6, 4), (x + sx * .95, y + 4.6, 4)], .3, g); k.rohr([(x + sx * .8, y - 4.6, 13), (x + sx * .9, y + 4.6, 6)], .2, g)
    y0, y1 = y - l * .42, y + l * .58
    for sx in (-1.5, 1.5):
        k.box(x + sx - .28, y0, .56, y1 - y0, H, H + 1.1, g, .06)
    n = int((y1 - y0) / 2.4)
    for i in range(n): Y = y0 + (y1 - y0) * i / n; Y2 = y0 + (y1 - y0) * (i + 1) / n; k.rohr([(x - 1.5, Y, H + .8), (x + 1.5, Y2, H + .8)], .13, g if i % 2 else s); k.box(x - 1.5, Y - .12, 3, .24, H + .3, H + .6, g, 0)
    k.box(x - 2.7, y - 4.8, 5.4, .7, H - .6, H + .5, g, .05); k.box(x - 2.7, y + 4.2, 5.4, .7, H - .6, H + .5, g, .05); k.box(x - 2.3, y0 + .6, 4.6, 5, H + 1, H + 3.6, w, .2); k.box(x - 1.9, y0 + 1.2, 3.8, 1.2, H + 3.6, H + 3.8, d, .05)
    k.box(x + 1.9, y + 1.5, 2, 2.6, H - 2.2, H + .2, w, .15); k.box(x + 2.05, y + 3.2, 1.7, .95, H - 1.4, H + .25, st.glas(k), .05); T = (x, y, H + 9)
    for sx in (-1.5, 1.5): k.rohr([(x + sx, y - 4, H), T], .24, g); k.rohr([(x + sx, y + 4, H), T], .24, g); k.rohr([T, (x + sx, y1 - 3, H + 1)], .1, s); k.rohr([T, (x + sx, y0 + 3, H + 1.2)], .1, s)
def fels(k, x, y, s, z):
    def bau():
        import bmesh, bpy
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); R = random.Random(len(k.protos))
        for v in bm.verts: v.co *= R.uniform(.72, 1.12)
        me = bpy.data.meshes.new('fels'); bm.to_mesh(me); bm.free(); me.materials.append(k.mat('fels', 0x7c7a74, rough=.95, var=.35, scale=.6, bump=.8, bscale=1.6, dirt=0x3f463a, dirtk=.5)); k.setze(me)
    st.vorlage(k, 'fels%d' % k.R.randrange(5), x, y, bau, k.R.uniform(0, 6), s * k.R.uniform(.55, .85), z * k.R.uniform(.1, .4))
def solar(k, x, y, w, h, z):
    m = k.mat('solar', 0x14264a, rough=.16, metal=.5, var=.18, scale=.8, dirt=0x5a5a52, dirtk=.25); r = st.hellgrau(k); ny = max(1, round(h / 5)); nx = max(1, round(w / 3)); dy, dx = h / ny, w / nx; me = None; z0 = boden(k).unter(P4(x, y, w, h))[1]; z = max(z, z0)
    def eins():
        a, b_ = dx * .94, dy * .82; f = lambda u, v, e=0: (u * a, v * b_, .3 + v * 1.5 + e); k.mesh('panel', [f(0, 0), f(1, 0), f(1, 1), f(0, 1)], [(0, 1, 2, 3)], m)
        V = [p for u0, u1, v0, v1 in ((0, .03, 0, 1), (.97, 1, 0, 1), (0, 1, 0, .03), (0, 1, .97, 1), (.49, .51, 0, 1), (0, 1, .32, .34), (0, 1, .65, .67)) for p in (f(u0, v0, .04), f(u1, v0, .04), f(u1, v1, .04), f(u0, v1, .04))]
        k.mesh('steg', V, [tuple(range(o, o + 4)) for o in range(0, 28, 4)], r)
        k.box(.2, b_ * .8, .15, .15, 0, 1.5, r, 0); k.box(a - .3, b_ * .8, .15, .15, 0, 1.5, r, 0)
    for j in range(ny):
        for i in range(nx): st.vorlage(k, ('solar', round(dx, 2), round(dy, 2)), x + i * dx, y + j * dy, eins, 0, 1, z)
def grube(k, x, y, r, tiefe, c, stufen, eck=None):   # a pit: baked light and shadow of its terraces on the ground's picture
    b = boden(k); P = kreis(x, y, r, 72) if not eck else P4(*eck); m = b.maske(P)
    if not m: return
    sl, a = m; u, v = b.ort(sl); n = (b.n('H', sl) - .5) * .5 + (b.n('M', sl) - .5) * .12
    d = 1 - np.hypot(u - x, v - y) / r if not eck else np.minimum(np.minimum(u - eck[0], eck[0] + eck[2] - u), np.minimum(v - eck[1], eck[1] + eck[3] - v)) / (min(eck[2], eck[3]) / 2)
    q = np.clip(d * (1 if eck else 1.15) + n * .16, 0, 1) * stufen; s = np.floor(q); f = q - s; Z = -(s + glatt(0, .3, f)) / stufen * tiefe * (a > .5)
    if not eck: w = np.arctan2(v - y, u - x); ramp = glatt(.35, .1, np.abs(((w - d * 5) % TAU) - 1)) * 0; Z = Z + ramp
    gy, gx = np.gradient(Z * RES); L = (.577 * (gx + gy) * -1 + .8) / np.sqrt(1 + gx * gx + gy * gy); S = np.full_like(Z, -99.); schritt = 1.35 / math.sqrt(2) / RES * 1.0
    S[0] = Z[0]; S[:, 0] = Z[:, 0]
    for i in range(1, Z.shape[0]): S[i, 1:] = np.maximum(Z[i, 1:], S[i - 1, :-1] - schritt)
    sch = glatt(.05, .5, S - Z); col, h = b.erde(sl, st.echt(c)); t = 1 - .1 * s / stufen; hart = (b.n('F', sl) - .5) * .3; col = col * (t * (.42 + .75 * np.clip(L + hart * .4, 0, 1.3)) * (1 - .55 * sch))[..., None]; band = (1 - glatt(0, .09, np.abs(f - .3))) * .22; b.lege(sl, a, col * (1 + band)[..., None], 3, h); return Z
def hochofen(k, x, y, r):
    s = st.stahl(k); ro = k.mat('ofen', 0x5c3626, rough=.8, metal=.3, var=.35, scale=.5, dirt=0x1d1715, dirtk=.7); boden(k).fuss(kreis(x, y, r + 5, 24), 26); g = st.gelb(k); H = 26
    k.dreh(x, y, [(r + 4.5, 0), (r + 4.5, 5.4), (r + 4, 6), (r, 6.2)], st.beton(k, 0x6b5a50, 'ofensockel'), 40, False); k.dreh(x, y, [(r * .95, 4), (r, 9), (r * .8, 18), (r * .6, H), (r * .62, H + .8), (r * .42, H + .8), (r * .4, H - 3)], ro, 44, False)
    k.dreh(x, y, [(r * .41, H - 1.6), (.01, H - 1.6)], k.mat('glutloch', 0xf0500e, rough=1, dirt=0x6b2008, dirtk=.4, emit=1.2), 24)
    for h, q in ((11, .97), (17, .84), (23, .68)): k.dreh(x, y, [(r * q, h), (r * q + 1.5, h), (r * q + 1.5, h + .2), (r * q, h + .2)], s, 36, False); gelaender(k, x, y, r * q + 1.45, h + .1, g, 24)
    k.rohr([(x + (r * 1.12) * math.cos(i * TAU / 36), y + (r * 1.12) * math.sin(i * TAU / 36), 8) for i in range(36)], .75, st.rostig(k), True)
    for i in range(10): a = i * TAU / 10; k.rohr([(x + r * 1.1 * math.cos(a), y + r * 1.1 * math.sin(a), 8), (x + r * .9 * math.cos(a), y + r * .9 * math.sin(a), 6.6)], .35, s); k.box(x + (r + 4) * math.cos(a) - .4, y + (r + 4) * math.sin(a) - .4, .8, .8, 6, 6.9, s, .05)
    for i in range(4): a = i * TAU / 4 + .5; k.rohr([(x + math.cos(a) * r * .5, y + math.sin(a) * r * .5, H), (x + math.cos(a) * r * .55, y + math.sin(a) * r * .55, H + 5), (x, y, H + 7.5)], .6, st.rostig(k))
    k.rohr([(x, y, H + 7.5), (x - r * .7, y - r * 1.5, H + 6), (x - r * .8, y - r * 1.7, 8)], .85, st.rostig(k))
def gewaechshaus(k, x, y, w, h, c):
    g, r = st.klarglas(k), st.hellgrau(k); b = boden(k); b.flaeche(P4(x, y, w, h), 0x8b6842, 'erde'); R = k.R; b.fuss(P4(x, y, w, h), 5)
    for j in range(3):                # the beds
        for a, far in ((.62, 0x47622a), (.4, st.echt(c))):
            v, f = [], []
            for i in range(int(w * 2.4)): X, Y = x + .6 + (w - 1.2) * R.random(), y + h * (j + .5) / 3 + R.uniform(-1, 1) * a; q = R.uniform(.25, .5); o = len(v); t = R.uniform(0, 6); v += [(X + q * math.cos(t + e * TAU / 5), Y + q * math.sin(t + e * TAU / 5), (.9 if a > .5 else 1.35) + R.uniform(0, .5)) for e in range(5)]; f.append(tuple(o + e for e in range(5)))
            k.mesh('beet', v, f, k.mat('beet', far, rough=.9, var=.35, scale=1.5, dirtk=0))
    for s in (-1, 1): k.mesh('glas', [(x, y + h / 2, 5.2), (x + w, y + h / 2, 5.2), (x + w, y + h / 2 + s * h / 2, 3), (x, y + h / 2 + s * h / 2, 3)], [(0, 1, 2, 3)], g)
    n = max(3, round(w / 3.4))
    for i in range(n + 1): X = x + w * i / n; k.rohr([(X, y, 0), (X, y, 3.02), (X, y + h / 2, 5.25), (X, y + h, 3.02), (X, y + h, 0)], .12 if i % n else .2, r)
    for q, Z in ((0, 3.05), (.25, 4.15), (.5, 5.28), (.75, 4.15), (1, 3.05)): k.rohr([(x, y + h * q, Z), (x + w, y + h * q, Z)], .2 if q == .5 else .11, r)
    for i in range(n // 2): X = x + w * (i + .3) / (n // 2); k.mesh('klappe', [(X, y + h * .5, 5.35), (X + 2, y + h * .5, 5.35), (X + 2, y + h * .32, 5.1), (X, y + h * .32, 5.1)], [(0, 1, 2, 3)], r) if i % 2 else None
def feld(k, x, y, w, h, c0, c1):      # rows of a crop
    b = boden(k); b.flaeche(P4(x, y, w, h), 0x8b6842, 'erde'); b.sperre(b.pkt([(x, y + h / 2), (x + w, y + h / 2)]), h + 2); R = k.R; n = int(h / 1.9); m = k.mat('halmfrucht', st.echt(c0), rough=1, var=.4, scale=.7, dirt=st.echt(c1), dirtk=.6, bump=1, bscale=3); v, f = [], []; q = int(w / .8)
    for j in range(n):
        Y = y + h * (j + .5) / n; o = len(v)
        for i in range(q + 1): X = x + .3 + (w - .6) * i / q; a = R.uniform(.5, .78); v += [(X, Y - a, 0), (X, Y + R.uniform(-.2, .2), R.uniform(.7, 1.25)), (X, Y + a, 0)]
        f += [(o + 3 * i + e, o + 3 * i + e + 1, o + 3 * i + e + 4, o + 3 * i + e + 3) for i in range(q) for e in (0, 1)]
    k.mesh('feld', v, f, m, smooth=True)
def glut(k): return k.mat('glut', 0xe03800, rough=.8, dirt=0x5a1804, dirtk=.6, emit=.35)
def pier(k, x, y, w, h, wood):
    b = boden(k); b.fuss(P4(x, y, w, h), 3); 
    if wood:
        m = st.holz(k, 0x7d6248); d = k.mat('pfahl', 0x4a3a2b, rough=.95, var=.3); n = int(h / .72); R = k.R
        for i in range(n): k.box(x + R.uniform(-.12, .12), y + h * i / n + .05, w + R.uniform(-.1, .15), h / n - .1, 2.1, 2.45 + R.uniform(-.04, .05), m, 0)
        for s in (.12, .88): k.box(x + w * s - .2, y, .4, h, 1.7, 2.1, d, 0)
        return
    m = st.beton(k, 0x8f8d85, 'pier'); n = max(1, round(h / 14)); k.box(x + .3, y, w - .6, h, .2, 2.7, st.beton(k, 0x6d6c66, 'pierk'), .1)
    for i in range(n): k.box(x, y + h * i / n + .08, w, h / n - .16, 2.2, 3, m, .1)
    for s in (0, w - .5): k.box(x + s, y, .5, h, 3, 3.35, st.gelb(k) if 0 else st.beton(k, 0x9f9c92, 'krone'), .05)
    wm = k.mat('strich', 0xb8963a, rough=.8, dirtk=.6); [k.box(x + 1.2, y + 1 + i * 3, .22, 2.2, 3, 3.02, wm, 0) for i in range(int((h - 2) / 3))]; [k.box(x + w - 1.42, y + 1 + i * 3, .22, 2.2, 3, 3.02, wm, 0) for i in range(int((h - 2) / 3))]
    r = st.stahl(k); [k.rohr([(x + w / 2 + e, y + 2, 3.2), (x + w / 2 + e, y + h - 3, 3.2)], .16, r) for e in (-.3, .3)]
    for i in range(int(h / 18) + 1): Y = min(y + h - 2, y + 6 + i * 18); k.box(x + w / 2 - 1, Y, 2, 1.4, 3, 4.3, st.hellgrau(k), .08); k.rohr([(x + w - 1, Y + 3, 3), (x + w - 1, Y + 3, 9), (x + w / 2, Y + 3, 9.2)], .12, r)
    for i in range(int(h / 5)):
        for s in (-.35, w + .35): k.dreh(x + s, y + 3 + i * 5, [(.55, .6), (.6, 1.5), (.55, 2.4)], st.dunkel(k), 12)
def laufbahn(k, x, y, w, h):          # a runway: grooves, rubber where the wheels touch down, shoulders
    b = boden(k); b.sperre(b.pkt([(x, y + h / 2), (x + w, y + h / 2)]), h + 8); b.flaeche(P4(x - 1.2, y - 1.6, w + 2.4, h + 3.2), 0x9fa4a6, 'beton', 9); P = P4(x, y, w, h); sl, a = b.maske(P); u, v = b.ort(sl); q, z = b.asphalt(sl, 0x424347); X = np.abs(u - x - w / 2) - w / 2 + 34; V = v - y - h / 2
    gum = np.exp(-(X / 13) ** 2) * (np.exp(-((np.abs(V) - 2.6) / 1.5) ** 2) + .5 * np.exp(-(V / 4) ** 2)) * glatt(.25, .6, b.n('M', sl, 31) * .7 + b.n('F', sl, 8) * .3); mitte = np.exp(-((np.abs(V) - 2.4) / 1.2) ** 2) * .12
    q = q * (1 - .55 * np.clip(gum, 0, 1) - mitte)[..., None]; fuge = 1 - glatt(.05, .14, np.abs(((u - x) / 12 + .5) % 1 - .5) * 12); q = q * (1 - .25 * fuge)[..., None]; b.lege(sl, a, q, 2, z)
def staende(k):                       # the apron's paint: a line in to every stand, a bar where the nose wheel stops, corners round the stand
    b, M = boden(k), k.meta; x0, y0, x1, y1 = M['apron']; G, W, D = 0xe0ae22, 0xd6d4ca, 0x2c2d2e; S = [(*M['freight'][:2], 17, 14.5)] + [(q[0], q[1], 17, 17) for q in M['stand'] if q[2]]
    f = lambda x, y, w, h, c, a=.32: b.flaeche(P4(x, y, w, h), c, 'farbe', alt=a)
    def strich(x, ya, yb, w=.55): f(x - w, ya, 2 * w, yb - ya, D, .5); f(x - w / 2, ya, w, yb - ya, G)
    def ecken(x, y, w, h, l, t=.4):
        for u in (-1, 1):
            for v in (-1, 1): X, Y = x + u * w, y + v * h; f(min(X, X - u * l), Y - t / 2, l, t, W); f(X - t / 2, min(Y, Y - v * l), t, l, W)
    f(x0 + 3, y1 - 1.7, x1 - x0 - 6, .4, G); f(x0 + 3, y1 - .9, x1 - x0 - 6, .4, G)
    for x, y, w, h in S: h = min(h, y1 - 3 - y, y - y0 - 1); strich(x, y - h * .5, y1); f(x - 2.6, y - h * .5 - .45, 5.2, .9, G); ecken(x, y, w - .8, h, 5)
    K = [q for q in M['stand'] if not q[2]]; X = sorted({round(q[0], 2) for q in K}); Y = sorted({q[1] for q in K}); d = min([b_ - a_ for a_, b_ in zip(X, X[1:])] or [18])
    for x in X:
        strich(x, Y[0] - 5, y1, .45)
        for y in Y:
            f(x - 1.5, y - 5.2, 3, .6, G)
            if (x, y) and any(abs(q[0] - x) < .1 and q[1] == y for q in K): ecken(x, y, d / 2 - .5, 8, 1.8, .32)
def panzerbahn(k, x, y, w, h):        # where tanks are tried out: churned soil, the tracks of many rounds
    b = boden(k); R = random.Random(int(w * 7 + h)); b.flaeche(P4(x + 2, y + 2, w - 4, h - 4), 0x8a7048, 'erde'); b.sperre(b.pkt([(x, y + h / 2), (x + w, y + h / 2)]), h)
    for i in range(9):
        e = R.uniform(5, 15); a, c, p, q = x + w / 2 + R.uniform(-3, 3), y + h / 2 + R.uniform(-3, 3), w / 2 - e, h / 2 - e; f = R.uniform(.55, .95)
        L = [(a + p * math.copysign(abs(math.cos(t * TAU / 40)) ** f, math.cos(t * TAU / 40)), c + q * math.copysign(abs(math.sin(t * TAU / 40)) ** f, math.sin(t * TAU / 40))) for t in range(41)]
        for d in (-1.3, 1.3): b.pfad([(u + (d if u > a else -d) * abs(u - a) / p, v + (d if v > c else -d) * abs(v - c) / q) for u, v in L], .9, 0x4f3d28 if i % 3 else 0xa08a60, .8)
    for i in range(7): t = R.uniform(0, 6.28); b.getrampelt(kreis(x + w * R.uniform(.15, .85), y + h * R.uniform(.12, .88), R.uniform(2, 5)), .8, 0x57442e)
def ziergarten(k, x, y, w, h):        # the court of a workshop for fine things: paving, clipped hedges, trees round the fountain
    from teile import natur
    b = boden(k); b.flaeche(P4(x, y, w, h), 0xa89c80, 'beton', 4); b.sperre(b.pkt([(x, y + h / 2), (x + w, y + h / 2)]), h); cx, cy = x + w / 2, y + h / 2; p, q = max(6, w * .3), max(6, h * .3)
    if min(w, h) < 24: return
    for u in (-1, 1):
        for v in (-1, 1):
            X, Y = cx + u * p, cy + v * q; a, c = p * .5, q * .5; b.flaeche(P4(X - a, Y - c, 2 * a, 2 * c), 0x6f8a45, 'gras'); natur.setz(k, 'krone', X, Y, min(a, c) * .55, R=k.R)
            for e in ((X - a, Y - c, X + a, Y - c), (X - a, Y + c, X + a, Y + c), (X - a, Y - c, X - a, Y + c), (X + a, Y - c, X + a, Y + c)): natur.hecke(k, *e, R=k.R)
def skip(k, n):
    for i in range(1, n + 1): k.ohne.add(k.i + i)
def lampe(k, x, y, h=7, ang=0): st.vorlage(k, ('lampe', h), x, y, lambda: (k.rohr([(0, 0, 0), (0, 0, h), (1.6, 0, h + .3)], .11, st.stahl(k)), k.box(1.3, -.3, 1.3, .6, h + .1, h + .4, st.hellgrau(k), .05), k.dreh(0, 0, [(.35, 0), (.3, .5)], st.beton(k), 10)), ang)
NAH = lambda a, b, e=.06: abs(a - b) < e
def sonder(k, art, a, c, z):
    """True when the shape was something special and is built."""
    from teile import militaer as mi
    if getattr(k, 'ohne', None) is None or getattr(k, 'ohne_k', None) is not k.rec: k.ohne, k.ohne_k = set(), k.rec
    if k.i in k.ohne and k.rec: return True
    b = boden(k); kind = k.rec['kind'] if k.rec else ''; s = c.get('src', '') if isinstance(c, dict) else ''; r = c.get('r') if s else None; f = None if s else c; zh = z if isinstance(z, (int, float)) else None
    q0 = lambda: next((int(v) for v in (r or {}).get('v', []) if v >= 0), None)
    haupt = lambda: __import__('teile._grund', fromlist=['farbe']).farbe(c)
    if art == 'rect':
        x, y, w, h = a
        if s:
            if 'b = keep' in s: b.hof(x, y, w, h, r, 12, kind in ('port', 'airfield')); return ufer(k, x, y + h) if kind == 'port' else True
            if 't * 0.62' in s: R = random.Random(int(x * 3 + w)); saegedach(k, x, y, w, h, 11, own_of(r)); return True
            if '- hw + 38' in s: laufbahn(k, x, y, w, h); return True
            if 'Math.hypot(u / rx, v / ry)' in s: return platz(k, x, y, w, h, r, haupt())
            if '0x5fa8b8' in s: return True
            if 'K.oliveL' in s and '0.22' in s: mi.tarnnetz(k, x, y, w, h); return True
            if 'K.steelD : 0x8a7a66' in s: stahllager(k, x, y, w, h); return True
            if "0x5a4a44" in s: b.flaeche(P4(x, y, w, h), 0x6c5a50, 'erde'); return True
            if 'hash(u, v, 6) < 0.12' in s: b.flaeche(P4(x, y, w, h), 0x83b95b, 'gras'); return True
            if 'k === 0 ? c[1]' in s: v = [int(q) for q in r['v']]; feld(k, x, y, w, h, max(set(v), key=v.count), min(set(v))); return True
            if 'Math.floor(u + 300) % 6' in s: solar(k, x, y, w, h, zh or 3); return True
            if 'const q = Math.floor(v - hy)' in s: k.bei(0, 0, 0, lambda: satteldach(k, x + w / 2, y + h / 2, w, h, 10, 0x6f7a88, .2)); st_streifen(k, x, y, w, h); return True
            if 'ty - th * 0.36' in s: panzerbahn(k, x, y, w, h); return True
            if '0x9a6a55' in s: satteldach(k, x + w / 2, y + h / 2, w, h, 9, 0x8a5c49, .2); return True
            if '0xe8742c' in s: brammen(k, x, y, w, h, haupt() == 0xe8742c or 0xe8742c in [int(v) for v in r['v']]); return True
            if '% 6 === 0 || Math.abs(v - y) < 0.7' in s: fa = [int(v) for v in r['v'] if int(v) in (0xc0392e, 0x7b3fa0, 0xf08a2c, 0xe7d9a8)]; gewaechshaus(k, x, y, w, h, fa[0] if fa else 0xc0392e); return True
            if 'K.woodD : K.wood' in s: ufer(k, x, y + 6); pier(k, x, y, w, h, True); return True
            if 'Math.floor(v - q) % 14' in s: pier(k, x, y, w, h, False); return True
            if 'u < cx + cw * i / 4' in s: erdwall(k, x + w / 2, y + h / 2, h, w * .8, 1.7); return True
            if 'Math.floor(v + 40) % 4' in s: schalung(k, x, y, w, h, 6); return True
            if '0xd8d6cf : 0xaeb1b0' in s: rohbau(k, x, y, w, h); return True
            return False
        if zh is None: return False
        if f == 0x3a4157 and zh >= 3 and 2.4 <= h <= 3.1 and w > 5 and kind != 'gun': tor(k, x + w / 2, y, w, 6, h); return True
        if kind == 'factory' and f == 0xecbb3c and NAH(h, 2.4) and zh == 12: kranbahn(k, x, y, w); return True
        if kind == 'factory' and f == 0xe2d7bd: ziergarten(k, x, y, w, h); return True
        if f == 0xff9a3c: k.box(x, y, w, h, 10, 13.2, glut(k), .1); k.box(x - .5, y - .5, w + 1, .4, 10, 13.7, st.stahl(k), 0); k.box(x - .5, y + h + .1, w + 1, .4, 10, 13.7, st.stahl(k), 0); return True
        if kind == 'airfield' and f == 0xecbb3c and NAH(w, 1) and h > 5 and zh == 0:
            if getattr(k, 'staende', None) is not k.rec: k.staende = k.rec; staende(k)
            return True
        if NAH(w, 3.8) and NAH(h, 3.8): mi.kiste(k, x + w / 2, y + h / 2, f); return True
        if w < 1.8 and h < 1.8 and zh >= 8 and b.unter(P4(x, y, w, h))[0] < 3: mast(k, x + w / 2, y + h / 2, zh); return True
        if kind == 'port' and NAH(w, 3) and NAH(h, 3) and 2 <= zh <= 4.01: fels(k, x + 1.5, y + 1.5, 3.3, zh); return True
        if f == 0xecbb3c and w < 2 and h < 2: u = b.unter(P4(x, y, w, h))[1]; k.dreh(x + w / 2, y + h / 2, [(.55, u), (.45, u + .7), (.75, u + .85), (.75, u + 1.15), (.5, u + 1.3)], st.gelb(k), 16); return True
        if kind == 'port' and f == 0xe2e1da and zh == 1: kai(k, x, y, w, h); return True
        if kind == 'gun' and NAH(w, 18) and NAH(h, 8.8): mi.lafette(k, x + 9, y + 4.4); skip(k, 8); return True
        if kind == 'silo' and NAH(w, 14) and f == 0xc2cad4: return False
        if kind == 'cloak' and NAH(w, 8) and zh == 26: mi.gitterturm(k, x + 4, y + 4, 26); return True
        if NAH(w, 4.4) and NAH(h, 2.8) and zh == 1.6: TEILE.get('car', __import__('teile._grund', fromlist=['g_car']).g_car)(k, x + w / 2, y + h / 2, 0, f); return True
        if zh == 0 and f == 0x8b7149 and kind == 'site': grube(k, x + w / 2, y + h / 2, 0, 5, 0x9c8258, 2, (x, y, w, h)); skip(k, 1); return True
        if f in (0x5b6838, 0x7f8d4a) and w >= 5 and h >= 3.5 and 2.5 <= zh <= 5: mi.kabine(k, x, y, w, h, zh); return True
        if kind == 'defense' and zh <= 1.5 and f in (0x3a4157, 0x7a7d8c): return mi.draht(k, x, y, w, h, f)
        if h < 1 and w > 20 and 0 < zh < .8 and f == 0x4a4650: k.box(x, y, w, .3, 0, .4, st.stahl(k), 0); [k.box(x + i * 1.6, y - .6, .6, 1.5, 0, .14, st.holz(k, 0x4a3a2c), 0) for i in range(int(w / 1.6))]; return True
        if 0xd9a92c == f and w == 8: k.box(x, y, w, h, 15, 17.6, st.lack(k, 0xb98b1e), .1); return True
    elif art == 'disc':
        x, y, r_ = a
        if s:
            if '0.35)' in s and 'q > 0.4' in s: kolonne(k, x, y, r_, zh or 20, haupt()); return True
            if 'h > 0.93' in s: haufen(k, x, y, r_, haupt()); return True
            if '0xa8674c' in s: hochofen(k, x, y, r_); return True
            if 'd / r * n' in s: grube(k, x, y, r_, 13, 0xb99a63, 5); return True
            if 'cr * 0.55' in s: glaskuppel(k, x, y, r_, 13); return True
            if '0x8fa957' in s or '0xd8c08c' in s: mi.wallring(k); return True
            if '0xb7a47a' in s or '0xa9956c' in s: b.flaeche(kreis(x, y, r_), 0xa08c62, 'erde'); return True
            return False
        if kind == 'factory' and f == 0xceb892 and zh == 2: b.flaeche(kreis(x, y, r_ + 1), 0x9c8258, 'erde'); b.sperre(b.pkt([(x, y)]), r_); return True
        if f == 0xdcdad3 and zh == 10: kuehlturm(k, x, y, r_ if r_ < 12 else 12.5); skip(k, 2); return True
        if kind == 'airfield' and zh == 22: mi.kontrollturm(k, x, y); skip(k, 2); return True
        if kind == 'silo' and f == 0x4c4c5a and r_ == 18: mi.startrampe(k, x, y); skip(k, 8); return True
        if kind == 'airfield' and zh == 3 and r_ > 6: bombenlager(k, x, y, r_); skip(k, 1); return True
        if kind == 'port' and zh == 9 and NAH(r_, 3.6): n = k.rec['parts'][k.i + 1]['args'][3]; leuchtfeuer(k, x, y, n); skip(k, 1); return True
        if kind in ('gun', 'defense') and r_ <= 2.4 and 2.4 <= (zh or 0) <= 2.7: mi.saecke(k, x, y); return True
        if kind == 'food' or (f == 0xe2c25a): haufen(k, x, y, r_, f, 2.4); return True
        if kind == 'radar' and zh == 10: mi.schuesselturm(k, x, y, r_); return True
        if kind == 'radar' and zh == 4: return True
        if kind == 'radar' and zh == 17: return True
        if f == 0xb7c0ca and zh == 13: u = b.unter(kreis(x, y, 2))[1]; k.dreh(x, y, [(3.6, u), (3.6, u + 1.6), (3.1, u + 1.7), (3, u + .6), (.01, u + .5)], st.hellgrau(k), 36); skip(k, 1); return True   # (its fan is drawn by the game)
    elif art == 'ring':
        x, y, r0, r1 = a
        if f == 0x3a4157 and zh and zh > 15: return True
        if f == 0xb9a98a: b.flaeche(kreis(x, y, r1), 0x9fa4a6, 'beton', 99); k.dreh(x, y, [(r1 - .7, 0), (r1 - .7, 1.5), (r1, 1.5), (r1, 0)], st.beton(k, 0x8d8677, 'wanne'), 60, False); return True
        if kind == 'gun' or (NAH(zh or 0, 4.5) and kind == 'port'): return False
    elif art == 'poly':
        if kind == 'defense' and len(a) in (20, 24) and zh == 1: mi.schanze(k, a); skip(k, 4); return True
        if kind == 'radar' and zh == 16: mi.phased(k, a); skip(k, 1); return True
    return False
def own_of(r):
    v = [int(q) for q in r['v'] if q >= 0]; v = [q for q in v if q not in (0x4f86a6,)]; c = max(set(v), key=v.count)
    if c >= OWN: return OWN + 128
    for q in (0xb8452f, 0x94a0b2, 0x67748a, 0x4aa58c, 0xd6532f, 0x84483a, 0xe3e6e8, 0x6b7443): 
        from kern import tone
        if abs((tone(q, .06) >> 16) - (c >> 16)) < 3 and abs((tone(q, .06) & 255) - (c & 255)) < 3: return q
    return c
def platz(k, x, y, w, h, r, c):       # trodden ground with a soft rim
    b = boden(k); sl, a = b.maske(P4(x, y, w, h)); _, d = b.raster(sl, r); q = b.brock(d * a, sl, 5); from teile.boden import art_von
    if art_von(c, 30) == 'erde': col, z = b.erde(sl, st.echt(c))
    else: col, z = b.beton(sl, 0, c=0x5d584c); col = col * (1 + (b.n('F', sl, 2) - .5) * .5)[..., None]; z = z + (b.n('F', sl, 2) - .5)
    q = q * (1 - .62 * glatt(.5, .68, b.n('H', sl, 33) * .7 + b.n('M', sl, 34) * .3))   # the land shows through where nobody walks
    b.lege(sl, q, col, 3, z); return True
def ufer(k, x, yk):                   # the port: no dirt and grass on the water beyond the quay
    b = boden(k); alles = (slice(0, b.H), slice(0, b.W)); _, v = b.ort(alles); b.nass = (v < yk - 1).astype(np.float32); return True
def kai(k, x, y, w, h):               # the quay's edge: coping stones, fenders of tyres, a rail for the cranes, ladders
    m = st.beton(k, 0x9c998f, 'krone'); n = max(1, round(w / 6)); b = boden(k); b.fuss(P4(x, y, w, h), 1); k.box(x, y + h - .6, w, .6, -.02, .6, st.beton(k, 0x5f5e58, 'pierk'), 0)
    for i in range(n): k.box(x + w * i / n + .05, y, w / n - .1, h, 0, 1, m, .08)
    d = st.dunkel(k)
    for i in range(int(w / 7)): X = x + 4 + i * 7; k.dreh(X, y + h + .35, [(.75, .1), (.8, .7), (.7, 1.1), (.35, 1.12), (.35, .5)], d, 16)
    for i in range(int(w / 40) + 1): k.box(x + 8 + i * 40, y + h - .1, 1, .5, 0, 1.2, st.gelb(k), 0)
    st_ = b.flaeche; st_(P4(x, y - .9, w, .4), 0xecbb3c, 'farbe')
def leuchtfeuer(k, x, y, c):
    b = boden(k); m, w = st.lack(k, st.echt(c)), st.hellgrau(k); k.dreh(x, y, [(3.8, 0), (3.6, 3.4), (3.3, 3.6)], st.beton(k), 32)
    for i in range(4): k.dreh(x, y, [(2 - i * .18, 3.6 + i * 2), (1.85 - i * .18, 5.6 + i * 2)], m if i % 2 == 0 else w, 28, i == 3)
    k.dreh(x, y, [(2.1, 11.4), (2.1, 11.7), (1, 11.7)], st.stahl(k), 28, False); gelaender(k, x, y, 2, 11.6, st.stahl(k), 16, .9); k.dreh(x, y, [(.95, 11.6), (.95, 13.2)], st.glas(k), 20); k.dreh(x, y, [(1.25, 13.2), (.8, 13.9), (.05, 14.3)], m, 24); b.fuss(kreis(x, y, 3.6, 16), 12)
def kranbahn(k, x, y, w):             # the two rails in the air on which the gantry runs (the crane itself is drawn by the game)
    g, s = st.lack(k, 0xc08a14), st.stahl(k)
    for Y in (y + 1.2, y - 11.2):
        k.box(x, Y - .5, w, 1, 9.6, 11, g, .08); k.box(x, Y - .15, w, .3, 11, 11.3, s, 0)
        for i in range(int(w / 12) + 1): X = x + 1 + (w - 2) * i / int(w / 12); k.box(X - .35, Y - .35, .7, .7, 0, 9.6, g, .05); k.box(X - .9, Y - .9, 1.8, 1.8, 0, .5, st.beton(k), .05)
    boden(k).fuss(P4(x, y - 12, w, 14), 2)
def stahllager(k, x, y, w, h):        # stacks of beams and coils under the gantry
    R = k.R; s = [k.mat('traeger%d' % i, c, rough=.6, metal=.5, var=.25, scale=.6, dirt=0x6b4328, dirtk=.7) for i, c in enumerate((0x7a7f84, 0x6b4e3d, 0x5d676f))]; b = boden(k); b.flaeche(P4(x, y - 1, w, h + 2), 0x8a7a66, 'erde'); X = x + 1.5
    while X < x + w - 5:
        q = R.random(); m = R.choice(s)
        if q < .6:
            l = R.uniform(6, 9); l = min(l, x + w - X - 1)
            for j in range(3):
                for i in range(R.randint(2, 5)): k.box(X, y + .3 + j * (h / 3) + i * .52, l, .4, i % 2 * .5, .45 + i % 2 * .5, m, 0)
            X += l + 1.2
        else:
            for j in range(3): k.bei(X + 1.3, y + 1.8 + j * 3.1, 0, lambda: k.rohr([(-1.1, 0, 1.25), (1.1, 0, 1.25)], 1.25, m)); k.bei(X + 1.3, y + 1.8 + j * 3.1, 0, lambda: k.rohr([(-1.13, 0, 1.25), (1.13, 0, 1.25)], .45, st.dunkel(k)))
            X += 3.6
def brammen(k, x, y, w, h, heiss):
    m = glut(k) if heiss else k.mat('bramme', 0x6d7378, rough=.55, metal=.6, var=.2, scale=.6, dirt=0x6b4328, dirtk=.6)
    for i in range(4): k.box(x + (i % 2) * .3, y + (i % 3) * .15, w - .4, h - .4, i * .75, i * .75 + .62, m if not heiss or i > 1 else k.mat('bramme2', 0x7a3a22, rough=.8), .06)
    for i in (.25, .75): k.box(x + w * i, y - .2, .4, h + .3, 0, .12, st.holz(k), 0)
    boden(k).fuss(P4(x, y, w, h), 3)
def st_streifen(k, x, y, w, h): k.box(x - .3, y - .7, w + .6, 1.6, 9.6, 10.6, st.blech(k, OWN + 140, 'y', .2), .08); k.box(x - .3, y + h - .9, w + .6, 1.6, 9.6, 10.6, st.blech(k, OWN + 128, 'y', .2), .08)
def erdwall(k, x, y, l, w, h):        # a bump of soil across a course
    n = max(6, int(l / 1.4)); R = k.R; v = []; m = k.mat('aushub', 0x7d6a48, rough=1, var=.3, scale=.5, bump=.9, bscale=1.1, dirtk=.4)
    for i in range(n + 1): t = i / n; e = min(1, 4 * t * (1 - t) * 1.6); Y = y - l / 2 + l * t; v += [(x - w * .7 * e, Y, 0), (x - w * .3 * e, Y, h * .8 * e), (x + w * .2 * e, Y, h * e * R.uniform(.85, 1.1)), (x + w * .7 * e, Y, 0)]
    k.mesh('wall', v, [(4 * i + j, 4 * i + j + 1, 4 * i + j + 5, 4 * i + j + 4) for i in range(n) for j in range(3)], m, smooth=True)
def glaskuppel(k, x, y, r, z):
    r_ = st.hellgrau(k); k.dreh(x, y, [(r, 0), (r, z), (r - .5, z + .3)], st.beton(k, 0xa9aba7, 'krone'), 56); f = lambda a, t: (x + r * .95 * math.cos(t) * math.cos(a), y + r * .95 * math.cos(t) * math.sin(a), z + .3 + r * .42 * math.sin(t)); boden(k).fuss(kreis(x, y, r, 28), z + 4)
    k.dreh(x, y, [(r * .95 * math.cos(t * .157), z + .3 + r * .42 * math.sin(t * .157)) for t in range(11)], k.mat('kuppelglas', 0x3d6f86, rough=.06, metal=.6, var=.2, scale=.5, dirtk=.1), 48)
    for i in range(16): k.rohr([f(i * TAU / 16, t * .196) for t in range(9)], .12, r_)
    for t in (.35, .75, 1.15): k.rohr([f(i * TAU / 48, t) for i in range(48)], .1, r_, True)
def schalung(k, x, y, w, h, z):       # formwork of boards, beams on it
    m = st.holz(k, 0xa07c4c); n = int(w / .8); R = k.R; k.box(x + .4, y + .4, w - .8, h - .8, 0, z - .5, st.beton(k), .05)
    for i in range(n): k.box(x + w * i / n + .04, y + R.uniform(0, .4), w / n - .1, h - R.uniform(.2, .9), z - .4, z - .15, m, 0)
    for i in range(5): k.box(x - .5, y + h * (i + .4) / 5, w + 1, .35, z - .15, z + .2, st.holz(k), 0)
    for i in range(3): k.rohr([(x + 1 + i * .5, y + 2, z + .3), (x + 1 + i * .5, y + h - 3, z + .3)], .1, st.rostig(k))
def rohbau(k, x, y, w, h):            # walls that stand, rebar, the scaffold round them
    m = st.beton(k, 0x9a978d, 'rohwand'); s, ho = st.stahl(k), st.holz(k, 0x9a7a4e); r = st.rostig(k); z = 6.5
    for a in ((x, y, w, 1.3), (x, y + h - 1.3, w * .62, 1.3), (x, y, 1.3, h), (x + w - 1.3, y, 1.3, h), (x + w * .46, y, 1.1, h)): k.box(*a, 0, z, m, .05)
    for i in range(int(w / 1.6)):
        for Y in (y + .65, y + h - .65): k.rohr([(x + .5 + i * 1.6, Y, z), (x + .5 + i * 1.6, Y, z + 1.3)], .07, r)
    for i in range(int(h / 1.6)):
        for X in (x + .65, x + w - .65): k.rohr([(X, y + .5 + i * 1.6, z), (X, y + .5 + i * 1.6, z + 1.3)], .07, r)
    for Y in (y - 2.2, y + h + .9):
        k.box(x - 1, Y, w + 2, 1.3, 4.6, 4.8, ho, 0); k.box(x - 1, Y, w + 2, 1.3, 2.2, 2.4, ho, 0)
        for i in range(int(w / 5) + 2): X = x - 1 + (w + 2) * i / (int(w / 5) + 1); [k.rohr([(X, Y + e, 0), (X, Y + e, 6.2)], .1, s) for e in (0, 1.3)]
        k.rohr([(x - 1, Y, 5.9), (x + w + 1, Y, 5.9)], .08, s); k.rohr([(x - 1, Y + 1.3, 5.9), (x + w + 1, Y + 1.3, 5.9)], .08, s)
    R = k.R; [haufen(k, x + w * u, y + h * v, 1.7, c, 1.1) for u, v, c in ((.2, .6, 0xc7b27e), (.72, .4, 0x9a9a94))]; boden(k).fuss(P4(x, y, w, h), 2)
def bombenlager(k, x, y, r):           # a store of bombs: a mound of earth, its door, bombs on a rack before it
    from teile.militaer import huegelmat, rad
    m = huegelmat(k); R = k.R; na, nr = 28, 7; v = [(x, y, 4.2)] + [(x + math.cos(i * TAU / na) * r * q / nr * R.uniform(.96, 1.04), y + math.sin(i * TAU / na) * r * q / nr, max(0, 4.2 * (1 - (q / nr) ** 2.6) + R.uniform(-.15, .15) * (q < nr))) for q in range(1, nr + 1) for i in range(na)]
    k.mesh('huegel', v, [(0, 1 + i, 1 + (i + 1) % na) for i in range(na)] + [(1 + q * na + i, 1 + q * na + (i + 1) % na, 1 + (q + 1) * na + (i + 1) % na, 1 + (q + 1) * na + i) for q in range(nr - 1) for i in range(na)], m, smooth=True); boden(k).fuss(kreis(x, y, r, 20), 4)
    c = st.beton(k); k.box(x - 2.8, y + r - 2.6, 5.6, 1.4, 0, 4, c, .1); k.box(x - 1.7, y + r - 1.3, 3.4, .3, 0, 3.2, st.lack(k, 0x3e4a3a), .04); [k.bei(x + s_ * 3.2, y + r - 1, s_ * -.4, lambda: k.box(-.5, -.6, 1, 4, 0, 2, c, .08)) for s_ in (-1, 1)]; k.dreh(x, y - 1, [(.5, 4), (.5, 5.1), (.8, 5.2), (.3, 5.6)], st.stahl(k), 14)
    boden(k).flaeche(P4(x - 3.4, y + r - 1, 6.8, 4), 0x9fa4a6, 'beton', 99)
    for i in range(3): X = x - 1.6 + i * 1.6; k.dreh(0, 0, [(.01, 0)], c, 3) if 0 else k.rohr([(X, y + r + .4, .5), (X, y + r + 2.4, .5)], .42, st.lack(k, 0x4c553c)); k.box(X - .5, y + r + 2.2, 1, .35, .1, .9, st.lack(k, 0xb08a1c), 0)
