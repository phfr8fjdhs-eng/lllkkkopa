"""The raw shapes of the painter (rect, disc, poly, line, ring …) and every part without a function of its own. Flat ones
go into the ground (boden.py); those with a height become bodies with what belongs on them by their size. What the
painter means by some of them is told by the first words of their colour function or by their numbers: see `sonder`."""
import math
from collections import Counter
from kern import OWN, TEILE
from teile import _stoff as st
from teile.boden import boden, P4, kreis, art_von
W = 0xf4f3ec
def farbe(c, k=None):              # a colour, or the most frequent of the samples of a colour function
    if isinstance(c, dict):
        q = [int(v) for v in (c.get('r') or {}).get('v') or c.get('fn', []) if v is not None and v >= 0]; return Counter(q).most_common(1)[0][0] if q else None
    return c
def hoch(z):
    if isinstance(z, dict): q = [v for v in (z.get('r') or {}).get('v') or z['fn'] if v is not None]; return max(q) if q else 0
    return z or 0
def unter_(k, P): return boden(k).unter(P)
def koerper(k, P, c, z, rund=None):
    """A body: from what is under it up to z. rund: (x, y, r) for a round one."""
    b = boden(k); lo, mi = b.unter(P); X, Y = [p[0] for p in P], [p[1] for p in P]; w, h = max(X) - min(X), max(Y) - min(Y); kl = min(w, h); z0 = 0
    if len(P) == 4 and not rund: kl = min(math.dist(P[0], P[1]), math.dist(P[1], P[2]))
    if mi > .3: z0 = mi - .05 if z > mi + .15 else mi
    if z0 >= z - .1: z0, z = mi, mi + .22      # (painted lower than what is there: a plate on it)
    m = st.stoff(k, c)
    if z0 < .3 and z > 5 and kl < 1.3 and max(w, h) > kl * 2.5: z0 = z - kl      # a beam in the air
    if z0 == 0 or z - z0 > .5: b.fuss(P, z)
    if rund:
        x, y, r = rund; f = min(.35, r * .12); n = max(12, min(56, int(r * 7))); k.dreh(x, y, [(r, z0), (r, z - f), (r - f, z)], m, n)
        if r > 4.5: k.dreh(x, y, [(r * .72, z), (r * .72, z + .05), (r * .69, z + .05), (r * .69, z)], st.dunkel(k), n, False); [k.dreh(x + math.cos(i * .785) * r * .86, y + math.sin(i * .785) * r * .86, [(.2, z), (.2, z + .18)], st.stahl(k), 8) for i in range(8)]
        return
    k.prisma(P, z0, z, m, min(.18, kl * .12))
    if kl > 2.4 and z - z0 > .8 and len(P) == 4 and abs(P[0][1] - P[1][1]) < 1e-6:   # a lid with its seam, a handle
        x, y = min(X), min(Y); e = kl * .14; k.box(x + e, y + e, w - 2 * e, h - 2 * e, z - .02, z + .14, m, .05)
        if kl > 3.2: d = st.dunkel(k); [k.box(x + w * .5 - .9 + i * .45, y + h * .5 - kl * .22, .2, kl * .44, z + .12, z + .2, d, 0) for i in range(5)]
def g_poly(k, P, c, z=0, o=None, rect=None):
    from teile import industrie
    if isinstance(P[0], (int, float)): P = [(P[i], P[i + 1]) for i in range(0, len(P) - 1, 2)]
    if industrie.sonder(k, 'poly' if rect is None else 'rect', rect or P, c, z): return
    r = c.get('r') if isinstance(c, dict) else None; f = farbe(c); z = hoch(z)
    if f is None or f < 0: return
    if z < .7:
        if f < OWN and art_von(f, 20) == 'asphalt' and k.rec and k.rec['kind'] == 'airfield': b = boden(k); q = b.pkt(P); b.sperre([((q[0][0] + q[-1][0]) / 2, (q[0][1] + q[-1][1]) / 2), ((q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2)], math.dist(q[0], q[-1]) + 3)
        if f >= OWN: k.flach(P, .06 + k.lage(), st.stoff(k, f)); return
        if r and art_von(f, 20) == 'gras' and k.rec and k.rec['kind'] != 'city': return boden(k).flaeche(P, f)
        if r and art_von(f, 20) != 'nichts' and len({v for v in r['v']}) > 1: return gemalt(k, P, r, f)
        return boden(k).flaeche(P, f)
    koerper(k, P, f, z)
def gemalt(k, P, r, f, dunkler=.8):          # ground with a pattern of colours: as the painter has it, smooth and weathered
    import numpy as np
    b = boden(k); m = b.maske(P)
    if not m: return
    sl, a = m; C, d = b.raster(sl, r); q = b.brock(d * a, sl, .7); y = C.mean(-1, keepdims=True); C = (y + (C - y) * .72) * dunkler; C = C * (1 + (b.n('G', sl) - .5) * .4 + (b.n('F', sl) - .5) * .45 + (b.n('M', sl) - .5) * .25)[..., None]
    b.lege(sl, q, C.astype(np.float32), {'beton': 1, 'asphalt': 2, 'erde': 3, 'gras': 4}.get(art_von(f, 20), 3), (b.n('F', sl) - .5) * .4)
def g_rect(k, x, y, w, h, c, z=0, o=None):
    if w <= 0 or h <= 0: return
    g_poly(k, P4(x, y, w, h), c, z, o, (x, y, w, h))
def g_disc(k, x, y, r, c, z=0, o=None):
    from teile import industrie
    if industrie.sonder(k, 'disc', (x, y, r), c, z): return
    q = c.get('r') if isinstance(c, dict) else None; f = farbe(c); z = hoch(z)
    if f is None or f < 0: return
    if z < .7:
        if f >= OWN: k.scheibe(x, y, r, .06 + k.lage(), st.stoff(k, f)); return
        return boden(k).flaeche(kreis(x, y, r, max(12, min(64, int(r * 6)))), f)
    koerper(k, kreis(x, y, r, 20), f, z, (x, y, r))
def g_ring(k, x, y, r0, r1, c, z=0, o=None):
    from teile import industrie
    if industrie.sonder(k, 'ring', (x, y, r0, r1), c, z): return
    import numpy as np
    f = farbe(c); z = hoch(z)
    if f is None or f < 0: return
    if z < .7 and f < OWN:
        b = boden(k); m, i = b.maske(kreis(x, y, r1, 64)), b.maske(kreis(x, y, r0, 64))
        if not m: return
        sl, a = m[0], m[1].copy()
        if i: a[i[0][0].start - sl[0].start:i[0][0].stop - sl[0].start, i[0][1].start - sl[1].start:i[0][1].stop - sl[1].start] -= i[1]
        a = np.clip(a, 0, 1); t = art_von(f, r1 - r0)
        if t == 'farbe': return b.farbe(sl, a, st.echt(f))
        q, h = b.erde(sl, st.echt(f)) if t == 'erde' else b.beton(sl, 0, c=st.echt(f)); return b.lege(sl, b.brock(a, sl, .8) if t == 'erde' else a, q, 3 if t == 'erde' else 1, h)
    lo, mi = boden(k).unter(kreis(x, y, (r0 + r1) / 2)); z0 = mi - .05 if .3 < mi else 0
    if z <= mi + .12: z = mi + .15
    e = min(.15, (r1 - r0) * .25); k.dreh(x, y, [(r0, z0), (r0, z - e), (r0 + e, z), (r1 - e, z), (r1, z - e), (r1, z0)], st.stoff(k, f), max(16, min(72, int(r1 * 6))), False)
def g_line(k, x0, y0, x1, y1, w, c, z=0, o=None):
    f = farbe(c); H = hoch(z); l = math.hypot(x1 - x0, y1 - y0) or 1
    if f is None or f < 0: return
    if H > 30 and l < 1: from teile.industrie import mast; return mast(k, x0, y0, H * .8, True)
    if H >= .7 and l > 1.2: return leitung(k, x0, y0, x1, y1, w, f, z['fn'] if isinstance(z, dict) else None, H)
    nx, ny = -(y1 - y0) / l * w / 2, (x1 - x0) / l * w / 2; g_poly(k, [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], c, z, o)
def leitung(k, x0, y0, x1, y1, w, f, zf, H):      # a pipe or a rope in the air, on trestles
    l = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / l, (y1 - y0) / l; m = st.stoff(k, f); s = st.stahl(k)
    if w < .95:                      # a guy rope: from what stands at its start down to the ground
        t = boden(k).unter(kreis(x0, y0, 1.2, 8))[1]; k.rohr([(x0, y0, max(H * 3, t * .8)), (x1, y1, .05)], .09, s); k.box(x1 - .4, y1 - .4, .8, .8, 0, .4, st.beton(k), .05); return
    if zf: k.rohr([(x0, y0, 5), (x1, y1, H)], w * .5, s); return
    k.rohr([(x0, y0, H - w * .5), (x1, y1, H - w * .5)], w * .42, m); n = max(1, int(l / 9))
    for i in range(n + 1):
        X, Y = x0 + ux * (1 + (l - 2) * i / n), y0 + uy * (1 + (l - 2) * i / n); k.dreh(X, Y, [(.01, 0)], s, 4) if 0 else None
        k.bei(X, Y, math.atan2(uy, ux), lambda: (k.box(-.18, -w * .7, .36, w * 1.4, H - w * 1.05, H - w * .9, s, 0), k.box(-.15, -.15, .3, .3, 0, H - w, s, 0), k.rohr([(-.35, 0, H - w * .5), (.35, 0, H - w * .5)], w * .5, s)))
def g_tree(k, x, y, r, kind=None): k.dreh(x, y, [(r * .6, 1), (r, r * .8), (r * .7, r * 1.4), (.1, r * 1.7)], k.farbe(0x3b5a24, rough=.9), 14)
def g_trees(k, *a): pass           # (its single trees are recorded by themselves: aufnahme.js)
def g_house(k, x, y, w, h, ang, c, z=None): k.bei(x, y, ang, lambda: TEILE['gable'](k, 0, 0, w, h, z or 3.5, c))
def g_clay(k, x, y, w, h, ang, c, q=0): k.bei(x, y, ang, lambda: TEILE['flat'](k, 0, 0, w, h, 4, c))
def g_tower(k, x, y, w, h, z, c, q=0): TEILE['flat'](k, x, y, w, h, z, 0x1000080 if q == 5 else c)
def g_sky(k, x, y, w, h, z, c, q=0, snow=None): TEILE['flat'](k, x, y, w, h, z, 0x1000080 if q == 9 else c)
def g_car(k, x, y, ang, c): k.bei(x, y, ang, lambda: (k.box(-2.5, -1.3, 5, 2.6, .4, 1.6, st.lack(k, st.echt(c))), k.box(-1, -1.1, 2.6, 2.2, 1.6, 2.4, st.glas(k))))
def g_truck(k, x, y, ang, c, len=None): l = len or 10; k.bei(x, y, ang, lambda: (k.box(-l / 2, -1.9, l * .72, 3.8, .6, 3.6, st.lack(k, st.echt(c))), k.box(l * .26, -1.8, l * .24, 3.6, .6, 3, st.hellgrau(k))))
