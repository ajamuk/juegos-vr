import * as T from 'three';
import {P,join,box,cyl,perfil,mat,canvasTex,clamp,lerp,rnd,pick,loadTex,TX} from './util.js';
import {World,BIOMES,px,slope,height,hueco,tope,bultos} from './world.js';
import {Horde,TYPES,BODIES,loadBodies} from './zombies.js';
import {GUNS,ORDER,Hand,initGuns} from './guns.js';
import {cargaMano} from './mano.js';
import {coloca,dosManos,gestos,largo} from './manos.js';
import {initAudio,cargaAudio,sfx,habla,disparo,golpes,recarga,seco,escucha,lugar,volumen,cuentaVoces,grifo,tema,traeMusica,queSuena} from './audio.js';
const $=i=>document.getElementById(i),V3=T.Vector3,NIV=13,SPEED=2.7,BED=.82,H=Math.PI/2,VIDAS=3;
// ---------- progreso guardado ----------
let save={max:1,best:{},seen:[],q:0,ang:0};try{const j=JSON.parse(localStorage.getItem('carreteraZ'));if(j&&j.max)save={max:clamp(j.max|0,1,NIV),best:j.best||{},seen:Array.isArray(j.seen)?j.seen:[],q:clamp(j.q|0,0,2),ang:clamp(j.ang|0,-40,40),angM:clamp(j.angM|0,-40,40),vol:clamp(+(j.vol??1)||0,0,1),mus:clamp(+(j.mus??.8)||0,0,1)}}catch{}
volumen(save.vol??1,save.mus??.8);const store=()=>{try{localStorage.setItem('carreteraZ',JSON.stringify(save))}catch{}};
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.xr.enabled=true;renderer.xr.setFoveation(1);renderer.xr.setFramebufferScaleFactor([1,.85,.75][save.q]);document.body.prepend(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.05,220);
addEventListener('resize',()=>{if(renderer.xr.isPresenting)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
// ---------- carga ----------
let hechos=0;const TOTAL=3+BODIES.length*3+BIOMES.length,tick=()=>{hechos++;$('bar').style.width=Math.min(100,hechos/TOTAL*100)+'%'};
const world=new World(scene,renderer);
try{await Promise.all([cargaAudio().then(tick),loadTex().then(tick),loadBodies(tick),cargaMano().then(()=>{initGuns();tick()}),...BIOMES.map((b,i)=>world.preload(i).then(tick))])}catch(e){$('av').textContent='No se ha podido cargar el juego. Recarga la página. ('+e.message+')';$('vr').textContent='Sin cargar';throw e}
const horde=new Horde(scene);
// ---------- camioneta ----------
const truck=new T.Group();scene.add(truck);
{const pin={c:'#566169',t:TX.chapa,s:3,m:.3,r:.5},neg={c:'#141517',r:.9},cro={c:'#9a9ea2',m:.9,r:.25},vid={c:'#0a0e11',m:.1,r:.1},Bx=(w,h,d,x,y,z,o)=>P(box(w,h,d),{x,y,z,...o});
const cab=perfil([[1.4,.62],[2.9,.62],[2.9,1.2],[2.55,1.78],[1.62,1.8],[1.4,1.25]],1.86,.06,2),morro=perfil([[2.8,.62],[3.0,.62],[3.05,.9],[3.9,.9],[3.95,.62],[4.12,.62],[4.12,1.02],[3.95,1.17],[2.8,1.24]],1.9,.05,2);
truck.add(new T.Mesh(join([Bx(1.92,.07,2.95,0,.785,.05,{c:'#4a4c4e',t:TX.chapa,s:1.6,m:.4,r:.55}),...[-.8,-.6,-.4,-.2,0,.2,.4,.6,.8].map(x=>Bx(.07,.025,2.9,x,.825,.05,{c:'#54575a',t:TX.chapa,s:1.6,m:.4,r:.5})),
 ...[-1,1].flatMap(k=>[P(perfil([[-1.5,.62],[-1.18,.62],[-1.05,.95],[-.35,.95],[-.22,.62],[1.42,.62],[1.42,1.2],[-1.5,1.2]],.09,.015),{...pin,x:k*.97}),Bx(.13,.05,3,k*.97,1.215,.03,neg),P(cyl(.022,.022,2.9,10),{x:k*.97,y:1.32,z:.03,rx:H,...cro}),...[-1.2,0,1.3].map(z=>P(cyl(.016,.016,.11,8),{x:k*.97,y:1.27,z,...cro})),Bx(.3,.15,1.05,k*.8,.86,.68,{c:'#2c2e30',t:TX.chapa,s:1.6})]),
 Bx(2,.56,.08,0,.93,1.5,pin),Bx(2,.05,.12,0,1.215,1.5,neg),Bx(.24,.07,.05,0,1.08,1.55,neg),Bx(.5,.13,.02,0,.76,1.55,{c:'#cfcab4',r:.5}),Bx(1.9,.13,.16,0,.56,1.62,cro),
 P(cab,pin),Bx(1.42,.36,.03,0,1.5,-1.44,{...vid,rx:-.38}),Bx(1.5,.03,.05,0,1.7,-1.54,neg),P(perfil([[1.72,1.27],[2.66,1.27],[2.46,1.7],[1.78,1.7]],1.9,.004),vid),Bx(1.6,.62,.03,0,1.5,-2.75,{...vid,rx:-.53}),P(morro,pin),...[-.8,.8].map(x=>Bx(.02,.02,1.1,x,1.2,-3.4,neg)),
 Bx(1.4,.24,.05,0,.92,-4.13,neg),...[-.4,-.15,.1,.35].map(x=>Bx(.02,.22,.06,x,.92,-4.14,cro)),Bx(2,.18,.18,0,.58,-4.2,cro),P(cyl(.035,.035,1.7,10),{y:.95,z:-4.3,rz:H,...neg}),...[-.6,.6].map(x=>P(cyl(.035,.035,.5,10),{x,y:.76,z:-4.3,...neg})),...[-.76,.76].map(x=>P(cyl(.12,.12,.05,16),{x,y:.94,z:-4.13,rx:H,c:'#fff0c8',k:6})),...[-.9,.9].map(x=>Bx(.12,.24,.03,x,1.0,1.545,{c:'#c01408',k:1.6})),
 Bx(1.5,.05,.06,0,1.86,-1.72,neg),...[-.6,-.2,.2,.6].map(x=>P(cyl(.085,.085,.1,14),{x,y:1.95,z:-1.76,rx:H,...neg})),...[-.6,-.2,.2,.6].map(x=>P(cyl(.07,.07,.02,14),{x,y:1.95,z:-1.82,rx:H,c:'#fff0c8',k:6})),P(perfil([[1.36,.8],[1.4,1.86],[1.46,1.86],[1.46,.8]],.05,.01),{x:-.82,...neg}),P(perfil([[1.36,.8],[1.4,1.86],[1.46,1.86],[1.46,.8]],.05,.01),{x:.82,...neg}),
 ...[-1.06,1.06].map(x=>Bx(.16,.2,.09,x,1.42,-2.55,neg)),Bx(1.1,.18,5.2,0,.52,-1.3,neg),...[[-.97,-3.42],[.97,-3.42]].map(([x,z])=>Bx(.06,.1,1.06,x,.97,z,neg)),
 // lo que va en la caja: munición, bidón, rueda de repuesto
 Bx(.46,.24,.26,.66,.97,-1.18,{c:'#46502f',t:TX.chapa,s:1.2,r:.6}),Bx(.48,.05,.28,.66,1.1,-1.18,{c:'#3a4428',r:.6}),Bx(.4,.18,.24,.68,1.21,-1.17,{c:'#514a35',t:TX.chapa,s:1}),Bx(.18,.44,.34,-.76,1.05,-1.12,{c:'#6a1f17',t:TX.chapa,s:1.4,r:.5}),Bx(.05,.04,.2,-.76,1.29,-1.12,neg),P(new T.TorusGeometry(.25,.1,10,22),{x:-.3,y:.95,z:-1.12,rx:H,...neg,liso:1})]),mat('Standard')));}
const wheels=[];{const wm=mat('Standard'),wg=join([P(cyl(.42,.42,.27,22),{rz:H,c:'#0d0d0e',r:.95}),...Array.from({length:22},(_,i)=>P(box(.28,.03,.06),{y:Math.cos(i/22*6.283)*.42,z:Math.sin(i/22*6.283)*.42,rx:i/22*6.283,c:'#0d0d0e',r:.95})),P(cyl(.24,.24,.28,14),{rz:H,c:'#7d8083',m:.8,r:.35}),P(cyl(.07,.07,.3,8),{rz:H,c:'#33363a',m:.6})]);
for(const[x,z]of[[-.94,.7],[.94,.7],[-.94,-3.42],[.94,-3.42]]){const w=new T.Mesh(wg,wm);w.position.set(x,.42,z);truck.add(w);wheels.push(w)}}
const lamp=new T.SpotLight('#ffe9bd',60,48,.55,.7,1.25);lamp.position.set(0,1.95,-1.9);lamp.target.position.set(0,.4,-16);truck.add(lamp,lamp.target);
const fogon=new T.PointLight('#ffb466',0,14,1.4);scene.add(fogon);
const rig=new T.Group();rig.position.y=BED;truck.add(rig);rig.add(camera);camera.position.set(0,1.62,.1);
// velo sobre la vista: salpicaduras de sangre por el lado del golpe, latido con poca vida y fundidos
const veil=new T.Mesh(new T.PlaneGeometry(3,3),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{r:{value:0},k:{value:0},low:{value:0},dir:{value:new T.Vector2(0,-1)},seed:{value:0},bil:{value:0}},vertexShader:'varying vec2 u;void main(){u=(uv*2.-1.)*2.3;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec2 u;uniform float r,k,low,seed,bil;uniform vec2 dir;vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
float sp(vec2 p,float th){vec2 c=floor(p);float m=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 g=c+vec2(i,j),o=h2(g+seed);float rad=(.12+.5*o.x*o.x)*smoothstep(th,th+.2,o.y);if(rad<.02)continue;vec2 q=p-g-o;q.y*=q.y>0.?.55:1.;m=max(m,smoothstep(rad,rad*.72,length(q)*(1.+.16*sin(atan(q.y,q.x)*3.+o.x*40.)+.09*sin(atan(q.y,q.x)*8.+o.y*60.))));}return m;}
void main(){float e=length(u),s=.5+.5*dot(u/max(e,.001),dir),z=r*smoothstep(.18,1.1,e)*mix(.25,1.25,s*s);float b=0.;if(r>.01)b=max(sp(u*3.2,1.-z*.95),sp(u*7.+3.,1.-z*.8))*min(1.,r*2.2);float v=smoothstep(.35,1.35,e)*max(low,r*.6);vec3 c=mix(vec3(.2,.004,.004),vec3(.16,.2,.01),bil);float a=max(v*.75,b*.9);gl_FragColor=vec4(mix(c*(.7+.5*b),vec3(0.),k),max(a,k));}`}));veil.position.z=-.5;veil.renderOrder=999;veil.frustumCulled=false;camera.add(veil);
// ---------- partículas ----------
const M4=new T.Matrix4(),Q=new T.Quaternion(),S3=new V3(),A=new V3(),B=new V3(),D=new V3(),E=new V3(),UP=new V3(0,1,0);
const gnd=(x,z)=>height(x-px(-z),-z);
// carteles hacia la cámara: 0 humo o neblina, 1 salpicón, 2 gota, 3 chispa. add=1 suma luz
const PN=420,ps=[],pg=new T.InstancedBufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));pg.setIndex([0,1,2,0,2,3]);
const pa=['ip:4','ic:4','ik:4'].map(s=>{const[n,k]=s.split(':'),a=new T.InstancedBufferAttribute(new Float32Array(PN*k),+k);a.setUsage(T.DynamicDrawUsage);pg.setAttribute(n,a);return a});
const pTex=canvasTex(512,128,x=>{let gr=x.createRadialGradient(64,64,0,64,64,62);for(const[o,a]of[[0,.75],[.4,.4],[1,0]])gr.addColorStop(o,`rgba(255,255,255,${a})`);x.fillStyle=gr;x.fillRect(0,0,128,128);x.globalCompositeOperation='destination-out';for(let i=0;i<14;i++){const a=rnd(6.28),r=rnd(18,52),X=64+Math.cos(a)*r,Y=64+Math.sin(a)*r,g=x.createRadialGradient(X,Y,0,X,Y,20);g.addColorStop(0,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}x.globalCompositeOperation='source-over';x.fillStyle='#fff';
 mancha(x,192,64,20,60,46);x.beginPath();x.ellipse(320,64,16,26,0,0,7);x.fill();x.beginPath();x.ellipse(448,64,7,56,0,0,7);x.fill()});
function mancha(x,X,Y,r,R,n){x.beginPath();for(let i=0;i<=24;i++){const a=i/24*6.283,q=r*rnd(.75,1.25);x.lineTo(X+Math.cos(a)*q,Y+Math.sin(a)*q)}x.fill();for(let i=0;i<n;i++){const a=rnd(6.283),d=r*.7+Math.pow(Math.random(),1.6)*(R-r*.8),s=rnd(1,5.5)*(1-d/R*.6)*r/20;x.beginPath();x.ellipse(X+Math.cos(a)*d,Y+Math.sin(a)*d,s*rnd(1,2.6),s,a,0,7);x.fill()}}
pTex.colorSpace=T.NoColorSpace;const bits=new T.Mesh(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:pTex}},blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:'attribute vec4 ip,ic,ik;varying vec2 u;varying vec4 c;varying float ad;void main(){u=vec2((position.x*.47+.5+ik.x)/4.,position.y*.47+.5);c=ic;ad=ik.y;vec4 m=viewMatrix*vec4(ip.xyz,1.);float s=sin(ik.z),k=cos(ik.z);vec2 p=vec2(position.x,position.y*ik.w)*ip.w;m.xy+=vec2(p.x*k-p.y*s,p.x*s+p.y*k);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform sampler2D t;varying vec2 u;varying vec4 c;varying float ad;void main(){float a=texture2D(t,u).a*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb*a,a*(1.-ad));\n#include <colorspace_fragment>\n}'}));bits.frustumCulled=false;pg.instanceCount=0;scene.add(bits);
const cc={};function part(p,o){if(ps.length>=PN)ps.shift();const c=cc[o.c]||(cc[o.c]=new T.Color(o.c)),f=rnd(.75,1.2);ps.push({x:p.x,y:p.y,z:p.z,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,r:c.r*f,vd:c.g*f,b:c.b*f,a:o.a??1,s:o.s,gr:o.gr||0,k:o.k||0,add:o.add||0,rot:o.rot??rnd(6.28),st:o.st||1,t:o.t,t0:o.t,g:o.g||0,dr:o.dr||0,mark:o.mark})}
const spread=(v,d)=>({vx:rnd(-v,v)+(d?d.x*v*1.4:0),vy:rnd(-v*.3,v)+(d?d.y*v:0),vz:rnd(-v,v)+(d?d.z*v*1.4:0)});
const VERDE='#33450a',ROJO='#3c0404';
function sangre(p,dir,n=8,col=ROJO){part(p,{c:col,s:.13,gr:1.1,t:.42,a:.8,k:0,dr:3,...spread(.5,dir)});part(p,{c:col,s:.1,gr:1.6,t:.24,k:1,a:.95});part(p,{c:col,s:.05,gr:.9,t:.5,k:1,a:.8,g:4,vy:.6});for(let i=0;i<n;i++)part(p,{c:col,s:rnd(.012,.034),t:1.4,k:2,g:9,st:rnd(1,1.7),mark:Math.random()<.35,...spread(2.1,dir)})}
const brota=(p,top)=>{for(let i=0;i<2;i++)part(p,{c:ROJO,s:rnd(.018,.042),t:1.4,k:2,g:9,mark:Math.random()<.3,vx:rnd(-.7,.7),vy:top?rnd(1.6,3.2):rnd(-.2,1),vz:rnd(-.7,.7)})};
function chispas(p,n=8,c='#ffcf7a'){for(let i=0;i<n;i++)part(p,{c,s:rnd(.012,.03),t:rnd(.12,.35),k:3,add:1,g:6,...spread(3.4)})}
const polvo=(p,c='#5c5248')=>{for(let i=0;i<3;i++)part(p,{c,s:.07,gr:.9,t:.5,a:.55,dr:2,...spread(.7)})};
// charcos y salpicones en el suelo
const DN=110,dg=new T.PlaneGeometry(1,1);dg.rotateX(-H);const decT=canvasTex(256,256,x=>{x.fillStyle='#fff';mancha(x,128,128,52,122,70)}),decals=new T.InstancedMesh(dg,new T.MeshLambertMaterial({map:decT,transparent:true,depthWrite:false,opacity:.88,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),DN);decals.frustumCulled=false;decals.count=0;decals.setColorAt(0,new T.Color());decals.renderOrder=1;scene.add(decals);let decI=0;const dq=new T.Quaternion();
function charco(x,z,s,col='#2c0303'){const o=x-px(-z),y=height(o,-z),n=S3.set(-(height(o+.4,-z)-height(o-.4,-z))/.8,1,(height(o,-z+.4)-height(o,-z-.4))/.8).normalize();Q.setFromUnitVectors(UP,n).multiply(dq.setFromAxisAngle(UP,rnd(6.28)));decals.setMatrixAt(decI,M4.compose(A.set(x,y+.022+decI*.00012,z),Q,S3.set(s,1,s*rnd(.7,1.1))));decals.setColorAt(decI,cc[col]||(cc[col]=new T.Color(col)));decI=(decI+1)%DN;decals.count=Math.max(decals.count,decI||DN);decals.instanceMatrix.needsUpdate=true;decals.instanceColor.needsUpdate=true}
const booms=[];
function boom(p,r){for(let i=0;i<12;i++)part(p,{c:pick(['#ffb040','#ff7a1e','#ffe39a']),s:r*.16,gr:r*.9,t:rnd(.18,.42),add:1,a:.9,dr:3,...spread(r*1.1)});for(let i=0;i<9;i++)part(p,{c:'#1d1a18',s:r*.18,gr:r*.42,t:rnd(.8,1.7),a:.55,dr:2,...spread(r*.55)});chispas(p,26);fogon.position.copy(p).y+=.6;fogon.intensity=160;charco(p.x,p.z,r*.8,'#050404');sfx('explosion',p)}
const trGeo=new T.BoxGeometry(.01,.01,1);trGeo.translate(0,0,-.5);const tracers=Array.from({length:14},()=>{const m=new T.Mesh(trGeo,new T.MeshBasicMaterial({color:'#ffd890',transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.visible=false;m.life=0;scene.add(m);return m});let trI=0;
function tracer(o,d,l){const m=tracers[trI++%14];m.position.copy(o);m.quaternion.setFromUnitVectors(S3.set(0,0,-1),d);m.scale.z=l;m.life=.04;m.visible=true}
// casquillos
const csN=24,cas=new T.InstancedMesh(new T.CylinderGeometry(.005,.005,.02,6),new T.MeshStandardMaterial({color:'#c79a45',metalness:.9,roughness:.3}),csN),casq=[];cas.frustumCulled=false;cas.count=0;scene.add(cas);
function casquillo(h){h.kickG.updateWorldMatrix(true,false);A.set(.02,.07,-.05).applyMatrix4(h.kickG.matrixWorld);B.set(h.side==='left'&&inXR()?-1.6:1.6,1.8,.4).multiplyScalar(rnd(.8,1.2)).applyQuaternion(h.g.getWorldQuaternion(Q));if(casq.length>=csN)casq.shift();casq.push({p:A.clone(),v:B.clone(),r:rnd(6),t:1.1})}
// ---------- paneles ----------
const F='"Arial Narrow",Impact,system-ui,sans-serif',INK='#f6ead8',RED='#c8321f',GOLD='#ffbe5c';
const mkPanel=(w,h,cw,ch,parent,x,y,z,rx=0)=>{const t=canvasTex(cw,ch),m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,fog:false,depthWrite:false,toneMapped:false}));m.position.set(x,y,z);m.rotation.x=rx;m.renderOrder=5;parent.add(m);m.tex=t;m.ctx=t.ctx;return m};
const hud=mkPanel(1.05,.2625,960,240,truck,0,1.8,-1.42,-.35),menu=mkPanel(2.7,1.8,1200,800,truck,0,BED+1.72,-2.7),ban=mkPanel(2.6,.5,1024,196,truck,0,BED+2.35,-4.2);ban.visible=false;ban.material.opacity=0;
let banT=0;function banner(t,sub=''){const x=ban.ctx;x.clearRect(0,0,1024,196);x.textAlign='center';x.lineWidth=12;x.strokeStyle='#120d14';x.font='900 92px '+F;x.strokeText(t,512,92);x.fillStyle=GOLD;x.fillText(t,512,92);x.font='700 44px '+F;x.strokeText(sub,512,162);x.fillStyle=INK;x.fillText(sub,512,162);ban.tex.needsUpdate=true;ban.visible=true;banT=3.2}
const nf=n=>Math.round(n).toLocaleString('es-ES',{useGrouping:'always'});
let hudKey='';
function corazon(x,X,Y,s,on){x.beginPath();x.moveTo(X,Y+s*.9);x.bezierCurveTo(X-s*1.5,Y-s*.1,X-s*.8,Y-s*1.1,X,Y-s*.35);x.bezierCurveTo(X+s*.8,Y-s*1.1,X+s*1.5,Y-s*.1,X,Y+s*.9);x.fillStyle=on?'#d3202a':'#3a2a2e';x.fill()}
const tono=l=>l<30?'#ff4a32':l<60?'#ffae3c':'#7fc256';
function drawHud(){const pr=clamp(g.s/g.len,0,1),k=[Math.ceil(g.life),g.lives,pr*200|0,g.score,g.combo].join();if(k===hudKey)return;hudKey=k;const x=hud.ctx;x.clearRect(0,0,960,240);x.fillStyle='rgba(12,11,13,.8)';x.fillRect(0,0,960,240);
 for(let i=0;i<VIDAS;i++)corazon(x,58+i*62,44,24,i<g.lives);x.fillStyle='#33282b';x.fillRect(30,78,430,34);x.fillStyle=tono(g.life);x.fillRect(30,78,430*clamp(g.life/100,0,1),34);x.textAlign='right';x.fillStyle=INK;x.font='800 40px '+F;x.fillText(Math.max(0,Math.ceil(g.life))+' %',460,60);
 x.textAlign='right';x.fillStyle=INK;x.font='900 72px '+F;x.fillText(nf(g.score),930,76);x.font='700 36px '+F;x.fillStyle=g.combo>1?GOLD:'#a89a94';x.fillText(g.combo>1?'Racha ×'+g.combo:'Nivel '+g.n,930,116);
 x.fillStyle='#46363a';x.fillRect(30,176,900,22);x.fillStyle=GOLD;x.fillRect(30,176,900*pr,22);x.fillStyle=INK;x.fillRect(24+900*pr,164,12,46);x.textAlign='left';x.font='600 30px '+F;x.fillStyle='#cdbfb4';x.fillText('Refugio a '+Math.ceil((1-pr)*g.len)+' m',30,158);hud.tex.needsUpdate=true}
// medidor de daño propio en la muñeca izquierda (o abajo a la izquierda sin gafas): pulso, silueta con las zonas golpeadas, vida y vidas
const wrist=mkPanel(.13,.078,400,240,truck,0,0,0);wrist.visible=false;let wT=0,ecg=0;
const zonas={frente:0,espalda:0,izquierda:0,derecha:0};
function drawWrist(dt){for(const k in zonas)zonas[k]=Math.max(0,zonas[k]-dt*.22);ecg+=dt*(1.1+(100-g.life)*.016);if((wT-=dt)>0)return;wT=.09;const x=wrist.ctx,c=tono(g.life);x.clearRect(0,0,400,240);x.fillStyle='rgba(9,11,12,.86)';x.fillRect(0,0,400,240);x.strokeStyle='#4b5052';x.lineWidth=6;x.strokeRect(3,3,394,234);
 const cx=74,Z=v=>v>.02?`rgb(${70+185*Math.min(1,v)|0},${62-40*Math.min(1,v)|0},${58-38*Math.min(1,v)|0})`:'#3d4446';x.fillStyle=Z(zonas.frente);x.beginPath();x.arc(cx,52,19,0,7);x.fill();x.fillRect(cx-20,76,40,34);x.fillStyle=Z(zonas.espalda);x.fillRect(cx-20,112,40,30);x.fillRect(cx-19,144,17,66);x.fillRect(cx+2,144,17,66);x.fillStyle=Z(zonas.izquierda);x.fillRect(cx-40,78,16,64);x.fillStyle=Z(zonas.derecha);x.fillRect(cx+24,78,16,64);
 x.textAlign='left';x.fillStyle=c;x.font=`900 ${g.life>=100?58:74}px `+F;x.fillText(Math.max(0,Math.ceil(g.life)),144,82);x.font='700 28px '+F;x.fillStyle='#cdbfb4';x.fillText('%',144+(g.life>=100?102:88),82);for(let i=0;i<VIDAS;i++)corazon(x,296+i*38,58,15,i<g.lives);
 x.strokeStyle=c;x.lineWidth=5;x.beginPath();for(let i=0;i<=60;i++){const p=(i/60*2.4-ecg*1)%1,q=(p+1)%1,y=q<.08?-14*Math.sin(q/.08*3.14):q<.12?14:q<.17?-58:q<.21?26:q<.36&&q>.28?-10:0;x.lineTo(144+i*3.9,150+y*.75)}x.stroke();x.fillStyle='#33282b';x.fillRect(144,196,234,20);x.fillStyle=c;x.fillRect(144,196,234*clamp(g.life/100,0,1),20);wrist.tex.needsUpdate=true}
let btns=[],hover=-1,view=null;
function show(v){view=v;hover=-1;menu.visible=true;hud.visible=false;paint()}
function paint(){const x=menu.ctx;btns=[];x.clearRect(0,0,1200,800);x.fillStyle='rgba(18,13,20,.93)';x.fillRect(0,0,1200,800);x.fillStyle=RED;x.fillRect(0,0,1200,14);view?.(x);menu.tex.needsUpdate=true}
function btn(x,X,Y,W,Hh,t,fn,{sub='',main=false,off=false}={}){const i=btns.length;btns.push({X,Y,W,H:Hh,fn:off?null:fn});const h=hover===i&&!off;x.fillStyle=off?'#2b2227':h?GOLD:main?RED:'#46363a';x.fillRect(X,Y,W,Hh);x.fillStyle=off?'#75676b':h?'#1d1418':INK;x.textAlign='center';{let f=sub?44:40;do x.font=`800 ${f}px ${F}`;while(x.measureText(t).width>W-20&&(f-=2)>18)}x.fillText(t,X+W/2,Y+Hh/2+(sub?-2:14));if(sub){{let f=26;do x.font=`600 ${f}px ${F}`;while(x.measureText(sub).width>W-14&&(f-=1)>14)}x.fillText(sub,X+W/2,Y+Hh/2+34)}}
const txt=(x,t,X,Y,s=32,c=INK,al='left',w=600)=>{x.textAlign=al;x.fillStyle=c;x.font=`${w} ${s}px ${F}`;x.fillText(t,X,Y)};
function star(x,cx,cy,r,on){x.beginPath();for(let i=0;i<10;i++){const a=-H+i*Math.PI/5,q=i%2?r*.45:r;x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.closePath();x.fillStyle=on?GOLD:'#46363a';x.fill()}
const vMain=x=>{txt(x,'Carretera Z',60,118,92,INK,'left',900);txt(x,'Getafe. Elige una calle',1140,112,36,'#cdbfb4','right');
 for(let i=0;i<NIV;i++){const n=i+1,off=n>save.max,b=save.best[n];btn(x,60+(i%5)*218,156+(i/5|0)*134,206,122,BIOMES[i].corto,()=>start(n),{sub:'Nivel '+n+(off?', bloqueado':b?', '+nf(b):''),main:n===save.max,off})}
 (inXR()?hands.right.sin||hands.left.sin?['Dobla el índice: disparar.  Apunta al suelo o al cielo: recargar.','Mano al hombro: cambiar de arma.  Las dos manos en alto: pausa.','Armas largas: agárralas también con la otra mano.']:['Gatillo: disparar.  Botón lateral: recargar.','A, B, X, Y: cambiar de arma.  Pulsar el joystick: pausa.','Armas largas: acerca la otra mano al cañón y apuntas con las dos.']:['Ratón: mirar y apuntar.  Clic: disparar.  R: recargar.','Teclas 1 a 6 o rueda: cambiar de arma.  Esc o P: pausa.','Ratón a los bordes: girar.  Dispara a las cajas para cogerlas.']).forEach((t,i)=>txt(x,t,60,590+i*58,36))};
const vPause=x=>{txt(x,'Pausa',600,128,86,INK,'center',900);btn(x,300,160,600,76,'Seguir',resume,{main:true});{const m=inXR()&&!hands.right.sin&&!hands.left.sin;btn(x,300,244,m?292:600,76,'Centrar la vista',()=>recenter(true));if(m)btn(x,608,244,292,76,'Probar vibración',()=>{for(const s of['left','right'])vibra(s,[[1,400],[1,400,600]])},{sub:vias(src.right?.gamepad||src.left?.gamepad).length?'Debe temblar el mando':'Este navegador no la ofrece'})}const ka=hands.right.sin||hands.left.sin?'angM':'ang',v0=save[ka]||0,an=v=>()=>{save[ka]=clamp(v,-40,40);store();paint()};btn(x,60,328,230,76,'Bajar',an(v0-5));btn(x,300,328,600,76,'Ángulo del arma: '+(v0>0?'+':'')+v0+'°',an(0),{sub:'Pulsa aquí para dejarlo a cero'});btn(x,910,328,230,76,'Subir',an(v0+5));for(const[i,k,t]of[[0,'vol','Volumen'],[1,'mus','Música']]){const q=save[k]??(i?.8:1),y=412+i*84,c=v=>()=>{save[k]=clamp(Math.round(v*10)/10,0,1);store();volumen(save.vol??1,save.mus??.8);sfx('ui');paint()};btn(x,60,y,230,76,'Menos',c(q-.1),{off:q<=0});btn(x,300,y,600,76,t+': '+(q?Math.round(q*100)+' %':'apagado'),c(q?0:i?.8:1),{sub:q?'Pulsa aquí para quitarlo':'Pulsa aquí para ponerlo'});btn(x,910,y,230,76,'Más',c(q+.1),{off:q>=1})}btn(x,300,580,600,76,'Salir al menú',toMenu)};
const vEnd=win=>x=>{const r=g.res;txt(x,win?'Has llegado al refugio':'Te han devorado',600,120,82,win?INK:'#ff6a4a','center',900);
 if(win)for(let i=0;i<3;i++)star(x,480+i*120,200,48,i<r.stars);else txt(x,'Te faltaban '+Math.ceil(g.len-g.s)+' metros',600,210,42,'#cdbfb4','center');
 [['Puntos',nf(g.score)],['Zombies',g.kills],['A la cabeza',g.heads],['Miembros arrancados',g.gore],['Puntería',r.acc+' %']].forEach(([a,b],i)=>{txt(x,String(b),130+i*235,340,66,GOLD,'center',900);txt(x,a,130+i*235,390,28,'#cdbfb4','center')});
 if(r.gun)txt(x,'Arma nueva: '+r.gun,600,475,46,INK,'center',800);else if(r.rec)txt(x,'Récord del nivel',600,475,46,INK,'center',800);
 if(win&&g.n<NIV)btn(x,60,540,520,190,'Nivel '+(g.n+1),()=>start(g.n+1),{sub:BIOMES[g.n].name,main:true});else btn(x,60,540,520,190,win?'Repetir':'Reintentar',()=>start(g.n),{main:!win});
 if(win&&g.n<NIV)btn(x,600,540,260,190,'Repetir',()=>start(g.n));btn(x,win&&g.n<NIV?880:600,540,win&&g.n<NIV?260:540,190,'Menú',toMenu)};
// ---------- estado ----------
const g={mode:'menu',n:1,s:0,v:0,len:1,life:100,lives:VIDAS,inv:0,slow:0,hb:0,gore:0,score:0,combo:1,comboT:0,kills:0,heads:0,shots:0,hits:0,res:null,next:0,box:0,t:0,boss:false,shake:0};
const reserve={};const crates=[],shotsFx=[];
const inXR=()=>renderer.xr.isPresenting;
const hands={right:new Hand('right'),left:new Hand('left')};hands.left.set('machete');
const slots=[];for(const x of[-1.55,1.55])for(const z of[-.8,.15,1.05])slots.push({x,z});for(const x of[-.5,.5])slots.push({x,z:2.05});
const bossSlot={x:0,z:3.1};
const tips=[];let fade=0,fadeTo=0,fadeFn=null;const cut=fn=>{fadeFn=fn;fadeTo=1};
function clearAll(){decals.count=decI=0;ps.length=0;for(const k in zonas)zonas[k]=0;tips.length=0;horde.clear();slots.concat(bossSlot).forEach(s=>s.z0=null);crates.splice(0).forEach(c=>scene.remove(c.m));shotsFx.splice(0).forEach(c=>scene.remove(c.m))}
function placeTruck(){truck.position.set(px(g.s),0,-g.s);truck.rotation.y=-Math.atan(slope(g.s));truck.updateMatrixWorld(true)}
const have=n=>ORDER.filter(w=>GUNS[w].lvl<=n);
const musicaDe=n=>n%2?'calles':'avenidas';
function sonido(i){let a=0;for(let k=0;k<8;k++)a+=(hueco(g.len*k/8,1)+hueco(g.len*k/8,-1))/8;lugar({ancho:a,campo:!BIOMES[i].calle,fuegos:world.hogueras||[]})}
function start(n){if(fadeFn)return;initAudio();sfx('ui');cut(()=>{
 clearAll();Object.assign(g,{mode:'play',n,s:0,v:0,life:100,lives:VIDAS,inv:0,slow:0,gore:0,score:0,combo:1,comboT:0,kills:0,heads:0,shots:0,hits:0,t:0,next:1.5,box:11,boss:false,res:null,len:Math.min(110,60+4*(n-1))*SPEED,d:1+(n-1)*.6});
 for(const w of ORDER)reserve[w]=GUNS[w].res;for(const h of Object.values(hands)){h.mags={};if(GUNS[h.w].lvl>n)h.set('pistola');else h.set(h.w)}
 const nw=ORDER.find(w=>GUNS[w].lvl===n&&n>1);if(nw)hands.right.set(nw);
 g.len=Math.min(g.len,tope(n-1));world.load(n-1,g.len);sonido(n-1);tema(musicaDe(n));placeTruck();recenter(false);menu.visible=false;hud.visible=true;hudKey='';wrist.visible=true;banner('Nivel '+n+': '+BIOMES[n-1].name,nw?'Arma nueva: '+GUNS[nw].n:'Llega vivo al refugio')})}
function toMenu(){if(fadeFn)return;sfx('ui');tema('menu');cut(()=>{clearAll();g.mode='menu';g.s=0;g.v=0;world.load(save.max-1,150);placeTruck();show(vMain)})}
function pause(){if(g.mode!=='play')return;g.mode='pausa';show(vPause)}
function resume(){sfx('ui');g.mode='play';menu.visible=false;hud.visible=true}
function finish(win){g.mode='fin';g.wait=1.8;const acc=g.shots?Math.min(100,Math.round(g.hits/g.shots*100)):0;g.res={acc,stars:g.lives};g.win=win;
 if(win){g.score+=Math.round(g.life)*5+g.lives*500;for(const z of horde.list)if(!z.dead)kill(z,'blast');tema('victoria');banner('¡Refugio!','');if(g.score>(save.best[g.n]||0)){save.best[g.n]=g.score;g.res.rec=true}if(g.n===save.max&&g.n<NIV){save.max++;const w=ORDER.find(w=>GUNS[w].lvl===g.n+1);if(w)g.res.gun=GUNS[w].n}store()}else tema('derrota')}
// ---------- centrar al jugador en la caja ----------
const eu=new T.Euler(0,0,0,'YXZ');
function recenter(yaw){if(!inXR()){rig.position.set(0,BED,0);rig.rotation.y=0;return}
 const p=camera.position;if(yaw){eu.setFromQuaternion(camera.quaternion);rig.rotation.y=-eu.y}
 A.set(p.x,0,p.z).applyAxisAngle(S3.set(0,1,0),rig.rotation.y);rig.position.set(-A.x,BED+(p.y<1.35?clamp(1.6-p.y,0,1.6):0),.1-A.z);rig.updateMatrixWorld(true)}
// ---------- daño ----------
const dirV=new V3();
function hurt(d,from,bilis){if(g.mode!=='play'||g.inv>0)return;g.life-=d;const u=veil.material.uniforms;u.r.value=Math.min(1,.55+d*.025);u.seed.value=rnd(50);u.bil.value=bilis?1:0;
 if(from){camera.worldToLocal(dirV.copy(from));const l=Math.hypot(dirV.x,dirV.z)||1;u.dir.value.set(dirV.x/l,-dirV.z/l)}const q=u.dir.value;zonas[Math.abs(q.x)>Math.abs(q.y)?q.x<0?'izquierda':'derecha':q.y>0?'frente':'espalda']=1;
 sfx('dano');const iz=q.x<-.4,de=q.x>.4;buzz('left',de?.35:1,160);buzz('right',iz?.35:1,160);g.combo=1;g.comboT=0;
 if(g.life<=0){g.lives--;if(g.lives<=0){g.life=0;drawHud();finish(false);return}
  // pierdes una vida: los que te rodean salen despedidos y tienes un respiro
  g.life=100;g.inv=3.5;g.slow=.7;u.r.value=1;sfx('vida');buzz('left',1,400);buzz('right',1,400);banner('Has perdido una vida',g.lives===1?'Te queda 1':'Te quedan '+g.lives);
  for(const z of horde.list){if(z.dead||z.pos.distanceTo(truck.position)>5)continue;freeSlot(z);z.stun=2.2;z.hit=1;A.copy(z.pos).sub(truck.position).setY(0).normalize();z.vx=A.x*5;z.vz=A.z*5;if(z.type!=='jefe')damage(z,45,'torso',z.neckW.clone(),A.clone())}}}
function freeSlot(z){if(z.slot){z.slot.z0=null;z.slot=null}}
function kill(z,how,dir){z.dead=.001;freeSlot(z);charco(z.pos.x,z.pos.z,z.k*rnd(1,1.5),z.t.tint&&z.type!=='jefe'?'#1c2606':'#240202');
 if(z.type==='jefe'){g.slow=1.3;if(g.mode==='play')tema(musicaDe(g.n));boom(z.neckW,2.4);sfx('cabeza',z.neckW)}
 else if(z.type==='hinchado'&&how!=='callado'){const p=z.hipW.clone().lerp(z.neckW,.5);for(const l of['head','armL','armR','legL','legR'])if(z.o.J&&horde.cut(z,l,false,{x:rnd(-1,1),z:rnd(-1,1)}))g.gore++;z.b.hips.scale.setScalar(1e-4);z.bl=0;for(let i=0;i<5;i++)sangre(p,null,12,i%2?ROJO:VERDE);for(let i=0;i<6;i++)part(p,{c:i%2?ROJO:VERDE,s:.35,gr:1.6,t:.7,a:.7,dr:2,...spread(1.6)});charco(z.pos.x,z.pos.z,3.2);sfx('reventon',p);
  for(const o of[...horde.list])if(!o.dead&&o.neckW.distanceTo(p)<3.4)damage(o,130,'blast',o.neckW.clone(),A.copy(o.pos).sub(z.pos).normalize().clone());camera.getWorldPosition(E);if(E.distanceTo(p)<3.6)hurt(18,p,true)}
 if(how==='blast'){z.vy=rnd(2.5,4.5);A.copy(z.pos).sub(truck.position).setY(0).normalize();z.vx=A.x*3;z.vz=A.z*3}else if(dir){z.vx=dir.x*1.7;z.vz=dir.z*1.7}}
const CORTE={caminante:55,corredor:48,reptador:55,escupidor:60,gritona:70,antidisturbios:110,hinchado:120,bruto:230,jefe:1e9};
function damage(z,d,part,p,dir,tajo){if(z.dead)return;const head=part==='head',limb=/^(arm|leg)/.test(part),verde=z.type==='escupidor',boss=z.type==='jefe';
 if(head&&z.helm>0){z.helm-=d;chispas(p,9);sfx('metal',p);z.hit=.8;if(z.helm<=0){horde.dropHelm(z,dir);banner('¡Casco fuera!','Ahora, a la cabeza')}return}
 const arm=z.t.arm&&!head&&part!=='blast';z.hp-=d*(head?boss?2:2.6:limb?.55:arm?z.t.arm:1);z.hit=1;z.hs=rnd(-.5,.5);if(arm&&!limb&&!tajo){chispas(p,4);sfx('metal',p)}
 sangre(p,dir,head?12:7,verde?VERDE:ROJO);if(part!=='blast')horde.wound(z,part,p,tajo?.12:clamp(.035+d*.0009,.045,.085)*(boss?1.2:1));
 if(Math.random()<.6)charco(z.pos.x+(dir?dir.x*rnd(.3,1.3):0)+rnd(-.3,.3),z.pos.z+(dir?dir.z*rnd(.3,1.3):0)+rnd(-.3,.3),rnd(.35,.8),verde?'#1c2606':'#2c0303');
 // miembros: aguantan un daño y se arrancan
 const acc=z.limb[part]=(z.limb[part]||0)+d*(tajo?1.6:1);if(limb&&!z.lost[part]&&acc>CORTE[z.type]){if(horde.cut(z,part,false,dir)){g.gore++;g.score+=25;sfx('hueso',p);sangre(p,dir,14);if(part[0]==='l'){freeSlot(z);z.stun=.9}}}else if(part[0]==='l')z.lento=1.2;
 if(z.hp<=0){g.kills++;if(head){g.heads++;if(!boss&&(acc>62||tajo||z.type==='caminante'&&Math.random()<.35)){if(horde.cut(z,'head',false,dir)){g.gore++;sangre(z.neckW,UP,18,verde?VERDE:ROJO)}}sfx('cabeza',p);habla(z,'corta')}else{sfx(tajo?'tajo':'carne',p);if(z.type!=='hinchado')habla(z,Math.random()<.75?'muere':'corta');if(part==='blast'&&!boss)for(const l of['armL','armR','legL','legR','head'])if(Math.random()<.45&&horde.cut(z,l,false,dir))g.gore++}
  g.comboT=3;g.score+=Math.round(z.t.pts*g.combo*(head?1.5:1));g.combo=Math.min(5,g.combo+1);if(z.type==='bruto')g.slow=Math.max(g.slow,.55);kill(z,part==='blast'?'blast':'',dir)}
 else{sfx(tajo?'tajo':'carne',p);if(!(z.ay>g.t)&&Math.random()<.45){z.ay=g.t+1.2;habla(z,'duele')}if(boss){z.stag=(z.stag||0)+d*(head?2:1);if(z.stag>300){z.stag=0;freeSlot(z);z.back=1.3;habla(z)}}else if(!z.slot&&dir&&z.k<1.2){z.pos.x+=dir.x*.12;z.pos.z+=dir.z*.12}}}
// distancia mínima entre un rayo (o,d) y el segmento a-b; devuelve la t del rayo si pasa a menos de r
function raySeg(o,d,a,b,r){B.copy(b).sub(a);D.copy(o).sub(a);const bb=B.dot(B)||1e-6,bd=B.dot(d),dd=D.dot(d),db=D.dot(B),den=bb-bd*bd;let u=den>1e-6?clamp((db-dd*bd)/den,0,1):0;const t=B.x*u*d.x+B.y*u*d.y+B.z*u*d.z-dd;if(t<0)return-1;const x=o.x+d.x*t-a.x-B.x*u,y=o.y+d.y*t-a.y-B.y*u,z=o.z+d.z*t-a.z-B.z*u;return x*x+y*y+z*z<r*r?t:-1}
const PARTES=['armL','armR','legL','legR'];
function cast(o,d,max=60){let best=null,bt=max;for(const z of horde.list){if(z.dead||z.rise>.6)continue;D.copy(z.hipW).sub(o);const al=D.dot(d);if(al<-2||al>bt+2||D.lengthSq()-al*al>4*z.k*z.k)continue;const far=al*.0035;let t=z.noHead?-1:raySeg(o,d,z.headW,z.headW,.135*z.k+far);if(t>=0&&t<bt){bt=t;best={z,part:'head',t}}
  t=raySeg(o,d,z.hipW,z.neckW,(z.o.n==='gordo'||z.o.n==='bruto'?.27:.19)*z.k+far);if(t>=0){t-=.12;if(t<bt-.04){bt=t;best={z,part:'torso',t}}}
  for(const q of PARTES){const s=z.seg[q],leg=q[0]==='l',r=(leg?.095:.065)*z.k*(z.k>1.2?1.4:1)+far;t=raySeg(o,d,s[0],s[1],r);if(t<0&&!z.lost[q])t=raySeg(o,d,s[1],s[2],r);if(t>=0&&t<bt-(leg?0:.1)){bt=t;best={z,part:q,t}}}}
 for(const c of crates){const t=raySeg(o,d,c.m.position,c.m.position,.5);if(t>=0&&t<bt){bt=t;best={c,t}}}
 for(const c of shotsFx)if(c.spit){c.m.getWorldPosition(E);const t=raySeg(o,d,E,E,.3);if(t>=0&&t<bt){bt=t;best={spit:c,t}}}
 if(!best&&d.y<-.001){let t=-o.y/d.y;const x=o.x+d.x*t*.97,z=o.z+d.z*t*.97,y=gnd(x,z);if(y>.05)t=(y-o.y)/d.y;if(t<bt&&t>0)best={ground:true,t}}return best}
function hitAny(h,o,d,dmg){const p=o.clone().addScaledVector(d,h?h.t:50);if(!h)return false;
 if(h.z)damage(h.z,dmg,h.part,p,d);else if(h.c)openCrate(h.c);else if(h.spit){h.spit.t=99;sangre(p,null,10,VERDE)}else{polvo(p);sfx('suelo',p);if(Math.random()<.5)chispas(p,3);return false}return true}
function openCrate(c){if(c.used)return;c.used=true;chispas(c.m.position,16);polvo(c.m.position);sfx('caja');if(c.vida){g.lives=Math.min(VIDAS,g.lives+1);banner('+1 vida')}else if(c.med){g.life=Math.min(100,g.life+40);for(const k in zonas)zonas[k]*=.3;banner('+40 de vida')}else{for(const w of ORDER)if(reserve[w]!==Infinity)reserve[w]+=Math.ceil(GUNS[w].res*.5);banner('Munición','para todas tus armas')}}
function blast(p,r,dmg){boom(p,r);let any=false;for(const z of[...horde.list]){if(z.dead)continue;const q=z.neckW.distanceTo(p);if(q<r+z.k*.4){damage(z,dmg*(1-.6*clamp(q/r,0,1)),'blast',z.neckW.clone(),A.copy(z.pos).sub(p).setY(0).normalize().clone());any=true}}for(const c of[...crates])if(c.m.position.distanceTo(p)<r)openCrate(c);return any}
// ---------- disparo ----------
const O=new V3(),R=new V3(),WQ=new T.Quaternion();
function aimOf(h){h.g.updateWorldMatrix(true,false);O.copy(h.muz).applyMatrix4(h.g.matrixWorld);h.g.getWorldQuaternion(WQ);R.set(0,0,-1).applyQuaternion(WQ)}
const donde=h=>h.g.getWorldPosition(new V3());
function reload(h){const G=h.G;if(G.melee||h.rel>0||h.mags[h.w]>=G.mag||!(reserve[h.w]>0))return;h.rel=G.rel;vibra(h.side,golpes(h.w).map(f=>[.7,45,f*G.rel*1000]));recarga(h.w,donde(h),G.rel)}
function fire(h){const G=h.G;if(h.cd>0||h.rel>0)return;
 if(G.melee){if(!inXR()){h.cd=G.cd;h.swing=1;sfx('machete');camera.getWorldPosition(O);R.copy(aim.d);let n=0;for(const z of horde.list){if(z.dead)continue;A.copy(z.neckW).sub(O);const l=A.length();if(l<2.4+z.k*.3&&A.divideScalar(l).dot(R)>.75&&n++<2)damage(z,G.dmg,pick(['head','torso','armL','armR']),z.neckW.clone(),R.clone(),true)}}return}
 if(h.mags[h.w]<=0){if(!h.dry){seco(h.w,donde(h));buzz(h.side,.5,35)}h.dry=true;reload(h);return}
 h.mags[h.w]--;h.cd=G.cd;h.sl=1;h.golpea();h.flash.visible=true;h.flash.rotation.set(0,0,rnd(6));h.flash.scale.setScalar(G.pel>1||G.nade?2.5:rnd(1.2,1.7));h.ft=.055;aimOf(h);disparo(h.w,O.clone());vibra(h.side,G.vib);if(h.dos)vibra(h.side==='left'?'right':'left',G.vib,.6);g.shots++;fogon.position.copy(O).addScaledVector(R,.3);fogon.intensity=G.pel>1||G.nade?130:75;for(let i=0;i<(G.auto?2:5);i++)part(O,{c:'#8c867e',s:.04,gr:.5,t:rnd(.4,.8),a:.26,dr:3,vx:R.x*1.5,vy:R.y*1.5+.3,vz:R.z*1.5});if(!G.nade)casquillo(h);
 if(G.nade){const m=new T.Mesh(new T.IcosahedronGeometry(.045,1),new T.MeshBasicMaterial({color:'#c9a23a'}));m.position.copy(O);scene.add(m);shotsFx.push({m,v:R.clone().multiplyScalar(24).setY(R.y*24+1.5),t:0,nade:true});return}
 const o=O.clone(),d0=R.clone();let any=false;for(let i=0;i<G.pel;i++){const d=d0.clone();const sp=G.sp*(h.dos&&G.pel<2&&inXR()?.45:1);d.x+=rnd(-sp,sp);d.y+=rnd(-sp,sp);d.z+=rnd(-sp,sp);d.normalize();const k=cast(o,d);any=hitAny(k,o,d,G.dmg)||any;if(i<4)tracer(o,d,k?k.t:50)}if(any){g.hits++;sfx('acierto')}if(h.mags[h.w]===0&&reserve[h.w]>0)h.auto=.25}
function cycle(h,k){const l=have(g.mode==='menu'?save.max:g.n);h.set(l[(l.indexOf(h.w)+k+l.length)%l.length]);sfx('clic');buzz(h.side,.3,30)}
function blade(h,dt){ // machete de verdad: cuenta la velocidad de la punta
 h.g.updateWorldMatrix(true,false);const tip=E.copy(h.muz).applyMatrix4(h.g.matrixWorld).clone(),loc=truck.worldToLocal(tip.clone()),v=loc.distanceTo(h.prev)/Math.max(dt,.004);h.prev.copy(loc);h.speed=lerp(h.speed,Math.min(v,20),.5);
 if(h.speed>5&&!h.woosh){h.woosh=true;sfx('machete')}if(h.speed<2)h.woosh=false;if(h.speed<1.6||h.cd>0)return;const o=O.setFromMatrixPosition(h.g.matrixWorld).clone(),d=tip.clone().sub(o),len=d.length();d.divideScalar(len);
 for(const z of horde.list){if(z.dead||z.mel>0)continue;let part='',best=len+.12;const pr=(q,a,b,r)=>{const t=raySeg(o,d,a,b,r*z.k);if(t>=0&&t<best){best=t;part=q}};if(!z.noHead)pr('head',z.headW,z.headW,.2);for(const q of PARTES)if(!z.lost[q])pr(q,z.seg[q][0],z.seg[q][2],.1);if(!part)pr('torso',z.hipW,z.neckW,.3);
  if(part){z.mel=.35;buzz(h.side,.8,70);damage(z,GUNS.machete.dmg,part,o.clone().addScaledVector(d,best),d.clone(),true)}}}
// ---------- entrada: mandos ----------
// vibración: según el navegador existe una vía, la otra o las dos, y alguna puede estar sin hacer nada; se usan todas las que haya
const src={},vias=p=>{const a=[...(p?.hapticActuators||[])].filter(Boolean),b=p?.vibrationActuator;return b&&!a.includes(b)?[...a,b]:a};
function buzz(side,v,ms){for(const a of vias(src[side]?.gamepad))try{const r=a.pulse?a.pulse(v,ms):a.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:v,weakMagnitude:v});r?.catch?.(()=>{})}catch{}}
// lista de pulsos [fuerza, ms, retraso]; un tiro nuevo sustituye a lo que quedara del anterior
const cola={left:[],right:[]};function vibra(side,l,k=1){cola[side].forEach(clearTimeout);cola[side]=[];for(const[v,ms,en]of l)if(en)cola[side].push(setTimeout(buzz,en,side,v*k,ms));else buzz(side,v*k,ms)}
for(let i=0;i<2;i++){const c=renderer.xr.getController(i),gr=renderer.xr.getControllerGrip(i),hn=renderer.xr.getHand(i);rig.add(c,gr,hn);let h=null;
 c.addEventListener('connected',e=>{const s=e.data.handedness==='left'?'left':'right';h=hands[s];src[s]=e.data;Object.assign(h,{btn:[],ray:c,grip:gr,hand:hn,pad:e.data.gamepad,sin:!!e.data.hand,nuevo:true,trig:false,dedo:false,dos:false,apoya:null,on:true});h.otra.manga.scale.z=1;rig.add(h.g)});
 c.addEventListener('disconnected',()=>{if(h){h.on=h.trig=h.dos=false;const o=hands[h.side==='left'?'right':'left'];if(o.apoya===h)o.apoya=null;if(h.apoya)h.apoya.dos=false;h.apoya=null;src[h.side]=null;h.g.removeFromParent()}h=null});
 c.addEventListener('selectstart',()=>{if(h)aprieta(h)});c.addEventListener('selectend',()=>{if(h&&!h.dedo)h.trig=false})}
// apretar el gatillo; sin mandos llega por dos caminos (dedo índice o pellizco) y solo cuenta el primero
function aprieta(h){const t=performance.now();if(h.sin&&t-(h.ap||0)<220)return;h.ap=t;h.trig=h.edge=true;h.dry=false}
// cada fotograma: arma en la mano real, segunda mano en el guardamanos y gestos sin mandos
function siguen(dt){const{right:a,left:b}=hands;for(const h of[a,b])if(h.on){const ok=coloca(h,dt,save[h.sin?'angM':'ang']||0);h.perdida=!ok;if(ok&&h.sin&&!h.apoya){const s=gestos(h,dt,camera,h===a?b:a);if(s.tira&&performance.now()-(h.ap||0)>220)aprieta(h);else if(s.tira)h.trig=true;if(s.suelta)h.trig=false;if(g.mode==='play'){if(s.recarga)reload(h);if(s.cambia)cycle(h,1)}}}
 const lib=g.mode==='play'||g.mode==='pausa'||g.mode==='menu';for(const[h,o]of a.dos||!b.dos?[[a,b],[b,a]]:[[b,a],[a,b]])if(h.on&&o.on&&!h.perdida){if(dosManos(h,o,dt,lib&&!menu.visible&&!o.perdida)){buzz(o.side,.4,40);sfx('clic')}}else if(h.dos){h.dos=false;if(o.apoya===h)o.apoya=null}
 for(const h of[a,b])if(h.on)h.g.visible=!h.perdida&&!h.apoya;
 // manos arriba un segundo: pausa
 if(g.mode==='play'&&a.on&&b.on&&a.sin&&b.sin&&!a.perdida&&!b.perdida&&a.alto&&b.alto){if((arriba+=dt)>.9){arriba=0;pause()}}else arriba=0}
let arriba=0;
function pads(h){const p=src[h.side]?.gamepad;if(!p)return;const b=h.btn,dn=i=>{const v=!!p.buttons[i]?.pressed,e=v&&!b[i];b[i]=v;return e};
 const sq=dn(1),st=dn(3)||dn(2),a=dn(4),y=dn(5),ax=Math.abs(p.axes[2]||0)>Math.abs(p.axes[0]||0)?p.axes[2]:p.axes[0]||0,fl=Math.abs(ax)>.7,fe=fl&&!h.fl;h.fl=fl;
 if(h.sin)return;const o=h.apoya||h;if(g.mode==='play'){if(sq)reload(o);if(a||(fe&&ax>0))cycle(o,1);if(y||(fe&&ax<0))cycle(o,-1);if(st)pause()}else if(st&&g.mode==='pausa')resume()}
// ---------- entrada: ratón ----------
const mouse={x:0,y:0,down:false},aim={o:new V3(),d:new V3(0,0,-1)},ray=new T.Raycaster(),cv=renderer.domElement,desk=()=>$('ini').hidden&&!inXR();
const mv=e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2};cv.addEventListener('pointermove',mv);cv.addEventListener('pointerdown',e=>{mv(e);if(!desk())return;mouse.down=true;hands.right.edge=true;hands.right.dry=false});addEventListener('pointerup',()=>mouse.down=false);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>desk()&&g.mode==='play'&&cycle(hands.right,e.deltaY>0?1:-1),{passive:true});
addEventListener('keydown',e=>{if(!desk())return;const h=hands.right;if(e.code==='KeyR')reload(h);else if(e.code==='Escape'||e.code==='KeyP')g.mode==='play'?pause():g.mode==='pausa'&&resume();else if(/^Digit[1-6]$/.test(e.code)&&g.mode==='play'){const w=ORDER[e.code[5]-1];if(GUNS[w].lvl<=g.n&&w!==h.w){h.set(w);sfx('clic')}}});
function deskView(dt){const inGame=g.mode==='play';const dz=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.12);yaw=inGame?yaw-dz(mouse.x)*Math.abs(dz(mouse.x))*3.4*dt:lerp(yaw,0,1-Math.exp(-dt*6));camera.position.set(0,1.62,.1);camera.rotation.set(inGame?mouse.y*.35-.06:0,yaw,0,'YXZ');camera.updateMatrixWorld(true);
 ray.setFromCamera(mouse,camera);aim.o.copy(ray.ray.origin);aim.d.copy(ray.ray.direction);const h=hands.right;if(h.g.parent!==camera)camera.add(h.g);h.on=true;h.dos=largo(h.w);h.apoya=null;h.otra.manga.scale.z=2.2;hands.left.on=false;hands.left.g.removeFromParent();h.swing=Math.max(0,(h.swing||0)-dt*4);
 h.label.scale.setScalar(.6);h.label.position.x=-.05;h.g.position.set(.17-(h.swing||0)*.25,h.G.melee?-.2:-.17,h.G.mag>17||h.G.pel>1||h.G.nade?-.33:-.4);const k=cast(aim.o,aim.d);camera.worldToLocal(A.copy(aim.o).addScaledVector(aim.d,k?Math.max(k.t,2):40));B.copy(A).sub(h.g.position);h.g.rotation.set(Math.atan2(B.y-h.muz.y,Math.hypot(B.x,B.z))-(h.swing||0)*1.2+(h.G.melee?.7:0),Math.atan2(-B.x,-B.z),0,'YXZ');h.g.visible=g.mode==='play'}
let yaw=0;
// ---------- menú apuntando ----------
const mray=new T.Raycaster();function point(h){if(inXR()){aimOf(h);mray.set(O,R)}else mray.set(aim.o,aim.d);const k=mray.intersectObject(menu,false)[0];h.md=k?k.distance:4;if(!k)return-1;const X=k.uv.x*1200,Y=(1-k.uv.y)*800;return btns.findIndex(b=>b.fn&&X>b.X&&X<b.X+b.W&&Y>b.Y&&Y<b.Y+b.H)}
// ---------- zombies ----------
// primera vez que sale cada tipo: aviso con cómo vencerlo
const AVISO={reptador:['Reptador','Va a ras de suelo. Mira hacia abajo'],corredor:['Corredor','Muy rápido. Las piernas lo frenan'],hinchado:['Hinchado','Revienta. Mátalo de lejos'],escupidor:['Escupidor','Dispara a su ácido en el aire'],bruto:['Bruto','Mucho aguante. A la cabeza'],antidisturbios:['Antidisturbios','Rómpele el casco o ve a las piernas'],gritona:['Gritona','Si chilla, atrae corredores']};
const DESDE={reptador:1,corredor:2,hinchado:3,escupidor:3,bruto:4,antidisturbios:5,gritona:6},PESO={reptador:.13,corredor:.24,hinchado:.1,escupidor:.11,bruto:.08,antidisturbios:.13,gritona:.07};
function elige(){const n=g.n;for(const t in DESDE)if(DESDE[t]===n&&!g.nuevo?.[t]&&g.t>(n===1?22:6)){(g.nuevo||(g.nuevo={}))[t]=1;return t}
 let r=Math.random();for(const t in PESO){if(n<DESDE[t]||(n===DESDE[t]&&g.t<14))continue;if(t==='gritona'&&horde.list.some(z=>z.type===t&&!z.dead))continue;if(t==='bruto'&&horde.list.filter(z=>z.type===t&&!z.dead).length>1)continue;const w=PESO[t]*(t==='corredor'||t==='bruto'?1+(n-DESDE[t])*.06:1);if(r<w)return t;r-=w}return'caminante'}
function spawnOne(type=elige(),from){const n=g.n,back=!from&&type==='corredor'&&Math.random()<.4,side=Math.random()<.5?-1:1,s=from?from.s+rnd(-3,6):back?g.s-20:g.s+rnd(26,46),mx=Math.max(1.2,Math.min(12,hueco(s,side)-.7)),off=from?clamp(from.o+rnd(-3,3),.7-hueco(s,-1),hueco(s,1)-.7):side*Math.min(mx,back?rnd(1.5,5):rnd(2.5,12)),z=horde.spawn(type,px(s)+off,-s,1+(g.d-1)*.025,!back&&Math.random()<.3);
 if(z){z.sp*=1+(g.d-1)*.025;z.pos.y=height(off,s);if(back)z.say=.1;if(AVISO[type]&&!save.seen.includes(type)&&!tips.includes(type)){save.seen.push(type);store();banner(...AVISO[type]);banT=4}}return z}
let turno=0;const cajaY=()=>BIOMES[g.n-1].calle?2.15:1.5;
// rodea coches y barreras: lo saca por el lado más corto y le hace avanzar hacia la esquina
function rodea(z,paso){const s=-z.pos.z,c=px(s);for(const[bs,o]of bultos){if(bs<s-3)continue;if(bs>s+3)break;const dx=z.pos.x-c-o,ds=s-bs,X=1.05+.2*z.k,S=2.3+.2*z.k;if(Math.abs(dx)>=X||Math.abs(ds)>=S)continue;if(X-Math.abs(dx)<S-Math.abs(ds)){z.pos.x=c+o+(dx<0?-X:X);z.pos.z-=(ds<0?-1:1)*paso}else z.pos.z=-(bs+(ds<0?-S:S))}}
function ai(z,dt){z.mel=Math.max(0,z.mel-dt);
 if(z.dead){z.dead+=dt;const f=Math.exp(-dt*2.5);z.vx*=f;z.vz*=f;z.pos.x+=z.vx*dt;z.pos.z+=z.vz*dt;const gy=gnd(z.pos.x,z.pos.z);if(!z.cayo&&z.dead>.45){z.cayo=1;sfx(z.k>1.3?'pasazo':'cae',z.pos)}if(z.vy||z.pos.y>gy){z.vy-=11*dt;z.pos.y+=z.vy*dt;if(z.pos.y<=gy){z.pos.y=gy;z.vy=0}}return z.dead<6}
 if((z.say-=dt)<0){z.say=z.type==='jefe'?rnd(3.5,6):rnd(3,8);habla(z)}
 if(z.rise>0){z.yaw=Math.atan2(z.pos.x-truck.position.x,z.pos.z-truck.position.z);return true}
 if(z.stun>0){z.stun-=dt;const f=Math.exp(-dt*3);z.vx*=f;z.vz*=f;z.pos.x+=z.vx*dt;z.pos.z+=z.vz*dt;z.pos.y=gnd(z.pos.x,z.pos.z);return true}
 const L=truck.worldToLocal(A.copy(z.pos)).clone(),boss=z.type==='jefe';
 if(z.slot){const q=z.slot,far=(z.k-1)*.45;B.set(q.x+Math.sign(q.x)*(q===bossSlot||Math.abs(q.x)<1?0:far),0,q.z+(q.z>2&&q!==bossSlot?far:0));L.lerp(B,1-Math.exp(-dt*9));z.pos.copy(truck.localToWorld(L));z.yaw=Math.atan2(z.pos.x-truck.position.x,z.pos.z-truck.position.z);
  // pegan pocos a la vez para que siempre puedas reaccionar
  if(z.atk>0||turno<=0){z.atk+=dt;if(z.atk>.85&&!z.avisa){z.avisa=1;habla(z,'ataca')}if(z.atk>1.5){z.atk=0;z.avisa=0;turno=.34-g.d*.012;hurt(z.t.dmg*(z.lost.armL&&z.lost.armR?.5:1),z.headW)}}return true}
 if(z.type==='gritona'&&Math.hypot(L.x,L.z)<24&&!z.noHead&&(z.cd=(z.cd??.3)-dt)<0){z.cd=9;z.scream=1.7;habla(z,'corta');sfx('grito',z.headW);const o={s:-z.pos.z,o:z.pos.x-px(-z.pos.z)};for(let i=0;i<2+(g.n>8);i++)spawnOne('corredor',o)}
 if(z.scream>0){z.yaw=Math.atan2(z.pos.x-truck.position.x,z.pos.z-truck.position.z);return true}
 // hacia dónde va: a un hueco libre junto a la caja, adelantándose a la camioneta
 z.lento=Math.max(0,(z.lento||0)-dt);let tx,tz,sp=z.sp*(z.lento>0?.45:1);
 if(boss){tx=0;tz=3.1;if(z.back>0){z.back-=dt;sp=.4}else if(L.z>8)sp=5.5;if(!bossSlot.z0&&L.z<3.8&&!(z.back>0)){z.slot=bossSlot;bossSlot.z0=z;z.atk=.2;return true}}
 else{const sd=L.x>=0?1:-1;tx=sd*1.55;tz=clamp(L.z,-.8,1.1);if(L.z>2.6&&Math.abs(L.x)<1.5)tx=L.x>=0?.5:-.5,tz=2.05;
  let q=null,qd=1.25;for(const s of slots){if(s.z0)continue;const d=Math.hypot(s.x-L.x,s.z-L.z);if(d<qd){qd=d;q=s}}if(q){z.slot=q;q.z0=z;z.atk=0;return true}
  if(Math.abs(L.x)<1.7&&L.z<-1.2&&L.z>-9)tx=sd*2.1,tz=L.z+1.2}
 const dist=Math.hypot(tx-L.x,tz-L.z);if(!boss&&L.z<0)tz-=Math.min(dist/(sp+g.v)*g.v*.9,-L.z);
 B.set(tx,0,tz);truck.localToWorld(B);let dx=B.x-z.pos.x,dz=B.z-z.pos.z,l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
 if(z.type==='escupidor'&&!z.noHead&&dist<20&&L.z<6&&(z.spit-=dt)<0){z.spit=rnd(4,6.5);sfx('escupe',z.headW);const m=new T.Mesh(new T.IcosahedronGeometry(.1,1),new T.MeshStandardMaterial({color:'#7fae1c',emissive:'#4d7a08',roughness:.1}));truck.worldToLocal(m.position.copy(z.headW));truck.add(m);camera.getWorldPosition(E);truck.worldToLocal(E);shotsFx.push({m,v:E.sub(m.position).normalize().multiplyScalar(6),t:0,spit:true})}
 z.pos.x+=dx*sp*dt;z.pos.z+=dz*sp*dt;z.pos.y=height(z.pos.x-px(-z.pos.z),-z.pos.z);
 if(bultos.length&&!boss)rodea(z,sp*dt*.9);
 for(const o of horde.list)if(o!==z&&!o.dead&&!o.slot){const ex=z.pos.x-o.pos.x,ez=z.pos.z-o.pos.z,q=ex*ex+ez*ez;if(q<.5&&q>1e-4){z.pos.x+=ex*dt*1.5;z.pos.z+=ez*dt*1.5}}
 z.yaw=Math.atan2(-dx,-dz);return boss||L.z<24}
// pasos: cada media zancada, un pie; los que cojean arrastran el otro
function pisadas(){const campo=!BIOMES[g.n-1].calle;for(const z of horde.list){if(z.dead||z.slot||z.rise>0||z.stun>0||z.scream>0)continue;const k=Math.floor(z.ph/Math.PI);if(k===z.pie)continue;const uno=z.pie===undefined;z.pie=k;if(uno)continue;
 if(z.type==='jefe'){sfx('pasazo',z.pos);const d=z.pos.distanceTo(E);if(d<14)for(const s of['left','right'])buzz(s,.3*(1-d/14),60);continue}
 if(z.crawl){if(k&1)sfx('arrastra',z.pos,1.2);continue}sfx(k&1&&z.limp>.6&&z.type!=='corredor'?'arrastra':campo?'hierba':'paso',z.pos,z.k>1.2?1.6:z.type==='corredor'?1.15:.9)}}
const aviso=()=>{let p=g.boss&&horde.list.some(z=>z.type==='jefe'&&!z.dead)?.55:0;for(const z of horde.list)if(!z.dead)p+=(z.slot?.24:z.pos.distanceTo(E)<13?.13:.05)*(z.type==='bruto'?1.6:1);return clamp(p,0,1)},cabina=new V3();
// ---------- bucle ----------
let last=0,xrWait=0;const fw=new V3();
function step(dt){
 // fundidos
 fade+=clamp(fadeTo-fade,-dt*3.5,dt*3.5);if(fade>=1&&fadeFn){const f=fadeFn;fadeFn=null;fadeTo=0;f()}
 const u=veil.material.uniforms;u.k.value=fade;u.r.value=Math.max(0,u.r.value-dt*(u.r.value>.5?.45:.3));u.low.value=g.mode==='play'&&g.life<35?.45+.25*Math.max(0,Math.sin(g.hb*6.283)):Math.max(0,u.low.value-dt*2);veil.visible=u.k.value>.002||u.r.value>.002||u.low.value>.002;
 if(xrWait>0&&--xrWait===0)recenter(true);
 const real=dt;if(g.slow>0){g.slow-=dt;dt*=.35}g.inv=Math.max(0,g.inv-dt);turno-=dt;if(g.mode==='play'&&g.life<50){const b=g.hb;g.hb+=real*(1.1+(50-g.life)*.022);if((b|0)!==(g.hb|0)){sfx('latido');if(g.life<30){buzz('left',.25,50)}}}
 const play=g.mode==='play',run=play||g.mode==='fin';
 if(play){g.t+=dt;g.v=lerp(g.v,SPEED,1-Math.exp(-dt*1.2));}else if(g.mode==='fin')g.v=lerp(g.v,0,1-Math.exp(-dt*2.5));
 if(run){g.s=Math.min(g.s+g.v*dt,g.len+3);wheels.forEach(w=>w.rotation.x-=g.v*dt/.42);placeTruck();world.update(g.s)}
 if(!inXR()&&desk())deskView(dt);
 if(play){
  if((g.next-=dt)<0&&g.s<g.len-18){const alive=horde.list.reduce((a,z)=>a+!z.dead,0);g.next=Math.max(.7,1.85-.13*g.d)*rnd(.6,1.3)*(1+.45*Math.sin(g.t*.35));if(alive<Math.min(12,6+g.d))spawnOne()}
  if([5,10,13].includes(g.n)&&!g.boss&&g.s>g.len*.5){g.boss=true;const s=g.s-24;horde.spawn('jefe',px(s),-s,g.n===5?1:g.n===10?1.5:1.8);banner('¡Detrás de ti!','Viene el gigante');sfx('susto');tema('jefe')}
  if((g.box-=dt)<0&&g.s<g.len-40){g.box=rnd(12,17);const vida=g.lives<VIDAS&&!g.extra&&Math.random()<.35,med=vida||g.life<70&&Math.random()<.65||g.n===1,s=g.s+38,ld=pick([-1,1]),o=ld*Math.min(rnd(3.6,5),hueco(s,ld)-.7),m=new T.Mesh(med?medGeo:ammoGeo,cajaM);if(vida)g.extra=true;m.scale.setScalar(vida?1.25:1);m.position.set(px(s)+o,cajaY(),-s);scene.add(m);crates.push({m,med,vida,s})}
  if((g.comboT-=dt)<0)g.combo=1;
  if(g.s>=g.len)finish(true);
 }
 if(run){horde.list=horde.list.filter(z=>{const ok=ai(z,g.mode==='fin'&&!z.dead?dt*.25:dt);if(!ok)freeSlot(z);return ok});camera.getWorldPosition(E);horde.pose(dt,E,gnd,brota);pisadas()}
 if(run){for(let i=crates.length;i--;){const c=crates[i];c.m.rotation.y+=dt*1.5;c.m.position.y=cajaY()+Math.sin(g.t*3)*.12;if(c.used||c.s<g.s-10){scene.remove(c.m);crates.splice(i,1)}}
  for(let i=shotsFx.length;i--;){const c=shotsFx[i];c.t+=dt;if(c.nade)c.v.y-=9*dt;const o=c.m.position.clone();c.m.position.addScaledVector(c.v,dt);let end=c.t>5;
   if(c.nade&&!end){const st=c.m.position.clone().sub(o),l=st.length()||1e-5,k=cast(o,st.divideScalar(l),l+.1);if(k||c.m.position.y<.05){if(blast(c.m.position.clone().setY(Math.max(.3,c.m.position.y)),4.5,GUNS.m79.dmg))g.hits++;end=true}}
   if(c.spit&&!end){camera.getWorldPosition(E);truck.worldToLocal(E);if(c.m.position.distanceTo(E)<.32){hurt(12,truck.localToWorld(c.m.position.clone().addScaledVector(c.v,-1)),true);end=true}}if(end){c.m.removeFromParent();shotsFx.splice(i,1)}}}
 // manos
 if(inXR())siguen(real);const mm=menu.visible;let hv=-1;
 for(const h of Object.values(hands)){if(!h.on)continue;const dt=real;if(inXR())pads(h);const G=h.G;h.cd=Math.max(0,h.cd-dt);if(!inXR())h.tira=mouse.down&&play?1:Math.max(0,(h.tira||0)-dt*8);
  if(h.auto>0&&(h.auto-=dt)<=0)reload(h);
  if(h.rel>0&&play&&(h.rel-=dt)<=0){const k=Math.min(G.mag-h.mags[h.w],reserve[h.w]);h.mags[h.w]+=k;reserve[h.w]-=k;h.rel=0;buzz(h.side,.4,40)}
  if(mm){const b=point(h);if(b>=0)hv=b;if(h.edge&&b>=0){h.edge=false;btns[b].fn?.();buzz(h.side,.4,40);break}}else if(play&&!fadeFn&&!h.apoya&&!h.perdida){if(G.melee&&inXR())blade(h,dt);if(h.edge||(G.auto&&(inXR()?h.trig:mouse.down)))fire(h)}h.edge=false;
  h.anim(dt);if(h.ft>0&&(h.ft-=dt)<=0)h.flash.visible=false;
  const las=inXR()&&(mm||!G.melee);h.laser.visible=h.dot.visible=las;if(las){aimOf(h);const k=mm?null:cast(O.clone(),R.clone()),l=mm?h.md:k?k.t:30;h.laser.scale.z=l;h.dot.position.copy(h.muz).z-=l;h.dot.scale.setScalar(clamp(l*.35,.7,5));h.dot.visible=mm||!!k&&!k.ground}
  h.draw(reserve[h.w]??G.res)}
 if(mm&&menu.visible&&hv!==hover){hover=hv;paint();if(hv>=0)sfx('pasa')}
 cv.style.cursor=mm&&hv>=0?'pointer':'crosshair';
 if(g.mode==='fin'&&!mm&&(g.wait-=dt)<0)show(vEnd(g.win));
 if(hud.visible)drawHud();muneca(real);if(banT>0){banT-=real;ban.material.opacity=clamp(banT*1.5,0,1);if(banT<=0)ban.visible=false}ban.visible=banT>0&&!mm;
 // efectos
 fogon.intensity*=Math.exp(-real*26);if(fogon.intensity<.05)fogon.intensity=0;
 {const[ip,ic,ik]=pa.map(a=>a.array);let n=0;for(let i=ps.length;i--;){const p=ps[i];p.t-=dt;if(p.t<=0){ps.splice(i,1);continue}const f=Math.exp(-dt*p.dr);p.vx*=f;p.vz*=f;p.vy=p.vy*f-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.s+=p.gr*dt;
   if(p.g&&p.vy<0&&p.y<gnd(p.x,p.z)+.02){if(p.mark)charco(p.x,p.z,p.s*rnd(4,9),p.vd>p.r?'#1c2606':'#2c0303');ps.splice(i,1);continue}
   const a=p.a*Math.min(1,p.t/p.t0*1.6);ip.set([p.x,p.y,p.z,p.s],n*4);ic.set([p.r,p.vd,p.b,a],n*4);ik.set([p.k,p.add,p.rot,p.st],n*4);n++}pg.instanceCount=n;pa.forEach(a=>{a.needsUpdate=true})}
 {let n=0;for(let i=casq.length;i--;){const c=casq[i];c.t-=dt;if(c.t<0){casq.splice(i,1);continue}if(!c.son&&c.t<.62){c.son=1;sfx('casq',c.p)}c.v.y-=9*dt;c.p.addScaledVector(c.v,dt);c.r+=dt*14;cas.setMatrixAt(n++,M4.makeRotationFromEuler(new T.Euler(c.r,c.r*.6,0)).setPosition(c.p))}cas.count=n;if(n)cas.instanceMatrix.needsUpdate=true}
 for(const t of tracers)if(t.visible&&(t.life-=dt)<0)t.visible=false;
 camera.getWorldPosition(E);camera.getWorldDirection(fw);escucha(E,fw,{jugando:play,vel:run?g.v/SPEED:0,vida:g.life,lento:play&&g.slow>0,peligro:play?aviso():0,dt:real,motor:truck.localToWorld(cabina.set(0,1,-3.6))});
}
const cajaM=mat('Lambert'),bl={c:'#d9d8d2',t:TX.chapa,s:1.2,k:.25},rj={c:'#b8140c',k:.7};
const medGeo=join([P(box(.62,.46,.3),bl),P(box(.64,.05,.32),{c:'#8d8c86',y:.1}),P(box(.2,.05,.05),{c:'#333',y:.27}),...[.155,-.155].flatMap(z=>[P(box(.3,.1,.012),{...rj,z,y:-.05}),P(box(.1,.3,.012),{...rj,z,y:-.05})])]);
const ammoGeo=join([P(box(.62,.4,.34),{c:'#5c6a3a',t:TX.chapa,s:1.2,k:.3}),P(box(.65,.07,.37),{c:'#48552c',y:.19,k:.3}),P(box(.24,.04,.05),{c:'#222',y:.26}),...[.18,-.18].flatMap(z=>[-.12,0,.12].map(x=>P(cyl(.03,.03,.17,8),{c:'#d9a93c',k:.6,x,z,y:-.02})))]);
// el medidor va en la muñeca izquierda con gafas y en una esquina sin ellas
function muneca(dt){const xr=inXR(),on=(g.mode==='play'||g.mode==='pausa')&&(!xr||hands.left.on);wrist.visible=on;if(!on)return;const ap=xr&&hands.left.apoya,par=xr?(ap?hands.right.g:hands.left.g):camera;if(wrist.parent!==par){par.add(wrist);if(xr){ap?wrist.position.set(-.15,.1,-.1):wrist.position.set(0,.07,.15);wrist.rotation.set(ap?-.6:-1.05,0,0);wrist.scale.setScalar(1);wrist.material.depthTest=true}else{wrist.renderOrder=1000;wrist.rotation.set(0,0,0);wrist.scale.setScalar(1.15);wrist.material.depthTest=false}}if(!xr)wrist.position.set(-Math.tan(.628)*.45*camera.aspect+.09,-Math.tan(.628)*.45+.06,-.45);hud.position.x=xr?0:-.22;drawWrist(dt)}
// si las gafas no llegan a 60 imágenes por segundo se simplifica: cuerpos ligeros antes y sin hierba
let fN=0,fT=0;function calidad(t){if(!inXR()||g.mode!=='play'||t>.2)return;fN++;fT+=t;if(fT<4)return;const fps=fN/fT;fN=fT=0;if(fps<62&&save.q<2){save.q++;store();aplica()}}
function aplica(){horde.near=[150,40,12][save.q];world.quality=save.q}aplica();
renderer.setAnimationLoop(t=>{const dt=Math.min(.05,(t-last)/1000||.011);last=t;calidad(dt);if(!window.__hold)step(dt);renderer.render(scene,camera)});
// ---------- arranque ----------
horde.warm();world.load(save.max-1,150);placeTruck();world.update(0);show(vMain);scene.traverse(o=>{if(o.isSkinnedMesh)o.visible=true});camera.updateMatrixWorld(true);renderer.compile(scene,camera);scene.traverse(o=>{if(o.isSkinnedMesh)o.visible=false});$('carga').hidden=true;
const vr=$('vr'),av=$('av');menu.visible=false;traeMusica();
async function check(){let ok=false,why='';if(!navigator.xr)why=isSecureContext?'Este navegador no admite realidad virtual. Abre esta misma dirección en el navegador de las Pico 4, o juega aquí con el ratón.':'La realidad virtual necesita una dirección que empiece por https.';else try{ok=await navigator.xr.isSessionSupported('immersive-vr');if(!ok)why='No hay gafas conectadas a este navegador. Abre esta misma dirección en las Pico 4, o juega aquí con el ratón.'}catch{why='La página está dentro de un marco que bloquea la realidad virtual. Ábrela en su propia dirección.'}vr.disabled=!ok;vr.textContent=ok?'Entrar en VR':'VR no disponible aquí';av.textContent=why}
$('pc').disabled=false;check();navigator.xr?.addEventListener?.('devicechange',check);
vr.onclick=async()=>{initAudio();if(g.mode==='menu')tema('menu');vr.disabled=true;try{const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor','hand-tracking']});
  let ref='local-floor';try{await s.requestReferenceSpace(ref)}catch{ref='local'}renderer.xr.setReferenceSpaceType(ref);
  s.addEventListener('visibilitychange',()=>{if(s.visibilityState!=='visible')pause()});s.addEventListener('end',()=>{pause();rig.position.set(0,BED,0);rig.rotation.y=0;$('ini').hidden=false;menu.visible=false;hands.right.g.removeFromParent();hands.left.g.removeFromParent();for(const h of Object.values(hands))h.on=h.dos=h.trig=false,h.apoya=null;check();vr.textContent='Entrar en VR'});
  await renderer.xr.setSession(s);for(const h of Object.values(hands)){h.g.visible=true}$('ini').hidden=true;xrWait=12;if(g.mode==='pausa')show(vPause);else if(g.mode==='menu')show(vMain);else menu.visible=true}catch(e){av.textContent='No se ha podido entrar en VR: '+e.message;vr.disabled=false}};
$('pc').onclick=()=>{initAudio();if(g.mode==='menu')tema('menu');$('ini').hidden=true;hands.right.edge=false;if(g.mode==='pausa')show(vPause);else if(g.mode==='menu')show(vMain);else menu.visible=true};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!inXR())pause()});
if(new URLSearchParams(location.search).has('test'))window.__g={g,horde,hands,step,start,camera,scene,renderer,world,save,fire,truck,rig,mouse,reserve,slots,crates,btns:()=>btns,grifo,cuentaVoces,queSuena,pause,resume,menu,hurt,damage,banner,spawnOne,ps,recenter,render:()=>renderer.render(scene,camera)};
