import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:1440, height:900 } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
const U='http://127.0.0.1:5174/govbr/';
await p.goto(U,{waitUntil:'networkidle'});
const fps = await p.evaluate(async()=>{const fr=[];let last=performance.now();let run=true;const tick=t=>{fr.push(t-last);last=t;if(run)requestAnimationFrame(tick)};requestAnimationFrame(tick);
 const H=document.body.scrollHeight-innerHeight;for(let i=0;i<=120;i++){scrollTo(0,H*i/120);await new Promise(r=>requestAnimationFrame(r))}
 run=false;const s=fr.slice(2).sort((a,b)=>a-b);return {frames:s.length,avgMs:(s.reduce((a,b)=>a+b,0)/s.length).toFixed(1),p95:s[Math.floor(s.length*.95)].toFixed(1),max:s[s.length-1].toFixed(1),over20:s.filter(x=>x>20).length}});
console.log('scroll',JSON.stringify(fps));
// typing latency
await p.evaluate(()=>scrollTo(0,0)); await p.click('#hero-search input');
const lat = await p.evaluate(async()=>{const i=document.querySelector('#hero-search input');const ts=[];for(const q of ['p','pe','per','perd','perdi','perdi m','perdi minha cnh']){const t=performance.now();i.value=q;i.dispatchEvent(new Event('input'));ts.push(performance.now()-t)}return ts.map(x=>+x.toFixed(1))});
console.log('render por tecla (ms)',JSON.stringify(lat));
// teclado: ↓ ↓ Enter
await p.fill('#hero-search input','aposentadoria'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
console.log('apos Enter ->', await p.evaluate(()=>location.hash));
// atalho /
await p.goto(U+'#/golpes'); await p.waitForTimeout(500); await p.keyboard.press('/'); await p.waitForTimeout(400);
console.log('modal aberto', await p.evaluate(()=>!document.querySelector('#modal').hidden));
await p.keyboard.type('mei'); await p.keyboard.press('Enter'); await p.waitForTimeout(900); console.log('->',await p.evaluate(()=>location.hash));
// checklist persistence
await p.goto(U+'#/servico/cpf'); await p.waitForTimeout(900); await p.click('.chk >> nth=0'); await p.reload(); await p.waitForTimeout(900);
console.log('checklist salvo', await p.evaluate(()=>document.querySelector('.chk input').checked));
// VT + hc + fonte
await p.click('#hc'); await p.click('#fs-plus'); await p.waitForTimeout(300); await p.screenshot({path:'out/govbr-hc.png'});
// 10 frases no browser
const frases=['perdi minha cnh','quero me aposentar','meu filho nasceu','tirar passaporte','saber se tenho dinheiro esquecido','abrir MEI','consultar CPF','carteira de trabalho digital','imposto de renda restituição','segunda via de certidão','FGTS','seguro-desemprego','pasaporte','fui demitido'];
console.log(JSON.stringify(await p.evaluate(f=>f.map(q=>[q,GOVSEARCH.search(q).top[0]]),frases)));
console.log('erros',JSON.stringify(errs));
await b.close();
