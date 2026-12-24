import numpy as np, json, sys
from scipy import ndimage as nd
from PIL import Image
from mh import *
N=1024
V0,VT,F=load();SK=json.load(open(R+'rigs/default.mhskel'));W=json.load(open(R+'rigs/default_weights.mhw'))['weights']
rng=np.random.RandomState(7);LAT=[rng.rand(32,32,32).astype(np.float32) for _ in range(6)]
def noise(p,f,k=0,oct=1):
    o=0;a=1;s=0
    for i in range(oct):
        q=(p*f*2**i+k*7.31+i*3.7);o=o+a*nd.map_coordinates(LAT[(k+i)%6],q.reshape(-1,3).T,order=1,mode='grid-wrap').reshape(p.shape[:-1]);s+=a;a*=.5
    return o/s
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a+(np.asarray(b)-a)*t[...,None]
def rgb(h):return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
# ---- huesos
BN=['hips','spine','chest','head','jaw','armL','foreL','handL','armR','foreR','handR','thighL','shinL','footL','thighR','shinR','footR'];PAR=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
def bmap(n):
    s='L' if n.endswith('.L') else 'R';b=n.split('.')[0]
    if b in('root','spine05') or b.startswith('pelvis'): return 'hips'
    if b in('spine04','spine03'): return 'spine'
    if b.startswith(('upperarm',)): return 'arm'+s
    if b.startswith('lowerarm'): return 'fore'+s
    if b.startswith(('wrist','finger','metacarpal')): return 'hand'+s
    if b.startswith('upperleg'): return 'thigh'+s
    if b.startswith('lowerleg'): return 'shin'+s
    if b.startswith(('foot','toe')): return 'foot'+s
    if b in('spine01','spine02') or b.startswith(('clavicle','shoulder','breast')): return 'chest'
    if b.startswith(('jaw','tongue','oris06','oris07','special04','oris02','oris01')) and b not in('oris06',): return 'jaw'
    return 'head'
WM=np.zeros((len(V0),17))
for n,l in W.items():
    a=np.array(l);WM[a[:,0].astype(int),BN.index(bmap(n))]+=a[:,1]
for gname,b in [('helper-lower-teeth','jaw'),('helper-tongue','jaw'),('helper-upper-teeth','head'),('helper-l-eye','head'),('helper-r-eye','head')]:
    ix=np.unique([q[0]-1 for f in F[gname] for q in f]);WM[ix]=0;WM[ix,BN.index(b)]=1
hx=np.unique([q[0]-1 for f in F['helper-hair'] for q in f]);WM[hx]=0;t=ss(5.6,6.6,V0[hx,1]);WM[hx,3]=t;WM[hx,2]=1-t
WM/=np.maximum(WM.sum(1,keepdims=True),1e-6)
def J(v,name,end='head'): return v[SK['joints'][SK['bones'][name][end]]].mean(0)
ORG={'hips':'spine05','spine':'spine04','chest':'spine02','head':'neck01','jaw':'jaw','arm':'upperarm01.','fore':'lowerarm01.','hand':'wrist.','thigh':'upperleg01.','shin':'lowerleg01.','foot':'foot.'}
GR=['body','helper-l-eye','helper-r-eye','helper-upper-teeth','helper-lower-teeth','helper-tongue']
def topo(hair):
    T=[];G=[]
    for i,g in enumerate(GR+(['helper-hair'] if hair else [])):
        t=tris(F[g])
        if g=='helper-hair': t=[q for q in t if not (np.mean([V0[a][2] for a,_ in q])>.95 and abs(np.mean([V0[a][0] for a,_ in q]))<.85)]
        T+=t;G+=[i]*len(t)
    return np.array(T),np.array(G)
def raster(U,T):
    tid=-np.ones((N,N),int);B=np.zeros((N,N,3),np.float32)
    a=U*N
    for i,t in enumerate(a):
        x0,y0=np.floor(t.min(0)-.5).astype(int);x1,y1=np.ceil(t.max(0)+.5).astype(int)
        x0=max(x0,0);y0=max(y0,0);x1=min(x1,N);y1=min(y1,N)
        if x1<=x0 or y1<=y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
        d=(t[1,0]-t[0,0])*(t[2,1]-t[0,1])-(t[2,0]-t[0,0])*(t[1,1]-t[0,1])
        if abs(d)<1e-9: continue
        b1=((X-t[0,0])*(t[2,1]-t[0,1])-(t[2,0]-t[0,0])*(Y-t[0,1]))/d;b2=((t[1,0]-t[0,0])*(Y-t[0,1])-(X-t[0,0])*(t[1,1]-t[0,1]))/d
        m=(b1>=-.02)&(b2>=-.02)&(b1+b2<=1.02)
        s=np.s_[y0:y1,x0:x1];tid[s][m]=i;B[s][m]=np.stack([1-b1-b2,b1,b2],-1)[m]
    return tid,B
def vnorm(v,T):
    n=np.zeros_like(v);f=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
ARM=np.isin(range(17),[5,6,7,8,9,10])
SHO=np.array([1.75,5.05,.3]);AD=np.array([2.3,-2.9,.9]);AD/=np.linalg.norm(AD)
def regions(p,arm,c,q):   # p: posición en el cuerpo neutro; q: posición real para el ruido
    ax=np.abs(p[...,0]);s=p.copy();s[...,0]=ax;al=(s-SHO)@AD
    n=noise(q,3,1,3)-.5;n2=noise(q,9,2,2)-.5;e=n*.7+n2*.35;tr=c.get('roto',.5)
    y=p[...,1];front=ss(.2,1,p[...,2])
    body=np.minimum(c['cuello']-front*.35*np.exp(-(ax/.9)**2)*c.get('escote',1)-y,y-c['bajo'])
    if c.get('tirantes'): body=np.minimum(body,1.35-ax+np.clip(4.2-y,0,3)*.6)
    sl=c['manga']-al
    sh=np.where(arm>.5,sl,np.minimum(body,np.where(ax>1.4,sl+.2,9)))+e*tr*1.2 if c['manga']>-5 else np.full(y.shape,-9.)
    if c['manga']>-5: sh=np.minimum(sh,(c.get('agujeros',.62)-noise(q,2.1,3,3))*6)
    pa=np.where(arm>.5,-9,np.minimum(c['cintura']-y,y-c['pernera']))+e*tr*.9*(y<-1)
    pa=np.minimum(pa,np.where(y<0,(c.get('agujerosP',.7)-noise(q,1.9,4,3))*6,9))
    zp=np.where(arm>.5,-9,-7.15-y) if c.get('zapatos',1) else np.full(y.shape,-9.)
    return sh,pa,zp
def make(name,c):
    c.setdefault('pelo','corto');T,G=topo(c['pelo']=='largo');T0=T[:,:,0];T1=T[:,:,1]
    v=V0.copy();sx=c['sexo']
    for t,w in {**{f'macrodetails/caucasian-{sx}-{c["edad"]}':1,f'macrodetails/universal-{sx}-{c["edad"]}-{c["musculo"]}muscle-{c["peso"]}weight':1},**c['t']}.items():
        for tt in ([t.replace('*',k) for k in('l','r')] if '*' in t else [t.replace('#',k) for k in('left','right')] if '#' in t else [t]):
            i,d=target(tt);v[i]+=d*w
    # dedos en garra
    for S,sg in(('L',1),('R',-1)):
        w0=J(v,'wrist.'+S);fd=J(v,'finger3-1.'+S)-w0;fd/=np.linalg.norm(fd);side=J(v,'finger2-1.'+S)-J(v,'finger5-1.'+S);side/=np.linalg.norm(side)
        for k in range(1,6):
            for j in range(1,4):
                b=f'finger{k}-{j}.{S}';o=J(v,b);an=np.radians((18 if k==1 else 26)+((k*37+j*11)%13)-6)*c.get('garra',1)*-sg
                idx=np.unique(np.concatenate([[x[0] for x in W[f'finger{k}-{m}.{S}']] for m in range(j,4)]).astype(int));wt=np.zeros(len(v))
                for m in range(j,4):
                    a=np.array(W[f'finger{k}-{m}.{S}']);wt[a[:,0].astype(int)]+=a[:,1]
                p=v[idx]-o;ca,sa=np.cos(an),np.sin(an);r=p*ca+np.cross(side,p)*sa+np.outer(p@side,side)*(1-ca);v[idx]+=(r-p)*np.minimum(wt[idx],1)[:,None]
                js=[x for m in range(j,4) for e in('head','tail') for x in SK['joints'][SK['bones'][f'finger{k}-{m}.{S}'][e]]]
    armv=(WM[:,ARM].sum(1));nr=vnorm(v,T0)
    # ropa y pelo con volumen
    sh,pa,zp=regions(V0,armv,c,v);body=np.zeros(len(v),bool);body[np.unique(T0[G==0])]=1
    fold=noise(v,2.2,5,2)-.45
    off=ss(-.05,.12,sh)*(.12+.22*fold*(1))*c.get('holgura',1)+ss(-.05,.12,pa)*(.1+.16*fold+.16*ss(-2,-6.5,V0[:,1]))+ss(0,.1,zp)*.12
    scalp=(V0[:,1]>7.25+.75*ss(.3,1.35,V0[:,2]))&(armv<.1)&~((np.abs(V0[:,0])>.74)&(V0[:,1]<7.75));
    off+=np.where(scalp,{'corto':.12,'largo':.1,'calvo':0}[c.get('pelo','corto')]*(.6+noise(v,5,2,2)),0)
    if c.get('chaleco'):
        ch=(armv<.3)*ss(1.0,1.2,V0[:,1])*ss(5.35,5.1,V0[:,1])*ss(1.75,1.5,np.abs(V0[:,0]));off+=ch*.33
    v+=nr*(off*body)[:,None]
    nr=vnorm(v,T0);lo=v[np.unique(T0[G==0]),1].min();v[:,1]-=lo;org={}
    for i,b in enumerate(BN):
        k=b.rstrip('LR') if b[-1] in 'LR' else b;k2=ORG[k]+(b[-1] if b[-1] in 'LR' and k!=b else '')
        org[b]=(J(v,k2)).tolist()
    tail={'hand':'finger3-1.','arm':None}
    # ---- textura
    tid,B=RAS.setdefault(c.get('pelo')=='largo',None) or raster(VT[T1],T);RAS[c.get('pelo')=='largo']=(tid,B)
    m=tid>=0;t=np.where(m,tid,0);ip=lambda a:(a[T0[t]]*B[...,None]).sum(2)
    P=ip(v);P0=ip(V0);Nn=ip(nr);Nn/=np.maximum(np.linalg.norm(Nn,axis=2,keepdims=True),1e-6);A=ip(armv[:,None])[...,0];g=G[t];bodyT=g==0
    n1=noise(P,2.2,0,4);n2=noise(P,7,1,3);n3=noise(P,26,2,2);n4=noise(P,60,3,1)
    pal=c['piel'];C=mix(mix(np.broadcast_to(rgb(pal[0]),P.shape).copy(),rgb(pal[1]),ss(.38,.66,n1)),rgb(pal[2]),ss(.52,.75,n2)*.6)
    vein=1-np.abs(noise(P+.25*(noise(P,4,5)[...,None]),3.6,4,2)-.5)*14;C=mix(C,rgb('#3b3f55'),np.clip(vein,0,1)*.42)
    C*=(.8+.4*n3)[...,None];H=(n3-.5)*.012+(n4-.5)*.006+np.clip(vein,0,1)*.012
    x,y,z=P0[...,0],P0[...,1],P0[...,2];ax=np.abs(x)
    d=lambda cx,cy,cz,sx,sy=None,sz=None:np.sqrt(((x-cx)/sx)**2+((y-cy)/(sx if sy is None else sy))**2+((z-cz)/(sx if sz is None else sz))**2)
    eye=np.minimum(d(.31,7.27,1.35,.36,.26,.5),d(-.31,7.27,1.35,.36,.26,.5));C=mix(C,rgb('#2a1517'),ss(1.25,.45,eye)*.8*bodyT)
    lip=d(0,6.62,1.5,.42,.2,.6);C=mix(C,rgb('#3a0d0c'),ss(1.2,.5,lip)*.85*bodyT)
    ear=ss(1.0,.7,np.minimum(d(.85,7.1,.45,.3,.4,.4),d(-.85,7.1,.45,.3,.4,.4)));C=mix(C,rgb('#5a3a3a'),ear*.4*bodyT)
    hand=ss(5.0,6.1,(np.stack([ax,y,z],-1)-SHO)@AD+.3)*(A>.5);C=mix(C,rgb('#2b211c'),hand*(.35+.5*n2))
    # heridas abiertas
    def wound(w,edge='#4a1512',meat='#6d0f0c',deep='#1d0404'):
        nonlocal C,H
        w=w+(n2-.5)*.9+(n3-.5)*.35;C=mix(C,rgb('#8a7a4a'),ss(1.5,1.05,w)*.35);C=mix(C,rgb(edge),ss(1.25,.95,w));C=mix(C,rgb(meat),ss(1,.8,w)*(.6+.5*n3));C=mix(C,rgb(deep),ss(.65,.25,w)*.8);H+=-.05*ss(1.05,.75,w)+.03*(n3-.5)*ss(1,.8,w)*2
    for w in c['heridas']: wound(np.where(bodyT,d(*w),9))
    # pelo
    if c.get('pelo','corto')!='calvo':
        hl=ss(-.12,.1,y-(7.25+.75*ss(.3,1.35,z))+(n2-.5)*.7)*(ear<.3)*(ax<1.05)*(A<.1);st=noise(P*np.array([5,1.1,5]),4,1,2);hc=rgb(c.get('cpelo','#2b221b'))
        C=C*(1-hl*bodyT)[...,None]+(hc*(.35+1.3*st)[...,None])*(hl*bodyT)[...,None];H=H*(1-hl)+hl*(st-.5)*.14
        if c['pelo']=='largo':
            hh=g==6;C=np.where(hh[...,None],hc*(.25+1.5*st)[...,None],C);H=np.where(hh,(st-.5)*.18,H)
    # ropa
    sh,pa,zp=regions(P0,A,c,P);sh=np.where(bodyT,sh,-9);pa=np.where(bodyT,pa,-9);zp=np.where(bodyT,zp,-9);cloth=np.zeros(P.shape[:2])
    rid=lambda f,k,s:1-np.abs(noise(P*np.array(s),f,k,2)-.5)*5
    def wear(mask,col,kind):
        nonlocal C,H,cloth
        k=ss(-.02,.03,mask);edge=ss(.25,.0,mask)*k;b=np.broadcast_to(rgb(col),P.shape).copy()
        if kind=='cuadros':
            u=np.arctan2(x,z-.2)*1.6 if 0 else x;s1=ss(.35,.5,np.abs(((P[...,1]*1.15)%1)-.5)*2*.62);s2=ss(.35,.5,np.abs(((P[...,0]*1.15+P[...,2]*.5)%1)-.5)*2*.62);b=b*(.45+.4*s1+.4*s2)[...,None]
        if kind=='vaquero': b=b*(.75+.5*noise(P*np.array([1,.25,1]),38,2,1))[...,None];b=mix(b,rgb('#8d9aa8'),ss(.5,.8,n2)*.3)
        if kind=='punto': b=b*(.85+.3*((np.sin(P[...,1]*95)>0)*1.))[...,None]
        b=b*(.72+.55*n1)[...,None]*(.9+.2*n4)[...,None]
        fo=np.clip(rid(1.5,3,[1,.7,1]),0,1)*.6+np.clip(rid(3.1,1,[1,.5,1]),0,1)*.4;h=fo*.11+(n3-.5)*.01;b*=(.62+.55*fo)[...,None]
        b=mix(b,rgb('#3a2f22'),ss(.5,.78,noise(P,1.3,5,3))*.55);b*=(1-.55*edge)[...,None]
        C=C*(1-k)[...,None]+b*k[...,None];H=H*(1-k)+(h+.06)*k;cloth=np.maximum(cloth,k)
    wear(pa,c['cpant'],c.get('tpant','vaquero'))
    if c['manga']>-5: wear(sh,c['ccam'],c.get('tcam','punto'))
    wear(zp,c.get('czap','#241c17'),'cuero')
    belt=bodyT*(A<.5)*ss(.16,.12,np.abs(y-c['cintura']+.18))*(sh<0) if c['manga']<-5 or c['bajo']>c['cintura']-.2 else 0*A
    C=mix(C,rgb('#1a1310'),belt);H+=belt*.04
    if c.get('chaleco'):
        k=bodyT*(A<.35)*ss(1.05,1.12,y)*ss(5.3,5.2,y)*ss(1.75,1.65,ax);b=np.broadcast_to(rgb('#1b1e22'),P.shape)*(.7+.5*n2)[...,None];po=ss(.03,.07,np.abs(((y*1.15)%1)-.5)*.9);C=C*(1-k)[...,None]+b*(.55+.45*po)[...,None]*k[...,None];H=H*(1-k)+k*po*.09
        tx=k*(np.abs(y-4.55)<.17)*(ax<.95)*(z>0);C=mix(C,rgb('#c9c9c0'),tx*(.55+.4*(n3>.42)))
    # sangre: boca, pecho, manchas y chorretones
    drip=noise(P*np.array([1,.13,1]),5.5,3,2);bl=np.zeros(P.shape[:2])
    for (cx,cy,cz,sx,sy,sz,pw) in [(0,6.35,1.5,.55,.5,.9,1),(0,5.1,1.2,.9,1.5,1.2,.95)]+c['sangre']:
        q=d(cx,cy,cz,sx,sy,sz);q=np.where(y<cy,d(cx,cy,cz,sx,sy*(1+1.6*drip),sz),q);bl=np.maximum(bl,ss(1.12,.8,q+(n2-.5)*.7)*pw)
    bl=np.maximum(bl,ss(.66,.72,noise(P,3.3,2,3))*.8);bl=np.maximum(bl,hand*ss(.35,.55,n2)*.9);bl*=bodyT
    bc=mix(np.broadcast_to(rgb('#360504'),P.shape),rgb('#120303'),ss(.35,.7,n2));C=C*(1-bl*.93)[...,None]+bc*(bl*.93)[...,None]
    # ojos, dientes y lengua
    e=(g==1)|(g==2);r=np.sqrt((ax-.31)**2+(y-7.28)**2);ec=mix(np.broadcast_to(rgb('#cfc7a4'),P.shape),rgb('#7a2418'),ss(.45,.7,n3)*.7);ec=mix(ec,rgb(c.get('iris','#b9c4bd')),ss(.075,.062,r)*(z>1.2));ec=mix(ec,rgb('#3b3f3a'),ss(.028,.02,r)*(z>1.2)*.8);C=np.where(e[...,None],ec,C);H=np.where(e,0,H)
    te=(g==3)|(g==4);C=np.where(te[...,None],mix(np.broadcast_to(rgb('#a8935e'),P.shape),rgb('#40110c'),ss(.4,.75,n2)+ss(.1,.0,np.abs(((ax*8)%1)-.5)*.5)*.7),C);C=np.where((g==5)[...,None],rgb('#4a1512')*(.6+.8*n3)[...,None],C)
    inside=bodyT*(lip<1.6)*(z<1.32)*(A<.1);C=mix(C,rgb('#150303'),inside*.9)
    # oclusión: cavidades del cuerpo
    lap=np.zeros(len(v));cnt=np.zeros(len(v));E=np.concatenate([T0[:,[0,1]],T0[:,[1,2]],T0[:,[2,0]]]);acc=np.zeros_like(v)
    np.add.at(acc,E[:,0],v[E[:,1]]);np.add.at(cnt,E[:,0],1);L=acc/np.maximum(cnt,1)[:,None]-v;cv=(L*nr).sum(1)
    for _ in range(3):
        a=np.zeros(len(v));np.add.at(a,E[:,0],cv[E[:,1]]);cv=.5*cv+.5*a/np.maximum(cnt,1)
    ao=1-np.clip(ip((cv*22)[:,None])[...,0],-.15,.65)*bodyT;C*=ao[...,None];C*=(1-.25*ss(.2,1,-Nn[...,1]))[...,None]
    # normal desde la altura
    Pu=np.gradient(P,axis=1);Pv=np.gradient(P,axis=0);lu=np.maximum(np.linalg.norm(Pu,axis=2),2e-3);lv=np.maximum(np.linalg.norm(Pv,axis=2),2e-3)
    Hs=nd.gaussian_filter(H,.6);nx=-np.gradient(Hs,axis=1)/lu;ny=-np.gradient(Hs,axis=0)/lv;ed=nd.binary_erosion(m,iterations=2);nx*=ed;ny*=ed;nx=np.clip(nx,-1.6,1.6);ny=np.clip(ny,-1.6,1.6);l=np.sqrt(nx*nx+ny*ny+1);NM=np.stack([nx/l,ny/l,1/l],-1)*.5+.5
    ix=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);C=C[ix[0],ix[1]];NM=NM[ix[0],ix[1]]
    sv=lambda a,f,q:Image.fromarray((np.clip(a[::-1],0,1)*255).astype(np.uint8)).save(f,quality=q)
    sv(C,f'out/{name}_c.jpg',86);sv(NM,f'out/{name}_n.jpg',80)
    # ---- malla con costuras de UV
    key=T0.astype(np.int64)*100000+T1;uk,inv=np.unique(key.ravel(),return_inverse=True);vi=uk//100000;ti=uk%100000
    w=WM[vi];o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True)
    clv=np.maximum(ss(-.02,.05,sh2:=regions(V0,armv,c,v)[0]),0)*body
    f=np.array([-.1,.1,-.1]) # metros, mirando hacia -Z
    np.concatenate([v[vi]*f,nr[vi]*np.array([-1,1,-1]),VT[ti],o,ww,clv[vi][:,None],np.isin(vi,np.unique(T0[G!=0]))[:,None]],1).astype(np.float32).tofile(f'out/{name}.v');inv.astype(np.uint32).tofile(f'out/{name}.i')
    wr={S:(np.array(J(v,'finger3-1.'+S))*f).tolist() for S in 'LR'};to={S:(np.array(J(v,'toe2-1.'+S))*f).tolist() for S in 'LR'}
    json.dump({'names':BN,'par':PAR,'org':[(np.array(org[b])*f).tolist() for b in BN],'nk':wr,'toe':to,'h':float(v[np.unique(T0[G==0]),1].max()*.1)},open(f'out/{name}.json','w'));print(name,len(vi),len(T),round(v[:,1].max()*.1,2),flush=True)
RAS={}
cara={'cheek/*-cheek-volume-decr':.9,'cheek/*-cheek-inner-decr':.7,'eyes/*-eye-push1-in':.5,'eyes/*-eye-bag-incr':1,'expression/units/caucasian/eyebrows-#-down':.7,'nose/nose-volume-decr':.6,'expression/units/caucasian/mouth-open':.45,'expression/units/caucasian/mouth-upward-retraction':.7,'expression/units/caucasian/nose-#-elevation':.8,'expression/units/caucasian/neck-platysma':.8}
base=dict(cuello=5.7,bajo=.3,manga=1.7,cintura=.95,pernera=-6.9,musculo='average',peso='average',edad='young',sexo='male')
gris=['#8d9080','#6f7566','#8a6f66'];CH={
 'hombre':dict(base,piel=gris,ccam='#9a9a94',tcam='cuadros',manga=3.9,cpant='#3b4a60',t=cara,heridas=[(.55,6.75,1.3,.42,.36,.5),(-.9,3.4,1.2,.5,.6,.6)],sangre=[(-.7,3,1.2,.9,1.1,1,1)],roto=.7),
 'mujer':dict(base,sexo='female',piel=['#969282','#77776c','#8a6d68'],ccam='#a9a49a',tirantes=1,manga=.35,cuello=5.2,bajo=.4,cpant='#33383f',pernera=-2.6,pelo='largo',cpelo='#3a2a1c',t=cara,heridas=[(-.5,6.9,1.35,.4,.4,.5),(1.0,-3.2,.9,.5,.8,.8),(1.9,4.6,.3,.45,.5,.5)],sangre=[(.3,2.4,1.2,1,1.1,1,1),(1,-3.4,.9,.6,1.2,.9,1)]),
 'viejo':dict(base,edad='old',peso='min',musculo='min',piel=['#a09a86','#7c7e6c','#8d7468'],manga=-9,cpant='#4a4438',tpant='pana',pelo='calvo',t=dict(cara),heridas=[(.45,2.6,1.2,.75,.85,.8),(-.35,6.7,1.45,.45,.4,.6),(0,8.2,.6,.5,.4,.6),(-1.0,4.3,1.0,.4,.5,.6)],sangre=[(.4,2,1.2,1,1.4,1,1)]),
 'gordo':dict(base,edad='old',peso='max',musculo='min',piel=['#8f9a6c','#717a4e','#8a5f58'],ccam='#7f8272',manga=1.8,bajo=1.6,cpant='#3f3b36',pelo='calvo',t=dict(cara,**{'stomach/stomach-pregnant-incr':1.0,'head/head-fat-incr':1}),heridas=[(0,1.6,1.8,.9,.7,1.4),(.6,7.0,1.3,.35,.35,.5),(-1.3,2.4,1.2,.5,.6,.9)],sangre=[(0,1.2,1.8,1.2,1.3,1.6,1)],holgura=.8),
 'bruto':dict(base,peso='max',musculo='max',piel=['#8a7c70','#6a5b54','#83463e'],manga=-9,cpant='#3a4032',tpant='lona',czap='#17130f',pelo='calvo',t=dict(cara,**{'head/head-fat-incr':.5}),heridas=[(.9,4.2,1.4,.7,.7,.9),(-.55,7.2,1.3,.45,.6,.5),(-1.9,4.3,.3,.6,.9,.8),(.6,1.8,1.3,.6,.5,.8)],sangre=[(.9,3.6,1.3,1.1,1.5,1.2,1)]),
 'antidisturbios':dict(base,musculo='max',piel=gris,ccam='#22262d',tcam='lona',manga=4.3,cpant='#1f2329',tpant='lona',czap='#0f0f10',roto=.15,agujeros=.8,agujerosP=.85,chaleco=1,t=cara,heridas=[(.5,6.7,1.35,.4,.4,.5)],sangre=[(-.6,3.4,1.4,.9,1.2,1.2,.9)]),
 'gritona':dict(base,sexo='female',edad='old',peso='min',musculo='min',piel=['#b4b0a2','#8f9088','#7d6a6c'],ccam='#c4beb0',tcam='sabana',manga=2.6,bajo=-3.2,cintura=-9,pernera=-20,cpant='#444444',zapatos=0,pelo='largo',cpelo='#15110f',t=dict(cara,**{'nose/nose-volume-decr':1}),heridas=[(.5,7.0,1.3,.35,.5,.5),(-1.2,-4.5,.8,.4,.8,.8)],sangre=[(0,4,1.2,1.1,2.2,1.2,1)],iris='#e8e4d8',roto=1,holgura=1.4)}
if __name__=='__main__':
    for k in (sys.argv[1:] or CH): make(k,CH[k])
