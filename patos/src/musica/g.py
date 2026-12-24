# analiza tomas de escopeta: pico, momento del pico, duración
import sys,subprocess,numpy as np,glob
B='/home/user/buddingmonkey/freefirearmssfxlibrary/'
def load(p,sr=48000,ch=2):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac',str(ch),'-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,ch)
if __name__=='__main__':
    for p in sorted(glob.glob(B+'Prep*/[CMN]*/*.wav')+[B+'Master Tracks/'+x for x in ['Charles Daly/H_18.wav','Charles Daly/H_20.wav','Charles Daly/H_19.wav','Nova/O_18.wav','Nova/O_20.wav','Mossberg/N_27.wav','Mossberg/N_29.wav']+['Charles Daly/H_%d.wav'%i for i in (0,1,3,4,5,6,7,8,13)]+['Nova/O_%d.wav'%i for i in (2,3,6,7)]+['Mossberg/N_%d.wav'%i for i in (4,9,12)]]):
        if 'Marlin' in p or 'Mosin' in p or 'Carl' in p:continue
        x=load(p,ch=1)[:,0];n=480;e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1));db=20*np.log10(e+1e-6);on=np.where(db>db.max()-22)[0]
        g=[];
        for i in on:
            if not g or i-g[-1][1]>8:g.append([i,i])
            else:g[-1][1]=i
        print(p.split('/')[-2][:9],p.split('/')[-1],f'pk {abs(x).max():.2f} len {len(x)/48000:.1f} suelo {np.percentile(db,10):.0f}',[(round(a/100,2),round(b/100,2)) for a,b in g][:14])
