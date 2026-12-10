import { chromium } from 'playwright';
import fs from 'node:fs';
const [,,host,tag,only]=process.argv;
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(8000);
await p.setViewportSize({width:1440,height:900});
let imgs=[]; p.on('response',r=>{const u=r.url(); if(/content\/dam.*(profile|hero|360|optionals|mopar)/.test(u)) imgs.push(u.replace(/https:\/\/[^/]+\/content\/dam\/fiat\//,''))});
const url=n=>`https://${host}.fiat.com.br/monte.html?s=${Date.now()}${n}#versao`;
async function open(){
  await p.goto(url(Math.random()),{waitUntil:'domcontentloaded'}); await p.waitForTimeout(5500);
  const v=p.getByText('voltar',{exact:true}); if(await v.count()){await v.first().click({force:true}).catch(()=>{});await p.waitForTimeout(1500)}
}
await open();
const names = await p.evaluate(()=>[...document.querySelectorAll('.car-details-card')].filter(c=>/Mais detalhes/.test(c.innerText)).map(c=>c.innerText.split('\n').filter(Boolean).slice(0,2)));
console.log(tag,'versions',JSON.stringify(names));
const res={model:tag,versions:[]};
const list = only!==undefined? [+only] : names.map((_,i)=>i);
for(const i of list){
  await open();
  const cards = p.locator('.car-details-card').filter({hasText:'Mais detalhes'});
  await cards.nth(i).click({force:true}); await p.waitForTimeout(1500);
  const ver={name:names[i][0],price:names[i][1]};
  ver.series = await p.evaluate(()=>{const t=document.body.innerText;const a=t.indexOf('ITENS DE SÉRIE');const e=t.indexOf('CORES DISPONÍVEIS');return t.slice(a+14,e>0?e:a+3000).split('\n').map(s=>s.trim()).filter(Boolean)});
  ver.sideInfo = await p.evaluate(()=>{const t=document.body.innerText;const a=t.indexOf('Seu carro');return t.slice(a,a+260).split('\n').map(s=>s.trim()).filter(Boolean)});
  // mais detalhes
  imgs=[];
  await p.locator('button.next-button').first().click({force:true}); await p.waitForTimeout(2500);
  ver.colors = await p.evaluate(()=>[...document.querySelectorAll('[data-testid=details-card-color]')].map(c=>{const im=c.querySelector('img');const m=(im.getAttribute('src')||'').match(/color\/(\w+)\.webp/);return {type:c.querySelector('.subtitle')?.innerText,name:im.alt,price:c.querySelector('.price')?.innerText.replace(/ /g,' '),code:m&&m[1]}}));
  await p.locator('button.next-button').first().click({force:true}); await p.waitForTimeout(2500);
  ver.kitText = await p.evaluate(()=>{const t=document.body.innerText;const a=t.indexOf('Escolha os');const e=t.indexOf('PRÓXIMO');return t.slice(a,e).split('\n').map(s=>s.trim()).filter(Boolean)});
  ver.kitCards=await p.evaluate(()=>[...document.querySelectorAll('.car-details-card')].map(c=>({t:c.innerText.split(String.fromCharCode(10)).map(s=>s.trim()).filter(Boolean),img:c.querySelector('img')?.getAttribute('src')})));
  // details of kits
  const md = p.getByText('Mais detalhes',{exact:true});
  if(await md.count()){ await md.first().click({force:true}).catch(()=>{}); await p.waitForTimeout(1500); ver.kitDetail=await p.evaluate(()=>{const d=document.querySelector('[role=dialog],.modal,[class*=modal]');return d?d.innerText.slice(0,1500):null}); await p.keyboard.press('Escape'); await p.waitForTimeout(500);}
  await p.locator('button.next-button').first().click({force:true}); await p.waitForTimeout(3500);
  const acc = await p.evaluate(()=>{const t=document.body.innerText;const a=t.indexOf('itens selecionados');const e=t.indexOf('Preço sugerido',a);return t.slice(a)});
  ver.accRaw=acc.slice(0,60000);
  ver.accImgs=[...new Set(imgs.filter(u=>/mopar/.test(u)))];
  res.versions.push(ver);
  fs.writeFileSync(`fiat-raw/data-${tag}.json`,JSON.stringify(res));
  console.log(tag,i,ver.name,ver.price,ver.colors.map(c=>c.name+':'+c.code+':'+c.price).join(','), 'acc',ver.accRaw.length);
}
process.exit(0);
