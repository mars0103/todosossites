import { chromium } from 'playwright';
const mobile = process.argv[2]==='m';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1440,height:900}});
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+': '+m.text())});
const out = `out/atacadao-${mobile?'m':'d'}`;
await p.goto('http://localhost:5173/atacadao/',{waitUntil:'networkidle'});
await p.waitForFunction(()=>!document.querySelector('#enterBtn').disabled,null,{timeout:60000});
await p.screenshot({path:`${out}-0-loader.png`});
await p.click('#enterBtn'); await p.waitForTimeout(1500);
await p.screenshot({path:`${out}-1-start.png`});
const info=()=>p.evaluate(()=>window.__atacadao.info());
console.log('start',JSON.stringify(await info()));
if(mobile){
  // joystick
  const box = await p.locator('#joy').boundingBox();
  await p.evaluate(({x,y})=>{const j=document.querySelector('#joy');const o={bubbles:true,pointerId:7,pointerType:'touch',isPrimary:true};
    j.dispatchEvent(new PointerEvent('pointerdown',{...o,clientX:x,clientY:y}));
    j.dispatchEvent(new PointerEvent('pointermove',{...o,clientX:x,clientY:y-40}));},{x:box.x+box.width/2,y:box.y+box.height/2});
  await p.waitForTimeout(1800);
  await p.screenshot({path:`${out}-2-walk.png`});
  await p.evaluate(()=>{const j=document.querySelector('#joy');j.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7,pointerType:'touch'}));});
} else {
  await p.keyboard.down('KeyW'); await p.waitForTimeout(1800); await p.keyboard.up('KeyW');
  console.log('after W',JSON.stringify(await info()));
  // look by dragging
  await p.mouse.move(700,450); await p.mouse.down(); await p.mouse.move(760,440,{steps:5}); await p.mouse.up();
  await p.screenshot({path:`${out}-2-walk.png`});
}
for (const id of ['cerveja','cafe','refri']) {
  await p.evaluate(id=>window.__atacadao.aimAt(id),id); await p.waitForTimeout(700);
  const i=await info(); console.log('aim',id,i.aimed);
  if(id==='cerveja') await p.screenshot({path:`${out}-3-aim.png`});
  if(mobile){ await p.touchscreen.tap(195,422); } else { await p.mouse.click(720,450); }
  await p.waitForTimeout(250);
  if(id==='cerveja') await p.screenshot({path:`${out}-4-fly.png`});
  await p.waitForTimeout(1300);
}
console.log('after picks',JSON.stringify(await info()));
await p.screenshot({path:`${out}-5-cart3d.png`});
if(mobile) await p.tap('#cartBtn'); else await p.keyboard.press('KeyC'); await p.waitForTimeout(900);
await p.screenshot({path:`${out}-6-panel.png`});
await p.evaluate(()=>document.querySelector('#checkoutBtn').click()); await p.waitForTimeout(700);
await p.screenshot({path:`${out}-7-modal.png`});
console.log('perf',JSON.stringify(await info()));
console.log('erros',JSON.stringify(errs));
await b.close();
