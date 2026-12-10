import { chromium } from 'playwright';
const only = process.argv[2] ? process.argv[2].split(',') : null;
const BASE='http://localhost:5174/miguelvaz-loja/';
const sizes=[[1440,900,'1440'],[1890,1000,'1890'],[390,844,'390']];
const b=await chromium.launch({channel:'chrome',headless:true});
const errs=[];
for(const [w,h,tag] of sizes){
  if(only && !only.includes(tag)) continue;
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:w<500,hasTouch:w<500});
  const p=await ctx.newPage();
  p.on('console',m=>{if(['error','warning'].includes(m.type())) errs.push(`[${tag}] ${m.type()}: ${m.text()}`)});
  p.on('pageerror',e=>errs.push(`[${tag}] pageerror: ${e.message}`));
  p.on('requestfailed',r=>errs.push(`[${tag}] reqfail ${r.url()}`));
  const shot=async(name,full=true)=>{
    if(full){ // scroll through to trigger reveals
      const H=await p.evaluate(()=>document.documentElement.scrollHeight);
      for(let y=0;y<H;y+=h*0.7){ await p.evaluate(y=>window.scrollTo(0,y),y); await p.waitForTimeout(160);}
      await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(600);
    }
    await p.screenshot({path:`D:/sites/_tools/out/mvl-${name}-${tag}.png`,fullPage:full});
  };
  const go=async(hash)=>{ await p.goto(BASE+'#/'+hash); await p.reload(); await p.waitForTimeout(2200); };
  await go('');
  await p.screenshot({path:`D:/sites/_tools/out/mvl-home-fold-${tag}.png`});
  await shot('home');
  await go('loja'); await shot('loja');
  await go('livro/conversa-de-doido'); await shot('produto-cd');
  await go('livro/simplificando-o-amor'); await shot('produto-pensar');
  await go('livro/cheiro-de-suor-e-vinho'); await shot('produto-romance');
  await go('sobre'); await shot('sobre');
  // cart flow
  await go('livro/o-mundo-esta-surdo');
  await p.click('#addBtn'); await p.waitForTimeout(900);
  await p.screenshot({path:`D:/sites/_tools/out/mvl-carrinho-${tag}.png`});
  await p.click('[data-qty="1"]'); await p.waitForTimeout(300);
  await p.click('#drawerFoot a.btn'); await p.waitForTimeout(2200);
  await shot('checkout');
  await p.click('#placeOrder'); await p.waitForTimeout(2500);
  await p.screenshot({path:`D:/sites/_tools/out/mvl-pedido-${tag}.png`,fullPage:true});
  await ctx.close();
}
await b.close();
console.log(errs.length?errs.join('\n'):'NO CONSOLE ERRORS');
