"""Everything that moves, in 3D for the Steam version: ships, planes, missiles, vehicles, turrets, launchers. Each is built
once, stands turned 32 ways on one sheet and is rendered in one go, so that the light always comes from the upper left.
Then every direction is cut to what is on it and packed: <name>.webp and <name>.own.webp (the parts in the owner's
colour) in app/spiel/paket/einheiten/, a small picture for the windows of the game, and an entry for paket.js.
  python3 tools/steam/alles.py einheiten [names]      what has changed (the same model gives the same number)
  python3 tools/steam/einheiten.py schau <out.jpg> <name> [direction] [device pixels per unit]     one of them, large
The models: every module in teile/ with a dictionary EINHEITEN (schiff.py, flug.py, fahrzeug.py) and those in WEITERE:
  EINHEITEN[name] = dict(fn=build(k), l=length in picture units[, n=directions (32), flug=True (no shadow), hoch=.6 (height
  scaled, so that its shadow stays short), fein=4 (device pixels per unit), bild=direction of the picture for the windows])
build(k) puts the parts together in its own frame (front at +x, y to the right of it = down, z up) with formen.py; formen.punkt
marks anchors for effects. In the game: G.Steam.draw(ctx, name, x, y, angle, scale, owner, dpr) and G.Steam.unitAt(name)."""
import sys, os, math, json, hashlib, pathlib, time
D = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(D))
import numpy as np
SPALTEN = 8
WEITERE = ['waffen']       # further modules beside this file with a dictionary EINHEITEN
def modelle():
    import kern; kern.lade_teile(); L = {}
    for m in [v for n, v in sorted(sys.modules.items()) if n.startswith('teile.')]: L.update(getattr(m, 'EINHEITEN', {}))
    for n in WEITERE:
        if (D / (n + '.py')).exists(): import importlib; L.update(importlib.import_module(n).EINHEITEN)
    return L
def modell(e, name):
    """The unit as one mesh around (0, 0), its reach (half a cell, with its shadow), a number that stands for how it looks."""
    import bpy, kern, formen; from mathutils import Matrix
    hz = e.get('hoch', 1)          # (how high it stands: a shadow of its full height would cover too much)
    k = kern.Kern(16, 16, 7, boden=not e.get('flug')); k.M = Matrix(((1, 0, 0, 0), (0, -1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))); formen.anfang(k); e['fn'](k)
    dg = bpy.context.evaluated_depsgraph_get(); V, F, MI, SM, mats, idx = [], [], [], [], [], {}
    for o in k.col.objects:
        q = o.evaluated_get(dg); me = q.to_mesh(); b = len(V); w = o.matrix_world; V += [(p.x, p.y, p.z * hz) for p in (w @ v.co for v in me.vertices)]; turn = w.to_3x3().determinant() < 0
        for p in me.polygons:
            m = o.data.materials[min(p.material_index, len(o.data.materials) - 1)]
            if m.name not in idx: idx[m.name] = len(mats); mats.append(m)
            v = [b + i for i in p.vertices]; F.append(tuple(reversed(v)) if turn else tuple(v)); MI.append(idx[m.name]); SM.append(p.use_smooth)
        q.to_mesh_clear()
    for o in list(k.col.objects): bpy.data.objects.remove(o)
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.polygons.foreach_set('material_index', MI); me.polygons.foreach_set('use_smooth', SM)
    for m in mats: me.materials.append(m)
    me.update(); s = 0 if e.get('flug') else .75; r = max(math.hypot(x, y) + s * max(0, z) for x, y, z in V) + 1.5
    h = hashlib.md5(np.asarray(V, dtype=np.float32).round(3).tobytes()); h.update(str(F).encode()); h.update(str([x for x in sorted(map(str, k.mats))]).encode()); h.update(bytes(MI))
    for f in ('kern.py', 'formen.py'): h.update((D / f).read_bytes() if f == 'kern.py' else (D / f).read_text().split('# ---------------------------------------------------------------- frame')[0].encode())
    e['anker'] = {**{a: P for a, P in (getattr(k, 'punkte', None) or {}).items()}, 'bug': [[round(max(x for x, y, z in V), 1), 0]], **({'schraube': e['schraube']} if e.get('schraube') else {}), **e.get('punkte', {})}
    return k, me, r, h.hexdigest()
def rendern(e, name, tmp, fein, spp, richtungen=None, neu=None):
    import bpy; from mathutils import Matrix
    k, me, r, h = modell(e, name); n = e.get('n', 32); dirs = richtungen or [i / n * math.tau for i in range(n)]; key = f's2{h}/{fein}/{spp}/{n}/' + hashlib.md5(json.dumps(e['anker'], sort_keys=True).encode()).hexdigest()[:6]
    if neu and not neu(key): return None, r, key
    cell = math.ceil(2 * r); sp = min(SPALTEN, len(dirs)); zl = math.ceil(len(dirs) / sp); k.w, k.h = cell * sp, cell * zl
    if richtungen and len(dirs) == 1:      # a look at one: only as large as needed
        c, s = math.cos(dirs[0]), -math.sin(dirs[0]); X = [abs(c * v.co.x - s * v.co.y) + .75 * v.co.z for v in me.vertices]; Y = [abs(s * v.co.x + c * v.co.y) + .75 * v.co.z for v in me.vertices]; k.w, k.h = math.ceil(2 * max(X) + 2), math.ceil(2 * max(Y) + 2)
        o = bpy.data.objects.new('e', me); k.col.objects.link(o); o.matrix_world = Matrix.Translation((k.w / 2, -k.h / 2, 0)) @ Matrix.Rotation(-dirs[0], 4, 'Z'); k.bild(tmp, fein, spp, int(os.environ.get('THREADS', 2))); return None, r, key
    for i, a in enumerate(dirs):
        o = bpy.data.objects.new('e', me); k.col.objects.link(o); x, y = (i % sp + .5) * cell, (i // sp + .5) * cell; o.matrix_world = Matrix.Translation((x, -y, 0)) @ Matrix.Rotation(-a, 4, 'Z')
    k.bild(tmp, fein, spp, int(os.environ.get('THREADS', 2))); return cell, r, key
def schatten(A):                       # the shadow on the water or the ground: not black, a deep blue, and softer; its last faint veil goes, else it ends in a straight edge
    q = (A[..., 3] < 245) & (A[..., :3].max(-1) < 26); A[q, 3] = np.clip((A[q, 3] * .62 - 9) * 1.06, 0, 255).astype(np.uint8); A[q, :3] = (10, 18, 30)
def packen(name, e, tmp, out, cell, fein):
    from PIL import Image
    A = np.asarray(Image.open(tmp + '.png')).copy(); own = os.path.exists(tmp + '.own.png'); B = np.asarray(Image.open(tmp + '.own.png')).copy() if own else None
    A[A[..., 3] < 5] = 0; schatten(A); c = round(cell * fein); n = e.get('n', 32); fr = []; W = min(8000, c * 6); x = y = zh = 0; teile = []
    for i in range(n):
        X, Y = (i % SPALTEN) * c, (i // SPALTEN) * c; q = A[Y:Y + c, X:X + c]; al = q[..., 3] > 4; ys, xs = np.where(al.any(1))[0], np.where(al.any(0))[0]
        x0, x1, y0, y1 = (int(xs[0]), int(xs[-1]) + 1, int(ys[0]), int(ys[-1]) + 1) if len(xs) else (0, 1, 0, 1); w, h = x1 - x0, y1 - y0
        if x + w + 2 > W: x = 0; y += zh + 2; zh = 0
        fr.append([x, y, w, h, round(x0 - c / 2), round(y0 - c / 2)]); teile.append((X + x0, Y + y0)); x += w + 2; zh = max(zh, h)
    W = max(f[0] + f[2] for f in fr); H = max(f[1] + f[3] for f in fr); a = np.zeros((H, W, 4), np.uint8); b = a.copy()
    for f, (X, Y) in zip(fr, teile):
        a[f[1]:f[1] + f[3], f[0]:f[0] + f[2]] = A[Y:Y + f[3], X:X + f[2]]
        if own: b[f[1]:f[1] + f[3], f[0]:f[0] + f[2]] = B[Y:Y + f[3], X:X + f[2]]
    Image.fromarray(a).save(out + '.webp', quality=88, method=5)
    if own: Image.fromarray(b).save(out + '.own.webp', quality=85, method=5)
    if e.get('bild') is not None:      # the small one for the windows: one direction in a square
        i = e['bild']; X, Y = (i % SPALTEN) * c, (i // SPALTEN) * c
        for Q, en in ((A, '.bild.webp'), (B, '.bild.own.webp')):
            if Q is not None:
                q = Image.fromarray(Q[Y:Y + c, X:X + c]); l = e.get('l') or cell; s = round(min(1.12 * l, cell) * fein); o = (c - s) // 2; q = q.crop((o, o, o + s, o + s)); q.thumbnail((300, 300), Image.LANCZOS); q.save(out + en, quality=88, method=5)
    return dict(n=n, l=e.get('l'), k=fein, own=own, w=W, h=H, fr=fr, bild=e.get('bild') is not None, luft=bool(e.get('flug')), anker=e['anker'])
def tint(tmp, rgb=(47, 107, 216)):
    from PIL import Image
    a = np.asarray(Image.open(tmp + '.png').convert('RGBA')).copy(); schatten(a); a = Image.fromarray(a)
    if os.path.exists(tmp + '.own.png'):
        o = np.asarray(Image.open(tmp + '.own.png')).astype(float); f = np.minimum(255, np.array(rgb) * 1.35) / 255; o[..., :3] *= f; a.alpha_composite(Image.fromarray(o.clip(0, 255).astype(np.uint8)))
    return a
def schau(out, namen, grad, fein, grund=(58, 92, 112), rgb=(47, 107, 216)):
    from PIL import Image
    M = modelle(); B = []
    for name in namen:
        for g in grad:
            for f in ('.png', '.own.png'):
                if os.path.exists(out + f): os.remove(out + f)
            t = time.time(); cell, r, h = rendern(M[name], name, out, fein, int(os.environ.get('STRAHLEN', 20)), [math.radians(g)]); a = tint(out, rgb); b = a.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); a = a.crop(b); q = Image.new('RGBA', (a.width + 24, a.height + 24), grund + (255,)); q.alpha_composite(a, (12, 12)); B.append(q); print(name, g, a.size, round(time.time() - t, 1), 's', flush=True)
    bx = int(os.environ.get('BREIT', 1500)); P = []; x = y = zh = 0
    for q in B:
        if x + q.width > bx and x: x = 0; y += zh; zh = 0
        P.append((x, y)); x += q.width; zh = max(zh, q.height)
    s = Image.new('RGB', (max(p[0] + q.width for p, q in zip(P, B)), y + zh), grund)
    for p, q in zip(P, B): s.paste(q.convert('RGB'), p)
    s.save(out, quality=92)
    for f in ('.png', '.own.png'):
        if os.path.exists(out + f): os.remove(out + f)
if __name__ == '__main__' and sys.argv[1] == 'schau':
    schau(sys.argv[2], sys.argv[3].split(','), [float(v) for v in (sys.argv[4] if len(sys.argv) > 4 else '0').split(',')], float(sys.argv[5]) if len(sys.argv) > 5 else 8)
if __name__ == '__main__' and sys.argv[1] == 'namen': print('NAMEN ' + ' '.join(n + ('=' + e['wie'] if e.get('wie') else '') for n, e in modelle().items()))
if __name__ == '__main__' and sys.argv[1] == 'packen':       # one of them into the pack, if it does not look as it did (called by alles.py)
    import re
    n = sys.argv[2]; e = modelle()[n]; OUT = D.parent.parent / 'app' / 'spiel' / 'paket' / 'einheiten'; OUT.mkdir(parents=True, exist_ok=True); f = re.sub(r'[^a-z0-9]+', '-', n.lower()); p = OUT / 'stand.json'; alt = json.loads(p.read_text()) if p.exists() else {}
    fein, spp = e.get('fein', 4) * float(os.environ.get('FEIN', 4)) / 4, int(os.environ.get('STRAHLEN', 14)); tmp = str(OUT / ('_' + f))
    cell, r, key = rendern(e, n, tmp, fein, spp, None, lambda q: alt.get(n, {}).get('key') != q or not (OUT / (f + '.webp')).exists())
    if cell is None: print('EINHEIT null')
    else:
        v = packen(n, e, tmp, str(OUT / f), cell, fein); v.update(f=f, key=key); [os.path.exists(tmp + x) and os.remove(tmp + x) for x in ('.png', '.own.png')]; print('EINHEIT ' + json.dumps(v))
