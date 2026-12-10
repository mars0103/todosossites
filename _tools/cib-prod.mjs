import { chromium } from 'playwright';
import fs from 'node:fs';
const OUT='D:/sites/_tools/cib-raw'; fs.mkdirSync(OUT,{recursive:true});
const slugs=process.argv.slice(2);
const b = await chromium.launch({ channel:'chrome', headless:true });
const ctx = await b.newContext({ viewport:{width:1440,height:900}, locale:'pt-BR' });
for (const s of slugs){
  const p = await ctx.newPage();
  const seen=[];
  p.on('response', async r=>{ const ct=r.headers()['content-type']||''; const u=r.url(); if(ct.startsWith('image/') && /alphacode/.test(u)){ try{ const buf=await r.body(); seen.push([u,buf.length]); const fn=OUT+'/'+s+'__'+u.split('/').pop(); fs.writeFileSync(fn,buf);}catch(e){} } });
  try { await p.goto('https://chinainbox.com.br/cardapio/'+s,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(6000); } catch(e){ console.log('err',String(e).slice(0,200)); }
  await p.screenshot({path:`${OUT}/shot-${s}.jpg`,type:'jpeg',quality:60});
  const info=await p.evaluate(()=>({ imgs:[...document.querySelectorAll('img')].filter(i=>/alphacode/.test(i.currentSrc||i.src)).map(im=>[im.currentSrc||im.src, im.alt, im.naturalWidth+'x'+im.naturalHeight]), text:(document.querySelector('[role=dialog]')||document.querySelector('main')||document.body).innerText.slice(0,1500)}));
  console.log('=== '+s); console.log(JSON.stringify(info.imgs)); console.log(info.text.replace(/\n+/g,' | ').slice(0,900));
  await p.close();
}
await b.close();
