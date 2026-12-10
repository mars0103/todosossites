import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport:{width:1440,height:900}, locale:'pt-BR' });
await p.goto('https://www.pilao.com.br/',{waitUntil:'domcontentloaded'});
await p.waitForTimeout(6000);
const r = await p.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>/arquivos\/ids/.test(i.src)).map(i=>i.alt+' | '+i.src));
console.log(r.join('\n'));
await b.close();
