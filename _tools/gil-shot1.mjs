import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:+(process.env.DSF||1)})).newPage();
p.on('console',m=>{const t=m.text(); if(!/GPU stall|Automatic/.test(t)) console.log('c:',t.slice(0,400))}); p.on('pageerror',e=>console.log('ERR',e.message.slice(0,500)));
const q=process.argv[2]||''; await p.goto('http://localhost:5174/gillette/index.html'+q); await p.waitForFunction(()=>window.__gil&&window.__gil.ready,null,{timeout:60000}); await p.waitForTimeout(1500);
const t0=Date.now(); await p.screenshot({path:'D:/sites/_tools/out/gil-shot1.png'}); await b.close();
