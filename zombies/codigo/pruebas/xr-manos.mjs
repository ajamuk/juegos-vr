import {go,watch} from './lib.mjs';import fs from 'fs';const modo=process.argv[2]||'mandos',PT=+process.argv[3]||8330,b=await go(PT),c=await b.newContext({viewport:{width:1100,height:550}});await c.addInitScript(fs.readFileSync('node_modules/iwer/build/iwer.min.js','utf8')+`;window.__dev=new IWER.XRDevice(IWER.metaQuest3);__dev.installRuntime({forceInstall:true});__dev.stereoEnabled=true;`);
const p=await c.newPage();watch(p);await p.goto(`http://localhost:${PT}/?test`);await p.waitForFunction(()=>window.__g,null,{timeout:40000});
await p.evaluate(m=>{const q=(o,x,y,z)=>{const e=[x,y,z].map(v=>v*Math.PI/360),[a,b,c]=e.map(Math.cos),[s,t,u]=e.map(Math.sin);o.quaternion.set(s*b*c+a*t*u,a*t*c-s*b*u,a*b*u-s*t*c,a*b*c+s*t*u)};window.__q=q;window.__w=ms=>new Promise(r=>setTimeout(r,ms));__dev.position.set(0,1.6,.1);window.__D=m==='manos'?__dev.hands:__dev.controllers;if(m==='manos')__dev.primaryInputMode='hand';__D.right.position.set(.14,1.38,-.32);__D.left.position.set(-.2,1.32,-.3)},modo);
await p.waitForTimeout(300);await p.click('#vr',{timeout:20000});
await p.evaluate(()=>{const G=__g,o=G.renderer.render.bind(G.renderer);let k=0;window.__full=0;G.renderer.render=(s,c)=>{if(window.__full||k++%12===0)o(s,c)};window.__foto=async()=>{window.__full=1;await __w(1300);};});await p.waitForTimeout(2500);
const foto=async n=>{await p.evaluate(()=>__foto());await p.screenshot({path:`/tmp/${modo}_${n}.jpg`,type:'jpeg'});await p.evaluate(()=>{window.__full=0})};
console.log(modo,JSON.stringify(await p.evaluate(()=>({xr:__g.renderer.xr.isPresenting,on:[__g.hands.left.on,__g.hands.right.on],sin:__g.hands.right.sin,perdida:__g.hands.right.perdida,v:__g.hands.right.g.visible}))));
await p.evaluate(async()=>{__g.g.mode;__g.save.max=10;__g.start(6);await __w(1500);__g.horde.list.length=0;__g.g.next=1e9;__g.hands.right.set('pistola')});
const est=()=>p.evaluate(()=>{const G=__g,h=G.hands.right,f=new G.camera.position.constructor(0,0,-1).applyQuaternion(h.g.quaternion);return JSON.stringify({w:h.w,dos:h.dos,apoya:!!G.hands.left.apoya,pos:h.g.position.toArray().map(v=>+v.toFixed(3)),dir:f.toArray().map(v=>+v.toFixed(2)),curva:h.curva|0,tira:h.tira,tiros:G.g.shots,modo:G.g.mode,izqV:G.hands.left.g.visible})});
console.log('pistola',await est());await foto('1');
if(modo==='mandos'){
 await p.evaluate(async()=>{__g.hands.right.set('ak');__D.right.position.set(.12,1.36,-.2);__D.left.position.set(.08,1.36,-.44);await __w(600)});console.log('dos',await est());await foto('2');
 await p.evaluate(async()=>{__D.left.position.set(-.04,1.44,-.44);await __w(500);__D.right.updateButtonValue('trigger',1);await __w(500);__D.right.updateButtonValue('trigger',0)});console.log('dirige',await est());
 await p.evaluate(async()=>{__D.left.position.set(-.35,1.2,-.3);await __w(500)});console.log('suelta',await est());
 await p.evaluate(async()=>{__q(__D.left,50,0,0);__D.left.position.set(-.15,1.35,-.35);await __w(400)});await foto('3');
}else{
 for(const id of ['default','point','pinch'])console.log(id,await p.evaluate(async i=>{__D.right.poseId=i;await __w(700);return __g.hands.right.curva|0},id),await est());
 await p.evaluate(async()=>{__D.right.poseId='default';__D.right.updatePinchValue(1);await __w(600);__D.right.updatePinchValue(0);await __w(400)});console.log('pellizco',await est());
 await p.evaluate(async()=>{const m0=__g.hands.right.mags.pistola;__g.hands.right.mags.pistola=3;__q(__D.right,70,0,0);await __w(900);window.__rel=__g.hands.right.rel;__q(__D.right,0,0,0);await __w(300)});console.log('recarga',await p.evaluate(()=>__rel));
 await p.evaluate(async()=>{__D.right.position.set(.2,1.45,.1);await __w(500);__D.right.position.set(.14,1.38,-.32);await __w(500)});console.log('hombro',await est());
 await p.evaluate(async()=>{__g.hands.right.set('ak');__D.right.position.set(.12,1.36,-.2);await __w(300);__D.left.position.set(.08,1.42,-.46);await __w(900)});console.log('dos',await est());await foto('2');
 await p.evaluate(async()=>{__D.left.position.set(-.2,1.8,-.3);__D.right.position.set(.2,1.8,-.3);await __w(4000)});console.log('arriba',await est());}
await b.close();process.exit()
