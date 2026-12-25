# Reúne modelos de Poly Haven (CC0) en un solo atlas por grupo, aligerados. Uso: python3 atlas.py calle|carga
import bpy,bmesh,glob,math,os,sys
import numpy as np
from mathutils import Matrix,Vector
from PIL import Image,ImageFilter
R=math.radians
def f(i):return glob.glob(f'/root/ph/rep/*/{i}/1k/{i}_1k.gltf')[0]
Tr=lambda x,y,z=0:Matrix.Translation((x,y,z));Ro=lambda a,e='Z':Matrix.Rotation(R(a),4,e)
# (pieza de salida, modelo, objetos que se cogen (prefijo) o None, matriz, triángulos)   ejes Blender: x derecha, y delante, z arriba
G={'calle':(2048,[
 ('bidon','barrel_03',None,Tr(0,0),900),
 ('terraza','outdoor_table_chair_set_01',None,Tr(.05,.06),3600),('terraza','_sombrilla',None,Tr(0,0),0),
 ('banco','modular_street_seating',['arm_rest','legs_','back_support','crossbar','suspended_support_01','seat@'],Ro(-90)@Tr(1.16,0),3000),
 ('escombro','trashbag',None,Tr(-.25,-.2)@Ro(40),1100),('escombro','trashbag',None,Tr(.42,-.05,-.02)@Ro(170)@Matrix.Diagonal((.9,.95,.8,1)),1100),('escombro','trashbag',None,Tr(.05,.45,.28)@Ro(-70)@Ro(70,'X')@Tr(0,0,-.28),1100),
 ('escombro','cardboard_box_01',None,Tr(-.65,.42)@Ro(25),900),('escombro','cardboard_box_01',None,Tr(.72,.62)@Ro(-50)@Matrix.Diagonal((.8,.8,.7,1)),700),
 ('cubo','metal_trash_can',['metal_trash_can@','metal_trash_can_handle','metal_trash_can_lid'],Tr(-.5,0),1800),
 ('farolaF','street_lamp_01',None,Matrix.Diagonal((1.2,1.2,1.2,1)),2600),
 ('coche','covered_car',None,Tr(0,0),3800),('barrera','concrete_road_barrier',None,Tr(0,0),900),('armario','utility_box_01',None,Tr(0,0),1100)]),
 'carga':(2048,[('carga','ammo_box',None,Tr(.60,1.10,.835)@Ro(8),1300),('carga','ammo_box',None,Tr(.72,1.13,.835)@Ro(-4),1300),('carga','metal_jerrycan',None,Tr(-.70,1.13,.835)@Ro(80),2200),
 ('carga','old_tyre',None,Tr(-.22,1.12,.92)@Ro(90,'X')@Matrix.Diagonal((1,1,1,1)),1300),('carga','wooden_crate_01',None,Tr(.2,1.12,.835)@Ro(3)@Matrix.Diagonal((.62,.7,.7,1)),1000)])}
gr=sys.argv[1];TAM,L=G[gr];TAM=int(os.environ.get('TAM',TAM))
bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context.scene.collection
mats={};piezas=[] # mats: nombre -> {c,n,o} imágenes PIL
def pil(i,s=1024):
  p='/tmp/_a.png'
  if i.packed_file or not i.filepath:i.filepath_raw=p;i.file_format='PNG';i.save()
  else:p=bpy.path.abspath(i.filepath)
  return Image.open(p).convert('RGB').resize((s,s),Image.LANCZOS)
def leemat(m):
  r={};N=m.node_tree.nodes if m.node_tree else []
  for n in N:
    if n.type=='TEX_IMAGE' and n.image:
      nm=n.image.name.lower();r['c' if '_diff' in nm else 'n' if '_nor' in nm else 'o']=pil(n.image)
  if 'c' not in r:
    b=[n for n in N if n.type=='BSDF_PRINCIPLED'][0].inputs['Base Color'].default_value;r['c']=Image.new('RGB',(64,64),tuple(int(255*max(0,v)**.4545) for v in b[:3]));r['liso']=1
  r.setdefault('n',Image.new('RGB',(64,64),(128,128,255)));o=r.get('o') or Image.new('RGB',(64,64),(255,90,0))
  a=np.array(o);a[...,0]=255
  if '_metal' not in ' '.join(n.image.name for n in N if n.type=='TEX_IMAGE' and n.image):a[...,2]=0
  r['o']=Image.fromarray(a);return r
def sombrilla():
  b=bmesh.new();uv=b.loops.layers.uv.new();n=8;an=lambda i:i/n*2*math.pi
  def cara(v,q):
    fc=b.faces.new([b.verts.new(p) for p in v]);fc.smooth=True
    for l,t in zip(fc.loops,q):l[uv].uv=t
    return fc
  K=5;M=6
  for i in range(n):
    for a in range(K):
      for c in range(M):
        def P(u,w): # w: del centro al borde; u: a lo ancho del paño; la tela cuelga entre varillas
          t=an(i)*(1-u)+an(i+1)*u;r=1.5*w*(math.cos(math.pi/n)/math.cos((u-.5)*2*math.pi/n));z=2.72-.52*w**1.25-.10*w*math.sin(math.pi*u)*w;return Vector((r*math.cos(t),r*math.sin(t),z))
        q=[(a/K,c/M),((a+1)/K,c/M),((a+1)/K,(c+1)/M),(a/K,(c+1)/M)];cara([P(*x) for x in q][::-1],[(x[0]*.48+.01,x[1]*.8+.01) for x in q][::-1]);cara([P(*x)-Vector((0,0,.006)) for x in q],[(x[0]*.48+.51,x[1]*.8+.01) for x in q])
      u0,u1=a/K,(a+1)/K;A,B=P(u0,1),P(u1,1);d=lambda u:Vector((0,0,-.17-.03*abs(math.sin(u*math.pi*3))))
      cara([A,B,B+d(u1),A+d(u0)][::-1],[(u0*.48+.01,.82),(u1*.48+.01,.82),(u1*.48+.01,.95),(u0*.48+.01,.95)][::-1]);cara([A,B,B+d(u1),A+d(u0)],[(u0*.48+.51,.82),(u1*.48+.51,.82),(u1*.48+.51,.95),(u0*.48+.51,.95)])
  def cil(r,a,c,k=8,r2=None):
    for i in range(k):
      t,s=i/k*2*math.pi,(i+1)/k*2*math.pi;r2=r2 or r;p=lambda r,t,z:Vector((r*math.cos(t),r*math.sin(t),z));cara([p(r,t,a),p(r,s,a),p(r2,s,c),p(r2,t,c)],[(.02,.965),(.03,.965),(.03,.99),(.02,.99)])
  cil(.022,0,2.72,10);cil(.27,0,.05,16,.25);cil(.06,.05,.32,10,.04);cil(.03,2.70,2.80,8,.008)
  for i in range(16):cara([Vector((0,0,.05)),Vector((.25*math.cos(i*math.pi/8),.25*math.sin(i*math.pi/8),.05)),Vector((.25*math.cos((i+1)*math.pi/8),.25*math.sin((i+1)*math.pi/8),.05))],[(.02,.965),(.03,.965),(.03,.99)])
  for i in range(n):
    A=Vector((1.48*math.cos(an(i)),1.48*math.sin(an(i)),2.18));B=Vector((0,0,2.68));s=Vector((-math.sin(an(i)),math.cos(an(i)),0))*.008;cara([A-s,A+s,B+s,B-s],[(.02,.965),(.03,.965),(.03,.99),(.02,.99)])
  me=bpy.data.meshes.new('somb');b.to_mesh(me);o=bpy.data.objects.new('somb',me);C.objects.link(o);m=bpy.data.materials.new('sombrilla');me.materials.append(m)
  # lona: burdeos por fuera con polvo y manchas, por dentro más oscura (a contraluz)
  s=1024;rn=np.random.default_rng(4);T=lambda k:np.asarray(Image.fromarray((rn.random((k,k))*255).astype('u1')).resize((s,s),Image.BICUBIC),dtype='f4')/255
  man=.45*T(6)+.3*T(17)+.25*T(60);tej=1+.07*np.sin(np.arange(s)*1.9)[None]*np.sin(np.arange(s)*1.9)[:,None];y=np.linspace(1,0,s)[:,None]*np.ones((1,s));col=np.zeros((s,s,3),'f4');base=np.array([122,30,27],'f4');cr=np.array([214,200,174],'f4')
  x=np.linspace(0,1,s)[None]*np.ones((s,1));col[:]=base;fr=(y>.82)&(y<.955);col[(y>.86)&(y<.93)&(x<.5)]=cr;col*=(.62+.62*man)[...,None]*tej[...,None];col=col*(1-.3*np.clip(man-.5,0,1)[...,None]*2)+np.array([120,105,85])*.3*np.clip(man-.5,0,1)[...,None]*2
  cos=np.abs(((x%.5)/.48)-.0);col*=np.where((np.abs((x%.5)-.012)<.006)|(np.abs((x%.5)-.486)<.006),.7,1)[...,None];col[x>.5]*=.5;col[y>.957]=(150,150,148);c=Image.fromarray(np.clip(col,0,255).astype('u1'));o3=np.zeros((s,s,3),'u1');o3[...,0]=255;o3[...,1]=225;o3[y>.957]=(255,90,200)
  mats['sombrilla']={'c':c,'n':Image.new('RGB',(64,64),(128,128,255)),'o':Image.fromarray(o3)};return[o]
for pz,mod,filt,M,tri in L:
  if mod=='_sombrilla':ob=sombrilla()
  else:
    a=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f(mod));nn=[o for o in bpy.data.objects if o not in a];ob=[]
    for o in nn:
      ok=o.type=='MESH' and(filt is None or any((o.name.split('.')[0]==q[:-1]) if q[-1]=='@' else o.name.startswith(q) for q in filt))
      if mod=='modular_street_seating' and o.name.startswith('seat_back'):ok=True
      if ok:ob.append(o)
      else:bpy.data.objects.remove(o)
  bpy.ops.object.select_all(action='DESELECT')
  for o in ob:
    o.select_set(True)
    for s in o.material_slots:
      n=s.material.name.split('.')[0]
      if n not in mats:mats[n]=leemat(s.material);print('  mat',n,mats[n].keys())
      s.material=bpy.data.materials.get(n) or s.material
  bpy.context.view_layer.objects.active=ob[0];bpy.ops.object.join();o=bpy.context.object;o.data.transform(o.matrix_world);o.matrix_world=Matrix()
  t=sum(len(p.vertices)-2 for p in o.data.polygons)
  if mod!='_sombrilla':
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);b.to_mesh(o.data);b.free()
    for p in o.data.polygons:p.use_smooth=True
    if tri and t>tri*1.1:m=o.modifiers.new('d','DECIMATE');m.ratio=tri/t;bpy.ops.object.modifier_apply(modifier='d')
    o.data.set_sharp_from_angle(angle=R(50))
  o.data.transform(M);o.name=pz+'__'+mod
  if mod=='street_lamp_01': # el cristal va aparte: encendido o apagado
    q=o.copy();q.data=o.data.copy();C.objects.link(q)
    for x,quita in((o,True),(q,False)):
      b=bmesh.new();b.from_mesh(x.data);bmesh.ops.delete(b,geom=[y for y in b.faces if ('_glass' in x.data.materials[y.material_index].name)==quita or ('_bulb' in x.data.materials[y.material_index].name)],context='FACES');b.to_mesh(x.data);b.free()
    piezas.append((pz+'V',q))
  piezas.append((pz,o));print(pz,mod,t,'->',sum(len(p.vertices)-2 for p in o.data.polygons))
# celdas: tamaño según importancia
TC={'calle':{'street_lamp_01':512,'covered_car':512,'sombrilla':512,'trashbag':512,'barrel_03':512,'cardboard_box_01':256,'metal_trash_can':256,'concrete_road_barrier':256,'utility_box_01':512,'outdoor_table_chair_set_01_chair':512,'outdoor_table_chair_set_01_table':256,'modular_street_seating_timber':512,'modular_street_seating_supports':256,'modular_street_seating_armrests':256,'street_lamp_01_glass':64,'street_lamp_01_bulb':64},'carga':{'wooden_crate_01':1024,'metal_jerrycan':1024,'ammo_box':1024,'old_tyre':1024}}[gr]
celda={};x=y=alto=0
for n in sorted(mats,key=lambda n:-TC.get(n,256)):
  s=TC.get(n,256)*TAM//2048
  if x+s>TAM:x=0;y+=alto;alto=0
  celda[n]=(x,y,s);alto=max(alto,s);x+=s
print(celda);AT={k:Image.new('RGB',(TAM,TAM),c) for k,c in(('c',(60,60,60)),('n',(128,128,255)),('o',(255,200,0)))}
for n,(x,y,s) in celda.items():
  assert y+s<=TAM,(n,y,s)
  for k in 'cno':
    i=mats[n][k].resize((s,s),Image.LANCZOS)
    if k=='c' and n=='barrel_03':v=np.asarray(i,dtype='f4');g=v.mean(2,keepdims=True);i=Image.fromarray(np.clip((v*.35+g*.65)*np.array([.86,.66,.52]),0,255).astype('u1'))
    AT[k].paste(i,(x,y))
for pz,o in piezas:
  b=bmesh.new();b.from_mesh(o.data);u=b.loops.layers.uv[0]
  for fc in b.faces:
    n=o.data.materials[fc.material_index].name.split('.')[0];x,y,s=celda[n];e=1.5/s;q=[l[u].uv.copy() for l in fc.loops];cx=math.floor(sum(v.x for v in q)/len(q));cy=math.floor(sum(v.y for v in q)/len(q))
    for l,v in zip(fc.loops,q):
      a=min(1-e,max(e,v.x-cx));d=min(1-e,max(e,v.y-cy))
      if mats[n].get('liso'):a=d=.5
      l[u].uv=((x+a*s)/TAM,1-(y+(1-d)*s)/TAM)
  b.to_mesh(o.data);b.free()
os.makedirs('sal',exist_ok=True)
for k,i in AT.items():i.save(f'sal/{gr}_{k}.png')
fin={}
for pz,o in piezas:fin.setdefault(pz,[]).append(o)
S=[]
for pz,l in fin.items():
  bpy.ops.object.select_all(action='DESELECT');[q.select_set(True) for q in l];bpy.context.view_layer.objects.active=l[0]
  if len(l)>1:bpy.ops.object.join()
  o=bpy.context.view_layer.objects.active;o.name=pz;o.data.materials.clear();S.append(o)
  for m in list(o.data.uv_layers)[1:]:o.data.uv_layers.remove(m)
  P=[v.co for v in o.data.vertices];print(pz,len(o.data.polygons),[round(min(v[i] for v in P),2) for i in range(3)],[round(max(v[i] for v in P),2) for i in range(3)])
if gr=='calle': # versión ligera para lo que está a más de 28 m
  for o in list(S):
    if len(o.data.polygons)<600:continue
    q=o.copy();q.data=o.data.copy();q.name=o.name+'L';C.objects.link(q);bpy.ops.object.select_all(action='DESELECT');q.select_set(True);bpy.context.view_layer.objects.active=q;m=q.modifiers.new('d','DECIMATE');m.ratio=max(.12,min(.5,330/len(q.data.polygons)));bpy.ops.object.modifier_apply(modifier='d');S.append(q);print(q.name,len(q.data.polygons))
[o.select_set(True) for o in S]
for o in S:
  for at in list(o.data.attributes):
    if at.name.startswith(('COLOR','Col')):o.data.attributes.remove(at)
bpy.ops.export_scene.gltf(filepath=f'sal/{gr}.glb',use_selection=True,export_materials='NONE',export_yup=True,export_animations=False);print(os.path.getsize(f'sal/{gr}.glb'))
