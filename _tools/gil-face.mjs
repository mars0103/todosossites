import { chromium } from 'playwright';
const style=process.argv[2]||'bigode', yaw=+(process.argv[3]||0), out=process.argv[4]||'gil-face';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,500)));
await p.goto('http://localhost:5174/gillette/index.html'+(process.env.Q||'')); await p.waitForFunction(()=>window.__gil&&window.__gil.ready); 
await p.click(`[data-style="${style}"]`); await p.evaluate((y)=>{const g=window.__gil; g.yawT=y; g.yaw=y; g.head.group.rotation.y=y; g.head.hairMat.uniforms.uGrow.value=1; g.stage.invalidate()},yaw); await p.waitForTimeout(2200);
await p.screenshot({path:`D:/sites/_tools/out/${out}.png`,clip:{x:480,y:60,width:600,height:700}}); await b.close();
