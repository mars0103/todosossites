import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
for (const u of ['https://www.flamengo.com.br/','https://www.flamengo.com.br/futebol/proximos-jogos','https://www.flamengo.com.br/futebol/classificacao']) {
  try { await p.goto(u,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(5000);
    const r=await p.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>/crf-strapi|logo|escudo|team/i.test(i.currentSrc||i.src)).map(i=>[i.alt,(i.currentSrc||i.src)]));
    console.log('==',u); r.forEach(x=>console.log(x[0],'|',x[1]));
  } catch(e){ console.log('ERRO',u); }
}
await b.close();
