import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.random()*a.length|0];
export function seeded(n){return()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// pieza: [geometría, color, x,y,z, rx,ry,rz, brillo]
export function build(list){
  return mergeGeometries(list.map(([g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,k=1])=>{
    g=g.index?g.toNonIndexed():g.clone();g.deleteAttribute('uv');
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));
    g.computeVertexNormals();
    const col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);
    for(let i=0;i<n;i++){a[i*3]=col.r*k;a[i*3+1]=col.g*k;a[i*3+2]=col.b*k}
    g.setAttribute('color',new T.BufferAttribute(a,3));return g}));
}
export const box=(x,y,z)=>new T.BoxGeometry(x,y,z),cyl=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n),sph=(r,a=8,b=6)=>new T.SphereGeometry(r,a,b);
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw?.(x,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.ctx=x;t.generateMipmaps=true;return t}
