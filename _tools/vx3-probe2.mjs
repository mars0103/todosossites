import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:900,height:560}})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5174/vonixx/_probe.html?f=models/fusca.glb'); await p.waitForFunction(()=>window.ready,{timeout:60000});
const out='D:/sites/out/vx/glb/';
const shots=[[0.8,0.25,'o-a',0],[3.9,0.3,'o-b',0],[0.8,0.25,'z-a',1],[3.9,0.3,'z-b',1],[1.57,0.05,'z-side',1],[3.14,0.15,'z-front',1],[0,0.2,'z-rear',1],[2.4,0.6,'z-top',1]];
for(const [az,el,n,d] of shots){ await p.evaluate(([a,e,d])=>{dbg(d);view(a,e,0,null)},[az,el,d]); await p.waitForTimeout(300); await p.evaluate(([a,e])=>view(a,e,0,null),[az,el]); await p.screenshot({path:out+n+'.png'}); }
await b.close();
