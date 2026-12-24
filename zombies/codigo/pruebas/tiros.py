# nivel de los disparos frente a lo que suena justo antes, con el altavoz completo y con uno pequeño (sin graves)
import sys,json,numpy as np
from scipy.signal import butter,sosfilt
f=sys.argv[1];x=np.fromfile(f,np.float32).reshape(-1,2).mean(1).astype(float);ev=json.load(open(f+'.json'));sr=int(sys.argv[2]) if len(sys.argv)>2 else 44100
for nom,s in(('completo',None),('altavoz pequeño',np.vstack([butter(4,260,'high',fs=sr,output='sos'),butter(2,12000,'low',fs=sr,output='sos')]))):
  y=x if s is None else sosfilt(s,x);h=int(.01*sr);e=np.sqrt(np.convolve(y*y,np.ones(h)/h,'same'));r={}
  for t,w in ev:
    # alineación: busca el pico en ±250 ms
    c=int(t*sr);a=max(0,c-int(.05*sr));b=c+int(.45*sr)
    if b>=len(e) or a<sr//2:continue
    i=a+int(e[a:b].argmax());antes=np.median(e[max(0,i-int(.4*sr)):max(1,i-int(.06*sr))]);r.setdefault(w,[]).append((20*np.log10(e[i]+1e-9),20*np.log10(e[i]/(antes+1e-9)),20*np.log10(np.sqrt((y[i:i+int(.12*sr)]**2).mean())+1e-9)))
  print(nom,{w:'pico %.1f, sobresale %.1f, cuerpo %.1f (%d)'%(*np.median(v,axis=0),len(v)) for w,v in r.items()})
