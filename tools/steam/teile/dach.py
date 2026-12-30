"""Roofs and halls: corrugated and standing-seam sheet, saw teeth with their glass, barrel hangars, flat roofs with what
stands on them. x, y is the middle, the ridge runs along x (gable, hall), the axis along y (hangar). z: height of the eaves."""
import math, random
from kern import teil, OWN, TEILE
from teile import _stoff as st
from teile.boden import boden, P4
def seed(k, *a): return random.Random(hash(tuple(round(v * 8) for v in a)) + k.i)
def blechbahn(k, A, B, C, D, m, teilung=.8, hub=.17, falz=False):
    """A sheet between four corners (A→B along the eaves, A→D down the slope), its ribs from A to D. falz: standing seams."""
    l = math.dist(A, B); n = max(2, round(l / teilung)); prof = [(0, 0), (.38, 0), (.5, 1), (.88, 1)] if not falz else [(0, 0), (.84, 0), (.86, 1), (.98, 1)]; T = [((i + a) / n, e * hub) for i in range(n) for a, e in prof] + [(1, 0)]
    p = lambda P, Q, t, e: (P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, P[2] + (Q[2] - P[2]) * t + e)
    v = [p(A, B, t, e) for t, e in T] + [p(D, C, t, e) for t, e in T]; q = len(T); return k.mesh('bahn', v, [(i, i + 1, q + i + 1, q + i) for i in range(q - 1)], m)
def klima(k, x, y, z, s=1, ang=0):   # an air conditioner with its fan
    def bau():
        w = st.hellgrau(k); d = st.dunkel(k); k.box(-1.8, -1.3, 3.6, 2.6, .25, 2.2, w, .15); k.box(-1.9, -1.4, .4, 2.8, 0, .4, d, 0); k.box(1.5, -1.4, .4, 2.8, 0, .4, d, 0)
        k.dreh(-.55, 0, [(1.05, 2.2), (1.05, 2.42), (.95, 2.42), (.93, 2.25), (.01, 2.25)], d, 20); k.dreh(-.55, 0, [(.28, 2.3), (.28, 2.42)], w, 10)
        for i in range(4): a = i * .785; c, s_ = math.cos(a) * 1.02, math.sin(a) * 1.02; k.rohr([(-.55 - c, -s_, 2.44), (-.55 + c, s_, 2.44)], .035, w)
        for i in range(4): k.box(.85 + i * .22, -1, .1, 2, 2.2, 2.27, d, 0)
    st.vorlage(k, 'klima', x, y, bau, ang, s, z)
def lueftung(k, x, y, z, s=1):       # a round ventilator
    st.vorlage(k, 'luefter', x, y, lambda: (k.dreh(0, 0, [(.8, 0), (.8, 1.1), (1.2, 1.2), (1.25, 1.55), (.95, 2.05), (.3, 2.3)], st.stahl(k), 18),
        [k.rohr([(math.cos(i * .785) * 1.24, math.sin(i * .785) * 1.24, 1.3), (math.cos(i * .785 + .3) * .5, math.sin(i * .785 + .3) * .5, 2.24)], .05, st.dunkel(k)) for i in range(8)]), 0, s, z)
def oberlicht(k, x, y, w, h, z0, z1, quer=False):   # a skylight lying in the slope: z0 at its upper, z1 at its lower edge
    g, r = st.glas(k), st.hellgrau(k); f = lambda a, b, e: (x - w / 2 + a * w, y - h / 2 + b * h, z0 + (z1 - z0) * b + e)
    k.mesh('licht', [f(0, 0, .3), f(1, 0, .3), f(1, 1, .3), f(0, 1, .3)], [(0, 1, 2, 3)], g); e = .16 / w; i = .16 / h
    for a0, a1, b0, b1 in ((-e, e, 0, 1), (1 - e, 1 + e, 0, 1), (0, 1, -i, i), (0, 1, 1 - i, 1 + i)) + tuple((0, 1, b - i * .5, b + i * .5) for b in ((.33, .66) if h > 5 else (.5,))):
        k.mesh('rahmen', [f(a, b, t) for t in (0, .46) for a, b in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], r)
def tor(k, x, y, w, z=6, t=2.6):     # a gate in the wall above (y the wall, the yard below it): canopy, leaf, ramp, posts
    s, g = st.stahl(k), st.gelb(k); k.box(x - w / 2 - .5, y - .4, w + 1, t + .2, z, z + .32, s, .06); n = max(2, int(w / 3))
    for i in range(n + 1): u = x - w / 2 - .4 + (w + .8) * i / n; k.box(u - .1, y - .4, .2, t + .25, z + .3, z + .55, s, 0)
    k.box(x - w / 2, y - .1, w, .35, 0, z, st.dunkel(k), 0)
    for e in (-1, 1): k.dreh(x + e * (w / 2 + .5), y + t + .5, [(.26, 0), (.26, 1.5), (.1, 1.6)], g, 10); k.rohr([(x + e * (w / 2 + .3), y + t - .1, z + .1), (x + e * (w / 2 + .3), y, z + 1.5)], .07, s)
    b = boden(k); b.flaeche(P4(x - w / 2 - .6, y - .3, w + 1.2, t + 2.2), 0x9fa4a6, 'beton', 99)
    for e in (-1, 1): b.flaeche(P4(x + e * w / 2 - .25, y + t, .5, 3.2), 0xecbb3c, 'farbe')
def wand(k, x, y, w, h, z, c=0x8f9396): k.box(x - w / 2 + .25, y - h / 2 + .25, w - .5, h - .5, 0, z, st.blech(k, c, 'x', .5, name='wand'), 0); boden(k).fuss(P4(x - w / 2, y - h / 2, w, h), z + 1)
def frei(k, x, y, r):                # does the painter put nothing else there later on (a hatch, a dome, a pad on the roof)?
    if k.rec is None or k.i < 0: return True
    P = k.rec['parts']; me = P[k.i]
    for p in P[k.i + 1:k.i + 14]:
        if (p['tx'], p['ty'], p['a'], p['b']) != (me['tx'], me['ty'], me['a'], me['b']): continue
        a = p['args']; n = p['part']
        if n in ('rect',): cx, cy, w, h = a[0] + a[2] / 2, a[1] + a[3] / 2, a[2] / 2, a[3] / 2
        elif n in ('flat', 'gable', 'hall', 'hip', 'hangar'): cx, cy, w, h = a[0], a[1], a[2] / 2, a[3] / 2
        elif n in ('disc', 'dome', 'pad', 'tank', 'cone', 'ring', 'chimney'): cx, cy, w = a[0], a[1], a[3] if n == 'ring' else a[2]; h = w
        else: continue
        if abs(cx - x) < w + r and abs(cy - y) < h + r: return False
    return True
def satteldach(k, x, y, w, h, z, c, steil=.26, kran=False, luecken=(), tore=None):
    """A hall with a saddle roof as in the approved picture: ribbed sheet, ridge with ventilators, skylights, machines, gutters."""
    R = seed(k, x, y, w, h); e = st.echt(c); A, B, zf = x - w / 2, y - h / 2, z + h / 2 * steil; u = .5; m = st.blech(k, e, 'y'); s = st.stahl(k)
    wand(k, x, y, w, h, z - .1); g = lambda q: z + (h / 2 - abs(q)) * steil      # q: from the ridge
    for sd in (-1, 1): blechbahn(k, (A - u, y, zf), (A + w + u, y, zf), (A + w + u, y + sd * (h / 2 + u), z - u * steil), (A - u, y + sd * (h / 2 + u), z - u * steil), m, 1.05 if w > 70 else .84)
    for xx in (A, A + w): k.mesh('giebel', [(xx, B, z - .2), (xx, B + h, z - .2), (xx, y, zf)], [(0, 1, 2)], st.blech(k, 0x8f9396, 'x', .5, name='wand'))
    rd = st.blech(k, st.hell(e, .1), 'y', .3, name='first'); k.mesh('first', [(X, y + q, zz) for X in (A - u - .1, A + w + u + .1) for q, zz in ((-1, zf - .02), (-.45, zf + .5), (.45, zf + .5), (1, zf - .02))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], rd)
    for sd in (-1, 1):
        yy = y + sd * (h / 2 + u + .15); k.rohr([(A - u, yy, z - .35), (A + w + u, yy, z - .35)], .24, s)                            # gutters and their pipes
        for i in range(max(2, int(w // 18) + 1)): X = A + .6 + (w - 1.2) * i / max(1, int(w // 18) or 1); k.rohr([(X, yy, z - .4), (X, yy, 0)], .15, s) if X <= A + w else None
    for X in (A - u, A + w + u): [k.rohr([(X, y, zf + .1), (X, y + sd * (h / 2 + u), z - .05)], .13, rd) for sd in (-1, 1)]
    n = max(1, int(w // 10)); st_ = w / n; L = h * .5 * .56
    for i in range(n):
        X = A + st_ * (i + .5)
        for sd in (-1, 1):
            q = h * .27
            if h > 13 and frei(k, X, y + sd * q, 2): oberlicht(k, X, y + sd * q, min(2.6, st_ * .3), L, g(q + (L / 2 if sd < 0 else -L / 2)), g(q - (L / 2 if sd < 0 else -L / 2)))
        if n > 1 and i < n - 1 and h > 13: lueftung(k, X + st_ / 2, y, zf + .3, 1 if h > 18 else .75)
        elif n == 1: lueftung(k, X, y, zf + .3, .7)
    if h > 13:
        for i in range(max(1, int(w * h / 420))):
            X = A + st_ * (1 + R.randrange(max(1, n - 1))) + R.uniform(-.5, .5); q = R.choice((-1, 1)) * h * R.uniform(.2, .34)
            if A + 3 < X < A + w - 3 and frei(k, X, y + q, 2.4): klima(k, X, y + q, g(abs(q) + 1.2) + .1, R.uniform(.85, 1.1))
    if w > 26 and h > 13:                                                                                                   # a walkway beside the ridge, cables
        k.box(A + 1, y + 1.5, w - 2, .7, g(1.6) + .1, g(1.6) + .3, k.mat('laufsteg', 0x6a6d70, metal=.4, rough=.6), 0)
    if tore is not False and w > 15:
        nt = tore or max(1, int(w // 26))
        for i in range(nt):
            X = A + w * (i + .5) / nt
            if frei_hof(k, X, y + h / 2 + 2.6, 2): tor(k, X, y + h / 2 + .1, min(7, w * .3), min(6, z * .6))
def frei_hof(k, x, y, r): q = boden(k).pkt([(x, y)])[0]; return boden(k).frei(q[0], q[1], r)
@teil('hall')
def hall(k, x, y, w, h, z, c): satteldach(k, x, y, w, h, z, c)
@teil('gable')
def gable(k, x, y, w, h, z, c, ribs=0):
    if k.rec and k.rec['kind'] != 'city' and min(w, h) < 9.5:
        e = st.echt(c)
        if c < OWN and (e >> 8 & 255) > (e & 255) * 1.3: return zelt(k, x, y, w, h, z, e)
    if h > w * 1.25: k.bei(x, y, math.pi / 2, lambda: satteldach(k, 0, 0, h, w, z, c, tore=False)); return
    satteldach(k, x, y, w, h, z, c, .3 if h < 14 else .26)
def zelt(k, x, y, w, h, z, e):       # an army tent: cloth that hangs through between its poles, ropes and pegs
    m = st.plane(k, e); nx, ny = 9, 12; H = z * 1.1; v = []
    for i in range(nx):
        t = i / (nx - 1); sag = .35 * math.sin(t * math.pi * 2) ** 2
        for j in range(ny + 1): q = -1 + 2 * j / ny; v.append((x + (t - .5) * w, y + q * h / 2 * (1.06 if abs(q) > .9 else 1), max(.05, H * (1 - abs(q) ** 1.25) - sag * (1 - abs(q)))))
    k.mesh('zelt', v, [(i * (ny + 1) + j, i * (ny + 1) + j + 1, (i + 1) * (ny + 1) + j + 1, (i + 1) * (ny + 1) + j) for i in range(nx - 1) for j in range(ny)], m, smooth=True)
    for s in (-1, 1): k.mesh('giebel', [(x + s * w / 2 * .98, y - h / 2, 0), (x + s * w / 2 * .98, y + h / 2, 0), (x + s * w / 2 * .98, y, H)], [(0, 1, 2)], m); k.rohr([(x + s * w / 2, y, H), (x + s * (w / 2 + 2.4), y, .05)], .05, st.holz(k))
    k.rohr([(x - w / 2 - .2, y, H + .03), (x + w / 2 + .2, y, H + .03)], .12, m)
    for i in range(4):
        for s in (-1, 1): X = x + (i / 3 - .5) * w; k.rohr([(X, y + s * h * .42, H * .25), (X, y + s * (h / 2 + 1.3), .03)], .045, st.holz(k)); k.box(X - .1, y + s * (h / 2 + 1.3) - .1, .2, .2, 0, .4, st.dunkel(k), 0)
    boden(k).fuss(P4(x - w / 2, y - h / 2, w, h), z)
@teil('hip')
def hip(k, x, y, w, h, z, c):
    m = st.blech(k, st.echt(c), 'y', .2, .55, .1, 'walm'); d = min(w, h) / 2; H = z + d * .62; a, b, e, f = x - w / 2 - .3, x + w / 2 + .3, y - h / 2 - .3, y + h / 2 + .3; p, q = (x - w / 2 + d, x + w / 2 - d) if w >= h else (x, x); r, s = (y, y) if w >= h else (y - h / 2 + d, y + h / 2 - d)
    k.box(x - w / 2 + .5, y - h / 2 + .5, w - 1, h - 1, 0, z, st.beton(k, 0xa39c8a, 'putz'), 0); v = [(a, e, z), (b, e, z), (b, f, z), (a, f, z), (p, r, H), (q, s, H)]
    if w >= h: F = [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)]
    else: F = [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)]
    k.mesh('walm', v, F, m); g = st.stahl(k)
    for i, j in ((0, 4), (1, 4 if w < h else 5), (2, 5), (3, 5 if w < h else 4), (4, 5)): k.rohr([v[i], (v[j][0], v[j][1], v[j][2] + .05)], .13, m)
    n = int(h / .9) if w >= h else int(w / .9)
    # rows of tiles: thin shadows across the slopes
    for i in range(1, int(d / .8)):
        t = i * .8 / d; X0, X1, Y0, Y1 = a + (p - a) * t, b + (q - b) * t, e + (r - e) * t, f + (s - f) * t; Z = z + (H - z) * t + .05; k.rohr([(X0, Y0, Z), (X1, Y0, Z), (X1, Y1, Z), (X0, Y1, Z)], .06, m, True)
    boden(k).fuss(P4(x - w / 2, y - h / 2, w, h), z)
@teil('hangar')
def hangar(k, x, y, w, h, z, c, door=None):
    e = st.echt(c); R = seed(k, x, y, w, h); erd = c == 0x6ba04a
    n = 16; H = z + w * .16; f0 = z * .42; bog = [(math.cos(math.pi * i / n), math.sin(math.pi * i / n)) for i in range(n + 1)]; pr = [(x + a * w / 2, f0 + (H - f0) * b ** .8) for a, b in bog]; pr = [(pr[0][0], 0)] + pr + [(pr[-1][0], 0)]
    boden(k).fuss(P4(x - w / 2, y - h / 2, w, h), H)
    def tonne(y0, y1, m, d=0, sm=True):
        q = [(x + (X - x) * (1 + d * 2 / w), Z + d if Z else 0) for X, Z in pr]; l = len(q); v = [(X, Y, Z) for Y in (y0, y1) for X, Z in q]; F = [(i, i + 1, l + i + 1, l + i) for i in range(l - 1)]
        k.mesh('tonne', v, F + [tuple(range(l)), tuple(range(l, 2 * l))], m, smooth=sm)
    if erd:                          # a shelter under earth and grass, its mouth of concrete
        g = k.mat('graserde', 0x59692f, rough=1, var=.35, scale=.5, dirt=0x7d6b45, dirtk=.6, bump=1, bscale=1.6); b = st.beton(k); nu, nv = 22, 16; v = []
        for i in range(nu + 1):
            for j in range(nv + 1):
                a, d = -1 + 2 * i / nu, j / nv; r = max(0, 1 - max(abs(a) ** 2.6, (max(0, .55 - d) / .55) ** 2.4)); v.append((x + a * (w / 2 + 2), y - h / 2 - 2 + d * (h + 1.4), H * .95 * r ** .6 + R.uniform(-.14, .14) * (r > .05)))
        k.mesh('huegel', v, [(i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j) for i in range(nu) for j in range(nv)], g, smooth=True)
        tonne(y + h / 2 - 1.6, y + h / 2 + .4, b, .3); k.box(x - w * .34, y + h / 2 + .2, w * .68, .5, 0, H * .72, st.blech(k, 0x5d6468, 'x', .6), .05)
        for s in (-1, 1): k.box(x + s * (w / 2 + .3) - .6, y + h / 2 - .4, 1.2, 4, 0, 2.6, b, .15)
        lueftung(k, x, y - h * .1, H * .9, .8); return
    m = st.blech(k, e, 'x', .45); dk = st.blech(k, st.hell(e, -.16), 'x', .45); tonne(y - h / 2, y + h / 2, m); nr = max(3, round(h / 2.1))
    for i in range(nr + 1): Y = y - h / 2 + .1 + (h - .5) * i / nr; tonne(Y, Y + .3, m, .2)                                  # its ribs
    for s in (-1, 1): k.box(x + s * w * .49 - .3, y - h / 2, .6, h, 0, .7, st.beton(k), 0)
    k.box(x - .6, y - h / 2 + .6, 1.2, h - 1.2, H - .1, H + .5, st.stahl(k), .1)
    for i in range(max(1, int(h // 9))): lueftung(k, x, y - h / 2 + h * (i + .5) / max(1, int(h // 9)), H + .3, .85 if w > 14 else .6)
    if w > 14:                       # strips of light in the vault
        j = 5; X0, Z0 = pr[j]; X1, Z1 = pr[j + 1]
        for sx in (1, -1):
            for i in range(nr // 2):
                Y = y - h / 2 + .7 + (h - .5) * (2 * i + .1) / nr; a = [(x + sx * (X0 - x), Y, Z0 + .3), (x + sx * (X1 - x), Y, Z1 + .3), (x + sx * (X1 - x), Y + 1.5, Z1 + .3), (x + sx * (X0 - x), Y + 1.5, Z0 + .3)]; k.mesh('licht', a, [(0, 1, 2, 3)], st.glas(k))
    if door is not False:            # gate leaves on rails before the front
        tonne(y + h / 2 - .3, y + h / 2 + .35, dk, .45); nb = 4 if w > 16 else 2; lw = w * .86 / nb
        for i in range(nb): k.box(x - w * .43 + i * lw + .06, y + h / 2 + .35 + (i % 2) * .4, lw - .12, .38, 0, z * .86, st.blech(k, 0x7b858c if i % 2 else 0x6d777f, 'x', .5), .03)
        k.box(x - w * .56, y + h / 2 + .3, w * 1.12, 1.1, z * .88, z * .88 + .35, st.stahl(k), .05); b = boden(k); b.flaeche(P4(x - w * .45, y + h / 2, w * .9, 3.4), 0x9fa4a6, 'beton', 4); b.flaeche(P4(x - w * .45, y + h / 2 + 2.6, w * .9, .5), 0xecbb3c, 'farbe')
        for s in (-1, 1): k.box(x + s * w * .3 - .5, y + h / 2 + 1.2, 1, .5, z * .88 + .3, z * .88 + .7, st.hellgrau(k), .05)
@teil('flat')
def flat(k, x, y, w, h, z, c, o=None):
    """A flat roof: parapet with its coping, sheets of felt or gravel, drains, hatches and machines. Small and low: a bunker's slab."""
    from teile._grund import unter_
    R = seed(k, x, y, w, h); P = P4(x - w / 2, y - h / 2, w, h); b = boden(k); lo, mi = b.unter(P); z0 = mi if .6 < mi < z else 0; e = st.echt(c); own = c >= OWN; A, B = x - w / 2, y - h / 2; b.fuss(P, z)
    rand = st.echt((o or {}).get('rim')) if (o or {}).get('rim') else (st.hell(e, .16) if not own else st.hell(e, .1)); t = min(.55, w * .06, h * .06); tief = min(1.1, (z - z0) * .3); mw = st.stoff(k, c) if own else st.beton(k, e, 'wandb'); mr = st.beton(k, rand, 'krone') if not own else st.stoff(k, rand)
    k.box(A, B, w, h, z0, z - tief, mw, .1)
    for q in ((A, B, w, t), (A, B + h - t, w, t), (A, B + t, t, h - 2 * t), (A + w - t, B + t, t, h - 2 * t)): k.box(*q, z - tief - .1, z, mr, .06)
    zz = z - tief + .02
    if min(w, h) < 5 or own and min(w, h) < 16:
        if min(w, h) >= 5:           # the owner's hatch: a plate with a frame, ribs and a round lid
            k.box(A + t + .5, B + t + .5, w - 2 * t - 1, h - 2 * t - 1, zz, zz + .3, mw, .08); r = min(w, h) * .2; k.dreh(x, y, [(r, zz), (r, zz + .75), (r * .85, zz + .95)], st.stahl(k), 24); k.dreh(x, y, [(r * .3, zz + .9), (r * .3, zz + 1.2)], st.dunkel(k), 12)
            for sx in (-1, 1): k.box(x + sx * w * .33 - .15, B + t + .7, .3, h - 2 * t - 1.4, zz + .25, zz + .5, mr, 0)
        return
    kies = R.random() < .35; m = k.mat('kies', 0x807a6e, rough=1, var=.3, scale=.6, dirtk=.4, bump=1, bscale=5) if kies else k.mat('dachpappe', 0x55575a if R.random() < .5 or z < 6 else 0x6f7073, rough=.92, var=.2, scale=.3, dirtk=.5, dirt=0x3a3832); 
    if own: kies, m = False, mw
    k.flach(P4(A + t, B + t, w - 2 * t, h - 2 * t), zz, m)
    if not kies:
        n = int(w / 2.6); s = k.mat('naht', 0x46484b, rough=.8, var=.2) if not own else mr
        for i in range(1, n): X = A + t + (w - 2 * t) * i / n; k.box(X - .06, B + t, .12, h - 2 * t, zz, zz + .06, s, 0)
    if z - z0 > 4 and w * h > 120:   # things that stand on it, where nothing else will
        lagen = [(A + w * u, B + h * v) for u in ((.2, .5, .8) if w < 50 else [(i + .5) / int(w / 14) for i in range(int(w / 14))]) for v in (.26, .74)]; R.shuffle(lagen); n = 0
        for X, Y in lagen:
            if n >= w * h / (70 if not own else 210) or not frei(k, X, Y, 2.6): continue
            n += 1; q = R.random()
            if q < .42: klima(k, X, Y, zz, .9)
            elif q < .62: lueftung(k, X, Y, zz, .7)
            elif q < .82: oberlicht(k, X, Y, 2.4, 2.4, zz + .3, zz + .3); k.box(X - 1.3, Y - 1.3, 2.6, 2.6, zz, zz + .35, st.hellgrau(k), .05)
            else: k.box(X - 1.2, Y - 1, 2.4, 2, zz, zz + 1.9, mr, .08); k.box(X - 1.4, Y - 1.2, 2.8, 2.4, zz + 1.9, zz + 2.1, st.hellgrau(k), .05)
        X = A + w - t - .8
        if frei(k, X, y, .8): k.rohr([(X, B + t + .6, zz + .3), (X, B + h - t - .6, zz + .3)], .18, st.stahl(k))
    for X, Y in ((A + t + .6, B + t + .6), (A + w - t - .6, B + h - t - .6)): k.dreh(X, Y, [(.3, zz), (.3, zz + .08)], st.dunkel(k), 10)
def saegedach(k, x, y, w, h, z, c):  # x, y: the corner. Teeth of a factory's roof: sheet up, glass down, gutters between
    e = st.echt(c); n = max(2, round(w / 8)); t = w / n; R = seed(k, x, y, w, h); H = z + 3.9; m = st.blech(k, e, 'x', .45); s = st.stahl(k); g = st.glas(k); r = st.hellgrau(k); wm = st.blech(k, 0x84898c, 'x', .5, name='wand')
    k.box(x + .1, y + .1, w - .2, h - .2, 0, z - .3, wm, 0); boden(k).fuss(P4(x, y, w, h), H)
    for i in range(n):
        a = x + i * t; f = a + .5; p = a + t * .66; q = a + t * .94
        blechbahn(k, (f, y - .2, z), (f, y + h + .2, z), (p, y + h + .2, H), (p, y - .2, H), m, .95, .15)
        k.mesh('glas', [(p, y, H - .1), (p, y + h, H - .1), (q, y + h, z + .15), (q, y, z + .15)], [(0, 1, 2, 3)], g); k.box(p - .35, y - .3, .75, h + .6, H - .05, H + .28, m, .08); k.box(q - .1, y - .2, a + t + .5 - q, h + .4, z - .4, z - .05, s, 0)
        nb = max(2, round(h / 2.6))
        for j in range(nb + 1): Y = y + h * j / nb; k.mesh('sprosse', [(p, Y - .09, H + .02), (p, Y + .09, H + .02), (q, Y + .09, z + .27), (q, Y - .09, z + .27)], [(0, 1, 2, 3)], r)
        u = (p + q) / 2; k.box(u - .08, y, .16, h, (H + z) / 2 + .02, (H + z) / 2 + .22, r, 0)
        for yy in (y, y + h): k.mesh('zahn', [(a, yy, z - .4), (a + t, yy, z - .4), (q, yy, z), (p, yy, H), (f, yy, z)], [(0, 1, 2, 3, 4)], wm)
        if R.random() < .55: lueftung(k, a + t * .36, y + h * R.uniform(.2, .8), z + 1.7, .75)
        elif h > 20 and R.random() < .5: klima(k, a + t * .33, y + h * R.uniform(.2, .8), z + 1.5, .8, 1.571)
    for yy in (y - .3, y + h + .05): k.box(x - .3, yy, w + .6, .28, z - 1.2, z + .1, s, .05)
    k.box(x + 1, y + h * .5 - .4, w - 2, .8, H + .3, H + .42, k.mat('laufsteg', 0x6a6d70, metal=.4, rough=.6), 0)
    for v in (-.45, .45): k.rohr([(x + 1, y + h * .5 + v, H + 1.2), (x + w - 1, y + h * .5 + v, H + 1.2)], .06, st.gelb(k))
