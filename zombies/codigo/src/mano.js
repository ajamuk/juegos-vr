// Mano articulada con las 25 articulaciones de WebXR. La malla es la de @webxr-input-profiles (licencia MIT).
// Marco de cada articulación: -Z hacia la punta del dedo, +Y hacia el dorso. Doblar un dedo es girar en X negativo.
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
export const DEDOS={thumb:['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],...Object.fromEntries(['index','middle','ring','pinky'].map(d=>[d,['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'].map(k=>`${d}-finger-${k}`)]))};
let M=null;
export async function cargaMano(url='assets/mano.glb'){const g=await new GLTFLoader().loadAsync(url);let sk=null;g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isSkinnedMesh)sk=o});
 const names=sk.skeleton.bones.map(b=>b.name),W={};sk.skeleton.bones.forEach(b=>W[b.name]=b.matrixWorld.clone());const inv=W.wrist.clone().invert();for(const k in W)W[k].premultiply(inv);
 const geo=sk.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,sk.matrixWorld)),bi=names.map(n=>W[n].clone().invert()),par={};for(const d of Object.values(DEDOS))d.forEach((n,i)=>par[n]=i?d[i-1]:'wrist');
 // guante táctico: dorso oscuro, palma algo más clara, nudillos reforzados y puntas gastadas
 const p=geo.attributes.position,n=geo.attributes.normal,col=[],K=[...['index','middle','ring','pinky'].map(d=>new T.Vector3().setFromMatrixPosition(W[d+'-finger-phalanx-proximal']))],v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const palma=Math.max(0,-n.getY(i)),kn=Math.max(...K.map(k=>1-Math.min(1,Math.hypot(v.x-k.x,v.z-k.z)/.013)))*(n.getY(i)>.2?1:0),f=.75+.25*Math.sin(v.x*900)*Math.sin(v.z*800);const a=[.022,.023,.022],b=[.075,.062,.045],c=[.007,.007,.008];for(let j=0;j<3;j++)col.push((a[j]*(1-palma)+b[j]*palma)*(1-Math.min(1,kn*2.5))*f+c[j]*Math.min(1,kn*2.5))}
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));for(const k of Object.keys(geo.attributes))if(/^uv|tangent/.test(k))geo.deleteAttribute(k);
 // manga de tela con pliegues, desde la muñeca hacia el codo (+Z)
 const pf=[];for(let i=0;i<=16;i++){const t=i/16;pf.push(new T.Vector2(.034+.016*t+.0028*Math.sin(t*23)+.0018*Math.sin(t*51)+(i===0?-.002:i===1?.003:0),t*.27-.004))}for(let i=1;i<=4;i++){const k=i/4*Math.PI/2;pf.push(new T.Vector2(Math.max(.0001,.05*Math.cos(k)),.266+.045*Math.sin(k)))}const mg=new T.LatheGeometry(pf,22);mg.rotateX(Math.PI/2);{const q=mg.attributes.position,c=[];for(let i=0;i<q.count;i++){const a=Math.atan2(q.getY(i),q.getX(i)),z=q.getZ(i),w=1+.05*Math.sin(a*3+z*60);q.setXY(i,q.getX(i)*w*1.05,q.getY(i)*w*.86);const f=.7+.3*Math.sin(z*150+a*2);c.push(.045*f,.052*f,.028*f)}mg.setAttribute('color',new T.Float32BufferAttribute(c,3));mg.computeVertexNormals()}
 M={names,W,geo,bi,par,manga:mg};return M}
const mt=()=>M.mat||(M.mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,envMapIntensity:.8,side:T.DoubleSide}));
const E=new T.Euler(),Q=new T.Quaternion();
export class Mano extends T.Group{
 constructor(izq){super();this.mesh=new T.SkinnedMesh(M.geo,mt());this.mesh.frustumCulled=false;this.b={};this.base={};const bones=M.names.map(n=>{const b=new T.Bone();b.name=n;this.b[n]=b;return b});
  for(const n of M.names){const pa=M.par[n],l=pa?M.W[pa].clone().invert().multiply(M.W[n]):new T.Matrix4(),b=this.b[n];l.decompose(b.position,b.quaternion,b.scale);this.base[n]=b.quaternion.clone();(pa?this.b[pa]:this.mesh).add(b)}
  this.mesh.bind(new T.Skeleton(bones,M.bi),new T.Matrix4());this.giro=new T.Group();this.giro.add(this.mesh,new T.Mesh(M.manga,mt()));this.add(this.giro);this.manga=this.giro.children[1];this.manga.frustumCulled=false;if(izq)this.scale.x=-1}
 // f: grados. dedo: [abrir, nudillo, media, punta]; pulgar: [meta x, meta y, próxima, punta]
 dedo(d,f){const l=DEDOS[d],g=(n,x,y=0)=>this.b[n].quaternion.copy(this.base[n]).multiply(Q.setFromEuler(E.set(-x*Math.PI/180,y*Math.PI/180,0,'YXZ')));if(d==='thumb'){g(l[0],f[0],f[1]);g(l[1],f[2]);g(l[2],f[3])}else{g(l[1],f[1],f[0]);g(l[2],f[2]);g(l[3],f[3])}}
 // pose de agarre: {p,q} de la muñeca y dedos; t = cuánto se aprieta el gatillo
 pose(a,t=0){this.a=a;this.giro.position.fromArray(a.p);this.giro.quaternion.fromArray(a.q);for(const d in DEDOS)if(d!=='index')this.dedo(d,a[d]);this.gatillo(t)}
 gatillo(t){const a=this.a;if(!a)return;this.dedo('index',a.index.map((v,i)=>v+((a.index2||a.index)[i]-v)*t))}}
