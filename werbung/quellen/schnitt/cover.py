import subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
F='edit/fonts/'; import glob; fn=[f for f in glob.glob(F+'*.ttf') if 'Black' in f or 'ExtraBold' in f] or glob.glob(F+'*.ttf')
def fr(f,t):
    r=subprocess.run(['ffmpeg','-v','error','-ss',str(t),'-i',f,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return Image.fromarray(np.frombuffer(r,np.uint8).reshape(1920,1080,3))
def cover(im,lines,out):
    d=ImageDraw.Draw(im)
    for s,y,size,col in lines:
        f=ImageFont.truetype(fn[0],size)
        while d.textlength(s,font=f)>960: size-=4; f=ImageFont.truetype(fn[0],size)
        d.text((540,y),s,font=f,fill=col,anchor='mm',stroke_width=max(10,size//10),stroke_fill='#101318')
    im.save(out,quality=92)
W='white';Y='#ffd23f';R='#ff4d57'
r=subprocess.run(['ffmpeg','-v','error','-ss','10.7','-i','avatar/out/v1_room.mp4','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
w,h=map(int,subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0','avatar/out/v1_room.mp4']).decode().strip().split(','))
a=Image.fromarray(np.frombuffer(r,np.uint8).reshape(h,w,3)).resize((1080,round(h*1080/w))); im=fr('capture/shots/v1_d.mp4',4); im.paste(a.crop((0,0,1080,min(a.height,960))),(0,0))
cover(im,[('I PLAYED AS',960,150,W),('SWITZERLAND',1110,190,Y)],'out/cover/1_streamer_switzerland.jpg')
cover(fr('capture/shots/v2_0.mp4',3),[('3 MISTAKES',820,210,R),('THAT KILL YOU',1010,150,W)],'out/cover/2_three_mistakes.jpg')
cover(fr('capture/shots/v3_6b.mp4',5.3),[('THIS IS A',1330,130,W),('BROWSER GAME',1480,180,Y)],'out/cover/3_seven_levels.jpg')
cover(fr('capture/shots/v4.part.mp4',7),[('EVERY COUNTRY',820,170,Y),('NO RULES',1000,190,W)],'out/cover/4_all_countries.jpg')
S=Image.new('RGB',(4*400,711)); 
for i,f in enumerate(sorted(glob.glob('out/cover/*.jpg'))): S.paste(Image.open(f).resize((400,711)),(i*400,0))
S.save('out/chk/cov.jpg')
