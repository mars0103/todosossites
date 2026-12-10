import { chromium } from 'playwright';
const W=+(process.argv[2]||1440), H=+(process.argv[3]||900); const tag=process.argv[4]||'a';
const pts=(process.argv[5]||'0,2,3.5,4.5,5.1,5.6,6.5,8,11,14').split(',').map(Number);
const gpu=process.argv[6]==='gpu';
const b = await chromium.launch({ channel:'chrome', args: gpu?['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu']:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text())});
p.on('requestfailed',r=>errs.push('RF '+r.url()));
await p.goto('http://localhost:5174/frutograo/?noauto=1'); await p.waitForTimeout(5000);
for (const pt of pts) {
  await p.evaluate(v=>window.__fg.gotoT(v), pt); await p.waitForTimeout(1500);
  await p.screenshot({path:`out/fg-${tag}-${String(pt).padStart(5,'0')}.png`});
}
if (process.argv[7]!=='nolow') for (const [n,sel] of [['prod','#produtos'],['cta','#cta']]) {
  await p.evaluate(s=>{const y=document.querySelector(s).getBoundingClientRect().top+scrollY; window.__fg.lenis.scrollTo(y,{immediate:true,force:true})},sel); await p.waitForTimeout(1800);
  await p.screenshot({path:`out/fg-${tag}-${n}.png`});
}
console.log(errs.join('\n')||'no errors'); await b.close();
