import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(8000);
const out={};
for(const host of ['strada','pulse','mobi']){
  await p.goto(`https://${host}.fiat.com.br/monte.html?z=${Math.random()}#versao`,{waitUntil:'domcontentloaded'}); await p.waitForTimeout(5500);
  const v=p.getByText('voltar',{exact:true}); if(await v.count()){await v.first().click({force:true}).catch(()=>{});await p.waitForTimeout(1500)}
  out[host]=await p.evaluate(()=>[...document.querySelectorAll('.car-details-card')].filter(c=>/Mais detalhes/.test(c.innerText)).map(c=>({n:c.innerText.split(String.fromCharCode(10))[0],img:c.querySelector('img')?.getAttribute('src'),d:c.innerText.replace(/\n+/g,' | ')})));
  // click first 'Mais detalhes' to read detail
  if(host==='pulse'||host==='strada'){
    await p.getByText('Mais detalhes',{exact:true}).first().click({force:true}).catch(()=>{}); await p.waitForTimeout(1500);
    await p.screenshot({path:`out/fiat-detail-${host}.png`});
    out[host+'_detail']=await p.evaluate(()=>document.body.innerText.slice(0,1200));
    await p.keyboard.press('Escape');
  }
}
fs.writeFileSync('fiat-raw/vercodes.json',JSON.stringify(out,null,1));
console.log(JSON.stringify(out).slice(0,1500));
process.exit(0);
