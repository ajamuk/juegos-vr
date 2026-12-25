// Herramienta: cierra los dedos sobre la geometría de cada arma hasta tocarla y escribe las poses
import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import {loadTex} from './util.js';import {GUNS,ORDER,Hand,initGuns,piezas} from './guns.js';import {preparaMano,Mano,DEDOS} from './mano.js';import {cargaEquipo} from './equipo.js';import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const V=T.Vector3,D2=Math.PI/180;
const SEM={"p": [0.0336, -0.0207, 0.0891], "q": [0.1331, 0.0165, -0.6057, 0.7843], "thumb": [-10.5, 33.6, 30.4, 11.5], "index": [-0.3, -4.8, 54.2, 27], "index2": [4.1, 11.4, 74, 38.1], "middle": [0.1, 61.7, 70.1, 38.6], "ring": [4.5, 70.3, 52.3, 20.9], "pinky": [-6.6, 68.9, 37.6, 18.9], "apoyo": {"p": [0.0826, 0.0204, -0.2167], "q": [0.3744, -0.0191, 0.9, -0.2226], "thumb": [8.1, -4.9, 8.6, 44.4], "index": [4.5, -1.1, 22.1, 5.8], "middle": [3.1, 20.9, 50.4, 6.2], "ring": [2.2, 35.8, 50.5, 17.4], "pinky": [2.9, 30.3, 50.6, 31]}, "fg": [0, 0.055, -0.28]};
const GR={ // t: punto del gatillo; m: altura del centro del puño; r: giro de la muñeca (cabeceo, guiñada, alabeo); pulgar: dónde se apoya
 pistola:{we:[.003,.027,.05],t:[0,.0225,-.043],c:[.025,-.026,.075],r:[14,-10,-90],pu:[-.0165,.032,-.03]},
 escopeta:{we:[.003,.05,.05],t:[0,.018,-.042],c:[.025,-.035,.075],r:[14,-10,-90],pu:[-.018,.015,-.02]},
 mp5:{we:[.003,.028,.047],t:[0,.026,-.038],c:[.025,-.027,.07],r:[14,-10,-90],pu:[-.018,.026,-.025]},
 ak:{we:[.003,.022,.05],t:[0,.021,-.04],c:[.025,-.03,.075],r:[14,-10,-90],pu:[-.018,.02,-.02]},
 m79:{we:[.003,.06,.055],t:[0,.02,-.039],c:[.025,-.035,.075],r:[14,-10,-90],pu:[-.018,.015,-.02]},
 machete:{we:[.004,.03,.005],c:[.03,.068,.075],r:[-58,0,-90],pu:[-.014,.0,-.005],mango:1}};
// mano de apoyo (la izquierda, calculada como derecha en el espejo)
const AP={escopeta:[0,.042,-.42],mp5:[0,.1,-.215],ak:[0,.052,-.29],m79:[0,.045,-.29],pistola:null};
const q=new URLSearchParams(location.search),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1500,900);r.autoClear=false;document.body.append(r.domElement);r.toneMapping=T.ACESFilmicToneMapping;const s=new T.Scene();s.background=new T.Color('#70757c');s.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture;s.environmentIntensity=1.6;
await loadTex();await cargaEquipo(r);preparaMano();initGuns();const P=piezas(),out={},w=q.get('w')||'pistola';
function campo(w,espejo){const p=P[w],l=[p.body,p.slide,w==='m79'?null:p.mag].filter(Boolean).map(g=>{g=g.clone();for(const a of Object.keys(g.attributes))if(a!=='position')g.deleteAttribute(a);return g.index?g.toNonIndexed():g}),g=mergeGeometries(l);if(espejo){g.scale(-1,1,1);const a=g.attributes.position.array;for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){const t=a[i+3+k];a[i+3+k]=a[i+6+k];a[i+6+k]=t}}
 const b=new MeshBVH(g),h={},tr=new T.Triangle(),n=new V(),po=g.attributes.position;return p=>{b.closestPointToPoint(p,h);const f=(b.geometry.index?b.geometry.index.getX(h.faceIndex*3):h.faceIndex*3),ix=k=>b.geometry.index?b.geometry.index.getX(h.faceIndex*3+k):f+k;tr.a.fromBufferAttribute(po,ix(0));tr.b.fromBufferAttribute(po,ix(1));tr.c.fromBufferAttribute(po,ix(2));tr.getNormal(n);const s=n.dot(new V().subVectors(p,h.point));return s<-1e-6?-h.distance:h.distance}}

// Ajuste global de muñeca y dedos: contacto sin atravesar, dedos naturales, índice al gatillo y pulgar en su sitio
let sem=7;const rnd=()=>{sem=(sem*16807)%2147483647;return sem/2147483647},gau=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.2832*rnd());
function resuelve(w,g,apoyo){const d=campo(w,apoyo),m=new Mano(),P0=new V(...g.c),Q0=new T.Quaternion(),SE=g.t?SEM:null;if(SE){g={...g,c:[SE.p[0],SE.p[1]+(g.we[1]-.022),SE.p[2]+(g.we[2]-.05)],M:SE.q};P0.set(...g.c)}
 if(g.M)Q0.fromArray(g.M);else{const e=new T.Quaternion().setFromEuler(new T.Euler(0,0,g.r[2]*D2));Q0.setFromEuler(new T.Euler(g.r[0]*D2,g.r[1]*D2,0,'YXZ')).multiply(e)}
 const F=g.t?['middle','ring','pinky']:['index','middle','ring','pinky'],RA=[.0092,.0082,.0072],NA=apoyo?[30,45,25]:g.mango?[62,88,48]:[45,72,38];
 const gi=apoyo?7:22,lim=[[-.05,.05],[-.05,.05],[-.05,.05],[-gi,gi],[-gi,gi],[-gi,gi]],ini=[0,0,0,0,0,0],esc=[.012,.012,.012,8,8,8];
 for(const f of F){lim.push([-10,10],[-5,92],[2,108],[2,70]);ini.push(0,NA[0]*.6,NA[1]*.6,NA[2]*.6);esc.push(3,15,15,10)}
 lim.push([-25,35],[-35,35],[-5,60],[-5,75]);ini.push(0,0,15,20);esc.push(10,10,10,10);
 if(g.t){lim.push([-14,14],[-5,85],[2,100],[2,55]);ini.push(0,25,40,20);esc.push(4,12,14,8)}
 if(SE)ini.splice(6,99,...SE.middle,...SE.ring,...SE.pinky,...SE.thumb,...SE.index);
 const a={p:[0,0,0],q:[0,0,0,1]},t=g.t&&new V(...g.t),pu=new V(...g.pu),we=g.we&&new V(...g.we),u=new V(),dq=new T.Quaternion(),de=new T.Euler();
 const pos=(n,x,y,z)=>u.set(x,y,z).applyMatrix4(m.b[n].matrixWorld);
 const monta=x=>{a.p=[P0.x+x[0],P0.y+x[1],P0.z+x[2]];dq.setFromEuler(de.set(x[3]*D2,x[4]*D2,x[5]*D2)).multiply(Q0);a.q=dq.toArray();let k=6;for(const f of F)a[f]=x.slice(k,k+=4);a.thumb=x.slice(k,k+=4);a.index=g.t?x.slice(k,k+4):a.index;m.pose(a);m.updateMatrixWorld(true)};
 const con=(v,r,k)=>v<r?(r-v)*40:Math.min(.05,v-r)*k;
 const dedo=(f,k)=>{let e=0;const L=DEDOS[f];for(let j=0;j<3;j++){const n=L[j+1],l=m.b[L[j+2]].position.length();for(const q of[.25,.6,1])e+=con(d(pos(n,0,0,-l*q)),RA[j],k)}return e};
 const J=x=>{monta(x);let e=(Math.abs(x[3])+Math.abs(x[4])+Math.abs(x[5]))*.0012+Math.hypot(x[0],x[1],x[2])*.3;
  for(const f of['index','middle','ring','pinky'])for(const z of[-.02,-.04,-.06])e+=con(d(pos(f+'-finger-metacarpal',0,-.004,z)),.0135,.9);
  e+=con(d(pos('thumb-metacarpal',0,0,-.02)),.013,.3)+con(d(pos('thumb-phalanx-proximal',0,0,0)),.012,.6);
  let k=6;const pv=[];for(const f of F){e+=dedo(f,1.6)+Math.abs(x[k])*.004+Math.abs(x[k+1]-NA[0])*.0006+Math.abs(x[k+2]-NA[1])*.0006+Math.abs(x[k+3]-x[k+2]*.55)*.0012;pv.push(x[k+1]+x[k+2]);const tx=pos(f+'-finger-tip',0,0,0).x;if(g.mango){const y=u.y;e+=Math.max(0,tx+.013)*4+Math.max(0,-.012-y)*4}else if(!apoyo)e+=Math.max(0,tx+.016)*3;k+=4}
  for(let i=1;i<pv.length;i++)e+=Math.abs(pv[i]-pv[i-1])*.0008;
  for(const[n,z,r]of[['thumb-phalanx-proximal',-.017,.0095],['thumb-phalanx-distal',0,.009],['thumb-phalanx-distal',-.014,.0085],['thumb-tip',0,.007]])e+=con(d(pos(n,0,0,z)),r,.5);e+=pos('thumb-tip',0,-.007,.004).distanceTo(pu)*4;k+=4;if(g.we){e+=Math.max(0,pos('thumb-tip',0,0,0).x+.012)*8;const c=pos('thumb-phalanx-proximal',0,0,0).clone().add(pos('index-finger-metacarpal',0,-.005,-.045)).multiplyScalar(.5);e+=c.distanceTo(we)*5}
  if(g.t){e+=pos('index-finger-tip',0,-.006,.008).distanceTo(u2.copy(t).add(LI))*8+dedo('index',0)*.35+Math.abs(x[k])*.003+Math.abs(x[k+3]-x[k+2]*.5)*.001}
  return e},u2=new V(),LI=new V(.002,0,-.006);
 let mejor=null,me=1e9;for(let v=0;v<3;v++){let x=ini.map((q,i)=>q+(v?gau()*esc[i]*.7:0)),e=J(x),sg=1;for(let i=0;i<+(q.get('n')||5000);i++){const uno=rnd()<.6,pick=rnd()*x.length|0,y=x.map((q,j)=>Math.min(lim[j][1],Math.max(lim[j][0],(uno?(j===pick||(j>=6&&pick>=6&&(j-6>>2)===(pick-6>>2))):rnd()<.4)?q+gau()*esc[j]*sg:q))),n=J(y);if(n<e){e=n;x=y;sg=Math.min(1.5,sg*1.12)}else sg=Math.max(.012,sg*.985)}if(e<me){me=e;mejor=x}}
 monta(mejor);console.log(w,apoyo?'apoyo':'',me.toFixed(3),mejor.slice(0,6).map(v=>v.toFixed(3)).join(' '));
 if(g.t){a.index2=a.index.slice();const k=mejor.length-4;LI.z=.005;let b=a.index.slice(),c=1e9;const ix=a.index.slice();for(let i=0;i<1200;i++){const y=b.map((v,j)=>Math.max(lim[k+j][0],Math.min(lim[k+j][1],v+gau()*6*(1-i/1200))));a.index=y;m.pose(a);m.updateMatrixWorld(true);const e=pos('index-finger-tip',0,-.006,.008).distanceTo(u2.copy(t).add(LI))+Math.abs(y[0]-ix[0])*.0002+Math.abs(y[3]-y[2]*.5)*.00005;if(e<c){c=e;b=y}}a.index=ix;a.index2=b}
 const R=v=>v.map(z=>+z.toFixed(1)),o={p:a.p.map(v=>+v.toFixed(4)),q:a.q.map(v=>+v.toFixed(4))};for(const f of['thumb','index','index2','middle','ring','pinky'])if(a[f])o[f]=R(a[f]);return o}
const vis=q.get('w')?q.get('w').split(','):ORDER;window.__res={};const h=new Hand('right');
for(const w of vis){__res[w]=resuelve(w,GR[w])}
for(const w in AP)if(AP[w]&&__res[w]){const c=AP[w],f=new V(-.3,.4,-.86).normalize(),dor=new V(.3,-.95,0),x=new V(),z=f.clone().negate();x.crossVectors(dor,z).normalize();dor.crossVectors(z,x).normalize(); // dedos hacia delante y al otro lado, dorso hacia abajo; en el espejo la mano derecha apoya
 const M4=new T.Matrix4().makeBasis(x,dor,z),qq=new T.Quaternion().setFromRotationMatrix(M4),P0=new V(...c).addScaledVector(f,-.085).addScaledVector(dor,.03);__res[w].apoyo=resuelve(w,{M:qq.toArray(),c:P0.toArray(),pu:[.024,c[1]+.012,c[2]-.03]},true);__res[w].fg=c}
s.add(h.g);h.laser.visible=h.dot.visible=h.label.visible=false;r.setScissorTest(true);let i=0;
for(const w of vis){h.set(w);h.mano.pose(__res[w]);let ap=null;if(__res[w].apoyo){ap=new Mano(true);ap.pose(__res[w].apoyo);s.add(ap)}
 for(const p of[[-.42,.1,.12],[.42,.12,.16],[-.02,.3,.42]]){const c=new T.PerspectiveCamera(__res[w].apoyo?52:32,500/300,.01,9),z=__res[w].apoyo?-.13:-.02;c.position.set(p[0],p[1],p[2]+z);c.lookAt(0,.01,z);const x=(i%3)*500,y=(2-(i/3|0))*300;r.setViewport(x,y,500,300);r.setScissor(x,y,500,300);r.clear();r.render(s,c);i++}if(ap)s.remove(ap)}
window.__i=JSON.stringify(__res);document.title='ok';
