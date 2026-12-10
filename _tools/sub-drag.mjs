import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5174/subway/',{waitUntil:'networkidle'}); await p.evaluate(()=>localStorage.clear()); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(2000);
const wait=async()=>{ while(await p.evaluate(()=>__sw.busy)) await p.waitForTimeout(100); };
// tap com mão: formato -> pão -> recheio com screenshot no meio
await p.click('.bowl[data-id=sub30]'); await wait(); await p.waitForTimeout(900);
await p.click('.bowl[data-id=parmesao]'); await wait(); await p.waitForTimeout(900);
const c = await p.$('.bowl[data-id=teriyaki]'); 
await p.evaluate(()=>document.querySelectorAll('#c-tabs button')[0].click());
await p.click('.bowl[data-id=teriyaki]');
await p.waitForTimeout(650); await p.screenshot({path:'out/sub-d-hand1.png'});
await p.waitForTimeout(500); await p.screenshot({path:'out/sub-d-hand2.png'});
await wait(); await p.waitForTimeout(800);
// arrastar o queijo fatiado até o sub
const bb = await (await p.$('.bowl[data-id=queijo]')).boundingBox();
await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2); await p.mouse.down(); await p.mouse.move(bb.x+bb.width/2+60,bb.y+bb.height/2,{steps:4}); await p.mouse.move(900,400,{steps:12});
await p.screenshot({path:'out/sub-d-drag1.png'});
await p.mouse.up(); await wait(); await p.waitForTimeout(1200);
console.log(JSON.stringify(await p.evaluate(()=>({s:__sw.state.step,c:__sw.state.cheese}))));
// saladas rápido, depois molho arrastando
await p.click('.bowl[data-id=alface]'); await wait(); await p.click('.bowl[data-id=espinafre]'); await wait();
await p.click('#b-next'); await wait(); await p.waitForTimeout(900);
const sb = await (await p.$('.bowl[data-id=maionese]')).boundingBox();
await p.mouse.move(sb.x+sb.width/2,sb.y+sb.height/2); await p.mouse.down(); await p.mouse.move(sb.x+sb.width/2+60,sb.y+sb.height/2,{steps:3}); await p.mouse.move(700,420,{steps:8});
for(let i=0;i<30;i++){ await p.mouse.move(700+i*17, 420+Math.sin(i)*45,{steps:2}); }
await p.screenshot({path:'out/sub-d-drag2.png'});
await p.mouse.up(); await p.waitForTimeout(600);
// tap em outro molho com bisnaga
await p.evaluate(()=>document.querySelectorAll('#c-tabs button')[1].click()); await p.waitForTimeout(700);
await p.click('.bowl[data-id=mostarda]'); await p.waitForTimeout(900); await p.screenshot({path:'out/sub-d-tool1.png'}); await wait();
await p.waitForTimeout(500); await p.screenshot({path:'out/sub-d-drag3.png'});
console.log(JSON.stringify(errs));
await b.close();
