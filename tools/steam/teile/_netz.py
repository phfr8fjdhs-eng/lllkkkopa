"""Many small bodies in few objects, for towns: faces are collected per surface and become one mesh each at the end
(k.spaeter in kern.py), with their colour in an attribute. A town of 1000 parts is a dozen objects this way.

A surface is a family (FAM below: brick tiles, gravel roof, glass, lawn ...) that takes its colour from the face; a colour
from kern.OWN on puts the face into the owner's twin of the family. uv: metres (picture units) along and across the face,
for rows of tiles, seams, windows. Coordinates are those of the part (kern.py: y DOWN), k.M applies."""
import math, bpy
import numpy as np
from kern import OWN, tone
LIN = [((v / 255 + .055) / 1.055) ** 2.4 if v > 10 else v / 255 / 12.92 for v in range(256)]
TAU = math.tau

class Sh:                          # a tiny language for shader nodes
    def __init__(s, m): s.n, s.l = m.node_tree.nodes, m.node_tree.links; s.b = s.n['Principled BSDF']; s.m = m
    def set(s, sock, v):
        if hasattr(v, 'node'): s.l.new(v, sock)
        elif v is not None: sock.default_value = v
    def op(s, o, a, b=None, c=None):
        q = s.n.new('ShaderNodeMath'); q.operation = o
        for i, v in enumerate((a, b, c)): s.set(q.inputs[i], v)
        return q.outputs[0]
    def mul(s, a, b): return s.op('MULTIPLY', a, b)
    def add(s, a, b): return s.op('ADD', a, b)
    def fr(s, a): return s.op('FRACT', a)
    def lt(s, a, b): return s.op('LESS_THAN', a, b)
    def attr(s, name): q = s.n.new('ShaderNodeAttribute'); q.attribute_name = name; return q
    def noise(s, sc, det=2, vec=None, ro=.6):
        q = s.n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc; q.inputs['Detail'].default_value = det; q.inputs['Roughness'].default_value = ro; s.set(q.inputs['Vector'], vec or s.pos()); return q.outputs[0]
    def pos(s):
        if not hasattr(s, 'p'): s.p = s.n.new('ShaderNodeNewGeometry').outputs['Position']
        return s.p
    def map(s, v, a, b, c, d): q = s.n.new('ShaderNodeMapRange'); s.set(q.inputs[0], v); [s.set(q.inputs[i + 1], w) for i, w in enumerate((a, b, c, d))]; return q.outputs[0]
    def sc(s, c, k): q = s.n.new('ShaderNodeVectorMath'); q.operation = 'SCALE'; s.set(q.inputs[0], c); s.set(q.inputs['Scale'], k); return q.outputs[0]
    def mix(s, f, a, b):
        x = s.n.new('ShaderNodeMix'); x.data_type = 'RGBA'; s.set(x.inputs[0], f); s.set(x.inputs[6], a); s.set(x.inputs[7], b); return x.outputs[2]
    def uv(s):
        if not hasattr(s, 'q'): x = s.n.new('ShaderNodeSeparateXYZ'); s.l.new(s.attr('uv').outputs['Vector'], x.inputs[0]); s.q = (x.outputs[0], x.outputs[1])
        return s.q
    def rnd(s, a, b=0): q = s.n.new('ShaderNodeTexWhiteNoise'); q.noise_dimensions = '2D'; x = s.n.new('ShaderNodeCombineXYZ'); s.set(x.inputs[0], a); s.set(x.inputs[1], b); s.l.new(x.outputs[0], q.inputs['Vector']); return q.outputs['Value']
    def bump(s, h, st, d=.2): q = s.n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = st; q.inputs['Distance'].default_value = d; s.l.new(h, q.inputs['Height']); s.l.new(q.outputs[0], s.b.inputs['Normal'])
    def out(s, c, rough=.8, metal=0, spec=None):
        s.set(s.b.inputs['Base Color'], c); s.set(s.b.inputs['Roughness'], rough); s.b.inputs['Metallic'].default_value = metal
        if spec is not None: s.b.inputs['Specular IOR Level'].default_value = spec

def rgb(*c): return tuple(LIN[v] for v in c) + (1,)
def alter(s, c, k=.3, dirt=(58, 50, 40), g=.11):   # age: large patches lighter and darker, dirt gathered here and there
    a = s.sc(c, s.map(s.noise(.32, 3), .3, .7, .8, 1.16)); return s.mix(s.map(s.noise(g, 4, ro=.7), .5, .75, 0, k), a, rgb(*dirt)) if k else a
def f_matt(s, c): s.out(alter(s, c), .82)
def f_putz(s, c): s.out(alter(s, c, .16), .88)
def f_glatt(s, c): s.out(s.sc(c, s.map(s.noise(.5, 2), .3, .7, .88, 1.1)), .42, .25)
def f_lack(s, c): s.out(c, .22, .1); s.b.inputs['Coat Weight'].default_value = .4   # car paint
def f_ziegel(s, c):                # rows of tiles, v up the slope; no two alike, moss in the shade
    u, v = s.uv(); vv = s.op('DIVIDE', v, .85); row = s.op('FLOOR', vv); fv = s.fr(vv)
    uu = s.add(s.op('DIVIDE', u, .62), s.mul(row, .5)); r = s.rnd(s.op('FLOOR', uu), row)
    k = s.mul(s.map(r, 0, 1, .72, 1.22), s.map(fv, 0, .85, 1.18, .62)); k = s.mul(k, s.map(s.op('PINGPONG', uu, .5), 0, .22, .7, 1.04))
    s.out(alter(s, s.sc(c, k), .34, (52, 54, 34), .16), .78)
def f_blech(s, c):                 # standing seams down the slope (or along v on a flat roof)
    u, v = s.uv(); f = s.fr(s.op('DIVIDE', u, 1.25)); k = s.mix(s.lt(f, .16), (1, 1, 1, 1), (1.5, 1.5, 1.5, 1)); k = s.mix(s.op('COMPARE', f, .24, .08), k, (.55, .55, .55, 1))
    q = s.n.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY'; s.l.new(k, q.inputs[0]); s.l.new(c, q.inputs[1]); s.out(alter(s, q.outputs[0], .25, (70, 52, 38)), .42, .35)
def f_kies(s, c):                  # gravel or bitumen in sheets, stains where water stands
    u, v = s.uv(); k = s.map(s.noise(4, 2), .3, .7, .78, 1.2); k = s.mul(k, s.map(s.lt(s.fr(s.op('DIVIDE', v, 2.6)), .07), 0, 1, 1, .74)); a = s.sc(c, k)
    a = s.mix(s.map(s.noise(.22, 4, ro=.7), .52, .66, 0, .45), a, s.sc(c, .5)); s.out(s.sc(a, s.map(s.noise(.35, 2), .3, .7, .86, 1.12)), .92)
def f_glas(s, c):                  # a roof of glass: panes in frames, some brighter, the sky in them
    u, v = s.uv(); a, b = s.op('DIVIDE', u, 1.7), s.op('DIVIDE', v, 1.7); r = s.rnd(s.op('FLOOR', a), s.op('FLOOR', b)); f = s.op('MAXIMUM', s.lt(s.fr(a), .13), s.lt(s.fr(b), .13))
    k = s.sc(c, s.map(r, 0, 1, .55, 1.25)); s.out(s.mix(f, k, rgb(150, 156, 160)), s.map(f, 0, 1, .1, .5), .1, .7)
def f_fassade(s, c):               # a curtain wall: posts, floors, dark panes between
    u, v = s.uv(); a, b = s.op('DIVIDE', u, 1.15), s.op('DIVIDE', v, 3.1); r = s.rnd(s.op('FLOOR', a), s.op('FLOOR', b)); f = s.op('MAXIMUM', s.lt(s.fr(a), .3), s.lt(s.fr(b), .22))
    s.out(s.mix(f, s.sc(c, s.map(r, 0, 1, .22, .75)), s.sc(c, 1.25)), s.map(f, 0, 1, .08, .5), .25, .8)
def f_pflaster(s, c):              # slabs
    u, v = s.uv(); a, b = s.op('DIVIDE', u, 1.5), s.op('DIVIDE', v, 1.5); b2 = s.op('FLOOR', b); a = s.add(a, s.mul(b2, .5)); r = s.rnd(s.op('FLOOR', a), b2); f = s.op('MAXIMUM', s.lt(s.fr(a), .11), s.lt(s.fr(b), .11))
    s.out(alter(s, s.sc(c, s.mul(s.map(r, 0, 1, .87, 1.1), s.map(f, 0, 1, 1, .7))), .3, (74, 68, 56)), .88)
def f_asphalt(s, c): a = s.sc(c, s.map(s.noise(.5, 4, ro=.7), .3, .7, .72, 1.3)); s.out(s.mix(s.map(s.noise(.13, 2), .55, .6, 0, .35), a, s.sc(c, .62)), .9)
def f_wasser(s, c): s.out(s.sc(c, s.map(s.noise(.25, 2), .3, .7, .7, 1.25)), .07, 0, .8); s.bump(s.noise(1.6, 3), .35, .15)
def f_schnee(s, c): s.out(s.sc(c, s.map(s.noise(.4, 3), .3, .7, .88, 1.04)), .75); s.bump(s.noise(.9, 3), .5, .5)
def saum(s, h): a = s.col.outputs['Alpha']; s.set(s.b.inputs['Alpha'], s.mul(s.map(s.add(a, s.mul(s.add(h, -.5), 1.1)), .32, .62, 0, 1), s.map(a, .8, 1, .58, 1)))   # how much of the land it covers (alpha of the face); its edge breaks up into tufts, and up to .8 the colour of the land comes through
def f_gras(s, c):                  # lawn and land: tufts, dry patches
    h = s.noise(1.5, 4, ro=.75); k = s.mul(s.map(h, .28, .72, .55, 1.45), s.map(s.noise(.16, 3), .3, .7, .8, 1.2))
    q = s.n.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY'; s.l.new(c, q.inputs[0]); q.inputs[1].default_value = (1.32, 1.02, .8); d = s.mix(s.map(s.noise(.28, 4, ro=.7), .5, .7, 0, .8), c, q.outputs[0])
    s.out(s.sc(d, k), 1, 0, .1); saum(s, h); s.bump(h, .6, .4)
def f_sand(s, c): h = s.noise(1.1, 4, ro=.7); s.out(s.sc(c, s.mul(s.map(h, .3, .7, .84, 1.14), s.map(s.noise(.14, 3), .3, .7, .86, 1.12))), 1, 0, .1); saum(s, h); s.bump(h, .35, .4)
def f_schneeland(s, c): h = s.noise(.8, 4, ro=.65); s.out(s.sc(c, s.map(s.noise(.2, 3), .3, .7, .88, 1.04)), .8); saum(s, h); s.bump(h, .5, .6)
def f_licht(s, c): s.out(c, .5); s.set(s.b.inputs['Emission Color'], c); s.b.inputs['Emission Strength'].default_value = .5
FAM = {n[2:]: f for n, f in list(globals().items()) if n.startswith('f_')}

class Netz:
    """The faces of a town, by surface. n.fl(fam, colour, [(x, y, z) ...], uv) adds one face."""
    def __init__(n, k): n.k, n.d = k, {}; k.spaeter.append(n.fertig)
    def topf(n, fam, c):
        own = c >= OWN; q = n.d.get((fam, own))
        if q is None: q = n.d[(fam, own)] = ([], [], [], [])   # vertices, corners per face, colours, uv
        if own: g = max(.12, min(.95, .62 + (c - OWN - 128) / 128 * .4)); return q, (g, g, g, 1)
        return q, (LIN[c >> 16 & 255], LIN[c >> 8 & 255], LIN[c & 255], 1)
    def fl(n, fam, c, p, uv=None, alpha=None):
        (V, F, C, U), col = n.topf(fam, c); m = n.k.M; a, b, d = m[0], m[1], m[2]
        for x, y, z in p: V.append((a[0] * x + a[1] * y + a[2] * z + a[3], b[0] * x + b[1] * y + b[2] * z + b[3], d[2] * z + d[3]))
        F.append(len(p)); C.append(col if alpha is None else col[:3] + (alpha,)); U.extend(uv or [(q[0], q[1]) for q in p])
    # ------------------------------------------------ bodies
    def ring(n, fam, c, A, B, za, zb, uvz=False):   # the wall between two outlines with as many points each
        m = len(A); u = 0
        for i in range(m):
            j = (i + 1) % m; p, q, r, s = A[i], A[j], B[j], B[i]; l = math.hypot(q[0] - p[0], q[1] - p[1])
            n.fl(fam, c, [(*p, za), (*q, za), (*r, zb), (*s, zb)], [(u, 0), (u + l, 0), (u + l, abs(zb - za) if uvz else 1), (u, abs(zb - za) if uvz else 1)]); u += l
    def deck(n, fam, c, P, z, uv=None): n.fl(fam, c, [(x, y, z) for x, y in P], uv)
    def saeule(n, fam, c, P, z0, z1, ch=.12, deck=None, dc=None):   # upright on the outline P (convex), its upper edge broken
        if ch: Q = ein(P, ch); n.ring(fam, c, P, P, z0, z1 - ch); n.ring(fam, c, P, Q, z1 - ch, z1)
        else: Q = P; n.ring(fam, c, P, P, z0, z1)
        n.deck(deck or fam, c if dc is None else dc, Q, z1)
    def box(n, fam, c, x, y, w, h, z0, z1, ch=.12, deck=None, dc=None): n.saeule(fam, c, [(x, y), (x + w, y), (x + w, y + h), (x, y + h)], z0, z1, min(ch, w * .3, h * .3), deck, dc)
    def mbox(n, fam, c, x, y, w, h, z0, z1, ch=.12, deck=None, dc=None): n.box(fam, c, x - w / 2, y - h / 2, w, h, z0, z1, ch, deck, dc)
    def zyl(n, fam, c, x, y, r, z0, z1, ch=.12, m=20, r1=None, deck=None, dc=None):
        if r1 is None: n.saeule(fam, c, kreis(x, y, r, m), z0, z1, ch, deck, dc)
        else: n.ring(fam, c, kreis(x, y, r, m), kreis(x, y, r1, m), z0, z1); n.deck(deck or fam, c if dc is None else dc, kreis(x, y, r1, m), z1)
    def kuppel(n, fam, c, x, y, r, z, m=24, f=.85, st=7):
        q = [(r * math.cos(a / st * TAU / 4), z + r * f * math.sin(a / st * TAU / 4)) for a in range(st + 1)]
        for (r0, z0), (r1, z1) in zip(q, q[1:]): n.ring(fam, c, kreis(x, y, r0, m), kreis(x, y, max(r1, .01), m), z0, z1)
    def kegel(n, fam, c, x, y, r, z0, z1, m=4, a=TAU / 8): P = kreis(x, y, r, m, a); [n.fl(fam, c, [(*P[i], z0), (*P[(i + 1) % m], z0), (x, y, z1)], [(0, 0), (r * 1.4, 0), (r * .7, r * 1.4)]) for i in range(m)]
    def linie(n, fam, c, x0, y0, x1, y1, w, z, z1=None):
        l = math.hypot(x1 - x0, y1 - y0) or 1; a, b = -(y1 - y0) / l * w / 2, (x1 - x0) / l * w / 2; P = [(x0 + a, y0 + b), (x1 + a, y1 + b), (x1 - a, y1 - b), (x0 - a, y0 - b)]
        if z1 is None: n.deck(fam, c, P, z, [(0, 0), (l, 0), (l, w), (0, w)])
        else: n.saeule(fam, c, P, z, z1, min(.08, w * .3))
    def mast(n, c, x, y, r, z0, z1): n.zyl('glatt', c, x, y, r, z0, z1, 0, 6, r * .5)
    def streifen(n, fam, c, q, w, z):   # a band along points [x, y, x, y ...] with joints
        P = [(q[i], q[i + 1]) for i in range(0, len(q) - 1, 2)]; L, R = [], []; m = len(P)
        for i, (x, y) in enumerate(P):
            a, b = P[max(0, i - 1)], P[min(m - 1, i + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; u, v = -(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2; L.append((x + u, y + v)); R.append((x - u, y - v))
        for i in range(m - 1): n.deck(fam, c, [L[i], L[i + 1], R[i + 1], R[i]], z)
    # ------------------------------------------------ to Blender
    def fertig(n):
        k = n.k
        for (fam, own), (V, F, C, U) in n.d.items():
            if not F: continue
            v = np.array(V, dtype=np.float32); f = np.array(F, dtype=np.int32); st = np.concatenate([[0], np.cumsum(f)[:-1]]).astype(np.int32)
            k.flaechen('netz_' + fam, v, np.arange(len(v), dtype=np.int32), st, stoff(k, fam, own), np.repeat(np.array(C, dtype=np.float32), f, axis=0), np.array(U, dtype=np.float32))
        n.d = {}

def stoff(k, fam, own=False):
    key = ('netz', fam, own)
    if key in k.mats: return k.mats[key]
    m = bpy.data.materials.new('n_' + fam + ('_own' if own else '')); m.use_nodes = True; s = Sh(m); s.col = s.attr('col'); FAM[fam](s, s.col.outputs['Color'])
    if own: k.aov(m, 'own', 1)
    k.mats[key] = m; return m
def netz(k):
    if not getattr(k, 'netz', None): k.netz = Netz(k)
    return k.netz
def kreis(x, y, r, m=20, a=0): return [(x + r * math.cos(a + TAU * i / m), y + r * math.sin(a + TAU * i / m)) for i in range(m)]
def ein(P, d):                     # a convex outline, d further in
    m = len(P); A = sum(P[i][0] * P[(i + 1) % m][1] - P[(i + 1) % m][0] * P[i][1] for i in range(m)); s = 1 if A > 0 else -1; Q = []
    for i in range(m):
        a, b, c = P[i - 1], P[i], P[(i + 1) % m]; e = []
        for p, q in ((a, b), (b, c)): l = math.hypot(q[0] - p[0], q[1] - p[1]) or 1; e.append((-(q[1] - p[1]) / l * s, (q[0] - p[0]) / l * s))
        t = 1 + e[0][0] * e[1][0] + e[0][1] * e[1][1]; Q.append((b[0] + (e[0][0] + e[1][0]) * d / max(t, .3), b[1] + (e[0][1] + e[1][1]) * d / max(t, .3)))
    return Q
