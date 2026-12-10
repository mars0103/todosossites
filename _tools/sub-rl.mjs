import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/subway/',{waitUntil:'networkidle'}); await p.evaluate(()=>localStorage.clear()); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(1000);
await p.evaluate(async()=>{ __sw.fast(6); await __sw.surprise(); });
await p.waitForTimeout(800);
const before=await p.evaluate(()=>JSON.stringify(Object.keys(__sw.state.paint)));
await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(2200);
console.log(before, await p.evaluate(()=>JSON.stringify(Object.keys(__sw.state.paint))), await p.evaluate(()=>document.querySelectorAll('.pc').length));
await p.screenshot({path:'out/sub-d-reload.png'});
// teclas e reset
await p.evaluate(()=>__sw.reset({force:true})); await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>JSON.stringify(__sw.state).slice(0,80)), await p.evaluate(()=>document.querySelectorAll('.pc').length), errs);
await b.close();
