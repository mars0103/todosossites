import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1440,height:900} });
for (const url of ['https://www.vonixx.com.br/','https://www.vonixx.com.br/produtos/']) {
  try { const r = await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(5000); console.log(url, r.status(), await p.title()); } catch(e){ console.log('err',url,String(e).slice(0,100)); continue; }
  const n = url.endsWith('produtos/')?'prod':'home';
  const total = await p.evaluate(()=>document.documentElement.scrollHeight); console.log('h',total);
  for (let i=0;i<5;i++){ await p.evaluate(v=>window.scrollTo(0,v),i*800); await p.waitForTimeout(1000); await p.screenshot({path:`D:/sites/out/vx/${n}-${i}.jpg`,type:'jpeg',quality:70}); }
  const info = await p.evaluate(()=>{
    const fams=new Set(), cols={};
    document.querySelectorAll('body *').forEach(e=>{const s=getComputedStyle(e); fams.add(s.fontFamily.split(',')[0]);
      for(const k of ['color','backgroundColor']){const v=s[k]; if(v&&v!=='rgba(0, 0, 0, 0)'){cols[v]=(cols[v]||0)+1}}});
    return {fams:[...fams],cols:Object.entries(cols).sort((a,b)=>b[1]-a[1]).slice(0,16),
     fonts:[...document.fonts].map(f=>f.family+' '+f.weight),
     css:[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.href),
     imgs:[...document.images].slice(0,15).map(i=>i.currentSrc||i.src),
     svg:[...document.querySelectorAll('header img, header svg, .logo img')].slice(0,4).map(e=>e.outerHTML.slice(0,200)),
     links:[...document.querySelectorAll('a')].map(a=>a.href+' | '+a.innerText.trim().slice(0,40)).filter(x=>x.includes('/produto')||x.includes('categoria')).slice(0,80)};
  });
  console.log(JSON.stringify(info,null,1));
  console.log((await p.evaluate(()=>document.body.innerText)).slice(0,2500));
}
await b.close();
