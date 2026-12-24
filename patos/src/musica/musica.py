# Banda sonora original de Marjal al vuelo, tocada con instrumentos grabados nota a nota
from inst import *
import sys
AZ=np.random.default_rng(11)
B={}
def inst(n):
    if n not in B:
        R=[r for r in banco(n) if n!='timbal']
        for r in R:
            if r['o']!=12:r['hz']*=2**((12-r['o'])/12);
            if abs(12*np.log2(r['hz']/440)+69-r['g']-12)>.6:r['hz']=440*2**((r['g']+12-69)/12)
            r['mid']=69+12*np.log2(r['hz']/440)
        if n=='timbal':
            for r in banco(n):
                if '_v4' not in r['f'] and '_v3' not in r['f']:continue
                s=r['x'].mean(1)[4800:4800+48000];S=abs(np.fft.rfft(s*np.hanning(len(s)),1<<18));f=np.fft.rfftfreq(1<<18,1/SR);k=(f>58)&(f<190);r['hz']=f[k][np.argmax(S[k])];r['mid']=69+12*np.log2(r['hz']/440);R.append(r)
        B[n]=R
    return B[n]
G=dict(violin=0,viola=-1,cello=0,cspic=0,vspic=-3,bpizz=1,bspic=1,trompa=-1,trombon=-2,oboe=-4,flauta=-5,timbal=1,arpa=-2,cuerda=-3,pico=-3,picoa=-4)
PAN=dict(violin=-.35,viola=.12,cello=.32,cspic=.3,vspic=-.35,bpizz=.1,bspic=.15,trompa=-.2,trombon=.3,oboe=.08,flauta=-.12,timbal=0,arpa=-.25,cuerda=.22,pico=.05,picoa=-.05,cajon=.05,palmas=.2,marco=-.15)
SOST={'violin','viola','cello','trompa','trombon','oboe','flauta','pico','picoa'}
def nota(n,m,d,v):# v 0..1; devuelve estéreo
    R=inst(n);dist=min(abs(r['mid']-m) for r in R);c=[r for r in R if abs(r['mid']-m)<dist+.5];vs=sorted({r['v'] for r in c});q=vs[min(len(vs)-1,int(v*len(vs)))];c=[r for r in c if r['v']==q];r=c[AZ.integers(len(c))]
    k=2**((m-r['mid'])/12);L=min(int((d+(.45 if n in SOST else 1.6))*SR),int(len(r['x'])/k)-2);i=np.arange(L)*k;x=np.stack([np.interp(i,np.arange(len(r['x'])),r['x'][:,ch]) for ch in (0,1)],1)*db(-20-r['l'])
    w=np.ones(L);rel=int((.38 if n in SOST else .5)*SR);a=min(int(d*SR),max(0,L-rel));w[a:]=np.exp(-np.arange(L-a)/(rel/4.5));z=min(L,2400);w[-z:]*=np.linspace(1,0,z)
    if n in SOST:u=min(L,int((.09 if v<.5 else .03)*SR));w[:u]*=np.linspace(0,1,u)**.7
    return x*w[:,None]*db(G[n]+22*(v-.75))
GOL={}
def golpe(n,v):
    if not GOL:
        D=C+'Idiophones/Struck Idiophones/';M=glob.glob(C+'Membranophones/*/Frame Drum/')[0]
        for k,p in dict(bajo=D+'Cajon/Cajon_hit1_f_*',medio=D+'Cajon/Cajon_hit2_mp_*',seco=D+'Cajon/Cajon_hit3_f_*',palmas=D+'Claps/*',marco=M+'HDrumL_Hit_v2*',marcof=M+'HDrumL_Hit_v3*',marcos=M+'HDrumS_Hit_v2*',marcom=M+'HDrumS_HitMuted_v2*').items():
            GOL[k]=[]
            for f in sorted(glob.glob(p)):
                x=load(f,ch=2);e=abs(x).max(1);i=int(np.argmax(e>e.max()*.08));x=x[max(0,i-96):i+int(2.5*SR)];GOL[k].append(fade(x*db(-14-loud(x,.03)),.001,.2))
    q=GOL[n];return q[AZ.integers(len(q))]*db(22*(v-.75))
class Pista:
    def __init__(s,bpm,comp,n):s.q=60/bpm;s.b=comp;s.D=n*comp*s.q;s.N=int(round(s.D*SR));s.y=np.zeros((s.N,2));s.r=np.zeros((s.N,2))
    def pon(s,x,t,pan,ec):
        i=int(t*SR);j=(i+np.arange(len(x)))%s.N;a=(pan+1)*np.pi/4;x=x*np.array([np.cos(a),np.sin(a)])*1.414
        np.add.at(s.y,j,x) if len(x)>s.N else s.y.__setitem__(j,s.y[j]+x)
        s.r[j[:s.N]]+=x[:s.N]*ec
    def t(s,n,b,m,d,v=.6,ec=.3,h=.007):
        ade=.05 if n in SOST and v<.5 else (.02 if n in SOST else 0);s.pon(nota(n,m,d*s.q,v*AZ.uniform(.94,1.05)),max(-1e9,b*s.q-ade+AZ.normal(0,h)),PAN[n],ec)
    def g(s,n,b,v=.6,ec=.2):s.pon(golpe(n,v*AZ.uniform(.93,1.06)),b*s.q+AZ.normal(0,.004),PAN.get(n[:5],.05) if n[:5]!='palma' else .2,ec)
    def mel(s,n,b,L,v=.6,tr=0,leg=.96,ec=.35):
        for m,d in L:
            if m:s.t(n,b,m+tr,d*leg,v,ec)
            b+=d
    def fin(s,nom,lv,hp=35,br=80,bucle=True):
        n=int(2.8*SR);t=np.arange(n)/SR;R=np.random.default_rng(3);ir=np.stack([flt(R.standard_normal(n)*np.exp(-t*2.6)*np.minimum(t/.02,1),4200,'lp') for _ in (0,1)],1);ir/=np.sqrt((ir**2).sum(0))
        w=np.stack([np.fft.irfft(np.fft.rfft(np.resize(s.r[:,c],s.N))*np.fft.rfft(np.pad(ir[:,c],(0,max(0,s.N-n)))[:s.N] if n<=s.N else ir[:s.N,c]),s.N) for c in (0,1)],1)
        y=s.y+w*1.1;y=np.concatenate([y,y,y]);y=flt(y,hp,'hp')
        # compresión lenta y suave para que no haya sobresaltos
        e=np.sqrt(np.convolve((y**2).mean(1),np.ones(9600)/9600,'same'))+1e-6;th=np.sqrt((y**2).mean())*1.3;y*=np.minimum(1,(th/e)**.35)[:,None]
        y=y[s.N:2*s.N];r=10*np.log10((y**2).mean());y=y*db(lv-r);p=abs(y).max();k=.7
        if p>.9:a=abs(y);y=np.where(a>k,np.sign(y)*(k+.22*np.tanh((a-k)/.22)),y)
        z=int(.25*SR);y=np.concatenate([y[-z:],y,y[:z]]) if bucle else y
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','-c:a','libopus','-b:a',f'{br}k',O+nom+'.ogg'],input=y.astype('<f4').tobytes(),check=True)
        print(nom,f'{s.D:.4f}s pico {20*np.log10(p+1e-9):.1f} {os.path.getsize(O+nom+".ogg")//1024}K',flush=True)
# acordes: [bajo, notas del colchón]
AC=dict(D=[38,(50,57,62,66)],G=[43,(50,55,59,67)],Bm=[35,(54,59,62,66)],A=[45,(52,57,61,64)],Fsm=[42,(54,57,61,66)],Em=[40,(52,55,59,64)],C=[36,(52,55,60,64)],Am=[45,(52,57,60,64)],F=[41,(53,57,60,65)],E=[40,(52,56,59,64)],Dm=[38,(53,57,62,65)],Bb=[46,(53,58,62,65)],Gm=[43,(55,58,62,67)],Cm=[36,(55,60,63,67)])
def colchon(p,Ac,v=.35,b0=0,ins=('cello','viola','viola','violin'),larg=None):
    for i,c in enumerate(Ac):
        n=0
        while i+n+1<len(Ac) and Ac[i+n+1]==c:n+=1
        if i and Ac[i-1]==c:continue
        for k,m in zip(ins,AC[c][1]):p.t(k,b0+i*p.b,m,(n+1)*p.b*1.0,v,.45)
A1=[(69,1),(74,1),(76,1),(78,2),(76,1),(74,1),(71,1),(74,1),(69,3),(71,1),(74,1),(78,1),(76,1.5),(74,.5),(71,1),(76,2),(73,1),(69,3),(69,1),(74,1),(76,1),(78,1.5),(79,.5),(78,1),(76,1),(74,1),(71,1),(74,2),(69,1),(71,1),(73,1),(74,1),(76,2),(73,1),(74,5),(0,1)]
B1=[(78,2),(83,1),(81,2),(78,1),(79,1),(78,1),(76,1),(74,2),(78,1),(76,1),(79,1),(83,1),(78,3),(74,1),(76,1),(79,1),(76,2),(73,1),(78,2),(83,1),(85,1),(81,2),(83,1),(79,1),(74,1),(78,2),(76,1),(76,1),(79,1),(78,1),(76,1.5),(73,.5),(69,1),(74,3),(0,3)]
CA='D D G D Bm G A A D D G D G A D D'.split();CB='Bm Fsm G D Em Bm G A Bm Fsm G D Em A D A'.split()
def arpegio(p,Ac,v,b0=0,paso=.5):
    for i,c in enumerate(Ac):
        b,q=AC[c];s=[b+12,q[1],q[2],q[3],q[2],q[1]] if p.b==3 else [b+12,q[1],q[2],q[3],q[2]+12,q[3],q[2],q[1]]
        for k,m in enumerate(s):p.t('arpa',b0+i*p.b+k*paso,m,1.6,v+(.12 if k==0 else 0),.35)
def menu():
    p=Pista(104,3,32);Ac=CA+CB;arpegio(p,Ac,.55);colchon(p,CA[8:],.3,24);colchon(p,CB,.42,48)
    for i,c in enumerate(Ac):
        if i>=4:p.t('bpizz',i*3,AC[c][0],1.4,.55);
        if i>=8:p.t('bpizz',i*3+2,AC[c][0]+7 if AC[c][0]<43 else AC[c][0]-5,.8,.4)
        if i>=8:p.g('marco',i*3,.5);p.g('marcom',i*3+1,.35);p.g('marcom',i*3+2,.4)
        if i>=16:p.g('marcos',i*3+1.5,.35);p.t('cuerda',i*3+1,AC[c][1][2],.9,.5);p.t('cuerda',i*3+1.5,AC[c][1][3],.9,.4);p.t('cuerda',i*3+2,AC[c][1][1],.9,.45)
    p.mel('pico',0,A1,.6);p.mel('oboe',48,B1,.55);p.mel('violin',72,B1[18:],.5);p.mel('trompa',48,[(59,3),(61,3),(62,3),(62,3),(64,3),(62,3),(59,3),(57,3)]+[(59,3),(61,3),(62,3),(62,3),(64,3),(61,3),(57,3),(57,3)],.35)
    p.fin('mus_menu',-20,br=96)
def manana():
    Ac='D D C G D D C A Bm G D A Em G A A'.split();p=Pista(88,4,16);arpegio(p,Ac,.45);colchon(p,Ac,.3)
    for i,c in enumerate(Ac):p.t('bpizz',i*4,AC[c][0],2,.5);p.t('bpizz',i*4+2.5,AC[c][0]+(7 if AC[c][0]<43 else -5),1,.38)
    p.fin('mus_manana',-24)
    p=Pista(88,4,16)
    for i,c in enumerate(Ac):
        q=AC[c][1]
        for k,(b,m) in enumerate([(0,q[0]),(.5,q[2]),(.75,q[3]),(1.5,q[2]),(2,q[1]),(2.5,q[3]),(3,q[2]),(3.5,q[3])]):p.t('cuerda',i*4+b,m,.7,.62 if k%4==0 else .48,.2)
        for b,g,v in [(0,'bajo',.62),(1,'medio',.42),(1.5,'medio',.35),(2,'seco',.5),(2.75,'medio',.35),(3,'bajo',.5),(3.5,'medio',.4)]:p.g(g,i*4+b,v)
        if i%2:p.g('palmas',i*4+3,.42);p.g('palmas',i*4+3.5,.36)
    p.mel('picoa',0,[(0,4),(0,2),(74,.5),(76,.5),(78,1),(79,1.5),(76,.5),(74,2),(71,3),(0,1),(0,4),(0,2),(81,.5),(78,.5),(76,1),(76,1.5),(79,.5),(76,2),(73,3),(0,1)],.55)
    p.mel('oboe',32,[(78,1.5),(76,.5),(74,2),(74,1.5),(71,.5),(74,2),(78,1),(76,1),(74,2),(73,3),(0,1),(79,1.5),(78,.5),(76,2),(74,1),(76,1),(79,2),(81,3),(79,1),(76,2),(0,2)],.5)
    p.fin('mus_manana_t',-22)
def tarde():
    Ac='Am G F E Am G F E Dm Am F E F G E E'.split();p=Pista(100,4,16);colchon(p,Ac,.32)
    for i,c in enumerate(Ac):
        b,q=AC[c];p.t('bpizz',i*4,b,1.6,.55);p.t('bpizz',i*4+2.5,b,.8,.4)
        for k,m in enumerate([b+12,q[1],q[2],q[3],q[2],q[1]]):p.t('arpa',i*4+[0,.5,1,1.5,2,3][k],m,1.6,.48+(.1 if k==0 else 0))
    p.fin('mus_tarde',-24)
    p=Pista(100,4,16)
    for i,c in enumerate(Ac):
        b,q=AC[c]
        for t,ac,v in [(0,1,.7),(.75,0,.45),(1.5,1,.6),(2,0,.42),(2.5,1,.62),(3,0,.45),(3.5,1,.5)]:
            for k,m in enumerate(q if ac else q[2:3]):p.t('cuerda',i*4+t+k*.03,m,.6,v-.04*k,.2,.003)
        for t,g,v in [(0,'bajo',.68),(.75,'medio',.4),(1.5,'seco',.52),(2,'bajo',.5),(2.5,'seco',.5),(3,'medio',.42),(3.5,'seco',.45)]:p.g(g,i*4+t,v)
        for t,v in [(1,.42),(2,.4),(3,.45),(3.5,.34)]+([(2.5,.38)] if i%2 else []):p.g('palmas',i*4+t,v)
    p.mel('oboe',0,[(76,1.5),(77,.5),(76,2),(74,1.5),(76,.5),(74,2),(72,1),(71,.5),(72,.5),(69,2),(71,3),(0,1),(76,1),(81,2),(79,1),(79,1),(77,.5),(76,.5),(74,2),(77,1),(76,.5),(74,.5),(72,2),(71,1),(68,2),(0,1),(77,1.5),(76,.5),(74,2),(76,1.5),(74,.5),(72,2),(77,.5),(76,.5),(74,1),(72,2),(71,3),(0,1),(72,1),(74,1),(77,2),(79,1),(77,1),(74,2),(76,1),(77,.5),(76,.5),(74,1),(71,1),(68,2),(71,1),(0,1)],.6)
    p.fin('mus_tarde_t',-22)
def noche():
    Ac='Dm Dm Bb Bb Gm Gm Dm Dm Bb C A A'.split();p=Pista(66,4,12);colchon(p,Ac,.3)
    for i,c in enumerate(Ac):
        b,q=AC[c];p.t('bpizz',i*4,b,3,.45)
        for t,m in ([(0,q[1]),(1,q[2]),(1.5,q[3]),(3,q[2]+12)] if i%2==0 else [(.5,q[3]),(2,q[1]+12),(2.5,q[0]+12)]):p.t('arpa',i*4+t,m,2.4,.45,.5)
    p.mel('flauta',8,[(0,2),(77,2),(74,3),(0,1)]+[(0,2),(70,1),(74,1),(69,3),(0,1),(0,8),(74,2),(72,2),(76,3),(0,1)],.35,ec=.6)
    p.fin('mus_noche',-24)
    p=Pista(66,4,12)
    for i,c in enumerate(Ac):
        b,q=AC[c]
        for k in range(8):p.t('cspic',i*4+k*.5,(b if b<=43 else b)+(0 if k%4 else 0)+(12 if k in(3,6) else 0),.4,.5 if k%4==0 else .34,.3)
        p.g('marcof',i*4,.6);p.g('marco',i*4+1.75,.4);p.g('marco',i*4+2,.5);p.g('marcos',i*4+3.5,.36)
    p.mel('trompa',0,[(62,3),(64,1),(65,4),(65,3),(64,1),(62,4),(58,3),(60,1),(62,4),(57,6),(0,2),(62,2),(65,2),(64,4),(61,3),(64,1),(57,3),(0,1)],.5,ec=.5)
    p.fin('mus_noche_t',-22)
def frenesi():
    Ac='Am Am F G Am Am F E'.split();p=Pista(150,4,8)
    for i,c in enumerate(Ac):
        b,q=AC[c]
        for k in range(8):
            p.t('cspic',i*4+k*.5,b,.35,.75 if k in(0,3,6) else .5,.15);p.t('vspic',i*4+k*.5,[q[3],q[2],q[3]+0,q[1]+12][k%4]+12,.3,.62 if k in(0,3,6) else .45,.2)
            p.g(['bajo','medio','medio','seco','medio','medio','seco','medio'][k],i*4+k*.5,.72 if k in(0,3,6) else .45)
        for t in (0,1.5,3):
            for k,m in enumerate(q):p.t('cuerda',i*4+t+k*.03,m,.5,.75,.15,.002)
        for t in (1,2,2.5,3):p.g('palmas',i*4+t,.55)
        p.t('bspic',i*4,b-12 if b>40 else b,.5,.8);p.t('bspic',i*4+1.5,b-12 if b>40 else b,.5,.7);p.g('marcof',i*4,.75)
    p.mel('trompa',0,[(69,1.5),(71,1.5),(72,1),(76,4),(77,1.5),(76,1.5),(72,1),(74,4),(69,1.5),(71,1.5),(72,1),(81,4),(77,1.5),(76,1.5),(72,1),(71,2),(68,2)],.7)
    p.fin('mus_frenesi',-18)
def baron():
    Ac='Dm Dm Bb C Dm Dm Gm A Bb C Dm Dm Gm Bb A A'.split();p=Pista(126,4,16)
    for i,c in enumerate(Ac):
        b,q=AC[c];bb=b if b<44 else b-12
        for k in range(8):p.t('cspic',i*4+k*.5,b+(1 if k==7 and c=='Dm' else 0),.35,.78 if k in(0,3,6) else .52,.2);p.t('bspic',i*4+k*.5,bb,.35,.75 if k in(0,3,6) else .45,.15)
        if i>=8:
            for k in range(16):p.t('vspic',i*4+k*.25,q[[1,2,3,2][k%4]]+12,.2,.5 if k%4 else .65,.2,.004)
        for t,v in [(0,.85),(1.5,.6),(3,.7)]+([(3.25,.5),(3.5,.6),(3.75,.7)] if i%4==3 else []):p.t('timbal',i*4+t,bb if bb>=38 else bb+12,1,v,.35)
        for t,g,v in [(0,'marcof',.8),(1,'marcom',.5),(1.5,'marcof',.65),(2.5,'marcos',.55),(3,'marcof',.7),(3.5,'marcom',.5)]:p.g(g,i*4+t,v)
        if i>=8:
            for k,m in zip(('trombon','trombon','trompa'),(q[0]-12 if q[0]>52 else q[0],q[1],q[2])):p.t(k,i*4,m,3.4,.6,.35)
    T=[(57,1),(62,2),(64,1),(65,3),(62,1),(65,1.5),(64,.5),(62,2),(64,3),(60,1),(57,1),(62,2),(65,1),(69,3),(65,1),(67,1.5),(65,.5),(62,2),(61,3),(0,1)]
    U=[(70,2),(69,1),(65,1),(67,2),(64,1),(60,1),(69,3),(65,1),(62,4),(70,1),(69,1),(67,2),(65,1),(67,1),(70,2),(69,4),(61,2),(64,1),(57,1)]
    p.mel('trompa',0,T,.8);p.mel('trombon',0,T,.55,-12);p.mel('trompa',32,U,.85);p.mel('violin',32,U,.7,12)
    p.fin('mus_baron',-18,br=96)
def final():
    p=Pista(76,3,16);arpegio(p,CA,.45);colchon(p,CA,.3);p.mel('cello',0,A1,.55,-12)
    p.mel('flauta',24,A1[18:],.35)
    for i,c in enumerate(CA):p.t('bpizz',i*3,AC[c][0],2,.45)
    p.fin('mus_final',-21)
if __name__=='__main__':
    for n in sys.argv[1:]:globals()[n]()
