import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=W===1920?1080:900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
await p.goto('http://localhost:5174/ballena/'); await p.waitForTimeout(1200); await p.screenshot({path:`out/bl4g-${W}-gate.png`});
await p.click('#age-yes'); const t0=Date.now(); await p.waitForTimeout(1300); await p.screenshot({path:`out/bl4g-${W}-splash.png`});
await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:20000}); console.log('splash ms', Date.now()-t0);
console.log(errs.join('\n')||'sem erros'); await b.close();
