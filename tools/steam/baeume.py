"""The trees, bushes and stones of the landscape of the Steam version (src/06z_steam_boden.js), rendered from above:
one sheet of 8 x 8 cells of 128 points, eight variants in a row. Light and tones as the buildings' (kern.py).
  python3 tools/steam/baeume.py [out.png] [rays]
Rows: 0 leaf trees, 1 dry leaf trees, 2 firs, 3 firs with snow, 4 rain forest, 5 palms and acacias, 6 bushes, 7 stones.
tools/steam/boden.py packs it with the ground's textures into app/spiel/paket/boden.js."""
import sys, os, math, random, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kern
from PIL import Image
P, C = 60, 32                      # pitch and size of a cell in picture pixels (4 points each): no shadow of a neighbour in it
def male(out, spp=48):
    k = kern.Kern(P * 8, P * 8, 5, boden=False); R = random.Random(11); k.M = kern.Matrix(((1, 0, 0, 0), (0, -1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
    def blatt(n, c, var=.35): return k.mat(n, c, rough=.75, var=var, scale=.6, dirt=0x1d2a12, dirtk=.25)
    def karten(cx, cy, cz, rr, n, s, v, f, flat=1., lo=-.35):       # leaf cards on a ball
        for _ in range(n):
            a = R.uniform(0, 6.283); z = R.uniform(lo, 1); q = math.sqrt(max(0, 1 - z * z)); d = rr * R.uniform(.82, 1.04)
            p = (cx + d * q * math.cos(a), cy + d * q * math.sin(a), cz + d * z * flat); m = len(v)
            for e in range(4): v.append(tuple(p[t] + R.gauss(0, s) for t in range(3)))
            f.append((m, m + 1, m + 2, m + 3))
    def krone(x, y, r, mats, lobes=14, n=560, s=.33, flat=.85, h=1., spread=.62):
        parts = {m.name: ([], [], m) for m in mats}
        for b in range(lobes):
            a = b * 2.4 + R.uniform(-.4, .4); d = r * spread * math.sqrt((b + .3) / lobes) * R.uniform(.8, 1.3); rr = r * R.uniform(.24, .42) * (1.15 - .3 * d / r)
            m = R.choice(mats); v, f, _ = parts[m.name]
            karten(x + d * math.cos(a), y + d * math.sin(a), h * r * (1.5 - .75 * (d / r) ** 2) + R.uniform(-.24, .3) * r, rr, n, s, v, f, flat)
        for nme, (v, f, m) in parts.items():
            if f: k.mesh('krone', v, f, m)
        k.dreh(x, y, [(r * .5, .2 * h * r), (r * .55, .75 * h * r), (.1, 1.0 * h * r)], k.mat('innen', 0x1c2a12, dirtk=0), 16)
    def tanne(x, y, r, mats, snow=None):
        parts = {}
        H = r * 2.9; T = 17
        for t in range(T):
            q = t / T; z = H * (.12 + .88 * q); rr = r * (1 - q) ** .85 + .15; n = max(6, int(13 * (1 - q) + 6)); a0 = R.uniform(0, 6)
            for i in range(n):
                a = a0 + 6.283 * i / n + R.uniform(-.1, .1); L = rr * R.uniform(.82, 1.12); ca, sa = math.cos(a), math.sin(a)
                m = snow if snow and R.random() < .62 else R.choice(mats); v, f, _ = parts.setdefault(m.name, ([], [], m))
                for u in range(44):
                    e = R.random(); w = .2 * r * (1 - e * .8) * (1 - q * .4) + .1; side = R.uniform(-w, w); px = x + ca * L * e - sa * side; py = y + sa * L * e + ca * side; pz = z - L * e * .32 - abs(side) * .25; b = len(v); s = .27
                    for c in range(4): v.append((px + R.gauss(0, s), py + R.gauss(0, s), pz + R.gauss(0, s * .45)))
                    f.append((b, b + 1, b + 2, b + 3))
        for v, f, m in parts.values(): k.mesh('tanne', v, f, m)
        k.dreh(x, y, [(r * .5, 0), (.1, H * .8)], k.mat('innen', 0x1c2a12, dirtk=0), 12)
    def palme(x, y, r, mats):
        H = r * 2.2; dx, dy = R.uniform(-.2, .2) * r, R.uniform(-.2, .2) * r
        k.rohr([(x - dx, y - dy, 0), (x - dx * .4, y - dy * .4, H * .6), (x, y, H)], .3, k.mat('stamm', 0x7a6248))
        n = 17; a0 = R.uniform(0, 6)
        for i in range(n):
            a = a0 + 6.283 * i / n + R.uniform(-.22, .22); L = r * R.uniform(.7, 1.12); ca, sa = math.cos(a), math.sin(a); v, f = [], []; pt = lambda e: (x + ca * L * e, y + sa * L * e, H + L * (.35 * e - .75 * e * e))
            for u in range(22):
                e = (u + .5) / 22; w = L * .13 * math.sin(3.14 * min(1, e * .9 + .1)) ** .6; p = pt(e); p2 = pt(e + .026)
                for sg in (-1, 1):
                    b = len(v); ox, oy = -sa * sg * w + ca * w * .5, ca * sg * w + sa * w * .5
                    v += [p, p2, (p2[0] + ox, p2[1] + oy, p2[2] - w * .35), (p[0] + ox * .95, p[1] + oy * .95, p[2] - w * .35)]; f.append((b, b + 1, b + 2, b + 3))
            k.mesh('wedel', v, f, R.choice(mats))
    def stein(x, y, r, m):
        import bmesh, bpy
        from mathutils import noise, Vector
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); o = Vector((R.uniform(0, 99), R.uniform(0, 99), 0))
        sx, sy, a = R.uniform(.7, 1.1), R.uniform(.6, 1), R.uniform(0, 6)
        for q in bm.verts:
            c = q.co.copy(); d = 1 + .38 * noise.noise(c * 1.1 + o) + .16 * noise.noise(c * 2.7 + o) + .05 * noise.noise(c * 8 + o); c = c * d; X, Y = c.x * sx, c.y * sy
            q.co = (x + r * (X * math.cos(a) - Y * math.sin(a)), y + r * (X * math.sin(a) + Y * math.cos(a)), r * (.25 + c.z * .62))
        me = bpy.data.meshes.new('stein'); bm.to_mesh(me); bm.free(); me.materials.append(m); k.setze(me)
    laub = [blatt('l%d' % i, c) for i, c in enumerate((0x455f28, 0x546f2e, 0x384f20, 0x677f38))]; trocken = [blatt('d%d' % i, c) for i, c in enumerate((0x6b7636, 0x7d8240, 0x59682e, 0x8c8446))]
    nadel = [blatt('n%d' % i, c) for i, c in enumerate((0x2c5030, 0x365c36, 0x234428))]; schnee = k.mat('schnee', 0xe8eef5, rough=.6, dirtk=0, var=.05)
    urwald = [blatt('u%d' % i, c) for i, c in enumerate((0x345c24, 0x446f2a, 0x294b1e, 0x5b8236))]; palm = [blatt('p%d' % i, c) for i, c in enumerate((0x5a7f33, 0x6f8f3c, 0x4a6e2c))]
    busch = [blatt('b%d' % i, c) for i, c in enumerate((0x56702f, 0x6b7a38, 0x49602a))]; fels = [k.mat('s%d' % i, c, rough=.9, bump=.5, bscale=1.2, var=.25, scale=.5) for i, c in enumerate((0x8d8577, 0x9b907c, 0x7b766e))]
    for i in range(8):
        X = (i + .5) * P; Y = lambda r: (r + .5) * P; q = R.uniform(.86, 1.06)
        krone(X, Y(0), 12.6 * q, laub, 13 + i % 4, h=.95)
        krone(X, Y(1), 12.4 * q, trocken, 12 + i % 4, n=430, h=.9, spread=.7)
        tanne(X, Y(2), 11.4 * q, nadel); tanne(X, Y(3), 11.4 * q, nadel, schnee)
        krone(X, Y(4), 13.6 * q, urwald, 19, n=430, h=.8, spread=.72)
        if i < 4: palme(X, Y(5), 13 * q, palm)
        else: krone(X, Y(5), 12.5 * q, trocken[:2] + palm[:1], 18, n=380, flat=.35, h=.75, spread=.8)
        for t in range(1 + i % 3):
            a = t * 2.2 + i; d = 0 if i % 3 == 0 else 5.5; krone(X + d * math.cos(a), Y(6) + d * math.sin(a), (8.5 if i % 3 == 0 else 5.5) * R.uniform(.9, 1.15), busch if i % 2 else busch + trocken, 9, n=420, s=.3, h=.6, flat=.8)
        for t in range(1 + (i * 5) % 4):
            a = t * 2.1 + i; d = 0 if t == 0 else R.uniform(7, 10); stein(X + d * math.cos(a), Y(7) + d * math.sin(a), (8.5 if t == 0 else R.uniform(2.2, 4)) * R.uniform(.8, 1.05), fels[(i + t) % 3])
    tmp = out[:-4] + '_roh'; k.bild(tmp, 4, spp, int(os.environ.get('THREADS', 0)))
    im = Image.open(tmp + '.png').convert('RGBA'); o = Image.new('RGBA', (1024, 1024)); m = (P - C) // 2 * 4
    for y in range(8):
        for x in range(8): o.paste(im.crop((x * P * 4 + m, y * P * 4 + m, x * P * 4 + m + 128, y * P * 4 + m + 128)), (x * 128, y * 128))
    o.save(out); os.remove(tmp + '.png')
if __name__ == '__main__':
    a = sys.argv[1:]; male(a[0] if a else 'app/spiel/paket/_tmp/baeume.png', int(a[1]) if len(a) > 1 else 48)
