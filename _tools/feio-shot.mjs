import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:1347, height:1500 } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5174/bk-feio/',{waitUntil:'networkidle'}); await p.waitForTimeout(1500);
await p.screenshot({path:'out/feio-0.png'});
await p.click('.slot[data-i="queijo"]'); await p.click('.slot[data-i="alface"]'); await p.click('.slot[data-i="carne"]'); await p.waitForTimeout(300);
await p.screenshot({path:'out/feio-1.png'});
console.log('erros', JSON.stringify(errs)); await b.close();
