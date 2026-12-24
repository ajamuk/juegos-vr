import numpy as np, json, os, glob
R='/root/mh/makehuman/makehuman/data/'
def load():
    v=[];vt=[];F={};g=None
    for l in open(R+'3dobjs/base.obj'):
        s=l.split()
        if not s: continue
        if s[0]=='v': v.append([float(x) for x in s[1:4]])
        elif s[0]=='vt': vt.append([float(x) for x in s[1:3]])
        elif s[0]=='g': g=s[1]
        elif s[0]=='f': F.setdefault(g,[]).append([tuple(int(y) for y in x.split('/')[:2]) for x in s[1:]])
    return np.array(v),np.array(vt),F
def target(n):
    d=np.array([[float(x) for x in l.split()] for l in open(R+'targets/'+n+'.target') if l.strip() and l[0]!='#'])
    d=d.reshape(-1,4);return d[:,0].astype(int),d[:,1:4]
def tris(faces):
    o=[]
    for f in faces:
        q=[(a-1,b-1) for a,b in f]
        for i in range(1,len(q)-1): o.append((q[0],q[i],q[i+1]))
    return o
if __name__=='__main__':
    v,vt,F=load()
    for k,f in F.items():
        if not k.startswith('joint'):
            ix=np.unique([p[0]-1 for q in f for p in q]);t=np.array([vt[p[1]-1] for q in f for p in q]);print(k,len(f),v[ix].min(0).round(2),v[ix].max(0).round(2),'uv',t.min(0).round(3),t.max(0).round(3))
    from PIL import Image,ImageDraw
    im=Image.new('RGB',(1000,1000),'white');d=ImageDraw.Draw(im)
    for k,c in [('body','black'),('helper-hair','red'),('helper-tights','#aaf'),('helper-skirt','green'),('helper-l-eye','blue'),('helper-upper-teeth','orange'),('helper-tongue','pink')]:
        for f in F[k]:
            p=[(vt[b-1][0]*1000,1000-vt[b-1][1]*1000) for a,b in f];d.polygon(p,outline=c)
    im.save('uv.png')
