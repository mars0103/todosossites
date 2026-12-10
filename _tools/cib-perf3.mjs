import { chromium } from 'playwright';
const css=process.argv[2]||'';
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/chinainbox/',{waitUntil:'load'}); await p.waitForTimeout(4200);
if(css) await p.addStyleTag({content:css});
await p.waitForTimeout(wait());
function wait(){return +(process.argv[3]||300)}
await p.evaluate(()=>{window.__ft=[];window.__long=[];let l=performance.now();const f=t=>{if(t-l>17)window.__long.push([Math.round(t-l),Math.round(scrollY)]);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
await p.mouse.move(720,450);
for(let i=0;i<120;i++){ await p.mouse.wheel(0,120); await p.waitForTimeout(16);} await p.waitForTimeout(800);
console.log(css.slice(0,60)||'(none)', JSON.stringify(await p.evaluate(()=>window.__long)));
await b.close();
