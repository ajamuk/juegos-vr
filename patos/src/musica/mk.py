# Prepara los sonidos del juego: recorta, mezcla por capas, iguala volumen y guarda en Opus
import numpy as np,subprocess,os,sys
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from g import load,B
SR=48000;rng=np.random.default_rng(7);O='out/';F='/home/user/robj1925/free-sfx-library/sounds/'
LV=F+'lavender-cc0-sounds/'
def flt(x,f,k,o=2):return sosfilt(butter(o,f,k,fs=SR,output='sos'),x,axis=0)
def db(d):return 10**(d/20)
def fade(x,a=.002,b=.05):
    x=x.copy();n=max(1,int(a*SR));m=max(1,int(b*SR));w=np.ones(len(x));w[:n]=np.linspace(0,1,n);w[-m:]*=np.linspace(1,0,m)**1.5;return x*(w[:,None] if x.ndim>1 else w)
def cut(p,t,d,ch=1,a=.003,b=.05,hp=60):
    x=load(p,ch=ch);x=x if ch>1 else x[:,0];return fade(flt(x[int(t*SR):int((t+d)*SR)],hp,'hp'),a,b)
def rs(x,r):# cambia tono (r>1 agudo)
    n=int(len(x)/r);i=np.arange(n)*r;f=lambda c:np.interp(i,np.arange(len(c)),c);return np.stack([f(x[:,k]) for k in range(x.shape[1])],1) if x.ndim>1 else f(x)
def mix(*L):
    n=max(int(t*SR)+len(x) for x,g,t in L);c=max(x.ndim for x,_,_ in L);y=np.zeros((n,2) if c>1 else n)
    for x,g,t in L:
        x=x[:,None].repeat(2,1) if c>1 and x.ndim<2 else x;i=int(t*SR);y[i:i+len(x)]+=x*db(g)
    return y
def loud(x,win=.05):# nivel del tramo más fuerte
    m=x if x.ndim<2 else x.mean(1);n=int(win*SR);e=np.convolve(m**2,np.ones(n)/n,'same') if len(m)<SR*30 else m**2;return 10*np.log10(e.max()+1e-12)
def put(n,x,lv=-14,pk=-1,br=64):
    x=x*db(lv-loud(x));p=abs(x).max();lim=db(pk)
    if p>lim: # recorta los picos con una curva suave
        k=.6*lim;a=abs(x);x=np.where(a>k,np.sign(x)*(k+(lim-k)*np.tanh((a-k)/(lim-k))),x)
    ch=x.shape[1] if x.ndim>1 else 1
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac',str(ch),'-i','-','-c:a','libopus','-b:a',f'{br}k',O+n+'.ogg'],input=x.astype('<f4').tobytes(),check=True)
    print(n,f'{len(x)/SR:.2f}s',ch,f'{os.path.getsize(O+n+".ogg")/1024:.0f}K')
def nz(d,ch=1):return rng.standard_normal((int(d*SR),ch) if ch>1 else int(d*SR))
def env(n,a,d):t=np.arange(n)/SR;return np.minimum(t/a,1)*np.exp(-t/d)
