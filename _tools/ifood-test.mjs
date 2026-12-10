import { chromium } from 'playwright';
const mobile = process.argv[2]==='m';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1440,height:900}});
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+': '+m.text())});
const out = `out/ifood-${mobile?'m':'d'}`;
await p.goto('http://localhost:5173/ifood/',{waitUntil:'networkidle'});
await p.waitForTimeout(1500);
await p.screenshot({path:`${out}-0-home-loading.png`});
await p.waitForFunction(()=>window.__ifood&&window.__ifood.isReady(),null,{timeout:120000});
await p.waitForTimeout(1200);
await p.screenshot({path:`${out}-1-home.png`});
if(mobile){ await p.evaluate(()=>document.querySelector('#home').scrollTo(0,9999)); await p.waitForTimeout(500); await p.screenshot({path:`${out}-1b-home-bottom.png`}); await p.evaluate(()=>document.querySelector('#home').scrollTo(0,0)); }
if(mobile) await p.tap('#goMarket'); else await p.click('#goMarket');
await p.waitForTimeout(1100);
await p.screenshot({path:`${out}-2-transition.png`});
await p.waitForFunction(()=>window.__ifood.state.playing,null,{timeout:60000});
await p.waitForFunction(()=>getComputedStyle(document.querySelector('#curtain')).visibility==='hidden',null,{timeout:90000}); await p.waitForTimeout(1500);
await p.screenshot({path:`${out}-3-market.png`});
const info=()=>p.evaluate(()=>window.__ifood.info());
console.log('start',JSON.stringify(await info()));
if(!mobile){ await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); await p.keyboard.up('KeyW'); console.log('after W',JSON.stringify(await info())); }
for (const id of ['brahma','tres']) {
  await p.evaluate(id=>window.__ifood.aimAt(id),id); await p.waitForTimeout(800);
  if(id==='brahma') await p.screenshot({path:`${out}-4-aim.png`});
  if(mobile) await p.touchscreen.tap(195,422); else await p.mouse.click(720,450);
  await p.waitForTimeout(2500);
}
await p.evaluate(()=>window.__ifood.fill(['camil5','ninho','pampers','seda']));
console.log('picks',JSON.stringify(await info()));
await p.screenshot({path:`${out}-5-cart3d.png`});
if(mobile) await p.tap('#cartBtn'); else await p.keyboard.press('KeyC'); await p.waitForTimeout(1200);
await p.screenshot({path:`${out}-6-panel.png`});
await p.evaluate(()=>document.querySelector('#checkoutBtn').click()); await p.waitForTimeout(2500);
await p.screenshot({path:`${out}-7-modal.png`});
console.log('perf',JSON.stringify(await info()));
console.log('erros',JSON.stringify(errs));
await b.close();
