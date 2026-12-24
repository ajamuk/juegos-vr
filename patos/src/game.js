'use strict';
(() => {
const $ = id => document.getElementById(id);
const T3 = window.THREE;
if (!T3) { $('load').textContent = 'No se ha podido cargar el motor 3D. Comprueba la conexión y vuelve a abrir la página.'; return; }
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
let gr = Math.random; // azar de juego: con semilla en el reto del día
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gx = (a = 1, b) => b === undefined ? gr() * a : a + gr() * (b - a), gpick = a => a[gr() * a.length | 0];
const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const V = (x, y, z) => new T3.Vector3(x, y, z);
// ordenador: ratón y teclado. Se decide al abrir y cambia solo si se usa el otro tipo de puntero
let pc = matchMedia('(hover:hover) and (pointer:fine)').matches, mx = -99, my = -99;
let vr = false; // true mientras se juega con las gafas puestas
const setPC = v => { pc = v; document.body.classList.toggle('pc', v); }; setPC(pc);

/* ---------- Render ---------- */
let R;
try { R = new T3.WebGLRenderer({ antialias: true }); }
catch (e) { $('load').textContent = 'Este navegador no permite gráficos 3D (WebGL).'; return; }
R.toneMapping = T3.ACESFilmicToneMapping;
$('game').prepend(R.domElement);
const scene = new T3.Scene(), world = new T3.Group();
scene.add(world);
const EYE = 1.75;
const cam = new T3.PerspectiveCamera(60, 1, .04, 900), cam0 = cam.clone();
const rig = new T3.Group(); scene.add(rig); rig.add(cam); // rig: el sitio del jugador; coloca la cabeza a la altura de siempre
let W = 1, H = 1, dprMax = Math.min(devicePixelRatio || 1, 2), dpr = Math.min(dprMax, 1.6), PITCH = .15;
const rt = new T3.WebGLRenderTarget(4, 4, { type: T3.HalfFloatType });

/* ---------- Sky, shared by dome and water ---------- */
const U = {
  uSun: { value: V(0, .1, -1) }, uSunCol: { value: new T3.Color() }, uZen: { value: new T3.Color() }, uHor: { value: new T3.Color() },
  uGlow: { value: new T3.Color() }, uHill: { value: new T3.Color() }, uLit: { value: new T3.Color() }, uShade: { value: new T3.Color() },
  uCloud: { value: .5 }, uFog: { value: .004 }, uStars: { value: 0 }, uT: { value: 0 }, uDisk: { value: 1 }, uWind: { value: .5 }, uFlash: { value: 0 },
  uRef: { value: rt.texture }, uRes: { value: new T3.Vector2(1, 1) }, uCam: { value: V(0, EYE, 0) },
  uRip: { value: Array.from({ length: 6 }, () => new T3.Vector4(0, 0, 99, 0)) }
};
const SKY = `
precision highp float;
uniform vec3 uSun,uSunCol,uZen,uHor,uGlow,uHill,uLit,uShade;uniform float uCloud,uFog,uStars,uT,uDisk;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p,int o){float a=.5,s=0.;for(int i=0;i<6;i++){if(i>=o)break;s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
vec3 haze(vec3 d){float s=max(dot(normalize(vec3(d.x,uSun.y,d.z)),uSun),0.);return uHor+uGlow*(pow(s,8.)*.32+pow(s,60.)*.35);}
vec3 sky(vec3 d,int o){
  float y=max(d.y,0.);float s=max(dot(d,uSun),0.);
  vec3 c=mix(uHor,uZen,1.-exp(-y*3.4));
  c+=uGlow*(pow(s,8.)*.32*exp(-y*2.)+pow(s,90.)*.55);
  if(uStars>0.&&o>4){vec2 g=vec2(atan(d.x,-d.z),d.y)*95.;float r=h2(floor(g));vec2 q=fract(g)-.5;c+=uStars*step(.965,r)*smoothstep(.16,0.,length(q))*smoothstep(.05,.35,y)*(.4+.6*fract(r*77.));}
  float dk=smoothstep(.99955,.9998,dot(d,uSun));
  c+=uSunCol*dk*uDisk*mix(9.,2.2,uStars);
  vec2 p=d.xz/(d.y+.16);p.x*=.75;p+=vec2(uT*.006,uT*.002);
  float f=fb(p*1.5,o),g=fb(p*1.5+uSun.xz*.22+vec2(0.,.08),o);
  float a=smoothstep(1.-uCloud,1.28-uCloud,f+.17)*smoothstep(.015,.16,d.y);
  float l=clamp((f-g)*3.6+.5,0.,1.);
  vec3 cc=mix(uShade,uLit,l)+uGlow*pow(s,5.)*(1.-a)*1.1;
  c=mix(c,cc,a*.88);
  float az=atan(d.x,-d.z);
  float h1=.034+.055*fb(vec2(az*2.6+3.,1.),3)+.004*ns(vec2(az*60.,2.));
  float hb=.012+.040*fb(vec2(az*5.+9.,4.),3)+.005*ns(vec2(az*110.,2.));
  float tr=.004+.013*ns(vec2(az*19.,8.))+.010*ns(vec2(az*70.,3.))+.004*ns(vec2(az*260.,5.));
  vec3 hz=haze(d);float hf=1.-exp(-uFog*95.);
  c=mix(c,mix(uHill,hz,.62+.38*hf),smoothstep(h1+.0015,h1-.0015,d.y));
  c=mix(c,mix(uHill,hz,.36+.64*hf),smoothstep(hb+.0015,hb-.0015,d.y));
  c=mix(c,mix(uHill*.55,hz,.12+.88*hf),smoothstep(tr+.001,tr-.001,d.y));
  float m=exp(-abs(d.y-.004)*90.);c=mix(c,hz,m*clamp(.25+hf,0.,1.));
  return c;
}`;
const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const skyMat = new T3.ShaderMaterial({
  uniforms: U, side: T3.BackSide, depthWrite: false, depthTest: false,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}',
  fragmentShader: SKY + 'varying vec3 d;void main(){vec3 n=normalize(d);gl_FragColor=vec4(sky(vec3(n.x,max(n.y,-.02),n.z),6),1.);' + TAIL + '}'
});
const dome = new T3.Mesh(new T3.SphereGeometry(40, 48, 32), skyMat);
dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
const envScene = new T3.Scene(); envScene.add(new T3.Mesh(dome.geometry, skyMat));
const pm = new T3.PMREMGenerator(R); let envRT = null;

/* ---------- Water ---------- */
const waterMat = new T3.ShaderMaterial({
  uniforms: U,
  vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: SKY + `
uniform sampler2D uRef;uniform vec2 uRes;uniform vec3 uCam;uniform float uWind;uniform vec4 uRip[6];varying vec3 w;
float wv(vec2 p){return ns(p*vec2(.55,1.25)+vec2(uT*.35,uT*.5))*.55+ns(p*vec2(1.7,3.4)+vec2(-uT*.6,uT*.9))*.28+ns(p*vec2(5.,8.5)+vec2(uT*1.1,uT*.8))*.11;}
void main(){
  vec3 v=w-uCam;float L=length(v);v/=L;
  float e=.02+L*.0035;float a=wv(w.xz),bx=wv(w.xz+vec2(e,0.)),bz=wv(w.xz+vec2(0.,e));
  float st=(.10+.22*uWind)/(1.+L*.022);
  st*=.55+.9*ns(w.xz*.05+uT*.03);
  vec2 g=vec2(a-bx,a-bz)/e*st;
  for(int i=0;i<6;i++){vec4 r=uRip[i];if(r.z<5.){vec2 q=w.xz-r.xy;float D=length(q)+.001;float k=sin(D*5.-r.z*13.)*exp(-abs(D-r.z*2.4)*.8)*exp(-r.z*.9)*r.w;g+=q/D*k;}}
  vec3 n=normalize(vec3(g.x,1.,g.y));
  vec3 rf=reflect(v,n);rf.y=abs(rf.y)+.002;rf=normalize(rf);
  float F=.03+.97*pow(1.-max(dot(-v,n),0.),5.);
  vec3 c=sky(rf,3);
  float sp=pow(max(dot(rf,uSun),0.),420.);c+=uSunCol*sp*3.;
  vec2 uv=gl_FragCoord.xy/uRes+vec2(n.x*.10,-abs(n.z)*.16)*clamp(1.-L*.004,.25,1.);
  vec4 o=texture2D(uRef,clamp(uv,.002,.998));c=mix(c,o.rgb/max(o.a,.001),clamp(o.a,0.,1.)*.92);
  vec3 deep=mix(vec3(.010,.017,.014),uHor*.10,.45);
  c=mix(deep,c,clamp(F*1.25+.10,0.,1.));
  float fg=1.-exp(-L*uFog-L*L*.0000035);
  c=mix(c,haze(v),clamp(fg,0.,1.));
  gl_FragColor=vec4(c,1.);` + TAIL + '}'
});
const water = new T3.Mesh(new T3.PlaneGeometry(1600, 900), waterMat);
water.rotation.x = -Math.PI / 2; water.position.z = -430; scene.add(water);

/* ---------- Reeds ---------- */
const reedMat = new T3.ShaderMaterial({
  uniforms: U, side: T3.DoubleSide,
  vertexShader: `
attribute vec4 aP;attribute vec4 aQ;attribute float aK;uniform float uT,uWind;varying float h;varying vec3 w,nn;varying float k,tn;
void main(){h=position.y;k=aK;tn=aQ.z;float c=cos(aP.w),s=sin(aP.w);vec3 p=position;float H=aQ.x;
  vec2 o=vec2(c*p.x+s*p.z,-s*p.x+c*p.z)*aQ.w;
  float ph=aP.x*.35+aP.z*.22;float g=sin(uT*1.3+ph)*.6+sin(uT*2.9+ph*2.3+aQ.y*9.)*.4;
  float b=h*h*(aQ.y*.85+uWind*(.10+.13*g));
  vec2 dir=normalize(vec2(c+uWind*2.,s*.6+.01));
  vec3 q=vec3(aP.x+o.x+dir.x*b*H,h*H*(1.-.22*b*b)+aP.y,aP.z+o.y+dir.y*b*H);
  nn=normalize(vec3(-s,.35*b,c)+vec3(c,0.,s)*p.x*20.);
  vec4 m=modelMatrix*vec4(q,1.);w=q;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader: SKY + `
uniform vec3 uCam;uniform float uFlash;varying float h;varying vec3 w,nn;varying float k,tn;
void main(){vec3 v=normalize(w-uCam);float L=length(w-uCam);
  vec3 a=mix(vec3(.035,.045,.014),vec3(.16,.19,.050),smoothstep(0.,.75,h));vec3 b=mix(vec3(.09,.060,.022),vec3(.42,.29,.115),smoothstep(0.,.8,h));
  vec3 c=mix(a,b,tn);
  if(k>.5&&k<1.5)c=vec3(.085,.036,.014)*(.8+.5*ns(w.xy*vec2(300.,90.)));
  if(k>1.5)c=mix(vec3(.45,.36,.24),vec3(.24,.17,.10),tn);
  c*=.82+.36*ns(vec2(h*30.,tn*90.));
  float d=abs(dot(normalize(nn),uSun));float back=pow(max(dot(v,uSun),0.),5.);
  float ao=smoothstep(-.05,.5,h);
  vec3 amb=mix(uHor,uZen,.45)*1.05;
  vec3 o=c*(amb*(.35+.65*ao)+uSunCol*(d*.75+.25)*ao)+c*uSunCol*back*ao*(k<.5||k>1.5?2.3:.35);
  o+=c*uFlash*exp(-L*.12)*vec3(1.,.7,.35);
  float fg=1.-exp(-L*uFog-L*L*.0000035);o=mix(o,haze(v),clamp(fg,0.,1.));
  gl_FragColor=vec4(o,1.);` + TAIL + '}'
});
function bladeGeo(n = 7) {
  const p = [], ix = [];
  for (let i = 0; i <= n; i++) { const y = i / n, x = .011 * Math.pow(1 - y, .55) * (1 - .25 * (1 - y)); p.push(-x, y, 0, x, y, 0); if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  return { p, ix, k: p.map(() => 0).slice(0, p.length / 3) };
}
function tubeGeo(prof, sg = 6) {
  const p = [], ix = [], k = [];
  prof.forEach(([y, r, kk], i) => { for (let j = 0; j <= sg; j++) { const a = j / sg * 6.2832; p.push(Math.cos(a) * r, y, Math.sin(a) * r); k.push(kk); if (i && j < sg) { const c = i * (sg + 1) + j, b = c - sg - 1; ix.push(b, b + 1, c, b + 1, c + 1, c); } } });
  return { p, ix, k };
}
function plumeGeo() {
  const g = tubeGeo([[0, .004, 0], [.8, .003, 0]], 4);
  for (let i = 0; i < 34; i++) { const y = .78 + .22 * i / 34, a = i * 2.4, l = .05 * (1 - (i / 34) ** 2) + .012, c = Math.cos(a), s = Math.sin(a), b = g.p.length / 3; g.p.push(0, y, 0, c * l - s * .006, y + .012, s * l + c * .006, c * l * 1.25, y - .012, s * l * 1.25, c * l + s * .006, y + .004, s * l - c * .006); g.k.push(2, 2, 2, 2); g.ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  return g;
}
const REEDS = [], refl = new T3.Group(); refl.scale.y = -1; refl.visible = false; scene.add(refl); // refl: reflejo del carrizo en las gafas
function reeds(src, list, back) {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[list[i], list[j]] = [list[j], list[i]]; } // barajado: quitar los últimos aclara por igual
  const g = new T3.InstancedBufferGeometry(), P = [], Q = [];
  g.setIndex(src.ix); g.setAttribute('position', new T3.Float32BufferAttribute(src.p, 3)); g.setAttribute('aK', new T3.Float32BufferAttribute(src.k, 1));
  for (const r of list) { P.push(r[0], -.05, r[1], rnd(6.283)); Q.push(r[2], rnd(-.25, .8), r[3], r[4]); }
  g.setAttribute('aP', new T3.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('aQ', new T3.InstancedBufferAttribute(new Float32Array(Q), 4));
  g.instanceCount = list.length;
  const m = new T3.Mesh(g, reedMat); m.frustumCulled = false; world.add(m); REEDS.push({ g, m, n: list.length, back }); m.visible = !back;
  if (!back) { const q = new T3.Mesh(g, reedMat); q.frustumCulled = false; refl.add(q); }
}
const ISL = [];
{
  const bl = [], ca = [], pl = [], fb = [], bk = [];
  const clump = (x, z, rx, rz, n, h0, h1, w, kinds = .05) => { for (let i = 0; i < n; i++) { const a = rnd(6.283), r = Math.sqrt(rnd()), X = x + Math.cos(a) * r * rx, Z = z + Math.sin(a) * r * rz, h = rnd(h0, h1) * (1 - .35 * r); const q = rnd(); (q < kinds ? ca : q < kinds * 2.2 ? pl : bl).push([X, Z, q < kinds * 2.2 ? h * 1.12 : h, Math.pow(rnd(), .8), w * (q < kinds * 2.2 ? 1 : rnd(.7, 1.3))]); } };
  // primer plano
  for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1, z = rnd(-3.2, -9); clump(s * (Math.abs(z) * .29 + rnd(.1, 1.5)), z, .55, .5, 60, 1.2, 2.25, 1, .06); }
  for (let i = 0; i < 12; i++) clump(rnd(-3, 3), rnd(-3.4, -5), .7, .35, 34, .45, .95, .8, 0);
  // laterales para pantalla horizontal
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, z = rnd(-5, -22); clump(s * (Math.abs(z) * .75 + rnd(1, 7)), z, 1.5, 1, 90, 1.5, 2.8, 1.3); }
  // isletas
  for (const [x, z, r] of [[-7.5, -30, 3.4], [7, -36, 4.2], [-2, -58, 6], [-17, -48, 6], [19, -45, 6], [13, -72, 8], [-24, -75, 9], [30, -66, 8], [-38, -58, 8]]) { ISL.push([x, z, r]); clump(x, z, r, 1.5, 330, 1.5, 3, 2.6, .05); }
  // orilla lejana
  for (let i = 0; i < 2600; i++) { const x = rnd(-210, 210); fb.push([x, -135 - rnd(18) - 10 * Math.sin(x * .03), rnd(2.5, 5) * (.7 + .4 * Math.sin(x * .11)), rnd(), 13]); }
  // orilla a la espalda: solo se ve al girarse con las gafas
  for (let i = 0; i < 1100; i++) { const a = rnd(-1.9, 1.9), d = 70 + rnd(16) + 8 * Math.sin(a * 7); bk.push([Math.sin(a) * d, Math.cos(a) * d, rnd(2.2, 4) * (.75 + .35 * Math.sin(a * 23)), rnd(), 9]); }
  reeds(bladeGeo(5), bl); reeds(bladeGeo(3), fb); reeds(bladeGeo(3), bk, true);
  reeds(tubeGeo([[0, .005, 0], [.8, .0045, 0], [.805, .013, 1], [.83, .017, 1], [.92, .017, 1], [.945, .012, 1], [.95, .003, 0], [1, .0015, 0]]), ca);
  reeds(plumeGeo(), pl);
}

/* ---------- Lights ---------- */
const sun = new T3.DirectionalLight(0xffffff, 3), hemi = new T3.HemisphereLight(0xffffff, 0x334433, 1), flash = new T3.PointLight(0xffb060, 0, 14, 1.6);
scene.add(sun, sun.target, hemi); cam.add(flash); flash.position.set(.05, .0, -1.4);
const DAYS = [
  { n: 'Alba', zen: '#37609a', hor: '#f1b184', glow: '#ff8b3d', sun: '#ffb877', si: 3, el: .085, az: .13, cl: .52, lit: '#ffc19a', sh: '#75708c', hill: '#33374f', fog: .0035, ex: .92 },
  { n: 'Mañana clara', zen: '#2467b4', hor: '#c2d8e4', glow: '#ffe9c0', sun: '#fff1d8', si: 3.4, el: .6, az: .55, cl: .46, lit: '#ffffff', sh: '#93a5b7', hill: '#3d5a5e', fog: .0025, ex: .82 },
  { n: 'Niebla', zen: '#9aa9b0', hor: '#cdd2ce', glow: '#fff0d0', sun: '#ffeccb', si: 1.5, el: .17, az: -.11, cl: .25, lit: '#e2e4e0', sh: '#aab3b5', hill: '#6f7f80', fog: .021, ex: .85 },
  { n: 'Tarde dorada', zen: '#3a76ae', hor: '#efcb8c', glow: '#ffb348', sun: '#ffcf85', si: 3.3, el: .19, az: -.15, cl: .5, lit: '#ffe6ba', sh: '#8b8792', hill: '#4c4f49', fog: .004, ex: .88 },
  { n: 'Ocaso', zen: '#2c3568', hor: '#e8744a', glow: '#ff5a28', sun: '#ff8650', si: 2.8, el: .055, az: -.09, cl: .6, lit: '#ff9068', sh: '#54466a', hill: '#2a2438', fog: .0045, ex: .95 },
  { n: 'Luna llena', zen: '#0b1631', hor: '#33507a', glow: '#7c9fd8', sun: '#cfe0ff', si: 1.5, el: .33, az: .1, cl: .45, lit: '#7f97bd', sh: '#1d2a47', hill: '#0d1628', fog: .004, ex: 1.25, st: 1 }
];
let day = DAYS[0];
function setDay(i) {
  const d = day = DAYS[i % DAYS.length]; const c = Math.cos(d.el);
  U.uSun.value.set(Math.sin(d.az) * c, Math.sin(d.el), -Math.cos(d.az) * c).normalize();
  U.uSunCol.value.set(d.sun).multiplyScalar(d.si * .55); U.uZen.value.set(d.zen); U.uHor.value.set(d.hor); U.uGlow.value.set(d.glow); U.uHill.value.set(d.hill); U.uLit.value.set(d.lit); U.uShade.value.set(d.sh);
  U.uCloud.value = d.cl; U.uFog.value = d.fog; U.uStars.value = d.st || 0;
  // un relleno frontal suave: el sol queda detrás de las aves y sin él serían siluetas
  sun.color.set(d.sun); sun.intensity = d.si; sun.position.copy(U.uSun.value).multiplyScalar(100);
  if (d.el < .4) { sun.position.y += 28; sun.position.z += 60; }
  hemi.color.set(d.hor).lerp(new T3.Color(d.zen), .3); hemi.groundColor.set(d.hor).multiplyScalar(.6); hemi.intensity = d.st ? 2.6 : 1.25;
  R.toneMappingExposure = d.ex;
  scene.fog = new T3.FogExp2(new T3.Color(d.hor), Math.min(d.fog * .75, .012));
  const xe = R.xr.enabled; R.xr.enabled = false; U.uDisk.value = 0; const old = envRT; envRT = pm.fromScene(envScene, .03); scene.environment = envRT.texture; if (old) old.dispose(); U.uDisk.value = 1; if (vr) bakeSky(); R.xr.enabled = xe;
}

/* ---------- Procedural textures ---------- */
function canvasTex(w, h, fn, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = fn(i / w, j / h, i, j), k = (j * w + i) * 4; d[k] = p[0]; d[k + 1] = p[1]; d[k + 2] = p[2]; d[k + 3] = p[3] ?? 255; }
  x.putImageData(im, 0, 0); const t = new T3.CanvasTexture(c); if (srgb) t.colorSpace = T3.SRGBColorSpace; t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4; return t;
}
const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hs(i, j), hs(i + 1, j), f), lerp(hs(i, j + 1), hs(i + 1, j + 1), f), g); };
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// escama de pluma: 0 en el borde, 1 en el centro
function scale(u, v, nu, nv) { let best = 0; for (let r = 0; r < 2; r++) { const row = Math.floor(v * nv) + r, off = row % 2 ? .5 : 0, cu = (Math.floor(u * nu - off) + .5 + off) / nu, dx = (u - cu) * nu * 2, dy = (v * nv - row + .15); const d = 1 - Math.sqrt(dx * dx * .8 + (dy * .9) ** 2); if (d > best) best = d; } return clamp(best * 1.6, 0, 1); }

/* ---------- Birds ---------- */
// z: +delante. Cada especie pinta su plumaje con z real y t (1 dorso, -1 vientre)
const SPEC = {
  azulon: {
    name: 'Azulón', pts: 100, s: 2.05, flap: 15, bill: '#c9a431', leg: '#d9661f',
    paint(z, t, m, sc) {
      if (z > .345) return mixc([6, 48, 34], [26, 104, 66], m * .8 + .2 * t);
      if (z > .322) return [236, 234, 226];
      if (z > .17) return mixc([58, 28, 18], [104, 58, 38], sc);
      if (z < -.27 && z > -.37) return [20, 24, 24];
      if (z <= -.37) return mixc([200, 194, 182], [235, 232, 224], m);
      const top = sst(.1, .55, t), v = .5 + .5 * Math.sin(z * 900 + m * 22);
      return mixc(mixc([150, 148, 142], [206, 203, 196], v * .7 + .3 * sc), mixc([62, 52, 44], [112, 98, 84], sc), top);
    }, wing: ['#6e6358', '#8c8276', '#5a5048', '#2a3f9c']
  },
  hembra: {
    name: 'Azulón hembra', pts: 100, s: 1.95, flap: 15, bill: '#a8702c', leg: '#d9661f',
    paint(z, t, m, sc) { const b = z > .33 ? .8 : 1; const c = mixc([172, 136, 94], [72, 50, 32], sst(.25, .8, sc) * b); if (z > .4 && t > .35) return mixc(c, [54, 40, 28], .7); return mixc(c, [214, 188, 150], sst(-.3, -.95, t) * .45); },
    wing: ['#7a6148', '#94795c', '#584534', '#2a3f9c']
  },
  cerceta: {
    name: 'Cerceta', pts: 200, s: 1.55, flap: 21, bill: '#2b2d30', leg: '#4d5357',
    paint(z, t, m, sc) {
      if (z > .33) return (t > -.05 && t < .5 && z < .5) ? mixc([10, 74, 50], [30, 120, 76], m) : mixc([92, 40, 20], [142, 70, 34], m);
      if (z > .2) return mixc([206, 184, 146], [92, 74, 56], sst(.5, .9, sc));
      if (z < -.27) return t < 0 ? [226, 204, 120] : [30, 30, 28];
      const v = .5 + .5 * Math.sin(z * 1000 + m * 26); return mixc([128, 130, 130], [186, 186, 182], v * .8 * (t < .5 ? 1 : .4));
    }, wing: ['#6a645f', '#827b74', '#4c4743', '#157a4c']
  },
  colorado: {
    name: 'Pato colorado', pts: 150, s: 2.05, flap: 16, bill: '#d92f2a', leg: '#c94a34',
    paint(z, t, m, sc) {
      if (z > .36) return mixc([176, 74, 22], [230, 128, 52], m * .6 + .4 * sst(-.2, .8, t));
      if (z > .15 || z < -.27) return mixc([16, 14, 14], [42, 36, 34], sc);
      return t > .3 ? mixc([106, 80, 58], [142, 112, 84], sc) : t < -.45 ? [30, 26, 24] : mixc([214, 208, 198], [244, 241, 234], sc);
    }, wing: ['#85705c', '#9c8871', '#e4dfd6', '#ece8e0']
  },
  gaviota: {
    name: 'Gaviota', extra: true, pts: 150, s: 1.9, flap: 9, bill: '#e8b92e', leg: '#d8a060',
    paint(z, t, m, sc) { return z < .2 && t > .25 ? mixc([140, 150, 160], [176, 184, 192], sc) : z < -.36 ? [240, 240, 236] : mixc([222, 224, 224], [252, 252, 250], sc); }, wing: ['#98a3ad', '#abb5bd', '#33383d', '#dfe3e6']
  },
  urraca: {
    name: 'Urraca', extra: true, pts: 250, s: 1.5, flap: 17, bill: '#15161a', leg: '#1b1c20',
    paint(z, t, m, sc) { return z < .16 && z > -.24 && t < .1 ? mixc([222, 222, 220], [250, 250, 248], sc) : mixc([10, 12, 18], [34, 42, 62], m * .7 + .3 * sc); }, wing: ['#141a26', '#e8e8e6', '#dcdcda', '#17468a']
  },
  baron: {
    name: 'El Barón', extra: true, boss: true, pts: 3000, s: 4.7, flap: 7, bill: '#e07a1f', leg: '#e07a1f',
    paint(z, t, m, sc) { return z > .30 ? mixc([44, 34, 28], [82, 64, 50], m) : z > .22 ? [238, 234, 224] : t < -.35 ? mixc([188, 178, 162], [220, 212, 198], sc) : mixc([84, 74, 64], [146, 132, 116], sc); }, wing: ['#6d6156', '#8a7d70', '#3b342e', '#a9342a']
  },
  flamenco: {
    name: 'Flamenco', prot: true, pts: -500, s: 2.3, flap: 7.5, bill: '#e8a0a0', leg: '#e07a86',
    paint(z, t, m, sc) { return mixc([232, 150, 150], [250, 206, 200], .35 * m + .65 * sc); }, wing: ['#e0566a', '#ea7383', '#17120f', '#17120f']
  }
};
const BODY = [[-.50, .012, .012, .006, 0], [-.42, .065, .020, .012], [-.30, .098, .052, .008], [-.15, .128, .094, 0], [0, .140, .114, 0], [.12, .128, .112, .004], [.21, .094, .088, .014], [.28, .060, .062, .026], [.34, .046, .050, .034], [.39, .045, .051, .038], [.44, .053, .062, .042], [.485, .050, .058, .040], [.525, .036, .040, .032], [.55, .020, .020, .026]];
const FBODY = [[-.40, .012, .012, .01], [-.32, .05, .03, .01], [-.18, .10, .088, 0], [-.02, .125, .115, 0], [.10, .105, .10, .004], [.18, .062, .062, .012], [.24, .032, .034, .018], [.4, .024, .026, .022], [.6, .021, .023, .012], [.8, .021, .023, .0], [.93, .024, .026, -.002], [.985, .036, .040, -.006], [1.03, .034, .038, -.014], [1.07, .020, .022, -.026]];
function bodyGeo(S) {
  const P = [], UV = [], ix = [], N = 46, M = 20, z0 = S[0][0], z1 = S[S.length - 1][0];
  for (let i = 0; i <= N; i++) {
    const z = lerp(z0, z1, i / N); let k = 0; while (k < S.length - 2 && S[k + 1][0] < z) k++;
    const f = (z - S[k][0]) / (S[k + 1][0] - S[k][0]), cr = j => { const a = S[Math.max(k - 1, 0)][j], b = S[k][j], c = S[k + 1][j], d = S[Math.min(k + 2, S.length - 1)][j]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); };
    const rx = Math.max(cr(1), .004), ry = Math.max(cr(2), .004), y = cr(3);
    for (let j = 0; j <= M; j++) { const a = j / M * 6.2832; P.push(Math.sin(a) * rx, y - Math.cos(a) * ry, z); UV.push(j / M, i / N); if (i && j < M) { const c = i * (M + 1) + j, b = c - M - 1; ix.push(b, c, b + 1, b + 1, c, c + 1); } }
  }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(UV, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
class Geo {
  constructor() { this.p = []; this.c = []; this.i = []; }
  feather(x, y, z, ang, len, wid, col, droop = .02, edge = 1.35) {
    // eje: ang=0 hacia atrás (-z), PI/2 hacia fuera (+x)
    const dx = Math.sin(ang), dz = -Math.cos(ang), sx = Math.cos(ang), sz = Math.sin(ang), n = 5, b0 = this.p.length / 3, c = new T3.Color(col);
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = wid * (i === n ? .18 : i === 0 ? .55 : i === n - 1 ? .78 : 1), l = len * t, yy = y - droop * t * t;
      for (const [s, h, k] of [[-1, 0, edge], [0, .004, .62], [1, 0, edge * .88]]) { const kk = k * (1 - .18 * t); this.p.push(x + dx * l + sx * w * s, yy + h, z + dz * l + sz * w * s); this.c.push(c.r * kk, c.g * kk, c.b * kk); }
      if (i < n) for (let s = 0; s < 2; s++) { const a = b0 + i * 3 + s; this.i.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    }
  }
  build() { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
const featherMat = new T3.MeshStandardMaterial({ vertexColors: true, side: T3.DoubleSide, roughness: .72, envMapIntensity: .8 });
function makeSpecies(id) {
  const q = SPEC[id], fl = id === 'flamenco', S = fl ? FBODY : BODY, z0 = S[0][0], z1 = S[S.length - 1][0];
  const nu = fl ? 14 : 13, nv = fl ? 40 : 34;
  const map = canvasTex(192, 384, (u, v) => { const z = lerp(z1, z0, v), t = -Math.cos(u * 6.2832), m = vn(u * 40, v * 80), sc = clamp(scale(u + .012 * (vn(u * 30, v * 50) - .5), 1 - v + .012 * (vn(u * 33 + 9, v * 47) - .5), nu, nv) * .55 + m * .45, 0, 1); const c = q.paint(z, t, m, sc), k = .93 + .08 * sc + .14 * (m - .5); return [c[0] * k, c[1] * k, c[2] * k]; });
  const bump = canvasTex(192, 384, (u, v) => { const s = scale(u, 1 - v, nu, nv) * 200 + vn(u * 90, v * 200) * 40; return [s, s, s]; }, false);
  q.bodyG = bodyGeo(S); q.bodyM = new T3.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: .3, roughness: .66, envMapIntensity: .9 });
  const [c1, c2, c3, spec] = q.wing, L1 = fl ? .44 : .34, L2 = fl ? .52 : .42, IN = new Geo(), OUT = new Geo();
  const jit = (c, a = .1) => new T3.Color(c).multiplyScalar(1 + rnd(-a, a));
  for (let i = 0; i < 11; i++) { const f = i / 10, x = lerp(.0, L1, f); IN.feather(x, 0, .02, lerp(-.10, .12, f), lerp(.20, .19, f), .026, f > .25 || fl ? jit(spec, .06) : jit(c1), .014, 1.05); if (!fl && f > .25) IN.feather(x, -.003, .02, lerp(-.10, .12, f), .205, .024, '#e9e6de', .014, 1); }
  for (const [z, l, c, y, n] of [[.045, .115, c1, .006, 11], [.075, .09, c2, .011, 12], [.10, .065, c1, .015, 13]]) for (let i = 0; i < n; i++) { const f = i / (n - 1); IN.feather(f * L1, y, z + .015 * Math.sin(f * 3.1), lerp(-.05, .15, f), l, .022, jit(c), .012); }
  for (let i = 0; i < 10; i++) { const f = i / 9; OUT.feather(lerp(0, L2 * .32, f), .001 * i, lerp(.02, .075, f), lerp(.12, 1.42, Math.pow(f, .85)), lerp(.20, L2 * .72, Math.sin(f * 1.75) * .98 + .02), lerp(.026, .017, f), jit(c3), .03, 1.2); }
  for (const [z, l, c, y] of [[.05, .10, c1, .008], [.08, .075, c2, .013], [.098, .05, c1, .016]]) for (let i = 0; i < 9; i++) { const f = i / 8; OUT.feather(f * L2 * .36, y, z + .01 * f, lerp(.15, 1.25, f), l * (1 - .1 * f), .02, jit(c), .01); }
  q.inG = IN.build(); q.outG = OUT.build(); q.L1 = L1;
  const TL = new Geo(); for (let i = 0; i < 9; i++) { const f = i / 8 - .5; TL.feather(f * .05, .012 - Math.abs(f) * .01, z0 + .13, f * (id === 'urraca' ? .16 : .75), fl ? .14 : id === 'urraca' ? .46 : .17, .02, jit(id === 'azulon' ? '#d8d2c4' : fl ? c2 : c1), 0); } q.tailG = TL.build();
  // pico
  const B = [], bi = [], zb = z1 - .025, bl = fl ? .11 : .115;
  for (let i = 0; i <= 8; i++) { const f = i / 8, w = fl ? lerp(.018, .007, f) : (.020 + .006 * Math.sin(f * 3.1)) * (f > .9 ? .65 : 1), h = fl ? lerp(.02, .006, f) : lerp(.020, .006, Math.pow(f, .6)); const y = fl ? -.026 - .075 * f * f : .024 - .014 * f; for (let j = 0; j <= 10; j++) { const a = j / 10 * 6.2832; B.push(Math.sin(a) * w, y - Math.cos(a) * h, zb + bl * f * (fl ? .75 : 1)); if (i && j < 10) { const c = i * 11 + j, b = c - 11; bi.push(b, c, b + 1, b + 1, c, c + 1); } } }
  q.billG = new T3.BufferGeometry(); q.billG.setAttribute('position', new T3.Float32BufferAttribute(B, 3)); q.billG.setIndex(bi); q.billG.computeVertexNormals();
  q.billM = new T3.MeshStandardMaterial({ color: q.bill, roughness: .35 }); q.legM = new T3.MeshStandardMaterial({ color: q.leg, roughness: .6 });
}
Object.keys(SPEC).forEach(makeSpecies);
const eyeG = new T3.SphereGeometry(.0085, 8, 6), eyeM = new T3.MeshStandardMaterial({ color: 0x080605, roughness: .08 }), legG = new T3.CylinderGeometry(.007, .006, 1, 6).rotateX(Math.PI / 2), footG = new T3.ConeGeometry(.024, .07, 5).rotateX(Math.PI / 2).scale(1, .3, 1);
function makeBird(id) {
  const q = SPEC[id], g = new T3.Group(), b = new T3.Group(), fl = id === 'flamenco'; g.add(b);
  const add = (geo, m, p = b) => { const o = new T3.Mesh(geo, m); p.add(o); return o; };
  add(q.bodyG, q.bodyM); add(q.billG, q.billM); add(q.tailG, featherMat);
  for (const s of [-1, 1]) {
    add(eyeG, eyeM).position.set(s * (fl ? .032 : .046), fl ? .004 : .056, fl ? 1.01 : .475);
    const l = fl ? .62 : .13, leg = add(legG, q.legM); leg.scale.z = l; leg.position.set(s * .035, -.055, -.22 - l / 2); add(footG, q.legM).position.set(s * .035, -.055, -.24 - l);
  }
  const wings = [-1, 1].map(s => { const m = new T3.Group(); m.scale.x = s; m.position.set(s * .07, .055, .03); const sh = new T3.Group(), wr = new T3.Group(); m.add(sh); add(q.inG, featherMat, sh); wr.position.x = q.L1; add(q.outG, featherMat, wr); sh.add(wr); b.add(m); return { sh, wr }; });
  g.scale.setScalar(q.s); g.rotation.order = 'YXZ'; world.add(g);
  return { id, q, g, b, wings, ph: rnd(6), st: 'off', p: g.position, v: V(0, 0, 0), t: 0, hw: [0, 0], hp: 1, wh: 0, limp: 0, sag: 0, jolt: 0, side: 1, sz: 1, bomb: 0, pot: 0, pull: 0, pe: 0 };
}
// accesorios: olla de cobre en la cabeza y barril con mecha entre las patas
const potM = new T3.MeshStandardMaterial({ color: '#b8693a', metalness: 1, roughness: .28, side: T3.DoubleSide }), potG = new T3.LatheGeometry([[0, .10], [.05, .098], [.068, .085], [.072, 0], [.082, -.004]].map(q => new T3.Vector2(...q)), 26);
const barM = new T3.MeshStandardMaterial({ color: '#8c2318', roughness: .6 }), barG = new T3.LatheGeometry([[0, -.13], [.075, -.13], [.098, -.05], [.102, 0], [.098, .05], [.075, .13], [0, .13]].map(q => new T3.Vector2(...q)), 20), hoopG = new T3.TorusGeometry(.097, .008, 6, 24).rotateX(Math.PI / 2), hoopM = new T3.MeshStandardMaterial({ color: '#d9c38a', metalness: .9, roughness: .35 }), ropeG = new T3.CylinderGeometry(.005, .005, .12, 5), ropeM = new T3.MeshStandardMaterial({ color: '#cdb98f', roughness: 1 });
function gear(b, k, on) {
  if (on && !b[k + 'G']) {
    const g = new T3.Group(); b[k + 'G'] = g; b.b.add(g);
    if (k === 'pot') { g.add(new T3.Mesh(potG, potM)); const h = new T3.Mesh(new T3.CylinderGeometry(.008, .008, .16, 6).rotateX(Math.PI / 2), potM); h.position.set(0, .02, -.15); g.add(h); g.position.set(0, .078, .45); g.rotation.x = -.12; }
    else { g.add(new T3.Mesh(barG, barM)); for (const y of [-.06, .06]) { const h = new T3.Mesh(hoopG, hoopM); h.position.y = y; g.add(h); } for (const x of [-.04, .04]) { const c = new T3.Mesh(ropeG, ropeM); c.position.set(x, .18, 0); g.add(c); } const f = b.fuse = new T3.Sprite(new T3.SpriteMaterial({ map: flareT, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false })); f.position.set(.0, -.16, 0); g.add(f); g.position.set(0, -.31, -.06); }
  }
  if (b[k + 'G']) b[k + 'G'].visible = !!on; b[k] = on ? (b.q.boss ? 3 : 1) : 0;
}
const pool = {}, birds = [];
function getBird(id) { const l = pool[id] || (pool[id] = []); let b = l.find(o => o.st === 'off'); if (!b) { b = makeBird(id); l.push(b); birds.push(b); } b.g.visible = true; b.g.scale.setScalar(b.q.s * 1.2); return b; }
function flap(b, amp = 1, glide = 0) {
  const s = Math.sin(b.ph), c = Math.cos(b.ph), up = Math.max(c, 0);
  for (let i = 0; i < 2; i++) { const w = b.wings[i], hu = b.hw[i]; w.sh.rotation.z = (.12 + .78 * s * amp * (1 - .6 * hu)) * (1 - glide) + .2 * glide - .22 * hu; w.sh.rotation.y = -.10 * c; w.wr.rotation.z = (-.12 + .62 * Math.sin(b.ph - 1.05) * amp) * (1 - glide); w.wr.rotation.y = .62 * up * (1 - glide); w.sh.rotation.x = -.16 * c; }
  b.b.position.y = -.035 * s * amp;
}

/* ---------- Particles ---------- */
const EXS = []; let exi = 0;
function blast(p, k = 1) {
  if (!EXS.length) for (let i = 0; i < 26; i++) { const f = i % 13 < 1, o = new T3.Sprite(new T3.SpriteMaterial({ map: f ? flareT : puffT, transparent: true, depthWrite: false, fog: false, blending: f ? T3.AdditiveBlending : T3.NormalBlending })); o.visible = false; world.add(o); EXS.push({ o, f, l: 0 }); }
  for (let i = 0; i < 13; i++) { const e = EXS[exi++ % 26]; e.l = e.L = e.f ? .28 : rnd(.8, 1.6); const fire = !e.f && i < 7; if (e.f) e.l = e.L = .13; if (fire) e.l = e.L = rnd(.35, .6); e.k = k * (e.f ? 5 : fire ? rnd(2.4, 3.8) : rnd(2.8, 5)); e.o.visible = true; e.o.position.copy(p).add(e.f ? V(0, 0, .3) : V(rnd(-1.4, 1.4), rnd(-1, 1.4), rnd(-1, 1)).multiplyScalar(k)); e.v = V(rnd(-2, 2), rnd(.2, 2.4), rnd(-1, 1)); e.o.material.rotation = rnd(6); if (!e.f) e.o.material.color.set(fire ? pick(['#ff7a1c', '#ffae2e', '#f04a12']) : pick(['#4a4038', '#5b4d42', '#2e2824'])); e.o.renderOrder = fire ? 2 : e.f ? 3 : 1; }
}
function stepBlast(dt) { for (const e of EXS) if (e.l > 0) { e.l -= dt; const q = 1 - e.l / e.L; e.o.position.addScaledVector(e.v, dt); e.o.scale.setScalar(e.k * (e.f ? .5 + q : .45 + .9 * Math.sqrt(q))); e.o.material.opacity = e.f ? 1 - q : .85 * (1 - q) ** 1.3; if (e.l <= 0) e.o.visible = false; } }
const FN = 90, featherI = (() => { const G = new Geo(); G.feather(0, 0, .5, 0, 1, .16, '#ffffff', .22, 1); const m = new T3.InstancedMesh(G.build(), new T3.MeshStandardMaterial({ vertexColors: true, side: T3.DoubleSide, roughness: .8 }), FN); m.frustumCulled = false; world.add(m); return m; })();
const FE = Array.from({ length: FN }, () => ({ l: 0 })), dm = new T3.Object3D(); let fi = 0;
featherI.setColorAt(0, new T3.Color(1, 1, 1));
function burst(p, v, cols, n = 14) { for (let i = 0; i < n; i++) { const k = fi++ % FN, f = FE[k]; f.l = f.L = rnd(1.4, 3); f.p = p.clone().add(V(rnd(-.3, .3), rnd(-.2, .3), rnd(-.3, .3))); f.v = V(rnd(-3.2, 3.2), rnd(-1, 3.4), rnd(-3, 3)).addScaledVector(v, .25); f.r = [rnd(6), rnd(6), rnd(6)]; f.w = [rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)]; f.s = rnd(.13, .34); featherI.setColorAt(k, new T3.Color(pick(cols)).multiplyScalar(1.5)); } featherI.instanceColor.needsUpdate = true; }
const DN = 160, dropI = new T3.InstancedMesh(new T3.SphereGeometry(1, 6, 5), new T3.MeshStandardMaterial({ color: 0xdfe9ec, roughness: .05, metalness: .3, envMapIntensity: 1.6 }), DN);
dropI.frustumCulled = false; world.add(dropI); const DR = Array.from({ length: DN }, () => ({ l: 0 })); let di = 0, ri = 0;
function splash(x, z, k = 1) { for (let i = 0; i < 40 * k; i++) { const d = DR[di++ % DN], a = rnd(6.283), s = rnd(.4, 2) * k; d.l = 1.6; d.p = V(x, .05, z); d.v = V(Math.cos(a) * s, rnd(2.5, 7.5) * k, Math.sin(a) * s); d.s = rnd(.02, .075) * k; } U.uRip.value[ri++ % 6].set(x, z, 0, .5 * k); }
const soft = canvasTex(64, 64, (u, v) => { const d = Math.hypot(u - .5, v - .5) * 2; const a = Math.max(0, 1 - d) ** 1.6 * (.6 + .4 * vn(u * 9, v * 9)); return [255, 255, 255, a * 255]; });
const puffT = canvasTex(256, 256, (u, v) => { const f = (a, b) => .5 * vn(a * 5, b * 5) + .27 * vn(a * 11 + 3, b * 11) + .15 * vn(a * 23, b * 23 + 7) + .08 * vn(a * 47, b * 47), n = f(u, v), d = Math.hypot(u - .5, v - .5) * 2, a = sst(.12, .42, (1 - d) * .95 + (n - .5) * 1.25 - .06), l = clamp(.62 + (n - f(u + .025, v + .035)) * 3.4 + (.5 - v) * .35, .3, 1); return [255 * l, 255 * l, 255 * l, a * 255 * sst(1, .82, d)]; });
const flareT = canvasTex(96, 96, (u, v) => { const x = u - .5, y = v - .5, d = Math.hypot(x, y) * 2, a = Math.atan2(y, x), r = .45 + .5 * Math.abs(Math.sin(a * 2.5 + .6)) ** 3; const k = Math.max(0, 1 - d / r); return [255, 190 + 65 * k, 90 + 150 * k, Math.min(1, k * 1.7) * 255]; });
const smokes = Array.from({ length: 10 }, () => { const s = new T3.Sprite(new T3.SpriteMaterial({ map: soft, transparent: true, opacity: 0, depthWrite: false, fog: false })); s.visible = false; cam.add(s); return { s, l: 0 }; }); let si = 0;
const muzzle = new T3.Sprite(new T3.SpriteMaterial({ map: flareT, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); muzzle.visible = false; cam.add(muzzle);

/* ---------- Shotgun ---------- */
const gun = new T3.Group(), brl = new T3.Group(); cam.add(gun); gun.add(brl);
const shellsM = [];
const SK = { dob: [new T3.Group(), new T3.Group()], rep: [new T3.Group(), new T3.Group()], tra: [new T3.Group(), new T3.Group()] };
for (const [k, v] of [['pump', new T3.Group()], ['rec', null], ['stock', null]]) Object.defineProperty(SK, k, { value: v, writable: true });
{
  const wood = canvasTex(256, 256, (u, v) => { const w = vn(u * 5, v * 1.6) * 5 + v * 3 + vn(u * 26, v * 4) * .7, g = .5 + .5 * Math.sin(w * 9), f = vn(u * 190, v * 14); return mixc([58, 27, 12], [138, 76, 36], g * .65 + f * .35); });
  const woodM = new T3.MeshPhysicalMaterial({ map: wood, roughness: .42, clearcoat: .55, clearcoatRoughness: .25 });
  const check = canvasTex(128, 128, (u, v, i, j) => { const a = ((i + j) % 8 < 2 || (i - j + 256) % 8 < 2) ? 0 : 255; return [a, a, a]; }, false); check.repeat.set(3, 3);
  const gripM = new T3.MeshStandardMaterial({ map: wood, bumpMap: check, bumpScale: 1.6, roughness: .6 });
  const brush = canvasTex(64, 256, (u, v) => { const a = 90 + 70 * vn(u * 60, v * 5); return [a, a, a]; }, false);
  const blue = new T3.MeshStandardMaterial({ color: 0x1b2026, metalness: .95, roughness: .5, roughnessMap: brush, envMapIntensity: 1.35 });
  const eng = canvasTex(256, 128, (u, v) => { const x = u * 14, y = v * 9, s = Math.sin(x * 4 + Math.sin(y * 3) * 1.6) * Math.cos(y * 4 + Math.sin(x * 3) * 1.6), a = 210 - 110 * sst(.2, .02, Math.abs(s)); return [a, a, a]; }, false);
  const steel = new T3.MeshStandardMaterial({ color: 0xb4b4ae, metalness: 1, roughness: .42, bumpMap: eng, bumpScale: .35, envMapIntensity: 1.1 });
  const brass = new T3.MeshStandardMaterial({ color: 0xd6a84a, metalness: 1, roughness: .25 });
  const hole = new T3.MeshBasicMaterial({ color: 0x040404 });
  const M = (g, m, x, y, z, p = gun) => { const o = new T3.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  // los cañones pivotan en la bisagra
  brl.position.set(0, -.018, -.045); for (const k in SK) { brl.add(SK[k][0]); gun.add(SK[k][1]); } const [bD, rD] = SK.dob;
  const LEN = .70, zc = -LEN / 2 + .02;
  for (const y of [.030, .004]) { M(new T3.CylinderGeometry(.0108, .0128, LEN, 28, 1, true).rotateX(-Math.PI / 2), blue, 0, y, zc, bD); M(new T3.TorusGeometry(.0098, .0014, 8, 24), blue, 0, y, zc - LEN / 2, bD); M(new T3.CircleGeometry(.0095, 20), hole, 0, y, .0215, bD); }
  M(new T3.BoxGeometry(.0085, .0022, LEN), blue, 0, .0475, zc, bD); for (let i = 0; i < 15; i++) M(new T3.BoxGeometry(.005, .006, .010), blue, 0, .0435, .0 - i * .048, bD);
  for (let i = 0; i < 90; i++) if (i % 2) M(new T3.BoxGeometry(.0078, .0006, .0016), steel, 0, .0489, .01 - i * .0072, bD);
  M(new T3.SphereGeometry(.0030, 12, 10), brass, 0, .0510, zc - LEN / 2 + .008, bD);
  M(new T3.BoxGeometry(.004, .02, LEN * .96), blue, 0, .017, zc, bD);
  const loft = (S, m, p, px, py, pz) => { const P = [], UVs = [], ix = [], n = 24; S.forEach(([z, w, h, y, e], i) => { for (let j = 0; j <= n; j++) { const a = j / n * 6.2832, c = Math.cos(a), s = Math.sin(a), q = 2 / (e || 2.4); P.push(Math.sign(s) * Math.abs(s) ** q * w, y - Math.sign(c) * Math.abs(c) ** q * h, z); UVs.push(j / n * 1.5, z * 5); if (i && j < n) { const k = i * (n + 1) + j, b = k - n - 1; ix.push(b, b + 1, k, b + 1, k + 1, k); } } }); const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(UVs, 2)); g.setIndex(ix); g.computeVertexNormals(); const mm = m.clone(); mm.side = T3.DoubleSide; return M(g, mm, px, py, pz, p); };
  loft([[-.325, .003, .004, -.006], [-.315, .013, .013, -.007], [-.28, .0185, .0175, -.007], [-.17, .0205, .021, -.008], [-.05, .0205, .021, -.008], [.0, .0185, .019, -.007]], gripM, bD, 0, 0, 0);
  SK.rec = loft([[-.058, .017, .020, -.002, 5], [-.052, .0195, .0275, 0, 5], [0, .0205, .029, 0, 5], [.045, .0195, .027, -.001, 4], [.075, .015, .021, -.004, 3], [.088, .010, .014, -.006]], steel, rD, 0, 0, 0);
  SK.stock = loft([[.07, .0155, .021, -.006], [.10, .0165, .021, -.014], [.14, .0175, .024, -.030], [.18, .0185, .029, -.044], [.26, .021, .036, -.052], [.36, .022, .045, -.060]], woodM, gun, 0, 0, 0);
  const lev = M(new T3.CapsuleGeometry(.0042, .03, 6, 12).rotateX(Math.PI / 2), steel, 0, .030, .055, rD); lev.scale.y = .6; M(new T3.CylinderGeometry(.006, .006, .006, 16), steel, 0, .029, .032, rD);
  M(new T3.BoxGeometry(.007, .003, .012), blue, 0, .0235, .078, rD);
  M(new T3.TorusGeometry(.019, .0022, 8, 24, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), blue, 0, -.026, .04);
  loft([[.356, .020, .043, -.060, 3], [.360, .0225, .0462, -.0605, 3], [.374, .0225, .0462, -.0605, 3], [.379, .018, .041, -.0605, 3], [.380, .001, .001, -.0605]], new T3.MeshStandardMaterial({ color: 0x2a1512, roughness: .85 }), gun, 0, 0, 0);
  { // repetidora: un cañón, tubo cargador y guardamanos que corre
    const [B, Q] = SK.rep, P = SK.pump, cy = (r0, r1, l, mt, y, z, p) => M(new T3.CylinderGeometry(r0, r1, l, 28, 1).rotateX(-Math.PI / 2), mt, 0, y, z, p), blk = new T3.MeshStandardMaterial({ color: 0x23282c, metalness: .9, roughness: .38, envMapIntensity: 1.3 });
    cy(.0118, .0138, .72, blue, .027, -.34, B); M(new T3.TorusGeometry(.0108, .0016, 8, 24), blue, 0, .027, -.70, B); M(new T3.CircleGeometry(.0098, 20).rotateY(Math.PI), hole, 0, .027, -.7012, B);
    M(new T3.BoxGeometry(.007, .0024, .70), blue, 0, .0430, -.34, B); for (let i = 0; i < 80; i++) if (i % 2) M(new T3.BoxGeometry(.0064, .0006, .0018), steel, 0, .0445, .0 - i * .0082, B); M(new T3.SphereGeometry(.0032, 12, 10), brass, 0, .0465, -.688, B);
    cy(.0112, .0112, .56, blue, .0, -.26, B); cy(.0122, .0122, .02, steel, .0, -.545, B); M(new T3.BoxGeometry(.012, .03, .012), blue, 0, .014, -.50, B);
    B.add(P); loft([[-.40, .010, .010, -.002], [-.392, .0185, .0175, -.003, 3], [-.30, .0205, .0195, -.004, 3], [-.215, .0195, .0185, -.003, 3], [-.205, .012, .012, -.002]], gripM, P, 0, 0, 0); for (let i = 0; i < 7; i++) M(new T3.TorusGeometry(.0205, .0011, 6, 28), hole, 0, -.004, -.375 + i * .025, P);
    loft([[-.060, .0150, .024, .002, 5], [-.052, .0178, .0295, .002, 6], [.045, .0178, .0290, .0, 6], [.075, .0150, .0215, -.004, 3], [.088, .010, .014, -.006]], blk, Q, 0, 0, 0); M(new T3.BoxGeometry(.0016, .013, .046), steel, .0176, .012, -.012, Q); M(new T3.CylinderGeometry(.0035, .0035, .016, 12).rotateZ(Math.PI / 2), steel, .021, .010, .018, Q);
  }
  { // trabuco: latón, boca de campana y llave con pie de gato
    const [B, Q] = SK.tra, L = (P, mt) => M(new T3.LatheGeometry(P.map(q => new T3.Vector2(...q)), 40).rotateX(-Math.PI / 2), mt, 0, .016, .02, B), gold = brass.clone(), iron = blue; gold.side = T3.DoubleSide; gold.roughness = .3; const dk = hole.clone(); dk.side = T3.DoubleSide;
    L([[.0, .0], [.0185, .0], [.0185, .10], [.0165, .12], [.0160, .30], [.0180, .37], [.0250, .425], [.0390, .468], [.0420, .474], [.0405, .479], [.0360, .474]], gold); L([[.0360, .474], [.0225, .428], [.0150, .37], [.0140, .30], [.0, .30]], dk);
    for (const [z, q] of [[-.09, .0192], [-.28, .0172], [-.335, .0182]]) M(new T3.TorusGeometry(q, .0019, 8, 30), iron, 0, .016, z, B); for (const z of [-.13, -.15, -.17]) M(new T3.TorusGeometry(.0166, .0022, 8, 30), new T3.MeshStandardMaterial({ color: z === -.15 ? 0xf3e7c8 : 0xc0311d, roughness: .5 }), 0, .016, z, B);
    loft([[-.275, .004, .005, -.004], [-.262, .015, .013, -.006], [-.15, .0190, .0175, -.007], [-.05, .0205, .021, -.008], [.0, .0185, .019, -.007]], gripM, B, 0, 0, 0);
    loft([[-.058, .017, .021, -.002, 5], [-.050, .0195, .0275, 0, 5], [.045, .0195, .027, -.001, 4], [.075, .015, .021, -.004, 3], [.088, .010, .014, -.006]], brass, Q, 0, 0, 0);
    const h = M(new T3.CapsuleGeometry(.0042, .030, 6, 12), iron, .014, .038, .030, Q); h.rotation.x = .5; M(new T3.SphereGeometry(.0065, 12, 10), iron, .014, .054, .022, Q); M(new T3.BoxGeometry(.012, .010, .020), iron, .014, .026, -.018, Q);
  }
  const red = new T3.MeshStandardMaterial({ color: 0xb3261a, roughness: .45 });
  for (let i = 0; i < 2; i++) { const s = new T3.Group(); M(new T3.CylinderGeometry(.0095, .0095, .045, 18).rotateX(Math.PI / 2), red, 0, 0, -.012, s); M(new T3.CylinderGeometry(.0102, .0102, .016, 18).rotateX(Math.PI / 2), brass, 0, 0, .014, s); s.visible = false; gun.add(s); shellsM.push({ s, l: 0, v: V(0, 0, 0) }); }
}
// junta las piezas fijas que comparten material: de unas 200 llamadas de dibujo a unas 20
function fuse(g) {
  const by = new Map(); for (const o of [...g.children]) if (o.isMesh) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); }
  for (const [m, l] of by) { if (l.length < 2) continue; const P = [], N = [], T = [], I = []; for (const o of l) { o.updateMatrix(); const q = o.geometry.clone().applyMatrix4(o.matrix), b = P.length / 3, n = q.attributes.position.count; for (const [k, A] of [['position', P], ['normal', N], ['uv', T]]) for (const v of q.attributes[k].array) A.push(v); if (q.index) for (const v of q.index.array) I.push(v + b); else for (let i = 0; i < n; i++) I.push(i + b); g.remove(o); } const G2 = new T3.BufferGeometry(); G2.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G2.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); G2.setAttribute('uv', new T3.Float32BufferAttribute(T, 2)); G2.setIndex(I); g.add(new T3.Mesh(G2, m)); }
}
for (const k of ['dob', 'rep', 'tra']) SK[k].forEach(fuse); fuse(SK.pump);
const GP = V(0, 0, 0), aimQ = new T3.Quaternion(), aimT = new T3.Quaternion(), aimD = V(0, .1, -1); let kick = 0, kickV = 0, brk = 0, pumpT = 0;
function dress(id) { // el cañón largo es la superpuesta estirada, con báscula dorada y madera oscura
  const k = id === 'lar' ? 'dob' : id; for (const q in SK) SK[q][0].visible = SK[q][1].visible = q === k; SK.dob[0].scale.z = id === 'lar' ? 1.28 : 1;
  SK.rec.material.color.set(id === 'lar' ? '#c48d35' : '#b4b4ae'); SK.stock.material.color.set({ lar: '#75564b', rep: '#cbb596', tra: '#ff9d80' }[id] || '#ffffff');
}
// retratos para la armería: se dibujan una vez con el propio motor y se copian a una imagen
let PICS = null;
function pics() {
  if (PICS) return PICS; PICS = {}; const w = Math.min(340, W), h = Math.min(Math.round(w * .29), H), sc = new T3.Scene(), oc = new T3.OrthographicCamera(-.68, .68, .68 * h / w, -.68 * h / w, .1, 5), ex = R.toneMappingExposure, pr = R.getPixelRatio(), L = new T3.DirectionalLight(0xffffff, 3.2);
  sc.background = new T3.Color('#ded6c2'); sc.environment = scene.environment; L.position.set(2, 3, 1); { const F = new T3.DirectionalLight(0xfff4e0, 2.4); F.position.set(3, .4, -1.2); sc.add(F); } sc.add(L, L.target, new T3.HemisphereLight(0xffffff, 0x8a7a60, 1.6)); oc.position.set(2, .4, -.27); oc.lookAt(0, -.022, -.27);
  const vis = gun.visible; sc.add(gun); gun.visible = true; gun.position.set(0, 0, 0); gun.quaternion.identity(); brl.rotation.x = 0; SK.pump.position.z = 0; R.toneMappingExposure = 1; R.setScissorTest(true); R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h);
  for (const id in GUNS) { dress(id); R.render(sc, oc); const c = document.createElement('canvas'); c.width = Math.round(w * pr); c.height = Math.round(h * pr); c.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - c.height, c.width, c.height, 0, 0, c.width, c.height); PICS[id] = c.toDataURL('image/png'); }
  R.setScissorTest(false); R.setViewport(0, 0, W, H); R.toneMappingExposure = ex; (vr ? hand : cam).add(gun); gun.visible = vis; dress(G.gun); draw(); return PICS;
}

/* ---------- Sound ---------- */
let AC = null, OUT = null, REV = null, AMB = null, sound = true, noiseB = null;
/* iPhone: el interruptor de silencio calla el audio de las webs salvo que se pida la categoría de reproducción.
   Se pide de forma directa y, además, con una pista muda en bucle para los iOS que no tienen esa opción. */
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); let hush = null;
function loudMode(on) {
  try { const ty = on ? 'playback' : 'auto'; if (navigator.audioSession && navigator.audioSession.type !== ty) navigator.audioSession.type = ty; } catch (e) { }
  if (!IOS) return;
  try {
    if (!hush && on) { const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); hush = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); hush.loop = true; hush.setAttribute('playsinline', ''); }
    if (hush) { if (on) { if (hush.paused) hush.play().catch(() => { }); } else hush.pause(); }
  } catch (e) { }
}
/* Se llama en cada toque. Si el audio sigue parado, o dice que va pero su reloj no avanza (pasa en iPhone tras una
   llamada o al volver de otra app), se tira y se crea de nuevo dentro del propio toque. */
let acT = 0, acC = -1, acN = 0;
function initAudio(e) {
  if (e && e.type === 'pointerdown' && e.pointerType !== 'mouse') return; // con el dedo, iOS solo da permiso al levantarlo
  if (sound) loudMode(true);
  if (AC) {
    const now = performance.now(), ok = AC.state === 'running' && AC.currentTime !== acC;
    if (ok || !acT) { acT = now; acC = AC.currentTime; } else if (now - acT > 900 && acN < 4) { acN++; try { AC.close().catch(() => { }); } catch (x) { } AC = null; }
    if (AC) { if (AC.state !== 'running') AC.resume().catch(() => { }); return; }
  }
  acT = 0; acC = -1;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  AC = new C(); const cp = AC.createDynamicsCompressor(); cp.connect(AC.destination); OUT = AC.createGain(); OUT.gain.value = sound ? .9 : 0; OUT.connect(cp); mesa();
  const sr = AC.sampleRate; noiseB = AC.createBuffer(1, sr * 2, sr); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = AC.createBuffer(2, sr * 2.6, sr); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let l = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; l += ((Math.random() * 2 - 1) - l) * lerp(.5, .06, Math.min(t / 1.8, 1)); x[i] = l * Math.exp(-t * 2.3) * (1 + 1.6 * Math.exp(-(((t - .34 - c * .05) / .03) ** 2)) + 1.1 * Math.exp(-(((t - .72 + c * .06) / .05) ** 2))); } }
  REV = AC.createConvolver(); REV.buffer = ir; REV.connect(OUT);
  // viento y carrizo
  const w = AC.createBufferSource(); w.buffer = noiseB; w.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = .5; AMB = AC.createGain(); AMB.gain.value = .035; const lf = AC.createOscillator(), lg = AC.createGain(); lf.frequency.value = .13; lg.gain.value = 260; lf.connect(lg).connect(f.frequency); w.connect(f).connect(AMB).connect(OUT); w.start(); lf.start(); if (AC.state !== 'running') AC.resume().catch(() => { });
}
function nz(t, dur, type, f0, f1, g, wet = 0, q = .7, pan = 0) { const s = AC.createBufferSource(); s.buffer = noiseB; const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const a = AC.createGain(); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); let o = s.connect(f).connect(a); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); o = o.connect(p); } o.connect(OUT); if (wet) { const w = AC.createGain(); w.gain.value = wet; o.connect(w).connect(REV); } s.start(t, rnd(1)); s.stop(t + dur + .02); }
function tn(t, dur, type, f0, f1, g, wet = 0) { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const a = AC.createGain(); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(a).connect(OUT); if (wet) { const w = AC.createGain(); w.gain.value = wet; a.connect(w).connect(REV); } o.start(t); o.stop(t + dur + .02); }
const S = {
  pump() { const t = AC.currentTime + .09; nz(t, .05, 'bandpass', 1500, 800, .55, .05, 2.5); nz(t + .1, .05, 'bandpass', 2100, 1000, .65, .06, 2.5); tn(t + .1, .04, 'triangle', 280, 140, .16); },
  load1() { const t = AC.currentTime; nz(t, .035, 'bandpass', 1700, 900, .5, .03, 3); nz(t + .05, .03, 'bandpass', 2600, 1500, .4, .03, 4); },
  trab() { const t = AC.currentTime; nz(t, .05, 'highpass', 1800, 700, .8, .4); nz(t, .55, 'lowpass', 3600, 90, 1.5, 1); tn(t, .5, 'sine', 95, 26, 1.4, .4); for (let i = 0; i < 3; i++) nz(t + .12 + i * .07, .05, 'bandpass', 3000 + i * 700, 2400, .22, .5, 3); },
  coin() { const t = AC.currentTime; tn(t, .09, 'square', 988, 988, .06); tn(t + .08, .35, 'square', 1319, 1319, .07, .2); },
  shot() { const t = AC.currentTime; nz(t, .035, 'highpass', 2500, 1200, .9, .3); nz(t, .26, 'lowpass', 5200, 220, 1.25, .9); tn(t, .24, 'sine', 125, 34, 1.1, .3); },
  open() { const t = AC.currentTime; nz(t, .03, 'bandpass', 2600, 1800, .5, .05, 3); tn(t, .03, 'square', 900, 500, .05); nz(t + .09, .05, 'bandpass', 1300, 700, .4, .05, 2); },
  shell() { const t = AC.currentTime; for (let i = 0; i < 2; i++) { nz(t + i * .13, .035, 'bandpass', 1900, 1000, .4, .03, 3); } },
  close() { const t = AC.currentTime; nz(t, .05, 'bandpass', 1700, 700, .8, .08, 2); tn(t, .07, 'triangle', 330, 120, .25); },
  dry() { nz(AC.currentTime, .02, 'bandpass', 3000, 2200, .35, 0, 4); },
  boom() { const t = AC.currentTime; nz(t, 1.1, 'lowpass', 1800, 60, 1.5, .8); nz(t, .08, 'highpass', 1500, 800, .7, .3); tn(t, .8, 'sine', 90, 24, 1.3, .3); },
  clonc() { const t = AC.currentTime;[620, 1480, 2310].forEach((f, i) => tn(t, .55 - i * .12, 'sine', f, f * .985, .3 / (i + 1), .4)); nz(t, .03, 'bandpass', 3000, 2000, .6, .1, 3); },
  mist() { const t = AC.currentTime; nz(t, 2.2, 'lowpass', 300, 900, .28, .6); nz(t + .5, 1.8, 'bandpass', 700, 300, .16, .6, .8); },
  steal() { const t = AC.currentTime; for (let i = 0; i < 6; i++) nz(t + i * .07, .045, 'bandpass', 2600, 1900, .5, .05, 6); },
  thunder() { const t = AC.currentTime; nz(t + .25, 2.4, 'lowpass', 420, 50, .9, .9); },
  frenzy() { const t = AC.currentTime;[392, 523, 659, 784, 1047].forEach((f, i) => tn(t + i * .055, .5, 'sawtooth', f, f, .07, .5)); },
  splash(p) { const t = AC.currentTime; nz(t, .5, 'lowpass', 2600, 280, .55, .15, .7, p); nz(t + .06, .7, 'highpass', 1800, 3600, .10, .1, .7, p); },
  hit(p) { nz(AC.currentTime, .10, 'lowpass', 900, 220, .5, 0, .7, p); },
  wings(p) { const t = AC.currentTime; for (let i = 0; i < 7; i++) nz(t + i * .075, .055, 'bandpass', 620, 330, .17 * (1 - i * .09), .05, 1.1, p); },
  quack(p, hi = 1, n = 2) {
    const t0 = AC.currentTime; for (let i = 0; i < n; i++) {
      const t = t0 + i * rnd(.19, .24), o = AC.createOscillator(), a = AC.createGain(), f1 = AC.createBiquadFilter(), f2 = AC.createBiquadFilter(), m = AC.createGain(); o.type = 'sawtooth'; const f = 215 * hi * rnd(.94, 1.06);
      o.frequency.setValueAtTime(f * .9, t); o.frequency.linearRampToValueAtTime(f * 1.12, t + .03); o.frequency.exponentialRampToValueAtTime(f * .72, t + .16);
      f1.type = 'bandpass'; f1.frequency.value = 1150 * hi; f1.Q.value = 3.5; f2.type = 'bandpass'; f2.frequency.value = 2300 * hi; f2.Q.value = 5; a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(.42 * (1 - i * .12), t + .015); a.gain.exponentialRampToValueAtTime(.001, t + .17);
      o.connect(f1).connect(a); o.connect(f2).connect(a); let e = a; if (AC.createStereoPanner) { const q = AC.createStereoPanner(); q.pan.value = clamp(p, -1, 1); e = a.connect(q); } e.connect(OUT); m.gain.value = .25; e.connect(m).connect(REV); o.start(t); o.stop(t + .2);
    }
  },
  combo(n) { const t = AC.currentTime, f = 440 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(n - 1, 10)] / 12); tn(t + .03, .30, 'triangle', f, f, .16, .35); tn(t + .03, .16, 'sine', f * 2, f * 2, .06, .35); },
  perfect() { const t = AC.currentTime; nz(t, .03, 'bandpass', 3200, 2400, .5, .05, 4); tn(t + .02, .2, 'triangle', 988, 988, .14, .3); },
  prize() { const t = AC.currentTime; [523, 659, 784, 1047].forEach((f, i) => tn(t + i * .07, .4, 'triangle', f, f, .13, .5)); },
  tick() { tn(AC.currentTime, .06, 'square', 1200, 1100, .05); },
  good() { const t = AC.currentTime;[392, 587].forEach((f, i) => tn(t + i * .14, .9, 'sine', f, f * .995, .12, .5)); },
  bad() { const t = AC.currentTime; tn(t, .5, 'triangle', 220, 150, .22, .3); },
  chirp() { const t = AC.currentTime, f = rnd(2400, 4200), n = 2 + rnd(4) | 0; for (let i = 0; i < n; i++) tn(t + i * .11, .07, 'sine', f * rnd(.95, 1.1), f * rnd(.8, 1.2), .018, .9); }
};
/* ---------- Sonido con grabaciones y posición ----------
   Cada sonido es un archivo de la carpeta sonidos/. Si alguno no llega a cargarse suena el de siempre, hecho con osciladores.
   Lo que ocurre en el paisaje sale de su sitio (HRTF): se oye por dónde viene un ave aunque no la mires, llega más apagado
   cuanto más lejos está y con el retraso real del sonido en el aire. */
const TOMAS = /*TOMAS*/{};
const crudo = {}, buf = {}, ult = {}, vivas = new Set(); let BUS = null, LENTO = null, ambV = {}, coroT = 3, calla = 0, avesV = new Map();
const ficha = Object.entries(TOMAS).filter(([k]) => !k.startsWith('mus_')).flatMap(([k, n]) => n === 1 ? [k] : Array.from({ length: n }, (_, i) => k + (i + 1)));
if (location.protocol !== 'file:') for (const f of ficha) fetch('sonidos/' + f + '.ogg').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => { crudo[f] = b; abre(f); }).catch(() => { });
function abre(f) { if (AC && crudo[f] && !buf[f]) { const b = crudo[f]; delete crudo[f]; try { AC.decodeAudioData(b, d => { buf[f] = d; }, () => { }); } catch (e) { } } }
// mesa de mezclas: cinco grupos y un limitador al final, para que un disparo no sature
function mesa() {
  const G1 = () => AC.createGain(); BUS = { gen: AC }; LENTO = AC.createBiquadFilter(); LENTO.type = 'lowpass'; LENTO.frequency.value = 20000; LENTO.Q.value = .3; const lim = AC.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 14; lim.attack.value = .0015; lim.release.value = .16; LENTO.connect(lim); lim.connect(OUT);
  for (const [k, v] of [['arma', .95], ['fx', 1], ['aves', 1], ['amb', .9], ['mus', .75], ['ui', .7]]) { BUS[k] = G1(); BUS[k].gain.value = BUS[k].v = v; BUS[k].connect(k === 'mus' || k === 'ui' ? lim : LENTO); }
  const e = AC.createConvolver(), sr = AC.sampleRate, n = sr * 2.2 | 0, ir = AC.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / sr; l += ((Math.random() * 2 - 1) - l) * lerp(.35, .08, Math.min(t / 1.4, 1)); x[i] = l * (.25 * Math.exp(-t * 9) + Math.exp(-(((t - .5 - c * .05) / .07) ** 2)) + .7 * Math.exp(-(((t - .86 + c * .06) / .1) ** 2)) + .3 * Math.exp(-(((t - 1.35) / .2) ** 2))); } }
  e.buffer = ir; e.connect(LENTO); BUS.eco = G1(); BUS.eco.gain.value = .8; BUS.eco.connect(e); ambV = {}; avesV = new Map(); vivas.clear(); platos = {}; suena = null; banda.m = banda.p = undefined;
  BUS.ban = G1(); BUS.ban.v = 1; BUS.meq = AC.createBiquadFilter(); BUS.meq.type = 'peaking'; BUS.meq.frequency.value = 2600; BUS.meq.Q.value = .6; BUS.mlp = AC.createBiquadFilter(); BUS.mlp.type = 'lowpass'; BUS.mlp.frequency.value = 20000; BUS.mniv = G1(); BUS.mniv.gain.value = 1; BUS.vol = G1(); BUS.vol.gain.value = VOLM[DB.mus] ?? VOLM[2]; BUS.ban.connect(BUS.meq).connect(BUS.mlp).connect(BUS.mniv).connect(BUS.vol).connect(lim); for (const f of Object.keys(crudo)) abre(f);
}
const lista = () => AC && AC.state === 'running' && sound && BUS && BUS.gen === AC;
const toma = k => { const n = TOMAS[k]; if (!n) return null; if (n === 1) return buf[k]; let i = 1 + (Math.random() * n | 0); if (i === ult[k]) i = i % n + 1; ult[k] = i; return buf[k + i] || buf[k + '1']; };
const oido = V(0, EYE, 0), oidoQ = new T3.Quaternion(), oF = V(0, 0, 0), oU = V(0, 0, 0), REFD = 9;
const lejos = d => clamp(17000 * Math.exp(-d / 48), 900, 17000);
/* o: bus, g volumen, r tono, p posición, en: ave que lo emite, wet eco, loop, t retraso, ref distancia a la que suena a su volumen */
function toca(k, o = {}) {
  if (!lista()) return null; const b = toma(k); if (!b) return null; if (o.p && !o.loop && vivas.size > 22) return null;
  const s = AC.createBufferSource(), a = AC.createGain(), t = AC.currentTime + (o.t || 0); s.buffer = b; s.playbackRate.value = o.r || 1; s.loop = !!o.loop; a.gain.value = o.g ?? 1; let n = s, v = { s, a, b: o.en, r: o.r || 1 }, d = 0;
  if (o.p) {
    d = oido.distanceTo(o.p); v.f = AC.createBiquadFilter(); v.f.type = 'lowpass'; v.f.Q.value = .2; v.f.frequency.value = lejos(d); v.p = AC.createPanner(); v.p.panningModel = o.eq ? 'equalpower' : 'HRTF'; v.p.distanceModel = 'inverse'; v.p.refDistance = o.ref || REFD; v.p.rolloffFactor = 1; sitio(v.p, o.p, true); n = s.connect(v.f).connect(a).connect(v.p);
  } else n = s.connect(a);
  n.connect(BUS[o.bus || 'fx']); if (o.wet) { v.w = AC.createGain(); v.w.gain.value = o.wet; (v.p ? a : n).connect(v.w).connect(BUS.eco); if (v.p) v.w.gain.value *= Math.min(1, REFD * 1.6 / Math.max(d, REFD)); }
  s.start(t + (o.p && !o.loop ? Math.min(d / 343, .3) : 0), o.loop ? rnd(b.duration) : 0); vivas.add(v); s.onended = () => { vivas.delete(v); try { a.disconnect(); v.p?.disconnect(); v.w?.disconnect(); } catch (e) { } }; return v;
}
function sitio(p, q, ya) { if (p.positionX) { if (ya) { p.positionX.value = q.x; p.positionY.value = q.y; p.positionZ.value = q.z; } else { const t = AC.currentTime; p.positionX.setTargetAtTime(q.x, t, .03); p.positionY.setTargetAtTime(q.y, t, .03); p.positionZ.setTargetAtTime(q.z, t, .03); } } else p.setPosition(q.x, q.y, q.z); }
const va = (g, v, c = .3) => g.setTargetAtTime(v, AC.currentTime, c);
const fuera = (v, c = .15) => { if (!v) return; try { va(v.a.gain, 0, c); v.s.stop(AC.currentTime + c * 6); } catch (e) { } };
const agacha = (g, s) => { if (!lista()) return; const t = AC.currentTime; for (const k of ['amb', 'aves', 'mus', 'ban']) { const p = BUS[k].gain; p.cancelScheduledValues(t); p.setTargetAtTime(BUS[k].v * (k === 'ban' ? Math.max(g, .5) : g), t, .012); p.setTargetAtTime(BUS[k].v, t + s, .55); } };
// voces de cada ave: [grabación, tono, volumen, segundos entre reclamos]
const VOZ = { azulon: ['pato', .9, .9, 2.6, 5], hembra: ['pato', 1.02, 1.15, 1.6, 3.6], cerceta: ['cerceta', 1, 1, 1.4, 3.2], colorado: ['pato', .78, .85, 2.4, 5], gaviota: ['gaviota', 1, 1.2, 1.6, 3.4], urraca: ['urraca', 1, 1.2, 1.4, 3], flamenco: ['ganso', 1.16, .8, 1.6, 3.4], baron: ['pato', .5, 2.2, 1.8, 3.4] };
const ALA = { cerceta: 'alas_silbo', azulon: 'alas_silbo', hembra: 'alas_silbo', colorado: 'alas_pato', gaviota: 'alas_grande', urraca: 'alas_pato', flamenco: 'alas_grande', baron: 'alas_grande' }, LAT = { alas_silbo: 4, alas_pato: 4, alas_grande: 2 };
function canta(b, k = 1, g = 1) { let v = VOZ[b.id]; if (v && !TOMAS[v[0]] && b.id === 'cerceta') v = ['pato', 1.5, .8]; return v && toca(v[0], { bus: 'aves', p: b.p, en: b, r: v[1] * k * rnd(.95, 1.05) / Math.sqrt(b.sz || 1), g: v[2] * g, wet: .35 }); }
const aviso = (k, s, malo = 0) => { const v = toca(k, { bus: 'mus', r: enTono(malo), g: malo ? .75 : 1 }); if (v) { const t = AC.currentTime, p = BUS.ban.gain; p.cancelScheduledValues(t); p.setTargetAtTime(.25, t, .06); p.setTargetAtTime(1, t + s, .7); } return v; };
/* Cada función recibe lo mismo que la antigua. Devolver algo falso hace sonar la versión sintética. */
const Z = {
  tiro() { const v = toca('tiro_' + G.gun, { bus: 'arma', r: rnd(.97, 1.03) }); if (v) { agacha(.22, .22); calla = Math.max(calla, rnd(2.5, 4.5)); } return v; },
  shot: () => toca('tiro_dob', { bus: 'arma' }), trab: () => Z.tiro(), pump: () => toca('corredera', { bus: 'arma', t: .09, r: rnd(.97, 1.03) }), load1: () => toca('cargar', { bus: 'arma', r: rnd(.95, 1.05) }), dry: () => toca('seco', { bus: 'arma' }),
  open: () => toca('abrir', { bus: 'arma', r: rnd(.96, 1.04) }), shell() { const a = toca('cartucho', { bus: 'arma', r: rnd(.95, 1.05) }); if (a && gs().cap > 1) toca('cartucho', { bus: 'arma', t: .17, r: rnd(.95, 1.05) }); return a; }, close: () => toca('cerrar', { bus: 'arma', r: rnd(.97, 1.03) }),
  boom(p) { const v = toca('explosion', { p: p?.isVector3 ? p : V(0, 4, -20), g: 2.6, ref: 14 }); if (v) { agacha(.3, .5); calla = 5; } return v; }, clonc: b => toca('olla', { p: b?.p, g: 2, r: rnd(.94, 1.06), wet: .4 }),
  hit: b => toca('impacto', { p: b?.p, g: 1.4, r: rnd(.9, 1.1) }), splash: b => toca('chapuzon', { p: b?.p, g: 1.5, r: rnd(.92, 1.1) / Math.cbrt((b?.q?.s || 2) / 2), wet: .25 }), wings(b) { toca('salpica', { p: b?.p, g: 1.4 }); return toca('salpica', { p: b?.p, g: 1, t: .16, r: .85 }); },
  quack(b, hi = 1, n) { if (b?.p) return canta(b, hi === 1 || hi === 1.5 ? 1 : hi, hi > 1 && hi < 1.3 ? 1.5 : 1); if (hi < .6) return toca('pato', { bus: 'aves', p: V(-14, 7, -30), r: .5, g: 3, wet: .6 }); return toca('pato', { bus: 'aves', r: 1.02 * hi, g: .5, t: (hi - .9) * 5 }); },
  thunder() { const a = rnd(-1.2, 1.2), v = toca('trueno', { bus: 'amb', p: V(Math.sin(a) * 60, 30, -Math.cos(a) * 60), ref: 55, t: rnd(.25, .9), r: rnd(.9, 1.1), g: 1.5, eq: 1 }); if (v?.f) v.f.frequency.value = 6000; return v; },
  steal: b => b?.p && toca('urraca', { bus: 'aves', p: b.p, g: 2, r: 1.1 }), coin: () => toca('moneda', { bus: 'ui' }), combo: n => toca('nota', { bus: 'mus', r: enTono() * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(n - 1, 10)] / 12), t: .03 }),
  perfect: () => toca('perfecta', { bus: 'mus', r: enTono() }), prize: () => toca('premio', { bus: 'mus', r: enTono() }), ach: () => toca('logro', { bus: 'mus', r: enTono() }), good: () => aviso('inicio', 1.2), win: () => aviso('superada', 2.6), bad: () => aviso('fallo', 2, 1), protect: () => aviso('fallo', .8, 1), tick: () => toca('tic', { bus: 'ui' }), over: () => toca('ui_pasa', { bus: 'ui' }), ok: () => toca('ui_ok', { bus: 'ui' }), frenzy: () => toca('logro', { bus: 'mus' }),
  mist: () => { const v = toca('viento', { bus: 'amb', g: .01, r: .75 }); if (!v) return v; const t = AC.currentTime; v.a.gain.setTargetAtTime(.6, t, .7); v.a.gain.setTargetAtTime(.0001, t + 2.6, .7); v.s.stop(t + 6); return v; }
};
const FALLO = { ach: 'prize', win: 'good', protect: 'bad', ok: 'close', over: null, tiro: null };
const snd = (k, ...a) => {
  if (!AC || AC.state !== 'running' || !sound) return; try { if (Z[k]?.(...a)) return; } catch (e) { }
  if (k === 'tiro') k = gs().pel ? 'trab' : 'shot'; else if (k in FALLO) k = FALLO[k]; if (!k) return;
  try { S[k](...a.map(q => q && typeof q === 'object' ? clamp((q.p || q).x / 14, -1, 1) : q)); } catch (e) { }
};
/* ---------- Banda sonora ----------
   Cada jornada tiene un tema con dos capas que van a la vez: una base tranquila y otra con ritmo y melodía que entra
   según la racha y lo que quede de jornada. El menú, el frenesí, El Barón y el final tienen su propio tema.
   Los archivos llevan .25 s de más por cada lado para que la vuelta no salte. */
const TEMA = { menu: ['mus_menu'], manana: ['mus_manana', 'mus_manana_t'], tarde: ['mus_tarde', 'mus_tarde_t'], noche: ['mus_noche', 'mus_noche_t'], frenesi: ['mus_frenesi'], baron: ['mus_baron'], final: ['mus_final'] };
const DIA = { 'Alba': 'manana', 'Mañana clara': 'manana', 'Niebla': 'noche', 'Tarde dorada': 'tarde', 'Ocaso': 'tarde', 'Luna llena': 'noche' };
const TONO = { menu: [2, 2], manana: [2, 2], tarde: [0, -3], noche: [5, 2], frenesi: [0, -3], baron: [5, 2], final: [2, 2] }; // semitonos para que los avisos casen con lo que suena
const VOLM = [0, .32, .65, 1.1], NOMM = ['no', 'baja', 'media', 'alta']; let suena = null, platos = {}, musB = {};
const enTono = (malo = 0) => 2 ** ((suena && DB.mus ? TONO[suena][malo] : 0) / 12);
function trae(k) { for (const f of TEMA[k]) if (!musB[f] && TOMAS[f] && location.protocol !== 'file:') { musB[f] = 1; fetch('sonidos/' + f + '.ogg').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => AC.decodeAudioData(b)).then(b => { musB[f] = b; }).catch(() => { setTimeout(() => { if (musB[f] === 1) delete musB[f]; }, 8000); }); } return TEMA[k].every(f => musB[f]?.duration); }
function musVol(c = .2) { if (BUS && BUS.gen === AC) va(BUS.vol.gain, VOLM[DB.mus] ?? VOLM[2], c); }
function pideMus() { DB.mus = ((DB.mus ?? 2) + 1) % 4; save(false); musVol(); }
function banda() {
  if (!DB.mus) { for (const k in platos) { quitaPlato(k, .2); } suena = null; return; }
  const play = G.st === 'play', dia = DIA[day.n], jefe = play && birds.some(b => b.q.boss && b.st === 'fly'), q = G.st === 'menu' ? 'menu' : G.st === 'over' ? 'final' : jefe ? 'baron' : play && G.fren > 0 ? 'frenesi' : dia, t = AC.currentTime;
  if (play) { trae('frenesi'); if (G.mode === 'cla' && G.n % 4 === 0) trae('baron'); }
  if (trae(q) && suena !== q) {
    const pr = q === 'frenesi' || q === 'baron', de = suena; suena = q; for (const k in platos) if (k !== q) { platos[k].fin = t + (k === dia ? 14 : 3); va(platos[k].g.gain, 0, pr ? .1 : .7); }
    let p = platos[q]; if (!p) { p = platos[q] = { g: AC.createGain(), c: [] }; p.g.gain.value = 0; p.g.connect(BUS.ban); for (const f of TEMA[q]) { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = musB[f]; s.loop = true; s.loopStart = .25; s.loopEnd = musB[f].duration - .25; g.gain.value = p.c.length ? 0 : 1; s.connect(g).connect(p.g); s.start(t + .06, .25); p.c.push({ s, g }); } }
    p.fin = 0; va(p.g.gain, 1, pr ? .04 : de ? .6 : .9);
    for (const f in musB) if (musB[f].duration && !Object.keys(platos).concat(play ? ['frenesi', 'baron'] : []).some(k => TEMA[k].includes(f))) delete musB[f]; // solo se guarda en memoria lo que hace falta
  }
  for (const k in platos) if (platos[k].fin && t > platos[k].fin) quitaPlato(k, .05);
  const p = platos[suena]; if (p?.c[1]) {
    const av = cfg && isFinite(cfg.birds) ? 1 - G.left / cfg.birds : .35, x = !play ? 0 : G.mode === 'time' && G.clock < 12 ? 1 : clamp(.12 + .11 * Math.max(0, G.streak - 1) + .5 * av * av + (G.t < 6 ? -.12 : 0), 0, 1); if (Math.abs((p.x ?? -1) - x) > .03) { p.x = x; va(p.c[1].g.gain, x, 1.1); }
  }
  const m = G.paused ? 2 : play && (G.slow > 0 || G.fin > 0) ? 1 : 0; if (m !== banda.m) { banda.m = m; va(BUS.mlp.frequency, [20000, 900, 650][m], .12); } // en pausa y a cámara lenta se oye de lejos
  if (play !== banda.p) { banda.p = play; va(BUS.meq.gain, play ? -8 : 0, .5); va(BUS.mniv.gain, play ? .8 : 1, .5); } // jugando deja libre la zona donde cantan las aves
}
function quitaPlato(k, c) { const p = platos[k]; delete platos[k]; try { va(p.g.gain, 0, c); for (const { s } of p.c) s.stop(AC.currentTime + c * 6); setTimeout(() => p.g.disconnect(), c * 7000 + 200); } catch (e) { } }
/* Ambiente de cada jornada: viento, carrizo, orilla, grillos y quién canta alrededor */
const SITIO = {
  'Alba': { v: .5, c: .5, g: 0, q: ['carricero', 'carricero', 'pato', 'focha', 'avetoro', 'ganso', 'cerceta'], s: [1.2, 4.2] }, 'Mañana clara': { v: .55, c: .6, g: 0, q: ['carricero', 'carricero', 'gaviota', 'focha', 'urraca', 'pato'], s: [1.5, 5] },
  'Niebla': { v: .25, c: .25, g: 0, q: ['avetoro', 'avetoro', 'ganso', 'focha', 'rana'], s: [2.6, 7] }, 'Tarde dorada': { v: .75, c: .85, g: .1, q: ['gaviota', 'carricero', 'urraca', 'ganso', 'pato'], s: [1.8, 5.5] },
  'Ocaso': { v: .4, c: .45, g: .5, q: ['rana', 'rana', 'ganso', 'avetoro', 'pato'], s: [1.2, 4] }, 'Luna llena': { v: .3, c: .3, g: .9, q: ['rana', 'rana', 'rana', 'avetoro', 'focha'], s: [.9, 3.6] }
};
const LEJ = { carricero: [7, 24, .55], pato: [35, 80, 1.5], focha: [20, 60, 1.1], avetoro: [45, 90, 2.4], ganso: [60, 110, 2.6], cerceta: [30, 70, 1.4], gaviota: [35, 90, 1.5], urraca: [40, 90, 1.3], rana: [8, 35, .75] };
const PTS = { carrizo: V(-4.5, 1.2, -5.5), carrizo2: V(5, 1.2, -6), orilla: V(.4, .1, -1.6) };
const oye = V(0, 0, 0);
// se llama en cada fotograma: coloca el oído, mueve las voces con sus aves y mantiene el ambiente
function oir(raw) {
  if (!lista()) return; const L = AC.listener, t = AC.currentTime; if (vr) { oido.copy(head); oidoQ.copy(headQ); } else { oido.copy(cam.position); oidoQ.copy(cam.quaternion); }
  oF.set(0, 0, -1).applyQuaternion(oidoQ); oU.set(0, 1, 0).applyQuaternion(oidoQ);
  if (L.positionX) { const q = (p, v) => p.setTargetAtTime(v, t, .012); q(L.positionX, oido.x); q(L.positionY, oido.y); q(L.positionZ, oido.z); q(L.forwardX, oF.x); q(L.forwardY, oF.y); q(L.forwardZ, oF.z); q(L.upX, oU.x); q(L.upY, oU.y); q(L.upZ, oU.z); } else { L.setPosition(oido.x, oido.y, oido.z); L.setOrientation(oF.x, oF.y, oF.z, oU.x, oU.y, oU.z); }
  const act = !G.paused, lento = act && G.st === 'play' && (G.slow > 0 || G.fin > 0); if (lento !== oir.l) { oir.l = lento; va(LENTO.frequency, lento ? 1300 : 20000, lento ? .06 : .25); }
  // aleteo de las seis aves más cercanas; el tono sube al acercarse y baja al alejarse
  const cerca = act ? birds.filter(b => (b.st === 'fly' || b.st === 'spin') && b.p.distanceToSquared(oido) < 4900).sort((a, b) => a.p.distanceToSquared(oido) - b.p.distanceToSquared(oido)).slice(0, 6) : [];
  for (const [b, v] of avesV) if (!cerca.includes(b)) { fuera(v, .08); avesV.delete(b); }
  for (const b of cerca) {
    const k = ALA[b.id]; let v = avesV.get(b); if (!v) { v = toca(k, { bus: 'aves', loop: 1, p: b.p, en: b, g: 0, ref: 7 }); if (!v) continue; avesV.set(b, v); v.k = b.id === 'baron' ? 2.2 : 1; va(v.a.gain, v.k, .1); }
    const d = oido.distanceTo(b.p), vel = oye.copy(b.p).sub(oido).normalize().dot(b.v), dop = clamp(343 / (343 + vel), .88, 1.14); v.s.playbackRate.setTargetAtTime(clamp(b.q.flap / 6.283 / LAT[k] * 1.55, .5, 1.5) * dop * (lento ? .6 : 1) * (b.st === 'spin' ? 1.35 : 1), t, .05); v.f.frequency.setTargetAtTime(lejos(d), t, .1);
  }
  for (const v of vivas) if (v.b && v.p) sitio(v.p, v.b.p);
  if (act) for (const b of birds) if (b.st === 'fly') { if ((b.vt = (b.vt ?? rnd(.2, 1.4)) - raw) <= 0) { const q = VOZ[b.id]; b.vt = rnd(q[3], q[4]) * (G.st === 'menu' ? 2 : 1); canta(b, 1, G.st === 'menu' ? .6 : 1); } } else b.vt = undefined;
  // ambiente
  const A = SITIO[day.n], play = G.st === 'play', w = U.uWind.value, baja = G.paused ? .35 : 1;
  for (const [n, k, g] of [['viento', 'viento', A.v * (.55 + .5 * w) * .8], ['carrizo', 'carrizo', A.c * (.35 + .75 * w) * 1.1], ['carrizo2', 'carrizo', A.c * (.35 + .75 * w) * 1.1], ['orilla', 'orilla', .5], ['grillos', 'grillos', A.g * .8]]) {
    if (!ambV[n]) { if (!buf[k]) continue; const v = toca(k, { bus: 'amb', loop: 1, g: 0, p: PTS[n], ref: 4, r: n === 'carrizo2' ? .93 : 1 }); if (!v) continue; ambV[n] = v; } if (Math.abs((ambV[n].q ?? -1) - g * baja) > .01) { ambV[n].q = g * baja; va(ambV[n].a.gain, g * baja, .6); }
  }
  if (AMB) AMB.gain.value = ambV.viento ? 0 : .035;
  calla = Math.max(0, calla - raw); // tras un disparo la marisma se queda un momento en silencio
  if (act && !calla && (coroT -= raw) <= 0) { coroT = rnd(A.s[0], A.s[1]); const k = pick(A.q); if (k === 'carricero' && !TOMAS[k]) S.chirp(); const j = LEJ[k], a = rnd(-Math.PI, Math.PI), d = rnd(j[0], j[1]); toca(k, { bus: 'amb', p: V(Math.sin(a) * d, k === 'ganso' || k === 'gaviota' ? rnd(12, 28) : 1, -Math.cos(a) * d), g: j[2], r: rnd(.94, 1.06), wet: .5, eq: d > 50 }); }
  banda();
}

/* ---------- Progreso: escopetas, monedas y encargos ---------- */
/* cap: tiros; pat: ancho de la nube; dm: fuerza; gap: segundos entre tiros; one: segundos por cartucho al cargar de uno en uno */
const GUNS = {
  dob: { n: 'Superpuesta', t: 'Dos tiros y recarga perfecta. Sirve para todo.', p: 0, cap: 2, pat: 1, dm: 1, gap: .11, rel: 1, tip: -.76, kick: 9 },
  rep: { n: 'Repetidora', t: 'Cinco tiros. Carga los cartuchos de uno en uno y puedes disparar a media carga. Cada tiro pega un poco menos.', p: 300, cap: 5, pat: 1, dm: .8, gap: .34, rel: 1, one: .38, tip: -.76, kick: 8 },
  lar: { n: 'Cañón largo', t: 'La nube es estrecha, pero no pierde fuerza de lejos. A más de 30 metros cada ave vale un 50 % más. Recarga más lenta.', p: 800, cap: 2, pat: .65, dm: 1, gap: .11, rel: 1.2, far: 1, tip: -.95, kick: 9 },
  tra: { n: 'Trabuco de feria', t: 'Un solo tiro que barre media bandada, con confeti. De lejos apenas hace daño.', p: 1500, cap: 1, pat: 2.1, dm: 1, gap: .35, rel: 1.1, near: 1, pel: 96, tip: -.55, kick: 15 }
};
const LOGRO = 20, ENC = 60, FAR = 30;
/* Tres encargos al día, uno de cada grupo y los mismos para todos. Con «max» cuenta la mejor marca y no la suma. */
const JOBS = [
  [['ave', 'Abate 40 aves', 40], ['cer', 'Abate 4 cercetas', 4], ['jor', 'Supera 4 jornadas', 4], ['pun', 'Abate 20 aves en un contrarreloj', 20, 1]],
  [['cab', 'Acierta 10 veces en la cabeza', 10], ['lej', `Abate 8 aves a más de ${FAR} metros`, 8], ['dob', 'Haz 3 dobletes', 3], ['rac', 'Llega a una racha de 8 aciertos', 8, 1]],
  [['urr', 'Abate 2 urracas', 2], ['bom', 'Abate 5 aves con barriles', 5], ['gav', 'Abate 2 gaviotas antes de que traigan la niebla', 2], ['oll', 'Abate 2 aves con olla', 2]]
];
function jobs() { const k = dayKey(); if (DB.task.k !== k) DB.task = { k, p: {}, d: {} }; const q = mul(k + 9); return JOBS.map(l => l[q() * l.length | 0]); }
function job(id, v = 1) {
  const L = jobs(), j = L.find(x => x[0] === id), J = DB.task; if (!j || J.d[id]) return; J.p[id] = j[3] ? Math.max(J.p[id] || 0, v) : (J.p[id] || 0) + v; if (J.p[id] < j[2]) return;
  J.d[id] = 1; const all = L.every(x => J.d[x[0]]), n = all ? ENC * 2 : ENC; coin(n); G.extra = (G.extra || 0) + n; snd('coin'); toast(`Encargo cumplido: +${n} monedas`); if (all) win('enc'); save();
}
/* El saldo no se guarda: se calcula. Cada aparato apunta solo lo que ha ganado él, y así al juntar móvil y ordenador
   no se pierde ni se duplica nada. */
const coin = n => { DB.got[DB.dev] = (DB.got[DB.dev] || 0) + n; };
const purse = () => Math.max(0, Object.values(DB.got).reduce((a, b) => a + b, 0) + LOGRO * ACH.filter(a => DB.ach[a[0]]).length - DB.own.reduce((a, k) => a + GUNS[k].p, 0));
const has = id => !GUNS[id].p || DB.own.includes(id);
function pay() { const n = Math.floor(G.earn - G.paid); if (n > 0) { coin(n); G.paid += n; } }
const gs = () => GUNS[G.gun];

/* ---------- Records ---------- */
const KEY = 'marjal.v1'; let DB = { list: [], time: [], day: { k: 0, list: [] }, days: { n: 0, last: 0 }, ach: {}, st: {}, got: {}, own: [], gun: 'dob', task: { k: 0, p: {}, d: {} }, dev: '', name: '', sound: true, mus: 2, mode: 'tap' }, cloud = null, cloudOK = false;
try { DB = Object.assign(DB, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
if (![0, 1, 2, 3].includes(DB.mus)) DB.mus = 2;
sound = DB.sound !== false;
const BESTS = ['streak', 'far', 'jor'];
const cleanList = l => { const m = new Map(); for (const r of Array.isArray(l) ? l : []) if (r && r.id && Number.isFinite(r.s)) { const o = m.get(r.id); if (!o || (r.u || 0) >= (o.u || 0)) m.set(r.id, { id: String(r.id), n: String(r.n || 'Anónimo').slice(0, 12), s: r.s, j: +r.j || 1, a: +r.a || 0, d: +r.d || 0, u: +r.u || 0, p: r.p === 2 ? 2 : r.p ? 1 : 0, g: GUNS[r.g] ? r.g : 'dob' }); } return [...m.values()].sort((a, b) => b.s - a.s).slice(0, 10); };
const fixDB = () => { DB.list = cleanList(DB.list); DB.time = cleanList(DB.time); DB.day = DB.day && DB.day.k === dayKey() ? { k: DB.day.k, list: cleanList(DB.day.list) } : { k: dayKey(), list: [] }; DB.days = { n: +DB.days?.n || 0, last: +DB.days?.last || 0 }; DB.ach = DB.ach && typeof DB.ach === 'object' ? DB.ach : {};
  DB.dev = typeof DB.dev === 'string' && DB.dev || Date.now().toString(36) + (rnd(1e6) | 0).toString(36); DB.got = cleanGot(DB.got); DB.own = cleanOwn(DB.own); if (!GUNS[DB.gun] || !has(DB.gun)) DB.gun = 'dob'; const t = DB.task; DB.task = t && t.k === dayKey() ? { k: t.k, p: { ...t.p }, d: { ...t.d } } : { k: dayKey(), p: {}, d: {} }; };
const cleanGot = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(e => Number.isFinite(e[1]) && e[1] > 0)), cleanOwn = l => [...new Set(Array.isArray(l) ? l : [])].filter(k => GUNS[k]?.p);
fixDB();
const listOf = m => m === 'time' ? DB.time : m === 'day' ? DB.day.list : DB.list;
const addTo = (m, e) => { const l = cleanList([...listOf(m), e]); if (m === 'time') DB.time = l; else if (m === 'day') DB.day.list = l; else DB.list = l; };
let saving = false, again = false;
async function push() { if (!cloudOK) return; if (saving) { again = true; return; } saving = true; try { const s = await cloud.get(); if (s.exists && !s.metadata?.fromCache) absorb(s.data()); await cloud.set({ list: DB.list, time: DB.time, day: DB.day, days: DB.days, ach: DB.ach, st: DB.st, got: DB.got, own: DB.own, gun: DB.gun, task: DB.task, name: DB.name }); } catch (e) { } saving = false; if (again) { again = false; push(); } }
// junta lo guardado en la cuenta con lo de este aparato
function absorb(c) {
  const ar = x => Array.isArray(x) ? x : []; DB.list = cleanList([...ar(c.list), ...DB.list]); DB.time = cleanList([...ar(c.time), ...DB.time]); if (c.day?.k === dayKey()) DB.day = { k: c.day.k, list: cleanList([...ar(c.day.list), ...DB.day.list]) };
  if ((+c.days?.last || 0) > DB.days.last || ((+c.days?.last || 0) === DB.days.last && (+c.days?.n || 0) > DB.days.n)) DB.days = { n: +c.days.n || 0, last: +c.days.last }; DB.ach = { ...(c.ach || {}), ...DB.ach }; for (const k of BESTS) DB.st[k] = Math.max(DB.st[k] || 0, +c.st?.[k] || 0); if (!DB.name && typeof c.name === 'string') DB.name = c.name.slice(0, 12);
  for (const [k, v] of Object.entries(cleanGot(c.got))) DB.got[k] = Math.max(DB.got[k] || 0, v); const none = !DB.own.length; DB.own = cleanOwn([...DB.own, ...ar(c.own)]); if (none && GUNS[c.gun] && has(c.gun)) DB.gun = c.gun;
  jobs(); if (c.task?.k === DB.task.k) { for (const k in c.task.p) DB.task.p[k] = Math.max(DB.task.p[k] || 0, +c.task.p[k] || 0); DB.task.d = { ...c.task.d, ...DB.task.d }; }
}
function save(sync = true) { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { } if (sync) push(); }
(async () => {
  try {
    if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
    cloud = db.doc('data/users/' + id + '/records'); const s = await cloud.get(); if (s.metadata?.fromCache) return;
    if (s.exists) absorb(s.data());
    cloudOK = true; save(); if (G.st === 'menu') menuRec(); hud();
  } catch (e) { }
})();
const top1 = () => listOf(G.mode)[0]?.s || 0;
const ACH = [['dob', 'Doblete', 'Dos aves con un solo disparo'], ['r10', 'Pulso firme', 'Racha de 10 aciertos'], ['far', 'Ojo de halcón', 'Un acierto a 60 m o más'], ['perf', 'Jornada redonda', 'Todas las aves de una jornada'], ['rel', 'Manos rápidas', 'Cinco recargas perfectas en una partida'], ['j5', 'Hasta el ocaso', 'Llega a la jornada 5'], ['j10', 'Veterano del marjal', 'Llega a la jornada 10'], ['flam', 'Guarda del humedal', 'Supera la jornada 6 sin dar a un flamenco'], ['t30', 'Minuto de oro', 'Abate 30 en contrarreloj'], ['bum', 'Fuegos artificiales', 'Tres aves con una explosión'], ['fre', 'En trance', 'Entra en frenesí'], ['bar', 'Duelo de altura', 'Derriba al Barón'], ['d3', 'Fiel al alba', 'Reto del día tres días seguidos'], ['enc', 'Recadero', 'Los tres encargos en un mismo día'], ['arm', 'Coleccionista', 'Compra todas las escopetas']];
function win(id) { if (DB.ach[id]) return; DB.ach[id] = Date.now(); save(); snd('ach'); const a = ACH.find(x => x[0] === id); toast(`Logro: ${a[1]}. +${LOGRO} monedas`); }

/* ---------- Game ---------- */
const MODE = { cla: 'Jornadas', time: 'Contrarreloj', day: 'Reto del día' };
const G = { gun: 'dob', earn: 0, paid: 0, extra: 0, pk: {}, tw: null, calls: 0, fren: 0, mode: 'cla', slow: 0, fin: 0, frz: 0, dbl: 0, miss: 0, perf: 0, flam: 0, clock: 0, st: 'menu', n: 1, score: 0, loaded: 2, reserve: 0, rel: 0, streak: 0, t: 0, paused: false, shots: 0, hits: 0, tot: 0, maxS: 0, far: 0 };
let shots = [], cfg = null, slow = 1;
function plan(n) {
  const birds = Math.min(8 + Math.floor((n - 1) * .8), 18), q = Math.min(.9, .5 + .045 * (n - 1));
  return { birds, quota: Math.ceil(birds * q), shells: Math.ceil(birds * Math.max(1.5, 2.3 - .09 * n)), conc: Math.min(1 + Math.floor(n / 2), 5), T: Math.max(2.3, 5.8 * Math.pow(.915, n - 1)), wig: Math.min(4, 1 + Math.floor(n / 2)), d0: Math.min(20 + n * .9, 32), d1: Math.min(29 + n * 1.6, 52), spread: Math.max(11, 25 - n * 1.3), prot: n < 3 ? 0 : Math.min(.13 + .02 * n, .32), gap: Math.max(.3, 1.3 - .1 * n), rel: 1.05, gift: n < 2 ? 0 : .10 };
}
/* Mejoras: se elige una de tres al superar cada jornada. Los pactos dan más a cambio de algo. */
const PK = {
  tri: ['Un cartucho en la boca', 'Un disparo más antes de recargar'], mag: ['Cañón recortado', 'La mira y los perdigones abren un 30 % más'], oil: ['Bisagra engrasada', 'Recargas en dos tercios del tiempo'],
  boom: ['Pólvora de feria', 'Cada quinto acierto seguido explota'], amo: ['Canana llena', '6 cartuchos más en cada jornada'], call: ['Reclamo de plata', 'Un reclamo más en cada jornada'],
  umb: ['Viento a favor', 'La niebla de las gaviotas ya no te afecta'], wing: ['Alas de oro', 'Un ave con el ala rota paga el total'], luck: ['Pata de conejo', 'El doble de aves con halo dorado'],
  p1: ['Pacto del barquero', 'Un 50 % más de puntos, pero todo vuela un 20 % más rápido', 1], p2: ['Pacto del ayuno', 'Un cuarto menos de cartuchos, pero con racha de 3 cada acierto te devuelve uno', 1], p3: ['Pacto de la pólvora', 'El doble de barriles y más urracas', 1]
};
/* Sucesos: cambian las reglas de una jornada, o cada 15 segundos en contrarreloj. */
const TW = {
  viento: ['Vendaval', 'Las rachas empujan a las aves'], punta: ['Hora punta', 'Muchas más aves y más cartuchos'], talla: ['Gigantes y enanos', 'Los pequeños valen mucho más'], ebrio: ['Bayas fermentadas', 'Los patos vuelan borrachos'],
  tor: ['Tormenta', 'Casi a oscuras: aprovecha los relámpagos'], barril: ['Carga peligrosa', 'Muchos barriles. Cuidado con los flamencos'], banda: ['Banda de urracas', 'Vienen a por tus cartuchos']
};
const cap = () => gs().cap + (G.pk.tri ? 1 : 0);
const bag = []; function nextTwist(n) { if (n < 2 || n % 4 === 0) return null; if (!bag.length) bag.push(...Object.keys(TW).sort(() => Math.random() - .5)); return bag.pop(); }
const ndcH = () => V(0, EYE, -2000).project(cam0).y;
function at(nx, ny, d) { return V(nx, ny, .5).unproject(cam0).sub(cam0.position).normalize().multiplyScalar(d).add(cam0.position); }
// ave anillada: lleva un premio y se distingue por el halo dorado
function gift(b, k) { b.gift = k; if (k && !b.halo) { b.halo = new T3.Sprite(new T3.SpriteMaterial({ map: soft, color: 0xffc83a, transparent: true, opacity: .85, blending: T3.AdditiveBlending, depthWrite: false, fog: false })); b.halo.scale.setScalar(2.1); b.g.add(b.halo); } if (b.halo) b.halo.visible = !!k; }
function launch(id, c, off = 0, lead = null) {
  const b = getBird(id), sky = id === 'gaviota' || id === 'urraca', hy = ndcH(), top = .66, d = gx(c.d0, c.d1), side = gx() < .5 ? -1 : 1, kind = lead ? lead.kind : gpick(sky ? ['entrada'] : b.q.boss ? ['cruce'] : id === 'flamenco' ? ['cruce'] : c.wig > 1 ? ['cruce', 'salto', 'entrada', 'salto'] : ['cruce', 'salto', 'salto']);
  let pts;
  const Y = () => lerp(hy + .16, top, gx());
  if (lead) { pts = lead.pts.map(p => p.clone().add(V(off * 2.6 * lead.sd, Math.abs(off) * -.5, Math.abs(off) * 2.4))); }
  else if (kind === 'cruce') { pts = [at(side * 1.4, Y(), d)]; for (let i = 0; i < c.wig; i++) pts.push(at(side * lerp(.75, -.75, (i + .5) / c.wig) + gx(-.18, .18), Y(), d * gx(.82, 1.15))); pts.push(at(-side * 1.45, Y() + .1, d * 1.05)); }
  else if (kind === 'salto') { const s = at(gx(-.72, .72), hy, d); s.y = -.3; const v = s.clone().project(cam0); pts = [s, at(v.x + gx(-.12, .12), lerp(hy, top, .42), d)]; for (let i = 0; i < c.wig; i++) pts.push(at(gx(-.75, .75), Y(), d * gx(.85, 1.2))); pts.push(at(side * 1.45, top + gx(.1, .4), d * 1.2)); }
  else { pts = [at(gx(-.35, .35), hy + .05, d * 3), at(gx(-.6, .6), hy + .25, d * 1.6)]; for (let i = 1; i < c.wig; i++) pts.push(at(gx(-.7, .7), Y(), d * gx(.9, 1.2))); pts.push(at(gx(-.5, .5), .72, d * .75), at(gx(-.7, .7), 1.5, d * .6)); }
  for (const p of pts.slice(1)) p.y = Math.max(p.y, 2.2);
  b.curve = new T3.CatmullRomCurve3(pts, false, 'centripetal'); b.curve.arcLengthDivisions = 60;
  b.t = 0; b.dur = c.T * (1 + .13 * (c.wig - 1)) * (kind === 'entrada' ? 1.15 : 1) * (vr ? 1.4 : pc ? 1.08 : W > H ? 1.25 : 1) * (id === 'cerceta' ? .8 : id === 'flamenco' ? 1.35 : sky ? 1.1 : 1) / (G.pk.p1 ? 1.2 : 1) * gx(.93, 1.07);
  if (lead) b.dur = lead.dur; b.st = 'fly'; b.kind = kind; b.bank = 0; b.ph = gx(6); b.p.copy(pts[0]); b.scared = 0; b.pull = b.pe = 0; b.dirty = 0; b.pot0 = 0; b.bk = gx(6);
  b.sz = G.tw === 'talla' && !b.q.extra && !b.q.prot ? (gx() < .5 ? .62 : 1.6) : 1; b.g.scale.setScalar(b.q.s * 1.2 * b.sz); gear(b, 'pot', b.q.boss); gear(b, 'bomb', 0); if (b.q.boss) b.dur = 17;
  b.hw = [0, 0]; b.hp = (HP[id] || 7) * (b.sz > 1 ? 1.5 : b.sz < 1 ? .6 : 1); if (b.q.boss) b.hp = b.hpM = 200 + 15 * G.n; b.wh = b.limp = b.sag = b.jolt = 0; gift(b, null); b.count = !b.q.prot && !b.q.extra;
  if (kind === 'salto') { splash(pts[0].x, pts[0].z, .45); snd('wings', b); } if (!b.q.prot && gx() < .75) snd('quack', b, id === 'cerceta' ? 1.5 : 1, 1 + gx(3) | 0);
  return { kind, pts, dur: b.dur, sd: side, b };
}
const kinds = n => { const r = gx(); if (n > 1 && r < Math.min(.08 + .03 * n, .34)) return 'cerceta'; if (r > .72) return 'colorado'; return gx() < .56 ? 'azulon' : 'hembra'; };
function startRun(mode, resume) { Object.assign(G, { mode: mode || 'cla', n: 1, score: 0, streak: 0, shots: 0, hits: 0, tot: 0, maxS: 0, far: 0, perf: 0, flam: 0, on: 0, pk: {}, tn: null, seen: {}, earn: 0, paid: 0, extra: 0, gun: DB.gun }, resume || {}); if (!has(G.gun)) G.gun = 'dob'; dress(G.gun); noMist(); G.old = top1(); round(); }
function clearBirds() { for (const b of birds) { b.st = 'off'; b.g.visible = false; } shots = []; }
function round() {
  const M = G.mode; clearBirds(); G.grp = 0;
  if (M === 'time') { cfg = Object.assign(plan(1), { birds: Infinity, quota: 0, shells: Infinity, gift: .12, conc: 2, gap: .5 }); setDay(Math.random() * DAYS.length | 0); G.clock = 60; }
  else if (M === 'day') { fixDB(); G.dk = dayKey(); G.n = 4; cfg = Object.assign(plan(4), { birds: 20, quota: 0, shells: 32, gift: .14 }); setDay(mul(G.dk)() * DAYS.length | 0); }
  else { cfg = plan(G.n); setDay(G.n - 1); }
  G.tw = M === 'cla' ? G.tn || nextTwist(G.n) : M === 'day' ? Object.keys(TW)[mul(G.dk + 5)() * 7 | 0] : null; G.tn = null; G.boss = 0; G.twT = 15;
  if (G.tw === 'punta' && M === 'cla') { cfg.birds = Math.round(cfg.birds * 1.6); cfg.quota = Math.round(cfg.quota * 1.6); cfg.shells = Math.round(cfg.shells * 1.7); } if (G.tw === 'punta') { cfg.conc += 3; cfg.gap *= .5; }
  if (G.pk.p2) cfg.shells = Math.round(cfg.shells * .75); if (G.pk.amo) cfg.shells += 6; if (G.pk.luck) cfg.gift *= 2;
  U.uWind.value = G.tw === 'viento' ? 2.4 : clamp(.35 + .09 * G.n, .35, 1.25);
  Object.assign(G, { left: cfg.birds, down: 0, lost: 0, loaded: cap(), reserve: cfg.shells - cap(), calls: 1 + (G.pk.call ? 1 : 0), fren: 0, lf: -1, rel: 0, buf: null, qb: null, next: M === 'time' ? .5 : 1.1, t: 0, rs: G.score, end: 0, slow: 0, fin: 0, frz: 0, dbl: 0, miss: 0 });
  show(null); $('hud').hidden = false; hud(); snd('good');
  if (M === 'time') banner('60 segundos', 'Cartuchos sin límite. El halo dorado puede sumar tiempo'); else if (M === 'day') banner('Reto del día', `20 aves, las mismas para todos hoy. ${TW[G.tw][0]}: ${TW[G.tw][1].toLowerCase()}`); else banner(G.tw ? TW[G.tw][0] : `Jornada ${G.n}`, `${G.tw ? TW[G.tw][1] : G.n % 4 ? day.n : 'Al final llega el Barón'}. Abate ${cfg.quota} de ${cfg.birds}`);
  if (M === 'cla') { if (G.n >= 5) win('j5'); if (G.n >= 10) win('j10'); }
  G.st = 'play';
}
const mult = () => 1 + .1 * Math.min(Math.max(G.streak - 1, 0), 15);
function fx() { const a = []; if (G.streak > 1) a.push(`Racha ${G.streak}, ×${mult().toFixed(1).replace('.', ',')}`); if (G.fren > 0) a.push(`Frenesí ${Math.ceil(G.fren)} s`); if (G.dbl > 0) a.push(`Puntos dobles ${Math.ceil(G.dbl)} s`); if (G.slow > 0) a.push(`Cámara lenta ${Math.ceil(G.slow)} s`); const t = a.join('. '); if ($('streak').textContent !== t) $('streak').textContent = t; }
function hud() {
  $('score').textContent = fmt(G.score); const b = Math.max(top1(), 0); $('best').textContent = b ? (G.score > b ? 'Nuevo récord' : 'Récord ' + fmt(b)) : ''; if (!cfg) return;
  const tm = G.mode === 'time', c = Math.max(0, Math.ceil(G.clock)); $('jor').textContent = tm ? c + ' s' : G.mode === 'day' ? MODE.day : 'Jornada ' + G.n; $('jor').className = tm && c <= 10 ? 'hurry' : ''; $('amb').textContent = G.tw ? TW[G.tw][0] : day.n; $('call').hidden = !G.calls; $('cn').textContent = $('kn').textContent = G.calls;
  $('fill').style.width = (tm ? Math.min(G.clock / 60, 1) : (G.mode === 'day' ? G.down + G.lost : G.down) / cfg.birds) * 100 + '%'; $('fill').className = G.mode === 'cla' && G.down >= cfg.quota ? 'ok' : ''; $('mark').hidden = !cfg.quota; if (cfg.quota) $('mark').style.left = cfg.quota / cfg.birds * 100 + '%';
  $('qt').textContent = tm ? `Abatidos ${G.down}` : `Abatidos ${G.down}${cfg.quota ? `, mínimo ${cfg.quota}` : ''}. Quedan ${Math.max(0, cfg.birds - G.down - G.lost)}`;
  for (const l of [$('shells').querySelectorAll('.sh'), $('xh').querySelectorAll('b')]) l.forEach((e, k) => { e.hidden = k >= cap(); e.classList.toggle('out', G.loaded <= k); });
  $('res').innerHTML = tm ? '' : G.reserve + '<small>reserva</small>'; const k = $('reload'); k.classList.toggle('need', G.loaded === 0 && G.reserve > 0 && !G.rel); k.classList.toggle('rl', G.rel > 0); const h = $('xh'); h.classList.toggle('rl', G.rel > 0); for (const q of [k, h]) q.classList.toggle('one', !!gs().one); fx();
}
const TQ = []; let tOn = false;
function toast(t) { TQ.push(t); if (!tOn) nextToast(); }
function nextToast() { const t = TQ.shift(); tOn = !!t; if (!t) return; if (vr) { say([t], { p: V(0, 2.45, -6), k: .0042, life: 1.9, bg: 1 }); setTimeout(nextToast, 1900); return; } const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; $('toasts').className = $('box').hidden ? '' : 'up'; $('toasts').append(e); setTimeout(() => { e.remove(); nextToast(); }, 1900); }
function pop(x, y, a, b = '', c = '') { if (vr) return vrPop(x, y, a, b, c); const e = document.createElement('div'); e.className = 'pop ' + c; e.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; e.append(s); } $('pops').append(e); const w = e.offsetWidth; x = clamp(x - w / 2, 8, W - w - 8); y = clamp(y, 120, H - 160); e.animate([{ transform: `translate(${x}px,${y}px) scale(.7)`, opacity: 0 }, { transform: `translate(${x}px,${y - 18}px) scale(1.06)`, opacity: 1, offset: .15 }, { transform: `translate(${x}px,${y - 32}px)`, opacity: 1, offset: .7 }, { transform: `translate(${x}px,${y - 60}px)`, opacity: 0 }], 1150).onfinish = () => e.remove(); }
function banner(a, b) { if (vr) return say([a, b], { p: V(0, 3.25, -8), k: .0062, life: 2.9, big: 1 }); const e = document.createElement('div'); e.className = 'pop'; e.style.cssText = 'font-size:52px;line-height:1;left:0;right:0;text-align:center;white-space:normal;top:30%'; e.textContent = a; const s = document.createElement('small'); s.style.fontSize = '22px'; s.style.marginTop = '8px'; s.textContent = b; e.append(s); $('pops').append(e); e.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .8 }, { opacity: 0 }], 2900).onfinish = () => e.remove(); }

const ray = V(0, 0, 0);
function aim(x, y) { if (vr) { aimD.set(0, 0, -1); ray.copy(aimW); return; } ray.set(x / W * 2 - 1, 1 - y / H * 2, .5).unproject(cam).sub(cam.position).normalize(); aimD.copy(ray).applyQuaternion(cam.quaternion.clone().invert()); }
function ret(x, y, on) { const r = $('ret'); r.getAnimations().forEach(a => a.cancel()); if (on) { r.style.opacity = .95; r.style.transform = `translate(${x}px,${y}px)`; } else { r.style.opacity = 0; r.animate([{ opacity: .9, transform: `translate(${x}px,${y}px) scale(.55)` }, { opacity: 0, transform: `translate(${x}px,${y}px) scale(1.25)` }], 260); } }
function xkick() { if (!calm) $('xh').firstElementChild.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], 200); }
function fire(x, y) {
  if (G.st !== 'play' || G.paused) return; aim(x, y);
  const g = gs(); if (G.t - G.lf < g.gap) { if (g.gap > .2 && G.loaded) G.qb = { x, y }; return; } G.qb = null; if (G.rel) { if (g.one && G.loaded) G.rel = 0; else { if (G.rel < .32) G.buf = { x, y }; return; } } if (!G.loaded) { snd('dry'); reload(); return; }
  if (fog.t > 0) { const q = vr ? fogXY(ray) : { x, y }; clearAt(q.x, q.y, .13, 1.1); } G.lf = G.t; if (!(G.fren > 0)) G.loaded--; G.shots++; { const c = vr ? aimCam : cam; shots.push({ x, y, t: .03, vp: new T3.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), f: c.fov, o: vr && c.position.clone(), d: vr && ray.clone() }); } buzz(g.pel ? 1 : .8, g.pel ? 130 : 80); if (pc) xkick(); else ret(x, y); snd('tiro'); navigator.vibrate?.(g.pel ? 45 : 25); if (g.one) { snd('pump'); pumpT = .3; const c = shellsM[G.shots & 1]; c.l = .9; c.wait = .12; c.s.visible = false; }
  if (g.pel && !calm) burst((vr ? aimCam : cam).position.clone().addScaledVector(ray, 5), ray.clone().multiplyScalar(26), ['#ff5a3c', '#ffd23f', '#3fb8ff', '#6bd66b', '#ff7ac0', '#ffffff'], 26);
  kickV = g.kick; flash.intensity = 26; U.uFlash.value = 5; muzzle.visible = true; muzzle.l = .055; muzzle.material.rotation = rnd(6.28);
  aimQ.copy(gunQ()); const tip = V(0, .02, g.tip).applyQuaternion(aimQ).add(GP); muzzle.position.copy(tip); muzzle.scale.setScalar(rnd(.20, .28) * (g.pel ? 1.7 : 1));
  for (let i = 0; i < (g.pel ? 9 : 4); i++) { const k = smokes[si++ % 10]; k.l = k.L = rnd(.5, 1); k.s.visible = true; k.s.position.copy(tip).addScaledVector(aimD, .1 * i); k.v = aimD.clone().multiplyScalar(rnd(.4, 1.3)).add(V(rnd(-.1, .1), rnd(0, .15), 0)); k.s.material.color.set(day.hor).lerp(new T3.Color('#fff'), .35); k.s.material.rotation = rnd(6); if (vr) { k.s.position.applyMatrix4(hand.matrixWorld); k.v.applyQuaternion(hand.quaternion); } }
  // los que están cerca del tiro se espantan
  if (!G.loaded && G.reserve > 0) setTimeout(() => { if (G.st === 'play' && !G.loaded) reload(); }, 260);
  hud();
}
const m4 = new T3.Matrix4(), UPV = V(0, 1, 0);
function gunQ() { if (vr) return aimT.identity(); m4.lookAt(GP, aimD.clone().multiplyScalar(30), UPV); return aimT.setFromRotationMatrix(m4); }
function reload() {
  if (G.st !== 'play' || G.paused) return;
  if (G.rel && gs().one) return;
  if (G.rel) { // recarga activa: segundo toque dentro de la zona dorada
    const p = 1 - G.rel / G.relM; if (G.tried || p < .2) return; G.tried = 1;
    if (p > .40 && p < .70) { if (G.rel > .55) snd('shell'); G.rel = Math.min(G.rel, .16); G.relM = G.rel / .3; G.perf++; snd('perfect'); snd('close'); if (vr) { popS = vrView(aimCam); pop(W / 2, H / 2 - 70, 'Recarga perfecta', '', 'gold'); popS = null; buzz(.5, 60); } else pop(pc ? mx : W - 60, pc ? my - 50 : H - 170, 'Recarga perfecta'); if (G.perf >= 5) win('rel'); } else { G.rel += .3; G.relM += .3; snd('dry'); }
    return;
  }
  if (G.loaded >= cap() || !G.reserve || G.fren > 0) return; G.rel = G.relM = (gs().one || cfg.rel * gs().rel) * (G.pk.oil ? .66 : 1); G.tried = 0; G.buf = null; if (gs().one) { hud(); return; } snd('open'); const used = gs().pel ? 0 : Math.min(2, cap() - G.loaded); for (let i = 0; i < used; i++) { const s = shellsM[i]; s.l = .9; s.wait = .16; s.s.visible = false; } hud();
}
const sp = V(0, 0, 0);
function screen(b) { const c = vr ? cam0 : cam; sp.copy(b.p); sp.y += .05; const d = sp.distanceTo(c.position); sp.project(c); const ppm = H / (2 * d * Math.tan(c.fov * Math.PI / 360)); return { x: (sp.x + 1) / 2 * W, y: (1 - sp.y) / 2 * H, r: b.q.s * b.sz * .46 * ppm, d }; }
/* Balística: cada disparo es una nube de perdigones que se comprueba uno a uno contra las zonas del ave.
   Las zonas van pegadas a los huesos del modelo, así que siguen el aleteo. Todo se proyecta con la cámara
   del instante del clic: el retroceso no desvía el tiro. */
const HP = { gaviota: 6, urraca: 4, azulon: 7, hembra: 7, cerceta: 5, colorado: 8 }, PEL = 48, REF = .0226;
const pat = () => (vr ? H * .040 : pc ? H * .028 : Math.max(H * .034, 24)) * (G.pk.mag ? 1.3 : 1) * gs().pat; // radio de la nube en píxeles, igual al de la mira
const ZD = { caps: [['head', 0, .042, .34, .50, .056], ['head', 0, .024, .21, .34, .055], ['body', 0, .004, -.27, .14, .122], ['tail', 0, .012, -.5, -.3, .055]] };
const ZF = { caps: [['head', 0, -.004, .9, 1.06, .042], ['head', 0, .012, .2, .9, .028], ['body', 0, .002, -.24, .12, .115]] };
const zv = V(0, 0, 0);
function zones(b, s, d) {
  b.g.updateMatrixWorld(true); const fl = b.id === 'flamenco', L1 = b.q.L1, L2 = fl ? .52 : .42, ppm = H / (2 * d * Math.tan(s.f * Math.PI / 360)) * b.g.scale.x;
  const pr = (o, x, y, z) => { zv.set(x, y, z).applyMatrix4(o.matrixWorld).applyMatrix4(s.vp); return [(zv.x + 1) / 2 * W, (1 - zv.y) / 2 * H]; };
  return {
    caps: [...(b.bomb ? [['bomb', 0, -.31, -.1, -.02, .125]] : []), ...(fl ? ZF : ZD).caps].map(c => ({ k: c[0], a: pr(b.b, 0, c[2], c[3]), b: pr(b.b, 0, c[2], c[4]), r: c[5] * ppm })),
    wings: b.wings.map(w => ({
      poly: [[[0, .115], [L1, .12], [L1, -.17], [0, -.18]].map(q => pr(w.sh, q[0], 0, q[1])), [[0, .115], [L2 * .36, .11], [L2, .04], [L2 * .66, -.14], [.02, -.18]].map(q => pr(w.wr, q[0], 0, q[1]))],
      bone: [[pr(w.sh, 0, 0, .08), pr(w.sh, L1, 0, .08), .03 * ppm], [pr(w.wr, 0, 0, .08), pr(w.wr, L2 * .4, 0, .08), .026 * ppm]]
    }))
  };
}
function segD(x, y, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), ox = a[0] + dx * k, oy = a[1] + dy * k; return { d: Math.hypot(x - ox, y - oy), x: ox, y: oy }; }
function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
// qué zona toca un punto: [zona, ala] o null
function zoneAt(z, x, y) {
  for (const c of z.caps) if (segD(x, y, c.a, c.b).d <= c.r) return [c.k, 0];
  for (let i = 0; i < 2; i++) { const w = z.wings[i]; if (w.bone.some(k => segD(x, y, k[0], k[1]).d <= k[2])) return ['bone', i]; if (w.poly.some(P => inPoly(x, y, P))) return ['fea', i]; }
  return null;
}
function screenAt(b, s) { sp.copy(b.p); sp.y += .05; const d = sp.distanceTo(cam0.position); sp.applyMatrix4(s.vp); return { x: (sp.x + 1) / 2 * W, y: (1 - sp.y) / 2 * H, r: b.q.s * b.sz * .46 * H / (2 * d * Math.tan(s.f * Math.PI / 360)), d }; }
// suma un ave abatida; k reduce los puntos si cayó solo por el ala
function credit(b, q, k, label) {
  G.streak++; G.hits++; G.tot++; if (b.count || G.mode === 'time') G.down++; G.maxS = Math.max(G.maxS, G.streak); const m = Math.round(q.d); G.far = Math.max(G.far, m); G.earn += b.q.boss ? 25 : G.mode === 'time' ? .5 : 1;
  job('ave'); job('rac', G.streak); if (m > FAR) job('lej'); if (b.id === 'cerceta') job('cer'); if (b.id === 'urraca') job('urr'); if (b.id === 'gaviota' && !b.dirty) job('gav'); if (b.pot0) job('oll'); if (label === 'Explosión') job('bom'); if (G.mode === 'time') job('pun', G.down);
  let p = b.q.pts * (1 + Math.max(0, q.d - 18) / 40) * mult() * k * (G.dbl > 0 ? 2 : 1) * (b.sz < 1 ? 2.5 : 1) * (b.pot0 ? 1.5 : 1) * (G.pk.p1 ? 1.5 : 1) * (gs().far && m > FAR ? 1.5 : 1); if (b.q.boss) p = b.q.pts * (G.pk.p1 ? 1.5 : 1); p = Math.round(p / 10) * 10; G.score += p; pop(q.x, q.y, '+' + fmt(p), label + ', ' + m + ' m'); snd('combo', G.streak);
  if (G.pk.p2 && G.streak >= 3) G.reserve++; if (G.streak % 5 === 0 && G.calls < 3) { G.calls++; toast('Reclamo ganado'); }
  if (b.id === 'urraca') { if (G.mode === 'time') G.clock = Math.min(60, G.clock + 2); else G.reserve += 3; pop(q.x, q.y + 62, G.mode === 'time' ? '+2 segundos' : '+3 cartuchos', '', 'gold'); }
  if (b.q.boss) { win('bar'); G.reserve += 6; banner('El Barón ha caído', '6 cartuchos de regalo'); snd('prize'); for (let i = 0; i < 3; i++) burst(b.p, b.v, ['#6d6156', '#e9e3d6', '#8a7d70'], 20); }
  if (G.streak % 8 === 0) frenzy(); if (G.pk.boom && !inEx && G.streak % 5 === 0) booms.push(b.p.clone());
  if (b.gift) prize(b, q); if (G.streak >= 10) win('r10'); if (m >= 60) win('far'); if (G.mode === 'time' && G.down >= 30) win('t30');
}
/* ---------- Acciones y trampas ---------- */
let inEx = false; const booms = [];
function tip(k, t) { if (G.seen[k]) return; G.seen[k] = 1; toast(t); }
function killBird(b, big) { b.st = 'fall'; b.t = 0; b.fv = b.v.clone().multiplyScalar(.55); b.fv.y = Math.min(b.fv.y, 1.5) + (big || 0); b.sp = [rnd(-5, 5), rnd(-2, 2), rnd(-7, 7)]; gear(b, 'bomb', 0); burst(b.p, b.v, [b.q.wing[0], b.q.wing[1], '#e9e3d6', '#cfc6b6'], 16); }
function protect(b, q) { b.scared = 1; b.dur *= .6; b.jolt = 1; burst(b.p, b.v, ['#f4a7ad', '#ffd5d2'], 7); G.score = Math.max(0, G.score - 500); G.streak = 0; G.flam++; pop(q.x, q.y, '−500', 'Flamenco: especie protegida', 'bad'); snd('protect'); }
function explode(p) {
  inEx = true; blast(p); snd('boom', p); if (fog.t > 0) { if (vr) { const q = fogXY(p.clone().sub(cam0.position).normalize()); clearAt(q.x, q.y, .3, 1.6); } else { zv.copy(p).project(cam); clearAt((zv.x + 1) / 2 * W, (1 - zv.y) / 2 * H, .5, 1.6); } } U.uFlash.value = 6; if (!calm) kickV += 7; let n = 0; const next = [];
  for (const b of birds) if ((b.st === 'fly' || b.st === 'spin') && b.p.y > .1 && Math.hypot(b.p.x - p.x, b.p.y - p.y, (b.p.z - p.z) * .4) < 6.5) {
    const q = screen(b); if (b.q.prot) { if (!b.scared) protect(b, q); continue; } if (b.q.boss) { hurtBoss(b, 60, q); continue; }
    n++; if (b.bomb) next.push(b.p.clone()); credit(b, q, 1 + .25 * (n - 1), 'Explosión'); killBird(b, 2.5);
  }
  if (n >= 3) win('bum'); inEx = false; next.forEach(o => booms.push(o)); hud();
}
function hurtBoss(b, d, q) { b.hp -= d; b.jolt = .35; burst(b.p, b.v, ['#6d6156', '#e9e3d6'], 6); if (b.hp <= 0 && b.st === 'fly') { credit(b, q, 1, 'El Barón'); killBird(b); G.fin = 1.2; return true; } return false; }
function frenzy() { G.fren = 6; G.rel = 0; G.buf = null; G.loaded = cap(); win('fre'); snd('frenzy'); banner('Frenesí', '6 segundos sin recargar'); }
// reclamo: las aves que hay en el aire se acercan y dan vueltas delante de ti
function callBirds() { if (G.st !== 'play' || G.paused || !G.calls) return; G.calls--; for (let i = 0; i < 3; i++) snd('quack', 0, .9 + i * .08, 2); for (const b of birds) if (b.st === 'fly' && !b.q.boss && b.id !== 'flamenco') b.pull = 4.5; if (!birds.some(b => b.st === 'fly' && b.count)) G.next = 0; pop(W / 2, H * .7, 'Cua, cua', '', 'soft'); hud(); }
/* Niebla: un banco entre la escopeta y las aves. Se calcula por píxel, con ruido, y toma la luz del cielo.
   MK es una rejilla con lo que se ha despejado: el ratón, el dedo, los tiros y las explosiones abren claros. */
const NT = (() => { // ruido fractal que encaja consigo mismo por los bordes
  const N = 256, d = new Uint16Array(N * N * 4), g = (x, y, P, k) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, h = y - j; f = f * f * f * (f * (f * 6 - 15) + 10); h = h * h * h * (h * (h * 6 - 15) + 10); const q = (a, b) => hs((a % P) + k * 17.3, (b % P) + k * 9.1); return lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), h); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0, a = .5, P = 4; for (let o = 0; o < 6; o++) { v += a * g(i / N * P, j / N * P, P, o); a *= .5; P *= 2; } const h = T3.DataUtils.toHalfFloat(v), k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = h; d[k + 3] = T3.DataUtils.toHalfFloat(1); }
  const t = new T3.DataTexture(d, N, N, T3.RGBAFormat, T3.HalfFloatType); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = t.minFilter = T3.LinearFilter; t.needsUpdate = true; return t;
})();
const MW = 64, MH = 40, MK = new Float32Array(MW * MH), MB = new Uint8Array(MW * MH * 4), MT = new T3.DataTexture(MB, MW, MH); MT.magFilter = MT.minFilter = T3.LinearFilter;
const FU = { ...U, uN: { value: NT }, uM: { value: MT }, uA: { value: 0 }, uD: { value: 0 }, uDir: { value: 1 }, uAsp: { value: 1 }, uK: { value: 0 } };
const fogM = new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({
  uniforms: FU, transparent: true, depthWrite: false,
  vertexShader: `varying vec2 vU;varying vec3 vD;void main(){vU=uv;vec4 c=projectionMatrix*vec4(0.,0.,-1.7,1.);vD=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);gl_Position=vec4(position.xy,c.z/c.w,1.);}`,
  fragmentShader: `precision highp float;uniform vec3 uSun,uHor,uGlow,uShade;uniform sampler2D uN,uM;uniform float uA,uD,uDir,uAsp,uK;varying vec2 vU;varying vec3 vD;
  float tx(vec2 p){return texture2D(uN,p).r;}
  float dens(vec2 p){float w=tx(p*vec2(.22,.34)+vec2(-uK*.010*uDir,uK*.004));
    float n=.50*tx(p*vec2(.34,.56)+w*.20+vec2(-uK*.022*uDir,0.))+.30*tx(p*vec2(.8,1.25)+w*.34+vec2(-uK*.038*uDir,uK*.006))+.20*tx(p*vec2(2.1,3.)+w*.5+vec2(-uK*.060*uDir,-uK*.01));
    return smoothstep(.30,.68,n);}
  void main(){vec2 p=vec2(vU.x*uAsp,vU.y);vec3 d=normalize(vD);float n=dens(p);
    vec2 sd=normalize(vec2(uSun.x-d.x,uSun.y-d.y+.25)+1e-4);float l=clamp((n-dens(p+sd*.045))*1.1+.5,0.,1.);
    float e=uDir>0.?vU.x:1.-vU.x;float c=smoothstep(0.,.55,uA*2.1-e-(1.-n)*.55);
    float env=mix(.62,1.,smoothstep(1.1,.72,vU.y))*mix(.35,1.,smoothstep(.12,.42,vU.y));
    float m=texture2D(uM,vU+vec2(tx(p*.8+vec2(.3,uK*.01))-.5,tx(p*.8+vec2(.7,-uK*.01))-.5)*.24).r;m=smoothstep(.08,.95,m+(.5-n)*.6*smoothstep(0.,.3,m));
    float a=1.-exp(-c*env*(.42+1.25*n)*uD*(1.-m));
    float s=max(dot(normalize(vec3(d.x,uSun.y,d.z)),uSun),0.),s2=max(dot(d,uSun),0.);
    vec3 hz=uHor+uGlow*(pow(s,8.)*.30+pow(s2,40.)*.45);
    vec3 col=mix(mix(hz,uShade,.42)*.86,hz*1.10+.03,l);
    gl_FragColor=vec4(col,min(a,.975));${TAIL}}`
})); fogM.frustumCulled = false; fogM.renderOrder = 5; // en las gafas se cambia por fogV, un banco fijo en el paisaje
 fogM.visible = false; scene.add(fogM);
muzzle.renderOrder = 7; smokes.forEach(k => k.s.renderOrder = 6);
const fog = { t: 0, a: 0, lx: 0, ly: 0 };
function mist() {
  if (G.pk.umb) { pop(W / 2, H * .3, 'El viento se lleva la niebla', '', 'soft'); return; }
  if (fog.t <= 0) { MK.fill(0); fog.a = 0; FU.uDir.value = rnd() < .5 ? 1 : -1; } fog.t = 10; snd('mist'); tip('mis', vr ? 'Aparta la niebla barriendo con la escopeta' : pc ? 'Aparta la niebla moviendo el ratón' : 'Aparta la niebla con el dedo');
}
function noMist() { fog.t = fog.a = 0; fogM.visible = fogV.visible = false; }
// abre un claro de radio r (en alturas de pantalla)
function clearAt(x, y, r, k) { const u = x / W * MW, v = (1 - y / H) * MH, ry = r * MH, rx = r * H / W * MW; for (let j = Math.max(0, Math.floor(v - ry)); j < Math.min(MH, v + ry); j++) for (let i = Math.max(0, Math.floor(u - rx)); i < Math.min(MW, u + rx); i++) { const q = ((i + .5 - u) / rx) ** 2 + ((j + .5 - v) / ry) ** 2; if (q < 1) { const o = j * MW + i; MK[o] = Math.min(1.15, MK[o] + k * (1 - q) ** 2); } } }
function wipe(x, y) { if (fog.t > 0) { const l = Math.hypot(x - fog.lx, y - fog.ly), n = l < H * .6 ? Math.min(24, Math.ceil(l / (H * .025))) : 0; for (let i = 1; i <= n; i++) clearAt(lerp(fog.lx, x, i / n), lerp(fog.ly, y, i / n), pc ? .15 : .13, .30); } fog.lx = x; fog.ly = y; }
function stepMist(rd) {
  if (fog.t <= 0) { fogM.visible = fogV.visible = false; return; }
  let sum = 0; for (let i = 0; i < MK.length; i++) { const v = MK[i] = Math.max(0, MK[i] - rd * .085); sum += Math.min(v, 1); MB[i * 4] = Math.min(255, v * 255); } MT.needsUpdate = true;
  fog.t -= rd * (sum > MK.length * .5 ? 4 : 1); fog.a = Math.min(1, fog.a + rd / 1.7); FU.uA.value = fog.a; FU.uD.value = 2.5 * clamp(fog.t / 2.2, 0, 1); FU.uK.value += rd; FU.uAsp.value = vr ? 2.2 : W / H; (vr ? fogV : fogM).visible = fog.t > 0;
}
function stepTricks(dt, rd) {
  stepMist(rd);
  while (booms.length && !inEx) explode(booms.shift());
  if (G.fren > 0 && (G.fren -= rd) <= 0) { G.fren = 0; hud(); } $('vig').classList.toggle('fren', G.fren > 0);
  if (G.mode === 'time' && (G.twT -= dt) <= 0) { G.twT = 15; const was = G.tw; do G.tw = pick(Object.keys(TW)); while (G.tw === was); U.uWind.value = G.tw === 'viento' ? 2.4 : .8; banner(TW[G.tw][0], TW[G.tw][1]); hud(); }
  for (const b of birds) if (b.st === 'fly') { if ((b.id === 'gaviota' || b.q.boss) && !b.dirty && b.t > (b.q.boss ? .45 : .72)) { b.dirty = 1; mist(); } }
  const B = birds.find(b => b.q.boss && b.st === 'fly'); $('boss').hidden = !B; if (B) $('bossf').style.width = Math.max(0, B.hp / B.hpM * 100) + '%';
}
let exm = 1, bolt = 0, boltT = 2;
function weather(rd) {
  const on = G.tw === 'tor' && G.st === 'play'; if (on && !calm && (boltT -= rd) <= 0) { boltT = rnd(2.2, 4.2); bolt = 1; snd('thunder'); } bolt *= Math.exp(-rd * 1.5);
  exm = lerp(exm, on ? (calm ? .5 : .2) : 1, 1 - Math.exp(-rd * 3)); R.toneMappingExposure = day.ex * (exm + (on ? bolt * (vr ? .5 : .95) : 0));
}
function mark(x, y, kind, dots, Rp) { if (vr) return vrMark(x, y, kind, dots, Rp);
  const e = $('hm'); e.className = kind; if (kind) e.animate([{ opacity: 1, transform: `translate(${x}px,${y}px) scale(1.35)` }, { opacity: 1, transform: `translate(${x}px,${y}px) scale(1)`, offset: .3 }, { opacity: 0, transform: `translate(${x}px,${y}px) scale(1)` }], kind === 'kill' ? 460 : 340);
  const c = $('pat'), n = Math.ceil(Rp * 2 + 12), g = c.getContext('2d'); c.width = c.height = n * 2; c.style.width = c.style.height = n + 'px'; g.scale(2, 2); g.translate(n / 2, n / 2);
  for (const [dx, dy, z] of dots) { g.fillStyle = z === 'head' ? '#ffd766' : z === 'body' ? '#ff5a3c' : z ? '#fff' : 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(dx, dy, z ? 1.9 : .9, 0, 7); g.fill(); }
  c.animate([{ opacity: .95 }, { opacity: .8, offset: .35 }, { opacity: 0 }], 520); c.style.transform = `translate(${x - n / 2}px,${y - n / 2}px)`;
}
function resolve(s) {
  const w = gs(), N = w.pel || PEL, Rp = pat(), pw = clamp(Math.pow(Rp * 2 * Math.tan(s.f * Math.PI / 360) / H / REF, 1.3), 1, 2.6), C = []; let near = null, x = s.x, y = s.y;
  for (const b of birds) if ((b.st === 'fly' || b.st === 'spin') && b.p.y > .1 && !(s.o && sp.copy(b.p).sub(s.o).dot(s.d) < 1)) {
    const q = screenAt(b, s), D = Math.hypot(q.x - x, q.y - y); if (D < q.r * 3.3 + Rp) C.push({ b, q, D, z: zones(b, s, q.d), head: 0, body: 0, tail: 0, bomb: 0, bone: [0, 0], fea: [0, 0] });
    if (!b.q.prot && D < (q.r + Rp) * 2 && (!near || D < near[2])) near = [b, q, D];
  }
  C.sort((a, b) => a.D - b.D);
  // con el dedo hay un imán leve hacia el cuerpo; con ratón, ninguno
  if ((vr || !pc) && !C.some(c => zoneAt(c.z, x, y))) { let m = null; for (const c of C) if (!c.b.q.prot) for (const k of c.z.caps) { const e = segD(x, y, k.a, k.b); if (k.k !== 'tail' && (!m || e.d < m.d)) m = e; } const mx2 = 9 + 3 * Math.min(G.miss, 4); if (m && m.d < 40) { const k = Math.min(1, mx2 / (m.d || 1)); x += (m.x - x) * k; y += (m.y - y) * k; } }
  for (const c of C) c.on = zoneAt(c.z, x, y);
  const dots = [];
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996 + rnd(.7), rr = Rp * Math.pow((i + rnd()) / N, .7), dx = Math.cos(a) * rr, dy = Math.sin(a) * rr; let hit = null;
    for (const c of C) { const z = zoneAt(c.z, x + dx, y + dy); if (z) { hit = z[0]; if (hit === 'bone' || hit === 'fea') c[hit][z[1]]++; else c[hit]++; break; } }
    dots.push([dx, dy, hit]);
  }
  let any = false, n = 0, kind = ''; const dead = [];
  for (const c of C) {
    const { b, q } = c, e = (w.far ? 1.1 : w.near ? clamp(1.4 - q.d / 36, .2, 1) : clamp(1.15 - q.d / 90, .55, 1)) * w.dm * pw, tot = c.head + c.body + c.tail + c.bomb + c.bone[0] + c.bone[1] + c.fea[0] + c.fea[1]; if (!tot) continue;
    if (b.q.prot) { if (tot - c.tail < 2 || b.scared) continue; any = true; protect(b, q); continue; }
    if (c.bomb >= 2) { any = true; kind = 'kill'; booms.push(b.p.clone()); continue; }
    if (b.pot && c.head >= 2) { // la olla para el tiro a la cabeza
      const full = c.on?.[0] === 'head' || c.head > c.body; c.head = 0; if (full) { any = true; b.jolt = .6; snd('clonc', b); kind = kind || 'wound'; b.pot--; pop(q.x, q.y - q.r * 1.5, b.pot ? 'Clonc' : 'Clonc: olla fuera', '', 'soft'); if (!b.pot && b.potG) b.potG.visible = false; if (!b.q.boss) continue; }
    }
    if (b.q.boss) { any = true; const d = Math.min(70, (c.head * 2 + c.body + .5 * (c.bone[0] + c.bone[1]) + .3 * (c.fea[0] + c.fea[1])) * e); if (hurtBoss(b, d, q)) { kind = 'kill'; n++; } else { kind = kind || 'wound'; snd('hit', b); } continue; }
    any = true; const wingShot = c.on && (c.on[0] === 'bone' || c.on[0] === 'fea'), raw = (c.head * 3.2 + c.body) * e, dmg = wingShot ? Math.min(raw * .35, b.hp - .5) : c.on?.[0] === 'tail' ? raw * .4 : raw, wd = [0, 1].map(i => (c.bone[i] + .15 * c.fea[i]) * pw), wi = wd[1] > wd[0] ? 1 : 0, cols = [b.q.wing[0], b.q.wing[1], '#e9e3d6', '#cfc6b6']; b.hp -= dmg;
    if (b.hp <= 0) { dead.push(c); continue; }
    snd('hit', b); b.jolt = 1; b.side = wi ? 1 : -1;
    if (wd[wi] >= 1.2 && (wingShot || dmg < wd[wi] * 2)) {
      b.hw[wi] = 1; b.wh++; burst(b.p, b.v, cols, 7);
      if (b.st === 'spin') { } else if (b.wh > 1) { b.st = 'spin'; b.t = 0; b.fv = b.v.clone().multiplyScalar(.6); b.hp = Math.min(b.hp, 3); pop(q.x, q.y - q.r * 1.5, 'Ala rota', '', 'soft'); } else { b.limp = 1; pop(q.x, q.y - q.r * 1.5, 'Ala tocada', '', 'soft'); }
      snd('quack', b, 1.15, 1); kind = kind || 'wound';
    } else if (dmg >= 1) { b.limp = 1; burst(b.p, b.v, cols, 7); pop(q.x, q.y - q.r * 1.5, 'Herido', '', 'soft'); snd('quack', b, 1.1, 1); kind = kind || 'wound'; }
    else { burst(b.p, b.v, cols, 3); pop(q.x, q.y - q.r * 1.5, 'Solo plumas', '', 'soft'); kind = kind || 'wound'; }
  }
  for (const c of dead) {
    const { b, q } = c; n++; kind = 'kill'; const hd = c.on?.[0] === 'head', bd = c.on?.[0] === 'body';
    credit(b, q, (hd ? 1.5 : bd ? 1.2 : 1) * (n > 1 ? 2 : 1), n > 1 ? 'Doblete' : hd ? 'En la cabeza' : bd ? 'En el centro' : b.q.name);
if (b.bomb) booms.push(b.p.clone()); killBird(b); snd('hit', b); if (hd) job('cab'); if (n === 2) { win('dob'); job('dob'); }
  }
  markD = C.length ? C[0].q.d : near ? near[1].d : 28; mark(x, y, kind, dots, Rp); if (kind) buzz(kind === 'kill' ? .6 : .3, 40);
  if (n && !calm) { G.frz = n > 1 ? .10 : .05; punch = n > 1 ? 1.6 : 1; if (!G.left && !birds.some(b => (b.st === 'fly' || b.st === 'spin') && b.count)) G.fin = .9; }
  if (any) { G.on++; G.miss = 0; }
  else { G.streak = 0; G.miss++; if (near) { const [b, q] = near; zv.copy(b.p).addScaledVector(b.v, .05).applyMatrix4(s.vp); const vx = (zv.x + 1) / 2 * W - q.x, vy = (1 - zv.y) / 2 * H - q.y, k = (s.x - q.x) * vx + (s.y - q.y) * vy; pop(s.x, s.y + 40, k < 0 ? 'Por detrás' : 'Por poco', '', 'soft'); } }
  hud();
}
let punch = 0;
function prize(b, q) { const k = b.gift; gift(b, null); snd('prize'); let t; if (k === 'time') { G.clock = Math.min(G.clock + 3, 60); t = '+3 segundos'; } else if (k === 'cart') { G.reserve += 4; t = '+4 cartuchos'; } else if (k === 'dbl') { G.dbl = 8; t = 'Puntos dobles'; } else { G.slow = 4; t = 'Cámara lenta'; } pop(q.x, q.y + 62, t, '', 'gold'); }
function gone(b) { const was = b.st; b.st = 'off'; b.g.visible = false; if (G.st === 'play' && was === 'fly') {
    if (b.id === 'urraca') { snd('steal', b); if (G.mode === 'time') { G.clock = Math.max(1, G.clock - 4); toast('La urraca te roba 4 segundos'); } else { const k = Math.min(3, G.reserve); G.reserve -= k; if (k) toast(`La urraca te roba ${k} cartuchos`); } hud(); }
    if (b.q.boss) toast('El Barón se escapa'); } if (G.st === 'play' && b.count) { G.lost++; hud(); } }
const tan = V(0, 0, 0), tan2 = V(0, 0, 0);
function stepBird(b, dt) {
  if (b.st === 'off') return;
  if (b.st === 'fly') {
    b.pull = Math.max(0, b.pull - dt); b.pe = lerp(b.pe, b.pull > 0 ? 1 : 0, 1 - Math.exp(-dt * 2.2)); b.t += dt / (b.dur * (1 + .4 * b.limp + 1.2 * b.pe)); if (b.t >= 1) return gone(b);
    const pv = b.p.clone(); b.curve.getPointAt(b.t, b.p);
    if (G.st === 'play' && !b.q.boss) { const y0 = b.p.y, a = clamp(b.t * 6, 0, 1) * clamp((y0 - 1) / 2, 0, 1); if (G.tw === 'viento') b.p.x += a * 4 * Math.sin(T * 1.15) * Math.abs(Math.sin(T * .6)); else if (G.tw === 'ebrio') { b.p.x += a * 1.7 * Math.sin(T * 2.3 + b.bk); b.p.y = Math.max(y0 > 1.3 ? 1.3 : y0, y0 + a * 1.2 * Math.sin(T * 3.1 + b.bk * 2)); } if (b.pe > .01) { tan.set(Math.sin(T * .9 + b.bk) * 5, 5.6 + Math.cos(T * 1.3 + b.bk) * 1.5, -19 + 3 * Math.sin(T * .7 + b.bk)); b.p.lerp(tan, b.pe * .72 * clamp(b.t * 8, 0, 1)); } }
    if (b.limp) { b.sag += dt * .9; b.p.y = Math.max(Math.min(b.p.y, 1.4), b.p.y - b.sag + .07 * Math.sin(b.ph * .5)); } b.v.copy(b.p).sub(pv).divideScalar(Math.max(dt, .001));
    b.curve.getTangentAt(b.t, tan); b.curve.getTangentAt(Math.min(b.t + .04, 1), tan2);
    const yaw = Math.atan2(tan.x, tan.z), dy = Math.atan2(Math.sin(Math.atan2(tan2.x, tan2.z) - yaw), Math.cos(Math.atan2(tan2.x, tan2.z) - yaw));
    b.bank = lerp(b.bank, clamp(-dy * 3.2, -1, 1), 1 - Math.exp(-dt * 7)); b.g.rotation.set(-Math.asin(clamp(tan.y, -1, 1)) * .8, yaw, b.bank + (G.tw === 'ebrio' && G.st === 'play' ? .7 * Math.sin(T * 2.7 + b.bk) : 0) + b.side * (b.jolt * .9 * Math.cos(b.ph) + b.limp * (.22 + .12 * Math.sin(b.ph * .37)))); b.jolt *= Math.exp(-dt * 5);
    const cl = clamp(tan.y, -.4, 1); b.ph += dt * b.q.flap * (1 + .35 * cl + .25 * b.limp); flap(b, 1 + .2 * cl, tan.y < -.25 ? .6 : 0);
  } else if (b.st === 'spin') {
    // ala rota: cae girando y aún aletea con la otra; se puede rematar por más puntos
    b.t += dt; b.fv.x *= 1 - .5 * dt; b.fv.z *= 1 - .5 * dt; b.fv.y = lerp(b.fv.y, -4.6, 1 - Math.exp(-dt * 1.8)); b.v.copy(b.fv).add(V(Math.sin(b.t * 4.2) * 1.6, 0, Math.cos(b.t * 4.2) * 1.6)); b.p.addScaledVector(b.v, dt);
    b.g.rotation.y += b.side * 4.2 * dt; b.g.rotation.x = lerp(b.g.rotation.x, .45, dt * 3); b.g.rotation.z = lerp(b.g.rotation.z, -b.side * .55, dt * 3) + b.jolt * .1; b.jolt *= Math.exp(-dt * 5); b.ph += dt * b.q.flap * 1.4; flap(b, 1.15);
    const w = b.wings[b.side > 0 ? 1 : 0]; w.sh.rotation.z = .55 + .2 * Math.sin(b.ph * .6); w.wr.rotation.z = -1.1; w.wr.rotation.y = .7;
    if (b.p.y < .05) { const q = screen(b); splash(b.p.x, b.p.z, .8); snd('splash', b); if (G.st === 'play') { credit(b, q, G.pk.wing ? 1 : .5, 'Ala rota'); hud(); } b.st = 'float'; b.t = 0; b.g.rotation.set(0, b.g.rotation.y, Math.PI * .9); }
  } else if (b.st === 'fall') {
    b.t += dt; b.fv.y -= 15 * dt; b.fv.multiplyScalar(1 - .35 * dt); b.p.addScaledVector(b.fv, dt); b.g.rotation.x += b.sp[0] * dt; b.g.rotation.y += b.sp[1] * dt; b.g.rotation.z += b.sp[2] * dt;
    for (const w of b.wings) { w.sh.rotation.z = lerp(w.sh.rotation.z, 1.0 + .25 * Math.sin(b.t * 17), dt * 8); w.wr.rotation.z = lerp(w.wr.rotation.z, .5, dt * 8); w.wr.rotation.y = lerp(w.wr.rotation.y, .9, dt * 8); }
    if (b.p.y < .05) { splash(b.p.x, b.p.z, 1); snd('splash', b); b.st = 'float'; b.t = 0; b.g.rotation.set(0, b.g.rotation.y, Math.PI * .9); }
  } else {
    b.t += dt; b.p.y = -.02 + .05 * Math.sin(b.t * 3) * Math.exp(-b.t) - Math.max(0, b.t - 2.4) * .35; for (const w of b.wings) { w.sh.rotation.z = -.05; w.wr.rotation.z = 0; } if (b.t > 4) { b.st = 'off'; b.g.visible = false; }
  }
}
function stepPlay(dt, rd) {
  G.t += dt; G.slow = Math.max(0, G.slow - rd); G.fin = Math.max(0, G.fin - rd); G.dbl = Math.max(0, G.dbl - dt); fx(); stepTricks(dt, rd);
  for (const s of shots) { s.t -= dt; if (s.t <= 0) { popS = vr ? s : null; resolve(s); popS = null; s.done = 1; } } shots = shots.filter(s => !s.done);
  if (G.qb && G.t - G.lf >= gs().gap) { const q = G.qb; G.qb = null; if (pc) fire(mx, my); else fire(q.x, q.y); }
  if (G.rel) {
    const one = gs().one, a = G.rel; G.rel = Math.max(0, G.rel - rd); if (!one) { if (a > .55 && G.rel <= .55) snd('shell'); if (a > .2 && G.rel <= .2) snd('close'); } { const q = (1 - G.rel / G.relM) * 100 + '%'; $('reload').style.setProperty('--p', q); $('xh').style.setProperty('--p', q); }
    if (!G.rel) { const k = Math.min(one ? 1 : 9, cap() - G.loaded, G.reserve); G.loaded += k; G.reserve -= k; if (one) { snd('load1'); if (!G.buf && G.loaded < cap() && G.reserve > 0) G.rel = G.relM = one * (G.pk.oil ? .66 : 1); } hud(); if (G.buf) { const q = G.buf; G.buf = null; if (pc) fire(mx, my); else fire(q.x, q.y); } }
  }
  if (G.mode === 'time') {
    const c = Math.ceil(G.clock); G.clock -= dt; if (Math.ceil(G.clock) !== c) { hud(); if (c <= 6 && G.clock > 0) snd('tick'); }
    const n = 1 + Math.floor(G.t / 8); if (n !== G.n) { G.n = n; const p = plan(n); Object.assign(cfg, { T: p.T, wig: p.wig, d0: p.d0, d1: p.d1, spread: p.spread, prot: p.prot, conc: Math.min(2 + Math.floor(n / 2), 5) + (G.tw === 'punta' ? 3 : 0) }); }
    if (G.clock <= 0) { G.clock = 0; finish(false); return; }
  }
  const air = birds.filter(b => b.st === 'fly' && b.count).length; G.next -= dt;
  if (G.left > 0 && G.next <= 0 && air < cfg.conc) {
    if (G.mode === 'day') gr = mul(G.dk * 31 + G.grp * 7919);
    let k = Math.min(G.left, 1 + Math.floor(gx(Math.min(cfg.conc, 3)))); const fits = k <= cfg.conc - air; if (G.mode !== 'day') k = Math.min(k, cfg.conc - air);
    if (fits || G.mode !== 'day') {
      G.grp++; const out = [];
      if (k >= 3) { const id = kinds(G.n), L = launch(id, cfg); out.push(L.b); for (let i = 1; i < k; i++) out.push(launch(gx() < .5 && id === 'azulon' ? 'hembra' : id, cfg, i % 2 ? (i + 1) / 2 : -i / 2, L).b); } else for (let i = 0; i < k; i++) out.push(launch(kinds(G.n), cfg).b);
      if (gx() < cfg.gift * k) gift(gpick(out), gpick(G.mode === 'time' ? ['time', 'time', 'slow', 'dbl'] : ['cart', 'slow', 'dbl']));
      if (G.n > 1 || G.grp === 2) for (const b of out) { const u = gx(); if (b.gift) continue; if (u < (G.tw === 'barril' ? .4 : G.n === 1 ? 1 : .08) * (G.pk.p3 ? 2 : 1)) { gear(b, 'bomb', 1); tip('bom', 'Barril a la vista: dispárale y verás'); if (G.tw === 'barril' && gx() < .35 && !birds.some(o => o.q.prot && o.st === 'fly')) launch('flamenco', cfg); if (G.n === 1) break; } else if (G.n > 2 && u > .88) { gear(b, 'pot', 1); b.pot0 = 1; tip('pot', 'Ese lleva una olla: apunta al cuerpo'); } }
      for (const [id, pr, tx] of [['gaviota', G.n > 1 ? .13 : .1, 'Gaviota: si te sobrevuela, trae niebla'], ['urraca', G.tw === 'banda' ? .55 : G.n > 1 ? .1 * (G.pk.p3 ? 2 : 1) : 0, 'Urraca: si escapa, te roba']]) if (gx() < pr && !birds.some(o => o.id === id && o.st === 'fly')) { launch(id, cfg); tip(id, tx); }
      G.left -= k; G.next = cfg.gap * gx(.7, 1.4); const f = gx() < cfg.prot; if (f && !birds.some(b => b.q.prot && b.st === 'fly')) launch('flamenco', cfg);
    }
    gr = Math.random;
  }
  if (G.mode === 'cla' && G.n % 4 === 0 && !G.left && !G.boss && !birds.some(b => b.st === 'fly' && b.count)) { G.boss = 1; G.reserve += 10; launch('baron', cfg); snd('quack', 0, .45, 3); banner('El Barón', 'Lleva olla: castiga el cuerpo. Tienes 10 cartuchos más'); hud(); }
  const live = birds.some(b => (b.st === 'fly' && (b.count || b.q.boss)) || b.st === 'fall' || b.st === 'spin'), noAmmo = !G.loaded && !G.reserve && !shots.length;
  if ((!G.left && !live) || (noAmmo && !birds.some(b => b.st === 'fall' || b.st === 'spin'))) { G.end += rd; if (G.end > .9) finish(noAmmo && (G.left || live)); }
}
function finish(dry) {
  if (G.mode !== 'cla') return over(dry, G.shots ? Math.round(G.on / G.shots * 100) : 0);
  const ok = G.down >= cfg.quota, left = G.loaded + G.reserve; G.st = 'end'; noMist(); shots = []; G.fren = 0; $('vig').className = ''; $('boss').hidden = true; let bonus = 0; const perfect = G.down === cfg.birds;
  if (ok) { bonus = left * 25 + (perfect ? 500 * G.n : 0); G.score += bonus; G.earn += 5 + 2 * G.n + (perfect ? 10 : 0); job('jor'); pay(); save(); } hud(); snd(ok ? 'win' : 'bad');
  const acc = G.shots ? Math.round(G.on / G.shots * 100) : 0;
  if (ok) {
    if (perfect) win('perf'); if (G.n >= 6 && !G.flam) win('flam');
    const own = Object.keys(G.pk), opts = Object.keys(PK).filter(k => !own.includes(k)).sort(() => Math.random() - .5), safe = opts.filter(k => !PK[k][2]), deal = opts.filter(k => PK[k][2]), of = [...safe.slice(0, deal.length ? 2 : 3), ...deal.slice(0, 1), ...safe.slice(2)].slice(0, 3); G.tn = nextTwist(G.n + 1);
    const nx = plan(G.n + 1), nd = DAYS[G.n % DAYS.length]; let warn = nx.prot && !cfg.prot ? '<p><b>Atención:</b> a partir de ahora cruzan flamencos rosas. Son especie protegida: no les dispares.</p>' : '';
    show('box', `<h2>${perfect ? 'Jornada perfecta' : 'Jornada superada'}</h2><div class="nums"><div><b>${fmt(G.score)}</b><span>puntos</span></div><div><b>${G.down} de ${cfg.birds}</b><span>abatidos</span></div><div><b>${acc} %</b><span>precisión</span></div><div><b>+${fmt(bonus)}</b><span>${perfect ? 'pleno y cartuchos' : 'por ' + left + ' cartuchos'}</span></div></div>${warn}<p>Llevas ${Math.floor(G.earn)} monedas en esta partida. Siguiente, jornada ${G.n + 1}: ${(G.n + 1) % 4 ? (G.tn ? TW[G.tn][0].toLowerCase() : nd.n.toLowerCase()) : 'el Barón'}.${of.length ? ' Elige una mejora para el resto de la partida:' : ''}</p>${of.map((k, i) => `<button class="perk${PK[k][2] ? ' deal' : ''}" data-k="${k}"><i>${i + 1}</i><b>${PK[k][0]}</b><span>${PK[k][1]}</span></button>`).join('') || `<button class="go" id="nx">Jornada ${G.n + 1}</button>`}`);
    document.querySelectorAll('.perk').forEach(b => b.onclick = () => { G.pk[b.dataset.k] = 1; G.n++; round(); });
    if ($('nx')) $('nx').onclick = () => { G.n++; round(); };
  } else over(dry, acc);
}
function over(dry, acc) {
  const M = G.mode, T = M === 'cla'; G.st = 'over'; G.slow = G.fin = G.frz = G.fren = 0; noMist(); booms.length = 0; $('vig').className = ''; $('boss').hidden = true; $('hud').hidden = true; $('pops').textContent = ''; shots = []; for (const [k, v] of [['streak', G.maxS], ['far', G.far], ['jor', T ? G.n : 0]]) DB.st[k] = Math.max(DB.st[k] || 0, v);
  if (M === 'day') { fixDB(); const y = new Date(); y.setDate(y.getDate() - 1); if (DB.days.last !== G.dk) G.earn += 30; if (DB.days.last !== G.dk) DB.days = { n: DB.days.last === dayKey(y) ? DB.days.n + 1 : 1, last: G.dk }; if (DB.days.n >= 3) win('d3'); }
  let e = null; if (G.score > 0 && !(M === 'day' && G.dk !== DB.day.k)) { e = { id: Date.now().toString(36) + (rnd(1e6) | 0).toString(36), n: DB.name || 'Anónimo', s: G.score, j: T ? G.n : G.hits, a: acc, d: Date.now(), u: Date.now(), p: vr ? 2 : pc ? 1 : 0, g: G.gun }; addTo(M, e); if (!listOf(M).some(r => r.id === e.id)) e = null; } pay(); save(); snd(T ? 'bad' : 'good');
  const rec = e && listOf(M)[0].id === e.id, gap = top1() - G.score, tb = () => table(listOf(M).slice(0, 5), e?.id, M);
  const msg = T ? `${dry ? 'Te has quedado sin cartuchos. ' : ''}Has abatido ${G.down} y necesitabas ${cfg.quota}.` : M === 'day' ? `${DB.days.n > 1 ? `Llevas ${DB.days.n} días seguidos. ` : ''}Puedes repetirlo hoy; mañana cambian las aves.` : 'Tiempo agotado.';
  show('box', `<h2>${rec ? 'Nuevo récord' : MODE[M]}</h2><p>${msg}${!rec && gap > 0 ? ` Te faltaron ${fmt(gap)} puntos para el récord.` : ''}</p><div class="nums"><div><b>${fmt(G.score)}</b><span>puntos</span></div><div><b>${T ? G.n : G.hits}</b><span>${T ? 'jornada' : 'abatidos'}</span></div><div><b>${acc} %</b><span>precisión</span></div><div><b>${G.maxS}</b><span>mejor racha</span></div></div><p class="coins"><b>+${fmt(G.paid + G.extra)} monedas</b>${G.extra ? `, ${fmt(G.extra)} por encargos` : ''}. ${goal()}</p><button class="go" id="ag">Jugar otra vez</button>${e ? `<label for="nm" style="display:block;margin-top:14px">Tu nombre para la tabla</label><input type="text" id="nm" maxlength="12" autocomplete="off" value="${esc(DB.name)}" placeholder="Anónimo">` : ''}<div id="tb" style="margin-top:12px">${tb()}</div><div class="duo"><button class="alt" id="ar">Armería</button><button class="alt" id="mn">Menú</button></div>`); $('ar').onclick = () => { save(); menu(); shop(); };
  if (e) $('nm').oninput = ev => { const n = ev.target.value.trim().slice(0, 12); DB.name = n; const r = listOf(M).find(q => q.id === e.id); if (r) { r.n = n || 'Anónimo'; r.u = Date.now(); } $('tb').innerHTML = tb(); save(false); }, $('nm').onchange = () => save();
  $('ag').onclick = () => { save(); startRun(M); }; $('mn').onclick = () => { save(); menu(); };
}
function table(l, me, M = 'cla') { return l.length ? `<table><thead><tr><th></th><th>Nombre</th><th>Puntos</th><th>${M === 'cla' ? 'Jornada' : 'Abatidos'}</th><th>Precisión</th></tr></thead><tbody>${l.map((r, i) => `<tr class="${r.id === me ? 'me' : ''}"><td>${i + 1}</td><td>${esc(r.n)}${r.p || r.g !== 'dob' ? `<small>${[r.g !== 'dob' ? GUNS[r.g].n : '', r.p === 2 ? 'gafas' : r.p ? 'ordenador' : ''].filter(Boolean).join(', ')}</small>` : ''}</td><td>${fmt(r.s)}</td><td>${r.j | 0}</td><td>${r.a | 0} %</td></tr>`).join('')}</tbody></table>` : '<p>Aún no hay récords. El primero será el tuyo.</p>'; }
function show(id, html) { if (!id) document.activeElement?.blur?.(); $('menu').hidden = id !== 'menu'; $('box').hidden = id !== 'box'; if (html) { $('card').innerHTML = html; $('box').scrollTop = 0; const c = $('card'); c.classList.add('lock'); clearTimeout(c.lk); c.lk = setTimeout(() => c.classList.remove('lock'), G.st === 'end' || G.st === 'over' ? 450 : 0); } }
function goal() { const n = purse(), k = Object.keys(GUNS).find(k => !has(k)); return `Tienes ${fmt(n)}${!k ? '' : n >= GUNS[k].p ? ` y ya puedes comprar: ${GUNS[k].n}` : `. Para la siguiente escopeta (${GUNS[k].n}) te faltan ${fmt(GUNS[k].p - n)}`}.`; }
function shop() {
  const im = pics(); show('box', `<h2>Armería</h2><p>Tienes <b>${fmt(purse())} monedas</b>.</p><div class="shop">${Object.entries(GUNS).map(([k, g]) => { const me = DB.gun === k, no = !has(k), lack = g.p - purse(); return `<div class="gun${me ? ' on' : ''}"><img src="${im[k]}" alt="${g.n}"><b>${g.n}</b><button data-g="${k}"${no && lack > 0 || me ? ' disabled' : ''}>${me ? 'La llevas' : !no ? 'Llevar' : lack > 0 ? `Faltan ${fmt(lack)}` : `Comprar: ${fmt(g.p)}`}</button><span>${g.t}</span></div>`; }).join('')}</div><p class="fine">Ganas 1 moneda por ave, o media en contrarreloj, y más por cada jornada superada. El Barón da 25, un logro ${LOGRO}, un encargo ${ENC} y el primer reto de cada día 30.${G.saved ? ' La partida a medias sigue con su escopeta.' : ''}</p><button class="go" id="bk">Volver</button>`);
  $('bk').onclick = menu; document.querySelectorAll('.gun button').forEach(b => b.onclick = () => {
    const k = b.dataset.g, y = $('box').scrollTop; if (!has(k)) { if (purse() < GUNS[k].p) return; if (!b.sure) { b.sure = 1; b.textContent = '¿Seguro?'; setTimeout(() => { if (b.isConnected) { b.sure = 0; b.textContent = `Comprar: ${fmt(GUNS[k].p)}`; } }, 2500); return; } DB.own.push(k); snd('coin'); if (DB.own.length === Object.keys(GUNS).length - 1) win('arm'); } else snd('close');
    DB.gun = G.gun = k; dress(k); save(); shop(); $('box').scrollTop = y;
  });
}
function errands() {
  const L = jobs(), J = DB.task, ok = L.filter(j => J.d[j[0]]).length; show('box', `<h2>Encargos de hoy</h2><p>${ok === 3 ? 'Los tres hechos. Mañana hay otros.' : `Cada uno da ${ENC} monedas, y el tercero que cumplas, el doble. Mañana cambian.`}</p>${L.map(j => { const n = Math.min(J.d[j[0]] ? j[2] : J.p[j[0]] || 0, j[2]); return `<div class="job${J.d[j[0]] ? ' ok' : ''}"><b>${j[1]}</b><span>${J.d[j[0]] ? 'Hecho' : `${n} de ${j[2]}`}</span><div><i style="width:${n / j[2] * 100}%"></i></div></div>`; }).join('')}<p class="fine">Lo que avances se guarda de una partida a otra.</p><button class="go" id="bk">Volver</button>`); $('bk').onclick = menu;
}
function menuRec() { $('mcoin').textContent = `${fmt(purse())} monedas`; $('mjob').textContent = `${jobs().filter(j => DB.task.d[j[0]]).length} de 3 hechos`; const r = DB.list[0]; $('mrec').innerHTML = r ? `<p style="font-size:20px;text-shadow:0 1px 8px #0009">Récord: <b>${fmt(r.s)}</b>, ${esc(r.n)}, jornada ${r.j | 0}</p>` : ''; }
function menu() { G.st = 'menu'; G.tw = null; G.pk = {}; G.paused = false; clearBirds(); cfg = null; setDay(0); U.uWind.value = .5; G.next = .2; $('hud').hidden = true; $('play').textContent = G.saved ? `Continuar en la jornada ${G.saved.n}` : 'Empezar jornada'; G.mode = 'cla'; fixDB(); menuRec(); show('menu'); }
function records(tab = 'cla') {
  const s = DB.st, ok = ACH.filter(a => DB.ach[a[0]]).length, tabs = [['cla', 'Jornadas'], ['time', 'Minuto'], ['day', 'Hoy'], ['ach', 'Logros']]; if (typeof tab !== 'string') tab = 'cla'; fixDB();
  const body = tab === 'ach' ? `<p>${ok} de ${ACH.length} conseguidos.</p><ul class="how ach">${ACH.map(a => `<li class="${DB.ach[a[0]] ? 'ok' : ''}"><b>${a[1]}</b><br>${a[2]}</li>`).join('')}</ul>` : table(listOf(tab), null, tab) + (tab === 'cla' ? `<div class="nums"><div><b>${s.jor || 0}</b><span>jornada más alta</span></div><div><b>${s.streak || 0}</b><span>mejor racha</span></div><div><b>${s.far || 0} m</b><span>tiro más lejano</span></div><div><b>${DB.days.n}</b><span>días seguidos de reto</span></div></div>` : '');
  show('box', `<h2>Récords</h2><div class="tabs">${tabs.map(t => `<button data-t="${t[0]}" aria-pressed="${t[0] === tab}">${t[1]}</button>`).join('')}</div>${body}<button class="go" id="bk">Volver</button>`); $('bk').onclick = menu; document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => records(b.dataset.t));
}
const optHtml = () => vr ? `<div class="duo"><button class="alt" id="os">Sonido: ${sound ? 'sí' : 'no'}</button><button class="alt" id="omu">Música: ${NOMM[DB.mus]}</button></div><div class="duo"><button class="alt" id="ovc">Centrar la vista</button><button class="alt" id="ovx">Salir de la RV</button></div>` : `<div class="duo"><button class="alt" id="os">Sonido: ${sound ? 'sí' : 'no'}</button>${pc ? (document.fullscreenEnabled ? `<button class="alt" id="ofs">${document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'}</button>` : '') : `<button class="alt" id="om">Disparo: ${DB.mode === 'tap' ? 'al tocar' : 'al soltar'}</button>`}</div><button class="alt" id="omu">Música: ${NOMM[DB.mus]}</button>${pc ? '' : '<button class="alt" id="ot">Probar sonido</button><p id="otr" role="status" style="margin:8px 0 0" hidden></p>'}`;
async function full() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch (e) { toast('Tu navegador no permite la pantalla completa aquí'); } }
function mute() { sound = DB.sound = !sound; if (OUT) OUT.gain.value = sound ? .9 : 0; loudMode(sound); if (sound) snd('prize'); save(false); }
function testSound() {
  const o = $('otr'); if (!sound) { mute(); $('os').textContent = 'Sonido: sí'; } o.hidden = false; o.textContent = 'Probando…'; const c0 = AC ? AC.currentTime : 0;
  setTimeout(() => { snd('shot'); setTimeout(() => { if (!o.isConnected) return; const run = AC && AC.state === 'running' && AC.currentTime > c0; o.textContent = (run ? 'El juego está emitiendo un disparo. Si no lo oyes, sube el volumen con los botones laterales y mira si hay unos auriculares o un altavoz Bluetooth conectados.' : 'El móvil está bloqueando el audio. Toca Probar sonido otra vez.') + ` Código: ${AC ? AC.state : 'sin audio'}, ${navigator.audioSession?.type || 'sin sesión'}, ${hush ? (hush.paused ? 'pista parada' : 'pista activa') : 'sin pista'}.`; }, 500); }, 350);
}
function optBind(redraw) { if ($('ovc')) $('ovc').onclick = () => { center = true; }; if ($('ovx')) $('ovx').onclick = () => xs?.end(); if ($('ot')) $('ot').onclick = testSound; $('os').onclick = () => { mute(); redraw(); }; if ($('omu')) $('omu').onclick = () => { pideMus(); redraw(); }; if ($('ofs')) $('ofs').onclick = async () => { await full(); redraw(); }; if ($('om')) $('om').onclick = () => { DB.mode = DB.mode === 'tap' ? 'drag' : 'tap'; save(false); redraw(); }; }
function how(tab) { if (vr) return howVR(tab);
  if (tab === 'x') { show('box', `<h2>Trucos y trampas</h2><div class="tabs two"><button data-t="" aria-pressed="false">Básico</button><button data-t="x" aria-pressed="true">Trucos y trampas</button></div><ul class="how"><li><b>Reclamo</b> (${pc ? 'tecla Q' : 'botón Reclamo'}): atrae a las aves y las tiene dando vueltas ante ti. Ganas otro cada 5 aciertos seguidos.</li><li><b>Frenesí</b>: con 8 aciertos seguidos disparas 6 segundos sin recargar.</li><li><b>Barril</b>: explota y se lleva todo lo que haya cerca, flamencos incluidos.</li><li><b>Olla</b>: para los tiros a la cabeza. Vale un 50 % más.</li><li><b>Gaviota</b>: si te sobrevuela, trae un banco de niebla. Ábrelo ${pc ? 'moviendo el ratón' : 'pasando el dedo'}; los tiros y los barriles también lo despejan.</li><li><b>Urraca</b>: si escapa te roba 3 cartuchos. Si la abates, ganas 3.</li><li><b>El Barón</b>: aparece cada cuatro jornadas y aguanta muchos tiros.</li><li><b>Monedas</b>: las ganas en cada partida y con los tres encargos del día. Sirven para comprar escopetas en la Armería.</li><li><b>Mejoras</b>: eliges una tras cada jornada. Los pactos dan más, pero tienen un precio.</li></ul><button class="go" id="bk">Volver</button>`); $('bk').onclick = menu; document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => how(b.dataset.t)); return; }
  show('box', `<h2>Cómo se juega</h2><div class="tabs two"><button data-t="" aria-pressed="true">Básico</button><button data-t="x" aria-pressed="false">Trucos y trampas</button></div><ul class="how">${pc ? '<li><b>Apunta con el ratón y haz clic</b> para disparar. Si el pato va rápido, apunta un poco por delante.</li>' : '<li><b>Toca el pato</b> para disparar. Si va rápido, apunta un poco por delante.</li>'}<li>La escopeta con la que empiezas lleva <b>dos cartuchos</b>. Se recarga sola al vaciarse, o antes ${pc ? 'con el <b>clic derecho</b>, la <b>R</b> o la <b>barra espaciadora</b>' : 'con el botón Recargar o deslizando hacia abajo'}.</li><li>Llega al <b>mínimo de la jornada</b>, la marca roja de la barra, antes de quedarte sin aves ni cartuchos.</li><li><b>Importa dónde das</b>. Cabeza y cuerpo abaten. En el <b>ala</b>, el ave sigue volando más lenta y baja: remátala. Con dos tiros al ala cae girando y vale la mitad.</li><li>Suman más la cabeza, el centro del cuerpo, los tiros lejanos, los dobletes y las rachas. La cerceta es pequeña, rápida y vale el doble.</li><li><b>Recarga perfecta</b>: ${pc ? 'pulsa recargar otra vez cuando el aro de la mira' : 'vuelve a tocar Recargar cuando el aro'} llegue a la zona dorada y termina al instante. Si fallas, tarda más.</li><li>El ave con <b>halo dorado</b> da cartuchos, cámara lenta, puntos dobles o tiempo.</li><li>El <b>flamenco</b> está protegido: resta 500 puntos.</li>${pc ? '<li><b>Teclas</b>: Esc o P, pausa. M, sonido. F, pantalla completa. Intro, botón rojo.</li>' : '<li><b>Al soltar</b>: arrastra para apuntar con la mira por encima del dedo y levanta para disparar.</li>'}</ul><p><small>Voces reales grabadas por Jonathon Jongsma, Llivermore, Joost van Bruggen, Jochem verweij, Hannu Varkki y Miro Demko. <a href="sonidos/CREDITOS.md" target="_blank" rel="noopener" style="color:inherit">Créditos del sonido</a></small></p>${optHtml()}<button class="go" id="bk">Volver</button>`);
  $('bk').onclick = menu; document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => how(b.dataset.t)); optBind(how);
}
function pause() { if (G.st !== 'play' || G.paused) return; G.paused = true; const d = () => { show('box', `<h2>Pausa</h2><p>${G.mode === 'cla' ? 'Jornada ' + G.n : MODE[G.mode]}, ${fmt(G.score)} puntos.</p>${optHtml()}<button class="go" id="rs">Seguir</button><button class="alt" id="qt2">Terminar y guardar</button>`); $('rs').onclick = () => { G.paused = false; show(null); }; $('qt2').onclick = () => { G.paused = false; over(false, G.shots ? Math.round(G.on / G.shots * 100) : 0); }; optBind(d); }; d(); }
$('play').onclick = () => { const s = G.saved; G.saved = null; startRun('cla', s); }; $('btime').onclick = () => startRun('time'); $('bday').onclick = () => startRun('day'); $('brec').onclick = () => records(); $('bhow').onclick = () => how(); $('bgun').onclick = shop; $('bjob').onclick = errands; $('pause').onclick = pause; $('reload').onclick = reload; $('call').onclick = callBirds;

/* ---------- Touch y ratón ---------- */
const cv = R.domElement, LIFT = 78; let ptr = null;
for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, initAudio, true); // iOS solo acepta los de levantar el dedo
function track(e) { if (vr) return; mx = e.clientX; my = e.clientY; wipe(mx, my); $('xh').style.transform = `translate(${mx}px,${my}px)`; if (G.st === 'play' && !G.paused) aim(mx, my); }
addEventListener('pointermove', e => { if (vr || e.pointerType !== 'mouse') return; if (!pc) setPC(true); track(e); });
$('game').addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
cv.addEventListener('pointerdown', e => {
  if (vr) return; const m = e.pointerType === 'mouse'; if (m !== pc) setPC(m); if (!m) e.preventDefault(); if (G.st !== 'play' || G.paused) return; const x = e.clientX, y = e.clientY;
  if (m) { track(e); if (e.button === 0) fire(x, y); else if (e.button === 2) reload(); return; }
  if (DB.mode === 'tap') { if (!ptr) ptr = { id: e.pointerId, x, y, tap: 1 }; fire(x, y); }
  else if (!ptr) { ptr = { id: e.pointerId, x, y }; const L = LIFT; aim(x, y - L); ret(x, y - L, true); }
});
cv.addEventListener('pointermove', e => { if (vr) return; if (e.pointerType !== 'mouse') wipe(e.clientX, e.clientY); if (!ptr || ptr.id !== e.pointerId) return; if (ptr.tap) { if (e.clientY - ptr.y > 90 && !ptr.sw) { ptr.sw = 1; reload(); } return; } const L = LIFT; ptr.x = e.clientX; ptr.y = e.clientY; aim(ptr.x, ptr.y - L); ret(ptr.x, ptr.y - L, true); });
const up = e => { if (!ptr || ptr.id !== e.pointerId) return; const p = ptr; ptr = null; if (!p.tap) { const y = e.clientY - LIFT; ret(0, 0); if (e.type === 'pointerup') fire(e.clientX, y); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
for (const k of ['touchstart', 'touchmove', 'gesturestart']) cv.addEventListener(k, e => e.preventDefault(), { passive: false });
document.addEventListener('visibilitychange', () => { if (vr) return; if (document.hidden) { pause(); AC?.suspend(); hush?.pause(); acT = 0; } else AC?.resume().catch(() => { }); });
addEventListener('blur', () => { if (pc && !vr) pause(); });
document.addEventListener('fullscreenchange', () => { if (!vr && !document.fullscreenElement) pause(); });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; const k = e.key.toLowerCase(), play = G.st === 'play' && !G.paused;
  if (e.target.tagName === 'INPUT') { if (k === 'enter') e.target.blur(); return; }
  if (play && (k === 'r' || k === ' ')) { e.preventDefault(); reload(); }
  else if (play && (k === 'q' || k === 'e')) callBirds();
  else if (!play && '123'.includes(k) && document.querySelectorAll('.perk')[+k - 1] && !document.querySelector('.card.lock')) document.querySelectorAll('.perk')[+k - 1].click();
  else if (k === 'escape' || k === 'p') { if (G.paused) $('rs')?.click(); else if (G.st === 'menu' && !$('box').hidden) $('bk')?.click(); else pause(); }
  else if (k === 'm') { if (G.paused && $('os')) $('os').click(); else { mute(); toast(sound ? 'Sonido activado' : 'Sonido apagado'); } }
  else if (k === 'f' && document.fullscreenEnabled) full();
  else if (k === 'enter' && !play && e.target.tagName !== 'BUTTON') { const b = [...document.querySelectorAll('.pane:not([hidden]) .go')][0]; if (b && !b.closest('.lock')) { e.preventDefault(); b.click(); } }
});

/* ---------- Realidad virtual ----------
   La balística del juego trabaja en píxeles de una pantalla. Con las gafas esa pantalla es imaginaria (1600 × 900) y va
   pegada al cañón: aimCam mira por donde apunta el mando y el disparo sale siempre por su centro. */
const VW = 1600, VH = 900, hand = new T3.Group(), aimCam = new T3.PerspectiveCamera(44, VW / VH, .05, 900), aimW = V(0, 0, -1), head = V(0, EYE, 0), headQ = new T3.Quaternion();
scene.add(hand);
let xs = null, gunHand = 0, center = false, popS = null, markD = 28, lvl = 0, trig = [], hits = [], dirty = true, hover = null, ringD = 26;
const ctl = [0, 1].map(i => { const c = R.xr.getController(i); c.visible = false; c.src = null; c.was = []; rig.add(c); c.addEventListener('connected', e => { c.src = e.data; if (e.data.handedness === 'right') gunHand = i; }); c.addEventListener('disconnected', () => { c.src = null; c.visible = false; if (vr) pause(); }); c.addEventListener('selectstart', () => trig.push(i)); return c; });
const buzz = (a, ms) => { if (!vr) return; const g = ctl[gunHand].src?.gamepad; try { const h = g?.hapticActuators?.[0]; if (h?.pulse) h.pulse(a, ms); else g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: a, weakMagnitude: a }); } catch (e) { } };

/* Cielo: calcular las nubes por píxel es demasiado para el chip de las gafas. Se pinta una vez por jornada en una textura
   de 360 grados, con más detalle cerca del horizonte. */
const skyRT = new T3.WebGLRenderTarget(16, 16, { type: T3.HalfFloatType, depthBuffer: false, wrapS: T3.RepeatWrapping });
const bakeM = new T3.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: SKY + 'varying vec2 q;void main(){float a=(q.x-.5)*6.2831853,e=q.y*q.y*1.5707963;gl_FragColor=vec4(sky(vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e)),6),1.);}' });
const bakeS = new T3.Scene(), bakeC = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); { const m = new T3.Mesh(new T3.PlaneGeometry(2, 2), bakeM); m.frustumCulled = false; bakeS.add(m); }
function bakeSky() { const w = Math.min(4096, R.capabilities.maxTextureSize); if (skyRT.width !== w) skyRT.setSize(w, 1024); const o = R.getRenderTarget(), x = R.xr.enabled; R.xr.enabled = false; R.setRenderTarget(skyRT); R.render(bakeS, bakeC); R.setRenderTarget(o); R.xr.enabled = x; }
const LOOK = 'uniform sampler2D uSky;vec3 look(vec3 d){float e=asin(clamp(abs(d.y),0.,1.));return texture2D(uSky,vec2(atan(d.x,-d.z)/6.2831853+.5,sqrt(e/1.5707963))).rgb;}';
const VU = { ...U, uSky: { value: skyRT.texture }, uNm: { value: null } };
// bajo el horizonte el cielo va reflejado: es lo que asoma por el agua, que en las gafas deja ver el carrizo del revés
const skyV = new T3.ShaderMaterial({ uniforms: VU, side: T3.BackSide, depthWrite: false, depthTest: false, vertexShader: skyMat.vertexShader, fragmentShader: 'precision highp float;' + LOOK + 'varying vec3 d;void main(){gl_FragColor=vec4(look(normalize(d)),1.);' + TAIL + '}' });
VU.uNm.value = (() => { // relieve de las olas, continuo por los bordes
  const N = 256, h = new Float32Array(N * N), f = (x, y, P) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); const q = (m, n) => hs(m % P + 31, n % P + 57); return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = .55 * f(i / 32, j / 32, 8) + .28 * f(i / 13 * 1.015625, j / 13 * 1.015625, 20) + .11 * f(i / 6.4, j / 6.4, 40);
  const d = new Uint8Array(N * N * 4), g = (i, j) => h[(j & 255) * N + (i & 255)]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4; d[k] = clamp(127.5 + (g(i - 1, j) - g(i + 1, j)) * 700, 0, 255); d[k + 1] = clamp(127.5 + (g(i, j - 1) - g(i, j + 1)) * 700, 0, 255); d[k + 2] = h[j * N + i] * 255; d[k + 3] = 255; }
  const t = new T3.DataTexture(d, N, N); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
const waterV = new T3.ShaderMaterial({
  uniforms: VU, transparent: true, depthWrite: true, vertexShader: waterMat.vertexShader,
  fragmentShader: `precision highp float;uniform vec3 uSun,uSunCol,uHor,uGlow,uCam;uniform float uFog,uT,uWind;uniform sampler2D uNm;uniform vec4 uRip[6];varying vec3 w;` + LOOK + `
vec3 haze(vec3 d){float s=max(dot(normalize(vec3(d.x,uSun.y,d.z)),uSun),0.);return uHor+uGlow*(pow(s,8.)*.32+pow(s,60.)*.35);}
void main(){vec3 v=w-uCam;float L=length(v);v/=L;
  vec3 a=texture2D(uNm,w.xz*vec2(.075,.15)+vec2(uT*.030,uT*.045)).rgb,b=texture2D(uNm,w.xz*vec2(.19,.36)+vec2(-uT*.055,uT*.08)).rgb;
  float st=(.10+.22*uWind)/(1.+L*.022)*(.55+.9*a.b);vec2 g=((a.xy-.5)*1.5+(b.xy-.5)*1.1)*st*1.9;
  for(int i=0;i<6;i++){vec4 r=uRip[i];if(r.z<5.){vec2 q=w.xz-r.xy;float D=length(q)+.001;g+=q/D*sin(D*5.-r.z*13.)*exp(-abs(D-r.z*2.4)*.8)*exp(-r.z*.9)*r.w;}}
  vec3 n=normalize(vec3(g.x,1.,g.y)),rf=reflect(v,n);rf.y=abs(rf.y)+.002;rf=normalize(rf);
  float F=.03+.97*pow(1.-max(dot(-v,n),0.),5.);vec3 c=look(rf);c+=uSunCol*pow(max(dot(rf,uSun),0.),420.)*3.;
  float k=clamp(F*1.25+.10,0.,1.);c=mix(mix(vec3(.010,.017,.014),uHor*.10,.45),c,k);
  float fg=clamp(1.-exp(-L*uFog-L*L*.0000035),0.,1.);c=mix(c,haze(v),fg);
  float al=1.-.62*k*(1.-fg)*(1.-smoothstep(.04,.22,length(g)));
  gl_FragColor=vec4(c,al);` + TAIL + '}'
});
// banco de niebla fijo en el paisaje, a 8 metros: 160 grados de ancho y de -25 a 55 de alto
const FAZ = 2.79, FE0 = -.436, FE1 = .96;
const fogV = (() => {
  const P = [], T = [], I = [], n = 40, m = 16; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n - .5) * FAZ, e = lerp(FE0, FE1, j / m); P.push(Math.sin(a) * Math.cos(e) * 8, Math.sin(e) * 8, -Math.cos(a) * Math.cos(e) * 8); T.push(i / n, j / m); if (i < n && j < m) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(T, 2)); g.setIndex(I);
  const mt = fogM.material.clone(); mt.uniforms = FU; mt.side = T3.DoubleSide; mt.vertexShader = 'varying vec2 vU;varying vec3 vD;void main(){vU=uv;vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  mt.fragmentShader = mt.fragmentShader.replace('min(a,.975)', 'min(a,.975)*smoothstep(0.,.1,vU.x)*smoothstep(1.,.9,vU.x)*smoothstep(0.,.12,vU.y)*smoothstep(1.,.86,vU.y)');
  const o = new T3.Mesh(g, mt); o.position.set(0, EYE, 0); o.renderOrder = 5; o.visible = false; o.frustumCulled = false; scene.add(o); return o;
})();
const fogXY = d => ({ x: (Math.atan2(d.x, -d.z) / FAZ + .5) * W, y: (1 - (Math.asin(clamp(d.y, -1, 1)) - FE0) / (FE1 - FE0)) * H });

// puesto de madera bajo los pies
const deck = new T3.Group(); deck.visible = false; scene.add(deck);
{
  const tex = canvasTex(128, 256, (u, v) => { const g = vn(u * 26, v * 3) * .6 + vn(u * 60, v * 9) * .4; return mixc([74, 60, 45], [142, 120, 94], g); }), m = new T3.MeshStandardMaterial({ map: tex, roughness: .95 });
  for (let i = 0; i < 9; i++) { const p = new T3.Mesh(new T3.BoxGeometry(.235, .05, 2.3), m); p.position.set((i - 4) * .25, .22 + rnd(-.006, .006), .1); p.rotation.y = rnd(-.008, .008); deck.add(p); }
  for (const x of [-1, 1]) for (const z of [-.95, 1.1]) { const p = new T3.Mesh(new T3.CylinderGeometry(.055, .065, .8, 10), m); p.position.set(x * 1.08, .12, z); deck.add(p); } fuse(deck);
}

/* Textos sueltos: puntos, avisos y titulares */
const FONT = '"Saira Condensed","Arial Narrow",sans-serif';
const plane = (w, h, mt) => new T3.Mesh(new T3.PlaneGeometry(w, h), mt);
function board(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; const m = plane(1, 1, new T3.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return { c, g: c.getContext('2d'), t, m }; }
const SAY = Array.from({ length: 9 }, () => ({ ...board(1024, 256), l: 0 })); let sayI = 0;
SAY.forEach(s => s.m.renderOrder = 12);
function wrap(g, t, w) { const o = []; let l = ''; for (const q of t.split(' ')) { const n = l ? l + ' ' + q : q; if (l && g.measureText(n).width > w) { o.push(l); l = q; } else l = n; } o.push(l); return o; }
function say([a, b = ''], o) {
  const s = SAY[sayI++ % SAY.length], g = s.g; g.clearRect(0, 0, 1024, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; let z = o.big ? 112 : 78; const ft = (w, n) => g.font = `${w} ${n}px ${FONT}`; ft(800, z); while (g.measureText(a).width > 960 && z > 30) ft(800, z -= 4);
  const wa = g.measureText(a).width; ft(600, 46); const L = b ? wrap(g, b, 960) : [], full = z + L.length * 50; let y = 128 - full / 2 + z / 2;
  if (o.bg) { g.fillStyle = '#e2b553'; g.beginPath(); g.roundRect(512 - wa / 2 - 28, y - z * .62, wa + 56, z * 1.24, 14); g.fill(); }
  const put = (t, y) => { if (!o.bg) { g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(12,16,18,.8)'; g.strokeText(t, 512, y); } g.fillText(t, 512, y); };
  g.fillStyle = o.bg ? '#14181a' : o.col || '#fff'; ft(800, z); put(a, y); y += z / 2 + 27; ft(600, 46); for (const l of L) { put(l, y); y += 50; }
  s.t.needsUpdate = true; s.l = s.L = o.life; s.rise = o.rise || 0; s.k = o.k; s.m.position.copy(o.p); s.m.visible = true;
}
const vrView = c => ({ o: c.position.clone(), vp: new T3.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse) });
function vrPop(x, y, a, b, c) {
  const s = popS || vrView(cam0), d = V(x / W * 2 - 1, 1 - y / H * 2, .5).applyMatrix4(s.vp.clone().invert()).sub(s.o).normalize(); d.y = Math.max(d.y, .02); const soft = c === 'soft';
  say([a, b], { p: s.o.clone().addScaledVector(d, 15), k: soft ? .0044 : .0058, life: 1.15, rise: .9, col: c === 'bad' ? '#ff8d78' : c === 'gold' ? '#ffd766' : '#fff' });
}
// dónde ha dado cada perdigón, dibujado a la distancia del ave
const MARK = { ...board(256, 256), l: 0 }; MARK.m.renderOrder = 11;
function vrMark(x, y, kind, dots, Rp) {
  const g = MARK.g, k = 116 / Rp; g.clearRect(0, 0, 256, 256); for (const [dx, dy, z] of dots) { g.fillStyle = z === 'head' ? '#ffd766' : z === 'body' ? '#ff5a3c' : z ? '#fff' : 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(128 + dx * k, 128 + dy * k, z ? 6 : 3, 0, 7); g.fill(); }
  if (kind) { g.strokeStyle = kind === 'kill' ? '#ff3d22' : '#fff'; g.lineWidth = 9; g.lineCap = 'round'; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.beginPath(); g.moveTo(128 + a * 34, 128 + b * 34); g.lineTo(128 + a * 62, 128 + b * 62); g.stroke(); } }
  MARK.t.needsUpdate = true; const s = popS, d = V(x / W * 2 - 1, 1 - y / H * 2, .5).applyMatrix4(s.vp.clone().invert()).sub(s.o).normalize(); MARK.m.position.copy(s.o).addScaledVector(d, markD); MARK.m.scale.setScalar(256 / k * 2 * markD * Math.tan(22 * Math.PI / 180) / VH); MARK.l = .55; MARK.m.visible = true;
}

/* Mira: aro del tamaño real de la nube de perdigones, cartuchos y recarga activa */
const RU = { uP: { value: -1 }, uOne: { value: 0 }, uN: { value: 2 }, uC: { value: 2 }, uF: { value: 0 } };
const ring = plane(1, 1, new T3.ShaderMaterial({
  uniforms: RU, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=(uv-.5)*4.8;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `precision highp float;varying vec2 q;uniform float uP,uOne,uN,uC,uF;void main(){float r=length(q),e=fwidth(q.x)*1.2,a=fract(atan(q.x,q.y)/6.2831853+1.);vec4 c=vec4(0.);
  #define P(col,k) {float _k=k;c=mix(c,vec4(col,1.),_k);}
  float o=smoothstep(.13+e,.13,abs(r-1.));c=vec4(0.,0.,0.,o*.4);vec3 t=mix(vec3(1.),vec3(1.,.75,.2),uF);P(t,smoothstep(.055+e,.055,abs(r-1.)))P(vec3(1.),smoothstep(.15+e,.15,r))P(vec3(.84,.1,.05),smoothstep(.10+e,.10,r))
  if(uP>=0.){float b=smoothstep(.09+e,.09,abs(r-1.42));if(uOne<.5){vec3 z=a>.4&&a<.7?vec3(1.,.72,.2):vec3(.75);P(z,b*(a>.4&&a<.7?1.:.45))}P(vec3(1.),smoothstep(.06+e,.06,abs(r-1.21))*step(a,uP))}
  for(int i=0;i<7;i++){float f=float(i);if(f>=uC)break;vec2 d=abs(q-vec2((f-(uC-1.)*.5)*.36,-1.98))-vec2(.11,.23);float k=smoothstep(e,0.,max(d.x,d.y));if(f<uN)P(vec3(.95,.26,.13),k) else P(vec3(.05),k*.5)}
  if(c.a<.01)discard;gl_FragColor=c;}`
})); ring.renderOrder = 10; ring.visible = false; ring.frustumCulled = false; scene.add(ring);

/* Marcador, a los pies del paisaje */
const hudB = board(1200, 330), hudM = hudB.m; hudM.position.set(0, .93, -2.5); hudM.rotation.x = -.30; hudM.scale.set(1.8, 1.8 * 330 / 1200, 1); hudM.material.depthTest = true; hudM.renderOrder = 9; let hudK = '';
function drawHud() {
  const B = birds.find(b => b.q.boss && b.st === 'fly'), tm = G.mode === 'time', sec = Math.max(0, Math.ceil(G.clock)), best = Math.max(top1(), 0), fxs = $('streak').textContent, bh = B ? Math.max(0, Math.round(B.hp / B.hpM * 60)) : -1;
  const key = [G.score, G.mode, G.n, sec, G.down, G.lost, G.loaded, G.reserve, G.calls, G.tw, fxs, bh, cap(), best].join(); if (key === hudK) return; hudK = key;
  const g = hudB.g, tx = (t, x, y, z, w = 700, al = 'left', col = '#fff') => { g.font = `${w} ${z}px ${FONT}`; g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); }; g.clearRect(0, 0, 1200, 330); g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(14,19,21,.66)'; g.beginPath(); g.roundRect(0, 0, 1200, 330, 26); g.fill();
  tx(fmt(G.score), 36, 92, 88, 800); tx(best ? (G.score > best ? 'Nuevo récord' : 'Récord ' + fmt(best)) : '', 38, 134, 34, 500, 'left', G.score > best ? '#ffd766' : '#d8dcdc');
  tx(tm ? sec + ' s' : G.mode === 'day' ? MODE.day : 'Jornada ' + G.n, 1164, 78, 62, 800, 'right', tm && sec <= 10 ? '#ffd766' : '#fff'); tx(G.tw ? TW[G.tw][0] : day.n, 1164, 124, 34, 500, 'right', '#d8dcdc');
  const x0 = 38, w = 1124, y = 166, bar = (f, col) => { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(x0, y, w, 16, 8); g.fill(); if (f > 0) { g.fillStyle = col; g.beginPath(); g.roundRect(x0, y, Math.max(16, w * Math.min(f, 1)), 16, 8); g.fill(); } };
  if (B) { bar(bh / 60, '#d5371f'); tx('El Barón', 600, 146, 40, 800, 'center', '#ff8d78'); } else { bar(tm ? G.clock / 60 : (G.mode === 'day' ? G.down + G.lost : G.down) / cfg.birds, G.mode === 'cla' && G.down >= cfg.quota ? '#e2b553' : '#fff'); if (cfg.quota) { g.fillStyle = '#ff5136'; g.fillRect(x0 + w * cfg.quota / cfg.birds - 3, y - 9, 7, 34); } if (fxs) tx(fxs, 600, 128, 36, 700, 'center', '#ffd766'); }
  tx(tm ? `Abatidos ${G.down}` : `Abatidos ${G.down}${cfg.quota ? ` de ${cfg.quota} necesarios` : ''}. Quedan ${Math.max(0, cfg.birds - G.down - G.lost)}`, 38, 226, 36, 600);
  for (let i = 0; i < cap(); i++) { const on = i < G.loaded; g.globalAlpha = on ? 1 : .25; g.fillStyle = '#e84a30'; g.beginPath(); g.roundRect(38 + i * 36, 248, 26, 60, 5); g.fill(); g.fillStyle = '#e8c566'; g.fillRect(37 + i * 36, 290, 28, 18); } g.globalAlpha = 1;
  if (!tm) tx(`${G.reserve} en reserva`, 38 + cap() * 36 + 16, 294, 40, 700); tx(`Reclamos: ${G.calls}`, 1164, 294, 40, 700, 'right', G.calls ? '#ffd766' : '#8d9494');
  hudB.t.needsUpdate = true;
}

/* Menús: se copia a un lienzo lo que el navegador ya ha maquetado, así valen los mismos menús que en la pantalla */
let pan = null; const panel = new T3.Group(); panel.position.set(0, 1.62, -2.3); panel.visible = false; scene.add(panel);
const panM = plane(1, 1, new T3.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })), glow = plane(1, 1, new T3.MeshBasicMaterial({ color: 0xffd766, transparent: true, opacity: .3, depthTest: false, depthWrite: false, toneMapped: false, fog: false })), dot = new T3.Mesh(new T3.CircleGeometry(.011, 20), new T3.MeshBasicMaterial({ color: 0xd5371f, depthTest: false, toneMapped: false, fog: false, transparent: true }));
panM.renderOrder = 20; glow.renderOrder = 21; dot.renderOrder = 24; panel.add(panM, glow, dot);
const wand = ctl.map(c => { const g = new T3.Group(), b = new T3.Mesh(new T3.CapsuleGeometry(.017, .1, 6, 14).rotateX(Math.PI / 2), new T3.MeshStandardMaterial({ color: 0x23282c, roughness: .5 })), l = plane(.009, 1, new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, depthTest: false, toneMapped: false, fog: false, side: T3.DoubleSide })); b.position.z = .05; l.rotation.x = -Math.PI / 2; l.renderOrder = 23; g.add(b, l); g.l = l; c.add(g); return g; });
new MutationObserver(() => dirty = true).observe($('game'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'disabled', 'aria-pressed'] });
const openPane = () => !$('box').hidden ? $('box') : !$('menu').hidden ? $('menu') : null;
function paint(root) {
  const K = 1.5, B = root.getBoundingClientRect(), w = Math.round(B.width * K), h = Math.min(4096, Math.round(B.height * K)); hits = [];
  if (!pan || pan.c.width !== w || pan.c.height !== h) { pan?.t.dispose(); const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; pan = { c, t }; panM.material.map = t; panM.material.needsUpdate = true; }
  const g = pan.c.getContext('2d'); g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, w, h); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const vis = c => c && c !== 'transparent' && !/, 0\)$/.test(c), rg = document.createRange();
  const walk = (e, op) => {
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return; const b = e.getBoundingClientRect(), x = b.left - B.left, y = b.top - B.top; op *= +s.opacity; g.globalAlpha = op;
    if (b.width && b.height) {
      const bt = parseFloat(s.borderTopWidth) || 0, bb = parseFloat(s.borderBottomWidth) || 0, bl = parseFloat(s.borderLeftWidth) || 0, rd = Math.min(parseFloat(s.borderTopLeftRadius) || 0, b.height / 2);
      if (vis(s.backgroundColor)) { g.fillStyle = s.backgroundColor; g.beginPath(); g.roundRect(x, y, b.width, b.height, rd); g.fill(); }
      if (bl && bt) { g.strokeStyle = s.borderTopColor; g.lineWidth = bt; g.beginPath(); g.roundRect(x + bt / 2, y + bt / 2, b.width - bt, b.height - bt, rd); g.stroke(); } else { if (bt) { g.fillStyle = s.borderTopColor; g.fillRect(x, y, b.width, bt); } if (bb) { g.fillStyle = s.borderBottomColor; g.fillRect(x, y + b.height - bb, b.width, bb); } }
      if (e.tagName === 'IMG' && e.complete && e.naturalWidth) g.drawImage(e, x, y, b.width, b.height);
      if (e.tagName === 'BUTTON' && !e.disabled) hits.push({ e, x, y, w: b.width, h: b.height });
    }
    for (const n of e.childNodes) if (n.nodeType === 1) walk(n, op); else if (n.nodeType === 3 && n.data.trim()) {
      g.globalAlpha = op; g.fillStyle = s.color; g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; if ('letterSpacing' in g) g.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
      const m = g.measureText('H'), as = m.fontBoundingBoxAscent, ds = m.fontBoundingBoxDescent; let line = null; const flush = () => { if (line) g.fillText(line.t, line.x, line.y); };
      for (const q of n.data.matchAll(/\S+/g)) { rg.setStart(n, q.index); rg.setEnd(n, q.index + q[0].length); const r = rg.getClientRects()[0]; if (!r) continue; const yy = r.top - B.top + as * r.height / (as + ds); if (line && Math.abs(line.y - yy) < 3) line.t += ' ' + q[0]; else { flush(); line = { t: q[0], x: r.left - B.left, y: yy }; } } flush();
    }
  };
  walk(root, 1); pan.t.needsUpdate = true; const k = Math.min(1.9 / B.width, 1.95 / B.height); pan.k = k; pan.w = B.width; pan.h = B.height; panM.scale.set(B.width * k, B.height * k, 1);
}

const pv = V(0, 0, 0), pd = V(0, 0, 0), im = new T3.Matrix4(), hq = new T3.Quaternion(), e3 = new T3.Euler();
function vrFrame(frame, raw) {
  const ps = frame?.getViewerPose(R.xr.getReferenceSpace());
  if (ps) {
    const p = ps.transform.position, o = ps.transform.orientation; pv.set(p.x, p.y, p.z); hq.set(o.x, o.y, o.z, o.w);
    if (center) { center = false; pd.set(0, 0, -1).applyQuaternion(hq); const yaw = Math.atan2(-pd.x, -pd.z); rig.rotation.set(0, -yaw, 0); rig.position.set(0, EYE, 0).sub(pv.clone().applyQuaternion(rig.quaternion)); }
    rig.updateMatrixWorld(true); head.copy(pv).applyMatrix4(rig.matrixWorld); headQ.copy(rig.quaternion).multiply(hq); U.uCam.value.copy(head);
  }
  const C = ctl[gunHand]; C.updateWorldMatrix(true, false); C.matrixWorld.decompose(hand.position, hand.quaternion, pv); hand.updateMatrixWorld(true);
  aimCam.position.set(0, .035, -.1).applyMatrix4(hand.matrixWorld); aimCam.quaternion.copy(hand.quaternion); aimCam.updateMatrixWorld(true); aimW.set(0, 0, -1).applyQuaternion(hand.quaternion);
  // botones: agarre o A/X recarga, B/Y reclamo, pulsar la palanca pausa
  ctl.forEach((c, i) => { const b = c.src?.gamepad?.buttons; if (!b) return; for (const k of [1, 3, 4, 5]) { const on = !!b[k]?.pressed; if (on && !c.was[k]) { if (k === 3) { if (G.paused) $('rs')?.click(); else pause(); } else if (k === 5) callBirds(); else reload(); } c.was[k] = on; } });
  const root = openPane(); panel.visible = !!root; hover = null; glow.visible = dot.visible = false;
  if (root) {
    gun.visible = false; if (dirty) { dirty = false; paint(root); }
    panel.updateMatrixWorld(true); im.copy(panel.matrixWorld).invert(); C.getWorldPosition(pv); pv.applyMatrix4(im); pd.copy(aimW).transformDirection(im); const t = pd.z < 0 ? -pv.z / pd.z : -1; let len = 3;
    if (t > 0) { const x = pv.x + pd.x * t, y = pv.y + pd.y * t, px = x / pan.k + pan.w / 2, py = pan.h / 2 - y / pan.k; if (px > -20 && py > -20 && px < pan.w + 20 && py < pan.h + 20) { len = t; dot.visible = true; dot.position.set(x, y, .002); hover = hits.find(b => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null; } }
    if (hover) { glow.visible = true; glow.scale.set(hover.w * pan.k, hover.h * pan.k, 1); glow.position.set((hover.x + hover.w / 2 - pan.w / 2) * pan.k, (pan.h / 2 - hover.y - hover.h / 2) * pan.k, .001); }
    if (hover?.e !== vrFrame.h) { vrFrame.h = hover?.e; if (hover) { buzz(.15, 12); snd('over'); } }
    wand[gunHand].l.scale.y = len; wand[gunHand].l.position.z = -len / 2;
  }
  wand.forEach((w, i) => { w.visible = !!root && !!ctl[i].src; w.l.visible = i === gunHand; });
  const q = trig; trig = []; for (const i of q) {
    if (i !== gunHand) { gunHand = i; continue; } // la escopeta pasa a la mano que aprieta
    if (root) { if (hover && !hover.e.closest('.lock')) { snd('ok'); hover.e.click(); break; } } else { mx = W / 2; my = H / 2; fire(mx, my); }
  }
  if (G.st === 'play' && !G.paused && !root) { const f = fogXY(aimW); wipe(f.x, f.y); }
}
function vrAfter(raw) {
  const on = G.st === 'play' && !G.paused; ring.visible = on;
  if (on) {
    let bd = 26, ba = .1; for (const b of birds) if (b.st === 'fly' || b.st === 'spin') { pv.copy(b.p).sub(aimCam.position); const d = pv.length(), a = pv.angleTo(aimW); if (a < ba) { ba = a; bd = clamp(d, 10, 60); } }
    ringD = lerp(ringD, bd, 1 - Math.exp(-raw * 9)); ring.position.copy(aimCam.position).addScaledVector(aimW, ringD); ring.quaternion.copy(headQ); ring.scale.setScalar(4.8 * pat() * 2 * ringD * Math.tan(22 * Math.PI / 180) / VH);
    RU.uP.value = G.rel ? 1 - G.rel / G.relM : -1; RU.uOne.value = gs().one ? 1 : 0; RU.uN.value = G.loaded; RU.uC.value = cap(); RU.uF.value = G.fren > 0 ? 1 : 0;
  }
  hudM.visible = on && !!cfg; if (hudM.visible) drawHud();
  for (const s of SAY) if (s.l > 0) { s.l -= raw; const q = 1 - s.l / s.L; s.m.position.y += s.rise * raw; s.m.material.opacity = Math.min(1, q * 9, (1 - q) * 4); s.m.quaternion.copy(headQ); e3.setFromQuaternion(headQ, 'YXZ'); e3.z = 0; s.m.quaternion.setFromEuler(e3); s.m.scale.set(1024 * s.k, 256 * s.k, 1); if (s.l <= 0) s.m.visible = false; }
  if (MARK.l > 0) { MARK.l -= raw; MARK.m.quaternion.copy(headQ); MARK.m.material.opacity = clamp(MARK.l * 4, 0, 1); if (MARK.l <= 0) MARK.m.visible = false; }
  // si las gafas no llegan a su ritmo, se aclara el carrizo
  if (raw > 0 && raw < .15 && on) { FT.push(raw); if (FT.length >= 90) { const m = FT.sort((a, b) => a - b)[60]; FT.length = 0; if (m > 1.3 / (xs?.frameRate || 72) && lvl < 3) setLvl(lvl + 1); } }
}
function setLvl(n) { lvl = n; const k = vr ? [1, .7, .5, .35][n] : 1; for (const r of REEDS) r.g.instanceCount = Math.ceil(r.n * k); refl.visible = vr && n < 2; }

function vrMode(on) {
  vr = on; document.body.classList.toggle('vr', on); dome.material = on ? skyV : skyMat; water.material = on ? waterV : waterMat; water.renderOrder = on ? -5 : 0; water.position.z = on ? 0 : -430; water.scale.y = on ? 1600 / 900 : 1; deck.visible = on; for (const r of REEDS) if (r.back) r.m.visible = on; setLvl(0); FT.length = 0;
  const to = on ? hand : cam; to.add(gun, muzzle, flash); smokes.forEach(s => (on ? scene : cam).add(s.s)); fogM.visible = fogV.visible = ring.visible = hudM.visible = panel.visible = MARK.m.visible = false; SAY.forEach(s => { s.l = 0; s.m.visible = false; }); wand.forEach(w => w.visible = false); hudK = ''; trig = []; dirty = true;
  if (on) {
    setPC(true); W = VW; H = VH; mx = W / 2; my = H / 2; GP.set(0, .018, -.12); aimD.set(0, 0, -1); aimQ.identity(); cam0.fov = 52; cam0.aspect = 2; cam0.position.set(0, EYE, 0); cam0.rotation.set(.115, 0, 0); cam0.updateProjectionMatrix(); cam0.updateMatrixWorld(); aimCam.updateProjectionMatrix(); center = true;
  } else { rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); U.uCam.value.set(0, EYE, 0); ctl.forEach(c => c.visible = false); resize(); }
}
async function enterVR() {
  if (xs || enterVR.busy) return; enterVR.busy = true; initAudio();
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); xs = s;
    s.addEventListener('end', () => setTimeout(() => { xs = null; vrMode(false); G.paused = false; clearBirds(); shots = []; noMist(); menu(); })); // después de que three.js suelte la pantalla
    s.addEventListener('visibilitychange', () => { if (s.visibilityState !== 'visible') pause(); });
    R.xr.enabled = true; R.xr.setReferenceSpaceType('local'); R.xr.setFoveation(1); vrMode(true); await R.xr.setSession(s); R.xr.getReferenceSpace()?.addEventListener?.('reset', () => center = true); try { if (s.supportedFrameRates?.includes?.(72)) await s.updateTargetFrameRate(72); } catch (e) { }
    G.saved = null; menu();
  } catch (e) { if (xs) try { await xs.end(); } catch (x) { } if (vr) vrMode(false); $('nvr').hidden = false; $('nvr').textContent = 'No se ha podido entrar en realidad virtual: ' + (e.message || e.name); }
  enterVR.busy = false;
}
async function vrOffer() {
  let ok = false; try { ok = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { }
  $('bvr').hidden = !ok; $('nvr').hidden = ok; if (ok) { pics(); $('play').className = 'alt'; document.fonts?.load && [500, 600, 700, 800].forEach(w => document.fonts.load(`${w} 30px "Saira Condensed"`)); } else $('nvr').textContent = 'Para jugar en realidad virtual, abre esta página en el navegador de las gafas.';
}
$('bvr').onclick = enterVR;
function howVR(tab) {
  const x = tab === 'x', T = `<div class="tabs two"><button data-t="" aria-pressed="${!x}">Básico</button><button data-t="x" aria-pressed="${x}">Trucos y trampas</button></div>`;
  show('box', `<h2>Cómo se juega</h2>${T}<ul class="how">${x ? '<li><b>Reclamo</b> (B o Y): atrae a las aves. Ganas otro cada 5 aciertos seguidos.</li><li><b>Frenesí</b>: con 8 aciertos seguidos disparas 6 segundos sin recargar.</li><li><b>Barril</b>: explota y se lleva todo lo que haya cerca, flamencos incluidos.</li><li><b>Olla</b>: para los tiros a la cabeza. Apunta al cuerpo.</li><li><b>Gaviota</b>: si te sobrevuela trae niebla. Ábrela barriendo con la escopeta.</li><li><b>Urraca</b>: si escapa te roba 3 cartuchos. Si la abates, ganas 3.</li><li><b>El Barón</b>: aparece cada cuatro jornadas y aguanta muchos tiros.</li>' : '<li><b>Gatillo</b>: dispara. Si el pato va rápido, apunta un poco por delante.</li><li><b>Agarre</b>, <b>A</b> o <b>X</b>: recarga. Púlsalo otra vez cuando el aro llegue a la zona dorada y termina al instante.</li><li><b>B</b> o <b>Y</b>: reclamo. <b>Pulsar la palanca</b>: pausa.</li><li>Para cambiar la escopeta de mano, aprieta el gatillo del otro mando.</li><li>Llega al <b>mínimo de la jornada</b>, la marca roja del marcador.</li><li>Cabeza y cuerpo abaten. En el ala, el ave sigue volando más lenta: remátala.</li><li>El <b>halo dorado</b> da premio. El <b>flamenco</b> está protegido: resta 500 puntos.</li>'}</ul>${optHtml()}<button class="go" id="bk">Volver</button>`);
  $('bk').onclick = menu; document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => how(b.dataset.t)); optBind(() => how(tab));
}

/* ---------- Loop ---------- */
function resize() {
  if (vr) return;
  W = $('game').clientWidth || innerWidth; H = $('game').clientHeight || innerHeight; const a = W / H; R.setPixelRatio(dpr); R.setSize(W, H, false);
  const f = a < 1 ? 62 : a < 1.5 ? 52 : 44; PITCH = a < 1 ? .185 : .115;
  for (const c of [cam, cam0]) { c.aspect = a; c.fov = f; c.position.set(0, EYE, 0); c.rotation.set(PITCH, 0, 0); c.scale.set(1, 1, 1); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  GP.set(a < 1 ? .042 : .10, a < 1 ? -.185 : -.135, a < 1 ? -.40 : -.36);
  $('game').style.setProperty('--r', pat().toFixed(1) + 'px');
  const w = R.domElement.width, h = R.domElement.height; U.uRes.value.set(w, h); rt.setSize(w >> 1, h >> 1);
}
new ResizeObserver(resize).observe($('game'));
const cc = new T3.Color();
function mirror() {
  // el mundo del revés, visto con la misma cámara, es justo el reflejo
  const fv = fogM.visible; fogM.visible = false; water.visible = dome.visible = gun.visible = false; const gv = G.st !== 'menu', sm = smokes.map(s => s.s.visible); smokes.forEach(s => s.s.visible = false); const mz = muzzle.visible; muzzle.visible = false;
  world.scale.y = -1; sun.position.y *= -1; const g = hemi.color.clone(); hemi.color.copy(hemi.groundColor); hemi.groundColor.copy(g);
  R.getClearColor(cc); R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.setRenderTarget(null);
  world.scale.y = 1; sun.position.y *= -1; hemi.groundColor.copy(hemi.color); hemi.color.copy(g);
  water.visible = dome.visible = true; gun.visible = gv; smokes.forEach((s, i) => s.s.visible = sm[i]); muzzle.visible = mz; fogM.visible = fv;
}
let live = false, last = 0, T = 0, chT = 3; const Z0 = new T3.Matrix4().makeScale(0, 0, 0);
function update(dt, rd = dt) {
  T += dt; U.uT.value = T; for (const r of U.uRip.value) r.z += dt;
  if (G.st === 'play') stepPlay(dt, rd);
  if (G.st === 'menu') { G.next -= dt; if (G.next <= 0) { G.next = rnd(1.2, 2.6); if (birds.filter(b => b.st === 'fly').length < 5) { const c = plan(1); c.T = 7.5; c.wig = 2; launch(pick(['azulon', 'hembra', 'colorado', 'azulon', 'cerceta']), c); } } }
  weather(rd); for (const b of birds) stepBird(b, dt);
  stepBlast(dt); for (const b of birds) if (b.bomb && b.st !== 'off' && b.fuse) { b.fuse.scale.setScalar(rnd(.08, .2)); b.fuse.material.rotation = rnd(6); }
  if ((chT -= dt) < 0) { chT = rnd(2, 7); if (!day.st && !ambV.viento) snd('chirp'); }
  for (let i = 0; i < FN; i++) { const f = FE[i]; if (f.l > 0) { f.l -= dt; const dr = 1 - Math.min(1, 2.6 * dt); f.v.multiplyScalar(dr); f.v.y -= 1.7 * dt; f.v.x += U.uWind.value * dt * 1.2; f.p.addScaledVector(f.v, dt); for (let k = 0; k < 3; k++) f.r[k] += f.w[k] * dt; dm.position.copy(f.p); if (dm.position.y < .02) dm.position.y = .02; dm.rotation.set(...f.r); dm.scale.setScalar(Math.max(.0001, f.s * Math.min(1, f.l * 2))); dm.updateMatrix(); featherI.setMatrixAt(i, dm.matrix); } else featherI.setMatrixAt(i, Z0); } featherI.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < DN; i++) { const f = DR[i]; if (f.l > 0) { f.l -= dt; f.v.y -= 13 * dt; f.p.addScaledVector(f.v, dt); if (f.p.y < 0) f.l = 0; dm.position.copy(f.p); dm.rotation.set(0, 0, 0); dm.scale.set(f.s, f.s * (1 + Math.abs(f.v.y) * .18), f.s); dm.updateMatrix(); dropI.setMatrixAt(i, dm.matrix); } else dropI.setMatrixAt(i, Z0); } dropI.instanceMatrix.needsUpdate = true;
  for (const k of smokes) if (k.l > 0) { k.l -= dt; const q = 1 - k.l / k.L; k.s.position.addScaledVector(k.v, dt * (1 - q)); k.s.scale.setScalar(.06 + q * .34); k.s.material.opacity = .34 * (1 - q) ** 1.5; if (k.l <= 0) k.s.visible = false; }
  if (muzzle.visible && (muzzle.l -= dt) <= 0) muzzle.visible = false; flash.intensity *= Math.exp(-dt * 32); U.uFlash.value *= Math.exp(-dt * 28);
  // escopeta
  kickV += (-kick * 260 - kickV * 22) * rd; kick += kickV * rd; gunQ(); aimQ.slerp(aimT, 1 - Math.exp(-rd * 26)); gun.quaternion.copy(aimQ); gun.visible = G.st !== 'menu';
  const rp = G.rel ? 1 - G.rel / G.relM : 1; brk = lerp(brk, G.rel ? sst(0, .2, rp) * (1 - sst(.74, .9, rp)) : 0, 1 - Math.exp(-rd * 30)); const op = brk; const rp1 = gs().one; pumpT = Math.max(0, pumpT - rd); SK.pump.position.z = rp1 ? .075 * Math.sin(Math.PI * clamp((.24 - pumpT) / .2, 0, 1)) * (pumpT > 0 ? 1 : 0) : 0; brl.rotation.x = rp1 ? 0 : (gs().pel ? -.30 : -.52) * op; gun.rotateX(kick * .42 + op * .16); gun.rotateZ(op * -.22);
  const sw = calm || vr ? 0 : 1; gun.position.copy(GP).add(V(Math.sin(T * .9) * .0022 * sw, Math.sin(T * 1.5) * .0022 * sw - op * .012, kick * .16)); if (vr) gun.visible = G.st === 'play' && !G.paused;
  for (let i = 0; i < 2; i++) { const s = shellsM[i]; if (s.l > 0) { if (s.wait > 0) { if ((s.wait -= dt) <= 0) { s.s.visible = true; s.s.position.set(0, .01 - i * .026, .0); s.v.set(rnd(.1, .3), rnd(.55, .8), rnd(.25, .4)); s.s.rotation.set(0, 0, 0); } } else { s.l -= dt; s.v.y -= 3.6 * dt; s.s.position.addScaledVector(s.v, dt); s.s.rotation.x += dt * 9; s.s.rotation.y += dt * 4; if (s.l <= 0) s.s.visible = false; } } }
  if (vr) return; // la cámara la lleva la cabeza
  const tx = clamp(aimD.x, -.4, .4) * -.05 * sw; cam.rotation.set(PITCH + (Math.sin(T * .7) * .002 + kick * .035) * sw, lerp(cam.rotation.y, tx, 1 - Math.exp(-dt * 5)) + Math.sin(T * .43) * .0001 * sw, 0); punch *= Math.exp(-rd * 9); const fv = cam0.fov * (1 - .022 * punch); if (Math.abs(fv - cam.fov) > .002) { cam.fov = fv; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
}
function draw() { if (vr) { R.render(scene, cam); return; } mirror(); R.render(scene, cam); }
// resolución adaptable: baja en cuanto hace falta y solo sube fuera de la acción
const FT = []; let good = 0, ceil = dprMax;
function govern(raw) {
  if (T < 2.5 || document.hidden || raw > .15) return; FT.push(raw); if (FT.length < 50) return; const m = FT.sort((a, b) => a - b)[25]; FT.length = 0;
  const lo = pc ? .7 : 1; if (m > .0205 && dpr > lo) { ceil = dpr * .97; dpr = Math.max(lo, dpr * .86); good = 0; resize(); } else if (m < .0175) { if (++good >= 3 && G.st !== 'play' && dpr * 1.12 <= ceil) { dpr *= 1.12; good = 0; resize(); } } else good = 0;
}
function loop(t, frame) {
  const raw = clamp((t - last) / 1000, 0, .2); last = t; const dt = Math.min(raw, .04), pl = G.st === 'play' && !G.paused; if (pl !== live) { live = pl; $('game').style.setProperty('--r', pat().toFixed(1) + 'px'); document.body.classList.toggle('live', pl); if (pl && pc && mx > 0) aim(mx, my); }
  if (vr) vrFrame(frame, raw);
  if (!G.paused) { let k = 1; if (G.frz > 0) { G.frz -= raw; k = .05; } else if (G.st === 'play' && (G.slow > 0 || G.fin > 0)) k = .42; update(dt * k, dt); } if (vr) vrAfter(raw); else govern(raw); oir(raw); draw(); /* en este orden: cambiar la resolución borra el lienzo */
}
// primer dibujado de todo detrás de la pantalla de carga, para que no haya tirones al salir la primera ave
function warm() {
  const l = Object.keys(SPEC).map((id, i) => { const b = getBird(id); b.p.set(i - 2, 3, -14); gift(b, 'x'); gear(b, 'pot', 1); gear(b, 'bomb', 1); return b; }); blast(V(0, 4, -16)); const m = [muzzle, ...smokes.map(s => s.s), ...shellsM.map(s => s.s)]; m.forEach(o => o.visible = true); G.st = 'play'; gun.visible = true;
  for (const q in SK) SK[q][0].visible = SK[q][1].visible = true; fogM.visible = true; R.compile(scene, cam); draw(); fogM.visible = false; dress(G.gun = DB.gun); G.st = 'menu'; m.forEach(o => o.visible = false); EXS.forEach(e => { e.l = 0; e.o.visible = false; }); l.forEach(b => { gift(b, null); gear(b, 'pot', 0); gear(b, 'bomb', 0); b.st = 'off'; b.g.visible = false; });
}
resize();
const boot = d => { if (d && d.n > 1) G.saved = { n: d.n, score: d.score, shots: d.shots, hits: d.hits, on: d.on ?? d.hits, pk: d.pk || {}, maxS: d.maxS, far: d.far, gun: GUNS[d.gun] ? d.gun : DB.gun }; menu(); warm(); $('load').remove(); last = performance.now(); R.setAnimationLoop(loop); vrOffer(); };
const hot = window.claude?.hot; hot?.snapshot?.(() => G.mode === 'cla' && (G.st === 'play' || G.st === 'end') ? { n: G.st === 'end' ? G.n + 1 : G.n, score: G.st === 'end' ? G.score : G.rs, shots: G.shots, hits: G.hits, on: G.on, pk: G.pk, maxS: G.maxS, far: G.far, gun: G.gun } : {});
if (hot?.ready) hot.ready(boot); else boot(hot?.data || {});
if (location.hostname === 'localhost') window.marjal = { au: () => ({ AC, OUT, BUS, buf, vivas, avesV, ambV, crudo, musB, mus: () => ({ suena, platos: Object.fromEntries(Object.entries(platos).map(([k, p]) => [k, [+p.g.gain.value.toFixed(2), ...p.c.map(c => +c.g.gain.value.toFixed(2))]])) }), snd, toca, oido, day, SITIO, S, Z }), vrs: () => ({ vr, gunHand, center, W, H, lvl }), rig, hand, aimCam, R, panel, hits: () => hits, hudM, ring, G2: () => FT, setLvl, U, water, refl, fogV, cam0, reeds: REEDS, ac: () => [AC?.state, navigator.audioSession?.type, hush ? !hush.paused : null, IOS], out: () => OUT, GUNS, JOBS, jobs, job, purse, shop, errands, pay, dress, absorb, fixDB, menu, gear, explode, mist, fog, fogM, wipe, clearAt, callBirds, frenzy, TW, PK, zones, zoneAt, pat, resolve, reload, DB: () => DB, gift, startRun, mult, G, birds, fire, round, screen, update, draw, setDay, finish, launch, plan, scene, cam };
})();
