"""Railway, trains, bridges, stations and trenches of the Steam version, rendered in 3D (tools/steam/kern.py) into
app/spiel/paket/bahn/ and shown by src/06z_steam_front.js.
  python3 tools/steam/bahn.py                 everything that is missing or whose source has changed
  python3 tools/steam/bahn.py gleis lok1 ...  only these (always anew); PROBE=1: few rays

Strips («gleis», «bruecke», «brueckeG», «kopf», «graben», «grabenK»): a straight piece of the thing that repeats along its
length (24 art pixels), once for each of 16 directions of the LIGHT, one row each. The page lays them along a curve pixel by pixel and takes
the row that belongs to the direction there, so the light always comes from the upper left. They go into the index as text
(data URI), because a page opened from a file may not read the pixels of a picture that lies beside it.
Sheets (engine and wagons): 32 directions in 8 x 4 cells, the car and its shadow apart. Stations: 4 directions, below and above
the trains. One unit = a quarter of an art pixel, 4 device pixels per unit, so 16 per art pixel: as near as the game goes."""
import sys, os, math, random, json, hashlib, pathlib, base64, io, subprocess
D = pathlib.Path(__file__).resolve().parent; ROOT = D.parent.parent; OUT = ROOT / 'app' / 'spiel' / 'paket' / 'bahn'
sys.path.insert(0, str(D))
FEIN, LICHT, LANG = 4, 16, 96          # px per unit, directions of the light, units a strip is long
SPP = 24 if os.environ.get('PROBE') else 56
TAU = math.pi * 2

# ------------------------------------------------------------------------------------------------ pictures
def studio(k, w, h):
    import bpy
    from mathutils import Vector
    S = k.S; w0 = bpy.data.worlds.new('w'); S.world = w0; w0.use_nodes = True; bg = w0.node_tree.nodes['Background']; bg.inputs[0].default_value = (.45, .6, .95, 1); bg.inputs[1].default_value = .55
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 4.6; sun.angle = .014; sun.color = (1, .93, .82); k.sonne = bpy.data.objects.new('s', sun); k.col.objects.link(k.sonne)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); c.clip_end = 2000; o = bpy.data.objects.new('c', c); k.col.objects.link(o); o.location = (w / 2, -h / 2, 800); S.camera = o
    r = S.render; r.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = SPP; C.use_denoising = True; C.max_bounces = 4; C.use_adaptive_sampling = True; C.adaptive_threshold = .03
    r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('THREADS', 2)); r.use_persistent_data = True
    r.film_transparent = True; r.resolution_x = round(w * FEIN); r.resolution_y = round(h * FEIN); r.resolution_percentage = 100
    q = S.view_layers[0].aovs.add(); q.name = 'own'; q.type = 'VALUE'
    q = S.view_layers[0].aovs.add(); q.name = 'glut'; q.type = 'VALUE'
    S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35
def licht(k, a=0):                     # the light in the frame of a thing that points to a (canvas, y down)
    from mathutils import Vector
    c, s = math.cos(a), math.sin(a); lx, ly = c + s, c - s
    k.sonne.rotation_euler = Vector((lx, -ly, -1.35)).to_track_quat('-Z', 'Y').to_euler()
def knips(k, own=False):               # -> rgba (h, w, 4) float 0..255, and the owner's mask or None
    import bpy, numpy as np, OpenEXR
    from PIL import Image
    r = k.S.render; f = str(OUT / ('_t%d' % os.getpid())); q = r.image_settings; r.filepath = f + '.exr'
    if own:
        if hasattr(q, 'media_type'): q.media_type = 'MULTI_LAYER_IMAGE'
        q.file_format = 'OPEN_EXR_MULTILAYER'; q.color_depth = '16'
        bpy.ops.render.render(write_still=True)
        if hasattr(q, 'media_type'): q.media_type = 'IMAGE'
        q.file_format = 'PNG'; q.color_mode = 'RGBA'; q.color_depth = '8'; bpy.data.images['Render Result'].save_render(f + '.png')
        ch = {}
        for p in OpenEXR.File(f + '.exr').parts: ch.update(p.channels)
        def ebene(name): m = next((np.asarray(c.pixels, dtype=np.float32) for n, c in ch.items() if '.' + name + '.' in '.' + n + '.'), None); return m if m is None or m.ndim == 2 else m[..., 0]
        m = ebene('own'); k.glasmaske = ebene('glut'); os.remove(f + '.exr')
    else:
        if hasattr(q, 'media_type'): q.media_type = 'IMAGE'
        q.file_format = 'PNG'; q.color_mode = 'RGBA'; q.color_depth = '8'; r.filepath = f + '.png'; bpy.ops.render.render(write_still=True); m = None
    a = np.asarray(Image.open(f + '.png').convert('RGBA')).astype(np.float32); os.remove(f + '.png'); return a, m
def sichern(a, name, q=90, inline=False, wo=None):
    import numpy as np
    from PIL import Image
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'); b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, exact=False); (OUT / (name + '.webp')).write_bytes(b.getvalue()); return im.size
def boden(k, z=0):                     # catches shadows
    from mathutils import Matrix
    old = k.M; k.M = Matrix(); e = 300; g = k.flach([(-e, e), (k.w + e, e), (k.w + e, -k.h - e), (-e, -k.h - e)], z, k.mat('fang', 0x8f8a70, dirtk=0)); g.is_shadow_catcher = True; k.M = old; return g

# ------------------------------------------------------------------------------------------------ strips
def rand_mat(k, name, cs, rough=.9):   # every loose piece of one mesh in another shade of the colours cs
    import bpy, kern
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; g = n.new('ShaderNodeNewGeometry'); r = n.new('ShaderNodeValToRGB'); e = r.color_ramp; e.interpolation = 'CONSTANT'
    while len(e.elements) < len(cs): e.elements.new(.5)
    for i, c in enumerate(cs): e.elements[i].position = i / len(cs); e.elements[i].color = kern.lin(c)
    l.new(g.outputs['Random Per Island'], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; return m
def steine(k, P, m, R):                # P: [(x, y, z, size)]: one mesh of broken stones
    v, f = [], []; ico = [(0, 0, 1), (.89, 0, .45), (.28, .85, .45), (-.72, .53, .45), (-.72, -.53, .45), (.28, -.85, .45), (.72, .53, -.45), (-.28, .85, -.45), (-.89, 0, -.45), (-.28, -.85, -.45), (.72, -.53, -.45), (0, 0, -1)]
    fa = [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5), (0, 5, 1), (1, 6, 2), (2, 7, 3), (3, 8, 4), (4, 9, 5), (5, 10, 1), (6, 7, 2), (7, 8, 3), (8, 9, 4), (9, 10, 5), (10, 6, 1), (11, 7, 6), (11, 8, 7), (11, 9, 8), (11, 10, 9), (11, 6, 10)]
    for x, y, z, s in P:
        a = R.random() * TAU; c, q = math.cos(a), math.sin(a); sx, sy, sz = s * R.uniform(.7, 1.25), s * R.uniform(.6, 1), s * R.uniform(.5, .85); n = len(v)
        for p in ico: j = R.uniform(.82, 1.15); X, Y = p[0] * sx * j, p[1] * sy * j; v.append((x + X * c - Y * q, y + X * q + Y * c, z + p[2] * sz * j))
        f += [(n + a0, n + b0, n + c0) for a0, b0, c0 in fa]
    import bpy
    me = bpy.data.meshes.new('steine'); me.from_pydata(v, [], f); me.materials.append(m); return k.setze(me)
def wieder(P):                         # the same again before and behind, so the strip repeats
    return [(x + q, *r) for q in (-LANG, 0, LANG) for x, *r in P if -14 < x + q < LANG + 14]
RAND = 6                               # units more on each side, blended into each other
def streifen(name, hoch, bau, nach=None, lang=LANG, q=90, kreis=True, fang=None):
    """bau(k, R): builds it in the frame x along, y across (0 the middle), z up."""
    import numpy as np
    from kern import Kern
    from mathutils import Matrix
    W = lang + 2 * RAND if kreis else lang; k = Kern(W, hoch, boden=False); k.M = Matrix(((1, 0, 0, RAND if kreis else 0), (0, -1, 0, -hoch / 2), (0, 0, 1, 0), (0, 0, 0, 1)))
    bau(k, random.Random(7)); studio(k, W, hoch)
    if fang is not None: boden(k, fang)
    n = RAND * FEIN; rows = []
    for i in range(LICHT):
        licht(k, TAU * i / LICHT); a, _ = knips(k)
        if nach: a = nach(a)
        if kreis:                      # the first n columns: the end of the last round fades into the beginning
            L = lang * FEIN; b = a[:, n:n + L].copy(); al = b[..., 3:] / 255; t = np.linspace(0, 1, n)[None, :, None]; h = a[:, n + L:n + L + n]
            pre = lambda x: np.dstack([x[..., :3] * x[..., 3:] / 255, x[..., 3:]])
            m = pre(b[:, :n]) * t + pre(h) * (1 - t); mm = m.copy(); mm[..., :3] = np.where(m[..., 3:] > .5, m[..., :3] * 255 / np.maximum(m[..., 3:], .5), 0); b[:, :n] = mm; a = b
        rows.append(a)
    a = np.concatenate(rows, 0); w, h = sichern(a, name, q)
    return dict(w=w, h=h // LICHT, n=LICHT, k=16, data=True)
def gleis_bau(k, R, bett=True):
    beton, holz, eisen, kopf, rost = k.mat('beton', 0xa9a49a, rough=.9, var=.22, scale=.5, dirt=0x5a4a3a, dirtk=.5, bump=.3), None, k.mat('eisen', 0x54402f, rough=.75, metal=.3, var=.3, scale=.6), k.mat('kopf', 0xf2f5f7, rough=.3, metal=.25, var=.04, dirtk=0), k.mat('rost', 0x6e4429, rough=.85, var=.3, scale=1)
    if bett:
        import bpy
        grund = k.mat('grund', 0x5d5346, rough=1, var=.25, scale=.6)
        k.mesh('bett', [(x, y, z) for x in (-20, LANG + 20) for y, z in ((-6.6, -.3), (-5, .55), (5, .55), (6.6, -.3))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], grund)
        P = []
        for i in range(5200):
            y = R.uniform(-6.6, 6.6); z = .5 if abs(y) < 5 else .5 * (6.6 - abs(y)) / 1.6
            P.append((R.uniform(0, LANG), y, z + R.uniform(-.05, .2), R.uniform(.26, .52)))
        for i in range(420): y = R.gauss(0, 1.1); P.append((R.uniform(0, LANG), (7 + abs(y) * .9) * R.choice((-1, 1)), .1, R.uniform(.16, .4)))
        steine(k, wieder(P), rand_mat(k, 'schotter', [0x8d877c, 0x79746b, 0x9d968a, 0x696259, 0x857a69, 0xa8a297, 0x74706c, 0x8f8372]), R)
    for i in range(-6, 36):            # 30 sleepers in a strip
        x = i * 3.2 + 1.6; j = i % 30; q = random.Random(j); dy, da = q.uniform(-.12, .12), q.uniform(-.02, .02)
        def schwelle():
            k.box(-.72, -4.35, 1.44, 8.7, .3, 1.12, beton, .14); k.box(-.55, -1.3, 1.1, 2.6, 1.0, 1.16, beton, .1)
            for s in (-1, 1):
                k.box(-.5, s * 2.72 - 1.05, 1, 2.1, 1.1, 1.25, rost, .05)
                for t in (-.78, .78): k.box(-.22, s * 2.72 + t - .2, .44, .4, 1.2, 1.5, eisen, .08)
        k.bei(x, dy, da, schwelle)
    for s in (-1, 1):
        y = s * 2.72; k.box(-30, y - .62, LANG + 60, 1.24, 1.2, 1.35, rost, 0); k.box(-30, y - .16, LANG + 60, .32, 1.3, 1.7, rost, 0); k.box(-30, y - .45, LANG + 60, .9, 1.65, 1.98, rost, .1); k.box(-30, y - .3, LANG + 60, .6, 1.94, 2.02, kopf, 0)
def erde(breit, stark, farbe, saat=3):  # behind a strip: soft trodden earth that fades out unevenly
    import numpy as np
    def f(a):
        h, w = a.shape[:2]; r = np.random.RandomState(saat); L = LANG * FEIN; x = np.arange(w) - RAND * FEIN; n = np.zeros((2, w))
        for m in (1, 2, 3, 5, 8, 13, 21):
            for j in (0, 1): n[j] += np.sin(TAU * m * x / L + r.rand() * TAU) * (.9 / m ** .6)
        y = (np.arange(h) + .5 - h / 2) / FEIN; e = breit + np.where(y[:, None] < 0, n[0][None], n[1][None]) * .55
        t = np.clip((e - np.abs(y)[:, None]) / (breit * .5), 0, 1); t = t * t * (3 - 2 * t) * stark
        g = r.rand(h, w); al = a[..., 3] / 255; b = np.zeros_like(a); c = np.array(farbe)[None, None] * (.93 + .14 * g[..., None])
        A = al + t * (1 - al); b[..., :3] = (a[..., :3] * al[..., None] + c * (t * (1 - al))[..., None]) / np.maximum(A, 1e-3)[..., None]; b[..., 3] = A * 255; return b
    return f
def gleis():
    def nach(a):                       # oil and rust between the rails
        import numpy as np
        h = a.shape[0]; y = (np.arange(h) + .5 - h / 2) / FEIN; m = np.exp(-(y / 2.0) ** 2)[:, None, None]; r = np.exp(-((np.abs(y) - 2.72) / 1.0) ** 2)[:, None, None]
        a = a.copy(); k = (np.abs(np.abs(y) - 2.72) > .36)[:, None, None]; a[..., :3] *= 1 - k * (m * np.array([.20, .24, .29]) + r * np.array([.04, .13, .22])); return erde(9.6, .62, (92, 78, 58))(a)
    return streifen('gleis', 24, gleis_bau, nach, fang=0)

# a bridge: 0 the track's height as beside it; the water lies far below
def bruecke_bau(gross):
    def bau(k, R):
        w = 10.4 if gross else 8.8     # half its width
        stahl = k.mat('stahl', 0x8b9a9f if gross else 0x7d878c, rough=.5, metal=.35, var=.14, scale=.3, dirt=0x7a4a2c, dirtk=.45); hell = k.mat('stahlh', 0xb9c4c6, rough=.45, metal=.35, var=.1, scale=.4, dirt=0x7a4a2c, dirtk=.35); dunkel = k.mat('stahld', 0x3d464b, rough=.6, metal=.4, var=.2); rost = k.mat('niete', 0x8a5230, rough=.8); steg = k.mat('steg', 0x687176, rough=.7, metal=.4, bump=.4, bscale=6); beton = k.mat('pfeiler', 0xaaa79e, rough=.9, var=.15, dirtk=.45, bump=.3)
        for y in (-2.72, 2.72): k.box(-30, y - 1.1, LANG + 60, 2.2, -3.2, .25, dunkel, 0)                       # the beams under the rails
        d = 6 if gross else 4.8; n = round(LANG / d)
        for i in range(-4, n + 5): x = i * d; k.box(x - .55, -w - (1.2 if gross else .4), 1.1, 2 * w + (2.4 if gross else .8), -2.2, -.4, stahl, .1)   # cross beams
        for s in (-1, 1):
            a, b = sorted((s * 4.9, s * (w - 1.1))); k.box(-30, a, LANG + 60, b - a, -.3, .1, steg, 0)                       # a grating to walk on
            for i in range(-20, 70): k.box(i * 1.6 - .1, a, .2, b - a, .1, .2, dunkel, 0)
        if gross:
            H = 9
            for s in (-1, 1):
                y = s * w; k.box(-30, y - .8, LANG + 60, 1.6, -1.6, .5, stahl, .12); k.box(-30, y - .95, LANG + 60, 1.9, H - .5, H + .6, hell, .15)
                for i in range(-3, 12):
                    x = i * 12; k.box(x - .5, y - .5, 1, 1, .4, H, stahl, .08); k.box(x - 1.7, y - 1.25, 3.4, 2.5, H + .5, H + .75, hell, .06)
                    for q in (0, 1): X0, X1 = (x, x + 6) if q == 0 else (x + 12, x + 6); k.rohr([(X0, y, H - .2), (X1, y, .4)], .42, stahl)
                    for q in range(4): k.dreh(x + (-1.1, -.4, .4, 1.1)[q], y + (.75, -.75, .75, -.75)[q], [(.16, H + .7), (.12, H + .95), (0, H + 1)], rost, 8)
                    # outriggers that hold the upper chord
                    k.rohr([(x, y, H - .6), (x, y + s * 2.6, -1)], .34, stahl)
        else:
            for s in (-1, 1):
                y = s * (w - .7); k.box(-30, y - .75, LANG + 60, 1.5, 1.9, 2.3, hell, .1); k.box(-30, y - .2, LANG + 60, .4, -3.4, 2, stahl, 0)
                for i in range(-8, 48): k.box(i * 2.4 - .12, y - .62, .24, 1.24, -3, 1.95, stahl, 0)
                for i in range(-3, 14): k.box(i * 9.6 - .7, y - .9, 1.4, 1.8, 2.25, 2.45, stahl, .05)
        for i in range(-1, 3):         # heads of the piers
            x = i * 48 + 24
            for s in (-1, 1): k.dreh(x, s * (w - 1.5), [(3.6, -30), (3.6, -4.2), (3.2, -3.8)], beton, 32)
            k.box(x - 3.6, -w + 1.5, 7.2, 2 * w - 3, -30, -3.8, beton, .2)
        gleis_bau(k, R, False)
    return bau
def bruecke(): return streifen('bruecke', 48, bruecke_bau(False), fang=-7)
def brueckeG(): return streifen('brueckeG', 56, bruecke_bau(True), fang=-9)
def kopf():                            # the end of a bridge on its bank: x 0 .. 24, the bridge begins at x 14
    def bau(k, R):
        beton = k.mat('wider', 0xb3afa4, rough=.9, var=.16, dirtk=.4, bump=.35, dirt=0x5b5342); kante = k.mat('kante', 0xc9c5ba, rough=.85, var=.1, dirtk=.3); fels = rand_mat(k, 'fels', [0x8b867c, 0x77726a, 0x9a9488, 0x6a655d, 0xa39c8f])
        for s in (-1, 1):
            a, b = sorted((s * 7.2, s * 12.4)); k.box(11.5, a, 4.5, b - a, -9, 1.1, beton, .25); a, b = sorted((s * 10.6, s * 12.6)); k.box(11.2, a, 5.1, b - a, 1, 1.9, kante, .2)
            k.bei(12.5, s * 8.6, math.pi + s * -.42, lambda: k.box(0, -.8, 10, 1.6, -6, .9, kante, .2))
            steine(k, [(R.uniform(4, 16.5), s * (12.2 + abs(R.gauss(0, 1.7))), R.uniform(-1.5, .4), R.uniform(.6, 1.5)) for i in range(90)], fels, R)
        k.box(13.2, -7.2, 2.6, 14.4, -9, -.6, beton, .2)
    return streifen('kopf', 48, bau, lang=24, kreis=False, fang=-.6)

# ------------------------------------------------------------------------------------------------ trenches
TAU2 = math.tau
def ballen(x, y, z0, a, m, q):  # a sandbag
    n, h = 12, 6; v, f = [], []; lx, ly, lz = 1.62, .92, .62
    for j in range(h + 1):
        p = math.pi * (j / h - .5)
        for i in range(n): t = TAU * i / n; e2 = lambda u: math.copysign(abs(u) ** .6, u); v.append((lx * e2(math.cos(t)) * math.cos(p) ** .45, ly * e2(math.sin(t)) * math.cos(p) ** .5, lz * math.sin(p)))
    c, s0 = math.cos(a), math.sin(a); v = [(x + p[0] * c - p[1] * s0, y + p[0] * s0 + p[1] * c, z0 + p[2]) for p in v]; f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(h) for i in range(n)]
    return v, f
def nest(k):                           # stands before the lip of a trench (x along it, y away from it); a sheet of its own, so that no bend pulls it out of shape
    import bpy
    def bau():
        mx, s, R = 0, 1, random.Random(4); sack, ei, lauf, ol = rand_mat(k, 'sack', [0x8d7f58, 0x7d704c, 0x998b64, 0x726644, 0x867852], .95), k.mat('eisenm', 0x2c3034, rough=.4, metal=.7), k.mat('lauf', 0x1e2124, rough=.35, metal=.8), k.mat('olivk', 0x59603c, rough=.8, var=.14, dirtk=.35)
        V, F = [], []
        for lg in range(3):
            for i in range(11): a = -.25 + i * (math.pi + .5) / 10 + lg * .14; q = R.uniform(-.08, .08); v, f = ballen(mx + 5.2 * math.cos(a), s * (10.4 + 4.6 * math.sin(a)), 4.1 + lg * .95, s * (a + math.pi / 2) + q, None, R); n = len(V); V += v; F += [tuple(n + t for t in e1) for e1 in f]
        me = bpy.data.meshes.new('nest'); me.from_pydata(V, [], F); me.materials.append(sack); me.shade_smooth(); k.setze(me); k.scheibe(mx, s * 11.4, 4, 3.6, k.mat('nestb', 0x3b2f1f, rough=1, var=.3), 32)
        for t in (-1, 0, 1): k.rohr([(mx, s * 11.6, 5.6), (mx + t * 1.7, s * (10 if t else 14), 3.8)], .2, ei)
        k.box(mx - .45, s * 11.6 - 1.4, .9, 2.8, 5.6, 6.4, ei, .15); k.rohr([(mx, s * 12.6, 6.1), (mx, s * 16.6, 6.2)], .24, lauf); k.rohr([(mx, s * 13, 6.1), (mx, s * 14.8, 6.15)], .42, lauf); k.box(mx + .5, s * 11.8 - .6, 1, 1.2, 5.4, 6.2, ol, .1); k.box(mx + 2, s * 9.6 - .7, 1.6, 1.4, 3.8, 4.9, ol, .1)
    k.bei(0, -13, 0, bau)
def unterstand(k):
    import bpy
    def bau():
        mx, s, R = 0, 1, random.Random(6); sack, ei, h1, h2 = rand_mat(k, 'sack', [0x8d7f58, 0x7d704c, 0x998b64, 0x726644, 0x867852], .95), k.mat('eisenm', 0x2c3034, rough=.4, metal=.7), k.mat('holz', 0xa07b50, rough=.85, var=.3, scale=.8, dirtk=.5), k.mat('holz2', 0x7b5c3b, rough=.85, var=.3, scale=.8, dirtk=.4)
        for i in range(9): k.rohr([(mx - 5 + i * 1.25, s * 5.6, 4.4), (mx - 5 + i * 1.25, s * 15.2, 4.6)], .62, (h1, h2)[i % 2])
        k.box(mx - 2, min(s * 3.4, s * 5.9), 4, 2.5, -9, 1.5, k.mat('loch', 0x050403, rough=1, dirtk=0), 0); k.box(mx - 2.6, min(s * 3.2, s * 6), .7, 2.8, -10, 3.4, h1, .08); k.box(mx + 1.9, min(s * 3.2, s * 6), .7, 2.8, -10, 3.4, h1, .08); k.box(mx - 3, min(s * 3.2, s * 6), 6, 2.8, 2.8, 3.7, h2, .1)
        steine(k, [(mx + R.uniform(-5.2, 5.2), s * R.uniform(9.4, 15.4), 5.1 + R.random() * .5, R.uniform(.5, 1.1)) for _ in range(150)], rand_mat(k, 'decke', [0x5f4e32, 0x6a5836, 0x4b3d27, 0x7a6644]), R)
        V, F = [], []
        for i in range(7): v, f = ballen(mx - 5 + i * 1.66, s * 8.2, 5.7, R.uniform(-.1, .1), None, R); n = len(V); V += v; F += [tuple(n + t for t in e1) for e1 in f]
        me = bpy.data.meshes.new('dachsack'); me.from_pydata(V, [], F); me.materials.append(sack); me.shade_smooth(); k.setze(me); k.dreh(mx + 3.4, s * 12.6, [(.45, 5), (.45, 7.6), (.7, 7.7), (.7, 8.1)], ei, 14)
    k.bei(0, -10, 0, bau)
def trichter(k):                       # the hole of a shell: thrown up earth around a dark bowl
    n, L = 40, [(0, .12), (.25, .14), (.45, .3), (.62, .75), (.78, 1.5), (.9, 2), (1.02, 1.9), (1.2, 1.1), (1.42, .45), (1.7, .02)]; R = random.Random(9); w = [R.random() * TAU for _ in range(4)]
    f = lambda a: 1 + .05 * math.sin(3 * a + w[0]) + .04 * math.sin(5 * a + w[1]) + .03 * math.sin(9 * a + w[2]); v = [(q * 6.6 * f(a) * math.cos(a), q * 6.6 * f(a) * math.sin(a), z * (1 + .18 * math.sin(4 * a + w[3])) + R.uniform(-.05, .05)) for q, z in L for a in (TAU * i / n for i in range(n))]
    k.mesh('trichter', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(L) - 1) for i in range(n)], k.mat('boden', 0x6a5836, rough=1, var=.34, scale=.5, dirt=0x2c2317, dirtk=.65, bump=.6, bscale=2.2), smooth=True)
    k.scheibe(0, 0, .3, 2.6, k.mat('russ', 0x1d1812, rough=1, var=.3), 32); P = []
    for _ in range(190): a, q = R.random() * TAU, 5 + abs(R.gauss(0, 4)); P.append((q * math.cos(a), q * math.sin(a), max(.1, 2 - abs(q - 6) * .5), R.uniform(.15, .5))) if q < 14.5 else None
    steine(k, P, rand_mat(k, 'brocken', [0x5f4e32, 0x7a6644, 0x4b3d27, 0x867350, 0x716349]), R)
def graben_bau(kaputt):
    def bau(k, R):
        import numpy as np, bpy
        dx = .55; nx = round((LANG + 40) / dx); ny = round(68 / dx); X = -20 + np.arange(nx + 1) * dx; Y = -34 + np.arange(ny + 1) * dx; r = np.random.RandomState(5)
        def welle(maxm, exp, x, y):    # noise that repeats after LANG
            z = 0
            for i in range(46): m = r.randint(-maxm, maxm + 1); q = r.uniform(-maxm, maxm) / LANG; f = math.hypot(m / LANG, q) * LANG + 1; z = z + np.sin(TAU * (m * x / LANG + q * y) + r.rand() * TAU) / f ** exp
            return z
        gx, gy = np.meshgrid(X, Y, indexing='ij'); e = np.sin(TAU * gx / LANG * 3 + 1) * .35 + np.sin(TAU * gx / LANG * 7) * .25; a = np.abs(gy + e)
        wall = 4.2 * np.exp(-((a - 10.4) / 3.7) ** 2) * (1 + .25 * np.sin(TAU * gx / LANG * 5 + np.sign(gy)))
        z = wall + welle(26, .75, gx, gy) * .55 + r.normal(0, .07, gx.shape); s = 1 / (1 + np.exp(-(a - 5.3 - np.sin(TAU * gx / LANG * 11 + np.sign(gy)) * .18) * 3.2)); z = z * s + (-11 + welle(20, .8, gx, gy) * .2) * (1 - s)
        kr = [] if not kaputt else [(18, -5, 9), (50, 6, 11), (80, -2, 9.5), (66, -15, 5), (34, 16, 5)]
        for cx, cy, cr in kr:
            for q in (-LANG, 0, LANG):
                d = np.hypot(gx - cx - q, gy - cy) / cr; hoch = 1.4 * np.exp(-((d - 1.12) / .22) ** 2) * cr * .14; m = np.clip(1.05 - d, 0, 1); k0 = np.clip(m * 4, 0, 1)
                z = np.maximum(z, -4.5) * k0 + z * (1 - k0) if cr > 5 else z; z = z + hoch - np.clip(1 - d * d, 0, 1) * cr * (.55 if cr < 5 else .28)
        v = np.stack([gx, gy, z], -1).reshape(-1, 3); q = np.arange((nx + 1) * (ny + 1)).reshape(nx + 1, ny + 1); f = np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:], q[:-1, 1:]], -1).reshape(-1, 4)
        me = bpy.data.meshes.new('erde'); me.from_pydata(v.tolist(), [], f.tolist())
        m = k.mat('boden', 0x6a5836, rough=1, var=.32, scale=.35, dirt=0x33291a, dirtk=.6, bump=.5, bscale=2.2); me.materials.append(m); me.shade_smooth(); k.setze(me)
        def hz(x, y): i = int(round((x + 20) / dx)); j = int(round((y + 34) / dx)); return z[min(max(i, 0), nx), min(max(j, 0), ny)]
        steine(k, [(x, y, hz(x, y) + .05, s0) for x, y, s0 in wieder([(R.uniform(0, LANG), R.choice((-1, 1)) * R.uniform(8, 25), R.uniform(.15, .55)) for i in range(520)])], rand_mat(k, 'brocken', [0x5f4e32, 0x7a6644, 0x4b3d27, 0x867350, 0x716349]), R)
        holz, holz2, sack, draht, pfahl = k.mat('holz', 0xa07b50, rough=.85, var=.3, scale=.8, dirtk=.5), k.mat('holz2', 0x7b5c3b, rough=.85, var=.3, scale=.8, dirtk=.4), rand_mat(k, 'sack', [0x8d7f58, 0x7d704c, 0x998b64, 0x726644, 0x867852], .95), k.mat('draht', 0x9a958c, rough=.45, metal=.6, dirt=0x7a4524, dirtk=.6), k.mat('pfahl', 0x6a5238, rough=.9)
        weg = lambda x, y, g=1: kaputt and any(math.hypot((x - cx + LANG / 2) % LANG - LANG / 2, y - cy) < cr * g for cx, cy, cr in kr)
        brett = [k.mat('brett%d' % i, c, rough=.9, var=.3, scale=.9, dirtk=.55, dirt=0x2e2416) for i, c in enumerate((0x8a7350, 0x75603f, 0x9a835e, 0x66543a))]
        for i in range(-7, 64):        # duckboards: panels of eleven slats, some missing, a gap of mud between two panels
            x = (i + .5) * LANG / 56; q = random.Random(i % 56 * 17 + 5)
            if i % 14 == 13 or q.random() < .07 or weg(x, 0) or x > LANG + 14: continue
            k.bei(x, .25 * math.sin(i // 14 % 4 * 2.1), q.uniform(-.09, .09), lambda: k.box(-.56, -2 - q.uniform(0, .25), 1.12, 4 + q.uniform(0, .4), -10.3, -9.9 + q.uniform(0, .12), brett[q.randrange(4)], .08))
        for i in range(14):            # crates and coils of wire on the floor
            x = R.uniform(0, LANG); y = R.choice((-3.6, 3.6)); 
            if not weg(x, y): k.bei(x, y, R.uniform(-.2, .2), lambda: (k.box(-1.1, -.7, 2.2, 1.4, -11, -9.4, brett[2], .1), k.box(-1.15, -.12, 2.3, .24, -11, -9.3, brett[1], .04)))
        for s in (-1, 1):              # planks and posts along the walls
            for i in range(-1, 9):
                x = i * 12
                if weg(x + 6, s * 6): continue
                for t in range(4): k.box(x + .15, s * 5.15 - .22, 11.7, .44, -10 + t * 2.5, -7.8 + t * 2.5, holz2 if (i + t) % 2 else holz, .06)
                k.dreh(x, s * 4.7, [(.45, -11), (.45, .4), (.34, .6)], holz2, 10)
        V, F = [], []
        for s in (-1, 1):
            for lage in (0, 1, 2):
                for i in range(30):
                    x0 = i * LANG / 30 + (lage % 2) * 1.7; q = random.Random(i * 31 + lage * 7 + s); y0 = s * (6.9 if lage == 0 else 8.6 if lage == 1 else 7.7); z1 = {0: 2.0, 1: 3.7, 2: 3.7}[lage] + q.uniform(-.1, .15); a = q.uniform(-.13, .13)
                    if lage == 2 and q.random() < .12: continue
                    if weg(x0, y0, 1.1) or (kaputt and q.random() < .25): continue
                    for w in (-LANG, 0, LANG):
                        if not -16 < x0 + w < LANG + 16: continue
                        v, f = ballen(x0 + w, y0 + q.uniform(-.2, .2) if False else y0, z1, a, None, q); n = len(V); V += v; F += [tuple(n + t for t in e1) for e1 in f]
        me = bpy.data.meshes.new('saecke'); me.from_pydata(V, [], F); me.materials.append(sack); me.shade_smooth(); k.setze(me)
        for s in (-1, 1):              # barbed wire in coils on crossed stakes, before both lips
            y = s * 18.6
            for i in range(-1, 9):
                x = i * 12 + 3
                if weg(x, y, 1.3): continue
                for t in (-1, 1): k.rohr([(x - t * 1.2, y - 1.6, 0), (x + t * 1.2, y + 1.6, 4.2)], .26, pfahl)
            P, n = [], 26
            for i in range(-6 * n, 38 * n):
                x = i * (LANG / 32) / n
                if x < -18 or x > LANG + 18: continue
                t = i / n * TAU; P.append((x + math.sin(t) * .9, y + math.cos(t) * 1.75, 2.1 + math.sin(t) * 1.6))
            if kaputt:
                L, cur = [], []
                for p in P:
                    if weg(p[0], y, 1.25): L.append(cur); cur = []
                    else: cur.append(p)
                for p in L + [cur]:
                    if len(p) > 3: k.rohr(p, .11, draht)
            else: k.rohr(P, .11, draht); k.rohr([(-20, y, 3.9), (LANG + 20, y, 3.9)], .09, draht)
        if not kaputt:
            ei, lauf, ol = k.mat('eisenm', 0x2c3034, rough=.4, metal=.7), k.mat('lauf', 0x1e2124, rough=.35, metal=.8), k.mat('olivk', 0x59603c, rough=.8, var=.14, dirtk=.35)
            for mx, my in ((36, 12.6), (39.4, 13.2), (37.4, 15.4), (84, -12.8), (87, -13.6), (62, -12.6)): z1 = hz(mx, my) - .2; k.bei(mx, my, R.uniform(-.4, .4), lambda: (k.box(-1.4, -.95, 2.8, 1.9, z1, z1 + 1.8, ol if my > 0 else brett[2], .12), k.box(-1.45, -.12, 2.9, .24, z1, z1 + 1.88, brett[1], .03), k.box(-1, -1, .24, 2, z1, z1 + 1.88, brett[1], .03), k.box(.76, -1, .24, 2, z1, z1 + 1.88, brett[1], .03)))
            for mx, s in ((14, -1), (62, 1), (90, -1)):   # ladders
                for t in (-.7, .7): k.rohr([(mx + t, s * 3, -9.8), (mx + t, s * 6, 3.6)], .2, brett[2])
                for i in range(8): q = i / 8; k.rohr([(mx - .7, s * (3 + 3 * q), -9 + 12 * q), (mx + .7, s * (3 + 3 * q), -9 + 12 * q)], .15, brett[2])
        if kaputt:
            for i in range(26): x, y = R.uniform(0, LANG), R.gauss(0, 6); k.bei(x, y, R.uniform(0, 3.1), lambda: k.box(-R.uniform(1.5, 4), -.35, R.uniform(3, 7), .7, 0, .4, R.choice((holz, holz2)), .05), hz(x, y) + .1)
    return bau
def graben_nach(a):                    # the edge runs out into the ground
    import numpy as np
    h, w = a.shape[:2]; r = np.random.RandomState(9); L = LANG * FEIN; x = np.arange(w) - RAND * FEIN; n = np.zeros((2, w))
    for m in (1, 2, 3, 4, 6, 9, 14, 22, 35):
        for j in (0, 1): n[j] += np.sin(TAU * m * x / L + r.rand() * TAU) / m ** .55
    y = (np.arange(h) + .5 - h / 2) / FEIN; e = 21.5 + np.where(y[:, None] < 0, n[0][None], n[1][None]) * 1.1; g = r.rand(h, w)
    t = np.clip((e - np.abs(y)[:, None]) / 9 + (g - .5) * .16, 0, 1)
    a = a.copy(); d = a[..., :3].mean(-1) ; t = np.where((np.abs(y)[:, None] > 17) & (d > 135), np.maximum(t, .55), t); a[..., 3] *= t * t * (3 - 2 * t); return a
def graben(): return streifen('graben', 56, graben_bau(False), graben_nach)
def grabenK(): return streifen('grabenK', 56, graben_bau(True), graben_nach)

# ------------------------------------------------------------------------------------------------ trains
OWNC = 0x1000000 + 128
def glas(k): return k.mat('glas', 0x1c2f3c, rough=.12, metal=.3, var=.05, dirtk=0)
def gestell(k, l, w=7.4):              # frame, buffers, wheels
    d = k.mat('gestell', 0x2c3035, rough=.7, metal=.3, var=.2); k.box(-l / 2 + .7, -w / 2, l - 1.4, w, 2.4, 3.4, d, .15)
    for s in (-1, 1):
        k.box(s * (l / 2 - .7) - .35, -w / 2 - .1, .7, w + .2, 2.3, 3.7, d, .1); k.box(s * l / 2 - .9, -.45, 1.8, .9, 2.4, 3.1, k.mat('kupplung', 0x5b4a3c, rough=.6, metal=.4), .1)
        for t in (-2, 2): k.dreh(s * (l / 2 - .05), t, [(.62, 2.6), (.62, 3.3)], d, 12)
        for q in (-1, 1): k.box(s * (l / 2 - 5) - 2.6, q * 3.3 - .4, 5.2, .8, .6, 2.6, d, .15)
def lok1(k):                           # a diesel engine: long hood with fans, the cab in front
    l = 22.4; own, dun, grau, hell, gl = k.mat('own', OWNC, rough=.35, metal=.1, var=.05, dirtk=.25), k.mat('own', OWNC - 70, rough=.4, var=.05, dirtk=.2), k.mat('grau', 0x4b5157, rough=.6, metal=.3), k.mat('hell', 0xdfe3e4, rough=.4, var=.05, dirtk=.15), glas(k)
    gestell(k, l, 8.4); k.box(-10.6, -4.2, 21.2, 8.4, 3.2, 3.8, grau, .15); k.box(-10.1, -2.9, 13.6, 5.8, 3.7, 9.6, own, .55)
    for x in (-8, -4.6, -1.2): k.dreh(x, 0, [(1.7, 9.5), (1.7, 10), (1.5, 10.1)], grau, 28); k.dreh(x, 0, [(1.35, 10.02), (1.35, 10.16)], k.mat('luft', 0x17191c, rough=.9), 24); [k.bei(x, 0, a * 1.047, lambda: k.box(-1.35, -.09, 2.7, .18, 10.15, 10.25, k.mat('hellg', 0x8d959b, rough=.5, metal=.5), 0)) for a in range(3)]
    k.box(1.6, -1.1, 1.3, 2.2, 9.5, 10.6, grau, .15); k.box(3.4, -4, 5, 8, 3.6, 10.8, dun, .4); k.box(3.6, -3.7, 4.6, 7.4, 10.6, 11.1, own, .35); k.box(8.1, -3.3, .5, 6.6, 7.4, 10.1, gl, .1); k.box(8.4, -2.6, 2.2, 5.2, 3.7, 7.6, own, .5)
    k.box(3.1, -4.35, .5, 8.7, 3.8, 11.2, hell, .05); k.box(4.6, -.9, 2, 1.8, 11, 11.7, hell, .2)
    lampe = k.mat('lampe', 0xfff2c8, emit=3)
    for t in (-1.7, 1.7): k.dreh(10.45, t, [(.45, 6.9), (.45, 7.5), (.3, 7.6)], lampe, 12)
    for s in (-1, 1): k.rohr([(-10.3, s * 4, 3.8), (-10.3, s * 4, 6.4), (3, s * 4, 6.4)], .12, hell); [k.rohr([(x, s * 4, 3.8), (x, s * 4, 6.4)], .1, hell) for x in (-7, -3.7, -.4)]
def lok2(k):                           # an electric engine: one body, two pantographs
    l = 22.4; own, dun, dach, gl, hell = k.mat('own', OWNC, rough=.3, metal=.1, var=.04, dirtk=.15), k.mat('own', OWNC - 60, rough=.4, var=.04, dirtk=.15), k.mat('dach', 0x9fa7ac, rough=.5, metal=.35, var=.1), glas(k), k.mat('hell', 0xe4e7e8, rough=.4, var=.05, dirtk=.1); gestell(k, l, 8.2)
    k.prisma([(-9.6, -4.1), (9.6, -4.1), (10.9, -2.6), (10.9, 2.6), (9.6, 4.1), (-9.6, 4.1), (-10.9, 2.6), (-10.9, -2.6)], 2.8, 9.6, own, .6); k.box(-8.2, -2.9, 16.4, 5.8, 9.4, 10.4, dach, .35)
    for s in (-1, 1):
        k.box(s * 9.9 - .55, -2.9, 1.1, 5.8, 8.3, 9.85, gl, .2); k.box(s * 8.7 - .3, -4.05, .6, 8.1, 9.3, 9.75, hell, .05)
        iso = k.mat('iso', 0x6d3a2a, rough=.35)
        for q in (-1.5, 1.5): k.dreh(s * 5.4 - 1.2, q, [(.42, 10.3), (.42, 11.2)], iso, 12); k.dreh(s * 5.4 + 1.2, q, [(.42, 10.3), (.42, 11.2)], iso, 12)
        st = k.mat('buegel', 0x2f3337, rough=.4, metal=.7); k.rohr([(s * 5.4 - 1.6, -1.6, 11.2), (s * 5.4 + 1.6, -1.6, 11.2), (s * 5.4 + 1.6, 1.6, 11.2), (s * 5.4 - 1.6, 1.6, 11.2)], .2, st, True); z = 14 if s > 0 else 11.8; k.rohr([(s * 5.4 - 1.4, 0, 11.2), (s * 5.4 + 1.8, 0, z)], .2, st)
        for t in (-.35, .35): k.rohr([(s * 5.4 + 1.8 + t, -3, z), (s * 5.4 + 1.8 + t, 3, z)], .16, st)
    for x in (-1.9, 0, 1.9): k.box(x - .7, -1.9, 1.4, 3.8, 10.3, 10.9, k.mat('luft', 0x3a4046, rough=.7, metal=.3), .1)
    lampe = k.mat('lampe', 0xfff2c8, emit=3)
    for t in (-2.1, 2.1): k.dreh(10.75, t, [(.42, 5), (.42, 9.4), (.3, 9.6)], lampe, 12)
BUNT = [0xb8482f, 0x2f6a9e, 0xc98a2c, 0x4d7f49, 0x8a9198, 0x7a3b36]
def kiste(k, x, y, l, w, z0, z1, c):   # a container
    m = k.mat('kiste%x' % c, c, rough=.5, metal=.15, var=.1, dirtk=.3); r = k.mat('kistr%x' % c, __import__('kern').tone(c, -.28), rough=.5, metal=.15); k.box(x - l / 2, y - w / 2, l, w, z0, z1, m, .1)
    for i in range(1, int(l / .8)): k.box(x - l / 2 + i * .8 - .13, y - w / 2 + .35, .26, w - .7, z1 - .02, z1 + .14, m, .04)
    for q in (-1, 1): k.box(x + q * (l / 2 - .2) - .2, y - w / 2 - .04, .4, w + .08, z0, z1 + .16, r, .05)
def wagen(n):
    def bau(k):
        l = 19.2; gestell(k, l, 7.8); deck = k.mat('deck', 0x4a5259, rough=.7, metal=.3, var=.2, dirtk=.45); k.box(-9, -3.9, 18, 7.8, 3.2, 3.8, deck, .12)
        for i in range(-4, 5): k.box(i * 2 - .1, -3.6, .2, 7.2, 3.8, 3.95, k.mat('rippe', 0x33393e, rough=.7), 0)
        for i in range(n): kiste(k, -6 + i * 6, 0, 5.7, 7.2, 3.8, 10, OWNC if i == 1 else BUNT[(i * 3 + 1) % 6])
    return bau
def tank(k):
    l = 19.2; gestell(k, l, 7.4); m, g = k.mat('kessel', 0xd8dbd8, rough=.35, metal=.25, var=.06, dirt=0x4d3a28, dirtk=.45), k.mat('grau', 0x6b7378, rough=.6, metal=.4); r = 3.7; n = 40; v, f = [], []; P = [(-8.6, .3), (-8.4, 1.8), (-7.7, 3), (-6.8, r), (6.8, r), (7.7, 3), (8.4, 1.8), (8.6, .3)]
    for x, q in P: v += [(x, q * math.cos(TAU * i / n), 6.8 + q * math.sin(TAU * i / n)) for i in range(n)]
    k.mesh('kessel', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(P) - 1) for i in range(n)], m, smooth=True)
    for x in (-5.4, 5.4): k.mesh('band', [(x + a, 3.8 * math.cos(TAU * i / n), 6.8 + 3.8 * math.sin(TAU * i / n)) for a in (-.35, .35) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], k.mat('own', OWNC, rough=.4, dirtk=.15), smooth=True)
    for s in (-1, 1): [k.rohr([(x, s * .1, 10.6), (x, s * 2.4, 9.8), (x, s * 3.95, 7), (x, s * 4, 3.4)], .13, g) for x in (-.5, .5)]; [k.rohr([(-.5, s * y, z), (.5, s * y, z)], .1, g) for y, z in ((1.2, 10.4), (2, 10), (2.8, 9.3), (3.4, 8.4), (3.8, 7.4), (4, 6.2), (4, 5), (4, 4))]
    k.box(-6, -.75, 12, 1.5, 10.5, 10.75, g, .05); [k.rohr([(-6, s * 1.2, 10.5), (-6, s * 1.2, 12), (6, s * 1.2, 12), (6, s * 1.2, 10.5)], .1, g) for s in (-1, 1)]; k.dreh(0, 0, [(1.35, 10.4), (1.35, 11.4), (1.1, 11.6)], g, 24); k.box(-.4, -3.9, .8, 7.8, 10, 10.2, g, .05)
def erz(voll):
    def bau(k):
        l = 19.2; gestell(k, l, 7.6); m, i = k.mat('own', OWNC - 30, rough=.6, metal=.1, var=.12, dirt=0x5a3a22, dirtk=.6), k.mat('innen', 0x4a3a30, rough=.85, var=.3)
        for s in (-1, 1): a, b = sorted((s * 3.5, s * 4.1)); k.box(-8.9, a, 17.8, b - a, 3.2, 9.4, m, .1); k.box(s * 8.7 - .3, -4, .6, 8, 3.2, 9.4, m, .1); [k.box(x - .25, s * 4.1 - .3, .5, .6, 3.4, 9.6, m, .05) for x in (-6, -3, 0, 3, 6)]
        k.box(-8.6, -3.6, 17.2, 7.2, 3.2, 4.6, i, 0); k.box(-.2, -3.6, .4, 7.2, 4, 9.2, m, 0)
        if voll:
            R = random.Random(4); P = []
            for q in range(1500): x, y = R.uniform(-8.3, 8.3), R.uniform(-3.4, 3.4); h = 8.2 + 1.7 * math.cos(y / 3.6 * 1.4) * (1 - abs(abs(x) - 4.2) / 7); P.append((x, y, h - R.uniform(0, .4), R.uniform(.25, .6)))
            k.box(-8.4, -3.5, 16.8, 7, 4, 8.4, i, 0); steine(k, P, rand_mat(k, 'erzs', [0x3a3432, 0x2d2927, 0x4b413b, 0x57483d, 0x23201f]), R)
    return bau
def panzer(n):
    def bau(k):
        wagen(0)(k); m, d, kett = k.mat('oliv', 0x5d6240, rough=.8, var=.16, dirtk=.4), k.mat('olivd', 0x474c31, rough=.8, var=.12), k.mat('kette', 0x2b2c28, rough=.85, bump=.3)
        for i in range(n):
            x = -4.6 + i * 9.2
            for s in (-1, 1): k.box(x - 3.8, s * 2.7 - .8, 7.6, 1.6, 3.9, 5.5, kett, .3)
            k.box(x - 3.5, -2, 7, 4, 4.6, 6.4, m, .3); k.prisma([(x - 2.4, -1.5), (x + .4, -1.9), (x + 1.7, -.9), (x + 1.7, .9), (x + .4, 1.9), (x - 2.4, 1.5)], 6.3, 8, m, .25); k.rohr([(x + 1.5, 0, 7.2), (x + 5, 0, 7.4)], .28, d); k.dreh(x - .7, -.7, [(.55, 8), (.5, 8.4)], d, 14)
    return bau
def person(k):
    l = 19.2; gestell(k, l, 7.8); m, own, g = k.mat('wand', 0xd9dcda, rough=.4, metal=.15, var=.05, dirtk=.15), k.mat('own', OWNC, rough=.4, var=.05, dirtk=.15), k.mat('grau', 0x767e84, rough=.55, metal=.4); k.box(-9.3, -4.05, 18.6, 8.1, 2.8, 7.6, own, .3); k.box(-9.2, -3.7, 18.4, 7.4, 7.4, 9.6, m, .9)
    for s in (-1, 1): k.box(-8.6, s * 3.95 - .12, 17.2, .24, 6, 7.6, glas(k), 0)
    for x in (-6, 0, 6): k.box(x - 1.7, -1.6, 3.4, 3.2, 9.4, 10.3, g, .25); [k.box(x - 1.3 + i * .6, -1.2, .25, 2.4, 10.2, 10.4, k.mat('luft', 0x2b3035, rough=.7), 0) for i in range(5)]
    for x in (-3, 3): k.dreh(x, 0, [(.5, 9.5), (.5, 10)], g, 12)
def lok3(l):                            # heavy freight: a wide hood, two rows of fans, stripes on its nose; they run in pairs
    def bau(k):
        own, grau, gelb, schw, g = k.mat('own', OWNC - 24, rough=.4, metal=.1, var=.08, dirtk=.4), k.mat('grau', 0x3a3f44, rough=.6, metal=.3, dirtk=.4), k.mat('gelbl', 0xe8b422, rough=.5, dirtk=.25), k.mat('schwarz', 0x1b1e21, rough=.7), glas(k); h = l / 2
        gestell(k, l, 8.6); k.box(-h + .6, -4.3, l - 1.2, 8.6, 3.2, 3.9, grau, .12); k.box(-h + 1, -3.2, l * .66, 6.4, 3.8, 10, own, .4); k.box(-h + 1.2, -3.8, l * .26, 7.6, 8.6, 10.6, own, .35)
        for x in (-h + 2.6, -h + 5.4): [(k.dreh(x, y, [(1.25, 10.5), (1.25, 11), (1.05, 11.1)], grau, 24), k.dreh(x, y, [(.95, 11.02), (.95, 11.12)], schw, 20), [k.bei(x, y, a * 1.047 + .3, lambda: k.box(-.95, -.07, 1.9, .14, 11.1, 11.2, k.mat('hellg', 0x8d959b, rough=.5, metal=.5), 0)) for a in range(3)]) for y in (-1.8, 1.8)]
        for i in range(5): k.box(-h + 8 + i * .9, -2.4, .5, 4.8, 9.95, 10.3, schw, .04)
        k.dreh(-h + 13.2, -1, [(.6, 9.9), (.6, 11.2), (.42, 11.25)], schw, 14); k.dreh(-h + 13.2, 1, [(.6, 9.9), (.6, 11.2), (.42, 11.25)], schw, 14)
        k.box(h - 6.4, -4.1, 3.6, 8.2, 3.7, 11, own, .35); k.box(h - 6.1, -1.4, 2.8, 2.8, 10.9, 11.7, k.mat('klima', 0xdadedf, rough=.5), .2); k.box(h - 3, -3.5, .45, 7, 7.8, 10.4, g, .08); k.box(h - 2.8, -2.8, 2, 5.6, 3.7, 7.4, own, .3)
        for i in range(8): k.box(h - .95, -4.2 + i * 1.05, .5, 1.05, 3, 4.4, gelb if i % 2 else schw, 0)
        for s in (-1, 1):
            k.rohr([(-h + 1, s * 4.1, 3.8), (-h + 1, s * 4.1, 6.4), (h - 6.6, s * 4.1, 6.4)], .13, gelb); [k.rohr([(x, s * 4.1, 3.8), (x, s * 4.1, 6.4)], .1, gelb) for x in (-h + 4, -h + 7, -h + 10)]; k.dreh(h - 1.05, s * 1.7, [(.45, 7), (.45, 7.6), (.3, 7.7)], k.mat('lampe', 0xfff2c8, emit=3), 12)
    return bau
def wagen2(k):                         # one long container and a short one
    wagen(0)(k); kiste(k, -2.9, 0, 11.6, 7.2, 3.8, 10, 0x2f6a9e); kiste(k, 6.1, 0, 5.6, 7.2, 3.8, 10, 0xc98a2c)
def wagen3(k):                         # mixed colours
    wagen(0)(k); [kiste(k, x, 0, 5.7, 7.2, 3.8, 10, c) for x, c in ((-6, 0x4d7f49), (0, 0xb8482f), (6, 0xd8dbd8))]
def gas(k):                            # three white balls of gas on a flat car
    wagen(0)(k); m, g = k.mat('gas', 0xe8e9e4, rough=.3, metal=.15, var=.05, dirtk=.3, dirt=0x6b5a45), k.mat('grau', 0x6b7378, rough=.6, metal=.4)
    for x in (-6, 0, 6): k.dreh(x, 0, [(3.15 * math.cos(a * .157 - .6), 7 + 3.15 * math.sin(a * .157 - .6)) for a in range(14)], m, 40); k.dreh(x, 0, [(.8, 9.9), (.8, 10.6), (.5, 10.7)], g, 18); k.box(x - .3, -3.6, .6, 2.4, 8, 10.2, g, .05); k.dreh(x, 0, [(3.22, 6.6), (3.22, 7.4)], k.mat('own', OWNC, rough=.4, dirtk=.1), 40, deckel=False)
def rakete(k):                         # a missile lying on its cradle
    wagen(0)(k); m, d, o = k.mat('rakete', 0xcfd2cb, rough=.4, metal=.1, var=.05, dirtk=.25), k.mat('olivd', 0x474c31, rough=.8), k.mat('spitze', 0xb23a2c, rough=.45)
    n = 32; P = [(-8, 1.6), (-7.4, 2.1), (3.6, 2.1), (5.6, 1.6), (7.4, .8), (8.7, .1)]; ring = lambda x, q: [(x, q * math.cos(TAU * i / n), 6.6 + q * math.sin(TAU * i / n)) for i in range(n)]
    for a, b in zip(P, P[1:]): k.mesh('rk', ring(*a) + ring(*b), [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], o if a[0] >= 3.6 else m, smooth=True)
    for x in (-5.5, 1.5): k.box(x - .5, -3, 1, 6, 3.8, 6, d, .15); k.mesh('gurt', ring(x - .25, 2.18) + ring(x + .25, 2.18), [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], d, smooth=True)
    for s in (-1, 1): k.mesh('flosse', [(-8, s * 1.9, 6.6), (-5.4, s * 1.9, 6.6), (-7.2, s * 3.9, 6.7), (-8.2, s * 3.9, 6.7)], [(0, 1, 2, 3)], d); k.box(-8, -.1, 2.4, .2, 8, 10.2, d, 0)
def kuehl(k):                          # a closed goods van: ribbed roof, hatches, a cooling unit
    l = 19.2; gestell(k, l, 7.8); m, rb = k.mat('van', 0x8f4b34, rough=.65, var=.14, dirtk=.45), k.mat('vanr', 0xb9bdbb, rough=.5, metal=.25, var=.1, dirtk=.4, dirt=0x6a4530); k.box(-9.2, -4, 18.4, 8, 3, 9.6, m, .2); k.box(-9.1, -3.7, 18.2, 7.4, 9.4, 10.3, rb, .7)
    for i in range(12): k.box(-8.6 + i * 1.56, -3.5, .22, 7, 10.2, 10.5, rb, .05)
    k.box(-8.3, -1.6, 3, 3.2, 10.2, 11.4, k.mat('klima', 0xdadedf, rough=.5), .2); k.dreh(-6.8, 0, [(1.1, 11.4), (1.1, 11.5)], k.mat('luft', 0x2b3035, rough=.7), 22); k.box(-4.6, -.6, 13, 1.2, 10.4, 10.7, k.mat('steg', 0x687176, rough=.7, metal=.4), .05)
    for s in (-1, 1): k.box(-1.6, s * 4 - .12, 3.4, .24, 3.4, 9.2, k.mat('own', OWNC, rough=.5), 0)
def holz(k):                           # logs between stakes
    wagen(0)(k); R = random.Random(2); r = [k.mat('stamm%d' % i, c, rough=.95, var=.35, scale=.8, bump=.5, dirtk=.4) for i, c in enumerate((0x7a5736, 0x8c6a44, 0x664629))]; e = k.mat('schnitt', 0xd0aa72, rough=.8)
    for x0 in (-4.6, 4.6):
        for lage, n in enumerate((6, 5, 4)):
            for i in range(n): y = (i - (n - 1) / 2) * 1.16; z = 4.5 + lage * 1.05; q = R.uniform(-.3, .3); k.rohr([(x0 - 4.1 + q, y, z), (x0 + 4.1 + q, y, z)], .56, r[R.randrange(3)]); k.rohr([(x0 - 4.16 + q, y, z), (x0 + 4.16 + q, y, z)], .5, e)
        for x in (x0 - 2.6, x0 + 2.6): [k.box(x - .2, s * 3.6 - .2, .4, .4, 3.6, 8.2, k.mat('rungen', 0x59636a, rough=.5, metal=.4), .05) for s in (-1, 1)]; k.rohr([(x, -3.6, 8), (x, -1.6, 7.6), (x, 1.6, 7.6), (x, 3.6, 8)], .1, k.mat('gurt', 0xd9a92c, rough=.6))
def silo(k):                           # cement: a grey vessel with three funnels, lids on its back
    l = 19.2; gestell(k, l, 7.4); m, g = k.mat('zement', 0xa9adab, rough=.55, metal=.15, var=.12, dirtk=.55, dirt=0xe0dcd0), k.mat('grau', 0x6b7378, rough=.6, metal=.4); n = 36; P = [(-8.7, 2.6), (-8.2, 3.6), (-2.9, 3.6), (-2.7, 3.3), (-2.5, 3.6), (2.5, 3.6), (2.7, 3.3), (2.9, 3.6), (8.2, 3.6), (8.7, 2.6)]
    v = [(x, q * math.cos(TAU * i / n), 6.6 + q * math.sin(TAU * i / n)) for x, q in P for i in range(n)]; k.mesh('silo', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(P) - 1) for i in range(n)], m, smooth=True)
    for x in (-5.4, 0, 5.4): k.dreh(x, 0, [(1.1, 10), (1.1, 10.8), (.9, 10.9)], g, 22)
    k.box(-8, 1.5, 16, .7, 9.6, 9.9, g, .04); k.box(-8, -2.2, 16, .7, 9.6, 9.9, g, .04); k.box(7.2, -3.6, .7, 7.2, 8.4, 8.7, k.mat('own', OWNC, rough=.5), .05)
def autos(k):                          # new cars on two decks
    wagen(0)(k); st = k.mat('rahmen', 0xc9ced1, rough=.5, metal=.4); R = random.Random(5)
    for s in (-1, 1): k.box(-9, s * 3.7 - .25, 18, .5, 7.4, 8, st, .06); [k.box(x - .2, s * 3.7 - .2, .4, .4, 3.8, 7.6, st, 0) for x in (-8, -3, 3, 8)]
    k.box(-9, -3.4, 18, 6.8, 7.3, 7.6, k.mat('steg', 0x687176, rough=.7, metal=.4), 0)
    for x in (-6.4, -2.1, 2.2, 6.5):
        for y in (-1.7, 1.7): c = R.choice((0xb23a2c, 0xe9ebec, 0x2f5f9e, 0x26292c, 0xc9a227, 0x8a9198, OWNC)); m = k.mat('auto%x' % c, c, rough=.22, metal=.2, var=.02, dirtk=0); k.box(x - 1.8, y - .75, 3.6, 1.5, 7.9, 8.8, m, .28); k.box(x - 1, y - .62, 2, 1.24, 8.7, 9.5, glas(k), .22); k.box(x - .6, y - .56, 1.2, 1.12, 9.35, 9.62, m, .12)
def zug(name, bau, zelle=32):
    import numpy as np, bpy
    from kern import Kern
    from mathutils import Matrix
    k = Kern(zelle * 8, zelle * 4, boden=False); k.M = Matrix(((1, 0, 0, 0), (0, -1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
    for i in range(32): k.bei((i % 8 + .5) * zelle, (i // 8 + .5) * zelle, TAU * i / 32, lambda: bau(k))
    teile = [o for o in k.col.objects]; studio(k, k.w, k.h); licht(k); a, own = knips(k, True)
    size = sichern(a, name); hat = bool(own is not None and own.max() > .02)
    if hat: sichern(np.dstack([a[..., :3], np.clip(own, 0, 1) * 255]), name + '.own', 88)
    boden(k)
    for o in teile: o.visible_camera = False
    b, _ = knips(k); n = zelle * FEIN
    for r in range(4):                 # shadows fall right and down only: what lies left or above is the neighbour's
        for q in range(8): c = (slice(r * n, r * n + n), slice(q * n, q * n + n)); m = a[c][..., 3] > 120; b[c][:max(0, np.where(m.any(1))[0][0] - 3), :, 3] = 0; b[c][:, :max(0, np.where(m.any(0))[0][0] - 3), 3] = 0
    sichern(np.dstack([b[..., :3] * 0 + 10, b[..., 3] * .8]), name + '.sch', 80)
    return dict(w=size[0], h=size[1], c=zelle * FEIN, k=16, own=hat)

# ------------------------------------------------------------------------------------------------ stations (t along the track from its end, d to the side of the house)
# A small town: the track sinks into an open cutting between concrete walls and goes under a portal. A large one: a hall
# of glass before a head house. A factory or a port: a hall with a gate. Trains always vanish under an edge, never in the open.
B0, TIEF = 6.3, 16                     # half the width of the cutting, how deep it gets
def sinkt(t, P, T): q = min(1, max(0, (T - t) / (T - P))); return -TIEF * q * q * (3 - 2 * q)
def bahn_auf(k, P, T, hoehe):          # a track that follows a height: ballast, sleepers, rails
    R = random.Random(11); beton, rost, kopf = k.mat('beton', 0xa9a49a, rough=.9, var=.2, dirtk=.4), k.mat('rost', 0x6e4429, rough=.85), k.mat('kopf', 0xf2f5f7, rough=.3, metal=.25, var=.04, dirtk=0); n = int((T - P) / 2) + 1; X = [P + (T - P) * i / n for i in range(n + 1)]
    def band(d0, d1, h, m, dick=.5): k.mesh('band', [(x, d, hoehe(x) + z) for x in X for d, z in ((d0, h - dick), (d0, h), (d1, h), (d1, h - dick))], [(i * 4 + a, i * 4 + a + 1, i * 4 + a + 5, i * 4 + a + 4) for i in range(n) for a in (0, 1, 2)], m)
    band(-B0, B0, .2, k.mat('bettung', 0x635a4c, rough=1, var=.25))
    steine(k, [(x, R.uniform(-B0, B0), hoehe(x) + R.uniform(.15, .45), R.uniform(.26, .5)) for x in [R.uniform(P, T) for _ in range(int((T - P) * 36))]], rand_mat(k, 'schotter', [0x8d877c, 0x79746b, 0x9d968a, 0x696259, 0x857a69, 0xa8a297, 0x74706c, 0x8f8372]), R)
    x = P + 1.6
    while x < T: k.box(x - .72, -4.35, 1.44, 8.7, hoehe(x) + .2, hoehe(x) + 1.1, beton, .12); x += 3.2
    for s in (-1, 1): band(s * 2.72 - .45, s * 2.72 + .45, 1.98, rost, .6); band(s * 2.72 - .3, s * 2.72 + .3, 2.03, kopf, .05)
def gelaender(k, x0, x1, y, z):
    m = k.mat('gelaender', 0xe0b62c, rough=.5, metal=.2, dirtk=.25); n = max(1, round((x1 - x0) / 3.2))
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; k.rohr([(x, y, z), (x, y, z + 3)], .15, m)
    for h in (1.6, 3): k.rohr([(x0, y, z + h), (x1, y, z + h)], .15, m)
def einschnitt(k, P, T, innen):        # innen: what lies in the ground; else what stands above the trains
    beton, hell, dunkel, licht_ = k.mat('mauer', 0xa5a29a, rough=.9, var=.2, scale=.3, dirtk=.5, dirt=0x4d463a, bump=.3), k.mat('mauerk', 0xd2cec3, rough=.8, var=.08, dirtk=.25), k.mat('fuge', 0x55534e, rough=.95), k.mat('leuchte', 0xffe2a0, emit=4)
    A = B0 + 1.7
    if innen:
        bahn_auf(k, P - 6, T, lambda t: sinkt(t, P, T))
        for s in (-1, 1):
            a, b = sorted((s * B0, s * A)); k.box(P - 6, a, T - P + 6, b - a, -TIEF - 2, .9, beton, .08)
            x = P
            while x < T - 1: l = min(4.6, T - x); k.box(x, min(s * (B0 - .3), s * (A + .35)), l - .12, A + .35 - B0 + .3, .8, 1.6, hell, .14); x += 4.7
            x = P + 4
            while x < T - 5: k.box(x - .5, min(s * B0, s * (B0 - .55)), 1, .55, -TIEF - 1, .7, beton, .08); k.box(x + 3.7, min(s * B0, s * (B0 - .35)), 1.2, .35, -1.9, -1.4, licht_, 0); x += 9.4
            gelaender(k, P, T - 3, s * (A - .1), 1.6)
            k.box(T - 2.2, min(s * (B0 - .5), s * (A + 1)), 2.6, 3, -3, 2.3, hell, .25)
        # a stair down along the wall on the side of the house
        n, x0, x1 = (16, P + 7, P + 27) if T - P > 30 else (0, P + 7, P + 7)
        if n: k.box(x0 - 1, A + 3.9, x1 - x0 + 1, 1, -TIEF, 1.2, hell, .12); k.box(x0 - 1.8, A, 1, 4.9, -TIEF, 1.2, hell, .12)
        for i in range(n): x = x1 - (i + 1) * (x1 - x0) / n; k.box(x, A, (x1 - x0) / n + .02, 3.9, -TIEF, .3 - i * .72, k.mat('stufe', 0xbdb9ae, rough=.85, dirtk=.3), .06); k.box(x + (x1 - x0) / n - .28, A, .28, 3.9, .3 - i * .72, .36 - i * .72, k.mat('kantes', 0xe9c23a, rough=.7), 0)
        if n: gelaender(k, x0 - 1, x1, A + 4.4, 1.2)
        k.rohr([(T - 5, -A - 2.4, 0), (T - 5, -A - 2.4, 9)], .3, k.mat('mast', 0x6b7276, rough=.5, metal=.5)); k.box(T - 5.8, -A - 3.2, 1.6, 1.6, 8.4, 11, k.mat('signal', 0x15181b, rough=.5), .2); k.dreh(T - 5, -A - 2.4, [(.5, 11), (.5, 11.15)], k.mat('gruen', 0x35ff7a, emit=5), 12)
    # the portal: its roof is ground again, with a parapet over the mouth
    W = A + 5.4; k.box(-6, -W, P + 5.2, 2 * W, .2 if not innen else -2, 1.7, k.mat('platte', 0x9b988f, rough=.9, var=.12, dirtk=.4, bump=.2), .15)
    for i in range(1, 4): k.box(-6 + i * (P + 5) / 4 - .07, -W, .14, 2 * W, 1.7, 1.74, dunkel, 0)
    for s in (-1, 0, 1): k.box(-6, s * W * .5 - .07, P + 5, .14, 1.7, 1.74, dunkel, 0)
    k.box(P - 1.6, -W - .6, 2.2, 2 * W + 1.2, -3 if not innen else -6, 3.6, beton, .15); k.box(P - 1.9, -W - .9, 2.8, 2 * W + 1.8, 3.5, 4.3, hell, .2)
    for i in range(-3, 4): k.box(P + .3, i * 3.4 - .5, .75, 1, -2, 4.1, hell, .1)
    for s in (-1, 1): k.box(P - 2.4, s * (W - .2) - 1.6, 3.8, 3.2, -2, 5.4, hell, .3); k.dreh(P - .5, s * (W - .2), [(.8, 5.4), (.8, 6), (.5, 6.6)], licht_, 16)
    R = random.Random(8); gr = rand_mat(k, 'hecke', [0x3f5a24, 0x4c6b2c, 0x34501f, 0x5b7733, 0x2d451b])
    for s in (-1, 1):
        k.box(-4.6, s * 8.4 - 2.2, P - .4, 4.4, 1.6, 2.3, hell, .15); steine(k, [(R.uniform(-3.8, P - 5.6), s * 8.4 + R.uniform(-1.5, 1.5), 2.3 + R.random() * 1.6, R.uniform(.45, .95)) for _ in range(200)], gr, R)
    k.box(-3, -2.3, 5.4, 4.6, 1.7, 4, k.mat('luefter', 0x7f888d, rough=.5, metal=.4), .3); k.dreh(-.3, 0, [(1.7, 4), (1.7, 4.4), (1.5, 4.5)], k.mat('luefterd', 0x2b3035, rough=.7), 28)
    if not innen:                      # frames for the wire over the cutting
        st = k.mat('joch', 0x59636a, rough=.45, metal=.5)
        for x in (P + 9, T - 6) if T - P > 30 else (P + 11,):
            for d in (-.45, .45): k.rohr([(x + d, -A - 1.2, 9), (x + d, A + 1.2, 9)], .2, st)
            for i in range(-7, 8): k.rohr([(x + (.45 if i % 2 else -.45), i * 1.25, 9), (x + (-.45 if i % 2 else .45), (i + 1) * 1.25, 9)], .1, st)
            for s in (-1, 1): k.box(x - .7, s * (A + 1.2) - .7, 1.4, 1.4, 0, 9.4, st, .1)
            k.dreh(x, 0, [(.35, 7.6), (.35, 9)], k.mat('iso', 0x6d3a2a, rough=.35), 10)
def dachglas(k, t, d, w, h, z, r=1.1):  # a vault of glass over the track: ribs of steel, panes
    steel, gl, alu = k.mat('bogen', 0xe3e8ea, rough=.35, metal=.4, var=.04, dirtk=.08), k.mat('scheibe', 0x6f9fb4, rough=.08, metal=.4, var=.1, scale=.15, dirtk=.1), k.mat('first', 0xf0f3f4, rough=.35, metal=.4, dirtk=.1); n = 16
    if 'glasig' not in k.meta: k.meta = dict(glasig=1); k.aov(gl, 'glut', 1)
    prof = [(d + h / 2 - h / 2 * math.cos(math.pi * i / n), z + r * h / 4 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    k.mesh('glas', [(x, y, q) for x in (t, t + w) for y, q in prof], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], gl, smooth=True); m = max(2, round(w / 3.4))
    for i in range(m + 1): x = t + w * i / m; k.rohr([(x, y, q + .1) for y, q in prof], .5 if i in (0, m) else .3 if i % 3 == 0 else .16, steel)
    for j in range(1, n): k.rohr([(t, prof[j][0], prof[j][1] + .06), (t + w, prof[j][0], prof[j][1] + .06)], .1, steel)
    k.box(t - .3, d + h / 2 - 1.1, w + .6, 2.2, prof[n // 2][1] - .1, prof[n // 2][1] + 1, alu, .3)
    for s in (0, 1): k.box(t - .3, d + s * h - .8, w + .9, 1.6, z - 1.2, z + .5, k.mat('sockel', 0xc4c0b5, rough=.8, dirtk=.25), .2)
def satteldach(k, t, d, w, h, z, c, laengs=True, wand=0xb9b2a4, steil=.2):
    m, m2 = k.mat('dach%x' % c, c, rough=.55, var=.12, dirtk=.25), k.mat('wand%x' % wand, wand, rough=.85); k.box(t + .4, d + .4, w - .8, h - .8, 0, z, m2, .1)
    if laengs: f = h * steil; V = [(t, d, z), (t + w, d, z), (t + w, d + h, z), (t, d + h, z), (t, d + h / 2, z + f), (t + w, d + h / 2, z + f)]
    else: f = w * steil; V = [(t + w, d, z), (t + w, d + h, z), (t, d + h, z), (t, d, z), (t + w / 2, d, z + f), (t + w / 2, d + h, z + f)]
    k.mesh('dach', V + [(x, y, z - .4) for x, y, _ in V[:4]], [(0, 1, 5, 4), (3, 2, 5, 4), (0, 4, 3), (1, 5, 2), (0, 1, 7, 6), (3, 2, 8, 9), (6, 7, 8, 9)], m); l = w if laengs else h; n = max(3, int(l / .9))
    for i in range(n + 1):
        q = i / n
        for a, e in ((0, 4), (3, 4)): A, E, d0 = V[a], V[e], [V[1][i2] - V[0][i2] for i2 in (0, 1)]; k.rohr([(A[0] + d0[0] * q, A[1] + d0[1] * q, A[2] + .06), (E[0] + d0[0] * q, E[1] + d0[1] * q, E[2] + .06)], .1, m)
    fm = k.mat('dachf%x' % c, __import__('kern').tone(c, .16), rough=.55, dirtk=.15)
    if laengs: k.box(t - .1, d + h / 2 - .35, w + .2, .7, z + f - .1, z + f + .25, fm, .12)
    else: k.box(t + w / 2 - .35, d - .1, .7, h + .2, z + f - .1, z + f + .25, fm, .12)
LAENGE = dict(kurz=7, guek=6, gueter=10, halt=12, bahnhof1=13, bahnhof2=13, bahnhof3=16); PORT = 10.5; TOR = 21
def bahnhof(art):
    L = LAENGE[art] * 4
    def leute(k, R, x, y):
        c = R.choice((0x2f3b52, 0x7a2f2f, 0x3d5a40, 0xc9b99a, 0x222429, 0x8d5b34)); a = R.random() * 3.1; k.bei(x, y, a, lambda: k.box(-.34, -.55, .68, 1.1, 2.3, 4, k.mat('leut%x' % c, c, rough=.9), .25)); k.dreh(x, y, [(.27, 4), (.29, 4.4), (.1, 4.75)], k.mat('haar', R.choice((0x4a3323, 0x2a211b)), rough=.9), 8)
    def haus(k, t, d, w, h, z):        # the station's house beside
        satteldach(k, t, d, w, h, z, OWNC - 10, wand=0xcfc6b2, steil=.26); k.box(t + w * .2, d + h * .16, 1.5, 1.5, z - 1, z + 4.2, k.mat('kamin', 0x8a4a35, rough=.9), .1)
        for i in range(2): k.box(t + w * (.45 + i * .25), d + h * .18, 1.5, 1.7, z - .5, z + h * .26 * .5 + 1, k.mat('gaube', 0xe3ddcc, rough=.7), .1); k.box(t + w * (.45 + i * .25) + .25, d + h * .18 - .06, 1, .8, z, z + h * .26 * .5 + .7, glas(k), 0)
    def vordach(k, t, d, w, h, z):
        m = k.mat('own', OWNC + 10, rough=.45, metal=.1, var=.06, dirtk=.2); k.box(t, d, w, h, z, z + .6, m, .12); k.box(t + .5, d + h / 2 - .4, w - 1, .8, z + .55, z + .9, k.mat('rinne', 0xd9dedf, rough=.5, metal=.2), .1)
        for i in range(int(w / 2.4)): k.box(t + 1.2 + i * 2.4 - .1, d + .2, .2, h - .4, z + .55, z + .72, m, 0)
    gross, H0 = art in ('bahnhof2', 'bahnhof3'), 13
    HL = dict(bahnhof2=22, bahnhof3=30).get(art, 0)
    def unten(k):
        beton, kante, stahl, gelb = k.mat('steig', 0xaeaca4, rough=.85, var=.1, dirtk=.4, bump=.15), k.mat('kante', 0xe9e4d2, rough=.7, dirtk=.15), k.mat('stahl', 0x59636a, rough=.5, metal=.4), k.mat('gelb', 0xd9a92c, rough=.6, dirtk=.3); R = random.Random(3)
        def steig(x0, x1, d, h, innen):
            k.box(x0, d, x1 - x0, h, -1, 2.3, beton, .15); k.box(x0, d if innen > 0 else d + h - .8, x1 - x0, .8, 2.28, 2.42, kante, 0); q = d + 1.3 if innen > 0 else d + h - 1.7; k.box(x0, q, x1 - x0, .4, 2.28, 2.4, gelb, 0)
            for i in range(1, int((x1 - x0) / 4)): k.box(x0 + i * 4 - .06, d, .12, h, 2.29, 2.36, k.mat('fuge', 0x7c7a72, rough=.9), 0)
        if art in ('gueter', 'guek'):
            platz = k.mat('hof', 0xa09d94, rough=.9, var=.16, dirtk=.55, bump=.2)
            for a, b in ((-15, -3.4), (-2.2, 2.2), (3.4, 15)):
                for i in range(6 if art == 'gueter' else 4): k.box(-3 + i * 6.4, a, 6.3, b - a, -1, 1.9, platz, .06)
            for s in (-1, 1): k.box(-3, s * 2.72 - .3, 38.4 if art == 'gueter' else 25.6, .6, 1, 2.03, k.mat('kopf', 0xf2f5f7, rough=.3, metal=.25, dirtk=0), 0); k.box(TOR, s * 6.6 - .2, max(.5, L - TOR - 5), .4, 1.9, 1.95, gelb, 0)
            if art == 'guek': return
            for i, c in enumerate((0xa8553a, 0x3d6f9c, 0x7a838c, 0xb98a35, 0x4f7a52)): kiste(k, TOR + 4 + (i % 2) * 7.6, 9.4 + (i // 2) * 4 if i < 4 else -11, 7, 3.6, 1.9, 6.6 + (i == 1) * 0, c)
            hub = k.mat('gelbm', 0xe0a21e, rough=.5, dirtk=.2); k.box(TOR + 6, -9.4, 3.2, 2.1, 2.2, 4.4, hub, .3); k.box(TOR + 6.4, -9.1, 1.6, 1.5, 4.4, 5.6, glas(k), .2); k.box(TOR + 9.2, -9.2, 1.8, .35, 2, 2.4, stahl, 0); k.box(TOR + 9.2, -7.9, 1.8, .35, 2, 2.4, stahl, 0)
            for i in range(7): x, y = TOR + 2 + i * 1.7, -13; k.box(x, y, 1.4, 1.4, 1.9, R.uniform(2.6, 4.2), k.mat('palette', 0x9a7448, rough=.9, var=.3), .08)
            return
        if not gross:
            einschnitt(k, PORT, L, True)
            if art == 'kurz': return
            platz = k.mat('hof', 0xb0aca1, rough=.9, var=.12, dirtk=.4, bump=.2)
            for i in range(5):
                for j in range(3): k.box(PORT + 3.5 + i * 5, 13.1 + j * 4.4, 4.9, 4.3, -1, .5, platz, .06)
            for i in range(6): x, y = PORT + 5 + i * 3.6, R.uniform(13.8, 15.2); leute(k, R, x, y) if i != 2 else k.box(x, 14, 2.4, .9, .6, 1.4, k.mat('bank', 0x7f5a36, rough=.8), .1)
            return
        for s in (1, -1):
            steig(H0 - 4, L, 7 if s > 0 else -14, 7, s)
            for i in range(int((L - H0) / 7)):
                x = H0 + 3 + i * 7; k.box(x, s * 11.6 - .45, 2.4, .9, 2.3, 3, k.mat('bank', 0x7f5a36, rough=.8), .1); k.dreh(x + 4, s * 11.6, [(.28, 2.3), (.28, 7), (.7, 7.1), (.7, 7.3)], stahl, 10)
            for i in range(int(L * .55)): leute(k, R, R.uniform(H0, L - 1), s * R.uniform(8.9, 13.2))
    def oben(k):
        gr, dd = k.mat('grau', 0x59636a, rough=.5, metal=.4), k.mat('dunkel', 0x23282c, rough=.6)
        if art in ('gueter', 'guek'):
            satteldach(k, -4, -9.6, TOR + 4, 19.2, 14, 0x8d989f, wand=0x7f888d, steil=.16)
            for s in (-1, 1): k.bei(0, 0, 0, lambda: [k.box(1 + i * 5.6, s * 5 - 1.1, 3.4, 2.2, 15.2, 16.05, k.mat('licht', 0x7fb0c6, rough=.12, metal=.3), .12) for i in range(3)])
            for x in (-1, 7.6, 16): k.dreh(x, 0, [(1, 16.8), (1, 18.6), (1.3, 18.7), (1.3, 19.1), (0, 19.6)], gr, 18)
            # the gate: a strong frame with warning stripes over the track
            k.box(TOR - 1.4, -8.4, 2.4, 16.8, 9, 15.2, gr, .2)
            for i in range(14): k.box(TOR - .1, -8.4 + i * 1.2, 1.2, 1.2, 9, 15.3, k.mat('warn%d' % (i % 2), 0xe8b422 if i % 2 else 0x1d2023, rough=.6), 0)
            for s in (-1, 1): k.box(TOR + .2, s * 7 - .5, 1, 1, 14, 16, k.mat('rot', 0xff5a30, emit=3), .15)
            if art == 'guek': return
            # a crane over track and yard
            g, x = k.mat('kran', 0xe0a21e, rough=.45, metal=.1, dirtk=.25), TOR + 9
            for d in (-1.6, 1.6): k.box(x + d - .45, -14, .9, 29, 13, 14.8, g, .12)
            for i in range(10): k.box(x - 1.6, -13.4 + i * 3, 3.2, .3, 14, 14.5, g, 0)
            for s in (-13.4, 14.2): k.box(x - 3.4, s - .7, 6.8, 1.4, 1.9, 3.4, g, .2); [k.box(x + q - .4, s - .4, .8, .8, 3, 13, g, .08) for q in (-2.4, 2.4)]
            k.box(x - 2, 9, 4, 3.4, 14.6, 16.4, k.mat('katze', 0x39424a, rough=.5, metal=.3), .25); k.box(x - 2.6, 5.4, 1.8, 2.4, 11, 14.6, glas(k), .2); return
        if not gross:
            einschnitt(k, PORT, L, False)
            if art == 'kurz': return
            if art == 'halt': haus(k, PORT + 6, 19, 14, 8.4, 9)
            else: haus(k, PORT + 4, 19, 22, 10, 11); vordach(k, PORT + 5, 14.4, 20, 4.4, 7)
            return
        # the head house across the end of the track: two wings, a middle part with a glass dome and a clock
        F = 24 if art == 'bahnhof3' else 19; stein = 0xd8ceb8
        satteldach(k, -2, -F, H0 + 1, 2 * F, 14, OWNC - 10, laengs=False, wand=stein, steil=.22)
        for i in range(-3, 4):
            if abs(i) > 0: k.box(-1 + 0, i * F / 4 - 1, 2.4, 2, 13, 16.4, k.mat('gaube', 0xe3ddcc, rough=.7), .12); k.box(H0 - 4.4, i * F / 4 - 1, 2.4, 2, 13, 16.4, k.mat('gaube', 0xe3ddcc, rough=.7), .12)
        k.box(-3.6, -8, H0 + 4, 16, 0, 17.6, k.mat('mitte', stein, rough=.75, var=.08, dirtk=.25), .3); k.box(-4, -8.4, H0 + 4.8, 16.8, 17.2, 18.2, k.mat('sims', 0xefe7d6, rough=.7, dirtk=.15), .2); x = H0 / 2 - 1.6
        kup = k.mat('kuppel', 0x7fb0c2, rough=.1, metal=.35, dirtk=.05); k.dreh(x, 0, [(5.7, 18), (5.7, 18.8), (5.2, 18.9)], k.mat('sims', 0xefe7d6), 48); k.dreh(x, 0, [(5 * math.cos(a * .157), 18.8 + 3.6 * math.sin(a * .157)) for a in range(10)], kup, 48)
        for i in range(12): a = i * TAU / 12; k.rohr([(x + 5.05 * math.cos(b * .157) * math.cos(a), 5.05 * math.cos(b * .157) * math.sin(a), 18.85 + 3.65 * math.sin(b * .157)) for b in range(10)], .14, k.mat('bogen', 0xe3e8ea, rough=.35, metal=.4))
        for s in (-1, 1):              # corner towers
            k.box(-3, s * F - 3, 6, 6, 0, 19, k.mat('mitte', stein), .25); k.mesh('helm', [(-3.4, s * F - 3.4, 19), (3.4, s * F - 3.4, 19), (3.4, s * F + 3.4, 19), (-3.4, s * F + 3.4, 19), (0, s * F, 23)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], k.mat('own', OWNC - 24, rough=.45))
        dachglas(k, H0 - 1, -15, HL, 30, 13)
        for s in (1, -1): vordach(k, H0 + HL - 1, 7.8 if s > 0 else -13.4, L - H0 - HL + .2, 5.6, 9.4)
    return unten, oben, L
def loch(art, L):                      # the hole a cutting leaves in the ground: [(t0, t1, d0, d1)]
    if art not in ('halt', 'bahnhof1', 'kurz'): return None
    if art == 'kurz': return [(PORT - 6, L, -B0 - 1.2, B0 + 1.2)]
    return [(PORT - 6, L, -B0 - 1.2, B0 + 1.2), (PORT + 5.5, PORT + 27, B0 + 1, B0 + 6)]
def boden_loch(k, H, z):               # catches shadows around the holes: strips along t
    m = k.mat('fang', 0x8f8a70, dirtk=0); T = sorted({-24, 88, *(v for h in H for v in h[:2])}); out = []
    for a, b in zip(T, T[1:]):
        d = -56
        for h in sorted((h for h in H if h[0] <= a and h[1] >= b), key=lambda h: h[2]):
            if h[2] > d: out.append((a, b, d, h[2]))
            d = max(d, h[3])
        out.append((a, b, d, 56))
    for a, b, c, d in out: g = k.flach([(a, c), (b, c), (b, d), (a, d)], z, m); g.is_shadow_catcher = True
DIRS4 = [(1, 0), (0, 1), (-1, 0), (0, -1)]
def station(art):
    import numpy as np
    from kern import Kern
    from mathutils import Matrix
    unten, oben, L = bahnhof(art); Z = 112; H = loch(art, L); info = dict(c=Z * FEIN, k=16, L=L / 4, own={}, hin=8)   # hin: art pixels from the middle of a cell back to the track's end
    for wer, bau in (('u', unten), ('o', oben)):
        k = Kern(Z * 2, Z * 2)
        for i, (ux, uy) in enumerate(DIRS4):
            sd = -1 if ux else 1; dx, dy = abs(uy) * sd, abs(ux) * sd; cx, cy = (i % 2 + .5) * Z - ux * 32, (i // 2 + .5) * Z - uy * 32
            k.M = Matrix(((1, 0, 0, 0), (0, -1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))) @ Matrix(((ux, dx, 0, cx), (uy, dy, 0, cy), (0, 0, 1, 0), (0, 0, 0, 1))); bau(k)
            if H: boden_loch(k, H if wer == 'u' else [], 0 if wer == 'u' else -.05)
        studio(k, k.w, k.h); licht(k)
        if not H: boden(k, 0 if wer == 'u' else -.05)
        a, own = knips(k, True)
        weich = a[..., :3].max(-1) < 14; a[..., 3] = np.where(weich, a[..., 3] * .78, a[..., 3])     # shadows on the ground a little lighter
        if wer == 'o' and k.glasmaske is not None and art in ('bahnhof2', 'bahnhof3'): a[..., 3] *= 1 - .5 * np.clip(k.glasmaske, 0, 1)   # one sees the trains through the glass
        if H and wer == 'o':           # the deeper, the darker: over the trains too
            n = Z * FEIN
            for i, (ux, uy) in enumerate(DIRS4):
                y, x = (np.mgrid[0:n, 0:n] + .5) / FEIN - Z / 2; t = x * ux + y * uy + 32; d = np.abs(x * uy + y * ux)
                q = np.clip((L - t) / (L - PORT), 0, 1); A = .8 * q * q * (3 - 2 * q) * (d < B0) * (t > 0); b = a[i // 2 * n:(i // 2 + 1) * n, i % 2 * n:(i % 2 + 1) * n]; al = b[..., 3] / 255
                Z2 = al + A * (1 - al); b[..., :3] = (b[..., :3] * al[..., None] + np.array([10, 12, 17]) * (A * (1 - al))[..., None]) / np.maximum(Z2, 1e-3)[..., None]; b[..., 3] = Z2 * 255
        if wer == 'u':                 # trodden earth around it, so that it lies in the ground
            from PIL import Image, ImageFilter
            m = Image.fromarray(np.where(a[..., 3] > 235, 255, 0).astype(np.uint8)); f = np.asarray(m.filter(ImageFilter.GaussianBlur(20)), dtype=np.float32) / 255; g = np.random.RandomState(4); w = np.asarray(Image.fromarray((g.rand(56, 56) * 255).astype(np.uint8)).resize(m.size, Image.BICUBIC), dtype=np.float32) / 255
            t = np.clip(f * 2.4 - .12 + (w - .5) * .5, 0, 1) * np.clip(f * 5, 0, 1) * .62; al = a[..., 3] / 255; Q = al + t * (1 - al); c = np.array([98, 83, 60]) * (.9 + .2 * g.rand(*t.shape)[..., None]); a[..., :3] = (a[..., :3] * al[..., None] + c * (t * (1 - al))[..., None]) / np.maximum(Q, 1e-3)[..., None]; a[..., 3] = Q * 255
        info['w'], info['h'] = sichern(a, art + '.' + wer); hat = info['own'][wer] = bool(own is not None and own.max() > .02)
        if hat: sichern(np.dstack([a[..., :3], np.clip(own, 0, 1) * 255]), art + '.' + wer + '.own', 88)
    return info

ALLES = dict(gleis=gleis, bruecke=bruecke, brueckeG=brueckeG, kopf=kopf, graben=graben, grabenK=grabenK)
ZUEGE = dict(lok1=lok1, lok2=lok2, w0=wagen(0), w1=wagen(1), w2=wagen(2), w3=wagen(3), tank=tank, erz=erz(True), erz0=erz(False), panzer1=panzer(1), panzer2=panzer(2), person=person, nest=nest, unterstand=unterstand, trichter=trichter,
    lok3=lok3(22.4), lok3b=lok3(20.4), wa=wagen2, wb=wagen3, gas=gas, rakete=rakete, kuehl=kuehl, holz=holz, silo=silo, autos=autos)
for _n, _b in ZUEGE.items(): ALLES[_n] = (lambda n, b: lambda: zug(n, b))(_n, _b)
for _n in ('gueter', 'guek', 'kurz', 'halt', 'bahnhof1', 'bahnhof2', 'bahnhof3'): ALLES[_n] = (lambda n: lambda: station(n))(_n)

def index():                           # for alles.py: what the page needs, the strips as text
    p = OUT / 'stand.json'; B = json.loads(p.read_text()) if p.exists() else {}; out = {}
    for n, v in B.items():
        if n not in ALLES: continue
        e = {a: b for a, b in v.items() if a != 'q'}
        if v.get('data'): e['data'] = 'data:image/webp;base64,' + base64.b64encode((OUT / (n + '.webp')).read_bytes()).decode()
        out[n] = e
    return out
def bauen(namen=(), log=print):
    OUT.mkdir(parents=True, exist_ok=True); p = OUT / 'stand.json'; bad = 0; import time, inspect
    lies = lambda: json.loads(p.read_text()) if p.exists() else {}
    q = hashlib.md5((D / 'kern.py').read_bytes() + (D / 'bahn.py').read_bytes() + str(SPP).encode()).hexdigest()
    for n in namen or ALLES:
        if n not in ALLES: continue
        if not namen and lies().get(n, {}).get('q') == q: continue
        t = time.time(); r = subprocess.run([sys.executable, str(D / 'bahn.py'), '--eins', n], capture_output=True, text=True)
        z = [l for l in r.stdout.splitlines() if l.startswith('INFO ')]
        if not z: bad += 1; log('FEHLER bahn/' + n, r.stdout[-300:] + r.stderr[-900:]); continue
        s = lies(); s[n] = dict(json.loads(z[0][5:]), q=q); p.write_text(json.dumps(s)); log(f'bahn/{n} {time.time() - t:.0f} s')
    return bad
if __name__ == '__main__':
    if '--eins' in sys.argv: print('INFO ' + json.dumps(ALLES[sys.argv[-1]]())); sys.exit()
    sys.exit(bool(bauen([a for a in sys.argv[1:] if a in ALLES])))
