import sys,json,pickle;sys.path.insert(0,'/root/bk');from calle import *
PX=80;monta();MED=Fachada((500,0),(514,0),13,1);MED.caja(0,14,0,13,-.3,0,E.revoco('#b3a48e',.95));MED.caja(0,14,3.6,3.72,0,.03,E.hormigon());[E.ventana(MED,x,x+.6,y,y+.7,E.BLA(),o=.02,hojas=1,pers=0,luz_=False) for x,y in((3,5),(3,8),(9.5,8.2))];MED.hecho('med');suelo();mobiliario();mundo();cam=ajusta(16)
m=[]
for i,F in enumerate(FA):m.append(dict(A=F.A.tolist(),d=F.d.tolist(),n=F.n.tolist(),W=F.W,H=F.H,f=F.f,bi=F.bi,est=F.est,lado=F.lado,j=[([tuple(map(float,q)) for q in p],k,uv and [tuple(map(float,q)) for q in uv]) for p,k,uv in F.j]))
json.dump(dict(fa=m,lam=LAM,arb=ARB,otros=[dict(bi=bi,f=f,a=a.tolist(),c=c.tolist(),v=v) for bi,b,f,a,c,v,pr in T if not pr]),open('/root/bk/out/malla.json','w'))
# suelo desde arriba
t=time.time();cam.data.clip_start=.001;cam.data.clip_end=10
for k in range(3):
    s0=-60+k*140;dispara(cam,((1,0,0,-2),(0,1,0,s0+70),(0,0,1,2.2),(0,0,0,1)),40,140,16,f'/root/bk/fa/suelo{k}.exr');print('suelo',k,round(time.time()-t),flush=True)
# un muro medianero
foto_fachada(cam,MED,'/root/bk/fa/med.exr',48)
orden=sorted(range(len(FA)),key=lambda i:FA[i].A[1])
for i in orden:
    if os.path.exists(f'/root/bk/fa/{i}.exr'):continue
    foto_fachada(cam,FA[i],f'/root/bk/fa/{i}.exr',PX);print('fachada',i,FA[i].est,round(time.time()-t),flush=True)
print('FIN')
