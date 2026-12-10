import { chromium } from 'playwright';
const only = process.argv[2] || 'all';
const b = await chromium.launch({ channel:'chrome', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const errs=[];
async function mk(w,h,q){
  const p = await (await b.newContext({ viewport:{ width:w, height:h } })).newPage();
  p.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));
  p.on('console',m=>{ if(m.type()==='error' && !/ReadPixels/.test(m.text())) errs.push('CE '+m.text().slice(0,300))});
  await p.goto(`http://localhost:5174/cityarcade/${q?'?q='+q:''}`,{waitUntil:'domcontentloaded'});
  await p.waitForFunction('window.__ca',{timeout:30000});
  return p;
}
const wait = (p,ms)=>p.waitForTimeout(ms);
const sh = (p,n)=>p.screenshot({path:`out/cityarcade-${n}.png`});
const go = async (p,sel,off=0)=>{ await p.evaluate(([s,o])=>window.scrollTo(0,document.querySelector(s).getBoundingClientRect().top+scrollY+o),[sel,off]); };

if (only==='all' || only==='d') {
  const p = await mk(1440,900,'high');
  await wait(p,9000); await sh(p,'01-hero');
  await go(p,'#statement',-60); await wait(p,2500); await sh(p,'02-statement');
  await go(p,'#st',250); await wait(p,2500); await sh(p,'02b-statement-mid');
  await go(p,'#feat',-40); await wait(p,3500); await sh(p,'03-cards');
  // explode via scroll real
  const top = await p.evaluate(()=>document.querySelector('#montagem').getBoundingClientRect().top+scrollY);
  await p.evaluate(y=>window.scrollTo(0,y),top); await wait(p,3000); await sh(p,'04-xp-0');
  await p.evaluate(([y,h])=>window.scrollTo(0,y+h*3.4*0.45),[top,900]); await wait(p,4500); await sh(p,'04-xp-scroll');
  await p.evaluate(()=>window.__ca.setExplode(0.5)); await wait(p,3000); await sh(p,'05-xp-50');
  await p.evaluate(()=>window.__ca.setExplode(1)); await wait(p,3500); await sh(p,'06-xp-100');
  await p.evaluate(()=>window.__ca.hover('glass')); await wait(p,2500); await sh(p,'07-xp-hover-glass');
  await p.evaluate(()=>window.__ca.select('upper')); await wait(p,4500); await sh(p,'08-xp-select-upper');
  await p.evaluate(()=>{window.__ca.select(null);window.__ca.hover(null);window.__ca.setExplode(0)}); await wait(p,1500);
  await p.evaluate(()=>window.__ca.setCut(true)); await wait(p,4500); await sh(p,'09-xp-cut');
  await p.evaluate(()=>window.__ca.setCut(false));
  await go(p,'#why',-20); await wait(p,3500); await sh(p,'10-why');
  await go(p,'#imoveis',-20); await wait(p,2500); await sh(p,'11-list');
  await p.click('#fType .chip[data-v="villa"]'); await wait(p,2000); await sh(p,'11b-list-villa');
  await go(p,'#configurador',-20); await wait(p,3500); await sh(p,'12-cfg-a');
  await p.click('#cfgFrame button[data-v="pearl"]'); await p.click('#cfgGlass button[data-v="bronze"]'); await p.click('#cfgMods button[data-v="3"]'); await p.click('#cfgSolar');
  await wait(p,3500); await sh(p,'13-cfg-b');
  await go(p,'#tst',-20); await wait(p,2500); await sh(p,'14-tst');
  await go(p,'#faq',-20); await wait(p,1500); await p.click('.fq:nth-child(2) button'); await wait(p,1200); await sh(p,'15-faq');
  await go(p,'#contact',-20); await wait(p,2000); await sh(p,'16-cta');
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await wait(p,2500); await sh(p,'17-footer');
  console.log('hscroll',await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]));
  console.log('fps-low?',await p.evaluate(()=>window.__ca.Q.low));
}
if (only==='all' || only==='m') {
  const p = await mk(390,844,null);
  await wait(p,8000); await sh(p,'m01-hero');
  await go(p,'#feat',-20); await wait(p,2500); await sh(p,'m02-cards');
  const top = await p.evaluate(()=>document.querySelector('#montagem').getBoundingClientRect().top+scrollY);
  await p.evaluate(y=>window.scrollTo(0,y),top); await wait(p,2500);
  await p.evaluate(()=>window.__ca.setExplode(0.8)); await wait(p,3500); await sh(p,'m03-xp');
  await go(p,'#why',-20); await wait(p,2500); await sh(p,'m04-why');
  await go(p,'#imoveis',-20); await wait(p,2000); await sh(p,'m05-list');
  await go(p,'#configurador',-20); await wait(p,3000); await sh(p,'m06-cfg');
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await wait(p,2000); await sh(p,'m07-foot');
  console.log('m hscroll',await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]), 'low', await p.evaluate(()=>window.__ca.Q.low));
}
console.log('ERRS',JSON.stringify(errs.slice(0,15),null,1));
await b.close();
