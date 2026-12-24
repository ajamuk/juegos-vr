# Datos de Overture/OpenStreetMap -> un JSON por calle en el sistema del juego: s = metros recorridos, x = metros a la derecha
import pyarrow.parquet as pq,shapely,math,json,collections,sys,os
import numpy as np
from shapely.ops import linemerge
from shapely.geometry import Polygon,LineString,Point,box
KX=111320*math.cos(math.radians(40.307));KY=110950
pr=lambda g:shapely.transform(shapely.from_wkb(g),lambda c:(c-[-3.7325,40.3053])*[KX,KY])
nm=lambda r:(r['names'] or {}).get('primary')
rd=lambda f:pq.read_table(f).to_pylist()
B=[(r,pr(r['geometry'])) for r in rd('building.parquet')];S=[(r,pr(r['geometry'])) for r in rd('segment.parquet') if r['subtype']=='road']
I=[(r['class'],pr(r['geometry'])) for r in rd('infrastructure.parquet') if r['class'] in('bench','street_lamp','crossing','bus_stop','waste_basket','traffic_signals','fountain','recycling')]
TR=[pr(r['geometry']) for r in rd('land.parquet') if r['class']=='tree'];ROWS=[pr(r['geometry']) for r in rd('land.parquet') if r['class']=='tree_row']
for l in ROWS:
    if l.geom_type=='LineString':TR+= [l.interpolate(d) for d in np.arange(0,l.length,7)]
GR=[pr(r['geometry']) for r in rd('land_use.parquet') if r['class'] in('grass','garden','park','flowerbed','meadow','playground')]
tb=shapely.STRtree([g for _,g in B]);ts=shapely.STRtree([g for _,g in S]);ti=shapely.STRtree([g for _,g in I]);tt=shapely.STRtree(TR);tg=shapely.STRtree(GR)
W={'residential':5.5,'tertiary':7,'secondary':8,'primary':9,'trunk':9,'living_street':4.5,'pedestrian':0,'service':3.5,'unclassified':5,'motorway':10}
# clave, nombre del tramo, punto cercano al inicio, sentido hacia, desde (m), largo máximo
N=[('murcia','Calle Murcia',(1387,568),0,260),('madrid','Calle Madrid',(59,16),0,300),('toledo','Calle Toledo',(-288,-806),0,300),('magdalena','Calle de la Magdalena',(308,191),85,300),('aragon','Avenida de Aragón',(1019,476),20,300),('largo','Avenida Francisco Largo Caballero',(-1793,-782),60,300),
 ('cierva','Avenida Juan de la Cierva',(439,809),75,300),('espana','Avenida de España',(695,494),30,300),('angeles','Avenida de los Ángeles',(695,494),190,300),('ciudades','Avenida de las Ciudades',(514,1604),30,300),('zambrano','Avenida María Zambrano',(1053,2204),0,300),('lennon','Paseo de John Lennon',(657,-105),60,300)]
os.makedirs('out',exist_ok=True);info={}
for key,name,a,off,mx in N:
    m=linemerge([g for r,g in S if nm(r)==name]);gs=list(m.geoms) if m.geom_type=='MultiLineString' else [m]
    c=[]
    for g in gs:
        for h in(g,shapely.reverse(g)):
            c.append((math.dist(h.coords[0],a)-min(h.length,330)*.4,h))
    g=min(c,key=lambda t:t[0])[1];
    if key=='zambrano': # encadena el tramo siguiente
        g2=min(gs,key=lambda q:min(math.dist(q.coords[0],g.coords[-1]),math.dist(q.coords[-1],g.coords[-1])) if not q.equals(g) and q.length>200 and max(q.distance(Point(g.coords[-1])),0)<45 and q.distance(Point(g.coords[0]))>250 else 1e9);g=LineString(list(g.coords)+[p for p in(g2.coords if math.dist(g2.coords[0],g.coords[-1])<math.dist(g2.coords[-1],g.coords[-1]) else g2.coords[::-1])])
    L=min(g.length-off,mx);sub=shapely.ops.substring(g,off,off+L);p0=np.array(sub.coords[0]);p1=np.array(sub.coords[-1]);d=(p1-p0)/np.linalg.norm(p1-p0);R=np.array([d[1],-d[0]])
    T=lambda q:shapely.transform(q,lambda c:np.stack([(c-p0)@R,(c-p0)@d],-1))
    full=T(g);pts=np.array([full.interpolate(t).coords[0] for t in np.arange(max(0,off-60),min(g.length,off+L+60)+.1,2)])
    mono=np.diff(pts[:,1]).min();o=np.argsort(pts[:,1]);s=np.arange(-80,L+144,4.);x=np.interp(s,pts[o,1],pts[o,0]);
    i0=np.searchsorted(s,pts[:,1].min());i1=np.searchsorted(s,pts[:,1].max())-1;k0=(x[i0+3]-x[i0+1])/8;k1=(x[i1-1]-x[i1-3])/8
    x[:i0+1]=x[i0+1]+(s[:i0+1]-s[i0+1])*k0;x[i1:]=x[i1-1]+(s[i1:]-s[i1-1])*k1
    pad=np.pad(x,6,mode='reflect',reflect_type='odd');kr=np.exp(-np.arange(-6,7)**2/(2*2.2**2));x=np.convolve(pad,kr/kr.sum(),'valid');Ls=float(np.linalg.norm(p1-p0));px=lambda v:np.interp(v,s,x)
    line=LineString(np.stack([x,s],-1));inv=shapely.transform(line,lambda c:p0+c[:,:1]*R+c[:,1:]*d);near=inv.buffer(62);cor=LineString([(px(v),v) for v in np.arange(-26,Ls+14,2)])
    cls=collections.Counter()
    for j in ts.query(inv.buffer(4),'intersects'):
        if nm(S[j][0])==name:cls[S[j][0]['class']]+=S[j][1].intersection(inv.buffer(6)).length
    peat=cls['pedestrian']+cls['living_street']>.5*sum(cls.values())
    bs=[];drop=0;polys=[]
    for j in tb.query(near,'intersects'):
        r,q=B[j];q=T(q)
        for q in(q.geoms if q.geom_type=='MultiPolygon' else [q]):
            q=Polygon(q.exterior).simplify(.35)
            if q.area<14 or q.geom_type!='Polygon':continue
            if q.intersects(cor.buffer(3.4)):
                drop+=1;continue
            q=shapely.geometry.polygon.orient(q);bs.append({'p':[round(v,1) for c in list(q.exterior.coords)[:-1] for v in c],'n':r['num_floors'],'h':r['height'] and round(r['height'],1),'c':r['class'],'t':nm(r)});polys.append(q)
    st=shapely.STRtree(polys) if polys else None
    # plantas: las del dato; si faltan, por altura, por los vecinos con dato o por la zona
    centro=key in('madrid','toledo','magdalena');rs=np.random.RandomState(5)
    for i,b in enumerate(bs):
        if b['n']:b['f']=int(b['n']);continue
        if b['h']:b['f']=max(1,round((b['h']-.6)/3.05));continue
        q=polys[i];near_=[bs[j]['n'] for j in st.query(q.buffer(18),'intersects') if bs[j]['n']]
        b['f']=1 if q.area<28 else int(round(np.median(near_))) if near_ and not centro else int(rs.choice([2,2,3,3,4])) if centro and q.area>60 else 2 if centro or q.area<160 else 4
        b['e_']=1
    for i,b in enumerate(bs):
        c=np.array(b['p']).reshape(-1,2);k=len(c);E=[];M=[]
        for a in range(k):
            p,q=c[a],c[(a+1)%k];l=np.linalg.norm(q-p);mid=(p+q)/2;nrm=np.array([(q-p)[1],-(q-p)[0]])/max(l,.01);o=mid+nrm*.6
            t=max([bs[j]['f'] for j in st.query(Point(o),'intersects') if j!=i] or [0]);E.append(t)
            to=np.array([px(o[1])-o[0],0]);M.append(int(nrm[0]*to[0]>.25*abs(to[0]) and abs(to[0])<26))
        b['v']=E;b['m']=M;b.pop('n');b.pop('h')
    # hueco libre a cada lado, cada 4 m
    lib=[]
    for v in s:
        row=[]
        for sd in(-1,1):
            ry=box(*(sorted((px(v),px(v)+sd*16))[0],v-3,sorted((px(v),px(v)+sd*16))[1],v+3));dd=[abs(polys[j].intersection(ry).bounds[0 if sd>0 else 2]-px(v)) for j in st.query(ry,'intersects') if not polys[j].intersection(ry).is_empty];row.append(round(min(dd+[16]),1))
        lib.append(row)
    ro=[];cr=collections.OrderedDict()
    for j in ts.query(near,'intersects'):
        r,q=S[j]
        if nm(r)==name and q.distance(inv)<2.5 and not r['class']=='pedestrian' and q.intersection(inv.buffer(3)).length>q.length*.6:continue
        w=W.get(r['class'])
        if w is None:continue
        q=T(q.intersection(near))
        for q in(q.geoms if hasattr(q,'geoms') else [q]):
            if q.length>4:ro.append({'w':w,'p':[round(v,1) for c in q.simplify(.3).coords for v in c]})
        if nm(r) and nm(r)!=name and r['class']!='service':
            dd=T(S[j][1]);z=dd.distance(line)
            if z<14:
                n=shapely.ops.nearest_points(dd,line)[1];v=n.y
                if -20<v<Ls+30 and nm(r) not in cr:cr[nm(r)]=round(v,1)
    pt=lambda tree,arr,f:[[round(v,1) for v in T(arr[j] if f is None else f(arr[j])).centroid.coords[0]] for j in tree.query(near,'intersects')]
    ob=collections.defaultdict(list)
    for j in ti.query(near,'intersects'):
        c0=T(I[j][1]).centroid;ob[I[j][0]].append([round(c0.x,1),round(c0.y,1)])
    gr=[]
    for j in tg.query(near,'intersects'):
        q=T(GR[j].intersection(near))
        for q in(q.geoms if hasattr(q,'geoms') else [q]):
            if q.geom_type=='Polygon' and q.area>12:gr.append([round(v,1) for c in list(Polygon(q.exterior).simplify(.4).exterior.coords)[:-1] for v in c])
    D={'nombre':name,'len':round(Ls),'x':[round(float(v),2) for v in x],'peaton':bool(peat),'libre':lib,'edif':bs,'vias':ro,'cruces':cr,'arboles':pt(tt,TR,None),'cosas':ob,'verde':gr,'clases':dict(cls)}
    json.dump(D,open(f'out/{key}.json','w'),ensure_ascii=False,separators=(',',':'))
    li=np.array(lib)[20:20+int(Ls/4)];print(key,'L',round(Ls),'mono',round(mono,1),'pend',round(float(np.abs(np.diff(x)/4).max()),2),'peat',peat,dict((k,round(v)) for k,v in cls.items()),'edif',len(bs),'quitados',drop,'conplantas',sum('e_' not in b for b in bs),'libre med',np.median(li,0),'min',li.min(0),'arb',len(D['arboles']),{k:len(v) for k,v in ob.items()},'verde',len(gr),'kb',os.path.getsize(f'out/{key}.json')//1024,list(cr)[:8])
