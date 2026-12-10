import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:1920, height:1080 } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
const U='http://127.0.0.1:5174/govbr/';
await p.goto(U,{waitUntil:'networkidle'});
await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0)});
await p.waitForTimeout(800);
await p.screenshot({path:'out/govbr-full-1920.png',fullPage:true});
await p.click('#hero-search input'); await p.keyboard.type('seguro disemprego',{delay:15}); await p.waitForTimeout(500);
await p.screenshot({path:'out/govbr-1920-busca.png'});
for (const [n,u] of [['filho','#/situacao/filho'],['ficha','#/servico/seguro'],['painel','#/painel']]) { await p.goto(U+u); await p.waitForTimeout(1200); if(n==='painel'&&await p.$('#enter')) {await p.click('#enter');await p.waitForTimeout(900)} await p.screenshot({path:`out/govbr-1920-${n}.png`}); }
console.log(JSON.stringify(errs));
await b.close();
