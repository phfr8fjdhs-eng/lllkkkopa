"""Renders the pack of pictures of the Steam version into app/spiel/paket/. What is there and unchanged is skipped, so it
can be stopped and started again at any time; a picture is made again when its record or the parts it uses have changed.
  python3 tools/steam/alles.py                      everything
  python3 tools/steam/alles.py factory city/8       only names that begin so
  python3 tools/steam/alles.py einheiten [names]    everything that moves (einheiten.py), same skipping; names exact or with * at the end
  FEIN=2 STRAHLEN=16 JOBS=2 THREADS=2 ...           coarser, faster (a preview); --liste: only count
Then: python3 tools/build.py steam"""
import sys, os, json, time, hashlib, subprocess, pathlib, concurrent.futures as cf, re
D = pathlib.Path(__file__).resolve().parent; ROOT = D.parent.parent; OUT = ROOT / 'app' / 'spiel' / 'paket'
sys.path.insert(0, str(D))
FEIN, SPP, JOBS, THR = float(os.environ.get('FEIN', 4)), int(os.environ.get('STRAHLEN', 48)), int(os.environ.get('JOBS', 2)), os.environ.get('THREADS', '2')
def quellen():                        # the source of every part by its name: a changed part makes only its pictures again
    q = {'_': hashlib.md5((D / 'kern.py').read_bytes()).hexdigest()}
    for p in sorted((D / 'teile').glob('*.py')):
        t = p.read_text(); h = hashlib.md5(t.encode()).hexdigest()
        for m in re.finditer(r'@(?:kern\.)?teil\(([^)]*)\)', t):
            for n in re.findall(r"['\"](\w+)['\"]", m.group(1)): q[n] = h
        if p.stem.startswith('_') or '@teil(' not in t: q['_'] += h   # (streu.py has no part of its own)
    return q
def aufnehmen(b):
    r = subprocess.run(['node', str(D / 'aufnahme.js'), b['art'], str(b['s']), str(b['saat']), str(b['typ']), json.dumps(b['o'])], capture_output=True, text=True)
    if r.returncode: raise RuntimeError(b['name'] + ': ' + r.stderr[-300:])
    return json.loads(r.stdout)
def datei(name): return re.sub(r'[^a-z0-9]+', '-', name.lower())
def rendern(rec_datei, out):
    r = subprocess.run([sys.executable, str(D / 'bauen.py'), rec_datei, out, str(FEIN), str(SPP)], capture_output=True, text=True, env=dict(os.environ, THREADS=THR))
    if r.returncode or not os.path.exists(out + '.png'): raise RuntimeError(r.stdout[-300:] + r.stderr[-900:])
def eins(b, Q, alt):
    from PIL import Image
    rec = aufnehmen(b); teile = sorted({p['part'] for p in rec['parts']})
    h = hashlib.md5((json.dumps(rec, sort_keys=True) + str((FEIN, SPP)) + Q['_'] + ''.join(Q.get(t, '') for t in teile)).encode()).hexdigest(); f = datei(b['name'])
    if alt.get(b['name'], {}).get('h') == h and (OUT / (f + '.webp')).exists(): return b['name'], alt[b['name']], 0
    t0 = time.time(); tmp = OUT / '_tmp'; tmp.mkdir(parents=True, exist_ok=True); (tmp / (f + '.json')).write_text(json.dumps(rec)); o = str(tmp / f); rendern(o + '.json', o)
    Image.open(o + '.png').save(OUT / (f + '.webp'), quality=90, method=5); own = os.path.exists(o + '.own.png')
    if own: Image.open(o + '.own.png').save(OUT / (f + '.own.webp'), quality=88, method=5)
    for e in ('.png', '.own.png', '.json'):
        if os.path.exists(o + e): os.remove(o + e)
    return b['name'], dict(f=f, w=rec['w'], h=h, H=rec['h'], k=FEIN, own=own, meta=rec['meta']), time.time() - t0
def klein(alt):                       # every picture once more, 48 px wide, in paket.js itself: what is seen until the sharp one is loaded
    import base64, io; from PIL import Image
    c = OUT / 'klein.json'; K = json.loads(c.read_text()) if c.exists() else {}; E = {}
    for n, v in alt.items():
        f = OUT / (v['f'] + '.webp')
        if K.get(n, [0])[0] == v['h']: E[n] = K[n]
        elif f.exists():
            a = Image.open(f).convert('RGBA'); s = 48 / max(a.size); b = io.BytesIO(); a.resize((max(1, round(a.width * s)), max(1, round(a.height * s))), Image.LANCZOS).save(b, 'WEBP', quality=45, method=6); E[n] = [v['h'], base64.b64encode(b.getvalue()).decode()]
    c.write_text(json.dumps(E)); return {n: v[1] for n, v in sorted(E.items())}
def schreiben(alt):                   # paket.js: name -> file, size, meta (what moves where, src/06p_rework.js)
    B = {n: dict(f=v['f'], w=v['w'], h=v['H'], k=v['k'], own=v['own'], meta=v.get('meta')) for n, v in sorted(alt.items())}
    import bahn                       # railways, trains, trenches (their own folder and index)
    (OUT / 'stand.json').write_text(json.dumps(alt)); q = OUT / 'einheiten' / 'stand.json'; U = json.loads(q.read_text()) if q.exists() else {}
    U = {n: {a: b for a, b in v.items() if a != 'key'} for n, v in sorted(U.items())}
    (OUT / 'paket.js').write_text('globalThis.STEAM_PAKET = ' + json.dumps(dict(bilder=B, einheiten=U, bahn=bahn.index(), klein=klein(alt)), separators=(',', ':')) + ';\n')
def einheiten(a):                     # each in a process of its own; what looks the same as last time is not rendered again
    p = OUT / 'einheiten' / 'stand.json'; p.parent.mkdir(parents=True, exist_ok=True); bad = 0; t0 = time.time()
    r = subprocess.run([sys.executable, str(D / 'einheiten.py'), 'namen'], capture_output=True, text=True); N = r.stdout.split('NAMEN ')[-1].split() if 'NAMEN' in r.stdout else sys.exit(r.stderr[-900:]); W = dict(n.split('=') for n in N if '=' in n); N = [n for n in N if '=' not in n]
    N = [n for n in N if not a or any(n == x or x.endswith('*') and n.startswith(x[:-1]) for x in a)]; print(len(N), 'Einheiten')
    if '--liste' in sys.argv: return 0
    def eins_(n):
        r = subprocess.run([sys.executable, str(D / 'einheiten.py'), 'packen', n], capture_output=True, text=True, env=dict(os.environ, THREADS=THR)); m = re.search(r'^EINHEIT (.*)$', r.stdout, re.M)
        if not m: raise RuntimeError(n + ': ' + r.stdout[-300:] + r.stderr[-900:])
        return n, json.loads(m.group(1))
    with cf.ThreadPoolExecutor(int(os.environ.get('JOBS', 1))) as ex:
        for i, j in enumerate(cf.as_completed([ex.submit(eins_, n) for n in N])):
            try: n, v = j.result()
            except Exception as e: bad += 1; print('FEHLER', e, flush=True); continue
            if v:
                alt = json.loads(p.read_text()) if p.exists() else {}; alt[n] = v; p.write_text(json.dumps(alt)); print(f'{i + 1}/{len(N)} {n}, gesamt {time.time() - t0:.0f} s', flush=True)
    alt = json.loads(p.read_text()) if p.exists() else {}; alt.update({n: alt[w] for n, w in W.items() if w in alt}); p.write_text(json.dumps(alt))
    q = OUT / 'stand.json'; schreiben(json.loads(q.read_text()) if q.exists() else {}); print('fertig,', bad, 'Fehler,', round(sum(f.stat().st_size for f in p.parent.glob('*.webp')) / 1e6, 1), 'MB'); return bad
if __name__ == '__main__':
    import liste
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; OUT.mkdir(parents=True, exist_ok=True)
    if a and a[0] == 'einheiten': sys.exit(bool(einheiten(a[1:])))
    L = [b for b in liste.bilder() if not a or any(b['name'].startswith(x) for x in a)]; print(len(L), 'Bilder')
    if '--liste' in sys.argv: sys.exit()
    p = OUT / 'stand.json'; alt = json.loads(p.read_text()) if p.exists() else {}; Q = quellen(); n = 0; t0 = time.time(); bad = 0
    with cf.ThreadPoolExecutor(JOBS) as ex:
        for j in cf.as_completed([ex.submit(eins, b, Q, alt) for b in L]):
            n += 1
            try: name, v, dt = j.result(); alt[name] = v
            except Exception as e: bad += 1; print('FEHLER', e); continue
            if dt: print(f'{n}/{len(L)} {name} {dt:.0f} s, gesamt {time.time() - t0:.0f} s', flush=True)
            if n % 10 == 0: schreiben(alt)
    if not a or 'bahn' in a: import bahn; bad += bahn.bauen()
    schreiben(alt); print('fertig,', bad, 'Fehler,', round(sum(q.stat().st_size for q in OUT.glob('*.webp')) / 1e6, 1), 'MB'); sys.exit(bool(bad))
