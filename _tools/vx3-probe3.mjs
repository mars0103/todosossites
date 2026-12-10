import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:900,height:560}})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5174/vonixx/_probe.html?f='+process.argv[2]); await p.waitForFunction(()=>window.ready,{timeout:60000});
const out='D:/sites/out/vx/glb/';
const shots=[[3.4,0.25,'g-front'],[0.6,0.25,'g-rear']];
for(const [az,el,n] of shots){ await p.evaluate(([a,e,m])=>view(a,e,0,m),[az,el,process.argv[3]]); await p.screenshot({path:out+n+'.png'}); }
await b.close();
