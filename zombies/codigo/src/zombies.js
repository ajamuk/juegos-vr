import * as T from 'three';
import {rnd,pick,clamp,lerp,loadImg,canvasTex} from './util.js';
const V=new T.Vector3(),V2=new T.Vector3(),M=new T.Matrix4(),QI=new T.Quaternion(),X=new T.Vector3(1,0,0);
export const BODIES=['hombre','mujer','viejo','gordo','bruto','antidisturbios','gritona'];
// cuerpo(s), vida, velocidad, escala, daño, puntos, ojos
export const TYPES={
 caminante:{b:['hombre','mujer','viejo'],hp:64,sp:[1,1.5],k:1.03,dmg:9,pts:100,eye:'#d8d2b0'},
 reptador:{b:['hombre','viejo'],hp:46,sp:[1.3,1.8],k:1,dmg:7,pts:120,eye:'#d8d2b0',crawl:true},
 corredor:{b:['viejo','mujer','hombre'],hp:42,sp:[3.9,4.8],k:1,dmg:7,pts:160,eye:'#ff7a50'},
 hinchado:{b:['gordo'],hp:120,sp:[.95,1.2],k:1.08,dmg:10,pts:200,eye:'#c8e070'},
 escupidor:{b:['viejo'],hp:70,sp:[.9,1.2],k:1.08,dmg:8,pts:220,eye:'#a6ff4a',tint:'#b9cf96'},
 antidisturbios:{b:['antidisturbios'],hp:120,sp:[1.2,1.6],k:1.06,dmg:12,pts:300,eye:'#d8d2b0',casco:90,arm:.4},
 gritona:{b:['gritona'],hp:80,sp:[1.6,2],k:1.05,dmg:8,pts:350,eye:'#ffffff'},
 bruto:{b:['bruto'],hp:330,sp:[1.4,1.8],k:1.24,dmg:20,pts:500,eye:'#ff9a3a'},
 jefe:{b:['bruto'],hp:1700,sp:[3.3,3.3],k:1.85,dmg:24,pts:3000,eye:'#ff2a1a',tint:'#c89a8a'}};
const D={};let gore,goreMat,helmG,helmM;
export async function loadBodies(tick){const tl=async(u,srgb)=>{const t=new T.Texture(await loadImg(u));if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;tick();return t};
 await Promise.all(BODIES.map(async n=>{const r=await fetch(`assets/${n}.bin`);if(!r.ok)throw new Error('No se ha podido cargar '+n);const b=await r.arrayBuffer(),hl=new DataView(b).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl)));let o=4+hl;tick();
  J.geo=J.lods.map(([nv,ni])=>{const g=new T.BufferGeometry(),t=(C,k,c)=>{const a=new C(b,o,k*c);o+=Math.ceil(a.byteLength/4)*4;return a},P=t(Int16Array,nv,4),f=new Float32Array(nv*3),cl=new Float32Array(nv);for(let i=0;i<nv;i++){for(let k=0;k<3;k++)f[i*3+k]=P[i*4+k]/12000;cl[i]=P[i*4+3]/32767}
   g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('clo',new T.BufferAttribute(cl,1));g.setAttribute('uv',new T.BufferAttribute(t(Uint16Array,nv,2),2,true));g.setAttribute('normal',new T.BufferAttribute(t(Int8Array,nv,4),4,true));g.setAttribute('skinIndex',new T.BufferAttribute(t(Uint8Array,nv,4),4));g.setAttribute('skinWeight',new T.BufferAttribute(t(Uint8Array,nv,4),4,true));g.setIndex(new T.BufferAttribute(t(Uint16Array,ni,1),1));g.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.3);return g});
  const N=J.names,O=J.org.map(a=>new T.Vector3(...a)),q=N.map(()=>new T.Quaternion()),dn=new T.Vector3(0,-1,0),dir=(i,to)=>q[i].setFromUnitVectors(dn,V.copy(to).sub(O[i]).normalize());
  for(const S of['L','R']){const I=k=>N.indexOf(k+S);dir(I('arm'),O[I('fore')]);dir(I('fore'),O[I('hand')]);dir(I('hand'),new T.Vector3(...J.nk[S]));dir(I('thigh'),O[I('shin')]);dir(I('shin'),O[I('foot')])}
  J.bind=O.map((p,i)=>new T.Matrix4().compose(p,q[i],new T.Vector3(1,1,1)));J.inv=J.bind.map(m=>m.clone().invert());J.loc=O.map((p,i)=>J.par[i]<0?p.clone():p.clone().sub(O[J.par[i]]).applyQuaternion(q[J.par[i]].clone().invert()));J.hip=O[0].y;
  // trozos que se arrancan: triángulos cuyo hueso dominante es el del miembro
  const g=J.geo[1],si=g.attributes.skinIndex,ix=g.index;J.gib={};for(const[k,l]of Object.entries({head:['head','jaw'],foreL:['foreL','handL'],foreR:['foreR','handR'],shinL:['shinL','footL'],shinR:['shinR','footR']})){const set=l.map(a=>N.indexOf(a)),I=[];for(let i=0;i<ix.count;i+=3)if([0,1,2].filter(j=>set.includes(si.getX(ix.getX(i+j)))).length>1)I.push(ix.getX(i),ix.getX(i+1),ix.getX(i+2));const h=new T.BufferGeometry();for(const a of['uv','normal','clo'])h.setAttribute(a,g.attributes[a].clone());h.setAttribute('position',g.attributes.position.clone());h.setIndex(I);const m=J.inv[N.indexOf(l[0])],p=h.attributes.position,nn=new T.Float32BufferAttribute(new Float32Array(p.count*3),3),nm=new T.Matrix3().getNormalMatrix(m);for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i).applyMatrix4(m);p.setXYZ(i,V.x,V.y,V.z);V.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(nm).normalize();nn.setXYZ(i,V.x,V.y,V.z)}h.setAttribute('normal',nn);J.gib[k]=h}
  J.map=await tl(`assets/${n}_c.jpg`,1);J.nor=await tl(`assets/${n}_n.jpg`);D[n]=J}));
 // muñón de carne y hueso
 const a=new T.IcosahedronGeometry(1,2),p=a.attributes.position,c=[];for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i);const n=Math.sin(V.x*7+V.z*3)*Math.cos(V.y*6+V.x*4),bone=V.y<-.75;p.setXYZ(i,V.x*(1+n*.18),V.y*(bone?1.25:.8+n*.2),V.z*(1+n*.18));bone?c.push(.55,.42,.26):c.push(.13+n*.08,.008,.006)}a.setAttribute('color',new T.Float32BufferAttribute(c,3));a.computeVertexNormals();gore=a;goreMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.25,envMapIntensity:1.5});
 helmG=[new T.SphereGeometry(.152,20,12,0,6.29,0,1.75),new T.SphereGeometry(.16,14,8,Math.PI+.35,Math.PI-.7,1.05,1.0)];helmM=[new T.MeshStandardMaterial({color:'#15171b',roughness:.35,metalness:.2}),new T.MeshStandardMaterial({color:'#6d7a80',roughness:.08,metalness:.5,transparent:true,opacity:.42,side:T.DoubleSide})]}
const NW=8;
function skinMat(J){const u={uW:{value:Array.from({length:NW},()=>new T.Vector4(0,0,0,0))},uT:{value:new T.Color('#fff')},uS:{value:new T.Color('#fff')},uE:{value:new T.Color('#fff')},uB:{value:0}},m=new T.MeshStandardMaterial({map:J.map,normalMap:J.nor,roughness:.78,envMapIntensity:1.1});m.userData=u;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute float clo;varying float vC;varying vec3 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=clo;vB=position;');
  s.fragmentShader=`varying float vC;varying vec3 vB;uniform vec4 uW[${NW}];uniform vec3 uT;uniform vec3 uS;uniform vec3 uE;uniform float uB;float wet=0.;\n`+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   {vec3 c0=diffuseColor.rgb;wet=clamp((c0.r-max(c0.g,c0.b)*1.6)*9.,0.,1.);diffuseColor.rgb=c0*mix(uS,uT,vC);float n=sin(vB.x*61.+sin(vB.y*43.)*1.7)*sin(vB.y*57.+vB.z*49.);float h=0.,d=0.;
   for(int i=0;i<${NW};i++){if(uW[i].w>0.){vec3 q=vB-uW[i].xyz;float r=length(q)/uW[i].w+n*.17;h=max(h,smoothstep(1.,.72,r));d=max(d,smoothstep(.42,.2,r));q.y=min(q.y,0.)*.22+max(q.y,0.);h=max(h,.8*smoothstep(1.05,.8,length(q)/uW[i].w+n*.3));}}
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.007,.006)*(1.+n*.5),h);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.001,.001),d);wet=max(wet,h);diffuseColor.rgb*=1.-uB*(.8+.2*n);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.24,wet);').replace('#include <emissivemap_fragment>','if(vMapUv.y>.931&&vMapUv.y<.958&&vMapUv.x>.759&&vMapUv.x<.814)totalEmissiveRadiance+=uE*diffuseColor.rgb*1.5;')};m.customProgramCacheKey=()=>'piel';return m}
const shirts=['#ffffff','#b8655a','#6f8fb0','#8fa07a','#c8b27a','#8a7f95'],pool={};
function getBody(n,scene){const l=pool[n]||(pool[n]=[]);let o=l.find(a=>!a.busy);if(o)return o;const J=D[n],m=skinMat(J),mesh=new T.SkinnedMesh(J.geo[0],m),bones=J.names.map((nm,i)=>{const b=new T.Bone();b.name=nm;b.position.copy(J.loc[i]);return b});J.par.forEach((p,i)=>p<0?mesh.add(bones[i]):bones[p].add(bones[i]));mesh.bind(new T.Skeleton(bones,J.inv),new T.Matrix4());mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.8,0),1.6);
 o={n,J,mesh,m,busy:false,b:Object.fromEntries(J.names.map((k,i)=>[k,bones[i]])),bones,st:{}};
 for(const[k,par,r]of[['head','chest',.062],['foreL','armL',.046],['foreR','armR',.046],['shinL','thighL',.066],['shinR','thighR',.066]]){const s=new T.Mesh(gore,goreMat);s.scale.setScalar(r*(n==='bruto'?1.5:n==='gordo'?1.3:1));if(k==='head')s.rotation.x=Math.PI;s.position.copy(J.loc[J.names.indexOf(k)]);s.visible=false;o.b[par].add(s);o.st[k]=s}
 if(n==='antidisturbios'){const h=new T.Group();h.add(new T.Mesh(helmG[0],helmM[0]),new T.Mesh(helmG[1],helmM[1]));h.position.set(0,.125,-.03);h.scale.setScalar(.93);o.b.head.add(h);o.helm=h}
 mesh.visible=false;scene.add(mesh);l.push(o);return o}
export const LIMB={head:['head'],torso:['chest','spine','hips'],armL:['armL','foreL'],armR:['armR','foreR'],legL:['thighL','shinL'],legR:['thighR','shinR']};
export class Horde{
 constructor(scene){this.scene=scene;this.list=[];this.gibs=[];const sg=new T.PlaneGeometry(1.25,1.25);sg.rotateX(-Math.PI/2);this.sh=new T.InstancedMesh(sg,new T.MeshBasicMaterial({map:canvasTex(64,64,x=>{const g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(.5,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),transparent:true,depthWrite:false}),30);this.sh.frustumCulled=false;this.sh.count=0;scene.add(this.sh)}
 warm(){for(const n of BODIES)getBody(n,this.scene)}
 spawn(type,x,z,hpk=1,rise=false){const t=TYPES[type];if(this.list.length>=26)return null;const o=getBody(pick(t.b),this.scene);o.busy=true;const u=o.m.userData;for(const w of u.uW.value)w.set(0,0,0,0);u.uT.value.set(pick(shirts)).lerp(V3w,.25);u.uS.value.set(t.tint||'#fff').lerp(V3w,t.tint?.15:rnd(0,1));if(!t.tint){const g=rnd(.8,1.12);u.uS.value.setRGB(g*rnd(.94,1.05),g,g*rnd(.9,1.03))}u.uE.value.set(t.eye);u.uB.value=0;
  for(const b of o.bones){b.scale.setScalar(1);b.rotation.set(0,0,0)}for(const k in o.st)o.st[k].visible=false;if(o.helm)o.helm.visible=true;o.mesh.visible=true;
  const z0={type,t,o,b:o.b,pos:new T.Vector3(x,0,z),yaw:0,hp:t.hp*hpk,max:t.hp*hpk,sp:rnd(...t.sp),ph:rnd(6),k:t.k*rnd(.95,1.05),rise:rise?1:0,hit:0,hs:0,dead:0,slot:null,atk:0,say:rnd(1,5),spit:rnd(1,3),noHead:false,lost:{},limb:{},crawl:t.crawl?1:0,vx:0,vz:0,vy:0,fall:pick([0,0,1,2,3]),spin:rnd(-1,1),
   lean:rnd(.05,.28),tilt:rnd(-.3,.3),limp:rnd(.15,1),arms:rnd(.55,1),asy:rnd(-.5,.5),mel:0,helm:t.casco||0,wi:0,scream:0,bl:0,headW:new T.Vector3(x,1.6,z),hipW:new T.Vector3(x,.9,z),neckW:new T.Vector3(x,1.4,z),seg:{}};
  for(const k of['armL','armR','legL','legR'])z0.seg[k]=[new T.Vector3(),new T.Vector3(),new T.Vector3()];if(t.crawl)for(const k of['legL','legR'])this.cut(z0,k,true);this.list.push(z0);this.poseOne(z0,0,V2.set(x,0,z));return z0}
 free(z){z.o.busy=false;z.o.mesh.visible=false}
 clear(){for(const z of this.list)this.free(z);this.list.length=0;for(const g of this.gibs)this.scene.remove(g.m);this.gibs.length=0;this.sh.count=0}
 // punto del mundo -> herida pintada en la piel
 wound(z,part,p,r){const o=z.o;let best=null,bd=9;for(const n of LIMB[part]||LIMB.torso){const b=o.b[n];V.setFromMatrixPosition(b.matrixWorld);const d=V.distanceTo(p);if(d<bd){bd=d;best=n}}const i=o.J.names.indexOf(best);V.copy(p).applyMatrix4(M.copy(o.b[best].matrixWorld).invert()).applyMatrix4(o.J.bind[i]);o.m.userData.uW.value[z.wi++%NW].set(V.x,V.y,V.z,r)}
 // arranca un miembro; devuelve el punto del muñón
 cut(z,limb,quiet,dir){const k={head:'head',armL:'foreL',armR:'foreR',legL:'shinL',legR:'shinR'}[limb];if(!k||z.lost[limb])return null;z.lost[limb]=true;const o=z.o,b=o.b[k];b.updateWorldMatrix(true,false);const at=new T.Vector3().setFromMatrixPosition(b.matrixWorld);
  if(limb==='head')z.noHead=true;else if(limb[0]==='l'&&!z.dead){z.crawl=Math.max(z.crawl,.01);z.sp=Math.min(z.sp,1.7)}
  if(!quiet){if(this.gibs.length>13)this.scene.remove(this.gibs.shift().m);const m=new T.Mesh(o.J.gib[k],o.m);b.matrixWorld.decompose(m.position,m.quaternion,m.scale);const s=new T.Mesh(gore,goreMat);s.scale.setScalar(k==='head'?.06:.045);if(k!=='head')s.rotation.x=Math.PI;m.add(s);this.scene.add(m);this.gibs.push({m,v:new T.Vector3((dir?.x||0)*3+rnd(-1,1),rnd(1.8,3.6),(dir?.z||0)*3+rnd(-1,1)),w:new T.Vector3(rnd(-9,9),rnd(-5,5),rnd(-9,9)),t:7,z})}
  b.scale.setScalar(1e-4);o.st[k].visible=true;z.bl=1.6;return at}
 dropHelm(z,dir){const h=z.o.helm;if(!h||!h.visible)return;h.updateWorldMatrix(true,false);const m=h.clone();h.matrixWorld.decompose(m.position,m.quaternion,m.scale);h.visible=false;this.scene.add(m);this.gibs.push({m,v:new T.Vector3((dir?.x||0)*3,3,(dir?.z||0)*3),w:new T.Vector3(7,3,5),t:5})}
 poseOne(z,dt,cam){const b=z.b,o=z.o,run=z.sp>2.5&&!z.crawl,at=z.slot&&!z.dead,boss=z.type==='jefe';
  z.ph+=dt*(z.dead?0:at?4:run?10.5:2.6+z.sp*1.35)/Math.sqrt(z.k);z.hit=Math.max(0,z.hit-dt*3.6);z.hs*=Math.exp(-dt*5);z.rise=Math.max(0,z.rise-dt*.75);if(z.crawl&&z.crawl<1)z.crawl=Math.min(1,z.crawl+dt*2.2);if(z.scream>0)z.scream-=dt;
  const p=z.ph,s=Math.sin(p),c=Math.cos(p),am=(run?.95:at?.12:.42),cr=z.crawl*(at?.25:1),scr=z.scream>0?1:0;let f=0,sink=0;if(z.dead){f=clamp(z.dead*(z.crawl?4:2.1),0,1);f=f*f*(3-2*f);sink=Math.max(0,z.dead-4.5)*.5}const a=1-f,bou=z.dead?Math.sin(clamp((z.dead-.48)*7,0,Math.PI))*.05:0;
  o.mesh.position.copy(z.pos);o.mesh.position.y-=z.rise*1.72*z.k+sink;o.mesh.rotation.y=z.yaw+(z.dead?f*z.spin*.9:0);o.mesh.scale.setScalar(z.k);
  const H=o.J.hip,back=z.fall===0||z.fall===3?1:-1,lim=run?0:z.limp;
  let hy=lerp(H-.015+Math.abs(c)*.03-(run?.05:.02),.13,Math.max(f,cr*.93))+bou;if(at&&z.crawl)hy=H*.5;b.hips.position.set(s*.035*a,hy,0);
  b.hips.rotation.set((back>0?1.45:-1.42)*f-cr*a*1.1,s*.13*a*(1+lim),c*.05*a*(1+lim*1.6)+f*z.spin*.25);
  const kneel=z.fall===2?Math.sin(clamp(z.dead*2.4,0,1)*Math.PI)*.0:0;
  b.spine.rotation.set((-(z.lean+(run?.28:0))*.5+z.hit*.22)*a+f*.05*back-cr*.1*a,-s*.1*a+z.hs*.5,z.tilt*.15*a);b.chest.rotation.set((-(z.lean+(run?.2:0))*.6+z.hit*.35-(at?.18+.12*Math.sin(z.atk*4):0)+scr*.35)*a+cr*.55*a,-s*.14*a+z.hs*.7,z.tilt*.25*a+f*z.spin*.2);
  b.head.rotation.set((z.lean*.7+(run?.4:0)+Math.sin(p*.63)*.09+z.hit*.5+cr*.95+scr*.3)*a+f*.2*back,(Math.sin(p*.37)*.18+z.hs)*a+f*z.spin*.7,(z.tilt+Math.sin(p*.41)*.12)*a);
  b.jaw.rotation.x=-(z.dead?.32:scr?.62:at?.25+.25*Math.abs(Math.sin(z.atk*9)):.12+.12*Math.max(0,Math.sin(p*.5+z.tilt*9))+(run?.2:0));
  const cd=z.crawl&&!at;
  for(const[S,k]of[['L',1],['R',-1]]){const q=s*k,cq=c*k,L=S==='L'?lim:0,kn=Math.max(0,-cq);
   const th=q*am*(1-L*.35)+(z.dead?0:.06),sn=-(kn*am*1.45*(1-L*.6)+(run?.35:.12)+L*.08);b['thigh'+S].rotation.set(lerp(th*a+f*(k*.22+.12*back),cd?.1+q*.2:0,cr),0,-k*(.03+f*(.12+.1*Math.abs(z.spin)))*1);b['shin'+S].rotation.x=lerp(sn*a-f*(.25+.35*(k*z.spin>0?1:0)),-.15,cr);b['foot'+S].rotation.x=-(b['thigh'+S].rotation.x+b['shin'+S].rotation.x)*(1-f*.8)*(1-cr)-cr*1.0-f*.35;
   const rc=(z.arms+z.asy*k*.4),g=at?Math.sin(z.atk*4.2+(k>0?0:1.4)):0;let ax=rc*1.25+q*.12,ay=0,az=-k*.1,fx=.3+.18*Math.sin(p*.8+k);if(run){ax=.75-q*.85;fx=1.15}if(at){ax=1.15+g*.55;fx=.5-g*.35;az=k*.08}if(scr){ax=.5;az=-k*.95;fx=.9}if(cd){ax=1.9+cq*.65;fx=.35+Math.max(0,q)*.85;az=-k*.25}
   b['arm'+S].rotation.set(ax*a+f*(back>0?-.3+z.asy*k:1.9*(k*z.spin>0?1:.3)),ay,az*a-f*k*(.65+.35*z.asy*k));b['fore'+S].rotation.x=fx*a+f*.35;b['hand'+S].rotation.x=(-.35-.2*Math.sin(p+k))*a}
  if(cam&&dt){const far=cam.distanceToSquared(z.pos)>(this.near||150);const g=o.J.geo[far&&!boss?1:0];if(o.mesh.geometry!==g)o.mesh.geometry=g}
  o.mesh.updateMatrixWorld(true);const W=(n,t)=>t.setFromMatrixPosition(b[n].matrixWorld);z.headW.set(0,.135,-.035).applyMatrix4(b.head.matrixWorld);W('hips',z.hipW);W('head',z.neckW);for(const S of['L','R']){const A=z.seg['arm'+S],G=z.seg['leg'+S];W('arm'+S,A[0]);W('fore'+S,A[1]);W('hand'+S,A[2]);W('thigh'+S,G[0]);W('shin'+S,G[1]);W('foot'+S,G[2])}}
 pose(dt,cam,ground,spray){let n=0;for(const z of this.list){this.poseOne(z,dt,cam);if(z.bl>0){z.bl-=dt;if(Math.random()<dt*34)for(const k in z.lost){if(z.t.crawl&&k[0]==='l')continue;const s=z.o.st[{head:'head',armL:'foreL',armR:'foreR',legL:'shinL',legR:'shinR'}[k]];spray(V.setFromMatrixPosition(s.matrixWorld),k==='head')}}
   if(z.rise<.4&&z.dead<4.5&&n<30){M.makeScale(z.k,1,z.k*(z.dead||z.crawl?1.7:1)).setPosition(z.pos.x,z.pos.y+.025,z.pos.z);this.sh.setMatrixAt(n++,M)}}this.sh.count=n;this.sh.instanceMatrix.needsUpdate=true;
  for(let i=this.gibs.length;i--;){const g=this.gibs[i];g.t-=dt;const m=g.m,gy=ground(m.position.x,m.position.z)+.07;if(g.t<=0||g.z&&!g.z.o.busy){this.scene.remove(m);this.gibs.splice(i,1);continue}if(m.position.y>gy||g.v.y>0){g.v.y-=11*dt;m.position.addScaledVector(g.v,dt);m.quaternion.premultiply(QI.setFromEuler(new T.Euler(g.w.x*dt,g.w.y*dt,g.w.z*dt)));if(g.z&&Math.random()<dt*22)spray(m.position,false);if(m.position.y<=gy){m.position.y=gy;if(g.v.y<-1.5){g.v.y*=-.32;g.v.x*=.5;g.v.z*=.5;g.w.multiplyScalar(.45);g.hit=true}else g.v.set(0,0,0)}}}}
}
const V3w=new T.Color('#ffffff');
