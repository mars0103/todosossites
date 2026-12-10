import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/byd/?nosplash=1'); await p.waitForFunction('window.__byd&&window.__byd.ready');
for (const id of ['seal5','seagull']) { await p.evaluate(id=>window.__byd.select(id),id); await p.waitForTimeout(2200);
 await p.evaluate(()=>{const s=window.__byd.studio; s.view('three'); s.trad=5.2; s.rad=5.2}); await p.waitForTimeout(1500); await p.screenshot({path:`out/byd-close-${id}.png`,clip:{x:0,y:64,width:985,height:790}}); }
await b.close();
