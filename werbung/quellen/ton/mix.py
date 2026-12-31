#!/usr/bin/env python3
"""mix.py job.json out.wav   (run with audio/venv/bin/python)
job = {"duration": 30.0,
 "voice":[{"file","t","gain"}],                     gain in dB everywhere; t = seconds on the timeline
 "music":{"file","in":0,"gain":0,"duck_db":-10}     or a LIST of such segments, each with optional
          "t" (start), "out" (end on the timeline), "fade_in","fade_out" (s), "tape_stop" (timeline s: music winds down over 0.6 s and stays off)
 "sfx":[{"file","t","gain","in":0,"dur","align":"start"|"hit","duck_music":0}],   align "hit" puts the loudest moment on t
 "lufs":-14, "tp":-1}
Relative paths are looked up next to the job, then in audio/, audio/music, audio/sfx (extension .wav optional).
Levels at gain 0: voice -16 LUFS, music -18 LUFS (full track), sfx peak -6 dBFS."""
import sys,json,os,subprocess,re; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/tools')
import numpy as np, soundfile as sf, pedalboard as pb, math
from scipy import signal as S
from dsp import SR,fx,hp,lufs,limit,tpeak,st
db=lambda g:10**(g/20)
def find(f,base):
    for d in(base,H,H+'/music',H+'/sfx',''):
        for e in('','.wav'):
            p=os.path.join(d,f+e)
            if os.path.isfile(p): return p
    sys.exit(f'mix.py: file not found: {f}')
def load(p):
    if not p.lower().endswith(('.wav','.flac')):
        r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout; return np.frombuffer(r,np.float32).reshape(-1,2).astype(float)
    x,s=sf.read(p,always_2d=True); x=x[:,:2] if x.shape[1]>1 else np.repeat(x,2,1)
    if s!=SR: g=math.gcd(s,SR); x=S.resample_poly(x,SR//g,s//g,axis=0)
    return x
def put(b,x,t):
    i=int(round(t*SR)); x=x[max(0,-i):]; i=max(0,i); n=min(len(x),len(b)-i)
    if n>0: b[i:i+n]+=x[:n]
def fades(x,a,b):
    a,b=int(a*SR),int(b*SR); x=x.copy()
    if a: x[:a]*=(np.sin(np.linspace(0,np.pi/2,min(a,len(x))))**2)[:,None]
    if b: b=min(b,len(x)); x[-b:]*=(np.cos(np.linspace(0,np.pi/2,b))**2)[:,None]
    return x
def voicechain(x):
    m=np.repeat(x.mean(1,keepdims=True),2,1); m=m*db(-18-lufs(m))
    m=fx(m,pb.HighpassFilter(85),pb.PeakFilter(260,-2,1),pb.PeakFilter(3200,3,.8),pb.HighShelfFilter(9000,2),
         pb.Compressor(-22,3,5,90),pb.Compressor(-14,4,1,60))
    return m*db(-16-lufs(m))
def smooth(g,att,rel,look):
    """gain curve in dB: opens slowly (rel), closes fast (att), starts look s early"""
    k=int(look*SR); g=np.concatenate([g[k:],np.full(k,g[-1])]); D=48; q=g[::D]; o=np.empty_like(q); s=0.; a=math.exp(-D/(att*SR)); r=math.exp(-D/(rel*SR))
    for i,v in enumerate(q.tolist()): c=a if v<s else r; s=c*s+(1-c)*v; o[i]=s
    return np.interp(np.arange(len(g)),np.arange(len(q))*D,o)
def mix(job,out,base='.'):
    n=int(round(job['duration']*SR)); V=np.zeros((n,2)); M=np.zeros((n,2)); X=np.zeros((n,2)); act=np.zeros(n); sd=np.zeros(n)
    for v in job.get('voice') or []:
        x=voicechain(load(find(v['file'],base)))*db(v.get('gain',0)); put(V,x,v['t'])
    if V.any():
        e=np.sqrt(np.maximum(S.sosfiltfilt(S.butter(1,12,fs=SR,output='sos'),(V**2).mean(1)),0)); on=(e>db(-38)).astype(float)
        from scipy.ndimage import maximum_filter1d; act=maximum_filter1d(on,int(.36*SR))      # bridge short gaps between words
    for f in job.get('sfx') or []:
        p=find(f['file'],base); x=load(p); x=x*db(-6)/max(np.abs(x).max(),1e-9)*db(f.get('gain',0)); i=int(f.get('in',0)*SR); x=x[i:i+int(f['dur']*SR)] if 'dur' in f else x[i:]
        if 'dur' in f: x=fades(x,0,min(.05,f['dur']/3))
        t=f['t']; h=np.argmax(np.convolve(np.abs(x).max(1),np.ones(480)/480,'same'))/SR if f.get('align')=='hit' else 0
        put(X,x,t-h); 
        if f.get('duck_music'): a=max(0,int((t-h)*SR)); sd[a:a+len(x)]=np.minimum(sd[a:a+len(x)],-abs(f['duck_music']))
    ms=job.get('music') or []; ms=[ms] if isinstance(ms,dict) else ms
    for m in ms:
        x=load(find(m['file'],base)); x=x*db(-18-lufs(x)+m.get('gain',0)); x=x[int(m.get('in',0)*SR):]; t=m.get('t',0); o=min(m.get('out',job['duration']),job['duration'])
        x=x[:max(0,int((o-t)*SR))]; x=fades(x,m.get('fade_in',.005),m.get('fade_out',.01 if o<job['duration'] else .4))
        if 'tape_stop' in m:
            a=int((m['tape_stop']-t)*SR); w=int(.6*SR); r=(1-np.arange(w)/w)**1.3; pos=a+np.cumsum(r); k=np.arange(len(x)); y=np.stack([np.interp(pos,k,x[:,c]) for c in(0,1)],1)*np.minimum(1,r*3)[:,None]; x=np.vstack([x[:a],y])
        g=np.zeros(n); d=-abs(m.get('duck_db',10)); B=np.zeros((n,2)); put(B,x,t)
        if V.any() and d:
            # broadband duck plus an extra dip where speech lives (1-4 kHz)
            c=smooth(act*d,.05,.35,.09); w=(c/d)[:,None]; dip=fx(B,pb.PeakFilter(2200,-4,.6)); B=(B*(1-w)+dip*w)*(10**(c/20))[:,None]
        M+=B
    if sd.any(): M*=(10**(smooth(sd,.02,.4,.02)/20))[:,None]
    L,TP=job.get('lufs',-14.),job.get('tp',-1.); y=hp(V+M+X,25); y=fx(y,pb.Compressor(-12,1.6,20,200)); y=y*db(L-lufs(y)); 
    for _ in range(8):
        z=limit(y,TP-.2); e=L-lufs(z)
        if abs(e)<.1: break
        y=y*db(np.clip(e,-6,3))
    if len(z)>n: z=z[:n]
    a=int(.004*SR); z[-a:]*=np.linspace(1,0,a)[:,None]; sf.write(out,z,SR,subtype='PCM_24'); return report(out,V,M,X,act)
def report(out,V=None,M=None,X=None,act=None):
    r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',out,'-af','ebur128=peak=true:framelog=quiet','-f','null','-'],capture_output=True,text=True).stderr; r=r[r.rfind('Summary'):]
    q=lambda k: float(re.search(k+r':\s+(-?[\d.]+)',r).group(1)); d=dict(file=out,integrated_lufs=q('I'),lra=q('LRA'),true_peak_dbtp=q('Peak'),seconds=round(sf.info(out).duration,3))
    if act is not None and act.any() and M.any():
        w=act>0; R=lambda x: 10*np.log10((x[w]**2).mean()+1e-12); d['voice_over_music_db']=round(R(V)-R(M),1)
    print(json.dumps(d)); 
    return d
if __name__=='__main__':
    if len(sys.argv)<3: sys.exit(__doc__)
    j=json.load(open(sys.argv[1])); d=mix(j,sys.argv[2],os.path.dirname(os.path.abspath(sys.argv[1])))
    if abs(d['integrated_lufs']-j.get('lufs',-14))>.5: print('WARNING: loudness target missed (very quiet or very peaky material)')
    if d['true_peak_dbtp']>j.get('tp',-1): print('WARNING: true peak above target')
