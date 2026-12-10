import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' }); const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
let t0=Date.now(); await p.goto('http://localhost:5174/byd/'); 
await p.waitForTimeout(1200); await p.screenshot({path:'out/byd-splash.png'});
await p.waitForFunction('!document.body.classList.contains("is-loading")',null,{timeout:8000}); console.log('splash ms', await p.evaluate(()=>window.__splashMs));
await b.close();
