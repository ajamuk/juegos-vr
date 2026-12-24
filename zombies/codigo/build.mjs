// Compila src/ y deja index.html y juego.js en la carpeta zombies/. Los modelos y texturas están en zombies/assets.
import {build} from 'esbuild';import fs from 'fs';import {createHash} from 'crypto';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',write:false,target:'es2022',logLevel:'warning'}),js=r.outputFiles[0].contents;
fs.writeFileSync('../juego.js',js);fs.writeFileSync('../index.html',fs.readFileSync('src/index.html','utf8').replace('juego.js','juego.js?v='+createHash('sha1').update(js).digest('hex').slice(0,8)));
