import { chromium } from 'playwright';
const b=await chromium.launch({channel:'chrome'}); const p=await (await b.newContext({viewport:{width:1440,height:900},locale:'pt-BR'})).newPage();
for (const u of ['https://www.byd.com/br/ofertas','https://www.byd.com/br/car/king','https://www.byd.com/br']) {
 await p.goto(u,{waitUntil:'networkidle'}).catch(()=>{}); await p.waitForTimeout(2500);
 const r=await p.evaluate(()=>{const m={}; for(const e of document.querySelectorAll('*')){const c=getComputedStyle(e); for(const k of ['color','backgroundColor','borderTopColor']){const v=c[k]; if(!v||v==='rgba(0, 0, 0, 0)')continue; const mm=v.match(/\d+/g).map(Number); const [r,g,bl]=mm; if(Math.max(r,g,bl)-Math.min(r,g,bl)<18) continue; m[v+' '+k]=(m[v+' '+k]||0)+1}} 
  const btn=[...document.querySelectorAll('a,button')].filter(e=>/interessado|oferta|test drive|saiba/i.test(e.innerText)).slice(0,5).map(e=>{const c=getComputedStyle(e);return e.innerText.trim().slice(0,22)+' | bg '+c.backgroundColor+' | col '+c.color+' | rad '+c.borderRadius+' | '+c.fontWeight+' '+c.fontSize+' | border '+c.borderTopWidth+' '+c.borderTopColor});
  return {top:Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,10),btn}});
 console.log(u,JSON.stringify(r,null,1));
}
await p.goto('https://www.byd.com/br/ofertas',{waitUntil:'networkidle'}); await p.waitForTimeout(2500); await p.mouse.wheel(0,500); await p.waitForTimeout(800); await p.screenshot({path:'out/byd-site-ofertas.png'}); await b.close();
