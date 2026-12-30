"""The ground of a place: everything that lies flat (yards, roads, paint, soil, lawns) is painted into ONE picture as
fine as the render, layer upon layer as the painter does, and lies under all bodies as one surface. So nothing flickers,
edges crumble into the land (alpha), paint is worn, slabs differ, wheels leave their marks. The bodies tell where they
stand (fuss), the dirt gathers round them. Called by the parts here and by the raw shapes in _grund.py; `fertig` runs at
the end (Kern.ende)."""
import math, random, numpy as np, bpy
from PIL import Image, ImageDraw
from mathutils import Vector
from kern import teil, OWN, lin
from teile import _stoff as st
RES = 5                            # points of the picture per picture pixel
N = 1024
_N = {}
def _rausch(name):                 # noise that repeats after N points, 0..1: G clouds, M patches, F grain, R for cracks
    if name not in _N:
        seed, beta, lo = dict(G=(1, 1.9, 2), H=(2, 1.7, 5), M=(3, 1.25, 14), F=(4, .55, 90), R=(5, 1.6, 7))[name]
        w = np.fft.fft2(np.random.default_rng(seed).standard_normal((N, N))); f = np.fft.fftfreq(N) * N; q = np.hypot(f[:, None], f[None]); q[0, 0] = 1; a = q ** -beta; a[q < lo] = 0
        x = np.real(np.fft.ifft2(w * a)); _N[name] = np.clip(.5 + x / x.std() * .2, 0, 1).astype(np.float32)
    return _N[name]
def glatt(a, z, x): t = np.clip((x - a) / (z - a), 0, 1); return t * t * (3 - 2 * t)
def rgb(c): c = int(c); return np.array([(c >> s & 255) / 255 for s in (16, 8, 0)], np.float32)
def weich(A, s):                   # blurred, s in points
    f = lambda n: np.exp(-2 * (math.pi * s * np.fft.fftfreq(n)) ** 2); p = int(3 * s) + 1; Q = np.pad(A, p); F = np.fft.rfft2(Q); h = np.exp(-2 * (math.pi * s * np.fft.rfftfreq(Q.shape[1])) ** 2)
    return np.fft.irfft2(F * f(Q.shape[0])[:, None] * h[None], Q.shape)[p:-p, p:-p].astype(np.float32)

class Boden:
    def __init__(b, k):
        b.k = k; b.H, b.W = round(k.h * RES), round(k.w * RES); s = (b.H, b.W)
        b.C = np.zeros(s + (3,), np.float32); b.A = np.zeros(s, np.float32); b.h = np.zeros(s, np.float32); b.I = np.zeros(s, np.uint8)   # I: 1 concrete, 2 asphalt, 3 soil, 4 green
        b.Z = np.zeros((k.h * 2 + 2, k.w * 2 + 2), np.float32); b.off = k.R.randrange(N); b.kant = []; b.nass = None; b.V = np.zeros((k.h * 2 + 2, k.w * 2 + 2), np.uint8)   # V: where things drive
        from teile import streu; k.ende.append(lambda: streu.streue(k)); k.ende.append(b.fertig)
    # -------------------------------------------- where: a region of the picture and how much of each point is covered
    def pkt(b, P): M = b.k.M; return [((q := M @ Vector((x, y, 0))).x, -q.y) for x, y in P]
    def maske(b, P, welt=False, rand=0):
        Q = P if welt else b.pkt(P); X = [p[0] * RES for p in Q]; Y = [p[1] * RES for p in Q]
        x0, x1, y0, y1 = max(0, int(min(X)) - 1 - rand), min(b.W, int(max(X)) + 2 + rand), max(0, int(min(Y)) - 1 - rand), min(b.H, int(max(Y)) + 2 + rand)
        if x1 <= x0 or y1 <= y0: return None
        s = 4 if (x1 - x0) * (y1 - y0) < 250000 else 2; im = Image.new('L', ((x1 - x0) * s, (y1 - y0) * s)); ImageDraw.Draw(im).polygon([((x - x0) * s - .5, (y - y0) * s - .5) for x, y in zip(X, Y)], fill=255)
        a = np.asarray(im, np.float32).reshape(y1 - y0, s, x1 - x0, s).mean((1, 3)) / 255; return (slice(y0, y1), slice(x0, x1)), a
    def ort(b, sl):                # the part's own coordinates of the points
        M = b.k.M.inverted(); x = (np.arange(sl[1].start, sl[1].stop) + .5) / RES; y = -(np.arange(sl[0].start, sl[0].stop) + .5) / RES
        return (M[0][0] * x[None] + M[0][1] * y[:, None] + M[0][3]).astype(np.float32), (M[1][0] * x[None] + M[1][1] * y[:, None] + M[1][3]).astype(np.float32)
    def n(b, name, sl, d=0, f=1):  # noise there; f: so many times finer
        q = _rausch(name); i = ((np.arange(sl[0].start, sl[0].stop) * f).astype(int) + b.off + d * 37) % N; j = ((np.arange(sl[1].start, sl[1].stop) * f).astype(int) + b.off * 3 + d * 91) % N; return q[np.ix_(i, j)]
    def lege(b, sl, a, col, art=0, h=None):
        A = b.A[sl]; An = a + A * (1 - a); w = (a / np.maximum(An, 1e-4))[..., None]; b.C[sl] = b.C[sl] * (1 - w) + col * w; b.A[sl] = An
        if h is not None: b.h[sl] = b.h[sl] * (1 - a) + h * a
        if art: b.I[sl][a > .5] = art
    # -------------------------------------------- what
    def beton(b, sl, g=0, ox=0, oy=0, c=0x7d796e, neu=0):
        G, H, M, F, R = (b.n(q, sl) for q in 'GHMFR'); col = rgb(c)[None, None] * (1 + (G - .5) * .42 + (M - .5) * .2 + (F - .5) * .16)[..., None]; h = (F - .5) * .1 + (M - .5) * .12
        col = col * np.stack([1 + (H - .5) * .08, np.ones_like(H), 1 - (H - .5) * .12], -1)
        if g:
            u, v = b.ort(sl); a, d = (u - ox) / g, (v - oy) / g; i, j = np.floor(a).astype(int), np.floor(d).astype(int); T = np.random.default_rng(b.off + int(ox * 7 + oy * 13) % 9999).random((64, 64)); t = T[j % 64, i % 64]
            col = col * (.94 + .12 * t + np.where(t > .93, -.12, 0) + np.where(t < .05, .1, 0))[..., None]
            e = np.minimum(np.abs(a - np.round(a)), np.abs(d - np.round(d))) * g; f = 1 - glatt(.1, .24, e + (M - .5) * .12); s = (1 - glatt(.2, 1.5, e)) * glatt(.4, .75, H)
            col = col * (1 - .5 * f - .16 * s)[..., None]; h = h - f * .5
            w = f * glatt(.56, .7, b.n('M', sl, 5)); col = col * (1 - w[..., None]) + rgb(0x5b6334) * w[..., None]          # weeds in the joints
        r = 1 - glatt(.004, .013, np.abs(R - .5)); r = r * glatt(.56, .66, b.n('H', sl, 3)) * (1 - neu); col = col * (1 - .48 * r)[..., None]; h = h - .4 * r      # cracks
        s = glatt(.6, .82, b.n('H', sl, 8)) * .22 * (1 - neu); return col * (1 - s)[..., None], h
    def asphalt(b, sl, c=0x3f4044):
        G, M, F, R = (b.n(q, sl, 2) for q in 'GMFR'); col = rgb(c)[None, None] * (1 + (G - .5) * .45 + (M - .5) * .22 + (F - .5) * .5)[..., None]; h = (F - .5) * .22
        q = glatt(.7, .73, b.n('H', sl, 6)); col = col * (1 - .12 * q)[..., None]                              # patches
        r = (1 - glatt(.004, .012, np.abs(R - .5))) * glatt(.5, .6, b.n('H', sl, 9)); col = col * (1 - .42 * r)[..., None]; return col, h - .3 * r
    def erde(b, sl, c=0x7b6a4a):
        G, H, M, F = (b.n(q, sl, 4) for q in 'GHMF'); t = np.clip((G - .5) * 1.3 + (M - .5) * .5 + .5, 0, 1)[..., None]; col = rgb(c) * (.74 + .4 * t) * (1 + (F - .5) * .3)[..., None]
        g = (glatt(.6, .74, b.n('H', sl, 12)) * glatt(.42, .6, b.n('M', sl, 7)))[..., None] * .8; col = col * (1 - g) + rgb(0x626b39) * (.85 + .3 * F[..., None]) * g
        if b.k.rec and b.k.rec['kind'] != 'city': col = col * np.array([.82, .77, .66], np.float32)   # as deep as the soil of the landscape
        return col, (M - .5) * .5 + (F - .5) * .25
    def gras(b, sl, c=0x5a6a30):
        G, M, F = (b.n(q, sl, 6) for q in 'GMF'); col = rgb(c) * (1 + (G - .5) * .5)[..., None] * (1 + (F - .5) * .75 + (M - .5) * .45)[..., None]
        d = glatt(.58, .78, b.n('H', sl, 11))[..., None] * .55; return col * (1 - d) + rgb(0x857a4a) * (.8 + .4 * F[..., None]) * d, (F - .5) * .9 + (M - .5) * .5
    def farbe(b, sl, a, c, alt=.5):          # paint on the ground, worn off in places
        t = b.n('F', sl, 3) * .45 + b.n('M', sl, 9) * .55; a = a * (1 - glatt(.5, .66, t + (alt - .5) * .3) * .75) * .92
        b.lege(sl, a, rgb(c) * (1 + (b.n('F', sl) - .5) * .25)[..., None])
    # -------------------------------------------- whole things
    def flaeche(b, P, c, art=None, g=0, alt=.5):
        """A flat shape in a colour of the painter: what it is is told by its colour and size."""
        m = b.maske(P, rand=4)
        if not m: return
        sl, a = m; xs, ys = [p[0] for p in P], [p[1] for p in P]; w, h = max(xs) - min(xs), max(ys) - min(ys); kl = min(w, h); art = art or art_von(c, kl)
        if len(P) == 4 and art == 'farbe': kl = min(math.dist(P[0], P[1]), math.dist(P[1], P[2]))
        if art == 'nichts': return
        if art == 'farbe': return b.farbe(sl, a, st.echt(c), alt)
        if art == 'beton':
            b.saum(P); col, q = b.beton(sl, g or (8 if kl > 14 else kl / 2 if kl > 7 else 0), min(xs), min(ys), st.echt(c)); return b.lege(sl, a, col, 1, q + .15)
        if art == 'asphalt': b.saum(P); col, q = b.asphalt(sl, st.echt(c)); return b.lege(sl, a, col, 2, q)
        if art == 'gras':
            e = b.brock(a, sl, 2.2); col, q = b.gras(sl); b.lege(sl, e, col, 4, q + .2); b.kant.append((P, .5)); return
        col, q = b.erde(sl, st.echt(c)); b.lege(sl, b.brock(a, sl, 1.4), col, 3, q)
    def brock(b, a, sl, d, t=.5):            # an edge that crumbles; d: how far, picture pixels
        s = weich(a, max(1, d * RES * .5)); return glatt(.44, .56, s + (b.n('M', sl, 13) - .5) * .75 * np.clip(4 * s * (1 - s), 0, 1))
    def saum(b, P, d=.8):                    # dirt washed off the edge of a hard surface
        m = b.maske(P, rand=int(d * RES * 2))
        if not m: return
        sl, a = m; i = b.I[sl]; s = weich(a, d * RES * .7) * glatt(.35, .6, b.n('M', sl, 15)) * .5 * (b.A[sl] > .5); b.lege(sl, s, rgb(0x55503f)[None, None] * np.ones(a.shape + (1,), np.float32))
    def raster(b, sl, r, xy=None):           # the values of a colour function of the painter there, smooth: colours, how much
        u, v = xy or b.ort(sl); V = np.array(r['v'], np.int64).reshape(r['m'], r['n']); da = (V >= 0).astype(np.float32); C = np.stack([(V >> s & 255) * da / 255 for s in (16, 8, 0)] + [da], -1).astype(np.float32)
        i, j = (u - r['x']) / r['s'], (v - r['y']) / r['s']; im = lambda q, n: np.clip(q, 0, n - 1); i0, j0 = np.floor(i).astype(int), np.floor(j).astype(int); a, d = (i - i0)[..., None], (j - j0)[..., None]
        at = lambda x, y: C[im(y, r['m']), im(x, r['n'])]; q = (at(i0, j0) * (1 - a) + at(i0 + 1, j0) * a) * (1 - d) + (at(i0, j0 + 1) * (1 - a) + at(i0 + 1, j0 + 1) * a) * d
        return q[..., :3] / np.maximum(q[..., 3:], 1e-3), q[..., 3]
    def hof(b, x, y, w, h, r, g=16, kante=False):   # the paved yard of a place, its rim bitten into by the land
        m = b.maske([(x - 5, y - 5), (x + w + 5, y - 5), (x + w + 5, y + h + (0 if kante else 5)), (x - 5, y + h + (0 if kante else 5))]); sl, a = m; u, v = b.ort(sl); _, d = b.raster(sl, r, (u, v)); innen = (u > x) & (u < x + w) & (v > y) & (v < y + h); d = d * innen
        if kante: d = np.where(v > y + h - 2, (v < y + h) * glatt(0, 1, d), d)
        s = weich(d, 2.4 * RES); q = s + ((b.n('M', sl, 13) - .5) * .8 + (b.n('H', sl, 14) - .5) * .5) * np.clip(4 * s * (1 - s), 0, 1) + (b.n('F', sl, 13) - .5) * .16 * np.clip(4 * s * (1 - s), 0, 1)
        if kante: q = np.where((v > y + h - 5) & (v < y + h), np.maximum(q, d), q)
        e = glatt(.47, .53, q); col, z = b.beton(sl, g, x, y); t = np.clip(1 - weich(e, 3 * RES), 0, 1)[..., None]
        col = col * (1 - .5 * t * glatt(.3, .7, b.n('M', sl, 21))[..., None]); b.lege(sl, e, col, 1, z + .3)
    def weg(b, P, w, col=None, rim=None, dash=True, z0=0):
        """A road along points (part's frame): asphalt with kerbs, the darker lanes of the wheels, worn dashes; or a track of soil."""
        Q = b.pkt(P); R = w / 2 + 3; b.sperre(Q, w + 2.4); X, Y = [p[0] for p in Q], [p[1] for p in Q]; fr = [min(X) - R, max(X) + R, min(Y) - R, max(Y) + R]
        x0, x1, y0, y1 = max(0, int(fr[0] * RES)), min(b.W, int(fr[1] * RES)), max(0, int(fr[2] * RES)), min(b.H, int(fr[3] * RES))
        if x1 <= x0 or y1 <= y0: return
        sl = (slice(y0, y1), slice(x0, x1)); D = np.full((y1 - y0, x1 - x0), 99., np.float32); L = np.zeros_like(D); T = np.zeros_like(D); l0 = 0
        for (ax, ay), (bx, by) in zip(Q, Q[1:]):
            l = math.hypot(bx - ax, by - ay)
            if l < 1e-6: continue
            ux, uy = (bx - ax) / l, (by - ay) / l; i0, i1, j0, j1 = [max(0, int((min(ax, bx) - R) * RES) - x0), int((max(ax, bx) + R) * RES) - x0, max(0, int((min(ay, by) - R) * RES) - y0), int((max(ay, by) + R) * RES) - y0]
            q = (slice(j0, max(j0, j1)), slice(i0, max(i0, i1))); d = D[q]
            if not d.size: l0 += l; continue
            px = (np.arange(d.shape[1]) + i0 + x0 + .5) / RES - ax; py = ((np.arange(d.shape[0]) + j0 + y0 + .5) / RES - ay)[:, None]; s = px * ux + py * uy; t = px * -uy + py * ux; o = np.maximum(0, np.maximum(-s, s - l)); e = np.hypot(t, o); bes = e < d
            D[q] = np.where(bes, e, d); L[q] = np.where(bes, l0 + np.clip(s, 0, l), L[q]); T[q] = np.where(bes, t, T[q]); l0 += l
        for i, j in ((0, 1), (-1, -2)):      # square ends, not round ones
            l = math.dist(Q[i], Q[j]) or 1; ux, uy = (Q[i][0] - Q[j][0]) / l, (Q[i][1] - Q[j][1]) / l; px = (np.arange(D.shape[1]) + x0 + .5) / RES - Q[i][0]; py = ((np.arange(D.shape[0]) + y0 + .5) / RES - Q[i][1])[:, None]
            if len(Q) > 2 and math.dist(Q[0], Q[-1]) < 2: break
            hin = px * ux + py * uy; nah = np.hypot(px, py) < R + 1
            X_, Y_ = int(min(b.W - 1, max(0, (Q[i][0] + ux * 2) * RES))), int(min(b.H - 1, max(0, (Q[i][1] + uy * 2) * RES)))
            if b.A[Y_, X_] < .3: D = np.where(nah & (hin > -5), D + glatt(-5, 1, hin + (b.n('M', sl, 17) - .5) * 9) * (w / 2 + 2), D)   # it runs out into the land
            else: D = np.where(nah & (hin > 0), 99, D)
        kante = lambda r, s=.16: 1 - glatt(r - s, r + s, D); A = np.abs(T); M = b.n('M', sl, 19)
        c = 0x4c4c5a if col is None else col; soil = col is not None and art_von(col, 9) == 'erde'
        if soil:
            q, h = b.erde(sl, st.echt(col)); sp = np.exp(-((A - w * .24) / .55) ** 2); q = q * (1 - .26 * sp * glatt(.3, .6, M))[..., None]
            return b.lege(sl, 1 - glatt(w / 2 - 1, w / 2 + .6, D + (M - .5) * 3.2), q, 3, h - sp * .5)
        b.lege(sl, (1 - glatt(w / 2 + .6, w / 2 + 2.6, D + (M - .5) * 2)) * .7, rgb(0x6d6249)[None, None] * (.8 + .5 * b.n('F', sl))[..., None], 0)
        if rim is None or rim >= 0:
            q, h = b.beton(sl, 0, c=0x8a867b); f = (np.abs((L % 4) - 2) > 1.88); b.lege(sl, kante(w / 2 + .95), q * np.where(f, .62, 1)[..., None], 1, .9 + h)
        q, h = b.asphalt(sl, st.echt(c)); sp = np.exp(-((A - w * .25) / (w * .09)) ** 2); q = q * (1 - .15 * sp + .1 * np.exp(-(A / (w * .07)) ** 2))[..., None]
        r = glatt(w / 2 - 1.4, w / 2, D) * glatt(.35, .7, M); q = q * (1 - .4 * r[..., None]) + rgb(0x75694f) * .4 * r[..., None]; b.lege(sl, kante(w / 2), q, 2, h - .2)
        if dash:
            b.farbe(sl, kante(.27, .1) * (np.abs((L % 6.4) - 1.7) < 1.7), 0xcfcdc2, .45)
            if w >= 7: b.farbe(sl, (1 - glatt(.08, .22, np.abs(A - w / 2 + .75))) * (D < w / 2), 0xbdbbb0, .62)
    def getrampelt(b, P, stark=.75, c=0x8c7a58):   # ground that is walked and driven on: soil shows through in patches, soft at the rim
        m = b.maske(P, rand=int(5 * RES))
        if not m: return
        sl, a = m; s = weich(a, 3.5 * RES); q = glatt(.32, .72, s * .62 + (b.n('H', sl, 27) - .5) * .75 + (b.n('M', sl, 28) - .5) * .4) * stark * np.clip(s * 1.6 - .2, 0, 1); col, h = b.erde(sl, c); b.lege(sl, q, col, 3, h)
    def pfad(b, P, w=2.6, c=0x94815c, stark=.8):   # a track of two wheels in the grass
        Q = b.pkt(P); im = Image.new('L', (b.W, b.H)); d = ImageDraw.Draw(im); d.line([(x * RES, y * RES) for x, y in Q], fill=255, width=max(2, int(w * RES)), joint='curve'); alles = (slice(0, b.H), slice(0, b.W))
        a = weich(np.asarray(im, np.float32) / 255, .7 * RES); a = a * glatt(.2, .55, b.n('M', alles, 29)) * stark; col, h = b.erde(alles, c); b.lege(alles, a, col, 3, h)
    # -------------------------------------------- the bodies
    def fuss(b, P, z, welt=False):           # a body stands here, z high
        Q = P if welt else b.pkt(P); im = Image.fromarray(b.Z); ImageDraw.Draw(im).polygon([(x * 2, y * 2) for x, y in Q], fill=float(z)); b.Z = np.maximum(b.Z, np.asarray(im))
    def unter(b, P):                         # how high it already is under a shape: lowest, middle
        Q = b.pkt(P); im = Image.new('L', (b.Z.shape[1], b.Z.shape[0])); ImageDraw.Draw(im).polygon([(x * 2, y * 2) for x, y in Q], fill=1); v = b.Z[np.asarray(im) > 0]
        return (float(np.percentile(v, 8)), float(np.median(v))) if v.size else (0., 0.)
    def sperre(b, Q, w):                     # nothing may be put there: things drive (line, w wide) or move (points of the sheet)
        im = Image.fromarray(b.V); d = ImageDraw.Draw(im)
        if len(Q) == 1: x, y = Q[0]; d.ellipse(((x - w) * 2, (y - w) * 2, (x + w) * 2, (y + w) * 2), fill=1)
        else: d.line([(x * 2, y * 2) for x, y in Q], fill=1, width=max(1, int(w * 2)), joint='curve')
        b.V = np.array(im)
    def leer(b, x, y, r):                    # room for something r wide, on the sheet and off the ways
        i, j, q = round(x * 2), round(y * 2), max(1, math.ceil(r * 2))
        if i - q < 3 or j - q < 3 or i + q > b.W * 2 // RES - 4 or j + q > b.H * 2 // RES - 4: return False
        s = (slice(j - q, j + q + 1), slice(i - q, i + q + 1)); return b.Z[s].max() < .3 and not b.V[s].any()
    def art(b, x, y): return int(b.I[min(b.H - 1, max(0, int(y * RES))), min(b.W - 1, max(0, int(x * RES)))]) if b.A[min(b.H - 1, max(0, int(y * RES))), min(b.W - 1, max(0, int(x * RES)))] > .5 else 0
    def frei(b, x, y, r): i, j, q = round(x * 2), round(y * 2), max(1, round(r * 2)); v = b.Z[max(0, j - q):j + q + 1, max(0, i - q):i + q + 1]; return v.size > 0 and v.max() < .3
    # -------------------------------------------- the end
    def fertig(b):
        k, R = b.k, random.Random(b.k.w * 7 + b.k.i); alles = (slice(0, b.H), slice(0, b.W)); M, F, H, G = (b.n(q, alles, 23) for q in 'MFHG')
        hart = ((b.I == 1) | (b.I == 2)) & (b.A > .5)
        # wheels: pairs of soft dark tracks over the hard ground, oil where vehicles stand
        im = Image.new('L', (b.W, b.H)); d = ImageDraw.Draw(im); q = np.argwhere(hart[::9, ::9]) * 9
        if len(q) > 40:
            for _ in range(5 + len(q) // 260):
                y, x = q[R.randrange(len(q))]; a = R.choice((0, 1.571, 3.142, 4.712)) + R.gauss(0, .1); kr = R.choice((0, 0, 1, -1)) * R.uniform(.02, .05); s = []
                for i in range(R.randint(12, 40)): s.append((x, y, a)); x += math.cos(a) * 6; y += math.sin(a) * 6; a += kr if 6 < i < 24 else 0
                for e in (-.95, .95): d.line([(x - math.sin(a) * e * RES, y + math.cos(a) * e * RES) for x, y, a in s], fill=R.randint(90, 230), width=max(2, round(.42 * RES)), joint='curve')
            t = np.asarray(im, np.float32) / 255; b.C *= (1 - .3 * weich(t, 1) * glatt(.3, .62, M) * hart)[..., None]
            im = Image.new('L', (b.W, b.H)); d = ImageDraw.Draw(im)
            for _ in range(4 + len(q) // 110):
                y, x = q[R.randrange(len(q))]; r = R.uniform(.3, 1.3) * RES
                for _ in range(4): u, v, e = x + R.gauss(0, r * .6), y + R.gauss(0, r * .6), r * R.uniform(.3, .8); d.ellipse((u - e, v - e, u + e, v + e), fill=R.randint(80, 200))
            b.C *= (1 - .55 * weich(np.asarray(im, np.float32) / 255, 1.6) * hart)[..., None]
        # dirt round what stands there
        z = Image.fromarray((np.clip(b.Z, 0, 1) * 255).astype(np.uint8)).resize((b.Z.shape[1] * RES // 2, b.Z.shape[0] * RES // 2), Image.BILINEAR); z = np.asarray(z, np.float32)[:b.H, :b.W] / 255
        s = weich(z, 1.5 * RES); b.C *= (1 - .42 * np.clip(s * 1.5, 0, 1) * glatt(.2, .65, M))[..., None]
        # the land beyond the rim: trodden soil and grass that thin out
        S = np.clip(b.A, 0, 1); t = np.clip(weich(np.maximum(S, (z > .5) * .8), 5 * RES) * 2, 0, 1) if S.max() > 0 else S; o = glatt(.34, 1.05, t + (M - .5) * 1.1 + (H - .5) * .9) * .86 * (t > .04)
        if b.nass is not None: o = o * b.nass
        g = glatt(.42, .6, H * .6 + M * .4)[..., None]; c = {1: (0xa88f62, 0x8f7c54), 2: (0xb9bec4, 0x9aa0a4)}.get(k.typ, (0x5f5434, 0x4d5a28) if k.rec and k.rec['kind'] != 'city' else (0x7f7250, 0x67703c)); c = (rgb(c[0]) * (1 - g) + rgb(c[1]) * g) * (.72 + .56 * F)[..., None]
        An = S + o * (1 - S); w = (S / np.maximum(An, 1e-4))[..., None]; b.C = b.C * w + c * (1 - w); b.A = An
        b.bild(k); b.bueschel(k, R, S, t)
    def bild(b, k):
        im = bpy.data.images.new('boden', b.W, b.H, alpha=True, float_buffer=True); px = np.dstack([np.clip(b.C, 0, 1), np.clip(b.A, 0, 1)])[::-1]; lin_ = np.where(px[..., :3] > .04, ((px[..., :3] + .055) / 1.055) ** 2.4, px[..., :3] / 12.92)
        im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(np.dstack([lin_, px[..., 3]]).astype(np.float32).ravel()); im.update()
        hi = bpy.data.images.new('bodenh', b.W, b.H, float_buffer=True); hi.colorspace_settings.name = 'Non-Color'; q = b.h[::-1]; r = np.where(b.I[::-1] == 2, .82, .93); hi.pixels.foreach_set(np.dstack([q * .5 + .5, r, q, np.ones_like(q)]).astype(np.float32).ravel()); hi.update()
        m = bpy.data.materials.new('boden'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; uv = n.new('ShaderNodeUVMap')
        def tex(i, ip='Linear'): t = n.new('ShaderNodeTexImage'); t.image = i; t.interpolation = ip; t.extension = 'CLIP'; l.new(uv.outputs[0], t.inputs[0]); return t
        t, u = tex(im), tex(hi); l.new(t.outputs[0], p.inputs['Base Color']); l.new(t.outputs[1], p.inputs['Alpha']); s = n.new('ShaderNodeSeparateColor'); l.new(u.outputs[0], s.inputs[0]); l.new(s.outputs[1], p.inputs['Roughness'])
        q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = .55; q.inputs['Distance'].default_value = .35; l.new(s.outputs[0], q.inputs['Height']); l.new(q.outputs[0], p.inputs['Normal'])
        me = bpy.data.meshes.new('boden'); me.from_pydata([(0, 0, 0), (k.w, 0, 0), (k.w, k.h, 0), (0, k.h, 0)], [], [(3, 2, 1, 0)]); y = me.uv_layers.new(name='UVMap'); me.materials.append(m)
        for i, v in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): y.data[i].uv = v
        k.setze(me)
    def bueschel(b, k, R, S, t):             # tufts of grass and stones along the rim and round the feet of things
        rand = (t > .22) & (S < .6); 
        if b.nass is not None: rand &= b.nass > .6
        q = np.argwhere(rand[::4, ::4]) * 4; far = [k.mat('halm%d' % i, c, rough=.9, var=.35, scale=.8, dirtk=.1) for i, c in enumerate({1: (0x7d7a45, 0x8f8650, 0x66693a), 2: (0x8d948c, 0xa9afa9, 0x6b7464)}.get(k.typ, (0x43561f, 0x55642c, 0x716c3a)))]
        V = [[], [], []]; E = [[], [], []]; sv, se = [], []
        if not len(q): return
        for _ in range(min(900, len(q) // 9)):
            y, x = q[R.randrange(len(q))]; x, y = x / RES + R.random() - .5, y / RES + R.random() - .5
            if b.n('H', (slice(int(y * RES) % b.H, int(y * RES) % b.H + 1), slice(int(x * RES) % b.W, int(x * RES) % b.W + 1)), 23)[0, 0] < .42 or not b.frei(x, y, .6): continue
            i = min(2, int(R.random() ** 1.3 * 3)); s = R.uniform(.45, 1.25); v, e = V[i], E[i]
            for _ in range(R.randint(9, 18)):
                a = R.uniform(0, 6.283); l = s * R.uniform(.6, 1.2); c, d = math.cos(a), math.sin(a); o = len(v); u = R.uniform(0, .3) * s; v += [(x + c * u - d * .11, y + d * u + c * .11, 0), (x + c * u + d * .11, y + d * u - c * .11, 0), (x + c * l, y + d * l, R.uniform(.5, 1.1) * s)]; e.append((o, o + 1, o + 2))
        for i in range(3):
            if E[i]: k.mesh('halme', V[i], E[i], far[i])
        for _ in range(min(160, len(q) // 60)):
            y, x = q[R.randrange(len(q))]; x, y = x / RES, y / RES; r = R.uniform(.12, .42); o = len(sv); n = 6; w = R.random()
            sv += [(x + math.cos(w + i * 1.047) * r * R.uniform(.7, 1.1), y + math.sin(w + i * 1.047) * r * R.uniform(.7, 1.1), 0) for i in range(n)] + [(x + math.cos(w + i * 1.047) * r * .6, y + math.sin(w + i * 1.047) * r * .6, r * .8) for i in range(n)]
            se += [(o + i, o + (i + 1) % n, o + n + (i + 1) % n, o + n + i) for i in range(n)] + [tuple(o + n + i for i in range(n))]
        if se: k.mesh('steine', sv, se, k.mat('stein', 0x88857c, rough=.95, var=.3, scale=1))

def boden(k):
    if not getattr(k, 'grund', None) or k.grund.k is not k: k.grund = Boden(k)
    return k.grund
def art_von(c, kl):                          # what a flat colour is; kl: the smaller side
    if c in (0x5fa8b8, 0x3f8ca6, 0x62b4cc): return 'nichts'
    r, g, b = c >> 16 & 255, c >> 8 & 255, c & 255; hi, lo = max(r, g, b), min(r, g, b)
    if kl < 2.6 and not (hi < 140 and hi - lo < 40 and kl > 1.4): return 'farbe'
    if g >= r and g > b * 1.18 and hi - lo > 20: return 'gras'
    if hi < 0x86 and hi - lo < 30: return 'asphalt'
    if r > g > b and r - b > 24: return 'erde'
    if hi - lo > 70: return 'farbe'
    return 'beton'
def P4(x, y, w, h): return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
@teil('conc')
def conc(k, x, y, w, h, grid=None, col=None): boden(k).flaeche(P4(x, y, w, h), col or 0xb4bab7, 'beton', grid or 8)
@teil('road')
def road(k, pts, w, o=None):
    o = o or {}; P = [(pts[i], pts[i + 1]) for i in range(0, len(pts) - 1, 2)]; boden(k).weg(P, w, o.get('col'), o.get('rim'), o.get('dash') is not False)
    if o.get('col') == 0x5a4a34: graben(k, P, w)
def graben(k, P, w):                         # a trench: earth thrown up on both sides, boards on its floor
    b = boden(k); m = k.mat('aushub', 0x7d6a48, rough=1, var=.3, scale=.5, bump=.9, bscale=1.1, dirtk=.4); R = k.R
    for s in (-1, 1):
        q = [(x + s * 0, y + s * (w / 2 + 1), .1) for x, y in P]; v, f = [], []
        for i, (x, y, _) in enumerate(q):
            h = R.uniform(1.1, 1.7); t = R.uniform(1.2, 1.8); v += [(x, y - t, 0), (x, y - t * .45, h * .85), (x, y + t * .35, h), (x, y + t, 0)]
            if i: o = 4 * i; f += [(o - 4 + j, o - 3 + j, o + 1 + j, o + j) for j in range(3)]
        k.mesh('wall', v, f, m, smooth=True)
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        for t in (0, .33, .66): b.flaeche(P4(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - w * .3, .34, w * .6), 0x9b6a42, 'farbe', alt=.3)
@teil('arcRoad')
def arc_road(k, r, w, o=None, a0=0, a1=None):
    a0 = a0 or 0; a1 = 6.2831853 if a1 is None else a1; n = max(12, round(r * (a1 - a0) / 5)); road(k, [v for i in range(n + 1) for v in (math.cos(a0 + (a1 - a0) * i / n) * r, math.sin(a0 + (a1 - a0) * i / n) * r)], w, o)
@teil('line')
def line(k, x0, y0, x1, y1, w, c, z=0, o=None):
    if c == 0xecbb3c and w == 1 and k.rec and k.rec['kind'] == 'airfield': return rollinie(k, x0, y0, x1, y1)
    from teile import _grund as g
    g.g_line(k, x0, y0, x1, y1, w, c, z, o)
def rollinie(k, x0, y0, x1, y1):             # the yellow line of a taxiway, edged black, with curves where it turns off
    b = boden(k); W = [[(x0, y0), (x1, y1)]]
    if x0 == x1 and y0 == -26: W += [[(x0 + s * 6 * (1 - math.sin(t * .262)), y0 + 6 * (1 - math.cos(t * .262))) for t in range(7)] for s in (-1, 1)]
    for c, w in ((0x2c2d2e, .55), (0xe0ae22, .28)):
        for P in W:
            for (ax, ay), (bx, by) in zip(P, P[1:]): l = math.hypot(bx - ax, by - ay) or 1; nx, ny = -(by - ay) / l * w, (bx - ax) / l * w; b.flaeche([(ax + nx, ay + ny), (bx + nx, by + ny), (bx - nx, by - ny), (ax - nx, ay - ny)], c, 'farbe', alt=.3)
@teil('dash')
def dash(k, x0, y0, x1, y1, w, c, on, off, z=0):
    b = boden(k); l = math.hypot(x1 - x0, y1 - y0) or 1; ux, uy = (x1 - x0) / l, (y1 - y0) / l; nx, ny = -uy * w * .42, ux * w * .42; t = 0
    while t < l:
        e = min(l, t + on); a = (x0 + ux * t, y0 + uy * t); d = (x0 + ux * e, y0 + uy * e); b.flaeche([(a[0] + nx, a[1] + ny), (d[0] + nx, d[1] + ny), (d[0] - nx, d[1] - ny), (a[0] - nx, a[1] - ny)], c, 'farbe'); t += on + off
def kreis(x, y, r, n=48): return [(x + r * math.cos(6.2831853 * i / n), y + r * math.sin(6.2831853 * i / n)) for i in range(n)]
@teil('pad')
def pad(k, x, y, r, z=0):                    # a helipad: on the ground, or a deck on a roof
    if z and z > .6:
        m = k.mat('deck', 0x3f4246, rough=.85, var=.15, dirtk=.3); k.dreh(x, y, [(r * .9, z - .6), (r, z - .1), (r, z + .15)], m, 40); q = z + .2; w = k.mat('weissfarbe', 0xcfcec6, dirtk=.3); g = st.gelb(k)
        k.dreh(x, y, [(r - 1.3, q), (r - .7, q)], g, 40, False); s = max(1.2, r * .32)
        for a in ((x - s, y - s, .8, 2 * s), (x + s - .8, y - s, .8, 2 * s), (x - s, y - .4, 2 * s, .8)): k.flach(P4(*a), q + .01, w)
        for i in range(8): a = i * .7854; k.box(x + math.cos(a) * (r - .3) - .18, y + math.sin(a) * (r - .3) - .18, .36, .36, q, q + .3, g, 0)
        return
    b = boden(k); b.flaeche(kreis(x, y, r + .8), 0xc9c9c6, 'beton', 99); b.flaeche(kreis(x, y, r), 0x4c4c5a, 'asphalt'); m = b.maske(kreis(x, y, r - .7)); i = b.maske(kreis(x, y, r - 1.5))
    if m and i: a = m[1].copy(); o = (slice(i[0][0].start - m[0][0].start, i[0][0].stop - m[0][0].start), slice(i[0][1].start - m[0][1].start, i[0][1].stop - m[0][1].start)); a[o] -= i[1]; b.farbe(m[0], np.clip(a, 0, 1), 0xd09a1c)
    q = max(1.5, r * .32)
    for a in ((x - q, y - q, 1, 2 * q), (x + q - 1, y - q, 1, 2 * q), (x - q + 1, y - .5, 2 * q - 2, 1)): b.flaeche(P4(*a), 0xf4f3ec, 'farbe', alt=.35)
    for i in range(8): a = i * .7854 + .39; k.dreh(x + math.cos(a) * (r + .3), y + math.sin(a) * (r + .3), [(.22, 0), (.18, .35)], st.gelb(k), 8)
