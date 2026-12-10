import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,500))); p.on('console',m=>{if(m.type()==='error')console.log('c:',m.text().slice(0,200))});
await p.goto('http://localhost:5174/gillette/index.html'); await p.waitForFunction(()=>window.__gil&&window.__gil.ready); await p.waitForTimeout(800);
await p.click('[data-style="cavanhaque"]'); await p.click('#btnFree'); await p.waitForTimeout(500);
const proj=(x,y,z=0.6)=>p.evaluate(([x,y,z])=>{const g=window.__gil;const v=new g.stage.camera.position.constructor(x,y,z).project(g.stage.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},[x,y,z]);
await p.click('[data-comb="c4"]');
for(const x of [-0.3,-0.15,0,0.15,0.3]){ const A=await proj(x,-0.55),B=await proj(x,-1.0); await p.mouse.move(...A); await p.mouse.down(); for(let i=0;i<=25;i++){await p.mouse.move(A[0]+(B[0]-A[0])*i/25,A[1]+(B[1]-A[1])*i/25); await p.waitForTimeout(20);} await p.mouse.up(); }
await p.mouse.move(1000,500); await p.waitForTimeout(500); await p.screenshot({path:'D:/sites/_tools/out/gil-d-free.png'});
await p.click('#btnDoneFree'); await p.waitForTimeout(1200); await p.screenshot({path:'D:/sites/_tools/out/gil-d-free-result.png'}); await b.close();
