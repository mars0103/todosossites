import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(4500);
await p.evaluate(()=>{__vx.enterWash(); __vx.goKeyIdx(1);});
for(const id of ['vfloc','jet','strike','izer','jet','vmol','jet','vlub','towel','vpolish','jet','hydrox','jet','glazy','delet','shiny','restaurax']){
 await p.evaluate(id=>__vx.sweepAll(id,{gain:1.8}),id);
 const r=await p.evaluate(()=>({ir:__vx.M.ironR,wet:__vx.M.wet,foam:__vx.M.foam})); console.log(id,JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(3):v));
 if(id==='jet'||id==='izer'||id==='hydrox') {await p.waitForTimeout(200); await p.screenshot({path:`D:/sites/out/vx/dbg2-${id}.png`,clip:{x:330,y:330,width:800,height:330}});}
}
await b.close();
