# Brazo de Microsoft Rocketbox (MIT) -> mano articulada del juego: sal/brazo.json + sal/brazo.bin
import bpy,json,os,struct,sys
import numpy as np
from mathutils import Vector,Matrix,Quaternion
F='/home/user/vvanghelue/mini-cry/public/models/fp/arms_military.glb';LADO=sys.argv[1] if len(sys.argv)>1 else 'R'
b=open('/root/z2/out/assets/mano.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);nod=J['nodes'];par={}
for i,q in enumerate(nod):
  for c in q.get('children',[]):par[c]=i
def W(i):
  q=nod[i];
  if 'matrix' in q:M=Matrix(np.array(q['matrix']).reshape(4,4).T.tolist())
  else:
    r=q.get('rotation',[0,0,0,1]);M=Matrix.LocRotScale(Vector(q.get('translation',[0,0,0])),Quaternion((r[3],r[0],r[1],r[2])),Vector(q.get('scale',[1,1,1])))
  return W(par[i])@M if i in par else M
js=[nod[i]['name'] for i in J['skins'][0]['joints']];V0={nod[i]['name']:W(i) for i in J['skins'][0]['joints']};inv=V0['wrist'].inverted();V0={k:inv@m for k,m in V0.items()}
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=F)
def sua(o): # suaviza la malla (se veía facetada de cerca)
  import bmesh
  b=bmesh.new();b.from_mesh(o.data);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);bmesh.ops.join_triangles(b,faces=b.faces,angle_face_threshold=.7,angle_shape_threshold=.9);b.to_mesh(o.data)
  for p in o.data.polygons:p.use_smooth=True
  for m in list(o.modifiers):o.modifiers.remove(m)
  o.data.shape_keys and o.shape_key_clear();m=o.modifiers.new('s','SUBSURF');m.levels=1
  bpy.context.view_layer.update();n=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()),preserve_all_data_layers=True,depsgraph=bpy.context.evaluated_depsgraph_get());o.modifiers.clear();o.data=n
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];o=bpy.data.objects['arms'];sua(o);me=o.data;g=lambda v:Vector((v[0],v[2],-v[1]))
B={x.name:g(arm.matrix_world@x.head_local) for x in arm.data.bones if x.name.endswith('.'+LADO)};B={k[:-2]:v for k,v in B.items()}
f=(B['Middle1']-B['Wrist']).normalized();r=B['Pinky1']-B['Index1'];up=r.cross(f).normalized();r=f.cross(up).normalized()
print('pulgar hacia la palma (debe ser <0):',(B['Thumb3']-B['Wrist']).dot(up),'punta media:',(B['Middle3']-B['Middle1']).dot(up))
M=Matrix((r,up,-f)).transposed().to_4x4();M.translation=B['Wrist'];iM=M.inverted();P={k:iM@v for k,v in B.items()}
vs=[iM@g(o.matrix_world@v.co) for v in me.vertices]
gn={i:x.name for i,x in enumerate(o.vertex_groups)}
# puntas: vértice más lejano de cada última falange
def punta(bn,pv):
  d=(P[bn]-P[pv]).normalized();q=[(vs[v.index]-P[bn]).dot(d) for v in me.vertices if any(gn[w.group]==bn+'.'+LADO and w.weight>.5 for w in v.groups)];return P[bn]+d*max(q)
R={'wrist':Matrix()};L=lambda a,m:None
def pon(nm,pos,ref):# marco: el de la mano de referencia, girado lo justo para que -Z mire al siguiente hueso
  q=V0[nm].to_quaternion()
  if ref is not None:
    z=q@Vector((0,0,-1));q=z.rotation_difference((ref-pos).normalized())@q
  R[nm]=Matrix.LocRotScale(pos,q,None)
mp={}
for d in['Index','Middle','Ring','Pinky']:
  l=d.lower()+'-finger-';mc=V0[l+'metacarpal'].translation.copy();k=(P[d+'1'].length/V0[l+'phalanx-proximal'].translation.length);mc*=k;t=punta(d+'3',d+'2')
  pon(l+'metacarpal',mc,P[d+'1']);pon(l+'phalanx-proximal',P[d+'1'],P[d+'2']);pon(l+'phalanx-intermediate',P[d+'2'],P[d+'3']);pon(l+'phalanx-distal',P[d+'3'],t);pon(l+'tip',t,None);R[l+'tip']=Matrix.LocRotScale(t,R[l+'phalanx-distal'].to_quaternion(),None)
  for i,s in((1,'phalanx-proximal'),(2,'phalanx-intermediate'),(3,'phalanx-distal')):mp[d+str(i)]=l+s
t=punta('Thumb3','Thumb2');pon('thumb-metacarpal',P['Thumb1'],P['Thumb2']);pon('thumb-phalanx-proximal',P['Thumb2'],P['Thumb3']);pon('thumb-phalanx-distal',P['Thumb3'],t);R['thumb-tip']=Matrix.LocRotScale(t,R['thumb-phalanx-distal'].to_quaternion(),None)
mp|={'Thumb1':'thumb-metacarpal','Thumb2':'thumb-phalanx-proximal','Thumb3':'thumb-phalanx-distal','Wrist':'wrist','LowerArm':'antebrazo','UpperArm':'antebrazo'}
el=P['LowerArm'];R['antebrazo']=Matrix.LocRotScale(Vector(),Vector((0,0,1)).rotation_difference(el.normalized()),None) # +Z hacia el codo
print('codo',el[:],'escala mano',P['Middle1'].length,V0['middle-finger-phalanx-proximal'].translation.length)
names=list(R);
def pes(v):
  w={};
  for x in v.groups:
    nm=gn[x.group]
    if nm.endswith('.'+LADO):w[mp[nm[:-2]]]=w.get(mp[nm[:-2]],0)+x.weight
  s=sorted(w.items(),key=lambda a:-a[1])[:4];t=sum(a[1] for a in s) or 1;return[(names.index(a),c/t) for a,c in s]
le=el.length;ed=el.normalized();sel=[]
for p in me.polygons:
  c=[me.vertices[i] for i in p.vertices]
  if all(any(gn[x.group].endswith('.'+LADO) and x.weight>.01 for x in v.groups) for v in c) and all(vs[v.index].dot(ed)<le+.05 for v in c):sel.append(p)
uv=me.uv_layers[0].data;nm=me.corner_normals;mapa={};pos=[];nor=[];uvs=[];ji=[];jw=[];idx=[];r3=(iM.to_3x3()@Matrix(((1,0,0),(0,0,1),(0,-1,0))))@o.matrix_world.to_3x3()
for p in sel:
  li=list(p.loop_indices)
  for k in range(1,len(li)-1):
    for l in(li[0],li[k],li[k+1]):
      vi=me.loops[l].vertex_index;nn=(r3@nm[l].vector).normalized();key=(vi,tuple(round(x,4) for x in uv[l].uv),tuple(round(x,2) for x in nn))
      if key not in mapa:
        mapa[key]=len(pos);pos.append(vs[vi][:]);nor.append(nn[:]);uvs.append((uv[l].uv[0],1-uv[l].uv[1]));w=pes(me.vertices[vi]);w+=[(0,0.)]*(4-len(w));ji.append([a for a,_ in w]);jw.append([c for _,c in w])
      idx.append(mapa[key])
# tapa del codo: abanico hacia el centro de cada borde abierto lejano
from collections import Counter
ek=lambda i:tuple(round(x,5) for x in pos[i]);C=Counter()
for i in range(0,len(idx),3):
  t=idx[i:i+3]
  for a,b2 in((0,1),(1,2),(2,0)):C[(ek(t[a]),ek(t[b2]))]+=1
bo=[(a,b2) for (a,b2) in C if (b2,a) not in C and Vector(a).dot(ed)>le*.6];print('borde abierto',len(bo))
if bo:
  ce=sum((Vector(a) for a,_ in bo),Vector())/len(bo)+ed*.02;bi={ek(i):i for i in range(len(pos))};c0=len(pos);q=bi[bo[0][0]]
  pos.append(ce[:]);nor.append(ed[:]);uvs.append(uvs[q]);ji.append([names.index('antebrazo'),0,0,0]);jw.append([1,0,0,0])
  for a,b2 in bo:idx+=[bi[b2],bi[a],c0]
ref={}
for d,l in [(d,[f'{d}-finger-'+k for k in('metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip')]) for d in('index','middle','ring','pinky')]+[('thumb',['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'])]:
  for i,k in enumerate(l):
    a=V0 if d=='thumb' or i else R;q=((a[l[i-1]] if i else a['wrist']).inverted()@a[k]).to_quaternion();ref[k]=[q.x,q.y,q.z,q.w]
h={'recta':ref,'huesos':{k:[x for c in zip(*R[k]) for x in c] for k in names},'nv':len(pos),'ni':len(idx)}
json.dump(h,open('sal/brazo.json','w'))
with open('sal/brazo.bin','wb') as q:
  q.write(np.array(pos,'<f4').tobytes()+np.array(nor,'<f4').tobytes()+np.array(uvs,'<f4').tobytes()+np.array(jw,'<f4').tobytes()+np.array(ji,'u1').tobytes()+np.array(idx,'<u2').tobytes())
print('tris',len(idx)//3,'verts',len(pos),os.path.getsize('sal/brazo.bin'))
from PIL import Image
for n in me.materials[0].node_tree.nodes:
  if n.type=='TEX_IMAGE':
    k='c' if any(l.to_socket.name=='Base Color' for l in n.outputs[0].links) else 'n' if any(l.to_node.type=='NORMAL_MAP' for l in n.outputs[0].links) else 'o'
    n.image.filepath_raw='/tmp/_b.png';n.image.file_format='PNG';n.image.save();Image.open('/tmp/_b.png').convert('RGB').resize((1024,1024),Image.LANCZOS).save(f'sal/brazo_{k}.png')
