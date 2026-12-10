import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:900, height:700 } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5174/coca3d/inspect.html',{waitUntil:'networkidle'});
await p.waitForFunction('window.__ready',{timeout:60000});
const info = await p.evaluate(()=>window.__info); fs.writeFileSync('out/glb/info.json',JSON.stringify(info,null,1));
console.log('size',info.size,'center',info.center);
const views=[[0,.15],[.9,.2],[-.9,.2],[Math.PI,.15]];
for (let i=0;i<views.length;i++){ const u=await p.evaluate(([a,e])=>window.__shot(a,e),views[i]); fs.writeFileSync(`out/glb/v${i}.png`,Buffer.from(u.split(',')[1],'base64')); }
console.log(JSON.stringify(errs)); await b.close();
