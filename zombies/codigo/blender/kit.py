# Herramientas para modelar fachadas en Blender: cajas, huecos, materiales y la malla ligera que usará el juego
import bpy,math,random
import numpy as np
TX='/root/bk/tex/'
MAT={}
def nt(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;n.clear();return m,n,m.node_tree.links
def lin(h):
    h=h.lstrip('#');return tuple(((int(h[i:i+2],16)/255)**2.2) for i in(0,2,4))+(1,)
class N:
    "atajo para enlazar nodos"
    def __init__(s,name):s.m,s.n,s.l=nt(name);s.out=s.n.new('ShaderNodeOutputMaterial');s.uv=s.n.new('ShaderNodeUVMap')
    def a(s,t,inp={},**p):
        x=s.n.new('ShaderNode'+t)
        for k,v in p.items():setattr(x,k,v)
        for k,v in inp.items():
            if isinstance(v,bpy.types.NodeSocket):s.l.new(v,x.inputs[k])
            else:x.inputs[k].default_value=v
        return x
    def esc(s,x,y,ox=0):return s.a('Mapping',{0:s.uv.outputs[0],3:(x,y,1),1:(ox,0,0)}).outputs[0]
    def mix(s,f,a,b,t='MIX'):
        x=s.n.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=t
        for i,v in((0,f),(6,a),(7,b)):
            if isinstance(v,bpy.types.NodeSocket):s.l.new(v,x.inputs[i])
            else:x.inputs[i].default_value=v
        return x.outputs[2]
    def ruido(s,x,y,sc=1,det=5,a=.35,b=.65,ox=0):
        t=s.a('TexNoise',{'Vector':s.esc(x,y,ox),'Scale':sc,'Detail':det});return s.a('MapRange',{0:t.outputs[0],1:a,2:b}).outputs[0]
    def foto(s,f,m,dato=False):
        im=bpy.data.images.load(TX+f,check_existing=True)
        if dato:im.colorspace_settings.name='Non-Color'
        return s.a('TexImage',{0:s.esc(1/m,1/m)},image=im).outputs[0]
    def suciedad(s,c,f=.55):
        # chorretones verticales, manchas grandes y zócalo sucio
        ch=s.ruido(2.2,.16,1,6,.5,.78);c=s.mix(s.a('Math',{0:ch,1:f},operation='MULTIPLY').outputs[0],c,(.09,.078,.066,1),'MIX' )if f>.7 else s.mix(s.a('Math',{0:ch,1:f}, operation='MULTIPLY').outputs[0],c,(.42,.38,.34,1),'MULTIPLY')
        c=s.mix(s.ruido(.35,.35,1,4,.3,.8),c,(.72,.69,.66,1),'MULTIPLY')
        y=s.a('SeparateXYZ',{0:s.uv.outputs[0]}).outputs[1];z=s.a('MapRange',{0:y,1:0,2:.9,3:.75,4:0}).outputs[0];return s.mix(z,c,(.38,.34,.31,1),'MULTIPLY')
    def fin(s,c,rough=.85,bump=None,dist=.004,metal=0,nor=None,spec=.3):
        inp={'Base Color':c,'Roughness':rough,'Metallic':metal,'Specular IOR Level':spec}
        if bump is not None:inp['Normal']=s.a('Bump',{'Height':bump,'Distance':dist,'Strength':1.0}).outputs[0]
        if nor is not None:inp['Normal']=s.a('NormalMap',{'Color':nor,'Strength':1.0}).outputs[0]
        p=s.a('BsdfPrincipled',inp);s.l.new(p.outputs[0],s.out.inputs[0]);MAT[s.m.name]=s.m;return s.m
def memo(f):
    def g(*a):
        k=f.__name__+'|'+'|'.join(map(str,a));return MAT.get(k) or f(k,*a)
    return g
@memo
def ladrillo(k,c1,c2,mort='#a59c8f',suc=.5):
    s=N(k);b=s.a('TexBrick',{'Vector':s.uv.outputs[0],'Color1':lin(c1),'Color2':lin(c2),'Mortar':lin(mort),'Scale':1,'Mortar Size':.0055,'Mortar Smooth':.25,'Bias':-.1,'Brick Width':.25,'Row Height':.062})
    c=s.mix(s.ruido(4,16,1,2,.35,.7),b.outputs[0],(.6,.56,.56,1),'MULTIPLY');c=s.mix(.35,c,s.foto('floor.concrete_0_diffjpg.webp',1.3),'OVERLAY');h=s.a('Math',{0:s.ruido(30,60,1,3,0,1),1:.35,2:s.a('Math',{0:1,1:b.outputs[1]},operation='SUBTRACT').outputs[0]},operation='MULTIPLY_ADD').outputs[0]
    return s.fin(s.suciedad(c,suc),.88,h,.006)
@memo
def revoco(k,c,suc=.6):
    s=N(k);f=s.foto('wall.plaster-white_0_diffjpg.webp',2.2);f=s.a('RGBToBW',{0:f}).outputs[0];f=s.a('MapRange',{0:f,1:.25,2:.75,3:.72,4:1.12}).outputs[0]
    x=s.mix(1.0,lin(c),f,'MULTIPLY');x=s.mix(s.ruido(.9,.7,1,7,.52,.74,3),x,(.8,.77,.72,1),'MULTIPLY')
    # desconchones
    d=s.ruido(1.1,1.1,1,9,.70,.715,9);x=s.mix(d,x,lin('#8d8274'));return s.fin(s.suciedad(x,suc),.92,s.ruido(45,45,1,4,0,1),.0025)
@memo
def piedra(k,c,w=.9,h=.6):
    s=N(k);b=s.a('TexBrick',{'Vector':s.uv.outputs[0],'Color1':lin(c),'Color2':tuple(v*.8 for v in lin(c)[:3])+(1,),'Mortar':(.05,.047,.043,1),'Scale':1,'Mortar Size':.003,'Mortar Smooth':.1,'Brick Width':w,'Row Height':h})
    x=s.mix(s.ruido(160,160,1,2,.42,.6),b.outputs[0],(.55,.53,.52,1),'MULTIPLY');x=s.mix(.5,x,s.foto('floor.stone_0_diffjpg.webp',2.4),'SOFT_LIGHT');return s.fin(s.suciedad(x,.45),.5,s.a('Math',{0:1,1:b.outputs[1]},operation='SUBTRACT').outputs[0],.004)
@memo
def liso(k,c,r=.5,metal=0,suc=.3):
    s=N(k);x=s.mix(s.ruido(3,1.5,1,6,.4,.75),lin(c),tuple(v*.62 for v in lin(c)[:3])+(1,));return s.fin(x if not suc else s.mix(s.ruido(5,.4,1,5,.55,.8),x,(.6,.52,.45,1),'MULTIPLY'),r,s.ruido(25,25,1,3,0,1),.0008,metal)
@memo
def hormigon(k,c='#a8a298'):
    s=N(k);return s.fin(s.suciedad(s.mix(1.0,lin(c),s.mix(.6,(1,1,1,1),s.foto('wall.concrete_0_diffjpg.webp',2.5),'MULTIPLY'),'MULTIPLY'),.85),.9,s.ruido(35,35,1,5,0,1),.003)
@memo
def madera(k,c):
    s=N(k);t=s.a('TexImage',{0:s.a('Mapping',{0:s.uv.outputs[0],2:(0,0,math.pi/2),3:(1.2,1.2,1)}).outputs[0]},image=bpy.data.images.load(TX+'timber.grey-oak_0_diffjpg.webp',check_existing=True)).outputs[0];return s.fin(s.mix(1.0,s.mix(.9,lin(c),t,'OVERLAY'),(1,1,1,1),'MULTIPLY'),.55,s.a('RGBToBW',{0:t}).outputs[0],.002)
@memo
def tela(k,c1,c2,p=.24):
    s=N(k);w=s.a('Math',{0:s.a('Math',{0:s.a('SeparateXYZ',{0:s.uv.outputs[0]}).outputs[0],1:1/p},operation='MULTIPLY').outputs[0]},operation='FRACT').outputs[0];w=s.a('Math',{0:w,1:.5},operation='GREATER_THAN').outputs[0];x=s.mix(w,lin(c1),lin(c2));x=s.mix(s.ruido(1.5,3,1,5,.4,.75),x,(.55,.5,.45,1),'MULTIPLY')
    d=s.a('BsdfDiffuse',{0:x});t=s.a('BsdfTranslucent',{0:x});m=s.a('MixShader',{0:.35,1:d.outputs[0],2:t.outputs[0]});s.l.new(m.outputs[0],s.out.inputs[0]);MAT[k]=s.m;return s.m
@memo
def vidrio(k,t=.1):
    s=N(k);fr=s.a('Fresnel',{'IOR':1.6}).outputs[0];f=s.a('Math',{0:fr,1:t},operation='ADD').outputs[0];nz=s.a('Bump',{'Height':s.ruido(1.2,1.2,1,1,0,1),'Distance':.012}).outputs[0];g=s.a('BsdfGlossy',{0:(.9,.95,1,1),1:.02,'Normal':nz});m=s.a('MixShader',{0:f,1:s.a('BsdfTransparent',{0:(.82,.88,.88,1)}).outputs[0],2:g.outputs[0]});s.l.new(m.outputs[0],s.out.inputs[0]);MAT[k]=s.m;return s.m
@memo
def luz(k,c,e):
    s=N(k);s.l.new(s.a('Emission',{0:lin(c),1:e}).outputs[0],s.out.inputs[0]);MAT[k]=s.m;return s.m
@memo
def cortina(k,c,e=0):
    s=N(k);w=s.a('TexWave',{'Vector':s.uv.outputs[0],'Scale':3.2,'Distortion':1.5,'Detail':2}).outputs[1];x=s.mix(w,lin(c),tuple(v*.55 for v in lin(c)[:3])+(1,));p=s.a('BsdfPrincipled',{'Base Color':x,'Roughness':1,'Emission Color':x,'Emission Strength':e});s.l.new(p.outputs[0],s.out.inputs[0]);MAT[k]=s.m;return s.m
@memo
def teja(k):
    s=N(k);x=s.mix(s.ruido(5,3,1,3,.3,.7),lin('#a4593c'),lin('#6d4433'));return s.fin(s.mix(s.ruido(9,9,1,6,.5,.7,4),x,lin('#7a7060')),.9)
@memo
def suelo_adoquin(k):
    s=N(k);b=s.a('TexBrick',{'Vector':s.a('Mapping',{0:s.uv.outputs[0],2:(0,0,0)}).outputs[0],'Color1':lin('#a08a84'),'Color2':lin('#7d7472'),'Mortar':lin('#4a443f'),'Scale':1,'Mortar Size':.004,'Mortar Smooth':.3,'Bias':0,'Brick Width':.2,'Row Height':.1});x=s.mix(s.ruido(2,2,1,6,.35,.75),b.outputs[0],(.62,.58,.56,1),'MULTIPLY');x=s.mix(.5,x,s.foto('floor.concrete_0_diffjpg.webp',1.1),'OVERLAY');x=s.mix(s.ruido(6,6,1,3,.73,.76,2),x,(.12,.11,.1,1));h=s.a('Math',{0:s.ruido(40,40,1,4,0,1),1:.3,2:s.a('Math',{0:1,1:b.outputs[1]},operation='SUBTRACT').outputs[0]},operation='MULTIPLY_ADD').outputs[0];return s.fin(x,.72,h,.006)
@memo
def suelo_losa(k,c='#a9a39a',w=.6,h=.4):
    s=N(k);b=s.a('TexBrick',{'Vector':s.uv.outputs[0],'Color1':lin(c),'Color2':tuple(v*.72 for v in lin(c)[:3])+(1,),'Mortar':(.05,.045,.04,1),'Scale':1,'Mortar Size':.004,'Mortar Smooth':.2,'Brick Width':w,'Row Height':h});x=s.mix(s.ruido(140,140,1,2,.4,.62),b.outputs[0],(.55,.53,.52,1),'MULTIPLY');x=s.mix(s.ruido(1.5,1.5,1,6,.4,.75),x,(.66,.62,.58,1),'MULTIPLY');return s.fin(x,.6,s.a('Math',{0:1,1:b.outputs[1]},operation='SUBTRACT').outputs[0],.006)

import glob
FU={}
def fuente(p):
    if p not in FU:FU[p]=bpy.data.fonts.load(p)
    return FU[p]
class Fachada:
    "local: u a la derecha (vista desde la calle), h arriba, o hacia fuera"
    def __init__(s,A,B,H,seed):
        s.A=np.array(A,float);s.B=np.array(B,float);d=s.B-s.A;s.W=float(np.hypot(*d));s.d=d/s.W;s.n=np.array([s.d[1],-s.d[0]]);s.H=H;s.r=random.Random(seed);s.q={};s.j=[];s.txt=[];s.luces=[]
    def P(s,u,h,o):p=s.A+s.d*u+s.n*o;return(p[0],p[1],h)
    def cara(s,pts,uv,mat):V,F,U=s.q.setdefault(mat.name,([],[],[]));i=len(V);V+=[s.P(*p) for p in pts];F.append(tuple(range(i,i+len(pts))));U+=uv
    def J(s,pts,k=1.0,uv=None):s.j.append((pts,k,uv))
    def caja(s,u0,u1,h0,h1,o0,o1,mat,j=0,k=1.0):
        a=[(u0,h0,o1),(u1,h0,o1),(u1,h1,o1),(u0,h1,o1)];b=[(u,h,o0) for u,h,_ in a]
        s.cara(a,[(p[0],p[1]) for p in a],mat);s.cara(b[::-1],[(p[0],p[1]) for p in b[::-1]],mat)
        L=[b[0],a[0],a[3],b[3]];R=[a[1],b[1],b[2],a[2]];T=[a[3],a[2],b[2],b[3]];D=[b[0],b[1],a[1],a[0]]
        for f in(L,R):s.cara(f,[(p[2]+p[0],p[1]) for p in f],mat)
        for f in(T,D):s.cara(f,[(p[0],p[2]+p[1]) for p in f],mat)
        if j:
            s.J(a,k);s.J(L,.72*k);s.J(R,.72*k)
            if j>1:s.J(D,.42*k);s.J(T,.95*k)
    def pared(s,u0,u1,h0,h1,hs,mat,o=0,j=1,g=.3):
        "pared con huecos hs=[(u0,u1,h0,h1,prof)]"
        us=sorted({u0,u1,*[x for q in hs for x in q[:2] if u0<x<u1]});vs=sorted({h0,h1,*[x for q in hs for x in q[2:4] if h0<x<h1]})
        for a,b in zip(vs,vs[1:]):
            ini=None
            for c,d in zip(us,us[1:]):
                lleno=not any(q[0]<=(c+d)/2<=q[1] and q[2]<=(a+b)/2<=q[3] for q in hs)
                if lleno and ini is None:ini=c
                if ini is not None and(not lleno or d==u1):
                    fin=d if lleno else c;s.caja(ini,fin,a,b,o-g,o,mat);j and s.J([(ini,a,o),(fin,a,o),(fin,b,o),(ini,b,o)]);ini=None
        if j:
            for a,b,c,d,p in hs:
                s.J([(a,c,o-p),(b,c,o-p),(b,d,o-p),(a,d,o-p)])
                e=.012
                for f,k,uv in(([(a,c,o),(a,c,o-p),(a,d,o-p),(a,d,o)],.62,[(a-e,c),(a-e,c),(a-e,d),(a-e,d)]),([(b,c,o-p),(b,c,o),(b,d,o),(b,d,o-p)],.62,[(b+e,c),(b+e,c),(b+e,d),(b+e,d)]),([(a,d,o-p),(b,d,o-p),(b,d,o),(a,d,o)],.4,[(a,d+e),(b,d+e),(b,d+e),(a,d+e)]),([(a,c,o),(b,c,o),(b,c,o-p),(a,c,o-p)],.95,[(a,c-e),(b,c-e),(b,c-e),(a,c-e)])):s.J(f,k,uv)
    def letrero(s,t,u,h,o,alto,mat,f=None,ancho=None,ext=.02):
        c=bpy.data.curves.new('t','FONT');c.body=t;c.align_x='CENTER';c.align_y='CENTER';c.size=alto*1.38;c.extrude=ext
        if f:c.font=fuente(f)
        b=bpy.data.objects.new('t',c);bpy.context.scene.collection.objects.link(b);b.data.materials.append(mat);bpy.context.view_layer.update()
        if ancho and b.dimensions.x>ancho:c.size*=ancho/b.dimensions.x
        from mathutils import Matrix;p=s.P(u,h,o);b.matrix_world=Matrix(((s.d[0],0,s.n[0],p[0]),(s.d[1],0,s.n[1],p[1]),(0,1,0,p[2]),(0,0,0,1)));s.txt.append(b)
    def hecho(s,name):
        L=[]
        for m,(V,F,U) in s.q.items():
            me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);l=me.uv_layers.new(name='UVMap');l.data.foreach_set('uv',np.array(U,np.float32).ravel());me.materials.append(MAT[m]);b=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(b);L.append(b)
        return L
