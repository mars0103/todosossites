import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const pts=(process.argv[3]||'0,12,20,30,44,52,60,68,76,86,99').split(',').map(Number);
const [W,H]= mode==='m'?[390,844]:[1440,900];
const b = await chromium.launch({ channel:'chrome', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({viewport:{width:W,height:H}, deviceScaleFactor: mode==='m'?2:1, isMobile: mode==='m', hasTouch: mode==='m'});
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text())});
await p.goto('http://localhost:5174/pilao/?x=1'); await p.waitForTimeout(5000);
for (const pt of pts) {
  await p.evaluate(v=>window.__pl.goto(v), pt); await p.waitForTimeout(1800);
  await p.screenshot({path:`out/pilao-${mode}-${String(pt).padStart(3,'0')}.png`});
}
if (process.argv[4]!=='nolow') {
  for (const [n,sel] of [['prod','#produtos'],['cta','#cta']]) {
    await p.evaluate(s=>{const y=document.querySelector(s).getBoundingClientRect().top+scrollY; window.__pl.lenis?window.__pl.lenis.scrollTo(y,{immediate:true,force:true}):scrollTo(0,y)},sel); await p.waitForTimeout(1800);
    await p.screenshot({path:`out/pilao-${mode}-${n}.png`});
  }
}
console.log(errs.join('\n')||'no errors'); await b.close();
