import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(4500);
await p.click('#btnSound'); await p.click('#btnEnter'); await p.waitForTimeout(700);
await p.click('.it[data-id=jet]'); await p.click('#btnHover'); await p.mouse.move(600,500); await p.waitForTimeout(150); await p.mouse.move(700,520); await p.waitForTimeout(800);
console.log(await p.evaluate(()=>JSON.stringify({snd:document.querySelector('#btnSound span').textContent, cov:__vx.M.cov.jet})));
console.log('errs',errs); await b.close();
