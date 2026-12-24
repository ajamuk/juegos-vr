import * as T from 'three';
import {Mano} from './mano.js';
import {AGARRE} from './agarres.js';
import {P,join,box,cyl,perfil,mat,canvasTex,TX} from './util.js';
const H=Math.PI/2;
// daño por bala, cadencia (s), cargador, reserva, recarga (s), nivel en que se consigue
export const GUNS={
 pistola:{n:'Glock 17',dmg:34,cd:.15,mag:17,res:Infinity,rel:1.1,lvl:1,sp:.004,pel:1,muz:[0,.0645,-.158],vib:[[1,90],[.4,70,95]],back:.036,sube:13,atras:.05},
 machete:{n:'Machete',dmg:80,cd:.38,mag:Infinity,res:Infinity,rel:0,lvl:1,melee:true,muz:[0,.015,-.5],sube:0,atras:0},
 escopeta:{n:'Remington 870',dmg:26,cd:.72,mag:6,res:30,rel:1.7,lvl:2,sp:.05,pel:9,muz:[0,.062,-.66],vib:[[1,170],[.6,110,175],[.7,45,290],[.9,60,430]],back:-.075,sube:21,atras:.11},
 mp5:{n:'MP5',dmg:23,cd:.08,mag:30,res:180,rel:1.4,lvl:3,sp:.016,pel:1,auto:true,muz:[0,.069,-.385],vib:[[.85,75]],back:.03,sube:3.4,atras:.02},
 ak:{n:'AK-47',dmg:46,cd:.11,mag:30,res:120,rel:1.7,lvl:4,sp:.02,pel:1,auto:true,muz:[0,.075,-.62],vib:[[1,105]],back:.05,sube:6,atras:.036},
 m79:{n:'M79',dmg:300,cd:.8,mag:1,res:12,rel:1.5,lvl:5,nade:true,muz:[0,.06,-.42],vib:[[1,200],[.55,140,205]],back:0,sube:19,atras:.1}};
export const ORDER=Object.keys(GUNS);
const cm=l=>l.map(([a,b])=>[a/100,b/100]),pr=(l,w,b,o)=>P(perfil(cm(l),w/100,b/100,2),o);
const tub=(r,a,b,y,o,n=14,r2=r)=>P(cyl(r2/100,r/100,(b-a)/100,n),{rx:-H,z:-(a+b)/200,y:y/100,liso:1,...o});
const ac={c:'#23252a',m:.85,r:.38},ac2={c:'#3b3e44',m:.9,r:.3},pol={c:'#17181a',m:.05,r:.62},mad={c:'#7a4526',t:TX.tabla,s:1.3,eje:'z',r:.45},lat={c:'#b08a3a',m:.9,r:.3};
const arc=(cx,cy,r0,r1,a0,a1,n=7)=>{const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+Math.cos(a)*r1,cy+Math.sin(a)*r1])}for(let i=n;i>=0;i--){const a=a0+(a1-a0)*i/n;p.push([cx+Math.cos(a)*r0,cy+Math.sin(a)*r0])}return p};
const guard=(f0,f1,y0,y1,o)=>P(perfil(cm([[f0,y1],[f0,y0+.6],[f0+.6,y0],[f1-.6,y0],[f1,y0+.6],[f1,y1]]),.011,.0015,1,[cm([[f0+.35,y1-.1],[f0+.35,y0+.8],[f0+.85,y0+.4],[f1-.85,y0+.4],[f1-.35,y0+.8],[f1-.35,y1-.1]])]),o);
const trig=(f,y,o=ac)=>pr([[f,y],[f+.5,y],[f+.35,y-1.2],[f+.75,y-2.1],[f+.3,y-2.2],[f-.1,y-1.2]],.6,.1,o);
const rows=(n,f)=>Array.from({length:n},(_,i)=>f(i));
let G=null;
function make(){return{
 pistola:{body:join([ // armazón de polímero, cañón y guardamonte
   pr([[-3.2,4.9],[14.2,4.9],[14.2,3.7],[7,3.6],[2.2,3.3],[1.7,1.5],[.5,-5.4],[-4.6,-5.2],[-3.6,.6],[-4.2,3.4]],2.7,.35,pol),guard(1.9,6.6,.5,4,pol),trig(3.6,3.5,pol),
   ...rows(7,i=>P(box(.0285,.0022,.034),{c:'#0e0f10',r:.9,y:(-4+i*.85)/100,z:(1.9-i*.2)/100,rx:-.22})),tub(.62,8,14.9,6.45,ac2),P(box(.012,.006,.03),{...ac,y:.0385,z:-.115})]),
  slide:join([pr([[-3.9,5],[14.6,5],[14.6,6.6],[14,7.3],[-3.9,7.3]],2.55,.22,ac),...rows(6,i=>P(box(.0263,.017,.0016),{c:'#0b0c0e',m:.6,r:.6,y:.061,z:(2.9-i*.38)/100})),P(box(.0135,.006,.028),{c:'#5a5d62',m:.9,r:.3,x:.0065,y:.0715,z:-.045}),
   P(box(.0035,.0045,.004),{...ac,y:.0755,z:-.138}),P(box(.0015,.0015,.0012),{c:'#e8ffe0',k:1.2,y:.0762,z:-.1355}),P(box(.004,.0055,.005),{...ac,x:.0055,y:.0755,z:.031}),P(box(.004,.0055,.005),{...ac,x:-.0055,y:.0755,z:.031}),...[1,-1].map(k=>P(box(.0012,.0015,.001),{c:'#e8ffe0',k:1.2,x:k*.0055,y:.0765,z:.0338}))]),
  mag:join([pr([[1.1,1],[.1,-6.2],[-4.9,-6],[-3.7,1]],2.1,.2,ac2),pr([[.5,-5.5],[.4,-6.6],[-5.1,-6.4],[-4.8,-5.3]],2.8,.25,pol)])},
 machete:{body:join([pr([[-6,-1.4],[-6.6,.5],[-5.4,1.9],[6,1.8],[6.4,-1.2],[2,-1.8]],2.4,.45,{c:'#5b3a22',t:TX.tabla,s:.2,eje:'z',r:.6}),...[-3.5,0,3.5].map(f=>P(cyl(.0035,.0035,.0262,10),{...lat,rz:H,z:-f/100,y:.002})),
   pr([[5.5,-1.2],[14,-1.6],[30,-2.6],[42,-2.9],[48,-1.2],[51.5,2.6],[46,3],[25,2.4],[5.5,2]],.32,.12,{c:'#8d9298',m:.85,r:.34}),pr([[9,-1.45],[14,-1.62],[30,-2.68],[42,-3],[48.2,-1.25],[51.7,2.6],[47,-.7],[41,-2.2],[30,-1.9],[14,-1]],.16,.05,{c:'#d5dade',m:.95,r:.18}),
   pr([[22,-2.1],[30,-2.62],[42,-2.95],[48,-1.2],[49,.4],[43,-.6],[37,.8],[31,-.9],[26,-.3]],.36,.02,{c:'#3a0806',m:.1,r:.3})])},
 escopeta:{body:join([pr([[-5.5,7.4],[14,7.6],[14.6,6.6],[14.6,2.6],[2.5,2.4],[-4,3.2]],3.2,.4,ac),tub(1.08,14,66,6.2,ac,18),tub(1.15,14,56,3.7,ac,18),tub(1.3,55,57.5,3.7,ac2,18),P(cyl(.0025,.0025,.006,6),{...lat,y:.0755,z:-.645}),P(box(.004,.012,.02),{...ac,y:.049,z:-.54}),
   pr([[1.6,3.1],[-3.2,3.1],[-5.8,-6.5],[-1.4,-7.1],[.9,.1]],2.8,.6,pol),guard(1.4,7,.1,3,ac),trig(4,2.7,ac2),pr([[2,3],[-4.6,6.6],[-8.5,4.7],[-14,3.3],[-33,2.6],[-34,-9.5],[-31,-9.8],[-18,-2.6],[-10,1.6],[-4,2.8],[-1,2.8]],3.6,.9,mad),pr([[-33.4,2.7],[-34.4,-9.7],[-36,-9.6],[-35.4,2.6]],3.7,.4,{c:'#141210',r:.95}),P(box(.001,.017,.055),{c:'#6a6d72',m:.9,r:.35,x:.0162,y:.058,z:-.07}),...rows(4,i=>P(cyl(.0095,.0095,.058,10),{c:'#8f1f18',r:.5,rx:-H,x:-.0215,y:.05,z:(-.5-i*2.6)/100,ry:0}))]),
  slide:join([tub(2.1,24,42,3.9,{...mad,liso:0},12),...rows(9,i=>tub(2.2,25+i*1.9,25.7+i*1.9,3.9,{c:'#4c2b17',r:.7},12))])},
 mp5:{body:join([tub(2,-7,15,7,ac,18),pr([[-7,7],[15,7],[15,4],[6,3.6],[-7,3.8]],3.2,.3,ac),pr([[14.5,8],[15,3.6],[17,3],[31,3.6],[32,5.6],[32,8.2]],4.2,.9,pol),...rows(6,i=>P(box(.043,.002,.014),{c:'#0b0b0c',r:.95,y:.056,z:(-17.5-i*2.3)/100})),tub(1.05,15,30.5,9.2,ac),tub(.75,31,38.5,6.9,ac2),
   P(new T.TorusGeometry(.0135,.0028,6,16),{...ac,y:.1,z:-.318,liso:1}),P(box(.0025,.016,.004),{...ac,y:.0955,z:-.318}),P(cyl(.009,.009,.013,10),{...ac,rz:H,y:.098,z:.045}),pr([[1.8,4],[-3.6,4.2],[-3,.5],[-4.6,-5.4],[.3,-5.8],[1.6,.6]],2.9,.6,pol),guard(1.4,6.2,.7,4,pol),trig(3.4,3.8,ac2),pr([[6.6,4],[10.4,4],[10.4,2.7],[6.4,2.7]],2.7,.2,ac),
   ...[1,-1].map(k=>P(box(.004,.012,.15),{...ac2,x:k*.0175,y:.07,z:.125})),pr([[-19.6,9],[-21,9],[-21.6,-1.6],[-20,-1.8]],4,.4,pol),P(box(.034,.006,.02),{c:'#9a2a1e',r:.5,y:.036,z:.01})]),
  slide:join([P(cyl(.004,.004,.035,8),{...ac2,rz:H,x:-.022,y:.092,z:-.235}),P(box(.001,.014,.05),{c:'#77797e',m:.9,r:.3,x:.0204,y:.073,z:-.06})]),
  mag:P(perfil(cm(arc(46.5,3,36.2,39.6,Math.PI-.06,Math.PI+.42,8)),.022,.002,1),{...ac})},
 ak:{body:join([pr([[-8.5,7.4],[17,7.2],[17,3],[-8.5,3.4]],3.1,.25,ac),tub(1.6,-7,12,7.3,{...ac,liso:0},8),...rows(8,i=>tub(1.67,-5+i*2,-4.4+i*2,7.3,{...ac2,liso:0},8)),pr([[17.5,7.3],[18,3.6],[21,2.8],[37,3.8],[37,7]],3.9,.9,mad),pr([[18,10.3],[18.5,7.6],[36.5,7.9],[36.5,10]],2.7,.8,mad),tub(.8,36,47,9,ac),tub(.75,36,57,6.9,ac2),tub(1.1,57,62,6.9,ac),tub(.35,37,55,4.8,ac2),
   pr([[46,10],[49,10],[49,6],[46,6]],1.8,.2,ac),pr([[52,11.5],[53.5,11.5],[55,6.4],[51,6.4]],1.3,.2,ac),P(box(.002,.018,.002),{...ac,y:.118,z:-.528}),P(new T.TorusGeometry(.009,.0018,5,14),{...ac,y:.121,z:-.528,liso:1}),pr([[15,9.7],[21,9.9],[21,8.8],[15,8.6]],1.8,.2,ac),
   pr([[1.6,3.6],[-3.2,3.6],[-5.8,-6],[-1.4,-6.6],[.9,.6]],2.8,.6,mad),guard(1.2,7,.4,3.6,ac),trig(3.6,3.3,ac2),pr([[-8.2,7],[-8.4,3.5],[-30,-4.2],[-33,-4.4],[-33,6],[-13,5.4]],3.6,.8,mad),pr([[-32.6,6.2],[-34,6],[-34,-4.6],[-32.6,-4.6]],3.7,.3,ac),P(box(.002,.01,.09),{...ac2,x:.0165,y:.062,z:-.01,rx:-.12})]),
  slide:join([P(cyl(.0045,.0045,.03,8),{...ac2,rz:H,x:.026,y:.069,z:-.06}),P(box(.001,.014,.06),{c:'#85878c',m:.9,r:.3,x:.0162,y:.068,z:-.06})]),
  mag:P(perfil(cm(arc(37,8,25.2,30.6,Math.PI+.14,Math.PI+.92,10)),.026,.003,1),{...ac,c:'#2c2c2e'})},
 m79:{body:join([pr([[-4,7.4],[7.5,7.8],[7.5,3],[-4,3]],3.6,.5,ac),pr([[1.6,3.1],[-3.2,3.1],[-5.8,-6.5],[-1.4,-7.1],[.9,.1]],2.8,.6,mad),guard(1.2,6.6,.2,3.4,ac),trig(3.6,3.1,ac2),pr([[1.4,3.2],[-4,6.8],[-8.5,4.8],[-14,3.4],[-31,2.4],[-32,-9.5],[-29,-9.7],[-17,-2.4],[-10,1.6],[-4,2.8],[-1,2.8]],4,1,mad),pr([[-31.6,2.5],[-32.4,-9.7],[-34.6,-9.5],[-34,2.3]],4.1,.5,{c:'#141210',r:.95})]),
  slide:join([tub(2.65,8,42,6,ac,22),P(cyl(.0205,.0205,.004,20),{c:'#020202',r:1,rx:-H,y:.06,z:-.4205}),tub(2.85,40.5,42,6,ac2,22),pr([[9,3.8],[10,1.4],[27,1.2],[31,3.8]],4.4,.8,mad),P(box(.022,.045,.004),{...ac,y:.105,z:-.2}),P(box(.004,.012,.004),{...ac,y:.092,z:-.4})]),
  mag:join([P(cyl(.02,.02,.05,18),{c:'#4d5a32',r:.5,rx:-H,y:.06,z:-.1}),P(new T.SphereGeometry(.02,14,8,0,6.3,0,H),{c:'#c9a23a',m:.7,r:.35,rx:-H,y:.06,z:-.125,liso:1}),P(cyl(.0205,.0205,.012,18),{...lat,rx:-H,y:.06,z:-.072})])}}}
let gm;export const piezas=()=>G;export function initGuns(){G=make();gm=mat('Standard');gm.envMapIntensity=2.2}
export class Hand{ // lo que lleva una mano: arma con piezas móviles, guante, láser, fogonazo y munición
 constructor(side){this.side=side;this.g=new T.Group();this.kickG=new T.Group();this.g.add(this.kickG);this.body=new T.Mesh(G.pistola.body,gm);this.slide=new T.Mesh(G.pistola.slide,gm);this.mag=new T.Mesh(G.pistola.mag,gm);this.mano=new Mano(side==='left');this.otra=new Mano(side!=='left');this.otra.visible=false;this.kickG.add(this.body,this.slide,this.mag,this.mano,this.otra);for(const m of this.kickG.children)m.frustumCulled=false;
  const lg=new T.BoxGeometry(.0022,.0022,1);lg.translate(0,0,-.5);this.laser=new T.Mesh(lg,new T.MeshBasicMaterial({color:'#ff2a18',transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false,fog:false}));this.g.add(this.laser);
  this.dot=new T.Mesh(new T.SphereGeometry(.01,8,6),new T.MeshBasicMaterial({color:'#ff5a3a',fog:false}));this.g.add(this.dot);
  const ft=canvasTex(128,128,(x)=>{const g=x.createRadialGradient(64,64,2,64,64,62);g.addColorStop(0,'#fff');g.addColorStop(.2,'#ffe9a8');g.addColorStop(.45,'rgba(255,150,40,.6)');g.addColorStop(1,'rgba(255,90,10,0)');x.fillStyle=g;x.beginPath();for(let i=0;i<22;i++){const a=i/22*6.283,r=i%2?22:62-Math.random()*22;x.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}x.fill()});
  this.flash=new T.Group();const fm=new T.MeshBasicMaterial({map:ft,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide,color:'#ffffff'});const p1=new T.Mesh(new T.PlaneGeometry(.26,.26),fm),p2=new T.Mesh(new T.PlaneGeometry(.34,.14),fm),p3=p2.clone();p2.rotation.set(H,0,H);p2.position.z=-.1;p3.rotation.set(0,H,0);p3.position.z=-.1;this.flash.add(p1,p2,p3);this.flash.visible=false;this.g.add(this.flash);
  this.tex=canvasTex(192,96);this.label=new T.Mesh(new T.PlaneGeometry(.075,.0375),new T.MeshBasicMaterial({map:this.tex,transparent:true,fog:false}));this.label.position.set(side==='left'?.07:-.07,.075,.03);this.label.rotation.x=-.45;this.g.add(this.label);
  this.muz=new T.Vector3();this.mags={};this.cd=0;this.rel=0;this.rx=this.rv=this.rz=this.rw=this.ry=0;this.sl=0;this.prev=new T.Vector3();this.speed=0;this.key='';this.set('pistola')}
 set(w){this.w=w;this.G=GUNS[w];const p=G[w];this.body.geometry=p.body;this.slide.visible=!!p.slide;if(p.slide)this.slide.geometry=p.slide;this.mag.visible=!!p.mag;if(p.mag)this.mag.geometry=p.mag;this.mano.pose(AGARRE[w]);if(AGARRE[w].apoyo)this.otra.pose(AGARRE[w].apoyo);this.muz.set(...this.G.muz);this.laser.position.copy(this.muz);this.flash.position.copy(this.muz);this.rel=0;this.cd=.2;this.pumpT=0;if(this.mags[w]===undefined)this.mags[w]=this.G.mag}
 golpea(){const G=this.G;this.rv+=G.sube*.0175*42;this.rw+=G.atras*50;this.ry+=(Math.random()-.5)*G.sube*.012}
 anim(dt){const G=this.G,f=this.dos?.6:1;this.mano.gatillo(this.tira||0);this.otra.visible=!!this.dos;this.sl=Math.max(0,this.sl-dt*(this.w==='escopeta'?2.4:14));const r=this.rel>0?1-this.rel/G.rel:0;
  // retroceso: muelle que recibe un empujón en cada tiro; en ráfaga se acumula. Solo mueve el arma que se ve, no la puntería
  for(let t=Math.min(dt,.1);t>0;t-=.008){const s=Math.min(t,.008);this.rv+=(-420*this.rx-26*this.rv)*s;this.rx+=this.rv*s;this.rw+=(-520*this.rz-32*this.rw)*s;this.rz+=this.rw*s}this.ry*=Math.exp(-dt*9);
  this.kickG.position.z=this.rz;this.kickG.position.y=this.rx*.05;this.kickG.rotation.y=this.ry;this.kickG.rotation.x=this.rx*f+(r?Math.sin(Math.PI*r)*.55:0);this.kickG.rotation.z=r?Math.sin(Math.PI*r)*(this.side==='left'?.4:-.4):0;
  const empty=G.back>0&&this.mags[this.w]===0&&this.rel<=.15;let b=G.back>0?(empty?1:Math.min(1,this.sl*2)):Math.sin(Math.PI*Math.min(1,this.sl*1.15));if(r>.85&&G.back>0)b=Math.sin((r-.85)/.15*Math.PI);this.slide.position.z=this.w==='escopeta'?Math.abs(G.back)*b:(G.back||0)*b;
  this.slide.rotation.x=0;this.slide.position.y=0;this.otra.position.z=this.w==='escopeta'?this.slide.position.z:0;if(this.w==='m79'&&r){const a=Math.sin(Math.PI*r)*.6;this.slide.rotation.x=-a;this.slide.position.set(0,-Math.sin(a)*.08*1,-.0)}else this.slide.position.x=0;
  if(this.w==='m79')this.mag.visible=r>.3&&r<.7;else if(this.mag.visible!==undefined&&r){const out=r<.45?r/.45:1-(r-.45)/.35;const o=Math.max(0,Math.min(1,out));this.mag.position.set(0,-o*.3,o*.05)}else this.mag.position.set(0,0,0)}
 draw(res){const g=this.G,m=this.mags[this.w],k=g.melee?'':this.rel>0?'···':m+'/'+(res===Infinity?'∞':res),key=this.w+k;if(key===this.key)return;this.key=key;const x=this.tex.ctx;x.clearRect(0,0,192,96);if(!g.melee){x.fillStyle='rgba(10,11,12,.72)';x.fillRect(0,0,192,96);x.textAlign='center';x.fillStyle=m===0?'#ff5a3a':'#eee9df';x.font='800 50px system-ui';x.fillText(k,96,54);x.font='600 20px system-ui';x.fillText(this.rel>0?'Recargando':g.n,96,84)}this.tex.needsUpdate=true}
}
