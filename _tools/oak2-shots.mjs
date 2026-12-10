import { chromium } from 'playwright';
const only = process.argv[2] || 'all';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const errs=[];
async function run(mode, shots){
  const M = mode==='m';
  const ctx = await b.newContext({viewport:M?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:M?2:1,hasTouch:M,isMobile:M});
  const p = await ctx.newPage();
  p.on('pageerror',e=>errs.push(mode+' '+e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(mode+' '+m.text())});
  for(const [name,url,acts] of shots){
    await p.goto('http://localhost:5174/oakley/'+url,{waitUntil:'networkidle'}); await p.waitForTimeout(3700);
    for(const a of acts){ await p.evaluate(a); await p.waitForTimeout(800); }
    await p.screenshot({path:`D:/sites/_tools/out/oak2-${name}-${mode}.png`});
    const sx = await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
    if(sx) errs.push(mode+' '+name+' scroll-x');
  }
  await ctx.close();
}
const S = [
 ['a-radar','?m=radar-ev-path&face=1',[]],
 ['b-holbrook','?m=holbrook&face=2',[]],
 ['mirror-jade','?m=sutro&face=3',[()=>document.querySelector('[data-tab=cor]').click(),()=>document.querySelector('[data-l="sapphire"]').click()]],
 ['mirror-ruby','?m=jawbreaker&face=4',[()=>document.querySelector('[data-tab=cor]').click(),()=>document.querySelector('[data-l="ruby"]').click(),()=>document.querySelector('[data-fr="volt"]').click()]],
 ['zoom','?m=radar-ev-path&face=1',[()=>window.__fit.zoomEyes()]],
 ['ajuste','?m=holbrook&face=2&tab=ajuste',[]],
 ['compare','?m=holbrook&face=2&cmp=1',[]],
];
await run('d',S);
await run('m',S);
console.log(errs); await b.close();
