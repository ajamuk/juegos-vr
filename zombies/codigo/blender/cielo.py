import sys;sys.path.insert(0,'/root/bk');import bpy,numpy as np,cv2;from calle import lee_exr,srgb;from PIL import Image
a=lee_exr('/root/bk/hdri/venice.exr')[...,:3];h=a.shape[0];a=a[:int(h*.47)];a=cv2.resize(a,(2048,int(1024*.47)),interpolation=cv2.INTER_CUBIC)
r=np.random.default_rng(3);d=np.zeros(a.shape[:2],np.float32)
for k in(3,6,12,24):n=cv2.GaussianBlur(np.tile(r.normal(size=a.shape[:2]).astype(np.float32),(1,3)),(0,0),k*1.6,sigmaY=k*.6)[:,2048:4096];d+=n/n.std()*k/45
l=a.mean(2);nub=np.abs(l-cv2.GaussianBlur(l,(0,0),40));nub=np.clip(nub/np.percentile(nub,92),0,1);a=a*(1+.16*d*(.15+nub))[...,None]
g=a.mean(2,keepdims=True);a=g+(a-g)*.8;hor=a[-6:].mean((0,1));f=np.zeros((1024,2048,3),np.float32);f[:len(a)]=a;f[len(a):]=hor;m=np.linspace(0,1,60)[:,None,None];f[len(a)-60:len(a)]=f[len(a)-60:len(a)]*(1-m)+hor*m
f=np.clip(srgb(f*.5),0,1);print('horizonte',(f[-1,0]*255).astype(int));Image.fromarray((f*255).astype('uint8')).save('/root/z2/out/assets/madrid/cielo.jpg',quality=90)
