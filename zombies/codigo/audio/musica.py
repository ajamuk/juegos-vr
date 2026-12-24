# Banda sonora original de Carretera Z, tocada con las muestras CC0 de VSCO 2: Community Edition.
# Uso: python3 -I musica.py CARPETA_VSCO CARPETA_SFX SALIDA [CARPETA_WAV]
# Un solo tema (cadencia andaluza: sol menor, fa, mi bemol, re) en todas las piezas. Las partidas salen en tres capas del mismo largo
# (base, media, alta) que el juego sube y baja según el peligro. Los bucles se montan en círculo: la cola del final suena sobre el principio.
import sys,os,re,subprocess,numpy as np
from fractions import Fraction
from scipy.signal import butter,sosfilt,resample_poly
VS,SF,OUT=sys.argv[1:4];WAV=sys.argv[4] if len(sys.argv)>4 else None;SR=48000;rng=np.random.default_rng(11);VS+='/';SF+='/'
NOM={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11};P1=VS+'VSCO 1 Percussion/';KP=SF+'stargate-sample-pack/karoryfer/'
# carpeta, corrección de octava del nombre, volumen, panorámica (-1 izquierda), envío a sala
INS={'vc':('Strings/Cello Section/susvib',12,.9,.35,.5),'vcs':('Strings/Cello Section/spic',12,1,.3,.35),'vct':('Strings/Cello Section/trem',12,.8,.3,.5),'cb':('Strings/Solo Contrabass/SusVib',12,.9,.45,.4),'cbs':('Strings/Solo Contrabass/Spic',12,1,.15,.25),
 'vas':('Strings/Viola Section/spic',12,.85,.1,.4),'va':('Strings/Viola Section/susvib',12,.7,.1,.5),'vat':('Strings/Viola Section/trem',12,.7,.1,.5),'vis':('Strings/Violin Section/Spic',12,.8,-.4,.4),'vi':('Strings/Violin Section/susVib',12,.75,-.4,.5),'vit':('Strings/Violin Section/Trem',12,.65,-.4,.55),
 'solo':('Strings/Solo Violin/Arco Vib',0,.8,-.15,.6),'vcp':('Strings/Cello Section/pizzT',12,.95,.25,.4),'arpa':('Strings/Harp',0,.75,-.5,.55),'tr':('Brass/F Horn/sus',12,.95,-.25,.6),'trs':('Brass/F Horn/stac',12,.9,-.25,.5),'tb':('Brass/Tenor Trombone/sus',12,.85,.4,.45),'tbs':('Brass/Tenor Trombone/stac',12,.95,.4,.4),
 'tp':('Brass/Trumpet/sus',12,.62,.2,.55),'tps':('Brass/Trumpet/stac',12,.6,.2,.5),'tu':('Brass/Tuba/sus',12,.9,.15,.4),'tus':('Brass/Tuba/stac',12,.95,.15,.35),'ob':('Woodwinds/Oboe/Vib',12,.55,-.1,.6),'org':('Keys/Organ/Loud',None,.5,0,.6),'pno':('Keys/Upright Piano',None,.7,-.2,.45),'tim':('Percussion/Timpani',None,1,.1,.45)}
TIM={1:41.5,2:46.8,3:49.5,4:52.4,5:54.6};MAP={}
def mapa(k):
  if k in MAP:return MAP[k]
  d,o=INS[k][:2];r={}
  for f in sorted(os.listdir(VS+d)):
    if not f.endswith('.wav'):continue
    if k=='org':m=re.search(r'(Open|Pedal)_(\d+)',f);n=(23 if m[1]=='Pedal' else 47)+int(m[2]);v=1
    elif k=='pno':m=re.search(r'dyn(\d)_rr\d_(\d+)',f);n=21+2*int(m[2]);v=int(m[1])
    elif k=='tim':m=re.search(r'Timpani(\d)_Hit_v(\d)',f);n=TIM[int(m[1])];v=int(m[2])
    else:
      m=re.search(r'_([A-G])(#|b)?(-?\d)(?=[_.])',f)
      if not m:continue
      n=NOM[m[1]]+(m[2]=='#')-(m[2]=='b')+12*(int(m[3])+1)+o;q=re.search(r'_v(\d)',f);v=int(q[1]) if q else 1+('_f' in f)
    r.setdefault(n,{}).setdefault(v,[]).append(VS+d+'/'+f)
  MAP[k]=r;return r
C={}
def crudo(f):
  if f not in C:
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(np.float64)
    h=480;e=np.sqrt(np.convolve(x*x,np.ones(h)/h,'same'));pk=e.max();a=max(0,int(np.argmax(e>pk*.05))-48);t50=int(np.argmax(e>pk*.5))-a;b=len(x)-int(np.argmax(e[::-1]>pk*.004))
    C[f]=(x[a:b]/pk,max(0,t50)/SR)
  return C[f]
def afina(f,n):                                          # desviación en semitonos de la muestra frente a su nombre
  x,t=crudo(f);s=x[int((t+.05)*SR):][:int(.6*SR)]
  if len(s)<4000:return 0
  S=np.abs(np.fft.rfft(s*np.hanning(len(s)),1<<18));hz=SR/(1<<18);b=(0,0)
  for c in np.arange(-.45,.46,.03):
    f0=440*2**((n+c-69)/12);v=sum(np.sqrt(S[max(0,int(f0*i/hz)-4):int(f0*i/hz)+5].max()) for i in range(1,7) if f0*i<16000)
    if v>b[0]:b=(v,c)
  return b[1]
AF={}
def muestra(k,n,v):
  m=mapa(k);c=min(m,key=lambda q:(abs(q-n)+(.3 if q<n else 0)));vs=sorted(m[c]);q=vs[min(len(vs)-1,int(v*len(vs)))];f=m[c][q][int(rng.integers(len(m[c][q])))]
  if k!='tim' and f not in AF:AF[f]=afina(f,c)
  return f,2**((n-c-AF.get(f,0))/12)
class Pieza:
  def __init__(s,bpm,compases,bucle=True,cola=0):s.b=60/bpm;s.n=int(round(compases*4*s.b*SR))+(0 if bucle else int(cola*SR));s.bucle=bucle;s.capas={}
  def bus(s,c):
    if c not in s.capas:s.capas[c]=[np.zeros((2,s.n)),np.zeros((2,s.n))]
    return s.capas[c]
  def suma(s,c,y,t,g,pan,env):
    seco,sala=s.bus(c);i=int(t*SR);p=(pan+1)*np.pi/4;L,R=np.cos(p)*1.414,np.sin(p)*1.414
    if s.bucle:ix=(i+np.arange(len(y)))%s.n
    else:
      if i<0:y=y[-i:];i=0
      y=y[:max(0,s.n-i)];ix=np.arange(i,i+len(y))
    for ch,q in((0,L),(1,R)):np.add.at(seco[ch],ix,y*g*q);np.add.at(sala[ch],ix,y*g*env*(.6*q+.4))
  def nota(s,c,k,t,d,n,v=.7,suelta=None):
    f,r=muestra(k,n,v);x,at=crudo(f);r2=Fraction(r).limit_denominator(400);L=int((d*s.b+1)*SR*r)+4000;y=x[:L]
    if abs(r-1)>1e-4:y=resample_poly(y,r2.denominator,r2.numerator)
    corta=k in('vcs','cbs','vas','vis','vcp','trs','tbs','tps','tus','arpa','pno','tim')
    if not corta:
      m=int(d*s.b*SR)+int(min(at,.14)*SR);q=int((suelta or .22)*SR)
      if len(y)>m+q:y=y[:m+q].copy();y[-q:]*=np.cos(np.linspace(0,np.pi/2,q))**2
    elif len(y)>SR*3:y=y[:SR*3]*np.linspace(1,0,SR*3)
    y=y.copy();y[:48]*=np.linspace(0,1,48);y[-200:]*=np.linspace(1,0,200)[:len(y[-200:])]
    s.suma(c,y,t*s.b-min(at/r,.14)+rng.normal(0,.005),v**1.4*rng.uniform(.93,1.05)*INS[k][2],INS[k][3],INS[k][4])
  def linea(s,c,k,l,t0=0,tr=0,v=.7):
    for t,d,n in l:s.nota(c,k,t0+t,d*.97,n+tr,v*(1.06 if t%4==0 else 1))
  def golpe(s,c,f,t,v=.7,pan=0,env=.35,r=1,g=1,largo=3):
    x,at=crudo(f if isinstance(f,str) else f[int(rng.integers(len(f)))]);r*=rng.uniform(.985,1.015);q=Fraction(r).limit_denominator(100);y=resample_poly(x[:int(largo*SR*r)],q.denominator,q.numerator) if q!=1 else x[:int(largo*SR)];y=y.copy();y[-600:]*=np.linspace(1,0,600)[:len(y[-600:])]
    s.suma(c,y,t*s.b+rng.normal(0,.003),g*v**1.5,pan,env)
def eq(x,t,f,o=1):return sosfilt(butter(o,f,t,fs=SR,output='sos'),x)
def sala(rt=2.1):
  n=int(rt*1.1*SR);t=np.arange(n)/SR;o=[]
  for c in(0,1):
    z=rng.standard_normal(n);lo=eq(z,'low',900);hi=eq(z,'low',5200)-lo;y=lo*np.exp(-6.9*t/rt)*1.5+hi*np.exp(-6.9*t/(rt*.55));y*=np.minimum(1,(t/.035)**.7);y=eq(y,'high',110)
    for d,g in((.017,.5),(.029,.42),(.041,.33),(.056,.26)):i=int((d+.004*c)*SR);y[i]+=g*8
    o.append(y/np.sqrt((y*y).sum()))
  return np.array(o)
SALA=sala()
def acaba(P,c):
  seco,env=P.capas[c];o=[]
  for ch in(0,1):
    n=P.n if P.bucle else 1<<int(np.ceil(np.log2(P.n+SALA.shape[1])));ir=np.zeros(n);k=SALA[ch];
    np.add.at(ir,np.arange(len(k))%n,k);w=np.fft.irfft(np.fft.rfft(env[ch],n)*np.fft.rfft(ir),n)[:P.n];y=seco[ch]+w*.85
    F=np.fft.rfft(y);f=np.fft.rfftfreq(len(y),1/SR);F*=(f/32)**2/(1+(f/32)**2)*(1-.28*np.exp(-(np.log2(np.maximum(f,1)/2900)/.9)**2));o.append(np.fft.irfft(F,len(y)))   # quita retumbe y deja sitio a disparos y voces
  return np.array(o)

# ---------- material ----------
TEMA=[(0,1.5,62),(1.5,.5,67),(2,2,70),(4,1.5,69),(5.5,.5,67),(6,2,65),(8,1.5,67),(9.5,.5,65),(10,1,63),(11,1,67),(12,3,66),(15,1,62),
 (16,1.5,74),(17.5,.5,72),(18,1,70),(19,1,69),(20,1.5,72),(21.5,.5,70),(22,2,69),(24,1.5,70),(25.5,.5,69),(26,1,67),(27,1,70),(28,2,69),(30,2,66)]
PUENTE=[(0,.75,75),(.75,.25,74),(1,1,72),(2,2,67),(4,.75,74),(4.75,.25,72),(5,1,70),(6,2,67),(8,1.5,69),(9.5,.5,70),(10,1,69),(11,1,66),(12,3,67),(15,1,62),
 (16,1,72),(17,1,74),(18,2,75),(20,1,74),(21,1,72),(22,2,69),(24,1,70),(25,1,72),(26,1,74),(27,1,75),(28,4,74)]
GM,FA,MB,RE,DO=(43,(55,58,62)),(41,(53,57,60)),(39,(51,55,58)),(38,(54,57,62)),(36,(51,55,60))       # bajo y acorde
AA=[GM,FA,MB,RE]*2;BB=[DO,GM,RE,GM,DO,FA,MB,RE]
G1=P1+'drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_';GIG=[G1+'ff_1.wav',G1+'ff_2.wav'];GIM=[G1+'f_1.wav',G1+'mf_1.wav'];BD=[P1+'drums/bass/bdrum_ff_1.wav',P1+'drums/bass/bdrum_fff_1.wav',P1+'drums/bass/bdrum_fff_2.wav']
KK=[KP+'kicks/kick_Szpaderski_24_dampened.wav'];SN=[KP+'snares/snare_16x7.wav',KP+'snares/snare_Pearl_alumunum_14x8.wav'];TO=[KP+'toms/tom_Szpaderski_18.wav',KP+'toms/tom_RMIF_22.wav'];MD=[KP+'percussion/medieval_drum_20.wav'];FD=[KP+'percussion/frame_drum_16.wav'];HH=[KP+'hihats/hihat_BRD_tight.wav',KP+'hihats/hihat_BRD_closed.wav']
CL=SF+'stargate-sample-pack/freesound/drums/clap/';PAL=[CL+'493707__bastianpusch__handclap01.wav',CL+'388042__sami-kullstrom__clap.wav'];PC=VS+'Percussion/';CLV=[PC+f for f in sorted(os.listdir(PC)) if re.match('Claves1_Hit_v[23]',f)];CR=[P1+'varMetal/Cymbals/clash/crash_hit_ff_loose.wav',P1+'varMetal/Cymbals/clash/crash_hit_fff_loose.wav'];SW=P1+'varMetal/Cymbals/susp/susp_hit_softmall_roll1.wav'
gd=P1+'varMetal/Gong/';GO=[gd+f for f in sorted(os.listdir(gd)) if f.endswith('.wav') and 'scrape' not in f.lower()];GO=sorted(GO,key=lambda f:-os.path.getsize(f))[:2];AN=[PC+f for f in sorted(os.listdir(PC)) if f.startswith('Anvil_Hit1_v2')]
def cresc(P,c,t,v):                                       # redoble de plato que acaba en t
  x,_=crudo(SW);n=int(min(len(x),4*P.b*SR));y=x[:n]*np.linspace(0,1,n)**2;P.suma(c,y,t*P.b-n/SR,v,-.2,.4)
# ---------- partidas: 32 compases en tres capas ----------
def partida(bpm,tr,forma,galope):
  P=Pieza(bpm,32)
  for s,(sec,mel) in enumerate(forma):
    ac=AA if sec=='A' else BB;tema=TEMA if sec=='A' else PUENTE;t0=s*32;u=s==len(forma)-1
    for b,(ba,ch) in enumerate(ac):
      t=t0+b*4;ba+=tr;ch=[n+tr for n in ch];lo=ba if ba>=40 else ba+12
      # base: bajo a caballo, bombo y pizzicatos
      pat=[(0,0),(.5,0),(.75,0),(1,0),(1.5,7),(1.75,0),(2,0),(2.5,0),(2.75,0),(3,12),(3.5,7)] if galope else [(0,0),(.5,0),(1,12),(1.5,0),(2,7),(2.5,0),(3,10),(3.5,7)]
      if ba%12==(2+tr)%12:pat=[(q,{7:7,10:9}.get(i,i)) for q,i in pat]
      for q,i in pat:
        a=.72 if q%1==0 else .5;P.nota('base','vcs',t+q,.4,lo+i if lo+i<60 else lo+i-12,a);P.nota('base','cbs',t+q,.4,ba-12+i if ba-12+i>=28 else ba+i,a)
      for q,a in((0,.85),(2.5,.55)):P.golpe('base',KK,t+q,a,0,.2,g=.8)
      P.golpe('base',FD,t+1.5,.4,-.3,.4,g=.5);P.golpe('base',FD,t+3.5,.45,.3,.4,g=.5)
      if s%2==0:
        for q,n in((0,ch[0]),(1.5,ch[1]),(2,ch[2]),(3.5,ch[1])):P.nota('base','vcp',t+q,.5,n,.55);P.nota('base','arpa',t+q,.5,n+12,.5)
      P.nota('base','va',t,4,ch[0],.38);P.nota('base','vc',t,4,ch[1]-12 if ch[1]-12>=43 else ch[1],.38)
      # media: arpegio de cuerda, palmas a contratiempo, claves y tambores grandes
      ar=[ch[0]+12,ch[1]+12,ch[2]+12,ch[1]+12]
      for q in range(16):
        if q%2 and s%2==0 and not galope:continue
        n=ar[q%4]+(12 if q in(6,7,14) else 0);P.nota('media','vis' if n>=67 else 'vas',t+q/4,.2,n if n<87 else n-12,.62 if q%4==0 else .42)
      for q in(.5,1.5,2.5,3.5):P.golpe('media',PAL,t+q,.6 if q in(1.5,3.5) else .42,rng.uniform(-.6,.6),.45,g=.34)
      if s%2:
        for q in(1.25,1.75,3.25,3.75):P.golpe('media',PAL,t+q,.36,rng.uniform(-.7,.7),.45,r=1.08,g=.3)
      for q in(0,.75,1.5,2.5,3):P.golpe('media',CLV,t+q,.45,.5,.4,g=.22)
      for q,a in((0,.9),(1.5,.6),(3,.7),(3.5,.55)):P.golpe('media',GIM,t+q,a,-.1,.45,g=.75)
      if b%4==3:
        for q in range(4):P.golpe('media',MD,t+3+q/4,.45+.12*q,.2-.1*q,.4,g=.6)
      # alta: caja, metales y platos
      for q,a in((1,.8),(3,.85)):P.golpe('alta',SN,t+q,a,.05,.4,g=.62);P.golpe('alta',GIG,t+q-1,a,0,.45,g=.75)
      for q in range(8):P.golpe('alta',HH,t+q/2,.55 if q%2==0 else .38,-.35,.2,g=.22)
      for q in((0,1.5,3) if sec=='A' else (0,.75,1.5,2.5)):
        for n in ch[:2]:P.nota('alta','tbs',t+q,.4,n-12 if n-12>=46 else n,.72)
        P.nota('alta','tus',t+q,.4,ba-12 if ba-12>=29 else ba,.75)
      P.nota('alta','vit',t,4,ch[2]+12,.5);P.nota('alta','vat',t,4,ch[0]+12,.45)
      P.nota('alta','tim',t,1,ba if ba>=41 else ba+12,.75)
    P.golpe('alta',CR,t0,.7,-.2,.5,g=.42);cresc(P,'alta',t0+32,.3)
    # el tema: madera y arpa en la base, violines en la media, metales en la alta
    if mel:
      P.linea('base','ob' if sec=='A' else 'tr',tema,t0,tr,.5)
      P.linea('media','vi',tema,t0,tr+(12 if sec=='A' else 0),.62);P.linea('media','solo',tema,t0,tr+(12 if sec=='A' else 0),.42)
    P.linea('alta','tr',tema,t0,tr-(12 if sec=='B' else 0),.85);P.linea('alta','tp',tema,t0,tr+(12 if sec=='A' and u else 0),.72);P.linea('alta','tb',tema,t0,tr-12,.62)
  return P
# ---------- jefe: el tema en graves, órgano y tambores ----------
def jefe():
  P=Pieza(94,16)
  for s in range(2):
    for b,(ba,ch) in enumerate(AA):
      t=(s*8+b)*4;c='todo'
      P.nota(c,'org',t,4,ba-12 if ba-12>=24 else ba,.8);
      if s:
        for n in ch:P.nota(c,'org',t,4,n+12,.6)
      for q in(0,.5,1,1.5,1.75,2,2.5,3,3.5,3.75):
        i=0 if q not in(1.75,3.5) else 1;P.nota(c,'cbs',t+q,.3,ba-12+i if ba-12>=28 else ba+i,.85);P.nota(c,'vcs',t+q,.3,(ba if ba>=36 else ba+12)+i,.8)
      for q,a in((0,1),(.75,.7),(1.5,.85),(2.5,.9),(3,.7),(3.25,.65),(3.5,.75)):P.golpe(c,GIG,t+q,a,0,.5,g=.85,r=.92)
      for q in(0,2):P.golpe(c,BD,t+q,.9,0,.4,g=.75)
      P.golpe(c,AN,t+3,.55,.5,.6,g=.22)
      P.nota(c,'vit',t,4,ch[2]+12,.62);P.nota(c,'vit',t,2,ch[2]+13,.4);P.nota(c,'vat',t,4,ch[0]+12,.6)
      if b%4==0:P.golpe(c,GO,t,.8,.1,.6,g=.5,largo=8);P.golpe(c,CR,t,.75,-.2,.5,g=.4)
    P.linea('todo','tb',TEMA,s*32,-12,.95);P.linea('todo','tu',TEMA,s*32,-24,.9)
    P.linea('todo','tr',TEMA,s*32,0 if s else -12,.85)
    if s:P.linea('todo','tp',TEMA,32,0,.8);P.linea('todo','vi',TEMA,32,12,.75)
    cresc(P,'todo',s*32+32,.35);cresc(P,'todo',s*32+16,.25)
  return P
# ---------- menú: tranquilo y con el tema a la vista ----------
def menu():
  P=Pieza(74,16);c='todo'
  for s in range(2):
    for b,(ba,ch) in enumerate(AA):
      t=(s*8+b)*4;ar=[ba,ch[0],ch[1],ch[2],ch[0]+12,ch[2],ch[1],ch[0]]
      for q,n in enumerate(ar):P.nota(c,'arpa',t+q/2,1.5,n,.62 if q==0 else .48)
      P.nota(c,'cb',t,4,ba-12 if ba-12>=30 else ba,.5);P.nota(c,'va',t,4,ch[0],.42);P.nota(c,'va',t,4,ch[1],.4);P.nota(c,'vc',t,4,ba+12 if ba<40 else ba,.45)
      if s:P.nota(c,'vit',t,4,ch[2]+12,.36);P.nota(c,'org',t,4,ch[0]+12,.28)
      if b%2==0:P.nota(c,'tim',t,1,ba if ba>=41 else ba+12,.42)
      if s and b%4==3:P.golpe(c,FD,t+2,.4,.2,.6,g=.4);P.golpe(c,FD,t+3,.45,.2,.6,g=.4)
  P.linea(c,'tr',TEMA,0,-12,.62);P.linea(c,'solo',TEMA,32,12,.66);P.linea(c,'vc',TEMA,32,-12,.5)
  return P
def victoria():
  P=Pieza(112,5,False,3.2);c='todo';L=[(0,.5,62),(.5,.5,67),(1,1,71),(2,1.5,74),(3.5,.5,72),(4,1.5,76),(5.5,.5,74),(6,2,72),(8,1,74),(9,1,72),(10,1,71),(11,1,69),(12,6.5,71)]
  for k,tr,v in(('tp',0,.85),('tr',-12,.85),('vi',12,.75),('tb',-12,.6)):P.linea(c,k,L,0,tr,v)
  for t,d,ba,ch in((0,4,43,(55,59,62)),(4,4,36,(55,60,64)),(8,4,38,(54,57,62)),(12,6.5,43,(55,59,62))):
    P.nota(c,'tu',t,d,ba-12 if ba>=41 else ba,.8);P.nota(c,'cb',t,d,ba-12 if ba>=41 else ba,.7);P.golpe(c,GIG,t,.9,0,.5,g=.8);P.nota(c,'tim',t,1,ba if ba>=41 else ba+12,.9)
    for n in ch:P.nota(c,'va',t,d,n,.6);P.nota(c,'tb',t,d,n-12 if n>=58 else n,.55)
    for q in range(int(d*2)):P.nota(c,'vis',t+q/2,.3,ch[q%3]+12,.6)
  for q in range(4):P.golpe(c,PAL,8.5+q,.55,.3*(-1)**q,.5,g=.35);P.golpe(c,SN,11+q/4,.4+.12*q,0,.4,g=.5)
  P.golpe(c,CR,0,.7,-.2,.5,g=.4);P.golpe(c,CR,12,.95,.1,.6,g=.5);cresc(P,c,12,.4);return P
def derrota():
  P=Pieza(66,4,False,5);c='todo'
  P.linea(c,'vc',[(0,1.5,50),(1.5,.5,55),(2,2,58),(4,1.5,57),(5.5,.5,55),(6,2,53),(8,1.5,55),(9.5,.5,53),(10,2,51),(12,6,50)],0,0,.8)
  for t,d,ba,ch in((0,4,43,(55,58)),(4,4,41,(53,57)),(8,4,39,(51,55)),(12,6,38,(54,57))):P.nota(c,'cb',t,d,ba-12 if ba-12>=30 else ba,.6);P.nota(c,'org',t,d,ba-12 if ba-12>=26 else ba,.4);[P.nota(c,'va',t,d,n,.42) for n in ch];P.nota(c,'pno',t,4,ba,.6);P.nota(c,'pno',t,4,ba-12,.6)
  P.golpe(c,GO,0,.8,0,.6,g=.5,largo=8);P.golpe(c,BD,12,.8,0,.6,g=.8);P.golpe(c,GO,12,.7,0,.6,g=.45,largo=8);P.nota(c,'vat',12,5,63,.35);return P

def lufs(y):
  e=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128','-f','null','-'],input=y.T.astype('<f4').tobytes(),capture_output=True).stderr.decode();return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
def lima(y,m=.89):a=np.abs(y);return np.where(a>.6,np.sign(y)*(.6+(m-.6)*np.tanh((a-.6)/(m-.6))),y)
os.makedirs(OUT,exist_ok=True)
def guarda(n,y,k):
  subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libopus','-b:a',f'{k}k','-map_metadata','-1',f'{OUT}/{n}.ogg'],input=lima(y).T.astype('<f4').tobytes(),check=True)
  if WAV:
    from scipy.io import wavfile
    os.makedirs(WAV,exist_ok=True);wavfile.write(f'{WAV}/{n}.wav',SR,y.T.astype(np.float32))
A8,A8m,B8=('A',0),('A',1),('B',1)
for n,P in(('calles',partida(126,0,[A8,A8m,B8,A8m],True)),('avenidas',partida(138,2,[('B',0),A8m,B8,A8m],False)),('jefe',jefe()),('menu',menu()),('victoria',victoria()),('derrota',derrota())):
  Y={c:acaba(P,c) for c in P.capas}
  if len(Y)>1:                                            # equilibrio entre capas medido, no a ojo
    for c,o in(('base',-22),('media',-21),('alta',-18.5)):Y[c]=Y[c]*10**((o-lufs(Y[c]))/20);print(' ',n,c,'pico',np.abs(Y[c]).max().round(2));guarda(f'{n}_{c}',Y[c],72 if c=='base' else 88)
    s=sum(Y.values());print(n,round(P.n/SR,2),'s suma',lufs(s),'pico',np.abs(s).max().round(2))
    if WAV:from scipy.io import wavfile;wavfile.write(f'{WAV}/{n}_suma.wav',SR,lima(s*.8).T.astype(np.float32))
  else:
    y=Y['todo'];y=y*10**(((-17 if n in('jefe','victoria') else -20)-lufs(y))/20);print(n,round(P.n/SR,2),'s pico',np.abs(y).max().round(2));guarda(n,y,88)
