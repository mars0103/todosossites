import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1920,height:1080}, deviceScaleFactor:1.5 });
await p.goto('http://localhost:5173/barbearia/', {waitUntil:'networkidle'});
await p.waitForTimeout(5500);
await p.addStyleTag({content:'html,body{background:transparent!important}.grain,.cur,.nav,.pre{display:none!important}#stage{transform:none!important}.stage>*{visibility:hidden}'});
for (const [sel,name] of [['.w-barber','barber'],['.w-shop','shop']]) {
  await p.evaluate(s=>{document.querySelectorAll('.w-barber,.w-shop').forEach(e=>{e.style.transform='none';e.style.visibility='hidden'}); const e=document.querySelector(s); e.style.visibility='visible'; e.querySelectorAll('*').forEach(c=>c.style.visibility='visible');},sel);
  const el=p.locator(sel);
  const bb=await el.boundingBox(); const fs=await p.evaluate(s=>parseFloat(getComputedStyle(document.querySelector(s)).fontSize),sel);
  await el.screenshot({path:`D:/sites/barbearia/img/word-${name}.png`, omitBackground:true});
  console.log(name, bb.width, bb.height, fs);
}
await b.close();
