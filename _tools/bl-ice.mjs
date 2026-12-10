import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('PE',e.message));
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:60000}); await p.waitForTimeout(1500);
await p.evaluate(()=>window.__bl.gotoT(105)); await p.waitForTimeout(1800);
await p.click('.tgl[data-k=ice]'); await p.waitForTimeout(1200);
// drag test
await p.mouse.move(700,500); await p.mouse.down(); await p.mouse.move(900,500,{steps:8}); 
await p.waitForTimeout(300); console.log('userYaw while drag', await p.evaluate(()=>__bl.S.userYaw));
await p.screenshot({path:'out/bl-20-final-gelo-arraste.png'}); await p.mouse.up(); await b.close();
