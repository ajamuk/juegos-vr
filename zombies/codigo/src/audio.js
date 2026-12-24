// Sonido: grabaciones CC0 (assets/sonidos.bin, montado con audio/banco.py) colocadas en 3D alrededor de la cabeza,
// eco según la calle, mezcla por grupos con limitador y banda sonora por capas (assets/musica, compuesta con audio/musica.py).
import {rnd,pick,clamp,lerp} from './util.js';
import {initSint,sint,moan} from './sintetico.js';
let A,mezcla,filtro,vol,armas,fx,voces,amb,mus,eco,ecoG,listo=false,sinBanco=false;
const B={},VAR={},ult={},vivos=new Set(),E={x:0,y:1.6,z:0},DER={x:1,z:0};
const VOC=.8;let ritmo=1,vG=1,vM=1,sala={ancho:12,campo:false,fuegos:[]};
const ahora=()=>A.currentTime,G=(v,to)=>{const g=A.createGain();g.gain.value=v;if(to)g.connect(to);return g},dist=p=>Math.hypot(p.x-E.x,p.y-E.y,p.z-E.z);
// ---------- carga: se descarga y descodifica antes de empezar, sin esperar al primer clic ----------
export async function cargaAudio(){try{
  const C=window.OfflineAudioContext||window.webkitOfflineAudioContext,o=new C(1,1,48000),d=await(await fetch('assets/sonidos.bin?v=3')).arrayBuffer(),n=new DataView(d).getUint32(0,true),ix=JSON.parse(new TextDecoder().decode(new Uint8Array(d,4,n)));
  await Promise.all(Object.entries(ix).map(async([k,[a,l]])=>{B[k]=await o.decodeAudioData(d.slice(4+n+a,4+n+a+l))}));
  for(const k in B){const b=k.replace(/\d+$/,'');if(b!==k)VAR[b]=(VAR[b]||0)+1}listo=true;if(A)bucles()}catch(e){sinBanco=true;console.warn('Sin grabaciones, uso sonidos calculados',e);if(A)initSint(A,fx)}}
export function initAudio(){
  if(A){A.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C({latencyHint:'interactive'});
  // grupos -> filtro (poca vida, cámara lenta) -> limitador -> volumen
  vol=G(vG,A.destination);
  // las armas propias no pasan por el limitador común, que las aplastaba: van por su grupo y solo redondean si se acercan al máximo
  const tope=G(.5),red=A.createWaveShaper(),cu=new Float32Array(4097);for(let i=0;i<4097;i++){const x=(i/2048-1)*2,a=Math.abs(x);cu[i]=Math.sign(x)*(a<.7?a:.7+.18*Math.tanh((a-.7)/.18))}red.curve=cu;tope.connect(red).connect(vol);
  const lim=A.createDynamicsCompressor();lim.threshold.value=-5;lim.knee.value=4;lim.ratio.value=12;lim.attack.value=.001;lim.release.value=.09;lim.connect(G(.62,tope));
  armas=G(1,tope);
  mezcla=G(1,lim);filtro=A.createBiquadFilter();filtro.type='lowpass';filtro.frequency.value=20000;filtro.connect(mezcla);
  fx=G(1,filtro);voces=G(VOC,filtro);amb=G(1,filtro);mus=G(vM,filtro);
  eco=A.createConvolver();ecoG=G(.9,filtro);eco.connect(ecoG);impulso();if(sinBanco)initSint(A,fx);if(listo)bucles();banda=G(1,mus);if(pide)tema(pide)}
export const volumen=(v,m)=>{vG=v*v;vM=m*m;if(A){vol.gain.setTargetAtTime(vG,ahora(),.05);mus.gain.setTargetAtTime(vM,ahora(),.05)}};
// eco: rebotes alternos entre las dos fachadas y cola difusa; en el cerro, casi nada y un rebote lejano
function impulso(){if(!A)return;const sr=A.sampleRate,w=clamp(sala.ancho,7,40),t1=w/343,rt=sala.campo?.55:clamp(.8+w*.035,1,2),n=(sala.campo?.9:rt*1.05)*sr|0,ir=A.createBuffer(2,n,sr);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0,m=0;
    for(let i=0;i<n;i++){const t=i/sr,k=.62*Math.exp(-t*2.2)+.06;l+=(Math.random()*2-1-l)*k;m+=(l-m)*.004;if(t>t1*.8)d[i]=(l-m)*Math.exp(-6.9*t/rt)*(sala.campo?.18:.3)}
    if(sala.campo){for(let i=.36*sr|0,q=0;i<.5*sr&&i<n;i++){q+=(Math.random()*2-1-q)*.12;d[i]+=q*Math.sin((i/sr-.36)/.14*Math.PI)*.3}}
    else for(let k=1;k<9;k++){const lado=(k+c)%2?1:.4,i0=k*t1*sr*(1+.03*c)|0,f=.7*Math.pow(.84,k);let q=0;for(let j=0;j<.006*sr&&i0+j<n;j++){q+=(Math.random()*2-1-q)*f;d[i0+j]+=q*Math.exp(-j/(.0018*sr))*lado*1.5*Math.pow(.68,k)}}}
  eco.buffer=ir;ecoG.gain.value=sala.campo?.3:.85}
// ---------- una voz ----------
// p: punto del mundo · sigue: el punto se mueve · mano: arma propia, casi centrada · v: volumen · r: tono · eco: envío · pri: prioridad
const cual=n=>{const k=VAR[n];if(!k)return n;let i=Math.random()*k|0;if(k>1&&i===ult[n])i=(i+1)%k;ult[n]=i;return n+i};
export function toca(n,{p,sigue,mano,v=1,r=1,var:va=.05,eco:ev=.25,at=0,bus=fx,ref=2.6,max=55,pri=1}={}){
  if(!A||A.state!=='running'||!listo)return null;const b=B[cual(n)];if(!b)return null;
  let d=0;if(p&&!mano){d=dist(p);if(d>max)return null;
    if(vivos.size>=30){let peor=null;for(const x of vivos)if(x.pri<pri||(x.pri===pri&&x.d>d+2))if(!peor||x.pri<peor.pri||(x.pri===peor.pri&&x.d>peor.d))peor=x;if(!peor)return null;para(peor,.03)}
    if(d>8)at+=d/343}
  const t=ahora()+at,s=A.createBufferSource(),g=A.createGain(),x={s,g,d,pri,r:r*rnd(1-va,1+va),v:v*(mano?rnd(.95,1):rnd(.88,1.08))};
  s.buffer=b;s.playbackRate.value=x.r*ritmo;g.gain.value=x.v;let c=s;
  if(p&&!mano){if(d>5){const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(1100,19000*Math.exp(-d/19));c.connect(f);c=f}
    let nh=0;for(const y of vivos)nh+=y.h?1:0;const q=A.createPanner();x.h=nh<9&&d<20;q.panningModel=x.h?'HRTF':'equalpower';q.distanceModel='inverse';q.refDistance=ref;q.rolloffFactor=1.05;x.q=q;x.p=sigue?p:{x:p.x,y:p.y,z:p.z};x.sigue=sigue;pon(q,x.p);c.connect(g).connect(q).connect(bus)}
  else if(p){const dx=p.x-E.x,dz=p.z-E.z,l=Math.hypot(dx,dz)||1,q=A.createStereoPanner?.();if(q){q.pan.value=clamp((dx*DER.x+dz*DER.z)/l*.4,-.4,.4);c.connect(g).connect(q).connect(bus)}else c.connect(g).connect(bus)}
  else c.connect(g).connect(bus);
  if(ev){const e=A.createGain();e.gain.value=x.v*ev/(1+d/16);c.connect(e).connect(eco);x.e=e}
  vivos.add(x);s.onended=()=>{vivos.delete(x);g.disconnect();x.q?.disconnect();x.e?.disconnect()};s.start(t);return x}
function pon(q,p){if(q.positionX){q.positionX.value=p.x;q.positionY.value=p.y;q.positionZ.value=p.z}else q.setPosition(p.x,p.y,p.z)}
export function para(x,t=.05){if(!x||!vivos.has(x))return;vivos.delete(x);const n=ahora();for(const g of[x.g,x.e])if(g)g.gain.setTargetAtTime(0,n,t/3);try{x.s.stop(n+t*1.6)}catch{}}
const agacha=(g,a,t,base=1)=>{const n=ahora();g.gain.cancelScheduledValues(n);g.gain.setTargetAtTime(base*a,n,.008);g.gain.setTargetAtTime(base,n+t,.22)};
// ---------- armas ----------
// momentos de la recarga en los que suena una pieza, para que el mando vibre a la vez
export const golpes=w=>(CARGA[w]||[]).map(a=>a[1]);
const POT={pistola:[1,.22],mp5:[.95,.14],ak:[1,.18],escopeta:[1,.25],m79:[1,.3]},previo={},SON={mp5:'subfusil',m79:'granada'};   // un nombre acabado en cifra se confundiría con el número de variante
const CARGA={pistola:[['x_saca',.06],['x_mete',.5],['x_cierra',.88]],mp5:[['g_saca',.07],['g_mete',.48],['g_cierra',.72]],ak:[['c_saca',.06],['c_mete',.42],['c_tira',.7],['c_cierra',.88]],escopeta:[['o_cart',.06],['o_cart',.3],['o_cart',.54],['o_abre',.76],['o_cierra',.89]],m79:[['h_abre',.05],['h_mete',.5],['h_cierra',.88]]};
const SECO={pistola:'x_vacio',mp5:'g_vacio',ak:'c_vacio',escopeta:'o_vacio',m79:'x_vacio'};
export function disparo(w,p){if(!listo){sfx(w);return}const[v,e]=POT[w]||POT.pistola,a=previo[w];
  if(a&&vivos.has(a)){const n=ahora();a.g.gain.setTargetAtTime(a.v*.3,n,.02)}             // en ráfaga, la cola anterior deja sitio al tiro nuevo
  previo[w]=toca(SON[w]||w,{p,mano:1,v,eco:e,var:.035,pri:5,bus:armas});agacha(amb,.2,.18);agacha(mus,.45,.16,vM);agacha(voces,.5,.12,VOC);
  if(w==='escopeta'){toca('o_abre',{p,mano:1,v:1.5,at:.27,eco:.08,pri:4,bus:armas});toca('o_cierra',{p,mano:1,v:1.6,at:.42,eco:.08,pri:4,bus:armas})}}
export function recarga(w,p,seg){if(!listo){sfx('recarga');return}for(const[n,f]of CARGA[w]||[])toca(n,{p,mano:1,v:1.5,at:f*seg,eco:.06,var:.03,pri:4,bus:armas})}
export const seco=(w,p)=>listo?toca(SECO[w],{p,mano:1,v:1.7,eco:.06,pri:4,bus:armas}):sfx('vacio');
// ---------- voces por tipo de zombie; cada uno tiene una sola garganta ----------
const VOZ={caminante:['gem',.94],reptador:['gem',.8],escupidor:['hin',1.2],corredor:['ata',1.06],hinchado:['hin',.92],bruto:['bru',.95],antidisturbios:['gem',.88],gritona:['muj',1.12],jefe:['jefe',1]};
export function habla(z,que='idle'){if(!A||A.state!=='running'||z.noHead&&que!=='corta')return;
  if(que==='corta'){para(z.voz,.06);z.voz=null;return}
  if(!listo){if(sinBanco&&que==='idle')moan(z.headW,z.type==='jefe'?.5:z.type==='bruto'?.68:1);return}
  const muj=z.o.n==='mujer'||z.type==='gritona',gr=z.type==='jefe'||z.type==='bruto';let[n,r]=VOZ[z.type]||VOZ.caminante;if(muj&&n==='gem'){n='muj';r=1}
  if(!gr&&que!=='idle'){r=(muj?1.38:n==='gem'?.95:1)*(z.type==='hinchado'?.72:1);n=que==='ataca'?'ata':que==='muere'?'mue':'dol'}
  z.tono??=rnd(.93,1.07);if(z.voz&&vivos.has(z.voz)){if(que==='idle')return;para(z.voz,.05)}
  if(que==='ataca')agacha(mus,.7,.5,vM);
  z.voz=toca(n,{p:z.headW,sigue:1,v:(que==='idle'?.85:1.15)*(gr?1.05:1),r:r*z.tono,var:.03,eco:.3,bus:voces,ref:z.type==='jefe'?6:3,pri:que==='idle'?2:3})}
// ---------- efectos sueltos ----------
const F={acierto:{v:.8,pri:4,eco:0,var:.06},carne:{v:.9,pri:2,ref:4},cabeza:{v:1.3,pri:3,ref:4},hueso:{v:1.05,pri:3,ref:4},tajo:{v:1,pri:3},metal:{v:.6,pri:2,eco:.35},suelo:{v:.45,pri:0,eco:.2},reventon:{v:1.2,pri:4,eco:.5,ref:4},explosion:{v:1.3,pri:5,eco:.7,ref:7,max:120,var:.06},grito:{v:1.2,pri:5,eco:.6,ref:5,max:90,var:.02,bus:'voces'},escupe:{v:1,pri:3},caja:{v:.8,eco:.1},
  machete:{v:.8,eco:.05,var:.08},dano:{v:1,eco:.05,pri:5},vida:{v:1.1,eco:.2,pri:5},latido:{v:1,eco:0,var:.01,bus:'mezcla',pri:5},ui:{v:.6,eco:0,var:0,bus:'mezcla'},pasa:{v:.6,eco:0,var:.02,bus:'mezcla'},clic:{n:'c_sel',v:.8,eco:.04},susto:{v:1,eco:.2,var:.01,bus:'mus',pri:5},
  paso:{v:.5,pri:0,eco:.12,max:16,ref:2},hierba:{v:.55,pri:0,eco:.05,max:14,ref:2},arrastra:{v:.4,pri:0,eco:.08,max:13,ref:2},pasazo:{v:.85,pri:3,eco:.4,max:50,ref:6},cae:{v:.8,pri:1,eco:.15,max:25},casq:{v:.55,pri:0,eco:.06,var:.1,ref:1.2,max:8}};
const REP={acierto:.05,carne:.045,metal:.05,cabeza:.05,hueso:.05,suelo:.06},hace={};   // una perdigonada cuenta como un golpe
const BUS=n=>({voces,mus,mezcla})[n]||fx;
export function sfx(n,p,m=1){if(!A||A.state!=='running')return;if(!listo){if(sinBanco)sint(n,p);return}
  if(REP[n]){const t=ahora();if(t-(hace[n]??-1)<REP[n])return;hace[n]=t}
  const f=F[n]||{};toca(f.n||n,{...f,p,v:(f.v??1)*m,bus:BUS(f.bus)});
  if(n==='explosion'){agacha(amb,.15,.6);agacha(mus,.35,.6,vM);agacha(voces,.4,.35,VOC)}else if(n==='reventon'||n==='dano')agacha(amb,.5,.2)}
// ---------- ambiente ----------
let L=null,llegan=6;const fuegos=[];
function bucle(n,to,v=0){const s=A.createBufferSource(),g=A.createGain();s.buffer=B[n];s.loop=true;g.gain.value=v;s.connect(g).connect(to);s.start(0,Math.random()*B[n].duration);return{s,g}}
function bucles(){if(L)return;L={viento:bucle('viento',amb,.5),lejos:bucle('lejos',amb,.5)};
  const q=A.createPanner();q.panningModel='equalpower';q.refDistance=3;q.rolloffFactor=.6;q.connect(amb);L.q=q;L.motor=bucle('motor',q);L.rodar=bucle('rodar',amb);
  for(let i=0;i<2;i++){const h=A.createPanner();h.panningModel='HRTF';h.refDistance=1.6;h.rolloffFactor=1.3;h.connect(amb);const b=bucle('fuego',h);fuegos.push({q:h,g:b.g,p:null,t:0})}}
export function lugar(o){sala={...sala,...o};fuegos.forEach(f=>f.p=null);impulso()}
// ---------- banda sonora ----------
// las partidas tienen tres capas del mismo largo que arrancan a la vez; el peligro sube y baja cada una sin cortar el tema
const PZ={menu:{f:['menu'],v:.8},calles:{f:['calles_base','calles_media','calles_alta'],v:.75,c:240/126},avenidas:{f:['avenidas_base','avenidas_media','avenidas_alta'],v:.75,c:240/138},jefe:{f:['jefe'],v:.85,c:240/94},victoria:{f:['victoria'],v:1,luego:'menu'},derrota:{f:['derrota'],v:1,luego:'menu'}},
  bajado={},abierto={};let banda,pide=null,suena=null,ten=0;
const baja=f=>bajado[f]??=fetch(`assets/musica/${f}.ogg`).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).catch(e=>{delete bajado[f];throw e});
const abre=n=>abierto[n]??=Promise.all(PZ[n].f.map(async f=>A.decodeAudioData((await baja(f)).slice(0)))).catch(e=>{delete abierto[n];throw e});
// descarga por adelantado, pieza a pieza, cuando el juego ya se puede usar
export async function traeMusica(){try{for(const n of['menu','calles','jefe','victoria','derrota','avenidas'])for(const f of PZ[n].f)await baja(f)}catch{}}
export async function tema(n){pide=n;if(!A||suena?.n===n)return;let b;try{b=await abre(n)}catch(e){console.warn('Sin música',n,e);return}if(pide!==n||suena?.n===n)return;
  const P=PZ[n],t0=ahora()+.06,v=suena;let t=t0;if(v?.c&&P.c&&v.fin>t0)t=v.t0+Math.ceil((t0-v.t0)/v.c)*v.c;     // de la partida al jefe, en el siguiente compás
  const g=G(P.v,banda),s={n,t0:t,c:P.c,g,fin:P.luego?t+b[0].duration:1e9,capas:b.map((x,i)=>{const q=A.createBufferSource(),h=G(i?0:1,g);q.buffer=x;q.loop=!P.luego;q.connect(h);q.start(t);return{q,h}})};
  if(v)calla(v,t,P.luego?.12:v.c&&P.c?.15:.7);suena=s;ten=0;
  // solo se quedan descodificadas la pieza actual y las cortas: ocupan mucha memoria
  for(const k in abierto)if(k!==n&&PZ[k].f.length>1&&n!=='jefe')delete abierto[k];
  if(P.luego)s.capas[0].q.onended=()=>{if(suena===s){suena=null;if(pide===n)tema(P.luego)}}}
function calla(v,t,s){v.g.gain.setTargetAtTime(0,t,s);for(const c of v.capas){c.q.onended=null;try{c.q.stop(t+s*6)}catch{}}setTimeout(()=>v.g.disconnect(),(t-ahora()+s*6+.3)*1000)}
const escalon=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function musica(jugando,peligro,dt){const n=ahora();ten+=(peligro-ten)*(1-Math.exp(-dt*(peligro>ten?1.1:.28)));banda.gain.setTargetAtTime(jugando||suena&&!suena.c?1:.4,n,.25);
  if(suena?.capas.length>1){const[,m,a]=suena.capas;m.h.gain.setTargetAtTime(escalon(.12,.42,ten),n,.35);a.h.gain.setTargetAtTime(escalon(.42,.75,ten),n,.35)}}
// ---------- cada fotograma ----------
// e: {jugando, vel 0-1, vida, lento, peligro 0-1, dt, motor: punto}
export function escucha(p,f,e){if(!A)return;const l=A.listener,n=ahora();E.x=p.x;E.y=p.y;E.z=p.z;const h=Math.hypot(f.x,f.z)||1;DER.x=-f.z/h;DER.z=f.x/h;
  if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=f.z}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,0,1,0)}
  if(!listo||A.state!=='running')return;
  for(const x of vivos)if(x.sigue){pon(x.q,x.p);x.d=dist(x.p)}
  const k=e.lento?.55:1;if(k!==ritmo){ritmo=k;for(const x of vivos)x.s.playbackRate.setTargetAtTime(x.r*k,n,.05)}
  const fr=e.lento?2200:e.jugando&&e.vida<35?lerp(1500,9000,clamp(e.vida/35,0,1)):20000;if(fr!==filtro.f){filtro.f=fr;filtro.frequency.setTargetAtTime(fr,n,.12)}
  pon(L.q,e.motor);const v=e.vel;L.motor.g.gain.setTargetAtTime(e.jugando||v>.05?.15+.12*v:0,n,.35);L.motor.s.playbackRate.setTargetAtTime((.82+.38*v)*(e.lento?.7:1),n,.3);L.rodar.g.gain.setTargetAtTime(.32*v,n,.3);
  L.viento.g.gain.setTargetAtTime(sala.campo?1:.5,n,1);L.lejos.g.gain.setTargetAtTime(sala.campo?.25:.45,n,1);
  // los dos bidones encendidos más cercanos
  const cerca=sala.fuegos.map(q=>[dist(q),q]).filter(a=>a[0]<26).sort((a,b)=>a[0]-b[0]).slice(0,2).map(a=>a[1]);
  for(const x of fuegos)if(x.p&&!cerca.includes(x.p)){x.p=null;x.t=n+.5;x.g.gain.setTargetAtTime(0,n,.12)}
  for(const q of cerca)if(!fuegos.some(x=>x.p===q)){const x=fuegos.find(x=>!x.p&&x.t<n);if(x){x.p=q;pon(x.q,q);x.g.gain.setTargetAtTime(.9,n,.2)}}
  if(e.jugando&&n>llegan){llegan=n+rnd(7,15);const a=rnd(6.28),d=rnd(28,40),q={x:p.x+Math.cos(a)*d,y:p.y+3,z:p.z+Math.sin(a)*d},c=Math.random();toca(c<.4?'gem':c<.75?'perro':'tiros',{p:q,v:c<.4?2.2:2.6,r:c<.4?.85:1,eco:2.2,bus:amb,ref:6,max:80,pri:1})}
  musica(e.jugando,e.peligro,e.dt)}
export const cuentaVoces=()=>vivos.size;
export const grifo=()=>[A,vol];export const queSuena=()=>suena&&[suena.n,+ten.toFixed(2),...suena.capas.map(c=>+c.h.gain.value.toFixed(2))];
