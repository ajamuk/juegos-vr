# Quita de la camioneta y su carga las caras que nadie puede ver desde la caja. Uso: python3 poda.py destino
import bpy,bmesh,sys,random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
random.seed(5);bpy.ops.wm.read_factory_settings(use_empty=True);O={}
for n in('camion','carga'):
  a=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'sal/{n}.glb');O[n]=[o for o in bpy.data.objects if o not in a and o.type=='MESH'][0]
vs=[];tr=[]
for o in O.values():
  k=len(vs);vs+=[v.co.copy() for v in o.data.vertices];tr+=[[i+k for i in p.vertices] for p in o.data.polygons]
T=BVHTree.FromPolygons(vs,tr);ojos=[Vector((random.uniform(-1.15,1.15),-random.uniform(-1.3,1.7),random.uniform(1.35,2.75))) for _ in range(150)] # x, y=-z, z=altura
for n,o in O.items():
  b=bmesh.new();b.from_mesh(o.data);fu=[]
  for f in b.faces:
    c=f.calc_center_median();P=[c]+[c.lerp(v.co,.85) for v in f.verts];ve=False
    for e in ojos:
      if (e-c).dot(f.normal)<=0:continue
      for p in P:
        d=(p-e);l=d.length;h=T.ray_cast(e,d/l,l-.004)
        if h[0] is None:ve=True;break
      if ve:break
    if not ve:fu.append(f)
  t=len(b.faces);bmesh.ops.delete(b,geom=fu,context='FACES')
  nl=None;b.to_mesh(o.data);print(n,t,'->',len(b.faces));bpy.ops.object.select_all(action='DESELECT');o.select_set(True);o.name=n
  bpy.ops.export_scene.gltf(filepath=f'{sys.argv[1]}/{n}.glb',use_selection=True,export_materials='NONE',export_animations=False)
