import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
for (const [name,url] of [['br','https://www.oakberry.com.br/'],['com','https://www.oakberry.com/']]) {
  const p = await b.newPage({ viewport:{width:1440,height:900} });
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(4000);
  for (const t of ['Continue','Rejeitar','Reject all','Reject']) { try{ await p.getByRole('button',{name:t}).first().click({timeout:1500}); }catch(e){} }
  await p.waitForTimeout(800);
  for (let i=0;i<8;i++){ await p.evaluate(v=>window.scrollTo(0,v),i*850); await p.waitForTimeout(1300); await p.screenshot({path:`out/oak/${name}-${i}.jpg`,type:'jpeg',quality:72}); }
  const o = await p.evaluate(()=>{const r={};document.querySelectorAll('h1,h2,a,button').forEach(e=>{const s=getComputedStyle(e); const k=e.tagName+' '+s.backgroundColor+' '+s.color+' '+s.borderRadius; r[k]=(r[k]||0)+1}); return Object.entries(r).sort((a,b)=>b[1]-a[1]).slice(0,14)});
  console.log(name, JSON.stringify(o));
  await p.close();
}
await b.close();
