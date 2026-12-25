// Mano y antebrazo articulados con las articulaciones de WebXR. La malla es el brazo táctico de Microsoft Rocketbox (licencia MIT).
// Marco de cada articulación: -Z hacia la punta del dedo, +Y hacia el dorso. Doblar un dedo es girar en X negativo.
import * as T from 'three';
import {EQ} from './equipo.js';
export const DEDOS={thumb:['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],...Object.fromEntries(['index','middle','ring','pinky'].map(d=>[d,['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'].map(k=>`${d}-finger-${k}`)]))};
let M=null;
export function preparaMano(){const B=EQ.brazo,W={},names=Object.keys(B.huesos),par={antebrazo:'wrist'};for(const n of names)W[n]=new T.Matrix4().fromArray(B.huesos[n]);
 for(const d of Object.values(DEDOS))d.forEach((n,i)=>par[n]=i?d[i-1]:'wrist');
 M={names,W,geo:B.g,bi:names.map(n=>W[n].clone().invert()),par,recta:B.recta};return M}
const E=new T.Euler(),Q=new T.Quaternion(),Z=new T.Vector3(0,0,1),A=new T.Vector3();
export class Mano extends T.Group{
 constructor(izq){super();this.mesh=new T.SkinnedMesh(M.geo,EQ.m.brazo);this.mesh.frustumCulled=false;this.b={};this.base={};const bones=M.names.map(n=>{const b=new T.Bone();b.name=n;this.b[n]=b;return b});
  for(const n of M.names){const pa=M.par[n],l=pa?M.W[pa].clone().invert().multiply(M.W[n]):new T.Matrix4(),b=this.b[n];l.decompose(b.position,b.quaternion,b.scale);if(M.recta[n])b.quaternion.fromArray(M.recta[n]);this.base[n]=b.quaternion.clone();(pa?this.b[pa]:this.mesh).add(b)}
  this.mesh.bind(new T.Skeleton(bones,M.bi),new T.Matrix4());this.giro=new T.Group();this.giro.add(this.mesh);this.add(this.giro);if(izq)this.scale.x=-1}
 // el antebrazo mira al codo (posición en el mundo), sin doblar la muñeca más de lo que se puede
 codo(p){this.updateWorldMatrix(true,true);const a=A.copy(p);this.b.wrist.worldToLocal(a).normalize();const g=a.angleTo(Z),q=Q.setFromUnitVectors(Z,a);if(g>.85)q.slerp(new T.Quaternion(),1-.85/g);this.b.antebrazo.quaternion.slerp(q,.35)}
 // f: grados. dedo: [abrir, nudillo, media, punta]; pulgar: [meta x, meta y, próxima, punta]
 dedo(d,f){const l=DEDOS[d],g=(n,x,y=0)=>this.b[n].quaternion.copy(this.base[n]).multiply(Q.setFromEuler(E.set(-x*Math.PI/180,y*Math.PI/180,0,'YXZ')));if(d==='thumb'){g(l[0],f[0],f[1]);g(l[1],f[2]);g(l[2],f[3])}else{g(l[1],f[1],f[0]);g(l[2],f[2]);g(l[3],f[3])}}
 // pose de agarre: {p,q} de la muñeca y dedos; t = cuánto se aprieta el gatillo
 pose(a,t=0){this.a=a;this.giro.position.fromArray(a.p);this.giro.quaternion.fromArray(a.q);for(const d in DEDOS)if(d!=='index')this.dedo(d,a[d]);this.gatillo(t)}
 gatillo(t){const a=this.a;if(!a)return;this.dedo('index',a.index.map((v,i)=>v+((a.index2||a.index)[i]-v)*t))}}
