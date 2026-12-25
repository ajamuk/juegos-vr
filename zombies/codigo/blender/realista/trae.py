# baja modelos/texturas/cielos de Poly Haven desde su réplica en GitHub, archivo a archivo: trae.py id[:res] ...
import json,sys,subprocess,os,re
A=json.load(open('/root/ph/plan.json'))['assets'];R='/root/ph/rep'
for a in sys.argv[1:]:
  n,_,res=a.partition(':');res=res or '1k'
  k=[x for x in A if x.lower()==n.lower() or x.lower().endswith('/'+n.lower())]
  if not k:print('no está',n);continue
  rp=A[k[0]]['repo'];d=f'{R}/{rp}'
  if not os.path.exists(d):subprocess.run(['git','clone','-q','--depth','1','--filter=blob:none','--no-checkout',f'https://github.com/zuujis-cc0/{rp}',d],check=True);subprocess.run(['git','-C',d,'sparse-checkout','init','--no-cone'],check=True)
  t=subprocess.run(['git','-C',d,'ls-tree','-r','--name-only','HEAD'],capture_output=True,text=True).stdout.split('\n')
  f=[x for x in t if re.search(r'(^|/)'+re.escape(k[0].split('/')[-1])+r'(/|_\dk|\.)',x) and (res in x or not re.search(r'[/_]\dk[/_.]',x)) and not x.startswith('previews')]
  print(n,rp,len(f),f[:9]);subprocess.run(['git','-C',d,'sparse-checkout','add',*['/'+x for x in f]],check=True);subprocess.run(['git','-C',d,'checkout','-q','HEAD'],check=False)
