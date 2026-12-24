// Coloca cada arma en la mano real: mandos (empuñadura + rayo) o manos sin mandos (articulaciones de WebXR).
// Todo se calcula en el espacio del soporte de la cámara (rig).
import * as T from 'three';
import {AGARRE} from './agarres.js';
const V=T.Vector3,D=Math.PI/180,X=new V(1,0,0);
// Gatillo real del mando de las Pico 4, medido en el espacio de agarre (modelo de @webxr-input-profiles); x cambia de signo en el izquierdo
const GATILLO=new V(.0065,-.004,-.036);
// Gatillo de cada arma, en el espacio del arma
const TG={pistola:[0,.0225,-.043],escopeta:[0,.018,-.042],mp5:[0,.026,-.038],ak:[0,.021,-.04],m79:[0,.02,-.039]};
export const largo=w=>!!AGARRE[w]?.apoyo;
const a=new V(),b=new V(),c=new V(),q=new T.Quaternion(),r=new T.Quaternion(),qa=new T.Quaternion(),m=new T.Matrix4(),n=new T.Matrix4(),uno=new V(1,1,1);
const muneca=(w,izq)=>{const g=AGARRE[w],k=izq?-1:1;return n.compose(a.set(g.p[0]*k,g.p[1],g.p[2]),q.set(g.q[0],g.q[1]*k,g.q[2]*k,g.q[3]),uno)};
const j=(h,k)=>h.hand.joints[k],visto=o=>o&&o.visible!==false;
const flex=(h,k1,k2)=>{const p=j(h,k1),t=j(h,k2);if(!visto(p)||!visto(t))return 0;a.set(0,0,-1).applyQuaternion(p.quaternion);b.set(0,0,-1).applyQuaternion(t.quaternion);return a.angleTo(b)/D};
// posición de la palma, para saber si agarra el guardamanos del arma de la otra mano
export function palma(h,o){if(h.sin){const p=j(h,'middle-finger-metacarpal'),t=j(h,'middle-finger-phalanx-proximal');if(!visto(p)||!visto(t))return null;return o.copy(p.position).add(t.position).multiplyScalar(.5)}return h.grip.visible?o.copy(h.grip.position):h.ray.visible?o.copy(h.ray.position):null}
const P=new V(),Qg=new T.Quaternion(),G=new V(),F=new V();
export function coloca(h,dt,ang){ // devuelve false si se ha perdido el seguimiento
 const izq=h.side==='left',w=h.w,g=h.g;let suave=1;
 if(h.sin){const m0=j(h,'wrist');if(!visto(m0))return false;m.compose(m0.position,m0.quaternion,uno).multiply(muneca(w,izq).invert());m.decompose(P,Qg,c);Qg.multiply(r.setFromAxisAngle(X,ang*D));
  const t=flex(h,'index-finger-phalanx-proximal','index-finger-phalanx-distal');h.curva=t;h.tira=Math.min(1,Math.max(0,(t-20)/50));
  // filtro: quita el temblor cuando la mano está quieta y no retrasa los giros rápidos
  const giro=g.quaternion.angleTo(Qg)/Math.max(dt,.004),v=g.position.distanceTo(P)/Math.max(dt,.004);suave=h.nuevo?1:1-Math.exp(-dt*(9+giro*9+v*30))}
 else{if(!h.ray.visible)return false;const gp=h.pad;h.tira=gp?.buttons[0]?.value??(h.trig?1:0);
  if(w==='machete'&&h.grip.visible){Qg.copy(h.grip.quaternion);P.copy(h.grip.position)}
  else{Qg.copy(h.ray.quaternion).multiply(r.setFromAxisAngle(X,ang*D));if(h.grip.visible&&TG[w]){a.copy(GATILLO);if(izq)a.x*=-1;P.copy(h.grip.position).add(a.applyQuaternion(h.grip.quaternion)).sub(b.fromArray(TG[w]).applyQuaternion(Qg))}else P.copy(h.ray.position)}}
 if(h.sin&&!h.nuevo){g.position.lerp(P,Math.max(suave,.35));g.quaternion.slerp(Qg,suave)}else{g.position.copy(P);g.quaternion.copy(Qg)}h.nuevo=false;return true}
// Segunda mano en el guardamanos: se engancha sola al acercarla y entonces las dos manos apuntan
export function dosManos(h,o,dt,libre){const w=h.w;let ok=false;
 if(libre&&largo(w)&&!h.apoya&&palma(o,G)){const f=AGARRE[w].fg,t=TG[w];F.fromArray(f).applyQuaternion(h.g.quaternion).add(h.g.position);const d=F.distanceTo(G);
  a.fromArray(t).applyQuaternion(h.g.quaternion).add(h.g.position);b.copy(G).sub(a);c.set(f[0]-t[0],f[1]-t[1]-.02,f[2]-t[2]).applyQuaternion(h.g.quaternion); // la palma queda unos 2 cm por debajo del guardamanos
  const an=b.angleTo(c)/D,l=b.length()/c.length();ok=h.dos?d<.27&&an<50&&l>.45&&l<1.9:d<.155;
  if(ok){h.dosK=Math.min(1,(h.dosK||0)+dt*7);qa.setFromUnitVectors(c.normalize(),b.normalize());r.identity().slerp(qa,h.dosK);h.g.quaternion.premultiply(r);h.g.position.copy(a).sub(b.fromArray(t).applyQuaternion(h.g.quaternion))}}
 if(!ok)h.dosK=0;const cambia=ok!==!!h.dos;h.dos=ok;if(ok)o.apoya=h;else if(o.apoya===h)o.apoya=null;return cambia&&ok}
// gestos sin mandos
export function gestos(h,dt,cam,otra){const s={};
 h.cerca=(h.cerca||0);const ci=h.curva||0;if(!h.dedo&&ci>66){h.dedo=true;s.tira=true}else if(h.dedo&&ci<48){h.dedo=false;s.suelta=true}
 const y=a.set(0,0,-1).applyQuaternion(h.g.quaternion).y;if(Math.abs(y)>.82&&h.w!=='machete'){h.incl=(h.incl||0)+dt;if(h.incl>.3&&!h.recG){h.recG=true;s.recarga=true}}else if(Math.abs(y)<.6){h.incl=0;h.recG=false}
 const w=j(h,'wrist');b.copy(w.position).sub(cam.position);c.set(b.x,b.y,b.z).applyQuaternion(r.setFromAxisAngle(a.set(0,1,0),-new T.Euler().setFromQuaternion(cam.quaternion,'YXZ').y));const l=Math.hypot(c.x-(h.side==='left'?-.2:.2),c.y+.17,c.z-.02);
 if(!h.hombro&&l<.17){h.hombro=true;s.cambia=true}else if(h.hombro&&l>.27)h.hombro=false;
 h.alto=c.y>.1;return s}
