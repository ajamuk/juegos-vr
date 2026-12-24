// Junta todo en patos/index.html, sin nada externo: node patos/src/montar.js
const fs=require('fs');let h=fs.readFileSync(__dirname+'/index.html','utf8');
const font=[500,600,700,800].map(w=>`@font-face{font-family:"Saira Condensed";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`${__dirname}/fuentes/saira-condensed-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`).join('\n');
h=h.replace('/*FONT*/',()=>font);
for(const f of ['three.min.js','game.js'])h=h.replace(`<script src="${f}"></script>`,()=>`<script>${fs.readFileSync(__dirname+'/'+f,'utf8').replace(/<\/script/gi,'<\\/script')}</script>`);
if(/<script src|https:\/\/fonts/.test(h))throw 1;fs.writeFileSync(__dirname+'/../index.html',h);console.log(h.length);
