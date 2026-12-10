import { chromium } from 'playwright'; import fs from 'fs';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:300,height:300}})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console',m=>console.log('C',m.text()));
await p.goto('http://localhost:5174/vonixx/_bake.html'); await p.waitForFunction(()=>window.done,{timeout:300000});
const r=await p.evaluate(()=>({res:window.result,n:window.ndirs}));
fs.writeFileSync('D:/sites/out/vx/glb/exterior.json',JSON.stringify(r.res));
for(const [k,v] of Object.entries(r.res)){const a=v.filter(x=>x>=.99).length; console.log(k,v.length,'ext',(a/v.length).toFixed(2));}
console.log('dirs',r.n); await b.close();
