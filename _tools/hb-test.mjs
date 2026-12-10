import { chromium } from 'playwright';
const [,, w='1440', h='900', tag='d'] = process.argv;
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:+w, height:+h } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5180/hamburgueria/', { waitUntil:'networkidle' });
await p.waitForTimeout(3500);
await p.screenshot({ path:`out/hb-${tag}-0.png` });
const add=async(id)=>{ await p.click(`.ing[data-id="${id}"]`); await p.waitForTimeout(900); };
for (const t of ['carnes','queijos','extras','molhos']) {}
await add('carne'); await add('smash'); await p.click('#tab-queijos'); await p.waitForTimeout(600); await add('cheddar'); await add('prato');
await p.click('#tab-extras'); await p.waitForTimeout(600); for (const i of ['alface','tomate','picles','cebola_roxa']) await add(i);
await p.click('#tab-molhos'); await p.waitForTimeout(600); await add('molho_verde'); await add('barbecue');
await p.click('#tab-carnes'); await p.waitForTimeout(600); await add('bacon'); await add('ovo');
await p.screenshot({ path:`out/hb-${tag}-1.png` });
await p.click('#b-close'); await p.waitForTimeout(1800);
await p.screenshot({ path:`out/hb-${tag}-2.png` });
console.log('erros', JSON.stringify(errs));
await b.close();
