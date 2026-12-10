import { chromium } from 'playwright';
const b = await chromium.launch({ args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{width:1440,height:900} });
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/wepink/?v='+Date.now()); await p.waitForTimeout(4500);
const S='C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/scratchpad/';
await p.screenshot({path:S+'wp-a.png'});
for (const [i,f] of [[1,.18],[2,.5]]) { await p.evaluate(f=>{const h=document.documentElement.scrollHeight-innerHeight; window.__lenis? __lenis.scrollTo(h*f,{immediate:true}) : scrollTo(0,h*f)},f); await p.waitForTimeout(2500); await p.screenshot({path:S+`wp-${i}.png`}); }
console.log(errs); await b.close();
