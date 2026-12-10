import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(6000);
let cur=[]; p.on('response',r=>{const u=r.url(); if(/content\/dam/.test(u)) cur.push(u.replace('https://strada.fiat.com.br/content/dam/fiat/',''))});
await p.goto('https://strada.fiat.com.br/monte.html?y=2#versao',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(6000);
const v=p.getByText('voltar',{exact:true}); if(await v.count()){await v.first().click({force:true}).catch(()=>{});await p.waitForTimeout(1500)}
await p.locator('button.next-button').first().click({force:true}); await p.waitForTimeout(2500);
// list clickable color elements
const html = await p.evaluate(()=>{const e=[...document.querySelectorAll('[class*=color]')].slice(0,12).map(x=>x.tagName+'.'+x.className.toString().slice(0,80)+' | '+x.innerText.slice(0,30).replace(/\n/g,'/'));return e});
console.log(html.join('\n'));
for (const name of ['VERMELHO MONTECARLO','BRANCO BANCHISA','CINZA SILVERSTONE']){
  cur=[]; await p.getByText(name,{exact:true}).first().click({force:true}).catch(e=>console.log('err',name)); await p.waitForTimeout(2500);
  console.log(name, cur.filter(u=>!/accessor/.test(u)).slice(0,8).join('\n'));
}
process.exit(0);
