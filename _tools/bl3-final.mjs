import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=W===1920?1080:900, sfx=W===1920?'-1920':'';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx = await b.newContext({viewport:{width:W,height:H}}); const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text())});
const shot=n=>p.screenshot({path:`out/bl3-${n}${sfx}.png`});
await p.goto('http://localhost:5174/ballena/'); await p.waitForTimeout(1200); await shot('01-age-gate');
await p.click('#age-no'); await p.waitForTimeout(500); await shot('02-age-bloqueado');
await p.goto('http://localhost:5174/ballena/'); await p.waitForTimeout(600); await p.click('#age-yes');
await p.waitForTimeout(900); await shot('03-splash');
await p.waitForFunction('window.__bl&&window.__bl.ready',null,{timeout:60000}); await p.waitForTimeout(2500); await shot('04-hero');
const go=async(t,n,w=2200)=>{await p.evaluate(v=>window.__bl.gotoT(v),t); await p.waitForTimeout(w); await shot(n)};
await go(13,'05-transicao-garrafa-vazia'); await go(21,'06-ingrediente-tequila'); await go(30,'07-ingrediente-creme'); await go(40,'08-ingrediente-doce-de-leite');
await go(50,'09-ingrediente-acucar'); await go(54.3,'10-ingrediente-baunilha',900); await go(63,'11-mistura'); await go(67,'12-mistura-fim');
await go(73,'13-rolha'); await go(78,'14-rotulo-revelando'); await go(85,'15-garrafa-fechada-rotulo');
await go(90,'16-pour-inicio'); await go(95,'17-pour'); await go(105,'18-final-drink');
await p.click('.tgl[data-k=ice]'); await p.waitForTimeout(1200); await shot('19-final-com-gelo');
const sy=await p.evaluate(()=>scrollY);
for (const [n,sel] of [['band','.band'],['parceria','#parceria'],['produto','#produto'],['drinks','#drinks'],['onde','#onde'],['footer','.ft']]) {
  await p.evaluate(s=>{const y=document.querySelector(s).getBoundingClientRect().top+scrollY-(s==='.ft'?600:0); window.__bl.lenis.scrollTo(y,{immediate:true,force:true})},sel); await p.waitForTimeout(1500);
  await shot('secao-'+n);
}
console.log(errs.join('\n')||'no errors'); await b.close();
