import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:430,height:900} });
await p.goto('https://linktr.ee/othiagoventura',{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(6000);
await p.screenshot({path:'out/tv-ref-linktree.png'});
const info = await p.evaluate(()=>({
 imgs:[...document.images].map(i=>({src:i.currentSrc||i.src,w:i.naturalWidth,h:i.naturalHeight,alt:i.alt})),
 links:[...document.querySelectorAll('a')].map(a=>a.href+' | '+(a.getAttribute('aria-label')||a.innerText.slice(0,40).replace(/\n/g,' '))).slice(0,200),
 nd: document.getElementById('__NEXT_DATA__')?.textContent.length }));
fs.writeFileSync('tv-raw/lt.json',JSON.stringify(info,null,1));
const nd = await p.evaluate(()=>document.getElementById('__NEXT_DATA__')?.textContent||'');
fs.writeFileSync('tv-raw/nd.json',nd);
console.log(JSON.stringify(info.imgs,null,1)); console.log(info.links.filter(l=>!/linktr.ee\/s\//.test(l)).slice(0,60).join('\n'));
await b.close();
