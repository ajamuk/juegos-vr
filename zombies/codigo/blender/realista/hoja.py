# lámina de vista previa: blender -> hoja.py salida.png a.glb b.gltf ...  (EEVEE no disponible sin GPU: Cycles con pocas muestras)
import bpy,sys,math,mathutils
out,*fs=sys.argv[1:];bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;x=0;S.render.engine='CYCLES';S.cycles.samples=24;S.cycles.use_denoising=True
cols=4
for i,f in enumerate(fs):
  a=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f);n=[o for o in bpy.data.objects if o not in a];bpy.context.view_layer.update()
  ms=[o for o in n if o.type=='MESH'];P=[o.matrix_world@mathutils.Vector(c) for o in ms for c in o.bound_box];lo=[min(p[k] for p in P) for k in range(3)];hi=[max(p[k] for p in P) for k in range(3)]
  s=2/max(h-l for h,l in zip(hi,lo));e=bpy.data.objects.new('e',None);S.collection.objects.link(e)
  for o in n:
    if o.parent is None:o.parent=e
  tris=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in ms);print(f.split('/')[-1],'tris',tris,'tam',[round(h-l,3) for h,l in zip(hi,lo)],'lo',[round(v,3) for v in lo],[ (o.name,len(o.data.polygons)) for o in ms][:14])
  c=[(h+l)/2 for h,l in zip(hi,lo)];q=mathutils.Matrix.Translation(((i%cols)*2.4,0,-(i//cols)*2.0))@mathutils.Matrix.Rotation(math.radians(20),4,'X')@mathutils.Matrix.Rotation(math.radians(float(__import__('os').environ.get('GIRO','55'))),4,'Z')@mathutils.Matrix.Scale(s,4)@mathutils.Matrix.Translation([-v for v in c]);e.matrix_world=q
r=(len(fs)+cols-1)//cols;cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=max(2.4*min(cols,len(fs)),2*r);co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;co.location=((min(cols,len(fs))-1)*1.2,-20,-(r-1));co.rotation_euler=(math.pi/2,0,0)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.55,.6,1)
for lo,e in(((-5,-8,8),900),((12,-6,3),500)):
  l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=3;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=lo;o.rotation_euler=(mathutils.Vector((3,0,-1))-mathutils.Vector(lo)).to_track_quat('-Z','Y').to_euler()
S.view_settings.view_transform='AgX';W=min(cols,len(fs))*2.4;H=2*r;S.render.resolution_x=int(1500*(W/max(W,H)));S.render.resolution_y=int(1500*(H/max(W,H)));S.render.filepath=out;bpy.ops.render.render(write_still=True)
