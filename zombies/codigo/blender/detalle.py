# Texturas de detalle del suelo: adoquín y losa, con media 1 para multiplicar por la luz calculada
import sys;sys.path.insert(0,'/root/bk');from calle import *;import cv2;from PIL import Image
cam=ajusta(48);G=Fachada((-5,0),(5,0),1,1);O=[]
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=.6
l=bpy.data.lights.new('s','SUN');l.energy=2.5;l.angle=.1;o=bpy.data.objects.new('s',l);o.rotation_euler=(.9,.2,.4);S.collection.objects.link(o)
for m in(suelo_adoquin(),suelo_losa('#a9a39a',.6,.4)):
    me=bpy.data.meshes.new('p');me.from_pydata([(-1,-1,0),(6,-1,0),(6,6,0),(-1,6,0)],[],[(0,1,2,3)]);u=me.uv_layers.new(name='UVMap');u.data.foreach_set('uv',[-1,-1,6,-1,6,6,-1,6]);me.materials.append(m);b=bpy.data.objects.new('p',me);S.collection.objects.link(b);cam.data.clip_end=10
    dispara(cam,((1,0,0,2.4),(0,1,0,2.4),(0,0,1,2),(0,0,0,1)),4.8,4.8,256,'/tmp/d.exr');bpy.data.objects.remove(b);a=lee_exr('/tmp/d.exr')[...,:3].copy();n=1024;k=a.shape[0]-n
    r=np.linspace(0,1,k)[:,None,None]   # une los bordes
    t=a[:n].copy();t[:k]=a[n:n+k]*(1-r)+a[:k]*r;t=t[:,:];q=t[:,:n].copy();rr=r.reshape(1,k,1);q[:,:k]=t[:,n:n+k]*(1-rr)+t[:,:k]*rr
    # quita manchas grandes y deja media 1
    g=np.tile(q,(3,3,1));g=cv2.resize(cv2.GaussianBlur(cv2.resize(g,(768,768),interpolation=cv2.INTER_AREA),(0,0),40),(3*n,3*n))[n:2*n,n:2*n];q=q/g*np.array([1,1,1]);O.append((np.clip(q*.5,0,1)**(1/2.2)*255).astype('uint8'))
os.makedirs('/root/z2/out/assets/madrid',exist_ok=True);Image.fromarray(np.concatenate(O,0)).save('/root/z2/out/assets/madrid/detalle.jpg',quality=88)
