#!/usr/bin/env python3
"""The Earth's three map pictures (cover, crossing cost, height) a second time as raw bytes, packed
with zlib, for the page (13.12.2026, doku/erde.md «Rohdaten»): the page unpacks them with
DecompressionStream straight into one byte per field, without an <img>, a canvas and an RGBA copy of
each picture (on the iPhone some 200 MB less at the start). Same numbers as the PNG's gray channel.

Per picture the filter that packs smallest: 0 none, 1 minus the field to the left, 2 minus the field
above (as PNG's Sub and Up, for the whole picture). Writes build/erde.json in place (key "raw");
build.py then leaves the PNGs out of the page. Run after tools/build_world.py.
    python3 tools/erde_roh.py
"""
import base64, io, json, pathlib, zlib
import numpy as np
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
path = root / "build" / "erde.json"
e = json.loads(path.read_text())
raw = {}
for k in ("png", "mag", "hgt"):
    a = np.array(Image.open(io.BytesIO(base64.b64decode(e[k]))).convert("L"), dtype=np.uint8)
    best = None
    for f in (0, 1, 2):
        b = a.copy()
        if f == 1: b[:, 1:] = (a[:, 1:].astype(np.int16) - a[:, :-1]).astype(np.uint8)
        if f == 2: b[1:, :] = (a[1:, :].astype(np.int16) - a[:-1, :]).astype(np.uint8)
        z = zlib.compress(b.tobytes(), 9)
        if best is None or len(z) < len(best[1]): best = (f, z)
    raw[k] = [best[0], base64.b64encode(best[1]).decode()]
    print(k, a.shape, "Filter", best[0], len(best[1]), "Bytes (PNG", len(base64.b64decode(e[k])), ")")
e["raw"] = raw
path.write_text(json.dumps(e, ensure_ascii=False, separators=(",", ":")))
