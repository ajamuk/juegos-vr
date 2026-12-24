import * as T from 'three';
import {build,box,cyl,canvasTex} from './util.js';
const H=Math.PI/2;
// daño por bala, cadencia (s), cargador, reserva, recarga (s), nivel en que se consigue
export const GUNS={
 pistola:{n:'Pistola',dmg:32,cd:.17,mag:12,res:Infinity,rel:.9,lvl:1,sp:.004,pel:1,muz:[0,.045,-.21],vib:.5},
 machete:{n:'Machete',dmg:75,cd:.38,mag:Infinity,res:Infinity,rel:0,lvl:1,melee:true,muz:[0,.02,-.62],vib:.8},
 escopeta:{n:'Escopeta',dmg:24,cd:.65,mag:6,res:30,rel:1.5,lvl:2,sp:.055,pel:9,muz:[0,.03,-.62],vib:1},
 subfusil:{n:'Subfusil',dmg:20,cd:.085,mag:32,res:160,rel:1.3,lvl:3,sp:.018,pel:1,auto:true,muz:[0,.045,-.4],vib:.35},
 lanzagranadas:{n:'Lanzagranadas',dmg:260,cd:.7,mag:3,res:9,rel:1.8,lvl:4,nade:true,muz:[0,.04,-.5],vib:1}};
export const ORDER=Object.keys(GUNS);
const M='#5f666d',D='#2b2e32',Wd='#7a4a2a';
const geo={
 pistola:build([[box(.032,.04,.22),M,0,.045,-.1],[box(.03,.025,.17),D,0,.015,-.08],[box(.03,.12,.05),Wd,0,-.045,.005,-.25],[box(.008,.035,.05),D,0,-.012,-.055],[box(.006,.014,.01),'#ff5a3a',0,.072,-.2,0,0,0,3]]),
 machete:build([[box(.03,.036,.15),Wd,0,0,.02],[box(.05,.06,.02),D,0,0,-.06],[box(.006,.065,.42),'#b9c2c8',0,.008,-.27],[box(.006,.045,.14),'#b9c2c8',0,.022,-.53,.12],[box(.007,.03,.25),'#7a1512',0,-.01,-.38]]),
 escopeta:build([[cyl(.015,.015,.55,8),M,0,.045,-.34,H],[cyl(.014,.014,.45,8),D,0,.012,-.29,H],[box(.045,.05,.17),Wd,0,.01,-.27],[box(.04,.07,.2),D,0,.025,-.02],[box(.035,.1,.05),Wd,0,-.05,.05,-.4],[box(.035,.07,.2),Wd,0,.005,.18,.12]]),
 subfusil:build([[box(.042,.065,.27),D,0,.04,-.08],[cyl(.013,.013,.16,8),M,0,.045,-.3,H],[box(.03,.11,.045),D,0,-.045,.01,-.2],[box(.024,.19,.035),M,0,-.08,-.13,.12],[box(.014,.03,.18),M,0,.05,.13],[box(.014,.09,.02),M,0,.02,.22],[box(.02,.02,.05),'#ff5a3a',0,.085,-.05,0,0,0,2]]),
 lanzagranadas:build([[cyl(.038,.038,.3,10),'#4d6a4a',0,.04,-.34,H],[cyl(.065,.065,.13,10),D,0,.04,-.11,H],[box(.035,.12,.045),D,0,-.05,.03,-.25],[box(.03,.05,.22),Wd,0,.02,.12],[cyl(.042,.042,.03,10),'#ffb52a',0,.04,-.48,H]])};
const mat=new T.MeshLambertMaterial({vertexColors:true,emissive:'#20242a'});
export class Hand{ // lo que lleva una mano: modelo, láser, fogonazo y marcador de munición
 constructor(side){this.side=side;this.g=new T.Group();this.mesh=new T.Mesh(geo.pistola,mat);this.g.add(this.mesh);
  const lg=new T.BoxGeometry(.003,.003,1);lg.translate(0,0,-.5);this.laser=new T.Mesh(lg,new T.MeshBasicMaterial({color:'#ff4a30',transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false,fog:false}));this.g.add(this.laser);
  this.dot=new T.Mesh(new T.SphereGeometry(.012,8,6),new T.MeshBasicMaterial({color:'#ff6a4a',fog:false}));this.g.add(this.dot);
  this.flash=new T.Mesh(new T.IcosahedronGeometry(.07,0),new T.MeshBasicMaterial({color:'#ffd76a',transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,fog:false}));this.flash.visible=false;this.g.add(this.flash);
  this.tex=canvasTex(192,96);this.label=new T.Mesh(new T.PlaneGeometry(.1,.05),new T.MeshBasicMaterial({map:this.tex,transparent:true,fog:false}));this.label.position.set(side==='left'?.09:-.09,.075,.02);this.label.rotation.x=-.5;this.g.add(this.label);
  this.muz=new T.Vector3();this.mags={};this.cd=0;this.rel=0;this.kick=0;this.prev=new T.Vector3();this.speed=0;this.key='';this.set('pistola')}
 set(w){this.w=w;this.G=GUNS[w];this.mesh.geometry=geo[w];this.muz.set(...this.G.muz);this.laser.position.copy(this.muz);this.flash.position.copy(this.muz);this.rel=0;this.cd=.15;if(this.mags[w]===undefined)this.mags[w]=this.G.mag}
 draw(res){const g=this.G,m=this.mags[this.w],k=g.melee?'':this.rel>0?'···':m+'/'+(res===Infinity?'∞':res),key=this.w+k;if(key===this.key)return;this.key=key;const x=this.tex.ctx;x.clearRect(0,0,192,96);if(!g.melee){x.fillStyle='rgba(18,13,20,.8)';x.fillRect(0,0,192,96);x.textAlign='center';x.fillStyle=m===0?'#ff6a4a':'#f6ead8';x.font='900 52px system-ui';x.fillText(k,96,56);x.font='600 20px system-ui';x.fillText(this.rel>0?'Recargando':g.n,96,84)}this.tex.needsUpdate=true}
}
