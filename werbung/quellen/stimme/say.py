#!/usr/bin/env python3
"""Local text to speech for the Grenzland videos (German and English, CPU).
  say.py --voice 3 --text "..." [--lang de|en] [--style "aufgeregt"] [--speed 1.1] [--takes 3] --out x.wav
  say.py --batch lines.json --outdir voice/      lines: [{"id","voice","text","lang"?,"style"?,"speed"?,"engine"?}]
  say.py --list
Writes x.wav (48 kHz mono, trimmed, -16 LUFS, peak <= -1.5 dBFS) and x.json (word times on the ORIGINAL words)."""
import sys, os, json, argparse, re, time, difflib, hashlib, subprocess, random, warnings
warnings.filterwarnings("ignore")
HERE = os.path.dirname(os.path.abspath(__file__))
if __name__ == "__main__" and "voice/venv/" not in sys.executable:   # always run in our own environment
    os.execv(f"{HERE}/venv/bin/python", [f"{HERE}/venv/bin/python", os.path.abspath(__file__), *sys.argv[1:]])
THREADS = int(os.environ.get("TTS_THREADS") or (3 if os.getloadavg()[0] < 1.5 else 1))  # more threads are slower on a busy machine
os.environ["OMP_WAIT_POLICY"] = "PASSIVE"; os.environ["OMP_NUM_THREADS"] = str(THREADS)
import numpy as np, soundfile as sf, librosa, pyloudnorm
from num2words import num2words
SR = 48000
M = f"{HERE}/models"
VOICES = f"{HERE}/voices/voices.json"
def log(*a): print(*a, file=sys.stderr, flush=True)

# ---------- text ----------
def spoken(word, lang):
    """The word as it is read: digits written out, symbols as words."""
    w = word.replace("ẞ", "SS")
    w = re.sub(r"[–—]", ", ", w)
    if lang == "de":
        w = re.sub(r"(\d)[.'’](\d{3})(?!\d)", r"\1\2", w)
        w = re.sub(r"(\d+),(\d+)", lambda m: num2words(float(m[1] + "." + m[2]), lang="de"), w)
        w = w.replace("%", " Prozent").replace("&", " und ").replace("€", " Euro")
        w = re.sub(r"(\d+)([xX×])(?!\w)", lambda m: num2words(int(m[1]), lang="de") + " mal", w)
    else:
        w = re.sub(r"(\d)[,'’](\d{3})(?!\d)", r"\1\2", w)
        w = re.sub(r"(\d+\.\d+)", lambda m: num2words(float(m[1]), lang="en"), w)
        w = w.replace("%", " percent").replace("&", " and ")
        w = re.sub(r"(\d+)([xX×])(?!\w)", lambda m: num2words(int(m[1]), lang="en") + " times", w)
    def num(m):
        n = int(m[0])
        return num2words(n, lang=lang, to="year") if 1500 <= n < 2100 and len(m[0]) == 4 else num2words(n, lang=lang)
    w = re.sub(r"\d+", num, w)
    return w.strip()
def norm(s):
    s = s.lower().replace("ß", "ss").replace("’", "").replace("'", "")
    return re.sub(r"[^a-z0-9äöüéèà]", "", s)
def flat(text, lang):   # one string without spaces: "erst mal" = "erstmal"
    return "".join(norm(spoken(w, lang)) for w in text.split())
def err(ref, hyp):      # character error rate
    from rapidfuzz.distance import Levenshtein
    return Levenshtein.distance(ref, hyp) / max(1, len(ref))

# ---------- whisper ----------
_w = {}
def whisper(name="whisper-turbo"):
    if name not in _w:
        from faster_whisper import WhisperModel
        _w[name] = WhisperModel(f"{M}/{name}", device="cpu", compute_type="int8", cpu_threads=THREADS)
    return _w[name]
def hear(x, sr, lang, model="whisper-turbo", **k):
    x16 = librosa.resample(x.astype(np.float32), orig_sr=sr, target_sr=16000)
    segs, _ = whisper(model).transcribe(np.pad(x16, (0, 4800)), language=lang, beam_size=3, word_timestamps=True,
                                        condition_on_previous_text=False, **k)
    words = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
    return " ".join(w[0] for w in words), words
def align(text, words, lang, dur):
    """Times of whisper's words moved onto the original words, letter by letter."""
    A, own = "", []
    orig = text.split()
    for i, w in enumerate(orig):
        n = norm(spoken(w, lang)); A += n; own += [i] * len(n)
    B, tm = "", []
    for w, a, b in words:
        n = norm(spoken(w, lang)); B += n
        tm += [(a + (b - a) * k / max(1, len(n)), a + (b - a) * (k + 1) / max(1, len(n))) for k in range(len(n))]
    t = [[None, None] for _ in orig]
    for m in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
        for k in range(m.size):
            i = own[m.a + k]; a, b = tm[m.b + k]
            if t[i][0] is None: t[i][0] = a
            t[i][1] = b
    out, i = [], 0
    while i < len(orig):      # words that whisper missed share the gap
        if t[i][0] is not None: i += 1; continue
        j = i
        while j < len(orig) and t[j][0] is None: j += 1
        a = t[i - 1][1] if i else 0.0; b = t[j][0] if j < len(orig) else dur
        b = max(a, b)
        for k in range(i, j): t[k] = [a + (b - a) * (k - i) / (j - i), a + (b - a) * (k - i + 1) / (j - i)]
        i = j
    last = 0.0
    for w, (a, b) in zip(orig, t):
        a = min(max(a, last), dur); b = min(max(b, a + .02), dur); last = a
        out.append({"word": w, "start": round(float(a), 3), "end": round(float(b), 3)})
    for p, q in zip(out, out[1:]): p["end"] = min(p["end"], max(q["start"], p["start"]))
    return out

# ---------- sound ----------
PAD = 0.03
def trim(x, sr):
    h = sr // 200; r = np.sqrt(np.convolve(x ** 2, np.ones(h * 4) / (h * 4), "same")[::h] + 1e-12)
    on = np.where(r > max(r.max() * 10 ** (-42 / 20), 1e-4))[0]
    if len(on) == 0: return x
    a, b = max(0, on[0] * h - int(PAD * sr)), min(len(x), on[-1] * h + int(.08 * sr))
    x = x[a:b].copy(); f = int(.008 * sr); g = int(.05 * sr)
    x[:f] *= np.linspace(0, 1, f); x[-g:] *= np.linspace(1, 0, g) ** 2
    return x
def shorten(x, sr, longest=.55):
    """Pauses longer than `longest` s inside a line are cut down to that."""
    iv = librosa.effects.split(x, top_db=40, frame_length=1024, hop_length=256)
    if len(iv) < 2: return x
    keep = [x[:iv[0][1]]]
    for (a0, b0), (a1, b1) in zip(iv, iv[1:]):
        gap = x[b0:a1]; n = int(longest * sr)
        if len(gap) > n:
            h = n // 2; f = min(480, h); l, r = gap[:h].copy(), gap[-h:].copy()
            l[-f:] *= np.linspace(1, 0, f); r[:f] *= np.linspace(0, 1, f); gap = np.concatenate([l, r])
        keep += [gap, x[a1:b1]]
    return np.concatenate(keep + [x[iv[-1][1]:]])
def ff(x, sr, af):
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", af, "-ar", str(SR),
                        "-f", "f32le", "-"], input=x.astype("<f4").tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, "<f4").copy()
def tempo(x, sr, f): return ff(x, sr, f"atempo={f:.4f}") if abs(f - 1) > .005 else x
def loud(x, sr, lufs=-16.0):
    x = np.concatenate([x, np.zeros(max(0, int(.45 * sr) - len(x)))]) if len(x) < .45 * sr else x
    for _ in range(5):
        l = pyloudnorm.Meter(sr).integrated_loudness(x)
        if np.isfinite(l): x = x * 10 ** ((lufs - l) / 20)
        x = ff(x, sr, "alimiter=limit=0.8:attack=2:release=60:level=disabled:latency=1") if abs(x).max() > .8 else x
    return x
def measure(x, sr):
    y = librosa.resample(x, orig_sr=sr, target_sr=16000)
    f, v, _ = librosa.pyin(y, fmin=55, fmax=600, sr=16000, hop_length=320, frame_length=1280); g = f[v]
    iv = librosa.effects.split(x, top_db=38)
    return dict(sec=round(len(x) / sr, 2), clip=int((abs(x) >= .999).sum()),
                f0=round(float(np.median(g)), 0) if len(g) > 5 else 0,
                f0_sd_st=round(float((12 * np.log2(g / np.median(g))).std()), 2) if len(g) > 5 else 0,
                pause=round(max([(b[0] - a[1]) / sr for a, b in zip(iv, iv[1:])], default=0), 2))

# ---------- engines ----------
_e = {}
def voices():
    return json.load(open(VOICES))
def pick(v):
    V = voices(); v = str(v)
    if v in V: return v, V[v]
    for k, d in V.items():
        if v.lower() in (d["name"].lower(), k + "_" + d["name"].lower()): return k, d
    raise SystemExit(f"unknown voice {v}; known: " + ", ".join(f"{k}={d['name']}" for k, d in V.items()))
def qwen():
    if "q" not in _e:
        import torch, io, contextlib
        torch.set_num_threads(THREADS)
        with contextlib.redirect_stdout(io.StringIO()):
            from qwen_tts import Qwen3TTSModel
            m = Qwen3TTSModel.from_pretrained(f"{M}/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.bfloat16, attn_implementation="sdpa")
        m.model.speech_tokenizer.model.float()
        st = m.model.speech_tokenizer; dec = st.decode
        def one(L, **k):          # one clip after the other: decoding a whole batch needs too much memory
            o = []
            for c in L: w, sr = dec([c], **k); o += w
            return o, sr
        st.decode = one; _e["q"] = m; _e["p"] = {}
    return _e["q"]
def prompt(key, d, lang):
    m = qwen(); r = d.get("ref_" + lang) or d["ref_de"]
    k = (key, r["wav"])
    if k not in _e["p"]:
        _e["p"][k] = m.create_voice_clone_prompt(ref_audio=f"{HERE}/voices/{r['wav']}", ref_text=r["text"])[0]
    return _e["p"][k]
def gen_qwen(jobs, takes, seed):
    """All takes of all lines in batches; a batch of 10 costs little more than one line."""
    import torch
    m = qwen(); Q = sorted([(j, k) for j in jobs for k in range(takes)], key=lambda q: len(q[0]["say"]))
    for a in range(0, len(Q), 10):
        part = Q[a:a + 10]; t = time.time(); torch.manual_seed(seed + a)
        w, sr = m.generate_voice_clone(text=[j["say"] for j, _ in part], language=[{"de": "German", "en": "English"}[j["lang"]] for j, _ in part],
            voice_clone_prompt=[prompt(j["vkey"], j["vd"], j["lang"]) for j, _ in part], max_new_tokens=60 + int(1.6 * max(len(j["say"]) for j, _ in part)))
        s = time.time() - t; n = sum(len(x) / sr for x in w)
        log(f"  {len(part)} takes, {n:.0f} s audio in {s:.0f} s")
        for (j, _), x in zip(part, w): j["takes"].append((x.astype(np.float32), sr))
def gen_vox(jobs, takes, seed):
    """VoxCPM2 in its own environment: slower, but follows --style while keeping the voice."""
    import tempfile
    with tempfile.TemporaryDirectory(dir=HERE) as d:
        q = []
        for i, j in enumerate(jobs):
            r = j["vd"].get("ref_" + j["lang"]) or j["vd"]["ref_de"]
            q += [dict(text=(f"({j['style']})" if j.get("style") else "") + j["say"], ref=f"{HERE}/voices/{r['wav']}", seed=seed + k, out=f"{d}/{i}_{k}.wav") for k in range(takes)]
        json.dump(q, open(d + "/q.json", "w"))
        subprocess.run([f"{HERE}/venvx/bin/python", f"{HERE}/vox_worker.py", d + "/q.json"], check=True, stdout=sys.stderr)
        for i, j in enumerate(jobs):
            for k in range(takes):
                x, sr = sf.read(f"{d}/{i}_{k}.wav", dtype="float32"); j["takes"].append((x, sr))

def gen_custom(jobs, takes, seed):
    """Ready-made speakers (Ryan, Aiden) of Qwen3-TTS CustomVoice; --style steers the delivery."""
    import torch
    if "c" not in _e:
        import io, contextlib
        torch.set_num_threads(THREADS)
        with contextlib.redirect_stdout(io.StringIO()):
            from qwen_tts import Qwen3TTSModel
            m = Qwen3TTSModel.from_pretrained(f"{M}/Qwen3-TTS-12Hz-1.7B-CustomVoice", device_map="cpu", dtype=torch.bfloat16, attn_implementation="sdpa")
        m.model.speech_tokenizer.model.float(); st = m.model.speech_tokenizer; dec = st.decode
        def one(L, **k):
            o = []
            for c in L: w, sr = dec([c], **k); o += w
            return o, sr
        st.decode = one; _e["c"] = m
    m = _e["c"]; Q = sorted([(j, k) for j in jobs for k in range(takes)], key=lambda q: len(q[0]["say"]))
    for a in range(0, len(Q), 10):
        part = Q[a:a + 10]; t = time.time(); torch.manual_seed(seed + a)
        w, sr = m.generate_custom_voice(text=[j["say"] for j, _ in part], speaker=[j["vd"]["speaker"] for j, _ in part], language=[{"de": "German", "en": "English"}[j["lang"]] for j, _ in part],
            instruct=[j.get("style") or "" for j, _ in part], max_new_tokens=60 + int(1.6 * max(len(j["say"]) for j, _ in part)))
        log(f"  {len(part)} takes in {time.time() - t:.0f} s")
        for (j, _), x in zip(part, w): j["takes"].append((x.astype(np.float32), sr))

# ---------- lines ----------
def finish(j, whisper_model):
    ref = flat(j["text"], j["lang"]); best = None
    for n, (x, sr) in enumerate(j["takes"]):
        x = shorten(trim(x, sr), sr); q = measure(x, sr); h, words = hear(x, sr, j["lang"], whisper_model)
        e = err(ref, flat(h, j["lang"])); rate = len(ref) / max(.1, q["sec"])
        cost = e * 10 + max(0, 1.6 - q["f0_sd_st"]) * .5 + max(0, 9 - rate) * .3 + max(0, rate - 21) * .3 + (q["clip"] > 3) * .5
        log(f"    {j['id']} take {n}: error {e:.3f} cost {cost:.2f} {q} | {h}")
        if best is None or cost < best[0]: best = (cost, e, x, sr, q, h, words)
    return best
def write(j, best, out):
    cost, e, x, sr, q, h, words = best; sp = float(j.get("speed") or 1)
    if sr != SR: x = librosa.resample(x, orig_sr=sr, target_sr=SR)
    x = loud(tempo(x, SR, sp), SR); dur = len(x) / SR
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); sf.write(out, x, SR, subtype="PCM_16")
    d = dict(id=j["id"], voice=j["vkey"], lang=j["lang"], text=j["text"], style=j.get("style", ""), speed=sp, duration=round(dur, 3), lead=PAD,
             error=round(e, 3), heard=h, engine=j["engine"], key=j["key"], **{k: q[k] for k in ("f0", "f0_sd_st")},
             words=align(j["text"], [(w, a / sp, b / sp) for w, a, b in words], j["lang"], dur))
    json.dump(d, open(os.path.splitext(out)[0] + ".json", "w"), ensure_ascii=False, indent=1)
    return d
def synth(lines, takes=3, seed=7, whisper_model="whisper-turbo", force=False, retry=True, limit=.06):
    """lines: dicts with id, voice, text, out and optionally lang, style, speed, engine. Lines already done are skipped."""
    todo, res = [], {}
    for l in lines:
        j = dict(l); j["lang"] = (j.get("lang") or "de").lower(); j["vkey"], j["vd"] = pick(j["voice"])
        j["engine"] = j.get("engine") or "qwen"
        j["say"] = " ".join(spoken(w, j["lang"]) for w in j["text"].split()); j["takes"] = []
        for a, b in (j["vd"].get("say") or {}).items(): j["say"] = j["say"].replace(a, b)
        r = j["vd"].get("ref_" + j["lang"]) or j["vd"].get("ref_de")
        j["key"] = hashlib.sha1(json.dumps([j["say"], j["vkey"], r, j["lang"], j.get("style"), j.get("speed"), j["engine"], takes, seed]).encode()).hexdigest()[:12]
        js = os.path.splitext(j["out"])[0] + ".json"
        if not force and os.path.exists(js) and os.path.exists(j["out"]) and json.load(open(js)).get("key") == j["key"]:
            res[j["id"]] = json.load(open(js)); continue
        todo.append(j)
    for eng, gen in (("qwen", gen_qwen), ("vox", gen_vox), ("custom", gen_custom)):
        J = [j for j in todo if j["engine"] == eng]
        for a in range(0, len(J), 8):           # results are written every few lines, so a broken run can go on
            part = J[a:a + 8]; gen(part, takes, seed); bad = []
            for j in part:
                b = finish(j, whisper_model)
                if b[1] > limit and retry: bad.append((j, b)); continue
                res[j["id"]] = write(j, b, j["out"])
            if bad:
                log("  again:", ", ".join(j["id"] for j, _ in bad))
                for j, _ in bad: j["takes"] = []
                gen([j for j, _ in bad], takes, seed + 1000)
                for j, b in bad:
                    c = finish(j, whisper_model); c = c if c[0] < b[0] else b
                    res[j["id"]] = write(j, c, j["out"])
    out = [res[l["id"]] for l in lines]
    for d in out:
        if d["error"] > limit: log(f"  CHECK {d['id']}: error {d['error']}, heard: {d['heard']}")
    return out

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--voice"); p.add_argument("--text"); p.add_argument("--lang", default="de", choices=["de", "en"]); p.add_argument("--style", default="")
    p.add_argument("--speed", type=float, default=1.0); p.add_argument("--out"); p.add_argument("--batch"); p.add_argument("--outdir", default=".")
    p.add_argument("--takes", type=int, default=3); p.add_argument("--seed", type=int, default=7); p.add_argument("--engine", choices=["qwen", "vox", "custom"])
    p.add_argument("--whisper", default="whisper-turbo"); p.add_argument("--force", action="store_true"); p.add_argument("--list", action="store_true")
    a = p.parse_args()
    if a.list:
        for k, d in voices().items(): print(k, d["name"], "-", d.get("info", ""))
        sys.exit()
    if a.batch:
        L = json.load(open(a.batch))
        for l in L: l.setdefault("voice", a.voice); l.setdefault("lang", a.lang); l.setdefault("speed", a.speed); l.setdefault("engine", a.engine); l["out"] = f"{a.outdir}/{l['id']}.wav"
    else:
        if not (a.voice and a.text and a.out): p.error("--voice, --text and --out, or --batch")
        L = [dict(id=os.path.splitext(os.path.basename(a.out))[0], voice=a.voice, text=a.text, lang=a.lang, style=a.style, speed=a.speed, engine=a.engine, out=a.out)]
    t = time.time(); R = synth(L, a.takes, a.seed, a.whisper, a.force); s = sum(r["duration"] for r in R)
    log(f"{len(R)} lines, {s:.1f} s audio in {time.time() - t:.0f} s")
    for r in R: print(r["id"], r["duration"], "s error", r["error"])
