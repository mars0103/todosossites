import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('PE',e.message));
await p.goto('http://localhost:5174/stanley/',{waitUntil:'load'}); await p.waitForTimeout(4500);
await p.evaluate(()=>__st.stage.autoOff()); await p.mouse.click(520,560); await p.waitForTimeout(1200);
console.log(await p.evaluate(()=>{const t=document.getElementById('tag');const r=t.getBoundingClientRect();return JSON.stringify({hidden:t.hidden,tr:t.style.transform,r:[r.x,r.y,r.width,r.height],sel:__st.stage.selected,disp:getComputedStyle(t).display})}));
await b.close();
