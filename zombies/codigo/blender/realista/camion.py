# Camioneta del juego: modelada aquí y horneada a un juego de texturas (color con suciedad y óxido, normal, oclusión/rugosidad/metal)
# Medidas en ejes del juego: x derecha, y arriba, z hacia atrás. Uso: python3 camion.py [tam] [vista]
import bpy,bmesh,math,os,sys
import numpy as np
from mathutils import Vector,Matrix
from PIL import Image
TAM=int(sys.argv[1]) if len(sys.argv)>1 else 2048
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';C=S.collection
g=lambda x,y,z:Vector((x,-z,y));O=[]
# ---- materiales ----
def mt(n,col,met,rou,desg=0,oxi=0,suc=.5,grano=0,bis=.004,col2=None):
  m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];nd=lambda t,**k:[setattr(q:=N.new(t),a,v) for a,v in k.items()] and q or q if k else N.new(t)
  tc=N.new('ShaderNodeTexCoord');P=tc.outputs['Object']
  def ruido(e,d=6,r=.6,mp=None):
    q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=e;q.inputs['Detail'].default_value=d;q.inputs['Roughness'].default_value=r
    if mp:
      z=N.new('ShaderNodeMapping');z.inputs['Scale'].default_value=mp;L.new(P,z.inputs[0]);L.new(z.outputs[0],q.inputs['Vector'])
    else:L.new(P,q.inputs['Vector'])
    return q.outputs[0]
  def mat(op,a,c,cl=True):
    q=N.new('ShaderNodeMath');q.operation=op;q.use_clamp=cl
    for i,v in enumerate((a,c)):
      if isinstance(v,(int,float)):q.inputs[i].default_value=v
      else:L.new(v,q.inputs[i])
    return q.outputs[0]
  def esc(v,a,c):
    q=N.new('ShaderNodeMapRange');q.interpolation_type='SMOOTHSTEP';q.inputs[1].default_value=a;q.inputs[2].default_value=c;L.new(v,q.inputs[0]);return q.outputs[0]
  def mez(f,a,c):
    q=N.new('ShaderNodeMix');q.data_type='RGBA'
    L.new(f,q.inputs[0])
    for i,v in((6,a),(7,c)):
      if isinstance(v,tuple):q.inputs[i].default_value=(*v,1)
      else:L.new(v,q.inputs[i])
    return q.outputs[2]
  # canto gastado: diferencia entre la normal y la normal biselada
  bv=N.new('ShaderNodeBevel');bv.samples=6;bv.inputs['Radius'].default_value=.012;ge=N.new('ShaderNodeNewGeometry');dp=N.new('ShaderNodeVectorMath');dp.operation='DOT_PRODUCT';L.new(bv.outputs[0],dp.inputs[0]);L.new(ge.outputs['Normal'],dp.inputs[1]);canto=mat('SUBTRACT',1,dp.outputs['Value'])
  ao=N.new('ShaderNodeAmbientOcclusion');ao.samples=8;ao.inputs['Distance'].default_value=.14;hueco=mat('SUBTRACT',1,ao.outputs['AO'])
  base=mez(esc(ruido(2.3,4),.35,.7),col,col2 or tuple(c*.72 for c in col));met_=met;r_=rou;co=base
  gr=ruido(26,8,.7);fi=ruido(130,3,.6)
  if desg: # pintura saltada en cantos y arañazos: imprimación y chapa
    ra=esc(ruido(9,8,.72,(1,.09,1)),.665,.70);ra2=esc(ruido(11,8,.72,(.09,1,1)),.68,.71)
    k=esc(mat('ADD',mat('MULTIPLY',canto,2.6*desg),mat('MULTIPLY',mat('SUBTRACT',gr,.5,False),.9,False),False),.17,.24);k=mat('MAXIMUM',k,mat('MULTIPLY',mat('MAXIMUM',ra,ra2),.75*desg));co=mez(k,co,mez(esc(fi,.4,.6),(.21,.2,.19),(.11,.095,.085)));met_=mat('MULTIPLY',k,.75);r_=mat('ADD',rou,mat('MULTIPLY',k,.12))
  if oxi:
    q=mat('ADD',mat('MULTIPLY',hueco,.32),mat('MULTIPLY',ruido(3.1,9,.68),.62));q=esc(mat('ADD',q,mat('MULTIPLY',canto,.6)),.52-.12*oxi,.60-.12*oxi);co=mez(q,co,mez(esc(gr,.35,.65),(.16,.055,.018),(.05,.018,.01)));met_=mat('MULTIPLY',mat('SUBTRACT',1,q),met_);r_=mat('ADD',r_,mat('MULTIPLY',q,.35))
  # polvo y barro: en huecos y en lo que mira hacia arriba
  sn=N.new('ShaderNodeSeparateXYZ');L.new(ge.outputs['Normal'],sn.inputs[0]);ar=mat('MULTIPLY',esc(sn.outputs[2],.5,1),.35);d=mat('MULTIPLY',esc(mat('ADD',mat('ADD',mat('MULTIPLY',hueco,.75),ar),mat('MULTIPLY',mat('SUBTRACT',ruido(5.5,8,.7),.5,False),1.3,False),False),.12,.75),suc);co=mez(d,co,(.115,.092,.066));r_=mat('ADD',r_,mat('MULTIPLY',d,.35));met_=mat('MULTIPLY',met_,mat('SUBTRACT',1,d))
  L.new(co,b.inputs['Base Color'])
  for v,i in((met_,'Metallic'),(r_,'Roughness')):
    if isinstance(v,(int,float)):b.inputs[i].default_value=v
    else:L.new(v,b.inputs[i])
  bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.35+grano;bu.inputs['Distance'].default_value=.0022 if not grano else .003;L.new(mat('ADD',gr,mat('MULTIPLY',fi,.5+grano),False),bu.inputs['Height']);bv2=N.new('ShaderNodeBevel');bv2.samples=6;bv2.inputs['Radius'].default_value=bis;L.new(bv2.outputs[0],bu.inputs['Normal']);L.new(bu.outputs[0],b.inputs['Normal']);return m
PIN=mt('pintura',(.105,.155,.175),0,.36,1,.35,.6,col2=(.085,.13,.15));CAJA=mt('caja',(.09,.125,.14),0,.5,1.7,1,.85);NEG=mt('plastico',(.018,.018,.019),0,.62,0,0,.7,.5);GOM=mt('goma',(.014,.014,.014),0,.85,0,0,.9,.6);CRO=mt('cromo',(.5,.5,.5),1,.22,0,.55,.45);TUB=mt('tubo',(.02,.02,.022),.3,.42,1.2,.2,.4);VID=mt('cristal',(.012,.016,.018),0,.06,0,0,.42);FARO=mt('faro',(.55,.55,.52),.9,.12,0,0,.2);ROJ=mt('piloto',(.32,.01,.008),0,.18,0,0,.35);MAT=mt('matricula',(.62,.6,.5),0,.5,.4,.1,.6)
# ---- formas ----
def ob(n,b,m,bis=.0,seg=2,suave=True):
  bmesh.ops.recalc_face_normals(b,faces=b.faces);me=bpy.data.meshes.new(n);b.to_mesh(me);b.free();o=bpy.data.objects.new(n,me);C.objects.link(o);me.materials.append(m)
  if bis:
    q=o.modifiers.new('b','BEVEL');q.width=bis;q.segments=seg;q.limit_method='ANGLE';q.angle_limit=math.radians(28);q.harden_normals=True
  for p in me.polygons:p.use_smooth=suave
  O.append(o);return o
def caja(x,y,z,w,h,d,m,bis=.008,rx=0,ry=0,rz=0,seg=2):
  b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.transform(b,matrix=Matrix.Translation(g(x,y,z))@Matrix.Rotation(rx,4,'X')@Matrix.Rotation(rz,4,'Y')@Matrix.Rotation(ry,4,'Z')@Matrix.Diagonal((w,d,h,1)),verts=b.verts);return ob('c',b,m,min(bis,min(w,h,d)*.45),seg)
def perf(pts,x0,x1,m,bis=.02,seg=3,f=None):# perfil lateral (z,y) extruido en x
  b=bmesh.new();a=[b.verts.new(g(x0,y,z)) for z,y in pts];c=[b.verts.new(g(x1,y,z)) for z,y in pts];n=len(pts);b.faces.new(a);b.faces.new(c[::-1])
  for i in range(n):b.faces.new((a[i],a[(i+1)%n],c[(i+1)%n],c[i]))
  if f:
    for v in b.verts:f(v.co)
  return ob('p',b,m,bis,seg)
def tubo(pts,r,m,n=10,res=5):# tubo que pasa por los puntos, con codos redondeados
  cu=bpy.data.curves.new('t','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=n//4;s=cu.splines.new('POLY');P=[g(*p) for p in pts];Q=[P[0]]
  for i in range(1,len(P)-1):
    a,b,c=P[i-1],P[i],P[i+1];k=min(.09,(a-b).length*.4,(c-b).length*.4);p0=b+(a-b).normalized()*k;p1=b+(c-b).normalized()*k
    for j in range(res+1):t=j/res;Q.append(p0*(1-t)**2+b*2*t*(1-t)+p1*t*t)
  Q.append(P[-1]);s.points.add(len(Q)-1)
  for p,q in zip(s.points,Q):p.co=(*q,1)
  cu.use_fill_caps=True;t=bpy.data.objects.new('t',cu);C.objects.link(t);me=bpy.data.meshes.new_from_object(t);bpy.data.objects.remove(t);o=bpy.data.objects.new('t',me);C.objects.link(o);me.materials.clear();me.materials.append(m)
  for p in me.polygons:p.use_smooth=True
  O.append(o)
def disco(x,y,z,r,h,m,eje='z',n=20,bis=.006,r2=None):
  b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=n,radius1=r,radius2=r2 or r,depth=h);R={'z':Matrix.Rotation(math.pi/2,4,'X'),'y':Matrix(),'x':Matrix.Rotation(math.pi/2,4,'Y')}[eje];bmesh.ops.transform(b,matrix=Matrix.Translation(g(x,y,z))@R,verts=b.verts);return ob('d',b,m,bis)
# suelo de la caja: chapa ondulada de verdad
pf=[];n=11;w=1.84/n
for i in range(n):
  x=-.92+i*w;pf+=[(x+.0,.812),(x+w*.18,.832),(x+w*.62,.832),(x+w*.8,.812)]
pf.append((.92,.812));b=bmesh.new();a=[b.verts.new(g(x,y,1.47)) for x,y in pf];c=[b.verts.new(g(x,y,-1.36)) for x,y in pf]
for i in range(len(pf)-1):b.faces.new((a[i],a[i+1],c[i+1],c[i]))
bmesh.ops.subdivide_edges(b,edges=[e for e in b.edges if abs(e.verts[0].co.y-e.verts[1].co.y)>1],cuts=3);ob('suelo',b,CAJA,.004,2)
# paredes de la caja
for k in(-1,1):
  perf([(-1.36,.60),(1.5,.60),(1.5,1.2),(-1.36,1.2)],k*.925,k*.99,PIN,.018)
  perf([(-1.36,.80),(1.47,.80),(1.47,1.19),(-1.36,1.19)],k*.905,k*.93,CAJA,.004)
  for z0,z1 in((-1.28,-.02),(.9,1.42)):perf([(z0,.90),(z1,.90),(z1,1.13),(z0,1.13)],k*.893,k*.91,CAJA,.012,3)
  # paso de rueda
  perf([(.08,.80),(.14,1.0),(.24,1.08),(.68,1.08),(.78,1.0),(.84,.80)],k*.70,k*.92,CAJA,.035,4)
  # tapa de la barandilla y tubo
  perf([(-1.38,1.195),(1.52,1.195),(1.52,1.232),(-1.38,1.232)],k*.885,k*1.005,NEG,.012,3)
  for z in(-1.05,-.1,.85):caja(k*.945,1.236,z,.05,.006,.09,GOM,.002)
  tubo([(k*.945,1.22,-1.2),(k*.945,1.33,-1.12),(k*.945,1.33,1.28),(k*.945,1.22,1.36)],.021,TUB,12)
  for z in(-.35,.5):tubo([(k*.945,1.22,z),(k*.945,1.325,z)],.014,TUB,8)
  for z in(-1.15,-.55,1.2):tubo([(k*.90,1.10,z-.03),(k*.872,1.09,z-.03),(k*.872,1.09,z+.03),(k*.90,1.10,z+.03)],.006,CRO,8,3)
  # aleta trasera por fuera, faldón y piloto
  perf([(.04,.60),(.12,.88),(.3,1.02),(.64,1.02),(.82,.88),(.90,.60)],k*.985,k*1.03,PIN,.02,3);perf([(.1,.55),(.17,.86),(.32,.97),(.62,.97),(.77,.86),(.84,.55)],k*1.0,k*1.034,GOM,.0)
  caja(k*.93,.98,1.515,.11,.26,.05,ROJ,.012);caja(k*.93,.98,1.51,.13,.28,.04,NEG,.01)
  caja(k*.96,.55,-2.2,.07,.08,2.2,NEG,.02)
perf([(-1.40,.80),(-1.36,.80),(-1.36,1.2),(-1.40,1.2)],-.93,.93,CAJA,.004)
for x in(-.6,0,.6):perf([(-1.365,.88),(-1.35,.88),(-1.35,1.12),(-1.365,1.12)],x-.24,x+.24,CAJA,.006,2)
perf([(-1.42,1.195),(-1.33,1.195),(-1.33,1.235),(-1.42,1.235)],-.95,.95,NEG,.012,3)
# portón
perf([(1.45,.64),(1.52,.64),(1.52,1.2),(1.45,1.2)],-.88,.88,PIN,.014);perf([(1.435,.86),(1.455,.86),(1.455,1.12),(1.435,1.12)],-.74,.74,CAJA,.012,3);perf([(1.43,1.195),(1.535,1.195),(1.535,1.228),(1.43,1.228)],-.88,.88,NEG,.012,3)
for k in(-1,1):caja(k*.885,1.03,1.44,.03,.07,.03,CRO,.006);tubo([(k*.90,1.08,1.40),(k*.80,.83,1.44)],.006,TUB,6)
caja(0,1.06,1.527,.26,.08,.02,NEG,.012);caja(0,.73,1.53,.52,.12,.012,MAT,.004);perf([(1.54,.50),(1.68,.50),(1.68,.62),(1.54,.62)],-.95,.95,CRO,.03,3)
# cabina: más estrecha arriba
def ent(v):
  y=v.z
  if y>1.2:v.x*=1-(y-1.2)*.235
perf([(-1.44,.60),(-2.98,.60),(-2.98,1.22),(-2.42,1.76),(-2.30,1.80),(-1.66,1.81),(-1.56,1.77),(-1.44,1.24)],-.95,.95,PIN,.045,4,ent)
for x in(-.5,-.17,.17,.5):perf([(-1.72,1.80),(-2.26,1.795),(-2.24,1.812),(-1.74,1.82)],x-.055,x+.055,PIN,.008,3) # nervios del techo
for k in(-1,1):tubo([(k*.80,1.775,-1.60),(k*.79,1.80,-1.68),(k*.79,1.795,-2.3),(k*.80,1.74,-2.45)],.009,NEG,6,3) # vierteaguas
def luna(z0,y0,z1,y1,w0,w1,m1=VID,m2=GOM,gr=.028):
  def pl(e,s,m,bis):
    b=bmesh.new();d=Vector((0,-(z1-z0),y1-y0)).normalized();nn=Vector((1,0,0)).cross(d);P=[g(-w0-e,y0,z0)-d*e,g(w0+e,y0,z0)-d*e,g(w1+e,y1,z1)+d*e,g(-w1-e,y1,z1)+d*e];a=[b.verts.new(p-nn*s) for p in P];c=[b.verts.new(p+nn*s) for p in P];b.faces.new(a);b.faces.new(c[::-1])
    for i in range(4):b.faces.new((a[i],a[(i+1)%4],c[(i+1)%4],c[i]))
    ob('l',b,m,bis,3)
  pl(gr,.012,m2,.01);pl(0,.016,m1,.003)
luna(-1.462,1.33,-1.548,1.70,.70,.63);caja(0,1.50,-1.488,.022,.42,.03,GOM,.004,rx=.23) # luneta con montante
luna(-2.88,1.29,-2.475,1.685,.76,.68)
for k in(-1,1): # ventanillas, junta de puerta y retrovisor
  b=bmesh.new();q=[(-1.66,1.27),(-2.72,1.27),(-2.40,1.67),(-1.72,1.68)];a=[];c=[]
  for z,y in q:a.append(b.verts.new(g(k*(.95*(1-(y-1.2)*.235)-.01),y,z)));c.append(b.verts.new(g(k*(.95*(1-(y-1.2)*.235)+.006),y,z)))
  b.faces.new(a);b.faces.new(c[::-1]);[b.faces.new((a[i],a[(i+1)%4],c[(i+1)%4],c[i])) for i in range(4)];ob('v',b,VID,.003)
  caja(k*1.08,1.36,-2.62,.17,.20,.07,NEG,.03,seg=3);tubo([(k*.93,1.27,-2.66),(k*1.05,1.33,-2.63)],.014,NEG,8);caja(k*1.08,1.36,-2.583,.14,.165,.006,CRO,.003)
  caja(k*.951,.93,-1.62,.006,.6,.008,GOM,.002);caja(k*.951,.93,-2.75,.006,.6,.008,GOM,.002);caja(k*.96,1.12,-1.80,.03,.035,.14,CRO,.01)
# morro y capó
def cap(v):
  z=-v.y;t=(z+2.9)/-1.25;v.x*=1-.07*max(0,t)**2
perf([(-2.94,.60),(-2.94,1.20),(-3.4,1.185),(-3.95,1.13),(-4.13,1.06),(-4.16,.60)],-.95,.95,PIN,.05,4,cap)
perf([(-2.98,1.198),(-3.4,1.188),(-3.93,1.135),(-3.93,1.15),(-3.4,1.205),(-2.98,1.215)],-.78,.78,PIN,.012,3)
for k in(-1,1):
  perf([(-3.02,1.205),(-3.4,1.198),(-3.86,1.15),(-3.86,1.162),(-3.4,1.226),(-3.06,1.226)],k*.30,k*.52,PIN,.012,3);caja(k*.36,1.225,-2.99,.42,.012,.025,NEG,.004,ry=k*.06) # nervios y limpiaparabrisas
  perf([(-2.98,.60),(-3.06,.90),(-3.22,1.02),(-3.6,1.02),(-3.78,.90),(-3.86,.60)],k*.93,k*.995,PIN,.02,3);perf([(-3.02,.55),(-3.1,.87),(-3.24,.97),(-3.58,.97),(-3.74,.87),(-3.82,.55)],k*.95,k*1.0,GOM,0)
  disco(k*.72,.93,-4.15,.125,.06,CRO,'z',24);disco(k*.72,.93,-4.18,.105,.02,FARO,'z',24)
caja(0,1.212,-2.955,1.5,.01,.06,GOM,.003)
caja(0,.93,-4.15,1.1,.24,.04,NEG,.01)
for i in range(5):caja(0,.845+i*.042,-4.175,1.08,.012,.02,CRO,.004)
perf([(-4.16,.46),(-4.32,.48),(-4.32,.64),(-4.16,.66)],-.97,.97,CRO,.035,3)
tubo([(-.62,.5,-4.34),(-.62,1.12,-4.36),(.62,1.12,-4.36),(.62,.5,-4.34)],.03,TUB,12);tubo([(-.62,.86,-4.36),(.62,.86,-4.36)],.024,TUB,10)
# arco y barra de luces detrás de la cabina
tubo([(-.86,1.2,-1.37),(-.78,1.90,-1.40),(.78,1.90,-1.40),(.86,1.2,-1.37)],.031,TUB,14,7);tubo([(-.835,1.42,-1.375),(.835,1.42,-1.375)],.018,TUB,10)
for k in(-1,1):tubo([(k*.76,1.86,-1.40),(k*.84,1.30,-.98)],.02,TUB,10);caja(k*.86,1.225,-1.37,.12,.02,.12,TUB,.006);[disco(k*.86+a,1.24,-1.37+c,.009,.014,CRO,'y',6,.002) for a in(-.04,.04) for c in(-.04,.04)]
for x in(-.6,-.2,.2,.6):
  disco(x,2.02,-1.43,.088,.085,TUB,'z',24,.016);disco(x,2.02,-1.482,.092,.022,CRO,'z',24,.006);disco(x,2.02,-1.492,.078,.01,FARO,'z',24,.002);caja(x,1.925,-1.41,.03,.05,.03,TUB,.006);disco(x,2.02,-1.385,.05,.02,TUB,'z',16,.008)
tubo([(.55,1.98,-1.375),(.4,1.945,-1.37),(.0,1.94,-1.372),(-.5,1.945,-1.37),(-.8,1.86,-1.36),(-.88,1.25,-1.34)],.007,GOM,6,4)
tubo([(.80,1.2,-2.98),(.83,1.95,-2.86)],.004,NEG,5) # antena
# ---- unir, quitar la panza, desplegar y hornear ----
for o in O:
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
bpy.ops.object.join();T=bpy.context.object;T.name='camion';b=bmesh.new();b.from_mesh(T.data);bmesh.ops.delete(b,geom=[f for f in b.faces if f.normal.z<-.6 and f.calc_center_median().z<.62],context='FACES');bmesh.ops.triangulate(b,faces=b.faces);b.to_mesh(T.data);b.free();print('tris',len(T.data.polygons))
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0,area_weight=.5,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
# más textura para lo que se ve de cerca (la caja), menos para el morro y los bajos
u=T.data.uv_layers[0].data
import collections
b=bmesh.new();b.from_mesh(T.data);L=b.loops.layers.uv[0];vis=set();b.faces.ensure_lookup_table()
for f in b.faces:
  if f in vis:continue
  st=[f];vis.add(f);c=[]
  while st:
    q=st.pop();c.append(q)
    for l in q.loops:
      r=l.link_loop_radial_next
      if r.face not in vis and (l[L].uv-r.link_loop_next[L].uv).length<1e-5:vis.add(r.face);st.append(r.face)
  p=sum((q.calc_center_median() for q in c),Vector())/len(c);z=-p.y;k=1.25 if z>-1.42 and p.z>.78 and abs(p.x)<1.01 and z<1.5 else .8 if p.z>1.15 and z>-2.5 else .5 if p.z>1.1 else .28
  for q in c:
    for l in q.loops:l[L].uv*=k
b.to_mesh(T.data);b.free();bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.0025,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
if len(sys.argv)>2:
  from vista import vista;vista(sys.argv[2],[((.0,2.44,.6),(0,1.1,-3)),((-.9,2.5,1.2),(.5,.9,-1)),((3,2.6,3.5),(0,1,-1)),((-3.2,2.2,-6.5),(0,1,-2))])
  if len(sys.argv)>3:sys.exit()
S.cycles.samples=16;S.render.bake.margin=6
def hornea(nombre,tipo,**k):
  im=bpy.data.images.new(nombre,TAM,TAM);im.colorspace_settings.name='sRGB' if nombre=='c' else 'Non-Color'
  for m in T.data.materials:
    q=m.node_tree.nodes.get('__h') or m.node_tree.nodes.new('ShaderNodeTexImage');q.name='__h';q.image=im;m.node_tree.nodes.active=q
  bpy.ops.object.bake(type=tipo,**k);im.filepath_raw=f'/tmp/h_{nombre}.png';im.file_format='PNG';im.save();return np.asarray(Image.open(f'/tmp/h_{nombre}.png').convert('RGB'))
met={}
for m in T.data.materials: # el color metálico no sale en DIFFUSE: se hornea todo como emisión
  N=m.node_tree.nodes;Lk=m.node_tree.links;b_=N['Principled BSDF'];out=[x for x in N if x.type=='OUTPUT_MATERIAL'][0];e=N.new('ShaderNodeEmission');met[m]=(b_,out,e)
def emite(i):
  for m,(b_,out,e) in met.items():
    Lk=m.node_tree.links;s=b_.inputs[i]
    for l in list(e.inputs[0].links):Lk.remove(l)
    if s.links:Lk.new(s.links[0].from_socket,e.inputs[0])
    else:v=s.default_value;e.inputs[0].default_value=(v,v,v,1) if isinstance(v,float) else v
    Lk.new(e.outputs[0],out.inputs[0])
os.makedirs('sal',exist_ok=True)
emite('Base Color');c=hornea('c','EMIT');emite('Roughness');r=hornea('r','EMIT');emite('Metallic');me=hornea('m','EMIT')
for m,(b_,out,e) in met.items():m.node_tree.links.new(b_.outputs[0],out.inputs[0])
nm=hornea('n','NORMAL');S.cycles.samples=48;w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=.6;ao=hornea('ao','AO')
Image.fromarray(c).save('sal/camion_c.png');Image.fromarray(nm).resize((TAM//2,)*2,Image.LANCZOS).save('sal/camion_n.png');Image.fromarray(np.dstack([ao[...,0],r[...,0],me[...,0]])).resize((TAM//2,)*2,Image.LANCZOS).save('sal/camion_o.png')
bpy.ops.export_scene.gltf(filepath='sal/camion.glb',use_selection=True,export_materials='NONE',export_yup=True,export_animations=False);print('ok',os.path.getsize('sal/camion.glb'))
