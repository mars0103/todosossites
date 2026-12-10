import { chromium } from 'playwright';
const pts=(process.argv[2]||'0,12,20,30,42,56,66,78,86,95,104').split(',').map(Number);
const gpu=true;
const b = await chromium.launch({ channel:'chrome', args: gpu?['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu']:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({viewport:{width:1440,height:900}});
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text())});
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:60000}).catch(e=>console.log('TIMEOUT')); await p.waitForTimeout(1500);
for (const pt of pts) {
  await p.evaluate(v=>window.__bl.gotoT(v), pt); await p.waitForTimeout(2200);
  await p.screenshot({path:`out/bl2-t${String(pt).padStart(3,'0')}.png`});
}
await p.screenshot({path:'out/bl-dbg.png'});
console.log(errs.join('\n')||'no errors'); await b.close();
