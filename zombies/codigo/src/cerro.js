// Cerro de los Ángeles: Monumento al Sagrado Corazón (pedestal escalonado con grupos de figuras y Cristo con los brazos abiertos) y la ermita
import * as T from 'three';
import {P,join,box,cyl,sph,perfil,TX} from './util.js';
const H=Math.PI/2,Bx=(w,h,d,x,y,z,o)=>P(box(w,h,d),{x,y,z,...o});
const pi={c:'#cfc6b2',t:TX.piedra,s:2.6,k:.16},pi2={c:'#b8ae98',t:TX.piedra,s:2.2,k:.1},fig={c:'#d9d2c2',r:.8,k:.2,liso:1};
const persona=(x,y,z,h,ry=0)=>[P(cyl(.13*h,.24*h,.72*h,9),{x,y:y+.36*h,z,ry,...fig}),P(new T.SphereGeometry(.105*h,10,8),{x,y:y+.83*h,z,...fig}),P(cyl(.05*h,.17*h,.14*h,9),{x,y:y+.72*h,z,...fig})];
export function monumento(){const l=[];
 for(let i=0;i<7;i++)l.push(Bx(30-i*2.2,.42,24-i*2.2,0,.21+i*.42,0,i%2?pi:pi2));
 l.push(Bx(13,4.6,9,0,5.2,0,pi),Bx(13.8,.5,9.8,0,7.7,0,pi2),Bx(6.4,3,6.4,0,9.3,0,pi),Bx(5.2,11,5.2,0,16,0,pi),Bx(5.7,.5,5.7,0,12,0,pi2),Bx(6,.7,6,0,21.7,0,pi2),Bx(4.6,1.1,4.6,0,22.5,0,pi));
 for(const k of[-1,1])l.push(Bx(1.1,10,.5,k*1.7,16,2.6,pi2),Bx(4,3.6,6,k*8.2,4.6,1,pi),Bx(4.5,.35,6.5,k*8.2,6.5,1,pi2));
 l.push(P(perfil([[-1.1,0],[1.1,0],[1.1,2.4],[0,3.5],[-1.1,2.4]],.3,.02).rotateY(H),{y:3,z:4.5,c:'#0a0b0d'}));
 // grupos de figuras a los lados
 for(const k of[-1,1])for(let i=0;i<7;i++)l.push(...persona(k*(6.9+(i%3)*1.25),6.65,3.2-(i/3|0)*1.5-(i%2)*.4,2.6+(i*7%4)*.18));
 // Cristo
 const y=23;l.push(P(cyl(1.0,1.75,6.2,14),{y:y+3.1,...fig}),P(cyl(.62,1.12,2.4,14),{y:y+7.2,...fig}),P(cyl(.3,.75,.7,12),{y:y+8.6,...fig}),P(new T.SphereGeometry(.68,14,12),{y:y+9.6,...fig}),P(new T.SphereGeometry(.7,12,10),{y:y+9.62,z:-.18,...fig,c:'#b5ac98'}));
 for(const k of[-1,1]){l.push(P(cyl(.26,.5,3.5,10),{x:k*2.1,y:y+7.75,z:.35,rz:-k*(H-.18),ry:0,...fig}),P(box(.75,.2,.35),{x:k*3.95,y:y+8.05,z:.35,rz:k*.2,...fig}),P(perfil([[-.1,0],[1.6,.25],[1.5,-.5],[.3,-2.4],[-.1,-2.6]],.35,.05).rotateY(-H),{x:k*1.0,y:y+7.6,z:.2,ry:k<0?Math.PI:0,...fig}))}
 // focos en la base
 for(const x of[-9,-3,3,9])l.push(Bx(.6,.4,.4,x,3.3,8.4,{c:'#25282a'}),Bx(.5,.3,.05,x,3.35,8.2,{c:'#fff0c8',k:5}));
 return join(l)}
export function ermita(){const la={c:'#b98f74',t:TX.ladrillo,s:2.4},re={c:'#cfc4ae',t:TX.revoque,s:3},te={c:'#a8705a',t:TX.teja,s:2.4},l=[];
 l.push(Bx(11,8,22,0,4,0,re),Bx(11.4,1,22.4,0,.5,0,{c:'#a39b8b',t:TX.piedra,s:2}),Bx(11.6,.4,22.6,0,8.1,0,la));for(const k of[-1,1])l.push(P(box(6.6,.16,22.8),{x:k*2.8,y:9.35,rz:-k*.42,...te}));
 l.push(P(perfil([[-5.5,0],[5.5,0],[0,2.6]],.4,0),{y:8.1,z:11,...re}),Bx(9,6,9,0,10.5,-5,la),Bx(9.5,.4,9.5,0,13.6,-5,re),P(cyl(3.6,3.8,2.2,16),{y:14.8,z:-5,...la}),P(new T.SphereGeometry(3.9,18,9,0,6.3,0,H),{y:15.8,z:-5,c:'#4a535c',t:TX.hormigon,s:2,liso:1}),P(cyl(.7,.8,1.6,10),{y:20.2,z:-5,...re}),P(new T.ConeGeometry(.95,1.4,10),{y:21.6,z:-5,c:'#4a535c'}),Bx(.1,1.6,.1,0,22.9,-5,{c:'#15171a'}),Bx(.8,.1,.1,0,23.1,-5,{c:'#15171a'}));
 for(const k of[-1,1])l.push(Bx(3,13,3,k*5.2,6.5,11.2,la),Bx(3.4,.35,3.4,k*5.2,10,11.2,re),Bx(3.4,.35,3.4,k*5.2,13,11.2,re),P(new T.ConeGeometry(2.3,3.6,4),{x:k*5.2,y:15,z:11.2,ry:H/2,c:'#4a535c'}),Bx(1,1.9,.1,k*5.2,11.5,12.72,{c:'#07080a'}));
 l.push(P(perfil([[-1.3,0],[1.3,0],[1.3,2.4],[0,3.5],[-1.3,2.4]],.3,.02).rotateY(H),{y:0,z:11.2,c:'#2a1c12'}),P(cyl(.9,.9,.2,16),{y:6.2,z:11.1,rx:H,c:'#d8893e',k:.8}));return join(l)}
