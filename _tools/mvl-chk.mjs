import { chromium } from 'playwright';
const b=await chromium.launch({channel:'chrome',headless:true});
for(const [w,h] of [[390,844],[1890,1000],[1440,900]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:w<500,hasTouch:w<500}); const p=await ctx.newPage();
 for(const r of ['','loja','livro/conversa-de-doido','livro/foco','livro/quando-a-chuva-cair','sobre','checkout']){
  await p.goto('http://localhost:5174/miguelvaz-loja/#/'+r); await p.reload(); await p.waitForTimeout(1200);
  const o=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
  if(o[0]>o[1]) console.log('OVERFLOW',w,r,o);
 }
 if(w==390){
  await p.goto('http://localhost:5174/miguelvaz-loja/#/'); await p.reload(); await p.waitForTimeout(1800);
  await p.screenshot({path:'D:/sites/_tools/out/mvl-m-a.png'});
  await p.evaluate(()=>window.scrollTo(0,1500)); await p.waitForTimeout(1200); await p.screenshot({path:'D:/sites/_tools/out/mvl-m-b.png'});
  await p.goto('http://localhost:5174/miguelvaz-loja/#/livro/simplificando-o-amor'); await p.reload(); await p.waitForTimeout(1800);
  await p.screenshot({path:'D:/sites/_tools/out/mvl-m-c.png'});
 }
 await ctx.close();
}
await b.close(); console.log('ok');
