import { chromium } from 'playwright';
const t=+process.argv[2]||28, expr=process.argv[3]||'JSON.stringify({p:__bl.S.p,level:__bl.S.level,shell:__bl.S.shell})';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await b.newPage({viewport:{width:1440,height:900}});
p.on('pageerror',e=>console.log('PE',e.message)); p.on('console',m=>{if(m.type()!='log')console.log(m.type(),m.text())});
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:60000});
await p.evaluate(v=>window.__bl.gotoT(v),t); await p.waitForTimeout(1500);
console.log(await p.evaluate(expr)); await b.close();
