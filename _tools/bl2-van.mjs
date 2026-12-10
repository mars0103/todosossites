import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('PE',e.message));
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:60000}); await p.waitForTimeout(1500);
await p.evaluate(()=>window.__bl.gotoT(53.2)); await p.waitForTimeout(1500);
await p.evaluate(()=>window.__bl.gotoT(55.6)); 
for (const [i,ms] of [[1,200],[2,200],[3,250]]) { await p.waitForTimeout(ms); await p.screenshot({path:`out/bl2-van${i}.png`,clip:{x:700,y:80,width:600,height:720}}); }
// caramel closeup for thread: zoom camera
await p.evaluate(()=>window.__bl.gotoT(38)); await p.waitForTimeout(2500);
await p.evaluate(()=>{const S=__bl.S; S.dist=8.5; S.camX=1.6; S.camY=1.6; document.querySelectorAll('.gt,.caps,.hd,#warn,#ings').forEach(e=>e.style.visibility='hidden'); __bl.tl.scrollTrigger.disable(false)});
await p.waitForTimeout(1500); await p.screenshot({path:'out/bl2-close-thread.png'});
await b.close();
