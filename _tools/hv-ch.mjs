import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, locale:'pt-BR', userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
for (const u of ['https://havaianas.com.br/collections/acessorios','https://havaianas.com.br/search?q=pingente','https://havaianas.com.br/search?q=charm','https://havaianas.com.br/search?q=pin']) {
  try { await p.goto(u,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(4500);
    const prods=await p.evaluate(()=>[...document.querySelectorAll('a[href*="/products/"]')].map(a=>a.href.split('?')[0].replace('https://havaianas.com.br/products/','')).filter((v,i,a)=>a.indexOf(v)===i).slice(0,40));
    console.log('==',u,prods.length); console.log(prods.join('\n'));
  } catch(e){ console.log('ERRO',u); }
}
await b.close();
