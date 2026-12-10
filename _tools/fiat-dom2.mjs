import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(6000);
await p.goto('https://strada.fiat.com.br/monte.html?q='+Date.now()+'#versao',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(5500);
const v=p.getByText('voltar',{exact:true}); if(await v.count()){await v.first().click({force:true}).catch(()=>{});await p.waitForTimeout(1500)}
await p.locator('button.next-button').first().click({force:true}); await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>document.querySelector('.color-details-component').outerHTML.replace(/ data-v-[a-z0-9]+=""/g,'').slice(0,3500)));
process.exit(0);
