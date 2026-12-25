// Armas y brazos reales (modelos libres, créditos en index.html): geometría por piezas y texturas KTX2. Se preparan con blender/equipo.py y brazo.py
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
let kl=null;export const ktx=ren=>kl??=new KTX2Loader().setTranscoderPath('assets/basis/').detectSupport(ren);
const DIR='assets/equipo/';
export async function materialPBR(n,ren,o={}){const k=ktx(ren),[c,m,r]=await Promise.all(['c','n','o'].map(s=>k.loadAsync(`${o.dir||DIR}${n}_${s}.ktx2`)));for(const t of[c,m,r]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}
 delete o.dir;return new T.MeshStandardMaterial({map:c,normalMap:m,roughnessMap:r,metalnessMap:r,aoMap:r,roughness:1,metalness:1,...o})}
// ajustes de cada material: el escaneado manda, solo se corrige lo que se veía raro con la luz del juego
const AJ={pistola:{metalness:.45,roughness:1.05},escopeta:{},mp5:{metalness:.7},ak:{},m79:{},machete:{},brazo:{metalness:0}};
export const EQ={g:{},m:{}};
export async function cargaEquipo(ren){const w=Object.keys(AJ),[g,j,b]=await Promise.all([new GLTFLoader().loadAsync(DIR+'armas.glb'),fetch(DIR+'brazo.json').then(r=>r.json()),fetch(DIR+'brazo.bin').then(r=>r.arrayBuffer()),...w.map(async k=>{EQ.m[k]=await materialPBR(k,ren,{envMapIntensity:1.5,...AJ[k]})})]);
 g.scene.traverse(o=>{if(o.isMesh){const[a,p]=o.name.split('_');(EQ.g[a]??={})[p]=o.geometry}});
 const n=j.nv,G=new T.BufferGeometry();let o=0;const f=(k,s)=>{G.setAttribute(k,new T.BufferAttribute(new Float32Array(b,o,n*s),s));o+=n*s*4};f('position',3);f('normal',3);f('uv',2);f('skinWeight',4);G.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(b,o,n*4),4));o+=n*4;G.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(o,o+j.ni*2)),1));
 EQ.brazo={g:G,...j}}
// modelos sueltos: camioneta, carga, mobiliario de la calle y árbol
const piezas=async n=>{const g=await new GLTFLoader().loadAsync(DIR+n+'.glb'),r={};g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isMesh)r[o.name]=o.geometry});return r};
export const REAL={};
export async function cargaReales(ren){const uno=async(n,o)=>{const[g,m]=await Promise.all([piezas(n),materialPBR(n,ren,o)]);REAL[n]={g,m}},k=ktx(ren);
 await Promise.all([uno('camion',{envMapIntensity:1.3}),uno('carga',{envMapIntensity:1.2}),uno('calle',{envMapIntensity:.9}),(async()=>{const[g,h,t]=await Promise.all([piezas('arbol'),k.loadAsync(DIR+'arbol_hojas_c.ktx2'),k.loadAsync(DIR+'arbol_c.ktx2')]);t.wrapS=t.wrapT=T.RepeatWrapping;h.anisotropy=4;
  REAL.arbol={g,tronco:new T.MeshLambertMaterial({map:t}),copa:new T.MeshLambertMaterial({map:h,alphaTest:.4,side:T.DoubleSide})}})()])}
