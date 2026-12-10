import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=W===1920?1080:900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx = await b.newContext({viewport:{width:W,height:H}}); const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text())});
// age gate shot
await p.goto('http://localhost:5174/ballena/'); await p.waitForTimeout(1200); await p.screenshot({path:`out/bl-age.png`});
await p.click('#age-no'); await p.waitForTimeout(500); await p.screenshot({path:`out/bl-age-no.png`});
await p.goto('http://localhost:5174/ballena/?age=1'); await p.waitForTimeout(900); await p.screenshot({path:`out/bl-splash1.png`});
await p.waitForTimeout(1500); await p.screenshot({path:`out/bl-splash2.png`});
await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:60000}); await p.waitForTimeout(2500);
await p.screenshot({path:`out/bl-hero.png`});
for (const [n,sel] of [['band','.band'],['parceria','#parceria'],['produto','#produto'],['drinks','#drinks'],['onde','#onde'],['footer','.ft']]) {
  await p.evaluate(s=>{const y=document.querySelector(s).getBoundingClientRect().top+scrollY-(s==='.ft'?500:0); window.__bl.lenis.scrollTo(y,{immediate:true,force:true})},sel); await p.waitForTimeout(1600);
  await p.screenshot({path:`out/bl-sec-${n}.png`});
}
console.log(errs.join('\n')||'no errors'); await b.close();
