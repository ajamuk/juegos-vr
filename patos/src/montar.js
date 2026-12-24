// Junta todo en patos/index.html (los sonidos van aparte, en patos/sonidos): node patos/src/montar.js
const fs=require('fs');let h=fs.readFileSync(__dirname+'/index.html','utf8');
const font=[500,600,700,800].map(w=>`@font-face{font-family:"Saira Condensed";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`${__dirname}/fuentes/saira-condensed-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`).join('\n');
h=h.replace('/*FONT*/',()=>font);
// lista de sonidos/: tiro_dob1.ogg, tiro_dob2.ogg... son tomas del mismo sonido y el juego las va alternando
const tomas={};for(const f of fs.readdirSync(__dirname+'/../sonidos').sort()){const m=f.match(/^(.*?)(\d*)\.ogg$/);if(m)tomas[m[1]]=Math.max(tomas[m[1]]||1,+m[2]||1);}
const lee=f=>fs.readFileSync(__dirname+'/'+f,'utf8').replace('/*TOMAS*/{}',()=>JSON.stringify(tomas));
for(const f of ['three.min.js','game.js'])h=h.replace(`<script src="${f}"></script>`,()=>`<script>${lee(f).replace(/<\/script/gi,'<\\/script')}</script>`);
if(/<script src|https:\/\/fonts/.test(h))throw 1;fs.writeFileSync(__dirname+'/../index.html',h);console.log(h.length);
