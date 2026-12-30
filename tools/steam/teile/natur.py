"""Trees, bushes and hedges for every place (doku/steam/stand.md). A crown is some thousand small leaf cards whose light
is that of a round body; a few forms are built once (k.protos) and stand hundreds of times, each turned, sized and
coloured a little differently. Kinds: 0 temperate, 1 palms, 2 firs under snow."""
import math, random, bpy
import numpy as np
from mathutils import Matrix
from kern import teil
from teile._netz import Sh, LIN
TAU = math.tau

def laub(k):                       # the surface of all leaves: colour from the card, a shade of its own for each tree
    m = k.mats.get('laub')
    if m: return m
    m = k.mats['laub'] = bpy.data.materials.new('laub'); m.use_nodes = True; s = Sh(m); c = s.attr('col').outputs['Color']; r = s.n.new('ShaderNodeObjectInfo').outputs['Random']
    q = s.n.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY'; s.l.new(c, q.inputs[0]); s.l.new(s.mix(r, (.8, .92, .85, 1), (1.32, 1.12, .95, 1)), q.inputs[1]); s.out(q.outputs[0], .62, 0, .25); return m
class Blatt:                       # collects cards: middle, size, normal of the light, colour
    def __init__(b, seed): b.R = random.Random(seed); b.v, b.n, b.c = [], [], []
    def karte(b, x, y, z, s, n, c, lang=None):   # lang: a direction, the card is a narrow leaf along it
        R = b.R; j = R.uniform(.75, 1.25); c = [LIN[c >> h & 255] * j for h in (16, 8, 0)] + [1]
        if lang:
            dx, dy, dz = lang; l = math.hypot(dx, dy) or 1; a, q = -dy / l * s, dx / l * s
            P = [(x - a, y - q, z), (x + a, y + q, z), (x + dx + a * .2, y + dy + q * .2, z + dz), (x + dx - a * .2, y + dy - q * .2, z + dz)]
        else: P = [(x + R.gauss(0, s), y + R.gauss(0, s), z + R.gauss(0, s)) for _ in range(4)]
        if sum(P[i][0] * P[(i + 1) % 4][1] - P[(i + 1) % 4][0] * P[i][1] for i in range(4)) < 0: P.reverse()   # its face up, as its light
        b.v += P; b.n += [n] * 4; b.c += [c] * 4
    def ball(b, x, y, z, r, f, n, s, cs, flach=.85):
        R = b.R
        for _ in range(n):
            a = R.uniform(0, TAU); h = R.uniform(-.35, 1); q = math.sqrt(1 - h * h); d = R.uniform(.82, 1.06); w = (q * math.cos(a), q * math.sin(a), h)
            b.karte(x + r * d * w[0], y + r * d * w[1], z + r * flach * d * w[2], s, (w[0] + x * f + R.gauss(0, .22), w[1] + y * f + R.gauss(0, .22), max(.15, w[2]) + .25), R.choice(cs))
    def mesh(b, k, name):
        me = bpy.data.meshes.new(name); n = len(b.v); me.vertices.add(n); me.vertices.foreach_set('co', np.array(b.v, dtype=np.float32).ravel()); me.loops.add(n); me.loops.foreach_set('vertex_index', np.arange(n, dtype=np.int32)); me.polygons.add(n // 4); me.polygons.foreach_set('loop_start', np.arange(0, n, 4, dtype=np.int32))
        me.attributes.new('col', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', np.array(b.c, dtype=np.float32).ravel()); me.materials.append(laub(k)); me.update(calc_edges=True)
        N = np.array(b.n, dtype=np.float32); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-6; me.normals_split_custom_set(N.tolist()); return me
GRUEN = [(0x3d5a22, 0x4b6b28, 0x5d7d30), (0x2f4d20, 0x3a5c26, 0x49702e), (0x55702c, 0x6a8433, 0x7d943c), (0x30491f, 0x43602a, 0x3a5a2c), (0x5c5a26, 0x7a7430, 0x6b7a30), (0x3f6330, 0x55803a, 0x4a7234)]
def krone(b, v):                   # a broad crown: one large ball, smaller ones round it, gaps between
    R = b.R; cs = GRUEN[v % 6]; dk = [0x26381a, 0x2c421c]; b.ball(0, 0, .8, .62, 0, 420, .075, cs + tuple(dk)); m = R.randint(6, 9)
    for i in range(m): a = TAU * i / m + R.uniform(-.3, .3); d = R.uniform(.42, .68); b.ball(d * math.cos(a), d * math.sin(a), R.uniform(.62, .95), R.uniform(.3, .44), .5, 230, .062, cs)
    for _ in range(4): a = R.uniform(0, TAU); d = R.uniform(.05, .32); b.ball(d * math.cos(a), d * math.sin(a), R.uniform(1.15, 1.4), R.uniform(.26, .4), .3, 170, .06, cs[1:])
def tanne(b, v, schnee=False):     # a fir from above: storeys of branches, each shorter than the one below
    R = b.R; cs = [(0x23402a, 0x2c4d2f, 0x35593a), (0x1f3a2c, 0x294a36, 0x335a40), (0x34502c, 0x3d5c30, 0x46683a)][v % 3]; L = 8
    for i in range(L):
        q = i / (L - 1); r = (1 - q) ** .85 * .92 + .1; z = .35 + q * 2.1; m = round(7 + 4 * (1 - q)); a0 = R.uniform(0, 6)
        for j in range(m):
            a = a0 + TAU * j / m + R.uniform(-.12, .12); rr = r * R.uniform(.82, 1.1); st = max(3, round(rr * 13))
            for t in range(st):
                d = rr * (t + .6) / st; br = .13 * (1 - t / st) + .03
                for _ in range(3 if not schnee else 4):
                    e = R.uniform(-br, br); x, y = d * math.cos(a) - e * math.sin(a), d * math.sin(a) + e * math.cos(a); w = schnee and R.random() < .06 + .62 * abs(math.sin(j * 2.4 + i)) * (.3 + t / st * .7)
                    b.karte(x, y, z - d * .32 + (.05 if w else 0) + R.uniform(-.02, .02), .045 if not w else .05, (math.cos(a) * .7 + R.gauss(0, .15), math.sin(a) * .7 + R.gauss(0, .15), .75), R.choice((0xe6edf4, 0xd5e0ec, 0xf2f5f8)) if w else R.choice(cs))
def palme(b, v):
    R = b.R; m = 11 + v % 3 * 2; cs = [(0x36501e, 0x46622a, 0x5c7434), (0x3c5426, 0x4e682e, 0x68803c), (0x2f4a22, 0x3e5c2a, 0x547030)][v % 3]
    for j in range(m):
        a = (TAU * j / (m - 4) if j < m - 4 else TAU * (j + .5) / 4) + R.uniform(-.15, .15); l = R.uniform(.85, 1.2) * (1 if j < m - 4 else .62); hi = 2.3 + (.2 if j >= m - 4 else 0); c, s = math.cos(a), math.sin(a); st = 13; old = R.random() < .06
        for t in range(st):
            q = (t + 1) / st; d = l * q; z = hi + .28 * math.sin(q * 2.2) - .62 * q * q; ll = .27 * math.sin(math.pi * min(1, q * .86 + .16)) + .05
            for sd in (-1, 1):
                dx, dy = c * .62 - s * sd, s * .62 + c * sd; g = ll / 1.18
                b.karte(d * c, d * s, z, .024, (c * .35 - s * sd * .5, s * .35 + c * sd * .5, .85), R.choice((0x8a7440, 0x76613a)) if old else R.choice(cs), (dx * g, dy * g, -.1 * ll))
    for t in range(40): b.karte(R.gauss(0, .015) + .006 * t, .004 * t, 2.3 - t * .057, .055, (-.5, .5, .7), 0x7a6444)
    for i in range(12): b.karte(R.gauss(0, .07), R.gauss(0, .07), 2.36, .05, (0, 0, 1), R.choice((0x6d4a22, 0x8f6a2c)))
def strauch(b, v): cs = [GRUEN[1], GRUEN[0], (0x5d5030, 0x6c6034, 0x57632c), (0x5a6b3a, 0x7a8a4a, 0x6b7a40)][v % 4]; [b.ball(b.R.gauss(0, .38), b.R.gauss(0, .38), b.R.uniform(.25, .6), b.R.uniform(.35, .6), .4, 90, .1, cs) for _ in range(5)]
def heckst(b, v):                  # a piece of clipped hedge, 2 long, 1 wide, 1 high
    cs = GRUEN[v % 2]
    for _ in range(420):
        f = b.R.random(); x, y = b.R.uniform(-1, 1), b.R.uniform(-.5, .5); z = 1
        if f < .3: y = b.R.choice((-.5, .5)); z = b.R.uniform(.1, 1)
        b.karte(x, y + b.R.gauss(0, .03), z + b.R.gauss(0, .04), .09, (b.R.gauss(0, .25), y * 1.2, 1), b.R.choice(cs))
def kahl(b, v):                    # a leafless tree in snow: twigs
    R = b.R
    def ast(x, y, z, a, l, w, t):
        dx, dy = l * math.cos(a), l * math.sin(a); b.karte(x, y, z, w, (0, 0, 1), R.choice((0x5a4a3c, 0x6b5a48, 0xd9e0e8)), (dx, dy, l * .5))
        if t: [ast(x + dx * q, y + dy * q, z + l * .5 * q, a + R.uniform(-.9, .9), l * R.uniform(.5, .75), w * .62, t - 1) for q in (.55, .8, 1)]
    for i in range(6): ast(0, 0, .5, TAU * i / 6 + R.uniform(-.3, .3), .5, .035, 3)
BAU = dict(krone=(krone, 7), tanne=(tanne, 3), schneetanne=(lambda b, v: tanne(b, v, True), 4), palme=(palme, 4), strauch=(strauch, 4), hecke=(heckst, 2), kahl=(kahl, 2))
def form(k, art, v):
    q = k.protos.get((art, v))
    if q is None: b = Blatt(v * 31 + len(art) * 7); BAU[art][0](b, v); q = k.protos[(art, v)] = b.mesh(k, art)
    return q
def setz(k, art, x, y, r, hoch=1, R=None, v=None, z=0, ang=None):
    R = R or k.R; v = R.randrange(BAU[art][1]) if v is None else v
    return k.setze(form(k, art, v), M=Matrix.Translation((x, y, z)) @ Matrix.Rotation(R.uniform(0, TAU) if ang is None else ang, 4, 'Z') @ Matrix.Diagonal((r, r, r * hoch, 1)))
@teil('tree')
def baum(k, x, y, r, kind=None, R=None, z=0):
    R = R or k.R; kind = kind if kind is not None else 0; r *= R.uniform(.92, 1.18)
    if kind == 1: return setz(k, 'palme', x, y, r * 1.35, R.uniform(.55, .85), R, z=z)
    if kind == 2: return setz(k, 'kahl', x, y, r * 1.1, 1, R, z=z) if R.random() < .14 else setz(k, 'schneetanne', x, y, r * 1.12, 1.15, R, z=z)
    f = R.random()
    if f < .2: return setz(k, 'tanne', x, y, r * 1.02, 1.25, R, z=z)
    v = R.randrange(7); return setz(k, 'krone', x, y, r * 1.06, R.uniform(1.1, 1.45), R, R.choice((0, 1, 3, 5)) if v in (4, 2) and R.random() < .6 else v, z)
def busch(k, x, y, r, typ=0, R=None, z=0): return setz(k, 'strauch', x, y, r, .9, R, None if typ != 1 else 3, z)
def hecke(k, x0, y0, x1, y1, w=1, h=1.3, R=None, z=0):
    R = R or k.R; l = math.hypot(x1 - x0, y1 - y0); n = max(1, round(l / 2)); a = math.atan2(y1 - y0, x1 - x0)
    for i in range(n):
        q = (i + .5) / n; k.setze(form(k, 'hecke', R.randrange(2)), M=Matrix.Translation((x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, z)) @ Matrix.Rotation(a + (math.pi if R.random() < .5 else 0), 4, 'Z') @ Matrix.Diagonal((l / n / 2, w, h, 1)))
