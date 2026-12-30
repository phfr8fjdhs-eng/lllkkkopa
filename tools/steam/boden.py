"""The ground's textures of the Steam version (src/06z_steam_boden.js): nine materials, each 1024 x 1024 and seamless,
colour and height, worked out with noise only (no foreign pictures), and the sheet of the trees (baeume.py).
  python3 tools/steam/boden.py            -> app/spiel/paket/boden.js (pictures as data URLs: a page opened from the disk
                                             may not load a picture file into WebGL)
  python3 tools/steam/boden.py schau DIR  also DIR/<material>.jpg, lit, to look at
Layers: 0 grass, 1 steppe, 2 sand, 3 soil, 4 crowns of a wood from above, 5 rock, 6 scree, 7 snow, 8 ranges with valleys (height)."""
import sys, os, io, base64, json, pathlib, subprocess
import numpy as np
from PIL import Image
N = 1024; root = pathlib.Path(__file__).resolve().parent.parent.parent; rng = np.random.default_rng(7)
fy = np.fft.fftfreq(N)[:, None] * N; fx = np.fft.rfftfreq(N)[None, :] * N; F = np.hypot(fx, fy); F[0, 0] = 1
def norm(a, lo=.5, hi=99.5): p, q = np.percentile(a, (lo, hi)); return np.clip((a - p) / (q - p), 0, 1)
def rausch(lo, hi, p=1., sx=1., sy=1.):          # seamless noise: waves lo..hi per picture, falling with f^-p; sx, sy: stretched
    f = np.hypot(fx * sx, fy * sy); f[0, 0] = 1e9
    A = np.where((f >= lo) & (f <= hi), f ** -(p + 1), 0) * np.exp(-(f / hi) ** 4)
    return norm(np.fft.irfft2(A * np.exp(2j * np.pi * rng.random(A.shape)), (N, N)))
def weich(a, s): return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * F * s / N) ** 2), (N, N))
def grat(lo, hi, p=1.): return 1 - np.abs(rausch(lo, hi, p) * 2 - 1)
def zellen(n, jit=1., k=2):                      # seamless cells: distance to the nearest and the second point, number of the nearest
    g = int(np.sqrt(n)); c = (np.stack(np.meshgrid(np.arange(g), np.arange(g)), -1) + .5 + (rng.random((g, g, 2)) - .5) * jit) / g * N
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); cx = (xx * g / N).astype(int); cy = (yy * g / N).astype(int)
    d1 = np.full((N, N), 1e9, np.float32); d2 = d1.copy(); ident = np.zeros((N, N), int)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            ix, iy = (cx + dx) % g, (cy + dy) % g; p = c[iy, ix]; ex = np.abs(p[..., 0] - xx); ey = np.abs(p[..., 1] - yy); d = np.hypot(np.minimum(ex, N - ex), np.minimum(ey, N - ey))
            nah = d < d1; d2 = np.where(nah, d1, np.minimum(d2, d)); ident = np.where(nah, iy * g + ix, ident); d1 = np.where(nah, d, d1)
    return d1 * g / N, d2 * g / N, ident
def farbe(h, *st):                               # colour by value: (at, 0xrrggbb), ...
    c = np.array([[(q >> s & 255) for s in (16, 8, 0)] for _, q in st], float); x = [a for a, _ in st]
    return np.stack([np.interp(h, x, c[:, i]) for i in range(3)], -1)
def misch(a, b, k): return a + (b - a) * k[..., None]
def warp(a, u, v, s): yy, xx = np.mgrid[0:N, 0:N]; return a[(yy + (v - .5) * s).astype(int) % N, (xx + (u - .5) * s).astype(int) % N]
def halme(n, l, breite, winkel=None):            # seamless little strokes (blades of grass): height map
    from PIL import ImageDraw
    im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); X = rng.random((n, 2)) * N; W = rng.random(n) * 6.283 if winkel is None else winkel + rng.normal(0, .5, n); Ls = l * rng.uniform(.5, 1.3, n); H = np.sort(rng.integers(40, 255, n))
    for i in range(n):
        x, y = X[i]; ex, ey = np.cos(W[i]) * Ls[i], np.sin(W[i]) * Ls[i]
        for ox in (0, -N) if x + ex > N or x > N - l else (0, N) if x < l else (0,):
            for oy in (0, -N) if y + ey > N or y > N - l else (0, N) if y < l else (0,): d.line((x + ox, y + oy, x + ox + ex, y + oy + ey), fill=int(H[i]), width=breite)
    return np.asarray(im).astype(float) / 255
def fleck(n, r0, r1):                            # seamless soft tufts: height map
    a = np.zeros((N, N)); 
    for _ in range(n):
        x, y = rng.integers(0, N, 2); r = rng.uniform(r0, r1); R = int(r * 1.5) + 1; yy, xx = np.mgrid[-R:R + 1, -R:R + 1]; w = np.arctan2(yy, xx); q = np.hypot(xx, yy) / (r * (1 + .25 * np.sin(w * 3 + rng.random() * 6) + .15 * np.sin(w * 7 + rng.random() * 6))); v = np.clip(1 - q * q, 0, 1) ** .7 * rng.uniform(.6, 1); iy, ix = np.ix_((y + yy[:, 0]) % N, (x + xx[0]) % N); a[iy, ix] = np.maximum(a[iy, ix], v)
    return a
def gras():
    b = weich(halme(90000, 11, 1), .55); g = rausch(3, 40, .9); m = rausch(20, 200, .6); h = norm(b * .55 + g * .35 + m * .35)
    c = farbe(h, (0, 0x33431d), (.35, 0x4c6128), (.65, 0x657a35), (1, 0x8d9850)); c = misch(c, farbe(h, (0, 0x4d4a26), (.5, 0x7d7740), (1, 0xa79d62)), np.clip(rausch(3, 24, 1) * 2.4 - 1.35, 0, 1) * .75)
    return c, h
def steppe():
    e = rausch(2, 30, 1); f = rausch(30, 420, .35); t = fleck(900, 4, 15) * rausch(100, 500, .1) ** .4; b = weich(halme(26000, 9, 1), .5) * np.clip(rausch(3, 30, .8) * 2.2 - .8, 0, 1)
    h = norm(e * .35 + f * .22 + t * .55 + b * .3); c = farbe(norm(e * .6 + f * .4), (0, 0x7c6b41), (.5, 0x9c8953), (1, 0xb8a56c)); c = misch(c, farbe(b, (0, 0x7d7a40), (1, 0xb5a968)), np.clip(b * 1.4, 0, 1) * .7); c = misch(c, farbe(rausch(60, 400, .2), (0, 0x3f4a20), (1, 0x7d8342)), np.clip(t * 1.7 - .25, 0, 1)); return c, h
def sand():
    u, v = rausch(2, 9, 1), rausch(2, 9, 1); yy, xx = np.mgrid[0:N, 0:N] / N; w = (np.sin(2 * np.pi * (xx * 22 + yy * 31 + u * 2.2 + v * 1.4)) * .5 + .5) ** 1.4 * np.clip(rausch(2, 8, 1) * 1.8 - .45, 0, 1); k = rausch(100, 500, .05); g = rausch(2, 40, 1.1); s = fleck(500, 1.2, 3.4)
    h = norm(w * .3 + g * .4 + k * .16 + s * .5); c = farbe(norm(g * .6 + w * .22 + k * .25), (0, 0xa98d5a), (.5, 0xc6aa72), (1, 0xdcc48d)); return misch(c, farbe(k, (0, 0x6f5f42), (1, 0xa28c64)), np.clip(s * 1.5, 0, .8)), h
def erde():
    g = rausch(3, 60, .9); k = rausch(60, 500, .25); s = fleck(1500, 1.5, 5); h = norm(g * .35 + k * .35 + s * .35); return farbe(h, (0, 0x4a3824), (.5, 0x735939), (1, 0x9a7d54)), h
def fels():
    u, v = rausch(2, 30, 1), rausch(2, 30, 1); a = warp(grat(3, 50, .7), u, v, 70) ** 1.5; b = warp(grat(10, 160, .55), v, u, 50) ** 1.7; c0 = grat(40, 420, .4) ** 1.5; st = warp(rausch(3, 260, .5, 1, 4), u, v, 60)
    h = norm(a * .5 + b * .42 + c0 * .24 + st * .3); c = farbe(norm(h * .7 + st * .3 + rausch(50, 500, .3) * .2), (0, 0x46423c), (.4, 0x6f685d), (.7, 0x8e8677), (1, 0xb5ac99)); return misch(c, farbe(st, (0, 0x6d5a44), (1, 0x9c8a70)), np.clip(rausch(2, 12, 1) * 2 - .9, 0, 1) * .5), h
def gebirge():                                   # ranges with valleys: ridges worn by running water (many drops at once), seamless
    n = 512; global N, F, fx, fy; alt = (N, F, fx, fy); N = n; fy = np.fft.fftfreq(n)[:, None] * n; fx = np.fft.rfftfreq(n)[None, :] * n; F = np.hypot(fx, fy); F[0, 0] = 1
    u, v = rausch(2, 12, 1), rausch(2, 12, 1); H = (rausch(2, 200, 1.05) * .9 + warp(grat(3, 40, 1), v, u, 40) ** 1.5 * .55) * 95
    for it in range(110):
        m = 30000; x = rng.random(m) * n; y = rng.random(m) * n; sed = np.zeros(m); dx = np.zeros(m); dy = np.zeros(m); sp = np.ones(m); w = np.ones(m); H = weich(H, .28); gxx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2; gyy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2; D = np.zeros((n, n))
        for t in range(46):
            ix = x.astype(int) % n; iy = y.astype(int) % n; gx, gy = gxx[iy, ix], gyy[iy, ix]; dx = dx * .55 - gx * .45; dy = dy * .55 - gy * .45; l = np.hypot(dx, dy) + 1e-6; dx /= l; dy /= l; h0 = H[iy, ix]; x2 = (x + dx) % n; y2 = (y + dy) % n; dh = H[y2.astype(int) % n, x2.astype(int) % n] - h0
            cap = np.maximum(-dh, .015) * sp * w * 3.2; ero = np.where(dh > 0, 0, np.minimum((cap - sed) * .16, -dh * .5)); ero = np.where(sed > cap, (cap - sed) * .05, np.maximum(ero, 0)); ero = np.where(dh > 0, -np.minimum(sed, dh), ero); np.add.at(D, (iy, ix), -ero); sed += ero; sp = np.sqrt(np.maximum(sp * sp * .9 - dh * .8, .05)); w *= .975; x, y = x2, y2
        H = H + np.clip(D, -2.4, .7) * .6
    H = norm(weich(H, .5), 0, 100); N, F, fx, fy = alt; K = np.zeros((N, N // 2 + 1), complex); f = np.fft.rfft2(H) * 4; K[:n // 2, :n // 2] = f[:n // 2, :n // 2]; K[-n // 2 + 1:, :n // 2] = f[-n // 2 + 1:, :n // 2]; h = norm(np.fft.irfft2(K, (N, N)), .02, 99.98)
    return farbe(h, (0, 0x5c5b46), (.5, 0x857d6b), (1, 0xb0a998)), h
def geroell():
    d1, d2, i = zellen(2600, 1); r = np.clip((d2 - d1) * 2.4, 0, 1) ** .6; ton = rng.random(4000)[i]; e1, e2, j = zellen(14000, 1); r2 = np.clip((e2 - e1) * 2.2, 0, 1) ** .6; t2 = rng.random(20000)[j]; gross = np.clip(ton * 3 - 1.1, 0, 1); h = norm(r * gross * (.6 + .4 * ton) + r2 * .45 * (.4 + .6 * t2) + rausch(3, 30, 1) * .3)
    c = farbe(np.where(r * gross > r2 * .45, ton, t2), (0, 0x6b655a), (.5, 0x8f8776), (1, 0xb0a791)) * (.42 + .62 * h[..., None] ** .7); return c, h
def schnee():
    g = rausch(2, 26, 1.2); w = rausch(4, 90, .8, 1, 3.2); k = rausch(100, 500, .1); h = norm(g * .55 + w * .5 + k * .08); return farbe(norm(h + k * .1), (0, 0xc3d0de), (.5, 0xe2e9f0), (1, 0xf8fafb)), h
def krone(tree):                                 # a wood from above: the rendered trees set close, with their shadows
    t = Image.open(tree).convert('RGBA'); c = np.zeros((N, N, 3)); c[:] = (30, 40, 18); h = np.zeros((N, N)); g = 32; P = [((x + .5 + rng.uniform(-.42, .42)) / g * N, (y + .5 + rng.uniform(-.42, .42)) / g * N) for y in range(g) for x in range(g)]
    P.sort(key=lambda p: p[1] + p[0] * .6)
    for x, y in P:
        d = int(rng.uniform(46, 74)); q = int(rng.integers(0, 8)); r = int(rng.choice([0, 0, 0, 1, 4])); s = np.asarray(t.crop((q * 128, r * 128, q * 128 + 128, r * 128 + 128)).resize((d, d), Image.LANCZOS)).astype(float); al = s[..., 3:] / 255
        for off, sh in ((9, True), (0, False)):
            iy, ix = np.ix_(np.arange(int(y - d / 2) + off, int(y - d / 2) + off + d) % N, np.arange(int(x - d / 2) + off, int(x - d / 2) + off + d) % N)
            if sh: c[iy, ix] = c[iy, ix] * (1 - .62 * al)
            else:
                gg = rng.uniform(.85, 1.15); c[iy, ix] = c[iy, ix] * (1 - al) + s[..., :3] * gg * al; yy, xx = np.mgrid[0:d, 0:d] / d * 2 - 1; kup = np.clip(1 - xx * xx - yy * yy, 0, 1) ** .5; h[iy, ix] = np.maximum(h[iy, ix] * (1 - .6 * al[..., 0]), kup * al[..., 0] * (d / 74))
    l = c.mean(-1); return c, norm(h * .8 + norm(l) * .3)
MAT = [('gras', gras), ('steppe', steppe), ('sand', sand), ('erde', erde), ('krone', None), ('fels', fels), ('geroell', geroell), ('schnee', schnee), ('gebirge', gebirge)]
def url(im, fmt='WEBP', **o): b = io.BytesIO(); im.save(b, fmt, **o); return 'data:image/%s;base64,' % fmt.lower() + base64.b64encode(b.getvalue()).decode()
def main():
    out = root / 'app/spiel/paket'; tmp = out / '_tmp'; tmp.mkdir(parents=True, exist_ok=True); tree = tmp / 'baeume.png'
    if not tree.exists(): subprocess.run([sys.executable, str(root / 'tools/steam/baeume.py'), str(tree)], check=True)
    S = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None; D = {'n': N, 'mat': []}
    nur = os.environ.get('NUR')
    for name, f in MAT:
        if nur and name not in nur: continue
        c, h = krone(tree) if f is None else f(); c = np.clip(c, 0, 255)
        D['mat'].append([url(Image.fromarray(c.astype(np.uint8)), quality=88, method=6), url(Image.fromarray((h * 255).astype(np.uint8)).convert('RGB'), quality=86, method=6), [round(float(v), 2) for v in c.mean((0, 1))]]); print(name, len(D['mat'][-1][0]) // 1024, len(D['mat'][-1][1]) // 1024, 'KB', D['mat'][-1][2], flush=True)
        if name == 'gebirge': D['mat'].pop(); st = 11; D['berg'] = [url(Image.fromarray(np.clip(127.5 + 127 * st * g / np.sqrt(1 + (st * g) ** 2 + (st * k) ** 2), 0, 255).astype(np.uint8)).convert('RGB'), quality=92, method=6) for g, k in ((np.roll(h, 1, 1) - np.roll(h, -1, 1), np.roll(h, 1, 0) - np.roll(h, -1, 0)), (np.roll(h, 1, 0) - np.roll(h, -1, 0), np.roll(h, 1, 1) - np.roll(h, -1, 1)))] + [url(Image.fromarray((h * 255).astype(np.uint8)).convert('RGB'), quality=90, method=6)]
        if S:
            S.mkdir(parents=True, exist_ok=True); gx = np.roll(h, 1, 1) - np.roll(h, -1, 1); gy = np.roll(h, 1, 0) - np.roll(h, -1, 0); st = 9 if name == 'gebirge' else 3; n = np.dstack([gx * st, gy * st, np.ones_like(h)]); n /= np.linalg.norm(n, axis=-1, keepdims=True); l = np.array([-1, -1, 1.35]); l = l / np.linalg.norm(l); li = np.clip(n @ l, 0, 2) / l[2]
            Image.fromarray(np.clip(c * (.35 + .65 * li[..., None]), 0, 255).astype(np.uint8)).save(S / (name + '.jpg'), quality=88)
    if nur: return
    D['baum'] = url(Image.open(tree), quality=90, method=6, alpha_quality=95); (out / 'boden.js').write_text('globalThis.STEAM_BODEN=' + json.dumps(D) + ';\n'); print('boden.js', (out / 'boden.js').stat().st_size // 1024, 'KB')
if __name__ == '__main__': main()
