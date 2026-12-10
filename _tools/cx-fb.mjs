import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--disable-3d-apis','--disable-gpu'] });
const ctx = await b.newContext({viewport:{width:1440,height:900}, reducedMotion:'reduce'});
const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/caixa/'); await p.waitForTimeout(3500);
console.log('gl',await p.evaluate(()=>window.__cx.usingGL));
await p.screenshot({path:'out/cxs-fallback-hero.png'});
await p.evaluate(()=>scrollTo(0,2300)); await p.waitForTimeout(1500); await p.screenshot({path:'out/cxs-fallback-ac.png'});
console.log(errs); await b.close();
