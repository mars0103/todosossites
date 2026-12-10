import { chromium } from 'playwright';
import fs from 'node:fs';
const W=+process.argv[2]||1440,H=+process.argv[3]||900; const dir=`D:/sites/out/vx/plates-${W}`; fs.mkdirSync(dir,{recursive:true});
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(4500);
for (const [m,col] of [['strada','978'],['pulse','249'],['mobi','806']]) {
  await p.click(`.carb[data-m=${m}]`); await p.waitForTimeout(2500); await p.click(`#swatches button[data-c="${col}"]`); await p.waitForTimeout(2500);
  await p.evaluate(()=>__vx.reset());
  const r = await p.evaluate(()=>{const x=__vx.S; return null}); 
  const rect = await p.evaluate(()=>{ const c=document.querySelector('#gl'); return {W:innerWidth,H:innerHeight}; });
  for (const f of [0,2,4,5,6,9,12,13,16,19,21,24,26,28,29]) {
    await p.evaluate(f=>{__vx.S.pos=f; __vx.S.tgt=null; __vx.S.dirty=true;},f); await p.waitForTimeout(150);
    await p.screenshot({path:`${dir}/${m}-${String(f).padStart(2,'0')}.png`,clip:{x:W*0.2,y:H*0.28,width:W*0.6,height:H*0.5}});
  }
}
console.log('errs',errs); await b.close();
