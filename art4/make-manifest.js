// Lists which monsters have all three painted poses, so the game only swaps in complete sets.
const fs=require('fs'),path=require('path');const dir=path.join(__dirname,'img');
const f=new Set(fs.readdirSync(dir));const ids=new Set([...f].map(x=>x.match(/^(.+)-(idle|attack|hurt)\.webp$/)).filter(Boolean).map(m=>m[1]));
const ready=[...ids].filter(id=>['idle','attack','hurt'].every(p=>f.has(`${id}-${p}.webp`))).sort();
const arenas=['forest','scrapyard','manor'].filter(n=>f.has(`arena-${n}.webp`));
fs.writeFileSync(path.join(__dirname,'manifest.js'),`window.MM_ART4_READY=${JSON.stringify(ready)};\nwindow.MM_ART4_ARENAS=${JSON.stringify(arenas)};\n`);
console.log(ready.length,'monsters:',ready.join(' '),'| arenas:',arenas.join(' '));
