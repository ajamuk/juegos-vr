import numpy as np
from PIL import Image
from scipy import ndimage as nd
rng=np.random.RandomState(3);N=512
def tn(f,o=5,seed=0,fy=None): # ruido fractal que se repite sin costuras
    r=np.random.RandomState(seed);s=0;a=1;t=0;fy=fy or f
    for i in range(o):
        g=r.rand(fy*2**i,f*2**i);y=np.arange(N)*fy*2**i/N;x=np.arange(N)*f*2**i/N
        if f*2**i>N: break
        Y,X=np.meshgrid(y,x,indexing='ij');s=s+a*nd.map_coordinates(g,[Y,X],order=1,mode='grid-wrap');t+=a;a*=.55
    s/=t;return (s-s.min())/(s.max()-s.min())
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rgb=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
def pal(t,*c):
    k=len(c)-1;t=np.clip(t,0,.9999)*k;i=t.astype(int);f=(t-i)[...,None];c=np.array([rgb(x) for x in c]);return c[i]*(1-f)+c[i+1]*f
def lit(c,h,k): # relieve horneado: luz desde arriba a la izquierda
    g=(np.roll(h,1,0)-np.roll(h,-1,0))+.6*(np.roll(h,1,1)-np.roll(h,-1,1));return c*np.clip(1-g*k,.35,1.7)[...,None]
Y,X=np.mgrid[0:N,0:N]/N;fine=rng.rand(N,N);fg=nd.gaussian_filter(fine,.7,mode='wrap');fg=(fg-fg.min())/(fg.max()-fg.min())
def cells(nx,ny,off=.5,seed=1):
    y=Y*ny;r=y.astype(int);x=(X*nx+off*(r%2))%nx;c=x.astype(int);R=np.random.RandomState(seed).rand(ny,nx+1)[r,c];return x-c,y-r,R
crack=lambda f,s,w:ss(w,0,np.abs(tn(f,5,s)-.5))
L=[]
# 0 asfalto
h=fg*.7+tn(40,3,2)*.3;c=pal(.35*tn(5,5,4)+.65*fg,'#1f2022','#3c3d3f','#5b5b59');cr=crack(4,9,.012)*ss(.45,.6,tn(3,3,8));c=lit(c,h,1.2)*(1-.75*cr)[...,None];c=c*(1-.35*ss(.6,.75,tn(3,4,12)))[...,None];L.append(c)
# 1 revoque desconchado
t=tn(4,6,21);p=ss(.62,.65,t+fg*.06);c=pal(tn(6,6,22),'#8f8878','#b8b09c','#cfc7b2');u,v,R=cells(8,20,seed=5);br=pal(R,'#6e3a2a','#8a4d38')*np.where((u<.06)|(v<.12),.55,1)[...,None];c=c*(1-p)[...,None]+br*p[...,None];st=tn(24,3,23,2)*ss(.0,1,1-Y);c*=(1-.4*ss(.5,.8,st))[...,None];L.append(lit(c,(1-p)*.4+fg*.12,1.1))
# 2 ladrillo
u,v,R=cells(6,16,seed=6);mo=(u<.05)|(v<.12);c=pal(R*.7+fg*.3,'#54281f','#7a3d2d','#8f5641');c=np.where(mo[...,None],rgb('#77706a')*(.7+.4*fg[...,None]),c)*(.6+.6*tn(5,5,31))[...,None];L.append(lit(c,np.where(mo,0,.35)+fg*.15,1))
# 3 tejas
u,v,R=cells(9,10,seed=7);c=pal(R*.6+tn(8,4,33)*.4,'#3f2620','#6b3b2d','#7d5442');h=np.sqrt(np.clip(1-(2*u-1)**2,0,1))*.6+v*.7;c=c*(.35+.65*ss(0,.25,v))[...,None]*(.55+.55*np.sqrt(np.clip(1-(2*u-1)**2,0,1)))[...,None];c=c*(1-.5*ss(.55,.7,tn(5,5,34)))[...,None]+rgb('#3a4028')*(.5*ss(.55,.7,tn(5,5,34)))[...,None];L.append(c*(.8+.4*fg)[...,None])
# 4 tablas
n=8;x=X*n;i=x.astype(int);R=np.random.RandomState(8).rand(n)[i];g=tn(64,3,41,3)*.6+tn(16,3,42,2)*.4;c=pal(g*.7+R*.3,'#3b2f26','#6d5a47','#9a876d');c=np.where(((x-i)<.05)[...,None],c*.2,c);L.append(lit(c,g*.5,1)*(.7+.5*tn(4,4,43))[...,None])
# 5 corteza
g=1-np.abs(tn(14,4,51,3)-.5)*3;c=pal(np.clip(g*.8+fg*.2,0,1),'#5d4d3f','#43362c','#1c1613')[...,:];L.append(lit(c,-g,.9))
# 6 suelo: tierra y hierba seca
a=tn(6,6,61);b=tn(90,2,62,30);c=pal(a*.5+fg*.5,'#2a241a','#463b29','#5f5138');gr=pal(b,'#2c3018','#4d4f28','#76703f');k=ss(.4,.6,a+(b-.5)*.4);c=c*(1-k)[...,None]+gr*k[...,None];L.append(lit(c,fg*.5+b*.6,1.1))
# 7 hormigón
c=pal(tn(5,6,71)*.7+fg*.3,'#5f5e5a','#85837c','#a19e94');c*=(1-.6*crack(3,72,.008))[...,None]*(1-.35*ss(.5,.8,tn(20,3,73,2)))[...,None];L.append(lit(c,fg*.4,1))
# 8 chapa oxidada (clara, para teñir)
t=tn(5,6,81);k=ss(.55,.68,t+fg*.05);c=pal(fg*.3+tn(4,4,82)*.7,'#9a9a98','#c2c2be','#d6d6d0');c=c*(1-k)[...,None]+pal(tn(12,4,83),'#3a1c10','#7a3b1c','#a0603a')*k[...,None];c*=(1-.4*ss(.55,.8,tn(30,3,84,2)))[...,None];L.append(lit(c,-k*.2+fg*.1,1))
# 9 piedra con musgo
t=tn(5,6,91);c=pal(t*.6+fg*.4,'#55564f','#7d7e78','#9b9c94');k=ss(.55,.75,tn(4,5,92));c=c*(1-k*.7)[...,None]+pal(fg,'#2f3a20','#4f5a30')*(k*.7)[...,None];L.append(lit(c,t*.8+fg*.3,1.3))
A=np.concatenate(L,0);A=A/np.array([1]);Image.fromarray((np.clip(A,0,1)*255).astype(np.uint8)).save('out/tex.jpg',quality=82)
hN=(fg*.6+tn(40,3,2)*.4)*2.2;nx=np.roll(hN,1,1)-np.roll(hN,-1,1);ny=np.roll(hN,-1,0)-np.roll(hN,1,0);l=np.sqrt(nx**2+ny**2+1);Image.fromarray(((np.stack([nx/l,ny/l,1/l],-1)*.5+.5)*255).astype(np.uint8)).save('out/asfalto_n.jpg',quality=80)
# cielos
W,H=2048,1024;lon=(np.arange(W)+.5)/W*2*np.pi;lat=np.pi/2-(np.arange(H)+.5)/H*np.pi;LO,LA=np.meshgrid(lon,lat);D=np.stack([np.cos(LA)*np.cos(LO),np.sin(LA),np.cos(LA)*np.sin(LO)],-1);lt=np.random.RandomState(4).rand(24,24,24)
def f3(p,o=6):
    s=0;a=1;t=0
    for i in range(o): s=s+a*nd.map_coordinates(lt,((p*2**i+i*5.1).reshape(-1,3)).T,order=1,mode='grid-wrap').reshape(p.shape[:2]);t+=a;a*=.52
    return s/t
el=np.maximum(D[...,1],.03);pl=np.stack([D[...,0]/(el+.12),np.zeros_like(el),D[...,2]/(el+.12)],-1);cl=f3(pl*.9+3);cl2=f3(pl*2.3+9,5)
mdir=np.array([.62,.42,-.66])  # la luna, hacia delante a la derecha (-Z)
mdir/=np.linalg.norm(mdir);md=D@mdir;stars=(rng.rand(H,W)>.9992)*rng.rand(H,W)
SK=[('pueblo','#10131f','#3b3340','#a8623a','#241d20','#c98a5a',.52,.35),('bosque','#04070d','#0d1822','#22343f','#141d25','#6f8ea0',.5,1.),('cementerio','#0a0e0d','#1c2622','#4a5a50','#27302b','#8fa396',.44,.8),('ciudad','#0a080c','#271c1f','#7a3c22','#1b1517','#8a5a44',.5,.4),('base','#17130f','#4a3a28','#a88450','#2c251c','#c9a878',.42,.3)]
for n,zen,mid,hor,cd,cl_l,cov,mo in SK:
    e=np.clip(D[...,1],0,1);c=pal(np.clip(e*1.9,0,1)**.55,hor,mid,zen);c=c+(stars*ss(.1,.5,e)*.9)[...,None]
    moon=ss(.99955,.99975,md);c=c+(moon[...,None]*np.array([1,.95,.85])*(.75+.25*cl2[...,None]))+(np.exp((md-1)*60)[...,None]*np.array([.7,.75,.8])*.35*mo+np.exp((md-1)*9)[...,None]*rgb(cl_l)*.25)
    k=ss(cov-.08,cov+.16,cl)*ss(.02,.16,e);th=ss(cov,cov+.3,cl2*.5+cl*.5);cc=rgb(cl_l)*(1-th[...,None])*.75+rgb(cd)*th[...,None];cc=cc*(.55+.9*np.exp((md[...,None]-1)*3)*(.5+mo*.5)+.25*(1-e[...,None]));c=c*(1-k*.93)[...,None]+cc*(k*.93)[...,None]
    az=LO;
    for j,(hh,dk) in enumerate([(.075,.55),(.045,.3)]):
        r=np.random.RandomState(j+len(n));ridge=hh*(.55+.5*np.sin(az*3+j*2+len(n))*.5+.35*np.sin(az*7+j)+.15*np.sin(az*17+j*3));tr=nd.zoom(r.rand(1,700),(1,W/700),order=1)[:,:W]*.012+(rng.rand(1,W)*.004 if n=='bosque' else 0)
        k=ss(.003,-.001,LA-(ridge+tr));cc=rgb(hor)*(1-dk)*.45+rgb(cd)*dk;c=c*(1-k)[...,None]+cc*k[...,None]
    g=ss(.035,-.03,LA);fogc=(rgb(hor)*.35+rgb(mid)*.65);c=c*(1-g)[...,None]+fogc*g[...,None];Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save(f'out/cielo_{n}.jpg',quality=78);print(n,'#%02x%02x%02x'%tuple((fogc*255).astype(int)))
