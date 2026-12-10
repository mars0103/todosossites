import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(4500);
await p.click('#btnEnter'); await p.waitForTimeout(900); await p.click('.it[data-id=vfloc]'); await p.mouse.move(W/2,H/2); await p.waitForTimeout(500);
await p.screenshot({path:`D:/sites/out/vx/layout-${W}.png`});
console.log(await p.evaluate(()=>{const r=document.querySelector('.panel.right.meters').getBoundingClientRect(); const d=document.querySelector('#dock').getBoundingClientRect(); return JSON.stringify({panelBottom:r.bottom,dockTop:d.top})}));
await b.close();
