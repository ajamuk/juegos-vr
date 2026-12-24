import * as T from 'three';
import {build,box,cyl,sph,rnd,pick,clamp,lerp} from './util.js';
const MAX=26,W='#ffffff';
const cap=(r,l)=>new T.CapsuleGeometry(r,l,3,8);
const P={
 torso:build([[cap(.17,.26),W,0,.3,0],[box(.4,.16,.2),W,0,.45,0],[box(.3,.16,.2),'#8a8a8a',0,.02,0],[box(.12,.17,.03),'#7a1512',.07,.28,-.165,0,0,.3],[box(.06,.22,.03),'#5d0f0d',-.08,.33,-.166,0,0,-.2],[cyl(.06,.07,.12,7),'#b9b9a2',0,.58,0]]),
 head:build([[sph(.125,10,8),W,0,.15,0],[box(.16,.09,.14),W,0,.06,-.035],[box(.11,.055,.03),'#3a0a0a',0,.055,-.105],[box(.09,.014,.035),'#e8dfb8',0,.077,-.108],[box(.03,.045,.05),'#cfcfb5',0,.13,-.13],[box(.06,.045,.03),'#2a2420',.05,.17,-.105],[box(.06,.045,.03),'#2a2420',-.05,.17,-.105],[new T.SphereGeometry(.133,9,5,0,6.29,0,1.25),'#3a3029',0,.16,.018,.25],[box(.05,.07,.03),'#8a1a16',.085,.21,-.07,0,.7]]),
 ojos:build([[sph(.017,6,4),W,.05,.17,-.122],[sph(.017,6,4),W,-.05,.17,-.122]]),
 arm:build([[cap(.055,.2),W,0,-.13,0]]),
 fore:build([[cap(.043,.2),W,0,-.13,0],[box(.075,.1,.035),W,0,-.3,0],[box(.015,.08,.02),W,.028,-.38,-.01,.3],[box(.015,.09,.02),W,0,-.39,-.01,.3],[box(.015,.08,.02),W,-.028,-.38,-.01,.3],[box(.05,.08,.09),'#7a2a22',0,-.16,0]]),
 thigh:build([[cap(.08,.3),W,0,-.2,0]]),
 shin:build([[cap(.06,.3),W,0,-.2,0],[box(.1,.08,.24),'#4a4038',0,-.43,-.05]])};
export const TYPES={
 normal:{hp:60,sp:[1,1.5],k:1,dmg:8,pts:100,eye:'#ffe27a'},
 corredor:{hp:40,sp:[3.9,4.7],k:.95,dmg:6,pts:150,eye:'#ff5a3a'},
 escupidor:{hp:70,sp:[.9,1.2],k:1.02,dmg:7,pts:200,eye:'#9dff4a'},
 bruto:{hp:280,sp:[1.3,1.6],k:1.38,dmg:18,pts:400,eye:'#ff9a3a'},
 jefe:{hp:1500,sp:[3.3,3.3],k:2.15,dmg:22,pts:3000,eye:'#ff2a2a'}};
const skins=['#8fa878','#a0a884','#7c9a86','#a8a08c'],shirts=['#6d3a3a','#3f5570','#6a6a5c','#7d6238','#4c6148','#8c8577'],pants=['#39414e','#4a4036','#2f3432','#565249'];
const zero=new T.Matrix4().makeScale(0,0,0),V=new T.Vector3();
export class Horde{
 constructor(scene){this.list=[];const lam=new T.MeshLambertMaterial({vertexColors:true});this.im={};
  const mk=(n,g,c,m)=>{const i=new T.InstancedMesh(g,m,c);i.frustumCulled=false;i.count=0;i.setColorAt(0,new T.Color());scene.add(i);this.im[n]=i};
  mk('torso',P.torso,MAX,lam);mk('head',P.head,MAX,lam);mk('ojos',P.ojos,MAX,new T.MeshBasicMaterial({fog:false}));for(const n of['arm','fore','thigh','shin'])mk(n,P[n],MAX*2,lam);
  const sg=new T.CircleGeometry(.45,12);sg.rotateX(-Math.PI/2);mk('sombra',sg,MAX,new T.MeshBasicMaterial({color:0,transparent:true,opacity:.4,depthWrite:false}))}
 spawn(type,x,z,hpk=1,rise=false){if(this.list.length>=MAX)return null;const t=TYPES[type],o=()=>new T.Object3D(),b={root:o(),hips:o(),torso:o(),head:o()};
  b.root.add(b.hips);b.hips.add(b.torso);b.torso.add(b.head);b.head.position.y=.56;
  for(const[s,x]of[['L',-1],['R',1]]){const a=b['arm'+s]=o(),f=b['fore'+s]=o(),h=b['thigh'+s]=o(),k=b['shin'+s]=o();a.position.set(x*.235,.48,0);f.position.y=-.27;a.add(f);b.torso.add(a);h.position.set(x*.1,0,0);k.position.y=-.43;h.add(k);b.hips.add(h)}
  const z0={type,t,b,pos:new T.Vector3(x,0,z),yaw:0,hp:t.hp*hpk,max:t.hp*hpk,sp:rnd(...t.sp),ph:rnd(6),k:t.k*rnd(.94,1.06),rise:rise?1:0,hit:0,dead:0,slot:null,atk:0,say:rnd(1,5),spit:rnd(1,3),noHead:false,vx:0,vz:0,vy:0,fall:Math.random()<.6?1:-1,
   lean:rnd(.05,.3),tilt:rnd(-.3,.3),arms:rnd(.7,1),mel:0,skin:new T.Color(type==='bruto'?'#9c8a76':type==='escupidor'?'#8fc05a':type==='jefe'?'#a87468':pick(skins)),shirt:new T.Color(pick(shirts)),pants:new T.Color(pick(pants)),eye:new T.Color(t.eye),
   headW:new T.Vector3(x,1.6,z),hipW:new T.Vector3(x,.9,z),neckW:new T.Vector3(x,1.4,z)};
  this.list.push(z0);return z0}
 clear(){this.list.length=0;this.pose(0)}
 pose(dt){let n=0;const I=this.im;
  for(const z of this.list){const b=z.b,run=z.sp>2.5,at=z.slot&&!z.dead;
   z.ph+=dt*(z.dead?0:at?7:run?9.5:3.2+z.sp*1.3)/Math.sqrt(z.k);z.hit=Math.max(0,z.hit-dt*4);z.rise=Math.max(0,z.rise-dt*.8);
   const p=z.ph,s=Math.sin(p),am=run||at?.85:.45;let fall=0,sink=0;
   if(z.dead){fall=Math.min(1,z.dead*2.4);fall*=fall;sink=Math.max(0,z.dead-1.6)*.5}
   b.root.position.copy(z.pos);b.root.position.y-=z.rise*1.75*z.k+sink;b.root.rotation.y=z.yaw;b.root.scale.setScalar(z.k);
   b.hips.position.y=lerp(.9+Math.abs(Math.cos(p))*.035,.16,fall);b.hips.rotation.set(-fall*z.fall*-1.5,0,z.dead?0:s*.05);
   b.torso.rotation.set(-(z.lean+(run?.25:0))*(1-fall)+z.hit*.6,-s*.12,z.tilt*.3);b.head.rotation.set(z.lean*.6+Math.sin(p*.7)*.1+z.hit*.4,0,z.tilt+Math.sin(p*.43)*.12);
   for(const[S,k]of[['L',1],['R',-1]]){const q=s*k,atk=at?Math.max(0,Math.sin(z.atk*5+(k>0?1.2:0)))*1.1:0;
    b['thigh'+S].rotation.x=q*am*(1-fall)+fall*k*.15;b['shin'+S].rotation.x=-(Math.max(0,-Math.cos(p)*k)*am*1.3+.08)*(1-fall)-fall*.3;
    b['arm'+S].rotation.set(lerp(z.arms*1.35+q*.15+atk,fall*2.4,fall),0,k*-.08-fall*k*.7);b['fore'+S].rotation.x=lerp(.25+q*.1,.2,fall)}
   b.root.updateMatrixWorld(true);
   z.headW.setFromMatrixPosition(b.head.matrixWorld);V.set(0,.14,0).transformDirection(b.head.matrixWorld);z.headW.addScaledVector(V,.14*z.k);z.hipW.setFromMatrixPosition(b.hips.matrixWorld);z.neckW.set(0,.45,0).applyMatrix4(b.torso.matrixWorld);
   const set=(im,i,o,c)=>{im.setMatrixAt(i,o.matrixWorld||o);im.setColorAt(i,c)};
   set(I.torso,n,b.torso,z.shirt);if(z.noHead){I.head.setMatrixAt(n,zero);I.ojos.setMatrixAt(n,zero)}else{set(I.head,n,b.head,z.skin);if(z.dead)I.ojos.setMatrixAt(n,zero);else set(I.ojos,n,b.head,z.eye)}
   set(I.arm,n*2,b.armL,z.shirt);set(I.arm,n*2+1,b.armR,z.shirt);set(I.fore,n*2,b.foreL,z.skin);set(I.fore,n*2+1,b.foreR,z.skin);
   set(I.thigh,n*2,b.thighL,z.pants);set(I.thigh,n*2+1,b.thighR,z.pants);set(I.shin,n*2,b.shinL,z.pants);set(I.shin,n*2+1,b.shinR,z.pants);
   const m=b.root.matrixWorld.clone();m.elements[13]=z.pos.y+.03;if(z.rise>.5||sink)m.copy(zero);I.sombra.setMatrixAt(n,m);n++}
  for(const k in I){I[k].count=I[k].instanceMatrix.count===MAX?n:n*2;I[k].instanceMatrix.needsUpdate=true;if(I[k].instanceColor)I[k].instanceColor.needsUpdate=true}}
}
