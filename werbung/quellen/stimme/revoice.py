#!/usr/bin/env python3
"""Puts a synthetic voice in place of the speaker in a recording. Everything runs on this machine, nothing is uploaded,
and the speaker's voice is only read for its words: it is neither cloned nor converted.
  revoice.py transcribe in.mp4 -o script.json [--lang de|en] [--track 0] [--model whisper-turbo]
  (edit script.json: text_de / text_en / style / t0;  an empty text = say nothing there)
  revoice.py speak script.json --voice 3 --lang de|en --outdir voice/ [--takes 3] [--maxspeed 1.15]
  revoice.py mux in.mp4 voice/words.json -o out.mp4 [--music m.mp3 --music-db -22]
  revoice.py check out.mp4 voice/words.json"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
if "voice/venv/" not in sys.executable: os.execv(f"{HERE}/venv/bin/python", [f"{HERE}/venv/bin/python", os.path.abspath(__file__), *sys.argv[1:]])
sys.path.insert(0, HERE)
import json, argparse, subprocess, re
import say, numpy as np, soundfile as sf
log = say.log
def probe(p):
    return json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", p], capture_output=True, check=True).stdout)
def audio(p, track=0, sr=16000):
    """The sound on the clock of the picture: 0 s = first video frame, holes filled with silence."""
    i = probe(p); v = [s for s in i["streams"] if s["codec_type"] == "video"]; a = [s for s in i["streams"] if s["codec_type"] == "audio"]
    if not a: raise SystemExit("no sound in " + p)
    if track >= len(a): raise SystemExit(f"only {len(a)} sound track(s)")
    off = float(a[track].get("start_time") or 0) - (float(v[0].get("start_time") or 0) if v else 0)
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-map", f"0:a:{track}", "-af", "aresample=async=1000", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True)
    x = np.frombuffer(r.stdout, "<f4").copy(); n = int(round(off * sr))
    return (np.concatenate([np.zeros(n, "f4"), x]) if n >= 0 else x[-n:]), len(a)
def vad(x):
    from faster_whisper.vad import get_speech_timestamps, VadOptions
    return [(s["start"] / 16000, s["end"] / 16000) for s in get_speech_timestamps(x, VadOptions(threshold=.5, min_silence_duration_ms=150, min_speech_duration_ms=100, speech_pad_ms=0))]
def onset(x, t, lo=.35, hi=.35):
    """Exact start near t: where the voice band rises out of what was there before."""
    from scipy.signal import butter, sosfilt
    a, b = max(0, int((t - lo - .25) * 16000)), int((t + hi) * 16000); y = sosfilt(butter(4, [120, 3800], "band", fs=16000, output="sos"), x[a:b])
    h = 80; e = np.sqrt(np.convolve(y ** 2, np.ones(320) / 320, "same")[::h] + 1e-12)
    if len(e) < 20: return t
    db = 20 * np.log10(e); base, top = np.percentile(db, 10), db.max()
    if top - base < 12: return t                       # game noise too loud: keep whisper's time
    lim = base + .35 * (top - base); up = [k for k in range(1, len(db)) if db[k] >= lim and db[k - 1] < lim]
    if not up: return t
    k = min(up, key=lambda k: abs(a / 16000 + k * h / 16000 - t)); return a / 16000 + k * h / 16000

def transcribe(a):
    x, n = audio(a.video, a.track)
    if n > 1: log(f"{n} sound tracks, using number {a.track} (--track picks another, e.g. the microphone alone)")
    y = x / max(1e-6, np.abs(x).max()) * .9
    segs, info = say.whisper(a.model).transcribe(y, language=a.lang, beam_size=5, word_timestamps=True, vad_filter=True, condition_on_previous_text=False,
        initial_prompt="Grenzland, Stealth-Bomber, Atombombe, Flugabwehr, Nationen, Bots, Forschung, Hafen." if a.lang != "en" else "Grenzland, stealth bomber, nuke, bots, nations.")
    words = [w for s in segs for w in s.words]; L, cur = [], []
    for w in words:                                    # a new line after a sentence or a pause
        if cur and (w.start - cur[-1].end > a.gap or re.search(r"[.!?…]$", cur[-1].word.strip()) and (w.start - cur[-1].end > .12 or cur[-1].end - cur[0].start > 1.2)): L.append(cur); cur = []
        cur.append(w)
    if cur: L.append(cur)
    V = vad(y); lang = a.lang or info.language; out = []
    for i, c in enumerate(L):
        t0 = c[0].start
        near = [b for b, e in V if -.4 < b - t0 < 1.3 and b < c[-1].end]   # whisper often starts the first word too early
        inside = any(b < t0 - .4 and e > t0 + .1 for b, e in V)             # in the middle of flowing speech: keep whisper's time
        if near and not inside: t0 = onset(x, min(near, key=lambda b: abs(b - t0)), .2, .2)
        h = "".join(w.word for w in c).strip(); p = float(np.mean([w.probability for w in c]))
        out.append(dict(id=f"l{i + 1:03d}", t0=round(float(t0), 3), t1=round(float(c[-1].end), 3), heard=h, sure=round(p, 2),
                        text_de=h if lang == "de" else "", text_en=h if lang == "en" else "", style=""))
    for p, q in zip(out, out[1:]): p["t1"] = min(p["t1"], q["t0"])
    v = probe(a.video)
    json.dump(dict(source=os.path.basename(a.video), duration=float(v["format"]["duration"]), lang=lang, segments=out), open(a.out, "w"), ensure_ascii=False, indent=1)
    for s in out: print(f"{s['id']} {s['t0']:7.2f}-{s['t1']:7.2f} {'??' if s['sure'] < .6 else '  '} {s['heard']}")
    print(f"{len(out)} lines -> {a.out}. Check the lines marked ??; fill in text_{'en' if lang == 'de' else 'de'} for the other language.")

def speak(a):
    d = json.load(open(a.script)); T = "text_" + a.lang; S = sorted([s for s in d["segments"] if s.get(T, "").strip()], key=lambda s: s["t0"])
    empty = [s["id"] for s in d["segments"] if not s.get(T, "").strip()]
    if empty: print("no", T + ", stays silent:", " ".join(empty))
    if not S: raise SystemExit("nothing to say")
    os.makedirs(a.outdir, exist_ok=True)
    say.synth([dict(id=s["id"], voice=a.voice, text=s[T], lang=a.lang, style=s.get("style", ""), engine=a.engine, out=f"{a.outdir}/raw/{s['id']}.wav") for s in S], takes=a.takes)
    end_all = d["duration"]; free = 0.0; out = []; bad = []
    for i, s in enumerate(S):
        x, sr = sf.read(f"{a.outdir}/raw/{s['id']}.wav", dtype="float32"); j = json.load(open(f"{a.outdir}/raw/{s['id']}.json"))
        dur = len(x) / sr; t = max(s["t0"], free); nxt = S[i + 1]["t0"] if i + 1 < len(S) else end_all
        need = dur / max(.05, nxt - a.space - t); f = min(a.maxspeed, max(1.0, need))
        if f > 1.005: x = say.tempo(x, sr, f)
        else: f = 1.0
        dur = len(x) / sr; end = t + dur; late = t - s["t0"]; over = end - nxt
        w = f"{a.outdir}/{s['id']}.wav"; sf.write(w, x, sr, subtype="PCM_16"); lead = say.PAD / f
        out.append(dict(id=s["id"], file=os.path.basename(w), text=s[T], t0=s["t0"], start=round(t, 3), end=round(end, 3), speed=round(f, 3), late=round(late, 3), lead=round(lead, 3),
                        words=[dict(word=q["word"], start=round(t - lead + q["start"] / f, 3), end=round(t - lead + q["end"] / f, 3)) for q in j["words"]]))
        if late > .05 or over > .02: bad.append(f"  {s['id']} at {s['t0']:.2f}: " + (f"starts {late:.2f} s late; " if late > .05 else "") +
            (f"{over:.2f} s too long even at {f:.2f}x, shorten by about {max(1, round(over / dur * len(s[T].split())))} word(s): {s[T]!r}" if over > .02 else "")
            + ("; RUNS PAST THE END OF THE VIDEO" if end > end_all else ""))
        free = end + (.05 if over > 0 else 0)
    json.dump(dict(lang=a.lang, voice=a.voice, duration=end_all, lines=out), open(f"{a.outdir}/words.json", "w"), ensure_ascii=False, indent=1)
    sp = [o for o in out if o["speed"] > 1]
    print(f"{len(out)} lines, {len(sp)} sped up (up to {max([o['speed'] for o in out]):.2f}x), {len(bad)} do not fit" + (":" if bad else "")); print("\n".join(bad))
    print(f"-> {a.outdir}/words.json (word times are times in the video)")

def mux(a):
    d = json.load(open(a.words)); D = os.path.dirname(os.path.abspath(a.words)); sr = 48000
    v = next(s for s in probe(a.video)["streams"] if s["codec_type"] == "video"); total = float(v.get("duration") or probe(a.video)["format"]["duration"])
    y = np.zeros(int(total * sr) + 1, "f4")
    for l in d["lines"]:                               # the speech, not the file, starts at `start`
        x, _ = sf.read(f"{D}/{l['file']}", dtype="float32"); k = int(round((l["start"] - l["lead"]) * sr))
        if k < 0: x = x[-k:]; k = 0
        x = x[:max(0, len(y) - k)]; y[k:k + len(x)] += x
    if a.music:
        r = subprocess.run(["ffmpeg", "-v", "error", "-stream_loop", "-1", "-i", a.music, "-t", str(total), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True)
        m = np.frombuffer(r.stdout, "<f4")[:len(y)]; y[:len(m)] += m * 10 ** (a.music_db / 20)
    y = np.clip(y, -.98, .98); tmp = a.out + ".voice.wav"; sf.write(tmp, y, sr)
    try:  # only the picture of the recording goes in: no sound track, no subtitles, no metadata
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.video, "-i", tmp, "-map", "0:v:0", "-map", "1:a:0", "-sn", "-dn", "-map_metadata", "-1", "-map_chapters", "-1",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", a.out], check=True)
    finally: os.remove(tmp)
    n = [s["codec_type"] for s in probe(a.out)["streams"]]; print(a.out, "streams:", n)
    if n.count("audio") != 1: raise SystemExit("unexpected number of sound tracks")

def check(a):
    d = json.load(open(a.words)); x, _ = audio(a.video); worst = 0
    for l in d["lines"]:
        t = onset(x, l["start"], .3, .3); e = t - l["start"]; worst = max(worst, abs(e)); print(f"{l['id']} planned {l['start']:.3f} measured {t:.3f} off {e:+.3f}" + (f"  (his start {l['t0']:.3f})" if l["late"] else ""))
    print(f"largest deviation {worst:.3f} s")

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); q = p.add_subparsers(dest="c", required=True)
s = q.add_parser("transcribe"); s.add_argument("video"); s.add_argument("-o", "--out", default="script.json"); s.add_argument("--lang", choices=["de", "en"], help="leave out to detect"); s.add_argument("--track", type=int, default=0)
s.add_argument("--model", default="whisper-turbo"); s.add_argument("--gap", type=float, default=.45)
s = q.add_parser("speak"); s.add_argument("script"); s.add_argument("--voice", required=True); s.add_argument("--lang", choices=["de", "en"], default="de"); s.add_argument("--outdir", default="voice"); s.add_argument("--takes", type=int, default=3)
s.add_argument("--maxspeed", type=float, default=1.15); s.add_argument("--space", type=float, default=.05); s.add_argument("--engine", choices=["qwen", "vox"])
s = q.add_parser("mux"); s.add_argument("video"); s.add_argument("words"); s.add_argument("-o", "--out", required=True); s.add_argument("--music"); s.add_argument("--music-db", type=float, default=-22)
s = q.add_parser("check"); s.add_argument("video"); s.add_argument("words")
a = p.parse_args(); globals()[a.c](a)
