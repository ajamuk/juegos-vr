# instrumentos: carga las muestras, mide la afinación real y las deja listas para tocar
import numpy as np,glob,os,re,pickle
from mk import *
V='/home/user/sgossner/vsco-2-ce/';C='/home/user/sgossner/vcsl/'
DIR=dict(violin=V+'Strings/Violin Section/susVib',viola=V+'Strings/Viola Section/susvib',cello=V+'Strings/Cello Section/susvib',cspic=V+'Strings/Cello Section/spic',vspic=V+'Strings/Violin Section/Spic',bpizz=V+'Strings/Solo Contrabass/Pizz',bspic=V+'Strings/Solo Contrabass/Spic',trompa=V+'Brass/F Horn/sus',trombon=V+'Brass/Tenor Trombone/sus',oboe=V+'Woodwinds/Oboe/Vib',flauta=V+'Woodwinds/Flute/susvib',timbal=V+'Percussion/Timpani',arpa=C+'Chordophones/Composite Chordophones/Folk Harp',cuerda=C+'Chordophones/Composite Chordophones/Strumstick/Finger',pico=C+'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib',picoa=C+'Aerophones/Edge-blown Aerophones/Baroque Alto Recorder/SusVib')
NOM=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def tono(x,g=None):# frecuencia por autocorrelación; con g busca cerca de octavas del nombre
    i=int(np.argmax(np.convolve(x**2,np.ones(2400),'same')));s=x[i+2400:i+2400+16384]
    if len(s)<8192:s=x[i:i+16384]
    s=s*np.hanning(len(s));S=np.fft.rfft(s,65536*2);ac=np.fft.irfft(abs(S)**2);ac/=ac[0]+1e-12;best=None
    c=[]
    for o in (-24,-12,0,12,24):
        f=440*2**((g+o-69)/12)
        if not 25<f<4500:continue
        a,b=int(SR/f/1.045),int(SR/f*1.045)+2;k=a+int(np.argmax(ac[a:b]));d=ac[k-1]-2*ac[k]+ac[k+1];p=k+(.5*(ac[k-1]-ac[k+1])/d if d else 0);c.append((ac[k],SR/p,o))
    m=max(v for v,_,_ in c);ok=[q for q in c if q[0]>m*.9];return max(ok,key=lambda q:q[1]) # la más aguda de las que casan es la fundamental
def banco(n):
    p=f'mus/{n}.pkl'
    if os.path.exists(p):return pickle.load(open(p,'rb'))
    R=[]
    for f in sorted(glob.glob(glob.escape(DIR[n])+'/*.wav')):
        b=os.path.basename(f);m=re.search(r'_([A-G])(#?)(-?\d)_',b);v=re.search(r'_vl?(\d)',b);v=int(v[1]) if v else 1
        x=load(f,ch=2);mo=x.mean(1);e=abs(mo);i=int(np.argmax(e>e.max()*.04));x=x[max(0,i-240):i+SR*7]
        if m:g=NOM[m[1]]+(1 if m[2] else 0)+12*(int(m[3])+1)
        elif n=='timbal':g=45
        else:continue
        r=tono(x.mean(1),g);R.append(dict(f=b,x=x.astype('f4'),g=g,hz=r[1],mid=69+12*np.log2(r[1]/440),o=r[2],q=r[0],v=v,l=loud(x,.2)))
    pickle.dump(R,open(p,'wb'));return R
if __name__=='__main__':
    import sys
    for n in sys.argv[1:]:
        R=banco(n);from collections import Counter
        print(n,len(R),'octavas',dict(Counter(r['o'] for r in R)),'rango %.0f-%.0f'%(min(r['mid'] for r in R),max(r['mid'] for r in R)),'desvío max cts',round(max(abs((r['mid']-r['g']-r['o'])*100) for r in R)),'capas',dict(Counter(r['v'] for r in R)),[(r['f'][-24:-4],r['o'],round(r['q'],2)) for r in R if r['o']!=Counter(q['o'] for q in R).most_common(1)[0][0]][:5])
