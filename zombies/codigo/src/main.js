import * as T from 'three';
import {build,box,cyl,canvasTex,clamp,lerp,rnd,pick} from './util.js';
import {World,BIOMES,px,slope,height} from './world.js';
import {Horde,TYPES} from './zombies.js';
import {GUNS,ORDER,Hand} from './guns.js';
import {initAudio,sfx,moan,engine,listener} from './audio.js';
const $=i=>document.getElementById(i),V3=T.Vector3,NIV=10,SPEED=2.7,BED=.82,H=Math.PI/2;
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.xr.enabled=true;renderer.xr.setFoveation(1);document.body.prepend(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.05,220);
addEventListener('resize',()=>{if(renderer.xr.isPresenting)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
const world=new World(scene),horde=new Horde(scene);
// ---------- progreso guardado ----------
let save={max:1,best:{}};try{const j=JSON.parse(localStorage.getItem('carreteraZ'));if(j&&j.max)save={max:clamp(j.max|0,1,NIV),best:j.best||{}}}catch{}
const store=()=>{try{localStorage.setItem('carreteraZ',JSON.stringify(save))}catch{}};
// ---------- camioneta ----------
const truck=new T.Group();scene.add(truck);
const C='#8c3b24',C2='#6d2d1c',K='#1b1c20';
truck.add(new T.Mesh(build([
 [box(2,.12,2.9),'#5b5148',0,.76,.05],...[-.75,-.45,-.15,.15,.45,.75].map(x=>[box(.05,.02,2.8),'#48403a',x,.83,.05]),
 [box(.09,.42,2.9),C,-.98,1.0,.05],[box(.09,.42,2.9),C,.98,1.0,.05],[box(2.05,.42,.09),C,0,1.0,1.5],[box(1.2,.1,.02),'#d8cfae',0,1.02,1.55],
 [box(2,.75,1.5),C,0,1.0,-2.15],[box(1.8,.55,1.25),K,0,1.42,-2.1],[box(1.84,.07,1.35),C2,0,1.7,-2.1],...[[-.88,-1.5],[.88,-1.5],[-.88,-2.68],[.88,-2.68]].map(([x,z])=>[box(.08,.6,.08),C,x,1.42,z]),
 [box(1.95,.5,1.25),C,0,.92,-3.45],[box(1.7,.06,1.1),C2,0,1.19,-3.45],[box(2.1,.2,.15),'#8d9196',0,.62,-4.12],[box(.3,.2,.05),'#fff0c0',-.72,.95,-4.09,0,0,0,5],[box(.3,.2,.05),'#fff0c0',.72,.95,-4.09,0,0,0,5],
 [box(.2,.14,.03),'#ff2a1a',-.85,.98,1.56,0,0,0,3],[box(.2,.14,.03),'#ff2a1a',.85,.98,1.56,0,0,0,3],[box(1.4,.25,5),'#26262a',0,.58,-1.3],
 [box(.45,.32,.35),'#4d6a4a',.68,.99,-1.15],[cyl(.17,.17,.42,10),'#8a4a24',-.72,1.04,-1.12]]),new T.MeshLambertMaterial({vertexColors:true})));
const wheels=[];for(const[x,z]of[[-.95,.7],[.95,.7],[-.95,-3.4],[.95,-3.4]]){const w=new T.Mesh(build([[cyl(.42,.42,.28,14),'#141416',0,0,0,0,0,H],[cyl(.2,.2,.3,6),'#9a9da0',0,0,0,0,0,H]]),new T.MeshLambertMaterial({vertexColors:true}));w.position.set(x,.42,z);truck.add(w);wheels.push(w)}
const lamp=new T.SpotLight('#ffe9bd',90,45,.55,.7,1.3);lamp.position.set(0,1.1,-4.2);lamp.target.position.set(0,.6,-18);truck.add(lamp,lamp.target);
const rig=new T.Group();rig.position.y=BED;truck.add(rig);rig.add(camera);camera.position.set(0,1.62,.1);
// velo sobre la vista: daño y fundidos
const veil=new T.Mesh(new T.PlaneGeometry(3,3),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{r:{value:0},k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float r,k;void main(){float a=smoothstep(.12,.75,length(u))*r;gl_FragColor=vec4(vec3(.55,.02,.02)*(1.-k),max(a,k));}'}));veil.position.z=-.5;veil.renderOrder=999;veil.frustumCulled=false;camera.add(veil);
// ---------- partículas (cubitos) ----------
const PN=260,bits=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),PN),ps=[];bits.frustumCulled=false;bits.count=0;bits.setColorAt(0,new T.Color());scene.add(bits);
const M4=new T.Matrix4(),Q=new T.Quaternion(),S3=new V3(),A=new V3(),B=new V3(),D=new V3(),E=new V3();
function burst(p,c,n,v=3,size=.05,life=.7){for(let i=0;i<n;i++){if(ps.length>=PN)ps.shift();ps.push({p:p.clone(),v:new V3(rnd(-v,v),rnd(0,v*1.2),rnd(-v,v)),c:new T.Color(c).multiplyScalar(rnd(.6,1.2)),z:size*rnd(.5,1.4),t:life*rnd(.6,1.2)})}}
const booms=[];const boomGeo=new T.IcosahedronGeometry(1,1);
function boom(p,r){const m=new T.Mesh(boomGeo,new T.MeshBasicMaterial({color:'#ffb04a',transparent:true,blending:T.AdditiveBlending,depthWrite:false}));m.position.copy(p);scene.add(m);booms.push({m,t:0,r});burst(p,'#ff9a3a',26,6,.12,.7);burst(p,'#55504a',14,4,.16,1);sfx('explosion',p)}
const trGeo=new T.BoxGeometry(.012,.012,1);trGeo.translate(0,0,-.5);const tracers=Array.from({length:14},()=>{const m=new T.Mesh(trGeo,new T.MeshBasicMaterial({color:'#ffe08a',transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.visible=false;m.life=0;scene.add(m);return m});let trI=0;
function tracer(o,d,l){const m=tracers[trI++%14];m.position.copy(o);m.quaternion.setFromUnitVectors(S3.set(0,0,-1),d);m.scale.z=l;m.life=.05;m.visible=true}
// ---------- paneles ----------
const F='"Arial Narrow",Impact,system-ui,sans-serif',INK='#f6ead8',RED='#c8321f',GOLD='#ffbe5c';
const mkPanel=(w,h,cw,ch,parent,x,y,z,rx=0)=>{const t=canvasTex(cw,ch),m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,fog:false,depthWrite:false}));m.position.set(x,y,z);m.rotation.x=rx;m.renderOrder=5;parent.add(m);m.tex=t;m.ctx=t.ctx;return m};
const hud=mkPanel(1.2,.3,960,240,truck,0,1.86,-1.62,-.6),menu=mkPanel(2.7,1.8,1200,800,truck,0,BED+1.72,-2.7),ban=mkPanel(2.6,.5,1024,196,truck,0,BED+2.35,-4.2);ban.visible=false;ban.material.opacity=0;
let banT=0;function banner(t,sub=''){const x=ban.ctx;x.clearRect(0,0,1024,196);x.textAlign='center';x.lineWidth=12;x.strokeStyle='#120d14';x.font='900 92px '+F;x.strokeText(t,512,92);x.fillStyle=GOLD;x.fillText(t,512,92);x.font='700 44px '+F;x.strokeText(sub,512,162);x.fillStyle=INK;x.fillText(sub,512,162);ban.tex.needsUpdate=true;ban.visible=true;banT=3.2}
const nf=n=>Math.round(n).toLocaleString('es-ES',{useGrouping:'always'});
let hudKey='';function drawHud(){const pr=clamp(g.s/g.len,0,1),k=[g.life|0,pr*200|0,g.score,g.combo].join();if(k===hudKey)return;hudKey=k;const x=hud.ctx;x.clearRect(0,0,960,240);x.fillStyle='rgba(18,13,20,.78)';x.fillRect(0,0,960,240);
 x.textAlign='left';x.fillStyle=INK;x.font='700 40px '+F;x.fillText('Vida '+Math.max(0,Math.ceil(g.life)),30,56);x.fillStyle='#46363a';x.fillRect(30,72,430,36);x.fillStyle=g.life<30?'#ff5a3a':'#7fc256';x.fillRect(30,72,430*clamp(g.life/100,0,1),36);
 x.textAlign='right';x.fillStyle=INK;x.font='900 72px '+F;x.fillText(nf(g.score),930,76);x.font='700 36px '+F;x.fillStyle=g.combo>1?GOLD:'#a89a94';x.fillText(g.combo>1?'Racha ×'+g.combo:'Nivel '+g.n,930,116);
 x.fillStyle='#46363a';x.fillRect(30,176,900,22);x.fillStyle=GOLD;x.fillRect(30,176,900*pr,22);x.fillStyle=INK;x.fillRect(24+900*pr,164,12,46);x.textAlign='left';x.font='600 30px '+F;x.fillStyle='#cdbfb4';x.fillText('Refugio a '+Math.ceil((1-pr)*g.len)+' m',30,158);hud.tex.needsUpdate=true}
let btns=[],hover=-1,view=null;
function show(v){view=v;hover=-1;menu.visible=true;hud.visible=false;paint()}
function paint(){const x=menu.ctx;btns=[];x.clearRect(0,0,1200,800);x.fillStyle='rgba(18,13,20,.93)';x.fillRect(0,0,1200,800);x.fillStyle=RED;x.fillRect(0,0,1200,14);view?.(x);menu.tex.needsUpdate=true}
function btn(x,X,Y,W,Hh,t,fn,{sub='',main=false,off=false}={}){const i=btns.length;btns.push({X,Y,W,H:Hh,fn:off?null:fn});const h=hover===i&&!off;x.fillStyle=off?'#2b2227':h?GOLD:main?RED:'#46363a';x.fillRect(X,Y,W,Hh);x.fillStyle=off?'#75676b':h?'#1d1418':INK;x.textAlign='center';x.font=`800 ${sub?44:40}px ${F}`;x.fillText(t,X+W/2,Y+Hh/2+(sub?-2:14));if(sub){x.font='600 26px '+F;x.fillText(sub,X+W/2,Y+Hh/2+34)}}
const txt=(x,t,X,Y,s=32,c=INK,al='left',w=600)=>{x.textAlign=al;x.fillStyle=c;x.font=`${w} ${s}px ${F}`;x.fillText(t,X,Y)};
function star(x,cx,cy,r,on){x.beginPath();for(let i=0;i<10;i++){const a=-H+i*Math.PI/5,q=i%2?r*.45:r;x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.closePath();x.fillStyle=on?GOLD:'#46363a';x.fill()}
const vMain=x=>{txt(x,'Carretera Z',60,120,100,INK,'left',900);txt(x,'Elige un nivel',1140,112,36,'#cdbfb4','right');
 for(let i=0;i<NIV;i++){const n=i+1,off=n>save.max,b=save.best[n];btn(x,60+(i%5)*218,170+(i/5|0)*170,206,150,'Nivel '+n,()=>start(n),{sub:off?'Bloqueado':b?nf(b):BIOMES[i%5].name.replace(/^(El|La) /,'').replace(/^./,c=>c.toUpperCase()),main:n===save.max,off})}
 (inXR()?['Gatillo: disparar.  Botón lateral: recargar.','A, B, X, Y: cambiar de arma.  Pulsar el joystick: pausa.','El machete va a golpes. Dispara a las cajas para cogerlas.']:['Ratón: mirar y apuntar.  Clic: disparar.  R: recargar.','Teclas 1 a 5 o rueda: cambiar de arma.  Esc o P: pausa.','Ratón a los bordes: girar.  Dispara a las cajas para cogerlas.']).forEach((t,i)=>txt(x,t,60,590+i*58,36))};
const vPause=x=>{txt(x,'Pausa',600,170,100,INK,'center',900);btn(x,300,240,600,120,'Seguir',resume,{main:true});btn(x,300,385,600,120,'Centrar la vista',()=>recenter(true));btn(x,300,530,600,120,'Salir al menú',toMenu)};
const vEnd=win=>x=>{const r=g.res;txt(x,win?'Has llegado al refugio':'Te han comido',600,120,82,win?INK:'#ff6a4a','center',900);
 if(win)for(let i=0;i<3;i++)star(x,480+i*120,200,48,i<r.stars);else txt(x,'Te faltaban '+Math.ceil(g.len-g.s)+' metros',600,210,42,'#cdbfb4','center');
 [['Puntos',nf(g.score)],['Zombies',g.kills],['A la cabeza',g.heads],['Puntería',r.acc+' %']].forEach(([a,b],i)=>{txt(x,String(b),165+i*290,340,70,GOLD,'center',900);txt(x,a,165+i*290,390,32,'#cdbfb4','center')});
 if(r.gun)txt(x,'Arma nueva: '+r.gun,600,475,46,INK,'center',800);else if(r.rec)txt(x,'Récord del nivel',600,475,46,INK,'center',800);
 if(win&&g.n<NIV)btn(x,60,540,520,190,'Nivel '+(g.n+1),()=>start(g.n+1),{sub:BIOMES[g.n%5].name,main:true});else btn(x,60,540,520,190,win?'Repetir':'Reintentar',()=>start(g.n),{main:!win});
 if(win&&g.n<NIV)btn(x,600,540,260,190,'Repetir',()=>start(g.n));btn(x,win&&g.n<NIV?880:600,540,win&&g.n<NIV?260:540,190,'Menú',toMenu)};
// ---------- estado ----------
const g={mode:'menu',n:1,s:0,v:0,len:1,life:100,score:0,combo:1,comboT:0,kills:0,heads:0,shots:0,hits:0,res:null,next:0,box:0,t:0,boss:false,shake:0};
const reserve={};const crates=[],shotsFx=[];
const inXR=()=>renderer.xr.isPresenting;
const hands={right:new Hand('right'),left:new Hand('left')};hands.left.set('machete');
const slots=[];for(const x of[-1.55,1.55])for(const z of[-.8,.15,1.05])slots.push({x,z});for(const x of[-.5,.5])slots.push({x,z:2.05});
const bossSlot={x:0,z:3.1};
let fade=0,fadeTo=0,fadeFn=null;const cut=fn=>{fadeFn=fn;fadeTo=1};
function clearAll(){horde.clear();slots.concat(bossSlot).forEach(s=>s.z0=null);crates.splice(0).forEach(c=>scene.remove(c.m));shotsFx.splice(0).forEach(c=>scene.remove(c.m))}
function placeTruck(){truck.position.set(px(g.s),0,-g.s);truck.rotation.y=-Math.atan(slope(g.s));truck.updateMatrixWorld(true)}
const have=n=>ORDER.filter(w=>GUNS[w].lvl<=n);
function start(n){if(fadeFn)return;initAudio();sfx('ui');cut(()=>{
 clearAll();Object.assign(g,{mode:'play',n,s:0,v:0,life:100,score:0,combo:1,comboT:0,kills:0,heads:0,shots:0,hits:0,t:0,next:1.5,box:11,boss:false,res:null,len:Math.min(110,60+5*(n-1))*SPEED});
 for(const w of ORDER)reserve[w]=GUNS[w].res;for(const h of Object.values(hands)){h.mags={};if(GUNS[h.w].lvl>n)h.set('pistola');else h.set(h.w)}
 const nw=ORDER.find(w=>GUNS[w].lvl===n&&n>1);if(nw)hands.right.set(nw);
 world.load((n-1)%5,g.len);placeTruck();recenter(false);menu.visible=false;hud.visible=true;hudKey='';banner('Nivel '+n+': '+BIOMES[(n-1)%5].name,nw?'Arma nueva: '+GUNS[nw].n:'Llega vivo al refugio')})}
function toMenu(){if(fadeFn)return;sfx('ui');cut(()=>{clearAll();g.mode='menu';g.s=0;g.v=0;world.load((save.max-1)%5,170);placeTruck();engine(0);show(vMain)})}
function pause(){if(g.mode!=='play')return;g.mode='pausa';engine(0);show(vPause)}
function resume(){sfx('ui');g.mode='play';menu.visible=false;hud.visible=true}
function finish(win){g.mode='fin';g.wait=1.8;engine(0);const acc=g.shots?Math.min(100,Math.round(g.hits/g.shots*100)):0;g.res={acc,stars:1+(g.life>=50)+(g.life>=50&&acc>=60)};g.win=win;
 if(win){g.score+=Math.round(g.life)*10;for(const z of horde.list)if(!z.dead)kill(z,true);sfx('victoria');banner('¡Refugio!','');if(g.score>(save.best[g.n]||0)){save.best[g.n]=g.score;g.res.rec=true}if(g.n===save.max&&g.n<NIV){save.max++;const w=ORDER.find(w=>GUNS[w].lvl===g.n+1);if(w)g.res.gun=GUNS[w].n}store()}else sfx('derrota')}
// ---------- centrar al jugador en la caja ----------
const eu=new T.Euler(0,0,0,'YXZ');
function recenter(yaw){if(!inXR()){rig.position.set(0,BED,0);rig.rotation.y=0;return}
 const p=camera.position;if(yaw){eu.setFromQuaternion(camera.quaternion);rig.rotation.y=-eu.y}
 A.set(p.x,0,p.z).applyAxisAngle(S3.set(0,1,0),rig.rotation.y);rig.position.set(-A.x,BED+(p.y<1.35?clamp(1.6-p.y,0,1.6):0),.1-A.z);rig.updateMatrixWorld(true)}
// ---------- daño ----------
function hurt(d){if(g.mode!=='play')return;g.life-=d;veil.material.uniforms.r.value=1;sfx('dano');buzz('left',.9,140);buzz('right',.9,140);g.combo=1;g.comboT=0;if(g.life<=0){g.life=0;drawHud();finish(false)}}
function freeSlot(z){if(z.slot){z.slot.z0=null;z.slot=null}}
function kill(z,blast){z.dead=.001;freeSlot(z);if(z.type==='jefe')boom(z.neckW,3);if(blast){z.vy=rnd(2.5,4.5);A.copy(z.pos).sub(truck.position).setY(0).normalize();z.vx=A.x*3;z.vz=A.z*3}}
function damage(z,d,part,p,dir){if(z.dead)return;const head=part==='head';z.hp-=d*(head?z.type==='jefe'?2:2.6:part==='legs'?.7:1);z.hit=1;
 burst(p,z.type==='escupidor'?'#6fae2a':'#7a1010',head?9:5,2,.045);
 if(z.hp<=0){g.kills++;if(head){g.heads++;if(z.type!=='jefe'){z.noHead=true;burst(z.headW,'#7a1010',16,3,.07)}sfx('cabeza',p)}else sfx('carne',p);
  g.comboT=3;g.score+=z.t.pts*g.combo*(head?1.5:1);g.combo=Math.min(5,g.combo+1);kill(z,part==='blast');if(dir&&part!=='blast'){z.vx=dir.x*1.5;z.vz=dir.z*1.5}}
 else{sfx('carne',p);if(z.type==='jefe'){z.stag=(z.stag||0)+d*(head?2:1);if(z.stag>300){z.stag=0;freeSlot(z);z.back=1.3;moan(z.headW,.5)}}else if(!z.slot&&dir){z.pos.x+=dir.x*.12;z.pos.z+=dir.z*.12}}}
// distancia mínima entre un rayo (o,d) y el segmento a-b; devuelve la t del rayo si pasa a menos de r
function raySeg(o,d,a,b,r){B.copy(b).sub(a);D.copy(o).sub(a);const bb=B.dot(B)||1e-6,bd=B.dot(d),dd=D.dot(d),db=D.dot(B),den=bb-bd*bd;let u=den>1e-6?clamp((db-dd*bd)/den,0,1):0;const t=B.x*u*d.x+B.y*u*d.y+B.z*u*d.z-dd;if(t<0)return-1;const x=o.x+d.x*t-a.x-B.x*u,y=o.y+d.y*t-a.y-B.y*u,z=o.z+d.z*t-a.z-B.z*u;return x*x+y*y+z*z<r*r?t:-1}
const foot=new V3();
function cast(o,d,max=60){let best=null,bt=max;for(const z of horde.list){if(z.dead||z.rise>.6)continue;const far=o.distanceTo(z.pos)*.004;let t=z.noHead?-1:raySeg(o,d,z.headW,z.headW,.16*z.k+far);if(t>=0&&t<bt){bt=t;best={z,part:'head',t}}
  t=raySeg(o,d,z.hipW,z.neckW,.25*z.k+far);if(t>=0&&t<bt-.05){bt=t;best={z,part:'body',t}}foot.copy(z.pos).y+=.1;t=raySeg(o,d,foot,z.hipW,.2*z.k+far);if(t>=0&&t<bt-.05){bt=t;best={z,part:'legs',t}}}
 for(const c of crates){const t=raySeg(o,d,c.m.position,c.m.position,.55);if(t>=0&&t<bt){bt=t;best={c,t}}}
 for(const c of shotsFx)if(c.spit){c.m.getWorldPosition(E);const t=raySeg(o,d,E,E,.3);if(t>=0&&t<bt){bt=t;best={spit:c,t}}}
 if(!best&&d.y<-.001){const t=-o.y/d.y;if(t<bt)best={ground:true,t}}return best}
function hitAny(h,o,d,dmg){const p=o.clone().addScaledVector(d,h?h.t:50);if(!h)return false;
 if(h.z)damage(h.z,dmg,h.part,p,d);else if(h.c)openCrate(h.c);else if(h.spit){h.spit.t=99;burst(p,'#9dff4a',10,2)}else{burst(p,'#8a7f70',3,1.4,.04,.4);return false}return true}
function openCrate(c){if(c.used)return;c.used=true;burst(c.m.position,c.med?'#ff5a4a':GOLD,16,3,.07);sfx('caja');if(c.med){g.life=Math.min(100,g.life+30);banner('+30 de vida')}else{for(const w of ORDER)if(reserve[w]!==Infinity)reserve[w]+=Math.ceil(GUNS[w].res*.5);banner('Munición','para todas tus armas')}}
function blast(p,r,dmg){boom(p,r);let any=false;for(const z of[...horde.list]){if(z.dead)continue;const q=z.neckW.distanceTo(p);if(q<r+z.k*.4){damage(z,dmg*(1-.6*clamp(q/r,0,1)),'blast',z.neckW.clone());any=true}}for(const c of[...crates])if(c.m.position.distanceTo(p)<r)openCrate(c);return any}
// ---------- disparo ----------
const O=new V3(),R=new V3(),WQ=new T.Quaternion();
function aimOf(h){h.g.updateWorldMatrix(true,false);O.copy(h.muz).applyMatrix4(h.g.matrixWorld);h.g.getWorldQuaternion(WQ);R.set(0,0,-1).applyQuaternion(WQ)}
function reload(h){const G=h.G;if(G.melee||h.rel>0||h.mags[h.w]>=G.mag||!(reserve[h.w]>0))return;h.rel=G.rel;sfx('recarga')}
function fire(h){const G=h.G;if(h.cd>0||h.rel>0)return;
 if(G.melee){if(!inXR()){h.cd=G.cd;h.swing=1;sfx('machete');camera.getWorldPosition(O);R.copy(aim.d);let n=0;for(const z of horde.list){if(z.dead)continue;A.copy(z.neckW).sub(O);const l=A.length();if(l<2.4+z.k*.3&&A.divideScalar(l).dot(R)>.75&&n++<2)damage(z,G.dmg,Math.random()<.4?'head':'body',z.neckW.clone(),R)}}return}
 if(h.mags[h.w]<=0){if(!h.dry)sfx('vacio');h.dry=true;reload(h);return}
 h.mags[h.w]--;h.cd=G.cd;h.kick=1;h.flash.visible=true;h.flash.rotation.set(rnd(6),rnd(6),0);h.flash.scale.setScalar(G.pel>1?1.8:rnd(.8,1.2));h.ft=.045;world.hemi.intensity=world.hi*1.5;sfx(h.w);buzz(h.side,G.vib,G.pel>1||G.nade?110:40);aimOf(h);g.shots++;
 if(G.nade){const m=new T.Mesh(new T.IcosahedronGeometry(.07,1),new T.MeshBasicMaterial({color:'#ffb52a'}));m.position.copy(O);scene.add(m);shotsFx.push({m,v:R.clone().multiplyScalar(24).setY(R.y*24+1.5),t:0,nade:true});return}
 const o=O.clone(),d0=R.clone();let any=false;for(let i=0;i<G.pel;i++){const d=d0.clone();d.x+=rnd(-G.sp,G.sp);d.y+=rnd(-G.sp,G.sp);d.z+=rnd(-G.sp,G.sp);d.normalize();const k=cast(o,d);any=hitAny(k,o,d,G.dmg)||any;if(i<4)tracer(o,d,k?k.t:50)}if(any)g.hits++;if(h.mags[h.w]===0&&reserve[h.w]>0)h.auto=.25}
function cycle(h,k){const l=have(g.mode==='menu'?save.max:g.n);h.set(l[(l.indexOf(h.w)+k+l.length)%l.length]);sfx('clic');buzz(h.side,.3,30)}
function blade(h,dt){ // machete de verdad: cuenta la velocidad de la punta
 h.g.updateWorldMatrix(true,false);const tip=E.copy(h.muz).applyMatrix4(h.g.matrixWorld).clone(),loc=truck.worldToLocal(tip.clone()),v=loc.distanceTo(h.prev)/Math.max(dt,.004);h.prev.copy(loc);h.speed=lerp(h.speed,Math.min(v,20),.5);
 if(h.speed>5&&!h.woosh){h.woosh=true;sfx('machete')}if(h.speed<2)h.woosh=false;if(h.speed<1.6||h.cd>0)return;const o=O.setFromMatrixPosition(h.g.matrixWorld).clone(),d=tip.clone().sub(o),len=d.length();d.divideScalar(len);
 for(const z of horde.list){if(z.dead||z.mel>0)continue;let part='head',t=raySeg(o,d,z.headW,z.headW,.24*z.k);if(t<0||t>len+.1){part='body';t=raySeg(o,d,z.hipW,z.neckW,.34*z.k)}if(t>=0&&t<len+.12){z.mel=.35;buzz(h.side,.8,70);damage(z,GUNS.machete.dmg,part,o.clone().addScaledVector(d,t),d)}}}
// ---------- entrada: mandos ----------
const src={};function buzz(side,v,ms){const p=src[side]?.gamepad;if(!p)return;try{const a=p.hapticActuators?.[0];if(a?.pulse)a.pulse(v,ms);else p.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:v,weakMagnitude:v})}catch{}}
for(let i=0;i<2;i++){const c=renderer.xr.getController(i);rig.add(c);let h=null;
 c.addEventListener('connected',e=>{const s=e.data.handedness==='left'?'left':'right';h=hands[s];src[s]=e.data;h.btn=[];c.add(h.g);h.g.position.set(0,0,0);h.g.rotation.set(0,0,0);h.on=true});
 c.addEventListener('disconnected',()=>{if(h){h.on=false;h.trig=false;src[h.side]=null;c.remove(h.g)}h=null});
 c.addEventListener('selectstart',()=>{if(!h)return;h.trig=h.edge=true;h.dry=false});c.addEventListener('selectend',()=>{if(h)h.trig=false})}
function pads(h){const p=src[h.side]?.gamepad;if(!p)return;const b=h.btn,dn=i=>{const v=!!p.buttons[i]?.pressed,e=v&&!b[i];b[i]=v;return e};
 const sq=dn(1),st=dn(3)||dn(2),a=dn(4),y=dn(5),ax=Math.abs(p.axes[2]||0)>Math.abs(p.axes[0]||0)?p.axes[2]:p.axes[0]||0,fl=Math.abs(ax)>.7,fe=fl&&!h.fl;h.fl=fl;
 if(g.mode==='play'){if(sq)reload(h);if(a||(fe&&ax>0))cycle(h,1);if(y||(fe&&ax<0))cycle(h,-1);if(st)pause()}else if(st&&g.mode==='pausa')resume()}
// ---------- entrada: ratón ----------
const mouse={x:0,y:0,down:false},aim={o:new V3(),d:new V3(0,0,-1)},ray=new T.Raycaster(),cv=renderer.domElement,desk=()=>$('ini').hidden&&!inXR();
const mv=e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2};cv.addEventListener('pointermove',mv);cv.addEventListener('pointerdown',e=>{mv(e);if(!desk())return;mouse.down=true;hands.right.edge=true;hands.right.dry=false});addEventListener('pointerup',()=>mouse.down=false);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>desk()&&g.mode==='play'&&cycle(hands.right,e.deltaY>0?1:-1),{passive:true});
addEventListener('keydown',e=>{if(!desk())return;const h=hands.right;if(e.code==='KeyR')reload(h);else if(e.code==='Escape'||e.code==='KeyP')g.mode==='play'?pause():g.mode==='pausa'&&resume();else if(/^Digit[1-5]$/.test(e.code)&&g.mode==='play'){const w=ORDER[e.code[5]-1];if(GUNS[w].lvl<=g.n&&w!==h.w){h.set(w);sfx('clic')}}});
function deskView(dt){const inGame=g.mode==='play';const dz=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.12);yaw=inGame?yaw-dz(mouse.x)*Math.abs(dz(mouse.x))*3.4*dt:lerp(yaw,0,1-Math.exp(-dt*6));camera.position.set(0,1.62,.1);camera.rotation.set(inGame?mouse.y*.35-.06:0,yaw,0,'YXZ');camera.updateMatrixWorld(true);
 ray.setFromCamera(mouse,camera);aim.o.copy(ray.ray.origin);aim.d.copy(ray.ray.direction);const h=hands.right;if(h.g.parent!==camera)camera.add(h.g);h.on=true;hands.left.on=false;hands.left.g.removeFromParent();h.swing=Math.max(0,(h.swing||0)-dt*4);
 h.g.position.set(.2-(h.swing||0)*.25,-.19,-.42);const k=cast(aim.o,aim.d);camera.worldToLocal(A.copy(aim.o).addScaledVector(aim.d,k?Math.max(k.t,2):40));B.copy(A).sub(h.g.position);h.g.rotation.set(Math.atan2(B.y-h.muz.y,Math.hypot(B.x,B.z))-(h.swing||0)*1.2+(h.G.melee?.7:0),Math.atan2(-B.x,-B.z),0,'YXZ');h.g.visible=g.mode==='play'}
let yaw=0;
// ---------- menú apuntando ----------
const mray=new T.Raycaster();function point(h){if(inXR()){aimOf(h);mray.set(O,R)}else mray.set(aim.o,aim.d);const k=mray.intersectObject(menu,false)[0];h.md=k?k.distance:4;if(!k)return-1;const X=k.uv.x*1200,Y=(1-k.uv.y)*800;return btns.findIndex(b=>b.fn&&X>b.X&&X<b.X+b.W&&Y>b.Y&&Y<b.Y+b.H)}
// ---------- zombies ----------
function spawnOne(){const n=g.n,r=Math.random();let type='normal';if(n>=4&&r<.07+n*.006)type='bruto';else if(n>=3&&r<.17)type='escupidor';else if(n>=2&&r<.27+n*.02)type='corredor';
 const back=type==='corredor'&&Math.random()<.4,side=Math.random()<.5?-1:1,s=back?g.s-20:g.s+rnd(26,46),off=side*(back?rnd(1.5,5):rnd(2.5,12)),z=horde.spawn(type,px(s)+off,-s,1+(n-1)*.04,!back&&Math.random()<((n-1)%5===2?.8:.3));if(z){z.sp*=1+(n-1)*.025;z.pos.y=height(off,s);if(back)z.say=.1}}
function ai(z,dt){z.mel=Math.max(0,z.mel-dt);
 if(z.dead){z.dead+=dt;const f=Math.exp(-dt*2.5);z.vx*=f;z.vz*=f;z.pos.x+=z.vx*dt;z.pos.z+=z.vz*dt;const gy=height(z.pos.x-px(-z.pos.z),-z.pos.z);if(z.vy||z.pos.y>gy){z.vy-=11*dt;z.pos.y+=z.vy*dt;if(z.pos.y<=gy){z.pos.y=gy;z.vy=0}}return z.dead<4}
 if((z.say-=dt)<0){z.say=rnd(3,8);moan(z.headW,z.type==='jefe'?.5:z.type==='bruto'?.7:z.type==='corredor'?1.35:1)}
 if(z.rise>0){z.yaw=Math.atan2(z.pos.x-truck.position.x,z.pos.z-truck.position.z);return true}
 const L=truck.worldToLocal(A.copy(z.pos)).clone(),boss=z.type==='jefe';
 if(z.slot){const q=z.slot,far=(z.k-1)*.45;B.set(q.x+Math.sign(q.x)*(q===bossSlot||Math.abs(q.x)<1?0:far),0,q.z+(q.z>2&&q!==bossSlot?far:0));L.lerp(B,1-Math.exp(-dt*9));z.pos.copy(truck.localToWorld(L));z.yaw=Math.atan2(z.pos.x-truck.position.x,z.pos.z-truck.position.z);z.atk+=dt;if(z.atk>1.5){z.atk=0;hurt(z.t.dmg)}return true}
 // hacia dónde va: a un hueco libre junto a la caja, adelantándose a la camioneta
 let tx,tz,sp=z.sp;
 if(boss){tx=0;tz=3.1;if(z.back>0){z.back-=dt;sp=.4}else if(L.z>8)sp=5.5;if(!bossSlot.z0&&L.z<3.8&&!(z.back>0)){z.slot=bossSlot;bossSlot.z0=z;z.atk=.2;return true}}
 else{const sd=L.x>=0?1:-1;tx=sd*1.55;tz=clamp(L.z,-.8,1.1);if(L.z>2.6&&Math.abs(L.x)<1.5)tx=L.x>=0?.5:-.5,tz=2.05;
  let q=null,qd=1.25;for(const s of slots){if(s.z0)continue;const d=Math.hypot(s.x-L.x,s.z-L.z);if(d<qd){qd=d;q=s}}if(q){z.slot=q;q.z0=z;z.atk=0;return true}
  if(Math.abs(L.x)<1.7&&L.z<-1.2&&L.z>-9)tx=sd*2.1,tz=L.z+1.2}
 const dist=Math.hypot(tx-L.x,tz-L.z);if(!boss&&L.z<0)tz-=Math.min(dist/(sp+g.v)*g.v*.9,-L.z);
 B.set(tx,0,tz);truck.localToWorld(B);let dx=B.x-z.pos.x,dz=B.z-z.pos.z,l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
 if(z.type==='escupidor'&&dist<20&&L.z<6&&(z.spit-=dt)<0){z.spit=rnd(4,6.5);sfx('escupe',z.headW);const m=new T.Mesh(new T.IcosahedronGeometry(.13,1),new T.MeshBasicMaterial({color:'#a6ff4a'}));truck.worldToLocal(m.position.copy(z.headW));truck.add(m);camera.getWorldPosition(E);truck.worldToLocal(E);shotsFx.push({m,v:E.sub(m.position).normalize().multiplyScalar(6),t:0,spit:true})}
 z.pos.x+=dx*sp*dt;z.pos.z+=dz*sp*dt;z.pos.y=height(z.pos.x-px(-z.pos.z),-z.pos.z);
 for(const o of horde.list)if(o!==z&&!o.dead&&!o.slot){const ex=z.pos.x-o.pos.x,ez=z.pos.z-o.pos.z,q=ex*ex+ez*ez;if(q<.5&&q>1e-4){z.pos.x+=ex*dt*1.5;z.pos.z+=ez*dt*1.5}}
 z.yaw=Math.atan2(-dx,-dz);return boss||L.z<24}
// ---------- bucle ----------
let last=0,beat=0,bar=0,xrWait=0;const fw=new V3();
function step(dt){
 // fundidos
 fade+=clamp(fadeTo-fade,-dt*3.5,dt*3.5);if(fade>=1&&fadeFn){const f=fadeFn;fadeFn=null;fadeTo=0;f()}
 const u=veil.material.uniforms;u.k.value=fade;u.r.value=Math.max(0,u.r.value-dt*1.6);if(g.mode==='play'&&g.life<30)u.r.value=Math.max(u.r.value,.35+.2*Math.sin(g.t*6));veil.visible=u.k.value>.002||u.r.value>.002;
 if(xrWait>0&&--xrWait===0)recenter(true);
 const play=g.mode==='play',run=play||g.mode==='fin';
 if(play){g.t+=dt;g.v=lerp(g.v,SPEED,1-Math.exp(-dt*1.2));engine(.16)}else if(g.mode==='fin')g.v=lerp(g.v,0,1-Math.exp(-dt*2.5));
 if(run){g.s=Math.min(g.s+g.v*dt,g.len+3);wheels.forEach(w=>w.rotation.x-=g.v*dt/.42);placeTruck();world.update(g.s)}
 if(!inXR()&&desk())deskView(dt);
 if(play){
  if((g.next-=dt)<0&&g.s<g.len-18){const alive=horde.list.reduce((a,z)=>a+!z.dead,0);g.next=Math.max(.85,2.15-.16*g.n)*rnd(.6,1.3)*(1+.45*Math.sin(g.t*.35));if(alive<Math.min(15,6+g.n*1.1))spawnOne()}
  if(g.n%5===0&&!g.boss&&g.s>g.len*.5){g.boss=true;const s=g.s-24;horde.spawn('jefe',px(s),-s,g.n===5?1:1.7);banner('¡Detrás de ti!','Viene el gigante');sfx('derrota')}
  if((g.box-=dt)<0&&g.s<g.len-40){g.box=rnd(12,17);const med=g.life<70&&Math.random()<.65||g.n===1,s=g.s+38,o=pick([-1,1])*rnd(4,5.5),m=new T.Mesh(med?medGeo:ammoGeo,new T.MeshBasicMaterial({vertexColors:true,fog:false}));m.position.set(px(s)+o,1.5,-s);scene.add(m);crates.push({m,med,s})}
  if((g.comboT-=dt)<0)g.combo=1;
  if(g.s>=g.len)finish(true);
  if((beat-=dt)<0){beat=60/(92+g.n*3)/1;bar++;sfx('bombo');if(bar%4===0)sfx('bajo')}
 }
 if(run){horde.list=horde.list.filter(z=>{const ok=ai(z,g.mode==='fin'&&!z.dead?dt*.25:dt);if(!ok)freeSlot(z);return ok});horde.pose(dt)}
 if(run){for(let i=crates.length;i--;){const c=crates[i];c.m.rotation.y+=dt*1.5;c.m.position.y=1.5+Math.sin(g.t*3)*.12;if(c.used||c.s<g.s-10){scene.remove(c.m);crates.splice(i,1)}}
  for(let i=shotsFx.length;i--;){const c=shotsFx[i];c.t+=dt;if(c.nade)c.v.y-=9*dt;const o=c.m.position.clone();c.m.position.addScaledVector(c.v,dt);let end=c.t>5;
   if(c.nade&&!end){const st=c.m.position.clone().sub(o),l=st.length()||1e-5,k=cast(o,st.divideScalar(l),l+.1);if(k||c.m.position.y<.05){if(blast(c.m.position.clone().setY(Math.max(.3,c.m.position.y)),4.5,GUNS.lanzagranadas.dmg))g.hits++;end=true}}
   if(c.spit&&!end){camera.getWorldPosition(E);truck.worldToLocal(E);if(c.m.position.distanceTo(E)<.32){hurt(8);end=true}}if(end){c.m.removeFromParent();c.m.geometry.dispose();shotsFx.splice(i,1)}}}
 // manos
 const mm=menu.visible;let hv=-1;
 for(const h of Object.values(hands)){if(!h.on)continue;if(inXR())pads(h);const G=h.G;h.cd=Math.max(0,h.cd-dt);
  if(h.auto>0&&(h.auto-=dt)<=0)reload(h);
  if(h.rel>0&&play&&(h.rel-=dt)<=0){const k=Math.min(G.mag-h.mags[h.w],reserve[h.w]);h.mags[h.w]+=k;reserve[h.w]-=k;h.rel=0;sfx('clic');buzz(h.side,.4,40)}
  if(mm){const b=point(h);if(b>=0)hv=b;if(h.edge&&b>=0){h.edge=false;btns[b].fn?.();buzz(h.side,.4,40);break}}else if(play&&!fadeFn){if(G.melee&&inXR())blade(h,dt);if(h.edge||(G.auto&&(inXR()?h.trig:mouse.down)))fire(h)}h.edge=false;
  h.kick=Math.max(0,h.kick-dt*9);h.mesh.position.z=h.kick*.05;h.mesh.rotation.x=h.kick*.18+(h.rel>0?-.7*Math.sin(Math.PI*clamp(h.rel/(G.rel||1),0,1)):0);if(h.ft>0&&(h.ft-=dt)<=0)h.flash.visible=false;
  const las=inXR()&&(mm||!G.melee);h.laser.visible=h.dot.visible=las;if(las){aimOf(h);const k=mm?null:cast(O.clone(),R.clone()),l=mm?h.md:k?k.t:30;h.laser.scale.z=l;h.dot.position.copy(h.muz).z-=l;h.dot.scale.setScalar(clamp(l*.35,.7,5));h.dot.visible=mm||!!k&&!k.ground}
  h.draw(reserve[h.w]??G.res)}
 if(mm&&menu.visible&&hv!==hover){hover=hv;paint();if(hv>=0)sfx('clic')}
 cv.style.cursor=mm&&hv>=0?'pointer':'crosshair';
 if(g.mode==='fin'&&!mm&&(g.wait-=dt)<0)show(vEnd(g.win));
 if(hud.visible)drawHud();if(banT>0){banT-=dt;ban.material.opacity=clamp(banT*1.5,0,1);if(banT<=0)ban.visible=false}ban.visible=banT>0&&!mm;
 // efectos
 world.hemi.intensity=lerp(world.hemi.intensity,world.hi,1-Math.exp(-dt*18));
 for(let i=ps.length;i--;){const p=ps[i];p.t-=dt;if(p.t<=0){ps.splice(i,1);continue}p.v.y-=9*dt;p.p.addScaledVector(p.v,dt);if(p.p.y<.03){p.p.y=.03;p.v.set(0,0,0)}}
 ps.forEach((p,i)=>{bits.setMatrixAt(i,M4.compose(p.p,Q,S3.setScalar(p.z*Math.min(1,p.t*4))));bits.setColorAt(i,p.c)});bits.count=ps.length;bits.instanceMatrix.needsUpdate=true;bits.instanceColor.needsUpdate=true;
 for(let i=booms.length;i--;){const b=booms[i];b.t+=dt*2.6;b.m.scale.setScalar(b.r*(.2+.8*Math.sqrt(Math.min(1,b.t))));b.m.material.opacity=.8*(1-b.t);if(b.t>=1){scene.remove(b.m);b.m.material.dispose();booms.splice(i,1)}}
 for(const t of tracers)if(t.visible&&(t.life-=dt)<0)t.visible=false;
 camera.getWorldPosition(E);camera.getWorldDirection(fw);listener(E,fw);
}
const medGeo=build([[box(.6,.6,.6),'#f4f4f0'],...[[0,0,.31,0],[0,0,-.31,0],[.31,0,0,H],[-.31,0,0,H]].flatMap(([x,y,z,r])=>[[box(.4,.13,.02),'#d8261a',x,y,z,0,r],[box(.13,.4,.02),'#d8261a',x,y,z,0,r]])]);
const ammoGeo=build([[box(.75,.45,.5),'#5f7a3a'],[box(.78,.1,.53),'#ffbe5c',0,.1],...[-.2,0,.2].flatMap(x=>[.27,-.27].map(z=>[cyl(.045,.045,.22,8),'#ffd98a',x,-.06,z]))]);
renderer.setAnimationLoop(t=>{const dt=Math.min(.05,(t-last)/1000||.011);last=t;if(!window.__hold)step(dt);renderer.render(scene,camera)});
// ---------- arranque ----------
world.load((save.max-1)%5,170);placeTruck();show(vMain);
const vr=$('vr'),av=$('av');menu.visible=false;
async function check(){let ok=false,why='';if(!navigator.xr)why=isSecureContext?'Este navegador no admite realidad virtual. Abre esta misma dirección en el navegador de las Pico 4, o juega aquí con el ratón.':'La realidad virtual necesita una dirección que empiece por https.';else try{ok=await navigator.xr.isSessionSupported('immersive-vr');if(!ok)why='No hay gafas conectadas a este navegador. Abre esta misma dirección en las Pico 4, o juega aquí con el ratón.'}catch{why='La página está dentro de un marco que bloquea la realidad virtual. Ábrela en su propia dirección.'}vr.disabled=!ok;vr.textContent=ok?'Entrar en VR':'VR no disponible aquí';av.textContent=why}
check();navigator.xr?.addEventListener?.('devicechange',check);
vr.onclick=async()=>{initAudio();vr.disabled=true;try{const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});
  let ref='local-floor';try{await s.requestReferenceSpace(ref)}catch{ref='local'}renderer.xr.setReferenceSpaceType(ref);
  s.addEventListener('visibilitychange',()=>{if(s.visibilityState!=='visible')pause()});s.addEventListener('end',()=>{pause();rig.position.set(0,BED,0);rig.rotation.y=0;$('ini').hidden=false;menu.visible=false;hands.right.g.removeFromParent();hands.left.g.removeFromParent();hands.right.on=hands.left.on=false;check();vr.textContent='Entrar en VR'});
  await renderer.xr.setSession(s);for(const h of Object.values(hands)){h.g.visible=true}$('ini').hidden=true;xrWait=12;if(g.mode==='pausa')show(vPause);else if(g.mode==='menu')show(vMain);else menu.visible=true}catch(e){av.textContent='No se ha podido entrar en VR: '+e.message;vr.disabled=false}};
$('pc').onclick=()=>{initAudio();$('ini').hidden=true;hands.right.edge=false;if(g.mode==='pausa')show(vPause);else if(g.mode==='menu')show(vMain);else menu.visible=true};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!inXR())pause()});
if(new URLSearchParams(location.search).has('test'))window.__g={g,horde,hands,step,start,camera,scene,renderer,world,save,fire,truck,rig,mouse,reserve,slots,crates,btns:()=>btns,menu,render:()=>renderer.render(scene,camera)};
