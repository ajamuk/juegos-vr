// png -> ktx2 (ETC1S). Uso: node enctex.mjs salida/ a_c.png a_n.png a_o.png   (_c = color sRGB)
import {encodeToKTX2} from '/root/ktx/node_modules/ktx2-encoder/dist/node/index.js';import fs from 'fs';import {execFileSync} from 'child_process';import path from 'path';
const [,,dir,...fs2]=process.argv;for(const f of fs2){const col=/_c\.png$/.test(f),nor=/_n\.png$/.test(f);
 const [w,h]=execFileSync('python3',['-c','import sys;from PIL import Image;print(*Image.open(sys.argv[1]).size)',f]).toString().trim().split(' ').map(Number);
 const d=await encodeToKTX2(fs.readFileSync(f),{isUASTC:nor,needSupercompression:true,uastcLDRQualityLevel:1,enableRDO:nor,rdoQualityLevel:1.5,generateMipmap:true,qualityLevel:col?230:160,compressionLevel:2,isPerceptual:col,isNormalMap:false,isSetKTX2SRGBTransferFunc:col,isYFlip:false,imageDecoder:async()=>{const r=execFileSync('python3',['-c','import sys;from PIL import Image;sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("RGBA").tobytes())',f],{maxBuffer:1<<28});return{data:new Uint8Array(r),width:w,height:h}}});
 const o=path.join(dir,path.basename(f).replace('.png','.ktx2'));fs.writeFileSync(o,d);console.log(o,w,h,d.length)}
