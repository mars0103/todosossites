import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const [W,H]= mode==='m'?[390,844]:[1440,900];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:1,hasTouch:mode==='m',isMobile:mode==='m'}); const p = await ctx.newPage();
p.on('pageerror',e=>console.log('PAGEERR',e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('C:',m.text().slice(0,300))});
await p.goto('http://localhost:5174/nike/index.html'); await p.waitForFunction(()=>window.__nk&&window.__nk.ready,null,{timeout:30000});
await p.waitForTimeout(3500);
const sh=n=>p.screenshot({path:`out/nike-flow-${mode}-${n}.png`});
// overlay -> camurça azul royal
await p.click('.pp:nth-child(2)'); await p.waitForTimeout(1300);
await p.click('.swb[title="Azul Royal"]'); await p.waitForTimeout(900);
await p.click('.tab[data-tab=mat]'); await p.waitForTimeout(300); await p.click('.mt:nth-child(2)'); await p.waitForTimeout(1200);
await sh('1overlay');
// cabedal cinza + couro
await p.click('.pp:nth-child(1)'); await p.waitForTimeout(300); await p.click('.tab[data-tab=cor]'); await p.click('.swb[title="Areia"]'); await p.waitForTimeout(300);
await p.click('.tab[data-tab=mat]'); await p.click('.mt:nth-child(3)'); await p.waitForTimeout(1400); await sh('2cabedal');
// nome
await p.click('.tab[data-tab=nome]'); await p.fill('#txtInput','Ana 23'); await p.waitForTimeout(1600); await sh('3nome');
// estilos
await p.click('.tab[data-tab=estilo]'); await p.waitForTimeout(300); await p.click('.ps:nth-child(3)'); await p.waitForTimeout(1500); await sh('4estilo');
// resumo
await p.evaluate(()=>document.querySelector('#resumo').scrollIntoView()); await p.waitForTimeout(1800); await sh('5resumo');
await p.evaluate(()=>document.querySelector('#como').scrollIntoView()); await p.waitForTimeout(800); await sh('6como');
await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await p.waitForTimeout(800); await sh('7foot');
console.log(await p.evaluate(()=>document.querySelector('#btnOrder').href.slice(0,200)));
await b.close();
