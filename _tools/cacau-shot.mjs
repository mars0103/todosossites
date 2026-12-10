// uso: node cacau-shot.mjs <nome> <d|m> "<query>" [waitMs] [js]
import { chromium } from 'playwright';
const [,, name, mode='d', q='', wait='2500', js=''] = process.argv;
const M = mode==='m';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx = await b.newContext({ viewport: M?{width:390,height:844}:{width:1440,height:900}, deviceScaleFactor: M?2:1, hasTouch:M, isMobile:M });
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PAGE '+e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('CON '+m.text())});
await p.goto('http://localhost:5174/cacaushow/'+(q?'?'+q:''),{waitUntil:'load'});
await p.waitForTimeout(+wait);
if (js) { await p.evaluate(js); await p.waitForTimeout(1800); }
await p.screenshot({path:`out/cacau-${name}.png`});
console.log('erros',JSON.stringify(errs));
await b.close();
