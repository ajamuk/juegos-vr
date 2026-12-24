# Capas 10+ de tex.jpg: módulos de fachada de 6,4 x 6 m (dos ventanas por dos plantas), bajos y aceras
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
rng=np.random.RandomState(12);Z=1024;H=Z//2
def ruido(f,seed,o=4):
    r=np.random.RandomState(seed);s=0;a=1;t=0
    for i in range(o):
        n=f*2**i;g=np.uint8(r.rand(n,n)*255);g=np.pad(g,1,mode='wrap');im=Image.fromarray(g).resize((Z+2*Z//n,Z+2*Z//n),Image.BILINEAR).crop((Z//n,Z//n,Z//n+Z,Z//n+Z));s=s+a*np.asarray(im,np.float32)/255;t+=a;a*=.55
    return s/t
grano=rng.rand(Z,Z).astype(np.float32)
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)
def ladrillo(c1,c2,mort,seed):
    fil=100;col=26;y=np.arange(Z)*fil/Z;r=y.astype(int);v=y-r;x=np.arange(Z)*col/Z;R=np.random.RandomState(seed).rand(fil,col)
    X=(x[None,:]+.5*(r[:,None]%2))%col;c=X.astype(int);u=X-c;k=R[r[:,None],c];m=(u<.035)|(v[:,None]<.13);a=hx(c1)*(1-k[...,None])+hx(c2)*k[...,None];a=np.where(m[...,None],hx(mort),a);return a*(.82+.3*ruido(4,seed+1)+.12*grano)[...,None]
def liso(c,seed,k=.25):return hx(c)*(1-k/2+k*ruido(5,seed)+.08*grano)[...,None]
def churretes(a,seed,k=.3): # suciedad que baja
    g=np.random.RandomState(seed).rand(1,64).astype(np.float32);im=np.asarray(Image.fromarray(np.uint8(np.pad(g,((0,0),(1,1)),mode='wrap')*255)).resize((Z+32,1),Image.BICUBIC),np.float32)[:,16:16+Z]/255;y=((np.arange(Z)%H)/H)[:,None];return a*(1-k*np.clip(im*1.6-.7,0,1)*np.clip(1-y*1.3,0,1))[...,None]
im=lambda a:Image.fromarray(np.uint8(np.clip(a,0,255)))
m=Z/6.4;my=Z/6.0
def caja(d,x,y,w,h,c,X0=0,Y0=0):d.rectangle([X0+x*m,Y0+y*my,X0+(x+w)*m,Y0+(y+h)*my],fill=c)
def ventana(I,cx,cy,w,h,pers,marco='#c9ccca',alf=True,luz=False,hueco='#0b0e12',persc='#a9a596',reja=False):
    # cx,cy centro en metros (y hacia abajo), pers = parte bajada de la persiana
    d=ImageDraw.Draw(I);x,y=cx-w/2,cy-h/2;caja(d,x-.05,y-.04,w+.1,h+.08,'#1b1a19');caja(d,x,y,w,h,hueco)
    d.polygon([(x*m,(y+h)*my),((x+w*.45)*m,y*my),((x+w*.75)*m,y*my),((x+w*.3)*m,(y+h)*my)],fill='#1a2129')
    if rng.rand()<.6:caja(d,x+.05,y,w*.28,h,'#3a3a38')
    caja(d,x,y,w,.05,marco);caja(d,x,y+h-.05,w,.05,marco);caja(d,x,y,.045,h,marco);caja(d,x+w-.045,y,.045,h,marco);caja(d,x+w/2-.03,y,.06,h,marco)
    if pers>0:
        caja(d,x,y,w,h*pers,persc)
        for i in range(int(h*pers/.055)):caja(d,x,y+i*.055,w,.014,'#6d6a5f')
    if alf:caja(d,x-.1,y+h,w+.2,.08,'#b7b3a8');caja(d,x-.1,y+h+.08,w+.2,.035,'#3a3733')
    if reja:
        for i in range(int(w/.12)+1):caja(d,x+i*.12,y,.018,h,'#121315')
def aire(I,x,y):
    d=ImageDraw.Draw(I);caja(d,x,y,.78,.55,'#c6c7c2');caja(d,x+.03,y+.5,.78,.09,'#2a2927');cx,cy=(x+.32)*m,(y+.275)*my;d.ellipse([cx-.21*m,cy-.21*my,cx+.21*m,cy+.21*my],fill='#3b3d3d');caja(d,x+.62,y+.08,.1,.4,'#8d8f8b')
def barandilla(I,x,y,w,h,c='#1d2022',paso=.11):
    d=ImageDraw.Draw(I);caja(d,x,y,w,.05,c);caja(d,x,y+h-.04,w,.04,c)
    for i in range(int(w/paso)+1):caja(d,x+i*paso,y,.022,h,c)
def terraza(I,cx,cy,w,h,pretil,cerrada=False):
    d=ImageDraw.Draw(I);x,y=cx-w/2,cy-h/2
    if cerrada:
        caja(d,x,y,w,h,'#d4d6d3');n=4
        for i in range(n):caja(d,x+.05+i*(w-.05)/n,y+.06,(w-.05)/n-.05,h-1.05,['#141a20','#1d252c','#10151a','#232b31'][i])
    else:
        caja(d,x,y,w,h,'#17130f');caja(d,x,y,w,.22,'#0c0a08');caja(d,x+.25,y+.3,1.0,h-.3,'#0c1014');caja(d,x+.25,y+.3,.05,h-.3,'#8f918d');caja(d,x+1.2,y+.3,.05,h-.3,'#8f918d');caja(d,x+.72,y+.3,.05,h-.3,'#8f918d');caja(d,x+1.6,y+.5,.5,.9,'#2a241e')
    if pretil=='reja':barandilla(I,x-.03,y+h-1,w+.06,1)
    else:caja(d,x-.05,y+h-1,w+.1,1,pretil);caja(d,x-.05,y+h-1.04,w+.1,.08,'#b5b1a7')
def forjado(I,c='#a7a298'):
    d=ImageDraw.Draw(I)
    for f in(0,3):caja(d,0,f,6.4,.2,c);caja(d,0,f+.2,6.4,.04,'#2b2622')
L=[]
def fin(I,seed,k=.3):L.append(im(churretes(np.asarray(I,np.float32),seed,k)).resize((512,512),Image.LANCZOS))
p=lambda:float(rng.choice([0,0,.25,.5,.75,1]))
# 10 bloque de ladrillo rojo con ventanas
I=im(ladrillo('#7c3f2c','#96543c','#8d8379',3));forjado(I)
for f in(0,3):
    for b in(0,3.2):ventana(I,b+1.6,f+1.55,1.45,1.35,p())
aire(I,2.75,2.25);aire(I,5.7,5.1);fin(I,1)
# 11 bloque de ladrillo con terrazas
I=im(ladrillo('#83452f','#9d5b41','#8d8379',5));forjado(I)
for f in(0,3):terraza(I,1.6,f+1.62,2.6,2.75,'reja',f==3);ventana(I,4.8,f+1.55,1.3,1.35,p())
aire(I,3.05,2.2);fin(I,2)
# 12 ladrillo tostado con terrazas de pretil
I=im(ladrillo('#a98560','#bf9b75','#a59c8c',7));forjado(I,'#bdb6a6')
for f in(0,3):terraza(I,1.6,f+1.62,2.7,2.75,'#a8835f',f==0);ventana(I,4.8,f+1.55,1.6,1.35,p(),persc='#c9c4b4')
aire(I,5.65,2.2);fin(I,3)
# 13 casa del centro: revoque y balcones de forja
I=im(liso('#c9b48c',9));d=ImageDraw.Draw(I)
for f in(0,3):
    caja(d,0,f,6.4,.13,'#a58f69');caja(d,0,f+.13,6.4,.03,'#4d4231')
    for b in(0,3.2):
        caja(d,b+.88,f+.35,1.44,2.6,'#ddd3bb');ventana(I,b+1.6,f+1.72,1.1,2.4,float(rng.choice([0,.3,1])),marco='#5b4632',alf=False,persc='#54613f');caja(d,b+.75,f+2.88,1.7,.12,'#8f8468');barandilla(I,b+.75,f+1.95,1.7,.95)
fin(I,4,.4)
# 14 casa baja encalada con rejas
I=im(liso('#d8d2c4',11));d=ImageDraw.Draw(I)
for f in(0,3):
    caja(d,0,f,6.4,.1,'#a8a294')
    for b in(0,3.2):ventana(I,b+1.6,f+1.6,1.1,1.35,p(),marco='#6a4a33',persc='#7b6a50',reja=True)
fin(I,5,.45)
# 15 bloque moderno: ladrillo claro y paños grises
I=im(ladrillo('#b9a48c','#cbb8a1','#b3aa9b',13));d=ImageDraw.Draw(I)
for f in(0,3):
    caja(d,0,f,6.4,.28,'#8e9092');caja(d,3.4,f+.28,2.6,2.72,'#6f7275');ventana(I,4.7,f+1.6,2.1,1.5,p(),marco='#2b2d30',alf=False,persc='#b9bbbb');terraza(I,1.6,f+1.68,2.5,2.6,'#9ea7ab')
fin(I,6,.18)
# 16 y 17 locales: cuatro por capa, cada uno de 3,2 x 3 m
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
def local(I,X,Y,t,fondo,tinta,cierre):
    d=ImageDraw.Draw(I);X0,Y0=X*H,Y*H;q=lambda x,y,w,h,c:caja(d,x,y,w,h,c,X0,Y0);q(0,0,3.2,3,'#5f5a53');q(.1,.12,3,.55,fondo);f=F(46)
    while d.textlength(t,font=f)>2.8*m:f=F(f.size-2)
    d.text((X0+1.6*m,Y0+.395*my),t,font=f,fill=tinta,anchor='mm')
    if cierre:
        q(.15,.75,2.9,2.2,'#7b7e7d')
        for i in range(27):q(.15,.75+i*.082,2.9,.02,'#4a4d4c')
        r=np.random.RandomState(X*7+Y*3+len(t))
        for k in range(2):
            pts=[(X0+(.4+j*.28)*m,Y0+(1.5+r.rand()*.9)*my) for j in range(8)];d.line(pts,fill=['#33507c','#7c2a3a','#2f2f2f'][r.randint(3)],width=9,joint='curve')
    else:
        q(.15,.75,2.9,2.2,'#b4b6b4');q(.22,.82,1.75,1.65,'#10151a');q(.22,2.5,1.75,.4,'#4b4640');q(2.07,.82,.9,2.1,'#141a20');q(2.12,.87,.8,1.95,'#0c1115');d.polygon([(X0+.5*m,Y0+2.4*my),(X0+1.2*m,Y0+.85*my),(X0+1.5*m,Y0+.85*my),(X0+.8*m,Y0+2.4*my)],fill='#1f2831');q(2.8,1.7,.05,.4,'#c9c9c4')
    q(0,2.93,3.2,.07,'#2a2723')
for grupo in[[('FARMACIA','#e9ece8','#14803c',0),('BAR CAFETERÍA','#6b1d16','#f3e3c0',0),('FRUTERÍA','#2f6b33','#ffffff',1),('PELUQUERÍA','#24242a','#e6dccb',0)],[('PANADERÍA','#c9a063','#3b2412',0),('FERRETERÍA','#b52a1c','#fff3d6',1),('ALIMENTACIÓN','#1f4f8f','#ffffff',0),('SE ALQUILA','#d9d6cd','#b3261c',1)]]:
    I=Image.new('RGB',(Z,Z))
    for i,g in enumerate(grupo):local(I,i%2,i//2,*g)
    fin(I,7,.3)
# 18 bajos sin tienda: portal, garaje, zócalo con ventana enrejada y pared con pintadas
I=im(ladrillo('#7c3f2c','#96543c','#8d8379',3)*0+liso('#a39a8b',17));d=ImageDraw.Draw(I)
caja(d,.7,.35,1.8,2.65,'#c5bfb2');caja(d,.85,.5,1.5,2.5,'#16191c')
for i in range(12):caja(d,.9+i*.125,.55,.03,2.4,'#7d7a70')
caja(d,1.56,.5,.08,2.5,'#8f8b80');caja(d,2.6,1.5,.22,.4,'#8b8d8b')
caja(d,3.4,.45,2.8,2.55,'#585f62')
for i in range(9):caja(d,3.4,.45+i*.29,2.8,.03,'#33383a')
caja(d,4.5,.95,.6,.22,'#d9d7cf');caja(d,0,3,6.4,3,'#94897b');ventana(I,1.6,4.45,1.3,1.3,.4,reja=True);caja(d,0,5.2,6.4,.8,'#6d665d')
for c,s in(('#28406e',0),('#8c2434',1)):d.line([((3.6+j*.27)*m,(4.6+s*.25+.32*np.sin(j*2.1+s))*my) for j in range(9)],fill=c,width=13,joint='curve')
fin(I,8,.4)
# 19 acera de baldosa (3,2 m)
n=16;a=liso('#8f8b83',19,.3);yy,xx=np.mgrid[0:Z,0:Z];q=Z//n;R=np.random.RandomState(4).rand(n,n)[(yy//q),(xx//q)];sub=((xx%q)*4//q+(yy%q)*4//q)%2;a=a*(.86+.2*R)[...,None]*(1-.07*sub)[...,None];a=np.where(((xx%q<3)|(yy%q<3))[...,None],a*.55,a);a=a*(1-.3*np.clip(ruido(4,23)*2-1,0,1))[...,None];L.append(im(a).resize((512,512),Image.LANCZOS))
# 20 adoquín de granito para calles peatonales
nx,ny=16,32;r=yy*ny//Z;c=((xx*nx/Z+.5*(r%2))%nx);k=c.astype(int);R=np.random.RandomState(8).rand(ny,nx)[r,k];a=liso('#7f7c78',29,.35)*(.75+.45*R)[...,None];a=np.where(((c-k<.05)|((yy*ny/Z)%1<.09))[...,None],a*.45,a);L.append(im(a).resize((512,512),Image.LANCZOS))
base=Image.open('out/tex.jpg').crop((0,0,512,5120));O=Image.new('RGB',(512,512*(10+len(L))));O.paste(base,(0,0))
for i,x in enumerate(L):O.paste(x,(0,512*(10+i)))
O.save('out/tex2.jpg',quality=84);S=Image.new('RGB',(512*6,1024))
for i,x in enumerate(L):S.paste(x,(512*(i%6),512*(i//6)))
S.save('/tmp/f.jpg');print(len(L))
