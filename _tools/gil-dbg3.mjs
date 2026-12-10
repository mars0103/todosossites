import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,500))); p.on('console',m=>console.log('c:',m.text().slice(0,200)));
await p.goto('http://localhost:5174/gillette/index.html'); await p.waitForFunction(()=>window.__gil&&window.__gil.ready);
await p.click('#btnStart'); await p.waitForTimeout(500);
await p.evaluate(()=>{ const g=window.__gil,h=g.head; const A=h.maskA; for(let i=0;i<1024*512;i++){A[i*4]=Math.min(A[i*4],i%1024<512?8:255);} h.texA.needsUpdate=true; g.stage.invalidate(); });
await p.waitForTimeout(800); await p.screenshot({path:'D:/sites/_tools/out/gil-dbg.png'}); await b.close();
