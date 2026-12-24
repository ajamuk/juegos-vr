# Tipos de edificio de la calle Madrid, sacados de fotos reales (Wikimedia Commons) y del plano
from kit import *
I='/usr/share/fonts/opentype/inter/';SER='/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf';FS=[I+'Inter-ExtraBold.otf',I+'InterDisplay-SemiBold.otf',SER,'/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf']
FS=[f for f in FS if __import__('os').path.exists(f)]
PIN=['/usr/share/fonts/truetype/freefont/FreeSerifBoldItalic.ttf','/usr/share/fonts/truetype/freefont/FreeSansBoldOblique.ttf','/usr/share/fonts/opentype/inter/Inter-Italic.otf']
PB=3.7;PL=3.0
NEG=lambda:liso('#17181a',.45,.3);ALU=lambda:liso('#b9bcbb',.38,.8);BLA=lambda:liso('#d9d6cd',.45);BRO=lambda:liso('#3a2a20',.4,.4);OSC=lambda:liso('#0c0b0a',.9)
def persiana(F,a,b,c,d,o,mat,f=1.0):
    y=d;fin=d-(d-c)*f
    while y>fin+.01:F.caja(a,b,max(fin,y-.043),y,o-.02,o,mat);F.caja(a,b,y-.05,y-.043,o-.03,o-.012,mat);y-=.05
def ventana(F,a,b,c,d,marco,o=-.2,hojas=2,per=None,pers=None,luz_=None,reja=None,trav=0):
    r=F.r;g=.055;q=o+.03
    if pers is None:pers=r.choice([0,0,.15,.3,.5,.75,1,1])
    if luz_ is None:luz_=r.random()<.12
    if luz_:pers=min(pers,.35)
    F.caja(a,b,d-.14,d,o-.02,q+.03,marco)if per else None;top=d-.14 if per else d
    F.caja(a,a+g,c,top,o-.03,q,marco);F.caja(b-g,b,c,top,o-.03,q,marco);F.caja(a,b,c,c+g,o-.03,q+.01,marco);F.caja(a,b,top-g,top,o-.03,q,marco)
    for i in range(1,hojas):
        x=a+(b-a)*i/hojas;F.caja(x-.045,x+.045,c,top,o-.03,q+.012,marco)
    if trav:F.caja(a,b,c+(top-c)*trav-.03,c+(top-c)*trav+.03,o-.03,q,marco)
    F.caja(a,b,c,top,o-.012,o-.006,vidrio())
    if per and pers>0:persiana(F,a+.04,b-.04,c+.03,top,q+.022,per,pers)
    if luz_:F.caja(a-.4,b+.4,c-.4,top+.3,o-1.6,o-1.55,luz(r.choice(['#ffb765','#ffc98a','#ffd9a8']),1.3));k=r.random();F.caja(a,a+(b-a)*(.25+.2*k),c,top,o-.16,o-.15,cortina('#e8dcc4',.35))
    else:
        if r.random()<.75:k=r.uniform(.3,1);F.caja(a,a+(b-a)*k,c,top,o-.13,o-.12,cortina(r.choice(['#cfc8ba','#bdb6a8','#d8d4ca','#a89a86'])))
        F.caja(a-.1,b+.1,c-.1,top+.1,o-.75,o-.7,liso('#2a2622',.9))
    if reja:rejas(F,a-.05,b+.05,c-.05,d+.05,reja)
def rejas(F,a,b,c,d,m,o=.09):
    n=max(3,int((b-a)/.125))
    for i in range(n+1):x=a+(b-a)*i/n;F.caja(x-.008,x+.008,c,d,o-.008,o+.008,m)
    for y in(c+.08,(c+d)/2,d-.08):F.caja(a,b,y-.012,y+.012,o-.006,o+.006,m)
    for x in(a,b):
        for y in(c+.08,d-.08):F.caja(x-.01,x+.01,y-.01,y+.01,0,o,m)
def baranda(F,a,b,h,o,m,al=1.0,paso=.12):
    F.caja(a,b,h+al-.035,h+al,o-.025,o+.02,m,1);F.caja(a,b,h+.07,h+.095,o-.012,o+.012,m);n=max(2,int((b-a)/paso))
    for i in range(n+1):x=a+(b-a)*i/n;F.caja(x-.008,x+.008,h,h+al,o-.008,o+.008,m)
    for x in(a,b):F.caja(x-.014,x+.014,h+al-.035,h+al,0,o,m);[F.caja(x-.008,x+.008,h,h+al,k*o/5,k*o/5+.016,m) for k in range(1,5)]
    F.baran=getattr(F,'baran',[])+[(a,b,h,h+al,o)]
def toldo(F,a,b,h,o,mat,cae=.9,fal=.22,j=1):
    y=h-cae;p=[(a,y,o),(b,y,o),(b,h,.05),(a,h,.05)];L=math.hypot(o,cae);F.cara(p,[(a,0),(b,0),(b,L),(a,L)],mat);f=[(a,y-fal,o+.01),(b,y-fal,o+.01),(b,y,o),(a,y,o)];F.cara(f,[(a,-fal),(b,-fal),(b,0),(a,0)],mat);F.caja(a-.02,b+.02,h-.06,h+.08,0,.16,BLA())
    for x in(a+.03,b-.03):F.caja(x-.015,x+.015,y,y+.03,0,o,BLA())
    if j:
        F.J(p);F.J(f);F.J([(a,h-.02,.05),(b,h-.02,.05),(b,y-.02,o),(a,y-.02,o)],.4)
def aire(F,u,h):
    F.caja(u-.4,u+.4,h,h+.58,.06,.36,BLA(),2);[F.caja(u-.33+i*.0,u+.12,h+.06+i*.045,h+.075+i*.045,.36,.366,NEG()) for i in range(11)];F.caja(u-.3,u-.27,h-.12,h,0,.34,ALU());F.caja(u+.27,u+.3,h-.12,h,0,.34,ALU());F.caja(u+.42,u+.45,h-1.2,h+.2,0,.03,BLA())
def bajante(F,u,h1,m=None):F.caja(u-.045,u+.045,.0,h1,.02,.11,m or liso('#7d7870',.5,.5),1);[F.caja(u-.06,u+.06,y,y+.03,0,.12,NEG()) for y in np.arange(1.2,h1,2.4)]
def cables(F,h,n=3):
    r=F.r
    for k in range(n):
        y=h+k*.045+r.uniform(-.01,.01);x=0
        while x<F.W:
            e=min(F.W,x+r.uniform(1.2,2.2));m=(x+e)/2;s=r.uniform(.01,.05)
            for p,q,a,b in((x,m,0,-s),(m,e,-s,0)):F.cara([(p,y+a,.05),(q,y+b,.05),(q,y+b+.018,.05),(p,y+a+.018,.05)],[(p,y),(q,y),(q,y+.02),(p,y+.02)],NEG())
            x=e
    x=r.uniform(1,max(1.2,F.W-1));F.caja(x-.13,x+.13,h-.3,h-.02,.02,.14,BLA())
def alero(F,h,vuelo=.55,m=None):
    F.caja(-.05,F.W+.05,h,h+.14,-.3,vuelo-.12,m or madera('#6a5038'),2);n=int(F.W/.6)
    for i in range(n+1):x=.1+(F.W-.2)*i/max(1,n);F.caja(x-.05,x+.05,h-.1,h,0,vuelo-.18,m or madera('#5a4230'))
    n=int((F.W+.1)/.2);t=teja()
    for i in range(n):
        x=-.05+i*.2+.1;V=[];U=[]
        for k in range(7):
            a=math.pi*k/6;V.append((x-math.cos(a)*.1,.075*math.sin(a)))
        for (x0,y0),(x1,y1) in zip(V,V[1:]):F.cara([(x0,h+.15+y0,vuelo),(x1,h+.15+y1,vuelo),(x1,h+.62+y1,-.6),(x0,h+.62+y0,-.6)],[(x0,0),(x1,0),(x1,1.2),(x0,1.2)],t)
        F.cara([(p[0],h+.15+p[1],vuelo-.01) for p in V],[(p[0],p[1]) for p in V],OSC() if i%5 else t)
    F.J([(-.05,h+.13,vuelo),(F.W+.05,h+.13,vuelo),(F.W+.05,h+.26,vuelo),(-.05,h+.26,vuelo)]);F.J([(-.05,h+.22,vuelo),(F.W+.05,h+.22,vuelo),(F.W+.05,h+.66,-.6),(-.05,h+.66,-.6)])
def cornisa(F,h,m,al=.35,v=.35):F.caja(0,F.W,h,h+al,-.3,v*.6,m,2);F.caja(0,F.W,h+al,h+al+.12,-.3,v,m,2)
# ---------- bajos comerciales ----------
TIENDAS=[('FARMACIA','#0d6b3a','#ffffff'),('ZAPATERÍA GÓMEZ','#5a1a1a','#f3e3c0'),('MERCERÍA LOLI','#274b63','#ffffff'),('ÓPTICA CENTRO','#e8e6e0','#1c4f86'),('PANADERÍA','#6b4424','#ffe7b8'),('MODA JOVEN','#17181a','#ffffff'),('JOYERÍA','#20352c','#e8c878'),('LIBRERÍA PAPELERÍA','#7a2626','#fff4dc'),('BAR LA PLAZA','#3a1d14','#ffd27a'),('PELUQUERÍA','#1d1d22','#ff9fc4'),('JUGUETES','#c03a28','#ffe14a'),('CALZADOS RUIZ','#e6dcc6','#7a1f1a'),('LOTERÍA','#f0c22e','#1a2f7a'),('FRUTERÍA','#2f6b2c','#ffffff'),('FERRETERÍA','#b3401f','#ffffff'),('DEPORTES','#123a72','#ffffff'),('CAFETERÍA MADRID','#2c2320','#f5d9a0'),('TELAS Y CORTINAS','#4a2a52','#ffffff'),('FOTOGRAFÍA','#d9d9d6','#b3261e'),('HELADERÍA','#f1d7dc','#a02a55')]
CO=['#8e3a32','#41637a','#b5934a','#d8d2c4','#cfc7b6','#4f6b58','#5d5068','#a8683f','#3b3b40','#7a5a44','#b59aa0','#73898f','#2a2a2e','#bfae94','#e4e0d6']
def interior(F,a,b,h,e,o=-.45):
    r=F.r;f=o-2.2;pa=liso(r.choice(['#cfc8bb','#d8d2c4','#b8a58c','#c2c7c4']),.8)
    F.caja(a,b,0,h,f-.05,f,pa);F.caja(a,b,0,.05,f,o,suelo_losa('#8d8478',.4,.4));F.caja(a,b,h,h+.05,f,o,pa);F.caja(a-.05,a,0,h,f,o,pa);F.caja(b,b+.05,0,h,f,o,pa)
    for x in np.arange(a+.6,b-.2,1.3):F.caja(x-.3,x+.3,h-.06,h-.03,o-1.3,o-.8,luz(e[0],e[1]))
    for y in(.5,.95,1.4,1.85):
        F.caja(a+.1,b-.1,y-.03,y,f,f+.4,madera('#8a6a48'));x=a+.15
        while x<b-.35:
            w=r.uniform(.08,.3);
            if r.random()<.88:F.caja(x,x+w*.92,y,y+r.uniform(.1,.36),f+.05,f+.33,liso(r.choice(CO),.5))
            x+=w
    # escaparate: tarima con género
    F.caja(a,b,0,.42,o-.75,o-.08,madera(r.choice(['#7a5a3c','#a08058','#3a3430'])));x=a+.2
    while x<b-.3:
        w=r.uniform(.18,.4);q=r.random()
        if q<.3:  # maniquí
            c=liso(r.choice(CO),.8);F.caja(x+.06,x+.3,.95,1.5,o-.5,o-.32,c);F.caja(x+.08,x+.28,.42,.95,o-.47,o-.35,liso(r.choice(CO),.8));F.caja(x+.13,x+.23,1.55,1.78,o-.47,o-.35,liso('#c9b39a',.6));w=.42
        elif q<.8:
            for y in range(r.randint(1,4)):F.caja(x,x+w*.85,.42+y*.17,.57+y*.17,o-.5,o-.25,liso(r.choice(CO),.5))
        x+=w+.05
def bajo(F,a,b,tipo,mat,marco,ti=None):
    "un local entre pilastras; devuelve el hueco. mat = pared"
    r=F.r;h=2.75;o=-.42;c=(a+b)/2
    if tipo=='portal':
        w=min(1.25,(b-a)/2-.2);F.huecos.append((c-w,c+w,.0,2.6,.42));F.caja(c-w,c+w,0,.12,-.42,.02,piedra('#8f8a82'));m=marco;F.caja(c-w,c+w,2.1,2.16,o-.03,o+.05,m)
        for x in(c-w,c-.45,c+.45,c+w-.07):F.caja(x,x+.07,.12,2.6,o-.04,o+.05,m)
        F.caja(c-w,c+w,2.53,2.6,o-.04,o+.05,m);F.caja(c-w,c+w,.12,.5,o-.02,o+.03,m);F.caja(c-w,c+w,.12,2.6,o-.02,o-.01,vidrio());F.caja(c+.36,c+.39,.9,1.5,o+.05,o+.1,ALU());ip=revoco('#b8a888',.5);on=r.random()<.65;F.caja(c-w-.05,c+w+.05,0,3,o-3.2,o-3.15,ip);F.caja(c-w-.1,c-w-.05,0,3,o-3.2,o,ip);F.caja(c+w+.05,c+w+.1,0,3,o-3.2,o,ip);F.caja(c-w-.1,c+w+.1,2.9,3,o-3.2,o,ip);F.caja(c-w,c+w,0,.13,o-3.2,o,suelo_losa('#8d8478',.4,.4));F.caja(c-.45,c+.45,.13,2.15,o-3.15,o-3.1,ALU() if r.random()<.5 else madera('#5a3a24'));F.caja(c-w+.02,c-w+.12,1.0,1.5,o-1.6,o-.5,ALU());F.caja(c-.12,c+.12,2.84,2.9,o-1.6,o-1.36,luz('#ffd6a0',22 if on else .4));F.caja(c+w+.12,c+w+.36,1.35,1.75,0,.03,ALU());F.letrero(str(r.randint(12,96)),c,2.82,.02,.16,NEG(),FS[0]);return
    F.huecos.append((a,b,0,h,.42));n,cf,cl=ti;q=.62
    F.caja(a-.08,b+.08,h+.02,h+q,.0,.16,liso(cf,.42),2);en=tipo!='persiana' and r.random()<.75
    F.letrero(n,c,h+.02+q/2,.17,.3,luz(cl,1.7) if en else liso(cl,.5),r.choice(FS),(b-a)*.86,.03);F.caja(a-.1,b+.1,h+q,h+q+.05,0,.2,ALU())
    if tipo=='persiana':
        y=.05;pm=liso(r.choice(['#8b8f90','#767b7c','#9a9488','#6d7f78']),.5,.6)
        while y<h-.02:F.caja(a+.05,b-.05,y,y+.062,o+.12,o+.16,pm);F.caja(a+.05,b-.05,y+.062,y+.08,o+.11,o+.14,NEG());y+=.08
        for x in(a,b-.06):F.caja(x,x+.06,0,h,o+.08,o+.2,ALU())
        F.caja(c-.25,c+.25,.02,.1,o+.16,o+.19,ALU())
        if r.random()<.65:pintada(F,a+.4,b-.4,.45,1.9,o+.175)
        F.luz_=False;return
    m=marco;puerta=r.choice([0,1]);dw=.95;pa,pb=(a,a+dw) if puerta else(b-dw,b);va,vb=(a+dw,b) if puerta else(a,b-dw)
    F.caja(va,vb,0,.42,o-.1,o+.06,mat);F.caja(va,vb,.42,.48,o-.1,o+.1,m)
    for x in sorted({va,vb-.06,pa,pb-.06}|({(va+vb)/2-.03} if vb-va>2 else set())):F.caja(x,x+.06,0,h,o-.04,o+.05,m)
    F.caja(a,b,h-.07,h,o-.04,o+.05,m);F.caja(a,b,2.12,2.18,o-.04,o+.05,m) if r.random()<.5 else F.caja(pa,pb,2.12,2.18,o-.04,o+.05,m);F.caja(a,b,.03,h,o-.02,o-.012,vidrio(.05));F.caja(pa,pb,.03,.16,o-.03,o+.04,m);F.caja(pa+.1,pa+.13,.9,1.4,o+.05,o+.1,ALU())
    e={'escaparate':(r.choice(['#fff0d8','#ffe3bd','#f2f4ff']),r.uniform(9,14)),'apagado':('#ffd9a8',.25)}[tipo];interior(F,a,b,h,e,o)
    # carteles pegados al cristal
    for _ in range(r.randint(0,3)):x=r.uniform(va+.2,max(va+.25,vb-.6));y=r.uniform(.8,1.5);F.caja(x,x+.32,y,y+.44,o-.01,o-.005,liso(r.choice(['#e8e4da','#d8a31a','#b3261e','#e8e4da']),.7))
    if r.random()<.3:toldo(F,a,b,h+q+.1,1.15,tela(*r.choice([('#2f5b3c','#2f5b3c'),('#7c2f28','#d8cbb0'),('#35588a','#dfdccf'),('#8a4a2a','#8a4a2a')])),.75,.25)
def pintada(F,a,b,c,d,o):
    r=F.r;m=liso(r.choice(['#1a1a1e','#26468a','#8a2a30','#cfcfcf','#2d5f3c']),.6);n=len(F.txt);al=r.uniform(.5,.95);F.letrero(r.choice(['Zeta','KROS','Nemo','SURE','Osk','Lyn','GTF','Raku']),(a+b)/2+r.uniform(-.2,.2),r.uniform(.9,1.5),o,al,m,r.choice(PIN),(b-a),.0)
    for q in F.txt[n:]:q.data.shear=r.uniform(.1,.5);q.data.space_character=.82;q.data.offset=r.uniform(-.004,.012)
def planta_baja(F,mat,marco,portal=True,tapiz=None):
    r=F.r;F.huecos=[];n=max(1,round(F.W/3.7));w=F.W/n;ip=r.randrange(n) if portal and n>1 else -1;ts=r.sample(TIENDAS,min(n,len(TIENDAS)))
    for i in range(n):
        a,b=i*w+.28,(i+1)*w-.28
        if b-a<1.5:continue
        t='portal' if i==ip else r.choices(['escaparate','apagado','persiana'],[.42,.18,.4])[0];bajo(F,a,b,t,mat,marco,ts[i%len(ts)])
    F.pared(0,F.W,0,PB,F.huecos,mat)
# ---------- edificios ----------
def ejes(W,p):n=max(1,int((W-.5)/p));m=W/n;return[(i+.5)*m for i in range(n)],m
def lamas(F,f):   # terrazas corridas con lamas horizontales y toldos a rayas
    r=F.r;w=revoco('#d8cfbd',.7);planta_baja(F,piedra('#8d8175',.6,.45),NEG());la=liso('#c9c3b4',.45,.3);to=tela('#c8b48e','#8c6f4c')
    for p in range(1,f):
        y=PB+(p-1)*PL;xs,m=ejes(F.W,3.4);hs=[]
        for x in xs:
            pu=r.random()<.55;a,b=x-1.05,x+1.05;hs.append((a,b,y+(.12 if pu else .95),y+2.35,.2));ventana(F,a,b,hs[-1][2],y+2.35,BRO(),per=liso('#cbbd9c',.6))
        F.pared(0,F.W,y,y+PL,hs,w);F.caja(.02,F.W-.02,y-.1,y+.16,0,1.0,revoco('#cfc6b4',.9),2)
        q=y+.2
        while q<y+1.08:F.caja(.06,F.W-.06,q,q+.055,.95,.985,la);q+=.085
        for x in np.arange(.08,F.W,1.1):F.caja(x-.02,x+.02,y,y+1.1,.9,.95,NEG())
        F.J([(.05,y+.16,.98),(F.W-.05,y+.16,.98),(F.W-.05,y+1.1,.98),(.05,y+1.1,.98)]);[F.J([(u,y+.16,0),(u,y+.16,.98),(u,y+1.1,.98),(u,y+1.1,0)],.7) for u in(.05,F.W-.05)]
        F.caja(.03,F.W-.03,y+1.08,y+1.13,.9,1.0,la)
        for x in xs:
            if r.random()<.5:toldo(F,x-m/2+.1,x+m/2-.1,y+2.75,1.15,to,.95)
            elif r.random()<.3:aire(F,x+1.2,y+2.05)
    cornisa(F,PB+(f-1)*PL,revoco('#cfc6b4',.9),.5,.5)
def ladrillo_bal(F,f,c=('#a8623c','#8c4a30'),bar=None,tol=None,met='#22201f'):   # ladrillo con balcones volados
    r=F.r;w=ladrillo(*c);planta_baja(F,piedra(r.choice(['#9a9388','#6f6a66','#a39a86']),.9,.6),r.choice([ALU,BRO,NEG])());xs,m=ejes(F.W,3.1);ne=liso(met,.5,.2);to=tela(*(tol or r.choice([('#2f6b4c','#2f6b4c'),('#8a3f2c','#c9b08c'),('#b0702e','#b0702e')])));zo=hormigon('#b8b0a2');par=r.randrange(2)
    for p in range(1,f):
        y=PB+(p-1)*PL;hs=[]
        for i,x in enumerate(xs):
            if (i+par)%2==0 or len(xs)==1:
                a,b=x-.8,x+.8;hs.append((a,b,y+.1,y+2.35,.2));ventana(F,a,b,y+.1,y+2.35,BLA(),per=liso('#d3c9b2',.6));F.caja(x-1.3,x+1.3,y-.06,y+.1,0,.95,zo,2);baranda(F,x-1.27,x+1.27,y+.1,.9,ne)
                if r.random()<.55:toldo(F,x-1.25,x+1.25,y+2.72,1.05,to,1.0)
                elif r.random()<.4:[F.caja(x-1.2+k*.3,x-1.02+k*.3,y+.1,y+.32,.6,.8,liso('#9a5233',.8)) for k in range(r.randint(2,6))]
            else:
                a,b=x-.65,x+.65;hs.append((a,b,y+.95,y+2.3,.18));ventana(F,a,b,y+.95,y+2.3,BLA(),per=liso('#d3c9b2',.6));F.caja(a-.1,b+.1,y+.87,y+.95,0,.08,zo,1);F.caja(a-.1,b+.1,y+2.3,y+2.48,0,.03,zo)
                if r.random()<.35:aire(F,x+.1,y+.15)
        F.pared(0,F.W,y,y+PL,hs,w);F.caja(0,F.W,y-.16,y+.02,0,.05,zo,1)
    cornisa(F,PB+(f-1)*PL,zo,.3,.4);bajante(F,F.W-.2,PB+(f-1)*PL);cables(F,PB+.12)
def crema(F,f):   # enfoscado claro con miradores blancos acristalados
    r=F.r;w=revoco(r.choice(['#cfc3a8','#d6cbb2','#c9bfae']),.75);planta_baja(F,piedra('#a89c8a',.9,.6),BLA());xs,m=ejes(F.W,3.3);bl=BLA();par=r.randrange(2)
    for p in range(1,f):
        y=PB+(p-1)*PL;hs=[]
        for i,x in enumerate(xs):
            if (i+par)%2:
                a,b=x-.95,x+.95;F.caja(a,b,y-.05,y+.18,0,.62,w,2);F.caja(a,b,y+2.6,y+2.85,0,.62,w,2);F.caja(a+.02,b-.02,y+.18,y+.85,.1,.58,bl);k=(b-a)/3
                for j in range(4):F.caja(a+j*k-.03 if j else a,a+j*k+.03 if j<3 else b,y+.18,y+2.6,.52,.6,bl)
                F.caja(a,b,y+2.0,y+2.05,.53,.6,bl);F.caja(a,b,y+.85,y+2.6,.555,.565,vidrio(.12));F.caja(a+.05,b-.05,y+.85,y+.95+r.random()*1.2,.4,.42,cortina('#cfc8ba'));F.J([(a,y+.18,.59),(b,y+.18,.59),(b,y+2.6,.59),(a,y+2.6,.59)]);[F.J([(u,y+.18,0),(u,y+.18,.59),(u,y+2.6,.59),(u,y+2.6,0)],.75,[(uu,y+.18),(u,y+.18),(u,y+2.6),(uu,y+2.6)]) for u,uu in((a,a+.55),(b,b-.55))]
                hs.append((a+.1,b-.1,y+.2,y+2.5,.2))
            else:
                a,b=x-.6,x+.6;hs.append((a,b,y+.1,y+2.35,.22));ventana(F,a,b,y+.1,y+2.35,bl,per=liso('#b8b09a',.6));F.caja(x-.85,x+.85,y-.02,y+.08,0,.42,w,2);baranda(F,x-.83,x+.83,y+.08,.4,NEG());F.caja(a-.14,b+.14,y+2.35,y+2.5,0,.06,w,1);F.caja(a-.14,a,y+.1,y+2.35,0,.035,w);F.caja(b,b+.14,y+.1,y+2.35,0,.035,w)
        F.pared(0,F.W,y,y+PL,hs,w)
    cornisa(F,PB+(f-1)*PL,w,.35,.45);cables(F,PB+.1);bajante(F,.2,PB+(f-1)*PL,liso('#c9c0ac',.5))
def rosado(F,f):   # ladrillo rosado con ventanas cuadradas recercadas y zócalo de piedra
    r=F.r;w=ladrillo('#b27a62','#9c6450','#b8aea0',.35);pi=piedra('#c9bfab',.7,.45);planta_baja(F,pi,liso('#2f4a3c',.4));xs,m=ejes(F.W,2.5);H=PB+(f-1)*PL
    for p in range(1,f):
        y=PB+(p-1)*PL;hs=[]
        for i,x in enumerate(xs):
            a,b=x-.55,x+.55;c,d=y+.8,y+2.3;hs.append((a,b,c,d,.24));ventana(F,a,b,c,d,BLA(),o=-.24,trav=.68,pers=0);F.caja(a-.16,b+.16,c-.14,c,0,.1,pi,1);F.caja(a-.14,b+.14,d,d+.2,0,.05,pi,1);F.caja(a-.14,a,c,d,0,.04,pi);F.caja(b,b+.14,c,d,0,.04,pi)
        F.pared(0,F.W,y,y+PL,hs,w);F.caja(0,F.W,y-.14,y+.08,0,.09,pi,2)
    F.caja(0,.4,PB,H,0,.06,pi,1);F.caja(F.W-.4,F.W,PB,H,0,.06,pi,1);cornisa(F,H,pi,.4,.5)
def casa(F,f,c='#bf9c58',ba=.35,mz='#7a6a52'):   # casa baja enfoscada, balcones de forja, alero de teja
    r=F.r;w=revoco(c,.85);planta_baja(F,revoco(mz,.95) if r.random()<.5 else piedra('#a0968a',1.1,.7),madera('#5a3a24'));xs,m=ejes(F.W,2.7);H=PB+(f-1)*PL-.15;re=revoco('#d5cab2',.6);ma=madera(r.choice(['#5a3a24','#3f5a44','#6b4a30']))
    for p in range(1,f):
        y=PB+(p-1)*PL;hs=[]
        for x in xs:
            q=r.random()<.65;a,b=x-.52,x+.52;c0=y+(.12 if q else .85);d=y+2.4;hs.append((a,b,c0,d,.3));ventana(F,a,b,c0,d,ma,o=-.3,pers=0,trav=.72);k=r.random()
            if k<.5: # persiana de cadenilla verde o contraventanas
                persiana(F,a+.03,b-.03,c0,d,-.14,liso('#3d5a43',.6),r.choice([.4,.7,1]))
            for g in((a-.15,a,c0,d+.15),(b,b+.15,c0,d+.15),(a,b,d,d+.15)):F.caja(*g,0,.045,re)
            if q:F.caja(x-.85,x+.85,y,y+.1,0,.45,piedra('#a89c8a',2,1),2);baranda(F,x-.82,x+.82,y+.1,.42,NEG(),1.02,.11)
            else:F.caja(a-.18,b+.18,c0-.1,c0,0,.1,re,1);r.random()<.6 and rejas(F,a-.05,b+.05,c0,d,NEG())
        F.pared(0,F.W,y,H if p==f-1 else y+PL,hs,w)
    F.caja(0,F.W,PB-.08,PB+.1,0,.07,re,1);alero(F,H);cables(F,PB+.25);bajante(F,F.W-.18,H)
def antigua(F,f):  # ladrillo visto antiguo con recercados de piedra y cornisa labrada
    r=F.r;w=ladrillo('#a8694a','#935840','#c0b29a',.6);pi=revoco('#cdbf9f',.7);planta_baja(F,ladrillo('#a8694a','#935840','#c0b29a',.6),madera('#4a3020'));xs,m=ejes(F.W,2.9);H=PB+(f-1)*PL
    for p in range(1,f):
        y=PB+(p-1)*PL;hs=[]
        for x in xs:
            a,b=x-.55,x+.55;hs.append((a,b,y+.12,y+2.45,.3));ventana(F,a,b,y+.12,y+2.45,madera('#4a3020'),o=-.3,pers=0,trav=.7);F.caja(x-1,x+1,y,y+.12,0,.55,pi,2);baranda(F,x-.97,x+.97,y+.12,.52,NEG(),1.02,.1)
            for k in range(9):F.caja(a-.2,a,y+.12+k*.26,y+.12+k*.26+.15,0,.05,pi);F.caja(b,b+.2,y+.12+k*.26,y+.12+k*.26+.15,0,.05,pi)
            F.caja(a-.25,b+.25,y+2.45,y+2.68,0,.12,pi,2)
        F.pared(0,F.W,y,y+PL,hs,w);F.caja(0,F.W,y-.1,y+.0,0,.08,pi,1)
    for k in range(int(F.W/.3)):F.caja(k*.3+.04,k*.3+.2,H-.22,H,0,.22,pi)
    F.caja(0,F.W,H-.32,H-.22,0,.12,pi,1);alero(F,H,.6);cables(F,PB+.2,2)
def elige(f,r,prev):
    O=[('casa',lambda F:casa(F,f,'#bf9c58')),('casa2',lambda F:casa(F,f,'#d8d2c2')),('casa3',lambda F:casa(F,f,'#b79a84')),('casa4',lambda F:casa(F,f,'#c2b48c')),('antigua',lambda F:antigua(F,f))] if f<=2 else \
      [('lb1',lambda F:ladrillo_bal(F,f)),('rosado',lambda F:rosado(F,f)),('crema',lambda F:crema(F,f)),('antigua',lambda F:antigua(F,f)),('casa5',lambda F:casa(F,f,'#cfc4a4')),('lamas',lambda F:lamas(F,f))] if f==3 else \
      [('lamas',lambda F:lamas(F,f)),('lb2',lambda F:ladrillo_bal(F,f,('#6f3f30','#5a3228'))),('crema',lambda F:crema(F,f)),('lb3',lambda F:ladrillo_bal(F,f,('#b5774a','#9f6238')))]
    O=[o for o in O if o[0] not in prev];return r.choice(O)
