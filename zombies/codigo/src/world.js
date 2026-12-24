import * as T from 'three';
import {build,box,cyl,sph,canvasTex,seeded,clamp} from './util.js';
export const px=s=>6*Math.sin(s*.02),slope=s=>.12*Math.cos(s*.02);
export const height=(off,s)=>{const d=Math.abs(off)-9;return d<=0?0:Math.min(d*.13,4)*(1+.6*Math.sin(s*.06+off*.1)*Math.cos(s*.023))};
const lam=new T.MeshLambertMaterial({vertexColors:true});
// ---------- piezas del paisaje ----------
const G={
 pino:()=>build([[cyl(.14,.22,1.6,6),'#4a3324',0,.8],[new T.ConeGeometry(1.7,2.6,7),'#23452f',0,2.5],[new T.ConeGeometry(1.35,2.3,7),'#2a5236',0,3.9,0,0,.5],[new T.ConeGeometry(.9,2,7),'#33603f',0,5.2,0,0,1]]),
 seco:()=>build([[cyl(.12,.26,3.4,6),'#4b4039',0,1.7],[cyl(.04,.1,2,5),'#4b4039',.6,3.4,0,0,0,-.8],[cyl(.04,.1,1.8,5),'#544840',-.5,3.6,.1,.2,0,.7],[cyl(.03,.07,1.3,5),'#4b4039',.1,4,-.4,-.7],[cyl(.03,.06,1.2,5),'#544840',-.35,2.6,.3,.8,0,.6]]),
 casa:()=>{const r=new T.CylinderGeometry(4,4,7.4,3);r.rotateX(-Math.PI/2);r.scale(1,.55,1);return build([[box(6,3.4,7),'#b9a184',0,1.7],[r,'#6d352b',0,4.45,0],[box(.08,2.1,1.1),'#3a2a22',-3.03,1.05,0],[box(.06,1.1,1.2),'#ffbe5c',-3.03,1.9,2.2,0,0,0,2.4],[box(.06,1.1,1.2),'#28313d',-3.03,1.9,-2.2],[box(.06,1.1,1.2),'#28313d',3.03,1.9,-1.6],[box(1.2,1.1,.06),'#ffbe5c',.8,1.9,3.53,0,0,0,2.4],[box(1.2,1.1,.06),'#28313d',-1.2,1.9,-3.53],[box(.7,1.7,.7),'#7c4a3c',1.6,5.2,1.5]])},
 valla:()=>build([...[-1.4,-.7,0,.7,1.4].map((z,i)=>[box(.05,1.05-(i%2)*.12,.16),'#a4957f',0,.5,z,0,0,i===3?.2:0]),[box(.05,.1,3.2),'#8c7d69',.05,.35],[box(.05,.1,3.2),'#8c7d69',.05,.75]]),
 farola:()=>build([[cyl(.06,.1,4.6,6),'#3b4046',0,2.3],[box(1.1,.08,.08),'#3b4046',-.5,4.6],[box(.5,.1,.2),'#ffd58a',-.95,4.53,0,0,0,0,4]]),
 coche:()=>build([[box(1.8,.6,4.1),'#7f3f35',0,.62],[box(1.55,.55,2),'#6c342c',0,1.18,.2],[box(1.6,.36,1.7),'#1c242c',0,1.18,.2],[box(1.4,.38,2.05),'#1c242c',0,1.18,.2],...[[-.8,-1.3],[.8,-1.3],[-.8,1.3],[.8,1.3]].map(([x,z])=>[cyl(.34,.34,.24,10),'#17171a',x,.34,z,0,0,Math.PI/2])]),
 roca:()=>build([[new T.IcosahedronGeometry(.8,0),'#6d6f74',0,.35,0,.4,.3],[new T.IcosahedronGeometry(.45,0),'#7c7e82',.8,.2,.3,.1,1]]),
 lapida:()=>build([[box(.75,.9,.16),'#8b9094',0,.45],[cyl(.375,.375,.16,12),'#8b9094',0,.9,0,Math.PI/2],[box(.5,.05,.02),'#555a5e',0,.75,.09],[box(.4,.05,.02),'#555a5e',0,.6,.09],[box(.9,.14,1.9),'#4a3d31',0,.05,1]]),
 cruz:()=>build([[box(.18,1.5,.16),'#7b8085',0,.75],[box(.85,.18,.16),'#7b8085',0,1.05],[box(.5,.2,.45),'#6b7075',0,.1]]),
 cripta:()=>{const r=new T.CylinderGeometry(2.5,2.5,4.2,3);r.rotateX(-Math.PI/2);r.scale(1,.45,1);return build([[box(3.6,2.8,3.8),'#7d8287',0,1.4],[r,'#5f6469',0,3.35],[box(.1,2,1.2),'#16191c',-1.81,1],...[-1.4,1.4].map(z=>[cyl(.18,.22,2.7,8),'#989da1',-2,1.35,z])])},
 edificio:()=>{const l=[[box(8,18,9),'#5a5660',0,9],[box(8.3,.5,9.3),'#46434c',0,18]];const r=seeded(5);for(let y=2;y<17;y+=2.6)for(let z=-3.2;z<4;z+=2.1){const on=r()<.22;l.push([box(.06,1.4,1.2),on?'#ffcf7d':'#1d222b',-4.02,y,z,0,0,0,on?2.5:1])}return build(l)},
 barrera:()=>build([[box(.35,.5,2.2),'#a9a49a',0,.55],[box(.7,.32,2.2),'#a9a49a',0,.16],[box(.37,.18,.5),'#c8321f',0,.6,.6],[box(.37,.18,.5),'#c8321f',0,.6,-.6]]),
 contenedor:()=>build([[box(2.4,2.6,6),'#4d6a4a',0,1.3],...[-2.4,-1.6,-.8,0,.8,1.6,2.4].map(z=>[box(2.5,2.4,.18),'#435d41',0,1.3,z])]),
 torre:()=>build([...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([x,z])=>[box(.16,6,.16),'#5b4a38',x,3,z]),[box(2.6,.16,2.6),'#6b5742',0,6],[box(2.6,.9,.1),'#6b5742',0,6.5,1.25],[box(2.6,.9,.1),'#6b5742',0,6.5,-1.25],[box(.1,.9,2.6),'#6b5742',-1.25,6.5],[new T.ConeGeometry(2.2,1,4),'#47515a',0,8.4,0,0,Math.PI/4],[box(.12,1.6,.12),'#5b4a38',-1.1,7.2,1.1],[box(.12,1.6,.12),'#5b4a38',1.1,7.2,-1.1]]),
 bidon:()=>build([[cyl(.32,.32,.95,10),'#8a4a24',0,.47],[new T.ConeGeometry(.28,.9,6),'#ff8a2a',0,1.3,0,0,0,0,3],[new T.ConeGeometry(.15,.6,5),'#ffe28a',.03,1.2,0,0,1,0,4]]),
};
const geos={};const geo=n=>geos[n]||(geos[n]=G[n]());
// tipo, cada cuántos metros, desplazamiento lateral mín/máx, giro libre
export const BIOMES=[
 {name:'El pueblo',sky:['#1c1a3a','#7a3a4e','#f08a4a'],fog:'#7d4650',ground:['#4e4a34','#3f3d2d'],hemi:['#ffc9a0','#4a3a3a',1.5],sun:['#ff9a5a',1.6],
  put:[['casa',15,13,17,0],['valla',5,8.6,8.9,0],['farola',26,4.8,4.8,0],['coche',38,5.4,7,1],['seco',19,10,24,1],['pino',9,22,38,1]]},
 {name:'El bosque',sky:['#060b1c','#10243a','#2b5160'],fog:'#16303b',ground:['#2c3a2a','#26301f'],hemi:['#8fb8d8','#22301f',1.5],sun:['#a9ccff',1.3],
  put:[['pino',2.4,7,32,1],['pino',4,6.5,14,1],['seco',14,6,16,1],['roca',9,5,14,1],['coche',85,5.6,6.6,1]]},
 {name:'El cementerio',sky:['#0b1416','#1d3a34','#6d9a74'],fog:'#3b5b4c',ground:['#38402f','#2e3427'],hemi:['#b7e0be','#2d3529',1.5],sun:['#cfffd9',1.1],
  put:[['lapida',2.6,5.5,22,.3],['cruz',5,6,22,.3],['cripta',34,14,18,0],['seco',12,6,24,1],['farola',40,4.8,4.8,0],['pino',12,26,38,1]]},
 {name:'La ciudad',sky:['#150a1e','#4a1a34','#c0463a'],fog:'#4c2432',ground:['#4b484c','#403d42'],hemi:['#ffb7a8','#3a3036',1.4],sun:['#ff8a6a',1.3],
  put:[['edificio',12,14,17,0],['coche',11,4.9,7.4,1],['farola',22,4.6,4.6,0],['barrera',16,4.4,7,1],['bidon',19,4.6,7.5,1]]},
 {name:'La base militar',sky:['#141008','#54360f','#e0a23a'],fog:'#6b4a1e',ground:['#6b5a3c','#5c4c32'],hemi:['#ffdca0','#4a3b26',1.5],sun:['#ffc66a',1.5],
  put:[['contenedor',13,9,16,.25],['torre',36,10,14,0],['bidon',13,4.6,8,1],['barrera',10,4.6,6.5,1],['roca',12,12,30,1],['coche',48,5.4,7,1]]}];
export class World{
 constructor(scene){this.g=new T.Group();scene.add(this.g);
  this.hemi=new T.HemisphereLight();this.sun=new T.DirectionalLight();scene.add(this.hemi,this.sun,this.sun.target);
  this.scene=scene;scene.fog=new T.Fog('#000',12,78);
  this.sky=new T.Mesh(new T.SphereGeometry(150,32,16),new T.MeshBasicMaterial({side:T.BackSide,fog:false,depthWrite:false}));this.sky.renderOrder=-10;scene.add(this.sky);
  this.road=canvasTex(256,512,(x,w,h)=>{x.fillStyle='#4a4a4d';x.fillRect(0,0,w,h);for(let i=0;i<5000;i++){x.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},.07)`;x.fillRect(Math.random()*w,Math.random()*h,2,2)}
   x.fillStyle='#d8cfae';x.fillRect(14,0,6,h);x.fillRect(w-20,0,6,h);x.fillRect(w/2-4,60,8,220);x.strokeStyle='#2c2c2f';x.lineWidth=2;for(let k=0;k<9;k++){let a=Math.random()*w,b=Math.random()*h;x.beginPath();x.moveTo(a,b);for(let j=0;j<7;j++)x.lineTo(a+=Math.random()*40-20,b+=Math.random()*30-8);x.stroke()}
   x.fillStyle='rgba(90,15,12,.5)';x.beginPath();x.ellipse(170,400,26,14,.4,0,7);x.fill()});
  this.road.wrapT=T.RepeatWrapping;this.road.anisotropy=4;this.gateGeo=build([[box(1,5,1),'#8a8d90',-4.2,2.5],[box(1,5,1),'#8a8d90',4.2,2.5],[box(9.4,.9,.8),'#c8321f',0,5],[box(.4,.3,.4),'#fff2c0',-4.2,5.7,0,0,0,0,5],[box(.4,.3,.4),'#fff2c0',4.2,5.7,0,0,0,0,5],...[-1,1].flatMap(k=>[6.5,9.5,12.5,15.5].map(x=>[box(2.9,3,.3),'#6d7174',k*x,1.5]))]);}
 load(bi,len){
  const B=BIOMES[bi];this.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.userData.own)o.geometry.dispose()});this.g.clear();
  this.scene.fog.color.set(B.fog);this.hemi.color.set(B.hemi[0]);this.hemi.groundColor.set(B.hemi[1]);this.hemi.intensity=this.hi=B.hemi[2]*1.35;this.sun.color.set(B.sun[0]);this.sun.intensity=B.sun[1];
  const rs=seeded(bi*77+3);this.sky.material.map?.dispose();
  this.sky.material.map=canvasTex(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h*.52);g.addColorStop(0,B.sky[0]);g.addColorStop(.6,B.sky[1]);g.addColorStop(1,B.sky[2]);x.fillStyle=g;x.fillRect(0,0,w,h);
   x.fillStyle='#fff';for(let i=0;i<260;i++){x.globalAlpha=rs()*.8;x.fillRect(rs()*w,rs()*h*.3,1.5,1.5)}x.globalAlpha=1;
   const mx=w*.78,my=h*.3,m=x.createRadialGradient(mx,my,10,mx,my,90);m.addColorStop(0,'rgba(255,240,210,.55)');m.addColorStop(1,'rgba(255,240,210,0)');x.fillStyle=m;x.fillRect(mx-90,my-90,180,180);x.fillStyle='#fff3da';x.beginPath();x.arc(mx,my,17,0,7);x.fill();
   for(let k=0;k<2;k++){x.fillStyle=k?B.fog:B.sky[1];x.globalAlpha=k?1:.8;x.beginPath();x.moveTo(0,h);for(let i=0;i<=w;i+=8){const a=i/w*6.2832;x.lineTo(i,h*(k?.475:.45)-14*Math.sin(a*3+k)-9*Math.sin(a*8+k*2)-4*Math.sin(a*21))}x.lineTo(w,h);x.fill()}
   x.globalAlpha=1;x.fillStyle=B.fog;x.fillRect(0,h*.5,w,h)});this.sky.material.needsUpdate=true;
  // suelo y carretera
  const off=[-75,-50,-36,-26,-18,-12,-9,-4,4,9,12,18,26,36,50,75],pos=[],col=[],idx=[],rp=[],ruv=[],ri=[],c1=new T.Color(B.ground[0]),c2=new T.Color(B.ground[1]),c=new T.Color();let r=0;
  for(let s=-60;s<len+130;s+=4,r++){for(const o of off){pos.push(px(s)+o,height(o,s)-.06,-s);c.copy(c1).lerp(c2,rs()).multiplyScalar(.85+rs()*.3);col.push(c.r,c.g,c.b)}
   rp.push(px(s)-3.4,0,-s,px(s)+3.4,0,-s);ruv.push(0,s/9,1,s/9);if(r){const n=off.length;for(let i=0;i<n-1;i++){const a=(r-1)*n+i,b=r*n+i;idx.push(a,a+1,b,a+1,b+1,b)}const a=(r-1)*2;ri.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const mk=(p,i)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);return g};
  let g=mk(pos,idx);g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();let m=new T.Mesh(g,lam);m.frustumCulled=false;m.userData.own=1;this.g.add(m);
  g=mk(rp,ri);g.setAttribute('uv',new T.Float32BufferAttribute(ruv,2));g.computeVertexNormals();m=new T.Mesh(g,new T.MeshLambertMaterial({map:this.road}));m.frustumCulled=false;m.userData.own=1;this.g.add(m);
  // puerta del refugio, justo delante de donde para la camioneta
  const gs=len+9;m=new T.Mesh(this.gateGeo,lam);m.position.set(px(gs),0,-gs);m.rotation.y=-Math.atan(slope(gs));this.g.add(m);
  // decorado: solo se dibuja lo que está cerca
  const by={};for(const[n,step,a,b,free]of B.put)for(const side of[-1,1])for(let s=-28+rs()*step;s<len+80;s+=step*(.7+rs()*.6)){
   const o=side*(a+rs()*(b-a));if(Math.abs(s-gs)<5)continue;
   (by[n]||(by[n]=[])).push({s,o,y:height(o,s)-.05,r:(side<0?Math.PI:0)+(rs()-.5)*6.28*free,k:n==='edificio'||n==='casa'?.85+rs()*.4:n==='farola'?1:.8+rs()*.5})}
  this.items=Object.entries(by).map(([n,l])=>{l.sort((a,b)=>a.s-b.s);const im=new T.InstancedMesh(geo(n),lam,90);im.frustumCulled=false;this.g.add(im);return{l,im}});this.cell=null;this.update(0);
 }
 update(s){this.sky.position.set(px(s),0,-s);this.sun.position.set(px(s)+30,40,-s-40);this.sun.target.position.set(px(s),0,-s);
  const c=Math.floor(s/6);if(c===this.cell)return;this.cell=c;const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),k=new T.Vector3();
  for(const{l,im}of this.items){let i=0;for(const o of l){if(o.s<s-26)continue;if(o.s>s+82||i>=90)break;m.compose(p.set(px(o.s)+o.o,o.y,-o.s),q.setFromEuler(e.set(0,o.r,0)),k.setScalar(o.k));im.setMatrixAt(i++,m)}im.count=i;im.instanceMatrix.needsUpdate=true}}
}
