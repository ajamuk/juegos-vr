import {rnd,pick} from './util.js';
let A,out,noise,groans=[],eng;
function buf(sec,f){const b=A.createBuffer(1,A.sampleRate*sec|0,A.sampleRate),d=b.getChannelData(0);f(d,A.sampleRate);return b}
function groan(f0,sec,rough){return buf(sec,(d,sr)=>{let ph=0,y=[0,0,0,0,0,0],F=[[rnd(420,620),9],[rnd(850,1150),11],[rnd(2100,2600),14]];
  for(let i=0;i<d.length;i++){const t=i/d.length;ph+=f0*(1+.35*Math.sin(t*3.1)-.25*t)*(1+.04*Math.sin(i/sr*37))/sr;ph%=1;
    const e=Math.min(1,t*8)*Math.pow(1-t,.7),s=((ph*2-1)*(.6+.4*Math.sin(i/sr*rough*6.28))+(Math.random()*2-1)*.35)*e;let o=0;
    F.forEach(([f,q],k)=>{const r=Math.exp(-Math.PI*f/q/sr),c=2*r*Math.cos(6.283*f/sr),v=s*(1-r)+c*y[k*2]-r*r*y[k*2+1];y[k*2+1]=y[k*2];y[k*2]=v;o+=v});
    d[i]=Math.tanh(o*2.2)}})}
export function initAudio(){
  if(A){A.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  A=new C();out=A.createDynamicsCompressor();const m=A.createGain();m.gain.value=.8;out.connect(m).connect(A.destination);
  noise=buf(1.5,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1});
  for(let i=0;i<7;i++)groans.push(groan(rnd(62,120),rnd(.9,1.9),rnd(18,34)));
  eng=A.createGain();eng.gain.value=0;const o=A.createOscillator(),lp=A.createBiquadFilter();o.type='sawtooth';o.frequency.value=38;lp.frequency.value=130;o.connect(lp).connect(eng).connect(out);o.start();
  const w=A.createBufferSource(),wf=A.createBiquadFilter(),wg=A.createGain();w.buffer=noise;w.loop=true;wf.type='bandpass';wf.frequency.value=320;wg.gain.value=.05;w.connect(wf).connect(wg).connect(out);w.start();
}
export const engine=v=>eng&&eng.gain.setTargetAtTime(v,A.currentTime,.4);
export function listener(p,f){if(!A)return;const l=A.listener;if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=f.z}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,0,1,0)}}
function dest(p){if(!p)return out;const n=A.createPanner();n.panningModel='HRTF';n.refDistance=4;n.rolloffFactor=1.1;n.positionX?(n.positionX.value=p.x,n.positionY.value=p.y,n.positionZ.value=p.z):n.setPosition(p.x,p.y,p.z);n.connect(out);return n}
function nz(t,v,f0,f1,type='lowpass',p,q=1){const n=A.currentTime,s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=noise;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,n);f.frequency.exponentialRampToValueAtTime(f1,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(f).connect(g).connect(dest(p));s.start(n,Math.random()*.4,t)}
function tn(t,v,f0,f1,type='sine',at=0,p){const n=A.currentTime+at,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(f1,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(dest(p));o.start(n);o.stop(n+t)}
const S={
  pistola(){nz(.16,.7,5000,500);tn(.12,.6,190,50)},subfusil(){nz(.1,.5,6000,900);tn(.08,.4,230,70)},
  escopeta(){nz(.4,1,3500,180);tn(.25,1,140,32);setTimeout(()=>S.clic(),330)},lanzagranadas(){nz(.2,.5,900,150);tn(.2,.9,120,45)},
  machete(){nz(.18,.3,900,3500,'bandpass',null,2)},vacio(){tn(.04,.2,1400,900,'square')},
  clic(){nz(.05,.35,3500,2000,'bandpass',null,4)},recarga(){S.clic();setTimeout(()=>{nz(.07,.5,2200,1200,'bandpass',null,3)},160)},
  carne(p){nz(.12,.8,900,200,'lowpass',p)},cabeza(p){nz(.22,1.2,1800,150,'lowpass',p);tn(.12,.4,420,90,'triangle',0,p)},
  explosion(p){nz(1.1,2.2,1600,50,'lowpass',p);tn(.7,1.8,90,24,'sine',0,p)},dano(){tn(.25,.8,130,50,'square');nz(.2,.6,700,200)},
  caja(){[660,880,1320].forEach((f,i)=>tn(.14,.22,f,f,'triangle',i*.07))},ui(){tn(.07,.2,620,820,'triangle')},
  victoria(){[392,523,659,784].forEach((f,i)=>tn(.5,.28,f,f,'triangle',i*.14))},derrota(){[220,185,147,98].forEach((f,i)=>tn(.8,.35,f,f*.94,'sawtooth',i*.28))},
  escupe(p){nz(.25,.8,500,1500,'bandpass',p,3)},bombo(){tn(.28,.5,82,34)},bajo(){tn(.7,.12,55,52,'sawtooth')}};
export const sfx=(n,p)=>{if(A&&A.state==='running')S[n](p)};
export function moan(p,rate=1){if(!A||A.state!=='running')return;const s=A.createBufferSource(),g=A.createGain();s.buffer=pick(groans);s.playbackRate.value=rate*rnd(.9,1.12);g.gain.value=1.3;s.connect(g).connect(dest(p));s.start()}
