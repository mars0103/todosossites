import { chromium } from 'playwright';
const [,, W='1440', H='900'] = process.argv;
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:+W, height:+H } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
const U='http://127.0.0.1:5174/govbr/'; const sh=(n)=>p.screenshot({path:`out/gv-${W}-${n}.png`});
await p.goto(U,{waitUntil:'networkidle'}); await p.waitForTimeout(800);
// 1 galeria de estados
await p.evaluate(()=>{const svg=document.querySelector('.hero-gov .gv').outerHTML; const st=['idle','listen','think','talk','happy','worry','point'];
 const d=document.createElement('div'); d.id='gal'; d.style.cssText='position:fixed;inset:0;z-index:300;background:#F8F8F8;display:grid;grid-template-columns:repeat(4,1fr);gap:24px;padding:48px 80px;align-content:center;font:700 20px Rawline,sans-serif;color:#071D41';
 d.innerHTML=st.map(s=>`<div style="text-align:center">${svg.replace('data-state="idle"','data-state="'+s+'" style="--arm:-25deg;--ex:3px;--ey:0px"')}<div style="margin-top:8px">${s}</div></div>`).join('')+`<div></div>`; document.body.append(d)});
await p.waitForTimeout(900); await sh('estados'); await p.evaluate(()=>document.getElementById('gal').remove());
// 2 hero reagindo
await p.click('#hero-search input'); await p.keyboard.type('perdi minha cnh',{delay:25}); await p.waitForTimeout(700); await sh('hero-reage');
await p.keyboard.press('Escape'); await p.evaluate(()=>{document.activeElement.blur();document.querySelector('#hero-search input').value=''});
// 3 conversa real
await p.click('.hero-gov .btn'); await p.waitForTimeout(3800); await sh('chat-boas-vindas');
await p.fill('#gv-input','perdi minha CNH'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); await sh('chat-pensando');
await p.waitForTimeout(3500); await sh('chat-triagem');
await p.click('#gv-chips button >> text=Sim, ainda valia'); await p.waitForTimeout(7000); await sh('chat-fluxo');
await p.click('#gv-chips button >> text=Não tinha'); await p.waitForTimeout(5500);
await sh('chat-acoes');
// 4 acao com spotlight
await p.click('.gv-acts button >> text=Abrir a ficha da CNH'); await p.waitForTimeout(1900); await sh('acao-spotlight-ficha');
await p.waitForTimeout(2600); await sh('acao-feliz-card');
await p.fill('#gv-input','criar lembrete'); await p.keyboard.press('Enter'); await p.waitForTimeout(3500);
await p.click('#gv-chips button >> text=Em 7 dias'); await p.waitForTimeout(3200); await sh('acao-spotlight-lembrete');
await p.waitForTimeout(2600);
await p.fill('#gv-input','como me proteger de golpe'); await p.keyboard.press('Enter'); await p.waitForTimeout(6500); await sh('chat-golpe-worry');
await p.click('.gv-acts button >> text=Mostrar na tela'); await p.waitForTimeout(3300); await sh('acao-spotlight-golpes');
await p.waitForTimeout(2800);
await p.click('#gv-full'); await p.waitForTimeout(700); await sh('chat-full');
console.log('erros',JSON.stringify(errs));
await b.close();
