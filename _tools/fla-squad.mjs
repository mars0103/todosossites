import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
await p.goto('https://www.flamengo.com.br/futebol/elenco',{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(5000);
try { await p.click('button:has-text("Aceitar")',{timeout:2500}); } catch(e){}
const out={};
for (const tab of ['Goleiros','Zagueiros','Laterais','Meias','Atacantes']) {
  await p.click(`text="${tab}"`).catch(()=>{}); await p.waitForTimeout(1800);
  await p.evaluate(()=>window.scrollTo(0,700)); await p.waitForTimeout(900);
  out[tab]=await p.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>/crf-strapi-media/.test(i.currentSrc||i.src)).map(i=>{ let c=i.closest('a,li,div[class*=card],div'); return { src:i.currentSrc||i.src, alt:i.alt, txt:(c&&c.innerText||'').replace(/\n+/g,' | ').slice(0,80), w:i.naturalWidth, h:i.naturalHeight, top:Math.round(i.getBoundingClientRect().top) }; }));
}
fs.writeFileSync('out/fla/squad.json',JSON.stringify(out,null,1));
for (const k in out) console.log(k, out[k].length, out[k].map(x=>x.txt).join(' // ').slice(0,400));
await p.screenshot({path:'out/fla/elenco2.png'});
await b.close();
