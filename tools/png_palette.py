#!/usr/bin/env python3
# Stores screenshots of the pixel version as palette PNGs (Round 9, doku/pixel-auftrag.md).
# Lossless when a picture has at most 256 colours (pixel art usually has); otherwise the
# picture keeps its 256 most frequent colours exactly (the map's palette) and every rarer
# colour (text of the menus, blended fog edges) goes to the nearest of them, without dithering.
# Usage: python3 tools/png_palette.py <file-or-folder> ...
import os, sys
import numpy as np
from PIL import Image

def one(path):
    im = Image.open(path)
    if im.mode == 'P':
        return 0
    rgba = im.convert('RGBA')
    cols = rgba.getcolors(256)
    before = os.path.getsize(path)
    if cols is not None:
        pal = [c for _, c in cols]
        idx = {c: i for i, c in enumerate(pal)}
        out = Image.new('P', rgba.size)
        out.putdata([idx[p] for p in rgba.getdata()])
        flat = []
        for c in pal: flat += c[:3]
        out.putpalette(flat)
        alpha = bytes(c[3] for c in pal)
        if any(a < 255 for a in alpha):
            out.info['transparency'] = alpha
        out.save(path, optimize=True, transparency=alpha) if any(a < 255 for a in alpha) else out.save(path, optimize=True)
    else:
        rgb = np.asarray(rgba.convert('RGB')).reshape(-1, 3).astype(np.int32)
        key = (rgb[:, 0] << 16) | (rgb[:, 1] << 8) | rgb[:, 2]
        uniq, inv, cnt = np.unique(key, return_inverse=True, return_counts=True)
        top = uniq[np.argsort(-cnt, kind='stable')[:256]]
        pal = np.stack([(top >> 16) & 255, (top >> 8) & 255, top & 255], 1)
        ucol = np.stack([(uniq >> 16) & 255, (uniq >> 8) & 255, uniq & 255], 1)
        near = np.empty(len(uniq), np.uint8)
        for i0 in range(0, len(uniq), 4096):
            d = ((ucol[i0:i0 + 4096, None, :] - pal[None, :, :]) ** 2).sum(2)
            near[i0:i0 + 4096] = d.argmin(1)
        out = Image.fromarray(near[inv].reshape(rgba.size[1], rgba.size[0]), 'P')
        out.putpalette([int(v) for v in pal.reshape(-1)])
        out.save(path, optimize=True)
    return before - os.path.getsize(path)

saved = 0
for a in sys.argv[1:]:
    paths = [a] if os.path.isfile(a) else [os.path.join(r, f) for r, _, fs in os.walk(a) for f in fs if f.endswith('.png')]
    for p in paths:
        saved += one(p)
print('gespart: %.1f MB' % (saved / 1e6))
