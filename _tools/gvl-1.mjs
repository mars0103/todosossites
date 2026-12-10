import { chromium } from 'playwright';
const [,, W='1440', H='900'] = process.argv;
const b = await chromium.launch({ channel:'chrome' });
const ctx = await b.newContext({ viewport:{ width:+W, height:+H } });
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
const U='http://127.0.0.1:5174/govbr/'; const sh=(n)=>p.screenshot({path:`out/gvl-${W}-${n}.png`});
await p.goto(U,{waitUntil:'networkidle'}); await p.waitForTimeout(1500); await sh('01-botao-entrar');
await p.click('#enter-btn'); await p.waitForTimeout(1600); await sh('02-posicione');
await p.click('#lg-fail'); 
await p.evaluate(()=>{window.__fr=[];let l=performance.now();window.__run=true;const t=n=>{__fr.push(n-l);l=n;if(__run)requestAnimationFrame(t)};requestAnimationFrame(t)});
await p.click('#lg-go'); await p.waitForTimeout(2300); await sh('03-escaneando');
await p.waitForTimeout(1900); await sh('04-falha');
console.log('foco no botão após falha:', await p.evaluate(()=>document.activeElement.id+' / '+document.activeElement.textContent.trim()));
await p.keyboard.press('Enter'); // teclado: Enter reativa o botão
await p.waitForTimeout(1800); await sh('05-escaneando-2');
await p.waitForTimeout(3300); await sh('06-sucesso');
await p.waitForTimeout(2600);
const fr = await p.evaluate(()=>{__run=false;const s=__fr.slice(3).sort((a,b)=>a-b);return {frames:s.length,avg:(s.reduce((a,b)=>a+b,0)/s.length).toFixed(1),p99:s[Math.floor(s.length*.99)].toFixed(1),max:s[s.length-1].toFixed(1),over33:s.filter(x=>x>33).length}});
console.log('fps durante scan', JSON.stringify(fr), 'hash', await p.evaluate(()=>location.hash)); await sh('07-painel-logado');
console.log('sessStorage:', await p.evaluate(()=>JSON.stringify(Object.keys(sessionStorage))), 'imagens/câmera:', await p.evaluate(()=>!!navigator.mediaDevices&&'não usada'));
// ficha + estado
await p.goto(U+'#/servico/passaporte'); await p.waitForTimeout(1200);
await p.click('.dcard >> nth=0'); await p.click('.dcard >> nth=1'); await p.evaluate(()=>document.querySelector('#trail-host').scrollIntoView({block:'center'})); await p.waitForTimeout(500);
await p.click('.st-done >> nth=0'); await p.waitForTimeout(1200);
const y0 = await p.evaluate(()=>Math.round(scrollY));
await p.click('#avatar'); await p.waitForTimeout(400); await sh('08-menu-avatar');
await p.click('#demo-exp'); await p.waitForTimeout(9800); await sh('09-aviso-expiracao');
await p.click('#sw-ok'); await p.waitForTimeout(500); await sh('10-renovando'); await p.waitForTimeout(1900); await sh('11-renovado-estado-mantido');
const st1 = await p.evaluate(()=>({hash:location.hash,y:Math.round(scrollY),docs:[...document.querySelectorAll('.dcard')].map(c=>c.getAttribute('aria-pressed')),done:document.querySelectorAll('.st.done').length,logged:!!document.querySelector('#avatar')}));
console.log('após renovar', JSON.stringify(st1), 'y antes', y0);
// ignorar -> encerra suave
await p.keyboard.press('Alt+e'); await p.waitForTimeout(22500); await sh('12-encerrado-suave');
console.log('estado após encerrar:', JSON.stringify(await p.evaluate(()=>({logged:!!document.querySelector('#avatar'),enter:!!document.querySelector('#enter-btn'),hash:location.hash}))));
await p.click('#se-go'); await p.waitForTimeout(900); await p.click('#lg-go'); await p.waitForTimeout(6200);
await p.waitForTimeout(2200); await sh('13-retomada');
const st2 = await p.evaluate(()=>({hash:location.hash,y:Math.round(scrollY),docs:[...document.querySelectorAll('.dcard')].map(c=>c.getAttribute('aria-pressed')),done:document.querySelectorAll('.st.done').length,logged:!!document.querySelector('#avatar')}));
console.log('após retomar', JSON.stringify(st2));
// salvar exige login
await p.click('#logout'); await p.waitForTimeout(400);
await p.click('#save'); await p.waitForTimeout(1500); await sh('14-pede-login-para-salvar');
await p.click('#lg-go'); await p.waitForTimeout(6800); console.log('salvo:', await p.evaluate(()=>document.querySelector('#save').classList.contains('on')));
await p.click('#logout'); await p.goto(U+'#/painel'); await p.waitForTimeout(900); await sh('15-painel-exige-login');
console.log('erros',JSON.stringify(errs), 'hscroll', await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
await b.close();
