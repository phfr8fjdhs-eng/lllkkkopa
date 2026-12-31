import sys,json;sys.path.insert(0,'.');sys.argv=["x"]
import say,soundfile as sf
for v in ("v2","v3","v1"):
    for l in json.load(open(f"final/{v}.json")):
        x,sr=sf.read(f"nat/raw_{l['id']}.wav",dtype="float32");x=say.shorten(say.trim(x,sr),sr);h,w=say.hear(x,sr,"en")
        e=say.err(say.flat(l['text'],"en"),say.flat(h,"en"));j=dict(l,vkey="k",engine="kokoro",key="k",speed=1.0)
        d=say.write(j,(0,e,x,sr,dict(f0=0,f0_sd_st=0),h,w),f"final/{l['id']}.wav");print(l['id'],d['duration'],round(e,3),h,flush=True)
