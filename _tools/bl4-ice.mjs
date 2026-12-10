import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready'); await p.waitForTimeout(800);
await p.evaluate(()=>window.__bl.gotoT(110)); await p.waitForTimeout(1200);
await p.click('.tgl[data-k=ice]'); await p.waitForTimeout(2500); await p.screenshot({path:'out/bl4-ice.png'});
console.log(errs.join('\n')||'sem erros'); await b.close();
