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
SPP = 24 if os.environ.get('PROBE') else 72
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
        m = next((c.pixels for n, c in ch.items() if '.own.' in '.' + n + '.'), None); m = np.asarray(m, dtype=np.float32); m = m if m.ndim == 2 else m[..., 0]; os.remove(f + '.exr')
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
        kr = [(R.uniform(0, LANG), R.choice((-1, 1)) * R.uniform(20, 27), R.uniform(1.8, 3.6)) for i in range(5)]
        if kaputt: kr += [(18, -5, 9), (50, 6, 11), (80, -2, 9.5), (66, -16, 6), (34, 17, 6)]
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
        def ballen(x, y, z0, a, m, q):  # a sandbag
            n, h = 12, 6; v, f = [], []; lx, ly, lz = 1.62, .92, .62
            for j in range(h + 1):
                p = math.pi * (j / h - .5)
                for i in range(n): t = TAU * i / n; e2 = lambda u: math.copysign(abs(u) ** .6, u); v.append((lx * e2(math.cos(t)) * math.cos(p) ** .45, ly * e2(math.sin(t)) * math.cos(p) ** .5, lz * math.sin(p)))
            c, s0 = math.cos(a), math.sin(a); v = [(x + p[0] * c - p[1] * s0, y + p[0] * s0 + p[1] * c, z0 + p[2]) for p in v]; f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(h) for i in range(n)]
            return v, f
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
            y = s * 19.4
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
        if kaputt:
            for i in range(26): x, y = R.uniform(0, LANG), R.gauss(0, 6); k.bei(x, y, R.uniform(0, 3.1), lambda: k.box(-R.uniform(1.5, 4), -.35, R.uniform(3, 7), .7, 0, .4, R.choice((holz, holz2)), .05), hz(x, y) + .1)
    return bau
def graben_nach(a):                    # the edge runs out into the ground
    import numpy as np
    h, w = a.shape[:2]; r = np.random.RandomState(9); L = LANG * FEIN; x = np.arange(w) - RAND * FEIN; n = np.zeros((2, w))
    for m in (1, 2, 3, 4, 6, 9, 14, 22, 35):
        for j in (0, 1): n[j] += np.sin(TAU * m * x / L + r.rand() * TAU) / m ** .55
    y = (np.arange(h) + .5 - h / 2) / FEIN; e = 21.5 + np.where(y[:, None] < 0, n[0][None], n[1][None]) * 1.1; g = r.rand(h, w)
    t = np.clip((e - np.abs(y)[:, None]) / 9 + (g - .5) * .16, 0, 1); a = a.copy(); d = a[..., :3].mean(-1) ; t = np.where((np.abs(y)[:, None] > 17) & (d > 135), np.maximum(t, .55), t); a[..., 3] *= t * t * (3 - 2 * t); return a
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
    k.box(-6, -.75, 12, 1.5, 10.5, 10.75, g, .05); k.dreh(0, 0, [(1.35, 10.4), (1.35, 11.4), (1.1, 11.6)], g, 24); k.box(-.4, -3.9, .8, 7.8, 10, 10.2, g, .05)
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
    b, _ = knips(k); sichern(np.dstack([b[..., :3] * 0 + 10, b[..., 3]]), name + '.sch', 80)
    return dict(w=size[0], h=size[1], c=zelle * FEIN, k=16, own=hat)

# ------------------------------------------------------------------------------------------------ stations (t along the track from its end, d to the side of the house)
def dachglas(k, t, d, w, h, z, r=1.1):  # a vault of glass over the track: ribs of steel, panes
    steel, gl, alu = k.mat('bogen', 0xdfe5e8, rough=.35, metal=.5, var=.04, dirtk=.08), k.mat('scheibe', 0x5f8ea3, rough=.08, metal=.45, var=.1, scale=.15, dirtk=.1), k.mat('first', 0xf0f3f4, rough=.35, metal=.4, dirtk=.1); n = 14
    prof = [(d + h / 2 - h / 2 * math.cos(math.pi * i / n), z + r * h / 4 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    k.mesh('glas', [(x, y, q) for x in (t, t + w) for y, q in prof], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], gl, smooth=True); m = max(2, round(w / 3.2))
    for i in range(m + 1): x = t + w * i / m; k.rohr([(x, y, q + .1) for y, q in prof], .34 if i in (0, m) else .24, steel)
    for j in range(1, n): k.rohr([(t, prof[j][0], prof[j][1] + .06), (t + w, prof[j][0], prof[j][1] + .06)], .1, steel)
    k.box(t - .3, d + h / 2 - .8, w + .6, 1.6, prof[n // 2][1] + .1, prof[n // 2][1] + .9, first := alu, .2)
    for s in (0, 1): k.box(t - .5, d + s * h - .8, w + 1, 1.6, 0, z + .3, k.mat('sockel', 0xb7b4aa, rough=.8), .2)
    for s in (0, 1): k.box(t + s * w - .3, d, .6, h, z - .4, z + .35, steel, .1)
def satteldach(k, t, d, w, h, z, c, laengs=True, wand=0xb9b2a4):
    m, m2 = k.mat('dach%x' % c, c, rough=.55, var=.12, dirtk=.25), k.mat('wand%x' % wand, wand, rough=.85); k.box(t + .4, d + .4, w - .8, h - .8, 0, z, m2, .1); f = h * .2; n = max(3, int(w / .9))
    k.mesh('dach', [(t, d, z), (t + w, d, z), (t + w, d + h, z), (t, d + h, z), (t, d + h / 2, z + f), (t + w, d + h / 2, z + f), (t, d, z - .3), (t + w, d, z - .3), (t + w, d + h, z - .3), (t, d + h, z - .3)], [(0, 1, 5, 4), (3, 2, 5, 4), (0, 4, 3), (1, 5, 2), (0, 1, 7, 6), (3, 2, 8, 9), (6, 7, 8, 9)], m)
    for i in range(n + 1):
        x = t + w * i / n
        for a, b in ((d, d + h / 2), (d + h, d + h / 2)): k.rohr([(x, a, z + .06), (x, b, z + f + .06)], .1, m)
    k.box(t - .1, d + h / 2 - .35, w + .2, .7, z + f - .1, z + f + .25, k.mat('dachf%x' % c, __import__('kern').tone(c, .16), rough=.55, dirtk=.15), .12)
def bahnhof(art):
    L = dict(gueter=8, halt=5, bahnhof1=8, bahnhof2=11, bahnhof3=15)[art] * 4
    def unten(k):
        beton, kante, stahl, gelb = k.mat('steig', 0xaeaca4, rough=.85, var=.1, dirtk=.4, bump=.15), k.mat('kante', 0xe9e4d2, rough=.7, dirtk=.15), k.mat('stahl', 0x59636a, rough=.5, metal=.4), k.mat('gelb', 0xd9a92c, rough=.6, dirtk=.3); R = random.Random(3)
        def steig(d, h, innen):
            k.box(0, d, L, h, -1, 2.3, beton, .15); k.box(0, d if innen > 0 else d + h - .8, L, .8, 2.28, 2.42, kante, 0); q = d + 1.3 if innen > 0 else d + h - 1.7; k.box(0, q, L, .4, 2.28, 2.4, gelb, 0)
            for i in range(1, int(L / 4)): k.box(i * 4 - .06, d, .12, h, 2.29, 2.36, k.mat('fuge', 0x7c7a72, rough=.9), 0)
        prell = lambda: (k.box(1, -3.6, 1.2, 7.2, 2.2, 4.4, k.mat('prell', 0xb5342a, rough=.6), .15), [k.box(.9, y - .6, 1.4, 1.2, 2.1, 4.5, k.mat('prellw', 0xeeeae0, rough=.6), .15) for y in (-2.2, 0, 2.2)])
        if art == 'gueter':
            steig(7, 7.6, 1); prell(); x = 5
            for i, c in enumerate((0xa8553a, 0x3d6f9c, 0x7a838c)):
                kiste(k, x + 3.6, 11.4, 6.6, 3.8, 2.3, 7, c); x += 7.9
                if x > L - 5: break
            hub = k.mat('gelbm', 0xd89a1e, rough=.5); k.box(L - 5, 9.4, 3, 2, 2.6, 4.6, hub, .3); k.box(L - 6.6, 9.6, 1.4, .3, 2.5, 2.8, stahl, 0); k.box(L - 6.6, 10.9, 1.4, .3, 2.5, 2.8, stahl, 0)
            for i in range(12): k.box(R.uniform(1, L - 8), R.choice((9.2, 9.6)), 1.1, .9, 2.3, 3.2, k.mat('palette', 0x9a7448, rough=.9), .08) if i % 3 == 0 else None
            return
        prell(); steig(7, 7, 1)
        if art in ('bahnhof2', 'bahnhof3'): steig(-14, 7, -1)
        for s in ((1, -1) if art in ('bahnhof2', 'bahnhof3') else (1,)):
            for i in range(int(L / 7)):
                x = 5 + i * 7; k.box(x, s * 11.6 - .45, 2.4, .9, 2.3, 3, k.mat('bank', 0x7f5a36, rough=.8), .1); k.dreh(x + 4, s * 11.6, [(.28, 2.3), (.28, 7), (.7, 7.1), (.7, 7.3)], stahl, 10)
            for i in range(int(L * .8)):       # people waiting: a head and shoulders
                x, y = R.uniform(2, L - 1), s * R.uniform(8.8, 13); c = R.choice((0x2f3b52, 0x7a2f2f, 0x3d5a40, 0xc9b99a, 0x222429, 0x8d5b34)); k.dreh(x, y, [(.48, 2.3), (.5, 3.9), (.2, 4.3)], k.mat('leut%x' % c, c, rough=.9), 10); k.dreh(x, y, [(.27, 4.2), (.27, 4.7), (.1, 4.9)], k.mat('haar', 0x4a3323, rough=.9), 8)
    def oben(k):
        gr, stahl = k.mat('grau', 0x59636a, rough=.5, metal=.4), 0x87929a
        def vordach(t, d, w, h, z, own):
            m = k.mat('own', OWNC + own, rough=.45, metal=.1, var=.06, dirtk=.2); k.box(t, d, w, h, z, z + .6, m, .12); k.box(t + .5, d + h / 2 - .4, w - 1, .8, z + .55, z + .9, k.mat('rinne', 0xd9dedf, rough=.5, metal=.2), .1)
            for i in range(int(w / 2.4)): k.box(t + 1.2 + i * 2.4 - .1, d + .2, .2, h - .4, z + .55, z + .72, m, 0)
        if art == 'gueter':
            satteldach(k, -4, -8.4, 16, 16.8, 13, stahl); k.box(-1, -1.6, 10, 3.2, 16.2, 17, k.mat('licht', 0x6f9bb0, rough=.15, metal=.3), .15)
            for x in (0, 6): k.dreh(x + 2, 5, [(.9, 13.6), (.9, 15.4), (1.1, 15.5), (1.1, 15.9), (0, 16.3)], gr, 16)
            return
        if art in ('bahnhof2', 'bahnhof3'):
            h = (6.5 if art == 'bahnhof3' else 4.5) * 4; dachglas(k, -4, -14.8, h, 29.6, 13)
            for s in (1, -1): vordach(h - 3, 7.6 if s > 0 else -13.2, L - h + 1.4, 5.6, 9.4, 10)
            w = 30 if art == 'bahnhof3' else 20; satteldach(k, 0, 15.6, w, 11, 12, OWNC - 14, wand=0xcfc6b2)
            k.box(w / 2 - 2.2, 18.4, 4.4, 5.4, 0, 17, k.mat('turm', 0xd6cdb9, rough=.8), .2); k.dreh(w / 2, 21.1, [(1.7, 17), (1.7, 17.35)], k.mat('zeit', 0xf7f5ec, rough=.4, dirtk=0), 28); z = k.mat('zeiger', 0x16181b, rough=.5); k.box(w / 2 - .12, 19.9, .24, 1.3, 17.35, 17.5, z, 0); k.box(w / 2, 21, .95, .24, 17.35, 17.5, z, 0); return
        satteldach(k, -4, -7, 12, 14, 11, 0x7d5a3c if art == 'halt' else 0x6b7680, wand=0x8a6848)
        if art == 'bahnhof1': satteldach(k, 4, 14.4, 15, 10, 10, OWNC - 14, wand=0xcfc6b2); vordach(19.6, 8.2, L - 21, 4.8, 9, 10); k.box(8, 16, 1.6, 1.6, 9, 13.4, k.mat('kamin', 0x8a4a35, rough=.9), .1)
        else: satteldach(k, 3.2, 13.8, 9, 7.8, 8, OWNC - 14, wand=0xcfc6b2); k.box(5, 15, 1.2, 1.2, 7, 10.4, k.mat('kamin', 0x8a4a35, rough=.9), .1)
    return unten, oben, L
DIRS4 = [(1, 0), (0, 1), (-1, 0), (0, -1)]
def station(art):
    import numpy as np
    from kern import Kern
    from mathutils import Matrix
    unten, oben, L = bahnhof(art); Z = 112; info = dict(c=Z * FEIN, k=16, L=L / 4, own=True, hin=8)   # hin: art pixels from the middle of a cell back to the track's end
    for wer, bau in (('u', unten), ('o', oben)):
        k = Kern(Z * 2, Z * 2)
        for i, (ux, uy) in enumerate(DIRS4):
            sd = -1 if ux else 1; dx, dy = abs(uy) * sd, abs(ux) * sd; cx, cy = (i % 2 + .5) * Z - ux * 32, (i // 2 + .5) * Z - uy * 32
            k.M = Matrix(((1, 0, 0, 0), (0, -1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))) @ Matrix(((ux, dx, 0, cx), (uy, dy, 0, cy), (0, 0, 1, 0), (0, 0, 0, 1))); bau(k)
        studio(k, k.w, k.h); boden(k, 0 if wer == 'u' else -.05); licht(k); a, own = knips(k, True); info['w'], info['h'] = sichern(a, art + '.' + wer)
        if own is not None and own.max() > .02: sichern(np.dstack([a[..., :3], np.clip(own, 0, 1) * 255]), art + '.' + wer + '.own', 88)
    return info

ALLES = dict(gleis=gleis, bruecke=bruecke, brueckeG=brueckeG, kopf=kopf, graben=graben, grabenK=grabenK)
ZUEGE = dict(lok1=lok1, lok2=lok2, w0=wagen(0), w1=wagen(1), w2=wagen(2), w3=wagen(3), tank=tank, erz=erz(True), erz0=erz(False), panzer1=panzer(1), panzer2=panzer(2), person=person)
for _n, _b in ZUEGE.items(): ALLES[_n] = (lambda n, b: lambda: zug(n, b))(_n, _b)
for _n in ('gueter', 'halt', 'bahnhof1', 'bahnhof2', 'bahnhof3'): ALLES[_n] = (lambda n: lambda: station(n))(_n)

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
