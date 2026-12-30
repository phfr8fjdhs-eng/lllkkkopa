"""Bases: missile silos, launcher trucks, tanks, bunkers, ramparts, sandbags, nets, watch towers, fences, radars' towers."""
import math, random, numpy as np
from kern import teil, OWN, TEILE
from teile import _stoff as st
from teile.boden import boden, P4, kreis
from teile.industrie import gelaender, TAU, mast, lampe
OL = 0x59633a
def oliv(k, d=0): return st.feldgrau(k, st.hell(OL, d))
def segment(k, x, y, r0, r1, a0, a1, z, m, n=4):
    P = [(x + r1 * math.cos(a0 + (a1 - a0) * i / n), y + r1 * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)] + [(x + r0 * math.cos(a1 - (a1 - a0) * i / n), y + r0 * math.sin(a1 - (a1 - a0) * i / n)) for i in range(n + 1)]; k.flach(P, z, m)
@teil('silo')
def silo(k, x, y, r, o=0):           # the silo of an ICBM: apron, hazard ring, the lid of steel on its rails, what serves it
    b = boden(k); b.fuss(kreis(x, y, r * .6, 24), 2); b.flaeche(P4(x, y - r * .5, r * 1.4, r), 0x9fa4a6, 'beton', 5); b.saum(kreis(x, y, r + .6))
    q = round(r * 4) / 4
    def bau():
        c = st.beton(k, 0x8b8980, 'siloplatte'); g = k.mat('warngelb', 0xc7900f, rough=.8, var=.2, scale=.9, dirt=0x5b5446, dirtk=.75); d = k.mat('warnschwarz', 0x24262a, rough=.85, var=.3, scale=.9, dirt=0x7b776c, dirtk=.6); s = st.stahl(k); e = k.mat('deckel', 0x59636b, rough=.5, metal=.45, var=.18, scale=.4, dirt=0x5a3d28, dirtk=.55); e2 = k.mat('deckel2', 0x6f7a82, rough=.45, metal=.5, var=.15, scale=.4, dirt=0x5a3d28, dirtk=.5)
        k.dreh(0, 0, [(q, 0), (q, .4), (q - .25, .55), (q * .55, .6)], c, 64)
        for i in range(8): a = i * TAU / 8 + .2; k.rohr([(math.cos(a) * q * .86, math.sin(a) * q * .86, .58), (math.cos(a) * q * .98, math.sin(a) * q * .98, .5)], .06, st.dunkel(k))
        for i in range(24): segment(k, 0, 0, q * .66, q * .84, i * TAU / 24, (i + 1) * TAU / 24, .63, g if i % 2 else d)
        for r0 in (q * .65, q * .845): k.dreh(0, 0, [(r0 - .1, .6), (r0 - .1, .66), (r0 + .1, .66), (r0 + .1, .6)], k.mat('weissfarbe', 0xcfcec6, dirtk=.5), 64, False)
        for sy in (-1, 1): k.box(-q * .2, sy * q * .33 - .35, q * 1.5, .7, .55, .75, c, 0); k.box(-q * .2, sy * q * .33 - .14, q * 1.5, .28, .75, 1.1, s, 0); k.box(q * 1.26, sy * q * .33 - .5, .6, 1, .5, 1.8, st.gelb(k), .06)
        k.dreh(0, 0, [(q * .56, .5), (q * .56, 1), (q * .5, 1.05)], s, 56)
        n = 12; R_ = q * .5; P = [(R_ * math.cos(i * TAU / n + .1309 * 2), R_ * math.sin(i * TAU / n + .1309 * 2)) for i in range(n)]; k.prisma(P, .9, 2.7, e, .35); P2 = [(u * .8, v * .8) for u, v in P]; k.prisma(P2, 2.6, 3, e2, .12)
        for i in range(6): a = i * TAU / 6; k.bei(0, 0, a, lambda: k.box(R_ * .28, -.22, R_ * .46, .44, 2.9, 3.25, e, .05))
        for i in range(n): a = i * TAU / n + .1309; k.dreh(R_ * .88 * math.cos(a), R_ * .88 * math.sin(a), [(.24, 2.6), (.24, 2.95)], s, 8)
        k.dreh(0, 0, [(R_ * .27, 2.9), (R_ * .27, 3.3), (R_ * .22, 3.4)], s, 24); k.box(-1.1, -1.1, 2.2, 2.2, 3.3, 3.65, st.blech(k, OWN + 128, 'x', .1), .1)
        k.box(-q * 1.06, -1.6, 2.8, 3.2, 0, 2.3, st.hellgrau(k), .12); k.box(-q * 1.06 + .3, -1.1, 2.2, .9, 2.3, 2.42, st.dunkel(k), 0); k.dreh(-q * 1.06 + 1.4, .8, [(.45, 2.3), (.45, 2.7), (.3, 2.8)], s, 12); k.rohr([(-q * .86, 0, .75), (-q * .5, 0, .9)], .22, st.dunkel(k)); k.rohr([(-q * .86, 1, .72), (-q * .7, 1.8, .72), (-q * .48, 1.8, .8)], .14, st.gelb(k))
        for a in (.9, 2.3, 4, 5.4): k.dreh(math.cos(a) * q * .93, math.sin(a) * q * .93, [(.2, .5), (.2, 1.3), (.1, 1.4)], st.gelb(k), 8)
    st.vorlage(k, ('silo', q), x, y, bau)
def rad(k, x, y, r, b, z=None):       # a wheel, its axle along y
    z = z or r; k.rohr([(x, y - b / 2, z), (x, y + b / 2, z)], r, k.mat('reifen', 0x17181a, rough=.95, dirt=0x5c5340, dirtk=.4))
@teil('tel')
def tel(k, x, y, ang, s, up=None, col=None):   # the launcher truck: eight axles, the rocket on its back
    u = s / 24; e = st.hell(OL, 0) if col is None else st.echt(col); boden(k); 
    def bau():
        m, m2, d, g = st.feldgrau(k, e), st.feldgrau(k, st.hell(e, -.22)), st.dunkel(k), st.glas(k); w = k.mat('rakete', 0xb5b6ae, rough=.5, var=.08, dirtk=.3)
        for X in (-9.4, -6.9, -4.4, 2.2, 4.7, 7.2):
            for sy in (-1, 1): rad(k, X, sy * 2.7, 1.05, 1.1)
        k.box(-12, -2.3, 22.4, 4.6, 1.3, 2.4, m2, .15)
        for sy in (-1, 1): k.box(-12, sy * 2.6 - .8, 9, 1.6, 2.2, 2.75, m, .1); k.box(1, sy * 2.6 - .8, 7.4, 1.6, 2.2, 2.75, m, .1); k.box(-2.4, sy * 2.5 - .7, 3, 1.4, .8, 2.4, m2, .1)
        k.box(8.2, -2.7, 4, 2.3, 1.2, 4.2, m, .35); k.box(8.2, .4, 4, 2.3, 1.2, 4.2, m, .35)
        for v in (-2.4, .65): k.box(11.1, v, .8, 1.8, 3.1, 4.05, g, .08); k.box(8.7, v + .3, 1.5, 1.1, 4.15, 4.4, m2, .06)
        k.box(7, -2.3, 1.3, 4.6, 2, 3.7, m2, .1); [k.box(7.15, -2 + i * .55, 1, .22, 3.7, 3.8, d, 0) for i in range(8)]
        if up is None or up < .05:
            L = [(-11.2, 1.5), (-10.8, 1.7), (2.6, 1.7), (4.8, 1.25), (6.6, .55), (7.3, .08)]; n = 24; v = [(X, R * math.cos(i * TAU / n), 4.5 + R * math.sin(i * TAU / n)) for X, R in L for i in range(n)]; k.mesh('rakete', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(L) - 1) for i in range(n)], w, smooth=True)
            ro = st.lack(k, 0xa03020); 
            for X0, X1, R, mm in ((2.4, 2.9, 1.73, ro), (-7, -5.6, 1.74, st.blech(k, OWN + 128, 'y', .1)), (-1.5, -1.2, 1.73, d), (-10.9, -10.4, 1.76, d)): k.mesh('band', [(X, R * math.cos(i * TAU / n), 4.5 + R * math.sin(i * TAU / n)) for X in (X0, X1) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mm, smooth=True)
            for X in (-9.5, -3, 1.6): k.box(X, -2, .7, 4, 2.6, 4.3, m, .1); k.box(X + .1, -1.95, .5, .35, 4, 5.4, m2, .05); k.box(X + .1, 1.6, .5, .35, 4, 5.4, m2, .05)
        for sx in (-11, -.6):
            for sy in (-1, 1): k.box(sx - .3, sy * 3.2 - .5, .6, 1, .2, 2, d, .05)
    st.vorlage(k, ('tel', e, up), x, y, bau, ang, u); k.bei(x, y, ang, lambda: boden(k).fuss(P4(-12 * u, -3 * u, 24 * u, 6 * u), 4))
@teil('tankV')
def tank_v(k, x, y, ang, s, col=None, tur=None, gun=None):
    u = s / 16; e = OL if col is None or col == 0x7f8d4a else st.echt(col)
    def wanne():
        m, m2, d, t = st.feldgrau(k, e), st.feldgrau(k, st.hell(e, -.2)), st.dunkel(k), k.mat('kette', 0x35322e, rough=.75, metal=.5, var=.25, scale=1.4, dirt=0x6d5f43, dirtk=.8)
        for sy in (-1, 1):
            k.box(-7.2, sy * 3.55 - .85, 14.4, 1.7, .3, 2, t, .35); [k.box(-7.1 + i * .62, sy * 3.55 - .9, .3, 1.8, 1.98, 2.1, d, 0) for i in range(23)]
            k.box(-6.6, sy * 3.5 - .95, 12.2, 1.9, 2.2, 2.45, m, .08); [k.box(-6.2 + i * 2.4, sy * 3.5 - .7, 1.9, 1.35, 2.45, 2.75, m2, .06) for i in range(4 if sy > 0 else 3)]
        k.prisma([(-7, -2.7), (4.4, -2.7), (7.1, -1.9), (7.1, 1.9), (4.4, 2.7), (-7, 2.7)], .8, 2.6, m, .2); k.box(-6.7, -2.2, 2.9, 4.4, 2.6, 2.8, m2, .05); [k.box(-6.5 + i * .5, -2, .25, 4, 2.8, 2.9, d, 0) for i in range(6)]
        k.box(5, -1, 1, .9, 2.5, 2.8, d, .05); [k.box(6.5, v, .4, .5, 2.2, 2.7, st.hellgrau(k), .05) for v in (-1.8, 1.3)]; k.rohr([(-6.9, -1.5, 2.9), (-6.9, 1.5, 2.9)], .28, st.holz(k))
    def turm():
        m, m2, d = st.feldgrau(k, st.hell(e, .07)), st.feldgrau(k, st.hell(e, -.12)), st.dunkel(k); k.prisma([(3.2, -1.5), (1, -2.8), (-3.4, -2.5), (-3.9, 0), (-3.4, 2.5), (1, 2.8), (3.2, 1.5)], 2.5, 4.3, m, .35)
        k.box(-4.9, -2, 1.4, 4, 3, 4, m2, .1); [k.rohr([(-4.95, -1.8 + i * .9, 3.2), (-4.95, -1.8 + i * .9, 4.1)], .06, d) for i in range(5)]
        if gun is not False: k.rohr([(2.8, 0, 3.5), (10.8, 0, 3.6)], .3, m2); k.rohr([(6.4, 0, 3.55), (7.6, 0, 3.56)], .44, m2); k.rohr([(10.5, 0, 3.6), (11.3, 0, 3.6)], .4, d); k.box(2.6, -.8, 1.1, 1.6, 2.9, 4.1, m, .15)
        k.dreh(-.9, 1.1, [(.95, 4.2), (.95, 4.6), (.75, 4.75)], m2, 18); k.dreh(-1.1, -1.2, [(.75, 4.2), (.7, 4.5)], m2, 16); k.box(-1.5, -.1, .9, .9, 4.72, 4.86, st.blech(k, OWN + 128, 'x', .1), .04); k.rohr([(-.9, 1.1, 4.9), (.9, 1.1, 5)], .1, d); k.rohr([(-3, -2, 4.2), (-3.2, -2, 8)], .04, d)
        for sy in (-1, 1): [k.rohr([(1.2 - i * .4, sy * 2.7, 3.8), (1.7 - i * .4, sy * 3.3, 4.2)], .16, d) for i in range(3)]
    st.vorlage(k, ('wanne', e), x, y, wanne, ang, u); boden(k)
    if tur is not None: k.bei(x, y, ang, lambda: st.vorlage(k, ('turm', e, gun), -.5 * u, 0, turm, tur, u))
    k.bei(x, y, ang, lambda: boden(k).fuss(P4(-7 * u, -4.3 * u, 14 * u, 8.6 * u), 2))
@teil('launcher')
def launcher(k, x, y, ang, s, n, col=None):
    u = s / 20
    def bau():
        m, m2, d = oliv(k), oliv(k, -.2), st.dunkel(k); k.box(-9, -2.2, 18, 4.4, 1.2, 2.3, m2, .15); [rad(k, X, sy * 2.2, 1, .9) for X in (-7, -4.8, 6) for sy in (-1, 1)]
        for sd in (-1, 1): [k.rohr([(e, sd * 2, 1.6), (e + (-2 if e < 0 else 2), sd * 6, .4)], .35, m2) or k.dreh(e + (-2 if e < 0 else 2), sd * 6, [(.8, 0), (.8, .3)], d, 14) for e in (-6, 5)]
        k.dreh(0, 0, [(3, 2.2), (3, 2.9), (2.6, 3)], m2, 28); w = 1.75
        for i in range(n * 2): v = (i - n + .5) * w * 1.1; k.box(-6, v - w / 2, 12, w, 4.2, 6.2, oliv(k, .08), .12); [k.box(X, v - w / 2 - .05, .25, w + .1, 4.1, 6.32, m2, 0) for X in (-5, -2, 1, 4)]; k.box(5.4, v - w / 2 + .1, .75, w - .2, 4.3, 6.35, st.blech(k, OWN + (128 if i % 2 else 100), 'y', .1), .05)
        k.box(-8.8, -1.6, 2.4, 3.2, 2.3, 4.6, m, .15)
    st.vorlage(k, ('starter', n), x, y, bau, ang, u)
@teil('flatRadar')
def flat_radar(k, x, y, ang, s, col=None):
    u = s / 20
    def bau():
        m, m2, d = oliv(k), oliv(k, -.2), st.dunkel(k); k.box(-10, -2.5, 18, 5, 1.2, 2.4, m2, .15); [rad(k, X, sy * 2.4, 1, 1) for X in (-8, -5.5, 5) for sy in (-1, 1)]; k.box(-9.5, -2.3, 7, 4.6, 2.4, 5, m, .2); [k.box(-8.8 + i * .6, -1.6, .3, 3.2, 5, 5.15, d, 0) for i in range(5)]
        k.mesh('feld', [(1, -5, 8.6), (1, 5, 8.6), (4.4, 5, 3.2), (4.4, -5, 3.2), (0, -5, 8), (0, 5, 8), (3.2, 5, 2.8), (3.2, -5, 2.8)], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, bev=.15); k.mesh('platte', [(1.3, -4.4, 8.3), (1.3, 4.4, 8.3), (4.3, 4.4, 3.5), (4.3, -4.4, 3.5)], [(0, 1, 2, 3)], k.mat('radarfeld', 0x3a4348, rough=.5)); k.box(-.4, -4.6, .9, 9.2, 8.2, 8.9, st.blech(k, OWN + 128, 'x', .1), .1)
    st.vorlage(k, 'radarwagen', x, y, bau, ang, u)
@teil('missile')
def missile(k, x, y, ang, s):
    def bau():
        w, d = k.mat('rakete', 0xb5b6ae, rough=.5, var=.08, dirtk=.3), st.dunkel(k); L = [(-9.6, 1), (-9.4, 1.6), (5.4, 1.7), (8, 1), (10, .05)]; n = 20; v = [(X, R * math.cos(i * TAU / n), 3 + R * math.sin(i * TAU / n)) for X, R in L for i in range(n)]; k.mesh('rakete', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(4) for i in range(n)], w, smooth=True); k.dreh(0, 0, [(.01, 0)], d, 4) if 0 else None
        for sy in (-1, 1): k.prisma([(-9.4, sy * 1.4), (-6.6, sy * 1.4), (-8, sy * 3.4), (-9.6, sy * 3.4)], 2.85, 3.15, st.stahl(k), 0)
        k.mesh('flosse', [(-9.4, -.1, 4.4), (-6.8, -.1, 4.4), (-8.4, 0, 6.4), (-9.6, 0, 6.4)], [(0, 1, 2, 3)], st.stahl(k)); k.mesh('band', [(X, 1.73 * math.cos(i * TAU / n), 3 + 1.73 * math.sin(i * TAU / n)) for X in (-1, .8) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], st.blech(k, OWN + 128, 'y', .1), smooth=True)
        [k.box(X, -1.6, .7, 3.2, 0, 1.6, st.holz(k), .05) for X in (-6, 3)]
    st.vorlage(k, 'rakete', x, y, bau, ang, s / 20)
@teil('turret')
def turret(k, x, y, ang, q, n):
    def bau():
        m, d = k.mat('marine', 0x7b858c, rough=.55, metal=.2, var=.1, dirtk=.3), st.dunkel(k); k.prisma([(3.6, -1.6), (1.6, -3), (-3.4, -2.7), (-3.4, 2.7), (1.6, 3), (3.6, 1.6)], 2, 5.6, m, .5); [k.rohr([(3, (i - (n - 1) / 2) * 1.7, 4.4), (10, (i - (n - 1) / 2) * 1.7, 4.8)], .36, d) for i in range(n)]; k.dreh(-1.6, 1.2, [(.6, 5.5), (.6, 6)], m, 12)
    z = boden(k).unter(kreis(x, y, 2 * q, 12))[1]; st.vorlage(k, ('turret', n), x, y, bau, ang, q, max(0, z - 2 * q))
def sack(k):
    def bau():
        import bmesh, bpy
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True)
        for v in bm.verts: p = v.co; n = p.normalized() * .56; q = p.lerp(n, .55); v.co = (q.x * 1.9, q.y * 1.05, (q.z + .4) * .78)
        me = bpy.data.meshes.new('sack'); bm.to_mesh(me); bm.free(); me.materials.append(k.mat('sack', 0x91815a, rough=1, var=.3, scale=.9, dirt=0x5a4b34, dirtk=.6, bump=.6, bscale=4)); [setattr(p, 'use_smooth', True) for p in me.polygons]; k.setze(me)
    return bau
@teil('sandbags')
def sandbags(k, x, y, r, c=None):
    b = boden(k); q = round(r * 4) / 4; bau = sack(k)
    def ring():
        R = random.Random(5); n = round(TAU * q / 1.72)
        for lage, (dr, z) in enumerate(((.55, 0), (-.55, 0), (.05, .62), (0, 1.22))):
            for i in range(n):
                a = (i + lage * .5) * TAU / n
                if abs(((a - 1.571 + 3.14159) % TAU) - 3.14159) < .32: continue          # the way in
                st.vorlage(k, 'sack', (q + dr) * math.cos(a), (q + dr) * math.sin(a), bau, a + 1.571 + R.uniform(-.14, .14), R.uniform(.92, 1.06), z)
    # (a ring is set bag by bag: the bags share one mesh)
    k.bei(x, y, k.R.uniform(-.5, .5), ring); b.flaeche(kreis(x, y, r), 0x9d8a62, 'erde'); [b.fuss(kreis(x + r * math.cos(i * .4), y + r * math.sin(i * .4), 1.2, 8), 2) for i in range(16)]
def saecke(k, x, y):                 # a few bags at a place of a breastwork
    b = sack(k); R = k.R; b2 = boden(k); b2.fuss(kreis(x, y, 1.6, 8), 2)
    for dx, dy, z in ((-.9, -.55, 0), (.9, -.5, 0), (-.8, .6, 0), (.9, .6, 0), (0, 0, .62), (.1, -.1, 1.2)): st.vorlage(k, 'sack', x + dx, y + dy, b, R.uniform(-.25, .25), R.uniform(.92, 1.08), z)
@teil('fence')
def fence(k, x0, y0, x1, y1, gate=0):  # chain link on posts, wire on top, a gate in the lower side
    s = st.stahl(k); b = boden(k); gate = gate or 0; H = 2.6; import bpy
    if k.rec and k.rec['kind'] == 'silo': gelaende(k, x0, y0, x1, y1)
    if 'zaun' not in k.mats:
        m = bpy.data.materials.new('zaun'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; t = n.new('ShaderNodeBsdfTransparent'); x = n.new('ShaderNodeMixShader'); x.inputs[0].default_value = .3; l.new(t.outputs[0], x.inputs[1]); l.new(n['Principled BSDF'].outputs[0], x.inputs[2]); l.new(x.outputs[0], n['Material Output'].inputs[0]); k.mats['zaun'] = m
    def seite(a, c):
        l = math.dist(a, c)
        if l < 1: return
        n = max(1, round(l / 5)); ux, uy = (c[0] - a[0]) / l, (c[1] - a[1]) / l
        for i in range(n + 1): X, Y = a[0] + ux * l * i / n, a[1] + uy * l * i / n; st.vorlage(k, 'pfosten', X, Y, lambda: (k.box(-.16, -.16, .32, .32, 0, H, s, 0), k.box(-.35, -.35, .7, .7, 0, .15, st.beton(k), 0)))
        for z in (H, H * .5, .3): k.rohr([(*a, z), (*c, z)], .09, s)
        k.mesh('zaun', [(*a, 0), (*c, 0), (*c, H), (*a, H)], [(0, 1, 2, 3)], k.mats['zaun']); w = [(a[0] + ux * l * i / (n * 4) + (-uy) * .35 * (i % 2), a[1] + uy * l * i / (n * 4) + ux * .35 * (i % 2), H + .3) for i in range(n * 4 + 1)]; k.rohr(w, .05, s)
        b.flaeche([(a[0] - uy * .5, a[1] + ux * .5), (c[0] - uy * .5, c[1] + ux * .5), (c[0] + uy * .5, c[1] - ux * .5), (a[0] + uy * .5, a[1] - ux * .5)], 0xa99a70, 'erde')
    seite((x0, y0), (x1, y0)); seite((x0, y0), (x0, y1)); seite((x1, y0), (x1, y1))
    if gate:
        seite((x0, y1), (-gate, y1)); seite((gate, y1), (x1, y1))
        for sx in (-1, 1): k.box(sx * gate - .4, y1 - .4, .8, .8, 0, 3.4, st.beton(k), .08); k.rohr([(sx * gate, y1, 2.4), (sx * gate, y1 + gate * .9, 2.4)], .12, s); k.mesh('zaun', [(sx * gate, y1, 0), (sx * gate, y1 + gate * .9, 0), (sx * gate, y1 + gate * .9, 2.4), (sx * gate, y1, 2.4)], [(0, 1, 2, 3)], k.mats['zaun'])
        g = st.gelb(k); r = st.lack(k, 0xa83222); k.box(gate + 1.2, y1 - 4.4, 2.6, 2.6, 0, 3.2, st.hellgrau(k), .1); k.box(gate + 1, y1 - 4.6, 3, 3, 3.2, 3.5, st.blech(k, OWN + 128, 'x', .1), .08)
        [k.box(-gate + .8 + i * (2 * gate - 1.6) / 6, y1 - 2.4, (2 * gate - 1.6) / 6, .35, 1.3, 1.6, r if i % 2 else st.hellgrau(k), 0) for i in range(6)]
    else: seite((x0, y1), (x1, y1))
@teil('guard')
def guard(k, x, y, s=None):          # a watch tower: legs, platform, the owner's roof, a searchlight
    s = s or 7
    def bau():
        h = st.holz(k, 0x6b5136); m = st.stahl(k); q = s * .36; b = st.blech(k, OWN + 128, 'y', .2); H = 9.2
        for sx in (-1, 1):
            for sy in (-1, 1): k.rohr([(sx * q * 1.25, sy * q * 1.25, 0), (sx * q, sy * q, H)], .24, h); k.box(sx * q * 1.25 - .5, sy * q * 1.25 - .5, 1, 1, 0, .4, st.beton(k), .05)
        for a in range(4): k.bei(0, 0, a * 1.571, lambda: (k.rohr([(-q * 1.2, q * 1.2, 1), (q * 1.05, q * 1.05, 6)], .1, h), k.rohr([(q * 1.2, q * 1.2, 1), (-q * 1.05, q * 1.05, 6)], .1, h), k.box(-s * .5, s * .5 - .2, s, .2, 6.2, 7.5, h, .03)))
        k.box(-s * .5, -s * .5, s, s, 5.9, 6.2, h, .04); r = s * .58; T = H + r * .55
        k.mesh('dach', [(-r, -r, H), (r, -r, H), (r, r, H), (-r, r, H), (0, 0, T)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], b); [k.rohr([(sx * r, sy * r, H), (0, 0, T + .05)], .13, b) for sx in (-1, 1) for sy in (-1, 1)]
        for t in (.25, .5, .75): c = r * (1 - t); z = H + (T - H) * t + .04; k.rohr([(-c, -c, z), (c, -c, z), (c, c, z), (-c, c, z)], .06, b, True)
        k.dreh(0, 0, [(.3, T - .1), (.3, T + .4)], m, 10); k.rohr([(s * .5, s * .2, 7.6), (s * .5 + 1, s * .2, 7.8)], .5, st.hellgrau(k)); [k.box(q * 1.3 + .1, -.5, .12, 1, i * .75, i * .75 + .12, h, 0) for i in range(8)]
    st.vorlage(k, ('wachturm', s), x, y, bau); boden(k).fuss(P4(x - s * .4, y - s * .4, s * .8, s * .8), 9); boden(k).flaeche(kreis(x, y, s * .8), 0xa99a70, 'erde')
@teil('sock')
def sock(k, x, y):
    r, w = st.lack(k, 0xc4521f), st.hellgrau(k); k.rohr([(x, y, 0), (x, y, 7)], .16, st.stahl(k)); [k.dreh(x, y, [(.01, 0)], r, 4) if 0 else k.rohr([(x + .4 + i * 1.3, y + i * .15, 6.7 - i * .15), (x + .4 + (i + 1) * 1.3, y + (i + 1) * .15, 6.55 - i * .15)], .8 - i * .11, r if i % 2 == 0 else w) for i in range(5)]; boden(k).flaeche(kreis(x, y, 2.2), 0xc9c9c6, 'beton', 99)
def kiste(k, x, y, c):               # a crate; the owner's or the army's: a case with ribs
    z = 2.6; R = k.R; a = R.uniform(-.12, .12); boden(k).fuss(P4(x - 1.8, y - 1.8, 3.6, 3.6), z)
    def holzk():
        m, m2 = st.holz(k, 0x93703f), st.holz(k, 0x7a5a32); [k.box(-1.75 + i * .59, -1.75, .54, 3.5, .2, z - .15, m, 0) for i in range(6)]; [k.box(-1.8, v, 3.6, .4, z - .2, z, m2, .03) for v in (-1.8, 1.4)]; [k.box(v, -1.8, .4, 3.6, z - .2, z, m2, .03) for v in (-1.8, 1.4)]; k.bei(0, 0, .785, lambda: k.box(-2.1, -.2, 4.2, .4, z - .2, z - .02, m2, 0)); [k.box(v, -1.6, .4, 3.2, 0, .25, m2, 0) for v in (-1.5, 1.1)]
    def fall():
        m = st.blech(k, c, 'x', .2) if c >= OWN else oliv(k); k.box(-1.75, -1.75, 3.5, 3.5, 0, z, m, .12); [k.box(-1.82, v, 3.64, .25, .1, z + .1, m, .03) for v in (-1.2, -.12, .95)]; [k.box(sx * 1.3 - .25, -1.95, .5, .25, z - 1, z - .5, st.stahl(k), 0) for sx in (-1, 1)]
    st.vorlage(k, ('kiste', c if c >= OWN or c == 0x5b6838 else 0), x, y, fall if c >= OWN or c == 0x5b6838 else holzk, a)
def kabine(k, x, y, w, h, z):        # an army shelter on a trailer: ribs, its cooler, hatch, stairs
    m, m2, d = oliv(k), oliv(k, -.22), st.dunkel(k); boden(k).fuss(P4(x, y, w, h), z); k.box(x, y, w, h, .9, z, m, .15); k.box(x - .3, y + .4, w + .6, h - .8, .5, .95, m2, .05); n = max(3, round(w / 1.6)); [k.box(x + .3 + (w - .7) * i / n, y - .06, .16, h + .12, 1, z + .1, m2, 0) for i in range(n + 1)]
    [rad(k, x + w * u, y + v, .6, .7) for u in (.3, .45) for v in (.3, h - .3)]
    if w > 7: k.box(x + w - 2.9, y + h * .25, 2, h * .5, z + .05, z + .9, m2, .1); k.dreh(x + w - 1.9, y + h * .5, [(.75, z + .9), (.75, z + 1), (.1, z + .95)], d, 16); k.box(x + w * .3, y + h * .3, 1.4, 1.4, z + .05, z + .35, m2, .06)
    k.rohr([(x + w * .5, y + h, .2), (x + w * .5 + 1.5, y + h + 2, .12), (x + w * .4, y + h + 4, .12)], .1, d)
def draht(k, x, y, w, h, f):         # wire obstacles: crosses of steel, coils between them
    if f == 0x3a4157: X, Y = x + w / 2, y + h / 2; s = st.rostig(k); [k.rohr([(X - 1 * math.cos(a), Y - 1 * math.sin(a), 0), (X + 1 * math.cos(a), Y + 1 * math.sin(a), 1.6)], .13, s) for a in (.6, 2.2, 4.1)]; return True
    Y = y + h / 2; k.rohr([(x - .4 + i * .14, Y + .7 * math.cos(i * .9), .8 + .7 * math.sin(i * .9)) for i in range(31)], .05, st.stahl(k)); return True
def huegelmat(k): return k.mat('wallgras', 0x515c30, rough=1, var=.42, scale=.6, dirt=0x7a6844, dirtk=.95, bump=1, bscale=1.5)
def wallring(k):                     # the 23 heaps of a berm: one horseshoe of thrown-up earth
    P = k.rec['parts']; i = k.i; pts = []; me = P[i]
    while i < len(P) and P[i]['part'] == 'disc' and isinstance(P[i]['args'][3], dict) and '0x8fa957' in P[i]['args'][3].get('src', '') + ('0x8fa957' if '0xd8c08c' in P[i]['args'][3].get('src', '') else '') and len(pts) < 23: pts.append(P[i]['args'][:2]); i += 1
    for j in range(k.i + 1, i): k.ohne.add(j)
    R = k.R; m = huegelmat(k); v, f = [], []; n = len(pts); cs = [(-4.6, 0), (-3, 1.5), (-1.3, 2.9), (.2, 3.3), (1.6, 2.4), (3, 0)]; b = boden(k); cx = sum(p[0] for p in pts) / n; cy = sum(p[1] for p in pts) / n; Q = []
    for (x, y), (x2, y2) in zip(pts, pts[1:]): Q += [(x, y), ((x + x2) / 2, (y + y2) / 2)]
    Q.append(pts[-1]); n = len(Q); mitte = None; cx, cy = [(pts[0][q] + pts[-1][q]) / 2 for q in (0, 1)]; mx, my = pts[len(pts) // 2]; cx, cy = (cx + mx) / 2, (cy + my) / 2
    for i, (x, y) in enumerate(Q):
        l = math.hypot(x - cx, y - cy) or 1; ux, uy = (cx - x) / l, (cy - y) / l; e = min(1, .35 + min(i, n - 1 - i) / 4)
        v += [(x - ux * d * e * (w := R.uniform(.86, 1.16)), y - uy * d * e * w, h * e * R.uniform(.78, 1.18)) for d, h in cs]; b.fuss(kreis(x, y, 2.2, 8), 3)
        if i: o = 6 * i; f += [(o - 6 + j, o - 5 + j, o + 1 + j, o + j) for j in range(5)]
    f += [tuple(range(6)), tuple(range(6 * n - 6, 6 * n))]; k.mesh('wall', v, f, m, smooth=True)
def schanze(k, W):                   # a star fort: glacis, rampart with its walk of concrete, the court inside
    b = boden(k); g, c = huegelmat(k), st.beton(k, 0x85827a, 'wehr'); f = lambda q: [(x * q, y * q) for x, y in W]; n = len(W); b.flaeche([(x * 1.02, y * 1.02) for x, y in W], 0x5f7a3d, 'gras'); m = 6; R = k.R
    def fein(q, z, rau=0): P = f(q); return [(P[i][0] + (P[(i + 1) % n][0] - P[i][0]) * j / m, P[i][1] + (P[(i + 1) % n][1] - P[i][1]) * j / m, z + R.uniform(-rau, rau)) for i in range(n) for j in range(m)]
    def ringe(L, mat, sm):
        v = [p for r in L for p in r]; q = n * m; k.mesh('wall', v, [(a * q + i, a * q + (i + 1) % q, (a + 1) * q + (i + 1) % q, (a + 1) * q + i) for a in range(len(L) - 1) for i in range(q)], mat, smooth=sm)
    ringe([fein(1, 0), fein(.965, 2.6, .2), fein(.925, 4.8, .15), fein(.885, 5.6, .05)], g, True); ringe([fein(.89, 3), fein(.89, 6.7), fein(.868, 6.9), fein(.862, 6.9), fein(.858, 6), fein(.812, 6), fein(.806, 3)], c, False); ringe([fein(.815, 5.5, .05), fein(.78, 3.6, .2), fein(.735, 0)], g, True)
    b.flaeche(f(.76), 0xa08c62, 'erde'); P = f(.875)
    for i in range(n):                # embrasures and joints along the parapet
        (x0, y0), (x1, y1) = P[i], P[(i + 1) % n]; l = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0)
        for j in range(int(l / 4.5)): t = (j + .5) * 4.5 / l; k.bei(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, a, lambda: (k.box(-.5, -.6, 1, 1.2, 6.5, 7.02, st.dunkel(k), 0), k.box(-2.2, -.7, .12, 1.4, 6.3, 7, st.dunkel(k), 0)))
    # what stands in the court is entered later; the rampart itself:
    import PIL.Image as I, PIL.ImageDraw as D
    Q = b.pkt(W); im = I.fromarray(b.Z); d = D.Draw(im); d.polygon([(x * 2, y * 2) for x, y in Q], fill=5.); q = b.pkt(f(.745)); d.polygon([(x * 2, y * 2) for x, y in q], fill=0.); b.Z = np.array(im)
def tarnnetz(k, x, y, w, h):         # a net over something: hung over poles, leaves of cloth in it
    R = k.R; nx, ny = int(w / 1.1), int(h / 1.1); m = st.plane(k, 0x4b5530); H = lambda u, v: 3.4 + 1.7 * abs(math.sin(u * 3.1 * 2)) * abs(math.sin(v * 3.14)) - 2.8 * max(0, abs(u - .5) * 2 - .82) / .18 - 2.8 * max(0, abs(v - .5) * 2 - .78) / .22
    v = [(x + w * i / nx, y + h * j / ny, max(.1, H(i / nx, j / ny) + R.uniform(-.12, .12))) for i in range(nx + 1) for j in range(ny + 1)]; k.mesh('netz', v, [(i * (ny + 1) + j, i * (ny + 1) + j + 1, (i + 1) * (ny + 1) + j + 1, (i + 1) * (ny + 1) + j) for i in range(nx) for j in range(ny)], m, smooth=True)
    for far in (0x66713a, 0x3c4627, 0x7a7148):
        v, f = [], []
        for _ in range(int(w * h * .9)): u, t = R.random(), R.random(); X, Y, Z = x + w * u, y + h * t, max(.2, H(u, t)) + R.uniform(.1, .4); a, s = R.uniform(0, 6), R.uniform(.35, .75); o = len(v); v += [(X + s * math.cos(a + e), Y + s * math.sin(a + e), Z + R.uniform(-.15, .15)) for e in (0, 1.3, 3.1, 4.4)]; f.append((o, o + 1, o + 2, o + 3))
        k.mesh('laub', v, f, k.mat('netz%x' % far, far, rough=1, var=.3))
    for u in (0, .5, 1):
        for t in (0, 1): k.rohr([(x + w * u, y + h * t, .4), (x + w * (u + (u - .5) * .2), y + h * (t + (t - .5) * .25), .05)], .05, st.holz(k))
    boden(k).fuss(P4(x, y, w, h), 5)
def gitterturm(k, x, y, H):          # a square lattice tower
    s = st.stahl(k); r = st.lack(k, 0x8d3a28); n = 6; f = lambda i, t: (x + (1, 1, -1, -1)[i % 4] * (3.6 - 2 * t), y + (1, -1, -1, 1)[i % 4] * (3.6 - 2 * t), 2 + (H - 2) * t)
    for j in range(n):
        m = r if j % 2 else s
        for i in range(4): k.rohr([f(i, j / n), f(i, (j + 1) / n)], .22, m); k.rohr([f(i, j / n), f(i + 1, (j + 1) / n)], .11, m); k.rohr([f(i + 1, j / n), f(i, (j + 1) / n)], .11, m); k.rohr([f(i, (j + 1) / n), f(i + 1, (j + 1) / n)], .13, m)
    k.box(x - 2.4, y - 2.4, 4.8, 4.8, H - .2, H + .1, k.mat('laufsteg', 0x6a6d70, metal=.4, rough=.6), 0); g = st.gelb(k); k.rohr([(x - 2.4, y - 2.4, H + 1), (x + 2.4, y - 2.4, H + 1), (x + 2.4, y + 2.4, H + 1), (x - 2.4, y + 2.4, H + 1)], .08, g, True)
    for a in range(4): k.bei(x, y, a * 1.571 + .785, lambda: (k.box(2.2, -.7, .5, 1.4, H - 6, H - 1.5, st.hellgrau(k), .1), k.rohr([(1.6, 0, H - 4), (2.3, 0, H - 4)], .15, s)))
    boden(k).fuss(P4(x - 3, y - 3, 6, 6), H)
def kontrollturm(k, x, y):           # the control tower of an airfield: shaft, the glass room, its roof with aerials (the radar bar is drawn by the game)
    w, d, g, s = st.beton(k, 0xa8a69d, 'krone'), st.dunkel(k), st.glas(k), st.stahl(k); boden(k).fuss(kreis(x, y, 6, 20), 20); k.box(x - 6, y - 4.5, 12, 9, 0, 4, st.beton(k, 0x8d8b83, 'wandb'), .15); k.box(x - 5.6, y - 4.1, 11.2, 8.2, 4, 4.1, k.mat('dachpappe', 0x55575a), 0)
    k.dreh(x, y, [(3.6, 0), (3.2, 15), (6, 17.2), (6.6, 17.4), (6.6, 18)], w, 8, False); k.dreh(x, y, [(5.4, 18), (6.3, 20.6)], g, 8, False); [k.rohr([(x + 5.45 * math.cos(i * TAU / 8), y + 5.45 * math.sin(i * TAU / 8), 18), (x + 6.35 * math.cos(i * TAU / 8), y + 6.35 * math.sin(i * TAU / 8), 20.7)], .16, w) for i in range(8)]
    k.dreh(x, y, [(6.9, 20.6), (6.9, 21.3), (6.5, 21.5), (6.3, 21), (.01, 21.1)], w, 8); k.dreh(x, y, [(2.4, 21), (2.4, 22), (2, 22.3)], st.blech(k, OWN + 128, 'x', .1), 24); gelaender(k, x, y, 6.6, 18, s, 16, 1)
    for a, h in ((.8, 6), (2.4, 5), (4, 7)): k.rohr([(x + 5.2 * math.cos(a), y + 5.2 * math.sin(a), 21), (x + 5.2 * math.cos(a), y + 5.2 * math.sin(a), 21 + h)], .08, s)
    k.dreh(x + 4.6 * math.cos(5.4), y + 4.6 * math.sin(5.4), [(.7, 21), (.7, 21.8), (.2, 22.4)], st.hellgrau(k), 14); [k.box(x + 3.8, y - 3 + i * 2.4, 1.6, 1.6, 4.1, 5.2, st.hellgrau(k), .08) for i in (0, 2)]
def startrampe(k, x, y):             # the pad of the great rockets: flame trench, the red tower with its arms, the rocket standing
    b = boden(k); b.flaeche(kreis(x, y, 19), 0x9fa4a6, 'beton', 7); b.flaeche(kreis(x, y, 17.4), 0x6e6e7c, 'asphalt'); from teile._grund import g_ring; g_ring(k, x, y, 15.4, 16.3, 0xecbb3c); c, s, r = st.beton(k), st.stahl(k), st.lack(k, 0xa84a26); d = st.dunkel(k); ru = k.mat('russ', 0x0b0a0a, rough=1, dirtk=0)
    for a in ((x - 8, y - 8, 16, 3.6), (x - 8, y + 4.4, 16, 3.6), (x - 8, y - 4.4, 3.2, 8.8), (x + 4.8, y - 4.4, 3.2, 8.8)): k.box(*a, 0, 2, c, .15)
    k.flach(P4(x - 4.8, y - 4.4, 9.6, 8.8), .3, ru); k.flach(P4(x - 17, y - 3, 9, 6), .12, k.mat('russspur', 0x2b2724, rough=1, dirtk=.3)); [k.box(x + sx * 3.4 - .5, y + sy * 3.4 - .5, 1, 1, .3, 2.6, s, .05) for sx in (-1, 1) for sy in (-1, 1)]; k.dreh(x, y, [(4.4, 2.1), (4.4, 2.7), (3.4, 2.7), (3.4, 2.1)], s, 40, False)
    w = k.mat('rakete', 0xb5b6ae, rough=.5, var=.08, dirtk=.3); k.dreh(x, y, [(3, 2.6), (3.4, 3.4), (3.4, 21), (2.6, 23), (2.6, 28), (1.7, 31), (.7, 33.4), (.05, 34)], w, 44); k.dreh(x, y, [(3.45, 12), (3.45, 14)], st.blech(k, OWN + 128, 'x', .1), 44, False); k.dreh(x, y, [(1.75, 31), (.75, 33.4), (.1, 34.1)], r, 32)
    for i in range(4): k.bei(x, y, i * 1.571 + .785, lambda: k.prisma([(3.2, -.25), (6, -.2), (6, .2), (3.2, .25)], 3, 7.5, d, .05))
    X = x + 11.5; f = lambda i, z: (X + (1, 1, -1, -1)[i % 4] * 2.3, y + (1, -1, -1, 1)[i % 4] * 2.3, z)
    for j in range(7):
        for i in range(4): k.rohr([f(i, j * 4.4), f(i, j * 4.4 + 4.4)], .26, r); k.rohr([f(i, j * 4.4), f(i + 1, j * 4.4 + 4.4)], .13, r); k.rohr([f(i, j * 4.4 + 4.4), f(i + 1, j * 4.4 + 4.4)], .17, r)
    k.box(X - 2.3, y - 2.3, 4.6, 4.6, 30.6, 31, k.mat('laufsteg', 0x6a6d70, metal=.4, rough=.6), 0); k.box(X - 1.2, y - 1.2, 2.4, 2.4, 31, 33, s, .1); k.rohr([(X, y, 33), (X, y, 38)], .16, r); [(k.box(x + 3.2, y - .7, 6.2, 1.4, z, z + .5, r, .05), k.rohr([(x + 3.3, y, z + 1), (X - 2, y, z + 2.2)], .1, s)) for z in (11, 20, 27)]
    b.fuss(kreis(x, y, 9, 24), 20); b.fuss(P4(X - 3, y - 3, 6, 6), 30); [lampe(k, x + 16.6 * math.cos(a), y + 16.6 * math.sin(a), 8, a + 3.14) for a in (1, 2.2, 3.9, 5.2)]
def schuesselturm(k, x, y, r):       # the round building under the turning dish (the dish is drawn by the game)
    c = st.beton(k, 0x99978d, 'krone'); s = st.stahl(k); b = boden(k); b.fuss(kreis(x, y, r + 2, 28), 10); k.dreh(x, y, [(r + 2.4, 0), (r + 2.4, 3.6), (r + 1.9, 4), (r, 4.1)], st.beton(k), 56, False); k.dreh(x, y, [(r, 3.8), (r, 9.6), (r - .5, 9.6), (r - .5, 8.9), (.01, 9)], c, 56, False)
    for i in range(20): a = i * TAU / 20; k.bei(x, y, a, lambda: (k.box(r - .1, -.35, .45, .7, 4, 9, c, .05), k.box(r + .5, -.5, .9, 1, 4, 4.5, s, .05) if i % 5 == 0 else None))
    k.dreh(x, y, [(r * .45, 9), (r * .4, 10), (r * .2, 10.2)], s, 32); gelaender(k, x, y, r - .25, 9.6, st.gelb(k), 28, .9); [k.box(x + math.cos(a) * r * .7 - .8, y + math.sin(a) * r * .7 - .6, 1.6, 1.2, 9, 10, st.hellgrau(k), .08) for a in (.7, 2.6, 4.4)]
def phased(k, P):                    # a building whose sloping face is a radar (Fylingdales): two round fields on it
    X = [p[0] for p in P]; Y = [p[1] for p in P]; y0, y1, x0, x1 = min(Y), max(Y), min(X), max(X); a = 20; c = st.beton(k, 0x8e8d86, 'wandb'); cx = (x0 + x1) / 2; H = 16; v = [(cx - a, y0, 0), (cx + a, y0, 0), (x1, y1, 0), (x0, y1, 0), (cx - a + 1, y0 + 1, H), (cx + a - 1, y0 + 1, H), (cx + a + 1.5, y0 + 6, H), (cx - a - 1.5, y0 + 6, H)]
    k.mesh('phased', v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], c, bev=.3); f = lambda u, t: (cx + u, y0 + 6 + (y1 - y0 - 6) * t, H * (1 - t) + .25); s, d = k.mat('radarfeld', 0x39424a, rough=.45, metal=.3, var=.15), st.stahl(k)
    for sx in (-10, 10):
        for r, m, e in ((6.4, d, 0), (5.9, s, .06)): k.mesh('feld', [(p[0], p[1], p[2] + e) for p in (f(sx + r * math.cos(i * TAU / 36), .5 + r / 14 * math.sin(i * TAU / 36)) for i in range(36))], [tuple(range(36))], m)
        for i in range(-4, 5): h = math.sqrt(1 - (i / 4.6) ** 2); k.rohr([(p[0], p[1], p[2] + .1) for p in (f(sx + i * 1.25, .5 - 5.6 / 14 * h), f(sx + i * 1.25, .5 + 5.6 / 14 * h))], .06, d); k.rohr([(p[0], p[1], p[2] + .1) for p in (f(sx - 5.6 * h, .5 + i * 1.25 / 14), f(sx + 5.6 * h, .5 + i * 1.25 / 14))], .06, d)
    k.box(cx - a + 2, y0 + 1.6, 2 * a - 4, 3.6, H, H + .5, k.mat('dachpappe', 0x55575a), .05); [k.box(cx + q - 1, y0 + 2.2, 2, 2.2, H + .4, H + 1.8, st.hellgrau(k), .1) for q in (-13, 7, 12)]; boden(k).fuss(P, H)
def lafette(k, x, y):                # the carriage of a flak gun: flat bed, outriggers, wheels, ammunition; its turret is drawn by the game
    def bau():
        m, m2, d = oliv(k), oliv(k, -.2), st.dunkel(k); [rad(k, X, sy * 4.6, 1.25, 1.3) for X in (-6, 0, 5.6) for sy in (-1, 1)]; k.box(-9, -3.9, 18, 7.8, 1.4, 2.8, m, .25); [k.box(-8.8, sy * 4.4 - .8, 15, 1.6, 2.5, 2.8, m2, .08) for sy in (-1, 1)]
        k.dreh(-1, 0, [(3.7, 2.8), (3.7, 3.1), (3.2, 3.2)], m2, 36); k.box(5.4, -3.3, 3.4, 6.6, 2, 4.6, m, .35); k.box(7.6, -2.8, .9, 5.6, 3.4, 4.5, st.glas(k), .1); k.box(5.8, -2.4, 1.3, 1.7, 4.6, 4.85, m2, .06); k.box(-8.6, -3.4, 2.9, 6.8, 2.8, 3.9, st.blech(k, OWN + 128, 'x', .2), .12); [k.box(-8.4 + i * .7, -3.2, .3, 6.4, 3.9, 4, d, 0) for i in range(4)]
        for sx in (-7.4, 3.6):
            for sy in (-1, 1): k.box(sx, sy * 5.8 - 1, .7, 2.2, .9, 1.4, m2, .05); k.dreh(sx + .35, sy * 6.9, [(.8, 0), (.8, .35), (.2, .4), (.2, 1.4)], d, 14)
    st.vorlage(k, 'lafette', x, y, bau); boden(k).fuss(P4(x - 9, y - 5, 18, 10), 3); R = k.R
    for i in range(3): st.vorlage(k, 'munition', x - 5 + i * 2.6, y + 8.8 + R.uniform(-.2, .2), lambda: (k.box(-1, -.6, 2, 1.2, 0, .9, oliv(k), .08), k.box(-1.05, -.15, 2.1, .3, .2, 1, oliv(k, -.2), 0)), R.uniform(-.15, .15))
@teil('leer')
def leer_(k, *a, **o): pass            # taken away
def gelaende(k, x0, y0, x1, y1):      # the ground of a missile base: trodden inside the fence, tracks from the road to every silo, its patrol's path
    b = boden(k); M = k.meta; b.getrampelt(P4(x0, y0, x1 - x0, y1 - y0), .42); r = M.get('r', 13); R = k.R; s = M.get('s', 0)
    b.pfad([(x0 + 4, y0 + 5), (x1 - 4, y0 + 5), (x1 - 4, y1 - 5), (x0 + 4, y1 - 5), (x0 + 4, y0 + 5)], 1.3, stark=.7)
    for i, (x, y) in enumerate(M.get('silos', [])):
        if s >= 2:                       # an asphalt spur from the road; no tree on it
            X = [sg * abs(q['args'][0][0]) for q in k.rec['parts'] if q['part'] == 'road' and len(q['args'][0]) == 4 and abs(q['args'][0][0]) == abs(q['args'][0][2]) > 9 and q['args'][0][0] == q['args'][0][2] for sg in (-1, 1)]
            if X: a = min(X, key=lambda q: abs(q - x)); P = [(a, 2), (a, y), (x + math.copysign(r * .8, a - x), y)]
            else: P = [(x, 2), (x, y + r * .8)]
            b.weg(P, 4.2, dash=False)
            for q in k.rec['parts']:
                if q['part'] == 'tree' and any(abs(q['args'][0] - (u0 + (u1 - u0) * t / 20)) < 5.5 and abs(q['args'][1] - (v0 + (v1 - v0) * t / 20)) < 5.5 for (u0, v0), (u1, v1) in zip(P, P[1:]) for t in range(21)): q['part'] = 'leer'
        else: b.pfad([(x, y + r - 2), (x + R.uniform(-2, 2), y1)], 4.4, stark=.95)
        b.getrampelt(kreis(x, y, r + 4), .95, 0x857c68)
def zelt_(k, x, y):
    from teile.dach import zelt
    zelt(k, x, y, 9, 6.5, 3.4, OL)
