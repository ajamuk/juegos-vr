from gen import *
def hand(name,ang,thumb):
    T,G=topo(False);T0=T[G==0][:,:,0];v=V0.copy()
    for t in ['macrodetails/caucasian-male-young','macrodetails/universal-male-young-maxmuscle-averageweight']:
        i,d=target(t);v[i]+=d
    S='R';w0=J(v,'wrist.'+S)
    side0=J(v,'finger2-1.'+S)-J(v,'finger5-1.'+S);side0/=np.linalg.norm(side0);col=np.zeros(len(v))
    for k in range(1,6):
        for j in range(1,4):
            o=J(v,f'finger{k}-{j}.{S}');wt=np.zeros(len(v))
            for m in range(j,4):
                a=np.array(W[f'finger{k}-{m}.{S}']);wt[a[:,0].astype(int)]+=a[:,1]
            an=-np.radians((thumb if k==1 else ang[k-2])[j-1]);ax=side0
            if k==1: # el pulgar se cierra hacia la palma
                f=J(v,'finger3-1.'+S)-w0;f/=np.linalg.norm(f);ax=f*.75+side0*.65;ax/=np.linalg.norm(ax)
            jv=[x for m in range(j,4) for e in('head','tail') for x in SK['joints'][SK['bones'][f'finger{k}-{m}.{S}'][e]]];wt[jv]=1
            p=v-o;ca,sa=np.cos(an),np.sin(an);r=p*ca+np.cross(ax,p)*sa+np.outer(p@ax,ax)*(1-ca);v+=(r-p)*np.minimum(wt,1)[:,None]
    fo=J(v,'lowerarm01.'+S);h=WM[:,BN.index('handR')];al=((V0-w0)@((w0-fo)/np.linalg.norm(w0-fo)))
    nr=vnorm(v,T0);fold=noise(v,3,5,2);glove=ss(-.45,-.35,al)*(WM[:,ARM].sum(1));sl=(1-glove);v2=v+nr*(sl*(.13+.16*fold)+glove*.035+.05*np.exp(-((al+.42)/.07)**2))[:,None]
    keep=(al>-1.75)&(WM[:,8:11].sum(1)>.6);T2=T0[keep[T0].all(1)];nr=vnorm(v2,T0)
    n2=noise(v,7,1,3);n3=noise(v,22,2,2);c=mix(np.broadcast_to(rgb('#2a2622'),v.shape),rgb('#4b4036'),n2)*(.6+.7*n3)[:,None];sc=mix(np.broadcast_to(rgb('#2f3524'),v.shape),rgb('#4a4f36'),n2)*(.45+.95*fold)[:,None];c=c*glove[:,None]+sc*sl[:,None]
    c*=(1-.5*np.exp(-((al+.36)/.05)**2))[:,None];lap=0
    # a coordenadas del arma: adelante -Z, arriba +Y, la palma de la derecha mira a -X
    f=J(V0,'finger3-1.'+S)-w0;f/=np.linalg.norm(f);u=side0-f*(side0@f);u/=np.linalg.norm(u);rr=np.cross(f,u)
    M=np.stack([rr,u,-f]);k=J(V0,'finger3-1.'+S);q=(v2-(k*.62+w0*.38))@M.T*.1
    print(name,'palma',((v-(k*.62+w0*.38))@M.T*.1)[h>.5].min(0),((v-(k*.62+w0*.38))@M.T*.1)[h>.5].max(0),np.linalg.det(M))
    n=nr@M.T;ix=np.unique(T2);mp=-np.ones(len(v),int);mp[ix]=np.arange(len(ix));T3=mp[T2]
    np.concatenate([q[ix],n[ix],np.clip(c[ix],0,1)],1).astype(np.float32).tofile(f'out/{name}.hv');T3.astype(np.uint32).tofile(f'out/{name}.hi')
F_=(78,88,45)
hand('mano_arma',[(30,38,20),F_,F_,F_],(38,30,30))
hand('mano_mango',[(72,85,45),F_,F_,F_],(50,40,35))
