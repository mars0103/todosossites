import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:1440, height:900 } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
const U='http://127.0.0.1:5174/govbr/';
await p.goto(U,{waitUntil:'networkidle'}); await p.waitForTimeout(800);
await p.click('#snd'); // som ligado
const T=async(q)=>{await p.fill('#talk-in',q);await p.keyboard.press('Enter');await p.waitForTimeout(2600);const h=await p.evaluate(()=>({b:(document.querySelector('#bubble-t')||{textContent:'(mudou de página: '+location.hash+')'}).textContent,ch:[...document.querySelectorAll('.chc b,.tk-m b')].map(x=>x.textContent).join(' | ')}));console.log('> '+q+'\n   '+h.b+'  ['+h.ch+']');};
for (const q of ['quanto custa o passaporte','pasaporte','quero me aposentar','abrir mei','meu cpf 123.456.789-09','golpe','qual o clima','como tirar rg','fgts','dinheiro esquecido','bom dia','aumenta a letra','perdi minha cnh']) { await p.goto(U); await p.waitForTimeout(700); await T(q); }
// jornada com som ligado + trilha + carimbos
await p.goto(U+'#/servico/passaporte'); await p.waitForTimeout(900);
await p.evaluate(()=>{window.__fr=[];let l=performance.now();window.__run=true;const t=n=>{__fr.push(n-l);l=n;if(__run)requestAnimationFrame(t)};requestAnimationFrame(t)});
for (let i=0;i<6;i++){ await p.click(`.st-done >> nth=${i}`); await p.waitForTimeout(700); }
await p.waitForTimeout(1800);
const r = await p.evaluate(()=>{__run=false;const s=__fr.slice(3).sort((a,b)=>a-b);return {frames:s.length,avg:(s.reduce((a,b)=>a+b,0)/s.length).toFixed(1),p95:s[Math.floor(s.length*.95)].toFixed(1),p99:s[Math.floor(s.length*.99)].toFixed(1),max:s[s.length-1].toFixed(1),over33:s.filter(x=>x>33).length}});
console.log('fps',JSON.stringify(r));
// painel/lembrete via chat do launcher
await p.goto(U+'#/servico/seguro'); await p.waitForTimeout(800); await p.keyboard.press('g'); await p.waitForTimeout(500);
await p.evaluate(()=>{GOVINHO.fast=true}); await p.evaluate(()=>GOVINHO.ask('marcar documentos que eu já tenho'));
await p.evaluate(()=>{const c=document.querySelector('.docpick input');c.checked=true;document.querySelector('.docpick').closest('.msg').querySelector('.p').click()}); await p.evaluate(()=>GOVINHO._D.q); await p.waitForTimeout(400);
console.log('docs marcados:', await p.evaluate(()=>[...document.querySelectorAll('.dcard')].map(c=>c.getAttribute('aria-pressed'))));
console.log('erros',JSON.stringify(errs));
await b.close();
