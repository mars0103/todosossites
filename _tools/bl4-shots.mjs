import { chromium } from 'playwright';
const pts=(process.argv[2]||'0,10,20,30,40').split(',').map(Number);
const W=+process.argv[3]||1440, H=+process.argv[4]||900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx = await b.newContext({viewport:{width:W,height:H}});
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text())});
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:90000}).catch(e=>console.log('TIMEOUT',errs.join(' | '))); await p.waitForTimeout(1500);
for (const pt of pts) {
  await p.evaluate(v=>window.__bl.gotoT(v), pt); await p.waitForTimeout(1800);
  await p.screenshot({path:`out/bl4-${W}-t${String(pt).padStart(3,'0')}.png`});
}
console.log(errs.join('\n')||'no errors'); await b.close();
