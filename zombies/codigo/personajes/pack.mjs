import {MeshoptSimplifier as S,MeshoptEncoder} from 'meshoptimizer';import fs from 'fs';await S.ready;
// formato: por nivel de detalle -> nv,ni, luego pos i16*4, uv u16*2, normal i8*4, huesos u8*4, pesos u8*4, índices u16
const names=process.argv.slice(2).length?process.argv.slice(2):fs.readdirSync('out').filter(f=>f.endsWith('.v')).map(f=>f.slice(0,-2));
for(const n of names){const v=new Float32Array(fs.readFileSync(`out/${n}.v`).buffer.slice(0)),idx0=new Uint32Array(fs.readFileSync(`out/${n}.i`).buffer.slice(0)),st=18,nv=v.length/st;
 const pos=new Float32Array(nv*3),at=new Float32Array(nv*5);const J=JSON.parse(fs.readFileSync(`out/${n}.json`));
 const head=J.org[3];const lock=new Uint8Array(nv);
 for(let i=0;i<nv;i++){for(let k=0;k<3;k++){pos[i*3+k]=v[i*st+k];at[i*5+k]=v[i*st+3+k]}at[i*5+3]=v[i*st+6];at[i*5+4]=v[i*st+7]}
 // la cara manda: se escala para que conserve más triángulos
 const ps=pos.slice();for(let i=0;i<nv;i++){const hd=v[i*st+8]===3||v[i*st+8]===4;if(hd)for(let k=0;k<3;k++)ps[i*3+k]=head[k]+(pos[i*3+k]-head[k])*1.9}
 const out=[],lods=[];for(const [tri,w] of[[4600,.35],[1300,.12]]){const [ix,err]=S.simplifyWithAttributes(idx0,ps,3,at,5,[w*.5,w*.5,w*.5,w*2,w*2],null,tri*3,1,['Prune']);
  const map=new Map(),ind=new Uint16Array(ix.length);const vs=[];ix.forEach((a,i)=>{if(!map.has(a)){map.set(a,vs.length);vs.push(a)}ind[i]=map.get(a)});
  const P=new Int16Array(vs.length*4),U=new Uint16Array(vs.length*2),N=new Int8Array(vs.length*4),B=new Uint8Array(vs.length*4),W=new Uint8Array(vs.length*4);
  vs.forEach((a,i)=>{const o=a*st;for(let k=0;k<3;k++){P[i*4+k]=Math.round(v[o+k]*12000);N[i*4+k]=Math.round(v[o+3+k]*127)}P[i*4+3]=v[o+16]*32767;U[i*2]=v[o+6]*65535;U[i*2+1]=v[o+7]*65535;let s=0;for(let k=0;k<4;k++){B[i*4+k]=v[o+8+k];s+=W[i*4+k]=Math.round(v[o+12+k]*255)}W[i*4]+=255-s});
  const pad=b=>{const x=Buffer.from(b.buffer,b.byteOffset,b.byteLength);return x.length%4?Buffer.concat([x,Buffer.alloc(4-x.length%4)]):x};
  lods.push([vs.length,ix.length]);out.push(pad(P),pad(U),pad(N),pad(B),pad(W),pad(ind));console.log(n,ix.length/3|0,vs.length,err.toFixed(4))}
 J.lods=lods;const h=Buffer.from(JSON.stringify(J));const hp=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]);const l=Buffer.alloc(4);l.writeUInt32LE(hp.length);fs.writeFileSync(`out/${n}.bin`,Buffer.concat([l,hp,...out]))}
