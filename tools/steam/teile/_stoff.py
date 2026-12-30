"""Real surfaces for the flat colours of the painter: which stuff a colour stands for, weathered metal with streaks down
the slope, and prototypes (a thing built once, set as often as you like)."""
import math, colorsys, bpy
from mathutils import Matrix
from kern import OWN, lin
# the painter's colours (O.K in src/06n_oben.js) and what they are in daylight
ECHT = {0xc9c9c6: 0x7f7c72, 0xb4bab7: 0x767369, 0x9fa4a6: 0x6b6a64, 0x4c4c5a: 0x3a3b3f, 0x6e6e7c: 0x4d4e52, 0xf4f3ec: 0xcfcec6, 0xecbb3c: 0xd09a1c, 0xd84a34: 0xa83222, 0x2b2c38: 0x1d1f23,
        0x94a0b2: 0x8e979c, 0x67748a: 0x647078, 0xc2cad4: 0xa5adb2, 0x7f8d4a: 0x59633a, 0x5b6838: 0x434d2c, 0x9dab63: 0x757e4c, 0xa4d8e6: 0x3b5f70, 0x4f86a6: 0x24424f, 0x3a4157: 0x262b36,
        0xd6532f: 0x9c4630, 0xe06a38: 0xb8552a, 0x84483a: 0x6b3e33, 0x56627e: 0x44505f, 0x4aa58c: 0x3b7f70, 0x9b6a42: 0x7a5637, 0x74492f: 0x5a3b27, 0xf2ead6: 0xc9bfa6, 0xb7a47a: 0x78674a, 0xc0bcae: 0x6f6b60, 0xb8452f: 0x9a3a28,
        0x6ba04a: 0x5a6b32, 0x4b5164: 0x3d434c, 0xf2f3f2: 0xd0d2cf, 0xf4f5f4: 0xd0d2cf, 0xe9ecf0: 0xb9bdbe, 0x8a7a66: 0x74675a}
def echt(c):
    """The colour of the painter as it looks outdoors: known ones by the table, others a little darker and less gaudy."""
    if c is None or c >= OWN: return c
    c = int(c)
    if c in ECHT: return ECHT[c]
    r, g, b = [(c >> s & 255) / 255 for s in (16, 8, 0)]; h, s, v = colorsys.rgb_to_hsv(r, g, b)
    if .2 < h < .45 and s > .2: h = h * .72 + .22 * .28; v *= .66; s = min(.62, s * .9)     # greens: grass and paint of the army
    else: v *= .84 if v > .5 else .92; s *= .88
    return sum(round(q * 255) << z for q, z in zip(colorsys.hsv_to_rgb(h, s, v), (16, 8, 0)))
def hell(c, t):                    # lighter or darker by t
    from kern import tone
    return tone(c, t)
def blech(k, c, achse='y', rost=.4, rough=.45, metal=.35, name='blech'):
    """Painted sheet metal: streaks of rust and dirt along an axis of the part's own frame, faded patches."""
    own = c >= OWN; key = (name + achse, c, rost, rough)
    if key in k.mats: return k.mats[key]
    if own: q = (c - OWN - 128) / 128; g = max(.12, min(.95, .56 + q * .4)); base = [g, g, g, 1]
    else: base = lin(c)
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    geo = n.new('ShaderNodeNewGeometry'); tc = n.new('ShaderNodeTexCoord'); inf = n.new('ShaderNodeObjectInfo')
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.5, .09, .09) if achse == 'y' else (.09, 1.5, .09); l.new(tc.outputs['Object'], mp.inputs[0])
    ad = n.new('ShaderNodeVectorMath'); ad.operation = 'ADD'; l.new(mp.outputs[0], ad.inputs[0]); l.new(inf.outputs['Random'], ad.inputs[1])
    def noise(vec, sc, det, ro):
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = ro; l.new(vec, t.inputs['Vector']); return t.outputs[0]
    def ramp(src, a, z, lo=0, hi=1):
        r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value = a; r.inputs[2].default_value = z; r.inputs[3].default_value = lo; r.inputs[4].default_value = hi; l.new(src, r.inputs[0]); return r.outputs[0]
    def mix(f, a, z, art='MIX'):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = art; l.new(f, x.inputs[0])
        for i, v in ((6, a), (7, z)):
            if hasattr(v, 'node'): l.new(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[2]
    def mal(a, z):
        x = n.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; l.new(a, x.inputs[0]); l.new(z, x.inputs[1]) if hasattr(z, 'node') else setattr(x.inputs[1], 'default_value', z); return x.outputs[0]
    dark = [v * .74 for v in base[:3]] + [1]; light = [min(1, v * 1.2 + .01) for v in base[:3]] + [1]
    a = mix(ramp(noise(geo.outputs['Position'], .13, 5, .6), .32, .68), dark, light)
    st = noise(ad.outputs[0], 1, 4, .65)
    a = mix(ramp(st, .5, .78, 0, .5), a, [v * .5 for v in base[:3]] + [1])                       # streaks of dirt
    if rost: a = mix(mal(ramp(noise(geo.outputs['Position'], .2, 8, .7), .5, .68, 0, rost), ramp(st, .42, .62)), a, lin(0x6e4326) if not own else [v * .3 for v in base[:3]] + [1])
    l.new(a, b.inputs['Base Color']); b.inputs['Metallic'].default_value = metal; l.new(ramp(st, .3, .7, rough - .08, rough + .2), b.inputs['Roughness'])
    if own: k.aov(m, 'own', 1)
    k.mats[key] = m; return m
def glas(k):
    return k.mat('glas', 0x1f3844, rough=.09, metal=.55, var=.25, scale=.4, dirt=0x55605e, dirtk=.35)
def licht(k): return k.mat('oberlicht', 0x9fb6b4, rough=.25, metal=.1, var=.15, scale=.6, dirt=0x6c7468, dirtk=.4)
def stahl(k): return k.mat('stahl', 0x8c9398, rough=.42, metal=.6, var=.14, scale=.5, dirt=0x6b4a32, dirtk=.35)
def dunkel(k): return k.mat('dunkel', 0x1b1d20, rough=.6, metal=.2, var=.2)
def gelb(k): return k.mat('gelb', 0xcf9816, rough=.55, var=.12, dirtk=.35)
def hellgrau(k): return k.mat('hellgrau', 0xb4b7b3, rough=.6, metal=.1, var=.1, dirtk=.4)
def rostig(k): return k.mat('rostig', 0x74462c, rough=.85, metal=.2, var=.3, scale=.7)
def beton(k, c=0x8f8d85, name='betonteil'): return k.mat(name, c, rough=.92, var=.14, scale=.22, dirt=0x4b473d, dirtk=.55, bump=.25, bscale=1.6)
def holz(k, c=0x7a5637): return k.mat('holz', c, rough=.9, var=.3, scale=1.1, dirtk=.4, bump=.3)
def plane(k, c): return k.mat('plane', c, rough=.95, var=.22, scale=.35, dirt=0x5d5138, dirtk=.45, bump=.5, bscale=.9)   # cloth
def lack(k, c, rough=.5): return k.mat('lack', c, rough=rough, metal=.12, var=.12, scale=.4, dirtk=.35)
def feldgrau(k, c): return k.mat('armee', c, rough=.78, metal=.05, var=.2, scale=.45, dirt=0x6d5f43, dirtk=.5)
def stoff(k, c, z=1):              # a body of a colour that says nothing more
    e = echt(c)
    if c >= OWN: return blech(k, c, rost=.25)
    if c in (0xa4d8e6, 0x4f86a6): return glas(k)
    if c in (0x3a4157, 0x2b2c38): return dunkel(k)
    r, g, b = e >> 16, e >> 8 & 255, e & 255; sat = max(r, g, b) - min(r, g, b)
    if sat < 26 and max(r, g, b) > 100 and abs(r - b) < 24: return beton(k, e, 'grau')
    if g >= r and g > b * 1.15: return feldgrau(k, e)
    return lack(k, e)
def vorlage(k, key, x, y, fn, ang=0, s=1, z=0):
    """Builds fn() once at the origin and sets copies of it (same meshes): cheap for what stands there often."""
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Scale(s, 4)
    if key not in k.protos:
        old = k.M; k.M = Matrix(); vor = set(k.col.objects)
        try: fn()
        finally: k.M = old
        neu = [o for o in k.col.objects if o not in vor]; k.protos[key] = [(o, o.matrix_world.copy()) for o in neu]
        for o, m in k.protos[key]: o.matrix_world = k.M @ M @ m
        return
    for o, m in k.protos[key]:
        q = o.copy(); k.col.objects.link(q); q.matrix_world = k.M @ M @ m

def klarglas(k):                   # glass one looks through: greenhouses, domes
    if 'klarglas' in k.mats: return k.mats['klarglas']
    m = bpy.data.materials.new('klarglas'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; p.inputs['Base Color'].default_value = (.5, .66, .66, 1); p.inputs['Roughness'].default_value = .08; p.inputs['Metallic'].default_value = .3
    t = n.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.86, .95, .92, 1); x = n.new('ShaderNodeMixShader'); x.inputs[0].default_value = .34; l.new(t.outputs[0], x.inputs[1]); l.new(p.outputs[0], x.inputs[2]); l.new(x.outputs[0], n['Material Output'].inputs[0]); k.mats['klarglas'] = m; return m
