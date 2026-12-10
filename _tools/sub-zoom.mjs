import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5174/subway/',{waitUntil:'networkidle'}); await p.evaluate(()=>localStorage.clear()); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(1500);
const mode=process.argv[2]||'sub30';
await p.evaluate(async(m)=>{ __sw.fast(6); const w=async(id)=>{await __sw.choose(id); while(__sw.busy) await new Promise(r=>setTimeout(r,50)); await new Promise(r=>setTimeout(r,500));};
 await w(m); if(m!=='salada') await w('aveia'); await w('steak'); await w('queijo');
 for(const id of ['alface','tomate','cebola','pepino','azeitona']){ if(id==='tomate'){document.querySelectorAll('#c-tabs button')[1].click(); await new Promise(r=>setTimeout(r,700));} if(id==='azeitona'){document.querySelectorAll('#c-tabs button')[2].click(); await new Promise(r=>setTimeout(r,700));} await w(id);} 
 await __sw.next(); await new Promise(r=>setTimeout(r,900));
 await w('barbecue'); document.querySelectorAll('#c-tabs button')[0].click(); await new Promise(r=>setTimeout(r,700)); await w('ranch'); await w('maionese'); await __sw.next(); await new Promise(r=>setTimeout(r,900)); await w('oregano'); await w('sal'); await w('pimenta');
},mode);
await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const e=document.querySelector('#counter').getBoundingClientRect();return {x:e.x,y:e.y,width:e.width,height:e.height}});
await p.screenshot({path:`D:/sites/_tools/out/sub-zoom-${mode}.png`,clip:r});
await b.close();
