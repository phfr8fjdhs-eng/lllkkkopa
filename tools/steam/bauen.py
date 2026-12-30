"""Builds one recorded place in 3D and renders it.
  node tools/steam/aufnahme.js factory 5 0 > /tmp/f5.json
  python3 tools/steam/bauen.py /tmp/f5.json /tmp/f5 [fein 4] [strahlen 48]     -> /tmp/f5.png, /tmp/f5.own.png
THREADS=2: so many cores; BLAU=1: also /tmp/f5.blau.jpg, the owner's colour put in and the land's ground behind it (to look at)."""
import sys, os, json, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kern
def male(rec, out, fein=4, spp=48, threads=0):
    kern.lade_teile(); k = kern.Kern(rec['w'], rec['h'], 1); f = k.baue(rec); k.bild(out, fein, spp, threads); return f
def schau(out, rgb=(48, 104, 220), grund=(142, 132, 92)):   # as src/06z_steam.js puts the layers together
    import numpy as np; from PIL import Image
    a = np.asarray(Image.open(out + '.png')).astype(float) / 255; c = a[..., :3]
    if os.path.exists(out + '.own.png'): o = np.asarray(Image.open(out + '.own.png')).astype(float) / 255; m = o[..., 3:]; c = c * (1 - m) + np.clip(o[..., :3] * np.array(rgb) / 255 * 1.35, 0, 1) * m
    g = np.array(grund) / 255; Image.fromarray(((c * a[..., 3:] + g * (1 - a[..., 3:])) * 255).astype('uint8')).save(out + '.blau.jpg', quality=90)
if __name__ == '__main__':
    a = sys.argv[1:]; t = time.time(); rec = json.load(open(a[0]))
    f = male(rec, a[1], float(a[2]) if len(a) > 2 else 4, int(a[3]) if len(a) > 3 else 48, int(os.environ.get('THREADS', 0)))
    if os.environ.get('BLAU'): schau(a[1])
    print('fertig', round(time.time() - t, 1), 's; noch ohne eigenes Teil:', f)
