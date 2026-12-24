# Monta out/assets/sonidos.bin con grabaciones de dominio público (CC0). Uso: python3 -I banco.py CARPETA_ARMAS CARPETA_SFX CARPETA_TERROR SALIDA
# Formato: uint32 (largo del índice) + índice JSON {nombre:[inicio,bytes]} + archivos Ogg Opus seguidos.
import sys,os,json,struct,subprocess,tempfile,numpy as np
from scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly
from fractions import Fraction
ARM,SFX,TER,OUT=sys.argv[1:5];SR=48000;rng=np.random.default_rng(7)
LAV=SFX+'/lavender-cc0-sounds/';RB1=LAV+'80-CC0-creature-SFX/';RB2=LAV+'80-CC0-creature-sfx-2/';KI=LAV+'kenney_impactsounds/Audio/';WF=LAV+'warfork-cc0/sounds/';ZP=TER+'/zombies_artisticdude/zombies/zombie-';PER=SFX+'/stargate-sample-pack/karoryfer/percussion/';CH=LAV+'bb - Novice Cello (Nov 2021)/';ML=LAV+'Micro Pack - CaptSubtle - Melon/'
cache={}
def ld(f,a=0,b=None,ch=None,r=1):
  k=(f,ch)
  if k not in cache:
    if not os.path.exists(f):raise SystemExit('falta '+f)
    af=['-af',f'pan=mono|c0=c{ch}'] if ch is not None else ['-ac','1']
    cache[k]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,*af,'-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(np.float64)
  x=cache[k][int(a*SR):None if b is None else int(b*SR)].copy()
  return tono(x,r)
def tono(x,r):
  if r==1:return x
  q=Fraction(r).limit_denominator(60);return resample_poly(x,q.denominator,q.numerator)
def eq(x,t,f,o=2):return sosfilt(butter(o,f,t,fs=SR,output='sos'),x)
def shelf(x,f,db):return x+eq(x,'low' if f<0 else 'high',abs(f),1)*(10**(db/20)-1)
def fade(x,i=.002,o=.05):
  x=x.copy();n=min(len(x),int(i*SR));m=min(len(x),int(o*SR))
  if n:x[:n]*=np.linspace(0,1,n)
  if m:x[-m:]*=np.linspace(1,0,m)**2
  return x
def cae(x,t60,t0=0):t=np.maximum(0,np.arange(len(x))/SR-t0);return x*10**(-3*t/t60)
def mix(*l):
  n=max(int(t*SR)+len(x) for x,g,t in l);o=np.zeros(n)
  for x,g,t in l:i=int(t*SR);o[i:i+len(x)]+=x*g
  return o
def rms(x,w=.05):n=int(w*SR);c=np.concatenate([[0],np.cumsum(x*x)]);return np.sqrt((c[n:]-c[:-n]).max()/n) if len(x)>n else np.sqrt((x*x).sum()/n)
def U(x):return x/max(rms(x),1e-6)                      # capa a volumen unidad
def fuerte(x):                                           # volumen percibido: quita graves y realza 2-5 kHz
  return rms(shelf(eq(x,'high',90,1),2500,4),.08)
def sat(x,k):return np.tanh(x*k)/np.tanh(k)
def quita(x,db=-46):                                     # recorta silencios
  h=240;e=np.sqrt(np.convolve(x*x,np.ones(h)/h,'same'));w=np.where(e>e.max()*10**(db/20))[0];return x[max(0,w[0]-60):w[-1]+240]
B={}
def pon(n,x,o=.05,i=.001,obj=-15,stereo=False,k=48):
  if stereo:g=10**(obj/20)/max(fuerte(x[0]),fuerte(x[1]));y=np.stack(x)*g
  else:
    if i<=.001:                                          # golpes: sin graves inútiles y sin silencio inicial
      x=eq(x,'high',28);e=np.abs(x);a=int(np.argmax(e>e.max()*.06));x=x[max(0,a-48):]
    y=fade(x,i,o);y=y*(10**(obj/20)/fuerte(y));p=np.abs(y).max()
    if p>.93:y=np.where(np.abs(y)>.6,np.sign(y)*(.6+.33*np.tanh((np.abs(y)-.6)/.33)),y)
  B[n]=(np.clip(y,-.97,.97),k)
def bucle(x,c=1.5):                                      # une el final con el principio
  n=int(c*SR);w=np.sqrt(np.linspace(0,1,n));y=x[:-n].copy();y[:n]=x[:n]*w+x[-n:]*w[::-1];return y
def golpe(f0,f1,t,d):                                    # pegada grave
  n=int(d*SR);s=np.arange(n)/SR;f=f1+(f0-f1)*np.exp(-s/t);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-s*4.2/d)

# ---------- disparos ----------
# Tomas reales en estéreo grabadas DETRÁS del tirador (lo que oye quien dispara) y, encima, la misma ráfaga en el micrófono cercano.
# Sin golpes sintéticos ni distorsión. En el campo de tiro el talud devuelve el sonido unos 140 ms después y deja un hueco:
# parecería un segundo disparo. Se corta el hueco y el retumbar real se pega al estallido, que es lo que pasa entre fachadas.
P=ARM+'/Prepared SFX/';M=ARM+'/Master Tracks/'
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
def limita(x,t=.93,h=48):                                # ganancia común a los dos canales, sin tocar la forma de la onda
  e=np.abs(x).max(0);g=np.minimum(1,t/np.maximum(maximum_filter1d(e,2*h+1),1e-9));return np.clip(x*gaussian_filter1d(g,h/3),-t,t)
def oido(x):return max(rms(eq(eq(c,'high',260,4),'low',12000),.1) for c in x)   # lo que deja pasar un altavoz pequeño
def acerca(x,ratio,tope):                                # sube lo flojo respecto a lo fuerte
  e=np.sqrt(np.convolve((x*x).mean(0),np.ones(96)/96,'same'));k=np.exp(-1/(.03*SR));o=np.empty(len(e));v=0.
  for i,q in enumerate(e):v=q if q>v else v*k+q*(1-k);o[i]=v
  g=np.minimum((o.max()/np.maximum(o,1e-9))**(1-1/ratio),10**(tope/20));return x*gaussian_filter1d(g,40)
def inicios(f):                                          # todos los tiros de una toma
  x=np.abs(ld(f));l=[];i=0;u=x.max()*.45
  w=np.where(x>u)[0]
  for q in w:
    if not l or q-l[-1]>1.5*SR:l.append(int(q))
  return [q-int(np.argmax(x[max(0,q-200):q+1]>x[max(0,q-200):q+400].max()*.12)*-1+min(q,200)) for q in l]
def tiro(n,tomas,largo,obj,retumba=-7,t60=1.,graves=5,agudos=0,cerca=.35,r=1,corte=None):
  j=0
  for det,cer in tomas:
    ia,ib=inicios(M+det+'.wav'),inicios(M+cer+'.wav') if cer else []
    for q,i in enumerate(ia):
      L=int(largo*r*SR);x=np.stack([ld(M+det+'.wav',ch=c)[max(0,i-24):i+L] for c in(0,1)])
      if cer:
        k=ib[min(q,len(ib)-1)];z=np.stack([ld(M+cer+'.wav',ch=c)[max(0,k-24):k+L] for c in(0,1)]);m=min(x.shape[1],z.shape[1]);x=x[:,:m]/np.abs(x).max()+cerca*z[:,:m]/np.abs(z).max()
      if r!=1:x=np.stack([tono(c,r) for c in x])
      e=np.sqrt(np.convolve((x*x).mean(0),np.ones(480)/480,'same'));u=int(.1*SR/r);v=int(.3*SR/r);c=u+int(np.argmax(e[u:v]>e[u:v].max()*.7))
      es=acerca(x[:,:int(.06*SR/r)],1.7,14);es*=np.minimum(1,((es.shape[1]-np.arange(es.shape[1]))/(.035*SR/r)).clip(0));es/=rms(es.mean(0),.02)
      co=x[:,c:];w=np.sqrt(np.convolve((co*co).mean(0),np.hanning(720)/np.hanning(720).sum(),'same'));co=co/np.maximum(w,w.max()*1e-3);co/=rms(co.mean(0),.05);t=np.arange(co.shape[1])/SR;ag=np.stack([eq(c,'high',2200,1) for c in co]);co=((co-ag)+ag*10**(-3*t/t60*1.1))*np.minimum(1,t/.012)*10**(-3*t/t60);d=int(.014*SR)   # los agudos se apagan antes
      x=np.zeros((2,d+co.shape[1]));x[:,:es.shape[1]]+=es[:,:x.shape[1]];x[:,d:]+=co*10**(retumba/20);x=np.stack([shelf(shelf(eq(c,'high',45),-160,graves),3500,agudos) for c in x])
      if corte:x=np.stack([eq(c,'low',corte) for c in x])
      m=x.shape[1];t=np.arange(m)/SR;x=x*np.minimum(1,((m/SR-t)/(m/SR*.55)).clip(0))**1.5;x/=np.abs(x).max();g=1.
      for _ in range(12):
        y=limita(x*g);d=obj-20*np.log10(oido(y))
        if abs(d)<.15:break
        g*=10**(d/20)
      B[f'{n}{j}']=(y,96);print(f'{n}{j}','limita %.1f dB  oído %.1f'%(20*np.log10(g/.93),20*np.log10(oido(y))));j+=1
G='Carl Gustav M45_Swedish K/G_'
tiro('pistola',[('Walther PPQ/X_40','Walther PPQ/X_41'),('Walther PPQ/X_38','Walther PPQ/X_39')],1.1,-13,-8,1.05,graves=7)
tiro('subfusil',[(G+'32',G+'31'),(G+'26',G+'25')],.8,-13.5,-12.5,.6,graves=7)
tiro('ak',[('AK-47/C_42','AK-47/C_28')],1.2,-12,-9.5,1.1,graves=8,agudos=2)
tiro('escopeta',[('Nova/O_20','Nova/O_21'),('Charles Daly/H_20','Charles Daly/H_21')],1.7,-11,-6,1.6,graves=9)
tiro('granada',[('Charles Daly/H_18',None)],.9,-13,-10,.8,graves=9,r=.62,corte=1500)
# ---------- mecánica ----------
G='Carl Gustav M45_Swedish K/G_'
def mec(n,f,a,b,obj=-19,r=1,hp=90):pon(n,eq(ld(M+f+'.wav',a-.012,b+.09,r=r),'high',hp),.07,.002,obj)
mec('x_saca','Walther PPQ/X_5',1.35,1.42);mec('x_mete','Walther PPQ/X_4',3.0,3.15);mec('x_cierra','Walther PPQ/X_11',.75,.86);mec('x_vacio','Walther PPQ/X_18',.58,.63)
mec('g_saca',G+'9',1.2,1.26);mec('g_mete',G+'8',.5,.57);mec('g_cierra',G+'10',.22,.5);mec('g_vacio',G+'3',.7,.78)
mec('c_saca','AK-47/C_11',.29,.49);mec('c_mete','AK-47/C_10',.21,.36);mec('c_tira','AK-47/C_14',.29,.62);mec('c_cierra','AK-47/C_14',1.44,1.57);mec('c_vacio','AK-47/C_7',.32,.4);mec('c_sel','AK-47/C_4',.45,.5)
mec('o_cart0','Nova/O_3',1.54,1.9);mec('o_cart1','Nova/O_3',6.89,7.05);mec('o_cart2','Nova/O_3',11.68,11.84);mec('o_abre','Nova/O_4',1.0,1.2);mec('o_cierra','Nova/O_5',1.07,1.28);mec('o_vacio','Nova/O_8',.24,.34)
mec('h_abre','Charles Daly/H_0',1.42,1.53,r=.85);mec('h_cierra','Charles Daly/H_1',1.08,1.24,r=.85);mec('h_mete','Mossberg/N_12',.64,.76,r=.8)
for j,(a,r) in enumerate([('000',1.9),('002',2.2),('004',1.7)]):pon(f'casq{j}',eq(mix((ld(KI+f'impactMetal_light_{a}.ogg',r=r),1,0),(ld(KI+f'impactMetal_light_{a}.ogg',r=r*1.12),.45,.09+.02*j),(ld(KI+f'impactMetal_light_{a}.ogg',r=r*1.05),.25,.15+.03*j)),'high',1500),.08,obj=-24)
# ---------- voces ----------
Z=lambda n,r=1:quita(ld(f'{ZP}{n}.wav',r=r))
MO=TER+'/zombie_moans_darsycho/zombie_moans.ogg'
for j,(a,b) in enumerate([(.25,3.25),(3.4,6.1),(6.3,8.8),(11.1,14.5)]):pon(f'gem{j}',eq(quita(ld(MO,a,b)),'high',80),.15,.03,-17)
for j,n in enumerate([1,15,16,17,18,19,20,21]):pon(f'gem{j+4}',eq(Z(n,.86),'high',70),.12,.01,-17)
for j,n in enumerate([4,8,9,10,11,12,13]):pon(f'ata{j}',Z(n),.08,.004,-14)
for j,n in enumerate([2,3,5,6,7,14,22,23,24]):pon(f'dol{j}',Z(n),.08,.003,-15)
for j,(a,b) in enumerate([(22,21),(14,20),(23,18)]):pon(f'mue{j}',mix((Z(a,.9),1,0),(cae(Z(b,.8),1.6),.7,.28)),.25,.004,-15)
# mujer y gritona
for j,n in enumerate([1,15,19,20]):pon(f'muj{j}',eq(Z(n,1.32),'high',150),.1,.01,-17)
def estira(x,k):                                         # alarga sin cambiar el tono (solapa y suma)
  w=2048;h=512;W=np.hanning(w);n=int((len(x)-w)/h*k);o=np.zeros(n*h+w)
  for i in range(n):
    p=int(i*h/k)+int(rng.integers(-60,60));p=min(max(p,0),len(x)-w)
    if i:                                                # busca la fase que mejor encaja
      s=[(o[i*h:i*h+w-h]*x[q:q+w-h]).sum() for q in range(max(0,p-200),min(len(x)-w,p+200)+1,8)];p=max(0,p-200)+8*int(np.argmax(s)) if s else p
    o[i*h:i*h+w]+=x[p:p+w]*W
  return o
s1=estira(ld(RB1+'scream_01.ogg'),1.9);s2=estira(ld(RB1+'scream_02.ogg'),1.7);pon('grito0',mix((U(s1),1,0),(U(s2),.6,.03),(U(estira(Z(12,1.5),2.1)),.6,.02)),.45,.03,-12)
# grandes
GR=LAV+'beast_or_animal/'
big=lambda *a:eq(sat(U(mix(*a))*.35,1.6),'high',32)
pon('jefe0',big((U(ld(RB2+'roar_05.ogg',r=.6)),1,0),(U(ld(GR+'Growl 2.wav',r=.8)),.8,.05),(U(Z(17,.5)),.7,.1)),.4,.02,-12)
pon('jefe1',big((U(ld(RB2+'roar_04.ogg',r=.5)),1,0),(U(ld(GR+'Voice 3.wav',0,2.4,r=.8)),.8,.02),(U(Z(12,.45)),.6,.05)),.4,.02,-12)
pon('jefe2',big((U(ld(RB2+'monster_20.ogg',r=.62)),1,0),(U(ld(GR+'Growl 1.wav',r=.75)),.7,.02),(U(Z(16,.5)),.8,.05)),.4,.02,-12)
for j,(a,b) in enumerate([('grunt_07','17'),('roar_06','18'),('monster_15','21')]):pon(f'bru{j}',big((U(ld(RB2+a+'.ogg',r=.72)),1,0),(U(Z(b,.62)),.9,.05)),.2,.01,-14)
for j,(a,b) in enumerate([('burble_01','20'),('burble_02','15')]):pon(f'hin{j}',mix((U(ld(RB1+a+'.ogg',r=.6)),.8,0),(U(Z(b,.7)),1,.05)),.15,.02,-17)
for j,n in enumerate([1,3]):pon(f'escupe{j}',mix((U(ld(RB1+f'spit_0{n}.ogg',r=.8)),1,.12),(U(ld(RB1+'burble_02.ogg',r=.8)),.6,0),(U(ld(LAV+'40-cc0-water-splash-slime-sfx/slime_09.ogg')),.6,.2)),.1,.005,-14)
# ---------- carne, hueso, metal ----------
MU=LAV+'25-CC0-mud-sfx/mud_';SL=LAV+'40-cc0-water-splash-slime-sfx/slime_';WM=LAV+'100-CC0-wood-metal-SFX/'
for j,(m,s,p) in enumerate([('02','06','000'),('04','13','001'),('12','16','002'),('20','15','003'),('13','09','004')]):
  pon(f'carne{j}',mix((U(ld(KI+f'impactPunch_medium_{p}.ogg')),.9,0),(U(ld(MU+m+'.ogg')),.75,.004),(U(ld(SL+s+'.ogg')),.35,.05)),.08,obj=-16)
hs=ld(ML+'Hammer Strike.wav');rt=[quita(ld(ML+'Rip and Tear 1.wav'))[:int(.7*SR)],quita(ld(ML+'Rip and Tear 2.wav'))[-int(.45*SR):]]
for j in range(3):pon(f'cabeza{j}',mix((U(ld(ML+f'Slap the Melon {j+1}.wav',r=.8)),1,0),(cae(U(hs),.5),.6,0),(U(ld(MU+['04','17','19'][j]+'.ogg',r=.85)),.8,.02),(U(ld(WM+f'wood_cracking_0{j+1}.ogg',r=.8)),.55,.004),(U(rt[j%2]),.3,.08)),.15,obj=-13)
for j in range(3):pon(f'hueso{j}',mix((U(ld(WM+f'wood_cracking_0{j+2}.ogg',r=.72)),1,0),(U(ld(WM+f'wood_cracking_0{j+1}.ogg',r=1.05)),.6,.05),(U(ld(MU+['16','20','02'][j]+'.ogg')),.7,.03),(U(ld(RB1+f'eat_0{[1,4,1][j]}.ogg',r=.8)),.4,.06)),.1,obj=-14)
for j in range(3):pon(f'tajo{j}',mix((U(ld(LAV+f'80-CC0-RPG-SFX/blade_0{j+1}.ogg')),.4,0),(U(ld(KI+f'impactPunch_heavy_00{j}.ogg')),.8,.01),(U(ld(MU+['02','20','16'][j]+'.ogg')),.9,.015)),.1,obj=-14)
for j in range(3):pon(f'metal{j}',mix((U(ld(KI+f'impactPlate_medium_00{j}.ogg',r=1.25)),1,0),(U(ld(KI+f'impactMetal_medium_00{j}.ogg')),.35,0),(U(ld(WF+f'weapons/ric{j%2+1}.ogg',r=1+.12*j)),.4,.01)),.1,obj=-16)
for j in range(3):pon(f'suelo{j}',mix((U(eq(ld(KI+f'impactMining_00{j}.ogg'),'low',3000)),.8,0),(U(ld(LAV+f'75-cc0-breaking-falling-hit-sfx/bfh1_rock_falling_0{j+2}.ogg')),.5,.01),*([(U(ld(WF+'weapons/ric1.ogg',r=1.1)),.5,.01)] if j==2 else [])),.1,obj=-19)
gs=quita(ld(LAV+'40-cc0-water-splash-slime-sfx/splash_05.ogg'));pon('reventon0',mix((golpe(120,36,.05,.4),3,0),(U(ld(WF+'misc/gibs_explosion.wav',r=.8)),1,0),(U(gs),.9,.03),(U(ld(MU+'17.ogg',r=.7)),.8,.1),(U(ld(LAV+'25-CC0-bang-sfx/bang_09.ogg',r=.8)),.8,0)),.3,obj=-10)
BG=LAV+'25-CC0-bang-sfx/'
for j in range(2):
  x=mix((U(ld(BG+f'cannon_0{j+1}.ogg',r=.75)),1,0),(U(ld(BG+f'bang_0{[1,6][j]}.ogg',r=.6)),1,.004),(U(ld(WF+f'weapons/rocket_strong_explosion.ogg',r=.85)),.7,.01),(golpe(95,27,.09,.9),3,0),(cae(U(ld(SFX+'/sfx-kit/cinematic-hits/cinematic-thunder-big.wav',r=.95)),2.4),.8,.05),(U(ld(LAV+f'75-cc0-breaking-falling-hit-sfx/bfh1_rock_falling_0{j+6}.ogg')),.25,.6));pon(f'explosion{j}',sat(x/np.abs(x).max(),2)[:int(2.8*SR)],.8,.0005,-7.5,k=64)
# ---------- machete, daño, objetos ----------
WH='/sfx-kit/whooshes/';wh=sorted(f for f in os.listdir(SFX+WH) if f.endswith('.wav'));bs=[ld(LAV+f'80-CC0-RPG-SFX/blade_0{j}.ogg') for j in (1,2,3)]
sw=[f for f in wh if any(k in f for k in('fast','short','quick','light'))][:3] or wh[:3];print('silbidos',sw)
for j,f in enumerate(sw):pon(f'machete{j}',mix((U(quita(ld(SFX+WH+f)))[:int(.35*SR)],1,0),(eq(U(bs[j]),'high',2500),.12,.05)),.1,.005,-19)
for j,(p,h) in enumerate([('pain25','000'),('pain50','001'),('pain75','002')]):pon(f'dano{j}',mix((U(ld(KI+f'impactPunch_heavy_{h}.ogg',r=.8)),1,0),(eq(U(quita(ld(WF+f'players/male/{p}.ogg',r=.92))),'low',3200),.55,.05),(U(ld(LAV+'40-cc0-water-splash-slime-sfx/slime_16.ogg')),.2,.01)),.1,obj=-12)
pon('vida0',mix((golpe(90,24,.2,1.4),2.5,0),(U(ld(KI+'impactPunch_heavy_003.ogg',r=.6)),1,0),(eq(U(quita(ld(WF+'players/male/death.ogg',r=.88))),'low',2600),.7,.08)),.5,obj=-11)
pon('latido0',mix((golpe(64,40,.03,.17),1,0),(golpe(56,36,.03,.16),.72,.23)),.05,.004,-24)
pon('caja0',mix((U(ld(WM+'wood_breaking_01.ogg')),.8,0),(U(ld(M+'Nova/O_3.wav',1.54,1.95)),.5,.16),(U(ld(M+'AK-47/C_10.wav',.21,.45)),.5,.34)),.1,obj=-15)
KU=SFX+'/kenney-interface-sounds/'
def busca(d,k):
  for r,_,f in sorted(os.walk(d)):
    for q in sorted(f):
      if k in q:return os.path.join(r,q)
  raise SystemExit('no está '+k)
for j in range(2):pon(f'acierto{j}',mix((U(eq(ld(KI+f'impactPunch_heavy_00{j}.ogg',r=1.25),'high',220)),1,0),(cae(U(eq(ld(ML+f'Slap the Melon {j+1}.wav'),'high',900)),.16),.8,0)),.05,obj=-15)   # confirma que el tiro ha dado
pon('ui0',ld(busca(KU,'confirmation_001')),.05,obj=-20);pon('pasa0',ld(busca(KU,'tick_001')),.02,obj=-27)
# ---------- pasos ----------
for j in range(5):pon(f'paso{j}',mix((U(ld(KI+f'footstep_concrete_00{j}.ogg',r=.85)),1,0),(U(eq(ld(KI+f'footstep_carpet_00{(0,1,3)[j%3]}.ogg'),'high',300)),.5,.02)),.05,obj=-20)
for j in range(4):pon(f'hierba{j}',ld(KI+f'footstep_grass_00{j}.ogg',r=.9)[:int(.35*SR)],.05,obj=-21)
for j in range(3):n=int(.42*SR);x=eq(rng.standard_normal(n),'band',(300,2600));x*=np.sin(np.linspace(0,np.pi,n))**1.5*(1+.6*eq(rng.standard_normal(n),'low',24)*18).clip(0,2.5);pon(f'arrastra{j}',mix((U(x),1,0),(U(ld(KI+f'footstep_carpet_00{(0,1,3)[j]}.ogg',r=.7)),.7,0)),.08,.03,-23)
pon('pasazo0',mix((golpe(75,30,.05,.4),2,0),(U(ld(KI+'impactSoft_heavy_001.ogg',r=.6)),1,0),(U(ld(LAV+'75-cc0-breaking-falling-hit-sfx/bfh1_rock_falling_02.ogg',r=.8)),.25,.04)),.15,obj=-13)
for j in range(2):pon(f'cae{j}',mix((U(ld(KI+f'impactSoft_heavy_00{j+2}.ogg',r=.75)),1,0),(U(ld(KI+f'impactPunch_medium_00{j}.ogg',r=.7)),.6,.1),(U(ld(KI+f'footstep_carpet_00{(1,3)[j]}.ogg',r=.7)),.7,.14)),.1,obj=-18)
# ---------- bucles de ambiente ----------
RE=SFX+'/redeclipse-ambience/'
v=[eq(ld(RE+'eerie_wind.ogg',2,24,c),'high',60) for c in(0,0)];v[1]=np.roll(v[1],int(7.3*SR));pon('viento',[bucle(q,3) for q in v],obj=-24,stereo=True,k=40)
r=[ld(RE+'war_distant.ogg',2,36,None)]*1;r=[bucle(eq(r[0],'high',30),3)];r.append(np.roll(r[0],int(11.7*SR)));pon('lejos',r,obj=-26,stereo=True,k=40)
pon('fuego',bucle(np.concatenate([ld(RE+'fire_loop.ogg')]*2),.4),.0,0,-20)
# motor diésel de la furgoneta: 4 cilindros, explosiones irregulares sobre resonancias de escape y chapa
def motor():
  f=31;cy=124;n=int(cy/f*SR);o=np.zeros(n);L=int(.12*SR);t=np.arange(L)/SR;am=[1,.82,.93,.76]
  for i in range(cy):
    a=am[i%4]*rng.uniform(.86,1.1);p=np.zeros(L)
    for fr,q,g in((52,18,1),(96,26,.8),(173,45,.45),(310,70,.2)):p+=g*np.sin(2*np.pi*fr*rng.uniform(.985,1.015)*t)*np.exp(-t*q)
    p+=.22*eq(rng.standard_normal(L),'band',(700,2600),1)*np.exp(-t*85)
    j=(int(i/f*SR)+int(rng.integers(-50,50)))%n;ix=(j+np.arange(L))%n;np.add.at(o,ix,p*a)
  z=rng.standard_normal(n+SR);z=eq(z,'band',(60,420),1)[SR//2:SR//2+n+SR//4];z=bucle(z,.25);return o/np.abs(o).max()+.16*z/np.abs(z).max()
B['motor']=((lambda x:x*10**(-20/20)/fuerte(x))(motor()),48)
z=rng.standard_normal(6*SR);b=np.fft.rfft(z);fr=np.fft.rfftfreq(len(z),1/SR);b*=1/np.sqrt(np.maximum(fr,30))/(1+(fr/650)**2);z=np.fft.irfft(b);pon('rodar',z,0,0,-24,k=32)
dg=LAV+'MissLavs Sounds/angerdog'
for j,(k,a,b) in enumerate([(1,0,4),(2,0,4.4),(5,1.5,6)]):pon(f'perro{j}',eq(ld(f'{dg}{k}.ogg',a,b),'band',(250,1700)),.4,.1,-24,k=32)
for j,(f,a,b) in enumerate([('C_18',0,None),('C_20',0,None),('C_17',0,None)]):
  x=ld(M+f'AK-47/{f}.wav');q=int(np.argmax(np.abs(x)>.3*np.abs(x).max()));pon(f'tiros{j}',eq(x[max(0,q-300):q+int(3.2*SR)],'band',(60,1300)),.8,.002,-24,k=32)
# ---------- susto (la banda sonora está en musica.py) ----------
def capa(f,a,b,r=1):return ld(CH+f+'.wav',a,b,r=r)
hh=TER+'/horror_hits_psychhead/Horror Hit Soundpack 1/Sound/Pitches/Mid/';hs=sorted(os.listdir(hh))
pon('susto0',mix((U(ld(hh+[q for q in hs if q.startswith('Mid 10')][0])),1,0),(U(mix((capa('C2 - Sforzando 1',0,3),1,0),(capa('C2 - Sforzando 1',0,3,1.06),.9,.01),(capa('G2 - Sforzando 2',0,3,.94),.8,.0))),1,0),(U(ld(PER+'medieval_drum_24.wav')),.8,0))[:int(4*SR)],1.2,.001,-12)
# ---------- empaquetar ----------
idx={};blob=b'';tot=0
with tempfile.TemporaryDirectory() as t:
  for n,(y,k) in B.items():
    st=y.ndim==2;d=(y.T if st else y).astype('<f4').tobytes();o=t+'/x.ogg';loop=n in('viento','lejos','fuego','motor','rodar')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2' if st else '1','-i','-','-c:a','libopus','-b:a',f'{k*(1.5 if st else 1):.0f}k','-map_metadata','-1',o],input=d,check=True)
    b=open(o,'rb').read();idx[n]=[len(blob),len(b)];blob+=b;tot+=len(y.T)/SR
j=json.dumps(idx,separators=(',',':')).encode();open(OUT,'wb').write(struct.pack('<I',len(j))+j+blob)
print(len(B),'sonidos',round(tot,1),'s',round((len(blob)+len(j))/1e6,2),'MB')
if len(sys.argv)>5:
  from scipy.io import wavfile
  os.makedirs(sys.argv[5],exist_ok=True)
  for n,(y,k) in B.items():wavfile.write(f'{sys.argv[5]}/{n}.wav',SR,(y.T if y.ndim==2 else y).astype(np.float32))
