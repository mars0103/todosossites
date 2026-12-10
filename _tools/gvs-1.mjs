import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:1440, height:900 } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
await p.goto('http://127.0.0.1:5174/govbr/',{waitUntil:'networkidle'}); await p.waitForTimeout(2500);
await p.screenshot({path:'out/gvs-home.png'});
console.log(JSON.stringify(errs));
await b.close();
