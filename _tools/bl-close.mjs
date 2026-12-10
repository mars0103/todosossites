import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})).newPage();
p.on('pageerror',e=>console.log('PE',e.message));
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:60000}); await p.waitForTimeout(1500);
await p.evaluate(()=>window.__bl.gotoT(84)); await p.waitForTimeout(1500);
await p.evaluate(()=>{const S=__bl.S; S.dist=9; S.camY=-1.0; S.lx=0; S.ly=2.5;S.gvis=0; S.userYaw=0; document.querySelectorAll('.gt,.caps,.hd,#warn').forEach(e=>e.style.visibility='hidden'); __bl.lenis.stop(); __bl.tl.scrollTrigger.disable(false)});
await p.waitForTimeout(1200);
await p.screenshot({path:'out/bl-close.png'}); await b.close();
