import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:900,height:560}})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text())});
await p.goto('http://localhost:5174/vonixx/_probe.html'+(process.argv[2]||'')); await p.waitForFunction(()=>window.ready,{timeout:60000});
console.log(JSON.stringify(await p.evaluate(()=>info)));
const out='D:/sites/out/vx/glb/';
const shots=[[0.8,0.25,null,'all-a'],[3.9,0.3,null,'all-b'],[1.57,0.05,null,'side'],[0,0.1,null,'front'],[3.14,0.1,null,'rear']];
for(const m of ['material','material_1','material_2','material_3']) shots.push([0.8,0.3,m,'m-'+m],[3.9,0.3,m,'mb-'+m]);
for(const [az,el,m,n] of shots){ await p.evaluate(([a,e,m])=>view(a,e,0,m),[az,el,m]); await p.screenshot({path:out+n+'.png'}); }
await b.close();
