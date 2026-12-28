import bpy, math, random, sys
R=random.Random(7); OUT=sys.argv[1]; PX=int(sys.argv[2]); SPP=int(sys.argv[3])
W,H=256,196
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; col=S.collection
def lin(h): 
    c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [((x+.055)/1.055)**2.4 if x>.04 else x/12.92 for x in c]+[1]
M={}
def mat(name,c,rough=.7,metal=0,var=.25,scale=.25,dirt='4a3f35',dirtk=.35,bump=.0,emit=0):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    g=n.new('ShaderNodeNewGeometry'); 
    def noise(sc,det=8,ro=.6):
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=det; t.inputs['Roughness'].default_value=ro; l.new(g.outputs['Position'],t.inputs['Vector']); return t
    def ramp(src,a,bb):
        r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=a; r.inputs[2].default_value=bb; l.new(src,r.inputs[0]); return r.outputs[0]
    def mix(f,a,bb):
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; 
        if hasattr(f,'node'): l.new(f,x.inputs[0])
        else: x.inputs[0].default_value=f
        for i,v in ((6,a),(7,bb)):
            if hasattr(v,'node'): l.new(v,x.inputs[i])
            else: x.inputs[i].default_value=v
        return x.outputs[2]
    base=lin(c); dark=[v*(1-var) for v in base[:3]]+[1]; light=[min(1,v*(1+var)) for v in base[:3]]+[1]
    a=mix(ramp(noise(scale).outputs[0],.3,.7),dark,light)
    a=mix(ramp(noise(2.2,6).outputs[0],.35,.75),a,mix(.5,a,dark))
    if dirtk:
        mm=n.new('ShaderNodeMath'); mm.operation='MULTIPLY'; mm.inputs[1].default_value=dirtk; l.new(ramp(noise(.09,12,.72).outputs[0],.5,.72),mm.inputs[0]); a=mix(mm.outputs[0],a,lin(dirt))
    l.new(a,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if bump:
        q=n.new('ShaderNodeBump'); q.inputs['Strength'].default_value=bump; q.inputs['Distance'].default_value=.3; l.new(noise(3,8).outputs[0],q.inputs['Height']); l.new(q.outputs[0],b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value=base; b.inputs['Emission Strength'].default_value=emit
    M[name]=m; return m
def mesh(name,v,f,m,smooth=False,bev=0):
    me=bpy.data.meshes.new(name); me.from_pydata([(x,-y,z) for x,y,z in v],[],f); me.validate(); o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(m)
    import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if smooth: 
        for p in me.polygons: p.use_smooth=len(p.vertices)==4
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return o
def box(x,y,w,h,z0,z1,m,bev=.15,ang=0):
    cx,cy=x+w/2,y+h/2; c,s=math.cos(ang),math.sin(ang); P=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]
    v=[(cx+c*a-s*b,cy+s*a+c*b,z) for z in (z0,z1) for a,b in P]
    return mesh('box',v,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,bev=bev)
def lathe(x,y,prof,m,n=48,cap=True):
    v=[(x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n),z) for r,z in prof for i in range(n)]
    f=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(len(prof)-1) for i in range(n)]
    if cap: f.append(tuple((len(prof)-1)*n+i for i in range(n)))
    return mesh('lathe',v,f,m,smooth=True)
def pipe(pts,r,m):
    c=bpy.data.curves.new('p','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(q[0],-q[1],q[2],1)
    c.materials.append(m); o=bpy.data.objects.new('p',c); col.objects.link(o)
conc=mat('conc','a5a39b',.9,0,.12,.12,'5c564c',.6,.25); asph=mat('asph','3b3c40',.92,0,.18,.4,'6b665c',.35,.4); white=mat('mark','d8d5c8',.8,0,.1,.6,'3b3c40',.5)
yellow=mat('gelb','d9a21e',.6,0,.1); steel=mat('steel','9aa1a6',.42,.75,.12,.5,'6b4a32',.35); dark=mat('dark','25282c',.6,.2); own=mat('own','2458b8',.42,.25,.12,.2,'33302c',.3)
grey=mat('grey','7f8c94',.45,.45,.14,.2,'5e4634',.45); tank=mat('tank','d5d6d2',.45,.1,.07,.3,'7a5c40',.45); rust=mat('rust','7b4a30',.85,.2,.3,.7); glass=mat('glas','2a4552',.08,.3,.1,.2,'25282c',0)
brick=mat('brick','8d5a48',.9,0,.2,.8); grass=mat('gras','56692f',1,0,.35,.35,'7a6a3e',.4,.8); earth=mat('erde','7d7046',1,0,.22,.06,'5c5a30',.7,.8); red=mat('rot','b03a26',.5,0,.1); oliv=mat('oliv','4d5533',.7,.1,.15); lightw=mat('weiss','c9ccca',.6,.1,.08)
# ground
box(-60,-60,W+120,H+120,-2,0,earth,0)
v=[];N=420
for i in range(N):   # frayed concrete yard
    t=i/N*4; e=int(t); u=t-e; x0,y0,x1,y1=20,22,234,172
    x,y=[(x0+(x1-x0)*u,y0),(x1,y0+(y1-y0)*u),(x1-(x1-x0)*u,y1),(x0,y1-(y1-y0)*u)][e]; v.append((x+R.uniform(-.45,.45),y+R.uniform(-.45,.45),.25))
mesh('yard',v,[tuple(range(N))],conc)
for x in range(32,234,12): box(x,23,.22,148,.2,.29,mat('fuge','6e6b63',.9),0)
for y in range(34,172,12): box(21,y,212,.22,.2,.29,M['fuge'],0)
for x,y,w,h in ((12,161,232,9.5),(126.5,19,8,143)): box(x-.7,y-.7,w+1.4,h+1.4,.1,.42,mat('bord','8f8c84',.9),0); box(x,y,w,h,.2,.5,asph,0)
for x in range(15,242,7): box(x,165.5,3.6,.5,.4,.54,white,0)
for y in range(24,158,7): box(130.2,y,.5,3.6,.4,.54,white,0)
for x,y,w,h in ((61,109,22,20),(206,95,22,14)): box(x-.6,y-.6,w+1.2,h+1.2,.1,.8,M['bord'],.1); box(x,y,w,h,.2,.95,grass,0)
def hall(x,y,w,h,z,m,saw=False):
    box(x,y,w,h,0,z,mat('wand','8c9095',.7,.1,.1,.3,'5b4c3e',.5)); 
    n=int(w/.8); vv=[];ff=[]   # corrugated double pitch roof
    rows=[(0,0),(h/2,h*.13),(h,0)]
    for j,(dy,dz) in enumerate(rows):
        for i in range(n*2+1): vv.append((x-.6+(w+1.2)*i/(n*2),y-.6+(h+1.2)*dy/h,z+dz+(.17 if i%2 else 0)))
    k=n*2+1
    for j in range(2):
        for i in range(k-1): ff.append((j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i))
    mesh('dach',vv,ff,m)
    zr=z+h*.13
    box(x-.6,y+h/2-.7,w+1.2,1.4,zr-.1,zr+.55,steel,.1)
    for i in range(int(w//11)):
        cx=x+5.5+i*11
        for s in (-1,1):   # skylights lying in the slope
            y0,y1=(h/2+s*h*.12),(h/2+s*h*.38); zz=lambda q:z+h*.13*(1-abs(q-h/2)/(h/2))+.32
            a,b=min(y0,y1),max(y0,y1); mesh('licht',[(cx-1.5,y+a,zz(a)),(cx+1.5,y+a,zz(a)),(cx+1.5,y+b,zz(b)),(cx-1.5,y+b,zz(b))],[(0,1,2,3)],glass)
            for e in (-1.6,1.45): mesh('rahmen',[(cx+e,y+a,zz(a)+.15),(cx+e+.2,y+a,zz(a)+.15),(cx+e+.2,y+b,zz(b)+.15),(cx+e,y+b,zz(b)+.15)],[(0,1,2,3)],lightw)
        lathe(cx+5.2,y+h/2,[(1,zr),(1,zr+1.4),(1.35,zr+1.5),(1.1,zr+2.2),(.3,zr+2.5)],steel,24)
    for i in range(3): 
        bx=x+4+R.random()*(w-12); by=y+h*(.12 if i%2 else .74); zb=z+h*.03; box(bx,by,3.6,2.6,zb,zb+2.6,lightw,.2); lathe(bx+1.8,by+1.3,[(1,zb+2.6),(1,zb+2.8)],dark,20)
    for i in range(3): gx=x+w*(i+.5)/3; box(gx-3,y+h-.2,6,.7,0,z*.55,dark,.05); box(gx-3.4,y+h+.4,6.8,2.2,z*.55,z*.55+.3,steel,.05)
hall(74,27,45,30,14,grey); hall(137,27,94,32,17,own); hall(137,66,94,25,14,mat('hell','96a2a9',.42,.45,.1,.2,'5e4634',.4)); hall(52,75,17,25,9,mat('silber','8f9698',.5,.4,.1))
# chimneys and cooling tower
for y in (31,44,57):
    lathe(28,y,[(4,0),(3.6,20),(3.1,34)],brick,40,False); lathe(28,y,[(3.25,29),(3.15,34.2),(2.5,34.2),(2.5,20)],red if y!=44 else lightw,40,True); lathe(28,y,[(2.45,24),(.1,24.1)],dark,24); lathe(28,y,[(5,0),(5,1),(4,1)],conc,32)
t=[(12.5,0),(10.6,8),(9.6,15),(9.7,19),(10.4,23)]; lathe(49,37,t,mat('turm','b4b1a8',.9,0,.1,.3,'5c564c',.55),72,False); lathe(49,37,[(10.4,23),(9.6,23),(8.9,18),(9,14),(9.6,8)],M['turm'],72,False); lathe(49,37,[(9.5,8),(.1,8.2)],mat('nass','3d4a4c',.3),48)
for i in range(12): a=i*math.pi/6; pipe([(49,37,8.8),(49+9.2*math.cos(a),37+9.2*math.sin(a),8.8)],.18,steel)
def silo(x,y,r,z,m,det=True):
    lathe(x,y,[(r,0),(r,z),(r*.97,z+.3),(r*.5,z+r*.2),(.4,z+r*.26)],m,48)
    lathe(x,y,[(r+.12,z*.45),(r+.12,z*.52)],steel,48,False); lathe(x,y,[(.7,z+r*.2),(.7,z+r*.26+.8)],steel,20)
    for i in range(16): a=i*math.pi/8; b=a+math.pi/8; rr=r*.98; pipe([(x+rr*math.cos(a),y+rr*math.sin(a),z+.3),(x+rr*math.cos(a),y+rr*math.sin(a),z+1.2),(x+rr*math.cos(b),y+rr*math.sin(b),z+1.2)],.07,yellow)
    pipe([(x,y,z+r*.26+.5),(x+r,y,z+.9)],.14,steel)
box(23,130,29,29,.2,1.1,M['bord'],.1); box(24,131,27,27,.3,1.15,conc,0)
for x,y,m in ((31,138,tank),(44.5,138,tank),(31,151.5,own),(44.5,151.5,tank)): silo(x,y,5.6,8,m)
for x,y in ((146,100),(158,100),(192,121),(203,121),(85,141)): box(x-5.2,y-5.2,10.4,10.4,.2,.8,M['bord'],.1); silo(x,y,4.1,6,tank)
# pipe rack
for d,m in ((0,steel),(1.1,tank),(2.2,rust),(3.3,steel)):
    pipe([(50,133+d,6),(110+d,133+d,6),(110+d,62,6),(110+d,57,6)],.42,m); pipe([(37+d*.4,130,4),(37+d*.4,62,4)],.35,m)
for x in range(56,110,9): box(x,132,.6,5.5,0,5.6,steel,0)
for y in range(66,132,9): box(109,y,5.5,.6,0,5.6,steel,0)
pipe([(49,49,3),(49,58,3),(74,58,3)],.8,rust)
# containers
C=[own,red,yellow,mat('gruen','2f6b43',.5,.2,.1),mat('blau','2d4f7a',.5,.2,.1),mat('orange','c4601f',.5,.2,.1)]
def cont(x,y,z,m,ang=0):
    box(x,y,7.2,2.7,z,z+2.7,m,.08,ang)
    for i in range(12): box(x+.35+i*.58,y+.12,.25,2.46,z+2.68,z+2.8,m,0)
for i in range(3):
    for j in range(3):
        for k in range(R.randint(1,3)): cont(92+i*7.7,150.5+j*3,.4+k*2.8,R.choice(C))
# trucks and tanks
def truck(x,y,m): box(x+1,y+.4,10,2.2,.8,1.4,dark,.1); box(x+9.6,y+.2,2.6,2.6,1,3.8,lightw,.3); box(x+10.9,y+.4,.9,2.2,2.6,3.6,glass,.1); cont(x+.6,y+.15,1.4,m)
for y,m in ((92.5,oliv),(96.5,own),(100.5,oliv)): truck(84,y,m)
def panzer(x,y):
    for s in (-1.75,1.05): box(x+s,y-4,.75,8,.4,1.5,dark,.3); 
    for s in (-1.75,1.05):
        for i in range(16): box(x+s-.03,y-3.9+i*.5,.81,.2,1.45,1.58,steel,0)
    box(x-1.1,y-3.8,2.2,7.6,.8,2.1,oliv,.25); lathe(x,y+.3,[(1.45,2.1),(1.3,3),(.9,3.2)],oliv,20); box(x-.9,y+.4,1.8,1.8,2.2,3.05,oliv,.2); pipe([(x,y-.6,2.7),(x,y-5.6,2.8)],.17,dark); lathe(x+.45,y+.6,[(.38,3.1),(.38,3.4)],dark,14); box(x-.6,y+2.5,1.2,.9,2.1,2.35,dark,.05)
for i in range(6): panzer(160+i*12.6,153)
panzer(223.5,139)
for i in range(7): box(153.6+i*12.6,146.5,.35,13,.28,.33,white,0)
for i in range(6): 
    x=144+i*5; box(x,113,.25,7,.28,.33,white,0)
    if i<5: box(x+1,114,2.6,5,.6,1.5,R.choice(C+[lightw,dark]),.4); box(x+1.25,115.3,2.1,2.5,1.5,2.2,glass,.3)
# lamps, fence
for x in list(range(28,126,24))+list(range(142,236,24)): pipe([(x,159,0),(x,159,7),(x,161.5,7.2)],.14,steel); box(x-.4,161,.8,1.5,7,7.3,lightw,.05)
# trees: many small leaf cards on a ball
leaf=[mat('l%d'%i,c,.8,0,.3,1.2,'2b3a18',.3) for i,c in enumerate(('3b5a24','4a6b2c','2f4c22','5d7a35'))]; protos=[]
for k in range(5):
    v=[];f=[]
    for b in range(9):
        ox,oy,oz,rr=R.gauss(0,.42),R.gauss(0,.42),R.uniform(.7,1.3),R.uniform(.35,.6)
        for i in range(420):
            a=R.uniform(0,6.283);z=R.uniform(-.6,1);q=math.sqrt(max(0,1-z*z));p=(ox+rr*q*math.cos(a),oy+rr*q*math.sin(a),oz+rr*z); s=.075; e=[[R.gauss(0,s) for _ in range(3)] for _ in range(4)]; n=len(v); v+=[tuple(p[t]+e_[t] for t in range(3)) for e_ in e]; f.append((n,n+1,n+2,n+3))
    o=mesh('baum',v,f,leaf[k%4]); o.hide_render=True; protos.append(o.data)
def baum(x,y,r): o=bpy.data.objects.new('b',R.choice(protos)); col.objects.link(o); o.location=(x,-y,0); o.scale=(r,r,r*1.1); o.rotation_euler[2]=R.uniform(0,6)
for x,y,r in ((66,122,4.6),(76,121,5),(74,115,4),(66,114,3),(79,126,3),(211,101,3.6),(218,100,4.2),(223,104,3.6),(214,105,3),(83,17,5),(115,177,5),(8,60,5),(9,71,4),(243,40,5),(246,52,4),(6,120,4.6),(247,120,5),(244,131,4),(30,182,4),(185,180,4.6),(194,184,3.6),(150,12,4.2)): baum(x,y,r)
for i in range(260):
    x,y=R.uniform(-5,W+5),R.uniform(-5,H+5)
    if not(17<x<237 and 19<y<175): baum(x,y,R.uniform(.35,1.1))
# light, camera
sun=bpy.data.lights.new('s','SUN'); sun.energy=4.6; sun.angle=.012; sun.color=(1,.93,.82); so=bpy.data.objects.new('s',sun); col.objects.link(so)
from mathutils import Vector; so.rotation_euler=Vector((1,-1,-1.35)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.6,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=W; c.clip_end=1000; co=bpy.data.objects.new('c',c); col.objects.link(co); co.location=(W/2,-H/2,300); S.camera=co
r=S.render; r.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.max_bounces=4; r.resolution_x=PX; r.resolution_y=round(PX*H/W); r.filepath=OUT
S.view_settings.view_transform='AgX'
try: S.view_settings.look='AgX - Medium High Contrast'
except Exception as e: print(e)
S.view_settings.exposure=.35
bpy.ops.render.render(write_still=True)
