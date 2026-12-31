# best take per line -> final/<id>.wav/json
import sys,json,os;sys.path.insert(0,'.');sys.argv=["x"]
import say,soundfile as sf
bad=[]
for v in ("v1","v2","v3"):
    for l in json.load(open(f"final/{v}.json")):
        T=[]
        for k in (0,1,2,3):
            f=f"nat/ol/{l['id']}_{k}.wav"
            if not os.path.exists(f): continue
            x,sr=sf.read(f,dtype="float32");x=say.shorten(say.trim(x,sr),sr,.4);h,w=say.hear(x,sr,"en")
            z=lambda t:say.flat(t.lower().replace("gonna","going to").replace("gotta","got to").replace("kinda","kind of").replace("grentsland","grenzland").replace("grensland","grenzland"),"en")
            e=say.err(z(l['text']),z(h)); T.append((round(e,2)+abs(len(x)/sr*15/len(l['text'])-1)*.15,e,x,sr,h,w))
        if not T: bad.append(l['id']); continue
        c,e,x,sr,h,w=min(T,key=lambda q:q[0]); d=say.write(dict(l,voice="leo",vkey="leo",engine="orpheus",key="o",speed=1.06),(0,e,x,sr,dict(f0=0,f0_sd_st=0),h,w),f"final/{l['id']}.wav")
        if e>.12: bad.append(l['id'])
        print(l['id'],d['duration'],round(e,3),len(T),h,flush=True)
print("BAD",bad)
