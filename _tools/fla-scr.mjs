import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 } })).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,150))});
await p.goto('http://127.0.0.1:5174/flamengo/',{waitUntil:'domcontentloaded'});
await p.waitForFunction('window.__fla',{timeout:90000}); await p.waitForTimeout(3000);
const y=await p.evaluate(()=>document.querySelector('#elenco').getBoundingClientRect().top+scrollY);
await p.evaluate(v=>window.__fla.lenis.scrollTo(v+500,{immediate:true}),y); await p.waitForTimeout(2000);
await p.screenshot({path:'out/fla-s0.png'});
const r=await p.locator('#scratch').boundingBox();
await p.mouse.move(r.x+r.width*.3,r.y+r.height*.3); await p.mouse.down();
for(let i=0;i<6;i++){ await p.mouse.move(r.x+r.width*(i%2?.8:.2), r.y+r.height*(.25+i*.12),{steps:8}); }
await p.screenshot({path:'out/fla-s1.png'});
for(let i=0;i<8;i++){ await p.mouse.move(r.x+r.width*(i%2?.85:.15), r.y+r.height*(.15+i*.1),{steps:8}); }
await p.mouse.up(); await p.waitForTimeout(1400); await p.screenshot({path:'out/fla-s2.png'});
console.log(await p.evaluate(()=>document.querySelector('#scratch').className), JSON.stringify(errs)); await b.close();
