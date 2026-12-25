# Árbol de Poly Haven (tree_small_02, CC0, 2 millones de triángulos) -> tronco ligero + copa de tarjetas hechas con fotos de sus propias ramas
import bpy,bmesh,math,sys,os,json
import numpy as np
from mathutils import Vector,Matrix
from PIL import Image
K=int(os.environ.get('K',54));CS=int(os.environ.get('CS',216));COL=12;V=2
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
bpy.ops.import_scene.gltf(filepath='/root/ph/rep/polyhaven-models-nature-5/tree_small_02/1k/tree_small_02_1k.gltf');o=[o for o in bpy.data.objects if o.type=='MESH'][0];me=o.data
n=len(me.polygons);mi=np.empty(n,'i4');me.polygons.foreach_get('material_index',mi);ce=np.empty(n*3,'f4');me.polygons.foreach_get('center',ce);ce=ce.reshape(-1,3);R=np.array(o.matrix_world.to_3x3());ce=ce@R.T+np.array(o.matrix_world.translation);nom=[m.name for m in me.materials];print(nom,np.bincount(mi),ce.min(0),ce.max(0))
ar=np.empty(n,'f4');me.polygons.foreach_get('area',ar);hoja=nom.index('tree_small_02_leaves');rama=nom.index('tree_small_02_branches');tron=nom.index('tree_small_02_trunk')
for k in range(3):q=ce[mi==k];print(nom[k],len(q),q.min(0),q.max(0),'area',ar[mi==k].sum())
# grupos de hojas (k-medias sobre una muestra)
H=ce[mi==hoja];rn=np.random.default_rng(3);M=H[rn.choice(len(H),40000)];C=M[rn.choice(len(M),K)]
for _ in range(25):
  d=((M[:,None]-C[None])**2).sum(2).argmin(1);C=np.array([M[d==k].mean(0) if (d==k).any() else M[rn.integers(len(M))] for k in range(K)])
# ramitas y hojas de cada grupo como malla aparte
sel=np.where((mi==hoja)|((mi==rama)))[0];g=np.empty(len(sel),'i4')
for i in range(0,len(sel),200000):g[i:i+200000]=((ce[sel[i:i+200000],None]-C[None])**2).sum(2).argmin(1)
dist=np.sqrt(((ce[sel]-C[g])**2).sum(1));g[(dist>1.0)&(mi[sel]==rama)]=-1
vi=np.empty(len(me.loops),'i4');me.loops.foreach_get('vertex_index',vi);uv=np.empty(len(me.loops)*2,'f4');me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);co=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',co);co=co.reshape(-1,3)@R.T+np.array(o.matrix_world.translation)
ls=np.empty(n,'i4');me.polygons.foreach_get('loop_start',ls);assert len(me.loops)==3*n
no=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('normal',no)
def malla(nm,f,lados=None):
  L=(ls[f][:,None]+np.arange(3)).ravel();vv,inv=np.unique(vi[L],return_inverse=True);m=bpy.data.meshes.new(nm);m.vertices.add(len(vv));m.vertices.foreach_set('co',co[vv].ravel());m.loops.add(len(L));m.loops.foreach_set('vertex_index',inv.astype('i4'));m.polygons.add(len(f));m.polygons.foreach_set('loop_start',np.arange(len(f),dtype='i4')*3);m.polygons.foreach_set('material_index',mi[f]);m.polygons.foreach_set('use_smooth',np.ones(len(f),bool));u=m.uv_layers.new();u.data.foreach_set('uv',uv[L].ravel())
  for q in me.materials:m.materials.append(q)
  m.update(calc_edges=True);x=bpy.data.objects.new(nm,m);S.collection.objects.link(x);return x
gru=[malla(f'g{k}',sel[g==k]) for k in range(K)];resto=malla('resto',np.concatenate([np.where(mi==tron)[0],sel[g==-1]]));bpy.data.objects.remove(o)
# hojas de plátano a la luz de la tarde: verde algo apagado, con algunas hojas secas
S.render.engine='CYCLES';S.cycles.samples=24;S.cycles.use_denoising=False;S.render.film_transparent=True;S.render.resolution_x=S.render.resolution_y=CS*2;S.render.use_persistent_data=True;S.view_settings.view_transform='Standard';S.cycles.max_bounces=5;S.render.image_settings.color_mode='RGBA'
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;N=w.node_tree.nodes;Lk=w.node_tree.links;gd=N.new('ShaderNodeTexGradient');tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,math.pi/2,0);rp=N.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].color=(.34,.29,.24,1);rp.color_ramp.elements[0].position=.3;rp.color_ramp.elements[1].color=(1.25,1.3,1.4,1);rp.color_ramp.elements[1].position=.85
sx=N.new('ShaderNodeSeparateXYZ');mr=N.new('ShaderNodeMapRange');mr.inputs[1].default_value=-1;Lk.new(tc.outputs['Generated'],sx.inputs[0]);Lk.new(sx.outputs[2],mr.inputs[0]);Lk.new(mr.outputs[0],rp.inputs[0]);Lk.new(rp.outputs[0],N['Background'].inputs[0]);N['Background'].inputs[1].default_value=1.15
c=bpy.data.cameras.new('c');c.type='ORTHO';cam=bpy.data.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam
W=COL*CS;F=math.ceil(K*V/COL);A=np.zeros((F*CS,W,4),'f4');tar=[];cen=H.mean(0);cen[2]-=.3
for x in gru:x.visible_camera=False
resto.visible_camera=False
for k,x in enumerate(gru):
  P=np.empty(len(x.data.vertices)*3,'f4');x.data.vertices.foreach_get('co',P);P=P.reshape(-1,3);x.visible_camera=True;ha=C[k]-cen;ha/=np.linalg.norm(ha)
  for v in range(V):
    an=math.atan2(ha[1],ha[0])+(0 if v==0 else math.pi/2)+rn.uniform(-.35,.35);el=max(-.15,min(.9,ha[2]*.8)) if v==0 else rn.uniform(.0,.25)+(.75 if ha[2]>.6 else 0);d=Vector((math.cos(an)*math.cos(el),math.sin(an)*math.cos(el),math.sin(el)));q=d.to_track_quat('Z','Y');r=q@Vector((1,0,0));u=q@Vector((0,1,0))
    a=P@np.array(r);b=P@np.array(u);lo=lambda z:np.percentile(z,.6);hi=lambda z:np.percentile(z,99.4);a0,a1,b0,b1=lo(a),hi(a),lo(b),hi(b);s=max(a1-a0,b1-b0)*1.03;ca,cb=(a0+a1)/2,(b0+b1)/2;cc=r*ca+u*cb+d*float(np.dot(C[k],np.array(d)))
    cam.location=cc+d*8;cam.rotation_mode='QUATERNION';cam.rotation_quaternion=q;c.ortho_scale=s;S.render.filepath='/tmp/_t.png';bpy.ops.render.render(write_still=True)
    im=np.asarray(Image.open('/tmp/_t.png'),dtype='f4');im=np.dstack([im[...,:3]*im[...,3:]/255,im[...,3]]).reshape(CS,2,CS,2,4).mean((1,3));i=len(tar);y,xx=i//COL,i%COL;A[y*CS:(y+1)*CS,xx*CS:(xx+1)*CS]=im
    # recorte del cuadrado a lo que de verdad ocupa la rama
    al=im[...,3]>60;ys=np.where(al.any(1))[0];xs=np.where(al.any(0))[0];t=(xs[0]/CS,(xs[-1]+1)/CS,ys[0]/CS,(ys[-1]+1)/CS);tar.append((cc,r,u,d,s,t,i))
  x.visible_camera=False
  if k%10==0:print('grupo',k,flush=True)
# color extendido por debajo del recorte para que no salga borde oscuro al alejarse
rgb=np.where(A[...,3:]>0,A[...,:3]*255/np.maximum(A[...,3:],1),0);w_=(A[...,3]>40).astype('f4');acc=rgb*w_[...,None];ww=w_.copy()
def red(z,s):return np.asarray(Image.fromarray(z,'F').resize(s,Image.BOX))
niv=[];sz=(W,F*CS)
for q in(4,16,64):
  t=(max(1,W//q),max(1,F*CS//q));a=np.dstack([red(acc[...,j],t) for j in range(3)]);b=red(ww,t);niv.append(np.dstack([np.asarray(Image.fromarray((a[...,j]/np.maximum(b,1e-4)*(b>1e-4)).astype('f4'),'F').resize(sz,Image.BILINEAR)) for j in range(3)]));mk=np.asarray(Image.fromarray((b>.02).astype('f4'),'F').resize(sz,Image.NEAREST));niv[-1]=np.dstack([niv[-1],mk])
out=niv[2][...,:3]
for z in niv[1::-1]:out=np.where(z[...,3:]>.5,z[...,:3],out)
out=np.where(w_[...,None]>0,rgb,out);im=Image.fromarray(np.dstack([np.clip(out,0,255),np.clip(A[...,3]*1.25,0,255)]).astype('u1'))
im=im.resize((2048,1024 if F*CS<=W*.55 else 2048),Image.LANCZOS);im.save('sal/arbol_hojas_c.png')
# geometría
b=bmesh.new();uvl=b.loops.layers.uv.new();nn=[]
for cc,r,u,d,s,t,i in tar:
  y,xx=i//COL,i%COL;q=[]
  for a,e in((t[0],t[3]),(t[1],t[3]),(t[1],t[2]),(t[0],t[2])):q.append((cc+r*(a-.5)*s+u*(.5-e)*s,((xx+a)/COL,1-(y+e)/F)))
  fc=b.faces.new([b.verts.new(p) for p,_ in q])
  for l,(p,z) in zip(fc.loops,q):l[uvl].uv=z;nn.append(((p-Vector(cen))*Vector((1,1,1))).normalized())
m=bpy.data.meshes.new('copa');b.to_mesh(m);m.normals_split_custom_set([tuple(v) for v in nn]);copa=bpy.data.objects.new('copa',m);S.collection.objects.link(copa)
bpy.context.view_layer.objects.active=resto;resto.select_set(True)
# tronco: solo madera gruesa
b=bmesh.new();b.from_mesh(resto.data);bmesh.ops.delete(b,geom=[f for f in b.faces if f.material_index!=tron],context='FACES');bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-4);b.to_mesh(resto.data);t=len(b.faces);b.free();mo=resto.modifiers.new('d','DECIMATE');mo.ratio=min(1,1500/t);bpy.ops.object.modifier_apply(modifier='d');resto.name='tronco';resto.data.materials.clear();print('tronco',t,len(resto.data.polygons));
bpy.ops.object.select_all(action='DESELECT');copa.select_set(True);resto.select_set(True)
bpy.ops.export_scene.gltf(filepath='sal/arbol.glb',use_selection=True,export_materials='NONE',export_yup=True,export_animations=False);print('tarjetas',len(tar),os.path.getsize('sal/arbol.glb'),im.size)
B='/root/ph/rep/polyhaven-models-nature-5/tree_small_02/1k/textures/tree_small_02_';Image.open(B+'diff_1k.jpg').convert('RGB').resize((512,512)).save('sal/arbol_c.png')
