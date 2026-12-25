import * as T from 'three';
import {Mano} from './mano.js';
import {EQ} from './equipo.js';
import {AGARRE} from './agarres.js';
import {P,join,cyl,mat,canvasTex} from './util.js';
const H=Math.PI/2;
// daño por bala, cadencia (s), cargador, reserva, recarga (s), nivel en que se consigue
export const GUNS={
 pistola:{n:'Glock 17',dmg:34,cd:.15,mag:17,res:Infinity,rel:1.1,lvl:1,sp:.004,pel:1,muz:[0,.057,-.151],vib:[[1,90],[.4,70,95]],back:.036,sube:13,atras:.05},
 machete:{n:'Machete',dmg:80,cd:.38,mag:Infinity,res:Infinity,rel:0,lvl:1,melee:true,muz:[0,0,-.525],sube:0,atras:0},
 escopeta:{n:'Mossberg 500',dmg:26,cd:.72,mag:6,res:30,rel:1.7,lvl:2,sp:.05,pel:9,muz:[0,.078,-.685],vib:[[1,170],[.6,110,175],[.7,45,290],[.9,60,430]],back:-.075,sube:21,atras:.11},
 mp5:{n:'MP5',dmg:23,cd:.08,mag:30,res:180,rel:1.4,lvl:3,sp:.016,pel:1,auto:true,muz:[0,.109,-.313],vib:[[.85,75]],back:.03,sube:3.4,atras:.02},
 ak:{n:'AKM',dmg:46,cd:.11,mag:30,res:120,rel:1.7,lvl:4,sp:.02,pel:1,auto:true,muz:[0,.068,-.6],vib:[[1,105]],back:.05,sube:6,atras:.036},
 m79:{n:'M79',dmg:300,cd:.8,mag:1,res:12,rel:1.5,lvl:5,nade:true,muz:[0,.085,-.447],vib:[[1,200],[.55,140,205]],back:0,sube:19,atras:.1}};
export const ORDER=Object.keys(GUNS);
// granada de 40 mm de la M79, lo único que sigue hecho a mano
const granada=()=>join([P(cyl(.02,.02,.05,18),{c:'#4d5a32',r:.5,rx:-H,y:.085,z:-.1}),P(new T.SphereGeometry(.02,14,8,0,6.3,0,H),{c:'#c9a23a',m:.7,r:.35,rx:-H,y:.085,z:-.125,liso:1}),P(cyl(.0205,.0205,.012,18),{c:'#b08a3a',m:.9,r:.3,rx:-H,y:.085,z:-.072})]);
let G=null;
let gm;export const piezas=()=>G;export function initGuns(){G=EQ.g;G.m79.mag=granada();gm=mat('Standard');gm.envMapIntensity=2.2}
export class Hand{ // lo que lleva una mano: arma con piezas móviles, guante, láser, fogonazo y munición
 constructor(side){this.side=side;this.g=new T.Group();this.kickG=new T.Group();this.g.add(this.kickG);this.body=new T.Mesh(G.pistola.body,gm);this.slide=new T.Mesh(G.pistola.slide,gm);this.mag=new T.Mesh(G.pistola.mag,gm);this.mano=new Mano(side==='left');this.otra=new Mano(side!=='left');this.otra.visible=false;this.kickG.add(this.body,this.slide,this.mag,this.mano,this.otra);for(const m of this.kickG.children)m.frustumCulled=false;
  const lg=new T.BoxGeometry(.0022,.0022,1);lg.translate(0,0,-.5);this.laser=new T.Mesh(lg,new T.MeshBasicMaterial({color:'#ff2a18',transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false,fog:false}));this.g.add(this.laser);
  this.dot=new T.Mesh(new T.SphereGeometry(.01,8,6),new T.MeshBasicMaterial({color:'#ff5a3a',fog:false}));this.g.add(this.dot);
  const ft=canvasTex(128,128,(x)=>{const g=x.createRadialGradient(64,64,2,64,64,62);g.addColorStop(0,'#fff');g.addColorStop(.2,'#ffe9a8');g.addColorStop(.45,'rgba(255,150,40,.6)');g.addColorStop(1,'rgba(255,90,10,0)');x.fillStyle=g;x.beginPath();for(let i=0;i<22;i++){const a=i/22*6.283,r=i%2?22:62-Math.random()*22;x.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}x.fill()});
  this.flash=new T.Group();const fm=new T.MeshBasicMaterial({map:ft,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide,color:'#ffffff'});const p1=new T.Mesh(new T.PlaneGeometry(.26,.26),fm),p2=new T.Mesh(new T.PlaneGeometry(.34,.14),fm),p3=p2.clone();p2.rotation.set(H,0,H);p2.position.z=-.1;p3.rotation.set(0,H,0);p3.position.z=-.1;this.flash.add(p1,p2,p3);this.flash.visible=false;this.g.add(this.flash);
  this.tex=canvasTex(192,96);this.label=new T.Mesh(new T.PlaneGeometry(.075,.0375),new T.MeshBasicMaterial({map:this.tex,transparent:true,fog:false}));this.label.position.set(side==='left'?.07:-.07,.075,.03);this.label.rotation.x=-.45;this.g.add(this.label);
  this.muz=new T.Vector3();this.mags={};this.cd=0;this.rel=0;this.rx=this.rv=this.rz=this.rw=this.ry=0;this.sl=0;this.prev=new T.Vector3();this.speed=0;this.key='';this.set('pistola')}
 set(w){this.w=w;this.G=GUNS[w];const p=G[w],m=EQ.m[w];this.body.material=this.slide.material=m;this.mag.material=w==='m79'?gm:m;this.body.geometry=p.body;this.slide.visible=!!p.slide;if(p.slide)this.slide.geometry=p.slide;this.mag.visible=!!p.mag;if(p.mag)this.mag.geometry=p.mag;this.mano.pose(AGARRE[w]);if(AGARRE[w].apoyo)this.otra.pose(AGARRE[w].apoyo);this.muz.set(...this.G.muz);this.laser.position.copy(this.muz);this.flash.position.copy(this.muz);this.rel=0;this.cd=.2;this.pumpT=0;if(this.mags[w]===undefined)this.mags[w]=this.G.mag}
 golpea(){const G=this.G;this.rv+=G.sube*.0175*42;this.rw+=G.atras*50;this.ry+=(Math.random()-.5)*G.sube*.012}
 anim(dt){const G=this.G,f=this.dos?.6:1;this.mano.gatillo(this.tira||0);this.otra.visible=!!this.dos;this.sl=Math.max(0,this.sl-dt*(this.w==='escopeta'?2.4:14));const r=this.rel>0?1-this.rel/G.rel:0;
  // retroceso: muelle que recibe un empujón en cada tiro; en ráfaga se acumula. Solo mueve el arma que se ve, no la puntería
  for(let t=Math.min(dt,.1);t>0;t-=.008){const s=Math.min(t,.008);this.rv+=(-420*this.rx-26*this.rv)*s;this.rx+=this.rv*s;this.rw+=(-520*this.rz-32*this.rw)*s;this.rz+=this.rw*s}this.ry*=Math.exp(-dt*9);
  this.kickG.position.z=this.rz;this.kickG.position.y=this.rx*.05;this.kickG.rotation.y=this.ry;this.kickG.rotation.x=this.rx*f+(r?Math.sin(Math.PI*r)*.55:0);this.kickG.rotation.z=r?Math.sin(Math.PI*r)*(this.side==='left'?.4:-.4):0;
  const empty=G.back>0&&this.mags[this.w]===0&&this.rel<=.15;let b=G.back>0?(empty?1:Math.min(1,this.sl*2)):Math.sin(Math.PI*Math.min(1,this.sl*1.15));if(r>.85&&G.back>0)b=Math.sin((r-.85)/.15*Math.PI);this.slide.position.z=this.w==='escopeta'?Math.abs(G.back)*b:(G.back||0)*b;
  this.slide.rotation.x=0;this.slide.position.y=0;this.otra.position.z=this.w==='escopeta'?this.slide.position.z:0;if(this.w==='m79'&&r){const a=Math.sin(Math.PI*r)*.6,c=Math.cos(a),k=Math.sin(a);this.slide.rotation.x=-a;this.slide.position.set(0,.045-(.045*c-.19*k),-.19-(-.045*k-.19*c))}else this.slide.position.x=0;
  if(this.w==='m79')this.mag.visible=r>.3&&r<.7;else if(this.mag.visible!==undefined&&r){const out=r<.45?r/.45:1-(r-.45)/.35;const o=Math.max(0,Math.min(1,out));this.mag.position.set(0,-o*.3,o*.05)}else this.mag.position.set(0,0,0)}
 draw(res){const g=this.G,m=this.mags[this.w],k=g.melee?'':this.rel>0?'···':m+'/'+(res===Infinity?'∞':res),key=this.w+k;if(key===this.key)return;this.key=key;const x=this.tex.ctx;x.clearRect(0,0,192,96);if(!g.melee){x.fillStyle='rgba(10,11,12,.72)';x.fillRect(0,0,192,96);x.textAlign='center';x.fillStyle=m===0?'#ff5a3a':'#eee9df';x.font='800 50px system-ui';x.fillText(k,96,54);x.font='600 20px system-ui';x.fillText(this.rel>0?'Recargando':g.n,96,84)}this.tex.needsUpdate=true}
}
