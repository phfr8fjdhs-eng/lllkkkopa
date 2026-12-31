#!/usr/bin/env python3
"""make.py v1|v2|v3|v4 : voice times -> edit/<v>.json (picture) + edit/<v>.mix.json (sound). Video 1 also writes the avatar timeline."""
import json,sys,os
V=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S=V+'/capture/shots/'; F=V+'/voice/final/'
W,H=1080,1920; RED,GREEN,YEL='#e5383b','#1f9d55','#ffd34d'
class T:
    def __init__(s,v): s.v=v; s.clips=[];s.texts=[];s.words=[];s.voice=[];s.sfx=[];s.shakes=[];s.flashes=[];s.shades=[];s.rects=[];s.layers=[];s.fades=[];s.tl=[];s.music=[];s.cap_moves=[]
    def say(s,i,t,gain=0):
        d=json.load(open(f'{F}{s.v}_{i}.json')); s.voice.append(dict(file=f'{F}{s.v}_{i}.wav',t=round(t,3),gain=gain))
        for w in d['words']: q=list(w.values()) if isinstance(w,dict) else w; s.words.append(dict(w=q[0],t0=round(t+q[1],3),t1=round(t+q[2],3)))
        return t+d['duration']
    def clip(s,f,t0,t1,i=0,speed=1,**k): s.clips.append(dict(file=f if f[0]=='/' else S+f+'.mp4',t0=t0,t1=t1,**{'in':i},speed=speed,**k))
    def text(s,x,t0,t1,y,**k): s.texts.append(dict(text=x,t0=t0,t1=t1,y=y,**k))
    def fx(s,n,t,g=0,**k): s.sfx.append(dict(file=n,t=round(max(0,t),3),gain=g,**k))
    def boom(s,t,a=40,d=1.1,fl=.95): s.shakes.append(dict(t=t,d=d,a=a)); s.flashes.append(dict(t=t,d=.45,a=fl,bgr=[225,240,255]))
    def end(s,t,dur,sub='free in your browser'):
        s.cap_moves.append(dict(t0=t,t1=dur+1,y=None)); s.shades.append(dict(t0=t,t1=dur,g=[0,1920,.62,.62])); s.text('GRENZLAND',t,dur,640,size=190,anim='slam',out=False,maxw=860); s.text(sub,t+.25,dur,800,size=84,fill=YEL,anim='up',out=False)
        s.text('Link in bio',t+.6,dur,930,size=70,bg=RED,stroke=0,anim='pop',out=False)
    def save(s,dur,**k):
        dur=round(dur*30)/30; sp=dict(duration=dur,fps=30,audio=f'{V}/edit/{s.v}.wav',**{n:getattr(s,n) for n in 'clips texts words shakes flashes shades rects layers fades cap_moves'.split()},**k)
        json.dump(sp,open(f'{V}/edit/{s.v}.json','w'),indent=1); json.dump(dict(duration=dur,voice=s.voice,music=s.music,sfx=s.sfx),open(f'{V}/edit/{s.v}.mix.json','w'),indent=1)
        json.dump(dict(duration=dur,voice=s.voice,music=[],sfx=[]),open(f'{V}/edit/{s.v}.vo.json','w')); json.dump(s.tl,open(f'{V}/edit/{s.v}.tl.json','w')); json.dump(s.words,open(f'{V}/edit/{s.v}.words.json','w')); print(s.v,dur)
def v1():
    s=T('v1'); G=[0,830,1080,1090]; R=lambda f,a,b,i=0,sp=1,**k:s.clip(f,a,b,i,sp,rect=G,**k); A=lambda t,**k:s.tl.append(dict(t=round(t,2),**k))
    a=s.say('a',.12); A(0,emotion='excited',look='camera',gesture='fist',gdur=1.3); A(1.5,emotion='smug',look='camera')
    b0=a+.25; R('v1_a',0,b0,.35,(3.95-.35)/b0); s.fx('whoosh_4_zoom',1.0,-6)
    b=s.say('b',b0+.2); A(b0,emotion='happy',look='game',gesture='typing',gdur=1.1); A(b0+1.3,emotion='smug',look='camera'); c0=b+.2; R('v1_b',b0,c0,.6,min(2.6,7.3/(c0-b0)))
    c=s.say('c',c0+.15); A(c0,emotion='laugh',look='camera',gesture='wave',gdur=1.3); d0=c+.3; R('v1_c2',c0,d0,1,min(3.4,7.8/(d0-c0)),punch=.08); s.fx('whoosh_1_fast',c0-.1,-6)
    e=s.say('c2',d0+.1); A(d0,emotion='laugh',look='camera',gesture='wave',gdur=1.4); f0=e+.25; R('v1_c',d0,f0,.6,min(3.4,8.2/(f0-d0)),punch=.08); s.fx('whoosh_1_fast',d0-.1,-6)
    # the turn
    stop=f0; s.fx('record_scratch',f0,-4); A(f0,emotion='focused',look='game'); d=s.say('d',f0+.55); A(f0+1.2,emotion='shocked',look='game'); d2=s.say('d2',d+.12); A(d+.1,emotion='shocked',look='camera',gesture='handsup',gdur=1.6)
    g0=d2+.2; R('v1_d',f0,g0,.4,min(2,8.4/(g0-f0)),zoom=[1.0,1.12]); s.shakes.append(dict(t=d+.1,d=.9,a=14)); s.fx('air_raid_siren',f0+.5,-15,dur=g0-f0-.3,duck_music=0)
    # plan B
    h=s.say('e',g0+.35); A(g0,emotion='smug',look='camera'); A(h,emotion='smug',look='game'); n0=h+1.1; R('v1_e',g0,n0,.5,min(1.5,3.6/(n0-g0))); lt=g0+.4; s.fx('missile_launch',lt+.3,-7)
    bang=n0+1.0; R('v1_f',n0,bang+3.0,round(2.27-1.0,2)); s.fx('nuke_prehit_suck',bang,-4,align='hit'); s.fx('nuke_explosion',bang,3); s.boom(bang,46,1.4); A(bang-.05,emotion='shocked',look='game',gesture='handsup',gdur=1.0)
    k0=bang+1.35; k=s.say('f',k0); A(k0+.2,emotion='shocked',look='camera'); m0=k+.6
    for q in s.clips:
        if q['file'].endswith('v1_f.mp4'): q['t1']=m0
    # aftermath
    m=s.say('g',m0+.95); A(m0,emotion='neutral',look='game'); A(m0+.8,emotion='neutral',look='camera',gesture='facepalm',gdur=2); z0=m+.45; R('v1_g',m0,z0+3.4,.2,min(1.25,5.7/(z0+3.4-m0))); s.fx('fail_trombone',m0+.05,-13)
    z=s.say('h',z0+.1); A(z0,emotion='happy',look='camera',gesture='point',dir='down',gdur=2.2); dur=z+.7
    s.clips.append(dict(file=V+'/avatar/out/v1_room.mp4',t0=0,t1=dur+1,rect=[0,0,1080,830],cy=.44)); s.rects.append(dict(t0=0,t1=dur,r=[0,826,1080,8],bgr=[77,211,255]))
    s.text('he had a *PLAN*',0,z0,830,size=118,anim='none',out=False); s.text('AI voice, virtual streamer',0,3.2,742,size=34,stroke=5,anim='none')
    s.text('GRENZLAND',z0,dur,830,size=150,anim='slam',out=False); s.text('free in your browser, link in bio',z0+.3,dur,960,size=62,bg=RED,stroke=0,anim='pop',out=False)
    s.music=[dict(file='funny',**{'in':8.533},gain=-1,duck_db=9,tape_stop=round(f0,2)),dict(file='tension',t=round(f0+.4,2),**{'in':round(62.4-(bang-f0-.4-.45),2)},out=round(bang-.45,2),gain=-3,duck_db=8),dict(file='funny',t=round(m0+.8,2),**{'in':42.667},gain=-4,duck_db=9,fade_out=.8)]
    s.save(dur,cap_y=1140)
def tag(s,x,col,t0,t1): s.text(x,t0,t1,345,size=96,bg=col,stroke=0,anim='slam')
def v2():
    s=T('v2'); a=s.say('a',.1); t=a+.3; s.clip('v2_0',0,t,0,5.6/t,zoom=[1.05,1.15]); s.text('3 MISTAKES',0,t,390,size=170,fill='#ff5a5f',anim='none'); s.fx('meme_boom',.0,-5); s.fx('whoosh_2_medium',t,-5,align='hit')
    def pair(n,i,j,x,y,ix,iy,ex,t,hold=.9,label='RIGHT'):
        w=s.say(i,t+.25); t1=w+hold; s.clip(x,t,t1,ix,(ex-ix)/(t1-t),punch=.1); tag(s,f'MISTAKE {n}',RED,t,t1); s.text('WRONG',t1-hold,t1,620,size=170,fill='#ff5a5f',rot=-.1,anim='slam'); s.fx('meme_boom',t1-hold,-7); s.fx('sub_boom',t+.02,-8)
        w=s.say(j,t1+.2); t2=w+.55; s.clip(y,t1,t2,iy,(ex-iy)/(t2-t1),punch=.08); tag(s,'DO THIS',GREEN,t1,t2); s.fx('ding',t1+.02,-9); return t2
    t=pair(1,'b','b2','v2_1x','v2_1y',1.2,.3,7.8,t); s.fx('whoosh_1_fast',t,-6,align='hit')
    t=pair(2,'c','c2','v2_2x','v2_2y',2.4,1,8.8,t); s.fx('whoosh_1_fast',t,-6,align='hit')
    p=t; n3=len(s.clips); t=pair(3,'d','d2','v2_3x','v2_3y',0,0,5.8,t,.9); s.fx('ka_ching',t-1.1,-8)
    q=s.clips[n3]; m=q['t0']+(q['t1']-q['t0'])*.55; o=q['t1']; q.update(t1=m,zoom=[1,1.35],cy=.42); s.clips.insert(n3+1,dict(file=S+'v1_d.mp4',t0=m,t1=o,**{'in':1.2},speed=round(5.2/(o-m),2),punch=.12)); s.fx('explosion_3_tight',m,-8)
    e=s.say('e',t+.3); z=max(e+1.9,t+4.4); tl=json.load(open(F+'v2_f.json'))['duration']+1.25; s.clip('v2_9',t,z,.3,(11.6-.3)/(z+tl-t)); s.fx('riser_3s',e+.4,-9,align='hit'); s.fx('cinematic_hit',e+.45,-6)
    q=s.say('f',z+.15); dur=q+.9; s.clip('v2_9',z,dur+.1,.3+(z-t)*(11.3/(z+tl-t)),11.3/(z+tl-t)); s.end(z,dur,'free, no download'); s.fx('cinematic_hit',z,-8)
    drop=e+.45; s.music=[dict(file='hype',**{'in':5.8667},out=round(t+.2,2),gain=-3,duck_db=10,fade_out=.15),dict(file='epic',t=round(max(t+.2,drop-6.4),2),**{'in':round(12.8-(drop-max(t+.2,drop-6.4)),2)},gain=-1,duck_db=7,fade_out=.9)]
    s.save(dur)
def v3():
    s=T('v3'); a=s.say('a',.1); t=a+.25
    cuts=[('v3_7b',1.25,1),('v3_5',5.0,1),('v3_3',2,1.5),('v3_6b',5.1,1),('v3_4',4,1.5)]; L=t/len(cuts)
    for i,(f,q,sp) in enumerate(cuts): s.clip(f,i*L,(i+1)*L,q,sp,punch=.14); s.fx('whoosh_1_fast',i*L,-9,align='hit') if i else None
    s.fx('explosion_1',.12,-6); s.boom(.12,22,.5,.3)
    s.text('THIS IS A *BROWSER GAME*',0,t,380,size=120,anim='none',maxw=820)
    def lv(n,i,f,a0,a1,hold,x,snd=(),**k):
        nonlocal t
        w=s.say(i,t+.15); t1=max(w+hold,t+2.3); s.clip(f,t,t1,a0,(a1-a0)/(t1-t),punch=.12,**k); s.text(f'LEVEL {n}',t,t1,345,size=130,fill=YEL,anim='slam'); s.fx('sub_boom',t,-6)
        for nm,dt,g in snd: s.fx(nm,t+dt,g)
        t0=t; t=t1; return t0,t1
    lv(1,'b','v1_a',2.0,3.95,.3,'')
    lv(2,'c','v3_2',.2,3.6,.4,'',[('coin',.1,-9),('ka_ching',1.0,-10)])
    lv(3,'d','v3_3',1,5,.5,'',[('train_horn',.3,-19),('naval_gun',1.2,-10)])
    lv(4,'e','v3_4',1.2,7.6,.9,'',[('machine_gun_real',.6,-13),('explosion_3_tight',1.5,-9)])
    t0,t1=t,None; w=s.say('f',t+.15); t1=w+2.6; sp=6.2/(t1-t); s.clip('v3_5',t,t1,.9,sp,punch=.1); s.text('LEVEL 5',t,t1,345,size=130,fill=YEL,anim='slam'); s.fx('sub_boom',t,-6); s.fx('jet_flyby',t+.2,-9); x=t+(5.0-.9)/sp; s.fx('explosion_2',x,-4); s.fx('explosion_1',x+.35,-6); s.shakes.append(dict(t=x,d=.8,a=22)); t=t1
    w=s.say('g',t+.15); t1=w+3.4; sp=5.6/(t1-t); s.clip('v3_6b',t,t1,2.6,sp,punch=.1); s.text('LEVEL 6',t,t1,345,size=130,fill='#ff5a5f',anim='slam'); s.fx('sub_boom',t,-5); s.fx('nuke_warning_beep',t+.1,-14)
    x=t+(5.17-2.6)/sp; s.fx('explosion_2',x,0); s.boom(x,30,.9,.5); t=t1
    l0=t; w=s.say('h',t+1.5); bang=w+1.25; cut=bang-.75; s.clip('v3_7a',l0,cut,1.0,min(1.6,5.4/(cut-l0))); s.text('LEVEL 7',l0,bang-.1,345,size=130,fill=YEL,anim='slam'); s.fx('missile_launch',l0+.1,-6)
    s.clip('v3_7b',cut,bang+3.3,.62,1); s.fx('nuke_prehit_suck',bang,-4,align='hit'); s.fx('nuke_explosion',bang,4); s.boom(bang,52,1.6)
    t=bang+3.3; z=s.say('i',t+.15); dur=z+.8; s.clip('v3_7c',t,dur+.1,.6,round(min(1.2,5.2/(dur+.1-t)),2)); s.end(t,dur,'free. no download.')
    s.music=[dict(file='epic',**{'in':6.4},out=round(l0+.1,2),gain=-1,duck_db=9,fade_out=.1),dict(file='tension',t=round(l0,2),**{'in':round(62.4-(bang-.75-l0),2)},out=round(bang-.7,2),gain=-2,duck_db=7),dict(file='epic',t=round(t,2),**{'in':12.8},gain=-3,duck_db=9,fade_out=.8)]
    s.save(dur)
EN={'KP':'North Korea','KR':'South Korea','MX':'Mexico','UZ':'Uzbekistan','SA':'Saudi Arabia','IR':'Iran','PL':'Poland','US':'USA','BR':'Brazil','CA':'Canada','IN':'India','AQ':'Antarctica','KG':'Kyrgyzstan','KZ':'Kazakhstan','AU':'Australia','CN':'China','RU':'Russia','DZ':'Algeria','TW':'Taiwan','MN':'Mongolia','AR':'Argentina','EG':'Egypt','LY':'Libya','GB':'UK','NL':'Netherlands','UA':'Ukraine','TR':'Turkey'}
def v4():
    s=T('v4'); d=json.load(open(S+'v4.top.json')); fr=d['frames']; fps=d['fps']; n=len(fr)/fps; dur=n+2.6
    s.clip('v4',0,dur+.1,0,1); s.shades.append(dict(t0=0,t1=dur,g=[0,760,.72,.0]))
    s.text('160+ COUNTRIES. *NO RULES.*',0,n,325,size=104,anim='none',out=False)
    miss=set(); step=max(1,int(round(fps/3))); prev=[None]*3
    for i in range(0,len(fr),step):
        t0=i/fps; t1=min(n,(i+step)/fps)
        for r,p in enumerate(fr[i]['top'][:3]):
            nm=EN.get(p['flag']); 
            if not nm: miss.add((p['flag'],p['name'])); nm=p['name']
            c=[int(v) for v in p['color'][4:-1].split(',')]; y=440+r*92; w=int(60+min(1,p['share']/max(1e-6,fr[-1]['top'][0]['share']))*540)
            s.rects.append(dict(t0=t0,t1=t1,r=[150,y-38,w,76],bgr=c[::-1])); s.texts.append(dict(text=f"{r+1}. {nm}  {p['share']*100:.1f}%",t0=t0,t1=t1,x=480,y=y,size=62,anim='none',out=False,stroke=8))
    w=fr[-1]['top'][0]; s.text(f"{EN.get(w['flag'],w['name'])} leads after {fr[-1]['min']:.0f} minutes",n,dur,700,size=84,fill=YEL,anim='slam',out=False); s.text('Which country next? Comment!',n+.4,dur,840,size=72,bg=RED,stroke=0,anim='pop',out=False); s.text('GRENZLAND, free in your browser',n+.8,dur,980,size=58,anim='up',out=False)
    s.fx('cinematic_hit',n,-3); s.fx('whoosh_4_zoom',.1,-8); s.music=[dict(file='epic',**{'in':round(12.8-6.4,2)},gain=0,duck_db=0,fade_out=.8)]; print('missing',miss); s.save(dur)
if __name__=='__main__': [globals()[a]() for a in sys.argv[1:]]
