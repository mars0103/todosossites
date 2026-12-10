import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const ctx = await b.newContext({ viewport:{ width:1440, height:900 }, permissions:['clipboard-read','clipboard-write'] });
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5180/hamburgueria/', { waitUntil:'networkidle' }); await p.waitForTimeout(3000);
const n=()=>p.evaluate(()=>window.__chama.B.items.length);
await p.click('.pao[data-id="australiano"]'); await p.waitForTimeout(700);
for (const [t,i] of [['carnes','carne'],['queijos','cheddar'],['carnes','carne'],['carnes','bacon']]) { await p.click('#tab-'+t); await p.waitForTimeout(300); await p.click(`.ing[data-id="${i}"]`); await p.waitForTimeout(800); }
console.log('apos 4', await n());
await p.click('#pilha-list li:nth-child(1) button:nth-of-type(2)'); await p.waitForTimeout(600); // descer topo
console.log('ordem', await p.evaluate(()=>window.__chama.B.items.map(i=>i.id).join(',')));
await p.click('#pilha-list li:nth-child(1) button:nth-of-type(3)'); await p.waitForTimeout(700);
console.log('apos remover', await n());
await p.click('#b-undo'); await p.waitForTimeout(800); console.log('apos desfazer', await n());
// clicar na camada do meio do lanche
const r = await p.evaluate(()=>{const it=window.__chama.B.items[1].lyr.img.getBoundingClientRect();return {x:it.left+it.width/2,y:it.top+it.height*0.5}});
await p.mouse.click(r.x,r.y); await p.waitForTimeout(700); console.log('apos clicar camada', await n());
await p.click('#b-order'); await p.waitForTimeout(2000);
await p.screenshot({path:'out/hb-int-modal.png'});
await p.click('#m-ok'); await p.waitForTimeout(600);
await p.click('#b-share'); await p.waitForTimeout(400);
console.log('clip', await p.evaluate(()=>navigator.clipboard.readText()));
await p.click('#b-clear'); await p.waitForTimeout(800); console.log('apos limpar', await n());
console.log('erros', JSON.stringify(errs)); await b.close();
