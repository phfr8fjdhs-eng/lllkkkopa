"""Plain bodies for the raw shapes of the painter (rect, disc, poly, line, ring ...) and for every part that has no
function of its own yet. On the ground they are flat markings, with a height they are bodies with rounded edges."""
import math
from collections import Counter
W = 0xf4f3ec
def farbe(c, k=None):              # a colour, or the most frequent of the samples of a colour function
    if isinstance(c, dict):
        q = [v for v in c.get('fn', []) if v is not None and v >= 0]; return Counter(q).most_common(1)[0][0] if q else None
    return c
def hoch(z):
    if isinstance(z, dict): q = [v for v in z['fn'] if v is not None]; return max(q) if q else 0
    return z or 0
def stoff(k, c, z): return k.farbe(c, rough=.85, bump=.2) if z < .6 else k.farbe(c, rough=.55, metal=.1)
def g_poly(k, pts, c, z=0, o=None):
    c = farbe(c); z = hoch(z)
    if c is None or c < 0: return
    P = [(pts[i], pts[i + 1]) for i in range(0, len(pts) - 1, 2)]; q = k.lage()
    if z < .6: k.flach(P, z + .02 + q, stoff(k, c, z))
    else: k.prisma(P, max(0, z - 6) if z > 8 else 0, z + q, stoff(k, c, z), .15)
def g_rect(k, x, y, w, h, c, z=0, o=None): g_poly(k, [x, y, x + w, y, x + w, y + h, x, y + h], c, z, o)
def g_disc(k, x, y, r, c, z=0, o=None): n = max(12, min(64, int(r * 6))); g_poly(k, [v for i in range(n) for v in (x + r * math.cos(6.2831853 * i / n), y + r * math.sin(6.2831853 * i / n))], c, z, o)
def g_ring(k, x, y, r0, r1, c, z=0, o=None):
    c = farbe(c); z = hoch(z)
    if c is None or c < 0: return
    n = max(16, min(72, int(r1 * 6))); q = k.lage(); m = stoff(k, c, z); e = [(math.cos(6.2831853 * i / n), math.sin(6.2831853 * i / n)) for i in range(n)]; t = z + .02 + q; b = 0 if z >= .6 else t - .01
    v = [(x + a * r, y + s * r, h) for r, h in ((r0, b), (r0, t), (r1, t), (r1, b)) for a, s in e]
    k.mesh('ring', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)], m)
def g_line(k, x0, y0, x1, y1, w, c, z=0, o=None):
    l = math.hypot(x1 - x0, y1 - y0) or 1; nx, ny = -(y1 - y0) / l * w / 2, (x1 - x0) / l * w / 2
    g_poly(k, [x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny], c, z, o)
def g_dash(k, x0, y0, x1, y1, w, c, on, off, z=0):
    l = math.hypot(x1 - x0, y1 - y0) or 1; ux, uy = (x1 - x0) / l, (y1 - y0) / l; t = 0
    while t < l: e = min(l, t + on); g_line(k, x0 + ux * t, y0 + uy * t, x0 + ux * e, y0 + uy * e, w, c, z); t += on + off
def g_conc(k, x, y, w, h, grid=None, col=None): g_rect(k, x, y, w, h, col or 0xb4b2aa, 0)
def g_road(k, pts, w, o=None):
    for i in range(0, len(pts) - 3, 2): g_line(k, pts[i], pts[i + 1], pts[i + 2], pts[i + 3], w, 0x3b3c40, .05)
def g_flat(k, x, y, w, h, z, c, o=None): g_rect(k, x - w / 2, y - h / 2, w, h, c, z)
def _dach(k, x, y, w, h, z, c, *r):
    m = k.farbe(c, rough=.6); a, b, d, e = x - w / 2, x + w / 2, y - h / 2, y + h / 2; t = z + h * .175
    k.box(a + .3, d + .3, w - .6, h - .6, 0, z, k.farbe(0x8c9095)); k.mesh('dach', [(a, d, z), (b, d, z), (b, e, z), (a, e, z), (a, y, t), (b, y, t)], [(0, 1, 5, 4), (3, 2, 5, 4), (0, 4, 3), (1, 5, 2), (0, 1, 2, 3)], m)
g_gable = g_hall = g_hip = _dach
def g_hangar(k, x, y, w, h, z, c, door=None): _dach(k, x, y, w, h, z, c)
def g_house(k, x, y, w, h, ang, c, z=None): k.bei(x, y, ang, lambda: _dach(k, 0, 0, w, h, z or 3.5, c))
def g_clay(k, x, y, w, h, ang, c, q=0): k.bei(x, y, ang, lambda: g_rect(k, -w / 2, -h / 2, w, h, c, 4))
def g_tower(k, x, y, w, h, z, c, q=0): g_flat(k, x, y, w, h, z, 0x1000080 if q == 5 else c)
def g_sky(k, x, y, w, h, z, c, q=0, snow=None): g_flat(k, x, y, w, h, z, 0x1000080 if q == 9 else c)
def g_dome(k, x, y, r, z, c): k.dreh(x, y, [(r, 0), (r, z)] + [(r * math.cos(a / 8 * 1.5708), z + r * .8 * math.sin(a / 8 * 1.5708)) for a in range(1, 8)], k.farbe(c, rough=.4))
def g_tank(k, x, y, r, z, c): k.dreh(x, y, [(r, 0), (r, z), (r * .5, z + r * .15)], k.farbe(c, rough=.45))
def g_chimney(k, x, y, r, z, c): k.dreh(x, y, [(r * 1.1, 0), (r, z), (r * .75, z), (r * .7, z - 3)], k.farbe(c)); k.scheibe(x, y, r * .72, z - 2.5, k.farbe(0x111118))
def g_cone(k, x, y, r, z, c): k.dreh(x, y, [(r, 0), (r, z), (.2, z + r * 1.3)], k.farbe(c))
def g_silo(k, x, y, r, o=0): k.dreh(x, y, [(r, 0), (r, .8), (r * .5, .8), (r * .48, 2.4)], k.farbe(0xb4b2aa))
def g_guard(k, x, y, s=None): s = s or 7; k.box(x - s / 2 + 1, y - s / 2 + 1, s - 2, s - 2, 0, 9, k.farbe(0x9b6a42)); _dach(k, x, y, s, s, 9, 0x1000080)
def g_tree(k, x, y, r, kind=None): k.dreh(x, y, [(r * .6, 1), (r, r * .8), (r * .7, r * 1.4), (.1, r * 1.7)], k.farbe(0x3b5a24, rough=.9), 14)
def g_trees(k, *a): pass           # (its single trees are recorded by themselves: aufnahme.js)
def g_car(k, x, y, ang, c): k.bei(x, y, ang, lambda: (k.box(-2.5, -1.3, 5, 2.6, .4, 1.6, k.farbe(c)), k.box(-1, -1.1, 2.6, 2.2, 1.6, 2.4, k.farbe(0x2b2c38))))
def g_truck(k, x, y, ang, c, len=None): l = len or 10; k.bei(x, y, ang, lambda: (k.box(-l / 2, -1.9, l * .72, 3.8, .6, 3.6, k.farbe(c)), k.box(l * .26, -1.8, l * .24, 3.6, .6, 3, k.farbe(W))))
def g_boxes(k, x, y, nx, ny, seed=0, cols=None, z=None):
    C = cols or [0x3e6fc4, 0x4f9a45, 0xc94b36, 0xd99a35, 0x8c93a3, 0x1000080]
    for j in range(ny):
        for i in range(nx): k.box(x + i * 8, y + j * 4, 7.2, 3.3, z or 0, (z or 0) + 3 * k.R.randint(1, 3), k.farbe(k.R.choice(C)))
def g_sandbags(k, x, y, r, c):
    n = round(r * 1.7)
    for i in range(n): a = i / n * 6.2831853; k.dreh(x + math.cos(a) * r, y + math.sin(a) * r, [(1.9, 0), (1.8, 1.6), (1, 2.6)], k.farbe(c, rough=.95), 12)
