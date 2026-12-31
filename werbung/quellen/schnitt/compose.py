#!/usr/bin/env python3
"""compose.py spec.json out.mp4 [--from s --to s] [--sheet out.png]
Timeline renderer: clips (cropped/zoomed/shaken), alpha layers, word captions, titles, flashes, end card."""
import json,sys,subprocess,math,os
import numpy as np, cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
D=os.path.dirname(os.path.abspath(__file__)); W,H=1080,1920
_f={}
def font(name,size):
    k=(name,int(size))
    if k not in _f:_f[k]=ImageFont.truetype(f'{D}/fonts/{name}.ttf',int(size))
    return _f[k]
def ease(x): x=max(0,min(1,x)); return 1-(1-x)**3
def back(x):
    x=max(0,min(1,x)); c=1.9; return 1+(c+1)*(x-1)**3+c*(x-1)**2
class Clip:
    """sequential reader, output fps resampled by time"""
    def __init__(s,file,alpha=False):
        p=subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate','-of','csv=p=0',file],capture_output=True,text=True).stdout.strip().split(',')
        s.w,s.h=int(p[0]),int(p[1]); a,b=p[2].split('/'); s.fps=float(a)/float(b); s.file=file; s.ch=4 if alpha else 3; s.p=None; s.i=-1; s.fr=None
    def at(s,t):
        n=max(0,int(round(t*s.fps)))
        if s.p is None or n<s.i or n>s.i+90:
            if s.p: s.p.kill(); s.p.wait()
            dec=['-c:v','libvpx-vp9'] if s.ch==4 and s.file.endswith('.webm') else []
            s.p=subprocess.Popen(['ffmpeg','-v','error']+dec+['-ss',f'{max(0,n/s.fps-1e-4):.5f}','-i',s.file,'-f','rawvideo','-pix_fmt','bgra' if s.ch==4 else 'bgr24','-'],stdout=subprocess.PIPE,bufsize=s.w*s.h*s.ch*2); s.i=n-1
        while s.i<n:
            b=s.p.stdout.read(s.w*s.h*s.ch)
            if len(b)<s.w*s.h*s.ch:
                if s.fr is None: raise SystemExit(f'no frame {s.file} @{t}')
                s.i=n; s.over=getattr(s,'over',0)+1; break
            s.fr=np.frombuffer(b,np.uint8).reshape(s.h,s.w,s.ch); s.i+=1
        return s.fr
def kf(v,x):
    """number, [a,b] or [[u,v],...] over 0..1"""
    if not isinstance(v,list): return v
    if not isinstance(v[0],list): return v[0]+(v[1]-v[0])*x
    for (a,p),(b,q) in zip(v,v[1:]):
        if x<=b:
            u=(x-a)/max(1e-6,b-a); u=u*u*(3-2*u); return p+(q-p)*u
    return v[-1][1]
def warp(fr,w,h,z,cx,cy,dx=0,dy=0,rot=0):
    fh,fw=fr.shape[:2]; s=max(w/fw,h/fh)*z
    hw,hh=w/2/s/fw,h/2/s/fh
    cx=min(1-hw,max(hw,cx)); cy=min(1-hh,max(hh,cy))
    c,sn=math.cos(rot),math.sin(rot)
    M=np.float32([[s*c,-s*sn,0],[s*sn,s*c,0]]); p=M[:,:2]@np.float32([cx*fw,cy*fh]); M[0,2]=w/2-p[0]+dx; M[1,2]=h/2-p[1]+dy
    return cv2.warpAffine(fr,M,(w,h),flags=cv2.INTER_AREA if s<.8 else cv2.INTER_CUBIC if s>1.05 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def blend(dst,src,x,y,a=1.0):
    h,w=src.shape[:2]; x,y=int(round(x)),int(round(y)); x0,y0,x1,y1=max(0,x),max(0,y),min(dst.shape[1],x+w),min(dst.shape[0],y+h)
    if x1<=x0 or y1<=y0:return
    s=src[y0-y:y1-y,x0-x:x1-x]; al=s[:,:,3:4].astype(np.float32)*(a/255); d=dst[y0:y1,x0:x1]
    d[:]=(d*(1-al)+s[:,:,:3]*al+.5).astype(np.uint8)
def rgba(im): return cv2.cvtColor(np.array(im),cv2.COLOR_RGBA2BGRA)
_t={}
def text(s,size=96,fill='#fff',stroke=10,name='BarlowCondensed-Black',bg=None,hl=None,shadow=True,maxw=980,upper=False):
    """multi line (\\n), words in *stars* use hl colour"""
    k=(s,size,fill,stroke,name,bg,hl,upper,maxw)
    if k in _t:return _t[k]
    if upper:s=s.upper()
    while True:
        f=font(name,size); pad=stroke+26; lines=[]
        for ln in s.split('\n'):
            toks=[];on=False
            for part in ln.split('*'):
                if part:toks.append((part,on))
                on=not on
            lines.append(toks)
        ws=[sum(f.getlength(t) for t,_ in l) for l in lines]
        if max(ws)+2*stroke<=maxw or size<30:break
        size=int(size*.95)
    asc,desc=f.getmetrics(); lh=int((asc+desc)*.92); w=int(max(ws))+2*pad; h=lh*len(lines)+2*pad
    im=Image.new('RGBA',(w,h),(0,0,0,0))
    if shadow and not bg:
        sh=Image.new('RGBA',(w,h),(0,0,0,0)); d=ImageDraw.Draw(sh)
        for i,l in enumerate(lines):
            x=(w-ws[i])/2
            for t,_ in l:d.text((x,pad+i*lh+8),t,font=f,fill=(0,0,0,190),stroke_width=stroke,stroke_fill=(0,0,0,190)); x+=f.getlength(t)
        im=sh.filter(ImageFilter.GaussianBlur(9))
    d=ImageDraw.Draw(im)
    if bg:
        for i in range(len(lines)):
            x=(w-ws[i])/2; d.rounded_rectangle((x-22,pad+i*lh-2,x+ws[i]+22,pad+(i+1)*lh+4),14,fill=bg)
    for pas in ((1,0) if stroke else (0,)):
        for i,l in enumerate(lines):
            x=(w-ws[i])/2
            for t,on in l:
                c=(hl or '#ffd34d') if on else fill
                d.text((x,pad+i*lh),t,font=f,fill=c,**({'stroke_width':stroke,'stroke_fill':'#0d1220'} if pas else {})); x+=f.getlength(t)
    _t[k]=rgba(im); return _t[k]
def put(fr,im,cx,cy,sc=1.0,a=1.0,rot=0):
    if abs(sc-1)>.003 or rot:
        h,w=im.shape[:2]; nw,nh=int(w*sc*1.05)+4,int(h*sc*1.05)+4+int(abs(rot)*w)
        M=cv2.getRotationMatrix2D((w/2,h/2),rot*57.3,sc); M[0,2]+=nw/2-w/2; M[1,2]+=nh/2-h/2
        pm=im.astype(np.float32); pm[:,:,:3]*=pm[:,:,3:]/255
        o=cv2.warpAffine(pm,M,(nw,nh),flags=cv2.INTER_LINEAR,borderValue=(0,0,0,0)); al=np.maximum(o[:,:,3:],1e-3); o[:,:,:3]=np.clip(o[:,:,:3]*255/al,0,255); im=o.astype(np.uint8)
    blend(fr,im,cx-im.shape[1]/2,cy-im.shape[0]/2,a)
def chunks(words,maxc=17,maxn=3):
    out=[];cur=[]
    for w in words:
        if cur and (len(cur)>=maxn or len(' '.join(x['w'] for x in cur)+' '+w['w'])>maxc or w['t0']-cur[-1]['t1']>.35 or cur[-1]['w'][-1] in '.!?:,' ):
            out.append(cur);cur=[]
        cur.append(w)
    if cur:out.append(cur)
    return out
class Comp:
    def __init__(s,spec):
        s.s=spec; s.W,s.H=W,H; s.c={}; s.dur=spec['duration']; s.fps=spec.get('fps',30)
        s.cap=[]
        for ch in chunks([w for w in spec.get('words',[])],spec.get('cap_chars',17),spec.get('cap_words',3)):
            s.cap.append([ch[0]['t0'],ch[-1]['t1'],ch])
        for a,b in zip(s.cap,s.cap[1:]): a[1]=min(b[0],a[1]+.35)
        s.img={}
    def clip(s,k,f,al=False):
        if (k,f) not in s.c:s.c[(k,f)]=Clip(f,al)
        return s.c[(k,f)]
    def frame(s,t):
        sp=s.s; fr=np.zeros((H,W,3),np.uint8); fr[:]=(32,18,13)
        for i,c in enumerate(sp['clips']):
            if not(c['t0']<=t<c['t1']):continue
            x,y,w,h=c.get('rect',[0,0,W,H]); u=(t-c['t0'])/(c['t1']-c['t0']); src=c.get('in',0)+(t-c['t0'])*c.get('speed',1)
            if 'freeze' in c:src=min(src,c['freeze'])
            if c['file'].endswith('.png'):
                if c['file'] not in s.img:s.img[c['file']]=cv2.imread(c['file'])
                im=s.img[c['file']]
            else:im=s.clip(i,c['file']).at(src)
            z=kf(c.get('zoom',1),u); z+=c.get('punch',0)*math.exp(-(t-c['t0'])*9)
            dx=dy=rot=0
            for sh in sp.get('shakes',[]):
                q=t-sh['t']
                if 0<=q<sh.get('d',.6):
                    a=sh.get('a',26)*(1-q/sh.get('d',.6))**2; dx+=a*math.sin(q*71+1);dy+=a*math.sin(q*89);rot+=a*.0004*math.sin(q*63); z=max(z,1+a/600)
            o=warp(im,w,h,z,kf(c.get('cx',.5),u),kf(c.get('cy',.5),u),dx,dy,rot)
            if c.get('gain'): o=cv2.convertScaleAbs(o,alpha=c['gain'],beta=c.get('lift',0))
            if c.get('grey'): g=cv2.cvtColor(o,cv2.COLOR_BGR2GRAY); o=cv2.addWeighted(o,1-c['grey'],cv2.cvtColor(g,cv2.COLOR_GRAY2BGR),c['grey'],0)
            fr[y:y+h,x:x+w]=o
        for i,l in enumerate(sp.get('layers',[])):   # alpha videos / images
            if not(l['t0']<=t<l['t1']):continue
            if l['file'].endswith('.png'):
                if l['file'] not in s.img:
                    im=cv2.imread(l['file'],cv2.IMREAD_UNCHANGED); s.img[l['file']]=im if im.shape[2]==4 else np.dstack([im,np.full(im.shape[:2],255,np.uint8)])
                im=s.img[l['file']]
            else:im=s.clip(('l',i),l['file'],True).at(l.get('in',0)+(t-l['t0'])*l.get('speed',1))
            u=(t-l['t0'])/(l['t1']-l['t0']); a=min(1,(t-l['t0'])/.12) if l.get('fade') else 1
            sc=kf(l.get('scale',1),u); 
            if l.get('pop'):sc*=back((t-l['t0'])/.25)
            put(fr,im,kf(l['x'],u),kf(l['y'],u),max(.02,sc),a,l.get('rot',0))
        for r in sp.get('rects',[]):
            if r['t0']<=t<r['t1']:
                x,y,w,h=r['r']; cv2.rectangle(fr,(x,y),(x+w-1,y+h-1),r['bgr'],-1)
        for g in sp.get('shades',[]):   # vertical gradient [y0,y1,a0,a1]
            if g['t0']<=t<g['t1']:
                y0,y1,a0,a1=g['g']; k=np.linspace(a0,a1,y1-y0,dtype=np.float32)[:,None,None]; fr[y0:y1]=(fr[y0:y1]*(1-k)).astype(np.uint8)
        for x in sp.get('texts',[]):
            if not(x['t0']<=t<x['t1']):continue
            q=t-x['t0'];e=x['t1']-t; im=text(x['text'],x.get('size',110),x.get('fill','#fff'),x.get('stroke',11),x.get('font','BarlowCondensed-Black'),x.get('bg'),x.get('hl'),True,x.get('maxw',800),x.get('upper',False))
            an=x.get('anim','pop'); sc=1;a=1;ox=oy=0
            if an=='pop':sc=back(q/.2)*1;a=min(1,q/.06+.2)
            elif an=='slam':sc=1+1.2*(1-ease(q/.13));a=min(1,q/.08+.1)
            elif an=='up':oy=70*(1-ease(q/.25));a=min(1,q/.15)
            elif an=='left':ox=-500*(1-ease(q/.25))
            if x.get('out',True) and an!='none':a*=min(1,e/.1+.01)
            put(fr,im,x.get('x',510)+ox,x['y']+oy,max(.05,sc),a,x.get('rot',0))
        for ct in sp.get('counters',[]):
            if ct['t0']<=t<ct['t1']:
                u=(t-ct['t0'])/(ct['t1']-ct['t0']); v=kf(ct['v'],u); s0=ct['fmt'].format(v); 
                put(fr,text(s0,ct.get('size',150),ct.get('fill','#ffd34d'),12),ct.get('x',W/2),ct['y'])
        cy=sp.get('cap_y',1130)
        for a,b,ch in s.cap:
            if a<=t<b:
                y=cy
                for z in sp.get('cap_moves',[]):
                    if z['t0']<=t<z['t1']:y=z['y']
                if y is None:break
                q=t-a; act=max([i for i,w in enumerate(ch) if w['t0']<=t+.02] or [0])
                s0=' '.join(('*'+w['w']+'*' if i==act else w['w']) for i,w in enumerate(ch))
                put(fr,text(s0,sp.get('cap_size',104),'#fff',12,'BarlowCondensed-Black',None,sp.get('cap_hl','#ffd34d'),True,sp.get('cap_maxw',800)),sp.get('cap_x',510),y,.86+.14*back(q/.14)); break
        for f in sp.get('flashes',[]):
            q=t-f['t']
            if 0<=q<f.get('d',.25):
                a=f.get('a',.9)*(1-q/f.get('d',.25))**2; col=np.array(f.get('bgr',[255,255,255]),np.float32); fr=(fr*(1-a)+col*a).astype(np.uint8)
        for f in sp.get('fades',[]):   # to black [t0,t1,a0,a1]
            if f[0]<=t<f[1]: a=f[2]+(f[3]-f[2])*(t-f[0])/(f[1]-f[0]); fr=(fr*(1-a)).astype(np.uint8)
        return fr
def main():
    a=sys.argv; sp=json.load(open(a[1])); c=Comp(sp); g=lambda k,d:type(d)(a[a.index(k)+1]) if k in a else d
    if '--sheet' in a:
        n=g('--n',30); lo=g('--from',0.);hi=g('--to',float(c.dur)); cols=10; th=[]
        for i in range(n):
            t=lo+(hi-lo)*(i+.5)/n; f=cv2.resize(c.frame(t),(270,480),interpolation=cv2.INTER_AREA); cv2.putText(f,f'{t:.1f}',(4,16),0,.5,(0,255,255),1); th.append(f)
        while len(th)%cols:th.append(np.zeros((480,270,3),np.uint8))
        cv2.imwrite(g('--sheet',''),np.vstack([np.hstack(th[i:i+cols]) for i in range(0,len(th),cols)])); return
    out=a[2]; f0=int(g('--from',0.)*c.fps); f1=int(round(g('--to',float(c.dur))*c.fps)); au=sp.get('audio')
    cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(c.fps),'-i','-']+(['-i',au,'-c:a','aac','-b:a','256k','-ar','48000'] if au else [])
    cmd+=['-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset',g('--preset','medium'),'-crf',str(g('--crf',18)),'-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-shortest',out]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for n in range(f0,f1):p.stdin.write(c.frame(n/c.fps).tobytes())
    p.stdin.close(); p.wait()
    for k,v in c.c.items():
        if getattr(v,'over',0)>2:print('WARN clip ran out:',k,v.over,'frames')
if __name__=='__main__':main()
