import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:900,height:800},deviceScaleFactor:1})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,300)));
for(const st of ['cheia','cavanhaque','bigode','costeletas','sombra']){
  await p.goto('http://localhost:5174/gillette/t.html?style='+st+'&yaw='+(st==='costeletas'?0.5:0)); await p.waitForFunction(()=>window.__ready); await p.waitForTimeout(500);
  await p.screenshot({path:`D:/sites/_tools/out/gil-style-${st}.png`});
}
await b.close();
