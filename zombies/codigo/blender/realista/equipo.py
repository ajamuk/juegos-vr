# Armas y brazos reales -> piezas del juego. Uso: python3 equipo.py  (salida en sal/)
# Ejes Blender: +Y hacia la boca del cañón, +Z arriba; al exportar quedan como en el juego (boca en -Z).
import bpy,bmesh,os,math
import numpy as np
from mathutils import Vector,Matrix
from PIL import Image
F='/home/user/vvanghelue/mini-cry/public/models/fp/';A='/root/ph/armas/'
os.makedirs('sal',exist_ok=True)
# mueve: desplazamiento en cm para que el gatillo caiga donde lo tiene el juego; pieza(lo,hi,n)->'slide'|'mag'|None(se borra)|'body'
def glock(a,b,n):return 'mag' if b[2]<-6 else 'slide' if a[2]>=1.85 else 'body'
def mp5(a,b,n):return None if a[2]>14.2 else 'mag' if a[1]>14 and b[1]<23.1 and b[2]<5.8 else 'body'
def ak(a,b,n):return 'mag' if b[2]<8.3 and a[2]<-9 else 'slide' if n==170 else 'body'
def esc(a,b,n):return 'slide' if a[1]>27 and n>2500 or n==62 else 'body'
def m79(a,b,n):
  if a[2]>11 or(b[2]>10):return None            # alza desplegada: fuera, tapa la vista
  if a[1]<2.5 or n==848 or b[2]<-8.7 and b[1]<6:return 'body'
  return 'body' if b[1]<8 and a[2]<-6 else 'slide'
L={'pistola':(A+'glock.glb',glock,(-.4,1.6,2.25),9000),'mp5':(A+'mp5.glb',mp5,(0,-3.2,1.6),9000),'ak':(F+'rifle_ak.glb',ak,(0,3.8,-3.4),0),
 'escopeta':(F+'shotgun.glb',esc,(0,4.2,-2.5),0),'m79':(A+'m79.glb',m79,(-.2,3.9,12),0),'machete':(F+'machete.glb',lambda a,b,n:'body',(0,0,.4),0)}
def imgs(m):
  r={}
  for n in m.node_tree.nodes:
    if n.type!='TEX_IMAGE':continue
    k='c' if any(l.to_socket.name=='Base Color' for l in n.outputs[0].links) else None
    if not k:
      t=[l.to_node.type for l in n.outputs[0].links];k='n' if 'NORMAL_MAP' in t else 'o'
    if 'baseColor' in n.image.name:k='c'
    r[k]=n.image
  return r
def pil(i,s):
  p=f'/tmp/_t_{os.getpid()}.png';i.filepath_raw=p;i.file_format='PNG';i.save();return Image.open(p).convert('RGB').resize(s,Image.LANCZOS)
sale=[]
def lee(f):
  a=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f);return [o for o in bpy.data.objects if o not in a]
bpy.ops.wm.read_factory_settings(use_empty=True)
for w,(f,cl,mv,mx) in L.items():
  nn=lee(f);o=[o for o in nn if o.type=='MESH'][0];mats=list(o.data.materials)
  nl=[v.vector.copy() for v in o.data.corner_normals];at=o.data.attributes.new('n0','FLOAT_VECTOR','CORNER') # normales del autor
  for i,v in enumerate(nl):at.data[i].vector=o.matrix_world.to_3x3()@v
  b=bmesh.new();b.from_mesh(o.data);b.transform(o.matrix_world);uv=b.loops.layers.uv[0]
  # texturas
  if w=='escopeta':
    pos={'Mossberg500':(0,0,1024),'Stock':(1024,0,512),'Forend':(1536,0,512),'MagazineTube':(1024,512,512)};W,H=2048,1024
    T={k:Image.new('RGB',(W,H),c) for k,c in(('c',(60,60,60)),('o',(255,130,200)),('n',(128,128,255)))}
    for m in mats:
      x,y,s=pos[m.name]
      for k,i in imgs(m).items():T[k].paste(pil(i,(s,s)),(x,y))
    for fc in b.faces:
      x,y,s=pos[mats[fc.material_index].name];v0=math.floor(sum(l[uv].uv.y for l in fc.loops)/len(fc.loops));u0=math.floor(sum(l[uv].uv.x for l in fc.loops)/len(fc.loops))
      for l in fc.loops:
        u,v=l[uv].uv;u=min(1,max(0,u-u0));v=min(1,max(0,v-v0));l[uv].uv=((x+u*s)/W,1-(y+(1-v)*s)/H)
  else:
    I=imgs(mats[0]);T={k:pil(i,(2048,2048) if k=='c' and i.size[0]>1500 and w!='pistola' else (1024,1024)) for k,i in I.items()}
  if w=='mp5':T['c']=T['c'].point(lambda v:int(255*(v/255)**.6)) # venía casi negro
  if w in('ak','m79','machete'): # la madera no es metal ni un espejo
    q=np.asarray(T['c'].resize(T['o'].size),dtype='f4');md=np.clip(((q[...,0]-q[...,2])/np.maximum(q.max(2),1)-.18)/.12,0,1);md*=np.clip((q.max(2)-55)/25,0,1);a=np.asarray(T['o'],dtype='f4').copy();a[...,2]*=1-md;a[...,1]=a[...,1]*(1-md)+np.maximum(a[...,1],128)*md;T['o']=Image.fromarray(a.astype('u1'))
  for k,i in T.items():i.save(f'sal/{w}_{k}.png');print(w,k,i.size,np.asarray(i).reshape(-1,3).mean(0).round())
  # piezas sueltas
  t=b.copy();bmesh.ops.remove_doubles(t,verts=t.verts,dist=1e-5);t.verts.ensure_lookup_table()
  key=lambda c:(round(c.x,4),round(c.y,4),round(c.z,4));pieza={};vis=set();tam={}
  for s in t.verts:
    if s in vis:continue
    st=[s];vis.add(s);c=[]
    while st:
      q=st.pop();c.append(q)
      for e in q.link_edges:
        z=e.other_vert(q)
        if z not in vis:vis.add(z);st.append(z)
    lo=[min(q.co[i] for q in c)*100 for i in range(3)];hi=[max(q.co[i] for q in c)*100 for i in range(3)];n=len({g for q in c for g in q.link_faces});r=cl(lo,hi,n)
    for q in c:
      for i in(-1,0,1):pieza.setdefault((round(q.co.x*1e4),round(q.co.y*1e4),round(q.co.z*1e4)),r)
  def de(v):
    a=v.co*1e4
    for d in((0,0,0),)+tuple((i,j,k) for i in(-1,0,1) for j in(-1,0,1) for k in(-1,0,1)):
      r=pieza.get((round(a.x)+d[0],round(a.y)+d[1],round(a.z)+d[2]),0)
      if r!=0:return r
    return 'body'
  cara={fc.index:de(fc.verts[0]) for fc in b.faces};tot=len(b.faces)
  for p in('body','slide','mag'):
    c=b.copy();c.faces.ensure_lookup_table();bmesh.ops.delete(c,geom=[x for x in c.faces if cara[x.index]!=p],context='FACES')
    if not c.faces:continue
    if w=='pistola': # el modelo viene aplastado de lado: se le devuelve la anchura real (2,5 cm)
      for v in c.verts:v.co.x=.002+(v.co.x-.002)*2 if p!='mag' else .002+v.co.x*1.35
    if w=='machete':
      for v in c.verts:v.co.x*=-1;v.co.z*=-1
    c.transform(Matrix.Translation(Vector(mv)*.01))
    if w=='pistola' and p=='mag': # cuerpo del cargador, que solo se ve al recargar
      c.faces.ensure_lookup_table();lay=c.loops.layers.uv[0];q=c.faces[0].loops[0][lay].uv.copy();r=bmesh.ops.create_cube(c,size=1);M=Matrix.Translation((-.002,-.018,-.005))@Matrix.Rotation(math.radians(-16),4,'X')@Matrix.Diagonal((.02,.03,.085,1));bmesh.ops.transform(c,matrix=M,verts=r['verts'])
      for x in {x for v in r['verts'] for x in v.link_faces}:
        for l in x.loops:l[lay].uv=q
    me=bpy.data.meshes.new(w+'_'+p);c.to_mesh(me);me.materials.clear()
    ob=bpy.data.objects.new(w+'_'+p,me);bpy.context.scene.collection.objects.link(ob)
    for x in me.polygons:x.use_smooth=True
    if 'n0' in me.attributes and not(mx and tot>mx):
      k=-1 if w=='machete' else 1;me.normals_split_custom_set([(v.vector[0]*k,v.vector[1],v.vector[2]*k) for v in me.attributes['n0'].data])
    if 'n0' in me.attributes:me.attributes.remove(me.attributes['n0'])
    if mx and tot>mx:
      m=ob.modifiers.new('d','DECIMATE');m.ratio=mx/tot;m.use_collapse_triangulate=True
    bpy.context.view_layer.update();P=[v.co for v in me.vertices];print(' ',ob.name,len(me.polygons),[round(min(v[i] for v in P),3) for i in range(3)],[round(max(v[i] for v in P),3) for i in range(3)]);sale.append(ob)
  for q in nn:bpy.data.objects.remove(q)
bpy.ops.object.select_all(action='DESELECT')
for o in sale:o.select_set(True)
bpy.ops.export_scene.gltf(filepath='sal/armas.glb',use_selection=True,export_materials='NONE',export_apply=True,export_yup=True,export_normals=True,export_texcoords=True,export_animations=False)
print(os.path.getsize('sal/armas.glb'))
