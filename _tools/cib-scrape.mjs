import { chromium } from 'playwright';
import fs from 'node:fs';
const OUT='D:/sites/_tools/cib-raw'; fs.mkdirSync(OUT,{recursive:true});
const urls=process.argv.slice(2).length?process.argv.slice(2):['https://www.chinainbox.com.br/'];
const b = await chromium.launch({ channel:'chrome', headless:true });
const ctx = await b.newContext({ viewport:{width:1440,height:900}, locale:'pt-BR', userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' });
const imgs=new Set();
for (const [i,url] of urls.entries()){
  const p = await ctx.newPage();
  p.on('response', r=>{ const ct=r.headers()['content-type']||''; if(ct.startsWith('image/')) imgs.add(r.url()); });
  try { await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(7000); } catch(e){ console.log('err',String(e).slice(0,200)); }
  console.log('URL',p.url(),'title',await p.title());
  for (let k=0;k<6;k++){ await p.mouse.wheel(0,900); await p.waitForTimeout(900); }
  await p.screenshot({path:`${OUT}/page${i}.jpg`,type:'jpeg',quality:60});
  const info=await p.evaluate(()=>({
    links:[...new Set([...document.querySelectorAll('a')].map(a=>a.href))].slice(0,150),
    text:document.body.innerText.slice(0,4000),
    imgs:[...document.querySelectorAll('img')].map(im=>[im.currentSrc||im.src, im.alt]).slice(0,200),
  }));
  console.log(JSON.stringify(info,null,1));
}
console.log('NETIMGS'); for(const u of imgs) console.log(u);
await b.close();
