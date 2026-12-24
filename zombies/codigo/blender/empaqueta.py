# Junta las fachadas en láminas de 2048 px y escribe la malla ligera del juego
import sys,json,os;sys.path.insert(0,'/root/bk')
import bpy,numpy as np,cv2
from PIL import Image
from calle import lee_exr,srgb,lat,D
EX=float(os.environ.get('EX',1.55));L=2048;PX=80;J=json.load(open('/root/bk/out/malla.json'));O='/root/z2/out/assets/madrid/';os.makedirs(O,exist_ok=True)
def tono(a,ex=EX):
    a=a*ex;a=np.where(a>.7,.7+(1-np.exp(-(a-.7)/.55))*.3,a);return(np.clip(srgb(a),0,1)*255).astype('uint8')
LU=[(x,s) for x,s,on in J['lam'] if on];GL=float(os.environ.get('GL',11));CAL=np.array([1,.62,.3],np.float32)
def farolas(px,ps,ph,n):  # refuerzo del alcance de las farolas
    e=np.zeros(px.shape,np.float32)
    for x,s in LU:
        d=np.stack([x-px,s-ps,4.1-ph],-1);r2=(d**2).sum(-1)+.35;e+=np.clip(d@np.array(n,np.float32),0,None)/r2**1.5*(r2<200)
    return 1+GL*e[...,None]*CAL
def carga(f,F=None):
    a=lee_exr(f);al=a[...,3];c=a[...,:3].copy();v=al>.99
    if not v.all():  # rellena el cielo transparente con el borde más próximo
        c=c/np.maximum(al,1e-3)[...,None];_,lb=cv2.distanceTransformWithLabels((~v).astype('uint8'),cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.nonzero(v);m=np.zeros(lb.max()+1,int);m[lb[ys,xs]]=np.arange(len(ys));k=m[lb];c=c[ys[k],xs[k]]
    if F:
        h,w=c.shape[:2];u,y=np.meshgrid((np.arange(w)+.5)/w*F['W'],(h-np.arange(h)-.5)/PX);c=c*farolas(F['A'][0]+F['d'][0]*u,F['A'][1]+F['d'][1]*u,y,(*F['n'],0))
    return tono(c)
fa=J['fa'];IM={}
for i,F in enumerate(fa):
    f=f'/root/bk/fa/{i}.exr'
    if os.path.exists(f):IM[i]=carga(f,F)
IM['med']=np.clip(carga('/root/bk/fa/med.exr')*np.array([1.08,.99,.87]),0,255).astype('uint8')
ESC={}
for k,im in IM.items():
    if im.shape[1]>L-8:ESC[k]=(L-8)/im.shape[1];IM[k]=cv2.resize(im,(L-8,im.shape[0]),interpolation=cv2.INTER_AREA)
orden=sorted(IM,key=lambda k:-IM[k].shape[0]);capas=[];pos={}
for k in orden:
    im=IM[k];h,w=im.shape[:2];w2,h2=w+8,h+8;ok=False
    for ci,(A,est) in enumerate(capas):
        for e in est:
            if e[1]>=h2 and e[2]+w2<=L:x,y=e[2],e[0];e[2]+=w2;ok=True;break
        if not ok and (est[-1][0]+est[-1][1]+h2<=L):y=est[-1][0]+est[-1][1];est.append([y,h2,w2]);x=0;ok=True
        if ok:break
    if not ok:capas.append((np.zeros((L,L,3),'uint8'),[[0,h2,w2]]));ci=len(capas)-1;A=capas[ci][0];x=y=0
    A=capas[ci][0];A[y:y+h2,x:x+w2]=cv2.copyMakeBorder(im,4,4,4,4,cv2.BORDER_REPLICATE);pos[k]=(ci,x+4,y+4,w,h)
print(len(capas),'láminas')
for i,(A,_) in enumerate(capas):Image.fromarray(A).save(O+f'../../../lam{i}.png');
P=[];U=[];K=[];N=[]
def quad(ps,uv,k,n=None):  # ps en (x,s,h)
    q=np.array([(x,h,-s) for x,s,h in ps],float);nn=np.cross(q[1]-q[0],q[2]-q[0]);nn=nn/(np.linalg.norm(nn) or 1)
    for t in((0,1,2),(0,2,3)):
        for i in t:P.append(q[i]);U.append(uv[i]);N.append(nn);K.append(k)
def uvde(k,F,u,h,px=PX):ci,x,y,w,hh=pos[k];return((x+np.clip(u*px*ESC.get(k,1),.5,w-.5))/L,1-(y+np.clip(hh-h*px,.5,hh-.5))/L,ci)
for i,F in enumerate(fa):
    if i not in pos:continue
    A,d,n=map(np.array,(F['A'],F['d'],F['n']))
    for p,k,uv in F['j']:
        uv=uv or [(a,b) for a,b,_ in p];quad([(*(A+d*u+n*o),h) for u,h,o in p],[uvde(i,F,*q) for q in uv],k)
    if F['est'].startswith(('casa','antigua')):  # remate del tejado
        h=F['H']-(.15 if F['est'][0]=='c' else 0);w=F['W'];c=uvde(i,F,w/2,h+.45);Z=lambda u,y,o:(*(A+d*u+n*o),y)
        for u in(0,w):quad([Z(u,h-.05,.4),Z(u,h+.2,.5),Z(u,h+.64,-.6),Z(u,h-.05,-.6)],[c]*4,.55)
        quad([Z(0,h+.65,-.6),Z(w,h+.65,-.6),Z(w,h-.1,-3),Z(0,h-.1,-3)],[c]*4,.6)
cand={};[cand.setdefault(F['f'],[]).append(i) for i,F in enumerate(fa) if i in pos and F['W']>7]
POL=[np.array(b['p'],np.float32).reshape(-1,1,2) for b in D['edif']]
def abierto(q,m,a,c):
    d=(c-a)/np.hypot(*(c-a));n=np.array([d[1],-d[0]]);return not any(cv2.pointPolygonTest(P0,tuple(map(float,m+n*r)),False)>=0 for r in(1,3.5) for P0 in POL)
for q in J['otros']:
    b=D['edif'][q['bi']];a,c=np.array(q['a']),np.array(q['c']);w=np.hypot(*(c-a));f=q['f'];m=(a+c)/2
    if abs(m[0]-lat(m[1]))>70 or not -60<m[1]<400:continue
    H=3.7+(f-1)*3 if f>1 else 3.6;y0=0 if not q['v'] else min(H,3.7+(q['v']-1)*3-.2)
    if y0>=H:continue
    p=np.array(b['p']).reshape(-1,2);cara=any(b['m'][j] and np.allclose((p[j]+p[(j+1)%len(p)])/2,m,atol=.06) for j in range(len(p)))
    if (cara or abierto(q,m,a,c)) and w>5 and f in cand and y0==0:
        k=cand[f][(q['bi']*5+int(w))%len(cand[f])];W=fa[k]['W'];n=max(1,round(w/W))
        for t in range(n):
            e=w/n;r=1 if e/W>.6 else e/W;g=[a+(c-a)*t/n,a+(c-a)*(t+1)/n];quad([(*g[0],0),(*g[1],0),(*g[1],H),(*g[0],H)],[uvde(k,0,u,h) for u,h in((0,0),(W*r,0),(W*r,H),(0,H))],.9)
    else:
        MW=pos['med'][3]/48;n=max(1,int(np.ceil(w/MW)));MH=pos['med'][4]/48-.8
        for t in range(n):g=[a+(c-a)*t/n,a+(c-a)*(t+1)/n];quad([(*g[0],y0),(*g[1],y0),(*g[1],H),(*g[0],H)],[uvde('med',0,u,h,48) for u,h in((0,min(y0,MH)),(w/n,min(y0,MH)),(w/n,min(H,MH)),(0,min(H,MH)))],.85)
P,U,K,N=(np.array(v,np.float32) for v in(P,U,K,N));
# por tramos de 40 m para no dibujar lo que queda atrás
cx=P.reshape(-1,6,3)[:,:,2].mean(1);o=np.argsort(np.floor(-cx/40),kind='stable');tr=np.floor(-cx/40)[o];ix=(o[:,None]*6+np.arange(6)).ravel();P,U,K,N=P[ix],U[ix],K[ix],N[ix]
tramos=[];[tramos.append([int(np.searchsorted(tr,v))*6,int((tr==v).sum())*6]) for v in np.unique(tr)]
V=len(P);pv=np.round(P*100).astype(np.int16) if np.abs(P).max()<327 else None
u16=np.round(np.clip(U[:,:2],0,1)*65535).astype(np.uint16);k8=np.stack([np.clip(K*200,0,255),U[:,2]],1).astype(np.uint8);n8=np.round(N*127).astype(np.int8)
print('triángulos',V//3,'tramos',len(tramos),'max',np.abs(P).max())
with open(O+'malla.bin','wb') as f:f.write(P.astype(np.float32).tobytes() if pv is None else P.astype(np.float32).tobytes());f.write(u16.tobytes());f.write(k8.tobytes());f.write(n8.tobytes())
json.dump(dict(v=V,tramos=tramos,capas=len(capas),lam=J['lam'],arb=J['arb'],ban=[[round(float(v),2) for v in (*(np.array(F['A'])+np.array(F['d'])*F['W']*(.06 if i%4 else .94)),*F['n'])] for i,F in enumerate(fa) if F['W']>7 and i%2==0]),open(O+'malla.json','w'))
s=[]
for k in range(3):
    a=lee_exr(f'/root/bk/fa/suelo{k}.exr')[...,:3];gx,gs=np.meshgrid((np.arange(a.shape[1])+.5)/16-22,80+k*140-(np.arange(a.shape[0])+.5)/16);s.append(tono(a*farolas(gx,gs,np.zeros_like(gx),(0,0,1))))
while len(s)<3:s.append(s[-1])
s=[cv2.GaussianBlur(a,(0,0),1.1) for a in s];Image.fromarray(np.concatenate(s,1)).save(O+'suelo.jpg',quality=90);print('suelo',np.concatenate(s,1).shape)
