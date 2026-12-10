import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1440,height:900} });
await p.goto('https://www.suggar.com.br/',{waitUntil:'domcontentloaded',timeout:60000}).catch(e=>console.log('err',e.message));
await p.waitForTimeout(7000);
await p.screenshot({path:'out/sg/site.jpg',type:'jpeg',quality:70});
const info = await p.evaluate(()=>{
  const cols={};const fams={};
  document.querySelectorAll('body *').forEach(e=>{const s=getComputedStyle(e); const f=s.fontFamily.split(',')[0]; fams[f]=(fams[f]||0)+1;
    for(const k of ['color','backgroundColor']){const v=s[k]; if(v&&v!=='rgba(0, 0, 0, 0)'){cols[v]=(cols[v]||0)+1}}});
  return {fams,cols:Object.entries(cols).sort((a,b)=>b[1]-a[1]).slice(0,20),fonts:[...document.fonts].map(f=>f.family+' '+f.weight+' '+f.status).slice(0,20)};
});
console.log(JSON.stringify(info));
console.log(await p.evaluate(()=>document.body.innerText.slice(0,1500)));
await b.close();
