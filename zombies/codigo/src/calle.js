// Convierte los datos de una calle de Getafe (assets/calles/*.json) en suelo, edificios y objetos
import * as T from 'three';
import {P,join,box,cyl,canvasTex,seeded,TX} from './util.js';
const V=T.Vector2,PL=3.05;
class Malla{ // acumula caras con los atributos que lee mat(): color, tx (u, v, capa) y mr (metal, rugosidad, luz)
 constructor(){this.p=[];this.n=[];this.c=[];this.t=[];this.m=[]}
 tri(a,b,c,n,uv,l,col,k=0,r=.9){for(const[q,w]of[[a,uv[0]],[b,uv[1]],[c,uv[2]]]){this.p.push(...q);this.n.push(...n);this.c.push(...col);this.t.push(w[0],w[1],l);this.m.push(0,r,k)}}
 quad(a,b,c,d,n,uv,l,col,k,r){this.tri(a,b,c,n,uv,l,col,k,r);this.tri(a,c,d,n,[uv[0],uv[2],uv[3]],l,col,k,r)}
 // pared vertical de A a B (x,z), de y0 a y1; la normal mira a la derecha de A->B vista desde arriba
 pared(A,B,y0,y1,u0,u1,v0,v1,l,col,k){const dx=B[0]-A[0],dz=B[1]-A[1],h=Math.hypot(dx,dz)||1,n=[-dz/h,0,dx/h];this.quad([A[0],y0,A[1]],[B[0],y0,B[1]],[B[0],y1,B[1]],[A[0],y1,A[1]],n,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],l,col,k)}
 suelo(pts,y,l,s,col,r=.9){const c=pts.map(q=>new V(q[0],q[1]));for(const f of T.ShapeUtils.triangulateShape(c,[])){let[a,b,d]=f.map(i=>c[i]);if((b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x)>0)[b,d]=[d,b];this.tri([a.x,y,a.y],[b.x,y,b.y],[d.x,y,d.y],[0,1,0],[a,b,d].map(q=>[q.x/s,q.y/s]),l,col,0,r)}}
 caja(cx,cy,cz,w,h,d,ry,col,l=-1,s=2,k=0){const S=Math.sin(ry),C=Math.cos(ry),X=(x,z)=>[cx+x*C+z*S,cz-x*S+z*C],q=[X(-w/2,-d/2),X(w/2,-d/2),X(w/2,d/2),X(-w/2,d/2)];for(let i=0;i<4;i++){const a=q[(i+1)%4],b=q[i];const L=i%2?d:w;this.pared(a,b,cy-h/2,cy+h/2,0,L/s,0,h/s,l,col,k)}for(const[y,n]of[[cy+h/2,1],[cy-h/2,-1]]){const v=q.map(e=>[e[0],y,e[1]]);if(n>0)v.reverse();this.quad(...v,[0,n,0],v.map(e=>[e[0]/s,e[2]/s]),l,col,k)}}
 geo(){const g=new T.BufferGeometry();for(const[k,a]of[['position',this.p],['normal',this.n],['color',this.c],['tx',this.t],['mr',this.m]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));g.computeBoundingSphere();return g}}
const col=(h,f=1)=>{const c=new T.Color(h);return[c.r*f,c.g*f,c.b*f]};
export const DATOS={};
export async function cargaCalle(k){return DATOS[k]||(DATOS[k]=await(await fetch(`assets/calles/${k}.json`)).json())}
export const lat=(D,s)=>{const f=Math.max(0,Math.min(D.x.length-1.001,(s+80)/4)),i=f|0;return D.x[i]+(D.x[i+1]-D.x[i])*(f-i)};
export const libre=(D,s,lado)=>D.libre[Math.max(0,Math.min(D.libre.length-1,Math.round((s+80)/4)))][lado<0?0:1];
// medio ancho de calzada con aparcamiento
export const calzada=D=>D.rw||(D.rw=(()=>{const q=[];for(let i=20;i<20+D.len/4;i++)q.push(Math.min(...D.libre[i]));q.sort((a,b)=>a-b);const m=q[q.length*.35|0];return D.peaton?2.4:Math.max(3.5,Math.min(5.6,m-2.4))})());
function placa(nombre){const t=canvasTex(512,150,(x,w,h)=>{x.fillStyle='#17356b';x.fillRect(0,0,w,h);x.strokeStyle='#e8e6da';x.lineWidth=7;x.strokeRect(10,10,w-20,h-20);x.fillStyle='#f3f1e6';x.textAlign='center';const pal=nombre.toUpperCase().split(' '),tipo=pal.shift();x.font='700 34px system-ui';x.fillText(tipo,w/2,54);let f=60;do{x.font=`800 ${f}px "Arial Narrow",system-ui`;f-=2}while(x.measureText(pal.join(' ')).width>w-56);x.fillText(pal.join(' '),w/2,116)});t.anisotropy=8;return new T.Mesh(new T.PlaneGeometry(1.7,.5),new T.MeshLambertMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.35}))}
const TOLDO=['#2f6b3c','#2f6b3c','#a8652a','#b8a070','#7c2f28','#35588a'];
export function construye(D,B,lam,cerca){
 const G=new T.Group(),tr={},M=s=>tr[Math.floor(s/36)]||(tr[Math.floor(s/36)]=new Malla()),z=s=>-s,rw=calzada(D),r=seeded(D.nombre.length*31+7),gris=col('#bcbcbc');
 // suelo general, calles que cruzan y zonas verdes
 const SU=new Malla(),n0=-80,n1=D.len+140;for(let s=n0;s<n1;s+=20)SU.suelo([[lat(D,s)-75,z(s)],[lat(D,s)+75,z(s)],[lat(D,s+20)+75,z(s+20)],[lat(D,s+20)-75,z(s+20)]],-.05,D.peaton?TX.acera:TX.acera,3.2,col('#a9a6a0'));
 for(const p of D.verde){const q=[];for(let i=0;i<p.length;i+=2)q.push([p[i],z(p[i+1])]);if(q.length>2)SU.suelo(q,-.032,TX.suelo,3.2,col('#9fb07a'))}
 for(const v of D.vias){if(!v.w)continue;const w=v.w/2+.6,q=[];for(let i=0;i<v.p.length;i+=2)q.push([v.p[i],z(v.p[i+1])]);for(let i=0;i<q.length-1;i++){let[a,b]=[q[i],q[i+1]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.2)continue;dx/=l;dz/=l;const e=w*.45;a=[a[0]-dx*e,a[1]-dz*e];b=[b[0]+dx*e,b[1]+dz*e];SU.suelo([[a[0]-dz*w,a[1]+dx*w],[a[0]+dz*w,a[1]-dx*w],[b[0]+dz*w,b[1]-dx*w],[b[0]-dz*w,b[1]+dx*w]],-.018-(i%3)*.002,TX.asfalto,3.1,col('#c0c0c4'))}}
 const cr=Object.values(D.cruces),libreDe=(s,m=5)=>!cr.some(c=>Math.abs(c-s)<m);
 for(let s=-60;s<n1-4;s+=4){const a=lat(D,s),b=lat(D,s+4);
  if(D.peaton)SU.suelo([[a-rw,z(s)],[a+rw,z(s)],[b+rw,z(s+4)],[b-rw,z(s+4)]],.0,TX.adoquin,3.2,gris);
  else if(libreDe(s+2,6))for(const k of[-1,1])if(libre(D,s,k)>rw+.8)SU.caja((a+b)/2+k*(rw+.12),.045,z(s+2),.24,.13,4.05,-Math.atan((b-a)/4),col('#a9a79f'),TX.hormigon,2)}
 // pasos de cebra donde los hay de verdad
 if(!D.peaton){const zs=[];for(const[x,s]of D.cosas.crossing||[])if(Math.abs(x-lat(D,s))<4&&s>-50&&s<n1-10&&!zs.some(q=>Math.abs(q-s)<5))zs.push(s);D.cebras=zs;for(const s of zs)for(let x=-rw+.5;x<rw-.3;x+=1)SU.suelo([[lat(D,s)+x,z(s-1.7)],[lat(D,s)+x+.5,z(s-1.7)],[lat(D,s)+x+.5,z(s+1.7)],[lat(D,s)+x,z(s+1.7)]],.006,TX.hormigon,2.5,col('#e4e2da'))}
 // edificios
 const placas=[];
 D.edif.forEach((b,bi)=>{const n=b.p.length/2,pt=i=>[b.p[(i%n)*2],z(b.p[(i%n)*2+1])];let sx=0,ss=0,ar=0;for(let i=0;i<n;i++){sx+=b.p[i*2]/n;ss+=b.p[i*2+1]/n;ar+=b.p[i*2]*b.p[((i+1)%n)*2+1]-b.p[((i+1)%n)*2]*b.p[i*2+1]}ar=Math.abs(ar/2);
  if(ss<-60||ss>n1)return;const m=M(ss),q=r(),q2=r(),chal=/house|terrace|detached/.test(b.c||''),f=Math.max(1,b.f),grande=ar>130,H=3.3+(f-1)*PL;
  if(b.t&&/Catedral/.test(b.t)){catedral(m,b,pt,n,sx,-ss);return}
  // estilo según la zona
  let l,tinte;const es=B.estilo;if(ar<28||b.c==='roof'){l=TX.bajos;tinte='#a8a8a8'}else if(es==='centro'){l=f>=4&&grande?(q<.55?TX.rojo:TX.tostado):q<.6?TX.balcones:TX.encalado;tinte=['#bcbcbc','#c9b8a0','#b8c0b4','#c8aa94','#b9bcc4'][q2*5|0]}else if(chal){l=q<.5?TX.rojo:TX.encalado;tinte='#bcbcbc'}else if(es==='nuevo'){l=q<.6?TX.moderno:TX.tostado;tinte=['#bcbcbc','#c4b8ac','#b0b4b8'][q2*3|0]}else{const k=(D.nombre.length+(bi%7<5?0:1))%3;l=f<3?(q<.5?TX.encalado:TX.rojo):[TX.terrazas,TX.tostado,TX.rojo][k];tinte=['#bcbcbc','#b4aca4','#c4bcb0'][q2*3|0]}
  const c=col(tinte),baj=col('#b4b0a8'),cor=col(l===TX.balcones?'#9a8a6c':'#8f8c86');
  for(let i=0;i<n;i++){const A=pt(i),Bb=pt(i+1),w=Math.hypot(Bb[0]-A[0],Bb[1]-A[1]);if(w<.3)continue;const tap=b.v[i],y0=tap?Math.min(H,3.3+(tap-1)*PL):0;if(y0>=H-.1&&tap>=f)continue;
   const nb=Math.max(1,Math.round(w/3.2)),u0=(bi%2)*.5,u1=u0+nb*.5,mira=b.m[i]&&!tap,s0=Math.abs(A[0]-lat(D,-A[1]));
   if(y0<3.3){if(w<2.2)m.pared(A,Bb,0,3.3,0,w/3.4,0,1,TX.revoque,baj);else if(mira&&B.tiendas>r()&&s0<20&&!chal)for(let j=0;j<nb;j++){const X=t=>[A[0]+(Bb[0]-A[0])*t,A[1]+(Bb[1]-A[1])*t],e=r()*10|0,lc=e===9?TX.bajos:e<4?TX.locales:e<8?TX.locales2:TX.bajos,k=e===9?1:e===8?0:e%4,uu=(k%2)*.5,vv=k<2?.5:0,on=lc!==TX.bajos&&![2,5,7].includes(e)&&r()<.18;m.pared(X(j/nb),X((j+1)/nb),0,3.3,uu+.002,uu+.498,vv+.003,vv+.498,lc,gris,0)}
     else{const arr=r()<.45;m.pared(A,Bb,0,3.3,u0,u1,arr?.5:0,arr?1:.5,chal||!mira?(l===TX.encalado?TX.revoque:TX.bajos):TX.bajos,baj)}}
   if(f>1){const yb=Math.max(3.3,y0),v0=(yb-3.3)/PL*.5,v1=(f-1)*.5;if(yb<H)w<2.2?m.pared(A,Bb,yb,H,0,.12,v0,v1,l,c):m.pared(A,Bb,yb,H,u0,u1,v0,v1,l,c)}
   // cornisa
   const an=Math.atan2(-(Bb[1]-A[1]),Bb[0]-A[0]),nx=-(Bb[1]-A[1])/w,nz=(Bb[0]-A[0])/w,mx=(A[0]+Bb[0])/2,mz=(A[1]+Bb[1])/2;
   if(s0<32&&ar>28)m.caja(mx+nx*.12,H+.1,mz+nz*.12,w+.3,.34,.5,an,es==='centro'?col('#8a5a44'):cor,es==='centro'?TX.teja:TX.hormigon,2);
   if(mira&&w>2.2&&f>1&&s0<26){const dx=(Bb[0]-A[0])/w,dz=(Bb[1]-A[1])/w;for(let j=0;j<nb;j++)for(let p=1;p<f;p++){const cx=(j+.5)/nb*w,X=A[0]+dx*cx,Z=A[1]+dz*cx,y=3.3+(p-1)*PL,par=(j+(bi%2))%2===0,terr=par&&(l===TX.terrazas||l===TX.tostado||l===TX.moderno);
     if(r()<B.luz)m.caja(X+nx*.03,y+(terr?1.7:l===TX.balcones?1.6:1.47),Z+nz*.03,terr?1.9:l===TX.balcones?1.1:l===TX.encalado?1.1:1.4,terr?1.5:l===TX.balcones?2.1:1.3,.02,an,col('#d8893e'),-1,2,1.1);
     if(terr){m.caja(X+nx*.32,y+.12,Z+nz*.32,2.8,.14,.66,an,cor,TX.hormigon,2);if(l===TX.terrazas){m.caja(X+nx*.62,y+1.05,Z+nz*.62,2.75,.05,.04,an,col('#1c1f21'));for(let e=0;e<7;e++)m.caja(X+nx*.62+dx*(e-3)*.44,y+.62,Z+nz*.62+dz*(e-3)*.44,.03,.85,.03,an,col('#1c1f21'))}else m.caja(X+nx*.62,y+.6,Z+nz*.62,2.8,.95,.08,an,col(l===TX.moderno?'#8d979b':'#8a6a48'),TX.hormigon,2);
      if(r()<B.toldos){const t=col(TOLDO[(bi*3+(r()<.7?0:1+r()*4|0))%6]),a=1.05,q=[[-1.35,0],[1.35,0]].map(([e])=>[X+dx*e,Z+dz*e]),A1=[q[0][0]+nx*.08,y+2.75,q[0][1]+nz*.08],B1=[q[1][0]+nx*.08,y+2.75,q[1][1]+nz*.08],C1=[q[1][0]+nx*a,y+1.75,q[1][1]+nz*a],D1=[q[0][0]+nx*a,y+1.75,q[0][1]+nz*a],nn=[nx*.7,.7,nz*.7],uv=[[0,0],[1,0],[1,1],[0,1]];m.quad(D1,C1,B1,A1,nn,uv,-1,t);m.quad(A1,B1,C1,D1,nn.map(e=>-e),uv,-1,t.map(e=>e*.5));m.pared([D1[0],D1[2]],[C1[0],C1[2]],1.55+y,1.75+y,0,1,0,1,-1,t.map(e=>e*1.2))}}
     else if(l===TX.balcones)m.caja(X+nx*.2,y+.1,Z+nz*.2,1.7,.12,.42,an,cor,TX.hormigon,2)}}
   if(mira&&w>3&&s0<16&&f>1&&-mz>-12)placas.push({s:-mz,A,Bb,w,nx,nz,x:mx-lat(D,-mz)})}
  // tejado
  const te=[];for(let i=0;i<n;i++)te.push(pt(i));m.suelo(te,H,es==='centro'||chal?TX.teja:TX.hormigon,2.4,col('#9a9a9a'));if(grande&&f>3)m.caja(sx,H+1.1,-ss,3,2.2,3,.3,col('#9a9890'),TX.revoque,3)});
 // placas con el nombre: una muy cerca de la salida y otras repartidas
 placas.sort((a,b)=>a.s-b.s);const puestas=[];for(const p of placas){const k=p.x>0?1:-1;if(puestas.some(q=>q.k===k&&p.s-q.s<55))continue;if(puestas.length>9)break;puestas.push({k,s:p.s});const m=placa(D.nombre),e=p.A[1]>p.Bb[1]?.18:.82,X=p.A[0]+(p.Bb[0]-p.A[0])*e,Z=p.A[1]+(p.Bb[1]-p.A[1])*e;m.position.set(X+p.nx*.09,3.72,Z+p.nz*.09);m.rotation.y=Math.atan2(p.nx,p.nz);G.add(m)}
 for(const k in tr){const e=new T.Mesh(tr[k].geo(),lam);G.add(e)}const e=new T.Mesh(SU.geo(),lam);e.frustumCulled=false;G.add(e);return G}
// ---------- catedral de la Magdalena: nave alta de ladrillo y piedra y torre con chapitel de pizarra ----------
function catedral(m,b,pt,n,x,z){const pi=col('#b9ad97'),lad=col('#a88a72'),piz=col('#3b434c');const te=[];for(let i=0;i<n;i++){const A=pt(i),B=pt(i+1),w=Math.hypot(B[0]-A[0],B[1]-A[1]);te.push(A);m.pared(A,B,0,2.4,0,w/2.4,0,1,TX.piedra,pi);m.pared(A,B,2.4,13,0,w/2.6,0,4.2,TX.ladrillo,lad);const an=Math.atan2(-(B[1]-A[1]),B[0]-A[0]),nx=-(B[1]-A[1])/w,nz=(B[0]-A[0])/w;m.caja((A[0]+B[0])/2+nx*.2,13.1,(A[1]+B[1])/2+nz*.2,w+.6,.6,.8,an,pi,TX.piedra,2);for(let e=3;e<w-2;e+=5.5){const X=A[0]+(B[0]-A[0])*e/w,Z=A[1]+(B[1]-A[1])*e/w;m.caja(X+nx*.25,6.5,Z+nz*.25,.9,13,.6,an,pi,TX.piedra,2);if(e+2.7<w-2)m.caja(X+(B[0]-A[0])/w*2.75+nx*.05,8.8,Z+(B[1]-A[1])/w*2.75+nz*.05,1.2,2.6,.1,an,col('#d8893e'),-1,2,.35)}}
 m.suelo(te,13.2,TX.teja,2.4,col('#9a9a9a'));
 // la torre, en la esquina más próxima a la calle
 let T0=te[0];for(const q of te)if(Math.abs(q[0])<Math.abs(T0[0]))T0=q;const X=T0[0]+(x-T0[0])*.18,Z=T0[1]+(z-T0[1])*.18;m.caja(X,3,Z,6.4,6,6.4,0,pi,TX.piedra,2.4);m.caja(X,15,Z,6,18,6,0,lad,TX.ladrillo,2.6);for(const y of[6,14,21,26])m.caja(X,y,Z,6.6,.45,6.6,0,pi,TX.piedra,2);
 for(let i=0;i<4;i++){const a=i*Math.PI/2,s=Math.sin(a),c=Math.cos(a);for(const o of[-1.2,1.2])m.caja(X+s*3.0+c*o,23.3,Z+c*3.0-s*o,1.1,2.9,.12,a,col('#06070a'))}
 let y=26.2,w=6.4;for(const[h,w2]of[[2,4.4],[1.2,2.6],[7.5,.15]]){for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,e=a+Math.PI/2,R=Math.SQRT1_2,A=[X+Math.cos(a)*w*R,y,Z-Math.sin(a)*w*R],B=[X+Math.cos(e)*w*R,y,Z-Math.sin(e)*w*R],C=[X+Math.cos(e)*w2*R,y+h,Z-Math.sin(e)*w2*R],E=[X+Math.cos(a)*w2*R,y+h,Z-Math.sin(a)*w2*R],nn=new T.Vector3().subVectors(new T.Vector3(...B),new T.Vector3(...A)).cross(new T.Vector3().subVectors(new T.Vector3(...E),new T.Vector3(...A))).normalize().toArray();m.quad(A,B,C,E,nn,[[0,0],[1,0],[1,h/3],[0,h/3]],TX.hormigon,piz)}y+=h;w=w2}
 m.caja(X,y+.9,Z,.08,1.8,.08,0,col('#15171a'));m.caja(X,y+1.2,Z,.9,.08,.08,0,col('#15171a'))}
