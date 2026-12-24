# Monta la calle entera en Blender y fotografía cada fachada de frente (color con su luz)
import sys,json,os,time;sys.path.insert(0,'/root/bk')
from kit import *;import estilos as E
D=json.load(open('/root/z2/out/assets/calles/madrid.json'));PX=96
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def lat(s):f=max(0,min(len(D['x'])-1.001,(s+80)/4));i=int(f);return D['x'][i]+(D['x'][i+1]-D['x'][i])*(f-i)
def lee():
    L=[]
    for bi,b in enumerate(D['edif']):
        p=np.array(b['p'],float).reshape(-1,2);n=len(p);ar=sum(p[i][0]*p[(i+1)%n][1]-p[(i+1)%n][0]*p[i][1] for i in range(n));f=max(1,b['f'])
        for i in range(n):
            a,c=p[i],p[(i+1)%n]
            if ar<0:a,c=c,a   # recorrido antihorario: la normal exterior queda a la derecha
            d=c-a;w=np.hypot(*d);m=(a+c)/2
            if w<.3:continue
            if b['m'][i] and w>2.4 and b['v'][i]<f and -45<m[1]<345 and min(abs(a[0]-lat(a[1])),abs(c[0]-lat(c[1])))<13 and abs(d[1])>.55*w and f>=2:
                k=max(1,round(w/19));[L.append((bi,b,f,a+d*j/k,a+d*(j+1)/k,b['v'][i],1)) for j in range(k)]
            else:L.append((bi,b,f,a,c,b['v'][i],0))
    return L
T=lee()
FA=[]
def monta(solo=None):
    prev={-1:[],1:[]};est={}
    pri=sorted([t for t in T if t[6]],key=lambda t:(t[3][1]+t[4][1]))
    for i,(bi,b,f,a,c,v,_) in enumerate(pri):
        l=1 if a[0]>lat(a[1]) else -1;r=random.Random(bi*7+3)
        if bi not in est:est[bi]=E.elige(f,r,prev[l][-2:]);prev[l].append(est[bi][0])
        if solo is not None and i not in solo:FA.append(None);continue
        H=E.PB+(f-1)*E.PL;F=Fachada(a,c,H,i*13+5);F.f=f;F.bi=bi;F.lado=l;F.est=est[bi][0];est[bi][1](F);F.hecho(f'f{i}');FA.append(F)
    # volúmenes: medianeras, traseras y tejados
    for bi,b,f,a,c,v,pr in T:
        if pr:continue
        H=E.PB+(f-1)*E.PL-.1 if f>1 else 3.6;F=Fachada(a,c,H,bi);F.caja(0,F.W,0,H,-.3,0,E.revoco(['#b8a68c','#c4b8a0','#a88870'][bi%3],1.0));F.hecho('m')
def farola(x,y,on=True):
    G=Fachada((x-.5,y),(x+.5,y),5,1);m=liso('#4a1d1f',.35,.5);perf=[(0,.26),(.12,.26),(.16,.2),(.5,.19),(.56,.14),(.95,.12),(1.0,.075),(3.4,.05),(3.45,.1),(3.52,.1),(3.56,.05),(3.75,.05),(3.8,.12),(3.86,.13)]
    def rev(pf,mat,n=14):
        V=[G.P(0,0,0)];
        for (h0,r0),(h1,r1) in zip(pf,pf[1:]):
            for k in range(n):a0,a1=2*math.pi*k/n,2*math.pi*(k+1)/n;G.cara([(.5+math.cos(a0)*r0,h0,math.sin(a0)*r0),(.5+math.cos(a1)*r0,h0,math.sin(a1)*r0),(.5+math.cos(a1)*r1,h1,math.sin(a1)*r1),(.5+math.cos(a0)*r1,h1,math.sin(a0)*r1)],[(0,h0),(.1,h0),(.1,h1),(0,h1)],mat)
    rev(perf,m);rev([(3.86+.2-.2*math.cos(t),.2*math.sin(t)) for t in np.linspace(.2,math.pi,9)],luz('#ffcf90',14 if on else .3));q=G.hecho('farola');OC.extend(q)
    for z in q:
        if z.data.materials[0].name.startswith('luz'):z.visible_shadow=False
    if on:
        l=bpy.data.lights.new('l','POINT');l.energy=330;l.color=(1,.66,.34);l.shadow_soft_size=.22;o=bpy.data.objects.new('l',l);o.location=(x,y,4.12);o.visible_camera=False;S.collection.objects.link(o)
def arbol(x,y,k=1):
    r=random.Random(int(x*91+y*7));G=Fachada((x-.5,y),(x+.5,y),5,1);G.caja(.43,.57,0,2.1,-.07,.07,madera('#5a4a3a'));ho=MAT.get('hoja') or liso('#2c3a1c',.7);MAT['hoja']=ho
    for _ in range(int(1500*k)):
        a,b=r.uniform(0,6.28),math.acos(r.uniform(-1,1));R=1.45*k*r.uniform(.8,1);p=np.array([.5+R*math.sin(b)*math.cos(a),2.1+1.2*k+R*.85*math.cos(b),R*math.sin(b)*math.sin(a)]);e=np.array([r.gauss(0,1) for _ in range(3)]);e/=np.linalg.norm(e);g=np.cross(e,[r.gauss(0,1) for _ in range(3)]);g/=np.linalg.norm(g);e*=.13;g*=.09;G.cara([tuple(p-e),tuple(p+g),tuple(p+e),tuple(p-g)],[(0,0)]*4,ho)
    OC.extend(G.hecho('arbol'))
def suelo():
    G=Fachada((-70,0),(70,0),1,1);Q=lambda pts,m,uv=None:G.q.setdefault(m.name,([],[],[])) and None
    def pl(p,z,mat):
        V,F,U=G.q.setdefault(mat.name,([],[],[]));i=len(V);V+=[(a,b,z) for a,b in p];F.append(tuple(range(i,i+4)));U+=[(a,b) for a,b in p]
    pl([(-90,-90),(90,-90),(90,420),(-90,420)],-.02,suelo_losa())
    for s in np.arange(-60,360,4):
        a,b=lat(s),lat(s+4);pl([(a-4.2,s),(a+4.2,s),(b+4.2,s+4),(b-4.2,s+4)],0,suelo_adoquin());pl([(a-.17,s),(a+.17,s),(b+.17,s+4),(b-.17,s+4)],.004,suelo_losa('#a39d91',.17,.12))
        for k in(-1,1):pl([(a+k*4.2-.15,s),(a+k*4.2+.15,s),(b+k*4.2+.15,s+4),(b+k*4.2-.15,s+4)],.004,suelo_losa('#b8b2a6',.3,.5))
        if int(s)%12==0:pl([(a-4.2,s),(a+4.2,s),(a+4.2,s+.3),(a-4.2,s+.3)],.005,suelo_losa('#b8b2a6',.4,.3))
    G.hecho('suelo')
def lado_libre(s,k):return D['libre'][max(0,min(len(D['libre'])-1,round((s+80)/4)))][0 if k<0 else 1]
LAM=[];ARB=[];OC=[]
def mobiliario():
    k=1
    for i,s in enumerate(np.arange(-14,345,17.5)):
        k=-k;q=min(3.9,lado_libre(s,k)-2.1);x=lat(s)+k*q;on=random.Random(i).random()>.12;LAM.append((round(float(x),2),round(float(s),2),on));farola(x,s,on)
    for x,s in D['arboles']+[[lat(s)-3.6,s] for s in(66,73,136,143,150,222,229)]+[[lat(s)+3.3,s] for s in(197,204,211)]:
        if abs(x-lat(s))<25 and -45<s<345:ARB.append((x,s));arbol(x,s,.95)
def mundo(f=.3):
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;n=w.node_tree.nodes;l=w.node_tree.links;t=n.new('ShaderNodeTexEnvironment');t.image=bpy.data.images.load('/root/bk/hdri/venice.exr');bg=n['Background'];bg.inputs[1].default_value=f;c=n.new('ShaderNodeTexCoord');m=n.new('ShaderNodeMapping');m.inputs[2].default_value=(0,0,math.radians(200));l.new(c.outputs[0],m.inputs[0]);l.new(m.outputs[0],t.inputs[0]);h=n.new('ShaderNodeHueSaturation');h.inputs['Saturation'].default_value=.6;l.new(t.outputs[0],h.inputs['Color']);l.new(h.outputs[0],bg.inputs[0])
def ajusta(sp=32):
    S.render.engine='CYCLES';c=S.cycles;c.samples=sp;c.use_denoising=True;c.use_adaptive_sampling=True;c.adaptive_threshold=.05;c.adaptive_min_samples=6;c.max_bounces=4;c.diffuse_bounces=3;c.glossy_bounces=3;c.transparent_max_bounces=12;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=4;S.render.image_settings.file_format='OPEN_EXR';S.render.use_persistent_data=True;S.render.film_transparent=True
    
    for o in OC:o.visible_camera=False
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));S.collection.objects.link(cam);S.camera=cam;return cam
def dispara(cam,M,w,h,px,sal,py=None):
    from mathutils import Matrix;cam.matrix_world=Matrix(M);cam.data.type='ORTHO';W,H=round(w*px),round(h*px);S.render.resolution_x=W;S.render.resolution_y=H;cam.data.ortho_scale=max(w,h);S.render.filepath=sal;bpy.ops.render.render(write_still=True)
def foto_fachada(cam,F,sal,px=PX):
    h=F.H+.75;o=1.45;p=F.P(F.W/2,h/2,o);cam.data.clip_start=.001;cam.data.clip_end=30
    dispara(cam,((F.d[0],0,F.n[0],p[0]),(F.d[1],0,F.n[1],p[1]),(0,1,0,p[2]),(0,0,0,1)),F.W,h,px,sal)
def lee_exr(f):
    im=bpy.data.images.load(f,check_existing=False);im.colorspace_settings.name='Non-Color';w,h=im.size;a=np.empty(w*h*4,np.float32);im.pixels.foreach_get(a);bpy.data.images.remove(im);return a.reshape(h,w,4)[::-1]
def srgb(a):return np.where(a<.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055)
