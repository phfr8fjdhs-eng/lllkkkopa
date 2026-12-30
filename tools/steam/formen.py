"""Shapes for ships, planes and vehicles of the Steam version, on top of kern.py: surfaces whose plates and dirt sit on the
part (they turn with it), bodies laid through stations, wings, slanted blocks, and markings that lie on whatever is below.
Bow and nose at +x, y to starboard (down on the screen), z up, as the painter has it."""
import bpy, bmesh, math
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from kern import OWN, lin, tone
O = OWN + 128
TAU = math.pi * 2

# ---------------------------------------------------------------- surfaces
def stoff(k, c, rough=.5, metal=0, var=.12, schmutz=.3, platten=None, fuge=.55, planken=0, rillen=0, emit=0, sc=.12, streif=0, bump=0, ton=0, tarn=()):
    """c: colour or the owner's. platten (l, b): plates with seams and slightly different tones; planken: width of planks along x;
    tarn: camouflage, ((colour, scale, how much 0..1, seed), ...); rillen: ribs across x, so many units apart; streif: streaks of dirt along x; emit: glows."""
    key = ('E', c, rough, metal, var, schmutz, platten, fuge, planken, rillen, emit, sc, streif, bump, ton, tarn)
    if key in k.mats: return k.mats[key]
    own = c >= OWN
    if own: g = max(.08, min(.95, .5 + (c - OWN - 128) / 128 * .45)); base = [g, g, g, 1]
    else: base = lin(c)
    m = bpy.data.materials.new('e%x' % c); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; tc = n.new('ShaderNodeTexCoord')
    def mix(f, a, z, art='MIX'):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = art
        for i, v in ((0, f), (6, a), (7, z)):
            if hasattr(v, 'node'): l.new(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[2]
    def noise(sc, det, ro, strecken=None):
        src = tc.outputs['Object']
        if strecken: q = n.new('ShaderNodeMapping'); q.inputs['Scale'].default_value = strecken; l.new(src, q.inputs[0]); src = q.outputs[0]
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = ro; l.new(src, t.inputs['Vector']); return t.outputs[0]
    def ramp(src, a, z, hi=1, lo=0):
        r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value = a; r.inputs[2].default_value = z; r.inputs[3].default_value = lo; r.inputs[4].default_value = hi; l.new(src, r.inputs[0]); return r.outputs[0]
    f = lambda q: [min(1, v * q) for v in base[:3]] + [1]
    a = mix(ramp(noise(sc, 5, .6), .32, .68), f(1 - var), f(1 + var))
    for tc_, ts, wie, sa in tarn:     # soft-edged fields seen from above, the same through all parts
        q = n.new('ShaderNodeMapping'); q.inputs['Location'].default_value = (sa * 7.3, sa * 3.1, 0); q.inputs['Scale'].default_value = (.75, 1.1, 0); l.new(tc.outputs['Object'], q.inputs[0]); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = ts; t.inputs['Detail'].default_value = 1.2; t.inputs['Roughness'].default_value = .4; l.new(q.outputs[0], t.inputs['Vector']); e_ = .5 + (.5 - wie) * .42
        a = mix(ramp(t.outputs[0], e_ - .006, e_ + .006), a, mix(ramp(noise(sc, 5, .6), .32, .68), [v * (1 - var) for v in lin(tc_)[:3]] + [1], [v * (1 + var) for v in lin(tc_)[:3]] + [1]))
    if platten or planken:
        t = n.new('ShaderNodeTexBrick'); p = platten or (planken * 9, planken); t.offset = .5; t.inputs['Scale'].default_value = 1; t.inputs['Brick Width'].default_value = p[0]; t.inputs['Row Height'].default_value = p[1]; t.inputs['Mortar Size'].default_value = .07 if platten else .06; t.inputs['Mortar Smooth'].default_value = .4
        d = ton or (.09 if platten else .16); t.inputs['Color1'].default_value = (1 - d, 1 - d, 1 - d, 1); t.inputs['Color2'].default_value = (1, 1, 1, 1); t.inputs['Mortar'].default_value = (1 - fuge,) * 3 + (1,)
        q = n.new('ShaderNodeMapping'); q.inputs['Location'].default_value = (.37, .21 if platten else 0, 0); l.new(tc.outputs['Object'], q.inputs[0]); l.new(q.outputs[0], t.inputs['Vector']); a = mix(1, a, t.outputs[0], 'MULTIPLY')
    if rillen:
        s = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], s.inputs[0]); w = n.new('ShaderNodeMath'); w.operation = 'PINGPONG'; w.inputs[1].default_value = rillen / 2; l.new(s.outputs[0], w.inputs[0]); a = mix(ramp(w.outputs[0], rillen * .12, rillen * .38), f(.62) , a)
    if schmutz: a = mix(ramp(noise(.16, 8, .7), .5, .78, schmutz), a, [v * .3 for v in base[:3]] + [1] if own else lin(0x3a332c))
    if streif: a = mix(ramp(noise(1.1, 3, .6, (.09, 1.4, 1)), .52, .75, streif), a, [v * .35 for v in base[:3]] + [1] if own else lin(0x2b2724))
    l.new(a, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if bump: q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .3; l.new(noise(2.5, 5, .6), q.inputs['Height']); l.new(q.outputs[0], b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value = base; b.inputs['Emission Strength'].default_value = emit; k.aov(m, 'glut', 1)
    if own: k.aov(m, 'own', 1)
    k.mats[key] = m; return m
def glas(k, c=0x16262f): return stoff(k, c, rough=.08, metal=.35, var=.05, schmutz=0)
def dunkel(k, c=0x15171a): return stoff(k, c, rough=.85, var=.1, schmutz=0)

# ---------------------------------------------------------------- frame
def punkt(k, art, x, y, z=0):       # an anchor of the unit for effects (schraube, schlot, duese, bug), in its own frame, y to starboard
    q = k.M @ Vector((x, y, z)); getattr(k, 'punkte', None) or setattr(k, 'punkte', {}); k.punkte.setdefault(art, []).append([round(q.x, 1), round(-q.y, 1)])
def anfang(k): k.ab = len(k.col.objects); k.bvh = None; k.nm = 0      # a new model: markings only fall on what is built from here on
def mass(k, s, fn, sz=None):                                  # built s times as large
    old = k.M; k.M = old @ Matrix.Diagonal((s, s, sz or s, 1))
    try: fn()
    finally: k.M = old
def beide(fn):                                                # for both sides
    for s in (-1, 1): fn(s)

# ---------------------------------------------------------------- bodies
def netz(k, ringe, m, zu=True, glatt=True, kappen=(True, True), bev=0):
    """A skin over rings of the same number of points [(x, y, z), ...]."""
    N = len(ringe[0]); v = [p for r in ringe for p in r]; f = []
    for j in range(len(ringe) - 1):
        for i in range(N if zu else N - 1): f.append((j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i))
    if kappen[0]: f.append(tuple(range(N)))
    if kappen[1]: f.append(tuple((len(ringe) - 1) * N + i for i in range(N)))
    return k.mesh('netz', v, f, m, smooth=glatt, bev=bev)
def leib(k, stationen, m, n=22, y=0, e=1):
    """A fuselage: stations (x, half width, middle height, half height[, exponent: 1 round, less: boxier])."""
    R = []
    if len(stationen) > 2:             # smooth between the stations, never beyond them
        S = [tuple(q[:4]) + (q[4] if len(q) > 4 else e,) for q in stationen]; T = []
        for i in range(len(S) - 1):
            p = [S[max(0, i - 1)], S[i], S[i + 1], S[min(len(S) - 1, i + 2)]]; dx = p[2][0] - p[1][0]; T.append(S[i])
            if abs(dx) < 1.5: continue
            for u in (.25, .5, .75):
                r = [p[1][0] + dx * u]
                for j in range(1, 5):
                    f = lambda a, b: (b[j] - a[j]) / ((b[0] - a[0]) or 1e-6); d0, d1, d2 = f(p[0], p[1]) if i else None, f(p[1], p[2]), f(p[2], p[3]) if i < len(S) - 2 else None
                    m1 = d1 if d0 is None else 0 if d0 * d1 <= 0 else 2 * d0 * d1 / (d0 + d1); m2 = d1 if d2 is None else 0 if d1 * d2 <= 0 else 2 * d1 * d2 / (d1 + d2)
                    r.append((2 * u ** 3 - 3 * u * u + 1) * p[1][j] + (u ** 3 - 2 * u * u + u) * dx * m1 + (3 * u * u - 2 * u ** 3) * p[2][j] + (u ** 3 - u * u) * dx * m2)
                T.append(tuple(r))
        stationen = T + [S[-1]]
    for s in stationen:
        x, w, z, h = s[:4]; q = s[4] if len(s) > 4 else e; r = []
        for i in range(n):
            a = TAU * i / n; c, d = math.cos(a), math.sin(a); r.append((x, y + math.copysign(abs(c) ** q, c) * max(w, .02), z + math.copysign(abs(d) ** q, d) * max(h, .02)))
        R.append(r)
    return netz(k, R, m)
PROFIL = [(0, 0), (.04, .5), (.14, .85), (.32, 1), (.6, .72), (.85, .3), (1, .04)]
def fluegel(k, st, m, seiten=(-1, 1)):
    """A wing or tailplane: stations (y, x of the leading edge, x of the trailing edge, height, half thickness), root to tip."""
    for sd in seiten:
        R = []
        for y, a, z, h, t in st: R.append([(a + (z - a) * u, sd * y, h + t * v) for u, v in PROFIL] + [(a + (z - a) * u, sd * y, h - t * .6 * v) for u, v in reversed(PROFIL[1:-1])])
        netz(k, R, m)
def finne(k, y, pts, m, kipp=0, dick=.35):
    """A fin: pts [(x, height)...], standing at y, leaning outwards by kipp per unit of height."""
    v = [(x, y + kipp * (z - pts[0][1]) + s * dick, z) for s in (-.5, .5) for x, z in pts]; n = len(pts)
    k.mesh('finne', v, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, bev=.08)
def schraeg(k, unten, oben, z0, z1, m, bev=.12):               # a block between two outlines of the same number of points
    n = len(unten); v = [(x, y, z0) for x, y in unten] + [(x, y, z1) for x, y in oben]
    return k.mesh('schraeg', v, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, bev=bev)
def ecken(x0, x1, w, c, ch=None):                              # a rectangle with cut corners: c at the front, ch behind
    h = c * .5 if ch is None else ch; return [(x0 + h, -w), (x1 - c, -w), (x1, -w + c), (x1, w - c), (x1 - c, w), (x0 + h, w), (x0, w - h), (x0, -w + h)]
def block(k, x0, x1, w, z0, z1, m, c=.8, ch=None, eng=.25, y=0, bev=.12):
    a = ecken(x0, x1, w, c, ch); b = ecken(x0 + eng, x1 - eng, w - eng, max(.05, c - eng * .3), ch); return schraeg(k, [(p, q + y) for p, q in a], [(p, q + y) for p, q in b], z0, z1, m, bev)
def zyl(k, x, y, r, z0, z1, m, n=24, r1=None): return k.dreh(x, y, [(r, z0), (r if r1 is None else r1, z1)], m, n)
def stab(k, a, b, r, m): return k.rohr([a, b], r, m)
def kasten(k, x, y, l, b, z0, z1, m, bev=.1): return k.box(x - l / 2, y - b / 2, l, b, z0, z1, m, bev)   # by its middle
def waag(k, x0, x1, y, z, r, m, n=16, spitz=0, heck=0):          # a round body lying along x (a bomb, a tank, an engine)
    l = x1 - x0; st = [(x0, r * (1 - heck), z, r * (1 - heck)), (x0 + l * .12, r, z, r)]
    if spitz: st += [(x1 - spitz, r, z, r), (x1 - spitz * .45, r * .75, z, r * .75), (x1 - spitz * .1, r * .3, z, r * .3), (x1, .03, z, .03)]
    else: st += [(x1, r, z, r)]
    leib(k, st, m, n, y)

# ---------------------------------------------------------------- markings: they fall from above onto the model
def _baum(k):
    n = len(k.col.objects); ab = getattr(k, 'ab', 0)
    if getattr(k, 'bvh', None) and k.bvh[1] == n: return k.bvh[0]
    V, F = [], []
    for o in list(k.col.objects)[ab:]:
        if o.type != 'MESH' or o.get('marke'): continue
        b = len(V); V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [tuple(b + i for i in p.vertices) for p in o.data.polygons]
    k.bvh = (BVHTree.FromPolygons(V, F) if F else None, n); return k.bvh[0]
def marke(k, pts, m, fein=.6, hoch=.07):
    """A flat patch (outline [(x, y), ...]) painted on whatever lies below it."""
    T = _baum(k)
    if not T: return
    bm = bmesh.new(); bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts]); bmesh.ops.triangulate(bm, faces=bm.faces)
    for _ in range(6):
        e = [q for q in bm.edges if q.calc_length() > fein]
        if not e: break
        bmesh.ops.subdivide_edges(bm, edges=e, cuts=1); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    k.nm = getattr(k, 'nm', 0) + 1; inv = k.M.inverted(); weg = []; da = {}; d = hoch + k.nm * .0015
    for v in bm.verts:
        p = k.M @ v.co; h = T.ray_cast(Vector((p.x, p.y, 900)), Vector((0, 0, -1)))
        if h[0] is None: weg.append(v); continue
        q = inv @ Vector((p.x, p.y, h[0].z)); da[v] = (Vector(v.co), Vector((q.x, q.y, q.z + d)))
    def fall(c):
        p = k.M @ c; h = T.ray_cast(Vector((p.x, p.y, 900)), Vector((0, 0, -1)))
        if h[0] is None: return None
        q = inv @ Vector((p.x, p.y, h[0].z)); return Vector((q.x, q.y, q.z + d))
    rand = []                          # beyond the edge of the part: drawn back to it, so that the paint ends where the part ends
    for v in weg:
        for e in v.link_edges:
            u = e.other_vert(v)
            if u in da:
                a, b, g = da[u][0], Vector(v.co), da[u][1]
                for _ in range(9):
                    c = (a + b) / 2; f = fall(c)
                    if f is None: b = c
                    else: a, g = c, f
                rand.append((v, g)); break
    for v, g in rand: weg.remove(v); da[v] = (None, g)
    for v, (_, g) in da.items(): v.co = g
    bmesh.ops.delete(bm, geom=weg, context='VERTS')
    for f in bm.faces:
        f.normal_update()
        if f.normal.z < 0: f.normal_flip()
    me = bpy.data.meshes.new('marke'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    for f in me.polygons: f.use_smooth = True
    n = k.bvh; o = k.setze(me); o['marke'] = 1; k.bvh = (n[0], len(k.col.objects)); return o
def strich(k, pts, w, m, fein=.8, **o):                        # a painted line along points
    for (a, b), (c, d) in zip(pts, pts[1:]):
        l = math.hypot(c - a, d - b) or 1; x, y = -(d - b) / l * w / 2, (c - a) / l * w / 2; marke(k, [(a + x, b + y), (c + x, d + y), (c - x, d - y), (a - x, b - y)], m, fein, **o)
def reifen(k, x, y, r0, r1, m, a0=0, a1=TAU, n=40):              # a painted ring
    for i in range(n):
        a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; marke(k, [(x + r0 * math.cos(a), y + r0 * math.sin(a)), (x + r1 * math.cos(a), y + r1 * math.sin(a)), (x + r1 * math.cos(b), y + r1 * math.sin(b)), (x + r0 * math.cos(b), y + r0 * math.sin(b))], m, 3)
def strichel(k, x0, y0, x1, y1, w, an, aus, m):
    l = math.hypot(x1 - x0, y1 - y0); u, v = (x1 - x0) / l, (y1 - y0) / l; t = 0
    while t < l: e = min(l, t + an); strich(k, [(x0 + u * t, y0 + v * t), (x0 + u * e, y0 + v * e)], w, m, 4); t += an + aus
def scheibe(k, x, y, r, m, n=20): marke(k, [(x + r * math.cos(TAU * i / n), y + r * math.sin(TAU * i / n)) for i in range(n)], m)
