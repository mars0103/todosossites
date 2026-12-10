import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport:{ width:390, height:844 }, hasTouch:true, isMobile:true })).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,160))});
await p.goto('http://127.0.0.1:5174/flamengo/',{waitUntil:'domcontentloaded'});
await p.waitForFunction('window.__fla',{timeout:90000}); await p.waitForTimeout(3500); await p.screenshot({path:'out/fla-m-1.png'});
const pos = await p.evaluate(()=>{ const r=id=>document.querySelector(id).getBoundingClientRect().top+scrollY; return { portal:r('#portal'), hist:r('#historia'), elenco:r('#elenco'), final:r('#final') }; });
for (const [k,y] of [['2',pos.portal+844*2.4],['3',pos.hist+844*1.6],['4',pos.elenco+400],['5',pos.final+100]]) { await p.evaluate(v=>window.__fla.lenis.scrollTo(v,{immediate:true}),y); await p.waitForTimeout(1800); await p.screenshot({path:`out/fla-m-${k}.png`}); }
console.log(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth), JSON.stringify(errs)); await b.close();
