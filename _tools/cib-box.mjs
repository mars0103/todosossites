import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', headless:true, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/chinainbox/',{waitUntil:'load'}); await p.waitForTimeout(4500);
await p.evaluate(()=>window.__lenis.scrollTo(document.querySelector('#caixa').getBoundingClientRect().top+scrollY,{immediate:true,force:true})); await p.waitForTimeout(1500);
const bb=await (await p.$('#box')).boundingBox();
async function m(name,fn){
  await p.evaluate(()=>{window.__long=[];let l=performance.now(),t0=l;const f=t=>{if(t-l>17)window.__long.push([Math.round(t-l),Math.round(t-t0)]);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn(); await p.waitForTimeout(2400);
  console.log(name, JSON.stringify(await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__long})));
}
await m('open1', ()=>p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2));
await m('again', ()=>p.click('#again'));
await m('again2', ()=>p.click('#again'));
await b.close();
