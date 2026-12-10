import { chromium } from 'playwright';
const [,, w='1440', h='900', tag='d', only=''] = process.argv;
const b = await chromium.launch({ channel:'chrome', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const mobile = +w < 600;
const ctx = await b.newContext({ viewport:{ width:+w, height:+h }, deviceScaleFactor:1, hasTouch: mobile, isMobile: mobile });
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300))); p.on('console',m=>{if(m.type()==='error')errs.push(m.type()+' '+m.text().slice(0,300))});
await p.goto('http://localhost:5174/bloomfi/',{waitUntil:'domcontentloaded'});
const sh = n => p.screenshot({path:`D:/sites/_tools/out/bloomfi-${tag}-${n}.png`});
await p.waitForTimeout(800); await sh('0-loader');
await p.waitForFunction('window.__ready',{timeout:60000}); await p.waitForTimeout(5000); await sh('1-hero');
// mouse parallax
if(!mobile){ await p.mouse.move(300,300); await p.waitForTimeout(1500); }
const go = async (sel, off=-20, wait=2500) => { await p.evaluate(([s,o])=>{const y=document.querySelector(s).getBoundingClientRect().top+scrollY+o; window.__lenis?window.__lenis.scrollTo(y,{immediate:true}):window.scrollTo(0,y)},[sel,off]); await p.waitForTimeout(wait); };
await go('#what', -80); await sh('2-what'); await p.evaluate(()=>{window.__3d.coin.S.hover=null});
await go('.cards', -120); await sh('3-cards');
await go('.backed', -300, 1500); await sh('3b-backed');
// coin
const st = async (pr, wait=4000) => { await p.evaluate(pr=>{const s=window.__coinST; const y=s.start+(s.end-s.start)*pr; window.__lenis?window.__lenis.scrollTo(y,{immediate:true}):window.scrollTo(0,y)},pr); await p.waitForTimeout(wait); };
await p.mouse.move(720,885); await st(0.0, 3500); await sh('4-coin-0');
await st(0.46); await sh('4-coin-5');
await st(0.95); await sh('4-coin-10');
if(!mobile){
  const cb = await p.locator('#coinCanvas').boundingBox();
  // hover na camada: varrer alguns pontos
  for (const [fx,fy] of [[.5,.5],[.62,.5],[.4,.5],[.55,.45],[.45,.55]]) { await p.mouse.move(cb.x+cb.width*fx, cb.y+cb.height*fy, {steps:4}); await p.waitForTimeout(600); const hv = await p.evaluate(()=>window.__3d.coin.S.hover); if(hv){ console.log('hover',hv,fx,fy); break; } }
  await p.waitForTimeout(1500); await sh('5-coin-hover');
  await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(2500); await sh('5-coin-selected');
  console.log('selected', await p.evaluate(()=>window.__3d.coin.S.selected));
  await p.evaluate(()=>window.__3d.coin.select(null));
} else { await p.evaluate(()=>window.__3d.coin.select('engine')); await p.waitForTimeout(2500); await sh('5-coin-selected'); await p.evaluate(()=>window.__3d.coin.select(null)); }
await st(0.0,1000);
await go('#usecases', -60, 3000); await sh('6-usecases');
await p.click('.uc-tabs button[data-tab=developers]'); await p.waitForTimeout(2500); await sh('6b-dev');
await go('#yield', -60, 3500); await sh('7-yield');
await p.evaluate(()=>{const i=document.querySelector('#inTerm'); i.value=48; i.dispatchEvent(new Event('input'))}); await p.waitForTimeout(2500); await sh('7b-yield');
await go('#roadmap', -80, 2500); await sh('8-road');
await go('#faq', -80, 2000); await sh('8b-faq');
await go('#join', -80, 2000); await sh('9-cta');
await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await p.waitForTimeout(1500); await sh('9b-footer');
console.log('erros',JSON.stringify(errs.slice(0,10)),'hscroll',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
await b.close();
