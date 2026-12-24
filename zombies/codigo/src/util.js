import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.random()*a.length|0];
export function seeded(n){return()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Capas de assets/tex.jpg
export const TX={nada:-1,asfalto:0,revoque:1,ladrillo:2,teja:3,tabla:4,corteza:5,suelo:6,hormigon:7,chapa:8,piedra:9,rojo:10,terrazas:11,tostado:12,balcones:13,encalado:14,moderno:15,locales:16,locales2:17,bajos:18,acera:19,adoquin:20};
const V=new T.Vector3(),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler();
// Pieza: P(geometría,{c:color,x,y,z,rx,ry,rz,t:capa,s:metros por repetición,k:brillo propio (luz),m:metal,r:rugosidad,liso:normales suaves})
export function P(g,o={}){g=g.index?g.toNonIndexed():g.clone();for(const a of Object.keys(g.attributes))if(a!=='position'&&a!=='normal')g.deleteAttribute(a);
 g.applyMatrix4(M.compose(V.set(o.x||0,o.y||0,o.z||0),Q.setFromEuler(E.set(o.rx||0,o.ry||0,o.rz||0)),new T.Vector3(1,1,1)));if(!o.liso)g.computeVertexNormals();
 const n=g.attributes.position.count,c=new T.Color(o.c||'#fff'),k=o.k||0,col=new Float32Array(n*3),tx=new Float32Array(n*3),mr=new Float32Array(n*3),p=g.attributes.position,nn=g.attributes.normal,s=o.s||2,t=o.t??-1;
 for(let i=0;i<n;i++){col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;const f=i-i%3;let ax=0,ay=0,az=0;for(let j=0;j<3;j++){ax+=nn.getX(f+j);ay+=nn.getY(f+j);az+=nn.getZ(f+j)}ax=Math.abs(ax);ay=Math.abs(ay);az=Math.abs(az);
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let u,v;if(o.eje==='z'){u=ax>ay?y:x;v=z}else if(ay>ax&&ay>az&&!o.teja){u=x;v=z}else if(ax>az){u=z;v=y}else{u=x;v=y}tx[i*3]=u/s;tx[i*3+1]=v/s;tx[i*3+2]=t;mr[i*3]=o.m||0;mr[i*3+1]=o.r??.85;mr[i*3+2]=k}
 g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('tx',new T.BufferAttribute(tx,3));g.setAttribute('mr',new T.BufferAttribute(mr,3));return g}
export const join=l=>mergeGeometries(l);
export const box=(x,y,z)=>new T.BoxGeometry(x,y,z),cyl=(a,b,h,n=10,open)=>new T.CylinderGeometry(a,b,h,n,1,open),sph=(r,a=10,b=8)=>new T.SphereGeometry(r,a,b);
// Perfil lateral [adelante,arriba] extruido a lo ancho (eje X); adelante es -Z
export function perfil(pts,w,b=.002,seg=1,holes=[]){const S=new T.Shape(pts.map(([a,u])=>new T.Vector2(a,u)));for(const h of holes)S.holes.push(new T.Path(h.map(([a,u])=>new T.Vector2(a,u))));
 const g=new T.ExtrudeGeometry(S,{depth:Math.max(w-2*b,.0005),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:seg,curveSegments:6});g.translate(0,0,-(w-2*b)/2);g.rotateY(Math.PI/2);return g}
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw?.(x,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.ctx=x;return t}
let texArr=null;
export async function loadTex(){const im=await loadImg('assets/tex.jpg'),n=im.height/512,c=document.createElement('canvas');c.width=512;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
 const d=new Uint8Array(512*512*4*n);for(let i=0;i<n;i++){const q=x.getImageData(0,i*512,512,512).data;for(let y=0;y<512;y++)d.set(q.subarray(y*2048,y*2048+2048),i*1048576+(511-y)*2048)}
 texArr=new T.DataArrayTexture(d,512,512,n);texArr.colorSpace=T.SRGBColorSpace;texArr.wrapS=texArr.wrapT=T.RepeatWrapping;texArr.generateMipmaps=true;texArr.minFilter=T.LinearMipmapLinearFilter;texArr.magFilter=T.LinearFilter;texArr.anisotropy=4;texArr.needsUpdate=true}
export const loadImg=u=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error('No se ha podido cargar '+u));i.src=u});
// Material que lee color, capa de textura, metal, rugosidad y luz propia de los atributos de cada pieza
export function mat(kind='Lambert',opt={}){const m=new T['Mesh'+kind+'Material']({vertexColors:true,...opt});const std=kind==='Standard';
 m.onBeforeCompile=s=>{s.uniforms.arr={value:texArr};
  s.vertexShader='attribute vec3 tx;attribute vec3 mr;varying vec3 vTx;varying vec3 vMr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTx=tx;vMr=mr;');
  s.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray arr;varying vec3 vTx;varying vec3 vMr;\n'+s.fragmentShader.replace('#include <color_fragment>','vec3 dt=texture(arr,vec3(vTx.xy,max(0.,floor(vTx.z+.5)))).rgb;dt=mix(vec3(dot(dt,vec3(.3,.59,.11))),dt,vTx.z>9.5?.9:.5);diffuseColor.rgb*=vColor.rgb*(vTx.z<-.5?vec3(1.):dt*2.);')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*vMr.z;');
  if(std)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vMr.y+(vTx.z<-.5?0.:(dt.g-.2)*.3),.08,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMr.x;')};
 m.customProgramCacheKey=()=>'p'+kind;return m}
