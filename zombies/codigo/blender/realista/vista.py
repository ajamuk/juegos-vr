import bpy,math
from mathutils import Vector
from PIL import Image
g=lambda p:Vector((p[0],-p[2],p[1]))
def vista(sal,cams,W=900,H=560,s=20,fov=75):
  S=bpy.context.scene;w=bpy.data.worlds.new('v');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.6,.68,1);l=bpy.data.lights.new('s','SUN');l.energy=2.5;l.angle=.1;o=bpy.data.objects.new('s',l);S.collection.objects.link(o);o.rotation_euler=(.7,.5,.3)
  S.view_settings.view_transform='AgX';S.cycles.samples=s;S.cycles.use_denoising=True;S.render.resolution_x=W;S.render.resolution_y=H;I=[]
  for a,b in cams:
    c=bpy.data.cameras.new('c');c.angle=math.radians(fov);q=bpy.data.objects.new('c',c);S.collection.objects.link(q);q.location=g(a);q.rotation_euler=(g(b)-g(a)).to_track_quat('-Z','Y').to_euler();S.camera=q;S.render.filepath='/tmp/_v.png';bpy.ops.render.render(write_still=True);I.append(Image.open('/tmp/_v.png').convert('RGB'));bpy.data.objects.remove(q)
  m=Image.new('RGB',(W*2,H*((len(I)+1)//2)));[m.paste(im,((i%2)*W,(i//2)*H)) for i,im in enumerate(I)];m.save(sal);bpy.data.objects.remove(o)
