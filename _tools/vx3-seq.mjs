import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900, o=process.argv[4]||'D:/sites/out/vx/3d-dev/';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.type()+': '+m.text().slice(0,300))});
const t0=Date.now();
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(3200); await p.waitForFunction(()=>window.__vx&&__vx.S.ready,{timeout:30000}); console.log('ready at',Date.now()-t0); await p.waitForTimeout(400);
console.log('splash', JSON.stringify(await p.evaluate(()=>window.__splash)));
await p.screenshot({path:o+'01-escolha.png'});
await p.click('#btnEnter'); await p.waitForTimeout(1600);
await p.screenshot({path:o+'02-sujo.png'});
await p.evaluate(()=>__vx.view(1)); await p.waitForTimeout(300); await p.screenshot({path:o+'03-sujo-lateral.png'});
await p.evaluate(()=>__vx.view(0)); await p.waitForTimeout(300);
const clickCar=async(id,shift)=>{ await p.click(`.it[data-id=${id}]`); await p.waitForTimeout(150);
  const sb=await p.evaluate(()=>__vx.car.screenBox()); await p.keyboard.down(shift?'Shift':'Alt'); await p.mouse.click(sb.x+sb.w*.5,sb.y+sb.h*.45); await p.keyboard.up(shift?'Shift':'Alt');
  await p.waitForFunction(()=>!__vx.auto,{timeout:15000}); await p.waitForTimeout(250); };
const seq=[['vfloc','04-espuma'],['jet','05-enxague'],['strike',null],['izer','06-izer-roxo'],['jet','07-izer-enxague'],['vmol','08-vmol'],['jet',null],['vlub',null],['towel','09-seco'],['vpolish',null],['native','10-cera'],['glazy',null],['delet',null],['shiny','11-brilho'],['jet','12-beading']];
const tA=Date.now();
for(const [id,n] of seq){ await clickCar(id); if(n){ await p.screenshot({path:o+n+'.png'}); } }
console.log('seq secs',((Date.now()-tA)/1000).toFixed(1), JSON.stringify(await p.evaluate(()=>{__vx.metrics();const M=__vx.M;return {clean:M.clean,paint:M.paint,glass:M.glass,rub:M.rub,gloss:M.gloss,used:M.used}})));
for(const [i,n] of [[2,'13-beading-traseira'],[5,'14-frente']]){ await p.evaluate(i=>__vx.view(i),i); await p.waitForTimeout(300); await p.screenshot({path:o+n+'.png'}); }
await p.click('#btnFinish'); await p.waitForTimeout(1800); await p.screenshot({path:o+'15-resultado.png'});
console.log('errors',errs.slice(0,8), errs.length); await b.close();
