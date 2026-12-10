import { chromium } from 'playwright';
import fs from 'node:fs';
fs.mkdirSync('out/oak',{recursive:true});
const b = await chromium.launch({ channel:'chrome' });
for (const [name,url] of [['br','https://www.oakberry.com.br/'],['com','https://www.oakberry.com/']]) {
  const p = await b.newPage({ viewport:{width:1440,height:900} });
  try { await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(6000); } catch(e){ console.log('err',name,String(e).slice(0,100)); }
  const total = await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(name,'h',total);
  for (let i=0;i<7;i++){ await p.evaluate(v=>window.scrollTo(0,v),i*800); await p.waitForTimeout(1200); await p.screenshot({path:`out/oak/${name}-${i}.jpg`,type:'jpeg',quality:70}); }
  const info = await p.evaluate(()=>{
    const fams=new Set(), cols={};
    document.querySelectorAll('body *').forEach(e=>{const s=getComputedStyle(e); fams.add(s.fontFamily.split(',')[0]);
      for(const k of ['color','backgroundColor']){const v=s[k]; if(v&&v!=='rgba(0, 0, 0, 0)'){cols[v]=(cols[v]||0)+1}}});
    const fonts=[...document.fonts].map(f=>f.family+' '+f.weight+' '+f.status);
    const h=[...document.querySelectorAll('h1,h2,h3')].slice(0,14).map(e=>{const s=getComputedStyle(e);return e.tagName+' | '+e.innerText.slice(0,50).replace(/\n/g,' / ')+' | '+s.fontFamily.split(',')[0]+' '+s.fontSize+' '+s.fontWeight+' '+s.color+' '+s.textTransform});
    return {fams:[...fams],cols:Object.entries(cols).sort((a,b)=>b[1]-a[1]).slice(0,16),fonts,h,
      css:[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.href)};
  });
  console.log(JSON.stringify(info,null,1));
  const txt = await p.evaluate(()=>document.body.innerText.slice(0,2500));
  console.log(txt);
}
await b.close();
