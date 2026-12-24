import {MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'fs';await S.ready;const o={};
for(const n of['mano_arma','mano_mango']){const v=new Float32Array(fs.readFileSync(`out/${n}.hv`).buffer.slice(0)),ix=new Uint32Array(fs.readFileSync(`out/${n}.hi`).buffer.slice(0)),nv=v.length/9,p=new Float32Array(nv*3),a=new Float32Array(nv*6);for(let i=0;i<nv;i++){p.set(v.subarray(i*9,i*9+3),i*3);a.set(v.subarray(i*9+3,i*9+9),i*6)}
const [r,e]=S.simplifyWithAttributes(ix,p,3,a,6,[.4,.4,.4,.1,.1,.1],null,2000*3,1);const m=new Map(),vs=[],I=[...r].map(x=>{if(!m.has(x)){m.set(x,vs.length);vs.push(x)}return m.get(x)});console.log(n,I.length/3,vs.length,e);
o[n]={p:vs.flatMap(i=>[...p.subarray(i*3,i*3+3)].map(x=>+x.toFixed(4))),n:vs.flatMap(i=>[...a.subarray(i*6,i*6+3)].map(x=>+x.toFixed(2))),c:vs.flatMap(i=>[...a.subarray(i*6+3,i*6+6)].map(x=>+x.toFixed(2))),i:I}}
fs.writeFileSync('out/manos.json',JSON.stringify(o));
