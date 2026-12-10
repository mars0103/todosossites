import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1440,height:900} });
await p.goto('https://www.oakberry.com.br/',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(4000);
await p.evaluate(()=>{document.querySelectorAll('div,section,dialog').forEach(e=>{const s=getComputedStyle(e); if((s.position==='fixed')&&e.tagName!=='HEADER'&&!e.closest('header')&&e.querySelector('button')) e.remove();}); document.body.style.overflow='auto'; document.documentElement.style.overflow='auto'; document.querySelectorAll('*').forEach(e=>{if(getComputedStyle(e).backdropFilter!=='none') e.style.backdropFilter='none'})});
await p.waitForTimeout(500);
for (const [i,y] of [[0,0],[1,900],[2,1750],[3,2600],[4,3400]]){ await p.evaluate(v=>window.scrollTo(0,v),y); await p.waitForTimeout(1500); await p.screenshot({path:`out/oak/c-${i}.jpg`,type:'jpeg',quality:75}); }
const r = await p.evaluate(()=>{const o={};['h2','button','a'].forEach(t=>{const e=document.querySelector(t); });
 const g=[...document.querySelectorAll('h2')][0]; const s=getComputedStyle(g); return {ff:s.fontFamily,fs:s.fontStyle,ls:s.letterSpacing,ts:s.textShadow,bg:getComputedStyle(document.body).backgroundColor}});
console.log(JSON.stringify(r));
await b.close();
