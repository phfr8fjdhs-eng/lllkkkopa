"""The core of the 3D pictures of the Steam version (doku/plan-12-3d-steam.md): scene, materials, shapes, light,
camera and the layers of a picture. The parts stand in tools/steam/teile/*.py, one function per part of the painter
O.P (src/06n_oben.js), registered with @teil('gable').

Coordinates of a part are those of the painter: x to the right, y DOWN, z up, one unit = one picture pixel; the
frame (turn, place, mirror) of the call is applied by the core (K.M). Light comes from the upper left, always, also on a
mirrored or turned place, because it stands in the scene and not in the part."""
import bpy, bmesh, math, os, random, sys, importlib, pathlib
from mathutils import Matrix, Vector
import numpy as np

OWN = 0x1000000                    # a colour from here on is the owner's: OWN + 128 pure, more: lighter, less: darker
TEILE = {}
def teil(*names):
    def deco(f):
        for n in names: TEILE[n] = f
        return f
    return deco
def lade_teile():
    d = pathlib.Path(__file__).resolve().parent
    if str(d) not in sys.path: sys.path.insert(0, str(d))
    for p in sorted((d / 'teile').glob('*.py')):
        if not p.stem.startswith('_'): importlib.import_module('teile.' + p.stem)

def lin(c):
    if isinstance(c, str): c = int(c, 16)
    f = lambda v: ((v + .055) / 1.055) ** 2.4 if v > .04 else v / 12.92
    return [f((c >> s & 255) / 255) for s in (16, 8, 0)] + [1]
def tone(c, t):                    # as O.tone: lighter (t > 0) or darker
    if c >= OWN: return OWN + max(1, min(255, round(c - OWN + t * 128)))
    q = 255 if t > 0 else 0; k = abs(t); f = lambda v: round(v + (q - v) * k)
    return f(c >> 16) << 16 | f(c >> 8 & 255) << 8 | f(c & 255)

class Kern:
    def __init__(k, w, h, seed=1, boden=True):
        """w, h: the size of the sheet in picture pixels, its middle is the building's tile."""
        bpy.ops.wm.read_factory_settings(use_empty=True)
        k.w, k.h, k.S, k.R, k.mats, k.n = w, h, bpy.context.scene, random.Random(seed), {}, 0
        k.col, k.M, k.typ, k.meta, k.catch, k.netz = k.S.collection, Matrix(), 0, {}, boden, None
        k.vorher = None    # called just before the render: settings of its own
        k.himmel = .55      # light of the sky: more of it, brighter shadows (streets between high-rises)
        k.protos, k.spaeter = {}, []   # spaeter: run when all parts stand (teile/_netz.py: collected faces become meshes)
        k.ende, k.rec, k.i = [], None, -1   # ende: called when all parts stand (the ground, teile/boden.py); rec, i: the record and the part it is at
    # ------------------------------------------------ frame
    def rahmen(k, p):              # the frame of a recorded call: turn (a, b), place (tx, ty), mirror (mx, my)
        W, H = k.w, k.h; m = Matrix(((p['a'], -p['b'], 0, p['tx']), (p['b'], p['a'], 0, p['ty']), (0, 0, 1, 0), (0, 0, 0, 1)))
        fx = Matrix(((p['mx'], 0, 0, W if p['mx'] < 0 else 0), (0, p['my'], 0, H if p['my'] < 0 else 0), (0, 0, 1, 0), (0, 0, 0, 1)))
        k.M = Matrix(((1, 0, 0, 0), (0, -1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))) @ fx @ m
    def bei(k, x, y, ang, fn, z=0):   # everything built in fn stands at (x, y), turned by ang (as p.at)
        old = k.M; k.M = old @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(ang, 4, 'Z')
        try: fn()
        finally: k.M = old
    def lage(k):                   # a hair higher with every part, so that markings on the ground do not flicker
        k.n += 1; return k.n * .0006
    # ------------------------------------------------ materials
    def mat(k, name, c, rough=.7, metal=0, var=.18, scale=.25, dirt=0x4a3f35, dirtk=.3, bump=0, emit=0, bscale=3):
        """A weathered surface. c: colour (0xrrggbb, or the owner's from OWN on: goes into the mask of the owner's colour).
        var, scale: large light and dark patches; dirt, dirtk: dirt in patches; bump: roughness in relief; emit: glows."""
        own = c >= OWN; key = (name, c)
        if key in k.mats: return k.mats[key]
        if own: q = (c - OWN - 128) / 128; g = max(.12, min(.95, .62 + q * .4)); base = [g, g, g, 1]
        else: base = lin(c)
        m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
        g = n.new('ShaderNodeNewGeometry')
        def noise(sc, det, ro):
            t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = ro; l.new(g.outputs['Position'], t.inputs['Vector']); return t.outputs[0]
        def ramp(src, a, z, hi=1):
            r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value = a; r.inputs[2].default_value = z; r.inputs[4].default_value = hi; l.new(src, r.inputs[0]); return r.outputs[0]
        def mix(f, a, z):
            x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(f, x.inputs[0])
            for i, v in ((6, a), (7, z)):
                if hasattr(v, 'node'): l.new(v, x.inputs[i])
                else: x.inputs[i].default_value = v
            return x.outputs[2]
        dark = [v * (1 - var) for v in base[:3]] + [1]; light = [min(1, v * (1 + var)) for v in base[:3]] + [1]
        a = mix(ramp(noise(scale, 6, .6), .3, .7), dark, light)
        if dirtk: a = mix(ramp(noise(.09, 9, .72), .5, .74, dirtk), a, lin(dirt) if not own else [v * .35 for v in base[:3]] + [1])
        l.new(a, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
        if bump:
            q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .3; l.new(noise(bscale, 6, .6), q.inputs['Height']); l.new(q.outputs[0], b.inputs['Normal'])
        if emit: b.inputs['Emission Color'].default_value = base; b.inputs['Emission Strength'].default_value = emit
        if own: k.aov(m, 'own', 1)
        if emit: k.aov(m, 'glut', 1)
        k.mats[key] = m; return m
    def aov(k, m, name, v):        # marks a material in a mask of the picture ('own': the owner's colour, 'glut': glows)
        o = m.node_tree.nodes.new('ShaderNodeOutputAOV'); o.aov_name = name; o.inputs['Value'].default_value = v
    def farbe(k, c, **o):          # the plain material of a colour of the painter
        return k.mat('f%x' % c, c, **o)
    # ------------------------------------------------ shapes (part's frame)
    def mesh(k, name, v, f, m, smooth=False, bev=0, seg=2):
        me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.validate(); me.materials.append(m)
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        if smooth:
            for p in me.polygons: p.use_smooth = len(p.vertices) == 4
        return k.setze(me, bev, seg)
    def setze(k, me, bev=0, seg=2, M=None):   # an object of a mesh in the frame (the same mesh as often as you like)
        o = bpy.data.objects.new(me.name, me); k.col.objects.link(o); o.matrix_world = k.M @ M if M else k.M
        if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'
        return o
    def flaechen(k, name, v, ecken, start, m, col=None, uv=None):   # a mesh of numpy arrays, already in the scene: vertices, corners, first corner of each face; colour and uv per corner
        me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, dtype=np.float32).ravel()); me.loops.add(len(ecken)); me.loops.foreach_set('vertex_index', ecken); me.polygons.add(len(start)); me.polygons.foreach_set('loop_start', start)
        if col is not None: me.attributes.new('col', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', np.asarray(col, dtype=np.float32).ravel())
        if uv is not None: me.attributes.new('uv', 'FLOAT2', 'CORNER').data.foreach_set('vector', np.asarray(uv, dtype=np.float32).ravel())
        me.materials.append(m); me.update(calc_edges=True); o = bpy.data.objects.new(name, me); k.col.objects.link(o); return o
    def box(k, x, y, w, h, z0, z1, m, bev=.12):   # x, y: corner
        v = [(x + a * w, y + b * h, z) for z in (z0, z1) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
        return k.mesh('box', v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, bev=min(bev, w * .3, h * .3, max(.01, (z1 - z0) * .4)) if bev else 0)
    def prisma(k, pts, z0, z1, m, bev=.1):        # pts: [(x, y), ...]
        n = len(pts); v = [(x, y, z) for z in (z0, z1) for x, y in pts]
        return k.mesh('prisma', v, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, bev=bev)
    def flach(k, pts, z, m):                      # one flat face
        return k.mesh('flach', [(x, y, z) for x, y in pts], [tuple(range(len(pts)))], m)
    def dreh(k, x, y, prof, m, n=40, deckel=True):   # turned: prof [(radius, height), ...]
        v = [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z) for r, z in prof for i in range(n)]
        f = [(q * n + i, q * n + (i + 1) % n, (q + 1) * n + (i + 1) % n, (q + 1) * n + i) for q in range(len(prof) - 1) for i in range(n)]
        if deckel: f.append(tuple((len(prof) - 1) * n + i for i in range(n)))
        return k.mesh('dreh', v, f, m, smooth=True)
    def scheibe(k, x, y, r, z, m, n=48): return k.flach([(x + r * math.cos(6.2831853 * i / n), y + r * math.sin(6.2831853 * i / n)) for i in range(n)], z, m)
    def rohr(k, pts, r, m, zu=False):             # a pipe or cable along points
        c = bpy.data.curves.new('rohr', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.use_fill_caps = True; s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = zu
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], q[2], 1)
        c.materials.append(m); o = bpy.data.objects.new('rohr', c); k.col.objects.link(o); o.matrix_world = k.M; return o
    # ------------------------------------------------ building a recorded place
    def baue(k, rec, nur=None):
        """rec: a list of tools/steam/aufnahme.js. A part without a function of its own becomes the plain body of teile/_grund.py."""
        from teile import _grund
        fehlt = {}; plan = TEILE.get('plan:' + rec['kind']) if nur is None else None
        k.typ, k.meta = rec.get('type', 0), rec.get('meta') or {}
        k.rec = rec
        for i, p in enumerate(rec['parts']):
            if nur is not None and not nur(p): continue
            k.i = i; k.R = random.Random(i * 7919 + k.w)
            if plan and i == 0: plan(k, rec); break   # @teil('plan:city'): one function lays out the whole place itself
            k.rahmen(p); f = TEILE.get(p['part'])
            if not f: f = getattr(_grund, 'g_' + p['part'], None); fehlt[p['part']] = fehlt.get(p['part'], 0) + 1
            if not f: continue
            a = list(p['args'])
            while a and a[-1] is None: a.pop()
            f(k, *a)
        for f in k.ende: k.R = random.Random(k.w); k.M = Matrix(((1, 0, 0, 0), (0, -1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))); f()
        k.ende = []
        for f in k.spaeter: f()
        k.spaeter = []; k.netz = None
        return fehlt
    # ------------------------------------------------ light, camera, picture
    def bild(k, out, fein=4, spp=48, threads=0, sonne=4.6):
        """Renders strictly from above, `fein` device pixels per picture pixel. Writes out.png (colour with alpha, the
        shadow in the alpha) and out.own.png (the parts in the owner's colour, alpha = how much) if there are any."""
        S = k.S; sun = bpy.data.lights.new('s', 'SUN'); sun.energy = sonne; sun.angle = .014; sun.color = (1, .93, .82); so = bpy.data.objects.new('s', sun); k.col.objects.link(so)
        so.rotation_euler = Vector((1, -1, -1.35)).to_track_quat('-Z', 'Y').to_euler()
        w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.45, .6, .95, 1); bg.inputs[1].default_value = k.himmel
        c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(k.w, k.h); c.clip_end = 2000; co = bpy.data.objects.new('c', c); k.col.objects.link(co); co.location = (k.w / 2, -k.h / 2, 800); S.camera = co
        if k.catch:
            k.M = Matrix(); e = 200; g = k.flach([(-e, e), (k.w + e, e), (k.w + e, -k.h - e), (-e, -k.h - e)], -.02, k.mat('fang', 0x8f8a70, dirtk=0)); g.is_shadow_catcher = True
        r = S.render; r.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = spp; C.use_denoising = True; C.max_bounces = 4; C.diffuse_bounces = 2; C.transparent_max_bounces = 6; C.use_adaptive_sampling = True; C.adaptive_threshold = .03
        if threads: r.threads_mode = 'FIXED'; r.threads = threads
        r.film_transparent = True; r.resolution_x = round(k.w * fein); r.resolution_y = round(k.h * fein); r.resolution_percentage = 100
        V = S.view_layers[0]
        for a in ('own', 'glut'): q = V.aovs.add(); q.name = a; q.type = 'VALUE'
        S.view_settings.view_transform = 'AgX'
        try: S.view_settings.look = 'AgX - Medium High Contrast'
        except Exception as e: print(e)
        S.view_settings.exposure = .35
        out = str(out); os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); r.filepath = out + '.tmp.exr'
        q = r.image_settings
        if hasattr(q, 'media_type'): q.media_type = 'MULTI_LAYER_IMAGE'
        q.file_format = 'OPEN_EXR_MULTILAYER'; q.color_depth = '16'
        if k.vorher: k.vorher()
        bpy.ops.render.render(write_still=True)
        if hasattr(q, 'media_type'): q.media_type = 'IMAGE'
        q.file_format = 'PNG'; q.color_mode = 'RGBA'; q.color_depth = '8'; bpy.data.images['Render Result'].save_render(out + '.png')
        import OpenEXR; from PIL import Image
        P = OpenEXR.File(out + '.tmp.exr').parts; ch = {}
        for p in P: ch.update(p.channels)
        def ebene(name):
            for n, c in ch.items():
                if ('.' + name + '.') in ('.' + n + '.'): a = np.asarray(c.pixels, dtype=np.float32); return a if a.ndim == 2 else a[..., 0]
            return None
        rgb = np.asarray(Image.open(out + '.png')).astype(np.float32); own = ebene('own')
        if own is not None and own.max() > .02:
            a = np.clip(own, 0, 1) * 255; Image.fromarray(np.dstack([rgb[..., :3], a]).astype(np.uint8), 'RGBA').save(out + '.own.png')
        os.remove(out + '.tmp.exr')
        return sorted(ch)
