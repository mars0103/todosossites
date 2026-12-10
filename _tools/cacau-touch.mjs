import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch:true, isMobile:true });
const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/cacaushow/?k=box&step=1&shape=heart&size=P',{waitUntil:'load'}); await p.waitForTimeout(3500);
const cdp = await ctx.newCDPSession(p);
const pt=(x,y)=>[{x,y,id:1}];
const chip = await p.evaluate(()=>{const r=document.querySelectorAll('.chip')[1].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
const slot = await p.evaluate(()=>{const r=document.querySelector('#L-base .sl[data-i="2"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pt(chip.x,chip.y)});
for(let i=1;i<=20;i++){ await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pt(chip.x+(slot.x-chip.x)*i/20,chip.y+(slot.y-chip.y)*i/20)}); await p.waitForTimeout(16); }
await p.screenshot({path:'out/cacau-m-touchdrag.png'});
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await p.waitForTimeout(1000);
console.log('fill', await p.evaluate(()=>JSON.stringify(window.__cs.S.fill.map(x=>x?x.slice(6,16):null))));
// horizontal scroll should not drag
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pt(300,700)});
for(let i=1;i<=10;i++){ await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pt(300-i*20,700)}); await p.waitForTimeout(16); }
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await p.waitForTimeout(500);
console.log('after hscroll fill', await p.evaluate(()=>window.__cs.S.fill.filter(Boolean).length), 'scrollLeft', await p.evaluate(()=>document.querySelector('#tray').scrollLeft));
console.log(errs); await b.close();
