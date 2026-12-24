import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',write:false,target:'es2020'});
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',fs.readFileSync('src/index.src.html','utf8').replace('/*JS*/',()=>r.outputFiles[0].text.replace(/<\/script/g,'<\\/script')));
console.log(fs.statSync('dist/index.html').size);
